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

  // ../tmp/pf-build-phaser-shim-bCQ8tf/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-bCQ8tf/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    // Continuous water pour synth nodes
    pourSource = null;
    pourFilter = null;
    pourGain = null;
    noiseBuffer = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "tax_bracket_buckets_mute"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        void this.manager.load({ bgm: "assets/audio/bgm_lab.mp3" }).then(({ loaded }) => {
          if (loaded.includes("bgm") && !this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      const nextMuted = this.manager.toggleMute();
      if (nextMuted) {
        this.stopPour();
      }
      return nextMuted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    getNoiseBuffer(ctx) {
      if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
        return this.noiseBuffer;
      }
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.06 * white) / 1.06;
        data[i] = lastOut * 2.8;
      }
      this.noiseBuffer = buffer;
      return buffer;
    }
    startPour(fillRatio = 0.2) {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut || this.pourSource) return;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(520 + fillRatio * 560, ctx.currentTime);
      filter.Q.setValueAtTime(2.6, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.12);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(sfxOut);
      src.start();
      this.pourSource = src;
      this.pourFilter = filter;
      this.pourGain = gain;
    }
    updatePourPitch(fillRatio) {
      const ctx = this.manager.context;
      if (!ctx || !this.pourFilter) return;
      const freq = 500 + Math.max(0, Math.min(1, fillRatio)) * 680;
      this.pourFilter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.08);
    }
    stopPour() {
      const ctx = this.manager.context;
      if (this.pourGain && ctx) {
        try {
          this.pourGain.gain.cancelScheduledValues(ctx.currentTime);
          this.pourGain.gain.setTargetAtTime(1e-4, ctx.currentTime, 0.05);
        } catch {
        }
      }
      const src = this.pourSource;
      this.pourSource = null;
      this.pourFilter = null;
      this.pourGain = null;
      if (src) {
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
          } catch {
          }
        }, 120);
      }
    }
    playClick() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    playBubble(tierIndex = 0) {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const baseFreq = 320 + tierIndex * 85 + Math.random() * 45;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.09);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(now);
      osc.stop(now + 0.11);
    }
    playSplash() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + 0.16);
      filter.Q.setValueAtTime(1.4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(sfxOut);
      src.start(now);
      src.stop(now + 0.2);
    }
    playRaise() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, i) => {
        const t = now + i * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
        osc.connect(gain);
        gain.connect(sfxOut);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }
    playChime() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        harmonic.type = "triangle";
        harmonic.frequency.setValueAtTime(freq * 2, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.55);
        osc.connect(gain);
        harmonic.connect(gain);
        gain.connect(sfxOut);
        osc.start(t);
        harmonic.start(t);
        osc.stop(t + 0.58);
        harmonic.stop(t + 0.58);
      });
    }
    dispose() {
      this.stopPour();
      this.manager.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/taxModel.ts
  var MAX_INCOME = 2e5;
  var TOP_BRACKET_CAP = 15e4;
  var TAX_BRACKETS = [
    {
      id: 0,
      label: "10% Tier",
      rate: 0.1,
      min: 0,
      max: 11e3,
      colorHex: "#22d3ee",
      colorInt: 2282478,
      glowInt: 6809849
    },
    {
      id: 1,
      label: "12% Tier",
      rate: 0.12,
      min: 11e3,
      max: 44725,
      colorHex: "#14b8a6",
      colorInt: 1357990,
      glowInt: 6220500
    },
    {
      id: 2,
      label: "22% Tier",
      rate: 0.22,
      min: 44725,
      max: 95375,
      colorHex: "#f59e0b",
      colorInt: 16096779,
      glowInt: 16569165
    },
    {
      id: 3,
      label: "24% Tier",
      rate: 0.24,
      min: 95375,
      max: TOP_BRACKET_CAP,
      colorHex: "#fb7185",
      colorInt: 16478597,
      glowInt: 16622767
    }
  ];
  var SCENARIOS = [
    {
      id: "first_job",
      shortTitle: "1. First Job",
      title: "First Job ($30,000)",
      goalText: "Pour income to $30,000 (\xB1$1,500) to fill Tier 1 (10%) and spill into Tier 2 (12%).",
      successText: "Balanced! Your effective rate is 11.3%\u2014lower than your 12% marginal bracket!",
      initialIncome: 0,
      initialSafetyGrant: false,
      rewardScore: 250
    },
    {
      id: "raise_myth",
      shortTitle: "2. Raise Myth",
      title: "The Big Raise Myth",
      goalText: "You earn $42,000 (12% tier). Tap +$5k or +$10k Raise to cross $44,725 and bust the myth!",
      successText: "Myth Busted! Only the extra dollars above $44,725 were taxed at 22%\u2014Take-Home Pay rose!",
      initialIncome: 42e3,
      initialSafetyGrant: false,
      rewardScore: 350
    },
    {
      id: "sales_tax",
      shortTitle: "3. Sales Tax",
      title: "Sales Tax Pinch",
      goalText: "Open Sales Tax Lab & reduce Household A ($25k) sales tax burden below 3.5% of income.",
      successText: "Balanced! Exempting essentials or lowering flat sales tax relieves the regressive pinch!",
      initialIncome: 25e3,
      initialSafetyGrant: true,
      openSalesModal: true,
      rewardScore: 400
    },
    {
      id: "freeplay",
      shortTitle: "4. Civic Lab",
      title: "Civic Services Freeplay",
      goalText: "Pour past $150,000 to spill overflow into the Community Services Reservoir for Civic Score!",
      successText: "Community Services Funded! Keep experimenting with raises, grants, and sales tax.",
      initialIncome: 65e3,
      initialSafetyGrant: false,
      rewardScore: 500
    }
  ];
  function getScenarioById(id) {
    return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  }
  function calculateProgressiveTax(rawIncome, safetyGrantActive) {
    const income = Math.max(0, Math.min(MAX_INCOME, Math.round(rawIncome)));
    let grossTax = 0;
    let marginalRate = TAX_BRACKETS[0].rate;
    const brackets = TAX_BRACKETS.map((cfg) => {
      const capacity = cfg.max - cfg.min;
      const dollarsInBucket = Math.max(0, Math.min(capacity, income - cfg.min));
      const fillRatio = capacity > 0 ? dollarsInBucket / capacity : 0;
      const taxInBucket = dollarsInBucket * cfg.rate;
      const takeHomeInBucket = dollarsInBucket - taxInBucket;
      const isActive = income > cfg.min;
      const isFull = dollarsInBucket >= capacity - 0.5;
      if (isActive) {
        marginalRate = cfg.rate;
      }
      grossTax += taxInBucket;
      return {
        config: cfg,
        capacity,
        dollarsInBucket,
        fillRatio,
        taxInBucket,
        takeHomeInBucket,
        isFull,
        isActive
      };
    });
    const overflowIncome = Math.max(0, income - TOP_BRACKET_CAP);
    const overflowTax = overflowIncome * 0.24;
    grossTax += overflowTax;
    let safetyGrantCredit = 0;
    if (safetyGrantActive && income > 0 && income < 3e4) {
      const maxCredit = 1200;
      const phaseFactor = income <= 15e3 ? 1 : Math.max(0, (3e4 - income) / 15e3);
      safetyGrantCredit = Math.min(grossTax, Math.round(maxCredit * phaseFactor));
    }
    const totalTax = Math.max(0, Math.round(grossTax - safetyGrantCredit));
    const takeHomePay = Math.max(0, income - totalTax);
    const effectiveRate = income > 0 ? totalTax / income : 0;
    const civicContribution = overflowIncome;
    return {
      income,
      brackets,
      overflowIncome,
      overflowTax,
      grossTax,
      safetyGrantCredit,
      totalTax,
      takeHomePay,
      marginalRate,
      effectiveRate,
      civicContribution
    };
  }
  function compareRaise(prevIncome, newIncome, safetyGrantActive) {
    const before = calculateProgressiveTax(prevIncome, safetyGrantActive);
    const after = calculateProgressiveTax(newIncome, safetyGrantActive);
    const deltaIncome = after.income - before.income;
    const deltaTax = after.totalTax - before.totalTax;
    const deltaTakeHome = after.takeHomePay - before.takeHomePay;
    const crossedBracket = after.marginalRate > before.marginalRate;
    const topBracket = TAX_BRACKETS.find((b) => b.rate === after.marginalRate);
    const threshold = topBracket ? topBracket.min : 0;
    const extraDollarsInHigherTier = crossedBracket ? Math.max(0, after.income - threshold) : 0;
    let message = "";
    if (crossedBracket) {
      message = `Crossing into the ${Math.round(after.marginalRate * 100)}% bracket ONLY taxed the extra ${formatCurrency(extraDollarsInHigherTier)} above ${formatCurrency(threshold)}. Your Take-Home Pay INCREASED by +${formatCurrency(deltaTakeHome)}!`;
    } else if (deltaIncome > 0) {
      message = `Your +${formatCurrency(deltaIncome)} raise stayed in the ${Math.round(after.marginalRate * 100)}% tier. Take-Home Pay increased by +${formatCurrency(deltaTakeHome)}.`;
    }
    return {
      prevIncome: before.income,
      newIncome: after.income,
      deltaIncome,
      prevMarginalRate: before.marginalRate,
      newMarginalRate: after.marginalRate,
      crossedBracket,
      deltaTax,
      deltaTakeHome,
      extraDollarsInHigherTier,
      message
    };
  }
  function calculateSalesTaxComparison(salesTaxRatePct, essentialsExempt) {
    const rate = Math.max(0, salesTaxRatePct) / 100;
    const exemptMultiplier = essentialsExempt ? 0.45 : 1;
    const hhAIncome = 25e3;
    const hhATaxable = Math.round(2e4 * exemptMultiplier);
    const hhASalesTax = Math.round(hhATaxable * rate);
    const hhAIncCalc = calculateProgressiveTax(hhAIncome, false);
    const hhBIncome = 125e3;
    const hhBTaxable = Math.round(35e3 * (essentialsExempt ? 0.72 : 1));
    const hhBSalesTax = Math.round(hhBTaxable * rate);
    const hhBIncCalc = calculateProgressiveTax(hhBIncome, false);
    return [
      {
        name: "Household A",
        income: hhAIncome,
        taxableSpending: hhATaxable,
        spendingShare: hhATaxable / hhAIncome,
        salesTaxPaid: hhASalesTax,
        salesEffectiveRate: hhASalesTax / hhAIncome,
        incomeTaxPaid: hhAIncCalc.totalTax,
        incomeEffectiveRate: hhAIncCalc.effectiveRate
      },
      {
        name: "Household B",
        income: hhBIncome,
        taxableSpending: hhBTaxable,
        spendingShare: hhBTaxable / hhBIncome,
        salesTaxPaid: hhBSalesTax,
        salesEffectiveRate: hhBSalesTax / hhBIncome,
        incomeTaxPaid: hhBIncCalc.totalTax,
        incomeEffectiveRate: hhBIncCalc.effectiveRate
      }
    ];
  }
  function formatCurrency(value) {
    return "$" + Math.round(value).toLocaleString("en-US");
  }
  function formatPercent(ratio, decimals = 1) {
    return (ratio * 100).toFixed(decimals) + "%";
  }

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    callbacks;
    bgImage;
    valveSprite;
    communityIcon;
    pipesGfx;
    liquidGfx;
    glassGfx;
    fxGfx;
    bucketHeaderTexts = [];
    bucketRangeTexts = [];
    bucketFooterTexts = [];
    communityTitleText;
    communityValueText;
    grantBadgeText;
    valveHintText;
    bucketRects = [];
    communityRect = { x: 0, y: 0, w: 100, h: 160 };
    // Simulation state
    targetIncome = 0;
    visualIncome = 0;
    safetyGrantActive = false;
    isPouring = false;
    demoMode = true;
    simTime = 0;
    greenFlashAlpha = 0;
    prevFullCount = 0;
    bubbles = [];
    sparkles = [];
    valvePointerDown = false;
    constructor(callbacks) {
      super({ key: "LabScene" });
      this.callbacks = callbacks;
    }
    init() {
      this.simTime = 0;
      this.greenFlashAlpha = 0;
      this.prevFullCount = 0;
      this.valvePointerDown = false;
      this.bubbles = [];
      this.sparkles = [];
      this.bucketHeaderTexts = [];
      this.bucketRangeTexts = [];
      this.bucketFooterTexts = [];
    }
    preload() {
      this.load.image("lab_bg", "assets/backgrounds/lab_bg.png");
      this.load.image("valve", "assets/sprites/valve.png");
      this.load.image("community_icon", "assets/sprites/community_icon.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "lab_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.pipesGfx = this.add.graphics().setDepth(2);
      this.liquidGfx = this.add.graphics().setDepth(4);
      this.glassGfx = this.add.graphics().setDepth(6);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.valveSprite = this.add.image(0, 0, "valve").setOrigin(0.5, 0.5).setDepth(7).setInteractive({ useHandCursor: true });
      this.valveSprite.on("pointerdown", () => {
        if (this.demoMode) return;
        this.valvePointerDown = true;
        this.callbacks.onValvePourStart();
      });
      this.input.on("pointerup", () => {
        if (this.valvePointerDown) {
          this.valvePointerDown = false;
          this.callbacks.onValvePourEnd();
        }
      });
      this.communityIcon = this.add.image(0, 0, "community_icon").setOrigin(0.5, 0.5).setDepth(7);
      for (let i = 0; i < TAX_BRACKETS.length; i++) {
        const b = TAX_BRACKETS[i];
        const header = this.add.text(0, 0, `${Math.round(b.rate * 100)}%`, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "20px",
          fontStyle: "bold",
          color: b.colorHex,
          stroke: "#06101c",
          strokeThickness: 4
        }).setOrigin(0.5, 1).setDepth(9);
        const range = this.add.text(0, 0, `${this.shortMoney(b.min)}\u2013${this.shortMoney(b.max)}`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: "#cbd5e1",
          stroke: "#06101c",
          strokeThickness: 3
        }).setOrigin(0.5, 1).setDepth(9);
        const footer = this.add.text(0, 0, "$0\nTax: $0", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "12px",
          fontStyle: "bold",
          color: "#f1f5f9",
          align: "center",
          stroke: "#06101c",
          strokeThickness: 3
        }).setOrigin(0.5, 0).setDepth(9);
        this.bucketHeaderTexts.push(header);
        this.bucketRangeTexts.push(range);
        this.bucketFooterTexts.push(footer);
      }
      this.communityTitleText = this.add.text(0, 0, "COMMUNITY\nSERVICES", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#34d399",
        align: "center",
        stroke: "#06101c",
        strokeThickness: 4
      }).setOrigin(0.5, 1).setDepth(9);
      this.communityValueText = this.add.text(0, 0, "Overflow\n$0", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#a7f3d0",
        align: "center",
        stroke: "#06101c",
        strokeThickness: 3
      }).setOrigin(0.5, 0).setDepth(9);
      this.grantBadgeText = this.add.text(0, 0, "SAFETY GRANT", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#042f2e",
        backgroundColor: "#34d399",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(10).setVisible(false);
      this.valveHintText = this.add.text(0, 0, "HOLD VALVE", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#67e8f9",
        stroke: "#06101c",
        strokeThickness: 3
      }).setOrigin(0.5, 1).setDepth(9);
      for (let i = 0; i < 28; i++) {
        this.bubbles.push({
          bucketIdx: i % 5,
          nx: 0.14 + Math.random() * 0.72,
          ny: Math.random(),
          speed: 0.18 + Math.random() * 0.34,
          radius: 2 + Math.random() * 2.8,
          alpha: 0.25 + Math.random() * 0.4
        });
      }
      this.layoutScene(this.scale.width, this.scale.height);
      this.scale.off("resize", this.handleResize, this);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.callbacks.onReady();
    }
    handleResize(gameSize) {
      this.layoutScene(gameSize.width, gameSize.height);
    }
    shortMoney(n) {
      if (n === 0) return "$0";
      if (n >= 1e3) {
        const k = n / 1e3;
        return "$" + (Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)) + "k";
      }
      return "$" + n;
    }
    layoutScene(w, h) {
      if (this.bgImage) {
        this.bgImage.setPosition(w / 2, h / 2);
        const tex = this.textures.get("lab_bg").getSourceImage();
        const scaleX = w / (tex.width || 2048);
        const scaleY = h / (tex.height || 1024);
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      const isShort = h <= 460;
      const isNarrow = w <= 720;
      const topSafe = isShort ? 82 : 132;
      const bottomSafe = isShort ? 108 : isNarrow ? 178 : 154;
      const usableH = Math.max(115, h - topSafe - bottomSafe);
      const sidePad = Math.max(18, Math.min(64, w * 0.045));
      const usableW = Math.max(260, w - sidePad * 2);
      const gap = Math.max(16, Math.min(44, usableW * 0.036));
      const totalSlots = 4.85;
      const bucketW = Math.min(148, Math.max(58, (usableW - gap * 4) / totalSlots));
      const commW = bucketW * 0.85;
      const totalRowW = bucketW * 4 + commW + gap * 4;
      const startX = (w - totalRowW) / 2;
      const stepDrop = isShort ? 5 : 9;
      const headerReserve = isShort ? 34 : 50;
      const footerReserve = isShort ? 26 : 36;
      const maxBucketH = Math.max(70, Math.min(238, usableH - headerReserve - footerReserve - stepDrop * 4));
      this.bucketRects = [];
      for (let i = 0; i < 4; i++) {
        const bx = startX + i * (bucketW + gap);
        const by = topSafe + headerReserve + i * stepDrop;
        this.bucketRects.push({ x: bx, y: by, w: bucketW, h: maxBucketH });
      }
      const cx = startX + 4 * (bucketW + gap);
      const cy = topSafe + headerReserve + 4 * stepDrop;
      this.communityRect = { x: cx, y: cy, w: commW, h: maxBucketH };
      const b0 = this.bucketRects[0];
      const valveScale = isShort ? 0.22 : Math.min(0.32, bucketW / 360);
      this.valveSprite.setPosition(b0.x + b0.w * 0.28, Math.max(topSafe + 12, b0.y - (isShort ? 20 : 30))).setScale(valveScale);
      this.valveHintText.setPosition(b0.x + b0.w * 0.28, this.valveSprite.y - (isShort ? 16 : 26)).setFontSize(isShort ? "10px" : "11px").setVisible(!this.demoMode && !isShort);
      const iconScale = Math.min(0.28, commW * 0.56 / 256);
      this.communityIcon.setPosition(
        this.communityRect.x + this.communityRect.w * 0.5,
        this.communityRect.y + this.communityRect.h * 0.36
      ).setScale(iconScale);
      const headerFont = isShort ? "15px" : isNarrow ? "16px" : "20px";
      const rangeFont = isShort ? "9px" : "11px";
      const footerFont = isShort ? "10px" : "12px";
      for (let i = 0; i < 4; i++) {
        const r = this.bucketRects[i];
        const cxMid = r.x + r.w * 0.5;
        const headerY = r.y - (isShort ? 14 : 19);
        const rangeY = r.y - 3;
        this.bucketHeaderTexts[i].setFontSize(headerFont).setPosition(i === 0 ? r.x + r.w - 4 : cxMid, headerY).setOrigin(i === 0 ? 1 : 0.5, 1);
        this.bucketRangeTexts[i].setFontSize(rangeFont).setPosition(i === 0 ? r.x + r.w - 4 : cxMid, rangeY).setOrigin(i === 0 ? 1 : 0.5, 1);
        this.bucketFooterTexts[i].setFontSize(footerFont).setPosition(cxMid, r.y + r.h + (isShort ? 3 : 6));
      }
      this.communityTitleText.setFontSize(isShort ? "10px" : "13px").setPosition(this.communityRect.x + this.communityRect.w * 0.5, this.communityRect.y - 4);
      this.communityValueText.setFontSize(isShort ? "10px" : "11px").setPosition(
        this.communityRect.x + this.communityRect.w * 0.5,
        this.communityRect.y + this.communityRect.h + (isShort ? 3 : 6)
      );
      this.grantBadgeText.setPosition(b0.x + b0.w * 0.5, b0.y + b0.h - 16);
    }
    setDemoMode(demo) {
      this.demoMode = demo;
      if (this.valveHintText) {
        this.valveHintText.setVisible(!demo && this.scale.height > 460);
      }
    }
    setTargetState(income, safetyGrant, pouring) {
      this.targetIncome = Math.max(0, Math.min(MAX_INCOME, income));
      this.safetyGrantActive = safetyGrant;
      this.isPouring = pouring;
    }
    snapVisualIncome(income) {
      this.targetIncome = Math.max(0, Math.min(MAX_INCOME, income));
      this.visualIncome = this.targetIncome;
      const calc = calculateProgressiveTax(this.visualIncome, this.safetyGrantActive);
      this.prevFullCount = calc.brackets.filter((b) => b.isFull).length;
    }
    triggerSuccessFlash() {
      this.greenFlashAlpha = 1;
      for (let i = 0; i < this.bucketRects.length; i++) {
        const r = this.bucketRects[i];
        for (let k = 0; k < 10; k++) {
          this.sparkles.push({
            x: r.x + Math.random() * r.w,
            y: r.y + Math.random() * r.h * 0.6,
            vx: (Math.random() - 0.5) * 110,
            vy: -40 - Math.random() * 110,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.5,
            color: k % 2 === 0 ? 3462041 : 6809849,
            size: 2.5 + Math.random() * 3
          });
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSim(dt);
    }
    stepSim(dt) {
      this.simTime += dt;
      if (this.demoMode) {
        const wave = 0.5 - 0.5 * Math.cos(this.simTime * 0.42);
        this.visualIncome = 8e3 + wave * 16e4;
      } else {
        const diff = this.targetIncome - this.visualIncome;
        if (Math.abs(diff) < 40) {
          this.visualIncome = this.targetIncome;
        } else {
          this.visualIncome += diff * Math.min(1, dt * 11);
        }
      }
      if (this.greenFlashAlpha > 0) {
        this.greenFlashAlpha = Math.max(0, this.greenFlashAlpha - dt * 1.35);
      }
      const calc = calculateProgressiveTax(this.visualIncome, this.safetyGrantActive);
      if (!this.demoMode) {
        const fullCount = calc.brackets.filter((b) => b.isFull).length;
        if (fullCount > this.prevFullCount) {
          this.callbacks.onTierOverflow(fullCount);
          const targetIdx = Math.min(3, fullCount);
          const r = this.bucketRects[targetIdx];
          if (r) {
            for (let k = 0; k < 8; k++) {
              this.sparkles.push({
                x: r.x + r.w * 0.25,
                y: r.y + r.h * 0.4,
                vx: (Math.random() - 0.3) * 70,
                vy: -30 - Math.random() * 60,
                life: 0,
                maxLife: 0.45 + Math.random() * 0.3,
                color: TAX_BRACKETS[targetIdx].glowInt,
                size: 2.2 + Math.random() * 2
              });
            }
          }
        }
        this.prevFullCount = fullCount;
      }
      for (const b of this.bubbles) {
        b.ny += b.speed * dt;
        if (b.ny > 0.96) {
          b.ny = 0.04;
          b.nx = 0.12 + Math.random() * 0.76;
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 150 * dt;
        if (sp.life >= sp.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
      this.drawApparatus(calc);
    }
    drawApparatus(calc) {
      if (!this.pipesGfx || this.bucketRects.length < 4) return;
      this.pipesGfx.clear();
      this.liquidGfx.clear();
      this.glassGfx.clear();
      this.fxGfx.clear();
      for (let i = 0; i < 4; i++) {
        const src = this.bucketRects[i];
        const dst = i < 3 ? this.bucketRects[i + 1] : this.communityRect;
        const spoutY = src.y + 14;
        const startX = src.x + src.w;
        const endX = dst.x + dst.w * 0.22;
        this.pipesGfx.lineStyle(10, 1981023, 0.7);
        this.pipesGfx.beginPath();
        this.pipesGfx.moveTo(startX - 2, spoutY);
        this.pipesGfx.lineTo(endX, spoutY);
        this.pipesGfx.lineTo(endX, dst.y + 12);
        this.pipesGfx.strokePath();
        this.pipesGfx.lineStyle(2, 6809849, 0.35);
        this.pipesGfx.beginPath();
        this.pipesGfx.moveTo(startX - 2, spoutY - 4);
        this.pipesGfx.lineTo(endX + 4, spoutY - 4);
        this.pipesGfx.strokePath();
        const isSpilling = i < 3 ? calc.brackets[i].isFull && calc.brackets[i + 1].dollarsInBucket > 0 : calc.brackets[3].isFull && calc.overflowIncome > 0;
        if (isSpilling) {
          const streamColor = i < 3 ? TAX_BRACKETS[i].colorInt : 3462041;
          const dstFill = i < 3 ? calc.brackets[i + 1].fillRatio : Math.min(1, calc.overflowIncome / (MAX_INCOME - TOP_BRACKET_CAP));
          const surfaceY = dst.y + dst.h - Math.max(4, dst.h * dstFill);
          this.liquidGfx.lineStyle(5, streamColor, 0.9);
          this.liquidGfx.beginPath();
          this.liquidGfx.moveTo(startX - 2, spoutY);
          this.liquidGfx.lineTo(endX, spoutY);
          this.liquidGfx.lineTo(endX, surfaceY);
          this.liquidGfx.strokePath();
          const pulse = this.simTime * 80 % 18;
          this.fxGfx.fillStyle(16777215, 0.65);
          for (let py = spoutY + pulse; py < surfaceY - 4; py += 18) {
            this.fxGfx.fillCircle(endX, py, 2.2);
          }
        }
      }
      const b0 = this.bucketRects[0];
      const valveTipX = this.valveSprite.x;
      const valveTipY = this.valveSprite.y + this.valveSprite.displayHeight * 0.44;
      const b0SurfaceY = b0.y + b0.h - Math.max(4, b0.h * calc.brackets[0].fillRatio);
      if (this.isPouring || this.demoMode) {
        const streamW = this.isPouring ? 7 : 4;
        this.liquidGfx.lineStyle(streamW, 2282478, 0.88);
        this.liquidGfx.beginPath();
        this.liquidGfx.moveTo(valveTipX, valveTipY);
        this.liquidGfx.lineTo(valveTipX, b0SurfaceY);
        this.liquidGfx.strokePath();
        this.fxGfx.lineStyle(2, 14742270, 0.7);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(valveTipX - 1, valveTipY);
        this.fxGfx.lineTo(valveTipX - 1, b0SurfaceY);
        this.fxGfx.strokePath();
      }
      if (!this.demoMode && !this.isPouring && this.visualIncome < 500) {
        const pulseR = 26 + Math.sin(this.simTime * 4) * 5;
        this.fxGfx.lineStyle(2, 2282478, 0.45 + 0.25 * Math.sin(this.simTime * 4));
        this.fxGfx.strokeCircle(this.valveSprite.x, this.valveSprite.y, pulseR);
      }
      for (let i = 0; i < 4; i++) {
        const r = this.bucketRects[i];
        const bf = calc.brackets[i];
        this.drawCylinder(
          r,
          bf.fillRatio,
          bf.config.colorInt,
          bf.config.glowInt,
          bf.config.rate,
          i,
          bf.isActive
        );
        const dollarsText = formatCurrency(bf.dollarsInBucket);
        const taxText = `Tax: ${formatCurrency(bf.taxInBucket)}`;
        this.bucketFooterTexts[i].setText(`${dollarsText}
${taxText}`);
      }
      const overflowCap = MAX_INCOME - TOP_BRACKET_CAP;
      const commFill = Math.min(1, calc.overflowIncome / overflowCap);
      this.drawCylinder(
        this.communityRect,
        commFill,
        1096065,
        7268279,
        0,
        4,
        calc.overflowIncome > 0
      );
      this.communityValueText.setText(`Overflow
${formatCurrency(calc.overflowIncome)}`);
      const showGrant = this.safetyGrantActive && calc.safetyGrantCredit > 0;
      this.grantBadgeText.setVisible(showGrant).setText(`GRANT -${formatCurrency(calc.safetyGrantCredit)}`);
      for (const sp of this.sparkles) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        this.fxGfx.fillStyle(sp.color, alpha);
        this.fxGfx.fillCircle(sp.x, sp.y, sp.size);
      }
    }
    drawCylinder(r, fillRatio, colorInt, glowInt, taxRate, bucketIdx, isActive) {
      const pad = 4;
      const innerX = r.x + pad;
      const innerW = r.w - pad * 2;
      const innerH = r.h - pad * 2;
      const innerBottom = r.y + r.h - pad;
      this.pipesGfx.fillStyle(595238, 0.72);
      this.pipesGfx.fillRoundedRect(r.x, r.y, r.w, r.h, 10);
      if (fillRatio > 2e-3) {
        const clamped = Math.min(1, fillRatio);
        const liqH = Math.max(4, innerH * clamped);
        const liqTop = innerBottom - liqH;
        const bodyColor = this.greenFlashAlpha > 0.1 ? 3462041 : colorInt;
        this.liquidGfx.fillStyle(bodyColor, 0.68);
        this.liquidGfx.fillRoundedRect(innerX, liqTop, innerW, liqH, {
          tl: 3,
          tr: 3,
          bl: 7,
          br: 7
        });
        if (taxRate > 0 && liqH > 10) {
          const taxH = Math.max(4, liqH * taxRate);
          this.liquidGfx.fillStyle(594722, 0.44);
          this.liquidGfx.fillRect(innerX, liqTop, innerW, taxH);
          this.liquidGfx.lineStyle(1.5, glowInt, 0.85);
          this.liquidGfx.beginPath();
          this.liquidGfx.moveTo(innerX, liqTop + taxH);
          this.liquidGfx.lineTo(innerX + innerW, liqTop + taxH);
          this.liquidGfx.strokePath();
        }
        this.liquidGfx.lineStyle(2.5, glowInt, 0.95);
        this.liquidGfx.beginPath();
        const segs = 12;
        for (let s = 0; s <= segs; s++) {
          const px = innerX + innerW * s / segs;
          const amp = this.isPouring || this.demoMode ? 2.6 : 1.3;
          const py = liqTop + Math.sin(this.simTime * 5.2 + s * 0.8 + bucketIdx * 1.4) * amp;
          if (s === 0) this.liquidGfx.moveTo(px, py);
          else this.liquidGfx.lineTo(px, py);
        }
        this.liquidGfx.strokePath();
        for (const b of this.bubbles) {
          if (b.bucketIdx !== bucketIdx) continue;
          const bx = innerX + b.nx * innerW;
          const by = innerBottom - b.ny * liqH;
          if (by > liqTop + 4) {
            this.liquidGfx.fillStyle(16777215, b.alpha);
            this.liquidGfx.fillCircle(bx, by, b.radius);
          }
        }
      }
      this.glassGfx.lineStyle(1, 9741240, 0.35);
      for (let t = 1; t <= 3; t++) {
        const ty = r.y + r.h * t / 4;
        this.glassGfx.beginPath();
        this.glassGfx.moveTo(r.x + r.w - 10, ty);
        this.glassGfx.lineTo(r.x + r.w - 3, ty);
        this.glassGfx.strokePath();
      }
      this.glassGfx.fillStyle(16777215, 0.14);
      this.glassGfx.fillRoundedRect(r.x + 6, r.y + 8, 5, r.h - 16, 3);
      const borderColor = this.greenFlashAlpha > 0.05 ? 3462041 : isActive ? glowInt : 3359061;
      const borderAlpha = this.greenFlashAlpha > 0.05 ? 1 : isActive ? 0.9 : 0.65;
      const borderWidth = this.greenFlashAlpha > 0.05 ? 3.5 : isActive ? 2.4 : 1.8;
      this.glassGfx.lineStyle(borderWidth, borderColor, borderAlpha);
      this.glassGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 10);
      if (this.greenFlashAlpha > 0.02) {
        this.fxGfx.fillStyle(3462041, this.greenFlashAlpha * 0.32);
        this.fxGfx.fillRoundedRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      }
    }
  };

  // src/ui.ts
  var LabUI = class {
    cb;
    titleOverlay;
    uiRoot;
    startBtn;
    scenarioTabsEl;
    scoreEl;
    muteBtn;
    salesTaxBtn;
    objectiveBar;
    objectiveText;
    nextScenarioBtn;
    mythToast;
    mythMsg;
    mythTimeout = null;
    valIncome;
    valTax;
    valTakehome;
    valMarginal;
    valEffective;
    pourBtn;
    incomeSlider;
    sliderReadout;
    raise5kBtn;
    raise10kBtn;
    minus5kBtn;
    grantBtn;
    resetBtn;
    salesModal;
    closeSalesBtn;
    salesRateSlider;
    salesRateLabel;
    exemptBtn;
    hhASpend;
    hhASalesPct;
    hhASalesBar;
    hhAIncPct;
    hhAIncBar;
    hhBSpend;
    hhBSalesPct;
    hhBSalesBar;
    hhBIncPct;
    hhBIncBar;
    salesTakeaway;
    tabButtons = /* @__PURE__ */ new Map();
    currentScenarioId = "first_job";
    constructor(callbacks) {
      this.cb = callbacks;
      this.titleOverlay = this.must("title-overlay");
      this.uiRoot = this.must("ui-root");
      this.startBtn = this.must("btn-start-game");
      this.scenarioTabsEl = this.must("scenario-tabs");
      this.scoreEl = this.must("hud-score");
      this.muteBtn = this.must("btn-mute");
      this.salesTaxBtn = this.must("btn-sales-tax");
      this.objectiveBar = this.must("objective-bar");
      this.objectiveText = this.must("objective-text");
      this.nextScenarioBtn = this.must("btn-next-scenario");
      this.mythToast = this.must("myth-toast");
      this.mythMsg = this.must("myth-msg");
      this.valIncome = this.must("val-income");
      this.valTax = this.must("val-tax");
      this.valTakehome = this.must("val-takehome");
      this.valMarginal = this.must("val-marginal");
      this.valEffective = this.must("val-effective");
      this.pourBtn = this.must("btn-pour");
      this.incomeSlider = this.must("income-slider");
      this.sliderReadout = this.must("slider-readout");
      this.raise5kBtn = this.must("btn-raise-5k");
      this.raise10kBtn = this.must("btn-raise-10k");
      this.minus5kBtn = this.must("btn-minus-5k");
      this.grantBtn = this.must("btn-grant");
      this.resetBtn = this.must("btn-reset");
      this.salesModal = this.must("sales-tax-modal");
      this.closeSalesBtn = this.must("btn-close-sales");
      this.salesRateSlider = this.must("sales-rate-slider");
      this.salesRateLabel = this.must("sales-rate-label");
      this.exemptBtn = this.must("btn-exempt-essentials");
      this.hhASpend = this.must("hh-a-spend");
      this.hhASalesPct = this.must("hh-a-sales-pct");
      this.hhASalesBar = this.must("hh-a-sales-bar");
      this.hhAIncPct = this.must("hh-a-inc-pct");
      this.hhAIncBar = this.must("hh-a-inc-bar");
      this.hhBSpend = this.must("hh-b-spend");
      this.hhBSalesPct = this.must("hh-b-sales-pct");
      this.hhBSalesBar = this.must("hh-b-sales-bar");
      this.hhBIncPct = this.must("hh-b-inc-pct");
      this.hhBIncBar = this.must("hh-b-inc-bar");
      this.salesTakeaway = this.must("sales-takeaway");
      this.buildScenarioTabs();
      this.bindEvents();
    }
    must(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    buildScenarioTabs() {
      this.scenarioTabsEl.innerHTML = "";
      for (const sc of SCENARIOS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scenario-tab";
        btn.dataset.scenario = sc.id;
        btn.innerHTML = `<span class="tab-check">\u25CB</span><span>${sc.shortTitle}</span>`;
        btn.addEventListener("click", () => this.cb.onSelectScenario(sc.id));
        this.scenarioTabsEl.appendChild(btn);
        this.tabButtons.set(sc.id, btn);
      }
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => this.cb.onStart());
      const endPour = () => {
        this.pourBtn.classList.remove("pouring");
        this.cb.onPourEnd();
      };
      this.pourBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.pourBtn.classList.add("pouring");
        this.cb.onPourStart();
      });
      this.pourBtn.addEventListener("pointerup", endPour);
      this.pourBtn.addEventListener("pointerleave", endPour);
      this.pourBtn.addEventListener("pointercancel", endPour);
      this.incomeSlider.addEventListener("input", () => {
        this.cb.onSliderIncome(Number(this.incomeSlider.value));
      });
      this.raise5kBtn.addEventListener("click", () => this.cb.onGiveRaise(5e3));
      this.raise10kBtn.addEventListener("click", () => this.cb.onGiveRaise(1e4));
      this.minus5kBtn.addEventListener("click", () => this.cb.onGiveRaise(-5e3));
      this.grantBtn.addEventListener("click", () => this.cb.onToggleGrant());
      this.resetBtn.addEventListener("click", () => this.cb.onReset());
      this.muteBtn.addEventListener("click", () => this.cb.onToggleMute());
      this.salesTaxBtn.addEventListener("click", () => this.cb.onToggleSalesModal(true));
      this.closeSalesBtn.addEventListener("click", () => this.cb.onToggleSalesModal(false));
      this.salesRateSlider.addEventListener("input", () => {
        this.cb.onSalesRateChange(Number(this.salesRateSlider.value));
      });
      this.exemptBtn.addEventListener("click", () => this.cb.onToggleExemptEssentials());
      this.nextScenarioBtn.addEventListener("click", () => {
        const idx = SCENARIOS.findIndex((s) => s.id === this.currentScenarioId);
        const next = SCENARIOS[(idx + 1) % SCENARIOS.length];
        this.cb.onSelectScenario(next.id);
      });
    }
    setStartReady(ready) {
      this.startBtn.disabled = !ready;
      this.startBtn.textContent = ready ? "Enter Lab" : "Loading Lab...";
    }
    showPlaying() {
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
    }
    setPouringVisual(pouring) {
      this.pourBtn.classList.toggle("pouring", pouring);
      this.pourBtn.textContent = pouring ? "Pouring..." : "Hold to Pour";
    }
    updateMute(muted) {
      this.muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
    updateHUD(params) {
      const { income, safetyGrantActive, score, scenarioId, completedScenarios } = params;
      this.currentScenarioId = scenarioId;
      const calc = calculateProgressiveTax(income, safetyGrantActive);
      this.scoreEl.textContent = score.toLocaleString("en-US");
      this.valIncome.textContent = formatCurrency(calc.income);
      this.valTax.textContent = formatCurrency(calc.totalTax);
      this.valTakehome.textContent = formatCurrency(calc.takeHomePay);
      this.valMarginal.textContent = `${Math.round(calc.marginalRate * 100)}%`;
      this.valEffective.textContent = formatPercent(calc.effectiveRate, 1);
      this.incomeSlider.value = String(Math.round(calc.income));
      this.sliderReadout.textContent = `${formatCurrency(calc.income)} / ${formatCurrency(MAX_INCOME)}`;
      this.grantBtn.textContent = safetyGrantActive ? "Safety Grant: ON" : "Safety Grant: OFF";
      this.grantBtn.classList.toggle("grant-on", safetyGrantActive);
      for (const sc of SCENARIOS) {
        const btn = this.tabButtons.get(sc.id);
        if (!btn) continue;
        const isDone = completedScenarios.includes(sc.id);
        btn.classList.toggle("active", sc.id === scenarioId);
        btn.classList.toggle("completed", isDone);
        const checkEl = btn.querySelector(".tab-check");
        if (checkEl) checkEl.textContent = isDone ? "\u2713" : "\u25CB";
      }
      const scDef = getScenarioById(scenarioId);
      const isCompleted = completedScenarios.includes(scenarioId);
      this.objectiveBar.classList.toggle("success", isCompleted);
      if (isCompleted) {
        this.objectiveText.innerHTML = `<strong>BALANCED!</strong> ${scDef.successText}`;
        const hasNext = scenarioId !== "freeplay";
        this.nextScenarioBtn.classList.toggle("hidden", !hasNext);
      } else {
        this.objectiveText.innerHTML = `<strong>${scDef.title}:</strong> ${scDef.goalText}`;
        this.nextScenarioBtn.classList.add("hidden");
      }
    }
    showMythBuster(comparison) {
      if (!comparison.message) return;
      this.mythMsg.textContent = comparison.message;
      this.mythToast.classList.remove("hidden");
      if (this.mythTimeout !== null) {
        window.clearTimeout(this.mythTimeout);
      }
      this.mythTimeout = window.setTimeout(() => {
        this.mythToast.classList.add("hidden");
        this.mythTimeout = null;
      }, 6500);
    }
    hideMythBuster() {
      this.mythToast.classList.add("hidden");
      if (this.mythTimeout !== null) {
        window.clearTimeout(this.mythTimeout);
        this.mythTimeout = null;
      }
    }
    updateSalesTaxModal(open, ratePct, essentialsExempt) {
      this.salesModal.classList.toggle("hidden", !open);
      this.salesRateSlider.value = String(ratePct);
      this.salesRateLabel.textContent = `${ratePct.toFixed(1)}%`;
      this.exemptBtn.textContent = essentialsExempt ? "Essentials Exemption: ON" : "Essentials Exemption: OFF";
      this.exemptBtn.classList.toggle("grant-on", essentialsExempt);
      const [hhA, hhB] = calculateSalesTaxComparison(ratePct, essentialsExempt);
      this.hhASpend.textContent = `Taxable essentials: ${formatCurrency(hhA.taxableSpending)} (${Math.round(hhA.spendingShare * 100)}% of income)`;
      this.hhASalesPct.textContent = `${formatPercent(hhA.salesEffectiveRate, 1)} (${formatCurrency(hhA.salesTaxPaid)})`;
      this.hhASalesBar.style.width = `${Math.min(100, hhA.salesEffectiveRate / 0.12 * 100)}%`;
      this.hhAIncPct.textContent = `${formatPercent(hhA.incomeEffectiveRate, 1)} (${formatCurrency(hhA.incomeTaxPaid)})`;
      this.hhAIncBar.style.width = `${Math.min(100, hhA.incomeEffectiveRate / 0.25 * 100)}%`;
      this.hhBSpend.textContent = `Taxable essentials: ${formatCurrency(hhB.taxableSpending)} (${Math.round(hhB.spendingShare * 100)}% of income)`;
      this.hhBSalesPct.textContent = `${formatPercent(hhB.salesEffectiveRate, 1)} (${formatCurrency(hhB.salesTaxPaid)})`;
      this.hhBSalesBar.style.width = `${Math.min(100, hhB.salesEffectiveRate / 0.12 * 100)}%`;
      this.hhBIncPct.textContent = `${formatPercent(hhB.incomeEffectiveRate, 1)} (${formatCurrency(hhB.incomeTaxPaid)})`;
      this.hhBIncBar.style.width = `${Math.min(100, hhB.incomeEffectiveRate / 0.25 * 100)}%`;
      const ratio = hhB.salesEffectiveRate > 0 ? hhA.salesEffectiveRate / hhB.salesEffectiveRate : 1;
      const isRelieved = hhA.salesEffectiveRate < 0.035;
      this.salesTakeaway.classList.toggle("balanced", isRelieved);
      if (ratePct === 0) {
        this.salesTakeaway.textContent = "With 0% sales tax, there is no regressive sales tax pinch\u2014compare how the progressive income tax scales smoothly with ability to pay.";
      } else if (isRelieved) {
        this.salesTakeaway.textContent = `Balanced! Household A's sales tax burden dropped to ${formatPercent(hhA.salesEffectiveRate, 1)} of income, cushioning lower-income families against regressive flat-rate taxes.`;
      } else {
        this.salesTakeaway.textContent = `At ${ratePct.toFixed(1)}% flat sales tax, Household A pays ${ratio.toFixed(1)}\xD7 the share of income (${formatPercent(hhA.salesEffectiveRate, 1)}) compared to Household B (${formatPercent(hhB.salesEffectiveRate, 1)})\u2014a classic regressive tax! Toggle Essentials Exemption or lower the rate below 3.5% burden.`;
      }
    }
  };

  // src/main.ts
  var TaxBracketGame = class {
    audio;
    ui;
    scene;
    phaserGame;
    screen = "title";
    income = 0;
    score = 0;
    civicBonusAwarded = 0;
    scenarioId = "first_job";
    completedScenarios = /* @__PURE__ */ new Set();
    safetyGrantActive = false;
    salesTaxOpen = false;
    salesTaxRate = 8;
    essentialsExempt = false;
    pouring = false;
    paused = false;
    lastFrameTs = 0;
    rafId = null;
    bubbleTimer = 0;
    constructor() {
      this.audio = new LabAudio();
      this.ui = new LabUI({
        onStart: () => this.startGame(),
        onSelectScenario: (id) => this.selectScenario(id),
        onSliderIncome: (val) => this.setIncome(val, false),
        onPourStart: () => this.startPouring(),
        onPourEnd: () => this.stopPouring(),
        onGiveRaise: (delta) => this.giveRaise(delta),
        onReset: () => this.resetCurrentScenario(),
        onToggleGrant: () => this.toggleSafetyGrant(),
        onToggleMute: () => this.toggleMute(),
        onToggleSalesModal: (open) => this.toggleSalesTax(open),
        onSalesRateChange: (rate) => this.setSalesTaxRate(rate),
        onToggleExemptEssentials: () => this.toggleEssentialsExempt()
      });
      this.ui.setStartReady(false);
      this.ui.updateMute(this.audio.isMuted());
      this.scene = new LabScene({
        onValvePourStart: () => this.startPouring(),
        onValvePourEnd: () => this.stopPouring(),
        onTierOverflow: (tierIdx) => {
          this.audio.playSplash();
          this.audio.playBubble(tierIdx);
        },
        onReady: () => {
          this.ui.setStartReady(true);
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#08101c",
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
      this.bindKeyboard();
      this.bindContextRecovery();
      this.registerWindowHandle();
      this.startLoop();
    }
    bindContextRecovery() {
      window.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (e.repeat && e.code !== "Space") return;
        if (e.code === "Space") {
          e.preventDefault();
          if (!this.pouring) this.startPouring();
        } else if (e.code === "ArrowUp" || e.code === "ArrowRight") {
          e.preventDefault();
          this.giveRaise(5e3);
        } else if (e.code === "ArrowDown" || e.code === "ArrowLeft") {
          e.preventDefault();
          this.giveRaise(-5e3);
        } else if (e.code === "KeyM") {
          this.toggleMute();
        } else if (e.code === "KeyS") {
          this.toggleSalesTax(!this.salesTaxOpen);
        } else if (e.code === "Escape" && this.salesTaxOpen) {
          this.toggleSalesTax(false);
        }
      });
      window.addEventListener("keyup", (e) => {
        if (e.code === "Space" && this.pouring) {
          this.stopPouring();
        }
      });
    }
    startLoop() {
      this.lastFrameTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTs) / 1e3));
        this.lastFrameTs = now;
        if (!this.paused) {
          this.stepPour(dt);
        }
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    stepPour(dt) {
      if (this.screen !== "playing" || !this.pouring) return;
      const pourRatePerSec = 28e3;
      const nextIncome = Math.min(MAX_INCOME, this.income + pourRatePerSec * dt);
      if (nextIncome !== this.income) {
        this.income = nextIncome;
        this.audio.updatePourPitch(this.income / MAX_INCOME);
        this.bubbleTimer += dt;
        if (this.bubbleTimer >= 0.24) {
          this.bubbleTimer = 0;
          const calc = calculateProgressiveTax(this.income, this.safetyGrantActive);
          const tierIdx = calc.brackets.filter((b) => b.isActive).length - 1;
          this.audio.playBubble(Math.max(0, tierIdx));
        }
        this.syncAll();
        this.evaluateScenarioGoals();
      } else {
        this.stopPouring();
      }
    }
    startGame() {
      if (this.screen === "playing") return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      this.scene.setDemoMode(false);
      this.ui.showPlaying();
      this.selectScenario("first_job", true);
    }
    selectScenario(id, silent = false) {
      if (!silent) {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
      }
      this.stopPouring();
      this.scenarioId = id;
      const def = getScenarioById(id);
      this.income = def.initialIncome;
      this.safetyGrantActive = def.initialSafetyGrant;
      this.salesTaxOpen = Boolean(def.openSalesModal);
      if (id === "sales_tax") {
        this.salesTaxRate = 8;
        this.essentialsExempt = false;
      }
      this.ui.hideMythBuster();
      this.scene.snapVisualIncome(this.income);
      this.syncAll();
      this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
    }
    resetCurrentScenario() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.selectScenario(this.scenarioId, true);
    }
    startPouring() {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.income >= MAX_INCOME) return;
      this.pouring = true;
      this.ui.setPouringVisual(true);
      this.audio.startPour(this.income / MAX_INCOME);
      this.scene.setTargetState(this.income, this.safetyGrantActive, true);
    }
    stopPouring() {
      if (!this.pouring) return;
      this.pouring = false;
      this.ui.setPouringVisual(false);
      this.audio.stopPour();
      this.scene.setTargetState(this.income, this.safetyGrantActive, false);
    }
    setIncome(rawIncome, playClick = true) {
      if (playClick) {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
      }
      const prev = this.income;
      const clamped = Math.max(0, Math.min(MAX_INCOME, Math.round(rawIncome)));
      this.income = clamped;
      if (clamped > prev) {
        const cmp = compareRaise(prev, clamped, this.safetyGrantActive);
        if (cmp.crossedBracket) {
          this.ui.showMythBuster(cmp);
        }
      }
      this.syncAll();
      this.evaluateScenarioGoals();
    }
    giveRaise(delta) {
      this.audio.unlockAndStartBgm();
      const prev = this.income;
      const next = Math.max(0, Math.min(MAX_INCOME, Math.round(prev + delta)));
      if (next === prev) return;
      this.income = next;
      if (delta > 0) {
        this.audio.playRaise();
        const cmp = compareRaise(prev, next, this.safetyGrantActive);
        this.ui.showMythBuster(cmp);
      } else {
        this.audio.playClick();
      }
      this.syncAll();
      this.evaluateScenarioGoals();
    }
    toggleSafetyGrant(force) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.safetyGrantActive = force !== void 0 ? force : !this.safetyGrantActive;
      this.syncAll();
      this.evaluateScenarioGoals();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.ui.updateMute(muted);
    }
    toggleSalesTax(open) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.salesTaxOpen = open !== void 0 ? open : !this.salesTaxOpen;
      this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
      this.evaluateScenarioGoals();
    }
    setSalesTaxRate(ratePct) {
      this.audio.unlockAndStartBgm();
      this.salesTaxRate = Math.max(0, Math.min(12, ratePct));
      this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
      this.evaluateScenarioGoals();
    }
    toggleEssentialsExempt(force) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.essentialsExempt = force !== void 0 ? force : !this.essentialsExempt;
      this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
      this.evaluateScenarioGoals();
    }
    evaluateScenarioGoals() {
      if (this.screen !== "playing") return;
      const overflow = Math.max(0, this.income - TOP_BRACKET_CAP);
      const desiredBonus = Math.floor(overflow / 5e3) * 25;
      if (desiredBonus > this.civicBonusAwarded) {
        this.score += desiredBonus - this.civicBonusAwarded;
        this.civicBonusAwarded = desiredBonus;
        this.syncHUDOnly();
      }
      if (this.completedScenarios.has(this.scenarioId)) return;
      let achieved = false;
      if (this.scenarioId === "first_job") {
        achieved = this.income >= 28500 && this.income <= 31500;
      } else if (this.scenarioId === "raise_myth") {
        achieved = this.income >= 45e3;
      } else if (this.scenarioId === "sales_tax") {
        const [hhA] = calculateSalesTaxComparison(this.salesTaxRate, this.essentialsExempt);
        achieved = hhA.salesEffectiveRate < 0.035;
      } else if (this.scenarioId === "freeplay") {
        achieved = this.income >= 155e3;
      }
      if (achieved) {
        const def = getScenarioById(this.scenarioId);
        this.completedScenarios.add(this.scenarioId);
        this.score += def.rewardScore;
        this.audio.playChime();
        this.scene.triggerSuccessFlash();
        if (this.pouring) {
          this.stopPouring();
        }
        this.syncHUDOnly();
      }
    }
    syncHUDOnly() {
      this.ui.updateHUD({
        income: this.income,
        safetyGrantActive: this.safetyGrantActive,
        score: this.score,
        scenarioId: this.scenarioId,
        completedScenarios: Array.from(this.completedScenarios)
      });
    }
    syncAll() {
      this.scene.setTargetState(this.income, this.safetyGrantActive, this.pouring);
      this.syncHUDOnly();
    }
    getSnapshot() {
      const calc = calculateProgressiveTax(this.income, this.safetyGrantActive);
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        player: {
          income: calc.income,
          marginalRate: calc.marginalRate,
          effectiveRate: calc.effectiveRate,
          takeHomePay: calc.takeHomePay
        },
        scenarioId: this.scenarioId,
        completedScenarios: Array.from(this.completedScenarios),
        salesTaxOpen: this.salesTaxOpen,
        salesTaxRate: this.salesTaxRate,
        essentialsExempt: this.essentialsExempt,
        safetyGrantActive: this.safetyGrantActive,
        pouring: this.pouring
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepPour(dt);
            self.scene.stepSim(dt);
          }
        },
        pause() {
          self.paused = true;
          self.phaserGame.scene.pause("LabScene");
        },
        resume() {
          self.paused = false;
          self.phaserGame.scene.resume("LabScene");
        },
        setIncome(income) {
          self.setIncome(income, false);
        },
        giveRaise(amount) {
          self.giveRaise(amount);
        },
        selectScenario(id) {
          self.selectScenario(id, true);
        },
        toggleSalesTax(open) {
          self.toggleSalesTax(open);
        },
        setSalesTaxRate(ratePct) {
          self.setSalesTaxRate(ratePct);
        },
        toggleEssentialsExempt(val) {
          self.toggleEssentialsExempt(val);
        },
        toggleSafetyGrant(val) {
          self.toggleSafetyGrant(val);
        },
        startGame() {
          self.startGame();
        }
      };
      window.game = handle;
    }
    dispose() {
      if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new TaxBracketGame();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWJDUTh0Zi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvdGF4TW9kZWwudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB7XG4gIE1BWF9JTkNPTUUsXG4gIFRPUF9CUkFDS0VUX0NBUCxcbiAgY2FsY3VsYXRlUHJvZ3Jlc3NpdmVUYXgsXG4gIGNhbGN1bGF0ZVNhbGVzVGF4Q29tcGFyaXNvbixcbiAgY29tcGFyZVJhaXNlLFxuICBnZXRTY2VuYXJpb0J5SWQsXG59IGZyb20gJy4vdGF4TW9kZWwnO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlLCBHYW1lU3RhdGVTbmFwc2hvdCwgU2NlbmFyaW9JZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpJztcblxuY2xhc3MgVGF4QnJhY2tldEdhbWUge1xuICBwcml2YXRlIGF1ZGlvOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSB1aTogTGFiVUk7XG4gIHByaXZhdGUgc2NlbmU6IExhYlNjZW5lO1xuICBwcml2YXRlIHBoYXNlckdhbWU6IFBoYXNlci5HYW1lO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgaW5jb21lID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgY2l2aWNCb251c0F3YXJkZWQgPSAwO1xuICBwcml2YXRlIHNjZW5hcmlvSWQ6IFNjZW5hcmlvSWQgPSAnZmlyc3Rfam9iJztcbiAgcHJpdmF0ZSBjb21wbGV0ZWRTY2VuYXJpb3MgPSBuZXcgU2V0PFNjZW5hcmlvSWQ+KCk7XG5cbiAgcHJpdmF0ZSBzYWZldHlHcmFudEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNhbGVzVGF4T3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHNhbGVzVGF4UmF0ZSA9IDguMDtcbiAgcHJpdmF0ZSBlc3NlbnRpYWxzRXhlbXB0ID0gZmFsc2U7XG4gIHByaXZhdGUgcG91cmluZyA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbGFzdEZyYW1lVHMgPSAwO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBidWJibGVUaW1lciA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuXG4gICAgdGhpcy51aSA9IG5ldyBMYWJVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25TZWxlY3RTY2VuYXJpbzogKGlkKSA9PiB0aGlzLnNlbGVjdFNjZW5hcmlvKGlkKSxcbiAgICAgIG9uU2xpZGVySW5jb21lOiAodmFsKSA9PiB0aGlzLnNldEluY29tZSh2YWwsIGZhbHNlKSxcbiAgICAgIG9uUG91clN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0UG91cmluZygpLFxuICAgICAgb25Qb3VyRW5kOiAoKSA9PiB0aGlzLnN0b3BQb3VyaW5nKCksXG4gICAgICBvbkdpdmVSYWlzZTogKGRlbHRhKSA9PiB0aGlzLmdpdmVSYWlzZShkZWx0YSksXG4gICAgICBvblJlc2V0OiAoKSA9PiB0aGlzLnJlc2V0Q3VycmVudFNjZW5hcmlvKCksXG4gICAgICBvblRvZ2dsZUdyYW50OiAoKSA9PiB0aGlzLnRvZ2dsZVNhZmV0eUdyYW50KCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25Ub2dnbGVTYWxlc01vZGFsOiAob3BlbikgPT4gdGhpcy50b2dnbGVTYWxlc1RheChvcGVuKSxcbiAgICAgIG9uU2FsZXNSYXRlQ2hhbmdlOiAocmF0ZSkgPT4gdGhpcy5zZXRTYWxlc1RheFJhdGUocmF0ZSksXG4gICAgICBvblRvZ2dsZUV4ZW1wdEVzc2VudGlhbHM6ICgpID0+IHRoaXMudG9nZ2xlRXNzZW50aWFsc0V4ZW1wdCgpLFxuICAgIH0pO1xuICAgIHRoaXMudWkuc2V0U3RhcnRSZWFkeShmYWxzZSk7XG4gICAgdGhpcy51aS51cGRhdGVNdXRlKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgTGFiU2NlbmUoe1xuICAgICAgb25WYWx2ZVBvdXJTdGFydDogKCkgPT4gdGhpcy5zdGFydFBvdXJpbmcoKSxcbiAgICAgIG9uVmFsdmVQb3VyRW5kOiAoKSA9PiB0aGlzLnN0b3BQb3VyaW5nKCksXG4gICAgICBvblRpZXJPdmVyZmxvdzogKHRpZXJJZHgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U3BsYXNoKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJ1YmJsZSh0aWVySWR4KTtcbiAgICAgIH0sXG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMudWkuc2V0U3RhcnRSZWFkeSh0cnVlKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwODEwMWMnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5iaW5kQ29udGV4dFJlY292ZXJ5KCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250ZXh0UmVjb3ZlcnkoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUucmVwZWF0ICYmIGUuY29kZSAhPT0gJ1NwYWNlJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICghdGhpcy5wb3VyaW5nKSB0aGlzLnN0YXJ0UG91cmluZygpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1VwJyB8fCBlLmNvZGUgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZ2l2ZVJhaXNlKDVfMDAwKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dEb3duJyB8fCBlLmNvZGUgPT09ICdBcnJvd0xlZnQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5naXZlUmFpc2UoLTVfMDAwKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVNdXRlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVMnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlU2FsZXNUYXgoIXRoaXMuc2FsZXNUYXhPcGVuKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRXNjYXBlJyAmJiB0aGlzLnNhbGVzVGF4T3Blbikge1xuICAgICAgICB0aGlzLnRvZ2dsZVNhbGVzVGF4KGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnICYmIHRoaXMucG91cmluZykge1xuICAgICAgICB0aGlzLnN0b3BQb3VyaW5nKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RGcmFtZVRzID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBQb3VyKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBQb3VyKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5wb3VyaW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBwb3VyUmF0ZVBlclNlYyA9IDI4XzAwMDtcbiAgICBjb25zdCBuZXh0SW5jb21lID0gTWF0aC5taW4oTUFYX0lOQ09NRSwgdGhpcy5pbmNvbWUgKyBwb3VyUmF0ZVBlclNlYyAqIGR0KTtcbiAgICBpZiAobmV4dEluY29tZSAhPT0gdGhpcy5pbmNvbWUpIHtcbiAgICAgIHRoaXMuaW5jb21lID0gbmV4dEluY29tZTtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlUG91clBpdGNoKHRoaXMuaW5jb21lIC8gTUFYX0lOQ09NRSk7XG4gICAgICB0aGlzLmJ1YmJsZVRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuYnViYmxlVGltZXIgPj0gMC4yNCkge1xuICAgICAgICB0aGlzLmJ1YmJsZVRpbWVyID0gMDtcbiAgICAgICAgY29uc3QgY2FsYyA9IGNhbGN1bGF0ZVByb2dyZXNzaXZlVGF4KHRoaXMuaW5jb21lLCB0aGlzLnNhZmV0eUdyYW50QWN0aXZlKTtcbiAgICAgICAgY29uc3QgdGllcklkeCA9IGNhbGMuYnJhY2tldHMuZmlsdGVyKChiKSA9PiBiLmlzQWN0aXZlKS5sZW5ndGggLSAxO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCdWJibGUoTWF0aC5tYXgoMCwgdGllcklkeCkpO1xuICAgICAgfVxuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB0aGlzLmV2YWx1YXRlU2NlbmFyaW9Hb2FscygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0b3BQb3VyaW5nKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NlbmUuc2V0RGVtb01vZGUoZmFsc2UpO1xuICAgIHRoaXMudWkuc2hvd1BsYXlpbmcoKTtcbiAgICB0aGlzLnNlbGVjdFNjZW5hcmlvKCdmaXJzdF9qb2InLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTY2VuYXJpbyhpZDogU2NlbmFyaW9JZCwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5zdG9wUG91cmluZygpO1xuICAgIHRoaXMuc2NlbmFyaW9JZCA9IGlkO1xuICAgIGNvbnN0IGRlZiA9IGdldFNjZW5hcmlvQnlJZChpZCk7XG4gICAgdGhpcy5pbmNvbWUgPSBkZWYuaW5pdGlhbEluY29tZTtcbiAgICB0aGlzLnNhZmV0eUdyYW50QWN0aXZlID0gZGVmLmluaXRpYWxTYWZldHlHcmFudDtcbiAgICB0aGlzLnNhbGVzVGF4T3BlbiA9IEJvb2xlYW4oZGVmLm9wZW5TYWxlc01vZGFsKTtcbiAgICBpZiAoaWQgPT09ICdzYWxlc190YXgnKSB7XG4gICAgICB0aGlzLnNhbGVzVGF4UmF0ZSA9IDguMDtcbiAgICAgIHRoaXMuZXNzZW50aWFsc0V4ZW1wdCA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLnVpLmhpZGVNeXRoQnVzdGVyKCk7XG4gICAgdGhpcy5zY2VuZS5zbmFwVmlzdWFsSW5jb21lKHRoaXMuaW5jb21lKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNhbGVzVGF4TW9kYWwodGhpcy5zYWxlc1RheE9wZW4sIHRoaXMuc2FsZXNUYXhSYXRlLCB0aGlzLmVzc2VudGlhbHNFeGVtcHQpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0Q3VycmVudFNjZW5hcmlvKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2VsZWN0U2NlbmFyaW8odGhpcy5zY2VuYXJpb0lkLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFBvdXJpbmcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMuaW5jb21lID49IE1BWF9JTkNPTUUpIHJldHVybjtcbiAgICB0aGlzLnBvdXJpbmcgPSB0cnVlO1xuICAgIHRoaXMudWkuc2V0UG91cmluZ1Zpc3VhbCh0cnVlKTtcbiAgICB0aGlzLmF1ZGlvLnN0YXJ0UG91cih0aGlzLmluY29tZSAvIE1BWF9JTkNPTUUpO1xuICAgIHRoaXMuc2NlbmUuc2V0VGFyZ2V0U3RhdGUodGhpcy5pbmNvbWUsIHRoaXMuc2FmZXR5R3JhbnRBY3RpdmUsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIHN0b3BQb3VyaW5nKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5wb3VyaW5nKSByZXR1cm47XG4gICAgdGhpcy5wb3VyaW5nID0gZmFsc2U7XG4gICAgdGhpcy51aS5zZXRQb3VyaW5nVmlzdWFsKGZhbHNlKTtcbiAgICB0aGlzLmF1ZGlvLnN0b3BQb3VyKCk7XG4gICAgdGhpcy5zY2VuZS5zZXRUYXJnZXRTdGF0ZSh0aGlzLmluY29tZSwgdGhpcy5zYWZldHlHcmFudEFjdGl2ZSwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIHNldEluY29tZShyYXdJbmNvbWU6IG51bWJlciwgcGxheUNsaWNrID0gdHJ1ZSk6IHZvaWQge1xuICAgIGlmIChwbGF5Q2xpY2spIHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgfVxuICAgIGNvbnN0IHByZXYgPSB0aGlzLmluY29tZTtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUFYX0lOQ09NRSwgTWF0aC5yb3VuZChyYXdJbmNvbWUpKSk7XG4gICAgdGhpcy5pbmNvbWUgPSBjbGFtcGVkO1xuICAgIGlmIChjbGFtcGVkID4gcHJldikge1xuICAgICAgY29uc3QgY21wID0gY29tcGFyZVJhaXNlKHByZXYsIGNsYW1wZWQsIHRoaXMuc2FmZXR5R3JhbnRBY3RpdmUpO1xuICAgICAgaWYgKGNtcC5jcm9zc2VkQnJhY2tldCkge1xuICAgICAgICB0aGlzLnVpLnNob3dNeXRoQnVzdGVyKGNtcCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICAgIHRoaXMuZXZhbHVhdGVTY2VuYXJpb0dvYWxzKCk7XG4gIH1cblxuICBwdWJsaWMgZ2l2ZVJhaXNlKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuaW5jb21lO1xuICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNQVhfSU5DT01FLCBNYXRoLnJvdW5kKHByZXYgKyBkZWx0YSkpKTtcbiAgICBpZiAobmV4dCA9PT0gcHJldikgcmV0dXJuO1xuICAgIHRoaXMuaW5jb21lID0gbmV4dDtcblxuICAgIGlmIChkZWx0YSA+IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJhaXNlKCk7XG4gICAgICBjb25zdCBjbXAgPSBjb21wYXJlUmFpc2UocHJldiwgbmV4dCwgdGhpcy5zYWZldHlHcmFudEFjdGl2ZSk7XG4gICAgICB0aGlzLnVpLnNob3dNeXRoQnVzdGVyKGNtcCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgdGhpcy5ldmFsdWF0ZVNjZW5hcmlvR29hbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTYWZldHlHcmFudChmb3JjZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNhZmV0eUdyYW50QWN0aXZlID0gZm9yY2UgIT09IHVuZGVmaW5lZCA/IGZvcmNlIDogIXRoaXMuc2FmZXR5R3JhbnRBY3RpdmU7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgdGhpcy5ldmFsdWF0ZVNjZW5hcmlvR29hbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy51aS51cGRhdGVNdXRlKG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTYWxlc1RheChvcGVuPzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2FsZXNUYXhPcGVuID0gb3BlbiAhPT0gdW5kZWZpbmVkID8gb3BlbiA6ICF0aGlzLnNhbGVzVGF4T3BlbjtcbiAgICB0aGlzLnVpLnVwZGF0ZVNhbGVzVGF4TW9kYWwodGhpcy5zYWxlc1RheE9wZW4sIHRoaXMuc2FsZXNUYXhSYXRlLCB0aGlzLmVzc2VudGlhbHNFeGVtcHQpO1xuICAgIHRoaXMuZXZhbHVhdGVTY2VuYXJpb0dvYWxzKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2FsZXNUYXhSYXRlKHJhdGVQY3Q6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNhbGVzVGF4UmF0ZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEyLCByYXRlUGN0KSk7XG4gICAgdGhpcy51aS51cGRhdGVTYWxlc1RheE1vZGFsKHRoaXMuc2FsZXNUYXhPcGVuLCB0aGlzLnNhbGVzVGF4UmF0ZSwgdGhpcy5lc3NlbnRpYWxzRXhlbXB0KTtcbiAgICB0aGlzLmV2YWx1YXRlU2NlbmFyaW9Hb2FscygpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUVzc2VudGlhbHNFeGVtcHQoZm9yY2U/OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5lc3NlbnRpYWxzRXhlbXB0ID0gZm9yY2UgIT09IHVuZGVmaW5lZCA/IGZvcmNlIDogIXRoaXMuZXNzZW50aWFsc0V4ZW1wdDtcbiAgICB0aGlzLnVpLnVwZGF0ZVNhbGVzVGF4TW9kYWwodGhpcy5zYWxlc1RheE9wZW4sIHRoaXMuc2FsZXNUYXhSYXRlLCB0aGlzLmVzc2VudGlhbHNFeGVtcHQpO1xuICAgIHRoaXMuZXZhbHVhdGVTY2VuYXJpb0dvYWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlU2NlbmFyaW9Hb2FscygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gQXdhcmQgaW5jcmVtZW50YWwgQ2l2aWMgU2NvcmUgd2hlbiBvdmVyZmxvd2luZyBpbnRvIENvbW11bml0eSBTZXJ2aWNlcyAoPiAkMTUwaylcbiAgICBjb25zdCBvdmVyZmxvdyA9IE1hdGgubWF4KDAsIHRoaXMuaW5jb21lIC0gVE9QX0JSQUNLRVRfQ0FQKTtcbiAgICBjb25zdCBkZXNpcmVkQm9udXMgPSBNYXRoLmZsb29yKG92ZXJmbG93IC8gNV8wMDApICogMjU7XG4gICAgaWYgKGRlc2lyZWRCb251cyA+IHRoaXMuY2l2aWNCb251c0F3YXJkZWQpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZGVzaXJlZEJvbnVzIC0gdGhpcy5jaXZpY0JvbnVzQXdhcmRlZDtcbiAgICAgIHRoaXMuY2l2aWNCb251c0F3YXJkZWQgPSBkZXNpcmVkQm9udXM7XG4gICAgICB0aGlzLnN5bmNIVURPbmx5KCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY29tcGxldGVkU2NlbmFyaW9zLmhhcyh0aGlzLnNjZW5hcmlvSWQpKSByZXR1cm47XG5cbiAgICBsZXQgYWNoaWV2ZWQgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5zY2VuYXJpb0lkID09PSAnZmlyc3Rfam9iJykge1xuICAgICAgYWNoaWV2ZWQgPSB0aGlzLmluY29tZSA+PSAyOF81MDAgJiYgdGhpcy5pbmNvbWUgPD0gMzFfNTAwO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY2VuYXJpb0lkID09PSAncmFpc2VfbXl0aCcpIHtcbiAgICAgIGFjaGlldmVkID0gdGhpcy5pbmNvbWUgPj0gNDVfMDAwO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY2VuYXJpb0lkID09PSAnc2FsZXNfdGF4Jykge1xuICAgICAgY29uc3QgW2hoQV0gPSBjYWxjdWxhdGVTYWxlc1RheENvbXBhcmlzb24odGhpcy5zYWxlc1RheFJhdGUsIHRoaXMuZXNzZW50aWFsc0V4ZW1wdCk7XG4gICAgICBhY2hpZXZlZCA9IGhoQS5zYWxlc0VmZmVjdGl2ZVJhdGUgPCAwLjAzNTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW9JZCA9PT0gJ2ZyZWVwbGF5Jykge1xuICAgICAgYWNoaWV2ZWQgPSB0aGlzLmluY29tZSA+PSAxNTVfMDAwO1xuICAgIH1cblxuICAgIGlmIChhY2hpZXZlZCkge1xuICAgICAgY29uc3QgZGVmID0gZ2V0U2NlbmFyaW9CeUlkKHRoaXMuc2NlbmFyaW9JZCk7XG4gICAgICB0aGlzLmNvbXBsZXRlZFNjZW5hcmlvcy5hZGQodGhpcy5zY2VuYXJpb0lkKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZGVmLnJld2FyZFNjb3JlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2hpbWUoKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclN1Y2Nlc3NGbGFzaCgpO1xuICAgICAgaWYgKHRoaXMucG91cmluZykge1xuICAgICAgICB0aGlzLnN0b3BQb3VyaW5nKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnN5bmNIVURPbmx5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSFVET25seSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnVwZGF0ZUhVRCh7XG4gICAgICBpbmNvbWU6IHRoaXMuaW5jb21lLFxuICAgICAgc2FmZXR5R3JhbnRBY3RpdmU6IHRoaXMuc2FmZXR5R3JhbnRBY3RpdmUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHNjZW5hcmlvSWQ6IHRoaXMuc2NlbmFyaW9JZCxcbiAgICAgIGNvbXBsZXRlZFNjZW5hcmlvczogQXJyYXkuZnJvbSh0aGlzLmNvbXBsZXRlZFNjZW5hcmlvcyksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGwoKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZS5zZXRUYXJnZXRTdGF0ZSh0aGlzLmluY29tZSwgdGhpcy5zYWZldHlHcmFudEFjdGl2ZSwgdGhpcy5wb3VyaW5nKTtcbiAgICB0aGlzLnN5bmNIVURPbmx5KCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjYWxjID0gY2FsY3VsYXRlUHJvZ3Jlc3NpdmVUYXgodGhpcy5pbmNvbWUsIHRoaXMuc2FmZXR5R3JhbnRBY3RpdmUpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBpbmNvbWU6IGNhbGMuaW5jb21lLFxuICAgICAgICBtYXJnaW5hbFJhdGU6IGNhbGMubWFyZ2luYWxSYXRlLFxuICAgICAgICBlZmZlY3RpdmVSYXRlOiBjYWxjLmVmZmVjdGl2ZVJhdGUsXG4gICAgICAgIHRha2VIb21lUGF5OiBjYWxjLnRha2VIb21lUGF5LFxuICAgICAgfSxcbiAgICAgIHNjZW5hcmlvSWQ6IHRoaXMuc2NlbmFyaW9JZCxcbiAgICAgIGNvbXBsZXRlZFNjZW5hcmlvczogQXJyYXkuZnJvbSh0aGlzLmNvbXBsZXRlZFNjZW5hcmlvcyksXG4gICAgICBzYWxlc1RheE9wZW46IHRoaXMuc2FsZXNUYXhPcGVuLFxuICAgICAgc2FsZXNUYXhSYXRlOiB0aGlzLnNhbGVzVGF4UmF0ZSxcbiAgICAgIGVzc2VudGlhbHNFeGVtcHQ6IHRoaXMuZXNzZW50aWFsc0V4ZW1wdCxcbiAgICAgIHNhZmV0eUdyYW50QWN0aXZlOiB0aGlzLnNhZmV0eUdyYW50QWN0aXZlLFxuICAgICAgcG91cmluZzogdGhpcy5wb3VyaW5nLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBQb3VyKGR0KTtcbiAgICAgICAgICBzZWxmLnNjZW5lLnN0ZXBTaW0oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5waGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdMYWJTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc2VsZi5waGFzZXJHYW1lLnNjZW5lLnJlc3VtZSgnTGFiU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICBzZXRJbmNvbWUoaW5jb21lOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zZXRJbmNvbWUoaW5jb21lLCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgZ2l2ZVJhaXNlKGFtb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIHNlbGYuZ2l2ZVJhaXNlKGFtb3VudCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0U2NlbmFyaW8oaWQ6IFNjZW5hcmlvSWQpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zZWxlY3RTY2VuYXJpbyhpZCwgdHJ1ZSk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlU2FsZXNUYXgob3Blbj86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICAgICAgc2VsZi50b2dnbGVTYWxlc1RheChvcGVuKTtcbiAgICAgIH0sXG4gICAgICBzZXRTYWxlc1RheFJhdGUocmF0ZVBjdDogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc2V0U2FsZXNUYXhSYXRlKHJhdGVQY3QpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZUVzc2VudGlhbHNFeGVtcHQodmFsPzogYm9vbGVhbik6IHZvaWQge1xuICAgICAgICBzZWxmLnRvZ2dsZUVzc2VudGlhbHNFeGVtcHQodmFsKTtcbiAgICAgIH0sXG4gICAgICB0b2dnbGVTYWZldHlHcmFudCh2YWw/OiBib29sZWFuKTogdm9pZCB7XG4gICAgICAgIHNlbGYudG9nZ2xlU2FmZXR5R3JhbnQodmFsKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yYWZJZCAhPT0gbnVsbCkgd2luZG93LmNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gcHJvY2VlZCB3aXRoIGZhbGxiYWNrIGZvbnRzXG4gICAgfVxuICB9XG4gIG5ldyBUYXhCcmFja2V0R2FtZSgpO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIC8vIENvbnRpbnVvdXMgd2F0ZXIgcG91ciBzeW50aCBub2Rlc1xuICBwcml2YXRlIHBvdXJTb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvdXJGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwb3VyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBub2lzZUJ1ZmZlcjogQXVkaW9CdWZmZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RheF9icmFja2V0X2J1Y2tldHNfbXV0ZScsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21Mb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5tYW5hZ2VyLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnIH0pLnRoZW4oKHsgbG9hZGVkIH0pID0+IHtcbiAgICAgICAgaWYgKGxvYWRlZC5pbmNsdWRlcygnYmdtJykgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbmV4dE11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAobmV4dE11dGVkKSB7XG4gICAgICB0aGlzLnN0b3BQb3VyKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0TXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Tm9pc2VCdWZmZXIoY3R4OiBBdWRpb0NvbnRleHQpOiBBdWRpb0J1ZmZlciB7XG4gICAgaWYgKHRoaXMubm9pc2VCdWZmZXIgJiYgdGhpcy5ub2lzZUJ1ZmZlci5zYW1wbGVSYXRlID09PSBjdHguc2FtcGxlUmF0ZSkge1xuICAgICAgcmV0dXJuIHRoaXMubm9pc2VCdWZmZXI7XG4gICAgfVxuICAgIGNvbnN0IGxlbiA9IGN0eC5zYW1wbGVSYXRlICogMjtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgbGV0IGxhc3RPdXQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IHdoaXRlID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgICAgLy8gU29mdCBwaW5rLWlzaCBmaWx0ZXJpbmcgZm9yIHNtb290aCB3YXRlciBzb3VuZFxuICAgICAgbGFzdE91dCA9IChsYXN0T3V0ICsgMC4wNiAqIHdoaXRlKSAvIDEuMDY7XG4gICAgICBkYXRhW2ldID0gbGFzdE91dCAqIDIuODtcbiAgICB9XG4gICAgdGhpcy5ub2lzZUJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICByZXR1cm4gYnVmZmVyO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0UG91cihmaWxsUmF0aW8gPSAwLjIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeE91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhPdXQgfHwgdGhpcy5wb3VyU291cmNlKSByZXR1cm47XG5cbiAgICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgc3JjLmJ1ZmZlciA9IHRoaXMuZ2V0Tm9pc2VCdWZmZXIoY3R4KTtcbiAgICBzcmMubG9vcCA9IHRydWU7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNTIwICsgZmlsbFJhdGlvICogNTYwLCBjdHguY3VycmVudFRpbWUpO1xuICAgIGZpbHRlci5RLnNldFZhbHVlQXRUaW1lKDIuNiwgY3R4LmN1cnJlbnRUaW1lKTtcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgY3R4LmN1cnJlbnRUaW1lKTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yNCwgY3R4LmN1cnJlbnRUaW1lICsgMC4xMik7XG5cbiAgICBzcmMuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgIHNyYy5zdGFydCgpO1xuXG4gICAgdGhpcy5wb3VyU291cmNlID0gc3JjO1xuICAgIHRoaXMucG91ckZpbHRlciA9IGZpbHRlcjtcbiAgICB0aGlzLnBvdXJHYWluID0gZ2FpbjtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVQb3VyUGl0Y2goZmlsbFJhdGlvOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBpZiAoIWN0eCB8fCAhdGhpcy5wb3VyRmlsdGVyKSByZXR1cm47XG4gICAgY29uc3QgZnJlcSA9IDUwMCArIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGZpbGxSYXRpbykpICogNjgwO1xuICAgIHRoaXMucG91ckZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGZyZXEsIGN0eC5jdXJyZW50VGltZSwgMC4wOCk7XG4gIH1cblxuICBwdWJsaWMgc3RvcFBvdXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgaWYgKHRoaXMucG91ckdhaW4gJiYgY3R4KSB7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLnBvdXJHYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKGN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHRoaXMucG91ckdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMC4wMDAxLCBjdHguY3VycmVudFRpbWUsIDAuMDUpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZSBhdWRpbyBzY2hlZHVsaW5nIGVkZ2UgY2FzZXNcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc3JjID0gdGhpcy5wb3VyU291cmNlO1xuICAgIHRoaXMucG91clNvdXJjZSA9IG51bGw7XG4gICAgdGhpcy5wb3VyRmlsdGVyID0gbnVsbDtcbiAgICB0aGlzLnBvdXJHYWluID0gbnVsbDtcbiAgICBpZiAoc3JjKSB7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICBzcmMuc3RvcCgpO1xuICAgICAgICAgIHNyYy5kaXNjb25uZWN0KCk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIGFscmVhZHkgc3RvcHBlZFxuICAgICAgICB9XG4gICAgICB9LCAxMjApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBzZnhPdXQgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4T3V0KSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDQyMCwgbm93ICsgMC4wNDUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KHNmeE91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNTUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlCdWJibGUodGllckluZGV4ID0gMCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4T3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeE91dCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGJhc2VGcmVxID0gMzIwICsgdGllckluZGV4ICogODUgKyBNYXRoLnJhbmRvbSgpICogNDU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2VGcmVxLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShiYXNlRnJlcSAqIDEuOSwgbm93ICsgMC4wOSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTUsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTEpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTcGxhc2goKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBzZnhPdXQgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4T3V0KSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgc3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHNyYy5idWZmZXIgPSB0aGlzLmdldE5vaXNlQnVmZmVyKGN0eCk7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTEwMCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDUwLCBub3cgKyAwLjE2KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjQsIG5vdyk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xOCk7XG5cbiAgICBzcmMuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgIHNyYy5zdGFydChub3cpO1xuICAgIHNyYy5zdG9wKG5vdyArIDAuMik7XG4gIH1cblxuICBwdWJsaWMgcGxheVJhaXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4T3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeE91dCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjVdOyAvLyBBIG1ham9yIHRyaWFkXG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA1NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgdCArIDAuMDEyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4yMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMjQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDaGltZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeE91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhPdXQpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCA5ODcuNzcsIDEwNDYuNV07IC8vIENoZWVyZnVsIENtYWo5IGNoaW1lXG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA2NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBoYXJtb25pYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgaGFybW9uaWMudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBoYXJtb25pYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSAqIDIsIHQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIHQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNTUpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGhhcm1vbmljLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4T3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIGhhcm1vbmljLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNTgpO1xuICAgICAgaGFybW9uaWMuc3RvcCh0ICsgMC41OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3BQb3VyKCk7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIE1BWF9JTkNPTUUsXG4gIFRBWF9CUkFDS0VUUyxcbiAgVE9QX0JSQUNLRVRfQ0FQLFxuICBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheCxcbiAgZm9ybWF0Q3VycmVuY3ksXG59IGZyb20gJy4uL3RheE1vZGVsJztcbmltcG9ydCB0eXBlIHsgVGF4Q2FsY3VsYXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCdWNrZXRSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQnViYmxlUGFydGljbGUge1xuICBidWNrZXRJZHg6IG51bWJlcjsgLy8gMC4uMyBvciA0IGZvciBjb21tdW5pdHlcbiAgbng6IG51bWJlcjsgLy8gMC4uMSBpbnNpZGUgYnVja2V0IHdpZHRoXG4gIG55OiBudW1iZXI7IC8vIDAuLjEgaW5zaWRlIGxpcXVpZCBoZWlnaHQgKDA9Ym90dG9tLCAxPXRvcClcbiAgc3BlZWQ6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGFya2xlUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMYWJTY2VuZUNhbGxiYWNrcyB7XG4gIG9uVmFsdmVQb3VyU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uVmFsdmVQb3VyRW5kOiAoKSA9PiB2b2lkO1xuICBvblRpZXJPdmVyZmxvdzogKHRpZXJJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrczogTGFiU2NlbmVDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZhbHZlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbW11bml0eUljb24hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBwaXBlc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsaXF1aWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2xhc3NHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBidWNrZXRIZWFkZXJUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGJ1Y2tldFJhbmdlVGV4dHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBidWNrZXRGb290ZXJUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGNvbW11bml0eVRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNvbW11bml0eVZhbHVlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGdyYW50QmFkZ2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdmFsdmVIaW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgYnVja2V0UmVjdHM6IEJ1Y2tldFJlY3RbXSA9IFtdO1xuICBwcml2YXRlIGNvbW11bml0eVJlY3Q6IEJ1Y2tldFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDEwMCwgaDogMTYwIH07XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHRhcmdldEluY29tZSA9IDA7XG4gIHByaXZhdGUgdmlzdWFsSW5jb21lID0gMDtcbiAgcHJpdmF0ZSBzYWZldHlHcmFudEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGlzUG91cmluZyA9IGZhbHNlO1xuICBwcml2YXRlIGRlbW9Nb2RlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBncmVlbkZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIHByZXZGdWxsQ291bnQgPSAwO1xuXG4gIHByaXZhdGUgYnViYmxlczogQnViYmxlUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrbGVzOiBTcGFya2xlUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHZhbHZlUG9pbnRlckRvd24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IExhYlNjZW5lQ2FsbGJhY2tzKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuZ3JlZW5GbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLnByZXZGdWxsQ291bnQgPSAwO1xuICAgIHRoaXMudmFsdmVQb2ludGVyRG93biA9IGZhbHNlO1xuICAgIHRoaXMuYnViYmxlcyA9IFtdO1xuICAgIHRoaXMuc3BhcmtsZXMgPSBbXTtcbiAgICB0aGlzLmJ1Y2tldEhlYWRlclRleHRzID0gW107XG4gICAgdGhpcy5idWNrZXRSYW5nZVRleHRzID0gW107XG4gICAgdGhpcy5idWNrZXRGb290ZXJUZXh0cyA9IFtdO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYWJfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2xhYl9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhbHZlJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhbHZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29tbXVuaXR5X2ljb24nLCAnYXNzZXRzL3Nwcml0ZXMvY29tbXVuaXR5X2ljb24ucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgdGhpcy5waXBlc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5saXF1aWRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuZ2xhc3NHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy52YWx2ZVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3ZhbHZlJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNylcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLnZhbHZlU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmRlbW9Nb2RlKSByZXR1cm47XG4gICAgICB0aGlzLnZhbHZlUG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WYWx2ZVBvdXJTdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMudmFsdmVQb2ludGVyRG93bikge1xuICAgICAgICB0aGlzLnZhbHZlUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25WYWx2ZVBvdXJFbmQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY29tbXVuaXR5SWNvbiA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2NvbW11bml0eV9pY29uJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBDcmVhdGUgYnVja2V0IGxhYmVsc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgVEFYX0JSQUNLRVRTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBiID0gVEFYX0JSQUNLRVRTW2ldO1xuICAgICAgY29uc3QgaGVhZGVyID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7TWF0aC5yb3VuZChiLnJhdGUgKiAxMDApfSVgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IGIuY29sb3JIZXgsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA2MTAxYycsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgICBjb25zdCByYW5nZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGAke3RoaXMuc2hvcnRNb25leShiLm1pbil9XHUyMDEzJHt0aGlzLnNob3J0TW9uZXkoYi5tYXgpfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNjYmQ1ZTEnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNjEwMWMnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgICAgY29uc3QgZm9vdGVyID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJyQwXFxuVGF4OiAkMCcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmMWY1ZjknLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDYxMDFjJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICAgIHRoaXMuYnVja2V0SGVhZGVyVGV4dHMucHVzaChoZWFkZXIpO1xuICAgICAgdGhpcy5idWNrZXRSYW5nZVRleHRzLnB1c2gocmFuZ2UpO1xuICAgICAgdGhpcy5idWNrZXRGb290ZXJUZXh0cy5wdXNoKGZvb3Rlcik7XG4gICAgfVxuXG4gICAgdGhpcy5jb21tdW5pdHlUaXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0NPTU1VTklUWVxcblNFUlZJQ0VTJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIHN0cm9rZTogJyMwNjEwMWMnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICB0aGlzLmNvbW11bml0eVZhbHVlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnT3ZlcmZsb3dcXG4kMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjYTdmM2QwJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBzdHJva2U6ICcjMDYxMDFjJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5ncmFudEJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0FGRVRZIEdSQU5UJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNDJmMmUnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMudmFsdmVIaW50VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnSE9MRCBWQUxWRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MTAxYycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIC8vIFNlZWQgYW1iaWVudCBidWJibGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLmJ1YmJsZXMucHVzaCh7XG4gICAgICAgIGJ1Y2tldElkeDogaSAlIDUsXG4gICAgICAgIG54OiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuNzIsXG4gICAgICAgIG55OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBzcGVlZDogMC4xOCArIE1hdGgucmFuZG9tKCkgKiAwLjM0LFxuICAgICAgICByYWRpdXM6IDIgKyBNYXRoLnJhbmRvbSgpICogMi44LFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYWxsYmFja3Mub25SZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG9ydE1vbmV5KG46IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKG4gPT09IDApIHJldHVybiAnJDAnO1xuICAgIGlmIChuID49IDEwMDApIHtcbiAgICAgIGNvbnN0IGsgPSBuIC8gMTAwMDtcbiAgICAgIHJldHVybiAnJCcgKyAoTnVtYmVyLmlzSW50ZWdlcihrKSA/IGsudG9GaXhlZCgwKSA6IGsudG9GaXhlZCgxKSkgKyAnayc7XG4gICAgfVxuICAgIHJldHVybiAnJCcgKyBuO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIENvdmVyIGJhY2tncm91bmQgaW1hZ2UgY2xlYW5seVxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoJ2xhYl9iZycpLmdldFNvdXJjZUltYWdlKCk7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gKHRleC53aWR0aCB8fCAyMDQ4KTtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IGggLyAodGV4LmhlaWdodCB8fCAxMDI0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShNYXRoLm1heChzY2FsZVgsIHNjYWxlWSkpO1xuICAgIH1cblxuICAgIGNvbnN0IGlzU2hvcnQgPSBoIDw9IDQ2MDtcbiAgICBjb25zdCBpc05hcnJvdyA9IHcgPD0gNzIwO1xuXG4gICAgLy8gU2FmZSB2ZXJ0aWNhbCBiYW5kIGJldHdlZW4gdG9wIEhVRCBhbmQgYm90dG9tIHRlbGVtZXRyeStjb250cm9sc1xuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1Nob3J0ID8gODIgOiAxMzI7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnQgPyAxMDggOiBpc05hcnJvdyA/IDE3OCA6IDE1NDtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTE1LCBoIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgIGNvbnN0IHNpZGVQYWQgPSBNYXRoLm1heCgxOCwgTWF0aC5taW4oNjQsIHcgKiAwLjA0NSkpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgyNjAsIHcgLSBzaWRlUGFkICogMik7XG5cbiAgICAvLyA0IHByb2dyZXNzaXZlIGJ1Y2tldHMgKyAxIHNsaWdodGx5IG5hcnJvd2VyIGNvbW11bml0eSByZXNlcnZvaXIgb24gdGhlIHJpZ2h0XG4gICAgY29uc3QgZ2FwID0gTWF0aC5tYXgoMTYsIE1hdGgubWluKDQ0LCB1c2FibGVXICogMC4wMzYpKTtcbiAgICBjb25zdCB0b3RhbFNsb3RzID0gNC44NTsgLy8gNCBidWNrZXRzICgxLjAgZWFjaCkgKyAwLjg1IGNvbW11bml0eSB0YW5rXG4gICAgY29uc3QgYnVja2V0VyA9IE1hdGgubWluKDE0OCwgTWF0aC5tYXgoNTgsICh1c2FibGVXIC0gZ2FwICogNCkgLyB0b3RhbFNsb3RzKSk7XG4gICAgY29uc3QgY29tbVcgPSBidWNrZXRXICogMC44NTtcbiAgICBjb25zdCB0b3RhbFJvd1cgPSBidWNrZXRXICogNCArIGNvbW1XICsgZ2FwICogNDtcbiAgICBjb25zdCBzdGFydFggPSAodyAtIHRvdGFsUm93VykgLyAyO1xuXG4gICAgY29uc3Qgc3RlcERyb3AgPSBpc1Nob3J0ID8gNSA6IDk7XG4gICAgY29uc3QgaGVhZGVyUmVzZXJ2ZSA9IGlzU2hvcnQgPyAzNCA6IDUwO1xuICAgIGNvbnN0IGZvb3RlclJlc2VydmUgPSBpc1Nob3J0ID8gMjYgOiAzNjtcbiAgICBjb25zdCBtYXhCdWNrZXRIID0gTWF0aC5tYXgoNzAsIE1hdGgubWluKDIzOCwgdXNhYmxlSCAtIGhlYWRlclJlc2VydmUgLSBmb290ZXJSZXNlcnZlIC0gc3RlcERyb3AgKiA0KSk7XG5cbiAgICB0aGlzLmJ1Y2tldFJlY3RzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGJ4ID0gc3RhcnRYICsgaSAqIChidWNrZXRXICsgZ2FwKTtcbiAgICAgIGNvbnN0IGJ5ID0gdG9wU2FmZSArIGhlYWRlclJlc2VydmUgKyBpICogc3RlcERyb3A7XG4gICAgICB0aGlzLmJ1Y2tldFJlY3RzLnB1c2goeyB4OiBieCwgeTogYnksIHc6IGJ1Y2tldFcsIGg6IG1heEJ1Y2tldEggfSk7XG4gICAgfVxuXG4gICAgY29uc3QgY3ggPSBzdGFydFggKyA0ICogKGJ1Y2tldFcgKyBnYXApO1xuICAgIGNvbnN0IGN5ID0gdG9wU2FmZSArIGhlYWRlclJlc2VydmUgKyA0ICogc3RlcERyb3A7XG4gICAgdGhpcy5jb21tdW5pdHlSZWN0ID0geyB4OiBjeCwgeTogY3ksIHc6IGNvbW1XLCBoOiBtYXhCdWNrZXRIIH07XG5cbiAgICAvLyBQb3NpdGlvbiBwb3VyIHZhbHZlIGNsZWFubHkgYWJvdmUgbGVmdC1zaWRlIG9mIEJ1Y2tldCAwXG4gICAgY29uc3QgYjAgPSB0aGlzLmJ1Y2tldFJlY3RzWzBdO1xuICAgIGNvbnN0IHZhbHZlU2NhbGUgPSBpc1Nob3J0ID8gMC4yMiA6IE1hdGgubWluKDAuMzIsIGJ1Y2tldFcgLyAzNjApO1xuICAgIHRoaXMudmFsdmVTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihiMC54ICsgYjAudyAqIDAuMjgsIE1hdGgubWF4KHRvcFNhZmUgKyAxMiwgYjAueSAtIChpc1Nob3J0ID8gMjAgOiAzMCkpKVxuICAgICAgLnNldFNjYWxlKHZhbHZlU2NhbGUpO1xuXG4gICAgdGhpcy52YWx2ZUhpbnRUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oYjAueCArIGIwLncgKiAwLjI4LCB0aGlzLnZhbHZlU3ByaXRlLnkgLSAoaXNTaG9ydCA/IDE2IDogMjYpKVxuICAgICAgLnNldEZvbnRTaXplKGlzU2hvcnQgPyAnMTBweCcgOiAnMTFweCcpXG4gICAgICAuc2V0VmlzaWJsZSghdGhpcy5kZW1vTW9kZSAmJiAhaXNTaG9ydCk7XG5cbiAgICAvLyBQb3NpdGlvbiBjb21tdW5pdHkgZW1ibGVtIGluc2lkZSB1cHBlciBjZW50ZXIgb2YgY29tbXVuaXR5IHRhbmtcbiAgICBjb25zdCBpY29uU2NhbGUgPSBNYXRoLm1pbigwLjI4LCAoY29tbVcgKiAwLjU2KSAvIDI1Nik7XG4gICAgdGhpcy5jb21tdW5pdHlJY29uXG4gICAgICAuc2V0UG9zaXRpb24oXG4gICAgICAgIHRoaXMuY29tbXVuaXR5UmVjdC54ICsgdGhpcy5jb21tdW5pdHlSZWN0LncgKiAwLjUsXG4gICAgICAgIHRoaXMuY29tbXVuaXR5UmVjdC55ICsgdGhpcy5jb21tdW5pdHlSZWN0LmggKiAwLjM2XG4gICAgICApXG4gICAgICAuc2V0U2NhbGUoaWNvblNjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIGJ1Y2tldCB0ZXh0cyBjbGVhbmx5IGFib3ZlIHJpbXNcbiAgICBjb25zdCBoZWFkZXJGb250ID0gaXNTaG9ydCA/ICcxNXB4JyA6IGlzTmFycm93ID8gJzE2cHgnIDogJzIwcHgnO1xuICAgIGNvbnN0IHJhbmdlRm9udCA9IGlzU2hvcnQgPyAnOXB4JyA6ICcxMXB4JztcbiAgICBjb25zdCBmb290ZXJGb250ID0gaXNTaG9ydCA/ICcxMHB4JyA6ICcxMnB4JztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5idWNrZXRSZWN0c1tpXTtcbiAgICAgIGNvbnN0IGN4TWlkID0gci54ICsgci53ICogMC41O1xuICAgICAgY29uc3QgaGVhZGVyWSA9IHIueSAtIChpc1Nob3J0ID8gMTQgOiAxOSk7XG4gICAgICBjb25zdCByYW5nZVkgPSByLnkgLSAzO1xuXG4gICAgICB0aGlzLmJ1Y2tldEhlYWRlclRleHRzW2ldXG4gICAgICAgIC5zZXRGb250U2l6ZShoZWFkZXJGb250KVxuICAgICAgICAuc2V0UG9zaXRpb24oaSA9PT0gMCA/IHIueCArIHIudyAtIDQgOiBjeE1pZCwgaGVhZGVyWSlcbiAgICAgICAgLnNldE9yaWdpbihpID09PSAwID8gMSA6IDAuNSwgMSk7XG5cbiAgICAgIHRoaXMuYnVja2V0UmFuZ2VUZXh0c1tpXVxuICAgICAgICAuc2V0Rm9udFNpemUocmFuZ2VGb250KVxuICAgICAgICAuc2V0UG9zaXRpb24oaSA9PT0gMCA/IHIueCArIHIudyAtIDQgOiBjeE1pZCwgcmFuZ2VZKVxuICAgICAgICAuc2V0T3JpZ2luKGkgPT09IDAgPyAxIDogMC41LCAxKTtcblxuICAgICAgdGhpcy5idWNrZXRGb290ZXJUZXh0c1tpXVxuICAgICAgICAuc2V0Rm9udFNpemUoZm9vdGVyRm9udClcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4TWlkLCByLnkgKyByLmggKyAoaXNTaG9ydCA/IDMgOiA2KSk7XG4gICAgfVxuXG4gICAgdGhpcy5jb21tdW5pdHlUaXRsZVRleHRcbiAgICAgIC5zZXRGb250U2l6ZShpc1Nob3J0ID8gJzEwcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuY29tbXVuaXR5UmVjdC54ICsgdGhpcy5jb21tdW5pdHlSZWN0LncgKiAwLjUsIHRoaXMuY29tbXVuaXR5UmVjdC55IC0gNCk7XG5cbiAgICB0aGlzLmNvbW11bml0eVZhbHVlVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzU2hvcnQgPyAnMTBweCcgOiAnMTFweCcpXG4gICAgICAuc2V0UG9zaXRpb24oXG4gICAgICAgIHRoaXMuY29tbXVuaXR5UmVjdC54ICsgdGhpcy5jb21tdW5pdHlSZWN0LncgKiAwLjUsXG4gICAgICAgIHRoaXMuY29tbXVuaXR5UmVjdC55ICsgdGhpcy5jb21tdW5pdHlSZWN0LmggKyAoaXNTaG9ydCA/IDMgOiA2KVxuICAgICAgKTtcblxuICAgIHRoaXMuZ3JhbnRCYWRnZVRleHQuc2V0UG9zaXRpb24oYjAueCArIGIwLncgKiAwLjUsIGIwLnkgKyBiMC5oIC0gMTYpO1xuICB9XG5cbiAgcHVibGljIHNldERlbW9Nb2RlKGRlbW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRlbW9Nb2RlID0gZGVtbztcbiAgICBpZiAodGhpcy52YWx2ZUhpbnRUZXh0KSB7XG4gICAgICB0aGlzLnZhbHZlSGludFRleHQuc2V0VmlzaWJsZSghZGVtbyAmJiB0aGlzLnNjYWxlLmhlaWdodCA+IDQ2MCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFRhcmdldFN0YXRlKGluY29tZTogbnVtYmVyLCBzYWZldHlHcmFudDogYm9vbGVhbiwgcG91cmluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0SW5jb21lID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUFYX0lOQ09NRSwgaW5jb21lKSk7XG4gICAgdGhpcy5zYWZldHlHcmFudEFjdGl2ZSA9IHNhZmV0eUdyYW50O1xuICAgIHRoaXMuaXNQb3VyaW5nID0gcG91cmluZztcbiAgfVxuXG4gIHB1YmxpYyBzbmFwVmlzdWFsSW5jb21lKGluY29tZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRJbmNvbWUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNQVhfSU5DT01FLCBpbmNvbWUpKTtcbiAgICB0aGlzLnZpc3VhbEluY29tZSA9IHRoaXMudGFyZ2V0SW5jb21lO1xuICAgIGNvbnN0IGNhbGMgPSBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheCh0aGlzLnZpc3VhbEluY29tZSwgdGhpcy5zYWZldHlHcmFudEFjdGl2ZSk7XG4gICAgdGhpcy5wcmV2RnVsbENvdW50ID0gY2FsYy5icmFja2V0cy5maWx0ZXIoKGIpID0+IGIuaXNGdWxsKS5sZW5ndGg7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclN1Y2Nlc3NGbGFzaCgpOiB2b2lkIHtcbiAgICB0aGlzLmdyZWVuRmxhc2hBbHBoYSA9IDEuMDtcbiAgICAvLyBCdXJzdCBjZWxlYnJhdG9yeSBlbWVyYWxkIHNwYXJrbGVzIGZyb20gYWxsIGJ1Y2tldHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYnVja2V0UmVjdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLmJ1Y2tldFJlY3RzW2ldO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAxMDsgaysrKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgICAgeDogci54ICsgTWF0aC5yYW5kb20oKSAqIHIudyxcbiAgICAgICAgICB5OiByLnkgKyBNYXRoLnJhbmRvbSgpICogci5oICogMC42LFxuICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMTAsXG4gICAgICAgICAgdnk6IC00MCAtIE1hdGgucmFuZG9tKCkgKiAxMTAsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgICBjb2xvcjogayAlIDIgPT09IDAgPyAweDM0ZDM5OSA6IDB4NjdlOGY5LFxuICAgICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5kZW1vTW9kZSkge1xuICAgICAgLy8gR2VudGxlIGFuaW1hdGVkIHRpdGxlIGJhY2tncm91bmQgY3ljbGUgKCQxMGsgLT4gJDE2NWsgLT4gJDEwaylcbiAgICAgIGNvbnN0IHdhdmUgPSAwLjUgLSAwLjUgKiBNYXRoLmNvcyh0aGlzLnNpbVRpbWUgKiAwLjQyKTtcbiAgICAgIHRoaXMudmlzdWFsSW5jb21lID0gOF8wMDAgKyB3YXZlICogMTYwXzAwMDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU21vb3RobHkgbGVycCB2aXN1YWwgaW5jb21lIHRvd2FyZCB0YXJnZXRcbiAgICAgIGNvbnN0IGRpZmYgPSB0aGlzLnRhcmdldEluY29tZSAtIHRoaXMudmlzdWFsSW5jb21lO1xuICAgICAgaWYgKE1hdGguYWJzKGRpZmYpIDwgNDApIHtcbiAgICAgICAgdGhpcy52aXN1YWxJbmNvbWUgPSB0aGlzLnRhcmdldEluY29tZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudmlzdWFsSW5jb21lICs9IGRpZmYgKiBNYXRoLm1pbigxLCBkdCAqIDExKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5ncmVlbkZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmdyZWVuRmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuZ3JlZW5GbGFzaEFscGhhIC0gZHQgKiAxLjM1KTtcbiAgICB9XG5cbiAgICBjb25zdCBjYWxjID0gY2FsY3VsYXRlUHJvZ3Jlc3NpdmVUYXgodGhpcy52aXN1YWxJbmNvbWUsIHRoaXMuc2FmZXR5R3JhbnRBY3RpdmUpO1xuXG4gICAgLy8gRGV0ZWN0IG5ld2x5IGZpbGxlZCBidWNrZXQgZm9yIGF1ZGlvIHNwbGFzaC9idWJibGVcbiAgICBpZiAoIXRoaXMuZGVtb01vZGUpIHtcbiAgICAgIGNvbnN0IGZ1bGxDb3VudCA9IGNhbGMuYnJhY2tldHMuZmlsdGVyKChiKSA9PiBiLmlzRnVsbCkubGVuZ3RoO1xuICAgICAgaWYgKGZ1bGxDb3VudCA+IHRoaXMucHJldkZ1bGxDb3VudCkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRpZXJPdmVyZmxvdyhmdWxsQ291bnQpO1xuICAgICAgICAvLyBTcGF3biBzcGxhc2ggZHJvcGxldHMgYXQgdGhlIG5ld2x5IG92ZXJmbG93aW5nIGJ1Y2tldFxuICAgICAgICBjb25zdCB0YXJnZXRJZHggPSBNYXRoLm1pbigzLCBmdWxsQ291bnQpO1xuICAgICAgICBjb25zdCByID0gdGhpcy5idWNrZXRSZWN0c1t0YXJnZXRJZHhdO1xuICAgICAgICBpZiAocikge1xuICAgICAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgODsgaysrKSB7XG4gICAgICAgICAgICB0aGlzLnNwYXJrbGVzLnB1c2goe1xuICAgICAgICAgICAgICB4OiByLnggKyByLncgKiAwLjI1LFxuICAgICAgICAgICAgICB5OiByLnkgKyByLmggKiAwLjQsXG4gICAgICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuMykgKiA3MCxcbiAgICAgICAgICAgICAgdnk6IC0zMCAtIE1hdGgucmFuZG9tKCkgKiA2MCxcbiAgICAgICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgICAgICAgIGNvbG9yOiBUQVhfQlJBQ0tFVFNbdGFyZ2V0SWR4XS5nbG93SW50LFxuICAgICAgICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMixcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5wcmV2RnVsbENvdW50ID0gZnVsbENvdW50O1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBidWJibGVzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgYi5ueSArPSBiLnNwZWVkICogZHQ7XG4gICAgICBpZiAoYi5ueSA+IDAuOTYpIHtcbiAgICAgICAgYi5ueSA9IDAuMDQ7XG4gICAgICAgIGIubnggPSAwLjEyICsgTWF0aC5yYW5kb20oKSAqIDAuNzY7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNwYXJrbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHNwLmxpZmUgKz0gZHQ7XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZHQ7XG4gICAgICBzcC55ICs9IHNwLnZ5ICogZHQ7XG4gICAgICBzcC52eSArPSAxNTAgKiBkdDtcbiAgICAgIGlmIChzcC5saWZlID49IHNwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QXBwYXJhdHVzKGNhbGMpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QXBwYXJhdHVzKGNhbGM6IFRheENhbGN1bGF0aW9uKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnBpcGVzR2Z4IHx8IHRoaXMuYnVja2V0UmVjdHMubGVuZ3RoIDwgNCkgcmV0dXJuO1xuXG4gICAgdGhpcy5waXBlc0dmeC5jbGVhcigpO1xuICAgIHRoaXMubGlxdWlkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5nbGFzc0dmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIC8vIDEuIERyYXcgY29ubmVjdGluZyBvdmVyZmxvdyBzcG91dHMgYmV0d2VlbiBidWNrZXRzICYgaW50byBjb21tdW5pdHkgcmVzZXJ2b2lyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHNyYyA9IHRoaXMuYnVja2V0UmVjdHNbaV07XG4gICAgICBjb25zdCBkc3QgPSBpIDwgMyA/IHRoaXMuYnVja2V0UmVjdHNbaSArIDFdIDogdGhpcy5jb21tdW5pdHlSZWN0O1xuICAgICAgY29uc3Qgc3BvdXRZID0gc3JjLnkgKyAxNDtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHNyYy54ICsgc3JjLnc7XG4gICAgICBjb25zdCBlbmRYID0gZHN0LnggKyBkc3QudyAqIDAuMjI7XG5cbiAgICAgIC8vIEdsYXNzIHBpcGUgaG91c2luZ1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lU3R5bGUoMTAsIDB4MWUzYTVmLCAwLjcpO1xuICAgICAgdGhpcy5waXBlc0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMucGlwZXNHZngubW92ZVRvKHN0YXJ0WCAtIDIsIHNwb3V0WSk7XG4gICAgICB0aGlzLnBpcGVzR2Z4LmxpbmVUbyhlbmRYLCBzcG91dFkpO1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lVG8oZW5kWCwgZHN0LnkgKyAxMik7XG4gICAgICB0aGlzLnBpcGVzR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgdGhpcy5waXBlc0dmeC5saW5lU3R5bGUoMiwgMHg2N2U4ZjksIDAuMzUpO1xuICAgICAgdGhpcy5waXBlc0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMucGlwZXNHZngubW92ZVRvKHN0YXJ0WCAtIDIsIHNwb3V0WSAtIDQpO1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lVG8oZW5kWCArIDQsIHNwb3V0WSAtIDQpO1xuICAgICAgdGhpcy5waXBlc0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEFjdGl2ZSBsaXF1aWQgb3ZlcmZsb3cgc3RyZWFtXG4gICAgICBjb25zdCBpc1NwaWxsaW5nID1cbiAgICAgICAgaSA8IDNcbiAgICAgICAgICA/IGNhbGMuYnJhY2tldHNbaV0uaXNGdWxsICYmIGNhbGMuYnJhY2tldHNbaSArIDFdLmRvbGxhcnNJbkJ1Y2tldCA+IDBcbiAgICAgICAgICA6IGNhbGMuYnJhY2tldHNbM10uaXNGdWxsICYmIGNhbGMub3ZlcmZsb3dJbmNvbWUgPiAwO1xuXG4gICAgICBpZiAoaXNTcGlsbGluZykge1xuICAgICAgICBjb25zdCBzdHJlYW1Db2xvciA9IGkgPCAzID8gVEFYX0JSQUNLRVRTW2ldLmNvbG9ySW50IDogMHgzNGQzOTk7XG4gICAgICAgIGNvbnN0IGRzdEZpbGwgPVxuICAgICAgICAgIGkgPCAzXG4gICAgICAgICAgICA/IGNhbGMuYnJhY2tldHNbaSArIDFdLmZpbGxSYXRpb1xuICAgICAgICAgICAgOiBNYXRoLm1pbigxLCBjYWxjLm92ZXJmbG93SW5jb21lIC8gKE1BWF9JTkNPTUUgLSBUT1BfQlJBQ0tFVF9DQVApKTtcbiAgICAgICAgY29uc3Qgc3VyZmFjZVkgPSBkc3QueSArIGRzdC5oIC0gTWF0aC5tYXgoNCwgZHN0LmggKiBkc3RGaWxsKTtcblxuICAgICAgICAvLyBHbG93aW5nIGZsb3cgaW5zaWRlIHBpcGUgKyB2ZXJ0aWNhbCB3YXRlcmZhbGwgaW50byBuZXh0IGN5bGluZGVyXG4gICAgICAgIHRoaXMubGlxdWlkR2Z4LmxpbmVTdHlsZSg1LCBzdHJlYW1Db2xvciwgMC45KTtcbiAgICAgICAgdGhpcy5saXF1aWRHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMubGlxdWlkR2Z4Lm1vdmVUbyhzdGFydFggLSAyLCBzcG91dFkpO1xuICAgICAgICB0aGlzLmxpcXVpZEdmeC5saW5lVG8oZW5kWCwgc3BvdXRZKTtcbiAgICAgICAgdGhpcy5saXF1aWRHZngubGluZVRvKGVuZFgsIHN1cmZhY2VZKTtcbiAgICAgICAgdGhpcy5saXF1aWRHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIEFuaW1hdGVkIGZsb3cgcHVsc2UgZGFzaGVzXG4gICAgICAgIGNvbnN0IHB1bHNlID0gKHRoaXMuc2ltVGltZSAqIDgwKSAlIDE4O1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC42NSk7XG4gICAgICAgIGZvciAobGV0IHB5ID0gc3BvdXRZICsgcHVsc2U7IHB5IDwgc3VyZmFjZVkgLSA0OyBweSArPSAxOCkge1xuICAgICAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShlbmRYLCBweSwgMi4yKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIERyYXcgcG91cmluZyBzdHJlYW0gZnJvbSBtYWluIHZhbHZlIGludG8gQnVja2V0IDBcbiAgICBjb25zdCBiMCA9IHRoaXMuYnVja2V0UmVjdHNbMF07XG4gICAgY29uc3QgdmFsdmVUaXBYID0gdGhpcy52YWx2ZVNwcml0ZS54O1xuICAgIGNvbnN0IHZhbHZlVGlwWSA9IHRoaXMudmFsdmVTcHJpdGUueSArIHRoaXMudmFsdmVTcHJpdGUuZGlzcGxheUhlaWdodCAqIDAuNDQ7XG4gICAgY29uc3QgYjBTdXJmYWNlWSA9IGIwLnkgKyBiMC5oIC0gTWF0aC5tYXgoNCwgYjAuaCAqIGNhbGMuYnJhY2tldHNbMF0uZmlsbFJhdGlvKTtcblxuICAgIGlmICh0aGlzLmlzUG91cmluZyB8fCB0aGlzLmRlbW9Nb2RlKSB7XG4gICAgICBjb25zdCBzdHJlYW1XID0gdGhpcy5pc1BvdXJpbmcgPyA3IDogNDtcbiAgICAgIHRoaXMubGlxdWlkR2Z4LmxpbmVTdHlsZShzdHJlYW1XLCAweDIyZDNlZSwgMC44OCk7XG4gICAgICB0aGlzLmxpcXVpZEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMubGlxdWlkR2Z4Lm1vdmVUbyh2YWx2ZVRpcFgsIHZhbHZlVGlwWSk7XG4gICAgICB0aGlzLmxpcXVpZEdmeC5saW5lVG8odmFsdmVUaXBYLCBiMFN1cmZhY2VZKTtcbiAgICAgIHRoaXMubGlxdWlkR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHhlMGYyZmUsIDAuNyk7XG4gICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5meEdmeC5tb3ZlVG8odmFsdmVUaXBYIC0gMSwgdmFsdmVUaXBZKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVRvKHZhbHZlVGlwWCAtIDEsIGIwU3VyZmFjZVkpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGludGVyYWN0aXZlIHB1bHNlIHJpbmcgb24gdmFsdmUgd2hlbiB3YWl0aW5nIGZvciBwbGF5ZXJcbiAgICBpZiAoIXRoaXMuZGVtb01vZGUgJiYgIXRoaXMuaXNQb3VyaW5nICYmIHRoaXMudmlzdWFsSW5jb21lIDwgNTAwKSB7XG4gICAgICBjb25zdCBwdWxzZVIgPSAyNiArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQpICogNTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4MjJkM2VlLCAwLjQ1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQpKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHRoaXMudmFsdmVTcHJpdGUueCwgdGhpcy52YWx2ZVNwcml0ZS55LCBwdWxzZVIpO1xuICAgIH1cblxuICAgIC8vIDMuIERyYXcgNCBQcm9ncmVzc2l2ZSBUYXggQnJhY2tldCBHbGFzcyBDeWxpbmRlcnNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgciA9IHRoaXMuYnVja2V0UmVjdHNbaV07XG4gICAgICBjb25zdCBiZiA9IGNhbGMuYnJhY2tldHNbaV07XG4gICAgICB0aGlzLmRyYXdDeWxpbmRlcihcbiAgICAgICAgcixcbiAgICAgICAgYmYuZmlsbFJhdGlvLFxuICAgICAgICBiZi5jb25maWcuY29sb3JJbnQsXG4gICAgICAgIGJmLmNvbmZpZy5nbG93SW50LFxuICAgICAgICBiZi5jb25maWcucmF0ZSxcbiAgICAgICAgaSxcbiAgICAgICAgYmYuaXNBY3RpdmVcbiAgICAgICk7XG5cbiAgICAgIC8vIFVwZGF0ZSBsaXZlIGJ1Y2tldCBmb290ZXIgbGFiZWxzXG4gICAgICBjb25zdCBkb2xsYXJzVGV4dCA9IGZvcm1hdEN1cnJlbmN5KGJmLmRvbGxhcnNJbkJ1Y2tldCk7XG4gICAgICBjb25zdCB0YXhUZXh0ID0gYFRheDogJHtmb3JtYXRDdXJyZW5jeShiZi50YXhJbkJ1Y2tldCl9YDtcbiAgICAgIHRoaXMuYnVja2V0Rm9vdGVyVGV4dHNbaV0uc2V0VGV4dChgJHtkb2xsYXJzVGV4dH1cXG4ke3RheFRleHR9YCk7XG4gICAgfVxuXG4gICAgLy8gNC4gRHJhdyBDb21tdW5pdHkgU2VydmljZXMgUmVzZXJ2b2lyIChPdmVyZmxvdyA+ICQxNTBrKVxuICAgIGNvbnN0IG92ZXJmbG93Q2FwID0gTUFYX0lOQ09NRSAtIFRPUF9CUkFDS0VUX0NBUDtcbiAgICBjb25zdCBjb21tRmlsbCA9IE1hdGgubWluKDEsIGNhbGMub3ZlcmZsb3dJbmNvbWUgLyBvdmVyZmxvd0NhcCk7XG4gICAgdGhpcy5kcmF3Q3lsaW5kZXIoXG4gICAgICB0aGlzLmNvbW11bml0eVJlY3QsXG4gICAgICBjb21tRmlsbCxcbiAgICAgIDB4MTBiOTgxLFxuICAgICAgMHg2ZWU3YjcsXG4gICAgICAwLFxuICAgICAgNCxcbiAgICAgIGNhbGMub3ZlcmZsb3dJbmNvbWUgPiAwXG4gICAgKTtcbiAgICB0aGlzLmNvbW11bml0eVZhbHVlVGV4dC5zZXRUZXh0KGBPdmVyZmxvd1xcbiR7Zm9ybWF0Q3VycmVuY3koY2FsYy5vdmVyZmxvd0luY29tZSl9YCk7XG5cbiAgICAvLyBTYWZldHkgZ3JhbnQgYmFkZ2UgdmlzaWJpbGl0eSBvbiBUaWVyIDFcbiAgICBjb25zdCBzaG93R3JhbnQgPSB0aGlzLnNhZmV0eUdyYW50QWN0aXZlICYmIGNhbGMuc2FmZXR5R3JhbnRDcmVkaXQgPiAwO1xuICAgIHRoaXMuZ3JhbnRCYWRnZVRleHRcbiAgICAgIC5zZXRWaXNpYmxlKHNob3dHcmFudClcbiAgICAgIC5zZXRUZXh0KGBHUkFOVCAtJHtmb3JtYXRDdXJyZW5jeShjYWxjLnNhZmV0eUdyYW50Q3JlZGl0KX1gKTtcblxuICAgIC8vIDUuIERyYXcgY2VsZWJyYXRvcnkgc3BhcmtsZXNcbiAgICBmb3IgKGNvbnN0IHNwIG9mIHRoaXMuc3BhcmtsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKHNwLmNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoc3AueCwgc3AueSwgc3Auc2l6ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3lsaW5kZXIoXG4gICAgcjogQnVja2V0UmVjdCxcbiAgICBmaWxsUmF0aW86IG51bWJlcixcbiAgICBjb2xvckludDogbnVtYmVyLFxuICAgIGdsb3dJbnQ6IG51bWJlcixcbiAgICB0YXhSYXRlOiBudW1iZXIsXG4gICAgYnVja2V0SWR4OiBudW1iZXIsXG4gICAgaXNBY3RpdmU6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGFkID0gNDtcbiAgICBjb25zdCBpbm5lclggPSByLnggKyBwYWQ7XG4gICAgY29uc3QgaW5uZXJXID0gci53IC0gcGFkICogMjtcbiAgICBjb25zdCBpbm5lckggPSByLmggLSBwYWQgKiAyO1xuICAgIGNvbnN0IGlubmVyQm90dG9tID0gci55ICsgci5oIC0gcGFkO1xuXG4gICAgLy8gRGFyayB0cmFuc2x1Y2VudCBnbGFzcyBiYWNraW5nXG4gICAgdGhpcy5waXBlc0dmeC5maWxsU3R5bGUoMHgwOTE1MjYsIDAuNzIpO1xuICAgIHRoaXMucGlwZXNHZnguZmlsbFJvdW5kZWRSZWN0KHIueCwgci55LCByLncsIHIuaCwgMTApO1xuXG4gICAgLy8gTGlxdWlkIGNvbHVtblxuICAgIGlmIChmaWxsUmF0aW8gPiAwLjAwMikge1xuICAgICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKDEsIGZpbGxSYXRpbyk7XG4gICAgICBjb25zdCBsaXFIID0gTWF0aC5tYXgoNCwgaW5uZXJIICogY2xhbXBlZCk7XG4gICAgICBjb25zdCBsaXFUb3AgPSBpbm5lckJvdHRvbSAtIGxpcUg7XG5cbiAgICAgIC8vIE1haW4gZ2xvd2luZyB3YXRlciBib2R5IChUYWtlLUhvbWUgcG9ydGlvbiArIGZ1bGwgbGlxdWlkIGJvZHkpXG4gICAgICBjb25zdCBib2R5Q29sb3IgPSB0aGlzLmdyZWVuRmxhc2hBbHBoYSA+IDAuMSA/IDB4MzRkMzk5IDogY29sb3JJbnQ7XG4gICAgICB0aGlzLmxpcXVpZEdmeC5maWxsU3R5bGUoYm9keUNvbG9yLCAwLjY4KTtcbiAgICAgIHRoaXMubGlxdWlkR2Z4LmZpbGxSb3VuZGVkUmVjdChpbm5lclgsIGxpcVRvcCwgaW5uZXJXLCBsaXFILCB7XG4gICAgICAgIHRsOiAzLFxuICAgICAgICB0cjogMyxcbiAgICAgICAgYmw6IDcsXG4gICAgICAgIGJyOiA3LFxuICAgICAgfSk7XG5cbiAgICAgIC8vIERpc3RpbmN0IFRheCBTbGljZSBiYW5kIGF0IHRvcCBvZiBsaXF1aWQgY29sdW1uIChzaG93cyBleGFjdCAlIHRheGVkIGluIFRISVMgdGllciEpXG4gICAgICBpZiAodGF4UmF0ZSA+IDAgJiYgbGlxSCA+IDEwKSB7XG4gICAgICAgIGNvbnN0IHRheEggPSBNYXRoLm1heCg0LCBsaXFIICogdGF4UmF0ZSk7XG4gICAgICAgIHRoaXMubGlxdWlkR2Z4LmZpbGxTdHlsZSgweDA5MTMyMiwgMC40NCk7XG4gICAgICAgIHRoaXMubGlxdWlkR2Z4LmZpbGxSZWN0KGlubmVyWCwgbGlxVG9wLCBpbm5lclcsIHRheEgpO1xuXG4gICAgICAgIC8vIENyaXNwIHNlcGFyYXRvciBsaW5lIGJldHdlZW4gVGF4IHNsaWNlIGFuZCBUYWtlLUhvbWUgd2F0ZXIgYmVsb3dcbiAgICAgICAgdGhpcy5saXF1aWRHZngubGluZVN0eWxlKDEuNSwgZ2xvd0ludCwgMC44NSk7XG4gICAgICAgIHRoaXMubGlxdWlkR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmxpcXVpZEdmeC5tb3ZlVG8oaW5uZXJYLCBsaXFUb3AgKyB0YXhIKTtcbiAgICAgICAgdGhpcy5saXF1aWRHZngubGluZVRvKGlubmVyWCArIGlubmVyVywgbGlxVG9wICsgdGF4SCk7XG4gICAgICAgIHRoaXMubGlxdWlkR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQW5pbWF0ZWQgd2F2eSBtZW5pc2N1cyB0b3Agc3VyZmFjZVxuICAgICAgdGhpcy5saXF1aWRHZngubGluZVN0eWxlKDIuNSwgZ2xvd0ludCwgMC45NSk7XG4gICAgICB0aGlzLmxpcXVpZEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHNlZ3MgPSAxMjtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHNlZ3M7IHMrKykge1xuICAgICAgICBjb25zdCBweCA9IGlubmVyWCArIChpbm5lclcgKiBzKSAvIHNlZ3M7XG4gICAgICAgIGNvbnN0IGFtcCA9IHRoaXMuaXNQb3VyaW5nIHx8IHRoaXMuZGVtb01vZGUgPyAyLjYgOiAxLjM7XG4gICAgICAgIGNvbnN0IHB5ID0gbGlxVG9wICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNS4yICsgcyAqIDAuOCArIGJ1Y2tldElkeCAqIDEuNCkgKiBhbXA7XG4gICAgICAgIGlmIChzID09PSAwKSB0aGlzLmxpcXVpZEdmeC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSB0aGlzLmxpcXVpZEdmeC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIHRoaXMubGlxdWlkR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gUmlzaW5nIGJ1YmJsZXMgaW5zaWRlIGxpcXVpZFxuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgICBpZiAoYi5idWNrZXRJZHggIT09IGJ1Y2tldElkeCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGJ4ID0gaW5uZXJYICsgYi5ueCAqIGlubmVyVztcbiAgICAgICAgY29uc3QgYnkgPSBpbm5lckJvdHRvbSAtIGIubnkgKiBsaXFIO1xuICAgICAgICBpZiAoYnkgPiBsaXFUb3AgKyA0KSB7XG4gICAgICAgICAgdGhpcy5saXF1aWRHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCBiLmFscGhhKTtcbiAgICAgICAgICB0aGlzLmxpcXVpZEdmeC5maWxsQ2lyY2xlKGJ4LCBieSwgYi5yYWRpdXMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWVhc3VyZW1lbnQgZ3JhZHVhdGlvbiB0aWNrcyBvbiByaWdodCBpbnNpZGUgd2FsbFxuICAgIHRoaXMuZ2xhc3NHZngubGluZVN0eWxlKDEsIDB4OTRhM2I4LCAwLjM1KTtcbiAgICBmb3IgKGxldCB0ID0gMTsgdCA8PSAzOyB0KyspIHtcbiAgICAgIGNvbnN0IHR5ID0gci55ICsgKHIuaCAqIHQpIC8gNDtcbiAgICAgIHRoaXMuZ2xhc3NHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmdsYXNzR2Z4Lm1vdmVUbyhyLnggKyByLncgLSAxMCwgdHkpO1xuICAgICAgdGhpcy5nbGFzc0dmeC5saW5lVG8oci54ICsgci53IC0gMywgdHkpO1xuICAgICAgdGhpcy5nbGFzc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gU3BlY3VsYXIgdmVydGljYWwgZ2xhc3MgaGlnaGxpZ2h0IG9uIGxlZnQgZWRnZVxuICAgIHRoaXMuZ2xhc3NHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjE0KTtcbiAgICB0aGlzLmdsYXNzR2Z4LmZpbGxSb3VuZGVkUmVjdChyLnggKyA2LCByLnkgKyA4LCA1LCByLmggLSAxNiwgMyk7XG5cbiAgICAvLyBPdXRlciBnbGFzcyBjeWxpbmRlciByaW0gJiBnbG93XG4gICAgY29uc3QgYm9yZGVyQ29sb3IgPVxuICAgICAgdGhpcy5ncmVlbkZsYXNoQWxwaGEgPiAwLjA1XG4gICAgICAgID8gMHgzNGQzOTlcbiAgICAgICAgOiBpc0FjdGl2ZVxuICAgICAgICAgID8gZ2xvd0ludFxuICAgICAgICAgIDogMHgzMzQxNTU7XG4gICAgY29uc3QgYm9yZGVyQWxwaGEgPSB0aGlzLmdyZWVuRmxhc2hBbHBoYSA+IDAuMDUgPyAxIDogaXNBY3RpdmUgPyAwLjkgOiAwLjY1O1xuICAgIGNvbnN0IGJvcmRlcldpZHRoID0gdGhpcy5ncmVlbkZsYXNoQWxwaGEgPiAwLjA1ID8gMy41IDogaXNBY3RpdmUgPyAyLjQgOiAxLjg7XG5cbiAgICB0aGlzLmdsYXNzR2Z4LmxpbmVTdHlsZShib3JkZXJXaWR0aCwgYm9yZGVyQ29sb3IsIGJvcmRlckFscGhhKTtcbiAgICB0aGlzLmdsYXNzR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHIueCwgci55LCByLncsIHIuaCwgMTApO1xuXG4gICAgLy8gQnJpZ2h0IGdyZWVuIHN1Y2Nlc3Mgb3ZlcmxheSBnbG93XG4gICAgaWYgKHRoaXMuZ3JlZW5GbGFzaEFscGhhID4gMC4wMikge1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHgzNGQzOTksIHRoaXMuZ3JlZW5GbGFzaEFscGhhICogMC4zMik7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxSb3VuZGVkUmVjdChyLnggLSAyLCByLnkgLSAyLCByLncgKyA0LCByLmggKyA0LCAxMik7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCcmFja2V0Q29uZmlnLFxuICBCcmFja2V0RmlsbCxcbiAgSG91c2Vob2xkU2FsZXNDb21wYXJpc29uLFxuICBSYWlzZUNvbXBhcmlzb24sXG4gIFNjZW5hcmlvRGVmLFxuICBTY2VuYXJpb0lkLFxuICBUYXhDYWxjdWxhdGlvbixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNQVhfSU5DT01FID0gMjAwXzAwMDtcbmV4cG9ydCBjb25zdCBUT1BfQlJBQ0tFVF9DQVAgPSAxNTBfMDAwO1xuXG5leHBvcnQgY29uc3QgVEFYX0JSQUNLRVRTOiBCcmFja2V0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICBsYWJlbDogJzEwJSBUaWVyJyxcbiAgICByYXRlOiAwLjEwLFxuICAgIG1pbjogMCxcbiAgICBtYXg6IDExXzAwMCxcbiAgICBjb2xvckhleDogJyMyMmQzZWUnLFxuICAgIGNvbG9ySW50OiAweDIyZDNlZSxcbiAgICBnbG93SW50OiAweDY3ZThmOSxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIGxhYmVsOiAnMTIlIFRpZXInLFxuICAgIHJhdGU6IDAuMTIsXG4gICAgbWluOiAxMV8wMDAsXG4gICAgbWF4OiA0NF83MjUsXG4gICAgY29sb3JIZXg6ICcjMTRiOGE2JyxcbiAgICBjb2xvckludDogMHgxNGI4YTYsXG4gICAgZ2xvd0ludDogMHg1ZWVhZDQsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBsYWJlbDogJzIyJSBUaWVyJyxcbiAgICByYXRlOiAwLjIyLFxuICAgIG1pbjogNDRfNzI1LFxuICAgIG1heDogOTVfMzc1LFxuICAgIGNvbG9ySGV4OiAnI2Y1OWUwYicsXG4gICAgY29sb3JJbnQ6IDB4ZjU5ZTBiLFxuICAgIGdsb3dJbnQ6IDB4ZmNkMzRkLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbGFiZWw6ICcyNCUgVGllcicsXG4gICAgcmF0ZTogMC4yNCxcbiAgICBtaW46IDk1XzM3NSxcbiAgICBtYXg6IFRPUF9CUkFDS0VUX0NBUCxcbiAgICBjb2xvckhleDogJyNmYjcxODUnLFxuICAgIGNvbG9ySW50OiAweGZiNzE4NSxcbiAgICBnbG93SW50OiAweGZkYTRhZixcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2ZpcnN0X2pvYicsXG4gICAgc2hvcnRUaXRsZTogJzEuIEZpcnN0IEpvYicsXG4gICAgdGl0bGU6ICdGaXJzdCBKb2IgKCQzMCwwMDApJyxcbiAgICBnb2FsVGV4dDogJ1BvdXIgaW5jb21lIHRvICQzMCwwMDAgKFx1MDBCMSQxLDUwMCkgdG8gZmlsbCBUaWVyIDEgKDEwJSkgYW5kIHNwaWxsIGludG8gVGllciAyICgxMiUpLicsXG4gICAgc3VjY2Vzc1RleHQ6ICdCYWxhbmNlZCEgWW91ciBlZmZlY3RpdmUgcmF0ZSBpcyAxMS4zJVx1MjAxNGxvd2VyIHRoYW4geW91ciAxMiUgbWFyZ2luYWwgYnJhY2tldCEnLFxuICAgIGluaXRpYWxJbmNvbWU6IDAsXG4gICAgaW5pdGlhbFNhZmV0eUdyYW50OiBmYWxzZSxcbiAgICByZXdhcmRTY29yZTogMjUwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyYWlzZV9teXRoJyxcbiAgICBzaG9ydFRpdGxlOiAnMi4gUmFpc2UgTXl0aCcsXG4gICAgdGl0bGU6ICdUaGUgQmlnIFJhaXNlIE15dGgnLFxuICAgIGdvYWxUZXh0OiAnWW91IGVhcm4gJDQyLDAwMCAoMTIlIHRpZXIpLiBUYXAgKyQ1ayBvciArJDEwayBSYWlzZSB0byBjcm9zcyAkNDQsNzI1IGFuZCBidXN0IHRoZSBteXRoIScsXG4gICAgc3VjY2Vzc1RleHQ6ICdNeXRoIEJ1c3RlZCEgT25seSB0aGUgZXh0cmEgZG9sbGFycyBhYm92ZSAkNDQsNzI1IHdlcmUgdGF4ZWQgYXQgMjIlXHUyMDE0VGFrZS1Ib21lIFBheSByb3NlIScsXG4gICAgaW5pdGlhbEluY29tZTogNDJfMDAwLFxuICAgIGluaXRpYWxTYWZldHlHcmFudDogZmFsc2UsXG4gICAgcmV3YXJkU2NvcmU6IDM1MCxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2FsZXNfdGF4JyxcbiAgICBzaG9ydFRpdGxlOiAnMy4gU2FsZXMgVGF4JyxcbiAgICB0aXRsZTogJ1NhbGVzIFRheCBQaW5jaCcsXG4gICAgZ29hbFRleHQ6ICdPcGVuIFNhbGVzIFRheCBMYWIgJiByZWR1Y2UgSG91c2Vob2xkIEEgKCQyNWspIHNhbGVzIHRheCBidXJkZW4gYmVsb3cgMy41JSBvZiBpbmNvbWUuJyxcbiAgICBzdWNjZXNzVGV4dDogJ0JhbGFuY2VkISBFeGVtcHRpbmcgZXNzZW50aWFscyBvciBsb3dlcmluZyBmbGF0IHNhbGVzIHRheCByZWxpZXZlcyB0aGUgcmVncmVzc2l2ZSBwaW5jaCEnLFxuICAgIGluaXRpYWxJbmNvbWU6IDI1XzAwMCxcbiAgICBpbml0aWFsU2FmZXR5R3JhbnQ6IHRydWUsXG4gICAgb3BlblNhbGVzTW9kYWw6IHRydWUsXG4gICAgcmV3YXJkU2NvcmU6IDQwMCxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJlZXBsYXknLFxuICAgIHNob3J0VGl0bGU6ICc0LiBDaXZpYyBMYWInLFxuICAgIHRpdGxlOiAnQ2l2aWMgU2VydmljZXMgRnJlZXBsYXknLFxuICAgIGdvYWxUZXh0OiAnUG91ciBwYXN0ICQxNTAsMDAwIHRvIHNwaWxsIG92ZXJmbG93IGludG8gdGhlIENvbW11bml0eSBTZXJ2aWNlcyBSZXNlcnZvaXIgZm9yIENpdmljIFNjb3JlIScsXG4gICAgc3VjY2Vzc1RleHQ6ICdDb21tdW5pdHkgU2VydmljZXMgRnVuZGVkISBLZWVwIGV4cGVyaW1lbnRpbmcgd2l0aCByYWlzZXMsIGdyYW50cywgYW5kIHNhbGVzIHRheC4nLFxuICAgIGluaXRpYWxJbmNvbWU6IDY1XzAwMCxcbiAgICBpbml0aWFsU2FmZXR5R3JhbnQ6IGZhbHNlLFxuICAgIHJld2FyZFNjb3JlOiA1MDAsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2NlbmFyaW9CeUlkKGlkOiBTY2VuYXJpb0lkKTogU2NlbmFyaW9EZWYge1xuICByZXR1cm4gU0NFTkFSSU9TLmZpbmQoKHMpID0+IHMuaWQgPT09IGlkKSA/PyBTQ0VOQVJJT1NbMF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheChcbiAgcmF3SW5jb21lOiBudW1iZXIsXG4gIHNhZmV0eUdyYW50QWN0aXZlOiBib29sZWFuXG4pOiBUYXhDYWxjdWxhdGlvbiB7XG4gIGNvbnN0IGluY29tZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKE1BWF9JTkNPTUUsIE1hdGgucm91bmQocmF3SW5jb21lKSkpO1xuICBsZXQgZ3Jvc3NUYXggPSAwO1xuICBsZXQgbWFyZ2luYWxSYXRlID0gVEFYX0JSQUNLRVRTWzBdLnJhdGU7XG5cbiAgY29uc3QgYnJhY2tldHM6IEJyYWNrZXRGaWxsW10gPSBUQVhfQlJBQ0tFVFMubWFwKChjZmcpID0+IHtcbiAgICBjb25zdCBjYXBhY2l0eSA9IGNmZy5tYXggLSBjZmcubWluO1xuICAgIGNvbnN0IGRvbGxhcnNJbkJ1Y2tldCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGNhcGFjaXR5LCBpbmNvbWUgLSBjZmcubWluKSk7XG4gICAgY29uc3QgZmlsbFJhdGlvID0gY2FwYWNpdHkgPiAwID8gZG9sbGFyc0luQnVja2V0IC8gY2FwYWNpdHkgOiAwO1xuICAgIGNvbnN0IHRheEluQnVja2V0ID0gZG9sbGFyc0luQnVja2V0ICogY2ZnLnJhdGU7XG4gICAgY29uc3QgdGFrZUhvbWVJbkJ1Y2tldCA9IGRvbGxhcnNJbkJ1Y2tldCAtIHRheEluQnVja2V0O1xuICAgIGNvbnN0IGlzQWN0aXZlID0gaW5jb21lID4gY2ZnLm1pbjtcbiAgICBjb25zdCBpc0Z1bGwgPSBkb2xsYXJzSW5CdWNrZXQgPj0gY2FwYWNpdHkgLSAwLjU7XG4gICAgaWYgKGlzQWN0aXZlKSB7XG4gICAgICBtYXJnaW5hbFJhdGUgPSBjZmcucmF0ZTtcbiAgICB9XG4gICAgZ3Jvc3NUYXggKz0gdGF4SW5CdWNrZXQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIGNvbmZpZzogY2ZnLFxuICAgICAgY2FwYWNpdHksXG4gICAgICBkb2xsYXJzSW5CdWNrZXQsXG4gICAgICBmaWxsUmF0aW8sXG4gICAgICB0YXhJbkJ1Y2tldCxcbiAgICAgIHRha2VIb21lSW5CdWNrZXQsXG4gICAgICBpc0Z1bGwsXG4gICAgICBpc0FjdGl2ZSxcbiAgICB9O1xuICB9KTtcblxuICBjb25zdCBvdmVyZmxvd0luY29tZSA9IE1hdGgubWF4KDAsIGluY29tZSAtIFRPUF9CUkFDS0VUX0NBUCk7XG4gIGNvbnN0IG92ZXJmbG93VGF4ID0gb3ZlcmZsb3dJbmNvbWUgKiAwLjI0O1xuICBncm9zc1RheCArPSBvdmVyZmxvd1RheDtcblxuICAvLyBTYWZldHkgR3JhbnQ6IHByb2dyZXNzaXZlIGxvdy1pbmNvbWUgY3JlZGl0IHVwIHRvICQxLDIwMCBwaGFzaW5nIG91dCBiZXR3ZWVuICQxNWsgYW5kICQzMGtcbiAgbGV0IHNhZmV0eUdyYW50Q3JlZGl0ID0gMDtcbiAgaWYgKHNhZmV0eUdyYW50QWN0aXZlICYmIGluY29tZSA+IDAgJiYgaW5jb21lIDwgMzBfMDAwKSB7XG4gICAgY29uc3QgbWF4Q3JlZGl0ID0gMV8yMDA7XG4gICAgY29uc3QgcGhhc2VGYWN0b3IgPSBpbmNvbWUgPD0gMTVfMDAwID8gMSA6IE1hdGgubWF4KDAsICgzMF8wMDAgLSBpbmNvbWUpIC8gMTVfMDAwKTtcbiAgICBzYWZldHlHcmFudENyZWRpdCA9IE1hdGgubWluKGdyb3NzVGF4LCBNYXRoLnJvdW5kKG1heENyZWRpdCAqIHBoYXNlRmFjdG9yKSk7XG4gIH1cblxuICBjb25zdCB0b3RhbFRheCA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoZ3Jvc3NUYXggLSBzYWZldHlHcmFudENyZWRpdCkpO1xuICBjb25zdCB0YWtlSG9tZVBheSA9IE1hdGgubWF4KDAsIGluY29tZSAtIHRvdGFsVGF4KTtcbiAgY29uc3QgZWZmZWN0aXZlUmF0ZSA9IGluY29tZSA+IDAgPyB0b3RhbFRheCAvIGluY29tZSA6IDA7XG4gIGNvbnN0IGNpdmljQ29udHJpYnV0aW9uID0gb3ZlcmZsb3dJbmNvbWU7IC8vIG92ZXJmbG93cyA+ICQxNTBrIGZpbGwgdGhlIGNvbW11bml0eSB0YW5rIGRpcmVjdGx5XG5cbiAgcmV0dXJuIHtcbiAgICBpbmNvbWUsXG4gICAgYnJhY2tldHMsXG4gICAgb3ZlcmZsb3dJbmNvbWUsXG4gICAgb3ZlcmZsb3dUYXgsXG4gICAgZ3Jvc3NUYXgsXG4gICAgc2FmZXR5R3JhbnRDcmVkaXQsXG4gICAgdG90YWxUYXgsXG4gICAgdGFrZUhvbWVQYXksXG4gICAgbWFyZ2luYWxSYXRlLFxuICAgIGVmZmVjdGl2ZVJhdGUsXG4gICAgY2l2aWNDb250cmlidXRpb24sXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wYXJlUmFpc2UoXG4gIHByZXZJbmNvbWU6IG51bWJlcixcbiAgbmV3SW5jb21lOiBudW1iZXIsXG4gIHNhZmV0eUdyYW50QWN0aXZlOiBib29sZWFuXG4pOiBSYWlzZUNvbXBhcmlzb24ge1xuICBjb25zdCBiZWZvcmUgPSBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheChwcmV2SW5jb21lLCBzYWZldHlHcmFudEFjdGl2ZSk7XG4gIGNvbnN0IGFmdGVyID0gY2FsY3VsYXRlUHJvZ3Jlc3NpdmVUYXgobmV3SW5jb21lLCBzYWZldHlHcmFudEFjdGl2ZSk7XG4gIGNvbnN0IGRlbHRhSW5jb21lID0gYWZ0ZXIuaW5jb21lIC0gYmVmb3JlLmluY29tZTtcbiAgY29uc3QgZGVsdGFUYXggPSBhZnRlci50b3RhbFRheCAtIGJlZm9yZS50b3RhbFRheDtcbiAgY29uc3QgZGVsdGFUYWtlSG9tZSA9IGFmdGVyLnRha2VIb21lUGF5IC0gYmVmb3JlLnRha2VIb21lUGF5O1xuICBjb25zdCBjcm9zc2VkQnJhY2tldCA9IGFmdGVyLm1hcmdpbmFsUmF0ZSA+IGJlZm9yZS5tYXJnaW5hbFJhdGU7XG5cbiAgLy8gRmluZCB0aHJlc2hvbGQgY3Jvc3NlZCAodG9wIGFjdGl2ZSBicmFja2V0IG1pbilcbiAgY29uc3QgdG9wQnJhY2tldCA9IFRBWF9CUkFDS0VUUy5maW5kKChiKSA9PiBiLnJhdGUgPT09IGFmdGVyLm1hcmdpbmFsUmF0ZSk7XG4gIGNvbnN0IHRocmVzaG9sZCA9IHRvcEJyYWNrZXQgPyB0b3BCcmFja2V0Lm1pbiA6IDA7XG4gIGNvbnN0IGV4dHJhRG9sbGFyc0luSGlnaGVyVGllciA9IGNyb3NzZWRCcmFja2V0XG4gICAgPyBNYXRoLm1heCgwLCBhZnRlci5pbmNvbWUgLSB0aHJlc2hvbGQpXG4gICAgOiAwO1xuXG4gIGxldCBtZXNzYWdlID0gJyc7XG4gIGlmIChjcm9zc2VkQnJhY2tldCkge1xuICAgIG1lc3NhZ2UgPSBgQ3Jvc3NpbmcgaW50byB0aGUgJHtNYXRoLnJvdW5kKGFmdGVyLm1hcmdpbmFsUmF0ZSAqIDEwMCl9JSBicmFja2V0IE9OTFkgdGF4ZWQgdGhlIGV4dHJhICR7Zm9ybWF0Q3VycmVuY3koZXh0cmFEb2xsYXJzSW5IaWdoZXJUaWVyKX0gYWJvdmUgJHtmb3JtYXRDdXJyZW5jeSh0aHJlc2hvbGQpfS4gWW91ciBUYWtlLUhvbWUgUGF5IElOQ1JFQVNFRCBieSArJHtmb3JtYXRDdXJyZW5jeShkZWx0YVRha2VIb21lKX0hYDtcbiAgfSBlbHNlIGlmIChkZWx0YUluY29tZSA+IDApIHtcbiAgICBtZXNzYWdlID0gYFlvdXIgKyR7Zm9ybWF0Q3VycmVuY3koZGVsdGFJbmNvbWUpfSByYWlzZSBzdGF5ZWQgaW4gdGhlICR7TWF0aC5yb3VuZChhZnRlci5tYXJnaW5hbFJhdGUgKiAxMDApfSUgdGllci4gVGFrZS1Ib21lIFBheSBpbmNyZWFzZWQgYnkgKyR7Zm9ybWF0Q3VycmVuY3koZGVsdGFUYWtlSG9tZSl9LmA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHByZXZJbmNvbWU6IGJlZm9yZS5pbmNvbWUsXG4gICAgbmV3SW5jb21lOiBhZnRlci5pbmNvbWUsXG4gICAgZGVsdGFJbmNvbWUsXG4gICAgcHJldk1hcmdpbmFsUmF0ZTogYmVmb3JlLm1hcmdpbmFsUmF0ZSxcbiAgICBuZXdNYXJnaW5hbFJhdGU6IGFmdGVyLm1hcmdpbmFsUmF0ZSxcbiAgICBjcm9zc2VkQnJhY2tldCxcbiAgICBkZWx0YVRheCxcbiAgICBkZWx0YVRha2VIb21lLFxuICAgIGV4dHJhRG9sbGFyc0luSGlnaGVyVGllcixcbiAgICBtZXNzYWdlLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2FsY3VsYXRlU2FsZXNUYXhDb21wYXJpc29uKFxuICBzYWxlc1RheFJhdGVQY3Q6IG51bWJlcixcbiAgZXNzZW50aWFsc0V4ZW1wdDogYm9vbGVhblxuKTogW0hvdXNlaG9sZFNhbGVzQ29tcGFyaXNvbiwgSG91c2Vob2xkU2FsZXNDb21wYXJpc29uXSB7XG4gIGNvbnN0IHJhdGUgPSBNYXRoLm1heCgwLCBzYWxlc1RheFJhdGVQY3QpIC8gMTAwO1xuICBjb25zdCBleGVtcHRNdWx0aXBsaWVyID0gZXNzZW50aWFsc0V4ZW1wdCA/IDAuNDUgOiAxLjA7XG5cbiAgY29uc3QgaGhBSW5jb21lID0gMjVfMDAwO1xuICBjb25zdCBoaEFUYXhhYmxlID0gTWF0aC5yb3VuZCgyMF8wMDAgKiBleGVtcHRNdWx0aXBsaWVyKTtcbiAgY29uc3QgaGhBU2FsZXNUYXggPSBNYXRoLnJvdW5kKGhoQVRheGFibGUgKiByYXRlKTtcbiAgY29uc3QgaGhBSW5jQ2FsYyA9IGNhbGN1bGF0ZVByb2dyZXNzaXZlVGF4KGhoQUluY29tZSwgZmFsc2UpO1xuXG4gIGNvbnN0IGhoQkluY29tZSA9IDEyNV8wMDA7XG4gIGNvbnN0IGhoQlRheGFibGUgPSBNYXRoLnJvdW5kKDM1XzAwMCAqIChlc3NlbnRpYWxzRXhlbXB0ID8gMC43MiA6IDEuMCkpO1xuICBjb25zdCBoaEJTYWxlc1RheCA9IE1hdGgucm91bmQoaGhCVGF4YWJsZSAqIHJhdGUpO1xuICBjb25zdCBoaEJJbmNDYWxjID0gY2FsY3VsYXRlUHJvZ3Jlc3NpdmVUYXgoaGhCSW5jb21lLCBmYWxzZSk7XG5cbiAgcmV0dXJuIFtcbiAgICB7XG4gICAgICBuYW1lOiAnSG91c2Vob2xkIEEnLFxuICAgICAgaW5jb21lOiBoaEFJbmNvbWUsXG4gICAgICB0YXhhYmxlU3BlbmRpbmc6IGhoQVRheGFibGUsXG4gICAgICBzcGVuZGluZ1NoYXJlOiBoaEFUYXhhYmxlIC8gaGhBSW5jb21lLFxuICAgICAgc2FsZXNUYXhQYWlkOiBoaEFTYWxlc1RheCxcbiAgICAgIHNhbGVzRWZmZWN0aXZlUmF0ZTogaGhBU2FsZXNUYXggLyBoaEFJbmNvbWUsXG4gICAgICBpbmNvbWVUYXhQYWlkOiBoaEFJbmNDYWxjLnRvdGFsVGF4LFxuICAgICAgaW5jb21lRWZmZWN0aXZlUmF0ZTogaGhBSW5jQ2FsYy5lZmZlY3RpdmVSYXRlLFxuICAgIH0sXG4gICAge1xuICAgICAgbmFtZTogJ0hvdXNlaG9sZCBCJyxcbiAgICAgIGluY29tZTogaGhCSW5jb21lLFxuICAgICAgdGF4YWJsZVNwZW5kaW5nOiBoaEJUYXhhYmxlLFxuICAgICAgc3BlbmRpbmdTaGFyZTogaGhCVGF4YWJsZSAvIGhoQkluY29tZSxcbiAgICAgIHNhbGVzVGF4UGFpZDogaGhCU2FsZXNUYXgsXG4gICAgICBzYWxlc0VmZmVjdGl2ZVJhdGU6IGhoQlNhbGVzVGF4IC8gaGhCSW5jb21lLFxuICAgICAgaW5jb21lVGF4UGFpZDogaGhCSW5jQ2FsYy50b3RhbFRheCxcbiAgICAgIGluY29tZUVmZmVjdGl2ZVJhdGU6IGhoQkluY0NhbGMuZWZmZWN0aXZlUmF0ZSxcbiAgICB9LFxuICBdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Q3VycmVuY3kodmFsdWU6IG51bWJlcik6IHN0cmluZyB7XG4gIHJldHVybiAnJCcgKyBNYXRoLnJvdW5kKHZhbHVlKS50b0xvY2FsZVN0cmluZygnZW4tVVMnKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFBlcmNlbnQocmF0aW86IG51bWJlciwgZGVjaW1hbHMgPSAxKTogc3RyaW5nIHtcbiAgcmV0dXJuIChyYXRpbyAqIDEwMCkudG9GaXhlZChkZWNpbWFscykgKyAnJSc7XG59XG4iLCAiaW1wb3J0IHtcbiAgTUFYX0lOQ09NRSxcbiAgU0NFTkFSSU9TLFxuICBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheCxcbiAgY2FsY3VsYXRlU2FsZXNUYXhDb21wYXJpc29uLFxuICBmb3JtYXRDdXJyZW5jeSxcbiAgZm9ybWF0UGVyY2VudCxcbiAgZ2V0U2NlbmFyaW9CeUlkLFxufSBmcm9tICcuL3RheE1vZGVsJztcbmltcG9ydCB0eXBlIHsgUmFpc2VDb21wYXJpc29uLCBTY2VuYXJpb0lkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFNjZW5hcmlvOiAoaWQ6IFNjZW5hcmlvSWQpID0+IHZvaWQ7XG4gIG9uU2xpZGVySW5jb21lOiAoaW5jb21lOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUG91clN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblBvdXJFbmQ6ICgpID0+IHZvaWQ7XG4gIG9uR2l2ZVJhaXNlOiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZXNldDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVHcmFudDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVNhbGVzTW9kYWw6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblNhbGVzUmF0ZUNoYW5nZTogKHJhdGVQY3Q6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVFeGVtcHRFc3NlbnRpYWxzOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGNiOiBMYWJVSUNhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdWlSb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY2VuYXJpb1RhYnNFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2FsZXNUYXhCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb2JqZWN0aXZlQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvYmplY3RpdmVUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBuZXh0U2NlbmFyaW9CdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbXl0aFRvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBteXRoTXNnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBteXRoVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSB2YWxJbmNvbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFRheDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsVGFrZWhvbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbE1hcmdpbmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxFZmZlY3RpdmU6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcG91ckJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaW5jb21lU2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlclJlYWRvdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJhaXNlNWtCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJhaXNlMTBrQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtaW51czVrQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBncmFudEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzZXRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2FsZXNNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xvc2VTYWxlc0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2FsZXNSYXRlU2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNhbGVzUmF0ZUxhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBleGVtcHRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGhoQVNwZW5kOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoaEFTYWxlc1BjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGhBU2FsZXNCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhoQUluY1BjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGhBSW5jQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoaEJTcGVuZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGhCU2FsZXNQY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhoQlNhbGVzQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoaEJJbmNQY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhoQkluY0JhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2FsZXNUYWtlYXdheTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0YWJCdXR0b25zID0gbmV3IE1hcDxTY2VuYXJpb0lkLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBjdXJyZW50U2NlbmFyaW9JZDogU2NlbmFyaW9JZCA9ICdmaXJzdF9qb2InO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogTGFiVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLm11c3QoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLnVpUm9vdCA9IHRoaXMubXVzdCgndWktcm9vdCcpO1xuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLm11c3QoJ2J0bi1zdGFydC1nYW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnNjZW5hcmlvVGFic0VsID0gdGhpcy5tdXN0KCdzY2VuYXJpby10YWJzJyk7XG4gICAgdGhpcy5zY29yZUVsID0gdGhpcy5tdXN0KCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLm11c3QoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zYWxlc1RheEJ0biA9IHRoaXMubXVzdCgnYnRuLXNhbGVzLXRheCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5vYmplY3RpdmVCYXIgPSB0aGlzLm11c3QoJ29iamVjdGl2ZS1iYXInKTtcbiAgICB0aGlzLm9iamVjdGl2ZVRleHQgPSB0aGlzLm11c3QoJ29iamVjdGl2ZS10ZXh0Jyk7XG4gICAgdGhpcy5uZXh0U2NlbmFyaW9CdG4gPSB0aGlzLm11c3QoJ2J0bi1uZXh0LXNjZW5hcmlvJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm15dGhUb2FzdCA9IHRoaXMubXVzdCgnbXl0aC10b2FzdCcpO1xuICAgIHRoaXMubXl0aE1zZyA9IHRoaXMubXVzdCgnbXl0aC1tc2cnKTtcblxuICAgIHRoaXMudmFsSW5jb21lID0gdGhpcy5tdXN0KCd2YWwtaW5jb21lJyk7XG4gICAgdGhpcy52YWxUYXggPSB0aGlzLm11c3QoJ3ZhbC10YXgnKTtcbiAgICB0aGlzLnZhbFRha2Vob21lID0gdGhpcy5tdXN0KCd2YWwtdGFrZWhvbWUnKTtcbiAgICB0aGlzLnZhbE1hcmdpbmFsID0gdGhpcy5tdXN0KCd2YWwtbWFyZ2luYWwnKTtcbiAgICB0aGlzLnZhbEVmZmVjdGl2ZSA9IHRoaXMubXVzdCgndmFsLWVmZmVjdGl2ZScpO1xuXG4gICAgdGhpcy5wb3VyQnRuID0gdGhpcy5tdXN0KCdidG4tcG91cicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaW5jb21lU2xpZGVyID0gdGhpcy5tdXN0KCdpbmNvbWUtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsaWRlclJlYWRvdXQgPSB0aGlzLm11c3QoJ3NsaWRlci1yZWFkb3V0Jyk7XG4gICAgdGhpcy5yYWlzZTVrQnRuID0gdGhpcy5tdXN0KCdidG4tcmFpc2UtNWsnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJhaXNlMTBrQnRuID0gdGhpcy5tdXN0KCdidG4tcmFpc2UtMTBrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5taW51czVrQnRuID0gdGhpcy5tdXN0KCdidG4tbWludXMtNWsnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmdyYW50QnRuID0gdGhpcy5tdXN0KCdidG4tZ3JhbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJlc2V0QnRuID0gdGhpcy5tdXN0KCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc2FsZXNNb2RhbCA9IHRoaXMubXVzdCgnc2FsZXMtdGF4LW1vZGFsJyk7XG4gICAgdGhpcy5jbG9zZVNhbGVzQnRuID0gdGhpcy5tdXN0KCdidG4tY2xvc2Utc2FsZXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNhbGVzUmF0ZVNsaWRlciA9IHRoaXMubXVzdCgnc2FsZXMtcmF0ZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2FsZXNSYXRlTGFiZWwgPSB0aGlzLm11c3QoJ3NhbGVzLXJhdGUtbGFiZWwnKTtcbiAgICB0aGlzLmV4ZW1wdEJ0biA9IHRoaXMubXVzdCgnYnRuLWV4ZW1wdC1lc3NlbnRpYWxzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5oaEFTcGVuZCA9IHRoaXMubXVzdCgnaGgtYS1zcGVuZCcpO1xuICAgIHRoaXMuaGhBU2FsZXNQY3QgPSB0aGlzLm11c3QoJ2hoLWEtc2FsZXMtcGN0Jyk7XG4gICAgdGhpcy5oaEFTYWxlc0JhciA9IHRoaXMubXVzdCgnaGgtYS1zYWxlcy1iYXInKTtcbiAgICB0aGlzLmhoQUluY1BjdCA9IHRoaXMubXVzdCgnaGgtYS1pbmMtcGN0Jyk7XG4gICAgdGhpcy5oaEFJbmNCYXIgPSB0aGlzLm11c3QoJ2hoLWEtaW5jLWJhcicpO1xuICAgIHRoaXMuaGhCU3BlbmQgPSB0aGlzLm11c3QoJ2hoLWItc3BlbmQnKTtcbiAgICB0aGlzLmhoQlNhbGVzUGN0ID0gdGhpcy5tdXN0KCdoaC1iLXNhbGVzLXBjdCcpO1xuICAgIHRoaXMuaGhCU2FsZXNCYXIgPSB0aGlzLm11c3QoJ2hoLWItc2FsZXMtYmFyJyk7XG4gICAgdGhpcy5oaEJJbmNQY3QgPSB0aGlzLm11c3QoJ2hoLWItaW5jLXBjdCcpO1xuICAgIHRoaXMuaGhCSW5jQmFyID0gdGhpcy5tdXN0KCdoaC1iLWluYy1iYXInKTtcbiAgICB0aGlzLnNhbGVzVGFrZWF3YXkgPSB0aGlzLm11c3QoJ3NhbGVzLXRha2Vhd2F5Jyk7XG5cbiAgICB0aGlzLmJ1aWxkU2NlbmFyaW9UYWJzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIG11c3QoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgVUkgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2NlbmFyaW9UYWJzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW9UYWJzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzYyBvZiBTQ0VOQVJJT1MpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc2NlbmFyaW8tdGFiJztcbiAgICAgIGJ0bi5kYXRhc2V0LnNjZW5hcmlvID0gc2MuaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwidGFiLWNoZWNrXCI+XHUyNUNCPC9zcGFuPjxzcGFuPiR7c2Muc2hvcnRUaXRsZX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TZWxlY3RTY2VuYXJpbyhzYy5pZCkpO1xuICAgICAgdGhpcy5zY2VuYXJpb1RhYnNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy50YWJCdXR0b25zLnNldChzYy5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydCgpKTtcblxuICAgIC8vIFBvdXIgYnV0dG9uOiBwcmVzcyAmIGhvbGQgKG1vdXNlICsgdG91Y2ggdmlhIHBvaW50ZXIgZXZlbnRzKVxuICAgIGNvbnN0IGVuZFBvdXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLnBvdXJCdG4uY2xhc3NMaXN0LnJlbW92ZSgncG91cmluZycpO1xuICAgICAgdGhpcy5jYi5vblBvdXJFbmQoKTtcbiAgICB9O1xuICAgIHRoaXMucG91ckJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnBvdXJCdG4uY2xhc3NMaXN0LmFkZCgncG91cmluZycpO1xuICAgICAgdGhpcy5jYi5vblBvdXJTdGFydCgpO1xuICAgIH0pO1xuICAgIHRoaXMucG91ckJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmRQb3VyKTtcbiAgICB0aGlzLnBvdXJCdG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgZW5kUG91cik7XG4gICAgdGhpcy5wb3VyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmRQb3VyKTtcblxuICAgIHRoaXMuaW5jb21lU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNsaWRlckluY29tZShOdW1iZXIodGhpcy5pbmNvbWVTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmFpc2U1a0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25HaXZlUmFpc2UoNV8wMDApKTtcbiAgICB0aGlzLnJhaXNlMTBrQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkdpdmVSYWlzZSgxMF8wMDApKTtcbiAgICB0aGlzLm1pbnVzNWtCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uR2l2ZVJhaXNlKC01XzAwMCkpO1xuICAgIHRoaXMuZ3JhbnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlR3JhbnQoKSk7XG4gICAgdGhpcy5yZXNldEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXNldCgpKTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuc2FsZXNUYXhCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlU2FsZXNNb2RhbCh0cnVlKSk7XG4gICAgdGhpcy5jbG9zZVNhbGVzQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVNhbGVzTW9kYWwoZmFsc2UpKTtcblxuICAgIHRoaXMuc2FsZXNSYXRlU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNhbGVzUmF0ZUNoYW5nZShOdW1iZXIodGhpcy5zYWxlc1JhdGVTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLmV4ZW1wdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVFeGVtcHRFc3NlbnRpYWxzKCkpO1xuXG4gICAgdGhpcy5uZXh0U2NlbmFyaW9CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBpZHggPSBTQ0VOQVJJT1MuZmluZEluZGV4KChzKSA9PiBzLmlkID09PSB0aGlzLmN1cnJlbnRTY2VuYXJpb0lkKTtcbiAgICAgIGNvbnN0IG5leHQgPSBTQ0VOQVJJT1NbKGlkeCArIDEpICUgU0NFTkFSSU9TLmxlbmd0aF07XG4gICAgICB0aGlzLmNiLm9uU2VsZWN0U2NlbmFyaW8obmV4dC5pZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhcnRSZWFkeShyZWFkeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSAhcmVhZHk7XG4gICAgdGhpcy5zdGFydEJ0bi50ZXh0Q29udGVudCA9IHJlYWR5ID8gJ0VudGVyIExhYicgOiAnTG9hZGluZyBMYWIuLi4nO1xuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNldFBvdXJpbmdWaXN1YWwocG91cmluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucG91ckJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwb3VyaW5nJywgcG91cmluZyk7XG4gICAgdGhpcy5wb3VyQnRuLnRleHRDb250ZW50ID0gcG91cmluZyA/ICdQb3VyaW5nLi4uJyA6ICdIb2xkIHRvIFBvdXInO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZU11dGUobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlg6IE9GRicgOiAnU0ZYOiBPTic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSFVEKHBhcmFtczoge1xuICAgIGluY29tZTogbnVtYmVyO1xuICAgIHNhZmV0eUdyYW50QWN0aXZlOiBib29sZWFuO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgc2NlbmFyaW9JZDogU2NlbmFyaW9JZDtcbiAgICBjb21wbGV0ZWRTY2VuYXJpb3M6IFNjZW5hcmlvSWRbXTtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IHsgaW5jb21lLCBzYWZldHlHcmFudEFjdGl2ZSwgc2NvcmUsIHNjZW5hcmlvSWQsIGNvbXBsZXRlZFNjZW5hcmlvcyB9ID0gcGFyYW1zO1xuICAgIHRoaXMuY3VycmVudFNjZW5hcmlvSWQgPSBzY2VuYXJpb0lkO1xuICAgIGNvbnN0IGNhbGMgPSBjYWxjdWxhdGVQcm9ncmVzc2l2ZVRheChpbmNvbWUsIHNhZmV0eUdyYW50QWN0aXZlKTtcblxuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IHNjb3JlLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycpO1xuXG4gICAgdGhpcy52YWxJbmNvbWUudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShjYWxjLmluY29tZSk7XG4gICAgdGhpcy52YWxUYXgudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShjYWxjLnRvdGFsVGF4KTtcbiAgICB0aGlzLnZhbFRha2Vob21lLnRleHRDb250ZW50ID0gZm9ybWF0Q3VycmVuY3koY2FsYy50YWtlSG9tZVBheSk7XG4gICAgdGhpcy52YWxNYXJnaW5hbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoY2FsYy5tYXJnaW5hbFJhdGUgKiAxMDApfSVgO1xuICAgIHRoaXMudmFsRWZmZWN0aXZlLnRleHRDb250ZW50ID0gZm9ybWF0UGVyY2VudChjYWxjLmVmZmVjdGl2ZVJhdGUsIDEpO1xuXG4gICAgdGhpcy5pbmNvbWVTbGlkZXIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChjYWxjLmluY29tZSkpO1xuICAgIHRoaXMuc2xpZGVyUmVhZG91dC50ZXh0Q29udGVudCA9IGAke2Zvcm1hdEN1cnJlbmN5KGNhbGMuaW5jb21lKX0gLyAke2Zvcm1hdEN1cnJlbmN5KE1BWF9JTkNPTUUpfWA7XG5cbiAgICB0aGlzLmdyYW50QnRuLnRleHRDb250ZW50ID0gc2FmZXR5R3JhbnRBY3RpdmUgPyAnU2FmZXR5IEdyYW50OiBPTicgOiAnU2FmZXR5IEdyYW50OiBPRkYnO1xuICAgIHRoaXMuZ3JhbnRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnZ3JhbnQtb24nLCBzYWZldHlHcmFudEFjdGl2ZSk7XG5cbiAgICAvLyBVcGRhdGUgc2NlbmFyaW8gdGFic1xuICAgIGZvciAoY29uc3Qgc2Mgb2YgU0NFTkFSSU9TKSB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRhYkJ1dHRvbnMuZ2V0KHNjLmlkKTtcbiAgICAgIGlmICghYnRuKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGlzRG9uZSA9IGNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhzYy5pZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc2MuaWQgPT09IHNjZW5hcmlvSWQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2NvbXBsZXRlZCcsIGlzRG9uZSk7XG4gICAgICBjb25zdCBjaGVja0VsID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJy50YWItY2hlY2snKTtcbiAgICAgIGlmIChjaGVja0VsKSBjaGVja0VsLnRleHRDb250ZW50ID0gaXNEb25lID8gJ1x1MjcxMycgOiAnXHUyNUNCJztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgb2JqZWN0aXZlIGJhclxuICAgIGNvbnN0IHNjRGVmID0gZ2V0U2NlbmFyaW9CeUlkKHNjZW5hcmlvSWQpO1xuICAgIGNvbnN0IGlzQ29tcGxldGVkID0gY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKHNjZW5hcmlvSWQpO1xuICAgIHRoaXMub2JqZWN0aXZlQmFyLmNsYXNzTGlzdC50b2dnbGUoJ3N1Y2Nlc3MnLCBpc0NvbXBsZXRlZCk7XG4gICAgaWYgKGlzQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLm9iamVjdGl2ZVRleHQuaW5uZXJIVE1MID0gYDxzdHJvbmc+QkFMQU5DRUQhPC9zdHJvbmc+ICR7c2NEZWYuc3VjY2Vzc1RleHR9YDtcbiAgICAgIGNvbnN0IGhhc05leHQgPSBzY2VuYXJpb0lkICE9PSAnZnJlZXBsYXknO1xuICAgICAgdGhpcy5uZXh0U2NlbmFyaW9CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWhhc05leHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9iamVjdGl2ZVRleHQuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtzY0RlZi50aXRsZX06PC9zdHJvbmc+ICR7c2NEZWYuZ29hbFRleHR9YDtcbiAgICAgIHRoaXMubmV4dFNjZW5hcmlvQnRuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93TXl0aEJ1c3Rlcihjb21wYXJpc29uOiBSYWlzZUNvbXBhcmlzb24pOiB2b2lkIHtcbiAgICBpZiAoIWNvbXBhcmlzb24ubWVzc2FnZSkgcmV0dXJuO1xuICAgIHRoaXMubXl0aE1zZy50ZXh0Q29udGVudCA9IGNvbXBhcmlzb24ubWVzc2FnZTtcbiAgICB0aGlzLm15dGhUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5teXRoVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLm15dGhUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5teXRoVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMubXl0aFRvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5teXRoVGltZW91dCA9IG51bGw7XG4gICAgfSwgNjUwMCk7XG4gIH1cblxuICBwdWJsaWMgaGlkZU15dGhCdXN0ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5teXRoVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMubXl0aFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5teXRoVGltZW91dCk7XG4gICAgICB0aGlzLm15dGhUaW1lb3V0ID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlU2FsZXNUYXhNb2RhbChvcGVuOiBib29sZWFuLCByYXRlUGN0OiBudW1iZXIsIGVzc2VudGlhbHNFeGVtcHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNhbGVzTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW9wZW4pO1xuICAgIHRoaXMuc2FsZXNSYXRlU2xpZGVyLnZhbHVlID0gU3RyaW5nKHJhdGVQY3QpO1xuICAgIHRoaXMuc2FsZXNSYXRlTGFiZWwudGV4dENvbnRlbnQgPSBgJHtyYXRlUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5leGVtcHRCdG4udGV4dENvbnRlbnQgPSBlc3NlbnRpYWxzRXhlbXB0XG4gICAgICA/ICdFc3NlbnRpYWxzIEV4ZW1wdGlvbjogT04nXG4gICAgICA6ICdFc3NlbnRpYWxzIEV4ZW1wdGlvbjogT0ZGJztcbiAgICB0aGlzLmV4ZW1wdEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdncmFudC1vbicsIGVzc2VudGlhbHNFeGVtcHQpO1xuXG4gICAgY29uc3QgW2hoQSwgaGhCXSA9IGNhbGN1bGF0ZVNhbGVzVGF4Q29tcGFyaXNvbihyYXRlUGN0LCBlc3NlbnRpYWxzRXhlbXB0KTtcblxuICAgIHRoaXMuaGhBU3BlbmQudGV4dENvbnRlbnQgPSBgVGF4YWJsZSBlc3NlbnRpYWxzOiAke2Zvcm1hdEN1cnJlbmN5KGhoQS50YXhhYmxlU3BlbmRpbmcpfSAoJHtNYXRoLnJvdW5kKGhoQS5zcGVuZGluZ1NoYXJlICogMTAwKX0lIG9mIGluY29tZSlgO1xuICAgIHRoaXMuaGhBU2FsZXNQY3QudGV4dENvbnRlbnQgPSBgJHtmb3JtYXRQZXJjZW50KGhoQS5zYWxlc0VmZmVjdGl2ZVJhdGUsIDEpfSAoJHtmb3JtYXRDdXJyZW5jeShoaEEuc2FsZXNUYXhQYWlkKX0pYDtcbiAgICB0aGlzLmhoQVNhbGVzQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCAoaGhBLnNhbGVzRWZmZWN0aXZlUmF0ZSAvIDAuMTIpICogMTAwKX0lYDtcbiAgICB0aGlzLmhoQUluY1BjdC50ZXh0Q29udGVudCA9IGAke2Zvcm1hdFBlcmNlbnQoaGhBLmluY29tZUVmZmVjdGl2ZVJhdGUsIDEpfSAoJHtmb3JtYXRDdXJyZW5jeShoaEEuaW5jb21lVGF4UGFpZCl9KWA7XG4gICAgdGhpcy5oaEFJbmNCYXIuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIChoaEEuaW5jb21lRWZmZWN0aXZlUmF0ZSAvIDAuMjUpICogMTAwKX0lYDtcblxuICAgIHRoaXMuaGhCU3BlbmQudGV4dENvbnRlbnQgPSBgVGF4YWJsZSBlc3NlbnRpYWxzOiAke2Zvcm1hdEN1cnJlbmN5KGhoQi50YXhhYmxlU3BlbmRpbmcpfSAoJHtNYXRoLnJvdW5kKGhoQi5zcGVuZGluZ1NoYXJlICogMTAwKX0lIG9mIGluY29tZSlgO1xuICAgIHRoaXMuaGhCU2FsZXNQY3QudGV4dENvbnRlbnQgPSBgJHtmb3JtYXRQZXJjZW50KGhoQi5zYWxlc0VmZmVjdGl2ZVJhdGUsIDEpfSAoJHtmb3JtYXRDdXJyZW5jeShoaEIuc2FsZXNUYXhQYWlkKX0pYDtcbiAgICB0aGlzLmhoQlNhbGVzQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCAoaGhCLnNhbGVzRWZmZWN0aXZlUmF0ZSAvIDAuMTIpICogMTAwKX0lYDtcbiAgICB0aGlzLmhoQkluY1BjdC50ZXh0Q29udGVudCA9IGAke2Zvcm1hdFBlcmNlbnQoaGhCLmluY29tZUVmZmVjdGl2ZVJhdGUsIDEpfSAoJHtmb3JtYXRDdXJyZW5jeShoaEIuaW5jb21lVGF4UGFpZCl9KWA7XG4gICAgdGhpcy5oaEJJbmNCYXIuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIChoaEIuaW5jb21lRWZmZWN0aXZlUmF0ZSAvIDAuMjUpICogMTAwKX0lYDtcblxuICAgIGNvbnN0IHJhdGlvID0gaGhCLnNhbGVzRWZmZWN0aXZlUmF0ZSA+IDAgPyBoaEEuc2FsZXNFZmZlY3RpdmVSYXRlIC8gaGhCLnNhbGVzRWZmZWN0aXZlUmF0ZSA6IDE7XG4gICAgY29uc3QgaXNSZWxpZXZlZCA9IGhoQS5zYWxlc0VmZmVjdGl2ZVJhdGUgPCAwLjAzNTtcbiAgICB0aGlzLnNhbGVzVGFrZWF3YXkuY2xhc3NMaXN0LnRvZ2dsZSgnYmFsYW5jZWQnLCBpc1JlbGlldmVkKTtcblxuICAgIGlmIChyYXRlUGN0ID09PSAwKSB7XG4gICAgICB0aGlzLnNhbGVzVGFrZWF3YXkudGV4dENvbnRlbnQgPVxuICAgICAgICAnV2l0aCAwJSBzYWxlcyB0YXgsIHRoZXJlIGlzIG5vIHJlZ3Jlc3NpdmUgc2FsZXMgdGF4IHBpbmNoXHUyMDE0Y29tcGFyZSBob3cgdGhlIHByb2dyZXNzaXZlIGluY29tZSB0YXggc2NhbGVzIHNtb290aGx5IHdpdGggYWJpbGl0eSB0byBwYXkuJztcbiAgICB9IGVsc2UgaWYgKGlzUmVsaWV2ZWQpIHtcbiAgICAgIHRoaXMuc2FsZXNUYWtlYXdheS50ZXh0Q29udGVudCA9IGBCYWxhbmNlZCEgSG91c2Vob2xkIEEncyBzYWxlcyB0YXggYnVyZGVuIGRyb3BwZWQgdG8gJHtmb3JtYXRQZXJjZW50KGhoQS5zYWxlc0VmZmVjdGl2ZVJhdGUsIDEpfSBvZiBpbmNvbWUsIGN1c2hpb25pbmcgbG93ZXItaW5jb21lIGZhbWlsaWVzIGFnYWluc3QgcmVncmVzc2l2ZSBmbGF0LXJhdGUgdGF4ZXMuYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zYWxlc1Rha2Vhd2F5LnRleHRDb250ZW50ID0gYEF0ICR7cmF0ZVBjdC50b0ZpeGVkKDEpfSUgZmxhdCBzYWxlcyB0YXgsIEhvdXNlaG9sZCBBIHBheXMgJHtyYXRpby50b0ZpeGVkKDEpfVx1MDBENyB0aGUgc2hhcmUgb2YgaW5jb21lICgke2Zvcm1hdFBlcmNlbnQoaGhBLnNhbGVzRWZmZWN0aXZlUmF0ZSwgMSl9KSBjb21wYXJlZCB0byBIb3VzZWhvbGQgQiAoJHtmb3JtYXRQZXJjZW50KGhoQi5zYWxlc0VmZmVjdGl2ZVJhdGUsIDEpfSlcdTIwMTRhIGNsYXNzaWMgcmVncmVzc2l2ZSB0YXghIFRvZ2dsZSBFc3NlbnRpYWxzIEV4ZW1wdGlvbiBvciBsb3dlciB0aGUgcmF0ZSBiZWxvdyAzLjUlIGJ1cmRlbi5gO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFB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

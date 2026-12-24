(() => {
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
  var FiscalAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "multiplier_mandate_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        await this.manager.load({ bgm: "assets/audio/bgm_treasury.mp3" });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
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
    playTick(pitchShift = 0) {
      const nowMs = performance.now();
      if (nowMs - this.lastTickTime < 42) return;
      this.lastTickTime = nowMs;
      const nodes = this.getCtx();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const baseFreq = 520 + Math.max(-180, Math.min(260, pitchShift * 4));
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.032);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 5e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.042);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    }
    playEnactGavel() {
      const nodes = this.getCtx();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const low = ctx.createOscillator();
      const lowGain = ctx.createGain();
      low.type = "sine";
      low.frequency.setValueAtTime(145, now);
      low.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      lowGain.gain.setValueAtTime(0.32, now);
      lowGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.16);
      low.connect(lowGain);
      lowGain.connect(out);
      low.start(now);
      low.stop(now + 0.18);
      const chimeFreqs = [440, 659.25];
      chimeFreqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(1e-4, now + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.04 + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + idx * 0.04 + 0.32);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.35);
      });
    }
    playCascadePulse(roundIndex, isExpansion) {
      const nodes = this.getCtx();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const expansionScale = [329.63, 392, 493.88, 587.33, 659.25];
      const contractionScale = [523.25, 440, 392, 329.63, 293.66];
      const freqs = isExpansion ? expansionScale : contractionScale;
      const freq = freqs[Math.min(freqs.length - 1, Math.max(0, roundIndex))];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (isExpansion ? 1.03 : 0.97), now + 0.18);
      const vol = Math.max(0.07, 0.2 - roundIndex * 0.022);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    playQuarterResult(severity) {
      const nodes = this.getCtx();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      if (severity === "positive") {
        const chord = [392, 493.88, 587.33, 783.99];
        chord.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, now + i * 0.055);
          gain.gain.setValueAtTime(1e-4, now + i * 0.055);
          gain.gain.linearRampToValueAtTime(0.13, now + i * 0.055 + 0.02);
          gain.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.055 + 0.42);
          osc.connect(gain);
          gain.connect(out);
          osc.start(now + i * 0.055);
          osc.stop(now + i * 0.055 + 0.46);
        });
      } else if (severity === "warning") {
        const notes = [349.23, 311.13];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 950;
          osc.frequency.setValueAtTime(f, now + i * 0.11);
          gain.gain.setValueAtTime(1e-4, now + i * 0.11);
          gain.gain.linearRampToValueAtTime(0.11, now + i * 0.11 + 0.015);
          gain.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.11 + 0.24);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(now + i * 0.11);
          osc.stop(now + i * 0.11 + 0.27);
        });
      } else {
        const notes = [261.63, 220, 174.61];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 820;
          osc.frequency.setValueAtTime(f, now + i * 0.12);
          gain.gain.setValueAtTime(1e-4, now + i * 0.12);
          gain.gain.linearRampToValueAtTime(0.14, now + i * 0.12 + 0.015);
          gain.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.12 + 0.28);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(now + i * 0.12);
          osc.stop(now + i * 0.12 + 0.3);
        });
      }
    }
  };

  // src/scenarios.ts
  var CAMPAIGN_SCENARIOS = [
    {
      quarter: 1,
      title: "Manufacturing Slump",
      headline: "Factory orders dipped sharply; idle capacity leaves GDP below full employment.",
      mpc: 0.75,
      rawShock: -70,
      potentialGdp: 1e3,
      tag: "RECESSION"
    },
    {
      quarter: 2,
      title: "Consumer Credit Boom",
      headline: "Rapid retail spending is pushing prices upward above sustainable output.",
      mpc: 0.75,
      rawShock: 53,
      potentialGdp: 1020,
      tag: "INFLATION"
    },
    {
      quarter: 3,
      title: "Export Contraction",
      headline: "Overseas trade partners slowed imports; cautious households save more.",
      mpc: 0.6,
      rawShock: -59,
      potentialGdp: 1040,
      tag: "RECESSION"
    },
    {
      quarter: 4,
      title: "Tech Investment Surge",
      headline: "Venture capital inflows and high household spending threaten overheating.",
      mpc: 0.8,
      rawShock: 71,
      potentialGdp: 1060,
      tag: "INFLATION"
    },
    {
      quarter: 5,
      title: "Supply-Chain Shock",
      headline: "Freight bottlenecks cut real output while consumers tighten budgets.",
      mpc: 0.5,
      rawShock: -47,
      potentialGdp: 1080,
      tag: "STAGFLATION"
    },
    {
      quarter: 6,
      title: "Housing Credit Freeze",
      headline: "Mortgage lending stalled, triggering a deep aggregate demand shortfall.",
      mpc: 0.8,
      rawShock: -94,
      potentialGdp: 1100,
      tag: "RECESSION"
    },
    {
      quarter: 7,
      title: "Commodity Windfall",
      headline: "Export revenues flooded domestic markets, fueling broad price pressure.",
      mpc: 0.6,
      rawShock: 59,
      potentialGdp: 1120,
      tag: "INFLATION"
    },
    {
      quarter: 8,
      title: "Mandate Stress Test",
      headline: "Global bond jitters and sluggish business investment test your final budget.",
      mpc: 0.75,
      rawShock: -88,
      potentialGdp: 1140,
      tag: "RECESSION"
    }
  ];
  var ENDLESS_TEMPLATES = [
    {
      title: "Regional Banking Jitters",
      headline: "Tighter commercial loans weigh on regional investment and payrolls.",
      mpc: 0.75,
      rawShock: -76,
      tag: "RECESSION"
    },
    {
      title: "Infrastructure Bottleneck",
      headline: "Surging orders outstrip industrial capacity, bidding up core prices.",
      mpc: 0.8,
      rawShock: 65,
      tag: "INFLATION"
    },
    {
      title: "Energy Price Spike",
      headline: "Import fuel costs sap consumer confidence and slow real production.",
      mpc: 0.5,
      rawShock: -53,
      tag: "STAGFLATION"
    },
    {
      title: "Tourism & Retail Wave",
      headline: "Record travel spending stretches service-sector capacity and wages.",
      mpc: 0.6,
      rawShock: 64,
      tag: "INFLATION"
    },
    {
      title: "Global Trade Realignment",
      headline: "Tariff shifts leave domestic manufacturers with unsold inventory.",
      mpc: 0.8,
      rawShock: -88,
      tag: "RECESSION"
    },
    {
      title: "Green Capital Boom",
      headline: "Private grid upgrades overheat labor markets and construction supply.",
      mpc: 0.75,
      rawShock: 59,
      tag: "INFLATION"
    }
  ];
  function getScenarioForQuarter(quarter) {
    if (quarter >= 1 && quarter <= CAMPAIGN_SCENARIOS.length) {
      return { ...CAMPAIGN_SCENARIOS[quarter - 1] };
    }
    const idx = (quarter - 1) % ENDLESS_TEMPLATES.length;
    const tpl = ENDLESS_TEMPLATES[idx];
    const scale = 1 + Math.min(0.35, (quarter - 8) * 0.04);
    return {
      quarter,
      title: tpl.title,
      headline: tpl.headline,
      mpc: tpl.mpc,
      rawShock: Math.round(tpl.rawShock * scale),
      potentialGdp: 1e3 + (quarter - 1) * 20,
      tag: tpl.tag
    };
  }

  // src/simulation.ts
  var CAMPAIGN_QUARTERS = 8;
  var LEVER_MIN = -60;
  var LEVER_MAX = 60;
  var AUTO_STABILIZER_RATE = 0.15;
  var DEFAULT_DEBT_TO_GDP = 145;
  function spendingMultiplier(mpc) {
    return 1 / (1 - mpc);
  }
  function taxMultiplier(mpc) {
    return -mpc / (1 - mpc);
  }
  function computeTotalGdpImpact(deltaG, deltaT, mpc) {
    return deltaG * spendingMultiplier(mpc) + deltaT * taxMultiplier(mpc);
  }
  function computeCascadeRounds(deltaG, deltaT, mpc, startingGdp) {
    const rounds = [];
    const totalImpact = computeTotalGdpImpact(deltaG, deltaT, mpc);
    const r0Spend = deltaG;
    const r0Tax = -mpc * deltaT;
    const r0Total = r0Spend + r0Tax;
    let cumulative = startingGdp + r0Total;
    rounds.push({
      roundIndex: 0,
      label: "R0 Direct",
      spendingPart: r0Spend,
      taxPart: r0Tax,
      totalDelta: r0Total,
      cumulativeGdp: cumulative
    });
    let prevSpend = r0Spend;
    let prevTax = r0Tax;
    let summed = r0Total;
    for (let i = 1; i <= 3; i++) {
      const s = prevSpend * mpc;
      const t = prevTax * mpc;
      const tot = s + t;
      summed += tot;
      cumulative = startingGdp + summed;
      rounds.push({
        roundIndex: i,
        label: `R${i} \xD7MPC`,
        spendingPart: s,
        taxPart: t,
        totalDelta: tot,
        cumulativeGdp: cumulative
      });
      prevSpend = s;
      prevTax = t;
    }
    const tailTotal = totalImpact - summed;
    const totalSpend = deltaG * spendingMultiplier(mpc);
    const totalTax = deltaT * taxMultiplier(mpc);
    const sumSpend = rounds.reduce((acc, r) => acc + r.spendingPart, 0);
    const sumTax = rounds.reduce((acc, r) => acc + r.taxPart, 0);
    rounds.push({
      roundIndex: 4,
      label: "R4+ Tail",
      spendingPart: totalSpend - sumSpend,
      taxPart: totalTax - sumTax,
      totalDelta: tailTotal,
      cumulativeGdp: startingGdp + totalImpact
    });
    return rounds;
  }
  function evaluateCreditRating(debtToGdp) {
    if (debtToGdp < 80) {
      return { rating: "AAA", bondYield: 3 };
    }
    if (debtToGdp < 100) {
      return { rating: "AA", bondYield: 4.5 };
    }
    if (debtToGdp < 120) {
      return { rating: "BBB", bondYield: 7 };
    }
    return { rating: "JUNK", bondYield: 11.5 };
  }
  function ratingRank(rating) {
    switch (rating) {
      case "AAA":
        return 3;
      case "AA":
        return 2;
      case "BBB":
        return 1;
      case "JUNK":
        return 0;
    }
  }
  function computeQuarterlyInterest(nationalDebt, bondYield) {
    return Math.round(nationalDebt * (bondYield / 100) * 0.5);
  }
  function createInitialState(mode, highScore) {
    const scenario = getScenarioForQuarter(1);
    const autoStabilizersActive = true;
    const cushion = autoStabilizersActive ? -Math.round(scenario.rawShock * AUTO_STABILIZER_RATE) : 0;
    const netShock = scenario.rawShock + cushion;
    const startingGdp = scenario.potentialGdp + netShock;
    const nationalDebt = 650;
    const debtToGdp = nationalDebt / startingGdp * 100;
    const { rating, bondYield } = evaluateCreditRating(debtToGdp);
    const quarterlyInterest = computeQuarterlyInterest(nationalDebt, bondYield);
    return {
      screen: "title",
      mode,
      phase: "planning",
      quarter: 1,
      maxQuarters: mode === "campaign" ? CAMPAIGN_QUARTERS : Infinity,
      scenario,
      potentialGdp: scenario.potentialGdp,
      currentGdp: startingGdp,
      startingGdp,
      autoStabilizerCushion: cushion,
      autoStabilizersActive,
      deltaG: 0,
      deltaT: 0,
      nationalDebt,
      debtToGdp,
      creditRating: rating,
      bondYield,
      quarterlyInterest,
      approval: 76,
      consecutiveRecession: 0,
      consecutiveInflation: 0,
      cascadeRounds: [],
      cascadeProgress: 0,
      cascadeDuration: 2.1,
      cascadeDisplayedGdp: startingGdp,
      cascadeActiveRound: -1,
      score: 0,
      highScore,
      manualBonusUsed: false,
      calcAidEnabled: true,
      history: [],
      debtCurve: [{ quarter: 0, debtToGdp: 65, rating: "AAA" }],
      lastEvents: [],
      lastQuarterRecord: null,
      victory: false,
      endReason: "",
      finalGrade: "B"
    };
  }
  function beginQuarter(state, quarter) {
    const scenario = getScenarioForQuarter(quarter);
    state.quarter = quarter;
    state.scenario = scenario;
    state.potentialGdp = scenario.potentialGdp;
    const prevGap = state.lastQuarterRecord ? state.lastQuarterRecord.endingGap : 0;
    const carryover = Math.round(prevGap * 0.25);
    const rawCombined = scenario.rawShock + carryover;
    const cushion = state.autoStabilizersActive ? -Math.round(rawCombined * AUTO_STABILIZER_RATE) : 0;
    const netShock = rawCombined + cushion;
    state.autoStabilizerCushion = cushion;
    state.startingGdp = scenario.potentialGdp + netShock;
    state.currentGdp = state.startingGdp;
    state.cascadeDisplayedGdp = state.startingGdp;
    state.deltaG = 0;
    state.deltaT = 0;
    state.phase = "planning";
    state.cascadeRounds = [];
    state.cascadeProgress = 0;
    state.cascadeActiveRound = -1;
    state.quarterlyInterest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
  }
  function startCascade(state) {
    if (state.phase !== "planning") return;
    state.cascadeRounds = computeCascadeRounds(
      state.deltaG,
      state.deltaT,
      state.scenario.mpc,
      state.startingGdp
    );
    state.cascadeProgress = 0;
    state.cascadeActiveRound = 0;
    state.cascadeDisplayedGdp = state.startingGdp;
    state.phase = "cascading";
  }
  function stepCascade(state, dt) {
    if (state.phase !== "cascading") {
      return { roundAdvanced: null, finished: false };
    }
    const prevRound = state.cascadeActiveRound;
    state.cascadeProgress = Math.min(1, state.cascadeProgress + dt / state.cascadeDuration);
    const totalRounds = state.cascadeRounds.length;
    const scaled = state.cascadeProgress * totalRounds;
    const activeIdx = Math.min(totalRounds - 1, Math.floor(scaled));
    const localT = Math.min(1, scaled - activeIdx);
    const eased = 1 - Math.pow(1 - localT, 3);
    const prevCum = activeIdx === 0 ? state.startingGdp : state.cascadeRounds[activeIdx - 1].cumulativeGdp;
    const currCum = state.cascadeRounds[activeIdx].cumulativeGdp;
    state.cascadeDisplayedGdp = prevCum + (currCum - prevCum) * eased;
    state.cascadeActiveRound = activeIdx;
    const roundAdvanced = activeIdx > prevRound ? activeIdx : null;
    if (state.cascadeProgress >= 1) {
      resolveQuarter(state);
      return { roundAdvanced, finished: true };
    }
    return { roundAdvanced, finished: false };
  }
  function resolveQuarter(state) {
    const mpc = state.scenario.mpc;
    const totalImpact = computeTotalGdpImpact(state.deltaG, state.deltaT, mpc);
    const endingGdp = Math.round((state.startingGdp + totalImpact) * 10) / 10;
    const startingGap = Math.round((state.startingGdp - state.potentialGdp) * 10) / 10;
    const endingGap = Math.round((endingGdp - state.potentialGdp) * 10) / 10;
    const absError = Math.abs(endingGap);
    const prevRating = state.creditRating;
    const interest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
    const deficit = state.deltaG - state.deltaT + interest;
    const nextDebt = Math.max(0, Math.round(state.nationalDebt + deficit));
    const nextDebtToGdp = Math.round(nextDebt / Math.max(400, endingGdp) * 1e3) / 10;
    const { rating: nextRating, bondYield: nextYield } = evaluateCreditRating(nextDebtToGdp);
    const events = [];
    let approvalDelta = 0;
    if (absError <= 5) {
      approvalDelta += 8;
      state.consecutiveRecession = 0;
      state.consecutiveInflation = 0;
      events.push({
        id: "precision",
        title: "Bullseye Equilibrium",
        detail: `Closed the output gap within $${absError.toFixed(1)}B of Potential GDP (+8% Approval).`,
        severity: "positive"
      });
    } else if (absError <= 15) {
      approvalDelta += 3;
      state.consecutiveRecession = 0;
      state.consecutiveInflation = 0;
    } else if (endingGap < -15) {
      state.consecutiveRecession += 1;
      state.consecutiveInflation = 0;
      const pen = Math.min(20, Math.round(8 + (absError - 15) * 0.25));
      approvalDelta -= pen;
      if (state.consecutiveRecession >= 2) {
        approvalDelta -= 8;
        events.push({
          id: "strikes",
          title: "National Labor Strikes",
          detail: `Prolonged recession (${state.consecutiveRecession} quarters) sparked nationwide walkouts (-${pen + 8}% Approval).`,
          severity: "danger"
        });
      } else {
        events.push({
          id: "unemployment",
          title: "Rising Unemployment",
          detail: `Economy stayed $${absError.toFixed(0)}B below potential, hurting jobs (-${pen}% Approval).`,
          severity: "warning"
        });
      }
    } else {
      state.consecutiveInflation += 1;
      state.consecutiveRecession = 0;
      const pen = Math.min(20, Math.round(8 + (absError - 15) * 0.25));
      approvalDelta -= pen;
      if (state.consecutiveInflation >= 2) {
        approvalDelta -= 8;
        events.push({
          id: "unrest",
          title: "Cost-of-Living Unrest",
          detail: `Back-to-back overheating eroded household wages (-${pen + 8}% Approval).`,
          severity: "danger"
        });
      } else {
        events.push({
          id: "inflation",
          title: "Price Overheating",
          detail: `Output ran $${absError.toFixed(0)}B above potential, accelerating inflation (-${pen}% Approval).`,
          severity: "warning"
        });
      }
    }
    if (ratingRank(nextRating) < ratingRank(prevRating)) {
      approvalDelta -= 10;
      events.push({
        id: "downgrade",
        title: `Credit Downgrade: ${prevRating} \u2192 ${nextRating}`,
        detail: `Debt hit ${nextDebtToGdp.toFixed(1)}% of GDP. Bond yields spiked to ${nextYield.toFixed(1)}%!`,
        severity: "danger"
      });
    } else if (ratingRank(nextRating) > ratingRank(prevRating)) {
      approvalDelta += 5;
      events.push({
        id: "upgrade",
        title: `Credit Upgrade: ${prevRating} \u2192 ${nextRating}`,
        detail: `Fiscal discipline lowered borrowing costs to ${nextYield.toFixed(1)}% (+5% Approval).`,
        severity: "positive"
      });
    }
    if (state.deltaG <= -35 || state.deltaT >= 35) {
      approvalDelta -= 6;
      if (nextRating === "BBB" || nextRating === "JUNK") {
        approvalDelta -= 4;
        events.push({
          id: "capital_flight",
          title: "Austerity Backlash & Capital Flight",
          detail: "Steep fiscal shock under weak credit spooked investors and voters (-10% Approval).",
          severity: "danger"
        });
      } else {
        events.push({
          id: "austerity",
          title: "Public Austerity Pushback",
          detail: "Abrupt budget cuts or steep tax hikes strained household confidence (-6% Approval).",
          severity: "warning"
        });
      }
    }
    if (state.deltaG >= 10 && state.deltaT >= 10 && Math.abs(state.deltaG - state.deltaT) <= 5 && absError <= 15) {
      events.push({
        id: "balanced_budget",
        title: "Balanced-Budget Multiplier Mastery",
        detail: "Expanded GDP with near-zero net deficit! (+120 Bonus Points)",
        severity: "positive"
      });
    }
    state.currentGdp = endingGdp;
    state.cascadeDisplayedGdp = endingGdp;
    state.nationalDebt = nextDebt;
    state.debtToGdp = nextDebtToGdp;
    state.creditRating = nextRating;
    state.bondYield = nextYield;
    state.quarterlyInterest = computeQuarterlyInterest(nextDebt, nextYield);
    state.approval = Math.max(0, Math.min(100, Math.round(state.approval + approvalDelta)));
    let grade = "D";
    let basePoints = 80;
    if (absError <= 4 && nextRating !== "JUNK") {
      grade = "S";
      basePoints = 400;
    } else if (absError <= 10) {
      grade = "A";
      basePoints = 310;
    } else if (absError <= 20) {
      grade = "B";
      basePoints = 220;
    } else if (absError <= 35) {
      grade = "C";
      basePoints = 140;
    }
    const creditBonus = ratingRank(nextRating) * 35;
    const manualBonus = !state.calcAidEnabled && absError <= 12 ? 100 : 0;
    const balancedBonus = state.deltaG >= 10 && state.deltaT >= 10 && Math.abs(state.deltaG - state.deltaT) <= 5 && absError <= 15 ? 120 : 0;
    const pointsEarned = basePoints + creditBonus + manualBonus + balancedBonus;
    state.score += pointsEarned;
    if (state.score > state.highScore) {
      state.highScore = state.score;
    }
    const record = {
      quarter: state.quarter,
      scenarioTitle: state.scenario.title,
      mpc,
      potentialGdp: state.potentialGdp,
      startingGdp: state.startingGdp,
      endingGdp,
      startingGap,
      endingGap,
      deltaG: state.deltaG,
      deltaT: state.deltaT,
      totalMultiplierImpact: Math.round(totalImpact * 10) / 10,
      quarterlyInterest: interest,
      deficit,
      debtAfter: nextDebt,
      debtToGdpAfter: nextDebtToGdp,
      creditRatingAfter: nextRating,
      approvalAfter: state.approval,
      grade,
      pointsEarned,
      events
    };
    state.history.push(record);
    state.debtCurve.push({
      quarter: state.quarter,
      debtToGdp: nextDebtToGdp,
      rating: nextRating
    });
    state.lastEvents = events;
    state.lastQuarterRecord = record;
    state.phase = "resolved";
    if (state.approval <= 0) {
      finalizeGame(state, false, "Vote of No Confidence: Citizen approval collapsed to 0%.");
    } else if (state.debtToGdp >= DEFAULT_DEBT_TO_GDP) {
      finalizeGame(
        state,
        false,
        `Sovereign Debt Default: Debt-to-GDP spiraled to ${state.debtToGdp.toFixed(1)}%.`
      );
    }
  }
  function advanceOrFinish(state) {
    if (state.screen !== "playing" || state.phase !== "resolved") return false;
    if (state.mode === "campaign" && state.quarter >= state.maxQuarters) {
      finalizeGame(
        state,
        true,
        `Completed your ${state.maxQuarters}-quarter parliamentary mandate with ${state.creditRating} credit and ${state.approval}% approval.`
      );
      return true;
    }
    beginQuarter(state, state.quarter + 1);
    return false;
  }
  function finalizeGame(state, victory, reason) {
    state.screen = "gameover";
    state.victory = victory;
    state.endReason = reason;
    if (!victory) {
      state.finalGrade = "F";
      return;
    }
    const avgError = state.history.length > 0 ? state.history.reduce((acc, r) => acc + Math.abs(r.endingGap), 0) / state.history.length : 99;
    if (avgError <= 6 && (state.creditRating === "AAA" || state.creditRating === "AA") && state.approval >= 75) {
      state.finalGrade = "S";
    } else if (avgError <= 12 && state.creditRating !== "JUNK" && state.approval >= 60) {
      state.finalGrade = "A";
    } else if (avgError <= 20 && state.approval >= 40) {
      state.finalGrade = "B";
    } else if (avgError <= 32) {
      state.finalGrade = "C";
    } else {
      state.finalGrade = "D";
    }
  }

  // src/renderer.ts
  function ratingColor(rating) {
    switch (rating) {
      case "AAA":
        return "#10b981";
      case "AA":
        return "#38bdf8";
      case "BBB":
        return "#f59e0b";
      case "JUNK":
        return "#ef4444";
    }
  }
  function formatSignedB(val) {
    const rounded = Math.round(val * 10) / 10;
    const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
    return `${sign}$${Math.abs(rounded).toFixed(Math.abs(rounded % 1) > 0.05 ? 1 : 0)}B`;
  }
  var DashboardRenderer = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 800;
    height = 600;
    dpr = 1;
    time = 0;
    beamAngle = 0;
    beamVelocity = 0;
    ripples = [];
    particles = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/bg_treasury.jpg";
      for (let i = 0; i < 28; i++) {
        this.particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.012,
          vy: -6e-3 - Math.random() * 0.01,
          r: 1 + Math.random() * 1.8,
          alpha: 0.12 + Math.random() * 0.25
        });
      }
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width || window.innerWidth));
      const h = Math.max(220, Math.floor(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
    }
    triggerRipple(color, maxRadius = 150) {
      this.ripples.push({
        radius: 14,
        maxRadius,
        alpha: 0.85,
        color
      });
    }
    update(dt, state) {
      this.time += dt;
      let targetAngle = 0;
      if (state.screen === "title") {
        targetAngle = Math.sin(this.time * 0.9) * 0.14;
      } else {
        const displayGdp = state.phase === "cascading" ? state.cascadeDisplayedGdp : state.currentGdp;
        const gap = displayGdp - state.potentialGdp;
        targetAngle = Math.max(-0.28, Math.min(0.28, gap / 90 * 0.26));
      }
      const stiffness = 36;
      const damping = 7.5;
      const accel = (targetAngle - this.beamAngle) * stiffness - this.beamVelocity * damping;
      this.beamVelocity += accel * dt;
      this.beamAngle += this.beamVelocity * dt;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5) + dt * 28;
        r.alpha -= dt * 0.95;
        if (r.alpha <= 0.01) {
          this.ripples.splice(i, 1);
        }
      }
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
      }
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const w = this.width;
      const h = this.height;
      this.drawBackdrop(ctx, w, h);
      const pad = w < 520 ? 10 : 16;
      const gapY = w < 520 ? 10 : 14;
      const upperH = Math.floor((h - pad * 2 - gapY) * 0.57);
      const lowerH = h - pad * 2 - gapY - upperH;
      this.drawFiscalScalePanel(ctx, pad, pad, w - pad * 2, upperH, state);
      this.drawDebtCurvePanel(ctx, pad, pad + upperH + gapY, w - pad * 2, lowerH, state);
      ctx.restore();
    }
    drawBackdrop(ctx, w, h) {
      ctx.fillStyle = "#091019";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage.width > 0) {
        const imgAspect = this.bgImage.width / this.bgImage.height;
        const canvasAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (canvasAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) * 0.5;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.045)";
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
      for (const p of this.particles) {
        ctx.fillStyle = `rgba(52, 211, 153, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawPanelFrame(ctx, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = "rgba(13, 22, 34, 0.84)";
      ctx.strokeStyle = "rgba(52, 211, 153, 0.22)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawFiscalScalePanel(ctx, x, y, w, h, state) {
      this.drawPanelFrame(ctx, x, y, w, h);
      const compact = w < 520 || h < 230;
      const displayGdp = state.phase === "cascading" ? state.cascadeDisplayedGdp : state.currentGdp;
      const gap = displayGdp - state.potentialGdp;
      const absGap = Math.abs(gap);
      const statusColor = absGap <= 5 ? "#10b981" : gap < 0 ? "#38bdf8" : "#f59e0b";
      const gapLabel = absGap <= 5 ? "EQUILIBRIUM" : gap < 0 ? `RECESSION GAP ${formatSignedB(gap)}` : `INFLATION GAP ${formatSignedB(gap)}`;
      ctx.save();
      ctx.font = `700 ${compact ? 11 : 13}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("FISCAL-STIMULUS EQUILIBRIUM SCALE", x + 14, y + 19);
      ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
      const pillW = Math.min(w * 0.54, ctx.measureText(gapLabel).width + 20);
      const pillX = x + w - pillW - 12;
      const pillY = y + 8;
      ctx.fillStyle = `${statusColor}22`;
      ctx.strokeStyle = `${statusColor}88`;
      ctx.lineWidth = 1;
      this.roundRect(ctx, pillX, pillY, pillW, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = statusColor;
      ctx.textAlign = "center";
      ctx.fillText(gapLabel, pillX + pillW / 2, pillY + 11.5);
      ctx.restore();
      const showCascade = (state.phase === "cascading" || state.phase === "resolved") && state.cascadeRounds.length > 0;
      const cx = showCascade && w > 540 ? x + w * 0.34 : x + w * 0.5;
      const meterReserve = compact ? 38 : 52;
      const pivotY = y + 34 + (h - 34 - meterReserve) * (compact ? 0.34 : 0.44);
      const beamHalf = Math.min(compact ? 78 : 120, showCascade && w > 540 ? w * 0.27 : w * 0.36);
      ctx.save();
      for (const r of this.ripples) {
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, pivotY, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      const glow = ctx.createRadialGradient(cx, pivotY, 4, cx, pivotY, beamHalf * 0.95);
      glow.addColorStop(0, `${statusColor}33`);
      glow.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, pivotY, beamHalf * 0.95, 0, Math.PI * 2);
      ctx.fill();
      const baseY = y + h - meterReserve - 10;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, pivotY);
      ctx.lineTo(cx, baseY);
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 34, baseY - 6, 68, 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - beamHalf - 16, pivotY);
      ctx.lineTo(cx + beamHalf + 16, pivotY);
      ctx.stroke();
      ctx.setLineDash([]);
      const cosA = Math.cos(this.beamAngle);
      const sinA = Math.sin(this.beamAngle);
      const lx = cx - beamHalf * cosA;
      const ly = pivotY - beamHalf * sinA;
      const rx = cx + beamHalf * cosA;
      const ry = pivotY + beamHalf * sinA;
      ctx.strokeStyle = statusColor;
      ctx.lineWidth = 4;
      ctx.shadowColor = statusColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const panDrop = compact ? 30 : 38;
      const panW = compact ? 58 : 76;
      this.drawScalePan(
        ctx,
        lx,
        ly,
        panDrop,
        panW,
        "CURRENT GDP",
        `$${Math.round(displayGdp)}B`,
        statusColor,
        compact
      );
      this.drawScalePan(
        ctx,
        rx,
        ry,
        panDrop,
        panW,
        "POTENTIAL",
        `$${Math.round(state.potentialGdp)}B`,
        "#fbbf24",
        compact
      );
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = statusColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, pivotY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = statusColor;
      ctx.beginPath();
      ctx.arc(cx, pivotY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (showCascade && w > 540) {
        this.drawCascadeWaterfall(
          ctx,
          x + w * 0.62,
          y + 42,
          w * 0.35,
          h - 42 - meterReserve - 6,
          state
        );
      }
      this.drawGapGauge(
        ctx,
        x + 16,
        y + h - meterReserve + 6,
        w - 32,
        meterReserve - 14,
        state,
        displayGdp,
        compact
      );
    }
    drawScalePan(ctx, anchorX, anchorY, drop, panW, label, value, accent, compact) {
      const panY = anchorY + drop;
      ctx.save();
      ctx.strokeStyle = "rgba(203, 213, 225, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX - panW * 0.38, panY);
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX + panW * 0.38, panY);
      ctx.stroke();
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, anchorX - panW / 2, panY, panW, compact ? 32 : 38, 7);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${compact ? 9 : 10}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(label, anchorX, panY + (compact ? 10 : 12));
      ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(value, anchorX, panY + (compact ? 23 : 27));
      ctx.restore();
    }
    drawCascadeWaterfall(ctx, x, y, w, h, state) {
      ctx.save();
      ctx.fillStyle = "rgba(9, 16, 26, 0.72)";
      ctx.strokeStyle = "rgba(52, 211, 153, 0.25)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#34d399";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`MULTIPLIER CASCADE (MPC ${state.scenario.mpc.toFixed(2)})`, x + 10, y + 8);
      const rounds = state.cascadeRounds;
      const maxAbs = Math.max(
        12,
        ...rounds.map((r) => Math.abs(r.totalDelta))
      );
      const rowAreaY = y + 28;
      const rowH = Math.max(18, Math.floor((h - 36) / rounds.length));
      const barStartX = x + 76;
      const barMaxW = Math.max(40, w - 142);
      rounds.forEach((r, idx) => {
        const ry = rowAreaY + idx * rowH;
        const isReached = state.phase === "resolved" || idx <= state.cascadeActiveRound;
        const isActive = state.phase === "cascading" && idx === state.cascadeActiveRound;
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = isReached ? "#e2e8f0" : "#475569";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(r.label, x + 10, ry + rowH * 0.5);
        const barY = ry + rowH * 0.24;
        const barH = Math.max(8, rowH * 0.52);
        ctx.fillStyle = "rgba(30, 41, 59, 0.75)";
        this.roundRect(ctx, barStartX, barY, barMaxW, barH, 3);
        ctx.fill();
        if (isReached) {
          const ratio = Math.min(1, Math.abs(r.totalDelta) / maxAbs);
          const fillW = Math.max(3, ratio * barMaxW);
          const col = r.totalDelta >= 0 ? "#10b981" : "#f59e0b";
          ctx.fillStyle = isActive ? "#34d399" : col;
          if (isActive) {
            ctx.shadowColor = col;
            ctx.shadowBlur = 10;
          }
          this.roundRect(ctx, barStartX, barY, fillW, barH, 3);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = isReached ? r.totalDelta >= 0 ? "#34d399" : "#fbbf24" : "#475569";
        ctx.textAlign = "right";
        ctx.fillText(
          isReached ? formatSignedB(r.totalDelta) : "--",
          x + w - 10,
          ry + rowH * 0.5
        );
      });
      ctx.restore();
    }
    drawGapGauge(ctx, x, y, w, h, state, displayGdp, compact) {
      const trackY = y + h * 0.45;
      const trackH = 10;
      const maxRange = 120;
      const toX = (gapVal) => {
        const clamped = Math.max(-maxRange, Math.min(maxRange, gapVal));
        return x + (clamped + maxRange) / (maxRange * 2) * w;
      };
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, trackY - trackH / 2, w, trackH, 5);
      ctx.fill();
      ctx.stroke();
      const eqLeft = toX(-5);
      const eqRight = toX(5);
      ctx.fillStyle = "rgba(16, 185, 129, 0.35)";
      ctx.fillRect(eqLeft, trackY - trackH / 2, eqRight - eqLeft, trackH);
      const zeroX = toX(0);
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(zeroX, trackY - 9);
      ctx.lineTo(zeroX, trackY + 9);
      ctx.stroke();
      if (state.screen === "playing" && state.phase === "planning" && state.calcAidEnabled) {
        const impact = computeTotalGdpImpact(state.deltaG, state.deltaT, state.scenario.mpc);
        const projGap = state.startingGdp + impact - state.potentialGdp;
        const projX = toX(projGap);
        const currX = toX(state.startingGdp - state.potentialGdp);
        ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(currX, trackY);
        ctx.lineTo(projX, trackY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.moveTo(projX, trackY - 12);
        ctx.lineTo(projX - 5, trackY - 19);
        ctx.lineTo(projX + 5, trackY - 19);
        ctx.closePath();
        ctx.fill();
      }
      const curGap = displayGdp - state.potentialGdp;
      const markerX = toX(curGap);
      const markerColor = Math.abs(curGap) <= 5 ? "#10b981" : curGap < 0 ? "#38bdf8" : "#f59e0b";
      ctx.fillStyle = markerColor;
      ctx.shadowColor = markerColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(markerX, trackY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      ctx.fillStyle = "#64748b";
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText("-$120B RECESSION", x, trackY + 9);
      ctx.textAlign = "center";
      ctx.fillStyle = "#10b981";
      ctx.fillText("0B POTENTIAL", zeroX, trackY + 9);
      ctx.textAlign = "right";
      ctx.fillStyle = "#64748b";
      ctx.fillText("+$120B INFLATION", x + w, trackY + 9);
      ctx.restore();
    }
    drawDebtCurvePanel(ctx, x, y, w, h, state) {
      this.drawPanelFrame(ctx, x, y, w, h);
      const compact = w < 520 || h < 180;
      ctx.save();
      ctx.font = `700 ${compact ? 10.5 : 13}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        compact ? "DEBT-TO-GDP CURVE" : "NATIONAL DEBT-TO-GDP CURVE & CREDIT TIERS",
        x + 14,
        y + 18
      );
      const debtSummary = compact ? `$${Math.round(state.nationalDebt)}B \xB7 ${state.bondYield.toFixed(1)}% \xB7 $${state.quarterlyInterest}B/Q` : `DEBT $${Math.round(state.nationalDebt)}B  |  YIELD ${state.bondYield.toFixed(1)}%  |  INT $${state.quarterlyInterest}B/Q`;
      ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.fillStyle = ratingColor(state.creditRating);
      ctx.textAlign = "right";
      ctx.fillText(debtSummary, x + w - 14, y + 18);
      ctx.restore();
      const plotX = x + 46;
      const plotY = y + 34;
      const plotW = w - 62;
      const plotH = h - 58;
      if (plotW < 60 || plotH < 40) return;
      const minY = 40;
      const maxY = 155;
      const toPlotY = (pct) => {
        const clamped = Math.max(minY, Math.min(maxY, pct));
        return plotY + plotH - (clamped - minY) / (maxY - minY) * plotH;
      };
      ctx.save();
      const bands = [
        { lo: 40, hi: 80, fill: "rgba(16, 185, 129, 0.08)", label: "AAA", color: "#10b981" },
        { lo: 80, hi: 100, fill: "rgba(56, 189, 248, 0.08)", label: "AA", color: "#38bdf8" },
        { lo: 100, hi: 120, fill: "rgba(245, 158, 11, 0.10)", label: "BBB", color: "#f59e0b" },
        { lo: 120, hi: 155, fill: "rgba(239, 68, 68, 0.12)", label: "JUNK", color: "#ef4444" }
      ];
      for (const b of bands) {
        const yTop = toPlotY(b.hi);
        const yBot = toPlotY(b.lo);
        ctx.fillStyle = b.fill;
        ctx.fillRect(plotX, yTop, plotW, yBot - yTop);
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillStyle = `${b.color}cc`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, plotX + plotW - 6, (yTop + yBot) * 0.5);
      }
      const ticks = [60, 80, 100, 120, DEFAULT_DEBT_TO_GDP];
      for (const t of ticks) {
        const ty = toPlotY(t);
        ctx.strokeStyle = t === DEFAULT_DEBT_TO_GDP ? "rgba(239, 68, 68, 0.7)" : "rgba(148, 163, 184, 0.2)";
        ctx.lineWidth = t === DEFAULT_DEBT_TO_GDP ? 1.4 : 1;
        if (t === DEFAULT_DEBT_TO_GDP) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(plotX, ty);
        ctx.lineTo(plotX + plotW, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillStyle = t === DEFAULT_DEBT_TO_GDP ? "#f87171" : "#64748b";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${t}%`, plotX - 6, ty);
      }
      const maxQ = Math.max(
        state.mode === "campaign" ? state.maxQuarters : 8,
        state.quarter + 1
      );
      const toPlotX = (q) => plotX + q / maxQ * plotW;
      const pts = state.debtCurve;
      if (pts.length > 0) {
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "rgba(52, 211, 153, 0.45)";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const px = toPlotX(pt.quarter);
          const py = toPlotY(pt.debtToGdp);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.shadowBlur = 0;
        if (state.screen === "playing" && state.phase === "planning") {
          const last = pts[pts.length - 1];
          const impact = computeTotalGdpImpact(state.deltaG, state.deltaT, state.scenario.mpc);
          const projGdp = Math.max(400, state.startingGdp + impact);
          const interest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
          const projDebt = Math.max(0, state.nationalDebt + state.deltaG - state.deltaT + interest);
          const projPct = projDebt / projGdp * 100;
          const projRating = evaluateCreditRating(projPct).rating;
          const pCol = ratingColor(projRating);
          const lx = toPlotX(last.quarter);
          const ly = toPlotY(last.debtToGdp);
          const nx = toPlotX(state.quarter);
          const ny = toPlotY(projPct);
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#0f172a";
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '700 10px "Space Mono", monospace';
          ctx.fillStyle = pCol;
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(`\u2192 ${projPct.toFixed(1)}%`, Math.min(plotX + plotW - 56, nx + 7), ny - 2);
        }
        pts.forEach((pt, idx) => {
          const px = toPlotX(pt.quarter);
          const py = toPlotY(pt.debtToGdp);
          const col = ratingColor(pt.rating);
          const isLast = idx === pts.length - 1;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, isLast ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();
          if (isLast) {
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        });
      }
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let q = 0; q <= maxQ; q++) {
        if (maxQ > 10 && q % 2 !== 0 && q !== maxQ) continue;
        ctx.fillText(q === 0 ? "START" : `Q${q}`, toPlotX(q), plotY + plotH + 6);
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  };

  // src/main.ts
  var STATS_KEY = "multiplier_mandate_stats_v1";
  var DEFAULT_STATS = {
    schemaVersion: 1,
    highScore: 0,
    bestCampaignGrade: "-",
    termsCompleted: 0
  };
  function fmtSigned(val) {
    const rounded = Math.round(val * 10) / 10;
    const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
    const abs = Math.abs(rounded);
    return `${sign}$${abs % 1 === 0 ? abs.toFixed(0) : abs.toFixed(1)}B`;
  }
  function gradeRank(g) {
    const order = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0, "-": -1 };
    return order[g] ?? -1;
  }
  var MultiplierMandateApp = class {
    state;
    stats = { ...DEFAULT_STATS };
    renderer;
    audio;
    paused = false;
    rafId = 0;
    lastTs = 0;
    lastGamepadStep = 0;
    selectedMode = "campaign";
    // DOM References
    el = {
      canvas: document.getElementById("dashboard-canvas"),
      // Top bar
      quarterVal: document.getElementById("hud-quarter"),
      scoreVal: document.getElementById("hud-score"),
      creditBadge: document.getElementById("hud-credit"),
      debtVal: document.getElementById("hud-debt"),
      approvalVal: document.getElementById("hud-approval"),
      approvalFill: document.getElementById("hud-approval-fill"),
      btnGuide: document.getElementById("btn-guide"),
      btnMute: document.getElementById("btn-mute"),
      // Scenario card
      scenarioTag: document.getElementById("scenario-tag"),
      scenarioTitle: document.getElementById("scenario-title"),
      scenarioHeadline: document.getElementById("scenario-headline"),
      mpcBadge: document.getElementById("mpc-badge"),
      stabilizerPill: document.getElementById("stabilizer-pill"),
      formulaKg: document.getElementById("formula-kg"),
      formulaKt: document.getElementById("formula-kt"),
      // Levers
      leversSection: document.getElementById("levers-section"),
      spendingSlider: document.getElementById("slider-spending"),
      taxSlider: document.getElementById("slider-tax"),
      spendingVal: document.getElementById("val-spending"),
      taxVal: document.getElementById("val-tax"),
      // Forecast & Actions
      btnCalcAid: document.getElementById("btn-calc-aid"),
      forecastImpact: document.getElementById("forecast-impact"),
      forecastDeficit: document.getElementById("forecast-deficit"),
      forecastNewGdp: document.getElementById("forecast-new-gdp"),
      btnResetLevers: document.getElementById("btn-reset-levers"),
      btnPrimary: document.getElementById("btn-primary-action"),
      // Result / Event feed
      eventFeed: document.getElementById("event-feed"),
      tipBanner: document.getElementById("q1-tip"),
      // Title overlay
      titleOverlay: document.getElementById("title-overlay"),
      titleHighScore: document.getElementById("title-highscore"),
      btnModeCampaign: document.getElementById("btn-mode-campaign"),
      btnModeEndless: document.getElementById("btn-mode-endless"),
      btnStart: document.getElementById("btn-start-game"),
      // Guide modal
      guideModal: document.getElementById("guide-modal"),
      btnCloseGuide: document.getElementById("btn-close-guide"),
      // Game Over modal
      gameoverOverlay: document.getElementById("gameover-overlay"),
      goBadge: document.getElementById("go-badge"),
      goTitle: document.getElementById("go-title"),
      goReason: document.getElementById("go-reason"),
      goGrade: document.getElementById("go-grade"),
      goScore: document.getElementById("go-score"),
      goCredit: document.getElementById("go-credit"),
      goApproval: document.getElementById("go-approval"),
      btnPlayAgain: document.getElementById("btn-play-again"),
      btnBackTitle: document.getElementById("btn-back-title")
    };
    constructor() {
      this.audio = new FiscalAudio();
      this.renderer = new DashboardRenderer(this.el.canvas);
      this.state = createInitialState("campaign", 0);
      this.bindEvents();
      this.registerWindowHandle();
      void this.hydrateStats();
      this.syncUI();
      this.startLoop();
    }
    async hydrateStats() {
      const raw = await loadState(STATS_KEY, DEFAULT_STATS);
      this.stats = {
        schemaVersion: 1,
        highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
        bestCampaignGrade: typeof raw?.bestCampaignGrade === "string" ? raw.bestCampaignGrade : "-",
        termsCompleted: Number.isFinite(raw?.termsCompleted) ? Number(raw.termsCompleted) : 0
      };
      this.state.highScore = Math.max(this.state.highScore, this.stats.highScore);
      this.syncUI();
      registerAutoSave(() => ({ [STATS_KEY]: this.stats }), {
        intervalMs: 15e3,
        key: STATS_KEY
      });
    }
    async persistStats() {
      if (this.state.score > this.stats.highScore) {
        this.stats.highScore = this.state.score;
      }
      if (this.state.screen === "gameover" && this.state.victory && this.state.mode === "campaign") {
        this.stats.termsCompleted += 1;
        if (gradeRank(this.state.finalGrade) > gradeRank(this.stats.bestCampaignGrade)) {
          this.stats.bestCampaignGrade = this.state.finalGrade;
        }
      }
      await saveState(STATS_KEY, this.stats);
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      const unlockOnce = () => {
        void this.audio.unlockAndStartBgm();
        this.updateMuteButton();
      };
      window.addEventListener("pointerdown", unlockOnce, { once: true });
      window.addEventListener("keydown", unlockOnce, { once: true });
      this.el.btnModeCampaign.addEventListener("click", () => {
        this.selectedMode = "campaign";
        this.audio.playTick(10);
        this.syncUI();
      });
      this.el.btnModeEndless.addEventListener("click", () => {
        this.selectedMode = "endless";
        this.audio.playTick(15);
        this.syncUI();
      });
      this.el.btnStart.addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.startGame(this.selectedMode);
      });
      this.el.spendingSlider.addEventListener("input", () => {
        this.setLevers(Number(this.el.spendingSlider.value), this.state.deltaT, true);
      });
      this.el.taxSlider.addEventListener("input", () => {
        this.setLevers(this.state.deltaG, Number(this.el.taxSlider.value), true);
      });
      document.querySelectorAll("[data-step-g]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.stepG || 0);
          this.setLevers(this.state.deltaG + delta, this.state.deltaT, true);
        });
      });
      document.querySelectorAll("[data-step-t]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.stepT || 0);
          this.setLevers(this.state.deltaG, this.state.deltaT + delta, true);
        });
      });
      this.el.btnCalcAid.addEventListener("click", () => {
        this.state.calcAidEnabled = !this.state.calcAidEnabled;
        this.audio.playTick(this.state.calcAidEnabled ? 12 : -8);
        this.syncUI();
      });
      this.el.btnResetLevers.addEventListener("click", () => {
        if (this.state.phase !== "planning") return;
        this.setLevers(0, 0, true);
      });
      this.el.btnPrimary.addEventListener("click", () => {
        if (this.state.screen !== "playing") return;
        if (this.state.phase === "planning") {
          this.enactBudget();
        } else if (this.state.phase === "resolved") {
          this.nextQuarter();
        }
      });
      this.el.btnGuide.addEventListener("click", () => {
        this.el.guideModal.classList.toggle("hidden");
        this.audio.playTick(6);
      });
      this.el.btnCloseGuide.addEventListener("click", () => {
        this.el.guideModal.classList.add("hidden");
        this.audio.playTick(-6);
      });
      this.el.guideModal.addEventListener("click", (e) => {
        if (e.target === this.el.guideModal) {
          this.el.guideModal.classList.add("hidden");
        }
      });
      this.el.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.el.btnPlayAgain.addEventListener("click", () => {
        this.startGame(this.state.mode);
      });
      this.el.btnBackTitle.addEventListener("click", () => {
        this.state.screen = "title";
        this.syncUI();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !this.el.guideModal.classList.contains("hidden")) {
          this.el.guideModal.classList.add("hidden");
          return;
        }
        if (e.key.toLowerCase() === "m") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (e.key.toLowerCase() === "h") {
          this.el.guideModal.classList.toggle("hidden");
          return;
        }
        if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          void this.audio.unlockAndStartBgm();
          this.startGame(this.selectedMode);
          return;
        }
        if (this.state.screen !== "playing") return;
        if (e.key.toLowerCase() === "f") {
          this.state.calcAidEnabled = !this.state.calcAidEnabled;
          this.syncUI();
          return;
        }
        if (this.state.phase === "planning") {
          const step = e.shiftKey ? 5 : 1;
          if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
            e.preventDefault();
            this.setLevers(this.state.deltaG + step, this.state.deltaT, true);
          } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
            e.preventDefault();
            this.setLevers(this.state.deltaG - step, this.state.deltaT, true);
          } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
            e.preventDefault();
            this.setLevers(this.state.deltaG, this.state.deltaT + step, true);
          } else if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") {
            e.preventDefault();
            this.setLevers(this.state.deltaG, this.state.deltaT - step, true);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.enactBudget();
          }
        } else if (this.state.phase === "resolved" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.nextQuarter();
        }
      });
    }
    startGame(mode) {
      this.selectedMode = mode;
      this.state = createInitialState(mode, Math.max(this.stats.highScore, this.state.highScore));
      this.state.screen = "playing";
      this.audio.playEnactGavel();
      this.renderer.triggerRipple("#10b981", 140);
      this.el.guideModal.classList.add("hidden");
      this.syncUI();
    }
    setLevers(deltaG, deltaT, withSound = false) {
      if (this.state.screen !== "playing" || this.state.phase !== "planning") return;
      const clampedG = Math.max(LEVER_MIN, Math.min(LEVER_MAX, Math.round(deltaG)));
      const clampedT = Math.max(LEVER_MIN, Math.min(LEVER_MAX, Math.round(deltaT)));
      if (clampedG === this.state.deltaG && clampedT === this.state.deltaT) return;
      this.state.deltaG = clampedG;
      this.state.deltaT = clampedT;
      if (withSound) {
        this.audio.playTick(clampedG - clampedT);
      }
      this.syncUI();
    }
    enactBudget() {
      if (this.state.screen !== "playing" || this.state.phase !== "planning") return;
      startCascade(this.state);
      this.audio.playEnactGavel();
      const total = computeTotalGdpImpact(this.state.deltaG, this.state.deltaT, this.state.scenario.mpc);
      this.renderer.triggerRipple(total >= 0 ? "#10b981" : "#f59e0b", 165);
      this.syncUI();
    }
    nextQuarter() {
      if (this.state.screen !== "playing" || this.state.phase !== "resolved") return;
      const finishedTerm = advanceOrFinish(this.state);
      if (finishedTerm) {
        this.audio.playQuarterResult(this.state.victory ? "positive" : "danger");
        void this.persistStats();
      } else {
        this.audio.playTick(14);
        this.renderer.triggerRipple("#38bdf8", 130);
      }
      this.syncUI();
    }
    pollGamepad(nowMs) {
      if (this.state.screen !== "playing" || nowMs - this.lastGamepadStep < 140) return;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (!pad) return;
      const axX = pad.axes[0] || 0;
      const axY = pad.axes[1] || 0;
      if (this.state.phase === "planning") {
        if (axX > 0.45 || pad.buttons[15]?.pressed) {
          this.lastGamepadStep = nowMs;
          this.setLevers(this.state.deltaG + 1, this.state.deltaT, true);
        } else if (axX < -0.45 || pad.buttons[14]?.pressed) {
          this.lastGamepadStep = nowMs;
          this.setLevers(this.state.deltaG - 1, this.state.deltaT, true);
        } else if (axY < -0.45 || pad.buttons[12]?.pressed) {
          this.lastGamepadStep = nowMs;
          this.setLevers(this.state.deltaG, this.state.deltaT + 1, true);
        } else if (axY > 0.45 || pad.buttons[13]?.pressed) {
          this.lastGamepadStep = nowMs;
          this.setLevers(this.state.deltaG, this.state.deltaT - 1, true);
        } else if (pad.buttons[0]?.pressed) {
          this.lastGamepadStep = nowMs + 220;
          this.enactBudget();
        }
      } else if (this.state.phase === "resolved" && pad.buttons[0]?.pressed) {
        this.lastGamepadStep = nowMs + 220;
        this.nextQuarter();
      }
    }
    stepSimulation(dt) {
      if (this.state.screen === "playing" && this.state.phase === "cascading") {
        const { roundAdvanced, finished } = stepCascade(this.state, dt);
        if (roundAdvanced !== null) {
          const r = this.state.cascadeRounds[roundAdvanced];
          const isExp = (r?.totalDelta ?? 0) >= 0;
          this.audio.playCascadePulse(roundAdvanced, isExp);
          this.renderer.triggerRipple(isExp ? "#34d399" : "#fbbf24", 110 + roundAdvanced * 16);
        }
        if (finished) {
          const hasDanger = this.state.lastEvents.some((ev) => ev.severity === "danger");
          const hasWarn = this.state.lastEvents.some((ev) => ev.severity === "warning");
          this.audio.playQuarterResult(hasDanger ? "danger" : hasWarn ? "warning" : "positive");
          void this.persistStats();
          this.syncUI();
        }
      }
      this.renderer.update(dt, this.state);
    }
    startLoop() {
      const tick = (ts) => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
        this.lastTs = ts;
        if (!this.paused) {
          this.pollGamepad(ts);
          this.stepSimulation(dt);
        }
        this.renderer.render(this.state);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.el.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.el.btnMute.classList.toggle("is-muted", muted);
    }
    syncUI() {
      const s = this.state;
      const appShell = document.getElementById("app-shell");
      const wasTitle = appShell?.classList.contains("is-title") ?? false;
      const isTitle = s.screen === "title";
      appShell?.classList.toggle("is-title", isTitle);
      if (wasTitle !== isTitle) {
        requestAnimationFrame(() => this.renderer.resize());
      }
      this.el.titleOverlay.classList.toggle("hidden", !isTitle);
      this.el.gameoverOverlay.classList.toggle("hidden", s.screen !== "gameover");
      this.el.btnModeCampaign.classList.toggle("active", this.selectedMode === "campaign");
      this.el.btnModeEndless.classList.toggle("active", this.selectedMode === "endless");
      this.el.titleHighScore.textContent = this.stats.highScore > 0 ? `HIGH SCORE: ${this.stats.highScore.toLocaleString()}  |  BEST GRADE: ${this.stats.bestCampaignGrade}` : "8-QUARTER PARLIAMENTARY FISCAL SIMULATION";
      this.el.quarterVal.textContent = s.mode === "campaign" ? `Q${s.quarter} / ${s.maxQuarters}` : `Q${s.quarter} \u221E`;
      this.el.scoreVal.textContent = s.score.toLocaleString();
      this.el.creditBadge.textContent = s.creditRating;
      this.el.creditBadge.className = `credit-pill rating-${s.creditRating.toLowerCase()}`;
      this.el.debtVal.textContent = `${s.debtToGdp.toFixed(1)}%`;
      this.el.approvalVal.textContent = `${s.approval}%`;
      this.el.approvalFill.style.width = `${s.approval}%`;
      this.el.approvalFill.style.background = s.approval >= 60 ? "#10b981" : s.approval >= 30 ? "#f59e0b" : "#ef4444";
      this.el.scenarioTag.textContent = s.scenario.tag;
      this.el.scenarioTag.className = `scenario-tag tag-${s.scenario.tag.toLowerCase()}`;
      this.el.scenarioTitle.textContent = s.scenario.title;
      this.el.scenarioHeadline.textContent = s.scenario.headline;
      this.el.mpcBadge.textContent = `MPC ${s.scenario.mpc.toFixed(2)}`;
      this.el.stabilizerPill.textContent = `Auto-Stabilizers: ${fmtSigned(s.autoStabilizerCushion)} cushion`;
      const kg = spendingMultiplier(s.scenario.mpc);
      const kt = taxMultiplier(s.scenario.mpc);
      this.el.formulaKg.textContent = `kG +${kg.toFixed(1)}\xD7 \xB7 1/(1\u2212MPC)`;
      this.el.formulaKt.textContent = `kT ${kt.toFixed(1)}\xD7 \xB7 \u2212MPC/(1\u2212MPC)`;
      const leversDisabled = s.phase !== "planning";
      this.el.leversSection.classList.toggle("hidden", s.phase === "resolved");
      this.el.spendingSlider.value = String(s.deltaG);
      this.el.taxSlider.value = String(s.deltaT);
      this.el.spendingSlider.disabled = leversDisabled;
      this.el.taxSlider.disabled = leversDisabled;
      document.querySelectorAll("[data-step-g],[data-step-t]").forEach((b) => {
        b.disabled = leversDisabled;
      });
      this.el.btnResetLevers.disabled = leversDisabled || s.deltaG === 0 && s.deltaT === 0;
      this.el.spendingVal.textContent = fmtSigned(s.deltaG);
      this.el.spendingVal.className = `lever-value ${s.deltaG > 0 ? "pos" : s.deltaG < 0 ? "neg" : ""}`;
      this.el.taxVal.textContent = fmtSigned(s.deltaT);
      this.el.taxVal.className = `lever-value ${s.deltaT < 0 ? "pos" : s.deltaT > 0 ? "neg" : ""}`;
      this.el.btnCalcAid.textContent = s.calcAidEnabled ? "CALC AID: ON" : "CALC AID: OFF (+100)";
      this.el.btnCalcAid.classList.toggle("aid-off", !s.calcAidEnabled);
      const impact = computeTotalGdpImpact(s.deltaG, s.deltaT, s.scenario.mpc);
      const interest = computeQuarterlyInterest(s.nationalDebt, s.bondYield);
      const deficit = s.deltaG - s.deltaT + interest;
      const projectedGdp = s.startingGdp + impact;
      const projectedGap = projectedGdp - s.potentialGdp;
      if (s.calcAidEnabled || s.phase !== "planning") {
        this.el.forecastImpact.textContent = fmtSigned(impact);
        this.el.forecastImpact.className = `metric-val ${impact >= 0 ? "emerald" : "amber"}`;
        this.el.forecastNewGdp.textContent = `$${Math.round(projectedGdp)}B (${fmtSigned(projectedGap)})`;
        this.el.forecastNewGdp.className = `metric-val ${Math.abs(projectedGap) <= 5 ? "emerald" : ""}`;
      } else {
        this.el.forecastImpact.textContent = "MANUAL MODE";
        this.el.forecastImpact.className = "metric-val muted";
        this.el.forecastNewGdp.textContent = "COMPUTE \u0394G\xB7kG + \u0394T\xB7kT";
        this.el.forecastNewGdp.className = "metric-val muted";
      }
      this.el.forecastDeficit.textContent = deficit > 0 ? `+$${deficit}B Deficit` : deficit < 0 ? `-$${Math.abs(deficit)}B Surplus` : "Balanced ($0B)";
      this.el.forecastDeficit.className = `metric-val ${deficit > 35 ? "crimson" : deficit <= 0 ? "emerald" : "amber"}`;
      if (s.phase === "planning") {
        this.el.btnPrimary.disabled = false;
        this.el.btnPrimary.textContent = "ENACT BUDGET";
        this.el.btnPrimary.className = "btn-primary";
      } else if (s.phase === "cascading") {
        this.el.btnPrimary.disabled = true;
        this.el.btnPrimary.textContent = "MULTIPLIER CASCADING...";
        this.el.btnPrimary.className = "btn-primary is-busy";
      } else {
        this.el.btnPrimary.disabled = false;
        this.el.btnPrimary.textContent = s.mode === "campaign" && s.quarter >= s.maxQuarters ? "VIEW FINAL MANDATE" : `NEXT QUARTER (Q${s.quarter + 1})`;
        this.el.btnPrimary.className = "btn-primary is-next";
      }
      this.el.tipBanner.classList.toggle("hidden", s.quarter !== 1 || s.phase !== "planning");
      if (s.phase === "resolved" && s.lastQuarterRecord) {
        const rec = s.lastQuarterRecord;
        const itemsHtml = [
          `<div class="event-item sev-neutral">
          <strong>Q${rec.quarter} Grade ${rec.grade} (+${rec.pointsEarned} pts)</strong>
          <span>Final GDP $${Math.round(rec.endingGdp)}B (Gap ${fmtSigned(rec.endingGap)}) \xB7 Debt ${rec.debtToGdpAfter.toFixed(1)}%</span>
        </div>`,
          ...rec.events.map(
            (ev) => `<div class="event-item sev-${ev.severity}">
            <strong>${ev.title}</strong>
            <span>${ev.detail}</span>
          </div>`
          )
        ].join("");
        this.el.eventFeed.innerHTML = itemsHtml;
        this.el.eventFeed.classList.remove("hidden");
      } else {
        this.el.eventFeed.classList.add("hidden");
      }
      if (s.screen === "gameover") {
        this.el.goBadge.textContent = s.victory ? "MANDATE COMPLETE" : "TERM TERMINATED";
        this.el.goBadge.className = `go-badge ${s.victory ? "win" : "loss"}`;
        this.el.goTitle.textContent = s.victory ? "Parliamentary Mandate Secured" : "Fiscal Crisis";
        this.el.goReason.textContent = s.endReason;
        this.el.goGrade.textContent = s.finalGrade;
        this.el.goScore.textContent = s.score.toLocaleString();
        this.el.goCredit.textContent = s.creditRating;
        this.el.goApproval.textContent = `${s.approval}%`;
      }
      this.updateMuteButton();
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          const s = self.state;
          const outputGap = Math.round((s.currentGdp - s.potentialGdp) * 10) / 10;
          return {
            screen: s.screen,
            mode: s.mode,
            phase: s.phase,
            quarter: s.quarter,
            score: s.score,
            lives: s.approval,
            approval: s.approval,
            debtToGdp: s.debtToGdp,
            creditRating: s.creditRating,
            currentGdp: s.currentGdp,
            potentialGdp: s.potentialGdp,
            outputGap,
            mpc: s.scenario.mpc,
            deltaG: s.deltaG,
            deltaT: s.deltaT,
            victory: s.victory,
            player: {
              x: s.deltaG,
              y: s.deltaT,
              approval: s.approval,
              debtToGdp: s.debtToGdp,
              creditRating: s.creditRating
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderer.render(self.state);
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        start(mode = "campaign") {
          self.startGame(mode);
        },
        setLevers(deltaG, deltaT) {
          self.setLevers(deltaG, deltaT, false);
        },
        enact() {
          self.enactBudget();
        },
        nextQuarter() {
          self.nextQuarter();
        }
      };
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new MultiplierMandateApp();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgRmlzY2FsQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ211bHRpcGxpZXJfbWFuZGF0ZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdHJlYXN1cnkubXAzJyB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3R4KCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHZvaWQgY3R4LnJlc3VtZSgpO1xuICAgIH1cbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcHVibGljIHBsYXlUaWNrKHBpdGNoU2hpZnQgPSAwKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RUaWNrVGltZSA8IDQyKSByZXR1cm47XG4gICAgdGhpcy5sYXN0VGlja1RpbWUgPSBub3dNcztcblxuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgY29uc3QgYmFzZUZyZXEgPSA1MjAgKyBNYXRoLm1heCgtMTgwLCBNYXRoLm1pbigyNjAsIHBpdGNoU2hpZnQgKiA0KSk7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNlRnJlcSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoYmFzZUZyZXEgKiAxLjE4LCBub3cgKyAwLjAzMik7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjExLCBub3cgKyAwLjAwNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjA0Mik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RW5hY3RHYXZlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFdhcm0gbG93IHBhcmxpYW1lbnRhcnkgdGh1ZCArIGNyaXNwIGVtZXJhbGQgY2hpbWVcbiAgICBjb25zdCBsb3cgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGxvd0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGxvdy50eXBlID0gJ3NpbmUnO1xuICAgIGxvdy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQ1LCBub3cpO1xuICAgIGxvdy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1Miwgbm93ICsgMC4xNCk7XG4gICAgbG93R2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMzIsIG5vdyk7XG4gICAgbG93R2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjE2KTtcbiAgICBsb3cuY29ubmVjdChsb3dHYWluKTtcbiAgICBsb3dHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBsb3cuc3RhcnQobm93KTtcbiAgICBsb3cuc3RvcChub3cgKyAwLjE4KTtcblxuICAgIGNvbnN0IGNoaW1lRnJlcXMgPSBbNDQwLCA2NTkuMjVdO1xuICAgIGNoaW1lRnJlcXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIGlkeCAqIDAuMDQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgaWR4ICogMC4wNCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgbm93ICsgaWR4ICogMC4wNCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgaWR4ICogMC4wNCArIDAuMzIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBpZHggKiAwLjA0KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGlkeCAqIDAuMDQgKyAwLjM1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2FzY2FkZVB1bHNlKHJvdW5kSW5kZXg6IG51bWJlciwgaXNFeHBhbnNpb246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGV4cGFuc2lvblNjYWxlID0gWzMyOS42MywgMzkyLjAsIDQ5My44OCwgNTg3LjMzLCA2NTkuMjVdO1xuICAgIGNvbnN0IGNvbnRyYWN0aW9uU2NhbGUgPSBbNTIzLjI1LCA0NDAuMCwgMzkyLjAsIDMyOS42MywgMjkzLjY2XTtcbiAgICBjb25zdCBmcmVxcyA9IGlzRXhwYW5zaW9uID8gZXhwYW5zaW9uU2NhbGUgOiBjb250cmFjdGlvblNjYWxlO1xuICAgIGNvbnN0IGZyZXEgPSBmcmVxc1tNYXRoLm1pbihmcmVxcy5sZW5ndGggLSAxLCBNYXRoLm1heCgwLCByb3VuZEluZGV4KSldO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAoaXNFeHBhbnNpb24gPyAxLjAzIDogMC45NyksIG5vdyArIDAuMTgpO1xuXG4gICAgY29uc3Qgdm9sID0gTWF0aC5tYXgoMC4wNywgMC4yIC0gcm91bmRJbmRleCAqIDAuMDIyKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh2b2wsIG5vdyArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMjIpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4yNCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVF1YXJ0ZXJSZXN1bHQoc2V2ZXJpdHk6ICdwb3NpdGl2ZScgfCAnd2FybmluZycgfCAnZGFuZ2VyJyk6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgaWYgKHNldmVyaXR5ID09PSAncG9zaXRpdmUnKSB7XG4gICAgICBjb25zdCBjaG9yZCA9IFszOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDc4My45OV07XG4gICAgICBjaG9yZC5mb3JFYWNoKChmLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93ICsgaSAqIDAuMDU1KTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgaSAqIDAuMDU1KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTMsIG5vdyArIGkgKiAwLjA1NSArIDAuMDIpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGkgKiAwLjA1NSArIDAuNDIpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICAgIG9zYy5zdGFydChub3cgKyBpICogMC4wNTUpO1xuICAgICAgICBvc2Muc3RvcChub3cgKyBpICogMC4wNTUgKyAwLjQ2KTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoc2V2ZXJpdHkgPT09ICd3YXJuaW5nJykge1xuICAgICAgY29uc3Qgbm90ZXMgPSBbMzQ5LjIzLCAzMTEuMTNdO1xuICAgICAgbm90ZXMuZm9yRWFjaCgoZiwgaSkgPT4ge1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gOTUwO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIG5vdyArIGkgKiAwLjExKTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgaSAqIDAuMTEpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgbm93ICsgaSAqIDAuMTEgKyAwLjAxNSk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgaSAqIDAuMTEgKyAwLjI0KTtcbiAgICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgICBvc2Muc3RhcnQobm93ICsgaSAqIDAuMTEpO1xuICAgICAgICBvc2Muc3RvcChub3cgKyBpICogMC4xMSArIDAuMjcpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENyZWRpdCBkb3duZ3JhZGUgLyB1bnJlc3QgYWxhcm1cbiAgICAgIGNvbnN0IG5vdGVzID0gWzI2MS42MywgMjIwLjAsIDE3NC42MV07XG4gICAgICBub3Rlcy5mb3JFYWNoKChmLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA4MjA7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93ICsgaSAqIDAuMTIpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBpICogMC4xMik7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCBub3cgKyBpICogMC4xMiArIDAuMDE1KTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBpICogMC4xMiArIDAuMjgpO1xuICAgICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICAgIG9zYy5zdGFydChub3cgKyBpICogMC4xMik7XG4gICAgICAgIG9zYy5zdG9wKG5vdyArIGkgKiAwLjEyICsgMC4zKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRWNvbm9taWNTY2VuYXJpbyB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBDQU1QQUlHTl9TQ0VOQVJJT1M6IEVjb25vbWljU2NlbmFyaW9bXSA9IFtcbiAge1xuICAgIHF1YXJ0ZXI6IDEsXG4gICAgdGl0bGU6ICdNYW51ZmFjdHVyaW5nIFNsdW1wJyxcbiAgICBoZWFkbGluZTogJ0ZhY3Rvcnkgb3JkZXJzIGRpcHBlZCBzaGFycGx5OyBpZGxlIGNhcGFjaXR5IGxlYXZlcyBHRFAgYmVsb3cgZnVsbCBlbXBsb3ltZW50LicsXG4gICAgbXBjOiAwLjc1LFxuICAgIHJhd1Nob2NrOiAtNzAsXG4gICAgcG90ZW50aWFsR2RwOiAxMDAwLFxuICAgIHRhZzogJ1JFQ0VTU0lPTicsXG4gIH0sXG4gIHtcbiAgICBxdWFydGVyOiAyLFxuICAgIHRpdGxlOiAnQ29uc3VtZXIgQ3JlZGl0IEJvb20nLFxuICAgIGhlYWRsaW5lOiAnUmFwaWQgcmV0YWlsIHNwZW5kaW5nIGlzIHB1c2hpbmcgcHJpY2VzIHVwd2FyZCBhYm92ZSBzdXN0YWluYWJsZSBvdXRwdXQuJyxcbiAgICBtcGM6IDAuNzUsXG4gICAgcmF3U2hvY2s6IDUzLFxuICAgIHBvdGVudGlhbEdkcDogMTAyMCxcbiAgICB0YWc6ICdJTkZMQVRJT04nLFxuICB9LFxuICB7XG4gICAgcXVhcnRlcjogMyxcbiAgICB0aXRsZTogJ0V4cG9ydCBDb250cmFjdGlvbicsXG4gICAgaGVhZGxpbmU6ICdPdmVyc2VhcyB0cmFkZSBwYXJ0bmVycyBzbG93ZWQgaW1wb3J0czsgY2F1dGlvdXMgaG91c2Vob2xkcyBzYXZlIG1vcmUuJyxcbiAgICBtcGM6IDAuNjAsXG4gICAgcmF3U2hvY2s6IC01OSxcbiAgICBwb3RlbnRpYWxHZHA6IDEwNDAsXG4gICAgdGFnOiAnUkVDRVNTSU9OJyxcbiAgfSxcbiAge1xuICAgIHF1YXJ0ZXI6IDQsXG4gICAgdGl0bGU6ICdUZWNoIEludmVzdG1lbnQgU3VyZ2UnLFxuICAgIGhlYWRsaW5lOiAnVmVudHVyZSBjYXBpdGFsIGluZmxvd3MgYW5kIGhpZ2ggaG91c2Vob2xkIHNwZW5kaW5nIHRocmVhdGVuIG92ZXJoZWF0aW5nLicsXG4gICAgbXBjOiAwLjgwLFxuICAgIHJhd1Nob2NrOiA3MSxcbiAgICBwb3RlbnRpYWxHZHA6IDEwNjAsXG4gICAgdGFnOiAnSU5GTEFUSU9OJyxcbiAgfSxcbiAge1xuICAgIHF1YXJ0ZXI6IDUsXG4gICAgdGl0bGU6ICdTdXBwbHktQ2hhaW4gU2hvY2snLFxuICAgIGhlYWRsaW5lOiAnRnJlaWdodCBib3R0bGVuZWNrcyBjdXQgcmVhbCBvdXRwdXQgd2hpbGUgY29uc3VtZXJzIHRpZ2h0ZW4gYnVkZ2V0cy4nLFxuICAgIG1wYzogMC41MCxcbiAgICByYXdTaG9jazogLTQ3LFxuICAgIHBvdGVudGlhbEdkcDogMTA4MCxcbiAgICB0YWc6ICdTVEFHRkxBVElPTicsXG4gIH0sXG4gIHtcbiAgICBxdWFydGVyOiA2LFxuICAgIHRpdGxlOiAnSG91c2luZyBDcmVkaXQgRnJlZXplJyxcbiAgICBoZWFkbGluZTogJ01vcnRnYWdlIGxlbmRpbmcgc3RhbGxlZCwgdHJpZ2dlcmluZyBhIGRlZXAgYWdncmVnYXRlIGRlbWFuZCBzaG9ydGZhbGwuJyxcbiAgICBtcGM6IDAuODAsXG4gICAgcmF3U2hvY2s6IC05NCxcbiAgICBwb3RlbnRpYWxHZHA6IDExMDAsXG4gICAgdGFnOiAnUkVDRVNTSU9OJyxcbiAgfSxcbiAge1xuICAgIHF1YXJ0ZXI6IDcsXG4gICAgdGl0bGU6ICdDb21tb2RpdHkgV2luZGZhbGwnLFxuICAgIGhlYWRsaW5lOiAnRXhwb3J0IHJldmVudWVzIGZsb29kZWQgZG9tZXN0aWMgbWFya2V0cywgZnVlbGluZyBicm9hZCBwcmljZSBwcmVzc3VyZS4nLFxuICAgIG1wYzogMC42MCxcbiAgICByYXdTaG9jazogNTksXG4gICAgcG90ZW50aWFsR2RwOiAxMTIwLFxuICAgIHRhZzogJ0lORkxBVElPTicsXG4gIH0sXG4gIHtcbiAgICBxdWFydGVyOiA4LFxuICAgIHRpdGxlOiAnTWFuZGF0ZSBTdHJlc3MgVGVzdCcsXG4gICAgaGVhZGxpbmU6ICdHbG9iYWwgYm9uZCBqaXR0ZXJzIGFuZCBzbHVnZ2lzaCBidXNpbmVzcyBpbnZlc3RtZW50IHRlc3QgeW91ciBmaW5hbCBidWRnZXQuJyxcbiAgICBtcGM6IDAuNzUsXG4gICAgcmF3U2hvY2s6IC04OCxcbiAgICBwb3RlbnRpYWxHZHA6IDExNDAsXG4gICAgdGFnOiAnUkVDRVNTSU9OJyxcbiAgfSxcbl07XG5cbmNvbnN0IEVORExFU1NfVEVNUExBVEVTOiBBcnJheTx7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGhlYWRsaW5lOiBzdHJpbmc7XG4gIG1wYzogbnVtYmVyO1xuICByYXdTaG9jazogbnVtYmVyO1xuICB0YWc6ICdSRUNFU1NJT04nIHwgJ0lORkxBVElPTicgfCAnU1RBR0ZMQVRJT04nO1xufT4gPSBbXG4gIHtcbiAgICB0aXRsZTogJ1JlZ2lvbmFsIEJhbmtpbmcgSml0dGVycycsXG4gICAgaGVhZGxpbmU6ICdUaWdodGVyIGNvbW1lcmNpYWwgbG9hbnMgd2VpZ2ggb24gcmVnaW9uYWwgaW52ZXN0bWVudCBhbmQgcGF5cm9sbHMuJyxcbiAgICBtcGM6IDAuNzUsXG4gICAgcmF3U2hvY2s6IC03NixcbiAgICB0YWc6ICdSRUNFU1NJT04nLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdJbmZyYXN0cnVjdHVyZSBCb3R0bGVuZWNrJyxcbiAgICBoZWFkbGluZTogJ1N1cmdpbmcgb3JkZXJzIG91dHN0cmlwIGluZHVzdHJpYWwgY2FwYWNpdHksIGJpZGRpbmcgdXAgY29yZSBwcmljZXMuJyxcbiAgICBtcGM6IDAuODAsXG4gICAgcmF3U2hvY2s6IDY1LFxuICAgIHRhZzogJ0lORkxBVElPTicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ0VuZXJneSBQcmljZSBTcGlrZScsXG4gICAgaGVhZGxpbmU6ICdJbXBvcnQgZnVlbCBjb3N0cyBzYXAgY29uc3VtZXIgY29uZmlkZW5jZSBhbmQgc2xvdyByZWFsIHByb2R1Y3Rpb24uJyxcbiAgICBtcGM6IDAuNTAsXG4gICAgcmF3U2hvY2s6IC01MyxcbiAgICB0YWc6ICdTVEFHRkxBVElPTicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1RvdXJpc20gJiBSZXRhaWwgV2F2ZScsXG4gICAgaGVhZGxpbmU6ICdSZWNvcmQgdHJhdmVsIHNwZW5kaW5nIHN0cmV0Y2hlcyBzZXJ2aWNlLXNlY3RvciBjYXBhY2l0eSBhbmQgd2FnZXMuJyxcbiAgICBtcGM6IDAuNjAsXG4gICAgcmF3U2hvY2s6IDY0LFxuICAgIHRhZzogJ0lORkxBVElPTicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ0dsb2JhbCBUcmFkZSBSZWFsaWdubWVudCcsXG4gICAgaGVhZGxpbmU6ICdUYXJpZmYgc2hpZnRzIGxlYXZlIGRvbWVzdGljIG1hbnVmYWN0dXJlcnMgd2l0aCB1bnNvbGQgaW52ZW50b3J5LicsXG4gICAgbXBjOiAwLjgwLFxuICAgIHJhd1Nob2NrOiAtODgsXG4gICAgdGFnOiAnUkVDRVNTSU9OJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnR3JlZW4gQ2FwaXRhbCBCb29tJyxcbiAgICBoZWFkbGluZTogJ1ByaXZhdGUgZ3JpZCB1cGdyYWRlcyBvdmVyaGVhdCBsYWJvciBtYXJrZXRzIGFuZCBjb25zdHJ1Y3Rpb24gc3VwcGx5LicsXG4gICAgbXBjOiAwLjc1LFxuICAgIHJhd1Nob2NrOiA1OSxcbiAgICB0YWc6ICdJTkZMQVRJT04nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNjZW5hcmlvRm9yUXVhcnRlcihxdWFydGVyOiBudW1iZXIpOiBFY29ub21pY1NjZW5hcmlvIHtcbiAgaWYgKHF1YXJ0ZXIgPj0gMSAmJiBxdWFydGVyIDw9IENBTVBBSUdOX1NDRU5BUklPUy5sZW5ndGgpIHtcbiAgICByZXR1cm4geyAuLi5DQU1QQUlHTl9TQ0VOQVJJT1NbcXVhcnRlciAtIDFdIH07XG4gIH1cbiAgY29uc3QgaWR4ID0gKHF1YXJ0ZXIgLSAxKSAlIEVORExFU1NfVEVNUExBVEVTLmxlbmd0aDtcbiAgY29uc3QgdHBsID0gRU5ETEVTU19URU1QTEFURVNbaWR4XTtcbiAgY29uc3Qgc2NhbGUgPSAxICsgTWF0aC5taW4oMC4zNSwgKHF1YXJ0ZXIgLSA4KSAqIDAuMDQpO1xuICByZXR1cm4ge1xuICAgIHF1YXJ0ZXIsXG4gICAgdGl0bGU6IHRwbC50aXRsZSxcbiAgICBoZWFkbGluZTogdHBsLmhlYWRsaW5lLFxuICAgIG1wYzogdHBsLm1wYyxcbiAgICByYXdTaG9jazogTWF0aC5yb3VuZCh0cGwucmF3U2hvY2sgKiBzY2FsZSksXG4gICAgcG90ZW50aWFsR2RwOiAxMDAwICsgKHF1YXJ0ZXIgLSAxKSAqIDIwLFxuICAgIHRhZzogdHBsLnRhZyxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBnZXRTY2VuYXJpb0ZvclF1YXJ0ZXIgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7XG4gIENhc2NhZGVSb3VuZCxcbiAgQ3JlZGl0UmF0aW5nLFxuICBGaXNjYWxFdmVudE5vdGljZSxcbiAgR2FtZU1vZGUsXG4gIFF1YXJ0ZXJSZWNvcmQsXG4gIFNpbXVsYXRpb25TdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQU1QQUlHTl9RVUFSVEVSUyA9IDg7XG5leHBvcnQgY29uc3QgTEVWRVJfTUlOID0gLTYwO1xuZXhwb3J0IGNvbnN0IExFVkVSX01BWCA9IDYwO1xuZXhwb3J0IGNvbnN0IEFVVE9fU1RBQklMSVpFUl9SQVRFID0gMC4xNTsgLy8gQXV0b21hdGljIHN0YWJpbGl6ZXJzIGRhbXBlbiAxNSUgb2YgcmF3IHNob2NrXG5leHBvcnQgY29uc3QgREVGQVVMVF9ERUJUX1RPX0dEUCA9IDE0NTsgLy8gU292ZXJlaWduIGRlZmF1bHQgdGhyZXNob2xkICglKVxuXG5leHBvcnQgZnVuY3Rpb24gc3BlbmRpbmdNdWx0aXBsaWVyKG1wYzogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIDEgLyAoMSAtIG1wYyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0YXhNdWx0aXBsaWVyKG1wYzogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIC1tcGMgLyAoMSAtIG1wYyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlVG90YWxHZHBJbXBhY3QoZGVsdGFHOiBudW1iZXIsIGRlbHRhVDogbnVtYmVyLCBtcGM6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBkZWx0YUcgKiBzcGVuZGluZ011bHRpcGxpZXIobXBjKSArIGRlbHRhVCAqIHRheE11bHRpcGxpZXIobXBjKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVDYXNjYWRlUm91bmRzKFxuICBkZWx0YUc6IG51bWJlcixcbiAgZGVsdGFUOiBudW1iZXIsXG4gIG1wYzogbnVtYmVyLFxuICBzdGFydGluZ0dkcDogbnVtYmVyXG4pOiBDYXNjYWRlUm91bmRbXSB7XG4gIGNvbnN0IHJvdW5kczogQ2FzY2FkZVJvdW5kW10gPSBbXTtcbiAgY29uc3QgdG90YWxJbXBhY3QgPSBjb21wdXRlVG90YWxHZHBJbXBhY3QoZGVsdGFHLCBkZWx0YVQsIG1wYyk7XG5cbiAgLy8gUm91bmQgMDogSW5pdGlhbCBkaXJlY3Qgc3BlbmRpbmcgaW5qZWN0aW9uICsgZmlyc3Qtcm91bmQgaG91c2Vob2xkIGNvbnN1bXB0aW9uIGZyb20gdGF4IGNoYW5nZVxuICBjb25zdCByMFNwZW5kID0gZGVsdGFHO1xuICBjb25zdCByMFRheCA9IC1tcGMgKiBkZWx0YVQ7XG4gIGNvbnN0IHIwVG90YWwgPSByMFNwZW5kICsgcjBUYXg7XG5cbiAgbGV0IGN1bXVsYXRpdmUgPSBzdGFydGluZ0dkcCArIHIwVG90YWw7XG4gIHJvdW5kcy5wdXNoKHtcbiAgICByb3VuZEluZGV4OiAwLFxuICAgIGxhYmVsOiAnUjAgRGlyZWN0JyxcbiAgICBzcGVuZGluZ1BhcnQ6IHIwU3BlbmQsXG4gICAgdGF4UGFydDogcjBUYXgsXG4gICAgdG90YWxEZWx0YTogcjBUb3RhbCxcbiAgICBjdW11bGF0aXZlR2RwOiBjdW11bGF0aXZlLFxuICB9KTtcblxuICAvLyBSb3VuZHMgMS4uMzogSW5kdWNlZCBjb25zdW1wdGlvbiByaXBwbGVzXG4gIGxldCBwcmV2U3BlbmQgPSByMFNwZW5kO1xuICBsZXQgcHJldlRheCA9IHIwVGF4O1xuICBsZXQgc3VtbWVkID0gcjBUb3RhbDtcblxuICBmb3IgKGxldCBpID0gMTsgaSA8PSAzOyBpKyspIHtcbiAgICBjb25zdCBzID0gcHJldlNwZW5kICogbXBjO1xuICAgIGNvbnN0IHQgPSBwcmV2VGF4ICogbXBjO1xuICAgIGNvbnN0IHRvdCA9IHMgKyB0O1xuICAgIHN1bW1lZCArPSB0b3Q7XG4gICAgY3VtdWxhdGl2ZSA9IHN0YXJ0aW5nR2RwICsgc3VtbWVkO1xuICAgIHJvdW5kcy5wdXNoKHtcbiAgICAgIHJvdW5kSW5kZXg6IGksXG4gICAgICBsYWJlbDogYFIke2l9IFx1MDBEN01QQ2AsXG4gICAgICBzcGVuZGluZ1BhcnQ6IHMsXG4gICAgICB0YXhQYXJ0OiB0LFxuICAgICAgdG90YWxEZWx0YTogdG90LFxuICAgICAgY3VtdWxhdGl2ZUdkcDogY3VtdWxhdGl2ZSxcbiAgICB9KTtcbiAgICBwcmV2U3BlbmQgPSBzO1xuICAgIHByZXZUYXggPSB0O1xuICB9XG5cbiAgLy8gUm91bmQgNCs6IFRhaWwgZ2VvbWV0cmljIHN1bSBzbyB0b3RhbCBtYXRjaGVzIGV4YWN0IGFuYWx5dGljYWwgbXVsdGlwbGllclxuICBjb25zdCB0YWlsVG90YWwgPSB0b3RhbEltcGFjdCAtIHN1bW1lZDtcbiAgY29uc3QgdG90YWxTcGVuZCA9IGRlbHRhRyAqIHNwZW5kaW5nTXVsdGlwbGllcihtcGMpO1xuICBjb25zdCB0b3RhbFRheCA9IGRlbHRhVCAqIHRheE11bHRpcGxpZXIobXBjKTtcbiAgY29uc3Qgc3VtU3BlbmQgPSByb3VuZHMucmVkdWNlKChhY2MsIHIpID0+IGFjYyArIHIuc3BlbmRpbmdQYXJ0LCAwKTtcbiAgY29uc3Qgc3VtVGF4ID0gcm91bmRzLnJlZHVjZSgoYWNjLCByKSA9PiBhY2MgKyByLnRheFBhcnQsIDApO1xuXG4gIHJvdW5kcy5wdXNoKHtcbiAgICByb3VuZEluZGV4OiA0LFxuICAgIGxhYmVsOiAnUjQrIFRhaWwnLFxuICAgIHNwZW5kaW5nUGFydDogdG90YWxTcGVuZCAtIHN1bVNwZW5kLFxuICAgIHRheFBhcnQ6IHRvdGFsVGF4IC0gc3VtVGF4LFxuICAgIHRvdGFsRGVsdGE6IHRhaWxUb3RhbCxcbiAgICBjdW11bGF0aXZlR2RwOiBzdGFydGluZ0dkcCArIHRvdGFsSW1wYWN0LFxuICB9KTtcblxuICByZXR1cm4gcm91bmRzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVDcmVkaXRSYXRpbmcoZGVidFRvR2RwOiBudW1iZXIpOiB7XG4gIHJhdGluZzogQ3JlZGl0UmF0aW5nO1xuICBib25kWWllbGQ6IG51bWJlcjtcbn0ge1xuICBpZiAoZGVidFRvR2RwIDwgODApIHtcbiAgICByZXR1cm4geyByYXRpbmc6ICdBQUEnLCBib25kWWllbGQ6IDMuMCB9O1xuICB9XG4gIGlmIChkZWJ0VG9HZHAgPCAxMDApIHtcbiAgICByZXR1cm4geyByYXRpbmc6ICdBQScsIGJvbmRZaWVsZDogNC41IH07XG4gIH1cbiAgaWYgKGRlYnRUb0dkcCA8IDEyMCkge1xuICAgIHJldHVybiB7IHJhdGluZzogJ0JCQicsIGJvbmRZaWVsZDogNy4wIH07XG4gIH1cbiAgcmV0dXJuIHsgcmF0aW5nOiAnSlVOSycsIGJvbmRZaWVsZDogMTEuNSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0aW5nUmFuayhyYXRpbmc6IENyZWRpdFJhdGluZyk6IG51bWJlciB7XG4gIHN3aXRjaCAocmF0aW5nKSB7XG4gICAgY2FzZSAnQUFBJzpcbiAgICAgIHJldHVybiAzO1xuICAgIGNhc2UgJ0FBJzpcbiAgICAgIHJldHVybiAyO1xuICAgIGNhc2UgJ0JCQic6XG4gICAgICByZXR1cm4gMTtcbiAgICBjYXNlICdKVU5LJzpcbiAgICAgIHJldHVybiAwO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlUXVhcnRlcmx5SW50ZXJlc3QobmF0aW9uYWxEZWJ0OiBudW1iZXIsIGJvbmRZaWVsZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgLy8gU2VtaS1hbm51YWxpemVkIGZpc2NhbCBkZWJ0LXNlcnZpY2Ugd2VpZ2h0IHNvIGNyZWRpdCBkb3duZ3JhZGVzIHZpc2libHkgYml0ZVxuICByZXR1cm4gTWF0aC5yb3VuZChuYXRpb25hbERlYnQgKiAoYm9uZFlpZWxkIC8gMTAwKSAqIDAuNSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsU3RhdGUobW9kZTogR2FtZU1vZGUsIGhpZ2hTY29yZTogbnVtYmVyKTogU2ltdWxhdGlvblN0YXRlIHtcbiAgY29uc3Qgc2NlbmFyaW8gPSBnZXRTY2VuYXJpb0ZvclF1YXJ0ZXIoMSk7XG4gIGNvbnN0IGF1dG9TdGFiaWxpemVyc0FjdGl2ZSA9IHRydWU7XG4gIGNvbnN0IGN1c2hpb24gPSBhdXRvU3RhYmlsaXplcnNBY3RpdmUgPyAtTWF0aC5yb3VuZChzY2VuYXJpby5yYXdTaG9jayAqIEFVVE9fU1RBQklMSVpFUl9SQVRFKSA6IDA7XG4gIGNvbnN0IG5ldFNob2NrID0gc2NlbmFyaW8ucmF3U2hvY2sgKyBjdXNoaW9uO1xuICBjb25zdCBzdGFydGluZ0dkcCA9IHNjZW5hcmlvLnBvdGVudGlhbEdkcCArIG5ldFNob2NrO1xuICBjb25zdCBuYXRpb25hbERlYnQgPSA2NTA7XG4gIGNvbnN0IGRlYnRUb0dkcCA9IChuYXRpb25hbERlYnQgLyBzdGFydGluZ0dkcCkgKiAxMDA7XG4gIGNvbnN0IHsgcmF0aW5nLCBib25kWWllbGQgfSA9IGV2YWx1YXRlQ3JlZGl0UmF0aW5nKGRlYnRUb0dkcCk7XG4gIGNvbnN0IHF1YXJ0ZXJseUludGVyZXN0ID0gY29tcHV0ZVF1YXJ0ZXJseUludGVyZXN0KG5hdGlvbmFsRGVidCwgYm9uZFlpZWxkKTtcblxuICByZXR1cm4ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICBtb2RlLFxuICAgIHBoYXNlOiAncGxhbm5pbmcnLFxuICAgIHF1YXJ0ZXI6IDEsXG4gICAgbWF4UXVhcnRlcnM6IG1vZGUgPT09ICdjYW1wYWlnbicgPyBDQU1QQUlHTl9RVUFSVEVSUyA6IEluZmluaXR5LFxuICAgIHNjZW5hcmlvLFxuXG4gICAgcG90ZW50aWFsR2RwOiBzY2VuYXJpby5wb3RlbnRpYWxHZHAsXG4gICAgY3VycmVudEdkcDogc3RhcnRpbmdHZHAsXG4gICAgc3RhcnRpbmdHZHAsXG4gICAgYXV0b1N0YWJpbGl6ZXJDdXNoaW9uOiBjdXNoaW9uLFxuICAgIGF1dG9TdGFiaWxpemVyc0FjdGl2ZSxcblxuICAgIGRlbHRhRzogMCxcbiAgICBkZWx0YVQ6IDAsXG5cbiAgICBuYXRpb25hbERlYnQsXG4gICAgZGVidFRvR2RwLFxuICAgIGNyZWRpdFJhdGluZzogcmF0aW5nLFxuICAgIGJvbmRZaWVsZCxcbiAgICBxdWFydGVybHlJbnRlcmVzdCxcblxuICAgIGFwcHJvdmFsOiA3NixcbiAgICBjb25zZWN1dGl2ZVJlY2Vzc2lvbjogMCxcbiAgICBjb25zZWN1dGl2ZUluZmxhdGlvbjogMCxcblxuICAgIGNhc2NhZGVSb3VuZHM6IFtdLFxuICAgIGNhc2NhZGVQcm9ncmVzczogMCxcbiAgICBjYXNjYWRlRHVyYXRpb246IDIuMSxcbiAgICBjYXNjYWRlRGlzcGxheWVkR2RwOiBzdGFydGluZ0dkcCxcbiAgICBjYXNjYWRlQWN0aXZlUm91bmQ6IC0xLFxuXG4gICAgc2NvcmU6IDAsXG4gICAgaGlnaFNjb3JlLFxuICAgIG1hbnVhbEJvbnVzVXNlZDogZmFsc2UsXG4gICAgY2FsY0FpZEVuYWJsZWQ6IHRydWUsXG4gICAgaGlzdG9yeTogW10sXG4gICAgZGVidEN1cnZlOiBbeyBxdWFydGVyOiAwLCBkZWJ0VG9HZHA6IDY1LjAsIHJhdGluZzogJ0FBQScgfV0sXG4gICAgbGFzdEV2ZW50czogW10sXG4gICAgbGFzdFF1YXJ0ZXJSZWNvcmQ6IG51bGwsXG5cbiAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICBlbmRSZWFzb246ICcnLFxuICAgIGZpbmFsR3JhZGU6ICdCJyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJlZ2luUXVhcnRlcihzdGF0ZTogU2ltdWxhdGlvblN0YXRlLCBxdWFydGVyOiBudW1iZXIpOiB2b2lkIHtcbiAgY29uc3Qgc2NlbmFyaW8gPSBnZXRTY2VuYXJpb0ZvclF1YXJ0ZXIocXVhcnRlcik7XG4gIHN0YXRlLnF1YXJ0ZXIgPSBxdWFydGVyO1xuICBzdGF0ZS5zY2VuYXJpbyA9IHNjZW5hcmlvO1xuICBzdGF0ZS5wb3RlbnRpYWxHZHAgPSBzY2VuYXJpby5wb3RlbnRpYWxHZHA7XG5cbiAgLy8gQ2Fycnkgb3ZlciBhIDI1JSBtb21lbnR1bSBoYW5nb3ZlciBmcm9tIGFueSB1bnJlc29sdmVkIHByZXZpb3VzIGdhcFxuICBjb25zdCBwcmV2R2FwID0gc3RhdGUubGFzdFF1YXJ0ZXJSZWNvcmQgPyBzdGF0ZS5sYXN0UXVhcnRlclJlY29yZC5lbmRpbmdHYXAgOiAwO1xuICBjb25zdCBjYXJyeW92ZXIgPSBNYXRoLnJvdW5kKHByZXZHYXAgKiAwLjI1KTtcblxuICBjb25zdCByYXdDb21iaW5lZCA9IHNjZW5hcmlvLnJhd1Nob2NrICsgY2FycnlvdmVyO1xuICBjb25zdCBjdXNoaW9uID0gc3RhdGUuYXV0b1N0YWJpbGl6ZXJzQWN0aXZlXG4gICAgPyAtTWF0aC5yb3VuZChyYXdDb21iaW5lZCAqIEFVVE9fU1RBQklMSVpFUl9SQVRFKVxuICAgIDogMDtcbiAgY29uc3QgbmV0U2hvY2sgPSByYXdDb21iaW5lZCArIGN1c2hpb247XG5cbiAgc3RhdGUuYXV0b1N0YWJpbGl6ZXJDdXNoaW9uID0gY3VzaGlvbjtcbiAgc3RhdGUuc3RhcnRpbmdHZHAgPSBzY2VuYXJpby5wb3RlbnRpYWxHZHAgKyBuZXRTaG9jaztcbiAgc3RhdGUuY3VycmVudEdkcCA9IHN0YXRlLnN0YXJ0aW5nR2RwO1xuICBzdGF0ZS5jYXNjYWRlRGlzcGxheWVkR2RwID0gc3RhdGUuc3RhcnRpbmdHZHA7XG4gIHN0YXRlLmRlbHRhRyA9IDA7XG4gIHN0YXRlLmRlbHRhVCA9IDA7XG4gIHN0YXRlLnBoYXNlID0gJ3BsYW5uaW5nJztcbiAgc3RhdGUuY2FzY2FkZVJvdW5kcyA9IFtdO1xuICBzdGF0ZS5jYXNjYWRlUHJvZ3Jlc3MgPSAwO1xuICBzdGF0ZS5jYXNjYWRlQWN0aXZlUm91bmQgPSAtMTtcbiAgc3RhdGUucXVhcnRlcmx5SW50ZXJlc3QgPSBjb21wdXRlUXVhcnRlcmx5SW50ZXJlc3Qoc3RhdGUubmF0aW9uYWxEZWJ0LCBzdGF0ZS5ib25kWWllbGQpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc3RhcnRDYXNjYWRlKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgaWYgKHN0YXRlLnBoYXNlICE9PSAncGxhbm5pbmcnKSByZXR1cm47XG4gIHN0YXRlLmNhc2NhZGVSb3VuZHMgPSBjb21wdXRlQ2FzY2FkZVJvdW5kcyhcbiAgICBzdGF0ZS5kZWx0YUcsXG4gICAgc3RhdGUuZGVsdGFULFxuICAgIHN0YXRlLnNjZW5hcmlvLm1wYyxcbiAgICBzdGF0ZS5zdGFydGluZ0dkcFxuICApO1xuICBzdGF0ZS5jYXNjYWRlUHJvZ3Jlc3MgPSAwO1xuICBzdGF0ZS5jYXNjYWRlQWN0aXZlUm91bmQgPSAwO1xuICBzdGF0ZS5jYXNjYWRlRGlzcGxheWVkR2RwID0gc3RhdGUuc3RhcnRpbmdHZHA7XG4gIHN0YXRlLnBoYXNlID0gJ2Nhc2NhZGluZyc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzdGVwQ2FzY2FkZShzdGF0ZTogU2ltdWxhdGlvblN0YXRlLCBkdDogbnVtYmVyKToge1xuICByb3VuZEFkdmFuY2VkOiBudW1iZXIgfCBudWxsO1xuICBmaW5pc2hlZDogYm9vbGVhbjtcbn0ge1xuICBpZiAoc3RhdGUucGhhc2UgIT09ICdjYXNjYWRpbmcnKSB7XG4gICAgcmV0dXJuIHsgcm91bmRBZHZhbmNlZDogbnVsbCwgZmluaXNoZWQ6IGZhbHNlIH07XG4gIH1cblxuICBjb25zdCBwcmV2Um91bmQgPSBzdGF0ZS5jYXNjYWRlQWN0aXZlUm91bmQ7XG4gIHN0YXRlLmNhc2NhZGVQcm9ncmVzcyA9IE1hdGgubWluKDEsIHN0YXRlLmNhc2NhZGVQcm9ncmVzcyArIGR0IC8gc3RhdGUuY2FzY2FkZUR1cmF0aW9uKTtcblxuICBjb25zdCB0b3RhbFJvdW5kcyA9IHN0YXRlLmNhc2NhZGVSb3VuZHMubGVuZ3RoO1xuICBjb25zdCBzY2FsZWQgPSBzdGF0ZS5jYXNjYWRlUHJvZ3Jlc3MgKiB0b3RhbFJvdW5kcztcbiAgY29uc3QgYWN0aXZlSWR4ID0gTWF0aC5taW4odG90YWxSb3VuZHMgLSAxLCBNYXRoLmZsb29yKHNjYWxlZCkpO1xuICBjb25zdCBsb2NhbFQgPSBNYXRoLm1pbigxLCBzY2FsZWQgLSBhY3RpdmVJZHgpO1xuICBjb25zdCBlYXNlZCA9IDEgLSBNYXRoLnBvdygxIC0gbG9jYWxULCAzKTtcblxuICBjb25zdCBwcmV2Q3VtID0gYWN0aXZlSWR4ID09PSAwID8gc3RhdGUuc3RhcnRpbmdHZHAgOiBzdGF0ZS5jYXNjYWRlUm91bmRzW2FjdGl2ZUlkeCAtIDFdLmN1bXVsYXRpdmVHZHA7XG4gIGNvbnN0IGN1cnJDdW0gPSBzdGF0ZS5jYXNjYWRlUm91bmRzW2FjdGl2ZUlkeF0uY3VtdWxhdGl2ZUdkcDtcbiAgc3RhdGUuY2FzY2FkZURpc3BsYXllZEdkcCA9IHByZXZDdW0gKyAoY3VyckN1bSAtIHByZXZDdW0pICogZWFzZWQ7XG4gIHN0YXRlLmNhc2NhZGVBY3RpdmVSb3VuZCA9IGFjdGl2ZUlkeDtcblxuICBjb25zdCByb3VuZEFkdmFuY2VkID0gYWN0aXZlSWR4ID4gcHJldlJvdW5kID8gYWN0aXZlSWR4IDogbnVsbDtcblxuICBpZiAoc3RhdGUuY2FzY2FkZVByb2dyZXNzID49IDEpIHtcbiAgICByZXNvbHZlUXVhcnRlcihzdGF0ZSk7XG4gICAgcmV0dXJuIHsgcm91bmRBZHZhbmNlZCwgZmluaXNoZWQ6IHRydWUgfTtcbiAgfVxuXG4gIHJldHVybiB7IHJvdW5kQWR2YW5jZWQsIGZpbmlzaGVkOiBmYWxzZSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZVF1YXJ0ZXIoc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSk6IHZvaWQge1xuICBjb25zdCBtcGMgPSBzdGF0ZS5zY2VuYXJpby5tcGM7XG4gIGNvbnN0IHRvdGFsSW1wYWN0ID0gY29tcHV0ZVRvdGFsR2RwSW1wYWN0KHN0YXRlLmRlbHRhRywgc3RhdGUuZGVsdGFULCBtcGMpO1xuICBjb25zdCBlbmRpbmdHZHAgPSBNYXRoLnJvdW5kKChzdGF0ZS5zdGFydGluZ0dkcCArIHRvdGFsSW1wYWN0KSAqIDEwKSAvIDEwO1xuICBjb25zdCBzdGFydGluZ0dhcCA9IE1hdGgucm91bmQoKHN0YXRlLnN0YXJ0aW5nR2RwIC0gc3RhdGUucG90ZW50aWFsR2RwKSAqIDEwKSAvIDEwO1xuICBjb25zdCBlbmRpbmdHYXAgPSBNYXRoLnJvdW5kKChlbmRpbmdHZHAgLSBzdGF0ZS5wb3RlbnRpYWxHZHApICogMTApIC8gMTA7XG4gIGNvbnN0IGFic0Vycm9yID0gTWF0aC5hYnMoZW5kaW5nR2FwKTtcblxuICBjb25zdCBwcmV2UmF0aW5nID0gc3RhdGUuY3JlZGl0UmF0aW5nO1xuICBjb25zdCBpbnRlcmVzdCA9IGNvbXB1dGVRdWFydGVybHlJbnRlcmVzdChzdGF0ZS5uYXRpb25hbERlYnQsIHN0YXRlLmJvbmRZaWVsZCk7XG4gIGNvbnN0IGRlZmljaXQgPSBzdGF0ZS5kZWx0YUcgLSBzdGF0ZS5kZWx0YVQgKyBpbnRlcmVzdDtcbiAgY29uc3QgbmV4dERlYnQgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHN0YXRlLm5hdGlvbmFsRGVidCArIGRlZmljaXQpKTtcbiAgY29uc3QgbmV4dERlYnRUb0dkcCA9IE1hdGgucm91bmQoKG5leHREZWJ0IC8gTWF0aC5tYXgoNDAwLCBlbmRpbmdHZHApKSAqIDEwMDApIC8gMTA7XG4gIGNvbnN0IHsgcmF0aW5nOiBuZXh0UmF0aW5nLCBib25kWWllbGQ6IG5leHRZaWVsZCB9ID0gZXZhbHVhdGVDcmVkaXRSYXRpbmcobmV4dERlYnRUb0dkcCk7XG5cbiAgY29uc3QgZXZlbnRzOiBGaXNjYWxFdmVudE5vdGljZVtdID0gW107XG4gIGxldCBhcHByb3ZhbERlbHRhID0gMDtcblxuICAvLyAxLiBPdXRwdXQgR2FwIEFjY3VyYWN5ICYgVW5yZXN0IEV2YWx1YXRpb25cbiAgaWYgKGFic0Vycm9yIDw9IDUpIHtcbiAgICBhcHByb3ZhbERlbHRhICs9IDg7XG4gICAgc3RhdGUuY29uc2VjdXRpdmVSZWNlc3Npb24gPSAwO1xuICAgIHN0YXRlLmNvbnNlY3V0aXZlSW5mbGF0aW9uID0gMDtcbiAgICBldmVudHMucHVzaCh7XG4gICAgICBpZDogJ3ByZWNpc2lvbicsXG4gICAgICB0aXRsZTogJ0J1bGxzZXllIEVxdWlsaWJyaXVtJyxcbiAgICAgIGRldGFpbDogYENsb3NlZCB0aGUgb3V0cHV0IGdhcCB3aXRoaW4gJCR7YWJzRXJyb3IudG9GaXhlZCgxKX1CIG9mIFBvdGVudGlhbCBHRFAgKCs4JSBBcHByb3ZhbCkuYCxcbiAgICAgIHNldmVyaXR5OiAncG9zaXRpdmUnLFxuICAgIH0pO1xuICB9IGVsc2UgaWYgKGFic0Vycm9yIDw9IDE1KSB7XG4gICAgYXBwcm92YWxEZWx0YSArPSAzO1xuICAgIHN0YXRlLmNvbnNlY3V0aXZlUmVjZXNzaW9uID0gMDtcbiAgICBzdGF0ZS5jb25zZWN1dGl2ZUluZmxhdGlvbiA9IDA7XG4gIH0gZWxzZSBpZiAoZW5kaW5nR2FwIDwgLTE1KSB7XG4gICAgc3RhdGUuY29uc2VjdXRpdmVSZWNlc3Npb24gKz0gMTtcbiAgICBzdGF0ZS5jb25zZWN1dGl2ZUluZmxhdGlvbiA9IDA7XG4gICAgY29uc3QgcGVuID0gTWF0aC5taW4oMjAsIE1hdGgucm91bmQoOCArIChhYnNFcnJvciAtIDE1KSAqIDAuMjUpKTtcbiAgICBhcHByb3ZhbERlbHRhIC09IHBlbjtcbiAgICBpZiAoc3RhdGUuY29uc2VjdXRpdmVSZWNlc3Npb24gPj0gMikge1xuICAgICAgYXBwcm92YWxEZWx0YSAtPSA4O1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICBpZDogJ3N0cmlrZXMnLFxuICAgICAgICB0aXRsZTogJ05hdGlvbmFsIExhYm9yIFN0cmlrZXMnLFxuICAgICAgICBkZXRhaWw6IGBQcm9sb25nZWQgcmVjZXNzaW9uICgke3N0YXRlLmNvbnNlY3V0aXZlUmVjZXNzaW9ufSBxdWFydGVycykgc3BhcmtlZCBuYXRpb253aWRlIHdhbGtvdXRzICgtJHtwZW4gKyA4fSUgQXBwcm92YWwpLmAsXG4gICAgICAgIHNldmVyaXR5OiAnZGFuZ2VyJyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBldmVudHMucHVzaCh7XG4gICAgICAgIGlkOiAndW5lbXBsb3ltZW50JyxcbiAgICAgICAgdGl0bGU6ICdSaXNpbmcgVW5lbXBsb3ltZW50JyxcbiAgICAgICAgZGV0YWlsOiBgRWNvbm9teSBzdGF5ZWQgJCR7YWJzRXJyb3IudG9GaXhlZCgwKX1CIGJlbG93IHBvdGVudGlhbCwgaHVydGluZyBqb2JzICgtJHtwZW59JSBBcHByb3ZhbCkuYCxcbiAgICAgICAgc2V2ZXJpdHk6ICd3YXJuaW5nJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS5jb25zZWN1dGl2ZUluZmxhdGlvbiArPSAxO1xuICAgIHN0YXRlLmNvbnNlY3V0aXZlUmVjZXNzaW9uID0gMDtcbiAgICBjb25zdCBwZW4gPSBNYXRoLm1pbigyMCwgTWF0aC5yb3VuZCg4ICsgKGFic0Vycm9yIC0gMTUpICogMC4yNSkpO1xuICAgIGFwcHJvdmFsRGVsdGEgLT0gcGVuO1xuICAgIGlmIChzdGF0ZS5jb25zZWN1dGl2ZUluZmxhdGlvbiA+PSAyKSB7XG4gICAgICBhcHByb3ZhbERlbHRhIC09IDg7XG4gICAgICBldmVudHMucHVzaCh7XG4gICAgICAgIGlkOiAndW5yZXN0JyxcbiAgICAgICAgdGl0bGU6ICdDb3N0LW9mLUxpdmluZyBVbnJlc3QnLFxuICAgICAgICBkZXRhaWw6IGBCYWNrLXRvLWJhY2sgb3ZlcmhlYXRpbmcgZXJvZGVkIGhvdXNlaG9sZCB3YWdlcyAoLSR7cGVuICsgOH0lIEFwcHJvdmFsKS5gLFxuICAgICAgICBzZXZlcml0eTogJ2RhbmdlcicsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICBpZDogJ2luZmxhdGlvbicsXG4gICAgICAgIHRpdGxlOiAnUHJpY2UgT3ZlcmhlYXRpbmcnLFxuICAgICAgICBkZXRhaWw6IGBPdXRwdXQgcmFuICQke2Fic0Vycm9yLnRvRml4ZWQoMCl9QiBhYm92ZSBwb3RlbnRpYWwsIGFjY2VsZXJhdGluZyBpbmZsYXRpb24gKC0ke3Blbn0lIEFwcHJvdmFsKS5gLFxuICAgICAgICBzZXZlcml0eTogJ3dhcm5pbmcnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gMi4gQ3JlZGl0IFJhdGluZyBDaGFuZ2VzICYgQm9uZCBJbnRlcmVzdCBTcGlyYWxcbiAgaWYgKHJhdGluZ1JhbmsobmV4dFJhdGluZykgPCByYXRpbmdSYW5rKHByZXZSYXRpbmcpKSB7XG4gICAgYXBwcm92YWxEZWx0YSAtPSAxMDtcbiAgICBldmVudHMucHVzaCh7XG4gICAgICBpZDogJ2Rvd25ncmFkZScsXG4gICAgICB0aXRsZTogYENyZWRpdCBEb3duZ3JhZGU6ICR7cHJldlJhdGluZ30gXHUyMTkyICR7bmV4dFJhdGluZ31gLFxuICAgICAgZGV0YWlsOiBgRGVidCBoaXQgJHtuZXh0RGVidFRvR2RwLnRvRml4ZWQoMSl9JSBvZiBHRFAuIEJvbmQgeWllbGRzIHNwaWtlZCB0byAke25leHRZaWVsZC50b0ZpeGVkKDEpfSUhYCxcbiAgICAgIHNldmVyaXR5OiAnZGFuZ2VyJyxcbiAgICB9KTtcbiAgfSBlbHNlIGlmIChyYXRpbmdSYW5rKG5leHRSYXRpbmcpID4gcmF0aW5nUmFuayhwcmV2UmF0aW5nKSkge1xuICAgIGFwcHJvdmFsRGVsdGEgKz0gNTtcbiAgICBldmVudHMucHVzaCh7XG4gICAgICBpZDogJ3VwZ3JhZGUnLFxuICAgICAgdGl0bGU6IGBDcmVkaXQgVXBncmFkZTogJHtwcmV2UmF0aW5nfSBcdTIxOTIgJHtuZXh0UmF0aW5nfWAsXG4gICAgICBkZXRhaWw6IGBGaXNjYWwgZGlzY2lwbGluZSBsb3dlcmVkIGJvcnJvd2luZyBjb3N0cyB0byAke25leHRZaWVsZC50b0ZpeGVkKDEpfSUgKCs1JSBBcHByb3ZhbCkuYCxcbiAgICAgIHNldmVyaXR5OiAncG9zaXRpdmUnLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gMy4gSGFyc2ggQXVzdGVyaXR5IC8gQ2FwaXRhbCBGbGlnaHQgQ2hlY2tcbiAgaWYgKHN0YXRlLmRlbHRhRyA8PSAtMzUgfHwgc3RhdGUuZGVsdGFUID49IDM1KSB7XG4gICAgYXBwcm92YWxEZWx0YSAtPSA2O1xuICAgIGlmIChuZXh0UmF0aW5nID09PSAnQkJCJyB8fCBuZXh0UmF0aW5nID09PSAnSlVOSycpIHtcbiAgICAgIGFwcHJvdmFsRGVsdGEgLT0gNDtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgaWQ6ICdjYXBpdGFsX2ZsaWdodCcsXG4gICAgICAgIHRpdGxlOiAnQXVzdGVyaXR5IEJhY2tsYXNoICYgQ2FwaXRhbCBGbGlnaHQnLFxuICAgICAgICBkZXRhaWw6ICdTdGVlcCBmaXNjYWwgc2hvY2sgdW5kZXIgd2VhayBjcmVkaXQgc3Bvb2tlZCBpbnZlc3RvcnMgYW5kIHZvdGVycyAoLTEwJSBBcHByb3ZhbCkuJyxcbiAgICAgICAgc2V2ZXJpdHk6ICdkYW5nZXInLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgaWQ6ICdhdXN0ZXJpdHknLFxuICAgICAgICB0aXRsZTogJ1B1YmxpYyBBdXN0ZXJpdHkgUHVzaGJhY2snLFxuICAgICAgICBkZXRhaWw6ICdBYnJ1cHQgYnVkZ2V0IGN1dHMgb3Igc3RlZXAgdGF4IGhpa2VzIHN0cmFpbmVkIGhvdXNlaG9sZCBjb25maWRlbmNlICgtNiUgQXBwcm92YWwpLicsXG4gICAgICAgIHNldmVyaXR5OiAnd2FybmluZycsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyA0LiBCYWxhbmNlZCBCdWRnZXQgTXVsdGlwbGllciBBY2NsYWltXG4gIGlmIChzdGF0ZS5kZWx0YUcgPj0gMTAgJiYgc3RhdGUuZGVsdGFUID49IDEwICYmIE1hdGguYWJzKHN0YXRlLmRlbHRhRyAtIHN0YXRlLmRlbHRhVCkgPD0gNSAmJiBhYnNFcnJvciA8PSAxNSkge1xuICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgIGlkOiAnYmFsYW5jZWRfYnVkZ2V0JyxcbiAgICAgIHRpdGxlOiAnQmFsYW5jZWQtQnVkZ2V0IE11bHRpcGxpZXIgTWFzdGVyeScsXG4gICAgICBkZXRhaWw6ICdFeHBhbmRlZCBHRFAgd2l0aCBuZWFyLXplcm8gbmV0IGRlZmljaXQhICgrMTIwIEJvbnVzIFBvaW50cyknLFxuICAgICAgc2V2ZXJpdHk6ICdwb3NpdGl2ZScsXG4gICAgfSk7XG4gIH1cblxuICAvLyBVcGRhdGUgY29yZSBzdGF0ZVxuICBzdGF0ZS5jdXJyZW50R2RwID0gZW5kaW5nR2RwO1xuICBzdGF0ZS5jYXNjYWRlRGlzcGxheWVkR2RwID0gZW5kaW5nR2RwO1xuICBzdGF0ZS5uYXRpb25hbERlYnQgPSBuZXh0RGVidDtcbiAgc3RhdGUuZGVidFRvR2RwID0gbmV4dERlYnRUb0dkcDtcbiAgc3RhdGUuY3JlZGl0UmF0aW5nID0gbmV4dFJhdGluZztcbiAgc3RhdGUuYm9uZFlpZWxkID0gbmV4dFlpZWxkO1xuICBzdGF0ZS5xdWFydGVybHlJbnRlcmVzdCA9IGNvbXB1dGVRdWFydGVybHlJbnRlcmVzdChuZXh0RGVidCwgbmV4dFlpZWxkKTtcbiAgc3RhdGUuYXBwcm92YWwgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoc3RhdGUuYXBwcm92YWwgKyBhcHByb3ZhbERlbHRhKSkpO1xuXG4gIC8vIFF1YXJ0ZXIgR3JhZGUgJiBTY29yZVxuICBsZXQgZ3JhZGU6IFF1YXJ0ZXJSZWNvcmRbJ2dyYWRlJ10gPSAnRCc7XG4gIGxldCBiYXNlUG9pbnRzID0gODA7XG4gIGlmIChhYnNFcnJvciA8PSA0ICYmIG5leHRSYXRpbmcgIT09ICdKVU5LJykge1xuICAgIGdyYWRlID0gJ1MnO1xuICAgIGJhc2VQb2ludHMgPSA0MDA7XG4gIH0gZWxzZSBpZiAoYWJzRXJyb3IgPD0gMTApIHtcbiAgICBncmFkZSA9ICdBJztcbiAgICBiYXNlUG9pbnRzID0gMzEwO1xuICB9IGVsc2UgaWYgKGFic0Vycm9yIDw9IDIwKSB7XG4gICAgZ3JhZGUgPSAnQic7XG4gICAgYmFzZVBvaW50cyA9IDIyMDtcbiAgfSBlbHNlIGlmIChhYnNFcnJvciA8PSAzNSkge1xuICAgIGdyYWRlID0gJ0MnO1xuICAgIGJhc2VQb2ludHMgPSAxNDA7XG4gIH1cblxuICBjb25zdCBjcmVkaXRCb251cyA9IHJhdGluZ1JhbmsobmV4dFJhdGluZykgKiAzNTtcbiAgY29uc3QgbWFudWFsQm9udXMgPSAhc3RhdGUuY2FsY0FpZEVuYWJsZWQgJiYgYWJzRXJyb3IgPD0gMTIgPyAxMDAgOiAwO1xuICBjb25zdCBiYWxhbmNlZEJvbnVzID1cbiAgICBzdGF0ZS5kZWx0YUcgPj0gMTAgJiYgc3RhdGUuZGVsdGFUID49IDEwICYmIE1hdGguYWJzKHN0YXRlLmRlbHRhRyAtIHN0YXRlLmRlbHRhVCkgPD0gNSAmJiBhYnNFcnJvciA8PSAxNVxuICAgICAgPyAxMjBcbiAgICAgIDogMDtcbiAgY29uc3QgcG9pbnRzRWFybmVkID0gYmFzZVBvaW50cyArIGNyZWRpdEJvbnVzICsgbWFudWFsQm9udXMgKyBiYWxhbmNlZEJvbnVzO1xuICBzdGF0ZS5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG4gIGlmIChzdGF0ZS5zY29yZSA+IHN0YXRlLmhpZ2hTY29yZSkge1xuICAgIHN0YXRlLmhpZ2hTY29yZSA9IHN0YXRlLnNjb3JlO1xuICB9XG5cbiAgY29uc3QgcmVjb3JkOiBRdWFydGVyUmVjb3JkID0ge1xuICAgIHF1YXJ0ZXI6IHN0YXRlLnF1YXJ0ZXIsXG4gICAgc2NlbmFyaW9UaXRsZTogc3RhdGUuc2NlbmFyaW8udGl0bGUsXG4gICAgbXBjLFxuICAgIHBvdGVudGlhbEdkcDogc3RhdGUucG90ZW50aWFsR2RwLFxuICAgIHN0YXJ0aW5nR2RwOiBzdGF0ZS5zdGFydGluZ0dkcCxcbiAgICBlbmRpbmdHZHAsXG4gICAgc3RhcnRpbmdHYXAsXG4gICAgZW5kaW5nR2FwLFxuICAgIGRlbHRhRzogc3RhdGUuZGVsdGFHLFxuICAgIGRlbHRhVDogc3RhdGUuZGVsdGFULFxuICAgIHRvdGFsTXVsdGlwbGllckltcGFjdDogTWF0aC5yb3VuZCh0b3RhbEltcGFjdCAqIDEwKSAvIDEwLFxuICAgIHF1YXJ0ZXJseUludGVyZXN0OiBpbnRlcmVzdCxcbiAgICBkZWZpY2l0LFxuICAgIGRlYnRBZnRlcjogbmV4dERlYnQsXG4gICAgZGVidFRvR2RwQWZ0ZXI6IG5leHREZWJ0VG9HZHAsXG4gICAgY3JlZGl0UmF0aW5nQWZ0ZXI6IG5leHRSYXRpbmcsXG4gICAgYXBwcm92YWxBZnRlcjogc3RhdGUuYXBwcm92YWwsXG4gICAgZ3JhZGUsXG4gICAgcG9pbnRzRWFybmVkLFxuICAgIGV2ZW50cyxcbiAgfTtcblxuICBzdGF0ZS5oaXN0b3J5LnB1c2gocmVjb3JkKTtcbiAgc3RhdGUuZGVidEN1cnZlLnB1c2goe1xuICAgIHF1YXJ0ZXI6IHN0YXRlLnF1YXJ0ZXIsXG4gICAgZGVidFRvR2RwOiBuZXh0RGVidFRvR2RwLFxuICAgIHJhdGluZzogbmV4dFJhdGluZyxcbiAgfSk7XG4gIHN0YXRlLmxhc3RFdmVudHMgPSBldmVudHM7XG4gIHN0YXRlLmxhc3RRdWFydGVyUmVjb3JkID0gcmVjb3JkO1xuICBzdGF0ZS5waGFzZSA9ICdyZXNvbHZlZCc7XG5cbiAgLy8gQ2hlY2sgaW1tZWRpYXRlIGxvc3MgY29uZGl0aW9uc1xuICBpZiAoc3RhdGUuYXBwcm92YWwgPD0gMCkge1xuICAgIGZpbmFsaXplR2FtZShzdGF0ZSwgZmFsc2UsICdWb3RlIG9mIE5vIENvbmZpZGVuY2U6IENpdGl6ZW4gYXBwcm92YWwgY29sbGFwc2VkIHRvIDAlLicpO1xuICB9IGVsc2UgaWYgKHN0YXRlLmRlYnRUb0dkcCA+PSBERUZBVUxUX0RFQlRfVE9fR0RQKSB7XG4gICAgZmluYWxpemVHYW1lKFxuICAgICAgc3RhdGUsXG4gICAgICBmYWxzZSxcbiAgICAgIGBTb3ZlcmVpZ24gRGVidCBEZWZhdWx0OiBEZWJ0LXRvLUdEUCBzcGlyYWxlZCB0byAke3N0YXRlLmRlYnRUb0dkcC50b0ZpeGVkKDEpfSUuYFxuICAgICk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFkdmFuY2VPckZpbmlzaChzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogYm9vbGVhbiB7XG4gIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzdGF0ZS5waGFzZSAhPT0gJ3Jlc29sdmVkJykgcmV0dXJuIGZhbHNlO1xuXG4gIGlmIChzdGF0ZS5tb2RlID09PSAnY2FtcGFpZ24nICYmIHN0YXRlLnF1YXJ0ZXIgPj0gc3RhdGUubWF4UXVhcnRlcnMpIHtcbiAgICBmaW5hbGl6ZUdhbWUoXG4gICAgICBzdGF0ZSxcbiAgICAgIHRydWUsXG4gICAgICBgQ29tcGxldGVkIHlvdXIgJHtzdGF0ZS5tYXhRdWFydGVyc30tcXVhcnRlciBwYXJsaWFtZW50YXJ5IG1hbmRhdGUgd2l0aCAke3N0YXRlLmNyZWRpdFJhdGluZ30gY3JlZGl0IGFuZCAke3N0YXRlLmFwcHJvdmFsfSUgYXBwcm92YWwuYFxuICAgICk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBiZWdpblF1YXJ0ZXIoc3RhdGUsIHN0YXRlLnF1YXJ0ZXIgKyAxKTtcbiAgcmV0dXJuIGZhbHNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZmluYWxpemVHYW1lKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUsIHZpY3Rvcnk6IGJvb2xlYW4sIHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gIHN0YXRlLnZpY3RvcnkgPSB2aWN0b3J5O1xuICBzdGF0ZS5lbmRSZWFzb24gPSByZWFzb247XG5cbiAgaWYgKCF2aWN0b3J5KSB7XG4gICAgc3RhdGUuZmluYWxHcmFkZSA9ICdGJztcbiAgICByZXR1cm47XG4gIH1cblxuICBjb25zdCBhdmdFcnJvciA9XG4gICAgc3RhdGUuaGlzdG9yeS5sZW5ndGggPiAwXG4gICAgICA/IHN0YXRlLmhpc3RvcnkucmVkdWNlKChhY2MsIHIpID0+IGFjYyArIE1hdGguYWJzKHIuZW5kaW5nR2FwKSwgMCkgLyBzdGF0ZS5oaXN0b3J5Lmxlbmd0aFxuICAgICAgOiA5OTtcblxuICBpZiAoYXZnRXJyb3IgPD0gNiAmJiAoc3RhdGUuY3JlZGl0UmF0aW5nID09PSAnQUFBJyB8fCBzdGF0ZS5jcmVkaXRSYXRpbmcgPT09ICdBQScpICYmIHN0YXRlLmFwcHJvdmFsID49IDc1KSB7XG4gICAgc3RhdGUuZmluYWxHcmFkZSA9ICdTJztcbiAgfSBlbHNlIGlmIChhdmdFcnJvciA8PSAxMiAmJiBzdGF0ZS5jcmVkaXRSYXRpbmcgIT09ICdKVU5LJyAmJiBzdGF0ZS5hcHByb3ZhbCA+PSA2MCkge1xuICAgIHN0YXRlLmZpbmFsR3JhZGUgPSAnQSc7XG4gIH0gZWxzZSBpZiAoYXZnRXJyb3IgPD0gMjAgJiYgc3RhdGUuYXBwcm92YWwgPj0gNDApIHtcbiAgICBzdGF0ZS5maW5hbEdyYWRlID0gJ0InO1xuICB9IGVsc2UgaWYgKGF2Z0Vycm9yIDw9IDMyKSB7XG4gICAgc3RhdGUuZmluYWxHcmFkZSA9ICdDJztcbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS5maW5hbEdyYWRlID0gJ0QnO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgY29tcHV0ZVF1YXJ0ZXJseUludGVyZXN0LFxuICBjb21wdXRlVG90YWxHZHBJbXBhY3QsXG4gIERFRkFVTFRfREVCVF9UT19HRFAsXG4gIGV2YWx1YXRlQ3JlZGl0UmF0aW5nLFxufSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBDcmVkaXRSYXRpbmcsIFNpbXVsYXRpb25TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmlwcGxlUmluZyB7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmZ1bmN0aW9uIHJhdGluZ0NvbG9yKHJhdGluZzogQ3JlZGl0UmF0aW5nKTogc3RyaW5nIHtcbiAgc3dpdGNoIChyYXRpbmcpIHtcbiAgICBjYXNlICdBQUEnOlxuICAgICAgcmV0dXJuICcjMTBiOTgxJztcbiAgICBjYXNlICdBQSc6XG4gICAgICByZXR1cm4gJyMzOGJkZjgnO1xuICAgIGNhc2UgJ0JCQic6XG4gICAgICByZXR1cm4gJyNmNTllMGInO1xuICAgIGNhc2UgJ0pVTksnOlxuICAgICAgcmV0dXJuICcjZWY0NDQ0JztcbiAgfVxufVxuXG5mdW5jdGlvbiBmb3JtYXRTaWduZWRCKHZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQodmFsICogMTApIC8gMTA7XG4gIGNvbnN0IHNpZ24gPSByb3VuZGVkID4gMCA/ICcrJyA6IHJvdW5kZWQgPCAwID8gJy0nIDogJyc7XG4gIHJldHVybiBgJHtzaWdufSQke01hdGguYWJzKHJvdW5kZWQpLnRvRml4ZWQoTWF0aC5hYnMocm91bmRlZCAlIDEpID4gMC4wNSA/IDEgOiAwKX1CYDtcbn1cblxuZXhwb3J0IGNsYXNzIERhc2hib2FyZFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDYwMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuXG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgYmVhbUFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBiZWFtVmVsb2NpdHkgPSAwO1xuICBwcml2YXRlIHJpcHBsZXM6IFJpcHBsZVJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogQW1iaWVudFBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1hZ2Uub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1hZ2Uuc3JjID0gJ2Fzc2V0cy9iZ190cmVhc3VyeS5qcGcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDEyLFxuICAgICAgICB2eTogLTAuMDA2IC0gTWF0aC5yYW5kb20oKSAqIDAuMDEsXG4gICAgICAgIHI6IDEgKyBNYXRoLnJhbmRvbSgpICogMS44LFxuICAgICAgICBhbHBoYTogMC4xMiArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgyODAsIE1hdGguZmxvb3IocmVjdC53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyMjAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gdztcbiAgICB0aGlzLmhlaWdodCA9IGg7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogdGhpcy5kcHIpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJSaXBwbGUoY29sb3I6IHN0cmluZywgbWF4UmFkaXVzID0gMTUwKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgcmFkaXVzOiAxNCxcbiAgICAgIG1heFJhZGl1cyxcbiAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgY29sb3IsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIsIHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICAvLyBUYXJnZXQgc2NhbGUgdGlsdCBhbmdsZSBiYXNlZCBvbiBHRFAgZ2FwIChvciBnZW50bGUgYnJlYXRoaW5nIHdhdmUgb24gdGl0bGUgc2NyZWVuKVxuICAgIGxldCB0YXJnZXRBbmdsZSA9IDA7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGFyZ2V0QW5nbGUgPSBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjkpICogMC4xNDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZGlzcGxheUdkcCA9XG4gICAgICAgIHN0YXRlLnBoYXNlID09PSAnY2FzY2FkaW5nJyA/IHN0YXRlLmNhc2NhZGVEaXNwbGF5ZWRHZHAgOiBzdGF0ZS5jdXJyZW50R2RwO1xuICAgICAgY29uc3QgZ2FwID0gZGlzcGxheUdkcCAtIHN0YXRlLnBvdGVudGlhbEdkcDtcbiAgICAgIC8vIE5lZ2F0aXZlIGdhcCB0aWx0cyBsZWZ0IChuZWdhdGl2ZSBhbmdsZSksIHBvc2l0aXZlIHRpbHRzIHJpZ2h0XG4gICAgICB0YXJnZXRBbmdsZSA9IE1hdGgubWF4KC0wLjI4LCBNYXRoLm1pbigwLjI4LCAoZ2FwIC8gOTApICogMC4yNikpO1xuICAgIH1cblxuICAgIC8vIFNwcmluZy1kYW1wZXIgcGh5c2ljcyBmb3IgdGFjdGlsZSBleGVjdXRpdmUgc2NhbGUgbW90aW9uXG4gICAgY29uc3Qgc3RpZmZuZXNzID0gMzY7XG4gICAgY29uc3QgZGFtcGluZyA9IDcuNTtcbiAgICBjb25zdCBhY2NlbCA9ICh0YXJnZXRBbmdsZSAtIHRoaXMuYmVhbUFuZ2xlKSAqIHN0aWZmbmVzcyAtIHRoaXMuYmVhbVZlbG9jaXR5ICogZGFtcGluZztcbiAgICB0aGlzLmJlYW1WZWxvY2l0eSArPSBhY2NlbCAqIGR0O1xuICAgIHRoaXMuYmVhbUFuZ2xlICs9IHRoaXMuYmVhbVZlbG9jaXR5ICogZHQ7XG5cbiAgICAvLyBVcGRhdGUgcmlwcGxlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICByLnJhZGl1cyArPSAoci5tYXhSYWRpdXMgLSByLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDQuNSkgKyBkdCAqIDI4O1xuICAgICAgci5hbHBoYSAtPSBkdCAqIDAuOTU7XG4gICAgICBpZiAoci5hbHBoYSA8PSAwLjAxKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgdGVsZW1ldHJ5IHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC55IDwgLTAuMDUpIHtcbiAgICAgICAgcC55ID0gMS4wNTtcbiAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChwLnggPCAtMC4wNSkgcC54ID0gMS4wNTtcbiAgICAgIGlmIChwLnggPiAxLjA1KSBwLnggPSAtMC4wNTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4LCB3LCBoKTtcblxuICAgIGNvbnN0IHBhZCA9IHcgPCA1MjAgPyAxMCA6IDE2O1xuICAgIGNvbnN0IGdhcFkgPSB3IDwgNTIwID8gMTAgOiAxNDtcbiAgICBjb25zdCB1cHBlckggPSBNYXRoLmZsb29yKChoIC0gcGFkICogMiAtIGdhcFkpICogMC41Nyk7XG4gICAgY29uc3QgbG93ZXJIID0gaCAtIHBhZCAqIDIgLSBnYXBZIC0gdXBwZXJIO1xuXG4gICAgdGhpcy5kcmF3RmlzY2FsU2NhbGVQYW5lbChjdHgsIHBhZCwgcGFkLCB3IC0gcGFkICogMiwgdXBwZXJILCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3RGVidEN1cnZlUGFuZWwoY3R4LCBwYWQsIHBhZCArIHVwcGVySCArIGdhcFksIHcgLSBwYWQgKiAyLCBsb3dlckgsIHN0YXRlKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwOTEwMTknO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWFnZS53aWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWFnZS53aWR0aCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCBjYW52YXNBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkdyA9IHc7XG4gICAgICBsZXQgZGggPSBoO1xuICAgICAgbGV0IGR4ID0gMDtcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAoY2FudmFzQXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRoID0gdyAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHkgPSAoaCAtIGRoKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGR3ID0gaCAqIGltZ0FzcGVjdDtcbiAgICAgICAgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGV4ZWN1dGl2ZSBibHVlcHJpbnQgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjA0NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA0MDtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkgKyAwLjUpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5ICsgMC41KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IGZsb2F0aW5nIGR1c3QvZGF0YSBtb3Rlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDUyLCAyMTEsIDE1MywgJHtwLmFscGhhfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLnggKiB3LCBwLnkgKiBoLCBwLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYW5lbEZyYW1lKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMywgMjIsIDM0LCAwLjg0KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB3LCBoLCAxMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Zpc2NhbFNjYWxlUGFuZWwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHN0YXRlOiBTaW11bGF0aW9uU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5kcmF3UGFuZWxGcmFtZShjdHgsIHgsIHksIHcsIGgpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHcgPCA1MjAgfHwgaCA8IDIzMDtcbiAgICBjb25zdCBkaXNwbGF5R2RwID1cbiAgICAgIHN0YXRlLnBoYXNlID09PSAnY2FzY2FkaW5nJyA/IHN0YXRlLmNhc2NhZGVEaXNwbGF5ZWRHZHAgOiBzdGF0ZS5jdXJyZW50R2RwO1xuICAgIGNvbnN0IGdhcCA9IGRpc3BsYXlHZHAgLSBzdGF0ZS5wb3RlbnRpYWxHZHA7XG4gICAgY29uc3QgYWJzR2FwID0gTWF0aC5hYnMoZ2FwKTtcblxuICAgIGNvbnN0IHN0YXR1c0NvbG9yID1cbiAgICAgIGFic0dhcCA8PSA1ID8gJyMxMGI5ODEnIDogZ2FwIDwgMCA/ICcjMzhiZGY4JyA6ICcjZjU5ZTBiJztcbiAgICBjb25zdCBnYXBMYWJlbCA9XG4gICAgICBhYnNHYXAgPD0gNVxuICAgICAgICA/ICdFUVVJTElCUklVTSdcbiAgICAgICAgOiBnYXAgPCAwXG4gICAgICAgICAgPyBgUkVDRVNTSU9OIEdBUCAke2Zvcm1hdFNpZ25lZEIoZ2FwKX1gXG4gICAgICAgICAgOiBgSU5GTEFUSU9OIEdBUCAke2Zvcm1hdFNpZ25lZEIoZ2FwKX1gO1xuXG4gICAgLy8gUGFuZWwgSGVhZGVyXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxM31weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnRklTQ0FMLVNUSU1VTFVTIEVRVUlMSUJSSVVNIFNDQUxFJywgeCArIDE0LCB5ICsgMTkpO1xuXG4gICAgLy8gU3RhdHVzIHBpbGwgb24gcmlnaHRcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxMn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCBwaWxsVyA9IE1hdGgubWluKHcgKiAwLjU0LCBjdHgubWVhc3VyZVRleHQoZ2FwTGFiZWwpLndpZHRoICsgMjApO1xuICAgIGNvbnN0IHBpbGxYID0geCArIHcgLSBwaWxsVyAtIDEyO1xuICAgIGNvbnN0IHBpbGxZID0geSArIDg7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGAke3N0YXR1c0NvbG9yfTIyYDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgJHtzdGF0dXNDb2xvcn04OGA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBwaWxsWCwgcGlsbFksIHBpbGxXLCAyMiwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gc3RhdHVzQ29sb3I7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChnYXBMYWJlbCwgcGlsbFggKyBwaWxsVyAvIDIsIHBpbGxZICsgMTEuNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFNjYWxlIGNlbnRlciAmIGdlb21ldHJ5XG4gICAgY29uc3Qgc2hvd0Nhc2NhZGUgPVxuICAgICAgKHN0YXRlLnBoYXNlID09PSAnY2FzY2FkaW5nJyB8fCBzdGF0ZS5waGFzZSA9PT0gJ3Jlc29sdmVkJykgJiZcbiAgICAgIHN0YXRlLmNhc2NhZGVSb3VuZHMubGVuZ3RoID4gMDtcbiAgICBjb25zdCBjeCA9IHNob3dDYXNjYWRlICYmIHcgPiA1NDAgPyB4ICsgdyAqIDAuMzQgOiB4ICsgdyAqIDAuNTtcbiAgICBjb25zdCBtZXRlclJlc2VydmUgPSBjb21wYWN0ID8gMzggOiA1MjtcbiAgICBjb25zdCBwaXZvdFkgPSB5ICsgMzQgKyAoaCAtIDM0IC0gbWV0ZXJSZXNlcnZlKSAqIChjb21wYWN0ID8gMC4zNCA6IDAuNDQpO1xuICAgIGNvbnN0IGJlYW1IYWxmID0gTWF0aC5taW4oY29tcGFjdCA/IDc4IDogMTIwLCAoc2hvd0Nhc2NhZGUgJiYgdyA+IDU0MCA/IHcgKiAwLjI3IDogdyAqIDAuMzYpKTtcblxuICAgIC8vIFJpcHBsZXMgYXJvdW5kIGZ1bGNydW1cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpcHBsZXMpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCByLmFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgcGl2b3RZLCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRXF1aWxpYnJpdW0gaGFsbyBiZWhpbmQgZnVsY3J1bVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZ2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgcGl2b3RZLCA0LCBjeCwgcGl2b3RZLCBiZWFtSGFsZiAqIDAuOTUpO1xuICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsIGAke3N0YXR1c0NvbG9yfTMzYCk7XG4gICAgZ2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTYsIDE4NSwgMTI5LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBwaXZvdFksIGJlYW1IYWxmICogMC45NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBWZXJ0aWNhbCBwaWxsYXIgJiBiYXNlXG4gICAgY29uc3QgYmFzZVkgPSB5ICsgaCAtIG1ldGVyUmVzZXJ2ZSAtIDEwO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzM0MTU1JztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCwgcGl2b3RZKTtcbiAgICBjdHgubGluZVRvKGN4LCBiYXNlWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gMzQsIGJhc2VZIC0gNiwgNjgsIDEwLCA0KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJlZmVyZW5jZSBsZXZlbCBob3Jpem9uIGxpbmVcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggLSBiZWFtSGFsZiAtIDE2LCBwaXZvdFkpO1xuICAgIGN0eC5saW5lVG8oY3ggKyBiZWFtSGFsZiArIDE2LCBwaXZvdFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gVGlsdGluZyBiZWFtIGVuZHBvaW50c1xuICAgIGNvbnN0IGNvc0EgPSBNYXRoLmNvcyh0aGlzLmJlYW1BbmdsZSk7XG4gICAgY29uc3Qgc2luQSA9IE1hdGguc2luKHRoaXMuYmVhbUFuZ2xlKTtcbiAgICBjb25zdCBseCA9IGN4IC0gYmVhbUhhbGYgKiBjb3NBO1xuICAgIGNvbnN0IGx5ID0gcGl2b3RZIC0gYmVhbUhhbGYgKiBzaW5BO1xuICAgIGNvbnN0IHJ4ID0gY3ggKyBiZWFtSGFsZiAqIGNvc0E7XG4gICAgY29uc3QgcnkgPSBwaXZvdFkgKyBiZWFtSGFsZiAqIHNpbkE7XG5cbiAgICAvLyBCZWFtIHNoYWRvdy9nbG93XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdHVzQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gc3RhdHVzQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhseCwgbHkpO1xuICAgIGN0eC5saW5lVG8ocngsIHJ5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gSGFuZ2luZyBwYW5zXG4gICAgY29uc3QgcGFuRHJvcCA9IGNvbXBhY3QgPyAzMCA6IDM4O1xuICAgIGNvbnN0IHBhblcgPSBjb21wYWN0ID8gNTggOiA3NjtcbiAgICB0aGlzLmRyYXdTY2FsZVBhbihcbiAgICAgIGN0eCxcbiAgICAgIGx4LFxuICAgICAgbHksXG4gICAgICBwYW5Ecm9wLFxuICAgICAgcGFuVyxcbiAgICAgICdDVVJSRU5UIEdEUCcsXG4gICAgICBgJCR7TWF0aC5yb3VuZChkaXNwbGF5R2RwKX1CYCxcbiAgICAgIHN0YXR1c0NvbG9yLFxuICAgICAgY29tcGFjdFxuICAgICk7XG4gICAgdGhpcy5kcmF3U2NhbGVQYW4oXG4gICAgICBjdHgsXG4gICAgICByeCxcbiAgICAgIHJ5LFxuICAgICAgcGFuRHJvcCxcbiAgICAgIHBhblcsXG4gICAgICAnUE9URU5USUFMJyxcbiAgICAgIGAkJHtNYXRoLnJvdW5kKHN0YXRlLnBvdGVudGlhbEdkcCl9QmAsXG4gICAgICAnI2ZiYmYyNCcsXG4gICAgICBjb21wYWN0XG4gICAgKTtcblxuICAgIC8vIEZ1bGNydW0gamV3ZWxcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXR1c0NvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIHBpdm90WSwgOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0YXR1c0NvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBwaXZvdFksIDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDYXNjYWRlIFdhdGVyZmFsbCBwYW5lbCBvbiByaWdodCBoYWxmICh3aGVuIGNhc2NhZGluZy9yZXNvbHZlZCBvbiB3aWRlIGVub3VnaCBjYW52YXMpXG4gICAgaWYgKHNob3dDYXNjYWRlICYmIHcgPiA1NDApIHtcbiAgICAgIHRoaXMuZHJhd0Nhc2NhZGVXYXRlcmZhbGwoXG4gICAgICAgIGN0eCxcbiAgICAgICAgeCArIHcgKiAwLjYyLFxuICAgICAgICB5ICsgNDIsXG4gICAgICAgIHcgKiAwLjM1LFxuICAgICAgICBoIC0gNDIgLSBtZXRlclJlc2VydmUgLSA2LFxuICAgICAgICBzdGF0ZVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gaG9yaXpvbnRhbCBPdXRwdXQgR2FwIEdhdWdlIGJhclxuICAgIHRoaXMuZHJhd0dhcEdhdWdlKFxuICAgICAgY3R4LFxuICAgICAgeCArIDE2LFxuICAgICAgeSArIGggLSBtZXRlclJlc2VydmUgKyA2LFxuICAgICAgdyAtIDMyLFxuICAgICAgbWV0ZXJSZXNlcnZlIC0gMTQsXG4gICAgICBzdGF0ZSxcbiAgICAgIGRpc3BsYXlHZHAsXG4gICAgICBjb21wYWN0XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NjYWxlUGFuKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGFuY2hvclg6IG51bWJlcixcbiAgICBhbmNob3JZOiBudW1iZXIsXG4gICAgZHJvcDogbnVtYmVyLFxuICAgIHBhblc6IG51bWJlcixcbiAgICBsYWJlbDogc3RyaW5nLFxuICAgIHZhbHVlOiBzdHJpbmcsXG4gICAgYWNjZW50OiBzdHJpbmcsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwYW5ZID0gYW5jaG9yWSArIGRyb3A7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMDMsIDIxMywgMjI1LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhhbmNob3JYLCBhbmNob3JZKTtcbiAgICBjdHgubGluZVRvKGFuY2hvclggLSBwYW5XICogMC4zOCwgcGFuWSk7XG4gICAgY3R4Lm1vdmVUbyhhbmNob3JYLCBhbmNob3JZKTtcbiAgICBjdHgubGluZVRvKGFuY2hvclggKyBwYW5XICogMC4zOCwgcGFuWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2xvd2luZyB0cmF5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuOTIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGFuY2hvclggLSBwYW5XIC8gMiwgcGFuWSwgcGFuVywgY29tcGFjdCA/IDMyIDogMzgsIDcpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBhbmNob3JYLCBwYW5ZICsgKGNvbXBhY3QgPyAxMCA6IDEyKSk7XG5cbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTIgOiAxNH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmOGZhZmMnO1xuICAgIGN0eC5maWxsVGV4dCh2YWx1ZSwgYW5jaG9yWCwgcGFuWSArIChjb21wYWN0ID8gMjMgOiAyNykpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDYXNjYWRlV2F0ZXJmYWxsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltdWxhdGlvblN0YXRlXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDksIDE2LCAyNiwgMC43MiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgdywgaCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dChgTVVMVElQTElFUiBDQVNDQURFIChNUEMgJHtzdGF0ZS5zY2VuYXJpby5tcGMudG9GaXhlZCgyKX0pYCwgeCArIDEwLCB5ICsgOCk7XG5cbiAgICBjb25zdCByb3VuZHMgPSBzdGF0ZS5jYXNjYWRlUm91bmRzO1xuICAgIGNvbnN0IG1heEFicyA9IE1hdGgubWF4KFxuICAgICAgMTIsXG4gICAgICAuLi5yb3VuZHMubWFwKChyKSA9PiBNYXRoLmFicyhyLnRvdGFsRGVsdGEpKVxuICAgICk7XG5cbiAgICBjb25zdCByb3dBcmVhWSA9IHkgKyAyODtcbiAgICBjb25zdCByb3dIID0gTWF0aC5tYXgoMTgsIE1hdGguZmxvb3IoKGggLSAzNikgLyByb3VuZHMubGVuZ3RoKSk7XG4gICAgY29uc3QgYmFyU3RhcnRYID0geCArIDc2O1xuICAgIGNvbnN0IGJhck1heFcgPSBNYXRoLm1heCg0MCwgdyAtIDE0Mik7XG5cbiAgICByb3VuZHMuZm9yRWFjaCgociwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByeSA9IHJvd0FyZWFZICsgaWR4ICogcm93SDtcbiAgICAgIGNvbnN0IGlzUmVhY2hlZCA9XG4gICAgICAgIHN0YXRlLnBoYXNlID09PSAncmVzb2x2ZWQnIHx8IGlkeCA8PSBzdGF0ZS5jYXNjYWRlQWN0aXZlUm91bmQ7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9XG4gICAgICAgIHN0YXRlLnBoYXNlID09PSAnY2FzY2FkaW5nJyAmJiBpZHggPT09IHN0YXRlLmNhc2NhZGVBY3RpdmVSb3VuZDtcblxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNSZWFjaGVkID8gJyNlMmU4ZjAnIDogJyM0NzU1NjknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChyLmxhYmVsLCB4ICsgMTAsIHJ5ICsgcm93SCAqIDAuNSk7XG5cbiAgICAgIC8vIEJhciB0cmFja1xuICAgICAgY29uc3QgYmFyWSA9IHJ5ICsgcm93SCAqIDAuMjQ7XG4gICAgICBjb25zdCBiYXJIID0gTWF0aC5tYXgoOCwgcm93SCAqIDAuNTIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDMwLCA0MSwgNTksIDAuNzUpJztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYmFyU3RhcnRYLCBiYXJZLCBiYXJNYXhXLCBiYXJILCAzKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGlmIChpc1JlYWNoZWQpIHtcbiAgICAgICAgY29uc3QgcmF0aW8gPSBNYXRoLm1pbigxLCBNYXRoLmFicyhyLnRvdGFsRGVsdGEpIC8gbWF4QWJzKTtcbiAgICAgICAgY29uc3QgZmlsbFcgPSBNYXRoLm1heCgzLCByYXRpbyAqIGJhck1heFcpO1xuICAgICAgICBjb25zdCBjb2wgPSByLnRvdGFsRGVsdGEgPj0gMCA/ICcjMTBiOTgxJyA6ICcjZjU5ZTBiJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQWN0aXZlID8gJyMzNGQzOTknIDogY29sO1xuICAgICAgICBpZiAoaXNBY3RpdmUpIHtcbiAgICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2w7XG4gICAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJhclN0YXJ0WCwgYmFyWSwgZmlsbFcsIGJhckgsIDMpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzUmVhY2hlZFxuICAgICAgICA/IHIudG90YWxEZWx0YSA+PSAwXG4gICAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgICA6ICcjZmJiZjI0J1xuICAgICAgICA6ICcjNDc1NTY5JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICBpc1JlYWNoZWQgPyBmb3JtYXRTaWduZWRCKHIudG90YWxEZWx0YSkgOiAnLS0nLFxuICAgICAgICB4ICsgdyAtIDEwLFxuICAgICAgICByeSArIHJvd0ggKiAwLjVcbiAgICAgICk7XG4gICAgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2FwR2F1Z2UoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHN0YXRlOiBTaW11bGF0aW9uU3RhdGUsXG4gICAgZGlzcGxheUdkcDogbnVtYmVyLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdHJhY2tZID0geSArIGggKiAwLjQ1O1xuICAgIGNvbnN0IHRyYWNrSCA9IDEwO1xuICAgIGNvbnN0IG1heFJhbmdlID0gMTIwOyAvLyAtJDEyMEIgdG8gKyQxMjBCXG4gICAgY29uc3QgdG9YID0gKGdhcFZhbDogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoLW1heFJhbmdlLCBNYXRoLm1pbihtYXhSYW5nZSwgZ2FwVmFsKSk7XG4gICAgICByZXR1cm4geCArICgoY2xhbXBlZCArIG1heFJhbmdlKSAvIChtYXhSYW5nZSAqIDIpKSAqIHc7XG4gICAgfTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQmFja2dyb3VuZCBiYXJcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHRyYWNrWSAtIHRyYWNrSCAvIDIsIHcsIHRyYWNrSCwgNSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBFcXVpbGlicml1bSBzd2VldCBzcG90IChcdTAwQjEkNUIpXG4gICAgY29uc3QgZXFMZWZ0ID0gdG9YKC01KTtcbiAgICBjb25zdCBlcVJpZ2h0ID0gdG9YKDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNiwgMTg1LCAxMjksIDAuMzUpJztcbiAgICBjdHguZmlsbFJlY3QoZXFMZWZ0LCB0cmFja1kgLSB0cmFja0ggLyAyLCBlcVJpZ2h0IC0gZXFMZWZ0LCB0cmFja0gpO1xuXG4gICAgLy8gQ2VudGVyIDAgdGlja1xuICAgIGNvbnN0IHplcm9YID0gdG9YKDApO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMTBiOTgxJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh6ZXJvWCwgdHJhY2tZIC0gOSk7XG4gICAgY3R4LmxpbmVUbyh6ZXJvWCwgdHJhY2tZICsgOSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRm9yZWNhc3QgbWFya2VyIHdoZW4gcGxhbm5pbmcgJiBjYWxjQWlkRW5hYmxlZFxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5waGFzZSA9PT0gJ3BsYW5uaW5nJyAmJiBzdGF0ZS5jYWxjQWlkRW5hYmxlZCkge1xuICAgICAgY29uc3QgaW1wYWN0ID0gY29tcHV0ZVRvdGFsR2RwSW1wYWN0KHN0YXRlLmRlbHRhRywgc3RhdGUuZGVsdGFULCBzdGF0ZS5zY2VuYXJpby5tcGMpO1xuICAgICAgY29uc3QgcHJvakdhcCA9IHN0YXRlLnN0YXJ0aW5nR2RwICsgaW1wYWN0IC0gc3RhdGUucG90ZW50aWFsR2RwO1xuICAgICAgY29uc3QgcHJvalggPSB0b1gocHJvakdhcCk7XG4gICAgICBjb25zdCBjdXJyWCA9IHRvWChzdGF0ZS5zdGFydGluZ0dkcCAtIHN0YXRlLnBvdGVudGlhbEdkcCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC43NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3VyclgsIHRyYWNrWSk7XG4gICAgICBjdHgubGluZVRvKHByb2pYLCB0cmFja1kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzRkMzk5JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocHJvalgsIHRyYWNrWSAtIDEyKTtcbiAgICAgIGN0eC5saW5lVG8ocHJvalggLSA1LCB0cmFja1kgLSAxOSk7XG4gICAgICBjdHgubGluZVRvKHByb2pYICsgNSwgdHJhY2tZIC0gMTkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBDdXJyZW50IEdEUCBnYXAgbWFya2VyXG4gICAgY29uc3QgY3VyR2FwID0gZGlzcGxheUdkcCAtIHN0YXRlLnBvdGVudGlhbEdkcDtcbiAgICBjb25zdCBtYXJrZXJYID0gdG9YKGN1ckdhcCk7XG4gICAgY29uc3QgbWFya2VyQ29sb3IgPVxuICAgICAgTWF0aC5hYnMoY3VyR2FwKSA8PSA1ID8gJyMxMGI5ODEnIDogY3VyR2FwIDwgMCA/ICcjMzhiZGY4JyA6ICcjZjU5ZTBiJztcbiAgICBjdHguZmlsbFN0eWxlID0gbWFya2VyQ29sb3I7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gbWFya2VyQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKG1hcmtlclgsIHRyYWNrWSwgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gQXhpcyBsYWJlbHNcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Yic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCctJDEyMEIgUkVDRVNTSU9OJywgeCwgdHJhY2tZICsgOSk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzEwYjk4MSc7XG4gICAgY3R4LmZpbGxUZXh0KCcwQiBQT1RFTlRJQUwnLCB6ZXJvWCwgdHJhY2tZICsgOSk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNjQ3NDhiJztcbiAgICBjdHguZmlsbFRleHQoJyskMTIwQiBJTkZMQVRJT04nLCB4ICsgdywgdHJhY2tZICsgOSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlYnRDdXJ2ZVBhbmVsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltdWxhdGlvblN0YXRlXG4gICk6IHZvaWQge1xuICAgIHRoaXMuZHJhd1BhbmVsRnJhbWUoY3R4LCB4LCB5LCB3LCBoKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNTIwIHx8IGggPCAxODA7XG5cbiAgICAvLyBIZWFkZXIgcm93XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAuNSA6IDEzfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgY29tcGFjdCA/ICdERUJULVRPLUdEUCBDVVJWRScgOiAnTkFUSU9OQUwgREVCVC1UTy1HRFAgQ1VSVkUgJiBDUkVESVQgVElFUlMnLFxuICAgICAgeCArIDE0LFxuICAgICAgeSArIDE4XG4gICAgKTtcblxuICAgIGNvbnN0IGRlYnRTdW1tYXJ5ID0gY29tcGFjdFxuICAgICAgPyBgJCR7TWF0aC5yb3VuZChzdGF0ZS5uYXRpb25hbERlYnQpfUIgXHUwMEI3ICR7c3RhdGUuYm9uZFlpZWxkLnRvRml4ZWQoMSl9JSBcdTAwQjcgJCR7c3RhdGUucXVhcnRlcmx5SW50ZXJlc3R9Qi9RYFxuICAgICAgOiBgREVCVCAkJHtNYXRoLnJvdW5kKHN0YXRlLm5hdGlvbmFsRGVidCl9QiAgfCAgWUlFTEQgJHtzdGF0ZS5ib25kWWllbGQudG9GaXhlZCgxKX0lICB8ICBJTlQgJCR7c3RhdGUucXVhcnRlcmx5SW50ZXJlc3R9Qi9RYDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFN0eWxlID0gcmF0aW5nQ29sb3Ioc3RhdGUuY3JlZGl0UmF0aW5nKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFRleHQoZGVidFN1bW1hcnksIHggKyB3IC0gMTQsIHkgKyAxOCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGNvbnN0IHBsb3RYID0geCArIDQ2O1xuICAgIGNvbnN0IHBsb3RZID0geSArIDM0O1xuICAgIGNvbnN0IHBsb3RXID0gdyAtIDYyO1xuICAgIGNvbnN0IHBsb3RIID0gaCAtIDU4O1xuICAgIGlmIChwbG90VyA8IDYwIHx8IHBsb3RIIDwgNDApIHJldHVybjtcblxuICAgIGNvbnN0IG1pblkgPSA0MDtcbiAgICBjb25zdCBtYXhZID0gMTU1O1xuICAgIGNvbnN0IHRvUGxvdFkgPSAocGN0OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChtaW5ZLCBNYXRoLm1pbihtYXhZLCBwY3QpKTtcbiAgICAgIHJldHVybiBwbG90WSArIHBsb3RIIC0gKChjbGFtcGVkIC0gbWluWSkgLyAobWF4WSAtIG1pblkpKSAqIHBsb3RIO1xuICAgIH07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFNoYWRlZCBDcmVkaXQgVGllciBCYW5kc1xuICAgIGNvbnN0IGJhbmRzOiBBcnJheTx7IGxvOiBudW1iZXI7IGhpOiBudW1iZXI7IGZpbGw6IHN0cmluZzsgbGFiZWw6IHN0cmluZzsgY29sb3I6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsgbG86IDQwLCBoaTogODAsIGZpbGw6ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4wOCknLCBsYWJlbDogJ0FBQScsIGNvbG9yOiAnIzEwYjk4MScgfSxcbiAgICAgIHsgbG86IDgwLCBoaTogMTAwLCBmaWxsOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJywgbGFiZWw6ICdBQScsIGNvbG9yOiAnIzM4YmRmOCcgfSxcbiAgICAgIHsgbG86IDEwMCwgaGk6IDEyMCwgZmlsbDogJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjEwKScsIGxhYmVsOiAnQkJCJywgY29sb3I6ICcjZjU5ZTBiJyB9LFxuICAgICAgeyBsbzogMTIwLCBoaTogMTU1LCBmaWxsOiAncmdiYSgyMzksIDY4LCA2OCwgMC4xMiknLCBsYWJlbDogJ0pVTksnLCBjb2xvcjogJyNlZjQ0NDQnIH0sXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgYiBvZiBiYW5kcykge1xuICAgICAgY29uc3QgeVRvcCA9IHRvUGxvdFkoYi5oaSk7XG4gICAgICBjb25zdCB5Qm90ID0gdG9QbG90WShiLmxvKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiLmZpbGw7XG4gICAgICBjdHguZmlsbFJlY3QocGxvdFgsIHlUb3AsIHBsb3RXLCB5Qm90IC0geVRvcCk7XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCA5cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYCR7Yi5jb2xvcn1jY2A7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChiLmxhYmVsLCBwbG90WCArIHBsb3RXIC0gNiwgKHlUb3AgKyB5Qm90KSAqIDAuNSk7XG4gICAgfVxuXG4gICAgLy8gSG9yaXpvbnRhbCB0aHJlc2hvbGQgbGluZXMgJiBZLWF4aXMgbGFiZWxzXG4gICAgY29uc3QgdGlja3MgPSBbNjAsIDgwLCAxMDAsIDEyMCwgREVGQVVMVF9ERUJUX1RPX0dEUF07XG4gICAgZm9yIChjb25zdCB0IG9mIHRpY2tzKSB7XG4gICAgICBjb25zdCB0eSA9IHRvUGxvdFkodCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICB0ID09PSBERUZBVUxUX0RFQlRfVE9fR0RQXG4gICAgICAgICAgPyAncmdiYSgyMzksIDY4LCA2OCwgMC43KSdcbiAgICAgICAgICA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHQgPT09IERFRkFVTFRfREVCVF9UT19HRFAgPyAxLjQgOiAxO1xuICAgICAgaWYgKHQgPT09IERFRkFVTFRfREVCVF9UT19HRFApIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwbG90WCwgdHkpO1xuICAgICAgY3R4LmxpbmVUbyhwbG90WCArIHBsb3RXLCB0eSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHQgPT09IERFRkFVTFRfREVCVF9UT19HRFAgPyAnI2Y4NzE3MScgOiAnIzY0NzQ4Yic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHt0fSVgLCBwbG90WCAtIDYsIHR5KTtcbiAgICB9XG5cbiAgICAvLyBYLWF4aXMgZG9tYWluXG4gICAgY29uc3QgbWF4USA9IE1hdGgubWF4KFxuICAgICAgc3RhdGUubW9kZSA9PT0gJ2NhbXBhaWduJyA/IHN0YXRlLm1heFF1YXJ0ZXJzIDogOCxcbiAgICAgIHN0YXRlLnF1YXJ0ZXIgKyAxXG4gICAgKTtcbiAgICBjb25zdCB0b1Bsb3RYID0gKHE6IG51bWJlcikgPT4gcGxvdFggKyAocSAvIG1heFEpICogcGxvdFc7XG5cbiAgICAvLyBIaXN0b3JpY2FsIGRlYnQgY3VydmVcbiAgICBjb25zdCBwdHMgPSBzdGF0ZS5kZWJ0Q3VydmU7XG4gICAgaWYgKHB0cy5sZW5ndGggPiAwKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjQ1KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBwdHMuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBweCA9IHRvUGxvdFgocHQucXVhcnRlcik7XG4gICAgICAgIGNvbnN0IHB5ID0gdG9QbG90WShwdC5kZWJ0VG9HZHApO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAgIC8vIFByb2plY3RlZCBuZXh0IHF1YXJ0ZXIgZGFzaGVkIHNlZ21lbnQgZHVyaW5nIHBsYW5uaW5nXG4gICAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUucGhhc2UgPT09ICdwbGFubmluZycpIHtcbiAgICAgICAgY29uc3QgbGFzdCA9IHB0c1twdHMubGVuZ3RoIC0gMV07XG4gICAgICAgIGNvbnN0IGltcGFjdCA9IGNvbXB1dGVUb3RhbEdkcEltcGFjdChzdGF0ZS5kZWx0YUcsIHN0YXRlLmRlbHRhVCwgc3RhdGUuc2NlbmFyaW8ubXBjKTtcbiAgICAgICAgY29uc3QgcHJvakdkcCA9IE1hdGgubWF4KDQwMCwgc3RhdGUuc3RhcnRpbmdHZHAgKyBpbXBhY3QpO1xuICAgICAgICBjb25zdCBpbnRlcmVzdCA9IGNvbXB1dGVRdWFydGVybHlJbnRlcmVzdChzdGF0ZS5uYXRpb25hbERlYnQsIHN0YXRlLmJvbmRZaWVsZCk7XG4gICAgICAgIGNvbnN0IHByb2pEZWJ0ID0gTWF0aC5tYXgoMCwgc3RhdGUubmF0aW9uYWxEZWJ0ICsgc3RhdGUuZGVsdGFHIC0gc3RhdGUuZGVsdGFUICsgaW50ZXJlc3QpO1xuICAgICAgICBjb25zdCBwcm9qUGN0ID0gKHByb2pEZWJ0IC8gcHJvakdkcCkgKiAxMDA7XG4gICAgICAgIGNvbnN0IHByb2pSYXRpbmcgPSBldmFsdWF0ZUNyZWRpdFJhdGluZyhwcm9qUGN0KS5yYXRpbmc7XG4gICAgICAgIGNvbnN0IHBDb2wgPSByYXRpbmdDb2xvcihwcm9qUmF0aW5nKTtcblxuICAgICAgICBjb25zdCBseCA9IHRvUGxvdFgobGFzdC5xdWFydGVyKTtcbiAgICAgICAgY29uc3QgbHkgPSB0b1Bsb3RZKGxhc3QuZGVidFRvR2RwKTtcbiAgICAgICAgY29uc3QgbnggPSB0b1Bsb3RYKHN0YXRlLnF1YXJ0ZXIpO1xuICAgICAgICBjb25zdCBueSA9IHRvUGxvdFkocHJvalBjdCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcENvbDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8obHgsIGx5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhueCwgbnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcENvbDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhueCwgbnksIDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBwQ29sO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgXHUyMTkyICR7cHJvalBjdC50b0ZpeGVkKDEpfSVgLCBNYXRoLm1pbihwbG90WCArIHBsb3RXIC0gNTYsIG54ICsgNyksIG55IC0gMik7XG4gICAgICB9XG5cbiAgICAgIC8vIE5vZGVzXG4gICAgICBwdHMuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBweCA9IHRvUGxvdFgocHQucXVhcnRlcik7XG4gICAgICAgIGNvbnN0IHB5ID0gdG9QbG90WShwdC5kZWJ0VG9HZHApO1xuICAgICAgICBjb25zdCBjb2wgPSByYXRpbmdDb2xvcihwdC5yYXRpbmcpO1xuICAgICAgICBjb25zdCBpc0xhc3QgPSBpZHggPT09IHB0cy5sZW5ndGggLSAxO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gY29sO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCBpc0xhc3QgPyA1IDogMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGlmIChpc0xhc3QpIHtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFgtYXhpcyBxdWFydGVyIHRpY2tzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2NDc0OGInO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgZm9yIChsZXQgcSA9IDA7IHEgPD0gbWF4UTsgcSsrKSB7XG4gICAgICBpZiAobWF4USA+IDEwICYmIHEgJSAyICE9PSAwICYmIHEgIT09IG1heFEpIGNvbnRpbnVlO1xuICAgICAgY3R4LmZpbGxUZXh0KHEgPT09IDAgPyAnU1RBUlQnIDogYFEke3F9YCwgdG9QbG90WChxKSwgcGxvdFkgKyBwbG90SCArIDYpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWluKHIsIHcgLyAyLCBoIC8gMik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJhZGl1cywgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHJhZGl1cyk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJhZGl1cyk7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByYWRpdXMpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcmFkaXVzKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRmlzY2FsQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERhc2hib2FyZFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQge1xuICBhZHZhbmNlT3JGaW5pc2gsXG4gIGNvbXB1dGVRdWFydGVybHlJbnRlcmVzdCxcbiAgY29tcHV0ZVRvdGFsR2RwSW1wYWN0LFxuICBjcmVhdGVJbml0aWFsU3RhdGUsXG4gIExFVkVSX01BWCxcbiAgTEVWRVJfTUlOLFxuICBzcGVuZGluZ011bHRpcGxpZXIsXG4gIHN0YXJ0Q2FzY2FkZSxcbiAgc3RlcENhc2NhZGUsXG4gIHRheE11bHRpcGxpZXIsXG59IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhbWVNb2RlLCBTYXZlZFN0YXRzLCBTaW11bGF0aW9uU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RBVFNfS0VZID0gJ211bHRpcGxpZXJfbWFuZGF0ZV9zdGF0c192MSc7XG5cbmNvbnN0IERFRkFVTFRfU1RBVFM6IFNhdmVkU3RhdHMgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdENhbXBhaWduR3JhZGU6ICctJyxcbiAgdGVybXNDb21wbGV0ZWQ6IDAsXG59O1xuXG5mdW5jdGlvbiBmbXRTaWduZWQodmFsOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZCh2YWwgKiAxMCkgLyAxMDtcbiAgY29uc3Qgc2lnbiA9IHJvdW5kZWQgPiAwID8gJysnIDogcm91bmRlZCA8IDAgPyAnLScgOiAnJztcbiAgY29uc3QgYWJzID0gTWF0aC5hYnMocm91bmRlZCk7XG4gIHJldHVybiBgJHtzaWdufSQke2FicyAlIDEgPT09IDAgPyBhYnMudG9GaXhlZCgwKSA6IGFicy50b0ZpeGVkKDEpfUJgO1xufVxuXG5mdW5jdGlvbiBncmFkZVJhbmsoZzogc3RyaW5nKTogbnVtYmVyIHtcbiAgY29uc3Qgb3JkZXI6IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7IFM6IDUsIEE6IDQsIEI6IDMsIEM6IDIsIEQ6IDEsIEY6IDAsICctJzogLTEgfTtcbiAgcmV0dXJuIG9yZGVyW2ddID8/IC0xO1xufVxuXG5jbGFzcyBNdWx0aXBsaWVyTWFuZGF0ZUFwcCB7XG4gIHByaXZhdGUgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZTtcbiAgcHJpdmF0ZSBzdGF0czogU2F2ZWRTdGF0cyA9IHsgLi4uREVGQVVMVF9TVEFUUyB9O1xuICBwcml2YXRlIHJlbmRlcmVyOiBEYXNoYm9hcmRSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogRmlzY2FsQXVkaW87XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRTdGVwID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZE1vZGU6IEdhbWVNb2RlID0gJ2NhbXBhaWduJztcblxuICAvLyBET00gUmVmZXJlbmNlc1xuICBwcml2YXRlIGVsID0ge1xuICAgIGNhbnZhczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rhc2hib2FyZC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCxcbiAgICAvLyBUb3AgYmFyXG4gICAgcXVhcnRlclZhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1xdWFydGVyJykhLFxuICAgIHNjb3JlVmFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhLFxuICAgIGNyZWRpdEJhZGdlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNyZWRpdCcpISxcbiAgICBkZWJ0VmFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRlYnQnKSEsXG4gICAgYXBwcm92YWxWYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXBwcm92YWwnKSEsXG4gICAgYXBwcm92YWxGaWxsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFwcHJvdmFsLWZpbGwnKSEsXG4gICAgYnRuR3VpZGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5NdXRlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAvLyBTY2VuYXJpbyBjYXJkXG4gICAgc2NlbmFyaW9UYWc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby10YWcnKSEsXG4gICAgc2NlbmFyaW9UaXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjZW5hcmlvLXRpdGxlJykhLFxuICAgIHNjZW5hcmlvSGVhZGxpbmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1oZWFkbGluZScpISxcbiAgICBtcGNCYWRnZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21wYy1iYWRnZScpISxcbiAgICBzdGFiaWxpemVyUGlsbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWJpbGl6ZXItcGlsbCcpISxcbiAgICBmb3JtdWxhS2c6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmb3JtdWxhLWtnJykhLFxuICAgIGZvcm11bGFLdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Zvcm11bGEta3QnKSEsXG4gICAgLy8gTGV2ZXJzXG4gICAgbGV2ZXJzU2VjdGlvbjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVycy1zZWN0aW9uJykhLFxuICAgIHNwZW5kaW5nU2xpZGVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXNwZW5kaW5nJykgYXMgSFRNTElucHV0RWxlbWVudCxcbiAgICB0YXhTbGlkZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdGF4JykgYXMgSFRNTElucHV0RWxlbWVudCxcbiAgICBzcGVuZGluZ1ZhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zcGVuZGluZycpISxcbiAgICB0YXhWYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdGF4JykhLFxuICAgIC8vIEZvcmVjYXN0ICYgQWN0aW9uc1xuICAgIGJ0bkNhbGNBaWQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FsYy1haWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBmb3JlY2FzdEltcGFjdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZvcmVjYXN0LWltcGFjdCcpISxcbiAgICBmb3JlY2FzdERlZmljaXQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmb3JlY2FzdC1kZWZpY2l0JykhLFxuICAgIGZvcmVjYXN0TmV3R2RwOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9yZWNhc3QtbmV3LWdkcCcpISxcbiAgICBidG5SZXNldExldmVyczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldC1sZXZlcnMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5QcmltYXJ5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXByaW1hcnktYWN0aW9uJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgLy8gUmVzdWx0IC8gRXZlbnQgZmVlZFxuICAgIGV2ZW50RmVlZDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LWZlZWQnKSEsXG4gICAgdGlwQmFubmVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncTEtdGlwJykhLFxuICAgIC8vIFRpdGxlIG92ZXJsYXlcbiAgICB0aXRsZU92ZXJsYXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhLFxuICAgIHRpdGxlSGlnaFNjb3JlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaHNjb3JlJykhLFxuICAgIGJ0bk1vZGVDYW1wYWlnbjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RlLWNhbXBhaWduJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuTW9kZUVuZGxlc3M6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kZS1lbmRsZXNzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuU3RhcnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIC8vIEd1aWRlIG1vZGFsXG4gICAgZ3VpZGVNb2RhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLW1vZGFsJykhLFxuICAgIGJ0bkNsb3NlR3VpZGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtZ3VpZGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAvLyBHYW1lIE92ZXIgbW9kYWxcbiAgICBnYW1lb3Zlck92ZXJsYXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhLFxuICAgIGdvQmFkZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iYWRnZScpISxcbiAgICBnb1RpdGxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdGl0bGUnKSEsXG4gICAgZ29SZWFzb246IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1yZWFzb24nKSEsXG4gICAgZ29HcmFkZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWdyYWRlJykhLFxuICAgIGdvU2NvcmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpISxcbiAgICBnb0NyZWRpdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWNyZWRpdCcpISxcbiAgICBnb0FwcHJvdmFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYXBwcm92YWwnKSEsXG4gICAgYnRuUGxheUFnYWluOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5CYWNrVGl0bGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmFjay10aXRsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgRmlzY2FsQXVkaW8oKTtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IERhc2hib2FyZFJlbmRlcmVyKHRoaXMuZWwuY2FudmFzKTtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCdjYW1wYWlnbicsIDApO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU3RhdHMoKTtcblxuICAgIHRoaXMuc3luY1VJKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVN0YXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVkU3RhdHM+PihTVEFUU19LRVksIERFRkFVTFRfU1RBVFMpO1xuICAgIHRoaXMuc3RhdHMgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICAgIGJlc3RDYW1wYWlnbkdyYWRlOlxuICAgICAgICB0eXBlb2YgcmF3Py5iZXN0Q2FtcGFpZ25HcmFkZSA9PT0gJ3N0cmluZycgPyByYXcuYmVzdENhbXBhaWduR3JhZGUgOiAnLScsXG4gICAgICB0ZXJtc0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKHJhdz8udGVybXNDb21wbGV0ZWQpID8gTnVtYmVyKHJhdy50ZXJtc0NvbXBsZXRlZCkgOiAwLFxuICAgIH07XG4gICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnN0YXRlLmhpZ2hTY29yZSwgdGhpcy5zdGF0cy5oaWdoU2NvcmUpO1xuICAgIHRoaXMuc3luY1VJKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTVEFUU19LRVldOiB0aGlzLnN0YXRzIH0pLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxNTAwMCxcbiAgICAgIGtleTogU1RBVFNfS0VZLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBwZXJzaXN0U3RhdHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnN0YXRzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0cy5oaWdoU2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgdGhpcy5zdGF0ZS52aWN0b3J5ICYmIHRoaXMuc3RhdGUubW9kZSA9PT0gJ2NhbXBhaWduJykge1xuICAgICAgdGhpcy5zdGF0cy50ZXJtc0NvbXBsZXRlZCArPSAxO1xuICAgICAgaWYgKGdyYWRlUmFuayh0aGlzLnN0YXRlLmZpbmFsR3JhZGUpID4gZ3JhZGVSYW5rKHRoaXMuc3RhdHMuYmVzdENhbXBhaWduR3JhZGUpKSB7XG4gICAgICAgIHRoaXMuc3RhdHMuYmVzdENhbXBhaWduR3JhZGUgPSB0aGlzLnN0YXRlLmZpbmFsR3JhZGU7XG4gICAgICB9XG4gICAgfVxuICAgIGF3YWl0IHNhdmVTdGF0ZShTVEFUU19LRVksIHRoaXMuc3RhdHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcblxuICAgIC8vIEZpcnN0LWdlc3R1cmUgYXVkaW8gdW5sb2NrXG4gICAgY29uc3QgdW5sb2NrT25jZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB1bmxvY2tPbmNlLCB7IG9uY2U6IHRydWUgfSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlLCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgICAvLyBNb2RlIHRvZ2dsZXMgb24gdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5lbC5idG5Nb2RlQ2FtcGFpZ24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNlbGVjdGVkTW9kZSA9ICdjYW1wYWlnbic7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDEwKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5Nb2RlRW5kbGVzcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRNb2RlID0gJ2VuZGxlc3MnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygxNSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gU3RhcnQgQ1RBXG4gICAgdGhpcy5lbC5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydEdhbWUodGhpcy5zZWxlY3RlZE1vZGUpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyc1xuICAgIHRoaXMuZWwuc3BlbmRpbmdTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNldExldmVycyhOdW1iZXIodGhpcy5lbC5zcGVuZGluZ1NsaWRlci52YWx1ZSksIHRoaXMuc3RhdGUuZGVsdGFULCB0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsLnRheFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0TGV2ZXJzKHRoaXMuc3RhdGUuZGVsdGFHLCBOdW1iZXIodGhpcy5lbC50YXhTbGlkZXIudmFsdWUpLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIC8vIFN0ZXBwZXIgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1zdGVwLWddJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnN0ZXBHIHx8IDApO1xuICAgICAgICB0aGlzLnNldExldmVycyh0aGlzLnN0YXRlLmRlbHRhRyArIGRlbHRhLCB0aGlzLnN0YXRlLmRlbHRhVCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RlcC10XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkZWx0YSA9IE51bWJlcihidG4uZGF0YXNldC5zdGVwVCB8fCAwKTtcbiAgICAgICAgdGhpcy5zZXRMZXZlcnModGhpcy5zdGF0ZS5kZWx0YUcsIHRoaXMuc3RhdGUuZGVsdGFUICsgZGVsdGEsIHRydWUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBDYWxjIEFpZCB0b2dnbGVcbiAgICB0aGlzLmVsLmJ0bkNhbGNBaWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXRlLmNhbGNBaWRFbmFibGVkID0gIXRoaXMuc3RhdGUuY2FsY0FpZEVuYWJsZWQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKHRoaXMuc3RhdGUuY2FsY0FpZEVuYWJsZWQgPyAxMiA6IC04KTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNldCBsZXZlcnNcbiAgICB0aGlzLmVsLmJ0blJlc2V0TGV2ZXJzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgIT09ICdwbGFubmluZycpIHJldHVybjtcbiAgICAgIHRoaXMuc2V0TGV2ZXJzKDAsIDAsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gUHJpbWFyeSBFbmFjdCAvIE5leHQgUXVhcnRlciBDVEFcbiAgICB0aGlzLmVsLmJ0blByaW1hcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgPT09ICdwbGFubmluZycpIHtcbiAgICAgICAgdGhpcy5lbmFjdEJ1ZGdldCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnBoYXNlID09PSAncmVzb2x2ZWQnKSB7XG4gICAgICAgIHRoaXMubmV4dFF1YXJ0ZXIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEd1aWRlICYgTXV0ZVxuICAgIHRoaXMuZWwuYnRuR3VpZGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDYpO1xuICAgIH0pO1xuICAgIHRoaXMuZWwuYnRuQ2xvc2VHdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWwuZ3VpZGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soLTYpO1xuICAgIH0pO1xuICAgIHRoaXMuZWwuZ3VpZGVNb2RhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuZWwuZ3VpZGVNb2RhbCkge1xuICAgICAgICB0aGlzLmVsLmd1aWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gR2FtZSBPdmVyIGJ1dHRvbnNcbiAgICB0aGlzLmVsLmJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKHRoaXMuc3RhdGUubW9kZSk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5CYWNrVGl0bGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyAmJiAhdGhpcy5lbC5ndWlkZU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgdGhpcy5lbC5ndWlkZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdoJykge1xuICAgICAgICB0aGlzLmVsLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUodGhpcy5zZWxlY3RlZE1vZGUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2YnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuY2FsY0FpZEVuYWJsZWQgPSAhdGhpcy5zdGF0ZS5jYWxjQWlkRW5hYmxlZDtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSA9PT0gJ3BsYW5uaW5nJykge1xuICAgICAgICBjb25zdCBzdGVwID0gZS5zaGlmdEtleSA/IDUgOiAxO1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zZXRMZXZlcnModGhpcy5zdGF0ZS5kZWx0YUcgKyBzdGVwLCB0aGlzLnN0YXRlLmRlbHRhVCwgdHJ1ZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdhJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNldExldmVycyh0aGlzLnN0YXRlLmRlbHRhRyAtIHN0ZXAsIHRoaXMuc3RhdGUuZGVsdGFULCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICd3Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNldExldmVycyh0aGlzLnN0YXRlLmRlbHRhRywgdGhpcy5zdGF0ZS5kZWx0YVQgKyBzdGVwLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3MnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2V0TGV2ZXJzKHRoaXMuc3RhdGUuZGVsdGFHLCB0aGlzLnN0YXRlLmRlbHRhVCAtIHN0ZXAsIHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5lbmFjdEJ1ZGdldCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUucGhhc2UgPT09ICdyZXNvbHZlZCcgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5uZXh0UXVhcnRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZShtb2RlOiBHYW1lTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRNb2RlID0gbW9kZTtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKG1vZGUsIE1hdGgubWF4KHRoaXMuc3RhdHMuaGlnaFNjb3JlLCB0aGlzLnN0YXRlLmhpZ2hTY29yZSkpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuYXVkaW8ucGxheUVuYWN0R2F2ZWwoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJSaXBwbGUoJyMxMGI5ODEnLCAxNDApO1xuICAgIHRoaXMuZWwuZ3VpZGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIHNldExldmVycyhkZWx0YUc6IG51bWJlciwgZGVsdGFUOiBudW1iZXIsIHdpdGhTb3VuZCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5waGFzZSAhPT0gJ3BsYW5uaW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWRHID0gTWF0aC5tYXgoTEVWRVJfTUlOLCBNYXRoLm1pbihMRVZFUl9NQVgsIE1hdGgucm91bmQoZGVsdGFHKSkpO1xuICAgIGNvbnN0IGNsYW1wZWRUID0gTWF0aC5tYXgoTEVWRVJfTUlOLCBNYXRoLm1pbihMRVZFUl9NQVgsIE1hdGgucm91bmQoZGVsdGFUKSkpO1xuICAgIGlmIChjbGFtcGVkRyA9PT0gdGhpcy5zdGF0ZS5kZWx0YUcgJiYgY2xhbXBlZFQgPT09IHRoaXMuc3RhdGUuZGVsdGFUKSByZXR1cm47XG5cbiAgICB0aGlzLnN0YXRlLmRlbHRhRyA9IGNsYW1wZWRHO1xuICAgIHRoaXMuc3RhdGUuZGVsdGFUID0gY2xhbXBlZFQ7XG4gICAgaWYgKHdpdGhTb3VuZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljayhjbGFtcGVkRyAtIGNsYW1wZWRUKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBlbmFjdEJ1ZGdldCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBoYXNlICE9PSAncGxhbm5pbmcnKSByZXR1cm47XG4gICAgc3RhcnRDYXNjYWRlKHRoaXMuc3RhdGUpO1xuICAgIHRoaXMuYXVkaW8ucGxheUVuYWN0R2F2ZWwoKTtcbiAgICBjb25zdCB0b3RhbCA9IGNvbXB1dGVUb3RhbEdkcEltcGFjdCh0aGlzLnN0YXRlLmRlbHRhRywgdGhpcy5zdGF0ZS5kZWx0YVQsIHRoaXMuc3RhdGUuc2NlbmFyaW8ubXBjKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJSaXBwbGUodG90YWwgPj0gMCA/ICcjMTBiOTgxJyA6ICcjZjU5ZTBiJywgMTY1KTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIG5leHRRdWFydGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUucGhhc2UgIT09ICdyZXNvbHZlZCcpIHJldHVybjtcbiAgICBjb25zdCBmaW5pc2hlZFRlcm0gPSBhZHZhbmNlT3JGaW5pc2godGhpcy5zdGF0ZSk7XG4gICAgaWYgKGZpbmlzaGVkVGVybSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UXVhcnRlclJlc3VsdCh0aGlzLnN0YXRlLnZpY3RvcnkgPyAncG9zaXRpdmUnIDogJ2RhbmdlcicpO1xuICAgICAgdm9pZCB0aGlzLnBlcnNpc3RTdGF0cygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDE0KTtcbiAgICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlclJpcHBsZSgnIzM4YmRmOCcsIDEzMCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKG5vd01zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBub3dNcyAtIHRoaXMubGFzdEdhbWVwYWRTdGVwIDwgMTQwKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheFggPSBwYWQuYXhlc1swXSB8fCAwO1xuICAgIGNvbnN0IGF4WSA9IHBhZC5heGVzWzFdIHx8IDA7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSA9PT0gJ3BsYW5uaW5nJykge1xuICAgICAgaWYgKGF4WCA+IDAuNDUgfHwgcGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkKSB7XG4gICAgICAgIHRoaXMubGFzdEdhbWVwYWRTdGVwID0gbm93TXM7XG4gICAgICAgIHRoaXMuc2V0TGV2ZXJzKHRoaXMuc3RhdGUuZGVsdGFHICsgMSwgdGhpcy5zdGF0ZS5kZWx0YVQsIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChheFggPCAtMC40NSB8fCBwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQpIHtcbiAgICAgICAgdGhpcy5sYXN0R2FtZXBhZFN0ZXAgPSBub3dNcztcbiAgICAgICAgdGhpcy5zZXRMZXZlcnModGhpcy5zdGF0ZS5kZWx0YUcgLSAxLCB0aGlzLnN0YXRlLmRlbHRhVCwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGF4WSA8IC0wLjQ1IHx8IHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLmxhc3RHYW1lcGFkU3RlcCA9IG5vd01zO1xuICAgICAgICB0aGlzLnNldExldmVycyh0aGlzLnN0YXRlLmRlbHRhRywgdGhpcy5zdGF0ZS5kZWx0YVQgKyAxLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoYXhZID4gMC40NSB8fCBwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIHtcbiAgICAgICAgdGhpcy5sYXN0R2FtZXBhZFN0ZXAgPSBub3dNcztcbiAgICAgICAgdGhpcy5zZXRMZXZlcnModGhpcy5zdGF0ZS5kZWx0YUcsIHRoaXMuc3RhdGUuZGVsdGFUIC0gMSwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICAgIHRoaXMubGFzdEdhbWVwYWRTdGVwID0gbm93TXMgKyAyMjA7XG4gICAgICAgIHRoaXMuZW5hY3RCdWRnZXQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUucGhhc2UgPT09ICdyZXNvbHZlZCcgJiYgcGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMubGFzdEdhbWVwYWRTdGVwID0gbm93TXMgKyAyMjA7XG4gICAgICB0aGlzLm5leHRRdWFydGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zdGF0ZS5waGFzZSA9PT0gJ2Nhc2NhZGluZycpIHtcbiAgICAgIGNvbnN0IHsgcm91bmRBZHZhbmNlZCwgZmluaXNoZWQgfSA9IHN0ZXBDYXNjYWRlKHRoaXMuc3RhdGUsIGR0KTtcbiAgICAgIGlmIChyb3VuZEFkdmFuY2VkICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IHIgPSB0aGlzLnN0YXRlLmNhc2NhZGVSb3VuZHNbcm91bmRBZHZhbmNlZF07XG4gICAgICAgIGNvbnN0IGlzRXhwID0gKHI/LnRvdGFsRGVsdGEgPz8gMCkgPj0gMDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2FzY2FkZVB1bHNlKHJvdW5kQWR2YW5jZWQsIGlzRXhwKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyUmlwcGxlKGlzRXhwID8gJyMzNGQzOTknIDogJyNmYmJmMjQnLCAxMTAgKyByb3VuZEFkdmFuY2VkICogMTYpO1xuICAgICAgfVxuICAgICAgaWYgKGZpbmlzaGVkKSB7XG4gICAgICAgIGNvbnN0IGhhc0RhbmdlciA9IHRoaXMuc3RhdGUubGFzdEV2ZW50cy5zb21lKChldikgPT4gZXYuc2V2ZXJpdHkgPT09ICdkYW5nZXInKTtcbiAgICAgICAgY29uc3QgaGFzV2FybiA9IHRoaXMuc3RhdGUubGFzdEV2ZW50cy5zb21lKChldikgPT4gZXYuc2V2ZXJpdHkgPT09ICd3YXJuaW5nJyk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVF1YXJ0ZXJSZXN1bHQoaGFzRGFuZ2VyID8gJ2RhbmdlcicgOiBoYXNXYXJuID8gJ3dhcm5pbmcnIDogJ3Bvc2l0aXZlJyk7XG4gICAgICAgIHZvaWQgdGhpcy5wZXJzaXN0U3RhdHMoKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShkdCwgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5sYXN0VHMpIHRoaXMubGFzdFRzID0gdHM7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RUcyA9IHRzO1xuXG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMucG9sbEdhbWVwYWQodHMpO1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc3RhdGUpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTzogT0ZGJyA6ICdBVURJTzogT04nO1xuICAgIHRoaXMuZWwuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdpcy1tdXRlZCcsIG11dGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuXG4gICAgLy8gT3ZlcmxheXMgdmlzaWJpbGl0eSAmIGZ1bGwtYmxlZWQgdGl0bGUgY2FudmFzIG1vZGVcbiAgICBjb25zdCBhcHBTaGVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtc2hlbGwnKTtcbiAgICBjb25zdCB3YXNUaXRsZSA9IGFwcFNoZWxsPy5jbGFzc0xpc3QuY29udGFpbnMoJ2lzLXRpdGxlJykgPz8gZmFsc2U7XG4gICAgY29uc3QgaXNUaXRsZSA9IHMuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGFwcFNoZWxsPy5jbGFzc0xpc3QudG9nZ2xlKCdpcy10aXRsZScsIGlzVGl0bGUpO1xuICAgIGlmICh3YXNUaXRsZSAhPT0gaXNUaXRsZSkge1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuICAgIH1cbiAgICB0aGlzLmVsLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5lbC5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgLy8gVGl0bGUgc2NyZWVuIG1vZGUgcGlsbHMgJiBoaWdoIHNjb3JlXG4gICAgdGhpcy5lbC5idG5Nb2RlQ2FtcGFpZ24uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zZWxlY3RlZE1vZGUgPT09ICdjYW1wYWlnbicpO1xuICAgIHRoaXMuZWwuYnRuTW9kZUVuZGxlc3MuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zZWxlY3RlZE1vZGUgPT09ICdlbmRsZXNzJyk7XG4gICAgdGhpcy5lbC50aXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnN0YXRzLmhpZ2hTY29yZSA+IDBcbiAgICAgICAgPyBgSElHSCBTQ09SRTogJHt0aGlzLnN0YXRzLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfSAgfCAgQkVTVCBHUkFERTogJHt0aGlzLnN0YXRzLmJlc3RDYW1wYWlnbkdyYWRlfWBcbiAgICAgICAgOiAnOC1RVUFSVEVSIFBBUkxJQU1FTlRBUlkgRklTQ0FMIFNJTVVMQVRJT04nO1xuXG4gICAgLy8gVG9wIGJhciB0ZWxlbWV0cnlcbiAgICB0aGlzLmVsLnF1YXJ0ZXJWYWwudGV4dENvbnRlbnQgPVxuICAgICAgcy5tb2RlID09PSAnY2FtcGFpZ24nID8gYFEke3MucXVhcnRlcn0gLyAke3MubWF4UXVhcnRlcnN9YCA6IGBRJHtzLnF1YXJ0ZXJ9IFx1MjIxRWA7XG4gICAgdGhpcy5lbC5zY29yZVZhbC50ZXh0Q29udGVudCA9IHMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLmVsLmNyZWRpdEJhZGdlLnRleHRDb250ZW50ID0gcy5jcmVkaXRSYXRpbmc7XG4gICAgdGhpcy5lbC5jcmVkaXRCYWRnZS5jbGFzc05hbWUgPSBgY3JlZGl0LXBpbGwgcmF0aW5nLSR7cy5jcmVkaXRSYXRpbmcudG9Mb3dlckNhc2UoKX1gO1xuICAgIHRoaXMuZWwuZGVidFZhbC50ZXh0Q29udGVudCA9IGAke3MuZGVidFRvR2RwLnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5lbC5hcHByb3ZhbFZhbC50ZXh0Q29udGVudCA9IGAke3MuYXBwcm92YWx9JWA7XG4gICAgdGhpcy5lbC5hcHByb3ZhbEZpbGwuc3R5bGUud2lkdGggPSBgJHtzLmFwcHJvdmFsfSVgO1xuICAgIHRoaXMuZWwuYXBwcm92YWxGaWxsLnN0eWxlLmJhY2tncm91bmQgPVxuICAgICAgcy5hcHByb3ZhbCA+PSA2MCA/ICcjMTBiOTgxJyA6IHMuYXBwcm92YWwgPj0gMzAgPyAnI2Y1OWUwYicgOiAnI2VmNDQ0NCc7XG5cbiAgICAvLyBTY2VuYXJpbyBicmllZmluZ1xuICAgIHRoaXMuZWwuc2NlbmFyaW9UYWcudGV4dENvbnRlbnQgPSBzLnNjZW5hcmlvLnRhZztcbiAgICB0aGlzLmVsLnNjZW5hcmlvVGFnLmNsYXNzTmFtZSA9IGBzY2VuYXJpby10YWcgdGFnLSR7cy5zY2VuYXJpby50YWcudG9Mb3dlckNhc2UoKX1gO1xuICAgIHRoaXMuZWwuc2NlbmFyaW9UaXRsZS50ZXh0Q29udGVudCA9IHMuc2NlbmFyaW8udGl0bGU7XG4gICAgdGhpcy5lbC5zY2VuYXJpb0hlYWRsaW5lLnRleHRDb250ZW50ID0gcy5zY2VuYXJpby5oZWFkbGluZTtcbiAgICB0aGlzLmVsLm1wY0JhZGdlLnRleHRDb250ZW50ID0gYE1QQyAke3Muc2NlbmFyaW8ubXBjLnRvRml4ZWQoMil9YDtcbiAgICB0aGlzLmVsLnN0YWJpbGl6ZXJQaWxsLnRleHRDb250ZW50ID0gYEF1dG8tU3RhYmlsaXplcnM6ICR7Zm10U2lnbmVkKHMuYXV0b1N0YWJpbGl6ZXJDdXNoaW9uKX0gY3VzaGlvbmA7XG5cbiAgICBjb25zdCBrZyA9IHNwZW5kaW5nTXVsdGlwbGllcihzLnNjZW5hcmlvLm1wYyk7XG4gICAgY29uc3Qga3QgPSB0YXhNdWx0aXBsaWVyKHMuc2NlbmFyaW8ubXBjKTtcbiAgICB0aGlzLmVsLmZvcm11bGFLZy50ZXh0Q29udGVudCA9IGBrRyArJHtrZy50b0ZpeGVkKDEpfVx1MDBENyBcdTAwQjcgMS8oMVx1MjIxMk1QQylgO1xuICAgIHRoaXMuZWwuZm9ybXVsYUt0LnRleHRDb250ZW50ID0gYGtUICR7a3QudG9GaXhlZCgxKX1cdTAwRDcgXHUwMEI3IFx1MjIxMk1QQy8oMVx1MjIxMk1QQylgO1xuXG4gICAgLy8gTGV2ZXJzXG4gICAgY29uc3QgbGV2ZXJzRGlzYWJsZWQgPSBzLnBoYXNlICE9PSAncGxhbm5pbmcnO1xuICAgIHRoaXMuZWwubGV2ZXJzU2VjdGlvbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnBoYXNlID09PSAncmVzb2x2ZWQnKTtcbiAgICB0aGlzLmVsLnNwZW5kaW5nU2xpZGVyLnZhbHVlID0gU3RyaW5nKHMuZGVsdGFHKTtcbiAgICB0aGlzLmVsLnRheFNsaWRlci52YWx1ZSA9IFN0cmluZyhzLmRlbHRhVCk7XG4gICAgdGhpcy5lbC5zcGVuZGluZ1NsaWRlci5kaXNhYmxlZCA9IGxldmVyc0Rpc2FibGVkO1xuICAgIHRoaXMuZWwudGF4U2xpZGVyLmRpc2FibGVkID0gbGV2ZXJzRGlzYWJsZWQ7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXN0ZXAtZ10sW2RhdGEtc3RlcC10XScpLmZvckVhY2goKGIpID0+IHtcbiAgICAgIGIuZGlzYWJsZWQgPSBsZXZlcnNEaXNhYmxlZDtcbiAgICB9KTtcbiAgICB0aGlzLmVsLmJ0blJlc2V0TGV2ZXJzLmRpc2FibGVkID0gbGV2ZXJzRGlzYWJsZWQgfHwgKHMuZGVsdGFHID09PSAwICYmIHMuZGVsdGFUID09PSAwKTtcblxuICAgIHRoaXMuZWwuc3BlbmRpbmdWYWwudGV4dENvbnRlbnQgPSBmbXRTaWduZWQocy5kZWx0YUcpO1xuICAgIHRoaXMuZWwuc3BlbmRpbmdWYWwuY2xhc3NOYW1lID0gYGxldmVyLXZhbHVlICR7cy5kZWx0YUcgPiAwID8gJ3BvcycgOiBzLmRlbHRhRyA8IDAgPyAnbmVnJyA6ICcnfWA7XG4gICAgdGhpcy5lbC50YXhWYWwudGV4dENvbnRlbnQgPSBmbXRTaWduZWQocy5kZWx0YVQpO1xuICAgIHRoaXMuZWwudGF4VmFsLmNsYXNzTmFtZSA9IGBsZXZlci12YWx1ZSAke3MuZGVsdGFUIDwgMCA/ICdwb3MnIDogcy5kZWx0YVQgPiAwID8gJ25lZycgOiAnJ31gO1xuXG4gICAgLy8gRm9yZWNhc3QgJiBDYWxjdWxhdG9yIEFpZFxuICAgIHRoaXMuZWwuYnRuQ2FsY0FpZC50ZXh0Q29udGVudCA9IHMuY2FsY0FpZEVuYWJsZWQgPyAnQ0FMQyBBSUQ6IE9OJyA6ICdDQUxDIEFJRDogT0ZGICgrMTAwKSc7XG4gICAgdGhpcy5lbC5idG5DYWxjQWlkLmNsYXNzTGlzdC50b2dnbGUoJ2FpZC1vZmYnLCAhcy5jYWxjQWlkRW5hYmxlZCk7XG5cbiAgICBjb25zdCBpbXBhY3QgPSBjb21wdXRlVG90YWxHZHBJbXBhY3Qocy5kZWx0YUcsIHMuZGVsdGFULCBzLnNjZW5hcmlvLm1wYyk7XG4gICAgY29uc3QgaW50ZXJlc3QgPSBjb21wdXRlUXVhcnRlcmx5SW50ZXJlc3Qocy5uYXRpb25hbERlYnQsIHMuYm9uZFlpZWxkKTtcbiAgICBjb25zdCBkZWZpY2l0ID0gcy5kZWx0YUcgLSBzLmRlbHRhVCArIGludGVyZXN0O1xuICAgIGNvbnN0IHByb2plY3RlZEdkcCA9IHMuc3RhcnRpbmdHZHAgKyBpbXBhY3Q7XG4gICAgY29uc3QgcHJvamVjdGVkR2FwID0gcHJvamVjdGVkR2RwIC0gcy5wb3RlbnRpYWxHZHA7XG5cbiAgICBpZiAocy5jYWxjQWlkRW5hYmxlZCB8fCBzLnBoYXNlICE9PSAncGxhbm5pbmcnKSB7XG4gICAgICB0aGlzLmVsLmZvcmVjYXN0SW1wYWN0LnRleHRDb250ZW50ID0gZm10U2lnbmVkKGltcGFjdCk7XG4gICAgICB0aGlzLmVsLmZvcmVjYXN0SW1wYWN0LmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsICR7aW1wYWN0ID49IDAgPyAnZW1lcmFsZCcgOiAnYW1iZXInfWA7XG4gICAgICB0aGlzLmVsLmZvcmVjYXN0TmV3R2RwLnRleHRDb250ZW50ID0gYCQke01hdGgucm91bmQocHJvamVjdGVkR2RwKX1CICgke2ZtdFNpZ25lZChwcm9qZWN0ZWRHYXApfSlgO1xuICAgICAgdGhpcy5lbC5mb3JlY2FzdE5ld0dkcC5jbGFzc05hbWUgPSBgbWV0cmljLXZhbCAke01hdGguYWJzKHByb2plY3RlZEdhcCkgPD0gNSA/ICdlbWVyYWxkJyA6ICcnfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWwuZm9yZWNhc3RJbXBhY3QudGV4dENvbnRlbnQgPSAnTUFOVUFMIE1PREUnO1xuICAgICAgdGhpcy5lbC5mb3JlY2FzdEltcGFjdC5jbGFzc05hbWUgPSAnbWV0cmljLXZhbCBtdXRlZCc7XG4gICAgICB0aGlzLmVsLmZvcmVjYXN0TmV3R2RwLnRleHRDb250ZW50ID0gJ0NPTVBVVEUgXHUwMzk0R1x1MDBCN2tHICsgXHUwMzk0VFx1MDBCN2tUJztcbiAgICAgIHRoaXMuZWwuZm9yZWNhc3ROZXdHZHAuY2xhc3NOYW1lID0gJ21ldHJpYy12YWwgbXV0ZWQnO1xuICAgIH1cbiAgICB0aGlzLmVsLmZvcmVjYXN0RGVmaWNpdC50ZXh0Q29udGVudCA9XG4gICAgICBkZWZpY2l0ID4gMCA/IGArJCR7ZGVmaWNpdH1CIERlZmljaXRgIDogZGVmaWNpdCA8IDAgPyBgLSQke01hdGguYWJzKGRlZmljaXQpfUIgU3VycGx1c2AgOiAnQmFsYW5jZWQgKCQwQiknO1xuICAgIHRoaXMuZWwuZm9yZWNhc3REZWZpY2l0LmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsICR7ZGVmaWNpdCA+IDM1ID8gJ2NyaW1zb24nIDogZGVmaWNpdCA8PSAwID8gJ2VtZXJhbGQnIDogJ2FtYmVyJ31gO1xuXG4gICAgLy8gUHJpbWFyeSBidXR0b24gc3RhdGVcbiAgICBpZiAocy5waGFzZSA9PT0gJ3BsYW5uaW5nJykge1xuICAgICAgdGhpcy5lbC5idG5QcmltYXJ5LmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmVsLmJ0blByaW1hcnkudGV4dENvbnRlbnQgPSAnRU5BQ1QgQlVER0VUJztcbiAgICAgIHRoaXMuZWwuYnRuUHJpbWFyeS5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgIH0gZWxzZSBpZiAocy5waGFzZSA9PT0gJ2Nhc2NhZGluZycpIHtcbiAgICAgIHRoaXMuZWwuYnRuUHJpbWFyeS5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmVsLmJ0blByaW1hcnkudGV4dENvbnRlbnQgPSAnTVVMVElQTElFUiBDQVNDQURJTkcuLi4nO1xuICAgICAgdGhpcy5lbC5idG5QcmltYXJ5LmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSBpcy1idXN5JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbC5idG5QcmltYXJ5LmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmVsLmJ0blByaW1hcnkudGV4dENvbnRlbnQgPVxuICAgICAgICBzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgcy5xdWFydGVyID49IHMubWF4UXVhcnRlcnNcbiAgICAgICAgICA/ICdWSUVXIEZJTkFMIE1BTkRBVEUnXG4gICAgICAgICAgOiBgTkVYVCBRVUFSVEVSIChRJHtzLnF1YXJ0ZXIgKyAxfSlgO1xuICAgICAgdGhpcy5lbC5idG5QcmltYXJ5LmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSBpcy1uZXh0JztcbiAgICB9XG5cbiAgICAvLyBRMSBpbmxpbmUgb25ib2FyZGluZyB0aXBcbiAgICB0aGlzLmVsLnRpcEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnF1YXJ0ZXIgIT09IDEgfHwgcy5waGFzZSAhPT0gJ3BsYW5uaW5nJyk7XG5cbiAgICAvLyBFdmVudCBmZWVkXG4gICAgaWYgKHMucGhhc2UgPT09ICdyZXNvbHZlZCcgJiYgcy5sYXN0UXVhcnRlclJlY29yZCkge1xuICAgICAgY29uc3QgcmVjID0gcy5sYXN0UXVhcnRlclJlY29yZDtcbiAgICAgIGNvbnN0IGl0ZW1zSHRtbCA9IFtcbiAgICAgICAgYDxkaXYgY2xhc3M9XCJldmVudC1pdGVtIHNldi1uZXV0cmFsXCI+XG4gICAgICAgICAgPHN0cm9uZz5RJHtyZWMucXVhcnRlcn0gR3JhZGUgJHtyZWMuZ3JhZGV9ICgrJHtyZWMucG9pbnRzRWFybmVkfSBwdHMpPC9zdHJvbmc+XG4gICAgICAgICAgPHNwYW4+RmluYWwgR0RQICQke01hdGgucm91bmQocmVjLmVuZGluZ0dkcCl9QiAoR2FwICR7Zm10U2lnbmVkKHJlYy5lbmRpbmdHYXApfSkgXHUwMEI3IERlYnQgJHtyZWMuZGVidFRvR2RwQWZ0ZXIudG9GaXhlZCgxKX0lPC9zcGFuPlxuICAgICAgICA8L2Rpdj5gLFxuICAgICAgICAuLi5yZWMuZXZlbnRzLm1hcChcbiAgICAgICAgICAoZXYpID0+IGA8ZGl2IGNsYXNzPVwiZXZlbnQtaXRlbSBzZXYtJHtldi5zZXZlcml0eX1cIj5cbiAgICAgICAgICAgIDxzdHJvbmc+JHtldi50aXRsZX08L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPiR7ZXYuZGV0YWlsfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICksXG4gICAgICBdLmpvaW4oJycpO1xuICAgICAgdGhpcy5lbC5ldmVudEZlZWQuaW5uZXJIVE1MID0gaXRlbXNIdG1sO1xuICAgICAgdGhpcy5lbC5ldmVudEZlZWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWwuZXZlbnRGZWVkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIEdhbWUgT3ZlciBtb2RhbFxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5lbC5nb0JhZGdlLnRleHRDb250ZW50ID0gcy52aWN0b3J5ID8gJ01BTkRBVEUgQ09NUExFVEUnIDogJ1RFUk0gVEVSTUlOQVRFRCc7XG4gICAgICB0aGlzLmVsLmdvQmFkZ2UuY2xhc3NOYW1lID0gYGdvLWJhZGdlICR7cy52aWN0b3J5ID8gJ3dpbicgOiAnbG9zcyd9YDtcbiAgICAgIHRoaXMuZWwuZ29UaXRsZS50ZXh0Q29udGVudCA9IHMudmljdG9yeVxuICAgICAgICA/ICdQYXJsaWFtZW50YXJ5IE1hbmRhdGUgU2VjdXJlZCdcbiAgICAgICAgOiAnRmlzY2FsIENyaXNpcyc7XG4gICAgICB0aGlzLmVsLmdvUmVhc29uLnRleHRDb250ZW50ID0gcy5lbmRSZWFzb247XG4gICAgICB0aGlzLmVsLmdvR3JhZGUudGV4dENvbnRlbnQgPSBzLmZpbmFsR3JhZGU7XG4gICAgICB0aGlzLmVsLmdvU2NvcmUudGV4dENvbnRlbnQgPSBzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICB0aGlzLmVsLmdvQ3JlZGl0LnRleHRDb250ZW50ID0gcy5jcmVkaXRSYXRpbmc7XG4gICAgICB0aGlzLmVsLmdvQXBwcm92YWwudGV4dENvbnRlbnQgPSBgJHtzLmFwcHJvdmFsfSVgO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgY29uc3QgcyA9IHNlbGYuc3RhdGU7XG4gICAgICAgIGNvbnN0IG91dHB1dEdhcCA9IE1hdGgucm91bmQoKHMuY3VycmVudEdkcCAtIHMucG90ZW50aWFsR2RwKSAqIDEwKSAvIDEwO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogcy5zY3JlZW4sXG4gICAgICAgICAgbW9kZTogcy5tb2RlLFxuICAgICAgICAgIHBoYXNlOiBzLnBoYXNlLFxuICAgICAgICAgIHF1YXJ0ZXI6IHMucXVhcnRlcixcbiAgICAgICAgICBzY29yZTogcy5zY29yZSxcbiAgICAgICAgICBsaXZlczogcy5hcHByb3ZhbCxcbiAgICAgICAgICBhcHByb3ZhbDogcy5hcHByb3ZhbCxcbiAgICAgICAgICBkZWJ0VG9HZHA6IHMuZGVidFRvR2RwLFxuICAgICAgICAgIGNyZWRpdFJhdGluZzogcy5jcmVkaXRSYXRpbmcsXG4gICAgICAgICAgY3VycmVudEdkcDogcy5jdXJyZW50R2RwLFxuICAgICAgICAgIHBvdGVudGlhbEdkcDogcy5wb3RlbnRpYWxHZHAsXG4gICAgICAgICAgb3V0cHV0R2FwLFxuICAgICAgICAgIG1wYzogcy5zY2VuYXJpby5tcGMsXG4gICAgICAgICAgZGVsdGFHOiBzLmRlbHRhRyxcbiAgICAgICAgICBkZWx0YVQ6IHMuZGVsdGFULFxuICAgICAgICAgIHZpY3Rvcnk6IHMudmljdG9yeSxcbiAgICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICAgIHg6IHMuZGVsdGFHLFxuICAgICAgICAgICAgeTogcy5kZWx0YVQsXG4gICAgICAgICAgICBhcHByb3ZhbDogcy5hcHByb3ZhbCxcbiAgICAgICAgICAgIGRlYnRUb0dkcDogcy5kZWJ0VG9HZHAsXG4gICAgICAgICAgICBjcmVkaXRSYXRpbmc6IHMuY3JlZGl0UmF0aW5nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyZXIucmVuZGVyKHNlbGYuc3RhdGUpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0KG1vZGU6IEdhbWVNb2RlID0gJ2NhbXBhaWduJykge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZShtb2RlKTtcbiAgICAgIH0sXG4gICAgICBzZXRMZXZlcnMoZGVsdGFHOiBudW1iZXIsIGRlbHRhVDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc2V0TGV2ZXJzKGRlbHRhRywgZGVsdGFULCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgZW5hY3QoKSB7XG4gICAgICAgIHNlbGYuZW5hY3RCdWRnZXQoKTtcbiAgICAgIH0sXG4gICAgICBuZXh0UXVhcnRlcigpIHtcbiAgICAgICAgc2VsZi5uZXh0UXVhcnRlcigpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHNhZmVseSBpZiBmb250cyBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuICBuZXcgTXVsdGlwbGllck1hbmRhdGVBcHAoKTtcbn1cblxudm9pZCBib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFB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QVU7QUFBQSxNQUNWLGNBQWM7QUFBQSxNQUNkLEtBQUs7QUFBQSxJQUNQO0FBQUEsSUFDQTtBQUFBLE1BQ0UsU0FBUztBQUFBLE1BQ1QsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLE1BQ1YsY0FBYztBQUFBLE1BQ2QsS0FBSztBQUFBLElBQ1A7QUFBQSxJQUNBO0FBQUEsTUFDRSxTQUFTO0FBQUEsTUFDVCxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsTUFDZCxLQUFLO0FBQUEsSUFDUDtBQUFBLElBQ0E7QUFBQSxNQUNFLFNBQVM7QUFBQSxNQUNULE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLEtBQUs7QUFBQSxNQUNMLFVBQVU7QUFBQSxNQUNWLGNBQWM7QUFBQSxNQUNkLEtBQUs7QUFBQSxJQUNQO0FBQUEsSUFDQTtBQUFBLE1BQ0UsU0FBUztBQUFBLE1BQ1QsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLE1BQ1YsY0FBYztBQUFBLE1BQ2QsS0FBSztBQUFBLElBQ1A7QUFBQSxJQUNBO0FBQUEsTUFDRSxTQUFTO0FBQUEsTUFDVCxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsTUFDZCxLQUFLO0FBQUEsSUFDUDtBQUFBLEVBQ0Y7QUFFQSxNQUFNLG9CQU1EO0FBQUEsSUFDSDtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLElBQ1A7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsSUFDUDtBQUFBLElBQ0E7QUFBQSxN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

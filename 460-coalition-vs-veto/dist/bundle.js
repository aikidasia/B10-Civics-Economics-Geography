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
    mgr;
    bgmTimer = null;
    bgmStep = 0;
    bgmRunning = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.55,
        muteStorageKey: "coalition_vs_veto_muted"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmRunning) {
        this.startProceduralBgm();
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmRunning) {
        this.startProceduralBgm();
      }
      return muted;
    }
    startProceduralBgm() {
      const ctx = this.mgr.context;
      const bgmGain = this.mgr.bgmGain;
      if (!ctx || !bgmGain) return;
      this.bgmRunning = true;
      const bassNotes = [73.42, 73.42, 65.41, 82.41];
      const arpNotes = [293.66, 349.23, 440, 523.25, 440, 349.23, 329.63, 293.66];
      const playStep = () => {
        if (!this.bgmRunning) return;
        const c = this.mgr.context;
        const g = this.mgr.bgmGain;
        if (!c || !g || c.state !== "running") return;
        const now = c.currentTime;
        const step = this.bgmStep++;
        if (step % 4 === 0) {
          const bassFreq = bassNotes[Math.floor(step / 4) % bassNotes.length];
          const osc = c.createOscillator();
          const filter = c.createBiquadFilter();
          const env = c.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(bassFreq, now);
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(240, now);
          env.gain.setValueAtTime(1e-4, now);
          env.gain.exponentialRampToValueAtTime(0.26, now + 0.08);
          env.gain.exponentialRampToValueAtTime(1e-4, now + 1.55);
          osc.connect(filter);
          filter.connect(env);
          env.connect(g);
          osc.start(now);
          osc.stop(now + 1.6);
        }
        const arpFreq = arpNotes[step % arpNotes.length];
        const osc2 = c.createOscillator();
        const env2 = c.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(arpFreq, now);
        env2.gain.setValueAtTime(1e-4, now);
        env2.gain.exponentialRampToValueAtTime(0.075, now + 0.02);
        env2.gain.exponentialRampToValueAtTime(1e-4, now + 0.34);
        osc2.connect(env2);
        env2.connect(g);
        osc2.start(now);
        osc2.stop(now + 0.38);
      };
      playStep();
      this.bgmTimer = window.setInterval(playStep, 440);
    }
    playSfx(name) {
      this.mgr.unlock();
      const c = this.mgr.context;
      const g = this.mgr.sfxGain;
      if (!c || !g || this.mgr.isMuted()) return;
      const now = c.currentTime;
      switch (name) {
        case "click": {
          const osc = c.createOscillator();
          const env = c.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
          env.gain.setValueAtTime(0.22, now);
          env.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
          osc.connect(env);
          env.connect(g);
          osc.start(now);
          osc.stop(now + 0.06);
          break;
        }
        case "gavel": {
          const knock = c.createOscillator();
          const kEnv = c.createGain();
          knock.type = "sine";
          knock.frequency.setValueAtTime(190, now);
          knock.frequency.exponentialRampToValueAtTime(68, now + 0.09);
          kEnv.gain.setValueAtTime(0.45, now);
          kEnv.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
          knock.connect(kEnv);
          kEnv.connect(g);
          knock.start(now);
          knock.stop(now + 0.12);
          [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const o = c.createOscillator();
            const e = c.createGain();
            o.type = "triangle";
            o.frequency.setValueAtTime(freq, now + 0.04 + idx * 0.055);
            e.gain.setValueAtTime(1e-3, now + 0.04 + idx * 0.055);
            e.gain.exponentialRampToValueAtTime(0.2, now + 0.06 + idx * 0.055);
            e.gain.exponentialRampToValueAtTime(1e-3, now + 0.36 + idx * 0.055);
            o.connect(e);
            e.connect(g);
            o.start(now + 0.04 + idx * 0.055);
            o.stop(now + 0.4 + idx * 0.055);
          });
          break;
        }
        case "veto": {
          const sub = c.createOscillator();
          const sEnv = c.createGain();
          sub.type = "sawtooth";
          sub.frequency.setValueAtTime(145, now);
          sub.frequency.exponentialRampToValueAtTime(42, now + 0.22);
          const filt = c.createBiquadFilter();
          filt.type = "lowpass";
          filt.frequency.setValueAtTime(340, now);
          sEnv.gain.setValueAtTime(0.42, now);
          sEnv.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
          sub.connect(filt);
          filt.connect(sEnv);
          sEnv.connect(g);
          sub.start(now);
          sub.stop(now + 0.3);
          break;
        }
        case "override": {
          [440, 554.37, 659.25, 880].forEach((freq, idx) => {
            const o = c.createOscillator();
            const e = c.createGain();
            o.type = "sawtooth";
            const filt = c.createBiquadFilter();
            filt.type = "lowpass";
            filt.frequency.setValueAtTime(1400, now);
            const t = now + idx * 0.065;
            o.frequency.setValueAtTime(freq, t);
            e.gain.setValueAtTime(1e-3, t);
            e.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
            e.gain.exponentialRampToValueAtTime(1e-3, t + 0.34);
            o.connect(filt);
            filt.connect(e);
            e.connect(g);
            o.start(t);
            o.stop(t + 0.36);
          });
          break;
        }
        case "warning": {
          [0, 0.14].forEach((offset) => {
            const o = c.createOscillator();
            const e = c.createGain();
            o.type = "square";
            o.frequency.setValueAtTime(310, now + offset);
            e.gain.setValueAtTime(0.12, now + offset);
            e.gain.exponentialRampToValueAtTime(1e-3, now + offset + 0.1);
            o.connect(e);
            e.connect(g);
            o.start(now + offset);
            o.stop(now + offset + 0.11);
          });
          break;
        }
        case "election": {
          [220, 261.63, 329.63, 392, 523.25].forEach((freq, idx) => {
            const o = c.createOscillator();
            const e = c.createGain();
            o.type = "triangle";
            const t = now + idx * 0.07;
            o.frequency.setValueAtTime(freq, t);
            e.gain.setValueAtTime(1e-3, t);
            e.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
            e.gain.exponentialRampToValueAtTime(1e-3, t + 0.55);
            o.connect(e);
            e.connect(g);
            o.start(t);
            o.stop(t + 0.6);
          });
          break;
        }
        case "shock": {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(420, now);
          o.frequency.exponentialRampToValueAtTime(160, now + 0.35);
          const filt = c.createBiquadFilter();
          filt.type = "lowpass";
          filt.frequency.setValueAtTime(900, now);
          e.gain.setValueAtTime(0.22, now);
          e.gain.exponentialRampToValueAtTime(1e-3, now + 0.38);
          o.connect(filt);
          filt.connect(e);
          e.connect(g);
          o.start(now);
          o.stop(now + 0.4);
          break;
        }
        case "advance": {
          const o = c.createOscillator();
          const e = c.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(392, now);
          o.frequency.exponentialRampToValueAtTime(587.33, now + 0.12);
          e.gain.setValueAtTime(0.18, now);
          e.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
          o.connect(e);
          e.connect(g);
          o.start(now);
          o.stop(now + 0.18);
          break;
        }
      }
    }
    dispose() {
      this.bgmRunning = false;
      if (this.bgmTimer !== null) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      this.mgr.dispose();
    }
  };

  // src/data.ts
  var PARTIES = [
    {
      id: "LU",
      name: "Labor Union",
      shortName: "Labor",
      ideology: -2,
      color: "#ef4444",
      tagline: "Public stimulus & wage floors"
    },
    {
      id: "GH",
      name: "Green Horizon",
      shortName: "Green",
      ideology: -1,
      color: "#10b981",
      tagline: "Clean grid & targeted relief"
    },
    {
      id: "CR",
      name: "Civic Renewal",
      shortName: "Civic",
      ideology: 0,
      color: "#3b82f6",
      tagline: "Centrist institutional balance"
    },
    {
      id: "FM",
      name: "Free Market",
      shortName: "Market",
      ideology: 1,
      color: "#f59e0b",
      tagline: "Tax cuts & credit liquidity"
    },
    {
      id: "NF",
      name: "National Front",
      shortName: "Nation",
      ideology: 2,
      color: "#a855f7",
      tagline: "Domestic tariffs & protection"
    }
  ];
  var PARTY_ORDER = ["LU", "GH", "CR", "FM", "NF"];
  function getParty(id) {
    return PARTIES.find((p) => p.id === id);
  }
  var INITIAL_SEATS = {
    LU: 22,
    GH: 16,
    CR: 26,
    FM: 21,
    NF: 15
  };
  var INITIAL_COALITION = {
    LU: false,
    GH: true,
    CR: true,
    FM: false,
    NF: false
  };
  var CRISIS_BILLS = [
    {
      quarter: 1,
      title: "Emergency Grid Stabilization Act",
      summary: "Public energy subsidies & utility rate caps to halt industrial blackouts.",
      ideology: -1,
      econBoost: 14,
      deadlockPenalty: 7,
      supportByParty: { LU: 0.95, GH: 1, CR: 0.72, FM: 0.25, NF: 0.35 },
      presSupports: false
      // Free Market President threatens veto unless amended!
    },
    {
      quarter: 2,
      title: "Sovereign Bank Liquidity Package",
      summary: "Emergency central-bank credit lines & temporary deregulation for regional lenders.",
      ideology: 1,
      econBoost: 15,
      deadlockPenalty: 8,
      supportByParty: { LU: 0.15, GH: 0.3, CR: 0.78, FM: 1, NF: 0.55 },
      presSupports: true,
      shock: {
        id: "energy-spike",
        title: "SHOCK: Energy Price Spike",
        detail: "Wholesale power jumps 40% (-5% Econ, -8 Parl Confidence).",
        econPenalty: 5,
        confPenalty: 8,
        polarizationDelta: 6
      }
    },
    {
      quarter: 3,
      title: "Inflation Shield & Wage Accord",
      summary: "Targeted household rebates paired with temporary corporate windfall levies.",
      ideology: -1,
      econBoost: 14,
      deadlockPenalty: 7,
      supportByParty: { LU: 1, GH: 0.9, CR: 0.68, FM: 0.15, NF: 0.45 },
      presSupports: false
    },
    {
      quarter: 4,
      title: "Supply Corridor Modernization Bill",
      summary: "Port automation, customs fast-tracking, and bipartisan freight infrastructure bonds.",
      ideology: 0,
      econBoost: 15,
      deadlockPenalty: 8,
      supportByParty: { LU: 0.55, GH: 0.72, CR: 0.96, FM: 0.85, NF: 0.4 },
      presSupports: true,
      shock: {
        id: "banking-crunch",
        title: "SHOCK: Regional Banking Crunch",
        detail: "Credit tightens sharply (-6% Econ, -10 Parl Confidence).",
        econPenalty: 6,
        confPenalty: 10,
        polarizationDelta: 8
      }
    },
    {
      quarter: 5,
      title: "Domestic Manufacturing & Tariff Relief",
      summary: "Strategic reshoring tax credits paired with targeted import duties on key inputs.",
      ideology: 1,
      econBoost: 14,
      deadlockPenalty: 7,
      supportByParty: { LU: 0.48, GH: 0.25, CR: 0.55, FM: 0.88, NF: 0.96 },
      presSupports: true,
      shock: {
        id: "midterm-shift",
        title: "MIDTERM SHIFT (Presidential Chamber)",
        detail: "Opposition gains seats in Presidential Legislature; President remains fixed in office.",
        econPenalty: 0,
        confPenalty: 0,
        polarizationDelta: 10
      }
    },
    {
      quarter: 6,
      title: "Consumer Credit & Housing Backstop",
      summary: "Federal mortgage forbearance and strict caps on emergency consumer interest rates.",
      ideology: -1,
      econBoost: 15,
      deadlockPenalty: 8,
      supportByParty: { LU: 0.95, GH: 0.88, CR: 0.74, FM: 0.2, NF: 0.58 },
      presSupports: false,
      shock: {
        id: "supply-freeze",
        title: "SHOCK: Supply Chain Freeze",
        detail: "Shipping bottleneck stalls exports (-5% Econ, -9 Parl Confidence).",
        econPenalty: 5,
        confPenalty: 9,
        polarizationDelta: 6
      }
    },
    {
      quarter: 7,
      title: "Sovereign Debt & Fiscal Compact",
      summary: "Spending stabilizers and tax base modernization to calm bond markets.",
      ideology: 0,
      econBoost: 14,
      deadlockPenalty: 7,
      supportByParty: { LU: 0.35, GH: 0.62, CR: 0.94, FM: 0.86, NF: 0.28 },
      presSupports: true,
      shock: {
        id: "polarized-rally",
        title: "SHOCK: Polarized Street Rallies",
        detail: "Voter polarization surges (-4% Econ, -12 Parl Confidence).",
        econPenalty: 4,
        confPenalty: 12,
        polarizationDelta: 12
      }
    },
    {
      quarter: 8,
      title: "National Recovery & Stability Charter",
      summary: "Comprehensive recovery package locking in multi-year investment and fiscal guardrails.",
      ideology: 0,
      econBoost: 16,
      deadlockPenalty: 8,
      supportByParty: { LU: 0.72, GH: 0.82, CR: 0.95, FM: 0.55, NF: 0.38 },
      presSupports: false
    }
  ];

  // src/canvasRenderer.ts
  var AmbientBgCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    time = 0;
    particles = [];
    parlEcon = 42;
    presEcon = 42;
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setTelemetry(parlEcon, presEcon) {
      this.parlEcon = parlEcon;
      this.presEcon = presEcon;
    }
    burst(side, color, count = 24) {
      const cx = side === "left" ? this.width * 0.25 : side === "right" ? this.width * 0.75 : this.width * 0.5;
      const cy = this.height * 0.45;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const spd = 40 + Math.random() * 140;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.5,
          color,
          size: 2 + Math.random() * 3
        });
      }
    }
    update(dt) {
      this.time += dt;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
        }
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.3, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      grad.addColorStop(0, "#16233d");
      grad.addColorStop(1, "#0b1120");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.055)";
      ctx.lineWidth = 1;
      const step = 44;
      ctx.beginPath();
      for (let x = this.time * 4 % step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      this.drawWave(ctx, w, h * 0.78, "#38bdf8", 0.14, 18, 8e-3, this.time * 0.9, this.parlEcon / 100);
      this.drawWave(ctx, w, h * 0.84, "#fbbf24", 0.12, 16, 7e-3, -this.time * 0.75, this.presEcon / 100);
      for (const p of this.particles) {
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    drawWave(ctx, w, baseY, color, alpha, amp, freq, phase, level) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const yOffset = (0.5 - level) * 40;
      for (let x = 0; x <= w; x += 18) {
        const y = baseY + yOffset + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.5 - phase) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  };
  var HemicycleRenderer = class {
    canvas;
    ctx;
    width = 400;
    height = 220;
    seatsLayout = [];
    pulse = 0;
    lastData = null;
    rowCounts = [12, 16, 20, 24, 28];
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(180, Math.floor(rect.width));
      this.height = Math.max(84, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    hitTestParty(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best = null;
      let bestDist = 26 * 26;
      for (const s of this.seatsLayout) {
        const dx = s.x - x;
        const dy = s.y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          best = s.partyId;
        }
      }
      return best;
    }
    render(data, dt) {
      this.pulse += dt * 3.2;
      this.lastData = data;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.9;
      const maxRadius = Math.min(w * 0.44, h * 0.8);
      const minRadius = maxRadius * 0.44;
      const seatRadius = Math.max(2.6, Math.min(6.2, maxRadius * 0.036));
      const rawCoords = [];
      for (let rIdx = 0; rIdx < this.rowCounts.length; rIdx++) {
        const count = this.rowCounts[rIdx];
        const radius = minRadius + (maxRadius - minRadius) * rIdx / (this.rowCounts.length - 1);
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const angle = Math.PI * (1 - t);
          rawCoords.push({
            x: cx + Math.cos(angle) * radius,
            y: cy - Math.sin(angle) * radius,
            angle
          });
        }
      }
      rawCoords.sort((a, b) => b.angle - a.angle);
      const seatList = [];
      let cursor = 0;
      for (const id of PARTY_ORDER) {
        const total = data.seats[id];
        const activeCount = data.activeByParty[id];
        for (let i = 0; i < total && cursor < rawCoords.length; i++, cursor++) {
          const pt = rawCoords[cursor];
          seatList.push({
            x: pt.x,
            y: pt.y,
            angle: pt.angle,
            partyId: id,
            active: i < activeCount
          });
        }
      }
      this.seatsLayout = seatList;
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius + seatRadius + 4, Math.PI, 0);
      ctx.stroke();
      this.drawThresholdLine(ctx, cx, cy, minRadius - 8, maxRadius + seatRadius + 10, Math.PI * 0.49, "51 MAJ", "#38bdf8");
      if (data.mode === "presidential") {
        const overrideAngle = Math.PI * (1 - 0.67);
        this.drawThresholdLine(ctx, cx, cy, minRadius - 8, maxRadius + seatRadius + 10, overrideAngle, "67 2/3", "#fbbf24");
      }
      ctx.restore();
      const glowPulse = 0.5 + 0.5 * Math.sin(this.pulse);
      for (const s of seatList) {
        const party = getParty(s.partyId);
        const isHover = data.hoveredParty === s.partyId;
        ctx.save();
        if (s.active) {
          ctx.shadowColor = party.color;
          ctx.shadowBlur = isHover ? 12 : 6 + glowPulse * 4;
          ctx.fillStyle = party.color;
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = party.color;
          ctx.globalAlpha = isHover ? 0.55 : 0.24;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, isHover ? seatRadius * 1.18 : seatRadius, 0, Math.PI * 2);
        ctx.fill();
        if (s.active) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const valSize = Math.max(12, Math.min(25, maxRadius * 0.17));
      const subSize = Math.max(8, Math.min(11, maxRadius * 0.082));
      ctx.font = `700 ${valSize}px "ChakraPetch", sans-serif`;
      ctx.fillStyle = data.centerColor;
      ctx.fillText(data.centerValue, cx, cy - subSize - 4);
      ctx.font = `700 ${subSize}px "ChakraPetch", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(data.centerSub, cx, cy - 1);
      ctx.restore();
    }
    drawThresholdLine(ctx, cx, cy, r0, r1, angle, label, color) {
      const x0 = cx + Math.cos(angle) * r0;
      const y0 = cy - Math.sin(angle) * r0;
      const x1 = cx + Math.cos(angle) * r1;
      const y1 = cy - Math.sin(angle) * r1;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.textAlign = angle > Math.PI * 0.4 ? "center" : "left";
      ctx.fillText(label, x1 + (angle > Math.PI * 0.4 ? 0 : 4), Math.max(12, y1 - 3));
      ctx.restore();
    }
    getLastData() {
      return this.lastData;
    }
  };

  // src/sim.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function createInitialState() {
    const state = {
      screen: "title",
      quarter: 1,
      maxQuarters: CRISIS_BILLS.length,
      score: 0,
      lives: 3,
      parl: {
        seats: { ...INITIAL_SEATS },
        coalition: { ...INITIAL_COALITION },
        confidence: 76,
        economy: 42,
        billsPassed: 0,
        deadlockTurns: 0,
        collapses: 0,
        resolvedThisQuarter: false,
        lastOutcome: null
      },
      pres: {
        seats: { ...INITIAL_SEATS },
        presidentParty: "FM",
        // Free Market (+1) Executive facing a fragmented legislature
        termRemaining: 16,
        polarization: 20,
        economy: 42,
        billsPassed: 0,
        deadlockTurns: 0,
        vetoes: 0,
        vetoesOverridden: 0,
        execOrders: 0,
        resolvedThisQuarter: false,
        lastOutcome: null
      },
      history: [{ quarter: 0, parlEcon: 42, presEcon: 42 }],
      player: {
        parlEconomy: 42,
        presEconomy: 42,
        parlCoalitionSeats: 42,
        presAyeSeats: 0
      }
    };
    syncDerivedPlayerState(state);
    return state;
  }
  function getCurrentBill(state) {
    const idx = clamp(state.quarter - 1, 0, CRISIS_BILLS.length - 1);
    return CRISIS_BILLS[idx];
  }
  function getParlCoalitionSeats(state) {
    let total = 0;
    for (const id of PARTY_ORDER) {
      if (state.parl.coalition[id]) total += state.parl.seats[id];
    }
    return total;
  }
  function getParlIdeologicalSpread(state) {
    const active = PARTY_ORDER.filter((id) => state.parl.coalition[id]).map((id) => getParty(id).ideology);
    if (active.length <= 1) return 0;
    return Math.max(...active) - Math.min(...active);
  }
  function getParlWhipCost(state) {
    const bill = getCurrentBill(state);
    const spread = getParlIdeologicalSpread(state);
    const active = PARTY_ORDER.filter((id) => state.parl.coalition[id]);
    if (active.length === 0) return 0;
    let avgDisagreement = 0;
    for (const id of active) {
      const dist = Math.abs(getParty(id).ideology - bill.ideology);
      avgDisagreement += dist;
    }
    avgDisagreement /= active.length;
    return Math.round(5 + spread * 4.5 + avgDisagreement * 5);
  }
  function getPresPartyAyeSeats(state, amended = false) {
    const bill = getCurrentBill(state);
    const res = {};
    const polarDrag = (state.pres.polarization - 20) * 3e-3;
    for (const id of PARTY_ORDER) {
      const seats = state.pres.seats[id];
      let ratio = bill.supportByParty[id];
      if (amended) {
        const partyIdeo = getParty(id).ideology;
        if (id === state.pres.presidentParty) {
          ratio = Math.min(1, ratio + 0.45);
        } else if (Math.abs(partyIdeo) <= 1) {
          ratio = Math.min(1, ratio + 0.2);
        }
      } else {
        const dist = Math.abs(getParty(id).ideology - bill.ideology);
        if (dist >= 1) {
          ratio = Math.max(0.05, ratio - polarDrag * dist);
        }
      }
      res[id] = Math.round(seats * clamp(ratio, 0, 1));
    }
    return res;
  }
  function getPresTotalAyes(state, amended = false) {
    const byParty = getPresPartyAyeSeats(state, amended);
    return PARTY_ORDER.reduce((acc, id) => acc + byParty[id], 0);
  }
  function willPresSign(state, amended = false) {
    const bill = getCurrentBill(state);
    if (bill.presSupports) return true;
    if (amended) return true;
    return false;
  }
  function toggleCoalitionParty(state, id) {
    if (state.parl.resolvedThisQuarter || state.screen !== "playing") return false;
    state.parl.coalition[id] = !state.parl.coalition[id];
    syncDerivedPlayerState(state);
    return true;
  }
  function runSnapElectionRealignment(state) {
    const crisisStress = clamp(Math.round((65 - state.parl.economy) / 6), 2, 9);
    const swing = state.parl.collapses % 2 === 0 ? 1 : -1;
    const next = {
      LU: clamp(state.parl.seats.LU + (swing > 0 ? crisisStress : Math.round(crisisStress * 0.4)), 10, 38),
      GH: clamp(state.parl.seats.GH + (swing > 0 ? 1 : -2), 8, 28),
      CR: clamp(state.parl.seats.CR - Math.round(crisisStress * 1.1), 10, 32),
      FM: clamp(state.parl.seats.FM + (swing < 0 ? 2 : -1), 10, 32),
      NF: clamp(state.parl.seats.NF + (swing < 0 ? crisisStress : Math.round(crisisStress * 0.5)), 10, 36)
    };
    let sum = PARTY_ORDER.reduce((a, id) => a + next[id], 0);
    while (sum !== 100) {
      const diff = 100 - sum;
      const target = diff > 0 ? swing > 0 ? "LU" : "NF" : "CR";
      next[target] += diff > 0 ? 1 : -1;
      sum += diff > 0 ? 1 : -1;
    }
    state.parl.seats = next;
    state.parl.confidence = 75;
    const sorted = [...PARTY_ORDER].sort((a, b) => next[b] - next[a]);
    const top = sorted[0];
    for (const id of PARTY_ORDER) {
      state.parl.coalition[id] = id === top || id === "CR";
    }
  }
  function resolveParlAction(state, action) {
    if (state.parl.resolvedThisQuarter || state.screen !== "playing") return "warning";
    const bill = getCurrentBill(state);
    const seats = getParlCoalitionSeats(state);
    if (action === "snap" || seats < 51) {
      state.parl.collapses += 1;
      state.parl.deadlockTurns += 1;
      const delta2 = -bill.deadlockPenalty;
      state.parl.economy = clamp(state.parl.economy + delta2, 0, 100);
      runSnapElectionRealignment(state);
      state.parl.resolvedThisQuarter = true;
      state.parl.lastOutcome = {
        stamp: "SNAP ELECTION",
        stampClass: "stamp-snap",
        econDelta: delta2,
        note: seats < 51 ? `Minority cabinet (${seats} seats) lost a No-Confidence Vote! Parliament dissolved & seats polarized (${delta2}% Econ).` : `Parliament dissolved for a Snap Election. Polarized voters realigned seats; bill delayed (${delta2}% Econ).`
      };
      syncDerivedPlayerState(state);
      return "election";
    }
    if (action === "whip") {
      const cost = getParlWhipCost(state);
      state.parl.confidence = clamp(state.parl.confidence - cost, 0, 100);
      const delta2 = bill.econBoost;
      state.parl.economy = clamp(state.parl.economy + delta2, 0, 100);
      state.parl.billsPassed += 1;
      state.parl.resolvedThisQuarter = true;
      if (state.parl.confidence <= 0) {
        state.parl.collapses += 1;
        runSnapElectionRealignment(state);
        state.parl.lastOutcome = {
          stamp: "PASSED \xB7 COLLAPSE!",
          stampClass: "stamp-snap",
          econDelta: delta2,
          note: `Bill passed (+${delta2}% Econ), but whip friction hit 0% Confidence \u2014 triggering a Snap Election!`
        };
        syncDerivedPlayerState(state);
        return "election";
      }
      state.parl.lastOutcome = {
        stamp: "PASSED FAST",
        stampClass: "stamp-pass",
        econDelta: delta2,
        note: `${seats}-seat coalition whipped the bill into law immediately (+${delta2}% Econ, -${cost} Confidence).`
      };
      syncDerivedPlayerState(state);
      return state.parl.confidence <= 25 ? "warning" : "gavel";
    }
    const delta = Math.round(bill.econBoost * 0.65);
    state.parl.economy = clamp(state.parl.economy + delta, 0, 100);
    state.parl.confidence = clamp(state.parl.confidence + 10, 0, 100);
    state.parl.billsPassed += 1;
    state.parl.resolvedThisQuarter = true;
    state.parl.lastOutcome = {
      stamp: "COMPROMISE",
      stampClass: "stamp-comp",
      econDelta: delta,
      note: `Coalition softened bill to protect cabinet unity (+${delta}% Econ, +10 Confidence).`
    };
    syncDerivedPlayerState(state);
    return "gavel";
  }
  function resolvePresAction(state, action) {
    if (state.pres.resolvedThisQuarter || state.screen !== "playing") return "warning";
    const bill = getCurrentBill(state);
    if (action === "vote") {
      const ayes = getPresTotalAyes(state, false);
      const signs = willPresSign(state, false);
      if (ayes < 51) {
        const delta3 = -bill.deadlockPenalty;
        state.pres.economy = clamp(state.pres.economy + delta3, 0, 100);
        state.pres.deadlockTurns += 1;
        state.pres.resolvedThisQuarter = true;
        state.pres.lastOutcome = {
          stamp: "GRIDLOCK",
          stampClass: "stamp-veto",
          econDelta: delta3,
          note: `Bill stalled in legislature (${ayes}/51 Aye). Fixed-term President remains in office (${delta3}% Econ).`
        };
        syncDerivedPlayerState(state);
        return "veto";
      }
      if (signs) {
        const delta3 = bill.econBoost;
        state.pres.economy = clamp(state.pres.economy + delta3, 0, 100);
        state.pres.billsPassed += 1;
        state.pres.resolvedThisQuarter = true;
        state.pres.lastOutcome = {
          stamp: "SIGNED INTO LAW",
          stampClass: "stamp-pass",
          econDelta: delta3,
          note: `Legislature passed (${ayes} Aye) and President signed the full bill (+${delta3}% Econ).`
        };
        syncDerivedPlayerState(state);
        return "gavel";
      }
      state.pres.vetoes += 1;
      if (ayes >= 67) {
        const delta3 = bill.econBoost;
        state.pres.economy = clamp(state.pres.economy + delta3, 0, 100);
        state.pres.billsPassed += 1;
        state.pres.vetoesOverridden += 1;
        state.pres.resolvedThisQuarter = true;
        state.pres.lastOutcome = {
          stamp: "VETO OVERRIDDEN!",
          stampClass: "stamp-pass",
          econDelta: delta3,
          note: `President vetoed, but a 2/3 supermajority (${ayes}/67 Aye) overrode the veto (+${delta3}% Econ)!`
        };
        syncDerivedPlayerState(state);
        return "override";
      }
      const delta2 = -bill.deadlockPenalty;
      state.pres.economy = clamp(state.pres.economy + delta2, 0, 100);
      state.pres.deadlockTurns += 1;
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: "VETOED",
        stampClass: "stamp-veto",
        econDelta: delta2,
        note: `President vetoed the bill (${ayes}/67 short of 2/3 override). Divided-government gridlock (${delta2}% Econ).`
      };
      syncDerivedPlayerState(state);
      return "veto";
    }
    if (action === "amend") {
      const ayes = getPresTotalAyes(state, true);
      if (ayes < 51) {
        const delta3 = -Math.round(bill.deadlockPenalty * 0.6);
        state.pres.economy = clamp(state.pres.economy + delta3, 0, 100);
        state.pres.deadlockTurns += 1;
        state.pres.resolvedThisQuarter = true;
        state.pres.lastOutcome = {
          stamp: "STALLED",
          stampClass: "stamp-veto",
          econDelta: delta3,
          note: `Even after bipartisan amendments, high polarization held support to ${ayes}/51 Aye (${delta3}% Econ).`
        };
        syncDerivedPlayerState(state);
        return "veto";
      }
      const delta2 = Math.round(bill.econBoost * 0.6);
      state.pres.economy = clamp(state.pres.economy + delta2, 0, 100);
      state.pres.billsPassed += 1;
      state.pres.polarization = clamp(state.pres.polarization - 5, 0, 100);
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: "AMENDED & SIGNED",
        stampClass: "stamp-comp",
        econDelta: delta2,
        note: `Bipartisan rewrite won ${ayes} Aye & Presidential signature (+${delta2}% Econ, -5 Polarization).`
      };
      syncDerivedPlayerState(state);
      return "gavel";
    }
    const delta = Math.round(bill.econBoost * 0.35);
    state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
    state.pres.execOrders += 1;
    state.pres.polarization = clamp(state.pres.polarization + 14, 0, 100);
    state.pres.resolvedThisQuarter = true;
    state.pres.lastOutcome = {
      stamp: "EXEC ORDER",
      stampClass: "stamp-warn",
      econDelta: delta,
      note: `President bypassed legislature unilaterally (+${delta}% Econ), but polarization jumped +14.`
    };
    syncDerivedPlayerState(state);
    return "warning";
  }
  function advanceQuarter(state) {
    if (!state.parl.resolvedThisQuarter || !state.pres.resolvedThisQuarter) {
      return { finished: false, hadShock: false };
    }
    state.history.push({
      quarter: state.quarter,
      parlEcon: state.parl.economy,
      presEcon: state.pres.economy
    });
    state.pres.termRemaining = Math.max(1, state.pres.termRemaining - 1);
    if (state.quarter >= state.maxQuarters) {
      state.screen = "gameover";
      syncDerivedPlayerState(state);
      return { finished: true, hadShock: false };
    }
    state.quarter += 1;
    state.parl.resolvedThisQuarter = false;
    state.pres.resolvedThisQuarter = false;
    state.parl.lastOutcome = null;
    state.pres.lastOutcome = null;
    const bill = getCurrentBill(state);
    let hadShock = false;
    if (bill.shock) {
      hadShock = true;
      state.parl.economy = clamp(state.parl.economy - bill.shock.econPenalty, 0, 100);
      state.pres.economy = clamp(state.pres.economy - bill.shock.econPenalty, 0, 100);
      state.parl.confidence = clamp(state.parl.confidence - bill.shock.confPenalty, 5, 100);
      state.pres.polarization = clamp(state.pres.polarization + bill.shock.polarizationDelta, 0, 100);
      if (bill.shock.id === "midterm-shift") {
        state.pres.seats = {
          LU: 26,
          GH: 19,
          CR: 22,
          FM: 17,
          NF: 16
        };
      }
    }
    syncDerivedPlayerState(state);
    return { finished: false, hadShock };
  }
  function syncDerivedPlayerState(state) {
    const avgEcon = Math.round((state.parl.economy + state.pres.economy) / 2);
    state.score = avgEcon * 10 + (state.parl.billsPassed + state.pres.billsPassed) * 25;
    state.lives = Math.max(1, 3 - state.parl.collapses);
    state.player = {
      parlEconomy: state.parl.economy,
      presEconomy: state.pres.economy,
      parlCoalitionSeats: getParlCoalitionSeats(state),
      presAyeSeats: getPresTotalAyes(state, false)
    };
  }
  function buildComparativeSummary(state) {
    const diff = state.parl.economy - state.pres.economy;
    let headline = "Balanced Constitutional Trade-Off";
    let verdict = `Both engines ended closely matched (Parliamentary ${state.parl.economy}% vs. Presidential ${state.pres.economy}% Economy).`;
    if (diff >= 8) {
      headline = "Parliamentary Agility Outpaced Checks & Balances";
      verdict = `The Parliamentary Engine achieved ${state.parl.economy}% Economy (${state.parl.billsPassed} bills passed) vs. ${state.pres.economy}% in the Presidential Engine.`;
    } else if (diff <= -8) {
      headline = "Presidential Stability Weathered Coalition Volatility";
      verdict = `The Presidential Engine finished stronger at ${state.pres.economy}% Economy vs. ${state.parl.economy}% in the Parliamentary Engine (${state.parl.collapses} collapse${state.parl.collapses === 1 ? "" : "s"}).`;
    }
    const takeaway = `Civics Takeaway: Fused Parliamentary systems pass crisis laws rapidly when a 51+ seat coalition holds, but ideological friction drains Cabinet Confidence and risks Snap Elections (${state.parl.collapses} collapse${state.parl.collapses === 1 ? "" : "s"}). Separated Presidential systems guarantee executive continuity (${state.pres.termRemaining} quarters left on a fixed term), yet divided government and vetoes (${state.pres.vetoes} veto${state.pres.vetoes === 1 ? "" : "es"}, ${state.pres.deadlockTurns} deadlock quarter${state.pres.deadlockTurns === 1 ? "" : "s"}) slow urgent legislation.`;
    return { headline, verdict, takeaway };
  }

  // src/ui.ts
  var SVG_SOUND_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  var SVG_SOUND_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';
  function $(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  var GameUI = class {
    state;
    audio;
    bgCanvas;
    parlArc;
    presArc;
    onSaveProgress;
    onResetState;
    parlHover = null;
    prevGamepadButtons = [];
    constructor(state, audio, bgCanvas, onSaveProgress, onResetState) {
      this.state = state;
      this.audio = audio;
      this.bgCanvas = bgCanvas;
      this.onSaveProgress = onSaveProgress;
      this.onResetState = onResetState;
      this.parlArc = new HemicycleRenderer($("parl-arc-canvas"));
      this.presArc = new HemicycleRenderer($("pres-arc-canvas"));
      this.bindEvents();
      this.renderAll();
      requestAnimationFrame(() => this.handleResize());
    }
    setState(state) {
      this.state = state;
      this.renderAll();
    }
    setSavedProgress(progress) {
      const el = $("title-best");
      if (progress.runsCompleted > 0) {
        el.textContent = `Best Avg Economy: ${progress.bestAvgEconomy}% \xB7 Runs Completed: ${progress.runsCompleted}`;
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    }
    handleResize() {
      this.bgCanvas.resize();
      this.parlArc.resize();
      this.presArc.resize();
      this.renderCanvases(0);
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("advance");
      this.state.screen = "playing";
      this.renderAll();
      requestAnimationFrame(() => this.handleResize());
    }
    resetGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("advance");
      this.state = this.onResetState();
      this.state.screen = "playing";
      this.renderAll();
      requestAnimationFrame(() => this.handleResize());
    }
    bindEvents() {
      $("btn-start").addEventListener("click", () => this.startGame());
      $("btn-play-again").addEventListener("click", () => this.resetGame());
      $("btn-restart-top").addEventListener("click", () => this.resetGame());
      $("btn-mute").addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        $("btn-mute").innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
      });
      $("btn-next-quarter").addEventListener("click", () => this.handleNextQuarter());
      $("btn-parl-whip").addEventListener("click", () => this.handleParlAction("whip"));
      $("btn-parl-comp").addEventListener("click", () => this.handleParlAction("compromise"));
      $("btn-parl-snap").addEventListener("click", () => this.handleParlAction("snap"));
      $("btn-pres-vote").addEventListener("click", () => this.handlePresAction("vote"));
      $("btn-pres-amend").addEventListener("click", () => this.handlePresAction("amend"));
      $("btn-pres-eo").addEventListener("click", () => this.handlePresAction("eo"));
      const parlCanvas = $("parl-arc-canvas");
      parlCanvas.addEventListener("pointerdown", (e) => {
        if (this.state.screen !== "playing" || this.state.parl.resolvedThisQuarter) return;
        const partyId = this.parlArc.hitTestParty(e.clientX, e.clientY);
        if (partyId && toggleCoalitionParty(this.state, partyId)) {
          this.audio.playSfx("click");
          this.renderAll();
        }
      });
      parlCanvas.addEventListener("pointermove", (e) => {
        const hit = this.parlArc.hitTestParty(e.clientX, e.clientY);
        if (hit !== this.parlHover) {
          this.parlHover = hit;
        }
      });
      parlCanvas.addEventListener("pointerleave", () => {
        this.parlHover = null;
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (key === "m") {
          const muted = this.audio.toggleMute();
          $("btn-mute").innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
          return;
        }
        if (this.state.screen === "title" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.state.screen === "gameover" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.resetGame();
          return;
        }
        if (this.state.screen !== "playing") return;
        const idx = ["1", "2", "3", "4", "5"].indexOf(key);
        if (idx !== -1) {
          const partyId = PARTY_ORDER[idx];
          if (toggleCoalitionParty(this.state, partyId)) {
            this.audio.playSfx("click");
            this.renderAll();
          }
          return;
        }
        if (key === "arrowright" || key === "arrowleft") {
          e.preventDefault();
          const target = key === "arrowright" ? PARTY_ORDER.find((id) => !this.state.parl.coalition[id]) ?? "LU" : [...PARTY_ORDER].reverse().find((id) => this.state.parl.coalition[id]) ?? "NF";
          if (toggleCoalitionParty(this.state, target)) {
            this.audio.playSfx("click");
            this.renderAll();
          }
          return;
        }
        if (key === "q") this.handleParlAction("whip");
        else if (key === "w") this.handleParlAction("compromise");
        else if (key === "e") this.handleParlAction("snap");
        else if (key === "a") this.handlePresAction("vote");
        else if (key === "s") this.handlePresAction("amend");
        else if (key === "d") this.handlePresAction("eo");
        else if (key === "enter" || key === " ") {
          e.preventDefault();
          if (this.bothResolved()) {
            this.handleNextQuarter();
          } else if (!this.state.parl.resolvedThisQuarter && getParlCoalitionSeats(this.state) >= 51) {
            this.handleParlAction("whip");
          } else if (!this.state.pres.resolvedThisQuarter) {
            this.handlePresAction("vote");
          }
        }
      });
    }
    handleParlAction(action) {
      if (this.state.screen !== "playing" || this.state.parl.resolvedThisQuarter) return;
      this.audio.unlockAndStartBgm();
      const sfx = resolveParlAction(this.state, action);
      this.audio.playSfx(sfx);
      const color = sfx === "election" ? "#c084fc" : sfx === "warning" ? "#f87171" : "#38bdf8";
      this.bgCanvas.burst("left", color, sfx === "election" ? 32 : 20);
      if (navigator.vibrate) navigator.vibrate(sfx === "election" ? 30 : 12);
      this.renderAll();
    }
    handlePresAction(action) {
      if (this.state.screen !== "playing" || this.state.pres.resolvedThisQuarter) return;
      this.audio.unlockAndStartBgm();
      const sfx = resolvePresAction(this.state, action);
      this.audio.playSfx(sfx);
      const color = sfx === "veto" ? "#f87171" : sfx === "override" ? "#34d399" : "#fbbf24";
      this.bgCanvas.burst("right", color, sfx === "override" ? 34 : 20);
      if (navigator.vibrate) navigator.vibrate(sfx === "veto" ? 28 : 12);
      this.renderAll();
    }
    handleNextQuarter() {
      if (!this.bothResolved()) return;
      const { finished, hadShock } = advanceQuarter(this.state);
      if (finished) {
        this.audio.playSfx("override");
        const avgEcon = Math.round((this.state.parl.economy + this.state.pres.economy) / 2);
        this.onSaveProgress(avgEcon);
        this.bgCanvas.burst("center", "#34d399", 42);
      } else if (hadShock) {
        this.audio.playSfx("shock");
        this.bgCanvas.burst("center", "#f87171", 28);
      } else {
        this.audio.playSfx("advance");
      }
      this.renderAll();
    }
    bothResolved() {
      return this.state.parl.resolvedThisQuarter && this.state.pres.resolvedThisQuarter;
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads && pads[0];
      if (!pad) return;
      const pressed = (i) => Boolean(pad.buttons[i]?.pressed);
      const justPressed = (i) => pressed(i) && !this.prevGamepadButtons[i];
      if (this.state.screen === "title" && (justPressed(0) || justPressed(9))) {
        this.startGame();
      } else if (this.state.screen === "gameover" && (justPressed(0) || justPressed(9))) {
        this.resetGame();
      } else if (this.state.screen === "playing") {
        if (justPressed(0) && this.bothResolved()) this.handleNextQuarter();
        else if (justPressed(2)) this.handleParlAction("whip");
        else if (justPressed(3)) this.handlePresAction("vote");
        else if (justPressed(4)) this.handleParlAction("compromise");
        else if (justPressed(5)) this.handlePresAction("amend");
      }
      this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    renderCanvases(dt) {
      this.bgCanvas.setTelemetry(this.state.parl.economy, this.state.pres.economy);
      this.bgCanvas.update(dt);
      this.bgCanvas.render();
      if (this.state.screen !== "playing") return;
      const parlSeats = getParlCoalitionSeats(this.state);
      const parlActive = {};
      for (const id of PARTY_ORDER) {
        parlActive[id] = this.state.parl.coalition[id] ? this.state.parl.seats[id] : 0;
      }
      const parlData = {
        mode: "parliamentary",
        seats: this.state.parl.seats,
        activeByParty: parlActive,
        centerValue: `${parlSeats} / 100`,
        centerSub: parlSeats >= 51 ? "MAJORITY COALITION" : "MINORITY \xB7 NEED 51+",
        centerColor: parlSeats >= 51 ? "#34d399" : "#f87171",
        hoveredParty: this.parlHover
      };
      this.parlArc.render(parlData, dt);
      const presAyesByParty = getPresPartyAyeSeats(this.state, false);
      const presAyes = getPresTotalAyes(this.state, false);
      const signs = willPresSign(this.state, false);
      const presSub = presAyes < 51 ? "SHORT OF 51 \xB7 STALL" : signs ? "WILL PASS & SIGN" : presAyes >= 67 ? "2/3 VETO OVERRIDE!" : "VETO THREAT (<67)";
      const presColor = presAyes >= 51 && (signs || presAyes >= 67) ? "#34d399" : "#fbbf24";
      const presData = {
        mode: "presidential",
        seats: this.state.pres.seats,
        activeByParty: presAyesByParty,
        centerValue: `${presAyes} AYE`,
        centerSub: presSub,
        centerColor: presColor,
        hoveredParty: null
      };
      this.presArc.render(presData, dt);
    }
    renderAll() {
      const s = this.state;
      const isPlaying = s.screen === "playing";
      const isTitle = s.screen === "title";
      const isOver = s.screen === "gameover";
      $("top-hud").classList.toggle("hidden", !isPlaying);
      $("crisis-strip").classList.toggle("hidden", !isPlaying);
      $("consoles-grid").classList.toggle("hidden", !isPlaying);
      $("title-overlay").classList.toggle("hidden", !isTitle);
      $("report-overlay").classList.toggle("hidden", !isOver);
      $("btn-mute").innerHTML = this.audio.isMuted() ? SVG_SOUND_OFF : SVG_SOUND_ON;
      if (isOver) {
        this.renderReportModal();
        return;
      }
      if (!isPlaying) return;
      const bill = getCurrentBill(s);
      $("quarter-pill").textContent = `Q${s.quarter} / ${s.maxQuarters}`;
      $("crisis-label").textContent = `QUARTER ${s.quarter} CRISIS BILL`;
      $("crisis-name").textContent = bill.title;
      $("m-parl-econ").textContent = `${s.parl.economy}%`;
      $("m-pres-econ").textContent = `${s.pres.economy}%`;
      $("m-parl-bills").textContent = `${s.parl.billsPassed}`;
      $("m-pres-bills").textContent = `${s.pres.billsPassed}`;
      $("m-parl-dead").textContent = `${s.parl.deadlockTurns}`;
      $("m-pres-dead").textContent = `${s.pres.deadlockTurns}`;
      $("m-parl-coll").textContent = `${s.parl.collapses}`;
      $("m-pres-veto").textContent = `${s.pres.vetoes}`;
      $("bill-summary").textContent = bill.summary;
      const ideoText = bill.ideology < 0 ? "Center-Left" : bill.ideology > 0 ? "Center-Right" : "Centrist";
      $("bill-badges").innerHTML = `<span class="bill-badge">${ideoText}</span><span class="bill-badge impact">+${bill.econBoost}% Econ</span>`;
      const shockEl = $("shock-alert");
      if (bill.shock) {
        shockEl.textContent = `${bill.shock.title}: ${bill.shock.detail}`;
        shockEl.classList.remove("hidden");
      } else {
        shockEl.classList.add("hidden");
      }
      const nextBtn = $("btn-next-quarter");
      const readyNext = this.bothResolved();
      nextBtn.classList.toggle("hidden", !readyNext);
      nextBtn.textContent = s.quarter >= s.maxQuarters ? "View Final Report \u2192" : `Advance to Q${s.quarter + 1} \u2192`;
      $("parl-econ-val").textContent = `${s.parl.economy}%`;
      const conf = s.parl.confidence;
      $("parl-conf-val").textContent = `${conf}%`;
      const confBar = $("parl-conf-bar");
      confBar.style.width = `${conf}%`;
      confBar.classList.toggle("med", conf <= 50 && conf > 25);
      confBar.classList.toggle("low", conf <= 25);
      const parlSeats = getParlCoalitionSeats(s);
      const whipCost = getParlWhipCost(s);
      const parlSeatsEl = $("parl-seats-val");
      parlSeatsEl.textContent = `${parlSeats} / 100`;
      parlSeatsEl.className = `stat-pill-val ${parlSeats >= 51 ? "c-good" : "c-danger"}`;
      $("parl-friction-val").textContent = parlSeats >= 51 ? `-${whipCost} conf` : "NO MAJ";
      this.renderParlPartyBar();
      const parlWhipBtn = $("btn-parl-whip");
      const parlCompBtn = $("btn-parl-comp");
      const parlSnapBtn = $("btn-parl-snap");
      const parlDone = s.parl.resolvedThisQuarter;
      parlWhipBtn.disabled = parlDone || parlSeats < 51;
      parlCompBtn.disabled = parlDone || parlSeats < 51;
      parlSnapBtn.disabled = parlDone;
      $("sub-parl-whip").textContent = parlSeats >= 51 ? `+${bill.econBoost}% econ \xB7 -${whipCost} conf` : "Need 51+ seats";
      $("sub-parl-comp").textContent = `+${Math.round(bill.econBoost * 0.65)}% econ \xB7 +10 conf`;
      const parlStamp = $("parl-stamp");
      const parlNote = $("parl-outcome-note");
      if (s.parl.lastOutcome) {
        parlStamp.textContent = s.parl.lastOutcome.stamp;
        parlStamp.className = `stamp-overlay ${s.parl.lastOutcome.stampClass}`;
        parlNote.textContent = s.parl.lastOutcome.note;
        parlNote.classList.remove("hidden");
      } else {
        parlStamp.classList.add("hidden");
        parlNote.classList.add("hidden");
      }
      $("pres-econ-val").textContent = `${s.pres.economy}%`;
      const yrsLeft = (s.pres.termRemaining / 4).toFixed(1);
      $("pres-term-val").textContent = `${s.pres.termRemaining} QTRS (${yrsLeft} YR)`;
      $("pres-term-bar").style.width = `${s.pres.termRemaining / 16 * 100}%`;
      const presAyes = getPresTotalAyes(s, false);
      const amendedAyes = getPresTotalAyes(s, true);
      const signs = willPresSign(s, false);
      const presAyeEl = $("pres-aye-val");
      presAyeEl.textContent = `${presAyes} / 100`;
      presAyeEl.className = `stat-pill-val ${presAyes >= 67 ? "c-good" : presAyes >= 51 ? "c-pres" : "c-danger"}`;
      const stanceEl = $("pres-stance-val");
      if (signs) {
        stanceEl.textContent = "WILL SIGN";
        stanceEl.className = "stat-pill-val c-good";
      } else if (presAyes >= 67) {
        stanceEl.textContent = "OVERRIDE";
        stanceEl.className = "stat-pill-val c-good";
      } else {
        stanceEl.textContent = "VETO RISK";
        stanceEl.className = "stat-pill-val c-danger";
      }
      this.renderPresPartyBar();
      const presVoteBtn = $("btn-pres-vote");
      const presAmendBtn = $("btn-pres-amend");
      const presEoBtn = $("btn-pres-eo");
      const presDone = s.pres.resolvedThisQuarter;
      presVoteBtn.disabled = presDone;
      presAmendBtn.disabled = presDone;
      presEoBtn.disabled = presDone;
      $("sub-pres-vote").textContent = presAyes < 51 ? `Fails (${presAyes}/51 Aye)` : signs ? `Sign (+${bill.econBoost}% econ)` : presAyes >= 67 ? `2/3 Override (+${bill.econBoost}%)` : `Vetoed (${presAyes}/67 Aye)`;
      $("sub-pres-amend").textContent = `${amendedAyes} Aye \xB7 +${Math.round(bill.econBoost * 0.6)}% econ`;
      const presStamp = $("pres-stamp");
      const presNote = $("pres-outcome-note");
      if (s.pres.lastOutcome) {
        presStamp.textContent = s.pres.lastOutcome.stamp;
        presStamp.className = `stamp-overlay ${s.pres.lastOutcome.stampClass}`;
        presNote.textContent = s.pres.lastOutcome.note;
        presNote.classList.remove("hidden");
      } else {
        presStamp.classList.add("hidden");
        presNote.classList.add("hidden");
      }
    }
    renderParlPartyBar() {
      const bar = $("parl-party-bar");
      bar.innerHTML = "";
      for (const p of PARTIES) {
        const inCoalition = this.state.parl.coalition[p.id];
        const seats = this.state.parl.seats[p.id];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `party-chip ${inCoalition ? "in-coalition" : ""}`;
        btn.style.setProperty("--party-color", p.color);
        btn.disabled = this.state.parl.resolvedThisQuarter;
        btn.title = `${p.name} (${p.tagline}) \u2014 Click to toggle coalition`;
        btn.innerHTML = `<span class="party-chip-top"><span class="party-dot"></span>${p.shortName}</span><span class="party-seats">${seats}</span><span class="party-tag">${inCoalition ? "IN GOV" : "OPP"}</span>`;
        btn.addEventListener("click", () => {
          if (toggleCoalitionParty(this.state, p.id)) {
            this.audio.playSfx("click");
            this.renderAll();
          }
        });
        bar.appendChild(btn);
      }
    }
    renderPresPartyBar() {
      const bar = $("pres-party-bar");
      bar.innerHTML = "";
      const ayesByParty = getPresPartyAyeSeats(this.state, false);
      for (const p of PARTIES) {
        const seats = this.state.pres.seats[p.id];
        const ayes = ayesByParty[p.id];
        const mostlyAye = ayes >= Math.ceil(seats * 0.5);
        const isPresParty = p.id === this.state.pres.presidentParty;
        const div = document.createElement("div");
        div.className = `party-chip readonly ${mostlyAye ? "voting-aye" : "voting-nay"}`;
        div.style.setProperty("--party-color", p.color);
        div.title = `${p.name}: ${ayes}/${seats} voting Aye${isPresParty ? " (President's Party)" : ""}`;
        div.innerHTML = `<span class="party-chip-top"><span class="party-dot"></span>${p.shortName}</span><span class="party-seats">${ayes}/${seats}</span><span class="party-tag">${isPresParty ? "\u2605 EXEC" : mostlyAye ? "AYE" : "NAY"}</span>`;
        bar.appendChild(div);
      }
    }
    renderReportModal() {
      const s = this.state;
      const summary = buildComparativeSummary(s);
      $("report-headline").textContent = summary.headline;
      $("report-verdict").textContent = summary.verdict;
      $("report-takeaway").textContent = summary.takeaway;
      const rows = [
        ["Metric", "Parliamentary", "Presidential"],
        ["Final Economy Health", `${s.parl.economy}%`, `${s.pres.economy}%`],
        ["Crisis Bills Passed", `${s.parl.billsPassed} / ${s.maxQuarters}`, `${s.pres.billsPassed} / ${s.maxQuarters}`],
        ["Deadlock Quarters", `${s.parl.deadlockTurns}`, `${s.pres.deadlockTurns}`],
        [
          "Instability / Checks",
          `${s.parl.collapses} Snap Election${s.parl.collapses === 1 ? "" : "s"}`,
          `${s.pres.vetoes} Veto${s.pres.vetoes === 1 ? "" : "es"} (${s.pres.vetoesOverridden} Overridden)`
        ],
        ["Final Stability / Term", `${s.parl.confidence}% Confidence`, `${s.pres.termRemaining} Qtrs Left (Fixed)`]
      ];
      const table = $("report-table");
      table.innerHTML = "";
      rows.forEach((row, rIdx) => {
        row.forEach((cell, cIdx) => {
          const div = document.createElement("div");
          if (rIdx === 0) {
            div.className = `rt-cell rt-head ${cIdx === 1 ? "c-parl" : cIdx === 2 ? "c-pres" : ""}`;
          } else {
            div.className = `rt-cell ${cIdx === 0 ? "rt-label" : cIdx === 1 ? "c-parl" : "c-pres"}`;
          }
          div.textContent = cell;
          table.appendChild(div);
        });
      });
    }
  };

  // src/main.ts
  var SAVE_KEY = "coalition_vs_veto_progress_v1";
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 400))
      ]);
    }
    let state = createInitialState();
    const audio = new CivicAudio();
    const bgCanvasEl = document.getElementById("bg-canvas");
    const bgCanvas = new AmbientBgCanvas(bgCanvasEl);
    let saved = { bestAvgEconomy: 0, runsCompleted: 0 };
    const handleSaveProgress = (avgEcon) => {
      saved = {
        bestAvgEconomy: Math.max(saved.bestAvgEconomy, avgEcon),
        runsCompleted: saved.runsCompleted + 1
      };
      ui.setSavedProgress(saved);
      void saveState(SAVE_KEY, saved);
    };
    const handleResetState = () => {
      state = createInitialState();
      if (window.game) {
        window.game.state = state;
      }
      return state;
    };
    const ui = new GameUI(state, audio, bgCanvas, handleSaveProgress, handleResetState);
    loadState(SAVE_KEY, saved).then((loaded) => {
      if (loaded && typeof loaded.bestAvgEconomy === "number") {
        saved = loaded;
        ui.setSavedProgress(saved);
      }
    });
    const onResize = () => ui.handleResize();
    window.addEventListener("resize", onResize);
    let paused = false;
    let lastTs = performance.now();
    const step = (dt) => {
      ui.pollGamepad();
      ui.renderCanvases(dt);
    };
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1e3));
      lastTs = now;
      if (!paused) {
        step(dt);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.game = {
      state,
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          step(dt);
        }
      },
      pause() {
        paused = true;
      },
      resume() {
        paused = false;
        lastTs = performance.now();
      },
      start() {
        ui.startGame();
      },
      reset() {
        ui.resetGame();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvY2FudmFzUmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbS50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdnYXZlbCdcbiAgfCAndmV0bydcbiAgfCAnb3ZlcnJpZGUnXG4gIHwgJ3dhcm5pbmcnXG4gIHwgJ2VsZWN0aW9uJ1xuICB8ICdzaG9jaydcbiAgfCAnYWR2YW5jZSc7XG5cbmV4cG9ydCBjbGFzcyBDaXZpY0F1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21UaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RlcCA9IDA7XG4gIHByaXZhdGUgYmdtUnVubmluZyA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb2FsaXRpb25fdnNfdmV0b19tdXRlZCcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVJ1bm5pbmcpIHtcbiAgICAgIHRoaXMuc3RhcnRQcm9jZWR1cmFsQmdtKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtUnVubmluZykge1xuICAgICAgdGhpcy5zdGFydFByb2NlZHVyYWxCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFByb2NlZHVyYWxCZ20oKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBjb25zdCBiZ21HYWluID0gdGhpcy5tZ3IuYmdtR2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYmdtR2FpbikgcmV0dXJuO1xuICAgIHRoaXMuYmdtUnVubmluZyA9IHRydWU7XG5cbiAgICAvLyBTdWJ0bGUsIGNlcmVicmFsIGNpdmljLXN0cmF0ZWd5IGFtYmllbnQgcHVsc2UgKEQgRG9yaWFuIC8gRCBtaW5vcjkgcHJvZ3Jlc3Npb25zKVxuICAgIGNvbnN0IGJhc3NOb3RlcyA9IFs3My40MiwgNzMuNDIsIDY1LjQxLCA4Mi40MV07IC8vIEQyLCBEMiwgQzIsIEUyXG4gICAgY29uc3QgYXJwTm90ZXMgPSBbMjkzLjY2LCAzNDkuMjMsIDQ0MC4wLCA1MjMuMjUsIDQ0MC4wLCAzNDkuMjMsIDMyOS42MywgMjkzLjY2XTtcblxuICAgIGNvbnN0IHBsYXlTdGVwID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVJ1bm5pbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLm1nci5jb250ZXh0O1xuICAgICAgY29uc3QgZyA9IHRoaXMubWdyLmJnbUdhaW47XG4gICAgICBpZiAoIWMgfHwgIWcgfHwgYy5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IG5vdyA9IGMuY3VycmVudFRpbWU7XG4gICAgICBjb25zdCBzdGVwID0gdGhpcy5iZ21TdGVwKys7XG5cbiAgICAgIC8vIFNvZnQgd2FybSBwdWxzZSBvbiBldmVyeSA0dGggc3RlcFxuICAgICAgaWYgKHN0ZXAgJSA0ID09PSAwKSB7XG4gICAgICAgIGNvbnN0IGJhc3NGcmVxID0gYmFzc05vdGVzW01hdGguZmxvb3Ioc3RlcCAvIDQpICUgYmFzc05vdGVzLmxlbmd0aF07XG4gICAgICAgIGNvbnN0IG9zYyA9IGMuY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBmaWx0ZXIgPSBjLmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBjb25zdCBlbnYgPSBjLmNyZWF0ZUdhaW4oKTtcblxuICAgICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzc0ZyZXEsIG5vdyk7XG4gICAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcblxuICAgICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4yNiwgbm93ICsgMC4wOCk7XG4gICAgICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAxLjU1KTtcblxuICAgICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgICBmaWx0ZXIuY29ubmVjdChlbnYpO1xuICAgICAgICBlbnYuY29ubmVjdChnKTtcbiAgICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICAgIG9zYy5zdG9wKG5vdyArIDEuNik7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGljYXRlIGNpdmljIHRpY2tlciAvIHN0cmF0ZWd5IGFycGVnZ2lvXG4gICAgICBjb25zdCBhcnBGcmVxID0gYXJwTm90ZXNbc3RlcCAlIGFycE5vdGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBvc2MyID0gYy5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBlbnYyID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MyLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShhcnBGcmVxLCBub3cpO1xuXG4gICAgICBlbnYyLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgICAgZW52Mi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wNzUsIG5vdyArIDAuMDIpO1xuICAgICAgZW52Mi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjM0KTtcblxuICAgICAgb3NjMi5jb25uZWN0KGVudjIpO1xuICAgICAgZW52Mi5jb25uZWN0KGcpO1xuICAgICAgb3NjMi5zdGFydChub3cpO1xuICAgICAgb3NjMi5zdG9wKG5vdyArIDAuMzgpO1xuICAgIH07XG5cbiAgICBwbGF5U3RlcCgpO1xuICAgIHRoaXMuYmdtVGltZXIgPSB3aW5kb3cuc2V0SW50ZXJ2YWwocGxheVN0ZXAsIDQ0MCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChuYW1lOiBTZnhOYW1lKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgY29uc3QgYyA9IHRoaXMubWdyLmNvbnRleHQ7XG4gICAgY29uc3QgZyA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjIHx8ICFnIHx8IHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gYy5jdXJyZW50VGltZTtcblxuICAgIHN3aXRjaCAobmFtZSkge1xuICAgICAgY2FzZSAnY2xpY2snOiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGMuY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBlbnYgPSBjLmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCwgbm93KTtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDc2MCwgbm93ICsgMC4wNDUpO1xuICAgICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIyLCBub3cpO1xuICAgICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1NSk7XG4gICAgICAgIG9zYy5jb25uZWN0KGVudik7XG4gICAgICAgIGVudi5jb25uZWN0KGcpO1xuICAgICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdnYXZlbCc6IHtcbiAgICAgICAgLy8gQ3Jpc3Agd29vZGVuIGdhdmVsIGtub2NrICsgYnJpZ2h0IG1ham9yIGNoaW1lXG4gICAgICAgIGNvbnN0IGtub2NrID0gYy5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGtFbnYgPSBjLmNyZWF0ZUdhaW4oKTtcbiAgICAgICAga25vY2sudHlwZSA9ICdzaW5lJztcbiAgICAgICAga25vY2suZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE5MCwgbm93KTtcbiAgICAgICAga25vY2suZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNjgsIG5vdyArIDAuMDkpO1xuICAgICAgICBrRW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC40NSwgbm93KTtcbiAgICAgICAga0Vudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTEpO1xuICAgICAgICBrbm9jay5jb25uZWN0KGtFbnYpO1xuICAgICAgICBrRW52LmNvbm5lY3QoZyk7XG4gICAgICAgIGtub2NrLnN0YXJ0KG5vdyk7XG4gICAgICAgIGtub2NrLnN0b3Aobm93ICsgMC4xMik7XG5cbiAgICAgICAgWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IG8gPSBjLmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgICBjb25zdCBlID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICAgICAgby50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgICAgICBvLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyAwLjA0ICsgaWR4ICogMC4wNTUpO1xuICAgICAgICAgIGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNCArIGlkeCAqIDAuMDU1KTtcbiAgICAgICAgICBlLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjIsIG5vdyArIDAuMDYgKyBpZHggKiAwLjA1NSk7XG4gICAgICAgICAgZS5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzYgKyBpZHggKiAwLjA1NSk7XG4gICAgICAgICAgby5jb25uZWN0KGUpO1xuICAgICAgICAgIGUuY29ubmVjdChnKTtcbiAgICAgICAgICBvLnN0YXJ0KG5vdyArIDAuMDQgKyBpZHggKiAwLjA1NSk7XG4gICAgICAgICAgby5zdG9wKG5vdyArIDAuNCArIGlkeCAqIDAuMDU1KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICd2ZXRvJzoge1xuICAgICAgICAvLyBIZWF2eSBhdXRob3JpdGF0aXZlIHN0YW1wIHRodWQgKyBkZXNjZW5kaW5nIGRpc3NvbmFudCB0b25lXG4gICAgICAgIGNvbnN0IHN1YiA9IGMuY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBzRW52ID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICAgIHN1Yi50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgICAgc3ViLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDUsIG5vdyk7XG4gICAgICAgIHN1Yi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0Miwgbm93ICsgMC4yMik7XG4gICAgICAgIGNvbnN0IGZpbHQgPSBjLmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBmaWx0LnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICAgIGZpbHQuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDM0MCwgbm93KTtcbiAgICAgICAgc0Vudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuNDIsIG5vdyk7XG4gICAgICAgIHNFbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICAgICAgc3ViLmNvbm5lY3QoZmlsdCk7XG4gICAgICAgIGZpbHQuY29ubmVjdChzRW52KTtcbiAgICAgICAgc0Vudi5jb25uZWN0KGcpO1xuICAgICAgICBzdWIuc3RhcnQobm93KTtcbiAgICAgICAgc3ViLnN0b3Aobm93ICsgMC4zKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ292ZXJyaWRlJzoge1xuICAgICAgICAvLyBUcml1bXBoYW50IGJyYXNzeSA0LW5vdGUgZmFuZmFyZVxuICAgICAgICBbNDQwLCA1NTQuMzcsIDY1OS4yNSwgODgwXS5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgICAgICBjb25zdCBvID0gYy5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgICAgY29uc3QgZSA9IGMuY3JlYXRlR2FpbigpO1xuICAgICAgICAgIG8udHlwZSA9ICdzYXd0b290aCc7XG4gICAgICAgICAgY29uc3QgZmlsdCA9IGMuY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICAgICAgZmlsdC50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICAgIGZpbHQuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MDAsIG5vdyk7XG4gICAgICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDY1O1xuICAgICAgICAgIG8uZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgICAgIGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICAgICAgZS5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgdCArIDAuMDIpO1xuICAgICAgICAgIGUuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4zNCk7XG4gICAgICAgICAgby5jb25uZWN0KGZpbHQpO1xuICAgICAgICAgIGZpbHQuY29ubmVjdChlKTtcbiAgICAgICAgICBlLmNvbm5lY3QoZyk7XG4gICAgICAgICAgby5zdGFydCh0KTtcbiAgICAgICAgICBvLnN0b3AodCArIDAuMzYpO1xuICAgICAgICB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ3dhcm5pbmcnOiB7XG4gICAgICAgIC8vIERvdWJsZSBjb25maWRlbmNlIHdhcm5pbmcgcHVsc2VcbiAgICAgICAgWzAsIDAuMTRdLmZvckVhY2goKG9mZnNldCkgPT4ge1xuICAgICAgICAgIGNvbnN0IG8gPSBjLmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgICBjb25zdCBlID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICAgICAgby50eXBlID0gJ3NxdWFyZSc7XG4gICAgICAgICAgby5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzEwLCBub3cgKyBvZmZzZXQpO1xuICAgICAgICAgIGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCBub3cgKyBvZmZzZXQpO1xuICAgICAgICAgIGUuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBvZmZzZXQgKyAwLjEpO1xuICAgICAgICAgIG8uY29ubmVjdChlKTtcbiAgICAgICAgICBlLmNvbm5lY3QoZyk7XG4gICAgICAgICAgby5zdGFydChub3cgKyBvZmZzZXQpO1xuICAgICAgICAgIG8uc3RvcChub3cgKyBvZmZzZXQgKyAwLjExKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdlbGVjdGlvbic6IHtcbiAgICAgICAgLy8gRHJhbWF0aWMgc25hcCBlbGVjdGlvbiBzd2VlcGluZyBjaG9yZFxuICAgICAgICBbMjIwLCAyNjEuNjMsIDMyOS42MywgMzkyLCA1MjMuMjVdLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IG8gPSBjLmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgICBjb25zdCBlID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICAgICAgby50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNztcbiAgICAgICAgICBvLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgICAgICBlLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgICAgIGUuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIsIHQgKyAwLjAzKTtcbiAgICAgICAgICBlLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNTUpO1xuICAgICAgICAgIG8uY29ubmVjdChlKTtcbiAgICAgICAgICBlLmNvbm5lY3QoZyk7XG4gICAgICAgICAgby5zdGFydCh0KTtcbiAgICAgICAgICBvLnN0b3AodCArIDAuNik7XG4gICAgICAgIH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnc2hvY2snOiB7XG4gICAgICAgIGNvbnN0IG8gPSBjLmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZSA9IGMuY3JlYXRlR2FpbigpO1xuICAgICAgICBvLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgICBvLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0MjAsIG5vdyk7XG4gICAgICAgIG8uZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTYwLCBub3cgKyAwLjM1KTtcbiAgICAgICAgY29uc3QgZmlsdCA9IGMuY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICAgIGZpbHQudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgICAgZmlsdC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTAwLCBub3cpO1xuICAgICAgICBlLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICAgICAgZS5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzgpO1xuICAgICAgICBvLmNvbm5lY3QoZmlsdCk7XG4gICAgICAgIGZpbHQuY29ubmVjdChlKTtcbiAgICAgICAgZS5jb25uZWN0KGcpO1xuICAgICAgICBvLnN0YXJ0KG5vdyk7XG4gICAgICAgIG8uc3RvcChub3cgKyAwLjQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnYWR2YW5jZSc6IHtcbiAgICAgICAgY29uc3QgbyA9IGMuY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBlID0gYy5jcmVhdGVHYWluKCk7XG4gICAgICAgIG8udHlwZSA9ICdzaW5lJztcbiAgICAgICAgby5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzkyLCBub3cpO1xuICAgICAgICBvLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDU4Ny4zMywgbm93ICsgMC4xMik7XG4gICAgICAgIGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICAgICAgICBlLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG4gICAgICAgIG8uY29ubmVjdChlKTtcbiAgICAgICAgZS5jb25uZWN0KGcpO1xuICAgICAgICBvLnN0YXJ0KG5vdyk7XG4gICAgICAgIG8uc3RvcChub3cgKyAwLjE4KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5iZ21SdW5uaW5nID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuYmdtVGltZXIgIT09IG51bGwpIHtcbiAgICAgIGNsZWFySW50ZXJ2YWwodGhpcy5iZ21UaW1lcik7XG4gICAgICB0aGlzLmJnbVRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ3Jpc2lzQmlsbCwgUGFydHlEZWYsIFBhcnR5SWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBBUlRJRVM6IFBhcnR5RGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ0xVJyxcbiAgICBuYW1lOiAnTGFib3IgVW5pb24nLFxuICAgIHNob3J0TmFtZTogJ0xhYm9yJyxcbiAgICBpZGVvbG9neTogLTIsXG4gICAgY29sb3I6ICcjZWY0NDQ0JyxcbiAgICB0YWdsaW5lOiAnUHVibGljIHN0aW11bHVzICYgd2FnZSBmbG9vcnMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdHSCcsXG4gICAgbmFtZTogJ0dyZWVuIEhvcml6b24nLFxuICAgIHNob3J0TmFtZTogJ0dyZWVuJyxcbiAgICBpZGVvbG9neTogLTEsXG4gICAgY29sb3I6ICcjMTBiOTgxJyxcbiAgICB0YWdsaW5lOiAnQ2xlYW4gZ3JpZCAmIHRhcmdldGVkIHJlbGllZicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ0NSJyxcbiAgICBuYW1lOiAnQ2l2aWMgUmVuZXdhbCcsXG4gICAgc2hvcnROYW1lOiAnQ2l2aWMnLFxuICAgIGlkZW9sb2d5OiAwLFxuICAgIGNvbG9yOiAnIzNiODJmNicsXG4gICAgdGFnbGluZTogJ0NlbnRyaXN0IGluc3RpdHV0aW9uYWwgYmFsYW5jZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ0ZNJyxcbiAgICBuYW1lOiAnRnJlZSBNYXJrZXQnLFxuICAgIHNob3J0TmFtZTogJ01hcmtldCcsXG4gICAgaWRlb2xvZ3k6IDEsXG4gICAgY29sb3I6ICcjZjU5ZTBiJyxcbiAgICB0YWdsaW5lOiAnVGF4IGN1dHMgJiBjcmVkaXQgbGlxdWlkaXR5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnTkYnLFxuICAgIG5hbWU6ICdOYXRpb25hbCBGcm9udCcsXG4gICAgc2hvcnROYW1lOiAnTmF0aW9uJyxcbiAgICBpZGVvbG9neTogMixcbiAgICBjb2xvcjogJyNhODU1ZjcnLFxuICAgIHRhZ2xpbmU6ICdEb21lc3RpYyB0YXJpZmZzICYgcHJvdGVjdGlvbicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUEFSVFlfT1JERVI6IFBhcnR5SWRbXSA9IFsnTFUnLCAnR0gnLCAnQ1InLCAnRk0nLCAnTkYnXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFBhcnR5KGlkOiBQYXJ0eUlkKTogUGFydHlEZWYge1xuICByZXR1cm4gUEFSVElFUy5maW5kKChwKSA9PiBwLmlkID09PSBpZCkhO1xufVxuXG5leHBvcnQgY29uc3QgSU5JVElBTF9TRUFUUzogUmVjb3JkPFBhcnR5SWQsIG51bWJlcj4gPSB7XG4gIExVOiAyMixcbiAgR0g6IDE2LFxuICBDUjogMjYsXG4gIEZNOiAyMSxcbiAgTkY6IDE1LFxufTtcblxuZXhwb3J0IGNvbnN0IElOSVRJQUxfQ09BTElUSU9OOiBSZWNvcmQ8UGFydHlJZCwgYm9vbGVhbj4gPSB7XG4gIExVOiBmYWxzZSxcbiAgR0g6IHRydWUsXG4gIENSOiB0cnVlLFxuICBGTTogZmFsc2UsXG4gIE5GOiBmYWxzZSxcbn07IC8vIFN0YXJ0cyBhdCA0MiBzZWF0cyBzbyBwbGF5ZXIgYWN0aXZlbHkgYXNzZW1ibGVzIGEgNTErIG1ham9yaXR5IG9uIFExIVxuXG5leHBvcnQgY29uc3QgQ1JJU0lTX0JJTExTOiBDcmlzaXNCaWxsW10gPSBbXG4gIHtcbiAgICBxdWFydGVyOiAxLFxuICAgIHRpdGxlOiAnRW1lcmdlbmN5IEdyaWQgU3RhYmlsaXphdGlvbiBBY3QnLFxuICAgIHN1bW1hcnk6ICdQdWJsaWMgZW5lcmd5IHN1YnNpZGllcyAmIHV0aWxpdHkgcmF0ZSBjYXBzIHRvIGhhbHQgaW5kdXN0cmlhbCBibGFja291dHMuJyxcbiAgICBpZGVvbG9neTogLTEsXG4gICAgZWNvbkJvb3N0OiAxNCxcbiAgICBkZWFkbG9ja1BlbmFsdHk6IDcsXG4gICAgc3VwcG9ydEJ5UGFydHk6IHsgTFU6IDAuOTUsIEdIOiAxLjAsIENSOiAwLjcyLCBGTTogMC4yNSwgTkY6IDAuMzUgfSxcbiAgICBwcmVzU3VwcG9ydHM6IGZhbHNlLCAvLyBGcmVlIE1hcmtldCBQcmVzaWRlbnQgdGhyZWF0ZW5zIHZldG8gdW5sZXNzIGFtZW5kZWQhXG4gIH0sXG4gIHtcbiAgICBxdWFydGVyOiAyLFxuICAgIHRpdGxlOiAnU292ZXJlaWduIEJhbmsgTGlxdWlkaXR5IFBhY2thZ2UnLFxuICAgIHN1bW1hcnk6ICdFbWVyZ2VuY3kgY2VudHJhbC1iYW5rIGNyZWRpdCBsaW5lcyAmIHRlbXBvcmFyeSBkZXJlZ3VsYXRpb24gZm9yIHJlZ2lvbmFsIGxlbmRlcnMuJyxcbiAgICBpZGVvbG9neTogMSxcbiAgICBlY29uQm9vc3Q6IDE1LFxuICAgIGRlYWRsb2NrUGVuYWx0eTogOCxcbiAgICBzdXBwb3J0QnlQYXJ0eTogeyBMVTogMC4xNSwgR0g6IDAuMywgQ1I6IDAuNzgsIEZNOiAxLjAsIE5GOiAwLjU1IH0sXG4gICAgcHJlc1N1cHBvcnRzOiB0cnVlLFxuICAgIHNob2NrOiB7XG4gICAgICBpZDogJ2VuZXJneS1zcGlrZScsXG4gICAgICB0aXRsZTogJ1NIT0NLOiBFbmVyZ3kgUHJpY2UgU3Bpa2UnLFxuICAgICAgZGV0YWlsOiAnV2hvbGVzYWxlIHBvd2VyIGp1bXBzIDQwJSAoLTUlIEVjb24sIC04IFBhcmwgQ29uZmlkZW5jZSkuJyxcbiAgICAgIGVjb25QZW5hbHR5OiA1LFxuICAgICAgY29uZlBlbmFsdHk6IDgsXG4gICAgICBwb2xhcml6YXRpb25EZWx0YTogNixcbiAgICB9LFxuICB9LFxuICB7XG4gICAgcXVhcnRlcjogMyxcbiAgICB0aXRsZTogJ0luZmxhdGlvbiBTaGllbGQgJiBXYWdlIEFjY29yZCcsXG4gICAgc3VtbWFyeTogJ1RhcmdldGVkIGhvdXNlaG9sZCByZWJhdGVzIHBhaXJlZCB3aXRoIHRlbXBvcmFyeSBjb3Jwb3JhdGUgd2luZGZhbGwgbGV2aWVzLicsXG4gICAgaWRlb2xvZ3k6IC0xLFxuICAgIGVjb25Cb29zdDogMTQsXG4gICAgZGVhZGxvY2tQZW5hbHR5OiA3LFxuICAgIHN1cHBvcnRCeVBhcnR5OiB7IExVOiAxLjAsIEdIOiAwLjksIENSOiAwLjY4LCBGTTogMC4xNSwgTkY6IDAuNDUgfSxcbiAgICBwcmVzU3VwcG9ydHM6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgcXVhcnRlcjogNCxcbiAgICB0aXRsZTogJ1N1cHBseSBDb3JyaWRvciBNb2Rlcm5pemF0aW9uIEJpbGwnLFxuICAgIHN1bW1hcnk6ICdQb3J0IGF1dG9tYXRpb24sIGN1c3RvbXMgZmFzdC10cmFja2luZywgYW5kIGJpcGFydGlzYW4gZnJlaWdodCBpbmZyYXN0cnVjdHVyZSBib25kcy4nLFxuICAgIGlkZW9sb2d5OiAwLFxuICAgIGVjb25Cb29zdDogMTUsXG4gICAgZGVhZGxvY2tQZW5hbHR5OiA4LFxuICAgIHN1cHBvcnRCeVBhcnR5OiB7IExVOiAwLjU1LCBHSDogMC43MiwgQ1I6IDAuOTYsIEZNOiAwLjg1LCBORjogMC40IH0sXG4gICAgcHJlc1N1cHBvcnRzOiB0cnVlLFxuICAgIHNob2NrOiB7XG4gICAgICBpZDogJ2JhbmtpbmctY3J1bmNoJyxcbiAgICAgIHRpdGxlOiAnU0hPQ0s6IFJlZ2lvbmFsIEJhbmtpbmcgQ3J1bmNoJyxcbiAgICAgIGRldGFpbDogJ0NyZWRpdCB0aWdodGVucyBzaGFycGx5ICgtNiUgRWNvbiwgLTEwIFBhcmwgQ29uZmlkZW5jZSkuJyxcbiAgICAgIGVjb25QZW5hbHR5OiA2LFxuICAgICAgY29uZlBlbmFsdHk6IDEwLFxuICAgICAgcG9sYXJpemF0aW9uRGVsdGE6IDgsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIHF1YXJ0ZXI6IDUsXG4gICAgdGl0bGU6ICdEb21lc3RpYyBNYW51ZmFjdHVyaW5nICYgVGFyaWZmIFJlbGllZicsXG4gICAgc3VtbWFyeTogJ1N0cmF0ZWdpYyByZXNob3JpbmcgdGF4IGNyZWRpdHMgcGFpcmVkIHdpdGggdGFyZ2V0ZWQgaW1wb3J0IGR1dGllcyBvbiBrZXkgaW5wdXRzLicsXG4gICAgaWRlb2xvZ3k6IDEsXG4gICAgZWNvbkJvb3N0OiAxNCxcbiAgICBkZWFkbG9ja1BlbmFsdHk6IDcsXG4gICAgc3VwcG9ydEJ5UGFydHk6IHsgTFU6IDAuNDgsIEdIOiAwLjI1LCBDUjogMC41NSwgRk06IDAuODgsIE5GOiAwLjk2IH0sXG4gICAgcHJlc1N1cHBvcnRzOiB0cnVlLFxuICAgIHNob2NrOiB7XG4gICAgICBpZDogJ21pZHRlcm0tc2hpZnQnLFxuICAgICAgdGl0bGU6ICdNSURURVJNIFNISUZUIChQcmVzaWRlbnRpYWwgQ2hhbWJlciknLFxuICAgICAgZGV0YWlsOiAnT3Bwb3NpdGlvbiBnYWlucyBzZWF0cyBpbiBQcmVzaWRlbnRpYWwgTGVnaXNsYXR1cmU7IFByZXNpZGVudCByZW1haW5zIGZpeGVkIGluIG9mZmljZS4nLFxuICAgICAgZWNvblBlbmFsdHk6IDAsXG4gICAgICBjb25mUGVuYWx0eTogMCxcbiAgICAgIHBvbGFyaXphdGlvbkRlbHRhOiAxMCxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgcXVhcnRlcjogNixcbiAgICB0aXRsZTogJ0NvbnN1bWVyIENyZWRpdCAmIEhvdXNpbmcgQmFja3N0b3AnLFxuICAgIHN1bW1hcnk6ICdGZWRlcmFsIG1vcnRnYWdlIGZvcmJlYXJhbmNlIGFuZCBzdHJpY3QgY2FwcyBvbiBlbWVyZ2VuY3kgY29uc3VtZXIgaW50ZXJlc3QgcmF0ZXMuJyxcbiAgICBpZGVvbG9neTogLTEsXG4gICAgZWNvbkJvb3N0OiAxNSxcbiAgICBkZWFkbG9ja1BlbmFsdHk6IDgsXG4gICAgc3VwcG9ydEJ5UGFydHk6IHsgTFU6IDAuOTUsIEdIOiAwLjg4LCBDUjogMC43NCwgRk06IDAuMiwgTkY6IDAuNTggfSxcbiAgICBwcmVzU3VwcG9ydHM6IGZhbHNlLFxuICAgIHNob2NrOiB7XG4gICAgICBpZDogJ3N1cHBseS1mcmVlemUnLFxuICAgICAgdGl0bGU6ICdTSE9DSzogU3VwcGx5IENoYWluIEZyZWV6ZScsXG4gICAgICBkZXRhaWw6ICdTaGlwcGluZyBib3R0bGVuZWNrIHN0YWxscyBleHBvcnRzICgtNSUgRWNvbiwgLTkgUGFybCBDb25maWRlbmNlKS4nLFxuICAgICAgZWNvblBlbmFsdHk6IDUsXG4gICAgICBjb25mUGVuYWx0eTogOSxcbiAgICAgIHBvbGFyaXphdGlvbkRlbHRhOiA2LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBxdWFydGVyOiA3LFxuICAgIHRpdGxlOiAnU292ZXJlaWduIERlYnQgJiBGaXNjYWwgQ29tcGFjdCcsXG4gICAgc3VtbWFyeTogJ1NwZW5kaW5nIHN0YWJpbGl6ZXJzIGFuZCB0YXggYmFzZSBtb2Rlcm5pemF0aW9uIHRvIGNhbG0gYm9uZCBtYXJrZXRzLicsXG4gICAgaWRlb2xvZ3k6IDAsXG4gICAgZWNvbkJvb3N0OiAxNCxcbiAgICBkZWFkbG9ja1BlbmFsdHk6IDcsXG4gICAgc3VwcG9ydEJ5UGFydHk6IHsgTFU6IDAuMzUsIEdIOiAwLjYyLCBDUjogMC45NCwgRk06IDAuODYsIE5GOiAwLjI4IH0sXG4gICAgcHJlc1N1cHBvcnRzOiB0cnVlLFxuICAgIHNob2NrOiB7XG4gICAgICBpZDogJ3BvbGFyaXplZC1yYWxseScsXG4gICAgICB0aXRsZTogJ1NIT0NLOiBQb2xhcml6ZWQgU3RyZWV0IFJhbGxpZXMnLFxuICAgICAgZGV0YWlsOiAnVm90ZXIgcG9sYXJpemF0aW9uIHN1cmdlcyAoLTQlIEVjb24sIC0xMiBQYXJsIENvbmZpZGVuY2UpLicsXG4gICAgICBlY29uUGVuYWx0eTogNCxcbiAgICAgIGNvbmZQZW5hbHR5OiAxMixcbiAgICAgIHBvbGFyaXphdGlvbkRlbHRhOiAxMixcbiAgICB9LFxuICB9LFxuICB7XG4gICAgcXVhcnRlcjogOCxcbiAgICB0aXRsZTogJ05hdGlvbmFsIFJlY292ZXJ5ICYgU3RhYmlsaXR5IENoYXJ0ZXInLFxuICAgIHN1bW1hcnk6ICdDb21wcmVoZW5zaXZlIHJlY292ZXJ5IHBhY2thZ2UgbG9ja2luZyBpbiBtdWx0aS15ZWFyIGludmVzdG1lbnQgYW5kIGZpc2NhbCBndWFyZHJhaWxzLicsXG4gICAgaWRlb2xvZ3k6IDAsXG4gICAgZWNvbkJvb3N0OiAxNixcbiAgICBkZWFkbG9ja1BlbmFsdHk6IDgsXG4gICAgc3VwcG9ydEJ5UGFydHk6IHsgTFU6IDAuNzIsIEdIOiAwLjgyLCBDUjogMC45NSwgRk06IDAuNTUsIE5GOiAwLjM4IH0sXG4gICAgcHJlc1N1cHBvcnRzOiBmYWxzZSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgUEFSVFlfT1JERVIsIGdldFBhcnR5IH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IFBhcnR5SWQgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBzaXplOiBudW1iZXI7XG59XG5cbi8qKlxuICogRnVsbC12aWV3cG9ydCBsaXZlIGFuaW1hdGVkIGNpdmljLWluZm9ncmFwaGljIGJhY2tncm91bmQgY2FudmFzLlxuICogRHJhd3Mgc3VidGxlIHNsYXRlIGJsdWVwcmludCBncmlkLCBkdWFsIGVjb25vbWljIHRlbGVtZXRyeSBwdWxzZSB3YXZlcyxcbiAqIGFuZCBwYXJ0aWNsZSBidXJzdHMgb24gbWFqb3IgbGVnaXNsYXRpdmUgZXZlbnRzLlxuICovXG5leHBvcnQgY2xhc3MgQW1iaWVudEJnQ2FudmFzIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcGFybEVjb24gPSA0MjtcbiAgcHJpdmF0ZSBwcmVzRWNvbiA9IDQyO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICB0aGlzLmN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUZWxlbWV0cnkocGFybEVjb246IG51bWJlciwgcHJlc0Vjb246IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGFybEVjb24gPSBwYXJsRWNvbjtcbiAgICB0aGlzLnByZXNFY29uID0gcHJlc0Vjb247XG4gIH1cblxuICBwdWJsaWMgYnVyc3Qoc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JyB8ICdjZW50ZXInLCBjb2xvcjogc3RyaW5nLCBjb3VudCA9IDI0KTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSBzaWRlID09PSAnbGVmdCcgPyB0aGlzLndpZHRoICogMC4yNSA6IHNpZGUgPT09ICdyaWdodCcgPyB0aGlzLndpZHRoICogMC43NSA6IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNDU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNTtcbiAgICAgIGNvbnN0IHNwZCA9IDQwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC42ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIHAudnggKj0gMC45NjtcbiAgICAgICAgcC52eSAqPSAwLjk2O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgLy8gRGVlcCBzbGF0ZSByYWRpYWwgYmFja2Ryb3BcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjMsIDQwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzUpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMTYyMzNkJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwYjExMjAnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgY2l2aWMgYmx1ZXByaW50IGdyaWRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjA1NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA0NDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh0aGlzLnRpbWUgKiA0KSAlIHN0ZXA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIER1YWwgYW1iaWVudCB0ZWxlbWV0cnkgd2F2ZXMgKFBhcmxpYW1lbnRhcnkgY3lhbiArIFByZXNpZGVudGlhbCBhbWJlcilcbiAgICB0aGlzLmRyYXdXYXZlKGN0eCwgdywgaCAqIDAuNzgsICcjMzhiZGY4JywgMC4xNCwgMTgsIDAuMDA4LCB0aGlzLnRpbWUgKiAwLjksIHRoaXMucGFybEVjb24gLyAxMDApO1xuICAgIHRoaXMuZHJhd1dhdmUoY3R4LCB3LCBoICogMC44NCwgJyNmYmJmMjQnLCAwLjEyLCAxNiwgMC4wMDcsIC10aGlzLnRpbWUgKiAwLjc1LCB0aGlzLnByZXNFY29uIC8gMTAwKTtcblxuICAgIC8vIEV2ZW50IHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhdmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGJhc2VZOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIGFtcDogbnVtYmVyLFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBwaGFzZTogbnVtYmVyLFxuICAgIGxldmVsOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3QgeU9mZnNldCA9ICgwLjUgLSBsZXZlbCkgKiA0MDtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDE4KSB7XG4gICAgICBjb25zdCB5ID0gYmFzZVkgKyB5T2Zmc2V0ICsgTWF0aC5zaW4oeCAqIGZyZXEgKyBwaGFzZSkgKiBhbXAgKyBNYXRoLmNvcyh4ICogZnJlcSAqIDAuNSAtIHBoYXNlKSAqIChhbXAgKiAwLjQ1KTtcbiAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuXG5pbnRlcmZhY2UgU2VhdFBvcyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyOyAvLyBQSSAobGVmdCkgZG93biB0byAwIChyaWdodClcbiAgcGFydHlJZDogUGFydHlJZDtcbiAgYWN0aXZlOiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEhlbWljeWNsZVJlbmRlckRhdGEge1xuICBtb2RlOiAncGFybGlhbWVudGFyeScgfCAncHJlc2lkZW50aWFsJztcbiAgc2VhdHM6IFJlY29yZDxQYXJ0eUlkLCBudW1iZXI+O1xuICBhY3RpdmVCeVBhcnR5OiBSZWNvcmQ8UGFydHlJZCwgbnVtYmVyPjsgLy8gaG93IG1hbnkgc2VhdHMgaW4gZWFjaCBwYXJ0eSBhcmUgaGlnaGxpZ2h0ZWQgKGNvYWxpdGlvbiBvciBBeWUpXG4gIGNlbnRlclZhbHVlOiBzdHJpbmc7XG4gIGNlbnRlclN1Yjogc3RyaW5nO1xuICBjZW50ZXJDb2xvcjogc3RyaW5nO1xuICBob3ZlcmVkUGFydHk6IFBhcnR5SWQgfCBudWxsO1xufVxuXG4vKipcbiAqIEhpZ2gtRFBJIHNlbWljaXJjdWxhciAxMDAtc2VhdCBsZWdpc2xhdGl2ZSBhcmMgcmVuZGVyZXIuXG4gKiA1IGNvbmNlbnRyaWMgcm93czogMTIgKyAxNiArIDIwICsgMjQgKyAyOCA9IDEwMCBzZWF0cyBleGFjdGx5LlxuICovXG5leHBvcnQgY2xhc3MgSGVtaWN5Y2xlUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSA0MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMjIwO1xuICBwcml2YXRlIHNlYXRzTGF5b3V0OiBTZWF0UG9zW10gPSBbXTtcbiAgcHJpdmF0ZSBwdWxzZSA9IDA7XG4gIHByaXZhdGUgbGFzdERhdGE6IEhlbWljeWNsZVJlbmRlckRhdGEgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWFkb25seSByb3dDb3VudHMgPSBbMTIsIDE2LCAyMCwgMjQsIDI4XTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxODAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoODQsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBoaXRUZXN0UGFydHkoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBQYXJ0eUlkIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICBsZXQgYmVzdDogUGFydHlJZCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDI2ICogMjY7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VhdHNMYXlvdXQpIHtcbiAgICAgIGNvbnN0IGR4ID0gcy54IC0geDtcbiAgICAgIGNvbnN0IGR5ID0gcy55IC0geTtcbiAgICAgIGNvbnN0IGQyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICBpZiAoZDIgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQyO1xuICAgICAgICBiZXN0ID0gcy5wYXJ0eUlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoZGF0YTogSGVtaWN5Y2xlUmVuZGVyRGF0YSwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVsc2UgKz0gZHQgKiAzLjI7XG4gICAgdGhpcy5sYXN0RGF0YSA9IGRhdGE7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggKiAwLjk7XG4gICAgY29uc3QgbWF4UmFkaXVzID0gTWF0aC5taW4odyAqIDAuNDQsIGggKiAwLjgpO1xuICAgIGNvbnN0IG1pblJhZGl1cyA9IG1heFJhZGl1cyAqIDAuNDQ7XG4gICAgY29uc3Qgc2VhdFJhZGl1cyA9IE1hdGgubWF4KDIuNiwgTWF0aC5taW4oNi4yLCBtYXhSYWRpdXMgKiAwLjAzNikpO1xuXG4gICAgLy8gR2VuZXJhdGUgMTAwIHNlYXQgY29vcmRpbmF0ZXMgYWNyb3NzIDUgY29uY2VudHJpYyBzZW1pY2lyY3VsYXIgcm93c1xuICAgIGNvbnN0IHJhd0Nvb3JkczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgYW5nbGU6IG51bWJlciB9PiA9IFtdO1xuICAgIGZvciAobGV0IHJJZHggPSAwOyBySWR4IDwgdGhpcy5yb3dDb3VudHMubGVuZ3RoOyBySWR4KyspIHtcbiAgICAgIGNvbnN0IGNvdW50ID0gdGhpcy5yb3dDb3VudHNbcklkeF07XG4gICAgICBjb25zdCByYWRpdXMgPSBtaW5SYWRpdXMgKyAoKG1heFJhZGl1cyAtIG1pblJhZGl1cykgKiBySWR4KSAvICh0aGlzLnJvd0NvdW50cy5sZW5ndGggLSAxKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICAvLyBBbmdsZSBmcm9tIFBJIChmYXIgbGVmdCkgdG8gMCAoZmFyIHJpZ2h0KVxuICAgICAgICBjb25zdCB0ID0gY291bnQgPT09IDEgPyAwLjUgOiBpIC8gKGNvdW50IC0gMSk7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5QSSAqICgxIC0gdCk7XG4gICAgICAgIHJhd0Nvb3Jkcy5wdXNoKHtcbiAgICAgICAgICB4OiBjeCArIE1hdGguY29zKGFuZ2xlKSAqIHJhZGl1cyxcbiAgICAgICAgICB5OiBjeSAtIE1hdGguc2luKGFuZ2xlKSAqIHJhZGl1cyxcbiAgICAgICAgICBhbmdsZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU29ydCBzdHJpY3RseSBsZWZ0LXRvLXJpZ2h0IGJ5IGFuZ2xlIHNvIHBhcnRpZXMgZm9ybSBjcmlzcCBpZGVvbG9naWNhbCB3ZWRnZXNcbiAgICByYXdDb29yZHMuc29ydCgoYSwgYikgPT4gYi5hbmdsZSAtIGEuYW5nbGUpO1xuXG4gICAgLy8gQXNzaWduIHBhcnR5ICYgYWN0aXZlIHN0YXR1cyB0byBlYWNoIG9mIHRoZSAxMDAgc2VhdHNcbiAgICBjb25zdCBzZWF0TGlzdDogU2VhdFBvc1tdID0gW107XG4gICAgbGV0IGN1cnNvciA9IDA7XG4gICAgZm9yIChjb25zdCBpZCBvZiBQQVJUWV9PUkRFUikge1xuICAgICAgY29uc3QgdG90YWwgPSBkYXRhLnNlYXRzW2lkXTtcbiAgICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gZGF0YS5hY3RpdmVCeVBhcnR5W2lkXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdG90YWwgJiYgY3Vyc29yIDwgcmF3Q29vcmRzLmxlbmd0aDsgaSsrLCBjdXJzb3IrKykge1xuICAgICAgICBjb25zdCBwdCA9IHJhd0Nvb3Jkc1tjdXJzb3JdO1xuICAgICAgICBzZWF0TGlzdC5wdXNoKHtcbiAgICAgICAgICB4OiBwdC54LFxuICAgICAgICAgIHk6IHB0LnksXG4gICAgICAgICAgYW5nbGU6IHB0LmFuZ2xlLFxuICAgICAgICAgIHBhcnR5SWQ6IGlkLFxuICAgICAgICAgIGFjdGl2ZTogaSA8IGFjdGl2ZUNvdW50LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zZWF0c0xheW91dCA9IHNlYXRMaXN0O1xuXG4gICAgLy8gU3VidGxlIG91dGVyIGd1aWRlIGFyY1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgbWF4UmFkaXVzICsgc2VhdFJhZGl1cyArIDQsIE1hdGguUEksIDApO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDUxLVNlYXQgTWFqb3JpdHkgcmFkaWFsIHRocmVzaG9sZCBtYXJrZXIgKHRvcCBjZW50ZXIsIGFuZ2xlIFBJLzIpXG4gICAgdGhpcy5kcmF3VGhyZXNob2xkTGluZShjdHgsIGN4LCBjeSwgbWluUmFkaXVzIC0gOCwgbWF4UmFkaXVzICsgc2VhdFJhZGl1cyArIDEwLCBNYXRoLlBJICogMC40OSwgJzUxIE1BSicsICcjMzhiZGY4Jyk7XG5cbiAgICAvLyBQcmVzaWRlbnRpYWwgY2hhbWJlciBhbHNvIHNob3dzIHRoZSA2Ny1zZWF0ICgyLzMpIFZldG8gT3ZlcnJpZGUgcmFkaWFsIGxpbmUhXG4gICAgaWYgKGRhdGEubW9kZSA9PT0gJ3ByZXNpZGVudGlhbCcpIHtcbiAgICAgIGNvbnN0IG92ZXJyaWRlQW5nbGUgPSBNYXRoLlBJICogKDEgLSAwLjY3KTtcbiAgICAgIHRoaXMuZHJhd1RocmVzaG9sZExpbmUoY3R4LCBjeCwgY3ksIG1pblJhZGl1cyAtIDgsIG1heFJhZGl1cyArIHNlYXRSYWRpdXMgKyAxMCwgb3ZlcnJpZGVBbmdsZSwgJzY3IDIvMycsICcjZmJiZjI0Jyk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBEcmF3IGFsbCAxMDAgc2VhdHNcbiAgICBjb25zdCBnbG93UHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnB1bHNlKTtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc2VhdExpc3QpIHtcbiAgICAgIGNvbnN0IHBhcnR5ID0gZ2V0UGFydHkocy5wYXJ0eUlkKTtcbiAgICAgIGNvbnN0IGlzSG92ZXIgPSBkYXRhLmhvdmVyZWRQYXJ0eSA9PT0gcy5wYXJ0eUlkO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgaWYgKHMuYWN0aXZlKSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHBhcnR5LmNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IGlzSG92ZXIgPyAxMiA6IDYgKyBnbG93UHVsc2UgKiA0O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gcGFydHkuY29sb3I7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gcGFydHkuY29sb3I7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGlzSG92ZXIgPyAwLjU1IDogMC4yNDtcbiAgICAgIH1cblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLngsIHMueSwgaXNIb3ZlciA/IHNlYXRSYWRpdXMgKiAxLjE4IDogc2VhdFJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgaWYgKHMuYWN0aXZlKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuNyknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMC45O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciBDaGFtYmVyIFJlYWRvdXRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2FscGhhYmV0aWMnO1xuICAgIGNvbnN0IHZhbFNpemUgPSBNYXRoLm1heCgxMiwgTWF0aC5taW4oMjUsIG1heFJhZGl1cyAqIDAuMTcpKTtcbiAgICBjb25zdCBzdWJTaXplID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oMTEsIG1heFJhZGl1cyAqIDAuMDgyKSk7XG5cbiAgICBjdHguZm9udCA9IGA3MDAgJHt2YWxTaXplfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGRhdGEuY2VudGVyQ29sb3I7XG4gICAgY3R4LmZpbGxUZXh0KGRhdGEuY2VudGVyVmFsdWUsIGN4LCBjeSAtIHN1YlNpemUgLSA0KTtcblxuICAgIGN0eC5mb250ID0gYDcwMCAke3N1YlNpemV9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5maWxsVGV4dChkYXRhLmNlbnRlclN1YiwgY3gsIGN5IC0gMSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RocmVzaG9sZExpbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHIwOiBudW1iZXIsXG4gICAgcjE6IG51bWJlcixcbiAgICBhbmdsZTogbnVtYmVyLFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgY29sb3I6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjb25zdCB4MCA9IGN4ICsgTWF0aC5jb3MoYW5nbGUpICogcjA7XG4gICAgY29uc3QgeTAgPSBjeSAtIE1hdGguc2luKGFuZ2xlKSAqIHIwO1xuICAgIGNvbnN0IHgxID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiByMTtcbiAgICBjb25zdCB5MSA9IGN5IC0gTWF0aC5zaW4oYW5nbGUpICogcjE7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNTU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCAzXSk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuOTtcbiAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gYW5nbGUgPiBNYXRoLlBJICogMC40ID8gJ2NlbnRlcicgOiAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4MSArIChhbmdsZSA+IE1hdGguUEkgKiAwLjQgPyAwIDogNCksIE1hdGgubWF4KDEyLCB5MSAtIDMpKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHVibGljIGdldExhc3REYXRhKCk6IEhlbWljeWNsZVJlbmRlckRhdGEgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5sYXN0RGF0YTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENSSVNJU19CSUxMUywgSU5JVElBTF9DT0FMSVRJT04sIElOSVRJQUxfU0VBVFMsIFBBUlRJRVMsIFBBUlRZX09SREVSLCBnZXRQYXJ0eSB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBDcmlzaXNCaWxsLCBHYW1lU3RhdGUsIFBhcnR5SWQgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdGF0ZSgpOiBHYW1lU3RhdGUge1xuICBjb25zdCBzdGF0ZTogR2FtZVN0YXRlID0ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICBxdWFydGVyOiAxLFxuICAgIG1heFF1YXJ0ZXJzOiBDUklTSVNfQklMTFMubGVuZ3RoLFxuICAgIHNjb3JlOiAwLFxuICAgIGxpdmVzOiAzLFxuICAgIHBhcmw6IHtcbiAgICAgIHNlYXRzOiB7IC4uLklOSVRJQUxfU0VBVFMgfSxcbiAgICAgIGNvYWxpdGlvbjogeyAuLi5JTklUSUFMX0NPQUxJVElPTiB9LFxuICAgICAgY29uZmlkZW5jZTogNzYsXG4gICAgICBlY29ub215OiA0MixcbiAgICAgIGJpbGxzUGFzc2VkOiAwLFxuICAgICAgZGVhZGxvY2tUdXJuczogMCxcbiAgICAgIGNvbGxhcHNlczogMCxcbiAgICAgIHJlc29sdmVkVGhpc1F1YXJ0ZXI6IGZhbHNlLFxuICAgICAgbGFzdE91dGNvbWU6IG51bGwsXG4gICAgfSxcbiAgICBwcmVzOiB7XG4gICAgICBzZWF0czogeyAuLi5JTklUSUFMX1NFQVRTIH0sXG4gICAgICBwcmVzaWRlbnRQYXJ0eTogJ0ZNJywgLy8gRnJlZSBNYXJrZXQgKCsxKSBFeGVjdXRpdmUgZmFjaW5nIGEgZnJhZ21lbnRlZCBsZWdpc2xhdHVyZVxuICAgICAgdGVybVJlbWFpbmluZzogMTYsXG4gICAgICBwb2xhcml6YXRpb246IDIwLFxuICAgICAgZWNvbm9teTogNDIsXG4gICAgICBiaWxsc1Bhc3NlZDogMCxcbiAgICAgIGRlYWRsb2NrVHVybnM6IDAsXG4gICAgICB2ZXRvZXM6IDAsXG4gICAgICB2ZXRvZXNPdmVycmlkZGVuOiAwLFxuICAgICAgZXhlY09yZGVyczogMCxcbiAgICAgIHJlc29sdmVkVGhpc1F1YXJ0ZXI6IGZhbHNlLFxuICAgICAgbGFzdE91dGNvbWU6IG51bGwsXG4gICAgfSxcbiAgICBoaXN0b3J5OiBbeyBxdWFydGVyOiAwLCBwYXJsRWNvbjogNDIsIHByZXNFY29uOiA0MiB9XSxcbiAgICBwbGF5ZXI6IHtcbiAgICAgIHBhcmxFY29ub215OiA0MixcbiAgICAgIHByZXNFY29ub215OiA0MixcbiAgICAgIHBhcmxDb2FsaXRpb25TZWF0czogNDIsXG4gICAgICBwcmVzQXllU2VhdHM6IDAsXG4gICAgfSxcbiAgfTtcbiAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gIHJldHVybiBzdGF0ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEN1cnJlbnRCaWxsKHN0YXRlOiBHYW1lU3RhdGUpOiBDcmlzaXNCaWxsIHtcbiAgY29uc3QgaWR4ID0gY2xhbXAoc3RhdGUucXVhcnRlciAtIDEsIDAsIENSSVNJU19CSUxMUy5sZW5ndGggLSAxKTtcbiAgcmV0dXJuIENSSVNJU19CSUxMU1tpZHhdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UGFybENvYWxpdGlvblNlYXRzKHN0YXRlOiBHYW1lU3RhdGUpOiBudW1iZXIge1xuICBsZXQgdG90YWwgPSAwO1xuICBmb3IgKGNvbnN0IGlkIG9mIFBBUlRZX09SREVSKSB7XG4gICAgaWYgKHN0YXRlLnBhcmwuY29hbGl0aW9uW2lkXSkgdG90YWwgKz0gc3RhdGUucGFybC5zZWF0c1tpZF07XG4gIH1cbiAgcmV0dXJuIHRvdGFsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UGFybElkZW9sb2dpY2FsU3ByZWFkKHN0YXRlOiBHYW1lU3RhdGUpOiBudW1iZXIge1xuICBjb25zdCBhY3RpdmUgPSBQQVJUWV9PUkRFUi5maWx0ZXIoKGlkKSA9PiBzdGF0ZS5wYXJsLmNvYWxpdGlvbltpZF0pLm1hcCgoaWQpID0+IGdldFBhcnR5KGlkKS5pZGVvbG9neSk7XG4gIGlmIChhY3RpdmUubGVuZ3RoIDw9IDEpIHJldHVybiAwO1xuICByZXR1cm4gTWF0aC5tYXgoLi4uYWN0aXZlKSAtIE1hdGgubWluKC4uLmFjdGl2ZSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQYXJsV2hpcENvc3Qoc3RhdGU6IEdhbWVTdGF0ZSk6IG51bWJlciB7XG4gIGNvbnN0IGJpbGwgPSBnZXRDdXJyZW50QmlsbChzdGF0ZSk7XG4gIGNvbnN0IHNwcmVhZCA9IGdldFBhcmxJZGVvbG9naWNhbFNwcmVhZChzdGF0ZSk7XG4gIGNvbnN0IGFjdGl2ZSA9IFBBUlRZX09SREVSLmZpbHRlcigoaWQpID0+IHN0YXRlLnBhcmwuY29hbGl0aW9uW2lkXSk7XG4gIGlmIChhY3RpdmUubGVuZ3RoID09PSAwKSByZXR1cm4gMDtcblxuICBsZXQgYXZnRGlzYWdyZWVtZW50ID0gMDtcbiAgZm9yIChjb25zdCBpZCBvZiBhY3RpdmUpIHtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMoZ2V0UGFydHkoaWQpLmlkZW9sb2d5IC0gYmlsbC5pZGVvbG9neSk7XG4gICAgYXZnRGlzYWdyZWVtZW50ICs9IGRpc3Q7XG4gIH1cbiAgYXZnRGlzYWdyZWVtZW50IC89IGFjdGl2ZS5sZW5ndGg7XG5cbiAgLy8gQmFzZSBmcmljdGlvbiArIGlkZW9sb2dpY2FsIHNwYW4gKyBiaWxsIGRpc2FncmVlbWVudFxuICByZXR1cm4gTWF0aC5yb3VuZCg1ICsgc3ByZWFkICogNC41ICsgYXZnRGlzYWdyZWVtZW50ICogNSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQcmVzUGFydHlBeWVTZWF0cyhzdGF0ZTogR2FtZVN0YXRlLCBhbWVuZGVkID0gZmFsc2UpOiBSZWNvcmQ8UGFydHlJZCwgbnVtYmVyPiB7XG4gIGNvbnN0IGJpbGwgPSBnZXRDdXJyZW50QmlsbChzdGF0ZSk7XG4gIGNvbnN0IHJlcyA9IHt9IGFzIFJlY29yZDxQYXJ0eUlkLCBudW1iZXI+O1xuICBjb25zdCBwb2xhckRyYWcgPSAoc3RhdGUucHJlcy5wb2xhcml6YXRpb24gLSAyMCkgKiAwLjAwMzsgLy8gaGlnaGVyIHBvbGFyaXphdGlvbiBzaHJpbmtzIGNyb3NzLWFpc2xlIEF5ZVxuXG4gIGZvciAoY29uc3QgaWQgb2YgUEFSVFlfT1JERVIpIHtcbiAgICBjb25zdCBzZWF0cyA9IHN0YXRlLnByZXMuc2VhdHNbaWRdO1xuICAgIGxldCByYXRpbyA9IGJpbGwuc3VwcG9ydEJ5UGFydHlbaWRdO1xuICAgIGlmIChhbWVuZGVkKSB7XG4gICAgICAvLyBCaXBhcnRpc2FuIGFtZW5kbWVudCBwdWxscyBtb2RlcmF0ZXMgJiBwcmVzaWRlbnQncyB3aW5nIHRvd2FyZCBBeWVcbiAgICAgIGNvbnN0IHBhcnR5SWRlbyA9IGdldFBhcnR5KGlkKS5pZGVvbG9neTtcbiAgICAgIGlmIChpZCA9PT0gc3RhdGUucHJlcy5wcmVzaWRlbnRQYXJ0eSkge1xuICAgICAgICByYXRpbyA9IE1hdGgubWluKDEsIHJhdGlvICsgMC40NSk7XG4gICAgICB9IGVsc2UgaWYgKE1hdGguYWJzKHBhcnR5SWRlbykgPD0gMSkge1xuICAgICAgICByYXRpbyA9IE1hdGgubWluKDEsIHJhdGlvICsgMC4yKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUG9sYXJpemF0aW9uIGVyb2RlcyBzdXBwb3J0IGFtb25nIHBhcnRpZXMgZnVydGhlciBmcm9tIHRoZSBiaWxsXG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMoZ2V0UGFydHkoaWQpLmlkZW9sb2d5IC0gYmlsbC5pZGVvbG9neSk7XG4gICAgICBpZiAoZGlzdCA+PSAxKSB7XG4gICAgICAgIHJhdGlvID0gTWF0aC5tYXgoMC4wNSwgcmF0aW8gLSBwb2xhckRyYWcgKiBkaXN0KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmVzW2lkXSA9IE1hdGgucm91bmQoc2VhdHMgKiBjbGFtcChyYXRpbywgMCwgMSkpO1xuICB9XG4gIHJldHVybiByZXM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQcmVzVG90YWxBeWVzKHN0YXRlOiBHYW1lU3RhdGUsIGFtZW5kZWQgPSBmYWxzZSk6IG51bWJlciB7XG4gIGNvbnN0IGJ5UGFydHkgPSBnZXRQcmVzUGFydHlBeWVTZWF0cyhzdGF0ZSwgYW1lbmRlZCk7XG4gIHJldHVybiBQQVJUWV9PUkRFUi5yZWR1Y2UoKGFjYywgaWQpID0+IGFjYyArIGJ5UGFydHlbaWRdLCAwKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHdpbGxQcmVzU2lnbihzdGF0ZTogR2FtZVN0YXRlLCBhbWVuZGVkID0gZmFsc2UpOiBib29sZWFuIHtcbiAgY29uc3QgYmlsbCA9IGdldEN1cnJlbnRCaWxsKHN0YXRlKTtcbiAgaWYgKGJpbGwucHJlc1N1cHBvcnRzKSByZXR1cm4gdHJ1ZTtcbiAgaWYgKGFtZW5kZWQpIHJldHVybiB0cnVlOyAvLyBBbWVuZGluZyBzYXRpc2ZpZXMgdGhlIFByZXNpZGVudCdzIHZldG8gb2JqZWN0aW9uXG4gIHJldHVybiBmYWxzZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvZ2dsZUNvYWxpdGlvblBhcnR5KHN0YXRlOiBHYW1lU3RhdGUsIGlkOiBQYXJ0eUlkKTogYm9vbGVhbiB7XG4gIGlmIChzdGF0ZS5wYXJsLnJlc29sdmVkVGhpc1F1YXJ0ZXIgfHwgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgc3RhdGUucGFybC5jb2FsaXRpb25baWRdID0gIXN0YXRlLnBhcmwuY29hbGl0aW9uW2lkXTtcbiAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gIHJldHVybiB0cnVlO1xufVxuXG4vKipcbiAqIFJlYWxpZ25zIHBhcmxpYW1lbnRhcnkgc2VhdHMgd2l0aCBwb2xhcml6ZWQgdm90ZXIgc2hpZnRzIGR1cmluZyBhIFNuYXAgRWxlY3Rpb24uXG4gKiBEZXRlcm1pbmlzdGljIGdpdmVuIGN1cnJlbnQgZWNvbm9teSAmIGNvbGxhcHNlIGNvdW50IHNvIHBsYXl0ZXN0cyBzdGF5IHJlcHJvZHVjaWJsZS5cbiAqL1xuZnVuY3Rpb24gcnVuU25hcEVsZWN0aW9uUmVhbGlnbm1lbnQoc3RhdGU6IEdhbWVTdGF0ZSk6IHZvaWQge1xuICBjb25zdCBjcmlzaXNTdHJlc3MgPSBjbGFtcChNYXRoLnJvdW5kKCg2NSAtIHN0YXRlLnBhcmwuZWNvbm9teSkgLyA2KSwgMiwgOSk7XG4gIGNvbnN0IHN3aW5nID0gc3RhdGUucGFybC5jb2xsYXBzZXMgJSAyID09PSAwID8gMSA6IC0xO1xuXG4gIC8vIENlbnRyaXN0IENpdmljIFJlbmV3YWwgbG9zZXMgdm90ZXJzIHRvIG91dGVyIHdpbmdzIGR1cmluZyBjcmlzaXMgcG9sYXJpemF0aW9uXG4gIGNvbnN0IG5leHQ6IFJlY29yZDxQYXJ0eUlkLCBudW1iZXI+ID0ge1xuICAgIExVOiBjbGFtcChzdGF0ZS5wYXJsLnNlYXRzLkxVICsgKHN3aW5nID4gMCA/IGNyaXNpc1N0cmVzcyA6IE1hdGgucm91bmQoY3Jpc2lzU3RyZXNzICogMC40KSksIDEwLCAzOCksXG4gICAgR0g6IGNsYW1wKHN0YXRlLnBhcmwuc2VhdHMuR0ggKyAoc3dpbmcgPiAwID8gMSA6IC0yKSwgOCwgMjgpLFxuICAgIENSOiBjbGFtcChzdGF0ZS5wYXJsLnNlYXRzLkNSIC0gTWF0aC5yb3VuZChjcmlzaXNTdHJlc3MgKiAxLjEpLCAxMCwgMzIpLFxuICAgIEZNOiBjbGFtcChzdGF0ZS5wYXJsLnNlYXRzLkZNICsgKHN3aW5nIDwgMCA/IDIgOiAtMSksIDEwLCAzMiksXG4gICAgTkY6IGNsYW1wKHN0YXRlLnBhcmwuc2VhdHMuTkYgKyAoc3dpbmcgPCAwID8gY3Jpc2lzU3RyZXNzIDogTWF0aC5yb3VuZChjcmlzaXNTdHJlc3MgKiAwLjUpKSwgMTAsIDM2KSxcbiAgfTtcblxuICAvLyBOb3JtYWxpemUgc3RyaWN0bHkgdG8gMTAwIHNlYXRzXG4gIGxldCBzdW0gPSBQQVJUWV9PUkRFUi5yZWR1Y2UoKGEsIGlkKSA9PiBhICsgbmV4dFtpZF0sIDApO1xuICB3aGlsZSAoc3VtICE9PSAxMDApIHtcbiAgICBjb25zdCBkaWZmID0gMTAwIC0gc3VtO1xuICAgIGNvbnN0IHRhcmdldDogUGFydHlJZCA9IGRpZmYgPiAwID8gKHN3aW5nID4gMCA/ICdMVScgOiAnTkYnKSA6ICdDUic7XG4gICAgbmV4dFt0YXJnZXRdICs9IGRpZmYgPiAwID8gMSA6IC0xO1xuICAgIHN1bSArPSBkaWZmID4gMCA/IDEgOiAtMTtcbiAgfVxuXG4gIHN0YXRlLnBhcmwuc2VhdHMgPSBuZXh0O1xuICBzdGF0ZS5wYXJsLmNvbmZpZGVuY2UgPSA3NTtcblxuICAvLyBBdXRvLXNlbGVjdCBsYXJnZXN0IDIgYWRqYWNlbnQgcGFydGllcyBhcyBzdGFydGluZyBjYXJldGFrZXIgcHJvcG9zYWwgKG1heSBzdGlsbCBuZWVkIGEgM3JkKVxuICBjb25zdCBzb3J0ZWQgPSBbLi4uUEFSVFlfT1JERVJdLnNvcnQoKGEsIGIpID0+IG5leHRbYl0gLSBuZXh0W2FdKTtcbiAgY29uc3QgdG9wID0gc29ydGVkWzBdO1xuICBmb3IgKGNvbnN0IGlkIG9mIFBBUlRZX09SREVSKSB7XG4gICAgc3RhdGUucGFybC5jb2FsaXRpb25baWRdID0gaWQgPT09IHRvcCB8fCBpZCA9PT0gJ0NSJztcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZVBhcmxBY3Rpb24oXG4gIHN0YXRlOiBHYW1lU3RhdGUsXG4gIGFjdGlvbjogJ3doaXAnIHwgJ2NvbXByb21pc2UnIHwgJ3NuYXAnXG4pOiAnZ2F2ZWwnIHwgJ2VsZWN0aW9uJyB8ICd3YXJuaW5nJyB7XG4gIGlmIChzdGF0ZS5wYXJsLnJlc29sdmVkVGhpc1F1YXJ0ZXIgfHwgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiAnd2FybmluZyc7XG4gIGNvbnN0IGJpbGwgPSBnZXRDdXJyZW50QmlsbChzdGF0ZSk7XG4gIGNvbnN0IHNlYXRzID0gZ2V0UGFybENvYWxpdGlvblNlYXRzKHN0YXRlKTtcblxuICBpZiAoYWN0aW9uID09PSAnc25hcCcgfHwgc2VhdHMgPCA1MSkge1xuICAgIC8vIFZvbHVudGFyeSBvciBmb3JjZWQgTm8tQ29uZmlkZW5jZSBDb2xsYXBzZSAtPiBTbmFwIEVsZWN0aW9uXG4gICAgc3RhdGUucGFybC5jb2xsYXBzZXMgKz0gMTtcbiAgICBzdGF0ZS5wYXJsLmRlYWRsb2NrVHVybnMgKz0gMTtcbiAgICBjb25zdCBkZWx0YSA9IC1iaWxsLmRlYWRsb2NrUGVuYWx0eTtcbiAgICBzdGF0ZS5wYXJsLmVjb25vbXkgPSBjbGFtcChzdGF0ZS5wYXJsLmVjb25vbXkgKyBkZWx0YSwgMCwgMTAwKTtcbiAgICBydW5TbmFwRWxlY3Rpb25SZWFsaWdubWVudChzdGF0ZSk7XG4gICAgc3RhdGUucGFybC5yZXNvbHZlZFRoaXNRdWFydGVyID0gdHJ1ZTtcbiAgICBzdGF0ZS5wYXJsLmxhc3RPdXRjb21lID0ge1xuICAgICAgc3RhbXA6ICdTTkFQIEVMRUNUSU9OJyxcbiAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC1zbmFwJyxcbiAgICAgIGVjb25EZWx0YTogZGVsdGEsXG4gICAgICBub3RlOlxuICAgICAgICBzZWF0cyA8IDUxXG4gICAgICAgICAgPyBgTWlub3JpdHkgY2FiaW5ldCAoJHtzZWF0c30gc2VhdHMpIGxvc3QgYSBOby1Db25maWRlbmNlIFZvdGUhIFBhcmxpYW1lbnQgZGlzc29sdmVkICYgc2VhdHMgcG9sYXJpemVkICgke2RlbHRhfSUgRWNvbikuYFxuICAgICAgICAgIDogYFBhcmxpYW1lbnQgZGlzc29sdmVkIGZvciBhIFNuYXAgRWxlY3Rpb24uIFBvbGFyaXplZCB2b3RlcnMgcmVhbGlnbmVkIHNlYXRzOyBiaWxsIGRlbGF5ZWQgKCR7ZGVsdGF9JSBFY29uKS5gLFxuICAgIH07XG4gICAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gICAgcmV0dXJuICdlbGVjdGlvbic7XG4gIH1cblxuICBpZiAoYWN0aW9uID09PSAnd2hpcCcpIHtcbiAgICBjb25zdCBjb3N0ID0gZ2V0UGFybFdoaXBDb3N0KHN0YXRlKTtcbiAgICBzdGF0ZS5wYXJsLmNvbmZpZGVuY2UgPSBjbGFtcChzdGF0ZS5wYXJsLmNvbmZpZGVuY2UgLSBjb3N0LCAwLCAxMDApO1xuICAgIGNvbnN0IGRlbHRhID0gYmlsbC5lY29uQm9vc3Q7XG4gICAgc3RhdGUucGFybC5lY29ub215ID0gY2xhbXAoc3RhdGUucGFybC5lY29ub215ICsgZGVsdGEsIDAsIDEwMCk7XG4gICAgc3RhdGUucGFybC5iaWxsc1Bhc3NlZCArPSAxO1xuICAgIHN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlciA9IHRydWU7XG5cbiAgICBpZiAoc3RhdGUucGFybC5jb25maWRlbmNlIDw9IDApIHtcbiAgICAgIC8vIEJpbGwgcGFzc2VkLCB0aGVuIGNvYWxpdGlvbiBzaGF0dGVyZWQgaW1tZWRpYXRlbHkhXG4gICAgICBzdGF0ZS5wYXJsLmNvbGxhcHNlcyArPSAxO1xuICAgICAgcnVuU25hcEVsZWN0aW9uUmVhbGlnbm1lbnQoc3RhdGUpO1xuICAgICAgc3RhdGUucGFybC5sYXN0T3V0Y29tZSA9IHtcbiAgICAgICAgc3RhbXA6ICdQQVNTRUQgXHUwMEI3IENPTExBUFNFIScsXG4gICAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC1zbmFwJyxcbiAgICAgICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICAgICAgbm90ZTogYEJpbGwgcGFzc2VkICgrJHtkZWx0YX0lIEVjb24pLCBidXQgd2hpcCBmcmljdGlvbiBoaXQgMCUgQ29uZmlkZW5jZSBcdTIwMTQgdHJpZ2dlcmluZyBhIFNuYXAgRWxlY3Rpb24hYCxcbiAgICAgIH07XG4gICAgICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgICAgIHJldHVybiAnZWxlY3Rpb24nO1xuICAgIH1cblxuICAgIHN0YXRlLnBhcmwubGFzdE91dGNvbWUgPSB7XG4gICAgICBzdGFtcDogJ1BBU1NFRCBGQVNUJyxcbiAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC1wYXNzJyxcbiAgICAgIGVjb25EZWx0YTogZGVsdGEsXG4gICAgICBub3RlOiBgJHtzZWF0c30tc2VhdCBjb2FsaXRpb24gd2hpcHBlZCB0aGUgYmlsbCBpbnRvIGxhdyBpbW1lZGlhdGVseSAoKyR7ZGVsdGF9JSBFY29uLCAtJHtjb3N0fSBDb25maWRlbmNlKS5gLFxuICAgIH07XG4gICAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gICAgcmV0dXJuIHN0YXRlLnBhcmwuY29uZmlkZW5jZSA8PSAyNSA/ICd3YXJuaW5nJyA6ICdnYXZlbCc7XG4gIH1cblxuICAvLyBhY3Rpb24gPT09ICdjb21wcm9taXNlJ1xuICBjb25zdCBkZWx0YSA9IE1hdGgucm91bmQoYmlsbC5lY29uQm9vc3QgKiAwLjY1KTtcbiAgc3RhdGUucGFybC5lY29ub215ID0gY2xhbXAoc3RhdGUucGFybC5lY29ub215ICsgZGVsdGEsIDAsIDEwMCk7XG4gIHN0YXRlLnBhcmwuY29uZmlkZW5jZSA9IGNsYW1wKHN0YXRlLnBhcmwuY29uZmlkZW5jZSArIDEwLCAwLCAxMDApO1xuICBzdGF0ZS5wYXJsLmJpbGxzUGFzc2VkICs9IDE7XG4gIHN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlciA9IHRydWU7XG4gIHN0YXRlLnBhcmwubGFzdE91dGNvbWUgPSB7XG4gICAgc3RhbXA6ICdDT01QUk9NSVNFJyxcbiAgICBzdGFtcENsYXNzOiAnc3RhbXAtY29tcCcsXG4gICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICBub3RlOiBgQ29hbGl0aW9uIHNvZnRlbmVkIGJpbGwgdG8gcHJvdGVjdCBjYWJpbmV0IHVuaXR5ICgrJHtkZWx0YX0lIEVjb24sICsxMCBDb25maWRlbmNlKS5gLFxuICB9O1xuICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgcmV0dXJuICdnYXZlbCc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZXNvbHZlUHJlc0FjdGlvbihcbiAgc3RhdGU6IEdhbWVTdGF0ZSxcbiAgYWN0aW9uOiAndm90ZScgfCAnYW1lbmQnIHwgJ2VvJ1xuKTogJ2dhdmVsJyB8ICd2ZXRvJyB8ICdvdmVycmlkZScgfCAnd2FybmluZycge1xuICBpZiAoc3RhdGUucHJlcy5yZXNvbHZlZFRoaXNRdWFydGVyIHx8IHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gJ3dhcm5pbmcnO1xuICBjb25zdCBiaWxsID0gZ2V0Q3VycmVudEJpbGwoc3RhdGUpO1xuXG4gIGlmIChhY3Rpb24gPT09ICd2b3RlJykge1xuICAgIGNvbnN0IGF5ZXMgPSBnZXRQcmVzVG90YWxBeWVzKHN0YXRlLCBmYWxzZSk7XG4gICAgY29uc3Qgc2lnbnMgPSB3aWxsUHJlc1NpZ24oc3RhdGUsIGZhbHNlKTtcblxuICAgIGlmIChheWVzIDwgNTEpIHtcbiAgICAgIGNvbnN0IGRlbHRhID0gLWJpbGwuZGVhZGxvY2tQZW5hbHR5O1xuICAgICAgc3RhdGUucHJlcy5lY29ub215ID0gY2xhbXAoc3RhdGUucHJlcy5lY29ub215ICsgZGVsdGEsIDAsIDEwMCk7XG4gICAgICBzdGF0ZS5wcmVzLmRlYWRsb2NrVHVybnMgKz0gMTtcbiAgICAgIHN0YXRlLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlciA9IHRydWU7XG4gICAgICBzdGF0ZS5wcmVzLmxhc3RPdXRjb21lID0ge1xuICAgICAgICBzdGFtcDogJ0dSSURMT0NLJyxcbiAgICAgICAgc3RhbXBDbGFzczogJ3N0YW1wLXZldG8nLFxuICAgICAgICBlY29uRGVsdGE6IGRlbHRhLFxuICAgICAgICBub3RlOiBgQmlsbCBzdGFsbGVkIGluIGxlZ2lzbGF0dXJlICgke2F5ZXN9LzUxIEF5ZSkuIEZpeGVkLXRlcm0gUHJlc2lkZW50IHJlbWFpbnMgaW4gb2ZmaWNlICgke2RlbHRhfSUgRWNvbikuYCxcbiAgICAgIH07XG4gICAgICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgICAgIHJldHVybiAndmV0byc7XG4gICAgfVxuXG4gICAgaWYgKHNpZ25zKSB7XG4gICAgICBjb25zdCBkZWx0YSA9IGJpbGwuZWNvbkJvb3N0O1xuICAgICAgc3RhdGUucHJlcy5lY29ub215ID0gY2xhbXAoc3RhdGUucHJlcy5lY29ub215ICsgZGVsdGEsIDAsIDEwMCk7XG4gICAgICBzdGF0ZS5wcmVzLmJpbGxzUGFzc2VkICs9IDE7XG4gICAgICBzdGF0ZS5wcmVzLnJlc29sdmVkVGhpc1F1YXJ0ZXIgPSB0cnVlO1xuICAgICAgc3RhdGUucHJlcy5sYXN0T3V0Y29tZSA9IHtcbiAgICAgICAgc3RhbXA6ICdTSUdORUQgSU5UTyBMQVcnLFxuICAgICAgICBzdGFtcENsYXNzOiAnc3RhbXAtcGFzcycsXG4gICAgICAgIGVjb25EZWx0YTogZGVsdGEsXG4gICAgICAgIG5vdGU6IGBMZWdpc2xhdHVyZSBwYXNzZWQgKCR7YXllc30gQXllKSBhbmQgUHJlc2lkZW50IHNpZ25lZCB0aGUgZnVsbCBiaWxsICgrJHtkZWx0YX0lIEVjb24pLmAsXG4gICAgICB9O1xuICAgICAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gICAgICByZXR1cm4gJ2dhdmVsJztcbiAgICB9XG5cbiAgICAvLyBQcmVzaWRlbnQgVkVUT0VTISBDaGVjayAyLzMgU3VwZXJtYWpvcml0eSBPdmVycmlkZSAoNjcrIHNlYXRzKVxuICAgIHN0YXRlLnByZXMudmV0b2VzICs9IDE7XG4gICAgaWYgKGF5ZXMgPj0gNjcpIHtcbiAgICAgIGNvbnN0IGRlbHRhID0gYmlsbC5lY29uQm9vc3Q7XG4gICAgICBzdGF0ZS5wcmVzLmVjb25vbXkgPSBjbGFtcChzdGF0ZS5wcmVzLmVjb25vbXkgKyBkZWx0YSwgMCwgMTAwKTtcbiAgICAgIHN0YXRlLnByZXMuYmlsbHNQYXNzZWQgKz0gMTtcbiAgICAgIHN0YXRlLnByZXMudmV0b2VzT3ZlcnJpZGRlbiArPSAxO1xuICAgICAgc3RhdGUucHJlcy5yZXNvbHZlZFRoaXNRdWFydGVyID0gdHJ1ZTtcbiAgICAgIHN0YXRlLnByZXMubGFzdE91dGNvbWUgPSB7XG4gICAgICAgIHN0YW1wOiAnVkVUTyBPVkVSUklEREVOIScsXG4gICAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC1wYXNzJyxcbiAgICAgICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICAgICAgbm90ZTogYFByZXNpZGVudCB2ZXRvZWQsIGJ1dCBhIDIvMyBzdXBlcm1ham9yaXR5ICgke2F5ZXN9LzY3IEF5ZSkgb3ZlcnJvZGUgdGhlIHZldG8gKCske2RlbHRhfSUgRWNvbikhYCxcbiAgICAgIH07XG4gICAgICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgICAgIHJldHVybiAnb3ZlcnJpZGUnO1xuICAgIH1cblxuICAgIGNvbnN0IGRlbHRhID0gLWJpbGwuZGVhZGxvY2tQZW5hbHR5O1xuICAgIHN0YXRlLnByZXMuZWNvbm9teSA9IGNsYW1wKHN0YXRlLnByZXMuZWNvbm9teSArIGRlbHRhLCAwLCAxMDApO1xuICAgIHN0YXRlLnByZXMuZGVhZGxvY2tUdXJucyArPSAxO1xuICAgIHN0YXRlLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlciA9IHRydWU7XG4gICAgc3RhdGUucHJlcy5sYXN0T3V0Y29tZSA9IHtcbiAgICAgIHN0YW1wOiAnVkVUT0VEJyxcbiAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC12ZXRvJyxcbiAgICAgIGVjb25EZWx0YTogZGVsdGEsXG4gICAgICBub3RlOiBgUHJlc2lkZW50IHZldG9lZCB0aGUgYmlsbCAoJHtheWVzfS82NyBzaG9ydCBvZiAyLzMgb3ZlcnJpZGUpLiBEaXZpZGVkLWdvdmVybm1lbnQgZ3JpZGxvY2sgKCR7ZGVsdGF9JSBFY29uKS5gLFxuICAgIH07XG4gICAgc3luY0Rlcml2ZWRQbGF5ZXJTdGF0ZShzdGF0ZSk7XG4gICAgcmV0dXJuICd2ZXRvJztcbiAgfVxuXG4gIGlmIChhY3Rpb24gPT09ICdhbWVuZCcpIHtcbiAgICBjb25zdCBheWVzID0gZ2V0UHJlc1RvdGFsQXllcyhzdGF0ZSwgdHJ1ZSk7XG4gICAgaWYgKGF5ZXMgPCA1MSkge1xuICAgICAgY29uc3QgZGVsdGEgPSAtTWF0aC5yb3VuZChiaWxsLmRlYWRsb2NrUGVuYWx0eSAqIDAuNik7XG4gICAgICBzdGF0ZS5wcmVzLmVjb25vbXkgPSBjbGFtcChzdGF0ZS5wcmVzLmVjb25vbXkgKyBkZWx0YSwgMCwgMTAwKTtcbiAgICAgIHN0YXRlLnByZXMuZGVhZGxvY2tUdXJucyArPSAxO1xuICAgICAgc3RhdGUucHJlcy5yZXNvbHZlZFRoaXNRdWFydGVyID0gdHJ1ZTtcbiAgICAgIHN0YXRlLnByZXMubGFzdE91dGNvbWUgPSB7XG4gICAgICAgIHN0YW1wOiAnU1RBTExFRCcsXG4gICAgICAgIHN0YW1wQ2xhc3M6ICdzdGFtcC12ZXRvJyxcbiAgICAgICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICAgICAgbm90ZTogYEV2ZW4gYWZ0ZXIgYmlwYXJ0aXNhbiBhbWVuZG1lbnRzLCBoaWdoIHBvbGFyaXphdGlvbiBoZWxkIHN1cHBvcnQgdG8gJHtheWVzfS81MSBBeWUgKCR7ZGVsdGF9JSBFY29uKS5gLFxuICAgICAgfTtcbiAgICAgIHN5bmNEZXJpdmVkUGxheWVyU3RhdGUoc3RhdGUpO1xuICAgICAgcmV0dXJuICd2ZXRvJztcbiAgICB9XG5cbiAgICBjb25zdCBkZWx0YSA9IE1hdGgucm91bmQoYmlsbC5lY29uQm9vc3QgKiAwLjYpO1xuICAgIHN0YXRlLnByZXMuZWNvbm9teSA9IGNsYW1wKHN0YXRlLnByZXMuZWNvbm9teSArIGRlbHRhLCAwLCAxMDApO1xuICAgIHN0YXRlLnByZXMuYmlsbHNQYXNzZWQgKz0gMTtcbiAgICBzdGF0ZS5wcmVzLnBvbGFyaXphdGlvbiA9IGNsYW1wKHN0YXRlLnByZXMucG9sYXJpemF0aW9uIC0gNSwgMCwgMTAwKTtcbiAgICBzdGF0ZS5wcmVzLnJlc29sdmVkVGhpc1F1YXJ0ZXIgPSB0cnVlO1xuICAgIHN0YXRlLnByZXMubGFzdE91dGNvbWUgPSB7XG4gICAgICBzdGFtcDogJ0FNRU5ERUQgJiBTSUdORUQnLFxuICAgICAgc3RhbXBDbGFzczogJ3N0YW1wLWNvbXAnLFxuICAgICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICAgIG5vdGU6IGBCaXBhcnRpc2FuIHJld3JpdGUgd29uICR7YXllc30gQXllICYgUHJlc2lkZW50aWFsIHNpZ25hdHVyZSAoKyR7ZGVsdGF9JSBFY29uLCAtNSBQb2xhcml6YXRpb24pLmAsXG4gICAgfTtcbiAgICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgICByZXR1cm4gJ2dhdmVsJztcbiAgfVxuXG4gIC8vIGFjdGlvbiA9PT0gJ2VvJyAoRXhlY3V0aXZlIE9yZGVyKVxuICBjb25zdCBkZWx0YSA9IE1hdGgucm91bmQoYmlsbC5lY29uQm9vc3QgKiAwLjM1KTtcbiAgc3RhdGUucHJlcy5lY29ub215ID0gY2xhbXAoc3RhdGUucHJlcy5lY29ub215ICsgZGVsdGEsIDAsIDEwMCk7XG4gIHN0YXRlLnByZXMuZXhlY09yZGVycyArPSAxO1xuICBzdGF0ZS5wcmVzLnBvbGFyaXphdGlvbiA9IGNsYW1wKHN0YXRlLnByZXMucG9sYXJpemF0aW9uICsgMTQsIDAsIDEwMCk7XG4gIHN0YXRlLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlciA9IHRydWU7XG4gIHN0YXRlLnByZXMubGFzdE91dGNvbWUgPSB7XG4gICAgc3RhbXA6ICdFWEVDIE9SREVSJyxcbiAgICBzdGFtcENsYXNzOiAnc3RhbXAtd2FybicsXG4gICAgZWNvbkRlbHRhOiBkZWx0YSxcbiAgICBub3RlOiBgUHJlc2lkZW50IGJ5cGFzc2VkIGxlZ2lzbGF0dXJlIHVuaWxhdGVyYWxseSAoKyR7ZGVsdGF9JSBFY29uKSwgYnV0IHBvbGFyaXphdGlvbiBqdW1wZWQgKzE0LmAsXG4gIH07XG4gIHN5bmNEZXJpdmVkUGxheWVyU3RhdGUoc3RhdGUpO1xuICByZXR1cm4gJ3dhcm5pbmcnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYWR2YW5jZVF1YXJ0ZXIoc3RhdGU6IEdhbWVTdGF0ZSk6IHsgZmluaXNoZWQ6IGJvb2xlYW47IGhhZFNob2NrOiBib29sZWFuIH0ge1xuICBpZiAoIXN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlciB8fCAhc3RhdGUucHJlcy5yZXNvbHZlZFRoaXNRdWFydGVyKSB7XG4gICAgcmV0dXJuIHsgZmluaXNoZWQ6IGZhbHNlLCBoYWRTaG9jazogZmFsc2UgfTtcbiAgfVxuXG4gIHN0YXRlLmhpc3RvcnkucHVzaCh7XG4gICAgcXVhcnRlcjogc3RhdGUucXVhcnRlcixcbiAgICBwYXJsRWNvbjogc3RhdGUucGFybC5lY29ub215LFxuICAgIHByZXNFY29uOiBzdGF0ZS5wcmVzLmVjb25vbXksXG4gIH0pO1xuXG4gIHN0YXRlLnByZXMudGVybVJlbWFpbmluZyA9IE1hdGgubWF4KDEsIHN0YXRlLnByZXMudGVybVJlbWFpbmluZyAtIDEpO1xuXG4gIGlmIChzdGF0ZS5xdWFydGVyID49IHN0YXRlLm1heFF1YXJ0ZXJzKSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlKTtcbiAgICByZXR1cm4geyBmaW5pc2hlZDogdHJ1ZSwgaGFkU2hvY2s6IGZhbHNlIH07XG4gIH1cblxuICBzdGF0ZS5xdWFydGVyICs9IDE7XG4gIHN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlciA9IGZhbHNlO1xuICBzdGF0ZS5wcmVzLnJlc29sdmVkVGhpc1F1YXJ0ZXIgPSBmYWxzZTtcbiAgc3RhdGUucGFybC5sYXN0T3V0Y29tZSA9IG51bGw7XG4gIHN0YXRlLnByZXMubGFzdE91dGNvbWUgPSBudWxsO1xuXG4gIGNvbnN0IGJpbGwgPSBnZXRDdXJyZW50QmlsbChzdGF0ZSk7XG4gIGxldCBoYWRTaG9jayA9IGZhbHNlO1xuICBpZiAoYmlsbC5zaG9jaykge1xuICAgIGhhZFNob2NrID0gdHJ1ZTtcbiAgICBzdGF0ZS5wYXJsLmVjb25vbXkgPSBjbGFtcChzdGF0ZS5wYXJsLmVjb25vbXkgLSBiaWxsLnNob2NrLmVjb25QZW5hbHR5LCAwLCAxMDApO1xuICAgIHN0YXRlLnByZXMuZWNvbm9teSA9IGNsYW1wKHN0YXRlLnByZXMuZWNvbm9teSAtIGJpbGwuc2hvY2suZWNvblBlbmFsdHksIDAsIDEwMCk7XG4gICAgc3RhdGUucGFybC5jb25maWRlbmNlID0gY2xhbXAoc3RhdGUucGFybC5jb25maWRlbmNlIC0gYmlsbC5zaG9jay5jb25mUGVuYWx0eSwgNSwgMTAwKTtcbiAgICBzdGF0ZS5wcmVzLnBvbGFyaXphdGlvbiA9IGNsYW1wKHN0YXRlLnByZXMucG9sYXJpemF0aW9uICsgYmlsbC5zaG9jay5wb2xhcml6YXRpb25EZWx0YSwgMCwgMTAwKTtcblxuICAgIC8vIFE1IE1pZHRlcm0gU2hpZnQgaW4gUHJlc2lkZW50aWFsIExlZ2lzbGF0dXJlIChmaXhlZC10ZXJtIFByZXNpZGVudCBzdGF5cyEpXG4gICAgaWYgKGJpbGwuc2hvY2suaWQgPT09ICdtaWR0ZXJtLXNoaWZ0Jykge1xuICAgICAgc3RhdGUucHJlcy5zZWF0cyA9IHtcbiAgICAgICAgTFU6IDI2LFxuICAgICAgICBHSDogMTksXG4gICAgICAgIENSOiAyMixcbiAgICAgICAgRk06IDE3LFxuICAgICAgICBORjogMTYsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHN5bmNEZXJpdmVkUGxheWVyU3RhdGUoc3RhdGUpO1xuICByZXR1cm4geyBmaW5pc2hlZDogZmFsc2UsIGhhZFNob2NrIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzeW5jRGVyaXZlZFBsYXllclN0YXRlKHN0YXRlOiBHYW1lU3RhdGUpOiB2b2lkIHtcbiAgY29uc3QgYXZnRWNvbiA9IE1hdGgucm91bmQoKHN0YXRlLnBhcmwuZWNvbm9teSArIHN0YXRlLnByZXMuZWNvbm9teSkgLyAyKTtcbiAgc3RhdGUuc2NvcmUgPSBhdmdFY29uICogMTAgKyAoc3RhdGUucGFybC5iaWxsc1Bhc3NlZCArIHN0YXRlLnByZXMuYmlsbHNQYXNzZWQpICogMjU7XG4gIHN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMSwgMyAtIHN0YXRlLnBhcmwuY29sbGFwc2VzKTtcbiAgc3RhdGUucGxheWVyID0ge1xuICAgIHBhcmxFY29ub215OiBzdGF0ZS5wYXJsLmVjb25vbXksXG4gICAgcHJlc0Vjb25vbXk6IHN0YXRlLnByZXMuZWNvbm9teSxcbiAgICBwYXJsQ29hbGl0aW9uU2VhdHM6IGdldFBhcmxDb2FsaXRpb25TZWF0cyhzdGF0ZSksXG4gICAgcHJlc0F5ZVNlYXRzOiBnZXRQcmVzVG90YWxBeWVzKHN0YXRlLCBmYWxzZSksXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENvbXBhcmF0aXZlU3VtbWFyeShzdGF0ZTogR2FtZVN0YXRlKToge1xuICBoZWFkbGluZTogc3RyaW5nO1xuICB2ZXJkaWN0OiBzdHJpbmc7XG4gIHRha2Vhd2F5OiBzdHJpbmc7XG59IHtcbiAgY29uc3QgZGlmZiA9IHN0YXRlLnBhcmwuZWNvbm9teSAtIHN0YXRlLnByZXMuZWNvbm9teTtcbiAgbGV0IGhlYWRsaW5lID0gJ0JhbGFuY2VkIENvbnN0aXR1dGlvbmFsIFRyYWRlLU9mZic7XG4gIGxldCB2ZXJkaWN0ID0gYEJvdGggZW5naW5lcyBlbmRlZCBjbG9zZWx5IG1hdGNoZWQgKFBhcmxpYW1lbnRhcnkgJHtzdGF0ZS5wYXJsLmVjb25vbXl9JSB2cy4gUHJlc2lkZW50aWFsICR7c3RhdGUucHJlcy5lY29ub215fSUgRWNvbm9teSkuYDtcblxuICBpZiAoZGlmZiA+PSA4KSB7XG4gICAgaGVhZGxpbmUgPSAnUGFybGlhbWVudGFyeSBBZ2lsaXR5IE91dHBhY2VkIENoZWNrcyAmIEJhbGFuY2VzJztcbiAgICB2ZXJkaWN0ID0gYFRoZSBQYXJsaWFtZW50YXJ5IEVuZ2luZSBhY2hpZXZlZCAke3N0YXRlLnBhcmwuZWNvbm9teX0lIEVjb25vbXkgKCR7c3RhdGUucGFybC5iaWxsc1Bhc3NlZH0gYmlsbHMgcGFzc2VkKSB2cy4gJHtzdGF0ZS5wcmVzLmVjb25vbXl9JSBpbiB0aGUgUHJlc2lkZW50aWFsIEVuZ2luZS5gO1xuICB9IGVsc2UgaWYgKGRpZmYgPD0gLTgpIHtcbiAgICBoZWFkbGluZSA9ICdQcmVzaWRlbnRpYWwgU3RhYmlsaXR5IFdlYXRoZXJlZCBDb2FsaXRpb24gVm9sYXRpbGl0eSc7XG4gICAgdmVyZGljdCA9IGBUaGUgUHJlc2lkZW50aWFsIEVuZ2luZSBmaW5pc2hlZCBzdHJvbmdlciBhdCAke3N0YXRlLnByZXMuZWNvbm9teX0lIEVjb25vbXkgdnMuICR7c3RhdGUucGFybC5lY29ub215fSUgaW4gdGhlIFBhcmxpYW1lbnRhcnkgRW5naW5lICgke3N0YXRlLnBhcmwuY29sbGFwc2VzfSBjb2xsYXBzZSR7c3RhdGUucGFybC5jb2xsYXBzZXMgPT09IDEgPyAnJyA6ICdzJ30pLmA7XG4gIH1cblxuICBjb25zdCB0YWtlYXdheSA9XG4gICAgYENpdmljcyBUYWtlYXdheTogRnVzZWQgUGFybGlhbWVudGFyeSBzeXN0ZW1zIHBhc3MgY3Jpc2lzIGxhd3MgcmFwaWRseSB3aGVuIGEgNTErIHNlYXQgY29hbGl0aW9uIGhvbGRzLCBgICtcbiAgICBgYnV0IGlkZW9sb2dpY2FsIGZyaWN0aW9uIGRyYWlucyBDYWJpbmV0IENvbmZpZGVuY2UgYW5kIHJpc2tzIFNuYXAgRWxlY3Rpb25zICgke3N0YXRlLnBhcmwuY29sbGFwc2VzfSBjb2xsYXBzZSR7c3RhdGUucGFybC5jb2xsYXBzZXMgPT09IDEgPyAnJyA6ICdzJ30pLiBgICtcbiAgICBgU2VwYXJhdGVkIFByZXNpZGVudGlhbCBzeXN0ZW1zIGd1YXJhbnRlZSBleGVjdXRpdmUgY29udGludWl0eSAoJHtzdGF0ZS5wcmVzLnRlcm1SZW1haW5pbmd9IHF1YXJ0ZXJzIGxlZnQgb24gYSBmaXhlZCB0ZXJtKSwgYCArXG4gICAgYHlldCBkaXZpZGVkIGdvdmVybm1lbnQgYW5kIHZldG9lcyAoJHtzdGF0ZS5wcmVzLnZldG9lc30gdmV0byR7c3RhdGUucHJlcy52ZXRvZXMgPT09IDEgPyAnJyA6ICdlcyd9LCAke3N0YXRlLnByZXMuZGVhZGxvY2tUdXJuc30gZGVhZGxvY2sgcXVhcnRlciR7c3RhdGUucHJlcy5kZWFkbG9ja1R1cm5zID09PSAxID8gJycgOiAncyd9KSBzbG93IHVyZ2VudCBsZWdpc2xhdGlvbi5gO1xuXG4gIHJldHVybiB7IGhlYWRsaW5lLCB2ZXJkaWN0LCB0YWtlYXdheSB9O1xufVxuIiwgImltcG9ydCB7IENpdmljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEFtYmllbnRCZ0NhbnZhcywgSGVtaWN5Y2xlUmVuZGVyRGF0YSwgSGVtaWN5Y2xlUmVuZGVyZXIgfSBmcm9tICcuL2NhbnZhc1JlbmRlcmVyJztcbmltcG9ydCB7IFBBUlRJRVMsIFBBUlRZX09SREVSLCBnZXRQYXJ0eSB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBhZHZhbmNlUXVhcnRlcixcbiAgYnVpbGRDb21wYXJhdGl2ZVN1bW1hcnksXG4gIGdldEN1cnJlbnRCaWxsLFxuICBnZXRQYXJsQ29hbGl0aW9uU2VhdHMsXG4gIGdldFBhcmxXaGlwQ29zdCxcbiAgZ2V0UHJlc1BhcnR5QXllU2VhdHMsXG4gIGdldFByZXNUb3RhbEF5ZXMsXG4gIHJlc29sdmVQYXJsQWN0aW9uLFxuICByZXNvbHZlUHJlc0FjdGlvbixcbiAgdG9nZ2xlQ29hbGl0aW9uUGFydHksXG4gIHdpbGxQcmVzU2lnbixcbn0gZnJvbSAnLi9zaW0nO1xuaW1wb3J0IHsgR2FtZVN0YXRlLCBQYXJ0eUlkLCBTYXZlZFByb2dyZXNzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNWR19TT1VORF9PTiA9XG4gICc8c3ZnIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiB3aWR0aD1cIjE4XCIgaGVpZ2h0PVwiMThcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIj48cG9seWdvbiBwb2ludHM9XCIxMSA1IDYgOSAyIDkgMiAxNSA2IDE1IDExIDE5IDExIDVcIj48L3BvbHlnb24+PHBhdGggZD1cIk0xNS41NCA4LjQ2YTUgNSAwIDAgMSAwIDcuMDdcIj48L3BhdGg+PHBhdGggZD1cIk0xOS4wNyA0LjkzYTEwIDEwIDAgMCAxIDAgMTQuMTRcIj48L3BhdGg+PC9zdmc+JztcbmNvbnN0IFNWR19TT1VORF9PRkYgPVxuICAnPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxsaW5lIHgxPVwiMjNcIiB5MT1cIjlcIiB4Mj1cIjE3XCIgeTI9XCIxNVwiPjwvbGluZT48bGluZSB4MT1cIjE3XCIgeTE9XCI5XCIgeDI9XCIyM1wiIHkyPVwiMTVcIj48L2xpbmU+PC9zdmc+JztcblxuZnVuY3Rpb24gJChpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICByZXR1cm4gZWw7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIHN0YXRlOiBHYW1lU3RhdGU7XG4gIHByaXZhdGUgYXVkaW86IENpdmljQXVkaW87XG4gIHByaXZhdGUgYmdDYW52YXM6IEFtYmllbnRCZ0NhbnZhcztcbiAgcHJpdmF0ZSBwYXJsQXJjOiBIZW1pY3ljbGVSZW5kZXJlcjtcbiAgcHJpdmF0ZSBwcmVzQXJjOiBIZW1pY3ljbGVSZW5kZXJlcjtcbiAgcHJpdmF0ZSBvblNhdmVQcm9ncmVzczogKGF2Z0Vjb246IG51bWJlcikgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblJlc2V0U3RhdGU6ICgpID0+IEdhbWVTdGF0ZTtcblxuICBwcml2YXRlIHBhcmxIb3ZlcjogUGFydHlJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHByZXZHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW107XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc3RhdGU6IEdhbWVTdGF0ZSxcbiAgICBhdWRpbzogQ2l2aWNBdWRpbyxcbiAgICBiZ0NhbnZhczogQW1iaWVudEJnQ2FudmFzLFxuICAgIG9uU2F2ZVByb2dyZXNzOiAoYXZnRWNvbjogbnVtYmVyKSA9PiB2b2lkLFxuICAgIG9uUmVzZXRTdGF0ZTogKCkgPT4gR2FtZVN0YXRlXG4gICkge1xuICAgIHRoaXMuc3RhdGUgPSBzdGF0ZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5iZ0NhbnZhcyA9IGJnQ2FudmFzO1xuICAgIHRoaXMub25TYXZlUHJvZ3Jlc3MgPSBvblNhdmVQcm9ncmVzcztcbiAgICB0aGlzLm9uUmVzZXRTdGF0ZSA9IG9uUmVzZXRTdGF0ZTtcblxuICAgIHRoaXMucGFybEFyYyA9IG5ldyBIZW1pY3ljbGVSZW5kZXJlcigkKCdwYXJsLWFyYy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCk7XG4gICAgdGhpcy5wcmVzQXJjID0gbmV3IEhlbWljeWNsZVJlbmRlcmVyKCQoJ3ByZXMtYXJjLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50KTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHVibGljIHNldFN0YXRlKHN0YXRlOiBHYW1lU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0gc3RhdGU7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTYXZlZFByb2dyZXNzKHByb2dyZXNzOiBTYXZlZFByb2dyZXNzKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSAkKCd0aXRsZS1iZXN0Jyk7XG4gICAgaWYgKHByb2dyZXNzLnJ1bnNDb21wbGV0ZWQgPiAwKSB7XG4gICAgICBlbC50ZXh0Q29udGVudCA9IGBCZXN0IEF2ZyBFY29ub215OiAke3Byb2dyZXNzLmJlc3RBdmdFY29ub215fSUgXHUwMEI3IFJ1bnMgQ29tcGxldGVkOiAke3Byb2dyZXNzLnJ1bnNDb21wbGV0ZWR9YDtcbiAgICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBlbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuYmdDYW52YXMucmVzaXplKCk7XG4gICAgdGhpcy5wYXJsQXJjLnJlc2l6ZSgpO1xuICAgIHRoaXMucHJlc0FyYy5yZXNpemUoKTtcbiAgICB0aGlzLnJlbmRlckNhbnZhc2VzKDApO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhZHZhbmNlJyk7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FkdmFuY2UnKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5vblJlc2V0U3RhdGUoKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAkKCdidG4tc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKCkpO1xuICAgICQoJ2J0bi1wbGF5LWFnYWluJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnJlc2V0R2FtZSgpKTtcbiAgICAkKCdidG4tcmVzdGFydC10b3AnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucmVzZXRHYW1lKCkpO1xuXG4gICAgJCgnYnRuLW11dGUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAkKCdidG4tbXV0ZScpLmlubmVySFRNTCA9IG11dGVkID8gU1ZHX1NPVU5EX09GRiA6IFNWR19TT1VORF9PTjtcbiAgICB9KTtcblxuICAgICQoJ2J0bi1uZXh0LXF1YXJ0ZXInKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlTmV4dFF1YXJ0ZXIoKSk7XG5cbiAgICAvLyBQYXJsaWFtZW50YXJ5IGFjdGlvbiBidXR0b25zXG4gICAgJCgnYnRuLXBhcmwtd2hpcCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVQYXJsQWN0aW9uKCd3aGlwJykpO1xuICAgICQoJ2J0bi1wYXJsLWNvbXAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlUGFybEFjdGlvbignY29tcHJvbWlzZScpKTtcbiAgICAkKCdidG4tcGFybC1zbmFwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVBhcmxBY3Rpb24oJ3NuYXAnKSk7XG5cbiAgICAvLyBQcmVzaWRlbnRpYWwgYWN0aW9uIGJ1dHRvbnNcbiAgICAkKCdidG4tcHJlcy12b3RlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVByZXNBY3Rpb24oJ3ZvdGUnKSk7XG4gICAgJCgnYnRuLXByZXMtYW1lbmQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlUHJlc0FjdGlvbignYW1lbmQnKSk7XG4gICAgJCgnYnRuLXByZXMtZW8nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlUHJlc0FjdGlvbignZW8nKSk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBQYXJsaWFtZW50YXJ5IEhlbWljeWNsZSBjYW52YXMgY2xpY2tzICYgaG92ZXJcbiAgICBjb25zdCBwYXJsQ2FudmFzID0gJCgncGFybC1hcmMtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgcGFybENhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlcikgcmV0dXJuO1xuICAgICAgY29uc3QgcGFydHlJZCA9IHRoaXMucGFybEFyYy5oaXRUZXN0UGFydHkoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKHBhcnR5SWQgJiYgdG9nZ2xlQ29hbGl0aW9uUGFydHkodGhpcy5zdGF0ZSwgcGFydHlJZCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHBhcmxDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgY29uc3QgaGl0ID0gdGhpcy5wYXJsQXJjLmhpdFRlc3RQYXJ0eShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoaGl0ICE9PSB0aGlzLnBhcmxIb3Zlcikge1xuICAgICAgICB0aGlzLnBhcmxIb3ZlciA9IGhpdDtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBwYXJsQ2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMucGFybEhvdmVyID0gbnVsbDtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcblxuICAgICAgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgICQoJ2J0bi1tdXRlJykuaW5uZXJIVE1MID0gbXV0ZWQgPyBTVkdfU09VTkRfT0ZGIDogU1ZHX1NPVU5EX09OO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5yZXNldEdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICAvLyAxLTUgdG9nZ2xlIGNvYWxpdGlvbiBwYXJ0aWVzXG4gICAgICBjb25zdCBpZHggPSBbJzEnLCAnMicsICczJywgJzQnLCAnNSddLmluZGV4T2Yoa2V5KTtcbiAgICAgIGlmIChpZHggIT09IC0xKSB7XG4gICAgICAgIGNvbnN0IHBhcnR5SWQgPSBQQVJUWV9PUkRFUltpZHhdO1xuICAgICAgICBpZiAodG9nZ2xlQ29hbGl0aW9uUGFydHkodGhpcy5zdGF0ZSwgcGFydHlJZCkpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChrZXkgPT09ICdhcnJvd3JpZ2h0JyB8fCBrZXkgPT09ICdhcnJvd2xlZnQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgLy8gQ3ljbGUtdG9nZ2xlIGEgcGFydHkgc28gYXJyb3cta2V5IHVzZXJzIGNhbiBhc3NlbWJsZSBjb2FsaXRpb25zIGVmZm9ydGxlc3NseVxuICAgICAgICBjb25zdCB0YXJnZXQgPVxuICAgICAgICAgIGtleSA9PT0gJ2Fycm93cmlnaHQnXG4gICAgICAgICAgICA/IFBBUlRZX09SREVSLmZpbmQoKGlkKSA9PiAhdGhpcy5zdGF0ZS5wYXJsLmNvYWxpdGlvbltpZF0pID8/ICdMVSdcbiAgICAgICAgICAgIDogWy4uLlBBUlRZX09SREVSXS5yZXZlcnNlKCkuZmluZCgoaWQpID0+IHRoaXMuc3RhdGUucGFybC5jb2FsaXRpb25baWRdKSA/PyAnTkYnO1xuICAgICAgICBpZiAodG9nZ2xlQ29hbGl0aW9uUGFydHkodGhpcy5zdGF0ZSwgdGFyZ2V0KSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGtleSA9PT0gJ3EnKSB0aGlzLmhhbmRsZVBhcmxBY3Rpb24oJ3doaXAnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3cnKSB0aGlzLmhhbmRsZVBhcmxBY3Rpb24oJ2NvbXByb21pc2UnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ2UnKSB0aGlzLmhhbmRsZVBhcmxBY3Rpb24oJ3NuYXAnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ2EnKSB0aGlzLmhhbmRsZVByZXNBY3Rpb24oJ3ZvdGUnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3MnKSB0aGlzLmhhbmRsZVByZXNBY3Rpb24oJ2FtZW5kJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICdkJykgdGhpcy5oYW5kbGVQcmVzQWN0aW9uKCdlbycpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMuYm90aFJlc29sdmVkKCkpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZU5leHRRdWFydGVyKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuc3RhdGUucGFybC5yZXNvbHZlZFRoaXNRdWFydGVyICYmIGdldFBhcmxDb2FsaXRpb25TZWF0cyh0aGlzLnN0YXRlKSA+PSA1MSkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlUGFybEFjdGlvbignd2hpcCcpO1xuICAgICAgICB9IGVsc2UgaWYgKCF0aGlzLnN0YXRlLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlcikge1xuICAgICAgICAgIHRoaXMuaGFuZGxlUHJlc0FjdGlvbigndm90ZScpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBhcmxBY3Rpb24oYWN0aW9uOiAnd2hpcCcgfCAnY29tcHJvbWlzZScgfCAnc25hcCcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlcikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBzZnggPSByZXNvbHZlUGFybEFjdGlvbih0aGlzLnN0YXRlLCBhY3Rpb24pO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChzZngpO1xuXG4gICAgY29uc3QgY29sb3IgPSBzZnggPT09ICdlbGVjdGlvbicgPyAnI2MwODRmYycgOiBzZnggPT09ICd3YXJuaW5nJyA/ICcjZjg3MTcxJyA6ICcjMzhiZGY4JztcbiAgICB0aGlzLmJnQ2FudmFzLmJ1cnN0KCdsZWZ0JywgY29sb3IsIHNmeCA9PT0gJ2VsZWN0aW9uJyA/IDMyIDogMjApO1xuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoc2Z4ID09PSAnZWxlY3Rpb24nID8gMzAgOiAxMik7XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQcmVzQWN0aW9uKGFjdGlvbjogJ3ZvdGUnIHwgJ2FtZW5kJyB8ICdlbycpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlcikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBzZnggPSByZXNvbHZlUHJlc0FjdGlvbih0aGlzLnN0YXRlLCBhY3Rpb24pO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChzZngpO1xuXG4gICAgY29uc3QgY29sb3IgPSBzZnggPT09ICd2ZXRvJyA/ICcjZjg3MTcxJyA6IHNmeCA9PT0gJ292ZXJyaWRlJyA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0JztcbiAgICB0aGlzLmJnQ2FudmFzLmJ1cnN0KCdyaWdodCcsIGNvbG9yLCBzZnggPT09ICdvdmVycmlkZScgPyAzNCA6IDIwKTtcbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIG5hdmlnYXRvci52aWJyYXRlKHNmeCA9PT0gJ3ZldG8nID8gMjggOiAxMik7XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVOZXh0UXVhcnRlcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYm90aFJlc29sdmVkKCkpIHJldHVybjtcbiAgICBjb25zdCB7IGZpbmlzaGVkLCBoYWRTaG9jayB9ID0gYWR2YW5jZVF1YXJ0ZXIodGhpcy5zdGF0ZSk7XG4gICAgaWYgKGZpbmlzaGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ292ZXJyaWRlJyk7XG4gICAgICBjb25zdCBhdmdFY29uID0gTWF0aC5yb3VuZCgodGhpcy5zdGF0ZS5wYXJsLmVjb25vbXkgKyB0aGlzLnN0YXRlLnByZXMuZWNvbm9teSkgLyAyKTtcbiAgICAgIHRoaXMub25TYXZlUHJvZ3Jlc3MoYXZnRWNvbik7XG4gICAgICB0aGlzLmJnQ2FudmFzLmJ1cnN0KCdjZW50ZXInLCAnIzM0ZDM5OScsIDQyKTtcbiAgICB9IGVsc2UgaWYgKGhhZFNob2NrKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Nob2NrJyk7XG4gICAgICB0aGlzLmJnQ2FudmFzLmJ1cnN0KCdjZW50ZXInLCAnI2Y4NzE3MScsIDI4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhZHZhbmNlJyk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGJvdGhSZXNvbHZlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS5wYXJsLnJlc29sdmVkVGhpc1F1YXJ0ZXIgJiYgdGhpcy5zdGF0ZS5wcmVzLnJlc29sdmVkVGhpc1F1YXJ0ZXI7XG4gIH1cblxuICBwdWJsaWMgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgPT09ICd1bmRlZmluZWQnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGk6IG51bWJlcikgPT4gQm9vbGVhbihwYWQuYnV0dG9uc1tpXT8ucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaTogbnVtYmVyKSA9PiBwcmVzc2VkKGkpICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpXTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDkpKSkge1xuICAgICAgdGhpcy5yZXNldEdhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSAmJiB0aGlzLmJvdGhSZXNvbHZlZCgpKSB0aGlzLmhhbmRsZU5leHRRdWFydGVyKCk7XG4gICAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCgyKSkgdGhpcy5oYW5kbGVQYXJsQWN0aW9uKCd3aGlwJyk7IC8vIFhcbiAgICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpKSB0aGlzLmhhbmRsZVByZXNBY3Rpb24oJ3ZvdGUnKTsgLy8gWVxuICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoNCkpIHRoaXMuaGFuZGxlUGFybEFjdGlvbignY29tcHJvbWlzZScpOyAvLyBMQlxuICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoNSkpIHRoaXMuaGFuZGxlUHJlc0FjdGlvbignYW1lbmQnKTsgLy8gUkJcbiAgICB9XG5cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJDYW52YXNlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5iZ0NhbnZhcy5zZXRUZWxlbWV0cnkodGhpcy5zdGF0ZS5wYXJsLmVjb25vbXksIHRoaXMuc3RhdGUucHJlcy5lY29ub215KTtcbiAgICB0aGlzLmJnQ2FudmFzLnVwZGF0ZShkdCk7XG4gICAgdGhpcy5iZ0NhbnZhcy5yZW5kZXIoKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBwYXJsU2VhdHMgPSBnZXRQYXJsQ29hbGl0aW9uU2VhdHModGhpcy5zdGF0ZSk7XG4gICAgY29uc3QgcGFybEFjdGl2ZSA9IHt9IGFzIFJlY29yZDxQYXJ0eUlkLCBudW1iZXI+O1xuICAgIGZvciAoY29uc3QgaWQgb2YgUEFSVFlfT1JERVIpIHtcbiAgICAgIHBhcmxBY3RpdmVbaWRdID0gdGhpcy5zdGF0ZS5wYXJsLmNvYWxpdGlvbltpZF0gPyB0aGlzLnN0YXRlLnBhcmwuc2VhdHNbaWRdIDogMDtcbiAgICB9XG4gICAgY29uc3QgcGFybERhdGE6IEhlbWljeWNsZVJlbmRlckRhdGEgPSB7XG4gICAgICBtb2RlOiAncGFybGlhbWVudGFyeScsXG4gICAgICBzZWF0czogdGhpcy5zdGF0ZS5wYXJsLnNlYXRzLFxuICAgICAgYWN0aXZlQnlQYXJ0eTogcGFybEFjdGl2ZSxcbiAgICAgIGNlbnRlclZhbHVlOiBgJHtwYXJsU2VhdHN9IC8gMTAwYCxcbiAgICAgIGNlbnRlclN1YjogcGFybFNlYXRzID49IDUxID8gJ01BSk9SSVRZIENPQUxJVElPTicgOiAnTUlOT1JJVFkgXHUwMEI3IE5FRUQgNTErJyxcbiAgICAgIGNlbnRlckNvbG9yOiBwYXJsU2VhdHMgPj0gNTEgPyAnIzM0ZDM5OScgOiAnI2Y4NzE3MScsXG4gICAgICBob3ZlcmVkUGFydHk6IHRoaXMucGFybEhvdmVyLFxuICAgIH07XG4gICAgdGhpcy5wYXJsQXJjLnJlbmRlcihwYXJsRGF0YSwgZHQpO1xuXG4gICAgY29uc3QgcHJlc0F5ZXNCeVBhcnR5ID0gZ2V0UHJlc1BhcnR5QXllU2VhdHModGhpcy5zdGF0ZSwgZmFsc2UpO1xuICAgIGNvbnN0IHByZXNBeWVzID0gZ2V0UHJlc1RvdGFsQXllcyh0aGlzLnN0YXRlLCBmYWxzZSk7XG4gICAgY29uc3Qgc2lnbnMgPSB3aWxsUHJlc1NpZ24odGhpcy5zdGF0ZSwgZmFsc2UpO1xuICAgIGNvbnN0IHByZXNTdWIgPVxuICAgICAgcHJlc0F5ZXMgPCA1MVxuICAgICAgICA/ICdTSE9SVCBPRiA1MSBcdTAwQjcgU1RBTEwnXG4gICAgICAgIDogc2lnbnNcbiAgICAgICAgPyAnV0lMTCBQQVNTICYgU0lHTidcbiAgICAgICAgOiBwcmVzQXllcyA+PSA2N1xuICAgICAgICA/ICcyLzMgVkVUTyBPVkVSUklERSEnXG4gICAgICAgIDogJ1ZFVE8gVEhSRUFUICg8NjcpJztcbiAgICBjb25zdCBwcmVzQ29sb3IgPSBwcmVzQXllcyA+PSA1MSAmJiAoc2lnbnMgfHwgcHJlc0F5ZXMgPj0gNjcpID8gJyMzNGQzOTknIDogJyNmYmJmMjQnO1xuXG4gICAgY29uc3QgcHJlc0RhdGE6IEhlbWljeWNsZVJlbmRlckRhdGEgPSB7XG4gICAgICBtb2RlOiAncHJlc2lkZW50aWFsJyxcbiAgICAgIHNlYXRzOiB0aGlzLnN0YXRlLnByZXMuc2VhdHMsXG4gICAgICBhY3RpdmVCeVBhcnR5OiBwcmVzQXllc0J5UGFydHksXG4gICAgICBjZW50ZXJWYWx1ZTogYCR7cHJlc0F5ZXN9IEFZRWAsXG4gICAgICBjZW50ZXJTdWI6IHByZXNTdWIsXG4gICAgICBjZW50ZXJDb2xvcjogcHJlc0NvbG9yLFxuICAgICAgaG92ZXJlZFBhcnR5OiBudWxsLFxuICAgIH07XG4gICAgdGhpcy5wcmVzQXJjLnJlbmRlcihwcmVzRGF0YSwgZHQpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlckFsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc092ZXIgPSBzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcblxuICAgICQoJ3RvcC1odWQnKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICAkKCdjcmlzaXMtc3RyaXAnKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICAkKCdjb25zb2xlcy1ncmlkJykuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgJCgndGl0bGUtb3ZlcmxheScpLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICAkKCdyZXBvcnQtb3ZlcmxheScpLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc092ZXIpO1xuXG4gICAgJCgnYnRuLW11dGUnKS5pbm5lckhUTUwgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/IFNWR19TT1VORF9PRkYgOiBTVkdfU09VTkRfT047XG5cbiAgICBpZiAoaXNPdmVyKSB7XG4gICAgICB0aGlzLnJlbmRlclJlcG9ydE1vZGFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghaXNQbGF5aW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBiaWxsID0gZ2V0Q3VycmVudEJpbGwocyk7XG5cbiAgICAvLyBUb3AgSFVEXG4gICAgJCgncXVhcnRlci1waWxsJykudGV4dENvbnRlbnQgPSBgUSR7cy5xdWFydGVyfSAvICR7cy5tYXhRdWFydGVyc31gO1xuICAgICQoJ2NyaXNpcy1sYWJlbCcpLnRleHRDb250ZW50ID0gYFFVQVJURVIgJHtzLnF1YXJ0ZXJ9IENSSVNJUyBCSUxMYDtcbiAgICAkKCdjcmlzaXMtbmFtZScpLnRleHRDb250ZW50ID0gYmlsbC50aXRsZTtcblxuICAgICQoJ20tcGFybC1lY29uJykudGV4dENvbnRlbnQgPSBgJHtzLnBhcmwuZWNvbm9teX0lYDtcbiAgICAkKCdtLXByZXMtZWNvbicpLnRleHRDb250ZW50ID0gYCR7cy5wcmVzLmVjb25vbXl9JWA7XG4gICAgJCgnbS1wYXJsLWJpbGxzJykudGV4dENvbnRlbnQgPSBgJHtzLnBhcmwuYmlsbHNQYXNzZWR9YDtcbiAgICAkKCdtLXByZXMtYmlsbHMnKS50ZXh0Q29udGVudCA9IGAke3MucHJlcy5iaWxsc1Bhc3NlZH1gO1xuICAgICQoJ20tcGFybC1kZWFkJykudGV4dENvbnRlbnQgPSBgJHtzLnBhcmwuZGVhZGxvY2tUdXJuc31gO1xuICAgICQoJ20tcHJlcy1kZWFkJykudGV4dENvbnRlbnQgPSBgJHtzLnByZXMuZGVhZGxvY2tUdXJuc31gO1xuICAgICQoJ20tcGFybC1jb2xsJykudGV4dENvbnRlbnQgPSBgJHtzLnBhcmwuY29sbGFwc2VzfWA7XG4gICAgJCgnbS1wcmVzLXZldG8nKS50ZXh0Q29udGVudCA9IGAke3MucHJlcy52ZXRvZXN9YDtcblxuICAgIC8vIFNoYXJlZCBDcmlzaXMgU3RyaXBcbiAgICAkKCdiaWxsLXN1bW1hcnknKS50ZXh0Q29udGVudCA9IGJpbGwuc3VtbWFyeTtcbiAgICBjb25zdCBpZGVvVGV4dCA9XG4gICAgICBiaWxsLmlkZW9sb2d5IDwgMCA/ICdDZW50ZXItTGVmdCcgOiBiaWxsLmlkZW9sb2d5ID4gMCA/ICdDZW50ZXItUmlnaHQnIDogJ0NlbnRyaXN0JztcbiAgICAkKCdiaWxsLWJhZGdlcycpLmlubmVySFRNTCA9XG4gICAgICBgPHNwYW4gY2xhc3M9XCJiaWxsLWJhZGdlXCI+JHtpZGVvVGV4dH08L3NwYW4+YCArXG4gICAgICBgPHNwYW4gY2xhc3M9XCJiaWxsLWJhZGdlIGltcGFjdFwiPiske2JpbGwuZWNvbkJvb3N0fSUgRWNvbjwvc3Bhbj5gO1xuXG4gICAgY29uc3Qgc2hvY2tFbCA9ICQoJ3Nob2NrLWFsZXJ0Jyk7XG4gICAgaWYgKGJpbGwuc2hvY2spIHtcbiAgICAgIHNob2NrRWwudGV4dENvbnRlbnQgPSBgJHtiaWxsLnNob2NrLnRpdGxlfTogJHtiaWxsLnNob2NrLmRldGFpbH1gO1xuICAgICAgc2hvY2tFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc2hvY2tFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0QnRuID0gJCgnYnRuLW5leHQtcXVhcnRlcicpO1xuICAgIGNvbnN0IHJlYWR5TmV4dCA9IHRoaXMuYm90aFJlc29sdmVkKCk7XG4gICAgbmV4dEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcmVhZHlOZXh0KTtcbiAgICBuZXh0QnRuLnRleHRDb250ZW50ID1cbiAgICAgIHMucXVhcnRlciA+PSBzLm1heFF1YXJ0ZXJzID8gJ1ZpZXcgRmluYWwgUmVwb3J0IFx1MjE5MicgOiBgQWR2YW5jZSB0byBRJHtzLnF1YXJ0ZXIgKyAxfSBcdTIxOTJgO1xuXG4gICAgLy8gTEVGVCBDT05TT0xFOiBQQVJMSUFNRU5UQVJZXG4gICAgJCgncGFybC1lY29uLXZhbCcpLnRleHRDb250ZW50ID0gYCR7cy5wYXJsLmVjb25vbXl9JWA7XG4gICAgY29uc3QgY29uZiA9IHMucGFybC5jb25maWRlbmNlO1xuICAgICQoJ3BhcmwtY29uZi12YWwnKS50ZXh0Q29udGVudCA9IGAke2NvbmZ9JWA7XG4gICAgY29uc3QgY29uZkJhciA9ICQoJ3BhcmwtY29uZi1iYXInKTtcbiAgICBjb25mQmFyLnN0eWxlLndpZHRoID0gYCR7Y29uZn0lYDtcbiAgICBjb25mQmFyLmNsYXNzTGlzdC50b2dnbGUoJ21lZCcsIGNvbmYgPD0gNTAgJiYgY29uZiA+IDI1KTtcbiAgICBjb25mQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIGNvbmYgPD0gMjUpO1xuXG4gICAgY29uc3QgcGFybFNlYXRzID0gZ2V0UGFybENvYWxpdGlvblNlYXRzKHMpO1xuICAgIGNvbnN0IHdoaXBDb3N0ID0gZ2V0UGFybFdoaXBDb3N0KHMpO1xuICAgIGNvbnN0IHBhcmxTZWF0c0VsID0gJCgncGFybC1zZWF0cy12YWwnKTtcbiAgICBwYXJsU2VhdHNFbC50ZXh0Q29udGVudCA9IGAke3BhcmxTZWF0c30gLyAxMDBgO1xuICAgIHBhcmxTZWF0c0VsLmNsYXNzTmFtZSA9IGBzdGF0LXBpbGwtdmFsICR7cGFybFNlYXRzID49IDUxID8gJ2MtZ29vZCcgOiAnYy1kYW5nZXInfWA7XG4gICAgJCgncGFybC1mcmljdGlvbi12YWwnKS50ZXh0Q29udGVudCA9IHBhcmxTZWF0cyA+PSA1MSA/IGAtJHt3aGlwQ29zdH0gY29uZmAgOiAnTk8gTUFKJztcblxuICAgIHRoaXMucmVuZGVyUGFybFBhcnR5QmFyKCk7XG5cbiAgICBjb25zdCBwYXJsV2hpcEJ0biA9ICQoJ2J0bi1wYXJsLXdoaXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBwYXJsQ29tcEJ0biA9ICQoJ2J0bi1wYXJsLWNvbXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBwYXJsU25hcEJ0biA9ICQoJ2J0bi1wYXJsLXNuYXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBwYXJsRG9uZSA9IHMucGFybC5yZXNvbHZlZFRoaXNRdWFydGVyO1xuXG4gICAgcGFybFdoaXBCdG4uZGlzYWJsZWQgPSBwYXJsRG9uZSB8fCBwYXJsU2VhdHMgPCA1MTtcbiAgICBwYXJsQ29tcEJ0bi5kaXNhYmxlZCA9IHBhcmxEb25lIHx8IHBhcmxTZWF0cyA8IDUxO1xuICAgIHBhcmxTbmFwQnRuLmRpc2FibGVkID0gcGFybERvbmU7XG4gICAgJCgnc3ViLXBhcmwtd2hpcCcpLnRleHRDb250ZW50ID1cbiAgICAgIHBhcmxTZWF0cyA+PSA1MSA/IGArJHtiaWxsLmVjb25Cb29zdH0lIGVjb24gXHUwMEI3IC0ke3doaXBDb3N0fSBjb25mYCA6ICdOZWVkIDUxKyBzZWF0cyc7XG4gICAgJCgnc3ViLXBhcmwtY29tcCcpLnRleHRDb250ZW50ID0gYCske01hdGgucm91bmQoYmlsbC5lY29uQm9vc3QgKiAwLjY1KX0lIGVjb24gXHUwMEI3ICsxMCBjb25mYDtcblxuICAgIGNvbnN0IHBhcmxTdGFtcCA9ICQoJ3Bhcmwtc3RhbXAnKTtcbiAgICBjb25zdCBwYXJsTm90ZSA9ICQoJ3Bhcmwtb3V0Y29tZS1ub3RlJyk7XG4gICAgaWYgKHMucGFybC5sYXN0T3V0Y29tZSkge1xuICAgICAgcGFybFN0YW1wLnRleHRDb250ZW50ID0gcy5wYXJsLmxhc3RPdXRjb21lLnN0YW1wO1xuICAgICAgcGFybFN0YW1wLmNsYXNzTmFtZSA9IGBzdGFtcC1vdmVybGF5ICR7cy5wYXJsLmxhc3RPdXRjb21lLnN0YW1wQ2xhc3N9YDtcbiAgICAgIHBhcmxOb3RlLnRleHRDb250ZW50ID0gcy5wYXJsLmxhc3RPdXRjb21lLm5vdGU7XG4gICAgICBwYXJsTm90ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcGFybFN0YW1wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcGFybE5vdGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gUklHSFQgQ09OU09MRTogUFJFU0lERU5USUFMXG4gICAgJCgncHJlcy1lY29uLXZhbCcpLnRleHRDb250ZW50ID0gYCR7cy5wcmVzLmVjb25vbXl9JWA7XG4gICAgY29uc3QgeXJzTGVmdCA9IChzLnByZXMudGVybVJlbWFpbmluZyAvIDQpLnRvRml4ZWQoMSk7XG4gICAgJCgncHJlcy10ZXJtLXZhbCcpLnRleHRDb250ZW50ID0gYCR7cy5wcmVzLnRlcm1SZW1haW5pbmd9IFFUUlMgKCR7eXJzTGVmdH0gWVIpYDtcbiAgICAkKCdwcmVzLXRlcm0tYmFyJykuc3R5bGUud2lkdGggPSBgJHsocy5wcmVzLnRlcm1SZW1haW5pbmcgLyAxNikgKiAxMDB9JWA7XG5cbiAgICBjb25zdCBwcmVzQXllcyA9IGdldFByZXNUb3RhbEF5ZXMocywgZmFsc2UpO1xuICAgIGNvbnN0IGFtZW5kZWRBeWVzID0gZ2V0UHJlc1RvdGFsQXllcyhzLCB0cnVlKTtcbiAgICBjb25zdCBzaWducyA9IHdpbGxQcmVzU2lnbihzLCBmYWxzZSk7XG4gICAgY29uc3QgcHJlc0F5ZUVsID0gJCgncHJlcy1heWUtdmFsJyk7XG4gICAgcHJlc0F5ZUVsLnRleHRDb250ZW50ID0gYCR7cHJlc0F5ZXN9IC8gMTAwYDtcbiAgICBwcmVzQXllRWwuY2xhc3NOYW1lID0gYHN0YXQtcGlsbC12YWwgJHtwcmVzQXllcyA+PSA2NyA/ICdjLWdvb2QnIDogcHJlc0F5ZXMgPj0gNTEgPyAnYy1wcmVzJyA6ICdjLWRhbmdlcid9YDtcblxuICAgIGNvbnN0IHN0YW5jZUVsID0gJCgncHJlcy1zdGFuY2UtdmFsJyk7XG4gICAgaWYgKHNpZ25zKSB7XG4gICAgICBzdGFuY2VFbC50ZXh0Q29udGVudCA9ICdXSUxMIFNJR04nO1xuICAgICAgc3RhbmNlRWwuY2xhc3NOYW1lID0gJ3N0YXQtcGlsbC12YWwgYy1nb29kJztcbiAgICB9IGVsc2UgaWYgKHByZXNBeWVzID49IDY3KSB7XG4gICAgICBzdGFuY2VFbC50ZXh0Q29udGVudCA9ICdPVkVSUklERSc7XG4gICAgICBzdGFuY2VFbC5jbGFzc05hbWUgPSAnc3RhdC1waWxsLXZhbCBjLWdvb2QnO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGFuY2VFbC50ZXh0Q29udGVudCA9ICdWRVRPIFJJU0snO1xuICAgICAgc3RhbmNlRWwuY2xhc3NOYW1lID0gJ3N0YXQtcGlsbC12YWwgYy1kYW5nZXInO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyUHJlc1BhcnR5QmFyKCk7XG5cbiAgICBjb25zdCBwcmVzVm90ZUJ0biA9ICQoJ2J0bi1wcmVzLXZvdGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBwcmVzQW1lbmRCdG4gPSAkKCdidG4tcHJlcy1hbWVuZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IHByZXNFb0J0biA9ICQoJ2J0bi1wcmVzLWVvJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3QgcHJlc0RvbmUgPSBzLnByZXMucmVzb2x2ZWRUaGlzUXVhcnRlcjtcblxuICAgIHByZXNWb3RlQnRuLmRpc2FibGVkID0gcHJlc0RvbmU7XG4gICAgcHJlc0FtZW5kQnRuLmRpc2FibGVkID0gcHJlc0RvbmU7XG4gICAgcHJlc0VvQnRuLmRpc2FibGVkID0gcHJlc0RvbmU7XG5cbiAgICAkKCdzdWItcHJlcy12b3RlJykudGV4dENvbnRlbnQgPVxuICAgICAgcHJlc0F5ZXMgPCA1MVxuICAgICAgICA/IGBGYWlscyAoJHtwcmVzQXllc30vNTEgQXllKWBcbiAgICAgICAgOiBzaWduc1xuICAgICAgICA/IGBTaWduICgrJHtiaWxsLmVjb25Cb29zdH0lIGVjb24pYFxuICAgICAgICA6IHByZXNBeWVzID49IDY3XG4gICAgICAgID8gYDIvMyBPdmVycmlkZSAoKyR7YmlsbC5lY29uQm9vc3R9JSlgXG4gICAgICAgIDogYFZldG9lZCAoJHtwcmVzQXllc30vNjcgQXllKWA7XG4gICAgJCgnc3ViLXByZXMtYW1lbmQnKS50ZXh0Q29udGVudCA9IGAke2FtZW5kZWRBeWVzfSBBeWUgXHUwMEI3ICske01hdGgucm91bmQoYmlsbC5lY29uQm9vc3QgKiAwLjYpfSUgZWNvbmA7XG5cbiAgICBjb25zdCBwcmVzU3RhbXAgPSAkKCdwcmVzLXN0YW1wJyk7XG4gICAgY29uc3QgcHJlc05vdGUgPSAkKCdwcmVzLW91dGNvbWUtbm90ZScpO1xuICAgIGlmIChzLnByZXMubGFzdE91dGNvbWUpIHtcbiAgICAgIHByZXNTdGFtcC50ZXh0Q29udGVudCA9IHMucHJlcy5sYXN0T3V0Y29tZS5zdGFtcDtcbiAgICAgIHByZXNTdGFtcC5jbGFzc05hbWUgPSBgc3RhbXAtb3ZlcmxheSAke3MucHJlcy5sYXN0T3V0Y29tZS5zdGFtcENsYXNzfWA7XG4gICAgICBwcmVzTm90ZS50ZXh0Q29udGVudCA9IHMucHJlcy5sYXN0T3V0Y29tZS5ub3RlO1xuICAgICAgcHJlc05vdGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHByZXNTdGFtcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHByZXNOb3RlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGFybFBhcnR5QmFyKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhciA9ICQoJ3BhcmwtcGFydHktYmFyJyk7XG4gICAgYmFyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcCBvZiBQQVJUSUVTKSB7XG4gICAgICBjb25zdCBpbkNvYWxpdGlvbiA9IHRoaXMuc3RhdGUucGFybC5jb2FsaXRpb25bcC5pZF07XG4gICAgICBjb25zdCBzZWF0cyA9IHRoaXMuc3RhdGUucGFybC5zZWF0c1twLmlkXTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgcGFydHktY2hpcCAke2luQ29hbGl0aW9uID8gJ2luLWNvYWxpdGlvbicgOiAnJ31gO1xuICAgICAgYnRuLnN0eWxlLnNldFByb3BlcnR5KCctLXBhcnR5LWNvbG9yJywgcC5jb2xvcik7XG4gICAgICBidG4uZGlzYWJsZWQgPSB0aGlzLnN0YXRlLnBhcmwucmVzb2x2ZWRUaGlzUXVhcnRlcjtcbiAgICAgIGJ0bi50aXRsZSA9IGAke3AubmFtZX0gKCR7cC50YWdsaW5lfSkgXHUyMDE0IENsaWNrIHRvIHRvZ2dsZSBjb2FsaXRpb25gO1xuICAgICAgYnRuLmlubmVySFRNTCA9XG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBhcnR5LWNoaXAtdG9wXCI+PHNwYW4gY2xhc3M9XCJwYXJ0eS1kb3RcIj48L3NwYW4+JHtwLnNob3J0TmFtZX08L3NwYW4+YCArXG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBhcnR5LXNlYXRzXCI+JHtzZWF0c308L3NwYW4+YCArXG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBhcnR5LXRhZ1wiPiR7aW5Db2FsaXRpb24gPyAnSU4gR09WJyA6ICdPUFAnfTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAodG9nZ2xlQ29hbGl0aW9uUGFydHkodGhpcy5zdGF0ZSwgcC5pZCkpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBiYXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclByZXNQYXJ0eUJhcigpOiB2b2lkIHtcbiAgICBjb25zdCBiYXIgPSAkKCdwcmVzLXBhcnR5LWJhcicpO1xuICAgIGJhci5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBheWVzQnlQYXJ0eSA9IGdldFByZXNQYXJ0eUF5ZVNlYXRzKHRoaXMuc3RhdGUsIGZhbHNlKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgUEFSVElFUykge1xuICAgICAgY29uc3Qgc2VhdHMgPSB0aGlzLnN0YXRlLnByZXMuc2VhdHNbcC5pZF07XG4gICAgICBjb25zdCBheWVzID0gYXllc0J5UGFydHlbcC5pZF07XG4gICAgICBjb25zdCBtb3N0bHlBeWUgPSBheWVzID49IE1hdGguY2VpbChzZWF0cyAqIDAuNSk7XG4gICAgICBjb25zdCBpc1ByZXNQYXJ0eSA9IHAuaWQgPT09IHRoaXMuc3RhdGUucHJlcy5wcmVzaWRlbnRQYXJ0eTtcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9IGBwYXJ0eS1jaGlwIHJlYWRvbmx5ICR7bW9zdGx5QXllID8gJ3ZvdGluZy1heWUnIDogJ3ZvdGluZy1uYXknfWA7XG4gICAgICBkaXYuc3R5bGUuc2V0UHJvcGVydHkoJy0tcGFydHktY29sb3InLCBwLmNvbG9yKTtcbiAgICAgIGRpdi50aXRsZSA9IGAke3AubmFtZX06ICR7YXllc30vJHtzZWF0c30gdm90aW5nIEF5ZSR7aXNQcmVzUGFydHkgPyAnIChQcmVzaWRlbnRcXCdzIFBhcnR5KScgOiAnJ31gO1xuICAgICAgZGl2LmlubmVySFRNTCA9XG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBhcnR5LWNoaXAtdG9wXCI+PHNwYW4gY2xhc3M9XCJwYXJ0eS1kb3RcIj48L3NwYW4+JHtwLnNob3J0TmFtZX08L3NwYW4+YCArXG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBhcnR5LXNlYXRzXCI+JHtheWVzfS8ke3NlYXRzfTwvc3Bhbj5gICtcbiAgICAgICAgYDxzcGFuIGNsYXNzPVwicGFydHktdGFnXCI+JHtpc1ByZXNQYXJ0eSA/ICdcdTI2MDUgRVhFQycgOiBtb3N0bHlBeWUgPyAnQVlFJyA6ICdOQVknfTwvc3Bhbj5gO1xuICAgICAgYmFyLmFwcGVuZENoaWxkKGRpdik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSZXBvcnRNb2RhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBzdW1tYXJ5ID0gYnVpbGRDb21wYXJhdGl2ZVN1bW1hcnkocyk7XG4gICAgJCgncmVwb3J0LWhlYWRsaW5lJykudGV4dENvbnRlbnQgPSBzdW1tYXJ5LmhlYWRsaW5lO1xuICAgICQoJ3JlcG9ydC12ZXJkaWN0JykudGV4dENvbnRlbnQgPSBzdW1tYXJ5LnZlcmRpY3Q7XG4gICAgJCgncmVwb3J0LXRha2Vhd2F5JykudGV4dENvbnRlbnQgPSBzdW1tYXJ5LnRha2Vhd2F5O1xuXG4gICAgY29uc3Qgcm93czogQXJyYXk8W3N0cmluZywgc3RyaW5nLCBzdHJpbmddPiA9IFtcbiAgICAgIFsnTWV0cmljJywgJ1BhcmxpYW1lbnRhcnknLCAnUHJlc2lkZW50aWFsJ10sXG4gICAgICBbJ0ZpbmFsIEVjb25vbXkgSGVhbHRoJywgYCR7cy5wYXJsLmVjb25vbXl9JWAsIGAke3MucHJlcy5lY29ub215fSVgXSxcbiAgICAgIFsnQ3Jpc2lzIEJpbGxzIFBhc3NlZCcsIGAke3MucGFybC5iaWxsc1Bhc3NlZH0gLyAke3MubWF4UXVhcnRlcnN9YCwgYCR7cy5wcmVzLmJpbGxzUGFzc2VkfSAvICR7cy5tYXhRdWFydGVyc31gXSxcbiAgICAgIFsnRGVhZGxvY2sgUXVhcnRlcnMnLCBgJHtzLnBhcmwuZGVhZGxvY2tUdXJuc31gLCBgJHtzLnByZXMuZGVhZGxvY2tUdXJuc31gXSxcbiAgICAgIFtcbiAgICAgICAgJ0luc3RhYmlsaXR5IC8gQ2hlY2tzJyxcbiAgICAgICAgYCR7cy5wYXJsLmNvbGxhcHNlc30gU25hcCBFbGVjdGlvbiR7cy5wYXJsLmNvbGxhcHNlcyA9PT0gMSA/ICcnIDogJ3MnfWAsXG4gICAgICAgIGAke3MucHJlcy52ZXRvZXN9IFZldG8ke3MucHJlcy52ZXRvZXMgPT09IDEgPyAnJyA6ICdlcyd9ICgke3MucHJlcy52ZXRvZXNPdmVycmlkZGVufSBPdmVycmlkZGVuKWAsXG4gICAgICBdLFxuICAgICAgWydGaW5hbCBTdGFiaWxpdHkgLyBUZXJtJywgYCR7cy5wYXJsLmNvbmZpZGVuY2V9JSBDb25maWRlbmNlYCwgYCR7cy5wcmVzLnRlcm1SZW1haW5pbmd9IFF0cnMgTGVmdCAoRml4ZWQpYF0sXG4gICAgXTtcblxuICAgIGNvbnN0IHRhYmxlID0gJCgncmVwb3J0LXRhYmxlJyk7XG4gICAgdGFibGUuaW5uZXJIVE1MID0gJyc7XG4gICAgcm93cy5mb3JFYWNoKChyb3csIHJJZHgpID0+IHtcbiAgICAgIHJvdy5mb3JFYWNoKChjZWxsLCBjSWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBpZiAocklkeCA9PT0gMCkge1xuICAgICAgICAgIGRpdi5jbGFzc05hbWUgPSBgcnQtY2VsbCBydC1oZWFkICR7Y0lkeCA9PT0gMSA/ICdjLXBhcmwnIDogY0lkeCA9PT0gMiA/ICdjLXByZXMnIDogJyd9YDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBkaXYuY2xhc3NOYW1lID0gYHJ0LWNlbGwgJHtjSWR4ID09PSAwID8gJ3J0LWxhYmVsJyA6IGNJZHggPT09IDEgPyAnYy1wYXJsJyA6ICdjLXByZXMnfWA7XG4gICAgICAgIH1cbiAgICAgICAgZGl2LnRleHRDb250ZW50ID0gY2VsbDtcbiAgICAgICAgdGFibGUuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENpdmljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEFtYmllbnRCZ0NhbnZhcyB9IGZyb20gJy4vY2FudmFzUmVuZGVyZXInO1xuaW1wb3J0IHsgY3JlYXRlSW5pdGlhbFN0YXRlIH0gZnJvbSAnLi9zaW0nO1xuaW1wb3J0IHsgR2FtZVN0YXRlLCBTYXZlZFByb2dyZXNzIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY29hbGl0aW9uX3ZzX3ZldG9fcHJvZ3Jlc3NfdjEnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBPRkwgZm9udHMgdG8gbG9hZCBiZWZvcmUgZHJhd2luZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA0MDApKSxcbiAgICBdKTtcbiAgfVxuXG4gIGxldCBzdGF0ZTogR2FtZVN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IENpdmljQXVkaW8oKTtcbiAgY29uc3QgYmdDYW52YXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgYmdDYW52YXMgPSBuZXcgQW1iaWVudEJnQ2FudmFzKGJnQ2FudmFzRWwpO1xuXG4gIGxldCBzYXZlZDogU2F2ZWRQcm9ncmVzcyA9IHsgYmVzdEF2Z0Vjb25vbXk6IDAsIHJ1bnNDb21wbGV0ZWQ6IDAgfTtcblxuICBjb25zdCBoYW5kbGVTYXZlUHJvZ3Jlc3MgPSAoYXZnRWNvbjogbnVtYmVyKSA9PiB7XG4gICAgc2F2ZWQgPSB7XG4gICAgICBiZXN0QXZnRWNvbm9teTogTWF0aC5tYXgoc2F2ZWQuYmVzdEF2Z0Vjb25vbXksIGF2Z0Vjb24pLFxuICAgICAgcnVuc0NvbXBsZXRlZDogc2F2ZWQucnVuc0NvbXBsZXRlZCArIDEsXG4gICAgfTtcbiAgICB1aS5zZXRTYXZlZFByb2dyZXNzKHNhdmVkKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2F2ZWQpO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZVJlc2V0U3RhdGUgPSAoKTogR2FtZVN0YXRlID0+IHtcbiAgICBzdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzdGF0ZTtcbiAgICB9XG4gICAgcmV0dXJuIHN0YXRlO1xuICB9O1xuXG4gIGNvbnN0IHVpID0gbmV3IEdhbWVVSShzdGF0ZSwgYXVkaW8sIGJnQ2FudmFzLCBoYW5kbGVTYXZlUHJvZ3Jlc3MsIGhhbmRsZVJlc2V0U3RhdGUpO1xuXG4gIC8vIEh5ZHJhdGUgc2F2ZWQgcHJvZ3Jlc3MgYXN5bmNocm9ub3VzbHlcbiAgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCBzYXZlZCkudGhlbigobG9hZGVkKSA9PiB7XG4gICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkLmJlc3RBdmdFY29ub215ID09PSAnbnVtYmVyJykge1xuICAgICAgc2F2ZWQgPSBsb2FkZWQ7XG4gICAgICB1aS5zZXRTYXZlZFByb2dyZXNzKHNhdmVkKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIFJlc3BvbnNpdmUgdmlld3BvcnQgcmVzaXplIGhhbmRsaW5nXG4gIGNvbnN0IG9uUmVzaXplID0gKCkgPT4gdWkuaGFuZGxlUmVzaXplKCk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgLy8gTWFpbiA2MCBGUFMgYW5pbWF0aW9uIGxvb3BcbiAgbGV0IHBhdXNlZCA9IGZhbHNlO1xuICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG5cbiAgY29uc3Qgc3RlcCA9IChkdDogbnVtYmVyKSA9PiB7XG4gICAgdWkucG9sbEdhbWVwYWQoKTtcbiAgICB1aS5yZW5kZXJDYW52YXNlcyhkdCk7XG4gIH07XG5cbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUcykgLyAxMDAwKSk7XG4gICAgbGFzdFRzID0gbm93O1xuICAgIGlmICghcGF1c2VkKSB7XG4gICAgICBzdGVwKGR0KTtcbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGUsXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RlcChkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICAgIGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICB1aS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHJlc2V0KCkge1xuICAgICAgdWkucmVzZXRHYW1lKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJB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USxtQkFBbUI7QUFDM0IsVUFBSSxPQUFPLE1BQU07QUFDZixlQUFPLEtBQUssUUFBUTtBQUFBLE1BQ3RCO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFFQSxVQUFNLEtBQUssSUFBSSxPQUFPLE9BQU8sT0FBTyxVQUFVLG9CQUFvQixnQkFBZ0I7QUFHbEYsY0FBeUIsVUFBVSxLQUFLLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDekQsVUFBSSxVQUFVLE9BQU8sT0FBTyxtQkFBbUIsVUFBVTtBQUN2RCxnQkFBUTtBQUNSLFdBQUcsaUJBQWlCLEtBQUs7QUFBQSxNQUMzQjtBQUFBLElBQ0YsQ0FBQztBQUdELFVBQU0sV0FBVyxNQUFNLEdBQUcsYUFBYTtBQUN2QyxXQUFPLGlCQUFpQixVQUFVLFFBQVE7QUFHMUMsUUFBSSxTQUFTO0FBQ2IsUUFBSSxTQUFTLFlBQVksSUFBSTtBQUU3QixVQUFNLE9BQU8sQ0FBQyxPQUFlO0FBQzNCLFNBQUcsWUFBWTtBQUNmLFNBQUcsZUFBZSxFQUFFO0FBQUEsSUFDdEI7QUFFQSxVQUFNLE9BQU8sQ0FBQyxRQUFnQjtBQUM1QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxVQUFVLEdBQUksQ0FBQztBQUM1RCxlQUFTO0FBQ1QsVUFBSSxDQUFDLFFBQVE7QUFDWCxhQUFLLEVBQUU7QUFBQSxNQUNUO0FBQ0EsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUNBLDBCQUFzQixJQUFJO0FBRzFCLFdBQU8sT0FBTztBQUFBLE1BQ1o7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZUFBSyxFQUFFO0FBQUEsUUFDVDtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixpQkFBUztBQUFBLE1BQ1g7QUFBQSxNQUNBLFNBQVM7QUFDUCxpQkFBUztBQUNULGlCQUFTLFlBQVksSUFBSTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQ04sV0FBRyxVQUFVO0FBQUEsTUFDZjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFdBQUcsVUFBVTtBQUFBLE1BQ2Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiZGVsdGEiXQp9Cg==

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
  var CommandAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "pathogen_policy_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStart() {
      await this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm: "assets/audio/bgm_command.mp3",
          click: "assets/audio/sfx_click.wav",
          policy_up: "assets/audio/sfx_policy_up.wav",
          policy_down: "assets/audio/sfx_policy_down.wav",
          alert: "assets/audio/sfx_alert.wav",
          variant: "assets/audio/sfx_variant.wav",
          icu_warn: "assets/audio/sfx_icu_warn.wav",
          win: "assets/audio/sfx_win.wav",
          lose: "assets/audio/sfx_lose.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key) {
      if (!this.loaded) return;
      this.manager.playSfx(key);
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/sim/config.ts
  var SIM_CONFIG = {
    maxDays: 90,
    daysPerRealSecondAt1x: 1.5,
    // ~60 real seconds for a full 90-day outbreak at 1x
    subStepDays: 0.05,
    initialBaseR0: 2.55,
    variantBaseR0: 3.75,
    variantTriggerDay: 30,
    recoveryRatePerDay: 1 / 7.5,
    // 7.5-day mean infectious period
    baseHospRate: 0.052,
    // fraction of active infections requiring ICU beds
    hospLagRate: 0.32,
    // smoothing rate toward target hospitalizations
    icuCapacity: 1200,
    // citywide ICU bed threshold
    overloadDaysToCollapse: 9.5,
    // cumulative ICU-overload days before healthcare collapse
    overloadRecoveryPerDay: 0.35,
    initialTrust: 78,
    initialSupply: 82,
    commuterCoupling: 0.16
  };
  var DISTRICTS = [
    {
      id: "westbrook",
      name: "Westbrook Industrial",
      role: "Logistics & Supply Hub",
      population: 15e4,
      densityFactor: 0.96,
      center: { x: 0.25, y: 0.23 },
      polygon: [
        { x: 0.07, y: 0.05 },
        { x: 0.36, y: 0.06 },
        { x: 0.39, y: 0.34 },
        { x: 0.26, y: 0.39 },
        { x: 0.08, y: 0.25 }
      ],
      neighbors: ["university", "harbor", "midtown"]
    },
    {
      id: "university",
      name: "University Heights",
      role: "Campus & Research Sector",
      population: 16e4,
      densityFactor: 1.12,
      center: { x: 0.52, y: 0.25 },
      polygon: [
        { x: 0.38, y: 0.06 },
        { x: 0.67, y: 0.06 },
        { x: 0.68, y: 0.43 },
        { x: 0.42, y: 0.44 },
        { x: 0.39, y: 0.34 }
      ],
      neighbors: ["westbrook", "eastside", "midtown"]
    },
    {
      id: "eastside",
      name: "Eastside Commons",
      role: "Dense Residential Ward",
      population: 2e5,
      densityFactor: 1.08,
      center: { x: 0.81, y: 0.29 },
      polygon: [
        { x: 0.69, y: 0.06 },
        { x: 0.94, y: 0.09 },
        { x: 0.93, y: 0.45 },
        { x: 0.72, y: 0.46 },
        { x: 0.69, y: 0.36 }
      ],
      neighbors: ["university", "civic"]
    },
    {
      id: "harbor",
      name: "Harbor Ward",
      role: "Maritime Port & Trade",
      population: 14e4,
      densityFactor: 0.94,
      center: { x: 0.23, y: 0.64 },
      polygon: [
        { x: 0.09, y: 0.37 },
        { x: 0.34, y: 0.5 },
        { x: 0.39, y: 0.86 },
        { x: 0.21, y: 0.86 },
        { x: 0.11, y: 0.68 }
      ],
      neighbors: ["westbrook", "midtown"]
    },
    {
      id: "midtown",
      name: "Midtown Core",
      role: "Transit & Commercial Hub",
      population: 22e4,
      densityFactor: 1.24,
      center: { x: 0.56, y: 0.69 },
      polygon: [
        { x: 0.37, y: 0.52 },
        { x: 0.68, y: 0.51 },
        { x: 0.71, y: 0.88 },
        { x: 0.4, y: 0.89 }
      ],
      neighbors: ["westbrook", "university", "harbor", "civic"]
    },
    {
      id: "civic",
      name: "Civic Center",
      role: "Main ICU & Gov Complex",
      population: 13e4,
      densityFactor: 0.92,
      center: { x: 0.83, y: 0.67 },
      polygon: [
        { x: 0.72, y: 0.5 },
        { x: 0.94, y: 0.48 },
        { x: 0.94, y: 0.87 },
        { x: 0.72, y: 0.87 }
      ],
      neighbors: ["eastside", "midtown"],
      isMedicalHub: true
    }
  ];
  var POLICIES = {
    vaccination: {
      key: "vaccination",
      name: "Vaccination Drives",
      subtitle: "Builds durable herd immunity (S \u2192 R)",
      icon: "VAX",
      levels: [
        {
          level: 0,
          shortLabel: "Off",
          effectSummary: "0% daily uptake",
          rtMultiplier: 1,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0,
          supplyDeltaPerDay: 0.25
        },
        {
          level: 1,
          shortLabel: "Clinics",
          effectSummary: "+0.45%/d immune",
          rtMultiplier: 0.98,
          vaxDailyRate: 45e-4,
          trustDeltaPerDay: 0.12,
          supplyDeltaPerDay: -0.18
        },
        {
          level: 2,
          shortLabel: "Mobile",
          effectSummary: "+0.95%/d immune",
          rtMultiplier: 0.95,
          vaxDailyRate: 95e-4,
          trustDeltaPerDay: 0.2,
          supplyDeltaPerDay: -0.42
        },
        {
          level: 3,
          shortLabel: "Mass Surge",
          effectSummary: "+1.55%/d immune",
          rtMultiplier: 0.92,
          vaxDailyRate: 0.0155,
          trustDeltaPerDay: 0.15,
          supplyDeltaPerDay: -0.78
        }
      ]
    },
    ventilation: {
      key: "ventilation",
      name: "Ventilation Upgrades",
      subtitle: "HEPA & airflow cuts indoor transmission",
      icon: "AIR",
      levels: [
        {
          level: 0,
          shortLabel: "Baseline",
          effectSummary: "Rt \xD71.00",
          rtMultiplier: 1,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0,
          supplyDeltaPerDay: 0.2
        },
        {
          level: 1,
          shortLabel: "Schools",
          effectSummary: "Rt \xD70.90",
          rtMultiplier: 0.9,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.1,
          supplyDeltaPerDay: -0.22
        },
        {
          level: 2,
          shortLabel: "Transit",
          effectSummary: "Rt \xD70.80",
          rtMultiplier: 0.8,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.14,
          supplyDeltaPerDay: -0.48
        },
        {
          level: 3,
          shortLabel: "City HEPA",
          effectSummary: "Rt \xD70.71",
          rtMultiplier: 0.71,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.18,
          supplyDeltaPerDay: -0.82
        }
      ]
    },
    testing: {
      key: "testing",
      name: "Testing & Tracing",
      subtitle: "Rapid isolation cuts active spread",
      icon: "LAB",
      levels: [
        {
          level: 0,
          shortLabel: "Passive",
          effectSummary: "Rt \xD71.00",
          rtMultiplier: 1,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0,
          supplyDeltaPerDay: 0.18
        },
        {
          level: 1,
          shortLabel: "Targeted",
          effectSummary: "Rt \xD70.88",
          rtMultiplier: 0.88,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.06,
          supplyDeltaPerDay: -0.24
        },
        {
          level: 2,
          shortLabel: "Rapid Hubs",
          effectSummary: "Rt \xD70.76",
          rtMultiplier: 0.76,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.08,
          supplyDeltaPerDay: -0.52
        },
        {
          level: 3,
          shortLabel: "Full Trace",
          effectSummary: "Rt \xD70.65",
          rtMultiplier: 0.65,
          vaxDailyRate: 0,
          trustDeltaPerDay: -0.05,
          supplyDeltaPerDay: -0.88
        }
      ]
    },
    gathering: {
      key: "gathering",
      name: "Gathering Limits",
      subtitle: "Fast Rt brake; strains trust & economy",
      icon: "CAP",
      levels: [
        {
          level: 0,
          shortLabel: "Open",
          effectSummary: "Rt \xD71.00",
          rtMultiplier: 1,
          vaxDailyRate: 0,
          trustDeltaPerDay: 0.42,
          supplyDeltaPerDay: 0.65
        },
        {
          level: 1,
          shortLabel: "Advisory",
          effectSummary: "Rt \xD70.85",
          rtMultiplier: 0.85,
          vaxDailyRate: 0,
          trustDeltaPerDay: -0.08,
          supplyDeltaPerDay: 0.15
        },
        {
          level: 2,
          shortLabel: "50% Caps",
          effectSummary: "Rt \xD70.68",
          rtMultiplier: 0.68,
          vaxDailyRate: 0,
          trustDeltaPerDay: -0.68,
          supplyDeltaPerDay: -0.55
        },
        {
          level: 3,
          shortLabel: "Curfew",
          effectSummary: "Rt \xD70.52",
          rtMultiplier: 0.52,
          vaxDailyRate: 0,
          trustDeltaPerDay: -1.45,
          supplyDeltaPerDay: -1.25
        }
      ]
    }
  };
  var POLICY_ORDER = ["vaccination", "ventilation", "testing", "gathering"];

  // src/render/mapRenderer.ts
  var CityMapRenderer = class {
    canvas;
    ctx;
    bgImage;
    bgReady = false;
    width = 640;
    height = 360;
    dpr = 1;
    transform = { ox: 0, oy: 0, w: 640, h: 360 };
    animTime = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D map context");
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/backgrounds/city_map_base.png";
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const imgAspect = 2;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let ox = 0;
      let oy = 0;
      if (viewAspect > imgAspect) {
        drawW = this.width;
        drawH = this.width / imgAspect;
        oy = (this.height - drawH) * 0.5;
      } else {
        drawH = this.height;
        drawW = this.height * imgAspect;
        ox = (this.width - drawW) * 0.5;
      }
      this.transform = { ox, oy, w: drawW, h: drawH };
    }
    toScreen(p) {
      return {
        x: this.transform.ox + p.x * this.transform.w,
        y: this.transform.oy + p.y * this.transform.h
      };
    }
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const cfg of DISTRICTS) {
        const poly = cfg.polygon.map((p) => this.toScreen(p));
        if (this.pointInPoly(x, y, poly)) {
          return cfg.id;
        }
      }
      let bestId = null;
      let bestDist = 72;
      for (const cfg of DISTRICTS) {
        const c = this.toScreen(cfg.center);
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < bestDist) {
          bestDist = d;
          bestId = cfg.id;
        }
      }
      return bestId;
    }
    pointInPoly(x, y, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x;
        const yi = poly[i].y;
        const xj = poly[j].x;
        const yj = poly[j].y;
        const intersect = yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi + 1e-5) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    }
    render(snapshot, dtSeconds) {
      this.animTime += dtSeconds;
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      if (W < 2 || H < 2) return;
      ctx.clearRect(0, 0, W, H);
      if (this.bgReady) {
        ctx.drawImage(this.bgImage, this.transform.ox, this.transform.oy, this.transform.w, this.transform.h);
        ctx.fillStyle = "rgba(7, 13, 24, 0.34)";
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = "#091221";
        ctx.fillRect(0, 0, W, H);
      }
      const sweepX = (this.animTime * 0.14 % 1.35 - 0.15) * W;
      const sweepGrad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 18, 0);
      sweepGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      sweepGrad.addColorStop(0.85, "rgba(34, 211, 238, 0.055)");
      sweepGrad.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, W, H);
      const byId = /* @__PURE__ */ new Map();
      for (const d of snapshot.districts) byId.set(d.id, d);
      for (const cfg of DISTRICTS) {
        const st = byId.get(cfg.id);
        if (!st) continue;
        const infPct = st.infected / st.population * 100;
        const selected = snapshot.selectedDistrictId === cfg.id && snapshot.screen !== "title";
        const color = this.infectionColor(infPct);
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (2.2 + Math.min(4, infPct * 1.1)) + cfg.center.x * 7);
        const fillAlpha = Math.min(0.46, 0.12 + infPct * 0.085 + pulse * Math.min(0.11, infPct * 0.025));
        const poly = cfg.polygon.map((p) => this.toScreen(p));
        ctx.beginPath();
        poly.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${fillAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.lineWidth = selected ? 2.4 : 1.25;
        ctx.strokeStyle = selected ? "#38bdf8" : `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.min(0.85, 0.35 + infPct * 0.14).toFixed(3)})`;
        ctx.stroke();
      }
      const drawnPairs = /* @__PURE__ */ new Set();
      for (const cfg of DISTRICTS) {
        const a = this.toScreen(cfg.center);
        const stA = byId.get(cfg.id);
        for (const nid of cfg.neighbors) {
          const key = cfg.id < nid ? `${cfg.id}_${nid}` : `${nid}_${cfg.id}`;
          if (drawnPairs.has(key)) continue;
          drawnPairs.add(key);
          const nCfg = DISTRICTS.find((d) => d.id === nid);
          const stB = byId.get(nid);
          if (!nCfg || !stA || !stB) continue;
          const b = this.toScreen(nCfg.center);
          const avgInfPct = (stA.infected / stA.population + stB.infected / stB.population) * 50;
          const col = this.infectionColor(avgInfPct);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.28)`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          const t = (this.animTime * (0.35 + snapshot.speed * 0.08) + cfg.center.x * 2.1) % 1;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.85)`;
          ctx.fill();
        }
      }
      const compact = W < 540;
      for (const cfg of DISTRICTS) {
        const st = byId.get(cfg.id);
        if (!st) continue;
        const c = this.toScreen(cfg.center);
        const infPct = st.infected / st.population * 100;
        const col = this.infectionColor(infPct);
        const selected = snapshot.selectedDistrictId === cfg.id && snapshot.screen !== "title";
        const phase = (this.animTime * (0.65 + Math.min(1.4, infPct * 0.35)) + cfg.center.y * 3) % 1;
        const maxR = (compact ? 22 : 34) + Math.min(24, infPct * 7);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 6 + phase * maxR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${((1 - phase) * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, selected ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${col.r}, ${col.g}, ${col.b})`;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = selected ? "#ffffff" : "#08101e";
        ctx.stroke();
        const shortName = compact ? cfg.name.split(" ")[0] : cfg.name;
        const statStr = `${infPct.toFixed(1)}% INF`;
        const tagStr = st.disruptionTag;
        ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 11px "Chakra Petch", sans-serif';
        const nameW = ctx.measureText(shortName).width;
        ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
        const statW = ctx.measureText(statStr).width;
        const chipW = Math.max(nameW, statW) + 16;
        const chipH = tagStr ? compact ? 40 : 44 : compact ? 29 : 33;
        let bx = c.x - chipW * 0.5;
        let by = c.y + 10;
        bx = Math.max(8, Math.min(W - chipW - 8, bx));
        by = Math.max(8, Math.min(H - chipH - 8, by));
        ctx.fillStyle = selected ? "rgba(12, 26, 46, 0.94)" : "rgba(8, 16, 30, 0.84)";
        this.roundRect(ctx, bx, by, chipW, chipH, 6);
        ctx.fill();
        ctx.lineWidth = selected ? 1.6 : 1;
        ctx.strokeStyle = selected ? "#38bdf8" : `rgba(${col.r}, ${col.g}, ${col.b}, 0.55)`;
        ctx.stroke();
        ctx.fillStyle = "#e2e8f0";
        ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 11px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(shortName, bx + chipW * 0.5, by + 4);
        ctx.fillStyle = `rgb(${col.r}, ${col.g}, ${col.b})`;
        ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 10.5px "Space Mono", monospace';
        ctx.fillText(statStr, bx + chipW * 0.5, by + (compact ? 16 : 18));
        if (tagStr) {
          ctx.fillStyle = "#fbbf24";
          ctx.font = '700 8.5px "Space Mono", monospace';
          ctx.fillText(`! ${tagStr}`, bx + chipW * 0.5, by + (compact ? 28 : 31));
        }
        if (cfg.isMedicalHub) {
          ctx.fillStyle = "#38bdf8";
          ctx.font = '700 9px "Space Mono", monospace';
          ctx.fillText("+ ICU HUB", c.x, c.y - 18);
        }
      }
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(4, 9, 18, 0.45)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }
    infectionColor(infPct) {
      if (infPct < 0.7) {
        return { r: 34, g: 211, b: 238 };
      }
      if (infPct < 2) {
        const t2 = (infPct - 0.7) / 1.3;
        return {
          r: Math.round(34 + (245 - 34) * t2),
          g: Math.round(211 + (158 - 211) * t2),
          b: Math.round(238 + (11 - 238) * t2)
        };
      }
      const t = Math.min(1, (infPct - 2) / 2.2);
      return {
        r: Math.round(245 + (244 - 245) * t),
        g: Math.round(158 + (63 - 158) * t),
        b: Math.round(11 + (94 - 11) * t)
      };
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/render/chartRenderer.ts
  var EpidemicChartRenderer = class {
    canvas;
    ctx;
    width = 500;
    height = 180;
    dpr = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D chart context");
      this.ctx = ctx;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    render(snapshot) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      if (W < 2 || H < 2) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#081120";
      ctx.fillRect(0, 0, W, H);
      const compact = H < 140 || W < 360;
      const padL = compact ? 38 : 46;
      const padR = compact ? 12 : 16;
      const padT = compact ? 18 : 22;
      const padB = compact ? 20 : 24;
      const plotW = Math.max(20, W - padL - padR);
      const plotH = Math.max(20, H - padT - padB);
      let maxHospSeen = snapshot.icuCapacity * 1.45;
      for (const pt of snapshot.history) {
        if (pt.hospitalized * 1.15 > maxHospSeen) {
          maxHospSeen = pt.hospitalized * 1.15;
        }
      }
      const maxY = Math.ceil(maxHospSeen / 200) * 200;
      const xOfDay = (d) => padL + d / snapshot.maxDays * plotW;
      const yOfHosp = (h) => padT + plotH - Math.min(h, maxY) / maxY * plotH;
      const icuY = yOfHosp(snapshot.icuCapacity);
      const dangerGrad = ctx.createLinearGradient(0, padT, 0, icuY);
      dangerGrad.addColorStop(0, "rgba(244, 63, 94, 0.24)");
      dangerGrad.addColorStop(1, "rgba(244, 63, 94, 0.06)");
      ctx.fillStyle = dangerGrad;
      ctx.fillRect(padL, padT, plotW, Math.max(0, icuY - padT));
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      const yTicks = [0, Math.round(maxY * 0.5), maxY];
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const val of yTicks) {
        const y = yOfHosp(val);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        ctx.fillText(val >= 1e3 ? `${(val / 1e3).toFixed(1)}k` : `${val}`, padL - 6, y);
      }
      const xTicks = [0, 30, 60, 90];
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const d of xTicks) {
        const x = xOfDay(d);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
        ctx.fillText(`D${d}`, x, padT + plotH + 5);
      }
      if (snapshot.variantDay !== null) {
        const vx = xOfDay(snapshot.variantDay);
        ctx.save();
        ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(vx, padT);
        ctx.lineTo(vx, padT + plotH);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#fbbf24";
        ctx.font = '700 9.5px "Space Mono", monospace';
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("VARIANT B.4", Math.min(vx + 4, padL + plotW - 72), padT + 3);
      }
      ctx.save();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, icuY);
      ctx.lineTo(padL + plotW, icuY);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fb7185";
      ctx.font = '700 9.5px "Space Mono", monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(`ICU CAP ${snapshot.icuCapacity}`, padL + plotW - 4, icuY - 3);
      const hist = snapshot.history;
      if (hist.length > 0) {
        const infMaxPct = Math.max(4.5, ...hist.map((p) => p.infectedPct * 1.15));
        const yOfInf = (pct) => padT + plotH - Math.min(pct, infMaxPct) / infMaxPct * plotH;
        ctx.beginPath();
        hist.forEach((pt, i) => {
          const x = xOfDay(pt.day);
          const y = yOfInf(pt.infectedPct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        const overCap = snapshot.hospitalized > snapshot.icuCapacity;
        const lineCol = overCap ? "#f43f5e" : "#22d3ee";
        ctx.beginPath();
        hist.forEach((pt, i) => {
          const x = xOfDay(pt.day);
          const y = yOfHosp(pt.hospitalized);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        const lastPt = hist[hist.length - 1];
        ctx.lineTo(xOfDay(lastPt.day), padT + plotH);
        ctx.lineTo(xOfDay(hist[0].day), padT + plotH);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        if (overCap) {
          areaGrad.addColorStop(0, "rgba(244, 63, 94, 0.42)");
          areaGrad.addColorStop(1, "rgba(244, 63, 94, 0.03)");
        } else {
          areaGrad.addColorStop(0, "rgba(34, 211, 238, 0.36)");
          areaGrad.addColorStop(1, "rgba(34, 211, 238, 0.03)");
        }
        ctx.fillStyle = areaGrad;
        ctx.fill();
        ctx.beginPath();
        hist.forEach((pt, i) => {
          const x = xOfDay(pt.day);
          const y = yOfHosp(pt.hospitalized);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        const lx = xOfDay(lastPt.day);
        const ly = yOfHosp(lastPt.hospitalized);
        ctx.beginPath();
        ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = lineCol;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "#22d3ee";
      ctx.fillText("\u2501 ICU BEDS", padL, 4);
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("\u2501 INFECTED %", padL + 84, 4);
    }
  };

  // src/sim/events.ts
  var VARIANT_EMERGENCE_EVENT = {
    id: "variant_b4",
    title: 'VARIANT B.4 "AETHER" DETECTED',
    category: "variant",
    severity: "critical",
    headline: "Genomic sequencing confirms a high-transmission respiratory sub-variant.",
    description: "Base transmission (R0) surges from 2.55 to 3.75 across all districts. Supply chains and public compliance will face heightened stress over the coming weeks.",
    districtId: "midtown",
    options: [
      {
        label: "Emergency Lab Surge",
        tradeoff: "-8 Supply | +4 Trust | Rt \xD70.92 for 12d",
        supplyDelta: -8,
        trustDelta: 4,
        addModifier: {
          label: "Variant Surge Labs",
          category: "mitigation",
          daysRemaining: 12,
          rtMult: 0.92
        }
      },
      {
        label: "Transparent Public Briefing",
        tradeoff: "+9 Trust | +2 Supply | Steady baseline",
        trustDelta: 9,
        supplyDelta: 2
      }
    ]
  };
  var CRISIS_POOL = [
    {
      id: "panic_buying",
      minDay: 33,
      requiresVariant: true,
      event: {
        id: "panic_buying",
        title: "PANIC BUYING & EMPTY SHELVES",
        category: "supply",
        severity: "warning",
        headline: "Retail shelves cleared in Eastside Commons after variant news.",
        description: "Erratic household stockpiling is disrupting grocery and pharmacy logistics, eroding public calm and citywide supply.",
        districtId: "eastside",
        options: [
          {
            label: "Open Emergency Supply Corridor",
            tradeoff: "-9 Supply | +6 Trust | Clears panic quickly",
            supplyDelta: -9,
            trustDelta: 6,
            addModifier: {
              label: "Supply Corridor Active",
              category: "mitigation",
              daysRemaining: 8,
              supplyPerDay: 0.6,
              districtId: "eastside",
              districtTag: "SUPPLY CORRIDOR"
            }
          },
          {
            label: "Enforce Purchase Limits",
            tradeoff: "+4 Supply | -7 Trust | Mild unrest (8d)",
            supplyDelta: 4,
            trustDelta: -7,
            addModifier: {
              label: "Empty Shelves / Rationing",
              category: "supply",
              daysRemaining: 8,
              trustPerDay: -0.35,
              districtId: "eastside",
              districtTag: "EMPTY SHELVES"
            }
          }
        ]
      }
    },
    {
      id: "testing_shortage",
      minDay: 37,
      requiresVariant: true,
      event: {
        id: "testing_shortage",
        title: "TESTING KIT SHORTAGE",
        category: "supply",
        severity: "critical",
        headline: "Reagent backlog hits municipal testing hubs.",
        description: "Rapid antigen and PCR testing kits are running critically low. Without intervention, Testing & Tracing efficiency drops by 45% for 10 days.",
        districtId: "civic",
        options: [
          {
            label: "Priority Lab Reallocation",
            tradeoff: "-11 Supply | Keeps full Testing efficiency",
            supplyDelta: -11,
            trustDelta: 3
          },
          {
            label: "Symptom & Wastewater Triage",
            tradeoff: "Free | Testing \xD70.65 efficiency for 10d",
            addModifier: {
              label: "Testing Kit Shortage",
              category: "supply",
              daysRemaining: 10,
              testingMult: 0.65,
              districtId: "civic",
              districtTag: "KIT SHORTAGE"
            }
          }
        ]
      }
    },
    {
      id: "vaccine_delay",
      minDay: 42,
      requiresVariant: true,
      event: {
        id: "vaccine_delay",
        title: "VACCINE DELIVERY DELAY",
        category: "supply",
        severity: "warning",
        headline: "Cold-chain shipment stalled at Harbor Ward.",
        description: "Port congestion has delayed the next cold-chain vaccine batch. Immunization speed will stall unless expedited or re-scheduled.",
        districtId: "harbor",
        options: [
          {
            label: "Charter Air-Freight Resupply",
            tradeoff: "-10 Supply | +3 Trust | Full Vax speed",
            supplyDelta: -10,
            trustDelta: 3
          },
          {
            label: "Extend Dose Intervals",
            tradeoff: "-4 Trust | Vax speed \xD70.60 for 10d",
            trustDelta: -4,
            addModifier: {
              label: "Vaccine Delivery Delay",
              category: "supply",
              daysRemaining: 10,
              vaxMult: 0.6,
              districtId: "harbor",
              districtTag: "VAX DELAY"
            }
          }
        ]
      }
    },
    {
      id: "ppe_rationing",
      minDay: 48,
      requiresVariant: true,
      event: {
        id: "ppe_rationing",
        title: "PROTECTIVE GEAR RATIONING",
        category: "supply",
        severity: "critical",
        headline: "Hospital respirators and gowns below 7-day reserve.",
        description: "Protective gear rationing increases hospital staff fatigue and raises effective ICU burden unless industrial stockpiles are redirected.",
        districtId: "civic",
        options: [
          {
            label: "Requisition Industrial PPE",
            tradeoff: "-12 Supply | +5 Trust | Protects ICU ratio",
            supplyDelta: -12,
            trustDelta: 5
          },
          {
            label: "Strict Hospital Rationing",
            tradeoff: "-6 Trust | ICU load +18% for 10d",
            trustDelta: -6,
            addModifier: {
              label: "PPE Rationing",
              category: "supply",
              daysRemaining: 10,
              hospRateMult: 1.18,
              districtId: "civic",
              districtTag: "PPE RATIONING"
            }
          }
        ]
      }
    },
    {
      id: "curfew_protests",
      minDay: 18,
      condition: (ctx) => ctx.gatheringLevel >= 2 || ctx.trust < 64,
      event: {
        id: "curfew_protests",
        title: "CURFEW PROTESTS IN MIDTOWN",
        category: "civic",
        severity: "critical",
        headline: "Crowds gather downtown protesting prolonged gathering limits.",
        description: "Public fatigue has sparked organized curfew demonstrations in Midtown Core, lowering compliance and pressuring city leadership.",
        districtId: "midtown",
        options: [
          {
            label: "Town Hall & Ease Restrictions",
            tradeoff: "+10 Trust | Gathering Limits -1 | Rt \xD71.06 (6d)",
            trustDelta: 10,
            policyAdjust: { gathering: -1 },
            addModifier: {
              label: "Post-Rally Transition",
              category: "civic",
              daysRemaining: 6,
              rtMult: 1.06,
              districtId: "midtown",
              districtTag: "PROTEST"
            }
          },
          {
            label: "Maintain Strict Enforcement",
            tradeoff: "-11 Trust | Keeps limits | Compliance dip (8d)",
            trustDelta: -11,
            addModifier: {
              label: "Curfew Protests",
              category: "civic",
              daysRemaining: 8,
              rtMult: 1.12,
              trustPerDay: -0.45,
              districtId: "midtown",
              districtTag: "CURFEW PROTEST"
            }
          }
        ]
      }
    },
    {
      id: "student_walkouts",
      minDay: 24,
      condition: (ctx) => ctx.gatheringLevel >= 1 || ctx.trust < 72,
      event: {
        id: "student_walkouts",
        title: "UNIVERSITY STUDENT WALKOUTS",
        category: "civic",
        severity: "warning",
        headline: "Campus coalition stages walkout over inconsistent health rules.",
        description: "Students in University Heights demand better ventilation and rapid testing instead of blanket closures.",
        districtId: "university",
        options: [
          {
            label: "Fund Campus HEPA & Rapid Kits",
            tradeoff: "-8 Supply | +9 Trust | Cuts campus spread",
            supplyDelta: -8,
            trustDelta: 9,
            addModifier: {
              label: "Campus Safe-Air Pact",
              category: "mitigation",
              daysRemaining: 10,
              rtMult: 0.94,
              districtId: "university",
              districtTag: "SAFE-AIR PACT"
            }
          },
          {
            label: "Issue Remote-Only Mandate",
            tradeoff: "-9 Trust | Rt \xD70.96 for 8d",
            trustDelta: -9,
            addModifier: {
              label: "Student Walkout",
              category: "civic",
              daysRemaining: 8,
              rtMult: 0.96,
              trustPerDay: -0.35,
              districtId: "university",
              districtTag: "WALKOUT"
            }
          }
        ]
      }
    },
    {
      id: "business_boycotts",
      minDay: 36,
      requiresVariant: true,
      condition: (ctx) => ctx.supply < 70 || ctx.gatheringLevel >= 2,
      event: {
        id: "business_boycotts",
        title: "SMALL BUSINESS BOYCOTTS",
        category: "civic",
        severity: "warning",
        headline: "Westbrook & Harbor merchants defy capacity caps.",
        description: "Local trade guilds threaten a tax & compliance boycott unless relief stipends or ventilation grants are approved.",
        districtId: "westbrook",
        options: [
          {
            label: "Ventilation & Relief Grants",
            tradeoff: "-7 Supply now | +8 Trust | +1.1 Supply/d (10d)",
            supplyDelta: -7,
            trustDelta: 8,
            addModifier: {
              label: "Merchant Recovery Pact",
              category: "mitigation",
              daysRemaining: 10,
              supplyPerDay: 1.1,
              districtId: "westbrook",
              districtTag: "RELIEF GRANT"
            }
          },
          {
            label: "Hold Firm on Compliance",
            tradeoff: "-8 Trust | -0.8 Supply/d & Rt \xD71.10 (9d)",
            trustDelta: -8,
            addModifier: {
              label: "Business Boycott",
              category: "civic",
              daysRemaining: 9,
              supplyPerDay: -0.8,
              rtMult: 1.1,
              districtId: "westbrook",
              districtTag: "BOYCOTT"
            }
          }
        ]
      }
    }
  ];

  // src/sim/engine.ts
  var EpidemicEngine = class {
    screen = "title";
    day = 0;
    paused = false;
    speed = 1;
    variantActive = false;
    variantDay = null;
    baseR0 = SIM_CONFIG.initialBaseR0;
    rt = SIM_CONFIG.initialBaseR0;
    civicTrust = SIM_CONFIG.initialTrust;
    supply = SIM_CONFIG.initialSupply;
    icuOverloadDays = 0;
    totalDaysOverIcu = 0;
    peakHospitalized = 0;
    policies = {
      vaccination: 1,
      ventilation: 1,
      testing: 1,
      gathering: 0
    };
    districts = [];
    selectedDistrictId = "midtown";
    activeModifiers = [];
    activeEvent = null;
    triggeredEventIds = /* @__PURE__ */ new Set();
    eventLog = [];
    history = [];
    outcome = null;
    bestScore = 0;
    accumulatorDays = 0;
    lastHistoryDay = -1;
    lastCrisisDay = 10;
    lastIcuWarnDay = -5;
    modCounter = 0;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.reset("title");
    }
    reset(nextScreen = "playing") {
      this.screen = nextScreen;
      this.day = 0;
      this.paused = false;
      this.speed = 1;
      this.variantActive = false;
      this.variantDay = null;
      this.baseR0 = SIM_CONFIG.initialBaseR0;
      this.civicTrust = SIM_CONFIG.initialTrust;
      this.supply = SIM_CONFIG.initialSupply;
      this.icuOverloadDays = 0;
      this.totalDaysOverIcu = 0;
      this.peakHospitalized = 0;
      this.accumulatorDays = 0;
      this.lastHistoryDay = -1;
      this.lastCrisisDay = 10;
      this.lastIcuWarnDay = -5;
      this.policies = {
        vaccination: 1,
        ventilation: 1,
        testing: 1,
        gathering: 0
      };
      this.activeModifiers = [];
      this.activeEvent = null;
      this.triggeredEventIds.clear();
      this.outcome = null;
      this.selectedDistrictId = "midtown";
      this.districts = DISTRICTS.map((cfg) => {
        const seedRate = cfg.id === "midtown" ? 42e-4 : cfg.id === "harbor" ? 24e-4 : cfg.id === "university" ? 18e-4 : 9e-4;
        const infected = cfg.population * seedRate;
        const recovered = cfg.population * 0.02;
        const susceptible = cfg.population - infected - recovered;
        const hospitalized = infected * SIM_CONFIG.baseHospRate * 0.7;
        return {
          id: cfg.id,
          name: cfg.name,
          role: cfg.role,
          population: cfg.population,
          susceptible,
          infected,
          recovered,
          vaccinated: 0,
          hospitalized,
          localRt: this.baseR0 * cfg.densityFactor,
          disruptionTag: null
        };
      });
      this.eventLog = [
        "Day 0: Novel respiratory pathogen detected in Midtown Core & Harbor Ward.",
        "Objective: Reach Day 90 keeping hospitalizations below 1,200 ICU beds & Civic Trust > 0%."
      ];
      this.recomputeRt();
      this.history = [];
      this.recordHistoryPoint();
    }
    start() {
      this.reset("playing");
    }
    setPolicy(key, level) {
      const clamped = Math.max(0, Math.min(3, Math.round(level)));
      if (this.policies[key] === clamped) return;
      this.policies[key] = clamped;
      const spec = POLICIES[key];
      const lvlSpec = spec.levels[clamped];
      this.pushLog(`Day ${Math.floor(this.day)}: ${spec.name} set to ${lvlSpec.shortLabel} (L${clamped}).`);
      this.recomputeRt();
    }
    resolveEvent(optionIndex) {
      if (!this.activeEvent) return;
      const opt = this.activeEvent.options[optionIndex] ?? this.activeEvent.options[0];
      if (!opt) return;
      if (opt.trustDelta) {
        this.civicTrust = this.clamp(this.civicTrust + opt.trustDelta, 0, 100);
      }
      if (opt.supplyDelta) {
        this.supply = this.clamp(this.supply + opt.supplyDelta, 0, 100);
      }
      if (opt.policyAdjust) {
        for (const [k, delta] of Object.entries(opt.policyAdjust)) {
          const pKey = k;
          const next = this.clamp(this.policies[pKey] + (delta ?? 0), 0, 3);
          this.policies[pKey] = next;
        }
      }
      if (opt.addModifier) {
        this.activeModifiers.push({
          id: `mod_${++this.modCounter}`,
          ...opt.addModifier
        });
      }
      this.pushLog(`Day ${Math.floor(this.day)}: [${this.activeEvent.title}] \u2192 ${opt.label}.`);
      this.activeEvent = null;
      this.recomputeRt();
    }
    update(realDeltaSeconds) {
      if (this.screen !== "playing" || this.paused || this.activeEvent) return;
      const dtDays = realDeltaSeconds * SIM_CONFIG.daysPerRealSecondAt1x * this.speed;
      this.stepDays(dtDays);
    }
    stepDays(totalDtDays) {
      if (this.screen !== "playing") return;
      this.accumulatorDays += Math.max(0, totalDtDays);
      const h = SIM_CONFIG.subStepDays;
      while (this.accumulatorDays >= h && this.screen === "playing" && !this.activeEvent) {
        this.accumulatorDays -= h;
        this.integrateStep(h);
      }
    }
    integrateStep(dt) {
      this.day = Math.min(SIM_CONFIG.maxDays, this.day + dt);
      for (let i = this.activeModifiers.length - 1; i >= 0; i--) {
        this.activeModifiers[i].daysRemaining -= dt;
        if (this.activeModifiers[i].daysRemaining <= 0) {
          this.activeModifiers.splice(i, 1);
        }
      }
      let modRtMult = 1;
      let modVaxMult = 1;
      let modTestingMult = 1;
      let modHospMult = 1;
      let modTrustPerDay = 0;
      let modSupplyPerDay = 0;
      for (const d of this.districts) {
        d.disruptionTag = null;
      }
      for (const m of this.activeModifiers) {
        if (m.rtMult) modRtMult *= m.rtMult;
        if (m.vaxMult) modVaxMult *= m.vaxMult;
        if (m.testingMult) modTestingMult *= m.testingMult;
        if (m.hospRateMult) modHospMult *= m.hospRateMult;
        if (m.trustPerDay) modTrustPerDay += m.trustPerDay;
        if (m.supplyPerDay) modSupplyPerDay += m.supplyPerDay;
        if (m.districtId && m.districtTag) {
          const target = this.districts.find((d) => d.id === m.districtId);
          if (target) target.disruptionTag = m.districtTag;
        }
      }
      const supplyEfficiency = this.supply < 30 ? 0.55 + this.supply / 30 * 0.45 : 1;
      const trustCompliance = 0.65 + this.civicTrust / 100 * 0.42;
      const pVax = POLICIES.vaccination.levels[this.policies.vaccination];
      const pVent = POLICIES.ventilation.levels[this.policies.ventilation];
      const pTest = POLICIES.testing.levels[this.policies.testing];
      const pGath = POLICIES.gathering.levels[this.policies.gathering];
      const testEffect = 1 - (1 - pTest.rtMultiplier) * modTestingMult * supplyEfficiency;
      const gathEffect = 1 - (1 - pGath.rtMultiplier) * Math.min(1, trustCompliance);
      const ventEffect = 1 - (1 - pVent.rtMultiplier) * (0.75 + 0.25 * supplyEfficiency);
      const policyRtMult = pVax.rtMultiplier * ventEffect * testEffect * gathEffect * modRtMult;
      const effectiveVaxRate = pVax.vaxDailyRate * modVaxMult * supplyEfficiency * (0.55 + 0.55 * (this.civicTrust / 100));
      const infFracById = /* @__PURE__ */ new Map();
      for (const d of this.districts) {
        infFracById.set(d.id, d.infected / d.population);
      }
      const gamma = SIM_CONFIG.recoveryRatePerDay;
      let totalPop = 0;
      let totalHosp = 0;
      let weightedRt = 0;
      for (let i = 0; i < this.districts.length; i++) {
        const d = this.districts[i];
        const cfg = DISTRICTS[i];
        const N = d.population;
        const sFrac = d.susceptible / N;
        const ownInfFrac = d.infected / N;
        let neighborSum = 0;
        for (const nid of cfg.neighbors) {
          neighborSum += infFracById.get(nid) ?? 0;
        }
        const avgNeighborInf = cfg.neighbors.length > 0 ? neighborSum / cfg.neighbors.length : 0;
        const effectiveInfFrac = ownInfFrac * (1 - SIM_CONFIG.commuterCoupling) + avgNeighborInf * SIM_CONFIG.commuterCoupling;
        const districtR0Eff = this.baseR0 * cfg.densityFactor * policyRtMult;
        const localRt = districtR0Eff * sFrac;
        d.localRt = localRt;
        const beta = districtR0Eff * gamma;
        const newInfections = Math.min(d.susceptible, beta * d.susceptible * effectiveInfFrac * dt);
        const newRecoveries = Math.min(d.infected, gamma * d.infected * dt);
        const newVaccinated = Math.min(d.susceptible - newInfections, effectiveVaxRate * d.susceptible * dt);
        d.susceptible = Math.max(0, d.susceptible - newInfections - newVaccinated);
        d.infected = Math.max(0, d.infected + newInfections - newRecoveries);
        d.recovered = Math.min(N, d.recovered + newRecoveries + newVaccinated);
        d.vaccinated = Math.min(N, d.vaccinated + newVaccinated);
        const vaxProtection = 1 - 0.35 * (d.vaccinated / N);
        const targetHosp = d.infected * SIM_CONFIG.baseHospRate * vaxProtection * modHospMult;
        d.hospitalized = Math.max(0, d.hospitalized + (targetHosp - d.hospitalized) * SIM_CONFIG.hospLagRate * dt);
        totalPop += N;
        totalHosp += d.hospitalized;
        weightedRt += localRt * N;
      }
      this.rt = totalPop > 0 ? weightedRt / totalPop : 0;
      if (totalHosp > this.peakHospitalized) {
        this.peakHospitalized = totalHosp;
      }
      let trustDelta = pVax.trustDeltaPerDay + pVent.trustDeltaPerDay + pTest.trustDeltaPerDay + pGath.trustDeltaPerDay + modTrustPerDay;
      let supplyDelta = pVax.supplyDeltaPerDay + pVent.supplyDeltaPerDay + pTest.supplyDeltaPerDay + pGath.supplyDeltaPerDay + modSupplyPerDay;
      const totalInfPct = this.getTotals().infectedPct;
      if (totalInfPct > 2.5) {
        supplyDelta -= (totalInfPct - 2.5) * 0.12;
      }
      if (totalHosp > SIM_CONFIG.icuCapacity) {
        const severityFactor = Math.min(2, totalHosp / SIM_CONFIG.icuCapacity);
        this.icuOverloadDays += dt * severityFactor;
        this.totalDaysOverIcu += dt;
        trustDelta -= 1.35 * severityFactor;
        if (this.day - this.lastIcuWarnDay >= 4) {
          this.lastIcuWarnDay = this.day;
          this.callbacks.onIcuWarning?.();
          this.pushLog(`Day ${Math.floor(this.day)}: WARNING \u2014 ICU Capacity exceeded (${Math.round(totalHosp)} / ${SIM_CONFIG.icuCapacity})!`);
        }
      } else {
        this.icuOverloadDays = Math.max(0, this.icuOverloadDays - SIM_CONFIG.overloadRecoveryPerDay * dt);
      }
      this.civicTrust = this.clamp(this.civicTrust + trustDelta * dt, 0, 100);
      this.supply = this.clamp(this.supply + supplyDelta * dt, 0, 100);
      if (this.day - this.lastHistoryDay >= 0.5 || this.day >= SIM_CONFIG.maxDays) {
        this.recordHistoryPoint();
      }
      this.checkEvents(totalHosp);
      this.checkOutcome(totalHosp);
    }
    checkEvents(totalHosp) {
      if (!this.variantActive && this.day >= SIM_CONFIG.variantTriggerDay) {
        this.variantActive = true;
        this.variantDay = Math.floor(this.day);
        this.baseR0 = SIM_CONFIG.variantBaseR0;
        this.triggeredEventIds.add(VARIANT_EMERGENCE_EVENT.id);
        this.activeEvent = VARIANT_EMERGENCE_EVENT;
        this.pushLog(`Day ${Math.floor(this.day)}: ALERT \u2014 Variant B.4 "Aether" emerged! Base R0 jumped to ${this.baseR0.toFixed(2)}.`);
        this.recomputeRt();
        this.callbacks.onVariantEmergence?.();
        this.callbacks.onCrisisEvent?.(VARIANT_EMERGENCE_EVENT);
        return;
      }
      if (this.day - this.lastCrisisDay < 10 || this.day > SIM_CONFIG.maxDays - 6) return;
      const ctx = {
        gatheringLevel: this.policies.gathering,
        testingLevel: this.policies.testing,
        vaxLevel: this.policies.vaccination,
        trust: this.civicTrust,
        supply: this.supply,
        hospRatio: totalHosp / SIM_CONFIG.icuCapacity
      };
      for (const tpl of CRISIS_POOL) {
        if (this.triggeredEventIds.has(tpl.id)) continue;
        if (this.day < tpl.minDay) continue;
        if (tpl.requiresVariant && !this.variantActive) continue;
        if (tpl.condition && !tpl.condition(ctx)) continue;
        this.triggeredEventIds.add(tpl.id);
        this.lastCrisisDay = this.day;
        this.activeEvent = tpl.event;
        this.pushLog(`Day ${Math.floor(this.day)}: CRISIS \u2014 ${tpl.event.title}.`);
        this.callbacks.onCrisisEvent?.(tpl.event);
        break;
      }
    }
    checkOutcome(totalHosp) {
      if (this.icuOverloadDays >= SIM_CONFIG.overloadDaysToCollapse) {
        this.finishRun(false, "ICU capacity was overwhelmed for too long, causing regional hospital collapse.");
        return;
      }
      if (this.civicTrust <= 0.01) {
        this.finishRun(false, "Civic Trust collapsed to 0%, halting public-health compliance across the city.");
        return;
      }
      const totals = this.getTotals();
      if (this.day >= 52 && this.variantActive && totals.infectedPct < 0.04 && this.rt < 0.78 && totalHosp < 80) {
        this.finishRun(true, "Outbreak fully contained ahead of schedule with ICU capacity protected!");
        return;
      }
      if (this.day >= SIM_CONFIG.maxDays) {
        this.finishRun(true, "90-day outbreak navigated with ICU capacity intact and civic trust preserved!");
      }
    }
    finishRun(won, reason) {
      const totals = this.getTotals();
      const icuMarginScore = won ? Math.max(0, 1 - this.peakHospitalized / (SIM_CONFIG.icuCapacity * 1.15)) * 420 : 0;
      const trustScore = this.civicTrust * 3.2;
      const supplyScore = this.supply * 2.2;
      const immuneScore = totals.recoveredPct * 1.8;
      const overloadPenalty = this.totalDaysOverIcu * 25;
      const score = Math.max(
        0,
        Math.round((won ? 250 : 0) + icuMarginScore + trustScore + supplyScore + immuneScore - overloadPenalty)
      );
      let grade = "F";
      if (won) {
        if (score >= 760 && this.totalDaysOverIcu < 0.5) grade = "S";
        else if (score >= 620) grade = "A";
        else if (score >= 480) grade = "B";
        else grade = "C";
      }
      if (score > this.bestScore) {
        this.bestScore = score;
      }
      this.outcome = {
        won,
        reason,
        grade,
        score,
        peakHospitalized: Math.round(this.peakHospitalized),
        daysOverIcu: Math.round(this.totalDaysOverIcu * 10) / 10,
        finalTrust: Math.round(this.civicTrust),
        finalSupply: Math.round(this.supply),
        finalImmunePct: Math.round(totals.recoveredPct * 10) / 10,
        daysCompleted: Math.floor(this.day)
      };
      this.screen = "gameover";
      this.activeEvent = null;
      this.callbacks.onOutcome?.(this.outcome);
    }
    recomputeRt() {
      let modRtMult = 1;
      let modTestingMult = 1;
      for (const m of this.activeModifiers) {
        if (m.rtMult) modRtMult *= m.rtMult;
        if (m.testingMult) modTestingMult *= m.testingMult;
      }
      const supplyEfficiency = this.supply < 30 ? 0.55 + this.supply / 30 * 0.45 : 1;
      const trustCompliance = 0.65 + this.civicTrust / 100 * 0.42;
      const pVax = POLICIES.vaccination.levels[this.policies.vaccination];
      const pVent = POLICIES.ventilation.levels[this.policies.ventilation];
      const pTest = POLICIES.testing.levels[this.policies.testing];
      const pGath = POLICIES.gathering.levels[this.policies.gathering];
      const testEffect = 1 - (1 - pTest.rtMultiplier) * modTestingMult * supplyEfficiency;
      const gathEffect = 1 - (1 - pGath.rtMultiplier) * Math.min(1, trustCompliance);
      const ventEffect = 1 - (1 - pVent.rtMultiplier) * (0.75 + 0.25 * supplyEfficiency);
      const policyRtMult = pVax.rtMultiplier * ventEffect * testEffect * gathEffect * modRtMult;
      let totalPop = 0;
      let weightedRt = 0;
      for (let i = 0; i < this.districts.length; i++) {
        const d = this.districts[i];
        const cfg = DISTRICTS[i];
        const sFrac = d.susceptible / d.population;
        d.localRt = this.baseR0 * cfg.densityFactor * policyRtMult * sFrac;
        weightedRt += d.localRt * d.population;
        totalPop += d.population;
      }
      this.rt = totalPop > 0 ? weightedRt / totalPop : 0;
    }
    getTotals() {
      let totalPop = 0;
      let s = 0;
      let inf = 0;
      let r = 0;
      let v = 0;
      let h = 0;
      for (const d of this.districts) {
        totalPop += d.population;
        s += d.susceptible;
        inf += d.infected;
        r += d.recovered;
        v += d.vaccinated;
        h += d.hospitalized;
      }
      return {
        totalPop,
        susceptiblePct: s / totalPop * 100,
        infectedPct: inf / totalPop * 100,
        recoveredPct: r / totalPop * 100,
        vaccinatedPct: v / totalPop * 100,
        hospitalized: h
      };
    }
    recordHistoryPoint() {
      this.lastHistoryDay = this.day;
      const t = this.getTotals();
      this.history.push({
        day: this.day,
        susceptiblePct: t.susceptiblePct,
        infectedPct: t.infectedPct,
        recoveredPct: t.recoveredPct,
        hospitalized: t.hospitalized,
        rt: this.rt,
        trust: this.civicTrust,
        supply: this.supply
      });
    }
    pushLog(entry) {
      this.eventLog.unshift(entry);
      if (this.eventLog.length > 14) {
        this.eventLog.length = 14;
      }
    }
    getSnapshot() {
      const t = this.getTotals();
      const icuOverloadPct = Math.min(100, this.icuOverloadDays / SIM_CONFIG.overloadDaysToCollapse * 100);
      const liveScore = this.outcome ? this.outcome.score : Math.max(0, Math.round(this.day * 4 + this.civicTrust * 2 + this.supply * 1.5 - this.totalDaysOverIcu * 20));
      return {
        screen: this.screen,
        day: this.day,
        maxDays: SIM_CONFIG.maxDays,
        paused: this.paused,
        speed: this.speed,
        variantActive: this.variantActive,
        variantDay: this.variantDay,
        baseR0: this.baseR0,
        rt: this.rt,
        totalPop: t.totalPop,
        susceptiblePct: t.susceptiblePct,
        infectedPct: t.infectedPct,
        recoveredPct: t.recoveredPct,
        vaccinatedPct: t.vaccinatedPct,
        hospitalized: t.hospitalized,
        icuCapacity: SIM_CONFIG.icuCapacity,
        icuOverloadPct,
        civicTrust: this.civicTrust,
        supply: this.supply,
        policies: { ...this.policies },
        districts: this.districts.map((d) => ({ ...d })),
        selectedDistrictId: this.selectedDistrictId,
        activeModifiers: this.activeModifiers.map((m) => ({ ...m })),
        activeEvent: this.activeEvent,
        eventLog: [...this.eventLog],
        history: this.history,
        outcome: this.outcome,
        score: liveScore,
        bestScore: this.bestScore
      };
    }
    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }
  };

  // src/main.ts
  var HIGH_SCORE_KEY = "pathogen_policy_best_score";
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing required DOM element #${id}`);
    return node;
  }
  var PathogenPolicyApp = class {
    engine;
    audio;
    mapRenderer;
    chartRenderer;
    lastFrameTime = 0;
    hudTick = 0;
    renderedEventId = null;
    renderedOutcome = false;
    // DOM references
    titleOverlay = el("title-overlay");
    startBtn = el("btn-start");
    gameoverOverlay = el("gameover-overlay");
    replayBtn = el("btn-replay");
    eventOverlay = el("event-overlay");
    eventBadge = el("event-badge");
    eventTitle = el("event-title");
    eventHeadline = el("event-headline");
    eventDesc = el("event-desc");
    eventOptions = el("event-options");
    dayValue = el("hud-day");
    rtValue = el("hud-rt");
    icuValue = el("hud-icu");
    icuBarFill = el("hud-icu-fill");
    trustValue = el("hud-trust");
    trustBarFill = el("hud-trust-fill");
    supplyValue = el("hud-supply");
    supplyBarFill = el("hud-supply-fill");
    sirS = el("sir-s");
    sirI = el("sir-i");
    sirR = el("sir-r");
    sirSegS = el("sir-seg-s");
    sirSegI = el("sir-seg-i");
    sirSegR = el("sir-seg-r");
    variantBadge = el("variant-badge");
    overloadBanner = el("overload-banner");
    overloadFill = el("overload-fill");
    btnPlayPause = el("btn-play-pause");
    btnMute = el("btn-mute");
    speedButtons = [
      el("btn-speed-1"),
      el("btn-speed-2"),
      el("btn-speed-4")
    ];
    districtName = el("dist-name");
    districtRole = el("dist-role");
    districtStats = el("dist-stats");
    modifiersContainer = el("active-modifiers");
    policyDeck = el("policy-deck");
    tickerText = el("ticker-text");
    // Mobile tab controls
    tabMapBtn = el("tab-map");
    tabPolicyBtn = el("tab-policy");
    mainGrid = el("command-grid");
    constructor() {
      this.audio = new CommandAudio();
      this.engine = new EpidemicEngine({
        onVariantEmergence: () => this.audio.play("variant"),
        onCrisisEvent: (ev) => {
          if (ev.id !== "variant_b4") this.audio.play("alert");
        },
        onIcuWarning: () => this.audio.play("icu_warn"),
        onOutcome: (outcome) => {
          this.audio.play(outcome.won ? "win" : "lose");
          if (outcome.score >= this.engine.bestScore) {
            void saveState(HIGH_SCORE_KEY, this.engine.bestScore);
          }
        }
      });
      this.mapRenderer = new CityMapRenderer(el("city-map-canvas"));
      this.chartRenderer = new EpidemicChartRenderer(el("epidemic-chart-canvas"));
      this.buildPolicyDeck();
      this.bindEvents();
      this.registerWindowGame();
      this.handleResize();
      void this.hydrateBestScore();
      this.syncHud(this.engine.getSnapshot(), true);
      requestAnimationFrame((ts) => this.loop(ts));
    }
    async hydrateBestScore() {
      const saved = await loadState(HIGH_SCORE_KEY, 0);
      if (Number.isFinite(saved) && saved > 0) {
        this.engine.bestScore = saved;
      }
    }
    buildPolicyDeck() {
      this.policyDeck.innerHTML = "";
      for (const key of POLICY_ORDER) {
        const spec = POLICIES[key];
        const card = document.createElement("div");
        card.className = "policy-card";
        card.dataset.policy = key;
        const header = document.createElement("div");
        header.className = "policy-header";
        header.innerHTML = `
        <div class="policy-title-group">
          <span class="policy-tag">${spec.icon}</span>
          <div>
            <div class="policy-name">${spec.name}</div>
            <div class="policy-sub">${spec.subtitle}</div>
          </div>
        </div>
        <div class="policy-effect" id="policy-effect-${key}"></div>
      `;
        const segRow = document.createElement("div");
        segRow.className = "policy-levels";
        for (const lvl of spec.levels) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "lvl-btn";
          btn.dataset.policy = key;
          btn.dataset.level = String(lvl.level);
          btn.innerHTML = `<span class="lvl-num">L${lvl.level}</span><span class="lvl-txt">${lvl.shortLabel}</span>`;
          btn.addEventListener("click", () => {
            void this.audio.unlockAndStart();
            const prev = this.engine.policies[key];
            if (prev !== lvl.level) {
              this.engine.setPolicy(key, lvl.level);
              this.audio.play(lvl.level > prev ? "policy_up" : "policy_down");
              this.syncHud(this.engine.getSnapshot(), true);
            }
          });
          segRow.appendChild(btn);
        }
        card.appendChild(header);
        card.appendChild(segRow);
        this.policyDeck.appendChild(card);
      }
    }
    bindEvents() {
      const handleStart = () => {
        void this.audio.unlockAndStart();
        this.audio.play("click");
        this.renderedEventId = null;
        this.renderedOutcome = false;
        this.engine.start();
        this.syncHud(this.engine.getSnapshot(), true);
        this.handleResize();
      };
      this.startBtn.addEventListener("click", handleStart);
      this.replayBtn.addEventListener("click", handleStart);
      this.btnPlayPause.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.play("click");
        this.engine.paused = !this.engine.paused;
        this.syncHud(this.engine.getSnapshot(), true);
      });
      this.btnMute.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
        this.btnMute.classList.toggle("is-muted", muted);
      });
      const speeds = [1, 2, 4];
      this.speedButtons.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.audio.play("click");
          this.engine.speed = speeds[idx];
          this.engine.paused = false;
          this.syncHud(this.engine.getSnapshot(), true);
        });
      });
      const mapCanvas = el("city-map-canvas");
      mapCanvas.addEventListener("pointerdown", (e) => {
        if (this.engine.screen !== "playing") return;
        void this.audio.unlockAndStart();
        const hitId = this.mapRenderer.hitTest(e.clientX, e.clientY);
        if (hitId) {
          this.engine.selectedDistrictId = hitId;
          this.audio.play("click");
          this.syncHud(this.engine.getSnapshot(), true);
        }
      });
      this.tabMapBtn.addEventListener("click", () => {
        this.mainGrid.dataset.mobileTab = "map";
        this.tabMapBtn.classList.add("active");
        this.tabPolicyBtn.classList.remove("active");
        requestAnimationFrame(() => this.handleResize());
      });
      this.tabPolicyBtn.addEventListener("click", () => {
        this.mainGrid.dataset.mobileTab = "policy";
        this.tabPolicyBtn.classList.add("active");
        this.tabMapBtn.classList.remove("active");
      });
      window.addEventListener("keydown", (e) => {
        if (this.engine.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          handleStart();
          return;
        }
        if (this.engine.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          this.engine.paused = !this.engine.paused;
          this.syncHud(this.engine.getSnapshot(), true);
        } else if (e.key === "1") {
          this.engine.speed = 1;
          this.engine.paused = false;
          this.syncHud(this.engine.getSnapshot(), true);
        } else if (e.key === "2") {
          this.engine.speed = 2;
          this.engine.paused = false;
          this.syncHud(this.engine.getSnapshot(), true);
        } else if (e.key === "3" || e.key === "4") {
          this.engine.speed = 4;
          this.engine.paused = false;
          this.syncHud(this.engine.getSnapshot(), true);
        } else if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
          this.btnMute.classList.toggle("is-muted", muted);
        }
      });
      window.addEventListener("resize", () => this.handleResize());
    }
    handleResize() {
      this.mapRenderer.resize();
      this.chartRenderer.resize();
    }
    loop(timestamp) {
      if (this.lastFrameTime === 0) this.lastFrameTime = timestamp;
      const dt = Math.min(0.1, Math.max(0, (timestamp - this.lastFrameTime) / 1e3));
      this.lastFrameTime = timestamp;
      this.engine.update(dt);
      const snap = this.engine.getSnapshot();
      this.mapRenderer.render(snap, dt);
      this.chartRenderer.render(snap);
      this.hudTick += dt;
      if (this.hudTick >= 0.08 || snap.activeEvent?.id !== this.renderedEventId || snap.outcome && !this.renderedOutcome) {
        this.hudTick = 0;
        this.syncHud(snap, false);
      }
      requestAnimationFrame((ts) => this.loop(ts));
    }
    syncHud(snap, force) {
      const isTitle = snap.screen === "title";
      const wasTitle = document.body.classList.contains("is-title");
      document.body.classList.toggle("is-title", isTitle);
      if (wasTitle !== isTitle) {
        requestAnimationFrame(() => this.handleResize());
      }
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.gameoverOverlay.classList.toggle("hidden", snap.screen !== "gameover");
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.btnMute.classList.toggle("is-muted", muted);
      this.dayValue.textContent = `DAY ${Math.floor(snap.day)} / ${snap.maxDays}`;
      this.rtValue.textContent = snap.rt.toFixed(2);
      this.rtValue.className = `kpi-value ${snap.rt < 1 ? "good" : snap.rt < 1.45 ? "warn" : "crit"}`;
      const hospRounded = Math.round(snap.hospitalized);
      const icuPct = Math.min(100, hospRounded / snap.icuCapacity * 100);
      const overCap = hospRounded > snap.icuCapacity;
      this.icuValue.textContent = `${hospRounded.toLocaleString()} / ${snap.icuCapacity.toLocaleString()}`;
      this.icuValue.className = `kpi-value ${overCap ? "crit" : icuPct > 75 ? "warn" : "good"}`;
      this.icuBarFill.style.width = `${icuPct.toFixed(1)}%`;
      this.icuBarFill.className = `bar-fill ${overCap ? "crit" : icuPct > 75 ? "warn" : "cyan"}`;
      const trustRound = Math.round(snap.civicTrust);
      this.trustValue.textContent = `${trustRound}%`;
      this.trustValue.className = `kpi-value ${trustRound < 25 ? "crit" : trustRound < 50 ? "warn" : "good"}`;
      this.trustBarFill.style.width = `${trustRound}%`;
      this.trustBarFill.className = `bar-fill ${trustRound < 25 ? "crit" : trustRound < 50 ? "warn" : "emerald"}`;
      const supplyRound = Math.round(snap.supply);
      this.supplyValue.textContent = `${supplyRound}%`;
      this.supplyValue.className = `kpi-value ${supplyRound < 25 ? "crit" : supplyRound < 45 ? "warn" : "good"}`;
      this.supplyBarFill.style.width = `${supplyRound}%`;
      this.supplyBarFill.className = `bar-fill ${supplyRound < 25 ? "crit" : supplyRound < 45 ? "warn" : "amber"}`;
      this.sirS.textContent = `S ${snap.susceptiblePct.toFixed(1)}%`;
      this.sirI.textContent = `I ${snap.infectedPct.toFixed(2)}%`;
      this.sirR.textContent = `R ${snap.recoveredPct.toFixed(1)}%`;
      this.sirSegS.style.width = `${snap.susceptiblePct.toFixed(1)}%`;
      this.sirSegI.style.width = `${Math.max(0.5, snap.infectedPct).toFixed(1)}%`;
      this.sirSegR.style.width = `${snap.recoveredPct.toFixed(1)}%`;
      this.variantBadge.classList.toggle("hidden", !snap.variantActive);
      this.overloadBanner.classList.toggle("hidden", snap.icuOverloadPct <= 1);
      this.overloadFill.style.width = `${snap.icuOverloadPct.toFixed(1)}%`;
      this.btnPlayPause.textContent = snap.paused ? "\u25B6 RESUME" : "\u275A\u275A PAUSE";
      this.btnPlayPause.classList.toggle("is-paused", snap.paused);
      const speeds = [1, 2, 4];
      this.speedButtons.forEach((b, i) => {
        b.classList.toggle("active", snap.speed === speeds[i] && !snap.paused);
      });
      const dist = snap.districts.find((d) => d.id === snap.selectedDistrictId) ?? snap.districts[0];
      if (dist) {
        const sPct = dist.susceptible / dist.population * 100;
        const iPct = dist.infected / dist.population * 100;
        const rPct = dist.recovered / dist.population * 100;
        this.districtName.textContent = dist.name;
        this.districtRole.textContent = `${dist.role} \xB7 Pop ${(dist.population / 1e3).toFixed(0)}k`;
        this.districtStats.innerHTML = `
        <span>Rt <b>${dist.localRt.toFixed(2)}</b></span>
        <span>INF <b class="${iPct > 2 ? "crit" : iPct > 0.7 ? "warn" : "cyan"}">${iPct.toFixed(2)}%</b></span>
        <span>IMMUNE <b>${rPct.toFixed(1)}%</b></span>
        <span>SUSC <b>${sPct.toFixed(1)}%</b></span>
        <span>ICU <b>${Math.round(dist.hospitalized)}</b></span>
      `;
      }
      if (snap.activeModifiers.length === 0) {
        this.modifiersContainer.innerHTML = `<span class="mod-pill neutral">City Systems Nominal</span>`;
      } else {
        this.modifiersContainer.innerHTML = snap.activeModifiers.map(
          (m) => `<span class="mod-pill ${m.category}">${m.label} (${Math.ceil(m.daysRemaining)}d)</span>`
        ).join("");
      }
      if (force || this.hudTick === 0) {
        for (const key of POLICY_ORDER) {
          const curLvl = snap.policies[key];
          const effEl = document.getElementById(`policy-effect-${key}`);
          if (effEl) effEl.textContent = POLICIES[key].levels[curLvl].effectSummary;
          const buttons = this.policyDeck.querySelectorAll(`button[data-policy="${key}"]`);
          buttons.forEach((b) => {
            b.classList.toggle("active", Number(b.dataset.level) === curLvl);
          });
        }
      }
      if (snap.eventLog.length > 0) {
        this.tickerText.textContent = snap.eventLog[0];
      }
      const evId = snap.activeEvent?.id ?? null;
      if (evId !== this.renderedEventId) {
        this.renderedEventId = evId;
        if (snap.activeEvent) {
          this.renderEventModal(snap.activeEvent);
          this.eventOverlay.classList.remove("hidden");
        } else {
          this.eventOverlay.classList.add("hidden");
        }
      }
      if (snap.screen === "gameover" && snap.outcome && !this.renderedOutcome) {
        this.renderedOutcome = true;
        this.renderOutcomeModal(snap.outcome, snap.bestScore);
      }
      this.updateWindowGameState(snap);
    }
    renderEventModal(ev) {
      this.eventBadge.textContent = ev.category === "variant" ? "BIO-GENOMIC ALERT" : ev.category === "supply" ? "SUPPLY CHAIN CRISIS" : "CIVIC DISRUPTION";
      this.eventBadge.className = `event-badge ${ev.category}`;
      this.eventTitle.textContent = ev.title;
      this.eventHeadline.textContent = ev.headline;
      this.eventDesc.textContent = ev.description;
      this.eventOptions.innerHTML = "";
      ev.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "event-option-btn";
        btn.innerHTML = `
        <span class="opt-label">${opt.label}</span>
        <span class="opt-tradeoff">${opt.tradeoff}</span>
      `;
        btn.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.audio.play("click");
          this.engine.resolveEvent(idx);
          this.syncHud(this.engine.getSnapshot(), true);
        });
        this.eventOptions.appendChild(btn);
      });
    }
    renderOutcomeModal(outcome, bestScore) {
      el("go-badge").textContent = outcome.won ? "OUTBREAK CONTAINED" : "RESPONSE COLLAPSED";
      el("go-badge").className = `go-badge ${outcome.won ? "win" : "lose"}`;
      el("go-title").textContent = outcome.won ? "City Health Task Force Succeeded" : "Public Health Crisis Overwhelmed";
      el("go-reason").textContent = outcome.reason;
      el("go-grade").textContent = outcome.grade;
      el("go-grade").className = `go-grade grade-${outcome.grade.toLowerCase()}`;
      el("go-stats").innerHTML = `
      <div class="go-stat"><span>SCORE</span><strong>${outcome.score}</strong></div>
      <div class="go-stat"><span>BEST</span><strong>${bestScore}</strong></div>
      <div class="go-stat"><span>DAYS</span><strong>${outcome.daysCompleted} / 90</strong></div>
      <div class="go-stat"><span>PEAK ICU</span><strong>${outcome.peakHospitalized} / 1,200</strong></div>
      <div class="go-stat"><span>CIVIC TRUST</span><strong>${outcome.finalTrust}%</strong></div>
      <div class="go-stat"><span>IMMUNE %</span><strong>${outcome.finalImmunePct}%</strong></div>
    `;
    }
    registerWindowGame() {
      const snap = this.engine.getSnapshot();
      window.game = {
        state: {
          screen: snap.screen,
          score: snap.score,
          lives: 3,
          day: snap.day,
          rt: snap.rt,
          hospitalized: snap.hospitalized,
          icuCapacity: snap.icuCapacity,
          civicTrust: snap.civicTrust,
          supply: snap.supply,
          variantActive: snap.variantActive,
          activeEventId: snap.activeEvent?.id ?? null,
          selectedDistrictId: snap.selectedDistrictId,
          policies: { ...snap.policies },
          player: { x: 0.56, y: 0.69 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.engine.update(dt);
          }
          const s = this.engine.getSnapshot();
          this.mapRenderer.render(s, 0.016);
          this.chartRenderer.render(s);
          this.syncHud(s, true);
        },
        pause: () => {
          this.engine.paused = true;
          this.syncHud(this.engine.getSnapshot(), true);
        },
        resume: () => {
          this.engine.paused = false;
          this.syncHud(this.engine.getSnapshot(), true);
        },
        start: () => {
          this.renderedEventId = null;
          this.renderedOutcome = false;
          this.engine.start();
          this.syncHud(this.engine.getSnapshot(), true);
          this.handleResize();
        },
        restart: () => {
          this.renderedEventId = null;
          this.renderedOutcome = false;
          this.engine.start();
          this.syncHud(this.engine.getSnapshot(), true);
          this.handleResize();
        },
        setPolicy: (key, level) => {
          this.engine.setPolicy(key, level);
          this.syncHud(this.engine.getSnapshot(), true);
        },
        resolveEvent: (optionIndex) => {
          this.engine.resolveEvent(optionIndex);
          this.syncHud(this.engine.getSnapshot(), true);
        },
        selectDistrict: (districtId) => {
          this.engine.selectedDistrictId = districtId;
          this.syncHud(this.engine.getSnapshot(), true);
        }
      };
    }
    updateWindowGameState(snap) {
      if (!window.game) return;
      window.game.state.screen = snap.screen;
      window.game.state.score = snap.score;
      window.game.state.lives = Math.max(0, Math.ceil((100 - snap.icuOverloadPct) / 34));
      window.game.state.day = Math.round(snap.day * 10) / 10;
      window.game.state.rt = Math.round(snap.rt * 100) / 100;
      window.game.state.hospitalized = Math.round(snap.hospitalized);
      window.game.state.icuCapacity = snap.icuCapacity;
      window.game.state.civicTrust = Math.round(snap.civicTrust);
      window.game.state.supply = Math.round(snap.supply);
      window.game.state.variantActive = snap.variantActive;
      window.game.state.activeEventId = snap.activeEvent?.id ?? null;
      window.game.state.selectedDistrictId = snap.selectedDistrictId;
      window.game.state.policies = { ...snap.policies };
    }
  };
  async function boot() {
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    new PathogenPolicyApp();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void boot());
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2ltL2NvbmZpZy50cyIsICIuLi9zcmMvcmVuZGVyL21hcFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9yZW5kZXIvY2hhcnRSZW5kZXJlci50cyIsICIuLi9zcmMvc2ltL2V2ZW50cy50cyIsICIuLi9zcmMvc2ltL2VuZ2luZS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjbGljaydcbiAgfCAncG9saWN5X3VwJ1xuICB8ICdwb2xpY3lfZG93bidcbiAgfCAnYWxlcnQnXG4gIHwgJ3ZhcmlhbnQnXG4gIHwgJ2ljdV93YXJuJ1xuICB8ICd3aW4nXG4gIHwgJ2xvc2UnO1xuXG5leHBvcnQgY2xhc3MgQ29tbWFuZEF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC41NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGF0aG9nZW5fcG9saWN5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NvbW1hbmQubXAzJyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICAgIHBvbGljeV91cDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9saWN5X3VwLndhdicsXG4gICAgICAgIHBvbGljeV9kb3duOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb2xpY3lfZG93bi53YXYnLFxuICAgICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgICAgdmFyaWFudDogJ2Fzc2V0cy9hdWRpby9zZnhfdmFyaWFudC53YXYnLFxuICAgICAgICBpY3Vfd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfaWN1X3dhcm4ud2F2JyxcbiAgICAgICAgd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF93aW4ud2F2JyxcbiAgICAgICAgbG9zZTogJ2Fzc2V0cy9hdWRpby9zZnhfbG9zZS53YXYnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRGlzdHJpY3RDb25maWcsIFBvbGljeUtleSwgUG9saWN5U3BlYyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNJTV9DT05GSUcgPSB7XG4gIG1heERheXM6IDkwLFxuICBkYXlzUGVyUmVhbFNlY29uZEF0MXg6IDEuNSwgLy8gfjYwIHJlYWwgc2Vjb25kcyBmb3IgYSBmdWxsIDkwLWRheSBvdXRicmVhayBhdCAxeFxuICBzdWJTdGVwRGF5czogMC4wNSxcbiAgaW5pdGlhbEJhc2VSMDogMi41NSxcbiAgdmFyaWFudEJhc2VSMDogMy43NSxcbiAgdmFyaWFudFRyaWdnZXJEYXk6IDMwLFxuICByZWNvdmVyeVJhdGVQZXJEYXk6IDEgLyA3LjUsIC8vIDcuNS1kYXkgbWVhbiBpbmZlY3Rpb3VzIHBlcmlvZFxuICBiYXNlSG9zcFJhdGU6IDAuMDUyLCAgICAgICAgIC8vIGZyYWN0aW9uIG9mIGFjdGl2ZSBpbmZlY3Rpb25zIHJlcXVpcmluZyBJQ1UgYmVkc1xuICBob3NwTGFnUmF0ZTogMC4zMiwgICAgICAgICAgIC8vIHNtb290aGluZyByYXRlIHRvd2FyZCB0YXJnZXQgaG9zcGl0YWxpemF0aW9uc1xuICBpY3VDYXBhY2l0eTogMTIwMCwgICAgICAgICAgIC8vIGNpdHl3aWRlIElDVSBiZWQgdGhyZXNob2xkXG4gIG92ZXJsb2FkRGF5c1RvQ29sbGFwc2U6IDkuNSwgLy8gY3VtdWxhdGl2ZSBJQ1Utb3ZlcmxvYWQgZGF5cyBiZWZvcmUgaGVhbHRoY2FyZSBjb2xsYXBzZVxuICBvdmVybG9hZFJlY292ZXJ5UGVyRGF5OiAwLjM1LFxuICBpbml0aWFsVHJ1c3Q6IDc4LFxuICBpbml0aWFsU3VwcGx5OiA4MixcbiAgY29tbXV0ZXJDb3VwbGluZzogMC4xNixcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBESVNUUklDVFM6IERpc3RyaWN0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3dlc3Ricm9vaycsXG4gICAgbmFtZTogJ1dlc3Ricm9vayBJbmR1c3RyaWFsJyxcbiAgICByb2xlOiAnTG9naXN0aWNzICYgU3VwcGx5IEh1YicsXG4gICAgcG9wdWxhdGlvbjogMTUwMDAwLFxuICAgIGRlbnNpdHlGYWN0b3I6IDAuOTYsXG4gICAgY2VudGVyOiB7IHg6IDAuMjUsIHk6IDAuMjMgfSxcbiAgICBwb2x5Z29uOiBbXG4gICAgICB7IHg6IDAuMDcsIHk6IDAuMDUgfSxcbiAgICAgIHsgeDogMC4zNiwgeTogMC4wNiB9LFxuICAgICAgeyB4OiAwLjM5LCB5OiAwLjM0IH0sXG4gICAgICB7IHg6IDAuMjYsIHk6IDAuMzkgfSxcbiAgICAgIHsgeDogMC4wOCwgeTogMC4yNSB9LFxuICAgIF0sXG4gICAgbmVpZ2hib3JzOiBbJ3VuaXZlcnNpdHknLCAnaGFyYm9yJywgJ21pZHRvd24nXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndW5pdmVyc2l0eScsXG4gICAgbmFtZTogJ1VuaXZlcnNpdHkgSGVpZ2h0cycsXG4gICAgcm9sZTogJ0NhbXB1cyAmIFJlc2VhcmNoIFNlY3RvcicsXG4gICAgcG9wdWxhdGlvbjogMTYwMDAwLFxuICAgIGRlbnNpdHlGYWN0b3I6IDEuMTIsXG4gICAgY2VudGVyOiB7IHg6IDAuNTIsIHk6IDAuMjUgfSxcbiAgICBwb2x5Z29uOiBbXG4gICAgICB7IHg6IDAuMzgsIHk6IDAuMDYgfSxcbiAgICAgIHsgeDogMC42NywgeTogMC4wNiB9LFxuICAgICAgeyB4OiAwLjY4LCB5OiAwLjQzIH0sXG4gICAgICB7IHg6IDAuNDIsIHk6IDAuNDQgfSxcbiAgICAgIHsgeDogMC4zOSwgeTogMC4zNCB9LFxuICAgIF0sXG4gICAgbmVpZ2hib3JzOiBbJ3dlc3Ricm9vaycsICdlYXN0c2lkZScsICdtaWR0b3duJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Vhc3RzaWRlJyxcbiAgICBuYW1lOiAnRWFzdHNpZGUgQ29tbW9ucycsXG4gICAgcm9sZTogJ0RlbnNlIFJlc2lkZW50aWFsIFdhcmQnLFxuICAgIHBvcHVsYXRpb246IDIwMDAwMCxcbiAgICBkZW5zaXR5RmFjdG9yOiAxLjA4LFxuICAgIGNlbnRlcjogeyB4OiAwLjgxLCB5OiAwLjI5IH0sXG4gICAgcG9seWdvbjogW1xuICAgICAgeyB4OiAwLjY5LCB5OiAwLjA2IH0sXG4gICAgICB7IHg6IDAuOTQsIHk6IDAuMDkgfSxcbiAgICAgIHsgeDogMC45MywgeTogMC40NSB9LFxuICAgICAgeyB4OiAwLjcyLCB5OiAwLjQ2IH0sXG4gICAgICB7IHg6IDAuNjksIHk6IDAuMzYgfSxcbiAgICBdLFxuICAgIG5laWdoYm9yczogWyd1bml2ZXJzaXR5JywgJ2NpdmljJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hhcmJvcicsXG4gICAgbmFtZTogJ0hhcmJvciBXYXJkJyxcbiAgICByb2xlOiAnTWFyaXRpbWUgUG9ydCAmIFRyYWRlJyxcbiAgICBwb3B1bGF0aW9uOiAxNDAwMDAsXG4gICAgZGVuc2l0eUZhY3RvcjogMC45NCxcbiAgICBjZW50ZXI6IHsgeDogMC4yMywgeTogMC42NCB9LFxuICAgIHBvbHlnb246IFtcbiAgICAgIHsgeDogMC4wOSwgeTogMC4zNyB9LFxuICAgICAgeyB4OiAwLjM0LCB5OiAwLjUwIH0sXG4gICAgICB7IHg6IDAuMzksIHk6IDAuODYgfSxcbiAgICAgIHsgeDogMC4yMSwgeTogMC44NiB9LFxuICAgICAgeyB4OiAwLjExLCB5OiAwLjY4IH0sXG4gICAgXSxcbiAgICBuZWlnaGJvcnM6IFsnd2VzdGJyb29rJywgJ21pZHRvd24nXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlkdG93bicsXG4gICAgbmFtZTogJ01pZHRvd24gQ29yZScsXG4gICAgcm9sZTogJ1RyYW5zaXQgJiBDb21tZXJjaWFsIEh1YicsXG4gICAgcG9wdWxhdGlvbjogMjIwMDAwLFxuICAgIGRlbnNpdHlGYWN0b3I6IDEuMjQsXG4gICAgY2VudGVyOiB7IHg6IDAuNTYsIHk6IDAuNjkgfSxcbiAgICBwb2x5Z29uOiBbXG4gICAgICB7IHg6IDAuMzcsIHk6IDAuNTIgfSxcbiAgICAgIHsgeDogMC42OCwgeTogMC41MSB9LFxuICAgICAgeyB4OiAwLjcxLCB5OiAwLjg4IH0sXG4gICAgICB7IHg6IDAuNDAsIHk6IDAuODkgfSxcbiAgICBdLFxuICAgIG5laWdoYm9yczogWyd3ZXN0YnJvb2snLCAndW5pdmVyc2l0eScsICdoYXJib3InLCAnY2l2aWMnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2l2aWMnLFxuICAgIG5hbWU6ICdDaXZpYyBDZW50ZXInLFxuICAgIHJvbGU6ICdNYWluIElDVSAmIEdvdiBDb21wbGV4JyxcbiAgICBwb3B1bGF0aW9uOiAxMzAwMDAsXG4gICAgZGVuc2l0eUZhY3RvcjogMC45MixcbiAgICBjZW50ZXI6IHsgeDogMC44MywgeTogMC42NyB9LFxuICAgIHBvbHlnb246IFtcbiAgICAgIHsgeDogMC43MiwgeTogMC41MCB9LFxuICAgICAgeyB4OiAwLjk0LCB5OiAwLjQ4IH0sXG4gICAgICB7IHg6IDAuOTQsIHk6IDAuODcgfSxcbiAgICAgIHsgeDogMC43MiwgeTogMC44NyB9LFxuICAgIF0sXG4gICAgbmVpZ2hib3JzOiBbJ2Vhc3RzaWRlJywgJ21pZHRvd24nXSxcbiAgICBpc01lZGljYWxIdWI6IHRydWUsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUE9MSUNJRVM6IFJlY29yZDxQb2xpY3lLZXksIFBvbGljeVNwZWM+ID0ge1xuICB2YWNjaW5hdGlvbjoge1xuICAgIGtleTogJ3ZhY2NpbmF0aW9uJyxcbiAgICBuYW1lOiAnVmFjY2luYXRpb24gRHJpdmVzJyxcbiAgICBzdWJ0aXRsZTogJ0J1aWxkcyBkdXJhYmxlIGhlcmQgaW1tdW5pdHkgKFMgXHUyMTkyIFIpJyxcbiAgICBpY29uOiAnVkFYJyxcbiAgICBsZXZlbHM6IFtcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDAsXG4gICAgICAgIHNob3J0TGFiZWw6ICdPZmYnLFxuICAgICAgICBlZmZlY3RTdW1tYXJ5OiAnMCUgZGFpbHkgdXB0YWtlJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAxLjAsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMCxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IDAuMjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsZXZlbDogMSxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsaW5pY3MnLFxuICAgICAgICBlZmZlY3RTdW1tYXJ5OiAnKzAuNDUlL2QgaW1tdW5lJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjk4LFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAuMDA0NSxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4xMixcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjE4LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDIsXG4gICAgICAgIHNob3J0TGFiZWw6ICdNb2JpbGUnLFxuICAgICAgICBlZmZlY3RTdW1tYXJ5OiAnKzAuOTUlL2QgaW1tdW5lJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjk1LFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAuMDA5NSxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4yLFxuICAgICAgICBzdXBwbHlEZWx0YVBlckRheTogLTAuNDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsZXZlbDogMyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ01hc3MgU3VyZ2UnLFxuICAgICAgICBlZmZlY3RTdW1tYXJ5OiAnKzEuNTUlL2QgaW1tdW5lJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjkyLFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAuMDE1NSxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4xNSxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjc4LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB2ZW50aWxhdGlvbjoge1xuICAgIGtleTogJ3ZlbnRpbGF0aW9uJyxcbiAgICBuYW1lOiAnVmVudGlsYXRpb24gVXBncmFkZXMnLFxuICAgIHN1YnRpdGxlOiAnSEVQQSAmIGFpcmZsb3cgY3V0cyBpbmRvb3IgdHJhbnNtaXNzaW9uJyxcbiAgICBpY29uOiAnQUlSJyxcbiAgICBsZXZlbHM6IFtcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDAsXG4gICAgICAgIHNob3J0TGFiZWw6ICdCYXNlbGluZScsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcxLjAwJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAxLjAsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMCxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IDAuMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxldmVsOiAxLFxuICAgICAgICBzaG9ydExhYmVsOiAnU2Nob29scycsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcwLjkwJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjkwLFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAsXG4gICAgICAgIHRydXN0RGVsdGFQZXJEYXk6IDAuMSxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjIyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDIsXG4gICAgICAgIHNob3J0TGFiZWw6ICdUcmFuc2l0JyxcbiAgICAgICAgZWZmZWN0U3VtbWFyeTogJ1J0IFx1MDBENzAuODAnLFxuICAgICAgICBydE11bHRpcGxpZXI6IDAuODAsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4xNCxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjQ4LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDMsXG4gICAgICAgIHNob3J0TGFiZWw6ICdDaXR5IEhFUEEnLFxuICAgICAgICBlZmZlY3RTdW1tYXJ5OiAnUnQgXHUwMEQ3MC43MScsXG4gICAgICAgIHJ0TXVsdGlwbGllcjogMC43MSxcbiAgICAgICAgdmF4RGFpbHlSYXRlOiAwLFxuICAgICAgICB0cnVzdERlbHRhUGVyRGF5OiAwLjE4LFxuICAgICAgICBzdXBwbHlEZWx0YVBlckRheTogLTAuODIsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHRlc3Rpbmc6IHtcbiAgICBrZXk6ICd0ZXN0aW5nJyxcbiAgICBuYW1lOiAnVGVzdGluZyAmIFRyYWNpbmcnLFxuICAgIHN1YnRpdGxlOiAnUmFwaWQgaXNvbGF0aW9uIGN1dHMgYWN0aXZlIHNwcmVhZCcsXG4gICAgaWNvbjogJ0xBQicsXG4gICAgbGV2ZWxzOiBbXG4gICAgICB7XG4gICAgICAgIGxldmVsOiAwLFxuICAgICAgICBzaG9ydExhYmVsOiAnUGFzc2l2ZScsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcxLjAwJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAxLjAsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMCxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IDAuMTgsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsZXZlbDogMSxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1RhcmdldGVkJyxcbiAgICAgICAgZWZmZWN0U3VtbWFyeTogJ1J0IFx1MDBENzAuODgnLFxuICAgICAgICBydE11bHRpcGxpZXI6IDAuODgsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4wNixcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjI0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDIsXG4gICAgICAgIHNob3J0TGFiZWw6ICdSYXBpZCBIdWJzJyxcbiAgICAgICAgZWZmZWN0U3VtbWFyeTogJ1J0IFx1MDBENzAuNzYnLFxuICAgICAgICBydE11bHRpcGxpZXI6IDAuNzYsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC4wOCxcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IC0wLjUyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDMsXG4gICAgICAgIHNob3J0TGFiZWw6ICdGdWxsIFRyYWNlJyxcbiAgICAgICAgZWZmZWN0U3VtbWFyeTogJ1J0IFx1MDBENzAuNjUnLFxuICAgICAgICBydE11bHRpcGxpZXI6IDAuNjUsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogLTAuMDUsXG4gICAgICAgIHN1cHBseURlbHRhUGVyRGF5OiAtMC44OCxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAgZ2F0aGVyaW5nOiB7XG4gICAga2V5OiAnZ2F0aGVyaW5nJyxcbiAgICBuYW1lOiAnR2F0aGVyaW5nIExpbWl0cycsXG4gICAgc3VidGl0bGU6ICdGYXN0IFJ0IGJyYWtlOyBzdHJhaW5zIHRydXN0ICYgZWNvbm9teScsXG4gICAgaWNvbjogJ0NBUCcsXG4gICAgbGV2ZWxzOiBbXG4gICAgICB7XG4gICAgICAgIGxldmVsOiAwLFxuICAgICAgICBzaG9ydExhYmVsOiAnT3BlbicsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcxLjAwJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAxLjAsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogMC40MixcbiAgICAgICAgc3VwcGx5RGVsdGFQZXJEYXk6IDAuNjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsZXZlbDogMSxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0Fkdmlzb3J5JyxcbiAgICAgICAgZWZmZWN0U3VtbWFyeTogJ1J0IFx1MDBENzAuODUnLFxuICAgICAgICBydE11bHRpcGxpZXI6IDAuODUsXG4gICAgICAgIHZheERhaWx5UmF0ZTogMCxcbiAgICAgICAgdHJ1c3REZWx0YVBlckRheTogLTAuMDgsXG4gICAgICAgIHN1cHBseURlbHRhUGVyRGF5OiAwLjE1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGV2ZWw6IDIsXG4gICAgICAgIHNob3J0TGFiZWw6ICc1MCUgQ2FwcycsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcwLjY4JyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjY4LFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAsXG4gICAgICAgIHRydXN0RGVsdGFQZXJEYXk6IC0wLjY4LFxuICAgICAgICBzdXBwbHlEZWx0YVBlckRheTogLTAuNTUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsZXZlbDogMyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0N1cmZldycsXG4gICAgICAgIGVmZmVjdFN1bW1hcnk6ICdSdCBcdTAwRDcwLjUyJyxcbiAgICAgICAgcnRNdWx0aXBsaWVyOiAwLjUyLFxuICAgICAgICB2YXhEYWlseVJhdGU6IDAsXG4gICAgICAgIHRydXN0RGVsdGFQZXJEYXk6IC0xLjQ1LFxuICAgICAgICBzdXBwbHlEZWx0YVBlckRheTogLTEuMjUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUE9MSUNZX09SREVSOiBQb2xpY3lLZXlbXSA9IFsndmFjY2luYXRpb24nLCAndmVudGlsYXRpb24nLCAndGVzdGluZycsICdnYXRoZXJpbmcnXTtcbiIsICJpbXBvcnQgeyBESVNUUklDVFMgfSBmcm9tICcuLi9zaW0vY29uZmlnJztcbmltcG9ydCB7IERpc3RyaWN0U3RhdGUsIFBvaW50MkQsIFNpbVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgTWFwVHJhbnNmb3JtIHtcbiAgb3g6IG51bWJlcjtcbiAgb3k6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBDaXR5TWFwUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSA2NDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMzYwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdHJhbnNmb3JtOiBNYXBUcmFuc2Zvcm0gPSB7IG94OiAwLCBveTogMCwgdzogNjQwLCBoOiAzNjAgfTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIG1hcCBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1hZ2Uub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ1JlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2NpdHlfbWFwX2Jhc2UucG5nJztcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPCAyIHx8IHJlY3QuaGVpZ2h0IDwgMikgcmV0dXJuO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgucm91bmQocmVjdC53aWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuXG4gICAgLy8gQ29tcHV0ZSBjb3Zlci1maXQgcmVjdCBmb3IgMjoxIGNpdHlfbWFwX2Jhc2UucG5nIHNvIGdlb2dyYXBoeSBzdGF5cyBhbGlnbmVkXG4gICAgY29uc3QgaW1nQXNwZWN0ID0gMi4wO1xuICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB0aGlzLndpZHRoIC8gdGhpcy5oZWlnaHQ7XG4gICAgbGV0IGRyYXdXID0gdGhpcy53aWR0aDtcbiAgICBsZXQgZHJhd0ggPSB0aGlzLmhlaWdodDtcbiAgICBsZXQgb3ggPSAwO1xuICAgIGxldCBveSA9IDA7XG4gICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgIGRyYXdXID0gdGhpcy53aWR0aDtcbiAgICAgIGRyYXdIID0gdGhpcy53aWR0aCAvIGltZ0FzcGVjdDtcbiAgICAgIG95ID0gKHRoaXMuaGVpZ2h0IC0gZHJhd0gpICogMC41O1xuICAgIH0gZWxzZSB7XG4gICAgICBkcmF3SCA9IHRoaXMuaGVpZ2h0O1xuICAgICAgZHJhd1cgPSB0aGlzLmhlaWdodCAqIGltZ0FzcGVjdDtcbiAgICAgIG94ID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjU7XG4gICAgfVxuICAgIHRoaXMudHJhbnNmb3JtID0geyBveCwgb3ksIHc6IGRyYXdXLCBoOiBkcmF3SCB9O1xuICB9XG5cbiAgcHJpdmF0ZSB0b1NjcmVlbihwOiBQb2ludDJEKTogUG9pbnQyRCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMudHJhbnNmb3JtLm94ICsgcC54ICogdGhpcy50cmFuc2Zvcm0udyxcbiAgICAgIHk6IHRoaXMudHJhbnNmb3JtLm95ICsgcC55ICogdGhpcy50cmFuc2Zvcm0uaCxcbiAgICB9O1xuICB9XG5cbiAgaGl0VGVzdChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHN0cmluZyB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgLy8gMS4gQ2hlY2sgZXhhY3QgcG9seWdvbiBjb250YWlubWVudFxuICAgIGZvciAoY29uc3QgY2ZnIG9mIERJU1RSSUNUUykge1xuICAgICAgY29uc3QgcG9seSA9IGNmZy5wb2x5Z29uLm1hcCgocCkgPT4gdGhpcy50b1NjcmVlbihwKSk7XG4gICAgICBpZiAodGhpcy5wb2ludEluUG9seSh4LCB5LCBwb2x5KSkge1xuICAgICAgICByZXR1cm4gY2ZnLmlkO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIE5lYXJlc3QgY2VudHJvaWQgZmFsbGJhY2sgd2l0aGluIGdlbmVyb3VzIHRvdWNoIHJhZGl1c1xuICAgIGxldCBiZXN0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDcyO1xuICAgIGZvciAoY29uc3QgY2ZnIG9mIERJU1RSSUNUUykge1xuICAgICAgY29uc3QgYyA9IHRoaXMudG9TY3JlZW4oY2ZnLmNlbnRlcik7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChjLnggLSB4LCBjLnkgLSB5KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0SWQgPSBjZmcuaWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0SWQ7XG4gIH1cblxuICBwcml2YXRlIHBvaW50SW5Qb2x5KHg6IG51bWJlciwgeTogbnVtYmVyLCBwb2x5OiBQb2ludDJEW10pOiBib29sZWFuIHtcbiAgICBsZXQgaW5zaWRlID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IDAsIGogPSBwb2x5Lmxlbmd0aCAtIDE7IGkgPCBwb2x5Lmxlbmd0aDsgaiA9IGkrKykge1xuICAgICAgY29uc3QgeGkgPSBwb2x5W2ldLng7XG4gICAgICBjb25zdCB5aSA9IHBvbHlbaV0ueTtcbiAgICAgIGNvbnN0IHhqID0gcG9seVtqXS54O1xuICAgICAgY29uc3QgeWogPSBwb2x5W2pdLnk7XG4gICAgICBjb25zdCBpbnRlcnNlY3QgPSB5aSA+IHkgIT09IHlqID4geSAmJiB4IDwgKCh4aiAtIHhpKSAqICh5IC0geWkpKSAvICh5aiAtIHlpICsgMC4wMDAwMSkgKyB4aTtcbiAgICAgIGlmIChpbnRlcnNlY3QpIGluc2lkZSA9ICFpbnNpZGU7XG4gICAgfVxuICAgIHJldHVybiBpbnNpZGU7XG4gIH1cblxuICByZW5kZXIoc25hcHNob3Q6IFNpbVNuYXBzaG90LCBkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHRTZWNvbmRzO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IFcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IEggPSB0aGlzLmhlaWdodDtcbiAgICBpZiAoVyA8IDIgfHwgSCA8IDIpIHJldHVybjtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgVywgSCk7XG5cbiAgICAvLyAxLiBCYXNlIHNhdGVsbGl0ZSBtYXBcbiAgICBpZiAodGhpcy5iZ1JlYWR5KSB7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgdGhpcy50cmFuc2Zvcm0ub3gsIHRoaXMudHJhbnNmb3JtLm95LCB0aGlzLnRyYW5zZm9ybS53LCB0aGlzLnRyYW5zZm9ybS5oKTtcbiAgICAgIC8vIERhcmtlbiBzbGlnaHRseSBzbyBkYXRhIG92ZXJsYXlzIHBvcFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDEzLCAyNCwgMC4zNCknO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIFcsIEgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwOTEyMjEnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIFcsIEgpO1xuICAgIH1cblxuICAgIC8vIDIuIFN1YnRsZSB0YWN0aWNhbCBzY2FubGluZSBzd2VlcFxuICAgIGNvbnN0IHN3ZWVwWCA9ICgodGhpcy5hbmltVGltZSAqIDAuMTQpICUgMS4zNSAtIDAuMTUpICogVztcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoc3dlZXBYIC0gNzAsIDAsIHN3ZWVwWCArIDE4LCAwKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAuODUsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4wNTUpJyk7XG4gICAgc3dlZXBHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjExLCAyMzgsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN3ZWVwR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgVywgSCk7XG5cbiAgICBjb25zdCBieUlkID0gbmV3IE1hcDxzdHJpbmcsIERpc3RyaWN0U3RhdGU+KCk7XG4gICAgZm9yIChjb25zdCBkIG9mIHNuYXBzaG90LmRpc3RyaWN0cykgYnlJZC5zZXQoZC5pZCwgZCk7XG5cbiAgICAvLyAzLiBEcmF3IGRpc3RyaWN0IHBvbHlnb25zIHRpbnRlZCBieSBsb2NhbCBpbmZlY3Rpb24gZGVuc2l0eVxuICAgIGZvciAoY29uc3QgY2ZnIG9mIERJU1RSSUNUUykge1xuICAgICAgY29uc3Qgc3QgPSBieUlkLmdldChjZmcuaWQpO1xuICAgICAgaWYgKCFzdCkgY29udGludWU7XG4gICAgICBjb25zdCBpbmZQY3QgPSAoc3QuaW5mZWN0ZWQgLyBzdC5wb3B1bGF0aW9uKSAqIDEwMDtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gc25hcHNob3Quc2VsZWN0ZWREaXN0cmljdElkID09PSBjZmcuaWQgJiYgc25hcHNob3Quc2NyZWVuICE9PSAndGl0bGUnO1xuICAgICAgY29uc3QgY29sb3IgPSB0aGlzLmluZmVjdGlvbkNvbG9yKGluZlBjdCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAoMi4yICsgTWF0aC5taW4oNCwgaW5mUGN0ICogMS4xKSkgKyBjZmcuY2VudGVyLnggKiA3KTtcbiAgICAgIGNvbnN0IGZpbGxBbHBoYSA9IE1hdGgubWluKDAuNDYsIDAuMTIgKyBpbmZQY3QgKiAwLjA4NSArIHB1bHNlICogTWF0aC5taW4oMC4xMSwgaW5mUGN0ICogMC4wMjUpKTtcblxuICAgICAgY29uc3QgcG9seSA9IGNmZy5wb2x5Z29uLm1hcCgocCkgPT4gdGhpcy50b1NjcmVlbihwKSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBwb2x5LmZvckVhY2goKHB0LCBpZHgpID0+IHtcbiAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhwdC54LCBwdC55KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB0LngsIHB0LnkpO1xuICAgICAgfSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgke2NvbG9yLnJ9LCAke2NvbG9yLmd9LCAke2NvbG9yLmJ9LCAke2ZpbGxBbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IHNlbGVjdGVkID8gMi40IDogMS4yNTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNlbGVjdGVkXG4gICAgICAgID8gJyMzOGJkZjgnXG4gICAgICAgIDogYHJnYmEoJHtjb2xvci5yfSwgJHtjb2xvci5nfSwgJHtjb2xvci5ifSwgJHtNYXRoLm1pbigwLjg1LCAwLjM1ICsgaW5mUGN0ICogMC4xNCkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBEcmF3IHRyYW5zaXQgY29tbXV0ZXIgbGlua3MgJiBhbmltYXRlZCBmbG93IGRvdHNcbiAgICBjb25zdCBkcmF3blBhaXJzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgZm9yIChjb25zdCBjZmcgb2YgRElTVFJJQ1RTKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy50b1NjcmVlbihjZmcuY2VudGVyKTtcbiAgICAgIGNvbnN0IHN0QSA9IGJ5SWQuZ2V0KGNmZy5pZCk7XG4gICAgICBmb3IgKGNvbnN0IG5pZCBvZiBjZmcubmVpZ2hib3JzKSB7XG4gICAgICAgIGNvbnN0IGtleSA9IGNmZy5pZCA8IG5pZCA/IGAke2NmZy5pZH1fJHtuaWR9YCA6IGAke25pZH1fJHtjZmcuaWR9YDtcbiAgICAgICAgaWYgKGRyYXduUGFpcnMuaGFzKGtleSkpIGNvbnRpbnVlO1xuICAgICAgICBkcmF3blBhaXJzLmFkZChrZXkpO1xuXG4gICAgICAgIGNvbnN0IG5DZmcgPSBESVNUUklDVFMuZmluZCgoZCkgPT4gZC5pZCA9PT0gbmlkKTtcbiAgICAgICAgY29uc3Qgc3RCID0gYnlJZC5nZXQobmlkKTtcbiAgICAgICAgaWYgKCFuQ2ZnIHx8ICFzdEEgfHwgIXN0QikgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgYiA9IHRoaXMudG9TY3JlZW4obkNmZy5jZW50ZXIpO1xuICAgICAgICBjb25zdCBhdmdJbmZQY3QgPSAoKHN0QS5pbmZlY3RlZCAvIHN0QS5wb3B1bGF0aW9uICsgc3RCLmluZmVjdGVkIC8gc3RCLnBvcHVsYXRpb24pICogNTApO1xuICAgICAgICBjb25zdCBjb2wgPSB0aGlzLmluZmVjdGlvbkNvbG9yKGF2Z0luZlBjdCk7XG5cbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKCR7Y29sLnJ9LCAke2NvbC5nfSwgJHtjb2wuYn0sIDAuMjgpYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCA1XSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICAvLyBBbmltYXRlZCB0cmFuc2l0IGRvdFxuICAgICAgICBjb25zdCB0ID0gKHRoaXMuYW5pbVRpbWUgKiAoMC4zNSArIHNuYXBzaG90LnNwZWVkICogMC4wOCkgKyBjZmcuY2VudGVyLnggKiAyLjEpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSBhLnggKyAoYi54IC0gYS54KSAqIHQ7XG4gICAgICAgIGNvbnN0IHB5ID0gYS55ICsgKGIueSAtIGEueSkgKiB0O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCAyLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKCR7Y29sLnJ9LCAke2NvbC5nfSwgJHtjb2wuYn0sIDAuODUpYDtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBEcmF3IHB1bHNpbmcgaG90c3BvdCByaW5ncywgbWVkaWNhbCBodWIgYmFkZ2UsIGFuZCBjcmlzcCBkaXN0cmljdCBjaGlwc1xuICAgIGNvbnN0IGNvbXBhY3QgPSBXIDwgNTQwO1xuICAgIGZvciAoY29uc3QgY2ZnIG9mIERJU1RSSUNUUykge1xuICAgICAgY29uc3Qgc3QgPSBieUlkLmdldChjZmcuaWQpO1xuICAgICAgaWYgKCFzdCkgY29udGludWU7XG4gICAgICBjb25zdCBjID0gdGhpcy50b1NjcmVlbihjZmcuY2VudGVyKTtcbiAgICAgIGNvbnN0IGluZlBjdCA9IChzdC5pbmZlY3RlZCAvIHN0LnBvcHVsYXRpb24pICogMTAwO1xuICAgICAgY29uc3QgY29sID0gdGhpcy5pbmZlY3Rpb25Db2xvcihpbmZQY3QpO1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSBzbmFwc2hvdC5zZWxlY3RlZERpc3RyaWN0SWQgPT09IGNmZy5pZCAmJiBzbmFwc2hvdC5zY3JlZW4gIT09ICd0aXRsZSc7XG5cbiAgICAgIC8vIENvbmNlbnRyaWMgb3V0YnJlYWsgcmlwcGxlXG4gICAgICBjb25zdCBwaGFzZSA9ICh0aGlzLmFuaW1UaW1lICogKDAuNjUgKyBNYXRoLm1pbigxLjQsIGluZlBjdCAqIDAuMzUpKSArIGNmZy5jZW50ZXIueSAqIDMpICUgMTtcbiAgICAgIGNvbnN0IG1heFIgPSAoY29tcGFjdCA/IDIyIDogMzQpICsgTWF0aC5taW4oMjQsIGluZlBjdCAqIDcpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjLngsIGMueSwgNiArIHBoYXNlICogbWF4UiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHtjb2wucn0sICR7Y29sLmd9LCAke2NvbC5ifSwgJHsoKDEgLSBwaGFzZSkgKiAwLjY1KS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ29yZSBub2RlIGRvdFxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjLngsIGMueSwgc2VsZWN0ZWQgPyA2LjUgOiA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYigke2NvbC5yfSwgJHtjb2wuZ30sICR7Y29sLmJ9KWA7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzZWxlY3RlZCA/ICcjZmZmZmZmJyA6ICcjMDgxMDFlJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTGFiZWwgY2hpcCAoY2xhbXBlZCBpbnNpZGUgY2FudmFzIGJvdW5kcylcbiAgICAgIGNvbnN0IHNob3J0TmFtZSA9IGNvbXBhY3QgPyBjZmcubmFtZS5zcGxpdCgnICcpWzBdIDogY2ZnLm5hbWU7XG4gICAgICBjb25zdCBzdGF0U3RyID0gYCR7aW5mUGN0LnRvRml4ZWQoMSl9JSBJTkZgO1xuICAgICAgY29uc3QgdGFnU3RyID0gc3QuZGlzcnVwdGlvblRhZztcblxuICAgICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY29uc3QgbmFtZVcgPSBjdHgubWVhc3VyZVRleHQoc2hvcnROYW1lKS53aWR0aDtcbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyA6ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IHN0YXRXID0gY3R4Lm1lYXN1cmVUZXh0KHN0YXRTdHIpLndpZHRoO1xuICAgICAgY29uc3QgY2hpcFcgPSBNYXRoLm1heChuYW1lVywgc3RhdFcpICsgMTY7XG4gICAgICBjb25zdCBjaGlwSCA9IHRhZ1N0ciA/IChjb21wYWN0ID8gNDAgOiA0NCkgOiBjb21wYWN0ID8gMjkgOiAzMztcblxuICAgICAgbGV0IGJ4ID0gYy54IC0gY2hpcFcgKiAwLjU7XG4gICAgICBsZXQgYnkgPSBjLnkgKyAxMDtcbiAgICAgIGJ4ID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oVyAtIGNoaXBXIC0gOCwgYngpKTtcbiAgICAgIGJ5ID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oSCAtIGNoaXBIIC0gOCwgYnkpKTtcblxuICAgICAgLy8gQ2hpcCBiYWNraW5nIHBsYXRlXG4gICAgICBjdHguZmlsbFN0eWxlID0gc2VsZWN0ZWQgPyAncmdiYSgxMiwgMjYsIDQ2LCAwLjk0KScgOiAncmdiYSg4LCAxNiwgMzAsIDAuODQpJztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYngsIGJ5LCBjaGlwVywgY2hpcEgsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBzZWxlY3RlZCA/IDEuNiA6IDE7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzZWxlY3RlZCA/ICcjMzhiZGY4JyA6IGByZ2JhKCR7Y29sLnJ9LCAke2NvbC5nfSwgJHtjb2wuYn0sIDAuNTUpYDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRGlzdHJpY3QgbmFtZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChzaG9ydE5hbWUsIGJ4ICsgY2hpcFcgKiAwLjUsIGJ5ICsgNCk7XG5cbiAgICAgIC8vIFN0YXQgbGluZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2IoJHtjb2wucn0sICR7Y29sLmd9LCAke2NvbC5ifSlgO1xuICAgICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnIDogJzcwMCAxMC41cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFRleHQoc3RhdFN0ciwgYnggKyBjaGlwVyAqIDAuNSwgYnkgKyAoY29tcGFjdCA/IDE2IDogMTgpKTtcblxuICAgICAgLy8gRGlzcnVwdGlvbiB0YWcgcGlsbCBpZiBhY3RpdmVcbiAgICAgIGlmICh0YWdTdHIpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDguNXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFRleHQoYCEgJHt0YWdTdHJ9YCwgYnggKyBjaGlwVyAqIDAuNSwgYnkgKyAoY29tcGFjdCA/IDI4IDogMzEpKTtcbiAgICAgIH1cblxuICAgICAgLy8gTWVkaWNhbCBodWIgaW5kaWNhdG9yIG9uIENpdmljIENlbnRlclxuICAgICAgaWYgKGNmZy5pc01lZGljYWxIdWIpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCcrIElDVSBIVUInLCBjLngsIGMueSAtIDE4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA2LiBTdWJ0bGUgdmlnbmV0dGUgZWRnZVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChXICogMC41LCBIICogMC41LCBNYXRoLm1pbihXLCBIKSAqIDAuMzUsIFcgKiAwLjUsIEggKiAwLjUsIE1hdGgubWF4KFcsIEgpICogMC43Mik7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLDAsMCwwKScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgOSwgMTgsIDAuNDUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgVywgSCk7XG4gIH1cblxuICBwcml2YXRlIGluZmVjdGlvbkNvbG9yKGluZlBjdDogbnVtYmVyKTogeyByOiBudW1iZXI7IGc6IG51bWJlcjsgYjogbnVtYmVyIH0ge1xuICAgIGlmIChpbmZQY3QgPCAwLjcpIHtcbiAgICAgIHJldHVybiB7IHI6IDM0LCBnOiAyMTEsIGI6IDIzOCB9OyAvLyBjeWFuXG4gICAgfVxuICAgIGlmIChpbmZQY3QgPCAyLjApIHtcbiAgICAgIGNvbnN0IHQgPSAoaW5mUGN0IC0gMC43KSAvIDEuMztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHI6IE1hdGgucm91bmQoMzQgKyAoMjQ1IC0gMzQpICogdCksXG4gICAgICAgIGc6IE1hdGgucm91bmQoMjExICsgKDE1OCAtIDIxMSkgKiB0KSxcbiAgICAgICAgYjogTWF0aC5yb3VuZCgyMzggKyAoMTEgLSAyMzgpICogdCksXG4gICAgICB9O1xuICAgIH1cbiAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgKGluZlBjdCAtIDIuMCkgLyAyLjIpO1xuICAgIHJldHVybiB7XG4gICAgICByOiBNYXRoLnJvdW5kKDI0NSArICgyNDQgLSAyNDUpICogdCksXG4gICAgICBnOiBNYXRoLnJvdW5kKDE1OCArICg2MyAtIDE1OCkgKiB0KSxcbiAgICAgIGI6IE1hdGgucm91bmQoMTEgKyAoOTQgLSAxMSkgKiB0KSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHg6IG51bWJlciwgeTogbnVtYmVyLCB3OiBudW1iZXIsIGg6IG51bWJlciwgcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNpbVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgRXBpZGVtaWNDaGFydFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gNTAwO1xuICBwcml2YXRlIGhlaWdodCA9IDE4MDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjaGFydCBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoIDwgMiB8fCByZWN0LmhlaWdodCA8IDIpIHJldHVybjtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLnJvdW5kKHJlY3Qud2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChyZWN0LmhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHJlbmRlcihzbmFwc2hvdDogU2ltU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBXID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBIID0gdGhpcy5oZWlnaHQ7XG4gICAgaWYgKFcgPCAyIHx8IEggPCAyKSByZXR1cm47XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIFcsIEgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA4MTEyMCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIFcsIEgpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IEggPCAxNDAgfHwgVyA8IDM2MDtcbiAgICBjb25zdCBwYWRMID0gY29tcGFjdCA/IDM4IDogNDY7XG4gICAgY29uc3QgcGFkUiA9IGNvbXBhY3QgPyAxMiA6IDE2O1xuICAgIGNvbnN0IHBhZFQgPSBjb21wYWN0ID8gMTggOiAyMjtcbiAgICBjb25zdCBwYWRCID0gY29tcGFjdCA/IDIwIDogMjQ7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCgyMCwgVyAtIHBhZEwgLSBwYWRSKTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDIwLCBIIC0gcGFkVCAtIHBhZEIpO1xuXG4gICAgLy8gRHluYW1pYyBZIHNjYWxlIGZvciBJQ1UgSG9zcGl0YWxpemF0aW9ucyAoYWx3YXlzIHNob3dzIElDVSB0aHJlc2hvbGQgY29tZm9ydGFibHkpXG4gICAgbGV0IG1heEhvc3BTZWVuID0gc25hcHNob3QuaWN1Q2FwYWNpdHkgKiAxLjQ1O1xuICAgIGZvciAoY29uc3QgcHQgb2Ygc25hcHNob3QuaGlzdG9yeSkge1xuICAgICAgaWYgKHB0Lmhvc3BpdGFsaXplZCAqIDEuMTUgPiBtYXhIb3NwU2Vlbikge1xuICAgICAgICBtYXhIb3NwU2VlbiA9IHB0Lmhvc3BpdGFsaXplZCAqIDEuMTU7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IG1heFkgPSBNYXRoLmNlaWwobWF4SG9zcFNlZW4gLyAyMDApICogMjAwO1xuXG4gICAgY29uc3QgeE9mRGF5ID0gKGQ6IG51bWJlcikgPT4gcGFkTCArIChkIC8gc25hcHNob3QubWF4RGF5cykgKiBwbG90VztcbiAgICBjb25zdCB5T2ZIb3NwID0gKGg6IG51bWJlcikgPT4gcGFkVCArIHBsb3RIIC0gKE1hdGgubWluKGgsIG1heFkpIC8gbWF4WSkgKiBwbG90SDtcblxuICAgIC8vIDEuIERhbmdlciB6b25lIGFib3ZlIElDVSBDYXBhY2l0eVxuICAgIGNvbnN0IGljdVkgPSB5T2ZIb3NwKHNuYXBzaG90LmljdUNhcGFjaXR5KTtcbiAgICBjb25zdCBkYW5nZXJHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBhZFQsIDAsIGljdVkpO1xuICAgIGRhbmdlckdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjI0KScpO1xuICAgIGRhbmdlckdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjA2KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBkYW5nZXJHcmFkO1xuICAgIGN0eC5maWxsUmVjdChwYWRMLCBwYWRULCBwbG90VywgTWF0aC5tYXgoMCwgaWN1WSAtIHBhZFQpKTtcblxuICAgIC8vIDIuIFN1YnRsZSBncmlkbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjEyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgeVRpY2tzID0gWzAsIE1hdGgucm91bmQobWF4WSAqIDAuNSksIG1heFldO1xuICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Yic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgZm9yIChjb25zdCB2YWwgb2YgeVRpY2tzKSB7XG4gICAgICBjb25zdCB5ID0geU9mSG9zcCh2YWwpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwYWRMLCB5KTtcbiAgICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsVGV4dCh2YWwgPj0gMTAwMCA/IGAkeyh2YWwgLyAxMDAwKS50b0ZpeGVkKDEpfWtgIDogYCR7dmFsfWAsIHBhZEwgLSA2LCB5KTtcbiAgICB9XG5cbiAgICBjb25zdCB4VGlja3MgPSBbMCwgMzAsIDYwLCA5MF07XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBmb3IgKGNvbnN0IGQgb2YgeFRpY2tzKSB7XG4gICAgICBjb25zdCB4ID0geE9mRGF5KGQpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBwYWRUKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgcGFkVCArIHBsb3RIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsVGV4dChgRCR7ZH1gLCB4LCBwYWRUICsgcGxvdEggKyA1KTtcbiAgICB9XG5cbiAgICAvLyAzLiBWYXJpYW50IEIuNCB2ZXJ0aWNhbCBtYXJrZXIgaWYgdHJpZ2dlcmVkXG4gICAgaWYgKHNuYXBzaG90LnZhcmlhbnREYXkgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHZ4ID0geE9mRGF5KHNuYXBzaG90LnZhcmlhbnREYXkpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC43NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh2eCwgcGFkVCk7XG4gICAgICBjdHgubGluZVRvKHZ4LCBwYWRUICsgcGxvdEgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCA5LjVweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFRleHQoJ1ZBUklBTlQgQi40JywgTWF0aC5taW4odnggKyA0LCBwYWRMICsgcGxvdFcgLSA3MiksIHBhZFQgKyAzKTtcbiAgICB9XG5cbiAgICAvLyA0LiBJQ1UgQ2FwYWNpdHkgZGFzaGVkIGNyaW1zb24gdGhyZXNob2xkIGxpbmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjQzZjVlJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIGljdVkpO1xuICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCBpY3VZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiNzE4NSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDkuNXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFRleHQoYElDVSBDQVAgJHtzbmFwc2hvdC5pY3VDYXBhY2l0eX1gLCBwYWRMICsgcGxvdFcgLSA0LCBpY3VZIC0gMyk7XG5cbiAgICBjb25zdCBoaXN0ID0gc25hcHNob3QuaGlzdG9yeTtcbiAgICBpZiAoaGlzdC5sZW5ndGggPiAwKSB7XG4gICAgICAvLyA1LiBJbmZlY3RlZCAlIHNlY29uZGFyeSBjdXJ2ZSAoYW1iZXIsIHNjYWxlZCBzbyA1JSBpbmYgLT4gfjgwJSBwbG90IGhlaWdodClcbiAgICAgIGNvbnN0IGluZk1heFBjdCA9IE1hdGgubWF4KDQuNSwgLi4uaGlzdC5tYXAoKHApID0+IHAuaW5mZWN0ZWRQY3QgKiAxLjE1KSk7XG4gICAgICBjb25zdCB5T2ZJbmYgPSAocGN0OiBudW1iZXIpID0+IHBhZFQgKyBwbG90SCAtIChNYXRoLm1pbihwY3QsIGluZk1heFBjdCkgLyBpbmZNYXhQY3QpICogcGxvdEg7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGhpc3QuZm9yRWFjaCgocHQsIGkpID0+IHtcbiAgICAgICAgY29uc3QgeCA9IHhPZkRheShwdC5kYXkpO1xuICAgICAgICBjb25zdCB5ID0geU9mSW5mKHB0LmluZmVjdGVkUGN0KTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjY1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyA2LiBIb3NwaXRhbGl6YXRpb25zIHByaW1hcnkgYXJlYSArIGN1cnZlIChjeWFuIHdoZW4gc2FmZSwgY3JpbXNvbiB3aGVuIG92ZXIgSUNVIGNhcClcbiAgICAgIGNvbnN0IG92ZXJDYXAgPSBzbmFwc2hvdC5ob3NwaXRhbGl6ZWQgPiBzbmFwc2hvdC5pY3VDYXBhY2l0eTtcbiAgICAgIGNvbnN0IGxpbmVDb2wgPSBvdmVyQ2FwID8gJyNmNDNmNWUnIDogJyMyMmQzZWUnO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBoaXN0LmZvckVhY2goKHB0LCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IHggPSB4T2ZEYXkocHQuZGF5KTtcbiAgICAgICAgY29uc3QgeSA9IHlPZkhvc3AocHQuaG9zcGl0YWxpemVkKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH0pO1xuICAgICAgY29uc3QgbGFzdFB0ID0gaGlzdFtoaXN0Lmxlbmd0aCAtIDFdO1xuICAgICAgY3R4LmxpbmVUbyh4T2ZEYXkobGFzdFB0LmRheSksIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHgubGluZVRvKHhPZkRheShoaXN0WzBdLmRheSksIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICAgIGNvbnN0IGFyZWFHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBhZFQsIDAsIHBhZFQgKyBwbG90SCk7XG4gICAgICBpZiAob3ZlckNhcCkge1xuICAgICAgICBhcmVhR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ0LCA2MywgOTQsIDAuNDIpJyk7XG4gICAgICAgIGFyZWFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDQsIDYzLCA5NCwgMC4wMyknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFyZWFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMzYpJyk7XG4gICAgICAgIGFyZWFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDMpJyk7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFN0eWxlID0gYXJlYUdyYWQ7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBoaXN0LmZvckVhY2goKHB0LCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IHggPSB4T2ZEYXkocHQuZGF5KTtcbiAgICAgICAgY29uc3QgeSA9IHlPZkhvc3AocHQuaG9zcGl0YWxpemVkKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbGluZUNvbDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIExpdmUgcGxheWhlYWQgZG90XG4gICAgICBjb25zdCBseCA9IHhPZkRheShsYXN0UHQuZGF5KTtcbiAgICAgIGNvbnN0IGx5ID0geU9mSG9zcChsYXN0UHQuaG9zcGl0YWxpemVkKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobHgsIGx5LCA0LjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsaW5lQ29sO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gQ3Jpc3AgdG9wLWxlZnQgaW5saW5lIGxlZ2VuZFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzIyZDNlZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdcdTI1MDEgSUNVIEJFRFMnLCBwYWRMLCA0KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgIGN0eC5maWxsVGV4dCgnXHUyNTAxIElORkVDVEVEICUnLCBwYWRMICsgODQsIDQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ3Jpc2lzRXZlbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBWQVJJQU5UX0VNRVJHRU5DRV9FVkVOVDogQ3Jpc2lzRXZlbnQgPSB7XG4gIGlkOiAndmFyaWFudF9iNCcsXG4gIHRpdGxlOiAnVkFSSUFOVCBCLjQgXCJBRVRIRVJcIiBERVRFQ1RFRCcsXG4gIGNhdGVnb3J5OiAndmFyaWFudCcsXG4gIHNldmVyaXR5OiAnY3JpdGljYWwnLFxuICBoZWFkbGluZTogJ0dlbm9taWMgc2VxdWVuY2luZyBjb25maXJtcyBhIGhpZ2gtdHJhbnNtaXNzaW9uIHJlc3BpcmF0b3J5IHN1Yi12YXJpYW50LicsXG4gIGRlc2NyaXB0aW9uOlxuICAgICdCYXNlIHRyYW5zbWlzc2lvbiAoUjApIHN1cmdlcyBmcm9tIDIuNTUgdG8gMy43NSBhY3Jvc3MgYWxsIGRpc3RyaWN0cy4gU3VwcGx5IGNoYWlucyBhbmQgcHVibGljIGNvbXBsaWFuY2Ugd2lsbCBmYWNlIGhlaWdodGVuZWQgc3RyZXNzIG92ZXIgdGhlIGNvbWluZyB3ZWVrcy4nLFxuICBkaXN0cmljdElkOiAnbWlkdG93bicsXG4gIG9wdGlvbnM6IFtcbiAgICB7XG4gICAgICBsYWJlbDogJ0VtZXJnZW5jeSBMYWIgU3VyZ2UnLFxuICAgICAgdHJhZGVvZmY6ICctOCBTdXBwbHkgfCArNCBUcnVzdCB8IFJ0IFx1MDBENzAuOTIgZm9yIDEyZCcsXG4gICAgICBzdXBwbHlEZWx0YTogLTgsXG4gICAgICB0cnVzdERlbHRhOiA0LFxuICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgbGFiZWw6ICdWYXJpYW50IFN1cmdlIExhYnMnLFxuICAgICAgICBjYXRlZ29yeTogJ21pdGlnYXRpb24nLFxuICAgICAgICBkYXlzUmVtYWluaW5nOiAxMixcbiAgICAgICAgcnRNdWx0OiAwLjkyLFxuICAgICAgfSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGxhYmVsOiAnVHJhbnNwYXJlbnQgUHVibGljIEJyaWVmaW5nJyxcbiAgICAgIHRyYWRlb2ZmOiAnKzkgVHJ1c3QgfCArMiBTdXBwbHkgfCBTdGVhZHkgYmFzZWxpbmUnLFxuICAgICAgdHJ1c3REZWx0YTogOSxcbiAgICAgIHN1cHBseURlbHRhOiAyLFxuICAgIH0sXG4gIF0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIENyaXNpc0V2ZW50VGVtcGxhdGUge1xuICBpZDogc3RyaW5nO1xuICBtaW5EYXk6IG51bWJlcjtcbiAgcmVxdWlyZXNWYXJpYW50PzogYm9vbGVhbjtcbiAgY29uZGl0aW9uPzogKGN0eDoge1xuICAgIGdhdGhlcmluZ0xldmVsOiBudW1iZXI7XG4gICAgdGVzdGluZ0xldmVsOiBudW1iZXI7XG4gICAgdmF4TGV2ZWw6IG51bWJlcjtcbiAgICB0cnVzdDogbnVtYmVyO1xuICAgIHN1cHBseTogbnVtYmVyO1xuICAgIGhvc3BSYXRpbzogbnVtYmVyO1xuICB9KSA9PiBib29sZWFuO1xuICBldmVudDogQ3Jpc2lzRXZlbnQ7XG59XG5cbmV4cG9ydCBjb25zdCBDUklTSVNfUE9PTDogQ3Jpc2lzRXZlbnRUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgaWQ6ICdwYW5pY19idXlpbmcnLFxuICAgIG1pbkRheTogMzMsXG4gICAgcmVxdWlyZXNWYXJpYW50OiB0cnVlLFxuICAgIGV2ZW50OiB7XG4gICAgICBpZDogJ3BhbmljX2J1eWluZycsXG4gICAgICB0aXRsZTogJ1BBTklDIEJVWUlORyAmIEVNUFRZIFNIRUxWRVMnLFxuICAgICAgY2F0ZWdvcnk6ICdzdXBwbHknLFxuICAgICAgc2V2ZXJpdHk6ICd3YXJuaW5nJyxcbiAgICAgIGhlYWRsaW5lOiAnUmV0YWlsIHNoZWx2ZXMgY2xlYXJlZCBpbiBFYXN0c2lkZSBDb21tb25zIGFmdGVyIHZhcmlhbnQgbmV3cy4nLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdFcnJhdGljIGhvdXNlaG9sZCBzdG9ja3BpbGluZyBpcyBkaXNydXB0aW5nIGdyb2NlcnkgYW5kIHBoYXJtYWN5IGxvZ2lzdGljcywgZXJvZGluZyBwdWJsaWMgY2FsbSBhbmQgY2l0eXdpZGUgc3VwcGx5LicsXG4gICAgICBkaXN0cmljdElkOiAnZWFzdHNpZGUnLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdPcGVuIEVtZXJnZW5jeSBTdXBwbHkgQ29ycmlkb3InLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTkgU3VwcGx5IHwgKzYgVHJ1c3QgfCBDbGVhcnMgcGFuaWMgcXVpY2tseScsXG4gICAgICAgICAgc3VwcGx5RGVsdGE6IC05LFxuICAgICAgICAgIHRydXN0RGVsdGE6IDYsXG4gICAgICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnU3VwcGx5IENvcnJpZG9yIEFjdGl2ZScsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ21pdGlnYXRpb24nLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogOCxcbiAgICAgICAgICAgIHN1cHBseVBlckRheTogMC42LFxuICAgICAgICAgICAgZGlzdHJpY3RJZDogJ2Vhc3RzaWRlJyxcbiAgICAgICAgICAgIGRpc3RyaWN0VGFnOiAnU1VQUExZIENPUlJJRE9SJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdFbmZvcmNlIFB1cmNoYXNlIExpbWl0cycsXG4gICAgICAgICAgdHJhZGVvZmY6ICcrNCBTdXBwbHkgfCAtNyBUcnVzdCB8IE1pbGQgdW5yZXN0ICg4ZCknLFxuICAgICAgICAgIHN1cHBseURlbHRhOiA0LFxuICAgICAgICAgIHRydXN0RGVsdGE6IC03LFxuICAgICAgICAgIGFkZE1vZGlmaWVyOiB7XG4gICAgICAgICAgICBsYWJlbDogJ0VtcHR5IFNoZWx2ZXMgLyBSYXRpb25pbmcnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzdXBwbHknLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogOCxcbiAgICAgICAgICAgIHRydXN0UGVyRGF5OiAtMC4zNSxcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICdlYXN0c2lkZScsXG4gICAgICAgICAgICBkaXN0cmljdFRhZzogJ0VNUFRZIFNIRUxWRVMnLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Rlc3Rpbmdfc2hvcnRhZ2UnLFxuICAgIG1pbkRheTogMzcsXG4gICAgcmVxdWlyZXNWYXJpYW50OiB0cnVlLFxuICAgIGV2ZW50OiB7XG4gICAgICBpZDogJ3Rlc3Rpbmdfc2hvcnRhZ2UnLFxuICAgICAgdGl0bGU6ICdURVNUSU5HIEtJVCBTSE9SVEFHRScsXG4gICAgICBjYXRlZ29yeTogJ3N1cHBseScsXG4gICAgICBzZXZlcml0eTogJ2NyaXRpY2FsJyxcbiAgICAgIGhlYWRsaW5lOiAnUmVhZ2VudCBiYWNrbG9nIGhpdHMgbXVuaWNpcGFsIHRlc3RpbmcgaHVicy4nLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdSYXBpZCBhbnRpZ2VuIGFuZCBQQ1IgdGVzdGluZyBraXRzIGFyZSBydW5uaW5nIGNyaXRpY2FsbHkgbG93LiBXaXRob3V0IGludGVydmVudGlvbiwgVGVzdGluZyAmIFRyYWNpbmcgZWZmaWNpZW5jeSBkcm9wcyBieSA0NSUgZm9yIDEwIGRheXMuJyxcbiAgICAgIGRpc3RyaWN0SWQ6ICdjaXZpYycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1ByaW9yaXR5IExhYiBSZWFsbG9jYXRpb24nLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTExIFN1cHBseSB8IEtlZXBzIGZ1bGwgVGVzdGluZyBlZmZpY2llbmN5JyxcbiAgICAgICAgICBzdXBwbHlEZWx0YTogLTExLFxuICAgICAgICAgIHRydXN0RGVsdGE6IDMsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1N5bXB0b20gJiBXYXN0ZXdhdGVyIFRyaWFnZScsXG4gICAgICAgICAgdHJhZGVvZmY6ICdGcmVlIHwgVGVzdGluZyBcdTAwRDcwLjY1IGVmZmljaWVuY3kgZm9yIDEwZCcsXG4gICAgICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnVGVzdGluZyBLaXQgU2hvcnRhZ2UnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzdXBwbHknLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogMTAsXG4gICAgICAgICAgICB0ZXN0aW5nTXVsdDogMC42NSxcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICdjaXZpYycsXG4gICAgICAgICAgICBkaXN0cmljdFRhZzogJ0tJVCBTSE9SVEFHRScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAndmFjY2luZV9kZWxheScsXG4gICAgbWluRGF5OiA0MixcbiAgICByZXF1aXJlc1ZhcmlhbnQ6IHRydWUsXG4gICAgZXZlbnQ6IHtcbiAgICAgIGlkOiAndmFjY2luZV9kZWxheScsXG4gICAgICB0aXRsZTogJ1ZBQ0NJTkUgREVMSVZFUlkgREVMQVknLFxuICAgICAgY2F0ZWdvcnk6ICdzdXBwbHknLFxuICAgICAgc2V2ZXJpdHk6ICd3YXJuaW5nJyxcbiAgICAgIGhlYWRsaW5lOiAnQ29sZC1jaGFpbiBzaGlwbWVudCBzdGFsbGVkIGF0IEhhcmJvciBXYXJkLicsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ1BvcnQgY29uZ2VzdGlvbiBoYXMgZGVsYXllZCB0aGUgbmV4dCBjb2xkLWNoYWluIHZhY2NpbmUgYmF0Y2guIEltbXVuaXphdGlvbiBzcGVlZCB3aWxsIHN0YWxsIHVubGVzcyBleHBlZGl0ZWQgb3IgcmUtc2NoZWR1bGVkLicsXG4gICAgICBkaXN0cmljdElkOiAnaGFyYm9yJyxcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnQ2hhcnRlciBBaXItRnJlaWdodCBSZXN1cHBseScsXG4gICAgICAgICAgdHJhZGVvZmY6ICctMTAgU3VwcGx5IHwgKzMgVHJ1c3QgfCBGdWxsIFZheCBzcGVlZCcsXG4gICAgICAgICAgc3VwcGx5RGVsdGE6IC0xMCxcbiAgICAgICAgICB0cnVzdERlbHRhOiAzLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdFeHRlbmQgRG9zZSBJbnRlcnZhbHMnLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTQgVHJ1c3QgfCBWYXggc3BlZWQgXHUwMEQ3MC42MCBmb3IgMTBkJyxcbiAgICAgICAgICB0cnVzdERlbHRhOiAtNCxcbiAgICAgICAgICBhZGRNb2RpZmllcjoge1xuICAgICAgICAgICAgbGFiZWw6ICdWYWNjaW5lIERlbGl2ZXJ5IERlbGF5JyxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnc3VwcGx5JyxcbiAgICAgICAgICAgIGRheXNSZW1haW5pbmc6IDEwLFxuICAgICAgICAgICAgdmF4TXVsdDogMC42MCxcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICdoYXJib3InLFxuICAgICAgICAgICAgZGlzdHJpY3RUYWc6ICdWQVggREVMQVknLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BwZV9yYXRpb25pbmcnLFxuICAgIG1pbkRheTogNDgsXG4gICAgcmVxdWlyZXNWYXJpYW50OiB0cnVlLFxuICAgIGV2ZW50OiB7XG4gICAgICBpZDogJ3BwZV9yYXRpb25pbmcnLFxuICAgICAgdGl0bGU6ICdQUk9URUNUSVZFIEdFQVIgUkFUSU9OSU5HJyxcbiAgICAgIGNhdGVnb3J5OiAnc3VwcGx5JyxcbiAgICAgIHNldmVyaXR5OiAnY3JpdGljYWwnLFxuICAgICAgaGVhZGxpbmU6ICdIb3NwaXRhbCByZXNwaXJhdG9ycyBhbmQgZ293bnMgYmVsb3cgNy1kYXkgcmVzZXJ2ZS4nLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdQcm90ZWN0aXZlIGdlYXIgcmF0aW9uaW5nIGluY3JlYXNlcyBob3NwaXRhbCBzdGFmZiBmYXRpZ3VlIGFuZCByYWlzZXMgZWZmZWN0aXZlIElDVSBidXJkZW4gdW5sZXNzIGluZHVzdHJpYWwgc3RvY2twaWxlcyBhcmUgcmVkaXJlY3RlZC4nLFxuICAgICAgZGlzdHJpY3RJZDogJ2NpdmljJyxcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnUmVxdWlzaXRpb24gSW5kdXN0cmlhbCBQUEUnLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTEyIFN1cHBseSB8ICs1IFRydXN0IHwgUHJvdGVjdHMgSUNVIHJhdGlvJyxcbiAgICAgICAgICBzdXBwbHlEZWx0YTogLTEyLFxuICAgICAgICAgIHRydXN0RGVsdGE6IDUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1N0cmljdCBIb3NwaXRhbCBSYXRpb25pbmcnLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTYgVHJ1c3QgfCBJQ1UgbG9hZCArMTglIGZvciAxMGQnLFxuICAgICAgICAgIHRydXN0RGVsdGE6IC02LFxuICAgICAgICAgIGFkZE1vZGlmaWVyOiB7XG4gICAgICAgICAgICBsYWJlbDogJ1BQRSBSYXRpb25pbmcnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzdXBwbHknLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogMTAsXG4gICAgICAgICAgICBob3NwUmF0ZU11bHQ6IDEuMTgsXG4gICAgICAgICAgICBkaXN0cmljdElkOiAnY2l2aWMnLFxuICAgICAgICAgICAgZGlzdHJpY3RUYWc6ICdQUEUgUkFUSU9OSU5HJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjdXJmZXdfcHJvdGVzdHMnLFxuICAgIG1pbkRheTogMTgsXG4gICAgY29uZGl0aW9uOiAoY3R4KSA9PiBjdHguZ2F0aGVyaW5nTGV2ZWwgPj0gMiB8fCBjdHgudHJ1c3QgPCA2NCxcbiAgICBldmVudDoge1xuICAgICAgaWQ6ICdjdXJmZXdfcHJvdGVzdHMnLFxuICAgICAgdGl0bGU6ICdDVVJGRVcgUFJPVEVTVFMgSU4gTUlEVE9XTicsXG4gICAgICBjYXRlZ29yeTogJ2NpdmljJyxcbiAgICAgIHNldmVyaXR5OiAnY3JpdGljYWwnLFxuICAgICAgaGVhZGxpbmU6ICdDcm93ZHMgZ2F0aGVyIGRvd250b3duIHByb3Rlc3RpbmcgcHJvbG9uZ2VkIGdhdGhlcmluZyBsaW1pdHMuJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnUHVibGljIGZhdGlndWUgaGFzIHNwYXJrZWQgb3JnYW5pemVkIGN1cmZldyBkZW1vbnN0cmF0aW9ucyBpbiBNaWR0b3duIENvcmUsIGxvd2VyaW5nIGNvbXBsaWFuY2UgYW5kIHByZXNzdXJpbmcgY2l0eSBsZWFkZXJzaGlwLicsXG4gICAgICBkaXN0cmljdElkOiAnbWlkdG93bicsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1Rvd24gSGFsbCAmIEVhc2UgUmVzdHJpY3Rpb25zJyxcbiAgICAgICAgICB0cmFkZW9mZjogJysxMCBUcnVzdCB8IEdhdGhlcmluZyBMaW1pdHMgLTEgfCBSdCBcdTAwRDcxLjA2ICg2ZCknLFxuICAgICAgICAgIHRydXN0RGVsdGE6IDEwLFxuICAgICAgICAgIHBvbGljeUFkanVzdDogeyBnYXRoZXJpbmc6IC0xIH0sXG4gICAgICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnUG9zdC1SYWxseSBUcmFuc2l0aW9uJyxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnY2l2aWMnLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogNixcbiAgICAgICAgICAgIHJ0TXVsdDogMS4wNixcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICdtaWR0b3duJyxcbiAgICAgICAgICAgIGRpc3RyaWN0VGFnOiAnUFJPVEVTVCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnTWFpbnRhaW4gU3RyaWN0IEVuZm9yY2VtZW50JyxcbiAgICAgICAgICB0cmFkZW9mZjogJy0xMSBUcnVzdCB8IEtlZXBzIGxpbWl0cyB8IENvbXBsaWFuY2UgZGlwICg4ZCknLFxuICAgICAgICAgIHRydXN0RGVsdGE6IC0xMSxcbiAgICAgICAgICBhZGRNb2RpZmllcjoge1xuICAgICAgICAgICAgbGFiZWw6ICdDdXJmZXcgUHJvdGVzdHMnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjaXZpYycsXG4gICAgICAgICAgICBkYXlzUmVtYWluaW5nOiA4LFxuICAgICAgICAgICAgcnRNdWx0OiAxLjEyLFxuICAgICAgICAgICAgdHJ1c3RQZXJEYXk6IC0wLjQ1LFxuICAgICAgICAgICAgZGlzdHJpY3RJZDogJ21pZHRvd24nLFxuICAgICAgICAgICAgZGlzdHJpY3RUYWc6ICdDVVJGRVcgUFJPVEVTVCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3R1ZGVudF93YWxrb3V0cycsXG4gICAgbWluRGF5OiAyNCxcbiAgICBjb25kaXRpb246IChjdHgpID0+IGN0eC5nYXRoZXJpbmdMZXZlbCA+PSAxIHx8IGN0eC50cnVzdCA8IDcyLFxuICAgIGV2ZW50OiB7XG4gICAgICBpZDogJ3N0dWRlbnRfd2Fsa291dHMnLFxuICAgICAgdGl0bGU6ICdVTklWRVJTSVRZIFNUVURFTlQgV0FMS09VVFMnLFxuICAgICAgY2F0ZWdvcnk6ICdjaXZpYycsXG4gICAgICBzZXZlcml0eTogJ3dhcm5pbmcnLFxuICAgICAgaGVhZGxpbmU6ICdDYW1wdXMgY29hbGl0aW9uIHN0YWdlcyB3YWxrb3V0IG92ZXIgaW5jb25zaXN0ZW50IGhlYWx0aCBydWxlcy4nLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdTdHVkZW50cyBpbiBVbml2ZXJzaXR5IEhlaWdodHMgZGVtYW5kIGJldHRlciB2ZW50aWxhdGlvbiBhbmQgcmFwaWQgdGVzdGluZyBpbnN0ZWFkIG9mIGJsYW5rZXQgY2xvc3VyZXMuJyxcbiAgICAgIGRpc3RyaWN0SWQ6ICd1bml2ZXJzaXR5JyxcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnRnVuZCBDYW1wdXMgSEVQQSAmIFJhcGlkIEtpdHMnLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTggU3VwcGx5IHwgKzkgVHJ1c3QgfCBDdXRzIGNhbXB1cyBzcHJlYWQnLFxuICAgICAgICAgIHN1cHBseURlbHRhOiAtOCxcbiAgICAgICAgICB0cnVzdERlbHRhOiA5LFxuICAgICAgICAgIGFkZE1vZGlmaWVyOiB7XG4gICAgICAgICAgICBsYWJlbDogJ0NhbXB1cyBTYWZlLUFpciBQYWN0JyxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnbWl0aWdhdGlvbicsXG4gICAgICAgICAgICBkYXlzUmVtYWluaW5nOiAxMCxcbiAgICAgICAgICAgIHJ0TXVsdDogMC45NCxcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICd1bml2ZXJzaXR5JyxcbiAgICAgICAgICAgIGRpc3RyaWN0VGFnOiAnU0FGRS1BSVIgUEFDVCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnSXNzdWUgUmVtb3RlLU9ubHkgTWFuZGF0ZScsXG4gICAgICAgICAgdHJhZGVvZmY6ICctOSBUcnVzdCB8IFJ0IFx1MDBENzAuOTYgZm9yIDhkJyxcbiAgICAgICAgICB0cnVzdERlbHRhOiAtOSxcbiAgICAgICAgICBhZGRNb2RpZmllcjoge1xuICAgICAgICAgICAgbGFiZWw6ICdTdHVkZW50IFdhbGtvdXQnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjaXZpYycsXG4gICAgICAgICAgICBkYXlzUmVtYWluaW5nOiA4LFxuICAgICAgICAgICAgcnRNdWx0OiAwLjk2LFxuICAgICAgICAgICAgdHJ1c3RQZXJEYXk6IC0wLjM1LFxuICAgICAgICAgICAgZGlzdHJpY3RJZDogJ3VuaXZlcnNpdHknLFxuICAgICAgICAgICAgZGlzdHJpY3RUYWc6ICdXQUxLT1VUJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdidXNpbmVzc19ib3ljb3R0cycsXG4gICAgbWluRGF5OiAzNixcbiAgICByZXF1aXJlc1ZhcmlhbnQ6IHRydWUsXG4gICAgY29uZGl0aW9uOiAoY3R4KSA9PiBjdHguc3VwcGx5IDwgNzAgfHwgY3R4LmdhdGhlcmluZ0xldmVsID49IDIsXG4gICAgZXZlbnQ6IHtcbiAgICAgIGlkOiAnYnVzaW5lc3NfYm95Y290dHMnLFxuICAgICAgdGl0bGU6ICdTTUFMTCBCVVNJTkVTUyBCT1lDT1RUUycsXG4gICAgICBjYXRlZ29yeTogJ2NpdmljJyxcbiAgICAgIHNldmVyaXR5OiAnd2FybmluZycsXG4gICAgICBoZWFkbGluZTogJ1dlc3Ricm9vayAmIEhhcmJvciBtZXJjaGFudHMgZGVmeSBjYXBhY2l0eSBjYXBzLicsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0xvY2FsIHRyYWRlIGd1aWxkcyB0aHJlYXRlbiBhIHRheCAmIGNvbXBsaWFuY2UgYm95Y290dCB1bmxlc3MgcmVsaWVmIHN0aXBlbmRzIG9yIHZlbnRpbGF0aW9uIGdyYW50cyBhcmUgYXBwcm92ZWQuJyxcbiAgICAgIGRpc3RyaWN0SWQ6ICd3ZXN0YnJvb2snLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdWZW50aWxhdGlvbiAmIFJlbGllZiBHcmFudHMnLFxuICAgICAgICAgIHRyYWRlb2ZmOiAnLTcgU3VwcGx5IG5vdyB8ICs4IFRydXN0IHwgKzEuMSBTdXBwbHkvZCAoMTBkKScsXG4gICAgICAgICAgc3VwcGx5RGVsdGE6IC03LFxuICAgICAgICAgIHRydXN0RGVsdGE6IDgsXG4gICAgICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnTWVyY2hhbnQgUmVjb3ZlcnkgUGFjdCcsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ21pdGlnYXRpb24nLFxuICAgICAgICAgICAgZGF5c1JlbWFpbmluZzogMTAsXG4gICAgICAgICAgICBzdXBwbHlQZXJEYXk6IDEuMSxcbiAgICAgICAgICAgIGRpc3RyaWN0SWQ6ICd3ZXN0YnJvb2snLFxuICAgICAgICAgICAgZGlzdHJpY3RUYWc6ICdSRUxJRUYgR1JBTlQnLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0hvbGQgRmlybSBvbiBDb21wbGlhbmNlJyxcbiAgICAgICAgICB0cmFkZW9mZjogJy04IFRydXN0IHwgLTAuOCBTdXBwbHkvZCAmIFJ0IFx1MDBENzEuMTAgKDlkKScsXG4gICAgICAgICAgdHJ1c3REZWx0YTogLTgsXG4gICAgICAgICAgYWRkTW9kaWZpZXI6IHtcbiAgICAgICAgICAgIGxhYmVsOiAnQnVzaW5lc3MgQm95Y290dCcsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2NpdmljJyxcbiAgICAgICAgICAgIGRheXNSZW1haW5pbmc6IDksXG4gICAgICAgICAgICBzdXBwbHlQZXJEYXk6IC0wLjgsXG4gICAgICAgICAgICBydE11bHQ6IDEuMTAsXG4gICAgICAgICAgICBkaXN0cmljdElkOiAnd2VzdGJyb29rJyxcbiAgICAgICAgICAgIGRpc3RyaWN0VGFnOiAnQk9ZQ09UVCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHtcbiAgQWN0aXZlTW9kaWZpZXIsXG4gIENyaXNpc0V2ZW50LFxuICBEaXN0cmljdFN0YXRlLFxuICBIaXN0b3J5UG9pbnQsXG4gIFBvbGljeUtleSxcbiAgU2NyZWVuU3RhdGUsXG4gIFNpbU91dGNvbWUsXG4gIFNpbVNuYXBzaG90LFxuICBTaW1TcGVlZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgRElTVFJJQ1RTLCBQT0xJQ0lFUywgU0lNX0NPTkZJRyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IENSSVNJU19QT09MLCBWQVJJQU5UX0VNRVJHRU5DRV9FVkVOVCB9IGZyb20gJy4vZXZlbnRzJztcblxuZXhwb3J0IGludGVyZmFjZSBFbmdpbmVDYWxsYmFja3Mge1xuICBvblZhcmlhbnRFbWVyZ2VuY2U/OiAoKSA9PiB2b2lkO1xuICBvbkNyaXNpc0V2ZW50PzogKGV2ZW50OiBDcmlzaXNFdmVudCkgPT4gdm9pZDtcbiAgb25JY3VXYXJuaW5nPzogKCkgPT4gdm9pZDtcbiAgb25PdXRjb21lPzogKG91dGNvbWU6IFNpbU91dGNvbWUpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBFcGlkZW1pY0VuZ2luZSB7XG4gIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBkYXkgPSAwO1xuICBwYXVzZWQgPSBmYWxzZTtcbiAgc3BlZWQ6IFNpbVNwZWVkID0gMTtcbiAgdmFyaWFudEFjdGl2ZSA9IGZhbHNlO1xuICB2YXJpYW50RGF5OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgYmFzZVIwOiBudW1iZXIgPSBTSU1fQ09ORklHLmluaXRpYWxCYXNlUjA7XG4gIHJ0OiBudW1iZXIgPSBTSU1fQ09ORklHLmluaXRpYWxCYXNlUjA7XG5cbiAgY2l2aWNUcnVzdDogbnVtYmVyID0gU0lNX0NPTkZJRy5pbml0aWFsVHJ1c3Q7XG4gIHN1cHBseTogbnVtYmVyID0gU0lNX0NPTkZJRy5pbml0aWFsU3VwcGx5O1xuICBpY3VPdmVybG9hZERheXMgPSAwO1xuICB0b3RhbERheXNPdmVySWN1ID0gMDtcbiAgcGVha0hvc3BpdGFsaXplZCA9IDA7XG5cbiAgcG9saWNpZXM6IFJlY29yZDxQb2xpY3lLZXksIDAgfCAxIHwgMiB8IDM+ID0ge1xuICAgIHZhY2NpbmF0aW9uOiAxLFxuICAgIHZlbnRpbGF0aW9uOiAxLFxuICAgIHRlc3Rpbmc6IDEsXG4gICAgZ2F0aGVyaW5nOiAwLFxuICB9O1xuXG4gIGRpc3RyaWN0czogRGlzdHJpY3RTdGF0ZVtdID0gW107XG4gIHNlbGVjdGVkRGlzdHJpY3RJZCA9ICdtaWR0b3duJztcbiAgYWN0aXZlTW9kaWZpZXJzOiBBY3RpdmVNb2RpZmllcltdID0gW107XG4gIGFjdGl2ZUV2ZW50OiBDcmlzaXNFdmVudCB8IG51bGwgPSBudWxsO1xuICB0cmlnZ2VyZWRFdmVudElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBldmVudExvZzogc3RyaW5nW10gPSBbXTtcbiAgaGlzdG9yeTogSGlzdG9yeVBvaW50W10gPSBbXTtcbiAgb3V0Y29tZTogU2ltT3V0Y29tZSB8IG51bGwgPSBudWxsO1xuICBiZXN0U2NvcmUgPSAwO1xuXG4gIHByaXZhdGUgYWNjdW11bGF0b3JEYXlzID0gMDtcbiAgcHJpdmF0ZSBsYXN0SGlzdG9yeURheSA9IC0xO1xuICBwcml2YXRlIGxhc3RDcmlzaXNEYXkgPSAxMDtcbiAgcHJpdmF0ZSBsYXN0SWN1V2FybkRheSA9IC01O1xuICBwcml2YXRlIG1vZENvdW50ZXIgPSAwO1xuICBwcml2YXRlIGNhbGxiYWNrczogRW5naW5lQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogRW5naW5lQ2FsbGJhY2tzID0ge30pIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnJlc2V0KCd0aXRsZScpO1xuICB9XG5cbiAgcmVzZXQobmV4dFNjcmVlbjogU2NyZWVuU3RhdGUgPSAncGxheWluZycpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IG5leHRTY3JlZW47XG4gICAgdGhpcy5kYXkgPSAwO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zcGVlZCA9IDE7XG4gICAgdGhpcy52YXJpYW50QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy52YXJpYW50RGF5ID0gbnVsbDtcbiAgICB0aGlzLmJhc2VSMCA9IFNJTV9DT05GSUcuaW5pdGlhbEJhc2VSMDtcbiAgICB0aGlzLmNpdmljVHJ1c3QgPSBTSU1fQ09ORklHLmluaXRpYWxUcnVzdDtcbiAgICB0aGlzLnN1cHBseSA9IFNJTV9DT05GSUcuaW5pdGlhbFN1cHBseTtcbiAgICB0aGlzLmljdU92ZXJsb2FkRGF5cyA9IDA7XG4gICAgdGhpcy50b3RhbERheXNPdmVySWN1ID0gMDtcbiAgICB0aGlzLnBlYWtIb3NwaXRhbGl6ZWQgPSAwO1xuICAgIHRoaXMuYWNjdW11bGF0b3JEYXlzID0gMDtcbiAgICB0aGlzLmxhc3RIaXN0b3J5RGF5ID0gLTE7XG4gICAgdGhpcy5sYXN0Q3Jpc2lzRGF5ID0gMTA7XG4gICAgdGhpcy5sYXN0SWN1V2FybkRheSA9IC01O1xuXG4gICAgdGhpcy5wb2xpY2llcyA9IHtcbiAgICAgIHZhY2NpbmF0aW9uOiAxLFxuICAgICAgdmVudGlsYXRpb246IDEsXG4gICAgICB0ZXN0aW5nOiAxLFxuICAgICAgZ2F0aGVyaW5nOiAwLFxuICAgIH07XG5cbiAgICB0aGlzLmFjdGl2ZU1vZGlmaWVycyA9IFtdO1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMudHJpZ2dlcmVkRXZlbnRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLm91dGNvbWUgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWREaXN0cmljdElkID0gJ21pZHRvd24nO1xuXG4gICAgLy8gU2VlZCBpbml0aWFsIG91dGJyZWFrIHByaW1hcmlseSBpbiBNaWR0b3duIENvcmUgYW5kIEhhcmJvciBXYXJkXG4gICAgdGhpcy5kaXN0cmljdHMgPSBESVNUUklDVFMubWFwKChjZmcpID0+IHtcbiAgICAgIGNvbnN0IHNlZWRSYXRlID1cbiAgICAgICAgY2ZnLmlkID09PSAnbWlkdG93bidcbiAgICAgICAgICA/IDAuMDA0MlxuICAgICAgICAgIDogY2ZnLmlkID09PSAnaGFyYm9yJ1xuICAgICAgICAgICAgPyAwLjAwMjRcbiAgICAgICAgICAgIDogY2ZnLmlkID09PSAndW5pdmVyc2l0eSdcbiAgICAgICAgICAgICAgPyAwLjAwMThcbiAgICAgICAgICAgICAgOiAwLjAwMDk7XG4gICAgICBjb25zdCBpbmZlY3RlZCA9IGNmZy5wb3B1bGF0aW9uICogc2VlZFJhdGU7XG4gICAgICBjb25zdCByZWNvdmVyZWQgPSBjZmcucG9wdWxhdGlvbiAqIDAuMDI7XG4gICAgICBjb25zdCBzdXNjZXB0aWJsZSA9IGNmZy5wb3B1bGF0aW9uIC0gaW5mZWN0ZWQgLSByZWNvdmVyZWQ7XG4gICAgICBjb25zdCBob3NwaXRhbGl6ZWQgPSBpbmZlY3RlZCAqIFNJTV9DT05GSUcuYmFzZUhvc3BSYXRlICogMC43O1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQ6IGNmZy5pZCxcbiAgICAgICAgbmFtZTogY2ZnLm5hbWUsXG4gICAgICAgIHJvbGU6IGNmZy5yb2xlLFxuICAgICAgICBwb3B1bGF0aW9uOiBjZmcucG9wdWxhdGlvbixcbiAgICAgICAgc3VzY2VwdGlibGUsXG4gICAgICAgIGluZmVjdGVkLFxuICAgICAgICByZWNvdmVyZWQsXG4gICAgICAgIHZhY2NpbmF0ZWQ6IDAsXG4gICAgICAgIGhvc3BpdGFsaXplZCxcbiAgICAgICAgbG9jYWxSdDogdGhpcy5iYXNlUjAgKiBjZmcuZGVuc2l0eUZhY3RvcixcbiAgICAgICAgZGlzcnVwdGlvblRhZzogbnVsbCxcbiAgICAgIH07XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50TG9nID0gW1xuICAgICAgJ0RheSAwOiBOb3ZlbCByZXNwaXJhdG9yeSBwYXRob2dlbiBkZXRlY3RlZCBpbiBNaWR0b3duIENvcmUgJiBIYXJib3IgV2FyZC4nLFxuICAgICAgJ09iamVjdGl2ZTogUmVhY2ggRGF5IDkwIGtlZXBpbmcgaG9zcGl0YWxpemF0aW9ucyBiZWxvdyAxLDIwMCBJQ1UgYmVkcyAmIENpdmljIFRydXN0ID4gMCUuJyxcbiAgICBdO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVSdCgpO1xuICAgIHRoaXMuaGlzdG9yeSA9IFtdO1xuICAgIHRoaXMucmVjb3JkSGlzdG9yeVBvaW50KCk7XG4gIH1cblxuICBzdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0KCdwbGF5aW5nJyk7XG4gIH1cblxuICBzZXRQb2xpY3koa2V5OiBQb2xpY3lLZXksIGxldmVsOiAwIHwgMSB8IDIgfCAzKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIE1hdGgucm91bmQobGV2ZWwpKSkgYXMgMCB8IDEgfCAyIHwgMztcbiAgICBpZiAodGhpcy5wb2xpY2llc1trZXldID09PSBjbGFtcGVkKSByZXR1cm47XG4gICAgdGhpcy5wb2xpY2llc1trZXldID0gY2xhbXBlZDtcbiAgICBjb25zdCBzcGVjID0gUE9MSUNJRVNba2V5XTtcbiAgICBjb25zdCBsdmxTcGVjID0gc3BlYy5sZXZlbHNbY2xhbXBlZF07XG4gICAgdGhpcy5wdXNoTG9nKGBEYXkgJHtNYXRoLmZsb29yKHRoaXMuZGF5KX06ICR7c3BlYy5uYW1lfSBzZXQgdG8gJHtsdmxTcGVjLnNob3J0TGFiZWx9IChMJHtjbGFtcGVkfSkuYCk7XG4gICAgdGhpcy5yZWNvbXB1dGVSdCgpO1xuICB9XG5cbiAgcmVzb2x2ZUV2ZW50KG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlRXZlbnQpIHJldHVybjtcbiAgICBjb25zdCBvcHQgPSB0aGlzLmFjdGl2ZUV2ZW50Lm9wdGlvbnNbb3B0aW9uSW5kZXhdID8/IHRoaXMuYWN0aXZlRXZlbnQub3B0aW9uc1swXTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuXG4gICAgaWYgKG9wdC50cnVzdERlbHRhKSB7XG4gICAgICB0aGlzLmNpdmljVHJ1c3QgPSB0aGlzLmNsYW1wKHRoaXMuY2l2aWNUcnVzdCArIG9wdC50cnVzdERlbHRhLCAwLCAxMDApO1xuICAgIH1cbiAgICBpZiAob3B0LnN1cHBseURlbHRhKSB7XG4gICAgICB0aGlzLnN1cHBseSA9IHRoaXMuY2xhbXAodGhpcy5zdXBwbHkgKyBvcHQuc3VwcGx5RGVsdGEsIDAsIDEwMCk7XG4gICAgfVxuICAgIGlmIChvcHQucG9saWN5QWRqdXN0KSB7XG4gICAgICBmb3IgKGNvbnN0IFtrLCBkZWx0YV0gb2YgT2JqZWN0LmVudHJpZXMob3B0LnBvbGljeUFkanVzdCkpIHtcbiAgICAgICAgY29uc3QgcEtleSA9IGsgYXMgUG9saWN5S2V5O1xuICAgICAgICBjb25zdCBuZXh0ID0gdGhpcy5jbGFtcCh0aGlzLnBvbGljaWVzW3BLZXldICsgKGRlbHRhID8/IDApLCAwLCAzKSBhcyAwIHwgMSB8IDIgfCAzO1xuICAgICAgICB0aGlzLnBvbGljaWVzW3BLZXldID0gbmV4dDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKG9wdC5hZGRNb2RpZmllcikge1xuICAgICAgdGhpcy5hY3RpdmVNb2RpZmllcnMucHVzaCh7XG4gICAgICAgIGlkOiBgbW9kXyR7Kyt0aGlzLm1vZENvdW50ZXJ9YCxcbiAgICAgICAgLi4ub3B0LmFkZE1vZGlmaWVyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5wdXNoTG9nKGBEYXkgJHtNYXRoLmZsb29yKHRoaXMuZGF5KX06IFske3RoaXMuYWN0aXZlRXZlbnQudGl0bGV9XSBcdTIxOTIgJHtvcHQubGFiZWx9LmApO1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMucmVjb21wdXRlUnQoKTtcbiAgfVxuXG4gIHVwZGF0ZShyZWFsRGVsdGFTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmFjdGl2ZUV2ZW50KSByZXR1cm47XG4gICAgY29uc3QgZHREYXlzID0gcmVhbERlbHRhU2Vjb25kcyAqIFNJTV9DT05GSUcuZGF5c1BlclJlYWxTZWNvbmRBdDF4ICogdGhpcy5zcGVlZDtcbiAgICB0aGlzLnN0ZXBEYXlzKGR0RGF5cyk7XG4gIH1cblxuICBzdGVwRGF5cyh0b3RhbER0RGF5czogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmFjY3VtdWxhdG9yRGF5cyArPSBNYXRoLm1heCgwLCB0b3RhbER0RGF5cyk7XG4gICAgY29uc3QgaCA9IFNJTV9DT05GSUcuc3ViU3RlcERheXM7XG5cbiAgICB3aGlsZSAodGhpcy5hY2N1bXVsYXRvckRheXMgPj0gaCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmFjY3VtdWxhdG9yRGF5cyAtPSBoO1xuICAgICAgdGhpcy5pbnRlZ3JhdGVTdGVwKGgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW50ZWdyYXRlU3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kYXkgPSBNYXRoLm1pbihTSU1fQ09ORklHLm1heERheXMsIHRoaXMuZGF5ICsgZHQpO1xuXG4gICAgLy8gVGljayBhY3RpdmUgbW9kaWZpZXJzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlTW9kaWZpZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLmFjdGl2ZU1vZGlmaWVyc1tpXS5kYXlzUmVtYWluaW5nIC09IGR0O1xuICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kaWZpZXJzW2ldLmRheXNSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGlmaWVycy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWdncmVnYXRlIG1vZGlmaWVyIG11bHRpcGxpZXJzXG4gICAgbGV0IG1vZFJ0TXVsdCA9IDEuMDtcbiAgICBsZXQgbW9kVmF4TXVsdCA9IDEuMDtcbiAgICBsZXQgbW9kVGVzdGluZ011bHQgPSAxLjA7XG4gICAgbGV0IG1vZEhvc3BNdWx0ID0gMS4wO1xuICAgIGxldCBtb2RUcnVzdFBlckRheSA9IDA7XG4gICAgbGV0IG1vZFN1cHBseVBlckRheSA9IDA7XG5cbiAgICAvLyBDbGVhciBkaXN0cmljdCB0YWdzIHRoZW4gcmVhcHBseSBmcm9tIGFjdGl2ZSBtb2RpZmllcnNcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kaXN0cmljdHMpIHtcbiAgICAgIGQuZGlzcnVwdGlvblRhZyA9IG51bGw7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmFjdGl2ZU1vZGlmaWVycykge1xuICAgICAgaWYgKG0ucnRNdWx0KSBtb2RSdE11bHQgKj0gbS5ydE11bHQ7XG4gICAgICBpZiAobS52YXhNdWx0KSBtb2RWYXhNdWx0ICo9IG0udmF4TXVsdDtcbiAgICAgIGlmIChtLnRlc3RpbmdNdWx0KSBtb2RUZXN0aW5nTXVsdCAqPSBtLnRlc3RpbmdNdWx0O1xuICAgICAgaWYgKG0uaG9zcFJhdGVNdWx0KSBtb2RIb3NwTXVsdCAqPSBtLmhvc3BSYXRlTXVsdDtcbiAgICAgIGlmIChtLnRydXN0UGVyRGF5KSBtb2RUcnVzdFBlckRheSArPSBtLnRydXN0UGVyRGF5O1xuICAgICAgaWYgKG0uc3VwcGx5UGVyRGF5KSBtb2RTdXBwbHlQZXJEYXkgKz0gbS5zdXBwbHlQZXJEYXk7XG4gICAgICBpZiAobS5kaXN0cmljdElkICYmIG0uZGlzdHJpY3RUYWcpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5kaXN0cmljdHMuZmluZCgoZCkgPT4gZC5pZCA9PT0gbS5kaXN0cmljdElkKTtcbiAgICAgICAgaWYgKHRhcmdldCkgdGFyZ2V0LmRpc3J1cHRpb25UYWcgPSBtLmRpc3RyaWN0VGFnO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1cHBseSBwZW5hbHR5IHdoZW4gc3VwcGx5IGlzIGNyaXRpY2FsbHkgbG93ICg8IDMwJSlcbiAgICBjb25zdCBzdXBwbHlFZmZpY2llbmN5ID0gdGhpcy5zdXBwbHkgPCAzMCA/IDAuNTUgKyAodGhpcy5zdXBwbHkgLyAzMCkgKiAwLjQ1IDogMS4wO1xuXG4gICAgLy8gVHJ1c3Qgc2NhbGVzIHZhY2NpbmUgdXB0YWtlICYgZ2F0aGVyaW5nIGNvbXBsaWFuY2VcbiAgICBjb25zdCB0cnVzdENvbXBsaWFuY2UgPSAwLjY1ICsgKHRoaXMuY2l2aWNUcnVzdCAvIDEwMCkgKiAwLjQyO1xuXG4gICAgY29uc3QgcFZheCA9IFBPTElDSUVTLnZhY2NpbmF0aW9uLmxldmVsc1t0aGlzLnBvbGljaWVzLnZhY2NpbmF0aW9uXTtcbiAgICBjb25zdCBwVmVudCA9IFBPTElDSUVTLnZlbnRpbGF0aW9uLmxldmVsc1t0aGlzLnBvbGljaWVzLnZlbnRpbGF0aW9uXTtcbiAgICBjb25zdCBwVGVzdCA9IFBPTElDSUVTLnRlc3RpbmcubGV2ZWxzW3RoaXMucG9saWNpZXMudGVzdGluZ107XG4gICAgY29uc3QgcEdhdGggPSBQT0xJQ0lFUy5nYXRoZXJpbmcubGV2ZWxzW3RoaXMucG9saWNpZXMuZ2F0aGVyaW5nXTtcblxuICAgIC8vIEVmZmVjdGl2ZSBwb2xpY3kgUnQgbXVsdGlwbGllcnNcbiAgICBjb25zdCB0ZXN0RWZmZWN0ID0gMSAtICgxIC0gcFRlc3QucnRNdWx0aXBsaWVyKSAqIG1vZFRlc3RpbmdNdWx0ICogc3VwcGx5RWZmaWNpZW5jeTtcbiAgICBjb25zdCBnYXRoRWZmZWN0ID0gMSAtICgxIC0gcEdhdGgucnRNdWx0aXBsaWVyKSAqIE1hdGgubWluKDEuMCwgdHJ1c3RDb21wbGlhbmNlKTtcbiAgICBjb25zdCB2ZW50RWZmZWN0ID0gMSAtICgxIC0gcFZlbnQucnRNdWx0aXBsaWVyKSAqICgwLjc1ICsgMC4yNSAqIHN1cHBseUVmZmljaWVuY3kpO1xuICAgIGNvbnN0IHBvbGljeVJ0TXVsdCA9IHBWYXgucnRNdWx0aXBsaWVyICogdmVudEVmZmVjdCAqIHRlc3RFZmZlY3QgKiBnYXRoRWZmZWN0ICogbW9kUnRNdWx0O1xuXG4gICAgLy8gVmFjY2luYXRpb24gZGFpbHkgcmF0ZSAoUyAtPiBSKVxuICAgIGNvbnN0IGVmZmVjdGl2ZVZheFJhdGUgPVxuICAgICAgcFZheC52YXhEYWlseVJhdGUgKiBtb2RWYXhNdWx0ICogc3VwcGx5RWZmaWNpZW5jeSAqICgwLjU1ICsgMC41NSAqICh0aGlzLmNpdmljVHJ1c3QgLyAxMDApKTtcblxuICAgIC8vIFByZS1zbmFwc2hvdCBpbmZlY3RlZCBmcmFjdGlvbnMgZm9yIGNvbW11dGVyIGNvdXBsaW5nXG4gICAgY29uc3QgaW5mRnJhY0J5SWQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpc3RyaWN0cykge1xuICAgICAgaW5mRnJhY0J5SWQuc2V0KGQuaWQsIGQuaW5mZWN0ZWQgLyBkLnBvcHVsYXRpb24pO1xuICAgIH1cblxuICAgIGNvbnN0IGdhbW1hID0gU0lNX0NPTkZJRy5yZWNvdmVyeVJhdGVQZXJEYXk7XG4gICAgbGV0IHRvdGFsUG9wID0gMDtcbiAgICBsZXQgdG90YWxIb3NwID0gMDtcbiAgICBsZXQgd2VpZ2h0ZWRSdCA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZGlzdHJpY3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBkID0gdGhpcy5kaXN0cmljdHNbaV07XG4gICAgICBjb25zdCBjZmcgPSBESVNUUklDVFNbaV07XG4gICAgICBjb25zdCBOID0gZC5wb3B1bGF0aW9uO1xuICAgICAgY29uc3Qgc0ZyYWMgPSBkLnN1c2NlcHRpYmxlIC8gTjtcbiAgICAgIGNvbnN0IG93bkluZkZyYWMgPSBkLmluZmVjdGVkIC8gTjtcblxuICAgICAgLy8gTmVpZ2hib3IgaW5mZWN0aW9uIHByZXNzdXJlXG4gICAgICBsZXQgbmVpZ2hib3JTdW0gPSAwO1xuICAgICAgZm9yIChjb25zdCBuaWQgb2YgY2ZnLm5laWdoYm9ycykge1xuICAgICAgICBuZWlnaGJvclN1bSArPSBpbmZGcmFjQnlJZC5nZXQobmlkKSA/PyAwO1xuICAgICAgfVxuICAgICAgY29uc3QgYXZnTmVpZ2hib3JJbmYgPSBjZmcubmVpZ2hib3JzLmxlbmd0aCA+IDAgPyBuZWlnaGJvclN1bSAvIGNmZy5uZWlnaGJvcnMubGVuZ3RoIDogMDtcbiAgICAgIGNvbnN0IGVmZmVjdGl2ZUluZkZyYWMgPVxuICAgICAgICBvd25JbmZGcmFjICogKDEgLSBTSU1fQ09ORklHLmNvbW11dGVyQ291cGxpbmcpICsgYXZnTmVpZ2hib3JJbmYgKiBTSU1fQ09ORklHLmNvbW11dGVyQ291cGxpbmc7XG5cbiAgICAgIC8vIEVmZmVjdGl2ZSByZXByb2R1Y3Rpb24gbnVtYmVyIGluIHRoaXMgZGlzdHJpY3RcbiAgICAgIGNvbnN0IGRpc3RyaWN0UjBFZmYgPSB0aGlzLmJhc2VSMCAqIGNmZy5kZW5zaXR5RmFjdG9yICogcG9saWN5UnRNdWx0O1xuICAgICAgY29uc3QgbG9jYWxSdCA9IGRpc3RyaWN0UjBFZmYgKiBzRnJhYztcbiAgICAgIGQubG9jYWxSdCA9IGxvY2FsUnQ7XG5cbiAgICAgIGNvbnN0IGJldGEgPSBkaXN0cmljdFIwRWZmICogZ2FtbWE7XG4gICAgICBjb25zdCBuZXdJbmZlY3Rpb25zID0gTWF0aC5taW4oZC5zdXNjZXB0aWJsZSwgYmV0YSAqIGQuc3VzY2VwdGlibGUgKiBlZmZlY3RpdmVJbmZGcmFjICogZHQpO1xuICAgICAgY29uc3QgbmV3UmVjb3ZlcmllcyA9IE1hdGgubWluKGQuaW5mZWN0ZWQsIGdhbW1hICogZC5pbmZlY3RlZCAqIGR0KTtcbiAgICAgIGNvbnN0IG5ld1ZhY2NpbmF0ZWQgPSBNYXRoLm1pbihkLnN1c2NlcHRpYmxlIC0gbmV3SW5mZWN0aW9ucywgZWZmZWN0aXZlVmF4UmF0ZSAqIGQuc3VzY2VwdGlibGUgKiBkdCk7XG5cbiAgICAgIGQuc3VzY2VwdGlibGUgPSBNYXRoLm1heCgwLCBkLnN1c2NlcHRpYmxlIC0gbmV3SW5mZWN0aW9ucyAtIG5ld1ZhY2NpbmF0ZWQpO1xuICAgICAgZC5pbmZlY3RlZCA9IE1hdGgubWF4KDAsIGQuaW5mZWN0ZWQgKyBuZXdJbmZlY3Rpb25zIC0gbmV3UmVjb3Zlcmllcyk7XG4gICAgICBkLnJlY292ZXJlZCA9IE1hdGgubWluKE4sIGQucmVjb3ZlcmVkICsgbmV3UmVjb3ZlcmllcyArIG5ld1ZhY2NpbmF0ZWQpO1xuICAgICAgZC52YWNjaW5hdGVkID0gTWF0aC5taW4oTiwgZC52YWNjaW5hdGVkICsgbmV3VmFjY2luYXRlZCk7XG5cbiAgICAgIC8vIExhZ2dlZCBJQ1UgaG9zcGl0YWxpemF0aW9uIGRlbWFuZFxuICAgICAgY29uc3QgdmF4UHJvdGVjdGlvbiA9IDEgLSAwLjM1ICogKGQudmFjY2luYXRlZCAvIE4pO1xuICAgICAgY29uc3QgdGFyZ2V0SG9zcCA9IGQuaW5mZWN0ZWQgKiBTSU1fQ09ORklHLmJhc2VIb3NwUmF0ZSAqIHZheFByb3RlY3Rpb24gKiBtb2RIb3NwTXVsdDtcbiAgICAgIGQuaG9zcGl0YWxpemVkID0gTWF0aC5tYXgoMCwgZC5ob3NwaXRhbGl6ZWQgKyAodGFyZ2V0SG9zcCAtIGQuaG9zcGl0YWxpemVkKSAqIFNJTV9DT05GSUcuaG9zcExhZ1JhdGUgKiBkdCk7XG5cbiAgICAgIHRvdGFsUG9wICs9IE47XG4gICAgICB0b3RhbEhvc3AgKz0gZC5ob3NwaXRhbGl6ZWQ7XG4gICAgICB3ZWlnaHRlZFJ0ICs9IGxvY2FsUnQgKiBOO1xuICAgIH1cblxuICAgIHRoaXMucnQgPSB0b3RhbFBvcCA+IDAgPyB3ZWlnaHRlZFJ0IC8gdG90YWxQb3AgOiAwO1xuICAgIGlmICh0b3RhbEhvc3AgPiB0aGlzLnBlYWtIb3NwaXRhbGl6ZWQpIHtcbiAgICAgIHRoaXMucGVha0hvc3BpdGFsaXplZCA9IHRvdGFsSG9zcDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgQ2l2aWMgVHJ1c3QgJiBTdXBwbHkgbWV0ZXJzXG4gICAgbGV0IHRydXN0RGVsdGEgPVxuICAgICAgcFZheC50cnVzdERlbHRhUGVyRGF5ICtcbiAgICAgIHBWZW50LnRydXN0RGVsdGFQZXJEYXkgK1xuICAgICAgcFRlc3QudHJ1c3REZWx0YVBlckRheSArXG4gICAgICBwR2F0aC50cnVzdERlbHRhUGVyRGF5ICtcbiAgICAgIG1vZFRydXN0UGVyRGF5O1xuXG4gICAgbGV0IHN1cHBseURlbHRhID1cbiAgICAgIHBWYXguc3VwcGx5RGVsdGFQZXJEYXkgK1xuICAgICAgcFZlbnQuc3VwcGx5RGVsdGFQZXJEYXkgK1xuICAgICAgcFRlc3Quc3VwcGx5RGVsdGFQZXJEYXkgK1xuICAgICAgcEdhdGguc3VwcGx5RGVsdGFQZXJEYXkgK1xuICAgICAgbW9kU3VwcGx5UGVyRGF5O1xuXG4gICAgLy8gQWN0aXZlIG91dGJyZWFrIGFsc28gc2xpZ2h0bHkgd2VpZ2hzIG9uIGVjb25vbXkgd2hlbiBpbmZlY3Rpb25zIGFyZSB2ZXJ5IGhpZ2hcbiAgICBjb25zdCB0b3RhbEluZlBjdCA9IHRoaXMuZ2V0VG90YWxzKCkuaW5mZWN0ZWRQY3Q7XG4gICAgaWYgKHRvdGFsSW5mUGN0ID4gMi41KSB7XG4gICAgICBzdXBwbHlEZWx0YSAtPSAodG90YWxJbmZQY3QgLSAyLjUpICogMC4xMjtcbiAgICB9XG5cbiAgICAvLyBJQ1Ugb3ZlcmxvYWQgY2hlY2tcbiAgICBpZiAodG90YWxIb3NwID4gU0lNX0NPTkZJRy5pY3VDYXBhY2l0eSkge1xuICAgICAgY29uc3Qgc2V2ZXJpdHlGYWN0b3IgPSBNYXRoLm1pbigyLjAsIHRvdGFsSG9zcCAvIFNJTV9DT05GSUcuaWN1Q2FwYWNpdHkpO1xuICAgICAgdGhpcy5pY3VPdmVybG9hZERheXMgKz0gZHQgKiBzZXZlcml0eUZhY3RvcjtcbiAgICAgIHRoaXMudG90YWxEYXlzT3ZlckljdSArPSBkdDtcbiAgICAgIHRydXN0RGVsdGEgLT0gMS4zNSAqIHNldmVyaXR5RmFjdG9yO1xuICAgICAgaWYgKHRoaXMuZGF5IC0gdGhpcy5sYXN0SWN1V2FybkRheSA+PSA0KSB7XG4gICAgICAgIHRoaXMubGFzdEljdVdhcm5EYXkgPSB0aGlzLmRheTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25JY3VXYXJuaW5nPy4oKTtcbiAgICAgICAgdGhpcy5wdXNoTG9nKGBEYXkgJHtNYXRoLmZsb29yKHRoaXMuZGF5KX06IFdBUk5JTkcgXHUyMDE0IElDVSBDYXBhY2l0eSBleGNlZWRlZCAoJHtNYXRoLnJvdW5kKHRvdGFsSG9zcCl9IC8gJHtTSU1fQ09ORklHLmljdUNhcGFjaXR5fSkhYCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaWN1T3ZlcmxvYWREYXlzID0gTWF0aC5tYXgoMCwgdGhpcy5pY3VPdmVybG9hZERheXMgLSBTSU1fQ09ORklHLm92ZXJsb2FkUmVjb3ZlcnlQZXJEYXkgKiBkdCk7XG4gICAgfVxuXG4gICAgdGhpcy5jaXZpY1RydXN0ID0gdGhpcy5jbGFtcCh0aGlzLmNpdmljVHJ1c3QgKyB0cnVzdERlbHRhICogZHQsIDAsIDEwMCk7XG4gICAgdGhpcy5zdXBwbHkgPSB0aGlzLmNsYW1wKHRoaXMuc3VwcGx5ICsgc3VwcGx5RGVsdGEgKiBkdCwgMCwgMTAwKTtcblxuICAgIC8vIFJlY29yZCBoaXN0b3J5IGV2ZXJ5IDAuNSBkYXlzXG4gICAgaWYgKHRoaXMuZGF5IC0gdGhpcy5sYXN0SGlzdG9yeURheSA+PSAwLjUgfHwgdGhpcy5kYXkgPj0gU0lNX0NPTkZJRy5tYXhEYXlzKSB7XG4gICAgICB0aGlzLnJlY29yZEhpc3RvcnlQb2ludCgpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIHZhcmlhbnQgJiBjcmlzaXMgZXZlbnRzXG4gICAgdGhpcy5jaGVja0V2ZW50cyh0b3RhbEhvc3ApO1xuXG4gICAgLy8gQ2hlY2sgV2luIC8gTG9zcyBjb25kaXRpb25zXG4gICAgdGhpcy5jaGVja091dGNvbWUodG90YWxIb3NwKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tFdmVudHModG90YWxIb3NwOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyAxLiBNYW5kYXRvcnkgVmFyaWFudCBCLjQgZW1lcmdlbmNlIGFyb3VuZCBEYXkgMzBcbiAgICBpZiAoIXRoaXMudmFyaWFudEFjdGl2ZSAmJiB0aGlzLmRheSA+PSBTSU1fQ09ORklHLnZhcmlhbnRUcmlnZ2VyRGF5KSB7XG4gICAgICB0aGlzLnZhcmlhbnRBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy52YXJpYW50RGF5ID0gTWF0aC5mbG9vcih0aGlzLmRheSk7XG4gICAgICB0aGlzLmJhc2VSMCA9IFNJTV9DT05GSUcudmFyaWFudEJhc2VSMDtcbiAgICAgIHRoaXMudHJpZ2dlcmVkRXZlbnRJZHMuYWRkKFZBUklBTlRfRU1FUkdFTkNFX0VWRU5ULmlkKTtcbiAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBWQVJJQU5UX0VNRVJHRU5DRV9FVkVOVDtcbiAgICAgIHRoaXMucHVzaExvZyhgRGF5ICR7TWF0aC5mbG9vcih0aGlzLmRheSl9OiBBTEVSVCBcdTIwMTQgVmFyaWFudCBCLjQgXCJBZXRoZXJcIiBlbWVyZ2VkISBCYXNlIFIwIGp1bXBlZCB0byAke3RoaXMuYmFzZVIwLnRvRml4ZWQoMil9LmApO1xuICAgICAgdGhpcy5yZWNvbXB1dGVSdCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WYXJpYW50RW1lcmdlbmNlPy4oKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ3Jpc2lzRXZlbnQ/LihWQVJJQU5UX0VNRVJHRU5DRV9FVkVOVCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gRHluYW1pYyBjcmlzaXMgZXZlbnRzIHNwYWNlZCBhdCBsZWFzdCAxMCBkYXlzIGFwYXJ0XG4gICAgaWYgKHRoaXMuZGF5IC0gdGhpcy5sYXN0Q3Jpc2lzRGF5IDwgMTAgfHwgdGhpcy5kYXkgPiBTSU1fQ09ORklHLm1heERheXMgLSA2KSByZXR1cm47XG5cbiAgICBjb25zdCBjdHggPSB7XG4gICAgICBnYXRoZXJpbmdMZXZlbDogdGhpcy5wb2xpY2llcy5nYXRoZXJpbmcsXG4gICAgICB0ZXN0aW5nTGV2ZWw6IHRoaXMucG9saWNpZXMudGVzdGluZyxcbiAgICAgIHZheExldmVsOiB0aGlzLnBvbGljaWVzLnZhY2NpbmF0aW9uLFxuICAgICAgdHJ1c3Q6IHRoaXMuY2l2aWNUcnVzdCxcbiAgICAgIHN1cHBseTogdGhpcy5zdXBwbHksXG4gICAgICBob3NwUmF0aW86IHRvdGFsSG9zcCAvIFNJTV9DT05GSUcuaWN1Q2FwYWNpdHksXG4gICAgfTtcblxuICAgIGZvciAoY29uc3QgdHBsIG9mIENSSVNJU19QT09MKSB7XG4gICAgICBpZiAodGhpcy50cmlnZ2VyZWRFdmVudElkcy5oYXModHBsLmlkKSkgY29udGludWU7XG4gICAgICBpZiAodGhpcy5kYXkgPCB0cGwubWluRGF5KSBjb250aW51ZTtcbiAgICAgIGlmICh0cGwucmVxdWlyZXNWYXJpYW50ICYmICF0aGlzLnZhcmlhbnRBY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgaWYgKHRwbC5jb25kaXRpb24gJiYgIXRwbC5jb25kaXRpb24oY3R4KSkgY29udGludWU7XG5cbiAgICAgIHRoaXMudHJpZ2dlcmVkRXZlbnRJZHMuYWRkKHRwbC5pZCk7XG4gICAgICB0aGlzLmxhc3RDcmlzaXNEYXkgPSB0aGlzLmRheTtcbiAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSB0cGwuZXZlbnQ7XG4gICAgICB0aGlzLnB1c2hMb2coYERheSAke01hdGguZmxvb3IodGhpcy5kYXkpfTogQ1JJU0lTIFx1MjAxNCAke3RwbC5ldmVudC50aXRsZX0uYCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNyaXNpc0V2ZW50Py4odHBsLmV2ZW50KTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tPdXRjb21lKHRvdGFsSG9zcDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaWN1T3ZlcmxvYWREYXlzID49IFNJTV9DT05GSUcub3ZlcmxvYWREYXlzVG9Db2xsYXBzZSkge1xuICAgICAgdGhpcy5maW5pc2hSdW4oZmFsc2UsICdJQ1UgY2FwYWNpdHkgd2FzIG92ZXJ3aGVsbWVkIGZvciB0b28gbG9uZywgY2F1c2luZyByZWdpb25hbCBob3NwaXRhbCBjb2xsYXBzZS4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuY2l2aWNUcnVzdCA8PSAwLjAxKSB7XG4gICAgICB0aGlzLmZpbmlzaFJ1bihmYWxzZSwgJ0NpdmljIFRydXN0IGNvbGxhcHNlZCB0byAwJSwgaGFsdGluZyBwdWJsaWMtaGVhbHRoIGNvbXBsaWFuY2UgYWNyb3NzIHRoZSBjaXR5LicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHRvdGFscyA9IHRoaXMuZ2V0VG90YWxzKCk7XG4gICAgLy8gRWFybHkgY29udGFpbm1lbnQgdmljdG9yeSBhZnRlciB2YXJpYW50IGVtZXJnZW5jZVxuICAgIGlmICh0aGlzLmRheSA+PSA1MiAmJiB0aGlzLnZhcmlhbnRBY3RpdmUgJiYgdG90YWxzLmluZmVjdGVkUGN0IDwgMC4wNCAmJiB0aGlzLnJ0IDwgMC43OCAmJiB0b3RhbEhvc3AgPCA4MCkge1xuICAgICAgdGhpcy5maW5pc2hSdW4odHJ1ZSwgJ091dGJyZWFrIGZ1bGx5IGNvbnRhaW5lZCBhaGVhZCBvZiBzY2hlZHVsZSB3aXRoIElDVSBjYXBhY2l0eSBwcm90ZWN0ZWQhJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZGF5ID49IFNJTV9DT05GSUcubWF4RGF5cykge1xuICAgICAgdGhpcy5maW5pc2hSdW4odHJ1ZSwgJzkwLWRheSBvdXRicmVhayBuYXZpZ2F0ZWQgd2l0aCBJQ1UgY2FwYWNpdHkgaW50YWN0IGFuZCBjaXZpYyB0cnVzdCBwcmVzZXJ2ZWQhJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4od29uOiBib29sZWFuLCByZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFscyA9IHRoaXMuZ2V0VG90YWxzKCk7XG4gICAgY29uc3QgaWN1TWFyZ2luU2NvcmUgPSB3b25cbiAgICAgID8gTWF0aC5tYXgoMCwgMSAtIHRoaXMucGVha0hvc3BpdGFsaXplZCAvIChTSU1fQ09ORklHLmljdUNhcGFjaXR5ICogMS4xNSkpICogNDIwXG4gICAgICA6IDA7XG4gICAgY29uc3QgdHJ1c3RTY29yZSA9IHRoaXMuY2l2aWNUcnVzdCAqIDMuMjtcbiAgICBjb25zdCBzdXBwbHlTY29yZSA9IHRoaXMuc3VwcGx5ICogMi4yO1xuICAgIGNvbnN0IGltbXVuZVNjb3JlID0gdG90YWxzLnJlY292ZXJlZFBjdCAqIDEuODtcbiAgICBjb25zdCBvdmVybG9hZFBlbmFsdHkgPSB0aGlzLnRvdGFsRGF5c092ZXJJY3UgKiAyNTtcblxuICAgIGNvbnN0IHNjb3JlID0gTWF0aC5tYXgoXG4gICAgICAwLFxuICAgICAgTWF0aC5yb3VuZCgod29uID8gMjUwIDogMCkgKyBpY3VNYXJnaW5TY29yZSArIHRydXN0U2NvcmUgKyBzdXBwbHlTY29yZSArIGltbXVuZVNjb3JlIC0gb3ZlcmxvYWRQZW5hbHR5KVxuICAgICk7XG5cbiAgICBsZXQgZ3JhZGU6IFNpbU91dGNvbWVbJ2dyYWRlJ10gPSAnRic7XG4gICAgaWYgKHdvbikge1xuICAgICAgaWYgKHNjb3JlID49IDc2MCAmJiB0aGlzLnRvdGFsRGF5c092ZXJJY3UgPCAwLjUpIGdyYWRlID0gJ1MnO1xuICAgICAgZWxzZSBpZiAoc2NvcmUgPj0gNjIwKSBncmFkZSA9ICdBJztcbiAgICAgIGVsc2UgaWYgKHNjb3JlID49IDQ4MCkgZ3JhZGUgPSAnQic7XG4gICAgICBlbHNlIGdyYWRlID0gJ0MnO1xuICAgIH1cblxuICAgIGlmIChzY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IHNjb3JlO1xuICAgIH1cblxuICAgIHRoaXMub3V0Y29tZSA9IHtcbiAgICAgIHdvbixcbiAgICAgIHJlYXNvbixcbiAgICAgIGdyYWRlLFxuICAgICAgc2NvcmUsXG4gICAgICBwZWFrSG9zcGl0YWxpemVkOiBNYXRoLnJvdW5kKHRoaXMucGVha0hvc3BpdGFsaXplZCksXG4gICAgICBkYXlzT3ZlckljdTogTWF0aC5yb3VuZCh0aGlzLnRvdGFsRGF5c092ZXJJY3UgKiAxMCkgLyAxMCxcbiAgICAgIGZpbmFsVHJ1c3Q6IE1hdGgucm91bmQodGhpcy5jaXZpY1RydXN0KSxcbiAgICAgIGZpbmFsU3VwcGx5OiBNYXRoLnJvdW5kKHRoaXMuc3VwcGx5KSxcbiAgICAgIGZpbmFsSW1tdW5lUGN0OiBNYXRoLnJvdW5kKHRvdGFscy5yZWNvdmVyZWRQY3QgKiAxMCkgLyAxMCxcbiAgICAgIGRheXNDb21wbGV0ZWQ6IE1hdGguZmxvb3IodGhpcy5kYXkpLFxuICAgIH07XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uT3V0Y29tZT8uKHRoaXMub3V0Y29tZSk7XG4gIH1cblxuICByZWNvbXB1dGVSdCgpOiB2b2lkIHtcbiAgICBsZXQgbW9kUnRNdWx0ID0gMS4wO1xuICAgIGxldCBtb2RUZXN0aW5nTXVsdCA9IDEuMDtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5hY3RpdmVNb2RpZmllcnMpIHtcbiAgICAgIGlmIChtLnJ0TXVsdCkgbW9kUnRNdWx0ICo9IG0ucnRNdWx0O1xuICAgICAgaWYgKG0udGVzdGluZ011bHQpIG1vZFRlc3RpbmdNdWx0ICo9IG0udGVzdGluZ011bHQ7XG4gICAgfVxuICAgIGNvbnN0IHN1cHBseUVmZmljaWVuY3kgPSB0aGlzLnN1cHBseSA8IDMwID8gMC41NSArICh0aGlzLnN1cHBseSAvIDMwKSAqIDAuNDUgOiAxLjA7XG4gICAgY29uc3QgdHJ1c3RDb21wbGlhbmNlID0gMC42NSArICh0aGlzLmNpdmljVHJ1c3QgLyAxMDApICogMC40MjtcblxuICAgIGNvbnN0IHBWYXggPSBQT0xJQ0lFUy52YWNjaW5hdGlvbi5sZXZlbHNbdGhpcy5wb2xpY2llcy52YWNjaW5hdGlvbl07XG4gICAgY29uc3QgcFZlbnQgPSBQT0xJQ0lFUy52ZW50aWxhdGlvbi5sZXZlbHNbdGhpcy5wb2xpY2llcy52ZW50aWxhdGlvbl07XG4gICAgY29uc3QgcFRlc3QgPSBQT0xJQ0lFUy50ZXN0aW5nLmxldmVsc1t0aGlzLnBvbGljaWVzLnRlc3RpbmddO1xuICAgIGNvbnN0IHBHYXRoID0gUE9MSUNJRVMuZ2F0aGVyaW5nLmxldmVsc1t0aGlzLnBvbGljaWVzLmdhdGhlcmluZ107XG5cbiAgICBjb25zdCB0ZXN0RWZmZWN0ID0gMSAtICgxIC0gcFRlc3QucnRNdWx0aXBsaWVyKSAqIG1vZFRlc3RpbmdNdWx0ICogc3VwcGx5RWZmaWNpZW5jeTtcbiAgICBjb25zdCBnYXRoRWZmZWN0ID0gMSAtICgxIC0gcEdhdGgucnRNdWx0aXBsaWVyKSAqIE1hdGgubWluKDEuMCwgdHJ1c3RDb21wbGlhbmNlKTtcbiAgICBjb25zdCB2ZW50RWZmZWN0ID0gMSAtICgxIC0gcFZlbnQucnRNdWx0aXBsaWVyKSAqICgwLjc1ICsgMC4yNSAqIHN1cHBseUVmZmljaWVuY3kpO1xuICAgIGNvbnN0IHBvbGljeVJ0TXVsdCA9IHBWYXgucnRNdWx0aXBsaWVyICogdmVudEVmZmVjdCAqIHRlc3RFZmZlY3QgKiBnYXRoRWZmZWN0ICogbW9kUnRNdWx0O1xuXG4gICAgbGV0IHRvdGFsUG9wID0gMDtcbiAgICBsZXQgd2VpZ2h0ZWRSdCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmRpc3RyaWN0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZGlzdHJpY3RzW2ldO1xuICAgICAgY29uc3QgY2ZnID0gRElTVFJJQ1RTW2ldO1xuICAgICAgY29uc3Qgc0ZyYWMgPSBkLnN1c2NlcHRpYmxlIC8gZC5wb3B1bGF0aW9uO1xuICAgICAgZC5sb2NhbFJ0ID0gdGhpcy5iYXNlUjAgKiBjZmcuZGVuc2l0eUZhY3RvciAqIHBvbGljeVJ0TXVsdCAqIHNGcmFjO1xuICAgICAgd2VpZ2h0ZWRSdCArPSBkLmxvY2FsUnQgKiBkLnBvcHVsYXRpb247XG4gICAgICB0b3RhbFBvcCArPSBkLnBvcHVsYXRpb247XG4gICAgfVxuICAgIHRoaXMucnQgPSB0b3RhbFBvcCA+IDAgPyB3ZWlnaHRlZFJ0IC8gdG90YWxQb3AgOiAwO1xuICB9XG5cbiAgZ2V0VG90YWxzKCk6IHtcbiAgICB0b3RhbFBvcDogbnVtYmVyO1xuICAgIHN1c2NlcHRpYmxlUGN0OiBudW1iZXI7XG4gICAgaW5mZWN0ZWRQY3Q6IG51bWJlcjtcbiAgICByZWNvdmVyZWRQY3Q6IG51bWJlcjtcbiAgICB2YWNjaW5hdGVkUGN0OiBudW1iZXI7XG4gICAgaG9zcGl0YWxpemVkOiBudW1iZXI7XG4gIH0ge1xuICAgIGxldCB0b3RhbFBvcCA9IDA7XG4gICAgbGV0IHMgPSAwO1xuICAgIGxldCBpbmYgPSAwO1xuICAgIGxldCByID0gMDtcbiAgICBsZXQgdiA9IDA7XG4gICAgbGV0IGggPSAwO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpc3RyaWN0cykge1xuICAgICAgdG90YWxQb3AgKz0gZC5wb3B1bGF0aW9uO1xuICAgICAgcyArPSBkLnN1c2NlcHRpYmxlO1xuICAgICAgaW5mICs9IGQuaW5mZWN0ZWQ7XG4gICAgICByICs9IGQucmVjb3ZlcmVkO1xuICAgICAgdiArPSBkLnZhY2NpbmF0ZWQ7XG4gICAgICBoICs9IGQuaG9zcGl0YWxpemVkO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgdG90YWxQb3AsXG4gICAgICBzdXNjZXB0aWJsZVBjdDogKHMgLyB0b3RhbFBvcCkgKiAxMDAsXG4gICAgICBpbmZlY3RlZFBjdDogKGluZiAvIHRvdGFsUG9wKSAqIDEwMCxcbiAgICAgIHJlY292ZXJlZFBjdDogKHIgLyB0b3RhbFBvcCkgKiAxMDAsXG4gICAgICB2YWNjaW5hdGVkUGN0OiAodiAvIHRvdGFsUG9wKSAqIDEwMCxcbiAgICAgIGhvc3BpdGFsaXplZDogaCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvcmRIaXN0b3J5UG9pbnQoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0SGlzdG9yeURheSA9IHRoaXMuZGF5O1xuICAgIGNvbnN0IHQgPSB0aGlzLmdldFRvdGFscygpO1xuICAgIHRoaXMuaGlzdG9yeS5wdXNoKHtcbiAgICAgIGRheTogdGhpcy5kYXksXG4gICAgICBzdXNjZXB0aWJsZVBjdDogdC5zdXNjZXB0aWJsZVBjdCxcbiAgICAgIGluZmVjdGVkUGN0OiB0LmluZmVjdGVkUGN0LFxuICAgICAgcmVjb3ZlcmVkUGN0OiB0LnJlY292ZXJlZFBjdCxcbiAgICAgIGhvc3BpdGFsaXplZDogdC5ob3NwaXRhbGl6ZWQsXG4gICAgICBydDogdGhpcy5ydCxcbiAgICAgIHRydXN0OiB0aGlzLmNpdmljVHJ1c3QsXG4gICAgICBzdXBwbHk6IHRoaXMuc3VwcGx5LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwdXNoTG9nKGVudHJ5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmV2ZW50TG9nLnVuc2hpZnQoZW50cnkpO1xuICAgIGlmICh0aGlzLmV2ZW50TG9nLmxlbmd0aCA+IDE0KSB7XG4gICAgICB0aGlzLmV2ZW50TG9nLmxlbmd0aCA9IDE0O1xuICAgIH1cbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IFNpbVNuYXBzaG90IHtcbiAgICBjb25zdCB0ID0gdGhpcy5nZXRUb3RhbHMoKTtcbiAgICBjb25zdCBpY3VPdmVybG9hZFBjdCA9IE1hdGgubWluKDEwMCwgKHRoaXMuaWN1T3ZlcmxvYWREYXlzIC8gU0lNX0NPTkZJRy5vdmVybG9hZERheXNUb0NvbGxhcHNlKSAqIDEwMCk7XG4gICAgY29uc3QgbGl2ZVNjb3JlID0gdGhpcy5vdXRjb21lXG4gICAgICA/IHRoaXMub3V0Y29tZS5zY29yZVxuICAgICAgOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHRoaXMuZGF5ICogNCArIHRoaXMuY2l2aWNUcnVzdCAqIDIgKyB0aGlzLnN1cHBseSAqIDEuNSAtIHRoaXMudG90YWxEYXlzT3ZlckljdSAqIDIwKSk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGRheTogdGhpcy5kYXksXG4gICAgICBtYXhEYXlzOiBTSU1fQ09ORklHLm1heERheXMsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgc3BlZWQ6IHRoaXMuc3BlZWQsXG4gICAgICB2YXJpYW50QWN0aXZlOiB0aGlzLnZhcmlhbnRBY3RpdmUsXG4gICAgICB2YXJpYW50RGF5OiB0aGlzLnZhcmlhbnREYXksXG4gICAgICBiYXNlUjA6IHRoaXMuYmFzZVIwLFxuICAgICAgcnQ6IHRoaXMucnQsXG4gICAgICB0b3RhbFBvcDogdC50b3RhbFBvcCxcbiAgICAgIHN1c2NlcHRpYmxlUGN0OiB0LnN1c2NlcHRpYmxlUGN0LFxuICAgICAgaW5mZWN0ZWRQY3Q6IHQuaW5mZWN0ZWRQY3QsXG4gICAgICByZWNvdmVyZWRQY3Q6IHQucmVjb3ZlcmVkUGN0LFxuICAgICAgdmFjY2luYXRlZFBjdDogdC52YWNjaW5hdGVkUGN0LFxuICAgICAgaG9zcGl0YWxpemVkOiB0Lmhvc3BpdGFsaXplZCxcbiAgICAgIGljdUNhcGFjaXR5OiBTSU1fQ09ORklHLmljdUNhcGFjaXR5LFxuICAgICAgaWN1T3ZlcmxvYWRQY3QsXG4gICAgICBjaXZpY1RydXN0OiB0aGlzLmNpdmljVHJ1c3QsXG4gICAgICBzdXBwbHk6IHRoaXMuc3VwcGx5LFxuICAgICAgcG9saWNpZXM6IHsgLi4udGhpcy5wb2xpY2llcyB9LFxuICAgICAgZGlzdHJpY3RzOiB0aGlzLmRpc3RyaWN0cy5tYXAoKGQpID0+ICh7IC4uLmQgfSkpLFxuICAgICAgc2VsZWN0ZWREaXN0cmljdElkOiB0aGlzLnNlbGVjdGVkRGlzdHJpY3RJZCxcbiAgICAgIGFjdGl2ZU1vZGlmaWVyczogdGhpcy5hY3RpdmVNb2RpZmllcnMubWFwKChtKSA9PiAoeyAuLi5tIH0pKSxcbiAgICAgIGFjdGl2ZUV2ZW50OiB0aGlzLmFjdGl2ZUV2ZW50LFxuICAgICAgZXZlbnRMb2c6IFsuLi50aGlzLmV2ZW50TG9nXSxcbiAgICAgIGhpc3Rvcnk6IHRoaXMuaGlzdG9yeSxcbiAgICAgIG91dGNvbWU6IHRoaXMub3V0Y29tZSxcbiAgICAgIHNjb3JlOiBsaXZlU2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDb21tYW5kQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENpdHlNYXBSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL21hcFJlbmRlcmVyJztcbmltcG9ydCB7IEVwaWRlbWljQ2hhcnRSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL2NoYXJ0UmVuZGVyZXInO1xuaW1wb3J0IHsgUE9MSUNJRVMsIFBPTElDWV9PUkRFUiB9IGZyb20gJy4vc2ltL2NvbmZpZyc7XG5pbXBvcnQgeyBFcGlkZW1pY0VuZ2luZSB9IGZyb20gJy4vc2ltL2VuZ2luZSc7XG5pbXBvcnQgeyBDcmlzaXNFdmVudCwgUG9saWN5S2V5LCBTaW1PdXRjb21lLCBTaW1TbmFwc2hvdCwgU2ltU3BlZWQgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgSElHSF9TQ09SRV9LRVkgPSAncGF0aG9nZW5fcG9saWN5X2Jlc3Rfc2NvcmUnO1xuXG5mdW5jdGlvbiBlbDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFub2RlKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gIHJldHVybiBub2RlIGFzIFQ7XG59XG5cbmNsYXNzIFBhdGhvZ2VuUG9saWN5QXBwIHtcbiAgcHJpdmF0ZSBlbmdpbmU6IEVwaWRlbWljRW5naW5lO1xuICBwcml2YXRlIGF1ZGlvOiBDb21tYW5kQXVkaW87XG4gIHByaXZhdGUgbWFwUmVuZGVyZXI6IENpdHlNYXBSZW5kZXJlcjtcbiAgcHJpdmF0ZSBjaGFydFJlbmRlcmVyOiBFcGlkZW1pY0NoYXJ0UmVuZGVyZXI7XG5cbiAgcHJpdmF0ZSBsYXN0RnJhbWVUaW1lID0gMDtcbiAgcHJpdmF0ZSBodWRUaWNrID0gMDtcbiAgcHJpdmF0ZSByZW5kZXJlZEV2ZW50SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlbmRlcmVkT3V0Y29tZSA9IGZhbHNlO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0aXRsZS1vdmVybGF5Jyk7XG4gIHByaXZhdGUgc3RhcnRCdG4gPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheSA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2FtZW92ZXItb3ZlcmxheScpO1xuICBwcml2YXRlIHJlcGxheUJ0biA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlcGxheScpO1xuICBwcml2YXRlIGV2ZW50T3ZlcmxheSA9IGVsPEhUTUxEaXZFbGVtZW50PignZXZlbnQtb3ZlcmxheScpO1xuICBwcml2YXRlIGV2ZW50QmFkZ2UgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdldmVudC1iYWRnZScpO1xuICBwcml2YXRlIGV2ZW50VGl0bGUgPSBlbDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdldmVudC10aXRsZScpO1xuICBwcml2YXRlIGV2ZW50SGVhZGxpbmUgPSBlbDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ2V2ZW50LWhlYWRsaW5lJyk7XG4gIHByaXZhdGUgZXZlbnREZXNjID0gZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdldmVudC1kZXNjJyk7XG4gIHByaXZhdGUgZXZlbnRPcHRpb25zID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdldmVudC1vcHRpb25zJyk7XG5cbiAgcHJpdmF0ZSBkYXlWYWx1ZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1kYXknKTtcbiAgcHJpdmF0ZSBydFZhbHVlID0gZWw8SFRNTFNwYW5FbGVtZW50PignaHVkLXJ0Jyk7XG4gIHByaXZhdGUgaWN1VmFsdWUgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdodWQtaWN1Jyk7XG4gIHByaXZhdGUgaWN1QmFyRmlsbCA9IGVsPEhUTUxEaXZFbGVtZW50PignaHVkLWljdS1maWxsJyk7XG4gIHByaXZhdGUgdHJ1c3RWYWx1ZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC10cnVzdCcpO1xuICBwcml2YXRlIHRydXN0QmFyRmlsbCA9IGVsPEhUTUxEaXZFbGVtZW50PignaHVkLXRydXN0LWZpbGwnKTtcbiAgcHJpdmF0ZSBzdXBwbHlWYWx1ZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1zdXBwbHknKTtcbiAgcHJpdmF0ZSBzdXBwbHlCYXJGaWxsID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtc3VwcGx5LWZpbGwnKTtcbiAgcHJpdmF0ZSBzaXJTID0gZWw8SFRNTFNwYW5FbGVtZW50Pignc2lyLXMnKTtcbiAgcHJpdmF0ZSBzaXJJID0gZWw8SFRNTFNwYW5FbGVtZW50Pignc2lyLWknKTtcbiAgcHJpdmF0ZSBzaXJSID0gZWw8SFRNTFNwYW5FbGVtZW50Pignc2lyLXInKTtcbiAgcHJpdmF0ZSBzaXJTZWdTID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzaXItc2VnLXMnKTtcbiAgcHJpdmF0ZSBzaXJTZWdJID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzaXItc2VnLWknKTtcbiAgcHJpdmF0ZSBzaXJTZWdSID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzaXItc2VnLXInKTtcblxuICBwcml2YXRlIHZhcmlhbnRCYWRnZSA9IGVsPEhUTUxEaXZFbGVtZW50PigndmFyaWFudC1iYWRnZScpO1xuICBwcml2YXRlIG92ZXJsb2FkQmFubmVyID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdvdmVybG9hZC1iYW5uZXInKTtcbiAgcHJpdmF0ZSBvdmVybG9hZEZpbGwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ292ZXJsb2FkLWZpbGwnKTtcblxuICBwcml2YXRlIGJ0blBsYXlQYXVzZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXBsYXktcGF1c2UnKTtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuICBwcml2YXRlIHNwZWVkQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXSA9IFtcbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zcGVlZC0xJyksXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3BlZWQtMicpLFxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNwZWVkLTQnKSxcbiAgXTtcblxuICBwcml2YXRlIGRpc3RyaWN0TmFtZSA9IGVsPEhUTUxEaXZFbGVtZW50PignZGlzdC1uYW1lJyk7XG4gIHByaXZhdGUgZGlzdHJpY3RSb2xlID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdkaXN0LXJvbGUnKTtcbiAgcHJpdmF0ZSBkaXN0cmljdFN0YXRzID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdkaXN0LXN0YXRzJyk7XG4gIHByaXZhdGUgbW9kaWZpZXJzQ29udGFpbmVyID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdhY3RpdmUtbW9kaWZpZXJzJyk7XG4gIHByaXZhdGUgcG9saWN5RGVjayA9IGVsPEhUTUxEaXZFbGVtZW50PigncG9saWN5LWRlY2snKTtcbiAgcHJpdmF0ZSB0aWNrZXJUZXh0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0aWNrZXItdGV4dCcpO1xuXG4gIC8vIE1vYmlsZSB0YWIgY29udHJvbHNcbiAgcHJpdmF0ZSB0YWJNYXBCdG4gPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ3RhYi1tYXAnKTtcbiAgcHJpdmF0ZSB0YWJQb2xpY3lCdG4gPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ3RhYi1wb2xpY3knKTtcbiAgcHJpdmF0ZSBtYWluR3JpZCA9IGVsPEhUTUxEaXZFbGVtZW50PignY29tbWFuZC1ncmlkJyk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBDb21tYW5kQXVkaW8oKTtcbiAgICB0aGlzLmVuZ2luZSA9IG5ldyBFcGlkZW1pY0VuZ2luZSh7XG4gICAgICBvblZhcmlhbnRFbWVyZ2VuY2U6ICgpID0+IHRoaXMuYXVkaW8ucGxheSgndmFyaWFudCcpLFxuICAgICAgb25DcmlzaXNFdmVudDogKGV2OiBDcmlzaXNFdmVudCkgPT4ge1xuICAgICAgICBpZiAoZXYuaWQgIT09ICd2YXJpYW50X2I0JykgdGhpcy5hdWRpby5wbGF5KCdhbGVydCcpO1xuICAgICAgfSxcbiAgICAgIG9uSWN1V2FybmluZzogKCkgPT4gdGhpcy5hdWRpby5wbGF5KCdpY3Vfd2FybicpLFxuICAgICAgb25PdXRjb21lOiAob3V0Y29tZTogU2ltT3V0Y29tZSkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkob3V0Y29tZS53b24gPyAnd2luJyA6ICdsb3NlJyk7XG4gICAgICAgIGlmIChvdXRjb21lLnNjb3JlID49IHRoaXMuZW5naW5lLmJlc3RTY29yZSkge1xuICAgICAgICAgIHZvaWQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCB0aGlzLmVuZ2luZS5iZXN0U2NvcmUpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5tYXBSZW5kZXJlciA9IG5ldyBDaXR5TWFwUmVuZGVyZXIoZWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdjaXR5LW1hcC1jYW52YXMnKSk7XG4gICAgdGhpcy5jaGFydFJlbmRlcmVyID0gbmV3IEVwaWRlbWljQ2hhcnRSZW5kZXJlcihlbDxIVE1MQ2FudmFzRWxlbWVudD4oJ2VwaWRlbWljLWNoYXJ0LWNhbnZhcycpKTtcblxuICAgIHRoaXMuYnVpbGRQb2xpY3lEZWNrKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuXG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVCZXN0U2NvcmUoKTtcbiAgICB0aGlzLnN5bmNIdWQodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZUJlc3RTY29yZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KEhJR0hfU0NPUkVfS0VZLCAwKTtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHNhdmVkKSAmJiBzYXZlZCA+IDApIHtcbiAgICAgIHRoaXMuZW5naW5lLmJlc3RTY29yZSA9IHNhdmVkO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRQb2xpY3lEZWNrKCk6IHZvaWQge1xuICAgIHRoaXMucG9saWN5RGVjay5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBQT0xJQ1lfT1JERVIpIHtcbiAgICAgIGNvbnN0IHNwZWMgPSBQT0xJQ0lFU1trZXldO1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAncG9saWN5LWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LnBvbGljeSA9IGtleTtcblxuICAgICAgY29uc3QgaGVhZGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBoZWFkZXIuY2xhc3NOYW1lID0gJ3BvbGljeS1oZWFkZXInO1xuICAgICAgaGVhZGVyLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBvbGljeS10aXRsZS1ncm91cFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicG9saWN5LXRhZ1wiPiR7c3BlYy5pY29ufTwvc3Bhbj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBvbGljeS1uYW1lXCI+JHtzcGVjLm5hbWV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicG9saWN5LXN1YlwiPiR7c3BlYy5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktZWZmZWN0XCIgaWQ9XCJwb2xpY3ktZWZmZWN0LSR7a2V5fVwiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3Qgc2VnUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBzZWdSb3cuY2xhc3NOYW1lID0gJ3BvbGljeS1sZXZlbHMnO1xuICAgICAgZm9yIChjb25zdCBsdmwgb2Ygc3BlYy5sZXZlbHMpIHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbHZsLWJ0bic7XG4gICAgICAgIGJ0bi5kYXRhc2V0LnBvbGljeSA9IGtleTtcbiAgICAgICAgYnRuLmRhdGFzZXQubGV2ZWwgPSBTdHJpbmcobHZsLmxldmVsKTtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImx2bC1udW1cIj5MJHtsdmwubGV2ZWx9PC9zcGFuPjxzcGFuIGNsYXNzPVwibHZsLXR4dFwiPiR7bHZsLnNob3J0TGFiZWx9PC9zcGFuPmA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgICBjb25zdCBwcmV2ID0gdGhpcy5lbmdpbmUucG9saWNpZXNba2V5XTtcbiAgICAgICAgICBpZiAocHJldiAhPT0gbHZsLmxldmVsKSB7XG4gICAgICAgICAgICB0aGlzLmVuZ2luZS5zZXRQb2xpY3koa2V5LCBsdmwubGV2ZWwpO1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5KGx2bC5sZXZlbCA+IHByZXYgPyAncG9saWN5X3VwJyA6ICdwb2xpY3lfZG93bicpO1xuICAgICAgICAgICAgdGhpcy5zeW5jSHVkKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHNlZ1Jvdy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGhlYWRlcik7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKHNlZ1Jvdyk7XG4gICAgICB0aGlzLnBvbGljeURlY2suYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhbmRsZVN0YXJ0ID0gKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IG51bGw7XG4gICAgICB0aGlzLnJlbmRlcmVkT3V0Y29tZSA9IGZhbHNlO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnQoKTtcbiAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgfTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBoYW5kbGVTdGFydCk7XG4gICAgdGhpcy5yZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBoYW5kbGVTdGFydCk7XG5cbiAgICB0aGlzLmJ0blBsYXlQYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmdpbmUucGF1c2VkID0gIXRoaXMuZW5naW5lLnBhdXNlZDtcbiAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPOiBPRkYnIDogJ0FVRElPOiBPTic7XG4gICAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbXV0ZWQnLCBtdXRlZCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBzcGVlZHM6IFNpbVNwZWVkW10gPSBbMSwgMiwgNF07XG4gICAgdGhpcy5zcGVlZEJ1dHRvbnMuZm9yRWFjaCgoYnRuLCBpZHgpID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3BlZWQgPSBzcGVlZHNbaWR4XTtcbiAgICAgICAgdGhpcy5lbmdpbmUucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbWFwQ2FudmFzID0gZWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdjaXR5LW1hcC1jYW52YXMnKTtcbiAgICBtYXBDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuZW5naW5lLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGNvbnN0IGhpdElkID0gdGhpcy5tYXBSZW5kZXJlci5oaXRUZXN0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChoaXRJZCkge1xuICAgICAgICB0aGlzLmVuZ2luZS5zZWxlY3RlZERpc3RyaWN0SWQgPSBoaXRJZDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBNb2JpbGUgbmFycm93LXNjcmVlbiB2aWV3IHRvZ2dsZSAoTWFwK0N1cnZlIHZzIFBvbGljeSBEZWNrKVxuICAgIHRoaXMudGFiTWFwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5tYWluR3JpZC5kYXRhc2V0Lm1vYmlsZVRhYiA9ICdtYXAnO1xuICAgICAgdGhpcy50YWJNYXBCdG4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLnRhYlBvbGljeUJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgICB9KTtcbiAgICB0aGlzLnRhYlBvbGljeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMubWFpbkdyaWQuZGF0YXNldC5tb2JpbGVUYWIgPSAncG9saWN5JztcbiAgICAgIHRoaXMudGFiUG9saWN5QnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy50YWJNYXBCdG4uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5lbmdpbmUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGhhbmRsZVN0YXJ0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmVuZ2luZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZW5naW5lLnBhdXNlZCA9ICF0aGlzLmVuZ2luZS5wYXVzZWQ7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJykge1xuICAgICAgICB0aGlzLmVuZ2luZS5zcGVlZCA9IDE7XG4gICAgICAgIHRoaXMuZW5naW5lLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3BlZWQgPSAyO1xuICAgICAgICB0aGlzLmVuZ2luZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzMnIHx8IGUua2V5ID09PSAnNCcpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3BlZWQgPSA0O1xuICAgICAgICB0aGlzLmVuZ2luZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICAgICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5tYXBSZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLmNoYXJ0UmVuZGVyZXIucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AodGltZXN0YW1wOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sYXN0RnJhbWVUaW1lID09PSAwKSB0aGlzLmxhc3RGcmFtZVRpbWUgPSB0aW1lc3RhbXA7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsICh0aW1lc3RhbXAgLSB0aGlzLmxhc3RGcmFtZVRpbWUpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHRpbWVzdGFtcDtcblxuICAgIHRoaXMuZW5naW5lLnVwZGF0ZShkdCk7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG5cbiAgICB0aGlzLm1hcFJlbmRlcmVyLnJlbmRlcihzbmFwLCBkdCk7XG4gICAgdGhpcy5jaGFydFJlbmRlcmVyLnJlbmRlcihzbmFwKTtcblxuICAgIHRoaXMuaHVkVGljayArPSBkdDtcbiAgICBpZiAodGhpcy5odWRUaWNrID49IDAuMDggfHwgc25hcC5hY3RpdmVFdmVudD8uaWQgIT09IHRoaXMucmVuZGVyZWRFdmVudElkIHx8IChzbmFwLm91dGNvbWUgJiYgIXRoaXMucmVuZGVyZWRPdXRjb21lKSkge1xuICAgICAgdGhpcy5odWRUaWNrID0gMDtcbiAgICAgIHRoaXMuc3luY0h1ZChzbmFwLCBmYWxzZSk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0cykgPT4gdGhpcy5sb29wKHRzKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoc25hcDogU2ltU25hcHNob3QsIGZvcmNlOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gT3ZlcmxheXMgdmlzaWJpbGl0eVxuICAgIGNvbnN0IGlzVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCB3YXNUaXRsZSA9IGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LmNvbnRhaW5zKCdpcy10aXRsZScpO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtdGl0bGUnLCBpc1RpdGxlKTtcbiAgICBpZiAod2FzVGl0bGUgIT09IGlzVGl0bGUpIHtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgICB9XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIC8vIFN5bmMgbXV0ZSBsYWJlbFxuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbXV0ZWQnLCBtdXRlZCk7XG5cbiAgICAvLyBUb3AgYmFyIHRlbGVtZXRyeVxuICAgIHRoaXMuZGF5VmFsdWUudGV4dENvbnRlbnQgPSBgREFZICR7TWF0aC5mbG9vcihzbmFwLmRheSl9IC8gJHtzbmFwLm1heERheXN9YDtcbiAgICB0aGlzLnJ0VmFsdWUudGV4dENvbnRlbnQgPSBzbmFwLnJ0LnRvRml4ZWQoMik7XG4gICAgdGhpcy5ydFZhbHVlLmNsYXNzTmFtZSA9IGBrcGktdmFsdWUgJHtzbmFwLnJ0IDwgMS4wID8gJ2dvb2QnIDogc25hcC5ydCA8IDEuNDUgPyAnd2FybicgOiAnY3JpdCd9YDtcblxuICAgIGNvbnN0IGhvc3BSb3VuZGVkID0gTWF0aC5yb3VuZChzbmFwLmhvc3BpdGFsaXplZCk7XG4gICAgY29uc3QgaWN1UGN0ID0gTWF0aC5taW4oMTAwLCAoaG9zcFJvdW5kZWQgLyBzbmFwLmljdUNhcGFjaXR5KSAqIDEwMCk7XG4gICAgY29uc3Qgb3ZlckNhcCA9IGhvc3BSb3VuZGVkID4gc25hcC5pY3VDYXBhY2l0eTtcbiAgICB0aGlzLmljdVZhbHVlLnRleHRDb250ZW50ID0gYCR7aG9zcFJvdW5kZWQudG9Mb2NhbGVTdHJpbmcoKX0gLyAke3NuYXAuaWN1Q2FwYWNpdHkudG9Mb2NhbGVTdHJpbmcoKX1gO1xuICAgIHRoaXMuaWN1VmFsdWUuY2xhc3NOYW1lID0gYGtwaS12YWx1ZSAke292ZXJDYXAgPyAnY3JpdCcgOiBpY3VQY3QgPiA3NSA/ICd3YXJuJyA6ICdnb29kJ31gO1xuICAgIHRoaXMuaWN1QmFyRmlsbC5zdHlsZS53aWR0aCA9IGAke2ljdVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuaWN1QmFyRmlsbC5jbGFzc05hbWUgPSBgYmFyLWZpbGwgJHtvdmVyQ2FwID8gJ2NyaXQnIDogaWN1UGN0ID4gNzUgPyAnd2FybicgOiAnY3lhbid9YDtcblxuICAgIGNvbnN0IHRydXN0Um91bmQgPSBNYXRoLnJvdW5kKHNuYXAuY2l2aWNUcnVzdCk7XG4gICAgdGhpcy50cnVzdFZhbHVlLnRleHRDb250ZW50ID0gYCR7dHJ1c3RSb3VuZH0lYDtcbiAgICB0aGlzLnRydXN0VmFsdWUuY2xhc3NOYW1lID0gYGtwaS12YWx1ZSAke3RydXN0Um91bmQgPCAyNSA/ICdjcml0JyA6IHRydXN0Um91bmQgPCA1MCA/ICd3YXJuJyA6ICdnb29kJ31gO1xuICAgIHRoaXMudHJ1c3RCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7dHJ1c3RSb3VuZH0lYDtcbiAgICB0aGlzLnRydXN0QmFyRmlsbC5jbGFzc05hbWUgPSBgYmFyLWZpbGwgJHt0cnVzdFJvdW5kIDwgMjUgPyAnY3JpdCcgOiB0cnVzdFJvdW5kIDwgNTAgPyAnd2FybicgOiAnZW1lcmFsZCd9YDtcblxuICAgIGNvbnN0IHN1cHBseVJvdW5kID0gTWF0aC5yb3VuZChzbmFwLnN1cHBseSk7XG4gICAgdGhpcy5zdXBwbHlWYWx1ZS50ZXh0Q29udGVudCA9IGAke3N1cHBseVJvdW5kfSVgO1xuICAgIHRoaXMuc3VwcGx5VmFsdWUuY2xhc3NOYW1lID0gYGtwaS12YWx1ZSAke3N1cHBseVJvdW5kIDwgMjUgPyAnY3JpdCcgOiBzdXBwbHlSb3VuZCA8IDQ1ID8gJ3dhcm4nIDogJ2dvb2QnfWA7XG4gICAgdGhpcy5zdXBwbHlCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7c3VwcGx5Um91bmR9JWA7XG4gICAgdGhpcy5zdXBwbHlCYXJGaWxsLmNsYXNzTmFtZSA9IGBiYXItZmlsbCAke3N1cHBseVJvdW5kIDwgMjUgPyAnY3JpdCcgOiBzdXBwbHlSb3VuZCA8IDQ1ID8gJ3dhcm4nIDogJ2FtYmVyJ31gO1xuXG4gICAgLy8gU0lSIGJyZWFrZG93biBiYXJcbiAgICB0aGlzLnNpclMudGV4dENvbnRlbnQgPSBgUyAke3NuYXAuc3VzY2VwdGlibGVQY3QudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnNpckkudGV4dENvbnRlbnQgPSBgSSAke3NuYXAuaW5mZWN0ZWRQY3QudG9GaXhlZCgyKX0lYDtcbiAgICB0aGlzLnNpclIudGV4dENvbnRlbnQgPSBgUiAke3NuYXAucmVjb3ZlcmVkUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5zaXJTZWdTLnN0eWxlLndpZHRoID0gYCR7c25hcC5zdXNjZXB0aWJsZVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuc2lyU2VnSS5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAuNSwgc25hcC5pbmZlY3RlZFBjdCkudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnNpclNlZ1Iuc3R5bGUud2lkdGggPSBgJHtzbmFwLnJlY292ZXJlZFBjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgLy8gVmFyaWFudCAmIElDVSBvdmVybG9hZCBhbGVydCBpbmRpY2F0b3JzXG4gICAgdGhpcy52YXJpYW50QmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNuYXAudmFyaWFudEFjdGl2ZSk7XG4gICAgdGhpcy5vdmVybG9hZEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLmljdU92ZXJsb2FkUGN0IDw9IDEpO1xuICAgIHRoaXMub3ZlcmxvYWRGaWxsLnN0eWxlLndpZHRoID0gYCR7c25hcC5pY3VPdmVybG9hZFBjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgLy8gU3BlZWQgJiBwbGF5L3BhdXNlIGNvbnRyb2xzXG4gICAgdGhpcy5idG5QbGF5UGF1c2UudGV4dENvbnRlbnQgPSBzbmFwLnBhdXNlZCA/ICdcdTI1QjYgUkVTVU1FJyA6ICdcdTI3NUFcdTI3NUEgUEFVU0UnO1xuICAgIHRoaXMuYnRuUGxheVBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2lzLXBhdXNlZCcsIHNuYXAucGF1c2VkKTtcbiAgICBjb25zdCBzcGVlZHM6IFNpbVNwZWVkW10gPSBbMSwgMiwgNF07XG4gICAgdGhpcy5zcGVlZEJ1dHRvbnMuZm9yRWFjaCgoYiwgaSkgPT4ge1xuICAgICAgYi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNwZWVkID09PSBzcGVlZHNbaV0gJiYgIXNuYXAucGF1c2VkKTtcbiAgICB9KTtcblxuICAgIC8vIFNlbGVjdGVkIERpc3RyaWN0IEluc3BlY3RvclxuICAgIGNvbnN0IGRpc3QgPSBzbmFwLmRpc3RyaWN0cy5maW5kKChkKSA9PiBkLmlkID09PSBzbmFwLnNlbGVjdGVkRGlzdHJpY3RJZCkgPz8gc25hcC5kaXN0cmljdHNbMF07XG4gICAgaWYgKGRpc3QpIHtcbiAgICAgIGNvbnN0IHNQY3QgPSAoZGlzdC5zdXNjZXB0aWJsZSAvIGRpc3QucG9wdWxhdGlvbikgKiAxMDA7XG4gICAgICBjb25zdCBpUGN0ID0gKGRpc3QuaW5mZWN0ZWQgLyBkaXN0LnBvcHVsYXRpb24pICogMTAwO1xuICAgICAgY29uc3QgclBjdCA9IChkaXN0LnJlY292ZXJlZCAvIGRpc3QucG9wdWxhdGlvbikgKiAxMDA7XG4gICAgICB0aGlzLmRpc3RyaWN0TmFtZS50ZXh0Q29udGVudCA9IGRpc3QubmFtZTtcbiAgICAgIHRoaXMuZGlzdHJpY3RSb2xlLnRleHRDb250ZW50ID0gYCR7ZGlzdC5yb2xlfSBcdTAwQjcgUG9wICR7KGRpc3QucG9wdWxhdGlvbiAvIDEwMDApLnRvRml4ZWQoMCl9a2A7XG4gICAgICB0aGlzLmRpc3RyaWN0U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Bhbj5SdCA8Yj4ke2Rpc3QubG9jYWxSdC50b0ZpeGVkKDIpfTwvYj48L3NwYW4+XG4gICAgICAgIDxzcGFuPklORiA8YiBjbGFzcz1cIiR7aVBjdCA+IDIgPyAnY3JpdCcgOiBpUGN0ID4gMC43ID8gJ3dhcm4nIDogJ2N5YW4nfVwiPiR7aVBjdC50b0ZpeGVkKDIpfSU8L2I+PC9zcGFuPlxuICAgICAgICA8c3Bhbj5JTU1VTkUgPGI+JHtyUGN0LnRvRml4ZWQoMSl9JTwvYj48L3NwYW4+XG4gICAgICAgIDxzcGFuPlNVU0MgPGI+JHtzUGN0LnRvRml4ZWQoMSl9JTwvYj48L3NwYW4+XG4gICAgICAgIDxzcGFuPklDVSA8Yj4ke01hdGgucm91bmQoZGlzdC5ob3NwaXRhbGl6ZWQpfTwvYj48L3NwYW4+XG4gICAgICBgO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBNb2RpZmllcnMgcGlsbHNcbiAgICBpZiAoc25hcC5hY3RpdmVNb2RpZmllcnMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLm1vZGlmaWVyc0NvbnRhaW5lci5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJtb2QtcGlsbCBuZXV0cmFsXCI+Q2l0eSBTeXN0ZW1zIE5vbWluYWw8L3NwYW4+YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2RpZmllcnNDb250YWluZXIuaW5uZXJIVE1MID0gc25hcC5hY3RpdmVNb2RpZmllcnNcbiAgICAgICAgLm1hcChcbiAgICAgICAgICAobSkgPT5cbiAgICAgICAgICAgIGA8c3BhbiBjbGFzcz1cIm1vZC1waWxsICR7bS5jYXRlZ29yeX1cIj4ke20ubGFiZWx9ICgke01hdGguY2VpbChtLmRheXNSZW1haW5pbmcpfWQpPC9zcGFuPmBcbiAgICAgICAgKVxuICAgICAgICAuam9pbignJyk7XG4gICAgfVxuXG4gICAgLy8gUG9saWN5IGJ1dHRvbnMgYWN0aXZlIHN0YXRlXG4gICAgaWYgKGZvcmNlIHx8IHRoaXMuaHVkVGljayA9PT0gMCkge1xuICAgICAgZm9yIChjb25zdCBrZXkgb2YgUE9MSUNZX09SREVSKSB7XG4gICAgICAgIGNvbnN0IGN1ckx2bCA9IHNuYXAucG9saWNpZXNba2V5XTtcbiAgICAgICAgY29uc3QgZWZmRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgcG9saWN5LWVmZmVjdC0ke2tleX1gKTtcbiAgICAgICAgaWYgKGVmZkVsKSBlZmZFbC50ZXh0Q29udGVudCA9IFBPTElDSUVTW2tleV0ubGV2ZWxzW2N1ckx2bF0uZWZmZWN0U3VtbWFyeTtcbiAgICAgICAgY29uc3QgYnV0dG9ucyA9IHRoaXMucG9saWN5RGVjay5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PihgYnV0dG9uW2RhdGEtcG9saWN5PVwiJHtrZXl9XCJdYCk7XG4gICAgICAgIGJ1dHRvbnMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgICAgIGIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgTnVtYmVyKGIuZGF0YXNldC5sZXZlbCkgPT09IGN1ckx2bCk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExhdGVzdCB0aWNrZXIgbG9nXG4gICAgaWYgKHNuYXAuZXZlbnRMb2cubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy50aWNrZXJUZXh0LnRleHRDb250ZW50ID0gc25hcC5ldmVudExvZ1swXTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgQ3Jpc2lzIEV2ZW50IG1vZGFsXG4gICAgY29uc3QgZXZJZCA9IHNuYXAuYWN0aXZlRXZlbnQ/LmlkID8/IG51bGw7XG4gICAgaWYgKGV2SWQgIT09IHRoaXMucmVuZGVyZWRFdmVudElkKSB7XG4gICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IGV2SWQ7XG4gICAgICBpZiAoc25hcC5hY3RpdmVFdmVudCkge1xuICAgICAgICB0aGlzLnJlbmRlckV2ZW50TW9kYWwoc25hcC5hY3RpdmVFdmVudCk7XG4gICAgICAgIHRoaXMuZXZlbnRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5ldmVudE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gR2FtZSBPdmVyIHN1bW1hcnlcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgc25hcC5vdXRjb21lICYmICF0aGlzLnJlbmRlcmVkT3V0Y29tZSkge1xuICAgICAgdGhpcy5yZW5kZXJlZE91dGNvbWUgPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJPdXRjb21lTW9kYWwoc25hcC5vdXRjb21lLCBzbmFwLmJlc3RTY29yZSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHdpbmRvdy5nYW1lLnN0YXRlXG4gICAgdGhpcy51cGRhdGVXaW5kb3dHYW1lU3RhdGUoc25hcCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckV2ZW50TW9kYWwoZXY6IENyaXNpc0V2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5ldmVudEJhZGdlLnRleHRDb250ZW50ID1cbiAgICAgIGV2LmNhdGVnb3J5ID09PSAndmFyaWFudCdcbiAgICAgICAgPyAnQklPLUdFTk9NSUMgQUxFUlQnXG4gICAgICAgIDogZXYuY2F0ZWdvcnkgPT09ICdzdXBwbHknXG4gICAgICAgICAgPyAnU1VQUExZIENIQUlOIENSSVNJUydcbiAgICAgICAgICA6ICdDSVZJQyBESVNSVVBUSU9OJztcbiAgICB0aGlzLmV2ZW50QmFkZ2UuY2xhc3NOYW1lID0gYGV2ZW50LWJhZGdlICR7ZXYuY2F0ZWdvcnl9YDtcbiAgICB0aGlzLmV2ZW50VGl0bGUudGV4dENvbnRlbnQgPSBldi50aXRsZTtcbiAgICB0aGlzLmV2ZW50SGVhZGxpbmUudGV4dENvbnRlbnQgPSBldi5oZWFkbGluZTtcbiAgICB0aGlzLmV2ZW50RGVzYy50ZXh0Q29udGVudCA9IGV2LmRlc2NyaXB0aW9uO1xuXG4gICAgdGhpcy5ldmVudE9wdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgZXYub3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdldmVudC1vcHRpb24tYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwib3B0LWxhYmVsXCI+JHtvcHQubGFiZWx9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cIm9wdC10cmFkZW9mZlwiPiR7b3B0LnRyYWRlb2ZmfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuZW5naW5lLnJlc29sdmVFdmVudChpZHgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZXZlbnRPcHRpb25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck91dGNvbWVNb2RhbChvdXRjb21lOiBTaW1PdXRjb21lLCBiZXN0U2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIGVsPEhUTUxEaXZFbGVtZW50PignZ28tYmFkZ2UnKS50ZXh0Q29udGVudCA9IG91dGNvbWUud29uID8gJ09VVEJSRUFLIENPTlRBSU5FRCcgOiAnUkVTUE9OU0UgQ09MTEFQU0VEJztcbiAgICBlbDxIVE1MRGl2RWxlbWVudD4oJ2dvLWJhZGdlJykuY2xhc3NOYW1lID0gYGdvLWJhZGdlICR7b3V0Y29tZS53b24gPyAnd2luJyA6ICdsb3NlJ31gO1xuICAgIGVsPEhUTUxIZWFkaW5nRWxlbWVudD4oJ2dvLXRpdGxlJykudGV4dENvbnRlbnQgPSBvdXRjb21lLndvblxuICAgICAgPyAnQ2l0eSBIZWFsdGggVGFzayBGb3JjZSBTdWNjZWVkZWQnXG4gICAgICA6ICdQdWJsaWMgSGVhbHRoIENyaXNpcyBPdmVyd2hlbG1lZCc7XG4gICAgZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdnby1yZWFzb24nKS50ZXh0Q29udGVudCA9IG91dGNvbWUucmVhc29uO1xuICAgIGVsPEhUTUxEaXZFbGVtZW50PignZ28tZ3JhZGUnKS50ZXh0Q29udGVudCA9IG91dGNvbWUuZ3JhZGU7XG4gICAgZWw8SFRNTERpdkVsZW1lbnQ+KCdnby1ncmFkZScpLmNsYXNzTmFtZSA9IGBnby1ncmFkZSBncmFkZS0ke291dGNvbWUuZ3JhZGUudG9Mb3dlckNhc2UoKX1gO1xuXG4gICAgZWw8SFRNTERpdkVsZW1lbnQ+KCdnby1zdGF0cycpLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnby1zdGF0XCI+PHNwYW4+U0NPUkU8L3NwYW4+PHN0cm9uZz4ke291dGNvbWUuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZ28tc3RhdFwiPjxzcGFuPkJFU1Q8L3NwYW4+PHN0cm9uZz4ke2Jlc3RTY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnby1zdGF0XCI+PHNwYW4+REFZUzwvc3Bhbj48c3Ryb25nPiR7b3V0Y29tZS5kYXlzQ29tcGxldGVkfSAvIDkwPC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZ28tc3RhdFwiPjxzcGFuPlBFQUsgSUNVPC9zcGFuPjxzdHJvbmc+JHtvdXRjb21lLnBlYWtIb3NwaXRhbGl6ZWR9IC8gMSwyMDA8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnby1zdGF0XCI+PHNwYW4+Q0lWSUMgVFJVU1Q8L3NwYW4+PHN0cm9uZz4ke291dGNvbWUuZmluYWxUcnVzdH0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZ28tc3RhdFwiPjxzcGFuPklNTVVORSAlPC9zcGFuPjxzdHJvbmc+JHtvdXRjb21lLmZpbmFsSW1tdW5lUGN0fSU8L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0dhbWUoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgICAgICBzY29yZTogc25hcC5zY29yZSxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIGRheTogc25hcC5kYXksXG4gICAgICAgIHJ0OiBzbmFwLnJ0LFxuICAgICAgICBob3NwaXRhbGl6ZWQ6IHNuYXAuaG9zcGl0YWxpemVkLFxuICAgICAgICBpY3VDYXBhY2l0eTogc25hcC5pY3VDYXBhY2l0eSxcbiAgICAgICAgY2l2aWNUcnVzdDogc25hcC5jaXZpY1RydXN0LFxuICAgICAgICBzdXBwbHk6IHNuYXAuc3VwcGx5LFxuICAgICAgICB2YXJpYW50QWN0aXZlOiBzbmFwLnZhcmlhbnRBY3RpdmUsXG4gICAgICAgIGFjdGl2ZUV2ZW50SWQ6IHNuYXAuYWN0aXZlRXZlbnQ/LmlkID8/IG51bGwsXG4gICAgICAgIHNlbGVjdGVkRGlzdHJpY3RJZDogc25hcC5zZWxlY3RlZERpc3RyaWN0SWQsXG4gICAgICAgIHBvbGljaWVzOiB7IC4uLnNuYXAucG9saWNpZXMgfSxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAuNTYsIHk6IDAuNjkgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZShkdCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcyA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgICAgIHRoaXMubWFwUmVuZGVyZXIucmVuZGVyKHMsIDAuMDE2KTtcbiAgICAgICAgdGhpcy5jaGFydFJlbmRlcmVyLnJlbmRlcihzKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKHMsIHRydWUpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuZW5naW5lLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5lbmdpbmUucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICBzdGFydDogKCkgPT4ge1xuICAgICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyZWRPdXRjb21lID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZW5naW5lLnN0YXJ0KCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICAgIH0sXG4gICAgICByZXN0YXJ0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMucmVuZGVyZWRFdmVudElkID0gbnVsbDtcbiAgICAgICAgdGhpcy5yZW5kZXJlZE91dGNvbWUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnQoKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgICAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgICAgfSxcbiAgICAgIHNldFBvbGljeTogKGtleTogUG9saWN5S2V5LCBsZXZlbDogMCB8IDEgfCAyIHwgMykgPT4ge1xuICAgICAgICB0aGlzLmVuZ2luZS5zZXRQb2xpY3koa2V5LCBsZXZlbCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICByZXNvbHZlRXZlbnQ6IChvcHRpb25JbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuZW5naW5lLnJlc29sdmVFdmVudChvcHRpb25JbmRleCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3REaXN0cmljdDogKGRpc3RyaWN0SWQ6IHN0cmluZykgPT4ge1xuICAgICAgICB0aGlzLmVuZ2luZS5zZWxlY3RlZERpc3RyaWN0SWQgPSBkaXN0cmljdElkO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVdpbmRvd0dhbWVTdGF0ZShzbmFwOiBTaW1TbmFwc2hvdCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY3JlZW4gPSBzbmFwLnNjcmVlbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHNuYXAuc2NvcmU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubGl2ZXMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoKDEwMCAtIHNuYXAuaWN1T3ZlcmxvYWRQY3QpIC8gMzQpKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5kYXkgPSBNYXRoLnJvdW5kKHNuYXAuZGF5ICogMTApIC8gMTA7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucnQgPSBNYXRoLnJvdW5kKHNuYXAucnQgKiAxMDApIC8gMTAwO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmhvc3BpdGFsaXplZCA9IE1hdGgucm91bmQoc25hcC5ob3NwaXRhbGl6ZWQpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmljdUNhcGFjaXR5ID0gc25hcC5pY3VDYXBhY2l0eTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5jaXZpY1RydXN0ID0gTWF0aC5yb3VuZChzbmFwLmNpdmljVHJ1c3QpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnN1cHBseSA9IE1hdGgucm91bmQoc25hcC5zdXBwbHkpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnZhcmlhbnRBY3RpdmUgPSBzbmFwLnZhcmlhbnRBY3RpdmU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYWN0aXZlRXZlbnRJZCA9IHNuYXAuYWN0aXZlRXZlbnQ/LmlkID8/IG51bGw7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2VsZWN0ZWREaXN0cmljdElkID0gc25hcC5zZWxlY3RlZERpc3RyaWN0SWQ7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucG9saWNpZXMgPSB7IC4uLnNuYXAucG9saWNpZXMgfTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgZXZlbiBpZiBmb250cy5yZWFkeSBpcyB1bmF2YWlsYWJsZVxuICB9XG4gIG5ldyBQYXRob2dlblBvbGljeUFwcCgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3QoKSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtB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LGNBQ1gsT0FBTztBQUFBLGNBQ1AsVUFBVTtBQUFBLGNBQ1YsZUFBZTtBQUFBLGNBQ2YsYUFBYTtBQUFBLGNBQ2IsWUFBWTtBQUFBLGNBQ1osYUFBYTtBQUFBLFlBQ2Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsYUFDRTtBQUFBLFFBQ0YsWUFBWTtBQUFBLFFBQ1osU0FBUztBQUFBLFVBQ1A7QUFBQSxZQUNFLE9BQU87QUFBQSxZQUNQLFVBQVU7QUFBQSxZQUNWLGFBQWE7QUFBQSxZQUNiLFlBQVk7QUFBQSxVQUNkO0FBQUEsVUFDQTtBQUFBLFlBQ0UsT0FBTztBQUFBLFlBQ1AsVUFBVTtBQUFBLFlBQ1YsWUFBWTtBQUFBLFlBQ1osYUFBYTtBQUFBLGNBQ1gsT0FBTztBQUFBLGNBQ1AsVUFBVTtBQUFBLGNBQ1YsZUFBZTtBQUFBLGNBQ2YsU0FBUztBQUFBLGNBQ1QsWUFBWTtBQUFBLGNBQ1osYUFBYTtBQUFBLFlBQ2Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsYUFDRTtBQUFBLFFBQ0YsWUFBWTtBQUFBLFFBQ1osU0FBUztBQUFBLFVBQ1A7QUFBQSxZQUNFLE9BQU87QUFBQSxZQUNQLFVBQVU7QUFBQSxZQUNWLGFBQWE7QUFBQSxZQUNiLFlBQVk7QUFBQSxVQUNkO0FBQUEsVUFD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

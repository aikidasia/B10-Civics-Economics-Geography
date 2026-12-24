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
  var TRACKS = {
    bgm: "assets/audio/bgm_inquiry.mp3",
    click: "assets/audio/sfx_click.wav",
    lock: "assets/audio/sfx_lock.wav",
    error: "assets/audio/sfx_error.wav",
    alarm: "assets/audio/sfx_alarm.wav",
    gavel: "assets/audio/sfx_gavel.wav",
    truck: "assets/audio/sfx_truck.wav",
    retrofit: "assets/audio/sfx_retrofit.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "truss_testimony_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStartBgm() {
      try {
        await this.manager.unlock();
        if (!this.loaded) {
          if (!this.loadingPromise) {
            this.loadingPromise = this.manager.load(TRACKS).then(() => {
              this.loaded = true;
            }).catch(() => {
              this.loaded = true;
            });
          }
          await this.loadingPromise;
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
        }
      } catch {
      }
    }
    playSfx(name, volume = 0.75) {
      if (!this.loaded) return;
      try {
        this.manager.playSfx(name, { volume, jitter: 0.04 });
      } catch {
      }
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/data.ts
  var TRUSS_NODES = [
    // Bottom chord (road deck level, ny = 0)
    { id: "B0", nx: 0, ny: 0, isSupport: true },
    { id: "B1", nx: 0.2, ny: 0 },
    { id: "B2", nx: 0.4, ny: 0 },
    { id: "B3", nx: 0.6, ny: 0 },
    { id: "B4", nx: 0.8, ny: 0 },
    { id: "B5", nx: 1, ny: 0, isSupport: true },
    // Top chord (ny = -1)
    { id: "T1", nx: 0.2, ny: -1 },
    { id: "T2", nx: 0.4, ny: -1 },
    { id: "T3", nx: 0.6, ny: -1 },
    { id: "T4", nx: 0.8, ny: -1 }
  ];
  var TRUSS_MEMBERS = [
    // Bottom chord
    { id: "BC0", from: "B0", to: "B1", kind: "bottom-chord" },
    { id: "BC1", from: "B1", to: "B2", kind: "bottom-chord" },
    { id: "BC2", from: "B2", to: "B3", kind: "bottom-chord" },
    { id: "BC3", from: "B3", to: "B4", kind: "bottom-chord" },
    { id: "BC4", from: "B4", to: "B5", kind: "bottom-chord" },
    // Top chord
    { id: "TC1", from: "T1", to: "T2", kind: "top-chord" },
    { id: "TC2", from: "T2", to: "T3", kind: "top-chord" },
    { id: "TC3", from: "T3", to: "T4", kind: "top-chord" },
    // Verticals
    { id: "V1", from: "B1", to: "T1", kind: "vertical" },
    { id: "V2", from: "B2", to: "T2", kind: "vertical" },
    { id: "V3", from: "B3", to: "T3", kind: "vertical" },
    { id: "V4", from: "B4", to: "T4", kind: "vertical" },
    // End portals & diagonals (4 investigated critical diagonals + 2 center bracing)
    { id: "D1", from: "B0", to: "T1", kind: "diagonal", strutId: "S1" },
    { id: "D2", from: "T1", to: "B2", kind: "diagonal", strutId: "S2" },
    { id: "D3", from: "B2", to: "T3", kind: "diagonal" },
    { id: "D4", from: "T2", to: "B3", kind: "diagonal" },
    { id: "D5", from: "B3", to: "T4", kind: "diagonal", strutId: "S3" },
    { id: "D6", from: "T4", to: "B5", kind: "diagonal", strutId: "S4" }
  ];
  function createInitialStruts() {
    return [
      {
        id: "S1",
        code: "S1",
        name: "West Portal Strut",
        jointLabel: "Joint B0\u2013T1",
        fromNode: "B0",
        toNode: "T1",
        angleDeg: 30,
        loadKN: 160,
        targetFx: Math.round(160 * Math.cos(30 * Math.PI / 180)),
        // 139 kN
        targetFy: Math.round(160 * Math.sin(30 * Math.PI / 180)),
        // 80 kN
        axialType: "compression",
        nominalYieldKN: 260,
        actualYieldKN: 155,
        peakFreightLoadKN: 185,
        trueSafetyFactor: 0.84,
        isCritical: true,
        yearsDeferred: 14,
        corrosionNote: "Severe de-icing salt corrosion at west abutment gusset; 40% section loss.",
        lastInspectionYear: 2012,
        vectorSolved: false,
        playerFx: 80,
        playerFy: 80,
        scanned: false,
        verified: false,
        playerFlaggedCritical: null,
        retrofitted: false
      },
      {
        id: "S2",
        code: "S2",
        name: "West Interior Diagonal",
        jointLabel: "Joint T1\u2013B2",
        fromNode: "T1",
        toNode: "B2",
        angleDeg: 60,
        loadKN: 120,
        targetFx: Math.round(120 * Math.cos(60 * Math.PI / 180)),
        // 60 kN
        targetFy: Math.round(120 * Math.sin(60 * Math.PI / 180)),
        // 104 kN
        axialType: "tension",
        nominalYieldKN: 260,
        actualYieldKN: 240,
        peakFreightLoadKN: 132,
        trueSafetyFactor: 1.82,
        isCritical: false,
        yearsDeferred: 4,
        corrosionNote: "Repainted in 2022 emergency patch; rivets intact with minimal surface scale.",
        lastInspectionYear: 2022,
        vectorSolved: false,
        playerFx: 60,
        playerFy: 60,
        scanned: false,
        verified: false,
        playerFlaggedCritical: null,
        retrofitted: false
      },
      {
        id: "S3",
        code: "S3",
        name: "East Interior Diagonal",
        jointLabel: "Joint B3\u2013T4",
        fromNode: "B3",
        toNode: "T4",
        angleDeg: 45,
        loadKN: 180,
        targetFx: Math.round(180 * Math.cos(45 * Math.PI / 180)),
        // 127 kN
        targetFy: Math.round(180 * Math.sin(45 * Math.PI / 180)),
        // 127 kN
        axialType: "tension",
        nominalYieldKN: 310,
        actualYieldKN: 290,
        peakFreightLoadKN: 180,
        trueSafetyFactor: 1.61,
        isCritical: false,
        yearsDeferred: 6,
        corrosionNote: "Minor coating peel along lower chord weld; structural thickness within spec.",
        lastInspectionYear: 2020,
        vectorSolved: false,
        playerFx: 90,
        playerFy: 90,
        scanned: false,
        verified: false,
        playerFlaggedCritical: null,
        retrofitted: false
      },
      {
        id: "S4",
        code: "S4",
        name: "East Pier Strut",
        jointLabel: "Joint T4\u2013B5",
        fromNode: "T4",
        toNode: "B5",
        angleDeg: 37,
        loadKN: 200,
        targetFx: Math.round(200 * Math.cos(37 * Math.PI / 180)),
        // 160 kN
        targetFy: Math.round(200 * Math.sin(37 * Math.PI / 180)),
        // 120 kN
        axialType: "compression",
        nominalYieldKN: 300,
        actualYieldKN: 190,
        peakFreightLoadKN: 215,
        trueSafetyFactor: 0.88,
        isCritical: true,
        yearsDeferred: 11,
        corrosionNote: "Active 14 mm fatigue crack propagating across east pier gusset plate.",
        lastInspectionYear: 2015,
        vectorSolved: false,
        playerFx: 100,
        playerFy: 100,
        scanned: false,
        verified: false,
        playerFlaggedCritical: null,
        retrofitted: false
      }
    ];
  }
  var FREIGHT_TRUCKS = [
    {
      id: "timber32",
      name: "32-Ton Timber Hauler",
      tonnage: 32,
      loadMultiplier: 0.72,
      cost: 0,
      description: "Baseline regional freight load (no traffic closure fee)."
    },
    {
      id: "steel48",
      name: "48-Ton Steel Coil Semi",
      tonnage: 48,
      loadMultiplier: 1,
      cost: 5e3,
      description: "Design-limit heavy freight test \u2014 exposes overstressed compression struts."
    },
    {
      id: "crane64",
      name: "64-Ton Crane Convoy",
      tonnage: 64,
      loadMultiplier: 1.24,
      cost: 8e3,
      description: "Extreme overload stress test \u2014 highlights peak deflection and critical gussets."
    }
  ];
  var HEARING_QUESTIONS = [
    {
      id: "q1",
      speaker: "Chairwoman Vance",
      role: "Civic Safety Board Chair",
      prompt: "Engineer, your trigonometry dossier shows uneven loading across the span. Which structural members are failing under heavy freight compression, and why?",
      evidenceHint: "Check your Audit Ledger: both end-portal struts (S1 & S4) carry heavy compression with Safety Factors below 1.0.",
      choices: [
        {
          id: "q1_a",
          label: "S1 & S4 \u2014 End-Portal Compression Buckling",
          detail: "Both end diagonals carry high horizontal/vertical compression with SF 0.84 and 0.88 due to corroded gussets.",
          isCorrect: true,
          feedback: "Accurate. Your force vectors and ultrasonic logs confirm S1 and S4 are below yield capacity."
        },
        {
          id: "q1_b",
          label: "S2 & S3 \u2014 Interior Tension Snap",
          detail: "The interior tension diagonals are overstressed above 250 kN under normal traffic.",
          isCorrect: false,
          feedback: "The ledger contradicts that \u2014 S2 (SF 1.82) and S3 (SF 1.61) remain safely above the 1.50 threshold."
        },
        {
          id: "q1_c",
          label: "Deck Asphalt Wear Only",
          detail: "Truss steel members are intact; only roadway resurfacing is needed.",
          isCorrect: false,
          feedback: "Unacceptable \u2014 ignoring sub-1.0 safety factors on primary compression struts risks catastrophic collapse."
        }
      ]
    },
    {
      id: "q2",
      speaker: "Chairwoman Vance",
      role: "Civic Safety Board Chair",
      prompt: "The Comptroller already slashed your inspection budget mid-audit. Why should Council authorize $3.8M now instead of deferring repairs another five years?",
      evidenceHint: "Compare Safety Factor < 1.0 collapse risk against 11\u201314 years of deferred maintenance.",
      choices: [
        {
          id: "q2_a",
          label: "Cosmetic Preservation for Riverfront Tourism",
          detail: "Repainting the bridge will improve civic appearance before next summer.",
          isCorrect: false,
          feedback: "Council will not release emergency infrastructure bonds for cosmetic work."
        },
        {
          id: "q2_b",
          label: "SF < 1.0 Imminent Collapse & Lifecycle Liability",
          detail: "11\u201314 yrs of deferred upkeep dropped S1 & S4 below SF 1.0; failure costs $65M+ and endangers lives.",
          isCorrect: true,
          feedback: "Compelling fiscal and engineering testimony. The Board records the liability disparity in the minutes."
        },
        {
          id: "q2_c",
          label: "Ban All Vehicles Permanently Without Repair",
          detail: "Close the river crossing indefinitely and leave the cracked span standing.",
          isCorrect: false,
          feedback: "Closing the sole freight corridor without retrofit paralyzes regional supply lines and fails our mandate."
        }
      ]
    },
    {
      id: "q3",
      speaker: "Chairwoman Vance",
      role: "Civic Safety Board Chair",
      prompt: "We have a $4.2M civic bond ceiling. Select the retrofit specification to certify the Millbrook River Truss for 50-year freight service.",
      evidenceHint: "Target SF >= 2.2 on all struts while staying within the $4.2M bond cap and preventing future deferral.",
      choices: [
        {
          id: "q3_a",
          label: "Patch Welds & Paint ($1.1M \u2014 SF 1.15)",
          detail: "Surface weld over the S4 crack and spot-paint S1 without replacing corroded steel.",
          isCorrect: false,
          feedback: "Rejected by code \u2014 SF 1.15 fails the 1.50 civic bridge safety standard."
        },
        {
          id: "q3_b",
          label: "Grade-50 Steel Retrofit + Gusset Plates + Annual Audit ($3.8M \u2014 SF 2.45)",
          detail: "Replace S1 & S4 with Grade-50 weathering steel, reinforce gussets, and mandate ring-fenced annual inspections.",
          isCorrect: true,
          feedback: "Motion carried! Emergency Retrofit Bond of $3.8M approved unanimously. Commencing steel retrofit."
        },
        {
          id: "q3_c",
          label: "Full Suspension Bridge Rebuild ($18.5M \u2014 Over Cap)",
          detail: "Demolish piers and construct a cable-stayed span.",
          isCorrect: false,
          feedback: "Exceeds the $4.2M municipal bond ceiling by over fourfold \u2014 Council cannot legally authorize it."
        }
      ]
    }
  ];
  var TRIG_REFERENCE = [
    { deg: 30, cos: "0.866", sin: "0.500" },
    { deg: 37, cos: "0.799", sin: "0.602" },
    { deg: 45, cos: "0.707", sin: "0.707" },
    { deg: 60, cos: "0.500", sin: "0.866" }
  ];
  var INITIAL_AUDIT_POINTS = 100;
  var INITIAL_BUDGET = 9e4;
  var ULTRASONIC_SCAN_COST = 25e3;
  var VECTOR_TOLERANCE_KN = 4;

  // src/bridgeRenderer.ts
  var BridgeRenderer = class {
    canvas;
    ctx;
    bgImg;
    truckImg;
    bgLoaded = false;
    truckLoaded = false;
    width = 800;
    height = 500;
    dpr = 1;
    sparks = [];
    // Cached screen coordinates of nodes for hit-testing
    nodeScreenPos = /* @__PURE__ */ new Map();
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/river_blueprint_bg.png";
      this.truckImg = new Image();
      this.truckImg.onload = () => {
        this.truckLoaded = true;
      };
      this.truckImg.src = "assets/sprites/freight_truck.png";
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect.width));
      this.height = Math.max(220, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }
    spawnSparks(strutId, color, count = 16) {
      const strut = TRUSS_MEMBERS.find((m) => m.strutId === strutId);
      if (!strut) return;
      const p1 = this.nodeScreenPos.get(strut.from);
      const p2 = this.nodeScreenPos.get(strut.to);
      if (!p1 || !p2) return;
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        this.sparks.push({
          x: mx + (Math.random() - 0.5) * 30,
          y: my + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          color
        });
      }
    }
    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 240 * dt;
      }
    }
    /** Hit-test click/tap in canvas CSS coordinates to select one of S1..S4 */
    hitTestStrut(clientX, clientY, struts) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let bestId = null;
      let bestDist = 34;
      for (const s of struts) {
        const p1 = this.nodeScreenPos.get(s.fromNode);
        const p2 = this.nodeScreenPos.get(s.toNode);
        if (!p1 || !p2) continue;
        const dist = pointToSegmentDist(x, y, p1.x, p1.y, p2.x, p2.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = s.id;
        }
      }
      return bestId;
    }
    getSelectedStrutAnchor(selectedStrutId, struts) {
      const s = struts.find((st) => st.id === selectedStrutId);
      if (!s) return { x: this.width * 0.5, y: this.height * 0.5 };
      const p1 = this.nodeScreenPos.get(s.fromNode);
      const p2 = this.nodeScreenPos.get(s.toNode);
      if (!p1 || !p2) return { x: this.width * 0.5, y: this.height * 0.5 };
      return { x: (p1.x + p2.x) * 0.5, y: (p1.y + p2.y) * 0.5 };
    }
    render(rc) {
      const { ctx, width: w, height: h } = this;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (rc.errorShake > 0.01) {
        const mag = rc.errorShake * 7;
        ctx.translate(
          Math.sin(rc.time * 55) * mag,
          Math.cos(rc.time * 47) * mag * 0.6
        );
      }
      ctx.fillStyle = "#09111f";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const canvasAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (canvasAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) * 0.55;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.globalAlpha = 0.88;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      this.drawBlueprintGrid(ctx, w, h);
      this.drawRiverShimmer(ctx, w, h, rc.time);
      const spanLeft = w * 0.12;
      const spanRight = w * 0.88;
      const spanW = spanRight - spanLeft;
      const deckY = h * 0.59;
      const trussH = Math.min(h * 0.29, spanW * 0.22);
      const truckOnBridge = rc.truckProgress >= -0.05 && rc.truckProgress <= 1.05;
      const truckNx = Math.max(0, Math.min(1, rc.truckProgress));
      const maxDeflect = truckOnBridge && rc.retrofitProgress < 0.8 ? 11 * rc.truckLoadMultiplier * (1 - rc.retrofitProgress * 0.7) : truckOnBridge ? 2.5 : 0;
      this.nodeScreenPos.clear();
      for (const node of TRUSS_NODES) {
        const x = spanLeft + node.nx * spanW;
        let dy = 0;
        if (!node.isSupport && maxDeflect > 0) {
          const proximity = Math.exp(-Math.pow((node.nx - truckNx) / 0.28, 2));
          const spanFactor = Math.sin(node.nx * Math.PI);
          dy = maxDeflect * proximity * spanFactor;
        }
        const y = deckY + node.ny * trussH + dy;
        this.nodeScreenPos.set(node.id, { x, y });
      }
      this.drawPiersAndDeck(ctx, spanLeft, spanRight, deckY, h, rc.retrofitProgress);
      const strutMap = new Map(rc.struts.map((s) => [s.id, s]));
      for (const member of TRUSS_MEMBERS) {
        const p1 = this.nodeScreenPos.get(member.from);
        const p2 = this.nodeScreenPos.get(member.to);
        if (!p1 || !p2) continue;
        const strut = member.strutId ? strutMap.get(member.strutId) : void 0;
        const isSelected = strut?.id === rc.selectedStrutId && rc.screen === "playing";
        this.drawTrussMember(ctx, p1, p2, member.kind, strut, isSelected, rc, truckOnBridge, truckNx);
      }
      for (const node of TRUSS_NODES) {
        const p = this.nodeScreenPos.get(node.id);
        if (!p) continue;
        ctx.save();
        ctx.fillStyle = node.isSupport ? "#94a3b8" : "#1e293b";
        ctx.strokeStyle = rc.retrofitProgress > 0.6 ? "#34d399" : "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, node.isSupport ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(203, 213, 225, 0.72)";
        ctx.font = '600 10px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText(node.id, p.x, node.ny < 0 ? p.y - 11 : p.y + 18);
        ctx.restore();
      }
      if (rc.truckProgress >= -0.22 && rc.truckProgress <= 1.22) {
        this.drawFreightTruck(ctx, spanLeft, spanW, deckY, rc.truckProgress, maxDeflect, rc.time);
      }
      if (rc.showVectors && rc.screen !== "title") {
        for (const s of rc.struts) {
          this.drawStrutOverlay(ctx, s, s.id === rc.selectedStrutId, rc);
        }
      }
      for (const sp of this.sparks) {
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    drawBlueprintGrid(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawRiverShimmer(ctx, w, h, time) {
      ctx.save();
      const waterTop = h * 0.78;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) {
        const y = waterTop + i * ((h - waterTop) / 9);
        const offset = Math.sin(time * 0.9 + i * 1.4) * 28;
        const segW = 70 + i % 3 * 45;
        const x = (i * 173 + time * 14) % (w + segW) - segW + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + segW, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPiersAndDeck(ctx, left, right, deckY, h, retrofitProgress) {
      ctx.save();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, deckY, left + 4, 11);
      ctx.fillRect(right - 4, deckY, ctx.canvas.width, 11);
      ctx.fillStyle = retrofitProgress > 0.5 ? "#1e3a5f" : "#263349";
      ctx.fillRect(left, deckY, right - left, 10);
      ctx.strokeStyle = retrofitProgress > 0.5 ? "#34d399" : "#64748b";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, deckY, right - left, 10);
      const drawPier = (px) => {
        ctx.fillStyle = "#141e30";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 16, deckY + 10);
        ctx.lineTo(px + 16, deckY + 10);
        ctx.lineTo(px + 24, h);
        ctx.lineTo(px - 24, h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawPier(left);
      drawPier(right);
      ctx.restore();
    }
    drawTrussMember(ctx, p1, p2, kind, strut, isSelected, rc, truckOnBridge, truckNx) {
      ctx.save();
      let strokeColor = "#475569";
      let glowColor = "";
      let lineW = kind === "bottom-chord" || kind === "top-chord" ? 6 : 4;
      if (strut) {
        lineW = isSelected ? 9 : 7;
        if (strut.retrofitted || rc.retrofitProgress > 0.65) {
          strokeColor = "#34d399";
          glowColor = "rgba(52, 211, 153, 0.55)";
        } else if (rc.showHeatmap) {
          const strutMidNx = ((TRUSS_NODES.find((n) => n.id === strut.fromNode)?.nx ?? 0.5) + (TRUSS_NODES.find((n) => n.id === strut.toNode)?.nx ?? 0.5)) * 0.5;
          const truckBoost = truckOnBridge ? Math.exp(-Math.pow((strutMidNx - truckNx) / 0.25, 2)) * 0.35 * rc.truckLoadMultiplier : 0;
          if (strut.isCritical) {
            const pulse = 0.65 + 0.35 * Math.sin(rc.time * (truckOnBridge ? 9 : 4));
            strokeColor = truckBoost > 0.15 ? "#ff2a55" : "#f43f5e";
            glowColor = `rgba(244, 63, 94, ${0.45 + pulse * 0.45})`;
          } else if (strut.axialType === "tension") {
            strokeColor = "#38bdf8";
            glowColor = "rgba(56, 189, 248, 0.45)";
          } else {
            strokeColor = "#fbbf24";
            glowColor = "rgba(251, 191, 36, 0.4)";
          }
        } else {
          strokeColor = strut.vectorSolved ? strut.axialType === "compression" ? "#fb7185" : "#38bdf8" : "#94a3b8";
        }
        if (isSelected) {
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 18;
        } else if (glowColor) {
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 14;
        }
      } else if (rc.retrofitProgress > 0.65) {
        strokeColor = "#38bdf8";
        ctx.shadowColor = "rgba(56, 189, 248, 0.3)";
        ctx.shadowBlur = 6;
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineW;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      if (strut && isSelected) {
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        const r = 18 + Math.sin(rc.time * 5) * 2.5;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (strut && strut.isCritical && !strut.retrofitted && rc.retrofitProgress < 0.5 && (rc.showHeatmap || strut.scanned || strut.verified)) {
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx - 6, my - 7);
        ctx.lineTo(mx + 2, my - 1);
        ctx.lineTo(mx - 3, my + 2);
        ctx.lineTo(mx + 5, my + 8);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawStrutOverlay(ctx, strut, isSelected, rc) {
      const p1 = this.nodeScreenPos.get(strut.fromNode);
      const p2 = this.nodeScreenPos.get(strut.toNode);
      if (!p1 || !p2) return;
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const labelOffsetY = strut.id === "S1" || strut.id === "S4" ? -24 : 24;
      ctx.save();
      const badgeText = strut.retrofitted ? `${strut.code} \u2713 SF 2.45` : rc.stage === 1 ? `${strut.code} \xB7 ${strut.loadKN}kN \xB7 ${strut.angleDeg}\xB0` : strut.scanned || strut.verified ? `${strut.code} \xB7 SF ${strut.trueSafetyFactor.toFixed(2)}` : `${strut.code} \xB7 ${strut.axialType === "compression" ? "COMP" : "TENS"}`;
      ctx.font = '700 11px "Space Mono", monospace';
      const textW = ctx.measureText(badgeText).width;
      const bw = textW + 14;
      const bh = 22;
      const bx = mx - bw * 0.5;
      const by = my + labelOffsetY - bh * 0.5;
      ctx.fillStyle = isSelected ? "rgba(15, 23, 42, 0.96)" : "rgba(9, 17, 31, 0.88)";
      ctx.strokeStyle = strut.retrofitted ? "#34d399" : isSelected ? "#fbbf24" : strut.vectorSolved && rc.stage === 1 ? "#38bdf8" : "rgba(148, 163, 184, 0.55)";
      ctx.lineWidth = isSelected ? 2 : 1.2;
      roundRect(ctx, bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = strut.retrofitted ? "#6ee7b7" : isSelected ? "#fde68a" : "#e2e8f0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, mx, by + bh * 0.5 + 0.5);
      if (strut.vectorSolved && !strut.retrofitted) {
        const arrowLen = 22;
        const color = strut.axialType === "compression" ? "#fb7185" : "#38bdf8";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + arrowLen, my);
        ctx.moveTo(mx, my);
        ctx.lineTo(mx, my - arrowLen * 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawFreightTruck(ctx, spanLeft, spanW, deckY, progress, maxDeflect, time) {
      const truckX = spanLeft + progress * spanW;
      const truckW = Math.min(138, Math.max(88, spanW * 0.19));
      const truckH = truckW * 0.5;
      const spanFactor = progress >= 0 && progress <= 1 ? Math.sin(progress * Math.PI) : 0;
      const bounce = Math.sin(time * 24) * 1.1;
      const wheelY = deckY + maxDeflect * spanFactor + bounce;
      ctx.save();
      if (this.truckLoaded) {
        ctx.drawImage(this.truckImg, truckX - truckW * 0.5, wheelY - truckH + 3, truckW, truckH);
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(truckX - 45, wheelY - 26, 90, 22);
      }
      const grad = ctx.createLinearGradient(truckX + truckW * 0.45, wheelY - 12, truckX + truckW * 0.9, wheelY - 8);
      grad.addColorStop(0, "rgba(253, 224, 71, 0.35)");
      grad.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(truckX + truckW * 0.45, wheelY - 16);
      ctx.lineTo(truckX + truckW * 0.95, wheelY - 24);
      ctx.lineTo(truckX + truckW * 0.95, wheelY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // src/vectorDiagram.ts
  function renderVectorDiagram(canvas, strut) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(220, Math.floor(rect.width || 320));
    const h = Math.max(120, Math.floor(rect.height || 148));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#09111f";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 16; x < w; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 16; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const originX = 34;
    const originY = h - 24;
    const availX = w - originX - 78;
    const availY = originY - 22;
    const rad = strut.angleDeg * Math.PI / 180;
    const maxXVal = Math.max(strut.loadKN * Math.cos(rad), strut.playerFx, strut.loadKN * 0.65);
    const maxYVal = Math.max(strut.loadKN * Math.sin(rad), strut.playerFy, strut.loadKN * 0.55);
    const scale = Math.min(availX / maxXVal, availY / maxYVal) * 0.92;
    const fxTargetPx = strut.loadKN * Math.cos(rad) * scale;
    const fyTargetPx = strut.loadKN * Math.sin(rad) * scale;
    const fxPlayerPx = Math.min(availX + 12, strut.playerFx * scale);
    const fyPlayerPx = Math.min(availY + 4, strut.playerFy * scale);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(originX - 8, originY);
    ctx.lineTo(w - 10, originY);
    ctx.moveTo(originX, originY + 8);
    ctx.lineTo(originX, 10);
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.beginPath();
    ctx.moveTo(originX + fxTargetPx, originY - fyTargetPx);
    ctx.lineTo(originX + fxTargetPx, originY);
    ctx.moveTo(originX + fxTargetPx, originY - fyTargetPx);
    ctx.lineTo(originX, originY - fyTargetPx);
    ctx.stroke();
    ctx.restore();
    const arcR = Math.min(34, Math.max(20, fxTargetPx * 0.28));
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(originX, originY, arcR, -rad, 0);
    ctx.stroke();
    const drawArrow = (x0, y0, x1, y1, color, lineW) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (len < 3) return;
      const ang = Math.atan2(dy, dx);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      const head = 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - head * Math.cos(ang - 0.42), y1 - head * Math.sin(ang - 0.42));
      ctx.lineTo(x1 - head * Math.cos(ang + 0.42), y1 - head * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.fill();
    };
    drawArrow(originX, originY, originX + fxPlayerPx, originY, "#38bdf8", 3);
    drawArrow(
      originX + fxPlayerPx,
      originY,
      originX + fxPlayerPx,
      originY - fyPlayerPx,
      "#f472b6",
      3
    );
    const resultantColor = strut.vectorSolved ? strut.axialType === "compression" ? "#fb7185" : "#38bdf8" : "#f8fafc";
    drawArrow(
      originX,
      originY,
      originX + fxTargetPx,
      originY - fyTargetPx,
      resultantColor,
      2.5
    );
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(originX, originY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(`F = ${strut.loadKN} kN`, 10, 16);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`\u03B8 = ${strut.angleDeg}\xB0`, 112, 16);
    ctx.fillStyle = "#38bdf8";
    const fxLabelX = Math.max(originX + 4, originX + fxPlayerPx * 0.5 - 24);
    ctx.fillText(`Fx=${strut.playerFx}`, fxLabelX, originY + 15);
    ctx.fillStyle = "#f472b6";
    const fyLabelX = Math.min(w - 64, originX + fxPlayerPx + 8);
    const fyLabelY = Math.max(28, originY - Math.max(16, fyPlayerPx * 0.5) + 4);
    ctx.fillText(`Fy=${strut.playerFy}`, fyLabelX, fyLabelY);
    ctx.restore();
  }

  // src/main.ts
  var TrussAndTestimonyGame = class {
    renderer;
    screen = "title";
    stage = 1;
    struts = createInitialStruts();
    selectedStrutId = "S1";
    auditPoints = INITIAL_AUDIT_POINTS;
    budget = INITIAL_BUDGET;
    budgetCutTriggered = false;
    budgetCutModalOpen = false;
    showHeatmap = true;
    showVectors = true;
    showTrigRef = false;
    activeTruckId = null;
    truckProgress = -1;
    truckLoadMultiplier = 1;
    hearingIndex = 0;
    hearingPassedCount = 0;
    hearingFeedback = "";
    hearingFeedbackOk = false;
    retrofitProgress = 0;
    errorShake = 0;
    time = 0;
    paused = false;
    toastTimer = 0;
    lastRafTime = 0;
    rafId = 0;
    // DOM refs
    hudBar;
    hudStage;
    hudAp;
    hudBudget;
    hudCutBadge;
    hudSf;
    btnHeatmap;
    btnVectors;
    btnMute;
    bridgeCanvas;
    bridgeFooter;
    strutQuickBar;
    bridgeToast;
    dossierPanel;
    titleOverlay;
    budgetCutModal;
    endModal;
    constructor() {
      this.bridgeCanvas = this.mustEl("bridge-canvas");
      this.hudBar = this.mustEl("hud-bar");
      this.hudStage = this.mustEl("hud-stage");
      this.hudAp = this.mustEl("hud-ap");
      this.hudBudget = this.mustEl("hud-budget");
      this.hudCutBadge = this.mustEl("hud-cut-badge");
      this.hudSf = this.mustEl("hud-sf");
      this.btnHeatmap = this.mustEl("btn-toggle-heatmap");
      this.btnVectors = this.mustEl("btn-toggle-vectors");
      this.btnMute = this.mustEl("btn-toggle-mute");
      this.bridgeFooter = this.mustEl("bridge-footer");
      this.strutQuickBar = this.mustEl("strut-quick-bar");
      this.bridgeToast = this.mustEl("bridge-toast");
      this.dossierPanel = this.mustEl("dossier-panel");
      this.titleOverlay = this.mustEl("title-overlay");
      this.budgetCutModal = this.mustEl("budget-cut-modal");
      this.endModal = this.mustEl("end-modal");
      this.renderer = new BridgeRenderer(this.bridgeCanvas);
      this.mustEl("workspace").classList.add("full-bridge");
      this.bindEvents();
      this.updateControlHint();
      this.renderer.resize();
      this.registerWindowHandle();
      this.syncHud();
      void document.fonts.ready.then(() => {
        this.renderer.resize();
      });
      this.lastRafTime = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    updateControlHint() {
      const hint = document.getElementById("control-hint");
      if (!hint) return;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      hint.textContent = isCoarse ? "Tap bridge struts to inspect & adjust sliders" : "Click bridge struts to inspect \xB7 Enter to start";
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.renderer.resize();
        this.redrawVectorDiagramIfPresent();
      });
      this.mustEl("btn-start").addEventListener("click", () => {
        this.startInvestigation();
      });
      this.mustEl("btn-replay").addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.resetAndStart();
      });
      this.mustEl("btn-ack-cut").addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.budgetCutModalOpen = false;
        this.budgetCutModal.classList.add("hidden");
        this.renderDossier();
      });
      this.btnHeatmap.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.showHeatmap = !this.showHeatmap;
        this.btnHeatmap.classList.toggle("active", this.showHeatmap);
      });
      this.btnVectors.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.showVectors = !this.showVectors;
        this.btnVectors.classList.toggle("active", this.showVectors);
      });
      this.btnMute.addEventListener("click", () => {
        void gameAudio.unlockAndStartBgm();
        const muted = gameAudio.toggleMute();
        this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
        this.btnMute.classList.toggle("active", !muted);
      });
      this.bridgeCanvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        const hit = this.renderer.hitTestStrut(e.clientX, e.clientY, this.struts);
        if (hit) {
          gameAudio.playSfx("click");
          this.selectStrut(hit);
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startInvestigation();
          return;
        }
        if (this.screen === "playing" && !this.budgetCutModalOpen) {
          if (e.key === "1") this.selectStrut("S1");
          else if (e.key === "2") this.selectStrut("S2");
          else if (e.key === "3") this.selectStrut("S3");
          else if (e.key === "4") this.selectStrut("S4");
        }
      });
    }
    startInvestigation() {
      void gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("gavel", 0.65);
      this.screen = "playing";
      this.mustEl("workspace").classList.remove("full-bridge");
      this.titleOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.bridgeFooter.classList.remove("hidden");
      this.dossierPanel.classList.remove("hidden");
      this.renderer.resize();
      this.syncHud();
      this.renderQuickBar();
      this.renderDossier();
      this.showToast("Stage 1: Resolve horizontal (Fx) & vertical (Fy) force vectors for all 4 struts.", "info");
    }
    resetAndStart() {
      this.stage = 1;
      this.struts = createInitialStruts();
      this.selectedStrutId = "S1";
      this.auditPoints = INITIAL_AUDIT_POINTS;
      this.budget = INITIAL_BUDGET;
      this.budgetCutTriggered = false;
      this.budgetCutModalOpen = false;
      this.activeTruckId = null;
      this.truckProgress = -1;
      this.hearingIndex = 0;
      this.hearingPassedCount = 0;
      this.hearingFeedback = "";
      this.retrofitProgress = 0;
      this.errorShake = 0;
      this.endModal.classList.add("hidden");
      this.budgetCutModal.classList.add("hidden");
      this.startInvestigation();
    }
    selectStrut(id) {
      if (!this.struts.some((s) => s.id === id)) return;
      this.selectedStrutId = id;
      this.renderQuickBar();
      if (this.stage === 1 || this.stage === 2) {
        this.renderDossier();
      }
    }
    getSelectedStrut() {
      return this.struts.find((s) => s.id === this.selectedStrutId) ?? this.struts[0];
    }
    computeAggregateSafetyFactor() {
      if (this.retrofitProgress > 0.7 || this.screen === "victory") return 2.45;
      return Math.min(...this.struts.map((s) => s.trueSafetyFactor));
    }
    syncHud() {
      const stageLabels = {
        1: "STAGE 1/3 \xB7 FORCE VECTORS",
        2: "STAGE 2/3 \xB7 FREIGHT & AUDIT",
        3: "STAGE 3/3 \xB7 COUNCIL HEARING"
      };
      this.hudStage.textContent = this.screen === "retrofitting" || this.screen === "victory" ? "RETROFIT CERTIFIED \xB7 COMPLETE" : stageLabels[this.stage];
      this.hudAp.textContent = `${this.auditPoints} AP`;
      this.hudAp.className = "metric-value " + (this.auditPoints >= 70 ? "ap-good" : this.auditPoints >= 40 ? "ap-warn" : "ap-crit");
      this.hudBudget.textContent = `$${this.budget.toLocaleString()}`;
      this.hudCutBadge.classList.toggle("hidden", !this.budgetCutTriggered);
      const sf = this.computeAggregateSafetyFactor();
      if (sf >= 1.5) {
        this.hudSf.textContent = `${sf.toFixed(2)} SAFE`;
        this.hudSf.className = "metric-value sf-safe";
      } else if (sf >= 1.1) {
        this.hudSf.textContent = `${sf.toFixed(2)} WARN`;
        this.hudSf.className = "metric-value sf-warn";
      } else {
        this.hudSf.textContent = `${sf.toFixed(2)} CRIT`;
        this.hudSf.className = "metric-value sf-crit";
      }
      const muted = gameAudio.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    showToast(msg, tone = "info") {
      this.bridgeToast.textContent = msg;
      this.bridgeToast.classList.remove("hidden", "toast-error", "toast-success");
      if (tone === "error") this.bridgeToast.classList.add("toast-error");
      if (tone === "success") this.bridgeToast.classList.add("toast-success");
      this.toastTimer = 4.2;
    }
    renderQuickBar() {
      this.strutQuickBar.innerHTML = "";
      for (const s of this.struts) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "strut-pill";
        if (s.id === this.selectedStrutId) btn.classList.add("selected");
        let badge = "";
        if (this.stage === 1) {
          if (s.vectorSolved) {
            btn.classList.add("done");
            badge = "\u2713";
          }
        } else {
          if (s.verified) {
            btn.classList.add(s.isCritical ? "crit" : "done");
            badge = s.isCritical ? "!" : "\u2713";
          }
        }
        btn.innerHTML = `<span>${s.code}</span>${badge ? `<strong>${badge}</strong>` : ""}`;
        btn.addEventListener("click", () => {
          gameAudio.playSfx("click");
          this.selectStrut(s.id);
        });
        this.strutQuickBar.appendChild(btn);
      }
    }
    renderDossier() {
      if (this.stage === 1) {
        this.renderStage1Dossier();
      } else if (this.stage === 2) {
        this.renderStage2Dossier();
      } else {
        this.renderStage3Dossier();
      }
    }
    // =========================================================================
    // STAGE 1: FORCE VECTOR RECONSTRUCTION (TRIGONOMETRY)
    // =========================================================================
    renderStage1Dossier() {
      const s = this.getSelectedStrut();
      const solvedCount = this.struts.filter((st) => st.vectorSolved).length;
      this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 1 OF 3 \xB7 TRIGONOMETRY RECONSTRUCTION (${solvedCount}/4)</div>
        <div class="dossier-title">${s.code}: ${s.name}</div>
        <div class="dossier-sub">${s.jointLabel} \xB7 Resolve F into horizontal &amp; vertical components.</div>
      </div>

      <div class="card-box">
        <div class="stat-row"><span>Applied Axial Load (F)</span><strong>${s.loadKN} kN</strong></div>
        <div class="stat-row"><span>Strut Elevation Angle (\u03B8)</span><strong>${s.angleDeg}\xB0</strong></div>
        <div class="stat-row"><span>Equations</span><strong>Fx = F\xB7cos(\u03B8) \xB7 Fy = F\xB7sin(\u03B8)</strong></div>
      </div>

      <div class="vector-canvas-wrap">
        <canvas id="vector-canvas"></canvas>
      </div>

      <div class="card-box">
        <div class="slider-group">
          <div class="slider-header">
            <span style="color:#38bdf8">Horizontal Fx = F\xB7cos(${s.angleDeg}\xB0)</span>
            <strong id="val-fx">${s.playerFx} kN</strong>
          </div>
          <div class="slider-controls">
            <button type="button" class="nudge-btn" id="fx-dec" ${s.vectorSolved ? "disabled" : ""}>\u2212</button>
            <input type="range" id="slider-fx" min="0" max="${s.loadKN}" step="1" value="${s.playerFx}" ${s.vectorSolved ? "disabled" : ""} />
            <button type="button" class="nudge-btn" id="fx-inc" ${s.vectorSolved ? "disabled" : ""}>+</button>
          </div>
        </div>

        <div class="slider-group">
          <div class="slider-header">
            <span style="color:#f472b6">Vertical Fy = F\xB7sin(${s.angleDeg}\xB0)</span>
            <strong id="val-fy">${s.playerFy} kN</strong>
          </div>
          <div class="slider-controls">
            <button type="button" class="nudge-btn" id="fy-dec" ${s.vectorSolved ? "disabled" : ""}>\u2212</button>
            <input type="range" id="slider-fy" min="0" max="${s.loadKN}" step="1" value="${s.playerFy}" ${s.vectorSolved ? "disabled" : ""} />
            <button type="button" class="nudge-btn" id="fy-inc" ${s.vectorSolved ? "disabled" : ""}>+</button>
          </div>
        </div>
      </div>

      <button type="button" class="btn-secondary" id="btn-trig-ref" style="min-height:36px;padding:6px 10px;font-size:12px;">
        ${this.showTrigRef ? "HIDE TRIG REFERENCE TABLE" : "SHOW TRIG REFERENCE TABLE (cos / sin)"}
      </button>

      ${this.showTrigRef ? `<div class="trig-ref">
              ${TRIG_REFERENCE.map(
        (t) => `<div><strong>${t.deg}\xB0</strong><span>cos ${t.cos}</span><span>sin ${t.sin}</span></div>`
      ).join("")}
            </div>` : ""}

      ${s.vectorSolved ? `<div class="card-box" style="border-color: rgba(52,211,153,0.5);">
              <div class="stat-row"><span>VECTOR LOCKED</span><strong class="text-success">${s.axialType.toUpperCase()}</strong></div>
              <div class="stat-row"><span>Verified Components</span><strong>Fx ${s.targetFx} kN \xB7 Fy ${s.targetFy} kN</strong></div>
            </div>` : `<button type="button" class="btn-primary" id="btn-lock-vector">LOCK VECTOR CALCULATION</button>`}

      ${solvedCount === this.struts.length ? `<button type="button" class="btn-success" id="btn-to-stage2">PROCEED TO STAGE 2: FREIGHT AUDIT \u2192</button>` : ""}
    `;
      this.redrawVectorDiagramIfPresent();
      const updateFx = (val) => {
        s.playerFx = Math.max(0, Math.min(s.loadKN, val));
        const lbl = document.getElementById("val-fx");
        const sl = document.getElementById("slider-fx");
        if (lbl) lbl.textContent = `${s.playerFx} kN`;
        if (sl) sl.value = String(s.playerFx);
        this.redrawVectorDiagramIfPresent();
      };
      const updateFy = (val) => {
        s.playerFy = Math.max(0, Math.min(s.loadKN, val));
        const lbl = document.getElementById("val-fy");
        const sl = document.getElementById("slider-fy");
        if (lbl) lbl.textContent = `${s.playerFy} kN`;
        if (sl) sl.value = String(s.playerFy);
        this.redrawVectorDiagramIfPresent();
      };
      document.getElementById("slider-fx")?.addEventListener("input", (e) => {
        updateFx(Number(e.target.value));
      });
      document.getElementById("slider-fy")?.addEventListener("input", (e) => {
        updateFy(Number(e.target.value));
      });
      document.getElementById("fx-dec")?.addEventListener("click", () => updateFx(s.playerFx - 1));
      document.getElementById("fx-inc")?.addEventListener("click", () => updateFx(s.playerFx + 1));
      document.getElementById("fy-dec")?.addEventListener("click", () => updateFy(s.playerFy - 1));
      document.getElementById("fy-inc")?.addEventListener("click", () => updateFy(s.playerFy + 1));
      document.getElementById("btn-trig-ref")?.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.showTrigRef = !this.showTrigRef;
        this.renderDossier();
      });
      document.getElementById("btn-lock-vector")?.addEventListener("click", () => {
        this.verifyVectorCalculation(s);
      });
      document.getElementById("btn-to-stage2")?.addEventListener("click", () => {
        gameAudio.playSfx("gavel", 0.65);
        this.stage = 2;
        this.selectedStrutId = "S1";
        this.syncHud();
        this.renderQuickBar();
        this.renderDossier();
        this.showToast("Stage 2: Run freight trucks & classify each strut\u2019s Safety Factor (SF \u2265 1.50).", "info");
      });
    }
    redrawVectorDiagramIfPresent() {
      const vc = document.getElementById("vector-canvas");
      if (vc && this.stage === 1) {
        renderVectorDiagram(vc, this.getSelectedStrut());
      }
    }
    verifyVectorCalculation(s) {
      const errX = Math.abs(s.playerFx - s.targetFx);
      const errY = Math.abs(s.playerFy - s.targetFy);
      if (errX <= VECTOR_TOLERANCE_KN && errY <= VECTOR_TOLERANCE_KN) {
        s.vectorSolved = true;
        s.playerFx = s.targetFx;
        s.playerFy = s.targetFy;
        this.auditPoints = Math.min(120, this.auditPoints + 5);
        gameAudio.playSfx("lock", 0.8);
        this.renderer.spawnSparks(s.id, s.axialType === "compression" ? "#fb7185" : "#38bdf8", 18);
        this.showToast(
          `${s.code} Locked! ${s.axialType.toUpperCase()} verified (Fx=${s.targetFx}, Fy=${s.targetFy} kN).`,
          "success"
        );
        const next = this.struts.find((st) => !st.vectorSolved);
        if (next) this.selectedStrutId = next.id;
        this.syncHud();
        this.renderQuickBar();
        this.renderDossier();
      } else {
        this.applyAuditPenalty(15);
        const hintX = errX > VECTOR_TOLERANCE_KN ? s.playerFx > s.targetFx ? "Fx too high" : "Fx too low" : "Fx accurate";
        const hintY = errY > VECTOR_TOLERANCE_KN ? s.playerFy > s.targetFy ? "Fy too high" : "Fy too low" : "Fy accurate";
        this.showToast(`Vector mismatch (-15 AP): ${hintX}, ${hintY}. Check cos/sin(\u03B8).`, "error");
      }
    }
    // =========================================================================
    // STAGE 2: FREIGHT LOAD & SAFETY FACTOR VERIFICATION + BUDGET CUT
    // =========================================================================
    renderStage2Dossier() {
      const s = this.getSelectedStrut();
      const verifiedCount = this.struts.filter((st) => st.verified).length;
      const canAffordScan = this.budget >= ULTRASONIC_SCAN_COST;
      this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 2 OF 3 \xB7 FREIGHT &amp; SAFETY AUDIT (${verifiedCount}/4)</div>
        <div class="dossier-title">${s.code}: ${s.name}</div>
        <div class="dossier-sub">Safe civic code requires Safety Factor SF = Yield / Load \u2265 1.50.</div>
      </div>

      <div class="card-box">
        <div class="dossier-kicker">1. HEAVY FREIGHT LOAD TEST</div>
        <div class="truck-list">
          ${FREIGHT_TRUCKS.map(
        (t) => `
            <button type="button" class="truck-btn" data-truck="${t.id}" ${this.truckProgress >= 0 ? "disabled" : ""}>
              <div>
                <strong>${t.name}</strong>
                <small>${t.description}</small>
              </div>
              <span class="truck-cost">${t.cost === 0 ? "FREE" : "$" + t.cost.toLocaleString()}</span>
            </button>`
      ).join("")}
        </div>
      </div>

      <div class="card-box">
        <div class="dossier-kicker">2. DEFERRED MAINTENANCE LEDGER (${s.code})</div>
        <div class="stat-row"><span>Axial Stress Type</span><strong class="${s.axialType === "compression" ? "text-danger" : ""}">${s.axialType.toUpperCase()}</strong></div>
        <div class="stat-row"><span>Last Full Inspection</span><strong class="${s.yearsDeferred >= 10 ? "text-danger" : "text-success"}">${s.lastInspectionYear} (${s.yearsDeferred} yrs ago)</strong></div>
        <div class="stat-row"><span>Peak 48T Freight Load</span><strong>${s.peakFreightLoadKN} kN</strong></div>
        <div class="stat-row"><span>Nominal Steel Yield</span><strong>${s.nominalYieldKN} kN</strong></div>
        <p style="font-size:12px;color:#cbd5e1;line-height:1.35;margin-top:2px;">
          Field Note: ${s.corrosionNote}
        </p>

        ${s.scanned || s.verified ? `<div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;margin-top:2px;">
                <div class="stat-row"><span>Actual Remaining Yield</span><strong>${s.actualYieldKN} kN</strong></div>
                <div class="stat-row">
                  <span>Measured Safety Factor</span>
                  <strong class="${s.isCritical ? "text-danger" : "text-success"}">${s.trueSafetyFactor.toFixed(2)} (${s.isCritical ? "CRITICAL < 1.5" : "SAFE \u2265 1.5"})</strong>
                </div>
              </div>` : `<button type="button" class="btn-secondary" id="btn-scan-strut" ${canAffordScan ? "" : "disabled"}>
                ULTRASONIC CRACK SCAN ($${ULTRASONIC_SCAN_COST.toLocaleString()})
              </button>
              ${!canAffordScan ? `<span style="font-size:11px;color:#fbbf24;font-family:var(--font-mono);">Insufficient funds \u2014 classify using Maintenance Ledger &amp; Heatmap!</span>` : ""}`}
      </div>

      ${s.verified ? `<div class="card-box" style="border-color:${s.isCritical ? "rgba(244,63,94,0.6)" : "rgba(52,211,153,0.6)"}">
              <div class="stat-row">
                <span>AUDIT CLASSIFICATION</span>
                <strong class="${s.isCritical ? "text-danger" : "text-success"}">${s.isCritical ? "FLAGGED CRITICAL" : "CERTIFIED SAFE"}</strong>
              </div>
            </div>` : `<div class="card-box">
              <div class="dossier-kicker">3. CLASSIFY ${s.code} FOR COUNCIL LEDGER</div>
              <div class="btn-row">
                <button type="button" class="btn-success" id="btn-mark-safe">PASS (SF \u2265 1.5)</button>
                <button type="button" class="btn-danger" id="btn-mark-crit">FLAG CRITICAL</button>
              </div>
            </div>`}

      ${verifiedCount === this.struts.length ? `<button type="button" class="btn-primary" id="btn-to-stage3">CONVENE CITY COUNCIL HEARING \u2192</button>` : ""}
    `;
      this.dossierPanel.querySelectorAll("[data-truck]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const truckId = btn.dataset.truck;
          if (truckId) this.launchFreightTruck(truckId);
        });
      });
      document.getElementById("btn-scan-strut")?.addEventListener("click", () => {
        this.scanStrut(s);
      });
      document.getElementById("btn-mark-safe")?.addEventListener("click", () => {
        this.classifyStrut(s, false);
      });
      document.getElementById("btn-mark-crit")?.addEventListener("click", () => {
        this.classifyStrut(s, true);
      });
      document.getElementById("btn-to-stage3")?.addEventListener("click", () => {
        gameAudio.playSfx("gavel", 0.8);
        this.stage = 3;
        this.hearingIndex = 0;
        this.hearingFeedback = "";
        this.syncHud();
        this.renderQuickBar();
        this.renderDossier();
        this.showToast("Stage 3: Testify before the Civic Safety Panel using your audit data.", "info");
      });
    }
    launchFreightTruck(truckId) {
      const spec = FREIGHT_TRUCKS.find((t) => t.id === truckId);
      if (!spec) return;
      if (this.budget < spec.cost) {
        gameAudio.playSfx("error");
        this.showToast("Insufficient budget for that freight closure test.", "error");
        return;
      }
      this.budget -= spec.cost;
      this.activeTruckId = spec.id;
      this.truckLoadMultiplier = spec.loadMultiplier;
      this.truckProgress = -0.2;
      this.showHeatmap = true;
      this.btnHeatmap.classList.add("active");
      gameAudio.playSfx("truck", 0.8);
      this.syncHud();
      this.renderDossier();
      this.showToast(`${spec.name} crossing span \u2014 observe red compression spikes on S1 & S4!`, "info");
    }
    scanStrut(s) {
      if (s.scanned || this.budget < ULTRASONIC_SCAN_COST) return;
      this.budget -= ULTRASONIC_SCAN_COST;
      s.scanned = true;
      gameAudio.playSfx(s.isCritical ? "alarm" : "lock", 0.75);
      if (s.isCritical) {
        this.renderer.spawnSparks(s.id, "#f43f5e", 16);
        this.showToast(`${s.code} SCAN ALERT: Remaining yield ${s.actualYieldKN} kN \u2192 SF ${s.trueSafetyFactor.toFixed(2)} (CRITICAL)!`, "error");
      } else {
        this.renderer.spawnSparks(s.id, "#38bdf8", 12);
        this.showToast(`${s.code} Scan Clear: SF ${s.trueSafetyFactor.toFixed(2)} meets 1.50 code.`, "success");
      }
      this.syncHud();
      this.renderDossier();
      this.maybeTriggerBudgetCut();
    }
    classifyStrut(s, flaggedCritical) {
      s.verified = true;
      s.playerFlaggedCritical = flaggedCritical;
      if (flaggedCritical === s.isCritical) {
        this.auditPoints = Math.min(120, this.auditPoints + 5);
        gameAudio.playSfx("lock", 0.75);
        this.showToast(
          `${s.code} Audit Confirmed (${s.isCritical ? "CRITICAL" : "SAFE"}, SF ${s.trueSafetyFactor.toFixed(2)}).`,
          "success"
        );
      } else {
        this.applyAuditPenalty(20);
        this.showToast(
          `Misclassified ${s.code} (-20 AP)! True SF is ${s.trueSafetyFactor.toFixed(2)} (${s.isCritical ? "CRITICAL" : "SAFE"}).`,
          "error"
        );
      }
      const next = this.struts.find((st) => !st.verified);
      if (next) this.selectedStrutId = next.id;
      this.syncHud();
      this.renderQuickBar();
      this.renderDossier();
      this.maybeTriggerBudgetCut();
    }
    maybeTriggerBudgetCut() {
      if (this.budgetCutTriggered || this.screen !== "playing") return;
      const progress = this.struts.filter((s) => s.scanned || s.verified).length;
      if (progress >= 2 && this.struts.some((s) => !s.verified)) {
        this.budgetCutTriggered = true;
        const prev = this.budget;
        this.budget = Math.floor(this.budget * 0.5 / 1e3) * 1e3;
        this.budgetCutModalOpen = true;
        this.mustEl("cut-prev").textContent = `$${prev.toLocaleString()}`;
        this.mustEl("cut-next").textContent = `$${this.budget.toLocaleString()}`;
        this.budgetCutModal.classList.remove("hidden");
        gameAudio.playSfx("alarm", 0.85);
        this.syncHud();
      }
    }
    // =========================================================================
    // STAGE 3: CITY COUNCIL BUDGET HEARING & RETROFIT
    // =========================================================================
    renderStage3Dossier() {
      const q = HEARING_QUESTIONS[this.hearingIndex];
      if (!q) return;
      this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">STAGE 3 OF 3 \xB7 COUNCIL TESTIMONY (${this.hearingIndex + 1}/${HEARING_QUESTIONS.length})</div>
        <div class="dossier-title">Civic Safety Panel Hearing</div>
      </div>

      <div class="card-box">
        <div class="speaker-bar">
          <img src="assets/sprites/council_chair_portrait.png" alt="${q.speaker}" class="speaker-portrait" />
          <div>
            <strong style="font-size:14px;">${q.speaker}</strong>
            <div style="font-size:11px;color:var(--amber);font-family:var(--font-mono);">${q.role}</div>
          </div>
        </div>
        <p class="hearing-prompt">\u201C${q.prompt}\u201D</p>
      </div>

      ${this.hearingFeedback ? `<div class="card-box" style="border-color:${this.hearingFeedbackOk ? "var(--green)" : "var(--red)"};">
              <div style="font-size:12.5px;line-height:1.4;color:${this.hearingFeedbackOk ? "#a7f3d0" : "#fecdd3"};">
                ${this.hearingFeedback}
              </div>
            </div>` : ""}

      <div style="display:flex;flex-direction:column;gap:7px;">
        ${q.choices.map(
        (c) => `
            <button type="button" class="choice-btn" data-choice="${c.id}">
              <strong>${c.label}</strong>
              <span>${c.detail}</span>
            </button>`
      ).join("")}
      </div>

      <div class="card-box">
        <div class="dossier-kicker">ATTACHED AUDIT LEDGER (EVIDENCE)</div>
        <table class="ledger-mini">
          <thead>
            <tr><th>STRUT</th><th>LOAD</th><th>TYPE</th><th>SF</th><th>STATUS</th></tr>
          </thead>
          <tbody>
            ${this.struts.map(
        (s) => `
                <tr>
                  <td><strong>${s.code}</strong></td>
                  <td>${s.loadKN}kN</td>
                  <td>${s.axialType === "compression" ? "COMP" : "TENS"}</td>
                  <td class="${s.isCritical ? "text-danger" : "text-success"}">${s.trueSafetyFactor.toFixed(2)}</td>
                  <td class="${s.isCritical ? "text-danger" : "text-success"}">${s.isCritical ? "CRIT" : "SAFE"}</td>
                </tr>`
      ).join("")}
          </tbody>
        </table>
      </div>
    `;
      this.dossierPanel.querySelectorAll("[data-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const choiceId = btn.dataset.choice;
          const choice = q.choices.find((c) => c.id === choiceId);
          if (!choice) return;
          this.submitHearingAnswer(choice.isCorrect, choice.feedback);
        });
      });
    }
    submitHearingAnswer(isCorrect, feedback) {
      this.hearingFeedback = feedback;
      this.hearingFeedbackOk = isCorrect;
      if (isCorrect) {
        this.hearingPassedCount++;
        this.auditPoints = Math.min(120, this.auditPoints + 10);
        gameAudio.playSfx("gavel", 0.85);
        this.syncHud();
        if (this.hearingIndex + 1 < HEARING_QUESTIONS.length) {
          this.hearingIndex++;
          this.showToast("Testimony accepted by Civic Safety Panel (+10 AP).", "success");
          this.renderDossier();
        } else {
          this.beginRetrofitSequence();
        }
      } else {
        this.applyAuditPenalty(20);
        this.showToast("Council challenge failed (-20 AP). Cite your audit ledger!", "error");
        if (this.screen === "playing") {
          this.renderDossier();
        }
      }
    }
    beginRetrofitSequence() {
      this.screen = "retrofitting";
      this.retrofitProgress = 0;
      this.truckProgress = -0.22;
      this.truckLoadMultiplier = 1;
      gameAudio.playSfx("retrofit", 0.9);
      this.renderer.spawnSparks("S1", "#34d399", 26);
      this.renderer.spawnSparks("S4", "#34d399", 26);
      this.showToast("FUNDING APPROVED! Installing Grade-50 Steel Retrofit on S1 & S4...", "success");
      this.syncHud();
      this.dossierPanel.innerHTML = `
      <div class="dossier-header">
        <div class="dossier-kicker">RETROFIT IN PROGRESS</div>
        <div class="dossier-title">Grade-50 Steel Span Upgrade</div>
        <div class="dossier-sub">Replacing fatigued end-portal struts S1 &amp; S4 and certifying freight clearance...</div>
      </div>
      <div class="card-box" style="border-color: var(--green);">
        <div class="stat-row"><span>Bond Authorized</span><strong class="text-success">$3,800,000</strong></div>
        <div class="stat-row"><span>Target Safety Factor</span><strong class="text-success">2.45 (CERTIFIED)</strong></div>
        <div class="stat-row"><span>Inspection Covenant</span><strong>Annual Ring-Fenced</strong></div>
      </div>
    `;
    }
    applyAuditPenalty(points) {
      this.auditPoints = Math.max(0, this.auditPoints - points);
      this.errorShake = 1;
      gameAudio.playSfx("error", 0.85);
      this.renderer.spawnSparks(this.selectedStrutId, "#f43f5e", 14);
      this.syncHud();
      if (this.auditPoints <= 0) {
        this.triggerGameOver();
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      gameAudio.playSfx("alarm", 0.9);
      this.mustEl("end-stamp").textContent = "INQUIRY TERMINATED // STRUCTURAL FAILURE";
      this.mustEl("end-title").textContent = "AUDIT FAILED";
      this.mustEl("end-summary").textContent = "Repeated calculation and testimony errors eroded Council confidence. Without emergency retrofit funding, the Millbrook River Truss suffered critical gusset failure under heavy freight.";
      this.mustEl("end-stats").innerHTML = `
      <div class="end-stat"><span>AUDIT POINTS</span><strong class="text-danger">0 AP</strong></div>
      <div class="end-stat"><span>STAGE REACHED</span><strong>${this.stage} / 3</strong></div>
      <div class="end-stat"><span>SAFETY FACTOR</span><strong class="text-danger">0.84 FAIL</strong></div>
    `;
      this.endModal.classList.remove("hidden");
    }
    triggerVictory() {
      this.screen = "victory";
      for (const s of this.struts) s.retrofitted = true;
      this.syncHud();
      const grade = this.auditPoints >= 100 ? "S" : this.auditPoints >= 80 ? "A" : "B";
      this.mustEl("end-stamp").textContent = "CIVIC SAFETY BOARD // RETROFIT CERTIFIED";
      this.mustEl("end-title").textContent = "BRIDGE RETROFITTED & FUNDED";
      this.mustEl("end-summary").textContent = "Your trigonometric vector reconstruction and disciplined budget audit secured $3.8M for Grade-50 steel retrofits on S1 and S4. The Millbrook River Truss is now certified safe for 50-year heavy freight service.";
      this.mustEl("end-stats").innerHTML = `
      <div class="end-stat"><span>FINAL GRADE</span><strong class="text-success">${grade}</strong></div>
      <div class="end-stat"><span>AUDIT POINTS</span><strong>${this.auditPoints} AP</strong></div>
      <div class="end-stat"><span>SAFETY FACTOR</span><strong class="text-success">2.45 SAFE</strong></div>
    `;
      this.endModal.classList.remove("hidden");
    }
    // =========================================================================
    // SIMULATION STEP & MAIN LOOP
    // =========================================================================
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      if (this.errorShake > 0) {
        this.errorShake = Math.max(0, this.errorShake - clampedDt * 2.8);
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= clampedDt;
        if (this.toastTimer <= 0) {
          this.bridgeToast.classList.add("hidden");
        }
      }
      if (this.truckProgress >= -0.25 && this.truckProgress <= 1.25) {
        this.truckProgress += clampedDt * 0.28;
        if (this.screen === "playing" && this.retrofitProgress < 0.5) {
          if (Math.abs(this.truckProgress - 0.14) < 0.015) {
            this.renderer.spawnSparks("S1", "#f43f5e", 10);
          }
          if (Math.abs(this.truckProgress - 0.86) < 0.015) {
            this.renderer.spawnSparks("S4", "#f43f5e", 10);
          }
        }
        if (this.truckProgress > 1.25) {
          this.truckProgress = -1;
          this.activeTruckId = null;
          if (this.screen === "playing" && this.stage === 2) {
            this.renderDossier();
          }
        }
      }
      if (this.screen === "retrofitting") {
        this.retrofitProgress = Math.min(1, this.retrofitProgress + clampedDt * 0.34);
        if (this.retrofitProgress >= 0.4 && !this.struts[0].retrofitted) {
          this.struts[0].retrofitted = true;
          this.renderer.spawnSparks("S1", "#34d399", 24);
        }
        if (this.retrofitProgress >= 0.65 && !this.struts[3].retrofitted) {
          this.struts[3].retrofitted = true;
          this.renderer.spawnSparks("S4", "#34d399", 24);
        }
        if (this.retrofitProgress >= 1) {
          this.triggerVictory();
        }
      }
      this.renderer.updateSparks(clampedDt);
    }
    renderFrame() {
      this.renderer.render({
        screen: this.screen,
        stage: this.stage,
        struts: this.struts,
        selectedStrutId: this.selectedStrutId,
        showHeatmap: this.showHeatmap,
        showVectors: this.showVectors,
        truckProgress: this.truckProgress,
        truckLoadMultiplier: this.truckLoadMultiplier,
        retrofitProgress: this.retrofitProgress,
        errorShake: this.errorShake,
        time: this.time
      });
    }
    loop(now) {
      const dt = (now - this.lastRafTime) / 1e3;
      this.lastRafTime = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    getSnapshot() {
      const anchor = this.renderer.getSelectedStrutAnchor(this.selectedStrutId, this.struts);
      const mappedScreen = this.screen === "victory" ? "gameover" : this.screen === "retrofitting" ? "playing" : this.screen;
      return {
        screen: mappedScreen,
        stage: this.stage,
        score: this.auditPoints,
        auditPoints: this.auditPoints,
        maxAuditPoints: 120,
        budget: this.budget,
        budgetCutTriggered: this.budgetCutTriggered,
        safetyFactor: this.computeAggregateSafetyFactor(),
        selectedStrutId: this.selectedStrutId,
        showHeatmap: this.showHeatmap,
        showVectors: this.showVectors,
        hearingIndex: this.hearingIndex,
        hearingPassedCount: this.hearingPassedCount,
        activeTruckId: this.activeTruckId,
        truckProgress: this.truckProgress,
        retrofitProgress: this.retrofitProgress,
        lives: Math.max(0, Math.ceil(this.auditPoints / 20)),
        player: {
          x: Math.round(anchor.x),
          y: Math.round(anchor.y),
          selectedStrut: this.selectedStrutId
        }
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
            self.step(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastRafTime = performance.now();
        },
        startInvestigation() {
          self.startInvestigation();
        },
        selectStrut(id) {
          self.selectStrut(id);
        },
        setStageForTest(stage) {
          if (self.screen === "title") self.startInvestigation();
          self.stage = stage;
          if (stage >= 2) {
            for (const s of self.struts) {
              s.vectorSolved = true;
              s.playerFx = s.targetFx;
              s.playerFy = s.targetFy;
            }
          }
          if (stage >= 3) {
            for (const s of self.struts) {
              s.scanned = true;
              s.verified = true;
              s.playerFlaggedCritical = s.isCritical;
            }
          }
          self.syncHud();
          self.renderQuickBar();
          self.renderDossier();
        }
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };
  new TrussAndTestimonyGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvYnJpZGdlUmVuZGVyZXIudHMiLCAiLi4vc3JjL3ZlY3RvckRpYWdyYW0udHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdsb2NrJ1xuICB8ICdlcnJvcidcbiAgfCAnYWxhcm0nXG4gIHwgJ2dhdmVsJ1xuICB8ICd0cnVjaydcbiAgfCAncmV0cm9maXQnO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21faW5xdWlyeS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfbG9jay53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgYWxhcm06ICdhc3NldHMvYXVkaW8vc2Z4X2FsYXJtLndhdicsXG4gIGdhdmVsOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXZlbC53YXYnLFxuICB0cnVjazogJ2Fzc2V0cy9hdWRpby9zZnhfdHJ1Y2sud2F2JyxcbiAgcmV0cm9maXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3JldHJvZml0LndhdicsXG59O1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RydXNzX3Rlc3RpbW9ueV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnRCZ20oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWFuYWdlclxuICAgICAgICAgICAgLmxvYWQoVFJBQ0tTKVxuICAgICAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gZXJyb3JzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChuYW1lOiBTZnhOYW1lLCB2b2x1bWUgPSAwLjc1KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheVNmeChuYW1lLCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVBdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiIsICJpbXBvcnQgdHlwZSB7XG4gIEZyZWlnaHRUcnVja1NwZWMsXG4gIEhlYXJpbmdRdWVzdGlvbixcbiAgU3RydXREYXRhLFxuICBUcnVzc01lbWJlcixcbiAgVHJ1c3NOb2RlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRSVVNTX05PREVTOiBUcnVzc05vZGVbXSA9IFtcbiAgLy8gQm90dG9tIGNob3JkIChyb2FkIGRlY2sgbGV2ZWwsIG55ID0gMClcbiAgeyBpZDogJ0IwJywgbng6IDAuMCwgbnk6IDAsIGlzU3VwcG9ydDogdHJ1ZSB9LFxuICB7IGlkOiAnQjEnLCBueDogMC4yLCBueTogMCB9LFxuICB7IGlkOiAnQjInLCBueDogMC40LCBueTogMCB9LFxuICB7IGlkOiAnQjMnLCBueDogMC42LCBueTogMCB9LFxuICB7IGlkOiAnQjQnLCBueDogMC44LCBueTogMCB9LFxuICB7IGlkOiAnQjUnLCBueDogMS4wLCBueTogMCwgaXNTdXBwb3J0OiB0cnVlIH0sXG4gIC8vIFRvcCBjaG9yZCAobnkgPSAtMSlcbiAgeyBpZDogJ1QxJywgbng6IDAuMiwgbnk6IC0xIH0sXG4gIHsgaWQ6ICdUMicsIG54OiAwLjQsIG55OiAtMSB9LFxuICB7IGlkOiAnVDMnLCBueDogMC42LCBueTogLTEgfSxcbiAgeyBpZDogJ1Q0Jywgbng6IDAuOCwgbnk6IC0xIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFJVU1NfTUVNQkVSUzogVHJ1c3NNZW1iZXJbXSA9IFtcbiAgLy8gQm90dG9tIGNob3JkXG4gIHsgaWQ6ICdCQzAnLCBmcm9tOiAnQjAnLCB0bzogJ0IxJywga2luZDogJ2JvdHRvbS1jaG9yZCcgfSxcbiAgeyBpZDogJ0JDMScsIGZyb206ICdCMScsIHRvOiAnQjInLCBraW5kOiAnYm90dG9tLWNob3JkJyB9LFxuICB7IGlkOiAnQkMyJywgZnJvbTogJ0IyJywgdG86ICdCMycsIGtpbmQ6ICdib3R0b20tY2hvcmQnIH0sXG4gIHsgaWQ6ICdCQzMnLCBmcm9tOiAnQjMnLCB0bzogJ0I0Jywga2luZDogJ2JvdHRvbS1jaG9yZCcgfSxcbiAgeyBpZDogJ0JDNCcsIGZyb206ICdCNCcsIHRvOiAnQjUnLCBraW5kOiAnYm90dG9tLWNob3JkJyB9LFxuICAvLyBUb3AgY2hvcmRcbiAgeyBpZDogJ1RDMScsIGZyb206ICdUMScsIHRvOiAnVDInLCBraW5kOiAndG9wLWNob3JkJyB9LFxuICB7IGlkOiAnVEMyJywgZnJvbTogJ1QyJywgdG86ICdUMycsIGtpbmQ6ICd0b3AtY2hvcmQnIH0sXG4gIHsgaWQ6ICdUQzMnLCBmcm9tOiAnVDMnLCB0bzogJ1Q0Jywga2luZDogJ3RvcC1jaG9yZCcgfSxcbiAgLy8gVmVydGljYWxzXG4gIHsgaWQ6ICdWMScsIGZyb206ICdCMScsIHRvOiAnVDEnLCBraW5kOiAndmVydGljYWwnIH0sXG4gIHsgaWQ6ICdWMicsIGZyb206ICdCMicsIHRvOiAnVDInLCBraW5kOiAndmVydGljYWwnIH0sXG4gIHsgaWQ6ICdWMycsIGZyb206ICdCMycsIHRvOiAnVDMnLCBraW5kOiAndmVydGljYWwnIH0sXG4gIHsgaWQ6ICdWNCcsIGZyb206ICdCNCcsIHRvOiAnVDQnLCBraW5kOiAndmVydGljYWwnIH0sXG4gIC8vIEVuZCBwb3J0YWxzICYgZGlhZ29uYWxzICg0IGludmVzdGlnYXRlZCBjcml0aWNhbCBkaWFnb25hbHMgKyAyIGNlbnRlciBicmFjaW5nKVxuICB7IGlkOiAnRDEnLCBmcm9tOiAnQjAnLCB0bzogJ1QxJywga2luZDogJ2RpYWdvbmFsJywgc3RydXRJZDogJ1MxJyB9LFxuICB7IGlkOiAnRDInLCBmcm9tOiAnVDEnLCB0bzogJ0IyJywga2luZDogJ2RpYWdvbmFsJywgc3RydXRJZDogJ1MyJyB9LFxuICB7IGlkOiAnRDMnLCBmcm9tOiAnQjInLCB0bzogJ1QzJywga2luZDogJ2RpYWdvbmFsJyB9LFxuICB7IGlkOiAnRDQnLCBmcm9tOiAnVDInLCB0bzogJ0IzJywga2luZDogJ2RpYWdvbmFsJyB9LFxuICB7IGlkOiAnRDUnLCBmcm9tOiAnQjMnLCB0bzogJ1Q0Jywga2luZDogJ2RpYWdvbmFsJywgc3RydXRJZDogJ1MzJyB9LFxuICB7IGlkOiAnRDYnLCBmcm9tOiAnVDQnLCB0bzogJ0I1Jywga2luZDogJ2RpYWdvbmFsJywgc3RydXRJZDogJ1M0JyB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdHJ1dHMoKTogU3RydXREYXRhW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnUzEnLFxuICAgICAgY29kZTogJ1MxJyxcbiAgICAgIG5hbWU6ICdXZXN0IFBvcnRhbCBTdHJ1dCcsXG4gICAgICBqb2ludExhYmVsOiAnSm9pbnQgQjBcdTIwMTNUMScsXG4gICAgICBmcm9tTm9kZTogJ0IwJyxcbiAgICAgIHRvTm9kZTogJ1QxJyxcbiAgICAgIGFuZ2xlRGVnOiAzMCxcbiAgICAgIGxvYWRLTjogMTYwLFxuICAgICAgdGFyZ2V0Rng6IE1hdGgucm91bmQoMTYwICogTWF0aC5jb3MoKDMwICogTWF0aC5QSSkgLyAxODApKSwgLy8gMTM5IGtOXG4gICAgICB0YXJnZXRGeTogTWF0aC5yb3VuZCgxNjAgKiBNYXRoLnNpbigoMzAgKiBNYXRoLlBJKSAvIDE4MCkpLCAvLyA4MCBrTlxuICAgICAgYXhpYWxUeXBlOiAnY29tcHJlc3Npb24nLFxuICAgICAgbm9taW5hbFlpZWxkS046IDI2MCxcbiAgICAgIGFjdHVhbFlpZWxkS046IDE1NSxcbiAgICAgIHBlYWtGcmVpZ2h0TG9hZEtOOiAxODUsXG4gICAgICB0cnVlU2FmZXR5RmFjdG9yOiAwLjg0LFxuICAgICAgaXNDcml0aWNhbDogdHJ1ZSxcbiAgICAgIHllYXJzRGVmZXJyZWQ6IDE0LFxuICAgICAgY29ycm9zaW9uTm90ZTogJ1NldmVyZSBkZS1pY2luZyBzYWx0IGNvcnJvc2lvbiBhdCB3ZXN0IGFidXRtZW50IGd1c3NldDsgNDAlIHNlY3Rpb24gbG9zcy4nLFxuICAgICAgbGFzdEluc3BlY3Rpb25ZZWFyOiAyMDEyLFxuICAgICAgdmVjdG9yU29sdmVkOiBmYWxzZSxcbiAgICAgIHBsYXllckZ4OiA4MCxcbiAgICAgIHBsYXllckZ5OiA4MCxcbiAgICAgIHNjYW5uZWQ6IGZhbHNlLFxuICAgICAgdmVyaWZpZWQ6IGZhbHNlLFxuICAgICAgcGxheWVyRmxhZ2dlZENyaXRpY2FsOiBudWxsLFxuICAgICAgcmV0cm9maXR0ZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdTMicsXG4gICAgICBjb2RlOiAnUzInLFxuICAgICAgbmFtZTogJ1dlc3QgSW50ZXJpb3IgRGlhZ29uYWwnLFxuICAgICAgam9pbnRMYWJlbDogJ0pvaW50IFQxXHUyMDEzQjInLFxuICAgICAgZnJvbU5vZGU6ICdUMScsXG4gICAgICB0b05vZGU6ICdCMicsXG4gICAgICBhbmdsZURlZzogNjAsXG4gICAgICBsb2FkS046IDEyMCxcbiAgICAgIHRhcmdldEZ4OiBNYXRoLnJvdW5kKDEyMCAqIE1hdGguY29zKCg2MCAqIE1hdGguUEkpIC8gMTgwKSksIC8vIDYwIGtOXG4gICAgICB0YXJnZXRGeTogTWF0aC5yb3VuZCgxMjAgKiBNYXRoLnNpbigoNjAgKiBNYXRoLlBJKSAvIDE4MCkpLCAvLyAxMDQga05cbiAgICAgIGF4aWFsVHlwZTogJ3RlbnNpb24nLFxuICAgICAgbm9taW5hbFlpZWxkS046IDI2MCxcbiAgICAgIGFjdHVhbFlpZWxkS046IDI0MCxcbiAgICAgIHBlYWtGcmVpZ2h0TG9hZEtOOiAxMzIsXG4gICAgICB0cnVlU2FmZXR5RmFjdG9yOiAxLjgyLFxuICAgICAgaXNDcml0aWNhbDogZmFsc2UsXG4gICAgICB5ZWFyc0RlZmVycmVkOiA0LFxuICAgICAgY29ycm9zaW9uTm90ZTogJ1JlcGFpbnRlZCBpbiAyMDIyIGVtZXJnZW5jeSBwYXRjaDsgcml2ZXRzIGludGFjdCB3aXRoIG1pbmltYWwgc3VyZmFjZSBzY2FsZS4nLFxuICAgICAgbGFzdEluc3BlY3Rpb25ZZWFyOiAyMDIyLFxuICAgICAgdmVjdG9yU29sdmVkOiBmYWxzZSxcbiAgICAgIHBsYXllckZ4OiA2MCxcbiAgICAgIHBsYXllckZ5OiA2MCxcbiAgICAgIHNjYW5uZWQ6IGZhbHNlLFxuICAgICAgdmVyaWZpZWQ6IGZhbHNlLFxuICAgICAgcGxheWVyRmxhZ2dlZENyaXRpY2FsOiBudWxsLFxuICAgICAgcmV0cm9maXR0ZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdTMycsXG4gICAgICBjb2RlOiAnUzMnLFxuICAgICAgbmFtZTogJ0Vhc3QgSW50ZXJpb3IgRGlhZ29uYWwnLFxuICAgICAgam9pbnRMYWJlbDogJ0pvaW50IEIzXHUyMDEzVDQnLFxuICAgICAgZnJvbU5vZGU6ICdCMycsXG4gICAgICB0b05vZGU6ICdUNCcsXG4gICAgICBhbmdsZURlZzogNDUsXG4gICAgICBsb2FkS046IDE4MCxcbiAgICAgIHRhcmdldEZ4OiBNYXRoLnJvdW5kKDE4MCAqIE1hdGguY29zKCg0NSAqIE1hdGguUEkpIC8gMTgwKSksIC8vIDEyNyBrTlxuICAgICAgdGFyZ2V0Rnk6IE1hdGgucm91bmQoMTgwICogTWF0aC5zaW4oKDQ1ICogTWF0aC5QSSkgLyAxODApKSwgLy8gMTI3IGtOXG4gICAgICBheGlhbFR5cGU6ICd0ZW5zaW9uJyxcbiAgICAgIG5vbWluYWxZaWVsZEtOOiAzMTAsXG4gICAgICBhY3R1YWxZaWVsZEtOOiAyOTAsXG4gICAgICBwZWFrRnJlaWdodExvYWRLTjogMTgwLFxuICAgICAgdHJ1ZVNhZmV0eUZhY3RvcjogMS42MSxcbiAgICAgIGlzQ3JpdGljYWw6IGZhbHNlLFxuICAgICAgeWVhcnNEZWZlcnJlZDogNixcbiAgICAgIGNvcnJvc2lvbk5vdGU6ICdNaW5vciBjb2F0aW5nIHBlZWwgYWxvbmcgbG93ZXIgY2hvcmQgd2VsZDsgc3RydWN0dXJhbCB0aGlja25lc3Mgd2l0aGluIHNwZWMuJyxcbiAgICAgIGxhc3RJbnNwZWN0aW9uWWVhcjogMjAyMCxcbiAgICAgIHZlY3RvclNvbHZlZDogZmFsc2UsXG4gICAgICBwbGF5ZXJGeDogOTAsXG4gICAgICBwbGF5ZXJGeTogOTAsXG4gICAgICBzY2FubmVkOiBmYWxzZSxcbiAgICAgIHZlcmlmaWVkOiBmYWxzZSxcbiAgICAgIHBsYXllckZsYWdnZWRDcml0aWNhbDogbnVsbCxcbiAgICAgIHJldHJvZml0dGVkOiBmYWxzZSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnUzQnLFxuICAgICAgY29kZTogJ1M0JyxcbiAgICAgIG5hbWU6ICdFYXN0IFBpZXIgU3RydXQnLFxuICAgICAgam9pbnRMYWJlbDogJ0pvaW50IFQ0XHUyMDEzQjUnLFxuICAgICAgZnJvbU5vZGU6ICdUNCcsXG4gICAgICB0b05vZGU6ICdCNScsXG4gICAgICBhbmdsZURlZzogMzcsXG4gICAgICBsb2FkS046IDIwMCxcbiAgICAgIHRhcmdldEZ4OiBNYXRoLnJvdW5kKDIwMCAqIE1hdGguY29zKCgzNyAqIE1hdGguUEkpIC8gMTgwKSksIC8vIDE2MCBrTlxuICAgICAgdGFyZ2V0Rnk6IE1hdGgucm91bmQoMjAwICogTWF0aC5zaW4oKDM3ICogTWF0aC5QSSkgLyAxODApKSwgLy8gMTIwIGtOXG4gICAgICBheGlhbFR5cGU6ICdjb21wcmVzc2lvbicsXG4gICAgICBub21pbmFsWWllbGRLTjogMzAwLFxuICAgICAgYWN0dWFsWWllbGRLTjogMTkwLFxuICAgICAgcGVha0ZyZWlnaHRMb2FkS046IDIxNSxcbiAgICAgIHRydWVTYWZldHlGYWN0b3I6IDAuODgsXG4gICAgICBpc0NyaXRpY2FsOiB0cnVlLFxuICAgICAgeWVhcnNEZWZlcnJlZDogMTEsXG4gICAgICBjb3Jyb3Npb25Ob3RlOiAnQWN0aXZlIDE0IG1tIGZhdGlndWUgY3JhY2sgcHJvcGFnYXRpbmcgYWNyb3NzIGVhc3QgcGllciBndXNzZXQgcGxhdGUuJyxcbiAgICAgIGxhc3RJbnNwZWN0aW9uWWVhcjogMjAxNSxcbiAgICAgIHZlY3RvclNvbHZlZDogZmFsc2UsXG4gICAgICBwbGF5ZXJGeDogMTAwLFxuICAgICAgcGxheWVyRnk6IDEwMCxcbiAgICAgIHNjYW5uZWQ6IGZhbHNlLFxuICAgICAgdmVyaWZpZWQ6IGZhbHNlLFxuICAgICAgcGxheWVyRmxhZ2dlZENyaXRpY2FsOiBudWxsLFxuICAgICAgcmV0cm9maXR0ZWQ6IGZhbHNlLFxuICAgIH0sXG4gIF07XG59XG5cbmV4cG9ydCBjb25zdCBGUkVJR0hUX1RSVUNLUzogRnJlaWdodFRydWNrU3BlY1tdID0gW1xuICB7XG4gICAgaWQ6ICd0aW1iZXIzMicsXG4gICAgbmFtZTogJzMyLVRvbiBUaW1iZXIgSGF1bGVyJyxcbiAgICB0b25uYWdlOiAzMixcbiAgICBsb2FkTXVsdGlwbGllcjogMC43MixcbiAgICBjb3N0OiAwLFxuICAgIGRlc2NyaXB0aW9uOiAnQmFzZWxpbmUgcmVnaW9uYWwgZnJlaWdodCBsb2FkIChubyB0cmFmZmljIGNsb3N1cmUgZmVlKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVlbDQ4JyxcbiAgICBuYW1lOiAnNDgtVG9uIFN0ZWVsIENvaWwgU2VtaScsXG4gICAgdG9ubmFnZTogNDgsXG4gICAgbG9hZE11bHRpcGxpZXI6IDEuMCxcbiAgICBjb3N0OiA1MDAwLFxuICAgIGRlc2NyaXB0aW9uOiAnRGVzaWduLWxpbWl0IGhlYXZ5IGZyZWlnaHQgdGVzdCBcdTIwMTQgZXhwb3NlcyBvdmVyc3RyZXNzZWQgY29tcHJlc3Npb24gc3RydXRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NyYW5lNjQnLFxuICAgIG5hbWU6ICc2NC1Ub24gQ3JhbmUgQ29udm95JyxcbiAgICB0b25uYWdlOiA2NCxcbiAgICBsb2FkTXVsdGlwbGllcjogMS4yNCxcbiAgICBjb3N0OiA4MDAwLFxuICAgIGRlc2NyaXB0aW9uOiAnRXh0cmVtZSBvdmVybG9hZCBzdHJlc3MgdGVzdCBcdTIwMTQgaGlnaGxpZ2h0cyBwZWFrIGRlZmxlY3Rpb24gYW5kIGNyaXRpY2FsIGd1c3NldHMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBIRUFSSU5HX1FVRVNUSU9OUzogSGVhcmluZ1F1ZXN0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ3ExJyxcbiAgICBzcGVha2VyOiAnQ2hhaXJ3b21hbiBWYW5jZScsXG4gICAgcm9sZTogJ0NpdmljIFNhZmV0eSBCb2FyZCBDaGFpcicsXG4gICAgcHJvbXB0OlxuICAgICAgJ0VuZ2luZWVyLCB5b3VyIHRyaWdvbm9tZXRyeSBkb3NzaWVyIHNob3dzIHVuZXZlbiBsb2FkaW5nIGFjcm9zcyB0aGUgc3Bhbi4gV2hpY2ggc3RydWN0dXJhbCBtZW1iZXJzIGFyZSBmYWlsaW5nIHVuZGVyIGhlYXZ5IGZyZWlnaHQgY29tcHJlc3Npb24sIGFuZCB3aHk/JyxcbiAgICBldmlkZW5jZUhpbnQ6ICdDaGVjayB5b3VyIEF1ZGl0IExlZGdlcjogYm90aCBlbmQtcG9ydGFsIHN0cnV0cyAoUzEgJiBTNCkgY2FycnkgaGVhdnkgY29tcHJlc3Npb24gd2l0aCBTYWZldHkgRmFjdG9ycyBiZWxvdyAxLjAuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncTFfYScsXG4gICAgICAgIGxhYmVsOiAnUzEgJiBTNCBcdTIwMTQgRW5kLVBvcnRhbCBDb21wcmVzc2lvbiBCdWNrbGluZycsXG4gICAgICAgIGRldGFpbDogJ0JvdGggZW5kIGRpYWdvbmFscyBjYXJyeSBoaWdoIGhvcml6b250YWwvdmVydGljYWwgY29tcHJlc3Npb24gd2l0aCBTRiAwLjg0IGFuZCAwLjg4IGR1ZSB0byBjb3Jyb2RlZCBndXNzZXRzLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdBY2N1cmF0ZS4gWW91ciBmb3JjZSB2ZWN0b3JzIGFuZCB1bHRyYXNvbmljIGxvZ3MgY29uZmlybSBTMSBhbmQgUzQgYXJlIGJlbG93IHlpZWxkIGNhcGFjaXR5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ExX2InLFxuICAgICAgICBsYWJlbDogJ1MyICYgUzMgXHUyMDE0IEludGVyaW9yIFRlbnNpb24gU25hcCcsXG4gICAgICAgIGRldGFpbDogJ1RoZSBpbnRlcmlvciB0ZW5zaW9uIGRpYWdvbmFscyBhcmUgb3ZlcnN0cmVzc2VkIGFib3ZlIDI1MCBrTiB1bmRlciBub3JtYWwgdHJhZmZpYy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ1RoZSBsZWRnZXIgY29udHJhZGljdHMgdGhhdCBcdTIwMTQgUzIgKFNGIDEuODIpIGFuZCBTMyAoU0YgMS42MSkgcmVtYWluIHNhZmVseSBhYm92ZSB0aGUgMS41MCB0aHJlc2hvbGQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncTFfYycsXG4gICAgICAgIGxhYmVsOiAnRGVjayBBc3BoYWx0IFdlYXIgT25seScsXG4gICAgICAgIGRldGFpbDogJ1RydXNzIHN0ZWVsIG1lbWJlcnMgYXJlIGludGFjdDsgb25seSByb2Fkd2F5IHJlc3VyZmFjaW5nIGlzIG5lZWRlZC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ1VuYWNjZXB0YWJsZSBcdTIwMTQgaWdub3Jpbmcgc3ViLTEuMCBzYWZldHkgZmFjdG9ycyBvbiBwcmltYXJ5IGNvbXByZXNzaW9uIHN0cnV0cyByaXNrcyBjYXRhc3Ryb3BoaWMgY29sbGFwc2UuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncTInLFxuICAgIHNwZWFrZXI6ICdDaGFpcndvbWFuIFZhbmNlJyxcbiAgICByb2xlOiAnQ2l2aWMgU2FmZXR5IEJvYXJkIENoYWlyJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnVGhlIENvbXB0cm9sbGVyIGFscmVhZHkgc2xhc2hlZCB5b3VyIGluc3BlY3Rpb24gYnVkZ2V0IG1pZC1hdWRpdC4gV2h5IHNob3VsZCBDb3VuY2lsIGF1dGhvcml6ZSAkMy44TSBub3cgaW5zdGVhZCBvZiBkZWZlcnJpbmcgcmVwYWlycyBhbm90aGVyIGZpdmUgeWVhcnM/JyxcbiAgICBldmlkZW5jZUhpbnQ6ICdDb21wYXJlIFNhZmV0eSBGYWN0b3IgPCAxLjAgY29sbGFwc2UgcmlzayBhZ2FpbnN0IDExXHUyMDEzMTQgeWVhcnMgb2YgZGVmZXJyZWQgbWFpbnRlbmFuY2UuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncTJfYScsXG4gICAgICAgIGxhYmVsOiAnQ29zbWV0aWMgUHJlc2VydmF0aW9uIGZvciBSaXZlcmZyb250IFRvdXJpc20nLFxuICAgICAgICBkZXRhaWw6ICdSZXBhaW50aW5nIHRoZSBicmlkZ2Ugd2lsbCBpbXByb3ZlIGNpdmljIGFwcGVhcmFuY2UgYmVmb3JlIG5leHQgc3VtbWVyLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ291bmNpbCB3aWxsIG5vdCByZWxlYXNlIGVtZXJnZW5jeSBpbmZyYXN0cnVjdHVyZSBib25kcyBmb3IgY29zbWV0aWMgd29yay4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdxMl9iJyxcbiAgICAgICAgbGFiZWw6ICdTRiA8IDEuMCBJbW1pbmVudCBDb2xsYXBzZSAmIExpZmVjeWNsZSBMaWFiaWxpdHknLFxuICAgICAgICBkZXRhaWw6ICcxMVx1MjAxMzE0IHlycyBvZiBkZWZlcnJlZCB1cGtlZXAgZHJvcHBlZCBTMSAmIFM0IGJlbG93IFNGIDEuMDsgZmFpbHVyZSBjb3N0cyAkNjVNKyBhbmQgZW5kYW5nZXJzIGxpdmVzLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb21wZWxsaW5nIGZpc2NhbCBhbmQgZW5naW5lZXJpbmcgdGVzdGltb255LiBUaGUgQm9hcmQgcmVjb3JkcyB0aGUgbGlhYmlsaXR5IGRpc3Bhcml0eSBpbiB0aGUgbWludXRlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdxMl9jJyxcbiAgICAgICAgbGFiZWw6ICdCYW4gQWxsIFZlaGljbGVzIFBlcm1hbmVudGx5IFdpdGhvdXQgUmVwYWlyJyxcbiAgICAgICAgZGV0YWlsOiAnQ2xvc2UgdGhlIHJpdmVyIGNyb3NzaW5nIGluZGVmaW5pdGVseSBhbmQgbGVhdmUgdGhlIGNyYWNrZWQgc3BhbiBzdGFuZGluZy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0Nsb3NpbmcgdGhlIHNvbGUgZnJlaWdodCBjb3JyaWRvciB3aXRob3V0IHJldHJvZml0IHBhcmFseXplcyByZWdpb25hbCBzdXBwbHkgbGluZXMgYW5kIGZhaWxzIG91ciBtYW5kYXRlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3EzJyxcbiAgICBzcGVha2VyOiAnQ2hhaXJ3b21hbiBWYW5jZScsXG4gICAgcm9sZTogJ0NpdmljIFNhZmV0eSBCb2FyZCBDaGFpcicsXG4gICAgcHJvbXB0OlxuICAgICAgJ1dlIGhhdmUgYSAkNC4yTSBjaXZpYyBib25kIGNlaWxpbmcuIFNlbGVjdCB0aGUgcmV0cm9maXQgc3BlY2lmaWNhdGlvbiB0byBjZXJ0aWZ5IHRoZSBNaWxsYnJvb2sgUml2ZXIgVHJ1c3MgZm9yIDUwLXllYXIgZnJlaWdodCBzZXJ2aWNlLicsXG4gICAgZXZpZGVuY2VIaW50OiAnVGFyZ2V0IFNGID49IDIuMiBvbiBhbGwgc3RydXRzIHdoaWxlIHN0YXlpbmcgd2l0aGluIHRoZSAkNC4yTSBib25kIGNhcCBhbmQgcHJldmVudGluZyBmdXR1cmUgZGVmZXJyYWwuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncTNfYScsXG4gICAgICAgIGxhYmVsOiAnUGF0Y2ggV2VsZHMgJiBQYWludCAoJDEuMU0gXHUyMDE0IFNGIDEuMTUpJyxcbiAgICAgICAgZGV0YWlsOiAnU3VyZmFjZSB3ZWxkIG92ZXIgdGhlIFM0IGNyYWNrIGFuZCBzcG90LXBhaW50IFMxIHdpdGhvdXQgcmVwbGFjaW5nIGNvcnJvZGVkIHN0ZWVsLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnUmVqZWN0ZWQgYnkgY29kZSBcdTIwMTQgU0YgMS4xNSBmYWlscyB0aGUgMS41MCBjaXZpYyBicmlkZ2Ugc2FmZXR5IHN0YW5kYXJkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3EzX2InLFxuICAgICAgICBsYWJlbDogJ0dyYWRlLTUwIFN0ZWVsIFJldHJvZml0ICsgR3Vzc2V0IFBsYXRlcyArIEFubnVhbCBBdWRpdCAoJDMuOE0gXHUyMDE0IFNGIDIuNDUpJyxcbiAgICAgICAgZGV0YWlsOiAnUmVwbGFjZSBTMSAmIFM0IHdpdGggR3JhZGUtNTAgd2VhdGhlcmluZyBzdGVlbCwgcmVpbmZvcmNlIGd1c3NldHMsIGFuZCBtYW5kYXRlIHJpbmctZmVuY2VkIGFubnVhbCBpbnNwZWN0aW9ucy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnTW90aW9uIGNhcnJpZWQhIEVtZXJnZW5jeSBSZXRyb2ZpdCBCb25kIG9mICQzLjhNIGFwcHJvdmVkIHVuYW5pbW91c2x5LiBDb21tZW5jaW5nIHN0ZWVsIHJldHJvZml0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3EzX2MnLFxuICAgICAgICBsYWJlbDogJ0Z1bGwgU3VzcGVuc2lvbiBCcmlkZ2UgUmVidWlsZCAoJDE4LjVNIFx1MjAxNCBPdmVyIENhcCknLFxuICAgICAgICBkZXRhaWw6ICdEZW1vbGlzaCBwaWVycyBhbmQgY29uc3RydWN0IGEgY2FibGUtc3RheWVkIHNwYW4uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdFeGNlZWRzIHRoZSAkNC4yTSBtdW5pY2lwYWwgYm9uZCBjZWlsaW5nIGJ5IG92ZXIgZm91cmZvbGQgXHUyMDE0IENvdW5jaWwgY2Fubm90IGxlZ2FsbHkgYXV0aG9yaXplIGl0LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFJJR19SRUZFUkVOQ0U6IEFycmF5PHsgZGVnOiBudW1iZXI7IGNvczogc3RyaW5nOyBzaW46IHN0cmluZyB9PiA9IFtcbiAgeyBkZWc6IDMwLCBjb3M6ICcwLjg2NicsIHNpbjogJzAuNTAwJyB9LFxuICB7IGRlZzogMzcsIGNvczogJzAuNzk5Jywgc2luOiAnMC42MDInIH0sXG4gIHsgZGVnOiA0NSwgY29zOiAnMC43MDcnLCBzaW46ICcwLjcwNycgfSxcbiAgeyBkZWc6IDYwLCBjb3M6ICcwLjUwMCcsIHNpbjogJzAuODY2JyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IElOSVRJQUxfQVVESVRfUE9JTlRTID0gMTAwO1xuZXhwb3J0IGNvbnN0IElOSVRJQUxfQlVER0VUID0gOTAwMDA7XG5leHBvcnQgY29uc3QgVUxUUkFTT05JQ19TQ0FOX0NPU1QgPSAyNTAwMDtcbmV4cG9ydCBjb25zdCBWRUNUT1JfVE9MRVJBTkNFX0tOID0gNDtcbiIsICJpbXBvcnQgeyBUUlVTU19NRU1CRVJTLCBUUlVTU19OT0RFUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgdHlwZSB7IElucXVpcnlTdGFnZSwgU2NyZWVuU3RhdGUsIFN0cnV0RGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQnJpZGdlUmVuZGVyQ29udGV4dCB7XG4gIHNjcmVlbjogU2NyZWVuU3RhdGU7XG4gIHN0YWdlOiBJbnF1aXJ5U3RhZ2U7XG4gIHN0cnV0czogU3RydXREYXRhW107XG4gIHNlbGVjdGVkU3RydXRJZDogc3RyaW5nO1xuICBzaG93SGVhdG1hcDogYm9vbGVhbjtcbiAgc2hvd1ZlY3RvcnM6IGJvb2xlYW47XG4gIHRydWNrUHJvZ3Jlc3M6IG51bWJlcjsgLy8gLTAuMjUgLi4gMS4yNSB3aGVuIGFjdGl2ZSwgLTEgd2hlbiBpZGxlXG4gIHRydWNrTG9hZE11bHRpcGxpZXI6IG51bWJlcjtcbiAgcmV0cm9maXRQcm9ncmVzczogbnVtYmVyOyAvLyAwIC4uIDFcbiAgZXJyb3JTaGFrZTogbnVtYmVyOyAvLyAwIC4uIDFcbiAgdGltZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQnJpZGdlUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgdHJ1Y2tJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cnVja0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDUwMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtbXSA9IFtdO1xuXG4gIC8vIENhY2hlZCBzY3JlZW4gY29vcmRpbmF0ZXMgb2Ygbm9kZXMgZm9yIGhpdC10ZXN0aW5nXG4gIHByaXZhdGUgbm9kZVNjcmVlblBvcyA9IG5ldyBNYXA8c3RyaW5nLCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+KCk7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltZy5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL3JpdmVyX2JsdWVwcmludF9iZy5wbmcnO1xuXG4gICAgdGhpcy50cnVja0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMudHJ1Y2tJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy50cnVja0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLnRydWNrSW1nLnNyYyA9ICdhc3NldHMvc3ByaXRlcy9mcmVpZ2h0X3RydWNrLnBuZyc7XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjIwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgc3Bhd25TcGFya3Moc3RydXRJZDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBjb3VudCA9IDE2KTogdm9pZCB7XG4gICAgY29uc3Qgc3RydXQgPSBUUlVTU19NRU1CRVJTLmZpbmQoKG0pID0+IG0uc3RydXRJZCA9PT0gc3RydXRJZCk7XG4gICAgaWYgKCFzdHJ1dCkgcmV0dXJuO1xuICAgIGNvbnN0IHAxID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChzdHJ1dC5mcm9tKTtcbiAgICBjb25zdCBwMiA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoc3RydXQudG8pO1xuICAgIGlmICghcDEgfHwgIXAyKSByZXR1cm47XG4gICAgY29uc3QgbXggPSAocDEueCArIHAyLngpICogMC41O1xuICAgIGNvbnN0IG15ID0gKHAxLnkgKyBwMi55KSAqIDAuNTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDQwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBteCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwLFxuICAgICAgICB5OiBteSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIwLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSAzMCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVNwYXJrcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocy5saWZlID49IHMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ5ICs9IDI0MCAqIGR0O1xuICAgIH1cbiAgfVxuXG4gIC8qKiBIaXQtdGVzdCBjbGljay90YXAgaW4gY2FudmFzIENTUyBjb29yZGluYXRlcyB0byBzZWxlY3Qgb25lIG9mIFMxLi5TNCAqL1xuICBoaXRUZXN0U3RydXQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIsIHN0cnV0czogU3RydXREYXRhW10pOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcblxuICAgIGxldCBiZXN0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDM0O1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHN0cnV0cykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHMuZnJvbU5vZGUpO1xuICAgICAgY29uc3QgcDIgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHMudG9Ob2RlKTtcbiAgICAgIGlmICghcDEgfHwgIXAyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRpc3QgPSBwb2ludFRvU2VnbWVudERpc3QoeCwgeSwgcDEueCwgcDEueSwgcDIueCwgcDIueSk7XG4gICAgICBpZiAoZGlzdCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZGlzdDtcbiAgICAgICAgYmVzdElkID0gcy5pZDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3RJZDtcbiAgfVxuXG4gIGdldFNlbGVjdGVkU3RydXRBbmNob3Ioc2VsZWN0ZWRTdHJ1dElkOiBzdHJpbmcsIHN0cnV0czogU3RydXREYXRhW10pOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHMgPSBzdHJ1dHMuZmluZCgoc3QpID0+IHN0LmlkID09PSBzZWxlY3RlZFN0cnV0SWQpO1xuICAgIGlmICghcykgcmV0dXJuIHsgeDogdGhpcy53aWR0aCAqIDAuNSwgeTogdGhpcy5oZWlnaHQgKiAwLjUgfTtcbiAgICBjb25zdCBwMSA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQocy5mcm9tTm9kZSk7XG4gICAgY29uc3QgcDIgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHMudG9Ob2RlKTtcbiAgICBpZiAoIXAxIHx8ICFwMikgcmV0dXJuIHsgeDogdGhpcy53aWR0aCAqIDAuNSwgeTogdGhpcy5oZWlnaHQgKiAwLjUgfTtcbiAgICByZXR1cm4geyB4OiAocDEueCArIHAyLngpICogMC41LCB5OiAocDEueSArIHAyLnkpICogMC41IH07XG4gIH1cblxuICByZW5kZXIocmM6IEJyaWRnZVJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgd2lkdGg6IHcsIGhlaWdodDogaCB9ID0gdGhpcztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gU3VidGxlIGNhbWVyYSBzaGFrZSBvbiBzdHJ1Y3R1cmFsIGVycm9yXG4gICAgaWYgKHJjLmVycm9yU2hha2UgPiAwLjAxKSB7XG4gICAgICBjb25zdCBtYWcgPSByYy5lcnJvclNoYWtlICogNztcbiAgICAgIGN0eC50cmFuc2xhdGUoXG4gICAgICAgIE1hdGguc2luKHJjLnRpbWUgKiA1NSkgKiBtYWcsXG4gICAgICAgIE1hdGguY29zKHJjLnRpbWUgKiA0NykgKiBtYWcgKiAwLjZcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBpbWFnZSAoY292ZXIgZml0KVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA5MTExZic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIGlmICh0aGlzLmJnTG9hZGVkKSB7XG4gICAgICBjb25zdCBpbWdBc3BlY3QgPSB0aGlzLmJnSW1nLndpZHRoIC8gdGhpcy5iZ0ltZy5oZWlnaHQ7XG4gICAgICBjb25zdCBjYW52YXNBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkdyA9IHc7XG4gICAgICBsZXQgZGggPSBoO1xuICAgICAgbGV0IGR4ID0gMDtcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAoY2FudmFzQXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRoID0gdyAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHkgPSAoaCAtIGRoKSAqIDAuNTU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkdyA9IGggKiBpbWdBc3BlY3Q7XG4gICAgICAgIGR4ID0gKHcgLSBkdykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjg4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIC8vIDIuIENyaXNwIHRlY2huaWNhbCBibHVlcHJpbnQgZ3JpZCBvdmVybGF5XG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50R3JpZChjdHgsIHcsIGgpO1xuXG4gICAgLy8gMy4gU3VidGxlIGFuaW1hdGVkIHJpdmVyIHNoaW1tZXIgbmVhciBib3R0b21cbiAgICB0aGlzLmRyYXdSaXZlclNoaW1tZXIoY3R4LCB3LCBoLCByYy50aW1lKTtcblxuICAgIC8vIENvbXB1dGUgYnJpZGdlIGdlb21ldHJ5IGFuY2hvcmVkIHRvIHJpdmVyIGFidXRtZW50c1xuICAgIGNvbnN0IHNwYW5MZWZ0ID0gdyAqIDAuMTI7XG4gICAgY29uc3Qgc3BhblJpZ2h0ID0gdyAqIDAuODg7XG4gICAgY29uc3Qgc3BhblcgPSBzcGFuUmlnaHQgLSBzcGFuTGVmdDtcbiAgICBjb25zdCBkZWNrWSA9IGggKiAwLjU5O1xuICAgIGNvbnN0IHRydXNzSCA9IE1hdGgubWluKGggKiAwLjI5LCBzcGFuVyAqIDAuMjIpO1xuXG4gICAgLy8gQ29tcHV0ZSBsaXZlIGZyZWlnaHQgZGVmbGVjdGlvbiBjdXJ2ZSB3aGVuIGEgdHJ1Y2sgaXMgY3Jvc3NpbmdcbiAgICBjb25zdCB0cnVja09uQnJpZGdlID0gcmMudHJ1Y2tQcm9ncmVzcyA+PSAtMC4wNSAmJiByYy50cnVja1Byb2dyZXNzIDw9IDEuMDU7XG4gICAgY29uc3QgdHJ1Y2tOeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHJjLnRydWNrUHJvZ3Jlc3MpKTtcbiAgICBjb25zdCBtYXhEZWZsZWN0ID1cbiAgICAgIHRydWNrT25CcmlkZ2UgJiYgcmMucmV0cm9maXRQcm9ncmVzcyA8IDAuOFxuICAgICAgICA/IDExICogcmMudHJ1Y2tMb2FkTXVsdGlwbGllciAqICgxIC0gcmMucmV0cm9maXRQcm9ncmVzcyAqIDAuNylcbiAgICAgICAgOiB0cnVja09uQnJpZGdlXG4gICAgICAgICAgPyAyLjVcbiAgICAgICAgICA6IDA7XG5cbiAgICB0aGlzLm5vZGVTY3JlZW5Qb3MuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgVFJVU1NfTk9ERVMpIHtcbiAgICAgIGNvbnN0IHggPSBzcGFuTGVmdCArIG5vZGUubnggKiBzcGFuVztcbiAgICAgIC8vIEVsYXN0aWMgcGFyYWJvbGljIGRlZmxlY3Rpb24gZ3JlYXRlc3QgdW5kZXIgdHJ1Y2tcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAoIW5vZGUuaXNTdXBwb3J0ICYmIG1heERlZmxlY3QgPiAwKSB7XG4gICAgICAgIGNvbnN0IHByb3hpbWl0eSA9IE1hdGguZXhwKC1NYXRoLnBvdygobm9kZS5ueCAtIHRydWNrTngpIC8gMC4yOCwgMikpO1xuICAgICAgICBjb25zdCBzcGFuRmFjdG9yID0gTWF0aC5zaW4obm9kZS5ueCAqIE1hdGguUEkpO1xuICAgICAgICBkeSA9IG1heERlZmxlY3QgKiBwcm94aW1pdHkgKiBzcGFuRmFjdG9yO1xuICAgICAgfVxuICAgICAgY29uc3QgeSA9IGRlY2tZICsgbm9kZS5ueSAqIHRydXNzSCArIGR5O1xuICAgICAgdGhpcy5ub2RlU2NyZWVuUG9zLnNldChub2RlLmlkLCB7IHgsIHkgfSk7XG4gICAgfVxuXG4gICAgLy8gNC4gQ29uY3JldGUgcGllcnMgJiBicmlkZ2UgZGVjayByb2Fkd2F5XG4gICAgdGhpcy5kcmF3UGllcnNBbmREZWNrKGN0eCwgc3BhbkxlZnQsIHNwYW5SaWdodCwgZGVja1ksIGgsIHJjLnJldHJvZml0UHJvZ3Jlc3MpO1xuXG4gICAgLy8gNS4gVHJ1c3MgbWVtYmVycyAod2l0aCBoZWF0bWFwIGdsb3cgJiByZXRyb2ZpdCBzdGVlbCBzaGVlbilcbiAgICBjb25zdCBzdHJ1dE1hcCA9IG5ldyBNYXAocmMuc3RydXRzLm1hcCgocykgPT4gW3MuaWQsIHNdKSk7XG4gICAgZm9yIChjb25zdCBtZW1iZXIgb2YgVFJVU1NfTUVNQkVSUykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KG1lbWJlci5mcm9tKTtcbiAgICAgIGNvbnN0IHAyID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChtZW1iZXIudG8pO1xuICAgICAgaWYgKCFwMSB8fCAhcDIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzdHJ1dCA9IG1lbWJlci5zdHJ1dElkID8gc3RydXRNYXAuZ2V0KG1lbWJlci5zdHJ1dElkKSA6IHVuZGVmaW5lZDtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdHJ1dD8uaWQgPT09IHJjLnNlbGVjdGVkU3RydXRJZCAmJiByYy5zY3JlZW4gPT09ICdwbGF5aW5nJztcblxuICAgICAgdGhpcy5kcmF3VHJ1c3NNZW1iZXIoY3R4LCBwMSwgcDIsIG1lbWJlci5raW5kLCBzdHJ1dCwgaXNTZWxlY3RlZCwgcmMsIHRydWNrT25CcmlkZ2UsIHRydWNrTngpO1xuICAgIH1cblxuICAgIC8vIDYuIEd1c3NldCBwbGF0ZXMgJiBwaW5uZWQgam9pbnRzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIFRSVVNTX05PREVTKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChub2RlLmlkKTtcbiAgICAgIGlmICghcCkgY29udGludWU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG5vZGUuaXNTdXBwb3J0ID8gJyM5NGEzYjgnIDogJyMxZTI5M2InO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcmMucmV0cm9maXRQcm9ncmVzcyA+IDAuNiA/ICcjMzRkMzk5JyA6ICcjNjQ3NDhiJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgbm9kZS5pc1N1cHBvcnQgPyA3IDogNS41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTbWFsbCBqb2ludCBJRCBsYWJlbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwMywgMjEzLCAyMjUsIDAuNzIpJztcbiAgICAgIGN0eC5mb250ID0gJzYwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KG5vZGUuaWQsIHAueCwgbm9kZS5ueSA8IDAgPyBwLnkgLSAxMSA6IHAueSArIDE4KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gRnJlaWdodCBUcnVjayBTcHJpdGUgY3Jvc3NpbmcgZGVja1xuICAgIGlmIChyYy50cnVja1Byb2dyZXNzID49IC0wLjIyICYmIHJjLnRydWNrUHJvZ3Jlc3MgPD0gMS4yMikge1xuICAgICAgdGhpcy5kcmF3RnJlaWdodFRydWNrKGN0eCwgc3BhbkxlZnQsIHNwYW5XLCBkZWNrWSwgcmMudHJ1Y2tQcm9ncmVzcywgbWF4RGVmbGVjdCwgcmMudGltZSk7XG4gICAgfVxuXG4gICAgLy8gOC4gRm9yY2UgVmVjdG9yICYgU3RydXQgQmFkZ2VzIG92ZXJsYXlcbiAgICBpZiAocmMuc2hvd1ZlY3RvcnMgJiYgcmMuc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICBmb3IgKGNvbnN0IHMgb2YgcmMuc3RydXRzKSB7XG4gICAgICAgIHRoaXMuZHJhd1N0cnV0T3ZlcmxheShjdHgsIHMsIHMuaWQgPT09IHJjLnNlbGVjdGVkU3RydXRJZCwgcmMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDkuIFNwYXJrcyAocmV0cm9maXQgd2VsZGluZyBvciBjcmFjayB3YXJuaW5nKVxuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNwLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHNwLngsIHNwLnksIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCbHVlcHJpbnRHcmlkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA2NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA0MDtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JpdmVyU2hpbW1lcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3Qgd2F0ZXJUb3AgPSBoICogMC43ODtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTsgaSsrKSB7XG4gICAgICBjb25zdCB5ID0gd2F0ZXJUb3AgKyBpICogKChoIC0gd2F0ZXJUb3ApIC8gOSk7XG4gICAgICBjb25zdCBvZmZzZXQgPSBNYXRoLnNpbih0aW1lICogMC45ICsgaSAqIDEuNCkgKiAyODtcbiAgICAgIGNvbnN0IHNlZ1cgPSA3MCArIChpICUgMykgKiA0NTtcbiAgICAgIGNvbnN0IHggPSAoKGkgKiAxNzMgKyB0aW1lICogMTQpICUgKHcgKyBzZWdXKSkgLSBzZWdXICsgb2Zmc2V0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGN0eC5saW5lVG8oeCArIHNlZ1csIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGllcnNBbmREZWNrKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGxlZnQ6IG51bWJlcixcbiAgICByaWdodDogbnVtYmVyLFxuICAgIGRlY2tZOiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHJldHJvZml0UHJvZ3Jlc3M6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEFwcHJvYWNoIHJvYWQgZXh0ZW5zaW9uc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIGRlY2tZLCBsZWZ0ICsgNCwgMTEpO1xuICAgIGN0eC5maWxsUmVjdChyaWdodCAtIDQsIGRlY2tZLCBjdHguY2FudmFzLndpZHRoLCAxMSk7XG5cbiAgICAvLyBNYWluIHN0ZWVsIGRlY2sgZ2lyZGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9IHJldHJvZml0UHJvZ3Jlc3MgPiAwLjUgPyAnIzFlM2E1ZicgOiAnIzI2MzM0OSc7XG4gICAgY3R4LmZpbGxSZWN0KGxlZnQsIGRlY2tZLCByaWdodCAtIGxlZnQsIDEwKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSByZXRyb2ZpdFByb2dyZXNzID4gMC41ID8gJyMzNGQzOTknIDogJyM2NDc0OGInO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVJlY3QobGVmdCwgZGVja1ksIHJpZ2h0IC0gbGVmdCwgMTApO1xuXG4gICAgLy8gQ29uY3JldGUgYmVhcmluZyBwaWVycyB1bmRlciBCMCBhbmQgQjVcbiAgICBjb25zdCBkcmF3UGllciA9IChweDogbnVtYmVyKSA9PiB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxNDFlMzAnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzMzQxNTUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocHggLSAxNiwgZGVja1kgKyAxMCk7XG4gICAgICBjdHgubGluZVRvKHB4ICsgMTYsIGRlY2tZICsgMTApO1xuICAgICAgY3R4LmxpbmVUbyhweCArIDI0LCBoKTtcbiAgICAgIGN0eC5saW5lVG8ocHggLSAyNCwgaCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH07XG4gICAgZHJhd1BpZXIobGVmdCk7XG4gICAgZHJhd1BpZXIocmlnaHQpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcnVzc01lbWJlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBwMTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICAgIHAyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gICAga2luZDogc3RyaW5nLFxuICAgIHN0cnV0OiBTdHJ1dERhdGEgfCB1bmRlZmluZWQsXG4gICAgaXNTZWxlY3RlZDogYm9vbGVhbixcbiAgICByYzogQnJpZGdlUmVuZGVyQ29udGV4dCxcbiAgICB0cnVja09uQnJpZGdlOiBib29sZWFuLFxuICAgIHRydWNrTng6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgbGV0IHN0cm9rZUNvbG9yID0gJyM0NzU1NjknO1xuICAgIGxldCBnbG93Q29sb3IgPSAnJztcbiAgICBsZXQgbGluZVcgPSBraW5kID09PSAnYm90dG9tLWNob3JkJyB8fCBraW5kID09PSAndG9wLWNob3JkJyA/IDYgOiA0O1xuXG4gICAgaWYgKHN0cnV0KSB7XG4gICAgICBsaW5lVyA9IGlzU2VsZWN0ZWQgPyA5IDogNztcblxuICAgICAgLy8gRGV0ZXJtaW5lIGhlYXRtYXAgLyB0ZW5zaW9uLWNvbXByZXNzaW9uIGNvbG9yXG4gICAgICBpZiAoc3RydXQucmV0cm9maXR0ZWQgfHwgcmMucmV0cm9maXRQcm9ncmVzcyA+IDAuNjUpIHtcbiAgICAgICAgc3Ryb2tlQ29sb3IgPSAnIzM0ZDM5OSc7XG4gICAgICAgIGdsb3dDb2xvciA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC41NSknO1xuICAgICAgfSBlbHNlIGlmIChyYy5zaG93SGVhdG1hcCkge1xuICAgICAgICAvLyBDb21wdXRlIGxpdmUgc3RyZXNzIHJhdGlvXG4gICAgICAgIGNvbnN0IHN0cnV0TWlkTnggPVxuICAgICAgICAgICgoVFJVU1NfTk9ERVMuZmluZCgobikgPT4gbi5pZCA9PT0gc3RydXQuZnJvbU5vZGUpPy5ueCA/PyAwLjUpICtcbiAgICAgICAgICAgIChUUlVTU19OT0RFUy5maW5kKChuKSA9PiBuLmlkID09PSBzdHJ1dC50b05vZGUpPy5ueCA/PyAwLjUpKSAqXG4gICAgICAgICAgMC41O1xuICAgICAgICBjb25zdCB0cnVja0Jvb3N0ID0gdHJ1Y2tPbkJyaWRnZVxuICAgICAgICAgID8gTWF0aC5leHAoLU1hdGgucG93KChzdHJ1dE1pZE54IC0gdHJ1Y2tOeCkgLyAwLjI1LCAyKSkgKiAwLjM1ICogcmMudHJ1Y2tMb2FkTXVsdGlwbGllclxuICAgICAgICAgIDogMDtcblxuICAgICAgICBpZiAoc3RydXQuaXNDcml0aWNhbCkge1xuICAgICAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbihyYy50aW1lICogKHRydWNrT25CcmlkZ2UgPyA5IDogNCkpO1xuICAgICAgICAgIHN0cm9rZUNvbG9yID0gdHJ1Y2tCb29zdCA+IDAuMTUgPyAnI2ZmMmE1NScgOiAnI2Y0M2Y1ZSc7XG4gICAgICAgICAgZ2xvd0NvbG9yID0gYHJnYmEoMjQ0LCA2MywgOTQsICR7MC40NSArIHB1bHNlICogMC40NX0pYDtcbiAgICAgICAgfSBlbHNlIGlmIChzdHJ1dC5heGlhbFR5cGUgPT09ICd0ZW5zaW9uJykge1xuICAgICAgICAgIHN0cm9rZUNvbG9yID0gJyMzOGJkZjgnO1xuICAgICAgICAgIGdsb3dDb2xvciA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC40NSknO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0cm9rZUNvbG9yID0gJyNmYmJmMjQnO1xuICAgICAgICAgIGdsb3dDb2xvciA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC40KSc7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN0cm9rZUNvbG9yID0gc3RydXQudmVjdG9yU29sdmVkXG4gICAgICAgICAgPyBzdHJ1dC5heGlhbFR5cGUgPT09ICdjb21wcmVzc2lvbidcbiAgICAgICAgICAgID8gJyNmYjcxODUnXG4gICAgICAgICAgICA6ICcjMzhiZGY4J1xuICAgICAgICAgIDogJyM5NGEzYjgnO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgICB9IGVsc2UgaWYgKGdsb3dDb2xvcikge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBnbG93Q29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChyYy5yZXRyb2ZpdFByb2dyZXNzID4gMC42NSkge1xuICAgICAgc3Ryb2tlQ29sb3IgPSAnIzM4YmRmOCc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMyknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA2O1xuICAgIH1cblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lVztcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgY3R4LmxpbmVUbyhwMi54LCBwMi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBzdGVlbCBmbGFuZ2UgaGlnaGxpZ2h0XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAxLngsIHAxLnkpO1xuICAgIGN0eC5saW5lVG8ocDIueCwgcDIueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU2VsZWN0aW9uIGhhbG8gcmluZyBhcm91bmQgbWlkcG9pbnRcbiAgICBpZiAoc3RydXQgJiYgaXNTZWxlY3RlZCkge1xuICAgICAgY29uc3QgbXggPSAocDEueCArIHAyLngpICogMC41O1xuICAgICAgY29uc3QgbXkgPSAocDEueSArIHAyLnkpICogMC41O1xuICAgICAgY29uc3QgciA9IDE4ICsgTWF0aC5zaW4ocmMudGltZSAqIDUpICogMi41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobXgsIG15LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIH1cblxuICAgIC8vIENyYWNrIGhhemFyZCBpY29uIG9uIGNyaXRpY2FsIHVuLXJldHJvZml0dGVkIHN0cnV0cyBkdXJpbmcgU3RhZ2UgMisgb3Igd2hlbiBzY2FubmVkXG4gICAgaWYgKFxuICAgICAgc3RydXQgJiZcbiAgICAgIHN0cnV0LmlzQ3JpdGljYWwgJiZcbiAgICAgICFzdHJ1dC5yZXRyb2ZpdHRlZCAmJlxuICAgICAgcmMucmV0cm9maXRQcm9ncmVzcyA8IDAuNSAmJlxuICAgICAgKHJjLnNob3dIZWF0bWFwIHx8IHN0cnV0LnNjYW5uZWQgfHwgc3RydXQudmVyaWZpZWQpXG4gICAgKSB7XG4gICAgICBjb25zdCBteCA9IChwMS54ICsgcDIueCkgKiAwLjU7XG4gICAgICBjb25zdCBteSA9IChwMS55ICsgcDIueSkgKiAwLjU7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZlZjA4YSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obXggLSA2LCBteSAtIDcpO1xuICAgICAgY3R4LmxpbmVUbyhteCArIDIsIG15IC0gMSk7XG4gICAgICBjdHgubGluZVRvKG14IC0gMywgbXkgKyAyKTtcbiAgICAgIGN0eC5saW5lVG8obXggKyA1LCBteSArIDgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJ1dE92ZXJsYXkoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RydXQ6IFN0cnV0RGF0YSxcbiAgICBpc1NlbGVjdGVkOiBib29sZWFuLFxuICAgIHJjOiBCcmlkZ2VSZW5kZXJDb250ZXh0XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHAxID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChzdHJ1dC5mcm9tTm9kZSk7XG4gICAgY29uc3QgcDIgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHN0cnV0LnRvTm9kZSk7XG4gICAgaWYgKCFwMSB8fCAhcDIpIHJldHVybjtcblxuICAgIGNvbnN0IG14ID0gKHAxLnggKyBwMi54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChwMS55ICsgcDIueSkgKiAwLjU7XG4gICAgY29uc3QgbGFiZWxPZmZzZXRZID0gc3RydXQuaWQgPT09ICdTMScgfHwgc3RydXQuaWQgPT09ICdTNCcgPyAtMjQgOiAyNDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQmFkZ2UgcGlsbFxuICAgIGNvbnN0IGJhZGdlVGV4dCA9IHN0cnV0LnJldHJvZml0dGVkXG4gICAgICA/IGAke3N0cnV0LmNvZGV9IFx1MjcxMyBTRiAyLjQ1YFxuICAgICAgOiByYy5zdGFnZSA9PT0gMVxuICAgICAgICA/IGAke3N0cnV0LmNvZGV9IFx1MDBCNyAke3N0cnV0LmxvYWRLTn1rTiBcdTAwQjcgJHtzdHJ1dC5hbmdsZURlZ31cdTAwQjBgXG4gICAgICAgIDogc3RydXQuc2Nhbm5lZCB8fCBzdHJ1dC52ZXJpZmllZFxuICAgICAgICAgID8gYCR7c3RydXQuY29kZX0gXHUwMEI3IFNGICR7c3RydXQudHJ1ZVNhZmV0eUZhY3Rvci50b0ZpeGVkKDIpfWBcbiAgICAgICAgICA6IGAke3N0cnV0LmNvZGV9IFx1MDBCNyAke3N0cnV0LmF4aWFsVHlwZSA9PT0gJ2NvbXByZXNzaW9uJyA/ICdDT01QJyA6ICdURU5TJ31gO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY29uc3QgdGV4dFcgPSBjdHgubWVhc3VyZVRleHQoYmFkZ2VUZXh0KS53aWR0aDtcbiAgICBjb25zdCBidyA9IHRleHRXICsgMTQ7XG4gICAgY29uc3QgYmggPSAyMjtcbiAgICBjb25zdCBieCA9IG14IC0gYncgKiAwLjU7XG4gICAgY29uc3QgYnkgPSBteSArIGxhYmVsT2Zmc2V0WSAtIGJoICogMC41O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzU2VsZWN0ZWQgPyAncmdiYSgxNSwgMjMsIDQyLCAwLjk2KScgOiAncmdiYSg5LCAxNywgMzEsIDAuODgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJ1dC5yZXRyb2ZpdHRlZFxuICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgIDogaXNTZWxlY3RlZFxuICAgICAgICA/ICcjZmJiZjI0J1xuICAgICAgICA6IHN0cnV0LnZlY3RvclNvbHZlZCAmJiByYy5zdGFnZSA9PT0gMVxuICAgICAgICAgID8gJyMzOGJkZjgnXG4gICAgICAgICAgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgPyAyIDogMS4yO1xuXG4gICAgcm91bmRSZWN0KGN0eCwgYngsIGJ5LCBidywgYmgsIDUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0cnV0LnJldHJvZml0dGVkXG4gICAgICA/ICcjNmVlN2I3J1xuICAgICAgOiBpc1NlbGVjdGVkXG4gICAgICAgID8gJyNmZGU2OGEnXG4gICAgICAgIDogJyNlMmU4ZjAnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGJhZGdlVGV4dCwgbXgsIGJ5ICsgYmggKiAwLjUgKyAwLjUpO1xuXG4gICAgLy8gSWYgU3RhZ2UgMSBhbmQgdmVjdG9yIHNvbHZlZCwgZHJhdyBzbWFsbCBnbG93aW5nIEZ4L0Z5IGNoZWNrIGFycm93c1xuICAgIGlmIChzdHJ1dC52ZWN0b3JTb2x2ZWQgJiYgIXN0cnV0LnJldHJvZml0dGVkKSB7XG4gICAgICBjb25zdCBhcnJvd0xlbiA9IDIyO1xuICAgICAgY29uc3QgY29sb3IgPSBzdHJ1dC5heGlhbFR5cGUgPT09ICdjb21wcmVzc2lvbicgPyAnI2ZiNzE4NScgOiAnIzM4YmRmOCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhteCwgbXkpO1xuICAgICAgY3R4LmxpbmVUbyhteCArIGFycm93TGVuLCBteSk7XG4gICAgICBjdHgubW92ZVRvKG14LCBteSk7XG4gICAgICBjdHgubGluZVRvKG14LCBteSAtIGFycm93TGVuICogMC44NSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZyZWlnaHRUcnVjayhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzcGFuTGVmdDogbnVtYmVyLFxuICAgIHNwYW5XOiBudW1iZXIsXG4gICAgZGVja1k6IG51bWJlcixcbiAgICBwcm9ncmVzczogbnVtYmVyLFxuICAgIG1heERlZmxlY3Q6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdHJ1Y2tYID0gc3BhbkxlZnQgKyBwcm9ncmVzcyAqIHNwYW5XO1xuICAgIGNvbnN0IHRydWNrVyA9IE1hdGgubWluKDEzOCwgTWF0aC5tYXgoODgsIHNwYW5XICogMC4xOSkpO1xuICAgIGNvbnN0IHRydWNrSCA9IHRydWNrVyAqIDAuNTtcbiAgICBjb25zdCBzcGFuRmFjdG9yID1cbiAgICAgIHByb2dyZXNzID49IDAgJiYgcHJvZ3Jlc3MgPD0gMSA/IE1hdGguc2luKHByb2dyZXNzICogTWF0aC5QSSkgOiAwO1xuICAgIGNvbnN0IGJvdW5jZSA9IE1hdGguc2luKHRpbWUgKiAyNCkgKiAxLjE7XG4gICAgY29uc3Qgd2hlZWxZID0gZGVja1kgKyBtYXhEZWZsZWN0ICogc3BhbkZhY3RvciArIGJvdW5jZTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHRoaXMudHJ1Y2tMb2FkZWQpIHtcbiAgICAgIC8vIEZyZWlnaHQgdHJ1Y2sgd2hlZWxzIHNpdCBuZWFyIGJvdHRvbSBvZiBzcHJpdGUgKHkwPTIxNy4uMjUyIG9mIDI1NilcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy50cnVja0ltZywgdHJ1Y2tYIC0gdHJ1Y2tXICogMC41LCB3aGVlbFkgLSB0cnVja0ggKyAzLCB0cnVja1csIHRydWNrSCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgICBjdHguZmlsbFJlY3QodHJ1Y2tYIC0gNDUsIHdoZWVsWSAtIDI2LCA5MCwgMjIpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBoZWFkbGlnaHQgY29uZVxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQodHJ1Y2tYICsgdHJ1Y2tXICogMC40NSwgd2hlZWxZIC0gMTIsIHRydWNrWCArIHRydWNrVyAqIDAuOSwgd2hlZWxZIC0gOCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjUzLCAyMjQsIDcxLCAwLjM1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MywgMjI0LCA3MSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0cnVja1ggKyB0cnVja1cgKiAwLjQ1LCB3aGVlbFkgLSAxNik7XG4gICAgY3R4LmxpbmVUbyh0cnVja1ggKyB0cnVja1cgKiAwLjk1LCB3aGVlbFkgLSAyNCk7XG4gICAgY3R4LmxpbmVUbyh0cnVja1ggKyB0cnVja1cgKiAwLjk1LCB3aGVlbFkgLSAyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cblxuZnVuY3Rpb24gcG9pbnRUb1NlZ21lbnREaXN0KFxuICBweDogbnVtYmVyLFxuICBweTogbnVtYmVyLFxuICB4MTogbnVtYmVyLFxuICB5MTogbnVtYmVyLFxuICB4MjogbnVtYmVyLFxuICB5MjogbnVtYmVyXG4pOiBudW1iZXIge1xuICBjb25zdCBkeCA9IHgyIC0geDE7XG4gIGNvbnN0IGR5ID0geTIgLSB5MTtcbiAgY29uc3QgbGVuU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgaWYgKGxlblNxID09PSAwKSByZXR1cm4gTWF0aC5oeXBvdChweCAtIHgxLCBweSAtIHkxKTtcbiAgbGV0IHQgPSAoKHB4IC0geDEpICogZHggKyAocHkgLSB5MSkgKiBkeSkgLyBsZW5TcTtcbiAgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgcmV0dXJuIE1hdGguaHlwb3QocHggLSAoeDEgKyB0ICogZHgpLCBweSAtICh5MSArIHQgKiBkeSkpO1xufVxuXG5mdW5jdGlvbiByb3VuZFJlY3QoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgdzogbnVtYmVyLFxuICBoOiBudW1iZXIsXG4gIHI6IG51bWJlclxuKTogdm9pZCB7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHIpO1xuICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICBjdHguY2xvc2VQYXRoKCk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTdHJ1dERhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlclZlY3RvckRpYWdyYW0oY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgc3RydXQ6IFN0cnV0RGF0YSk6IHZvaWQge1xuICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgY29uc3QgdyA9IE1hdGgubWF4KDIyMCwgTWF0aC5mbG9vcihyZWN0LndpZHRoIHx8IDMyMCkpO1xuICBjb25zdCBoID0gTWF0aC5tYXgoMTIwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0IHx8IDE0OCkpO1xuICBpZiAoY2FudmFzLndpZHRoICE9PSBNYXRoLmZsb29yKHcgKiBkcHIpIHx8IGNhbnZhcy5oZWlnaHQgIT09IE1hdGguZmxvb3IoaCAqIGRwcikpIHtcbiAgICBjYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiBkcHIpO1xuICAgIGNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiBkcHIpO1xuICB9XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gIGN0eC5zYXZlKCk7XG4gIGN0eC5zY2FsZShkcHIsIGRwcik7XG5cbiAgLy8gRGFyayBzbGF0ZSB0ZWNobmljYWwgYmFja2dyb3VuZFxuICBjdHguZmlsbFN0eWxlID0gJyMwOTExMWYnO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgLy8gU3VidGxlIG1pbGxpbWV0ZXIgZ3JpZFxuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGZvciAobGV0IHggPSAxNjsgeCA8IHc7IHggKz0gMTYpIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuICBmb3IgKGxldCB5ID0gMTY7IHkgPCBoOyB5ICs9IDE2KSB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICBjb25zdCBvcmlnaW5YID0gMzQ7XG4gIGNvbnN0IG9yaWdpblkgPSBoIC0gMjQ7XG4gIGNvbnN0IGF2YWlsWCA9IHcgLSBvcmlnaW5YIC0gNzg7XG4gIGNvbnN0IGF2YWlsWSA9IG9yaWdpblkgLSAyMjtcblxuICBjb25zdCByYWQgPSAoc3RydXQuYW5nbGVEZWcgKiBNYXRoLlBJKSAvIDE4MDtcbiAgY29uc3QgbWF4WFZhbCA9IE1hdGgubWF4KHN0cnV0LmxvYWRLTiAqIE1hdGguY29zKHJhZCksIHN0cnV0LnBsYXllckZ4LCBzdHJ1dC5sb2FkS04gKiAwLjY1KTtcbiAgY29uc3QgbWF4WVZhbCA9IE1hdGgubWF4KHN0cnV0LmxvYWRLTiAqIE1hdGguc2luKHJhZCksIHN0cnV0LnBsYXllckZ5LCBzdHJ1dC5sb2FkS04gKiAwLjU1KTtcbiAgY29uc3Qgc2NhbGUgPSBNYXRoLm1pbihhdmFpbFggLyBtYXhYVmFsLCBhdmFpbFkgLyBtYXhZVmFsKSAqIDAuOTI7XG5cbiAgY29uc3QgZnhUYXJnZXRQeCA9IHN0cnV0LmxvYWRLTiAqIE1hdGguY29zKHJhZCkgKiBzY2FsZTtcbiAgY29uc3QgZnlUYXJnZXRQeCA9IHN0cnV0LmxvYWRLTiAqIE1hdGguc2luKHJhZCkgKiBzY2FsZTtcblxuICBjb25zdCBmeFBsYXllclB4ID0gTWF0aC5taW4oYXZhaWxYICsgMTIsIHN0cnV0LnBsYXllckZ4ICogc2NhbGUpO1xuICBjb25zdCBmeVBsYXllclB4ID0gTWF0aC5taW4oYXZhaWxZICsgNCwgc3RydXQucGxheWVyRnkgKiBzY2FsZSk7XG5cbiAgLy8gQXhlc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjM1KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8ob3JpZ2luWCAtIDgsIG9yaWdpblkpO1xuICBjdHgubGluZVRvKHcgLSAxMCwgb3JpZ2luWSk7XG4gIGN0eC5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSArIDgpO1xuICBjdHgubGluZVRvKG9yaWdpblgsIDEwKTtcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIC8vIERhc2hlZCBwcm9qZWN0aW9uIGd1aWRlcyBmcm9tIHRydWUgcmVzdWx0YW50IHRpcFxuICBjdHguc2F2ZSgpO1xuICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNSknO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8ob3JpZ2luWCArIGZ4VGFyZ2V0UHgsIG9yaWdpblkgLSBmeVRhcmdldFB4KTtcbiAgY3R4LmxpbmVUbyhvcmlnaW5YICsgZnhUYXJnZXRQeCwgb3JpZ2luWSk7XG4gIGN0eC5tb3ZlVG8ob3JpZ2luWCArIGZ4VGFyZ2V0UHgsIG9yaWdpblkgLSBmeVRhcmdldFB4KTtcbiAgY3R4LmxpbmVUbyhvcmlnaW5YLCBvcmlnaW5ZIC0gZnlUYXJnZXRQeCk7XG4gIGN0eC5zdHJva2UoKTtcbiAgY3R4LnJlc3RvcmUoKTtcblxuICAvLyBBbmdsZSBhcmNcbiAgY29uc3QgYXJjUiA9IE1hdGgubWluKDM0LCBNYXRoLm1heCgyMCwgZnhUYXJnZXRQeCAqIDAuMjgpKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICBjdHgubGluZVdpZHRoID0gMS41O1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMob3JpZ2luWCwgb3JpZ2luWSwgYXJjUiwgLXJhZCwgMCk7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBIZWxwZXIgdG8gZHJhdyBhcnJvd1xuICBjb25zdCBkcmF3QXJyb3cgPSAoXG4gICAgeDA6IG51bWJlcixcbiAgICB5MDogbnVtYmVyLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGxpbmVXOiBudW1iZXJcbiAgKSA9PiB7XG4gICAgY29uc3QgZHggPSB4MSAtIHgwO1xuICAgIGNvbnN0IGR5ID0geTEgLSB5MDtcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGxlbiA8IDMpIHJldHVybjtcbiAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKGR5LCBkeCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lVztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBoZWFkID0gODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgIGN0eC5saW5lVG8oeDEgLSBoZWFkICogTWF0aC5jb3MoYW5nIC0gMC40MiksIHkxIC0gaGVhZCAqIE1hdGguc2luKGFuZyAtIDAuNDIpKTtcbiAgICBjdHgubGluZVRvKHgxIC0gaGVhZCAqIE1hdGguY29zKGFuZyArIDAuNDIpLCB5MSAtIGhlYWQgKiBNYXRoLnNpbihhbmcgKyAwLjQyKSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gIH07XG5cbiAgLy8gUGxheWVyIEZ4IChjeWFuKVxuICBkcmF3QXJyb3cob3JpZ2luWCwgb3JpZ2luWSwgb3JpZ2luWCArIGZ4UGxheWVyUHgsIG9yaWdpblksICcjMzhiZGY4JywgMyk7XG4gIC8vIFBsYXllciBGeSAocGluaylcbiAgZHJhd0Fycm93KFxuICAgIG9yaWdpblggKyBmeFBsYXllclB4LFxuICAgIG9yaWdpblksXG4gICAgb3JpZ2luWCArIGZ4UGxheWVyUHgsXG4gICAgb3JpZ2luWSAtIGZ5UGxheWVyUHgsXG4gICAgJyNmNDcyYjYnLFxuICAgIDNcbiAgKTtcblxuICAvLyBSZXN1bHRhbnQgRiAoYnJpZ2h0IHdoaXRlL2dvbGQpXG4gIGNvbnN0IHJlc3VsdGFudENvbG9yID0gc3RydXQudmVjdG9yU29sdmVkXG4gICAgPyBzdHJ1dC5heGlhbFR5cGUgPT09ICdjb21wcmVzc2lvbidcbiAgICAgID8gJyNmYjcxODUnXG4gICAgICA6ICcjMzhiZGY4J1xuICAgIDogJyNmOGZhZmMnO1xuICBkcmF3QXJyb3coXG4gICAgb3JpZ2luWCxcbiAgICBvcmlnaW5ZLFxuICAgIG9yaWdpblggKyBmeFRhcmdldFB4LFxuICAgIG9yaWdpblkgLSBmeVRhcmdldFB4LFxuICAgIHJlc3VsdGFudENvbG9yLFxuICAgIDIuNVxuICApO1xuXG4gIC8vIE9yaWdpbiBwaW5cbiAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKG9yaWdpblgsIG9yaWdpblksIDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBOb24tb3ZlcmxhcHBpbmcgdGVjaG5pY2FsIGxhYmVsc1xuICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcblxuICAvLyBUb3AtbGVmdCBsZWdlbmQgZm9yIEYgJiBhbmdsZSBzbyBpdCBuZXZlciBjb2xsaWRlcyB3aXRoIGFycm93c1xuICBjdHguZmlsbFN0eWxlID0gJyNmOGZhZmMnO1xuICBjdHguZmlsbFRleHQoYEYgPSAke3N0cnV0LmxvYWRLTn0ga05gLCAxMCwgMTYpO1xuICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICBjdHguZmlsbFRleHQoYFx1MDNCOCA9ICR7c3RydXQuYW5nbGVEZWd9XHUwMEIwYCwgMTEyLCAxNik7XG5cbiAgLy8gRnggbGFiZWwgY2xlYW5seSBjZW50ZXJlZCBiZWxvdyBob3Jpem9udGFsIGFycm93XG4gIGN0eC5maWxsU3R5bGUgPSAnIzM4YmRmOCc7XG4gIGNvbnN0IGZ4TGFiZWxYID0gTWF0aC5tYXgob3JpZ2luWCArIDQsIG9yaWdpblggKyBmeFBsYXllclB4ICogMC41IC0gMjQpO1xuICBjdHguZmlsbFRleHQoYEZ4PSR7c3RydXQucGxheWVyRnh9YCwgZnhMYWJlbFgsIG9yaWdpblkgKyAxNSk7XG5cbiAgLy8gRnkgbGFiZWwgY2xlYW5seSB0byB0aGUgcmlnaHQgb2YgdmVydGljYWwgYXJyb3dcbiAgY3R4LmZpbGxTdHlsZSA9ICcjZjQ3MmI2JztcbiAgY29uc3QgZnlMYWJlbFggPSBNYXRoLm1pbih3IC0gNjQsIG9yaWdpblggKyBmeFBsYXllclB4ICsgOCk7XG4gIGNvbnN0IGZ5TGFiZWxZID0gTWF0aC5tYXgoMjgsIG9yaWdpblkgLSBNYXRoLm1heCgxNiwgZnlQbGF5ZXJQeCAqIDAuNSkgKyA0KTtcbiAgY3R4LmZpbGxUZXh0KGBGeT0ke3N0cnV0LnBsYXllckZ5fWAsIGZ5TGFiZWxYLCBmeUxhYmVsWSk7XG5cbiAgY3R4LnJlc3RvcmUoKTtcbn1cbiIsICJpbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJyaWRnZVJlbmRlcmVyIH0gZnJvbSAnLi9icmlkZ2VSZW5kZXJlcic7XG5pbXBvcnQge1xuICBjcmVhdGVJbml0aWFsU3RydXRzLFxuICBGUkVJR0hUX1RSVUNLUyxcbiAgSEVBUklOR19RVUVTVElPTlMsXG4gIElOSVRJQUxfQVVESVRfUE9JTlRTLFxuICBJTklUSUFMX0JVREdFVCxcbiAgVFJJR19SRUZFUkVOQ0UsXG4gIFVMVFJBU09OSUNfU0NBTl9DT1NULFxuICBWRUNUT1JfVE9MRVJBTkNFX0tOLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBHYW1lSGFuZGxlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSW5xdWlyeVN0YWdlLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3RydXREYXRhLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IHJlbmRlclZlY3RvckRpYWdyYW0gfSBmcm9tICcuL3ZlY3RvckRpYWdyYW0nO1xuXG5jbGFzcyBUcnVzc0FuZFRlc3RpbW9ueUdhbWUge1xuICBwcml2YXRlIHJlbmRlcmVyOiBCcmlkZ2VSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzdGFnZTogSW5xdWlyeVN0YWdlID0gMTtcbiAgcHJpdmF0ZSBzdHJ1dHM6IFN0cnV0RGF0YVtdID0gY3JlYXRlSW5pdGlhbFN0cnV0cygpO1xuICBwcml2YXRlIHNlbGVjdGVkU3RydXRJZCA9ICdTMSc7XG5cbiAgcHJpdmF0ZSBhdWRpdFBvaW50cyA9IElOSVRJQUxfQVVESVRfUE9JTlRTO1xuICBwcml2YXRlIGJ1ZGdldCA9IElOSVRJQUxfQlVER0VUO1xuICBwcml2YXRlIGJ1ZGdldEN1dFRyaWdnZXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJ1ZGdldEN1dE1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHNob3dIZWF0bWFwID0gdHJ1ZTtcbiAgcHJpdmF0ZSBzaG93VmVjdG9ycyA9IHRydWU7XG4gIHByaXZhdGUgc2hvd1RyaWdSZWYgPSBmYWxzZTtcblxuICBwcml2YXRlIGFjdGl2ZVRydWNrSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRydWNrUHJvZ3Jlc3MgPSAtMTtcbiAgcHJpdmF0ZSB0cnVja0xvYWRNdWx0aXBsaWVyID0gMS4wO1xuXG4gIHByaXZhdGUgaGVhcmluZ0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBoZWFyaW5nUGFzc2VkQ291bnQgPSAwO1xuICBwcml2YXRlIGhlYXJpbmdGZWVkYmFjayA9ICcnO1xuICBwcml2YXRlIGhlYXJpbmdGZWVkYmFja09rID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSByZXRyb2ZpdFByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBlcnJvclNoYWtlID0gMDtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgaHVkQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGFnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJ1ZGdldDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ3V0QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNmOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IZWF0bWFwOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5WZWN0b3JzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBicmlkZ2VDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGJyaWRnZUZvb3RlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RydXRRdWlja0JhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJpZGdlVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRvc3NpZXJQYW5lbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidWRnZXRDdXRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kTW9kYWw6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYnJpZGdlQ2FudmFzID0gdGhpcy5tdXN0RWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdicmlkZ2UtY2FudmFzJyk7XG4gICAgdGhpcy5odWRCYXIgPSB0aGlzLm11c3RFbCgnaHVkLWJhcicpO1xuICAgIHRoaXMuaHVkU3RhZ2UgPSB0aGlzLm11c3RFbCgnaHVkLXN0YWdlJyk7XG4gICAgdGhpcy5odWRBcCA9IHRoaXMubXVzdEVsKCdodWQtYXAnKTtcbiAgICB0aGlzLmh1ZEJ1ZGdldCA9IHRoaXMubXVzdEVsKCdodWQtYnVkZ2V0Jyk7XG4gICAgdGhpcy5odWRDdXRCYWRnZSA9IHRoaXMubXVzdEVsKCdodWQtY3V0LWJhZGdlJyk7XG4gICAgdGhpcy5odWRTZiA9IHRoaXMubXVzdEVsKCdodWQtc2YnKTtcbiAgICB0aGlzLmJ0bkhlYXRtYXAgPSB0aGlzLm11c3RFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10b2dnbGUtaGVhdG1hcCcpO1xuICAgIHRoaXMuYnRuVmVjdG9ycyA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXRvZ2dsZS12ZWN0b3JzJyk7XG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5tdXN0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdG9nZ2xlLW11dGUnKTtcbiAgICB0aGlzLmJyaWRnZUZvb3RlciA9IHRoaXMubXVzdEVsKCdicmlkZ2UtZm9vdGVyJyk7XG4gICAgdGhpcy5zdHJ1dFF1aWNrQmFyID0gdGhpcy5tdXN0RWwoJ3N0cnV0LXF1aWNrLWJhcicpO1xuICAgIHRoaXMuYnJpZGdlVG9hc3QgPSB0aGlzLm11c3RFbCgnYnJpZGdlLXRvYXN0Jyk7XG4gICAgdGhpcy5kb3NzaWVyUGFuZWwgPSB0aGlzLm11c3RFbCgnZG9zc2llci1wYW5lbCcpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5tdXN0RWwoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmJ1ZGdldEN1dE1vZGFsID0gdGhpcy5tdXN0RWwoJ2J1ZGdldC1jdXQtbW9kYWwnKTtcbiAgICB0aGlzLmVuZE1vZGFsID0gdGhpcy5tdXN0RWwoJ2VuZC1tb2RhbCcpO1xuXG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBCcmlkZ2VSZW5kZXJlcih0aGlzLmJyaWRnZUNhbnZhcyk7XG4gICAgdGhpcy5tdXN0RWwoJ3dvcmtzcGFjZScpLmNsYXNzTGlzdC5hZGQoJ2Z1bGwtYnJpZGdlJyk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVDb250cm9sSGludCgpO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuXG4gICAgLy8gU3RhcnQgbG9vcCBhZnRlciBmb250cyBhcmUgcmVhZHkgKG9yIGltbWVkaWF0ZWx5IGlmIGFscmVhZHkgcmVhZHkpXG4gICAgdm9pZCBkb2N1bWVudC5mb250cy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBtdXN0RWw8VCBleHRlbmRzIEhUTUxFbGVtZW50ID0gSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsIGFzIFQ7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbnRyb2xIaW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50Jyk7XG4gICAgaWYgKCFoaW50KSByZXR1cm47XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGhpbnQudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnVGFwIGJyaWRnZSBzdHJ1dHMgdG8gaW5zcGVjdCAmIGFkanVzdCBzbGlkZXJzJ1xuICAgICAgOiAnQ2xpY2sgYnJpZGdlIHN0cnV0cyB0byBpbnNwZWN0IFx1MDBCNyBFbnRlciB0byBzdGFydCc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgICB0aGlzLnJlZHJhd1ZlY3RvckRpYWdyYW1JZlByZXNlbnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXVzdEVsKCdidG4tc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRJbnZlc3RpZ2F0aW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11c3RFbCgnYnRuLXJlcGxheScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlc2V0QW5kU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXVzdEVsKCdidG4tYWNrLWN1dCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmJ1ZGdldEN1dE1vZGFsT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5idWRnZXRDdXRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVuZGVyRG9zc2llcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWF0bWFwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNob3dIZWF0bWFwID0gIXRoaXMuc2hvd0hlYXRtYXA7XG4gICAgICB0aGlzLmJ0bkhlYXRtYXAuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zaG93SGVhdG1hcCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blZlY3RvcnMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1ZlY3RvcnMgPSAhdGhpcy5zaG93VmVjdG9ycztcbiAgICAgIHRoaXMuYnRuVmVjdG9ycy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnNob3dWZWN0b3JzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2sgLyB0YXAgb24gYnJpZGdlIGNhbnZhcyB0byBzZWxlY3Qgc3RydXRcbiAgICB0aGlzLmJyaWRnZUNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgaGl0ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0U3RydXQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuc3RydXRzKTtcbiAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RydXQoaGl0KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0SW52ZXN0aWdhdGlvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5idWRnZXRDdXRNb2RhbE9wZW4pIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuc2VsZWN0U3RydXQoJ1MxJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0U3RydXQoJ1MyJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc2VsZWN0U3RydXQoJ1MzJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNCcpIHRoaXMuc2VsZWN0U3RydXQoJ1M0Jyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBzdGFydEludmVzdGlnYXRpb24oKTogdm9pZCB7XG4gICAgdm9pZCBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnZ2F2ZWwnLCAwLjY1KTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm11c3RFbCgnd29ya3NwYWNlJykuY2xhc3NMaXN0LnJlbW92ZSgnZnVsbC1icmlkZ2UnKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJyaWRnZUZvb3Rlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRvc3NpZXJQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMucmVuZGVyUXVpY2tCYXIoKTtcbiAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnU3RhZ2UgMTogUmVzb2x2ZSBob3Jpem9udGFsIChGeCkgJiB2ZXJ0aWNhbCAoRnkpIGZvcmNlIHZlY3RvcnMgZm9yIGFsbCA0IHN0cnV0cy4nLCAnaW5mbycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldEFuZFN0YXJ0KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2UgPSAxO1xuICAgIHRoaXMuc3RydXRzID0gY3JlYXRlSW5pdGlhbFN0cnV0cygpO1xuICAgIHRoaXMuc2VsZWN0ZWRTdHJ1dElkID0gJ1MxJztcbiAgICB0aGlzLmF1ZGl0UG9pbnRzID0gSU5JVElBTF9BVURJVF9QT0lOVFM7XG4gICAgdGhpcy5idWRnZXQgPSBJTklUSUFMX0JVREdFVDtcbiAgICB0aGlzLmJ1ZGdldEN1dFRyaWdnZXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnVkZ2V0Q3V0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVUcnVja0lkID0gbnVsbDtcbiAgICB0aGlzLnRydWNrUHJvZ3Jlc3MgPSAtMTtcbiAgICB0aGlzLmhlYXJpbmdJbmRleCA9IDA7XG4gICAgdGhpcy5oZWFyaW5nUGFzc2VkQ291bnQgPSAwO1xuICAgIHRoaXMuaGVhcmluZ0ZlZWRiYWNrID0gJyc7XG4gICAgdGhpcy5yZXRyb2ZpdFByb2dyZXNzID0gMDtcbiAgICB0aGlzLmVycm9yU2hha2UgPSAwO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idWRnZXRDdXRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXJ0SW52ZXN0aWdhdGlvbigpO1xuICB9XG5cbiAgc2VsZWN0U3RydXQoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdHJ1dHMuc29tZSgocykgPT4gcy5pZCA9PT0gaWQpKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZFN0cnV0SWQgPSBpZDtcbiAgICB0aGlzLnJlbmRlclF1aWNrQmFyKCk7XG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09IDEgfHwgdGhpcy5zdGFnZSA9PT0gMikge1xuICAgICAgdGhpcy5yZW5kZXJEb3NzaWVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTZWxlY3RlZFN0cnV0KCk6IFN0cnV0RGF0YSB7XG4gICAgcmV0dXJuIHRoaXMuc3RydXRzLmZpbmQoKHMpID0+IHMuaWQgPT09IHRoaXMuc2VsZWN0ZWRTdHJ1dElkKSA/PyB0aGlzLnN0cnV0c1swXTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUFnZ3JlZ2F0ZVNhZmV0eUZhY3RvcigpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnJldHJvZml0UHJvZ3Jlc3MgPiAwLjcgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5JykgcmV0dXJuIDIuNDU7XG4gICAgcmV0dXJuIE1hdGgubWluKC4uLnRoaXMuc3RydXRzLm1hcCgocykgPT4gcy50cnVlU2FmZXR5RmFjdG9yKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhZ2VMYWJlbHM6IFJlY29yZDxJbnF1aXJ5U3RhZ2UsIHN0cmluZz4gPSB7XG4gICAgICAxOiAnU1RBR0UgMS8zIFx1MDBCNyBGT1JDRSBWRUNUT1JTJyxcbiAgICAgIDI6ICdTVEFHRSAyLzMgXHUwMEI3IEZSRUlHSFQgJiBBVURJVCcsXG4gICAgICAzOiAnU1RBR0UgMy8zIFx1MDBCNyBDT1VOQ0lMIEhFQVJJTkcnLFxuICAgIH07XG4gICAgdGhpcy5odWRTdGFnZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3JldHJvZml0dGluZycgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5J1xuICAgICAgICA/ICdSRVRST0ZJVCBDRVJUSUZJRUQgXHUwMEI3IENPTVBMRVRFJ1xuICAgICAgICA6IHN0YWdlTGFiZWxzW3RoaXMuc3RhZ2VdO1xuXG4gICAgdGhpcy5odWRBcC50ZXh0Q29udGVudCA9IGAke3RoaXMuYXVkaXRQb2ludHN9IEFQYDtcbiAgICB0aGlzLmh1ZEFwLmNsYXNzTmFtZSA9XG4gICAgICAnbWV0cmljLXZhbHVlICcgK1xuICAgICAgKHRoaXMuYXVkaXRQb2ludHMgPj0gNzAgPyAnYXAtZ29vZCcgOiB0aGlzLmF1ZGl0UG9pbnRzID49IDQwID8gJ2FwLXdhcm4nIDogJ2FwLWNyaXQnKTtcblxuICAgIHRoaXMuaHVkQnVkZ2V0LnRleHRDb250ZW50ID0gYCQke3RoaXMuYnVkZ2V0LnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICB0aGlzLmh1ZEN1dEJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0aGlzLmJ1ZGdldEN1dFRyaWdnZXJlZCk7XG5cbiAgICBjb25zdCBzZiA9IHRoaXMuY29tcHV0ZUFnZ3JlZ2F0ZVNhZmV0eUZhY3RvcigpO1xuICAgIGlmIChzZiA+PSAxLjUpIHtcbiAgICAgIHRoaXMuaHVkU2YudGV4dENvbnRlbnQgPSBgJHtzZi50b0ZpeGVkKDIpfSBTQUZFYDtcbiAgICAgIHRoaXMuaHVkU2YuY2xhc3NOYW1lID0gJ21ldHJpYy12YWx1ZSBzZi1zYWZlJztcbiAgICB9IGVsc2UgaWYgKHNmID49IDEuMSkge1xuICAgICAgdGhpcy5odWRTZi50ZXh0Q29udGVudCA9IGAke3NmLnRvRml4ZWQoMil9IFdBUk5gO1xuICAgICAgdGhpcy5odWRTZi5jbGFzc05hbWUgPSAnbWV0cmljLXZhbHVlIHNmLXdhcm4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFNmLnRleHRDb250ZW50ID0gYCR7c2YudG9GaXhlZCgyKX0gQ1JJVGA7XG4gICAgICB0aGlzLmh1ZFNmLmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsdWUgc2YtY3JpdCc7XG4gICAgfVxuXG4gICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICdzdWNjZXNzJyB8ICdlcnJvcicgPSAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLmJyaWRnZVRvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuYnJpZGdlVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ3RvYXN0LWVycm9yJywgJ3RvYXN0LXN1Y2Nlc3MnKTtcbiAgICBpZiAodG9uZSA9PT0gJ2Vycm9yJykgdGhpcy5icmlkZ2VUb2FzdC5jbGFzc0xpc3QuYWRkKCd0b2FzdC1lcnJvcicpO1xuICAgIGlmICh0b25lID09PSAnc3VjY2VzcycpIHRoaXMuYnJpZGdlVG9hc3QuY2xhc3NMaXN0LmFkZCgndG9hc3Qtc3VjY2VzcycpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IDQuMjtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUXVpY2tCYXIoKTogdm9pZCB7XG4gICAgdGhpcy5zdHJ1dFF1aWNrQmFyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cnV0cykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzdHJ1dC1waWxsJztcbiAgICAgIGlmIChzLmlkID09PSB0aGlzLnNlbGVjdGVkU3RydXRJZCkgYnRuLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG5cbiAgICAgIGxldCBiYWRnZSA9ICcnO1xuICAgICAgaWYgKHRoaXMuc3RhZ2UgPT09IDEpIHtcbiAgICAgICAgaWYgKHMudmVjdG9yU29sdmVkKSB7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2RvbmUnKTtcbiAgICAgICAgICBiYWRnZSA9ICdcdTI3MTMnO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAocy52ZXJpZmllZCkge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKHMuaXNDcml0aWNhbCA/ICdjcml0JyA6ICdkb25lJyk7XG4gICAgICAgICAgYmFkZ2UgPSBzLmlzQ3JpdGljYWwgPyAnIScgOiAnXHUyNzEzJztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuPiR7cy5jb2RlfTwvc3Bhbj4ke2JhZGdlID8gYDxzdHJvbmc+JHtiYWRnZX08L3N0cm9uZz5gIDogJyd9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RydXQocy5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3RydXRRdWlja0Jhci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRG9zc2llcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gMSkge1xuICAgICAgdGhpcy5yZW5kZXJTdGFnZTFEb3NzaWVyKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAyKSB7XG4gICAgICB0aGlzLnJlbmRlclN0YWdlMkRvc3NpZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJTdGFnZTNEb3NzaWVyKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTVEFHRSAxOiBGT1JDRSBWRUNUT1IgUkVDT05TVFJVQ1RJT04gKFRSSUdPTk9NRVRSWSlcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHJlbmRlclN0YWdlMURvc3NpZXIoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuZ2V0U2VsZWN0ZWRTdHJ1dCgpO1xuICAgIGNvbnN0IHNvbHZlZENvdW50ID0gdGhpcy5zdHJ1dHMuZmlsdGVyKChzdCkgPT4gc3QudmVjdG9yU29sdmVkKS5sZW5ndGg7XG5cbiAgICB0aGlzLmRvc3NpZXJQYW5lbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1oZWFkZXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXIta2lja2VyXCI+U1RBR0UgMSBPRiAzIFx1MDBCNyBUUklHT05PTUVUUlkgUkVDT05TVFJVQ1RJT04gKCR7c29sdmVkQ291bnR9LzQpPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkb3NzaWVyLXRpdGxlXCI+JHtzLmNvZGV9OiAke3MubmFtZX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItc3ViXCI+JHtzLmpvaW50TGFiZWx9IFx1MDBCNyBSZXNvbHZlIEYgaW50byBob3Jpem9udGFsICZhbXA7IHZlcnRpY2FsIGNvbXBvbmVudHMuPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkFwcGxpZWQgQXhpYWwgTG9hZCAoRik8L3NwYW4+PHN0cm9uZz4ke3MubG9hZEtOfSBrTjwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj48c3Bhbj5TdHJ1dCBFbGV2YXRpb24gQW5nbGUgKFx1MDNCOCk8L3NwYW4+PHN0cm9uZz4ke3MuYW5nbGVEZWd9XHUwMEIwPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkVxdWF0aW9uczwvc3Bhbj48c3Ryb25nPkZ4ID0gRlx1MDBCN2NvcyhcdTAzQjgpIFx1MDBCNyBGeSA9IEZcdTAwQjdzaW4oXHUwM0I4KTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJ2ZWN0b3ItY2FudmFzLXdyYXBcIj5cbiAgICAgICAgPGNhbnZhcyBpZD1cInZlY3Rvci1jYW52YXNcIj48L2NhbnZhcz5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItaGVhZGVyXCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiMzOGJkZjhcIj5Ib3Jpem9udGFsIEZ4ID0gRlx1MDBCN2Nvcygke3MuYW5nbGVEZWd9XHUwMEIwKTwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmcgaWQ9XCJ2YWwtZnhcIj4ke3MucGxheWVyRnh9IGtOPC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1jb250cm9sc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJudWRnZS1idG5cIiBpZD1cImZ4LWRlY1wiICR7cy52ZWN0b3JTb2x2ZWQgPyAnZGlzYWJsZWQnIDogJyd9Plx1MjIxMjwvYnV0dG9uPlxuICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGlkPVwic2xpZGVyLWZ4XCIgbWluPVwiMFwiIG1heD1cIiR7cy5sb2FkS059XCIgc3RlcD1cIjFcIiB2YWx1ZT1cIiR7cy5wbGF5ZXJGeH1cIiAke3MudmVjdG9yU29sdmVkID8gJ2Rpc2FibGVkJyA6ICcnfSAvPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJudWRnZS1idG5cIiBpZD1cImZ4LWluY1wiICR7cy52ZWN0b3JTb2x2ZWQgPyAnZGlzYWJsZWQnIDogJyd9Pis8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItaGVhZGVyXCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiNmNDcyYjZcIj5WZXJ0aWNhbCBGeSA9IEZcdTAwQjdzaW4oJHtzLmFuZ2xlRGVnfVx1MDBCMCk8L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nIGlkPVwidmFsLWZ5XCI+JHtzLnBsYXllckZ5fSBrTjwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItY29udHJvbHNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibnVkZ2UtYnRuXCIgaWQ9XCJmeS1kZWNcIiAke3MudmVjdG9yU29sdmVkID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICAgIDxpbnB1dCB0eXBlPVwicmFuZ2VcIiBpZD1cInNsaWRlci1meVwiIG1pbj1cIjBcIiBtYXg9XCIke3MubG9hZEtOfVwiIHN0ZXA9XCIxXCIgdmFsdWU9XCIke3MucGxheWVyRnl9XCIgJHtzLnZlY3RvclNvbHZlZCA/ICdkaXNhYmxlZCcgOiAnJ30gLz5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibnVkZ2UtYnRuXCIgaWQ9XCJmeS1pbmNcIiAke3MudmVjdG9yU29sdmVkID8gJ2Rpc2FibGVkJyA6ICcnfT4rPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXRyaWctcmVmXCIgc3R5bGU9XCJtaW4taGVpZ2h0OjM2cHg7cGFkZGluZzo2cHggMTBweDtmb250LXNpemU6MTJweDtcIj5cbiAgICAgICAgJHt0aGlzLnNob3dUcmlnUmVmID8gJ0hJREUgVFJJRyBSRUZFUkVOQ0UgVEFCTEUnIDogJ1NIT1cgVFJJRyBSRUZFUkVOQ0UgVEFCTEUgKGNvcyAvIHNpbiknfVxuICAgICAgPC9idXR0b24+XG5cbiAgICAgICR7XG4gICAgICAgIHRoaXMuc2hvd1RyaWdSZWZcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwidHJpZy1yZWZcIj5cbiAgICAgICAgICAgICAgJHtUUklHX1JFRkVSRU5DRS5tYXAoXG4gICAgICAgICAgICAgICAgKHQpID0+IGA8ZGl2PjxzdHJvbmc+JHt0LmRlZ31cdTAwQjA8L3N0cm9uZz48c3Bhbj5jb3MgJHt0LmNvc308L3NwYW4+PHNwYW4+c2luICR7dC5zaW59PC9zcGFuPjwvZGl2PmBcbiAgICAgICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG5cbiAgICAgICR7XG4gICAgICAgIHMudmVjdG9yU29sdmVkXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImNhcmQtYm94XCIgc3R5bGU9XCJib3JkZXItY29sb3I6IHJnYmEoNTIsMjExLDE1MywwLjUpO1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj48c3Bhbj5WRUNUT1IgTE9DS0VEPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJ0ZXh0LXN1Y2Nlc3NcIj4ke3MuYXhpYWxUeXBlLnRvVXBwZXJDYXNlKCl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPlZlcmlmaWVkIENvbXBvbmVudHM8L3NwYW4+PHN0cm9uZz5GeCAke3MudGFyZ2V0Rnh9IGtOIFx1MDBCNyBGeSAke3MudGFyZ2V0Rnl9IGtOPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgOiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWxvY2stdmVjdG9yXCI+TE9DSyBWRUNUT1IgQ0FMQ1VMQVRJT048L2J1dHRvbj5gXG4gICAgICB9XG5cbiAgICAgICR7XG4gICAgICAgIHNvbHZlZENvdW50ID09PSB0aGlzLnN0cnV0cy5sZW5ndGhcbiAgICAgICAgICA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zdWNjZXNzXCIgaWQ9XCJidG4tdG8tc3RhZ2UyXCI+UFJPQ0VFRCBUTyBTVEFHRSAyOiBGUkVJR0hUIEFVRElUIFx1MjE5MjwvYnV0dG9uPmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgYDtcblxuICAgIHRoaXMucmVkcmF3VmVjdG9yRGlhZ3JhbUlmUHJlc2VudCgpO1xuXG4gICAgY29uc3QgdXBkYXRlRnggPSAodmFsOiBudW1iZXIpID0+IHtcbiAgICAgIHMucGxheWVyRnggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihzLmxvYWRLTiwgdmFsKSk7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWZ4Jyk7XG4gICAgICBjb25zdCBzbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItZngnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChsYmwpIGxibC50ZXh0Q29udGVudCA9IGAke3MucGxheWVyRnh9IGtOYDtcbiAgICAgIGlmIChzbCkgc2wudmFsdWUgPSBTdHJpbmcocy5wbGF5ZXJGeCk7XG4gICAgICB0aGlzLnJlZHJhd1ZlY3RvckRpYWdyYW1JZlByZXNlbnQoKTtcbiAgICB9O1xuXG4gICAgY29uc3QgdXBkYXRlRnkgPSAodmFsOiBudW1iZXIpID0+IHtcbiAgICAgIHMucGxheWVyRnkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihzLmxvYWRLTiwgdmFsKSk7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWZ5Jyk7XG4gICAgICBjb25zdCBzbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItZnknKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChsYmwpIGxibC50ZXh0Q29udGVudCA9IGAke3MucGxheWVyRnl9IGtOYDtcbiAgICAgIGlmIChzbCkgc2wudmFsdWUgPSBTdHJpbmcocy5wbGF5ZXJGeSk7XG4gICAgICB0aGlzLnJlZHJhd1ZlY3RvckRpYWdyYW1JZlByZXNlbnQoKTtcbiAgICB9O1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1meCcpPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIChlKSA9PiB7XG4gICAgICB1cGRhdGVGeChOdW1iZXIoKGUudGFyZ2V0IGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1meScpPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIChlKSA9PiB7XG4gICAgICB1cGRhdGVGeShOdW1iZXIoKGUudGFyZ2V0IGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z4LWRlYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHVwZGF0ZUZ4KHMucGxheWVyRnggLSAxKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z4LWluYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHVwZGF0ZUZ4KHMucGxheWVyRnggKyAxKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z5LWRlYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHVwZGF0ZUZ5KHMucGxheWVyRnkgLSAxKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z5LWluYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHVwZGF0ZUZ5KHMucGxheWVyRnkgKyAxKSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRyaWctcmVmJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNob3dUcmlnUmVmID0gIXRoaXMuc2hvd1RyaWdSZWY7XG4gICAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9jay12ZWN0b3InKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnZlcmlmeVZlY3RvckNhbGN1bGF0aW9uKHMpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10by1zdGFnZTInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZ2F2ZWwnLCAwLjY1KTtcbiAgICAgIHRoaXMuc3RhZ2UgPSAyO1xuICAgICAgdGhpcy5zZWxlY3RlZFN0cnV0SWQgPSAnUzEnO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB0aGlzLnJlbmRlclF1aWNrQmFyKCk7XG4gICAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTdGFnZSAyOiBSdW4gZnJlaWdodCB0cnVja3MgJiBjbGFzc2lmeSBlYWNoIHN0cnV0XHUyMDE5cyBTYWZldHkgRmFjdG9yIChTRiBcdTIyNjUgMS41MCkuJywgJ2luZm8nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3VmVjdG9yRGlhZ3JhbUlmUHJlc2VudCgpOiB2b2lkIHtcbiAgICBjb25zdCB2YyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZWN0b3ItY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICAgIGlmICh2YyAmJiB0aGlzLnN0YWdlID09PSAxKSB7XG4gICAgICByZW5kZXJWZWN0b3JEaWFncmFtKHZjLCB0aGlzLmdldFNlbGVjdGVkU3RydXQoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB2ZXJpZnlWZWN0b3JDYWxjdWxhdGlvbihzOiBTdHJ1dERhdGEpOiB2b2lkIHtcbiAgICBjb25zdCBlcnJYID0gTWF0aC5hYnMocy5wbGF5ZXJGeCAtIHMudGFyZ2V0RngpO1xuICAgIGNvbnN0IGVyclkgPSBNYXRoLmFicyhzLnBsYXllckZ5IC0gcy50YXJnZXRGeSk7XG5cbiAgICBpZiAoZXJyWCA8PSBWRUNUT1JfVE9MRVJBTkNFX0tOICYmIGVyclkgPD0gVkVDVE9SX1RPTEVSQU5DRV9LTikge1xuICAgICAgcy52ZWN0b3JTb2x2ZWQgPSB0cnVlO1xuICAgICAgcy5wbGF5ZXJGeCA9IHMudGFyZ2V0Rng7XG4gICAgICBzLnBsYXllckZ5ID0gcy50YXJnZXRGeTtcbiAgICAgIHRoaXMuYXVkaXRQb2ludHMgPSBNYXRoLm1pbigxMjAsIHRoaXMuYXVkaXRQb2ludHMgKyA1KTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdsb2NrJywgMC44KTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3Mocy5pZCwgcy5heGlhbFR5cGUgPT09ICdjb21wcmVzc2lvbicgPyAnI2ZiNzE4NScgOiAnIzM4YmRmOCcsIDE4KTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICBgJHtzLmNvZGV9IExvY2tlZCEgJHtzLmF4aWFsVHlwZS50b1VwcGVyQ2FzZSgpfSB2ZXJpZmllZCAoRng9JHtzLnRhcmdldEZ4fSwgRnk9JHtzLnRhcmdldEZ5fSBrTikuYCxcbiAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICApO1xuXG4gICAgICAvLyBBdXRvLWFkdmFuY2Ugc2VsZWN0aW9uIHRvIG5leHQgdW5zb2x2ZWQgc3RydXRcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnN0cnV0cy5maW5kKChzdCkgPT4gIXN0LnZlY3RvclNvbHZlZCk7XG4gICAgICBpZiAobmV4dCkgdGhpcy5zZWxlY3RlZFN0cnV0SWQgPSBuZXh0LmlkO1xuXG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIHRoaXMucmVuZGVyUXVpY2tCYXIoKTtcbiAgICAgIHRoaXMucmVuZGVyRG9zc2llcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFwcGx5QXVkaXRQZW5hbHR5KDE1KTtcbiAgICAgIGNvbnN0IGhpbnRYID1cbiAgICAgICAgZXJyWCA+IFZFQ1RPUl9UT0xFUkFOQ0VfS05cbiAgICAgICAgICA/IHMucGxheWVyRnggPiBzLnRhcmdldEZ4XG4gICAgICAgICAgICA/ICdGeCB0b28gaGlnaCdcbiAgICAgICAgICAgIDogJ0Z4IHRvbyBsb3cnXG4gICAgICAgICAgOiAnRnggYWNjdXJhdGUnO1xuICAgICAgY29uc3QgaGludFkgPVxuICAgICAgICBlcnJZID4gVkVDVE9SX1RPTEVSQU5DRV9LTlxuICAgICAgICAgID8gcy5wbGF5ZXJGeSA+IHMudGFyZ2V0RnlcbiAgICAgICAgICAgID8gJ0Z5IHRvbyBoaWdoJ1xuICAgICAgICAgICAgOiAnRnkgdG9vIGxvdydcbiAgICAgICAgICA6ICdGeSBhY2N1cmF0ZSc7XG4gICAgICB0aGlzLnNob3dUb2FzdChgVmVjdG9yIG1pc21hdGNoICgtMTUgQVApOiAke2hpbnRYfSwgJHtoaW50WX0uIENoZWNrIGNvcy9zaW4oXHUwM0I4KS5gLCAnZXJyb3InKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFNUQUdFIDI6IEZSRUlHSFQgTE9BRCAmIFNBRkVUWSBGQUNUT1IgVkVSSUZJQ0FUSU9OICsgQlVER0VUIENVVFxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgcmVuZGVyU3RhZ2UyRG9zc2llcigpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5nZXRTZWxlY3RlZFN0cnV0KCk7XG4gICAgY29uc3QgdmVyaWZpZWRDb3VudCA9IHRoaXMuc3RydXRzLmZpbHRlcigoc3QpID0+IHN0LnZlcmlmaWVkKS5sZW5ndGg7XG4gICAgY29uc3QgY2FuQWZmb3JkU2NhbiA9IHRoaXMuYnVkZ2V0ID49IFVMVFJBU09OSUNfU0NBTl9DT1NUO1xuXG4gICAgdGhpcy5kb3NzaWVyUGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItaGVhZGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkb3NzaWVyLWtpY2tlclwiPlNUQUdFIDIgT0YgMyBcdTAwQjcgRlJFSUdIVCAmYW1wOyBTQUZFVFkgQVVESVQgKCR7dmVyaWZpZWRDb3VudH0vNCk8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItdGl0bGVcIj4ke3MuY29kZX06ICR7cy5uYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1zdWJcIj5TYWZlIGNpdmljIGNvZGUgcmVxdWlyZXMgU2FmZXR5IEZhY3RvciBTRiA9IFlpZWxkIC8gTG9hZCBcdTIyNjUgMS41MC48L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXIta2lja2VyXCI+MS4gSEVBVlkgRlJFSUdIVCBMT0FEIFRFU1Q8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRydWNrLWxpc3RcIj5cbiAgICAgICAgICAke0ZSRUlHSFRfVFJVQ0tTLm1hcChcbiAgICAgICAgICAgICh0KSA9PiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRydWNrLWJ0blwiIGRhdGEtdHJ1Y2s9XCIke3QuaWR9XCIgJHt0aGlzLnRydWNrUHJvZ3Jlc3MgPj0gMCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgPHN0cm9uZz4ke3QubmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICA8c21hbGw+JHt0LmRlc2NyaXB0aW9ufTwvc21hbGw+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRydWNrLWNvc3RcIj4ke3QuY29zdCA9PT0gMCA/ICdGUkVFJyA6ICckJyArIHQuY29zdC50b0xvY2FsZVN0cmluZygpfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXIta2lja2VyXCI+Mi4gREVGRVJSRUQgTUFJTlRFTkFOQ0UgTEVER0VSICgke3MuY29kZX0pPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkF4aWFsIFN0cmVzcyBUeXBlPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCIke3MuYXhpYWxUeXBlID09PSAnY29tcHJlc3Npb24nID8gJ3RleHQtZGFuZ2VyJyA6ICcnfVwiPiR7cy5heGlhbFR5cGUudG9VcHBlckNhc2UoKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcm93XCI+PHNwYW4+TGFzdCBGdWxsIEluc3BlY3Rpb248L3NwYW4+PHN0cm9uZyBjbGFzcz1cIiR7cy55ZWFyc0RlZmVycmVkID49IDEwID8gJ3RleHQtZGFuZ2VyJyA6ICd0ZXh0LXN1Y2Nlc3MnfVwiPiR7cy5sYXN0SW5zcGVjdGlvblllYXJ9ICgke3MueWVhcnNEZWZlcnJlZH0geXJzIGFnbyk8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcm93XCI+PHNwYW4+UGVhayA0OFQgRnJlaWdodCBMb2FkPC9zcGFuPjxzdHJvbmc+JHtzLnBlYWtGcmVpZ2h0TG9hZEtOfSBrTjwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj48c3Bhbj5Ob21pbmFsIFN0ZWVsIFlpZWxkPC9zcGFuPjxzdHJvbmc+JHtzLm5vbWluYWxZaWVsZEtOfSBrTjwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiNjYmQ1ZTE7bGluZS1oZWlnaHQ6MS4zNTttYXJnaW4tdG9wOjJweDtcIj5cbiAgICAgICAgICBGaWVsZCBOb3RlOiAke3MuY29ycm9zaW9uTm90ZX1cbiAgICAgICAgPC9wPlxuXG4gICAgICAgICR7XG4gICAgICAgICAgcy5zY2FubmVkIHx8IHMudmVyaWZpZWRcbiAgICAgICAgICAgID8gYDxkaXYgc3R5bGU9XCJib3JkZXItdG9wOjFweCBzb2xpZCByZ2JhKDE0OCwxNjMsMTg0LDAuMik7cGFkZGluZy10b3A6NnB4O21hcmdpbi10b3A6MnB4O1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkFjdHVhbCBSZW1haW5pbmcgWWllbGQ8L3NwYW4+PHN0cm9uZz4ke3MuYWN0dWFsWWllbGRLTn0ga048L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPk1lYXN1cmVkIFNhZmV0eSBGYWN0b3I8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3Ryb25nIGNsYXNzPVwiJHtzLmlzQ3JpdGljYWwgPyAndGV4dC1kYW5nZXInIDogJ3RleHQtc3VjY2Vzcyd9XCI+JHtzLnRydWVTYWZldHlGYWN0b3IudG9GaXhlZCgyKX0gKCR7cy5pc0NyaXRpY2FsID8gJ0NSSVRJQ0FMIDwgMS41JyA6ICdTQUZFIFx1MjI2NSAxLjUnfSk8L3N0cm9uZz5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgOiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tc2Nhbi1zdHJ1dFwiICR7Y2FuQWZmb3JkU2NhbiA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgICAgICAgVUxUUkFTT05JQyBDUkFDSyBTQ0FOICgkJHtVTFRSQVNPTklDX1NDQU5fQ09TVC50b0xvY2FsZVN0cmluZygpfSlcbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgIWNhbkFmZm9yZFNjYW5cbiAgICAgICAgICAgICAgICAgID8gYDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6I2ZiYmYyNDtmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO1wiPkluc3VmZmljaWVudCBmdW5kcyBcdTIwMTQgY2xhc3NpZnkgdXNpbmcgTWFpbnRlbmFuY2UgTGVkZ2VyICZhbXA7IEhlYXRtYXAhPC9zcGFuPmBcbiAgICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgICAgfWBcbiAgICAgICAgfVxuICAgICAgPC9kaXY+XG5cbiAgICAgICR7XG4gICAgICAgIHMudmVyaWZpZWRcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIiBzdHlsZT1cImJvcmRlci1jb2xvcjoke3MuaXNDcml0aWNhbCA/ICdyZ2JhKDI0NCw2Myw5NCwwLjYpJyA6ICdyZ2JhKDUyLDIxMSwxNTMsMC42KSd9XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuPkFVRElUIENMQVNTSUZJQ0FUSU9OPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCIke3MuaXNDcml0aWNhbCA/ICd0ZXh0LWRhbmdlcicgOiAndGV4dC1zdWNjZXNzJ31cIj4ke3MuaXNDcml0aWNhbCA/ICdGTEFHR0VEIENSSVRJQ0FMJyA6ICdDRVJUSUZJRUQgU0FGRSd9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJjYXJkLWJveFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1raWNrZXJcIj4zLiBDTEFTU0lGWSAke3MuY29kZX0gRk9SIENPVU5DSUwgTEVER0VSPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJidG4tcm93XCI+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc3VjY2Vzc1wiIGlkPVwiYnRuLW1hcmstc2FmZVwiPlBBU1MgKFNGIFx1MjI2NSAxLjUpPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tZGFuZ2VyXCIgaWQ9XCJidG4tbWFyay1jcml0XCI+RkxBRyBDUklUSUNBTDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgIH1cblxuICAgICAgJHtcbiAgICAgICAgdmVyaWZpZWRDb3VudCA9PT0gdGhpcy5zdHJ1dHMubGVuZ3RoXG4gICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXRvLXN0YWdlM1wiPkNPTlZFTkUgQ0lUWSBDT1VOQ0lMIEhFQVJJTkcgXHUyMTkyPC9idXR0b24+YFxuICAgICAgICAgIDogJydcbiAgICAgIH1cbiAgICBgO1xuXG4gICAgdGhpcy5kb3NzaWVyUGFuZWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXRydWNrXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0cnVja0lkID0gYnRuLmRhdGFzZXQudHJ1Y2s7XG4gICAgICAgIGlmICh0cnVja0lkKSB0aGlzLmxhdW5jaEZyZWlnaHRUcnVjayh0cnVja0lkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zY2FuLXN0cnV0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FuU3RydXQocyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hcmstc2FmZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xhc3NpZnlTdHJ1dChzLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hcmstY3JpdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xhc3NpZnlTdHJ1dChzLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG8tc3RhZ2UzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2dhdmVsJywgMC44KTtcbiAgICAgIHRoaXMuc3RhZ2UgPSAzO1xuICAgICAgdGhpcy5oZWFyaW5nSW5kZXggPSAwO1xuICAgICAgdGhpcy5oZWFyaW5nRmVlZGJhY2sgPSAnJztcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJRdWlja0JhcigpO1xuICAgICAgdGhpcy5yZW5kZXJEb3NzaWVyKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnU3RhZ2UgMzogVGVzdGlmeSBiZWZvcmUgdGhlIENpdmljIFNhZmV0eSBQYW5lbCB1c2luZyB5b3VyIGF1ZGl0IGRhdGEuJywgJ2luZm8nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF1bmNoRnJlaWdodFRydWNrKHRydWNrSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNwZWMgPSBGUkVJR0hUX1RSVUNLUy5maW5kKCh0KSA9PiB0LmlkID09PSB0cnVja0lkKTtcbiAgICBpZiAoIXNwZWMpIHJldHVybjtcbiAgICBpZiAodGhpcy5idWRnZXQgPCBzcGVjLmNvc3QpIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ0luc3VmZmljaWVudCBidWRnZXQgZm9yIHRoYXQgZnJlaWdodCBjbG9zdXJlIHRlc3QuJywgJ2Vycm9yJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYnVkZ2V0IC09IHNwZWMuY29zdDtcbiAgICB0aGlzLmFjdGl2ZVRydWNrSWQgPSBzcGVjLmlkO1xuICAgIHRoaXMudHJ1Y2tMb2FkTXVsdGlwbGllciA9IHNwZWMubG9hZE11bHRpcGxpZXI7XG4gICAgdGhpcy50cnVja1Byb2dyZXNzID0gLTAuMjtcbiAgICB0aGlzLnNob3dIZWF0bWFwID0gdHJ1ZTtcbiAgICB0aGlzLmJ0bkhlYXRtYXAuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3RydWNrJywgMC44KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICB0aGlzLnNob3dUb2FzdChgJHtzcGVjLm5hbWV9IGNyb3NzaW5nIHNwYW4gXHUyMDE0IG9ic2VydmUgcmVkIGNvbXByZXNzaW9uIHNwaWtlcyBvbiBTMSAmIFM0IWAsICdpbmZvJyk7XG4gIH1cblxuICBwcml2YXRlIHNjYW5TdHJ1dChzOiBTdHJ1dERhdGEpOiB2b2lkIHtcbiAgICBpZiAocy5zY2FubmVkIHx8IHRoaXMuYnVkZ2V0IDwgVUxUUkFTT05JQ19TQ0FOX0NPU1QpIHJldHVybjtcbiAgICB0aGlzLmJ1ZGdldCAtPSBVTFRSQVNPTklDX1NDQU5fQ09TVDtcbiAgICBzLnNjYW5uZWQgPSB0cnVlO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KHMuaXNDcml0aWNhbCA/ICdhbGFybScgOiAnbG9jaycsIDAuNzUpO1xuICAgIGlmIChzLmlzQ3JpdGljYWwpIHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3Mocy5pZCwgJyNmNDNmNWUnLCAxNik7XG4gICAgICB0aGlzLnNob3dUb2FzdChgJHtzLmNvZGV9IFNDQU4gQUxFUlQ6IFJlbWFpbmluZyB5aWVsZCAke3MuYWN0dWFsWWllbGRLTn0ga04gXHUyMTkyIFNGICR7cy50cnVlU2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9IChDUklUSUNBTCkhYCwgJ2Vycm9yJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3Mocy5pZCwgJyMzOGJkZjgnLCAxMik7XG4gICAgICB0aGlzLnNob3dUb2FzdChgJHtzLmNvZGV9IFNjYW4gQ2xlYXI6IFNGICR7cy50cnVlU2FmZXR5RmFjdG9yLnRvRml4ZWQoMil9IG1lZXRzIDEuNTAgY29kZS5gLCAnc3VjY2VzcycpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICB0aGlzLm1heWJlVHJpZ2dlckJ1ZGdldEN1dCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGFzc2lmeVN0cnV0KHM6IFN0cnV0RGF0YSwgZmxhZ2dlZENyaXRpY2FsOiBib29sZWFuKTogdm9pZCB7XG4gICAgcy52ZXJpZmllZCA9IHRydWU7XG4gICAgcy5wbGF5ZXJGbGFnZ2VkQ3JpdGljYWwgPSBmbGFnZ2VkQ3JpdGljYWw7XG4gICAgaWYgKGZsYWdnZWRDcml0aWNhbCA9PT0gcy5pc0NyaXRpY2FsKSB7XG4gICAgICB0aGlzLmF1ZGl0UG9pbnRzID0gTWF0aC5taW4oMTIwLCB0aGlzLmF1ZGl0UG9pbnRzICsgNSk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnbG9jaycsIDAuNzUpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGAke3MuY29kZX0gQXVkaXQgQ29uZmlybWVkICgke3MuaXNDcml0aWNhbCA/ICdDUklUSUNBTCcgOiAnU0FGRSd9LCBTRiAke3MudHJ1ZVNhZmV0eUZhY3Rvci50b0ZpeGVkKDIpfSkuYCxcbiAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFwcGx5QXVkaXRQZW5hbHR5KDIwKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICBgTWlzY2xhc3NpZmllZCAke3MuY29kZX0gKC0yMCBBUCkhIFRydWUgU0YgaXMgJHtzLnRydWVTYWZldHlGYWN0b3IudG9GaXhlZCgyKX0gKCR7cy5pc0NyaXRpY2FsID8gJ0NSSVRJQ0FMJyA6ICdTQUZFJ30pLmAsXG4gICAgICAgICdlcnJvcidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dCA9IHRoaXMuc3RydXRzLmZpbmQoKHN0KSA9PiAhc3QudmVyaWZpZWQpO1xuICAgIGlmIChuZXh0KSB0aGlzLnNlbGVjdGVkU3RydXRJZCA9IG5leHQuaWQ7XG5cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnJlbmRlclF1aWNrQmFyKCk7XG4gICAgdGhpcy5yZW5kZXJEb3NzaWVyKCk7XG4gICAgdGhpcy5tYXliZVRyaWdnZXJCdWRnZXRDdXQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyQnVkZ2V0Q3V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJ1ZGdldEN1dFRyaWdnZXJlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLnN0cnV0cy5maWx0ZXIoKHMpID0+IHMuc2Nhbm5lZCB8fCBzLnZlcmlmaWVkKS5sZW5ndGg7XG4gICAgaWYgKHByb2dyZXNzID49IDIgJiYgdGhpcy5zdHJ1dHMuc29tZSgocykgPT4gIXMudmVyaWZpZWQpKSB7XG4gICAgICB0aGlzLmJ1ZGdldEN1dFRyaWdnZXJlZCA9IHRydWU7XG4gICAgICBjb25zdCBwcmV2ID0gdGhpcy5idWRnZXQ7XG4gICAgICB0aGlzLmJ1ZGdldCA9IE1hdGguZmxvb3IodGhpcy5idWRnZXQgKiAwLjUgLyAxMDAwKSAqIDEwMDA7XG4gICAgICB0aGlzLmJ1ZGdldEN1dE1vZGFsT3BlbiA9IHRydWU7XG4gICAgICB0aGlzLm11c3RFbCgnY3V0LXByZXYnKS50ZXh0Q29udGVudCA9IGAkJHtwcmV2LnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICAgIHRoaXMubXVzdEVsKCdjdXQtbmV4dCcpLnRleHRDb250ZW50ID0gYCQke3RoaXMuYnVkZ2V0LnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICAgIHRoaXMuYnVkZ2V0Q3V0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnYWxhcm0nLCAwLjg1KTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU1RBR0UgMzogQ0lUWSBDT1VOQ0lMIEJVREdFVCBIRUFSSU5HICYgUkVUUk9GSVRcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHJlbmRlclN0YWdlM0Rvc3NpZXIoKTogdm9pZCB7XG4gICAgY29uc3QgcSA9IEhFQVJJTkdfUVVFU1RJT05TW3RoaXMuaGVhcmluZ0luZGV4XTtcbiAgICBpZiAoIXEpIHJldHVybjtcblxuICAgIHRoaXMuZG9zc2llclBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJkb3NzaWVyLWhlYWRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1raWNrZXJcIj5TVEFHRSAzIE9GIDMgXHUwMEI3IENPVU5DSUwgVEVTVElNT05ZICgke3RoaXMuaGVhcmluZ0luZGV4ICsgMX0vJHtIRUFSSU5HX1FVRVNUSU9OUy5sZW5ndGh9KTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci10aXRsZVwiPkNpdmljIFNhZmV0eSBQYW5lbCBIZWFyaW5nPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzcGVha2VyLWJhclwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY291bmNpbF9jaGFpcl9wb3J0cmFpdC5wbmdcIiBhbHQ9XCIke3Euc3BlYWtlcn1cIiBjbGFzcz1cInNwZWFrZXItcG9ydHJhaXRcIiAvPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiZm9udC1zaXplOjE0cHg7XCI+JHtxLnNwZWFrZXJ9PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6dmFyKC0tYW1iZXIpO2ZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7XCI+JHtxLnJvbGV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImhlYXJpbmctcHJvbXB0XCI+XHUyMDFDJHtxLnByb21wdH1cdTIwMUQ8L3A+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtcbiAgICAgICAgdGhpcy5oZWFyaW5nRmVlZGJhY2tcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIiBzdHlsZT1cImJvcmRlci1jb2xvcjoke3RoaXMuaGVhcmluZ0ZlZWRiYWNrT2sgPyAndmFyKC0tZ3JlZW4pJyA6ICd2YXIoLS1yZWQpJ307XCI+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTIuNXB4O2xpbmUtaGVpZ2h0OjEuNDtjb2xvcjoke3RoaXMuaGVhcmluZ0ZlZWRiYWNrT2sgPyAnI2E3ZjNkMCcgOiAnI2ZlY2RkMyd9O1wiPlxuICAgICAgICAgICAgICAgICR7dGhpcy5oZWFyaW5nRmVlZGJhY2t9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgIDogJydcbiAgICAgIH1cblxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjdweDtcIj5cbiAgICAgICAgJHtxLmNob2ljZXNcbiAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgKGMpID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtY2hvaWNlPVwiJHtjLmlkfVwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPiR7Yy5sYWJlbH08L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+JHtjLmRldGFpbH08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgKVxuICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXIta2lja2VyXCI+QVRUQUNIRUQgQVVESVQgTEVER0VSIChFVklERU5DRSk8L2Rpdj5cbiAgICAgICAgPHRhYmxlIGNsYXNzPVwibGVkZ2VyLW1pbmlcIj5cbiAgICAgICAgICA8dGhlYWQ+XG4gICAgICAgICAgICA8dHI+PHRoPlNUUlVUPC90aD48dGg+TE9BRDwvdGg+PHRoPlRZUEU8L3RoPjx0aD5TRjwvdGg+PHRoPlNUQVRVUzwvdGg+PC90cj5cbiAgICAgICAgICA8L3RoZWFkPlxuICAgICAgICAgIDx0Ym9keT5cbiAgICAgICAgICAgICR7dGhpcy5zdHJ1dHNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAocykgPT4gYFxuICAgICAgICAgICAgICAgIDx0cj5cbiAgICAgICAgICAgICAgICAgIDx0ZD48c3Ryb25nPiR7cy5jb2RlfTwvc3Ryb25nPjwvdGQ+XG4gICAgICAgICAgICAgICAgICA8dGQ+JHtzLmxvYWRLTn1rTjwvdGQ+XG4gICAgICAgICAgICAgICAgICA8dGQ+JHtzLmF4aWFsVHlwZSA9PT0gJ2NvbXByZXNzaW9uJyA/ICdDT01QJyA6ICdURU5TJ308L3RkPlxuICAgICAgICAgICAgICAgICAgPHRkIGNsYXNzPVwiJHtzLmlzQ3JpdGljYWwgPyAndGV4dC1kYW5nZXInIDogJ3RleHQtc3VjY2Vzcyd9XCI+JHtzLnRydWVTYWZldHlGYWN0b3IudG9GaXhlZCgyKX08L3RkPlxuICAgICAgICAgICAgICAgICAgPHRkIGNsYXNzPVwiJHtzLmlzQ3JpdGljYWwgPyAndGV4dC1kYW5nZXInIDogJ3RleHQtc3VjY2Vzcyd9XCI+JHtzLmlzQ3JpdGljYWwgPyAnQ1JJVCcgOiAnU0FGRSd9PC90ZD5cbiAgICAgICAgICAgICAgICA8L3RyPmBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC90Ym9keT5cbiAgICAgICAgPC90YWJsZT5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmRvc3NpZXJQYW5lbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2hvaWNlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjaG9pY2VJZCA9IGJ0bi5kYXRhc2V0LmNob2ljZTtcbiAgICAgICAgY29uc3QgY2hvaWNlID0gcS5jaG9pY2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNob2ljZUlkKTtcbiAgICAgICAgaWYgKCFjaG9pY2UpIHJldHVybjtcbiAgICAgICAgdGhpcy5zdWJtaXRIZWFyaW5nQW5zd2VyKGNob2ljZS5pc0NvcnJlY3QsIGNob2ljZS5mZWVkYmFjayk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0SGVhcmluZ0Fuc3dlcihpc0NvcnJlY3Q6IGJvb2xlYW4sIGZlZWRiYWNrOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmhlYXJpbmdGZWVkYmFjayA9IGZlZWRiYWNrO1xuICAgIHRoaXMuaGVhcmluZ0ZlZWRiYWNrT2sgPSBpc0NvcnJlY3Q7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmhlYXJpbmdQYXNzZWRDb3VudCsrO1xuICAgICAgdGhpcy5hdWRpdFBvaW50cyA9IE1hdGgubWluKDEyMCwgdGhpcy5hdWRpdFBvaW50cyArIDEwKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdnYXZlbCcsIDAuODUpO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG5cbiAgICAgIGlmICh0aGlzLmhlYXJpbmdJbmRleCArIDEgPCBIRUFSSU5HX1FVRVNUSU9OUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5oZWFyaW5nSW5kZXgrKztcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ1Rlc3RpbW9ueSBhY2NlcHRlZCBieSBDaXZpYyBTYWZldHkgUGFuZWwgKCsxMCBBUCkuJywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJEb3NzaWVyKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmJlZ2luUmV0cm9maXRTZXF1ZW5jZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFwcGx5QXVkaXRQZW5hbHR5KDIwKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdDb3VuY2lsIGNoYWxsZW5nZSBmYWlsZWQgKC0yMCBBUCkuIENpdGUgeW91ciBhdWRpdCBsZWRnZXIhJywgJ2Vycm9yJyk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnJlbmRlckRvc3NpZXIoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luUmV0cm9maXRTZXF1ZW5jZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdyZXRyb2ZpdHRpbmcnO1xuICAgIHRoaXMucmV0cm9maXRQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy50cnVja1Byb2dyZXNzID0gLTAuMjI7XG4gICAgdGhpcy50cnVja0xvYWRNdWx0aXBsaWVyID0gMS4wO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdyZXRyb2ZpdCcsIDAuOSk7XG4gICAgdGhpcy5yZW5kZXJlci5zcGF3blNwYXJrcygnUzEnLCAnIzM0ZDM5OScsIDI2KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNwYXduU3BhcmtzKCdTNCcsICcjMzRkMzk5JywgMjYpO1xuICAgIHRoaXMuc2hvd1RvYXN0KCdGVU5ESU5HIEFQUFJPVkVEISBJbnN0YWxsaW5nIEdyYWRlLTUwIFN0ZWVsIFJldHJvZml0IG9uIFMxICYgUzQuLi4nLCAnc3VjY2VzcycpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuZG9zc2llclBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJkb3NzaWVyLWhlYWRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1raWNrZXJcIj5SRVRST0ZJVCBJTiBQUk9HUkVTUzwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci10aXRsZVwiPkdyYWRlLTUwIFN0ZWVsIFNwYW4gVXBncmFkZTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9zc2llci1zdWJcIj5SZXBsYWNpbmcgZmF0aWd1ZWQgZW5kLXBvcnRhbCBzdHJ1dHMgUzEgJmFtcDsgUzQgYW5kIGNlcnRpZnlpbmcgZnJlaWdodCBjbGVhcmFuY2UuLi48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCIgc3R5bGU9XCJib3JkZXItY29sb3I6IHZhcigtLWdyZWVuKTtcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcm93XCI+PHNwYW4+Qm9uZCBBdXRob3JpemVkPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJ0ZXh0LXN1Y2Nlc3NcIj4kMyw4MDAsMDAwPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPlRhcmdldCBTYWZldHkgRmFjdG9yPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJ0ZXh0LXN1Y2Nlc3NcIj4yLjQ1IChDRVJUSUZJRUQpPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkluc3BlY3Rpb24gQ292ZW5hbnQ8L3NwYW4+PHN0cm9uZz5Bbm51YWwgUmluZy1GZW5jZWQ8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5QXVkaXRQZW5hbHR5KHBvaW50czogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpdFBvaW50cyA9IE1hdGgubWF4KDAsIHRoaXMuYXVkaXRQb2ludHMgLSBwb2ludHMpO1xuICAgIHRoaXMuZXJyb3JTaGFrZSA9IDEuMDtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnZXJyb3InLCAwLjg1KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNwYXduU3BhcmtzKHRoaXMuc2VsZWN0ZWRTdHJ1dElkLCAnI2Y0M2Y1ZScsIDE0KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcblxuICAgIGlmICh0aGlzLmF1ZGl0UG9pbnRzIDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdhbGFybScsIDAuOSk7XG4gICAgdGhpcy5tdXN0RWwoJ2VuZC1zdGFtcCcpLnRleHRDb250ZW50ID0gJ0lOUVVJUlkgVEVSTUlOQVRFRCAvLyBTVFJVQ1RVUkFMIEZBSUxVUkUnO1xuICAgIHRoaXMubXVzdEVsKCdlbmQtdGl0bGUnKS50ZXh0Q29udGVudCA9ICdBVURJVCBGQUlMRUQnO1xuICAgIHRoaXMubXVzdEVsKCdlbmQtc3VtbWFyeScpLnRleHRDb250ZW50ID1cbiAgICAgICdSZXBlYXRlZCBjYWxjdWxhdGlvbiBhbmQgdGVzdGltb255IGVycm9ycyBlcm9kZWQgQ291bmNpbCBjb25maWRlbmNlLiBXaXRob3V0IGVtZXJnZW5jeSByZXRyb2ZpdCBmdW5kaW5nLCB0aGUgTWlsbGJyb29rIFJpdmVyIFRydXNzIHN1ZmZlcmVkIGNyaXRpY2FsIGd1c3NldCBmYWlsdXJlIHVuZGVyIGhlYXZ5IGZyZWlnaHQuJztcbiAgICB0aGlzLm11c3RFbCgnZW5kLXN0YXRzJykuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+QVVESVQgUE9JTlRTPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJ0ZXh0LWRhbmdlclwiPjAgQVA8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJlbmQtc3RhdFwiPjxzcGFuPlNUQUdFIFJFQUNIRUQ8L3NwYW4+PHN0cm9uZz4ke3RoaXMuc3RhZ2V9IC8gMzwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+U0FGRVRZIEZBQ1RPUjwvc3Bhbj48c3Ryb25nIGNsYXNzPVwidGV4dC1kYW5nZXJcIj4wLjg0IEZBSUw8L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJWaWN0b3J5KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cnV0cykgcy5yZXRyb2ZpdHRlZCA9IHRydWU7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgY29uc3QgZ3JhZGUgPSB0aGlzLmF1ZGl0UG9pbnRzID49IDEwMCA/ICdTJyA6IHRoaXMuYXVkaXRQb2ludHMgPj0gODAgPyAnQScgOiAnQic7XG5cbiAgICB0aGlzLm11c3RFbCgnZW5kLXN0YW1wJykudGV4dENvbnRlbnQgPSAnQ0lWSUMgU0FGRVRZIEJPQVJEIC8vIFJFVFJPRklUIENFUlRJRklFRCc7XG4gICAgdGhpcy5tdXN0RWwoJ2VuZC10aXRsZScpLnRleHRDb250ZW50ID0gJ0JSSURHRSBSRVRST0ZJVFRFRCAmIEZVTkRFRCc7XG4gICAgdGhpcy5tdXN0RWwoJ2VuZC1zdW1tYXJ5JykudGV4dENvbnRlbnQgPVxuICAgICAgJ1lvdXIgdHJpZ29ub21ldHJpYyB2ZWN0b3IgcmVjb25zdHJ1Y3Rpb24gYW5kIGRpc2NpcGxpbmVkIGJ1ZGdldCBhdWRpdCBzZWN1cmVkICQzLjhNIGZvciBHcmFkZS01MCBzdGVlbCByZXRyb2ZpdHMgb24gUzEgYW5kIFM0LiBUaGUgTWlsbGJyb29rIFJpdmVyIFRydXNzIGlzIG5vdyBjZXJ0aWZpZWQgc2FmZSBmb3IgNTAteWVhciBoZWF2eSBmcmVpZ2h0IHNlcnZpY2UuJztcbiAgICB0aGlzLm11c3RFbCgnZW5kLXN0YXRzJykuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+RklOQUwgR1JBREU8L3NwYW4+PHN0cm9uZyBjbGFzcz1cInRleHQtc3VjY2Vzc1wiPiR7Z3JhZGV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZW5kLXN0YXRcIj48c3Bhbj5BVURJVCBQT0lOVFM8L3NwYW4+PHN0cm9uZz4ke3RoaXMuYXVkaXRQb2ludHN9IEFQPC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZW5kLXN0YXRcIj48c3Bhbj5TQUZFVFkgRkFDVE9SPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJ0ZXh0LXN1Y2Nlc3NcIj4yLjQ1IFNBRkU8L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFNJTVVMQVRJT04gU1RFUCAmIE1BSU4gTE9PUFxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMuZXJyb3JTaGFrZSA+IDApIHtcbiAgICAgIHRoaXMuZXJyb3JTaGFrZSA9IE1hdGgubWF4KDAsIHRoaXMuZXJyb3JTaGFrZSAtIGNsYW1wZWREdCAqIDIuOCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5icmlkZ2VUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGcmVpZ2h0IHRydWNrIGNyb3NzaW5nIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnRydWNrUHJvZ3Jlc3MgPj0gLTAuMjUgJiYgdGhpcy50cnVja1Byb2dyZXNzIDw9IDEuMjUpIHtcbiAgICAgIHRoaXMudHJ1Y2tQcm9ncmVzcyArPSBjbGFtcGVkRHQgKiAwLjI4O1xuICAgICAgLy8gVHJpZ2dlciBzdWJ0bGUgd2FybmluZyBzcGFya3Mgd2hlbiBjcm9zc2luZyB1bi1yZXRyb2ZpdHRlZCBjcml0aWNhbCBzdHJ1dHNcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucmV0cm9maXRQcm9ncmVzcyA8IDAuNSkge1xuICAgICAgICBpZiAoTWF0aC5hYnModGhpcy50cnVja1Byb2dyZXNzIC0gMC4xNCkgPCAwLjAxNSkge1xuICAgICAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3MoJ1MxJywgJyNmNDNmNWUnLCAxMCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKE1hdGguYWJzKHRoaXMudHJ1Y2tQcm9ncmVzcyAtIDAuODYpIDwgMC4wMTUpIHtcbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLnNwYXduU3BhcmtzKCdTNCcsICcjZjQzZjVlJywgMTApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50cnVja1Byb2dyZXNzID4gMS4yNSkge1xuICAgICAgICB0aGlzLnRydWNrUHJvZ3Jlc3MgPSAtMTtcbiAgICAgICAgdGhpcy5hY3RpdmVUcnVja0lkID0gbnVsbDtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zdGFnZSA9PT0gMikge1xuICAgICAgICAgIHRoaXMucmVuZGVyRG9zc2llcigpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmV0cm9maXQgdmlzdWFsIHVwZ3JhZGUgc2VxdWVuY2VcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdyZXRyb2ZpdHRpbmcnKSB7XG4gICAgICB0aGlzLnJldHJvZml0UHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLnJldHJvZml0UHJvZ3Jlc3MgKyBjbGFtcGVkRHQgKiAwLjM0KTtcbiAgICAgIGlmICh0aGlzLnJldHJvZml0UHJvZ3Jlc3MgPj0gMC40ICYmICF0aGlzLnN0cnV0c1swXS5yZXRyb2ZpdHRlZCkge1xuICAgICAgICB0aGlzLnN0cnV0c1swXS5yZXRyb2ZpdHRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3MoJ1MxJywgJyMzNGQzOTknLCAyNCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5yZXRyb2ZpdFByb2dyZXNzID49IDAuNjUgJiYgIXRoaXMuc3RydXRzWzNdLnJldHJvZml0dGVkKSB7XG4gICAgICAgIHRoaXMuc3RydXRzWzNdLnJldHJvZml0dGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3blNwYXJrcygnUzQnLCAnIzM0ZDM5OScsIDI0KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnJldHJvZml0UHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJWaWN0b3J5KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJlci51cGRhdGVTcGFya3MoY2xhbXBlZER0KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlLFxuICAgICAgc3RydXRzOiB0aGlzLnN0cnV0cyxcbiAgICAgIHNlbGVjdGVkU3RydXRJZDogdGhpcy5zZWxlY3RlZFN0cnV0SWQsXG4gICAgICBzaG93SGVhdG1hcDogdGhpcy5zaG93SGVhdG1hcCxcbiAgICAgIHNob3dWZWN0b3JzOiB0aGlzLnNob3dWZWN0b3JzLFxuICAgICAgdHJ1Y2tQcm9ncmVzczogdGhpcy50cnVja1Byb2dyZXNzLFxuICAgICAgdHJ1Y2tMb2FkTXVsdGlwbGllcjogdGhpcy50cnVja0xvYWRNdWx0aXBsaWVyLFxuICAgICAgcmV0cm9maXRQcm9ncmVzczogdGhpcy5yZXRyb2ZpdFByb2dyZXNzLFxuICAgICAgZXJyb3JTaGFrZTogdGhpcy5lcnJvclNoYWtlLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwO1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBub3c7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGFuY2hvciA9IHRoaXMucmVuZGVyZXIuZ2V0U2VsZWN0ZWRTdHJ1dEFuY2hvcih0aGlzLnNlbGVjdGVkU3RydXRJZCwgdGhpcy5zdHJ1dHMpO1xuICAgIGNvbnN0IG1hcHBlZFNjcmVlbiA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknID8gJ2dhbWVvdmVyJyA6IHRoaXMuc2NyZWVuID09PSAncmV0cm9maXR0aW5nJyA/ICdwbGF5aW5nJyA6IHRoaXMuc2NyZWVuO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IG1hcHBlZFNjcmVlbixcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlLFxuICAgICAgc2NvcmU6IHRoaXMuYXVkaXRQb2ludHMsXG4gICAgICBhdWRpdFBvaW50czogdGhpcy5hdWRpdFBvaW50cyxcbiAgICAgIG1heEF1ZGl0UG9pbnRzOiAxMjAsXG4gICAgICBidWRnZXQ6IHRoaXMuYnVkZ2V0LFxuICAgICAgYnVkZ2V0Q3V0VHJpZ2dlcmVkOiB0aGlzLmJ1ZGdldEN1dFRyaWdnZXJlZCxcbiAgICAgIHNhZmV0eUZhY3RvcjogdGhpcy5jb21wdXRlQWdncmVnYXRlU2FmZXR5RmFjdG9yKCksXG4gICAgICBzZWxlY3RlZFN0cnV0SWQ6IHRoaXMuc2VsZWN0ZWRTdHJ1dElkLFxuICAgICAgc2hvd0hlYXRtYXA6IHRoaXMuc2hvd0hlYXRtYXAsXG4gICAgICBzaG93VmVjdG9yczogdGhpcy5zaG93VmVjdG9ycyxcbiAgICAgIGhlYXJpbmdJbmRleDogdGhpcy5oZWFyaW5nSW5kZXgsXG4gICAgICBoZWFyaW5nUGFzc2VkQ291bnQ6IHRoaXMuaGVhcmluZ1Bhc3NlZENvdW50LFxuICAgICAgYWN0aXZlVHJ1Y2tJZDogdGhpcy5hY3RpdmVUcnVja0lkLFxuICAgICAgdHJ1Y2tQcm9ncmVzczogdGhpcy50cnVja1Byb2dyZXNzLFxuICAgICAgcmV0cm9maXRQcm9ncmVzczogdGhpcy5yZXRyb2ZpdFByb2dyZXNzLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLmF1ZGl0UG9pbnRzIC8gMjApKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKGFuY2hvci54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZChhbmNob3IueSksXG4gICAgICAgIHNlbGVjdGVkU3RydXQ6IHRoaXMuc2VsZWN0ZWRTdHJ1dElkLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNlbGYubGFzdFJhZlRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEludmVzdGlnYXRpb24oKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3RhcnRJbnZlc3RpZ2F0aW9uKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0U3RydXQoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgICAgICBzZWxmLnNlbGVjdFN0cnV0KGlkKTtcbiAgICAgIH0sXG4gICAgICBzZXRTdGFnZUZvclRlc3Qoc3RhZ2U6IElucXVpcnlTdGFnZSk6IHZvaWQge1xuICAgICAgICBpZiAoc2VsZi5zY3JlZW4gPT09ICd0aXRsZScpIHNlbGYuc3RhcnRJbnZlc3RpZ2F0aW9uKCk7XG4gICAgICAgIHNlbGYuc3RhZ2UgPSBzdGFnZTtcbiAgICAgICAgaWYgKHN0YWdlID49IDIpIHtcbiAgICAgICAgICBmb3IgKGNvbnN0IHMgb2Ygc2VsZi5zdHJ1dHMpIHtcbiAgICAgICAgICAgIHMudmVjdG9yU29sdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHMucGxheWVyRnggPSBzLnRhcmdldEZ4O1xuICAgICAgICAgICAgcy5wbGF5ZXJGeSA9IHMudGFyZ2V0Rnk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChzdGFnZSA+PSAzKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBzIG9mIHNlbGYuc3RydXRzKSB7XG4gICAgICAgICAgICBzLnNjYW5uZWQgPSB0cnVlO1xuICAgICAgICAgICAgcy52ZXJpZmllZCA9IHRydWU7XG4gICAgICAgICAgICBzLnBsYXllckZsYWdnZWRDcml0aWNhbCA9IHMuaXNDcml0aWNhbDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICAgIHNlbGYucmVuZGVyUXVpY2tCYXIoKTtcbiAgICAgICAgc2VsZi5yZW5kZXJEb3NzaWVyKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICB9XG59XG5cbm5ldyBUcnVzc0FuZFRlc3RpbW9ueUdhbWUoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFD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

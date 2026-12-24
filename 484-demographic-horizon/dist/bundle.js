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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_horizon.mp3",
    click: "assets/audio/sfx_click.wav",
    allocate: "assets/audio/sfx_allocate.wav",
    advance: "assets/audio/sfx_advance.wav",
    policy: "assets/audio/sfx_policy.wav",
    alert: "assets/audio/sfx_alert.wav",
    complete: "assets/audio/sfx_complete.wav"
  };
  var GameAudio = class {
    manager;
    unlocked = false;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "demographic_horizon_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        this.manager.unlock();
      }
      if (!this.bgmStarted && !this.manager.isMuted()) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    playClick() {
      if (!this.unlocked) return;
      this.manager.playSfx("click", { volume: 0.45, jitter: 0.05 });
    }
    playAllocate(up) {
      if (!this.unlocked) return;
      this.manager.playSfx("allocate", { volume: 0.5, rate: up ? 1.06 : 0.86, jitter: 0.03 });
    }
    playAdvance() {
      if (!this.unlocked) return;
      this.manager.playSfx("advance", { volume: 0.6 });
    }
    playPolicy() {
      if (!this.unlocked) return;
      this.manager.playSfx("policy", { volume: 0.58 });
    }
    playAlert() {
      if (!this.unlocked) return;
      this.manager.playSfx("alert", { volume: 0.62 });
    }
    playComplete() {
      if (!this.unlocked) return;
      this.manager.playSfx("complete", { volume: 0.65 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && this.unlocked && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/simulation.ts
  var COHORT_LABELS = [
    "0\u20134",
    "5\u20139",
    "10\u201314",
    "15\u201319",
    "20\u201324",
    "25\u201329",
    "30\u201334",
    "35\u201339",
    "40\u201344",
    "45\u201349",
    "50\u201354",
    "55\u201359",
    "60\u201364",
    "65\u201369",
    "70\u201374",
    "75\u201379",
    "80+"
  ];
  var DTM_STAGES = [
    { stage: 1, short: "S1", name: "High Stationary", desc: "High births & deaths; wide base" },
    { stage: 2, short: "S2", name: "Early Expanding", desc: "Deaths fall fast; youth bulge grows" },
    { stage: 3, short: "S3", name: "Late Expanding", desc: "Births decline; working-age boom" },
    { stage: 4, short: "S4", name: "Low Stationary", desc: "Low births & deaths; balanced column" },
    { stage: 5, short: "S5", name: "Declining / Aging", desc: "Ultra-low births; inverted top-heavy" }
  ];
  var POLICY_CATALOG = [
    {
      id: "clean_water",
      title: "Clean Water & Sanitation",
      tag: "Public Health",
      minStage: 1,
      maxStage: 3,
      summary: "Modern municipal waterworks slash childhood mortality and launch Stage 2 growth.",
      impactBadges: ["Deaths -9/1k", "Life Exp +6y", "Youth Surge"],
      effect: { cdrDelta: -9.5, lifeExpDelta: 6 }
    },
    {
      id: "vaccine_rollout",
      title: "National Vaccine Rollout",
      tag: "Public Health",
      minStage: 1,
      maxStage: 3,
      summary: "Nationwide immunization programs dramatically raise survival across all age brackets.",
      impactBadges: ["Deaths -7/1k", "Life Exp +5y", "Health +10%"],
      effect: { cdrDelta: -7, lifeExpDelta: 5, sectorBoost: { sector: "healthcare", percent: 0.1 } }
    },
    {
      id: "girls_education",
      title: "Girls' Secondary Education",
      tag: "Social Reform",
      minStage: 1,
      maxStage: 4,
      summary: "Universal secondary schooling for girls lowers fertility rates and grows future GDP.",
      impactBadges: ["Births -8/1k", "+1 Budget/Decade", "Schools +12%"],
      effect: { cbrDelta: -8, budgetBonus: 1, sectorBoost: { sector: "schools", percent: 0.12 } }
    },
    {
      id: "family_planning",
      title: "Maternal & Family Clinics",
      tag: "Healthcare",
      minStage: 2,
      maxStage: 4,
      summary: "Accessible reproductive healthcare moderates rapid birth booms and stabilizes families.",
      impactBadges: ["Births -7/1k", "Deaths -2/1k", "Health +10%"],
      effect: { cbrDelta: -7, cdrDelta: -2, lifeExpDelta: 2, sectorBoost: { sector: "healthcare", percent: 0.1 } }
    },
    {
      id: "urbanization",
      title: "Urban Transit & Housing",
      tag: "Economy",
      minStage: 2,
      maxStage: 5,
      summary: "Rapid urbanization shifts labor into industry, lowering birth rates and expanding jobs.",
      impactBadges: ["Births -6/1k", "Jobs +18%", "+1 Budget/Decade"],
      effect: { cbrDelta: -6, budgetBonus: 1, sectorBoost: { sector: "jobs", percent: 0.18 } }
    },
    {
      id: "stem_academies",
      title: "STEM & Research Grants",
      tag: "Innovation",
      minStage: 2,
      maxStage: 5,
      summary: "High-tech universities retain domestic talent and shield against skilled worker emigration.",
      impactBadges: ["Brain Drain -55%", "Jobs +14%", "Schools +10%"],
      effect: {
        brainDrainShield: 0.55,
        sectorBoost: { sector: "jobs", percent: 0.14 }
      }
    },
    {
      id: "geriatric_care",
      title: "Geriatric Medicine Network",
      tag: "Longevity",
      minStage: 3,
      maxStage: 5,
      summary: "Advanced eldercare extends healthy life expectancy and expands hospital capacity.",
      impactBadges: ["Life Exp +6y", "Deaths -2/1k", "Health +22%"],
      effect: { lifeExpDelta: 6, cdrDelta: -2, sectorBoost: { sector: "healthcare", percent: 0.22 } }
    },
    {
      id: "automation_pension",
      title: "Automation & Pension Fund",
      tag: "Fiscal Reform",
      minStage: 3,
      maxStage: 5,
      summary: "Productivity gains and sovereign funds sustain retirees as the workforce shrinks.",
      impactBadges: ["Health/Pension +28%", "+2 Budget/Decade"],
      effect: { budgetBonus: 2, sectorBoost: { sector: "healthcare", percent: 0.28 } }
    },
    {
      id: "childcare_grants",
      title: "Universal Childcare Credits",
      tag: "Family Policy",
      minStage: 4,
      maxStage: 5,
      summary: "Subsidized childcare supports young families, gently lifting ultra-low birth rates.",
      impactBadges: ["Births +3.5/1k", "Schools +15%"],
      effect: { cbrDelta: 3.5, sectorBoost: { sector: "schools", percent: 0.15 } }
    },
    {
      id: "skilled_immigration",
      title: "Skilled Talent Compact",
      tag: "Labor Policy",
      minStage: 3,
      maxStage: 5,
      summary: "Welcomes young professionals (ages 20\u201339) to rebalance an aging workforce.",
      impactBadges: ["20\u201339 Cohort +10%", "Jobs +12%"],
      effect: { workingInflowPct: 0.1, sectorBoost: { sector: "jobs", percent: 0.12 } }
    }
  ];
  function groupForCohort(index) {
    if (index <= 2) return "youth";
    if (index <= 12) return "working";
    return "elderly";
  }
  function cloneCohorts(cohorts) {
    return cohorts.map((c) => ({ ...c }));
  }
  function createInitialCohorts() {
    const baseDistribution = [
      1720,
      1450,
      1240,
      1070,
      930,
      810,
      700,
      600,
      510,
      425,
      345,
      270,
      200,
      138,
      86,
      48,
      28
    ];
    return COHORT_LABELS.map((label, index) => {
      const half = baseDistribution[index];
      const maleFactor = index < 4 ? 1.025 : index > 11 ? 0.88 : 1;
      const femaleFactor = index < 4 ? 0.975 : index > 11 ? 1.12 : 1;
      return {
        index,
        label,
        minAge: index * 5,
        maxAge: index === 16 ? 100 : index * 5 + 4,
        group: groupForCohort(index),
        male: Math.round(half * maleFactor),
        female: Math.round(half * femaleFactor)
      };
    });
  }
  function computeGroupTotals(cohorts) {
    let youth = 0;
    let working = 0;
    let elderly = 0;
    for (const c of cohorts) {
      const sum = c.male + c.female;
      if (c.group === "youth") youth += sum;
      else if (c.group === "working") working += sum;
      else elderly += sum;
    }
    return { youth, working, elderly, total: youth + working + elderly };
  }
  function computeDependency(cohorts) {
    const { youth, working, elderly } = computeGroupTotals(cohorts);
    const denom = Math.max(working, 1);
    const y = youth / denom * 100;
    const e = elderly / denom * 100;
    return {
      youth: Math.round(y * 10) / 10,
      elderly: Math.round(e * 10) / 10,
      total: Math.round((y + e) * 10) / 10
    };
  }
  function classifyDtmStage(cbr, cdr, cohorts) {
    const { elderly, total } = computeGroupTotals(cohorts);
    const elderlyShare = elderly / Math.max(total, 1);
    let stage = 1;
    if (cbr >= 26 && cdr >= 23) {
      stage = 1;
    } else if (cbr >= 25) {
      stage = 2;
    } else if (cbr >= 15) {
      stage = 3;
    } else if (cbr >= 10.5 && elderlyShare < 0.21) {
      stage = 4;
    } else {
      stage = 5;
    }
    const info = DTM_STAGES[stage - 1];
    return { stage, name: info.name };
  }
  function stepCohortsFiveYears(cohorts, cbr, cdr, lifeExp) {
    const next = cloneCohorts(cohorts);
    const { total } = computeGroupTotals(cohorts);
    const cdrNorm = Math.max(0, Math.min(1, (cdr - 6) / 30));
    const lifeBonus = Math.max(-0.15, Math.min(0.28, (lifeExp - 55) / 110));
    function survival5y(ageIdx, isFemale) {
      const sexBonus = isFemale ? 0.012 : 0;
      if (ageIdx === 0) return Math.min(0.992, 0.96 - cdrNorm * 0.14 + sexBonus);
      if (ageIdx <= 4) return Math.min(0.996, 0.985 - cdrNorm * 0.055 + sexBonus);
      if (ageIdx <= 9) return Math.min(0.993, 0.978 - cdrNorm * 0.065 + sexBonus);
      if (ageIdx === 10) return Math.min(0.985, 0.955 - cdrNorm * 0.08 + lifeBonus * 0.12 + sexBonus);
      if (ageIdx === 11) return Math.min(0.975, 0.925 - cdrNorm * 0.09 + lifeBonus * 0.2 + sexBonus);
      if (ageIdx === 12) return Math.min(0.96, 0.88 - cdrNorm * 0.1 + lifeBonus * 0.3 + sexBonus);
      if (ageIdx === 13) return Math.min(0.93, 0.81 - cdrNorm * 0.11 + lifeBonus * 0.4 + sexBonus);
      if (ageIdx === 14) return Math.min(0.88, 0.72 - cdrNorm * 0.12 + lifeBonus * 0.48 + sexBonus);
      if (ageIdx === 15) return Math.min(0.8, 0.58 - cdrNorm * 0.12 + lifeBonus * 0.55 + sexBonus);
      return Math.min(0.62, 0.36 - cdrNorm * 0.1 + lifeBonus * 0.52 + sexBonus);
    }
    next[16].male = Math.round(
      cohorts[15].male * survival5y(15, false) + cohorts[16].male * survival5y(16, false)
    );
    next[16].female = Math.round(
      cohorts[15].female * survival5y(15, true) + cohorts[16].female * survival5y(16, true)
    );
    for (let i = 15; i >= 1; i--) {
      next[i].male = Math.round(cohorts[i - 1].male * survival5y(i - 1, false));
      next[i].female = Math.round(cohorts[i - 1].female * survival5y(i - 1, true));
    }
    let fertileWomen = 0;
    for (let i = 3; i <= 8; i++) fertileWomen += cohorts[i].female;
    const fertileShare = fertileWomen / Math.max(total, 1);
    const fertileMultiplier = Math.max(0.62, Math.min(1.38, fertileShare / 0.22));
    const fiveYearBirths = cbr / 1e3 * total * 5 * fertileMultiplier;
    const infantSurv = Math.min(0.99, 0.97 - cdrNorm * 0.12);
    const survivingBirths = fiveYearBirths * infantSurv;
    next[0].male = Math.max(40, Math.round(survivingBirths * 0.51));
    next[0].female = Math.max(40, Math.round(survivingBirths * 0.49));
    return next;
  }
  function driftRatesForNextDecade(cbr, cdr, lifeExp, nextRound) {
    let nextCbr = cbr;
    let nextCdr = cdr;
    let nextLife = lifeExp;
    if (nextRound <= 3) {
      nextCdr = Math.max(7.5, cdr - 5.2);
      nextCbr = Math.max(10, cbr - 1.5);
      nextLife = Math.min(86, lifeExp + 4.2);
    } else if (nextRound <= 6) {
      nextCdr = Math.max(6.8, cdr - 2);
      nextCbr = Math.max(8.5, cbr - 5.2);
      nextLife = Math.min(87, lifeExp + 3.2);
    } else {
      nextCdr = Math.min(12.5, Math.max(7.5, cdr + 0.5));
      nextCbr = Math.max(7.2, cbr - 2.8);
      nextLife = Math.min(89, lifeExp + 2);
    }
    return {
      cbr: Math.round(nextCbr * 10) / 10,
      cdr: Math.round(nextCdr * 10) / 10,
      lifeExp: Math.round(nextLife * 10) / 10
    };
  }
  function projectCohorts(cohorts, cbr, cdr, lifeExp, currentRound, decadesAhead) {
    let simCohorts = cloneCohorts(cohorts);
    let rCbr = cbr;
    let rCdr = cdr;
    let rLife = lifeExp;
    for (let d = 1; d <= decadesAhead; d++) {
      const drifted = driftRatesForNextDecade(rCbr, rCdr, rLife, currentRound + d);
      rCbr = drifted.cbr;
      rCdr = drifted.cdr;
      rLife = drifted.lifeExp;
      simCohorts = stepCohortsFiveYears(simCohorts, rCbr, rCdr, rLife);
      simCohorts = stepCohortsFiveYears(simCohorts, rCbr, rCdr, rLife);
    }
    return simCohorts;
  }
  var CAPACITY_PER_POINT = {
    schools: 1150,
    jobs: 2400,
    healthcare: 650
  };
  function refreshForecastAndSectors(state) {
    const proj10 = projectCohorts(state.cohorts, state.cbr, state.cdr, state.lifeExp, state.round, 1);
    const proj20 = projectCohorts(state.cohorts, state.cbr, state.cdr, state.lifeExp, state.round, 2);
    state.forecast20y = proj20;
    const nowTotals = computeGroupTotals(state.cohorts);
    const t10 = computeGroupTotals(proj10);
    const t20 = computeGroupTotals(proj20);
    state.totalPop = nowTotals.total;
    state.dependency = computeDependency(state.cohorts);
    const stageInfo = classifyDtmStage(state.cbr, state.cdr, state.cohorts);
    state.dtmStage = stageInfo.stage;
    state.dtmStageName = stageInfo.name;
    const map = {
      schools: { now: nowTotals.youth, d10: t10.youth, d20: t20.youth },
      jobs: { now: nowTotals.working, d10: t10.working, d20: t20.working },
      healthcare: { now: nowTotals.elderly, d10: t10.elderly, d20: t20.elderly }
    };
    for (const id of ["schools", "jobs", "healthcare"]) {
      const s = state.sectors[id];
      s.demandNow = map[id].now;
      s.demand10y = map[id].d10;
      s.demand20y = map[id].d20;
      s.utilization = s.demandNow / Math.max(s.capacity, 1);
      s.overloaded = s.utilization > 1.05;
    }
  }
  function createInitialState(bestScore = 0, bestGrade = "\u2014") {
    const cohorts = createInitialCohorts();
    const cbr = 38;
    const cdr = 29.5;
    const lifeExp = 44;
    const totals = computeGroupTotals(cohorts);
    const sectors = {
      schools: {
        id: "schools",
        name: "Schools",
        targetGroup: "youth",
        groupLabel: "Youth 0\u201314",
        capacity: Math.round(totals.youth * 1.12),
        pending10y: 0,
        pending20y: 0,
        allocatedThisRound: 0,
        demandNow: totals.youth,
        demand10y: totals.youth,
        demand20y: totals.youth,
        utilization: 0.89,
        overloaded: false
      },
      jobs: {
        id: "jobs",
        name: "Jobs & Industry",
        targetGroup: "working",
        groupLabel: "Working 15\u201364",
        capacity: Math.round(totals.working * 1.12),
        pending10y: 0,
        pending20y: 0,
        allocatedThisRound: 0,
        demandNow: totals.working,
        demand10y: totals.working,
        demand20y: totals.working,
        utilization: 0.89,
        overloaded: false
      },
      healthcare: {
        id: "healthcare",
        name: "Healthcare & Pensions",
        targetGroup: "elderly",
        groupLabel: "Elderly 65+",
        capacity: Math.round(totals.elderly * 1.25),
        pending10y: 0,
        pending20y: 0,
        allocatedThisRound: 0,
        demandNow: totals.elderly,
        demand10y: totals.elderly,
        demand20y: totals.elderly,
        utilization: 0.8,
        overloaded: false
      }
    };
    const state = {
      screen: "title",
      year: 1950,
      round: 1,
      maxRounds: 10,
      cohorts,
      displayCohorts: cloneCohorts(cohorts),
      forecast20y: cloneCohorts(cohorts),
      cbr,
      cdr,
      lifeExp,
      dtmStage: 1,
      dtmStageName: "High Stationary",
      totalPop: totals.total,
      dependency: computeDependency(cohorts),
      stability: 78,
      score: 0,
      budgetTotal: 10,
      budgetRemaining: 10,
      budgetBonusPermanent: 0,
      brainDrainShield: 0,
      sectors,
      enactedPolicies: [],
      availablePolicies: [],
      activeEvent: null,
      history: [],
      showForecastOverlay: true,
      hoveredCohortIndex: null,
      selectedCohortIndex: null,
      lastRoundReport: "1950 Baseline: Allocate planning points for the next 20-year demographic wave.",
      crisisEnded: false,
      bestScore,
      bestGrade,
      onboardingDismissed: false
    };
    refreshForecastAndSectors(state);
    state.history.push(makeSnapshot(state));
    return state;
  }
  function makeSnapshot(state) {
    return {
      year: state.year,
      round: state.round,
      totalPop: state.totalPop,
      cbr: state.cbr,
      cdr: state.cdr,
      lifeExp: state.lifeExp,
      dtmStage: state.dtmStage,
      stability: state.stability,
      dependency: { ...state.dependency }
    };
  }
  function allocateSector(state, sectorId, delta) {
    if (state.screen !== "playing") return false;
    const s = state.sectors[sectorId];
    if (delta > 0 && state.budgetRemaining <= 0) return false;
    if (delta < 0 && s.allocatedThisRound <= 0) return false;
    s.allocatedThisRound += delta;
    state.budgetRemaining -= delta;
    return true;
  }
  function choosePoliciesForRound(state) {
    const remaining = POLICY_CATALOG.filter((p) => !state.enactedPolicies.includes(p.id));
    const stageMatched = remaining.filter(
      (p) => state.dtmStage >= p.minStage && state.dtmStage <= p.maxStage
    );
    const pool = stageMatched.length >= 3 ? stageMatched : remaining;
    const picked = [];
    const copy = [...pool];
    while (picked.length < 3 && copy.length > 0) {
      const idx = (state.round * 7 + picked.length * 3) % copy.length;
      picked.push(copy.splice(idx, 1)[0]);
    }
    return picked;
  }
  function maybeTriggerShockEvent(state) {
    if (state.year === 1970) {
      state.cohorts[0].male = Math.round(state.cohorts[0].male * 1.24);
      state.cohorts[0].female = Math.round(state.cohorts[0].female * 1.24);
      return {
        id: "baby_boom",
        title: "Generational Baby Boom",
        badge: "DEMOGRAPHIC SURGE",
        tone: "mixed",
        description: "Rising optimism and improved maternal health sparked a sudden surge in births. Expect a sharp wave hitting Schools now and Jobs in 20 years.",
        impactSummary: "Age 0\u20134 cohort +24% immediately",
        yearTriggered: state.year
      };
    }
    if (state.year === 1990) {
      const shrink = 0.16 * (1 - state.brainDrainShield);
      for (let i = 4; i <= 7; i++) {
        state.cohorts[i].male = Math.round(state.cohorts[i].male * (1 - shrink));
        state.cohorts[i].female = Math.round(state.cohorts[i].female * (1 - shrink));
      }
      const pctText = Math.round(shrink * 100);
      return {
        id: "brain_drain",
        title: "Skilled Worker Emigration (Brain Drain)",
        badge: "LABOR SHOCK",
        tone: "warning",
        description: state.brainDrainShield > 0 ? `Global competition drew young professionals abroad, though your STEM & Research Grants cut losses in half.` : `Foreign tech hubs recruited thousands of young adults (ages 20\u201339), shrinking your working-age base and raising dependency ratios.`,
        impactSummary: `Ages 20\u201339 shrunk by -${pctText}%`,
        yearTriggered: state.year
      };
    }
    if (state.year === 2020) {
      state.lifeExp = Math.min(91, Math.round((state.lifeExp + 4.5) * 10) / 10);
      for (let i = 13; i <= 16; i++) {
        state.cohorts[i].male = Math.round(state.cohorts[i].male * 1.18);
        state.cohorts[i].female = Math.round(state.cohorts[i].female * 1.18);
      }
      return {
        id: "longevity_leap",
        title: "Longevity Breakthrough",
        badge: "MEDICAL LEAP",
        tone: "positive",
        description: "Breakthrough cardiovascular and preventative therapies extend lifespans dramatically. Elderly cohorts swell\u2014prepare Healthcare & Pensions!",
        impactSummary: "Life Exp +4.5y \xB7 Ages 65+ increased +18%",
        yearTriggered: state.year
      };
    }
    return null;
  }
  function advanceDecade(state) {
    for (const id of ["schools", "jobs", "healthcare"]) {
      const s = state.sectors[id];
      const added = s.allocatedThisRound * CAPACITY_PER_POINT[id];
      const immediate = Math.round(added * 0.45);
      const delayed = Math.round(added * 0.55);
      s.capacity = Math.round(s.capacity * 0.97 + s.pending10y + immediate);
      s.pending10y = s.pending20y + delayed;
      s.pending20y = 0;
      s.allocatedThisRound = 0;
    }
    state.year += 10;
    state.round += 1;
    const drifted = driftRatesForNextDecade(state.cbr, state.cdr, state.lifeExp, state.round);
    state.cbr = drifted.cbr;
    state.cdr = drifted.cdr;
    state.lifeExp = drifted.lifeExp;
    state.cohorts = stepCohortsFiveYears(state.cohorts, state.cbr, state.cdr, state.lifeExp);
    state.cohorts = stepCohortsFiveYears(state.cohorts, state.cbr, state.cdr, state.lifeExp);
    const triggeredEvent = maybeTriggerShockEvent(state);
    state.activeEvent = triggeredEvent;
    refreshForecastAndSectors(state);
    const overloadedSectors = [];
    let stabilityDelta = 0;
    let roundScore = 0;
    for (const id of ["schools", "jobs", "healthcare"]) {
      const s = state.sectors[id];
      if (s.utilization > 1.05) {
        overloadedSectors.push(id);
        const excess = s.utilization - 1.05;
        const penalty = Math.min(18, Math.ceil(excess * 38) + 4);
        stabilityDelta -= penalty;
      } else if (s.utilization >= 0.72) {
        stabilityDelta += 2.5;
        roundScore += 120;
      } else {
        stabilityDelta += 1.5;
        roundScore += 85;
      }
    }
    if (overloadedSectors.length === 0) {
      roundScore += 150;
    }
    const dividendBonus = state.dependency.total < 62 ? 2 : state.dependency.total < 75 ? 1 : 0;
    roundScore += dividendBonus * 45;
    state.stability = Math.max(0, Math.min(100, Math.round(state.stability + stabilityDelta)));
    state.score += Math.round(roundScore * (0.6 + state.stability / 160));
    state.budgetTotal = Math.min(16, 10 + dividendBonus + state.budgetBonusPermanent);
    state.budgetRemaining = state.budgetTotal;
    if (overloadedSectors.length === 0) {
      state.lastRoundReport = `${state.year}: All sectors balanced! Stability ${stabilityDelta >= 0 ? "+" : ""}${Math.round(stabilityDelta)}%${dividendBonus > 0 ? ` \xB7 Demographic Dividend (+${dividendBonus} pts)` : ""}.`;
    } else {
      const names = overloadedSectors.map((id) => state.sectors[id].name).join(" & ");
      state.lastRoundReport = `${state.year}: ${names} overloaded! Stability ${Math.round(stabilityDelta)}%.`;
    }
    state.history.push(makeSnapshot(state));
    if (state.stability <= 0) {
      state.crisisEnded = true;
      state.screen = "gameover";
      return { overloadedSectors, triggeredEvent, ended: true };
    }
    if (state.year >= 2050) {
      state.screen = "gameover";
      return { overloadedSectors, triggeredEvent, ended: true };
    }
    state.availablePolicies = choosePoliciesForRound(state);
    if (triggeredEvent) {
      state.screen = "event";
    } else if (state.availablePolicies.length > 0) {
      state.screen = "policy";
    } else {
      state.screen = "playing";
    }
    return { overloadedSectors, triggeredEvent, ended: false };
  }
  function applyPolicy(state, policyId) {
    const card = state.availablePolicies.find((p) => p.id === policyId);
    if (!card) return null;
    state.enactedPolicies.push(card.id);
    const eff = card.effect;
    if (eff.cbrDelta) {
      state.cbr = Math.max(6.5, Math.min(44, Math.round((state.cbr + eff.cbrDelta) * 10) / 10));
    }
    if (eff.cdrDelta) {
      state.cdr = Math.max(5.5, Math.min(36, Math.round((state.cdr + eff.cdrDelta) * 10) / 10));
    }
    if (eff.lifeExpDelta) {
      state.lifeExp = Math.min(92, Math.round((state.lifeExp + eff.lifeExpDelta) * 10) / 10);
    }
    if (eff.budgetBonus) {
      state.budgetBonusPermanent += eff.budgetBonus;
      state.budgetTotal = Math.min(16, state.budgetTotal + eff.budgetBonus);
      state.budgetRemaining = Math.min(16, state.budgetRemaining + eff.budgetBonus);
    }
    if (eff.sectorBoost) {
      const s = state.sectors[eff.sectorBoost.sector];
      s.capacity = Math.round(s.capacity * (1 + eff.sectorBoost.percent));
    }
    if (eff.brainDrainShield) {
      state.brainDrainShield = Math.min(0.8, state.brainDrainShield + eff.brainDrainShield);
    }
    if (eff.workingInflowPct) {
      for (let i = 4; i <= 7; i++) {
        state.cohorts[i].male = Math.round(state.cohorts[i].male * (1 + eff.workingInflowPct));
        state.cohorts[i].female = Math.round(state.cohorts[i].female * (1 + eff.workingInflowPct));
      }
    }
    state.score += 100;
    refreshForecastAndSectors(state);
    state.lastRoundReport = `Policy Enacted: ${card.title}. Forecast updated for ${state.year + 20}.`;
    state.screen = "playing";
    return card;
  }
  function computeFinalGrade(state) {
    if (state.crisisEnded) {
      return {
        grade: "D",
        verdict: "Infrastructure collapsed under unaddressed demographic strain before 2050."
      };
    }
    const avgStability = state.history.reduce((acc, h) => acc + h.stability, 0) / Math.max(state.history.length, 1);
    if (state.score >= 4300 && avgStability >= 76) {
      return {
        grade: "S",
        verdict: "Master Demographer! Your 20-year foresight guided the nation smoothly across all DTM transitions."
      };
    }
    if (state.score >= 3500 && avgStability >= 65) {
      return {
        grade: "A",
        verdict: "Exemplary Planning! Schools, jobs, and eldercare kept pace with every generational wave."
      };
    }
    if (state.score >= 2700 && avgStability >= 50) {
      return {
        grade: "B",
        verdict: "Solid Stewardship. A few infrastructure bottlenecks appeared, but national stability held firm."
      };
    }
    return {
      grade: "C",
      verdict: "Turbulent Century. Sudden youth bulges and aging cohorts strained public capacity."
    };
  }
  function formatPop(thousands) {
    if (thousands >= 1e3) {
      return `${(thousands / 1e3).toFixed(2)}M`;
    }
    return `${Math.round(thousands)}K`;
  }

  // src/renderer.ts
  var DEMO_STAGE_SHAPES = [
    // Stage 1: Wide concave base
    [1750, 1460, 1220, 1020, 860, 720, 600, 490, 390, 305, 235, 175, 125, 82, 48, 25, 12],
    // Stage 2: Expanding steep triangle
    [2150, 1920, 1690, 1460, 1250, 1060, 890, 740, 605, 485, 385, 300, 225, 160, 105, 62, 34],
    // Stage 3: Bulging beehive / dividend
    [1350, 1520, 1680, 1780, 1820, 1740, 1590, 1410, 1210, 1020, 840, 670, 520, 390, 275, 175, 105],
    // Stage 4: Balanced column
    [1120, 1140, 1180, 1220, 1250, 1270, 1290, 1280, 1260, 1220, 1160, 1080, 990, 870, 720, 540, 360],
    // Stage 5: Inverted aging urn
    [680, 740, 820, 920, 1040, 1160, 1290, 1390, 1450, 1480, 1460, 1390, 1290, 1160, 990, 780, 560]
  ];
  var PyramidRenderer = class {
    canvas;
    ctx;
    width = 800;
    height = 560;
    dpr = 1;
    barRects = [];
    animTime = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    stepAnimation(state, dt) {
      this.animTime += dt;
      const rate = Math.min(1, dt * 6.5);
      for (let i = 0; i < state.cohorts.length; i++) {
        const target = state.cohorts[i];
        const disp = state.displayCohorts[i];
        disp.male += (target.male - disp.male) * rate;
        disp.female += (target.female - disp.female) * rate;
      }
    }
    hitTestCohort(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const b of this.barRects) {
        if (y >= b.y - 2 && y <= b.y + b.h + 2 && x >= b.xLeft && x <= b.xRight) {
          return b.index;
        }
      }
      return null;
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const w = this.width;
      const h = this.height;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#0b1322");
      bgGrad.addColorStop(1, "#101d33");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
      ctx.lineWidth = 1;
      const gridStep = 32;
      ctx.beginPath();
      for (let gx = gridStep; gx < w; gx += gridStep) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
      }
      for (let gy = gridStep; gy < h; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
      }
      ctx.stroke();
      if (state.screen === "title") {
        this.renderTitleDemo(ctx, w, h);
        ctx.restore();
        return;
      }
      const compact = w < 520 || h < 420;
      const topStripH = compact ? 44 : 56;
      const bottomStripH = compact ? 42 : 54;
      const sidePad = compact ? 14 : 26;
      this.renderDtmTimeline(ctx, state, sidePad, 10, w - sidePad * 2, topStripH - 8, compact);
      const pyrTop = topStripH + (compact ? 18 : 26);
      const pyrBottom = h - bottomStripH - (compact ? 14 : 18);
      const pyrH = Math.max(120, pyrBottom - pyrTop);
      this.renderPyramid(ctx, state, sidePad, pyrTop, w - sidePad * 2, pyrH, compact);
      this.renderBottomSparkline(ctx, state, sidePad, h - bottomStripH + 2, w - sidePad * 2, bottomStripH - 10, compact);
      const activeIdx = state.hoveredCohortIndex ?? state.selectedCohortIndex;
      if (activeIdx !== null && activeIdx >= 0 && activeIdx < state.cohorts.length) {
        this.renderCohortTooltip(ctx, state, activeIdx, w, h);
      }
      ctx.restore();
    }
    renderTitleDemo(ctx, w, h) {
      const cycle = this.animTime * 0.28 % 5;
      const idxA = Math.floor(cycle);
      const idxB = (idxA + 1) % 5;
      const t = cycle - idxA;
      const smooth = t * t * (3 - 2 * t);
      const shapeA = DEMO_STAGE_SHAPES[idxA];
      const shapeB = DEMO_STAGE_SHAPES[idxB];
      const centerX = w * 0.5;
      const spineW = 44;
      const maxBarW = Math.min(w * 0.36, 300);
      const topY = h * 0.12;
      const botY = h * 0.88;
      const rowH = (botY - topY) / 17;
      const maxVal = 2250;
      const rad = ctx.createRadialGradient(centerX, h * 0.5, 20, centerX, h * 0.5, Math.max(w, h) * 0.45);
      rad.addColorStop(0, "rgba(56, 189, 248, 0.08)");
      rad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 17; i++) {
        const val = shapeA[i] + (shapeB[i] - shapeA[i]) * smooth;
        const barW = val / maxVal * maxBarW;
        const y = botY - (i + 1) * rowH + 2;
        const bh = Math.max(4, rowH - 5);
        const mGrad = ctx.createLinearGradient(centerX - spineW / 2 - barW, 0, centerX - spineW / 2, 0);
        mGrad.addColorStop(0, "rgba(56, 189, 248, 0.36)");
        mGrad.addColorStop(1, "rgba(14, 165, 233, 0.16)");
        ctx.fillStyle = mGrad;
        this.roundRect(ctx, centerX - spineW / 2 - barW, y, barW, bh, 3);
        ctx.fill();
        const fGrad = ctx.createLinearGradient(centerX + spineW / 2, 0, centerX + spineW / 2 + barW, 0);
        fGrad.addColorStop(0, "rgba(244, 63, 94, 0.16)");
        fGrad.addColorStop(1, "rgba(251, 113, 133, 0.36)");
        ctx.fillStyle = fGrad;
        this.roundRect(ctx, centerX + spineW / 2, y, barW, bh, 3);
        ctx.fill();
      }
      const stageInfo = DTM_STAGES[idxA];
      ctx.font = '600 12px "Space Mono", monospace';
      ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
      ctx.textAlign = "center";
      ctx.fillText(`PREVIEW \xB7 STAGE ${stageInfo.stage}: ${stageInfo.name.toUpperCase()}`, centerX, h - 18);
    }
    renderDtmTimeline(ctx, state, x, y, w, h, compact) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      const segW = w / 5;
      for (let i = 0; i < DTM_STAGES.length; i++) {
        const info = DTM_STAGES[i];
        const sx = x + i * segW;
        const isCurrent = state.dtmStage === info.stage;
        const isPast = state.dtmStage > info.stage;
        if (isCurrent) {
          const activeGrad = ctx.createLinearGradient(sx, y, sx + segW, y + h);
          activeGrad.addColorStop(0, "rgba(14, 165, 233, 0.32)");
          activeGrad.addColorStop(1, "rgba(56, 189, 248, 0.16)");
          ctx.fillStyle = activeGrad;
          this.roundRect(ctx, sx + 2, y + 2, segW - 4, h - 4, 6);
          ctx.fill();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (isPast) {
          ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
          this.roundRect(ctx, sx + 2, y + 2, segW - 4, h - 4, 6);
          ctx.fill();
        }
        if (i > 0) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, y + 7);
          ctx.lineTo(sx, y + h - 7);
          ctx.stroke();
        }
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = compact ? '700 11px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
        ctx.fillStyle = isCurrent ? "#f8fafc" : isPast ? "#6ee7b7" : "#94a3b8";
        const label = compact ? `S${info.stage}` : `STAGE ${info.stage}`;
        ctx.fillText(label, sx + segW * 0.5, y + (compact ? h * 0.36 : h * 0.34));
        ctx.font = compact ? '400 9px "Space Mono", monospace' : '400 10px "Space Mono", monospace';
        ctx.fillStyle = isCurrent ? "#bae6fd" : "#64748b";
        const subLabel = compact ? info.name.split(" ")[0] : info.name;
        ctx.fillText(subLabel, sx + segW * 0.5, y + (compact ? h * 0.7 : h * 0.68));
      }
    }
    renderPyramid(ctx, state, x, y, w, h, compact) {
      const centerX = x + w * 0.5;
      const spineW = compact ? 42 : 52;
      const bracketRailW = compact ? 10 : 62;
      const maxBarW = Math.max(40, (w - spineW) * 0.5 - bracketRailW - 8);
      const headerY = y - 10;
      ctx.font = compact ? '700 11px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
      ctx.textBaseline = "middle";
      ctx.textAlign = "right";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("\u25C0 MALE", centerX - spineW * 0.5 - 8, headerY);
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("AGE", centerX, headerY);
      ctx.textAlign = "left";
      ctx.fillStyle = "#fb7185";
      ctx.fillText("FEMALE \u25B6", centerX + spineW * 0.5 + 8, headerY);
      let maxCohortVal = 1200;
      for (let i = 0; i < state.displayCohorts.length; i++) {
        const c = state.displayCohorts[i];
        const f = state.forecast20y[i];
        maxCohortVal = Math.max(maxCohortVal, c.male, c.female, f.male, f.female);
      }
      const scaleMax = Math.ceil(maxCohortVal / 500) * 500;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      for (const frac of [0.25, 0.5, 0.75, 1]) {
        const dx = maxBarW * frac;
        ctx.beginPath();
        ctx.moveTo(centerX - spineW * 0.5 - dx, y);
        ctx.lineTo(centerX - spineW * 0.5 - dx, y + h);
        ctx.moveTo(centerX + spineW * 0.5 + dx, y);
        ctx.lineTo(centerX + spineW * 0.5 + dx, y + h);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const rowH = h / 17;
      const groupBands = [
        { id: "schools", label: "YOUTH", minIdx: 0, maxIdx: 2, color: "#2dd4bf", bg: "rgba(45, 212, 191, 0.04)" },
        { id: "jobs", label: "WORK", minIdx: 3, maxIdx: 12, color: "#60a5fa", bg: "rgba(96, 165, 250, 0.03)" },
        { id: "healthcare", label: "65+", minIdx: 13, maxIdx: 16, color: "#fbbf24", bg: "rgba(251, 191, 36, 0.045)" }
      ];
      for (const band of groupBands) {
        const topRowY = y + h - (band.maxIdx + 1) * rowH;
        const bandH = (band.maxIdx - band.minIdx + 1) * rowH;
        ctx.fillStyle = band.bg;
        ctx.fillRect(x, topRowY, w, bandH);
        ctx.fillStyle = band.color;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(x + 2, topRowY + 2, 3, bandH - 4);
        ctx.globalAlpha = 1;
        if (!compact) {
          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.fillStyle = band.color;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(band.label, x + 10, topRowY + bandH * 0.5);
        }
      }
      this.barRects = [];
      const activeIdx = state.hoveredCohortIndex ?? state.selectedCohortIndex;
      for (let i = 0; i < 17; i++) {
        const disp = state.displayCohorts[i];
        const fore = state.forecast20y[i];
        const rowTop = y + h - (i + 1) * rowH;
        const padV = Math.max(1.5, rowH * 0.14);
        const bh = Math.max(4, rowH - padV * 2);
        const by = rowTop + padV;
        const mW = Math.max(2, disp.male / scaleMax * maxBarW);
        const fW = Math.max(2, disp.female / scaleMax * maxBarW);
        const isHighlighted = activeIdx === i;
        const isDimmed = activeIdx !== null && activeIdx !== i;
        this.barRects.push({
          index: i,
          y: rowTop,
          h: rowH,
          xLeft: centerX - spineW * 0.5 - maxBarW,
          xRight: centerX + spineW * 0.5 + maxBarW
        });
        ctx.globalAlpha = isDimmed ? 0.55 : 1;
        const mGrad = ctx.createLinearGradient(centerX - spineW * 0.5 - mW, 0, centerX - spineW * 0.5, 0);
        if (disp.group === "youth") {
          mGrad.addColorStop(0, "#2dd4bf");
          mGrad.addColorStop(1, "#0284c7");
        } else if (disp.group === "elderly") {
          mGrad.addColorStop(0, "#fbbf24");
          mGrad.addColorStop(1, "#0284c7");
        } else {
          mGrad.addColorStop(0, "#38bdf8");
          mGrad.addColorStop(1, "#0369a1");
        }
        ctx.fillStyle = mGrad;
        this.roundRect(ctx, centerX - spineW * 0.5 - mW, by, mW, bh, 3);
        ctx.fill();
        const fGrad = ctx.createLinearGradient(centerX + spineW * 0.5, 0, centerX + spineW * 0.5 + fW, 0);
        if (disp.group === "youth") {
          fGrad.addColorStop(0, "#be123c");
          fGrad.addColorStop(1, "#f472b6");
        } else if (disp.group === "elderly") {
          fGrad.addColorStop(0, "#be123c");
          fGrad.addColorStop(1, "#fbbf24");
        } else {
          fGrad.addColorStop(0, "#be123c");
          fGrad.addColorStop(1, "#fb7185");
        }
        ctx.fillStyle = fGrad;
        this.roundRect(ctx, centerX + spineW * 0.5, by, fW, bh, 3);
        ctx.fill();
        if (isHighlighted) {
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 1.6;
          this.roundRect(ctx, centerX - spineW * 0.5 - mW, by, mW, bh, 3);
          ctx.stroke();
          this.roundRect(ctx, centerX + spineW * 0.5, by, fW, bh, 3);
          ctx.stroke();
        }
        if (state.showForecastOverlay) {
          const fmW = Math.max(2, fore.male / scaleMax * maxBarW);
          const ffW = Math.max(2, fore.female / scaleMax * maxBarW);
          ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(centerX - spineW * 0.5 - fmW, by + 0.5, fmW, bh - 1);
          ctx.strokeRect(centerX + spineW * 0.5, by + 0.5, ffW, bh - 1);
          ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;
        ctx.font = isHighlighted ? '700 11px "Space Mono", monospace' : compact ? '400 9px "Space Mono", monospace' : '400 10px "Space Mono", monospace';
        ctx.fillStyle = isHighlighted ? "#f8fafc" : "#cbd5e1";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(COHORT_LABELS[i], centerX, rowTop + rowH * 0.5);
      }
      ctx.font = '400 9px "Space Mono", monospace';
      ctx.fillStyle = "#64748b";
      ctx.textBaseline = "top";
      for (const frac of [0.5, 1]) {
        const valLabel = formatPop(scaleMax * frac);
        const dx = maxBarW * frac;
        ctx.textAlign = "center";
        ctx.fillText(valLabel, centerX - spineW * 0.5 - dx, y + h + 3);
        ctx.fillText(valLabel, centerX + spineW * 0.5 + dx, y + h + 3);
      }
      for (const band of groupBands) {
        const sector = state.sectors[band.id];
        if (sector.utilization < 0.92) continue;
        const topRowY = y + h - (band.maxIdx + 1) * rowH;
        const bandH = (band.maxIdx - band.minIdx + 1) * rowH;
        const badgeX = x + w - (compact ? 26 : 34);
        const badgeY = topRowY + bandH * 0.5;
        const isCrit = sector.utilization > 1.05;
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (isCrit ? 6 : 3));
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, (compact ? 14 : 18) + pulse * 5, 0, Math.PI * 2);
        ctx.fillStyle = isCrit ? `rgba(239, 68, 68, ${0.28 - pulse * 0.16})` : `rgba(245, 158, 11, ${0.22 - pulse * 0.12})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, compact ? 13 : 16, 0, Math.PI * 2);
        ctx.fillStyle = isCrit ? "#dc2626" : "#d97706";
        ctx.fill();
        ctx.strokeStyle = "#fef2f2";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        if (band.id === "healthcare") {
          ctx.fillRect(badgeX - 2, badgeY - 6, 4, 12);
          ctx.fillRect(badgeX - 6, badgeY - 2, 12, 4);
        } else if (band.id === "schools") {
          ctx.beginPath();
          ctx.moveTo(badgeX - 6, badgeY - 2);
          ctx.lineTo(badgeX, badgeY - 6);
          ctx.lineTo(badgeX + 6, badgeY - 2);
          ctx.lineTo(badgeX, badgeY + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(badgeX - 4, badgeY + 2, 8, 3);
        } else {
          ctx.strokeRect(badgeX - 5, badgeY - 3, 10, 7);
          ctx.beginPath();
          ctx.moveTo(badgeX - 2.5, badgeY - 3);
          ctx.lineTo(badgeX - 2.5, badgeY - 5.5);
          ctx.lineTo(badgeX + 2.5, badgeY - 5.5);
          ctx.lineTo(badgeX + 2.5, badgeY - 3);
          ctx.stroke();
        }
        const pct = Math.round(sector.utilization * 100);
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = isCrit ? "#fca5a5" : "#fde68a";
        ctx.fillText(`${pct}%`, badgeX, badgeY + (compact ? 15 : 18));
      }
    }
    renderBottomSparkline(ctx, state, x, y, w, h, compact) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      const legendW = compact ? 112 : 168;
      const chartX = x + legendW;
      const chartW = Math.max(60, w - legendW - 14);
      const chartY = y + 8;
      const chartH = Math.max(14, h - 16);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`\u25CF CBR ${state.cbr.toFixed(1)}`, x + 10, y + h * 0.34);
      ctx.fillStyle = "#fb7185";
      ctx.fillText(`\u25CF CDR ${state.cdr.toFixed(1)}`, x + 10, y + h * 0.68);
      const hist = state.history;
      const maxRate = 45;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath();
      ctx.moveTo(chartX, chartY + chartH);
      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.stroke();
      const drawCurve = (getter, color) => {
        if (hist.length === 0) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i++) {
          const px = chartX + i / 10 * chartW;
          const val = Math.min(maxRate, Math.max(0, getter(hist[i])));
          const py = chartY + chartH - val / maxRate * chartH;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        const last = hist[hist.length - 1];
        const lx = chartX + (hist.length - 1) / 10 * chartW;
        const ly = chartY + chartH - Math.min(maxRate, getter(last)) / maxRate * chartH;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCurve((s) => s.cbr, "#38bdf8");
      drawCurve((s) => s.cdr, "#fb7185");
      ctx.font = '400 9px "Space Mono", monospace';
      ctx.fillStyle = "#64748b";
      ctx.textBaseline = "bottom";
      ctx.textAlign = "left";
      ctx.fillText("1950", chartX, y + h - 2);
      ctx.textAlign = "right";
      ctx.fillText("2050", chartX + chartW, y + h - 2);
    }
    renderCohortTooltip(ctx, state, index, canvasW, canvasH) {
      const c = state.cohorts[index];
      const bar = this.barRects[index];
      if (!c || !bar) return;
      const total = c.male + c.female;
      const sharePct = (total / Math.max(state.totalPop, 1) * 100).toFixed(1);
      const groupName = c.group === "youth" ? "Youth (0\u201314 \xB7 Schools)" : c.group === "working" ? "Working-Age (15\u201364 \xB7 Jobs)" : "Elderly (65+ \xB7 Healthcare)";
      const futureIdx = Math.min(16, index + 4);
      const futureNote = index >= 13 ? "Remains in Elderly 65+ tier" : futureIdx >= 13 ? `Retires to ${COHORT_LABELS[futureIdx]} in +20y` : `Advances to ${COHORT_LABELS[futureIdx]} in +20y`;
      const boxW = Math.min(238, canvasW - 24);
      const boxH = 88;
      let bx = canvasW * 0.5 - boxW * 0.5;
      let by = bar.y - boxH - 10;
      if (by < 64) {
        by = bar.y + bar.h + 10;
      }
      bx = Math.max(12, Math.min(canvasW - boxW - 12, bx));
      by = Math.max(12, Math.min(canvasH - boxH - 12, by));
      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, bx, by, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(`AGES ${c.label}  \xB7  ${formatPop(total)} (${sharePct}%)`, bx + 11, by + 9);
      ctx.font = '400 11px "Space Mono", monospace';
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`M: ${formatPop(c.male)}   F: ${formatPop(c.female)}`, bx + 11, by + 30);
      ctx.fillStyle = c.group === "youth" ? "#2dd4bf" : c.group === "elderly" ? "#fbbf24" : "#93c5fd";
      ctx.fillText(groupName, bx + 11, by + 48);
      ctx.fillStyle = "#fde047";
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillText(`+20y: ${futureNote}`, bx + 11, by + 67);
    }
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  };

  // src/main.ts
  var DEFAULT_RECORD = { bestScore: 0, bestGrade: "\u2014" };
  var DemographicHorizonGame = class {
    state;
    renderer;
    audio;
    paused = false;
    rafId = 0;
    lastTs = 0;
    lastGamepadButtons = [];
    // DOM refs
    canvas;
    hudYear;
    hudStage;
    hudRound;
    hudPop;
    hudLife;
    hudStability;
    hudScore;
    budgetBadge;
    depYouth;
    depElderly;
    depTotal;
    sectorList;
    reportStrip;
    onboardingBar;
    btnForecast;
    btnMute;
    btnAdvance;
    overlayTitle;
    titleBest;
    overlayEvent;
    eventCard;
    eventBadge;
    eventTitle;
    eventDesc;
    eventImpact;
    overlayPolicy;
    policyKicker;
    policyGrid;
    overlayGameOver;
    summaryKicker;
    summaryGrade;
    summaryTitle;
    summaryVerdict;
    summaryGrid;
    constructor() {
      this.canvas = document.getElementById("pyramid-canvas");
      this.hudYear = document.getElementById("hud-year");
      this.hudStage = document.getElementById("hud-stage");
      this.hudRound = document.getElementById("hud-round");
      this.hudPop = document.getElementById("hud-pop");
      this.hudLife = document.getElementById("hud-life");
      this.hudStability = document.getElementById("hud-stability");
      this.hudScore = document.getElementById("hud-score");
      this.budgetBadge = document.getElementById("budget-badge");
      this.depYouth = document.getElementById("dep-youth");
      this.depElderly = document.getElementById("dep-elderly");
      this.depTotal = document.getElementById("dep-total");
      this.sectorList = document.getElementById("sector-list");
      this.reportStrip = document.getElementById("report-strip");
      this.onboardingBar = document.getElementById("onboarding-bar");
      this.btnForecast = document.getElementById("btn-forecast");
      this.btnMute = document.getElementById("btn-mute");
      this.btnAdvance = document.getElementById("btn-advance");
      this.overlayTitle = document.getElementById("overlay-title");
      this.titleBest = document.getElementById("title-best");
      this.overlayEvent = document.getElementById("overlay-event");
      this.eventCard = document.getElementById("event-card");
      this.eventBadge = document.getElementById("event-badge");
      this.eventTitle = document.getElementById("event-title");
      this.eventDesc = document.getElementById("event-desc");
      this.eventImpact = document.getElementById("event-impact");
      this.overlayPolicy = document.getElementById("overlay-policy");
      this.policyKicker = document.getElementById("policy-kicker");
      this.policyGrid = document.getElementById("policy-grid");
      this.overlayGameOver = document.getElementById("overlay-gameover");
      this.summaryKicker = document.getElementById("summary-kicker");
      this.summaryGrade = document.getElementById("summary-grade");
      this.summaryTitle = document.getElementById("summary-title");
      this.summaryVerdict = document.getElementById("summary-verdict");
      this.summaryGrid = document.getElementById("summary-grid");
      this.state = createInitialState();
      this.renderer = new PyramidRenderer(this.canvas);
      this.audio = new GameAudio();
      this.bindEvents();
      this.registerWindowHandle();
      this.syncUI();
    }
    async init() {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      this.renderer.resize();
      void this.audio.preload();
      const saved = await loadState("demographic_horizon_best", DEFAULT_RECORD);
      if (saved && Number.isFinite(saved.bestScore) && saved.bestScore > 0) {
        this.state.bestScore = saved.bestScore;
        this.state.bestGrade = saved.bestGrade || "\u2014";
        this.syncUI();
      }
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    bindEvents() {
      const unlockAudio = () => {
        this.audio.unlockAndStartBgm();
        this.updateMuteButton();
      };
      window.addEventListener("resize", () => this.renderer.resize());
      window.addEventListener("pointerdown", unlockAudio, { once: true });
      window.addEventListener("keydown", unlockAudio, { once: true });
      document.getElementById("btn-start").addEventListener("click", () => {
        unlockAudio();
        this.audio.playAdvance();
        this.startNewGame();
      });
      document.getElementById("btn-play-again").addEventListener("click", () => {
        unlockAudio();
        this.audio.playAdvance();
        this.startNewGame();
      });
      document.getElementById("btn-dismiss-tip").addEventListener("click", () => {
        this.audio.playClick();
        this.state.onboardingDismissed = true;
        this.syncUI();
        this.renderer.resize();
      });
      this.btnForecast.addEventListener("click", () => {
        this.audio.playClick();
        this.state.showForecastOverlay = !this.state.showForecastOverlay;
        this.syncUI();
      });
      this.btnMute.addEventListener("click", () => {
        unlockAudio();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.btnAdvance.addEventListener("click", () => {
        unlockAudio();
        this.handleAdvanceDecade();
      });
      document.getElementById("btn-event-continue").addEventListener("click", () => {
        this.audio.playClick();
        this.dismissEvent();
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state.screen !== "playing") return;
        const hit = this.renderer.hitTestCohort(e.clientX, e.clientY);
        this.state.hoveredCohortIndex = hit;
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.state.hoveredCohortIndex = null;
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state.screen !== "playing") return;
        const hit = this.renderer.hitTestCohort(e.clientX, e.clientY);
        if (hit !== null) {
          this.audio.playClick();
          this.state.selectedCohortIndex = this.state.selectedCohortIndex === hit ? null : hit;
        } else {
          this.state.selectedCohortIndex = null;
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          unlockAudio();
          this.audio.playAdvance();
          this.startNewGame();
          return;
        }
        if (this.state.screen === "event" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.playClick();
          this.dismissEvent();
          return;
        }
        if (this.state.screen !== "playing") return;
        const delta = e.shiftKey ? -1 : 1;
        if (e.key === "1" || e.key === "!") {
          this.handleAllocate("schools", delta);
        } else if (e.key === "2" || e.key === "@") {
          this.handleAllocate("jobs", delta);
        } else if (e.key === "3" || e.key === "#") {
          this.handleAllocate("healthcare", delta);
        } else if (e.key === "f" || e.key === "F") {
          this.audio.playClick();
          this.state.showForecastOverlay = !this.state.showForecastOverlay;
          this.syncUI();
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.handleAdvanceDecade();
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.lastGamepadButtons[idx]);
        return now && !prev;
      };
      if (this.state.screen === "title" && pressed(0)) {
        this.audio.unlockAndStartBgm();
        this.startNewGame();
      } else if (this.state.screen === "event" && pressed(0)) {
        this.dismissEvent();
      } else if (this.state.screen === "playing") {
        if (pressed(2)) this.handleAllocate("schools", 1);
        if (pressed(3)) this.handleAllocate("jobs", 1);
        if (pressed(1)) this.handleAllocate("healthcare", 1);
        if (pressed(0) || pressed(9)) this.handleAdvanceDecade();
      }
      this.lastGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
    }
    startNewGame() {
      const bestScore = this.state.bestScore;
      const bestGrade = this.state.bestGrade;
      this.state = createInitialState(bestScore, bestGrade);
      this.state.screen = "playing";
      this.syncUI();
      this.renderer.resize();
    }
    handleAllocate(sectorId, delta) {
      const ok = allocateSector(this.state, sectorId, delta);
      if (ok) {
        this.audio.playAllocate(delta > 0);
        navigator.vibrate?.(10);
        this.syncUI();
      }
      return ok;
    }
    handleAdvanceDecade() {
      if (this.state.screen !== "playing") return;
      this.state.onboardingDismissed = true;
      this.state.selectedCohortIndex = null;
      const { overloadedSectors, triggeredEvent, ended } = advanceDecade(this.state);
      if (ended) {
        this.audio.playComplete();
        this.persistBestRecord();
      } else if (triggeredEvent || overloadedSectors.length > 0) {
        this.audio.playAlert();
        navigator.vibrate?.(25);
      } else {
        this.audio.playAdvance();
      }
      this.syncUI();
      this.renderer.resize();
    }
    dismissEvent() {
      if (this.state.screen !== "event") return;
      this.state.activeEvent = null;
      if (this.state.availablePolicies.length > 0) {
        this.state.screen = "policy";
      } else {
        this.state.screen = "playing";
      }
      this.syncUI();
    }
    handlePickPolicy(policyId) {
      const picked = applyPolicy(this.state, policyId);
      if (picked) {
        this.audio.playPolicy();
        navigator.vibrate?.(15);
        this.syncUI();
      }
    }
    persistBestRecord() {
      const { grade } = computeFinalGrade(this.state);
      if (this.state.score > this.state.bestScore) {
        this.state.bestScore = this.state.score;
        this.state.bestGrade = grade;
        void saveState("demographic_horizon_best", {
          bestScore: this.state.bestScore,
          bestGrade: this.state.bestGrade
        });
      }
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    syncUI() {
      const s = this.state;
      this.hudYear.textContent = String(s.year);
      this.hudStage.textContent = `STAGE ${s.dtmStage} \xB7 ${s.dtmStageName}`;
      this.hudRound.textContent = `Decade ${Math.min(s.round, s.maxRounds)} / ${s.maxRounds}`;
      this.hudPop.textContent = formatPop(s.totalPop);
      this.hudLife.textContent = `${s.lifeExp.toFixed(1)}y`;
      this.hudStability.textContent = `${s.stability}%`;
      this.hudStability.className = "stat-value " + (s.stability >= 65 ? "good" : s.stability >= 35 ? "warn" : "crit");
      this.hudScore.textContent = String(s.score);
      this.btnForecast.classList.toggle("active", s.showForecastOverlay);
      this.updateMuteButton();
      this.budgetBadge.textContent = `${s.budgetRemaining} / ${s.budgetTotal} PTS`;
      this.depYouth.textContent = s.dependency.youth.toFixed(1);
      this.depElderly.textContent = s.dependency.elderly.toFixed(1);
      this.depTotal.textContent = s.dependency.total.toFixed(1);
      this.onboardingBar.classList.toggle(
        "hidden",
        s.screen !== "playing" || s.onboardingDismissed || s.round > 1
      );
      this.renderSectorCards();
      this.reportStrip.textContent = s.lastRoundReport;
      this.btnAdvance.textContent = s.year >= 2040 ? "COMPLETE CENTURY (2050) \u25B6" : `ADVANCE TO ${s.year + 10} \u25B6`;
      const topBar = document.getElementById("top-bar");
      const plannerPanel = document.getElementById("planner-panel");
      const workspace = document.querySelector(".workspace");
      const isTitle = s.screen === "title";
      const isModal = s.screen === "policy" || s.screen === "event" || s.screen === "gameover";
      topBar.classList.toggle("hud-hidden", isTitle);
      plannerPanel.classList.toggle("hud-hidden", isTitle);
      workspace.classList.toggle("fullscreen-canvas", isTitle);
      topBar.classList.toggle("hud-modal-hidden", isModal);
      plannerPanel.classList.toggle("hud-modal-hidden", isModal);
      this.overlayTitle.classList.toggle("hidden", s.screen !== "title");
      if (s.bestScore > 0) {
        this.titleBest.textContent = `Best Century: Grade ${s.bestGrade} \xB7 ${s.bestScore} pts`;
      } else {
        this.titleBest.textContent = "";
      }
      this.overlayEvent.classList.toggle("hidden", s.screen !== "event");
      if (s.screen === "event" && s.activeEvent) {
        this.eventCard.classList.toggle("warning", s.activeEvent.tone === "warning");
        this.eventBadge.textContent = `${s.activeEvent.yearTriggered} \xB7 ${s.activeEvent.badge}`;
        this.eventTitle.textContent = s.activeEvent.title;
        this.eventDesc.textContent = s.activeEvent.description;
        this.eventImpact.textContent = s.activeEvent.impactSummary;
      }
      this.overlayPolicy.classList.toggle("hidden", s.screen !== "policy");
      if (s.screen === "policy") {
        this.policyKicker.textContent = `${s.year} POLICY REFORM \xB7 STAGE ${s.dtmStage}`;
        this.renderPolicyChoices();
      }
      this.overlayGameOver.classList.toggle("hidden", s.screen !== "gameover");
      if (s.screen === "gameover") {
        this.renderSummary();
      }
      this.syncWindowState();
    }
    renderSectorCards() {
      const s = this.state;
      const order = ["schools", "jobs", "healthcare"];
      const accentColor = {
        schools: "#2dd4bf",
        jobs: "#38bdf8",
        healthcare: "#fbbf24"
      };
      this.sectorList.innerHTML = "";
      for (const id of order) {
        const sec = s.sectors[id];
        const utilPct = Math.round(sec.utilization * 100);
        const pillClass = utilPct > 105 ? "crit" : utilPct >= 92 ? "warn" : "";
        const barColor = utilPct > 105 ? "#f87171" : utilPct >= 92 ? "#fbbf24" : accentColor[id];
        const barWidth = Math.min(100, Math.round(sec.utilization * 85));
        const plannedAdd = sec.allocatedThisRound * CAPACITY_PER_POINT[id];
        const capIn20y = Math.round(sec.capacity * 0.94 + sec.pending10y + sec.pending20y + plannedAdd);
        const proj20Pct = Math.round(sec.demand20y / Math.max(capIn20y, 1) * 100);
        const card = document.createElement("div");
        card.className = `sector-card${sec.overloaded ? " overloaded" : ""}`;
        card.innerHTML = `
        <div class="sector-top">
          <div>
            <div class="sector-name">${sec.name}</div>
            <div class="sector-sub">${sec.groupLabel} \xB7 Now ${formatPop(sec.demandNow)}</div>
          </div>
          <span class="util-pill ${pillClass}">${utilPct}% load</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${barWidth}%; background:${barColor};"></div>
        </div>
        <div class="forecast-row">
          <span>+20y Need: ${formatPop(sec.demand20y)}</span>
          <strong>+20y Load: ${proj20Pct}%</strong>
        </div>
        <div class="alloc-controls">
          <button class="alloc-btn" data-sector="${id}" data-delta="-1" ${sec.allocatedThisRound <= 0 ? "disabled" : ""}>\u2212</button>
          <div class="alloc-readout">
            <strong>+${sec.allocatedThisRound} pts</strong>
            <span>+${formatPop(plannedAdd)} cap</span>
          </div>
          <button class="alloc-btn" data-sector="${id}" data-delta="1" ${s.budgetRemaining <= 0 ? "disabled" : ""}>+</button>
        </div>
      `;
        card.querySelectorAll("button.alloc-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const el = btn;
            const delta = Number(el.dataset.delta);
            this.handleAllocate(id, delta);
          });
        });
        this.sectorList.appendChild(card);
      }
    }
    renderPolicyChoices() {
      this.policyGrid.innerHTML = "";
      for (const card of this.state.availablePolicies) {
        const btn = document.createElement("button");
        btn.className = "policy-option";
        btn.innerHTML = `
        <span class="policy-tag">${card.tag}</span>
        <div class="policy-name">${card.title}</div>
        <p class="policy-desc">${card.summary}</p>
        <div class="badge-row">
          ${card.impactBadges.map((b) => `<span class="impact-badge">${b}</span>`).join("")}
        </div>
      `;
        btn.addEventListener("click", () => this.handlePickPolicy(card.id));
        this.policyGrid.appendChild(btn);
      }
    }
    renderSummary() {
      const s = this.state;
      const { grade, verdict } = computeFinalGrade(s);
      const startPop = s.history[0]?.totalPop ?? 18500;
      this.summaryKicker.textContent = s.crisisEnded ? `DEMOGRAPHIC CRISIS \xB7 YEAR ${s.year}` : `CENTURY COMPLETE \xB7 1950\u2013${s.year}`;
      this.summaryGrade.textContent = grade;
      this.summaryTitle.textContent = s.crisisEnded ? "Infrastructure Overwhelmed" : "Century Demographic Report";
      this.summaryVerdict.textContent = verdict;
      const stats = [
        { label: "Final Score", value: String(s.score) },
        { label: "Final DTM Stage", value: `Stage ${s.dtmStage}` },
        { label: "Population", value: `${formatPop(startPop)} \u2192 ${formatPop(s.totalPop)}` },
        { label: "Final Stability", value: `${s.stability}%` },
        { label: "Total Dep. Ratio", value: s.dependency.total.toFixed(1) },
        { label: "Policies Enacted", value: String(s.enactedPolicies.length) }
      ];
      this.summaryGrid.innerHTML = stats.map(
        (st) => `
        <div class="summary-stat">
          <span>${st.label}</span>
          <strong>${st.value}</strong>
        </div>
      `
      ).join("");
    }
    loop = (ts) => {
      const dt = Math.min(0.1, Math.max(1e-3, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.pollGamepad();
        this.renderer.stepAnimation(this.state, dt);
      }
      this.renderer.render(this.state);
      this.rafId = requestAnimationFrame(this.loop);
    };
    syncWindowState() {
      if (!window.game) return;
      window.game.state.screen = this.state.screen === "title" ? "title" : this.state.screen === "gameover" ? "gameover" : "playing";
      window.game.state.subscreen = this.state.screen;
      window.game.state.score = this.state.score;
      window.game.state.lives = Math.max(0, Math.ceil(this.state.stability / 25));
      window.game.state.year = this.state.year;
      window.game.state.round = this.state.round;
      window.game.state.dtmStage = this.state.dtmStage;
      window.game.state.stability = this.state.stability;
      window.game.state.budgetRemaining = this.state.budgetRemaining;
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: "title",
          subscreen: "title",
          score: 0,
          lives: 4,
          year: 1950,
          round: 1,
          dtmStage: 1,
          stability: 78,
          budgetRemaining: 10,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 30));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.renderer.stepAnimation(this.state, dt);
          }
          this.renderer.render(this.state);
          this.syncWindowState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTs = performance.now();
        },
        startNewGame: () => this.startNewGame(),
        allocate: (sector, delta) => this.handleAllocate(sector, delta),
        advanceDecade: () => this.handleAdvanceDecade(),
        pickPolicy: (policyId) => this.handlePickPolicy(policyId),
        dismissEvent: () => this.dismissEvent()
      };
    }
  };
  var game = new DemographicHorizonGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9ob3Jpem9uLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBhbGxvY2F0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxsb2NhdGUud2F2JyxcbiAgYWR2YW5jZTogJ2Fzc2V0cy9hdWRpby9zZnhfYWR2YW5jZS53YXYnLFxuICBwb2xpY3k6ICdhc3NldHMvYXVkaW8vc2Z4X3BvbGljeS53YXYnLFxuICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X2NvbXBsZXRlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkZW1vZ3JhcGhpY19ob3Jpem9uX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHBsYXlBbGxvY2F0ZSh1cDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdhbGxvY2F0ZScsIHsgdm9sdW1lOiAwLjUsIHJhdGU6IHVwID8gMS4wNiA6IDAuODYsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHBsYXlBZHZhbmNlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdhZHZhbmNlJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgfVxuXG4gIHBsYXlQb2xpY3koKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3BvbGljeScsIHsgdm9sdW1lOiAwLjU4IH0pO1xuICB9XG5cbiAgcGxheUFsZXJ0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjYyIH0pO1xuICB9XG5cbiAgcGxheUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjb21wbGV0ZScsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLnVubG9ja2VkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb2hvcnQsXG4gIERlY2FkZVNuYXBzaG90LFxuICBEZXBlbmRlbmN5R3JvdXAsXG4gIERlcGVuZGVuY3lSYXRpb3MsXG4gIFBvbGljeUNhcmQsXG4gIFNlY3RvcklkLFxuICBTZWN0b3JTdGF0ZSxcbiAgU2hvY2tFdmVudCxcbiAgU2ltU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09IT1JUX0xBQkVMUyA9IFtcbiAgJzBcdTIwMTM0JywgJzVcdTIwMTM5JywgJzEwXHUyMDEzMTQnLCAnMTVcdTIwMTMxOScsICcyMFx1MjAxMzI0JywgJzI1XHUyMDEzMjknLCAnMzBcdTIwMTMzNCcsICczNVx1MjAxMzM5JyxcbiAgJzQwXHUyMDEzNDQnLCAnNDVcdTIwMTM0OScsICc1MFx1MjAxMzU0JywgJzU1XHUyMDEzNTknLCAnNjBcdTIwMTM2NCcsICc2NVx1MjAxMzY5JywgJzcwXHUyMDEzNzQnLCAnNzVcdTIwMTM3OScsICc4MCsnLFxuXTtcblxuZXhwb3J0IGNvbnN0IERUTV9TVEFHRVM6IHsgc3RhZ2U6IG51bWJlcjsgc2hvcnQ6IHN0cmluZzsgbmFtZTogc3RyaW5nOyBkZXNjOiBzdHJpbmcgfVtdID0gW1xuICB7IHN0YWdlOiAxLCBzaG9ydDogJ1MxJywgbmFtZTogJ0hpZ2ggU3RhdGlvbmFyeScsIGRlc2M6ICdIaWdoIGJpcnRocyAmIGRlYXRoczsgd2lkZSBiYXNlJyB9LFxuICB7IHN0YWdlOiAyLCBzaG9ydDogJ1MyJywgbmFtZTogJ0Vhcmx5IEV4cGFuZGluZycsIGRlc2M6ICdEZWF0aHMgZmFsbCBmYXN0OyB5b3V0aCBidWxnZSBncm93cycgfSxcbiAgeyBzdGFnZTogMywgc2hvcnQ6ICdTMycsIG5hbWU6ICdMYXRlIEV4cGFuZGluZycsIGRlc2M6ICdCaXJ0aHMgZGVjbGluZTsgd29ya2luZy1hZ2UgYm9vbScgfSxcbiAgeyBzdGFnZTogNCwgc2hvcnQ6ICdTNCcsIG5hbWU6ICdMb3cgU3RhdGlvbmFyeScsIGRlc2M6ICdMb3cgYmlydGhzICYgZGVhdGhzOyBiYWxhbmNlZCBjb2x1bW4nIH0sXG4gIHsgc3RhZ2U6IDUsIHNob3J0OiAnUzUnLCBuYW1lOiAnRGVjbGluaW5nIC8gQWdpbmcnLCBkZXNjOiAnVWx0cmEtbG93IGJpcnRoczsgaW52ZXJ0ZWQgdG9wLWhlYXZ5JyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFBPTElDWV9DQVRBTE9HOiBQb2xpY3lDYXJkW10gPSBbXG4gIHtcbiAgICBpZDogJ2NsZWFuX3dhdGVyJyxcbiAgICB0aXRsZTogJ0NsZWFuIFdhdGVyICYgU2FuaXRhdGlvbicsXG4gICAgdGFnOiAnUHVibGljIEhlYWx0aCcsXG4gICAgbWluU3RhZ2U6IDEsXG4gICAgbWF4U3RhZ2U6IDMsXG4gICAgc3VtbWFyeTogJ01vZGVybiBtdW5pY2lwYWwgd2F0ZXJ3b3JrcyBzbGFzaCBjaGlsZGhvb2QgbW9ydGFsaXR5IGFuZCBsYXVuY2ggU3RhZ2UgMiBncm93dGguJyxcbiAgICBpbXBhY3RCYWRnZXM6IFsnRGVhdGhzIC05LzFrJywgJ0xpZmUgRXhwICs2eScsICdZb3V0aCBTdXJnZSddLFxuICAgIGVmZmVjdDogeyBjZHJEZWx0YTogLTkuNSwgbGlmZUV4cERlbHRhOiA2IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhY2NpbmVfcm9sbG91dCcsXG4gICAgdGl0bGU6ICdOYXRpb25hbCBWYWNjaW5lIFJvbGxvdXQnLFxuICAgIHRhZzogJ1B1YmxpYyBIZWFsdGgnLFxuICAgIG1pblN0YWdlOiAxLFxuICAgIG1heFN0YWdlOiAzLFxuICAgIHN1bW1hcnk6ICdOYXRpb253aWRlIGltbXVuaXphdGlvbiBwcm9ncmFtcyBkcmFtYXRpY2FsbHkgcmFpc2Ugc3Vydml2YWwgYWNyb3NzIGFsbCBhZ2UgYnJhY2tldHMuJyxcbiAgICBpbXBhY3RCYWRnZXM6IFsnRGVhdGhzIC03LzFrJywgJ0xpZmUgRXhwICs1eScsICdIZWFsdGggKzEwJSddLFxuICAgIGVmZmVjdDogeyBjZHJEZWx0YTogLTcuMCwgbGlmZUV4cERlbHRhOiA1LCBzZWN0b3JCb29zdDogeyBzZWN0b3I6ICdoZWFsdGhjYXJlJywgcGVyY2VudDogMC4xIH0gfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2lybHNfZWR1Y2F0aW9uJyxcbiAgICB0aXRsZTogXCJHaXJscycgU2Vjb25kYXJ5IEVkdWNhdGlvblwiLFxuICAgIHRhZzogJ1NvY2lhbCBSZWZvcm0nLFxuICAgIG1pblN0YWdlOiAxLFxuICAgIG1heFN0YWdlOiA0LFxuICAgIHN1bW1hcnk6ICdVbml2ZXJzYWwgc2Vjb25kYXJ5IHNjaG9vbGluZyBmb3IgZ2lybHMgbG93ZXJzIGZlcnRpbGl0eSByYXRlcyBhbmQgZ3Jvd3MgZnV0dXJlIEdEUC4nLFxuICAgIGltcGFjdEJhZGdlczogWydCaXJ0aHMgLTgvMWsnLCAnKzEgQnVkZ2V0L0RlY2FkZScsICdTY2hvb2xzICsxMiUnXSxcbiAgICBlZmZlY3Q6IHsgY2JyRGVsdGE6IC04LjAsIGJ1ZGdldEJvbnVzOiAxLCBzZWN0b3JCb29zdDogeyBzZWN0b3I6ICdzY2hvb2xzJywgcGVyY2VudDogMC4xMiB9IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZhbWlseV9wbGFubmluZycsXG4gICAgdGl0bGU6ICdNYXRlcm5hbCAmIEZhbWlseSBDbGluaWNzJyxcbiAgICB0YWc6ICdIZWFsdGhjYXJlJyxcbiAgICBtaW5TdGFnZTogMixcbiAgICBtYXhTdGFnZTogNCxcbiAgICBzdW1tYXJ5OiAnQWNjZXNzaWJsZSByZXByb2R1Y3RpdmUgaGVhbHRoY2FyZSBtb2RlcmF0ZXMgcmFwaWQgYmlydGggYm9vbXMgYW5kIHN0YWJpbGl6ZXMgZmFtaWxpZXMuJyxcbiAgICBpbXBhY3RCYWRnZXM6IFsnQmlydGhzIC03LzFrJywgJ0RlYXRocyAtMi8xaycsICdIZWFsdGggKzEwJSddLFxuICAgIGVmZmVjdDogeyBjYnJEZWx0YTogLTcuMCwgY2RyRGVsdGE6IC0yLjAsIGxpZmVFeHBEZWx0YTogMiwgc2VjdG9yQm9vc3Q6IHsgc2VjdG9yOiAnaGVhbHRoY2FyZScsIHBlcmNlbnQ6IDAuMSB9IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VyYmFuaXphdGlvbicsXG4gICAgdGl0bGU6ICdVcmJhbiBUcmFuc2l0ICYgSG91c2luZycsXG4gICAgdGFnOiAnRWNvbm9teScsXG4gICAgbWluU3RhZ2U6IDIsXG4gICAgbWF4U3RhZ2U6IDUsXG4gICAgc3VtbWFyeTogJ1JhcGlkIHVyYmFuaXphdGlvbiBzaGlmdHMgbGFib3IgaW50byBpbmR1c3RyeSwgbG93ZXJpbmcgYmlydGggcmF0ZXMgYW5kIGV4cGFuZGluZyBqb2JzLicsXG4gICAgaW1wYWN0QmFkZ2VzOiBbJ0JpcnRocyAtNi8xaycsICdKb2JzICsxOCUnLCAnKzEgQnVkZ2V0L0RlY2FkZSddLFxuICAgIGVmZmVjdDogeyBjYnJEZWx0YTogLTYuMCwgYnVkZ2V0Qm9udXM6IDEsIHNlY3RvckJvb3N0OiB7IHNlY3RvcjogJ2pvYnMnLCBwZXJjZW50OiAwLjE4IH0gfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlbV9hY2FkZW1pZXMnLFxuICAgIHRpdGxlOiAnU1RFTSAmIFJlc2VhcmNoIEdyYW50cycsXG4gICAgdGFnOiAnSW5ub3ZhdGlvbicsXG4gICAgbWluU3RhZ2U6IDIsXG4gICAgbWF4U3RhZ2U6IDUsXG4gICAgc3VtbWFyeTogJ0hpZ2gtdGVjaCB1bml2ZXJzaXRpZXMgcmV0YWluIGRvbWVzdGljIHRhbGVudCBhbmQgc2hpZWxkIGFnYWluc3Qgc2tpbGxlZCB3b3JrZXIgZW1pZ3JhdGlvbi4nLFxuICAgIGltcGFjdEJhZGdlczogWydCcmFpbiBEcmFpbiAtNTUlJywgJ0pvYnMgKzE0JScsICdTY2hvb2xzICsxMCUnXSxcbiAgICBlZmZlY3Q6IHtcbiAgICAgIGJyYWluRHJhaW5TaGllbGQ6IDAuNTUsXG4gICAgICBzZWN0b3JCb29zdDogeyBzZWN0b3I6ICdqb2JzJywgcGVyY2VudDogMC4xNCB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dlcmlhdHJpY19jYXJlJyxcbiAgICB0aXRsZTogJ0dlcmlhdHJpYyBNZWRpY2luZSBOZXR3b3JrJyxcbiAgICB0YWc6ICdMb25nZXZpdHknLFxuICAgIG1pblN0YWdlOiAzLFxuICAgIG1heFN0YWdlOiA1LFxuICAgIHN1bW1hcnk6ICdBZHZhbmNlZCBlbGRlcmNhcmUgZXh0ZW5kcyBoZWFsdGh5IGxpZmUgZXhwZWN0YW5jeSBhbmQgZXhwYW5kcyBob3NwaXRhbCBjYXBhY2l0eS4nLFxuICAgIGltcGFjdEJhZGdlczogWydMaWZlIEV4cCArNnknLCAnRGVhdGhzIC0yLzFrJywgJ0hlYWx0aCArMjIlJ10sXG4gICAgZWZmZWN0OiB7IGxpZmVFeHBEZWx0YTogNiwgY2RyRGVsdGE6IC0yLjAsIHNlY3RvckJvb3N0OiB7IHNlY3RvcjogJ2hlYWx0aGNhcmUnLCBwZXJjZW50OiAwLjIyIH0gfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXV0b21hdGlvbl9wZW5zaW9uJyxcbiAgICB0aXRsZTogJ0F1dG9tYXRpb24gJiBQZW5zaW9uIEZ1bmQnLFxuICAgIHRhZzogJ0Zpc2NhbCBSZWZvcm0nLFxuICAgIG1pblN0YWdlOiAzLFxuICAgIG1heFN0YWdlOiA1LFxuICAgIHN1bW1hcnk6ICdQcm9kdWN0aXZpdHkgZ2FpbnMgYW5kIHNvdmVyZWlnbiBmdW5kcyBzdXN0YWluIHJldGlyZWVzIGFzIHRoZSB3b3JrZm9yY2Ugc2hyaW5rcy4nLFxuICAgIGltcGFjdEJhZGdlczogWydIZWFsdGgvUGVuc2lvbiArMjglJywgJysyIEJ1ZGdldC9EZWNhZGUnXSxcbiAgICBlZmZlY3Q6IHsgYnVkZ2V0Qm9udXM6IDIsIHNlY3RvckJvb3N0OiB7IHNlY3RvcjogJ2hlYWx0aGNhcmUnLCBwZXJjZW50OiAwLjI4IH0gfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hpbGRjYXJlX2dyYW50cycsXG4gICAgdGl0bGU6ICdVbml2ZXJzYWwgQ2hpbGRjYXJlIENyZWRpdHMnLFxuICAgIHRhZzogJ0ZhbWlseSBQb2xpY3knLFxuICAgIG1pblN0YWdlOiA0LFxuICAgIG1heFN0YWdlOiA1LFxuICAgIHN1bW1hcnk6ICdTdWJzaWRpemVkIGNoaWxkY2FyZSBzdXBwb3J0cyB5b3VuZyBmYW1pbGllcywgZ2VudGx5IGxpZnRpbmcgdWx0cmEtbG93IGJpcnRoIHJhdGVzLicsXG4gICAgaW1wYWN0QmFkZ2VzOiBbJ0JpcnRocyArMy41LzFrJywgJ1NjaG9vbHMgKzE1JSddLFxuICAgIGVmZmVjdDogeyBjYnJEZWx0YTogMy41LCBzZWN0b3JCb29zdDogeyBzZWN0b3I6ICdzY2hvb2xzJywgcGVyY2VudDogMC4xNSB9IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NraWxsZWRfaW1taWdyYXRpb24nLFxuICAgIHRpdGxlOiAnU2tpbGxlZCBUYWxlbnQgQ29tcGFjdCcsXG4gICAgdGFnOiAnTGFib3IgUG9saWN5JyxcbiAgICBtaW5TdGFnZTogMyxcbiAgICBtYXhTdGFnZTogNSxcbiAgICBzdW1tYXJ5OiAnV2VsY29tZXMgeW91bmcgcHJvZmVzc2lvbmFscyAoYWdlcyAyMFx1MjAxMzM5KSB0byByZWJhbGFuY2UgYW4gYWdpbmcgd29ya2ZvcmNlLicsXG4gICAgaW1wYWN0QmFkZ2VzOiBbJzIwXHUyMDEzMzkgQ29ob3J0ICsxMCUnLCAnSm9icyArMTIlJ10sXG4gICAgZWZmZWN0OiB7IHdvcmtpbmdJbmZsb3dQY3Q6IDAuMSwgc2VjdG9yQm9vc3Q6IHsgc2VjdG9yOiAnam9icycsIHBlcmNlbnQ6IDAuMTIgfSB9LFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdyb3VwRm9yQ29ob3J0KGluZGV4OiBudW1iZXIpOiBEZXBlbmRlbmN5R3JvdXAge1xuICBpZiAoaW5kZXggPD0gMikgcmV0dXJuICd5b3V0aCc7ICAgICAvLyAwLTQsIDUtOSwgMTAtMTRcbiAgaWYgKGluZGV4IDw9IDEyKSByZXR1cm4gJ3dvcmtpbmcnOyAgLy8gMTUtNjRcbiAgcmV0dXJuICdlbGRlcmx5JzsgICAgICAgICAgICAgICAgICAgLy8gNjUrXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbG9uZUNvaG9ydHMoY29ob3J0czogQ29ob3J0W10pOiBDb2hvcnRbXSB7XG4gIHJldHVybiBjb2hvcnRzLm1hcCgoYykgPT4gKHsgLi4uYyB9KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsQ29ob3J0cygpOiBDb2hvcnRbXSB7XG4gIC8vIFN0YWdlIDEgd2lkZS1iYXNlIHJhcGlkLW1vcnRhbGl0eSBweXJhbWlkICh+MTguNU0gdG90YWwgPSAxOCw1MDAgdGhvdXNhbmRzKVxuICBjb25zdCBiYXNlRGlzdHJpYnV0aW9uID0gW1xuICAgIDE3MjAsIDE0NTAsIDEyNDAsIDEwNzAsIDkzMCwgODEwLCA3MDAsIDYwMCxcbiAgICA1MTAsIDQyNSwgMzQ1LCAyNzAsIDIwMCwgMTM4LCA4NiwgNDgsIDI4LFxuICBdO1xuICByZXR1cm4gQ09IT1JUX0xBQkVMUy5tYXAoKGxhYmVsLCBpbmRleCkgPT4ge1xuICAgIGNvbnN0IGhhbGYgPSBiYXNlRGlzdHJpYnV0aW9uW2luZGV4XTtcbiAgICAvLyBTbGlnaHQgcmVhbGlzdGljIHNleCByYXRpbzogc2xpZ2h0bHkgbW9yZSBtYWxlIGJpcnRocywgc2xpZ2h0bHkgaGlnaGVyIGZlbWFsZSBsb25nZXZpdHlcbiAgICBjb25zdCBtYWxlRmFjdG9yID0gaW5kZXggPCA0ID8gMS4wMjUgOiBpbmRleCA+IDExID8gMC44OCA6IDEuMDtcbiAgICBjb25zdCBmZW1hbGVGYWN0b3IgPSBpbmRleCA8IDQgPyAwLjk3NSA6IGluZGV4ID4gMTEgPyAxLjEyIDogMS4wO1xuICAgIHJldHVybiB7XG4gICAgICBpbmRleCxcbiAgICAgIGxhYmVsLFxuICAgICAgbWluQWdlOiBpbmRleCAqIDUsXG4gICAgICBtYXhBZ2U6IGluZGV4ID09PSAxNiA/IDEwMCA6IGluZGV4ICogNSArIDQsXG4gICAgICBncm91cDogZ3JvdXBGb3JDb2hvcnQoaW5kZXgpLFxuICAgICAgbWFsZTogTWF0aC5yb3VuZChoYWxmICogbWFsZUZhY3RvciksXG4gICAgICBmZW1hbGU6IE1hdGgucm91bmQoaGFsZiAqIGZlbWFsZUZhY3RvciksXG4gICAgfTtcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlR3JvdXBUb3RhbHMoY29ob3J0czogQ29ob3J0W10pOiB7XG4gIHlvdXRoOiBudW1iZXI7XG4gIHdvcmtpbmc6IG51bWJlcjtcbiAgZWxkZXJseTogbnVtYmVyO1xuICB0b3RhbDogbnVtYmVyO1xufSB7XG4gIGxldCB5b3V0aCA9IDA7XG4gIGxldCB3b3JraW5nID0gMDtcbiAgbGV0IGVsZGVybHkgPSAwO1xuICBmb3IgKGNvbnN0IGMgb2YgY29ob3J0cykge1xuICAgIGNvbnN0IHN1bSA9IGMubWFsZSArIGMuZmVtYWxlO1xuICAgIGlmIChjLmdyb3VwID09PSAneW91dGgnKSB5b3V0aCArPSBzdW07XG4gICAgZWxzZSBpZiAoYy5ncm91cCA9PT0gJ3dvcmtpbmcnKSB3b3JraW5nICs9IHN1bTtcbiAgICBlbHNlIGVsZGVybHkgKz0gc3VtO1xuICB9XG4gIHJldHVybiB7IHlvdXRoLCB3b3JraW5nLCBlbGRlcmx5LCB0b3RhbDogeW91dGggKyB3b3JraW5nICsgZWxkZXJseSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZURlcGVuZGVuY3koY29ob3J0czogQ29ob3J0W10pOiBEZXBlbmRlbmN5UmF0aW9zIHtcbiAgY29uc3QgeyB5b3V0aCwgd29ya2luZywgZWxkZXJseSB9ID0gY29tcHV0ZUdyb3VwVG90YWxzKGNvaG9ydHMpO1xuICBjb25zdCBkZW5vbSA9IE1hdGgubWF4KHdvcmtpbmcsIDEpO1xuICBjb25zdCB5ID0gKHlvdXRoIC8gZGVub20pICogMTAwO1xuICBjb25zdCBlID0gKGVsZGVybHkgLyBkZW5vbSkgKiAxMDA7XG4gIHJldHVybiB7XG4gICAgeW91dGg6IE1hdGgucm91bmQoeSAqIDEwKSAvIDEwLFxuICAgIGVsZGVybHk6IE1hdGgucm91bmQoZSAqIDEwKSAvIDEwLFxuICAgIHRvdGFsOiBNYXRoLnJvdW5kKCh5ICsgZSkgKiAxMCkgLyAxMCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsYXNzaWZ5RHRtU3RhZ2UoY2JyOiBudW1iZXIsIGNkcjogbnVtYmVyLCBjb2hvcnRzOiBDb2hvcnRbXSk6IHsgc3RhZ2U6IG51bWJlcjsgbmFtZTogc3RyaW5nIH0ge1xuICBjb25zdCB7IGVsZGVybHksIHRvdGFsIH0gPSBjb21wdXRlR3JvdXBUb3RhbHMoY29ob3J0cyk7XG4gIGNvbnN0IGVsZGVybHlTaGFyZSA9IGVsZGVybHkgLyBNYXRoLm1heCh0b3RhbCwgMSk7XG5cbiAgbGV0IHN0YWdlID0gMTtcbiAgaWYgKGNiciA+PSAyNiAmJiBjZHIgPj0gMjMpIHtcbiAgICBzdGFnZSA9IDE7XG4gIH0gZWxzZSBpZiAoY2JyID49IDI1KSB7XG4gICAgc3RhZ2UgPSAyO1xuICB9IGVsc2UgaWYgKGNiciA+PSAxNSkge1xuICAgIHN0YWdlID0gMztcbiAgfSBlbHNlIGlmIChjYnIgPj0gMTAuNSAmJiBlbGRlcmx5U2hhcmUgPCAwLjIxKSB7XG4gICAgc3RhZ2UgPSA0O1xuICB9IGVsc2Uge1xuICAgIHN0YWdlID0gNTtcbiAgfVxuICBjb25zdCBpbmZvID0gRFRNX1NUQUdFU1tzdGFnZSAtIDFdO1xuICByZXR1cm4geyBzdGFnZSwgbmFtZTogaW5mby5uYW1lIH07XG59XG5cbi8qKlxuICogQWR2YW5jZXMgY29ob3J0cyBieSA1IHllYXJzIChvbmUgNS15ZWFyIGJyYWNrZXQgc3RlcCkuXG4gKiBDYWxsaW5nIHR3aWNlIGFkdmFuY2VzIG9uZSAxMC15ZWFyIGRlY2FkZS5cbiAqL1xuZnVuY3Rpb24gc3RlcENvaG9ydHNGaXZlWWVhcnMoY29ob3J0czogQ29ob3J0W10sIGNicjogbnVtYmVyLCBjZHI6IG51bWJlciwgbGlmZUV4cDogbnVtYmVyKTogQ29ob3J0W10ge1xuICBjb25zdCBuZXh0ID0gY2xvbmVDb2hvcnRzKGNvaG9ydHMpO1xuICBjb25zdCB7IHRvdGFsIH0gPSBjb21wdXRlR3JvdXBUb3RhbHMoY29ob3J0cyk7XG5cbiAgLy8gU3Vydml2YWwgY3VydmUgZHJpdmVuIGJ5IENEUiBhbmQgbGlmZSBleHBlY3RhbmN5XG4gIC8vIEhpZ2hlciBDRFIgcGVuYWxpemVzIGluZmFuY3kgYW5kIGFsbCBhZ2VzOyBoaWdoZXIgbGlmZUV4cCBsaWZ0cyA2MCsgc3Vydml2YWxcbiAgY29uc3QgY2RyTm9ybSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChjZHIgLSA2KSAvIDMwKSk7IC8vIDAgPSB2ZXJ5IGxvdyBtb3J0YWxpdHksIDEgPSBoaWdoIG1vcnRhbGl0eVxuICBjb25zdCBsaWZlQm9udXMgPSBNYXRoLm1heCgtMC4xNSwgTWF0aC5taW4oMC4yOCwgKGxpZmVFeHAgLSA1NSkgLyAxMTApKTtcblxuICBmdW5jdGlvbiBzdXJ2aXZhbDV5KGFnZUlkeDogbnVtYmVyLCBpc0ZlbWFsZTogYm9vbGVhbik6IG51bWJlciB7XG4gICAgY29uc3Qgc2V4Qm9udXMgPSBpc0ZlbWFsZSA/IDAuMDEyIDogMDtcbiAgICBpZiAoYWdlSWR4ID09PSAwKSByZXR1cm4gTWF0aC5taW4oMC45OTIsIDAuOTYgLSBjZHJOb3JtICogMC4xNCArIHNleEJvbnVzKTtcbiAgICBpZiAoYWdlSWR4IDw9IDQpIHJldHVybiBNYXRoLm1pbigwLjk5NiwgMC45ODUgLSBjZHJOb3JtICogMC4wNTUgKyBzZXhCb251cyk7XG4gICAgaWYgKGFnZUlkeCA8PSA5KSByZXR1cm4gTWF0aC5taW4oMC45OTMsIDAuOTc4IC0gY2RyTm9ybSAqIDAuMDY1ICsgc2V4Qm9udXMpO1xuICAgIGlmIChhZ2VJZHggPT09IDEwKSByZXR1cm4gTWF0aC5taW4oMC45ODUsIDAuOTU1IC0gY2RyTm9ybSAqIDAuMDggKyBsaWZlQm9udXMgKiAwLjEyICsgc2V4Qm9udXMpO1xuICAgIGlmIChhZ2VJZHggPT09IDExKSByZXR1cm4gTWF0aC5taW4oMC45NzUsIDAuOTI1IC0gY2RyTm9ybSAqIDAuMDkgKyBsaWZlQm9udXMgKiAwLjIgKyBzZXhCb251cyk7XG4gICAgaWYgKGFnZUlkeCA9PT0gMTIpIHJldHVybiBNYXRoLm1pbigwLjk2LCAwLjg4IC0gY2RyTm9ybSAqIDAuMSArIGxpZmVCb251cyAqIDAuMyArIHNleEJvbnVzKTtcbiAgICBpZiAoYWdlSWR4ID09PSAxMykgcmV0dXJuIE1hdGgubWluKDAuOTMsIDAuODEgLSBjZHJOb3JtICogMC4xMSArIGxpZmVCb251cyAqIDAuNCArIHNleEJvbnVzKTtcbiAgICBpZiAoYWdlSWR4ID09PSAxNCkgcmV0dXJuIE1hdGgubWluKDAuODgsIDAuNzIgLSBjZHJOb3JtICogMC4xMiArIGxpZmVCb251cyAqIDAuNDggKyBzZXhCb251cyk7XG4gICAgaWYgKGFnZUlkeCA9PT0gMTUpIHJldHVybiBNYXRoLm1pbigwLjgwLCAwLjU4IC0gY2RyTm9ybSAqIDAuMTIgKyBsaWZlQm9udXMgKiAwLjU1ICsgc2V4Qm9udXMpO1xuICAgIC8vIDgwKyByZXRlbnRpb25cbiAgICByZXR1cm4gTWF0aC5taW4oMC42MiwgMC4zNiAtIGNkck5vcm0gKiAwLjEgKyBsaWZlQm9udXMgKiAwLjUyICsgc2V4Qm9udXMpO1xuICB9XG5cbiAgLy8gU2hpZnQgY29ob3J0cyB1cHdhcmQgYnkgMSBicmFja2V0ICg1IHllYXJzKVxuICAvLyBUb3AgYnJhY2tldCA4MCsgYWNjdW11bGF0ZXMgc3Vydml2b3JzIGZyb20gNzUtNzkgYW5kIHJldGFpbmVkIDgwK1xuICBuZXh0WzE2XS5tYWxlID0gTWF0aC5yb3VuZChcbiAgICBjb2hvcnRzWzE1XS5tYWxlICogc3Vydml2YWw1eSgxNSwgZmFsc2UpICsgY29ob3J0c1sxNl0ubWFsZSAqIHN1cnZpdmFsNXkoMTYsIGZhbHNlKVxuICApO1xuICBuZXh0WzE2XS5mZW1hbGUgPSBNYXRoLnJvdW5kKFxuICAgIGNvaG9ydHNbMTVdLmZlbWFsZSAqIHN1cnZpdmFsNXkoMTUsIHRydWUpICsgY29ob3J0c1sxNl0uZmVtYWxlICogc3Vydml2YWw1eSgxNiwgdHJ1ZSlcbiAgKTtcblxuICBmb3IgKGxldCBpID0gMTU7IGkgPj0gMTsgaS0tKSB7XG4gICAgbmV4dFtpXS5tYWxlID0gTWF0aC5yb3VuZChjb2hvcnRzW2kgLSAxXS5tYWxlICogc3Vydml2YWw1eShpIC0gMSwgZmFsc2UpKTtcbiAgICBuZXh0W2ldLmZlbWFsZSA9IE1hdGgucm91bmQoY29ob3J0c1tpIC0gMV0uZmVtYWxlICogc3Vydml2YWw1eShpIC0gMSwgdHJ1ZSkpO1xuICB9XG5cbiAgLy8gQmlydGhzIG92ZXIgNSB5ZWFyczogKENCUiAvIDEwMDApICogdG90YWxQb3AgKiA1LCBzY2FsZWQgc2xpZ2h0bHkgYnkgc2hhcmUgb2YgcmVwcm9kdWN0aXZlLWFnZSB3b21lbiAoMTUtNDQpXG4gIGxldCBmZXJ0aWxlV29tZW4gPSAwO1xuICBmb3IgKGxldCBpID0gMzsgaSA8PSA4OyBpKyspIGZlcnRpbGVXb21lbiArPSBjb2hvcnRzW2ldLmZlbWFsZTtcbiAgY29uc3QgZmVydGlsZVNoYXJlID0gZmVydGlsZVdvbWVuIC8gTWF0aC5tYXgodG90YWwsIDEpO1xuICBjb25zdCBmZXJ0aWxlTXVsdGlwbGllciA9IE1hdGgubWF4KDAuNjIsIE1hdGgubWluKDEuMzgsIGZlcnRpbGVTaGFyZSAvIDAuMjIpKTtcbiAgY29uc3QgZml2ZVllYXJCaXJ0aHMgPSAoY2JyIC8gMTAwMCkgKiB0b3RhbCAqIDUgKiBmZXJ0aWxlTXVsdGlwbGllcjtcbiAgY29uc3QgaW5mYW50U3VydiA9IE1hdGgubWluKDAuOTksIDAuOTcgLSBjZHJOb3JtICogMC4xMik7XG4gIGNvbnN0IHN1cnZpdmluZ0JpcnRocyA9IGZpdmVZZWFyQmlydGhzICogaW5mYW50U3VydjtcblxuICBuZXh0WzBdLm1hbGUgPSBNYXRoLm1heCg0MCwgTWF0aC5yb3VuZChzdXJ2aXZpbmdCaXJ0aHMgKiAwLjUxKSk7XG4gIG5leHRbMF0uZmVtYWxlID0gTWF0aC5tYXgoNDAsIE1hdGgucm91bmQoc3Vydml2aW5nQmlydGhzICogMC40OSkpO1xuXG4gIHJldHVybiBuZXh0O1xufVxuXG4vKipcbiAqIE5hdHVyYWwgc2VjdWxhciBkZW1vZ3JhcGhpYyBkcmlmdCBwZXIgZGVjYWRlIHNvIHRoZSBuYXRpb24gbmF0dXJhbGx5IHByb2dyZXNzZXNcbiAqIHRocm91Z2ggRFRNIFN0YWdlcyAxLT41IGFjcm9zcyB0aGUgY2VudHVyeSwgYWNjZWxlcmF0ZWQgb3Igc2hhcGVkIGJ5IHBsYXllciBwb2xpY2llcy5cbiAqL1xuZnVuY3Rpb24gZHJpZnRSYXRlc0Zvck5leHREZWNhZGUoY2JyOiBudW1iZXIsIGNkcjogbnVtYmVyLCBsaWZlRXhwOiBudW1iZXIsIG5leHRSb3VuZDogbnVtYmVyKToge1xuICBjYnI6IG51bWJlcjtcbiAgY2RyOiBudW1iZXI7XG4gIGxpZmVFeHA6IG51bWJlcjtcbn0ge1xuICBsZXQgbmV4dENiciA9IGNicjtcbiAgbGV0IG5leHRDZHIgPSBjZHI7XG4gIGxldCBuZXh0TGlmZSA9IGxpZmVFeHA7XG5cbiAgLy8gRWFybHkgZGVjYWRlczogbW9ydGFsaXR5IGRyb3BzIGZpcnN0IChTdGFnZSAxIC0+IFN0YWdlIDIpXG4gIGlmIChuZXh0Um91bmQgPD0gMykge1xuICAgIG5leHRDZHIgPSBNYXRoLm1heCg3LjUsIGNkciAtIDUuMik7XG4gICAgbmV4dENiciA9IE1hdGgubWF4KDEwLCBjYnIgLSAxLjUpO1xuICAgIG5leHRMaWZlID0gTWF0aC5taW4oODYsIGxpZmVFeHAgKyA0LjIpO1xuICB9IGVsc2UgaWYgKG5leHRSb3VuZCA8PSA2KSB7XG4gICAgLy8gTWlkLWNlbnR1cnk6IGZlcnRpbGl0eSBiZWdpbnMgZmFsbGluZyAoU3RhZ2UgMiAtPiBTdGFnZSAzIC0+IFN0YWdlIDQpXG4gICAgbmV4dENkciA9IE1hdGgubWF4KDYuOCwgY2RyIC0gMi4wKTtcbiAgICBuZXh0Q2JyID0gTWF0aC5tYXgoOC41LCBjYnIgLSA1LjIpO1xuICAgIG5leHRMaWZlID0gTWF0aC5taW4oODcsIGxpZmVFeHAgKyAzLjIpO1xuICB9IGVsc2Uge1xuICAgIC8vIExhdGUgY2VudHVyeTogYWdpbmcgJiBsb3cgZmVydGlsaXR5IChTdGFnZSA0IC0+IFN0YWdlIDUpXG4gICAgbmV4dENkciA9IE1hdGgubWluKDEyLjUsIE1hdGgubWF4KDcuNSwgY2RyICsgMC41KSk7XG4gICAgbmV4dENiciA9IE1hdGgubWF4KDcuMiwgY2JyIC0gMi44KTtcbiAgICBuZXh0TGlmZSA9IE1hdGgubWluKDg5LCBsaWZlRXhwICsgMi4wKTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgY2JyOiBNYXRoLnJvdW5kKG5leHRDYnIgKiAxMCkgLyAxMCxcbiAgICBjZHI6IE1hdGgucm91bmQobmV4dENkciAqIDEwKSAvIDEwLFxuICAgIGxpZmVFeHA6IE1hdGgucm91bmQobmV4dExpZmUgKiAxMCkgLyAxMCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHByb2plY3RDb2hvcnRzKFxuICBjb2hvcnRzOiBDb2hvcnRbXSxcbiAgY2JyOiBudW1iZXIsXG4gIGNkcjogbnVtYmVyLFxuICBsaWZlRXhwOiBudW1iZXIsXG4gIGN1cnJlbnRSb3VuZDogbnVtYmVyLFxuICBkZWNhZGVzQWhlYWQ6IG51bWJlclxuKTogQ29ob3J0W10ge1xuICBsZXQgc2ltQ29ob3J0cyA9IGNsb25lQ29ob3J0cyhjb2hvcnRzKTtcbiAgbGV0IHJDYnIgPSBjYnI7XG4gIGxldCByQ2RyID0gY2RyO1xuICBsZXQgckxpZmUgPSBsaWZlRXhwO1xuXG4gIGZvciAobGV0IGQgPSAxOyBkIDw9IGRlY2FkZXNBaGVhZDsgZCsrKSB7XG4gICAgY29uc3QgZHJpZnRlZCA9IGRyaWZ0UmF0ZXNGb3JOZXh0RGVjYWRlKHJDYnIsIHJDZHIsIHJMaWZlLCBjdXJyZW50Um91bmQgKyBkKTtcbiAgICByQ2JyID0gZHJpZnRlZC5jYnI7XG4gICAgckNkciA9IGRyaWZ0ZWQuY2RyO1xuICAgIHJMaWZlID0gZHJpZnRlZC5saWZlRXhwO1xuICAgIHNpbUNvaG9ydHMgPSBzdGVwQ29ob3J0c0ZpdmVZZWFycyhzaW1Db2hvcnRzLCByQ2JyLCByQ2RyLCByTGlmZSk7XG4gICAgc2ltQ29ob3J0cyA9IHN0ZXBDb2hvcnRzRml2ZVllYXJzKHNpbUNvaG9ydHMsIHJDYnIsIHJDZHIsIHJMaWZlKTtcbiAgfVxuICByZXR1cm4gc2ltQ29ob3J0cztcbn1cblxuLy8gQ2FwYWNpdHkgZ2FpbmVkIHBlciAxIGJ1ZGdldCBwb2ludCAoaW4gdGhvdXNhbmRzIG9mIGNpdGl6ZW5zIHNlcnZlZClcbmV4cG9ydCBjb25zdCBDQVBBQ0lUWV9QRVJfUE9JTlQ6IFJlY29yZDxTZWN0b3JJZCwgbnVtYmVyPiA9IHtcbiAgc2Nob29sczogMTE1MCxcbiAgam9iczogMjQwMCxcbiAgaGVhbHRoY2FyZTogNjUwLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlZnJlc2hGb3JlY2FzdEFuZFNlY3RvcnMoc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gIGNvbnN0IHByb2oxMCA9IHByb2plY3RDb2hvcnRzKHN0YXRlLmNvaG9ydHMsIHN0YXRlLmNiciwgc3RhdGUuY2RyLCBzdGF0ZS5saWZlRXhwLCBzdGF0ZS5yb3VuZCwgMSk7XG4gIGNvbnN0IHByb2oyMCA9IHByb2plY3RDb2hvcnRzKHN0YXRlLmNvaG9ydHMsIHN0YXRlLmNiciwgc3RhdGUuY2RyLCBzdGF0ZS5saWZlRXhwLCBzdGF0ZS5yb3VuZCwgMik7XG4gIHN0YXRlLmZvcmVjYXN0MjB5ID0gcHJvajIwO1xuXG4gIGNvbnN0IG5vd1RvdGFscyA9IGNvbXB1dGVHcm91cFRvdGFscyhzdGF0ZS5jb2hvcnRzKTtcbiAgY29uc3QgdDEwID0gY29tcHV0ZUdyb3VwVG90YWxzKHByb2oxMCk7XG4gIGNvbnN0IHQyMCA9IGNvbXB1dGVHcm91cFRvdGFscyhwcm9qMjApO1xuXG4gIHN0YXRlLnRvdGFsUG9wID0gbm93VG90YWxzLnRvdGFsO1xuICBzdGF0ZS5kZXBlbmRlbmN5ID0gY29tcHV0ZURlcGVuZGVuY3koc3RhdGUuY29ob3J0cyk7XG4gIGNvbnN0IHN0YWdlSW5mbyA9IGNsYXNzaWZ5RHRtU3RhZ2Uoc3RhdGUuY2JyLCBzdGF0ZS5jZHIsIHN0YXRlLmNvaG9ydHMpO1xuICBzdGF0ZS5kdG1TdGFnZSA9IHN0YWdlSW5mby5zdGFnZTtcbiAgc3RhdGUuZHRtU3RhZ2VOYW1lID0gc3RhZ2VJbmZvLm5hbWU7XG5cbiAgY29uc3QgbWFwOiBSZWNvcmQ8U2VjdG9ySWQsIHsgbm93OiBudW1iZXI7IGQxMDogbnVtYmVyOyBkMjA6IG51bWJlciB9PiA9IHtcbiAgICBzY2hvb2xzOiB7IG5vdzogbm93VG90YWxzLnlvdXRoLCBkMTA6IHQxMC55b3V0aCwgZDIwOiB0MjAueW91dGggfSxcbiAgICBqb2JzOiB7IG5vdzogbm93VG90YWxzLndvcmtpbmcsIGQxMDogdDEwLndvcmtpbmcsIGQyMDogdDIwLndvcmtpbmcgfSxcbiAgICBoZWFsdGhjYXJlOiB7IG5vdzogbm93VG90YWxzLmVsZGVybHksIGQxMDogdDEwLmVsZGVybHksIGQyMDogdDIwLmVsZGVybHkgfSxcbiAgfTtcblxuICBmb3IgKGNvbnN0IGlkIG9mIFsnc2Nob29scycsICdqb2JzJywgJ2hlYWx0aGNhcmUnXSBhcyBTZWN0b3JJZFtdKSB7XG4gICAgY29uc3QgcyA9IHN0YXRlLnNlY3RvcnNbaWRdO1xuICAgIHMuZGVtYW5kTm93ID0gbWFwW2lkXS5ub3c7XG4gICAgcy5kZW1hbmQxMHkgPSBtYXBbaWRdLmQxMDtcbiAgICBzLmRlbWFuZDIweSA9IG1hcFtpZF0uZDIwO1xuICAgIHMudXRpbGl6YXRpb24gPSBzLmRlbWFuZE5vdyAvIE1hdGgubWF4KHMuY2FwYWNpdHksIDEpO1xuICAgIHMub3ZlcmxvYWRlZCA9IHMudXRpbGl6YXRpb24gPiAxLjA1O1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsU3RhdGUoYmVzdFNjb3JlID0gMCwgYmVzdEdyYWRlID0gJ1x1MjAxNCcpOiBTaW1TdGF0ZSB7XG4gIGNvbnN0IGNvaG9ydHMgPSBjcmVhdGVJbml0aWFsQ29ob3J0cygpO1xuICBjb25zdCBjYnIgPSAzOC4wO1xuICBjb25zdCBjZHIgPSAyOS41O1xuICBjb25zdCBsaWZlRXhwID0gNDQuMDtcbiAgY29uc3QgdG90YWxzID0gY29tcHV0ZUdyb3VwVG90YWxzKGNvaG9ydHMpO1xuXG4gIGNvbnN0IHNlY3RvcnM6IFJlY29yZDxTZWN0b3JJZCwgU2VjdG9yU3RhdGU+ID0ge1xuICAgIHNjaG9vbHM6IHtcbiAgICAgIGlkOiAnc2Nob29scycsXG4gICAgICBuYW1lOiAnU2Nob29scycsXG4gICAgICB0YXJnZXRHcm91cDogJ3lvdXRoJyxcbiAgICAgIGdyb3VwTGFiZWw6ICdZb3V0aCAwXHUyMDEzMTQnLFxuICAgICAgY2FwYWNpdHk6IE1hdGgucm91bmQodG90YWxzLnlvdXRoICogMS4xMiksXG4gICAgICBwZW5kaW5nMTB5OiAwLFxuICAgICAgcGVuZGluZzIweTogMCxcbiAgICAgIGFsbG9jYXRlZFRoaXNSb3VuZDogMCxcbiAgICAgIGRlbWFuZE5vdzogdG90YWxzLnlvdXRoLFxuICAgICAgZGVtYW5kMTB5OiB0b3RhbHMueW91dGgsXG4gICAgICBkZW1hbmQyMHk6IHRvdGFscy55b3V0aCxcbiAgICAgIHV0aWxpemF0aW9uOiAwLjg5LFxuICAgICAgb3ZlcmxvYWRlZDogZmFsc2UsXG4gICAgfSxcbiAgICBqb2JzOiB7XG4gICAgICBpZDogJ2pvYnMnLFxuICAgICAgbmFtZTogJ0pvYnMgJiBJbmR1c3RyeScsXG4gICAgICB0YXJnZXRHcm91cDogJ3dvcmtpbmcnLFxuICAgICAgZ3JvdXBMYWJlbDogJ1dvcmtpbmcgMTVcdTIwMTM2NCcsXG4gICAgICBjYXBhY2l0eTogTWF0aC5yb3VuZCh0b3RhbHMud29ya2luZyAqIDEuMTIpLFxuICAgICAgcGVuZGluZzEweTogMCxcbiAgICAgIHBlbmRpbmcyMHk6IDAsXG4gICAgICBhbGxvY2F0ZWRUaGlzUm91bmQ6IDAsXG4gICAgICBkZW1hbmROb3c6IHRvdGFscy53b3JraW5nLFxuICAgICAgZGVtYW5kMTB5OiB0b3RhbHMud29ya2luZyxcbiAgICAgIGRlbWFuZDIweTogdG90YWxzLndvcmtpbmcsXG4gICAgICB1dGlsaXphdGlvbjogMC44OSxcbiAgICAgIG92ZXJsb2FkZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAgaGVhbHRoY2FyZToge1xuICAgICAgaWQ6ICdoZWFsdGhjYXJlJyxcbiAgICAgIG5hbWU6ICdIZWFsdGhjYXJlICYgUGVuc2lvbnMnLFxuICAgICAgdGFyZ2V0R3JvdXA6ICdlbGRlcmx5JyxcbiAgICAgIGdyb3VwTGFiZWw6ICdFbGRlcmx5IDY1KycsXG4gICAgICBjYXBhY2l0eTogTWF0aC5yb3VuZCh0b3RhbHMuZWxkZXJseSAqIDEuMjUpLFxuICAgICAgcGVuZGluZzEweTogMCxcbiAgICAgIHBlbmRpbmcyMHk6IDAsXG4gICAgICBhbGxvY2F0ZWRUaGlzUm91bmQ6IDAsXG4gICAgICBkZW1hbmROb3c6IHRvdGFscy5lbGRlcmx5LFxuICAgICAgZGVtYW5kMTB5OiB0b3RhbHMuZWxkZXJseSxcbiAgICAgIGRlbWFuZDIweTogdG90YWxzLmVsZGVybHksXG4gICAgICB1dGlsaXphdGlvbjogMC44LFxuICAgICAgb3ZlcmxvYWRlZDogZmFsc2UsXG4gICAgfSxcbiAgfTtcblxuICBjb25zdCBzdGF0ZTogU2ltU3RhdGUgPSB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIHllYXI6IDE5NTAsXG4gICAgcm91bmQ6IDEsXG4gICAgbWF4Um91bmRzOiAxMCxcbiAgICBjb2hvcnRzLFxuICAgIGRpc3BsYXlDb2hvcnRzOiBjbG9uZUNvaG9ydHMoY29ob3J0cyksXG4gICAgZm9yZWNhc3QyMHk6IGNsb25lQ29ob3J0cyhjb2hvcnRzKSxcbiAgICBjYnIsXG4gICAgY2RyLFxuICAgIGxpZmVFeHAsXG4gICAgZHRtU3RhZ2U6IDEsXG4gICAgZHRtU3RhZ2VOYW1lOiAnSGlnaCBTdGF0aW9uYXJ5JyxcbiAgICB0b3RhbFBvcDogdG90YWxzLnRvdGFsLFxuICAgIGRlcGVuZGVuY3k6IGNvbXB1dGVEZXBlbmRlbmN5KGNvaG9ydHMpLFxuICAgIHN0YWJpbGl0eTogNzgsXG4gICAgc2NvcmU6IDAsXG4gICAgYnVkZ2V0VG90YWw6IDEwLFxuICAgIGJ1ZGdldFJlbWFpbmluZzogMTAsXG4gICAgYnVkZ2V0Qm9udXNQZXJtYW5lbnQ6IDAsXG4gICAgYnJhaW5EcmFpblNoaWVsZDogMCxcbiAgICBzZWN0b3JzLFxuICAgIGVuYWN0ZWRQb2xpY2llczogW10sXG4gICAgYXZhaWxhYmxlUG9saWNpZXM6IFtdLFxuICAgIGFjdGl2ZUV2ZW50OiBudWxsLFxuICAgIGhpc3Rvcnk6IFtdLFxuICAgIHNob3dGb3JlY2FzdE92ZXJsYXk6IHRydWUsXG4gICAgaG92ZXJlZENvaG9ydEluZGV4OiBudWxsLFxuICAgIHNlbGVjdGVkQ29ob3J0SW5kZXg6IG51bGwsXG4gICAgbGFzdFJvdW5kUmVwb3J0OiAnMTk1MCBCYXNlbGluZTogQWxsb2NhdGUgcGxhbm5pbmcgcG9pbnRzIGZvciB0aGUgbmV4dCAyMC15ZWFyIGRlbW9ncmFwaGljIHdhdmUuJyxcbiAgICBjcmlzaXNFbmRlZDogZmFsc2UsXG4gICAgYmVzdFNjb3JlLFxuICAgIGJlc3RHcmFkZSxcbiAgICBvbmJvYXJkaW5nRGlzbWlzc2VkOiBmYWxzZSxcbiAgfTtcblxuICByZWZyZXNoRm9yZWNhc3RBbmRTZWN0b3JzKHN0YXRlKTtcbiAgc3RhdGUuaGlzdG9yeS5wdXNoKG1ha2VTbmFwc2hvdChzdGF0ZSkpO1xuICByZXR1cm4gc3RhdGU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBtYWtlU25hcHNob3Qoc3RhdGU6IFNpbVN0YXRlKTogRGVjYWRlU25hcHNob3Qge1xuICByZXR1cm4ge1xuICAgIHllYXI6IHN0YXRlLnllYXIsXG4gICAgcm91bmQ6IHN0YXRlLnJvdW5kLFxuICAgIHRvdGFsUG9wOiBzdGF0ZS50b3RhbFBvcCxcbiAgICBjYnI6IHN0YXRlLmNicixcbiAgICBjZHI6IHN0YXRlLmNkcixcbiAgICBsaWZlRXhwOiBzdGF0ZS5saWZlRXhwLFxuICAgIGR0bVN0YWdlOiBzdGF0ZS5kdG1TdGFnZSxcbiAgICBzdGFiaWxpdHk6IHN0YXRlLnN0YWJpbGl0eSxcbiAgICBkZXBlbmRlbmN5OiB7IC4uLnN0YXRlLmRlcGVuZGVuY3kgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFsbG9jYXRlU2VjdG9yKHN0YXRlOiBTaW1TdGF0ZSwgc2VjdG9ySWQ6IFNlY3RvcklkLCBkZWx0YTogbnVtYmVyKTogYm9vbGVhbiB7XG4gIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICBjb25zdCBzID0gc3RhdGUuc2VjdG9yc1tzZWN0b3JJZF07XG4gIGlmIChkZWx0YSA+IDAgJiYgc3RhdGUuYnVkZ2V0UmVtYWluaW5nIDw9IDApIHJldHVybiBmYWxzZTtcbiAgaWYgKGRlbHRhIDwgMCAmJiBzLmFsbG9jYXRlZFRoaXNSb3VuZCA8PSAwKSByZXR1cm4gZmFsc2U7XG4gIHMuYWxsb2NhdGVkVGhpc1JvdW5kICs9IGRlbHRhO1xuICBzdGF0ZS5idWRnZXRSZW1haW5pbmcgLT0gZGVsdGE7XG4gIHJldHVybiB0cnVlO1xufVxuXG5mdW5jdGlvbiBjaG9vc2VQb2xpY2llc0ZvclJvdW5kKHN0YXRlOiBTaW1TdGF0ZSk6IFBvbGljeUNhcmRbXSB7XG4gIGNvbnN0IHJlbWFpbmluZyA9IFBPTElDWV9DQVRBTE9HLmZpbHRlcigocCkgPT4gIXN0YXRlLmVuYWN0ZWRQb2xpY2llcy5pbmNsdWRlcyhwLmlkKSk7XG4gIGNvbnN0IHN0YWdlTWF0Y2hlZCA9IHJlbWFpbmluZy5maWx0ZXIoXG4gICAgKHApID0+IHN0YXRlLmR0bVN0YWdlID49IHAubWluU3RhZ2UgJiYgc3RhdGUuZHRtU3RhZ2UgPD0gcC5tYXhTdGFnZVxuICApO1xuICBjb25zdCBwb29sID0gc3RhZ2VNYXRjaGVkLmxlbmd0aCA+PSAzID8gc3RhZ2VNYXRjaGVkIDogcmVtYWluaW5nO1xuICAvLyBEZXRlcm1pbmlzdGljIHlldCB2YXJpZWQgc2VsZWN0aW9uIGJhc2VkIG9uIHJvdW5kXG4gIGNvbnN0IHBpY2tlZDogUG9saWN5Q2FyZFtdID0gW107XG4gIGNvbnN0IGNvcHkgPSBbLi4ucG9vbF07XG4gIHdoaWxlIChwaWNrZWQubGVuZ3RoIDwgMyAmJiBjb3B5Lmxlbmd0aCA+IDApIHtcbiAgICBjb25zdCBpZHggPSAoc3RhdGUucm91bmQgKiA3ICsgcGlja2VkLmxlbmd0aCAqIDMpICUgY29weS5sZW5ndGg7XG4gICAgcGlja2VkLnB1c2goY29weS5zcGxpY2UoaWR4LCAxKVswXSk7XG4gIH1cbiAgcmV0dXJuIHBpY2tlZDtcbn1cblxuZnVuY3Rpb24gbWF5YmVUcmlnZ2VyU2hvY2tFdmVudChzdGF0ZTogU2ltU3RhdGUpOiBTaG9ja0V2ZW50IHwgbnVsbCB7XG4gIC8vIFNjcmlwdGVkIHJlYWxpc3RpYyBkZW1vZ3JhcGhpYyBzaG9ja3MgYXQga2V5IGRlY2FkZXNcbiAgaWYgKHN0YXRlLnllYXIgPT09IDE5NzApIHtcbiAgICAvLyBQb3N0LXdhciAvIERldmVsb3BtZW50IEJhYnkgQm9vbVxuICAgIHN0YXRlLmNvaG9ydHNbMF0ubWFsZSA9IE1hdGgucm91bmQoc3RhdGUuY29ob3J0c1swXS5tYWxlICogMS4yNCk7XG4gICAgc3RhdGUuY29ob3J0c1swXS5mZW1hbGUgPSBNYXRoLnJvdW5kKHN0YXRlLmNvaG9ydHNbMF0uZmVtYWxlICogMS4yNCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnYmFieV9ib29tJyxcbiAgICAgIHRpdGxlOiAnR2VuZXJhdGlvbmFsIEJhYnkgQm9vbScsXG4gICAgICBiYWRnZTogJ0RFTU9HUkFQSElDIFNVUkdFJyxcbiAgICAgIHRvbmU6ICdtaXhlZCcsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ1Jpc2luZyBvcHRpbWlzbSBhbmQgaW1wcm92ZWQgbWF0ZXJuYWwgaGVhbHRoIHNwYXJrZWQgYSBzdWRkZW4gc3VyZ2UgaW4gYmlydGhzLiBFeHBlY3QgYSBzaGFycCB3YXZlIGhpdHRpbmcgU2Nob29scyBub3cgYW5kIEpvYnMgaW4gMjAgeWVhcnMuJyxcbiAgICAgIGltcGFjdFN1bW1hcnk6ICdBZ2UgMFx1MjAxMzQgY29ob3J0ICsyNCUgaW1tZWRpYXRlbHknLFxuICAgICAgeWVhclRyaWdnZXJlZDogc3RhdGUueWVhcixcbiAgICB9O1xuICB9XG5cbiAgaWYgKHN0YXRlLnllYXIgPT09IDE5OTApIHtcbiAgICAvLyBTa2lsbGVkIFdvcmtlciBFbWlncmF0aW9uIChCcmFpbiBEcmFpbilcbiAgICBjb25zdCBzaHJpbmsgPSAwLjE2ICogKDEgLSBzdGF0ZS5icmFpbkRyYWluU2hpZWxkKTtcbiAgICBmb3IgKGxldCBpID0gNDsgaSA8PSA3OyBpKyspIHtcbiAgICAgIC8vIEFnZXMgMjAtMzlcbiAgICAgIHN0YXRlLmNvaG9ydHNbaV0ubWFsZSA9IE1hdGgucm91bmQoc3RhdGUuY29ob3J0c1tpXS5tYWxlICogKDEgLSBzaHJpbmspKTtcbiAgICAgIHN0YXRlLmNvaG9ydHNbaV0uZmVtYWxlID0gTWF0aC5yb3VuZChzdGF0ZS5jb2hvcnRzW2ldLmZlbWFsZSAqICgxIC0gc2hyaW5rKSk7XG4gICAgfVxuICAgIGNvbnN0IHBjdFRleHQgPSBNYXRoLnJvdW5kKHNocmluayAqIDEwMCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnYnJhaW5fZHJhaW4nLFxuICAgICAgdGl0bGU6ICdTa2lsbGVkIFdvcmtlciBFbWlncmF0aW9uIChCcmFpbiBEcmFpbiknLFxuICAgICAgYmFkZ2U6ICdMQUJPUiBTSE9DSycsXG4gICAgICB0b25lOiAnd2FybmluZycsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgc3RhdGUuYnJhaW5EcmFpblNoaWVsZCA+IDBcbiAgICAgICAgICA/IGBHbG9iYWwgY29tcGV0aXRpb24gZHJldyB5b3VuZyBwcm9mZXNzaW9uYWxzIGFicm9hZCwgdGhvdWdoIHlvdXIgU1RFTSAmIFJlc2VhcmNoIEdyYW50cyBjdXQgbG9zc2VzIGluIGhhbGYuYFxuICAgICAgICAgIDogYEZvcmVpZ24gdGVjaCBodWJzIHJlY3J1aXRlZCB0aG91c2FuZHMgb2YgeW91bmcgYWR1bHRzIChhZ2VzIDIwXHUyMDEzMzkpLCBzaHJpbmtpbmcgeW91ciB3b3JraW5nLWFnZSBiYXNlIGFuZCByYWlzaW5nIGRlcGVuZGVuY3kgcmF0aW9zLmAsXG4gICAgICBpbXBhY3RTdW1tYXJ5OiBgQWdlcyAyMFx1MjAxMzM5IHNocnVuayBieSAtJHtwY3RUZXh0fSVgLFxuICAgICAgeWVhclRyaWdnZXJlZDogc3RhdGUueWVhcixcbiAgICB9O1xuICB9XG5cbiAgaWYgKHN0YXRlLnllYXIgPT09IDIwMjApIHtcbiAgICAvLyBMb25nZXZpdHkgQnJlYWt0aHJvdWdoXG4gICAgc3RhdGUubGlmZUV4cCA9IE1hdGgubWluKDkxLCBNYXRoLnJvdW5kKChzdGF0ZS5saWZlRXhwICsgNC41KSAqIDEwKSAvIDEwKTtcbiAgICBmb3IgKGxldCBpID0gMTM7IGkgPD0gMTY7IGkrKykge1xuICAgICAgc3RhdGUuY29ob3J0c1tpXS5tYWxlID0gTWF0aC5yb3VuZChzdGF0ZS5jb2hvcnRzW2ldLm1hbGUgKiAxLjE4KTtcbiAgICAgIHN0YXRlLmNvaG9ydHNbaV0uZmVtYWxlID0gTWF0aC5yb3VuZChzdGF0ZS5jb2hvcnRzW2ldLmZlbWFsZSAqIDEuMTgpO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgaWQ6ICdsb25nZXZpdHlfbGVhcCcsXG4gICAgICB0aXRsZTogJ0xvbmdldml0eSBCcmVha3Rocm91Z2gnLFxuICAgICAgYmFkZ2U6ICdNRURJQ0FMIExFQVAnLFxuICAgICAgdG9uZTogJ3Bvc2l0aXZlJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQnJlYWt0aHJvdWdoIGNhcmRpb3Zhc2N1bGFyIGFuZCBwcmV2ZW50YXRpdmUgdGhlcmFwaWVzIGV4dGVuZCBsaWZlc3BhbnMgZHJhbWF0aWNhbGx5LiBFbGRlcmx5IGNvaG9ydHMgc3dlbGxcdTIwMTRwcmVwYXJlIEhlYWx0aGNhcmUgJiBQZW5zaW9ucyEnLFxuICAgICAgaW1wYWN0U3VtbWFyeTogJ0xpZmUgRXhwICs0LjV5IFx1MDBCNyBBZ2VzIDY1KyBpbmNyZWFzZWQgKzE4JScsXG4gICAgICB5ZWFyVHJpZ2dlcmVkOiBzdGF0ZS55ZWFyLFxuICAgIH07XG4gIH1cblxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFkdmFuY2VEZWNhZGUoc3RhdGU6IFNpbVN0YXRlKToge1xuICBvdmVybG9hZGVkU2VjdG9yczogU2VjdG9ySWRbXTtcbiAgdHJpZ2dlcmVkRXZlbnQ6IFNob2NrRXZlbnQgfCBudWxsO1xuICBlbmRlZDogYm9vbGVhbjtcbn0ge1xuICAvLyAxLiBBcHBseSBpbmZyYXN0cnVjdHVyZSBidWlsZCBwaXBlbGluZTpcbiAgLy8gRWFjaCBwb2ludCBpbnZlc3RlZCB0aGlzIHJvdW5kIGRlbGl2ZXJzIDQ1JSBpbW1lZGlhdGVseSAobmV4dCBkZWNhZGUpIGFuZCA1NSUgaW4gMjAgeWVhcnNcbiAgZm9yIChjb25zdCBpZCBvZiBbJ3NjaG9vbHMnLCAnam9icycsICdoZWFsdGhjYXJlJ10gYXMgU2VjdG9ySWRbXSkge1xuICAgIGNvbnN0IHMgPSBzdGF0ZS5zZWN0b3JzW2lkXTtcbiAgICBjb25zdCBhZGRlZCA9IHMuYWxsb2NhdGVkVGhpc1JvdW5kICogQ0FQQUNJVFlfUEVSX1BPSU5UW2lkXTtcbiAgICBjb25zdCBpbW1lZGlhdGUgPSBNYXRoLnJvdW5kKGFkZGVkICogMC40NSk7XG4gICAgY29uc3QgZGVsYXllZCA9IE1hdGgucm91bmQoYWRkZWQgKiAwLjU1KTtcblxuICAgIC8vIFN1YnRsZSBkZXByZWNpYXRpb24gKDMlKSBzbyBpZGxlIGluZnJhc3RydWN0dXJlIGFnZXMgcmVhbGlzdGljYWxseVxuICAgIHMuY2FwYWNpdHkgPSBNYXRoLnJvdW5kKHMuY2FwYWNpdHkgKiAwLjk3ICsgcy5wZW5kaW5nMTB5ICsgaW1tZWRpYXRlKTtcbiAgICBzLnBlbmRpbmcxMHkgPSBzLnBlbmRpbmcyMHkgKyBkZWxheWVkO1xuICAgIHMucGVuZGluZzIweSA9IDA7XG4gICAgcy5hbGxvY2F0ZWRUaGlzUm91bmQgPSAwO1xuICB9XG5cbiAgLy8gMi4gQWR2YW5jZSB0aW1lICYgZHJpZnQgdml0YWwgcmF0ZXNcbiAgc3RhdGUueWVhciArPSAxMDtcbiAgc3RhdGUucm91bmQgKz0gMTtcblxuICBjb25zdCBkcmlmdGVkID0gZHJpZnRSYXRlc0Zvck5leHREZWNhZGUoc3RhdGUuY2JyLCBzdGF0ZS5jZHIsIHN0YXRlLmxpZmVFeHAsIHN0YXRlLnJvdW5kKTtcbiAgc3RhdGUuY2JyID0gZHJpZnRlZC5jYnI7XG4gIHN0YXRlLmNkciA9IGRyaWZ0ZWQuY2RyO1xuICBzdGF0ZS5saWZlRXhwID0gZHJpZnRlZC5saWZlRXhwO1xuXG4gIC8vIDMuIFN0ZXAgcG9wdWxhdGlvbiBjb2hvcnRzIHR3aWNlICgyIFx1MDBENyA1IHllYXJzID0gMTAgeWVhcnMpXG4gIHN0YXRlLmNvaG9ydHMgPSBzdGVwQ29ob3J0c0ZpdmVZZWFycyhzdGF0ZS5jb2hvcnRzLCBzdGF0ZS5jYnIsIHN0YXRlLmNkciwgc3RhdGUubGlmZUV4cCk7XG4gIHN0YXRlLmNvaG9ydHMgPSBzdGVwQ29ob3J0c0ZpdmVZZWFycyhzdGF0ZS5jb2hvcnRzLCBzdGF0ZS5jYnIsIHN0YXRlLmNkciwgc3RhdGUubGlmZUV4cCk7XG5cbiAgLy8gNC4gTWF5YmUgdHJpZ2dlciBhIGRyYW1hdGljIGRlbW9ncmFwaGljIGV2ZW50XG4gIGNvbnN0IHRyaWdnZXJlZEV2ZW50ID0gbWF5YmVUcmlnZ2VyU2hvY2tFdmVudChzdGF0ZSk7XG4gIHN0YXRlLmFjdGl2ZUV2ZW50ID0gdHJpZ2dlcmVkRXZlbnQ7XG5cbiAgLy8gNS4gUmVjb21wdXRlIHRvdGFscywgZGVwZW5kZW5jeSByYXRpb3MsIERUTSBzdGFnZSwgYW5kIHNlY3RvciB1dGlsaXphdGlvbnNcbiAgcmVmcmVzaEZvcmVjYXN0QW5kU2VjdG9ycyhzdGF0ZSk7XG5cbiAgLy8gNi4gU2NvcmUgJiBTdGFiaWxpdHkgZXZhbHVhdGlvblxuICBjb25zdCBvdmVybG9hZGVkU2VjdG9yczogU2VjdG9ySWRbXSA9IFtdO1xuICBsZXQgc3RhYmlsaXR5RGVsdGEgPSAwO1xuICBsZXQgcm91bmRTY29yZSA9IDA7XG5cbiAgZm9yIChjb25zdCBpZCBvZiBbJ3NjaG9vbHMnLCAnam9icycsICdoZWFsdGhjYXJlJ10gYXMgU2VjdG9ySWRbXSkge1xuICAgIGNvbnN0IHMgPSBzdGF0ZS5zZWN0b3JzW2lkXTtcbiAgICBpZiAocy51dGlsaXphdGlvbiA+IDEuMDUpIHtcbiAgICAgIG92ZXJsb2FkZWRTZWN0b3JzLnB1c2goaWQpO1xuICAgICAgY29uc3QgZXhjZXNzID0gcy51dGlsaXphdGlvbiAtIDEuMDU7XG4gICAgICBjb25zdCBwZW5hbHR5ID0gTWF0aC5taW4oMTgsIE1hdGguY2VpbChleGNlc3MgKiAzOCkgKyA0KTtcbiAgICAgIHN0YWJpbGl0eURlbHRhIC09IHBlbmFsdHk7XG4gICAgfSBlbHNlIGlmIChzLnV0aWxpemF0aW9uID49IDAuNzIpIHtcbiAgICAgIC8vIFN3ZWV0IHNwb3Q6IGVmZmljaWVudCBwbGFubmluZyB3aXRob3V0IG1hc3NpdmUgd2FzdGVcbiAgICAgIHN0YWJpbGl0eURlbHRhICs9IDIuNTtcbiAgICAgIHJvdW5kU2NvcmUgKz0gMTIwO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGFiaWxpdHlEZWx0YSArPSAxLjU7XG4gICAgICByb3VuZFNjb3JlICs9IDg1O1xuICAgIH1cbiAgfVxuXG4gIGlmIChvdmVybG9hZGVkU2VjdG9ycy5sZW5ndGggPT09IDApIHtcbiAgICByb3VuZFNjb3JlICs9IDE1MDsgLy8gQWxsIHNlY3RvcnMgYmFsYW5jZWQgYm9udXNcbiAgfVxuXG4gIC8vIERlbW9ncmFwaGljIGRpdmlkZW5kIGJvbnVzOiBoZWFsdGh5IHRvdGFsIGRlcGVuZGVuY3kgcmF0aW8gKDwgNjUpIGFkZHMgZXh0cmEgYnVkZ2V0ICYgc2NvcmVcbiAgY29uc3QgZGl2aWRlbmRCb251cyA9IHN0YXRlLmRlcGVuZGVuY3kudG90YWwgPCA2MiA/IDIgOiBzdGF0ZS5kZXBlbmRlbmN5LnRvdGFsIDwgNzUgPyAxIDogMDtcbiAgcm91bmRTY29yZSArPSBkaXZpZGVuZEJvbnVzICogNDU7XG5cbiAgc3RhdGUuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLnN0YWJpbGl0eSArIHN0YWJpbGl0eURlbHRhKSkpO1xuICBzdGF0ZS5zY29yZSArPSBNYXRoLnJvdW5kKHJvdW5kU2NvcmUgKiAoMC42ICsgc3RhdGUuc3RhYmlsaXR5IC8gMTYwKSk7XG5cbiAgLy8gTmV4dCByb3VuZCBidWRnZXRcbiAgc3RhdGUuYnVkZ2V0VG90YWwgPSBNYXRoLm1pbigxNiwgMTAgKyBkaXZpZGVuZEJvbnVzICsgc3RhdGUuYnVkZ2V0Qm9udXNQZXJtYW5lbnQpO1xuICBzdGF0ZS5idWRnZXRSZW1haW5pbmcgPSBzdGF0ZS5idWRnZXRUb3RhbDtcblxuICAvLyBCdWlsZCBjb25jaXNlIGRlY2FkZSByZXBvcnRcbiAgaWYgKG92ZXJsb2FkZWRTZWN0b3JzLmxlbmd0aCA9PT0gMCkge1xuICAgIHN0YXRlLmxhc3RSb3VuZFJlcG9ydCA9IGAke3N0YXRlLnllYXJ9OiBBbGwgc2VjdG9ycyBiYWxhbmNlZCEgU3RhYmlsaXR5ICR7c3RhYmlsaXR5RGVsdGEgPj0gMCA/ICcrJyA6ICcnfSR7TWF0aC5yb3VuZChzdGFiaWxpdHlEZWx0YSl9JSR7ZGl2aWRlbmRCb251cyA+IDAgPyBgIFx1MDBCNyBEZW1vZ3JhcGhpYyBEaXZpZGVuZCAoKyR7ZGl2aWRlbmRCb251c30gcHRzKWAgOiAnJ30uYDtcbiAgfSBlbHNlIHtcbiAgICBjb25zdCBuYW1lcyA9IG92ZXJsb2FkZWRTZWN0b3JzLm1hcCgoaWQpID0+IHN0YXRlLnNlY3RvcnNbaWRdLm5hbWUpLmpvaW4oJyAmICcpO1xuICAgIHN0YXRlLmxhc3RSb3VuZFJlcG9ydCA9IGAke3N0YXRlLnllYXJ9OiAke25hbWVzfSBvdmVybG9hZGVkISBTdGFiaWxpdHkgJHtNYXRoLnJvdW5kKHN0YWJpbGl0eURlbHRhKX0lLmA7XG4gIH1cblxuICBzdGF0ZS5oaXN0b3J5LnB1c2gobWFrZVNuYXBzaG90KHN0YXRlKSk7XG5cbiAgLy8gNy4gQ2hlY2sgZW5kIGNvbmRpdGlvbnNcbiAgaWYgKHN0YXRlLnN0YWJpbGl0eSA8PSAwKSB7XG4gICAgc3RhdGUuY3Jpc2lzRW5kZWQgPSB0cnVlO1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgcmV0dXJuIHsgb3ZlcmxvYWRlZFNlY3RvcnMsIHRyaWdnZXJlZEV2ZW50LCBlbmRlZDogdHJ1ZSB9O1xuICB9XG5cbiAgaWYgKHN0YXRlLnllYXIgPj0gMjA1MCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgcmV0dXJuIHsgb3ZlcmxvYWRlZFNlY3RvcnMsIHRyaWdnZXJlZEV2ZW50LCBlbmRlZDogdHJ1ZSB9O1xuICB9XG5cbiAgLy8gOC4gVHJhbnNpdGlvbiB0byBFdmVudCBtb2RhbCAoaWYgYW55KSBvciBQb2xpY3kgUmVmb3JtIG1vZGFsXG4gIHN0YXRlLmF2YWlsYWJsZVBvbGljaWVzID0gY2hvb3NlUG9saWNpZXNGb3JSb3VuZChzdGF0ZSk7XG4gIGlmICh0cmlnZ2VyZWRFdmVudCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdldmVudCc7XG4gIH0gZWxzZSBpZiAoc3RhdGUuYXZhaWxhYmxlUG9saWNpZXMubGVuZ3RoID4gMCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdwb2xpY3knO1xuICB9IGVsc2Uge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgfVxuXG4gIHJldHVybiB7IG92ZXJsb2FkZWRTZWN0b3JzLCB0cmlnZ2VyZWRFdmVudCwgZW5kZWQ6IGZhbHNlIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhcHBseVBvbGljeShzdGF0ZTogU2ltU3RhdGUsIHBvbGljeUlkOiBzdHJpbmcpOiBQb2xpY3lDYXJkIHwgbnVsbCB7XG4gIGNvbnN0IGNhcmQgPSBzdGF0ZS5hdmFpbGFibGVQb2xpY2llcy5maW5kKChwKSA9PiBwLmlkID09PSBwb2xpY3lJZCk7XG4gIGlmICghY2FyZCkgcmV0dXJuIG51bGw7XG5cbiAgc3RhdGUuZW5hY3RlZFBvbGljaWVzLnB1c2goY2FyZC5pZCk7XG4gIGNvbnN0IGVmZiA9IGNhcmQuZWZmZWN0O1xuXG4gIGlmIChlZmYuY2JyRGVsdGEpIHtcbiAgICBzdGF0ZS5jYnIgPSBNYXRoLm1heCg2LjUsIE1hdGgubWluKDQ0LCBNYXRoLnJvdW5kKChzdGF0ZS5jYnIgKyBlZmYuY2JyRGVsdGEpICogMTApIC8gMTApKTtcbiAgfVxuICBpZiAoZWZmLmNkckRlbHRhKSB7XG4gICAgc3RhdGUuY2RyID0gTWF0aC5tYXgoNS41LCBNYXRoLm1pbigzNiwgTWF0aC5yb3VuZCgoc3RhdGUuY2RyICsgZWZmLmNkckRlbHRhKSAqIDEwKSAvIDEwKSk7XG4gIH1cbiAgaWYgKGVmZi5saWZlRXhwRGVsdGEpIHtcbiAgICBzdGF0ZS5saWZlRXhwID0gTWF0aC5taW4oOTIsIE1hdGgucm91bmQoKHN0YXRlLmxpZmVFeHAgKyBlZmYubGlmZUV4cERlbHRhKSAqIDEwKSAvIDEwKTtcbiAgfVxuICBpZiAoZWZmLmJ1ZGdldEJvbnVzKSB7XG4gICAgc3RhdGUuYnVkZ2V0Qm9udXNQZXJtYW5lbnQgKz0gZWZmLmJ1ZGdldEJvbnVzO1xuICAgIHN0YXRlLmJ1ZGdldFRvdGFsID0gTWF0aC5taW4oMTYsIHN0YXRlLmJ1ZGdldFRvdGFsICsgZWZmLmJ1ZGdldEJvbnVzKTtcbiAgICBzdGF0ZS5idWRnZXRSZW1haW5pbmcgPSBNYXRoLm1pbigxNiwgc3RhdGUuYnVkZ2V0UmVtYWluaW5nICsgZWZmLmJ1ZGdldEJvbnVzKTtcbiAgfVxuICBpZiAoZWZmLnNlY3RvckJvb3N0KSB7XG4gICAgY29uc3QgcyA9IHN0YXRlLnNlY3RvcnNbZWZmLnNlY3RvckJvb3N0LnNlY3Rvcl07XG4gICAgcy5jYXBhY2l0eSA9IE1hdGgucm91bmQocy5jYXBhY2l0eSAqICgxICsgZWZmLnNlY3RvckJvb3N0LnBlcmNlbnQpKTtcbiAgfVxuICBpZiAoZWZmLmJyYWluRHJhaW5TaGllbGQpIHtcbiAgICBzdGF0ZS5icmFpbkRyYWluU2hpZWxkID0gTWF0aC5taW4oMC44LCBzdGF0ZS5icmFpbkRyYWluU2hpZWxkICsgZWZmLmJyYWluRHJhaW5TaGllbGQpO1xuICB9XG4gIGlmIChlZmYud29ya2luZ0luZmxvd1BjdCkge1xuICAgIGZvciAobGV0IGkgPSA0OyBpIDw9IDc7IGkrKykge1xuICAgICAgc3RhdGUuY29ob3J0c1tpXS5tYWxlID0gTWF0aC5yb3VuZChzdGF0ZS5jb2hvcnRzW2ldLm1hbGUgKiAoMSArIGVmZi53b3JraW5nSW5mbG93UGN0KSk7XG4gICAgICBzdGF0ZS5jb2hvcnRzW2ldLmZlbWFsZSA9IE1hdGgucm91bmQoc3RhdGUuY29ob3J0c1tpXS5mZW1hbGUgKiAoMSArIGVmZi53b3JraW5nSW5mbG93UGN0KSk7XG4gICAgfVxuICB9XG5cbiAgc3RhdGUuc2NvcmUgKz0gMTAwO1xuICByZWZyZXNoRm9yZWNhc3RBbmRTZWN0b3JzKHN0YXRlKTtcbiAgc3RhdGUubGFzdFJvdW5kUmVwb3J0ID0gYFBvbGljeSBFbmFjdGVkOiAke2NhcmQudGl0bGV9LiBGb3JlY2FzdCB1cGRhdGVkIGZvciAke3N0YXRlLnllYXIgKyAyMH0uYDtcbiAgc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICByZXR1cm4gY2FyZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVGaW5hbEdyYWRlKHN0YXRlOiBTaW1TdGF0ZSk6IHsgZ3JhZGU6IHN0cmluZzsgdmVyZGljdDogc3RyaW5nIH0ge1xuICBpZiAoc3RhdGUuY3Jpc2lzRW5kZWQpIHtcbiAgICByZXR1cm4ge1xuICAgICAgZ3JhZGU6ICdEJyxcbiAgICAgIHZlcmRpY3Q6ICdJbmZyYXN0cnVjdHVyZSBjb2xsYXBzZWQgdW5kZXIgdW5hZGRyZXNzZWQgZGVtb2dyYXBoaWMgc3RyYWluIGJlZm9yZSAyMDUwLicsXG4gICAgfTtcbiAgfVxuICBjb25zdCBhdmdTdGFiaWxpdHkgPVxuICAgIHN0YXRlLmhpc3RvcnkucmVkdWNlKChhY2MsIGgpID0+IGFjYyArIGguc3RhYmlsaXR5LCAwKSAvIE1hdGgubWF4KHN0YXRlLmhpc3RvcnkubGVuZ3RoLCAxKTtcblxuICBpZiAoc3RhdGUuc2NvcmUgPj0gNDMwMCAmJiBhdmdTdGFiaWxpdHkgPj0gNzYpIHtcbiAgICByZXR1cm4ge1xuICAgICAgZ3JhZGU6ICdTJyxcbiAgICAgIHZlcmRpY3Q6ICdNYXN0ZXIgRGVtb2dyYXBoZXIhIFlvdXIgMjAteWVhciBmb3Jlc2lnaHQgZ3VpZGVkIHRoZSBuYXRpb24gc21vb3RobHkgYWNyb3NzIGFsbCBEVE0gdHJhbnNpdGlvbnMuJyxcbiAgICB9O1xuICB9XG4gIGlmIChzdGF0ZS5zY29yZSA+PSAzNTAwICYmIGF2Z1N0YWJpbGl0eSA+PSA2NSkge1xuICAgIHJldHVybiB7XG4gICAgICBncmFkZTogJ0EnLFxuICAgICAgdmVyZGljdDogJ0V4ZW1wbGFyeSBQbGFubmluZyEgU2Nob29scywgam9icywgYW5kIGVsZGVyY2FyZSBrZXB0IHBhY2Ugd2l0aCBldmVyeSBnZW5lcmF0aW9uYWwgd2F2ZS4nLFxuICAgIH07XG4gIH1cbiAgaWYgKHN0YXRlLnNjb3JlID49IDI3MDAgJiYgYXZnU3RhYmlsaXR5ID49IDUwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGdyYWRlOiAnQicsXG4gICAgICB2ZXJkaWN0OiAnU29saWQgU3Rld2FyZHNoaXAuIEEgZmV3IGluZnJhc3RydWN0dXJlIGJvdHRsZW5lY2tzIGFwcGVhcmVkLCBidXQgbmF0aW9uYWwgc3RhYmlsaXR5IGhlbGQgZmlybS4nLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBncmFkZTogJ0MnLFxuICAgIHZlcmRpY3Q6ICdUdXJidWxlbnQgQ2VudHVyeS4gU3VkZGVuIHlvdXRoIGJ1bGdlcyBhbmQgYWdpbmcgY29ob3J0cyBzdHJhaW5lZCBwdWJsaWMgY2FwYWNpdHkuJyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFBvcCh0aG91c2FuZHM6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmICh0aG91c2FuZHMgPj0gMTAwMCkge1xuICAgIHJldHVybiBgJHsodGhvdXNhbmRzIC8gMTAwMCkudG9GaXhlZCgyKX1NYDtcbiAgfVxuICByZXR1cm4gYCR7TWF0aC5yb3VuZCh0aG91c2FuZHMpfUtgO1xufVxuIiwgImltcG9ydCB7IENPSE9SVF9MQUJFTFMsIERUTV9TVEFHRVMsIGZvcm1hdFBvcCB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IENvaG9ydCwgU2VjdG9ySWQsIFNpbVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBCYXJSZWN0IHtcbiAgaW5kZXg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIHhMZWZ0OiBudW1iZXI7XG4gIHhSaWdodDogbnVtYmVyO1xufVxuXG4vLyA1IGljb25pYyBEVE0gc3RhZ2Ugc2lsaG91ZXR0ZSBzaGFwZXMgKGluIHRob3VzYW5kcyBwZXIgc2V4KSBmb3IgdGhlIGxpdmUgdGl0bGUgYmFja2Ryb3BcbmNvbnN0IERFTU9fU1RBR0VfU0hBUEVTOiBudW1iZXJbXVtdID0gW1xuICAvLyBTdGFnZSAxOiBXaWRlIGNvbmNhdmUgYmFzZVxuICBbMTc1MCwgMTQ2MCwgMTIyMCwgMTAyMCwgODYwLCA3MjAsIDYwMCwgNDkwLCAzOTAsIDMwNSwgMjM1LCAxNzUsIDEyNSwgODIsIDQ4LCAyNSwgMTJdLFxuICAvLyBTdGFnZSAyOiBFeHBhbmRpbmcgc3RlZXAgdHJpYW5nbGVcbiAgWzIxNTAsIDE5MjAsIDE2OTAsIDE0NjAsIDEyNTAsIDEwNjAsIDg5MCwgNzQwLCA2MDUsIDQ4NSwgMzg1LCAzMDAsIDIyNSwgMTYwLCAxMDUsIDYyLCAzNF0sXG4gIC8vIFN0YWdlIDM6IEJ1bGdpbmcgYmVlaGl2ZSAvIGRpdmlkZW5kXG4gIFsxMzUwLCAxNTIwLCAxNjgwLCAxNzgwLCAxODIwLCAxNzQwLCAxNTkwLCAxNDEwLCAxMjEwLCAxMDIwLCA4NDAsIDY3MCwgNTIwLCAzOTAsIDI3NSwgMTc1LCAxMDVdLFxuICAvLyBTdGFnZSA0OiBCYWxhbmNlZCBjb2x1bW5cbiAgWzExMjAsIDExNDAsIDExODAsIDEyMjAsIDEyNTAsIDEyNzAsIDEyOTAsIDEyODAsIDEyNjAsIDEyMjAsIDExNjAsIDEwODAsIDk5MCwgODcwLCA3MjAsIDU0MCwgMzYwXSxcbiAgLy8gU3RhZ2UgNTogSW52ZXJ0ZWQgYWdpbmcgdXJuXG4gIFs2ODAsIDc0MCwgODIwLCA5MjAsIDEwNDAsIDExNjAsIDEyOTAsIDEzOTAsIDE0NTAsIDE0ODAsIDE0NjAsIDEzOTAsIDEyOTAsIDExNjAsIDk5MCwgNzgwLCA1NjBdLFxuXTtcblxuZXhwb3J0IGNsYXNzIFB5cmFtaWRSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDgwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA1NjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBiYXJSZWN0czogQmFyUmVjdFtdID0gW107XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8PSAwIHx8IHJlY3QuaGVpZ2h0IDw9IDApIHJldHVybjtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLnJvdW5kKHJlY3Qud2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChyZWN0LmhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgfVxuXG4gIHN0ZXBBbmltYXRpb24oc3RhdGU6IFNpbVN0YXRlLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcbiAgICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZSBkaXNwbGF5Q29ob3J0cyB0b3dhcmQgbGl2ZSBjb2hvcnRzXG4gICAgY29uc3QgcmF0ZSA9IE1hdGgubWluKDEsIGR0ICogNi41KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0YXRlLmNvaG9ydHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHN0YXRlLmNvaG9ydHNbaV07XG4gICAgICBjb25zdCBkaXNwID0gc3RhdGUuZGlzcGxheUNvaG9ydHNbaV07XG4gICAgICBkaXNwLm1hbGUgKz0gKHRhcmdldC5tYWxlIC0gZGlzcC5tYWxlKSAqIHJhdGU7XG4gICAgICBkaXNwLmZlbWFsZSArPSAodGFyZ2V0LmZlbWFsZSAtIGRpc3AuZmVtYWxlKSAqIHJhdGU7XG4gICAgfVxuICB9XG5cbiAgaGl0VGVzdENvaG9ydChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhclJlY3RzKSB7XG4gICAgICBpZiAoeSA+PSBiLnkgLSAyICYmIHkgPD0gYi55ICsgYi5oICsgMiAmJiB4ID49IGIueExlZnQgJiYgeCA8PSBiLnhSaWdodCkge1xuICAgICAgICByZXR1cm4gYi5pbmRleDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgZWRpdG9yaWFsIHNsYXRlIGdyYWRpZW50XG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwYjEzMjInKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMTAxZDMzJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgYmx1ZXByaW50IGdyaWRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjA1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgZ3JpZFN0ZXAgPSAzMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgZ3ggPSBncmlkU3RlcDsgZ3ggPCB3OyBneCArPSBncmlkU3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbyhneCwgMCk7XG4gICAgICBjdHgubGluZVRvKGd4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgZ3kgPSBncmlkU3RlcDsgZ3kgPCBoOyBneSArPSBncmlkU3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCBneSk7XG4gICAgICBjdHgubGluZVRvKHcsIGd5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZURlbW8oY3R4LCB3LCBoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY29tcGFjdCA9IHcgPCA1MjAgfHwgaCA8IDQyMDtcbiAgICBjb25zdCB0b3BTdHJpcEggPSBjb21wYWN0ID8gNDQgOiA1NjtcbiAgICBjb25zdCBib3R0b21TdHJpcEggPSBjb21wYWN0ID8gNDIgOiA1NDtcbiAgICBjb25zdCBzaWRlUGFkID0gY29tcGFjdCA/IDE0IDogMjY7XG5cbiAgICAvLyAyLiBEVE0gU3RhZ2UgMS01IFRyYW5zaXRpb24gVGltZWxpbmUgYXQgdG9wXG4gICAgdGhpcy5yZW5kZXJEdG1UaW1lbGluZShjdHgsIHN0YXRlLCBzaWRlUGFkLCAxMCwgdyAtIHNpZGVQYWQgKiAyLCB0b3BTdHJpcEggLSA4LCBjb21wYWN0KTtcblxuICAgIC8vIDMuIE1haW4gUG9wdWxhdGlvbiBQeXJhbWlkXG4gICAgY29uc3QgcHlyVG9wID0gdG9wU3RyaXBIICsgKGNvbXBhY3QgPyAxOCA6IDI2KTtcbiAgICBjb25zdCBweXJCb3R0b20gPSBoIC0gYm90dG9tU3RyaXBIIC0gKGNvbXBhY3QgPyAxNCA6IDE4KTtcbiAgICBjb25zdCBweXJIID0gTWF0aC5tYXgoMTIwLCBweXJCb3R0b20gLSBweXJUb3ApO1xuICAgIHRoaXMucmVuZGVyUHlyYW1pZChjdHgsIHN0YXRlLCBzaWRlUGFkLCBweXJUb3AsIHcgLSBzaWRlUGFkICogMiwgcHlySCwgY29tcGFjdCk7XG5cbiAgICAvLyA0LiBCb3R0b20gQ2VudHVyeSBWaXRhbC1SYXRlcyAmIFByb2dyZXNzIFN0cmlwXG4gICAgdGhpcy5yZW5kZXJCb3R0b21TcGFya2xpbmUoY3R4LCBzdGF0ZSwgc2lkZVBhZCwgaCAtIGJvdHRvbVN0cmlwSCArIDIsIHcgLSBzaWRlUGFkICogMiwgYm90dG9tU3RyaXBIIC0gMTAsIGNvbXBhY3QpO1xuXG4gICAgLy8gNS4gVG9vbHRpcCBjYWxsb3V0IGZvciBob3ZlcmVkL3NlbGVjdGVkIGNvaG9ydFxuICAgIGNvbnN0IGFjdGl2ZUlkeCA9IHN0YXRlLmhvdmVyZWRDb2hvcnRJbmRleCA/PyBzdGF0ZS5zZWxlY3RlZENvaG9ydEluZGV4O1xuICAgIGlmIChhY3RpdmVJZHggIT09IG51bGwgJiYgYWN0aXZlSWR4ID49IDAgJiYgYWN0aXZlSWR4IDwgc3RhdGUuY29ob3J0cy5sZW5ndGgpIHtcbiAgICAgIHRoaXMucmVuZGVyQ29ob3J0VG9vbHRpcChjdHgsIHN0YXRlLCBhY3RpdmVJZHgsIHcsIGgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlRGVtbyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBNb3JwaCBzbW9vdGhseSBhY3Jvc3MgU3RhZ2VzIDEtPjUgaW4gYSBjYWxtIDE1LXNlY29uZCBsb29wXG4gICAgY29uc3QgY3ljbGUgPSAodGhpcy5hbmltVGltZSAqIDAuMjgpICUgNTtcbiAgICBjb25zdCBpZHhBID0gTWF0aC5mbG9vcihjeWNsZSk7XG4gICAgY29uc3QgaWR4QiA9IChpZHhBICsgMSkgJSA1O1xuICAgIGNvbnN0IHQgPSBjeWNsZSAtIGlkeEE7XG4gICAgY29uc3Qgc21vb3RoID0gdCAqIHQgKiAoMyAtIDIgKiB0KTtcblxuICAgIGNvbnN0IHNoYXBlQSA9IERFTU9fU1RBR0VfU0hBUEVTW2lkeEFdO1xuICAgIGNvbnN0IHNoYXBlQiA9IERFTU9fU1RBR0VfU0hBUEVTW2lkeEJdO1xuXG4gICAgY29uc3QgY2VudGVyWCA9IHcgKiAwLjU7XG4gICAgY29uc3Qgc3BpbmVXID0gNDQ7XG4gICAgY29uc3QgbWF4QmFyVyA9IE1hdGgubWluKHcgKiAwLjM2LCAzMDApO1xuICAgIGNvbnN0IHRvcFkgPSBoICogMC4xMjtcbiAgICBjb25zdCBib3RZID0gaCAqIDAuODg7XG4gICAgY29uc3Qgcm93SCA9IChib3RZIC0gdG9wWSkgLyAxNztcbiAgICBjb25zdCBtYXhWYWwgPSAyMjUwO1xuXG4gICAgLy8gU3VidGxlIHJhZGlhbCBnbG93IGJlaGluZCBjZW50ZXJcbiAgICBjb25zdCByYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY2VudGVyWCwgaCAqIDAuNSwgMjAsIGNlbnRlclgsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC40NSk7XG4gICAgcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJyk7XG4gICAgcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNSwgMjMsIDQyLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNzsgaSsrKSB7XG4gICAgICBjb25zdCB2YWwgPSBzaGFwZUFbaV0gKyAoc2hhcGVCW2ldIC0gc2hhcGVBW2ldKSAqIHNtb290aDtcbiAgICAgIGNvbnN0IGJhclcgPSAodmFsIC8gbWF4VmFsKSAqIG1heEJhclc7XG4gICAgICBjb25zdCB5ID0gYm90WSAtIChpICsgMSkgKiByb3dIICsgMjtcbiAgICAgIGNvbnN0IGJoID0gTWF0aC5tYXgoNCwgcm93SCAtIDUpO1xuXG4gICAgICAvLyBNYWxlIGxlZnRcbiAgICAgIGNvbnN0IG1HcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGNlbnRlclggLSBzcGluZVcgLyAyIC0gYmFyVywgMCwgY2VudGVyWCAtIHNwaW5lVyAvIDIsIDApO1xuICAgICAgbUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zNiknKTtcbiAgICAgIG1HcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNCwgMTY1LCAyMzMsIDAuMTYpJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbUdyYWQ7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGNlbnRlclggLSBzcGluZVcgLyAyIC0gYmFyVywgeSwgYmFyVywgYmgsIDMpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gRmVtYWxlIHJpZ2h0XG4gICAgICBjb25zdCBmR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChjZW50ZXJYICsgc3BpbmVXIC8gMiwgMCwgY2VudGVyWCArIHNwaW5lVyAvIDIgKyBiYXJXLCAwKTtcbiAgICAgIGZHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDQsIDYzLCA5NCwgMC4xNiknKTtcbiAgICAgIGZHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTEsIDExMywgMTMzLCAwLjM2KScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZHcmFkO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjZW50ZXJYICsgc3BpbmVXIC8gMiwgeSwgYmFyVywgYmgsIDMpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgU3RhZ2UgaW5kaWNhdG9yIGF0IGJvdHRvbSBvZiB0aXRsZSBiYWNrZHJvcFxuICAgIGNvbnN0IHN0YWdlSW5mbyA9IERUTV9TVEFHRVNbaWR4QV07XG4gICAgY3R4LmZvbnQgPSAnNjAwIDEycHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNTUpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KGBQUkVWSUVXIFx1MDBCNyBTVEFHRSAke3N0YWdlSW5mby5zdGFnZX06ICR7c3RhZ2VJbmZvLm5hbWUudG9VcHBlckNhc2UoKX1gLCBjZW50ZXJYLCBoIC0gMTgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEdG1UaW1lbGluZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogU2ltU3RhdGUsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gQ29udGFpbmVyIHBsYXRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuNzIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB3LCBoLCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IHNlZ1cgPSB3IC8gNTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IERUTV9TVEFHRVMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGluZm8gPSBEVE1fU1RBR0VTW2ldO1xuICAgICAgY29uc3Qgc3ggPSB4ICsgaSAqIHNlZ1c7XG4gICAgICBjb25zdCBpc0N1cnJlbnQgPSBzdGF0ZS5kdG1TdGFnZSA9PT0gaW5mby5zdGFnZTtcbiAgICAgIGNvbnN0IGlzUGFzdCA9IHN0YXRlLmR0bVN0YWdlID4gaW5mby5zdGFnZTtcblxuICAgICAgaWYgKGlzQ3VycmVudCkge1xuICAgICAgICBjb25zdCBhY3RpdmVHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHN4LCB5LCBzeCArIHNlZ1csIHkgKyBoKTtcbiAgICAgICAgYWN0aXZlR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTQsIDE2NSwgMjMzLCAwLjMyKScpO1xuICAgICAgICBhY3RpdmVHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTYpJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBhY3RpdmVHcmFkO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHN4ICsgMiwgeSArIDIsIHNlZ1cgLSA0LCBoIC0gNCwgNik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIGlmIChpc1Bhc3QpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4wOCknO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHN4ICsgMiwgeSArIDIsIHNlZ1cgLSA0LCBoIC0gNCwgNik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG5cbiAgICAgIGlmIChpID4gMCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE0KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oc3gsIHkgKyA3KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzeCwgeSArIGggLSA3KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNzAwIDExcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicgOiAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNDdXJyZW50ID8gJyNmOGZhZmMnIDogaXNQYXN0ID8gJyM2ZWU3YjcnIDogJyM5NGEzYjgnO1xuICAgICAgY29uc3QgbGFiZWwgPSBjb21wYWN0ID8gYFMke2luZm8uc3RhZ2V9YCA6IGBTVEFHRSAke2luZm8uc3RhZ2V9YDtcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgc3ggKyBzZWdXICogMC41LCB5ICsgKGNvbXBhY3QgPyBoICogMC4zNiA6IGggKiAwLjM0KSk7XG5cbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc0MDAgOXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnIDogJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQ3VycmVudCA/ICcjYmFlNmZkJyA6ICcjNjQ3NDhiJztcbiAgICAgIGNvbnN0IHN1YkxhYmVsID0gY29tcGFjdCA/IGluZm8ubmFtZS5zcGxpdCgnICcpWzBdIDogaW5mby5uYW1lO1xuICAgICAgY3R4LmZpbGxUZXh0KHN1YkxhYmVsLCBzeCArIHNlZ1cgKiAwLjUsIHkgKyAoY29tcGFjdCA/IGggKiAwLjcgOiBoICogMC42OCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUHlyYW1pZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogU2ltU3RhdGUsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY2VudGVyWCA9IHggKyB3ICogMC41O1xuICAgIGNvbnN0IHNwaW5lVyA9IGNvbXBhY3QgPyA0MiA6IDUyO1xuICAgIGNvbnN0IGJyYWNrZXRSYWlsVyA9IGNvbXBhY3QgPyAxMCA6IDYyO1xuICAgIGNvbnN0IG1heEJhclcgPSBNYXRoLm1heCg0MCwgKHcgLSBzcGluZVcpICogMC41IC0gYnJhY2tldFJhaWxXIC0gOCk7XG5cbiAgICAvLyBIZWFkZXIgbGFiZWxzOiBNQUxFIChsZWZ0KSB8IEFHRSB8IEZFTUFMRSAocmlnaHQpXG4gICAgY29uc3QgaGVhZGVyWSA9IHkgLSAxMDtcbiAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNzAwIDExcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicgOiAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjVDMCBNQUxFJywgY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIDgsIGhlYWRlclkpO1xuXG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxUZXh0KCdBR0UnLCBjZW50ZXJYLCBoZWFkZXJZKTtcblxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmI3MTg1JztcbiAgICBjdHguZmlsbFRleHQoJ0ZFTUFMRSBcdTI1QjYnLCBjZW50ZXJYICsgc3BpbmVXICogMC41ICsgOCwgaGVhZGVyWSk7XG5cbiAgICAvLyBDb21wdXRlIGR5bmFtaWMgc2NhbGUgZnJvbSBtYXggY29ob3J0IGJhciAoaW5jbHVkaW5nIGZvcmVjYXN0IHNvIG92ZXJsYXkgbmV2ZXIgY2xpcHMpXG4gICAgbGV0IG1heENvaG9ydFZhbCA9IDEyMDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGF0ZS5kaXNwbGF5Q29ob3J0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYyA9IHN0YXRlLmRpc3BsYXlDb2hvcnRzW2ldO1xuICAgICAgY29uc3QgZiA9IHN0YXRlLmZvcmVjYXN0MjB5W2ldO1xuICAgICAgbWF4Q29ob3J0VmFsID0gTWF0aC5tYXgobWF4Q29ob3J0VmFsLCBjLm1hbGUsIGMuZmVtYWxlLCBmLm1hbGUsIGYuZmVtYWxlKTtcbiAgICB9XG4gICAgLy8gUm91bmQgdXAgbmljZWx5IGZvciBjbGVhbiBheGlzIHRpY2tzXG4gICAgY29uc3Qgc2NhbGVNYXggPSBNYXRoLmNlaWwobWF4Q29ob3J0VmFsIC8gNTAwKSAqIDUwMDtcblxuICAgIC8vIFZlcnRpY2FsIGd1aWRlIGxpbmVzIGF0IDI1JSwgNTAlLCA3NSUsIDEwMCVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjEyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnNldExpbmVEYXNoKFszLCA0XSk7XG4gICAgZm9yIChjb25zdCBmcmFjIG9mIFswLjI1LCAwLjUsIDAuNzUsIDEuMF0pIHtcbiAgICAgIGNvbnN0IGR4ID0gbWF4QmFyVyAqIGZyYWM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGNlbnRlclggLSBzcGluZVcgKiAwLjUgLSBkeCwgeSk7XG4gICAgICBjdHgubGluZVRvKGNlbnRlclggLSBzcGluZVcgKiAwLjUgLSBkeCwgeSArIGgpO1xuICAgICAgY3R4Lm1vdmVUbyhjZW50ZXJYICsgc3BpbmVXICogMC41ICsgZHgsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhjZW50ZXJYICsgc3BpbmVXICogMC41ICsgZHgsIHkgKyBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIERlcGVuZGVuY3kgZ3JvdXAgYmFja2dyb3VuZCBiYW5kcyAmIGJyYWNrZXQgbGFiZWxzXG4gICAgY29uc3Qgcm93SCA9IGggLyAxNztcbiAgICBjb25zdCBncm91cEJhbmRzOiB7XG4gICAgICBpZDogU2VjdG9ySWQ7XG4gICAgICBsYWJlbDogc3RyaW5nO1xuICAgICAgbWluSWR4OiBudW1iZXI7XG4gICAgICBtYXhJZHg6IG51bWJlcjtcbiAgICAgIGNvbG9yOiBzdHJpbmc7XG4gICAgICBiZzogc3RyaW5nO1xuICAgIH1bXSA9IFtcbiAgICAgIHsgaWQ6ICdzY2hvb2xzJywgbGFiZWw6ICdZT1VUSCcsIG1pbklkeDogMCwgbWF4SWR4OiAyLCBjb2xvcjogJyMyZGQ0YmYnLCBiZzogJ3JnYmEoNDUsIDIxMiwgMTkxLCAwLjA0KScgfSxcbiAgICAgIHsgaWQ6ICdqb2JzJywgbGFiZWw6ICdXT1JLJywgbWluSWR4OiAzLCBtYXhJZHg6IDEyLCBjb2xvcjogJyM2MGE1ZmEnLCBiZzogJ3JnYmEoOTYsIDE2NSwgMjUwLCAwLjAzKScgfSxcbiAgICAgIHsgaWQ6ICdoZWFsdGhjYXJlJywgbGFiZWw6ICc2NSsnLCBtaW5JZHg6IDEzLCBtYXhJZHg6IDE2LCBjb2xvcjogJyNmYmJmMjQnLCBiZzogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjA0NSknIH0sXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgYmFuZCBvZiBncm91cEJhbmRzKSB7XG4gICAgICBjb25zdCB0b3BSb3dZID0geSArIGggLSAoYmFuZC5tYXhJZHggKyAxKSAqIHJvd0g7XG4gICAgICBjb25zdCBiYW5kSCA9IChiYW5kLm1heElkeCAtIGJhbmQubWluSWR4ICsgMSkgKiByb3dIO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGJhbmQuYmc7XG4gICAgICBjdHguZmlsbFJlY3QoeCwgdG9wUm93WSwgdywgYmFuZEgpO1xuXG4gICAgICAvLyBMZWZ0IHN1YnRsZSB2ZXJ0aWNhbCBicmFja2V0IGJhclxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGJhbmQuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjc1O1xuICAgICAgY3R4LmZpbGxSZWN0KHggKyAyLCB0b3BSb3dZICsgMiwgMywgYmFuZEggLSA0KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAgIGlmICghY29tcGFjdCkge1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGJhbmQuY29sb3I7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGJhbmQubGFiZWwsIHggKyAxMCwgdG9wUm93WSArIGJhbmRIICogMC41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IGNvaG9ydCBiYXJzXG4gICAgdGhpcy5iYXJSZWN0cyA9IFtdO1xuICAgIGNvbnN0IGFjdGl2ZUlkeCA9IHN0YXRlLmhvdmVyZWRDb2hvcnRJbmRleCA/PyBzdGF0ZS5zZWxlY3RlZENvaG9ydEluZGV4O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNzsgaSsrKSB7XG4gICAgICBjb25zdCBkaXNwID0gc3RhdGUuZGlzcGxheUNvaG9ydHNbaV07XG4gICAgICBjb25zdCBmb3JlID0gc3RhdGUuZm9yZWNhc3QyMHlbaV07XG4gICAgICBjb25zdCByb3dUb3AgPSB5ICsgaCAtIChpICsgMSkgKiByb3dIO1xuICAgICAgY29uc3QgcGFkViA9IE1hdGgubWF4KDEuNSwgcm93SCAqIDAuMTQpO1xuICAgICAgY29uc3QgYmggPSBNYXRoLm1heCg0LCByb3dIIC0gcGFkViAqIDIpO1xuICAgICAgY29uc3QgYnkgPSByb3dUb3AgKyBwYWRWO1xuXG4gICAgICBjb25zdCBtVyA9IE1hdGgubWF4KDIsIChkaXNwLm1hbGUgLyBzY2FsZU1heCkgKiBtYXhCYXJXKTtcbiAgICAgIGNvbnN0IGZXID0gTWF0aC5tYXgoMiwgKGRpc3AuZmVtYWxlIC8gc2NhbGVNYXgpICogbWF4QmFyVyk7XG5cbiAgICAgIGNvbnN0IGlzSGlnaGxpZ2h0ZWQgPSBhY3RpdmVJZHggPT09IGk7XG4gICAgICBjb25zdCBpc0RpbW1lZCA9IGFjdGl2ZUlkeCAhPT0gbnVsbCAmJiBhY3RpdmVJZHggIT09IGk7XG5cbiAgICAgIHRoaXMuYmFyUmVjdHMucHVzaCh7XG4gICAgICAgIGluZGV4OiBpLFxuICAgICAgICB5OiByb3dUb3AsXG4gICAgICAgIGg6IHJvd0gsXG4gICAgICAgIHhMZWZ0OiBjZW50ZXJYIC0gc3BpbmVXICogMC41IC0gbWF4QmFyVyxcbiAgICAgICAgeFJpZ2h0OiBjZW50ZXJYICsgc3BpbmVXICogMC41ICsgbWF4QmFyVyxcbiAgICAgIH0pO1xuXG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBpc0RpbW1lZCA/IDAuNTUgOiAxLjA7XG5cbiAgICAgIC8vIE1hbGUgYmFyIChsZWZ0KVxuICAgICAgY29uc3QgbUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIG1XLCAwLCBjZW50ZXJYIC0gc3BpbmVXICogMC41LCAwKTtcbiAgICAgIGlmIChkaXNwLmdyb3VwID09PSAneW91dGgnKSB7XG4gICAgICAgIG1HcmFkLmFkZENvbG9yU3RvcCgwLCAnIzJkZDRiZicpO1xuICAgICAgICBtR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMjg0YzcnKTtcbiAgICAgIH0gZWxzZSBpZiAoZGlzcC5ncm91cCA9PT0gJ2VsZGVybHknKSB7XG4gICAgICAgIG1HcmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZiYmYyNCcpO1xuICAgICAgICBtR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMjg0YzcnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1HcmFkLmFkZENvbG9yU3RvcCgwLCAnIzM4YmRmOCcpO1xuICAgICAgICBtR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMzY5YTEnKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBtR3JhZDtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIG1XLCBieSwgbVcsIGJoLCAzKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIEZlbWFsZSBiYXIgKHJpZ2h0KVxuICAgICAgY29uc3QgZkdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoY2VudGVyWCArIHNwaW5lVyAqIDAuNSwgMCwgY2VudGVyWCArIHNwaW5lVyAqIDAuNSArIGZXLCAwKTtcbiAgICAgIGlmIChkaXNwLmdyb3VwID09PSAneW91dGgnKSB7XG4gICAgICAgIGZHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2JlMTIzYycpO1xuICAgICAgICBmR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNmNDcyYjYnKTtcbiAgICAgIH0gZWxzZSBpZiAoZGlzcC5ncm91cCA9PT0gJ2VsZGVybHknKSB7XG4gICAgICAgIGZHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2JlMTIzYycpO1xuICAgICAgICBmR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNmYmJmMjQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGZHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2JlMTIzYycpO1xuICAgICAgICBmR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNmYjcxODUnKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmR3JhZDtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY2VudGVyWCArIHNwaW5lVyAqIDAuNSwgYnksIGZXLCBiaCwgMyk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBIaWdobGlnaHQgc3Ryb2tlIG9uIGhvdmVyZWQvc2VsZWN0ZWQgY29ob3J0XG4gICAgICBpZiAoaXNIaWdobGlnaHRlZCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIG1XLCBieSwgbVcsIGJoLCAzKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGNlbnRlclggKyBzcGluZVcgKiAwLjUsIGJ5LCBmVywgYmgsIDMpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIDIwLVllYXIgRm9yZWNhc3QgZGFzaGVkIGdob3N0IG91dGxpbmVcbiAgICAgIGlmIChzdGF0ZS5zaG93Rm9yZWNhc3RPdmVybGF5KSB7XG4gICAgICAgIGNvbnN0IGZtVyA9IE1hdGgubWF4KDIsIChmb3JlLm1hbGUgLyBzY2FsZU1heCkgKiBtYXhCYXJXKTtcbiAgICAgICAgY29uc3QgZmZXID0gTWF0aC5tYXgoMiwgKGZvcmUuZmVtYWxlIC8gc2NhbGVNYXgpICogbWF4QmFyVyk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MywgMjI0LCA3MSwgMC43MiknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzMsIDJdKTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIGZtVywgYnkgKyAwLjUsIGZtVywgYmggLSAxKTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoY2VudGVyWCArIHNwaW5lVyAqIDAuNSwgYnkgKyAwLjUsIGZmVywgYmggLSAxKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMS4wO1xuXG4gICAgICAvLyBDZW50ZXIgc3BpbmUgYWdlIGxhYmVsXG4gICAgICBjdHguZm9udCA9IGlzSGlnaGxpZ2h0ZWRcbiAgICAgICAgPyAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSdcbiAgICAgICAgOiBjb21wYWN0XG4gICAgICAgID8gJzQwMCA5cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSdcbiAgICAgICAgOiAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNIaWdobGlnaHRlZCA/ICcjZjhmYWZjJyA6ICcjY2JkNWUxJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChDT0hPUlRfTEFCRUxTW2ldLCBjZW50ZXJYLCByb3dUb3AgKyByb3dIICogMC41KTtcbiAgICB9XG5cbiAgICAvLyBYLWF4aXMgdGljayBsYWJlbHMgYXQgYm90dG9tIG9mIHB5cmFtaWRcbiAgICBjdHguZm9udCA9ICc0MDAgOXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Yic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGZvciAoY29uc3QgZnJhYyBvZiBbMC41LCAxLjBdKSB7XG4gICAgICBjb25zdCB2YWxMYWJlbCA9IGZvcm1hdFBvcChzY2FsZU1heCAqIGZyYWMpO1xuICAgICAgY29uc3QgZHggPSBtYXhCYXJXICogZnJhYztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCh2YWxMYWJlbCwgY2VudGVyWCAtIHNwaW5lVyAqIDAuNSAtIGR4LCB5ICsgaCArIDMpO1xuICAgICAgY3R4LmZpbGxUZXh0KHZhbExhYmVsLCBjZW50ZXJYICsgc3BpbmVXICogMC41ICsgZHgsIHkgKyBoICsgMyk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgb3ZlcmxvYWQgLyBzdHJhaW4gaW5kaWNhdG9yIGJhZGdlcyBvbiB0aGUgcmlnaHQgbWFyZ2luIG9mIGVhY2ggdGllclxuICAgIGZvciAoY29uc3QgYmFuZCBvZiBncm91cEJhbmRzKSB7XG4gICAgICBjb25zdCBzZWN0b3IgPSBzdGF0ZS5zZWN0b3JzW2JhbmQuaWRdO1xuICAgICAgaWYgKHNlY3Rvci51dGlsaXphdGlvbiA8IDAuOTIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB0b3BSb3dZID0geSArIGggLSAoYmFuZC5tYXhJZHggKyAxKSAqIHJvd0g7XG4gICAgICBjb25zdCBiYW5kSCA9IChiYW5kLm1heElkeCAtIGJhbmQubWluSWR4ICsgMSkgKiByb3dIO1xuICAgICAgY29uc3QgYmFkZ2VYID0geCArIHcgLSAoY29tcGFjdCA/IDI2IDogMzQpO1xuICAgICAgY29uc3QgYmFkZ2VZID0gdG9wUm93WSArIGJhbmRIICogMC41O1xuICAgICAgY29uc3QgaXNDcml0ID0gc2VjdG9yLnV0aWxpemF0aW9uID4gMS4wNTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIChpc0NyaXQgPyA2LjAgOiAzLjApKTtcblxuICAgICAgLy8gUHVsc2luZyBoYWxvXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJhZGdlWCwgYmFkZ2VZLCAoY29tcGFjdCA/IDE0IDogMTgpICsgcHVsc2UgKiA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNDcml0XG4gICAgICAgID8gYHJnYmEoMjM5LCA2OCwgNjgsICR7MC4yOCAtIHB1bHNlICogMC4xNn0pYFxuICAgICAgICA6IGByZ2JhKDI0NSwgMTU4LCAxMSwgJHswLjIyIC0gcHVsc2UgKiAwLjEyfSlgO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gU29saWQgaW5kaWNhdG9yIGJhZGdlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJhZGdlWCwgYmFkZ2VZLCBjb21wYWN0ID8gMTMgOiAxNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQ3JpdCA/ICcjZGMyNjI2JyA6ICcjZDk3NzA2JztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZlZjJmMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDcmlzcCB2ZWN0b3IgaWNvbiBpbnNpZGUgYmFkZ2VcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgaWYgKGJhbmQuaWQgPT09ICdoZWFsdGhjYXJlJykge1xuICAgICAgICAvLyBNZWRpY2FsIGNyb3NzXG4gICAgICAgIGN0eC5maWxsUmVjdChiYWRnZVggLSAyLCBiYWRnZVkgLSA2LCA0LCAxMik7XG4gICAgICAgIGN0eC5maWxsUmVjdChiYWRnZVggLSA2LCBiYWRnZVkgLSAyLCAxMiwgNCk7XG4gICAgICB9IGVsc2UgaWYgKGJhbmQuaWQgPT09ICdzY2hvb2xzJykge1xuICAgICAgICAvLyBTaW1wbGUgYm9vay9zY2hvb2wgY2hldnJvbiBpY29uXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhiYWRnZVggLSA2LCBiYWRnZVkgLSAyKTtcbiAgICAgICAgY3R4LmxpbmVUbyhiYWRnZVgsIGJhZGdlWSAtIDYpO1xuICAgICAgICBjdHgubGluZVRvKGJhZGdlWCArIDYsIGJhZGdlWSAtIDIpO1xuICAgICAgICBjdHgubGluZVRvKGJhZGdlWCwgYmFkZ2VZICsgMik7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LmZpbGxSZWN0KGJhZGdlWCAtIDQsIGJhZGdlWSArIDIsIDgsIDMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQnJpZWZjYXNlIC8gaW5kdXN0cnkgaWNvblxuICAgICAgICBjdHguc3Ryb2tlUmVjdChiYWRnZVggLSA1LCBiYWRnZVkgLSAzLCAxMCwgNyk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhiYWRnZVggLSAyLjUsIGJhZGdlWSAtIDMpO1xuICAgICAgICBjdHgubGluZVRvKGJhZGdlWCAtIDIuNSwgYmFkZ2VZIC0gNS41KTtcbiAgICAgICAgY3R4LmxpbmVUbyhiYWRnZVggKyAyLjUsIGJhZGdlWSAtIDUuNSk7XG4gICAgICAgIGN0eC5saW5lVG8oYmFkZ2VYICsgMi41LCBiYWRnZVkgLSAzKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBQZXJjZW50YWdlIHRhZyBiZW5lYXRoIGJhZGdlXG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHNlY3Rvci51dGlsaXphdGlvbiAqIDEwMCk7XG4gICAgICBjdHguZm9udCA9ICc3MDAgOXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQ3JpdCA/ICcjZmNhNWE1JyA6ICcjZmRlNjhhJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtwY3R9JWAsIGJhZGdlWCwgYmFkZ2VZICsgKGNvbXBhY3QgPyAxNSA6IDE4KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb3R0b21TcGFya2xpbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RhdGU6IFNpbVN0YXRlLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjcyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4xOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgdywgaCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBsZWdlbmRXID0gY29tcGFjdCA/IDExMiA6IDE2ODtcbiAgICBjb25zdCBjaGFydFggPSB4ICsgbGVnZW5kVztcbiAgICBjb25zdCBjaGFydFcgPSBNYXRoLm1heCg2MCwgdyAtIGxlZ2VuZFcgLSAxNCk7XG4gICAgY29uc3QgY2hhcnRZID0geSArIDg7XG4gICAgY29uc3QgY2hhcnRIID0gTWF0aC5tYXgoMTQsIGggLSAxNik7XG5cbiAgICAvLyBMZWdlbmQgb24gbGVmdFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyA6ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC5maWxsVGV4dChgXHUyNUNGIENCUiAke3N0YXRlLmNici50b0ZpeGVkKDEpfWAsIHggKyAxMCwgeSArIGggKiAwLjM0KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmYjcxODUnO1xuICAgIGN0eC5maWxsVGV4dChgXHUyNUNGIENEUiAke3N0YXRlLmNkci50b0ZpeGVkKDEpfWAsIHggKyAxMCwgeSArIGggKiAwLjY4KTtcblxuICAgIC8vIERyYXcgQ0JSICYgQ0RSIGN1cnZlcyBhY3Jvc3MgMTk1MC4uMjA1MFxuICAgIGNvbnN0IGhpc3QgPSBzdGF0ZS5oaXN0b3J5O1xuICAgIGNvbnN0IG1heFJhdGUgPSA0NTtcblxuICAgIC8vIFN1YnRsZSBiYXNlbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTYpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjaGFydFgsIGNoYXJ0WSArIGNoYXJ0SCk7XG4gICAgY3R4LmxpbmVUbyhjaGFydFggKyBjaGFydFcsIGNoYXJ0WSArIGNoYXJ0SCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgZHJhd0N1cnZlID0gKGdldHRlcjogKHNuYXA6ICh0eXBlb2YgaGlzdClbMF0pID0+IG51bWJlciwgY29sb3I6IHN0cmluZykgPT4ge1xuICAgICAgaWYgKGhpc3QubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBoaXN0Lmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gY2hhcnRYICsgKGkgLyAxMCkgKiBjaGFydFc7XG4gICAgICAgIGNvbnN0IHZhbCA9IE1hdGgubWluKG1heFJhdGUsIE1hdGgubWF4KDAsIGdldHRlcihoaXN0W2ldKSkpO1xuICAgICAgICBjb25zdCBweSA9IGNoYXJ0WSArIGNoYXJ0SCAtICh2YWwgLyBtYXhSYXRlKSAqIGNoYXJ0SDtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEN1cnJlbnQgZG90XG4gICAgICBjb25zdCBsYXN0ID0gaGlzdFtoaXN0Lmxlbmd0aCAtIDFdO1xuICAgICAgY29uc3QgbHggPSBjaGFydFggKyAoKGhpc3QubGVuZ3RoIC0gMSkgLyAxMCkgKiBjaGFydFc7XG4gICAgICBjb25zdCBseSA9IGNoYXJ0WSArIGNoYXJ0SCAtIChNYXRoLm1pbihtYXhSYXRlLCBnZXR0ZXIobGFzdCkpIC8gbWF4UmF0ZSkgKiBjaGFydEg7XG4gICAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGx4LCBseSwgMy4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH07XG5cbiAgICBkcmF3Q3VydmUoKHMpID0+IHMuY2JyLCAnIzM4YmRmOCcpO1xuICAgIGRyYXdDdXJ2ZSgocykgPT4gcy5jZHIsICcjZmI3MTg1Jyk7XG5cbiAgICAvLyBDZW50dXJ5IHllYXIgZW5kcG9pbnRzXG4gICAgY3R4LmZvbnQgPSAnNDAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2NDc0OGInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnMTk1MCcsIGNoYXJ0WCwgeSArIGggLSAyKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFRleHQoJzIwNTAnLCBjaGFydFggKyBjaGFydFcsIHkgKyBoIC0gMik7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvaG9ydFRvb2x0aXAoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RhdGU6IFNpbVN0YXRlLFxuICAgIGluZGV4OiBudW1iZXIsXG4gICAgY2FudmFzVzogbnVtYmVyLFxuICAgIGNhbnZhc0g6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjID0gc3RhdGUuY29ob3J0c1tpbmRleF07XG4gICAgY29uc3QgYmFyID0gdGhpcy5iYXJSZWN0c1tpbmRleF07XG4gICAgaWYgKCFjIHx8ICFiYXIpIHJldHVybjtcblxuICAgIGNvbnN0IHRvdGFsID0gYy5tYWxlICsgYy5mZW1hbGU7XG4gICAgY29uc3Qgc2hhcmVQY3QgPSAoKHRvdGFsIC8gTWF0aC5tYXgoc3RhdGUudG90YWxQb3AsIDEpKSAqIDEwMCkudG9GaXhlZCgxKTtcbiAgICBjb25zdCBncm91cE5hbWUgPVxuICAgICAgYy5ncm91cCA9PT0gJ3lvdXRoJ1xuICAgICAgICA/ICdZb3V0aCAoMFx1MjAxMzE0IFx1MDBCNyBTY2hvb2xzKSdcbiAgICAgICAgOiBjLmdyb3VwID09PSAnd29ya2luZydcbiAgICAgICAgPyAnV29ya2luZy1BZ2UgKDE1XHUyMDEzNjQgXHUwMEI3IEpvYnMpJ1xuICAgICAgICA6ICdFbGRlcmx5ICg2NSsgXHUwMEI3IEhlYWx0aGNhcmUpJztcblxuICAgIGNvbnN0IGZ1dHVyZUlkeCA9IE1hdGgubWluKDE2LCBpbmRleCArIDQpO1xuICAgIGNvbnN0IGZ1dHVyZU5vdGUgPVxuICAgICAgaW5kZXggPj0gMTNcbiAgICAgICAgPyAnUmVtYWlucyBpbiBFbGRlcmx5IDY1KyB0aWVyJ1xuICAgICAgICA6IGZ1dHVyZUlkeCA+PSAxM1xuICAgICAgICA/IGBSZXRpcmVzIHRvICR7Q09IT1JUX0xBQkVMU1tmdXR1cmVJZHhdfSBpbiArMjB5YFxuICAgICAgICA6IGBBZHZhbmNlcyB0byAke0NPSE9SVF9MQUJFTFNbZnV0dXJlSWR4XX0gaW4gKzIweWA7XG5cbiAgICBjb25zdCBib3hXID0gTWF0aC5taW4oMjM4LCBjYW52YXNXIC0gMjQpO1xuICAgIGNvbnN0IGJveEggPSA4ODtcbiAgICBsZXQgYnggPSBjYW52YXNXICogMC41IC0gYm94VyAqIDAuNTtcbiAgICBsZXQgYnkgPSBiYXIueSAtIGJveEggLSAxMDtcbiAgICBpZiAoYnkgPCA2NCkge1xuICAgICAgYnkgPSBiYXIueSArIGJhci5oICsgMTA7XG4gICAgfVxuICAgIGJ4ID0gTWF0aC5tYXgoMTIsIE1hdGgubWluKGNhbnZhc1cgLSBib3hXIC0gMTIsIGJ4KSk7XG4gICAgYnkgPSBNYXRoLm1heCgxMiwgTWF0aC5taW4oY2FudmFzSCAtIGJveEggLSAxMiwgYnkpKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjk1KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCwgYnksIGJveFcsIGJveEgsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICBjdHguZmlsbFRleHQoYEFHRVMgJHtjLmxhYmVsfSAgXHUwMEI3ICAke2Zvcm1hdFBvcCh0b3RhbCl9ICgke3NoYXJlUGN0fSUpYCwgYnggKyAxMSwgYnkgKyA5KTtcblxuICAgIGN0eC5mb250ID0gJzQwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2JhZTZmZCc7XG4gICAgY3R4LmZpbGxUZXh0KGBNOiAke2Zvcm1hdFBvcChjLm1hbGUpfSAgIEY6ICR7Zm9ybWF0UG9wKGMuZmVtYWxlKX1gLCBieCArIDExLCBieSArIDMwKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBjLmdyb3VwID09PSAneW91dGgnID8gJyMyZGQ0YmYnIDogYy5ncm91cCA9PT0gJ2VsZGVybHknID8gJyNmYmJmMjQnIDogJyM5M2M1ZmQnO1xuICAgIGN0eC5maWxsVGV4dChncm91cE5hbWUsIGJ4ICsgMTEsIGJ5ICsgNDgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRlMDQ3JztcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoYCsyMHk6ICR7ZnV0dXJlTm90ZX1gLCBieCArIDExLCBieSArIDY3KTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcmFkaXVzID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcmFkaXVzLCB5KTtcbiAgICBjdHgubGluZVRvKHggKyB3IC0gcmFkaXVzLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByYWRpdXMpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcmFkaXVzKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSArIGgsIHggKyB3IC0gcmFkaXVzLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgcmFkaXVzLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcmFkaXVzKTtcbiAgICBjdHgubGluZVRvKHgsIHkgKyByYWRpdXMpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByYWRpdXMsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFB5cmFtaWRSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHtcbiAgQ0FQQUNJVFlfUEVSX1BPSU5ULFxuICBhZHZhbmNlRGVjYWRlLFxuICBhbGxvY2F0ZVNlY3RvcixcbiAgYXBwbHlQb2xpY3ksXG4gIGNvbXB1dGVGaW5hbEdyYWRlLFxuICBjcmVhdGVJbml0aWFsU3RhdGUsXG4gIGZvcm1hdFBvcCxcbn0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgU2VjdG9ySWQsIFNpbVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFJlY29yZCB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICBiZXN0R3JhZGU6IHN0cmluZztcbn1cblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IFNhdmVkUmVjb3JkID0geyBiZXN0U2NvcmU6IDAsIGJlc3RHcmFkZTogJ1x1MjAxNCcgfTtcblxuY2xhc3MgRGVtb2dyYXBoaWNIb3Jpem9uR2FtZSB7XG4gIHByaXZhdGUgc3RhdGU6IFNpbVN0YXRlO1xuICBwcml2YXRlIHJlbmRlcmVyOiBQeXJhbWlkUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRZZWFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGFnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm91bmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFBvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGlmZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RhYmlsaXR5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnVkZ2V0QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlcFlvdXRoOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXBFbGRlcmx5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXBUb3RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2VjdG9yTGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwb3J0U3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG9uYm9hcmRpbmdCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkZvcmVjYXN0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BZHZhbmNlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3ZlcmxheUV2ZW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBldmVudENhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV2ZW50QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV2ZW50VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV2ZW50RGVzYzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZlbnRJbXBhY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG92ZXJsYXlQb2xpY3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBvbGljeUtpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9saWN5R3JpZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3ZlcmxheUdhbWVPdmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5S2lja2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5R3JhZGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVZlcmRpY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlHcmlkOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdweXJhbWlkLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuaHVkWWVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQteWVhcicpITtcbiAgICB0aGlzLmh1ZFN0YWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZScpITtcbiAgICB0aGlzLmh1ZFJvdW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb3VuZCcpITtcbiAgICB0aGlzLmh1ZFBvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcG9wJykhO1xuICAgIHRoaXMuaHVkTGlmZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGlmZScpITtcbiAgICB0aGlzLmh1ZFN0YWJpbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhYmlsaXR5JykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuYnVkZ2V0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnVkZ2V0LWJhZGdlJykhO1xuICAgIHRoaXMuZGVwWW91dGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVwLXlvdXRoJykhO1xuICAgIHRoaXMuZGVwRWxkZXJseSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXAtZWxkZXJseScpITtcbiAgICB0aGlzLmRlcFRvdGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlcC10b3RhbCcpITtcbiAgICB0aGlzLnNlY3Rvckxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VjdG9yLWxpc3QnKSE7XG4gICAgdGhpcy5yZXBvcnRTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtc3RyaXAnKSE7XG4gICAgdGhpcy5vbmJvYXJkaW5nQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29uYm9hcmRpbmctYmFyJykhO1xuICAgIHRoaXMuYnRuRm9yZWNhc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZvcmVjYXN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5BZHZhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZHZhbmNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5vdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgICB0aGlzLnRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykhO1xuICAgIHRoaXMub3ZlcmxheUV2ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZXZlbnQnKSE7XG4gICAgdGhpcy5ldmVudENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtY2FyZCcpITtcbiAgICB0aGlzLmV2ZW50QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtYmFkZ2UnKSE7XG4gICAgdGhpcy5ldmVudFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LXRpdGxlJykhO1xuICAgIHRoaXMuZXZlbnREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LWRlc2MnKSE7XG4gICAgdGhpcy5ldmVudEltcGFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1pbXBhY3QnKSE7XG4gICAgdGhpcy5vdmVybGF5UG9saWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktcG9saWN5JykhO1xuICAgIHRoaXMucG9saWN5S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvbGljeS1raWNrZXInKSE7XG4gICAgdGhpcy5wb2xpY3lHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvbGljeS1ncmlkJykhO1xuICAgIHRoaXMub3ZlcmxheUdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ2FtZW92ZXInKSE7XG4gICAgdGhpcy5zdW1tYXJ5S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnkta2lja2VyJykhO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZ3JhZGUnKSE7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgICB0aGlzLnN1bW1hcnlWZXJkaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdmVyZGljdCcpITtcbiAgICB0aGlzLnN1bW1hcnlHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZ3JpZCcpITtcblxuICAgIHRoaXMuc3RhdGUgPSBjcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFB5cmFtaWRSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRSZWNvcmQ+KCdkZW1vZ3JhcGhpY19ob3Jpem9uX2Jlc3QnLCBERUZBVUxUX1JFQ09SRCk7XG4gICAgaWYgKHNhdmVkICYmIE51bWJlci5pc0Zpbml0ZShzYXZlZC5iZXN0U2NvcmUpICYmIHNhdmVkLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gc2F2ZWQuYmVzdFNjb3JlO1xuICAgICAgdGhpcy5zdGF0ZS5iZXN0R3JhZGUgPSBzYXZlZC5iZXN0R3JhZGUgfHwgJ1x1MjAxNCc7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cblxuICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9ja0F1ZGlvID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB1bmxvY2tBdWRpbywgeyBvbmNlOiB0cnVlIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrQXVkaW8sIHsgb25jZTogdHJ1ZSB9KTtcblxuICAgIC8vIFN0YXJ0ICYgUmVwbGF5IENUQXNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQXVkaW8oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUFkdmFuY2UoKTtcbiAgICAgIHRoaXMuc3RhcnROZXdHYW1lKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QWR2YW5jZSgpO1xuICAgICAgdGhpcy5zdGFydE5ld0dhbWUoKTtcbiAgICB9KTtcblxuICAgIC8vIE9uYm9hcmRpbmcgdGlwIGRpc21pc3NcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRpc21pc3MtdGlwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhdGUub25ib2FyZGluZ0Rpc21pc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIC8vIEZvcmVjYXN0IHRvZ2dsZVxuICAgIHRoaXMuYnRuRm9yZWNhc3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGF0ZS5zaG93Rm9yZWNhc3RPdmVybGF5ID0gIXRoaXMuc3RhdGUuc2hvd0ZvcmVjYXN0T3ZlcmxheTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBdWRpbyBtdXRlIHRvZ2dsZVxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gQWR2YW5jZSBkZWNhZGVcbiAgICB0aGlzLmJ0bkFkdmFuY2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBdWRpbygpO1xuICAgICAgdGhpcy5oYW5kbGVBZHZhbmNlRGVjYWRlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBFdmVudCBjb250aW51ZVxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZXZlbnQtY29udGludWUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaXNtaXNzRXZlbnQoKTtcbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBob3ZlciAmIHRhcCBjb2hvcnQgaW5zcGVjdGlvblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RDb2hvcnQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy5zdGF0ZS5ob3ZlcmVkQ29ob3J0SW5kZXggPSBoaXQ7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXRlLmhvdmVyZWRDb2hvcnRJbmRleCA9IG51bGw7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgaGl0ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0Q29ob3J0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChoaXQgIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5zZWxlY3RlZENvaG9ydEluZGV4ID0gdGhpcy5zdGF0ZS5zZWxlY3RlZENvaG9ydEluZGV4ID09PSBoaXQgPyBudWxsIDogaGl0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zZWxlY3RlZENvaG9ydEluZGV4ID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QWR2YW5jZSgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdldmVudCcgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5kaXNtaXNzRXZlbnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgY29uc3QgZGVsdGEgPSBlLnNoaWZ0S2V5ID8gLTEgOiAxO1xuICAgICAgaWYgKGUua2V5ID09PSAnMScgfHwgZS5rZXkgPT09ICchJykge1xuICAgICAgICB0aGlzLmhhbmRsZUFsbG9jYXRlKCdzY2hvb2xzJywgZGVsdGEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInIHx8IGUua2V5ID09PSAnQCcpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVBbGxvY2F0ZSgnam9icycsIGRlbHRhKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJyB8fCBlLmtleSA9PT0gJyMnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQWxsb2NhdGUoJ2hlYWx0aGNhcmUnLCBkZWx0YSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnZicgfHwgZS5rZXkgPT09ICdGJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnN0YXRlLnNob3dGb3JlY2FzdE92ZXJsYXkgPSAhdGhpcy5zdGF0ZS5zaG93Rm9yZWNhc3RPdmVybGF5O1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVBZHZhbmNlRGVjYWRlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLmxhc3RHYW1lcGFkQnV0dG9uc1tpZHhdKTtcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiBwcmVzc2VkKDApKSB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdldmVudCcgJiYgcHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5kaXNtaXNzRXZlbnQoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChwcmVzc2VkKDIpKSB0aGlzLmhhbmRsZUFsbG9jYXRlKCdzY2hvb2xzJywgMSk7ICAgIC8vIFhcbiAgICAgIGlmIChwcmVzc2VkKDMpKSB0aGlzLmhhbmRsZUFsbG9jYXRlKCdqb2JzJywgMSk7ICAgICAgIC8vIFlcbiAgICAgIGlmIChwcmVzc2VkKDEpKSB0aGlzLmhhbmRsZUFsbG9jYXRlKCdoZWFsdGhjYXJlJywgMSk7IC8vIEJcbiAgICAgIGlmIChwcmVzc2VkKDApIHx8IHByZXNzZWQoOSkpIHRoaXMuaGFuZGxlQWR2YW5jZURlY2FkZSgpOyAvLyBBIC8gU3RhcnRcbiAgICB9XG5cbiAgICB0aGlzLmxhc3RHYW1lcGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiLnByZXNzZWQpKTtcbiAgfVxuXG4gIHN0YXJ0TmV3R2FtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBiZXN0U2NvcmUgPSB0aGlzLnN0YXRlLmJlc3RTY29yZTtcbiAgICBjb25zdCBiZXN0R3JhZGUgPSB0aGlzLnN0YXRlLmJlc3RHcmFkZTtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKGJlc3RTY29yZSwgYmVzdEdyYWRlKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gIH1cblxuICBoYW5kbGVBbGxvY2F0ZShzZWN0b3JJZDogU2VjdG9ySWQsIGRlbHRhOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCBvayA9IGFsbG9jYXRlU2VjdG9yKHRoaXMuc3RhdGUsIHNlY3RvcklkLCBkZWx0YSk7XG4gICAgaWYgKG9rKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBbGxvY2F0ZShkZWx0YSA+IDApO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMCk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgICByZXR1cm4gb2s7XG4gIH1cblxuICBoYW5kbGVBZHZhbmNlRGVjYWRlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5vbmJvYXJkaW5nRGlzbWlzc2VkID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkQ29ob3J0SW5kZXggPSBudWxsO1xuXG4gICAgY29uc3QgeyBvdmVybG9hZGVkU2VjdG9ycywgdHJpZ2dlcmVkRXZlbnQsIGVuZGVkIH0gPSBhZHZhbmNlRGVjYWRlKHRoaXMuc3RhdGUpO1xuXG4gICAgaWYgKGVuZGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDb21wbGV0ZSgpO1xuICAgICAgdGhpcy5wZXJzaXN0QmVzdFJlY29yZCgpO1xuICAgIH0gZWxzZSBpZiAodHJpZ2dlcmVkRXZlbnQgfHwgb3ZlcmxvYWRlZFNlY3RvcnMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QWxlcnQoKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBZHZhbmNlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICB9XG5cbiAgZGlzbWlzc0V2ZW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ2V2ZW50JykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIGlmICh0aGlzLnN0YXRlLmF2YWlsYWJsZVBvbGljaWVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BvbGljeSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgaGFuZGxlUGlja1BvbGljeShwb2xpY3lJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcGlja2VkID0gYXBwbHlQb2xpY3kodGhpcy5zdGF0ZSwgcG9saWN5SWQpO1xuICAgIGlmIChwaWNrZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBvbGljeSgpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdEJlc3RSZWNvcmQoKTogdm9pZCB7XG4gICAgY29uc3QgeyBncmFkZSB9ID0gY29tcHV0ZUZpbmFsR3JhZGUodGhpcy5zdGF0ZSk7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnN0YXRlLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5zdGF0ZS5iZXN0U2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgdGhpcy5zdGF0ZS5iZXN0R3JhZGUgPSBncmFkZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdkZW1vZ3JhcGhpY19ob3Jpem9uX2Jlc3QnLCB7XG4gICAgICAgIGJlc3RTY29yZTogdGhpcy5zdGF0ZS5iZXN0U2NvcmUsXG4gICAgICAgIGJlc3RHcmFkZTogdGhpcy5zdGF0ZS5iZXN0R3JhZGUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVUkoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG5cbiAgICAvLyBUb3AgSFVEXG4gICAgdGhpcy5odWRZZWFyLnRleHRDb250ZW50ID0gU3RyaW5nKHMueWVhcik7XG4gICAgdGhpcy5odWRTdGFnZS50ZXh0Q29udGVudCA9IGBTVEFHRSAke3MuZHRtU3RhZ2V9IFx1MDBCNyAke3MuZHRtU3RhZ2VOYW1lfWA7XG4gICAgdGhpcy5odWRSb3VuZC50ZXh0Q29udGVudCA9IGBEZWNhZGUgJHtNYXRoLm1pbihzLnJvdW5kLCBzLm1heFJvdW5kcyl9IC8gJHtzLm1heFJvdW5kc31gO1xuICAgIHRoaXMuaHVkUG9wLnRleHRDb250ZW50ID0gZm9ybWF0UG9wKHMudG90YWxQb3ApO1xuICAgIHRoaXMuaHVkTGlmZS50ZXh0Q29udGVudCA9IGAke3MubGlmZUV4cC50b0ZpeGVkKDEpfXlgO1xuICAgIHRoaXMuaHVkU3RhYmlsaXR5LnRleHRDb250ZW50ID0gYCR7cy5zdGFiaWxpdHl9JWA7XG4gICAgdGhpcy5odWRTdGFiaWxpdHkuY2xhc3NOYW1lID1cbiAgICAgICdzdGF0LXZhbHVlICcgKyAocy5zdGFiaWxpdHkgPj0gNjUgPyAnZ29vZCcgOiBzLnN0YWJpbGl0eSA+PSAzNSA/ICd3YXJuJyA6ICdjcml0Jyk7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzLnNjb3JlKTtcblxuICAgIHRoaXMuYnRuRm9yZWNhc3QuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5zaG93Rm9yZWNhc3RPdmVybGF5KTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcblxuICAgIC8vIEJ1ZGdldCAmIERlcGVuZGVuY3kgUmF0aW9zXG4gICAgdGhpcy5idWRnZXRCYWRnZS50ZXh0Q29udGVudCA9IGAke3MuYnVkZ2V0UmVtYWluaW5nfSAvICR7cy5idWRnZXRUb3RhbH0gUFRTYDtcbiAgICB0aGlzLmRlcFlvdXRoLnRleHRDb250ZW50ID0gcy5kZXBlbmRlbmN5LnlvdXRoLnRvRml4ZWQoMSk7XG4gICAgdGhpcy5kZXBFbGRlcmx5LnRleHRDb250ZW50ID0gcy5kZXBlbmRlbmN5LmVsZGVybHkudG9GaXhlZCgxKTtcbiAgICB0aGlzLmRlcFRvdGFsLnRleHRDb250ZW50ID0gcy5kZXBlbmRlbmN5LnRvdGFsLnRvRml4ZWQoMSk7XG5cbiAgICAvLyBPbmJvYXJkaW5nIHRpcFxuICAgIHRoaXMub25ib2FyZGluZ0Jhci5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgJ2hpZGRlbicsXG4gICAgICBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMub25ib2FyZGluZ0Rpc21pc3NlZCB8fCBzLnJvdW5kID4gMVxuICAgICk7XG5cbiAgICAvLyBTZWN0b3IgYWxsb2NhdGlvbiBjYXJkc1xuICAgIHRoaXMucmVuZGVyU2VjdG9yQ2FyZHMoKTtcblxuICAgIC8vIFJlcG9ydCAmIEFkdmFuY2UgYnV0dG9uXG4gICAgdGhpcy5yZXBvcnRTdHJpcC50ZXh0Q29udGVudCA9IHMubGFzdFJvdW5kUmVwb3J0O1xuICAgIHRoaXMuYnRuQWR2YW5jZS50ZXh0Q29udGVudCA9XG4gICAgICBzLnllYXIgPj0gMjA0MCA/ICdDT01QTEVURSBDRU5UVVJZICgyMDUwKSBcdTI1QjYnIDogYEFEVkFOQ0UgVE8gJHtzLnllYXIgKyAxMH0gXHUyNUI2YDtcblxuICAgIC8vIEhpZGUgSFVEIGNocm9tZSBvbiB0aXRsZSAoZnVsbC1ibGVlZCBsaXZlIHB5cmFtaWQpIGFuZCB1bmRlciBtb2RhbHMgc28gemVybyB0ZXh0IG92ZXJsYXBzXG4gICAgY29uc3QgdG9wQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1iYXInKSE7XG4gICAgY29uc3QgcGxhbm5lclBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYW5uZXItcGFuZWwnKSE7XG4gICAgY29uc3Qgd29ya3NwYWNlID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLndvcmtzcGFjZScpITtcbiAgICBjb25zdCBpc1RpdGxlID0gcy5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNNb2RhbCA9IHMuc2NyZWVuID09PSAncG9saWN5JyB8fCBzLnNjcmVlbiA9PT0gJ2V2ZW50JyB8fCBzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcblxuICAgIHRvcEJhci5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgcGxhbm5lclBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB3b3Jrc3BhY2UuY2xhc3NMaXN0LnRvZ2dsZSgnZnVsbHNjcmVlbi1jYW52YXMnLCBpc1RpdGxlKTtcblxuICAgIHRvcEJhci5jbGFzc0xpc3QudG9nZ2xlKCdodWQtbW9kYWwtaGlkZGVuJywgaXNNb2RhbCk7XG4gICAgcGxhbm5lclBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1tb2RhbC1oaWRkZW4nLCBpc01vZGFsKTtcblxuICAgIC8vIE92ZXJsYXlzXG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIGlmIChzLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gYEJlc3QgQ2VudHVyeTogR3JhZGUgJHtzLmJlc3RHcmFkZX0gXHUwMEI3ICR7cy5iZXN0U2NvcmV9IHB0c2A7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gJyc7XG4gICAgfVxuXG4gICAgdGhpcy5vdmVybGF5RXZlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdldmVudCcpO1xuICAgIGlmIChzLnNjcmVlbiA9PT0gJ2V2ZW50JyAmJiBzLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmV2ZW50Q2FyZC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuaW5nJywgcy5hY3RpdmVFdmVudC50b25lID09PSAnd2FybmluZycpO1xuICAgICAgdGhpcy5ldmVudEJhZGdlLnRleHRDb250ZW50ID0gYCR7cy5hY3RpdmVFdmVudC55ZWFyVHJpZ2dlcmVkfSBcdTAwQjcgJHtzLmFjdGl2ZUV2ZW50LmJhZGdlfWA7XG4gICAgICB0aGlzLmV2ZW50VGl0bGUudGV4dENvbnRlbnQgPSBzLmFjdGl2ZUV2ZW50LnRpdGxlO1xuICAgICAgdGhpcy5ldmVudERlc2MudGV4dENvbnRlbnQgPSBzLmFjdGl2ZUV2ZW50LmRlc2NyaXB0aW9uO1xuICAgICAgdGhpcy5ldmVudEltcGFjdC50ZXh0Q29udGVudCA9IHMuYWN0aXZlRXZlbnQuaW1wYWN0U3VtbWFyeTtcbiAgICB9XG5cbiAgICB0aGlzLm92ZXJsYXlQb2xpY3kuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdwb2xpY3knKTtcbiAgICBpZiAocy5zY3JlZW4gPT09ICdwb2xpY3knKSB7XG4gICAgICB0aGlzLnBvbGljeUtpY2tlci50ZXh0Q29udGVudCA9IGAke3MueWVhcn0gUE9MSUNZIFJFRk9STSBcdTAwQjcgU1RBR0UgJHtzLmR0bVN0YWdlfWA7XG4gICAgICB0aGlzLnJlbmRlclBvbGljeUNob2ljZXMoKTtcbiAgICB9XG5cbiAgICB0aGlzLm92ZXJsYXlHYW1lT3Zlci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgaWYgKHMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlbmRlclN1bW1hcnkoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTZWN0b3JDYXJkcygpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBvcmRlcjogU2VjdG9ySWRbXSA9IFsnc2Nob29scycsICdqb2JzJywgJ2hlYWx0aGNhcmUnXTtcbiAgICBjb25zdCBhY2NlbnRDb2xvcjogUmVjb3JkPFNlY3RvcklkLCBzdHJpbmc+ID0ge1xuICAgICAgc2Nob29sczogJyMyZGQ0YmYnLFxuICAgICAgam9iczogJyMzOGJkZjgnLFxuICAgICAgaGVhbHRoY2FyZTogJyNmYmJmMjQnLFxuICAgIH07XG5cbiAgICB0aGlzLnNlY3Rvckxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBvcmRlcikge1xuICAgICAgY29uc3Qgc2VjID0gcy5zZWN0b3JzW2lkXTtcbiAgICAgIGNvbnN0IHV0aWxQY3QgPSBNYXRoLnJvdW5kKHNlYy51dGlsaXphdGlvbiAqIDEwMCk7XG4gICAgICBjb25zdCBwaWxsQ2xhc3MgPSB1dGlsUGN0ID4gMTA1ID8gJ2NyaXQnIDogdXRpbFBjdCA+PSA5MiA/ICd3YXJuJyA6ICcnO1xuICAgICAgY29uc3QgYmFyQ29sb3IgPSB1dGlsUGN0ID4gMTA1ID8gJyNmODcxNzEnIDogdXRpbFBjdCA+PSA5MiA/ICcjZmJiZjI0JyA6IGFjY2VudENvbG9yW2lkXTtcbiAgICAgIGNvbnN0IGJhcldpZHRoID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHNlYy51dGlsaXphdGlvbiAqIDg1KSk7XG5cbiAgICAgIGNvbnN0IHBsYW5uZWRBZGQgPSBzZWMuYWxsb2NhdGVkVGhpc1JvdW5kICogQ0FQQUNJVFlfUEVSX1BPSU5UW2lkXTtcbiAgICAgIGNvbnN0IGNhcEluMjB5ID0gTWF0aC5yb3VuZChzZWMuY2FwYWNpdHkgKiAwLjk0ICsgc2VjLnBlbmRpbmcxMHkgKyBzZWMucGVuZGluZzIweSArIHBsYW5uZWRBZGQpO1xuICAgICAgY29uc3QgcHJvajIwUGN0ID0gTWF0aC5yb3VuZCgoc2VjLmRlbWFuZDIweSAvIE1hdGgubWF4KGNhcEluMjB5LCAxKSkgKiAxMDApO1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBzZWN0b3ItY2FyZCR7c2VjLm92ZXJsb2FkZWQgPyAnIG92ZXJsb2FkZWQnIDogJyd9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdG9yLXRvcFwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdG9yLW5hbWVcIj4ke3NlYy5uYW1lfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rvci1zdWJcIj4ke3NlYy5ncm91cExhYmVsfSBcdTAwQjcgTm93ICR7Zm9ybWF0UG9wKHNlYy5kZW1hbmROb3cpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidXRpbC1waWxsICR7cGlsbENsYXNzfVwiPiR7dXRpbFBjdH0lIGxvYWQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke2JhcldpZHRofSU7IGJhY2tncm91bmQ6JHtiYXJDb2xvcn07XCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9yZWNhc3Qtcm93XCI+XG4gICAgICAgICAgPHNwYW4+KzIweSBOZWVkOiAke2Zvcm1hdFBvcChzZWMuZGVtYW5kMjB5KX08L3NwYW4+XG4gICAgICAgICAgPHN0cm9uZz4rMjB5IExvYWQ6ICR7cHJvajIwUGN0fSU8L3N0cm9uZz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhbGxvYy1jb250cm9sc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJhbGxvYy1idG5cIiBkYXRhLXNlY3Rvcj1cIiR7aWR9XCIgZGF0YS1kZWx0YT1cIi0xXCIgJHtzZWMuYWxsb2NhdGVkVGhpc1JvdW5kIDw9IDAgPyAnZGlzYWJsZWQnIDogJyd9Plx1MjIxMjwvYnV0dG9uPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbGxvYy1yZWFkb3V0XCI+XG4gICAgICAgICAgICA8c3Ryb25nPiske3NlYy5hbGxvY2F0ZWRUaGlzUm91bmR9IHB0czwvc3Ryb25nPlxuICAgICAgICAgICAgPHNwYW4+KyR7Zm9ybWF0UG9wKHBsYW5uZWRBZGQpfSBjYXA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImFsbG9jLWJ0blwiIGRhdGEtc2VjdG9yPVwiJHtpZH1cIiBkYXRhLWRlbHRhPVwiMVwiICR7cy5idWRnZXRSZW1haW5pbmcgPD0gMCA/ICdkaXNhYmxlZCcgOiAnJ30+KzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uLmFsbG9jLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgY29uc3QgZWwgPSBidG4gYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgICAgICAgY29uc3QgZGVsdGEgPSBOdW1iZXIoZWwuZGF0YXNldC5kZWx0YSk7XG4gICAgICAgICAgdGhpcy5oYW5kbGVBbGxvY2F0ZShpZCwgZGVsdGEpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnNlY3Rvckxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQb2xpY3lDaG9pY2VzKCk6IHZvaWQge1xuICAgIHRoaXMucG9saWN5R3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgdGhpcy5zdGF0ZS5hdmFpbGFibGVQb2xpY2llcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3BvbGljeS1vcHRpb24nO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJwb2xpY3ktdGFnXCI+JHtjYXJkLnRhZ308L3NwYW4+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktbmFtZVwiPiR7Y2FyZC50aXRsZX08L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwb2xpY3ktZGVzY1wiPiR7Y2FyZC5zdW1tYXJ5fTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLXJvd1wiPlxuICAgICAgICAgICR7Y2FyZC5pbXBhY3RCYWRnZXMubWFwKChiKSA9PiBgPHNwYW4gY2xhc3M9XCJpbXBhY3QtYmFkZ2VcIj4ke2J9PC9zcGFuPmApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVBpY2tQb2xpY3koY2FyZC5pZCkpO1xuICAgICAgdGhpcy5wb2xpY3lHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdW1tYXJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IHsgZ3JhZGUsIHZlcmRpY3QgfSA9IGNvbXB1dGVGaW5hbEdyYWRlKHMpO1xuICAgIGNvbnN0IHN0YXJ0UG9wID0gcy5oaXN0b3J5WzBdPy50b3RhbFBvcCA/PyAxODUwMDtcblxuICAgIHRoaXMuc3VtbWFyeUtpY2tlci50ZXh0Q29udGVudCA9IHMuY3Jpc2lzRW5kZWRcbiAgICAgID8gYERFTU9HUkFQSElDIENSSVNJUyBcdTAwQjcgWUVBUiAke3MueWVhcn1gXG4gICAgICA6IGBDRU5UVVJZIENPTVBMRVRFIFx1MDBCNyAxOTUwXHUyMDEzJHtzLnllYXJ9YDtcbiAgICB0aGlzLnN1bW1hcnlHcmFkZS50ZXh0Q29udGVudCA9IGdyYWRlO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gcy5jcmlzaXNFbmRlZCA/ICdJbmZyYXN0cnVjdHVyZSBPdmVyd2hlbG1lZCcgOiAnQ2VudHVyeSBEZW1vZ3JhcGhpYyBSZXBvcnQnO1xuICAgIHRoaXMuc3VtbWFyeVZlcmRpY3QudGV4dENvbnRlbnQgPSB2ZXJkaWN0O1xuXG4gICAgY29uc3Qgc3RhdHMgPSBbXG4gICAgICB7IGxhYmVsOiAnRmluYWwgU2NvcmUnLCB2YWx1ZTogU3RyaW5nKHMuc2NvcmUpIH0sXG4gICAgICB7IGxhYmVsOiAnRmluYWwgRFRNIFN0YWdlJywgdmFsdWU6IGBTdGFnZSAke3MuZHRtU3RhZ2V9YCB9LFxuICAgICAgeyBsYWJlbDogJ1BvcHVsYXRpb24nLCB2YWx1ZTogYCR7Zm9ybWF0UG9wKHN0YXJ0UG9wKX0gXHUyMTkyICR7Zm9ybWF0UG9wKHMudG90YWxQb3ApfWAgfSxcbiAgICAgIHsgbGFiZWw6ICdGaW5hbCBTdGFiaWxpdHknLCB2YWx1ZTogYCR7cy5zdGFiaWxpdHl9JWAgfSxcbiAgICAgIHsgbGFiZWw6ICdUb3RhbCBEZXAuIFJhdGlvJywgdmFsdWU6IHMuZGVwZW5kZW5jeS50b3RhbC50b0ZpeGVkKDEpIH0sXG4gICAgICB7IGxhYmVsOiAnUG9saWNpZXMgRW5hY3RlZCcsIHZhbHVlOiBTdHJpbmcocy5lbmFjdGVkUG9saWNpZXMubGVuZ3RoKSB9LFxuICAgIF07XG5cbiAgICB0aGlzLnN1bW1hcnlHcmlkLmlubmVySFRNTCA9IHN0YXRzXG4gICAgICAubWFwKFxuICAgICAgICAoc3QpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdFwiPlxuICAgICAgICAgIDxzcGFuPiR7c3QubGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzdHJvbmc+JHtzdC52YWx1ZX08L3N0cm9uZz5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAodHM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnN0ZXBBbmltYXRpb24odGhpcy5zdGF0ZSwgZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBzeW5jV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnID8gJ3RpdGxlJyA6IHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zdWJzY3JlZW4gPSB0aGlzLnN0YXRlLnNjcmVlbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubGl2ZXMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy5zdGF0ZS5zdGFiaWxpdHkgLyAyNSkpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnllYXIgPSB0aGlzLnN0YXRlLnllYXI7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucm91bmQgPSB0aGlzLnN0YXRlLnJvdW5kO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmR0bVN0YWdlID0gdGhpcy5zdGF0ZS5kdG1TdGFnZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zdGFiaWxpdHkgPSB0aGlzLnN0YXRlLnN0YWJpbGl0eTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5idWRnZXRSZW1haW5pbmcgPSB0aGlzLnN0YXRlLmJ1ZGdldFJlbWFpbmluZztcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgIHN1YnNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIGxpdmVzOiA0LFxuICAgICAgICB5ZWFyOiAxOTUwLFxuICAgICAgICByb3VuZDogMSxcbiAgICAgICAgZHRtU3RhZ2U6IDEsXG4gICAgICAgIHN0YWJpbGl0eTogNzgsXG4gICAgICAgIGJ1ZGdldFJlbWFpbmluZzogMTAsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogMzApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMucmVuZGVyZXIuc3RlcEFuaW1hdGlvbih0aGlzLnN0YXRlLCBkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TmV3R2FtZTogKCkgPT4gdGhpcy5zdGFydE5ld0dhbWUoKSxcbiAgICAgIGFsbG9jYXRlOiAoc2VjdG9yOiBTZWN0b3JJZCwgZGVsdGE6IG51bWJlcikgPT4gdGhpcy5oYW5kbGVBbGxvY2F0ZShzZWN0b3IsIGRlbHRhKSxcbiAgICAgIGFkdmFuY2VEZWNhZGU6ICgpID0+IHRoaXMuaGFuZGxlQWR2YW5jZURlY2FkZSgpLFxuICAgICAgcGlja1BvbGljeTogKHBvbGljeUlkOiBzdHJpbmcpID0+IHRoaXMuaGFuZGxlUGlja1BvbGljeShwb2xpY3lJZCksXG4gICAgICBkaXNtaXNzRXZlbnQ6ICgpID0+IHRoaXMuZGlzbWlzc0V2ZW50KCksXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IERlbW9ncmFwaGljSG9yaXpvbkdhbWUoKTtcbnZvaWQgZ2FtZS5pbml0KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFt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

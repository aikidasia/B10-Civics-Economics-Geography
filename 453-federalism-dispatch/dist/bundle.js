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

  // ../tmp/pf-build-phaser-shim-hLSIYT/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hLSIYT/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/DispatchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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
    bgm: "assets/audio/bgm_dispatch.mp3",
    pickup: "assets/audio/sfx_pickup.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    supremacy: "assets/audio/sfx_supremacy.wav",
    injunction: "assets/audio/sfx_injunction.wav",
    lockout: "assets/audio/sfx_lockout.wav",
    unlock: "assets/audio/sfx_unlock.wav",
    shift_complete: "assets/audio/sfx_shift_complete.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var DispatchAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "federalism_dispatch_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      await this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted && !this.mgr.isMuted()) {
        this.startBgm();
      }
    }
    startBgm() {
      if (!this.loaded) return;
      this.bgmStarted = true;
      this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
    }
    playSfx(key, rate = 1, jitter = 0.03) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, { rate, jitter });
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      if (!next && this.loaded && !this.bgmStarted) {
        this.startBgm();
      }
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/data/policies.ts
  var SHIFTS = [
    {
      day: 1,
      name: "Day 1: Morning Docket",
      subtitle: "Core Enumerated, Reserved & Concurrent Powers",
      quota: 8,
      timeLimitSec: 95,
      spawnIntervalSec: 3.6,
      maxQueue: 4,
      supremacyChance: 0.16,
      maxTier: 2
    },
    {
      day: 2,
      name: "Day 2: Commerce & Courts",
      subtitle: "Interstate Rulings & Supremacy Challenges",
      quota: 10,
      timeLimitSec: 100,
      spawnIntervalSec: 3.1,
      maxQueue: 4,
      supremacyChance: 0.28,
      maxTier: 3
    },
    {
      day: 3,
      name: "Day 3: Constitutional Crisis",
      subtitle: "High-Volume Docket & Supremacy Audits",
      quota: 12,
      timeLimitSec: 105,
      spawnIntervalSec: 2.7,
      maxQueue: 4,
      supremacyChance: 0.36,
      maxTier: 3
    }
  ];
  var POLICY_DECK = [
    // ===================== FEDERAL ONLY (Enumerated / Delegated) =====================
    {
      id: "fed_passports",
      docket: "DOC-101",
      title: "Issue U.S. Passports",
      detail: "Authorize international travel documents",
      correctZone: "federal",
      constitutionalBasis: "Art. I & II \u2014 Foreign Affairs",
      explanation: "Enumerated Federal Power: Only the national government manages foreign relations and issues U.S. passports.",
      tier: 1
    },
    {
      id: "fed_currency",
      docket: "DOC-102",
      title: "Coin & Print Currency",
      detail: "Mint national coinage and set monetary value",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 5",
      explanation: "Enumerated Federal Power: Article I, Section 8 grants Congress exclusive power to coin money and regulate its value.",
      tier: 1
    },
    {
      id: "fed_war",
      docket: "DOC-103",
      title: "Declare War",
      detail: "Authorize national military conflict abroad",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 11",
      explanation: "Enumerated Federal Power: Only Congress has the constitutional authority to declare war.",
      tier: 1
    },
    {
      id: "fed_interstate",
      docket: "DOC-104",
      title: "Regulate Interstate Commerce",
      detail: "Set trade rules across state borders",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8 \u2014 Commerce Clause",
      explanation: "Enumerated Federal Power: The Commerce Clause assigns cross-border interstate trade regulation to Congress.",
      tier: 1
    },
    {
      id: "fed_treaties",
      docket: "DOC-105",
      title: "Negotiate Foreign Treaties",
      detail: "Sign diplomatic pacts with other nations",
      correctZone: "federal",
      constitutionalBasis: "Art. II, Sec. 2 \u2014 Treaty Power",
      explanation: "Enumerated Federal Power: Making treaties with foreign nations is exclusively a federal power.",
      tier: 1
    },
    {
      id: "fed_military",
      docket: "DOC-106",
      title: "Maintain Army & Navy",
      detail: "Fund and command national armed forces",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 12\u201313",
      explanation: "Enumerated Federal Power: Raising and supporting national armed forces belongs solely to the federal government.",
      tier: 1
    },
    {
      id: "fed_postal",
      docket: "DOC-107",
      title: "Operate Postal Service",
      detail: "Establish national post offices and mail routes",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 7",
      explanation: "Enumerated Federal Power: Congress is explicitly empowered to establish post offices and post roads.",
      tier: 2
    },
    {
      id: "fed_patents",
      docket: "DOC-108",
      title: "Grant Patents & Copyrights",
      detail: "Protect inventors and authors nationwide",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 8",
      explanation: "Enumerated Federal Power: Federal copyright and patent law is enumerated in Article I, Section 8.",
      tier: 2
    },
    {
      id: "fed_immigration",
      docket: "DOC-109",
      title: "Set Naturalization Rules",
      detail: "Establish uniform citizenship requirements",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 4",
      explanation: "Enumerated Federal Power: Only Congress can establish a uniform rule of naturalization and immigration.",
      tier: 2
    },
    {
      id: "fed_bankruptcy",
      docket: "DOC-110",
      title: "Uniform Bankruptcy Laws",
      detail: "Set national debt-reorganization statutes",
      correctZone: "federal",
      constitutionalBasis: "Art. I, Sec. 8, Cl. 4",
      explanation: "Enumerated Federal Power: Article I, Section 8 directs Congress to establish uniform bankruptcy laws.",
      tier: 3
    },
    // ===================== STATE ONLY (Reserved — 10th Amendment) =====================
    {
      id: "st_schools",
      docket: "DOC-201",
      title: "Set Local School Calendars",
      detail: "Schedule public school terms and curricula",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Reserved Power",
      explanation: "10th Amendment: Public education and school calendars are reserved to the States and local districts.",
      tier: 1
    },
    {
      id: "st_drivers",
      docket: "DOC-202",
      title: "Issue Driver\u2019s Licenses",
      detail: "Test motorists and grant driving permits",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Reserved Power",
      explanation: "10th Amendment: Licensing drivers is a classic power reserved to the States.",
      tier: 1
    },
    {
      id: "st_elections",
      docket: "DOC-203",
      title: "Conduct Local Elections",
      detail: "Run polling places and certify ballots",
      correctZone: "state",
      constitutionalBasis: "10th Amendment & Art. I, Sec. 4",
      explanation: "Reserved State Power: States administer polling stations and conduct local and state elections.",
      tier: 1
    },
    {
      id: "st_local_gov",
      docket: "DOC-204",
      title: "Create City Governments",
      detail: "Charter municipalities and county boards",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Reserved Power",
      explanation: "10th Amendment: Establishing local city and county governments is reserved exclusively to the States.",
      tier: 1
    },
    {
      id: "st_marriage",
      docket: "DOC-205",
      title: "Issue Marriage Licenses",
      detail: "Register civil marriage certificates",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Reserved Power",
      explanation: "10th Amendment: Family law and marriage licensing are reserved to the States.",
      tier: 2
    },
    {
      id: "st_intrastate",
      docket: "DOC-206",
      title: "Regulate Intrastate Trade",
      detail: "Oversee commerce solely inside one state",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Reserved Power",
      explanation: "10th Amendment: Trade conducted wholly within a single state (intrastate) is regulated by that State.",
      tier: 2
    },
    {
      id: "st_professions",
      docket: "DOC-207",
      title: "License Doctors & Teachers",
      detail: "Certify state medical and teaching boards",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Police Power",
      explanation: "10th Amendment: Occupational licensing for doctors, teachers, and attorneys is a State reserved power.",
      tier: 2
    },
    {
      id: "st_ratify",
      docket: "DOC-208",
      title: "Ratify Amendments",
      detail: "Vote on proposed constitutional changes",
      correctZone: "state",
      constitutionalBasis: "Article V \u2014 State Ratification",
      explanation: "Reserved State Role: Under Article V, state legislatures or conventions ratify constitutional amendments.",
      tier: 3
    },
    {
      id: "st_zoning",
      docket: "DOC-209",
      title: "Set Zoning & Building Codes",
      detail: "Define residential and commercial land use",
      correctZone: "state",
      constitutionalBasis: "10th Amendment \u2014 Police Power",
      explanation: "10th Amendment: Local land-use zoning and building codes fall under State reserved powers.",
      tier: 3
    },
    // ===================== CONCURRENT (Shared Federal & State) =====================
    {
      id: "con_taxes",
      docket: "DOC-301",
      title: "Collect Income Taxes",
      detail: "Levy taxes to fund public operations",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Taxation",
      explanation: "Concurrent Power: Both the Federal government and State governments have authority to levy and collect taxes.",
      tier: 1
    },
    {
      id: "con_highways",
      docket: "DOC-302",
      title: "Build & Maintain Highways",
      detail: "Construct public roads and transit routes",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Infrastructure",
      explanation: "Concurrent Power: Both Federal and State governments construct and maintain highways and public roads.",
      tier: 1
    },
    {
      id: "con_courts",
      docket: "DOC-303",
      title: "Establish Court Systems",
      detail: "Operate trial and appellate tribunals",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Dual Courts",
      explanation: "Concurrent Power: The U.S. has a dual court system\u2014both Federal and State governments establish courts.",
      tier: 1
    },
    {
      id: "con_laws",
      docket: "DOC-304",
      title: "Enforce Laws & Punish Crime",
      detail: "Prosecute offenses and uphold statutes",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Law Enforcement",
      explanation: "Concurrent Power: Both Federal agencies and State authorities make and enforce criminal and civil laws.",
      tier: 1
    },
    {
      id: "con_borrow",
      docket: "DOC-305",
      title: "Borrow Money via Bonds",
      detail: "Issue treasury or municipal public debt",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Public Credit",
      explanation: "Concurrent Power: Both the Federal government and States can borrow money by issuing public bonds.",
      tier: 2
    },
    {
      id: "con_banks",
      docket: "DOC-306",
      title: "Charter Banks & Corporations",
      detail: "Authorize financial institutions to operate",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 Dual Banking",
      explanation: "Concurrent Power: Both Federal and State governments charter banks and business corporations.",
      tier: 2
    },
    {
      id: "con_welfare",
      docket: "DOC-307",
      title: "Provide for Public Welfare",
      detail: "Fund disaster relief and social programs",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 General Welfare",
      explanation: "Concurrent Power: Both Federal and State governments fund public health, safety, and welfare programs.",
      tier: 2
    },
    {
      id: "con_eminent",
      docket: "DOC-308",
      title: "Exercise Eminent Domain",
      detail: "Acquire land for public use with compensation",
      correctZone: "concurrent",
      constitutionalBasis: "Concurrent Power \u2014 5th & 14th Amend.",
      explanation: "Concurrent Power: Both Federal and State governments may take private property for public use with just compensation.",
      tier: 3
    },
    // ===================== SUPREMACY CLAUSE CONFLICTS (Art. VI, Cl. 2 -> Federal) =====================
    {
      id: "sup_coin",
      docket: "SUP-901",
      title: "State Mints Own Silver Coins",
      detail: "State bill proposes independent state currency",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI Supremacy & Art. I, Sec. 10",
      explanation: "Supremacy Clause Conflict: States are barred from coining money. Route to Federal Supremacy to strike down state coinage.",
      tier: 1
    },
    {
      id: "sup_treaty",
      docket: "SUP-902",
      title: "State Signs Foreign Trade Pact",
      detail: "Governor signs bilateral tariff treaty abroad",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI Supremacy & Art. I, Sec. 10",
      explanation: "Supremacy Clause Conflict: No state may enter into a foreign treaty. Federal authority overrides the state claim.",
      tier: 2
    },
    {
      id: "sup_commerce",
      docket: "SUP-903",
      title: "State Tariffs Interstate Freight",
      detail: "State imposes import duty on neighbor cargo",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI Supremacy \u2014 Commerce Clause",
      explanation: "Supremacy Clause Conflict: States cannot tax interstate commerce; Federal law holds supremacy over interstate trade.",
      tier: 2
    },
    {
      id: "sup_air",
      docket: "SUP-904",
      title: "State Blocks Federal Clean Air Act",
      detail: "State statute tries to nullify EPA emissions law",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI, Cl. 2 \u2014 Supremacy Clause",
      explanation: "Supremacy Clause Conflict: Valid federal statutes are the supreme law of the land and override conflicting state laws.",
      tier: 2
    },
    {
      id: "sup_passport",
      docket: "SUP-905",
      title: "State Issues Border Passports",
      detail: "State agency prints own international passports",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI Supremacy \u2014 Foreign Affairs",
      explanation: "Supremacy Clause Conflict: Passports and foreign travel credentials fall under exclusive Federal supremacy.",
      tier: 3
    },
    {
      id: "sup_embargo",
      docket: "SUP-906",
      title: "State Declares Foreign Embargo",
      detail: "State port bans ships from a foreign nation",
      correctZone: "federal",
      isSupremacyConflict: true,
      constitutionalBasis: "Art. VI Supremacy \u2014 Foreign Commerce",
      explanation: "Supremacy Clause Conflict: Foreign commerce and embargoes belong exclusively to Congress under the Supremacy Clause.",
      tier: 3
    }
  ];

  // src/scenes/DispatchScene.ts
  var COLOR_NAVY_FILL = 1125202;
  var COLOR_NAVY_STROKE = 6467824;
  var COLOR_CRIMSON_FILL = 6035237;
  var COLOR_CRIMSON_STROKE = 15232130;
  var COLOR_GOLD_FILL = 10055708;
  var COLOR_GOLD_STROKE = 16110195;
  var COLOR_INK = "#10203a";
  var ZONE_LABELS = {
    federal: "FEDERAL ONLY",
    concurrent: "CONCURRENT",
    state: "STATE ONLY"
  };
  var DispatchScene = class extends import_phaser.default.Scene {
    audio;
    // Game state
    screen = "title";
    dayIndex = 0;
    // 0-based into SHIFTS
    score = 0;
    highScore = 0;
    lives = 5;
    maxLives = 5;
    streak = 0;
    bestStreak = 0;
    sortedCount = 0;
    totalAttempts = 0;
    injunctionCount = 0;
    timeRemaining = 95;
    spawnTimer = 0;
    lockoutRemaining = 0;
    lockoutDuration = 2.6;
    paused = false;
    deckPool = [];
    queue = [];
    selectedItem = null;
    hoveredZone = null;
    missedRulings = [];
    // Visuals
    metrics;
    deskBg;
    deskShade;
    vennGfx;
    highlightGfx;
    trayGfx;
    sealFederal;
    sealState;
    sealConcurrent;
    zoneTextFederal;
    zoneSubFederal;
    zoneTextState;
    zoneSubState;
    zoneTextConcurrent;
    zoneSubConcurrent;
    targetCallout;
    trayLabel;
    // HUD
    hudContainer;
    hudBg;
    hudDayText;
    hudQuotaText;
    hudScoreText;
    hudStreakText;
    hudTimerText;
    hudLivesLabel;
    hudLivesGfx;
    muteBtnBg;
    muteBtnText;
    // Feedback banner
    feedbackContainer;
    feedbackBg;
    feedbackIcon;
    feedbackTitle;
    feedbackBody;
    feedbackTimer = 0;
    // Lockout overlay
    lockoutContainer;
    lockoutDim;
    lockoutCard;
    lockoutGavel;
    lockoutTitle;
    lockoutReason;
    lockoutBarGfx;
    lockoutCountdownText;
    // Title & Summary overlays
    titleOverlay;
    summaryOverlay;
    // Particle texture key
    sparkKey = "gold_spark_tex";
    pointerX = 640;
    pointerY = 360;
    isCoarsePointer = false;
    resizeHandler;
    constructor() {
      super({ key: "DispatchScene" });
    }
    preload() {
      this.load.image("desk_bg", "assets/backgrounds/dispatch_desk.png");
      this.load.image("env_standard", "assets/sprites/envelope_standard.png");
      this.load.image("env_supremacy", "assets/sprites/envelope_supremacy.png");
      this.load.image("seal_federal", "assets/sprites/seal_federal.png");
      this.load.image("seal_state", "assets/sprites/seal_state.png");
      this.load.image("seal_concurrent", "assets/sprites/seal_concurrent.png");
      this.load.image("stamp_gold", "assets/sprites/stamp_gold.png");
      this.load.image("gavel", "assets/sprites/gavel_injunction.png");
    }
    create() {
      this.resetRunFlags();
      this.isCoarsePointer = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
      this.audio = new DispatchAudio();
      void this.hydrateSave();
      this.ensureSparkTexture();
      this.deskBg = this.add.image(0, 0, "desk_bg").setOrigin(0.5).setDepth(0);
      this.deskShade = this.add.rectangle(0, 0, 100, 100, 529962, 0.24).setOrigin(0.5).setDepth(1);
      this.vennGfx = this.add.graphics().setDepth(5);
      this.highlightGfx = this.add.graphics().setDepth(6);
      this.trayGfx = this.add.graphics().setDepth(7);
      this.sealFederal = this.add.image(0, 0, "seal_federal").setDepth(8).setAlpha(0.95);
      this.sealState = this.add.image(0, 0, "seal_state").setDepth(8).setAlpha(0.95);
      this.sealConcurrent = this.add.image(0, 0, "seal_concurrent").setDepth(9).setAlpha(0.96);
      this.zoneTextFederal = this.add.text(0, 0, "FEDERAL ONLY", {
        fontFamily: "Spectral, serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#e8f3ff",
        stroke: "#09182e",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(10);
      this.zoneSubFederal = this.add.text(0, 0, "Enumerated \xB7 Art. I, Sec. 8\n[1] \xB7 Supremacy Authority", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#b7d8f7",
        align: "center"
      }).setOrigin(0.5).setDepth(10);
      this.zoneTextState = this.add.text(0, 0, "STATE ONLY", {
        fontFamily: "Spectral, serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffeef1",
        stroke: "#2e0810",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(10);
      this.zoneSubState = this.add.text(0, 0, "Reserved \xB7 10th Amendment\n[3] \xB7 Local & State Powers", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#f5c2cb",
        align: "center"
      }).setOrigin(0.5).setDepth(10);
      this.zoneTextConcurrent = this.add.text(0, 0, "CONCURRENT", {
        fontFamily: "Spectral, serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#fff6da",
        stroke: "#362304",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(11);
      this.zoneSubConcurrent = this.add.text(0, 0, "Shared Powers\n[2] \xB7 Both", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#f7e1a0",
        align: "center"
      }).setOrigin(0.5).setDepth(11);
      this.targetCallout = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fff3c4",
        backgroundColor: "#0a1c36",
        padding: { left: 10, right: 10, top: 4, bottom: 4 }
      }).setOrigin(0.5).setDepth(15).setVisible(false);
      this.trayLabel = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#9ec5eb"
      }).setOrigin(0.5).setDepth(10);
      this.buildHud();
      this.buildFeedbackBanner();
      this.buildLockoutOverlay();
      this.buildTitleOverlay();
      this.buildSummaryOverlay();
      this.bindInputs();
      this.layout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.clearQueue();
      });
      this.registerWindowHandle();
    }
    resetRunFlags() {
      this.screen = "title";
      this.dayIndex = 0;
      this.score = 0;
      this.lives = this.maxLives;
      this.streak = 0;
      this.bestStreak = 0;
      this.sortedCount = 0;
      this.totalAttempts = 0;
      this.injunctionCount = 0;
      this.timeRemaining = SHIFTS[0].timeLimitSec;
      this.spawnTimer = 0;
      this.lockoutRemaining = 0;
      this.paused = false;
      this.selectedItem = null;
      this.hoveredZone = null;
      this.missedRulings = [];
      this.queue = [];
    }
    async hydrateSave() {
      const savedHigh = await loadState("high_score", 0);
      if (Number.isFinite(savedHigh) && savedHigh > this.highScore) {
        this.highScore = savedHigh;
      }
    }
    ensureSparkTexture() {
      if (this.textures.exists(this.sparkKey)) return;
      const g = this.add.graphics();
      g.fillStyle(16768890, 1);
      g.fillCircle(8, 8, 7);
      g.fillStyle(16777215, 0.9);
      g.fillCircle(8, 8, 3);
      g.generateTexture(this.sparkKey, 16, 16);
      g.destroy();
    }
    buildHud() {
      this.hudContainer = this.add.container(0, 0).setDepth(40);
      this.hudBg = this.add.rectangle(0, 0, 1280, 54, 595756, 0.94).setOrigin(0, 0);
      const bottomRule = this.add.rectangle(0, 53, 1280, 2, 13938002, 0.7).setOrigin(0, 0);
      bottomRule.setName("hudRule");
      this.hudDayText = this.add.text(0, 0, "DAY 1 \xB7 MORNING DOCKET", {
        fontFamily: "Spectral, serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#f7e4b4"
      }).setOrigin(0, 0.5);
      this.hudQuotaText = this.add.text(0, 0, "QUOTA 0/8", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#9fd2ff"
      }).setOrigin(0.5);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffe28a"
      }).setOrigin(0.5);
      this.hudStreakText = this.add.text(0, 0, "STREAK x0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#7ef0b8"
      }).setOrigin(0.5);
      this.hudLivesLabel = this.add.text(0, 0, "AUDIT", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#c7ddf5"
      }).setOrigin(1, 0.5);
      this.hudLivesGfx = this.add.graphics();
      this.hudTimerText = this.add.text(0, 0, "01:35", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(1, 0.5);
      this.muteBtnBg = this.add.rectangle(0, 0, 44, 36, 1454425, 1).setStrokeStyle(1.5, 13938002, 0.85).setInteractive({ useHandCursor: true });
      this.muteBtnText = this.add.text(0, 0, "SFX", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f7e4b4"
      }).setOrigin(0.5);
      this.muteBtnBg.on("pointerdown", (p) => {
        p.event.stopPropagation();
        void this.audio.initAndUnlock();
        const muted = this.audio.toggleMute();
        this.muteBtnText.setText(muted ? "OFF" : "SFX");
        this.muteBtnBg.setFillStyle(muted ? 3872804 : 1454425, 1);
        if (!muted) this.audio.playSfx("click");
      });
      this.hudContainer.add([
        this.hudBg,
        bottomRule,
        this.hudDayText,
        this.hudQuotaText,
        this.hudScoreText,
        this.hudStreakText,
        this.hudLivesLabel,
        this.hudLivesGfx,
        this.hudTimerText,
        this.muteBtnBg,
        this.muteBtnText
      ]);
      this.hudContainer.setScrollFactor(0, 0, true);
    }
    buildFeedbackBanner() {
      this.feedbackContainer = this.add.container(0, 0).setDepth(55).setVisible(false);
      this.feedbackBg = this.add.graphics();
      this.feedbackIcon = this.add.image(-250, 0, "gavel").setDisplaySize(44, 44);
      this.feedbackTitle = this.add.text(-215, -14, "COURT INJUNCTION", {
        fontFamily: "Spectral, serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#ffd1d9"
      }).setOrigin(0, 0.5);
      this.feedbackBody = this.add.text(-215, 9, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#ffffff",
        wordWrap: { width: 470 }
      }).setOrigin(0, 0.5);
      this.feedbackContainer.add([
        this.feedbackBg,
        this.feedbackIcon,
        this.feedbackTitle,
        this.feedbackBody
      ]);
    }
    buildLockoutOverlay() {
      this.lockoutContainer = this.add.container(0, 0).setDepth(75).setVisible(false);
      this.lockoutDim = this.add.rectangle(0, 0, 1280, 720, 2819856, 0.68).setOrigin(0.5).setInteractive();
      this.lockoutCard = this.add.graphics();
      this.lockoutGavel = this.add.image(0, -68, "gavel").setDisplaySize(76, 76);
      this.lockoutTitle = this.add.text(0, -10, "INJUNCTION AUDIT \u2014 DESK LOCKED", {
        fontFamily: "Spectral, serif",
        fontSize: "24px",
        fontStyle: "bold",
        color: "#ffd9df"
      }).setOrigin(0.5);
      this.lockoutReason = this.add.text(0, 30, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#fff2f4",
        align: "center",
        wordWrap: { width: 460 }
      }).setOrigin(0.5);
      this.lockoutBarGfx = this.add.graphics();
      this.lockoutCountdownText = this.add.text(0, 95, "Resuming in 2.6s...", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffcf70"
      }).setOrigin(0.5);
      this.lockoutContainer.add([
        this.lockoutDim,
        this.lockoutCard,
        this.lockoutGavel,
        this.lockoutTitle,
        this.lockoutReason,
        this.lockoutBarGfx,
        this.lockoutCountdownText
      ]);
    }
    buildTitleOverlay() {
      this.titleOverlay = this.add.container(0, 0).setDepth(90);
      this.rebuildTitleOverlayContent(this.scale.width, this.scale.height);
    }
    rebuildTitleOverlayContent(w, h) {
      this.titleOverlay.removeAll(true);
      const compact = w < 760 || h < 500;
      const panelW = Math.min(w - 32, compact ? 520 : 660);
      const panelH = Math.min(h - 32, compact ? 330 : 410);
      const dim = this.add.rectangle(w / 2, h / 2, w, h, 398118, 0.72).setInteractive();
      const card = this.add.graphics();
      const x0 = w / 2 - panelW / 2;
      const y0 = h / 2 - panelH / 2;
      card.fillStyle(794429, 0.96);
      card.fillRoundedRect(x0, y0, panelW, panelH, 14);
      card.lineStyle(2.5, 14464604, 0.95);
      card.strokeRoundedRect(x0, y0, panelW, panelH, 14);
      card.lineStyle(1, 6071526, 0.45);
      card.strokeRoundedRect(x0 + 8, y0 + 8, panelW - 16, panelH - 16, 10);
      const sealSize = compact ? 46 : 62;
      const sealY = y0 + (compact ? 42 : 56);
      const sFed = this.add.image(w / 2 - sealSize * 1.15, sealY, "seal_federal").setDisplaySize(sealSize, sealSize);
      const sCon = this.add.image(w / 2, sealY - 4, "seal_concurrent").setDisplaySize(sealSize * 1.08, sealSize * 1.08);
      const sSta = this.add.image(w / 2 + sealSize * 1.15, sealY, "seal_state").setDisplaySize(sealSize, sealSize);
      const title = this.add.text(w / 2, sealY + (compact ? 46 : 62), "FEDERALISM DISPATCH", {
        fontFamily: "Spectral, serif",
        fontSize: compact ? "28px" : "38px",
        fontStyle: "bold",
        color: "#f9e7bc",
        stroke: "#061224",
        strokeThickness: 5
      }).setOrigin(0.5);
      const sub = this.add.text(
        w / 2,
        title.y + (compact ? 32 : 40),
        "Sort constitutional rulings into Federal, State, or Concurrent jurisdiction.\nEnforce the Supremacy Clause when states overstep federal authority.",
        {
          fontFamily: "SpaceMono, monospace",
          fontSize: compact ? "12px" : "13px",
          color: "#cfe3fa",
          align: "center",
          wordWrap: { width: panelW - 48 }
        }
      ).setOrigin(0.5);
      const chipY = sub.y + (compact ? 44 : 58);
      const chipW = Math.min(176, (panelW - 64) / 3);
      const chipH = compact ? 42 : 48;
      const chips = [
        { dx: -(chipW + 10), fill: COLOR_NAVY_FILL, stroke: COLOR_NAVY_STROKE, label: "FEDERAL", sub: "Art. I Enumerated" },
        { dx: 0, fill: COLOR_GOLD_FILL, stroke: COLOR_GOLD_STROKE, label: "CONCURRENT", sub: "Shared Powers" },
        { dx: chipW + 10, fill: COLOR_CRIMSON_FILL, stroke: COLOR_CRIMSON_STROKE, label: "STATE", sub: "10th Amend." }
      ];
      const chipObjects = [];
      for (const c of chips) {
        const g = this.add.graphics();
        g.fillStyle(c.fill, 0.92);
        g.fillRoundedRect(w / 2 + c.dx - chipW / 2, chipY - chipH / 2, chipW, chipH, 8);
        g.lineStyle(1.5, c.stroke, 0.9);
        g.strokeRoundedRect(w / 2 + c.dx - chipW / 2, chipY - chipH / 2, chipW, chipH, 8);
        const t1 = this.add.text(w / 2 + c.dx, chipY - 8, c.label, {
          fontFamily: "Spectral, serif",
          fontSize: compact ? "13px" : "15px",
          fontStyle: "bold",
          color: "#ffffff"
        }).setOrigin(0.5);
        const t2 = this.add.text(w / 2 + c.dx, chipY + 10, c.sub, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#e5eef9"
        }).setOrigin(0.5);
        chipObjects.push(g, t1, t2);
      }
      const btnY = y0 + panelH - (compact ? 44 : 58);
      const btnW = compact ? 220 : 250;
      const btnH = 50;
      const btnBg = this.add.rectangle(w / 2, btnY, btnW, btnH, 13935672, 1).setStrokeStyle(2.5, 16773310, 1).setInteractive({ useHandCursor: true });
      const btnText = this.add.text(w / 2, btnY, "START SHIFT", {
        fontFamily: "Spectral, serif",
        fontSize: "21px",
        fontStyle: "bold",
        color: "#111c30"
      }).setOrigin(0.5);
      const startHandler = () => {
        void this.audio.initAndUnlock();
        this.audio.playSfx("click");
        this.startShift(1);
      };
      btnBg.on("pointerdown", startHandler);
      btnBg.on("pointerover", () => btnBg.setFillStyle(15252562, 1));
      btnBg.on("pointerout", () => btnBg.setFillStyle(13935672, 1));
      const hintText = this.add.text(
        w / 2,
        btnY + 34,
        this.isCoarsePointer ? "Drag envelopes or tap to select & route" : "Drag envelopes, click to route, or press [1] [2] [3]",
        {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#9ec5eb"
        }
      ).setOrigin(0.5);
      this.titleOverlay.add([
        dim,
        card,
        sFed,
        sCon,
        sSta,
        title,
        sub,
        ...chipObjects,
        btnBg,
        btnText,
        hintText
      ]);
      this.titleOverlay.setVisible(this.screen === "title");
    }
    buildSummaryOverlay() {
      this.summaryOverlay = this.add.container(0, 0).setDepth(92).setVisible(false);
    }
    showSummaryOverlay(victory) {
      this.summaryOverlay.removeAll(true);
      const w = this.scale.width;
      const h = this.scale.height;
      const compact = w < 760 || h < 500;
      const shift = SHIFTS[this.dayIndex];
      const hasNextDay = victory && this.dayIndex < SHIFTS.length - 1;
      const panelW = Math.min(w - 32, compact ? 520 : 620);
      const hasMisses = this.missedRulings.length > 0;
      const panelH = Math.min(h - 28, compact ? hasMisses ? 345 : 290 : hasMisses ? 440 : 350);
      const x0 = w / 2 - panelW / 2;
      const y0 = h / 2 - panelH / 2;
      const dim = this.add.rectangle(w / 2, h / 2, w, h, 397860, 0.78).setInteractive();
      const card = this.add.graphics();
      card.fillStyle(794429, 0.97);
      card.fillRoundedRect(x0, y0, panelW, panelH, 14);
      card.lineStyle(2.5, victory ? 15056734 : 14703986, 0.96);
      card.strokeRoundedRect(x0, y0, panelW, panelH, 14);
      const icon = this.add.image(w / 2, y0 + 38, victory ? "stamp_gold" : "gavel").setDisplaySize(compact ? 48 : 60, compact ? 48 : 60);
      const header = this.add.text(
        w / 2,
        y0 + (compact ? 74 : 84),
        victory ? `${shift.name.toUpperCase()} \u2014 COMPLETE` : "DISPATCH AUDIT SUSPENSION",
        {
          fontFamily: "Spectral, serif",
          fontSize: compact ? "20px" : "25px",
          fontStyle: "bold",
          color: victory ? "#fae4a7" : "#ffc9d2"
        }
      ).setOrigin(0.5);
      const acc = this.totalAttempts > 0 ? Math.round(this.sortedCount / this.totalAttempts * 100) : 100;
      const statsText = this.add.text(
        w / 2,
        header.y + (compact ? 36 : 44),
        `SCORE: ${this.score}   \xB7   ACCURACY: ${acc}%   \xB7   BEST STREAK: x${this.bestStreak}
SORTED: ${this.sortedCount}/${shift.quota}   \xB7   HIGH SCORE: ${this.highScore}`,
        {
          fontFamily: "SpaceMono, monospace",
          fontSize: compact ? "12px" : "14px",
          fontStyle: "bold",
          color: "#dceeff",
          align: "center",
          lineSpacing: 6
        }
      ).setOrigin(0.5);
      const extras = [];
      if (hasMisses) {
        const reviewY = statsText.y + (compact ? 38 : 48);
        const revHead = this.add.text(x0 + 24, reviewY, "INJUNCTION REVIEW:", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#ff9ead"
        }).setOrigin(0, 0.5);
        extras.push(revHead);
        const shown = this.missedRulings.slice(0, compact ? 1 : 2);
        shown.forEach((m, idx) => {
          const line = this.add.text(
            x0 + 24,
            reviewY + 20 + idx * 44,
            `\u2022 ${m.card.title} \u2192 ${ZONE_LABELS[m.card.correctZone]} (${m.card.constitutionalBasis})`,
            {
              fontFamily: "SpaceMono, monospace",
              fontSize: compact ? "11px" : "12px",
              color: "#f3f7fc",
              wordWrap: { width: panelW - 48 }
            }
          ).setOrigin(0, 0);
          extras.push(line);
        });
      }
      const btnY = y0 + panelH - 42;
      const primaryLabel = hasNextDay ? `NEXT: DAY ${this.dayIndex + 2}` : victory ? "PLAY AGAIN" : "RETRY SHIFT";
      const btnBg = this.add.rectangle(w / 2, btnY, 240, 48, victory ? 13935672 : 13057108, 1).setStrokeStyle(2, 16773836, 0.95).setInteractive({ useHandCursor: true });
      const btnTxt = this.add.text(w / 2, btnY, primaryLabel, {
        fontFamily: "Spectral, serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: victory ? "#111c30" : "#ffffff"
      }).setOrigin(0.5);
      btnBg.on("pointerdown", () => {
        void this.audio.initAndUnlock();
        this.audio.playSfx("click");
        if (hasNextDay) {
          this.startShift(this.dayIndex + 2);
        } else if (victory) {
          this.score = 0;
          this.startShift(1);
        } else {
          this.startShift(this.dayIndex + 1);
        }
      });
      this.summaryOverlay.add([dim, card, icon, header, statsText, ...extras, btnBg, btnTxt]);
      this.summaryOverlay.setVisible(true);
    }
    bindInputs() {
      this.input.on("pointermove", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        if (this.screen === "playing" && this.lockoutRemaining <= 0 && this.selectedItem && !this.selectedItem.isDragging) {
          this.setHoveredZone(this.getZoneAt(p.x, p.y));
        }
      });
      this.input.on("pointerdown", (p, currentlyOver) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        void this.audio.initAndUnlock();
        if (this.screen !== "playing" || this.lockoutRemaining > 0) return;
        if (currentlyOver.length > 0) return;
        const zone = this.getZoneAt(p.x, p.y);
        if (zone && this.selectedItem) {
          this.routeEnvelope(this.selectedItem, zone, p.x, p.y);
        }
      });
      this.input.keyboard?.on("keydown-ONE", () => this.tryKeyboardRoute("federal"));
      this.input.keyboard?.on("keydown-TWO", () => this.tryKeyboardRoute("concurrent"));
      this.input.keyboard?.on("keydown-THREE", () => this.tryKeyboardRoute("state"));
      this.input.keyboard?.on("keydown-ENTER", () => this.handlePrimaryShortcut());
      this.input.keyboard?.on("keydown-SPACE", () => this.handlePrimaryShortcut());
      this.input.keyboard?.on("keydown-M", () => {
        void this.audio.initAndUnlock();
        const muted = this.audio.toggleMute();
        this.muteBtnText.setText(muted ? "OFF" : "SFX");
      });
    }
    handlePrimaryShortcut() {
      if (this.screen === "title") {
        void this.audio.initAndUnlock();
        this.audio.playSfx("click");
        this.startShift(1);
      } else if (this.screen === "summary") {
        this.audio.playSfx("click");
        if (this.dayIndex < SHIFTS.length - 1) {
          this.startShift(this.dayIndex + 2);
        } else {
          this.score = 0;
          this.startShift(1);
        }
      } else if (this.screen === "gameover") {
        this.audio.playSfx("click");
        this.startShift(this.dayIndex + 1);
      }
    }
    tryKeyboardRoute(zone) {
      if (this.screen !== "playing" || this.lockoutRemaining > 0) return;
      const target = this.selectedItem ?? this.queue[0];
      if (!target) return;
      const pt = this.getZoneCenter(zone);
      this.routeEnvelope(target, zone, pt.x, pt.y);
    }
    startShift(dayNumber = 1) {
      const idx = import_phaser.default.Math.Clamp(dayNumber - 1, 0, SHIFTS.length - 1);
      this.dayIndex = idx;
      const shift = SHIFTS[this.dayIndex];
      if (idx === 0 && this.screen !== "playing") {
        this.score = 0;
      }
      this.screen = "playing";
      this.lives = this.maxLives;
      this.streak = 0;
      this.bestStreak = 0;
      this.sortedCount = 0;
      this.totalAttempts = 0;
      this.injunctionCount = 0;
      this.timeRemaining = shift.timeLimitSec;
      this.spawnTimer = 0.6;
      this.lockoutRemaining = 0;
      this.missedRulings = [];
      this.selectedItem = null;
      this.setHoveredZone(null);
      this.titleOverlay.setVisible(false);
      this.summaryOverlay.setVisible(false);
      this.lockoutContainer.setVisible(false);
      this.feedbackContainer.setVisible(false);
      this.clearQueue();
      this.deckPool = this.buildDeckForShift(shift);
      for (let i = 0; i < 3; i++) {
        this.spawnEnvelope();
      }
      if (this.queue.length > 0) {
        this.selectEnvelope(this.queue[0]);
      }
      this.updateHud();
      this.audio.startBgm();
    }
    buildDeckForShift(shift) {
      const regulars = POLICY_DECK.filter((c) => !c.isSupremacyConflict && c.tier <= shift.maxTier);
      const supremacies = POLICY_DECK.filter((c) => c.isSupremacyConflict && c.tier <= shift.maxTier);
      const pool = [];
      const shuffledReg = import_phaser.default.Utils.Array.Shuffle([...regulars]);
      const shuffledSup = import_phaser.default.Utils.Array.Shuffle([...supremacies]);
      const needed = shift.quota + 10;
      let regIdx = 0;
      let supIdx = 0;
      for (let i = 0; i < needed; i++) {
        const injectSup = i >= 2 && shuffledSup.length > 0 && (Math.random() < shift.supremacyChance || i === 3 && shift.day === 1);
        if (injectSup) {
          pool.push(shuffledSup[supIdx % shuffledSup.length]);
          supIdx++;
        } else {
          pool.push(shuffledReg[regIdx % shuffledReg.length]);
          regIdx++;
        }
      }
      return pool;
    }
    clearQueue() {
      for (const item of this.queue) {
        item.pulseTween?.stop();
        item.container.destroy();
      }
      this.queue = [];
      this.selectedItem = null;
    }
    spawnEnvelope() {
      const shift = SHIFTS[this.dayIndex];
      if (this.queue.length >= shift.maxQueue) return;
      let card = this.deckPool.shift();
      if (!card) {
        this.deckPool = this.buildDeckForShift(shift);
        card = this.deckPool.shift();
      }
      const usedSlots = new Set(this.queue.map((q) => q.slotIndex));
      let slotIndex = 0;
      while (usedSlots.has(slotIndex) && slotIndex < shift.maxQueue) {
        slotIndex++;
      }
      const pos = this.getSlotPosition(slotIndex);
      const { cardW, cardH, isCompact } = this.metrics;
      const container = this.add.container(pos.x, pos.y + 80).setDepth(22);
      const shadow = this.add.rectangle(4, 6, cardW - 6, cardH - 6, 265240, 0.48);
      const isSup = Boolean(card.isSupremacyConflict);
      const texKey = isSup ? "env_supremacy" : "env_standard";
      const bodyWidthPx = isSup ? 322 : 335;
      const bodyHeightPx = isSup ? 245 : 258;
      const scale = Math.min(cardW / bodyWidthPx, cardH / bodyHeightPx);
      const drawW = bodyWidthPx * scale;
      const drawH = bodyHeightPx * scale;
      const sprite = this.add.image(0, 0, texKey).setScale(scale);
      shadow.setSize(drawW - 4, drawH - 4);
      const selectFrame = this.add.graphics();
      const badgeY = -drawH * 0.21;
      const badgeBg = this.add.rectangle(
        0,
        badgeY,
        drawW * 0.84,
        isCompact ? 15 : 19,
        isSup ? 11017521 : 1455198,
        0.95
      );
      const badgeTxt = this.add.text(0, badgeY, isSup ? "\u26A0 SUPREMACY" : `DOCKET ${card.docket}`, {
        fontFamily: "SpaceMono, monospace",
        fontSize: isCompact ? "8px" : "10px",
        fontStyle: "bold",
        color: isSup ? "#fff2cc" : "#d6ebff"
      }).setOrigin(0.5);
      const titleTxt = this.add.text(0, isCompact ? drawH * 0.1 : drawH * 0.03, card.title, {
        fontFamily: "Spectral, serif",
        fontSize: isCompact ? "11px" : "15px",
        fontStyle: "bold",
        color: COLOR_INK,
        align: "center",
        wordWrap: { width: drawW - 16 }
      }).setOrigin(0.5);
      const detailTxt = this.add.text(0, drawH * 0.28, card.detail, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "10px",
        color: "#344966",
        align: "center",
        wordWrap: { width: drawW - 18 }
      }).setOrigin(0.5).setVisible(!isCompact);
      container.add([shadow, sprite, selectFrame, badgeBg, badgeTxt, titleTxt, detailTxt]);
      container.setSize(drawW, drawH);
      container.setData("drawW", drawW);
      container.setData("drawH", drawH);
      container.setInteractive({ draggable: true, useHandCursor: true });
      const item = {
        card,
        container,
        slotIndex,
        homeX: pos.x,
        homeY: pos.y,
        isDragging: false,
        dragStartX: pos.x,
        dragStartY: pos.y,
        selectFrame
      };
      if (isSup) {
        this.audio.playSfx("supremacy");
        item.pulseTween = this.tweens.add({
          targets: sprite,
          scaleX: scale * 1.03,
          scaleY: scale * 1.03,
          duration: 520,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut"
        });
      }
      this.tweens.add({
        targets: container,
        y: pos.y,
        duration: 240,
        ease: "Back.easeOut"
      });
      container.on("pointerdown", (p) => {
        if (this.screen !== "playing" || this.lockoutRemaining > 0) return;
        void this.audio.initAndUnlock();
        this.audio.playSfx("pickup");
        item.dragStartX = p.x;
        item.dragStartY = p.y;
        this.selectEnvelope(item);
      });
      container.on("dragstart", () => {
        if (this.screen !== "playing" || this.lockoutRemaining > 0) return;
        item.isDragging = true;
        container.setDepth(45);
        this.tweens.add({
          targets: container,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 100,
          ease: "Quad.easeOut"
        });
      });
      container.on("drag", (p, dragX, dragY) => {
        if (!item.isDragging || this.lockoutRemaining > 0) return;
        const vx = dragX - container.x;
        container.setPosition(dragX, dragY);
        container.setAngle(import_phaser.default.Math.Clamp(vx * 0.45, -10, 10));
        this.setHoveredZone(this.getZoneAt(p.x, p.y));
      });
      container.on("dragend", (p) => {
        if (!item.isDragging) return;
        item.isDragging = false;
        container.setAngle(0);
        const zone = this.getZoneAt(p.x, p.y);
        if (zone && this.lockoutRemaining <= 0 && this.screen === "playing") {
          this.routeEnvelope(item, zone, p.x, p.y);
          return;
        }
        this.setHoveredZone(null);
        container.setDepth(22);
        this.tweens.add({
          targets: container,
          x: item.homeX,
          y: item.homeY,
          scaleX: 1,
          scaleY: 1,
          duration: 180,
          ease: "Back.easeOut"
        });
      });
      this.queue.push(item);
      if (!this.selectedItem) {
        this.selectEnvelope(item);
      }
    }
    selectEnvelope(item) {
      this.selectedItem = item;
      for (const q of this.queue) {
        q.selectFrame.clear();
        if (q === item) {
          const hw = this.metrics.cardW / 2 + 4;
          const hh = this.metrics.cardH / 2 + 4;
          q.selectFrame.lineStyle(3, 16768112, 1);
          q.selectFrame.strokeRoundedRect(-hw, -hh, hw * 2, hh * 2, 8);
        }
      }
    }
    routeEnvelope(item, chosenZone, dropX, dropY) {
      const idx = this.queue.indexOf(item);
      if (idx === -1) return;
      this.queue.splice(idx, 1);
      if (this.selectedItem === item) {
        this.selectedItem = null;
      }
      this.setHoveredZone(null);
      this.totalAttempts++;
      const card = item.card;
      const isCorrect = chosenZone === card.correctZone;
      item.pulseTween?.stop();
      item.container.disableInteractive();
      if (isCorrect) {
        this.sortedCount++;
        this.streak++;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        const basePts = card.isSupremacyConflict ? 160 : 100;
        const streakBonus = Math.min(this.streak - 1, 8) * 20;
        const gained = basePts + streakBonus;
        this.score += gained;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          void saveState("high_score", this.highScore);
        }
        const stampPt = this.getZoneCenter(chosenZone);
        const sx = import_phaser.default.Math.Linear(dropX, stampPt.x, 0.45);
        const sy = import_phaser.default.Math.Linear(dropY, stampPt.y, 0.45);
        this.tweens.add({
          targets: item.container,
          x: sx,
          y: sy,
          scaleX: 0.45,
          scaleY: 0.45,
          alpha: 0,
          duration: 210,
          ease: "Cubic.easeIn",
          onComplete: () => item.container.destroy()
        });
        this.playGoldenStampVfx(sx, sy, gained, card.isSupremacyConflict);
        this.audio.playSfx("stamp", 1 + Math.min(this.streak * 0.025, 0.22));
        this.showFeedback(
          true,
          card.isSupremacyConflict ? "SUPREMACY ENFORCED" : `FILED: ${ZONE_LABELS[chosenZone]}`,
          `${card.title} \u2014 ${card.constitutionalBasis}`
        );
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(14);
        }
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.injunctionCount++;
        this.missedRulings.push({ card, chosenZone });
        this.tweens.add({
          targets: item.container,
          alpha: 0,
          scaleX: 0.85,
          scaleY: 0.85,
          duration: 180,
          onComplete: () => item.container.destroy()
        });
        this.cameras.main.shake(220, 8e-3);
        this.audio.playSfx("injunction");
        this.flashZoneError(chosenZone);
        const title = card.isSupremacyConflict ? "SUPREMACY CLAUSE INJUNCTION" : "CONSTITUTIONAL COURT INJUNCTION";
        this.showFeedback(false, title, card.explanation);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([30, 40, 30]);
        }
        const triggerLockout = this.lives > 0 && (Boolean(card.isSupremacyConflict) || this.injunctionCount % 2 === 0);
        if (triggerLockout) {
          this.startDeskLockout(card.explanation);
        }
      }
      if (this.queue.length > 0) {
        this.selectEnvelope(this.queue[0]);
      } else if (this.sortedCount < SHIFTS[this.dayIndex].quota && this.lives > 0) {
        this.spawnEnvelope();
      }
      this.updateHud();
      this.checkShiftEnd();
    }
    playGoldenStampVfx(x, y, points, supremacy) {
      const ring1 = this.add.circle(x, y, 22, 16768885, 0.45).setDepth(50);
      ring1.setStrokeStyle(4, 16774074, 0.95);
      this.tweens.add({
        targets: ring1,
        scaleX: 3.1,
        scaleY: 3.1,
        alpha: 0,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => ring1.destroy()
      });
      const ring2 = this.add.circle(x, y, 14, 13933354, 0.25).setDepth(50);
      ring2.setStrokeStyle(2.5, 16240488, 0.85);
      this.tweens.add({
        targets: ring2,
        scaleX: 4.2,
        scaleY: 4.2,
        alpha: 0,
        duration: 540,
        ease: "Quad.easeOut",
        onComplete: () => ring2.destroy()
      });
      const stamp = this.add.image(x, y, "stamp_gold").setDepth(52).setDisplaySize(96, 96).setScale(0.7).setAlpha(0.95);
      const targetScale = stamp.scaleX * 0.62;
      this.tweens.add({
        targets: stamp,
        scaleX: targetScale,
        scaleY: targetScale,
        angle: import_phaser.default.Math.Between(-10, 10),
        duration: 130,
        ease: "Back.easeIn",
        onComplete: () => {
          this.tweens.add({
            targets: stamp,
            alpha: 0,
            duration: 520,
            delay: 240,
            ease: "Quad.easeOut",
            onComplete: () => stamp.destroy()
          });
        }
      });
      const emitter = this.add.particles(x, y, this.sparkKey, {
        speed: { min: 70, max: 210 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 460,
        quantity: 14,
        emitting: false
      });
      emitter.setDepth(53);
      emitter.explode(14);
      this.time.delayedCall(520, () => emitter.destroy());
      const label = supremacy ? `+${points} SUPREMACY!` : `+${points}`;
      const pop = this.add.text(x, y - 28, label, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffe680",
        stroke: "#0a1930",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(54);
      this.tweens.add({
        targets: pop,
        y: y - 76,
        alpha: 0,
        duration: 780,
        ease: "Cubic.easeOut",
        onComplete: () => pop.destroy()
      });
    }
    flashZoneError(zone) {
      const pt = this.getZoneCenter(zone);
      const flash = this.add.circle(pt.x, pt.y, this.metrics.radius * 0.72, 15215688, 0.35).setDepth(48);
      this.tweens.add({
        targets: flash,
        alpha: 0,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 360,
        ease: "Quad.easeOut",
        onComplete: () => flash.destroy()
      });
    }
    showFeedback(positive, title, body) {
      const w = this.scale.width;
      const bannerW = Math.min(w - 32, 600);
      const bannerH = 66;
      this.feedbackBg.clear();
      this.feedbackBg.fillStyle(positive ? 994596 : 4853787, 0.95);
      this.feedbackBg.fillRoundedRect(-bannerW / 2, -bannerH / 2, bannerW, bannerH, 10);
      this.feedbackBg.lineStyle(2, positive ? 6478235 : 15887232, 0.95);
      this.feedbackBg.strokeRoundedRect(-bannerW / 2, -bannerH / 2, bannerW, bannerH, 10);
      this.feedbackIcon.setTexture(positive ? "stamp_gold" : "gavel").setDisplaySize(40, 40).setPosition(-bannerW / 2 + 30, 0);
      this.feedbackTitle.setText(title).setColor(positive ? "#aef5ce" : "#ffd1d9").setPosition(-bannerW / 2 + 60, -14);
      this.feedbackBody.setText(body).setWordWrapWidth(bannerW - 76).setPosition(-bannerW / 2 + 60, 10);
      this.feedbackContainer.setPosition(w / 2, this.metrics.hudH + 42);
      this.feedbackContainer.setVisible(true).setAlpha(1);
      this.feedbackTimer = positive ? 2.4 : 4.2;
    }
    startDeskLockout(reason) {
      this.lockoutDuration = 2.6;
      this.lockoutRemaining = this.lockoutDuration;
      this.audio.playSfx("lockout");
      const w = this.scale.width;
      const h = this.scale.height;
      const cardW = Math.min(w - 36, 520);
      const cardH = 240;
      this.lockoutContainer.setPosition(w / 2, h / 2).setVisible(true);
      this.lockoutDim.setSize(w, h);
      this.lockoutCard.clear();
      this.lockoutCard.fillStyle(3016978, 0.96);
      this.lockoutCard.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
      this.lockoutCard.lineStyle(3, 15883379, 0.95);
      this.lockoutCard.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
      this.lockoutReason.setText(reason).setWordWrapWidth(cardW - 44);
      this.updateLockoutBar();
    }
    updateLockoutBar() {
      const barW = Math.min(this.scale.width - 100, 380);
      const barH = 12;
      const pct = import_phaser.default.Math.Clamp(this.lockoutRemaining / this.lockoutDuration, 0, 1);
      this.lockoutBarGfx.clear();
      this.lockoutBarGfx.fillStyle(1311752, 0.9);
      this.lockoutBarGfx.fillRoundedRect(-barW / 2, 68, barW, barH, 6);
      this.lockoutBarGfx.fillStyle(15883379, 1);
      this.lockoutBarGfx.fillRoundedRect(-barW / 2, 68, barW * pct, barH, 6);
      this.lockoutCountdownText.setText(`Audit hold \u2014 resuming in ${Math.max(0, this.lockoutRemaining).toFixed(1)}s`);
    }
    checkShiftEnd() {
      const shift = SHIFTS[this.dayIndex];
      if (this.lives <= 0 || this.timeRemaining <= 0) {
        this.screen = "gameover";
        this.lockoutRemaining = 0;
        this.lockoutContainer.setVisible(false);
        this.audio.playSfx("injunction");
        void saveState("high_score", this.highScore);
        this.showSummaryOverlay(false);
        return;
      }
      if (this.sortedCount >= shift.quota) {
        const timeBonus = Math.round(this.timeRemaining * 5);
        this.score += timeBonus;
        if (this.score > this.highScore) {
          this.highScore = this.score;
        }
        void saveState("high_score", this.highScore);
        this.screen = "summary";
        this.lockoutRemaining = 0;
        this.lockoutContainer.setVisible(false);
        this.audio.playSfx("shift_complete");
        this.showSummaryOverlay(true);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.paused) return;
      const pulse = 1 + Math.sin(this.time.now * 22e-4) * 0.025;
      const baseSeal = this.metrics ? Math.min(this.metrics.radius * 0.44, 78) : 64;
      if (this.sealFederal) {
        this.sealFederal.setDisplaySize(
          baseSeal * (this.hoveredZone === "federal" ? 1.12 : pulse),
          baseSeal * (this.hoveredZone === "federal" ? 1.12 : pulse)
        );
        this.sealState.setDisplaySize(
          baseSeal * (this.hoveredZone === "state" ? 1.12 : pulse),
          baseSeal * (this.hoveredZone === "state" ? 1.12 : pulse)
        );
        const cSeal = baseSeal * 0.92;
        this.sealConcurrent.setDisplaySize(
          cSeal * (this.hoveredZone === "concurrent" ? 1.14 : pulse),
          cSeal * (this.hoveredZone === "concurrent" ? 1.14 : pulse)
        );
      }
      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= dt;
        if (this.feedbackTimer <= 0) {
          this.feedbackContainer.setVisible(false);
        }
      }
      if (this.screen !== "playing") return;
      if (this.lockoutRemaining > 0) {
        this.lockoutRemaining -= dt;
        if (this.lockoutRemaining <= 0) {
          this.lockoutRemaining = 0;
          this.lockoutContainer.setVisible(false);
          this.audio.playSfx("unlock");
        } else {
          this.updateLockoutBar();
        }
        return;
      }
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.updateHud();
        this.checkShiftEnd();
        return;
      }
      const shift = SHIFTS[this.dayIndex];
      if (this.queue.length < shift.maxQueue) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnEnvelope();
          this.spawnTimer = shift.spawnIntervalSec;
        }
      }
      this.updateHud();
    }
    getZoneAt(x, y) {
      if (!this.metrics) return null;
      const { leftX, rightX, cy, radius } = this.metrics;
      const dL = import_phaser.default.Math.Distance.Between(x, y, leftX, cy);
      const dR = import_phaser.default.Math.Distance.Between(x, y, rightX, cy);
      const inLeft = dL <= radius;
      const inRight = dR <= radius;
      if (inLeft && inRight) return "concurrent";
      if (inLeft) return "federal";
      if (inRight) return "state";
      return null;
    }
    getZoneCenter(zone) {
      const { leftX, rightX, cx, cy, offset } = this.metrics;
      if (zone === "federal") return { x: leftX - offset * 0.28, y: cy };
      if (zone === "state") return { x: rightX + offset * 0.28, y: cy };
      return { x: cx, y: cy };
    }
    setHoveredZone(zone) {
      if (this.hoveredZone === zone) return;
      this.hoveredZone = zone;
      this.drawZoneHighlight();
    }
    drawZoneHighlight() {
      this.highlightGfx.clear();
      if (!this.hoveredZone || !this.metrics) {
        this.targetCallout.setVisible(false);
        return;
      }
      const { leftX, rightX, cy, radius } = this.metrics;
      const isSup = Boolean(this.selectedItem?.card.isSupremacyConflict);
      if (this.hoveredZone === "federal") {
        this.highlightGfx.lineStyle(5, 9425151, 0.98);
        this.highlightGfx.strokeCircle(leftX, cy, radius + 3);
        this.targetCallout.setText(isSup ? "ENFORCE FEDERAL SUPREMACY" : "ROUTE TO FEDERAL ONLY").setPosition(leftX - this.metrics.offset * 0.25, cy - radius - 14).setVisible(true);
      } else if (this.hoveredZone === "state") {
        this.highlightGfx.lineStyle(5, 16748451, 0.98);
        this.highlightGfx.strokeCircle(rightX, cy, radius + 3);
        this.targetCallout.setText(isSup ? "\u26A0 ALLOW STATE CLAIM?" : "ROUTE TO STATE ONLY").setPosition(rightX + this.metrics.offset * 0.25, cy - radius - 14).setVisible(true);
      } else {
        this.drawIntersectionLens(this.highlightGfx, 16770180, 0.28, 16773810, 4);
        this.targetCallout.setText("ROUTE TO SHARED CONCURRENT").setPosition(this.metrics.cx, cy - radius * 0.85).setVisible(true);
      }
    }
    drawIntersectionLens(gfx, fillColor, fillAlpha, strokeColor, lineWidth) {
      const { leftX, rightX, cy, radius, offset } = this.metrics;
      const alpha = Math.acos(import_phaser.default.Math.Clamp(offset / radius, 0, 0.99));
      const pts = [];
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const a = -alpha + 2 * alpha * i / steps;
        pts.push(new import_phaser.default.Math.Vector2(leftX + Math.cos(a) * radius, cy + Math.sin(a) * radius));
      }
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI - alpha + 2 * alpha * i / steps;
        pts.push(new import_phaser.default.Math.Vector2(rightX + Math.cos(a) * radius, cy + Math.sin(a) * radius));
      }
      gfx.fillStyle(fillColor, fillAlpha);
      gfx.fillPoints(pts, true);
      gfx.lineStyle(lineWidth, strokeColor, 0.95);
      gfx.strokePoints(pts, true);
    }
    getSlotPosition(slotIndex) {
      const shift = SHIFTS[this.dayIndex];
      const count = shift.maxQueue;
      const { cardW, trayY } = this.metrics;
      const gap = Math.min(18, Math.max(8, (this.scale.width - count * cardW) / (count + 2)));
      const totalW = count * cardW + (count - 1) * gap;
      const startX = (this.scale.width - totalW) / 2 + cardW / 2;
      return {
        x: startX + slotIndex * (cardW + gap),
        y: trayY + 8
      };
    }
    layout(w, h) {
      const isCompact = w < 860 || h < 500;
      const hudH = isCompact ? 46 : 54;
      const trayH = Math.round(import_phaser.default.Math.Clamp(h * 0.27, isCompact ? 112 : 148, 186));
      const trayY = h - trayH / 2 - 8;
      const availH = h - hudH - trayH - 28;
      const availW = w - 36;
      const maxRByH = availH * 0.46;
      const maxRByW = availW / 3.45;
      const radius = Math.max(72, Math.min(maxRByH, maxRByW, 205));
      const offset = radius * (isCompact ? 0.68 : 0.62);
      const cx = w / 2;
      const cy = hudH + availH / 2 + 8;
      const cardW = Math.round(import_phaser.default.Math.Clamp((w - 56) / 4.25, 130, 212));
      const cardH = Math.round(Math.min(trayH - 28, cardW * 0.72));
      this.metrics = {
        cx,
        cy,
        radius,
        offset,
        leftX: cx - offset,
        rightX: cx + offset,
        trayY,
        trayH,
        cardW,
        cardH,
        hudH,
        isCompact
      };
      const bgScale = Math.max(w / 2048, h / 1024);
      this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);
      this.deskShade.setPosition(w / 2, h / 2).setSize(w, h);
      this.vennGfx.clear();
      this.vennGfx.lineStyle(1, 6071526, 0.25);
      this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius + 12);
      this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius + 12);
      this.vennGfx.fillStyle(COLOR_NAVY_FILL, 0.84);
      this.vennGfx.fillCircle(this.metrics.leftX, cy, radius);
      this.vennGfx.lineStyle(3, COLOR_NAVY_STROKE, 0.92);
      this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius);
      this.vennGfx.lineStyle(1.5, 14267482, 0.55);
      this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius - 7);
      this.vennGfx.fillStyle(COLOR_CRIMSON_FILL, 0.84);
      this.vennGfx.fillCircle(this.metrics.rightX, cy, radius);
      this.vennGfx.lineStyle(3, COLOR_CRIMSON_STROKE, 0.92);
      this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius);
      this.vennGfx.lineStyle(1.5, 14267482, 0.55);
      this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius - 7);
      this.drawIntersectionLens(this.vennGfx, COLOR_GOLD_FILL, 0.88, COLOR_GOLD_STROKE, 3);
      const fedCenterX = this.metrics.leftX - offset * (isCompact ? 0.54 : 0.42);
      const stateCenterX = this.metrics.rightX + offset * (isCompact ? 0.54 : 0.42);
      const sealSize = Math.min(radius * (isCompact ? 0.4 : 0.44), 78);
      this.sealFederal.setPosition(fedCenterX, cy - radius * 0.26).setDisplaySize(sealSize, sealSize);
      this.zoneTextFederal.setText(isCompact ? "FEDERAL" : "FEDERAL ONLY").setFontSize(isCompact ? "12px" : "20px").setPosition(fedCenterX, cy + radius * 0.22);
      this.zoneSubFederal.setText(isCompact ? "Enumerated\n[1] Supremacy" : "Enumerated \xB7 Art. I, Sec. 8\n[1] \xB7 Supremacy Authority").setFontSize(isCompact ? "8px" : "12px").setPosition(fedCenterX, cy + radius * 0.48);
      this.sealState.setPosition(stateCenterX, cy - radius * 0.26).setDisplaySize(sealSize, sealSize);
      this.zoneTextState.setText(isCompact ? "STATE" : "STATE ONLY").setFontSize(isCompact ? "12px" : "20px").setPosition(stateCenterX, cy + radius * 0.22);
      this.zoneSubState.setText(isCompact ? "10th Amend.\n[3] Reserved" : "Reserved \xB7 10th Amendment\n[3] \xB7 Local & State Powers").setFontSize(isCompact ? "8px" : "12px").setPosition(stateCenterX, cy + radius * 0.48);
      this.sealConcurrent.setPosition(cx, cy - radius * 0.26).setDisplaySize(sealSize * 0.88, sealSize * 0.88);
      this.zoneTextConcurrent.setText(isCompact ? "SHARED" : "CONCURRENT").setFontSize(isCompact ? "11px" : "17px").setPosition(cx, cy + radius * 0.2);
      this.zoneSubConcurrent.setText(isCompact ? "Concurrent\n[2]" : "Shared Powers\n[2] \xB7 Both").setFontSize(isCompact ? "8px" : "11px").setPosition(cx, cy + radius * 0.46);
      this.trayGfx.clear();
      const trayTop = h - trayH - 12;
      this.trayGfx.fillStyle(464169, 0.9);
      this.trayGfx.fillRoundedRect(14, trayTop, w - 28, trayH + 4, 12);
      this.trayGfx.lineStyle(1.8, 5674708, 0.72);
      this.trayGfx.strokeRoundedRect(14, trayTop, w - 28, trayH + 4, 12);
      this.trayLabel.setText(
        this.isCoarsePointer ? "INCOMING DISPATCH DOCKET \u2014 DRAG OR TAP ENVELOPE, THEN TAP ZONE" : "INCOMING DISPATCH DOCKET \u2014 DRAG TO VENN ZONE OR PRESS [1] FED \xB7 [2] CONCURRENT \xB7 [3] STATE"
      ).setFontSize(isCompact ? "10px" : "12px").setPosition(w / 2, trayTop + 13);
      this.hudBg.setSize(w, hudH);
      const rule = this.hudContainer.getByName("hudRule");
      if (rule) {
        rule.setPosition(0, hudH - 2).setSize(w, 2);
      }
      const leftSafe = w < 900 ? 54 : 18;
      const midY = hudH / 2;
      this.hudDayText.setFontSize(isCompact ? "13px" : "17px").setPosition(leftSafe, midY);
      this.hudQuotaText.setFontSize(isCompact ? "12px" : "14px").setPosition(w * 0.34, midY);
      this.hudScoreText.setFontSize(isCompact ? "12px" : "14px").setPosition(w * 0.48, midY);
      this.hudStreakText.setFontSize(isCompact ? "11px" : "13px").setPosition(w * 0.6, midY);
      this.hudLivesLabel.setFontSize(isCompact ? "10px" : "12px").setPosition(w * 0.735, midY);
      this.hudTimerText.setFontSize(isCompact ? "14px" : "17px").setPosition(w - 72, midY);
      this.muteBtnBg.setPosition(w - 34, midY);
      this.muteBtnText.setPosition(w - 34, midY);
      for (const item of this.queue) {
        const pos = this.getSlotPosition(item.slotIndex);
        item.homeX = pos.x;
        item.homeY = pos.y;
        if (!item.isDragging) {
          item.container.setPosition(pos.x, pos.y);
        }
      }
      this.updateHud();
      this.drawZoneHighlight();
      if (this.screen === "title") {
        this.rebuildTitleOverlayContent(w, h);
      } else if (this.screen === "summary" || this.screen === "gameover") {
        this.showSummaryOverlay(this.screen === "summary");
      }
      if (this.lockoutRemaining > 0) {
        this.lockoutContainer.setPosition(w / 2, h / 2);
        this.lockoutDim.setSize(w, h);
      }
    }
    updateHud() {
      const shift = SHIFTS[this.dayIndex];
      this.hudDayText.setText(this.metrics?.isCompact ? `DAY ${shift.day}` : shift.name.toUpperCase());
      this.hudQuotaText.setText(`QUOTA ${this.sortedCount}/${shift.quota}`);
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudStreakText.setText(`STREAK x${this.streak}`);
      const mins = Math.floor(this.timeRemaining / 60);
      const secs = Math.floor(this.timeRemaining % 60);
      const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.hudTimerText.setText(timeStr).setColor(this.timeRemaining <= 15 ? "#ff7a8a" : "#ffffff");
      this.hudLivesGfx.clear();
      const w = this.scale.width;
      const midY = this.metrics.hudH / 2;
      const startX = w * 0.755;
      const pipR = this.metrics.isCompact ? 5 : 6;
      const pipGap = pipR * 2.7;
      for (let i = 0; i < this.maxLives; i++) {
        const px = startX + i * pipGap;
        const alive = i < this.lives;
        this.hudLivesGfx.fillStyle(alive ? 15911260 : 3873574, 1);
        this.hudLivesGfx.fillCircle(px, midY, pipR);
        this.hudLivesGfx.lineStyle(1.5, alive ? 16773826 : 9386573, 0.9);
        this.hudLivesGfx.strokeCircle(px, midY, pipR);
      }
    }
    getSnapshot() {
      const shift = SHIFTS[this.dayIndex];
      const acc = this.totalAttempts > 0 ? Math.round(this.sortedCount / this.totalAttempts * 100) : 100;
      return {
        screen: this.screen,
        day: shift.day,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: this.maxLives,
        streak: this.streak,
        bestStreak: this.bestStreak,
        sortedCount: this.sortedCount,
        quota: shift.quota,
        totalAttempts: this.totalAttempts,
        accuracy: acc,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        lockedOut: this.lockoutRemaining > 0,
        lockoutRemaining: Math.round(this.lockoutRemaining * 10) / 10,
        queueCount: this.queue.length,
        selectedCardId: this.selectedItem?.card.id ?? null,
        player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) }
      };
    }
    registerWindowHandle() {
      const scene = this;
      window.game = {
        get state() {
          return scene.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            scene.stepSimulation(stepDt);
          }
        },
        pause() {
          scene.paused = true;
        },
        resume() {
          scene.paused = false;
        },
        startShift(day) {
          scene.startShift(day ?? 1);
        },
        sortSelectedOrFirst(zone) {
          if (scene.screen !== "playing" || scene.lockoutRemaining > 0) return false;
          const target = scene.selectedItem ?? scene.queue[0];
          if (!target) return false;
          const pt = scene.getZoneCenter(zone);
          scene.routeEnvelope(target, zone, pt.x, pt.y);
          return true;
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const container = document.getElementById("game-container");
    const width = container?.clientWidth || window.innerWidth || 1280;
    const height = container?.clientHeight || window.innerHeight || 720;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width,
      height,
      backgroundColor: "#0c1d36",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [DispatchScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhMU0lZVC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvRGlzcGF0Y2hTY2VuZS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL3BvbGljaWVzLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IERpc3BhdGNoU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9EaXNwYXRjaFNjZW5lJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJyk7XG4gIGNvbnN0IHdpZHRoID0gY29udGFpbmVyPy5jbGllbnRXaWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICBjb25zdCBoZWlnaHQgPSBjb250YWluZXI/LmNsaWVudEhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aCxcbiAgICBoZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBjMWQzNicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0Rpc3BhdGNoU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRGlzcGF0Y2hBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IFBPTElDWV9ERUNLLCBTSElGVFMgfSBmcm9tICcuLi9kYXRhL3BvbGljaWVzJztcbmltcG9ydCB7XG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBKdXJpc2RpY3Rpb24sXG4gIE1pc3NlZFJ1bGluZyxcbiAgUG9saWN5Q2FyZCxcbiAgU2hpZnRDb25maWcsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEVudmVsb3BlSXRlbSB7XG4gIGNhcmQ6IFBvbGljeUNhcmQ7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc2xvdEluZGV4OiBudW1iZXI7XG4gIGhvbWVYOiBudW1iZXI7XG4gIGhvbWVZOiBudW1iZXI7XG4gIGlzRHJhZ2dpbmc6IGJvb2xlYW47XG4gIGRyYWdTdGFydFg6IG51bWJlcjtcbiAgZHJhZ1N0YXJ0WTogbnVtYmVyO1xuICBzZWxlY3RGcmFtZTogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwdWxzZVR3ZWVuPzogUGhhc2VyLlR3ZWVucy5Ud2Vlbjtcbn1cblxuaW50ZXJmYWNlIFZlbm5NZXRyaWNzIHtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG9mZnNldDogbnVtYmVyO1xuICBsZWZ0WDogbnVtYmVyO1xuICByaWdodFg6IG51bWJlcjtcbiAgdHJheVk6IG51bWJlcjtcbiAgdHJheUg6IG51bWJlcjtcbiAgY2FyZFc6IG51bWJlcjtcbiAgY2FyZEg6IG51bWJlcjtcbiAgaHVkSDogbnVtYmVyO1xuICBpc0NvbXBhY3Q6IGJvb2xlYW47XG59XG5cbmNvbnN0IENPTE9SX05BVllfRklMTCA9IDB4MTEyYjUyO1xuY29uc3QgQ09MT1JfTkFWWV9TVFJPS0UgPSAweDYyYjBmMDtcbmNvbnN0IENPTE9SX0NSSU1TT05fRklMTCA9IDB4NWMxNzI1O1xuY29uc3QgQ09MT1JfQ1JJTVNPTl9TVFJPS0UgPSAweGU4NmM4MjtcbmNvbnN0IENPTE9SX0dPTERfRklMTCA9IDB4OTk3MDFjO1xuY29uc3QgQ09MT1JfR09MRF9TVFJPS0UgPSAweGY1ZDI3MztcbmNvbnN0IENPTE9SX0lOSyA9ICcjMTAyMDNhJztcblxuY29uc3QgWk9ORV9MQUJFTFM6IFJlY29yZDxKdXJpc2RpY3Rpb24sIHN0cmluZz4gPSB7XG4gIGZlZGVyYWw6ICdGRURFUkFMIE9OTFknLFxuICBjb25jdXJyZW50OiAnQ09OQ1VSUkVOVCcsXG4gIHN0YXRlOiAnU1RBVEUgT05MWScsXG59O1xuXG5leHBvcnQgY2xhc3MgRGlzcGF0Y2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBEaXNwYXRjaEF1ZGlvO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnc3VtbWFyeScgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBkYXlJbmRleCA9IDA7IC8vIDAtYmFzZWQgaW50byBTSElGVFNcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDU7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4TGl2ZXMgPSA1O1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgc29ydGVkQ291bnQgPSAwO1xuICBwcml2YXRlIHRvdGFsQXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIGluanVuY3Rpb25Db3VudCA9IDA7XG4gIHByaXZhdGUgdGltZVJlbWFpbmluZyA9IDk1O1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIGxvY2tvdXRSZW1haW5pbmcgPSAwO1xuICBwcml2YXRlIGxvY2tvdXREdXJhdGlvbiA9IDIuNjtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIGRlY2tQb29sOiBQb2xpY3lDYXJkW10gPSBbXTtcbiAgcHJpdmF0ZSBxdWV1ZTogRW52ZWxvcGVJdGVtW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZEl0ZW06IEVudmVsb3BlSXRlbSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvdmVyZWRab25lOiBKdXJpc2RpY3Rpb24gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtaXNzZWRSdWxpbmdzOiBNaXNzZWRSdWxpbmdbXSA9IFtdO1xuXG4gIC8vIFZpc3VhbHNcbiAgcHJpdmF0ZSBtZXRyaWNzITogVmVubk1ldHJpY3M7XG4gIHByaXZhdGUgZGVza0JnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRlc2tTaGFkZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgdmVubkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBoaWdobGlnaHRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHNlYWxGZWRlcmFsITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNlYWxTdGF0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzZWFsQ29uY3VycmVudCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIHpvbmVUZXh0RmVkZXJhbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHpvbmVTdWJGZWRlcmFsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgem9uZVRleHRTdGF0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHpvbmVTdWJTdGF0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHpvbmVUZXh0Q29uY3VycmVudCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHpvbmVTdWJDb25jdXJyZW50ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGFyZ2V0Q2FsbG91dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRyYXlMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIEhVRFxuICBwcml2YXRlIGh1ZENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgaHVkQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGh1ZERheVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRRdW90YVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTY29yZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTdHJlYWtUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkVGltZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkTGl2ZXNMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZExpdmVzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG11dGVCdG5CZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgbXV0ZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBGZWVkYmFjayBiYW5uZXJcbiAgcHJpdmF0ZSBmZWVkYmFja0NvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZmVlZGJhY2tCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmZWVkYmFja0ljb24hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZmVlZGJhY2tUaXRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZlZWRiYWNrQm9keSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZlZWRiYWNrVGltZXIgPSAwO1xuXG4gIC8vIExvY2tvdXQgb3ZlcmxheVxuICBwcml2YXRlIGxvY2tvdXRDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGxvY2tvdXREaW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGxvY2tvdXRDYXJkITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxvY2tvdXRHYXZlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsb2Nrb3V0VGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsb2Nrb3V0UmVhc29uITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbG9ja291dEJhckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsb2Nrb3V0Q291bnRkb3duVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIFRpdGxlICYgU3VtbWFyeSBvdmVybGF5c1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuXG4gIC8vIFBhcnRpY2xlIHRleHR1cmUga2V5XG4gIHByaXZhdGUgcmVhZG9ubHkgc3BhcmtLZXkgPSAnZ29sZF9zcGFya190ZXgnO1xuICBwcml2YXRlIHBvaW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMzYwO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdEaXNwYXRjaFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZGlzcGF0Y2hfZGVzay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Vudl9zdGFuZGFyZCcsICdhc3NldHMvc3ByaXRlcy9lbnZlbG9wZV9zdGFuZGFyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Vudl9zdXByZW1hY3knLCAnYXNzZXRzL3Nwcml0ZXMvZW52ZWxvcGVfc3VwcmVtYWN5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2VhbF9mZWRlcmFsJywgJ2Fzc2V0cy9zcHJpdGVzL3NlYWxfZmVkZXJhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NlYWxfc3RhdGUnLCAnYXNzZXRzL3Nwcml0ZXMvc2VhbF9zdGF0ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NlYWxfY29uY3VycmVudCcsICdhc3NldHMvc3ByaXRlcy9zZWFsX2NvbmN1cnJlbnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFtcF9nb2xkJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX2dvbGQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYXZlbCcsICdhc3NldHMvc3ByaXRlcy9nYXZlbF9pbmp1bmN0aW9uLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0UnVuRmxhZ3MoKTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgQm9vbGVhbih3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpO1xuXG4gICAgdGhpcy5hdWRpbyA9IG5ldyBEaXNwYXRjaEF1ZGlvKCk7XG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5lbnN1cmVTcGFya1RleHR1cmUoKTtcblxuICAgIC8vIEJhY2tncm91bmQgZGVza1xuICAgIHRoaXMuZGVza0JnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Rlc2tfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmRlc2tTaGFkZSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwMCwgMTAwLCAweDA4MTYyYSwgMC4yNClcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gVmVubiAmIHRyYXkgZ3JhcGhpY3MgbGF5ZXJzXG4gICAgdGhpcy52ZW5uR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmhpZ2hsaWdodEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy50cmF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIC8vIEp1cmlzZGljdGlvbiBzZWFsc1xuICAgIHRoaXMuc2VhbEZlZGVyYWwgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2VhbF9mZWRlcmFsJykuc2V0RGVwdGgoOCkuc2V0QWxwaGEoMC45NSk7XG4gICAgdGhpcy5zZWFsU3RhdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2VhbF9zdGF0ZScpLnNldERlcHRoKDgpLnNldEFscGhhKDAuOTUpO1xuICAgIHRoaXMuc2VhbENvbmN1cnJlbnQgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2VhbF9jb25jdXJyZW50Jykuc2V0RGVwdGgoOSkuc2V0QWxwaGEoMC45Nik7XG5cbiAgICAvLyBab25lIHRleHQgbGFiZWxzXG4gICAgdGhpcy56b25lVGV4dEZlZGVyYWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0ZFREVSQUwgT05MWScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlOGYzZmYnLFxuICAgICAgICBzdHJva2U6ICcjMDkxODJlJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgIHRoaXMuem9uZVN1YkZlZGVyYWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0VudW1lcmF0ZWQgXHUwMEI3IEFydC4gSSwgU2VjLiA4XFxuWzFdIFx1MDBCNyBTdXByZW1hY3kgQXV0aG9yaXR5Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNiN2Q4ZjcnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy56b25lVGV4dFN0YXRlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTVEFURSBPTkxZJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZWVmMScsXG4gICAgICAgIHN0cm9rZTogJyMyZTA4MTAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy56b25lU3ViU3RhdGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1Jlc2VydmVkIFx1MDBCNyAxMHRoIEFtZW5kbWVudFxcblszXSBcdTAwQjcgTG9jYWwgJiBTdGF0ZSBQb3dlcnMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y1YzJjYicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLnpvbmVUZXh0Q29uY3VycmVudCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ09OQ1VSUkVOVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmY2ZGEnLFxuICAgICAgICBzdHJva2U6ICcjMzYyMzA0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMuem9uZVN1YkNvbmN1cnJlbnQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NoYXJlZCBQb3dlcnNcXG5bMl0gXHUwMEI3IEJvdGgnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y3ZTFhMCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMSk7XG5cbiAgICB0aGlzLnRhcmdldENhbGxvdXQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjNjNCcsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwYTFjMzYnLFxuICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDEwLCByaWdodDogMTAsIHRvcDogNCwgYm90dG9tOiA0IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLnRyYXlMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOWVjNWViJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLmJ1aWxkSHVkKCk7XG4gICAgdGhpcy5idWlsZEZlZWRiYWNrQmFubmVyKCk7XG4gICAgdGhpcy5idWlsZExvY2tvdXRPdmVybGF5KCk7XG4gICAgdGhpcy5idWlsZFRpdGxlT3ZlcmxheSgpO1xuICAgIHRoaXMuYnVpbGRTdW1tYXJ5T3ZlcmxheSgpO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG5cbiAgICAvLyBMYXlvdXQgb25jZSBub3cgYW5kIG9uIHJlc2l6ZVxuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJRdWV1ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFJ1bkZsYWdzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmRheUluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gdGhpcy5tYXhMaXZlcztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLnNvcnRlZENvdW50ID0gMDtcbiAgICB0aGlzLnRvdGFsQXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuaW5qdW5jdGlvbkNvdW50ID0gMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBTSElGVFNbMF0udGltZUxpbWl0U2VjO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy5sb2Nrb3V0UmVtYWluaW5nID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRJdGVtID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyZWRab25lID0gbnVsbDtcbiAgICB0aGlzLm1pc3NlZFJ1bGluZ3MgPSBbXTtcbiAgICB0aGlzLnF1ZXVlID0gW107XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHNhdmVkSGlnaCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdoaWdoX3Njb3JlJywgMCk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZEhpZ2gpICYmIHNhdmVkSGlnaCA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHNhdmVkSGlnaDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZVNwYXJrVGV4dHVyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHModGhpcy5zcGFya0tleSkpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBnLmZpbGxTdHlsZSgweGZmZGY3YSwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKDgsIDgsIDcpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkpO1xuICAgIGcuZmlsbENpcmNsZSg4LCA4LCAzKTtcbiAgICBnLmdlbmVyYXRlVGV4dHVyZSh0aGlzLnNwYXJrS2V5LCAxNiwgMTYpO1xuICAgIGcuZGVzdHJveSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg0MCk7XG4gICAgdGhpcy5odWRCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA1NCwgMHgwOTE3MmMsIDAuOTQpLnNldE9yaWdpbigwLCAwKTtcbiAgICBjb25zdCBib3R0b21SdWxlID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDUzLCAxMjgwLCAyLCAweGQ0YWQ1MiwgMC43KS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgYm90dG9tUnVsZS5zZXROYW1lKCdodWRSdWxlJyk7XG5cbiAgICB0aGlzLmh1ZERheVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0RBWSAxIFx1MDBCNyBNT1JOSU5HIERPQ0tFVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmN2U0YjQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuaHVkUXVvdGFUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdRVU9UQSAwLzgnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM5ZmQyZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuaHVkU2NvcmVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTQ09SRSAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZlMjhhJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmh1ZFN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NUUkVBSyB4MCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzdlZjBiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5odWRMaXZlc0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdBVURJVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2M3ZGRmNScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5odWRMaXZlc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLmh1ZFRpbWVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMDE6MzUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KTtcblxuICAgIHRoaXMubXV0ZUJ0bkJnID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgNDQsIDM2LCAweDE2MzE1OSwgMSlcbiAgICAgIC5zZXRTdHJva2VTdHlsZSgxLjUsIDB4ZDRhZDUyLCAwLjg1KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm11dGVCdG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTRlgnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmN2U0YjQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMubXV0ZUJ0bkJnLm9uKCdwb2ludGVyZG93bicsIChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgcC5ldmVudC5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRUZXh0KG11dGVkID8gJ09GRicgOiAnU0ZYJyk7XG4gICAgICB0aGlzLm11dGVCdG5CZy5zZXRGaWxsU3R5bGUobXV0ZWQgPyAweDNiMTgyNCA6IDB4MTYzMTU5LCAxKTtcbiAgICAgIGlmICghbXV0ZWQpIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLmh1ZEJnLFxuICAgICAgYm90dG9tUnVsZSxcbiAgICAgIHRoaXMuaHVkRGF5VGV4dCxcbiAgICAgIHRoaXMuaHVkUXVvdGFUZXh0LFxuICAgICAgdGhpcy5odWRTY29yZVRleHQsXG4gICAgICB0aGlzLmh1ZFN0cmVha1RleHQsXG4gICAgICB0aGlzLmh1ZExpdmVzTGFiZWwsXG4gICAgICB0aGlzLmh1ZExpdmVzR2Z4LFxuICAgICAgdGhpcy5odWRUaW1lclRleHQsXG4gICAgICB0aGlzLm11dGVCdG5CZyxcbiAgICAgIHRoaXMubXV0ZUJ0blRleHQsXG4gICAgXSk7XG4gICAgdGhpcy5odWRDb250YWluZXIuc2V0U2Nyb2xsRmFjdG9yKDAsIDAsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEZlZWRiYWNrQmFubmVyKCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNTUpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZmVlZGJhY2tCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5mZWVkYmFja0ljb24gPSB0aGlzLmFkZC5pbWFnZSgtMjUwLCAwLCAnZ2F2ZWwnKS5zZXREaXNwbGF5U2l6ZSg0NCwgNDQpO1xuICAgIHRoaXMuZmVlZGJhY2tUaXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtMjE1LCAtMTQsICdDT1VSVCBJTkpVTkNUSU9OJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDFkOScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMuZmVlZGJhY2tCb2R5ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KC0yMTUsIDksICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiA0NzAgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLmZlZWRiYWNrQmcsXG4gICAgICB0aGlzLmZlZWRiYWNrSWNvbixcbiAgICAgIHRoaXMuZmVlZGJhY2tUaXRsZSxcbiAgICAgIHRoaXMuZmVlZGJhY2tCb2R5LFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZExvY2tvdXRPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMubG9ja291dENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg3NSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5sb2Nrb3V0RGltID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTI4MCwgNzIwLCAweDJiMDcxMCwgMC42OClcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldEludGVyYWN0aXZlKCk7IC8vIEJsb2NrcyBjbGlja3MgZHVyaW5nIGxvY2tvdXRcbiAgICB0aGlzLmxvY2tvdXRDYXJkID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmxvY2tvdXRHYXZlbCA9IHRoaXMuYWRkLmltYWdlKDAsIC02OCwgJ2dhdmVsJykuc2V0RGlzcGxheVNpemUoNzYsIDc2KTtcbiAgICB0aGlzLmxvY2tvdXRUaXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTAsICdJTkpVTkNUSU9OIEFVRElUIFx1MjAxNCBERVNLIExPQ0tFRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmQ5ZGYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmxvY2tvdXRSZWFzb24gPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMzAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjJmNCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDQ2MCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmxvY2tvdXRCYXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubG9ja291dENvdW50ZG93blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgOTUsICdSZXN1bWluZyBpbiAyLjZzLi4uJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZjZjcwJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmxvY2tvdXRDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMubG9ja291dERpbSxcbiAgICAgIHRoaXMubG9ja291dENhcmQsXG4gICAgICB0aGlzLmxvY2tvdXRHYXZlbCxcbiAgICAgIHRoaXMubG9ja291dFRpdGxlLFxuICAgICAgdGhpcy5sb2Nrb3V0UmVhc29uLFxuICAgICAgdGhpcy5sb2Nrb3V0QmFyR2Z4LFxuICAgICAgdGhpcy5sb2Nrb3V0Q291bnRkb3duVGV4dCxcbiAgICBdKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUaXRsZU92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOTApO1xuICAgIHRoaXMucmVidWlsZFRpdGxlT3ZlcmxheUNvbnRlbnQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkVGl0bGVPdmVybGF5Q29udGVudCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnJlbW92ZUFsbCh0cnVlKTtcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDc2MCB8fCBoIDwgNTAwO1xuICAgIGNvbnN0IHBhbmVsVyA9IE1hdGgubWluKHcgLSAzMiwgY29tcGFjdCA/IDUyMCA6IDY2MCk7XG4gICAgY29uc3QgcGFuZWxIID0gTWF0aC5taW4oaCAtIDMyLCBjb21wYWN0ID8gMzMwIDogNDEwKTtcblxuICAgIGNvbnN0IGRpbSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKHcgLyAyLCBoIC8gMiwgdywgaCwgMHgwNjEzMjYsIDAuNzIpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoKTtcblxuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHgwID0gdyAvIDIgLSBwYW5lbFcgLyAyO1xuICAgIGNvbnN0IHkwID0gaCAvIDIgLSBwYW5lbEggLyAyO1xuICAgIGNhcmQuZmlsbFN0eWxlKDB4MGMxZjNkLCAwLjk2KTtcbiAgICBjYXJkLmZpbGxSb3VuZGVkUmVjdCh4MCwgeTAsIHBhbmVsVywgcGFuZWxILCAxNCk7XG4gICAgY2FyZC5saW5lU3R5bGUoMi41LCAweGRjYjY1YywgMC45NSk7XG4gICAgY2FyZC5zdHJva2VSb3VuZGVkUmVjdCh4MCwgeTAsIHBhbmVsVywgcGFuZWxILCAxNCk7XG4gICAgY2FyZC5saW5lU3R5bGUoMSwgMHg1Y2E0ZTYsIDAuNDUpO1xuICAgIGNhcmQuc3Ryb2tlUm91bmRlZFJlY3QoeDAgKyA4LCB5MCArIDgsIHBhbmVsVyAtIDE2LCBwYW5lbEggLSAxNiwgMTApO1xuXG4gICAgLy8gVGhyZWUgc2VhbHMgY3Jlc3Qgcm93XG4gICAgY29uc3Qgc2VhbFNpemUgPSBjb21wYWN0ID8gNDYgOiA2MjtcbiAgICBjb25zdCBzZWFsWSA9IHkwICsgKGNvbXBhY3QgPyA0MiA6IDU2KTtcbiAgICBjb25zdCBzRmVkID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIgLSBzZWFsU2l6ZSAqIDEuMTUsIHNlYWxZLCAnc2VhbF9mZWRlcmFsJykuc2V0RGlzcGxheVNpemUoc2VhbFNpemUsIHNlYWxTaXplKTtcbiAgICBjb25zdCBzQ29uID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIsIHNlYWxZIC0gNCwgJ3NlYWxfY29uY3VycmVudCcpLnNldERpc3BsYXlTaXplKHNlYWxTaXplICogMS4wOCwgc2VhbFNpemUgKiAxLjA4KTtcbiAgICBjb25zdCBzU3RhID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIgKyBzZWFsU2l6ZSAqIDEuMTUsIHNlYWxZLCAnc2VhbF9zdGF0ZScpLnNldERpc3BsYXlTaXplKHNlYWxTaXplLCBzZWFsU2l6ZSk7XG5cbiAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh3IC8gMiwgc2VhbFkgKyAoY29tcGFjdCA/IDQ2IDogNjIpLCAnRkVERVJBTElTTSBESVNQQVRDSCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzI4cHgnIDogJzM4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjllN2JjJyxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MTIyNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBzdWIgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIHcgLyAyLFxuICAgICAgICB0aXRsZS55ICsgKGNvbXBhY3QgPyAzMiA6IDQwKSxcbiAgICAgICAgJ1NvcnQgY29uc3RpdHV0aW9uYWwgcnVsaW5ncyBpbnRvIEZlZGVyYWwsIFN0YXRlLCBvciBDb25jdXJyZW50IGp1cmlzZGljdGlvbi5cXG5FbmZvcmNlIHRoZSBTdXByZW1hY3kgQ2xhdXNlIHdoZW4gc3RhdGVzIG92ZXJzdGVwIGZlZGVyYWwgYXV0aG9yaXR5LicsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzEycHgnIDogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2NmZTNmYScsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBwYW5lbFcgLSA0OCB9LFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gMy16b25lIGxlZ2VuZCBjaGlwc1xuICAgIGNvbnN0IGNoaXBZID0gc3ViLnkgKyAoY29tcGFjdCA/IDQ0IDogNTgpO1xuICAgIGNvbnN0IGNoaXBXID0gTWF0aC5taW4oMTc2LCAocGFuZWxXIC0gNjQpIC8gMyk7XG4gICAgY29uc3QgY2hpcEggPSBjb21wYWN0ID8gNDIgOiA0ODtcbiAgICBjb25zdCBjaGlwczogQXJyYXk8eyBkeDogbnVtYmVyOyBmaWxsOiBudW1iZXI7IHN0cm9rZTogbnVtYmVyOyBsYWJlbDogc3RyaW5nOyBzdWI6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsgZHg6IC0oY2hpcFcgKyAxMCksIGZpbGw6IENPTE9SX05BVllfRklMTCwgc3Ryb2tlOiBDT0xPUl9OQVZZX1NUUk9LRSwgbGFiZWw6ICdGRURFUkFMJywgc3ViOiAnQXJ0LiBJIEVudW1lcmF0ZWQnIH0sXG4gICAgICB7IGR4OiAwLCBmaWxsOiBDT0xPUl9HT0xEX0ZJTEwsIHN0cm9rZTogQ09MT1JfR09MRF9TVFJPS0UsIGxhYmVsOiAnQ09OQ1VSUkVOVCcsIHN1YjogJ1NoYXJlZCBQb3dlcnMnIH0sXG4gICAgICB7IGR4OiBjaGlwVyArIDEwLCBmaWxsOiBDT0xPUl9DUklNU09OX0ZJTEwsIHN0cm9rZTogQ09MT1JfQ1JJTVNPTl9TVFJPS0UsIGxhYmVsOiAnU1RBVEUnLCBzdWI6ICcxMHRoIEFtZW5kLicgfSxcbiAgICBdO1xuICAgIGNvbnN0IGNoaXBPYmplY3RzOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdID0gW107XG4gICAgZm9yIChjb25zdCBjIG9mIGNoaXBzKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGcuZmlsbFN0eWxlKGMuZmlsbCwgMC45Mik7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdCh3IC8gMiArIGMuZHggLSBjaGlwVyAvIDIsIGNoaXBZIC0gY2hpcEggLyAyLCBjaGlwVywgY2hpcEgsIDgpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCBjLnN0cm9rZSwgMC45KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodyAvIDIgKyBjLmR4IC0gY2hpcFcgLyAyLCBjaGlwWSAtIGNoaXBIIC8gMiwgY2hpcFcsIGNoaXBILCA4KTtcbiAgICAgIGNvbnN0IHQxID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQodyAvIDIgKyBjLmR4LCBjaGlwWSAtIDgsIGMubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcxM3B4JyA6ICcxNXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgICBjb25zdCB0MiA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHcgLyAyICsgYy5keCwgY2hpcFkgKyAxMCwgYy5zdWIsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6ICcjZTVlZWY5JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY2hpcE9iamVjdHMucHVzaChnLCB0MSwgdDIpO1xuICAgIH1cblxuICAgIC8vIFN0YXJ0IENUQSBidXR0b25cbiAgICBjb25zdCBidG5ZID0geTAgKyBwYW5lbEggLSAoY29tcGFjdCA/IDQ0IDogNTgpO1xuICAgIGNvbnN0IGJ0blcgPSBjb21wYWN0ID8gMjIwIDogMjUwO1xuICAgIGNvbnN0IGJ0bkggPSA1MDtcbiAgICBjb25zdCBidG5CZyA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKHcgLyAyLCBidG5ZLCBidG5XLCBidG5ILCAweGQ0YTQzOCwgMSlcbiAgICAgIC5zZXRTdHJva2VTdHlsZSgyLjUsIDB4ZmZmMGJlLCAxKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBjb25zdCBidG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHcgLyAyLCBidG5ZLCAnU1RBUlQgU0hJRlQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIxcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMTExYzMwJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBzdGFydEhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KDEpO1xuICAgIH07XG4gICAgYnRuQmcub24oJ3BvaW50ZXJkb3duJywgc3RhcnRIYW5kbGVyKTtcbiAgICBidG5CZy5vbigncG9pbnRlcm92ZXInLCAoKSA9PiBidG5CZy5zZXRGaWxsU3R5bGUoMHhlOGJjNTIsIDEpKTtcbiAgICBidG5CZy5vbigncG9pbnRlcm91dCcsICgpID0+IGJ0bkJnLnNldEZpbGxTdHlsZSgweGQ0YTQzOCwgMSkpO1xuXG4gICAgY29uc3QgaGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIHcgLyAyLFxuICAgICAgICBidG5ZICsgMzQsXG4gICAgICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgICAgPyAnRHJhZyBlbnZlbG9wZXMgb3IgdGFwIHRvIHNlbGVjdCAmIHJvdXRlJ1xuICAgICAgICAgIDogJ0RyYWcgZW52ZWxvcGVzLCBjbGljayB0byByb3V0ZSwgb3IgcHJlc3MgWzFdIFsyXSBbM10nLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzllYzVlYicsXG4gICAgICAgIH0sXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGQoW1xuICAgICAgZGltLFxuICAgICAgY2FyZCxcbiAgICAgIHNGZWQsXG4gICAgICBzQ29uLFxuICAgICAgc1N0YSxcbiAgICAgIHRpdGxlLFxuICAgICAgc3ViLFxuICAgICAgLi4uY2hpcE9iamVjdHMsXG4gICAgICBidG5CZyxcbiAgICAgIGJ0blRleHQsXG4gICAgICBoaW50VGV4dCxcbiAgICBdKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5zZXRWaXNpYmxlKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdW1tYXJ5T3ZlcmxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5ID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDkyKS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1bW1hcnlPdmVybGF5KHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5LnJlbW92ZUFsbCh0cnVlKTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY29tcGFjdCA9IHcgPCA3NjAgfHwgaCA8IDUwMDtcbiAgICBjb25zdCBzaGlmdCA9IFNISUZUU1t0aGlzLmRheUluZGV4XTtcbiAgICBjb25zdCBoYXNOZXh0RGF5ID0gdmljdG9yeSAmJiB0aGlzLmRheUluZGV4IDwgU0hJRlRTLmxlbmd0aCAtIDE7XG5cbiAgICBjb25zdCBwYW5lbFcgPSBNYXRoLm1pbih3IC0gMzIsIGNvbXBhY3QgPyA1MjAgOiA2MjApO1xuICAgIGNvbnN0IGhhc01pc3NlcyA9IHRoaXMubWlzc2VkUnVsaW5ncy5sZW5ndGggPiAwO1xuICAgIGNvbnN0IHBhbmVsSCA9IE1hdGgubWluKGggLSAyOCwgY29tcGFjdCA/IChoYXNNaXNzZXMgPyAzNDUgOiAyOTApIDogaGFzTWlzc2VzID8gNDQwIDogMzUwKTtcbiAgICBjb25zdCB4MCA9IHcgLyAyIC0gcGFuZWxXIC8gMjtcbiAgICBjb25zdCB5MCA9IGggLyAyIC0gcGFuZWxIIC8gMjtcblxuICAgIGNvbnN0IGRpbSA9IHRoaXMuYWRkLnJlY3RhbmdsZSh3IC8gMiwgaCAvIDIsIHcsIGgsIDB4MDYxMjI0LCAwLjc4KS5zZXRJbnRlcmFjdGl2ZSgpO1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNhcmQuZmlsbFN0eWxlKDB4MGMxZjNkLCAwLjk3KTtcbiAgICBjYXJkLmZpbGxSb3VuZGVkUmVjdCh4MCwgeTAsIHBhbmVsVywgcGFuZWxILCAxNCk7XG4gICAgY2FyZC5saW5lU3R5bGUoMi41LCB2aWN0b3J5ID8gMHhlNWJmNWUgOiAweGUwNWQ3MiwgMC45Nik7XG4gICAgY2FyZC5zdHJva2VSb3VuZGVkUmVjdCh4MCwgeTAsIHBhbmVsVywgcGFuZWxILCAxNCk7XG5cbiAgICBjb25zdCBpY29uID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh3IC8gMiwgeTAgKyAzOCwgdmljdG9yeSA/ICdzdGFtcF9nb2xkJyA6ICdnYXZlbCcpXG4gICAgICAuc2V0RGlzcGxheVNpemUoY29tcGFjdCA/IDQ4IDogNjAsIGNvbXBhY3QgPyA0OCA6IDYwKTtcblxuICAgIGNvbnN0IGhlYWRlciA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgdyAvIDIsXG4gICAgICAgIHkwICsgKGNvbXBhY3QgPyA3NCA6IDg0KSxcbiAgICAgICAgdmljdG9yeSA/IGAke3NoaWZ0Lm5hbWUudG9VcHBlckNhc2UoKX0gXHUyMDE0IENPTVBMRVRFYCA6ICdESVNQQVRDSCBBVURJVCBTVVNQRU5TSU9OJyxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzIwcHgnIDogJzI1cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiB2aWN0b3J5ID8gJyNmYWU0YTcnIDogJyNmZmM5ZDInLFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgYWNjID0gdGhpcy50b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuc29ydGVkQ291bnQgLyB0aGlzLnRvdGFsQXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcbiAgICBjb25zdCBzdGF0c1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIHcgLyAyLFxuICAgICAgICBoZWFkZXIueSArIChjb21wYWN0ID8gMzYgOiA0NCksXG4gICAgICAgIGBTQ09SRTogJHt0aGlzLnNjb3JlfSAgIFx1MDBCNyAgIEFDQ1VSQUNZOiAke2FjY30lICAgXHUwMEI3ICAgQkVTVCBTVFJFQUs6IHgke3RoaXMuYmVzdFN0cmVha31cXG5TT1JURUQ6ICR7dGhpcy5zb3J0ZWRDb3VudH0vJHtzaGlmdC5xdW90YX0gICBcdTAwQjcgICBISUdIIFNDT1JFOiAke3RoaXMuaGlnaFNjb3JlfWAsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2RjZWVmZicsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIGxpbmVTcGFjaW5nOiA2LFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgZXh0cmFzOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdID0gW107XG4gICAgaWYgKGhhc01pc3Nlcykge1xuICAgICAgY29uc3QgcmV2aWV3WSA9IHN0YXRzVGV4dC55ICsgKGNvbXBhY3QgPyAzOCA6IDQ4KTtcbiAgICAgIGNvbnN0IHJldkhlYWQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCh4MCArIDI0LCByZXZpZXdZLCAnSU5KVU5DVElPTiBSRVZJRVc6Jywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZjllYWQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgICBleHRyYXMucHVzaChyZXZIZWFkKTtcblxuICAgICAgY29uc3Qgc2hvd24gPSB0aGlzLm1pc3NlZFJ1bGluZ3Muc2xpY2UoMCwgY29tcGFjdCA/IDEgOiAyKTtcbiAgICAgIHNob3duLmZvckVhY2goKG0sIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBsaW5lID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChcbiAgICAgICAgICAgIHgwICsgMjQsXG4gICAgICAgICAgICByZXZpZXdZICsgMjAgKyBpZHggKiA0NCxcbiAgICAgICAgICAgIGBcdTIwMjIgJHttLmNhcmQudGl0bGV9IFx1MjE5MiAke1pPTkVfTEFCRUxTW20uY2FyZC5jb3JyZWN0Wm9uZV19ICgke20uY2FyZC5jb25zdGl0dXRpb25hbEJhc2lzfSlgLFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcxMXB4JyA6ICcxMnB4JyxcbiAgICAgICAgICAgICAgY29sb3I6ICcjZjNmN2ZjJyxcbiAgICAgICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IHBhbmVsVyAtIDQ4IH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIClcbiAgICAgICAgICAuc2V0T3JpZ2luKDAsIDApO1xuICAgICAgICBleHRyYXMucHVzaChsaW5lKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IGJ0blkgPSB5MCArIHBhbmVsSCAtIDQyO1xuICAgIGNvbnN0IHByaW1hcnlMYWJlbCA9IGhhc05leHREYXlcbiAgICAgID8gYE5FWFQ6IERBWSAke3RoaXMuZGF5SW5kZXggKyAyfWBcbiAgICAgIDogdmljdG9yeVxuICAgICAgPyAnUExBWSBBR0FJTidcbiAgICAgIDogJ1JFVFJZIFNISUZUJztcblxuICAgIGNvbnN0IGJ0bkJnID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUodyAvIDIsIGJ0blksIDI0MCwgNDgsIHZpY3RvcnkgPyAweGQ0YTQzOCA6IDB4YzczYzU0LCAxKVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIDB4ZmZmMmNjLCAwLjk1KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBjb25zdCBidG5UeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQodyAvIDIsIGJ0blksIHByaW1hcnlMYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiB2aWN0b3J5ID8gJyMxMTFjMzAnIDogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGJ0bkJnLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICBpZiAoaGFzTmV4dERheSkge1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5kYXlJbmRleCArIDIpO1xuICAgICAgfSBlbHNlIGlmICh2aWN0b3J5KSB7XG4gICAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5kYXlJbmRleCArIDEpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5hZGQoW2RpbSwgY2FyZCwgaWNvbiwgaGVhZGVyLCBzdGF0c1RleHQsIC4uLmV4dHJhcywgYnRuQmcsIGJ0blR4dF0pO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0cygpOiB2b2lkIHtcbiAgICAvLyBQb2ludGVyIG1vdmUgLyBjbGljayBvbiBWZW5uIHpvbmVzIGZvciB0YXAtdG8tc2VsZWN0ICsgdGFwLXpvbmUgYWNjZXNzaWJpbGl0eVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMubG9ja291dFJlbWFpbmluZyA8PSAwICYmIHRoaXMuc2VsZWN0ZWRJdGVtICYmICF0aGlzLnNlbGVjdGVkSXRlbS5pc0RyYWdnaW5nKSB7XG4gICAgICAgIHRoaXMuc2V0SG92ZXJlZFpvbmUodGhpcy5nZXRab25lQXQocC54LCBwLnkpKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBjdXJyZW50bHlPdmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubG9ja291dFJlbWFpbmluZyA+IDApIHJldHVybjtcbiAgICAgIC8vIElnbm9yZSBpZiBjbGlja2luZyBhbiBlbnZlbG9wZSBvciBIVUQgYnV0dG9uXG4gICAgICBpZiAoY3VycmVudGx5T3Zlci5sZW5ndGggPiAwKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHpvbmUgPSB0aGlzLmdldFpvbmVBdChwLngsIHAueSk7XG4gICAgICBpZiAoem9uZSAmJiB0aGlzLnNlbGVjdGVkSXRlbSkge1xuICAgICAgICB0aGlzLnJvdXRlRW52ZWxvcGUodGhpcy5zZWxlY3RlZEl0ZW0sIHpvbmUsIHAueCwgcC55KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0czogMSA9IEZlZGVyYWwsIDIgPSBDb25jdXJyZW50LCAzID0gU3RhdGUsIEVudGVyL1NwYWNlID0gU3RhcnQvTmV4dFxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLU9ORScsICgpID0+IHRoaXMudHJ5S2V5Ym9hcmRSb3V0ZSgnZmVkZXJhbCcpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1UV08nLCAoKSA9PiB0aGlzLnRyeUtleWJvYXJkUm91dGUoJ2NvbmN1cnJlbnQnKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVEhSRUUnLCAoKSA9PiB0aGlzLnRyeUtleWJvYXJkUm91dGUoJ3N0YXRlJykpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4gdGhpcy5oYW5kbGVQcmltYXJ5U2hvcnRjdXQoKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tU1BBQ0UnLCAoKSA9PiB0aGlzLmhhbmRsZVByaW1hcnlTaG9ydGN1dCgpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1NJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5UZXh0LnNldFRleHQobXV0ZWQgPyAnT0ZGJyA6ICdTRlgnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUHJpbWFyeVNob3J0Y3V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgxKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIGlmICh0aGlzLmRheUluZGV4IDwgU0hJRlRTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuZGF5SW5kZXggKyAyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoMSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuZGF5SW5kZXggKyAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyeUtleWJvYXJkUm91dGUoem9uZTogSnVyaXNkaWN0aW9uKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5sb2Nrb3V0UmVtYWluaW5nID4gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuc2VsZWN0ZWRJdGVtID8/IHRoaXMucXVldWVbMF07XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICBjb25zdCBwdCA9IHRoaXMuZ2V0Wm9uZUNlbnRlcih6b25lKTtcbiAgICB0aGlzLnJvdXRlRW52ZWxvcGUodGFyZ2V0LCB6b25lLCBwdC54LCBwdC55KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KGRheU51bWJlciA9IDEpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBQaGFzZXIuTWF0aC5DbGFtcChkYXlOdW1iZXIgLSAxLCAwLCBTSElGVFMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5kYXlJbmRleCA9IGlkeDtcbiAgICBjb25zdCBzaGlmdCA9IFNISUZUU1t0aGlzLmRheUluZGV4XTtcblxuICAgIGlmIChpZHggPT09IDAgJiYgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5saXZlcyA9IHRoaXMubWF4TGl2ZXM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5zb3J0ZWRDb3VudCA9IDA7XG4gICAgdGhpcy50b3RhbEF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmluanVuY3Rpb25Db3VudCA9IDA7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gc2hpZnQudGltZUxpbWl0U2VjO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuNjtcbiAgICB0aGlzLmxvY2tvdXRSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMubWlzc2VkUnVsaW5ncyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRJdGVtID0gbnVsbDtcbiAgICB0aGlzLnNldEhvdmVyZWRab25lKG51bGwpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmxvY2tvdXRDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuY2xlYXJRdWV1ZSgpO1xuICAgIHRoaXMuZGVja1Bvb2wgPSB0aGlzLmJ1aWxkRGVja0ZvclNoaWZ0KHNoaWZ0KTtcblxuICAgIC8vIEltbWVkaWF0ZWx5IGRlYWwgMyBzdGFydGluZyBwb2xpY3kgZW52ZWxvcGVzIHNvIHBsYXkgc3RhcnRzIHdpdGggemVybyB3YWl0XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIHRoaXMuc3Bhd25FbnZlbG9wZSgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5xdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNlbGVjdEVudmVsb3BlKHRoaXMucXVldWVbMF0pO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5hdWRpby5zdGFydEJnbSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZERlY2tGb3JTaGlmdChzaGlmdDogU2hpZnRDb25maWcpOiBQb2xpY3lDYXJkW10ge1xuICAgIGNvbnN0IHJlZ3VsYXJzID0gUE9MSUNZX0RFQ0suZmlsdGVyKChjKSA9PiAhYy5pc1N1cHJlbWFjeUNvbmZsaWN0ICYmIGMudGllciA8PSBzaGlmdC5tYXhUaWVyKTtcbiAgICBjb25zdCBzdXByZW1hY2llcyA9IFBPTElDWV9ERUNLLmZpbHRlcigoYykgPT4gYy5pc1N1cHJlbWFjeUNvbmZsaWN0ICYmIGMudGllciA8PSBzaGlmdC5tYXhUaWVyKTtcbiAgICBjb25zdCBwb29sOiBQb2xpY3lDYXJkW10gPSBbXTtcblxuICAgIC8vIEVuc3VyZSBiYWxhbmNlZCBmZWRlcmFsL3N0YXRlL2NvbmN1cnJlbnQgbWl4ICsgc3VwcmVtYWN5IGNvbmZsaWN0c1xuICAgIGNvbnN0IHNodWZmbGVkUmVnID0gUGhhc2VyLlV0aWxzLkFycmF5LlNodWZmbGUoWy4uLnJlZ3VsYXJzXSk7XG4gICAgY29uc3Qgc2h1ZmZsZWRTdXAgPSBQaGFzZXIuVXRpbHMuQXJyYXkuU2h1ZmZsZShbLi4uc3VwcmVtYWNpZXNdKTtcblxuICAgIGNvbnN0IG5lZWRlZCA9IHNoaWZ0LnF1b3RhICsgMTA7XG4gICAgbGV0IHJlZ0lkeCA9IDA7XG4gICAgbGV0IHN1cElkeCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuZWVkZWQ7IGkrKykge1xuICAgICAgY29uc3QgaW5qZWN0U3VwID1cbiAgICAgICAgaSA+PSAyICYmXG4gICAgICAgIHNodWZmbGVkU3VwLmxlbmd0aCA+IDAgJiZcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgPCBzaGlmdC5zdXByZW1hY3lDaGFuY2UgfHwgKGkgPT09IDMgJiYgc2hpZnQuZGF5ID09PSAxKSk7XG4gICAgICBpZiAoaW5qZWN0U3VwKSB7XG4gICAgICAgIHBvb2wucHVzaChzaHVmZmxlZFN1cFtzdXBJZHggJSBzaHVmZmxlZFN1cC5sZW5ndGhdKTtcbiAgICAgICAgc3VwSWR4Kys7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwb29sLnB1c2goc2h1ZmZsZWRSZWdbcmVnSWR4ICUgc2h1ZmZsZWRSZWcubGVuZ3RoXSk7XG4gICAgICAgIHJlZ0lkeCsrO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gcG9vbDtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJRdWV1ZSgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5xdWV1ZSkge1xuICAgICAgaXRlbS5wdWxzZVR3ZWVuPy5zdG9wKCk7XG4gICAgICBpdGVtLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMucXVldWUgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkSXRlbSA9IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRW52ZWxvcGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hpZnQgPSBTSElGVFNbdGhpcy5kYXlJbmRleF07XG4gICAgaWYgKHRoaXMucXVldWUubGVuZ3RoID49IHNoaWZ0Lm1heFF1ZXVlKSByZXR1cm47XG5cbiAgICAvLyBQaWNrIG5leHQgY2FyZCBhdm9pZGluZyBleGFjdCBkdXBsaWNhdGUgY3VycmVudGx5IGluIHF1ZXVlXG4gICAgbGV0IGNhcmQgPSB0aGlzLmRlY2tQb29sLnNoaWZ0KCk7XG4gICAgaWYgKCFjYXJkKSB7XG4gICAgICB0aGlzLmRlY2tQb29sID0gdGhpcy5idWlsZERlY2tGb3JTaGlmdChzaGlmdCk7XG4gICAgICBjYXJkID0gdGhpcy5kZWNrUG9vbC5zaGlmdCgpITtcbiAgICB9XG5cbiAgICAvLyBGaW5kIGZpcnN0IG9wZW4gc2xvdCAwLi5tYXhRdWV1ZS0xXG4gICAgY29uc3QgdXNlZFNsb3RzID0gbmV3IFNldCh0aGlzLnF1ZXVlLm1hcCgocSkgPT4gcS5zbG90SW5kZXgpKTtcbiAgICBsZXQgc2xvdEluZGV4ID0gMDtcbiAgICB3aGlsZSAodXNlZFNsb3RzLmhhcyhzbG90SW5kZXgpICYmIHNsb3RJbmRleCA8IHNoaWZ0Lm1heFF1ZXVlKSB7XG4gICAgICBzbG90SW5kZXgrKztcbiAgICB9XG5cbiAgICBjb25zdCBwb3MgPSB0aGlzLmdldFNsb3RQb3NpdGlvbihzbG90SW5kZXgpO1xuICAgIGNvbnN0IHsgY2FyZFcsIGNhcmRILCBpc0NvbXBhY3QgfSA9IHRoaXMubWV0cmljcztcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihwb3MueCwgcG9zLnkgKyA4MCkuc2V0RGVwdGgoMjIpO1xuXG4gICAgLy8gU29mdCBkcm9wIHNoYWRvd1xuICAgIGNvbnN0IHNoYWRvdyA9IHRoaXMuYWRkLnJlY3RhbmdsZSg0LCA2LCBjYXJkVyAtIDYsIGNhcmRIIC0gNiwgMHgwNDBjMTgsIDAuNDgpO1xuXG4gICAgLy8gUmFzdGVyIGVudmVsb3BlIHNwcml0ZSBzY2FsZWQgdW5pZm9ybWx5IHRvIGZpdCB3aXRoaW4gYm90aCBjYXJkVyBhbmQgY2FyZEhcbiAgICBjb25zdCBpc1N1cCA9IEJvb2xlYW4oY2FyZC5pc1N1cHJlbWFjeUNvbmZsaWN0KTtcbiAgICBjb25zdCB0ZXhLZXkgPSBpc1N1cCA/ICdlbnZfc3VwcmVtYWN5JyA6ICdlbnZfc3RhbmRhcmQnO1xuICAgIGNvbnN0IGJvZHlXaWR0aFB4ID0gaXNTdXAgPyAzMjIgOiAzMzU7XG4gICAgY29uc3QgYm9keUhlaWdodFB4ID0gaXNTdXAgPyAyNDUgOiAyNTg7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1pbihjYXJkVyAvIGJvZHlXaWR0aFB4LCBjYXJkSCAvIGJvZHlIZWlnaHRQeCk7XG4gICAgY29uc3QgZHJhd1cgPSBib2R5V2lkdGhQeCAqIHNjYWxlO1xuICAgIGNvbnN0IGRyYXdIID0gYm9keUhlaWdodFB4ICogc2NhbGU7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4S2V5KS5zZXRTY2FsZShzY2FsZSk7XG5cbiAgICAvLyBTb2Z0IGRyb3Agc2hhZG93IG1hdGNoZWQgdG8gcmVuZGVyZWQgZW52ZWxvcGUgYm91bmRzXG4gICAgc2hhZG93LnNldFNpemUoZHJhd1cgLSA0LCBkcmF3SCAtIDQpO1xuXG4gICAgLy8gU2VsZWN0aW9uIGhpZ2hsaWdodCBicmFja2V0XG4gICAgY29uc3Qgc2VsZWN0RnJhbWUgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gSGVhZGVyIGJhZGdlIC8gZG9ja2V0IG51bWJlciBwb3NpdGlvbmVkIGNsZWFubHkgYmVsb3cgYnJhc3MgY2xhc3BcbiAgICBjb25zdCBiYWRnZVkgPSAtZHJhd0ggKiAwLjIxO1xuICAgIGNvbnN0IGJhZGdlQmcgPSB0aGlzLmFkZC5yZWN0YW5nbGUoXG4gICAgICAwLFxuICAgICAgYmFkZ2VZLFxuICAgICAgZHJhd1cgKiAwLjg0LFxuICAgICAgaXNDb21wYWN0ID8gMTUgOiAxOSxcbiAgICAgIGlzU3VwID8gMHhhODFkMzEgOiAweDE2MzQ1ZSxcbiAgICAgIDAuOTUsXG4gICAgKTtcbiAgICBjb25zdCBiYWRnZVR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCBiYWRnZVksIGlzU3VwID8gJ1x1MjZBMCBTVVBSRU1BQ1knIDogYERPQ0tFVCAke2NhcmQuZG9ja2V0fWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICc4cHgnIDogJzEwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IGlzU3VwID8gJyNmZmYyY2MnIDogJyNkNmViZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIFBvbGljeSB0aXRsZVxuICAgIGNvbnN0IHRpdGxlVHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIGlzQ29tcGFjdCA/IGRyYXdIICogMC4xIDogZHJhd0ggKiAwLjAzLCBjYXJkLnRpdGxlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzExcHgnIDogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0lOSyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogZHJhd1cgLSAxNiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIERldGFpbCBzdWJ0aXRsZSAoaGlkZGVuIG9uIHZlcnkgc2hvcnQgbW9iaWxlIHNjcmVlbnMgdG8ga2VlcCBjYXJkIHVuY2x1dHRlcmVkKVxuICAgIGNvbnN0IGRldGFpbFR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCBkcmF3SCAqIDAuMjgsIGNhcmQuZGV0YWlsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGNvbG9yOiAnIzM0NDk2NicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IGRyYXdXIC0gMTggfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRWaXNpYmxlKCFpc0NvbXBhY3QpO1xuXG4gICAgY29udGFpbmVyLmFkZChbc2hhZG93LCBzcHJpdGUsIHNlbGVjdEZyYW1lLCBiYWRnZUJnLCBiYWRnZVR4dCwgdGl0bGVUeHQsIGRldGFpbFR4dF0pO1xuICAgIGNvbnRhaW5lci5zZXRTaXplKGRyYXdXLCBkcmF3SCk7XG4gICAgY29udGFpbmVyLnNldERhdGEoJ2RyYXdXJywgZHJhd1cpO1xuICAgIGNvbnRhaW5lci5zZXREYXRhKCdkcmF3SCcsIGRyYXdIKTtcbiAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyBkcmFnZ2FibGU6IHRydWUsIHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICBjb25zdCBpdGVtOiBFbnZlbG9wZUl0ZW0gPSB7XG4gICAgICBjYXJkLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgc2xvdEluZGV4LFxuICAgICAgaG9tZVg6IHBvcy54LFxuICAgICAgaG9tZVk6IHBvcy55LFxuICAgICAgaXNEcmFnZ2luZzogZmFsc2UsXG4gICAgICBkcmFnU3RhcnRYOiBwb3MueCxcbiAgICAgIGRyYWdTdGFydFk6IHBvcy55LFxuICAgICAgc2VsZWN0RnJhbWUsXG4gICAgfTtcblxuICAgIGlmIChpc1N1cCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdXByZW1hY3knKTtcbiAgICAgIGl0ZW0ucHVsc2VUd2VlbiA9IHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgc2NhbGVYOiBzY2FsZSAqIDEuMDMsXG4gICAgICAgIHNjYWxlWTogc2NhbGUgKiAxLjAzLFxuICAgICAgICBkdXJhdGlvbjogNTIwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICByZXBlYXQ6IC0xLFxuICAgICAgICBlYXNlOiAnU2luZS5lYXNlSW5PdXQnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU2xpZGUtaW4gZW50cmFuY2VcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgeTogcG9zLnksXG4gICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmxvY2tvdXRSZW1haW5pbmcgPiAwKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrdXAnKTtcbiAgICAgIGl0ZW0uZHJhZ1N0YXJ0WCA9IHAueDtcbiAgICAgIGl0ZW0uZHJhZ1N0YXJ0WSA9IHAueTtcbiAgICAgIHRoaXMuc2VsZWN0RW52ZWxvcGUoaXRlbSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIub24oJ2RyYWdzdGFydCcsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubG9ja291dFJlbWFpbmluZyA+IDApIHJldHVybjtcbiAgICAgIGl0ZW0uaXNEcmFnZ2luZyA9IHRydWU7XG4gICAgICBjb250YWluZXIuc2V0RGVwdGgoNDUpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgICBzY2FsZVg6IDEuMDgsXG4gICAgICAgIHNjYWxlWTogMS4wOCxcbiAgICAgICAgZHVyYXRpb246IDEwMCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZycsIChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZHJhZ1g6IG51bWJlciwgZHJhZ1k6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCFpdGVtLmlzRHJhZ2dpbmcgfHwgdGhpcy5sb2Nrb3V0UmVtYWluaW5nID4gMCkgcmV0dXJuO1xuICAgICAgY29uc3QgdnggPSBkcmFnWCAtIGNvbnRhaW5lci54O1xuICAgICAgY29udGFpbmVyLnNldFBvc2l0aW9uKGRyYWdYLCBkcmFnWSk7XG4gICAgICBjb250YWluZXIuc2V0QW5nbGUoUGhhc2VyLk1hdGguQ2xhbXAodnggKiAwLjQ1LCAtMTAsIDEwKSk7XG4gICAgICB0aGlzLnNldEhvdmVyZWRab25lKHRoaXMuZ2V0Wm9uZUF0KHAueCwgcC55KSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIub24oJ2RyYWdlbmQnLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghaXRlbS5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICBpdGVtLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIGNvbnRhaW5lci5zZXRBbmdsZSgwKTtcblxuICAgICAgY29uc3Qgem9uZSA9IHRoaXMuZ2V0Wm9uZUF0KHAueCwgcC55KTtcbiAgICAgIGlmICh6b25lICYmIHRoaXMubG9ja291dFJlbWFpbmluZyA8PSAwICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5yb3V0ZUVudmVsb3BlKGl0ZW0sIHpvbmUsIHAueCwgcC55KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBSZXR1cm4gc21vb3RobHkgdG8gdHJheSBzbG90XG4gICAgICB0aGlzLnNldEhvdmVyZWRab25lKG51bGwpO1xuICAgICAgY29udGFpbmVyLnNldERlcHRoKDIyKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgeDogaXRlbS5ob21lWCxcbiAgICAgICAgeTogaXRlbS5ob21lWSxcbiAgICAgICAgc2NhbGVYOiAxLFxuICAgICAgICBzY2FsZVk6IDEsXG4gICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnF1ZXVlLnB1c2goaXRlbSk7XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkSXRlbSkge1xuICAgICAgdGhpcy5zZWxlY3RFbnZlbG9wZShpdGVtKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEVudmVsb3BlKGl0ZW06IEVudmVsb3BlSXRlbSB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkSXRlbSA9IGl0ZW07XG4gICAgZm9yIChjb25zdCBxIG9mIHRoaXMucXVldWUpIHtcbiAgICAgIHEuc2VsZWN0RnJhbWUuY2xlYXIoKTtcbiAgICAgIGlmIChxID09PSBpdGVtKSB7XG4gICAgICAgIGNvbnN0IGh3ID0gdGhpcy5tZXRyaWNzLmNhcmRXIC8gMiArIDQ7XG4gICAgICAgIGNvbnN0IGhoID0gdGhpcy5tZXRyaWNzLmNhcmRIIC8gMiArIDQ7XG4gICAgICAgIHEuc2VsZWN0RnJhbWUubGluZVN0eWxlKDMsIDB4ZmZkYzcwLCAxKTtcbiAgICAgICAgcS5zZWxlY3RGcmFtZS5zdHJva2VSb3VuZGVkUmVjdCgtaHcsIC1oaCwgaHcgKiAyLCBoaCAqIDIsIDgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91dGVFbnZlbG9wZShpdGVtOiBFbnZlbG9wZUl0ZW0sIGNob3NlblpvbmU6IEp1cmlzZGljdGlvbiwgZHJvcFg6IG51bWJlciwgZHJvcFk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMucXVldWUuaW5kZXhPZihpdGVtKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuXG4gICAgdGhpcy5xdWV1ZS5zcGxpY2UoaWR4LCAxKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZEl0ZW0gPT09IGl0ZW0pIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRJdGVtID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5zZXRIb3ZlcmVkWm9uZShudWxsKTtcbiAgICB0aGlzLnRvdGFsQXR0ZW1wdHMrKztcblxuICAgIGNvbnN0IGNhcmQgPSBpdGVtLmNhcmQ7XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gY2hvc2VuWm9uZSA9PT0gY2FyZC5jb3JyZWN0Wm9uZTtcblxuICAgIC8vIENsZWFuIHVwIGVudmVsb3BlIHZpc3VhbFxuICAgIGl0ZW0ucHVsc2VUd2Vlbj8uc3RvcCgpO1xuICAgIGl0ZW0uY29udGFpbmVyLmRpc2FibGVJbnRlcmFjdGl2ZSgpO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5zb3J0ZWRDb3VudCsrO1xuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+IHRoaXMuYmVzdFN0cmVhaykgdGhpcy5iZXN0U3RyZWFrID0gdGhpcy5zdHJlYWs7XG5cbiAgICAgIGNvbnN0IGJhc2VQdHMgPSBjYXJkLmlzU3VwcmVtYWN5Q29uZmxpY3QgPyAxNjAgOiAxMDA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKHRoaXMuc3RyZWFrIC0gMSwgOCkgKiAyMDtcbiAgICAgIGNvbnN0IGdhaW5lZCA9IGJhc2VQdHMgKyBzdHJlYWtCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgdGhpcy5oaWdoU2NvcmUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTbmFwIGVudmVsb3BlIGludG8gem9uZSBhbmQgc3RhbXAgZ29sZGVuIHNlYWxcbiAgICAgIGNvbnN0IHN0YW1wUHQgPSB0aGlzLmdldFpvbmVDZW50ZXIoY2hvc2VuWm9uZSk7XG4gICAgICBjb25zdCBzeCA9IFBoYXNlci5NYXRoLkxpbmVhcihkcm9wWCwgc3RhbXBQdC54LCAwLjQ1KTtcbiAgICAgIGNvbnN0IHN5ID0gUGhhc2VyLk1hdGguTGluZWFyKGRyb3BZLCBzdGFtcFB0LnksIDAuNDUpO1xuXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBpdGVtLmNvbnRhaW5lcixcbiAgICAgICAgeDogc3gsXG4gICAgICAgIHk6IHN5LFxuICAgICAgICBzY2FsZVg6IDAuNDUsXG4gICAgICAgIHNjYWxlWTogMC40NSxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAyMTAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBpdGVtLmNvbnRhaW5lci5kZXN0cm95KCksXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5wbGF5R29sZGVuU3RhbXBWZngoc3gsIHN5LCBnYWluZWQsIGNhcmQuaXNTdXByZW1hY3lDb25mbGljdCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N0YW1wJywgMSArIE1hdGgubWluKHRoaXMuc3RyZWFrICogMC4wMjUsIDAuMjIpKTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKFxuICAgICAgICB0cnVlLFxuICAgICAgICBjYXJkLmlzU3VwcmVtYWN5Q29uZmxpY3QgPyAnU1VQUkVNQUNZIEVORk9SQ0VEJyA6IGBGSUxFRDogJHtaT05FX0xBQkVMU1tjaG9zZW5ab25lXX1gLFxuICAgICAgICBgJHtjYXJkLnRpdGxlfSBcdTIwMTQgJHtjYXJkLmNvbnN0aXR1dGlvbmFsQmFzaXN9YCxcbiAgICAgICk7XG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNaXNyb3V0ZWQgLT4gQ29uc3RpdHV0aW9uYWwgQ291cnQgSW5qdW5jdGlvbiFcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLmluanVuY3Rpb25Db3VudCsrO1xuICAgICAgdGhpcy5taXNzZWRSdWxpbmdzLnB1c2goeyBjYXJkLCBjaG9zZW5ab25lIH0pO1xuXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBpdGVtLmNvbnRhaW5lcixcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIHNjYWxlWDogMC44NSxcbiAgICAgICAgc2NhbGVZOiAwLjg1LFxuICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBpdGVtLmNvbnRhaW5lci5kZXN0cm95KCksXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwOCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2luanVuY3Rpb24nKTtcbiAgICAgIHRoaXMuZmxhc2hab25lRXJyb3IoY2hvc2VuWm9uZSk7XG5cbiAgICAgIGNvbnN0IHRpdGxlID0gY2FyZC5pc1N1cHJlbWFjeUNvbmZsaWN0XG4gICAgICAgID8gJ1NVUFJFTUFDWSBDTEFVU0UgSU5KVU5DVElPTidcbiAgICAgICAgOiAnQ09OU1RJVFVUSU9OQUwgQ09VUlQgSU5KVU5DVElPTic7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhmYWxzZSwgdGl0bGUsIGNhcmQuZXhwbGFuYXRpb24pO1xuXG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzMwLCA0MCwgMzBdKTtcbiAgICAgIH1cblxuICAgICAgLy8gVHJpZ2dlciBEZXNrIExvY2tvdXQgb24gY3JpdGljYWwgU3VwcmVtYWN5IHZpb2xhdGlvbiBvciBldmVyeSAybmQgaW5qdW5jdGlvblxuICAgICAgY29uc3QgdHJpZ2dlckxvY2tvdXQgPVxuICAgICAgICB0aGlzLmxpdmVzID4gMCAmJiAoQm9vbGVhbihjYXJkLmlzU3VwcmVtYWN5Q29uZmxpY3QpIHx8IHRoaXMuaW5qdW5jdGlvbkNvdW50ICUgMiA9PT0gMCk7XG4gICAgICBpZiAodHJpZ2dlckxvY2tvdXQpIHtcbiAgICAgICAgdGhpcy5zdGFydERlc2tMb2Nrb3V0KGNhcmQuZXhwbGFuYXRpb24pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNlbGVjdCBuZXh0IGF2YWlsYWJsZSBlbnZlbG9wZVxuICAgIGlmICh0aGlzLnF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0RW52ZWxvcGUodGhpcy5xdWV1ZVswXSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNvcnRlZENvdW50IDwgU0hJRlRTW3RoaXMuZGF5SW5kZXhdLnF1b3RhICYmIHRoaXMubGl2ZXMgPiAwKSB7XG4gICAgICB0aGlzLnNwYXduRW52ZWxvcGUoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMuY2hlY2tTaGlmdEVuZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5R29sZGVuU3RhbXBWZngoeDogbnVtYmVyLCB5OiBudW1iZXIsIHBvaW50czogbnVtYmVyLCBzdXByZW1hY3k/OiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gSW5rIGJsb29tIGV4cGFuZGluZyByaW5nc1xuICAgIGNvbnN0IHJpbmcxID0gdGhpcy5hZGQuY2lyY2xlKHgsIHksIDIyLCAweGZmZGY3NSwgMC40NSkuc2V0RGVwdGgoNTApO1xuICAgIHJpbmcxLnNldFN0cm9rZVN0eWxlKDQsIDB4ZmZmM2JhLCAwLjk1KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZzEsXG4gICAgICBzY2FsZVg6IDMuMSxcbiAgICAgIHNjYWxlWTogMy4xLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZzEuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgY29uc3QgcmluZzIgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMTQsIDB4ZDQ5YjJhLCAwLjI1KS5zZXREZXB0aCg1MCk7XG4gICAgcmluZzIuc2V0U3Ryb2tlU3R5bGUoMi41LCAweGY3Y2Y2OCwgMC44NSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHJpbmcyLFxuICAgICAgc2NhbGVYOiA0LjIsXG4gICAgICBzY2FsZVk6IDQuMixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDU0MCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZzIuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgLy8gR29sZGVuIHNlYWwgc3RhbXAgc2xhbVxuICAgIGNvbnN0IHN0YW1wID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh4LCB5LCAnc3RhbXBfZ29sZCcpXG4gICAgICAuc2V0RGVwdGgoNTIpXG4gICAgICAuc2V0RGlzcGxheVNpemUoOTYsIDk2KVxuICAgICAgLnNldFNjYWxlKDAuNylcbiAgICAgIC5zZXRBbHBoYSgwLjk1KTtcbiAgICBjb25zdCB0YXJnZXRTY2FsZSA9IHN0YW1wLnNjYWxlWCAqIDAuNjI7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHN0YW1wLFxuICAgICAgc2NhbGVYOiB0YXJnZXRTY2FsZSxcbiAgICAgIHNjYWxlWTogdGFyZ2V0U2NhbGUsXG4gICAgICBhbmdsZTogUGhhc2VyLk1hdGguQmV0d2VlbigtMTAsIDEwKSxcbiAgICAgIGR1cmF0aW9uOiAxMzAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlSW4nLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHN0YW1wLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiA1MjAsXG4gICAgICAgICAgZGVsYXk6IDI0MCxcbiAgICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBzdGFtcC5kZXN0cm95KCksXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIC8vIEdvbGRlbiBzcGFyayBidXJzdFxuICAgIGNvbnN0IGVtaXR0ZXIgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoeCwgeSwgdGhpcy5zcGFya0tleSwge1xuICAgICAgc3BlZWQ6IHsgbWluOiA3MCwgbWF4OiAyMTAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjc1LCBlbmQ6IDAgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgIGxpZmVzcGFuOiA0NjAsXG4gICAgICBxdWFudGl0eTogMTQsXG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgfSk7XG4gICAgZW1pdHRlci5zZXREZXB0aCg1Myk7XG4gICAgZW1pdHRlci5leHBsb2RlKDE0KTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNTIwLCAoKSA9PiBlbWl0dGVyLmRlc3Ryb3koKSk7XG5cbiAgICAvLyBGbG9hdGluZyBzY29yZSBwb3B1cFxuICAgIGNvbnN0IGxhYmVsID0gc3VwcmVtYWN5ID8gYCske3BvaW50c30gU1VQUkVNQUNZIWAgOiBgKyR7cG9pbnRzfWA7XG4gICAgY29uc3QgcG9wID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHkgLSAyOCwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZTY4MCcsXG4gICAgICAgIHN0cm9rZTogJyMwYTE5MzAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNTQpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBwb3AsXG4gICAgICB5OiB5IC0gNzYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA3ODAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBwb3AuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmbGFzaFpvbmVFcnJvcih6b25lOiBKdXJpc2RpY3Rpb24pOiB2b2lkIHtcbiAgICBjb25zdCBwdCA9IHRoaXMuZ2V0Wm9uZUNlbnRlcih6b25lKTtcbiAgICBjb25zdCBmbGFzaCA9IHRoaXMuYWRkLmNpcmNsZShwdC54LCBwdC55LCB0aGlzLm1ldHJpY3MucmFkaXVzICogMC43MiwgMHhlODJjNDgsIDAuMzUpLnNldERlcHRoKDQ4KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogZmxhc2gsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIHNjYWxlWDogMS4yLFxuICAgICAgc2NhbGVZOiAxLjIsXG4gICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBmbGFzaC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dGZWVkYmFjayhwb3NpdGl2ZTogYm9vbGVhbiwgdGl0bGU6IHN0cmluZywgYm9keTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgYmFubmVyVyA9IE1hdGgubWluKHcgLSAzMiwgNjAwKTtcbiAgICBjb25zdCBiYW5uZXJIID0gNjY7XG5cbiAgICB0aGlzLmZlZWRiYWNrQmcuY2xlYXIoKTtcbiAgICB0aGlzLmZlZWRiYWNrQmcuZmlsbFN0eWxlKHBvc2l0aXZlID8gMHgwZjJkMjQgOiAweDRhMTAxYiwgMC45NSk7XG4gICAgdGhpcy5mZWVkYmFja0JnLmZpbGxSb3VuZGVkUmVjdCgtYmFubmVyVyAvIDIsIC1iYW5uZXJIIC8gMiwgYmFubmVyVywgYmFubmVySCwgMTApO1xuICAgIHRoaXMuZmVlZGJhY2tCZy5saW5lU3R5bGUoMiwgcG9zaXRpdmUgPyAweDYyZDk5YiA6IDB4ZjI2YjgwLCAwLjk1KTtcbiAgICB0aGlzLmZlZWRiYWNrQmcuc3Ryb2tlUm91bmRlZFJlY3QoLWJhbm5lclcgLyAyLCAtYmFubmVySCAvIDIsIGJhbm5lclcsIGJhbm5lckgsIDEwKTtcblxuICAgIHRoaXMuZmVlZGJhY2tJY29uXG4gICAgICAuc2V0VGV4dHVyZShwb3NpdGl2ZSA/ICdzdGFtcF9nb2xkJyA6ICdnYXZlbCcpXG4gICAgICAuc2V0RGlzcGxheVNpemUoNDAsIDQwKVxuICAgICAgLnNldFBvc2l0aW9uKC1iYW5uZXJXIC8gMiArIDMwLCAwKTtcblxuICAgIHRoaXMuZmVlZGJhY2tUaXRsZVxuICAgICAgLnNldFRleHQodGl0bGUpXG4gICAgICAuc2V0Q29sb3IocG9zaXRpdmUgPyAnI2FlZjVjZScgOiAnI2ZmZDFkOScpXG4gICAgICAuc2V0UG9zaXRpb24oLWJhbm5lclcgLyAyICsgNjAsIC0xNCk7XG5cbiAgICB0aGlzLmZlZWRiYWNrQm9keVxuICAgICAgLnNldFRleHQoYm9keSlcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGJhbm5lclcgLSA3NilcbiAgICAgIC5zZXRQb3NpdGlvbigtYmFubmVyVyAvIDIgKyA2MCwgMTApO1xuXG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRQb3NpdGlvbih3IC8gMiwgdGhpcy5tZXRyaWNzLmh1ZEggKyA0Mik7XG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpLnNldEFscGhhKDEpO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IHBvc2l0aXZlID8gMi40IDogNC4yO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydERlc2tMb2Nrb3V0KHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5sb2Nrb3V0RHVyYXRpb24gPSAyLjY7XG4gICAgdGhpcy5sb2Nrb3V0UmVtYWluaW5nID0gdGhpcy5sb2Nrb3V0RHVyYXRpb247XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsb2Nrb3V0Jyk7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbih3IC0gMzYsIDUyMCk7XG4gICAgY29uc3QgY2FyZEggPSAyNDA7XG5cbiAgICB0aGlzLmxvY2tvdXRDb250YWluZXIuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMubG9ja291dERpbS5zZXRTaXplKHcsIGgpO1xuICAgIHRoaXMubG9ja291dENhcmQuY2xlYXIoKTtcbiAgICB0aGlzLmxvY2tvdXRDYXJkLmZpbGxTdHlsZSgweDJlMDkxMiwgMC45Nik7XG4gICAgdGhpcy5sb2Nrb3V0Q2FyZC5maWxsUm91bmRlZFJlY3QoLWNhcmRXIC8gMiwgLWNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG4gICAgdGhpcy5sb2Nrb3V0Q2FyZC5saW5lU3R5bGUoMywgMHhmMjVjNzMsIDAuOTUpO1xuICAgIHRoaXMubG9ja291dENhcmQuc3Ryb2tlUm91bmRlZFJlY3QoLWNhcmRXIC8gMiwgLWNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG5cbiAgICB0aGlzLmxvY2tvdXRSZWFzb24uc2V0VGV4dChyZWFzb24pLnNldFdvcmRXcmFwV2lkdGgoY2FyZFcgLSA0NCk7XG4gICAgdGhpcy51cGRhdGVMb2Nrb3V0QmFyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxvY2tvdXRCYXIoKTogdm9pZCB7XG4gICAgY29uc3QgYmFyVyA9IE1hdGgubWluKHRoaXMuc2NhbGUud2lkdGggLSAxMDAsIDM4MCk7XG4gICAgY29uc3QgYmFySCA9IDEyO1xuICAgIGNvbnN0IHBjdCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMubG9ja291dFJlbWFpbmluZyAvIHRoaXMubG9ja291dER1cmF0aW9uLCAwLCAxKTtcblxuICAgIHRoaXMubG9ja291dEJhckdmeC5jbGVhcigpO1xuICAgIHRoaXMubG9ja291dEJhckdmeC5maWxsU3R5bGUoMHgxNDA0MDgsIDAuOSk7XG4gICAgdGhpcy5sb2Nrb3V0QmFyR2Z4LmZpbGxSb3VuZGVkUmVjdCgtYmFyVyAvIDIsIDY4LCBiYXJXLCBiYXJILCA2KTtcbiAgICB0aGlzLmxvY2tvdXRCYXJHZnguZmlsbFN0eWxlKDB4ZjI1YzczLCAxKTtcbiAgICB0aGlzLmxvY2tvdXRCYXJHZnguZmlsbFJvdW5kZWRSZWN0KC1iYXJXIC8gMiwgNjgsIGJhclcgKiBwY3QsIGJhckgsIDYpO1xuXG4gICAgdGhpcy5sb2Nrb3V0Q291bnRkb3duVGV4dC5zZXRUZXh0KGBBdWRpdCBob2xkIFx1MjAxNCByZXN1bWluZyBpbiAke01hdGgubWF4KDAsIHRoaXMubG9ja291dFJlbWFpbmluZykudG9GaXhlZCgxKX1zYCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrU2hpZnRFbmQoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hpZnQgPSBTSElGVFNbdGhpcy5kYXlJbmRleF07XG4gICAgaWYgKHRoaXMubGl2ZXMgPD0gMCB8fCB0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5sb2Nrb3V0UmVtYWluaW5nID0gMDtcbiAgICAgIHRoaXMubG9ja291dENvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnaW5qdW5jdGlvbicpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2hpZ2hfc2NvcmUnLCB0aGlzLmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLnNob3dTdW1tYXJ5T3ZlcmxheShmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc29ydGVkQ291bnQgPj0gc2hpZnQucXVvdGEpIHtcbiAgICAgIC8vIFRpbWUgYm9udXNcbiAgICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy50aW1lUmVtYWluaW5nICogNSk7XG4gICAgICB0aGlzLnNjb3JlICs9IHRpbWVCb251cztcbiAgICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgfVxuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2hpZ2hfc2NvcmUnLCB0aGlzLmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdzdW1tYXJ5JztcbiAgICAgIHRoaXMubG9ja291dFJlbWFpbmluZyA9IDA7XG4gICAgICB0aGlzLmxvY2tvdXRDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NoaWZ0X2NvbXBsZXRlJyk7XG4gICAgICB0aGlzLnNob3dTdW1tYXJ5T3ZlcmxheSh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICAvLyBHZW50bGUgYW1iaWVudCBwdWxzZSBvbiBWZW5uIHNlYWxzIGV2ZW4gb24gdGl0bGUgc2NyZWVuXG4gICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDAyMikgKiAwLjAyNTtcbiAgICBjb25zdCBiYXNlU2VhbCA9IHRoaXMubWV0cmljcyA/IE1hdGgubWluKHRoaXMubWV0cmljcy5yYWRpdXMgKiAwLjQ0LCA3OCkgOiA2NDtcbiAgICBpZiAodGhpcy5zZWFsRmVkZXJhbCkge1xuICAgICAgdGhpcy5zZWFsRmVkZXJhbC5zZXREaXNwbGF5U2l6ZShcbiAgICAgICAgYmFzZVNlYWwgKiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ2ZlZGVyYWwnID8gMS4xMiA6IHB1bHNlKSxcbiAgICAgICAgYmFzZVNlYWwgKiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ2ZlZGVyYWwnID8gMS4xMiA6IHB1bHNlKSxcbiAgICAgICk7XG4gICAgICB0aGlzLnNlYWxTdGF0ZS5zZXREaXNwbGF5U2l6ZShcbiAgICAgICAgYmFzZVNlYWwgKiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ3N0YXRlJyA/IDEuMTIgOiBwdWxzZSksXG4gICAgICAgIGJhc2VTZWFsICogKHRoaXMuaG92ZXJlZFpvbmUgPT09ICdzdGF0ZScgPyAxLjEyIDogcHVsc2UpLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGNTZWFsID0gYmFzZVNlYWwgKiAwLjkyO1xuICAgICAgdGhpcy5zZWFsQ29uY3VycmVudC5zZXREaXNwbGF5U2l6ZShcbiAgICAgICAgY1NlYWwgKiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ2NvbmN1cnJlbnQnID8gMS4xNCA6IHB1bHNlKSxcbiAgICAgICAgY1NlYWwgKiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ2NvbmN1cnJlbnQnID8gMS4xNCA6IHB1bHNlKSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmZlZWRiYWNrQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBEZXNrIGxvY2tvdXQgY291bnRkb3duXG4gICAgaWYgKHRoaXMubG9ja291dFJlbWFpbmluZyA+IDApIHtcbiAgICAgIHRoaXMubG9ja291dFJlbWFpbmluZyAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmxvY2tvdXRSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmxvY2tvdXRSZW1haW5pbmcgPSAwO1xuICAgICAgICB0aGlzLmxvY2tvdXRDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndW5sb2NrJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVwZGF0ZUxvY2tvdXRCYXIoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTaGlmdCB0aW1lclxuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB0aGlzLmNoZWNrU2hpZnRFbmQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBFbnZlbG9wZSBhcnJpdmFsIHBhY2luZ1xuICAgIGNvbnN0IHNoaWZ0ID0gU0hJRlRTW3RoaXMuZGF5SW5kZXhdO1xuICAgIGlmICh0aGlzLnF1ZXVlLmxlbmd0aCA8IHNoaWZ0Lm1heFF1ZXVlKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3bkVudmVsb3BlKCk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHNoaWZ0LnNwYXduSW50ZXJ2YWxTZWM7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Wm9uZUF0KHg6IG51bWJlciwgeTogbnVtYmVyKTogSnVyaXNkaWN0aW9uIHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLm1ldHJpY3MpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHsgbGVmdFgsIHJpZ2h0WCwgY3ksIHJhZGl1cyB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIGNvbnN0IGRMID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4LCB5LCBsZWZ0WCwgY3kpO1xuICAgIGNvbnN0IGRSID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4LCB5LCByaWdodFgsIGN5KTtcbiAgICBjb25zdCBpbkxlZnQgPSBkTCA8PSByYWRpdXM7XG4gICAgY29uc3QgaW5SaWdodCA9IGRSIDw9IHJhZGl1cztcbiAgICBpZiAoaW5MZWZ0ICYmIGluUmlnaHQpIHJldHVybiAnY29uY3VycmVudCc7XG4gICAgaWYgKGluTGVmdCkgcmV0dXJuICdmZWRlcmFsJztcbiAgICBpZiAoaW5SaWdodCkgcmV0dXJuICdzdGF0ZSc7XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGdldFpvbmVDZW50ZXIoem9uZTogSnVyaXNkaWN0aW9uKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IGxlZnRYLCByaWdodFgsIGN4LCBjeSwgb2Zmc2V0IH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgaWYgKHpvbmUgPT09ICdmZWRlcmFsJykgcmV0dXJuIHsgeDogbGVmdFggLSBvZmZzZXQgKiAwLjI4LCB5OiBjeSB9O1xuICAgIGlmICh6b25lID09PSAnc3RhdGUnKSByZXR1cm4geyB4OiByaWdodFggKyBvZmZzZXQgKiAwLjI4LCB5OiBjeSB9O1xuICAgIHJldHVybiB7IHg6IGN4LCB5OiBjeSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRIb3ZlcmVkWm9uZSh6b25lOiBKdXJpc2RpY3Rpb24gfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaG92ZXJlZFpvbmUgPT09IHpvbmUpIHJldHVybjtcbiAgICB0aGlzLmhvdmVyZWRab25lID0gem9uZTtcbiAgICB0aGlzLmRyYXdab25lSGlnaGxpZ2h0KCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdab25lSGlnaGxpZ2h0KCk6IHZvaWQge1xuICAgIHRoaXMuaGlnaGxpZ2h0R2Z4LmNsZWFyKCk7XG4gICAgaWYgKCF0aGlzLmhvdmVyZWRab25lIHx8ICF0aGlzLm1ldHJpY3MpIHtcbiAgICAgIHRoaXMudGFyZ2V0Q2FsbG91dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB7IGxlZnRYLCByaWdodFgsIGN5LCByYWRpdXMgfSA9IHRoaXMubWV0cmljcztcbiAgICBjb25zdCBpc1N1cCA9IEJvb2xlYW4odGhpcy5zZWxlY3RlZEl0ZW0/LmNhcmQuaXNTdXByZW1hY3lDb25mbGljdCk7XG5cbiAgICBpZiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ2ZlZGVyYWwnKSB7XG4gICAgICB0aGlzLmhpZ2hsaWdodEdmeC5saW5lU3R5bGUoNSwgMHg4ZmQwZmYsIDAuOTgpO1xuICAgICAgdGhpcy5oaWdobGlnaHRHZnguc3Ryb2tlQ2lyY2xlKGxlZnRYLCBjeSwgcmFkaXVzICsgMyk7XG4gICAgICB0aGlzLnRhcmdldENhbGxvdXRcbiAgICAgICAgLnNldFRleHQoaXNTdXAgPyAnRU5GT1JDRSBGRURFUkFMIFNVUFJFTUFDWScgOiAnUk9VVEUgVE8gRkVERVJBTCBPTkxZJylcbiAgICAgICAgLnNldFBvc2l0aW9uKGxlZnRYIC0gdGhpcy5tZXRyaWNzLm9mZnNldCAqIDAuMjUsIGN5IC0gcmFkaXVzIC0gMTQpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5ob3ZlcmVkWm9uZSA9PT0gJ3N0YXRlJykge1xuICAgICAgdGhpcy5oaWdobGlnaHRHZngubGluZVN0eWxlKDUsIDB4ZmY4ZmEzLCAwLjk4KTtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0R2Z4LnN0cm9rZUNpcmNsZShyaWdodFgsIGN5LCByYWRpdXMgKyAzKTtcbiAgICAgIHRoaXMudGFyZ2V0Q2FsbG91dFxuICAgICAgICAuc2V0VGV4dChpc1N1cCA/ICdcdTI2QTAgQUxMT1cgU1RBVEUgQ0xBSU0/JyA6ICdST1VURSBUTyBTVEFURSBPTkxZJylcbiAgICAgICAgLnNldFBvc2l0aW9uKHJpZ2h0WCArIHRoaXMubWV0cmljcy5vZmZzZXQgKiAwLjI1LCBjeSAtIHJhZGl1cyAtIDE0KVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gSGlnaGxpZ2h0IGludGVyc2VjdGlvbiBsZW5zXG4gICAgICB0aGlzLmRyYXdJbnRlcnNlY3Rpb25MZW5zKHRoaXMuaGlnaGxpZ2h0R2Z4LCAweGZmZTQ4NCwgMC4yOCwgMHhmZmYyYjIsIDQpO1xuICAgICAgdGhpcy50YXJnZXRDYWxsb3V0XG4gICAgICAgIC5zZXRUZXh0KCdST1VURSBUTyBTSEFSRUQgQ09OQ1VSUkVOVCcpXG4gICAgICAgIC5zZXRQb3NpdGlvbih0aGlzLm1ldHJpY3MuY3gsIGN5IC0gcmFkaXVzICogMC44NSlcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SW50ZXJzZWN0aW9uTGVucyhcbiAgICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBmaWxsQ29sb3I6IG51bWJlcixcbiAgICBmaWxsQWxwaGE6IG51bWJlcixcbiAgICBzdHJva2VDb2xvcjogbnVtYmVyLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGxlZnRYLCByaWdodFgsIGN5LCByYWRpdXMsIG9mZnNldCB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIGNvbnN0IGFscGhhID0gTWF0aC5hY29zKFBoYXNlci5NYXRoLkNsYW1wKG9mZnNldCAvIHJhZGl1cywgMCwgMC45OSkpO1xuXG4gICAgLy8gU2FtcGxlIHBvbHlnb24gYWxvbmcgcmlnaHQgYXJjIG9mIGxlZnQgY2lyY2xlICsgbGVmdCBhcmMgb2YgcmlnaHQgY2lyY2xlXG4gICAgY29uc3QgcHRzOiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICBjb25zdCBzdGVwcyA9IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAtYWxwaGEgKyAoMiAqIGFscGhhICogaSkgLyBzdGVwcztcbiAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGxlZnRYICsgTWF0aC5jb3MoYSkgKiByYWRpdXMsIGN5ICsgTWF0aC5zaW4oYSkgKiByYWRpdXMpKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgYSA9IE1hdGguUEkgLSBhbHBoYSArICgyICogYWxwaGEgKiBpKSAvIHN0ZXBzO1xuICAgICAgcHRzLnB1c2gobmV3IFBoYXNlci5NYXRoLlZlY3RvcjIocmlnaHRYICsgTWF0aC5jb3MoYSkgKiByYWRpdXMsIGN5ICsgTWF0aC5zaW4oYSkgKiByYWRpdXMpKTtcbiAgICB9XG5cbiAgICBnZnguZmlsbFN0eWxlKGZpbGxDb2xvciwgZmlsbEFscGhhKTtcbiAgICBnZnguZmlsbFBvaW50cyhwdHMsIHRydWUpO1xuICAgIGdmeC5saW5lU3R5bGUobGluZVdpZHRoLCBzdHJva2VDb2xvciwgMC45NSk7XG4gICAgZ2Z4LnN0cm9rZVBvaW50cyhwdHMsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbG90UG9zaXRpb24oc2xvdEluZGV4OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHNoaWZ0ID0gU0hJRlRTW3RoaXMuZGF5SW5kZXhdO1xuICAgIGNvbnN0IGNvdW50ID0gc2hpZnQubWF4UXVldWU7XG4gICAgY29uc3QgeyBjYXJkVywgdHJheVkgfSA9IHRoaXMubWV0cmljcztcbiAgICBjb25zdCBnYXAgPSBNYXRoLm1pbigxOCwgTWF0aC5tYXgoOCwgKHRoaXMuc2NhbGUud2lkdGggLSBjb3VudCAqIGNhcmRXKSAvIChjb3VudCArIDIpKSk7XG4gICAgY29uc3QgdG90YWxXID0gY291bnQgKiBjYXJkVyArIChjb3VudCAtIDEpICogZ2FwO1xuICAgIGNvbnN0IHN0YXJ0WCA9ICh0aGlzLnNjYWxlLndpZHRoIC0gdG90YWxXKSAvIDIgKyBjYXJkVyAvIDI7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHN0YXJ0WCArIHNsb3RJbmRleCAqIChjYXJkVyArIGdhcCksXG4gICAgICB5OiB0cmF5WSArIDgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdyA8IDg2MCB8fCBoIDwgNTAwO1xuICAgIGNvbnN0IGh1ZEggPSBpc0NvbXBhY3QgPyA0NiA6IDU0O1xuICAgIGNvbnN0IHRyYXlIID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5DbGFtcChoICogMC4yNywgaXNDb21wYWN0ID8gMTEyIDogMTQ4LCAxODYpKTtcbiAgICBjb25zdCB0cmF5WSA9IGggLSB0cmF5SCAvIDIgLSA4O1xuXG4gICAgLy8gRml0IHR3byBvdmVybGFwcGluZyBjaXJjbGVzIGluc2lkZSBhdmFpbGFibGUgbWlkZGxlIGFyZWFcbiAgICBjb25zdCBhdmFpbEggPSBoIC0gaHVkSCAtIHRyYXlIIC0gMjg7XG4gICAgY29uc3QgYXZhaWxXID0gdyAtIDM2O1xuICAgIGNvbnN0IG1heFJCeUggPSBhdmFpbEggKiAwLjQ2O1xuICAgIGNvbnN0IG1heFJCeVcgPSBhdmFpbFcgLyAzLjQ1O1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWF4KDcyLCBNYXRoLm1pbihtYXhSQnlILCBtYXhSQnlXLCAyMDUpKTtcbiAgICBjb25zdCBvZmZzZXQgPSByYWRpdXMgKiAoaXNDb21wYWN0ID8gMC42OCA6IDAuNjIpO1xuICAgIGNvbnN0IGN4ID0gdyAvIDI7XG4gICAgY29uc3QgY3kgPSBodWRIICsgYXZhaWxIIC8gMiArIDg7XG5cbiAgICBjb25zdCBjYXJkVyA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAoKHcgLSA1NikgLyA0LjI1LCAxMzAsIDIxMikpO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5yb3VuZChNYXRoLm1pbih0cmF5SCAtIDI4LCBjYXJkVyAqIDAuNzIpKTtcblxuICAgIHRoaXMubWV0cmljcyA9IHtcbiAgICAgIGN4LFxuICAgICAgY3ksXG4gICAgICByYWRpdXMsXG4gICAgICBvZmZzZXQsXG4gICAgICBsZWZ0WDogY3ggLSBvZmZzZXQsXG4gICAgICByaWdodFg6IGN4ICsgb2Zmc2V0LFxuICAgICAgdHJheVksXG4gICAgICB0cmF5SCxcbiAgICAgIGNhcmRXLFxuICAgICAgY2FyZEgsXG4gICAgICBodWRILFxuICAgICAgaXNDb21wYWN0LFxuICAgIH07XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmRlc2tCZy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuICAgIHRoaXMuZGVza1NoYWRlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcblxuICAgIC8vIERyYXcgVmVubiBDb25zb2xlXG4gICAgdGhpcy52ZW5uR2Z4LmNsZWFyKCk7XG4gICAgLy8gU3VidGxlIG91dGVyIGJsdWVwcmludCBjYWxpYnJhdGlvbiByaW5nXG4gICAgdGhpcy52ZW5uR2Z4LmxpbmVTdHlsZSgxLCAweDVjYTRlNiwgMC4yNSk7XG4gICAgdGhpcy52ZW5uR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLm1ldHJpY3MubGVmdFgsIGN5LCByYWRpdXMgKyAxMik7XG4gICAgdGhpcy52ZW5uR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLm1ldHJpY3MucmlnaHRYLCBjeSwgcmFkaXVzICsgMTIpO1xuXG4gICAgLy8gTGVmdCBGZWRlcmFsIGNpcmNsZVxuICAgIHRoaXMudmVubkdmeC5maWxsU3R5bGUoQ09MT1JfTkFWWV9GSUxMLCAwLjg0KTtcbiAgICB0aGlzLnZlbm5HZnguZmlsbENpcmNsZSh0aGlzLm1ldHJpY3MubGVmdFgsIGN5LCByYWRpdXMpO1xuICAgIHRoaXMudmVubkdmeC5saW5lU3R5bGUoMywgQ09MT1JfTkFWWV9TVFJPS0UsIDAuOTIpO1xuICAgIHRoaXMudmVubkdmeC5zdHJva2VDaXJjbGUodGhpcy5tZXRyaWNzLmxlZnRYLCBjeSwgcmFkaXVzKTtcbiAgICB0aGlzLnZlbm5HZngubGluZVN0eWxlKDEuNSwgMHhkOWI0NWEsIDAuNTUpO1xuICAgIHRoaXMudmVubkdmeC5zdHJva2VDaXJjbGUodGhpcy5tZXRyaWNzLmxlZnRYLCBjeSwgcmFkaXVzIC0gNyk7XG5cbiAgICAvLyBSaWdodCBTdGF0ZSBjaXJjbGVcbiAgICB0aGlzLnZlbm5HZnguZmlsbFN0eWxlKENPTE9SX0NSSU1TT05fRklMTCwgMC44NCk7XG4gICAgdGhpcy52ZW5uR2Z4LmZpbGxDaXJjbGUodGhpcy5tZXRyaWNzLnJpZ2h0WCwgY3ksIHJhZGl1cyk7XG4gICAgdGhpcy52ZW5uR2Z4LmxpbmVTdHlsZSgzLCBDT0xPUl9DUklNU09OX1NUUk9LRSwgMC45Mik7XG4gICAgdGhpcy52ZW5uR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLm1ldHJpY3MucmlnaHRYLCBjeSwgcmFkaXVzKTtcbiAgICB0aGlzLnZlbm5HZngubGluZVN0eWxlKDEuNSwgMHhkOWI0NWEsIDAuNTUpO1xuICAgIHRoaXMudmVubkdmeC5zdHJva2VDaXJjbGUodGhpcy5tZXRyaWNzLnJpZ2h0WCwgY3ksIHJhZGl1cyAtIDcpO1xuXG4gICAgLy8gQ2VudGVyIENvbmN1cnJlbnQgbGVuc1xuICAgIHRoaXMuZHJhd0ludGVyc2VjdGlvbkxlbnModGhpcy52ZW5uR2Z4LCBDT0xPUl9HT0xEX0ZJTEwsIDAuODgsIENPTE9SX0dPTERfU1RST0tFLCAzKTtcblxuICAgIC8vIFBvc2l0aW9uIHNlYWxzICYgbGFiZWxzIGNsZWFubHkgd2l0aG91dCBvdmVybGFwIG9uIGNvbXBhY3Qgc2NyZWVuc1xuICAgIGNvbnN0IGZlZENlbnRlclggPSB0aGlzLm1ldHJpY3MubGVmdFggLSBvZmZzZXQgKiAoaXNDb21wYWN0ID8gMC41NCA6IDAuNDIpO1xuICAgIGNvbnN0IHN0YXRlQ2VudGVyWCA9IHRoaXMubWV0cmljcy5yaWdodFggKyBvZmZzZXQgKiAoaXNDb21wYWN0ID8gMC41NCA6IDAuNDIpO1xuICAgIGNvbnN0IHNlYWxTaXplID0gTWF0aC5taW4ocmFkaXVzICogKGlzQ29tcGFjdCA/IDAuNDAgOiAwLjQ0KSwgNzgpO1xuXG4gICAgdGhpcy5zZWFsRmVkZXJhbC5zZXRQb3NpdGlvbihmZWRDZW50ZXJYLCBjeSAtIHJhZGl1cyAqIDAuMjYpLnNldERpc3BsYXlTaXplKHNlYWxTaXplLCBzZWFsU2l6ZSk7XG4gICAgdGhpcy56b25lVGV4dEZlZGVyYWxcbiAgICAgIC5zZXRUZXh0KGlzQ29tcGFjdCA/ICdGRURFUkFMJyA6ICdGRURFUkFMIE9OTFknKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcyMHB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihmZWRDZW50ZXJYLCBjeSArIHJhZGl1cyAqIDAuMjIpO1xuICAgIHRoaXMuem9uZVN1YkZlZGVyYWxcbiAgICAgIC5zZXRUZXh0KGlzQ29tcGFjdCA/ICdFbnVtZXJhdGVkXFxuWzFdIFN1cHJlbWFjeScgOiAnRW51bWVyYXRlZCBcdTAwQjcgQXJ0LiBJLCBTZWMuIDhcXG5bMV0gXHUwMEI3IFN1cHJlbWFjeSBBdXRob3JpdHknKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICc4cHgnIDogJzEycHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGZlZENlbnRlclgsIGN5ICsgcmFkaXVzICogMC40OCk7XG5cbiAgICB0aGlzLnNlYWxTdGF0ZS5zZXRQb3NpdGlvbihzdGF0ZUNlbnRlclgsIGN5IC0gcmFkaXVzICogMC4yNikuc2V0RGlzcGxheVNpemUoc2VhbFNpemUsIHNlYWxTaXplKTtcbiAgICB0aGlzLnpvbmVUZXh0U3RhdGVcbiAgICAgIC5zZXRUZXh0KGlzQ29tcGFjdCA/ICdTVEFURScgOiAnU1RBVEUgT05MWScpXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzIwcHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHN0YXRlQ2VudGVyWCwgY3kgKyByYWRpdXMgKiAwLjIyKTtcbiAgICB0aGlzLnpvbmVTdWJTdGF0ZVxuICAgICAgLnNldFRleHQoaXNDb21wYWN0ID8gJzEwdGggQW1lbmQuXFxuWzNdIFJlc2VydmVkJyA6ICdSZXNlcnZlZCBcdTAwQjcgMTB0aCBBbWVuZG1lbnRcXG5bM10gXHUwMEI3IExvY2FsICYgU3RhdGUgUG93ZXJzJylcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnOHB4JyA6ICcxMnB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihzdGF0ZUNlbnRlclgsIGN5ICsgcmFkaXVzICogMC40OCk7XG5cbiAgICB0aGlzLnNlYWxDb25jdXJyZW50XG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gcmFkaXVzICogMC4yNilcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShzZWFsU2l6ZSAqIDAuODgsIHNlYWxTaXplICogMC44OCk7XG4gICAgdGhpcy56b25lVGV4dENvbmN1cnJlbnRcbiAgICAgIC5zZXRUZXh0KGlzQ29tcGFjdCA/ICdTSEFSRUQnIDogJ0NPTkNVUlJFTlQnKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxN3B4JylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3kgKyByYWRpdXMgKiAwLjIwKTtcbiAgICB0aGlzLnpvbmVTdWJDb25jdXJyZW50XG4gICAgICAuc2V0VGV4dChpc0NvbXBhY3QgPyAnQ29uY3VycmVudFxcblsyXScgOiAnU2hhcmVkIFBvd2Vyc1xcblsyXSBcdTAwQjcgQm90aCcpXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzhweCcgOiAnMTFweCcpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5ICsgcmFkaXVzICogMC40Nik7XG5cbiAgICAvLyBEcmF3IEluY29taW5nIERpc3BhdGNoIFRyYXlcbiAgICB0aGlzLnRyYXlHZnguY2xlYXIoKTtcbiAgICBjb25zdCB0cmF5VG9wID0gaCAtIHRyYXlIIC0gMTI7XG4gICAgdGhpcy50cmF5R2Z4LmZpbGxTdHlsZSgweDA3MTUyOSwgMC45KTtcbiAgICB0aGlzLnRyYXlHZnguZmlsbFJvdW5kZWRSZWN0KDE0LCB0cmF5VG9wLCB3IC0gMjgsIHRyYXlIICsgNCwgMTIpO1xuICAgIHRoaXMudHJheUdmeC5saW5lU3R5bGUoMS44LCAweDU2OTZkNCwgMC43Mik7XG4gICAgdGhpcy50cmF5R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KDE0LCB0cmF5VG9wLCB3IC0gMjgsIHRyYXlIICsgNCwgMTIpO1xuXG4gICAgdGhpcy50cmF5TGFiZWxcbiAgICAgIC5zZXRUZXh0KFxuICAgICAgICB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICAgID8gJ0lOQ09NSU5HIERJU1BBVENIIERPQ0tFVCBcdTIwMTQgRFJBRyBPUiBUQVAgRU5WRUxPUEUsIFRIRU4gVEFQIFpPTkUnXG4gICAgICAgICAgOiAnSU5DT01JTkcgRElTUEFUQ0ggRE9DS0VUIFx1MjAxNCBEUkFHIFRPIFZFTk4gWk9ORSBPUiBQUkVTUyBbMV0gRkVEIFx1MDBCNyBbMl0gQ09OQ1VSUkVOVCBcdTAwQjcgWzNdIFNUQVRFJyxcbiAgICAgIClcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpXG4gICAgICAuc2V0UG9zaXRpb24odyAvIDIsIHRyYXlUb3AgKyAxMyk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIEhVRFxuICAgIHRoaXMuaHVkQmcuc2V0U2l6ZSh3LCBodWRIKTtcbiAgICBjb25zdCBydWxlID0gdGhpcy5odWRDb250YWluZXIuZ2V0QnlOYW1lKCdodWRSdWxlJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZSB8IG51bGw7XG4gICAgaWYgKHJ1bGUpIHtcbiAgICAgIHJ1bGUuc2V0UG9zaXRpb24oMCwgaHVkSCAtIDIpLnNldFNpemUodywgMik7XG4gICAgfVxuICAgIGNvbnN0IGxlZnRTYWZlID0gdyA8IDkwMCA/IDU0IDogMTg7XG4gICAgY29uc3QgbWlkWSA9IGh1ZEggLyAyO1xuICAgIHRoaXMuaHVkRGF5VGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTdweCcpLnNldFBvc2l0aW9uKGxlZnRTYWZlLCBtaWRZKTtcbiAgICB0aGlzLmh1ZFF1b3RhVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpLnNldFBvc2l0aW9uKHcgKiAwLjM0LCBtaWRZKTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpLnNldFBvc2l0aW9uKHcgKiAwLjQ4LCBtaWRZKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKS5zZXRQb3NpdGlvbih3ICogMC42MCwgbWlkWSk7XG4gICAgdGhpcy5odWRMaXZlc0xhYmVsLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4Jykuc2V0UG9zaXRpb24odyAqIDAuNzM1LCBtaWRZKTtcbiAgICB0aGlzLmh1ZFRpbWVyVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTRweCcgOiAnMTdweCcpLnNldFBvc2l0aW9uKHcgLSA3MiwgbWlkWSk7XG4gICAgdGhpcy5tdXRlQnRuQmcuc2V0UG9zaXRpb24odyAtIDM0LCBtaWRZKTtcbiAgICB0aGlzLm11dGVCdG5UZXh0LnNldFBvc2l0aW9uKHcgLSAzNCwgbWlkWSk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSBlbnZlbG9wZXMgaW4gcXVldWVcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5xdWV1ZSkge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRTbG90UG9zaXRpb24oaXRlbS5zbG90SW5kZXgpO1xuICAgICAgaXRlbS5ob21lWCA9IHBvcy54O1xuICAgICAgaXRlbS5ob21lWSA9IHBvcy55O1xuICAgICAgaWYgKCFpdGVtLmlzRHJhZ2dpbmcpIHtcbiAgICAgICAgaXRlbS5jb250YWluZXIuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMuZHJhd1pvbmVIaWdobGlnaHQoKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZWJ1aWxkVGl0bGVPdmVybGF5Q29udGVudCh3LCBoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuc2hvd1N1bW1hcnlPdmVybGF5KHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScpO1xuICAgIH1cbiAgICBpZiAodGhpcy5sb2Nrb3V0UmVtYWluaW5nID4gMCkge1xuICAgICAgdGhpcy5sb2Nrb3V0Q29udGFpbmVyLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMik7XG4gICAgICB0aGlzLmxvY2tvdXREaW0uc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzaGlmdCA9IFNISUZUU1t0aGlzLmRheUluZGV4XTtcbiAgICB0aGlzLmh1ZERheVRleHQuc2V0VGV4dCh0aGlzLm1ldHJpY3M/LmlzQ29tcGFjdCA/IGBEQVkgJHtzaGlmdC5kYXl9YCA6IHNoaWZ0Lm5hbWUudG9VcHBlckNhc2UoKSk7XG4gICAgdGhpcy5odWRRdW90YVRleHQuc2V0VGV4dChgUVVPVEEgJHt0aGlzLnNvcnRlZENvdW50fS8ke3NoaWZ0LnF1b3RhfWApO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFRleHQoYFNDT1JFICR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0VGV4dChgU1RSRUFLIHgke3RoaXMuc3RyZWFrfWApO1xuXG4gICAgY29uc3QgbWlucyA9IE1hdGguZmxvb3IodGhpcy50aW1lUmVtYWluaW5nIC8gNjApO1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLmZsb29yKHRoaXMudGltZVJlbWFpbmluZyAlIDYwKTtcbiAgICBjb25zdCB0aW1lU3RyID0gYCR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICB0aGlzLmh1ZFRpbWVyVGV4dFxuICAgICAgLnNldFRleHQodGltZVN0cilcbiAgICAgIC5zZXRDb2xvcih0aGlzLnRpbWVSZW1haW5pbmcgPD0gMTUgPyAnI2ZmN2E4YScgOiAnI2ZmZmZmZicpO1xuXG4gICAgLy8gSW50ZWdyaXR5IHBpcHNcbiAgICB0aGlzLmh1ZExpdmVzR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgbWlkWSA9IHRoaXMubWV0cmljcy5odWRIIC8gMjtcbiAgICBjb25zdCBzdGFydFggPSB3ICogMC43NTU7XG4gICAgY29uc3QgcGlwUiA9IHRoaXMubWV0cmljcy5pc0NvbXBhY3QgPyA1IDogNjtcbiAgICBjb25zdCBwaXBHYXAgPSBwaXBSICogMi43O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5tYXhMaXZlczsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IHN0YXJ0WCArIGkgKiBwaXBHYXA7XG4gICAgICBjb25zdCBhbGl2ZSA9IGkgPCB0aGlzLmxpdmVzO1xuICAgICAgdGhpcy5odWRMaXZlc0dmeC5maWxsU3R5bGUoYWxpdmUgPyAweGYyYzk1YyA6IDB4M2IxYjI2LCAxKTtcbiAgICAgIHRoaXMuaHVkTGl2ZXNHZnguZmlsbENpcmNsZShweCwgbWlkWSwgcGlwUik7XG4gICAgICB0aGlzLmh1ZExpdmVzR2Z4LmxpbmVTdHlsZSgxLjUsIGFsaXZlID8gMHhmZmYyYzIgOiAweDhmM2E0ZCwgMC45KTtcbiAgICAgIHRoaXMuaHVkTGl2ZXNHZnguc3Ryb2tlQ2lyY2xlKHB4LCBtaWRZLCBwaXBSKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzaGlmdCA9IFNISUZUU1t0aGlzLmRheUluZGV4XTtcbiAgICBjb25zdCBhY2MgPSB0aGlzLnRvdGFsQXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5zb3J0ZWRDb3VudCAvIHRoaXMudG90YWxBdHRlbXB0cykgKiAxMDApIDogMTAwO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgZGF5OiBzaGlmdC5kYXksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiB0aGlzLm1heExpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHNvcnRlZENvdW50OiB0aGlzLnNvcnRlZENvdW50LFxuICAgICAgcXVvdGE6IHNoaWZ0LnF1b3RhLFxuICAgICAgdG90YWxBdHRlbXB0czogdGhpcy50b3RhbEF0dGVtcHRzLFxuICAgICAgYWNjdXJhY3k6IGFjYyxcbiAgICAgIHRpbWVSZW1haW5pbmc6IE1hdGgucm91bmQodGhpcy50aW1lUmVtYWluaW5nICogMTApIC8gMTAsXG4gICAgICBsb2NrZWRPdXQ6IHRoaXMubG9ja291dFJlbWFpbmluZyA+IDAsXG4gICAgICBsb2Nrb3V0UmVtYWluaW5nOiBNYXRoLnJvdW5kKHRoaXMubG9ja291dFJlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgcXVldWVDb3VudDogdGhpcy5xdWV1ZS5sZW5ndGgsXG4gICAgICBzZWxlY3RlZENhcmRJZDogdGhpcy5zZWxlY3RlZEl0ZW0/LmNhcmQuaWQgPz8gbnVsbCxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclgpLCB5OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oc3RlcER0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlKCk6IHZvaWQge1xuICAgICAgICBzY2VuZS5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2NlbmUucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRTaGlmdChkYXk/OiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgc2NlbmUuc3RhcnRTaGlmdChkYXkgPz8gMSk7XG4gICAgICB9LFxuICAgICAgc29ydFNlbGVjdGVkT3JGaXJzdCh6b25lOiBKdXJpc2RpY3Rpb24pOiBib29sZWFuIHtcbiAgICAgICAgaWYgKHNjZW5lLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNjZW5lLmxvY2tvdXRSZW1haW5pbmcgPiAwKSByZXR1cm4gZmFsc2U7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHNjZW5lLnNlbGVjdGVkSXRlbSA/PyBzY2VuZS5xdWV1ZVswXTtcbiAgICAgICAgaWYgKCF0YXJnZXQpIHJldHVybiBmYWxzZTtcbiAgICAgICAgY29uc3QgcHQgPSBzY2VuZS5nZXRab25lQ2VudGVyKHpvbmUpO1xuICAgICAgICBzY2VuZS5yb3V0ZUVudmVsb3BlKHRhcmdldCwgem9uZSwgcHQueCwgcHQueSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZGlzcGF0Y2gubXAzJyxcbiAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHN1cHJlbWFjeTogJ2Fzc2V0cy9hdWRpby9zZnhfc3VwcmVtYWN5LndhdicsXG4gIGluanVuY3Rpb246ICdhc3NldHMvYXVkaW8vc2Z4X2luanVuY3Rpb24ud2F2JyxcbiAgbG9ja291dDogJ2Fzc2V0cy9hdWRpby9zZnhfbG9ja291dC53YXYnLFxuICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxuICBzaGlmdF9jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfc2hpZnRfY29tcGxldGUud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgRGlzcGF0Y2hBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmZWRlcmFsaXNtX2Rpc3BhdGNoX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdEFuZFVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLm1nci5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMuc3RhcnRCZ20oKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTZngoa2V5OiBrZXlvZiB0eXBlb2YgVFJBQ0tTLCByYXRlID0gMSwgaml0dGVyID0gMC4wMyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgeyByYXRlLCBqaXR0ZXIgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiB0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFBvbGljeUNhcmQsIFNoaWZ0Q29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0hJRlRTOiBTaGlmdENvbmZpZ1tdID0gW1xuICB7XG4gICAgZGF5OiAxLFxuICAgIG5hbWU6ICdEYXkgMTogTW9ybmluZyBEb2NrZXQnLFxuICAgIHN1YnRpdGxlOiAnQ29yZSBFbnVtZXJhdGVkLCBSZXNlcnZlZCAmIENvbmN1cnJlbnQgUG93ZXJzJyxcbiAgICBxdW90YTogOCxcbiAgICB0aW1lTGltaXRTZWM6IDk1LFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuNixcbiAgICBtYXhRdWV1ZTogNCxcbiAgICBzdXByZW1hY3lDaGFuY2U6IDAuMTYsXG4gICAgbWF4VGllcjogMixcbiAgfSxcbiAge1xuICAgIGRheTogMixcbiAgICBuYW1lOiAnRGF5IDI6IENvbW1lcmNlICYgQ291cnRzJyxcbiAgICBzdWJ0aXRsZTogJ0ludGVyc3RhdGUgUnVsaW5ncyAmIFN1cHJlbWFjeSBDaGFsbGVuZ2VzJyxcbiAgICBxdW90YTogMTAsXG4gICAgdGltZUxpbWl0U2VjOiAxMDAsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMy4xLFxuICAgIG1heFF1ZXVlOiA0LFxuICAgIHN1cHJlbWFjeUNoYW5jZTogMC4yOCxcbiAgICBtYXhUaWVyOiAzLFxuICB9LFxuICB7XG4gICAgZGF5OiAzLFxuICAgIG5hbWU6ICdEYXkgMzogQ29uc3RpdHV0aW9uYWwgQ3Jpc2lzJyxcbiAgICBzdWJ0aXRsZTogJ0hpZ2gtVm9sdW1lIERvY2tldCAmIFN1cHJlbWFjeSBBdWRpdHMnLFxuICAgIHF1b3RhOiAxMixcbiAgICB0aW1lTGltaXRTZWM6IDEwNSxcbiAgICBzcGF3bkludGVydmFsU2VjOiAyLjcsXG4gICAgbWF4UXVldWU6IDQsXG4gICAgc3VwcmVtYWN5Q2hhbmNlOiAwLjM2LFxuICAgIG1heFRpZXI6IDMsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUE9MSUNZX0RFQ0s6IFBvbGljeUNhcmRbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IEZFREVSQUwgT05MWSAoRW51bWVyYXRlZCAvIERlbGVnYXRlZCkgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2ZlZF9wYXNzcG9ydHMnLFxuICAgIGRvY2tldDogJ0RPQy0xMDEnLFxuICAgIHRpdGxlOiAnSXNzdWUgVS5TLiBQYXNzcG9ydHMnLFxuICAgIGRldGFpbDogJ0F1dGhvcml6ZSBpbnRlcm5hdGlvbmFsIHRyYXZlbCBkb2N1bWVudHMnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSAmIElJIFx1MjAxNCBGb3JlaWduIEFmZmFpcnMnLFxuICAgIGV4cGxhbmF0aW9uOiAnRW51bWVyYXRlZCBGZWRlcmFsIFBvd2VyOiBPbmx5IHRoZSBuYXRpb25hbCBnb3Zlcm5tZW50IG1hbmFnZXMgZm9yZWlnbiByZWxhdGlvbnMgYW5kIGlzc3VlcyBVLlMuIHBhc3Nwb3J0cy4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZlZF9jdXJyZW5jeScsXG4gICAgZG9ja2V0OiAnRE9DLTEwMicsXG4gICAgdGl0bGU6ICdDb2luICYgUHJpbnQgQ3VycmVuY3knLFxuICAgIGRldGFpbDogJ01pbnQgbmF0aW9uYWwgY29pbmFnZSBhbmQgc2V0IG1vbmV0YXJ5IHZhbHVlJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2ZlZGVyYWwnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnQuIEksIFNlYy4gOCwgQ2wuIDUnLFxuICAgIGV4cGxhbmF0aW9uOiAnRW51bWVyYXRlZCBGZWRlcmFsIFBvd2VyOiBBcnRpY2xlIEksIFNlY3Rpb24gOCBncmFudHMgQ29uZ3Jlc3MgZXhjbHVzaXZlIHBvd2VyIHRvIGNvaW4gbW9uZXkgYW5kIHJlZ3VsYXRlIGl0cyB2YWx1ZS4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZlZF93YXInLFxuICAgIGRvY2tldDogJ0RPQy0xMDMnLFxuICAgIHRpdGxlOiAnRGVjbGFyZSBXYXInLFxuICAgIGRldGFpbDogJ0F1dGhvcml6ZSBuYXRpb25hbCBtaWxpdGFyeSBjb25mbGljdCBhYnJvYWQnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSwgU2VjLiA4LCBDbC4gMTEnLFxuICAgIGV4cGxhbmF0aW9uOiAnRW51bWVyYXRlZCBGZWRlcmFsIFBvd2VyOiBPbmx5IENvbmdyZXNzIGhhcyB0aGUgY29uc3RpdHV0aW9uYWwgYXV0aG9yaXR5IHRvIGRlY2xhcmUgd2FyLicsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmVkX2ludGVyc3RhdGUnLFxuICAgIGRvY2tldDogJ0RPQy0xMDQnLFxuICAgIHRpdGxlOiAnUmVndWxhdGUgSW50ZXJzdGF0ZSBDb21tZXJjZScsXG4gICAgZGV0YWlsOiAnU2V0IHRyYWRlIHJ1bGVzIGFjcm9zcyBzdGF0ZSBib3JkZXJzJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2ZlZGVyYWwnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnQuIEksIFNlYy4gOCBcdTIwMTQgQ29tbWVyY2UgQ2xhdXNlJyxcbiAgICBleHBsYW5hdGlvbjogJ0VudW1lcmF0ZWQgRmVkZXJhbCBQb3dlcjogVGhlIENvbW1lcmNlIENsYXVzZSBhc3NpZ25zIGNyb3NzLWJvcmRlciBpbnRlcnN0YXRlIHRyYWRlIHJlZ3VsYXRpb24gdG8gQ29uZ3Jlc3MuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZWRfdHJlYXRpZXMnLFxuICAgIGRvY2tldDogJ0RPQy0xMDUnLFxuICAgIHRpdGxlOiAnTmVnb3RpYXRlIEZvcmVpZ24gVHJlYXRpZXMnLFxuICAgIGRldGFpbDogJ1NpZ24gZGlwbG9tYXRpYyBwYWN0cyB3aXRoIG90aGVyIG5hdGlvbnMnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSUksIFNlYy4gMiBcdTIwMTQgVHJlYXR5IFBvd2VyJyxcbiAgICBleHBsYW5hdGlvbjogJ0VudW1lcmF0ZWQgRmVkZXJhbCBQb3dlcjogTWFraW5nIHRyZWF0aWVzIHdpdGggZm9yZWlnbiBuYXRpb25zIGlzIGV4Y2x1c2l2ZWx5IGEgZmVkZXJhbCBwb3dlci4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZlZF9taWxpdGFyeScsXG4gICAgZG9ja2V0OiAnRE9DLTEwNicsXG4gICAgdGl0bGU6ICdNYWludGFpbiBBcm15ICYgTmF2eScsXG4gICAgZGV0YWlsOiAnRnVuZCBhbmQgY29tbWFuZCBuYXRpb25hbCBhcm1lZCBmb3JjZXMnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSwgU2VjLiA4LCBDbC4gMTJcdTIwMTMxMycsXG4gICAgZXhwbGFuYXRpb246ICdFbnVtZXJhdGVkIEZlZGVyYWwgUG93ZXI6IFJhaXNpbmcgYW5kIHN1cHBvcnRpbmcgbmF0aW9uYWwgYXJtZWQgZm9yY2VzIGJlbG9uZ3Mgc29sZWx5IHRvIHRoZSBmZWRlcmFsIGdvdmVybm1lbnQuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZWRfcG9zdGFsJyxcbiAgICBkb2NrZXQ6ICdET0MtMTA3JyxcbiAgICB0aXRsZTogJ09wZXJhdGUgUG9zdGFsIFNlcnZpY2UnLFxuICAgIGRldGFpbDogJ0VzdGFibGlzaCBuYXRpb25hbCBwb3N0IG9mZmljZXMgYW5kIG1haWwgcm91dGVzJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2ZlZGVyYWwnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnQuIEksIFNlYy4gOCwgQ2wuIDcnLFxuICAgIGV4cGxhbmF0aW9uOiAnRW51bWVyYXRlZCBGZWRlcmFsIFBvd2VyOiBDb25ncmVzcyBpcyBleHBsaWNpdGx5IGVtcG93ZXJlZCB0byBlc3RhYmxpc2ggcG9zdCBvZmZpY2VzIGFuZCBwb3N0IHJvYWRzLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnZmVkX3BhdGVudHMnLFxuICAgIGRvY2tldDogJ0RPQy0xMDgnLFxuICAgIHRpdGxlOiAnR3JhbnQgUGF0ZW50cyAmIENvcHlyaWdodHMnLFxuICAgIGRldGFpbDogJ1Byb3RlY3QgaW52ZW50b3JzIGFuZCBhdXRob3JzIG5hdGlvbndpZGUnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSwgU2VjLiA4LCBDbC4gOCcsXG4gICAgZXhwbGFuYXRpb246ICdFbnVtZXJhdGVkIEZlZGVyYWwgUG93ZXI6IEZlZGVyYWwgY29weXJpZ2h0IGFuZCBwYXRlbnQgbGF3IGlzIGVudW1lcmF0ZWQgaW4gQXJ0aWNsZSBJLCBTZWN0aW9uIDguJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZWRfaW1taWdyYXRpb24nLFxuICAgIGRvY2tldDogJ0RPQy0xMDknLFxuICAgIHRpdGxlOiAnU2V0IE5hdHVyYWxpemF0aW9uIFJ1bGVzJyxcbiAgICBkZXRhaWw6ICdFc3RhYmxpc2ggdW5pZm9ybSBjaXRpemVuc2hpcCByZXF1aXJlbWVudHMnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSwgU2VjLiA4LCBDbC4gNCcsXG4gICAgZXhwbGFuYXRpb246ICdFbnVtZXJhdGVkIEZlZGVyYWwgUG93ZXI6IE9ubHkgQ29uZ3Jlc3MgY2FuIGVzdGFibGlzaCBhIHVuaWZvcm0gcnVsZSBvZiBuYXR1cmFsaXphdGlvbiBhbmQgaW1taWdyYXRpb24uJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZWRfYmFua3J1cHRjeScsXG4gICAgZG9ja2V0OiAnRE9DLTExMCcsXG4gICAgdGl0bGU6ICdVbmlmb3JtIEJhbmtydXB0Y3kgTGF3cycsXG4gICAgZGV0YWlsOiAnU2V0IG5hdGlvbmFsIGRlYnQtcmVvcmdhbml6YXRpb24gc3RhdHV0ZXMnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gSSwgU2VjLiA4LCBDbC4gNCcsXG4gICAgZXhwbGFuYXRpb246ICdFbnVtZXJhdGVkIEZlZGVyYWwgUG93ZXI6IEFydGljbGUgSSwgU2VjdGlvbiA4IGRpcmVjdHMgQ29uZ3Jlc3MgdG8gZXN0YWJsaXNoIHVuaWZvcm0gYmFua3J1cHRjeSBsYXdzLicsXG4gICAgdGllcjogMyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT0gU1RBVEUgT05MWSAoUmVzZXJ2ZWQgXHUyMDE0IDEwdGggQW1lbmRtZW50KSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc3Rfc2Nob29scycsXG4gICAgZG9ja2V0OiAnRE9DLTIwMScsXG4gICAgdGl0bGU6ICdTZXQgTG9jYWwgU2Nob29sIENhbGVuZGFycycsXG4gICAgZGV0YWlsOiAnU2NoZWR1bGUgcHVibGljIHNjaG9vbCB0ZXJtcyBhbmQgY3VycmljdWxhJyxcbiAgICBjb3JyZWN0Wm9uZTogJ3N0YXRlJyxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnMTB0aCBBbWVuZG1lbnQgXHUyMDE0IFJlc2VydmVkIFBvd2VyJyxcbiAgICBleHBsYW5hdGlvbjogJzEwdGggQW1lbmRtZW50OiBQdWJsaWMgZWR1Y2F0aW9uIGFuZCBzY2hvb2wgY2FsZW5kYXJzIGFyZSByZXNlcnZlZCB0byB0aGUgU3RhdGVzIGFuZCBsb2NhbCBkaXN0cmljdHMuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdF9kcml2ZXJzJyxcbiAgICBkb2NrZXQ6ICdET0MtMjAyJyxcbiAgICB0aXRsZTogJ0lzc3VlIERyaXZlclx1MjAxOXMgTGljZW5zZXMnLFxuICAgIGRldGFpbDogJ1Rlc3QgbW90b3Jpc3RzIGFuZCBncmFudCBkcml2aW5nIHBlcm1pdHMnLFxuICAgIGNvcnJlY3Rab25lOiAnc3RhdGUnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICcxMHRoIEFtZW5kbWVudCBcdTIwMTQgUmVzZXJ2ZWQgUG93ZXInLFxuICAgIGV4cGxhbmF0aW9uOiAnMTB0aCBBbWVuZG1lbnQ6IExpY2Vuc2luZyBkcml2ZXJzIGlzIGEgY2xhc3NpYyBwb3dlciByZXNlcnZlZCB0byB0aGUgU3RhdGVzLicsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RfZWxlY3Rpb25zJyxcbiAgICBkb2NrZXQ6ICdET0MtMjAzJyxcbiAgICB0aXRsZTogJ0NvbmR1Y3QgTG9jYWwgRWxlY3Rpb25zJyxcbiAgICBkZXRhaWw6ICdSdW4gcG9sbGluZyBwbGFjZXMgYW5kIGNlcnRpZnkgYmFsbG90cycsXG4gICAgY29ycmVjdFpvbmU6ICdzdGF0ZScsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJzEwdGggQW1lbmRtZW50ICYgQXJ0LiBJLCBTZWMuIDQnLFxuICAgIGV4cGxhbmF0aW9uOiAnUmVzZXJ2ZWQgU3RhdGUgUG93ZXI6IFN0YXRlcyBhZG1pbmlzdGVyIHBvbGxpbmcgc3RhdGlvbnMgYW5kIGNvbmR1Y3QgbG9jYWwgYW5kIHN0YXRlIGVsZWN0aW9ucy4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0X2xvY2FsX2dvdicsXG4gICAgZG9ja2V0OiAnRE9DLTIwNCcsXG4gICAgdGl0bGU6ICdDcmVhdGUgQ2l0eSBHb3Zlcm5tZW50cycsXG4gICAgZGV0YWlsOiAnQ2hhcnRlciBtdW5pY2lwYWxpdGllcyBhbmQgY291bnR5IGJvYXJkcycsXG4gICAgY29ycmVjdFpvbmU6ICdzdGF0ZScsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJzEwdGggQW1lbmRtZW50IFx1MjAxNCBSZXNlcnZlZCBQb3dlcicsXG4gICAgZXhwbGFuYXRpb246ICcxMHRoIEFtZW5kbWVudDogRXN0YWJsaXNoaW5nIGxvY2FsIGNpdHkgYW5kIGNvdW50eSBnb3Zlcm5tZW50cyBpcyByZXNlcnZlZCBleGNsdXNpdmVseSB0byB0aGUgU3RhdGVzLicsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RfbWFycmlhZ2UnLFxuICAgIGRvY2tldDogJ0RPQy0yMDUnLFxuICAgIHRpdGxlOiAnSXNzdWUgTWFycmlhZ2UgTGljZW5zZXMnLFxuICAgIGRldGFpbDogJ1JlZ2lzdGVyIGNpdmlsIG1hcnJpYWdlIGNlcnRpZmljYXRlcycsXG4gICAgY29ycmVjdFpvbmU6ICdzdGF0ZScsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJzEwdGggQW1lbmRtZW50IFx1MjAxNCBSZXNlcnZlZCBQb3dlcicsXG4gICAgZXhwbGFuYXRpb246ICcxMHRoIEFtZW5kbWVudDogRmFtaWx5IGxhdyBhbmQgbWFycmlhZ2UgbGljZW5zaW5nIGFyZSByZXNlcnZlZCB0byB0aGUgU3RhdGVzLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RfaW50cmFzdGF0ZScsXG4gICAgZG9ja2V0OiAnRE9DLTIwNicsXG4gICAgdGl0bGU6ICdSZWd1bGF0ZSBJbnRyYXN0YXRlIFRyYWRlJyxcbiAgICBkZXRhaWw6ICdPdmVyc2VlIGNvbW1lcmNlIHNvbGVseSBpbnNpZGUgb25lIHN0YXRlJyxcbiAgICBjb3JyZWN0Wm9uZTogJ3N0YXRlJyxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnMTB0aCBBbWVuZG1lbnQgXHUyMDE0IFJlc2VydmVkIFBvd2VyJyxcbiAgICBleHBsYW5hdGlvbjogJzEwdGggQW1lbmRtZW50OiBUcmFkZSBjb25kdWN0ZWQgd2hvbGx5IHdpdGhpbiBhIHNpbmdsZSBzdGF0ZSAoaW50cmFzdGF0ZSkgaXMgcmVndWxhdGVkIGJ5IHRoYXQgU3RhdGUuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdF9wcm9mZXNzaW9ucycsXG4gICAgZG9ja2V0OiAnRE9DLTIwNycsXG4gICAgdGl0bGU6ICdMaWNlbnNlIERvY3RvcnMgJiBUZWFjaGVycycsXG4gICAgZGV0YWlsOiAnQ2VydGlmeSBzdGF0ZSBtZWRpY2FsIGFuZCB0ZWFjaGluZyBib2FyZHMnLFxuICAgIGNvcnJlY3Rab25lOiAnc3RhdGUnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICcxMHRoIEFtZW5kbWVudCBcdTIwMTQgUG9saWNlIFBvd2VyJyxcbiAgICBleHBsYW5hdGlvbjogJzEwdGggQW1lbmRtZW50OiBPY2N1cGF0aW9uYWwgbGljZW5zaW5nIGZvciBkb2N0b3JzLCB0ZWFjaGVycywgYW5kIGF0dG9ybmV5cyBpcyBhIFN0YXRlIHJlc2VydmVkIHBvd2VyLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RfcmF0aWZ5JyxcbiAgICBkb2NrZXQ6ICdET0MtMjA4JyxcbiAgICB0aXRsZTogJ1JhdGlmeSBBbWVuZG1lbnRzJyxcbiAgICBkZXRhaWw6ICdWb3RlIG9uIHByb3Bvc2VkIGNvbnN0aXR1dGlvbmFsIGNoYW5nZXMnLFxuICAgIGNvcnJlY3Rab25lOiAnc3RhdGUnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnRpY2xlIFYgXHUyMDE0IFN0YXRlIFJhdGlmaWNhdGlvbicsXG4gICAgZXhwbGFuYXRpb246ICdSZXNlcnZlZCBTdGF0ZSBSb2xlOiBVbmRlciBBcnRpY2xlIFYsIHN0YXRlIGxlZ2lzbGF0dXJlcyBvciBjb252ZW50aW9ucyByYXRpZnkgY29uc3RpdHV0aW9uYWwgYW1lbmRtZW50cy4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0X3pvbmluZycsXG4gICAgZG9ja2V0OiAnRE9DLTIwOScsXG4gICAgdGl0bGU6ICdTZXQgWm9uaW5nICYgQnVpbGRpbmcgQ29kZXMnLFxuICAgIGRldGFpbDogJ0RlZmluZSByZXNpZGVudGlhbCBhbmQgY29tbWVyY2lhbCBsYW5kIHVzZScsXG4gICAgY29ycmVjdFpvbmU6ICdzdGF0ZScsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJzEwdGggQW1lbmRtZW50IFx1MjAxNCBQb2xpY2UgUG93ZXInLFxuICAgIGV4cGxhbmF0aW9uOiAnMTB0aCBBbWVuZG1lbnQ6IExvY2FsIGxhbmQtdXNlIHpvbmluZyBhbmQgYnVpbGRpbmcgY29kZXMgZmFsbCB1bmRlciBTdGF0ZSByZXNlcnZlZCBwb3dlcnMuJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBDT05DVVJSRU5UIChTaGFyZWQgRmVkZXJhbCAmIFN0YXRlKSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnY29uX3RheGVzJyxcbiAgICBkb2NrZXQ6ICdET0MtMzAxJyxcbiAgICB0aXRsZTogJ0NvbGxlY3QgSW5jb21lIFRheGVzJyxcbiAgICBkZXRhaWw6ICdMZXZ5IHRheGVzIHRvIGZ1bmQgcHVibGljIG9wZXJhdGlvbnMnLFxuICAgIGNvcnJlY3Rab25lOiAnY29uY3VycmVudCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0NvbmN1cnJlbnQgUG93ZXIgXHUyMDE0IFRheGF0aW9uJyxcbiAgICBleHBsYW5hdGlvbjogJ0NvbmN1cnJlbnQgUG93ZXI6IEJvdGggdGhlIEZlZGVyYWwgZ292ZXJubWVudCBhbmQgU3RhdGUgZ292ZXJubWVudHMgaGF2ZSBhdXRob3JpdHkgdG8gbGV2eSBhbmQgY29sbGVjdCB0YXhlcy4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbl9oaWdod2F5cycsXG4gICAgZG9ja2V0OiAnRE9DLTMwMicsXG4gICAgdGl0bGU6ICdCdWlsZCAmIE1haW50YWluIEhpZ2h3YXlzJyxcbiAgICBkZXRhaWw6ICdDb25zdHJ1Y3QgcHVibGljIHJvYWRzIGFuZCB0cmFuc2l0IHJvdXRlcycsXG4gICAgY29ycmVjdFpvbmU6ICdjb25jdXJyZW50JyxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnQ29uY3VycmVudCBQb3dlciBcdTIwMTQgSW5mcmFzdHJ1Y3R1cmUnLFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uY3VycmVudCBQb3dlcjogQm90aCBGZWRlcmFsIGFuZCBTdGF0ZSBnb3Zlcm5tZW50cyBjb25zdHJ1Y3QgYW5kIG1haW50YWluIGhpZ2h3YXlzIGFuZCBwdWJsaWMgcm9hZHMuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25fY291cnRzJyxcbiAgICBkb2NrZXQ6ICdET0MtMzAzJyxcbiAgICB0aXRsZTogJ0VzdGFibGlzaCBDb3VydCBTeXN0ZW1zJyxcbiAgICBkZXRhaWw6ICdPcGVyYXRlIHRyaWFsIGFuZCBhcHBlbGxhdGUgdHJpYnVuYWxzJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2NvbmN1cnJlbnQnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdDb25jdXJyZW50IFBvd2VyIFx1MjAxNCBEdWFsIENvdXJ0cycsXG4gICAgZXhwbGFuYXRpb246ICdDb25jdXJyZW50IFBvd2VyOiBUaGUgVS5TLiBoYXMgYSBkdWFsIGNvdXJ0IHN5c3RlbVx1MjAxNGJvdGggRmVkZXJhbCBhbmQgU3RhdGUgZ292ZXJubWVudHMgZXN0YWJsaXNoIGNvdXJ0cy4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbl9sYXdzJyxcbiAgICBkb2NrZXQ6ICdET0MtMzA0JyxcbiAgICB0aXRsZTogJ0VuZm9yY2UgTGF3cyAmIFB1bmlzaCBDcmltZScsXG4gICAgZGV0YWlsOiAnUHJvc2VjdXRlIG9mZmVuc2VzIGFuZCB1cGhvbGQgc3RhdHV0ZXMnLFxuICAgIGNvcnJlY3Rab25lOiAnY29uY3VycmVudCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0NvbmN1cnJlbnQgUG93ZXIgXHUyMDE0IExhdyBFbmZvcmNlbWVudCcsXG4gICAgZXhwbGFuYXRpb246ICdDb25jdXJyZW50IFBvd2VyOiBCb3RoIEZlZGVyYWwgYWdlbmNpZXMgYW5kIFN0YXRlIGF1dGhvcml0aWVzIG1ha2UgYW5kIGVuZm9yY2UgY3JpbWluYWwgYW5kIGNpdmlsIGxhd3MuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25fYm9ycm93JyxcbiAgICBkb2NrZXQ6ICdET0MtMzA1JyxcbiAgICB0aXRsZTogJ0JvcnJvdyBNb25leSB2aWEgQm9uZHMnLFxuICAgIGRldGFpbDogJ0lzc3VlIHRyZWFzdXJ5IG9yIG11bmljaXBhbCBwdWJsaWMgZGVidCcsXG4gICAgY29ycmVjdFpvbmU6ICdjb25jdXJyZW50JyxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnQ29uY3VycmVudCBQb3dlciBcdTIwMTQgUHVibGljIENyZWRpdCcsXG4gICAgZXhwbGFuYXRpb246ICdDb25jdXJyZW50IFBvd2VyOiBCb3RoIHRoZSBGZWRlcmFsIGdvdmVybm1lbnQgYW5kIFN0YXRlcyBjYW4gYm9ycm93IG1vbmV5IGJ5IGlzc3VpbmcgcHVibGljIGJvbmRzLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uX2JhbmtzJyxcbiAgICBkb2NrZXQ6ICdET0MtMzA2JyxcbiAgICB0aXRsZTogJ0NoYXJ0ZXIgQmFua3MgJiBDb3Jwb3JhdGlvbnMnLFxuICAgIGRldGFpbDogJ0F1dGhvcml6ZSBmaW5hbmNpYWwgaW5zdGl0dXRpb25zIHRvIG9wZXJhdGUnLFxuICAgIGNvcnJlY3Rab25lOiAnY29uY3VycmVudCcsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0NvbmN1cnJlbnQgUG93ZXIgXHUyMDE0IER1YWwgQmFua2luZycsXG4gICAgZXhwbGFuYXRpb246ICdDb25jdXJyZW50IFBvd2VyOiBCb3RoIEZlZGVyYWwgYW5kIFN0YXRlIGdvdmVybm1lbnRzIGNoYXJ0ZXIgYmFua3MgYW5kIGJ1c2luZXNzIGNvcnBvcmF0aW9ucy4nLFxuICAgIHRpZXI6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbl93ZWxmYXJlJyxcbiAgICBkb2NrZXQ6ICdET0MtMzA3JyxcbiAgICB0aXRsZTogJ1Byb3ZpZGUgZm9yIFB1YmxpYyBXZWxmYXJlJyxcbiAgICBkZXRhaWw6ICdGdW5kIGRpc2FzdGVyIHJlbGllZiBhbmQgc29jaWFsIHByb2dyYW1zJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2NvbmN1cnJlbnQnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdDb25jdXJyZW50IFBvd2VyIFx1MjAxNCBHZW5lcmFsIFdlbGZhcmUnLFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uY3VycmVudCBQb3dlcjogQm90aCBGZWRlcmFsIGFuZCBTdGF0ZSBnb3Zlcm5tZW50cyBmdW5kIHB1YmxpYyBoZWFsdGgsIHNhZmV0eSwgYW5kIHdlbGZhcmUgcHJvZ3JhbXMuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25fZW1pbmVudCcsXG4gICAgZG9ja2V0OiAnRE9DLTMwOCcsXG4gICAgdGl0bGU6ICdFeGVyY2lzZSBFbWluZW50IERvbWFpbicsXG4gICAgZGV0YWlsOiAnQWNxdWlyZSBsYW5kIGZvciBwdWJsaWMgdXNlIHdpdGggY29tcGVuc2F0aW9uJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2NvbmN1cnJlbnQnLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdDb25jdXJyZW50IFBvd2VyIFx1MjAxNCA1dGggJiAxNHRoIEFtZW5kLicsXG4gICAgZXhwbGFuYXRpb246ICdDb25jdXJyZW50IFBvd2VyOiBCb3RoIEZlZGVyYWwgYW5kIFN0YXRlIGdvdmVybm1lbnRzIG1heSB0YWtlIHByaXZhdGUgcHJvcGVydHkgZm9yIHB1YmxpYyB1c2Ugd2l0aCBqdXN0IGNvbXBlbnNhdGlvbi4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IFNVUFJFTUFDWSBDTEFVU0UgQ09ORkxJQ1RTIChBcnQuIFZJLCBDbC4gMiAtPiBGZWRlcmFsKSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc3VwX2NvaW4nLFxuICAgIGRvY2tldDogJ1NVUC05MDEnLFxuICAgIHRpdGxlOiAnU3RhdGUgTWludHMgT3duIFNpbHZlciBDb2lucycsXG4gICAgZGV0YWlsOiAnU3RhdGUgYmlsbCBwcm9wb3NlcyBpbmRlcGVuZGVudCBzdGF0ZSBjdXJyZW5jeScsXG4gICAgY29ycmVjdFpvbmU6ICdmZWRlcmFsJyxcbiAgICBpc1N1cHJlbWFjeUNvbmZsaWN0OiB0cnVlLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnQuIFZJIFN1cHJlbWFjeSAmIEFydC4gSSwgU2VjLiAxMCcsXG4gICAgZXhwbGFuYXRpb246ICdTdXByZW1hY3kgQ2xhdXNlIENvbmZsaWN0OiBTdGF0ZXMgYXJlIGJhcnJlZCBmcm9tIGNvaW5pbmcgbW9uZXkuIFJvdXRlIHRvIEZlZGVyYWwgU3VwcmVtYWN5IHRvIHN0cmlrZSBkb3duIHN0YXRlIGNvaW5hZ2UuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBfdHJlYXR5JyxcbiAgICBkb2NrZXQ6ICdTVVAtOTAyJyxcbiAgICB0aXRsZTogJ1N0YXRlIFNpZ25zIEZvcmVpZ24gVHJhZGUgUGFjdCcsXG4gICAgZGV0YWlsOiAnR292ZXJub3Igc2lnbnMgYmlsYXRlcmFsIHRhcmlmZiB0cmVhdHkgYWJyb2FkJyxcbiAgICBjb3JyZWN0Wm9uZTogJ2ZlZGVyYWwnLFxuICAgIGlzU3VwcmVtYWN5Q29uZmxpY3Q6IHRydWUsXG4gICAgY29uc3RpdHV0aW9uYWxCYXNpczogJ0FydC4gVkkgU3VwcmVtYWN5ICYgQXJ0LiBJLCBTZWMuIDEwJyxcbiAgICBleHBsYW5hdGlvbjogJ1N1cHJlbWFjeSBDbGF1c2UgQ29uZmxpY3Q6IE5vIHN0YXRlIG1heSBlbnRlciBpbnRvIGEgZm9yZWlnbiB0cmVhdHkuIEZlZGVyYWwgYXV0aG9yaXR5IG92ZXJyaWRlcyB0aGUgc3RhdGUgY2xhaW0uJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBfY29tbWVyY2UnLFxuICAgIGRvY2tldDogJ1NVUC05MDMnLFxuICAgIHRpdGxlOiAnU3RhdGUgVGFyaWZmcyBJbnRlcnN0YXRlIEZyZWlnaHQnLFxuICAgIGRldGFpbDogJ1N0YXRlIGltcG9zZXMgaW1wb3J0IGR1dHkgb24gbmVpZ2hib3IgY2FyZ28nLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgaXNTdXByZW1hY3lDb25mbGljdDogdHJ1ZSxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnQXJ0LiBWSSBTdXByZW1hY3kgXHUyMDE0IENvbW1lcmNlIENsYXVzZScsXG4gICAgZXhwbGFuYXRpb246ICdTdXByZW1hY3kgQ2xhdXNlIENvbmZsaWN0OiBTdGF0ZXMgY2Fubm90IHRheCBpbnRlcnN0YXRlIGNvbW1lcmNlOyBGZWRlcmFsIGxhdyBob2xkcyBzdXByZW1hY3kgb3ZlciBpbnRlcnN0YXRlIHRyYWRlLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VwX2FpcicsXG4gICAgZG9ja2V0OiAnU1VQLTkwNCcsXG4gICAgdGl0bGU6ICdTdGF0ZSBCbG9ja3MgRmVkZXJhbCBDbGVhbiBBaXIgQWN0JyxcbiAgICBkZXRhaWw6ICdTdGF0ZSBzdGF0dXRlIHRyaWVzIHRvIG51bGxpZnkgRVBBIGVtaXNzaW9ucyBsYXcnLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgaXNTdXByZW1hY3lDb25mbGljdDogdHJ1ZSxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnQXJ0LiBWSSwgQ2wuIDIgXHUyMDE0IFN1cHJlbWFjeSBDbGF1c2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnU3VwcmVtYWN5IENsYXVzZSBDb25mbGljdDogVmFsaWQgZmVkZXJhbCBzdGF0dXRlcyBhcmUgdGhlIHN1cHJlbWUgbGF3IG9mIHRoZSBsYW5kIGFuZCBvdmVycmlkZSBjb25mbGljdGluZyBzdGF0ZSBsYXdzLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VwX3Bhc3Nwb3J0JyxcbiAgICBkb2NrZXQ6ICdTVVAtOTA1JyxcbiAgICB0aXRsZTogJ1N0YXRlIElzc3VlcyBCb3JkZXIgUGFzc3BvcnRzJyxcbiAgICBkZXRhaWw6ICdTdGF0ZSBhZ2VuY3kgcHJpbnRzIG93biBpbnRlcm5hdGlvbmFsIHBhc3Nwb3J0cycsXG4gICAgY29ycmVjdFpvbmU6ICdmZWRlcmFsJyxcbiAgICBpc1N1cHJlbWFjeUNvbmZsaWN0OiB0cnVlLFxuICAgIGNvbnN0aXR1dGlvbmFsQmFzaXM6ICdBcnQuIFZJIFN1cHJlbWFjeSBcdTIwMTQgRm9yZWlnbiBBZmZhaXJzJyxcbiAgICBleHBsYW5hdGlvbjogJ1N1cHJlbWFjeSBDbGF1c2UgQ29uZmxpY3Q6IFBhc3Nwb3J0cyBhbmQgZm9yZWlnbiB0cmF2ZWwgY3JlZGVudGlhbHMgZmFsbCB1bmRlciBleGNsdXNpdmUgRmVkZXJhbCBzdXByZW1hY3kuJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBfZW1iYXJnbycsXG4gICAgZG9ja2V0OiAnU1VQLTkwNicsXG4gICAgdGl0bGU6ICdTdGF0ZSBEZWNsYXJlcyBGb3JlaWduIEVtYmFyZ28nLFxuICAgIGRldGFpbDogJ1N0YXRlIHBvcnQgYmFucyBzaGlwcyBmcm9tIGEgZm9yZWlnbiBuYXRpb24nLFxuICAgIGNvcnJlY3Rab25lOiAnZmVkZXJhbCcsXG4gICAgaXNTdXByZW1hY3lDb25mbGljdDogdHJ1ZSxcbiAgICBjb25zdGl0dXRpb25hbEJhc2lzOiAnQXJ0LiBWSSBTdXByZW1hY3kgXHUyMDE0IEZvcmVpZ24gQ29tbWVyY2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnU3VwcmVtYWN5IENsYXVzZSBDb25mbGljdDogRm9yZWlnbiBjb21tZXJjZSBhbmQgZW1iYXJnb2VzIGJlbG9uZyBleGNsdXNpdmVseSB0byBDb25ncmVzcyB1bmRlciB0aGUgU3VwcmVtYWN5IENsYXVzZS4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG5dO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNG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SUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUMzQixNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSO0FBQUEsTUFDQTtBQUFBLE1BQ0EsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxhQUFhO0FBQUEsSUFDdkIsQ0FBQztBQUdELFNBQUssT0FBTyxLQUFLLFNBQVMsTUFBTTtBQUM5QixZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELFlBQUUsZUFBZTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=

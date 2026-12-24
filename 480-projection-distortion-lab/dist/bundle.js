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

// src/main.ts
import * as THREE2 from "three";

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

// src/core/audio.ts
var LabAudio = class {
  audio;
  loaded = false;
  bgmStarted = false;
  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: "projection_lab_muted",
      defaultSfxMinGapMs: 35
    });
  }
  async initAndUnlock() {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/museum_ambient.mp3",
        whoosh: "assets/audio/unwrap_whoosh.wav",
        pickup: "assets/audio/pickup.wav",
        drop: "assets/audio/drop.wav",
        tick: "assets/audio/tick.wav",
        success: "assets/audio/success.wav",
        error: "assets/audio/error.wav",
        click: "assets/audio/click.wav"
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 700 });
    }
  }
  play(sfx, rate = 1) {
    if (!this.loaded) return;
    const minGapMs = sfx === "tick" ? 55 : 25;
    this.audio.playSfx(sfx, { rate, jitter: sfx === "tick" ? 0.04 : 0.02, minGapMs });
  }
  toggleMute() {
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
    }
    return muted;
  }
  isMuted() {
    return this.audio.isMuted();
  }
  dispose() {
    this.audio.dispose();
  }
};

// src/core/challenges.ts
var MATCH_MISSIONS = [
  {
    id: "nav-clipper",
    title: "Ocean Navigation Chart",
    brief: "A maritime fleet needs a chart where any constant compass bearing plots as a straight line across the ocean.",
    answer: "mercator",
    explanation: "Mercator is conformal and turns every constant compass bearing (rhumb line) into a straight ruler line!",
    points: 150
  },
  {
    id: "climate-area",
    title: "Global Area & Demographics",
    brief: "Museum demographers want to compare forest cover and population density across Africa, Europe, and Greenland with zero area inflation.",
    answer: "gall-peters",
    explanation: "Gall-Peters is strictly equal-area: every square centimeter on the map represents the exact same km\xB2 on Earth.",
    points: 150
  },
  {
    id: "atlas-wall",
    title: "Balanced World Atlas Wall",
    brief: "Curators need a visually pleasing wall map for students that avoids extreme polar inflation and avoids stretched equatorial continents.",
    answer: "robinson",
    explanation: "Robinson compromises gently between shape and area distortion, making it the classic world atlas projection.",
    points: 150
  }
];
var DELIVERY_ROUTES = [
  {
    id: "lisbon-ny",
    name: "Transatlantic Clipper",
    fromName: "Lisbon",
    toName: "New York",
    from: { lon: -9, lat: 39 },
    to: { lon: -74, lat: 41 },
    hint: "Switch to Mercator so your constant compass bearing sails straight into New York!",
    points: 200
  },
  {
    id: "capetown-rio",
    name: "South Atlantic Crossing",
    fromName: "Cape Town",
    toName: "Rio de Janeiro",
    from: { lon: 18, lat: -34 },
    to: { lon: -43, lat: -23 },
    hint: "On Mercator, a straight course holds a steady compass heading across the South Atlantic.",
    points: 200
  },
  {
    id: "tokyo-sf",
    name: "Pacific Trade Run",
    fromName: "Tokyo",
    toName: "San Francisco",
    from: { lon: 140, lat: 36 },
    to: { lon: -122, lat: 38 },
    hint: "Notice how Gall-Peters & Robinson warp straight lines\u2014select Mercator and lock the heading!",
    points: 200
  }
];
var SAFARI_TARGETS = [
  {
    id: "safari-greenland",
    projection: "mercator",
    prompt: "Mercator Trap: Scan & click the high-latitude island inflated to ~14\xD7 its true size relative to the Equator!",
    target: { lon: -42, lat: 72 },
    radiusDeg: 22,
    revealNote: "Greenland at 72\xB0N is inflated ~10\u201314\xD7 on Mercator! Its Tissot circle balloons dramatically.",
    points: 175
  },
  {
    id: "safari-equator-gp",
    projection: "gall-peters",
    prompt: "Gall-Peters Stretch: Scan & click the equatorial continent stretched vertically like taffy (while keeping true area)!",
    target: { lon: 18, lat: 2 },
    radiusDeg: 26,
    revealNote: "At the Equator, Gall-Peters stretches landmasses 2\xD7 vertically and squeezes them horizontally to preserve exact area.",
    points: 175
  },
  {
    id: "safari-alaska",
    projection: "mercator",
    prompt: "Sub-Polar Illusion: Scan & click the North American peninsula inflated ~5\xD7 so it looks larger than Mexico!",
    target: { lon: -152, lat: 64 },
    radiusDeg: 22,
    revealNote: "Alaska (64\xB0N) is inflated ~5\xD7 on Mercator\u2014yet Mexico is actually larger in real square kilometers!",
    points: 175
  }
];

// src/core/globe3d.ts
import * as THREE from "three";

// src/core/geoData.ts
function ring(coords) {
  return coords.map(([lon, lat]) => ({ lon, lat }));
}
var WORLD_LANDMASSES = [
  {
    name: "North America",
    rings: [
      ring([
        [-168, 66],
        [-162, 70],
        [-141, 70],
        [-125, 70],
        [-110, 68],
        [-95, 68],
        [-82, 64],
        [-78, 52],
        [-64, 60],
        [-55, 52],
        [-60, 46],
        [-70, 42],
        [-76, 35],
        [-81, 25],
        [-83, 30],
        [-90, 29],
        [-97, 26],
        [-96, 19],
        [-87, 21],
        [-83, 10],
        [-78, 8],
        [-85, 11],
        [-93, 15],
        [-105, 20],
        [-112, 28],
        [-117, 32],
        [-124, 42],
        [-126, 50],
        [-136, 58],
        [-150, 60],
        [-162, 55],
        [-166, 60],
        [-168, 66]
      ])
    ]
  },
  {
    name: "Greenland",
    rings: [
      ring([
        [-44, 60],
        [-36, 65],
        [-22, 70],
        [-18, 77],
        [-25, 81],
        [-45, 82],
        [-62, 79],
        [-68, 75],
        [-56, 70],
        [-52, 64],
        [-44, 60]
      ])
    ]
  },
  {
    name: "South America",
    rings: [
      ring([
        [-78, 9],
        [-71, 12],
        [-62, 10],
        [-50, 1],
        [-35, -6],
        [-38, -14],
        [-42, -23],
        [-53, -34],
        [-63, -41],
        [-68, -54],
        [-74, -52],
        [-73, -38],
        [-70, -18],
        [-81, -5],
        [-78, 2],
        [-78, 9]
      ])
    ]
  },
  {
    name: "Europe",
    rings: [
      ring([
        [-9, 37],
        [-9, 43],
        [-2, 43],
        [-4, 48],
        [2, 51],
        [8, 54],
        [10, 58],
        [5, 61],
        [15, 69],
        [28, 71],
        [40, 66],
        [58, 69],
        [60, 55],
        [48, 46],
        [38, 45],
        [28, 41],
        [23, 37],
        [16, 40],
        [12, 44],
        [5, 43],
        [-5, 36],
        [-9, 37]
      ]),
      // UK & Ireland simplified
      ring([[-6, 50], [2, 51], [1, 55], [-3, 58], [-6, 56], [-6, 50]])
    ]
  },
  {
    name: "Africa",
    rings: [
      ring([
        [-17, 15],
        [-13, 28],
        [-6, 36],
        [10, 37],
        [12, 33],
        [25, 32],
        [33, 31],
        [43, 12],
        [51, 12],
        [49, 4],
        [41, -2],
        [40, -15],
        [35, -24],
        [28, -33],
        [18, -34],
        [14, -22],
        [12, -6],
        [9, 4],
        [2, 6],
        [-8, 5],
        [-16, 11],
        [-17, 15]
      ]),
      // Madagascar
      ring([[44, -25], [47, -25], [50, -15], [48, -12], [44, -18], [44, -25]])
    ]
  },
  {
    name: "Asia",
    rings: [
      ring([
        [27, 41],
        [36, 37],
        [35, 31],
        [43, 13],
        [54, 17],
        [59, 22],
        [56, 26],
        [67, 25],
        [73, 20],
        [77, 8],
        [81, 16],
        [89, 22],
        [97, 16],
        [101, 2],
        [104, 10],
        [109, 13],
        [108, 21],
        [121, 24],
        [122, 31],
        [120, 39],
        [129, 35],
        [131, 43],
        [141, 52],
        [160, 60],
        [176, 66],
        [170, 70],
        [135, 72],
        [104, 77],
        [75, 73],
        [60, 69],
        [58, 54],
        [48, 46],
        [38, 44],
        [27, 41]
      ]),
      // Japan
      ring([[130, 31], [136, 34], [141, 38], [145, 44], [141, 44], [137, 37], [131, 34], [130, 31]]),
      // Borneo / Indonesia highlights
      ring([[109, -3], [116, -3], [118, 5], [114, 5], [109, 1], [109, -3]])
    ]
  },
  {
    name: "Australia",
    rings: [
      ring([
        [114, -22],
        [122, -17],
        [131, -12],
        [136, -12],
        [142, -11],
        [146, -18],
        [153, -27],
        [150, -37],
        [141, -38],
        [135, -35],
        [128, -32],
        [115, -34],
        [114, -22]
      ]),
      // New Zealand
      ring([[167, -46], [173, -41], [178, -37], [174, -35], [170, -42], [167, -46]])
    ]
  },
  {
    name: "Antarctica",
    rings: [
      ring([
        [-180, -76],
        [-150, -75],
        [-110, -73],
        [-75, -72],
        [-60, -64],
        [-40, -72],
        [0, -70],
        [45, -68],
        [90, -67],
        [135, -67],
        [170, -72],
        [180, -76],
        [180, -80],
        [-180, -80],
        [-180, -76]
      ])
    ]
  }
];
var INTERACTIVE_COUNTRIES = [
  {
    id: "greenland",
    name: "Greenland",
    trueAreaKm2: 2166e3,
    centroid: { lon: -42, lat: 72 },
    color: "rgba(56, 217, 245, 0.45)",
    stroke: "#6cebff",
    fact: "On Mercator, Greenland looks as big as Africa\u2014but Africa is actually 14\xD7 larger!",
    polygons: [
      ring([
        [-44, 60],
        [-36, 65],
        [-22, 70],
        [-18, 77],
        [-25, 80],
        [-45, 81],
        [-62, 79],
        [-68, 75],
        [-56, 70],
        [-52, 64],
        [-44, 60]
      ])
    ]
  },
  {
    id: "africa",
    name: "Africa",
    trueAreaKm2: 3037e4,
    centroid: { lon: 18, lat: 2 },
    color: "rgba(244, 196, 84, 0.36)",
    stroke: "#ffd573",
    fact: "Sitting across the Equator, Africa is shown at 1\xD7 scale on Mercator\u2014making it look deceptively modest compared to polar regions.",
    polygons: [
      ring([
        [-17, 15],
        [-13, 28],
        [-6, 36],
        [10, 37],
        [12, 33],
        [25, 32],
        [33, 31],
        [43, 12],
        [51, 12],
        [49, 4],
        [41, -2],
        [40, -15],
        [35, -24],
        [28, -33],
        [18, -34],
        [14, -22],
        [12, -6],
        [9, 4],
        [2, 6],
        [-8, 5],
        [-16, 11],
        [-17, 15]
      ])
    ]
  },
  {
    id: "alaska",
    name: "Alaska",
    trueAreaKm2: 1723e3,
    centroid: { lon: -152, lat: 64 },
    color: "rgba(130, 155, 255, 0.48)",
    stroke: "#a6baff",
    fact: "Alaska looks huge near 64\xB0N on Mercator, yet Mexico (1.96M km\xB2) is actually larger in true area!",
    polygons: [
      ring([
        [-168, 66],
        [-162, 70],
        [-141, 70],
        [-141, 60],
        [-131, 56],
        [-136, 58],
        [-148, 60],
        [-158, 56],
        [-164, 55],
        [-162, 59],
        [-166, 61],
        [-168, 66]
      ])
    ]
  },
  {
    id: "mexico",
    name: "Mexico",
    trueAreaKm2: 1964e3,
    centroid: { lon: -102, lat: 23 },
    color: "rgba(76, 232, 159, 0.42)",
    stroke: "#7effc0",
    fact: "Mexico is ~14% larger than Alaska in true square kilometers\u2014drag Alaska down onto Mexico to see!",
    polygons: [
      ring([
        [-117, 32],
        [-108, 31],
        [-103, 29],
        [-97, 26],
        [-96, 19],
        [-90, 21],
        [-87, 21],
        [-88, 18],
        [-92, 15],
        [-100, 17],
        [-105, 20],
        [-110, 25],
        [-114, 31],
        [-117, 32]
      ])
    ]
  },
  {
    id: "brazil",
    name: "Brazil",
    trueAreaKm2: 8516e3,
    centroid: { lon: -52, lat: -11 },
    color: "rgba(84, 214, 140, 0.36)",
    stroke: "#70f2a8",
    fact: "Brazil is nearly 4\xD7 larger than Greenland, even though Mercator makes Greenland look almost as big.",
    polygons: [
      ring([
        [-70, 2],
        [-60, 4],
        [-50, 1],
        [-35, -6],
        [-38, -14],
        [-42, -23],
        [-53, -33],
        [-58, -22],
        [-65, -11],
        [-73, -7],
        [-70, 2]
      ])
    ]
  },
  {
    id: "australia",
    name: "Australia",
    trueAreaKm2: 7692e3,
    centroid: { lon: 134, lat: -25 },
    color: "rgba(255, 152, 102, 0.4)",
    stroke: "#ffba94",
    fact: "Australia is 3.5\xD7 larger than Greenland! Try dragging Australia up to 70\xB0N on Mercator to watch it balloon.",
    polygons: [
      ring([
        [114, -22],
        [122, -17],
        [131, -12],
        [136, -12],
        [142, -11],
        [146, -18],
        [153, -27],
        [150, -37],
        [141, -38],
        [135, -35],
        [128, -32],
        [115, -34],
        [114, -22]
      ])
    ]
  }
];

// src/core/projections.ts
var DEG2RAD = Math.PI / 180;
var RAD2DEG = 180 / Math.PI;
var MAX_MERCATOR_LAT = 80;
var ROBINSON_PLEN = [
  1,
  0.9986,
  0.9954,
  0.99,
  0.9822,
  0.973,
  0.96,
  0.9427,
  0.9216,
  0.8962,
  0.8679,
  0.835,
  0.7986,
  0.7597,
  0.7186,
  0.6732,
  0.6213,
  0.5722,
  0.5322
];
var ROBINSON_PDFE = [
  0,
  0.062,
  0.124,
  0.186,
  0.248,
  0.31,
  0.372,
  0.434,
  0.4958,
  0.5571,
  0.6176,
  0.6769,
  0.7346,
  0.7903,
  0.8435,
  0.8936,
  0.9394,
  0.9761,
  1
];
function sampleRobinson(absLatDeg) {
  const clamped = Math.max(0, Math.min(90, absLatDeg));
  const idx = clamped / 5;
  const i0 = Math.min(17, Math.floor(idx));
  const t = idx - i0;
  const plen = ROBINSON_PLEN[i0] + (ROBINSON_PLEN[i0 + 1] - ROBINSON_PLEN[i0]) * t;
  const pdfe = ROBINSON_PDFE[i0] + (ROBINSON_PDFE[i0 + 1] - ROBINSON_PDFE[i0]) * t;
  return { plen, pdfe };
}
var PROJECTION_META = {
  mercator: {
    id: "mercator",
    name: "Mercator",
    year: "1569",
    badges: [
      { label: "Compass \u2713", kind: "ok" },
      { label: "Shape \u2713", kind: "ok" },
      { label: "Area \u2715", kind: "warn" }
    ],
    note: "Preserves local shapes and turns constant compass bearings into straight lines\u2014ideal for ocean navigation\u2014but inflates polar landmass area by sec\xB2(lat).",
    bestFor: "Ocean navigation & constant compass bearings"
  },
  robinson: {
    id: "robinson",
    name: "Robinson",
    year: "1963",
    badges: [
      { label: "Balanced \u2713", kind: "mid" },
      { label: "Area ~", kind: "mid" },
      { label: "Shape ~", kind: "mid" }
    ],
    note: "A pseudocylindrical compromise: it preserves neither exact area nor exact angles, but keeps distortion moderate across the whole globe for readable world atlases.",
    bestFor: "General-purpose world atlases & thematic maps"
  },
  "gall-peters": {
    id: "gall-peters",
    name: "Gall-Peters",
    year: "1855 / 1973",
    badges: [
      { label: "Area \u2713", kind: "ok" },
      { label: "Shape \u2715", kind: "warn" },
      { label: "Compass \u2715", kind: "warn" }
    ],
    note: "Strictly equal-area everywhere: every country appears in true proportion! The trade-off is vertical stretching near the Equator and horizontal squashing near the poles.",
    bestFor: "Global demographic, climate & area comparisons"
  }
};
function projectLonLat(lonDeg, latDeg, proj) {
  const lon = Math.max(-180, Math.min(180, lonDeg));
  const lat = Math.max(-89.5, Math.min(89.5, latDeg));
  const lam = lon * DEG2RAD;
  if (proj === "mercator") {
    const clampedLat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
    const phi2 = clampedLat * DEG2RAD;
    const x2 = lam / Math.PI;
    const rawY = Math.log(Math.tan(Math.PI / 4 + phi2 / 2)) / Math.PI;
    const maxRaw = Math.log(Math.tan(Math.PI / 4 + MAX_MERCATOR_LAT * DEG2RAD / 2)) / Math.PI;
    const y2 = rawY / maxRaw * 0.66;
    return { x: x2, y: y2 };
  }
  if (proj === "robinson") {
    const { plen, pdfe } = sampleRobinson(Math.abs(lat));
    const sign = lat < 0 ? -1 : 1;
    const x2 = lon / 180 * plen;
    const y2 = sign * pdfe * 0.5072;
    return { x: x2, y: y2 };
  }
  const phi = lat * DEG2RAD;
  const x = lon / 180;
  const y = Math.sin(phi) * (2 / Math.PI);
  return { x, y };
}
function unprojectXY(x, y, proj) {
  if (proj === "mercator") {
    if (Math.abs(x) > 1.02 || Math.abs(y) > 0.68) return null;
    const maxRaw = Math.log(Math.tan(Math.PI / 4 + MAX_MERCATOR_LAT * DEG2RAD / 2)) / Math.PI;
    const rawY = Math.max(-0.66, Math.min(0.66, y)) / 0.66 * maxRaw;
    const phi = 2 * Math.atan(Math.exp(rawY * Math.PI)) - Math.PI / 2;
    return {
      lon: Math.max(-180, Math.min(180, x * 180)),
      lat: Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, phi * RAD2DEG))
    };
  }
  if (proj === "gall-peters") {
    if (Math.abs(x) > 1.02 || Math.abs(y) > 0.65) return null;
    const sinPhi = Math.max(-1, Math.min(1, y / (2 / Math.PI)));
    return {
      lon: Math.max(-180, Math.min(180, x * 180)),
      lat: Math.asin(sinPhi) * RAD2DEG
    };
  }
  const absY = Math.abs(y);
  if (absY > 0.515) return null;
  const targetPdfe = Math.min(1, absY / 0.5072);
  let lo = 0;
  let hi = 90;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    if (sampleRobinson(mid).pdfe < targetPdfe) lo = mid;
    else hi = mid;
  }
  const absLat = (lo + hi) * 0.5;
  const { plen } = sampleRobinson(absLat);
  if (Math.abs(x) > plen + 0.02) return null;
  const lon = Math.max(-180, Math.min(180, x / plen * 180));
  const lat = y < 0 ? -absLat : absLat;
  return { lon, lat };
}
function getAreaDistortionAtLat(latDeg, proj) {
  const absLat = Math.min(80, Math.abs(latDeg));
  const phi = absLat * DEG2RAD;
  if (proj === "mercator") {
    const c = Math.cos(phi);
    return 1 / Math.max(0.02, c * c);
  }
  if (proj === "gall-peters") {
    return 1;
  }
  const t0 = computeTissot(0, 0, "robinson");
  const t1 = computeTissot(0, absLat, "robinson");
  return t1.areaScale / Math.max(1e-5, t0.areaScale);
}
function computeTissot(lonDeg, latDeg, proj) {
  const eps = 0.25;
  const phi = latDeg * DEG2RAD;
  const cosPhi = Math.max(0.08, Math.cos(phi));
  const pC = projectLonLat(lonDeg, latDeg, proj);
  const pE = projectLonLat(lonDeg + eps, latDeg, proj);
  const pW = projectLonLat(lonDeg - eps, latDeg, proj);
  const pN = projectLonLat(lonDeg, Math.min(82, latDeg + eps), proj);
  const pS = projectLonLat(lonDeg, Math.max(-82, latDeg - eps), proj);
  const dLamRad = 2 * eps * DEG2RAD;
  const dPhiRad = (Math.min(82, latDeg + eps) - Math.max(-82, latDeg - eps)) * DEG2RAD;
  const j11 = (pE.x - pW.x) / (dLamRad * cosPhi);
  const j21 = (pE.y - pW.y) / (dLamRad * cosPhi);
  const j12 = (pN.x - pS.x) / Math.max(1e-5, dPhiRad);
  const j22 = (pN.y - pS.y) / Math.max(1e-5, dPhiRad);
  const A = j11 * j11 + j12 * j12;
  const B = j11 * j21 + j12 * j22;
  const C = j21 * j21 + j22 * j22;
  const trace = A + C;
  const diff = A - C;
  const disc = Math.sqrt(Math.max(0, diff * diff + 4 * B * B));
  const eig1 = Math.max(1e-6, 0.5 * (trace + disc));
  const eig2 = Math.max(1e-6, 0.5 * (trace - disc));
  const a = Math.sqrt(eig1);
  const b = Math.sqrt(eig2);
  const angleRad = 0.5 * Math.atan2(2 * B, diff);
  const baseScale = 1 / Math.PI;
  const normA = a / baseScale;
  const normB = b / baseScale;
  let areaScale = normA * normB;
  if (proj === "gall-peters") {
    areaScale = 1;
  } else if (proj === "mercator") {
    const c = Math.cos(phi);
    areaScale = 1 / Math.max(0.02, c * c);
  } else {
    areaScale = normA * normB / 0.855;
  }
  return {
    lon: lonDeg,
    lat: latDeg,
    x: pC.x,
    y: pC.y,
    semiMajor: normA,
    semiMinor: normB,
    angleRad,
    areaScale,
    shapeRatio: normA / Math.max(1e-5, normB)
  };
}
function lonLatToSphere3D(lonDeg, latDeg, radius = 1) {
  const phi = latDeg * DEG2RAD;
  const lam = lonDeg * DEG2RAD;
  const cosPhi = Math.cos(phi);
  return [
    radius * cosPhi * Math.sin(lam),
    radius * Math.sin(phi),
    radius * cosPhi * Math.cos(lam)
  ];
}
function relocateRingOnSphere(ring2, fromLon, fromLat, toLon, toLat) {
  const lat0 = fromLat * DEG2RAD;
  const lat1 = toLat * DEG2RAD;
  const dLat = lat1 - lat0;
  const cosD = Math.cos(dLat);
  const sinD = Math.sin(dLat);
  return ring2.map((pt) => {
    const relLon = (pt.lon - fromLon) * DEG2RAD;
    const phi = pt.lat * DEG2RAD;
    const cosPhi = Math.cos(phi);
    const x = cosPhi * Math.sin(relLon);
    const y = Math.sin(phi);
    const z = cosPhi * Math.cos(relLon);
    const y2 = y * cosD + z * sinD;
    const z2 = -y * sinD + z * cosD;
    const newLat = Math.asin(Math.max(-1, Math.min(1, y2))) * RAD2DEG;
    let newLon = Math.atan2(x, z2) * RAD2DEG + toLon;
    while (newLon > 180) newLon -= 360;
    while (newLon < -180) newLon += 360;
    return {
      lon: newLon,
      lat: Math.max(-79, Math.min(79, newLat))
    };
  });
}
function computeRhumbBearing(a, b) {
  const phi1 = a.lat * DEG2RAD;
  const phi2 = b.lat * DEG2RAD;
  let dLam = (b.lon - a.lon) * DEG2RAD;
  if (Math.abs(dLam) > Math.PI) {
    dLam = dLam > 0 ? -(2 * Math.PI - dLam) : 2 * Math.PI + dLam;
  }
  const dPsi = Math.log(Math.tan(Math.PI / 4 + phi2 / 2) / Math.tan(Math.PI / 4 + phi1 / 2));
  const brng = Math.atan2(dLam, dPsi) * RAD2DEG;
  return (brng + 360) % 360;
}
function sampleRhumbLine(a, b, steps = 40) {
  const pts = [];
  const pA = projectLonLat(a.lon, a.lat, "mercator");
  const pB = projectLonLat(b.lon, b.lat, "mercator");
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pA.x + (pB.x - pA.x) * t;
    const y = pA.y + (pB.y - pA.y) * t;
    const ll = unprojectXY(x, y, "mercator");
    if (ll) pts.push(ll);
  }
  return pts;
}
function sampleVisualStraightLine(a, b, proj, steps = 40) {
  const pts = [];
  const pA = projectLonLat(a.lon, a.lat, proj);
  const pB = projectLonLat(b.lon, b.lat, proj);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pA.x + (pB.x - pA.x) * t;
    const y = pA.y + (pB.y - pA.y) * t;
    const ll = unprojectXY(x, y, proj);
    if (ll) pts.push(ll);
  }
  return pts;
}

// src/core/globe3d.ts
var SEG_X = 112;
var SEG_Y = 56;
var SPHERE_RADIUS = 1.65;
var MAP_SCALE = 2.65;
function buildAtlasTexture() {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#132a47");
  grad.addColorStop(0.25, "#0d213a");
  grad.addColorStop(0.5, "#0a1c34");
  grad.addColorStop(0.75, "#0d213a");
  grad.addColorStop(1, "#132a47");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 1.2;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = (lon + 180) / 360 * w;
    ctx.strokeStyle = lon === 0 ? "rgba(244, 196, 84, 0.42)" : "rgba(56, 217, 245, 0.16)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = (90 - lat) / 180 * h;
    ctx.strokeStyle = lat === 0 ? "rgba(244, 196, 84, 0.55)" : "rgba(56, 217, 245, 0.16)";
    ctx.lineWidth = lat === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (const land of WORLD_LANDMASSES) {
    for (const r of land.rings) {
      ctx.beginPath();
      r.forEach((pt, idx) => {
        const x = (pt.lon + 180) / 360 * w;
        const y = (90 - pt.lat) / 180 * h;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.save();
      ctx.shadowColor = "rgba(56, 217, 245, 0.45)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = land.name === "Antarctica" ? "#2c4866" : "#1b475c";
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = land.name === "Antarctica" ? "rgba(180, 220, 255, 0.16)" : "rgba(76, 232, 159, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "#5ee6ff";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "rgba(244, 196, 84, 0.72)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
var Globe3DRenderer = class {
  canvas;
  renderer;
  scene;
  camera;
  earthGroup;
  earthMesh;
  earthGeo;
  earthMat;
  atmoMesh;
  ringGroup;
  seamLines;
  tissotGroup;
  tissotEntries = [];
  // Precomputed vertex coordinates for smooth morphing
  vertLonLat;
  spherePos;
  projPos;
  // Live morph state
  currentUnwrap = 0;
  targetUnwrap = 0;
  fromProj = "mercator";
  toProj = "mercator";
  projBlend = 1;
  tissotVisible = true;
  // Interactive orbit rotation when folded
  rotY = -0.35;
  rotX = 0.22;
  velY = 0;
  velX = 0;
  isDragging = false;
  lastPointerX = 0;
  lastPointerY = 0;
  elapsed = 0;
  dirtyGeometry = true;
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 0.15, 5.4);
    const hemi = new THREE.HemisphereLight("#a8dcff", "#162740", 1.45);
    this.scene.add(hemi);
    const keyLight = new THREE.DirectionalLight("#fff5e4", 2.1);
    keyLight.position.set(4.5, 5.2, 6);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight("#38d9f5", 0.95);
    rimLight.position.set(-5, -2, -4);
    this.scene.add(rimLight);
    this.addStarDust();
    this.ringGroup = this.buildAstrolabeRings();
    this.scene.add(this.ringGroup);
    this.earthGroup = new THREE.Group();
    this.scene.add(this.earthGroup);
    const vertCount = (SEG_X + 1) * (SEG_Y + 1);
    this.vertLonLat = new Float32Array(vertCount * 2);
    this.spherePos = new Float32Array(vertCount * 3);
    this.projPos = {
      mercator: new Float32Array(vertCount * 3),
      robinson: new Float32Array(vertCount * 3),
      "gall-peters": new Float32Array(vertCount * 3)
    };
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];
    let vIdx = 0;
    for (let iy = 0; iy <= SEG_Y; iy++) {
      const v = iy / SEG_Y;
      const lat = -80 + v * 160;
      for (let ix = 0; ix <= SEG_X; ix++) {
        const u = ix / SEG_X;
        const lon = -180 + u * 360;
        this.vertLonLat[vIdx * 2] = lon;
        this.vertLonLat[vIdx * 2 + 1] = lat;
        const [sx, sy, sz] = lonLatToSphere3D(lon, lat, SPHERE_RADIUS);
        this.spherePos[vIdx * 3] = sx;
        this.spherePos[vIdx * 3 + 1] = sy;
        this.spherePos[vIdx * 3 + 2] = sz;
        positions[vIdx * 3] = sx;
        positions[vIdx * 3 + 1] = sy;
        positions[vIdx * 3 + 2] = sz;
        for (const pId of ["mercator", "robinson", "gall-peters"]) {
          const pt = projectLonLat(lon, lat, pId);
          this.projPos[pId][vIdx * 3] = pt.x * MAP_SCALE;
          this.projPos[pId][vIdx * 3 + 1] = pt.y * MAP_SCALE;
          this.projPos[pId][vIdx * 3 + 2] = 0;
        }
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = (lat + 90) / 180;
        vIdx++;
      }
    }
    for (let iy = 0; iy < SEG_Y; iy++) {
      for (let ix = 0; ix < SEG_X; ix++) {
        const a = iy * (SEG_X + 1) + ix;
        const b = a + 1;
        const c = a + (SEG_X + 1);
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    this.earthGeo = new THREE.BufferGeometry();
    this.earthGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.earthGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.earthGeo.setIndex(indices);
    this.earthGeo.computeVertexNormals();
    const atlasTex = buildAtlasTexture();
    this.earthMat = new THREE.MeshStandardMaterial({
      map: atlasTex,
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
      emissive: new THREE.Color("#0c2842"),
      emissiveIntensity: 0.32
    });
    this.earthMesh = new THREE.Mesh(this.earthGeo, this.earthMat);
    this.earthGroup.add(this.earthMesh);
    const atmoGeo = new THREE.SphereGeometry(SPHERE_RADIUS * 1.055, 48, 32);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0.72 },
        uColor: { value: new THREE.Color("#38d9f5") }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(0.68 - dot(vNormal, vViewDir), 0.0, 1.0), 2.4);
          gl_FragColor = vec4(uColor, rim * uOpacity);
        }
      `
    });
    this.atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.earthGroup.add(this.atmoMesh);
    const seamGeo = new THREE.BufferGeometry();
    const seamPos = new Float32Array((SEG_Y + 1) * 2 * 3);
    seamGeo.setAttribute("position", new THREE.BufferAttribute(seamPos, 3));
    const seamMat = new THREE.LineBasicMaterial({
      color: "#f4c454",
      transparent: true,
      opacity: 0.85
    });
    this.seamLines = new THREE.LineSegments(seamGeo, seamMat);
    this.earthGroup.add(this.seamLines);
    this.tissotGroup = new THREE.Group();
    this.earthGroup.add(this.tissotGroup);
    this.buildTissotRings();
    this.bindPointerEvents();
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    this.updateMorphGeometry();
    this.resize();
  }
  addStarDust() {
    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = -3 - Math.random() * 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: "#6cebff",
      size: 0.045,
      transparent: true,
      opacity: 0.42
    });
    this.scene.add(new THREE.Points(geo, mat));
  }
  buildAstrolabeRings() {
    const group = new THREE.Group();
    const outerGeo = new THREE.TorusGeometry(SPHERE_RADIUS * 1.24, 0.012, 12, 96);
    const goldMat = new THREE.MeshStandardMaterial({
      color: "#f4c454",
      roughness: 0.35,
      metalness: 0.78,
      emissive: "#6e4e10",
      emissiveIntensity: 0.35
    });
    const outerRing = new THREE.Mesh(outerGeo, goldMat);
    outerRing.rotation.x = Math.PI * 0.42;
    group.add(outerRing);
    const innerGeo = new THREE.TorusGeometry(SPHERE_RADIUS * 1.15, 8e-3, 12, 96);
    const cyanMat = new THREE.MeshStandardMaterial({
      color: "#38d9f5",
      roughness: 0.3,
      metalness: 0.5,
      emissive: "#146d85",
      emissiveIntensity: 0.45
    });
    const innerRing = new THREE.Mesh(innerGeo, cyanMat);
    innerRing.rotation.y = Math.PI * 0.25;
    innerRing.rotation.x = -Math.PI * 0.18;
    group.add(innerRing);
    return group;
  }
  buildTissotRings() {
    const lats = [-60, -30, 0, 30, 60];
    const lons = [-150, -90, -30, 30, 90, 150];
    const segs = 28;
    for (const lat of lats) {
      for (const lon of lons) {
        const geo = new THREE.BufferGeometry();
        const pts = new Float32Array(segs * 3);
        geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        const mat = new THREE.LineBasicMaterial({
          color: Math.abs(lat) >= 60 ? "#ff7b7b" : "#f4c454",
          transparent: true,
          opacity: 0.92
        });
        const line = new THREE.LineLoop(geo, mat);
        this.tissotGroup.add(line);
        this.tissotEntries.push({ lon, lat, line, geo });
      }
    }
  }
  bindPointerEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.currentUnwrap > 0.72) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.velX = 0;
      this.velY = 0;
      this.canvas.setPointerCapture?.(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.rotY += dx * 7e-3;
      this.rotX = Math.max(-1.05, Math.min(1.05, this.rotX + dy * 6e-3));
      this.velY = dx * 5e-4;
      this.velX = dy * 4e-4;
    });
    const endDrag = () => {
      this.isDragging = false;
    };
    this.canvas.addEventListener("pointerup", endDrag);
    this.canvas.addEventListener("pointercancel", endDrag);
  }
  setTargetUnwrap(val) {
    this.targetUnwrap = Math.max(0, Math.min(1, val));
  }
  setProjection(proj) {
    if (proj === this.toProj) return;
    this.fromProj = this.toProj;
    this.toProj = proj;
    this.projBlend = 0;
    this.dirtyGeometry = true;
  }
  setTissotVisible(visible) {
    this.tissotVisible = visible;
    this.tissotGroup.visible = visible;
  }
  getUnwrap() {
    return this.currentUnwrap;
  }
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
  updateMorphGeometry() {
    const posAttr = this.earthGeo.getAttribute("position");
    const arr = posAttr.array;
    const u = this.currentUnwrap;
    const t = u * u * (3 - 2 * u);
    const pb = this.projBlend * this.projBlend * (3 - 2 * this.projBlend);
    const pFrom = this.projPos[this.fromProj];
    const pTo = this.projPos[this.toProj];
    const vertCount = (SEG_X + 1) * (SEG_Y + 1);
    for (let i = 0; i < vertCount; i++) {
      const i3 = i * 3;
      const fx = pFrom[i3] + (pTo[i3] - pFrom[i3]) * pb;
      const fy = pFrom[i3 + 1] + (pTo[i3 + 1] - pFrom[i3 + 1]) * pb;
      const peelBulge = Math.sin(t * Math.PI) * 0.28 * (1 - Math.abs(fx / MAP_SCALE) * 0.5);
      arr[i3] = this.spherePos[i3] * (1 - t) + fx * t;
      arr[i3 + 1] = this.spherePos[i3 + 1] * (1 - t) + fy * t;
      arr[i3 + 2] = this.spherePos[i3 + 2] * (1 - t) + peelBulge;
    }
    posAttr.needsUpdate = true;
    this.earthGeo.computeVertexNormals();
    const seamAttr = this.seamLines.geometry.getAttribute("position");
    const sArr = seamAttr.array;
    let si = 0;
    for (let iy = 0; iy < SEG_Y; iy++) {
      const leftA = iy * (SEG_X + 1) * 3;
      const leftB = (iy + 1) * (SEG_X + 1) * 3;
      sArr[si++] = arr[leftA];
      sArr[si++] = arr[leftA + 1];
      sArr[si++] = arr[leftA + 2] + 0.015;
      sArr[si++] = arr[leftB];
      sArr[si++] = arr[leftB + 1];
      sArr[si++] = arr[leftB + 2] + 0.015;
    }
    seamAttr.needsUpdate = true;
    this.seamLines.material.opacity = 0.25 + 0.75 * Math.sin(t * Math.PI + 0.2);
    this.updateTissotRings(t, pb);
    this.dirtyGeometry = false;
  }
  updateTissotRings(t, pb) {
    const segs = 28;
    const baseAngRad = 5.5 * (Math.PI / 180);
    for (const entry of this.tissotEntries) {
      const posAttr = entry.geo.getAttribute("position");
      const arr = posAttr.array;
      const tFrom = computeTissot(entry.lon, entry.lat, this.fromProj);
      const tTo = computeTissot(entry.lon, entry.lat, this.toProj);
      const phi = entry.lat * (Math.PI / 180);
      const lam = entry.lon * (Math.PI / 180);
      const [cx, cy, cz] = lonLatToSphere3D(entry.lon, entry.lat, SPHERE_RADIUS + 0.025);
      const ex = Math.cos(lam);
      const ey = 0;
      const ez = -Math.sin(lam);
      const nx = -Math.sin(phi) * Math.sin(lam);
      const ny = Math.cos(phi);
      const nz = -Math.sin(phi) * Math.cos(lam);
      const sphereR = SPHERE_RADIUS * baseAngRad;
      const fx = tFrom.x + (tTo.x - tFrom.x) * pb;
      const fy = tFrom.y + (tTo.y - tFrom.y) * pb;
      const a = Math.min(3.4, tFrom.semiMajor + (tTo.semiMajor - tFrom.semiMajor) * pb);
      const b = Math.min(3.4, tFrom.semiMinor + (tTo.semiMinor - tFrom.semiMinor) * pb);
      const ang = tFrom.angleRad + (tTo.angleRad - tFrom.angleRad) * pb;
      const flatBase = baseAngRad / Math.PI * MAP_SCALE;
      const areaDist = tFrom.areaScale + (tTo.areaScale - tFrom.areaScale) * pb;
      const mat = entry.line.material;
      if (t > 0.25 && areaDist > 2.2) {
        mat.color.set("#ff6b6b");
      } else if (t > 0.25 && a / Math.max(0.01, b) > 1.6) {
        mat.color.set("#ffaa55");
      } else {
        mat.color.set("#f4c454");
      }
      for (let i = 0; i < segs; i++) {
        const theta = i / segs * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        const sx = cx + (ex * ct + nx * st) * sphereR;
        const sy = cy + (ey * ct + ny * st) * sphereR;
        const sz = cz + (ez * ct + nz * st) * sphereR;
        const lx = a * flatBase * ct;
        const ly = b * flatBase * st;
        const px = fx * MAP_SCALE + (lx * Math.cos(ang) - ly * Math.sin(ang));
        const py = fy * MAP_SCALE + (lx * Math.sin(ang) + ly * Math.cos(ang));
        const pz = 0.045;
        arr[i * 3] = sx * (1 - t) + px * t;
        arr[i * 3 + 1] = sy * (1 - t) + py * t;
        arr[i * 3 + 2] = sz * (1 - t) + pz * t;
      }
      posAttr.needsUpdate = true;
    }
  }
  update(dt, autoSpin) {
    this.elapsed += dt;
    const diffU = this.targetUnwrap - this.currentUnwrap;
    if (Math.abs(diffU) > 5e-4) {
      this.currentUnwrap += diffU * Math.min(1, dt * 6.5);
      this.dirtyGeometry = true;
    } else if (this.currentUnwrap !== this.targetUnwrap) {
      this.currentUnwrap = this.targetUnwrap;
      this.dirtyGeometry = true;
    }
    if (this.projBlend < 1) {
      this.projBlend = Math.min(1, this.projBlend + dt * 3.4);
      this.dirtyGeometry = true;
    }
    if (this.dirtyGeometry) {
      this.updateMorphGeometry();
    }
    const u = this.currentUnwrap;
    if (!this.isDragging) {
      if (autoSpin && u < 0.2) {
        this.rotY += dt * 0.24;
      } else {
        this.rotY += this.velY;
        this.rotX = Math.max(-1.05, Math.min(1.05, this.rotX + this.velX));
        this.velY *= Math.pow(0.08, dt);
        this.velX *= Math.pow(0.08, dt);
      }
    }
    while (this.rotY > Math.PI) this.rotY -= Math.PI * 2;
    while (this.rotY < -Math.PI) this.rotY += Math.PI * 2;
    const flatBlend = Math.min(1, u * 1.4);
    this.earthGroup.rotation.y = this.rotY * (1 - flatBlend);
    this.earthGroup.rotation.x = this.rotX * (1 - flatBlend);
    const atmoMat = this.atmoMesh.material;
    atmoMat.uniforms.uOpacity.value = 0.72 * Math.max(0, 1 - u * 1.7);
    this.atmoMesh.visible = u < 0.65;
    this.ringGroup.rotation.z = this.elapsed * 0.08;
    this.ringGroup.rotation.y = Math.sin(this.elapsed * 0.25) * 0.15;
    const ringScale = 1 + u * 0.42;
    this.ringGroup.scale.setScalar(ringScale);
    this.ringGroup.visible = u < 0.78;
    const aspect = this.camera.aspect || 1.77;
    const narrowBoost = aspect < 1.35 ? 1.35 / Math.max(0.7, aspect) * 0.85 : 0;
    const targetZ = 5 + u * 2.15 + narrowBoost;
    this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, dt * 6);
    this.camera.position.y = 0.12 * (1 - u);
    this.camera.lookAt(0, 0, 0);
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.earthGeo.dispose();
    this.earthMat.map?.dispose();
    this.earthMat.dispose();
    this.renderer.dispose();
  }
};

// src/core/map2d.ts
var Map2DRenderer = class {
  canvas;
  ctx;
  cb;
  mode = "compare";
  projection = "mercator";
  tissotVisible = true;
  scaleLat = 60;
  elapsed = 0;
  // Mode 2: Draggable countries
  countries = [];
  selectedId = "greenland";
  draggingId = null;
  dragOffsetLon = 0;
  dragOffsetLat = 0;
  // Mode 4: Precision Delivery
  deliveryIdx = 0;
  shipSailing = false;
  shipT = 0;
  shipSuccess = false;
  shipPath = [];
  shipBearingDeg = 270;
  // Mode 5: Distortion Safari
  safariIdx = 0;
  pointerScreen = null;
  safariFound = false;
  safariPulse = 0;
  constructor(canvas, cb) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.cb = cb;
    this.resetCountries();
    this.setupDeliveryRoute(0);
    this.bindPointer();
    this.resize();
  }
  resetCountries() {
    this.countries = INTERACTIVE_COUNTRIES.map((spec) => {
      const inflation = getAreaDistortionAtLat(spec.centroid.lat, this.projection);
      return {
        spec,
        currentLon: spec.centroid.lon,
        currentLat: spec.centroid.lat,
        inflationFactor: inflation,
        apparentAreaKm2: Math.round(spec.trueAreaKm2 * inflation)
      };
    });
    this.selectedId = "greenland";
    this.emitSelectedCountry();
  }
  applyComparePreset(preset) {
    this.resetCountries();
    if (preset === "greenland-africa") {
      const gl = this.countries.find((c) => c.spec.id === "greenland");
      if (gl) {
        gl.currentLon = 18;
        gl.currentLat = 2;
        this.selectedId = "greenland";
      }
    } else {
      const ak = this.countries.find((c) => c.spec.id === "alaska");
      if (ak) {
        ak.currentLon = -102;
        ak.currentLat = 23;
        this.selectedId = "alaska";
      }
    }
    this.recomputeCountryMetrics();
    this.emitSelectedCountry();
  }
  recomputeCountryMetrics() {
    for (const c of this.countries) {
      const inflation = getAreaDistortionAtLat(c.currentLat, this.projection);
      c.inflationFactor = inflation;
      c.apparentAreaKm2 = Math.round(c.spec.trueAreaKm2 * inflation);
    }
  }
  emitSelectedCountry() {
    const found = this.countries.find((c) => c.spec.id === this.selectedId) || this.countries[0];
    if (found) this.cb.onCountryChange(found);
  }
  getSelectedCountry() {
    return this.countries.find((c) => c.spec.id === this.selectedId) || this.countries[0];
  }
  setMode(mode) {
    this.mode = mode;
    this.draggingId = null;
    if (mode === "compare") {
      this.recomputeCountryMetrics();
      this.emitSelectedCountry();
    } else if (mode === "delivery") {
      this.setupDeliveryRoute(this.deliveryIdx);
    } else if (mode === "safari") {
      this.safariFound = false;
    }
  }
  setProjection(proj) {
    this.projection = proj;
    this.recomputeCountryMetrics();
    if (this.mode === "compare") {
      this.emitSelectedCountry();
    }
    if (this.mode === "delivery" && !this.shipSailing) {
      this.shipT = 0;
    }
  }
  setTissotVisible(on) {
    this.tissotVisible = on;
  }
  setScaleLat(lat) {
    this.scaleLat = Math.max(0, Math.min(75, lat));
  }
  setupDeliveryRoute(idx) {
    this.deliveryIdx = idx % DELIVERY_ROUTES.length;
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    this.shipBearingDeg = computeRhumbBearing(route.from, route.to);
    this.shipSailing = false;
    this.shipT = 0;
    this.shipSuccess = false;
    this.shipPath = [];
  }
  getDeliveryIndex() {
    return this.deliveryIdx;
  }
  getShipProgress() {
    return this.shipT;
  }
  launchShip() {
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    this.shipSailing = true;
    this.shipT = 0;
    if (this.projection === "mercator") {
      this.shipSuccess = true;
      this.shipPath = sampleRhumbLine(route.from, route.to, 48);
    } else {
      this.shipSuccess = false;
      const straight = sampleVisualStraightLine(route.from, route.to, this.projection, 48);
      this.shipPath = straight.map((pt, i) => {
        const f = i / Math.max(1, straight.length - 1);
        const drift = Math.sin(f * Math.PI * 0.85) * (route.from.lat >= 0 ? -12 : 12);
        return {
          lon: pt.lon,
          lat: Math.max(-75, Math.min(75, pt.lat + drift * f))
        };
      });
    }
  }
  setSafariIndex(idx) {
    this.safariIdx = idx % SAFARI_TARGETS.length;
    this.safariFound = false;
    this.safariPulse = 0;
  }
  getSafariIndex() {
    return this.safariIdx;
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  getViewport() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const leftPad = w >= 920 ? 334 : w >= 680 ? 260 : 18;
    const rightPad = w >= 920 ? 28 : 16;
    const topPad = h >= 500 ? 74 : 56;
    const bottomPad = h >= 500 ? 96 : 64;
    const availW = Math.max(220, w - leftPad - rightPad);
    const availH = Math.max(160, h - topPad - bottomPad);
    const scale = Math.min(availW / 2.04, availH / 1.38);
    return {
      cx: leftPad + availW * 0.5,
      cy: topPad + availH * 0.5,
      halfW: scale,
      halfH: scale
    };
  }
  lonLatToScreen(lon, lat, vp) {
    const p = projectLonLat(lon, lat, this.projection);
    return {
      x: vp.cx + p.x * vp.halfW,
      y: vp.cy - p.y * vp.halfH
    };
  }
  screenToLonLat(sx, sy, vp) {
    const nx = (sx - vp.cx) / vp.halfW;
    const ny = (vp.cy - sy) / vp.halfH;
    return unprojectXY(nx, ny, this.projection);
  }
  bindPointer() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    this.canvas.addEventListener("pointerdown", (e) => {
      const pos = getPos(e);
      this.pointerScreen = pos;
      const vp = this.getViewport();
      if (this.mode === "compare") {
        const hit = this.hitTestCountry(pos, vp);
        if (hit) {
          this.draggingId = hit.spec.id;
          this.selectedId = hit.spec.id;
          const idx = this.countries.indexOf(hit);
          if (idx >= 0) {
            this.countries.splice(idx, 1);
            this.countries.push(hit);
          }
          const ll = this.screenToLonLat(pos.x, pos.y, vp);
          if (ll) {
            this.dragOffsetLon = hit.currentLon - ll.lon;
            this.dragOffsetLat = hit.currentLat - ll.lat;
          }
          this.canvas.setPointerCapture?.(e.pointerId);
          this.cb.onPickup();
          this.emitSelectedCountry();
        }
      } else if (this.mode === "safari" && !this.safariFound) {
        const ll = this.screenToLonLat(pos.x, pos.y, vp);
        if (ll) this.evaluateSafariClick(ll);
      }
    });
    this.canvas.addEventListener("pointermove", (e) => {
      const pos = getPos(e);
      this.pointerScreen = pos;
      if (this.mode === "compare" && this.draggingId) {
        const vp = this.getViewport();
        const ll = this.screenToLonLat(pos.x, pos.y, vp);
        const entry = this.countries.find((c) => c.spec.id === this.draggingId);
        if (ll && entry) {
          entry.currentLon = Math.max(-165, Math.min(165, ll.lon + this.dragOffsetLon));
          entry.currentLat = Math.max(-68, Math.min(75, ll.lat + this.dragOffsetLat));
          const inflation = getAreaDistortionAtLat(entry.currentLat, this.projection);
          entry.inflationFactor = inflation;
          entry.apparentAreaKm2 = Math.round(entry.spec.trueAreaKm2 * inflation);
          this.emitSelectedCountry();
        }
      }
    });
    const endDrag = () => {
      if (this.draggingId) {
        this.draggingId = null;
        this.cb.onDrop();
      }
    };
    this.canvas.addEventListener("pointerup", endDrag);
    this.canvas.addEventListener("pointercancel", endDrag);
  }
  hitTestCountry(pos, vp) {
    for (let i = this.countries.length - 1; i >= 0; i--) {
      const entry = this.countries[i];
      for (const poly of entry.spec.polygons) {
        const relocated = relocateRingOnSphere(
          poly,
          entry.spec.centroid.lon,
          entry.spec.centroid.lat,
          entry.currentLon,
          entry.currentLat
        );
        const pts = relocated.map((pt) => this.lonLatToScreen(pt.lon, pt.lat, vp));
        if (pointInPolygon(pos, pts)) return entry;
      }
      const cPt = this.lonLatToScreen(entry.currentLon, entry.currentLat, vp);
      if (Math.hypot(pos.x - cPt.x, pos.y - cPt.y) < 34) return entry;
    }
    return null;
  }
  evaluateSafariClick(ll) {
    const target = SAFARI_TARGETS[this.safariIdx];
    const dLon = Math.abs(ll.lon - target.target.lon);
    const dLat = Math.abs(ll.lat - target.target.lat);
    const dist = Math.hypot(dLon * 0.75, dLat);
    if (dist <= target.radiusDeg) {
      this.safariFound = true;
      this.safariPulse = 1;
      this.cb.onSafariClick(true, target.revealNote, target.points);
    } else {
      const tissot = computeTissot(ll.lon, ll.lat, this.projection);
      this.cb.onSafariClick(
        false,
        `Not quite! At ${Math.round(Math.abs(ll.lat))}\xB0${ll.lat >= 0 ? "N" : "S"}, area scale is ${tissot.areaScale.toFixed(1)}\xD7. Keep scanning!`,
        0
      );
    }
  }
  update(dt) {
    this.elapsed += dt;
    if (this.safariPulse > 0) {
      this.safariPulse = Math.max(0, this.safariPulse - dt * 1.4);
    }
    if (this.mode === "delivery" && this.shipSailing) {
      this.shipT = Math.min(1, this.shipT + dt * 0.42);
      if (this.shipT >= 1) {
        this.shipSailing = false;
        const route = DELIVERY_ROUTES[this.deliveryIdx];
        if (this.shipSuccess) {
          this.cb.onDeliveryComplete(
            true,
            `Arrived in ${route.toName}! Mercator kept your ${Math.round(this.shipBearingDeg)}\xB0 compass bearing dead straight.`,
            route.points
          );
        } else {
          this.cb.onDeliveryComplete(
            false,
            `Ship drifted off-port! Straight lines on ${this.projection === "robinson" ? "Robinson" : "Gall-Peters"} do NOT hold constant compass bearings. Try Mercator!`,
            0
          );
        }
      }
    }
  }
  render() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    const vp = this.getViewport();
    this.drawMapBoundary(ctx, vp);
    this.drawGraticule(ctx, vp);
    this.drawBaseLandmasses(ctx, vp);
    if (this.tissotVisible) {
      this.drawTissotOverlay(ctx, vp);
    }
    if (this.mode === "compare") {
      this.drawScaleLatitudeGauge(ctx, vp);
      this.drawDraggableCountries(ctx, vp);
    } else if (this.mode === "delivery") {
      this.drawDeliveryOverlay(ctx, vp);
    } else if (this.mode === "safari") {
      this.drawSafariOverlay(ctx, vp);
    } else if (this.mode === "match") {
      this.drawMatchHighlights(ctx, vp);
    }
  }
  drawMapBoundary(ctx, vp) {
    ctx.save();
    ctx.beginPath();
    const maxLat = this.projection === "mercator" ? 80 : 88;
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const lat = -maxLat + i / steps * (2 * maxLat);
      const p = this.lonLatToScreen(-180, lat, vp);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const lat = -maxLat + i / steps * (2 * maxLat);
      const p = this.lonLatToScreen(180, lat, vp);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(vp.cx, vp.cy - vp.halfH * 0.7, vp.cx, vp.cy + vp.halfH * 0.7);
    grad.addColorStop(0, "#10243d");
    grad.addColorStop(0.5, "#0a192e");
    grad.addColorStop(1, "#10243d");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 217, 245, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  drawGraticule(ctx, vp) {
    const maxLat = this.projection === "mercator" ? 80 : 85;
    ctx.save();
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -maxLat; lat <= maxLat; lat += 5) {
        const p = this.lonLatToScreen(lon, lat, vp);
        if (lat === -maxLat) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = lon === 0 ? "rgba(244, 196, 84, 0.36)" : "rgba(56, 217, 245, 0.14)";
      ctx.lineWidth = lon === 0 ? 1.4 : 1;
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 10) {
        const p = this.lonLatToScreen(lon, lat, vp);
        if (lon === -180) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = lat === 0 ? "rgba(244, 196, 84, 0.55)" : "rgba(56, 217, 245, 0.16)";
      ctx.lineWidth = lat === 0 ? 1.8 : 1;
      if (lat === 0) ctx.setLineDash([8, 6]);
      else ctx.setLineDash([]);
      ctx.stroke();
      const edge = this.lonLatToScreen(180, lat, vp);
      ctx.fillStyle = lat === 0 ? "#f4c454" : "rgba(152, 178, 204, 0.72)";
      ctx.font = "11px SpaceMono, monospace";
      ctx.textAlign = "right";
      ctx.fillText(lat === 0 ? "EQ 0\xB0" : `${Math.abs(lat)}\xB0${lat > 0 ? "N" : "S"}`, edge.x - 6, edge.y - 4);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  drawBaseLandmasses(ctx, vp) {
    ctx.save();
    for (const land of WORLD_LANDMASSES) {
      for (const poly of land.rings) {
        ctx.beginPath();
        poly.forEach((pt, idx) => {
          const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
          if (idx === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        });
        ctx.closePath();
        ctx.fillStyle = this.mode === "compare" ? "rgba(26, 62, 86, 0.55)" : "rgba(28, 76, 98, 0.78)";
        ctx.fill();
        ctx.strokeStyle = this.mode === "compare" ? "rgba(94, 230, 255, 0.35)" : "rgba(94, 230, 255, 0.72)";
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  drawTissotOverlay(ctx, vp) {
    const lats = [-60, -30, 0, 30, 60];
    const lons = [-150, -90, -30, 30, 90, 150];
    const basePx = vp.halfW * 0.032;
    ctx.save();
    for (const lat of lats) {
      for (const lon of lons) {
        const td = computeTissot(lon, lat, this.projection);
        const cx = vp.cx + td.x * vp.halfW;
        const cy = vp.cy - td.y * vp.halfH;
        const rx = Math.min(vp.halfW * 0.14, td.semiMajor * basePx);
        const ry = Math.min(vp.halfW * 0.14, td.semiMinor * basePx);
        const highArea = td.areaScale > 2.2;
        const highShear = td.shapeRatio > 1.55;
        const stroke = highArea ? "#ff6b6b" : highShear ? "#ffad5a" : "#f4c454";
        const fill = highArea ? "rgba(255, 107, 107, 0.18)" : highShear ? "rgba(255, 173, 90, 0.16)" : "rgba(244, 196, 84, 0.14)";
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-td.angleRad);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  drawScaleLatitudeGauge(ctx, vp) {
    const lat = this.scaleLat;
    const pLeft = this.lonLatToScreen(-180, lat, vp);
    const pRight = this.lonLatToScreen(180, lat, vp);
    const factor = getAreaDistortionAtLat(lat, this.projection);
    ctx.save();
    ctx.strokeStyle = "rgba(244, 196, 84, 0.8)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const barBasePx = vp.halfW * 0.075;
    const linearScale = Math.sqrt(factor);
    const barPx = Math.min(vp.halfW * 0.32, barBasePx * linearScale);
    const boxW = Math.max(158, barPx + 24);
    const bx = pRight.x - boxW - 46;
    const by = pLeft.y - 12;
    ctx.fillStyle = "rgba(11, 21, 37, 0.9)";
    ctx.strokeStyle = "rgba(244, 196, 84, 0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 22, boxW, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4c454";
    ctx.font = "bold 11px SpaceMono, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`LAT ${lat}\xB0N  AREA ${factor.toFixed(1)}\xD7`, bx + 2, by - 8);
    ctx.fillStyle = "#38d9f5";
    ctx.fillRect(bx + 2, by, barPx, 5);
    ctx.restore();
  }
  drawDraggableCountries(ctx, vp) {
    ctx.save();
    for (const entry of this.countries) {
      const isSelected = entry.spec.id === this.selectedId;
      const isDragging = entry.spec.id === this.draggingId;
      for (const poly of entry.spec.polygons) {
        const relocated = relocateRingOnSphere(
          poly,
          entry.spec.centroid.lon,
          entry.spec.centroid.lat,
          entry.currentLon,
          entry.currentLat
        );
        ctx.beginPath();
        relocated.forEach((pt, idx) => {
          const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
          if (idx === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        });
        ctx.closePath();
        if (isDragging || isSelected) {
          ctx.shadowColor = entry.spec.stroke;
          ctx.shadowBlur = isDragging ? 18 : 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = entry.spec.color;
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#ffffff" : entry.spec.stroke;
        ctx.lineWidth = isSelected ? 2.4 : 1.7;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      const cPt = this.lonLatToScreen(entry.currentLon, entry.currentLat, vp);
      const label = `${entry.spec.name} (${entry.inflationFactor.toFixed(1)}\xD7)`;
      ctx.font = "bold 11.5px ChakraPetch, sans-serif";
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = isSelected ? "rgba(9, 19, 34, 0.92)" : "rgba(9, 19, 34, 0.72)";
      ctx.strokeStyle = isSelected ? entry.spec.stroke : "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cPt.x - tw * 0.5 - 7, cPt.y - 10, tw + 14, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#eef6ff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cPt.x, cPt.y);
    }
    ctx.restore();
  }
  drawDeliveryOverlay(ctx, vp) {
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    const pFrom = this.lonLatToScreen(route.from.lon, route.from.lat, vp);
    const pTo = this.lonLatToScreen(route.to.lon, route.to.lat, vp);
    ctx.save();
    const rhumbPts = sampleRhumbLine(route.from, route.to, 44);
    ctx.beginPath();
    rhumbPts.forEach((pt, idx) => {
      const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
      if (idx === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.strokeStyle = "rgba(56, 217, 245, 0.75)";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (this.projection !== "mercator") {
      ctx.beginPath();
      ctx.moveTo(pFrom.x, pFrom.y);
      ctx.lineTo(pTo.x, pTo.y);
      ctx.strokeStyle = "rgba(255, 107, 107, 0.65)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (this.shipPath.length > 1) {
      const idxF = this.shipT * (this.shipPath.length - 1);
      const maxIdx = Math.floor(idxF);
      ctx.beginPath();
      for (let i = 0; i <= maxIdx; i++) {
        const s = this.lonLatToScreen(this.shipPath[i].lon, this.shipPath[i].lat, vp);
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      }
      ctx.strokeStyle = this.shipSuccess ? "#4ce89f" : "#ff6b6b";
      ctx.lineWidth = 3;
      ctx.stroke();
      const curPt = this.shipPath[Math.min(this.shipPath.length - 1, maxIdx)];
      const shipPos = this.lonLatToScreen(curPt.lon, curPt.lat, vp);
      this.drawShipMarker(ctx, shipPos.x, shipPos.y);
    } else {
      this.drawShipMarker(ctx, pFrom.x, pFrom.y);
    }
    this.drawPortPin(ctx, pFrom.x, pFrom.y, route.fromName, "#38d9f5");
    this.drawPortPin(ctx, pTo.x, pTo.y, route.toName, "#f4c454");
    const rx = vp.cx + vp.halfW * 0.84;
    const ry = vp.cy + vp.halfH * 0.44;
    ctx.beginPath();
    ctx.arc(rx, ry, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(11, 21, 37, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 196, 84, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const rad = (this.shipBearingDeg - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(rad) * 22, ry + Math.sin(rad) * 22);
    ctx.strokeStyle = "#38d9f5";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#f4c454";
    ctx.font = "bold 10px SpaceMono, monospace";
    ctx.textAlign = "center";
    ctx.fillText("N", rx, ry - 18);
    ctx.fillText(`${Math.round(this.shipBearingDeg)}\xB0`, rx, ry + 40);
    ctx.restore();
  }
  drawPortPin(ctx, x, y, label, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = "bold 12px ChakraPetch, sans-serif";
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(9, 19, 34, 0.9)";
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5 - 6, y - 28, tw + 12, 18, 5);
    ctx.fill();
    ctx.fillStyle = "#eef6ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y - 19);
    ctx.restore();
  }
  drawShipMarker(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = "#f4c454";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#f4c454";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawSafariOverlay(ctx, vp) {
    const target = SAFARI_TARGETS[this.safariIdx];
    if (this.safariFound) {
      const tp = this.lonLatToScreen(target.target.lon, target.target.lat, vp);
      const pulseR = 24 + Math.sin(this.elapsed * 5) * 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = "#4ce89f";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "rgba(76, 232, 159, 0.22)";
      ctx.fill();
      ctx.restore();
    }
    if (this.pointerScreen) {
      const ll = this.screenToLonLat(this.pointerScreen.x, this.pointerScreen.y, vp);
      if (ll) {
        const td = computeTissot(ll.lon, ll.lat, this.projection);
        const basePx = vp.halfW * 0.04;
        const rx = Math.min(vp.halfW * 0.16, td.semiMajor * basePx);
        const ry = Math.min(vp.halfW * 0.16, td.semiMinor * basePx);
        ctx.save();
        ctx.translate(this.pointerScreen.x, this.pointerScreen.y);
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(56, 217, 245, 0.72)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.rotate(-td.angleRad);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = td.areaScale > 2.2 ? "rgba(255, 107, 107, 0.28)" : "rgba(244, 196, 84, 0.24)";
        ctx.fill();
        ctx.strokeStyle = td.areaScale > 2.2 ? "#ff6b6b" : "#f4c454";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        const read = `AREA ${td.areaScale.toFixed(1)}\xD7 | SHAPE ${td.shapeRatio.toFixed(1)}:1`;
        ctx.font = "bold 11px SpaceMono, monospace";
        const tw = ctx.measureText(read).width;
        ctx.fillStyle = "rgba(9, 19, 34, 0.92)";
        ctx.strokeStyle = "rgba(56, 217, 245, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5 - 8, -56, tw + 16, 20, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#38d9f5";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(read, 0, -46);
        ctx.restore();
      }
    }
  }
  drawMatchHighlights(ctx, vp) {
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.8);
    ctx.save();
    ctx.font = "bold 13px ChakraPetch, sans-serif";
    ctx.textAlign = "center";
    const caption = this.projection === "mercator" ? "PREVIEW: MERCATOR \u2014 Straight compass lines, inflated polar areas" : this.projection === "gall-peters" ? "PREVIEW: GALL-PETERS \u2014 Equal-area everywhere, stretched equatorial shapes" : "PREVIEW: ROBINSON \u2014 Balanced compromise for general world atlases";
    const tw = ctx.measureText(caption).width;
    const bx = vp.cx;
    const by = vp.cy - vp.halfH * 0.68 - 14;
    ctx.fillStyle = `rgba(11, 21, 37, ${0.78 + pulse * 0.14})`;
    ctx.strokeStyle = "rgba(244, 196, 84, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - tw * 0.5 - 12, by - 11, tw + 24, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4c454";
    ctx.textBaseline = "middle";
    ctx.fillText(caption, bx, by);
    ctx.restore();
  }
};
function pointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < (xj - xi) * (p.y - yi) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// src/main.ts
var ProjectionDistortionLab = class {
  audio = new LabAudio();
  globe;
  map2d;
  timer = new THREE2.Timer();
  paused = false;
  matchIdx = 0;
  matchAnswered = false;
  lastTickLat = 60;
  lastUnwrapTick = 0;
  state = {
    screen: "title",
    mode: "unwrap",
    projection: "mercator",
    unwrap: 0,
    tissotVisible: true,
    scaleLat: 60,
    score: 0,
    bestScore: 0,
    lives: 3,
    completedStations: [],
    player: {
      selectedCountry: "greenland",
      dragLat: 72,
      shipProgress: 0,
      challengeRound: 1
    }
  };
  // DOM refs
  globeCanvas = document.getElementById("globe-canvas");
  mapCanvas = document.getElementById("map-canvas");
  titleOverlay = document.getElementById("title-overlay");
  startBtn = document.getElementById("start-btn");
  hud = document.getElementById("hud");
  hudScore = document.getElementById("hud-score");
  tissotBtn = document.getElementById("tissot-btn");
  audioBtn = document.getElementById("audio-btn");
  unwrapWrap = document.getElementById("unwrap-slider-wrap");
  unwrapSlider = document.getElementById("unwrap-slider");
  unwrapVal = document.getElementById("unwrap-val");
  unwrapAnimBtn = document.getElementById("unwrap-anim-btn");
  scaleWrap = document.getElementById("scale-slider-wrap");
  scaleSlider = document.getElementById("scale-slider");
  scaleVal = document.getElementById("scale-val");
  cardKicker = document.getElementById("card-kicker");
  cardTitle = document.getElementById("card-title");
  cardBody = document.getElementById("card-body");
  cardStats = document.getElementById("card-stats");
  cardActions = document.getElementById("card-actions");
  cardFeedback = document.getElementById("card-feedback");
  noteBadges = document.getElementById("note-badges");
  noteText = document.getElementById("note-text");
  constructor() {
    this.globe = new Globe3DRenderer(this.globeCanvas);
    this.map2d = new Map2DRenderer(this.mapCanvas, {
      onCountryChange: (entry) => this.updateCompareCard(entry),
      onPickup: () => this.audio.play("pickup"),
      onDrop: () => this.audio.play("drop"),
      onDeliveryComplete: (ok, msg, pts) => this.handleDeliveryComplete(ok, msg, pts),
      onSafariClick: (hit, msg, pts) => this.handleSafariResult(hit, msg, pts)
    });
    this.bindUI();
    this.hydrateSave();
    this.updateCartographerNote();
    this.refreshStationUI();
    this.registerWindowHandle();
    window.addEventListener("resize", () => {
      this.globe.resize();
      this.map2d.resize();
    });
    requestAnimationFrame((t) => this.loop(t));
  }
  async hydrateSave() {
    const saved = await loadState("progress", {
      bestScore: 0,
      completedStations: []
    });
    this.state.bestScore = saved.bestScore || 0;
    this.state.completedStations = Array.isArray(saved.completedStations) ? saved.completedStations : [];
  }
  persistSave() {
    if (this.state.score > this.state.bestScore) {
      this.state.bestScore = this.state.score;
    }
    void saveState("progress", {
      bestScore: this.state.bestScore,
      completedStations: this.state.completedStations
    });
  }
  bindUI() {
    this.startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.startGame();
    });
    this.titleOverlay.addEventListener("click", () => {
      this.startGame();
    });
    document.querySelectorAll(".station-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        if (mode) this.setMode(mode);
      });
    });
    document.querySelectorAll(".proj-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const proj = btn.dataset.proj;
        if (proj) this.setProjection(proj);
      });
    });
    this.tissotBtn.addEventListener("click", () => {
      this.toggleTissot();
    });
    this.audioBtn.addEventListener("click", () => {
      const muted = this.audio.toggleMute();
      this.audioBtn.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    });
    this.unwrapSlider.addEventListener("input", () => {
      const val = Number(this.unwrapSlider.value) / 100;
      this.setUnwrap(val);
      const step = Math.round(val * 12);
      if (step !== this.lastUnwrapTick) {
        this.lastUnwrapTick = step;
        this.audio.play("tick", 0.9 + val * 0.35);
      }
    });
    this.unwrapAnimBtn.addEventListener("click", () => {
      const next = this.state.unwrap < 0.5 ? 1 : 0;
      this.audio.play("whoosh", next === 1 ? 1 : 0.85);
      this.setUnwrap(next);
    });
    this.scaleSlider.addEventListener("input", () => {
      const lat = Number(this.scaleSlider.value);
      this.state.scaleLat = lat;
      this.scaleVal.textContent = `${lat}\xB0N`;
      this.map2d.setScaleLat(lat);
      if (Math.abs(lat - this.lastTickLat) >= 5) {
        this.lastTickLat = lat;
        this.audio.play("tick", 0.85 + lat / 75 * 0.4);
      }
    });
    window.addEventListener("keydown", (e) => {
      if (this.state.screen === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (e.key === "1") this.setMode("unwrap");
      else if (e.key === "2") this.setMode("compare");
      else if (e.key === "3") this.setMode("match");
      else if (e.key === "4") this.setMode("delivery");
      else if (e.key === "5") this.setMode("safari");
      else if (e.key.toLowerCase() === "t") this.toggleTissot();
      else if (e.key.toLowerCase() === "m") this.setProjection("mercator");
      else if (e.key.toLowerCase() === "r") this.setProjection("robinson");
      else if (e.key.toLowerCase() === "g") this.setProjection("gall-peters");
      else if (e.code === "Space" && this.state.mode === "unwrap") {
        e.preventDefault();
        this.unwrapAnimBtn.click();
      }
    });
  }
  startGame() {
    if (this.state.screen === "playing") return;
    this.state.screen = "playing";
    this.titleOverlay.classList.add("hidden");
    this.hud.classList.remove("hidden");
    void this.audio.initAndUnlock();
    this.audio.play("whoosh", 1.05);
    this.globe.resize();
    this.map2d.resize();
    this.refreshStationUI();
  }
  setMode(mode) {
    if (this.state.mode === mode && this.state.screen === "playing") return;
    this.state.mode = mode;
    this.audio.play("click");
    document.querySelectorAll(".station-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });
    const is3D = mode === "unwrap";
    this.mapCanvas.classList.toggle("hidden-layer", is3D);
    this.globeCanvas.classList.toggle("dimmed-layer", !is3D);
    this.unwrapWrap.classList.toggle("hidden", !is3D);
    this.scaleWrap.classList.toggle("hidden", mode !== "compare");
    this.map2d.setMode(mode);
    if (mode === "safari") {
      const target = SAFARI_TARGETS[this.map2d.getSafariIndex()];
      this.setProjection(target.projection, true);
    }
    this.cardActions.dataset.owner = "";
    this.hideFeedback();
    this.refreshStationUI();
  }
  setProjection(proj, silent = false) {
    this.state.projection = proj;
    if (!silent) this.audio.play("click", 1.08);
    document.querySelectorAll(".proj-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.proj === proj);
    });
    this.globe.setProjection(proj);
    this.map2d.setProjection(proj);
    this.updateCartographerNote();
    if (this.state.mode === "unwrap") {
      this.refreshUnwrapCard();
    } else if (this.state.mode === "delivery") {
      this.refreshDeliveryCard();
    }
  }
  setUnwrap(val) {
    const clamped = Math.max(0, Math.min(1, val));
    this.state.unwrap = clamped;
    this.globe.setTargetUnwrap(clamped);
    this.unwrapSlider.value = String(Math.round(clamped * 100));
    this.unwrapVal.textContent = `${Math.round(clamped * 100)}%`;
    this.unwrapAnimBtn.textContent = clamped < 0.5 ? "Peel Flat" : "Fold Globe";
    if (this.state.mode === "unwrap") {
      this.refreshUnwrapCard();
    }
  }
  toggleTissot(force) {
    this.state.tissotVisible = force !== void 0 ? force : !this.state.tissotVisible;
    this.globe.setTissotVisible(this.state.tissotVisible);
    this.map2d.setTissotVisible(this.state.tissotVisible);
    this.tissotBtn.textContent = this.state.tissotVisible ? "\u25CE Tissot: ON" : "\u25CE Tissot: OFF";
    this.tissotBtn.classList.toggle("active-toggle", this.state.tissotVisible);
    this.audio.play("click", this.state.tissotVisible ? 1.15 : 0.9);
  }
  addScore(points, stationTag) {
    if (points <= 0) return;
    this.state.score += points;
    this.hudScore.textContent = String(this.state.score);
    if (stationTag && !this.state.completedStations.includes(stationTag)) {
      this.state.completedStations.push(stationTag);
    }
    this.persistSave();
  }
  showFeedback(ok, message) {
    this.cardFeedback.textContent = message;
    this.cardFeedback.className = `feedback-banner show ${ok ? "ok" : "bad"}`;
  }
  hideFeedback() {
    this.cardFeedback.className = "feedback-banner";
    this.cardFeedback.textContent = "";
  }
  updateCartographerNote() {
    const meta = PROJECTION_META[this.state.projection];
    this.noteBadges.innerHTML = meta.badges.map((b) => `<span class="badge ${b.kind}">${b.label}</span>`).join("");
    this.noteText.textContent = meta.note;
  }
  refreshStationUI() {
    if (this.state.mode === "unwrap") {
      this.refreshUnwrapCard();
    } else if (this.state.mode === "compare") {
      this.updateCompareCard(this.map2d.getSelectedCountry());
    } else if (this.state.mode === "match") {
      this.refreshMatchCard();
    } else if (this.state.mode === "delivery") {
      this.refreshDeliveryCard();
    } else if (this.state.mode === "safari") {
      this.refreshSafariCard();
    }
  }
  refreshUnwrapCard() {
    const meta = PROJECTION_META[this.state.projection];
    const polarDist = getAreaDistortionAtLat(72, this.state.projection);
    this.cardKicker.textContent = "STATION 1 \u2022 3D GLOBE UNWRAP";
    this.cardTitle.textContent = `${meta.name} (${meta.year})`;
    this.cardBody.textContent = this.state.unwrap < 0.3 ? "Drag the 3D Earth to inspect the true sphere. Pull UNWRAP or click Peel Flat to flatten it onto the table." : "Watch Tissot\u2019s circles morph! Switch projections below to compare how each flat map trades area vs. shape.";
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Unwrap State</span><span class="v cyan">${Math.round(this.state.unwrap * 100)}%</span></div>
      <div class="stat-box"><span class="k">72\xB0N Area Scale</span><span class="v ${polarDist > 2 ? "coral" : "mint"}">${polarDist.toFixed(1)}\xD7</span></div>
    `;
    this.cardActions.innerHTML = "";
    const peelBtn = document.createElement("button");
    peelBtn.className = "mini-btn gold";
    peelBtn.textContent = this.state.unwrap < 0.5 ? "Peel Globe Flat" : "Fold Back to 3D";
    peelBtn.onclick = () => this.unwrapAnimBtn.click();
    this.cardActions.appendChild(peelBtn);
    const nextBtn = document.createElement("button");
    nextBtn.className = "mini-btn";
    nextBtn.textContent = "Try Drag Lab \u2192";
    nextBtn.onclick = () => this.setMode("compare");
    this.cardActions.appendChild(nextBtn);
  }
  updateCompareCard(entry) {
    this.state.player.selectedCountry = entry.spec.id;
    this.state.player.dragLat = Math.round(entry.currentLat);
    if (this.state.mode !== "compare") return;
    this.cardKicker.textContent = "STATION 2 \u2022 TRUE-SIZE DRAG LAB";
    this.cardTitle.textContent = entry.spec.name;
    this.cardBody.textContent = entry.spec.fact;
    const trueM = (entry.spec.trueAreaKm2 / 1e6).toFixed(2);
    const appM = (entry.apparentAreaKm2 / 1e6).toFixed(2);
    const latStr = `${Math.round(Math.abs(entry.currentLat))}\xB0${entry.currentLat >= 0 ? "N" : "S"}`;
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">True Area</span><span class="v mint">${trueM}M km\xB2</span></div>
      <div class="stat-box"><span class="k">Apparent Area</span><span class="v ${entry.inflationFactor > 2 ? "coral" : "gold"}">${appM}M km\xB2</span></div>
      <div class="stat-box"><span class="k">Latitude</span><span class="v cyan">${latStr}</span></div>
      <div class="stat-box"><span class="k">Inflation</span><span class="v ${entry.inflationFactor > 2 ? "coral" : "mint"}">${entry.inflationFactor.toFixed(2)}\xD7</span></div>
    `;
    if (this.cardActions.dataset.owner !== "compare") {
      this.cardActions.innerHTML = "";
      this.cardActions.dataset.owner = "compare";
      const b1 = document.createElement("button");
      b1.className = "mini-btn gold";
      b1.textContent = "Greenland \u2192 Africa";
      b1.onclick = () => {
        this.audio.play("whoosh", 1.15);
        this.map2d.applyComparePreset("greenland-africa");
      };
      const b2 = document.createElement("button");
      b2.className = "mini-btn gold";
      b2.textContent = "Alaska \u2192 Mexico";
      b2.onclick = () => {
        this.audio.play("whoosh", 1.15);
        this.map2d.applyComparePreset("alaska-mexico");
      };
      const b3 = document.createElement("button");
      b3.className = "mini-btn";
      b3.textContent = "Reset Map";
      b3.onclick = () => {
        this.audio.play("click");
        this.map2d.resetCountries();
      };
      this.cardActions.append(b1, b2, b3);
    }
  }
  refreshMatchCard() {
    const mission = MATCH_MISSIONS[this.matchIdx];
    this.state.player.challengeRound = this.matchIdx + 1;
    this.cardKicker.textContent = `STATION 3 \u2022 PROJECTION MATCH (${this.matchIdx + 1}/${MATCH_MISSIONS.length})`;
    this.cardTitle.textContent = mission.title;
    this.cardBody.textContent = mission.brief;
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Previewing</span><span class="v cyan">${PROJECTION_META[this.state.projection].name}</span></div>
      <div class="stat-box"><span class="k">Reward</span><span class="v">+${mission.points} pts</span></div>
    `;
    this.cardActions.innerHTML = "";
    if (!this.matchAnswered) {
      const lockBtn = document.createElement("button");
      lockBtn.className = "mini-btn gold";
      lockBtn.textContent = `Lock In ${PROJECTION_META[this.state.projection].name}`;
      lockBtn.onclick = () => this.submitMatchAnswer();
      this.cardActions.appendChild(lockBtn);
    } else {
      const nextBtn = document.createElement("button");
      nextBtn.className = "mini-btn gold";
      nextBtn.textContent = this.matchIdx + 1 < MATCH_MISSIONS.length ? "Next Mission \u2192" : "Replay Match";
      nextBtn.onclick = () => {
        this.matchIdx = (this.matchIdx + 1) % MATCH_MISSIONS.length;
        this.matchAnswered = false;
        this.hideFeedback();
        this.audio.play("click");
        this.refreshMatchCard();
      };
      this.cardActions.appendChild(nextBtn);
    }
  }
  submitMatchAnswer() {
    const mission = MATCH_MISSIONS[this.matchIdx];
    if (this.state.projection === mission.answer) {
      this.matchAnswered = true;
      this.audio.play("success");
      this.addScore(mission.points, `match-${mission.id}`);
      this.showFeedback(true, `Correct! ${mission.explanation}`);
      this.refreshMatchCard();
    } else {
      this.audio.play("error");
      this.showFeedback(
        false,
        `Not ${PROJECTION_META[this.state.projection].name}. Check the Tissot circles & Cartographer's Note, then switch projections below!`
      );
    }
  }
  refreshDeliveryCard() {
    const idx = this.map2d.getDeliveryIndex();
    const route = DELIVERY_ROUTES[idx];
    this.state.player.challengeRound = idx + 1;
    this.cardKicker.textContent = `STATION 4 \u2022 PRECISION DELIVERY (${idx + 1}/${DELIVERY_ROUTES.length})`;
    this.cardTitle.textContent = `${route.fromName} \u2192 ${route.toName}`;
    this.cardBody.textContent = route.hint;
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Active Chart</span><span class="v ${this.state.projection === "mercator" ? "mint" : "coral"}">${PROJECTION_META[this.state.projection].name}</span></div>
      <div class="stat-box"><span class="k">Course Type</span><span class="v cyan">${this.state.projection === "mercator" ? "True Rhumb" : "Curved Drift"}</span></div>
    `;
    this.cardActions.innerHTML = "";
    const sailBtn = document.createElement("button");
    sailBtn.className = "mini-btn gold";
    sailBtn.textContent = "Set Sail!";
    sailBtn.onclick = () => {
      this.hideFeedback();
      this.audio.play("whoosh", 1.1);
      this.map2d.launchShip();
    };
    this.cardActions.appendChild(sailBtn);
    const nextBtn = document.createElement("button");
    nextBtn.className = "mini-btn";
    nextBtn.textContent = "Next Route";
    nextBtn.onclick = () => {
      this.hideFeedback();
      this.audio.play("click");
      this.map2d.setupDeliveryRoute(idx + 1);
      this.refreshDeliveryCard();
    };
    this.cardActions.appendChild(nextBtn);
  }
  handleDeliveryComplete(ok, message, points) {
    if (ok) {
      this.audio.play("success");
      this.addScore(points, `delivery-${this.map2d.getDeliveryIndex()}`);
      this.showFeedback(true, message);
    } else {
      this.audio.play("error");
      this.showFeedback(false, message);
    }
  }
  refreshSafariCard() {
    const idx = this.map2d.getSafariIndex();
    const target = SAFARI_TARGETS[idx];
    this.state.player.challengeRound = idx + 1;
    this.cardKicker.textContent = `STATION 5 \u2022 DISTORTION SAFARI (${idx + 1}/${SAFARI_TARGETS.length})`;
    this.cardTitle.textContent = "Spot the Stretch Trap";
    this.cardBody.textContent = target.prompt;
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Map Mode</span><span class="v cyan">${PROJECTION_META[target.projection].name}</span></div>
      <div class="stat-box"><span class="k">Reward</span><span class="v">+${target.points} pts</span></div>
    `;
    this.cardActions.innerHTML = "";
    const nextBtn = document.createElement("button");
    nextBtn.className = "mini-btn gold";
    nextBtn.textContent = "Next Trap \u2192";
    nextBtn.onclick = () => {
      const nextIdx = (idx + 1) % SAFARI_TARGETS.length;
      this.map2d.setSafariIndex(nextIdx);
      this.setProjection(SAFARI_TARGETS[nextIdx].projection, true);
      this.hideFeedback();
      this.audio.play("click");
      this.refreshSafariCard();
    };
    this.cardActions.appendChild(nextBtn);
  }
  handleSafariResult(hit, message, points) {
    if (hit) {
      this.audio.play("success");
      this.addScore(points, `safari-${this.map2d.getSafariIndex()}`);
      this.showFeedback(true, message);
    } else {
      this.audio.play("error");
      this.showFeedback(false, message);
    }
  }
  step(dt) {
    const clamped = Math.min(0.05, Math.max(0, dt));
    const autoSpin = this.state.screen === "title" || this.state.mode === "unwrap" && this.state.unwrap < 0.15;
    this.globe.update(clamped, autoSpin);
    if (this.state.mode !== "unwrap") {
      this.map2d.update(clamped);
      this.state.player.shipProgress = Number(this.map2d.getShipProgress().toFixed(2));
    }
  }
  loop(time) {
    this.timer.update(time);
    const dt = this.timer.getDelta();
    if (!this.paused) {
      this.step(dt);
    }
    this.globe.render();
    if (this.state.mode !== "unwrap") {
      this.map2d.render();
    }
    requestAnimationFrame((t) => this.loop(t));
  }
  registerWindowHandle() {
    window.game = {
      state: this.state,
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.step(1 / 60);
        }
        this.globe.render();
        if (this.state.mode !== "unwrap") {
          this.map2d.render();
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      setMode: (mode) => this.setMode(mode),
      setProjection: (proj) => this.setProjection(proj),
      setUnwrap: (val) => this.setUnwrap(val),
      toggleTissot: (on) => this.toggleTissot(on),
      startGame: () => this.startGame()
    };
  }
};
async function boot() {
  try {
    await document.fonts.ready;
  } catch {
  }
  new ProjectionDistortionLab();
}
void boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9jb3JlL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb3JlL2NoYWxsZW5nZXMudHMiLCAiLi4vc3JjL2NvcmUvZ2xvYmUzZC50cyIsICIuLi9zcmMvY29yZS9nZW9EYXRhLnRzIiwgIi4uL3NyYy9jb3JlL3Byb2plY3Rpb25zLnRzIiwgIi4uL3NyYy9jb3JlL21hcDJkLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2NvcmUvYXVkaW8nO1xuaW1wb3J0IHsgREVMSVZFUllfUk9VVEVTLCBNQVRDSF9NSVNTSU9OUywgU0FGQVJJX1RBUkdFVFMgfSBmcm9tICcuL2NvcmUvY2hhbGxlbmdlcyc7XG5pbXBvcnQgeyBHbG9iZTNEUmVuZGVyZXIgfSBmcm9tICcuL2NvcmUvZ2xvYmUzZCc7XG5pbXBvcnQgeyB0eXBlIERyYWdnYWJsZUNvdW50cnlTdGF0ZSwgTWFwMkRSZW5kZXJlciB9IGZyb20gJy4vY29yZS9tYXAyZCc7XG5pbXBvcnQgeyBnZXRBcmVhRGlzdG9ydGlvbkF0TGF0LCBQUk9KRUNUSU9OX01FVEEgfSBmcm9tICcuL2NvcmUvcHJvamVjdGlvbnMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGUsIExhYk1vZGUsIFByb2plY3Rpb25JZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICBjb21wbGV0ZWRTdGF0aW9uczogc3RyaW5nW107XG59XG5cbmNsYXNzIFByb2plY3Rpb25EaXN0b3J0aW9uTGFiIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICBwcml2YXRlIGdsb2JlOiBHbG9iZTNEUmVuZGVyZXI7XG4gIHByaXZhdGUgbWFwMmQ6IE1hcDJEUmVuZGVyZXI7XG4gIHByaXZhdGUgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIG1hdGNoSWR4ID0gMDtcbiAgcHJpdmF0ZSBtYXRjaEFuc3dlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tMYXQgPSA2MDtcbiAgcHJpdmF0ZSBsYXN0VW53cmFwVGljayA9IDA7XG5cbiAgcHVibGljIHN0YXRlOiBHYW1lU3RhdGUgPSB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIG1vZGU6ICd1bndyYXAnLFxuICAgIHByb2plY3Rpb246ICdtZXJjYXRvcicsXG4gICAgdW53cmFwOiAwLFxuICAgIHRpc3NvdFZpc2libGU6IHRydWUsXG4gICAgc2NhbGVMYXQ6IDYwLFxuICAgIHNjb3JlOiAwLFxuICAgIGJlc3RTY29yZTogMCxcbiAgICBsaXZlczogMyxcbiAgICBjb21wbGV0ZWRTdGF0aW9uczogW10sXG4gICAgcGxheWVyOiB7XG4gICAgICBzZWxlY3RlZENvdW50cnk6ICdncmVlbmxhbmQnLFxuICAgICAgZHJhZ0xhdDogNzIsXG4gICAgICBzaGlwUHJvZ3Jlc3M6IDAsXG4gICAgICBjaGFsbGVuZ2VSb3VuZDogMSxcbiAgICB9LFxuICB9O1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgZ2xvYmVDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvYmUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgbWFwQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGlzc290QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rpc3NvdC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBhdWRpb0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdWRpby1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHVud3JhcFdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndW53cmFwLXNsaWRlci13cmFwJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdW53cmFwU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Vud3JhcC1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHVud3JhcFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1bndyYXAtdmFsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHVud3JhcEFuaW1CdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndW53cmFwLWFuaW0tYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY2FsZVdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NhbGUtc2xpZGVyLXdyYXAnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBzY2FsZVNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2FsZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNjYWxlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxlLXZhbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcblxuICBwcml2YXRlIGNhcmRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1raWNrZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC10aXRsZScpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWJvZHknKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkU3RhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1zdGF0cycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGNhcmRBY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtYWN0aW9ucycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGNhcmRGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWZlZWRiYWNrJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBub3RlQmFkZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGUtYmFkZ2VzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgbm90ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZS10ZXh0JykgYXMgSFRNTFBhcmFncmFwaEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5nbG9iZSA9IG5ldyBHbG9iZTNEUmVuZGVyZXIodGhpcy5nbG9iZUNhbnZhcyk7XG4gICAgdGhpcy5tYXAyZCA9IG5ldyBNYXAyRFJlbmRlcmVyKHRoaXMubWFwQ2FudmFzLCB7XG4gICAgICBvbkNvdW50cnlDaGFuZ2U6IChlbnRyeSkgPT4gdGhpcy51cGRhdGVDb21wYXJlQ2FyZChlbnRyeSksXG4gICAgICBvblBpY2t1cDogKCkgPT4gdGhpcy5hdWRpby5wbGF5KCdwaWNrdXAnKSxcbiAgICAgIG9uRHJvcDogKCkgPT4gdGhpcy5hdWRpby5wbGF5KCdkcm9wJyksXG4gICAgICBvbkRlbGl2ZXJ5Q29tcGxldGU6IChvaywgbXNnLCBwdHMpID0+IHRoaXMuaGFuZGxlRGVsaXZlcnlDb21wbGV0ZShvaywgbXNnLCBwdHMpLFxuICAgICAgb25TYWZhcmlDbGljazogKGhpdCwgbXNnLCBwdHMpID0+IHRoaXMuaGFuZGxlU2FmYXJpUmVzdWx0KGhpdCwgbXNnLCBwdHMpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kVUkoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy51cGRhdGVDYXJ0b2dyYXBoZXJOb3RlKCk7XG4gICAgdGhpcy5yZWZyZXNoU3RhdGlvblVJKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvYmUucmVzaXplKCk7XG4gICAgICB0aGlzLm1hcDJkLnJlc2l6ZSgpO1xuICAgIH0pO1xuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPigncHJvZ3Jlc3MnLCB7XG4gICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICBjb21wbGV0ZWRTdGF0aW9uczogW10sXG4gICAgfSk7XG4gICAgdGhpcy5zdGF0ZS5iZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmUgfHwgMDtcbiAgICB0aGlzLnN0YXRlLmNvbXBsZXRlZFN0YXRpb25zID0gQXJyYXkuaXNBcnJheShzYXZlZC5jb21wbGV0ZWRTdGF0aW9ucykgPyBzYXZlZC5jb21wbGV0ZWRTdGF0aW9ucyA6IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLnN0YXRlLmJlc3RTY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgfVxuICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdwcm9ncmVzcycsIHtcbiAgICAgIGJlc3RTY29yZTogdGhpcy5zdGF0ZS5iZXN0U2NvcmUsXG4gICAgICBjb21wbGV0ZWRTdGF0aW9uczogdGhpcy5zdGF0ZS5jb21wbGV0ZWRTdGF0aW9ucyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIHN0YXJ0IGJ1dHRvbiAmIGNsaWNrLWFueXdoZXJlIGZhbGxiYWNrXG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTdGF0aW9uIHRhYnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0YXRpb24tYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG1vZGUgPSBidG4uZGF0YXNldC5tb2RlIGFzIExhYk1vZGU7XG4gICAgICAgIGlmIChtb2RlKSB0aGlzLnNldE1vZGUobW9kZSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFByb2plY3Rpb24gYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcucHJvai1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgcHJvaiA9IGJ0bi5kYXRhc2V0LnByb2ogYXMgUHJvamVjdGlvbklkO1xuICAgICAgICBpZiAocHJvaikgdGhpcy5zZXRQcm9qZWN0aW9uKHByb2opO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBUaXNzb3QgdG9nZ2xlXG4gICAgdGhpcy50aXNzb3RCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvZ2dsZVRpc3NvdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQXVkaW8gbXV0ZSB0b2dnbGVcbiAgICB0aGlzLmF1ZGlvQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYXVkaW9CdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICAvLyBVbndyYXAgc2xpZGVyXG4gICAgdGhpcy51bndyYXBTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy51bndyYXBTbGlkZXIudmFsdWUpIC8gMTAwO1xuICAgICAgdGhpcy5zZXRVbndyYXAodmFsKTtcbiAgICAgIGNvbnN0IHN0ZXAgPSBNYXRoLnJvdW5kKHZhbCAqIDEyKTtcbiAgICAgIGlmIChzdGVwICE9PSB0aGlzLmxhc3RVbndyYXBUaWNrKSB7XG4gICAgICAgIHRoaXMubGFzdFVud3JhcFRpY2sgPSBzdGVwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCAwLjkgKyB2YWwgKiAwLjM1KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMudW53cmFwQW5pbUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnN0YXRlLnVud3JhcCA8IDAuNSA/IDEgOiAwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCBuZXh0ID09PSAxID8gMS4wIDogMC44NSk7XG4gICAgICB0aGlzLnNldFVud3JhcChuZXh0KTtcbiAgICB9KTtcblxuICAgIC8vIEdsb2JhbCBTY2FsZSBzbGlkZXJcbiAgICB0aGlzLnNjYWxlU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgbGF0ID0gTnVtYmVyKHRoaXMuc2NhbGVTbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5zdGF0ZS5zY2FsZUxhdCA9IGxhdDtcbiAgICAgIHRoaXMuc2NhbGVWYWwudGV4dENvbnRlbnQgPSBgJHtsYXR9XHUwMEIwTmA7XG4gICAgICB0aGlzLm1hcDJkLnNldFNjYWxlTGF0KGxhdCk7XG4gICAgICBpZiAoTWF0aC5hYnMobGF0IC0gdGhpcy5sYXN0VGlja0xhdCkgPj0gNSkge1xuICAgICAgICB0aGlzLmxhc3RUaWNrTGF0ID0gbGF0O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCAwLjg1ICsgKGxhdCAvIDc1KSAqIDAuNCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEtNSBzdGF0aW9ucywgTS9SL0cgcHJvamVjdGlvbnMsIFQgdGlzc290LCBTcGFjZSB1bndyYXApXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuc2V0TW9kZSgndW53cmFwJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLnNldE1vZGUoJ2NvbXBhcmUnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc2V0TW9kZSgnbWF0Y2gnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNCcpIHRoaXMuc2V0TW9kZSgnZGVsaXZlcnknKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNScpIHRoaXMuc2V0TW9kZSgnc2FmYXJpJyk7XG4gICAgICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAndCcpIHRoaXMudG9nZ2xlVGlzc290KCk7XG4gICAgICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHRoaXMuc2V0UHJvamVjdGlvbignbWVyY2F0b3InKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdyJykgdGhpcy5zZXRQcm9qZWN0aW9uKCdyb2JpbnNvbicpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2cnKSB0aGlzLnNldFByb2plY3Rpb24oJ2dhbGwtcGV0ZXJzJyk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScgJiYgdGhpcy5zdGF0ZS5tb2RlID09PSAndW53cmFwJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudW53cmFwQW5pbUJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCAxLjA1KTtcbiAgICB0aGlzLmdsb2JlLnJlc2l6ZSgpO1xuICAgIHRoaXMubWFwMmQucmVzaXplKCk7XG4gICAgdGhpcy5yZWZyZXNoU3RhdGlvblVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBMYWJNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUubW9kZSA9PT0gbW9kZSAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5tb2RlID0gbW9kZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0YXRpb24tYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQubW9kZSA9PT0gbW9kZSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBpczNEID0gbW9kZSA9PT0gJ3Vud3JhcCc7XG4gICAgdGhpcy5tYXBDYW52YXMuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuLWxheWVyJywgaXMzRCk7XG4gICAgdGhpcy5nbG9iZUNhbnZhcy5jbGFzc0xpc3QudG9nZ2xlKCdkaW1tZWQtbGF5ZXInLCAhaXMzRCk7XG5cbiAgICB0aGlzLnVud3JhcFdyYXAuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzM0QpO1xuICAgIHRoaXMuc2NhbGVXcmFwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIG1vZGUgIT09ICdjb21wYXJlJyk7XG5cbiAgICB0aGlzLm1hcDJkLnNldE1vZGUobW9kZSk7XG4gICAgaWYgKG1vZGUgPT09ICdzYWZhcmknKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBTQUZBUklfVEFSR0VUU1t0aGlzLm1hcDJkLmdldFNhZmFyaUluZGV4KCldO1xuICAgICAgdGhpcy5zZXRQcm9qZWN0aW9uKHRhcmdldC5wcm9qZWN0aW9uLCB0cnVlKTtcbiAgICB9XG5cbiAgICB0aGlzLmNhcmRBY3Rpb25zLmRhdGFzZXQub3duZXIgPSAnJztcbiAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuICAgIHRoaXMucmVmcmVzaFN0YXRpb25VSSgpO1xuICB9XG5cbiAgcHVibGljIHNldFByb2plY3Rpb24ocHJvajogUHJvamVjdGlvbklkLCBzaWxlbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUucHJvamVjdGlvbiA9IHByb2o7XG4gICAgaWYgKCFzaWxlbnQpIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCAxLjA4KTtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcucHJvai1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5wcm9qID09PSBwcm9qKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZ2xvYmUuc2V0UHJvamVjdGlvbihwcm9qKTtcbiAgICB0aGlzLm1hcDJkLnNldFByb2plY3Rpb24ocHJvaik7XG4gICAgdGhpcy51cGRhdGVDYXJ0b2dyYXBoZXJOb3RlKCk7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5tb2RlID09PSAndW53cmFwJykge1xuICAgICAgdGhpcy5yZWZyZXNoVW53cmFwQ2FyZCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5tb2RlID09PSAnZGVsaXZlcnknKSB7XG4gICAgICB0aGlzLnJlZnJlc2hEZWxpdmVyeUNhcmQoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0VW53cmFwKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHZhbCkpO1xuICAgIHRoaXMuc3RhdGUudW53cmFwID0gY2xhbXBlZDtcbiAgICB0aGlzLmdsb2JlLnNldFRhcmdldFVud3JhcChjbGFtcGVkKTtcbiAgICB0aGlzLnVud3JhcFNsaWRlci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKGNsYW1wZWQgKiAxMDApKTtcbiAgICB0aGlzLnVud3JhcFZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoY2xhbXBlZCAqIDEwMCl9JWA7XG4gICAgdGhpcy51bndyYXBBbmltQnRuLnRleHRDb250ZW50ID0gY2xhbXBlZCA8IDAuNSA/ICdQZWVsIEZsYXQnIDogJ0ZvbGQgR2xvYmUnO1xuICAgIGlmICh0aGlzLnN0YXRlLm1vZGUgPT09ICd1bndyYXAnKSB7XG4gICAgICB0aGlzLnJlZnJlc2hVbndyYXBDYXJkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZVRpc3NvdChmb3JjZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnRpc3NvdFZpc2libGUgPSBmb3JjZSAhPT0gdW5kZWZpbmVkID8gZm9yY2UgOiAhdGhpcy5zdGF0ZS50aXNzb3RWaXNpYmxlO1xuICAgIHRoaXMuZ2xvYmUuc2V0VGlzc290VmlzaWJsZSh0aGlzLnN0YXRlLnRpc3NvdFZpc2libGUpO1xuICAgIHRoaXMubWFwMmQuc2V0VGlzc290VmlzaWJsZSh0aGlzLnN0YXRlLnRpc3NvdFZpc2libGUpO1xuICAgIHRoaXMudGlzc290QnRuLnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS50aXNzb3RWaXNpYmxlID8gJ1x1MjVDRSBUaXNzb3Q6IE9OJyA6ICdcdTI1Q0UgVGlzc290OiBPRkYnO1xuICAgIHRoaXMudGlzc290QnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS10b2dnbGUnLCB0aGlzLnN0YXRlLnRpc3NvdFZpc2libGUpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB0aGlzLnN0YXRlLnRpc3NvdFZpc2libGUgPyAxLjE1IDogMC45KTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkU2NvcmUocG9pbnRzOiBudW1iZXIsIHN0YXRpb25UYWc/OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAocG9pbnRzIDw9IDApIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IHBvaW50cztcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdGUuc2NvcmUpO1xuICAgIGlmIChzdGF0aW9uVGFnICYmICF0aGlzLnN0YXRlLmNvbXBsZXRlZFN0YXRpb25zLmluY2x1ZGVzKHN0YXRpb25UYWcpKSB7XG4gICAgICB0aGlzLnN0YXRlLmNvbXBsZXRlZFN0YXRpb25zLnB1c2goc3RhdGlvblRhZyk7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrKG9rOiBib29sZWFuLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmNhcmRGZWVkYmFjay50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5jYXJkRmVlZGJhY2suY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJhbm5lciBzaG93ICR7b2sgPyAnb2snIDogJ2JhZCd9YDtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuY2FyZEZlZWRiYWNrLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1iYW5uZXInO1xuICAgIHRoaXMuY2FyZEZlZWRiYWNrLnRleHRDb250ZW50ID0gJyc7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhcnRvZ3JhcGhlck5vdGUoKTogdm9pZCB7XG4gICAgY29uc3QgbWV0YSA9IFBST0pFQ1RJT05fTUVUQVt0aGlzLnN0YXRlLnByb2plY3Rpb25dO1xuICAgIHRoaXMubm90ZUJhZGdlcy5pbm5lckhUTUwgPSBtZXRhLmJhZGdlc1xuICAgICAgLm1hcCgoYikgPT4gYDxzcGFuIGNsYXNzPVwiYmFkZ2UgJHtiLmtpbmR9XCI+JHtiLmxhYmVsfTwvc3Bhbj5gKVxuICAgICAgLmpvaW4oJycpO1xuICAgIHRoaXMubm90ZVRleHQudGV4dENvbnRlbnQgPSBtZXRhLm5vdGU7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hTdGF0aW9uVUkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUubW9kZSA9PT0gJ3Vud3JhcCcpIHtcbiAgICAgIHRoaXMucmVmcmVzaFVud3JhcENhcmQoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUubW9kZSA9PT0gJ2NvbXBhcmUnKSB7XG4gICAgICB0aGlzLnVwZGF0ZUNvbXBhcmVDYXJkKHRoaXMubWFwMmQuZ2V0U2VsZWN0ZWRDb3VudHJ5KCkpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5tb2RlID09PSAnbWF0Y2gnKSB7XG4gICAgICB0aGlzLnJlZnJlc2hNYXRjaENhcmQoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUubW9kZSA9PT0gJ2RlbGl2ZXJ5Jykge1xuICAgICAgdGhpcy5yZWZyZXNoRGVsaXZlcnlDYXJkKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLm1vZGUgPT09ICdzYWZhcmknKSB7XG4gICAgICB0aGlzLnJlZnJlc2hTYWZhcmlDYXJkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoVW53cmFwQ2FyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gUFJPSkVDVElPTl9NRVRBW3RoaXMuc3RhdGUucHJvamVjdGlvbl07XG4gICAgY29uc3QgcG9sYXJEaXN0ID0gZ2V0QXJlYURpc3RvcnRpb25BdExhdCg3MiwgdGhpcy5zdGF0ZS5wcm9qZWN0aW9uKTtcbiAgICB0aGlzLmNhcmRLaWNrZXIudGV4dENvbnRlbnQgPSAnU1RBVElPTiAxIFx1MjAyMiAzRCBHTE9CRSBVTldSQVAnO1xuICAgIHRoaXMuY2FyZFRpdGxlLnRleHRDb250ZW50ID0gYCR7bWV0YS5uYW1lfSAoJHttZXRhLnllYXJ9KWA7XG4gICAgdGhpcy5jYXJkQm9keS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnN0YXRlLnVud3JhcCA8IDAuM1xuICAgICAgICA/ICdEcmFnIHRoZSAzRCBFYXJ0aCB0byBpbnNwZWN0IHRoZSB0cnVlIHNwaGVyZS4gUHVsbCBVTldSQVAgb3IgY2xpY2sgUGVlbCBGbGF0IHRvIGZsYXR0ZW4gaXQgb250byB0aGUgdGFibGUuJ1xuICAgICAgICA6ICdXYXRjaCBUaXNzb3RcdTIwMTlzIGNpcmNsZXMgbW9ycGghIFN3aXRjaCBwcm9qZWN0aW9ucyBiZWxvdyB0byBjb21wYXJlIGhvdyBlYWNoIGZsYXQgbWFwIHRyYWRlcyBhcmVhIHZzLiBzaGFwZS4nO1xuXG4gICAgdGhpcy5jYXJkU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4gY2xhc3M9XCJrXCI+VW53cmFwIFN0YXRlPC9zcGFuPjxzcGFuIGNsYXNzPVwidiBjeWFuXCI+JHtNYXRoLnJvdW5kKHRoaXMuc3RhdGUudW53cmFwICogMTAwKX0lPC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4gY2xhc3M9XCJrXCI+NzJcdTAwQjBOIEFyZWEgU2NhbGU8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2ICR7cG9sYXJEaXN0ID4gMiA/ICdjb3JhbCcgOiAnbWludCd9XCI+JHtwb2xhckRpc3QudG9GaXhlZCgxKX1cdTAwRDc8L3NwYW4+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmNhcmRBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHBlZWxCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBwZWVsQnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0biBnb2xkJztcbiAgICBwZWVsQnRuLnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS51bndyYXAgPCAwLjUgPyAnUGVlbCBHbG9iZSBGbGF0JyA6ICdGb2xkIEJhY2sgdG8gM0QnO1xuICAgIHBlZWxCdG4ub25jbGljayA9ICgpID0+IHRoaXMudW53cmFwQW5pbUJ0bi5jbGljaygpO1xuICAgIHRoaXMuY2FyZEFjdGlvbnMuYXBwZW5kQ2hpbGQocGVlbEJ0bik7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgbmV4dEJ0bi5jbGFzc05hbWUgPSAnbWluaS1idG4nO1xuICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSAnVHJ5IERyYWcgTGFiIFx1MjE5Mic7XG4gICAgbmV4dEJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5zZXRNb2RlKCdjb21wYXJlJyk7XG4gICAgdGhpcy5jYXJkQWN0aW9ucy5hcHBlbmRDaGlsZChuZXh0QnRuKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29tcGFyZUNhcmQoZW50cnk6IERyYWdnYWJsZUNvdW50cnlTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkQ291bnRyeSA9IGVudHJ5LnNwZWMuaWQ7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuZHJhZ0xhdCA9IE1hdGgucm91bmQoZW50cnkuY3VycmVudExhdCk7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5tb2RlICE9PSAnY29tcGFyZScpIHJldHVybjtcbiAgICB0aGlzLmNhcmRLaWNrZXIudGV4dENvbnRlbnQgPSAnU1RBVElPTiAyIFx1MjAyMiBUUlVFLVNJWkUgRFJBRyBMQUInO1xuICAgIHRoaXMuY2FyZFRpdGxlLnRleHRDb250ZW50ID0gZW50cnkuc3BlYy5uYW1lO1xuICAgIHRoaXMuY2FyZEJvZHkudGV4dENvbnRlbnQgPSBlbnRyeS5zcGVjLmZhY3Q7XG5cbiAgICBjb25zdCB0cnVlTSA9IChlbnRyeS5zcGVjLnRydWVBcmVhS20yIC8gMV8wMDBfMDAwKS50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IGFwcE0gPSAoZW50cnkuYXBwYXJlbnRBcmVhS20yIC8gMV8wMDBfMDAwKS50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IGxhdFN0ciA9IGAke01hdGgucm91bmQoTWF0aC5hYnMoZW50cnkuY3VycmVudExhdCkpfVx1MDBCMCR7ZW50cnkuY3VycmVudExhdCA+PSAwID8gJ04nIDogJ1MnfWA7XG5cbiAgICB0aGlzLmNhcmRTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5UcnVlIEFyZWE8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2IG1pbnRcIj4ke3RydWVNfU0ga21cdTAwQjI8L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5BcHBhcmVudCBBcmVhPC9zcGFuPjxzcGFuIGNsYXNzPVwidiAke2VudHJ5LmluZmxhdGlvbkZhY3RvciA+IDIgPyAnY29yYWwnIDogJ2dvbGQnfVwiPiR7YXBwTX1NIGttXHUwMEIyPC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4gY2xhc3M9XCJrXCI+TGF0aXR1ZGU8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2IGN5YW5cIj4ke2xhdFN0cn08L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5JbmZsYXRpb248L3NwYW4+PHNwYW4gY2xhc3M9XCJ2ICR7ZW50cnkuaW5mbGF0aW9uRmFjdG9yID4gMiA/ICdjb3JhbCcgOiAnbWludCd9XCI+JHtlbnRyeS5pbmZsYXRpb25GYWN0b3IudG9GaXhlZCgyKX1cdTAwRDc8L3NwYW4+PC9kaXY+XG4gICAgYDtcblxuICAgIGlmICh0aGlzLmNhcmRBY3Rpb25zLmRhdGFzZXQub3duZXIgIT09ICdjb21wYXJlJykge1xuICAgICAgdGhpcy5jYXJkQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICAgIHRoaXMuY2FyZEFjdGlvbnMuZGF0YXNldC5vd25lciA9ICdjb21wYXJlJztcblxuICAgICAgY29uc3QgYjEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGIxLmNsYXNzTmFtZSA9ICdtaW5pLWJ0biBnb2xkJztcbiAgICAgIGIxLnRleHRDb250ZW50ID0gJ0dyZWVubGFuZCBcdTIxOTIgQWZyaWNhJztcbiAgICAgIGIxLm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2hvb3NoJywgMS4xNSk7XG4gICAgICAgIHRoaXMubWFwMmQuYXBwbHlDb21wYXJlUHJlc2V0KCdncmVlbmxhbmQtYWZyaWNhJyk7XG4gICAgICB9O1xuXG4gICAgICBjb25zdCBiMiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYjIuY2xhc3NOYW1lID0gJ21pbmktYnRuIGdvbGQnO1xuICAgICAgYjIudGV4dENvbnRlbnQgPSAnQWxhc2thIFx1MjE5MiBNZXhpY28nO1xuICAgICAgYjIub25jbGljayA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCAxLjE1KTtcbiAgICAgICAgdGhpcy5tYXAyZC5hcHBseUNvbXBhcmVQcmVzZXQoJ2FsYXNrYS1tZXhpY28nKTtcbiAgICAgIH07XG5cbiAgICAgIGNvbnN0IGIzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBiMy5jbGFzc05hbWUgPSAnbWluaS1idG4nO1xuICAgICAgYjMudGV4dENvbnRlbnQgPSAnUmVzZXQgTWFwJztcbiAgICAgIGIzLm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5tYXAyZC5yZXNldENvdW50cmllcygpO1xuICAgICAgfTtcblxuICAgICAgdGhpcy5jYXJkQWN0aW9ucy5hcHBlbmQoYjEsIGIyLCBiMyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoTWF0Y2hDYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSBNQVRDSF9NSVNTSU9OU1t0aGlzLm1hdGNoSWR4XTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5jaGFsbGVuZ2VSb3VuZCA9IHRoaXMubWF0Y2hJZHggKyAxO1xuICAgIHRoaXMuY2FyZEtpY2tlci50ZXh0Q29udGVudCA9IGBTVEFUSU9OIDMgXHUyMDIyIFBST0pFQ1RJT04gTUFUQ0ggKCR7dGhpcy5tYXRjaElkeCArIDF9LyR7TUFUQ0hfTUlTU0lPTlMubGVuZ3RofSlgO1xuICAgIHRoaXMuY2FyZFRpdGxlLnRleHRDb250ZW50ID0gbWlzc2lvbi50aXRsZTtcbiAgICB0aGlzLmNhcmRCb2R5LnRleHRDb250ZW50ID0gbWlzc2lvbi5icmllZjtcbiAgICB0aGlzLmNhcmRTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5QcmV2aWV3aW5nPC9zcGFuPjxzcGFuIGNsYXNzPVwidiBjeWFuXCI+JHtQUk9KRUNUSU9OX01FVEFbdGhpcy5zdGF0ZS5wcm9qZWN0aW9uXS5uYW1lfTwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwia1wiPlJld2FyZDwvc3Bhbj48c3BhbiBjbGFzcz1cInZcIj4rJHttaXNzaW9uLnBvaW50c30gcHRzPC9zcGFuPjwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmNhcmRBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGlmICghdGhpcy5tYXRjaEFuc3dlcmVkKSB7XG4gICAgICBjb25zdCBsb2NrQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBsb2NrQnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0biBnb2xkJztcbiAgICAgIGxvY2tCdG4udGV4dENvbnRlbnQgPSBgTG9jayBJbiAke1BST0pFQ1RJT05fTUVUQVt0aGlzLnN0YXRlLnByb2plY3Rpb25dLm5hbWV9YDtcbiAgICAgIGxvY2tCdG4ub25jbGljayA9ICgpID0+IHRoaXMuc3VibWl0TWF0Y2hBbnN3ZXIoKTtcbiAgICAgIHRoaXMuY2FyZEFjdGlvbnMuYXBwZW5kQ2hpbGQobG9ja0J0bik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIG5leHRCdG4uY2xhc3NOYW1lID0gJ21pbmktYnRuIGdvbGQnO1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IHRoaXMubWF0Y2hJZHggKyAxIDwgTUFUQ0hfTUlTU0lPTlMubGVuZ3RoID8gJ05leHQgTWlzc2lvbiBcdTIxOTInIDogJ1JlcGxheSBNYXRjaCc7XG4gICAgICBuZXh0QnRuLm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMubWF0Y2hJZHggPSAodGhpcy5tYXRjaElkeCArIDEpICUgTUFUQ0hfTUlTU0lPTlMubGVuZ3RoO1xuICAgICAgICB0aGlzLm1hdGNoQW5zd2VyZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnJlZnJlc2hNYXRjaENhcmQoKTtcbiAgICAgIH07XG4gICAgICB0aGlzLmNhcmRBY3Rpb25zLmFwcGVuZENoaWxkKG5leHRCdG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0TWF0Y2hBbnN3ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IE1BVENIX01JU1NJT05TW3RoaXMubWF0Y2hJZHhdO1xuICAgIGlmICh0aGlzLnN0YXRlLnByb2plY3Rpb24gPT09IG1pc3Npb24uYW5zd2VyKSB7XG4gICAgICB0aGlzLm1hdGNoQW5zd2VyZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdWNjZXNzJyk7XG4gICAgICB0aGlzLmFkZFNjb3JlKG1pc3Npb24ucG9pbnRzLCBgbWF0Y2gtJHttaXNzaW9uLmlkfWApO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2sodHJ1ZSwgYENvcnJlY3QhICR7bWlzc2lvbi5leHBsYW5hdGlvbn1gKTtcbiAgICAgIHRoaXMucmVmcmVzaE1hdGNoQ2FyZCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJyk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhcbiAgICAgICAgZmFsc2UsXG4gICAgICAgIGBOb3QgJHtQUk9KRUNUSU9OX01FVEFbdGhpcy5zdGF0ZS5wcm9qZWN0aW9uXS5uYW1lfS4gQ2hlY2sgdGhlIFRpc3NvdCBjaXJjbGVzICYgQ2FydG9ncmFwaGVyJ3MgTm90ZSwgdGhlbiBzd2l0Y2ggcHJvamVjdGlvbnMgYmVsb3chYFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hEZWxpdmVyeUNhcmQoKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5tYXAyZC5nZXREZWxpdmVyeUluZGV4KCk7XG4gICAgY29uc3Qgcm91dGUgPSBERUxJVkVSWV9ST1VURVNbaWR4XTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5jaGFsbGVuZ2VSb3VuZCA9IGlkeCArIDE7XG4gICAgdGhpcy5jYXJkS2lja2VyLnRleHRDb250ZW50ID0gYFNUQVRJT04gNCBcdTIwMjIgUFJFQ0lTSU9OIERFTElWRVJZICgke2lkeCArIDF9LyR7REVMSVZFUllfUk9VVEVTLmxlbmd0aH0pYDtcbiAgICB0aGlzLmNhcmRUaXRsZS50ZXh0Q29udGVudCA9IGAke3JvdXRlLmZyb21OYW1lfSBcdTIxOTIgJHtyb3V0ZS50b05hbWV9YDtcbiAgICB0aGlzLmNhcmRCb2R5LnRleHRDb250ZW50ID0gcm91dGUuaGludDtcblxuICAgIHRoaXMuY2FyZFN0YXRzLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwia1wiPkFjdGl2ZSBDaGFydDwvc3Bhbj48c3BhbiBjbGFzcz1cInYgJHt0aGlzLnN0YXRlLnByb2plY3Rpb24gPT09ICdtZXJjYXRvcicgPyAnbWludCcgOiAnY29yYWwnfVwiPiR7UFJPSkVDVElPTl9NRVRBW3RoaXMuc3RhdGUucHJvamVjdGlvbl0ubmFtZX08L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5Db3Vyc2UgVHlwZTwvc3Bhbj48c3BhbiBjbGFzcz1cInYgY3lhblwiPiR7dGhpcy5zdGF0ZS5wcm9qZWN0aW9uID09PSAnbWVyY2F0b3InID8gJ1RydWUgUmh1bWInIDogJ0N1cnZlZCBEcmlmdCd9PC9zcGFuPjwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmNhcmRBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHNhaWxCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBzYWlsQnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0biBnb2xkJztcbiAgICBzYWlsQnRuLnRleHRDb250ZW50ID0gJ1NldCBTYWlsISc7XG4gICAgc2FpbEJ0bi5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2hvb3NoJywgMS4xKTtcbiAgICAgIHRoaXMubWFwMmQubGF1bmNoU2hpcCgpO1xuICAgIH07XG4gICAgdGhpcy5jYXJkQWN0aW9ucy5hcHBlbmRDaGlsZChzYWlsQnRuKTtcblxuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBuZXh0QnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0bic7XG4gICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9ICdOZXh0IFJvdXRlJztcbiAgICBuZXh0QnRuLm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5tYXAyZC5zZXR1cERlbGl2ZXJ5Um91dGUoaWR4ICsgMSk7XG4gICAgICB0aGlzLnJlZnJlc2hEZWxpdmVyeUNhcmQoKTtcbiAgICB9O1xuICAgIHRoaXMuY2FyZEFjdGlvbnMuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURlbGl2ZXJ5Q29tcGxldGUob2s6IGJvb2xlYW4sIG1lc3NhZ2U6IHN0cmluZywgcG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAob2spIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3VjY2VzcycpO1xuICAgICAgdGhpcy5hZGRTY29yZShwb2ludHMsIGBkZWxpdmVyeS0ke3RoaXMubWFwMmQuZ2V0RGVsaXZlcnlJbmRleCgpfWApO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2sodHJ1ZSwgbWVzc2FnZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGZhbHNlLCBtZXNzYWdlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hTYWZhcmlDYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMubWFwMmQuZ2V0U2FmYXJpSW5kZXgoKTtcbiAgICBjb25zdCB0YXJnZXQgPSBTQUZBUklfVEFSR0VUU1tpZHhdO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLmNoYWxsZW5nZVJvdW5kID0gaWR4ICsgMTtcbiAgICB0aGlzLmNhcmRLaWNrZXIudGV4dENvbnRlbnQgPSBgU1RBVElPTiA1IFx1MjAyMiBESVNUT1JUSU9OIFNBRkFSSSAoJHtpZHggKyAxfS8ke1NBRkFSSV9UQVJHRVRTLmxlbmd0aH0pYDtcbiAgICB0aGlzLmNhcmRUaXRsZS50ZXh0Q29udGVudCA9ICdTcG90IHRoZSBTdHJldGNoIFRyYXAnO1xuICAgIHRoaXMuY2FyZEJvZHkudGV4dENvbnRlbnQgPSB0YXJnZXQucHJvbXB0O1xuXG4gICAgdGhpcy5jYXJkU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4gY2xhc3M9XCJrXCI+TWFwIE1vZGU8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2IGN5YW5cIj4ke1BST0pFQ1RJT05fTUVUQVt0YXJnZXQucHJvamVjdGlvbl0ubmFtZX08L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cImtcIj5SZXdhcmQ8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2XCI+KyR7dGFyZ2V0LnBvaW50c30gcHRzPC9zcGFuPjwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmNhcmRBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBuZXh0QnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0biBnb2xkJztcbiAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gJ05leHQgVHJhcCBcdTIxOTInO1xuICAgIG5leHRCdG4ub25jbGljayA9ICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAoaWR4ICsgMSkgJSBTQUZBUklfVEFSR0VUUy5sZW5ndGg7XG4gICAgICB0aGlzLm1hcDJkLnNldFNhZmFyaUluZGV4KG5leHRJZHgpO1xuICAgICAgdGhpcy5zZXRQcm9qZWN0aW9uKFNBRkFSSV9UQVJHRVRTW25leHRJZHhdLnByb2plY3Rpb24sIHRydWUpO1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMucmVmcmVzaFNhZmFyaUNhcmQoKTtcbiAgICB9O1xuICAgIHRoaXMuY2FyZEFjdGlvbnMuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNhZmFyaVJlc3VsdChoaXQ6IGJvb2xlYW4sIG1lc3NhZ2U6IHN0cmluZywgcG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaGl0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuYWRkU2NvcmUocG9pbnRzLCBgc2FmYXJpLSR7dGhpcy5tYXAyZC5nZXRTYWZhcmlJbmRleCgpfWApO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2sodHJ1ZSwgbWVzc2FnZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGZhbHNlLCBtZXNzYWdlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGR0KSk7XG4gICAgY29uc3QgYXV0b1NwaW4gPSB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCAodGhpcy5zdGF0ZS5tb2RlID09PSAndW53cmFwJyAmJiB0aGlzLnN0YXRlLnVud3JhcCA8IDAuMTUpO1xuICAgIHRoaXMuZ2xvYmUudXBkYXRlKGNsYW1wZWQsIGF1dG9TcGluKTtcbiAgICBpZiAodGhpcy5zdGF0ZS5tb2RlICE9PSAndW53cmFwJykge1xuICAgICAgdGhpcy5tYXAyZC51cGRhdGUoY2xhbXBlZCk7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci5zaGlwUHJvZ3Jlc3MgPSBOdW1iZXIodGhpcy5tYXAyZC5nZXRTaGlwUHJvZ3Jlc3MoKS50b0ZpeGVkKDIpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3AodGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lci51cGRhdGUodGltZSk7XG4gICAgY29uc3QgZHQgPSB0aGlzLnRpbWVyLmdldERlbHRhKCk7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIH1cblxuICAgIHRoaXMuZ2xvYmUucmVuZGVyKCk7XG4gICAgaWYgKHRoaXMuc3RhdGUubW9kZSAhPT0gJ3Vud3JhcCcpIHtcbiAgICAgIHRoaXMubWFwMmQucmVuZGVyKCk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLnN0YXRlLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5nbG9iZS5yZW5kZXIoKTtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUubW9kZSAhPT0gJ3Vud3JhcCcpIHtcbiAgICAgICAgICB0aGlzLm1hcDJkLnJlbmRlcigpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNldE1vZGU6IChtb2RlOiBMYWJNb2RlKSA9PiB0aGlzLnNldE1vZGUobW9kZSksXG4gICAgICBzZXRQcm9qZWN0aW9uOiAocHJvajogUHJvamVjdGlvbklkKSA9PiB0aGlzLnNldFByb2plY3Rpb24ocHJvaiksXG4gICAgICBzZXRVbndyYXA6ICh2YWw6IG51bWJlcikgPT4gdGhpcy5zZXRVbndyYXAodmFsKSxcbiAgICAgIHRvZ2dsZVRpc3NvdDogKG9uPzogYm9vbGVhbikgPT4gdGhpcy50b2dnbGVUaXNzb3Qob24pLFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgIH07XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gRmFsbGJhY2sgaWYgZm9udHMgQVBJIHVuYXZhaWxhYmxlXG4gIH1cbiAgbmV3IFByb2plY3Rpb25EaXN0b3J0aW9uTGFiKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9ICd3aG9vc2gnIHwgJ3BpY2t1cCcgfCAnZHJvcCcgfCAndGljaycgfCAnc3VjY2VzcycgfCAnZXJyb3InIHwgJ2NsaWNrJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwcm9qZWN0aW9uX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdEFuZFVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9tdXNldW1fYW1iaWVudC5tcDMnLFxuICAgICAgICB3aG9vc2g6ICdhc3NldHMvYXVkaW8vdW53cmFwX3dob29zaC53YXYnLFxuICAgICAgICBwaWNrdXA6ICdhc3NldHMvYXVkaW8vcGlja3VwLndhdicsXG4gICAgICAgIGRyb3A6ICdhc3NldHMvYXVkaW8vZHJvcC53YXYnLFxuICAgICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3RpY2sud2F2JyxcbiAgICAgICAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zdWNjZXNzLndhdicsXG4gICAgICAgIGVycm9yOiAnYXNzZXRzL2F1ZGlvL2Vycm9yLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDcwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KHNmeDogU2Z4TmFtZSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICBjb25zdCBtaW5HYXBNcyA9IHNmeCA9PT0gJ3RpY2snID8gNTUgOiAyNTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoc2Z4LCB7IHJhdGUsIGppdHRlcjogc2Z4ID09PSAndGljaycgPyAwLjA0IDogMC4wMiwgbWluR2FwTXMgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTG9uTGF0LCBQcm9qZWN0aW9uSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWF0Y2hNaXNzaW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgYnJpZWY6IHN0cmluZztcbiAgYW5zd2VyOiBQcm9qZWN0aW9uSWQ7XG4gIGV4cGxhbmF0aW9uOiBzdHJpbmc7XG4gIHBvaW50czogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIERlbGl2ZXJ5Um91dGUge1xuICBpZDogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIGZyb21OYW1lOiBzdHJpbmc7XG4gIHRvTmFtZTogc3RyaW5nO1xuICBmcm9tOiBMb25MYXQ7XG4gIHRvOiBMb25MYXQ7XG4gIGhpbnQ6IHN0cmluZztcbiAgcG9pbnRzOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2FmYXJpVGFyZ2V0IHtcbiAgaWQ6IHN0cmluZztcbiAgcHJvamVjdGlvbjogUHJvamVjdGlvbklkO1xuICBwcm9tcHQ6IHN0cmluZztcbiAgdGFyZ2V0OiBMb25MYXQ7XG4gIHJhZGl1c0RlZzogbnVtYmVyO1xuICByZXZlYWxOb3RlOiBzdHJpbmc7XG4gIHBvaW50czogbnVtYmVyO1xufVxuXG5leHBvcnQgY29uc3QgTUFUQ0hfTUlTU0lPTlM6IE1hdGNoTWlzc2lvbltdID0gW1xuICB7XG4gICAgaWQ6ICduYXYtY2xpcHBlcicsXG4gICAgdGl0bGU6ICdPY2VhbiBOYXZpZ2F0aW9uIENoYXJ0JyxcbiAgICBicmllZjogJ0EgbWFyaXRpbWUgZmxlZXQgbmVlZHMgYSBjaGFydCB3aGVyZSBhbnkgY29uc3RhbnQgY29tcGFzcyBiZWFyaW5nIHBsb3RzIGFzIGEgc3RyYWlnaHQgbGluZSBhY3Jvc3MgdGhlIG9jZWFuLicsXG4gICAgYW5zd2VyOiAnbWVyY2F0b3InLFxuICAgIGV4cGxhbmF0aW9uOiAnTWVyY2F0b3IgaXMgY29uZm9ybWFsIGFuZCB0dXJucyBldmVyeSBjb25zdGFudCBjb21wYXNzIGJlYXJpbmcgKHJodW1iIGxpbmUpIGludG8gYSBzdHJhaWdodCBydWxlciBsaW5lIScsXG4gICAgcG9pbnRzOiAxNTAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NsaW1hdGUtYXJlYScsXG4gICAgdGl0bGU6ICdHbG9iYWwgQXJlYSAmIERlbW9ncmFwaGljcycsXG4gICAgYnJpZWY6ICdNdXNldW0gZGVtb2dyYXBoZXJzIHdhbnQgdG8gY29tcGFyZSBmb3Jlc3QgY292ZXIgYW5kIHBvcHVsYXRpb24gZGVuc2l0eSBhY3Jvc3MgQWZyaWNhLCBFdXJvcGUsIGFuZCBHcmVlbmxhbmQgd2l0aCB6ZXJvIGFyZWEgaW5mbGF0aW9uLicsXG4gICAgYW5zd2VyOiAnZ2FsbC1wZXRlcnMnLFxuICAgIGV4cGxhbmF0aW9uOiAnR2FsbC1QZXRlcnMgaXMgc3RyaWN0bHkgZXF1YWwtYXJlYTogZXZlcnkgc3F1YXJlIGNlbnRpbWV0ZXIgb24gdGhlIG1hcCByZXByZXNlbnRzIHRoZSBleGFjdCBzYW1lIGttXHUwMEIyIG9uIEVhcnRoLicsXG4gICAgcG9pbnRzOiAxNTAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F0bGFzLXdhbGwnLFxuICAgIHRpdGxlOiAnQmFsYW5jZWQgV29ybGQgQXRsYXMgV2FsbCcsXG4gICAgYnJpZWY6ICdDdXJhdG9ycyBuZWVkIGEgdmlzdWFsbHkgcGxlYXNpbmcgd2FsbCBtYXAgZm9yIHN0dWRlbnRzIHRoYXQgYXZvaWRzIGV4dHJlbWUgcG9sYXIgaW5mbGF0aW9uIGFuZCBhdm9pZHMgc3RyZXRjaGVkIGVxdWF0b3JpYWwgY29udGluZW50cy4nLFxuICAgIGFuc3dlcjogJ3JvYmluc29uJyxcbiAgICBleHBsYW5hdGlvbjogJ1JvYmluc29uIGNvbXByb21pc2VzIGdlbnRseSBiZXR3ZWVuIHNoYXBlIGFuZCBhcmVhIGRpc3RvcnRpb24sIG1ha2luZyBpdCB0aGUgY2xhc3NpYyB3b3JsZCBhdGxhcyBwcm9qZWN0aW9uLicsXG4gICAgcG9pbnRzOiAxNTAsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREVMSVZFUllfUk9VVEVTOiBEZWxpdmVyeVJvdXRlW10gPSBbXG4gIHtcbiAgICBpZDogJ2xpc2Jvbi1ueScsXG4gICAgbmFtZTogJ1RyYW5zYXRsYW50aWMgQ2xpcHBlcicsXG4gICAgZnJvbU5hbWU6ICdMaXNib24nLFxuICAgIHRvTmFtZTogJ05ldyBZb3JrJyxcbiAgICBmcm9tOiB7IGxvbjogLTksIGxhdDogMzkgfSxcbiAgICB0bzogeyBsb246IC03NCwgbGF0OiA0MSB9LFxuICAgIGhpbnQ6ICdTd2l0Y2ggdG8gTWVyY2F0b3Igc28geW91ciBjb25zdGFudCBjb21wYXNzIGJlYXJpbmcgc2FpbHMgc3RyYWlnaHQgaW50byBOZXcgWW9yayEnLFxuICAgIHBvaW50czogMjAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXBldG93bi1yaW8nLFxuICAgIG5hbWU6ICdTb3V0aCBBdGxhbnRpYyBDcm9zc2luZycsXG4gICAgZnJvbU5hbWU6ICdDYXBlIFRvd24nLFxuICAgIHRvTmFtZTogJ1JpbyBkZSBKYW5laXJvJyxcbiAgICBmcm9tOiB7IGxvbjogMTgsIGxhdDogLTM0IH0sXG4gICAgdG86IHsgbG9uOiAtNDMsIGxhdDogLTIzIH0sXG4gICAgaGludDogJ09uIE1lcmNhdG9yLCBhIHN0cmFpZ2h0IGNvdXJzZSBob2xkcyBhIHN0ZWFkeSBjb21wYXNzIGhlYWRpbmcgYWNyb3NzIHRoZSBTb3V0aCBBdGxhbnRpYy4nLFxuICAgIHBvaW50czogMjAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0b2t5by1zZicsXG4gICAgbmFtZTogJ1BhY2lmaWMgVHJhZGUgUnVuJyxcbiAgICBmcm9tTmFtZTogJ1Rva3lvJyxcbiAgICB0b05hbWU6ICdTYW4gRnJhbmNpc2NvJyxcbiAgICBmcm9tOiB7IGxvbjogMTQwLCBsYXQ6IDM2IH0sXG4gICAgdG86IHsgbG9uOiAtMTIyLCBsYXQ6IDM4IH0sXG4gICAgaGludDogJ05vdGljZSBob3cgR2FsbC1QZXRlcnMgJiBSb2JpbnNvbiB3YXJwIHN0cmFpZ2h0IGxpbmVzXHUyMDE0c2VsZWN0IE1lcmNhdG9yIGFuZCBsb2NrIHRoZSBoZWFkaW5nIScsXG4gICAgcG9pbnRzOiAyMDAsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0FGQVJJX1RBUkdFVFM6IFNhZmFyaVRhcmdldFtdID0gW1xuICB7XG4gICAgaWQ6ICdzYWZhcmktZ3JlZW5sYW5kJyxcbiAgICBwcm9qZWN0aW9uOiAnbWVyY2F0b3InLFxuICAgIHByb21wdDogJ01lcmNhdG9yIFRyYXA6IFNjYW4gJiBjbGljayB0aGUgaGlnaC1sYXRpdHVkZSBpc2xhbmQgaW5mbGF0ZWQgdG8gfjE0XHUwMEQ3IGl0cyB0cnVlIHNpemUgcmVsYXRpdmUgdG8gdGhlIEVxdWF0b3IhJyxcbiAgICB0YXJnZXQ6IHsgbG9uOiAtNDIsIGxhdDogNzIgfSxcbiAgICByYWRpdXNEZWc6IDIyLFxuICAgIHJldmVhbE5vdGU6ICdHcmVlbmxhbmQgYXQgNzJcdTAwQjBOIGlzIGluZmxhdGVkIH4xMFx1MjAxMzE0XHUwMEQ3IG9uIE1lcmNhdG9yISBJdHMgVGlzc290IGNpcmNsZSBiYWxsb29ucyBkcmFtYXRpY2FsbHkuJyxcbiAgICBwb2ludHM6IDE3NSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2FmYXJpLWVxdWF0b3ItZ3AnLFxuICAgIHByb2plY3Rpb246ICdnYWxsLXBldGVycycsXG4gICAgcHJvbXB0OiAnR2FsbC1QZXRlcnMgU3RyZXRjaDogU2NhbiAmIGNsaWNrIHRoZSBlcXVhdG9yaWFsIGNvbnRpbmVudCBzdHJldGNoZWQgdmVydGljYWxseSBsaWtlIHRhZmZ5ICh3aGlsZSBrZWVwaW5nIHRydWUgYXJlYSkhJyxcbiAgICB0YXJnZXQ6IHsgbG9uOiAxOCwgbGF0OiAyIH0sXG4gICAgcmFkaXVzRGVnOiAyNixcbiAgICByZXZlYWxOb3RlOiAnQXQgdGhlIEVxdWF0b3IsIEdhbGwtUGV0ZXJzIHN0cmV0Y2hlcyBsYW5kbWFzc2VzIDJcdTAwRDcgdmVydGljYWxseSBhbmQgc3F1ZWV6ZXMgdGhlbSBob3Jpem9udGFsbHkgdG8gcHJlc2VydmUgZXhhY3QgYXJlYS4nLFxuICAgIHBvaW50czogMTc1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYWZhcmktYWxhc2thJyxcbiAgICBwcm9qZWN0aW9uOiAnbWVyY2F0b3InLFxuICAgIHByb21wdDogJ1N1Yi1Qb2xhciBJbGx1c2lvbjogU2NhbiAmIGNsaWNrIHRoZSBOb3J0aCBBbWVyaWNhbiBwZW5pbnN1bGEgaW5mbGF0ZWQgfjVcdTAwRDcgc28gaXQgbG9va3MgbGFyZ2VyIHRoYW4gTWV4aWNvIScsXG4gICAgdGFyZ2V0OiB7IGxvbjogLTE1MiwgbGF0OiA2NCB9LFxuICAgIHJhZGl1c0RlZzogMjIsXG4gICAgcmV2ZWFsTm90ZTogJ0FsYXNrYSAoNjRcdTAwQjBOKSBpcyBpbmZsYXRlZCB+NVx1MDBENyBvbiBNZXJjYXRvclx1MjAxNHlldCBNZXhpY28gaXMgYWN0dWFsbHkgbGFyZ2VyIGluIHJlYWwgc3F1YXJlIGtpbG9tZXRlcnMhJyxcbiAgICBwb2ludHM6IDE3NSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBQcm9qZWN0aW9uSWQgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBXT1JMRF9MQU5ETUFTU0VTIH0gZnJvbSAnLi9nZW9EYXRhJztcbmltcG9ydCB7IGNvbXB1dGVUaXNzb3QsIGxvbkxhdFRvU3BoZXJlM0QsIHByb2plY3RMb25MYXQgfSBmcm9tICcuL3Byb2plY3Rpb25zJztcblxuY29uc3QgU0VHX1ggPSAxMTI7XG5jb25zdCBTRUdfWSA9IDU2O1xuY29uc3QgU1BIRVJFX1JBRElVUyA9IDEuNjU7XG5jb25zdCBNQVBfU0NBTEUgPSAyLjY1O1xuXG4vKipcbiAqIEdlbmVyYXRlcyBhIHNsZWVrIDIwNDh4MTAyNCBlcXVpcmVjdGFuZ3VsYXIgYmx1ZXByaW50LWF0bGFzIEVhcnRoIHRleHR1cmVcbiAqIHdpdGggZGVlcCBzbGF0ZSBvY2VhbnMsIHN1YnRsZSBiYXRoeW1ldHJ5LCBjcmlzcCBsYW5kIGZpbGxzLCBjeWFuIGNvYXN0bGluZXMsIGFuZCBnb2xkL2N5YW4gZ3JhdGljdWxlcy5cbiAqL1xuZnVuY3Rpb24gYnVpbGRBdGxhc1RleHR1cmUoKTogVEhSRUUuQ2FudmFzVGV4dHVyZSB7XG4gIGNvbnN0IHcgPSAyMDQ4O1xuICBjb25zdCBoID0gMTAyNDtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IHc7XG4gIGNhbnZhcy5oZWlnaHQgPSBoO1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgLy8gRGVlcCBvY2VhbiBncmFkaWVudFxuICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICBncmFkLmFkZENvbG9yU3RvcCgwLjAsICcjMTMyYTQ3Jyk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAuMjUsICcjMGQyMTNhJyk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyMwYTFjMzQnKTtcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMC43NSwgJyMwZDIxM2EnKTtcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMS4wLCAnIzEzMmE0NycpO1xuICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIC8vIFN1YnRsZSBncmF0aWN1bGUgbGluZXMgZXZlcnkgMTUgZGVnXG4gIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gIGZvciAobGV0IGxvbiA9IC0xODA7IGxvbiA8PSAxODA7IGxvbiArPSAxNSkge1xuICAgIGNvbnN0IHggPSAoKGxvbiArIDE4MCkgLyAzNjApICogdztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBsb24gPT09IDAgPyAncmdiYSgyNDQsIDE5NiwgODQsIDAuNDIpJyA6ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC4xNiknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgIGN0eC5saW5lVG8oeCwgaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG4gIGZvciAobGV0IGxhdCA9IC03NTsgbGF0IDw9IDc1OyBsYXQgKz0gMTUpIHtcbiAgICBjb25zdCB5ID0gKCg5MCAtIGxhdCkgLyAxODApICogaDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBsYXQgPT09IDAgPyAncmdiYSgyNDQsIDE5NiwgODQsIDAuNTUpJyA6ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSBsYXQgPT09IDAgPyAyLjQgOiAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICAvLyBEcmF3IGxhbmRtYXNzZXMgd2l0aCBzbGVlayBhdGxhcyBwYWxldHRlXG4gIGZvciAoY29uc3QgbGFuZCBvZiBXT1JMRF9MQU5ETUFTU0VTKSB7XG4gICAgZm9yIChjb25zdCByIG9mIGxhbmQucmluZ3MpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIHIuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCB4ID0gKChwdC5sb24gKyAxODApIC8gMzYwKSAqIHc7XG4gICAgICAgIGNvbnN0IHkgPSAoKDkwIC0gcHQubGF0KSAvIDE4MCkgKiBoO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgICAgLy8gU3VidGxlIGNvYXN0YWwgZ2xvd1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC40NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsYW5kLm5hbWUgPT09ICdBbnRhcmN0aWNhJyA/ICcjMmM0ODY2JyA6ICcjMWI0NzVjJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgaW5uZXIgdG9wb2dyYXBoaWMgdGludFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGxhbmQubmFtZSA9PT0gJ0FudGFyY3RpY2EnID8gJ3JnYmEoMTgwLCAyMjAsIDI1NSwgMC4xNiknIDogJ3JnYmEoNzYsIDIzMiwgMTU5LCAwLjE0KSc7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBDcmlzcCBjeWFuIGNvYXN0bGluZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM1ZWU2ZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICAvLyBFcXVhdG9yICYgUHJpbWUgTWVyaWRpYW4gZGFzaGVkIHRpY2tzXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgMTk2LCA4NCwgMC43MiknO1xuICBjdHgubGluZVdpZHRoID0gMi4wO1xuICBjdHguc2V0TGluZURhc2goWzEyLCA4XSk7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbygwLCBoIC8gMik7XG4gIGN0eC5saW5lVG8odywgaCAvIDIpO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoY2FudmFzKTtcbiAgdGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgdGV4LmFuaXNvdHJvcHkgPSA4O1xuICB0ZXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICByZXR1cm4gdGV4O1xufVxuXG5pbnRlcmZhY2UgVGlzc290TWVzaEVudHJ5IHtcbiAgbG9uOiBudW1iZXI7XG4gIGxhdDogbnVtYmVyO1xuICBsaW5lOiBUSFJFRS5MaW5lTG9vcDtcbiAgZ2VvOiBUSFJFRS5CdWZmZXJHZW9tZXRyeTtcbn1cblxuZXhwb3J0IGNsYXNzIEdsb2JlM0RSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIHByaXZhdGUgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcblxuICBwcml2YXRlIGVhcnRoR3JvdXA6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIGVhcnRoTWVzaDogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBlYXJ0aEdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG4gIHByaXZhdGUgZWFydGhNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIGF0bW9NZXNoOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHJpbmdHcm91cDogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgc2VhbUxpbmVzOiBUSFJFRS5MaW5lU2VnbWVudHM7XG4gIHByaXZhdGUgdGlzc290R3JvdXA6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHRpc3NvdEVudHJpZXM6IFRpc3NvdE1lc2hFbnRyeVtdID0gW107XG5cbiAgLy8gUHJlY29tcHV0ZWQgdmVydGV4IGNvb3JkaW5hdGVzIGZvciBzbW9vdGggbW9ycGhpbmdcbiAgcHJpdmF0ZSB2ZXJ0TG9uTGF0OiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgc3BoZXJlUG9zOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgcHJvalBvczogUmVjb3JkPFByb2plY3Rpb25JZCwgRmxvYXQzMkFycmF5PjtcblxuICAvLyBMaXZlIG1vcnBoIHN0YXRlXG4gIHByaXZhdGUgY3VycmVudFVud3JhcCA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0VW53cmFwID0gMDtcbiAgcHJpdmF0ZSBmcm9tUHJvajogUHJvamVjdGlvbklkID0gJ21lcmNhdG9yJztcbiAgcHJpdmF0ZSB0b1Byb2o6IFByb2plY3Rpb25JZCA9ICdtZXJjYXRvcic7XG4gIHByaXZhdGUgcHJvakJsZW5kID0gMTtcbiAgcHJpdmF0ZSB0aXNzb3RWaXNpYmxlID0gdHJ1ZTtcblxuICAvLyBJbnRlcmFjdGl2ZSBvcmJpdCByb3RhdGlvbiB3aGVuIGZvbGRlZFxuICBwcml2YXRlIHJvdFkgPSAtMC4zNTtcbiAgcHJpdmF0ZSByb3RYID0gMC4yMjtcbiAgcHJpdmF0ZSB2ZWxZID0gMDtcbiAgcHJpdmF0ZSB2ZWxYID0gMDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGRpcnR5R2VvbWV0cnkgPSB0cnVlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgICAgY2FudmFzLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgYWxwaGE6IHRydWUsXG4gICAgICBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyxcbiAgICB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wODtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcblxuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQyLCAxLCAwLjEsIDEwMCk7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDAsIDAuMTUsIDUuNCk7XG5cbiAgICAvLyBCYWxhbmNlZCBtdXNldW0gZHJhZnRpbmcgbGlnaHRpbmdcbiAgICBjb25zdCBoZW1pID0gbmV3IFRIUkVFLkhlbWlzcGhlcmVMaWdodCgnI2E4ZGNmZicsICcjMTYyNzQwJywgMS40NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBrZXlMaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KCcjZmZmNWU0JywgMi4xKTtcbiAgICBrZXlMaWdodC5wb3NpdGlvbi5zZXQoNC41LCA1LjIsIDYuMCk7XG4gICAgdGhpcy5zY2VuZS5hZGQoa2V5TGlnaHQpO1xuXG4gICAgY29uc3QgcmltTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgnIzM4ZDlmNScsIDAuOTUpO1xuICAgIHJpbUxpZ2h0LnBvc2l0aW9uLnNldCgtNS4wLCAtMi4wLCAtNC4wKTtcbiAgICB0aGlzLnNjZW5lLmFkZChyaW1MaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgZmxvYXRpbmcgbXVzZXVtIGNhbGlicmF0aW9uIGR1c3RcbiAgICB0aGlzLmFkZFN0YXJEdXN0KCk7XG5cbiAgICAvLyBCcmFzcy9jeWFuIGFzdHJvbGFiZSBtZXJpZGlhbiByaW5ncyBiZWhpbmQgdGhlIGdsb2JlXG4gICAgdGhpcy5yaW5nR3JvdXAgPSB0aGlzLmJ1aWxkQXN0cm9sYWJlUmluZ3MoKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnJpbmdHcm91cCk7XG5cbiAgICAvLyBFYXJ0aCBjb250YWluZXJcbiAgICB0aGlzLmVhcnRoR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmVhcnRoR3JvdXApO1xuXG4gICAgLy8gQnVpbGQgY3VzdG9tIG1vcnBoYWJsZSBncmlkIGdlb21ldHJ5XG4gICAgY29uc3QgdmVydENvdW50ID0gKFNFR19YICsgMSkgKiAoU0VHX1kgKyAxKTtcbiAgICB0aGlzLnZlcnRMb25MYXQgPSBuZXcgRmxvYXQzMkFycmF5KHZlcnRDb3VudCAqIDIpO1xuICAgIHRoaXMuc3BoZXJlUG9zID0gbmV3IEZsb2F0MzJBcnJheSh2ZXJ0Q291bnQgKiAzKTtcbiAgICB0aGlzLnByb2pQb3MgPSB7XG4gICAgICBtZXJjYXRvcjogbmV3IEZsb2F0MzJBcnJheSh2ZXJ0Q291bnQgKiAzKSxcbiAgICAgIHJvYmluc29uOiBuZXcgRmxvYXQzMkFycmF5KHZlcnRDb3VudCAqIDMpLFxuICAgICAgJ2dhbGwtcGV0ZXJzJzogbmV3IEZsb2F0MzJBcnJheSh2ZXJ0Q291bnQgKiAzKSxcbiAgICB9O1xuXG4gICAgY29uc3QgcG9zaXRpb25zID0gbmV3IEZsb2F0MzJBcnJheSh2ZXJ0Q291bnQgKiAzKTtcbiAgICBjb25zdCB1dnMgPSBuZXcgRmxvYXQzMkFycmF5KHZlcnRDb3VudCAqIDIpO1xuICAgIGNvbnN0IGluZGljZXM6IG51bWJlcltdID0gW107XG5cbiAgICBsZXQgdklkeCA9IDA7XG4gICAgZm9yIChsZXQgaXkgPSAwOyBpeSA8PSBTRUdfWTsgaXkrKykge1xuICAgICAgY29uc3QgdiA9IGl5IC8gU0VHX1k7IC8vIDAgPSBTb3V0aCAoLTgwXHUwMEIwKSwgMSA9IE5vcnRoICgrODBcdTAwQjApXG4gICAgICBjb25zdCBsYXQgPSAtODAgKyB2ICogMTYwO1xuICAgICAgZm9yIChsZXQgaXggPSAwOyBpeCA8PSBTRUdfWDsgaXgrKykge1xuICAgICAgICBjb25zdCB1ID0gaXggLyBTRUdfWDsgLy8gMCA9IC0xODBcdTAwQjAsIDEgPSArMTgwXHUwMEIwXG4gICAgICAgIGNvbnN0IGxvbiA9IC0xODAgKyB1ICogMzYwO1xuXG4gICAgICAgIHRoaXMudmVydExvbkxhdFt2SWR4ICogMl0gPSBsb247XG4gICAgICAgIHRoaXMudmVydExvbkxhdFt2SWR4ICogMiArIDFdID0gbGF0O1xuXG4gICAgICAgIGNvbnN0IFtzeCwgc3ksIHN6XSA9IGxvbkxhdFRvU3BoZXJlM0QobG9uLCBsYXQsIFNQSEVSRV9SQURJVVMpO1xuICAgICAgICB0aGlzLnNwaGVyZVBvc1t2SWR4ICogM10gPSBzeDtcbiAgICAgICAgdGhpcy5zcGhlcmVQb3NbdklkeCAqIDMgKyAxXSA9IHN5O1xuICAgICAgICB0aGlzLnNwaGVyZVBvc1t2SWR4ICogMyArIDJdID0gc3o7XG5cbiAgICAgICAgcG9zaXRpb25zW3ZJZHggKiAzXSA9IHN4O1xuICAgICAgICBwb3NpdGlvbnNbdklkeCAqIDMgKyAxXSA9IHN5O1xuICAgICAgICBwb3NpdGlvbnNbdklkeCAqIDMgKyAyXSA9IHN6O1xuXG4gICAgICAgIGZvciAoY29uc3QgcElkIG9mIFsnbWVyY2F0b3InLCAncm9iaW5zb24nLCAnZ2FsbC1wZXRlcnMnXSBhcyBQcm9qZWN0aW9uSWRbXSkge1xuICAgICAgICAgIGNvbnN0IHB0ID0gcHJvamVjdExvbkxhdChsb24sIGxhdCwgcElkKTtcbiAgICAgICAgICB0aGlzLnByb2pQb3NbcElkXVt2SWR4ICogM10gPSBwdC54ICogTUFQX1NDQUxFO1xuICAgICAgICAgIHRoaXMucHJvalBvc1twSWRdW3ZJZHggKiAzICsgMV0gPSBwdC55ICogTUFQX1NDQUxFO1xuICAgICAgICAgIHRoaXMucHJvalBvc1twSWRdW3ZJZHggKiAzICsgMl0gPSAwO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gRXF1aXJlY3Rhbmd1bGFyIFVWIG1hdGNoZXMgYnVpbGRBdGxhc1RleHR1cmUoKVxuICAgICAgICB1dnNbdklkeCAqIDJdID0gdTtcbiAgICAgICAgdXZzW3ZJZHggKiAyICsgMV0gPSAobGF0ICsgOTApIC8gMTgwO1xuICAgICAgICB2SWR4Kys7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaXkgPSAwOyBpeSA8IFNFR19ZOyBpeSsrKSB7XG4gICAgICBmb3IgKGxldCBpeCA9IDA7IGl4IDwgU0VHX1g7IGl4KyspIHtcbiAgICAgICAgY29uc3QgYSA9IGl5ICogKFNFR19YICsgMSkgKyBpeDtcbiAgICAgICAgY29uc3QgYiA9IGEgKyAxO1xuICAgICAgICBjb25zdCBjID0gYSArIChTRUdfWCArIDEpO1xuICAgICAgICBjb25zdCBkID0gYyArIDE7XG4gICAgICAgIGluZGljZXMucHVzaChhLCBiLCBkLCBhLCBkLCBjKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVhcnRoR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gICAgdGhpcy5lYXJ0aEdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZShwb3NpdGlvbnMsIDMpKTtcbiAgICB0aGlzLmVhcnRoR2VvLnNldEF0dHJpYnV0ZSgndXYnLCBuZXcgVEhSRUUuQnVmZmVyQXR0cmlidXRlKHV2cywgMikpO1xuICAgIHRoaXMuZWFydGhHZW8uc2V0SW5kZXgoaW5kaWNlcyk7XG4gICAgdGhpcy5lYXJ0aEdlby5jb21wdXRlVmVydGV4Tm9ybWFscygpO1xuXG4gICAgY29uc3QgYXRsYXNUZXggPSBidWlsZEF0bGFzVGV4dHVyZSgpO1xuICAgIHRoaXMuZWFydGhNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBhdGxhc1RleCxcbiAgICAgIHJvdWdobmVzczogMC40OCxcbiAgICAgIG1ldGFsbmVzczogMC4xNCxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBlbWlzc2l2ZTogbmV3IFRIUkVFLkNvbG9yKCcjMGMyODQyJyksXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4zMixcbiAgICB9KTtcblxuICAgIHRoaXMuZWFydGhNZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5lYXJ0aEdlbywgdGhpcy5lYXJ0aE1hdCk7XG4gICAgdGhpcy5lYXJ0aEdyb3VwLmFkZCh0aGlzLmVhcnRoTWVzaCk7XG5cbiAgICAvLyBTdWJ0bGUgYXRtb3NwaGVyaWMgRnJlc25lbCBnbG93IHNoZWxsIChmYWRlcyBvdXQgYXMgZ2xvYmUgdW53cmFwcylcbiAgICBjb25zdCBhdG1vR2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KFNQSEVSRV9SQURJVVMgKiAxLjA1NSwgNDgsIDMyKTtcbiAgICBjb25zdCBhdG1vTWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBzaWRlOiBUSFJFRS5CYWNrU2lkZSxcbiAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdU9wYWNpdHk6IHsgdmFsdWU6IDAuNzIgfSxcbiAgICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMzOGQ5ZjUnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdk5vcm1hbDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZWaWV3RGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdmVjNCBtdiA9IG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgICAgdk5vcm1hbCA9IG5vcm1hbGl6ZShub3JtYWxNYXRyaXggKiBub3JtYWwpO1xuICAgICAgICAgIHZWaWV3RGlyID0gbm9ybWFsaXplKC1tdi54eXopO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG12O1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvcjtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZOb3JtYWw7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2Vmlld0RpcjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IHJpbSA9IHBvdyhjbGFtcCgwLjY4IC0gZG90KHZOb3JtYWwsIHZWaWV3RGlyKSwgMC4wLCAxLjApLCAyLjQpO1xuICAgICAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQodUNvbG9yLCByaW0gKiB1T3BhY2l0eSk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgdGhpcy5hdG1vTWVzaCA9IG5ldyBUSFJFRS5NZXNoKGF0bW9HZW8sIGF0bW9NYXQpO1xuICAgIHRoaXMuZWFydGhHcm91cC5hZGQodGhpcy5hdG1vTWVzaCk7XG5cbiAgICAvLyBHbG93aW5nIGFudGltZXJpZGlhbiAvIHBlZWwtZ29yZSBzZWFtIGxpbmVzXG4gICAgY29uc3Qgc2VhbUdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGNvbnN0IHNlYW1Qb3MgPSBuZXcgRmxvYXQzMkFycmF5KChTRUdfWSArIDEpICogMiAqIDMpO1xuICAgIHNlYW1HZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUoc2VhbVBvcywgMykpO1xuICAgIGNvbnN0IHNlYW1NYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjZjRjNDU0JyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC44NSxcbiAgICB9KTtcbiAgICB0aGlzLnNlYW1MaW5lcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoc2VhbUdlbywgc2VhbU1hdCk7XG4gICAgdGhpcy5lYXJ0aEdyb3VwLmFkZCh0aGlzLnNlYW1MaW5lcyk7XG5cbiAgICAvLyBUaXNzb3QncyBJbmRpY2F0cml4IDNELzJEIHJpbmdzXG4gICAgdGhpcy50aXNzb3RHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuZWFydGhHcm91cC5hZGQodGhpcy50aXNzb3RHcm91cCk7XG4gICAgdGhpcy5idWlsZFRpc3NvdFJpbmdzKCk7XG5cbiAgICAvLyBQb2ludGVyIHJvdGF0aW9uIG9uIGNhbnZhc1xuICAgIHRoaXMuYmluZFBvaW50ZXJFdmVudHMoKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudXBkYXRlTW9ycGhHZW9tZXRyeSgpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGFkZFN0YXJEdXN0KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50ID0gMjIwO1xuICAgIGNvbnN0IHBvcyA9IG5ldyBGbG9hdDMyQXJyYXkoY291bnQgKiAzKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHBvc1tpICogM10gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMjtcbiAgICAgIHBvc1tpICogMyArIDFdID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQ7XG4gICAgICBwb3NbaSAqIDMgKyAyXSA9IC0zIC0gTWF0aC5yYW5kb20oKSAqIDEwO1xuICAgIH1cbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICBnZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zLCAzKSk7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLlBvaW50c01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnIzZjZWJmZicsXG4gICAgICBzaXplOiAwLjA0NSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC40MixcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmFkZChuZXcgVEhSRUUuUG9pbnRzKGdlbywgbWF0KSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQXN0cm9sYWJlUmluZ3MoKTogVEhSRUUuR3JvdXAge1xuICAgIGNvbnN0IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgY29uc3Qgb3V0ZXJHZW8gPSBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShTUEhFUkVfUkFESVVTICogMS4yNCwgMC4wMTIsIDEyLCA5Nik7XG4gICAgY29uc3QgZ29sZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyNmNGM0NTQnLFxuICAgICAgcm91Z2huZXNzOiAwLjM1LFxuICAgICAgbWV0YWxuZXNzOiAwLjc4LFxuICAgICAgZW1pc3NpdmU6ICcjNmU0ZTEwJyxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjM1LFxuICAgIH0pO1xuICAgIGNvbnN0IG91dGVyUmluZyA9IG5ldyBUSFJFRS5NZXNoKG91dGVyR2VvLCBnb2xkTWF0KTtcbiAgICBvdXRlclJpbmcucm90YXRpb24ueCA9IE1hdGguUEkgKiAwLjQyO1xuICAgIGdyb3VwLmFkZChvdXRlclJpbmcpO1xuXG4gICAgY29uc3QgaW5uZXJHZW8gPSBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShTUEhFUkVfUkFESVVTICogMS4xNSwgMC4wMDgsIDEyLCA5Nik7XG4gICAgY29uc3QgY3lhbk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyMzOGQ5ZjUnLFxuICAgICAgcm91Z2huZXNzOiAwLjMsXG4gICAgICBtZXRhbG5lc3M6IDAuNSxcbiAgICAgIGVtaXNzaXZlOiAnIzE0NmQ4NScsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC40NSxcbiAgICB9KTtcbiAgICBjb25zdCBpbm5lclJpbmcgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgY3lhbk1hdCk7XG4gICAgaW5uZXJSaW5nLnJvdGF0aW9uLnkgPSBNYXRoLlBJICogMC4yNTtcbiAgICBpbm5lclJpbmcucm90YXRpb24ueCA9IC1NYXRoLlBJICogMC4xODtcbiAgICBncm91cC5hZGQoaW5uZXJSaW5nKTtcblxuICAgIHJldHVybiBncm91cDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUaXNzb3RSaW5ncygpOiB2b2lkIHtcbiAgICBjb25zdCBsYXRzID0gWy02MCwgLTMwLCAwLCAzMCwgNjBdO1xuICAgIGNvbnN0IGxvbnMgPSBbLTE1MCwgLTkwLCAtMzAsIDMwLCA5MCwgMTUwXTtcbiAgICBjb25zdCBzZWdzID0gMjg7XG5cbiAgICBmb3IgKGNvbnN0IGxhdCBvZiBsYXRzKSB7XG4gICAgICBmb3IgKGNvbnN0IGxvbiBvZiBsb25zKSB7XG4gICAgICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgICAgICBjb25zdCBwdHMgPSBuZXcgRmxvYXQzMkFycmF5KHNlZ3MgKiAzKTtcbiAgICAgICAgZ2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuQnVmZmVyQXR0cmlidXRlKHB0cywgMykpO1xuICAgICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiBNYXRoLmFicyhsYXQpID49IDYwID8gJyNmZjdiN2InIDogJyNmNGM0NTQnLFxuICAgICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICAgIG9wYWNpdHk6IDAuOTIsXG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCBsaW5lID0gbmV3IFRIUkVFLkxpbmVMb29wKGdlbywgbWF0KTtcbiAgICAgICAgdGhpcy50aXNzb3RHcm91cC5hZGQobGluZSk7XG4gICAgICAgIHRoaXMudGlzc290RW50cmllcy5wdXNoKHsgbG9uLCBsYXQsIGxpbmUsIGdlbyB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRQb2ludGVyRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRVbndyYXAgPiAwLjcyKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5sYXN0UG9pbnRlclggPSBlLmNsaWVudFg7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWSA9IGUuY2xpZW50WTtcbiAgICAgIHRoaXMudmVsWCA9IDA7XG4gICAgICB0aGlzLnZlbFkgPSAwO1xuICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZykgcmV0dXJuO1xuICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmxhc3RQb2ludGVyWDtcbiAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5sYXN0UG9pbnRlclk7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5yb3RZICs9IGR4ICogMC4wMDc7XG4gICAgICB0aGlzLnJvdFggPSBNYXRoLm1heCgtMS4wNSwgTWF0aC5taW4oMS4wNSwgdGhpcy5yb3RYICsgZHkgKiAwLjAwNikpO1xuICAgICAgdGhpcy52ZWxZID0gZHggKiAwLjAwMDU7XG4gICAgICB0aGlzLnZlbFggPSBkeSAqIDAuMDAwNDtcbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB9O1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcbiAgfVxuXG4gIHNldFRhcmdldFVud3JhcCh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0VW53cmFwID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdmFsKSk7XG4gIH1cblxuICBzZXRQcm9qZWN0aW9uKHByb2o6IFByb2plY3Rpb25JZCk6IHZvaWQge1xuICAgIGlmIChwcm9qID09PSB0aGlzLnRvUHJvaikgcmV0dXJuO1xuICAgIHRoaXMuZnJvbVByb2ogPSB0aGlzLnRvUHJvajtcbiAgICB0aGlzLnRvUHJvaiA9IHByb2o7XG4gICAgdGhpcy5wcm9qQmxlbmQgPSAwO1xuICAgIHRoaXMuZGlydHlHZW9tZXRyeSA9IHRydWU7XG4gIH1cblxuICBzZXRUaXNzb3RWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpc3NvdFZpc2libGUgPSB2aXNpYmxlO1xuICAgIHRoaXMudGlzc290R3JvdXAudmlzaWJsZSA9IHZpc2libGU7XG4gIH1cblxuICBnZXRVbndyYXAoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50VW53cmFwO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLmNhbnZhcy5jbGllbnRXaWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5jYW52YXMuY2xpZW50SGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICBpZiAodyA8PSAwIHx8IGggPD0gMCkgcmV0dXJuO1xuICAgIHRoaXMuY2FtZXJhLmFzcGVjdCA9IHcgLyBoO1xuICAgIHRoaXMuY2FtZXJhLnVwZGF0ZVByb2plY3Rpb25NYXRyaXgoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNb3JwaEdlb21ldHJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IHBvc0F0dHIgPSB0aGlzLmVhcnRoR2VvLmdldEF0dHJpYnV0ZSgncG9zaXRpb24nKSBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgY29uc3QgYXJyID0gcG9zQXR0ci5hcnJheSBhcyBGbG9hdDMyQXJyYXk7XG4gICAgY29uc3QgdSA9IHRoaXMuY3VycmVudFVud3JhcDtcbiAgICAvLyBTbW9vdGhzdGVwIGVhc2luZyBmb3IgdGFjdGlsZSBwZWVsXG4gICAgY29uc3QgdCA9IHUgKiB1ICogKDMgLSAyICogdSk7XG4gICAgY29uc3QgcGIgPSB0aGlzLnByb2pCbGVuZCAqIHRoaXMucHJvakJsZW5kICogKDMgLSAyICogdGhpcy5wcm9qQmxlbmQpO1xuXG4gICAgY29uc3QgcEZyb20gPSB0aGlzLnByb2pQb3NbdGhpcy5mcm9tUHJval07XG4gICAgY29uc3QgcFRvID0gdGhpcy5wcm9qUG9zW3RoaXMudG9Qcm9qXTtcblxuICAgIGNvbnN0IHZlcnRDb3VudCA9IChTRUdfWCArIDEpICogKFNFR19ZICsgMSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB2ZXJ0Q291bnQ7IGkrKykge1xuICAgICAgY29uc3QgaTMgPSBpICogMztcbiAgICAgIGNvbnN0IGZ4ID0gcEZyb21baTNdICsgKHBUb1tpM10gLSBwRnJvbVtpM10pICogcGI7XG4gICAgICBjb25zdCBmeSA9IHBGcm9tW2kzICsgMV0gKyAocFRvW2kzICsgMV0gLSBwRnJvbVtpMyArIDFdKSAqIHBiO1xuXG4gICAgICAvLyBBZGQgYSBzdWJ0bGUgb3V0d2FyZCBwZWVsIGFyYyBtaWQtdHJhbnNpdGlvbiBzbyBpdCBmZWVscyBsaWtlIHVud3JhcHBpbmcgYSBnbG9iZSBzZWdtZW50IVxuICAgICAgY29uc3QgcGVlbEJ1bGdlID0gTWF0aC5zaW4odCAqIE1hdGguUEkpICogMC4yOCAqICgxIC0gTWF0aC5hYnMoZnggLyBNQVBfU0NBTEUpICogMC41KTtcblxuICAgICAgYXJyW2kzXSA9IHRoaXMuc3BoZXJlUG9zW2kzXSAqICgxIC0gdCkgKyBmeCAqIHQ7XG4gICAgICBhcnJbaTMgKyAxXSA9IHRoaXMuc3BoZXJlUG9zW2kzICsgMV0gKiAoMSAtIHQpICsgZnkgKiB0O1xuICAgICAgYXJyW2kzICsgMl0gPSB0aGlzLnNwaGVyZVBvc1tpMyArIDJdICogKDEgLSB0KSArIHBlZWxCdWxnZTtcbiAgICB9XG5cbiAgICBwb3NBdHRyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB0aGlzLmVhcnRoR2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG5cbiAgICAvLyBVcGRhdGUgZ2xvd2luZyBwZWVsIHNlYW0gZWRnZXMgKGxlZnQgJiByaWdodCBhbnRpbWVyaWRpYW4gZWRnZXMpXG4gICAgY29uc3Qgc2VhbUF0dHIgPSB0aGlzLnNlYW1MaW5lcy5nZW9tZXRyeS5nZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJykgYXMgVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuICAgIGNvbnN0IHNBcnIgPSBzZWFtQXR0ci5hcnJheSBhcyBGbG9hdDMyQXJyYXk7XG4gICAgbGV0IHNpID0gMDtcbiAgICBmb3IgKGxldCBpeSA9IDA7IGl5IDwgU0VHX1k7IGl5KyspIHtcbiAgICAgIGNvbnN0IGxlZnRBID0gKGl5ICogKFNFR19YICsgMSkpICogMztcbiAgICAgIGNvbnN0IGxlZnRCID0gKChpeSArIDEpICogKFNFR19YICsgMSkpICogMztcbiAgICAgIHNBcnJbc2krK10gPSBhcnJbbGVmdEFdO1xuICAgICAgc0FycltzaSsrXSA9IGFycltsZWZ0QSArIDFdO1xuICAgICAgc0FycltzaSsrXSA9IGFycltsZWZ0QSArIDJdICsgMC4wMTU7XG4gICAgICBzQXJyW3NpKytdID0gYXJyW2xlZnRCXTtcbiAgICAgIHNBcnJbc2krK10gPSBhcnJbbGVmdEIgKyAxXTtcbiAgICAgIHNBcnJbc2krK10gPSBhcnJbbGVmdEIgKyAyXSArIDAuMDE1O1xuICAgIH1cbiAgICBzZWFtQXR0ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgKHRoaXMuc2VhbUxpbmVzLm1hdGVyaWFsIGFzIFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKS5vcGFjaXR5ID0gMC4yNSArIDAuNzUgKiBNYXRoLnNpbih0ICogTWF0aC5QSSArIDAuMik7XG5cbiAgICAvLyBVcGRhdGUgVGlzc290J3MgSW5kaWNhdHJpeCBlbGxpcHNlcyBvbiB0aGUgbW9ycGhpbmcgc3VyZmFjZVxuICAgIHRoaXMudXBkYXRlVGlzc290UmluZ3ModCwgcGIpO1xuICAgIHRoaXMuZGlydHlHZW9tZXRyeSA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaXNzb3RSaW5ncyh0OiBudW1iZXIsIHBiOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzZWdzID0gMjg7XG4gICAgY29uc3QgYmFzZUFuZ1JhZCA9IDUuNSAqIChNYXRoLlBJIC8gMTgwKTsgLy8gfjUuNVx1MDBCMCB0cnVlIGFuZ3VsYXIgcmFkaXVzIG9uIEVhcnRoXG5cbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHRoaXMudGlzc290RW50cmllcykge1xuICAgICAgY29uc3QgcG9zQXR0ciA9IGVudHJ5Lmdlby5nZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJykgYXMgVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuICAgICAgY29uc3QgYXJyID0gcG9zQXR0ci5hcnJheSBhcyBGbG9hdDMyQXJyYXk7XG5cbiAgICAgIGNvbnN0IHRGcm9tID0gY29tcHV0ZVRpc3NvdChlbnRyeS5sb24sIGVudHJ5LmxhdCwgdGhpcy5mcm9tUHJvaik7XG4gICAgICBjb25zdCB0VG8gPSBjb21wdXRlVGlzc290KGVudHJ5LmxvbiwgZW50cnkubGF0LCB0aGlzLnRvUHJvaik7XG5cbiAgICAgIC8vIFNwaGVyZSB0YW5nZW50IGZyYW1lIGF0IChsb24sIGxhdClcbiAgICAgIGNvbnN0IHBoaSA9IGVudHJ5LmxhdCAqIChNYXRoLlBJIC8gMTgwKTtcbiAgICAgIGNvbnN0IGxhbSA9IGVudHJ5LmxvbiAqIChNYXRoLlBJIC8gMTgwKTtcbiAgICAgIGNvbnN0IFtjeCwgY3ksIGN6XSA9IGxvbkxhdFRvU3BoZXJlM0QoZW50cnkubG9uLCBlbnRyeS5sYXQsIFNQSEVSRV9SQURJVVMgKyAwLjAyNSk7XG4gICAgICAvLyBFYXN0IHVuaXQgdGFuZ2VudFxuICAgICAgY29uc3QgZXggPSBNYXRoLmNvcyhsYW0pO1xuICAgICAgY29uc3QgZXkgPSAwO1xuICAgICAgY29uc3QgZXogPSAtTWF0aC5zaW4obGFtKTtcbiAgICAgIC8vIE5vcnRoIHVuaXQgdGFuZ2VudFxuICAgICAgY29uc3QgbnggPSAtTWF0aC5zaW4ocGhpKSAqIE1hdGguc2luKGxhbSk7XG4gICAgICBjb25zdCBueSA9IE1hdGguY29zKHBoaSk7XG4gICAgICBjb25zdCBueiA9IC1NYXRoLnNpbihwaGkpICogTWF0aC5jb3MobGFtKTtcbiAgICAgIGNvbnN0IHNwaGVyZVIgPSBTUEhFUkVfUkFESVVTICogYmFzZUFuZ1JhZDtcblxuICAgICAgLy8gRmxhdCBlbGxpcHNlIHBhcmFtZXRlcnMgYmxlbmRlZCBiZXR3ZWVuIGZyb21Qcm9qIGFuZCB0b1Byb2pcbiAgICAgIGNvbnN0IGZ4ID0gdEZyb20ueCArICh0VG8ueCAtIHRGcm9tLngpICogcGI7XG4gICAgICBjb25zdCBmeSA9IHRGcm9tLnkgKyAodFRvLnkgLSB0RnJvbS55KSAqIHBiO1xuICAgICAgY29uc3QgYSA9IE1hdGgubWluKDMuNCwgdEZyb20uc2VtaU1ham9yICsgKHRUby5zZW1pTWFqb3IgLSB0RnJvbS5zZW1pTWFqb3IpICogcGIpO1xuICAgICAgY29uc3QgYiA9IE1hdGgubWluKDMuNCwgdEZyb20uc2VtaU1pbm9yICsgKHRUby5zZW1pTWlub3IgLSB0RnJvbS5zZW1pTWlub3IpICogcGIpO1xuICAgICAgY29uc3QgYW5nID0gdEZyb20uYW5nbGVSYWQgKyAodFRvLmFuZ2xlUmFkIC0gdEZyb20uYW5nbGVSYWQpICogcGI7XG4gICAgICBjb25zdCBmbGF0QmFzZSA9IChiYXNlQW5nUmFkIC8gTWF0aC5QSSkgKiBNQVBfU0NBTEU7XG5cbiAgICAgIC8vIENvbG9yIHRpbnQgYnkgYXJlYSBkaXN0b3J0aW9uIHdoZW4gdW53cmFwcGVkXG4gICAgICBjb25zdCBhcmVhRGlzdCA9IHRGcm9tLmFyZWFTY2FsZSArICh0VG8uYXJlYVNjYWxlIC0gdEZyb20uYXJlYVNjYWxlKSAqIHBiO1xuICAgICAgY29uc3QgbWF0ID0gZW50cnkubGluZS5tYXRlcmlhbCBhcyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbDtcbiAgICAgIGlmICh0ID4gMC4yNSAmJiBhcmVhRGlzdCA+IDIuMikge1xuICAgICAgICBtYXQuY29sb3Iuc2V0KCcjZmY2YjZiJyk7XG4gICAgICB9IGVsc2UgaWYgKHQgPiAwLjI1ICYmIChhIC8gTWF0aC5tYXgoMC4wMSwgYikpID4gMS42KSB7XG4gICAgICAgIG1hdC5jb2xvci5zZXQoJyNmZmFhNTUnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1hdC5jb2xvci5zZXQoJyNmNGM0NTQnKTtcbiAgICAgIH1cblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdGhldGEgPSAoaSAvIHNlZ3MpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IGN0ID0gTWF0aC5jb3ModGhldGEpO1xuICAgICAgICBjb25zdCBzdCA9IE1hdGguc2luKHRoZXRhKTtcblxuICAgICAgICAvLyAzRCBzcGhlcmUgY2lyY2xlIHBvaW50XG4gICAgICAgIGNvbnN0IHN4ID0gY3ggKyAoZXggKiBjdCArIG54ICogc3QpICogc3BoZXJlUjtcbiAgICAgICAgY29uc3Qgc3kgPSBjeSArIChleSAqIGN0ICsgbnkgKiBzdCkgKiBzcGhlcmVSO1xuICAgICAgICBjb25zdCBzeiA9IGN6ICsgKGV6ICogY3QgKyBueiAqIHN0KSAqIHNwaGVyZVI7XG5cbiAgICAgICAgLy8gMkQgcHJvamVjdGVkIGVsbGlwc2UgcG9pbnRcbiAgICAgICAgY29uc3QgbHggPSBhICogZmxhdEJhc2UgKiBjdDtcbiAgICAgICAgY29uc3QgbHkgPSBiICogZmxhdEJhc2UgKiBzdDtcbiAgICAgICAgY29uc3QgcHggPSBmeCAqIE1BUF9TQ0FMRSArIChseCAqIE1hdGguY29zKGFuZykgLSBseSAqIE1hdGguc2luKGFuZykpO1xuICAgICAgICBjb25zdCBweSA9IGZ5ICogTUFQX1NDQUxFICsgKGx4ICogTWF0aC5zaW4oYW5nKSArIGx5ICogTWF0aC5jb3MoYW5nKSk7XG4gICAgICAgIGNvbnN0IHB6ID0gMC4wNDU7XG5cbiAgICAgICAgYXJyW2kgKiAzXSA9IHN4ICogKDEgLSB0KSArIHB4ICogdDtcbiAgICAgICAgYXJyW2kgKiAzICsgMV0gPSBzeSAqICgxIC0gdCkgKyBweSAqIHQ7XG4gICAgICAgIGFycltpICogMyArIDJdID0gc3ogKiAoMSAtIHQpICsgcHogKiB0O1xuICAgICAgfVxuXG4gICAgICBwb3NBdHRyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlciwgYXV0b1NwaW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBTbW9vdGggdW53cmFwIGludGVycG9sYXRpb25cbiAgICBjb25zdCBkaWZmVSA9IHRoaXMudGFyZ2V0VW53cmFwIC0gdGhpcy5jdXJyZW50VW53cmFwO1xuICAgIGlmIChNYXRoLmFicyhkaWZmVSkgPiAwLjAwMDUpIHtcbiAgICAgIHRoaXMuY3VycmVudFVud3JhcCArPSBkaWZmVSAqIE1hdGgubWluKDEsIGR0ICogNi41KTtcbiAgICAgIHRoaXMuZGlydHlHZW9tZXRyeSA9IHRydWU7XG4gICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRVbndyYXAgIT09IHRoaXMudGFyZ2V0VW53cmFwKSB7XG4gICAgICB0aGlzLmN1cnJlbnRVbndyYXAgPSB0aGlzLnRhcmdldFVud3JhcDtcbiAgICAgIHRoaXMuZGlydHlHZW9tZXRyeSA9IHRydWU7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIHByb2plY3Rpb24gbW9ycGhcbiAgICBpZiAodGhpcy5wcm9qQmxlbmQgPCAxKSB7XG4gICAgICB0aGlzLnByb2pCbGVuZCA9IE1hdGgubWluKDEsIHRoaXMucHJvakJsZW5kICsgZHQgKiAzLjQpO1xuICAgICAgdGhpcy5kaXJ0eUdlb21ldHJ5ID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kaXJ0eUdlb21ldHJ5KSB7XG4gICAgICB0aGlzLnVwZGF0ZU1vcnBoR2VvbWV0cnkoKTtcbiAgICB9XG5cbiAgICAvLyBSb3RhdGlvbjogZ2VudGxlIHNwaW4gd2hlbiBmb2xkZWQsIHNtb290aGx5IGFsaWducyBzdHJhaWdodC1vbiBhcyBpdCB1bndyYXBzIGZsYXQhXG4gICAgY29uc3QgdSA9IHRoaXMuY3VycmVudFVud3JhcDtcbiAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZykge1xuICAgICAgaWYgKGF1dG9TcGluICYmIHUgPCAwLjIpIHtcbiAgICAgICAgdGhpcy5yb3RZICs9IGR0ICogMC4yNDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucm90WSArPSB0aGlzLnZlbFk7XG4gICAgICAgIHRoaXMucm90WCA9IE1hdGgubWF4KC0xLjA1LCBNYXRoLm1pbigxLjA1LCB0aGlzLnJvdFggKyB0aGlzLnZlbFgpKTtcbiAgICAgICAgdGhpcy52ZWxZICo9IE1hdGgucG93KDAuMDgsIGR0KTtcbiAgICAgICAgdGhpcy52ZWxYICo9IE1hdGgucG93KDAuMDgsIGR0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBXcmFwIHJvdFkgaW50byBbLXBpLCBwaV0gc28gZmxhdHRlbmluZyB0YWtlcyBzaG9ydGVzdCBwYXRoXG4gICAgd2hpbGUgKHRoaXMucm90WSA+IE1hdGguUEkpIHRoaXMucm90WSAtPSBNYXRoLlBJICogMjtcbiAgICB3aGlsZSAodGhpcy5yb3RZIDwgLU1hdGguUEkpIHRoaXMucm90WSArPSBNYXRoLlBJICogMjtcblxuICAgIGNvbnN0IGZsYXRCbGVuZCA9IE1hdGgubWluKDEsIHUgKiAxLjQpO1xuICAgIHRoaXMuZWFydGhHcm91cC5yb3RhdGlvbi55ID0gdGhpcy5yb3RZICogKDEgLSBmbGF0QmxlbmQpO1xuICAgIHRoaXMuZWFydGhHcm91cC5yb3RhdGlvbi54ID0gdGhpcy5yb3RYICogKDEgLSBmbGF0QmxlbmQpO1xuXG4gICAgLy8gQXRtb3NwaGVyZSAmIGFzdHJvbGFiZSByaW5ncyBmYWRlIGdyYWNlZnVsbHkgd2hlbiBmbGF0XG4gICAgY29uc3QgYXRtb01hdCA9IHRoaXMuYXRtb01lc2gubWF0ZXJpYWwgYXMgVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gICAgYXRtb01hdC51bmlmb3Jtcy51T3BhY2l0eS52YWx1ZSA9IDAuNzIgKiBNYXRoLm1heCgwLCAxIC0gdSAqIDEuNyk7XG4gICAgdGhpcy5hdG1vTWVzaC52aXNpYmxlID0gdSA8IDAuNjU7XG5cbiAgICB0aGlzLnJpbmdHcm91cC5yb3RhdGlvbi56ID0gdGhpcy5lbGFwc2VkICogMC4wODtcbiAgICB0aGlzLnJpbmdHcm91cC5yb3RhdGlvbi55ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC4yNSkgKiAwLjE1O1xuICAgIGNvbnN0IHJpbmdTY2FsZSA9IDEgKyB1ICogMC40MjtcbiAgICB0aGlzLnJpbmdHcm91cC5zY2FsZS5zZXRTY2FsYXIocmluZ1NjYWxlKTtcbiAgICB0aGlzLnJpbmdHcm91cC52aXNpYmxlID0gdSA8IDAuNzg7XG5cbiAgICAvLyBDYW1lcmEgZGlzdGFuY2UgYWRhcHRzIHRvIGFzcGVjdCByYXRpbyBhbmQgdW53cmFwIHdpZHRoIHNvIGZsYXQgbWFwIHN0YXlzIG5pY2VseSBmcmFtZWRcbiAgICBjb25zdCBhc3BlY3QgPSB0aGlzLmNhbWVyYS5hc3BlY3QgfHwgMS43NztcbiAgICBjb25zdCBuYXJyb3dCb29zdCA9IGFzcGVjdCA8IDEuMzUgPyAoMS4zNSAvIE1hdGgubWF4KDAuNywgYXNwZWN0KSkgKiAwLjg1IDogMDtcbiAgICBjb25zdCB0YXJnZXRaID0gNS4wICsgdSAqIDIuMTUgKyBuYXJyb3dCb29zdDtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi56ICs9ICh0YXJnZXRaIC0gdGhpcy5jYW1lcmEucG9zaXRpb24ueikgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnkgPSAwLjEyICogKDEgLSB1KTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMCwgMCk7XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVhcnRoR2VvLmRpc3Bvc2UoKTtcbiAgICB0aGlzLmVhcnRoTWF0Lm1hcD8uZGlzcG9zZSgpO1xuICAgIHRoaXMuZWFydGhNYXQuZGlzcG9zZSgpO1xuICAgIHRoaXMucmVuZGVyZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb3VudHJ5U3BlYywgTG9uTGF0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5mdW5jdGlvbiByaW5nKGNvb3JkczogQXJyYXk8W251bWJlciwgbnVtYmVyXT4pOiBMb25MYXRbXSB7XG4gIHJldHVybiBjb29yZHMubWFwKChbbG9uLCBsYXRdKSA9PiAoeyBsb24sIGxhdCB9KSk7XG59XG5cbi8qKlxuICogQ2xlYW4sIHJlY29nbml6YWJsZSB3b3JsZCBjb250aW5lbnQgb3V0bGluZXMgZm9yIHRoZSAzRCBFYXJ0aCB0ZXh0dXJlIGFuZCAyRCBkcmFmdGluZyBiYXNlIG1hcC5cbiAqL1xuZXhwb3J0IGNvbnN0IFdPUkxEX0xBTkRNQVNTRVM6IEFycmF5PHsgbmFtZTogc3RyaW5nOyByaW5nczogTG9uTGF0W11bXSB9PiA9IFtcbiAge1xuICAgIG5hbWU6ICdOb3J0aCBBbWVyaWNhJyxcbiAgICByaW5nczogW1xuICAgICAgcmluZyhbXG4gICAgICAgIFstMTY4LCA2Nl0sIFstMTYyLCA3MF0sIFstMTQxLCA3MF0sIFstMTI1LCA3MF0sIFstMTEwLCA2OF0sIFstOTUsIDY4XSxcbiAgICAgICAgWy04MiwgNjRdLCBbLTc4LCA1Ml0sIFstNjQsIDYwXSwgWy01NSwgNTJdLCBbLTYwLCA0Nl0sIFstNzAsIDQyXSxcbiAgICAgICAgWy03NiwgMzVdLCBbLTgxLCAyNV0sIFstODMsIDMwXSwgWy05MCwgMjldLCBbLTk3LCAyNl0sIFstOTYsIDE5XSxcbiAgICAgICAgWy04NywgMjFdLCBbLTgzLCAxMF0sIFstNzgsIDhdLCBbLTg1LCAxMV0sIFstOTMsIDE1XSwgWy0xMDUsIDIwXSxcbiAgICAgICAgWy0xMTIsIDI4XSwgWy0xMTcsIDMyXSwgWy0xMjQsIDQyXSwgWy0xMjYsIDUwXSwgWy0xMzYsIDU4XSwgWy0xNTAsIDYwXSxcbiAgICAgICAgWy0xNjIsIDU1XSwgWy0xNjYsIDYwXSwgWy0xNjgsIDY2XSxcbiAgICAgIF0pLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnR3JlZW5sYW5kJyxcbiAgICByaW5nczogW1xuICAgICAgcmluZyhbXG4gICAgICAgIFstNDQsIDYwXSwgWy0zNiwgNjVdLCBbLTIyLCA3MF0sIFstMTgsIDc3XSwgWy0yNSwgODFdLCBbLTQ1LCA4Ml0sXG4gICAgICAgIFstNjIsIDc5XSwgWy02OCwgNzVdLCBbLTU2LCA3MF0sIFstNTIsIDY0XSwgWy00NCwgNjBdLFxuICAgICAgXSksXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdTb3V0aCBBbWVyaWNhJyxcbiAgICByaW5nczogW1xuICAgICAgcmluZyhbXG4gICAgICAgIFstNzgsIDldLCBbLTcxLCAxMl0sIFstNjIsIDEwXSwgWy01MCwgMV0sIFstMzUsIC02XSwgWy0zOCwgLTE0XSxcbiAgICAgICAgWy00MiwgLTIzXSwgWy01MywgLTM0XSwgWy02MywgLTQxXSwgWy02OCwgLTU0XSwgWy03NCwgLTUyXSwgWy03MywgLTM4XSxcbiAgICAgICAgWy03MCwgLTE4XSwgWy04MSwgLTVdLCBbLTc4LCAyXSwgWy03OCwgOV0sXG4gICAgICBdKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0V1cm9wZScsXG4gICAgcmluZ3M6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbLTksIDM3XSwgWy05LCA0M10sIFstMiwgNDNdLCBbLTQsIDQ4XSwgWzIsIDUxXSwgWzgsIDU0XSwgWzEwLCA1OF0sXG4gICAgICAgIFs1LCA2MV0sIFsxNSwgNjldLCBbMjgsIDcxXSwgWzQwLCA2Nl0sIFs1OCwgNjldLCBbNjAsIDU1XSwgWzQ4LCA0Nl0sXG4gICAgICAgIFszOCwgNDVdLCBbMjgsIDQxXSwgWzIzLCAzN10sIFsxNiwgNDBdLCBbMTIsIDQ0XSwgWzUsIDQzXSwgWy01LCAzNl0sIFstOSwgMzddLFxuICAgICAgXSksXG4gICAgICAvLyBVSyAmIElyZWxhbmQgc2ltcGxpZmllZFxuICAgICAgcmluZyhbWy02LCA1MF0sIFsyLCA1MV0sIFsxLCA1NV0sIFstMywgNThdLCBbLTYsIDU2XSwgWy02LCA1MF1dKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0FmcmljYScsXG4gICAgcmluZ3M6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbLTE3LCAxNV0sIFstMTMsIDI4XSwgWy02LCAzNl0sIFsxMCwgMzddLCBbMTIsIDMzXSwgWzI1LCAzMl0sIFszMywgMzFdLFxuICAgICAgICBbNDMsIDEyXSwgWzUxLCAxMl0sIFs0OSwgNF0sIFs0MSwgLTJdLCBbNDAsIC0xNV0sIFszNSwgLTI0XSwgWzI4LCAtMzNdLFxuICAgICAgICBbMTgsIC0zNF0sIFsxNCwgLTIyXSwgWzEyLCAtNl0sIFs5LCA0XSwgWzIsIDZdLCBbLTgsIDVdLCBbLTE2LCAxMV0sIFstMTcsIDE1XSxcbiAgICAgIF0pLFxuICAgICAgLy8gTWFkYWdhc2NhclxuICAgICAgcmluZyhbWzQ0LCAtMjVdLCBbNDcsIC0yNV0sIFs1MCwgLTE1XSwgWzQ4LCAtMTJdLCBbNDQsIC0xOF0sIFs0NCwgLTI1XV0pLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnQXNpYScsXG4gICAgcmluZ3M6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbMjcsIDQxXSwgWzM2LCAzN10sIFszNSwgMzFdLCBbNDMsIDEzXSwgWzU0LCAxN10sIFs1OSwgMjJdLCBbNTYsIDI2XSxcbiAgICAgICAgWzY3LCAyNV0sIFs3MywgMjBdLCBbNzcsIDhdLCBbODEsIDE2XSwgWzg5LCAyMl0sIFs5NywgMTZdLCBbMTAxLCAyXSxcbiAgICAgICAgWzEwNCwgMTBdLCBbMTA5LCAxM10sIFsxMDgsIDIxXSwgWzEyMSwgMjRdLCBbMTIyLCAzMV0sIFsxMjAsIDM5XSxcbiAgICAgICAgWzEyOSwgMzVdLCBbMTMxLCA0M10sIFsxNDEsIDUyXSwgWzE2MCwgNjBdLCBbMTc2LCA2Nl0sIFsxNzAsIDcwXSxcbiAgICAgICAgWzEzNSwgNzJdLCBbMTA0LCA3N10sIFs3NSwgNzNdLCBbNjAsIDY5XSwgWzU4LCA1NF0sIFs0OCwgNDZdLCBbMzgsIDQ0XSwgWzI3LCA0MV0sXG4gICAgICBdKSxcbiAgICAgIC8vIEphcGFuXG4gICAgICByaW5nKFtbMTMwLCAzMV0sIFsxMzYsIDM0XSwgWzE0MSwgMzhdLCBbMTQ1LCA0NF0sIFsxNDEsIDQ0XSwgWzEzNywgMzddLCBbMTMxLCAzNF0sIFsxMzAsIDMxXV0pLFxuICAgICAgLy8gQm9ybmVvIC8gSW5kb25lc2lhIGhpZ2hsaWdodHNcbiAgICAgIHJpbmcoW1sxMDksIC0zXSwgWzExNiwgLTNdLCBbMTE4LCA1XSwgWzExNCwgNV0sIFsxMDksIDFdLCBbMTA5LCAtM11dKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0F1c3RyYWxpYScsXG4gICAgcmluZ3M6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbMTE0LCAtMjJdLCBbMTIyLCAtMTddLCBbMTMxLCAtMTJdLCBbMTM2LCAtMTJdLCBbMTQyLCAtMTFdLCBbMTQ2LCAtMThdLFxuICAgICAgICBbMTUzLCAtMjddLCBbMTUwLCAtMzddLCBbMTQxLCAtMzhdLCBbMTM1LCAtMzVdLCBbMTI4LCAtMzJdLCBbMTE1LCAtMzRdLCBbMTE0LCAtMjJdLFxuICAgICAgXSksXG4gICAgICAvLyBOZXcgWmVhbGFuZFxuICAgICAgcmluZyhbWzE2NywgLTQ2XSwgWzE3MywgLTQxXSwgWzE3OCwgLTM3XSwgWzE3NCwgLTM1XSwgWzE3MCwgLTQyXSwgWzE2NywgLTQ2XV0pLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnQW50YXJjdGljYScsXG4gICAgcmluZ3M6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbLTE4MCwgLTc2XSwgWy0xNTAsIC03NV0sIFstMTEwLCAtNzNdLCBbLTc1LCAtNzJdLCBbLTYwLCAtNjRdLCBbLTQwLCAtNzJdLFxuICAgICAgICBbMCwgLTcwXSwgWzQ1LCAtNjhdLCBbOTAsIC02N10sIFsxMzUsIC02N10sIFsxNzAsIC03Ml0sIFsxODAsIC03Nl0sXG4gICAgICAgIFsxODAsIC04MF0sIFstMTgwLCAtODBdLCBbLTE4MCwgLTc2XSxcbiAgICAgIF0pLFxuICAgIF0sXG4gIH0sXG5dO1xuXG4vKipcbiAqIEludGVyYWN0aXZlIGRyYWdnYWJsZSBjb3VudHJ5IHNpbGhvdWV0dGVzIGZvciBNb2RlIDIgKERyYWcgJiBDb21wYXJlIERpc3RvcnRpb24gTGFiKS5cbiAqIEVhY2ggdXNlcyByZWFsLXdvcmxkIGFyZWFzIChrbVx1MDBCMikgYW5kIHJlY29nbml6YWJsZSBjb29yZGluYXRlcy5cbiAqL1xuZXhwb3J0IGNvbnN0IElOVEVSQUNUSVZFX0NPVU5UUklFUzogQ291bnRyeVNwZWNbXSA9IFtcbiAge1xuICAgIGlkOiAnZ3JlZW5sYW5kJyxcbiAgICBuYW1lOiAnR3JlZW5sYW5kJyxcbiAgICB0cnVlQXJlYUttMjogMl8xNjZfMDAwLFxuICAgIGNlbnRyb2lkOiB7IGxvbjogLTQyLCBsYXQ6IDcyIH0sXG4gICAgY29sb3I6ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC40NSknLFxuICAgIHN0cm9rZTogJyM2Y2ViZmYnLFxuICAgIGZhY3Q6ICdPbiBNZXJjYXRvciwgR3JlZW5sYW5kIGxvb2tzIGFzIGJpZyBhcyBBZnJpY2FcdTIwMTRidXQgQWZyaWNhIGlzIGFjdHVhbGx5IDE0XHUwMEQ3IGxhcmdlciEnLFxuICAgIHBvbHlnb25zOiBbXG4gICAgICByaW5nKFtcbiAgICAgICAgWy00NCwgNjBdLCBbLTM2LCA2NV0sIFstMjIsIDcwXSwgWy0xOCwgNzddLCBbLTI1LCA4MF0sIFstNDUsIDgxXSxcbiAgICAgICAgWy02MiwgNzldLCBbLTY4LCA3NV0sIFstNTYsIDcwXSwgWy01MiwgNjRdLCBbLTQ0LCA2MF0sXG4gICAgICBdKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhZnJpY2EnLFxuICAgIG5hbWU6ICdBZnJpY2EnLFxuICAgIHRydWVBcmVhS20yOiAzMF8zNzBfMDAwLFxuICAgIGNlbnRyb2lkOiB7IGxvbjogMTgsIGxhdDogMiB9LFxuICAgIGNvbG9yOiAncmdiYSgyNDQsIDE5NiwgODQsIDAuMzYpJyxcbiAgICBzdHJva2U6ICcjZmZkNTczJyxcbiAgICBmYWN0OiAnU2l0dGluZyBhY3Jvc3MgdGhlIEVxdWF0b3IsIEFmcmljYSBpcyBzaG93biBhdCAxXHUwMEQ3IHNjYWxlIG9uIE1lcmNhdG9yXHUyMDE0bWFraW5nIGl0IGxvb2sgZGVjZXB0aXZlbHkgbW9kZXN0IGNvbXBhcmVkIHRvIHBvbGFyIHJlZ2lvbnMuJyxcbiAgICBwb2x5Z29uczogW1xuICAgICAgcmluZyhbXG4gICAgICAgIFstMTcsIDE1XSwgWy0xMywgMjhdLCBbLTYsIDM2XSwgWzEwLCAzN10sIFsxMiwgMzNdLCBbMjUsIDMyXSwgWzMzLCAzMV0sXG4gICAgICAgIFs0MywgMTJdLCBbNTEsIDEyXSwgWzQ5LCA0XSwgWzQxLCAtMl0sIFs0MCwgLTE1XSwgWzM1LCAtMjRdLCBbMjgsIC0zM10sXG4gICAgICAgIFsxOCwgLTM0XSwgWzE0LCAtMjJdLCBbMTIsIC02XSwgWzksIDRdLCBbMiwgNl0sIFstOCwgNV0sIFstMTYsIDExXSwgWy0xNywgMTVdLFxuICAgICAgXSksXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWxhc2thJyxcbiAgICBuYW1lOiAnQWxhc2thJyxcbiAgICB0cnVlQXJlYUttMjogMV83MjNfMDAwLFxuICAgIGNlbnRyb2lkOiB7IGxvbjogLTE1MiwgbGF0OiA2NCB9LFxuICAgIGNvbG9yOiAncmdiYSgxMzAsIDE1NSwgMjU1LCAwLjQ4KScsXG4gICAgc3Ryb2tlOiAnI2E2YmFmZicsXG4gICAgZmFjdDogJ0FsYXNrYSBsb29rcyBodWdlIG5lYXIgNjRcdTAwQjBOIG9uIE1lcmNhdG9yLCB5ZXQgTWV4aWNvICgxLjk2TSBrbVx1MDBCMikgaXMgYWN0dWFsbHkgbGFyZ2VyIGluIHRydWUgYXJlYSEnLFxuICAgIHBvbHlnb25zOiBbXG4gICAgICByaW5nKFtcbiAgICAgICAgWy0xNjgsIDY2XSwgWy0xNjIsIDcwXSwgWy0xNDEsIDcwXSwgWy0xNDEsIDYwXSwgWy0xMzEsIDU2XSwgWy0xMzYsIDU4XSxcbiAgICAgICAgWy0xNDgsIDYwXSwgWy0xNTgsIDU2XSwgWy0xNjQsIDU1XSwgWy0xNjIsIDU5XSwgWy0xNjYsIDYxXSwgWy0xNjgsIDY2XSxcbiAgICAgIF0pLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21leGljbycsXG4gICAgbmFtZTogJ01leGljbycsXG4gICAgdHJ1ZUFyZWFLbTI6IDFfOTY0XzAwMCxcbiAgICBjZW50cm9pZDogeyBsb246IC0xMDIsIGxhdDogMjMgfSxcbiAgICBjb2xvcjogJ3JnYmEoNzYsIDIzMiwgMTU5LCAwLjQyKScsXG4gICAgc3Ryb2tlOiAnIzdlZmZjMCcsXG4gICAgZmFjdDogJ01leGljbyBpcyB+MTQlIGxhcmdlciB0aGFuIEFsYXNrYSBpbiB0cnVlIHNxdWFyZSBraWxvbWV0ZXJzXHUyMDE0ZHJhZyBBbGFza2EgZG93biBvbnRvIE1leGljbyB0byBzZWUhJyxcbiAgICBwb2x5Z29uczogW1xuICAgICAgcmluZyhbXG4gICAgICAgIFstMTE3LCAzMl0sIFstMTA4LCAzMV0sIFstMTAzLCAyOV0sIFstOTcsIDI2XSwgWy05NiwgMTldLCBbLTkwLCAyMV0sXG4gICAgICAgIFstODcsIDIxXSwgWy04OCwgMThdLCBbLTkyLCAxNV0sIFstMTAwLCAxN10sIFstMTA1LCAyMF0sIFstMTEwLCAyNV0sXG4gICAgICAgIFstMTE0LCAzMV0sIFstMTE3LCAzMl0sXG4gICAgICBdKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdicmF6aWwnLFxuICAgIG5hbWU6ICdCcmF6aWwnLFxuICAgIHRydWVBcmVhS20yOiA4XzUxNl8wMDAsXG4gICAgY2VudHJvaWQ6IHsgbG9uOiAtNTIsIGxhdDogLTExIH0sXG4gICAgY29sb3I6ICdyZ2JhKDg0LCAyMTQsIDE0MCwgMC4zNiknLFxuICAgIHN0cm9rZTogJyM3MGYyYTgnLFxuICAgIGZhY3Q6ICdCcmF6aWwgaXMgbmVhcmx5IDRcdTAwRDcgbGFyZ2VyIHRoYW4gR3JlZW5sYW5kLCBldmVuIHRob3VnaCBNZXJjYXRvciBtYWtlcyBHcmVlbmxhbmQgbG9vayBhbG1vc3QgYXMgYmlnLicsXG4gICAgcG9seWdvbnM6IFtcbiAgICAgIHJpbmcoW1xuICAgICAgICBbLTcwLCAyXSwgWy02MCwgNF0sIFstNTAsIDFdLCBbLTM1LCAtNl0sIFstMzgsIC0xNF0sIFstNDIsIC0yM10sXG4gICAgICAgIFstNTMsIC0zM10sIFstNTgsIC0yMl0sIFstNjUsIC0xMV0sIFstNzMsIC03XSwgWy03MCwgMl0sXG4gICAgICBdKSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhdXN0cmFsaWEnLFxuICAgIG5hbWU6ICdBdXN0cmFsaWEnLFxuICAgIHRydWVBcmVhS20yOiA3XzY5Ml8wMDAsXG4gICAgY2VudHJvaWQ6IHsgbG9uOiAxMzQsIGxhdDogLTI1IH0sXG4gICAgY29sb3I6ICdyZ2JhKDI1NSwgMTUyLCAxMDIsIDAuNCknLFxuICAgIHN0cm9rZTogJyNmZmJhOTQnLFxuICAgIGZhY3Q6ICdBdXN0cmFsaWEgaXMgMy41XHUwMEQ3IGxhcmdlciB0aGFuIEdyZWVubGFuZCEgVHJ5IGRyYWdnaW5nIEF1c3RyYWxpYSB1cCB0byA3MFx1MDBCME4gb24gTWVyY2F0b3IgdG8gd2F0Y2ggaXQgYmFsbG9vbi4nLFxuICAgIHBvbHlnb25zOiBbXG4gICAgICByaW5nKFtcbiAgICAgICAgWzExNCwgLTIyXSwgWzEyMiwgLTE3XSwgWzEzMSwgLTEyXSwgWzEzNiwgLTEyXSwgWzE0MiwgLTExXSwgWzE0NiwgLTE4XSxcbiAgICAgICAgWzE1MywgLTI3XSwgWzE1MCwgLTM3XSwgWzE0MSwgLTM4XSwgWzEzNSwgLTM1XSwgWzEyOCwgLTMyXSwgWzExNSwgLTM0XSwgWzExNCwgLTIyXSxcbiAgICAgIF0pLFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHsgTG9uTGF0LCBQb2ludDJELCBQcm9qZWN0aW9uSWQsIFByb2plY3Rpb25NZXRhLCBUaXNzb3REYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBERUcyUkFEID0gTWF0aC5QSSAvIDE4MDtcbmNvbnN0IFJBRDJERUcgPSAxODAgLyBNYXRoLlBJO1xuXG5leHBvcnQgY29uc3QgTUFYX01FUkNBVE9SX0xBVCA9IDgwOyAvLyBDbGVhbiB2aXN1YWwgYm91bmRzIGZvciBNZXJjYXRvciBwb2xlc1xuXG4vLyBBcnRodXIgSC4gUm9iaW5zb24gKDE5NzQpIHN0YW5kYXJkIGxvb2t1cCB0YWJsZSAoMFx1MDBCMCB0byA5MFx1MDBCMCBpbiA1XHUwMEIwIHN0ZXBzKVxuY29uc3QgUk9CSU5TT05fUExFTiA9IFtcbiAgMS4wMDAwLCAwLjk5ODYsIDAuOTk1NCwgMC45OTAwLCAwLjk4MjIsIDAuOTczMCwgMC45NjAwLFxuICAwLjk0MjcsIDAuOTIxNiwgMC44OTYyLCAwLjg2NzksIDAuODM1MCwgMC43OTg2LCAwLjc1OTcsXG4gIDAuNzE4NiwgMC42NzMyLCAwLjYyMTMsIDAuNTcyMiwgMC41MzIyLFxuXTtcblxuY29uc3QgUk9CSU5TT05fUERGRSA9IFtcbiAgMC4wMDAwLCAwLjA2MjAsIDAuMTI0MCwgMC4xODYwLCAwLjI0ODAsIDAuMzEwMCwgMC4zNzIwLFxuICAwLjQzNDAsIDAuNDk1OCwgMC41NTcxLCAwLjYxNzYsIDAuNjc2OSwgMC43MzQ2LCAwLjc5MDMsXG4gIDAuODQzNSwgMC44OTM2LCAwLjkzOTQsIDAuOTc2MSwgMS4wMDAwLFxuXTtcblxuZnVuY3Rpb24gc2FtcGxlUm9iaW5zb24oYWJzTGF0RGVnOiBudW1iZXIpOiB7IHBsZW46IG51bWJlcjsgcGRmZTogbnVtYmVyIH0ge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oOTAsIGFic0xhdERlZykpO1xuICBjb25zdCBpZHggPSBjbGFtcGVkIC8gNTtcbiAgY29uc3QgaTAgPSBNYXRoLm1pbigxNywgTWF0aC5mbG9vcihpZHgpKTtcbiAgY29uc3QgdCA9IGlkeCAtIGkwO1xuICBjb25zdCBwbGVuID0gUk9CSU5TT05fUExFTltpMF0gKyAoUk9CSU5TT05fUExFTltpMCArIDFdIC0gUk9CSU5TT05fUExFTltpMF0pICogdDtcbiAgY29uc3QgcGRmZSA9IFJPQklOU09OX1BERkVbaTBdICsgKFJPQklOU09OX1BERkVbaTAgKyAxXSAtIFJPQklOU09OX1BERkVbaTBdKSAqIHQ7XG4gIHJldHVybiB7IHBsZW4sIHBkZmUgfTtcbn1cblxuZXhwb3J0IGNvbnN0IFBST0pFQ1RJT05fTUVUQTogUmVjb3JkPFByb2plY3Rpb25JZCwgUHJvamVjdGlvbk1ldGE+ID0ge1xuICBtZXJjYXRvcjoge1xuICAgIGlkOiAnbWVyY2F0b3InLFxuICAgIG5hbWU6ICdNZXJjYXRvcicsXG4gICAgeWVhcjogJzE1NjknLFxuICAgIGJhZGdlczogW1xuICAgICAgeyBsYWJlbDogJ0NvbXBhc3MgXHUyNzEzJywga2luZDogJ29rJyB9LFxuICAgICAgeyBsYWJlbDogJ1NoYXBlIFx1MjcxMycsIGtpbmQ6ICdvaycgfSxcbiAgICAgIHsgbGFiZWw6ICdBcmVhIFx1MjcxNScsIGtpbmQ6ICd3YXJuJyB9LFxuICAgIF0sXG4gICAgbm90ZTogJ1ByZXNlcnZlcyBsb2NhbCBzaGFwZXMgYW5kIHR1cm5zIGNvbnN0YW50IGNvbXBhc3MgYmVhcmluZ3MgaW50byBzdHJhaWdodCBsaW5lc1x1MjAxNGlkZWFsIGZvciBvY2VhbiBuYXZpZ2F0aW9uXHUyMDE0YnV0IGluZmxhdGVzIHBvbGFyIGxhbmRtYXNzIGFyZWEgYnkgc2VjXHUwMEIyKGxhdCkuJyxcbiAgICBiZXN0Rm9yOiAnT2NlYW4gbmF2aWdhdGlvbiAmIGNvbnN0YW50IGNvbXBhc3MgYmVhcmluZ3MnLFxuICB9LFxuICByb2JpbnNvbjoge1xuICAgIGlkOiAncm9iaW5zb24nLFxuICAgIG5hbWU6ICdSb2JpbnNvbicsXG4gICAgeWVhcjogJzE5NjMnLFxuICAgIGJhZGdlczogW1xuICAgICAgeyBsYWJlbDogJ0JhbGFuY2VkIFx1MjcxMycsIGtpbmQ6ICdtaWQnIH0sXG4gICAgICB7IGxhYmVsOiAnQXJlYSB+Jywga2luZDogJ21pZCcgfSxcbiAgICAgIHsgbGFiZWw6ICdTaGFwZSB+Jywga2luZDogJ21pZCcgfSxcbiAgICBdLFxuICAgIG5vdGU6ICdBIHBzZXVkb2N5bGluZHJpY2FsIGNvbXByb21pc2U6IGl0IHByZXNlcnZlcyBuZWl0aGVyIGV4YWN0IGFyZWEgbm9yIGV4YWN0IGFuZ2xlcywgYnV0IGtlZXBzIGRpc3RvcnRpb24gbW9kZXJhdGUgYWNyb3NzIHRoZSB3aG9sZSBnbG9iZSBmb3IgcmVhZGFibGUgd29ybGQgYXRsYXNlcy4nLFxuICAgIGJlc3RGb3I6ICdHZW5lcmFsLXB1cnBvc2Ugd29ybGQgYXRsYXNlcyAmIHRoZW1hdGljIG1hcHMnLFxuICB9LFxuICAnZ2FsbC1wZXRlcnMnOiB7XG4gICAgaWQ6ICdnYWxsLXBldGVycycsXG4gICAgbmFtZTogJ0dhbGwtUGV0ZXJzJyxcbiAgICB5ZWFyOiAnMTg1NSAvIDE5NzMnLFxuICAgIGJhZGdlczogW1xuICAgICAgeyBsYWJlbDogJ0FyZWEgXHUyNzEzJywga2luZDogJ29rJyB9LFxuICAgICAgeyBsYWJlbDogJ1NoYXBlIFx1MjcxNScsIGtpbmQ6ICd3YXJuJyB9LFxuICAgICAgeyBsYWJlbDogJ0NvbXBhc3MgXHUyNzE1Jywga2luZDogJ3dhcm4nIH0sXG4gICAgXSxcbiAgICBub3RlOiAnU3RyaWN0bHkgZXF1YWwtYXJlYSBldmVyeXdoZXJlOiBldmVyeSBjb3VudHJ5IGFwcGVhcnMgaW4gdHJ1ZSBwcm9wb3J0aW9uISBUaGUgdHJhZGUtb2ZmIGlzIHZlcnRpY2FsIHN0cmV0Y2hpbmcgbmVhciB0aGUgRXF1YXRvciBhbmQgaG9yaXpvbnRhbCBzcXVhc2hpbmcgbmVhciB0aGUgcG9sZXMuJyxcbiAgICBiZXN0Rm9yOiAnR2xvYmFsIGRlbW9ncmFwaGljLCBjbGltYXRlICYgYXJlYSBjb21wYXJpc29ucycsXG4gIH0sXG59O1xuXG4vKipcbiAqIFByb2plY3RzIChsb24sIGxhdCkgaW4gZGVncmVlcyB0byBub3JtYWxpemVkIGRyYWZ0aW5nLXRhYmxlIGNvb3JkaW5hdGVzOlxuICogeCBpbiBbLTEsIDFdLCB5IGluIGFwcHJveGltYXRlbHkgWy0wLjY1LCAwLjY1XSAocG9zaXRpdmUgeSA9IE5vcnRoKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHByb2plY3RMb25MYXQobG9uRGVnOiBudW1iZXIsIGxhdERlZzogbnVtYmVyLCBwcm9qOiBQcm9qZWN0aW9uSWQpOiBQb2ludDJEIHtcbiAgY29uc3QgbG9uID0gTWF0aC5tYXgoLTE4MCwgTWF0aC5taW4oMTgwLCBsb25EZWcpKTtcbiAgY29uc3QgbGF0ID0gTWF0aC5tYXgoLTg5LjUsIE1hdGgubWluKDg5LjUsIGxhdERlZykpO1xuICBjb25zdCBsYW0gPSBsb24gKiBERUcyUkFEO1xuXG4gIGlmIChwcm9qID09PSAnbWVyY2F0b3InKSB7XG4gICAgY29uc3QgY2xhbXBlZExhdCA9IE1hdGgubWF4KC1NQVhfTUVSQ0FUT1JfTEFULCBNYXRoLm1pbihNQVhfTUVSQ0FUT1JfTEFULCBsYXQpKTtcbiAgICBjb25zdCBwaGkgPSBjbGFtcGVkTGF0ICogREVHMlJBRDtcbiAgICBjb25zdCB4ID0gbGFtIC8gTWF0aC5QSTsgLy8gWy0xLCAxXVxuICAgIC8vIFRydWUgTWVyY2F0b3IgeSA9IGxuKHRhbihwaS80ICsgcGhpLzIpKSAvIHBpXG4gICAgLy8gU2NhbGUgc2xpZ2h0bHkgc28gODBcdTAwQjAgZml0cyBuaWNlbHkgd2l0aGluIFstMC43MiwgMC43Ml1cbiAgICBjb25zdCByYXdZID0gTWF0aC5sb2coTWF0aC50YW4oTWF0aC5QSSAvIDQgKyBwaGkgLyAyKSkgLyBNYXRoLlBJO1xuICAgIGNvbnN0IG1heFJhdyA9IE1hdGgubG9nKE1hdGgudGFuKE1hdGguUEkgLyA0ICsgKE1BWF9NRVJDQVRPUl9MQVQgKiBERUcyUkFEKSAvIDIpKSAvIE1hdGguUEk7XG4gICAgY29uc3QgeSA9IChyYXdZIC8gbWF4UmF3KSAqIDAuNjY7XG4gICAgcmV0dXJuIHsgeCwgeSB9O1xuICB9XG5cbiAgaWYgKHByb2ogPT09ICdyb2JpbnNvbicpIHtcbiAgICBjb25zdCB7IHBsZW4sIHBkZmUgfSA9IHNhbXBsZVJvYmluc29uKE1hdGguYWJzKGxhdCkpO1xuICAgIGNvbnN0IHNpZ24gPSBsYXQgPCAwID8gLTEgOiAxO1xuICAgIC8vIFN0YW5kYXJkIFJvYmluc29uIGFzcGVjdCByYXRpbzogd2lkdGggPSAyICogMC44NDg3ICogcGksIGhlaWdodCA9IDIgKiAxLjM1MjMgLT4gSC9XIFx1MjI0OCAwLjUwNzJcbiAgICBjb25zdCB4ID0gKGxvbiAvIDE4MCkgKiBwbGVuO1xuICAgIGNvbnN0IHkgPSBzaWduICogcGRmZSAqIDAuNTA3MjtcbiAgICByZXR1cm4geyB4LCB5IH07XG4gIH1cblxuICAvLyBHYWxsLVBldGVycyAoQ3lsaW5kcmljYWwgRXF1YWwtQXJlYSB3aXRoIHN0YW5kYXJkIHBhcmFsbGVscyBhdCA0NVx1MDBCME4vUylcbiAgLy8gU3RhbmRhcmQgYXNwZWN0IHJhdGlvOiBXIC8gSCA9IHBpIC8gMiBcdTIyNDggMS41NzA4IC0+IEggLyBXID0gMiAvIHBpIFx1MjI0OCAwLjYzNjZcbiAgY29uc3QgcGhpID0gbGF0ICogREVHMlJBRDtcbiAgY29uc3QgeCA9IGxvbiAvIDE4MDsgLy8gWy0xLCAxXVxuICBjb25zdCB5ID0gTWF0aC5zaW4ocGhpKSAqICgyIC8gTWF0aC5QSSk7IC8vIFstMC42MzY2LCAwLjYzNjZdXG4gIHJldHVybiB7IHgsIHkgfTtcbn1cblxuLyoqXG4gKiBJbnZlcnNlIHByb2plY3Rpb24gZnJvbSBub3JtYWxpemVkIG1hcCBjb29yZHMgKHgsIHkpIGJhY2sgdG8gKGxvbiwgbGF0KSBpbiBkZWdyZWVzLlxuICogUmV0dXJucyBudWxsIGlmIG91dHNpZGUgdGhlIHByb2plY3RlZCBFYXJ0aCBib3VuZGFyeSAoZS5nLiBSb2JpbnNvbiBjb3JuZXJzKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHVucHJvamVjdFhZKHg6IG51bWJlciwgeTogbnVtYmVyLCBwcm9qOiBQcm9qZWN0aW9uSWQpOiBMb25MYXQgfCBudWxsIHtcbiAgaWYgKHByb2ogPT09ICdtZXJjYXRvcicpIHtcbiAgICBpZiAoTWF0aC5hYnMoeCkgPiAxLjAyIHx8IE1hdGguYWJzKHkpID4gMC42OCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbWF4UmF3ID0gTWF0aC5sb2coTWF0aC50YW4oTWF0aC5QSSAvIDQgKyAoTUFYX01FUkNBVE9SX0xBVCAqIERFRzJSQUQpIC8gMikpIC8gTWF0aC5QSTtcbiAgICBjb25zdCByYXdZID0gKE1hdGgubWF4KC0wLjY2LCBNYXRoLm1pbigwLjY2LCB5KSkgLyAwLjY2KSAqIG1heFJhdztcbiAgICBjb25zdCBwaGkgPSAyICogTWF0aC5hdGFuKE1hdGguZXhwKHJhd1kgKiBNYXRoLlBJKSkgLSBNYXRoLlBJIC8gMjtcbiAgICByZXR1cm4ge1xuICAgICAgbG9uOiBNYXRoLm1heCgtMTgwLCBNYXRoLm1pbigxODAsIHggKiAxODApKSxcbiAgICAgIGxhdDogTWF0aC5tYXgoLU1BWF9NRVJDQVRPUl9MQVQsIE1hdGgubWluKE1BWF9NRVJDQVRPUl9MQVQsIHBoaSAqIFJBRDJERUcpKSxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHByb2ogPT09ICdnYWxsLXBldGVycycpIHtcbiAgICBpZiAoTWF0aC5hYnMoeCkgPiAxLjAyIHx8IE1hdGguYWJzKHkpID4gMC42NSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc2luUGhpID0gTWF0aC5tYXgoLTEsIE1hdGgubWluKDEsIHkgLyAoMiAvIE1hdGguUEkpKSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGxvbjogTWF0aC5tYXgoLTE4MCwgTWF0aC5taW4oMTgwLCB4ICogMTgwKSksXG4gICAgICBsYXQ6IE1hdGguYXNpbihzaW5QaGkpICogUkFEMkRFRyxcbiAgICB9O1xuICB9XG5cbiAgLy8gUm9iaW5zb24gaW52ZXJzZSB2aWEgYmluYXJ5IHNlYXJjaCBvbiBsYXRpdHVkZVxuICBjb25zdCBhYnNZID0gTWF0aC5hYnMoeSk7XG4gIGlmIChhYnNZID4gMC41MTUpIHJldHVybiBudWxsO1xuICBjb25zdCB0YXJnZXRQZGZlID0gTWF0aC5taW4oMSwgYWJzWSAvIDAuNTA3Mik7XG4gIGxldCBsbyA9IDA7XG4gIGxldCBoaSA9IDkwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICBjb25zdCBtaWQgPSAobG8gKyBoaSkgKiAwLjU7XG4gICAgaWYgKHNhbXBsZVJvYmluc29uKG1pZCkucGRmZSA8IHRhcmdldFBkZmUpIGxvID0gbWlkO1xuICAgIGVsc2UgaGkgPSBtaWQ7XG4gIH1cbiAgY29uc3QgYWJzTGF0ID0gKGxvICsgaGkpICogMC41O1xuICBjb25zdCB7IHBsZW4gfSA9IHNhbXBsZVJvYmluc29uKGFic0xhdCk7XG4gIGlmIChNYXRoLmFicyh4KSA+IHBsZW4gKyAwLjAyKSByZXR1cm4gbnVsbDtcbiAgY29uc3QgbG9uID0gTWF0aC5tYXgoLTE4MCwgTWF0aC5taW4oMTgwLCAoeCAvIHBsZW4pICogMTgwKSk7XG4gIGNvbnN0IGxhdCA9IHkgPCAwID8gLWFic0xhdCA6IGFic0xhdDtcbiAgcmV0dXJuIHsgbG9uLCBsYXQgfTtcbn1cblxuLyoqXG4gKiBFeGFjdCB0aGVvcmV0aWNhbCBhcmVhIGRpc3RvcnRpb24gbXVsdGlwbGllciBhdCBhIGdpdmVuIGxhdGl0dWRlXG4gKiByZWxhdGl2ZSB0byBhbiBlcXVhbC1hcmVhIGJhc2VsaW5lIGF0IHRoZSBFcXVhdG9yICgxLjAgPSB0cnVlIGFyZWEpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0QXJlYURpc3RvcnRpb25BdExhdChsYXREZWc6IG51bWJlciwgcHJvajogUHJvamVjdGlvbklkKTogbnVtYmVyIHtcbiAgY29uc3QgYWJzTGF0ID0gTWF0aC5taW4oODAsIE1hdGguYWJzKGxhdERlZykpO1xuICBjb25zdCBwaGkgPSBhYnNMYXQgKiBERUcyUkFEO1xuICBpZiAocHJvaiA9PT0gJ21lcmNhdG9yJykge1xuICAgIGNvbnN0IGMgPSBNYXRoLmNvcyhwaGkpO1xuICAgIHJldHVybiAxIC8gTWF0aC5tYXgoMC4wMiwgYyAqIGMpO1xuICB9XG4gIGlmIChwcm9qID09PSAnZ2FsbC1wZXRlcnMnKSB7XG4gICAgcmV0dXJuIDEuMDsgLy8gRXF1YWwtYXJlYSBldmVyeXdoZXJlIVxuICB9XG4gIC8vIFJvYmluc29uOiBjb21wdXRlIG51bWVyaWNhbGx5IGZyb20gSmFjb2JpYW4gcmVsYXRpdmUgdG8gRXF1YXRvclxuICBjb25zdCB0MCA9IGNvbXB1dGVUaXNzb3QoMCwgMCwgJ3JvYmluc29uJyk7XG4gIGNvbnN0IHQxID0gY29tcHV0ZVRpc3NvdCgwLCBhYnNMYXQsICdyb2JpbnNvbicpO1xuICByZXR1cm4gdDEuYXJlYVNjYWxlIC8gTWF0aC5tYXgoMWUtNSwgdDAuYXJlYVNjYWxlKTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBleGFjdCBUaXNzb3QncyBJbmRpY2F0cml4IGVsbGlwc2UgcGFyYW1ldGVycyBhdCAobG9uRGVnLCBsYXREZWcpXG4gKiB2aWEgbnVtZXJpY2FsIEphY29iaWFuIG9mIHRoZSBwcm9qZWN0aW9uIHdydCB0cnVlIHNwaGVyaWNhbCBhcmMtbGVuZ3RoIChjb3MocGhpKSBkTGFtLCBkUGhpKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVUaXNzb3QobG9uRGVnOiBudW1iZXIsIGxhdERlZzogbnVtYmVyLCBwcm9qOiBQcm9qZWN0aW9uSWQpOiBUaXNzb3REYXRhIHtcbiAgY29uc3QgZXBzID0gMC4yNTsgLy8gZGVncmVlc1xuICBjb25zdCBwaGkgPSBsYXREZWcgKiBERUcyUkFEO1xuICBjb25zdCBjb3NQaGkgPSBNYXRoLm1heCgwLjA4LCBNYXRoLmNvcyhwaGkpKTtcblxuICBjb25zdCBwQyA9IHByb2plY3RMb25MYXQobG9uRGVnLCBsYXREZWcsIHByb2opO1xuICBjb25zdCBwRSA9IHByb2plY3RMb25MYXQobG9uRGVnICsgZXBzLCBsYXREZWcsIHByb2opO1xuICBjb25zdCBwVyA9IHByb2plY3RMb25MYXQobG9uRGVnIC0gZXBzLCBsYXREZWcsIHByb2opO1xuICBjb25zdCBwTiA9IHByb2plY3RMb25MYXQobG9uRGVnLCBNYXRoLm1pbig4MiwgbGF0RGVnICsgZXBzKSwgcHJvaik7XG4gIGNvbnN0IHBTID0gcHJvamVjdExvbkxhdChsb25EZWcsIE1hdGgubWF4KC04MiwgbGF0RGVnIC0gZXBzKSwgcHJvaik7XG5cbiAgY29uc3QgZExhbVJhZCA9IDIgKiBlcHMgKiBERUcyUkFEO1xuICBjb25zdCBkUGhpUmFkID0gKE1hdGgubWluKDgyLCBsYXREZWcgKyBlcHMpIC0gTWF0aC5tYXgoLTgyLCBsYXREZWcgLSBlcHMpKSAqIERFRzJSQUQ7XG5cbiAgLy8gSmFjb2JpYW4gY29sdW1ucyB3cnQgdW5pdCBzcGhlcmljYWwgdGFuZ2VudCB2ZWN0b3JzIChlYXN0ID0gY29zKHBoaSkgZExhbSwgbm9ydGggPSBkUGhpKVxuICBjb25zdCBqMTEgPSAocEUueCAtIHBXLngpIC8gKGRMYW1SYWQgKiBjb3NQaGkpO1xuICBjb25zdCBqMjEgPSAocEUueSAtIHBXLnkpIC8gKGRMYW1SYWQgKiBjb3NQaGkpO1xuICBjb25zdCBqMTIgPSAocE4ueCAtIHBTLngpIC8gTWF0aC5tYXgoMWUtNSwgZFBoaVJhZCk7XG4gIGNvbnN0IGoyMiA9IChwTi55IC0gcFMueSkgLyBNYXRoLm1heCgxZS01LCBkUGhpUmFkKTtcblxuICAvLyBTVkQgb2YgMngyIG1hdHJpeCBKIC0+IEogKiBKXlQgPSBbW0EsIEJdLCBbQiwgQ11dXG4gIGNvbnN0IEEgPSBqMTEgKiBqMTEgKyBqMTIgKiBqMTI7XG4gIGNvbnN0IEIgPSBqMTEgKiBqMjEgKyBqMTIgKiBqMjI7XG4gIGNvbnN0IEMgPSBqMjEgKiBqMjEgKyBqMjIgKiBqMjI7XG5cbiAgY29uc3QgdHJhY2UgPSBBICsgQztcbiAgY29uc3QgZGlmZiA9IEEgLSBDO1xuICBjb25zdCBkaXNjID0gTWF0aC5zcXJ0KE1hdGgubWF4KDAsIGRpZmYgKiBkaWZmICsgNCAqIEIgKiBCKSk7XG5cbiAgY29uc3QgZWlnMSA9IE1hdGgubWF4KDFlLTYsIDAuNSAqICh0cmFjZSArIGRpc2MpKTtcbiAgY29uc3QgZWlnMiA9IE1hdGgubWF4KDFlLTYsIDAuNSAqICh0cmFjZSAtIGRpc2MpKTtcblxuICBjb25zdCBhID0gTWF0aC5zcXJ0KGVpZzEpO1xuICBjb25zdCBiID0gTWF0aC5zcXJ0KGVpZzIpO1xuICBjb25zdCBhbmdsZVJhZCA9IDAuNSAqIE1hdGguYXRhbjIoMiAqIEIsIGRpZmYpO1xuXG4gIC8vIE5vcm1hbGl6ZSBzY2FsZSByZWxhdGl2ZSB0byBFcXVhdG9yIE1lcmNhdG9yIHNjYWxlICgxIC8gcGkpXG4gIGNvbnN0IGJhc2VTY2FsZSA9IDEgLyBNYXRoLlBJO1xuICBjb25zdCBub3JtQSA9IGEgLyBiYXNlU2NhbGU7XG4gIGNvbnN0IG5vcm1CID0gYiAvIGJhc2VTY2FsZTtcblxuICAvLyBFeGFjdCBhcmVhIHNjYWxlIHJlbGF0aXZlIHRvIHVuaXQgc3BoZXJlIChub3JtYWxpemVkIHRvIDEuMCBhdCBzdGFuZGFyZCBwYXJhbGxlbHMgLyBlcXVhdG9yKVxuICBsZXQgYXJlYVNjYWxlID0gbm9ybUEgKiBub3JtQjtcbiAgaWYgKHByb2ogPT09ICdnYWxsLXBldGVycycpIHtcbiAgICBhcmVhU2NhbGUgPSAxLjA7XG4gIH0gZWxzZSBpZiAocHJvaiA9PT0gJ21lcmNhdG9yJykge1xuICAgIGNvbnN0IGMgPSBNYXRoLmNvcyhwaGkpO1xuICAgIGFyZWFTY2FsZSA9IDEgLyBNYXRoLm1heCgwLjAyLCBjICogYyk7XG4gIH0gZWxzZSB7XG4gICAgLy8gTm9ybWFsaXplIFJvYmluc29uIGFyZWEgc2NhbGUgc28gMFx1MDBCMCBsYXQgXHUyMjQ4IDEuMFxuICAgIGFyZWFTY2FsZSA9IChub3JtQSAqIG5vcm1CKSAvIDAuODU1O1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBsb246IGxvbkRlZyxcbiAgICBsYXQ6IGxhdERlZyxcbiAgICB4OiBwQy54LFxuICAgIHk6IHBDLnksXG4gICAgc2VtaU1ham9yOiBub3JtQSxcbiAgICBzZW1pTWlub3I6IG5vcm1CLFxuICAgIGFuZ2xlUmFkLFxuICAgIGFyZWFTY2FsZSxcbiAgICBzaGFwZVJhdGlvOiBub3JtQSAvIE1hdGgubWF4KDFlLTUsIG5vcm1CKSxcbiAgfTtcbn1cblxuLyoqXG4gKiBDb252ZXJ0cyAobG9uLCBsYXQpIGRlZ3JlZXMgdG8gYSB1bml0IDNEIHNwaGVyZSB2ZWN0b3IgKHgsIHksIHopXG4gKiB3aGVyZSB5IGlzIE5vcnRoIFBvbGUsICt6IGlzIHByaW1lIG1lcmlkaWFuIChsb249MCksICt4IGlzIDkwXHUwMEIwRS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGxvbkxhdFRvU3BoZXJlM0QobG9uRGVnOiBudW1iZXIsIGxhdERlZzogbnVtYmVyLCByYWRpdXMgPSAxKTogW251bWJlciwgbnVtYmVyLCBudW1iZXJdIHtcbiAgY29uc3QgcGhpID0gbGF0RGVnICogREVHMlJBRDtcbiAgY29uc3QgbGFtID0gbG9uRGVnICogREVHMlJBRDtcbiAgY29uc3QgY29zUGhpID0gTWF0aC5jb3MocGhpKTtcbiAgcmV0dXJuIFtcbiAgICByYWRpdXMgKiBjb3NQaGkgKiBNYXRoLnNpbihsYW0pLFxuICAgIHJhZGl1cyAqIE1hdGguc2luKHBoaSksXG4gICAgcmFkaXVzICogY29zUGhpICogTWF0aC5jb3MobGFtKSxcbiAgXTtcbn1cblxuLyoqXG4gKiBSb3RhdGVzIGEgY291bnRyeSBwb2x5Z29uIG9uIHRoZSB0cnVlIDNEIHNwaGVyZSBmcm9tIGl0cyBob21lIGNlbnRyb2lkIChmcm9tTG9uLCBmcm9tTGF0KVxuICogdG8gYSB0YXJnZXQgKHRvTG9uLCB0b0xhdCkgd2hpbGUgcHJlc2VydmluZyB0cnVlIHNwaGVyaWNhbCBhcmVhICYgc2hhcGUhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWxvY2F0ZVJpbmdPblNwaGVyZShcbiAgcmluZzogTG9uTGF0W10sXG4gIGZyb21Mb246IG51bWJlcixcbiAgZnJvbUxhdDogbnVtYmVyLFxuICB0b0xvbjogbnVtYmVyLFxuICB0b0xhdDogbnVtYmVyXG4pOiBMb25MYXRbXSB7XG4gIGNvbnN0IGxhdDAgPSBmcm9tTGF0ICogREVHMlJBRDtcbiAgY29uc3QgbGF0MSA9IHRvTGF0ICogREVHMlJBRDtcbiAgY29uc3QgZExhdCA9IGxhdDEgLSBsYXQwO1xuICBjb25zdCBjb3NEID0gTWF0aC5jb3MoZExhdCk7XG4gIGNvbnN0IHNpbkQgPSBNYXRoLnNpbihkTGF0KTtcblxuICByZXR1cm4gcmluZy5tYXAoKHB0KSA9PiB7XG4gICAgLy8gMS4gU2hpZnQgbG9uZ2l0dWRlIHNvIGhvbWUgY2VudHJvaWQgbGllcyBvbiB0aGUgcHJpbWUgbWVyaWRpYW4gKGxvbiA9IDApXG4gICAgY29uc3QgcmVsTG9uID0gKHB0LmxvbiAtIGZyb21Mb24pICogREVHMlJBRDtcbiAgICBjb25zdCBwaGkgPSBwdC5sYXQgKiBERUcyUkFEO1xuICAgIGNvbnN0IGNvc1BoaSA9IE1hdGguY29zKHBoaSk7XG5cbiAgICAvLyAzRCBwb2ludCBvbiB1bml0IHNwaGVyZSAoeiA9IHByaW1lIG1lcmlkaWFuLCB5ID0gbm9ydGgsIHggPSBlYXN0KVxuICAgIGNvbnN0IHggPSBjb3NQaGkgKiBNYXRoLnNpbihyZWxMb24pO1xuICAgIGNvbnN0IHkgPSBNYXRoLnNpbihwaGkpO1xuICAgIGNvbnN0IHogPSBjb3NQaGkgKiBNYXRoLmNvcyhyZWxMb24pO1xuXG4gICAgLy8gMi4gUm90YXRlIGFyb3VuZCBYLWF4aXMgYnkgZExhdCAoc2hpZnRzIHByaW1lIG1lcmlkaWFuIHBvaW50IGZyb20gbGF0MCAtPiBsYXQxKVxuICAgIGNvbnN0IHkyID0geSAqIGNvc0QgKyB6ICogc2luRDtcbiAgICBjb25zdCB6MiA9IC15ICogc2luRCArIHogKiBjb3NEO1xuXG4gICAgLy8gMy4gQ29udmVydCBiYWNrIHRvIChsb24sIGxhdCkgYW5kIHNoaWZ0IHRvIHRvTG9uXG4gICAgY29uc3QgbmV3TGF0ID0gTWF0aC5hc2luKE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCB5MikpKSAqIFJBRDJERUc7XG4gICAgbGV0IG5ld0xvbiA9IE1hdGguYXRhbjIoeCwgejIpICogUkFEMkRFRyArIHRvTG9uO1xuICAgIC8vIFdyYXAgc29mdGx5IGludG8gWy0xODAsIDE4MF1cbiAgICB3aGlsZSAobmV3TG9uID4gMTgwKSBuZXdMb24gLT0gMzYwO1xuICAgIHdoaWxlIChuZXdMb24gPCAtMTgwKSBuZXdMb24gKz0gMzYwO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGxvbjogbmV3TG9uLFxuICAgICAgbGF0OiBNYXRoLm1heCgtNzksIE1hdGgubWluKDc5LCBuZXdMYXQpKSxcbiAgICB9O1xuICB9KTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBleGFjdCBjb25zdGFudC1jb21wYXNzIGJlYXJpbmcgKHJodW1iIGxpbmUgLyBsb3hvZHJvbWUpIGluIGRlZ3JlZXMgKDBcdTAwQjA9TiwgOTBcdTAwQjA9RSlcbiAqIGZyb20gcG9pbnQgQSB0byBwb2ludCBCIG9uIHRoZSBFYXJ0aC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVSaHVtYkJlYXJpbmcoYTogTG9uTGF0LCBiOiBMb25MYXQpOiBudW1iZXIge1xuICBjb25zdCBwaGkxID0gYS5sYXQgKiBERUcyUkFEO1xuICBjb25zdCBwaGkyID0gYi5sYXQgKiBERUcyUkFEO1xuICBsZXQgZExhbSA9IChiLmxvbiAtIGEubG9uKSAqIERFRzJSQUQ7XG4gIGlmIChNYXRoLmFicyhkTGFtKSA+IE1hdGguUEkpIHtcbiAgICBkTGFtID0gZExhbSA+IDAgPyAtKDIgKiBNYXRoLlBJIC0gZExhbSkgOiAyICogTWF0aC5QSSArIGRMYW07XG4gIH1cbiAgY29uc3QgZFBzaSA9IE1hdGgubG9nKE1hdGgudGFuKE1hdGguUEkgLyA0ICsgcGhpMiAvIDIpIC8gTWF0aC50YW4oTWF0aC5QSSAvIDQgKyBwaGkxIC8gMikpO1xuICBjb25zdCBicm5nID0gTWF0aC5hdGFuMihkTGFtLCBkUHNpKSAqIFJBRDJERUc7XG4gIHJldHVybiAoYnJuZyArIDM2MCkgJSAzNjA7XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIHBvaW50cyBhbG9uZyBhIGNvbnN0YW50LWNvbXBhc3Mgcmh1bWIgbGluZSBmcm9tIEEgdG8gQiAoc3RyYWlnaHQgb24gTWVyY2F0b3IhKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZVJodW1iTGluZShhOiBMb25MYXQsIGI6IExvbkxhdCwgc3RlcHMgPSA0MCk6IExvbkxhdFtdIHtcbiAgY29uc3QgcHRzOiBMb25MYXRbXSA9IFtdO1xuICBjb25zdCBwQSA9IHByb2plY3RMb25MYXQoYS5sb24sIGEubGF0LCAnbWVyY2F0b3InKTtcbiAgY29uc3QgcEIgPSBwcm9qZWN0TG9uTGF0KGIubG9uLCBiLmxhdCwgJ21lcmNhdG9yJyk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgIGNvbnN0IHggPSBwQS54ICsgKHBCLnggLSBwQS54KSAqIHQ7XG4gICAgY29uc3QgeSA9IHBBLnkgKyAocEIueSAtIHBBLnkpICogdDtcbiAgICBjb25zdCBsbCA9IHVucHJvamVjdFhZKHgsIHksICdtZXJjYXRvcicpO1xuICAgIGlmIChsbCkgcHRzLnB1c2gobGwpO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIHBvaW50cyBhbG9uZyBhIHZpc3VhbGx5IHN0cmFpZ2h0IGxpbmUgb24gYSBnaXZlbiBwcm9qZWN0aW9uICh3aGljaCBjdXJ2ZXMgaW4gdHJ1ZSBiZWFyaW5nIG9uIG5vbi1NZXJjYXRvciBtYXBzISkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVWaXN1YWxTdHJhaWdodExpbmUoYTogTG9uTGF0LCBiOiBMb25MYXQsIHByb2o6IFByb2plY3Rpb25JZCwgc3RlcHMgPSA0MCk6IExvbkxhdFtdIHtcbiAgY29uc3QgcHRzOiBMb25MYXRbXSA9IFtdO1xuICBjb25zdCBwQSA9IHByb2plY3RMb25MYXQoYS5sb24sIGEubGF0LCBwcm9qKTtcbiAgY29uc3QgcEIgPSBwcm9qZWN0TG9uTGF0KGIubG9uLCBiLmxhdCwgcHJvaik7XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgIGNvbnN0IHggPSBwQS54ICsgKHBCLnggLSBwQS54KSAqIHQ7XG4gICAgY29uc3QgeSA9IHBBLnkgKyAocEIueSAtIHBBLnkpICogdDtcbiAgICBjb25zdCBsbCA9IHVucHJvamVjdFhZKHgsIHksIHByb2opO1xuICAgIGlmIChsbCkgcHRzLnB1c2gobGwpO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb3VudHJ5U3BlYywgTGFiTW9kZSwgTG9uTGF0LCBQb2ludDJELCBQcm9qZWN0aW9uSWQgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBERUxJVkVSWV9ST1VURVMsIFNBRkFSSV9UQVJHRVRTIH0gZnJvbSAnLi9jaGFsbGVuZ2VzJztcbmltcG9ydCB7IElOVEVSQUNUSVZFX0NPVU5UUklFUywgV09STERfTEFORE1BU1NFUyB9IGZyb20gJy4vZ2VvRGF0YSc7XG5pbXBvcnQge1xuICBjb21wdXRlUmh1bWJCZWFyaW5nLFxuICBjb21wdXRlVGlzc290LFxuICBnZXRBcmVhRGlzdG9ydGlvbkF0TGF0LFxuICBwcm9qZWN0TG9uTGF0LFxuICByZWxvY2F0ZVJpbmdPblNwaGVyZSxcbiAgc2FtcGxlUmh1bWJMaW5lLFxuICBzYW1wbGVWaXN1YWxTdHJhaWdodExpbmUsXG4gIHVucHJvamVjdFhZLFxufSBmcm9tICcuL3Byb2plY3Rpb25zJztcblxuZXhwb3J0IGludGVyZmFjZSBEcmFnZ2FibGVDb3VudHJ5U3RhdGUge1xuICBzcGVjOiBDb3VudHJ5U3BlYztcbiAgY3VycmVudExvbjogbnVtYmVyO1xuICBjdXJyZW50TGF0OiBudW1iZXI7XG4gIGFwcGFyZW50QXJlYUttMjogbnVtYmVyO1xuICBpbmZsYXRpb25GYWN0b3I6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBNYXAyRENhbGxiYWNrcyB7XG4gIG9uQ291bnRyeUNoYW5nZTogKGVudHJ5OiBEcmFnZ2FibGVDb3VudHJ5U3RhdGUpID0+IHZvaWQ7XG4gIG9uUGlja3VwOiAoKSA9PiB2b2lkO1xuICBvbkRyb3A6ICgpID0+IHZvaWQ7XG4gIG9uRGVsaXZlcnlDb21wbGV0ZTogKHN1Y2Nlc3M6IGJvb2xlYW4sIG1lc3NhZ2U6IHN0cmluZywgcG9pbnRzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2FmYXJpQ2xpY2s6IChoaXQ6IGJvb2xlYW4sIG1lc3NhZ2U6IHN0cmluZywgcG9pbnRzOiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBNYXBWaWV3cG9ydCB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIGhhbGZXOiBudW1iZXI7XG4gIGhhbGZIOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBNYXAyRFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGNiOiBNYXAyRENhbGxiYWNrcztcblxuICBwcml2YXRlIG1vZGU6IExhYk1vZGUgPSAnY29tcGFyZSc7XG4gIHByaXZhdGUgcHJvamVjdGlvbjogUHJvamVjdGlvbklkID0gJ21lcmNhdG9yJztcbiAgcHJpdmF0ZSB0aXNzb3RWaXNpYmxlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBzY2FsZUxhdCA9IDYwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIC8vIE1vZGUgMjogRHJhZ2dhYmxlIGNvdW50cmllc1xuICBwcml2YXRlIGNvdW50cmllczogRHJhZ2dhYmxlQ291bnRyeVN0YXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZElkID0gJ2dyZWVubGFuZCc7XG4gIHByaXZhdGUgZHJhZ2dpbmdJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ09mZnNldExvbiA9IDA7XG4gIHByaXZhdGUgZHJhZ09mZnNldExhdCA9IDA7XG5cbiAgLy8gTW9kZSA0OiBQcmVjaXNpb24gRGVsaXZlcnlcbiAgcHJpdmF0ZSBkZWxpdmVyeUlkeCA9IDA7XG4gIHByaXZhdGUgc2hpcFNhaWxpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaGlwVCA9IDA7XG4gIHByaXZhdGUgc2hpcFN1Y2Nlc3MgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaGlwUGF0aDogTG9uTGF0W10gPSBbXTtcbiAgcHJpdmF0ZSBzaGlwQmVhcmluZ0RlZyA9IDI3MDtcblxuICAvLyBNb2RlIDU6IERpc3RvcnRpb24gU2FmYXJpXG4gIHByaXZhdGUgc2FmYXJpSWR4ID0gMDtcbiAgcHJpdmF0ZSBwb2ludGVyU2NyZWVuOiBQb2ludDJEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2FmYXJpRm91bmQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzYWZhcmlQdWxzZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgY2I6IE1hcDJEQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy5jYiA9IGNiO1xuXG4gICAgdGhpcy5yZXNldENvdW50cmllcygpO1xuICAgIHRoaXMuc2V0dXBEZWxpdmVyeVJvdXRlKDApO1xuICAgIHRoaXMuYmluZFBvaW50ZXIoKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzZXRDb3VudHJpZXMoKTogdm9pZCB7XG4gICAgdGhpcy5jb3VudHJpZXMgPSBJTlRFUkFDVElWRV9DT1VOVFJJRVMubWFwKChzcGVjKSA9PiB7XG4gICAgICBjb25zdCBpbmZsYXRpb24gPSBnZXRBcmVhRGlzdG9ydGlvbkF0TGF0KHNwZWMuY2VudHJvaWQubGF0LCB0aGlzLnByb2plY3Rpb24pO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc3BlYyxcbiAgICAgICAgY3VycmVudExvbjogc3BlYy5jZW50cm9pZC5sb24sXG4gICAgICAgIGN1cnJlbnRMYXQ6IHNwZWMuY2VudHJvaWQubGF0LFxuICAgICAgICBpbmZsYXRpb25GYWN0b3I6IGluZmxhdGlvbixcbiAgICAgICAgYXBwYXJlbnRBcmVhS20yOiBNYXRoLnJvdW5kKHNwZWMudHJ1ZUFyZWFLbTIgKiBpbmZsYXRpb24pLFxuICAgICAgfTtcbiAgICB9KTtcbiAgICB0aGlzLnNlbGVjdGVkSWQgPSAnZ3JlZW5sYW5kJztcbiAgICB0aGlzLmVtaXRTZWxlY3RlZENvdW50cnkoKTtcbiAgfVxuXG4gIGFwcGx5Q29tcGFyZVByZXNldChwcmVzZXQ6ICdncmVlbmxhbmQtYWZyaWNhJyB8ICdhbGFza2EtbWV4aWNvJyk6IHZvaWQge1xuICAgIHRoaXMucmVzZXRDb3VudHJpZXMoKTtcbiAgICBpZiAocHJlc2V0ID09PSAnZ3JlZW5sYW5kLWFmcmljYScpIHtcbiAgICAgIGNvbnN0IGdsID0gdGhpcy5jb3VudHJpZXMuZmluZCgoYykgPT4gYy5zcGVjLmlkID09PSAnZ3JlZW5sYW5kJyk7XG4gICAgICBpZiAoZ2wpIHtcbiAgICAgICAgZ2wuY3VycmVudExvbiA9IDE4O1xuICAgICAgICBnbC5jdXJyZW50TGF0ID0gMjtcbiAgICAgICAgdGhpcy5zZWxlY3RlZElkID0gJ2dyZWVubGFuZCc7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGFrID0gdGhpcy5jb3VudHJpZXMuZmluZCgoYykgPT4gYy5zcGVjLmlkID09PSAnYWxhc2thJyk7XG4gICAgICBpZiAoYWspIHtcbiAgICAgICAgYWsuY3VycmVudExvbiA9IC0xMDI7XG4gICAgICAgIGFrLmN1cnJlbnRMYXQgPSAyMztcbiAgICAgICAgdGhpcy5zZWxlY3RlZElkID0gJ2FsYXNrYSc7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlQ291bnRyeU1ldHJpY3MoKTtcbiAgICB0aGlzLmVtaXRTZWxlY3RlZENvdW50cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlQ291bnRyeU1ldHJpY3MoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY291bnRyaWVzKSB7XG4gICAgICBjb25zdCBpbmZsYXRpb24gPSBnZXRBcmVhRGlzdG9ydGlvbkF0TGF0KGMuY3VycmVudExhdCwgdGhpcy5wcm9qZWN0aW9uKTtcbiAgICAgIGMuaW5mbGF0aW9uRmFjdG9yID0gaW5mbGF0aW9uO1xuICAgICAgYy5hcHBhcmVudEFyZWFLbTIgPSBNYXRoLnJvdW5kKGMuc3BlYy50cnVlQXJlYUttMiAqIGluZmxhdGlvbik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U2VsZWN0ZWRDb3VudHJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5jb3VudHJpZXMuZmluZCgoYykgPT4gYy5zcGVjLmlkID09PSB0aGlzLnNlbGVjdGVkSWQpIHx8IHRoaXMuY291bnRyaWVzWzBdO1xuICAgIGlmIChmb3VuZCkgdGhpcy5jYi5vbkNvdW50cnlDaGFuZ2UoZm91bmQpO1xuICB9XG5cbiAgZ2V0U2VsZWN0ZWRDb3VudHJ5KCk6IERyYWdnYWJsZUNvdW50cnlTdGF0ZSB7XG4gICAgcmV0dXJuIHRoaXMuY291bnRyaWVzLmZpbmQoKGMpID0+IGMuc3BlYy5pZCA9PT0gdGhpcy5zZWxlY3RlZElkKSB8fCB0aGlzLmNvdW50cmllc1swXTtcbiAgfVxuXG4gIHNldE1vZGUobW9kZTogTGFiTW9kZSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5kcmFnZ2luZ0lkID0gbnVsbDtcbiAgICBpZiAobW9kZSA9PT0gJ2NvbXBhcmUnKSB7XG4gICAgICB0aGlzLnJlY29tcHV0ZUNvdW50cnlNZXRyaWNzKCk7XG4gICAgICB0aGlzLmVtaXRTZWxlY3RlZENvdW50cnkoKTtcbiAgICB9IGVsc2UgaWYgKG1vZGUgPT09ICdkZWxpdmVyeScpIHtcbiAgICAgIHRoaXMuc2V0dXBEZWxpdmVyeVJvdXRlKHRoaXMuZGVsaXZlcnlJZHgpO1xuICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJ3NhZmFyaScpIHtcbiAgICAgIHRoaXMuc2FmYXJpRm91bmQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBzZXRQcm9qZWN0aW9uKHByb2o6IFByb2plY3Rpb25JZCk6IHZvaWQge1xuICAgIHRoaXMucHJvamVjdGlvbiA9IHByb2o7XG4gICAgdGhpcy5yZWNvbXB1dGVDb3VudHJ5TWV0cmljcygpO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdjb21wYXJlJykge1xuICAgICAgdGhpcy5lbWl0U2VsZWN0ZWRDb3VudHJ5KCk7XG4gICAgfVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdkZWxpdmVyeScgJiYgIXRoaXMuc2hpcFNhaWxpbmcpIHtcbiAgICAgIHRoaXMuc2hpcFQgPSAwO1xuICAgIH1cbiAgfVxuXG4gIHNldFRpc3NvdFZpc2libGUob246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpc3NvdFZpc2libGUgPSBvbjtcbiAgfVxuXG4gIHNldFNjYWxlTGF0KGxhdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY2FsZUxhdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDc1LCBsYXQpKTtcbiAgfVxuXG4gIHNldHVwRGVsaXZlcnlSb3V0ZShpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZGVsaXZlcnlJZHggPSBpZHggJSBERUxJVkVSWV9ST1VURVMubGVuZ3RoO1xuICAgIGNvbnN0IHJvdXRlID0gREVMSVZFUllfUk9VVEVTW3RoaXMuZGVsaXZlcnlJZHhdO1xuICAgIHRoaXMuc2hpcEJlYXJpbmdEZWcgPSBjb21wdXRlUmh1bWJCZWFyaW5nKHJvdXRlLmZyb20sIHJvdXRlLnRvKTtcbiAgICB0aGlzLnNoaXBTYWlsaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zaGlwVCA9IDA7XG4gICAgdGhpcy5zaGlwU3VjY2VzcyA9IGZhbHNlO1xuICAgIHRoaXMuc2hpcFBhdGggPSBbXTtcbiAgfVxuXG4gIGdldERlbGl2ZXJ5SW5kZXgoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5kZWxpdmVyeUlkeDtcbiAgfVxuXG4gIGdldFNoaXBQcm9ncmVzcygpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNoaXBUO1xuICB9XG5cbiAgbGF1bmNoU2hpcCgpOiB2b2lkIHtcbiAgICBjb25zdCByb3V0ZSA9IERFTElWRVJZX1JPVVRFU1t0aGlzLmRlbGl2ZXJ5SWR4XTtcbiAgICB0aGlzLnNoaXBTYWlsaW5nID0gdHJ1ZTtcbiAgICB0aGlzLnNoaXBUID0gMDtcbiAgICBpZiAodGhpcy5wcm9qZWN0aW9uID09PSAnbWVyY2F0b3InKSB7XG4gICAgICAvLyBPbiBNZXJjYXRvciwgc3RyYWlnaHQgbGluZSA9IGNvbnN0YW50IGNvbXBhc3MgYmVhcmluZyAtPiBhcnJpdmVzIHJpZ2h0IGF0IHBvcnQhXG4gICAgICB0aGlzLnNoaXBTdWNjZXNzID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2hpcFBhdGggPSBzYW1wbGVSaHVtYkxpbmUocm91dGUuZnJvbSwgcm91dGUudG8sIDQ4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gT24gR2FsbC1QZXRlcnMgb3IgUm9iaW5zb24sIGZvbGxvd2luZyBhIHZpc3VhbGx5IHN0cmFpZ2h0IHJ1bGVyIGxpbmUgZHJpZnRzIG9mZiB0cnVlIGNvbXBhc3MgYmVhcmluZyFcbiAgICAgIHRoaXMuc2hpcFN1Y2Nlc3MgPSBmYWxzZTtcbiAgICAgIGNvbnN0IHN0cmFpZ2h0ID0gc2FtcGxlVmlzdWFsU3RyYWlnaHRMaW5lKHJvdXRlLmZyb20sIHJvdXRlLnRvLCB0aGlzLnByb2plY3Rpb24sIDQ4KTtcbiAgICAgIC8vIEV4YWdnZXJhdGUgdGhlIG5hdmlnYXRpb25hbCBkcmlmdCBjdXJ2ZSBzbyB0aGUgcGxheWVyIGNsZWFybHkgc2VlcyB3aHkgbm9uLU1lcmNhdG9yIHN0cmFpZ2h0IGxpbmVzIHZlZXIgb2ZmLXBvcnRcbiAgICAgIHRoaXMuc2hpcFBhdGggPSBzdHJhaWdodC5tYXAoKHB0LCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IGYgPSBpIC8gTWF0aC5tYXgoMSwgc3RyYWlnaHQubGVuZ3RoIC0gMSk7XG4gICAgICAgIGNvbnN0IGRyaWZ0ID0gTWF0aC5zaW4oZiAqIE1hdGguUEkgKiAwLjg1KSAqIChyb3V0ZS5mcm9tLmxhdCA+PSAwID8gLTEyIDogMTIpO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGxvbjogcHQubG9uLFxuICAgICAgICAgIGxhdDogTWF0aC5tYXgoLTc1LCBNYXRoLm1pbig3NSwgcHQubGF0ICsgZHJpZnQgKiBmKSksXG4gICAgICAgIH07XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzZXRTYWZhcmlJbmRleChpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2FmYXJpSWR4ID0gaWR4ICUgU0FGQVJJX1RBUkdFVFMubGVuZ3RoO1xuICAgIHRoaXMuc2FmYXJpRm91bmQgPSBmYWxzZTtcbiAgICB0aGlzLnNhZmFyaVB1bHNlID0gMDtcbiAgfVxuXG4gIGdldFNhZmFyaUluZGV4KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuc2FmYXJpSWR4O1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSB0aGlzLmNhbnZhcy5jbGllbnRXaWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5jYW52YXMuY2xpZW50SGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICBpZiAodyA8PSAwIHx8IGggPD0gMCkgcmV0dXJuO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGggKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwcml2YXRlIGdldFZpZXdwb3J0KCk6IE1hcFZpZXdwb3J0IHtcbiAgICBjb25zdCB3ID0gdGhpcy5jYW52YXMuY2xpZW50V2lkdGggfHwgd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuY2FudmFzLmNsaWVudEhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQ7XG5cbiAgICAvLyBSZXNlcnZlIHNhZmUgc3BhY2UgZm9yIEhVRCB0b3AgYmFyLCBib3R0b20gZG9jaywgYW5kIGxlZnQgc2lkZSBjYXJkXG4gICAgY29uc3QgbGVmdFBhZCA9IHcgPj0gOTIwID8gMzM0IDogdyA+PSA2ODAgPyAyNjAgOiAxODtcbiAgICBjb25zdCByaWdodFBhZCA9IHcgPj0gOTIwID8gMjggOiAxNjtcbiAgICBjb25zdCB0b3BQYWQgPSBoID49IDUwMCA/IDc0IDogNTY7XG4gICAgY29uc3QgYm90dG9tUGFkID0gaCA+PSA1MDAgPyA5NiA6IDY0O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjIwLCB3IC0gbGVmdFBhZCAtIHJpZ2h0UGFkKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNjAsIGggLSB0b3BQYWQgLSBib3R0b21QYWQpO1xuXG4gICAgLy8gTWFwIG5vcm1hbGl6ZWQgY29vcmRzIGFyZSB4IGluIFstMSwgMV0gKHdpZHRoIDIpLCB5IGluIFstMC42NiwgMC42Nl0gKGhlaWdodCAxLjMyKVxuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4oYXZhaWxXIC8gMi4wNCwgYXZhaWxIIC8gMS4zOCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGN4OiBsZWZ0UGFkICsgYXZhaWxXICogMC41LFxuICAgICAgY3k6IHRvcFBhZCArIGF2YWlsSCAqIDAuNSxcbiAgICAgIGhhbGZXOiBzY2FsZSxcbiAgICAgIGhhbGZIOiBzY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsb25MYXRUb1NjcmVlbihsb246IG51bWJlciwgbGF0OiBudW1iZXIsIHZwOiBNYXBWaWV3cG9ydCk6IFBvaW50MkQge1xuICAgIGNvbnN0IHAgPSBwcm9qZWN0TG9uTGF0KGxvbiwgbGF0LCB0aGlzLnByb2plY3Rpb24pO1xuICAgIHJldHVybiB7XG4gICAgICB4OiB2cC5jeCArIHAueCAqIHZwLmhhbGZXLFxuICAgICAgeTogdnAuY3kgLSBwLnkgKiB2cC5oYWxmSCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0xvbkxhdChzeDogbnVtYmVyLCBzeTogbnVtYmVyLCB2cDogTWFwVmlld3BvcnQpOiBMb25MYXQgfCBudWxsIHtcbiAgICBjb25zdCBueCA9IChzeCAtIHZwLmN4KSAvIHZwLmhhbGZXO1xuICAgIGNvbnN0IG55ID0gKHZwLmN5IC0gc3kpIC8gdnAuaGFsZkg7XG4gICAgcmV0dXJuIHVucHJvamVjdFhZKG54LCBueSwgdGhpcy5wcm9qZWN0aW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFBvaW50ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0UG9zID0gKGU6IFBvaW50ZXJFdmVudCk6IFBvaW50MkQgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHsgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBjb25zdCBwb3MgPSBnZXRQb3MoZSk7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW4gPSBwb3M7XG4gICAgICBjb25zdCB2cCA9IHRoaXMuZ2V0Vmlld3BvcnQoKTtcblxuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2NvbXBhcmUnKSB7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdENvdW50cnkocG9zLCB2cCk7XG4gICAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgICB0aGlzLmRyYWdnaW5nSWQgPSBoaXQuc3BlYy5pZDtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkSWQgPSBoaXQuc3BlYy5pZDtcbiAgICAgICAgICAvLyBCcmluZyBkcmFnZ2VkIGNvdW50cnkgdG8gZnJvbnRcbiAgICAgICAgICBjb25zdCBpZHggPSB0aGlzLmNvdW50cmllcy5pbmRleE9mKGhpdCk7XG4gICAgICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgICAgICB0aGlzLmNvdW50cmllcy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgICAgICAgIHRoaXMuY291bnRyaWVzLnB1c2goaGl0KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29uc3QgbGwgPSB0aGlzLnNjcmVlblRvTG9uTGF0KHBvcy54LCBwb3MueSwgdnApO1xuICAgICAgICAgIGlmIChsbCkge1xuICAgICAgICAgICAgdGhpcy5kcmFnT2Zmc2V0TG9uID0gaGl0LmN1cnJlbnRMb24gLSBsbC5sb247XG4gICAgICAgICAgICB0aGlzLmRyYWdPZmZzZXRMYXQgPSBoaXQuY3VycmVudExhdCAtIGxsLmxhdDtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG4gICAgICAgICAgdGhpcy5jYi5vblBpY2t1cCgpO1xuICAgICAgICAgIHRoaXMuZW1pdFNlbGVjdGVkQ291bnRyeSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ3NhZmFyaScgJiYgIXRoaXMuc2FmYXJpRm91bmQpIHtcbiAgICAgICAgY29uc3QgbGwgPSB0aGlzLnNjcmVlblRvTG9uTGF0KHBvcy54LCBwb3MueSwgdnApO1xuICAgICAgICBpZiAobGwpIHRoaXMuZXZhbHVhdGVTYWZhcmlDbGljayhsbCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBjb25zdCBwb3MgPSBnZXRQb3MoZSk7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW4gPSBwb3M7XG4gICAgICBpZiAodGhpcy5tb2RlID09PSAnY29tcGFyZScgJiYgdGhpcy5kcmFnZ2luZ0lkKSB7XG4gICAgICAgIGNvbnN0IHZwID0gdGhpcy5nZXRWaWV3cG9ydCgpO1xuICAgICAgICBjb25zdCBsbCA9IHRoaXMuc2NyZWVuVG9Mb25MYXQocG9zLngsIHBvcy55LCB2cCk7XG4gICAgICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5jb3VudHJpZXMuZmluZCgoYykgPT4gYy5zcGVjLmlkID09PSB0aGlzLmRyYWdnaW5nSWQpO1xuICAgICAgICBpZiAobGwgJiYgZW50cnkpIHtcbiAgICAgICAgICBlbnRyeS5jdXJyZW50TG9uID0gTWF0aC5tYXgoLTE2NSwgTWF0aC5taW4oMTY1LCBsbC5sb24gKyB0aGlzLmRyYWdPZmZzZXRMb24pKTtcbiAgICAgICAgICBlbnRyeS5jdXJyZW50TGF0ID0gTWF0aC5tYXgoLTY4LCBNYXRoLm1pbig3NSwgbGwubGF0ICsgdGhpcy5kcmFnT2Zmc2V0TGF0KSk7XG4gICAgICAgICAgY29uc3QgaW5mbGF0aW9uID0gZ2V0QXJlYURpc3RvcnRpb25BdExhdChlbnRyeS5jdXJyZW50TGF0LCB0aGlzLnByb2plY3Rpb24pO1xuICAgICAgICAgIGVudHJ5LmluZmxhdGlvbkZhY3RvciA9IGluZmxhdGlvbjtcbiAgICAgICAgICBlbnRyeS5hcHBhcmVudEFyZWFLbTIgPSBNYXRoLnJvdW5kKGVudHJ5LnNwZWMudHJ1ZUFyZWFLbTIgKiBpbmZsYXRpb24pO1xuICAgICAgICAgIHRoaXMuZW1pdFNlbGVjdGVkQ291bnRyeSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmREcmFnID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdJZCkge1xuICAgICAgICB0aGlzLmRyYWdnaW5nSWQgPSBudWxsO1xuICAgICAgICB0aGlzLmNiLm9uRHJvcCgpO1xuICAgICAgfVxuICAgIH07XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaXRUZXN0Q291bnRyeShwb3M6IFBvaW50MkQsIHZwOiBNYXBWaWV3cG9ydCk6IERyYWdnYWJsZUNvdW50cnlTdGF0ZSB8IG51bGwge1xuICAgIC8vIENoZWNrIHRvcC10by1ib3R0b20gKGxhc3QgZHJhd24gaXMgb24gdG9wKVxuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvdW50cmllcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZW50cnkgPSB0aGlzLmNvdW50cmllc1tpXTtcbiAgICAgIGZvciAoY29uc3QgcG9seSBvZiBlbnRyeS5zcGVjLnBvbHlnb25zKSB7XG4gICAgICAgIGNvbnN0IHJlbG9jYXRlZCA9IHJlbG9jYXRlUmluZ09uU3BoZXJlKFxuICAgICAgICAgIHBvbHksXG4gICAgICAgICAgZW50cnkuc3BlYy5jZW50cm9pZC5sb24sXG4gICAgICAgICAgZW50cnkuc3BlYy5jZW50cm9pZC5sYXQsXG4gICAgICAgICAgZW50cnkuY3VycmVudExvbixcbiAgICAgICAgICBlbnRyeS5jdXJyZW50TGF0XG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IHB0cyA9IHJlbG9jYXRlZC5tYXAoKHB0KSA9PiB0aGlzLmxvbkxhdFRvU2NyZWVuKHB0LmxvbiwgcHQubGF0LCB2cCkpO1xuICAgICAgICBpZiAocG9pbnRJblBvbHlnb24ocG9zLCBwdHMpKSByZXR1cm4gZW50cnk7XG4gICAgICB9XG4gICAgICAvLyBBbHNvIGdlbmVyb3VzIGNlbnRyb2lkIHByb3hpbWl0eSByYWRpdXMgZm9yIHRvdWNoIHVzYWJpbGl0eVxuICAgICAgY29uc3QgY1B0ID0gdGhpcy5sb25MYXRUb1NjcmVlbihlbnRyeS5jdXJyZW50TG9uLCBlbnRyeS5jdXJyZW50TGF0LCB2cCk7XG4gICAgICBpZiAoTWF0aC5oeXBvdChwb3MueCAtIGNQdC54LCBwb3MueSAtIGNQdC55KSA8IDM0KSByZXR1cm4gZW50cnk7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZVNhZmFyaUNsaWNrKGxsOiBMb25MYXQpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSBTQUZBUklfVEFSR0VUU1t0aGlzLnNhZmFyaUlkeF07XG4gICAgY29uc3QgZExvbiA9IE1hdGguYWJzKGxsLmxvbiAtIHRhcmdldC50YXJnZXQubG9uKTtcbiAgICBjb25zdCBkTGF0ID0gTWF0aC5hYnMobGwubGF0IC0gdGFyZ2V0LnRhcmdldC5sYXQpO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGRMb24gKiAwLjc1LCBkTGF0KTtcblxuICAgIGlmIChkaXN0IDw9IHRhcmdldC5yYWRpdXNEZWcpIHtcbiAgICAgIHRoaXMuc2FmYXJpRm91bmQgPSB0cnVlO1xuICAgICAgdGhpcy5zYWZhcmlQdWxzZSA9IDE7XG4gICAgICB0aGlzLmNiLm9uU2FmYXJpQ2xpY2sodHJ1ZSwgdGFyZ2V0LnJldmVhbE5vdGUsIHRhcmdldC5wb2ludHMpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0aXNzb3QgPSBjb21wdXRlVGlzc290KGxsLmxvbiwgbGwubGF0LCB0aGlzLnByb2plY3Rpb24pO1xuICAgICAgdGhpcy5jYi5vblNhZmFyaUNsaWNrKFxuICAgICAgICBmYWxzZSxcbiAgICAgICAgYE5vdCBxdWl0ZSEgQXQgJHtNYXRoLnJvdW5kKE1hdGguYWJzKGxsLmxhdCkpfVx1MDBCMCR7bGwubGF0ID49IDAgPyAnTicgOiAnUyd9LCBhcmVhIHNjYWxlIGlzICR7dGlzc290LmFyZWFTY2FsZS50b0ZpeGVkKDEpfVx1MDBENy4gS2VlcCBzY2FubmluZyFgLFxuICAgICAgICAwXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIGlmICh0aGlzLnNhZmFyaVB1bHNlID4gMCkge1xuICAgICAgdGhpcy5zYWZhcmlQdWxzZSA9IE1hdGgubWF4KDAsIHRoaXMuc2FmYXJpUHVsc2UgLSBkdCAqIDEuNCk7XG4gICAgfVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdkZWxpdmVyeScgJiYgdGhpcy5zaGlwU2FpbGluZykge1xuICAgICAgdGhpcy5zaGlwVCA9IE1hdGgubWluKDEsIHRoaXMuc2hpcFQgKyBkdCAqIDAuNDIpO1xuICAgICAgaWYgKHRoaXMuc2hpcFQgPj0gMSkge1xuICAgICAgICB0aGlzLnNoaXBTYWlsaW5nID0gZmFsc2U7XG4gICAgICAgIGNvbnN0IHJvdXRlID0gREVMSVZFUllfUk9VVEVTW3RoaXMuZGVsaXZlcnlJZHhdO1xuICAgICAgICBpZiAodGhpcy5zaGlwU3VjY2Vzcykge1xuICAgICAgICAgIHRoaXMuY2Iub25EZWxpdmVyeUNvbXBsZXRlKFxuICAgICAgICAgICAgdHJ1ZSxcbiAgICAgICAgICAgIGBBcnJpdmVkIGluICR7cm91dGUudG9OYW1lfSEgTWVyY2F0b3Iga2VwdCB5b3VyICR7TWF0aC5yb3VuZCh0aGlzLnNoaXBCZWFyaW5nRGVnKX1cdTAwQjAgY29tcGFzcyBiZWFyaW5nIGRlYWQgc3RyYWlnaHQuYCxcbiAgICAgICAgICAgIHJvdXRlLnBvaW50c1xuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jYi5vbkRlbGl2ZXJ5Q29tcGxldGUoXG4gICAgICAgICAgICBmYWxzZSxcbiAgICAgICAgICAgIGBTaGlwIGRyaWZ0ZWQgb2ZmLXBvcnQhIFN0cmFpZ2h0IGxpbmVzIG9uICR7dGhpcy5wcm9qZWN0aW9uID09PSAncm9iaW5zb24nID8gJ1JvYmluc29uJyA6ICdHYWxsLVBldGVycyd9IGRvIE5PVCBob2xkIGNvbnN0YW50IGNvbXBhc3MgYmVhcmluZ3MuIFRyeSBNZXJjYXRvciFgLFxuICAgICAgICAgICAgMFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuY2FudmFzLmNsaWVudFdpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmNhbnZhcy5jbGllbnRIZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBjb25zdCB2cCA9IHRoaXMuZ2V0Vmlld3BvcnQoKTtcblxuICAgIC8vIDEuIERyYXcgcHJvamVjdGVkIG9jZWFuIGJvdW5kYXJ5ICYgZHJhZnRpbmcgdGFibGUgZnJhbWVcbiAgICB0aGlzLmRyYXdNYXBCb3VuZGFyeShjdHgsIHZwKTtcblxuICAgIC8vIDIuIEdyYXRpY3VsZSBsaW5lc1xuICAgIHRoaXMuZHJhd0dyYXRpY3VsZShjdHgsIHZwKTtcblxuICAgIC8vIDMuIEJhc2Ugd29ybGQgY29udGluZW50c1xuICAgIHRoaXMuZHJhd0Jhc2VMYW5kbWFzc2VzKGN0eCwgdnApO1xuXG4gICAgLy8gNC4gVGlzc290J3MgSW5kaWNhdHJpeCBvdmVybGF5XG4gICAgaWYgKHRoaXMudGlzc290VmlzaWJsZSkge1xuICAgICAgdGhpcy5kcmF3VGlzc290T3ZlcmxheShjdHgsIHZwKTtcbiAgICB9XG5cbiAgICAvLyA1LiBNb2RlLXNwZWNpZmljIG92ZXJsYXlzXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2NvbXBhcmUnKSB7XG4gICAgICB0aGlzLmRyYXdTY2FsZUxhdGl0dWRlR2F1Z2UoY3R4LCB2cCk7XG4gICAgICB0aGlzLmRyYXdEcmFnZ2FibGVDb3VudHJpZXMoY3R4LCB2cCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdkZWxpdmVyeScpIHtcbiAgICAgIHRoaXMuZHJhd0RlbGl2ZXJ5T3ZlcmxheShjdHgsIHZwKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ3NhZmFyaScpIHtcbiAgICAgIHRoaXMuZHJhd1NhZmFyaU92ZXJsYXkoY3R4LCB2cCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdtYXRjaCcpIHtcbiAgICAgIHRoaXMuZHJhd01hdGNoSGlnaGxpZ2h0cyhjdHgsIHZwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdNYXBCb3VuZGFyeShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdnA6IE1hcFZpZXdwb3J0KTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgLy8gVHJhY2Ugb3V0ZXIgYm91bmRhcnkgb2YgdGhlIHByb2plY3Rpb24gKC0xODAgLT4gKzE4MCBhdCB0b3AvYm90dG9tLCBhbmQgY3VydmVkIHNpZGVzIGZvciBSb2JpbnNvbilcbiAgICBjb25zdCBtYXhMYXQgPSB0aGlzLnByb2plY3Rpb24gPT09ICdtZXJjYXRvcicgPyA4MCA6IDg4O1xuICAgIGNvbnN0IHN0ZXBzID0gMzY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgbGF0ID0gLW1heExhdCArIChpIC8gc3RlcHMpICogKDIgKiBtYXhMYXQpO1xuICAgICAgY29uc3QgcCA9IHRoaXMubG9uTGF0VG9TY3JlZW4oLTE4MCwgbGF0LCB2cCk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhwLngsIHAueSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocC54LCBwLnkpO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gc3RlcHM7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBsYXQgPSAtbWF4TGF0ICsgKGkgLyBzdGVwcykgKiAoMiAqIG1heExhdCk7XG4gICAgICBjb25zdCBwID0gdGhpcy5sb25MYXRUb1NjcmVlbigxODAsIGxhdCwgdnApO1xuICAgICAgY3R4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgIC8vIE9jZWFuIGZpbGxcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHZwLmN4LCB2cC5jeSAtIHZwLmhhbGZIICogMC43LCB2cC5jeCwgdnAuY3kgKyB2cC5oYWxmSCAqIDAuNyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxMDI0M2QnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICcjMGExOTJlJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxMDI0M2QnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ3Jpc3AgaWxsdW1pbmF0ZWQgY3lhbi9nb2xkIGRyYWZ0aW5nIGZyYW1lXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIxNywgMjQ1LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmF0aWN1bGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHZwOiBNYXBWaWV3cG9ydCk6IHZvaWQge1xuICAgIGNvbnN0IG1heExhdCA9IHRoaXMucHJvamVjdGlvbiA9PT0gJ21lcmNhdG9yJyA/IDgwIDogODU7XG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIE1lcmlkaWFucyBldmVyeSAzMFx1MDBCMFxuICAgIGZvciAobGV0IGxvbiA9IC0xNTA7IGxvbiA8PSAxNTA7IGxvbiArPSAzMCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgbGF0ID0gLW1heExhdDsgbGF0IDw9IG1heExhdDsgbGF0ICs9IDUpIHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMubG9uTGF0VG9TY3JlZW4obG9uLCBsYXQsIHZwKTtcbiAgICAgICAgaWYgKGxhdCA9PT0gLW1heExhdCkgY3R4Lm1vdmVUbyhwLngsIHAueSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBsb24gPT09IDAgPyAncmdiYSgyNDQsIDE5NiwgODQsIDAuMzYpJyA6ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC4xNCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGxvbiA9PT0gMCA/IDEuNCA6IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUGFyYWxsZWxzIGV2ZXJ5IDMwXHUwMEIwXG4gICAgZm9yIChsZXQgbGF0ID0gLTYwOyBsYXQgPD0gNjA7IGxhdCArPSAzMCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgbG9uID0gLTE4MDsgbG9uIDw9IDE4MDsgbG9uICs9IDEwKSB7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmxvbkxhdFRvU2NyZWVuKGxvbiwgbGF0LCB2cCk7XG4gICAgICAgIGlmIChsb24gPT09IC0xODApIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbGF0ID09PSAwID8gJ3JnYmEoMjQ0LCAxOTYsIDg0LCAwLjU1KScgOiAncmdiYSg1NiwgMjE3LCAyNDUsIDAuMTYpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBsYXQgPT09IDAgPyAxLjggOiAxO1xuICAgICAgaWYgKGxhdCA9PT0gMCkgY3R4LnNldExpbmVEYXNoKFs4LCA2XSk7XG4gICAgICBlbHNlIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIExhdGl0dWRlIHRpY2sgbGFiZWwgb24gcmlnaHQgZWRnZVxuICAgICAgY29uc3QgZWRnZSA9IHRoaXMubG9uTGF0VG9TY3JlZW4oMTgwLCBsYXQsIHZwKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsYXQgPT09IDAgPyAnI2Y0YzQ1NCcgOiAncmdiYSgxNTIsIDE3OCwgMjA0LCAwLjcyKSc7XG4gICAgICBjdHguZm9udCA9ICcxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LmZpbGxUZXh0KGxhdCA9PT0gMCA/ICdFUSAwXHUwMEIwJyA6IGAke01hdGguYWJzKGxhdCl9XHUwMEIwJHtsYXQgPiAwID8gJ04nIDogJ1MnfWAsIGVkZ2UueCAtIDYsIGVkZ2UueSAtIDQpO1xuICAgIH1cblxuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Jhc2VMYW5kbWFzc2VzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB2cDogTWFwVmlld3BvcnQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgbGFuZCBvZiBXT1JMRF9MQU5ETUFTU0VTKSB7XG4gICAgICBmb3IgKGNvbnN0IHBvbHkgb2YgbGFuZC5yaW5ncykge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIHBvbHkuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHMgPSB0aGlzLmxvbkxhdFRvU2NyZWVuKHB0LmxvbiwgcHQubGF0LCB2cCk7XG4gICAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhzLngsIHMueSk7XG4gICAgICAgICAgZWxzZSBjdHgubGluZVRvKHMueCwgcy55KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMubW9kZSA9PT0gJ2NvbXBhcmUnID8gJ3JnYmEoMjYsIDYyLCA4NiwgMC41NSknIDogJ3JnYmEoMjgsIDc2LCA5OCwgMC43OCknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLm1vZGUgPT09ICdjb21wYXJlJyA/ICdyZ2JhKDk0LCAyMzAsIDI1NSwgMC4zNSknIDogJ3JnYmEoOTQsIDIzMCwgMjU1LCAwLjcyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaXNzb3RPdmVybGF5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB2cDogTWFwVmlld3BvcnQpOiB2b2lkIHtcbiAgICBjb25zdCBsYXRzID0gWy02MCwgLTMwLCAwLCAzMCwgNjBdO1xuICAgIGNvbnN0IGxvbnMgPSBbLTE1MCwgLTkwLCAtMzAsIDMwLCA5MCwgMTUwXTtcbiAgICBjb25zdCBiYXNlUHggPSB2cC5oYWxmVyAqIDAuMDMyO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IGxhdCBvZiBsYXRzKSB7XG4gICAgICBmb3IgKGNvbnN0IGxvbiBvZiBsb25zKSB7XG4gICAgICAgIGNvbnN0IHRkID0gY29tcHV0ZVRpc3NvdChsb24sIGxhdCwgdGhpcy5wcm9qZWN0aW9uKTtcbiAgICAgICAgY29uc3QgY3ggPSB2cC5jeCArIHRkLnggKiB2cC5oYWxmVztcbiAgICAgICAgY29uc3QgY3kgPSB2cC5jeSAtIHRkLnkgKiB2cC5oYWxmSDtcbiAgICAgICAgY29uc3QgcnggPSBNYXRoLm1pbih2cC5oYWxmVyAqIDAuMTQsIHRkLnNlbWlNYWpvciAqIGJhc2VQeCk7XG4gICAgICAgIGNvbnN0IHJ5ID0gTWF0aC5taW4odnAuaGFsZlcgKiAwLjE0LCB0ZC5zZW1pTWlub3IgKiBiYXNlUHgpO1xuXG4gICAgICAgIGNvbnN0IGhpZ2hBcmVhID0gdGQuYXJlYVNjYWxlID4gMi4yO1xuICAgICAgICBjb25zdCBoaWdoU2hlYXIgPSB0ZC5zaGFwZVJhdGlvID4gMS41NTtcbiAgICAgICAgY29uc3Qgc3Ryb2tlID0gaGlnaEFyZWEgPyAnI2ZmNmI2YicgOiBoaWdoU2hlYXIgPyAnI2ZmYWQ1YScgOiAnI2Y0YzQ1NCc7XG4gICAgICAgIGNvbnN0IGZpbGwgPSBoaWdoQXJlYVxuICAgICAgICAgID8gJ3JnYmEoMjU1LCAxMDcsIDEwNywgMC4xOCknXG4gICAgICAgICAgOiBoaWdoU2hlYXJcbiAgICAgICAgICAgID8gJ3JnYmEoMjU1LCAxNzMsIDkwLCAwLjE2KSdcbiAgICAgICAgICAgIDogJ3JnYmEoMjQ0LCAxOTYsIDg0LCAwLjE0KSc7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgICAgICBjdHgucm90YXRlKC10ZC5hbmdsZVJhZCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmVsbGlwc2UoMCwgMCwgcngsIHJ5LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBUaW55IGNlbnRlciBjcm9zc2hhaXIgZG90XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBzdHJva2U7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCAxLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NjYWxlTGF0aXR1ZGVHYXVnZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdnA6IE1hcFZpZXdwb3J0KTogdm9pZCB7XG4gICAgY29uc3QgbGF0ID0gdGhpcy5zY2FsZUxhdDtcbiAgICBjb25zdCBwTGVmdCA9IHRoaXMubG9uTGF0VG9TY3JlZW4oLTE4MCwgbGF0LCB2cCk7XG4gICAgY29uc3QgcFJpZ2h0ID0gdGhpcy5sb25MYXRUb1NjcmVlbigxODAsIGxhdCwgdnApO1xuICAgIGNvbnN0IGZhY3RvciA9IGdldEFyZWFEaXN0b3J0aW9uQXRMYXQobGF0LCB0aGlzLnByb2plY3Rpb24pO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBHbG93aW5nIGxhdGl0dWRlIHN3ZWVwIGJhclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgMTk2LCA4NCwgMC44KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwTGVmdC54LCBwTGVmdC55KTtcbiAgICBjdHgubGluZVRvKHBSaWdodC54LCBwUmlnaHQueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBMaXZlIHNjYWxlIGJhciBiYWRnZSBzaG93aW5nIGhvdyBhIDEwMDAga20gYmFyIHN0cmV0Y2hlcyBhdCB0aGlzIGxhdGl0dWRlXG4gICAgY29uc3QgYmFyQmFzZVB4ID0gdnAuaGFsZlcgKiAwLjA3NTtcbiAgICBjb25zdCBsaW5lYXJTY2FsZSA9IE1hdGguc3FydChmYWN0b3IpO1xuICAgIGNvbnN0IGJhclB4ID0gTWF0aC5taW4odnAuaGFsZlcgKiAwLjMyLCBiYXJCYXNlUHggKiBsaW5lYXJTY2FsZSk7XG4gICAgY29uc3QgYm94VyA9IE1hdGgubWF4KDE1OCwgYmFyUHggKyAyNCk7XG4gICAgY29uc3QgYnggPSBwUmlnaHQueCAtIGJveFcgLSA0NjtcbiAgICBjb25zdCBieSA9IHBMZWZ0LnkgLSAxMjtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMSwgMjEsIDM3LCAwLjkpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDE5NiwgODQsIDAuNzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChieCAtIDYsIGJ5IC0gMjIsIGJveFcsIDM0LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0YzQ1NCc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dChgTEFUICR7bGF0fVx1MDBCME4gIEFSRUEgJHtmYWN0b3IudG9GaXhlZCgxKX1cdTAwRDdgLCBieCArIDIsIGJ5IC0gOCk7XG5cbiAgICAvLyBWaXN1YWwgMSwwMDAga20gYmFyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhkOWY1JztcbiAgICBjdHguZmlsbFJlY3QoYnggKyAyLCBieSwgYmFyUHgsIDUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcmFnZ2FibGVDb3VudHJpZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHZwOiBNYXBWaWV3cG9ydCk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiB0aGlzLmNvdW50cmllcykge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGVudHJ5LnNwZWMuaWQgPT09IHRoaXMuc2VsZWN0ZWRJZDtcbiAgICAgIGNvbnN0IGlzRHJhZ2dpbmcgPSBlbnRyeS5zcGVjLmlkID09PSB0aGlzLmRyYWdnaW5nSWQ7XG5cbiAgICAgIGZvciAoY29uc3QgcG9seSBvZiBlbnRyeS5zcGVjLnBvbHlnb25zKSB7XG4gICAgICAgIGNvbnN0IHJlbG9jYXRlZCA9IHJlbG9jYXRlUmluZ09uU3BoZXJlKFxuICAgICAgICAgIHBvbHksXG4gICAgICAgICAgZW50cnkuc3BlYy5jZW50cm9pZC5sb24sXG4gICAgICAgICAgZW50cnkuc3BlYy5jZW50cm9pZC5sYXQsXG4gICAgICAgICAgZW50cnkuY3VycmVudExvbixcbiAgICAgICAgICBlbnRyeS5jdXJyZW50TGF0XG4gICAgICAgICk7XG5cbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICByZWxvY2F0ZWQuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHMgPSB0aGlzLmxvbkxhdFRvU2NyZWVuKHB0LmxvbiwgcHQubGF0LCB2cCk7XG4gICAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhzLngsIHMueSk7XG4gICAgICAgICAgZWxzZSBjdHgubGluZVRvKHMueCwgcy55KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgICAgICBpZiAoaXNEcmFnZ2luZyB8fCBpc1NlbGVjdGVkKSB7XG4gICAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gZW50cnkuc3BlYy5zdHJva2U7XG4gICAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0RyYWdnaW5nID8gMTggOiAxMDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICAgIH1cblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gZW50cnkuc3BlYy5jb2xvcjtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjZmZmZmZmJyA6IGVudHJ5LnNwZWMuc3Ryb2tlO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDIuNCA6IDEuNztcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmlzcCBwaWxsIGxhYmVsIGF0IGNlbnRyb2lkXG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjb25zdCBjUHQgPSB0aGlzLmxvbkxhdFRvU2NyZWVuKGVudHJ5LmN1cnJlbnRMb24sIGVudHJ5LmN1cnJlbnRMYXQsIHZwKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gYCR7ZW50cnkuc3BlYy5uYW1lfSAoJHtlbnRyeS5pbmZsYXRpb25GYWN0b3IudG9GaXhlZCgxKX1cdTAwRDcpYDtcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTEuNXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NlbGVjdGVkID8gJ3JnYmEoOSwgMTksIDM0LCAwLjkyKScgOiAncmdiYSg5LCAxOSwgMzQsIDAuNzIpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyBlbnRyeS5zcGVjLnN0cm9rZSA6ICdyZ2JhKDI1NSwyNTUsMjU1LDAuMjIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJvdW5kUmVjdChjUHQueCAtIHR3ICogMC41IC0gNywgY1B0LnkgLSAxMCwgdHcgKyAxNCwgMjAsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZWVmNmZmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgY1B0LngsIGNQdC55KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlbGl2ZXJ5T3ZlcmxheShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdnA6IE1hcFZpZXdwb3J0KTogdm9pZCB7XG4gICAgY29uc3Qgcm91dGUgPSBERUxJVkVSWV9ST1VURVNbdGhpcy5kZWxpdmVyeUlkeF07XG4gICAgY29uc3QgcEZyb20gPSB0aGlzLmxvbkxhdFRvU2NyZWVuKHJvdXRlLmZyb20ubG9uLCByb3V0ZS5mcm9tLmxhdCwgdnApO1xuICAgIGNvbnN0IHBUbyA9IHRoaXMubG9uTGF0VG9TY3JlZW4ocm91dGUudG8ubG9uLCByb3V0ZS50by5sYXQsIHZwKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRHJhdyB0cnVlIHJodW1iIGxpbmUgKGN5YW4gZGFzaGVkKSB2cyBzdHJhaWdodCBydWxlciBsaW5lIG9uIGN1cnJlbnQgcHJvamVjdGlvbiAoZ29sZClcbiAgICBjb25zdCByaHVtYlB0cyA9IHNhbXBsZVJodW1iTGluZShyb3V0ZS5mcm9tLCByb3V0ZS50bywgNDQpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICByaHVtYlB0cy5mb3JFYWNoKChwdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzID0gdGhpcy5sb25MYXRUb1NjcmVlbihwdC5sb24sIHB0LmxhdCwgdnApO1xuICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhzLngsIHMueSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocy54LCBzLnkpO1xuICAgIH0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC43NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs3LCA2XSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBJZiBub3QgTWVyY2F0b3IsIHNob3cgdGhlIHZpc3VhbGx5IHN0cmFpZ2h0IHJ1bGVyIGxpbmUgKGNvcmFsKSBzbyBwbGF5ZXIgc2VlcyB0aGUgZGl2ZXJnZW5jZSFcbiAgICBpZiAodGhpcy5wcm9qZWN0aW9uICE9PSAnbWVyY2F0b3InKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBGcm9tLngsIHBGcm9tLnkpO1xuICAgICAgY3R4LmxpbmVUbyhwVG8ueCwgcFRvLnkpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxMDcsIDEwNywgMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgc2hpcCB0cmFpbCAmIGNsaXBwZXIgc2hpcCBpY29uXG4gICAgaWYgKHRoaXMuc2hpcFBhdGgubGVuZ3RoID4gMSkge1xuICAgICAgY29uc3QgaWR4RiA9IHRoaXMuc2hpcFQgKiAodGhpcy5zaGlwUGF0aC5sZW5ndGggLSAxKTtcbiAgICAgIGNvbnN0IG1heElkeCA9IE1hdGguZmxvb3IoaWR4Rik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBtYXhJZHg7IGkrKykge1xuICAgICAgICBjb25zdCBzID0gdGhpcy5sb25MYXRUb1NjcmVlbih0aGlzLnNoaXBQYXRoW2ldLmxvbiwgdGhpcy5zaGlwUGF0aFtpXS5sYXQsIHZwKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocy54LCBzLnkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocy54LCBzLnkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5zaGlwU3VjY2VzcyA/ICcjNGNlODlmJyA6ICcjZmY2YjZiJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCBjdXJQdCA9IHRoaXMuc2hpcFBhdGhbTWF0aC5taW4odGhpcy5zaGlwUGF0aC5sZW5ndGggLSAxLCBtYXhJZHgpXTtcbiAgICAgIGNvbnN0IHNoaXBQb3MgPSB0aGlzLmxvbkxhdFRvU2NyZWVuKGN1clB0LmxvbiwgY3VyUHQubGF0LCB2cCk7XG4gICAgICB0aGlzLmRyYXdTaGlwTWFya2VyKGN0eCwgc2hpcFBvcy54LCBzaGlwUG9zLnkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdTaGlwTWFya2VyKGN0eCwgcEZyb20ueCwgcEZyb20ueSk7XG4gICAgfVxuXG4gICAgLy8gUG9ydCBtYXJrZXJzXG4gICAgdGhpcy5kcmF3UG9ydFBpbihjdHgsIHBGcm9tLngsIHBGcm9tLnksIHJvdXRlLmZyb21OYW1lLCAnIzM4ZDlmNScpO1xuICAgIHRoaXMuZHJhd1BvcnRQaW4oY3R4LCBwVG8ueCwgcFRvLnksIHJvdXRlLnRvTmFtZSwgJyNmNGM0NTQnKTtcblxuICAgIC8vIENvbXBhc3Mgcm9zZSB0ZWxlbWV0cnkgaW4gYm90dG9tLXJpZ2h0IG9mIG1hcFxuICAgIGNvbnN0IHJ4ID0gdnAuY3ggKyB2cC5oYWxmVyAqIDAuODQ7XG4gICAgY29uc3QgcnkgPSB2cC5jeSArIHZwLmhhbGZIICogMC40NDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhyeCwgcnksIDI4LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAyMSwgMzcsIDAuODgpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgMTk2LCA4NCwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgcmFkID0gKHRoaXMuc2hpcEJlYXJpbmdEZWcgLSA5MCkgKiAoTWF0aC5QSSAvIDE4MCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocngsIHJ5KTtcbiAgICBjdHgubGluZVRvKHJ4ICsgTWF0aC5jb3MocmFkKSAqIDIyLCByeSArIE1hdGguc2luKHJhZCkgKiAyMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGQ5ZjUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjRjNDU0JztcbiAgICBjdHguZm9udCA9ICdib2xkIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ04nLCByeCwgcnkgLSAxOCk7XG4gICAgY3R4LmZpbGxUZXh0KGAke01hdGgucm91bmQodGhpcy5zaGlwQmVhcmluZ0RlZyl9XHUwMEIwYCwgcngsIHJ5ICsgNDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb3J0UGluKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgY3R4LmZvbnQgPSAnYm9sZCAxMnB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDksIDE5LCAzNCwgMC45KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoeCAtIHR3ICogMC41IC0gNiwgeSAtIDI4LCB0dyArIDEyLCAxOCwgNSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlZWY2ZmYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4LCB5IC0gMTkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaGlwTWFya2VyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSh4LCB5KTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnI2Y0YzQ1NCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNGM0NTQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC0xMCk7XG4gICAgY3R4LmxpbmVUbyg4LCA4KTtcbiAgICBjdHgubGluZVRvKDAsIDQpO1xuICAgIGN0eC5saW5lVG8oLTgsIDgpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTYWZhcmlPdmVybGF5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB2cDogTWFwVmlld3BvcnQpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSBTQUZBUklfVEFSR0VUU1t0aGlzLnNhZmFyaUlkeF07XG5cbiAgICAvLyBJZiBmb3VuZCwgZHJhdyBjZWxlYnJhdG9yeSBiZWFjb24gYXQgdGFyZ2V0XG4gICAgaWYgKHRoaXMuc2FmYXJpRm91bmQpIHtcbiAgICAgIGNvbnN0IHRwID0gdGhpcy5sb25MYXRUb1NjcmVlbih0YXJnZXQudGFyZ2V0LmxvbiwgdGFyZ2V0LnRhcmdldC5sYXQsIHZwKTtcbiAgICAgIGNvbnN0IHB1bHNlUiA9IDI0ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSkgKiA2O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModHAueCwgdHAueSwgcHVsc2VSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzRjZTg5Zic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3NiwgMjMyLCAxNTksIDAuMjIpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIExpdmUgVGlzc290IFNjYW5uZXIgTGVucyB1bmRlciBwb2ludGVyXG4gICAgaWYgKHRoaXMucG9pbnRlclNjcmVlbikge1xuICAgICAgY29uc3QgbGwgPSB0aGlzLnNjcmVlblRvTG9uTGF0KHRoaXMucG9pbnRlclNjcmVlbi54LCB0aGlzLnBvaW50ZXJTY3JlZW4ueSwgdnApO1xuICAgICAgaWYgKGxsKSB7XG4gICAgICAgIGNvbnN0IHRkID0gY29tcHV0ZVRpc3NvdChsbC5sb24sIGxsLmxhdCwgdGhpcy5wcm9qZWN0aW9uKTtcbiAgICAgICAgY29uc3QgYmFzZVB4ID0gdnAuaGFsZlcgKiAwLjA0O1xuICAgICAgICBjb25zdCByeCA9IE1hdGgubWluKHZwLmhhbGZXICogMC4xNiwgdGQuc2VtaU1ham9yICogYmFzZVB4KTtcbiAgICAgICAgY29uc3QgcnkgPSBNYXRoLm1pbih2cC5oYWxmVyAqIDAuMTYsIHRkLnNlbWlNaW5vciAqIGJhc2VQeCk7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnRyYW5zbGF0ZSh0aGlzLnBvaW50ZXJTY3JlZW4ueCwgdGhpcy5wb2ludGVyU2NyZWVuLnkpO1xuXG4gICAgICAgIC8vIE91dGVyIHJldGljbGVcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIDM4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC43MiknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAgIC8vIExpdmUgbG9jYWwgVGlzc290IGVsbGlwc2UgaW5zaWRlIGxlbnNcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnJvdGF0ZSgtdGQuYW5nbGVSYWQpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKDAsIDAsIHJ4LCByeSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gdGQuYXJlYVNjYWxlID4gMi4yID8gJ3JnYmEoMjU1LCAxMDcsIDEwNywgMC4yOCknIDogJ3JnYmEoMjQ0LCAxOTYsIDg0LCAwLjI0KSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHRkLmFyZWFTY2FsZSA+IDIuMiA/ICcjZmY2YjZiJyA6ICcjZjRjNDU0JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgICAvLyBTY2FubmVyIHRlbGVtZXRyeSByZWFkb3V0XG4gICAgICAgIGNvbnN0IHJlYWQgPSBgQVJFQSAke3RkLmFyZWFTY2FsZS50b0ZpeGVkKDEpfVx1MDBENyB8IFNIQVBFICR7dGQuc2hhcGVSYXRpby50b0ZpeGVkKDEpfToxYDtcbiAgICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQocmVhZCkud2lkdGg7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxOSwgMzQsIDAuOTIpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIxNywgMjQ1LCAwLjU1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5yb3VuZFJlY3QoLXR3ICogMC41IC0gOCwgLTU2LCB0dyArIDE2LCAyMCwgNSk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhkOWY1JztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChyZWFkLCAwLCAtNDYpO1xuXG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWF0Y2hIaWdobGlnaHRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB2cDogTWFwVmlld3BvcnQpOiB2b2lkIHtcbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgc2NhbmxpbmUgaGlnaGxpZ2h0aW5nIHRoZSBhY3RpdmUgcHJvamVjdGlvbidzIGtleSB0cmFpdFxuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi44KTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTNweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGNvbnN0IGNhcHRpb24gPVxuICAgICAgdGhpcy5wcm9qZWN0aW9uID09PSAnbWVyY2F0b3InXG4gICAgICAgID8gJ1BSRVZJRVc6IE1FUkNBVE9SIFx1MjAxNCBTdHJhaWdodCBjb21wYXNzIGxpbmVzLCBpbmZsYXRlZCBwb2xhciBhcmVhcydcbiAgICAgICAgOiB0aGlzLnByb2plY3Rpb24gPT09ICdnYWxsLXBldGVycydcbiAgICAgICAgICA/ICdQUkVWSUVXOiBHQUxMLVBFVEVSUyBcdTIwMTQgRXF1YWwtYXJlYSBldmVyeXdoZXJlLCBzdHJldGNoZWQgZXF1YXRvcmlhbCBzaGFwZXMnXG4gICAgICAgICAgOiAnUFJFVklFVzogUk9CSU5TT04gXHUyMDE0IEJhbGFuY2VkIGNvbXByb21pc2UgZm9yIGdlbmVyYWwgd29ybGQgYXRsYXNlcyc7XG4gICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoY2FwdGlvbikud2lkdGg7XG4gICAgY29uc3QgYnggPSB2cC5jeDtcbiAgICBjb25zdCBieSA9IHZwLmN5IC0gdnAuaGFsZkggKiAwLjY4IC0gMTQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDExLCAyMSwgMzcsICR7MC43OCArIHB1bHNlICogMC4xNH0pYDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDE5NiwgODQsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChieCAtIHR3ICogMC41IC0gMTIsIGJ5IC0gMTEsIHR3ICsgMjQsIDIyLCA3KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNGM0NTQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoY2FwdGlvbiwgYngsIGJ5KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG5cbmZ1bmN0aW9uIHBvaW50SW5Qb2x5Z29uKHA6IFBvaW50MkQsIHBvbHk6IFBvaW50MkRbXSk6IGJvb2xlYW4ge1xuICBsZXQgaW5zaWRlID0gZmFsc2U7XG4gIGZvciAobGV0IGkgPSAwLCBqID0gcG9seS5sZW5ndGggLSAxOyBpIDwgcG9seS5sZW5ndGg7IGogPSBpKyspIHtcbiAgICBjb25zdCB4aSA9IHBvbHlbaV0ueDtcbiAgICBjb25zdCB5aSA9IHBvbHlbaV0ueTtcbiAgICBjb25zdCB4aiA9IHBvbHlbal0ueDtcbiAgICBjb25zdCB5aiA9IHBvbHlbal0ueTtcbiAgICBjb25zdCBpbnRlcnNlY3QgPSB5aSA+IHAueSAhPT0geWogPiBwLnkgJiYgcC54IDwgKCh4aiAtIHhpKSAqIChwLnkgLSB5aSkpIC8gKHlqIC0geWkgKyAxZS05KSArIHhpO1xuICAgIGlmIChpbnRlcnNlY3QpIGluc2lkZSA9ICFpbnNpZGU7XG4gIH1cbiAgcmV0dXJuIGluc2lkZTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7QUE0REEsSUFBTSwwQkFBMEI7QUFHaEMsSUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsU0FBUyxnQkFBOEM7QUFDckQsU0FBUSxXQUErQztBQUN6RDtBQUVBLFNBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osTUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsV0FBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsRUFDM0Q7QUFDQSxTQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxRQUFJLFVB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LE1BQU0sRUFBRTtBQUFBLFFBQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxRQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsUUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLFFBQ3JFLENBQUMsTUFBTSxFQUFFO0FBQUEsUUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLFFBQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUNuQyxDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxNQUFNO0FBQUEsSUFDTixPQUFPO0FBQUEsTUFDTCxLQUFLO0FBQUEsUUFDSCxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFDL0QsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFDdEQsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsTUFBTTtBQUFBLElBQ04sT0FBTztBQUFBLE1BQ0wsS0FBSztBQUFBLFFBQ0gsQ0FBQyxLQUFLLENBQUM7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLENBQUM7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQzlELENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUNyRSxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsUUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQzFDLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFLE1BQU07QUFBQSxJQUNOLE9BQU87QUFBQSxNQUNMLEtBQUs7QUFBQSxRQUNILENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLEdBQUcsRUFBRTtBQUFBLFFBQUcsQ0FBQyxHQUFHLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFDakUsQ0FBQyxHQUFHLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUNsRSxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsR0FBRyxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUM5RSxDQUFDO0FBQUE7QUFBQSxNQUVELEtBQUssQ0FBQyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsR0FBRyxFQUFFLEdBQUcsQ0FBQyxHQUFHLEVBQUUsR0FBRyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsSUFBSSxFQUFFLEdBQUcsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQUEsSUFDakU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsTUFBTTtBQUFBLElBQ04sT0FBTztBQUFBLE1BQ0wsS0FBSztBQUFBLFFBQ0gsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUNyRSxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxDQUFDO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxRQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsUUFBRyxDQUFDLElBQUksR0FBRztBQUFBLFFBQ3JFLENBQUMsSUFBSSxHQUFHO0FBQUEsUUFBRyxDQUFDLElBQUksR0FBRztBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsR0FBRyxDQUFDO0FBQUEsUUFBRyxDQUFDLEdBQUcsQ0FBQztBQUFBLFFBQUcsQ0FBQyxJQUFJLENBQUM7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQzlFLENBQUM7QUFBQTtBQUFBLE1BRUQsS0FBSyxDQUFDLENBQUMsSUFBSSxHQUFHLEdBQUcsQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDLElBQUksR0FBRyxHQUFHLENBQUMsSUFBSSxHQUFHLEdBQUcsQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDLElBQUksR0FBRyxDQUFDLENBQUM7QUFBQSxJQUN6RTtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxNQUFNO0FBQUEsSUFDTixPQUFPO0FBQUEsTUFDTCxLQUFLO0FBQUEsUUFDSCxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQ25FLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLENBQUM7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsUUFDbEUsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQy9ELENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUMvRCxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUNqRixDQUFDO0FBQUE7QUFBQSxNQUVELEtBQUssQ0FBQyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLENBQUMsQ0FBQztBQUFBO0FBQUEsTUFFN0YsS0FBSyxDQUFDLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLEtBQUssRUFBRSxDQUFDLENBQUM7QUFBQSxJQUN0RTtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxNQUFNO0FBQUEsSUFDTixPQUFPO0FBQUEsTUFDTCxLQUFLO0FBQUEsUUFDSCxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFDckUsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUNuRixDQUFDO0FBQUE7QUFBQSxNQUVELEtBQUssQ0FBQyxDQUFDLEtBQUssR0FBRyxHQUFHLENBQUMsS0FBSyxHQUFHLEdBQUcsQ0FBQyxLQUFLLEdBQUcsR0FBRyxDQUFDLEtBQUssR0FBRyxHQUFHLENBQUMsS0FBSyxHQUFHLEdBQUcsQ0FBQyxLQUFLLEdBQUcsQ0FBQyxDQUFDO0FBQUEsSUFDL0U7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsTUFBTTtBQUFBLElBQ04sT0FBTztBQUFBLE1BQ0wsS0FBSztBQUFBLFFBQ0gsQ0FBQyxNQUFNLEdBQUc7QUFBQSxRQUFHLENBQUMsTUFBTSxHQUFHO0FBQUEsUUFBRyxDQUFDLE1BQU0sR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQ3hFLENBQUMsR0FBRyxHQUFHO0FBQUEsUUFBRyxDQUFDLElBQUksR0FBRztBQUFBLFFBQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxRQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsUUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxRQUNqRSxDQUFDLEtBQUssR0FBRztBQUFBLFFBQUcsQ0FBQyxNQUFNLEdBQUc7QUFBQSxRQUFHLENBQUMsTUFBTSxHQUFHO0FBQUEsTUFDckMsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0Y7QUFNTyxJQUFNLHdCQUF1QztBQUFBLEVBQ2xEO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixhQUFhO0FBQUEsSUFDYixVQUFVLEVBQUUsS0FBSyxLQUFLLEtBQUssR0FBRztBQUFBLElBQzlCLE9BQU87QUFBQSxJQUNQLFFBQVE7QUFBQSxJQUNSLE1BQU07QUFBQSxJQUNOLFVBQVU7QUFBQSxNQUNSLEtBQUs7QUFBQSxRQUNILENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUMvRCxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxRQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUN0RCxDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixhQUFhO0FBQUEsSUFDYixVQUFVLEVBQUUsS0FBSyxJQUFJLEtBQUssRUFBRTtBQUFBLElBQzVCLE9BQU87QUFBQSxJQUNQLFFBQVE7QUFBQSxJQUNSLE1BQU07QUFBQSxJQUNOLFVBQVU7QUFBQSxNQUNSLEtBQUs7QUFBQSxRQUNILENBQUMsS0FBSyxFQUFFO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFDckUsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLElBQUksQ0FBQztBQUFBLFFBQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxRQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsUUFBRyxDQUFDLElBQUksR0FBRztBQUFBLFFBQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxRQUNyRSxDQUFDLElBQUksR0FBRztBQUFBLFFBQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxRQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFBRyxDQUFDLEdBQUcsQ0FBQztBQUFBLFFBQUcsQ0FBQyxHQUFHLENBQUM7QUFBQSxRQUFHLENBQUMsSUFBSSxDQUFDO0FBQUEsUUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLFFBQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUM5RSxDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixhQUFhO0FBQUEsSUFDYixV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

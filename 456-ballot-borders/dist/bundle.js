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
  var SoundController = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.55,
        muteStorageKey: "ballot_borders_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load({
          bgm: "assets/audio/bgm_editorial.mp3",
          paint: "assets/audio/paint.wav",
          erase: "assets/audio/erase.wav",
          district_valid: "assets/audio/district_valid.wav",
          warning: "assets/audio/warning.wav",
          straighten: "assets/audio/straighten.wav",
          boom: "assets/audio/boom.wav",
          victory: "assets/audio/victory.wav",
          tab: "assets/audio/tab.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    play(name, opts) {
      this.mgr.playSfx(name, {
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04,
        minGapMs: name === "paint" ? 40 : 90
      });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    setVolume(v) {
      const clamped = Math.max(0, Math.min(1, v));
      this.mgr.setBgmVolume(clamped * 0.35);
      this.mgr.setSfxVolume(clamped * 0.75);
    }
  };

  // src/hexMath.ts
  var HEX_DIRS = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1]
  ];
  function hexKey(q, r) {
    return `${q},${r}`;
  }
  function axialToPixel(q, r, size) {
    const x = size * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const y = size * (3 / 2 * r);
    return { x, y };
  }
  function pixelToAxial(x, y, size) {
    const fq = (Math.sqrt(3) / 3 * x - 1 / 3 * y) / size;
    const fr = 2 / 3 * y / size;
    return cubeRound(fq, fr);
  }
  function cubeRound(fq, fr) {
    const fs = -fq - fr;
    let rq = Math.round(fq);
    let rr = Math.round(fr);
    const rs = Math.round(fs);
    const qDiff = Math.abs(rq - fq);
    const rDiff = Math.abs(rr - fr);
    const sDiff = Math.abs(rs - fs);
    if (qDiff > rDiff && qDiff > sDiff) {
      rq = -rr - rs;
    } else if (rDiff > sDiff) {
      rr = -rq - rs;
    }
    return { q: rq, r: rr };
  }
  function hexCorners(cx, cy, size) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 180 * (60 * i + 30);
      pts.push({
        x: cx + size * Math.cos(angle),
        y: cy + size * Math.sin(angle)
      });
    }
    return pts;
  }
  var DIR_TO_CORNERS = [
    [5, 0],
    // dir 0: (+1, 0) -> angle 0 deg (between +30 and -30/330)
    [4, 5],
    // dir 1: (+1, -1) -> angle -60 deg (between 270 and 330)
    [3, 4],
    // dir 2: (0, -1) -> angle -120 deg (between 210 and 270)
    [2, 3],
    // dir 3: (-1, 0) -> angle 180 deg (between 150 and 210)
    [1, 2],
    // dir 4: (-1, +1) -> angle 120 deg (between 90 and 150)
    [0, 1]
    // dir 5: (0, +1) -> angle 60 deg (between 30 and 90)
  ];
  function buildHexLookup(hexes) {
    const map = /* @__PURE__ */ new Map();
    for (const h of hexes) {
      map.set(hexKey(h.q, h.r), h);
    }
    return map;
  }
  function getNeighbors(cell, lookup) {
    const result = [];
    for (const [dq, dr] of HEX_DIRS) {
      const n = lookup.get(hexKey(cell.q + dq, cell.r + dr));
      if (n) result.push(n);
    }
    return result;
  }
  function countConnectedComponents(cells, lookup) {
    if (cells.length === 0) return 0;
    const inSet = new Set(cells.map((c) => c.id));
    const visited = /* @__PURE__ */ new Set();
    let components = 0;
    for (const start of cells) {
      if (visited.has(start.id)) continue;
      components++;
      const queue = [start];
      visited.add(start.id);
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const [dq, dr] of HEX_DIRS) {
          const nid = hexKey(cur.q + dq, cur.r + dr);
          if (!visited.has(nid) && inSet.has(nid)) {
            visited.add(nid);
            const next = lookup.get(nid);
            if (next) queue.push(next);
          }
        }
      }
    }
    return components;
  }
  function countPerimeterEdges(cells, districtId, lookup) {
    let edges = 0;
    for (const c of cells) {
      for (const [dq, dr] of HEX_DIRS) {
        const neighbor = lookup.get(hexKey(c.q + dq, c.r + dr));
        if (!neighbor || neighbor.district !== districtId) {
          edges++;
        }
      }
    }
    return edges;
  }
  function computeHexCompactness(hexCount, perimeterEdges, contiguous) {
    if (hexCount === 0 || perimeterEdges === 0) return 0;
    if (hexCount === 1) return 100;
    const idealEdges = Math.max(6, 2 * Math.sqrt(12 * hexCount - 3) * 0.92);
    let score = idealEdges / perimeterEdges * 100;
    if (!contiguous) {
      score *= 0.65;
    }
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  // src/scenarios.ts
  function oddRToAxial(col, row) {
    const q = col - Math.floor((row - (row & 1)) / 2);
    const r = row;
    return { q, r };
  }
  var DISTRICT_COLORS = [
    { id: 0, name: "Erase", stroke: "#64748B", glow: "rgba(100,116,139,0.4)", bg: "#334155" },
    { id: 1, name: "D1", stroke: "#38BDF8", glow: "rgba(56,189,248,0.85)", bg: "#0284C7" },
    { id: 2, name: "D2", stroke: "#FBBF24", glow: "rgba(251,191,36,0.85)", bg: "#D97706" },
    { id: 3, name: "D3", stroke: "#34D399", glow: "rgba(52,211,153,0.85)", bg: "#059669" },
    { id: 4, name: "D4", stroke: "#C084FC", glow: "rgba(192,132,252,0.85)", bg: "#9333EA" },
    { id: 5, name: "D5", stroke: "#FB7185", glow: "rgba(251,113,133,0.85)", bg: "#E11D48" }
  ];
  function buildHeartlandScenario() {
    const popGrid = [
      [10, 11, 12, 12, 11, 10],
      [11, 12, 13, 13, 12, 10],
      [10, 12, 14, 14, 11, 10],
      [10, 11, 13, 13, 11, 10],
      [10, 11, 11, 11, 10, 10],
      [9, 10, 10, 10, 10, 10]
    ];
    popGrid[5][0] = 10;
    popGrid[5][5] = 11;
    const blueGrid = [
      [0.64, 0.62, 0.54, 0.44, 0.38, 0.34],
      [0.66, 0.68, 0.58, 0.46, 0.36, 0.32],
      [0.6, 0.65, 0.62, 0.5, 0.4, 0.36],
      [0.54, 0.56, 0.52, 0.48, 0.42, 0.38],
      [0.48, 0.5, 0.46, 0.44, 0.4, 0.36],
      [0.44, 0.46, 0.42, 0.4, 0.38, 0.34]
    ];
    const initDistrict = [
      [1, 1, 0, 0, 2, 2],
      [1, 0, 0, 0, 0, 2],
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
      [3, 0, 0, 0, 0, 4],
      [3, 3, 0, 0, 4, 4]
    ];
    const hexes = [];
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const { q, r } = oddRToAxial(col, row);
        const isCenter = row >= 1 && row <= 3 && col >= 1 && col <= 3;
        const isEdge = row === 0 || row === 5 || col === 0 || col === 5;
        hexes.push({
          q,
          r,
          pop: popGrid[row][col],
          blueShare: blueGrid[row][col],
          district: initDistrict[row][col],
          region: isCenter ? "urban" : isEdge ? "rural" : "suburb"
        });
      }
    }
    return {
      id: "heartland",
      name: "Heartland Apportionment",
      subtitle: "Equal-Population Challenge",
      badge: "4 Districts \xB7 400k",
      briefing: "Divide Heartland into 4 contiguous, compact districts within \xB15% of ideal population (100k) and \u226412% efficiency gap.",
      numDistricts: 4,
      popTolerance: 0.05,
      minCompactness: 64,
      maxEfficiencyGap: 0.12,
      hexes,
      waves: [
        {
          triggerAtSec: 36,
          title: "Census Update: River Suburbs Expand",
          description: "Three suburban precincts grew rapidly (+5k each). Rebalance affected districts within \xB15%.",
          changes: [
            { ...oddRToAxial(2, 3), popDelta: 5, blueDelta: 0.06 },
            { ...oddRToAxial(3, 3), popDelta: 5, blueDelta: 0.05 },
            { ...oddRToAxial(4, 2), popDelta: 4, blueDelta: 0.07 }
          ]
        }
      ]
    };
  }
  function buildMetroScenario() {
    const popGrid = [
      [12, 13, 14, 14, 13, 13, 12],
      [13, 15, 16, 17, 15, 14, 13],
      [13, 16, 19, 20, 16, 14, 13],
      [13, 15, 16, 16, 15, 14, 12],
      [12, 13, 14, 14, 13, 13, 12]
    ];
    popGrid[2][2] = 20;
    popGrid[2][3] = 21;
    popGrid[1][3] = 18;
    const blueGrid = [
      [0.36, 0.38, 0.44, 0.46, 0.4, 0.36, 0.32],
      [0.4, 0.58, 0.8, 0.82, 0.56, 0.4, 0.34],
      [0.44, 0.64, 0.86, 0.88, 0.62, 0.44, 0.36],
      [0.4, 0.56, 0.76, 0.74, 0.54, 0.4, 0.34],
      [0.34, 0.38, 0.46, 0.46, 0.38, 0.36, 0.32]
    ];
    const gerrymanderGrid = [
      [2, 2, 2, 2, 2, 3, 3],
      [2, 5, 1, 1, 3, 3, 3],
      [5, 5, 1, 1, 3, 3, 4],
      [5, 5, 1, 1, 4, 4, 4],
      [5, 5, 4, 4, 4, 4, 4]
    ];
    const hexes = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const { q, r } = oddRToAxial(col, row);
        const isUrban = row >= 1 && row <= 3 && col >= 2 && col <= 3;
        const isRural = row === 0 || row === 4 || col === 0 || col === 6;
        hexes.push({
          q,
          r,
          pop: popGrid[row][col],
          blueShare: blueGrid[row][col],
          district: gerrymanderGrid[row][col],
          region: isUrban ? "urban" : isRural ? "rural" : "suburb"
        });
      }
    }
    return {
      id: "metro",
      name: "Metro Basin Gerrymander",
      subtitle: "Crack & Pack Discovery",
      badge: "5 Districts \xB7 500k",
      briefing: "This map packs Blue into D1 and cracks the rest so Coral wins 4\u20131 despite losing the popular vote! Redraw compact, fair borders (\u226410% gap).",
      numDistricts: 5,
      popTolerance: 0.05,
      minCompactness: 65,
      maxEfficiencyGap: 0.1,
      hexes,
      waves: [
        {
          triggerAtSec: 45,
          title: "Metro Transit Boom",
          description: "Light rail stations boosted inner-ring density (+5k each). Keep districts balanced!",
          changes: [
            { ...oddRToAxial(1, 2), popDelta: 5, blueDelta: 0.08 },
            { ...oddRToAxial(4, 2), popDelta: 5, blueDelta: 0.08 }
          ]
        }
      ]
    };
  }
  function buildSunbeltScenario() {
    const popGrid = [
      [13, 14, 14, 13, 13, 14, 13],
      [14, 15, 14, 13, 14, 14, 13],
      [14, 15, 14, 13, 14, 14, 13],
      [13, 14, 13, 13, 13, 14, 13],
      [13, 13, 13, 13, 13, 13, 13]
    ];
    const blueGrid = [
      [0.62, 0.58, 0.52, 0.48, 0.44, 0.4, 0.36],
      [0.64, 0.6, 0.54, 0.5, 0.46, 0.42, 0.38],
      [0.6, 0.56, 0.52, 0.48, 0.46, 0.42, 0.38],
      [0.54, 0.52, 0.48, 0.46, 0.44, 0.4, 0.36],
      [0.48, 0.46, 0.44, 0.42, 0.4, 0.38, 0.36]
    ];
    const startGrid = [
      [1, 1, 2, 2, 3, 4, 4],
      [1, 1, 2, 2, 3, 4, 4],
      [1, 1, 2, 3, 3, 4, 4],
      [1, 5, 2, 3, 3, 5, 4],
      [5, 5, 5, 5, 3, 5, 5]
    ];
    const cleanStartGrid = [
      [1, 1, 2, 2, 3, 4, 4],
      [1, 1, 2, 2, 3, 4, 4],
      [1, 1, 2, 2, 3, 4, 4],
      [1, 5, 5, 3, 3, 3, 4],
      [5, 5, 5, 5, 5, 3, 4]
    ];
    const hexes = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const { q, r } = oddRToAxial(col, row);
        const isSuburb = col >= 3 && row >= 1 && row <= 3;
        hexes.push({
          q,
          r,
          pop: popGrid[row][col],
          blueShare: blueGrid[row][col],
          district: cleanStartGrid[row][col],
          region: isSuburb ? "suburb" : col <= 1 ? "urban" : "rural"
        });
      }
    }
    return {
      id: "sunbelt",
      name: "Sunbelt Corridor",
      subtitle: "Rapid Suburban Boom",
      badge: "5 Districts \xB7 Dynamic",
      briefing: "Rapid suburban population waves will surge across the eastern corridor mid-match! Redraw boundaries on the fly to restore \xB15% parity and fairness.",
      numDistricts: 5,
      popTolerance: 0.05,
      minCompactness: 64,
      maxEfficiencyGap: 0.12,
      hexes,
      waves: [
        {
          triggerAtSec: 12,
          title: "Wave 1: Tech Park Suburbs Surge",
          description: "Eastern corridor suburbs added +22k new residents and shifted +10% Blue!",
          changes: [
            { ...oddRToAxial(5, 1), popDelta: 8, blueDelta: 0.1 },
            { ...oddRToAxial(5, 2), popDelta: 8, blueDelta: 0.11 },
            { ...oddRToAxial(4, 2), popDelta: 6, blueDelta: 0.08 }
          ]
        },
        {
          triggerAtSec: 28,
          title: "Wave 2: Southern Beltway Boom",
          description: "New housing tracts along the southern highway added +21k voters!",
          changes: [
            { ...oddRToAxial(2, 4), popDelta: 7, blueDelta: 0.09 },
            { ...oddRToAxial(3, 4), popDelta: 7, blueDelta: 0.07 },
            { ...oddRToAxial(4, 3), popDelta: 7, blueDelta: 0.08 }
          ]
        },
        {
          triggerAtSec: 46,
          title: "Wave 3: Northern Exurbs Expand",
          description: "Commuter towns in the north grew +18k. Final census redraw needed!",
          changes: [
            { ...oddRToAxial(3, 0), popDelta: 6, blueDelta: 0.06 },
            { ...oddRToAxial(4, 0), popDelta: 6, blueDelta: -0.05 },
            { ...oddRToAxial(2, 1), popDelta: 6, blueDelta: 0.07 }
          ]
        }
      ]
    };
  }
  var SCENARIOS = [
    buildHeartlandScenario(),
    buildMetroScenario(),
    buildSunbeltScenario()
  ];
  function instantiateScenarioHexes(scenario) {
    return scenario.hexes.map((h) => ({
      id: hexKey(h.q, h.r),
      q: h.q,
      r: h.r,
      pop: h.pop,
      basePop: h.pop,
      blueShare: h.blueShare,
      baseBlueShare: h.blueShare,
      district: h.district,
      region: h.region,
      growthPulse: 0,
      lastGrowthDelta: 0,
      straightenFlash: 0
    }));
  }
  function createInitialECStates() {
    return [
      { id: "cascadia", name: "Cascadia", abbr: "CSC", ev: 48, popMillions: 13, blueShare: 0.61, col: 0, row: 0, houseSeats: 46 },
      { id: "prairie", name: "Prairie", abbr: "PRR", ev: 46, popMillions: 11.4, blueShare: 0.44, col: 1, row: 0, houseSeats: 44 },
      { id: "rustbelt", name: "Rustbelt", abbr: "RST", ev: 56, popMillions: 15.8, blueShare: 0.49, col: 2, row: 0, houseSeats: 54 },
      { id: "harbor", name: "Harbor", abbr: "HBR", ev: 58, popMillions: 16.4, blueShare: 0.63, col: 3, row: 0, houseSeats: 56 },
      { id: "sierra", name: "Sierra", abbr: "SIA", ev: 68, popMillions: 19.5, blueShare: 0.64, col: 0, row: 1, houseSeats: 66 },
      { id: "frontier", name: "Frontier", abbr: "FRT", ev: 44, popMillions: 10.2, blueShare: 0.41, col: 1, row: 1, houseSeats: 42 },
      { id: "heartland", name: "Heartland", abbr: "HRT", ev: 50, popMillions: 13.8, blueShare: 0.47, col: 2, row: 1, houseSeats: 48 },
      { id: "tidewater", name: "Tidewater", abbr: "TDW", ev: 54, popMillions: 15.1, blueShare: 0.51, col: 3, row: 1, houseSeats: 52 },
      { id: "sunbelt", name: "Sunbelt", abbr: "SUN", ev: 62, popMillions: 17.8, blueShare: 0.48, col: 1, row: 2, houseSeats: 60 },
      { id: "piedmont", name: "Piedmont", abbr: "PDM", ev: 52, popMillions: 14.5, blueShare: 0.48, col: 2, row: 2, houseSeats: 50 }
    ];
  }
  var EC_PRESETS = {
    split: {
      label: "EC / Popular Split",
      desc: "Blue wins the National Popular Vote (51.6%) via large urban margins, yet loses Winner-Take-All Electoral College (228\u2013310)!",
      shares: {
        cascadia: 0.62,
        prairie: 0.44,
        rustbelt: 0.49,
        harbor: 0.64,
        sierra: 0.65,
        frontier: 0.41,
        heartland: 0.47,
        tidewater: 0.52,
        sunbelt: 0.48,
        piedmont: 0.48
      }
    },
    battleground: {
      label: "Razor-Thin Swing",
      desc: "Five swing states sit within 2 points \u2014 flipping a single state swings over 50 Electoral Votes!",
      shares: {
        cascadia: 0.58,
        prairie: 0.42,
        rustbelt: 0.51,
        harbor: 0.59,
        sierra: 0.6,
        frontier: 0.4,
        heartland: 0.49,
        tidewater: 0.5,
        sunbelt: 0.49,
        piedmont: 0.51
      }
    },
    proportional: {
      label: "Narrow Coral Edge",
      desc: "Compare Winner-Take-All vs. Proportional EV when both parties are within 1% nationally.",
      shares: {
        cascadia: 0.56,
        prairie: 0.45,
        rustbelt: 0.48,
        harbor: 0.55,
        sierra: 0.57,
        frontier: 0.43,
        heartland: 0.46,
        tidewater: 0.49,
        sunbelt: 0.49,
        piedmont: 0.48
      }
    }
  };

  // src/electoralView.ts
  function computeECSummary(states, rule) {
    let blueEV = 0;
    let coralEV = 0;
    let bluePop = 0;
    let coralPop = 0;
    for (const st of states) {
      const bPop = st.popMillions * st.blueShare;
      const cPop = st.popMillions * (1 - st.blueShare);
      bluePop += bPop;
      coralPop += cPop;
      if (rule === "winner-take-all") {
        if (st.blueShare >= 0.5) {
          blueEV += st.ev;
        } else {
          coralEV += st.ev;
        }
      } else if (rule === "proportional") {
        const bEv = Math.round(st.ev * st.blueShare);
        blueEV += bEv;
        coralEV += st.ev - bEv;
      } else {
        const senateBlue = st.blueShare >= 0.5 ? 2 : 0;
        const senateCoral = 2 - senateBlue;
        const tilt = Math.max(0, Math.min(1, 0.5 + (st.blueShare - 0.5) * 1.45));
        const houseBlue = Math.round(st.houseSeats * tilt);
        const houseCoral = st.houseSeats - houseBlue;
        blueEV += senateBlue + houseBlue;
        coralEV += senateCoral + houseCoral;
      }
    }
    const totalEV = blueEV + coralEV;
    const totalPop = bluePop + coralPop;
    const bluePopPct = totalPop > 0 ? bluePop / totalPop * 100 : 50;
    const coralPopPct = 100 - bluePopPct;
    const ecWinner = blueEV > coralEV ? "blue" : coralEV > blueEV ? "coral" : "tie";
    const popWinner = bluePop > coralPop + 1e-3 ? "blue" : coralPop > bluePop + 1e-3 ? "coral" : "tie";
    return {
      blueEV,
      coralEV,
      totalEV,
      bluePopMillions: bluePop,
      coralPopMillions: coralPop,
      totalPopMillions: totalPop,
      bluePopPct,
      coralPopPct,
      ecWinner,
      popWinner,
      diverged: ecWinner !== "tie" && popWinner !== "tie" && ecWinner !== popWinner
    };
  }
  var ElectoralCollegeController = class {
    container;
    states;
    rule = "winner-take-all";
    selectedStateId;
    onInteract;
    constructor(container, onInteract) {
      this.container = container;
      this.states = createInitialECStates();
      this.selectedStateId = this.states[2].id;
      this.onInteract = onInteract;
      this.render();
    }
    applyPreset(presetKey) {
      const preset = EC_PRESETS[presetKey];
      for (const st of this.states) {
        if (preset.shares[st.id] !== void 0) {
          st.blueShare = preset.shares[st.id];
        }
      }
      this.onInteract();
      this.render();
    }
    setRule(rule) {
      this.rule = rule;
      this.onInteract();
      this.render();
    }
    render() {
      const summary = computeECSummary(this.states, this.rule);
      const selected = this.states.find((s) => s.id === this.selectedStateId) ?? this.states[0];
      const ecBluePct = summary.blueEV / summary.totalEV * 100;
      const ruleLabel = this.rule === "winner-take-all" ? "Winner-Take-All (48 states)" : this.rule === "district" ? "Congressional District Method" : "Proportional EV Split";
      const insightHtml = summary.diverged ? `<div class="ec-callout alert">
           <strong>EC / Popular Vote Split!</strong>
           ${summary.popWinner === "blue" ? "Blue" : "Coral"} wins the National Popular Vote
           (${(summary.popWinner === "blue" ? summary.bluePopPct : summary.coralPopPct).toFixed(1)}%),
           but ${summary.ecWinner === "blue" ? "Blue" : "Coral"} wins the Electoral College
           (${summary.ecWinner === "blue" ? summary.blueEV : summary.coralEV}\u2013${summary.ecWinner === "blue" ? summary.coralEV : summary.blueEV})
           under <em>${ruleLabel}</em>!
         </div>` : `<div class="ec-callout ok">
           <strong>Aligned Outcome:</strong>
           ${summary.ecWinner === "tie" ? "Exact 269\u2013269 Tie" : `${summary.ecWinner === "blue" ? "Blue" : "Coral"} wins both`}
           Electoral College (${summary.blueEV}\u2013${summary.coralEV}) and Popular Vote (${summary.bluePopPct.toFixed(1)}%\u2013${summary.coralPopPct.toFixed(1)}%).
           Try shifting a swing state or switching to <em>Winner-Take-All</em>!
         </div>`;
      const stateCards = this.states.map((st) => {
        const isBlue = st.blueShare >= 0.5;
        const pctBlue = Math.round(st.blueShare * 100);
        const pctCoral = 100 - pctBlue;
        const margin = Math.abs(pctBlue - 50) * 2;
        const leanClass = margin <= 4 ? "swing" : isBlue ? "blue" : "coral";
        const isSelected = st.id === selected.id;
        return `
          <button class="ec-state-tile ${leanClass} ${isSelected ? "selected" : ""}" data-state-id="${st.id}" type="button">
            <div class="ec-tile-top">
              <span class="ec-abbr">${st.abbr}</span>
              <span class="ec-ev">${st.ev} EV</span>
            </div>
            <div class="ec-tile-name">${st.name}</div>
            <div class="ec-tile-bar">
              <div class="ec-tile-blue" style="width:${pctBlue}%"></div>
            </div>
            <div class="ec-tile-meta">${isBlue ? `B ${pctBlue}%` : `C ${pctCoral}%`} \xB7 ${st.popMillions.toFixed(1)}M</div>
          </button>
        `;
      }).join("");
      this.container.innerHTML = `
      <div class="ec-layout">
        <div class="ec-header-row">
          <div>
            <h2 class="ec-title">Electoral College vs. National Popular Vote</h2>
            <p class="ec-sub">Click any state tile to adjust its voter lean or flip it, and compare allocation rules across 538 Electoral Votes (270 to win).</p>
          </div>
          <div class="ec-controls-row">
            <div class="ec-pill-group" role="group" aria-label="Allocation rule">
              <button type="button" class="ec-pill ${this.rule === "winner-take-all" ? "active" : ""}" data-rule="winner-take-all">Winner-Take-All</button>
              <button type="button" class="ec-pill ${this.rule === "district" ? "active" : ""}" data-rule="district">District Method</button>
              <button type="button" class="ec-pill ${this.rule === "proportional" ? "active" : ""}" data-rule="proportional">Proportional EV</button>
            </div>
            <div class="ec-pill-group" role="group" aria-label="Presets">
              <button type="button" class="ec-preset-btn" data-preset="split">Split Demo</button>
              <button type="button" class="ec-preset-btn" data-preset="battleground">Swing Map</button>
              <button type="button" class="ec-preset-btn" data-preset="proportional">Close Race</button>
            </div>
          </div>
        </div>

        <div class="ec-bars-panel">
          <div class="ec-bar-block">
            <div class="ec-bar-labels">
              <span class="blue-text">Blue: <strong>${summary.blueEV} EV</strong></span>
              <span class="ec-bar-mid">ELECTORAL COLLEGE (270 TO WIN)</span>
              <span class="coral-text"><strong>${summary.coralEV} EV</strong> :Coral</span>
            </div>
            <div class="ec-meter">
              <div class="ec-meter-blue" style="width:${ecBluePct.toFixed(2)}%"></div>
              <div class="ec-meter-midline" title="270 EV Majority"></div>
            </div>
          </div>
          <div class="ec-bar-block">
            <div class="ec-bar-labels">
              <span class="blue-text">Blue: <strong>${summary.bluePopPct.toFixed(1)}%</strong> (${summary.bluePopMillions.toFixed(1)}M)</span>
              <span class="ec-bar-mid">NATIONAL POPULAR VOTE</span>
              <span class="coral-text">(${summary.coralPopMillions.toFixed(1)}M) <strong>${summary.coralPopPct.toFixed(1)}%</strong> :Coral</span>
            </div>
            <div class="ec-meter">
              <div class="ec-meter-blue" style="width:${summary.bluePopPct.toFixed(2)}%"></div>
              <div class="ec-meter-midline" title="50% Popular Vote"></div>
            </div>
          </div>
          ${insightHtml}
        </div>

        <div class="ec-body-grid">
          <div class="ec-cartogram">
            ${stateCards}
          </div>
          <div class="ec-inspector">
            <div class="ec-insp-head">
              <span class="ec-insp-abbr">${selected.abbr}</span>
              <div>
                <h3>${selected.name}</h3>
                <div class="ec-insp-sub">${selected.ev} Electoral Votes (2 Senate + ${selected.houseSeats} House) \xB7 ${selected.popMillions.toFixed(1)}M Voters</div>
              </div>
            </div>
            <div class="ec-slider-wrap">
              <div class="ec-slider-labels">
                <span class="blue-text">Blue ${Math.round(selected.blueShare * 100)}%</span>
                <span class="coral-text">Coral ${Math.round((1 - selected.blueShare) * 100)}%</span>
              </div>
              <input
                type="range"
                class="ec-slider"
                min="25"
                max="75"
                step="1"
                value="${Math.round(selected.blueShare * 100)}"
                aria-label="${selected.name} Blue vote share"
              />
              <div class="ec-quick-btns">
                <button type="button" class="ec-quick" data-delta="-0.06">Shift Coral +6%</button>
                <button type="button" class="ec-quick" data-flip="1">Flip State</button>
                <button type="button" class="ec-quick" data-delta="0.06">Shift Blue +6%</button>
              </div>
            </div>
            <div class="ec-apportion-note">
              <strong>Apportionment Weight:</strong>
              ${(selected.ev / selected.popMillions).toFixed(2)} EV per million voters.
              Smaller states gain extra weight from the fixed +2 Senate electors, while Winner-Take-All discards all losing-party votes in each state.
            </div>
          </div>
        </div>
      </div>
    `;
      this.container.querySelectorAll("[data-state-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.stateId;
          if (this.selectedStateId === id) {
            const st = this.states.find((s) => s.id === id);
            if (st) {
              st.blueShare = st.blueShare >= 0.5 ? 0.48 : 0.52;
            }
          } else {
            this.selectedStateId = id;
          }
          this.onInteract();
          this.render();
        });
      });
      this.container.querySelectorAll("[data-rule]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.setRule(btn.dataset.rule);
        });
      });
      this.container.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.applyPreset(btn.dataset.preset);
        });
      });
      const slider = this.container.querySelector(".ec-slider");
      if (slider) {
        slider.addEventListener("input", () => {
          selected.blueShare = Number(slider.value) / 100;
          this.render();
        });
        slider.addEventListener("change", () => {
          this.onInteract();
        });
      }
      this.container.querySelectorAll("[data-delta]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.delta);
          selected.blueShare = Math.max(0.25, Math.min(0.75, selected.blueShare + delta));
          this.onInteract();
          this.render();
        });
      });
      const flipBtn = this.container.querySelector("[data-flip]");
      if (flipBtn) {
        flipBtn.addEventListener("click", () => {
          selected.blueShare = Math.max(0.25, Math.min(0.75, 1 - selected.blueShare));
          this.onInteract();
          this.render();
        });
      }
    }
  };

  // src/mapRenderer.ts
  var HexMapRenderer = class {
    canvas;
    ctx;
    hexSize = 36;
    originX = 0;
    originY = 0;
    width = 1;
    height = 1;
    dpr = 1;
    hoveredHexId = null;
    particles = [];
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
    }
    setHoveredHex(id) {
      this.hoveredHexId = id;
    }
    spawnBurst(q, r, color, count = 14) {
      const pos = this.axialToScreen(q, r);
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 95;
        this.particles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 0.9,
          color,
          size: 2.5 + Math.random() * 2.5
        });
      }
    }
    resize(hexes) {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      const cssW = Math.max(280, Math.floor(rect?.width ?? window.innerWidth));
      const cssH = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = cssW;
      this.height = cssH;
      this.canvas.width = Math.round(cssW * this.dpr);
      this.canvas.height = Math.round(cssH * this.dpr);
      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
      this.fitToHexes(hexes);
    }
    fitToHexes(hexes) {
      if (hexes.length === 0) return;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const h of hexes) {
        const p = axialToPixel(h.q, h.r, 1);
        if (p.x - 1 < minX) minX = p.x - 1;
        if (p.x + 1 > maxX) maxX = p.x + 1;
        if (p.y - 1.15 < minY) minY = p.y - 1.15;
        if (p.y + 1.15 > maxY) maxY = p.y + 1.15;
      }
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const padX = Math.max(24, this.width * 0.07);
      const padY = Math.max(28, this.height * 0.08);
      const sizeX = (this.width - padX * 2) / spanX;
      const sizeY = (this.height - padY * 2) / spanY;
      this.hexSize = Math.max(18, Math.min(54, Math.min(sizeX, sizeY)));
      const midUnitX = (minX + maxX) / 2;
      const midUnitY = (minY + maxY) / 2;
      this.originX = this.width / 2 - midUnitX * this.hexSize;
      this.originY = this.height / 2 - midUnitY * this.hexSize;
    }
    axialToScreen(q, r) {
      const p = axialToPixel(q, r, this.hexSize);
      return { x: this.originX + p.x, y: this.originY + p.y };
    }
    hitTest(clientX, clientY, hexes) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left - this.originX;
      const y = clientY - rect.top - this.originY;
      const { q, r } = pixelToAxial(x, y, this.hexSize);
      const id = hexKey(q, r);
      for (const h of hexes) {
        if (h.id === id) return h;
      }
      return null;
    }
    update(dt, hexes) {
      this.time += dt;
      for (const h of hexes) {
        if (h.growthPulse > 0) h.growthPulse = Math.max(0, h.growthPulse - dt);
        if (h.straightenFlash > 0) h.straightenFlash = Math.max(0, h.straightenFlash - dt);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
    }
    voterFillColor(blueShare) {
      if (blueShare >= 0.66) return { fill: "#1D4ED8", leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
      if (blueShare >= 0.56) return { fill: "#2563EB", leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
      if (blueShare >= 0.525) return { fill: "#3B82F6", leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
      if (blueShare > 0.475) return { fill: "#7C3AED", leanText: "SWING" };
      if (blueShare > 0.43) return { fill: "#F43F5E", leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
      if (blueShare > 0.35) return { fill: "#E11D48", leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
      return { fill: "#BE123C", leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
    }
    render(hexes, metrics, selectedDistrict) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#0B1220";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 1;
      const gridStep = 40;
      ctx.beginPath();
      for (let x = this.originX % gridStep; x < this.width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = this.originY % gridStep; y < this.height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.hexSize * 1.5,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.6
      );
      grad.addColorStop(0, "rgba(30, 58, 138, 0.16)");
      grad.addColorStop(1, "rgba(11, 18, 32, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const lookup = buildHexLookup(hexes);
      const drawRadius = this.hexSize * 0.955;
      for (const h of hexes) {
        const { x, y } = this.axialToScreen(h.q, h.r);
        const corners = hexCorners(x, y, drawRadius);
        const { fill, leanText } = this.voterFillColor(h.blueShare);
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        for (let i = 1; i < 6; i++) ctx.lineTo(corners[i].x, corners[i].y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.globalAlpha = h.district === 0 ? 0.52 : 0.84;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (h.district > 0) {
          const dc = DISTRICT_COLORS[h.district] ?? DISTRICT_COLORS[1];
          ctx.fillStyle = dc.stroke;
          ctx.globalAlpha = 0.11;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (h.id === this.hoveredHexId) {
          const brushColor = DISTRICT_COLORS[selectedDistrict]?.stroke ?? "#F8FAFC";
          ctx.fillStyle = brushColor;
          ctx.globalAlpha = 0.24;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = "#F8FAFC";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        if (h.straightenFlash > 0) {
          const alpha = Math.min(1, h.straightenFlash / 1.5);
          ctx.fillStyle = `rgba(251, 191, 36, ${0.45 * alpha})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(254, 240, 138, ${alpha})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        if (h.growthPulse > 0) {
          const phase = 1 - h.growthPulse / 3.2;
          const ringR = this.hexSize * (0.5 + phase * 1.15);
          ctx.beginPath();
          ctx.arc(x, y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(52, 211, 153, ${Math.max(0, 1 - phase)})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        const popFontPx = Math.max(10, Math.round(this.hexSize * 0.34));
        ctx.font = `700 ${popFontPx}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillText(`${h.pop}k`, x + 1, y - (this.hexSize >= 28 ? 4 : 0) + 1);
        ctx.fillStyle = "#F8FAFC";
        ctx.fillText(`${h.pop}k`, x, y - (this.hexSize >= 28 ? 4 : 0));
        if (this.hexSize >= 26) {
          const subFontPx = Math.max(8, Math.round(this.hexSize * 0.21));
          ctx.font = `400 ${subFontPx}px "Space Mono", monospace`;
          if (h.growthPulse > 0 && h.lastGrowthDelta > 0) {
            ctx.fillStyle = "#6EE7B7";
            ctx.fillText(`+${h.lastGrowthDelta}k`, x, y + popFontPx * 0.72);
          } else {
            ctx.fillStyle = "rgba(241, 245, 249, 0.82)";
            ctx.fillText(leanText, x, y + popFontPx * 0.72);
          }
        }
      }
      const borderRadius = this.hexSize * 0.98;
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 3.2);
      for (let d = 1; d <= metrics.districts.length; d++) {
        const ds = metrics.districts[d - 1];
        if (!ds || ds.hexCount === 0) continue;
        const dc = DISTRICT_COLORS[d] ?? DISTRICT_COLORS[1];
        const isAlert = !ds.contiguous || ds.tooThin;
        ctx.save();
        ctx.beginPath();
        for (const h of hexes) {
          if (h.district !== d) continue;
          const { x, y } = this.axialToScreen(h.q, h.r);
          const corners = hexCorners(x, y, borderRadius);
          for (let dir = 0; dir < 6; dir++) {
            const [dq, dr] = HEX_DIRS[dir];
            const neighbor = lookup.get(hexKey(h.q + dq, h.r + dr));
            if (!neighbor || neighbor.district !== d) {
              const [cA, cB] = DIR_TO_CORNERS[dir];
              ctx.moveTo(corners[cA].x, corners[cA].y);
              ctx.lineTo(corners[cB].x, corners[cB].y);
            }
          }
        }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (isAlert) {
          ctx.setLineDash([7, 5]);
        }
        ctx.shadowColor = isAlert ? "rgba(248, 113, 113, 0.95)" : dc.glow;
        ctx.shadowBlur = (isAlert ? 16 : 13) * pulse;
        ctx.strokeStyle = isAlert ? "#FCA5A5" : dc.stroke;
        ctx.lineWidth = Math.max(3, this.hexSize * 0.105);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#FFFFFF";
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      for (const ds of metrics.districts) {
        if (ds.hexCount === 0) continue;
        const dc = DISTRICT_COLORS[ds.district] ?? DISTRICT_COLORS[1];
        const pos = this.axialToScreen(ds.centroidQ, ds.centroidR);
        const statusTag = !ds.contiguous ? "SPLIT" : ds.tooThin ? "THIN" : ds.popValid ? "\u2713" : `${ds.popDiffPct > 0 ? "+" : ""}${Math.round(ds.popDiffPct * 100)}%`;
        const label = `D${ds.district} ${statusTag}`;
        ctx.font = `700 ${Math.max(10, Math.round(this.hexSize * 0.25))}px "Space Mono", monospace`;
        const tw = ctx.measureText(label).width;
        const bw = tw + 12;
        const bh = Math.max(17, Math.round(this.hexSize * 0.42));
        const badgeY = pos.y + this.hexSize * 0.48;
        const bx = pos.x - bw / 2;
        const by = badgeY - bh / 2;
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = !ds.contiguous || ds.tooThin ? "#F87171" : ds.popValid ? dc.stroke : "#FBBF24";
        ctx.lineWidth = 1.6;
        this.roundRect(ctx, bx, by, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = !ds.contiguous || ds.tooThin ? "#FCA5A5" : "#F8FAFC";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, pos.x, badgeY + 0.5);
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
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

  // src/metrics.ts
  var THIN_COMPACTNESS_THRESHOLD = 62;
  function gradeCompactness(score) {
    if (score >= 86) return "A";
    if (score >= 74) return "B";
    if (score >= 62) return "C";
    if (score >= 50) return "D";
    return "F";
  }
  function evaluateMap(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap) {
    const lookup = buildHexLookup(hexes);
    let totalPop = 0;
    let stateBlueVotes = 0;
    let stateCoralVotes = 0;
    let assignedHexes = 0;
    const byDistrict = Array.from({ length: numDistricts + 1 }, () => []);
    for (const h of hexes) {
      totalPop += h.pop;
      const bVotes = h.pop * h.blueShare;
      const cVotes = h.pop * (1 - h.blueShare);
      stateBlueVotes += bVotes;
      stateCoralVotes += cVotes;
      if (h.district >= 1 && h.district <= numDistricts) {
        assignedHexes++;
        byDistrict[h.district].push(h);
      }
    }
    const idealPop = totalPop / numDistricts;
    const districts = [];
    let blueSeats = 0;
    let coralSeats = 0;
    let tieSeats = 0;
    const thinDistricts = [];
    const splitDistricts = [];
    const outOfPopDistricts = [];
    let wastedBlue = 0;
    let wastedCoral = 0;
    let packingDistricts = [];
    for (let d = 1; d <= numDistricts; d++) {
      const cells = byDistrict[d];
      let pop = 0;
      let blueVotes = 0;
      let coralVotes = 0;
      let sumQ = 0;
      let sumR = 0;
      for (const c of cells) {
        pop += c.pop;
        blueVotes += c.pop * c.blueShare;
        coralVotes += c.pop * (1 - c.blueShare);
        sumQ += c.q;
        sumR += c.r;
      }
      const popDiffPct = idealPop > 0 ? (pop - idealPop) / idealPop : 0;
      const popValid = cells.length > 0 && Math.abs(popDiffPct) <= popTolerance + 5e-4;
      const blueShare = pop > 0 ? blueVotes / pop : 0.5;
      let winner = "tie";
      if (pop > 0) {
        if (blueVotes > coralVotes + 0.05) {
          winner = "blue";
          blueSeats++;
        } else if (coralVotes > blueVotes + 0.05) {
          winner = "coral";
          coralSeats++;
        } else {
          winner = "tie";
          tieSeats++;
        }
      }
      if (pop > 0) {
        const half = pop * 0.5;
        if (winner === "blue") {
          wastedBlue += Math.max(0, blueVotes - half);
          wastedCoral += coralVotes;
          if (blueShare >= 0.72) packingDistricts.push(`D${d} (Blue packed)`);
        } else if (winner === "coral") {
          wastedCoral += Math.max(0, coralVotes - half);
          wastedBlue += blueVotes;
          if (1 - blueShare >= 0.72) packingDistricts.push(`D${d} (Coral packed)`);
        }
      }
      const componentCount = countConnectedComponents(cells, lookup);
      const contiguous = cells.length > 0 && componentCount === 1;
      const perimeterEdges = countPerimeterEdges(cells, d, lookup);
      const compactness = computeHexCompactness(cells.length, perimeterEdges, contiguous);
      const tooThin = cells.length >= 3 && compactness < THIN_COMPACTNESS_THRESHOLD;
      if (cells.length > 0 && !contiguous) splitDistricts.push(d);
      if (tooThin) thinDistricts.push(d);
      if (!popValid) outOfPopDistricts.push(d);
      districts.push({
        district: d,
        hexCount: cells.length,
        pop,
        idealPop,
        popDiffPct,
        popValid,
        blueVotes,
        coralVotes,
        blueShare,
        winner,
        contiguous,
        componentCount,
        perimeterEdges,
        compactness,
        tooThin,
        centroidQ: cells.length > 0 ? sumQ / cells.length : 0,
        centroidR: cells.length > 0 ? sumR / cells.length : 0
      });
    }
    const activeDistricts = districts.filter((d) => d.hexCount > 0);
    const avgCompactness = activeDistricts.length > 0 ? Math.round(
      activeDistricts.reduce((acc, d) => acc + d.compactness, 0) / activeDistricts.length
    ) : 0;
    const minComp = activeDistricts.length > 0 ? Math.min(...activeDistricts.map((d) => d.compactness)) : 0;
    const assignedPop = districts.reduce((acc, d) => acc + d.pop, 0);
    const rawGap = assignedPop > 0 ? (wastedCoral - wastedBlue) / assignedPop : 0;
    const efficiencyGap = Math.abs(rawGap);
    let efficiencyAdvantage = "balanced";
    if (efficiencyGap > 0.06) {
      efficiencyAdvantage = rawGap > 0 ? "blue" : "coral";
    }
    let distortionNote = "Balanced Representation";
    if (assignedHexes < hexes.length) {
      distortionNote = `${hexes.length - assignedHexes} precincts unassigned`;
    } else if (efficiencyGap > maxEfficiencyGap) {
      const favored = efficiencyAdvantage === "blue" ? "Blue" : "Coral";
      if (packingDistricts.length > 0) {
        distortionNote = `Packing & Cracking: ${packingDistricts[0]} favors ${favored}`;
      } else {
        distortionNote = `Cracking Distortion: ${(efficiencyGap * 100).toFixed(1)}% gap favors ${favored}`;
      }
    } else if (packingDistricts.length > 0) {
      distortionNote = `Watch: ${packingDistricts[0]}`;
    }
    const allAssigned = assignedHexes === hexes.length;
    const failReasons = [];
    if (!allAssigned) {
      failReasons.push(`Assign all ${hexes.length - assignedHexes} remaining precincts.`);
    }
    if (splitDistricts.length > 0) {
      failReasons.push(`District ${splitDistricts.map((d) => `D${d}`).join(", ")} is split into disconnected islands.`);
    }
    if (outOfPopDistricts.length > 0) {
      failReasons.push(
        `Equal population (\xB1${Math.round(popTolerance * 100)}%) failed in ${outOfPopDistricts.map((d) => `D${d}`).join(", ")}.`
      );
    }
    if (avgCompactness < minCompactness || thinDistricts.length > 0) {
      failReasons.push(
        thinDistricts.length > 0 ? `Geometry too thin in ${thinDistricts.map((d) => `D${d}`).join(", ")} (compactness < ${THIN_COMPACTNESS_THRESHOLD}%).` : `Average compactness ${avgCompactness}% is below ${minCompactness}%.`
      );
    }
    if (allAssigned && efficiencyGap > maxEfficiencyGap) {
      failReasons.push(
        `Efficiency gap ${(efficiencyGap * 100).toFixed(1)}% exceeds ${Math.round(maxEfficiencyGap * 100)}% fairness limit.`
      );
    }
    return {
      totalPop,
      idealPop,
      assignedHexes,
      totalHexes: hexes.length,
      stateBlueVotes,
      stateCoralVotes,
      stateBlueShare: totalPop > 0 ? stateBlueVotes / totalPop : 0.5,
      blueSeats,
      coralSeats,
      tieSeats,
      avgCompactness,
      minCompactness: minComp,
      geometryGrade: gradeCompactness(avgCompactness),
      thinDistricts,
      splitDistricts,
      outOfPopDistricts,
      efficiencyGap,
      efficiencyAdvantage,
      distortionNote,
      districts,
      allAssigned,
      canCertify: failReasons.length === 0,
      failReasons
    };
  }
  function autoStraightenOneBorder(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap) {
    const before = evaluateMap(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap);
    const lookup = buildHexLookup(hexes);
    let bestScore = -Infinity;
    let bestMove = null;
    for (const h of hexes) {
      if (h.district === 0) continue;
      const neighbors = getNeighbors(h, lookup);
      let sameNeighbors = 0;
      const adjDistrictCounts = /* @__PURE__ */ new Map();
      for (const n of neighbors) {
        if (n.district === h.district) {
          sameNeighbors++;
        } else if (n.district > 0) {
          adjDistrictCounts.set(n.district, (adjDistrictCounts.get(n.district) ?? 0) + 1);
        }
      }
      if (adjDistrictCounts.size === 0) continue;
      const fromDistrict = h.district;
      const fromStats = before.districts[fromDistrict - 1];
      if (fromStats.hexCount <= 2) continue;
      for (const [toDistrict, sharedCount] of adjDistrictCounts.entries()) {
        if (sharedCount < sameNeighbors && before.splitDistricts.length === 0 && before.efficiencyGap <= maxEfficiencyGap) {
          continue;
        }
        h.district = toDistrict;
        const after = evaluateMap(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap);
        h.district = fromDistrict;
        if (after.splitDistricts.length > before.splitDistricts.length) continue;
        const splitBonus = (before.splitDistricts.length - after.splitDistricts.length) * 40;
        const compDelta = after.avgCompactness - before.avgCompactness;
        const minCompDelta = after.minCompactness - before.minCompactness;
        const gapDelta = (before.efficiencyGap - after.efficiencyGap) * 60;
        const popErrBefore = before.districts.reduce((a, d) => a + Math.abs(d.popDiffPct), 0);
        const popErrAfter = after.districts.reduce((a, d) => a + Math.abs(d.popDiffPct), 0);
        const popBonus = (popErrBefore - popErrAfter) * 35;
        const protrusionBonus = sameNeighbors <= 1 ? 14 : sameNeighbors === 2 ? 6 : 0;
        const totalScore = splitBonus + compDelta * 2.4 + minCompDelta * 1.4 + gapDelta + popBonus + protrusionBonus;
        if (totalScore > 1.5 && totalScore > bestScore) {
          bestScore = totalScore;
          bestMove = { hex: h, from: fromDistrict, to: toDistrict, compDelta };
        }
      }
    }
    if (!bestMove) {
      for (const h of hexes) {
        if (h.district !== 0) continue;
        const neighbors = getNeighbors(h, lookup).filter((n) => n.district > 0);
        if (neighbors.length > 0) {
          const target = neighbors[0].district;
          h.district = target;
          h.straightenFlash = 1.6;
          return {
            applied: true,
            hexId: h.id,
            q: h.q,
            r: h.r,
            fromDistrict: 0,
            toDistrict: target,
            compactnessDelta: 0,
            message: `Commission filled gap hex (${h.q},${h.r}) into D${target}.`
          };
        }
      }
      return {
        applied: false,
        hexId: "",
        q: 0,
        r: 0,
        fromDistrict: 0,
        toDistrict: 0,
        compactnessDelta: 0,
        message: "Borders are already locally compact \u2014 try balancing population or efficiency gap."
      };
    }
    bestMove.hex.district = bestMove.to;
    bestMove.hex.straightenFlash = 1.8;
    const deltaLabel = bestMove.compDelta > 0 ? ` (+${bestMove.compDelta}% compactness)` : bestMove.compDelta === 0 ? " (smoothed border)" : " (improved balance)";
    return {
      applied: true,
      hexId: bestMove.hex.id,
      q: bestMove.hex.q,
      r: bestMove.hex.r,
      fromDistrict: bestMove.from,
      toDistrict: bestMove.to,
      compactnessDelta: bestMove.compDelta,
      message: `Commission straightened hex (${bestMove.hex.q},${bestMove.hex.r}): D${bestMove.from} \u2192 D${bestMove.to}${deltaLabel}.`
    };
  }

  // src/main.ts
  var BallotBordersApp = class {
    screen = "title";
    mode = "redistrict";
    scenarioIndex = 0;
    scenario = SCENARIOS[0];
    hexes = [];
    metrics;
    selectedDistrict = 1;
    isPainting = false;
    paintModeDistrict = 1;
    lastPaintedHexId = null;
    elapsedSec = 0;
    wavesTriggered = 0;
    autoStraightenCount = 0;
    certifiedScenarios = /* @__PURE__ */ new Set();
    score = 0;
    paused = false;
    thinIdleTimer = 0;
    lastValidDistricts = /* @__PURE__ */ new Set();
    lastWarnState = false;
    toastTimer = 0;
    sound = new SoundController();
    renderer;
    ecController;
    canvas;
    // DOM refs
    titleOverlay;
    redistrictView;
    electoralView;
    tabRedistrict;
    tabElectoral;
    scenarioTabsEl;
    brushBarEl;
    districtListEl;
    popVoteBarBlue;
    popVoteText;
    seatBarBlue;
    seatBarText;
    distortionNoteEl;
    compactScoreEl;
    compactGradeEl;
    compactFillEl;
    geometryWarnEl;
    briefingEl;
    toastEl;
    waveBtn;
    certifyBtn;
    muteBtn;
    certModal;
    certBodyEl;
    scoreEl;
    rafId = 0;
    lastFrameMs = 0;
    async init() {
      this.bindDom();
      this.renderer = new HexMapRenderer(this.canvas);
      this.ecController = new ElectoralCollegeController(this.electoralView, () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("tab");
      });
      await this.sound.preload();
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      this.loadScenarioById(SCENARIOS[0].id, false);
      this.bindEvents();
      this.registerWindowHandle();
      this.handleResize();
      this.lastFrameMs = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.1, Math.max(0, (now - this.lastFrameMs) / 1e3));
        this.lastFrameMs = now;
        if (!this.paused) {
          this.step(dt);
        }
        this.renderer.render(this.hexes, this.metrics, this.selectedDistrict);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
    bindDom() {
      this.canvas = document.getElementById("hex-canvas");
      this.titleOverlay = document.getElementById("title-overlay");
      this.redistrictView = document.getElementById("redistrict-view");
      this.electoralView = document.getElementById("electoral-view");
      this.tabRedistrict = document.getElementById("tab-redistrict");
      this.tabElectoral = document.getElementById("tab-electoral");
      this.scenarioTabsEl = document.getElementById("scenario-tabs");
      this.brushBarEl = document.getElementById("brush-bar");
      this.districtListEl = document.getElementById("district-list");
      this.popVoteBarBlue = document.getElementById("pop-vote-blue");
      this.popVoteText = document.getElementById("pop-vote-text");
      this.seatBarBlue = document.getElementById("seat-bar-blue");
      this.seatBarText = document.getElementById("seat-bar-text");
      this.distortionNoteEl = document.getElementById("distortion-note");
      this.compactScoreEl = document.getElementById("compact-score");
      this.compactGradeEl = document.getElementById("compact-grade");
      this.compactFillEl = document.getElementById("compact-fill");
      this.geometryWarnEl = document.getElementById("geometry-warn");
      this.briefingEl = document.getElementById("scenario-briefing");
      this.toastEl = document.getElementById("editorial-toast");
      this.waveBtn = document.getElementById("btn-wave");
      this.certifyBtn = document.getElementById("btn-certify");
      this.muteBtn = document.getElementById("btn-mute");
      this.certModal = document.getElementById("cert-modal");
      this.certBodyEl = document.getElementById("cert-body");
      this.scoreEl = document.getElementById("hud-score");
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start-game");
      const startGame = () => {
        if (this.screen === "playing") return;
        this.screen = "playing";
        document.body.classList.remove("on-title");
        this.titleOverlay.classList.add("hidden");
        this.sound.unlockAndStartBgm();
        this.sound.play("tab");
        requestAnimationFrame(() => this.handleResize());
        this.showToast("Select a district brush (1\u20134) and drag across hexes to draw fair borders.", "info", 4.5);
      };
      startBtn.addEventListener("click", startGame);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) startGame();
      });
      this.tabRedistrict.addEventListener("click", () => this.setMode("redistrict"));
      this.tabElectoral.addEventListener("click", () => this.setMode("electoral"));
      document.getElementById("btn-straighten").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.runAutoStraighten(false);
      });
      this.waveBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        if (!this.triggerNextWave()) {
          this.showToast("All suburban census waves for this scenario have arrived.", "info", 3);
        }
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("tab");
        this.loadScenarioById(this.scenario.id, true);
        this.showToast(`Reset ${this.scenario.name}.`, "info", 2.5);
      });
      this.certifyBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.attemptCertify();
      });
      this.muteBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        const muted = this.sound.toggleMute();
        this.muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
        this.muteBtn.setAttribute("aria-pressed", String(muted));
      });
      document.getElementById("btn-cert-next").addEventListener("click", () => {
        this.certModal.classList.add("hidden");
        this.sound.play("tab");
        const nextIdx = (this.scenarioIndex + 1) % SCENARIOS.length;
        this.loadScenarioById(SCENARIOS[nextIdx].id, true);
      });
      document.getElementById("btn-cert-ec").addEventListener("click", () => {
        this.certModal.classList.add("hidden");
        this.setMode("electoral");
      });
      document.getElementById("btn-cert-close").addEventListener("click", () => {
        this.certModal.classList.add("hidden");
        this.sound.play("tab");
      });
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.mode !== "redistrict") return;
        this.sound.unlockAndStartBgm();
        this.canvas.setPointerCapture(e.pointerId);
        this.isPainting = true;
        this.lastPaintedHexId = null;
        this.paintModeDistrict = e.button === 2 ? 0 : this.selectedDistrict;
        this.paintAtClient(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.mode !== "redistrict") return;
        const hit = this.renderer.hitTest(e.clientX, e.clientY, this.hexes);
        this.renderer.setHoveredHex(hit ? hit.id : null);
        if (this.isPainting && this.screen === "playing") {
          this.paintAtClient(e.clientX, e.clientY);
        }
      });
      const endPaint = () => {
        this.isPainting = false;
        this.lastPaintedHexId = null;
      };
      this.canvas.addEventListener("pointerup", endPaint);
      this.canvas.addEventListener("pointercancel", endPaint);
      this.canvas.addEventListener("pointerleave", () => {
        this.renderer.setHoveredHex(null);
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key >= "1" && e.key <= String(this.scenario.numDistricts)) {
          this.selectDistrict(Number(e.key));
        } else if (e.key === "0" || e.key === "e" || e.key === "E") {
          this.selectDistrict(0);
        } else if (e.key === "a" || e.key === "A") {
          this.runAutoStraighten(false);
        } else if (e.key === "c" || e.key === "C") {
          this.attemptCertify();
        } else if (e.key === "m" || e.key === "M") {
          const muted = this.sound.toggleMute();
          this.muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
        }
      });
      window.addEventListener("resize", () => this.handleResize());
    }
    handleResize() {
      this.renderer.resize(this.hexes);
    }
    setMode(mode) {
      this.mode = mode;
      this.sound.unlockAndStartBgm();
      this.sound.play("tab");
      this.tabRedistrict.classList.toggle("active", mode === "redistrict");
      this.tabElectoral.classList.toggle("active", mode === "electoral");
      this.redistrictView.classList.toggle("hidden", mode !== "redistrict");
      this.electoralView.classList.toggle("hidden", mode !== "electoral");
      if (mode === "redistrict") {
        requestAnimationFrame(() => this.handleResize());
      }
    }
    loadScenarioById(id, announce) {
      const idx = SCENARIOS.findIndex((s) => s.id === id);
      this.scenarioIndex = idx >= 0 ? idx : 0;
      this.scenario = SCENARIOS[this.scenarioIndex];
      this.hexes = instantiateScenarioHexes(this.scenario);
      this.selectedDistrict = 1;
      this.elapsedSec = 0;
      this.wavesTriggered = 0;
      this.thinIdleTimer = 0;
      this.lastValidDistricts.clear();
      this.lastWarnState = false;
      this.recomputeMetrics();
      this.renderScenarioTabs();
      this.renderBrushBar();
      this.updateHud();
      this.renderer.fitToHexes(this.hexes);
      if (announce) {
        this.showToast(`${this.scenario.name}: ${this.scenario.subtitle}`, "info", 3.5);
      }
    }
    selectDistrict(d) {
      if (d < 0 || d > this.scenario.numDistricts) return;
      this.selectedDistrict = d;
      this.sound.play("tab", { rate: 0.95 + d * 0.06 });
      this.renderBrushBar();
    }
    paintAtClient(clientX, clientY) {
      const hit = this.renderer.hitTest(clientX, clientY, this.hexes);
      if (!hit || hit.id === this.lastPaintedHexId) return;
      this.lastPaintedHexId = hit.id;
      if (hit.district === this.paintModeDistrict) return;
      hit.district = this.paintModeDistrict;
      this.thinIdleTimer = 0;
      if (this.paintModeDistrict === 0) {
        this.sound.play("erase");
      } else {
        this.sound.play("paint", { rate: 0.92 + this.paintModeDistrict * 0.07 });
      }
      this.recomputeMetrics();
      this.checkDistrictAudioFeedback();
      this.updateHud();
    }
    recomputeMetrics() {
      this.metrics = evaluateMap(
        this.hexes,
        this.scenario.numDistricts,
        this.scenario.popTolerance,
        this.scenario.minCompactness,
        this.scenario.maxEfficiencyGap
      );
    }
    checkDistrictAudioFeedback() {
      const nowValid = /* @__PURE__ */ new Set();
      for (const d of this.metrics.districts) {
        if (d.popValid && d.contiguous && !d.tooThin) {
          nowValid.add(d.district);
          if (!this.lastValidDistricts.has(d.district)) {
            this.sound.play("district_valid");
            const dc = DISTRICT_COLORS[d.district];
            this.renderer.spawnBurst(d.centroidQ, d.centroidR, dc?.stroke ?? "#34D399", 14);
          }
        }
      }
      this.lastValidDistricts = nowValid;
      const warnNow = this.metrics.thinDistricts.length > 0 || this.metrics.splitDistricts.length > 0;
      if (warnNow && !this.lastWarnState) {
        this.sound.play("warning");
      }
      this.lastWarnState = warnNow;
    }
    runAutoStraighten(fromFailedCheck) {
      const res = autoStraightenOneBorder(
        this.hexes,
        this.scenario.numDistricts,
        this.scenario.popTolerance,
        this.scenario.minCompactness,
        this.scenario.maxEfficiencyGap
      );
      if (res.applied) {
        this.autoStraightenCount++;
        this.sound.play("straighten");
        this.renderer.spawnBurst(res.q, res.r, "#FBBF24", 16);
        this.recomputeMetrics();
        this.updateHud();
        const prefix = fromFailedCheck ? "Check Failed \u2192 " : "";
        this.showToast(`${prefix}${res.message}`, "gold", 4.5);
      } else {
        this.showToast(res.message, "warn", 3.5);
      }
      return res;
    }
    triggerNextWave() {
      if (this.wavesTriggered >= this.scenario.waves.length) return false;
      const wave = this.scenario.waves[this.wavesTriggered];
      this.wavesTriggered++;
      for (const ch of wave.changes) {
        const target = this.hexes.find((h) => h.q === ch.q && h.r === ch.r);
        if (target) {
          target.pop = Math.max(4, target.pop + ch.popDelta);
          target.blueShare = Math.max(0.18, Math.min(0.86, target.blueShare + ch.blueDelta));
          target.growthPulse = 3.2;
          target.lastGrowthDelta = ch.popDelta;
          this.renderer.spawnBurst(target.q, target.r, "#34D399", 10);
        }
      }
      this.sound.play("boom");
      this.recomputeMetrics();
      this.updateHud();
      this.showToast(`${wave.title}: ${wave.description}`, "growth", 5.2);
      return true;
    }
    attemptCertify() {
      this.recomputeMetrics();
      if (this.metrics.canCertify) {
        const bonus = Math.round(
          1e3 + this.metrics.avgCompactness * 5 - this.metrics.efficiencyGap * 800
        );
        if (!this.certifiedScenarios.has(this.scenario.id)) {
          this.certifiedScenarios.add(this.scenario.id);
          this.score += Math.max(500, bonus);
        }
        this.sound.play("victory");
        for (const d of this.metrics.districts) {
          const dc = DISTRICT_COLORS[d.district];
          this.renderer.spawnBurst(d.centroidQ, d.centroidR, dc?.stroke ?? "#38BDF8", 18);
        }
        this.renderScenarioTabs();
        this.updateHud();
        this.certBodyEl.innerHTML = `
        <p class="cert-lead"><strong>${this.scenario.name}</strong> passed all Nonpartisan Commission standards!</p>
        <div class="cert-stats">
          <div><span>Geometry Rating</span><strong>${this.metrics.geometryGrade} (${this.metrics.avgCompactness}%)</strong></div>
          <div><span>Efficiency Gap</span><strong>${(this.metrics.efficiencyGap * 100).toFixed(1)}%</strong></div>
          <div><span>Projected Seats</span><strong>${this.metrics.blueSeats} Blue \xB7 ${this.metrics.coralSeats} Coral</strong></div>
          <div><span>Commission Score</span><strong>+${Math.max(500, bonus)}</strong></div>
        </div>
      `;
        this.certModal.classList.remove("hidden");
        return true;
      }
      const reason = this.metrics.failReasons[0] ?? "Fairness check failed.";
      if (this.metrics.thinDistricts.length > 0 || this.metrics.splitDistricts.length > 0 || this.metrics.avgCompactness < this.scenario.minCompactness || this.metrics.efficiencyGap > this.scenario.maxEfficiencyGap) {
        const straightened = this.runAutoStraighten(true);
        if (!straightened.applied) {
          this.sound.play("warning");
          this.showToast(`Certification blocked: ${reason}`, "warn", 4.5);
        }
      } else {
        this.sound.play("warning");
        this.showToast(`Certification blocked: ${reason}`, "warn", 4.5);
      }
      return false;
    }
    step(dt) {
      this.renderer.update(dt, this.hexes);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastEl.classList.remove("visible");
        }
      }
      if (this.screen !== "playing" || this.mode !== "redistrict") return;
      this.elapsedSec += dt;
      if (this.wavesTriggered < this.scenario.waves.length) {
        const nextWave = this.scenario.waves[this.wavesTriggered];
        if (this.elapsedSec >= nextWave.triggerAtSec) {
          this.triggerNextWave();
        }
      }
      if (!this.isPainting && this.metrics.assignedHexes >= Math.floor(this.hexes.length * 0.65) && (this.metrics.minCompactness > 0 && this.metrics.minCompactness < 54)) {
        this.thinIdleTimer += dt;
        if (this.thinIdleTimer >= 3.2) {
          this.thinIdleTimer = 0;
          this.runAutoStraighten(true);
        }
      } else {
        this.thinIdleTimer = 0;
      }
    }
    renderScenarioTabs() {
      this.scenarioTabsEl.innerHTML = SCENARIOS.map((s) => {
        const active = s.id === this.scenario.id;
        const done = this.certifiedScenarios.has(s.id);
        return `
        <button type="button" class="scenario-tab ${active ? "active" : ""} ${done ? "done" : ""}" data-scenario="${s.id}">
          <span class="st-title">${done ? "\u2713 " : ""}${s.name}</span>
          <span class="st-sub">${s.subtitle}</span>
        </button>
      `;
      }).join("");
      this.scenarioTabsEl.querySelectorAll("[data-scenario]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sound.unlockAndStartBgm();
          this.sound.play("tab");
          this.loadScenarioById(btn.dataset.scenario, true);
        });
      });
    }
    renderBrushBar() {
      const items = [];
      for (let d = 1; d <= this.scenario.numDistricts; d++) {
        const dc = DISTRICT_COLORS[d];
        const active = this.selectedDistrict === d;
        items.push(`
        <button type="button" class="brush-btn ${active ? "active" : ""}" data-brush="${d}" style="--b-color:${dc.stroke}">
          <span class="brush-dot" style="background:${dc.stroke}"></span>
          <span>D${d}</span>
        </button>
      `);
      }
      items.push(`
      <button type="button" class="brush-btn erase ${this.selectedDistrict === 0 ? "active" : ""}" data-brush="0" style="--b-color:#94A3B8">
        <span>Erase</span>
      </button>
    `);
      this.brushBarEl.innerHTML = items.join("");
      this.brushBarEl.querySelectorAll("[data-brush]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sound.unlockAndStartBgm();
          this.selectDistrict(Number(btn.dataset.brush));
        });
      });
    }
    updateHud() {
      const m = this.metrics;
      this.scoreEl.textContent = `Score ${this.score}`;
      this.briefingEl.textContent = this.scenario.briefing;
      const stateBluePct = m.stateBlueShare * 100;
      const stateCoralPct = 100 - stateBluePct;
      this.popVoteBarBlue.style.width = `${stateBluePct.toFixed(1)}%`;
      this.popVoteText.textContent = `Blue ${stateBluePct.toFixed(1)}% \xB7 Coral ${stateCoralPct.toFixed(1)}%`;
      const totalDecided = Math.max(1, m.blueSeats + m.coralSeats);
      const seatBluePct = m.blueSeats / totalDecided * 100;
      this.seatBarBlue.style.width = `${m.blueSeats + m.coralSeats === 0 ? 50 : seatBluePct.toFixed(1)}%`;
      this.seatBarText.textContent = `${m.blueSeats} Blue \xB7 ${m.coralSeats} Coral${m.tieSeats > 0 ? ` \xB7 ${m.tieSeats} Tie` : ""}`;
      const gapPct = (m.efficiencyGap * 100).toFixed(1);
      const gapBad = m.allAssigned && m.efficiencyGap > this.scenario.maxEfficiencyGap;
      this.distortionNoteEl.textContent = `${m.distortionNote} (Gap: ${gapPct}%)`;
      this.distortionNoteEl.className = `metric-note ${gapBad ? "warn" : m.allAssigned ? "ok" : ""}`;
      this.compactScoreEl.textContent = `${m.avgCompactness}%`;
      this.compactGradeEl.textContent = m.geometryGrade;
      this.compactGradeEl.className = `grade-badge grade-${m.geometryGrade.toLowerCase()}`;
      this.compactFillEl.style.width = `${m.avgCompactness}%`;
      this.compactFillEl.className = `gauge-fill ${m.avgCompactness >= 74 ? "good" : m.avgCompactness >= 62 ? "mid" : "bad"}`;
      if (m.splitDistricts.length > 0) {
        this.geometryWarnEl.textContent = `Split Island: ${m.splitDistricts.map((d) => `D${d}`).join(", ")} must be contiguous!`;
        this.geometryWarnEl.className = "geo-warn alert";
      } else if (m.thinDistricts.length > 0) {
        this.geometryWarnEl.textContent = `Too Thin: ${m.thinDistricts.map((d) => `D${d}`).join(", ")} stretched like a gerrymander!`;
        this.geometryWarnEl.className = "geo-warn alert";
      } else if (m.allAssigned) {
        this.geometryWarnEl.textContent = "Geometry compact & contiguous.";
        this.geometryWarnEl.className = "geo-warn ok";
      } else {
        this.geometryWarnEl.textContent = `Assign ${m.totalHexes - m.assignedHexes} more precincts \xB7 Ideal ${Math.round(m.idealPop)}k (\xB15%)`;
        this.geometryWarnEl.className = "geo-warn";
      }
      const ideal = Math.round(m.idealPop);
      this.districtListEl.innerHTML = m.districts.map((d) => {
        const dc = DISTRICT_COLORS[d.district];
        const diffPct = Math.round(d.popDiffPct * 100);
        const diffSign = diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`;
        const statusCls = !d.contiguous || d.tooThin ? "err" : d.popValid ? "ok" : "mid";
        const winBadge = d.hexCount === 0 ? "Empty" : d.winner === "blue" ? `Blue ${Math.round(d.blueShare * 100)}%` : d.winner === "coral" ? `Coral ${Math.round((1 - d.blueShare) * 100)}%` : "Tie 50%";
        const winCls = d.hexCount === 0 ? "" : d.winner;
        const active = this.selectedDistrict === d.district;
        return `
          <button type="button" class="dist-row ${active ? "selected" : ""}" data-pick-dist="${d.district}">
            <span class="dist-chip" style="border-color:${dc.stroke};color:${dc.stroke}">D${d.district}</span>
            <span class="dist-pop ${statusCls}">${d.pop}k <small>(${diffSign})</small></span>
            <span class="dist-win ${winCls}">${winBadge}</span>
            <span class="dist-comp ${d.tooThin ? "err" : ""}">${d.compactness}%</span>
          </button>
        `;
      }).join("");
      this.districtListEl.querySelectorAll("[data-pick-dist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectDistrict(Number(btn.dataset.pickDist));
        });
      });
      const remainingWaves = this.scenario.waves.length - this.wavesTriggered;
      this.waveBtn.textContent = remainingWaves > 0 ? `Census Wave (${remainingWaves})` : "Census Complete";
      this.waveBtn.disabled = remainingWaves <= 0;
      this.certifyBtn.classList.toggle("ready", m.canCertify);
      this.certifyBtn.textContent = m.canCertify ? "Certify Fair Map \u2713" : `Certify (${ideal}k target)`;
    }
    showToast(msg, tone, sec = 3.8) {
      this.toastEl.textContent = msg;
      this.toastEl.className = `editorial-toast visible ${tone}`;
      this.toastTimer = sec;
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            mode: self.mode,
            scenarioId: self.scenario.id,
            score: self.score,
            certifiedCount: self.certifiedScenarios.size,
            selectedDistrict: self.selectedDistrict,
            assignedHexes: self.metrics.assignedHexes,
            totalHexes: self.metrics.totalHexes,
            avgCompactness: self.metrics.avgCompactness,
            efficiencyGap: Number(self.metrics.efficiencyGap.toFixed(3)),
            canCertify: self.metrics.canCertify,
            wavesTriggered: self.wavesTriggered,
            autoStraightenCount: self.autoStraightenCount,
            player: { x: self.selectedDistrict, y: self.metrics.assignedHexes },
            lives: 3
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 30)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.renderer.render(self.hexes, self.metrics, self.selectedDistrict);
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        setMode(mode) {
          self.setMode(mode);
        },
        loadScenario(id) {
          self.loadScenarioById(id, false);
        },
        triggerStraighten() {
          return self.runAutoStraighten(false);
        },
        triggerNextWave() {
          return self.triggerNextWave();
        },
        certify() {
          return self.attemptCertify();
        }
      };
    }
  };
  var app = new BallotBordersApp();
  app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvaGV4TWF0aC50cyIsICIuLi9zcmMvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9lbGVjdG9yYWxWaWV3LnRzIiwgIi4uL3NyYy9tYXBSZW5kZXJlci50cyIsICIuLi9zcmMvbWV0cmljcy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID1cbiAgfCAncGFpbnQnXG4gIHwgJ2VyYXNlJ1xuICB8ICdkaXN0cmljdF92YWxpZCdcbiAgfCAnd2FybmluZydcbiAgfCAnc3RyYWlnaHRlbidcbiAgfCAnYm9vbSdcbiAgfCAndmljdG9yeSdcbiAgfCAndGFiJztcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdiYWxsb3RfYm9yZGVyc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9lZGl0b3JpYWwubXAzJyxcbiAgICAgICAgcGFpbnQ6ICdhc3NldHMvYXVkaW8vcGFpbnQud2F2JyxcbiAgICAgICAgZXJhc2U6ICdhc3NldHMvYXVkaW8vZXJhc2Uud2F2JyxcbiAgICAgICAgZGlzdHJpY3RfdmFsaWQ6ICdhc3NldHMvYXVkaW8vZGlzdHJpY3RfdmFsaWQud2F2JyxcbiAgICAgICAgd2FybmluZzogJ2Fzc2V0cy9hdWRpby93YXJuaW5nLndhdicsXG4gICAgICAgIHN0cmFpZ2h0ZW46ICdhc3NldHMvYXVkaW8vc3RyYWlnaHRlbi53YXYnLFxuICAgICAgICBib29tOiAnYXNzZXRzL2F1ZGlvL2Jvb20ud2F2JyxcbiAgICAgICAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsXG4gICAgICAgIHRhYjogJ2Fzc2V0cy9hdWRpby90YWIud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGxvYWQgaXNzdWVzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KG5hbWU6IFNmeE5hbWUsIG9wdHM/OiB7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeChuYW1lLCB7XG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEuMCxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDQsXG4gICAgICBtaW5HYXBNczogbmFtZSA9PT0gJ3BhaW50JyA/IDQwIDogOTAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRWb2x1bWUodjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHYpKTtcbiAgICB0aGlzLm1nci5zZXRCZ21Wb2x1bWUoY2xhbXBlZCAqIDAuMzUpO1xuICAgIHRoaXMubWdyLnNldFNmeFZvbHVtZShjbGFtcGVkICogMC43NSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEhleENlbGwgfSBmcm9tICcuL3R5cGVzJztcblxuLyoqIFBvaW50eS10b3AgYXhpYWwgbmVpZ2hib3IgZGlyZWN0aW9ucyAocSwgcikgKi9cbmV4cG9ydCBjb25zdCBIRVhfRElSUzogUmVhZG9ubHlBcnJheTxyZWFkb25seSBbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWzEsIDBdLFxuICBbMSwgLTFdLFxuICBbMCwgLTFdLFxuICBbLTEsIDBdLFxuICBbLTEsIDFdLFxuICBbMCwgMV0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gaGV4S2V5KHE6IG51bWJlciwgcjogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIGAke3F9LCR7cn1gO1xufVxuXG4vKiogUG9pbnR5LXRvcCBoZXggY2VudGVyIGluIHBpeGVsIGNvb3JkaW5hdGVzIHJlbGF0aXZlIHRvIG9yaWdpbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGF4aWFsVG9QaXhlbChxOiBudW1iZXIsIHI6IG51bWJlciwgc2l6ZTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgY29uc3QgeCA9IHNpemUgKiAoTWF0aC5zcXJ0KDMpICogcSArIChNYXRoLnNxcnQoMykgLyAyKSAqIHIpO1xuICBjb25zdCB5ID0gc2l6ZSAqICgoMyAvIDIpICogcik7XG4gIHJldHVybiB7IHgsIHkgfTtcbn1cblxuLyoqIFBpeGVsIHRvIGZyYWN0aW9uYWwgYXhpYWwgY29vcmRpbmF0ZXMsIHRoZW4gY3ViZS1yb3VuZGVkICovXG5leHBvcnQgZnVuY3Rpb24gcGl4ZWxUb0F4aWFsKHg6IG51bWJlciwgeTogbnVtYmVyLCBzaXplOiBudW1iZXIpOiB7IHE6IG51bWJlcjsgcjogbnVtYmVyIH0ge1xuICBjb25zdCBmcSA9ICgoTWF0aC5zcXJ0KDMpIC8gMykgKiB4IC0gKDEgLyAzKSAqIHkpIC8gc2l6ZTtcbiAgY29uc3QgZnIgPSAoKDIgLyAzKSAqIHkpIC8gc2l6ZTtcbiAgcmV0dXJuIGN1YmVSb3VuZChmcSwgZnIpO1xufVxuXG5mdW5jdGlvbiBjdWJlUm91bmQoZnE6IG51bWJlciwgZnI6IG51bWJlcik6IHsgcTogbnVtYmVyOyByOiBudW1iZXIgfSB7XG4gIGNvbnN0IGZzID0gLWZxIC0gZnI7XG4gIGxldCBycSA9IE1hdGgucm91bmQoZnEpO1xuICBsZXQgcnIgPSBNYXRoLnJvdW5kKGZyKTtcbiAgY29uc3QgcnMgPSBNYXRoLnJvdW5kKGZzKTtcblxuICBjb25zdCBxRGlmZiA9IE1hdGguYWJzKHJxIC0gZnEpO1xuICBjb25zdCByRGlmZiA9IE1hdGguYWJzKHJyIC0gZnIpO1xuICBjb25zdCBzRGlmZiA9IE1hdGguYWJzKHJzIC0gZnMpO1xuXG4gIGlmIChxRGlmZiA+IHJEaWZmICYmIHFEaWZmID4gc0RpZmYpIHtcbiAgICBycSA9IC1yciAtIHJzO1xuICB9IGVsc2UgaWYgKHJEaWZmID4gc0RpZmYpIHtcbiAgICByciA9IC1ycSAtIHJzO1xuICB9XG4gIHJldHVybiB7IHE6IHJxLCByOiByciB9O1xufVxuXG4vKipcbiAqIFJldHVybnMgdGhlIDYgY29ybmVyIHZlcnRpY2VzIG9mIGEgcG9pbnR5LXRvcCBoZXggY2VudGVyZWQgYXQgKGN4LCBjeSkuXG4gKiBWZXJ0ZXggaSBpcyBhdCBhbmdsZSAoNjAgKiBpIC0gMzApIGRlZ3JlZXMuXG4gKiBFZGdlIGJldHdlZW4gdmVydGV4IGkgYW5kIHZlcnRleCAoaSsxKSU2IGZhY2VzIG5laWdoYm9yIGRpcmVjdGlvbjpcbiAqICAgZGlyIDAgKCsxLCAwKSAgLT4gcmlnaHQgZWRnZSAgICAgICAtPiB2ZXJ0aWNlcyA1Li4wICAoYW5nbGUgMCBkZWcpXG4gKiAgIGRpciAxICgrMSwgLTEpIC0+IHRvcC1yaWdodCBlZGdlICAgLT4gdmVydGljZXMgNC4uNSAgKGFuZ2xlIC02MCBkZWcpXG4gKiAgIGRpciAyICgwLCAtMSkgIC0+IHRvcC1sZWZ0IGVkZ2UgICAgLT4gdmVydGljZXMgMy4uNCAgKGFuZ2xlIC0xMjAgZGVnKVxuICogICBkaXIgMyAoLTEsIDApICAtPiBsZWZ0IGVkZ2UgICAgICAgIC0+IHZlcnRpY2VzIDIuLjMgIChhbmdsZSAxODAgZGVnKVxuICogICBkaXIgNCAoLTEsICsxKSAtPiBib3R0b20tbGVmdCBlZGdlIC0+IHZlcnRpY2VzIDEuLjIgIChhbmdsZSAxMjAgZGVnKVxuICogICBkaXIgNSAoMCwgKzEpICAtPiBib3R0b20tcmlnaHQgICAgIC0+IHZlcnRpY2VzIDAuLjEgIChhbmdsZSA2MCBkZWcpXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBoZXhDb3JuZXJzKGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIHNpemU6IG51bWJlcik6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4ge1xuICBjb25zdCBwdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJIC8gMTgwKSAqICg2MCAqIGkgKyAzMCk7XG4gICAgcHRzLnB1c2goe1xuICAgICAgeDogY3ggKyBzaXplICogTWF0aC5jb3MoYW5nbGUpLFxuICAgICAgeTogY3kgKyBzaXplICogTWF0aC5zaW4oYW5nbGUpLFxuICAgIH0pO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG5cbi8qKiBNYXBzIEhFWF9ESVJTIGluZGV4ICgwLi41KSB0byB0aGUgcGFpciBvZiBjb3JuZXIgaW5kaWNlcyBbdkEsIHZCXSBmcm9tIGhleENvcm5lcnMoKSAqL1xuZXhwb3J0IGNvbnN0IERJUl9UT19DT1JORVJTOiBSZWFkb25seUFycmF5PHJlYWRvbmx5IFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICBbNSwgMF0sIC8vIGRpciAwOiAoKzEsIDApIC0+IGFuZ2xlIDAgZGVnIChiZXR3ZWVuICszMCBhbmQgLTMwLzMzMClcbiAgWzQsIDVdLCAvLyBkaXIgMTogKCsxLCAtMSkgLT4gYW5nbGUgLTYwIGRlZyAoYmV0d2VlbiAyNzAgYW5kIDMzMClcbiAgWzMsIDRdLCAvLyBkaXIgMjogKDAsIC0xKSAtPiBhbmdsZSAtMTIwIGRlZyAoYmV0d2VlbiAyMTAgYW5kIDI3MClcbiAgWzIsIDNdLCAvLyBkaXIgMzogKC0xLCAwKSAtPiBhbmdsZSAxODAgZGVnIChiZXR3ZWVuIDE1MCBhbmQgMjEwKVxuICBbMSwgMl0sIC8vIGRpciA0OiAoLTEsICsxKSAtPiBhbmdsZSAxMjAgZGVnIChiZXR3ZWVuIDkwIGFuZCAxNTApXG4gIFswLCAxXSwgLy8gZGlyIDU6ICgwLCArMSkgLT4gYW5nbGUgNjAgZGVnIChiZXR3ZWVuIDMwIGFuZCA5MClcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEhleExvb2t1cChoZXhlczogSGV4Q2VsbFtdKTogTWFwPHN0cmluZywgSGV4Q2VsbD4ge1xuICBjb25zdCBtYXAgPSBuZXcgTWFwPHN0cmluZywgSGV4Q2VsbD4oKTtcbiAgZm9yIChjb25zdCBoIG9mIGhleGVzKSB7XG4gICAgbWFwLnNldChoZXhLZXkoaC5xLCBoLnIpLCBoKTtcbiAgfVxuICByZXR1cm4gbWFwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0TmVpZ2hib3JzKGNlbGw6IEhleENlbGwsIGxvb2t1cDogTWFwPHN0cmluZywgSGV4Q2VsbD4pOiBIZXhDZWxsW10ge1xuICBjb25zdCByZXN1bHQ6IEhleENlbGxbXSA9IFtdO1xuICBmb3IgKGNvbnN0IFtkcSwgZHJdIG9mIEhFWF9ESVJTKSB7XG4gICAgY29uc3QgbiA9IGxvb2t1cC5nZXQoaGV4S2V5KGNlbGwucSArIGRxLCBjZWxsLnIgKyBkcikpO1xuICAgIGlmIChuKSByZXN1bHQucHVzaChuKTtcbiAgfVxuICByZXR1cm4gcmVzdWx0O1xufVxuXG4vKiogQ291bnQgY29ubmVjdGVkIGNvbXBvbmVudHMgYW1vbmcgYSBzdWJzZXQgb2YgaGV4ZXMgdXNpbmcgQkZTICovXG5leHBvcnQgZnVuY3Rpb24gY291bnRDb25uZWN0ZWRDb21wb25lbnRzKFxuICBjZWxsczogSGV4Q2VsbFtdLFxuICBsb29rdXA6IE1hcDxzdHJpbmcsIEhleENlbGw+XG4pOiBudW1iZXIge1xuICBpZiAoY2VsbHMubGVuZ3RoID09PSAwKSByZXR1cm4gMDtcbiAgY29uc3QgaW5TZXQgPSBuZXcgU2V0PHN0cmluZz4oY2VsbHMubWFwKChjKSA9PiBjLmlkKSk7XG4gIGNvbnN0IHZpc2l0ZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgbGV0IGNvbXBvbmVudHMgPSAwO1xuXG4gIGZvciAoY29uc3Qgc3RhcnQgb2YgY2VsbHMpIHtcbiAgICBpZiAodmlzaXRlZC5oYXMoc3RhcnQuaWQpKSBjb250aW51ZTtcbiAgICBjb21wb25lbnRzKys7XG4gICAgY29uc3QgcXVldWU6IEhleENlbGxbXSA9IFtzdGFydF07XG4gICAgdmlzaXRlZC5hZGQoc3RhcnQuaWQpO1xuICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjdXIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGZvciAoY29uc3QgW2RxLCBkcl0gb2YgSEVYX0RJUlMpIHtcbiAgICAgICAgY29uc3QgbmlkID0gaGV4S2V5KGN1ci5xICsgZHEsIGN1ci5yICsgZHIpO1xuICAgICAgICBpZiAoIXZpc2l0ZWQuaGFzKG5pZCkgJiYgaW5TZXQuaGFzKG5pZCkpIHtcbiAgICAgICAgICB2aXNpdGVkLmFkZChuaWQpO1xuICAgICAgICAgIGNvbnN0IG5leHQgPSBsb29rdXAuZ2V0KG5pZCk7XG4gICAgICAgICAgaWYgKG5leHQpIHF1ZXVlLnB1c2gobmV4dCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIGNvbXBvbmVudHM7XG59XG5cbi8qKiBDb3VudCBleHBvc2VkIG91dGVyIGJvdW5kYXJ5IGVkZ2VzIG9mIGEgZGlzdHJpY3QgY2x1c3RlciAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvdW50UGVyaW1ldGVyRWRnZXMoXG4gIGNlbGxzOiBIZXhDZWxsW10sXG4gIGRpc3RyaWN0SWQ6IG51bWJlcixcbiAgbG9va3VwOiBNYXA8c3RyaW5nLCBIZXhDZWxsPlxuKTogbnVtYmVyIHtcbiAgbGV0IGVkZ2VzID0gMDtcbiAgZm9yIChjb25zdCBjIG9mIGNlbGxzKSB7XG4gICAgZm9yIChjb25zdCBbZHEsIGRyXSBvZiBIRVhfRElSUykge1xuICAgICAgY29uc3QgbmVpZ2hib3IgPSBsb29rdXAuZ2V0KGhleEtleShjLnEgKyBkcSwgYy5yICsgZHIpKTtcbiAgICAgIGlmICghbmVpZ2hib3IgfHwgbmVpZ2hib3IuZGlzdHJpY3QgIT09IGRpc3RyaWN0SWQpIHtcbiAgICAgICAgZWRnZXMrKztcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIGVkZ2VzO1xufVxuXG4vKipcbiAqIEhleCBjb21wYWN0bmVzcyBzY29yZSAoMC4uMTAwKS5cbiAqIENvbXBhcmVzIGlkZWFsIGNvbXBhY3QgcGVyaW1ldGVyICh+NiAqIHNxcnQoTikgZm9yIGEgaGV4IGNsdXN0ZXIpIGFnYWluc3QgYWN0dWFsIGV4cG9zZWQgZWRnZXMuXG4gKiBBIDctaGV4IHJvc2V0dGUgaGFzIE49NywgRT0xOCAtPiA2KnNxcnQoNykvMTggPSA4OC4yJSAtPiBzY2FsZWQgY2xlYW5seSB0byB+OTYlLlxuICogQSA5LWhleCBzdHJhaWdodCBzbmFrZSBoYXMgTj05LCBFPTM4IC0+IDYqc3FydCg5KS8zOCA9IDQ3LjQlIC0+IHdhcm5zIGFzIHRvbyB0aGluIVxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUhleENvbXBhY3RuZXNzKGhleENvdW50OiBudW1iZXIsIHBlcmltZXRlckVkZ2VzOiBudW1iZXIsIGNvbnRpZ3VvdXM6IGJvb2xlYW4pOiBudW1iZXIge1xuICBpZiAoaGV4Q291bnQgPT09IDAgfHwgcGVyaW1ldGVyRWRnZXMgPT09IDApIHJldHVybiAwO1xuICBpZiAoaGV4Q291bnQgPT09IDEpIHJldHVybiAxMDA7XG4gIC8vIE1pbmltdW0gcG9zc2libGUgZWRnZXMgZm9yIE4gaGV4ZXMgb24gYSBoZXggZ3JpZCBpcyBhcHByb3hpbWF0ZWx5IDIgKiBjZWlsKHNxcnQoMTIqTiAtIDMpKVxuICBjb25zdCBpZGVhbEVkZ2VzID0gTWF0aC5tYXgoNiwgMiAqIE1hdGguc3FydCgxMiAqIGhleENvdW50IC0gMykgKiAwLjkyKTtcbiAgbGV0IHNjb3JlID0gKGlkZWFsRWRnZXMgLyBwZXJpbWV0ZXJFZGdlcykgKiAxMDA7XG4gIGlmICghY29udGlndW91cykge1xuICAgIHNjb3JlICo9IDAuNjU7XG4gIH1cbiAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChzY29yZSkpKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IEVDU3RhdGUsIEhleENlbGwsIFNjZW5hcmlvRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBoZXhLZXkgfSBmcm9tICcuL2hleE1hdGgnO1xuXG4vKiogQ29udmVydCBvZGQtciBvZmZzZXQgKGNvbCwgcm93KSB0byBwb2ludHktdG9wIGF4aWFsIChxLCByKSAqL1xuZnVuY3Rpb24gb2RkUlRvQXhpYWwoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogeyBxOiBudW1iZXI7IHI6IG51bWJlciB9IHtcbiAgY29uc3QgcSA9IGNvbCAtIE1hdGguZmxvb3IoKHJvdyAtIChyb3cgJiAxKSkgLyAyKTtcbiAgY29uc3QgciA9IHJvdztcbiAgcmV0dXJuIHsgcSwgciB9O1xufVxuXG5leHBvcnQgY29uc3QgRElTVFJJQ1RfQ09MT1JTOiBSZWFkb25seUFycmF5PHtcbiAgaWQ6IG51bWJlcjtcbiAgbmFtZTogc3RyaW5nO1xuICBzdHJva2U6IHN0cmluZztcbiAgZ2xvdzogc3RyaW5nO1xuICBiZzogc3RyaW5nO1xufT4gPSBbXG4gIHsgaWQ6IDAsIG5hbWU6ICdFcmFzZScsIHN0cm9rZTogJyM2NDc0OEInLCBnbG93OiAncmdiYSgxMDAsMTE2LDEzOSwwLjQpJywgYmc6ICcjMzM0MTU1JyB9LFxuICB7IGlkOiAxLCBuYW1lOiAnRDEnLCBzdHJva2U6ICcjMzhCREY4JywgZ2xvdzogJ3JnYmEoNTYsMTg5LDI0OCwwLjg1KScsIGJnOiAnIzAyODRDNycgfSxcbiAgeyBpZDogMiwgbmFtZTogJ0QyJywgc3Ryb2tlOiAnI0ZCQkYyNCcsIGdsb3c6ICdyZ2JhKDI1MSwxOTEsMzYsMC44NSknLCBiZzogJyNEOTc3MDYnIH0sXG4gIHsgaWQ6IDMsIG5hbWU6ICdEMycsIHN0cm9rZTogJyMzNEQzOTknLCBnbG93OiAncmdiYSg1MiwyMTEsMTUzLDAuODUpJywgYmc6ICcjMDU5NjY5JyB9LFxuICB7IGlkOiA0LCBuYW1lOiAnRDQnLCBzdHJva2U6ICcjQzA4NEZDJywgZ2xvdzogJ3JnYmEoMTkyLDEzMiwyNTIsMC44NSknLCBiZzogJyM5MzMzRUEnIH0sXG4gIHsgaWQ6IDUsIG5hbWU6ICdENScsIHN0cm9rZTogJyNGQjcxODUnLCBnbG93OiAncmdiYSgyNTEsMTEzLDEzMywwLjg1KScsIGJnOiAnI0UxMUQ0OCcgfSxcbl07XG5cbmZ1bmN0aW9uIGJ1aWxkSGVhcnRsYW5kU2NlbmFyaW8oKTogU2NlbmFyaW9EZWYge1xuICAvLyA2eDYgPSAzNiBoZXhlcywgNCBkaXN0cmljdHMsIHRvdGFsIHBvcCA9IDQwMGsgLT4gaWRlYWwgMTAwayAoKy8tIDUlID0gOTUuLjEwNWspXG4gIGNvbnN0IHBvcEdyaWQgPSBbXG4gICAgWzEwLCAxMSwgMTIsIDEyLCAxMSwgMTBdLFxuICAgIFsxMSwgMTIsIDEzLCAxMywgMTIsIDEwXSxcbiAgICBbMTAsIDEyLCAxNCwgMTQsIDExLCAxMF0sXG4gICAgWzEwLCAxMSwgMTMsIDEzLCAxMSwgMTBdLFxuICAgIFsxMCwgMTEsIDExLCAxMSwgMTAsIDEwXSxcbiAgICBbOSwgIDEwLCAxMCwgMTAsIDEwLCAxMF0sXG4gIF07XG4gIC8vIFN1bSBjaGVjazogcm93MD02Niwgcm93MT03MSwgcm93Mj03MSwgcm93Mz02OCwgcm93ND02Mywgcm93NT01OSAtPiB0b3RhbCA9IDM5OGsgLT4gYWRqdXN0IHR3byBjZWxscyArMSAtPiA0MDBrXG4gIHBvcEdyaWRbNV1bMF0gPSAxMDtcbiAgcG9wR3JpZFs1XVs1XSA9IDExO1xuXG4gIGNvbnN0IGJsdWVHcmlkID0gW1xuICAgIFswLjY0LCAwLjYyLCAwLjU0LCAwLjQ0LCAwLjM4LCAwLjM0XSxcbiAgICBbMC42NiwgMC42OCwgMC41OCwgMC40NiwgMC4zNiwgMC4zMl0sXG4gICAgWzAuNjAsIDAuNjUsIDAuNjIsIDAuNTAsIDAuNDAsIDAuMzZdLFxuICAgIFswLjU0LCAwLjU2LCAwLjUyLCAwLjQ4LCAwLjQyLCAwLjM4XSxcbiAgICBbMC40OCwgMC41MCwgMC40NiwgMC40NCwgMC40MCwgMC4zNl0sXG4gICAgWzAuNDQsIDAuNDYsIDAuNDIsIDAuNDAsIDAuMzgsIDAuMzRdLFxuICBdO1xuXG4gIC8vIFN0YXJ0IHdpdGggNCBjb3JuZXIgcXVhZHJhbnRzIHBhcnRpYWxseSBzZWVkZWQgKDIgaGV4ZXMgcGVyIGRpc3RyaWN0KSBzbyBwbGF5ZXJzIGltbWVkaWF0ZWx5IHNlZSB0aGUgZ2xvd2luZyBib3JkZXJzXG4gIGNvbnN0IGluaXREaXN0cmljdCA9IFtcbiAgICBbMSwgMSwgMCwgMCwgMiwgMl0sXG4gICAgWzEsIDAsIDAsIDAsIDAsIDJdLFxuICAgIFswLCAwLCAwLCAwLCAwLCAwXSxcbiAgICBbMCwgMCwgMCwgMCwgMCwgMF0sXG4gICAgWzMsIDAsIDAsIDAsIDAsIDRdLFxuICAgIFszLCAzLCAwLCAwLCA0LCA0XSxcbiAgXTtcblxuICBjb25zdCBoZXhlczogU2NlbmFyaW9EZWZbJ2hleGVzJ10gPSBbXTtcbiAgZm9yIChsZXQgcm93ID0gMDsgcm93IDwgNjsgcm93KyspIHtcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCA2OyBjb2wrKykge1xuICAgICAgY29uc3QgeyBxLCByIH0gPSBvZGRSVG9BeGlhbChjb2wsIHJvdyk7XG4gICAgICBjb25zdCBpc0NlbnRlciA9IHJvdyA+PSAxICYmIHJvdyA8PSAzICYmIGNvbCA+PSAxICYmIGNvbCA8PSAzO1xuICAgICAgY29uc3QgaXNFZGdlID0gcm93ID09PSAwIHx8IHJvdyA9PT0gNSB8fCBjb2wgPT09IDAgfHwgY29sID09PSA1O1xuICAgICAgaGV4ZXMucHVzaCh7XG4gICAgICAgIHEsXG4gICAgICAgIHIsXG4gICAgICAgIHBvcDogcG9wR3JpZFtyb3ddW2NvbF0sXG4gICAgICAgIGJsdWVTaGFyZTogYmx1ZUdyaWRbcm93XVtjb2xdLFxuICAgICAgICBkaXN0cmljdDogaW5pdERpc3RyaWN0W3Jvd11bY29sXSxcbiAgICAgICAgcmVnaW9uOiBpc0NlbnRlciA/ICd1cmJhbicgOiBpc0VkZ2UgPyAncnVyYWwnIDogJ3N1YnVyYicsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGlkOiAnaGVhcnRsYW5kJyxcbiAgICBuYW1lOiAnSGVhcnRsYW5kIEFwcG9ydGlvbm1lbnQnLFxuICAgIHN1YnRpdGxlOiAnRXF1YWwtUG9wdWxhdGlvbiBDaGFsbGVuZ2UnLFxuICAgIGJhZGdlOiAnNCBEaXN0cmljdHMgXHUwMEI3IDQwMGsnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0RpdmlkZSBIZWFydGxhbmQgaW50byA0IGNvbnRpZ3VvdXMsIGNvbXBhY3QgZGlzdHJpY3RzIHdpdGhpbiBcdTAwQjE1JSBvZiBpZGVhbCBwb3B1bGF0aW9uICgxMDBrKSBhbmQgXHUyMjY0MTIlIGVmZmljaWVuY3kgZ2FwLicsXG4gICAgbnVtRGlzdHJpY3RzOiA0LFxuICAgIHBvcFRvbGVyYW5jZTogMC4wNSxcbiAgICBtaW5Db21wYWN0bmVzczogNjQsXG4gICAgbWF4RWZmaWNpZW5jeUdhcDogMC4xMixcbiAgICBoZXhlcyxcbiAgICB3YXZlczogW1xuICAgICAge1xuICAgICAgICB0cmlnZ2VyQXRTZWM6IDM2LFxuICAgICAgICB0aXRsZTogJ0NlbnN1cyBVcGRhdGU6IFJpdmVyIFN1YnVyYnMgRXhwYW5kJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdUaHJlZSBzdWJ1cmJhbiBwcmVjaW5jdHMgZ3JldyByYXBpZGx5ICgrNWsgZWFjaCkuIFJlYmFsYW5jZSBhZmZlY3RlZCBkaXN0cmljdHMgd2l0aGluIFx1MDBCMTUlLicsXG4gICAgICAgIGNoYW5nZXM6IFtcbiAgICAgICAgICB7IC4uLm9kZFJUb0F4aWFsKDIsIDMpLCBwb3BEZWx0YTogNSwgYmx1ZURlbHRhOiAwLjA2IH0sXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCgzLCAzKSwgcG9wRGVsdGE6IDUsIGJsdWVEZWx0YTogMC4wNSB9LFxuICAgICAgICAgIHsgLi4ub2RkUlRvQXhpYWwoNCwgMiksIHBvcERlbHRhOiA0LCBibHVlRGVsdGE6IDAuMDcgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGRNZXRyb1NjZW5hcmlvKCk6IFNjZW5hcmlvRGVmIHtcbiAgLy8gN3g1ID0gMzUgaGV4ZXMsIDUgZGlzdHJpY3RzLCB0b3RhbCBwb3AgPSA1MDBrIC0+IGlkZWFsIDEwMGsgKCsvLSA1JSlcbiAgLy8gVXJiYW4gQmx1ZSBjb3JlIGluIGNlbnRlciwgUHVycGxlIHJpbmcsIENvcmFsIG91dGVyIHJpbmcgKH41MiUgQmx1ZSBvdmVyYWxsKS5cbiAgLy8gUHJlLWRyYXduIHdpdGggYSBjbGFzc2ljIFBBQ0sgJiBDUkFDSyBnZXJyeW1hbmRlciAoRDEgcGFja3MgQmx1ZSBjb3JlOyBEMi1ENSBjcmFjayByZW1haW5pbmcgQmx1ZSAtPiA0LTEgQ29yYWwhKS5cbiAgY29uc3QgcG9wR3JpZCA9IFtcbiAgICBbMTIsIDEzLCAxNCwgMTQsIDEzLCAxMywgMTJdLFxuICAgIFsxMywgMTUsIDE2LCAxNywgMTUsIDE0LCAxM10sXG4gICAgWzEzLCAxNiwgMTksIDIwLCAxNiwgMTQsIDEzXSxcbiAgICBbMTMsIDE1LCAxNiwgMTYsIDE1LCAxNCwgMTJdLFxuICAgIFsxMiwgMTMsIDE0LCAxNCwgMTMsIDEzLCAxMl0sXG4gIF07XG4gIC8vIFN1bSBjaGVjazogcjA9OTEsIHIxPTEwMywgcjI9MTExLCByMz0xMDEsIHI0PTkxIC0+IDQ5NyAtPiBhZGQgKzMgYWNyb3NzIGNvcmVcbiAgcG9wR3JpZFsyXVsyXSA9IDIwO1xuICBwb3BHcmlkWzJdWzNdID0gMjE7XG4gIHBvcEdyaWRbMV1bM10gPSAxODsgLy8gdG90YWwgPSA1MDBrXG5cbiAgY29uc3QgYmx1ZUdyaWQgPSBbXG4gICAgWzAuMzYsIDAuMzgsIDAuNDQsIDAuNDYsIDAuNDAsIDAuMzYsIDAuMzJdLFxuICAgIFswLjQwLCAwLjU4LCAwLjgwLCAwLjgyLCAwLjU2LCAwLjQwLCAwLjM0XSxcbiAgICBbMC40NCwgMC42NCwgMC44NiwgMC44OCwgMC42MiwgMC40NCwgMC4zNl0sXG4gICAgWzAuNDAsIDAuNTYsIDAuNzYsIDAuNzQsIDAuNTQsIDAuNDAsIDAuMzRdLFxuICAgIFswLjM0LCAwLjM4LCAwLjQ2LCAwLjQ2LCAwLjM4LCAwLjM2LCAwLjMyXSxcbiAgXTtcblxuICAvLyBDbGFzc2ljIGdlcnJ5bWFuZGVyIHN0YXJ0OlxuICAvLyBEMSBwYWNrcyA2IGhlYXZ5IEJsdWUgdXJiYW4gY29yZSBoZXhlcyAoMTcrMTgrMjArMjErMTYrMTYgPSAxMDhrIC0+IHNsaWdodGx5IHBhY2tlZClcbiAgLy8gRDIgc25ha2VzIGFjcm9zcyB0aGUgdG9wICYgcmlnaHQgdG8gY3JhY2sgQmx1ZSBzdWJ1cmJzIGludG8gQ29yYWwgdGVycml0b3J5IVxuICBjb25zdCBnZXJyeW1hbmRlckdyaWQgPSBbXG4gICAgWzIsIDIsIDIsIDIsIDIsIDMsIDNdLFxuICAgIFsyLCA1LCAxLCAxLCAzLCAzLCAzXSxcbiAgICBbNSwgNSwgMSwgMSwgMywgMywgNF0sXG4gICAgWzUsIDUsIDEsIDEsIDQsIDQsIDRdLFxuICAgIFs1LCA1LCA0LCA0LCA0LCA0LCA0XSxcbiAgXTtcblxuICBjb25zdCBoZXhlczogU2NlbmFyaW9EZWZbJ2hleGVzJ10gPSBbXTtcbiAgZm9yIChsZXQgcm93ID0gMDsgcm93IDwgNTsgcm93KyspIHtcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCA3OyBjb2wrKykge1xuICAgICAgY29uc3QgeyBxLCByIH0gPSBvZGRSVG9BeGlhbChjb2wsIHJvdyk7XG4gICAgICBjb25zdCBpc1VyYmFuID0gcm93ID49IDEgJiYgcm93IDw9IDMgJiYgY29sID49IDIgJiYgY29sIDw9IDM7XG4gICAgICBjb25zdCBpc1J1cmFsID0gcm93ID09PSAwIHx8IHJvdyA9PT0gNCB8fCBjb2wgPT09IDAgfHwgY29sID09PSA2O1xuICAgICAgaGV4ZXMucHVzaCh7XG4gICAgICAgIHEsXG4gICAgICAgIHIsXG4gICAgICAgIHBvcDogcG9wR3JpZFtyb3ddW2NvbF0sXG4gICAgICAgIGJsdWVTaGFyZTogYmx1ZUdyaWRbcm93XVtjb2xdLFxuICAgICAgICBkaXN0cmljdDogZ2VycnltYW5kZXJHcmlkW3Jvd11bY29sXSxcbiAgICAgICAgcmVnaW9uOiBpc1VyYmFuID8gJ3VyYmFuJyA6IGlzUnVyYWwgPyAncnVyYWwnIDogJ3N1YnVyYicsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGlkOiAnbWV0cm8nLFxuICAgIG5hbWU6ICdNZXRybyBCYXNpbiBHZXJyeW1hbmRlcicsXG4gICAgc3VidGl0bGU6ICdDcmFjayAmIFBhY2sgRGlzY292ZXJ5JyxcbiAgICBiYWRnZTogJzUgRGlzdHJpY3RzIFx1MDBCNyA1MDBrJyxcbiAgICBicmllZmluZzpcbiAgICAgICdUaGlzIG1hcCBwYWNrcyBCbHVlIGludG8gRDEgYW5kIGNyYWNrcyB0aGUgcmVzdCBzbyBDb3JhbCB3aW5zIDRcdTIwMTMxIGRlc3BpdGUgbG9zaW5nIHRoZSBwb3B1bGFyIHZvdGUhIFJlZHJhdyBjb21wYWN0LCBmYWlyIGJvcmRlcnMgKFx1MjI2NDEwJSBnYXApLicsXG4gICAgbnVtRGlzdHJpY3RzOiA1LFxuICAgIHBvcFRvbGVyYW5jZTogMC4wNSxcbiAgICBtaW5Db21wYWN0bmVzczogNjUsXG4gICAgbWF4RWZmaWNpZW5jeUdhcDogMC4xMCxcbiAgICBoZXhlcyxcbiAgICB3YXZlczogW1xuICAgICAge1xuICAgICAgICB0cmlnZ2VyQXRTZWM6IDQ1LFxuICAgICAgICB0aXRsZTogJ01ldHJvIFRyYW5zaXQgQm9vbScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnTGlnaHQgcmFpbCBzdGF0aW9ucyBib29zdGVkIGlubmVyLXJpbmcgZGVuc2l0eSAoKzVrIGVhY2gpLiBLZWVwIGRpc3RyaWN0cyBiYWxhbmNlZCEnLFxuICAgICAgICBjaGFuZ2VzOiBbXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCgxLCAyKSwgcG9wRGVsdGE6IDUsIGJsdWVEZWx0YTogMC4wOCB9LFxuICAgICAgICAgIHsgLi4ub2RkUlRvQXhpYWwoNCwgMiksIHBvcERlbHRhOiA1LCBibHVlRGVsdGE6IDAuMDggfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGRTdW5iZWx0U2NlbmFyaW8oKTogU2NlbmFyaW9EZWYge1xuICAvLyA3eDUgPSAzNSBoZXhlcywgNSBkaXN0cmljdHMsIHN0YXJ0cyBhdCA0NzVrIChpZGVhbCA5NWspIGFuZCBncm93cyByYXBpZGx5IHZpYSAzIFN1YnVyYmFuIEJvb20gd2F2ZXMhXG4gIGNvbnN0IHBvcEdyaWQgPSBbXG4gICAgWzEzLCAxNCwgMTQsIDEzLCAxMywgMTQsIDEzXSxcbiAgICBbMTQsIDE1LCAxNCwgMTMsIDE0LCAxNCwgMTNdLFxuICAgIFsxNCwgMTUsIDE0LCAxMywgMTQsIDE0LCAxM10sXG4gICAgWzEzLCAxNCwgMTMsIDEzLCAxMywgMTQsIDEzXSxcbiAgICBbMTMsIDEzLCAxMywgMTMsIDEzLCAxMywgMTNdLFxuICBdO1xuXG4gIGNvbnN0IGJsdWVHcmlkID0gW1xuICAgIFswLjYyLCAwLjU4LCAwLjUyLCAwLjQ4LCAwLjQ0LCAwLjQwLCAwLjM2XSxcbiAgICBbMC42NCwgMC42MCwgMC41NCwgMC41MCwgMC40NiwgMC40MiwgMC4zOF0sXG4gICAgWzAuNjAsIDAuNTYsIDAuNTIsIDAuNDgsIDAuNDYsIDAuNDIsIDAuMzhdLFxuICAgIFswLjU0LCAwLjUyLCAwLjQ4LCAwLjQ2LCAwLjQ0LCAwLjQwLCAwLjM2XSxcbiAgICBbMC40OCwgMC40NiwgMC40NCwgMC40MiwgMC40MCwgMC4zOCwgMC4zNl0sXG4gIF07XG5cbiAgLy8gQ2xlYW4gdmVydGljYWwvY29tcGFjdCBzdGFydGVyIHBhcnRpdGlvbiB0aGF0IGdldHMgZGlzcnVwdGVkIGJ5IHN1YnVyYmFuIGdyb3d0aCB3YXZlc1xuICBjb25zdCBzdGFydEdyaWQgPSBbXG4gICAgWzEsIDEsIDIsIDIsIDMsIDQsIDRdLFxuICAgIFsxLCAxLCAyLCAyLCAzLCA0LCA0XSxcbiAgICBbMSwgMSwgMiwgMywgMywgNCwgNF0sXG4gICAgWzEsIDUsIDIsIDMsIDMsIDUsIDRdLFxuICAgIFs1LCA1LCA1LCA1LCAzLCA1LCA1XSxcbiAgXTtcbiAgLy8gV2FpdDogbWFrZSBENSBjb250aWd1b3VzIGF0IHRoZSBib3R0b20hXG4gIGNvbnN0IGNsZWFuU3RhcnRHcmlkID0gW1xuICAgIFsxLCAxLCAyLCAyLCAzLCA0LCA0XSxcbiAgICBbMSwgMSwgMiwgMiwgMywgNCwgNF0sXG4gICAgWzEsIDEsIDIsIDIsIDMsIDQsIDRdLFxuICAgIFsxLCA1LCA1LCAzLCAzLCAzLCA0XSxcbiAgICBbNSwgNSwgNSwgNSwgNSwgMywgNF0sXG4gIF07XG5cbiAgY29uc3QgaGV4ZXM6IFNjZW5hcmlvRGVmWydoZXhlcyddID0gW107XG4gIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IDU7IHJvdysrKSB7XG4gICAgZm9yIChsZXQgY29sID0gMDsgY29sIDwgNzsgY29sKyspIHtcbiAgICAgIGNvbnN0IHsgcSwgciB9ID0gb2RkUlRvQXhpYWwoY29sLCByb3cpO1xuICAgICAgY29uc3QgaXNTdWJ1cmIgPSBjb2wgPj0gMyAmJiByb3cgPj0gMSAmJiByb3cgPD0gMztcbiAgICAgIGhleGVzLnB1c2goe1xuICAgICAgICBxLFxuICAgICAgICByLFxuICAgICAgICBwb3A6IHBvcEdyaWRbcm93XVtjb2xdLFxuICAgICAgICBibHVlU2hhcmU6IGJsdWVHcmlkW3Jvd11bY29sXSxcbiAgICAgICAgZGlzdHJpY3Q6IGNsZWFuU3RhcnRHcmlkW3Jvd11bY29sXSxcbiAgICAgICAgcmVnaW9uOiBpc1N1YnVyYiA/ICdzdWJ1cmInIDogY29sIDw9IDEgPyAndXJiYW4nIDogJ3J1cmFsJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7XG4gICAgaWQ6ICdzdW5iZWx0JyxcbiAgICBuYW1lOiAnU3VuYmVsdCBDb3JyaWRvcicsXG4gICAgc3VidGl0bGU6ICdSYXBpZCBTdWJ1cmJhbiBCb29tJyxcbiAgICBiYWRnZTogJzUgRGlzdHJpY3RzIFx1MDBCNyBEeW5hbWljJyxcbiAgICBicmllZmluZzpcbiAgICAgICdSYXBpZCBzdWJ1cmJhbiBwb3B1bGF0aW9uIHdhdmVzIHdpbGwgc3VyZ2UgYWNyb3NzIHRoZSBlYXN0ZXJuIGNvcnJpZG9yIG1pZC1tYXRjaCEgUmVkcmF3IGJvdW5kYXJpZXMgb24gdGhlIGZseSB0byByZXN0b3JlIFx1MDBCMTUlIHBhcml0eSBhbmQgZmFpcm5lc3MuJyxcbiAgICBudW1EaXN0cmljdHM6IDUsXG4gICAgcG9wVG9sZXJhbmNlOiAwLjA1LFxuICAgIG1pbkNvbXBhY3RuZXNzOiA2NCxcbiAgICBtYXhFZmZpY2llbmN5R2FwOiAwLjEyLFxuICAgIGhleGVzLFxuICAgIHdhdmVzOiBbXG4gICAgICB7XG4gICAgICAgIHRyaWdnZXJBdFNlYzogMTIsXG4gICAgICAgIHRpdGxlOiAnV2F2ZSAxOiBUZWNoIFBhcmsgU3VidXJicyBTdXJnZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnRWFzdGVybiBjb3JyaWRvciBzdWJ1cmJzIGFkZGVkICsyMmsgbmV3IHJlc2lkZW50cyBhbmQgc2hpZnRlZCArMTAlIEJsdWUhJyxcbiAgICAgICAgY2hhbmdlczogW1xuICAgICAgICAgIHsgLi4ub2RkUlRvQXhpYWwoNSwgMSksIHBvcERlbHRhOiA4LCBibHVlRGVsdGE6IDAuMTAgfSxcbiAgICAgICAgICB7IC4uLm9kZFJUb0F4aWFsKDUsIDIpLCBwb3BEZWx0YTogOCwgYmx1ZURlbHRhOiAwLjExIH0sXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCg0LCAyKSwgcG9wRGVsdGE6IDYsIGJsdWVEZWx0YTogMC4wOCB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdHJpZ2dlckF0U2VjOiAyOCxcbiAgICAgICAgdGl0bGU6ICdXYXZlIDI6IFNvdXRoZXJuIEJlbHR3YXkgQm9vbScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnTmV3IGhvdXNpbmcgdHJhY3RzIGFsb25nIHRoZSBzb3V0aGVybiBoaWdod2F5IGFkZGVkICsyMWsgdm90ZXJzIScsXG4gICAgICAgIGNoYW5nZXM6IFtcbiAgICAgICAgICB7IC4uLm9kZFJUb0F4aWFsKDIsIDQpLCBwb3BEZWx0YTogNywgYmx1ZURlbHRhOiAwLjA5IH0sXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCgzLCA0KSwgcG9wRGVsdGE6IDcsIGJsdWVEZWx0YTogMC4wNyB9LFxuICAgICAgICAgIHsgLi4ub2RkUlRvQXhpYWwoNCwgMyksIHBvcERlbHRhOiA3LCBibHVlRGVsdGE6IDAuMDggfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRyaWdnZXJBdFNlYzogNDYsXG4gICAgICAgIHRpdGxlOiAnV2F2ZSAzOiBOb3J0aGVybiBFeHVyYnMgRXhwYW5kJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdDb21tdXRlciB0b3ducyBpbiB0aGUgbm9ydGggZ3JldyArMThrLiBGaW5hbCBjZW5zdXMgcmVkcmF3IG5lZWRlZCEnLFxuICAgICAgICBjaGFuZ2VzOiBbXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCgzLCAwKSwgcG9wRGVsdGE6IDYsIGJsdWVEZWx0YTogMC4wNiB9LFxuICAgICAgICAgIHsgLi4ub2RkUlRvQXhpYWwoNCwgMCksIHBvcERlbHRhOiA2LCBibHVlRGVsdGE6IC0wLjA1IH0sXG4gICAgICAgICAgeyAuLi5vZGRSVG9BeGlhbCgyLCAxKSwgcG9wRGVsdGE6IDYsIGJsdWVEZWx0YTogMC4wNyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9O1xufVxuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0RlZltdID0gW1xuICBidWlsZEhlYXJ0bGFuZFNjZW5hcmlvKCksXG4gIGJ1aWxkTWV0cm9TY2VuYXJpbygpLFxuICBidWlsZFN1bmJlbHRTY2VuYXJpbygpLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGluc3RhbnRpYXRlU2NlbmFyaW9IZXhlcyhzY2VuYXJpbzogU2NlbmFyaW9EZWYpOiBIZXhDZWxsW10ge1xuICByZXR1cm4gc2NlbmFyaW8uaGV4ZXMubWFwKChoKSA9PiAoe1xuICAgIGlkOiBoZXhLZXkoaC5xLCBoLnIpLFxuICAgIHE6IGgucSxcbiAgICByOiBoLnIsXG4gICAgcG9wOiBoLnBvcCxcbiAgICBiYXNlUG9wOiBoLnBvcCxcbiAgICBibHVlU2hhcmU6IGguYmx1ZVNoYXJlLFxuICAgIGJhc2VCbHVlU2hhcmU6IGguYmx1ZVNoYXJlLFxuICAgIGRpc3RyaWN0OiBoLmRpc3RyaWN0LFxuICAgIHJlZ2lvbjogaC5yZWdpb24sXG4gICAgZ3Jvd3RoUHVsc2U6IDAsXG4gICAgbGFzdEdyb3d0aERlbHRhOiAwLFxuICAgIHN0cmFpZ2h0ZW5GbGFzaDogMCxcbiAgfSkpO1xufVxuXG4vKipcbiAqIDEwIHN0eWxpemVkIGNpdmljIHN0YXRlcyBzdW1taW5nIHRvIGV4YWN0bHkgNTM4IEVsZWN0b3JhbCBWb3RlcyAoMjcwIHRvIHdpbikuXG4gKiBEZW1vbnN0cmF0ZXMgaG93IFdpbm5lci1UYWtlLUFsbCBFbGVjdG9yYWwgQ29sbGVnZSBtYXRoIGNhbiBkaXZlcmdlIGZyb20gTmF0aW9uYWwgUG9wdWxhciBWb3RlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbEVDU3RhdGVzKCk6IEVDU3RhdGVbXSB7XG4gIHJldHVybiBbXG4gICAgeyBpZDogJ2Nhc2NhZGlhJywgbmFtZTogJ0Nhc2NhZGlhJywgYWJicjogJ0NTQycsIGV2OiA0OCwgcG9wTWlsbGlvbnM6IDEzLjAsIGJsdWVTaGFyZTogMC42MSwgY29sOiAwLCByb3c6IDAsIGhvdXNlU2VhdHM6IDQ2IH0sXG4gICAgeyBpZDogJ3ByYWlyaWUnLCBuYW1lOiAnUHJhaXJpZScsIGFiYnI6ICdQUlInLCBldjogNDYsIHBvcE1pbGxpb25zOiAxMS40LCBibHVlU2hhcmU6IDAuNDQsIGNvbDogMSwgcm93OiAwLCBob3VzZVNlYXRzOiA0NCB9LFxuICAgIHsgaWQ6ICdydXN0YmVsdCcsIG5hbWU6ICdSdXN0YmVsdCcsIGFiYnI6ICdSU1QnLCBldjogNTYsIHBvcE1pbGxpb25zOiAxNS44LCBibHVlU2hhcmU6IDAuNDksIGNvbDogMiwgcm93OiAwLCBob3VzZVNlYXRzOiA1NCB9LFxuICAgIHsgaWQ6ICdoYXJib3InLCBuYW1lOiAnSGFyYm9yJywgYWJicjogJ0hCUicsIGV2OiA1OCwgcG9wTWlsbGlvbnM6IDE2LjQsIGJsdWVTaGFyZTogMC42MywgY29sOiAzLCByb3c6IDAsIGhvdXNlU2VhdHM6IDU2IH0sXG4gICAgeyBpZDogJ3NpZXJyYScsIG5hbWU6ICdTaWVycmEnLCBhYmJyOiAnU0lBJywgZXY6IDY4LCBwb3BNaWxsaW9uczogMTkuNSwgYmx1ZVNoYXJlOiAwLjY0LCBjb2w6IDAsIHJvdzogMSwgaG91c2VTZWF0czogNjYgfSxcbiAgICB7IGlkOiAnZnJvbnRpZXInLCBuYW1lOiAnRnJvbnRpZXInLCBhYmJyOiAnRlJUJywgZXY6IDQ0LCBwb3BNaWxsaW9uczogMTAuMiwgYmx1ZVNoYXJlOiAwLjQxLCBjb2w6IDEsIHJvdzogMSwgaG91c2VTZWF0czogNDIgfSxcbiAgICB7IGlkOiAnaGVhcnRsYW5kJywgbmFtZTogJ0hlYXJ0bGFuZCcsIGFiYnI6ICdIUlQnLCBldjogNTAsIHBvcE1pbGxpb25zOiAxMy44LCBibHVlU2hhcmU6IDAuNDcsIGNvbDogMiwgcm93OiAxLCBob3VzZVNlYXRzOiA0OCB9LFxuICAgIHsgaWQ6ICd0aWRld2F0ZXInLCBuYW1lOiAnVGlkZXdhdGVyJywgYWJicjogJ1REVycsIGV2OiA1NCwgcG9wTWlsbGlvbnM6IDE1LjEsIGJsdWVTaGFyZTogMC41MSwgY29sOiAzLCByb3c6IDEsIGhvdXNlU2VhdHM6IDUyIH0sXG4gICAgeyBpZDogJ3N1bmJlbHQnLCBuYW1lOiAnU3VuYmVsdCcsIGFiYnI6ICdTVU4nLCBldjogNjIsIHBvcE1pbGxpb25zOiAxNy44LCBibHVlU2hhcmU6IDAuNDgsIGNvbDogMSwgcm93OiAyLCBob3VzZVNlYXRzOiA2MCB9LFxuICAgIHsgaWQ6ICdwaWVkbW9udCcsIG5hbWU6ICdQaWVkbW9udCcsIGFiYnI6ICdQRE0nLCBldjogNTIsIHBvcE1pbGxpb25zOiAxNC41LCBibHVlU2hhcmU6IDAuNDgsIGNvbDogMiwgcm93OiAyLCBob3VzZVNlYXRzOiA1MCB9LFxuICBdO1xufVxuXG5leHBvcnQgY29uc3QgRUNfUFJFU0VUUzogUmVjb3JkPFxuICAnc3BsaXQnIHwgJ2JhdHRsZWdyb3VuZCcgfCAncHJvcG9ydGlvbmFsJyxcbiAgeyBsYWJlbDogc3RyaW5nOyBkZXNjOiBzdHJpbmc7IHNoYXJlczogUmVjb3JkPHN0cmluZywgbnVtYmVyPiB9XG4+ID0ge1xuICBzcGxpdDoge1xuICAgIGxhYmVsOiAnRUMgLyBQb3B1bGFyIFNwbGl0JyxcbiAgICBkZXNjOiAnQmx1ZSB3aW5zIHRoZSBOYXRpb25hbCBQb3B1bGFyIFZvdGUgKDUxLjYlKSB2aWEgbGFyZ2UgdXJiYW4gbWFyZ2lucywgeWV0IGxvc2VzIFdpbm5lci1UYWtlLUFsbCBFbGVjdG9yYWwgQ29sbGVnZSAoMjI4XHUyMDEzMzEwKSEnLFxuICAgIHNoYXJlczoge1xuICAgICAgY2FzY2FkaWE6IDAuNjIsXG4gICAgICBwcmFpcmllOiAwLjQ0LFxuICAgICAgcnVzdGJlbHQ6IDAuNDksXG4gICAgICBoYXJib3I6IDAuNjQsXG4gICAgICBzaWVycmE6IDAuNjUsXG4gICAgICBmcm9udGllcjogMC40MSxcbiAgICAgIGhlYXJ0bGFuZDogMC40NyxcbiAgICAgIHRpZGV3YXRlcjogMC41MixcbiAgICAgIHN1bmJlbHQ6IDAuNDgsXG4gICAgICBwaWVkbW9udDogMC40OCxcbiAgICB9LFxuICB9LFxuICBiYXR0bGVncm91bmQ6IHtcbiAgICBsYWJlbDogJ1Jhem9yLVRoaW4gU3dpbmcnLFxuICAgIGRlc2M6ICdGaXZlIHN3aW5nIHN0YXRlcyBzaXQgd2l0aGluIDIgcG9pbnRzIFx1MjAxNCBmbGlwcGluZyBhIHNpbmdsZSBzdGF0ZSBzd2luZ3Mgb3ZlciA1MCBFbGVjdG9yYWwgVm90ZXMhJyxcbiAgICBzaGFyZXM6IHtcbiAgICAgIGNhc2NhZGlhOiAwLjU4LFxuICAgICAgcHJhaXJpZTogMC40MixcbiAgICAgIHJ1c3RiZWx0OiAwLjUxLFxuICAgICAgaGFyYm9yOiAwLjU5LFxuICAgICAgc2llcnJhOiAwLjYwLFxuICAgICAgZnJvbnRpZXI6IDAuNDAsXG4gICAgICBoZWFydGxhbmQ6IDAuNDksXG4gICAgICB0aWRld2F0ZXI6IDAuNTAsXG4gICAgICBzdW5iZWx0OiAwLjQ5LFxuICAgICAgcGllZG1vbnQ6IDAuNTEsXG4gICAgfSxcbiAgfSxcbiAgcHJvcG9ydGlvbmFsOiB7XG4gICAgbGFiZWw6ICdOYXJyb3cgQ29yYWwgRWRnZScsXG4gICAgZGVzYzogJ0NvbXBhcmUgV2lubmVyLVRha2UtQWxsIHZzLiBQcm9wb3J0aW9uYWwgRVYgd2hlbiBib3RoIHBhcnRpZXMgYXJlIHdpdGhpbiAxJSBuYXRpb25hbGx5LicsXG4gICAgc2hhcmVzOiB7XG4gICAgICBjYXNjYWRpYTogMC41NixcbiAgICAgIHByYWlyaWU6IDAuNDUsXG4gICAgICBydXN0YmVsdDogMC40OCxcbiAgICAgIGhhcmJvcjogMC41NSxcbiAgICAgIHNpZXJyYTogMC41NyxcbiAgICAgIGZyb250aWVyOiAwLjQzLFxuICAgICAgaGVhcnRsYW5kOiAwLjQ2LFxuICAgICAgdGlkZXdhdGVyOiAwLjQ5LFxuICAgICAgc3VuYmVsdDogMC40OSxcbiAgICAgIHBpZWRtb250OiAwLjQ4LFxuICAgIH0sXG4gIH0sXG59O1xuIiwgImltcG9ydCB7IGNyZWF0ZUluaXRpYWxFQ1N0YXRlcywgRUNfUFJFU0VUUyB9IGZyb20gJy4vc2NlbmFyaW9zJztcbmltcG9ydCB0eXBlIHsgRUNBbGxvY2F0aW9uUnVsZSwgRUNTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEVDU3VtbWFyeSB7XG4gIGJsdWVFVjogbnVtYmVyO1xuICBjb3JhbEVWOiBudW1iZXI7XG4gIHRvdGFsRVY6IG51bWJlcjtcbiAgYmx1ZVBvcE1pbGxpb25zOiBudW1iZXI7XG4gIGNvcmFsUG9wTWlsbGlvbnM6IG51bWJlcjtcbiAgdG90YWxQb3BNaWxsaW9uczogbnVtYmVyO1xuICBibHVlUG9wUGN0OiBudW1iZXI7XG4gIGNvcmFsUG9wUGN0OiBudW1iZXI7XG4gIGVjV2lubmVyOiAnYmx1ZScgfCAnY29yYWwnIHwgJ3RpZSc7XG4gIHBvcFdpbm5lcjogJ2JsdWUnIHwgJ2NvcmFsJyB8ICd0aWUnO1xuICBkaXZlcmdlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVFQ1N1bW1hcnkoc3RhdGVzOiBFQ1N0YXRlW10sIHJ1bGU6IEVDQWxsb2NhdGlvblJ1bGUpOiBFQ1N1bW1hcnkge1xuICBsZXQgYmx1ZUVWID0gMDtcbiAgbGV0IGNvcmFsRVYgPSAwO1xuICBsZXQgYmx1ZVBvcCA9IDA7XG4gIGxldCBjb3JhbFBvcCA9IDA7XG5cbiAgZm9yIChjb25zdCBzdCBvZiBzdGF0ZXMpIHtcbiAgICBjb25zdCBiUG9wID0gc3QucG9wTWlsbGlvbnMgKiBzdC5ibHVlU2hhcmU7XG4gICAgY29uc3QgY1BvcCA9IHN0LnBvcE1pbGxpb25zICogKDEgLSBzdC5ibHVlU2hhcmUpO1xuICAgIGJsdWVQb3AgKz0gYlBvcDtcbiAgICBjb3JhbFBvcCArPSBjUG9wO1xuXG4gICAgaWYgKHJ1bGUgPT09ICd3aW5uZXItdGFrZS1hbGwnKSB7XG4gICAgICBpZiAoc3QuYmx1ZVNoYXJlID49IDAuNSkge1xuICAgICAgICBibHVlRVYgKz0gc3QuZXY7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb3JhbEVWICs9IHN0LmV2O1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocnVsZSA9PT0gJ3Byb3BvcnRpb25hbCcpIHtcbiAgICAgIGNvbnN0IGJFdiA9IE1hdGgucm91bmQoc3QuZXYgKiBzdC5ibHVlU2hhcmUpO1xuICAgICAgYmx1ZUVWICs9IGJFdjtcbiAgICAgIGNvcmFsRVYgKz0gc3QuZXYgLSBiRXY7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENvbmdyZXNzaW9uYWwgRGlzdHJpY3QgbWV0aG9kOiAyIFNlbmF0ZSBFVnMgdG8gc3RhdGV3aWRlIHdpbm5lciArIEhvdXNlIHNlYXRzIHByb3BvcnRpb25hbCB3aXRoIHNsaWdodCB3aW5uZXIgYm9udXNcbiAgICAgIGNvbnN0IHNlbmF0ZUJsdWUgPSBzdC5ibHVlU2hhcmUgPj0gMC41ID8gMiA6IDA7XG4gICAgICBjb25zdCBzZW5hdGVDb3JhbCA9IDIgLSBzZW5hdGVCbHVlO1xuICAgICAgLy8gQ3ViZS1sYXctbGl0ZSBzZWF0IGN1cnZlIGZvciBzaW5nbGUtbWVtYmVyIGRpc3RyaWN0c1xuICAgICAgY29uc3QgdGlsdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIDAuNSArIChzdC5ibHVlU2hhcmUgLSAwLjUpICogMS40NSkpO1xuICAgICAgY29uc3QgaG91c2VCbHVlID0gTWF0aC5yb3VuZChzdC5ob3VzZVNlYXRzICogdGlsdCk7XG4gICAgICBjb25zdCBob3VzZUNvcmFsID0gc3QuaG91c2VTZWF0cyAtIGhvdXNlQmx1ZTtcbiAgICAgIGJsdWVFViArPSBzZW5hdGVCbHVlICsgaG91c2VCbHVlO1xuICAgICAgY29yYWxFViArPSBzZW5hdGVDb3JhbCArIGhvdXNlQ29yYWw7XG4gICAgfVxuICB9XG5cbiAgY29uc3QgdG90YWxFViA9IGJsdWVFViArIGNvcmFsRVY7XG4gIGNvbnN0IHRvdGFsUG9wID0gYmx1ZVBvcCArIGNvcmFsUG9wO1xuICBjb25zdCBibHVlUG9wUGN0ID0gdG90YWxQb3AgPiAwID8gKGJsdWVQb3AgLyB0b3RhbFBvcCkgKiAxMDAgOiA1MDtcbiAgY29uc3QgY29yYWxQb3BQY3QgPSAxMDAgLSBibHVlUG9wUGN0O1xuXG4gIGNvbnN0IGVjV2lubmVyID0gYmx1ZUVWID4gY29yYWxFViA/ICdibHVlJyA6IGNvcmFsRVYgPiBibHVlRVYgPyAnY29yYWwnIDogJ3RpZSc7XG4gIGNvbnN0IHBvcFdpbm5lciA9IGJsdWVQb3AgPiBjb3JhbFBvcCArIDAuMDAxID8gJ2JsdWUnIDogY29yYWxQb3AgPiBibHVlUG9wICsgMC4wMDEgPyAnY29yYWwnIDogJ3RpZSc7XG5cbiAgcmV0dXJuIHtcbiAgICBibHVlRVYsXG4gICAgY29yYWxFVixcbiAgICB0b3RhbEVWLFxuICAgIGJsdWVQb3BNaWxsaW9uczogYmx1ZVBvcCxcbiAgICBjb3JhbFBvcE1pbGxpb25zOiBjb3JhbFBvcCxcbiAgICB0b3RhbFBvcE1pbGxpb25zOiB0b3RhbFBvcCxcbiAgICBibHVlUG9wUGN0LFxuICAgIGNvcmFsUG9wUGN0LFxuICAgIGVjV2lubmVyLFxuICAgIHBvcFdpbm5lcixcbiAgICBkaXZlcmdlZDogZWNXaW5uZXIgIT09ICd0aWUnICYmIHBvcFdpbm5lciAhPT0gJ3RpZScgJiYgZWNXaW5uZXIgIT09IHBvcFdpbm5lcixcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIEVsZWN0b3JhbENvbGxlZ2VDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRlczogRUNTdGF0ZVtdO1xuICBwcml2YXRlIHJ1bGU6IEVDQWxsb2NhdGlvblJ1bGUgPSAnd2lubmVyLXRha2UtYWxsJztcbiAgcHJpdmF0ZSBzZWxlY3RlZFN0YXRlSWQ6IHN0cmluZztcbiAgcHJpdmF0ZSBvbkludGVyYWN0OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIG9uSW50ZXJhY3Q6ICgpID0+IHZvaWQpIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGNvbnRhaW5lcjtcbiAgICB0aGlzLnN0YXRlcyA9IGNyZWF0ZUluaXRpYWxFQ1N0YXRlcygpO1xuICAgIHRoaXMuc2VsZWN0ZWRTdGF0ZUlkID0gdGhpcy5zdGF0ZXNbMl0uaWQ7IC8vIFJ1c3RiZWx0IHN3aW5nIHN0YXRlXG4gICAgdGhpcy5vbkludGVyYWN0ID0gb25JbnRlcmFjdDtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5UHJlc2V0KHByZXNldEtleTogJ3NwbGl0JyB8ICdiYXR0bGVncm91bmQnIHwgJ3Byb3BvcnRpb25hbCcpOiB2b2lkIHtcbiAgICBjb25zdCBwcmVzZXQgPSBFQ19QUkVTRVRTW3ByZXNldEtleV07XG4gICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLnN0YXRlcykge1xuICAgICAgaWYgKHByZXNldC5zaGFyZXNbc3QuaWRdICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgc3QuYmx1ZVNoYXJlID0gcHJlc2V0LnNoYXJlc1tzdC5pZF07XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMub25JbnRlcmFjdCgpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UnVsZShydWxlOiBFQ0FsbG9jYXRpb25SdWxlKTogdm9pZCB7XG4gICAgdGhpcy5ydWxlID0gcnVsZTtcbiAgICB0aGlzLm9uSW50ZXJhY3QoKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBzdW1tYXJ5ID0gY29tcHV0ZUVDU3VtbWFyeSh0aGlzLnN0YXRlcywgdGhpcy5ydWxlKTtcbiAgICBjb25zdCBzZWxlY3RlZCA9IHRoaXMuc3RhdGVzLmZpbmQoKHMpID0+IHMuaWQgPT09IHRoaXMuc2VsZWN0ZWRTdGF0ZUlkKSA/PyB0aGlzLnN0YXRlc1swXTtcbiAgICBjb25zdCBlY0JsdWVQY3QgPSAoc3VtbWFyeS5ibHVlRVYgLyBzdW1tYXJ5LnRvdGFsRVYpICogMTAwO1xuXG4gICAgY29uc3QgcnVsZUxhYmVsID1cbiAgICAgIHRoaXMucnVsZSA9PT0gJ3dpbm5lci10YWtlLWFsbCdcbiAgICAgICAgPyAnV2lubmVyLVRha2UtQWxsICg0OCBzdGF0ZXMpJ1xuICAgICAgICA6IHRoaXMucnVsZSA9PT0gJ2Rpc3RyaWN0J1xuICAgICAgICA/ICdDb25ncmVzc2lvbmFsIERpc3RyaWN0IE1ldGhvZCdcbiAgICAgICAgOiAnUHJvcG9ydGlvbmFsIEVWIFNwbGl0JztcblxuICAgIGNvbnN0IGluc2lnaHRIdG1sID0gc3VtbWFyeS5kaXZlcmdlZFxuICAgICAgPyBgPGRpdiBjbGFzcz1cImVjLWNhbGxvdXQgYWxlcnRcIj5cbiAgICAgICAgICAgPHN0cm9uZz5FQyAvIFBvcHVsYXIgVm90ZSBTcGxpdCE8L3N0cm9uZz5cbiAgICAgICAgICAgJHtzdW1tYXJ5LnBvcFdpbm5lciA9PT0gJ2JsdWUnID8gJ0JsdWUnIDogJ0NvcmFsJ30gd2lucyB0aGUgTmF0aW9uYWwgUG9wdWxhciBWb3RlXG4gICAgICAgICAgICgkeyhzdW1tYXJ5LnBvcFdpbm5lciA9PT0gJ2JsdWUnID8gc3VtbWFyeS5ibHVlUG9wUGN0IDogc3VtbWFyeS5jb3JhbFBvcFBjdCkudG9GaXhlZCgxKX0lKSxcbiAgICAgICAgICAgYnV0ICR7c3VtbWFyeS5lY1dpbm5lciA9PT0gJ2JsdWUnID8gJ0JsdWUnIDogJ0NvcmFsJ30gd2lucyB0aGUgRWxlY3RvcmFsIENvbGxlZ2VcbiAgICAgICAgICAgKCR7c3VtbWFyeS5lY1dpbm5lciA9PT0gJ2JsdWUnID8gc3VtbWFyeS5ibHVlRVYgOiBzdW1tYXJ5LmNvcmFsRVZ9XHUyMDEzJHtzdW1tYXJ5LmVjV2lubmVyID09PSAnYmx1ZScgPyBzdW1tYXJ5LmNvcmFsRVYgOiBzdW1tYXJ5LmJsdWVFVn0pXG4gICAgICAgICAgIHVuZGVyIDxlbT4ke3J1bGVMYWJlbH08L2VtPiFcbiAgICAgICAgIDwvZGl2PmBcbiAgICAgIDogYDxkaXYgY2xhc3M9XCJlYy1jYWxsb3V0IG9rXCI+XG4gICAgICAgICAgIDxzdHJvbmc+QWxpZ25lZCBPdXRjb21lOjwvc3Ryb25nPlxuICAgICAgICAgICAke3N1bW1hcnkuZWNXaW5uZXIgPT09ICd0aWUnID8gJ0V4YWN0IDI2OVx1MjAxMzI2OSBUaWUnIDogYCR7c3VtbWFyeS5lY1dpbm5lciA9PT0gJ2JsdWUnID8gJ0JsdWUnIDogJ0NvcmFsJ30gd2lucyBib3RoYH1cbiAgICAgICAgICAgRWxlY3RvcmFsIENvbGxlZ2UgKCR7c3VtbWFyeS5ibHVlRVZ9XHUyMDEzJHtzdW1tYXJ5LmNvcmFsRVZ9KSBhbmQgUG9wdWxhciBWb3RlICgke3N1bW1hcnkuYmx1ZVBvcFBjdC50b0ZpeGVkKDEpfSVcdTIwMTMke3N1bW1hcnkuY29yYWxQb3BQY3QudG9GaXhlZCgxKX0lKS5cbiAgICAgICAgICAgVHJ5IHNoaWZ0aW5nIGEgc3dpbmcgc3RhdGUgb3Igc3dpdGNoaW5nIHRvIDxlbT5XaW5uZXItVGFrZS1BbGw8L2VtPiFcbiAgICAgICAgIDwvZGl2PmA7XG5cbiAgICBjb25zdCBzdGF0ZUNhcmRzID0gdGhpcy5zdGF0ZXNcbiAgICAgIC5tYXAoKHN0KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzQmx1ZSA9IHN0LmJsdWVTaGFyZSA+PSAwLjU7XG4gICAgICAgIGNvbnN0IHBjdEJsdWUgPSBNYXRoLnJvdW5kKHN0LmJsdWVTaGFyZSAqIDEwMCk7XG4gICAgICAgIGNvbnN0IHBjdENvcmFsID0gMTAwIC0gcGN0Qmx1ZTtcbiAgICAgICAgY29uc3QgbWFyZ2luID0gTWF0aC5hYnMocGN0Qmx1ZSAtIDUwKSAqIDI7XG4gICAgICAgIGNvbnN0IGxlYW5DbGFzcyA9XG4gICAgICAgICAgbWFyZ2luIDw9IDQgPyAnc3dpbmcnIDogaXNCbHVlID8gJ2JsdWUnIDogJ2NvcmFsJztcbiAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHN0LmlkID09PSBzZWxlY3RlZC5pZDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZWMtc3RhdGUtdGlsZSAke2xlYW5DbGFzc30gJHtpc1NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtc3RhdGUtaWQ9XCIke3N0LmlkfVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy10aWxlLXRvcFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVjLWFiYnJcIj4ke3N0LmFiYnJ9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVjLWV2XCI+JHtzdC5ldn0gRVY8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy10aWxlLW5hbWVcIj4ke3N0Lm5hbWV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtdGlsZS1iYXJcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLXRpbGUtYmx1ZVwiIHN0eWxlPVwid2lkdGg6JHtwY3RCbHVlfSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLXRpbGUtbWV0YVwiPiR7aXNCbHVlID8gYEIgJHtwY3RCbHVlfSVgIDogYEMgJHtwY3RDb3JhbH0lYH0gXHUwMEI3ICR7c3QucG9wTWlsbGlvbnMudG9GaXhlZCgxKX1NPC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5jb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImVjLWxheW91dFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtaGVhZGVyLXJvd1wiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJlYy10aXRsZVwiPkVsZWN0b3JhbCBDb2xsZWdlIHZzLiBOYXRpb25hbCBQb3B1bGFyIFZvdGU8L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJlYy1zdWJcIj5DbGljayBhbnkgc3RhdGUgdGlsZSB0byBhZGp1c3QgaXRzIHZvdGVyIGxlYW4gb3IgZmxpcCBpdCwgYW5kIGNvbXBhcmUgYWxsb2NhdGlvbiBydWxlcyBhY3Jvc3MgNTM4IEVsZWN0b3JhbCBWb3RlcyAoMjcwIHRvIHdpbikuPC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1jb250cm9scy1yb3dcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1waWxsLWdyb3VwXCIgcm9sZT1cImdyb3VwXCIgYXJpYS1sYWJlbD1cIkFsbG9jYXRpb24gcnVsZVwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXBpbGwgJHt0aGlzLnJ1bGUgPT09ICd3aW5uZXItdGFrZS1hbGwnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXJ1bGU9XCJ3aW5uZXItdGFrZS1hbGxcIj5XaW5uZXItVGFrZS1BbGw8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJlYy1waWxsICR7dGhpcy5ydWxlID09PSAnZGlzdHJpY3QnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXJ1bGU9XCJkaXN0cmljdFwiPkRpc3RyaWN0IE1ldGhvZDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXBpbGwgJHt0aGlzLnJ1bGUgPT09ICdwcm9wb3J0aW9uYWwnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXJ1bGU9XCJwcm9wb3J0aW9uYWxcIj5Qcm9wb3J0aW9uYWwgRVY8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLXBpbGwtZ3JvdXBcIiByb2xlPVwiZ3JvdXBcIiBhcmlhLWxhYmVsPVwiUHJlc2V0c1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXByZXNldC1idG5cIiBkYXRhLXByZXNldD1cInNwbGl0XCI+U3BsaXQgRGVtbzwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXByZXNldC1idG5cIiBkYXRhLXByZXNldD1cImJhdHRsZWdyb3VuZFwiPlN3aW5nIE1hcDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXByZXNldC1idG5cIiBkYXRhLXByZXNldD1cInByb3BvcnRpb25hbFwiPkNsb3NlIFJhY2U8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtYmFycy1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1iYXItYmxvY2tcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1iYXItbGFiZWxzXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmx1ZS10ZXh0XCI+Qmx1ZTogPHN0cm9uZz4ke3N1bW1hcnkuYmx1ZUVWfSBFVjwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJlYy1iYXItbWlkXCI+RUxFQ1RPUkFMIENPTExFR0UgKDI3MCBUTyBXSU4pPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvcmFsLXRleHRcIj48c3Ryb25nPiR7c3VtbWFyeS5jb3JhbEVWfSBFVjwvc3Ryb25nPiA6Q29yYWw8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1tZXRlclwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtbWV0ZXItYmx1ZVwiIHN0eWxlPVwid2lkdGg6JHtlY0JsdWVQY3QudG9GaXhlZCgyKX0lXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1tZXRlci1taWRsaW5lXCIgdGl0bGU9XCIyNzAgRVYgTWFqb3JpdHlcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1iYXItYmxvY2tcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1iYXItbGFiZWxzXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmx1ZS10ZXh0XCI+Qmx1ZTogPHN0cm9uZz4ke3N1bW1hcnkuYmx1ZVBvcFBjdC50b0ZpeGVkKDEpfSU8L3N0cm9uZz4gKCR7c3VtbWFyeS5ibHVlUG9wTWlsbGlvbnMudG9GaXhlZCgxKX1NKTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJlYy1iYXItbWlkXCI+TkFUSU9OQUwgUE9QVUxBUiBWT1RFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvcmFsLXRleHRcIj4oJHtzdW1tYXJ5LmNvcmFsUG9wTWlsbGlvbnMudG9GaXhlZCgxKX1NKSA8c3Ryb25nPiR7c3VtbWFyeS5jb3JhbFBvcFBjdC50b0ZpeGVkKDEpfSU8L3N0cm9uZz4gOkNvcmFsPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtbWV0ZXJcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLW1ldGVyLWJsdWVcIiBzdHlsZT1cIndpZHRoOiR7c3VtbWFyeS5ibHVlUG9wUGN0LnRvRml4ZWQoMil9JVwiPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtbWV0ZXItbWlkbGluZVwiIHRpdGxlPVwiNTAlIFBvcHVsYXIgVm90ZVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgJHtpbnNpZ2h0SHRtbH1cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVjLWJvZHktZ3JpZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1jYXJ0b2dyYW1cIj5cbiAgICAgICAgICAgICR7c3RhdGVDYXJkc31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtaW5zcGVjdG9yXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtaW5zcC1oZWFkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZWMtaW5zcC1hYmJyXCI+JHtzZWxlY3RlZC5hYmJyfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8aDM+JHtzZWxlY3RlZC5uYW1lfTwvaDM+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLWluc3Atc3ViXCI+JHtzZWxlY3RlZC5ldn0gRWxlY3RvcmFsIFZvdGVzICgyIFNlbmF0ZSArICR7c2VsZWN0ZWQuaG91c2VTZWF0c30gSG91c2UpIFx1MDBCNyAke3NlbGVjdGVkLnBvcE1pbGxpb25zLnRvRml4ZWQoMSl9TSBWb3RlcnM8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1zbGlkZXItd3JhcFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWMtc2xpZGVyLWxhYmVsc1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmx1ZS10ZXh0XCI+Qmx1ZSAke01hdGgucm91bmQoc2VsZWN0ZWQuYmx1ZVNoYXJlICogMTAwKX0lPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29yYWwtdGV4dFwiPkNvcmFsICR7TWF0aC5yb3VuZCgoMSAtIHNlbGVjdGVkLmJsdWVTaGFyZSkgKiAxMDApfSU8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8aW5wdXRcbiAgICAgICAgICAgICAgICB0eXBlPVwicmFuZ2VcIlxuICAgICAgICAgICAgICAgIGNsYXNzPVwiZWMtc2xpZGVyXCJcbiAgICAgICAgICAgICAgICBtaW49XCIyNVwiXG4gICAgICAgICAgICAgICAgbWF4PVwiNzVcIlxuICAgICAgICAgICAgICAgIHN0ZXA9XCIxXCJcbiAgICAgICAgICAgICAgICB2YWx1ZT1cIiR7TWF0aC5yb3VuZChzZWxlY3RlZC5ibHVlU2hhcmUgKiAxMDApfVwiXG4gICAgICAgICAgICAgICAgYXJpYS1sYWJlbD1cIiR7c2VsZWN0ZWQubmFtZX0gQmx1ZSB2b3RlIHNoYXJlXCJcbiAgICAgICAgICAgICAgLz5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVjLXF1aWNrLWJ0bnNcIj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImVjLXF1aWNrXCIgZGF0YS1kZWx0YT1cIi0wLjA2XCI+U2hpZnQgQ29yYWwgKzYlPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJlYy1xdWlja1wiIGRhdGEtZmxpcD1cIjFcIj5GbGlwIFN0YXRlPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJlYy1xdWlja1wiIGRhdGEtZGVsdGE9XCIwLjA2XCI+U2hpZnQgQmx1ZSArNiU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlYy1hcHBvcnRpb24tbm90ZVwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPkFwcG9ydGlvbm1lbnQgV2VpZ2h0Ojwvc3Ryb25nPlxuICAgICAgICAgICAgICAkeyhzZWxlY3RlZC5ldiAvIHNlbGVjdGVkLnBvcE1pbGxpb25zKS50b0ZpeGVkKDIpfSBFViBwZXIgbWlsbGlvbiB2b3RlcnMuXG4gICAgICAgICAgICAgIFNtYWxsZXIgc3RhdGVzIGdhaW4gZXh0cmEgd2VpZ2h0IGZyb20gdGhlIGZpeGVkICsyIFNlbmF0ZSBlbGVjdG9ycywgd2hpbGUgV2lubmVyLVRha2UtQWxsIGRpc2NhcmRzIGFsbCBsb3NpbmctcGFydHkgdm90ZXMgaW4gZWFjaCBzdGF0ZS5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICAvLyBCaW5kIGV2ZW50c1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1zdGF0ZS1pZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5zdGF0ZUlkITtcbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRTdGF0ZUlkID09PSBpZCkge1xuICAgICAgICAgIC8vIENsaWNraW5nIGFscmVhZHktc2VsZWN0ZWQgc3RhdGUgZmxpcHMgaXQgc2xpZ2h0bHkgYWNyb3NzIDUwJVxuICAgICAgICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0ZXMuZmluZCgocykgPT4gcy5pZCA9PT0gaWQpO1xuICAgICAgICAgIGlmIChzdCkge1xuICAgICAgICAgICAgc3QuYmx1ZVNoYXJlID0gc3QuYmx1ZVNoYXJlID49IDAuNSA/IDAuNDggOiAwLjUyO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkU3RhdGVJZCA9IGlkO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMub25JbnRlcmFjdCgpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtcnVsZV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZXRSdWxlKGJ0bi5kYXRhc2V0LnJ1bGUgYXMgRUNBbGxvY2F0aW9uUnVsZSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1wcmVzZXRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXBwbHlQcmVzZXQoYnRuLmRhdGFzZXQucHJlc2V0IGFzICdzcGxpdCcgfCAnYmF0dGxlZ3JvdW5kJyB8ICdwcm9wb3J0aW9uYWwnKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2xpZGVyID0gdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignLmVjLXNsaWRlcicpO1xuICAgIGlmIChzbGlkZXIpIHtcbiAgICAgIHNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgc2VsZWN0ZWQuYmx1ZVNoYXJlID0gTnVtYmVyKHNsaWRlci52YWx1ZSkgLyAxMDA7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICAgIHNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMub25JbnRlcmFjdCgpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWRlbHRhXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkZWx0YSA9IE51bWJlcihidG4uZGF0YXNldC5kZWx0YSk7XG4gICAgICAgIHNlbGVjdGVkLmJsdWVTaGFyZSA9IE1hdGgubWF4KDAuMjUsIE1hdGgubWluKDAuNzUsIHNlbGVjdGVkLmJsdWVTaGFyZSArIGRlbHRhKSk7XG4gICAgICAgIHRoaXMub25JbnRlcmFjdCgpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmbGlwQnRuID0gdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWZsaXBdJyk7XG4gICAgaWYgKGZsaXBCdG4pIHtcbiAgICAgIGZsaXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNlbGVjdGVkLmJsdWVTaGFyZSA9IE1hdGgubWF4KDAuMjUsIE1hdGgubWluKDAuNzUsIDEgLSBzZWxlY3RlZC5ibHVlU2hhcmUpKTtcbiAgICAgICAgdGhpcy5vbkludGVyYWN0KCk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBheGlhbFRvUGl4ZWwsXG4gIGJ1aWxkSGV4TG9va3VwLFxuICBESVJfVE9fQ09STkVSUyxcbiAgSEVYX0RJUlMsXG4gIGhleENvcm5lcnMsXG4gIGhleEtleSxcbiAgcGl4ZWxUb0F4aWFsLFxufSBmcm9tICcuL2hleE1hdGgnO1xuaW1wb3J0IHsgRElTVFJJQ1RfQ09MT1JTIH0gZnJvbSAnLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUgeyBIZXhDZWxsLCBNYXBNZXRyaWNzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgSGV4TWFwUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgaGV4U2l6ZSA9IDM2O1xuICBwcml2YXRlIG9yaWdpblggPSAwO1xuICBwcml2YXRlIG9yaWdpblkgPSAwO1xuICBwcml2YXRlIHdpZHRoID0gMTtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAxO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgaG92ZXJlZEhleElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIb3ZlcmVkSGV4KGlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5ob3ZlcmVkSGV4SWQgPSBpZDtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkJ1cnN0KHE6IG51bWJlciwgcjogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudCA9IDE0KTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5heGlhbFRvU2NyZWVuKHEsIHIpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDk1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHBvcy54LFxuICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuOSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKGhleGVzOiBIZXhDZWxsW10pOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudD8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgY3NzVyA9IE1hdGgubWF4KDI4MCwgTWF0aC5mbG9vcihyZWN0Py53aWR0aCA/PyB3aW5kb3cuaW5uZXJXaWR0aCkpO1xuICAgIGNvbnN0IGNzc0ggPSBNYXRoLm1heCgyNDAsIE1hdGguZmxvb3IocmVjdD8uaGVpZ2h0ID8/IHdpbmRvdy5pbm5lckhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IGNzc1c7XG4gICAgdGhpcy5oZWlnaHQgPSBjc3NIO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKGNzc1cgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChjc3NIICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7Y3NzV31weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7Y3NzSH1weGA7XG5cbiAgICB0aGlzLmZpdFRvSGV4ZXMoaGV4ZXMpO1xuICB9XG5cbiAgcHVibGljIGZpdFRvSGV4ZXMoaGV4ZXM6IEhleENlbGxbXSk6IHZvaWQge1xuICAgIGlmIChoZXhlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICAvLyBDb21wdXRlIHVuaXQgYm91bmRzIGF0IHNpemUgPSAxXG4gICAgbGV0IG1pblggPSBJbmZpbml0eTtcbiAgICBsZXQgbWF4WCA9IC1JbmZpbml0eTtcbiAgICBsZXQgbWluWSA9IEluZmluaXR5O1xuICAgIGxldCBtYXhZID0gLUluZmluaXR5O1xuICAgIGZvciAoY29uc3QgaCBvZiBoZXhlcykge1xuICAgICAgY29uc3QgcCA9IGF4aWFsVG9QaXhlbChoLnEsIGguciwgMSk7XG4gICAgICBpZiAocC54IC0gMSA8IG1pblgpIG1pblggPSBwLnggLSAxO1xuICAgICAgaWYgKHAueCArIDEgPiBtYXhYKSBtYXhYID0gcC54ICsgMTtcbiAgICAgIGlmIChwLnkgLSAxLjE1IDwgbWluWSkgbWluWSA9IHAueSAtIDEuMTU7XG4gICAgICBpZiAocC55ICsgMS4xNSA+IG1heFkpIG1heFkgPSBwLnkgKyAxLjE1O1xuICAgIH1cblxuICAgIGNvbnN0IHNwYW5YID0gTWF0aC5tYXgoMSwgbWF4WCAtIG1pblgpO1xuICAgIGNvbnN0IHNwYW5ZID0gTWF0aC5tYXgoMSwgbWF4WSAtIG1pblkpO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgyNCwgdGhpcy53aWR0aCAqIDAuMDcpO1xuICAgIGNvbnN0IHBhZFkgPSBNYXRoLm1heCgyOCwgdGhpcy5oZWlnaHQgKiAwLjA4KTtcblxuICAgIGNvbnN0IHNpemVYID0gKHRoaXMud2lkdGggLSBwYWRYICogMikgLyBzcGFuWDtcbiAgICBjb25zdCBzaXplWSA9ICh0aGlzLmhlaWdodCAtIHBhZFkgKiAyKSAvIHNwYW5ZO1xuICAgIHRoaXMuaGV4U2l6ZSA9IE1hdGgubWF4KDE4LCBNYXRoLm1pbig1NCwgTWF0aC5taW4oc2l6ZVgsIHNpemVZKSkpO1xuXG4gICAgY29uc3QgbWlkVW5pdFggPSAobWluWCArIG1heFgpIC8gMjtcbiAgICBjb25zdCBtaWRVbml0WSA9IChtaW5ZICsgbWF4WSkgLyAyO1xuICAgIHRoaXMub3JpZ2luWCA9IHRoaXMud2lkdGggLyAyIC0gbWlkVW5pdFggKiB0aGlzLmhleFNpemU7XG4gICAgdGhpcy5vcmlnaW5ZID0gdGhpcy5oZWlnaHQgLyAyIC0gbWlkVW5pdFkgKiB0aGlzLmhleFNpemU7XG4gIH1cblxuICBwdWJsaWMgYXhpYWxUb1NjcmVlbihxOiBudW1iZXIsIHI6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcCA9IGF4aWFsVG9QaXhlbChxLCByLCB0aGlzLmhleFNpemUpO1xuICAgIHJldHVybiB7IHg6IHRoaXMub3JpZ2luWCArIHAueCwgeTogdGhpcy5vcmlnaW5ZICsgcC55IH07XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlciwgaGV4ZXM6IEhleENlbGxbXSk6IEhleENlbGwgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQgLSB0aGlzLm9yaWdpblg7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcCAtIHRoaXMub3JpZ2luWTtcbiAgICBjb25zdCB7IHEsIHIgfSA9IHBpeGVsVG9BeGlhbCh4LCB5LCB0aGlzLmhleFNpemUpO1xuICAgIGNvbnN0IGlkID0gaGV4S2V5KHEsIHIpO1xuICAgIGZvciAoY29uc3QgaCBvZiBoZXhlcykge1xuICAgICAgaWYgKGguaWQgPT09IGlkKSByZXR1cm4gaDtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIsIGhleGVzOiBIZXhDZWxsW10pOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgZm9yIChjb25zdCBoIG9mIGhleGVzKSB7XG4gICAgICBpZiAoaC5ncm93dGhQdWxzZSA+IDApIGguZ3Jvd3RoUHVsc2UgPSBNYXRoLm1heCgwLCBoLmdyb3d0aFB1bHNlIC0gZHQpO1xuICAgICAgaWYgKGguc3RyYWlnaHRlbkZsYXNoID4gMCkgaC5zdHJhaWdodGVuRmxhc2ggPSBNYXRoLm1heCgwLCBoLnN0cmFpZ2h0ZW5GbGFzaCAtIGR0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB2b3RlckZpbGxDb2xvcihibHVlU2hhcmU6IG51bWJlcik6IHsgZmlsbDogc3RyaW5nOyBsZWFuVGV4dDogc3RyaW5nIH0ge1xuICAgIC8vIENyaXNwIGRhdGEtam91cm5hbGlzbSBwYWxldHRlOiBCbHVlIC8gUHVycGxlIFN3aW5nIC8gQ29yYWwtUmVkXG4gICAgaWYgKGJsdWVTaGFyZSA+PSAwLjY2KSByZXR1cm4geyBmaWxsOiAnIzFENEVEOCcsIGxlYW5UZXh0OiBgQiske01hdGgucm91bmQoKGJsdWVTaGFyZSAtIDAuNSkgKiAyMDApfWAgfTtcbiAgICBpZiAoYmx1ZVNoYXJlID49IDAuNTYpIHJldHVybiB7IGZpbGw6ICcjMjU2M0VCJywgbGVhblRleHQ6IGBCKyR7TWF0aC5yb3VuZCgoYmx1ZVNoYXJlIC0gMC41KSAqIDIwMCl9YCB9O1xuICAgIGlmIChibHVlU2hhcmUgPj0gMC41MjUpIHJldHVybiB7IGZpbGw6ICcjM0I4MkY2JywgbGVhblRleHQ6IGBCKyR7TWF0aC5yb3VuZCgoYmx1ZVNoYXJlIC0gMC41KSAqIDIwMCl9YCB9O1xuICAgIGlmIChibHVlU2hhcmUgPiAwLjQ3NSkgcmV0dXJuIHsgZmlsbDogJyM3QzNBRUQnLCBsZWFuVGV4dDogJ1NXSU5HJyB9O1xuICAgIGlmIChibHVlU2hhcmUgPiAwLjQzKSByZXR1cm4geyBmaWxsOiAnI0Y0M0Y1RScsIGxlYW5UZXh0OiBgQyske01hdGgucm91bmQoKDAuNSAtIGJsdWVTaGFyZSkgKiAyMDApfWAgfTtcbiAgICBpZiAoYmx1ZVNoYXJlID4gMC4zNSkgcmV0dXJuIHsgZmlsbDogJyNFMTFENDgnLCBsZWFuVGV4dDogYEMrJHtNYXRoLnJvdW5kKCgwLjUgLSBibHVlU2hhcmUpICogMjAwKX1gIH07XG4gICAgcmV0dXJuIHsgZmlsbDogJyNCRTEyM0MnLCBsZWFuVGV4dDogYEMrJHtNYXRoLnJvdW5kKCgwLjUgLSBibHVlU2hhcmUpICogMjAwKX1gIH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKGhleGVzOiBIZXhDZWxsW10sIG1ldHJpY3M6IE1hcE1ldHJpY3MsIHNlbGVjdGVkRGlzdHJpY3Q6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICAvLyAxLiBFZGl0b3JpYWwgc2xhdGUgYmFja2dyb3VuZCB3aXRoIHN1YnRsZSBjYXJ0b2dyYXBoaWMgZ3JpZFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBCMTIyMCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMDYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBncmlkU3RlcCA9IDQwO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gKHRoaXMub3JpZ2luWCAlIGdyaWRTdGVwKTsgeCA8IHRoaXMud2lkdGg7IHggKz0gZ3JpZFN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9ICh0aGlzLm9yaWdpblkgJSBncmlkU3RlcCk7IHkgPCB0aGlzLmhlaWdodDsgeSArPSBncmlkU3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSByYWRpYWwgc3BvdGxpZ2h0IGJlaGluZCB0aGUgbWFwXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIHRoaXMuaGV4U2l6ZSAqIDEuNSxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNlxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzAsIDU4LCAxMzgsIDAuMTYpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTEsIDE4LCAzMiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgY29uc3QgbG9va3VwID0gYnVpbGRIZXhMb29rdXAoaGV4ZXMpO1xuICAgIGNvbnN0IGRyYXdSYWRpdXMgPSB0aGlzLmhleFNpemUgKiAwLjk1NTtcblxuICAgIC8vIDIuIERyYXcgaGV4IGZpbGxzICsgcG9wdWxhdGlvbiBsYWJlbHNcbiAgICBmb3IgKGNvbnN0IGggb2YgaGV4ZXMpIHtcbiAgICAgIGNvbnN0IHsgeCwgeSB9ID0gdGhpcy5heGlhbFRvU2NyZWVuKGgucSwgaC5yKTtcbiAgICAgIGNvbnN0IGNvcm5lcnMgPSBoZXhDb3JuZXJzKHgsIHksIGRyYXdSYWRpdXMpO1xuICAgICAgY29uc3QgeyBmaWxsLCBsZWFuVGV4dCB9ID0gdGhpcy52b3RlckZpbGxDb2xvcihoLmJsdWVTaGFyZSk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY29ybmVyc1swXS54LCBjb3JuZXJzWzBdLnkpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCA2OyBpKyspIGN0eC5saW5lVG8oY29ybmVyc1tpXS54LCBjb3JuZXJzW2ldLnkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgICAvLyBCYXNlIHByZWNpbmN0IGNvbG9yXG4gICAgICBjdHguZmlsbFN0eWxlID0gZmlsbDtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGguZGlzdHJpY3QgPT09IDAgPyAwLjUyIDogMC44NDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgICAvLyBTdWJ0bGUgZGlzdHJpY3QgdGludCBvdmVybGF5IHdoZW4gYXNzaWduZWRcbiAgICAgIGlmIChoLmRpc3RyaWN0ID4gMCkge1xuICAgICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1toLmRpc3RyaWN0XSA/PyBESVNUUklDVF9DT0xPUlNbMV07XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBkYy5zdHJva2U7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMTE7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgICB9XG5cbiAgICAgIC8vIEhvdmVyIGhpZ2hsaWdodFxuICAgICAgaWYgKGguaWQgPT09IHRoaXMuaG92ZXJlZEhleElkKSB7XG4gICAgICAgIGNvbnN0IGJydXNoQ29sb3IgPSBESVNUUklDVF9DT0xPUlNbc2VsZWN0ZWREaXN0cmljdF0/LnN0cm9rZSA/PyAnI0Y4RkFGQyc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBicnVzaENvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI0O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0Y4RkFGQyc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjY1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEF1dG8tc3RyYWlnaHRlbiBnb2xkIGZsYXNoXG4gICAgICBpZiAoaC5zdHJhaWdodGVuRmxhc2ggPiAwKSB7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMSwgaC5zdHJhaWdodGVuRmxhc2ggLyAxLjUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjUxLCAxOTEsIDM2LCAkezAuNDUgKiBhbHBoYX0pYDtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjU0LCAyNDAsIDEzOCwgJHthbHBoYX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU3VidXJiYW4gZ3Jvd3RoIHB1bHNlIHJpbmdcbiAgICAgIGlmIChoLmdyb3d0aFB1bHNlID4gMCkge1xuICAgICAgICBjb25zdCBwaGFzZSA9IDEgLSBoLmdyb3d0aFB1bHNlIC8gMy4yO1xuICAgICAgICBjb25zdCByaW5nUiA9IHRoaXMuaGV4U2l6ZSAqICgwLjUgKyBwaGFzZSAqIDEuMTUpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoeCwgeSwgcmluZ1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNTIsIDIxMSwgMTUzLCAke01hdGgubWF4KDAsIDEgLSBwaGFzZSl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3Jpc3AgcG9wdWxhdGlvbiB0ZXh0XG4gICAgICBjb25zdCBwb3BGb250UHggPSBNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCh0aGlzLmhleFNpemUgKiAwLjM0KSk7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtwb3BGb250UHh9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC44KSc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7aC5wb3B9a2AsIHggKyAxLCB5IC0gKHRoaXMuaGV4U2l6ZSA+PSAyOCA/IDQgOiAwKSArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjhGQUZDJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtoLnBvcH1rYCwgeCwgeSAtICh0aGlzLmhleFNpemUgPj0gMjggPyA0IDogMCkpO1xuXG4gICAgICAvLyBTdWItbGFiZWw6IHBhcnR5IGxlYW4gb3IgZ3Jvd3RoIGRlbHRhXG4gICAgICBpZiAodGhpcy5oZXhTaXplID49IDI2KSB7XG4gICAgICAgIGNvbnN0IHN1YkZvbnRQeCA9IE1hdGgubWF4KDgsIE1hdGgucm91bmQodGhpcy5oZXhTaXplICogMC4yMSkpO1xuICAgICAgICBjdHguZm9udCA9IGA0MDAgJHtzdWJGb250UHh9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGlmIChoLmdyb3d0aFB1bHNlID4gMCAmJiBoLmxhc3RHcm93dGhEZWx0YSA+IDApIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM2RUU3QjcnO1xuICAgICAgICAgIGN0eC5maWxsVGV4dChgKyR7aC5sYXN0R3Jvd3RoRGVsdGF9a2AsIHgsIHkgKyBwb3BGb250UHggKiAwLjcyKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQxLCAyNDUsIDI0OSwgMC44MiknO1xuICAgICAgICAgIGN0eC5maWxsVGV4dChsZWFuVGV4dCwgeCwgeSArIHBvcEZvbnRQeCAqIDAuNzIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gR2xvd2luZyBEaXN0cmljdCBCb3JkZXJzIChvdXRlciBwZXJpbWV0ZXIgZWRnZXMgb2YgZWFjaCBkaXN0cmljdClcbiAgICBjb25zdCBib3JkZXJSYWRpdXMgPSB0aGlzLmhleFNpemUgKiAwLjk4O1xuICAgIGNvbnN0IHB1bHNlID0gMC44NSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAzLjIpO1xuXG4gICAgZm9yIChsZXQgZCA9IDE7IGQgPD0gbWV0cmljcy5kaXN0cmljdHMubGVuZ3RoOyBkKyspIHtcbiAgICAgIGNvbnN0IGRzID0gbWV0cmljcy5kaXN0cmljdHNbZCAtIDFdO1xuICAgICAgaWYgKCFkcyB8fCBkcy5oZXhDb3VudCA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1tkXSA/PyBESVNUUklDVF9DT0xPUlNbMV07XG4gICAgICBjb25zdCBpc0FsZXJ0ID0gIWRzLmNvbnRpZ3VvdXMgfHwgZHMudG9vVGhpbjtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAoY29uc3QgaCBvZiBoZXhlcykge1xuICAgICAgICBpZiAoaC5kaXN0cmljdCAhPT0gZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHsgeCwgeSB9ID0gdGhpcy5heGlhbFRvU2NyZWVuKGgucSwgaC5yKTtcbiAgICAgICAgY29uc3QgY29ybmVycyA9IGhleENvcm5lcnMoeCwgeSwgYm9yZGVyUmFkaXVzKTtcbiAgICAgICAgZm9yIChsZXQgZGlyID0gMDsgZGlyIDwgNjsgZGlyKyspIHtcbiAgICAgICAgICBjb25zdCBbZHEsIGRyXSA9IEhFWF9ESVJTW2Rpcl07XG4gICAgICAgICAgY29uc3QgbmVpZ2hib3IgPSBsb29rdXAuZ2V0KGhleEtleShoLnEgKyBkcSwgaC5yICsgZHIpKTtcbiAgICAgICAgICBpZiAoIW5laWdoYm9yIHx8IG5laWdoYm9yLmRpc3RyaWN0ICE9PSBkKSB7XG4gICAgICAgICAgICBjb25zdCBbY0EsIGNCXSA9IERJUl9UT19DT1JORVJTW2Rpcl07XG4gICAgICAgICAgICBjdHgubW92ZVRvKGNvcm5lcnNbY0FdLngsIGNvcm5lcnNbY0FdLnkpO1xuICAgICAgICAgICAgY3R4LmxpbmVUbyhjb3JuZXJzW2NCXS54LCBjb3JuZXJzW2NCXS55KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICAgIGlmIChpc0FsZXJ0KSB7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgICAgfVxuXG4gICAgICAvLyBPdXRlciBsdW1pbm91cyBibG9vbSBzdHJva2VcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGlzQWxlcnQgPyAncmdiYSgyNDgsIDExMywgMTEzLCAwLjk1KScgOiBkYy5nbG93O1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAoaXNBbGVydCA/IDE2IDogMTMpICogcHVsc2U7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0FsZXJ0ID8gJyNGQ0E1QTUnIDogZGMuc3Ryb2tlO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDMsIHRoaXMuaGV4U2l6ZSAqIDAuMTA1KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gSW5uZXIgcmF6b3Itc2hhcnAgaGlnaGxpZ2h0XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjQ1O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNC4gRmxvYXRpbmcgRGlzdHJpY3QgQ2VudHJvaWQgQmFkZ2VzXG4gICAgZm9yIChjb25zdCBkcyBvZiBtZXRyaWNzLmRpc3RyaWN0cykge1xuICAgICAgaWYgKGRzLmhleENvdW50ID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRjID0gRElTVFJJQ1RfQ09MT1JTW2RzLmRpc3RyaWN0XSA/PyBESVNUUklDVF9DT0xPUlNbMV07XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmF4aWFsVG9TY3JlZW4oZHMuY2VudHJvaWRRLCBkcy5jZW50cm9pZFIpO1xuICAgICAgY29uc3Qgc3RhdHVzVGFnID0gIWRzLmNvbnRpZ3VvdXNcbiAgICAgICAgPyAnU1BMSVQnXG4gICAgICAgIDogZHMudG9vVGhpblxuICAgICAgICA/ICdUSElOJ1xuICAgICAgICA6IGRzLnBvcFZhbGlkXG4gICAgICAgID8gJ1x1MjcxMydcbiAgICAgICAgOiBgJHtkcy5wb3BEaWZmUGN0ID4gMCA/ICcrJyA6ICcnfSR7TWF0aC5yb3VuZChkcy5wb3BEaWZmUGN0ICogMTAwKX0lYDtcblxuICAgICAgY29uc3QgbGFiZWwgPSBgRCR7ZHMuZGlzdHJpY3R9ICR7c3RhdHVzVGFnfWA7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCh0aGlzLmhleFNpemUgKiAwLjI1KSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgICBjb25zdCBidyA9IHR3ICsgMTI7XG4gICAgICBjb25zdCBiaCA9IE1hdGgubWF4KDE3LCBNYXRoLnJvdW5kKHRoaXMuaGV4U2l6ZSAqIDAuNDIpKTtcbiAgICAgIGNvbnN0IGJhZGdlWSA9IHBvcy55ICsgdGhpcy5oZXhTaXplICogMC40ODtcbiAgICAgIGNvbnN0IGJ4ID0gcG9zLnggLSBidyAvIDI7XG4gICAgICBjb25zdCBieSA9IGJhZGdlWSAtIGJoIC8gMjtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjkyKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAhZHMuY29udGlndW91cyB8fCBkcy50b29UaGluID8gJyNGODcxNzEnIDogZHMucG9wVmFsaWQgPyBkYy5zdHJva2UgOiAnI0ZCQkYyNCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCwgYnksIGJ3LCBiaCwgNik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gIWRzLmNvbnRpZ3VvdXMgfHwgZHMudG9vVGhpbiA/ICcjRkNBNUE1JyA6ICcjRjhGQUZDJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcG9zLngsIGJhZGdlWSArIDAuNSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDUuIENlbGVicmF0aW9uIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBidWlsZEhleExvb2t1cCxcbiAgY29tcHV0ZUhleENvbXBhY3RuZXNzLFxuICBjb3VudENvbm5lY3RlZENvbXBvbmVudHMsXG4gIGNvdW50UGVyaW1ldGVyRWRnZXMsXG4gIGdldE5laWdoYm9ycyxcbiAgSEVYX0RJUlMsXG4gIGhleEtleSxcbn0gZnJvbSAnLi9oZXhNYXRoJztcbmltcG9ydCB0eXBlIHtcbiAgRGlzdHJpY3RTdGF0cyxcbiAgR2VvbWV0cnlHcmFkZSxcbiAgSGV4Q2VsbCxcbiAgTWFwTWV0cmljcyxcbiAgUGFydHksXG4gIFN0cmFpZ2h0ZW5SZXN1bHQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVEhJTl9DT01QQUNUTkVTU19USFJFU0hPTEQgPSA2MjtcblxuZXhwb3J0IGZ1bmN0aW9uIGdyYWRlQ29tcGFjdG5lc3Moc2NvcmU6IG51bWJlcik6IEdlb21ldHJ5R3JhZGUge1xuICBpZiAoc2NvcmUgPj0gODYpIHJldHVybiAnQSc7XG4gIGlmIChzY29yZSA+PSA3NCkgcmV0dXJuICdCJztcbiAgaWYgKHNjb3JlID49IDYyKSByZXR1cm4gJ0MnO1xuICBpZiAoc2NvcmUgPj0gNTApIHJldHVybiAnRCc7XG4gIHJldHVybiAnRic7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU1hcChcbiAgaGV4ZXM6IEhleENlbGxbXSxcbiAgbnVtRGlzdHJpY3RzOiBudW1iZXIsXG4gIHBvcFRvbGVyYW5jZTogbnVtYmVyLFxuICBtaW5Db21wYWN0bmVzczogbnVtYmVyLFxuICBtYXhFZmZpY2llbmN5R2FwOiBudW1iZXJcbik6IE1hcE1ldHJpY3Mge1xuICBjb25zdCBsb29rdXAgPSBidWlsZEhleExvb2t1cChoZXhlcyk7XG4gIGxldCB0b3RhbFBvcCA9IDA7XG4gIGxldCBzdGF0ZUJsdWVWb3RlcyA9IDA7XG4gIGxldCBzdGF0ZUNvcmFsVm90ZXMgPSAwO1xuICBsZXQgYXNzaWduZWRIZXhlcyA9IDA7XG5cbiAgY29uc3QgYnlEaXN0cmljdDogSGV4Q2VsbFtdW10gPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBudW1EaXN0cmljdHMgKyAxIH0sICgpID0+IFtdKTtcblxuICBmb3IgKGNvbnN0IGggb2YgaGV4ZXMpIHtcbiAgICB0b3RhbFBvcCArPSBoLnBvcDtcbiAgICBjb25zdCBiVm90ZXMgPSBoLnBvcCAqIGguYmx1ZVNoYXJlO1xuICAgIGNvbnN0IGNWb3RlcyA9IGgucG9wICogKDEgLSBoLmJsdWVTaGFyZSk7XG4gICAgc3RhdGVCbHVlVm90ZXMgKz0gYlZvdGVzO1xuICAgIHN0YXRlQ29yYWxWb3RlcyArPSBjVm90ZXM7XG4gICAgaWYgKGguZGlzdHJpY3QgPj0gMSAmJiBoLmRpc3RyaWN0IDw9IG51bURpc3RyaWN0cykge1xuICAgICAgYXNzaWduZWRIZXhlcysrO1xuICAgICAgYnlEaXN0cmljdFtoLmRpc3RyaWN0XS5wdXNoKGgpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGlkZWFsUG9wID0gdG90YWxQb3AgLyBudW1EaXN0cmljdHM7XG4gIGNvbnN0IGRpc3RyaWN0czogRGlzdHJpY3RTdGF0c1tdID0gW107XG4gIGxldCBibHVlU2VhdHMgPSAwO1xuICBsZXQgY29yYWxTZWF0cyA9IDA7XG4gIGxldCB0aWVTZWF0cyA9IDA7XG5cbiAgY29uc3QgdGhpbkRpc3RyaWN0czogbnVtYmVyW10gPSBbXTtcbiAgY29uc3Qgc3BsaXREaXN0cmljdHM6IG51bWJlcltdID0gW107XG4gIGNvbnN0IG91dE9mUG9wRGlzdHJpY3RzOiBudW1iZXJbXSA9IFtdO1xuXG4gIGxldCB3YXN0ZWRCbHVlID0gMDtcbiAgbGV0IHdhc3RlZENvcmFsID0gMDtcbiAgbGV0IHBhY2tpbmdEaXN0cmljdHM6IHN0cmluZ1tdID0gW107XG5cbiAgZm9yIChsZXQgZCA9IDE7IGQgPD0gbnVtRGlzdHJpY3RzOyBkKyspIHtcbiAgICBjb25zdCBjZWxscyA9IGJ5RGlzdHJpY3RbZF07XG4gICAgbGV0IHBvcCA9IDA7XG4gICAgbGV0IGJsdWVWb3RlcyA9IDA7XG4gICAgbGV0IGNvcmFsVm90ZXMgPSAwO1xuICAgIGxldCBzdW1RID0gMDtcbiAgICBsZXQgc3VtUiA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgY2VsbHMpIHtcbiAgICAgIHBvcCArPSBjLnBvcDtcbiAgICAgIGJsdWVWb3RlcyArPSBjLnBvcCAqIGMuYmx1ZVNoYXJlO1xuICAgICAgY29yYWxWb3RlcyArPSBjLnBvcCAqICgxIC0gYy5ibHVlU2hhcmUpO1xuICAgICAgc3VtUSArPSBjLnE7XG4gICAgICBzdW1SICs9IGMucjtcbiAgICB9XG5cbiAgICBjb25zdCBwb3BEaWZmUGN0ID0gaWRlYWxQb3AgPiAwID8gKHBvcCAtIGlkZWFsUG9wKSAvIGlkZWFsUG9wIDogMDtcbiAgICBjb25zdCBwb3BWYWxpZCA9IGNlbGxzLmxlbmd0aCA+IDAgJiYgTWF0aC5hYnMocG9wRGlmZlBjdCkgPD0gcG9wVG9sZXJhbmNlICsgMC4wMDA1O1xuICAgIGNvbnN0IGJsdWVTaGFyZSA9IHBvcCA+IDAgPyBibHVlVm90ZXMgLyBwb3AgOiAwLjU7XG5cbiAgICBsZXQgd2lubmVyOiBQYXJ0eSA9ICd0aWUnO1xuICAgIGlmIChwb3AgPiAwKSB7XG4gICAgICBpZiAoYmx1ZVZvdGVzID4gY29yYWxWb3RlcyArIDAuMDUpIHtcbiAgICAgICAgd2lubmVyID0gJ2JsdWUnO1xuICAgICAgICBibHVlU2VhdHMrKztcbiAgICAgIH0gZWxzZSBpZiAoY29yYWxWb3RlcyA+IGJsdWVWb3RlcyArIDAuMDUpIHtcbiAgICAgICAgd2lubmVyID0gJ2NvcmFsJztcbiAgICAgICAgY29yYWxTZWF0cysrO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd2lubmVyID0gJ3RpZSc7XG4gICAgICAgIHRpZVNlYXRzKys7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gV2FzdGVkIHZvdGVzIGZvciBFZmZpY2llbmN5IEdhcFxuICAgIGlmIChwb3AgPiAwKSB7XG4gICAgICBjb25zdCBoYWxmID0gcG9wICogMC41O1xuICAgICAgaWYgKHdpbm5lciA9PT0gJ2JsdWUnKSB7XG4gICAgICAgIHdhc3RlZEJsdWUgKz0gTWF0aC5tYXgoMCwgYmx1ZVZvdGVzIC0gaGFsZik7XG4gICAgICAgIHdhc3RlZENvcmFsICs9IGNvcmFsVm90ZXM7XG4gICAgICAgIGlmIChibHVlU2hhcmUgPj0gMC43MikgcGFja2luZ0Rpc3RyaWN0cy5wdXNoKGBEJHtkfSAoQmx1ZSBwYWNrZWQpYCk7XG4gICAgICB9IGVsc2UgaWYgKHdpbm5lciA9PT0gJ2NvcmFsJykge1xuICAgICAgICB3YXN0ZWRDb3JhbCArPSBNYXRoLm1heCgwLCBjb3JhbFZvdGVzIC0gaGFsZik7XG4gICAgICAgIHdhc3RlZEJsdWUgKz0gYmx1ZVZvdGVzO1xuICAgICAgICBpZiAoMSAtIGJsdWVTaGFyZSA+PSAwLjcyKSBwYWNraW5nRGlzdHJpY3RzLnB1c2goYEQke2R9IChDb3JhbCBwYWNrZWQpYCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY29tcG9uZW50Q291bnQgPSBjb3VudENvbm5lY3RlZENvbXBvbmVudHMoY2VsbHMsIGxvb2t1cCk7XG4gICAgY29uc3QgY29udGlndW91cyA9IGNlbGxzLmxlbmd0aCA+IDAgJiYgY29tcG9uZW50Q291bnQgPT09IDE7XG4gICAgY29uc3QgcGVyaW1ldGVyRWRnZXMgPSBjb3VudFBlcmltZXRlckVkZ2VzKGNlbGxzLCBkLCBsb29rdXApO1xuICAgIGNvbnN0IGNvbXBhY3RuZXNzID0gY29tcHV0ZUhleENvbXBhY3RuZXNzKGNlbGxzLmxlbmd0aCwgcGVyaW1ldGVyRWRnZXMsIGNvbnRpZ3VvdXMpO1xuICAgIGNvbnN0IHRvb1RoaW4gPSBjZWxscy5sZW5ndGggPj0gMyAmJiBjb21wYWN0bmVzcyA8IFRISU5fQ09NUEFDVE5FU1NfVEhSRVNIT0xEO1xuXG4gICAgaWYgKGNlbGxzLmxlbmd0aCA+IDAgJiYgIWNvbnRpZ3VvdXMpIHNwbGl0RGlzdHJpY3RzLnB1c2goZCk7XG4gICAgaWYgKHRvb1RoaW4pIHRoaW5EaXN0cmljdHMucHVzaChkKTtcbiAgICBpZiAoIXBvcFZhbGlkKSBvdXRPZlBvcERpc3RyaWN0cy5wdXNoKGQpO1xuXG4gICAgZGlzdHJpY3RzLnB1c2goe1xuICAgICAgZGlzdHJpY3Q6IGQsXG4gICAgICBoZXhDb3VudDogY2VsbHMubGVuZ3RoLFxuICAgICAgcG9wLFxuICAgICAgaWRlYWxQb3AsXG4gICAgICBwb3BEaWZmUGN0LFxuICAgICAgcG9wVmFsaWQsXG4gICAgICBibHVlVm90ZXMsXG4gICAgICBjb3JhbFZvdGVzLFxuICAgICAgYmx1ZVNoYXJlLFxuICAgICAgd2lubmVyLFxuICAgICAgY29udGlndW91cyxcbiAgICAgIGNvbXBvbmVudENvdW50LFxuICAgICAgcGVyaW1ldGVyRWRnZXMsXG4gICAgICBjb21wYWN0bmVzcyxcbiAgICAgIHRvb1RoaW4sXG4gICAgICBjZW50cm9pZFE6IGNlbGxzLmxlbmd0aCA+IDAgPyBzdW1RIC8gY2VsbHMubGVuZ3RoIDogMCxcbiAgICAgIGNlbnRyb2lkUjogY2VsbHMubGVuZ3RoID4gMCA/IHN1bVIgLyBjZWxscy5sZW5ndGggOiAwLFxuICAgIH0pO1xuICB9XG5cbiAgY29uc3QgYWN0aXZlRGlzdHJpY3RzID0gZGlzdHJpY3RzLmZpbHRlcigoZCkgPT4gZC5oZXhDb3VudCA+IDApO1xuICBjb25zdCBhdmdDb21wYWN0bmVzcyA9XG4gICAgYWN0aXZlRGlzdHJpY3RzLmxlbmd0aCA+IDBcbiAgICAgID8gTWF0aC5yb3VuZChcbiAgICAgICAgICBhY3RpdmVEaXN0cmljdHMucmVkdWNlKChhY2MsIGQpID0+IGFjYyArIGQuY29tcGFjdG5lc3MsIDApIC8gYWN0aXZlRGlzdHJpY3RzLmxlbmd0aFxuICAgICAgICApXG4gICAgICA6IDA7XG4gIGNvbnN0IG1pbkNvbXAgPVxuICAgIGFjdGl2ZURpc3RyaWN0cy5sZW5ndGggPiAwXG4gICAgICA/IE1hdGgubWluKC4uLmFjdGl2ZURpc3RyaWN0cy5tYXAoKGQpID0+IGQuY29tcGFjdG5lc3MpKVxuICAgICAgOiAwO1xuXG4gIGNvbnN0IGFzc2lnbmVkUG9wID0gZGlzdHJpY3RzLnJlZHVjZSgoYWNjLCBkKSA9PiBhY2MgKyBkLnBvcCwgMCk7XG4gIGNvbnN0IHJhd0dhcCA9IGFzc2lnbmVkUG9wID4gMCA/ICh3YXN0ZWRDb3JhbCAtIHdhc3RlZEJsdWUpIC8gYXNzaWduZWRQb3AgOiAwO1xuICAvLyBQb3NpdGl2ZSByYXdHYXAgbWVhbnMgQ29yYWwgd2FzdGVkIG1vcmUgdm90ZXMgLT4gZmF2b3JzIEJsdWVcbiAgY29uc3QgZWZmaWNpZW5jeUdhcCA9IE1hdGguYWJzKHJhd0dhcCk7XG4gIGxldCBlZmZpY2llbmN5QWR2YW50YWdlOiAnYmx1ZScgfCAnY29yYWwnIHwgJ2JhbGFuY2VkJyA9ICdiYWxhbmNlZCc7XG4gIGlmIChlZmZpY2llbmN5R2FwID4gMC4wNikge1xuICAgIGVmZmljaWVuY3lBZHZhbnRhZ2UgPSByYXdHYXAgPiAwID8gJ2JsdWUnIDogJ2NvcmFsJztcbiAgfVxuXG4gIGxldCBkaXN0b3J0aW9uTm90ZSA9ICdCYWxhbmNlZCBSZXByZXNlbnRhdGlvbic7XG4gIGlmIChhc3NpZ25lZEhleGVzIDwgaGV4ZXMubGVuZ3RoKSB7XG4gICAgZGlzdG9ydGlvbk5vdGUgPSBgJHtoZXhlcy5sZW5ndGggLSBhc3NpZ25lZEhleGVzfSBwcmVjaW5jdHMgdW5hc3NpZ25lZGA7XG4gIH0gZWxzZSBpZiAoZWZmaWNpZW5jeUdhcCA+IG1heEVmZmljaWVuY3lHYXApIHtcbiAgICBjb25zdCBmYXZvcmVkID0gZWZmaWNpZW5jeUFkdmFudGFnZSA9PT0gJ2JsdWUnID8gJ0JsdWUnIDogJ0NvcmFsJztcbiAgICBpZiAocGFja2luZ0Rpc3RyaWN0cy5sZW5ndGggPiAwKSB7XG4gICAgICBkaXN0b3J0aW9uTm90ZSA9IGBQYWNraW5nICYgQ3JhY2tpbmc6ICR7cGFja2luZ0Rpc3RyaWN0c1swXX0gZmF2b3JzICR7ZmF2b3JlZH1gO1xuICAgIH0gZWxzZSB7XG4gICAgICBkaXN0b3J0aW9uTm90ZSA9IGBDcmFja2luZyBEaXN0b3J0aW9uOiAkeyhlZmZpY2llbmN5R2FwICogMTAwKS50b0ZpeGVkKDEpfSUgZ2FwIGZhdm9ycyAke2Zhdm9yZWR9YDtcbiAgICB9XG4gIH0gZWxzZSBpZiAocGFja2luZ0Rpc3RyaWN0cy5sZW5ndGggPiAwKSB7XG4gICAgZGlzdG9ydGlvbk5vdGUgPSBgV2F0Y2g6ICR7cGFja2luZ0Rpc3RyaWN0c1swXX1gO1xuICB9XG5cbiAgY29uc3QgYWxsQXNzaWduZWQgPSBhc3NpZ25lZEhleGVzID09PSBoZXhlcy5sZW5ndGg7XG4gIGNvbnN0IGZhaWxSZWFzb25zOiBzdHJpbmdbXSA9IFtdO1xuICBpZiAoIWFsbEFzc2lnbmVkKSB7XG4gICAgZmFpbFJlYXNvbnMucHVzaChgQXNzaWduIGFsbCAke2hleGVzLmxlbmd0aCAtIGFzc2lnbmVkSGV4ZXN9IHJlbWFpbmluZyBwcmVjaW5jdHMuYCk7XG4gIH1cbiAgaWYgKHNwbGl0RGlzdHJpY3RzLmxlbmd0aCA+IDApIHtcbiAgICBmYWlsUmVhc29ucy5wdXNoKGBEaXN0cmljdCAke3NwbGl0RGlzdHJpY3RzLm1hcCgoZCkgPT4gYEQke2R9YCkuam9pbignLCAnKX0gaXMgc3BsaXQgaW50byBkaXNjb25uZWN0ZWQgaXNsYW5kcy5gKTtcbiAgfVxuICBpZiAob3V0T2ZQb3BEaXN0cmljdHMubGVuZ3RoID4gMCkge1xuICAgIGZhaWxSZWFzb25zLnB1c2goXG4gICAgICBgRXF1YWwgcG9wdWxhdGlvbiAoXHUwMEIxJHtNYXRoLnJvdW5kKHBvcFRvbGVyYW5jZSAqIDEwMCl9JSkgZmFpbGVkIGluICR7b3V0T2ZQb3BEaXN0cmljdHMubWFwKChkKSA9PiBgRCR7ZH1gKS5qb2luKCcsICcpfS5gXG4gICAgKTtcbiAgfVxuICBpZiAoYXZnQ29tcGFjdG5lc3MgPCBtaW5Db21wYWN0bmVzcyB8fCB0aGluRGlzdHJpY3RzLmxlbmd0aCA+IDApIHtcbiAgICBmYWlsUmVhc29ucy5wdXNoKFxuICAgICAgdGhpbkRpc3RyaWN0cy5sZW5ndGggPiAwXG4gICAgICAgID8gYEdlb21ldHJ5IHRvbyB0aGluIGluICR7dGhpbkRpc3RyaWN0cy5tYXAoKGQpID0+IGBEJHtkfWApLmpvaW4oJywgJyl9IChjb21wYWN0bmVzcyA8ICR7VEhJTl9DT01QQUNUTkVTU19USFJFU0hPTER9JSkuYFxuICAgICAgICA6IGBBdmVyYWdlIGNvbXBhY3RuZXNzICR7YXZnQ29tcGFjdG5lc3N9JSBpcyBiZWxvdyAke21pbkNvbXBhY3RuZXNzfSUuYFxuICAgICk7XG4gIH1cbiAgaWYgKGFsbEFzc2lnbmVkICYmIGVmZmljaWVuY3lHYXAgPiBtYXhFZmZpY2llbmN5R2FwKSB7XG4gICAgZmFpbFJlYXNvbnMucHVzaChcbiAgICAgIGBFZmZpY2llbmN5IGdhcCAkeyhlZmZpY2llbmN5R2FwICogMTAwKS50b0ZpeGVkKDEpfSUgZXhjZWVkcyAke01hdGgucm91bmQobWF4RWZmaWNpZW5jeUdhcCAqIDEwMCl9JSBmYWlybmVzcyBsaW1pdC5gXG4gICAgKTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgdG90YWxQb3AsXG4gICAgaWRlYWxQb3AsXG4gICAgYXNzaWduZWRIZXhlcyxcbiAgICB0b3RhbEhleGVzOiBoZXhlcy5sZW5ndGgsXG4gICAgc3RhdGVCbHVlVm90ZXMsXG4gICAgc3RhdGVDb3JhbFZvdGVzLFxuICAgIHN0YXRlQmx1ZVNoYXJlOiB0b3RhbFBvcCA+IDAgPyBzdGF0ZUJsdWVWb3RlcyAvIHRvdGFsUG9wIDogMC41LFxuICAgIGJsdWVTZWF0cyxcbiAgICBjb3JhbFNlYXRzLFxuICAgIHRpZVNlYXRzLFxuICAgIGF2Z0NvbXBhY3RuZXNzLFxuICAgIG1pbkNvbXBhY3RuZXNzOiBtaW5Db21wLFxuICAgIGdlb21ldHJ5R3JhZGU6IGdyYWRlQ29tcGFjdG5lc3MoYXZnQ29tcGFjdG5lc3MpLFxuICAgIHRoaW5EaXN0cmljdHMsXG4gICAgc3BsaXREaXN0cmljdHMsXG4gICAgb3V0T2ZQb3BEaXN0cmljdHMsXG4gICAgZWZmaWNpZW5jeUdhcCxcbiAgICBlZmZpY2llbmN5QWR2YW50YWdlLFxuICAgIGRpc3RvcnRpb25Ob3RlLFxuICAgIGRpc3RyaWN0cyxcbiAgICBhbGxBc3NpZ25lZCxcbiAgICBjYW5DZXJ0aWZ5OiBmYWlsUmVhc29ucy5sZW5ndGggPT09IDAsXG4gICAgZmFpbFJlYXNvbnMsXG4gIH07XG59XG5cbi8qKlxuICogTm9ucGFydGlzYW4gQ29tbWlzc2lvbiBBdXRvLVN0cmFpZ2h0ZW46XG4gKiBTY2FucyBib3JkZXIgaGV4ZXMgdG8gZmluZCBvbmUgbWVzc3kgcHJvdHJ1c2lvbiAvIGphZ2dlZCBhcm0gLyBzcGxpdCBpc2xhbmRcbiAqIGFuZCByZWFzc2lnbnMgdGhhdCBzaW5nbGUgaGV4IHRvIGFuIGFkamFjZW50IGRpc3RyaWN0IGlmIGl0IHN0cmljdGx5IGltcHJvdmVzXG4gKiBnZW9tZXRyaWMgY29tcGFjdG5lc3MgKG9yIGhlYWxzIGEgc3BsaXQpIHdoaWxlIG1haW50YWluaW5nIG9yIGltcHJvdmluZyBmYWlybmVzcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGF1dG9TdHJhaWdodGVuT25lQm9yZGVyKFxuICBoZXhlczogSGV4Q2VsbFtdLFxuICBudW1EaXN0cmljdHM6IG51bWJlcixcbiAgcG9wVG9sZXJhbmNlOiBudW1iZXIsXG4gIG1pbkNvbXBhY3RuZXNzOiBudW1iZXIsXG4gIG1heEVmZmljaWVuY3lHYXA6IG51bWJlclxuKTogU3RyYWlnaHRlblJlc3VsdCB7XG4gIGNvbnN0IGJlZm9yZSA9IGV2YWx1YXRlTWFwKGhleGVzLCBudW1EaXN0cmljdHMsIHBvcFRvbGVyYW5jZSwgbWluQ29tcGFjdG5lc3MsIG1heEVmZmljaWVuY3lHYXApO1xuICBjb25zdCBsb29rdXAgPSBidWlsZEhleExvb2t1cChoZXhlcyk7XG5cbiAgbGV0IGJlc3RTY29yZSA9IC1JbmZpbml0eTtcbiAgbGV0IGJlc3RNb3ZlOiB7IGhleDogSGV4Q2VsbDsgZnJvbTogbnVtYmVyOyB0bzogbnVtYmVyOyBjb21wRGVsdGE6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG5cbiAgZm9yIChjb25zdCBoIG9mIGhleGVzKSB7XG4gICAgaWYgKGguZGlzdHJpY3QgPT09IDApIGNvbnRpbnVlO1xuICAgIGNvbnN0IG5laWdoYm9ycyA9IGdldE5laWdoYm9ycyhoLCBsb29rdXApO1xuICAgIGxldCBzYW1lTmVpZ2hib3JzID0gMDtcbiAgICBjb25zdCBhZGpEaXN0cmljdENvdW50cyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG5cbiAgICBmb3IgKGNvbnN0IG4gb2YgbmVpZ2hib3JzKSB7XG4gICAgICBpZiAobi5kaXN0cmljdCA9PT0gaC5kaXN0cmljdCkge1xuICAgICAgICBzYW1lTmVpZ2hib3JzKys7XG4gICAgICB9IGVsc2UgaWYgKG4uZGlzdHJpY3QgPiAwKSB7XG4gICAgICAgIGFkakRpc3RyaWN0Q291bnRzLnNldChuLmRpc3RyaWN0LCAoYWRqRGlzdHJpY3RDb3VudHMuZ2V0KG4uZGlzdHJpY3QpID8/IDApICsgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gT25seSBjb25zaWRlciBib3JkZXIgaGV4ZXMgd2l0aCBhdCBsZWFzdCBvbmUgbmVpZ2hib3JpbmcgZGlzdHJpY3RcbiAgICBpZiAoYWRqRGlzdHJpY3RDb3VudHMuc2l6ZSA9PT0gMCkgY29udGludWU7XG5cbiAgICAvLyBQcm90cnVzaW9ucyAoMCwgMSwgb3IgMiBzYW1lLWRpc3RyaWN0IG5laWdoYm9ycykgYXJlIHByaW1lIGNhbmRpZGF0ZXNcbiAgICBjb25zdCBmcm9tRGlzdHJpY3QgPSBoLmRpc3RyaWN0O1xuICAgIGNvbnN0IGZyb21TdGF0cyA9IGJlZm9yZS5kaXN0cmljdHNbZnJvbURpc3RyaWN0IC0gMV07XG4gICAgaWYgKGZyb21TdGF0cy5oZXhDb3VudCA8PSAyKSBjb250aW51ZTtcblxuICAgIGZvciAoY29uc3QgW3RvRGlzdHJpY3QsIHNoYXJlZENvdW50XSBvZiBhZGpEaXN0cmljdENvdW50cy5lbnRyaWVzKCkpIHtcbiAgICAgIC8vIE11c3QgZ2FpbiBhZGphY2VuY3kgb3IgaGVhbCBhIHByb3RydXNpb24vc3BsaXRcbiAgICAgIGlmIChzaGFyZWRDb3VudCA8IHNhbWVOZWlnaGJvcnMgJiYgYmVmb3JlLnNwbGl0RGlzdHJpY3RzLmxlbmd0aCA9PT0gMCAmJiBiZWZvcmUuZWZmaWNpZW5jeUdhcCA8PSBtYXhFZmZpY2llbmN5R2FwKSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBUZW50YXRpdmVseSBhcHBseSBtb3ZlXG4gICAgICBoLmRpc3RyaWN0ID0gdG9EaXN0cmljdDtcbiAgICAgIGNvbnN0IGFmdGVyID0gZXZhbHVhdGVNYXAoaGV4ZXMsIG51bURpc3RyaWN0cywgcG9wVG9sZXJhbmNlLCBtaW5Db21wYWN0bmVzcywgbWF4RWZmaWNpZW5jeUdhcCk7XG4gICAgICBoLmRpc3RyaWN0ID0gZnJvbURpc3RyaWN0O1xuXG4gICAgICAvLyBOZXZlciBjcmVhdGUgYSBuZXcgZGlzY29ubmVjdGVkIHNwbGl0XG4gICAgICBpZiAoYWZ0ZXIuc3BsaXREaXN0cmljdHMubGVuZ3RoID4gYmVmb3JlLnNwbGl0RGlzdHJpY3RzLmxlbmd0aCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHNwbGl0Qm9udXMgPSAoYmVmb3JlLnNwbGl0RGlzdHJpY3RzLmxlbmd0aCAtIGFmdGVyLnNwbGl0RGlzdHJpY3RzLmxlbmd0aCkgKiA0MDtcbiAgICAgIGNvbnN0IGNvbXBEZWx0YSA9IGFmdGVyLmF2Z0NvbXBhY3RuZXNzIC0gYmVmb3JlLmF2Z0NvbXBhY3RuZXNzO1xuICAgICAgY29uc3QgbWluQ29tcERlbHRhID0gYWZ0ZXIubWluQ29tcGFjdG5lc3MgLSBiZWZvcmUubWluQ29tcGFjdG5lc3M7XG4gICAgICBjb25zdCBnYXBEZWx0YSA9IChiZWZvcmUuZWZmaWNpZW5jeUdhcCAtIGFmdGVyLmVmZmljaWVuY3lHYXApICogNjA7XG4gICAgICBjb25zdCBwb3BFcnJCZWZvcmUgPSBiZWZvcmUuZGlzdHJpY3RzLnJlZHVjZSgoYSwgZCkgPT4gYSArIE1hdGguYWJzKGQucG9wRGlmZlBjdCksIDApO1xuICAgICAgY29uc3QgcG9wRXJyQWZ0ZXIgPSBhZnRlci5kaXN0cmljdHMucmVkdWNlKChhLCBkKSA9PiBhICsgTWF0aC5hYnMoZC5wb3BEaWZmUGN0KSwgMCk7XG4gICAgICBjb25zdCBwb3BCb251cyA9IChwb3BFcnJCZWZvcmUgLSBwb3BFcnJBZnRlcikgKiAzNTtcbiAgICAgIGNvbnN0IHByb3RydXNpb25Cb251cyA9IHNhbWVOZWlnaGJvcnMgPD0gMSA/IDE0IDogc2FtZU5laWdoYm9ycyA9PT0gMiA/IDYgOiAwO1xuXG4gICAgICBjb25zdCB0b3RhbFNjb3JlID0gc3BsaXRCb251cyArIGNvbXBEZWx0YSAqIDIuNCArIG1pbkNvbXBEZWx0YSAqIDEuNCArIGdhcERlbHRhICsgcG9wQm9udXMgKyBwcm90cnVzaW9uQm9udXM7XG5cbiAgICAgIGlmICh0b3RhbFNjb3JlID4gMS41ICYmIHRvdGFsU2NvcmUgPiBiZXN0U2NvcmUpIHtcbiAgICAgICAgYmVzdFNjb3JlID0gdG90YWxTY29yZTtcbiAgICAgICAgYmVzdE1vdmUgPSB7IGhleDogaCwgZnJvbTogZnJvbURpc3RyaWN0LCB0bzogdG9EaXN0cmljdCwgY29tcERlbHRhIH07XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgaWYgKCFiZXN0TW92ZSkge1xuICAgIC8vIEZhbGxiYWNrOiBjaGVjayBpZiBhbnkgdW5hc3NpZ25lZCBoZXggYm9yZGVycyBhIHNpbmdsZSBkaXN0cmljdCBhbmQgY2FuIGJlIHNuYXBwZWQgY2xlYW5seVxuICAgIGZvciAoY29uc3QgaCBvZiBoZXhlcykge1xuICAgICAgaWYgKGguZGlzdHJpY3QgIT09IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbmVpZ2hib3JzID0gZ2V0TmVpZ2hib3JzKGgsIGxvb2t1cCkuZmlsdGVyKChuKSA9PiBuLmRpc3RyaWN0ID4gMCk7XG4gICAgICBpZiAobmVpZ2hib3JzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gbmVpZ2hib3JzWzBdLmRpc3RyaWN0O1xuICAgICAgICBoLmRpc3RyaWN0ID0gdGFyZ2V0O1xuICAgICAgICBoLnN0cmFpZ2h0ZW5GbGFzaCA9IDEuNjtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBhcHBsaWVkOiB0cnVlLFxuICAgICAgICAgIGhleElkOiBoLmlkLFxuICAgICAgICAgIHE6IGgucSxcbiAgICAgICAgICByOiBoLnIsXG4gICAgICAgICAgZnJvbURpc3RyaWN0OiAwLFxuICAgICAgICAgIHRvRGlzdHJpY3Q6IHRhcmdldCxcbiAgICAgICAgICBjb21wYWN0bmVzc0RlbHRhOiAwLFxuICAgICAgICAgIG1lc3NhZ2U6IGBDb21taXNzaW9uIGZpbGxlZCBnYXAgaGV4ICgke2gucX0sJHtoLnJ9KSBpbnRvIEQke3RhcmdldH0uYCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIGFwcGxpZWQ6IGZhbHNlLFxuICAgICAgaGV4SWQ6ICcnLFxuICAgICAgcTogMCxcbiAgICAgIHI6IDAsXG4gICAgICBmcm9tRGlzdHJpY3Q6IDAsXG4gICAgICB0b0Rpc3RyaWN0OiAwLFxuICAgICAgY29tcGFjdG5lc3NEZWx0YTogMCxcbiAgICAgIG1lc3NhZ2U6ICdCb3JkZXJzIGFyZSBhbHJlYWR5IGxvY2FsbHkgY29tcGFjdCBcdTIwMTQgdHJ5IGJhbGFuY2luZyBwb3B1bGF0aW9uIG9yIGVmZmljaWVuY3kgZ2FwLicsXG4gICAgfTtcbiAgfVxuXG4gIGJlc3RNb3ZlLmhleC5kaXN0cmljdCA9IGJlc3RNb3ZlLnRvO1xuICBiZXN0TW92ZS5oZXguc3RyYWlnaHRlbkZsYXNoID0gMS44O1xuXG4gIGNvbnN0IGRlbHRhTGFiZWwgPVxuICAgIGJlc3RNb3ZlLmNvbXBEZWx0YSA+IDBcbiAgICAgID8gYCAoKyR7YmVzdE1vdmUuY29tcERlbHRhfSUgY29tcGFjdG5lc3MpYFxuICAgICAgOiBiZXN0TW92ZS5jb21wRGVsdGEgPT09IDBcbiAgICAgID8gJyAoc21vb3RoZWQgYm9yZGVyKSdcbiAgICAgIDogJyAoaW1wcm92ZWQgYmFsYW5jZSknO1xuXG4gIHJldHVybiB7XG4gICAgYXBwbGllZDogdHJ1ZSxcbiAgICBoZXhJZDogYmVzdE1vdmUuaGV4LmlkLFxuICAgIHE6IGJlc3RNb3ZlLmhleC5xLFxuICAgIHI6IGJlc3RNb3ZlLmhleC5yLFxuICAgIGZyb21EaXN0cmljdDogYmVzdE1vdmUuZnJvbSxcbiAgICB0b0Rpc3RyaWN0OiBiZXN0TW92ZS50byxcbiAgICBjb21wYWN0bmVzc0RlbHRhOiBiZXN0TW92ZS5jb21wRGVsdGEsXG4gICAgbWVzc2FnZTogYENvbW1pc3Npb24gc3RyYWlnaHRlbmVkIGhleCAoJHtiZXN0TW92ZS5oZXgucX0sJHtiZXN0TW92ZS5oZXgucn0pOiBEJHtiZXN0TW92ZS5mcm9tfSBcdTIxOTIgRCR7YmVzdE1vdmUudG99JHtkZWx0YUxhYmVsfS5gLFxuICB9O1xufVxuXG4vKiogQ291bnRzIGhvdyBtYW55IGVkZ2VzIG9mIGEgc2luZ2xlIGhleCB0b3VjaCBhIGRpZmZlcmVudCBkaXN0cmljdCAoZm9yIHN1YnRsZSBwcm90cnVzaW9uIGN1ZXMpICovXG5leHBvcnQgZnVuY3Rpb24gY291bnRFeHBvc2VkRWRnZXNGb3JIZXgoY2VsbDogSGV4Q2VsbCwgbG9va3VwOiBNYXA8c3RyaW5nLCBIZXhDZWxsPik6IG51bWJlciB7XG4gIGlmIChjZWxsLmRpc3RyaWN0ID09PSAwKSByZXR1cm4gMDtcbiAgbGV0IGV4cG9zZWQgPSAwO1xuICBmb3IgKGNvbnN0IFtkcSwgZHJdIG9mIEhFWF9ESVJTKSB7XG4gICAgY29uc3QgbiA9IGxvb2t1cC5nZXQoaGV4S2V5KGNlbGwucSArIGRxLCBjZWxsLnIgKyBkcikpO1xuICAgIGlmICghbiB8fCBuLmRpc3RyaWN0ICE9PSBjZWxsLmRpc3RyaWN0KSBleHBvc2VkKys7XG4gIH1cbiAgcmV0dXJuIGV4cG9zZWQ7XG59XG4iLCAiaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBFbGVjdG9yYWxDb2xsZWdlQ29udHJvbGxlciB9IGZyb20gJy4vZWxlY3RvcmFsVmlldyc7XG5pbXBvcnQgeyBIZXhNYXBSZW5kZXJlciB9IGZyb20gJy4vbWFwUmVuZGVyZXInO1xuaW1wb3J0IHsgYXV0b1N0cmFpZ2h0ZW5PbmVCb3JkZXIsIGV2YWx1YXRlTWFwIH0gZnJvbSAnLi9tZXRyaWNzJztcbmltcG9ydCB7IERJU1RSSUNUX0NPTE9SUywgaW5zdGFudGlhdGVTY2VuYXJpb0hleGVzLCBTQ0VOQVJJT1MgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7IEFwcFNjcmVlbiwgSGV4Q2VsbCwgTWFwTWV0cmljcywgU2NlbmFyaW9EZWYsIFN0cmFpZ2h0ZW5SZXN1bHQsIFZpZXdNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNsYXNzIEJhbGxvdEJvcmRlcnNBcHAge1xuICBwcml2YXRlIHNjcmVlbjogQXBwU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBWaWV3TW9kZSA9ICdyZWRpc3RyaWN0JztcbiAgcHJpdmF0ZSBzY2VuYXJpb0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9EZWYgPSBTQ0VOQVJJT1NbMF07XG4gIHByaXZhdGUgaGV4ZXM6IEhleENlbGxbXSA9IFtdO1xuICBwcml2YXRlIG1ldHJpY3MhOiBNYXBNZXRyaWNzO1xuICBwcml2YXRlIHNlbGVjdGVkRGlzdHJpY3QgPSAxO1xuICBwcml2YXRlIGlzUGFpbnRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWludE1vZGVEaXN0cmljdCA9IDE7XG4gIHByaXZhdGUgbGFzdFBhaW50ZWRIZXhJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZWxhcHNlZFNlYyA9IDA7XG4gIHByaXZhdGUgd2F2ZXNUcmlnZ2VyZWQgPSAwO1xuICBwcml2YXRlIGF1dG9TdHJhaWdodGVuQ291bnQgPSAwO1xuICBwcml2YXRlIGNlcnRpZmllZFNjZW5hcmlvcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aGluSWRsZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0VmFsaWREaXN0cmljdHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBsYXN0V2FyblN0YXRlID0gZmFsc2U7XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgcHJpdmF0ZSByZW5kZXJlciE6IEhleE1hcFJlbmRlcmVyO1xuICBwcml2YXRlIGVjQ29udHJvbGxlciE6IEVsZWN0b3JhbENvbGxlZ2VDb250cm9sbGVyO1xuICBwcml2YXRlIGNhbnZhcyE6IEhUTUxDYW52YXNFbGVtZW50O1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVkaXN0cmljdFZpZXchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbGVjdG9yYWxWaWV3ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFiUmVkaXN0cmljdCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRhYkVsZWN0b3JhbCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNjZW5hcmlvVGFic0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJ1c2hCYXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpc3RyaWN0TGlzdEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9wVm90ZUJhckJsdWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwb3BWb3RlVGV4dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNlYXRCYXJCbHVlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2VhdEJhclRleHQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXN0b3J0aW9uTm90ZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGFjdFNjb3JlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wYWN0R3JhZGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXBhY3RGaWxsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnZW9tZXRyeVdhcm5FbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmaW5nRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2F2ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNlcnRpZnlCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY2VydE1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2VydEJvZHlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVNcyA9IDA7XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBIZXhNYXBSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5lY0NvbnRyb2xsZXIgPSBuZXcgRWxlY3RvcmFsQ29sbGVnZUNvbnRyb2xsZXIodGhpcy5lbGVjdG9yYWxWaWV3LCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RhYicpO1xuICAgIH0pO1xuXG4gICAgYXdhaXQgdGhpcy5zb3VuZC5wcmVsb2FkKCk7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9XG5cbiAgICB0aGlzLmxvYWRTY2VuYXJpb0J5SWQoU0NFTkFSSU9TWzBdLmlkLCBmYWxzZSk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3c7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLmhleGVzLCB0aGlzLm1ldHJpY3MsIHRoaXMuc2VsZWN0ZWREaXN0cmljdCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZXgtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLnJlZGlzdHJpY3RWaWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlZGlzdHJpY3QtdmlldycpITtcbiAgICB0aGlzLmVsZWN0b3JhbFZpZXcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWxlY3RvcmFsLXZpZXcnKSE7XG4gICAgdGhpcy50YWJSZWRpc3RyaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYi1yZWRpc3RyaWN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50YWJFbGVjdG9yYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFiLWVsZWN0b3JhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc2NlbmFyaW9UYWJzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NlbmFyaW8tdGFicycpITtcbiAgICB0aGlzLmJydXNoQmFyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJ1c2gtYmFyJykhO1xuICAgIHRoaXMuZGlzdHJpY3RMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzdHJpY3QtbGlzdCcpITtcbiAgICB0aGlzLnBvcFZvdGVCYXJCbHVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcC12b3RlLWJsdWUnKSE7XG4gICAgdGhpcy5wb3BWb3RlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb3Atdm90ZS10ZXh0JykhO1xuICAgIHRoaXMuc2VhdEJhckJsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VhdC1iYXItYmx1ZScpITtcbiAgICB0aGlzLnNlYXRCYXJUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYXQtYmFyLXRleHQnKSE7XG4gICAgdGhpcy5kaXN0b3J0aW9uTm90ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc3RvcnRpb24tbm90ZScpITtcbiAgICB0aGlzLmNvbXBhY3RTY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBhY3Qtc2NvcmUnKSE7XG4gICAgdGhpcy5jb21wYWN0R3JhZGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wYWN0LWdyYWRlJykhO1xuICAgIHRoaXMuY29tcGFjdEZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wYWN0LWZpbGwnKSE7XG4gICAgdGhpcy5nZW9tZXRyeVdhcm5FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnZW9tZXRyeS13YXJuJykhO1xuICAgIHRoaXMuYnJpZWZpbmdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1icmllZmluZycpITtcbiAgICB0aGlzLnRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWRpdG9yaWFsLXRvYXN0JykhO1xuICAgIHRoaXMud2F2ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2F2ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuY2VydGlmeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VydGlmeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuY2VydE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtbW9kYWwnKSE7XG4gICAgdGhpcy5jZXJ0Qm9keUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtYm9keScpITtcbiAgICB0aGlzLnNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3Qgc3RhcnRHYW1lID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QucmVtb3ZlKCdvbi10aXRsZScpO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RhYicpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1NlbGVjdCBhIGRpc3RyaWN0IGJydXNoICgxXHUyMDEzNCkgYW5kIGRyYWcgYWNyb3NzIGhleGVzIHRvIGRyYXcgZmFpciBib3JkZXJzLicsICdpbmZvJywgNC41KTtcbiAgICB9O1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRHYW1lKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5KSBzdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudGFiUmVkaXN0cmljdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0TW9kZSgncmVkaXN0cmljdCcpKTtcbiAgICB0aGlzLnRhYkVsZWN0b3JhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0TW9kZSgnZWxlY3RvcmFsJykpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdHJhaWdodGVuJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5ydW5BdXRvU3RyYWlnaHRlbihmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLndhdmVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAoIXRoaXMudHJpZ2dlck5leHRXYXZlKCkpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0FsbCBzdWJ1cmJhbiBjZW5zdXMgd2F2ZXMgZm9yIHRoaXMgc2NlbmFyaW8gaGF2ZSBhcnJpdmVkLicsICdpbmZvJywgMyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0YWInKTtcbiAgICAgIHRoaXMubG9hZFNjZW5hcmlvQnlJZCh0aGlzLnNjZW5hcmlvLmlkLCB0cnVlKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBSZXNldCAke3RoaXMuc2NlbmFyaW8ubmFtZX0uYCwgJ2luZm8nLCAyLjUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jZXJ0aWZ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdHRlbXB0Q2VydGlmeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gICAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VydC1uZXh0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jZXJ0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RhYicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNjZW5hcmlvSW5kZXggKyAxKSAlIFNDRU5BUklPUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRTY2VuYXJpb0J5SWQoU0NFTkFSSU9TW25leHRJZHhdLmlkLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VydC1lYycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRNb2RlKCdlbGVjdG9yYWwnKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VydC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0YWInKTtcbiAgICB9KTtcblxuICAgIC8vIFBvaW50ZXIgLyBUb3VjaCBkcmFnLXRvLXBhaW50IG9uIHRoZSBIZXggQ2FudmFzXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignY29udGV4dG1lbnUnLCAoZSkgPT4gZS5wcmV2ZW50RGVmYXVsdCgpKTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSAhPT0gJ3JlZGlzdHJpY3QnKSByZXR1cm47XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB0aGlzLmlzUGFpbnRpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5sYXN0UGFpbnRlZEhleElkID0gbnVsbDtcbiAgICAgIHRoaXMucGFpbnRNb2RlRGlzdHJpY3QgPSBlLmJ1dHRvbiA9PT0gMiA/IDAgOiB0aGlzLnNlbGVjdGVkRGlzdHJpY3Q7XG4gICAgICB0aGlzLnBhaW50QXRDbGllbnQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMubW9kZSAhPT0gJ3JlZGlzdHJpY3QnKSByZXR1cm47XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3QoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuaGV4ZXMpO1xuICAgICAgdGhpcy5yZW5kZXJlci5zZXRIb3ZlcmVkSGV4KGhpdCA/IGhpdC5pZCA6IG51bGwpO1xuICAgICAgaWYgKHRoaXMuaXNQYWludGluZyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMucGFpbnRBdENsaWVudChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmRQYWludCA9ICgpID0+IHtcbiAgICAgIHRoaXMuaXNQYWludGluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5sYXN0UGFpbnRlZEhleElkID0gbnVsbDtcbiAgICB9O1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZFBhaW50KTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kUGFpbnQpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0SG92ZXJlZEhleChudWxsKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzdGFydEdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gU3RyaW5nKHRoaXMuc2NlbmFyaW8ubnVtRGlzdHJpY3RzKSkge1xuICAgICAgICB0aGlzLnNlbGVjdERpc3RyaWN0KE51bWJlcihlLmtleSkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzAnIHx8IGUua2V5ID09PSAnZScgfHwgZS5rZXkgPT09ICdFJykge1xuICAgICAgICB0aGlzLnNlbGVjdERpc3RyaWN0KDApO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5ydW5BdXRvU3RyYWlnaHRlbihmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnYycgfHwgZS5rZXkgPT09ICdDJykge1xuICAgICAgICB0aGlzLmF0dGVtcHRDZXJ0aWZ5KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUodGhpcy5oZXhlcyk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBWaWV3TW9kZSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheSgndGFiJyk7XG4gICAgdGhpcy50YWJSZWRpc3RyaWN0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG1vZGUgPT09ICdyZWRpc3RyaWN0Jyk7XG4gICAgdGhpcy50YWJFbGVjdG9yYWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbW9kZSA9PT0gJ2VsZWN0b3JhbCcpO1xuICAgIHRoaXMucmVkaXN0cmljdFZpZXcuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbW9kZSAhPT0gJ3JlZGlzdHJpY3QnKTtcbiAgICB0aGlzLmVsZWN0b3JhbFZpZXcuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbW9kZSAhPT0gJ2VsZWN0b3JhbCcpO1xuICAgIGlmIChtb2RlID09PSAncmVkaXN0cmljdCcpIHtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbG9hZFNjZW5hcmlvQnlJZChpZDogc3RyaW5nLCBhbm5vdW5jZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IFNDRU5BUklPUy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IGlkKTtcbiAgICB0aGlzLnNjZW5hcmlvSW5kZXggPSBpZHggPj0gMCA/IGlkeCA6IDA7XG4gICAgdGhpcy5zY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNjZW5hcmlvSW5kZXhdO1xuICAgIHRoaXMuaGV4ZXMgPSBpbnN0YW50aWF0ZVNjZW5hcmlvSGV4ZXModGhpcy5zY2VuYXJpbyk7XG4gICAgdGhpcy5zZWxlY3RlZERpc3RyaWN0ID0gMTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICAgIHRoaXMud2F2ZXNUcmlnZ2VyZWQgPSAwO1xuICAgIHRoaXMudGhpbklkbGVUaW1lciA9IDA7XG4gICAgdGhpcy5sYXN0VmFsaWREaXN0cmljdHMuY2xlYXIoKTtcbiAgICB0aGlzLmxhc3RXYXJuU3RhdGUgPSBmYWxzZTtcblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIHRoaXMucmVuZGVyU2NlbmFyaW9UYWJzKCk7XG4gICAgdGhpcy5yZW5kZXJCcnVzaEJhcigpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJlci5maXRUb0hleGVzKHRoaXMuaGV4ZXMpO1xuXG4gICAgaWYgKGFubm91bmNlKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChgJHt0aGlzLnNjZW5hcmlvLm5hbWV9OiAke3RoaXMuc2NlbmFyaW8uc3VidGl0bGV9YCwgJ2luZm8nLCAzLjUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0RGlzdHJpY3QoZDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGQgPCAwIHx8IGQgPiB0aGlzLnNjZW5hcmlvLm51bURpc3RyaWN0cykgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWREaXN0cmljdCA9IGQ7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCd0YWInLCB7IHJhdGU6IDAuOTUgKyBkICogMC4wNiB9KTtcbiAgICB0aGlzLnJlbmRlckJydXNoQmFyKCk7XG4gIH1cblxuICBwcml2YXRlIHBhaW50QXRDbGllbnQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3QoY2xpZW50WCwgY2xpZW50WSwgdGhpcy5oZXhlcyk7XG4gICAgaWYgKCFoaXQgfHwgaGl0LmlkID09PSB0aGlzLmxhc3RQYWludGVkSGV4SWQpIHJldHVybjtcbiAgICB0aGlzLmxhc3RQYWludGVkSGV4SWQgPSBoaXQuaWQ7XG5cbiAgICBpZiAoaGl0LmRpc3RyaWN0ID09PSB0aGlzLnBhaW50TW9kZURpc3RyaWN0KSByZXR1cm47XG4gICAgaGl0LmRpc3RyaWN0ID0gdGhpcy5wYWludE1vZGVEaXN0cmljdDtcbiAgICB0aGlzLnRoaW5JZGxlVGltZXIgPSAwO1xuXG4gICAgaWYgKHRoaXMucGFpbnRNb2RlRGlzdHJpY3QgPT09IDApIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnZXJhc2UnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwYWludCcsIHsgcmF0ZTogMC45MiArIHRoaXMucGFpbnRNb2RlRGlzdHJpY3QgKiAwLjA3IH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIHRoaXMuY2hlY2tEaXN0cmljdEF1ZGlvRmVlZGJhY2soKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVNZXRyaWNzKCk6IHZvaWQge1xuICAgIHRoaXMubWV0cmljcyA9IGV2YWx1YXRlTWFwKFxuICAgICAgdGhpcy5oZXhlcyxcbiAgICAgIHRoaXMuc2NlbmFyaW8ubnVtRGlzdHJpY3RzLFxuICAgICAgdGhpcy5zY2VuYXJpby5wb3BUb2xlcmFuY2UsXG4gICAgICB0aGlzLnNjZW5hcmlvLm1pbkNvbXBhY3RuZXNzLFxuICAgICAgdGhpcy5zY2VuYXJpby5tYXhFZmZpY2llbmN5R2FwXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tEaXN0cmljdEF1ZGlvRmVlZGJhY2soKTogdm9pZCB7XG4gICAgY29uc3Qgbm93VmFsaWQgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5tZXRyaWNzLmRpc3RyaWN0cykge1xuICAgICAgaWYgKGQucG9wVmFsaWQgJiYgZC5jb250aWd1b3VzICYmICFkLnRvb1RoaW4pIHtcbiAgICAgICAgbm93VmFsaWQuYWRkKGQuZGlzdHJpY3QpO1xuICAgICAgICBpZiAoIXRoaXMubGFzdFZhbGlkRGlzdHJpY3RzLmhhcyhkLmRpc3RyaWN0KSkge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheSgnZGlzdHJpY3RfdmFsaWQnKTtcbiAgICAgICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1tkLmRpc3RyaWN0XTtcbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLnNwYXduQnVyc3QoZC5jZW50cm9pZFEsIGQuY2VudHJvaWRSLCBkYz8uc3Ryb2tlID8/ICcjMzREMzk5JywgMTQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubGFzdFZhbGlkRGlzdHJpY3RzID0gbm93VmFsaWQ7XG5cbiAgICBjb25zdCB3YXJuTm93ID0gdGhpcy5tZXRyaWNzLnRoaW5EaXN0cmljdHMubGVuZ3RoID4gMCB8fCB0aGlzLm1ldHJpY3Muc3BsaXREaXN0cmljdHMubGVuZ3RoID4gMDtcbiAgICBpZiAod2Fybk5vdyAmJiAhdGhpcy5sYXN0V2FyblN0YXRlKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3dhcm5pbmcnKTtcbiAgICB9XG4gICAgdGhpcy5sYXN0V2FyblN0YXRlID0gd2Fybk5vdztcbiAgfVxuXG4gIHB1YmxpYyBydW5BdXRvU3RyYWlnaHRlbihmcm9tRmFpbGVkQ2hlY2s6IGJvb2xlYW4pOiBTdHJhaWdodGVuUmVzdWx0IHtcbiAgICBjb25zdCByZXMgPSBhdXRvU3RyYWlnaHRlbk9uZUJvcmRlcihcbiAgICAgIHRoaXMuaGV4ZXMsXG4gICAgICB0aGlzLnNjZW5hcmlvLm51bURpc3RyaWN0cyxcbiAgICAgIHRoaXMuc2NlbmFyaW8ucG9wVG9sZXJhbmNlLFxuICAgICAgdGhpcy5zY2VuYXJpby5taW5Db21wYWN0bmVzcyxcbiAgICAgIHRoaXMuc2NlbmFyaW8ubWF4RWZmaWNpZW5jeUdhcFxuICAgICk7XG4gICAgaWYgKHJlcy5hcHBsaWVkKSB7XG4gICAgICB0aGlzLmF1dG9TdHJhaWdodGVuQ291bnQrKztcbiAgICAgIHRoaXMuc291bmQucGxheSgnc3RyYWlnaHRlbicpO1xuICAgICAgdGhpcy5yZW5kZXJlci5zcGF3bkJ1cnN0KHJlcy5xLCByZXMuciwgJyNGQkJGMjQnLCAxNik7XG4gICAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICBjb25zdCBwcmVmaXggPSBmcm9tRmFpbGVkQ2hlY2sgPyAnQ2hlY2sgRmFpbGVkIFx1MjE5MiAnIDogJyc7XG4gICAgICB0aGlzLnNob3dUb2FzdChgJHtwcmVmaXh9JHtyZXMubWVzc2FnZX1gLCAnZ29sZCcsIDQuNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KHJlcy5tZXNzYWdlLCAnd2FybicsIDMuNSk7XG4gICAgfVxuICAgIHJldHVybiByZXM7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlck5leHRXYXZlKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLndhdmVzVHJpZ2dlcmVkID49IHRoaXMuc2NlbmFyaW8ud2F2ZXMubGVuZ3RoKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgd2F2ZSA9IHRoaXMuc2NlbmFyaW8ud2F2ZXNbdGhpcy53YXZlc1RyaWdnZXJlZF07XG4gICAgdGhpcy53YXZlc1RyaWdnZXJlZCsrO1xuXG4gICAgZm9yIChjb25zdCBjaCBvZiB3YXZlLmNoYW5nZXMpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuaGV4ZXMuZmluZCgoaCkgPT4gaC5xID09PSBjaC5xICYmIGguciA9PT0gY2gucik7XG4gICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgIHRhcmdldC5wb3AgPSBNYXRoLm1heCg0LCB0YXJnZXQucG9wICsgY2gucG9wRGVsdGEpO1xuICAgICAgICB0YXJnZXQuYmx1ZVNoYXJlID0gTWF0aC5tYXgoMC4xOCwgTWF0aC5taW4oMC44NiwgdGFyZ2V0LmJsdWVTaGFyZSArIGNoLmJsdWVEZWx0YSkpO1xuICAgICAgICB0YXJnZXQuZ3Jvd3RoUHVsc2UgPSAzLjI7XG4gICAgICAgIHRhcmdldC5sYXN0R3Jvd3RoRGVsdGEgPSBjaC5wb3BEZWx0YTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3bkJ1cnN0KHRhcmdldC5xLCB0YXJnZXQuciwgJyMzNEQzOTknLCAxMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zb3VuZC5wbGF5KCdib29tJyk7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnNob3dUb2FzdChgJHt3YXZlLnRpdGxlfTogJHt3YXZlLmRlc2NyaXB0aW9ufWAsICdncm93dGgnLCA1LjIpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGF0dGVtcHRDZXJ0aWZ5KCk6IGJvb2xlYW4ge1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIGlmICh0aGlzLm1ldHJpY3MuY2FuQ2VydGlmeSkge1xuICAgICAgY29uc3QgYm9udXMgPSBNYXRoLnJvdW5kKFxuICAgICAgICAxMDAwICsgdGhpcy5tZXRyaWNzLmF2Z0NvbXBhY3RuZXNzICogNSAtIHRoaXMubWV0cmljcy5lZmZpY2llbmN5R2FwICogODAwXG4gICAgICApO1xuICAgICAgaWYgKCF0aGlzLmNlcnRpZmllZFNjZW5hcmlvcy5oYXModGhpcy5zY2VuYXJpby5pZCkpIHtcbiAgICAgICAgdGhpcy5jZXJ0aWZpZWRTY2VuYXJpb3MuYWRkKHRoaXMuc2NlbmFyaW8uaWQpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IE1hdGgubWF4KDUwMCwgYm9udXMpO1xuICAgICAgfVxuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd2aWN0b3J5Jyk7XG4gICAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5tZXRyaWNzLmRpc3RyaWN0cykge1xuICAgICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1tkLmRpc3RyaWN0XTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3bkJ1cnN0KGQuY2VudHJvaWRRLCBkLmNlbnRyb2lkUiwgZGM/LnN0cm9rZSA/PyAnIzM4QkRGOCcsIDE4KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyU2NlbmFyaW9UYWJzKCk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgICB0aGlzLmNlcnRCb2R5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8cCBjbGFzcz1cImNlcnQtbGVhZFwiPjxzdHJvbmc+JHt0aGlzLnNjZW5hcmlvLm5hbWV9PC9zdHJvbmc+IHBhc3NlZCBhbGwgTm9ucGFydGlzYW4gQ29tbWlzc2lvbiBzdGFuZGFyZHMhPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1zdGF0c1wiPlxuICAgICAgICAgIDxkaXY+PHNwYW4+R2VvbWV0cnkgUmF0aW5nPC9zcGFuPjxzdHJvbmc+JHt0aGlzLm1ldHJpY3MuZ2VvbWV0cnlHcmFkZX0gKCR7dGhpcy5tZXRyaWNzLmF2Z0NvbXBhY3RuZXNzfSUpPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj48c3Bhbj5FZmZpY2llbmN5IEdhcDwvc3Bhbj48c3Ryb25nPiR7KHRoaXMubWV0cmljcy5lZmZpY2llbmN5R2FwICogMTAwKS50b0ZpeGVkKDEpfSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2PjxzcGFuPlByb2plY3RlZCBTZWF0czwvc3Bhbj48c3Ryb25nPiR7dGhpcy5tZXRyaWNzLmJsdWVTZWF0c30gQmx1ZSBcdTAwQjcgJHt0aGlzLm1ldHJpY3MuY29yYWxTZWF0c30gQ29yYWw8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2PjxzcGFuPkNvbW1pc3Npb24gU2NvcmU8L3NwYW4+PHN0cm9uZz4rJHtNYXRoLm1heCg1MDAsIGJvbnVzKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5jZXJ0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBGYWlsZWQgZmFpcm5lc3MvY29tcGFjdG5lc3MgY2hlY2sgLT4gYXV0b21hdGljYWxseSBzdHJhaWdodGVuIG9uZSBtZXNzeSBib3JkZXIhXG4gICAgY29uc3QgcmVhc29uID0gdGhpcy5tZXRyaWNzLmZhaWxSZWFzb25zWzBdID8/ICdGYWlybmVzcyBjaGVjayBmYWlsZWQuJztcbiAgICBpZiAoXG4gICAgICB0aGlzLm1ldHJpY3MudGhpbkRpc3RyaWN0cy5sZW5ndGggPiAwIHx8XG4gICAgICB0aGlzLm1ldHJpY3Muc3BsaXREaXN0cmljdHMubGVuZ3RoID4gMCB8fFxuICAgICAgdGhpcy5tZXRyaWNzLmF2Z0NvbXBhY3RuZXNzIDwgdGhpcy5zY2VuYXJpby5taW5Db21wYWN0bmVzcyB8fFxuICAgICAgdGhpcy5tZXRyaWNzLmVmZmljaWVuY3lHYXAgPiB0aGlzLnNjZW5hcmlvLm1heEVmZmljaWVuY3lHYXBcbiAgICApIHtcbiAgICAgIGNvbnN0IHN0cmFpZ2h0ZW5lZCA9IHRoaXMucnVuQXV0b1N0cmFpZ2h0ZW4odHJ1ZSk7XG4gICAgICBpZiAoIXN0cmFpZ2h0ZW5lZC5hcHBsaWVkKSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnd2FybmluZycpO1xuICAgICAgICB0aGlzLnNob3dUb2FzdChgQ2VydGlmaWNhdGlvbiBibG9ja2VkOiAke3JlYXNvbn1gLCAnd2FybicsIDQuNSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnd2FybmluZycpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoYENlcnRpZmljYXRpb24gYmxvY2tlZDogJHtyZWFzb259YCwgJ3dhcm4nLCA0LjUpO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci51cGRhdGUoZHQsIHRoaXMuaGV4ZXMpO1xuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSAhPT0gJ3JlZGlzdHJpY3QnKSByZXR1cm47XG5cbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG5cbiAgICAvLyBDaGVjayBzY2hlZHVsZWQgbWlkLWdhbWUgc3VidXJiYW4gZ3Jvd3RoIHdhdmVzXG4gICAgaWYgKHRoaXMud2F2ZXNUcmlnZ2VyZWQgPCB0aGlzLnNjZW5hcmlvLndhdmVzLmxlbmd0aCkge1xuICAgICAgY29uc3QgbmV4dFdhdmUgPSB0aGlzLnNjZW5hcmlvLndhdmVzW3RoaXMud2F2ZXNUcmlnZ2VyZWRdO1xuICAgICAgaWYgKHRoaXMuZWxhcHNlZFNlYyA+PSBuZXh0V2F2ZS50cmlnZ2VyQXRTZWMpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyTmV4dFdhdmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBdXRvbWF0aWMgYm9yZGVyLXN0cmFpZ2h0ZW4gYXNzaXN0IGlmIGEgZGlzdHJpY3QgaGFzIGEgc2V2ZXJlbHkgdGhpbiBnZXJyeW1hbmRlciBhcm1cbiAgICBpZiAoXG4gICAgICAhdGhpcy5pc1BhaW50aW5nICYmXG4gICAgICB0aGlzLm1ldHJpY3MuYXNzaWduZWRIZXhlcyA+PSBNYXRoLmZsb29yKHRoaXMuaGV4ZXMubGVuZ3RoICogMC42NSkgJiZcbiAgICAgICh0aGlzLm1ldHJpY3MubWluQ29tcGFjdG5lc3MgPiAwICYmIHRoaXMubWV0cmljcy5taW5Db21wYWN0bmVzcyA8IDU0KVxuICAgICkge1xuICAgICAgdGhpcy50aGluSWRsZVRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMudGhpbklkbGVUaW1lciA+PSAzLjIpIHtcbiAgICAgICAgdGhpcy50aGluSWRsZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5ydW5BdXRvU3RyYWlnaHRlbih0cnVlKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aGluSWRsZVRpbWVyID0gMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5hcmlvVGFicygpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5hcmlvVGFic0VsLmlubmVySFRNTCA9IFNDRU5BUklPUy5tYXAoKHMpID0+IHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHMuaWQgPT09IHRoaXMuc2NlbmFyaW8uaWQ7XG4gICAgICBjb25zdCBkb25lID0gdGhpcy5jZXJ0aWZpZWRTY2VuYXJpb3MuaGFzKHMuaWQpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzY2VuYXJpby10YWIgJHthY3RpdmUgPyAnYWN0aXZlJyA6ICcnfSAke2RvbmUgPyAnZG9uZScgOiAnJ31cIiBkYXRhLXNjZW5hcmlvPVwiJHtzLmlkfVwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3QtdGl0bGVcIj4ke2RvbmUgPyAnXHUyNzEzICcgOiAnJ30ke3MubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdC1zdWJcIj4ke3Muc3VidGl0bGV9PC9zcGFuPlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLnNjZW5hcmlvVGFic0VsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1zY2VuYXJpb10nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RhYicpO1xuICAgICAgICB0aGlzLmxvYWRTY2VuYXJpb0J5SWQoYnRuLmRhdGFzZXQuc2NlbmFyaW8hLCB0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCcnVzaEJhcigpOiB2b2lkIHtcbiAgICBjb25zdCBpdGVtczogc3RyaW5nW10gPSBbXTtcbiAgICBmb3IgKGxldCBkID0gMTsgZCA8PSB0aGlzLnNjZW5hcmlvLm51bURpc3RyaWN0czsgZCsrKSB7XG4gICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1tkXTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc2VsZWN0ZWREaXN0cmljdCA9PT0gZDtcbiAgICAgIGl0ZW1zLnB1c2goYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJydXNoLWJ0biAke2FjdGl2ZSA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1icnVzaD1cIiR7ZH1cIiBzdHlsZT1cIi0tYi1jb2xvcjoke2RjLnN0cm9rZX1cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJydXNoLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2RjLnN0cm9rZX1cIj48L3NwYW4+XG4gICAgICAgICAgPHNwYW4+RCR7ZH08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYCk7XG4gICAgfVxuICAgIGl0ZW1zLnB1c2goYFxuICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJicnVzaC1idG4gZXJhc2UgJHt0aGlzLnNlbGVjdGVkRGlzdHJpY3QgPT09IDAgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtYnJ1c2g9XCIwXCIgc3R5bGU9XCItLWItY29sb3I6Izk0QTNCOFwiPlxuICAgICAgICA8c3Bhbj5FcmFzZTwvc3Bhbj5cbiAgICAgIDwvYnV0dG9uPlxuICAgIGApO1xuXG4gICAgdGhpcy5icnVzaEJhckVsLmlubmVySFRNTCA9IGl0ZW1zLmpvaW4oJycpO1xuICAgIHRoaXMuYnJ1c2hCYXJFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtYnJ1c2hdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3REaXN0cmljdChOdW1iZXIoYnRuLmRhdGFzZXQuYnJ1c2gpKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMubWV0cmljcztcbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBgU2NvcmUgJHt0aGlzLnNjb3JlfWA7XG4gICAgdGhpcy5icmllZmluZ0VsLnRleHRDb250ZW50ID0gdGhpcy5zY2VuYXJpby5icmllZmluZztcblxuICAgIC8vIFBvcHVsYXIgdm90ZSBiYXJcbiAgICBjb25zdCBzdGF0ZUJsdWVQY3QgPSBtLnN0YXRlQmx1ZVNoYXJlICogMTAwO1xuICAgIGNvbnN0IHN0YXRlQ29yYWxQY3QgPSAxMDAgLSBzdGF0ZUJsdWVQY3Q7XG4gICAgdGhpcy5wb3BWb3RlQmFyQmx1ZS5zdHlsZS53aWR0aCA9IGAke3N0YXRlQmx1ZVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMucG9wVm90ZVRleHQudGV4dENvbnRlbnQgPSBgQmx1ZSAke3N0YXRlQmx1ZVBjdC50b0ZpeGVkKDEpfSUgXHUwMEI3IENvcmFsICR7c3RhdGVDb3JhbFBjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgLy8gUHJvamVjdGVkIHNlYXRzIGJhclxuICAgIGNvbnN0IHRvdGFsRGVjaWRlZCA9IE1hdGgubWF4KDEsIG0uYmx1ZVNlYXRzICsgbS5jb3JhbFNlYXRzKTtcbiAgICBjb25zdCBzZWF0Qmx1ZVBjdCA9IChtLmJsdWVTZWF0cyAvIHRvdGFsRGVjaWRlZCkgKiAxMDA7XG4gICAgdGhpcy5zZWF0QmFyQmx1ZS5zdHlsZS53aWR0aCA9IGAke20uYmx1ZVNlYXRzICsgbS5jb3JhbFNlYXRzID09PSAwID8gNTAgOiBzZWF0Qmx1ZVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuc2VhdEJhclRleHQudGV4dENvbnRlbnQgPSBgJHttLmJsdWVTZWF0c30gQmx1ZSBcdTAwQjcgJHttLmNvcmFsU2VhdHN9IENvcmFsJHttLnRpZVNlYXRzID4gMCA/IGAgXHUwMEI3ICR7bS50aWVTZWF0c30gVGllYCA6ICcnfWA7XG5cbiAgICAvLyBEaXN0b3J0aW9uIC8gRWZmaWNpZW5jeSBnYXAgY2FsbG91dFxuICAgIGNvbnN0IGdhcFBjdCA9IChtLmVmZmljaWVuY3lHYXAgKiAxMDApLnRvRml4ZWQoMSk7XG4gICAgY29uc3QgZ2FwQmFkID0gbS5hbGxBc3NpZ25lZCAmJiBtLmVmZmljaWVuY3lHYXAgPiB0aGlzLnNjZW5hcmlvLm1heEVmZmljaWVuY3lHYXA7XG4gICAgdGhpcy5kaXN0b3J0aW9uTm90ZUVsLnRleHRDb250ZW50ID0gYCR7bS5kaXN0b3J0aW9uTm90ZX0gKEdhcDogJHtnYXBQY3R9JSlgO1xuICAgIHRoaXMuZGlzdG9ydGlvbk5vdGVFbC5jbGFzc05hbWUgPSBgbWV0cmljLW5vdGUgJHtnYXBCYWQgPyAnd2FybicgOiBtLmFsbEFzc2lnbmVkID8gJ29rJyA6ICcnfWA7XG5cbiAgICAvLyBDb21wYWN0bmVzcyBnYXVnZVxuICAgIHRoaXMuY29tcGFjdFNjb3JlRWwudGV4dENvbnRlbnQgPSBgJHttLmF2Z0NvbXBhY3RuZXNzfSVgO1xuICAgIHRoaXMuY29tcGFjdEdyYWRlRWwudGV4dENvbnRlbnQgPSBtLmdlb21ldHJ5R3JhZGU7XG4gICAgdGhpcy5jb21wYWN0R3JhZGVFbC5jbGFzc05hbWUgPSBgZ3JhZGUtYmFkZ2UgZ3JhZGUtJHttLmdlb21ldHJ5R3JhZGUudG9Mb3dlckNhc2UoKX1gO1xuICAgIHRoaXMuY29tcGFjdEZpbGxFbC5zdHlsZS53aWR0aCA9IGAke20uYXZnQ29tcGFjdG5lc3N9JWA7XG4gICAgdGhpcy5jb21wYWN0RmlsbEVsLmNsYXNzTmFtZSA9IGBnYXVnZS1maWxsICR7XG4gICAgICBtLmF2Z0NvbXBhY3RuZXNzID49IDc0ID8gJ2dvb2QnIDogbS5hdmdDb21wYWN0bmVzcyA+PSA2MiA/ICdtaWQnIDogJ2JhZCdcbiAgICB9YDtcblxuICAgIGlmIChtLnNwbGl0RGlzdHJpY3RzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwudGV4dENvbnRlbnQgPSBgU3BsaXQgSXNsYW5kOiAke20uc3BsaXREaXN0cmljdHMubWFwKChkKSA9PiBgRCR7ZH1gKS5qb2luKCcsICcpfSBtdXN0IGJlIGNvbnRpZ3VvdXMhYDtcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwuY2xhc3NOYW1lID0gJ2dlby13YXJuIGFsZXJ0JztcbiAgICB9IGVsc2UgaWYgKG0udGhpbkRpc3RyaWN0cy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmdlb21ldHJ5V2FybkVsLnRleHRDb250ZW50ID0gYFRvbyBUaGluOiAke20udGhpbkRpc3RyaWN0cy5tYXAoKGQpID0+IGBEJHtkfWApLmpvaW4oJywgJyl9IHN0cmV0Y2hlZCBsaWtlIGEgZ2VycnltYW5kZXIhYDtcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwuY2xhc3NOYW1lID0gJ2dlby13YXJuIGFsZXJ0JztcbiAgICB9IGVsc2UgaWYgKG0uYWxsQXNzaWduZWQpIHtcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwudGV4dENvbnRlbnQgPSAnR2VvbWV0cnkgY29tcGFjdCAmIGNvbnRpZ3VvdXMuJztcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwuY2xhc3NOYW1lID0gJ2dlby13YXJuIG9rJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nZW9tZXRyeVdhcm5FbC50ZXh0Q29udGVudCA9IGBBc3NpZ24gJHttLnRvdGFsSGV4ZXMgLSBtLmFzc2lnbmVkSGV4ZXN9IG1vcmUgcHJlY2luY3RzIFx1MDBCNyBJZGVhbCAke01hdGgucm91bmQobS5pZGVhbFBvcCl9ayAoXHUwMEIxNSUpYDtcbiAgICAgIHRoaXMuZ2VvbWV0cnlXYXJuRWwuY2xhc3NOYW1lID0gJ2dlby13YXJuJztcbiAgICB9XG5cbiAgICAvLyBEaXN0cmljdCByb3N0ZXJcbiAgICBjb25zdCBpZGVhbCA9IE1hdGgucm91bmQobS5pZGVhbFBvcCk7XG4gICAgdGhpcy5kaXN0cmljdExpc3RFbC5pbm5lckhUTUwgPSBtLmRpc3RyaWN0c1xuICAgICAgLm1hcCgoZCkgPT4ge1xuICAgICAgICBjb25zdCBkYyA9IERJU1RSSUNUX0NPTE9SU1tkLmRpc3RyaWN0XTtcbiAgICAgICAgY29uc3QgZGlmZlBjdCA9IE1hdGgucm91bmQoZC5wb3BEaWZmUGN0ICogMTAwKTtcbiAgICAgICAgY29uc3QgZGlmZlNpZ24gPSBkaWZmUGN0ID4gMCA/IGArJHtkaWZmUGN0fSVgIDogYCR7ZGlmZlBjdH0lYDtcbiAgICAgICAgY29uc3Qgc3RhdHVzQ2xzID0gIWQuY29udGlndW91cyB8fCBkLnRvb1RoaW4gPyAnZXJyJyA6IGQucG9wVmFsaWQgPyAnb2snIDogJ21pZCc7XG4gICAgICAgIGNvbnN0IHdpbkJhZGdlID1cbiAgICAgICAgICBkLmhleENvdW50ID09PSAwXG4gICAgICAgICAgICA/ICdFbXB0eSdcbiAgICAgICAgICAgIDogZC53aW5uZXIgPT09ICdibHVlJ1xuICAgICAgICAgICAgPyBgQmx1ZSAke01hdGgucm91bmQoZC5ibHVlU2hhcmUgKiAxMDApfSVgXG4gICAgICAgICAgICA6IGQud2lubmVyID09PSAnY29yYWwnXG4gICAgICAgICAgICA/IGBDb3JhbCAke01hdGgucm91bmQoKDEgLSBkLmJsdWVTaGFyZSkgKiAxMDApfSVgXG4gICAgICAgICAgICA6ICdUaWUgNTAlJztcbiAgICAgICAgY29uc3Qgd2luQ2xzID0gZC5oZXhDb3VudCA9PT0gMCA/ICcnIDogZC53aW5uZXI7XG4gICAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc2VsZWN0ZWREaXN0cmljdCA9PT0gZC5kaXN0cmljdDtcblxuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiZGlzdC1yb3cgJHthY3RpdmUgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1waWNrLWRpc3Q9XCIke2QuZGlzdHJpY3R9XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRpc3QtY2hpcFwiIHN0eWxlPVwiYm9yZGVyLWNvbG9yOiR7ZGMuc3Ryb2tlfTtjb2xvcjoke2RjLnN0cm9rZX1cIj5EJHtkLmRpc3RyaWN0fTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZGlzdC1wb3AgJHtzdGF0dXNDbHN9XCI+JHtkLnBvcH1rIDxzbWFsbD4oJHtkaWZmU2lnbn0pPC9zbWFsbD48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRpc3Qtd2luICR7d2luQ2xzfVwiPiR7d2luQmFkZ2V9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkaXN0LWNvbXAgJHtkLnRvb1RoaW4gPyAnZXJyJyA6ICcnfVwiPiR7ZC5jb21wYWN0bmVzc30lPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuZGlzdHJpY3RMaXN0RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXBpY2stZGlzdF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZWxlY3REaXN0cmljdChOdW1iZXIoYnRuLmRhdGFzZXQucGlja0Rpc3QpKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gV2F2ZSBidXR0b24gc3RhdGVcbiAgICBjb25zdCByZW1haW5pbmdXYXZlcyA9IHRoaXMuc2NlbmFyaW8ud2F2ZXMubGVuZ3RoIC0gdGhpcy53YXZlc1RyaWdnZXJlZDtcbiAgICB0aGlzLndhdmVCdG4udGV4dENvbnRlbnQgPVxuICAgICAgcmVtYWluaW5nV2F2ZXMgPiAwID8gYENlbnN1cyBXYXZlICgke3JlbWFpbmluZ1dhdmVzfSlgIDogJ0NlbnN1cyBDb21wbGV0ZSc7XG4gICAgdGhpcy53YXZlQnRuLmRpc2FibGVkID0gcmVtYWluaW5nV2F2ZXMgPD0gMDtcblxuICAgIC8vIENlcnRpZnkgQ1RBIHN0YXRlXG4gICAgdGhpcy5jZXJ0aWZ5QnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgbS5jYW5DZXJ0aWZ5KTtcbiAgICB0aGlzLmNlcnRpZnlCdG4udGV4dENvbnRlbnQgPSBtLmNhbkNlcnRpZnlcbiAgICAgID8gJ0NlcnRpZnkgRmFpciBNYXAgXHUyNzEzJ1xuICAgICAgOiBgQ2VydGlmeSAoJHtpZGVhbH1rIHRhcmdldClgO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdnb2xkJyB8ICdncm93dGgnLCBzZWMgPSAzLjgpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtc2c7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTmFtZSA9IGBlZGl0b3JpYWwtdG9hc3QgdmlzaWJsZSAke3RvbmV9YDtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSBzZWM7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgbW9kZTogc2VsZi5tb2RlLFxuICAgICAgICAgIHNjZW5hcmlvSWQ6IHNlbGYuc2NlbmFyaW8uaWQsXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgY2VydGlmaWVkQ291bnQ6IHNlbGYuY2VydGlmaWVkU2NlbmFyaW9zLnNpemUsXG4gICAgICAgICAgc2VsZWN0ZWREaXN0cmljdDogc2VsZi5zZWxlY3RlZERpc3RyaWN0LFxuICAgICAgICAgIGFzc2lnbmVkSGV4ZXM6IHNlbGYubWV0cmljcy5hc3NpZ25lZEhleGVzLFxuICAgICAgICAgIHRvdGFsSGV4ZXM6IHNlbGYubWV0cmljcy50b3RhbEhleGVzLFxuICAgICAgICAgIGF2Z0NvbXBhY3RuZXNzOiBzZWxmLm1ldHJpY3MuYXZnQ29tcGFjdG5lc3MsXG4gICAgICAgICAgZWZmaWNpZW5jeUdhcDogTnVtYmVyKHNlbGYubWV0cmljcy5lZmZpY2llbmN5R2FwLnRvRml4ZWQoMykpLFxuICAgICAgICAgIGNhbkNlcnRpZnk6IHNlbGYubWV0cmljcy5jYW5DZXJ0aWZ5LFxuICAgICAgICAgIHdhdmVzVHJpZ2dlcmVkOiBzZWxmLndhdmVzVHJpZ2dlcmVkLFxuICAgICAgICAgIGF1dG9TdHJhaWdodGVuQ291bnQ6IHNlbGYuYXV0b1N0cmFpZ2h0ZW5Db3VudCxcbiAgICAgICAgICBwbGF5ZXI6IHsgeDogc2VsZi5zZWxlY3RlZERpc3RyaWN0LCB5OiBzZWxmLm1ldHJpY3MuYXNzaWduZWRIZXhlcyB9LFxuICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gMzApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyZXIucmVuZGVyKHNlbGYuaGV4ZXMsIHNlbGYubWV0cmljcywgc2VsZi5zZWxlY3RlZERpc3RyaWN0KTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzZXRNb2RlKG1vZGU6IFZpZXdNb2RlKSB7XG4gICAgICAgIHNlbGYuc2V0TW9kZShtb2RlKTtcbiAgICAgIH0sXG4gICAgICBsb2FkU2NlbmFyaW8oaWQ6IHN0cmluZykge1xuICAgICAgICBzZWxmLmxvYWRTY2VuYXJpb0J5SWQoaWQsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyU3RyYWlnaHRlbigpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYucnVuQXV0b1N0cmFpZ2h0ZW4oZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIHRyaWdnZXJOZXh0V2F2ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYudHJpZ2dlck5leHRXYXZlKCk7XG4gICAgICB9LFxuICAgICAgY2VydGlmeSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuYXR0ZW1wdENlcnRpZnkoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgQmFsbG90Qm9yZGVyc0FwcCgpO1xuYXBwLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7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

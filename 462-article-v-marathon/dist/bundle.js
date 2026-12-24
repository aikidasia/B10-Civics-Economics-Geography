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

  // src/engine/audio.ts
  var CivicAudio = class {
    audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: "article_v_marathon_muted",
      defaultSfxMinGapMs: 55
    });
    loaded = false;
    startedBgm = false;
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/civic_bgm.mp3",
        click: "assets/audio/sfx_click.wav",
        parchment: "assets/audio/sfx_parchment.wav",
        flip: "assets/audio/sfx_flip.wav",
        chime: "assets/audio/sfx_chime.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        alert: "assets/audio/sfx_alert.wav",
        victory: "assets/audio/sfx_victory.wav",
        archive: "assets/audio/sfx_archive.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.startedBgm) {
        this.startedBgm = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 700 });
      }
    }
    play(name, rate = 1) {
      this.audio.playSfx(name, { rate, jitter: 0.03 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/states.ts
  var STATE_SEEDS = [
    // Row 0
    { code: "AK", name: "Alaska", col: 0, row: 0, houseSeats: 1, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 46 },
    { code: "ME", name: "Maine", col: 10, row: 0, houseSeats: 2, region: "Northeast", urbanRural: "rural", sizeBloc: "small", baseSupport: 54 },
    // Row 1
    { code: "VT", name: "Vermont", col: 9, row: 1, houseSeats: 1, region: "Northeast", urbanRural: "rural", sizeBloc: "small", baseSupport: 55 },
    { code: "NH", name: "New Hampshire", col: 10, row: 1, houseSeats: 2, region: "Northeast", urbanRural: "rural", sizeBloc: "small", baseSupport: 52 },
    // Row 2
    { code: "WA", name: "Washington", col: 0, row: 2, houseSeats: 10, region: "West", urbanRural: "urban", sizeBloc: "large", baseSupport: 55 },
    { code: "ID", name: "Idaho", col: 1, row: 2, houseSeats: 2, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 44 },
    { code: "MT", name: "Montana", col: 2, row: 2, houseSeats: 2, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 46 },
    { code: "ND", name: "North Dakota", col: 3, row: 2, houseSeats: 1, region: "Midwest", urbanRural: "rural", sizeBloc: "small", baseSupport: 43 },
    { code: "MN", name: "Minnesota", col: 4, row: 2, houseSeats: 8, region: "Midwest", urbanRural: "urban", sizeBloc: "large", baseSupport: 54 },
    { code: "WI", name: "Wisconsin", col: 5, row: 2, houseSeats: 8, region: "Midwest", urbanRural: "rural", sizeBloc: "large", baseSupport: 51 },
    { code: "MI", name: "Michigan", col: 6, row: 2, houseSeats: 13, region: "Midwest", urbanRural: "urban", sizeBloc: "large", baseSupport: 53 },
    { code: "NY", name: "New York", col: 8, row: 2, houseSeats: 26, region: "Northeast", urbanRural: "urban", sizeBloc: "large", baseSupport: 56 },
    { code: "MA", name: "Massachusetts", col: 9, row: 2, houseSeats: 9, region: "Northeast", urbanRural: "urban", sizeBloc: "large", baseSupport: 57 },
    { code: "RI", name: "Rhode Island", col: 10, row: 2, houseSeats: 2, region: "Northeast", urbanRural: "urban", sizeBloc: "small", baseSupport: 55 },
    // Row 3
    { code: "OR", name: "Oregon", col: 0, row: 3, houseSeats: 6, region: "West", urbanRural: "urban", sizeBloc: "small", baseSupport: 54 },
    { code: "NV", name: "Nevada", col: 1, row: 3, houseSeats: 4, region: "West", urbanRural: "urban", sizeBloc: "small", baseSupport: 52 },
    { code: "WY", name: "Wyoming", col: 2, row: 3, houseSeats: 1, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 42 },
    { code: "SD", name: "South Dakota", col: 3, row: 3, houseSeats: 1, region: "Midwest", urbanRural: "rural", sizeBloc: "small", baseSupport: 44 },
    { code: "IA", name: "Iowa", col: 4, row: 3, houseSeats: 4, region: "Midwest", urbanRural: "rural", sizeBloc: "small", baseSupport: 49 },
    { code: "IL", name: "Illinois", col: 5, row: 3, houseSeats: 17, region: "Midwest", urbanRural: "urban", sizeBloc: "large", baseSupport: 55 },
    { code: "IN", name: "Indiana", col: 6, row: 3, houseSeats: 9, region: "Midwest", urbanRural: "rural", sizeBloc: "large", baseSupport: 47 },
    { code: "OH", name: "Ohio", col: 7, row: 3, houseSeats: 15, region: "Midwest", urbanRural: "rural", sizeBloc: "large", baseSupport: 50 },
    { code: "PA", name: "Pennsylvania", col: 8, row: 3, houseSeats: 17, region: "Northeast", urbanRural: "urban", sizeBloc: "large", baseSupport: 53 },
    { code: "NJ", name: "New Jersey", col: 9, row: 3, houseSeats: 12, region: "Northeast", urbanRural: "urban", sizeBloc: "large", baseSupport: 56 },
    { code: "CT", name: "Connecticut", col: 10, row: 3, houseSeats: 5, region: "Northeast", urbanRural: "urban", sizeBloc: "small", baseSupport: 55 },
    // Row 4
    { code: "CA", name: "California", col: 0, row: 4, houseSeats: 52, region: "West", urbanRural: "urban", sizeBloc: "large", baseSupport: 56 },
    { code: "UT", name: "Utah", col: 1, row: 4, houseSeats: 4, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 47 },
    { code: "CO", name: "Colorado", col: 2, row: 4, houseSeats: 8, region: "West", urbanRural: "urban", sizeBloc: "large", baseSupport: 54 },
    { code: "NE", name: "Nebraska", col: 3, row: 4, houseSeats: 3, region: "Midwest", urbanRural: "rural", sizeBloc: "small", baseSupport: 46 },
    { code: "MO", name: "Missouri", col: 4, row: 4, houseSeats: 8, region: "Midwest", urbanRural: "rural", sizeBloc: "large", baseSupport: 47 },
    { code: "KY", name: "Kentucky", col: 5, row: 4, houseSeats: 6, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 45 },
    { code: "WV", name: "West Virginia", col: 6, row: 4, houseSeats: 2, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 44 },
    { code: "VA", name: "Virginia", col: 7, row: 4, houseSeats: 11, region: "South", urbanRural: "urban", sizeBloc: "large", baseSupport: 53 },
    { code: "MD", name: "Maryland", col: 8, row: 4, houseSeats: 8, region: "South", urbanRural: "urban", sizeBloc: "large", baseSupport: 55 },
    { code: "DE", name: "Delaware", col: 9, row: 4, houseSeats: 1, region: "South", urbanRural: "urban", sizeBloc: "small", baseSupport: 54 },
    // Row 5
    { code: "AZ", name: "Arizona", col: 1, row: 5, houseSeats: 9, region: "West", urbanRural: "urban", sizeBloc: "large", baseSupport: 51 },
    { code: "NM", name: "New Mexico", col: 2, row: 5, houseSeats: 3, region: "West", urbanRural: "rural", sizeBloc: "small", baseSupport: 52 },
    { code: "KS", name: "Kansas", col: 3, row: 5, houseSeats: 4, region: "Midwest", urbanRural: "rural", sizeBloc: "small", baseSupport: 46 },
    { code: "AR", name: "Arkansas", col: 4, row: 5, houseSeats: 4, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 45 },
    { code: "TN", name: "Tennessee", col: 5, row: 5, houseSeats: 9, region: "South", urbanRural: "rural", sizeBloc: "large", baseSupport: 47 },
    { code: "NC", name: "North Carolina", col: 6, row: 5, houseSeats: 14, region: "South", urbanRural: "rural", sizeBloc: "large", baseSupport: 51 },
    { code: "SC", name: "South Carolina", col: 7, row: 5, houseSeats: 7, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 47 },
    // Row 6
    { code: "OK", name: "Oklahoma", col: 3, row: 6, houseSeats: 5, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 44 },
    { code: "LA", name: "Louisiana", col: 4, row: 6, houseSeats: 6, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 46 },
    { code: "MS", name: "Mississippi", col: 5, row: 6, houseSeats: 4, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 44 },
    { code: "AL", name: "Alabama", col: 6, row: 6, houseSeats: 7, region: "South", urbanRural: "rural", sizeBloc: "small", baseSupport: 45 },
    { code: "GA", name: "Georgia", col: 7, row: 6, houseSeats: 14, region: "South", urbanRural: "urban", sizeBloc: "large", baseSupport: 52 },
    // Row 7
    { code: "HI", name: "Hawaii", col: 0, row: 7, houseSeats: 2, region: "West", urbanRural: "urban", sizeBloc: "small", baseSupport: 55 },
    { code: "TX", name: "Texas", col: 3, row: 7, houseSeats: 38, region: "South", urbanRural: "rural", sizeBloc: "large", baseSupport: 48 },
    { code: "FL", name: "Florida", col: 8, row: 7, houseSeats: 28, region: "South", urbanRural: "urban", sizeBloc: "large", baseSupport: 51 }
  ];

  // src/data/amendment.ts
  function createInitialClauses() {
    return [
      {
        id: "enforcement",
        title: "I. Enforcement Authority",
        selectedIndex: 0,
        options: [
          {
            id: "federal-mandate",
            label: "Federal Mandate",
            summary: "+Urban +Large \xB7 -Rural",
            deltas: { rural: -6, urban: 9, large: 6, small: -4 }
          },
          {
            id: "state-flexibility",
            label: "State Flexibility",
            summary: "+Rural +Small \xB7 -Urban",
            deltas: { rural: 9, urban: -5, large: -4, small: 8 }
          }
        ]
      },
      {
        id: "scope",
        title: "II. Amendment Scope",
        selectedIndex: 0,
        options: [
          {
            id: "broad-reform",
            label: "Broad Reform",
            summary: "+Urban +Small \xB7 -Rural",
            deltas: { rural: -5, urban: 8, large: -2, small: 5 }
          },
          {
            id: "targeted-provision",
            label: "Targeted Text",
            summary: "+Rural +Large \xB7 -Urban",
            deltas: { rural: 7, urban: -4, large: 6, small: -2 }
          }
        ]
      },
      {
        id: "funding",
        title: "III. Implementation Formula",
        selectedIndex: 0,
        options: [
          {
            id: "block-grants",
            label: "Equal State Grants",
            summary: "+Small +Rural \xB7 -Large",
            deltas: { rural: 6, urban: -3, large: -5, small: 9 }
          },
          {
            id: "population-formula",
            label: "Population Formula",
            summary: "+Large +Urban \xB7 -Small",
            deltas: { rural: -3, urban: 6, large: 9, small: -6 }
          }
        ]
      },
      {
        id: "review",
        title: "IV. Oversight & Review",
        selectedIndex: 0,
        options: [
          {
            id: "permanent-clause",
            label: "Permanent Rule",
            summary: "+Large +Urban \xB7 -Small",
            deltas: { rural: -3, urban: 5, large: 5, small: -3 }
          },
          {
            id: "periodic-review",
            label: "Decennial Review",
            summary: "+Rural +Small \xB7 -Large",
            deltas: { rural: 6, urban: -2, large: -3, small: 6 }
          }
        ]
      }
    ];
  }
  var LOBBY_EVENT_TEMPLATES = [
    {
      id: "heartland-ag",
      title: "Heartland Farm Bureau",
      targetClauseId: "enforcement",
      targetOptionIndex: 0,
      affectedBloc: "rural",
      description: "Opposes Federal Mandate; pressuring Rural legislatures to stall ratification.",
      penalty: 12,
      durationSec: 22
    },
    {
      id: "metro-mayors",
      title: "Metro Mayors Coalition",
      targetClauseId: "enforcement",
      targetOptionIndex: 1,
      affectedBloc: "urban",
      description: "Warns State Flexibility weakens enforcement across Urban delegations.",
      penalty: 12,
      durationSec: 22
    },
    {
      id: "small-state-caucus",
      title: "Small-State Sovereignty League",
      targetClauseId: "funding",
      targetOptionIndex: 1,
      affectedBloc: "small",
      description: "Protests Population Formula; rallying Small states to hold back votes.",
      penalty: 13,
      durationSec: 22
    },
    {
      id: "commerce-guild",
      title: "Interstate Commerce Guild",
      targetClauseId: "scope",
      targetOptionIndex: 0,
      affectedBloc: "large",
      description: "Challenges Broad Reform scope; lobbying Large state capitols against it.",
      penalty: 11,
      durationSec: 22
    },
    {
      id: "civic-reformers",
      title: "Coastal Civic Alliance",
      targetClauseId: "scope",
      targetOptionIndex: 1,
      affectedBloc: "urban",
      description: "Argues Targeted Text is too narrow; cooling enthusiasm in Urban hubs.",
      penalty: 11,
      durationSec: 22
    },
    {
      id: "state-treasurers",
      title: "Council of State Treasurers",
      targetClauseId: "funding",
      targetOptionIndex: 0,
      affectedBloc: "large",
      description: "Objects to Equal State Grants; swaying Large state assemblies.",
      penalty: 12,
      durationSec: 22
    }
  ];

  // src/engine/simulation.ts
  var HOUSE_THRESHOLD = 290;
  var HOUSE_TOTAL = 435;
  var SENATE_THRESHOLD = 67;
  var SENATE_TOTAL = 100;
  var RATIFY_THRESHOLD = 38;
  var STATES_TOTAL = 50;
  var TOTAL_MONTHS = 84;
  var COST_LOBBY_BLOC = 22;
  var COST_LOBBY_STATE = 14;
  var COST_COUNTER = 25;
  var COST_COMPROMISE = 28;
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  var ArticleVSimulation = class {
    screen = "title";
    phase = "congress";
    outcome = "none";
    paused = false;
    speedMultiplier = 1;
    monthsRemaining = TOTAL_MONTHS;
    capital = 62;
    maxCapital = 100;
    score = 0;
    houseVotes = 0;
    senateVotes = 0;
    ratifiedCount = 0;
    congressFinalHouse = 0;
    congressFinalSenate = 0;
    states = [];
    clauses = [];
    blocBonus = { rural: 0, urban: 0, large: 0, small: 0 };
    nationalBonus = 0;
    selectedStateCode = null;
    hoveredStateCode = null;
    activeLobby = null;
    sealBanner = null;
    lobbyCooldown = 11;
    lobbyCounter = 0;
    listeners = [];
    constructor() {
      this.reset("title");
    }
    onEvent(cb) {
      this.listeners.push(cb);
      return () => {
        this.listeners = this.listeners.filter((fn) => fn !== cb);
      };
    }
    emit(ev) {
      for (const cb of this.listeners) cb(ev);
    }
    reset(nextScreen = "playing") {
      this.screen = nextScreen;
      this.phase = "congress";
      this.outcome = "none";
      this.paused = false;
      this.speedMultiplier = 1;
      this.monthsRemaining = TOTAL_MONTHS;
      this.capital = 62;
      this.score = 0;
      this.ratifiedCount = 0;
      this.congressFinalHouse = 0;
      this.congressFinalSenate = 0;
      this.blocBonus = { rural: 0, urban: 0, large: 0, small: 0 };
      this.nationalBonus = 0;
      this.clauses = createInitialClauses();
      this.activeLobby = null;
      this.sealBanner = null;
      this.lobbyCooldown = 11;
      this.lobbyCounter = 0;
      this.selectedStateCode = "PA";
      this.states = STATE_SEEDS.map((seed) => ({
        ...seed,
        support: seed.baseSupport,
        targetSupport: seed.baseSupport,
        directBonus: 0,
        status: "uncommitted",
        ratifyProgress: 0,
        flipAnim: 0,
        glowTimer: 0,
        pulseTimer: 0
      }));
      this.recomputeTargets();
      for (const st of this.states) {
        st.support = st.targetSupport;
        this.updateStateStatus(st);
      }
      this.recomputeCounts();
    }
    startGame() {
      this.reset("playing");
    }
    getBlocDeltasFromClauses() {
      const totals = { rural: 0, urban: 0, large: 0, small: 0 };
      for (const group of this.clauses) {
        const opt = group.options[group.selectedIndex];
        totals.rural += opt.deltas.rural;
        totals.urban += opt.deltas.urban;
        totals.large += opt.deltas.large;
        totals.small += opt.deltas.small;
      }
      return totals;
    }
    getBlocAverageSupport() {
      const sums = { rural: 0, urban: 0, large: 0, small: 0 };
      const counts = { rural: 0, urban: 0, large: 0, small: 0 };
      for (const st of this.states) {
        sums[st.urbanRural] += st.support;
        counts[st.urbanRural] += 1;
        sums[st.sizeBloc] += st.support;
        counts[st.sizeBloc] += 1;
      }
      return {
        rural: Math.round(sums.rural / Math.max(1, counts.rural)),
        urban: Math.round(sums.urban / Math.max(1, counts.urban)),
        large: Math.round(sums.large / Math.max(1, counts.large)),
        small: Math.round(sums.small / Math.max(1, counts.small))
      };
    }
    isStateThreatened(st) {
      if (!this.activeLobby || st.status === "ratified") return false;
      return st.urbanRural === this.activeLobby.affectedBloc || st.sizeBloc === this.activeLobby.affectedBloc;
    }
    recomputeTargets() {
      const clauseDeltas = this.getBlocDeltasFromClauses();
      for (const st of this.states) {
        if (st.status === "ratified") {
          st.targetSupport = Math.max(st.support, 86);
          continue;
        }
        const urDelta = clauseDeltas[st.urbanRural] + this.blocBonus[st.urbanRural];
        const szDelta = clauseDeltas[st.sizeBloc] + this.blocBonus[st.sizeBloc];
        const lobbyPenalty = this.isStateThreatened(st) && this.activeLobby ? this.activeLobby.penalty : 0;
        st.targetSupport = clamp(
          st.baseSupport + urDelta * 0.72 + szDelta * 0.72 + this.nationalBonus + st.directBonus - lobbyPenalty,
          14,
          96
        );
      }
    }
    updateStateStatus(st) {
      if (st.status === "ratified") return;
      if (st.support >= 58) {
        st.status = "leaning";
      } else if (st.support >= 44) {
        st.status = "uncommitted";
      } else {
        st.status = "opposed";
      }
    }
    recomputeCounts() {
      let house = 0;
      let senate = 0;
      let ratified = 0;
      for (const st of this.states) {
        if (st.status === "ratified") {
          ratified++;
          house += st.houseSeats;
          senate += 2;
        } else {
          const houseRatio = clamp((st.support - 23) / 60, 0, 1);
          house += Math.round(st.houseSeats * houseRatio);
          if (st.support >= 65) {
            senate += 2;
          } else if (st.support >= 47) {
            senate += 1;
          }
        }
      }
      if (this.phase === "congress") {
        this.houseVotes = clamp(house, 0, HOUSE_TOTAL);
        this.senateVotes = clamp(senate, 0, SENATE_TOTAL);
      } else {
        this.houseVotes = this.congressFinalHouse;
        this.senateVotes = this.congressFinalSenate;
      }
      this.ratifiedCount = ratified;
    }
    selectClause(clauseId, optionIndex) {
      if (this.screen !== "playing") return false;
      const group = this.clauses.find((c) => c.id === clauseId);
      if (!group || group.selectedIndex === optionIndex) return false;
      group.selectedIndex = optionIndex;
      if (this.activeLobby && this.activeLobby.targetClauseId === clauseId && this.activeLobby.targetOptionIndex !== optionIndex) {
        const title = this.activeLobby.title;
        this.activeLobby = null;
        this.lobbyCooldown = 16;
        this.emit({
          type: "lobby-resolved",
          message: `${title} withdrew after clause revision!`
        });
      }
      this.recomputeTargets();
      return true;
    }
    lobbyBloc(bloc) {
      if (this.screen !== "playing" || this.capital < COST_LOBBY_BLOC) return false;
      this.capital -= COST_LOBBY_BLOC;
      this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 9.5, -10, 26);
      for (const st of this.states) {
        if (st.urbanRural === bloc || st.sizeBloc === bloc) {
          st.pulseTimer = 0.65;
        }
      }
      this.recomputeTargets();
      this.emit({
        type: "action-feedback",
        message: `Lobbied ${bloc.toUpperCase()} bloc (+9 support)`
      });
      return true;
    }
    lobbyState(code) {
      if (this.screen !== "playing" || this.capital < COST_LOBBY_STATE) return false;
      const st = this.states.find((s) => s.code === code);
      if (!st || st.status === "ratified") return false;
      this.capital -= COST_LOBBY_STATE;
      st.directBonus = clamp(st.directBonus + 16, 0, 36);
      st.pulseTimer = 0.9;
      this.recomputeTargets();
      this.emit({
        type: "action-feedback",
        stateCode: st.code,
        message: `Lobbied ${st.name} legislature (+16)`
      });
      return true;
    }
    counterCampaign() {
      if (this.screen !== "playing" || this.capital < COST_COUNTER) return false;
      this.capital -= COST_COUNTER;
      if (this.activeLobby) {
        const title = this.activeLobby.title;
        const bloc = this.activeLobby.affectedBloc;
        this.activeLobby = null;
        this.lobbyCooldown = 18;
        this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 4, -10, 26);
        this.nationalBonus = clamp(this.nationalBonus + 2.5, 0, 14);
        this.emit({
          type: "lobby-resolved",
          message: `Counter-campaign defeated ${title}!`
        });
      } else {
        this.nationalBonus = clamp(this.nationalBonus + 4, 0, 14);
        this.emit({
          type: "action-feedback",
          message: "Public campaign lifted national support (+4)"
        });
      }
      for (const st of this.states) {
        if (st.status !== "ratified") st.pulseTimer = 0.6;
      }
      this.recomputeTargets();
      return true;
    }
    compromise() {
      if (this.screen !== "playing" || this.capital < COST_COMPROMISE) return false;
      this.capital -= COST_COMPROMISE;
      if (this.activeLobby) {
        const title = this.activeLobby.title;
        const bloc = this.activeLobby.affectedBloc;
        this.activeLobby = null;
        this.lobbyCooldown = 20;
        this.blocBonus[bloc] = clamp(this.blocBonus[bloc] + 7.5, -10, 26);
        this.emit({
          type: "lobby-resolved",
          message: `Compromise reached with ${title} (+7 ${bloc})`
        });
      } else {
        this.blocBonus.rural = clamp(this.blocBonus.rural + 4.5, -10, 26);
        this.blocBonus.urban = clamp(this.blocBonus.urban + 4.5, -10, 26);
        this.blocBonus.large = clamp(this.blocBonus.large + 4.5, -10, 26);
        this.blocBonus.small = clamp(this.blocBonus.small + 4.5, -10, 26);
        this.emit({
          type: "action-feedback",
          message: "Bipartisan summit boosted all 4 blocs!"
        });
      }
      for (const st of this.states) {
        if (st.status !== "ratified") st.pulseTimer = 0.7;
      }
      this.recomputeTargets();
      return true;
    }
    spawnSpecialInterestLobby() {
      const matching = LOBBY_EVENT_TEMPLATES.filter((tpl) => {
        const clause = this.clauses.find((c) => c.id === tpl.targetClauseId);
        return clause && clause.selectedIndex === tpl.targetOptionIndex;
      });
      const pool = matching.length > 0 ? matching : LOBBY_EVENT_TEMPLATES;
      const picked = pool[this.lobbyCounter % pool.length];
      this.lobbyCounter++;
      this.activeLobby = {
        ...picked,
        remainingSec: picked.durationSec
      };
      this.recomputeTargets();
      this.emit({
        type: "lobby-spawned",
        message: `${picked.title} opposes your amendment!`
      });
    }
    step(rawDt) {
      const dt = Math.min(rawDt, 0.1);
      if (this.sealBanner) {
        this.sealBanner.elapsed += dt;
        if (this.sealBanner.elapsed >= this.sealBanner.duration) {
          this.sealBanner = null;
        }
      }
      for (const st of this.states) {
        if (st.status === "ratified" && st.flipAnim < 1) {
          st.flipAnim = Math.min(1, st.flipAnim + dt * 2.1);
        }
        if (st.glowTimer > 0) st.glowTimer = Math.max(0, st.glowTimer - dt);
        if (st.pulseTimer > 0) st.pulseTimer = Math.max(0, st.pulseTimer - dt);
      }
      if (this.screen !== "playing" || this.paused) return;
      const simDt = dt * this.speedMultiplier;
      this.monthsRemaining = Math.max(0, this.monthsRemaining - simDt * 0.48);
      this.capital = Math.min(this.maxCapital, this.capital + simDt * 5.8);
      const decay = simDt * 0.14;
      this.blocBonus.rural = Math.max(0, this.blocBonus.rural - decay);
      this.blocBonus.urban = Math.max(0, this.blocBonus.urban - decay);
      this.blocBonus.large = Math.max(0, this.blocBonus.large - decay);
      this.blocBonus.small = Math.max(0, this.blocBonus.small - decay);
      if (this.activeLobby) {
        this.activeLobby.remainingSec -= simDt;
        if (this.activeLobby.remainingSec <= 0) {
          this.activeLobby = null;
          this.lobbyCooldown = 16;
        }
      } else {
        this.lobbyCooldown -= simDt;
        if (this.lobbyCooldown <= 0) {
          this.spawnSpecialInterestLobby();
        }
      }
      this.recomputeTargets();
      const lerpRate = Math.min(1, simDt * 1.9);
      for (const st of this.states) {
        st.support += (st.targetSupport - st.support) * lerpRate;
        this.updateStateStatus(st);
        if (this.phase === "ratification" && st.status !== "ratified") {
          if (st.support >= 67) {
            const speed = 0.14 + (st.support - 67) * 0.018;
            st.ratifyProgress = Math.min(1, st.ratifyProgress + simDt * speed);
            if (st.ratifyProgress >= 1) {
              st.status = "ratified";
              st.flipAnim = 0.01;
              st.glowTimer = 2.6;
              this.score += 35;
              this.emit({
                type: "state-ratified",
                stateCode: st.code,
                message: `${st.name} ratified!`
              });
            }
          } else {
            st.ratifyProgress = Math.max(0, st.ratifyProgress - simDt * 0.12);
          }
        }
      }
      this.recomputeCounts();
      if (this.phase === "congress" && this.houseVotes >= HOUSE_THRESHOLD && this.senateVotes >= SENATE_THRESHOLD) {
        this.phase = "ratification";
        this.congressFinalHouse = this.houseVotes;
        this.congressFinalSenate = this.senateVotes;
        this.capital = Math.min(this.maxCapital, this.capital + 22);
        this.score += 400;
        this.sealBanner = {
          kind: "congress",
          title: "PASSED CONGRESS \xB7 2/3 SUPERMAJORITY",
          subtitle: `House ${this.congressFinalHouse}/435 \xB7 Senate ${this.congressFinalSenate}/100 \u2014 Sent to the 50 States!`,
          elapsed: 0,
          duration: 2.8
        };
        this.emit({ type: "congress-passed" });
      }
      if (this.phase === "ratification" && this.ratifiedCount >= RATIFY_THRESHOLD) {
        this.screen = "gameover";
        this.outcome = "ratified";
        this.score += Math.round(this.monthsRemaining * 18) + 500;
        this.sealBanner = {
          kind: "victory",
          title: "28TH AMENDMENT RATIFIED",
          subtitle: `${this.ratifiedCount}/50 States Ratified \u2014 Inscribed in the Constitution!`,
          elapsed: 0,
          duration: 3.2
        };
        this.emit({ type: "victory" });
        return;
      }
      if (this.monthsRemaining <= 0) {
        this.screen = "gameover";
        this.outcome = "archived";
        this.sealBanner = {
          kind: "archive",
          title: "PROPOSAL ARCHIVED",
          subtitle: this.phase === "congress" ? `Expired in Congress (${this.houseVotes}/290 H \xB7 ${this.senateVotes}/67 S)` : `Fell short at ${this.ratifiedCount}/38 States when the sunset deadline hit.`,
          elapsed: 0,
          duration: 3.2
        };
        this.emit({ type: "archived" });
      }
    }
  };

  // src/ui/atlasCanvas.ts
  var AtlasCanvas = class {
    canvas;
    ctx;
    sim;
    bgImg = new Image();
    goldSealImg = new Image();
    archiveSealImg = new Image();
    bgReady = false;
    goldSealReady = false;
    archiveSealReady = false;
    tileRects = [];
    particles = [];
    toasts = [];
    time = 0;
    width = 1280;
    height = 720;
    onSelectState;
    constructor(canvas, sim) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.sim = sim;
      this.bgImg.onload = () => this.bgReady = true;
      this.bgImg.src = "assets/backgrounds/civic_atlas_table.png";
      this.goldSealImg.onload = () => this.goldSealReady = true;
      this.goldSealImg.src = "assets/sprites/wax_seal_gold.png";
      this.archiveSealImg.onload = () => this.archiveSealReady = true;
      this.archiveSealImg.src = "assets/sprites/wax_seal_archive.png";
      this.bindInput();
      this.resize();
    }
    bindInput() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.sim.screen !== "playing") return;
        const pos = getPos(e);
        const hit = this.hitTest(pos.x, pos.y);
        this.sim.hoveredStateCode = hit ? hit.code : null;
        this.canvas.style.cursor = hit ? "pointer" : "default";
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.sim.screen !== "playing") return;
        const pos = getPos(e);
        const hit = this.hitTest(pos.x, pos.y);
        if (hit) {
          this.sim.selectedStateCode = hit.code;
          this.onSelectState?.(hit.code);
        }
      });
    }
    hitTest(x, y) {
      for (const r of this.tileRects) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return r;
        }
      }
      return null;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    spawnRatifyBurst(stateCode) {
      const rect = this.tileRects.find((r) => r.code === stateCode);
      if (!rect) return;
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.5;
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * 2 * i / 16 + (Math.random() - 0.5) * 0.25;
        const speed = 45 + Math.random() * 85;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          life: 0.7 + Math.random() * 0.4,
          maxLife: 1.1,
          size: 2.5 + Math.random() * 3,
          color: i % 2 === 0 ? "#f7dc94" : "#4be3a2"
        });
      }
      if (this.toasts.length >= 4) {
        this.toasts.shift();
      }
      this.toasts.push({
        x: cx,
        y: cy - 8,
        text: `${stateCode} RATIFIED!`,
        color: "#f7dc94",
        life: 1.15,
        maxLife: 1.15
      });
    }
    spawnStateToast(stateCode, text, color = "#7be6f0") {
      const rect = this.tileRects.find((r) => r.code === stateCode);
      if (!rect) return;
      this.toasts.push({
        x: rect.x + rect.w * 0.5,
        y: rect.y + 4,
        text,
        color,
        life: 1.1,
        maxLife: 1.1
      });
    }
    render(dt) {
      this.time += dt;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#0f1b2d";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady) {
        const imgRatio = this.bgImg.width / this.bgImg.height;
        const viewRatio = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewRatio > imgRatio) {
          dh = w / imgRatio;
          dy = (h - dh) * 0.5;
        } else {
          dw = h * imgRatio;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      }
      const isCompact = w <= 960 || h <= 500;
      const padLeft = isCompact ? 14 : 26;
      const padRight = isCompact ? 14 : 312;
      const padTop = isCompact ? 66 : 92;
      const padBottom = isCompact ? 98 : 114;
      const availW = Math.max(240, w - padLeft - padRight);
      const availH = Math.max(160, h - padTop - padBottom);
      const cols = 11;
      const rows = 8;
      const gap = Math.max(4, Math.min(8, Math.floor(availW / 115)));
      const tileSize = Math.floor(
        Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows)
      );
      const mapW = cols * tileSize + (cols - 1) * gap;
      const mapH = rows * tileSize + (rows - 1) * gap;
      const originX = Math.floor(padLeft + (availW - mapW) * 0.5);
      const originY = Math.floor(padTop + (availH - mapH) * 0.5);
      ctx.save();
      ctx.font = `700 ${Math.max(11, Math.min(14, tileSize * 0.24))}px SpaceMono, monospace`;
      ctx.fillStyle = "rgba(230, 194, 110, 0.45)";
      ctx.textAlign = "center";
      ctx.fillText(
        this.sim.phase === "congress" ? "CONGRESSIONAL DELEGATIONS \xB7 50-STATE CIVIC ATLAS" : "ARTICLE V RATIFICATION ATLAS \xB7 38 OF 50 REQUIRED",
        originX + mapW * 0.5,
        originY - 10
      );
      ctx.restore();
      this.tileRects = [];
      for (const st of this.sim.states) {
        const x = originX + st.col * (tileSize + gap);
        const y = originY + st.row * (tileSize + gap);
        this.tileRects.push({ code: st.code, x, y, w: tileSize, h: tileSize });
        this.drawStateTile(ctx, st, x, y, tileSize);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 90 * dt;
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = this.toasts.length - 1; i >= 0; i--) {
        const t = this.toasts[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.toasts.splice(i, 1);
          continue;
        }
        t.y -= 24 * dt;
        const alpha = Math.min(1, t.life / t.maxLife * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "700 12px SpaceMono, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(10, 18, 30, 0.85)";
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
      if (this.sim.sealBanner) {
        this.drawSealStamp(ctx, w, h);
      }
    }
    drawStateTile(ctx, st, x, y, size) {
      const isSelected = this.sim.selectedStateCode === st.code;
      const isHovered = this.sim.hoveredStateCode === st.code;
      const threatened = this.sim.isStateThreatened(st);
      let scaleX = 1;
      let scaleY = 1;
      if (st.status === "ratified" && st.flipAnim < 1) {
        scaleX = Math.max(0.08, Math.abs(Math.cos(st.flipAnim * Math.PI)));
        scaleY = 1 + Math.sin(st.flipAnim * Math.PI) * 0.12;
      } else if (st.pulseTimer > 0) {
        const bump = Math.sin(st.pulseTimer / 0.7 * Math.PI) * 0.08;
        scaleX = 1 + bump;
        scaleY = 1 + bump;
      }
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scaleX, scaleY);
      ctx.translate(-size * 0.5, -size * 0.5);
      const r = Math.max(5, size * 0.14);
      let fill = "#2b4363";
      let stroke = "rgba(180, 200, 225, 0.32)";
      if (st.status === "opposed") {
        fill = "#662b35";
        stroke = "rgba(225, 118, 128, 0.45)";
      } else if (st.status === "uncommitted") {
        fill = "#2a4263";
        stroke = "rgba(166, 196, 228, 0.36)";
      } else if (st.status === "leaning") {
        fill = "#216e7a";
        stroke = "rgba(104, 214, 224, 0.65)";
      } else if (st.status === "ratified") {
        fill = "#1a7a58";
        stroke = "#f2cc72";
      }
      if (st.status === "ratified") {
        const shimmer = 0.25 + 0.15 * Math.sin(this.time * 3 + st.col * 0.7);
        ctx.shadowColor = st.glowTimer > 0 ? "#f7dc94" : `rgba(242, 204, 114, ${shimmer})`;
        ctx.shadowBlur = st.glowTimer > 0 ? 18 : 8;
      }
      this.roundRect(ctx, 0, 0, size, size, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.shadowBlur = 0;
      if (this.sim.phase === "ratification" && st.status !== "ratified" && st.ratifyProgress > 0.02) {
        ctx.save();
        this.roundRect(ctx, 0, 0, size, size, r);
        ctx.clip();
        const fillH = size * st.ratifyProgress;
        ctx.fillStyle = "rgba(52, 199, 138, 0.35)";
        ctx.fillRect(0, size - fillH, size, fillH);
        ctx.restore();
      }
      this.roundRect(ctx, 0, 0, size, size, r);
      ctx.lineWidth = isSelected ? 2.6 : st.status === "ratified" ? 2 : 1.2;
      ctx.strokeStyle = isSelected ? "#fff0bd" : isHovered ? "#e6c26e" : threatened ? `rgba(255, 118, 92, ${0.55 + 0.4 * Math.sin(this.time * 7)})` : stroke;
      ctx.stroke();
      const codeFontSize = Math.max(11, Math.floor(size * 0.31));
      ctx.font = `700 ${codeFontSize}px SpaceMono, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = st.status === "ratified" ? "#fff7dd" : "#eef3fa";
      ctx.fillText(st.code, size * 0.5, size * 0.42);
      if (size >= 38) {
        const subFontSize = Math.max(8.5, Math.floor(size * 0.19));
        ctx.font = `700 ${subFontSize}px SpaceMono, monospace`;
        ctx.fillStyle = st.status === "ratified" ? "#f7dc94" : "rgba(220, 232, 245, 0.8)";
        const subText = st.status === "ratified" ? "\u2605 YES" : this.sim.phase === "congress" ? `${st.houseSeats}H\xB7${Math.round(st.support)}%` : `${Math.round(st.support)}%`;
        ctx.fillText(subText, size * 0.5, size * 0.74);
      }
      if (size >= 34) {
        ctx.fillStyle = st.urbanRural === "urban" ? "#7de0f0" : "#eab664";
        ctx.beginPath();
        ctx.arc(6, 6, 2.3, 0, Math.PI * 2);
        ctx.fill();
        if (st.sizeBloc === "large") {
          ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
          ctx.fillRect(size - 8.5, 4, 4.2, 4.2);
        }
      }
      ctx.restore();
    }
    drawSealStamp(ctx, w, h) {
      const b = this.sim.sealBanner;
      if (!b) return;
      const t = b.elapsed;
      const slam = Math.min(1, t / 0.24);
      const fadeOut = t > b.duration - 0.45 ? Math.max(0, (b.duration - t) / 0.45) : 1;
      ctx.save();
      ctx.globalAlpha = fadeOut;
      const cx = w * 0.5;
      const cy = h * 0.47;
      const ribbonW = Math.min(540, w - 32);
      const ribbonH = 92;
      ctx.fillStyle = b.kind === "archive" ? "rgba(42, 16, 20, 0.94)" : "rgba(244, 234, 213, 0.96)";
      ctx.strokeStyle = b.kind === "archive" ? "#d96b66" : "#c49a45";
      ctx.lineWidth = 3;
      this.roundRect(ctx, cx - ribbonW * 0.5, cy - ribbonH * 0.5 + 32, ribbonW, ribbonH, 12);
      ctx.fill();
      ctx.stroke();
      const sealScale = 2.4 - 1.4 * Math.pow(slam, 0.45);
      const sealSize = 112 * sealScale;
      const img = b.kind === "archive" ? this.archiveSealImg : this.goldSealImg;
      const ready = b.kind === "archive" ? this.archiveSealReady : this.goldSealReady;
      if (ready) {
        ctx.drawImage(img, cx - sealSize * 0.5, cy - 58 - sealSize * 0.5, sealSize, sealSize);
      }
      ctx.textAlign = "center";
      ctx.fillStyle = b.kind === "archive" ? "#ffd9d6" : "#1f160c";
      ctx.font = "700 20px Spectral, Georgia, serif";
      ctx.fillText(b.title, cx, cy + 26);
      ctx.fillStyle = b.kind === "archive" ? "#f0b6b0" : "#5a462c";
      ctx.font = "700 12px SpaceMono, monospace";
      ctx.fillText(b.subtitle, cx, cy + 52);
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

  // src/ui/hud.ts
  var ARCH_LENGTH = 145;
  var HudController = class {
    sim;
    audio;
    hudLayer = document.getElementById("hud-layer");
    titleOverlay = document.getElementById("title-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    phasePill = document.getElementById("phase-pill");
    capBarFill = document.getElementById("cap-bar-fill");
    capVal = document.getElementById("cap-val");
    archHouse = document.getElementById("arch-house");
    archHouseFill = document.getElementById("arch-house-fill");
    houseCount = document.getElementById("house-count");
    archSenate = document.getElementById("arch-senate");
    archSenateFill = document.getElementById("arch-senate-fill");
    senateCount = document.getElementById("senate-count");
    archStates = document.getElementById("arch-states");
    archStatesFill = document.getElementById("arch-states-fill");
    statesCount = document.getElementById("states-count");
    sunsetBox = document.getElementById("sunset-box");
    sunsetVal = document.getElementById("sunset-val");
    btnSpeed = document.getElementById("btn-speed");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    btnScrollToggle = document.getElementById("btn-scroll-toggle");
    btnScrollClose = document.getElementById("btn-scroll-close");
    parchmentScroll = document.getElementById("parchment-scroll");
    clausesList = document.getElementById("clauses-list");
    blocSummary = document.getElementById("bloc-summary");
    lobbyAlert = document.getElementById("lobby-alert");
    lobbyTimer = document.getElementById("lobby-timer");
    lobbyTitle = document.getElementById("lobby-title");
    lobbyDesc = document.getElementById("lobby-desc");
    btnAlertCompromise = document.getElementById("btn-alert-compromise");
    btnAlertCounter = document.getElementById("btn-alert-counter");
    inspCode = document.getElementById("insp-code");
    inspName = document.getElementById("insp-name");
    inspTags = document.getElementById("insp-tags");
    inspPct = document.getElementById("insp-pct");
    inspSeats = document.getElementById("insp-seats");
    btnLobbyState = document.getElementById("btn-lobby-state");
    btnCounter = document.getElementById("btn-counter");
    btnCompromise = document.getElementById("btn-compromise");
    blocButtons = [];
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    gameoverSeal = document.getElementById("gameover-seal");
    gameoverEyebrow = document.getElementById("gameover-eyebrow");
    gameoverTitle = document.getElementById("gameover-title");
    gameoverDesc = document.getElementById("gameover-desc");
    goStates = document.getElementById("go-states");
    goCongress = document.getElementById("go-congress");
    goTime = document.getElementById("go-time");
    goScore = document.getElementById("go-score");
    lastClauseSignature = "";
    onStartGame;
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.blocButtons = Array.from(document.querySelectorAll(".btn-bloc"));
      this.bindControls();
      this.renderClauses();
      this.sync();
    }
    bindControls() {
      const startHandler = () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("stamp");
        this.onStartGame?.();
      };
      this.btnStart.addEventListener("click", startHandler);
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.onStartGame?.();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.play("click");
        this.sim.speedMultiplier = this.sim.speedMultiplier === 1 ? 2 : 1;
        this.btnSpeed.textContent = `${this.sim.speedMultiplier}\xD7`;
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.play("click");
        this.sim.paused = !this.sim.paused;
        this.btnPause.textContent = this.sim.paused ? "\u25B6" : "\u23F8";
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      this.btnScrollToggle.addEventListener("click", () => {
        this.audio.play("parchment");
        this.parchmentScroll.classList.toggle("open");
      });
      this.btnScrollClose.addEventListener("click", () => {
        this.audio.play("click");
        this.parchmentScroll.classList.remove("open");
      });
      for (const btn of this.blocButtons) {
        btn.addEventListener("click", () => {
          const bloc = btn.dataset.bloc;
          if (this.sim.lobbyBloc(bloc)) {
            this.audio.play("chime");
            this.sync();
          }
        });
      }
      this.btnLobbyState.addEventListener("click", () => {
        if (this.sim.selectedStateCode && this.sim.lobbyState(this.sim.selectedStateCode)) {
          this.audio.play("chime", 1.12);
          this.sync();
        }
      });
      const doCounter = () => {
        if (this.sim.counterCampaign()) {
          this.audio.play("chime", 1.08);
          this.sync();
        }
      };
      const doCompromise = () => {
        if (this.sim.compromise()) {
          this.audio.play("parchment");
          this.sync();
        }
      };
      this.btnCounter.addEventListener("click", doCounter);
      this.btnAlertCounter.addEventListener("click", doCounter);
      this.btnCompromise.addEventListener("click", doCompromise);
      this.btnAlertCompromise.addEventListener("click", doCompromise);
    }
    renderClauses() {
      const targetedId = this.sim.activeLobby?.targetClauseId ?? "";
      const sig = this.sim.clauses.map((c) => c.selectedIndex).join("") + "|" + targetedId;
      if (sig === this.lastClauseSignature) return;
      this.lastClauseSignature = sig;
      this.clausesList.innerHTML = "";
      for (const group of this.sim.clauses) {
        const isTargeted = targetedId === group.id;
        const block = document.createElement("div");
        block.className = `clause-block${isTargeted ? " targeted" : ""}`;
        const title = document.createElement("div");
        title.className = "clause-title";
        title.innerHTML = `<span>${group.title}</span>${isTargeted ? '<span class="clause-alert-dot">LOBBY TARGET</span>' : ""}`;
        block.appendChild(title);
        const row = document.createElement("div");
        row.className = "clause-toggle-row";
        group.options.forEach((opt, idx) => {
          const btn = document.createElement("button");
          btn.className = `clause-btn${group.selectedIndex === idx ? " active" : ""}`;
          btn.innerHTML = `${opt.label}<span class="clause-delta">${opt.summary}</span>`;
          btn.addEventListener("click", () => {
            if (this.sim.selectClause(group.id, idx)) {
              this.audio.play("parchment");
              this.renderClauses();
              this.sync();
            }
          });
          row.appendChild(btn);
        });
        block.appendChild(row);
        this.clausesList.appendChild(block);
      }
    }
    formatSunset(months) {
      const total = Math.ceil(months);
      const years = Math.floor(total / 12);
      const rem = total % 12;
      return `${years}Y ${rem.toString().padStart(2, "0")}M`;
    }
    sync() {
      const s = this.sim;
      this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
      this.hudLayer.classList.toggle("hidden", s.screen === "title");
      this.gameoverOverlay.classList.toggle("hidden", s.screen !== "gameover");
      if (s.screen === "gameover") {
        const won = s.outcome === "ratified";
        this.gameoverSeal.src = won ? "assets/sprites/wax_seal_gold.png" : "assets/sprites/wax_seal_archive.png";
        this.gameoverEyebrow.textContent = won ? "ARTICLE V \xB7 CONSTITUTIONAL VICTORY" : "ARTICLE V \xB7 SUNSET DEADLINE EXPIRED";
        this.gameoverTitle.textContent = won ? "28th Amendment Ratified!" : "Proposal Sent to Archive";
        this.gameoverDesc.textContent = won ? "By forging a cross-regional coalition across Rural, Urban, Large, and Small states, your amendment cleared both the 2/3 congressional and 3/4 state thresholds." : s.phase === "congress" ? "Article V requires a 2/3 supermajority in both chambers before states can even vote. Balance amendment clauses to unite both populous House delegations and small-state Senators." : `Your amendment reached ${s.ratifiedCount} of 38 required states before the sunset deadline. Under Article V, falling even one state short archives the proposal.`;
        this.goStates.textContent = `${s.ratifiedCount}/${STATES_TOTAL}`;
        this.goCongress.textContent = `${s.houseVotes}H \xB7 ${s.senateVotes}S`;
        this.goTime.textContent = this.formatSunset(s.monthsRemaining);
        this.goScore.textContent = s.score.toLocaleString();
      }
      this.phasePill.textContent = s.phase === "congress" ? "PHASE 1 \xB7 CONGRESS (2/3)" : "PHASE 2 \xB7 RATIFICATION (3/4)";
      this.phasePill.classList.toggle("phase-2", s.phase === "ratification");
      this.capBarFill.style.width = `${Math.round(s.capital / s.maxCapital * 100)}%`;
      this.capVal.textContent = `${Math.floor(s.capital)}`;
      const houseRatio = Math.min(1, s.houseVotes / HOUSE_TOTAL);
      this.archHouseFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - houseRatio)}`;
      this.houseCount.textContent = `${s.houseVotes}/${HOUSE_TOTAL}`;
      this.archHouse.classList.toggle("met", s.houseVotes >= HOUSE_THRESHOLD);
      const senateRatio = Math.min(1, s.senateVotes / SENATE_TOTAL);
      this.archSenateFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - senateRatio)}`;
      this.senateCount.textContent = `${s.senateVotes}/${SENATE_TOTAL}`;
      this.archSenate.classList.toggle("met", s.senateVotes >= SENATE_THRESHOLD);
      const statesRatio = Math.min(1, s.ratifiedCount / STATES_TOTAL);
      this.archStatesFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - statesRatio)}`;
      this.statesCount.textContent = `${s.ratifiedCount}/${STATES_TOTAL}`;
      this.archStates.classList.toggle("dimmed", s.phase === "congress");
      this.archStates.classList.toggle("met-emerald", s.ratifiedCount >= RATIFY_THRESHOLD);
      this.sunsetVal.textContent = this.formatSunset(s.monthsRemaining);
      this.sunsetBox.classList.toggle("warn", s.monthsRemaining <= 18 && s.monthsRemaining > 6);
      this.sunsetBox.classList.toggle("urgent", s.monthsRemaining <= 6);
      this.btnSpeed.textContent = `${s.speedMultiplier}\xD7`;
      this.btnPause.textContent = s.paused ? "PLAY" : "II";
      this.btnMute.textContent = this.audio.isMuted() ? "MUTE" : "SFX";
      if (s.activeLobby && s.screen === "playing") {
        this.lobbyAlert.classList.remove("hidden");
        this.lobbyTimer.textContent = `${Math.ceil(s.activeLobby.remainingSec)}s`;
        this.lobbyTitle.textContent = s.activeLobby.title;
        this.lobbyDesc.textContent = s.activeLobby.description;
        this.btnAlertCompromise.disabled = s.capital < COST_COMPROMISE;
        this.btnAlertCounter.disabled = s.capital < COST_COUNTER;
      } else {
        this.lobbyAlert.classList.add("hidden");
      }
      this.renderClauses();
      const avgs = s.getBlocAverageSupport();
      this.blocSummary.innerHTML = ["rural", "urban", "large", "small"].map(
        (b) => `<div class="bloc-stat"><span>${b.toUpperCase()}</span><strong class="${avgs[b] < 55 ? "low" : ""}">${avgs[b]}%</strong></div>`
      ).join("");
      const st = s.states.find((x) => x.code === (s.hoveredStateCode ?? s.selectedStateCode));
      if (st) {
        this.inspCode.textContent = st.code;
        this.inspName.textContent = st.name;
        const ur = st.urbanRural === "urban" ? "Urban" : "Rural";
        const sz = st.sizeBloc === "large" ? "Large" : "Small";
        const statusLabel = st.status === "ratified" ? "RATIFIED" : st.status === "leaning" ? "Leaning" : st.status === "uncommitted" ? "Uncommitted" : "Opposed";
        this.inspTags.textContent = `${st.region} \xB7 ${ur} \xB7 ${sz} \xB7 ${statusLabel}`;
        this.inspPct.textContent = st.status === "ratified" ? "YES" : `${Math.round(st.support)}%`;
        this.inspSeats.textContent = `${st.houseSeats} House \xB7 2 Senate`;
        this.btnLobbyState.disabled = st.status === "ratified" || s.capital < COST_LOBBY_STATE || s.screen !== "playing";
        this.btnLobbyState.textContent = st.status === "ratified" ? "Ratified \u2605" : `Lobby ${st.code} (${COST_LOBBY_STATE})`;
      }
      for (const btn of this.blocButtons) {
        btn.disabled = s.capital < COST_LOBBY_BLOC || s.screen !== "playing";
      }
      this.btnCounter.disabled = s.capital < COST_COUNTER || s.screen !== "playing";
      this.btnCompromise.disabled = s.capital < COST_COMPROMISE || s.screen !== "playing";
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    } catch {
    }
    const audio = new CivicAudio();
    void audio.init();
    const sim = new ArticleVSimulation();
    const canvasEl = document.getElementById("atlas-canvas");
    const atlas = new AtlasCanvas(canvasEl, sim);
    const hud = new HudController(sim, audio);
    let records = await loadState("article_v_records", {
      bestScore: 0,
      ratificationsWon: 0
    });
    sim.onEvent((ev) => {
      switch (ev.type) {
        case "state-ratified":
          audio.play("flip", 0.96 + sim.ratifiedCount % 8 * 0.03);
          if (ev.stateCode) atlas.spawnRatifyBurst(ev.stateCode);
          break;
        case "congress-passed":
          audio.play("stamp");
          break;
        case "lobby-spawned":
          audio.play("alert");
          break;
        case "lobby-resolved":
          audio.play("chime", 1.15);
          break;
        case "action-feedback":
          if (ev.stateCode && ev.message) {
            atlas.spawnStateToast(ev.stateCode, "+16 SUPPORT", "#6df0b8");
          }
          break;
        case "victory":
          audio.play("victory");
          records = {
            bestScore: Math.max(records.bestScore, sim.score),
            ratificationsWon: records.ratificationsWon + 1
          };
          void saveState("article_v_records", records);
          break;
        case "archived":
          audio.play("archive");
          break;
      }
    });
    atlas.onSelectState = () => {
      audio.play("click");
      hud.sync();
    };
    hud.onStartGame = () => {
      sim.startGame();
      hud.sync();
    };
    const unlockOnce = () => {
      audio.unlockAndStartBgm();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && sim.screen === "playing") {
        e.preventDefault();
        sim.paused = !sim.paused;
        hud.sync();
      } else if (e.code === "Enter" && sim.screen !== "playing") {
        audio.unlockAndStartBgm();
        audio.play("stamp");
        sim.startGame();
        hud.sync();
      }
    });
    const onResize = () => atlas.resize();
    window.addEventListener("resize", onResize);
    const syncHandleState = () => ({
      screen: sim.screen,
      phase: sim.phase,
      score: sim.score,
      lives: Math.max(0, Math.ceil(sim.monthsRemaining)),
      houseVotes: sim.houseVotes,
      senateVotes: sim.senateVotes,
      ratifiedCount: sim.ratifiedCount,
      monthsRemaining: Number(sim.monthsRemaining.toFixed(2)),
      capital: Math.floor(sim.capital),
      outcome: sim.outcome,
      player: {
        selectedState: sim.selectedStateCode,
        activeLobby: sim.activeLobby?.id ?? null
      }
    });
    window.game = {
      get state() {
        return syncHandleState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        atlas.render(0.016);
        hud.sync();
      },
      pause() {
        sim.paused = true;
        hud.sync();
      },
      resume() {
        sim.paused = false;
        hud.sync();
      },
      startGame() {
        sim.startGame();
        hud.sync();
      },
      selectClause(clauseId, optionIndex) {
        sim.selectClause(clauseId, optionIndex);
        hud.sync();
      },
      lobbyBloc(bloc) {
        const ok = sim.lobbyBloc(bloc);
        hud.sync();
        return ok;
      },
      lobbyState(code) {
        const ok = sim.lobbyState(code);
        hud.sync();
        return ok;
      },
      counterCampaign() {
        const ok = sim.counterCampaign();
        hud.sync();
        return ok;
      },
      compromise() {
        const ok = sim.compromise();
        hud.sync();
        return ok;
      }
    };
    let lastTime = performance.now();
    let hudAccum = 0;
    const loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      sim.step(dt);
      atlas.render(dt);
      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        hud.sync();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9lbmdpbmUvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvc3RhdGVzLnRzIiwgIi4uL3NyYy9kYXRhL2FtZW5kbWVudC50cyIsICIuLi9zcmMvZW5naW5lL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpL2F0bGFzQ2FudmFzLnRzIiwgIi4uL3NyYy91aS9odWQudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID1cbiAgfCAnY2xpY2snXG4gIHwgJ3BhcmNobWVudCdcbiAgfCAnZmxpcCdcbiAgfCAnY2hpbWUnXG4gIHwgJ3N0YW1wJ1xuICB8ICdhbGVydCdcbiAgfCAndmljdG9yeSdcbiAgfCAnYXJjaGl2ZSc7XG5cbmV4cG9ydCBjbGFzcyBDaXZpY0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAnYXJ0aWNsZV92X21hcmF0aG9uX211dGVkJyxcbiAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICB9KTtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdGFydGVkQmdtID0gZmFsc2U7XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9jaXZpY19iZ20ubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgcGFyY2htZW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXJjaG1lbnQud2F2JyxcbiAgICAgIGZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsaXAud2F2JyxcbiAgICAgIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICAgICAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICAgIGFyY2hpdmU6ICdhc3NldHMvYXVkaW8vc2Z4X2FyY2hpdmUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLnN0YXJ0ZWRCZ20pIHtcbiAgICAgIHRoaXMuc3RhcnRlZEJnbSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDcwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KG5hbWU6IFNmeE5hbWUsIHJhdGUgPSAxKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KG5hbWUsIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTdGF0ZVNlZWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbi8vIDUwIFVTIHN0YXRlcyBpbiBhIGNsZWFuIDExeDggdGlsZS1tYXAgY2FydG9ncmFtIChjb2w6IDAuLjEwLCByb3c6IDAuLjcpXG4vLyBIb3VzZSBzZWF0cyBtYXRjaCB0aGUgNDM1LXNlYXQgYXBwb3J0aW9ubWVudCBleGFjdGx5LlxuZXhwb3J0IGNvbnN0IFNUQVRFX1NFRURTOiBTdGF0ZVNlZWRbXSA9IFtcbiAgLy8gUm93IDBcbiAgeyBjb2RlOiAnQUsnLCBuYW1lOiAnQWxhc2thJywgICAgICAgICBjb2w6IDAsICByb3c6IDAsIGhvdXNlU2VhdHM6IDEsICByZWdpb246ICdXZXN0JywgICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ2IH0sXG4gIHsgY29kZTogJ01FJywgbmFtZTogJ01haW5lJywgICAgICAgICAgY29sOiAxMCwgcm93OiAwLCBob3VzZVNlYXRzOiAyLCAgcmVnaW9uOiAnTm9ydGhlYXN0JywgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA1NCB9LFxuXG4gIC8vIFJvdyAxXG4gIHsgY29kZTogJ1ZUJywgbmFtZTogJ1Zlcm1vbnQnLCAgICAgICAgY29sOiA5LCAgcm93OiAxLCBob3VzZVNlYXRzOiAxLCAgcmVnaW9uOiAnTm9ydGhlYXN0JywgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA1NSB9LFxuICB7IGNvZGU6ICdOSCcsIG5hbWU6ICdOZXcgSGFtcHNoaXJlJywgIGNvbDogMTAsIHJvdzogMSwgaG91c2VTZWF0czogMiwgIHJlZ2lvbjogJ05vcnRoZWFzdCcsIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNTIgfSxcblxuICAvLyBSb3cgMlxuICB7IGNvZGU6ICdXQScsIG5hbWU6ICdXYXNoaW5ndG9uJywgICAgIGNvbDogMCwgIHJvdzogMiwgaG91c2VTZWF0czogMTAsIHJlZ2lvbjogJ1dlc3QnLCAgICAgIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTUgfSxcbiAgeyBjb2RlOiAnSUQnLCBuYW1lOiAnSWRhaG8nLCAgICAgICAgICBjb2w6IDEsICByb3c6IDIsIGhvdXNlU2VhdHM6IDIsICByZWdpb246ICdXZXN0JywgICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ0IH0sXG4gIHsgY29kZTogJ01UJywgbmFtZTogJ01vbnRhbmEnLCAgICAgICAgY29sOiAyLCAgcm93OiAyLCBob3VzZVNlYXRzOiAyLCAgcmVnaW9uOiAnV2VzdCcsICAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA0NiB9LFxuICB7IGNvZGU6ICdORCcsIG5hbWU6ICdOb3J0aCBEYWtvdGEnLCAgIGNvbDogMywgIHJvdzogMiwgaG91c2VTZWF0czogMSwgIHJlZ2lvbjogJ01pZHdlc3QnLCAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNDMgfSxcbiAgeyBjb2RlOiAnTU4nLCBuYW1lOiAnTWlubmVzb3RhJywgICAgICBjb2w6IDQsICByb3c6IDIsIGhvdXNlU2VhdHM6IDgsICByZWdpb246ICdNaWR3ZXN0JywgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDU0IH0sXG4gIHsgY29kZTogJ1dJJywgbmFtZTogJ1dpc2NvbnNpbicsICAgICAgY29sOiA1LCAgcm93OiAyLCBob3VzZVNlYXRzOiA4LCAgcmVnaW9uOiAnTWlkd2VzdCcsICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1MSB9LFxuICB7IGNvZGU6ICdNSScsIG5hbWU6ICdNaWNoaWdhbicsICAgICAgIGNvbDogNiwgIHJvdzogMiwgaG91c2VTZWF0czogMTMsIHJlZ2lvbjogJ01pZHdlc3QnLCAgIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTMgfSxcbiAgeyBjb2RlOiAnTlknLCBuYW1lOiAnTmV3IFlvcmsnLCAgICAgICBjb2w6IDgsICByb3c6IDIsIGhvdXNlU2VhdHM6IDI2LCByZWdpb246ICdOb3J0aGVhc3QnLCB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDU2IH0sXG4gIHsgY29kZTogJ01BJywgbmFtZTogJ01hc3NhY2h1c2V0dHMnLCAgY29sOiA5LCAgcm93OiAyLCBob3VzZVNlYXRzOiA5LCAgcmVnaW9uOiAnTm9ydGhlYXN0JywgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1NyB9LFxuICB7IGNvZGU6ICdSSScsIG5hbWU6ICdSaG9kZSBJc2xhbmQnLCAgIGNvbDogMTAsIHJvdzogMiwgaG91c2VTZWF0czogMiwgIHJlZ2lvbjogJ05vcnRoZWFzdCcsIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNTUgfSxcblxuICAvLyBSb3cgM1xuICB7IGNvZGU6ICdPUicsIG5hbWU6ICdPcmVnb24nLCAgICAgICAgIGNvbDogMCwgIHJvdzogMywgaG91c2VTZWF0czogNiwgIHJlZ2lvbjogJ1dlc3QnLCAgICAgIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNTQgfSxcbiAgeyBjb2RlOiAnTlYnLCBuYW1lOiAnTmV2YWRhJywgICAgICAgICBjb2w6IDEsICByb3c6IDMsIGhvdXNlU2VhdHM6IDQsICByZWdpb246ICdXZXN0JywgICAgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDUyIH0sXG4gIHsgY29kZTogJ1dZJywgbmFtZTogJ1d5b21pbmcnLCAgICAgICAgY29sOiAyLCAgcm93OiAzLCBob3VzZVNlYXRzOiAxLCAgcmVnaW9uOiAnV2VzdCcsICAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA0MiB9LFxuICB7IGNvZGU6ICdTRCcsIG5hbWU6ICdTb3V0aCBEYWtvdGEnLCAgIGNvbDogMywgIHJvdzogMywgaG91c2VTZWF0czogMSwgIHJlZ2lvbjogJ01pZHdlc3QnLCAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNDQgfSxcbiAgeyBjb2RlOiAnSUEnLCBuYW1lOiAnSW93YScsICAgICAgICAgICBjb2w6IDQsICByb3c6IDMsIGhvdXNlU2VhdHM6IDQsICByZWdpb246ICdNaWR3ZXN0JywgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ5IH0sXG4gIHsgY29kZTogJ0lMJywgbmFtZTogJ0lsbGlub2lzJywgICAgICAgY29sOiA1LCAgcm93OiAzLCBob3VzZVNlYXRzOiAxNywgcmVnaW9uOiAnTWlkd2VzdCcsICAgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1NSB9LFxuICB7IGNvZGU6ICdJTicsIG5hbWU6ICdJbmRpYW5hJywgICAgICAgIGNvbDogNiwgIHJvdzogMywgaG91c2VTZWF0czogOSwgIHJlZ2lvbjogJ01pZHdlc3QnLCAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNDcgfSxcbiAgeyBjb2RlOiAnT0gnLCBuYW1lOiAnT2hpbycsICAgICAgICAgICBjb2w6IDcsICByb3c6IDMsIGhvdXNlU2VhdHM6IDE1LCByZWdpb246ICdNaWR3ZXN0JywgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDUwIH0sXG4gIHsgY29kZTogJ1BBJywgbmFtZTogJ1Blbm5zeWx2YW5pYScsICAgY29sOiA4LCAgcm93OiAzLCBob3VzZVNlYXRzOiAxNywgcmVnaW9uOiAnTm9ydGhlYXN0JywgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1MyB9LFxuICB7IGNvZGU6ICdOSicsIG5hbWU6ICdOZXcgSmVyc2V5JywgICAgIGNvbDogOSwgIHJvdzogMywgaG91c2VTZWF0czogMTIsIHJlZ2lvbjogJ05vcnRoZWFzdCcsIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTYgfSxcbiAgeyBjb2RlOiAnQ1QnLCBuYW1lOiAnQ29ubmVjdGljdXQnLCAgICBjb2w6IDEwLCByb3c6IDMsIGhvdXNlU2VhdHM6IDUsICByZWdpb246ICdOb3J0aGVhc3QnLCB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDU1IH0sXG5cbiAgLy8gUm93IDRcbiAgeyBjb2RlOiAnQ0EnLCBuYW1lOiAnQ2FsaWZvcm5pYScsICAgICBjb2w6IDAsICByb3c6IDQsIGhvdXNlU2VhdHM6IDUyLCByZWdpb246ICdXZXN0JywgICAgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDU2IH0sXG4gIHsgY29kZTogJ1VUJywgbmFtZTogJ1V0YWgnLCAgICAgICAgICAgY29sOiAxLCAgcm93OiA0LCBob3VzZVNlYXRzOiA0LCAgcmVnaW9uOiAnV2VzdCcsICAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA0NyB9LFxuICB7IGNvZGU6ICdDTycsIG5hbWU6ICdDb2xvcmFkbycsICAgICAgIGNvbDogMiwgIHJvdzogNCwgaG91c2VTZWF0czogOCwgIHJlZ2lvbjogJ1dlc3QnLCAgICAgIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTQgfSxcbiAgeyBjb2RlOiAnTkUnLCBuYW1lOiAnTmVicmFza2EnLCAgICAgICBjb2w6IDMsICByb3c6IDQsIGhvdXNlU2VhdHM6IDMsICByZWdpb246ICdNaWR3ZXN0JywgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ2IH0sXG4gIHsgY29kZTogJ01PJywgbmFtZTogJ01pc3NvdXJpJywgICAgICAgY29sOiA0LCAgcm93OiA0LCBob3VzZVNlYXRzOiA4LCAgcmVnaW9uOiAnTWlkd2VzdCcsICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA0NyB9LFxuICB7IGNvZGU6ICdLWScsIG5hbWU6ICdLZW50dWNreScsICAgICAgIGNvbDogNSwgIHJvdzogNCwgaG91c2VTZWF0czogNiwgIHJlZ2lvbjogJ1NvdXRoJywgICAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNDUgfSxcbiAgeyBjb2RlOiAnV1YnLCBuYW1lOiAnV2VzdCBWaXJnaW5pYScsICBjb2w6IDYsICByb3c6IDQsIGhvdXNlU2VhdHM6IDIsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ0IH0sXG4gIHsgY29kZTogJ1ZBJywgbmFtZTogJ1ZpcmdpbmlhJywgICAgICAgY29sOiA3LCAgcm93OiA0LCBob3VzZVNlYXRzOiAxMSwgcmVnaW9uOiAnU291dGgnLCAgICAgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1MyB9LFxuICB7IGNvZGU6ICdNRCcsIG5hbWU6ICdNYXJ5bGFuZCcsICAgICAgIGNvbDogOCwgIHJvdzogNCwgaG91c2VTZWF0czogOCwgIHJlZ2lvbjogJ1NvdXRoJywgICAgIHVyYmFuUnVyYWw6ICd1cmJhbicsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTUgfSxcbiAgeyBjb2RlOiAnREUnLCBuYW1lOiAnRGVsYXdhcmUnLCAgICAgICBjb2w6IDksICByb3c6IDQsIGhvdXNlU2VhdHM6IDEsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDU0IH0sXG5cbiAgLy8gUm93IDVcbiAgeyBjb2RlOiAnQVonLCBuYW1lOiAnQXJpem9uYScsICAgICAgICBjb2w6IDEsICByb3c6IDUsIGhvdXNlU2VhdHM6IDksICByZWdpb246ICdXZXN0JywgICAgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDUxIH0sXG4gIHsgY29kZTogJ05NJywgbmFtZTogJ05ldyBNZXhpY28nLCAgICAgY29sOiAyLCAgcm93OiA1LCBob3VzZVNlYXRzOiAzLCAgcmVnaW9uOiAnV2VzdCcsICAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA1MiB9LFxuICB7IGNvZGU6ICdLUycsIG5hbWU6ICdLYW5zYXMnLCAgICAgICAgIGNvbDogMywgIHJvdzogNSwgaG91c2VTZWF0czogNCwgIHJlZ2lvbjogJ01pZHdlc3QnLCAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNDYgfSxcbiAgeyBjb2RlOiAnQVInLCBuYW1lOiAnQXJrYW5zYXMnLCAgICAgICBjb2w6IDQsICByb3c6IDUsIGhvdXNlU2VhdHM6IDQsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ1IH0sXG4gIHsgY29kZTogJ1ROJywgbmFtZTogJ1Rlbm5lc3NlZScsICAgICAgY29sOiA1LCAgcm93OiA1LCBob3VzZVNlYXRzOiA5LCAgcmVnaW9uOiAnU291dGgnLCAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA0NyB9LFxuICB7IGNvZGU6ICdOQycsIG5hbWU6ICdOb3J0aCBDYXJvbGluYScsIGNvbDogNiwgIHJvdzogNSwgaG91c2VTZWF0czogMTQsIHJlZ2lvbjogJ1NvdXRoJywgICAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNTEgfSxcbiAgeyBjb2RlOiAnU0MnLCBuYW1lOiAnU291dGggQ2Fyb2xpbmEnLCBjb2w6IDcsICByb3c6IDUsIGhvdXNlU2VhdHM6IDcsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ3IH0sXG5cbiAgLy8gUm93IDZcbiAgeyBjb2RlOiAnT0snLCBuYW1lOiAnT2tsYWhvbWEnLCAgICAgICBjb2w6IDMsICByb3c6IDYsIGhvdXNlU2VhdHM6IDUsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ0IH0sXG4gIHsgY29kZTogJ0xBJywgbmFtZTogJ0xvdWlzaWFuYScsICAgICAgY29sOiA0LCAgcm93OiA2LCBob3VzZVNlYXRzOiA2LCAgcmVnaW9uOiAnU291dGgnLCAgICAgdXJiYW5SdXJhbDogJ3J1cmFsJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA0NiB9LFxuICB7IGNvZGU6ICdNUycsIG5hbWU6ICdNaXNzaXNzaXBwaScsICAgIGNvbDogNSwgIHJvdzogNiwgaG91c2VTZWF0czogNCwgIHJlZ2lvbjogJ1NvdXRoJywgICAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnc21hbGwnLCBiYXNlU3VwcG9ydDogNDQgfSxcbiAgeyBjb2RlOiAnQUwnLCBuYW1lOiAnQWxhYmFtYScsICAgICAgICBjb2w6IDYsICByb3c6IDYsIGhvdXNlU2VhdHM6IDcsICByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAncnVyYWwnLCBzaXplQmxvYzogJ3NtYWxsJywgYmFzZVN1cHBvcnQ6IDQ1IH0sXG4gIHsgY29kZTogJ0dBJywgbmFtZTogJ0dlb3JnaWEnLCAgICAgICAgY29sOiA3LCAgcm93OiA2LCBob3VzZVNlYXRzOiAxNCwgcmVnaW9uOiAnU291dGgnLCAgICAgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdsYXJnZScsIGJhc2VTdXBwb3J0OiA1MiB9LFxuXG4gIC8vIFJvdyA3XG4gIHsgY29kZTogJ0hJJywgbmFtZTogJ0hhd2FpaScsICAgICAgICAgY29sOiAwLCAgcm93OiA3LCBob3VzZVNlYXRzOiAyLCAgcmVnaW9uOiAnV2VzdCcsICAgICAgdXJiYW5SdXJhbDogJ3VyYmFuJywgc2l6ZUJsb2M6ICdzbWFsbCcsIGJhc2VTdXBwb3J0OiA1NSB9LFxuICB7IGNvZGU6ICdUWCcsIG5hbWU6ICdUZXhhcycsICAgICAgICAgIGNvbDogMywgIHJvdzogNywgaG91c2VTZWF0czogMzgsIHJlZ2lvbjogJ1NvdXRoJywgICAgIHVyYmFuUnVyYWw6ICdydXJhbCcsIHNpemVCbG9jOiAnbGFyZ2UnLCBiYXNlU3VwcG9ydDogNDggfSxcbiAgeyBjb2RlOiAnRkwnLCBuYW1lOiAnRmxvcmlkYScsICAgICAgICBjb2w6IDgsICByb3c6IDcsIGhvdXNlU2VhdHM6IDI4LCByZWdpb246ICdTb3V0aCcsICAgICB1cmJhblJ1cmFsOiAndXJiYW4nLCBzaXplQmxvYzogJ2xhcmdlJywgYmFzZVN1cHBvcnQ6IDUxIH0sXG5dO1xuIiwgImltcG9ydCB7IENsYXVzZUdyb3VwLCBMb2JieUV2ZW50VGVtcGxhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsQ2xhdXNlcygpOiBDbGF1c2VHcm91cFtdIHtcbiAgcmV0dXJuIFtcbiAgICB7XG4gICAgICBpZDogJ2VuZm9yY2VtZW50JyxcbiAgICAgIHRpdGxlOiAnSS4gRW5mb3JjZW1lbnQgQXV0aG9yaXR5JyxcbiAgICAgIHNlbGVjdGVkSW5kZXg6IDAsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2ZlZGVyYWwtbWFuZGF0ZScsXG4gICAgICAgICAgbGFiZWw6ICdGZWRlcmFsIE1hbmRhdGUnLFxuICAgICAgICAgIHN1bW1hcnk6ICcrVXJiYW4gK0xhcmdlIFx1MDBCNyAtUnVyYWwnLFxuICAgICAgICAgIGRlbHRhczogeyBydXJhbDogLTYsIHVyYmFuOiA5LCBsYXJnZTogNiwgc21hbGw6IC00IH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3N0YXRlLWZsZXhpYmlsaXR5JyxcbiAgICAgICAgICBsYWJlbDogJ1N0YXRlIEZsZXhpYmlsaXR5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnK1J1cmFsICtTbWFsbCBcdTAwQjcgLVVyYmFuJyxcbiAgICAgICAgICBkZWx0YXM6IHsgcnVyYWw6IDksIHVyYmFuOiAtNSwgbGFyZ2U6IC00LCBzbWFsbDogOCB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnc2NvcGUnLFxuICAgICAgdGl0bGU6ICdJSS4gQW1lbmRtZW50IFNjb3BlJyxcbiAgICAgIHNlbGVjdGVkSW5kZXg6IDAsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2Jyb2FkLXJlZm9ybScsXG4gICAgICAgICAgbGFiZWw6ICdCcm9hZCBSZWZvcm0nLFxuICAgICAgICAgIHN1bW1hcnk6ICcrVXJiYW4gK1NtYWxsIFx1MDBCNyAtUnVyYWwnLFxuICAgICAgICAgIGRlbHRhczogeyBydXJhbDogLTUsIHVyYmFuOiA4LCBsYXJnZTogLTIsIHNtYWxsOiA1IH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3RhcmdldGVkLXByb3Zpc2lvbicsXG4gICAgICAgICAgbGFiZWw6ICdUYXJnZXRlZCBUZXh0JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnK1J1cmFsICtMYXJnZSBcdTAwQjcgLVVyYmFuJyxcbiAgICAgICAgICBkZWx0YXM6IHsgcnVyYWw6IDcsIHVyYmFuOiAtNCwgbGFyZ2U6IDYsIHNtYWxsOiAtMiB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnZnVuZGluZycsXG4gICAgICB0aXRsZTogJ0lJSS4gSW1wbGVtZW50YXRpb24gRm9ybXVsYScsXG4gICAgICBzZWxlY3RlZEluZGV4OiAwLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdibG9jay1ncmFudHMnLFxuICAgICAgICAgIGxhYmVsOiAnRXF1YWwgU3RhdGUgR3JhbnRzJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnK1NtYWxsICtSdXJhbCBcdTAwQjcgLUxhcmdlJyxcbiAgICAgICAgICBkZWx0YXM6IHsgcnVyYWw6IDYsIHVyYmFuOiAtMywgbGFyZ2U6IC01LCBzbWFsbDogOSB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdwb3B1bGF0aW9uLWZvcm11bGEnLFxuICAgICAgICAgIGxhYmVsOiAnUG9wdWxhdGlvbiBGb3JtdWxhJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnK0xhcmdlICtVcmJhbiBcdTAwQjcgLVNtYWxsJyxcbiAgICAgICAgICBkZWx0YXM6IHsgcnVyYWw6IC0zLCB1cmJhbjogNiwgbGFyZ2U6IDksIHNtYWxsOiAtNiB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAncmV2aWV3JyxcbiAgICAgIHRpdGxlOiAnSVYuIE92ZXJzaWdodCAmIFJldmlldycsXG4gICAgICBzZWxlY3RlZEluZGV4OiAwLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdwZXJtYW5lbnQtY2xhdXNlJyxcbiAgICAgICAgICBsYWJlbDogJ1Blcm1hbmVudCBSdWxlJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnK0xhcmdlICtVcmJhbiBcdTAwQjcgLVNtYWxsJyxcbiAgICAgICAgICBkZWx0YXM6IHsgcnVyYWw6IC0zLCB1cmJhbjogNSwgbGFyZ2U6IDUsIHNtYWxsOiAtMyB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdwZXJpb2RpYy1yZXZpZXcnLFxuICAgICAgICAgIGxhYmVsOiAnRGVjZW5uaWFsIFJldmlldycsXG4gICAgICAgICAgc3VtbWFyeTogJytSdXJhbCArU21hbGwgXHUwMEI3IC1MYXJnZScsXG4gICAgICAgICAgZGVsdGFzOiB7IHJ1cmFsOiA2LCB1cmJhbjogLTIsIGxhcmdlOiAtMywgc21hbGw6IDYgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgXTtcbn1cblxuZXhwb3J0IGNvbnN0IExPQkJZX0VWRU5UX1RFTVBMQVRFUzogTG9iYnlFdmVudFRlbXBsYXRlW10gPSBbXG4gIHtcbiAgICBpZDogJ2hlYXJ0bGFuZC1hZycsXG4gICAgdGl0bGU6ICdIZWFydGxhbmQgRmFybSBCdXJlYXUnLFxuICAgIHRhcmdldENsYXVzZUlkOiAnZW5mb3JjZW1lbnQnLFxuICAgIHRhcmdldE9wdGlvbkluZGV4OiAwLFxuICAgIGFmZmVjdGVkQmxvYzogJ3J1cmFsJyxcbiAgICBkZXNjcmlwdGlvbjogJ09wcG9zZXMgRmVkZXJhbCBNYW5kYXRlOyBwcmVzc3VyaW5nIFJ1cmFsIGxlZ2lzbGF0dXJlcyB0byBzdGFsbCByYXRpZmljYXRpb24uJyxcbiAgICBwZW5hbHR5OiAxMixcbiAgICBkdXJhdGlvblNlYzogMjIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21ldHJvLW1heW9ycycsXG4gICAgdGl0bGU6ICdNZXRybyBNYXlvcnMgQ29hbGl0aW9uJyxcbiAgICB0YXJnZXRDbGF1c2VJZDogJ2VuZm9yY2VtZW50JyxcbiAgICB0YXJnZXRPcHRpb25JbmRleDogMSxcbiAgICBhZmZlY3RlZEJsb2M6ICd1cmJhbicsXG4gICAgZGVzY3JpcHRpb246ICdXYXJucyBTdGF0ZSBGbGV4aWJpbGl0eSB3ZWFrZW5zIGVuZm9yY2VtZW50IGFjcm9zcyBVcmJhbiBkZWxlZ2F0aW9ucy4nLFxuICAgIHBlbmFsdHk6IDEyLFxuICAgIGR1cmF0aW9uU2VjOiAyMixcbiAgfSxcbiAge1xuICAgIGlkOiAnc21hbGwtc3RhdGUtY2F1Y3VzJyxcbiAgICB0aXRsZTogJ1NtYWxsLVN0YXRlIFNvdmVyZWlnbnR5IExlYWd1ZScsXG4gICAgdGFyZ2V0Q2xhdXNlSWQ6ICdmdW5kaW5nJyxcbiAgICB0YXJnZXRPcHRpb25JbmRleDogMSxcbiAgICBhZmZlY3RlZEJsb2M6ICdzbWFsbCcsXG4gICAgZGVzY3JpcHRpb246ICdQcm90ZXN0cyBQb3B1bGF0aW9uIEZvcm11bGE7IHJhbGx5aW5nIFNtYWxsIHN0YXRlcyB0byBob2xkIGJhY2sgdm90ZXMuJyxcbiAgICBwZW5hbHR5OiAxMyxcbiAgICBkdXJhdGlvblNlYzogMjIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbW1lcmNlLWd1aWxkJyxcbiAgICB0aXRsZTogJ0ludGVyc3RhdGUgQ29tbWVyY2UgR3VpbGQnLFxuICAgIHRhcmdldENsYXVzZUlkOiAnc2NvcGUnLFxuICAgIHRhcmdldE9wdGlvbkluZGV4OiAwLFxuICAgIGFmZmVjdGVkQmxvYzogJ2xhcmdlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0NoYWxsZW5nZXMgQnJvYWQgUmVmb3JtIHNjb3BlOyBsb2JieWluZyBMYXJnZSBzdGF0ZSBjYXBpdG9scyBhZ2FpbnN0IGl0LicsXG4gICAgcGVuYWx0eTogMTEsXG4gICAgZHVyYXRpb25TZWM6IDIyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaXZpYy1yZWZvcm1lcnMnLFxuICAgIHRpdGxlOiAnQ29hc3RhbCBDaXZpYyBBbGxpYW5jZScsXG4gICAgdGFyZ2V0Q2xhdXNlSWQ6ICdzY29wZScsXG4gICAgdGFyZ2V0T3B0aW9uSW5kZXg6IDEsXG4gICAgYWZmZWN0ZWRCbG9jOiAndXJiYW4nLFxuICAgIGRlc2NyaXB0aW9uOiAnQXJndWVzIFRhcmdldGVkIFRleHQgaXMgdG9vIG5hcnJvdzsgY29vbGluZyBlbnRodXNpYXNtIGluIFVyYmFuIGh1YnMuJyxcbiAgICBwZW5hbHR5OiAxMSxcbiAgICBkdXJhdGlvblNlYzogMjIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0YXRlLXRyZWFzdXJlcnMnLFxuICAgIHRpdGxlOiAnQ291bmNpbCBvZiBTdGF0ZSBUcmVhc3VyZXJzJyxcbiAgICB0YXJnZXRDbGF1c2VJZDogJ2Z1bmRpbmcnLFxuICAgIHRhcmdldE9wdGlvbkluZGV4OiAwLFxuICAgIGFmZmVjdGVkQmxvYzogJ2xhcmdlJyxcbiAgICBkZXNjcmlwdGlvbjogJ09iamVjdHMgdG8gRXF1YWwgU3RhdGUgR3JhbnRzOyBzd2F5aW5nIExhcmdlIHN0YXRlIGFzc2VtYmxpZXMuJyxcbiAgICBwZW5hbHR5OiAxMixcbiAgICBkdXJhdGlvblNlYzogMjIsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7XG4gIEFjdGl2ZUxvYmJ5RXZlbnQsXG4gIEJsb2NUYWcsXG4gIENsYXVzZUdyb3VwLFxuICBHYW1lU2NyZWVuLFxuICBPdXRjb21lLFxuICBQaGFzZSxcbiAgU2VhbFN0YW1wQmFubmVyLFxuICBTaW1FdmVudCxcbiAgU3RhdGVFbnRpdHksXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IFNUQVRFX1NFRURTIH0gZnJvbSAnLi4vZGF0YS9zdGF0ZXMnO1xuaW1wb3J0IHsgY3JlYXRlSW5pdGlhbENsYXVzZXMsIExPQkJZX0VWRU5UX1RFTVBMQVRFUyB9IGZyb20gJy4uL2RhdGEvYW1lbmRtZW50JztcblxuZXhwb3J0IGNvbnN0IEhPVVNFX1RIUkVTSE9MRCA9IDI5MDtcbmV4cG9ydCBjb25zdCBIT1VTRV9UT1RBTCA9IDQzNTtcbmV4cG9ydCBjb25zdCBTRU5BVEVfVEhSRVNIT0xEID0gNjc7XG5leHBvcnQgY29uc3QgU0VOQVRFX1RPVEFMID0gMTAwO1xuZXhwb3J0IGNvbnN0IFJBVElGWV9USFJFU0hPTEQgPSAzODtcbmV4cG9ydCBjb25zdCBTVEFURVNfVE9UQUwgPSA1MDtcbmV4cG9ydCBjb25zdCBUT1RBTF9NT05USFMgPSA4NDsgLy8gNy15ZWFyIEFydGljbGUgViBzdW5zZXQgZGVhZGxpbmVcblxuZXhwb3J0IGNvbnN0IENPU1RfTE9CQllfQkxPQyA9IDIyO1xuZXhwb3J0IGNvbnN0IENPU1RfTE9CQllfU1RBVEUgPSAxNDtcbmV4cG9ydCBjb25zdCBDT1NUX0NPVU5URVIgPSAyNTtcbmV4cG9ydCBjb25zdCBDT1NUX0NPTVBST01JU0UgPSAyODtcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBsbzogbnVtYmVyLCBoaTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgdikpO1xufVxuXG5leHBvcnQgY2xhc3MgQXJ0aWNsZVZTaW11bGF0aW9uIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcGhhc2U6IFBoYXNlID0gJ2NvbmdyZXNzJztcbiAgb3V0Y29tZTogT3V0Y29tZSA9ICdub25lJztcbiAgcGF1c2VkID0gZmFsc2U7XG4gIHNwZWVkTXVsdGlwbGllcjogMSB8IDIgPSAxO1xuXG4gIG1vbnRoc1JlbWFpbmluZyA9IFRPVEFMX01PTlRIUztcbiAgY2FwaXRhbCA9IDYyO1xuICBtYXhDYXBpdGFsID0gMTAwO1xuICBzY29yZSA9IDA7XG5cbiAgaG91c2VWb3RlcyA9IDA7XG4gIHNlbmF0ZVZvdGVzID0gMDtcbiAgcmF0aWZpZWRDb3VudCA9IDA7XG4gIGNvbmdyZXNzRmluYWxIb3VzZSA9IDA7XG4gIGNvbmdyZXNzRmluYWxTZW5hdGUgPSAwO1xuXG4gIHN0YXRlczogU3RhdGVFbnRpdHlbXSA9IFtdO1xuICBjbGF1c2VzOiBDbGF1c2VHcm91cFtdID0gW107XG4gIGJsb2NCb251czogUmVjb3JkPEJsb2NUYWcsIG51bWJlcj4gPSB7IHJ1cmFsOiAwLCB1cmJhbjogMCwgbGFyZ2U6IDAsIHNtYWxsOiAwIH07XG4gIG5hdGlvbmFsQm9udXMgPSAwO1xuXG4gIHNlbGVjdGVkU3RhdGVDb2RlOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgaG92ZXJlZFN0YXRlQ29kZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGFjdGl2ZUxvYmJ5OiBBY3RpdmVMb2JieUV2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHNlYWxCYW5uZXI6IFNlYWxTdGFtcEJhbm5lciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgbG9iYnlDb29sZG93biA9IDExO1xuICBwcml2YXRlIGxvYmJ5Q291bnRlciA9IDA7XG4gIHByaXZhdGUgbGlzdGVuZXJzOiBBcnJheTwoZXY6IFNpbUV2ZW50KSA9PiB2b2lkPiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMucmVzZXQoJ3RpdGxlJyk7XG4gIH1cblxuICBvbkV2ZW50KGNiOiAoZXY6IFNpbUV2ZW50KSA9PiB2b2lkKTogKCkgPT4gdm9pZCB7XG4gICAgdGhpcy5saXN0ZW5lcnMucHVzaChjYik7XG4gICAgcmV0dXJuICgpID0+IHtcbiAgICAgIHRoaXMubGlzdGVuZXJzID0gdGhpcy5saXN0ZW5lcnMuZmlsdGVyKChmbikgPT4gZm4gIT09IGNiKTtcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0KGV2OiBTaW1FdmVudCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2Igb2YgdGhpcy5saXN0ZW5lcnMpIGNiKGV2KTtcbiAgfVxuXG4gIHJlc2V0KG5leHRTY3JlZW46IEdhbWVTY3JlZW4gPSAncGxheWluZycpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IG5leHRTY3JlZW47XG4gICAgdGhpcy5waGFzZSA9ICdjb25ncmVzcyc7XG4gICAgdGhpcy5vdXRjb21lID0gJ25vbmUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zcGVlZE11bHRpcGxpZXIgPSAxO1xuICAgIHRoaXMubW9udGhzUmVtYWluaW5nID0gVE9UQUxfTU9OVEhTO1xuICAgIHRoaXMuY2FwaXRhbCA9IDYyO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucmF0aWZpZWRDb3VudCA9IDA7XG4gICAgdGhpcy5jb25ncmVzc0ZpbmFsSG91c2UgPSAwO1xuICAgIHRoaXMuY29uZ3Jlc3NGaW5hbFNlbmF0ZSA9IDA7XG4gICAgdGhpcy5ibG9jQm9udXMgPSB7IHJ1cmFsOiAwLCB1cmJhbjogMCwgbGFyZ2U6IDAsIHNtYWxsOiAwIH07XG4gICAgdGhpcy5uYXRpb25hbEJvbnVzID0gMDtcbiAgICB0aGlzLmNsYXVzZXMgPSBjcmVhdGVJbml0aWFsQ2xhdXNlcygpO1xuICAgIHRoaXMuYWN0aXZlTG9iYnkgPSBudWxsO1xuICAgIHRoaXMuc2VhbEJhbm5lciA9IG51bGw7XG4gICAgdGhpcy5sb2JieUNvb2xkb3duID0gMTE7XG4gICAgdGhpcy5sb2JieUNvdW50ZXIgPSAwO1xuICAgIHRoaXMuc2VsZWN0ZWRTdGF0ZUNvZGUgPSAnUEEnO1xuXG4gICAgdGhpcy5zdGF0ZXMgPSBTVEFURV9TRUVEUy5tYXAoKHNlZWQpID0+ICh7XG4gICAgICAuLi5zZWVkLFxuICAgICAgc3VwcG9ydDogc2VlZC5iYXNlU3VwcG9ydCxcbiAgICAgIHRhcmdldFN1cHBvcnQ6IHNlZWQuYmFzZVN1cHBvcnQsXG4gICAgICBkaXJlY3RCb251czogMCxcbiAgICAgIHN0YXR1czogJ3VuY29tbWl0dGVkJyxcbiAgICAgIHJhdGlmeVByb2dyZXNzOiAwLFxuICAgICAgZmxpcEFuaW06IDAsXG4gICAgICBnbG93VGltZXI6IDAsXG4gICAgICBwdWxzZVRpbWVyOiAwLFxuICAgIH0pKTtcblxuICAgIHRoaXMucmVjb21wdXRlVGFyZ2V0cygpO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIHN0LnN1cHBvcnQgPSBzdC50YXJnZXRTdXBwb3J0O1xuICAgICAgdGhpcy51cGRhdGVTdGF0ZVN0YXR1cyhzdCk7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlQ291bnRzKCk7XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldCgncGxheWluZycpO1xuICB9XG5cbiAgZ2V0QmxvY0RlbHRhc0Zyb21DbGF1c2VzKCk6IFJlY29yZDxCbG9jVGFnLCBudW1iZXI+IHtcbiAgICBjb25zdCB0b3RhbHM6IFJlY29yZDxCbG9jVGFnLCBudW1iZXI+ID0geyBydXJhbDogMCwgdXJiYW46IDAsIGxhcmdlOiAwLCBzbWFsbDogMCB9O1xuICAgIGZvciAoY29uc3QgZ3JvdXAgb2YgdGhpcy5jbGF1c2VzKSB7XG4gICAgICBjb25zdCBvcHQgPSBncm91cC5vcHRpb25zW2dyb3VwLnNlbGVjdGVkSW5kZXhdO1xuICAgICAgdG90YWxzLnJ1cmFsICs9IG9wdC5kZWx0YXMucnVyYWw7XG4gICAgICB0b3RhbHMudXJiYW4gKz0gb3B0LmRlbHRhcy51cmJhbjtcbiAgICAgIHRvdGFscy5sYXJnZSArPSBvcHQuZGVsdGFzLmxhcmdlO1xuICAgICAgdG90YWxzLnNtYWxsICs9IG9wdC5kZWx0YXMuc21hbGw7XG4gICAgfVxuICAgIHJldHVybiB0b3RhbHM7XG4gIH1cblxuICBnZXRCbG9jQXZlcmFnZVN1cHBvcnQoKTogUmVjb3JkPEJsb2NUYWcsIG51bWJlcj4ge1xuICAgIGNvbnN0IHN1bXM6IFJlY29yZDxCbG9jVGFnLCBudW1iZXI+ID0geyBydXJhbDogMCwgdXJiYW46IDAsIGxhcmdlOiAwLCBzbWFsbDogMCB9O1xuICAgIGNvbnN0IGNvdW50czogUmVjb3JkPEJsb2NUYWcsIG51bWJlcj4gPSB7IHJ1cmFsOiAwLCB1cmJhbjogMCwgbGFyZ2U6IDAsIHNtYWxsOiAwIH07XG4gICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLnN0YXRlcykge1xuICAgICAgc3Vtc1tzdC51cmJhblJ1cmFsXSArPSBzdC5zdXBwb3J0O1xuICAgICAgY291bnRzW3N0LnVyYmFuUnVyYWxdICs9IDE7XG4gICAgICBzdW1zW3N0LnNpemVCbG9jXSArPSBzdC5zdXBwb3J0O1xuICAgICAgY291bnRzW3N0LnNpemVCbG9jXSArPSAxO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgcnVyYWw6IE1hdGgucm91bmQoc3Vtcy5ydXJhbCAvIE1hdGgubWF4KDEsIGNvdW50cy5ydXJhbCkpLFxuICAgICAgdXJiYW46IE1hdGgucm91bmQoc3Vtcy51cmJhbiAvIE1hdGgubWF4KDEsIGNvdW50cy51cmJhbikpLFxuICAgICAgbGFyZ2U6IE1hdGgucm91bmQoc3Vtcy5sYXJnZSAvIE1hdGgubWF4KDEsIGNvdW50cy5sYXJnZSkpLFxuICAgICAgc21hbGw6IE1hdGgucm91bmQoc3Vtcy5zbWFsbCAvIE1hdGgubWF4KDEsIGNvdW50cy5zbWFsbCkpLFxuICAgIH07XG4gIH1cblxuICBpc1N0YXRlVGhyZWF0ZW5lZChzdDogU3RhdGVFbnRpdHkpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTG9iYnkgfHwgc3Quc3RhdHVzID09PSAncmF0aWZpZWQnKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHN0LnVyYmFuUnVyYWwgPT09IHRoaXMuYWN0aXZlTG9iYnkuYWZmZWN0ZWRCbG9jIHx8IHN0LnNpemVCbG9jID09PSB0aGlzLmFjdGl2ZUxvYmJ5LmFmZmVjdGVkQmxvYztcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlVGFyZ2V0cygpOiB2b2lkIHtcbiAgICBjb25zdCBjbGF1c2VEZWx0YXMgPSB0aGlzLmdldEJsb2NEZWx0YXNGcm9tQ2xhdXNlcygpO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIGlmIChzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcpIHtcbiAgICAgICAgc3QudGFyZ2V0U3VwcG9ydCA9IE1hdGgubWF4KHN0LnN1cHBvcnQsIDg2KTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCB1ckRlbHRhID0gY2xhdXNlRGVsdGFzW3N0LnVyYmFuUnVyYWxdICsgdGhpcy5ibG9jQm9udXNbc3QudXJiYW5SdXJhbF07XG4gICAgICBjb25zdCBzekRlbHRhID0gY2xhdXNlRGVsdGFzW3N0LnNpemVCbG9jXSArIHRoaXMuYmxvY0JvbnVzW3N0LnNpemVCbG9jXTtcbiAgICAgIGNvbnN0IGxvYmJ5UGVuYWx0eSA9IHRoaXMuaXNTdGF0ZVRocmVhdGVuZWQoc3QpICYmIHRoaXMuYWN0aXZlTG9iYnkgPyB0aGlzLmFjdGl2ZUxvYmJ5LnBlbmFsdHkgOiAwO1xuICAgICAgc3QudGFyZ2V0U3VwcG9ydCA9IGNsYW1wKFxuICAgICAgICBzdC5iYXNlU3VwcG9ydCArIHVyRGVsdGEgKiAwLjcyICsgc3pEZWx0YSAqIDAuNzIgKyB0aGlzLm5hdGlvbmFsQm9udXMgKyBzdC5kaXJlY3RCb251cyAtIGxvYmJ5UGVuYWx0eSxcbiAgICAgICAgMTQsXG4gICAgICAgIDk2LFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0YXRlU3RhdHVzKHN0OiBTdGF0ZUVudGl0eSk6IHZvaWQge1xuICAgIGlmIChzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcpIHJldHVybjtcbiAgICBpZiAoc3Quc3VwcG9ydCA+PSA1OCkge1xuICAgICAgc3Quc3RhdHVzID0gJ2xlYW5pbmcnO1xuICAgIH0gZWxzZSBpZiAoc3Quc3VwcG9ydCA+PSA0NCkge1xuICAgICAgc3Quc3RhdHVzID0gJ3VuY29tbWl0dGVkJztcbiAgICB9IGVsc2Uge1xuICAgICAgc3Quc3RhdHVzID0gJ29wcG9zZWQnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlQ291bnRzKCk6IHZvaWQge1xuICAgIGxldCBob3VzZSA9IDA7XG4gICAgbGV0IHNlbmF0ZSA9IDA7XG4gICAgbGV0IHJhdGlmaWVkID0gMDtcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhdGVzKSB7XG4gICAgICBpZiAoc3Quc3RhdHVzID09PSAncmF0aWZpZWQnKSB7XG4gICAgICAgIHJhdGlmaWVkKys7XG4gICAgICAgIGhvdXNlICs9IHN0LmhvdXNlU2VhdHM7XG4gICAgICAgIHNlbmF0ZSArPSAyO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgaG91c2VSYXRpbyA9IGNsYW1wKChzdC5zdXBwb3J0IC0gMjMpIC8gNjAsIDAsIDEpO1xuICAgICAgICBob3VzZSArPSBNYXRoLnJvdW5kKHN0LmhvdXNlU2VhdHMgKiBob3VzZVJhdGlvKTtcbiAgICAgICAgaWYgKHN0LnN1cHBvcnQgPj0gNjUpIHtcbiAgICAgICAgICBzZW5hdGUgKz0gMjtcbiAgICAgICAgfSBlbHNlIGlmIChzdC5zdXBwb3J0ID49IDQ3KSB7XG4gICAgICAgICAgc2VuYXRlICs9IDE7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb25ncmVzcycpIHtcbiAgICAgIHRoaXMuaG91c2VWb3RlcyA9IGNsYW1wKGhvdXNlLCAwLCBIT1VTRV9UT1RBTCk7XG4gICAgICB0aGlzLnNlbmF0ZVZvdGVzID0gY2xhbXAoc2VuYXRlLCAwLCBTRU5BVEVfVE9UQUwpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvdXNlVm90ZXMgPSB0aGlzLmNvbmdyZXNzRmluYWxIb3VzZTtcbiAgICAgIHRoaXMuc2VuYXRlVm90ZXMgPSB0aGlzLmNvbmdyZXNzRmluYWxTZW5hdGU7XG4gICAgfVxuICAgIHRoaXMucmF0aWZpZWRDb3VudCA9IHJhdGlmaWVkO1xuICB9XG5cbiAgc2VsZWN0Q2xhdXNlKGNsYXVzZUlkOiBzdHJpbmcsIG9wdGlvbkluZGV4OiAwIHwgMSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZ3JvdXAgPSB0aGlzLmNsYXVzZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2xhdXNlSWQpO1xuICAgIGlmICghZ3JvdXAgfHwgZ3JvdXAuc2VsZWN0ZWRJbmRleCA9PT0gb3B0aW9uSW5kZXgpIHJldHVybiBmYWxzZTtcbiAgICBncm91cC5zZWxlY3RlZEluZGV4ID0gb3B0aW9uSW5kZXg7XG5cbiAgICAvLyBJZiB0aGUgYWN0aXZlIHNwZWNpYWwgaW50ZXJlc3QgbG9iYnkgb3Bwb3NlZCB0aGUgcHJldmlvdXMgc3RhbmNlLCByZXZpc2luZyBhcHBlYXNlcyB0aGVtIVxuICAgIGlmIChcbiAgICAgIHRoaXMuYWN0aXZlTG9iYnkgJiZcbiAgICAgIHRoaXMuYWN0aXZlTG9iYnkudGFyZ2V0Q2xhdXNlSWQgPT09IGNsYXVzZUlkICYmXG4gICAgICB0aGlzLmFjdGl2ZUxvYmJ5LnRhcmdldE9wdGlvbkluZGV4ICE9PSBvcHRpb25JbmRleFxuICAgICkge1xuICAgICAgY29uc3QgdGl0bGUgPSB0aGlzLmFjdGl2ZUxvYmJ5LnRpdGxlO1xuICAgICAgdGhpcy5hY3RpdmVMb2JieSA9IG51bGw7XG4gICAgICB0aGlzLmxvYmJ5Q29vbGRvd24gPSAxNjtcbiAgICAgIHRoaXMuZW1pdCh7XG4gICAgICAgIHR5cGU6ICdsb2JieS1yZXNvbHZlZCcsXG4gICAgICAgIG1lc3NhZ2U6IGAke3RpdGxlfSB3aXRoZHJldyBhZnRlciBjbGF1c2UgcmV2aXNpb24hYCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlVGFyZ2V0cygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgbG9iYnlCbG9jKGJsb2M6IEJsb2NUYWcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhcGl0YWwgPCBDT1NUX0xPQkJZX0JMT0MpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmNhcGl0YWwgLT0gQ09TVF9MT0JCWV9CTE9DO1xuICAgIHRoaXMuYmxvY0JvbnVzW2Jsb2NdID0gY2xhbXAodGhpcy5ibG9jQm9udXNbYmxvY10gKyA5LjUsIC0xMCwgMjYpO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIGlmIChzdC51cmJhblJ1cmFsID09PSBibG9jIHx8IHN0LnNpemVCbG9jID09PSBibG9jKSB7XG4gICAgICAgIHN0LnB1bHNlVGltZXIgPSAwLjY1O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZVRhcmdldHMoKTtcbiAgICB0aGlzLmVtaXQoe1xuICAgICAgdHlwZTogJ2FjdGlvbi1mZWVkYmFjaycsXG4gICAgICBtZXNzYWdlOiBgTG9iYmllZCAke2Jsb2MudG9VcHBlckNhc2UoKX0gYmxvYyAoKzkgc3VwcG9ydClgLFxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgbG9iYnlTdGF0ZShjb2RlOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhcGl0YWwgPCBDT1NUX0xPQkJZX1NUQVRFKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRlcy5maW5kKChzKSA9PiBzLmNvZGUgPT09IGNvZGUpO1xuICAgIGlmICghc3QgfHwgc3Quc3RhdHVzID09PSAncmF0aWZpZWQnKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5jYXBpdGFsIC09IENPU1RfTE9CQllfU1RBVEU7XG4gICAgc3QuZGlyZWN0Qm9udXMgPSBjbGFtcChzdC5kaXJlY3RCb251cyArIDE2LCAwLCAzNik7XG4gICAgc3QucHVsc2VUaW1lciA9IDAuOTtcbiAgICB0aGlzLnJlY29tcHV0ZVRhcmdldHMoKTtcbiAgICB0aGlzLmVtaXQoe1xuICAgICAgdHlwZTogJ2FjdGlvbi1mZWVkYmFjaycsXG4gICAgICBzdGF0ZUNvZGU6IHN0LmNvZGUsXG4gICAgICBtZXNzYWdlOiBgTG9iYmllZCAke3N0Lm5hbWV9IGxlZ2lzbGF0dXJlICgrMTYpYCxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGNvdW50ZXJDYW1wYWlnbigpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhcGl0YWwgPCBDT1NUX0NPVU5URVIpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmNhcGl0YWwgLT0gQ09TVF9DT1VOVEVSO1xuICAgIGlmICh0aGlzLmFjdGl2ZUxvYmJ5KSB7XG4gICAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWN0aXZlTG9iYnkudGl0bGU7XG4gICAgICBjb25zdCBibG9jID0gdGhpcy5hY3RpdmVMb2JieS5hZmZlY3RlZEJsb2M7XG4gICAgICB0aGlzLmFjdGl2ZUxvYmJ5ID0gbnVsbDtcbiAgICAgIHRoaXMubG9iYnlDb29sZG93biA9IDE4O1xuICAgICAgdGhpcy5ibG9jQm9udXNbYmxvY10gPSBjbGFtcCh0aGlzLmJsb2NCb251c1tibG9jXSArIDQsIC0xMCwgMjYpO1xuICAgICAgdGhpcy5uYXRpb25hbEJvbnVzID0gY2xhbXAodGhpcy5uYXRpb25hbEJvbnVzICsgMi41LCAwLCAxNCk7XG4gICAgICB0aGlzLmVtaXQoe1xuICAgICAgICB0eXBlOiAnbG9iYnktcmVzb2x2ZWQnLFxuICAgICAgICBtZXNzYWdlOiBgQ291bnRlci1jYW1wYWlnbiBkZWZlYXRlZCAke3RpdGxlfSFgLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubmF0aW9uYWxCb251cyA9IGNsYW1wKHRoaXMubmF0aW9uYWxCb251cyArIDQsIDAsIDE0KTtcbiAgICAgIHRoaXMuZW1pdCh7XG4gICAgICAgIHR5cGU6ICdhY3Rpb24tZmVlZGJhY2snLFxuICAgICAgICBtZXNzYWdlOiAnUHVibGljIGNhbXBhaWduIGxpZnRlZCBuYXRpb25hbCBzdXBwb3J0ICgrNCknLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIGlmIChzdC5zdGF0dXMgIT09ICdyYXRpZmllZCcpIHN0LnB1bHNlVGltZXIgPSAwLjY7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlVGFyZ2V0cygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgY29tcHJvbWlzZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhcGl0YWwgPCBDT1NUX0NPTVBST01JU0UpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmNhcGl0YWwgLT0gQ09TVF9DT01QUk9NSVNFO1xuICAgIGlmICh0aGlzLmFjdGl2ZUxvYmJ5KSB7XG4gICAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWN0aXZlTG9iYnkudGl0bGU7XG4gICAgICBjb25zdCBibG9jID0gdGhpcy5hY3RpdmVMb2JieS5hZmZlY3RlZEJsb2M7XG4gICAgICB0aGlzLmFjdGl2ZUxvYmJ5ID0gbnVsbDtcbiAgICAgIHRoaXMubG9iYnlDb29sZG93biA9IDIwO1xuICAgICAgdGhpcy5ibG9jQm9udXNbYmxvY10gPSBjbGFtcCh0aGlzLmJsb2NCb251c1tibG9jXSArIDcuNSwgLTEwLCAyNik7XG4gICAgICB0aGlzLmVtaXQoe1xuICAgICAgICB0eXBlOiAnbG9iYnktcmVzb2x2ZWQnLFxuICAgICAgICBtZXNzYWdlOiBgQ29tcHJvbWlzZSByZWFjaGVkIHdpdGggJHt0aXRsZX0gKCs3ICR7YmxvY30pYCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJsb2NCb251cy5ydXJhbCA9IGNsYW1wKHRoaXMuYmxvY0JvbnVzLnJ1cmFsICsgNC41LCAtMTAsIDI2KTtcbiAgICAgIHRoaXMuYmxvY0JvbnVzLnVyYmFuID0gY2xhbXAodGhpcy5ibG9jQm9udXMudXJiYW4gKyA0LjUsIC0xMCwgMjYpO1xuICAgICAgdGhpcy5ibG9jQm9udXMubGFyZ2UgPSBjbGFtcCh0aGlzLmJsb2NCb251cy5sYXJnZSArIDQuNSwgLTEwLCAyNik7XG4gICAgICB0aGlzLmJsb2NCb251cy5zbWFsbCA9IGNsYW1wKHRoaXMuYmxvY0JvbnVzLnNtYWxsICsgNC41LCAtMTAsIDI2KTtcbiAgICAgIHRoaXMuZW1pdCh7XG4gICAgICAgIHR5cGU6ICdhY3Rpb24tZmVlZGJhY2snLFxuICAgICAgICBtZXNzYWdlOiAnQmlwYXJ0aXNhbiBzdW1taXQgYm9vc3RlZCBhbGwgNCBibG9jcyEnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIGlmIChzdC5zdGF0dXMgIT09ICdyYXRpZmllZCcpIHN0LnB1bHNlVGltZXIgPSAwLjc7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlVGFyZ2V0cygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwZWNpYWxJbnRlcmVzdExvYmJ5KCk6IHZvaWQge1xuICAgIC8vIFByZWZlciBhIHRlbXBsYXRlIHRoYXQgb3Bwb3NlcyBvbmUgb2YgdGhlIHBsYXllcidzIGN1cnJlbnRseSBzZWxlY3RlZCBjbGF1c2VzXG4gICAgY29uc3QgbWF0Y2hpbmcgPSBMT0JCWV9FVkVOVF9URU1QTEFURVMuZmlsdGVyKCh0cGwpID0+IHtcbiAgICAgIGNvbnN0IGNsYXVzZSA9IHRoaXMuY2xhdXNlcy5maW5kKChjKSA9PiBjLmlkID09PSB0cGwudGFyZ2V0Q2xhdXNlSWQpO1xuICAgICAgcmV0dXJuIGNsYXVzZSAmJiBjbGF1c2Uuc2VsZWN0ZWRJbmRleCA9PT0gdHBsLnRhcmdldE9wdGlvbkluZGV4O1xuICAgIH0pO1xuICAgIGNvbnN0IHBvb2wgPSBtYXRjaGluZy5sZW5ndGggPiAwID8gbWF0Y2hpbmcgOiBMT0JCWV9FVkVOVF9URU1QTEFURVM7XG4gICAgY29uc3QgcGlja2VkID0gcG9vbFt0aGlzLmxvYmJ5Q291bnRlciAlIHBvb2wubGVuZ3RoXTtcbiAgICB0aGlzLmxvYmJ5Q291bnRlcisrO1xuICAgIHRoaXMuYWN0aXZlTG9iYnkgPSB7XG4gICAgICAuLi5waWNrZWQsXG4gICAgICByZW1haW5pbmdTZWM6IHBpY2tlZC5kdXJhdGlvblNlYyxcbiAgICB9O1xuICAgIHRoaXMucmVjb21wdXRlVGFyZ2V0cygpO1xuICAgIHRoaXMuZW1pdCh7XG4gICAgICB0eXBlOiAnbG9iYnktc3Bhd25lZCcsXG4gICAgICBtZXNzYWdlOiBgJHtwaWNrZWQudGl0bGV9IG9wcG9zZXMgeW91ciBhbWVuZG1lbnQhYCxcbiAgICB9KTtcbiAgfVxuXG4gIHN0ZXAocmF3RHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4ocmF3RHQsIDAuMSk7XG5cbiAgICAvLyBBZHZhbmNlIHNlYWwgYmFubmVyIGV2ZW4gaWYgcGF1c2VkL2dhbWVvdmVyIHNvIHN0YW1wcyBmaW5pc2ggY2xlYW5seVxuICAgIGlmICh0aGlzLnNlYWxCYW5uZXIpIHtcbiAgICAgIHRoaXMuc2VhbEJhbm5lci5lbGFwc2VkICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc2VhbEJhbm5lci5lbGFwc2VkID49IHRoaXMuc2VhbEJhbm5lci5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnNlYWxCYW5uZXIgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdGlsZSBmbGlwL2dsb3cgYW5pbWF0aW9uc1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIGlmIChzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcgJiYgc3QuZmxpcEFuaW0gPCAxKSB7XG4gICAgICAgIHN0LmZsaXBBbmltID0gTWF0aC5taW4oMSwgc3QuZmxpcEFuaW0gKyBkdCAqIDIuMSk7XG4gICAgICB9XG4gICAgICBpZiAoc3QuZ2xvd1RpbWVyID4gMCkgc3QuZ2xvd1RpbWVyID0gTWF0aC5tYXgoMCwgc3QuZ2xvd1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHN0LnB1bHNlVGltZXIgPiAwKSBzdC5wdWxzZVRpbWVyID0gTWF0aC5tYXgoMCwgc3QucHVsc2VUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2ltRHQgPSBkdCAqIHRoaXMuc3BlZWRNdWx0aXBsaWVyO1xuXG4gICAgLy8gMS4gU3Vuc2V0IGNsb2NrICgwLjQ4IG1vbnRocy9zZWMgLT4gfjE3NXMgdG90YWwgYXQgMXgpXG4gICAgdGhpcy5tb250aHNSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLm1vbnRoc1JlbWFpbmluZyAtIHNpbUR0ICogMC40OCk7XG5cbiAgICAvLyAyLiBDYW1wYWlnbiBjYXBpdGFsIHJlZ2VuZXJhdGlvblxuICAgIHRoaXMuY2FwaXRhbCA9IE1hdGgubWluKHRoaXMubWF4Q2FwaXRhbCwgdGhpcy5jYXBpdGFsICsgc2ltRHQgKiA1LjgpO1xuXG4gICAgLy8gMy4gR2VudGxlIGRlY2F5IG9mIHRlbXBvcmFyeSBibG9jIGJvbnVzZXMgc28gb25nb2luZyBzdHJhdGVneSBtYXR0ZXJzXG4gICAgY29uc3QgZGVjYXkgPSBzaW1EdCAqIDAuMTQ7XG4gICAgdGhpcy5ibG9jQm9udXMucnVyYWwgPSBNYXRoLm1heCgwLCB0aGlzLmJsb2NCb251cy5ydXJhbCAtIGRlY2F5KTtcbiAgICB0aGlzLmJsb2NCb251cy51cmJhbiA9IE1hdGgubWF4KDAsIHRoaXMuYmxvY0JvbnVzLnVyYmFuIC0gZGVjYXkpO1xuICAgIHRoaXMuYmxvY0JvbnVzLmxhcmdlID0gTWF0aC5tYXgoMCwgdGhpcy5ibG9jQm9udXMubGFyZ2UgLSBkZWNheSk7XG4gICAgdGhpcy5ibG9jQm9udXMuc21hbGwgPSBNYXRoLm1heCgwLCB0aGlzLmJsb2NCb251cy5zbWFsbCAtIGRlY2F5KTtcblxuICAgIC8vIDQuIFNwZWNpYWwgSW50ZXJlc3QgTG9iYnkgbGlmZWN5Y2xlXG4gICAgaWYgKHRoaXMuYWN0aXZlTG9iYnkpIHtcbiAgICAgIHRoaXMuYWN0aXZlTG9iYnkucmVtYWluaW5nU2VjIC09IHNpbUR0O1xuICAgICAgaWYgKHRoaXMuYWN0aXZlTG9iYnkucmVtYWluaW5nU2VjIDw9IDApIHtcbiAgICAgICAgdGhpcy5hY3RpdmVMb2JieSA9IG51bGw7XG4gICAgICAgIHRoaXMubG9iYnlDb29sZG93biA9IDE2O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxvYmJ5Q29vbGRvd24gLT0gc2ltRHQ7XG4gICAgICBpZiAodGhpcy5sb2JieUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blNwZWNpYWxJbnRlcmVzdExvYmJ5KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVUYXJnZXRzKCk7XG5cbiAgICAvLyA1LiBTbW9vdGhseSBtb3ZlIHN0YXRlIHN1cHBvcnQgdG93YXJkIHRhcmdldFxuICAgIGNvbnN0IGxlcnBSYXRlID0gTWF0aC5taW4oMSwgc2ltRHQgKiAxLjkpO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0ZXMpIHtcbiAgICAgIHN0LnN1cHBvcnQgKz0gKHN0LnRhcmdldFN1cHBvcnQgLSBzdC5zdXBwb3J0KSAqIGxlcnBSYXRlO1xuICAgICAgdGhpcy51cGRhdGVTdGF0ZVN0YXR1cyhzdCk7XG5cbiAgICAgIC8vIFBoYXNlIDI6IFN0YXRlcyA+PSA2NyUgc3VwcG9ydCByYXRpZnkgaW4gc21vb3RoIHdhdmVzXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3JhdGlmaWNhdGlvbicgJiYgc3Quc3RhdHVzICE9PSAncmF0aWZpZWQnKSB7XG4gICAgICAgIGlmIChzdC5zdXBwb3J0ID49IDY3KSB7XG4gICAgICAgICAgY29uc3Qgc3BlZWQgPSAwLjE0ICsgKHN0LnN1cHBvcnQgLSA2NykgKiAwLjAxODtcbiAgICAgICAgICBzdC5yYXRpZnlQcm9ncmVzcyA9IE1hdGgubWluKDEsIHN0LnJhdGlmeVByb2dyZXNzICsgc2ltRHQgKiBzcGVlZCk7XG4gICAgICAgICAgaWYgKHN0LnJhdGlmeVByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICAgIHN0LnN0YXR1cyA9ICdyYXRpZmllZCc7XG4gICAgICAgICAgICBzdC5mbGlwQW5pbSA9IDAuMDE7XG4gICAgICAgICAgICBzdC5nbG93VGltZXIgPSAyLjY7XG4gICAgICAgICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgICAgICAgICAgdGhpcy5lbWl0KHtcbiAgICAgICAgICAgICAgdHlwZTogJ3N0YXRlLXJhdGlmaWVkJyxcbiAgICAgICAgICAgICAgc3RhdGVDb2RlOiBzdC5jb2RlLFxuICAgICAgICAgICAgICBtZXNzYWdlOiBgJHtzdC5uYW1lfSByYXRpZmllZCFgLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0LnJhdGlmeVByb2dyZXNzID0gTWF0aC5tYXgoMCwgc3QucmF0aWZ5UHJvZ3Jlc3MgLSBzaW1EdCAqIDAuMTIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVDb3VudHMoKTtcblxuICAgIC8vIDYuIFBoYXNlIDEgLT4gUGhhc2UgMiBUcmFuc2l0aW9uICgyLzMgSG91c2UgQU5EIDIvMyBTZW5hdGUpXG4gICAgaWYgKFxuICAgICAgdGhpcy5waGFzZSA9PT0gJ2NvbmdyZXNzJyAmJlxuICAgICAgdGhpcy5ob3VzZVZvdGVzID49IEhPVVNFX1RIUkVTSE9MRCAmJlxuICAgICAgdGhpcy5zZW5hdGVWb3RlcyA+PSBTRU5BVEVfVEhSRVNIT0xEXG4gICAgKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ3JhdGlmaWNhdGlvbic7XG4gICAgICB0aGlzLmNvbmdyZXNzRmluYWxIb3VzZSA9IHRoaXMuaG91c2VWb3RlcztcbiAgICAgIHRoaXMuY29uZ3Jlc3NGaW5hbFNlbmF0ZSA9IHRoaXMuc2VuYXRlVm90ZXM7XG4gICAgICB0aGlzLmNhcGl0YWwgPSBNYXRoLm1pbih0aGlzLm1heENhcGl0YWwsIHRoaXMuY2FwaXRhbCArIDIyKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNDAwO1xuICAgICAgdGhpcy5zZWFsQmFubmVyID0ge1xuICAgICAgICBraW5kOiAnY29uZ3Jlc3MnLFxuICAgICAgICB0aXRsZTogJ1BBU1NFRCBDT05HUkVTUyBcdTAwQjcgMi8zIFNVUEVSTUFKT1JJVFknLFxuICAgICAgICBzdWJ0aXRsZTogYEhvdXNlICR7dGhpcy5jb25ncmVzc0ZpbmFsSG91c2V9LzQzNSBcdTAwQjcgU2VuYXRlICR7dGhpcy5jb25ncmVzc0ZpbmFsU2VuYXRlfS8xMDAgXHUyMDE0IFNlbnQgdG8gdGhlIDUwIFN0YXRlcyFgLFxuICAgICAgICBlbGFwc2VkOiAwLFxuICAgICAgICBkdXJhdGlvbjogMi44LFxuICAgICAgfTtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdjb25ncmVzcy1wYXNzZWQnIH0pO1xuICAgIH1cblxuICAgIC8vIDcuIFZpY3RvcnkgY2hlY2sgKDM4IC8gNTAgU3RhdGVzIFJhdGlmaWVkKVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAncmF0aWZpY2F0aW9uJyAmJiB0aGlzLnJhdGlmaWVkQ291bnQgPj0gUkFUSUZZX1RIUkVTSE9MRCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5vdXRjb21lID0gJ3JhdGlmaWVkJztcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCh0aGlzLm1vbnRoc1JlbWFpbmluZyAqIDE4KSArIDUwMDtcbiAgICAgIHRoaXMuc2VhbEJhbm5lciA9IHtcbiAgICAgICAga2luZDogJ3ZpY3RvcnknLFxuICAgICAgICB0aXRsZTogJzI4VEggQU1FTkRNRU5UIFJBVElGSUVEJyxcbiAgICAgICAgc3VidGl0bGU6IGAke3RoaXMucmF0aWZpZWRDb3VudH0vNTAgU3RhdGVzIFJhdGlmaWVkIFx1MjAxNCBJbnNjcmliZWQgaW4gdGhlIENvbnN0aXR1dGlvbiFgLFxuICAgICAgICBlbGFwc2VkOiAwLFxuICAgICAgICBkdXJhdGlvbjogMy4yLFxuICAgICAgfTtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICd2aWN0b3J5JyB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyA4LiBTdW5zZXQgRGVhZGxpbmUgRGVmZWF0IGNoZWNrIChldmVuIDM3LzUwIHNlbmRzIGl0IHRvIHRoZSBBcmNoaXZlISlcbiAgICBpZiAodGhpcy5tb250aHNSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5vdXRjb21lID0gJ2FyY2hpdmVkJztcbiAgICAgIHRoaXMuc2VhbEJhbm5lciA9IHtcbiAgICAgICAga2luZDogJ2FyY2hpdmUnLFxuICAgICAgICB0aXRsZTogJ1BST1BPU0FMIEFSQ0hJVkVEJyxcbiAgICAgICAgc3VidGl0bGU6XG4gICAgICAgICAgdGhpcy5waGFzZSA9PT0gJ2NvbmdyZXNzJ1xuICAgICAgICAgICAgPyBgRXhwaXJlZCBpbiBDb25ncmVzcyAoJHt0aGlzLmhvdXNlVm90ZXN9LzI5MCBIIFx1MDBCNyAke3RoaXMuc2VuYXRlVm90ZXN9LzY3IFMpYFxuICAgICAgICAgICAgOiBgRmVsbCBzaG9ydCBhdCAke3RoaXMucmF0aWZpZWRDb3VudH0vMzggU3RhdGVzIHdoZW4gdGhlIHN1bnNldCBkZWFkbGluZSBoaXQuYCxcbiAgICAgICAgZWxhcHNlZDogMCxcbiAgICAgICAgZHVyYXRpb246IDMuMixcbiAgICAgIH07XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnYXJjaGl2ZWQnIH0pO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEFydGljbGVWU2ltdWxhdGlvbiB9IGZyb20gJy4uL2VuZ2luZS9zaW11bGF0aW9uJztcbmltcG9ydCB7IFN0YXRlRW50aXR5IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nVG9hc3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdGV4dDogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFRpbGVSZWN0IHtcbiAgY29kZTogc3RyaW5nO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBBdGxhc0NhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzaW06IEFydGljbGVWU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBiZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICBwcml2YXRlIGdvbGRTZWFsSW1nID0gbmV3IEltYWdlKCk7XG4gIHByaXZhdGUgYXJjaGl2ZVNlYWxJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgZ29sZFNlYWxSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGFyY2hpdmVTZWFsUmVhZHkgPSBmYWxzZTtcblxuICBwcml2YXRlIHRpbGVSZWN0czogVGlsZVJlY3RbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHRvYXN0czogRmxvYXRpbmdUb2FzdFtdID0gW107XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcblxuICBvblNlbGVjdFN0YXRlPzogKGNvZGU6IHN0cmluZykgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzaW06IEFydGljbGVWU2ltdWxhdGlvbikge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnNpbSA9IHNpbTtcblxuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4gKHRoaXMuYmdSZWFkeSA9IHRydWUpO1xuICAgIHRoaXMuYmdJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jaXZpY19hdGxhc190YWJsZS5wbmcnO1xuXG4gICAgdGhpcy5nb2xkU2VhbEltZy5vbmxvYWQgPSAoKSA9PiAodGhpcy5nb2xkU2VhbFJlYWR5ID0gdHJ1ZSk7XG4gICAgdGhpcy5nb2xkU2VhbEltZy5zcmMgPSAnYXNzZXRzL3Nwcml0ZXMvd2F4X3NlYWxfZ29sZC5wbmcnO1xuXG4gICAgdGhpcy5hcmNoaXZlU2VhbEltZy5vbmxvYWQgPSAoKSA9PiAodGhpcy5hcmNoaXZlU2VhbFJlYWR5ID0gdHJ1ZSk7XG4gICAgdGhpcy5hcmNoaXZlU2VhbEltZy5zcmMgPSAnYXNzZXRzL3Nwcml0ZXMvd2F4X3NlYWxfYXJjaGl2ZS5wbmcnO1xuXG4gICAgdGhpcy5iaW5kSW5wdXQoKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0UG9zID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHsgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHBvcyA9IGdldFBvcyhlKTtcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdChwb3MueCwgcG9zLnkpO1xuICAgICAgdGhpcy5zaW0uaG92ZXJlZFN0YXRlQ29kZSA9IGhpdCA/IGhpdC5jb2RlIDogbnVsbDtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGhpdCA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgcG9zID0gZ2V0UG9zKGUpO1xuICAgICAgY29uc3QgaGl0ID0gdGhpcy5oaXRUZXN0KHBvcy54LCBwb3MueSk7XG4gICAgICBpZiAoaGl0KSB7XG4gICAgICAgIHRoaXMuc2ltLnNlbGVjdGVkU3RhdGVDb2RlID0gaGl0LmNvZGU7XG4gICAgICAgIHRoaXMub25TZWxlY3RTdGF0ZT8uKGhpdC5jb2RlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IFRpbGVSZWN0IHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMudGlsZVJlY3RzKSB7XG4gICAgICBpZiAoeCA+PSByLnggJiYgeCA8PSByLnggKyByLncgJiYgeSA+PSByLnkgJiYgeSA8PSByLnkgKyByLmgpIHtcbiAgICAgICAgcmV0dXJuIHI7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHNwYXduUmF0aWZ5QnVyc3Qoc3RhdGVDb2RlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy50aWxlUmVjdHMuZmluZCgocikgPT4gci5jb2RlID09PSBzdGF0ZUNvZGUpO1xuICAgIGlmICghcmVjdCkgcmV0dXJuO1xuICAgIGNvbnN0IGN4ID0gcmVjdC54ICsgcmVjdC53ICogMC41O1xuICAgIGNvbnN0IGN5ID0gcmVjdC55ICsgcmVjdC5oICogMC41O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE2ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogODU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDE4LFxuICAgICAgICBsaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBtYXhMaWZlOiAxLjEsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAnI2Y3ZGM5NCcgOiAnIzRiZTNhMicsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHRoaXMudG9hc3RzLmxlbmd0aCA+PSA0KSB7XG4gICAgICB0aGlzLnRvYXN0cy5zaGlmdCgpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0cy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3kgLSA4LFxuICAgICAgdGV4dDogYCR7c3RhdGVDb2RlfSBSQVRJRklFRCFgLFxuICAgICAgY29sb3I6ICcjZjdkYzk0JyxcbiAgICAgIGxpZmU6IDEuMTUsXG4gICAgICBtYXhMaWZlOiAxLjE1LFxuICAgIH0pO1xuICB9XG5cbiAgc3Bhd25TdGF0ZVRvYXN0KHN0YXRlQ29kZTogc3RyaW5nLCB0ZXh0OiBzdHJpbmcsIGNvbG9yID0gJyM3YmU2ZjAnKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMudGlsZVJlY3RzLmZpbmQoKHIpID0+IHIuY29kZSA9PT0gc3RhdGVDb2RlKTtcbiAgICBpZiAoIXJlY3QpIHJldHVybjtcbiAgICB0aGlzLnRvYXN0cy5wdXNoKHtcbiAgICAgIHg6IHJlY3QueCArIHJlY3QudyAqIDAuNSxcbiAgICAgIHk6IHJlY3QueSArIDQsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAxLjEsXG4gICAgICBtYXhMaWZlOiAxLjEsXG4gICAgfSk7XG4gIH1cblxuICByZW5kZXIoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGltYWdlIChjb3ZlciBmaXQpXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxYjJkJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1nLndpZHRoIC8gdGhpcy5iZ0ltZy5oZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3UmF0aW8gPSB3IC8gaDtcbiAgICAgIGxldCBkdyA9IHc7XG4gICAgICBsZXQgZGggPSBoO1xuICAgICAgbGV0IGR4ID0gMDtcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAodmlld1JhdGlvID4gaW1nUmF0aW8pIHtcbiAgICAgICAgZGggPSB3IC8gaW1nUmF0aW87XG4gICAgICAgIGR5ID0gKGggLSBkaCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkdyA9IGggKiBpbWdSYXRpbztcbiAgICAgICAgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgIH1cblxuICAgIC8vIDIuIENvbXB1dGUgc2FmZSBjYXJ0b2dyYW0gYm91bmRzIChjbGVhciBvZiB0b3AgSFVELCBib3R0b20gSFVELCBhbmQgcmlnaHQgcGFyY2htZW50IHNjcm9sbCBvbiBkZXNrdG9wKVxuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHcgPD0gOTYwIHx8IGggPD0gNTAwO1xuICAgIGNvbnN0IHBhZExlZnQgPSBpc0NvbXBhY3QgPyAxNCA6IDI2O1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gaXNDb21wYWN0ID8gMTQgOiAzMTI7XG4gICAgY29uc3QgcGFkVG9wID0gaXNDb21wYWN0ID8gNjYgOiA5MjtcbiAgICBjb25zdCBwYWRCb3R0b20gPSBpc0NvbXBhY3QgPyA5OCA6IDExNDtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI0MCwgdyAtIHBhZExlZnQgLSBwYWRSaWdodCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCBoIC0gcGFkVG9wIC0gcGFkQm90dG9tKTtcblxuICAgIGNvbnN0IGNvbHMgPSAxMTtcbiAgICBjb25zdCByb3dzID0gODtcbiAgICBjb25zdCBnYXAgPSBNYXRoLm1heCg0LCBNYXRoLm1pbig4LCBNYXRoLmZsb29yKGF2YWlsVyAvIDExNSkpKTtcbiAgICBjb25zdCB0aWxlU2l6ZSA9IE1hdGguZmxvb3IoXG4gICAgICBNYXRoLm1pbigoYXZhaWxXIC0gZ2FwICogKGNvbHMgLSAxKSkgLyBjb2xzLCAoYXZhaWxIIC0gZ2FwICogKHJvd3MgLSAxKSkgLyByb3dzKSxcbiAgICApO1xuICAgIGNvbnN0IG1hcFcgPSBjb2xzICogdGlsZVNpemUgKyAoY29scyAtIDEpICogZ2FwO1xuICAgIGNvbnN0IG1hcEggPSByb3dzICogdGlsZVNpemUgKyAocm93cyAtIDEpICogZ2FwO1xuICAgIGNvbnN0IG9yaWdpblggPSBNYXRoLmZsb29yKHBhZExlZnQgKyAoYXZhaWxXIC0gbWFwVykgKiAwLjUpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBNYXRoLmZsb29yKHBhZFRvcCArIChhdmFpbEggLSBtYXBIKSAqIDAuNSk7XG5cbiAgICAvLyBTdWJ0bGUgbWFwIHBsYXRlIGhlYWRlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTEsIE1hdGgubWluKDE0LCB0aWxlU2l6ZSAqIDAuMjQpKX1weCBTcGFjZU1vbm8sIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIzMCwgMTk0LCAxMTAsIDAuNDUpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgdGhpcy5zaW0ucGhhc2UgPT09ICdjb25ncmVzcydcbiAgICAgICAgPyAnQ09OR1JFU1NJT05BTCBERUxFR0FUSU9OUyBcdTAwQjcgNTAtU1RBVEUgQ0lWSUMgQVRMQVMnXG4gICAgICAgIDogJ0FSVElDTEUgViBSQVRJRklDQVRJT04gQVRMQVMgXHUwMEI3IDM4IE9GIDUwIFJFUVVJUkVEJyxcbiAgICAgIG9yaWdpblggKyBtYXBXICogMC41LFxuICAgICAgb3JpZ2luWSAtIDEwLFxuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDMuIERyYXcgYWxsIDUwIHN0YXRlIHRpbGVzXG4gICAgdGhpcy50aWxlUmVjdHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc2ltLnN0YXRlcykge1xuICAgICAgY29uc3QgeCA9IG9yaWdpblggKyBzdC5jb2wgKiAodGlsZVNpemUgKyBnYXApO1xuICAgICAgY29uc3QgeSA9IG9yaWdpblkgKyBzdC5yb3cgKiAodGlsZVNpemUgKyBnYXApO1xuICAgICAgdGhpcy50aWxlUmVjdHMucHVzaCh7IGNvZGU6IHN0LmNvZGUsIHgsIHksIHc6IHRpbGVTaXplLCBoOiB0aWxlU2l6ZSB9KTtcbiAgICAgIHRoaXMuZHJhd1N0YXRlVGlsZShjdHgsIHN0LCB4LCB5LCB0aWxlU2l6ZSk7XG4gICAgfVxuXG4gICAgLy8gNC4gUGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eSArPSA5MCAqIGR0O1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDUuIEZsb2F0aW5nIFRvYXN0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnRvYXN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdCA9IHRoaXMudG9hc3RzW2ldO1xuICAgICAgdC5saWZlIC09IGR0O1xuICAgICAgaWYgKHQubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMudG9hc3RzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0LnkgLT0gMjQgKiBkdDtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMSwgKHQubGlmZSAvIHQubWF4TGlmZSkgKiAxLjQpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEwLCAxOCwgMzAsIDAuODUpJztcbiAgICAgIGN0eC5maWxsVGV4dCh0LnRleHQsIHQueCArIDEsIHQueSArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHQuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQodC50ZXh0LCB0LngsIHQueSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDYuIFBhcmNobWVudCBTY3JvbGwgU2VhbCBTdGFtcCBCYW5uZXIgKENvbmdyZXNzIFBhc3MgLyBWaWN0b3J5IC8gQXJjaGl2ZSlcbiAgICBpZiAodGhpcy5zaW0uc2VhbEJhbm5lcikge1xuICAgICAgdGhpcy5kcmF3U2VhbFN0YW1wKGN0eCwgdywgaCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGVUaWxlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN0OiBTdGF0ZUVudGl0eSxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2ltLnNlbGVjdGVkU3RhdGVDb2RlID09PSBzdC5jb2RlO1xuICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuc2ltLmhvdmVyZWRTdGF0ZUNvZGUgPT09IHN0LmNvZGU7XG4gICAgY29uc3QgdGhyZWF0ZW5lZCA9IHRoaXMuc2ltLmlzU3RhdGVUaHJlYXRlbmVkKHN0KTtcblxuICAgIC8vIDNEIGZsaXAgc2NhbGVYIGR1cmluZyByYXRpZmljYXRpb24gZmxpcFxuICAgIGxldCBzY2FsZVggPSAxO1xuICAgIGxldCBzY2FsZVkgPSAxO1xuICAgIGlmIChzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcgJiYgc3QuZmxpcEFuaW0gPCAxKSB7XG4gICAgICBzY2FsZVggPSBNYXRoLm1heCgwLjA4LCBNYXRoLmFicyhNYXRoLmNvcyhzdC5mbGlwQW5pbSAqIE1hdGguUEkpKSk7XG4gICAgICBzY2FsZVkgPSAxICsgTWF0aC5zaW4oc3QuZmxpcEFuaW0gKiBNYXRoLlBJKSAqIDAuMTI7XG4gICAgfSBlbHNlIGlmIChzdC5wdWxzZVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgYnVtcCA9IE1hdGguc2luKChzdC5wdWxzZVRpbWVyIC8gMC43KSAqIE1hdGguUEkpICogMC4wODtcbiAgICAgIHNjYWxlWCA9IDEgKyBidW1wO1xuICAgICAgc2NhbGVZID0gMSArIGJ1bXA7XG4gICAgfVxuXG4gICAgY29uc3QgY3ggPSB4ICsgc2l6ZSAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHkgKyBzaXplICogMC41O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnNjYWxlKHNjYWxlWCwgc2NhbGVZKTtcbiAgICBjdHgudHJhbnNsYXRlKC1zaXplICogMC41LCAtc2l6ZSAqIDAuNSk7XG5cbiAgICBjb25zdCByID0gTWF0aC5tYXgoNSwgc2l6ZSAqIDAuMTQpO1xuXG4gICAgLy8gU3RhdHVzIHBhbGV0dGVcbiAgICBsZXQgZmlsbCA9ICcjMmI0MzYzJztcbiAgICBsZXQgc3Ryb2tlID0gJ3JnYmEoMTgwLCAyMDAsIDIyNSwgMC4zMiknO1xuICAgIGlmIChzdC5zdGF0dXMgPT09ICdvcHBvc2VkJykge1xuICAgICAgZmlsbCA9ICcjNjYyYjM1JztcbiAgICAgIHN0cm9rZSA9ICdyZ2JhKDIyNSwgMTE4LCAxMjgsIDAuNDUpJztcbiAgICB9IGVsc2UgaWYgKHN0LnN0YXR1cyA9PT0gJ3VuY29tbWl0dGVkJykge1xuICAgICAgZmlsbCA9ICcjMmE0MjYzJztcbiAgICAgIHN0cm9rZSA9ICdyZ2JhKDE2NiwgMTk2LCAyMjgsIDAuMzYpJztcbiAgICB9IGVsc2UgaWYgKHN0LnN0YXR1cyA9PT0gJ2xlYW5pbmcnKSB7XG4gICAgICBmaWxsID0gJyMyMTZlN2EnO1xuICAgICAgc3Ryb2tlID0gJ3JnYmEoMTA0LCAyMTQsIDIyNCwgMC42NSknO1xuICAgIH0gZWxzZSBpZiAoc3Quc3RhdHVzID09PSAncmF0aWZpZWQnKSB7XG4gICAgICBmaWxsID0gJyMxYTdhNTgnO1xuICAgICAgc3Ryb2tlID0gJyNmMmNjNzInO1xuICAgIH1cblxuICAgIC8vIENlbGVicmF0b3J5IGdsb3cgb24gcmF0aWZpZWQgdGlsZXNcbiAgICBpZiAoc3Quc3RhdHVzID09PSAncmF0aWZpZWQnKSB7XG4gICAgICBjb25zdCBzaGltbWVyID0gMC4yNSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAzICsgc3QuY29sICogMC43KTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0Lmdsb3dUaW1lciA+IDAgPyAnI2Y3ZGM5NCcgOiBgcmdiYSgyNDIsIDIwNCwgMTE0LCAke3NoaW1tZXJ9KWA7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IHN0Lmdsb3dUaW1lciA+IDAgPyAxOCA6IDg7XG4gICAgfVxuXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAwLCAwLCBzaXplLCBzaXplLCByKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZmlsbDtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIFJhdGlmeWluZyBwcm9ncmVzcyBmaWxsIG92ZXJsYXkgaW4gUGhhc2UgMlxuICAgIGlmICh0aGlzLnNpbS5waGFzZSA9PT0gJ3JhdGlmaWNhdGlvbicgJiYgc3Quc3RhdHVzICE9PSAncmF0aWZpZWQnICYmIHN0LnJhdGlmeVByb2dyZXNzID4gMC4wMikge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgMCwgMCwgc2l6ZSwgc2l6ZSwgcik7XG4gICAgICBjdHguY2xpcCgpO1xuICAgICAgY29uc3QgZmlsbEggPSBzaXplICogc3QucmF0aWZ5UHJvZ3Jlc3M7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTIsIDE5OSwgMTM4LCAwLjM1KSc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgc2l6ZSAtIGZpbGxILCBzaXplLCBmaWxsSCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFRpbGUgYm9yZGVyXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAwLCAwLCBzaXplLCBzaXplLCByKTtcbiAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDIuNiA6IHN0LnN0YXR1cyA9PT0gJ3JhdGlmaWVkJyA/IDIgOiAxLjI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZFxuICAgICAgPyAnI2ZmZjBiZCdcbiAgICAgIDogaXNIb3ZlcmVkXG4gICAgICAgID8gJyNlNmMyNmUnXG4gICAgICAgIDogdGhyZWF0ZW5lZFxuICAgICAgICAgID8gYHJnYmEoMjU1LCAxMTgsIDkyLCAkezAuNTUgKyAwLjQgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiA3KX0pYFxuICAgICAgICAgIDogc3Ryb2tlO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN0YXRlIDItbGV0dGVyIGNvZGVcbiAgICBjb25zdCBjb2RlRm9udFNpemUgPSBNYXRoLm1heCgxMSwgTWF0aC5mbG9vcihzaXplICogMC4zMSkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvZGVGb250U2l6ZX1weCBTcGFjZU1vbm8sIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFN0eWxlID0gc3Quc3RhdHVzID09PSAncmF0aWZpZWQnID8gJyNmZmY3ZGQnIDogJyNlZWYzZmEnO1xuICAgIGN0eC5maWxsVGV4dChzdC5jb2RlLCBzaXplICogMC41LCBzaXplICogMC40Mik7XG5cbiAgICAvLyBCb3R0b20gcmVhZG91dCBpbnNpZGUgdGlsZTogSG91c2Ugc2VhdHMgKFBoYXNlIDEpIG9yIFN1cHBvcnQgJSAvIFx1MjYwNSAoUGhhc2UgMilcbiAgICBpZiAoc2l6ZSA+PSAzOCkge1xuICAgICAgY29uc3Qgc3ViRm9udFNpemUgPSBNYXRoLm1heCg4LjUsIE1hdGguZmxvb3Ioc2l6ZSAqIDAuMTkpKTtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke3N1YkZvbnRTaXplfXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcgPyAnI2Y3ZGM5NCcgOiAncmdiYSgyMjAsIDIzMiwgMjQ1LCAwLjgpJztcbiAgICAgIGNvbnN0IHN1YlRleHQgPVxuICAgICAgICBzdC5zdGF0dXMgPT09ICdyYXRpZmllZCdcbiAgICAgICAgICA/ICdcdTI2MDUgWUVTJ1xuICAgICAgICAgIDogdGhpcy5zaW0ucGhhc2UgPT09ICdjb25ncmVzcydcbiAgICAgICAgICAgID8gYCR7c3QuaG91c2VTZWF0c31IXHUwMEI3JHtNYXRoLnJvdW5kKHN0LnN1cHBvcnQpfSVgXG4gICAgICAgICAgICA6IGAke01hdGgucm91bmQoc3Quc3VwcG9ydCl9JWA7XG4gICAgICBjdHguZmlsbFRleHQoc3ViVGV4dCwgc2l6ZSAqIDAuNSwgc2l6ZSAqIDAuNzQpO1xuICAgIH1cblxuICAgIC8vIFRpbnkgdG9wLWxlZnQgcGlwIGZvciBVcmJhbiAoY3lhbikgdnMgUnVyYWwgKGFtYmVyKVxuICAgIGlmIChzaXplID49IDM0KSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3QudXJiYW5SdXJhbCA9PT0gJ3VyYmFuJyA/ICcjN2RlMGYwJyA6ICcjZWFiNjY0JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoNiwgNiwgMi4zLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBUb3AtcmlnaHQgcGlwIGZvciBMYXJnZSBzdGF0ZSAoZGlhbW9uZC9icmlnaHQgZG90KVxuICAgICAgaWYgKHN0LnNpemVCbG9jID09PSAnbGFyZ2UnKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjc1KSc7XG4gICAgICAgIGN0eC5maWxsUmVjdChzaXplIC0gOC41LCA0LCA0LjIsIDQuMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NlYWxTdGFtcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiID0gdGhpcy5zaW0uc2VhbEJhbm5lcjtcbiAgICBpZiAoIWIpIHJldHVybjtcbiAgICBjb25zdCB0ID0gYi5lbGFwc2VkO1xuICAgIGNvbnN0IHNsYW0gPSBNYXRoLm1pbigxLCB0IC8gMC4yNCk7XG4gICAgY29uc3QgZmFkZU91dCA9IHQgPiBiLmR1cmF0aW9uIC0gMC40NSA/IE1hdGgubWF4KDAsIChiLmR1cmF0aW9uIC0gdCkgLyAwLjQ1KSA6IDE7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGZhZGVPdXQ7XG5cbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBoICogMC40NztcblxuICAgIC8vIFBhcmNobWVudCByaWJib24gYmVoaW5kIHNlYWxcbiAgICBjb25zdCByaWJib25XID0gTWF0aC5taW4oNTQwLCB3IC0gMzIpO1xuICAgIGNvbnN0IHJpYmJvbkggPSA5MjtcbiAgICBjdHguZmlsbFN0eWxlID0gYi5raW5kID09PSAnYXJjaGl2ZScgPyAncmdiYSg0MiwgMTYsIDIwLCAwLjk0KScgOiAncmdiYSgyNDQsIDIzNCwgMjEzLCAwLjk2KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYi5raW5kID09PSAnYXJjaGl2ZScgPyAnI2Q5NmI2NicgOiAnI2M0OWE0NSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjeCAtIHJpYmJvblcgKiAwLjUsIGN5IC0gcmliYm9uSCAqIDAuNSArIDMyLCByaWJib25XLCByaWJib25ILCAxMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBXYXggc2VhbCBzbGFtbWluZyBkb3duXG4gICAgY29uc3Qgc2VhbFNjYWxlID0gMi40IC0gMS40ICogTWF0aC5wb3coc2xhbSwgMC40NSk7XG4gICAgY29uc3Qgc2VhbFNpemUgPSAxMTIgKiBzZWFsU2NhbGU7XG4gICAgY29uc3QgaW1nID0gYi5raW5kID09PSAnYXJjaGl2ZScgPyB0aGlzLmFyY2hpdmVTZWFsSW1nIDogdGhpcy5nb2xkU2VhbEltZztcbiAgICBjb25zdCByZWFkeSA9IGIua2luZCA9PT0gJ2FyY2hpdmUnID8gdGhpcy5hcmNoaXZlU2VhbFJlYWR5IDogdGhpcy5nb2xkU2VhbFJlYWR5O1xuICAgIGlmIChyZWFkeSkge1xuICAgICAgY3R4LmRyYXdJbWFnZShpbWcsIGN4IC0gc2VhbFNpemUgKiAwLjUsIGN5IC0gNTggLSBzZWFsU2l6ZSAqIDAuNSwgc2VhbFNpemUsIHNlYWxTaXplKTtcbiAgICB9XG5cbiAgICAvLyBCYW5uZXIgdGV4dFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFN0eWxlID0gYi5raW5kID09PSAnYXJjaGl2ZScgPyAnI2ZmZDlkNicgOiAnIzFmMTYwYyc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDIwcHggU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoYi50aXRsZSwgY3gsIGN5ICsgMjYpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGIua2luZCA9PT0gJ2FyY2hpdmUnID8gJyNmMGI2YjAnIDogJyM1YTQ2MmMnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoYi5zdWJ0aXRsZSwgY3gsIGN5ICsgNTIpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBBcnRpY2xlVlNpbXVsYXRpb24sXG4gIENPU1RfQ09NUFJPTUlTRSxcbiAgQ09TVF9DT1VOVEVSLFxuICBDT1NUX0xPQkJZX0JMT0MsXG4gIENPU1RfTE9CQllfU1RBVEUsXG4gIEhPVVNFX1RIUkVTSE9MRCxcbiAgSE9VU0VfVE9UQUwsXG4gIFJBVElGWV9USFJFU0hPTEQsXG4gIFNFTkFURV9USFJFU0hPTEQsXG4gIFNFTkFURV9UT1RBTCxcbiAgU1RBVEVTX1RPVEFMLFxufSBmcm9tICcuLi9lbmdpbmUvc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBCbG9jVGFnIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQ2l2aWNBdWRpbyB9IGZyb20gJy4uL2VuZ2luZS9hdWRpbyc7XG5cbmNvbnN0IEFSQ0hfTEVOR1RIID0gMTQ1OyAvLyBNYXRjaGVzIFNWRyBwYXRoIGFyYyBsZW5ndGggZm9yIHI9NDYgc2VtaWNpcmNsZSAocGkgKiA0NiB+PSAxNDQuNSlcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogQXJ0aWNsZVZTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBDaXZpY0F1ZGlvO1xuXG4gIHByaXZhdGUgaHVkTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxheWVyJykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuXG4gIHByaXZhdGUgcGhhc2VQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLXBpbGwnKSE7XG4gIHByaXZhdGUgY2FwQmFyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXAtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgY2FwVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcC12YWwnKSE7XG5cbiAgcHJpdmF0ZSBhcmNoSG91c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXJjaC1ob3VzZScpITtcbiAgcHJpdmF0ZSBhcmNoSG91c2VGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FyY2gtaG91c2UtZmlsbCcpITtcbiAgcHJpdmF0ZSBob3VzZUNvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hvdXNlLWNvdW50JykhO1xuXG4gIHByaXZhdGUgYXJjaFNlbmF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmNoLXNlbmF0ZScpITtcbiAgcHJpdmF0ZSBhcmNoU2VuYXRlRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmNoLXNlbmF0ZS1maWxsJykhO1xuICBwcml2YXRlIHNlbmF0ZUNvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbmF0ZS1jb3VudCcpITtcblxuICBwcml2YXRlIGFyY2hTdGF0ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXJjaC1zdGF0ZXMnKSE7XG4gIHByaXZhdGUgYXJjaFN0YXRlc0ZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXJjaC1zdGF0ZXMtZmlsbCcpITtcbiAgcHJpdmF0ZSBzdGF0ZXNDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0ZXMtY291bnQnKSE7XG5cbiAgcHJpdmF0ZSBzdW5zZXRCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Vuc2V0LWJveCcpITtcbiAgcHJpdmF0ZSBzdW5zZXRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Vuc2V0LXZhbCcpITtcblxuICBwcml2YXRlIGJ0blNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGVlZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TY3JvbGxUb2dnbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjcm9sbC10b2dnbGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TY3JvbGxDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2Nyb2xsLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcGFyY2htZW50U2Nyb2xsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhcmNobWVudC1zY3JvbGwnKSE7XG5cbiAgcHJpdmF0ZSBjbGF1c2VzTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGF1c2VzLWxpc3QnKSE7XG4gIHByaXZhdGUgYmxvY1N1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmxvYy1zdW1tYXJ5JykhO1xuXG4gIHByaXZhdGUgbG9iYnlBbGVydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2JieS1hbGVydCcpITtcbiAgcHJpdmF0ZSBsb2JieVRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvYmJ5LXRpbWVyJykhO1xuICBwcml2YXRlIGxvYmJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9iYnktdGl0bGUnKSE7XG4gIHByaXZhdGUgbG9iYnlEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvYmJ5LWRlc2MnKSE7XG4gIHByaXZhdGUgYnRuQWxlcnRDb21wcm9taXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hbGVydC1jb21wcm9taXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQWxlcnRDb3VudGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hbGVydC1jb3VudGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBpbnNwQ29kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLWNvZGUnKSE7XG4gIHByaXZhdGUgaW5zcE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1uYW1lJykhO1xuICBwcml2YXRlIGluc3BUYWdzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtdGFncycpITtcbiAgcHJpdmF0ZSBpbnNwUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtcGN0JykhO1xuICBwcml2YXRlIGluc3BTZWF0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLXNlYXRzJykhO1xuICBwcml2YXRlIGJ0bkxvYmJ5U3RhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvYmJ5LXN0YXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5Db3VudGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb3VudGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29tcHJvbWlzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29tcHJvbWlzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJsb2NCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdID0gW107XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnYW1lb3ZlclNlYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItc2VhbCcpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZW92ZXJFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci10aXRsZScpITtcbiAgcHJpdmF0ZSBnYW1lb3ZlckRlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItZGVzYycpITtcbiAgcHJpdmF0ZSBnb1N0YXRlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zdGF0ZXMnKSE7XG4gIHByaXZhdGUgZ29Db25ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1jb25ncmVzcycpITtcbiAgcHJpdmF0ZSBnb1RpbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdGltZScpITtcbiAgcHJpdmF0ZSBnb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuXG4gIHByaXZhdGUgbGFzdENsYXVzZVNpZ25hdHVyZSA9ICcnO1xuXG4gIG9uU3RhcnRHYW1lPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihzaW06IEFydGljbGVWU2ltdWxhdGlvbiwgYXVkaW86IENpdmljQXVkaW8pIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5ibG9jQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5idG4tYmxvYycpKTtcbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMucmVuZGVyQ2xhdXNlcygpO1xuICAgIHRoaXMuc3luYygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRIYW5kbGVyID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdGFtcCcpO1xuICAgICAgdGhpcy5vblN0YXJ0R2FtZT8uKCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEhhbmRsZXIpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub25TdGFydEdhbWU/LigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TcGVlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLnNwZWVkTXVsdGlwbGllciA9IHRoaXMuc2ltLnNwZWVkTXVsdGlwbGllciA9PT0gMSA/IDIgOiAxO1xuICAgICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnNwZWVkTXVsdGlwbGllcn1cdTAwRDdgO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLnBhdXNlZCA9ICF0aGlzLnNpbS5wYXVzZWQ7XG4gICAgICB0aGlzLmJ0blBhdXNlLnRleHRDb250ZW50ID0gdGhpcy5zaW0ucGF1c2VkID8gJ1x1MjVCNicgOiAnXHUyM0Y4JztcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNjcm9sbFRvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGFyY2htZW50Jyk7XG4gICAgICB0aGlzLnBhcmNobWVudFNjcm9sbC5jbGFzc0xpc3QudG9nZ2xlKCdvcGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNjcm9sbENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5wYXJjaG1lbnRTY3JvbGwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5ibG9jQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBibG9jID0gYnRuLmRhdGFzZXQuYmxvYyBhcyBCbG9jVGFnO1xuICAgICAgICBpZiAodGhpcy5zaW0ubG9iYnlCbG9jKGJsb2MpKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjaGltZScpO1xuICAgICAgICAgIHRoaXMuc3luYygpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJ0bkxvYmJ5U3RhdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2VsZWN0ZWRTdGF0ZUNvZGUgJiYgdGhpcy5zaW0ubG9iYnlTdGF0ZSh0aGlzLnNpbS5zZWxlY3RlZFN0YXRlQ29kZSkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjaGltZScsIDEuMTIpO1xuICAgICAgICB0aGlzLnN5bmMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGRvQ291bnRlciA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5jb3VudGVyQ2FtcGFpZ24oKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NoaW1lJywgMS4wOCk7XG4gICAgICAgIHRoaXMuc3luYygpO1xuICAgICAgfVxuICAgIH07XG4gICAgY29uc3QgZG9Db21wcm9taXNlID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLmNvbXByb21pc2UoKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BhcmNobWVudCcpO1xuICAgICAgICB0aGlzLnN5bmMoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5idG5Db3VudGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZG9Db3VudGVyKTtcbiAgICB0aGlzLmJ0bkFsZXJ0Q291bnRlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGRvQ291bnRlcik7XG4gICAgdGhpcy5idG5Db21wcm9taXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZG9Db21wcm9taXNlKTtcbiAgICB0aGlzLmJ0bkFsZXJ0Q29tcHJvbWlzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGRvQ29tcHJvbWlzZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNsYXVzZXMoKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ZWRJZCA9IHRoaXMuc2ltLmFjdGl2ZUxvYmJ5Py50YXJnZXRDbGF1c2VJZCA/PyAnJztcbiAgICBjb25zdCBzaWcgPSB0aGlzLnNpbS5jbGF1c2VzLm1hcCgoYykgPT4gYy5zZWxlY3RlZEluZGV4KS5qb2luKCcnKSArICd8JyArIHRhcmdldGVkSWQ7XG4gICAgaWYgKHNpZyA9PT0gdGhpcy5sYXN0Q2xhdXNlU2lnbmF0dXJlKSByZXR1cm47XG4gICAgdGhpcy5sYXN0Q2xhdXNlU2lnbmF0dXJlID0gc2lnO1xuXG4gICAgdGhpcy5jbGF1c2VzTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGdyb3VwIG9mIHRoaXMuc2ltLmNsYXVzZXMpIHtcbiAgICAgIGNvbnN0IGlzVGFyZ2V0ZWQgPSB0YXJnZXRlZElkID09PSBncm91cC5pZDtcbiAgICAgIGNvbnN0IGJsb2NrID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBibG9jay5jbGFzc05hbWUgPSBgY2xhdXNlLWJsb2NrJHtpc1RhcmdldGVkID8gJyB0YXJnZXRlZCcgOiAnJ31gO1xuXG4gICAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGl0bGUuY2xhc3NOYW1lID0gJ2NsYXVzZS10aXRsZSc7XG4gICAgICB0aXRsZS5pbm5lckhUTUwgPSBgPHNwYW4+JHtncm91cC50aXRsZX08L3NwYW4+JHtpc1RhcmdldGVkID8gJzxzcGFuIGNsYXNzPVwiY2xhdXNlLWFsZXJ0LWRvdFwiPkxPQkJZIFRBUkdFVDwvc3Bhbj4nIDogJyd9YDtcbiAgICAgIGJsb2NrLmFwcGVuZENoaWxkKHRpdGxlKTtcblxuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ2NsYXVzZS10b2dnbGUtcm93JztcblxuICAgICAgZ3JvdXAub3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9IGBjbGF1c2UtYnRuJHtncm91cC5zZWxlY3RlZEluZGV4ID09PSBpZHggPyAnIGFjdGl2ZScgOiAnJ31gO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYCR7b3B0LmxhYmVsfTxzcGFuIGNsYXNzPVwiY2xhdXNlLWRlbHRhXCI+JHtvcHQuc3VtbWFyeX08L3NwYW4+YDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLnNpbS5zZWxlY3RDbGF1c2UoZ3JvdXAuaWQsIGlkeCBhcyAwIHwgMSkpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgncGFyY2htZW50Jyk7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckNsYXVzZXMoKTtcbiAgICAgICAgICAgIHRoaXMuc3luYygpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHJvdy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG5cbiAgICAgIGJsb2NrLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgICB0aGlzLmNsYXVzZXNMaXN0LmFwcGVuZENoaWxkKGJsb2NrKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZvcm1hdFN1bnNldChtb250aHM6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgdG90YWwgPSBNYXRoLmNlaWwobW9udGhzKTtcbiAgICBjb25zdCB5ZWFycyA9IE1hdGguZmxvb3IodG90YWwgLyAxMik7XG4gICAgY29uc3QgcmVtID0gdG90YWwgJSAxMjtcbiAgICByZXR1cm4gYCR7eWVhcnN9WSAke3JlbS50b1N0cmluZygpLnBhZFN0YXJ0KDIsICcwJyl9TWA7XG4gIH1cblxuICBzeW5jKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbTtcblxuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgY29uc3Qgd29uID0gcy5vdXRjb21lID09PSAncmF0aWZpZWQnO1xuICAgICAgdGhpcy5nYW1lb3ZlclNlYWwuc3JjID0gd29uXG4gICAgICAgID8gJ2Fzc2V0cy9zcHJpdGVzL3dheF9zZWFsX2dvbGQucG5nJ1xuICAgICAgICA6ICdhc3NldHMvc3ByaXRlcy93YXhfc2VhbF9hcmNoaXZlLnBuZyc7XG4gICAgICB0aGlzLmdhbWVvdmVyRXllYnJvdy50ZXh0Q29udGVudCA9IHdvblxuICAgICAgICA/ICdBUlRJQ0xFIFYgXHUwMEI3IENPTlNUSVRVVElPTkFMIFZJQ1RPUlknXG4gICAgICAgIDogJ0FSVElDTEUgViBcdTAwQjcgU1VOU0VUIERFQURMSU5FIEVYUElSRUQnO1xuICAgICAgdGhpcy5nYW1lb3ZlclRpdGxlLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gJzI4dGggQW1lbmRtZW50IFJhdGlmaWVkISdcbiAgICAgICAgOiAnUHJvcG9zYWwgU2VudCB0byBBcmNoaXZlJztcbiAgICAgIHRoaXMuZ2FtZW92ZXJEZXNjLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gJ0J5IGZvcmdpbmcgYSBjcm9zcy1yZWdpb25hbCBjb2FsaXRpb24gYWNyb3NzIFJ1cmFsLCBVcmJhbiwgTGFyZ2UsIGFuZCBTbWFsbCBzdGF0ZXMsIHlvdXIgYW1lbmRtZW50IGNsZWFyZWQgYm90aCB0aGUgMi8zIGNvbmdyZXNzaW9uYWwgYW5kIDMvNCBzdGF0ZSB0aHJlc2hvbGRzLidcbiAgICAgICAgOiBzLnBoYXNlID09PSAnY29uZ3Jlc3MnXG4gICAgICAgICAgPyAnQXJ0aWNsZSBWIHJlcXVpcmVzIGEgMi8zIHN1cGVybWFqb3JpdHkgaW4gYm90aCBjaGFtYmVycyBiZWZvcmUgc3RhdGVzIGNhbiBldmVuIHZvdGUuIEJhbGFuY2UgYW1lbmRtZW50IGNsYXVzZXMgdG8gdW5pdGUgYm90aCBwb3B1bG91cyBIb3VzZSBkZWxlZ2F0aW9ucyBhbmQgc21hbGwtc3RhdGUgU2VuYXRvcnMuJ1xuICAgICAgICAgIDogYFlvdXIgYW1lbmRtZW50IHJlYWNoZWQgJHtzLnJhdGlmaWVkQ291bnR9IG9mIDM4IHJlcXVpcmVkIHN0YXRlcyBiZWZvcmUgdGhlIHN1bnNldCBkZWFkbGluZS4gVW5kZXIgQXJ0aWNsZSBWLCBmYWxsaW5nIGV2ZW4gb25lIHN0YXRlIHNob3J0IGFyY2hpdmVzIHRoZSBwcm9wb3NhbC5gO1xuICAgICAgdGhpcy5nb1N0YXRlcy50ZXh0Q29udGVudCA9IGAke3MucmF0aWZpZWRDb3VudH0vJHtTVEFURVNfVE9UQUx9YDtcbiAgICAgIHRoaXMuZ29Db25ncmVzcy50ZXh0Q29udGVudCA9IGAke3MuaG91c2VWb3Rlc31IIFx1MDBCNyAke3Muc2VuYXRlVm90ZXN9U2A7XG4gICAgICB0aGlzLmdvVGltZS50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0U3Vuc2V0KHMubW9udGhzUmVtYWluaW5nKTtcbiAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IHMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB9XG5cbiAgICAvLyBQaGFzZSAmIENhcGl0YWxcbiAgICB0aGlzLnBoYXNlUGlsbC50ZXh0Q29udGVudCA9XG4gICAgICBzLnBoYXNlID09PSAnY29uZ3Jlc3MnID8gJ1BIQVNFIDEgXHUwMEI3IENPTkdSRVNTICgyLzMpJyA6ICdQSEFTRSAyIFx1MDBCNyBSQVRJRklDQVRJT04gKDMvNCknO1xuICAgIHRoaXMucGhhc2VQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3BoYXNlLTInLCBzLnBoYXNlID09PSAncmF0aWZpY2F0aW9uJyk7XG4gICAgdGhpcy5jYXBCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZCgocy5jYXBpdGFsIC8gcy5tYXhDYXBpdGFsKSAqIDEwMCl9JWA7XG4gICAgdGhpcy5jYXBWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHMuY2FwaXRhbCl9YDtcblxuICAgIC8vIFNWRyBBcmNoZXNcbiAgICBjb25zdCBob3VzZVJhdGlvID0gTWF0aC5taW4oMSwgcy5ob3VzZVZvdGVzIC8gSE9VU0VfVE9UQUwpO1xuICAgIHRoaXMuYXJjaEhvdXNlRmlsbC5zdHlsZS5zdHJva2VEYXNob2Zmc2V0ID0gYCR7QVJDSF9MRU5HVEggKiAoMSAtIGhvdXNlUmF0aW8pfWA7XG4gICAgdGhpcy5ob3VzZUNvdW50LnRleHRDb250ZW50ID0gYCR7cy5ob3VzZVZvdGVzfS8ke0hPVVNFX1RPVEFMfWA7XG4gICAgdGhpcy5hcmNoSG91c2UuY2xhc3NMaXN0LnRvZ2dsZSgnbWV0Jywgcy5ob3VzZVZvdGVzID49IEhPVVNFX1RIUkVTSE9MRCk7XG5cbiAgICBjb25zdCBzZW5hdGVSYXRpbyA9IE1hdGgubWluKDEsIHMuc2VuYXRlVm90ZXMgLyBTRU5BVEVfVE9UQUwpO1xuICAgIHRoaXMuYXJjaFNlbmF0ZUZpbGwuc3R5bGUuc3Ryb2tlRGFzaG9mZnNldCA9IGAke0FSQ0hfTEVOR1RIICogKDEgLSBzZW5hdGVSYXRpbyl9YDtcbiAgICB0aGlzLnNlbmF0ZUNvdW50LnRleHRDb250ZW50ID0gYCR7cy5zZW5hdGVWb3Rlc30vJHtTRU5BVEVfVE9UQUx9YDtcbiAgICB0aGlzLmFyY2hTZW5hdGUuY2xhc3NMaXN0LnRvZ2dsZSgnbWV0Jywgcy5zZW5hdGVWb3RlcyA+PSBTRU5BVEVfVEhSRVNIT0xEKTtcblxuICAgIGNvbnN0IHN0YXRlc1JhdGlvID0gTWF0aC5taW4oMSwgcy5yYXRpZmllZENvdW50IC8gU1RBVEVTX1RPVEFMKTtcbiAgICB0aGlzLmFyY2hTdGF0ZXNGaWxsLnN0eWxlLnN0cm9rZURhc2hvZmZzZXQgPSBgJHtBUkNIX0xFTkdUSCAqICgxIC0gc3RhdGVzUmF0aW8pfWA7XG4gICAgdGhpcy5zdGF0ZXNDb3VudC50ZXh0Q29udGVudCA9IGAke3MucmF0aWZpZWRDb3VudH0vJHtTVEFURVNfVE9UQUx9YDtcbiAgICB0aGlzLmFyY2hTdGF0ZXMuY2xhc3NMaXN0LnRvZ2dsZSgnZGltbWVkJywgcy5waGFzZSA9PT0gJ2NvbmdyZXNzJyk7XG4gICAgdGhpcy5hcmNoU3RhdGVzLmNsYXNzTGlzdC50b2dnbGUoJ21ldC1lbWVyYWxkJywgcy5yYXRpZmllZENvdW50ID49IFJBVElGWV9USFJFU0hPTEQpO1xuXG4gICAgLy8gU3Vuc2V0IHRpbWVyXG4gICAgdGhpcy5zdW5zZXRWYWwudGV4dENvbnRlbnQgPSB0aGlzLmZvcm1hdFN1bnNldChzLm1vbnRoc1JlbWFpbmluZyk7XG4gICAgdGhpcy5zdW5zZXRCb3guY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHMubW9udGhzUmVtYWluaW5nIDw9IDE4ICYmIHMubW9udGhzUmVtYWluaW5nID4gNik7XG4gICAgdGhpcy5zdW5zZXRCb3guY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50Jywgcy5tb250aHNSZW1haW5pbmcgPD0gNik7XG5cbiAgICAvLyBQYXVzZSAvIFNwZWVkIC8gTXV0ZSBzeW5jXG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3Muc3BlZWRNdWx0aXBsaWVyfVx1MDBEN2A7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHMucGF1c2VkID8gJ1BMQVknIDogJ0lJJztcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNVVRFJyA6ICdTRlgnO1xuXG4gICAgLy8gU3BlY2lhbCBJbnRlcmVzdCBMb2JieSBBbGVydFxuICAgIGlmIChzLmFjdGl2ZUxvYmJ5ICYmIHMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMubG9iYnlBbGVydC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubG9iYnlUaW1lci50ZXh0Q29udGVudCA9IGAke01hdGguY2VpbChzLmFjdGl2ZUxvYmJ5LnJlbWFpbmluZ1NlYyl9c2A7XG4gICAgICB0aGlzLmxvYmJ5VGl0bGUudGV4dENvbnRlbnQgPSBzLmFjdGl2ZUxvYmJ5LnRpdGxlO1xuICAgICAgdGhpcy5sb2JieURlc2MudGV4dENvbnRlbnQgPSBzLmFjdGl2ZUxvYmJ5LmRlc2NyaXB0aW9uO1xuICAgICAgdGhpcy5idG5BbGVydENvbXByb21pc2UuZGlzYWJsZWQgPSBzLmNhcGl0YWwgPCBDT1NUX0NPTVBST01JU0U7XG4gICAgICB0aGlzLmJ0bkFsZXJ0Q291bnRlci5kaXNhYmxlZCA9IHMuY2FwaXRhbCA8IENPU1RfQ09VTlRFUjtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2JieUFsZXJ0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIENsYXVzZXMgJiBCbG9jIHN1bW1hcnlcbiAgICB0aGlzLnJlbmRlckNsYXVzZXMoKTtcbiAgICBjb25zdCBhdmdzID0gcy5nZXRCbG9jQXZlcmFnZVN1cHBvcnQoKTtcbiAgICB0aGlzLmJsb2NTdW1tYXJ5LmlubmVySFRNTCA9IChbJ3J1cmFsJywgJ3VyYmFuJywgJ2xhcmdlJywgJ3NtYWxsJ10gYXMgQmxvY1RhZ1tdKVxuICAgICAgLm1hcChcbiAgICAgICAgKGIpID0+XG4gICAgICAgICAgYDxkaXYgY2xhc3M9XCJibG9jLXN0YXRcIj48c3Bhbj4ke2IudG9VcHBlckNhc2UoKX08L3NwYW4+PHN0cm9uZyBjbGFzcz1cIiR7YXZnc1tiXSA8IDU1ID8gJ2xvdycgOiAnJ31cIj4ke2F2Z3NbYl19JTwvc3Ryb25nPjwvZGl2PmAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICAvLyBTdGF0ZSBJbnNwZWN0b3JcbiAgICBjb25zdCBzdCA9IHMuc3RhdGVzLmZpbmQoKHgpID0+IHguY29kZSA9PT0gKHMuaG92ZXJlZFN0YXRlQ29kZSA/PyBzLnNlbGVjdGVkU3RhdGVDb2RlKSk7XG4gICAgaWYgKHN0KSB7XG4gICAgICB0aGlzLmluc3BDb2RlLnRleHRDb250ZW50ID0gc3QuY29kZTtcbiAgICAgIHRoaXMuaW5zcE5hbWUudGV4dENvbnRlbnQgPSBzdC5uYW1lO1xuICAgICAgY29uc3QgdXIgPSBzdC51cmJhblJ1cmFsID09PSAndXJiYW4nID8gJ1VyYmFuJyA6ICdSdXJhbCc7XG4gICAgICBjb25zdCBzeiA9IHN0LnNpemVCbG9jID09PSAnbGFyZ2UnID8gJ0xhcmdlJyA6ICdTbWFsbCc7XG4gICAgICBjb25zdCBzdGF0dXNMYWJlbCA9XG4gICAgICAgIHN0LnN0YXR1cyA9PT0gJ3JhdGlmaWVkJ1xuICAgICAgICAgID8gJ1JBVElGSUVEJ1xuICAgICAgICAgIDogc3Quc3RhdHVzID09PSAnbGVhbmluZydcbiAgICAgICAgICAgID8gJ0xlYW5pbmcnXG4gICAgICAgICAgICA6IHN0LnN0YXR1cyA9PT0gJ3VuY29tbWl0dGVkJ1xuICAgICAgICAgICAgICA/ICdVbmNvbW1pdHRlZCdcbiAgICAgICAgICAgICAgOiAnT3Bwb3NlZCc7XG4gICAgICB0aGlzLmluc3BUYWdzLnRleHRDb250ZW50ID0gYCR7c3QucmVnaW9ufSBcdTAwQjcgJHt1cn0gXHUwMEI3ICR7c3p9IFx1MDBCNyAke3N0YXR1c0xhYmVsfWA7XG4gICAgICB0aGlzLmluc3BQY3QudGV4dENvbnRlbnQgPSBzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcgPyAnWUVTJyA6IGAke01hdGgucm91bmQoc3Quc3VwcG9ydCl9JWA7XG4gICAgICB0aGlzLmluc3BTZWF0cy50ZXh0Q29udGVudCA9IGAke3N0LmhvdXNlU2VhdHN9IEhvdXNlIFx1MDBCNyAyIFNlbmF0ZWA7XG4gICAgICB0aGlzLmJ0bkxvYmJ5U3RhdGUuZGlzYWJsZWQgPVxuICAgICAgICBzdC5zdGF0dXMgPT09ICdyYXRpZmllZCcgfHwgcy5jYXBpdGFsIDwgQ09TVF9MT0JCWV9TVEFURSB8fCBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5idG5Mb2JieVN0YXRlLnRleHRDb250ZW50ID1cbiAgICAgICAgc3Quc3RhdHVzID09PSAncmF0aWZpZWQnID8gJ1JhdGlmaWVkIFx1MjYwNScgOiBgTG9iYnkgJHtzdC5jb2RlfSAoJHtDT1NUX0xPQkJZX1NUQVRFfSlgO1xuICAgIH1cblxuICAgIC8vIEFjdGlvbiBidXR0b24gYWZmb3JkYWJpbGl0eVxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuYmxvY0J1dHRvbnMpIHtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHMuY2FwaXRhbCA8IENPU1RfTE9CQllfQkxPQyB8fCBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnO1xuICAgIH1cbiAgICB0aGlzLmJ0bkNvdW50ZXIuZGlzYWJsZWQgPSBzLmNhcGl0YWwgPCBDT1NUX0NPVU5URVIgfHwgcy5zY3JlZW4gIT09ICdwbGF5aW5nJztcbiAgICB0aGlzLmJ0bkNvbXByb21pc2UuZGlzYWJsZWQgPSBzLmNhcGl0YWwgPCBDT1NUX0NPTVBST01JU0UgfHwgcy5zY3JlZW4gIT09ICdwbGF5aW5nJztcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDaXZpY0F1ZGlvIH0gZnJvbSAnLi9lbmdpbmUvYXVkaW8nO1xuaW1wb3J0IHsgQXJ0aWNsZVZTaW11bGF0aW9uIH0gZnJvbSAnLi9lbmdpbmUvc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBBdGxhc0NhbnZhcyB9IGZyb20gJy4vdWkvYXRsYXNDYW52YXMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvaHVkJztcbmltcG9ydCB7IEJsb2NUYWcgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFNhdmVkUmVjb3JkcyB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICByYXRpZmljYXRpb25zV29uOiBudW1iZXI7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyBzbyBDYW52YXMgdGV4dCB1c2VzIFNwYWNlTW9ubyAmIFNwZWN0cmFsIGNsZWFubHlcbiAgdHJ5IHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgICBdKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgbG9hZGluZyByZXBvcnRzIGFuIGVycm9yXG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBDaXZpY0F1ZGlvKCk7XG4gIHZvaWQgYXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBBcnRpY2xlVlNpbXVsYXRpb24oKTtcbiAgY29uc3QgY2FudmFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXRsYXMtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIGNvbnN0IGF0bGFzID0gbmV3IEF0bGFzQ2FudmFzKGNhbnZhc0VsLCBzaW0pO1xuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzaW0sIGF1ZGlvKTtcblxuICBsZXQgcmVjb3JkcyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFJlY29yZHM+KCdhcnRpY2xlX3ZfcmVjb3JkcycsIHtcbiAgICBiZXN0U2NvcmU6IDAsXG4gICAgcmF0aWZpY2F0aW9uc1dvbjogMCxcbiAgfSk7XG5cbiAgLy8gV2lyZSBzaW11bGF0aW9uIGV2ZW50cyB0byBhdWRpbyAmIGNhbnZhcyBqdWljZVxuICBzaW0ub25FdmVudCgoZXYpID0+IHtcbiAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgIGNhc2UgJ3N0YXRlLXJhdGlmaWVkJzpcbiAgICAgICAgYXVkaW8ucGxheSgnZmxpcCcsIDAuOTYgKyAoc2ltLnJhdGlmaWVkQ291bnQgJSA4KSAqIDAuMDMpO1xuICAgICAgICBpZiAoZXYuc3RhdGVDb2RlKSBhdGxhcy5zcGF3blJhdGlmeUJ1cnN0KGV2LnN0YXRlQ29kZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY29uZ3Jlc3MtcGFzc2VkJzpcbiAgICAgICAgYXVkaW8ucGxheSgnc3RhbXAnKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdsb2JieS1zcGF3bmVkJzpcbiAgICAgICAgYXVkaW8ucGxheSgnYWxlcnQnKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdsb2JieS1yZXNvbHZlZCc6XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NoaW1lJywgMS4xNSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnYWN0aW9uLWZlZWRiYWNrJzpcbiAgICAgICAgaWYgKGV2LnN0YXRlQ29kZSAmJiBldi5tZXNzYWdlKSB7XG4gICAgICAgICAgYXRsYXMuc3Bhd25TdGF0ZVRvYXN0KGV2LnN0YXRlQ29kZSwgJysxNiBTVVBQT1JUJywgJyM2ZGYwYjgnKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3ZpY3RvcnknOlxuICAgICAgICBhdWRpby5wbGF5KCd2aWN0b3J5Jyk7XG4gICAgICAgIHJlY29yZHMgPSB7XG4gICAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heChyZWNvcmRzLmJlc3RTY29yZSwgc2ltLnNjb3JlKSxcbiAgICAgICAgICByYXRpZmljYXRpb25zV29uOiByZWNvcmRzLnJhdGlmaWNhdGlvbnNXb24gKyAxLFxuICAgICAgICB9O1xuICAgICAgICB2b2lkIHNhdmVTdGF0ZSgnYXJ0aWNsZV92X3JlY29yZHMnLCByZWNvcmRzKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdhcmNoaXZlZCc6XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2FyY2hpdmUnKTtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9KTtcblxuICBhdGxhcy5vblNlbGVjdFN0YXRlID0gKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgaHVkLnN5bmMoKTtcbiAgfTtcblxuICBodWQub25TdGFydEdhbWUgPSAoKSA9PiB7XG4gICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgIGh1ZC5zeW5jKCk7XG4gIH07XG5cbiAgLy8gRmlyc3QtZ2VzdHVyZSBhdWRpbyB1bmxvY2sgYW55d2hlcmVcbiAgY29uc3QgdW5sb2NrT25jZSA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrT25jZSk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlLCB7IHBhc3NpdmU6IHRydWUgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnICYmIHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc2ltLnBhdXNlZCA9ICFzaW0ucGF1c2VkO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyAmJiBzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5KCdzdGFtcCcpO1xuICAgICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IG9uUmVzaXplID0gKCkgPT4gYXRsYXMucmVzaXplKCk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3Qgc3luY0hhbmRsZVN0YXRlID0gKCkgPT4gKHtcbiAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgcGhhc2U6IHNpbS5waGFzZSxcbiAgICBzY29yZTogc2ltLnNjb3JlLFxuICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc2ltLm1vbnRoc1JlbWFpbmluZykpLFxuICAgIGhvdXNlVm90ZXM6IHNpbS5ob3VzZVZvdGVzLFxuICAgIHNlbmF0ZVZvdGVzOiBzaW0uc2VuYXRlVm90ZXMsXG4gICAgcmF0aWZpZWRDb3VudDogc2ltLnJhdGlmaWVkQ291bnQsXG4gICAgbW9udGhzUmVtYWluaW5nOiBOdW1iZXIoc2ltLm1vbnRoc1JlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICBjYXBpdGFsOiBNYXRoLmZsb29yKHNpbS5jYXBpdGFsKSxcbiAgICBvdXRjb21lOiBzaW0ub3V0Y29tZSxcbiAgICBwbGF5ZXI6IHtcbiAgICAgIHNlbGVjdGVkU3RhdGU6IHNpbS5zZWxlY3RlZFN0YXRlQ29kZSxcbiAgICAgIGFjdGl2ZUxvYmJ5OiBzaW0uYWN0aXZlTG9iYnk/LmlkID8/IG51bGwsXG4gICAgfSxcbiAgfSk7XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGF0bGFzLnJlbmRlcigwLjAxNik7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9LFxuICAgIHNlbGVjdENsYXVzZShjbGF1c2VJZDogc3RyaW5nLCBvcHRpb25JbmRleDogMCB8IDEpIHtcbiAgICAgIHNpbS5zZWxlY3RDbGF1c2UoY2xhdXNlSWQsIG9wdGlvbkluZGV4KTtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSxcbiAgICBsb2JieUJsb2MoYmxvYzogQmxvY1RhZykge1xuICAgICAgY29uc3Qgb2sgPSBzaW0ubG9iYnlCbG9jKGJsb2MpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICAgIHJldHVybiBvaztcbiAgICB9LFxuICAgIGxvYmJ5U3RhdGUoY29kZTogc3RyaW5nKSB7XG4gICAgICBjb25zdCBvayA9IHNpbS5sb2JieVN0YXRlKGNvZGUpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICAgIHJldHVybiBvaztcbiAgICB9LFxuICAgIGNvdW50ZXJDYW1wYWlnbigpIHtcbiAgICAgIGNvbnN0IG9rID0gc2ltLmNvdW50ZXJDYW1wYWlnbigpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICAgIHJldHVybiBvaztcbiAgICB9LFxuICAgIGNvbXByb21pc2UoKSB7XG4gICAgICBjb25zdCBvayA9IHNpbS5jb21wcm9taXNlKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgICAgcmV0dXJuIG9rO1xuICAgIH0sXG4gIH07XG5cbiAgLy8gTWFpbiBhbmltYXRpb24gbG9vcFxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgbGV0IGh1ZEFjY3VtID0gMDtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93IC0gbGFzdFRpbWUpIC8gMTAwMCkpO1xuICAgIGxhc3RUaW1lID0gbm93O1xuXG4gICAgc2ltLnN0ZXAoZHQpO1xuICAgIGF0bGFzLnJlbmRlcihkdCk7XG5cbiAgICBodWRBY2N1bSArPSBkdDtcbiAgICBpZiAoaHVkQWNjdW0gPj0gMC4wOCkge1xuICAgICAgaHVkQWNjdW0gPSAwO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1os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QUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sSUFBSSxPQUFPLEdBQUcsT0FBTyxJQUFJLE9BQU8sRUFBRTtBQUFBLFVBQ3JEO0FBQUEsVUFDQTtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsU0FBUztBQUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sR0FBRyxPQUFPLElBQUksT0FBTyxHQUFHLE9BQU8sR0FBRztBQUFBLFVBQ3JEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxlQUFlO0FBQUEsUUFDZixTQUFTO0FBQUEsVUFDUDtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsU0FBUztBQUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sR0FBRyxPQUFPLElBQUksT0FBTyxJQUFJLE9BQU8sRUFBRTtBQUFBLFVBQ3JEO0FBQUEsVUFDQTtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsU0FBUztBQUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sSUFBSSxPQUFPLEdBQUcsT0FBTyxHQUFHLE9BQU8sR0FBRztBQUFBLFVBQ3JEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxlQUFlO0FBQUEsUUFDZixTQUFTO0FBQUEsVUFDUDtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsU0FBUztBQUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sSUFBSSxPQUFPLEdBQUcsT0FBTyxHQUFHLE9BQU8sR0FBRztBQUFBLFVBQ3JEO0FBQUEsVUFDQTtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsU0FBUztBQUFBLFlBQ1QsUUFBUSxFQUFFLE9BQU8sR0FBRyxPQUFPLElBQUksT0FBTyxJQUFJLE9BQU8sRUFBRTtBQUFBLFVBQ3JEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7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

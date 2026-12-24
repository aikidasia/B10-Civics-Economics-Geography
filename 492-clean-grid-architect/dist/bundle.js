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
  var GridAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "clean_grid_architect_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/control_room_bgm.mp3",
        tick: "assets/audio/sfx_tick.wav",
        toggle: "assets/audio/sfx_toggle.wav",
        hydro: "assets/audio/sfx_hydro.wav",
        battery: "assets/audio/sfx_battery.wav",
        alert: "assets/audio/sfx_alert.wav",
        warn: "assets/audio/sfx_warn.wav",
        win: "assets/audio/sfx_win.wav",
        fail: "assets/audio/sfx_fail.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 700 });
      }
    }
    play(sfx, volume = 0.6) {
      this.manager.unlock();
      this.manager.playSfx(sfx, {
        volume,
        jitter: sfx === "tick" ? 0.05 : 0.02,
        minGapMs: sfx === "tick" ? 40 : 120
      });
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/renderer.ts
  var COLORS = {
    nuclear: "#8b5cf6",
    nuclearFill: "rgba(139, 92, 246, 0.72)",
    coal: "#ea580c",
    coalFill: "rgba(234, 88, 12, 0.62)",
    hydro: "#2dd4bf",
    hydroFill: "rgba(45, 212, 191, 0.72)",
    wind: "#38bdf8",
    windFill: "rgba(56, 189, 248, 0.72)",
    solar: "#fbbf24",
    solarFill: "rgba(251, 191, 36, 0.78)",
    battery: "#4ade80",
    batteryFill: "rgba(74, 222, 128, 0.80)",
    demand: "#f8fafc",
    deficit: "rgba(248, 113, 113, 0.45)",
    deficitStroke: "#f87171",
    soc: "#86efac"
  };
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  async function loadRendererAssets() {
    const [mapBg, solar, wind, hydro, nuclear, coal, battery] = await Promise.all([
      loadImage("assets/backgrounds/control_room_map.png"),
      loadImage("assets/sprites/icon_solar.png"),
      loadImage("assets/sprites/icon_wind.png"),
      loadImage("assets/sprites/icon_hydro.png"),
      loadImage("assets/sprites/icon_nuclear.png"),
      loadImage("assets/sprites/icon_coal.png"),
      loadImage("assets/sprites/icon_battery.png")
    ]);
    return {
      mapBg,
      icons: { solar, wind, hydro, nuclear, coal, battery }
    };
  }
  var GridRenderer = class {
    canvas;
    ctx;
    assets;
    dpr = 1;
    width = 1280;
    height = 720;
    lastChartRect = { x: 0, y: 0, w: 0, h: 0, plotX: 0, plotY: 0, plotW: 0, plotH: 0 };
    constructor(canvas, assets) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.assets = assets;
      this.resize();
    }
    setAssets(assets) {
      this.assets = assets;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
      this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    /** Converts a canvas client X coordinate to an hour in [0, 23] if inside the chart plot */
    hitTestChartHour(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const c = this.lastChartRect;
      if (c.plotW <= 10) return null;
      if (x >= c.plotX - 10 && x <= c.plotX + c.plotW + 10 && y >= c.plotY - 12 && y <= c.plotY + c.plotH + 24) {
        const t = Math.max(0, Math.min(1, (x - c.plotX) / c.plotW));
        return t * 23;
      }
      return null;
    }
    render(input) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackground(ctx, input.timeSec);
      const { stageRect } = input;
      if (stageRect.w > 80 && stageRect.h > 80) {
        const compact = stageRect.h < 310;
        const topoH = compact ? Math.max(66, Math.round(stageRect.h * 0.27)) : Math.min(138, Math.round(stageRect.h * 0.26));
        const gap = compact ? 6 : 10;
        const topoRect = {
          x: stageRect.x,
          y: stageRect.y,
          w: stageRect.w,
          h: topoH
        };
        const chartBox = {
          x: stageRect.x,
          y: stageRect.y + topoH + gap,
          w: stageRect.w,
          h: Math.max(110, stageRect.h - topoH - gap)
        };
        const hourIdx = Math.max(0, Math.min(23, Math.floor(input.currentHour)));
        const snap = input.sim.hours[hourIdx] ?? input.sim.hours[0];
        this.drawTopologyStrip(ctx, topoRect, snap, input);
        this.drawLoadCurveChart(ctx, chartBox, snap, input);
      }
      ctx.restore();
    }
    drawBackground(ctx, timeSec) {
      ctx.fillStyle = "#060f1d";
      ctx.fillRect(0, 0, this.width, this.height);
      const bg = this.assets.mapBg;
      if (bg && bg.naturalWidth > 0) {
        const imgRatio = bg.naturalWidth / bg.naturalHeight;
        const viewRatio = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let drawX = 0;
        let drawY = 0;
        if (viewRatio > imgRatio) {
          drawH = this.width / imgRatio;
          drawY = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgRatio;
          drawX = (this.width - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.drawImage(bg, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(
        this.width * 0.42,
        this.height * 0.48,
        this.width * 0.12,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.78
      );
      grad.addColorStop(0, "rgba(6, 15, 29, 0.15)");
      grad.addColorStop(1, "rgba(3, 8, 17, 0.78)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const sweepX = timeSec * 38 % (this.width + 240) - 120;
      const sweepGrad = ctx.createLinearGradient(sweepX - 80, 0, sweepX + 20, 0);
      sweepGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      sweepGrad.addColorStop(0.85, "rgba(56, 189, 248, 0.045)");
      sweepGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(sweepX - 80, 0, 100, this.height);
    }
    drawTopologyStrip(ctx, rect, snap, input) {
      this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fillStyle = "rgba(8, 19, 36, 0.76)";
      ctx.fill();
      ctx.strokeStyle = snap.brownout ? "rgba(248, 113, 113, 0.65)" : "rgba(56, 189, 248, 0.24)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const compact = rect.h < 90;
      const nodes = [
        { key: "solar", label: "SOLAR", mw: snap.solarMW, cap: input.config.solar, color: COLORS.solar },
        { key: "wind", label: "WIND", mw: snap.windMW, cap: input.config.wind, color: COLORS.wind },
        {
          key: "hydro",
          label: "HYDRO",
          mw: snap.hydroMW + snap.emergencyHydroMW,
          cap: input.config.hydro + (snap.emergencyHydroMW > 0 ? 1800 : 0),
          color: COLORS.hydro,
          extra: snap.emergencyHydroMW > 0 ? "SURGE" : void 0
        },
        { key: "nuclear", label: "NUCLEAR", mw: snap.nuclearMW, cap: input.config.nuclear, color: COLORS.nuclear },
        { key: "coal", label: "COAL", mw: snap.coalMW, cap: input.config.coal, color: COLORS.coal },
        {
          key: "battery",
          label: "BATTERY",
          mw: snap.batteryDischargeMW > 0 ? snap.batteryDischargeMW : -snap.batteryChargeMW,
          cap: input.config.batteryMWh,
          color: COLORS.battery,
          extra: `${Math.round(snap.batterySocPct)}%`
        }
      ];
      const totalSlots = nodes.length + 1;
      const slotW = rect.w / totalSlots;
      const hubX = rect.x + slotW * (totalSlots - 0.5);
      const hubY = rect.y + rect.h * 0.5;
      const busY = rect.y + rect.h * 0.52;
      ctx.save();
      ctx.strokeStyle = snap.brownout ? "rgba(248, 113, 113, 0.45)" : "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rect.x + slotW * 0.5, busY);
      ctx.lineTo(hubX - 24, busY);
      ctx.stroke();
      const pulseCount = 6;
      for (let i = 0; i < pulseCount; i++) {
        const p = (input.timeSec * (input.isRunning ? 0.55 : 0.22) + i / pulseCount) % 1;
        const px = rect.x + slotW * 0.5 + p * (hubX - 24 - (rect.x + slotW * 0.5));
        ctx.beginPath();
        ctx.arc(px, busY, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = snap.brownout ? "#f87171" : "#38bdf8";
        ctx.shadowColor = snap.brownout ? "#f87171" : "#38bdf8";
        ctx.shadowBlur = 8;
        ctx.fill();
      }
      ctx.restore();
      const iconSize = compact ? Math.min(34, rect.h - 28) : Math.min(54, rect.h - 46);
      nodes.forEach((n, idx) => {
        const cx = rect.x + slotW * (idx + 0.5);
        const cy = rect.y + (compact ? rect.h * 0.4 : rect.h * 0.42);
        const activeRatio = n.key === "battery" ? Math.min(1, Math.abs(n.mw) / Math.max(400, n.cap * 0.35)) : n.cap > 0 ? Math.min(1, n.mw / n.cap) : 0;
        ctx.save();
        const pulse = 0.78 + 0.22 * Math.sin(input.timeSec * (2.5 + activeRatio * 4) + idx);
        const haloR = iconSize * (0.48 + activeRatio * 0.22 * pulse);
        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, haloR);
        halo.addColorStop(0, n.mw !== 0 ? `${n.color}55` : "rgba(100,116,139,0.12)");
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
        ctx.fill();
        if (n.key === "wind" && n.mw > 100) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
          ctx.lineWidth = 1.6;
          const ang = input.timeSec * (2.2 + activeRatio * 5);
          ctx.beginPath();
          ctx.arc(cx, cy - iconSize * 0.1, iconSize * 0.42, ang, ang + 1.2);
          ctx.stroke();
        } else if (n.key === "hydro" && snap.emergencyHydroMW > 0) {
          ctx.strokeStyle = "#2dd4bf";
          ctx.lineWidth = 2.2;
          const r = iconSize * (0.44 + 0.14 * (input.timeSec * 2 % 1));
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (n.key === "battery" && n.cap > 0) {
          ctx.strokeStyle = "rgba(255,255,255,0.12)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, iconSize * 0.52, -Math.PI * 0.5, Math.PI * 1.5);
          ctx.stroke();
          ctx.strokeStyle = snap.batteryDischargeMW > 0 ? "#4ade80" : "#38bdf8";
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            iconSize * 0.52,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * (snap.batterySocPct / 100)
          );
          ctx.stroke();
        }
        const img = this.assets.icons[n.key];
        if (img && img.naturalWidth > 0) {
          ctx.globalAlpha = n.cap > 0 || n.mw > 0 ? 1 : 0.35;
          ctx.drawImage(img, cx - iconSize * 0.5, cy - iconSize * 0.5, iconSize, iconSize);
        }
        ctx.restore();
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
        const mwText = n.key === "battery" ? n.mw > 5 ? `+${(n.mw / 1e3).toFixed(1)}GW` : n.mw < -5 ? `${(n.mw / 1e3).toFixed(1)}GW` : `${Math.round(snap.batterySocPct)}%` : `${(n.mw / 1e3).toFixed(1)}GW`;
        ctx.fillStyle = n.mw !== 0 ? n.color : "#64748b";
        ctx.fillText(mwText, cx, rect.y + rect.h - (compact ? 22 : 28));
        ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(n.extra ? `${n.label} ${n.extra}` : n.label, cx, rect.y + rect.h - (compact ? 11 : 14));
        ctx.restore();
      });
      ctx.save();
      const hubR = compact ? 20 : 28;
      const hubPulse = 0.85 + 0.15 * Math.sin(input.timeSec * (snap.brownout ? 10 : 2.6));
      ctx.beginPath();
      ctx.arc(hubX, hubY - (compact ? 4 : 6), hubR * hubPulse, 0, Math.PI * 2);
      ctx.fillStyle = snap.brownout ? "rgba(248, 113, 113, 0.22)" : "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = snap.brownout ? "#f87171" : "#38bdf8";
      ctx.shadowColor = snap.brownout ? "#f87171" : "#38bdf8";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 12px "Space Mono", monospace';
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${(snap.demandMW / 1e3).toFixed(1)}`, hubX, hubY - (compact ? 8 : 11));
      ctx.font = compact ? '700 8px "Chakra Petch", sans-serif' : '700 9px "Chakra Petch", sans-serif';
      ctx.fillStyle = snap.brownout ? "#fca5a5" : "#7dd3fc";
      ctx.fillText("GW LOAD", hubX, hubY + (compact ? 3 : 3));
      ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = snap.brownout ? "#f87171" : "#e2e8f0";
      ctx.fillText(snap.brownout ? "BROWNOUT!" : "METRO 10M", hubX, rect.y + rect.h - (compact ? 11 : 14));
      ctx.restore();
    }
    drawLoadCurveChart(ctx, box, activeSnap, input) {
      const compact = box.h < 220;
      this.roundRect(ctx, box.x, box.y, box.w, box.h, 10);
      ctx.fillStyle = "rgba(7, 17, 33, 0.84)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const padL = compact ? 42 : 52;
      const padR = compact ? 34 : 44;
      const padT = compact ? 24 : 32;
      const padB = compact ? 24 : 30;
      const plotX = box.x + padL;
      const plotY = box.y + padT;
      const plotW = Math.max(80, box.w - padL - padR);
      const plotH = Math.max(60, box.h - padT - padB);
      this.lastChartRect = { x: box.x, y: box.y, w: box.w, h: box.h, plotX, plotY, plotW, plotH };
      const hours = input.sim.hours;
      let maxVal = input.scenario.peakDemandMW * 1.24;
      for (const h of hours) {
        maxVal = Math.max(maxVal, h.demandMW * 1.15, (h.totalSupplyMW + h.batteryChargeMW) * 1.08);
      }
      const yMax = Math.ceil(maxVal / 2e3) * 2e3;
      const xForHour = (hr) => plotX + hr / 23 * plotW;
      const yForMW = (mw) => plotY + plotH - Math.max(0, Math.min(yMax, mw)) / yMax * plotH;
      const yForPct = (pct) => plotY + plotH - Math.max(0, Math.min(100, pct)) / 100 * plotH;
      ctx.save();
      ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#38bdf8";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const chartTitle = box.w < 680 ? "24H LOAD CURVE" : "24-HOUR STACKED LOAD CURVE (SCRUB OR PLAY)";
      ctx.fillText(chartTitle, plotX, box.y + padT * 0.5);
      if (box.w >= 460) {
        const legendItems = [
          { label: "Nuclear", color: COLORS.nuclear },
          { label: "Coal", color: COLORS.coal },
          { label: "Hydro", color: COLORS.hydro },
          { label: "Wind", color: COLORS.wind },
          { label: "Solar", color: COLORS.solar },
          { label: "Batt", color: COLORS.battery }
        ];
        let lx = box.x + box.w - padR;
        ctx.textAlign = "right";
        ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
        for (let i = legendItems.length - 1; i >= 0; i--) {
          const it = legendItems[i];
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText(it.label, lx, box.y + padT * 0.5);
          const tw = ctx.measureText(it.label).width;
          ctx.fillStyle = it.color;
          ctx.fillRect(lx - tw - 10, box.y + padT * 0.5 - 3.5, 7, 7);
          lx -= tw + (compact ? 16 : 20);
        }
      }
      ctx.restore();
      ctx.save();
      const duskX1 = xForHour(17);
      const duskX2 = xForHour(21);
      const duskGrad = ctx.createLinearGradient(duskX1, plotY, duskX1, plotY + plotH);
      duskGrad.addColorStop(0, "rgba(251, 146, 60, 0.16)");
      duskGrad.addColorStop(1, "rgba(251, 146, 60, 0.03)");
      ctx.fillStyle = duskGrad;
      ctx.fillRect(duskX1, plotY, duskX2 - duskX1, plotH);
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = "rgba(251, 191, 36, 0.72)";
      ctx.textAlign = "center";
      ctx.fillText("DUSK PEAK", (duskX1 + duskX2) * 0.5, plotY + 11);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      const yTicks = 4;
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= yTicks; i++) {
        const mw = yMax / yTicks * i;
        const y = yForMW(mw);
        ctx.beginPath();
        ctx.moveTo(plotX, y);
        ctx.lineTo(plotX + plotW, y);
        ctx.stroke();
        ctx.fillText(`${(mw / 1e3).toFixed(0)}G`, plotX - 6, y);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(134, 239, 172, 0.65)";
      ctx.fillText("100%", plotX + plotW + 5, plotY + 2);
      ctx.fillText("50%", plotX + plotW + 5, plotY + plotH * 0.5);
      ctx.fillText("0%", plotX + plotW + 5, plotY + plotH - 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#7c93b0";
      for (let h = 0; h <= 23; h += 3) {
        const x = xForHour(h);
        ctx.beginPath();
        ctx.moveTo(x, plotY);
        ctx.lineTo(x, plotY + plotH);
        ctx.stroke();
        ctx.fillText(`${String(h).padStart(2, "0")}:00`, x, plotY + plotH + 6);
      }
      ctx.restore();
      const layers = [
        { key: "nuclear", fill: COLORS.nuclearFill, stroke: COLORS.nuclear, vals: hours.map((h) => h.nuclearMW) },
        { key: "coal", fill: COLORS.coalFill, stroke: COLORS.coal, vals: hours.map((h) => h.coalMW) },
        { key: "hydro", fill: COLORS.hydroFill, stroke: COLORS.hydro, vals: hours.map((h) => h.hydroMW + h.emergencyHydroMW) },
        { key: "wind", fill: COLORS.windFill, stroke: COLORS.wind, vals: hours.map((h) => h.windMW) },
        { key: "solar", fill: COLORS.solarFill, stroke: COLORS.solar, vals: hours.map((h) => h.solarMW) },
        { key: "battery", fill: COLORS.batteryFill, stroke: COLORS.battery, vals: hours.map((h) => h.batteryDischargeMW) }
      ];
      const cumPrev = new Array(24).fill(0);
      const cumCurr = new Array(24).fill(0);
      for (const layer of layers) {
        let hasAny = false;
        for (let h = 0; h < 24; h++) {
          cumCurr[h] = cumPrev[h] + layer.vals[h];
          if (layer.vals[h] > 1) hasAny = true;
        }
        if (hasAny) {
          ctx.save();
          ctx.beginPath();
          for (let h = 0; h < 24; h++) {
            const x = xForHour(h);
            const y = yForMW(cumCurr[h]);
            if (h === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          for (let h = 23; h >= 0; h--) {
            ctx.lineTo(xForHour(h), yForMW(cumPrev[h]));
          }
          ctx.closePath();
          ctx.fillStyle = layer.fill;
          ctx.fill();
          ctx.beginPath();
          for (let h = 0; h < 24; h++) {
            const x = xForHour(h);
            const y = yForMW(cumCurr[h]);
            if (h === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = layer.stroke;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }
        for (let h = 0; h < 24; h++) cumPrev[h] = cumCurr[h];
      }
      ctx.save();
      for (let h = 0; h < 23; h++) {
        const a = hours[h];
        const b = hours[h + 1];
        if (a.deficitMW > 30 || b.deficitMW > 30) {
          ctx.beginPath();
          ctx.moveTo(xForHour(h), yForMW(a.demandMW));
          ctx.lineTo(xForHour(h + 1), yForMW(b.demandMW));
          ctx.lineTo(xForHour(h + 1), yForMW(b.totalSupplyMW));
          ctx.lineTo(xForHour(h), yForMW(a.totalSupplyMW));
          ctx.closePath();
          ctx.fillStyle = COLORS.deficit;
          ctx.fill();
        }
      }
      ctx.restore();
      if (input.config.batteryMWh > 0) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = COLORS.soc;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let h = 0; h < 24; h++) {
          const x = xForHour(h);
          const y = yForPct(hours[h].batterySocPct);
          if (h === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = COLORS.demand;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = "rgba(224, 242, 254, 0.8)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let h = 0; h < 24; h++) {
        const x = xForHour(h);
        const y = yForMW(hours[h].demandMW);
        if (h === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      for (const ev of input.scenario.events) {
        const ex = xForHour(ev.startHour);
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(ex, plotY + 2);
        ctx.lineTo(ex + 5, plotY + 8);
        ctx.lineTo(ex, plotY + 14);
        ctx.lineTo(ex - 5, plotY + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      const px = xForHour(Math.max(0, Math.min(23, input.currentHour)));
      ctx.save();
      ctx.strokeStyle = activeSnap.brownout ? "#f87171" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.shadowColor = activeSnap.brownout ? "#f87171" : "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(px, plotY);
      ctx.lineTo(px, plotY + plotH);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const dy = yForMW(activeSnap.demandMW);
      ctx.beginPath();
      ctx.arc(px, dy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = activeSnap.brownout ? "#ef4444" : "#0ea5e9";
      ctx.lineWidth = 2;
      ctx.stroke();
      const tipW = 148;
      const tipH = activeSnap.deficitMW > 60 ? 68 : 54;
      const tipX = px + tipW + 14 > plotX + plotW ? px - tipW - 10 : px + 10;
      const tipY = Math.max(plotY + 6, Math.min(plotY + plotH - tipH - 6, plotY + 16));
      this.roundRect(ctx, tipX, tipY, tipW, tipH, 6);
      ctx.fillStyle = "rgba(6, 15, 29, 0.92)";
      ctx.fill();
      ctx.strokeStyle = activeSnap.brownout ? "rgba(248, 113, 113, 0.8)" : "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`${String(activeSnap.hour).padStart(2, "0")}:00 TELEMETRY`, tipX + 8, tipY + 6);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`DEM: ${(activeSnap.demandMW / 1e3).toFixed(2)} GW`, tipX + 8, tipY + 21);
      ctx.fillStyle = activeSnap.brownout ? "#f87171" : "#4ade80";
      ctx.fillText(`SUP: ${(activeSnap.totalSupplyMW / 1e3).toFixed(2)} GW`, tipX + 8, tipY + 35);
      if (activeSnap.deficitMW > 60) {
        ctx.fillStyle = "#f87171";
        ctx.fillText(`DEFICIT: -${Math.round(activeSnap.deficitMW)} MW`, tipX + 8, tipY + 49);
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/scenarios.ts
  var SOLAR_STANDARD = [
    0,
    0,
    0,
    0,
    0,
    0.02,
    0.12,
    0.32,
    0.55,
    0.75,
    0.89,
    0.98,
    1,
    0.96,
    0.87,
    0.71,
    0.46,
    0.18,
    0.02,
    0,
    0,
    0,
    0,
    0
  ];
  var WIND_STANDARD = [
    0.64,
    0.66,
    0.62,
    0.58,
    0.53,
    0.48,
    0.42,
    0.36,
    0.32,
    0.3,
    0.34,
    0.38,
    0.42,
    0.46,
    0.5,
    0.56,
    0.62,
    0.67,
    0.71,
    0.75,
    0.76,
    0.73,
    0.69,
    0.65
  ];
  var WIND_COASTAL = [
    0.58,
    0.6,
    0.57,
    0.53,
    0.49,
    0.44,
    0.39,
    0.34,
    0.31,
    0.33,
    0.38,
    0.45,
    0.52,
    0.58,
    0.63,
    0.68,
    0.66,
    0.6,
    0.54,
    0.52,
    0.56,
    0.62,
    0.64,
    0.61
  ];
  var DEMAND_STANDARD = [
    0.54,
    0.51,
    0.49,
    0.48,
    0.5,
    0.55,
    0.64,
    0.73,
    0.78,
    0.8,
    0.81,
    0.82,
    0.82,
    0.81,
    0.82,
    0.84,
    0.88,
    0.94,
    0.99,
    1,
    0.96,
    0.88,
    0.75,
    0.63
  ];
  var DEMAND_HEATWAVE = [
    0.52,
    0.49,
    0.48,
    0.47,
    0.49,
    0.54,
    0.62,
    0.7,
    0.76,
    0.79,
    0.82,
    0.85,
    0.87,
    0.88,
    0.9,
    0.93,
    0.96,
    0.99,
    1,
    0.99,
    0.94,
    0.85,
    0.73,
    0.61
  ];
  var SCENARIOS = [
    {
      id: "dusk-crunch",
      index: 0,
      badge: "S1",
      name: "Dusk Crunch",
      subtitle: "Cut coal in half and bridge the 18:00 solar drop with grid-scale batteries.",
      peakDemandMW: 11400,
      demandProfile: DEMAND_STANDARD,
      solarProfile: SOLAR_STANDARD,
      windProfile: WIND_STANDARD,
      budgetCapLcoe: 0.115,
      carbonTargetPct: 50,
      hydroReserves: 2,
      initialConfig: {
        solar: 4200,
        wind: 2400,
        hydro: 1600,
        nuclear: 2200,
        coal: 3600,
        batteryMWh: 4e3
      },
      bounds: {
        solar: { min: 0, max: 14e3, step: 200 },
        wind: { min: 0, max: 1e4, step: 200 },
        hydro: { min: 0, max: 2800, step: 200 },
        nuclear: { min: 0, max: 4e3, step: 200 },
        coal: { min: 0, max: 7e3, step: 200 },
        batteryMWh: { min: 0, max: 32e3, step: 1e3 }
      },
      events: [
        {
          id: "dusk-wind-lull",
          startHour: 18,
          durationHours: 2,
          title: "Dusk Wind Lull",
          description: "Coastal breeze drops 40% at 18:00\u201319:00. Fire Hydro Release or Battery Surge!",
          windMultiplier: 0.6
        }
      ]
    },
    {
      id: "heatwave-surge",
      index: 1,
      badge: "S2",
      name: "Heatwave Surge",
      subtitle: "Survive an evening AC surge using Load Shifting and clean dispatchable reserves.",
      peakDemandMW: 12400,
      demandProfile: DEMAND_HEATWAVE,
      solarProfile: SOLAR_STANDARD,
      windProfile: WIND_COASTAL,
      budgetCapLcoe: 0.113,
      carbonTargetPct: 68,
      hydroReserves: 2,
      initialConfig: {
        solar: 5600,
        wind: 3200,
        hydro: 1800,
        nuclear: 2600,
        coal: 2800,
        batteryMWh: 7e3
      },
      bounds: {
        solar: { min: 0, max: 16e3, step: 200 },
        wind: { min: 0, max: 11e3, step: 200 },
        hydro: { min: 0, max: 3e3, step: 200 },
        nuclear: { min: 0, max: 4600, step: 200 },
        coal: { min: 0, max: 6e3, step: 200 },
        batteryMWh: { min: 0, max: 36e3, step: 1e3 }
      },
      events: [
        {
          id: "midday-cloud",
          startHour: 14,
          durationHours: 2,
          title: "Midday Cloud Front",
          description: "Marine layer cuts solar output 35% at 14:00\u201315:00, slowing battery charging.",
          solarMultiplier: 0.65
        },
        {
          id: "evening-ac-spike",
          startHour: 19,
          durationHours: 2,
          title: "Heatwave AC Spike",
          description: "Evening cooling demand surges +900 MW! Use Hydro Release or Battery Surge.",
          demandBonusMW: 900
        }
      ]
    },
    {
      id: "renewable-surge",
      index: 2,
      badge: "S3",
      name: "Renewable Surge",
      subtitle: "Push carbon reduction past 82% under a tight household electricity bill cap.",
      peakDemandMW: 13e3,
      demandProfile: DEMAND_STANDARD,
      solarProfile: SOLAR_STANDARD,
      windProfile: WIND_STANDARD,
      budgetCapLcoe: 0.11,
      carbonTargetPct: 82,
      hydroReserves: 2,
      initialConfig: {
        solar: 7200,
        wind: 4600,
        hydro: 2200,
        nuclear: 3e3,
        coal: 1800,
        batteryMWh: 1e4
      },
      bounds: {
        solar: { min: 0, max: 18e3, step: 200 },
        wind: { min: 0, max: 13e3, step: 200 },
        hydro: { min: 0, max: 3200, step: 200 },
        nuclear: { min: 0, max: 5e3, step: 200 },
        coal: { min: 0, max: 4e3, step: 200 },
        batteryMWh: { min: 0, max: 42e3, step: 1e3 }
      },
      events: [
        {
          id: "afternoon-squall",
          startHour: 15,
          durationHours: 2,
          title: "Squall Line Passing",
          description: "Storm clouds drop Solar 45% at 15:00\u201316:00 just before dusk ramp.",
          solarMultiplier: 0.55
        },
        {
          id: "dusk-calm",
          startHour: 19,
          durationHours: 2,
          title: "Evening Wind Calm",
          description: "Wind generation drops 45% across the 19:00\u201320:00 peak.",
          windMultiplier: 0.55
        }
      ]
    },
    {
      id: "zero-coal-capstone",
      index: 3,
      badge: "S4",
      name: "Zero-Coal Capstone",
      subtitle: "Retire all coal plants permanently and power 10M residents on a clean grid.",
      peakDemandMW: 13600,
      demandProfile: DEMAND_HEATWAVE,
      solarProfile: SOLAR_STANDARD,
      windProfile: WIND_STANDARD,
      budgetCapLcoe: 0.112,
      carbonTargetPct: 95,
      hydroReserves: 3,
      initialConfig: {
        solar: 8600,
        wind: 5800,
        hydro: 2600,
        nuclear: 3800,
        coal: 0,
        batteryMWh: 14e3
      },
      bounds: {
        solar: { min: 0, max: 2e4, step: 200 },
        wind: { min: 0, max: 15e3, step: 200 },
        hydro: { min: 0, max: 3400, step: 200 },
        nuclear: { min: 0, max: 5600, step: 200 },
        coal: { min: 0, max: 0, step: 200 },
        // Coal fully retired!
        batteryMWh: { min: 0, max: 48e3, step: 1e3 }
      },
      events: [
        {
          id: "storm-front",
          startHour: 14,
          durationHours: 2,
          title: "Regional Cloud Deck",
          description: "Dense cloud deck cuts Solar 45% at 14:00\u201315:00.",
          solarMultiplier: 0.55
        },
        {
          id: "capstone-dusk-crisis",
          startHour: 18,
          durationHours: 2,
          title: "Dusk Intermittency Crisis",
          description: "Wind drops 40% while demand surges +750 MW! Stabilize the grid!",
          windMultiplier: 0.6,
          demandBonusMW: 750
        }
      ]
    }
  ];
  function getScenarioById(id) {
    return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  }

  // src/simulation.ts
  var NUCLEAR_CF = 0.94;
  var BATTERY_C_RATE = 0.36;
  var BATTERY_SURGE_MULT = 1.42;
  var BATTERY_ROUNDTRIP_EFF = 0.88;
  var BATTERY_CHARGE_EFF = Math.sqrt(BATTERY_ROUNDTRIP_EFF);
  var BATTERY_DISCHARGE_EFF = Math.sqrt(BATTERY_ROUNDTRIP_EFF);
  var EMERGENCY_HYDRO_MW = 1800;
  var COST_FIXED_PER_MW_DAY = {
    solar: 235,
    wind: 365,
    hydro: 480,
    nuclear: 1420,
    coal: 390
  };
  var COST_VAR_PER_MWH = {
    solar: 0,
    wind: 0,
    hydro: 7,
    nuclear: 9,
    coal: 38
  };
  var BATTERY_COST_PER_MWH_DAY = 105;
  var GRID_TD_BASE_PER_KWH = 0.032;
  var LOAD_SHIFT_FEE_PER_KWH = 35e-4;
  var EMERGENCY_HYDRO_USE_COST = 95e3;
  var HOUSEHOLD_MONTHLY_KWH = 900;
  var COAL_CO2_G_PER_KWH = 900;
  var BASELINE_CO2_G_PER_KWH = 720;
  function isEmergencyHydroActive(hour, releaseHours) {
    return releaseHours.some((h) => hour >= h && hour < h + 2);
  }
  function isBatterySurgeActive(hour, surgeHours) {
    return surgeHours.some((h) => hour >= h && hour < h + 2);
  }
  function getActiveEventAtHour(scenario, hour, eventsEnabled) {
    if (!eventsEnabled) return null;
    for (const ev of scenario.events) {
      if (hour >= ev.startHour && hour < ev.startHour + ev.durationHours) {
        return ev;
      }
    }
    return null;
  }
  function simulateDay(scenario, config, dispatch) {
    const baseDemands = scenario.demandProfile.map((w) => Math.round(w * scenario.peakDemandMW));
    const shiftedDemands = [...baseDemands];
    if (dispatch.loadShifting) {
      let shiftedTotal = 0;
      for (let h = 17; h <= 21; h++) {
        const cut = shiftedDemands[h] * 0.14;
        shiftedDemands[h] -= cut;
        shiftedTotal += cut;
      }
      const perNightHour = shiftedTotal / 6;
      for (let h = 0; h <= 5; h++) {
        shiftedDemands[h] += perNightHour;
      }
    }
    let batterySocMWh = config.batteryMWh * 0.35;
    const maxBatteryPowerMW = config.batteryMWh * BATTERY_C_RATE;
    const hours = [];
    let totalDemandMWh = 0;
    let totalCleanMWh = 0;
    let totalCoalMWh = 0;
    let totalVarCost = 0;
    let stability = 100;
    let minStabilityPct = 100;
    let brownoutHours = 0;
    let maxDeficitMW = 0;
    let blackoutHour = null;
    for (let h = 0; h < 24; h++) {
      const activeEvent = getActiveEventAtHour(scenario, h, dispatch.eventsEnabled);
      const baseDemandMW = shiftedDemands[h];
      const demandMW = baseDemandMW + (activeEvent?.demandBonusMW ?? 0);
      const nuclearMW = config.nuclear * NUCLEAR_CF;
      const solarMult = activeEvent?.solarMultiplier ?? 1;
      const windMult = activeEvent?.windMultiplier ?? 1;
      const solarMW = config.solar * scenario.solarProfile[h] * solarMult;
      const windMW = config.wind * scenario.windProfile[h] * windMult;
      const hydroMinMW = config.hydro * 0.3;
      const hydroDispatchCapMW = config.hydro * 0.7;
      const emergencyHydroMW = isEmergencyHydroActive(h, dispatch.hydroReleaseHours) ? EMERGENCY_HYDRO_MW : 0;
      const cleanFixedMW = nuclearMW + solarMW + windMW + hydroMinMW + emergencyHydroMW;
      let hydroDispatchMW = 0;
      let coalMW = 0;
      let batteryChargeMW = 0;
      let batteryDischargeMW = 0;
      let curtailedMW = 0;
      if (cleanFixedMW >= demandMW) {
        const surplusMW = cleanFixedMW - demandMW;
        if (config.batteryMWh > 0 && batterySocMWh < config.batteryMWh) {
          const roomMWh = config.batteryMWh - batterySocMWh;
          const maxAcceptMW = Math.min(maxBatteryPowerMW, roomMWh / BATTERY_CHARGE_EFF);
          batteryChargeMW = Math.min(surplusMW, maxAcceptMW);
          batterySocMWh += batteryChargeMW * BATTERY_CHARGE_EFF;
        }
        curtailedMW = Math.max(0, surplusMW - batteryChargeMW);
      } else {
        let remaining = demandMW - cleanFixedMW;
        hydroDispatchMW = Math.min(remaining, hydroDispatchCapMW);
        remaining -= hydroDispatchMW;
        if (remaining > 0 && batterySocMWh > 0 && config.batteryMWh > 0) {
          const surgeMult = isBatterySurgeActive(h, dispatch.batterySurgeHours) ? BATTERY_SURGE_MULT : 1;
          const maxDeliverMW = Math.min(
            maxBatteryPowerMW * surgeMult,
            batterySocMWh * BATTERY_DISCHARGE_EFF
          );
          batteryDischargeMW = Math.min(remaining, maxDeliverMW);
          batterySocMWh = Math.max(0, batterySocMWh - batteryDischargeMW / BATTERY_DISCHARGE_EFF);
          remaining -= batteryDischargeMW;
        }
        if (remaining > 0 && config.coal > 0) {
          coalMW = Math.min(remaining, config.coal);
          remaining -= coalMW;
        }
      }
      const hydroMW = hydroMinMW + hydroDispatchMW;
      const totalSupplyMW = nuclearMW + coalMW + hydroMW + emergencyHydroMW + windMW + solarMW + batteryDischargeMW;
      const deficitMW = Math.max(0, demandMW - totalSupplyMW);
      const brownout = deficitMW > 60;
      if (brownout) {
        brownoutHours++;
        maxDeficitMW = Math.max(maxDeficitMW, deficitMW);
        const severity = Math.min(1, deficitMW / 1400);
        stability = Math.max(0, stability - (14 + severity * 34));
      } else {
        stability = Math.min(100, stability + 4);
      }
      minStabilityPct = Math.min(minStabilityPct, stability);
      if (blackoutHour === null && (stability <= 35 || deficitMW >= 1500 || brownoutHours >= 4)) {
        blackoutHour = h;
      }
      const frequencyHz = brownout ? Math.max(58.4, 60 - deficitMW / demandMW * 9.5) : 60;
      totalDemandMWh += demandMW;
      const deliveredClean = Math.max(0, demandMW - deficitMW - coalMW);
      totalCleanMWh += deliveredClean;
      totalCoalMWh += coalMW;
      totalVarCost += hydroMW * COST_VAR_PER_MWH.hydro + nuclearMW * COST_VAR_PER_MWH.nuclear + coalMW * COST_VAR_PER_MWH.coal;
      const batterySocPct = config.batteryMWh > 0 ? batterySocMWh / config.batteryMWh * 100 : 0;
      hours.push({
        hour: h,
        demandMW,
        baseDemandMW,
        nuclearMW,
        coalMW,
        hydroMW,
        emergencyHydroMW,
        windMW,
        solarMW,
        batteryDischargeMW,
        batteryChargeMW,
        batterySocMWh,
        batterySocPct,
        curtailedMW,
        totalSupplyMW,
        deficitMW,
        frequencyHz,
        brownout,
        activeEvent
      });
    }
    const fixedCost = config.solar * COST_FIXED_PER_MW_DAY.solar + config.wind * COST_FIXED_PER_MW_DAY.wind + config.hydro * COST_FIXED_PER_MW_DAY.hydro + config.nuclear * COST_FIXED_PER_MW_DAY.nuclear + config.coal * COST_FIXED_PER_MW_DAY.coal + config.batteryMWh * BATTERY_COST_PER_MWH_DAY + dispatch.hydroReleaseHours.length * EMERGENCY_HYDRO_USE_COST;
    const deliveredMWh = Math.max(1, totalDemandMWh);
    const genLcoe = (fixedCost + totalVarCost) / (deliveredMWh * 1e3);
    const lcoePerKwh = genLcoe + GRID_TD_BASE_PER_KWH + (dispatch.loadShifting ? LOAD_SHIFT_FEE_PER_KWH : 0);
    const householdMonthlyBill = Math.round(lcoePerKwh * HOUSEHOLD_MONTHLY_KWH);
    const actualCO2 = totalCoalMWh * 1e3 * COAL_CO2_G_PER_KWH;
    const baselineCO2 = deliveredMWh * 1e3 * BASELINE_CO2_G_PER_KWH;
    const carbonReductionPct = Math.max(0, Math.min(100, (1 - actualCO2 / baselineCO2) * 100));
    const passedReliability = blackoutHour === null && brownoutHours <= 1 && minStabilityPct >= 60;
    const passedBudget = lcoePerKwh <= scenario.budgetCapLcoe + 4e-4;
    const passedCarbon = carbonReductionPct >= scenario.carbonTargetPct - 0.1;
    const won = passedReliability && passedBudget && passedCarbon;
    let failReason = null;
    if (!passedReliability) {
      failReason = blackoutHour !== null ? `Regional blackout triggered at ${String(blackoutHour).padStart(2, "0")}:00 due to dusk supply shortfall (${Math.round(maxDeficitMW).toLocaleString()} MW deficit).` : `Grid suffered ${brownoutHours} brownout hours. Add battery storage, dispatchable power, or fire Emergency Hydro during dusk drops.`;
    } else if (!passedCarbon) {
      failReason = `Carbon reduction reached ${carbonReductionPct.toFixed(1)}%, short of the ${scenario.carbonTargetPct}% target. Lower Coal MW and expand renewables.`;
    } else if (!passedBudget) {
      failReason = `LCOE cost hit $${lcoePerKwh.toFixed(3)}/kWh, exceeding the $${scenario.budgetCapLcoe.toFixed(3)}/kWh household budget cap. Trim excess capacity.`;
    }
    let stars = 0;
    let score = 0;
    if (won) {
      stars = 1;
      const budgetMargin = scenario.budgetCapLcoe - lcoePerKwh;
      const carbonMargin = carbonReductionPct - scenario.carbonTargetPct;
      if (brownoutHours === 0 && (budgetMargin >= 4e-3 || carbonMargin >= 6)) stars = 2;
      if (brownoutHours === 0 && budgetMargin >= 8e-3 && carbonMargin >= 10) stars = 3;
      score = Math.round(
        1e3 + minStabilityPct * 6 + Math.max(0, budgetMargin) * 45e3 + Math.max(0, carbonMargin) * 28 + stars * 250
      );
    }
    return {
      hours,
      totalDemandMWh,
      totalCleanMWh,
      totalCoalMWh,
      lcoePerKwh,
      householdMonthlyBill,
      carbonReductionPct,
      brownoutHours,
      maxDeficitMW,
      minStabilityPct,
      finalStabilityPct: stability,
      blackoutHour,
      passedReliability,
      passedBudget,
      passedCarbon,
      won,
      stars,
      score,
      failReason
    };
  }

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedScenarioIndex: 0,
    bestStars: {},
    bestScore: {},
    totalScore: 0
  };
  var RESOURCE_META = [
    { key: "solar", label: "Solar PV", unit: "MW", color: "#fbbf24", icon: "assets/sprites/icon_solar.png", tag: "0 CO\u2082 \u2022 Midday peak" },
    { key: "wind", label: "Wind Farm", unit: "MW", color: "#38bdf8", icon: "assets/sprites/icon_wind.png", tag: "0 CO\u2082 \u2022 Evening breeze" },
    { key: "batteryMWh", label: "Grid Battery", unit: "MWh", color: "#4ade80", icon: "assets/sprites/icon_battery.png", tag: "0 CO\u2082 \u2022 Dusk bridge" },
    { key: "hydro", label: "Hydro Dam", unit: "MW", color: "#2dd4bf", icon: "assets/sprites/icon_hydro.png", tag: "0 CO\u2082 \u2022 Dispatchable" },
    { key: "nuclear", label: "Nuclear", unit: "MW", color: "#8b5cf6", icon: "assets/sprites/icon_nuclear.png", tag: "0 CO\u2082 \u2022 24h baseload" },
    { key: "coal", label: "Legacy Coal", unit: "MW", color: "#ea580c", icon: "assets/sprites/icon_coal.png", tag: "High CO\u2082 \u2022 Cheap" }
  ];
  var CleanGridApp = class {
    canvas;
    renderer;
    audio = new GridAudio();
    saveData = structuredClone(DEFAULT_SAVE);
    screen = "title";
    mode = "plan";
    scenario = SCENARIOS[0];
    selectedTitleScenarioId = SCENARIOS[0].id;
    config = { ...SCENARIOS[0].initialConfig };
    dispatch = {
      loadShifting: false,
      hydroReleaseHours: [],
      batterySurgeHours: [],
      eventsEnabled: true
    };
    simResult;
    currentHour = 12;
    simSpeed = 1;
    // 1x = 1.4 hours/sec, 2x = 2.8 hours/sec, 4x = 5.6 hours/sec
    timeSec = 0;
    lastRafMs = 0;
    rafId = 0;
    isScrubbing = false;
    lastAlertEventId = null;
    lastWarnHour = -1;
    lastGamepadPoll = 0;
    unsubscribeAutoSave = null;
    // DOM refs
    elTitleOverlay = document.getElementById("title-overlay");
    elResultOverlay = document.getElementById("result-overlay");
    elHelpOverlay = document.getElementById("help-overlay");
    elScenarioGrid = document.getElementById("scenario-grid");
    elResourceList = document.getElementById("resource-list");
    elStageCol = document.getElementById("stage-col");
    elDispatchDock = document.getElementById("dispatch-dock");
    elEventBanner = document.getElementById("event-banner");
    elEventTag = document.getElementById("event-tag");
    elEventText = document.getElementById("event-text");
    elHudBadge = document.getElementById("hud-scenario-badge");
    elHudName = document.getElementById("hud-scenario-name");
    elHudClock = document.getElementById("hud-clock");
    elHudPhase = document.getElementById("hud-phase");
    elConsolePeak = document.getElementById("console-peak");
    elGaugeStab = document.getElementById("gauge-stability");
    elValStab = document.getElementById("val-stability");
    elBarStab = document.getElementById("bar-stability");
    elSubFreq = document.getElementById("sub-freq");
    elSubBrownouts = document.getElementById("sub-brownouts");
    elGaugeCost = document.getElementById("gauge-cost");
    elValCost = document.getElementById("val-cost");
    elBarCost = document.getElementById("bar-cost");
    elMarkCost = document.getElementById("mark-cost");
    elSubBill = document.getElementById("sub-bill");
    elSubCap = document.getElementById("sub-cap");
    elGaugeCarbon = document.getElementById("gauge-carbon");
    elValCarbon = document.getElementById("val-carbon");
    elBarCarbon = document.getElementById("bar-carbon");
    elMarkCarbon = document.getElementById("mark-carbon");
    elSubTarget = document.getElementById("sub-target");
    btnRun = document.getElementById("btn-run");
    btnSpeed = document.getElementById("btn-speed");
    btnHydro = document.getElementById("btn-hydro");
    elHydroPips = document.getElementById("hydro-pips");
    btnBattSurge = document.getElementById("btn-batt-surge");
    btnLoadShift = document.getElementById("btn-load-shift");
    btnMute = document.getElementById("btn-mute");
    resourceControls = /* @__PURE__ */ new Map();
    constructor() {
      this.canvas = document.getElementById("grid-canvas");
      this.simResult = simulateDay(this.scenario, this.config, this.dispatch);
    }
    async boot() {
      await document.fonts.ready.catch(() => void 0);
      const raw = await loadState("clean_grid_save", DEFAULT_SAVE);
      this.saveData = {
        ...structuredClone(DEFAULT_SAVE),
        ...raw,
        unlockedScenarioIndex: Number.isFinite(raw?.unlockedScenarioIndex) ? Math.max(0, Math.min(SCENARIOS.length - 1, raw.unlockedScenarioIndex)) : 0,
        bestStars: raw?.bestStars && typeof raw.bestStars === "object" ? { ...raw.bestStars } : {},
        bestScore: raw?.bestScore && typeof raw.bestScore === "object" ? { ...raw.bestScore } : {},
        totalScore: Number.isFinite(raw?.totalScore) ? raw.totalScore : 0
      };
      this.unsubscribeAutoSave = registerAutoSave(() => ({ clean_grid_save: this.saveData }), {
        intervalMs: 12e3
      });
      const assets = await loadRendererAssets();
      this.renderer = new GridRenderer(this.canvas, assets);
      void this.audio.init();
      this.buildScenarioCards();
      this.buildResourceControls();
      this.bindEvents();
      this.loadScenario(this.scenario.id, false);
      document.body.classList.add("on-title");
      this.updateMuteIcon();
      this.registerWindowGame();
      this.lastRafMs = performance.now();
      this.rafId = requestAnimationFrame(this.onFrame);
    }
    buildScenarioCards() {
      this.elScenarioGrid.innerHTML = "";
      SCENARIOS.forEach((sc) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scenario-card" + (sc.id === this.selectedTitleScenarioId ? " selected" : "");
        const stars = this.saveData.bestStars[sc.id] ?? 0;
        const starStr = stars > 0 ? "\u2605".repeat(stars) + "\u2606".repeat(3 - stars) : "NEW";
        btn.innerHTML = `
        <div class="sc-head">
          <span>${sc.badge} \xB7 ${sc.name}</span>
          <span class="sc-stars">${starStr}</span>
        </div>
        <div class="sc-meta">CO\u2082 \u2265 ${sc.carbonTargetPct}% \xB7 Cap $${sc.budgetCapLcoe.toFixed(3)}/kWh \xB7 Peak ${(sc.peakDemandMW / 1e3).toFixed(1)} GW</div>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("tick", 0.45);
          this.selectedTitleScenarioId = sc.id;
          this.loadScenario(sc.id, false);
          this.buildScenarioCards();
        });
        this.elScenarioGrid.appendChild(btn);
      });
    }
    buildResourceControls() {
      this.elResourceList.innerHTML = "";
      this.resourceControls.clear();
      for (const meta of RESOURCE_META) {
        const card = document.createElement("div");
        card.className = "resource-card";
        const bounds = this.scenario.bounds[meta.key];
        const val = this.config[meta.key];
        card.innerHTML = `
        <div class="res-top">
          <img class="res-icon" src="${meta.icon}" alt="${meta.label}" />
          <div class="res-meta">
            <div class="res-name-row">
              <span class="res-name"><span class="res-dot" style="background:${meta.color};"></span>${meta.label}</span>
              <span class="res-value" data-val>${val.toLocaleString()} ${meta.unit}</span>
            </div>
            <div class="res-tags">
              <span>${meta.tag}</span>
              <span data-cap>Max ${(bounds.max / 1e3).toFixed(1)}k</span>
            </div>
          </div>
        </div>
        <div class="res-controls">
          <button type="button" class="step-btn" data-minus aria-label="Decrease ${meta.label}">\u2212</button>
          <input type="range" class="res-slider" min="${bounds.min}" max="${bounds.max}" step="${bounds.step}" value="${val}" style="accent-color:${meta.color};" />
          <button type="button" class="step-btn" data-plus aria-label="Increase ${meta.label}">+</button>
        </div>
      `;
        const slider = card.querySelector(".res-slider");
        const valEl = card.querySelector("[data-val]");
        const minus = card.querySelector("[data-minus]");
        const plus = card.querySelector("[data-plus]");
        const applyVal = (next) => {
          const b = this.scenario.bounds[meta.key];
          const clamped = Math.max(b.min, Math.min(b.max, Math.round(next / b.step) * b.step));
          if (this.config[meta.key] !== clamped) {
            this.config[meta.key] = clamped;
            this.audio.unlockAndStartBgm();
            this.audio.play("tick", 0.35);
            this.recomputeSimulation();
            this.syncResourceUI();
            this.syncHud();
          }
        };
        slider.addEventListener("input", () => applyVal(Number(slider.value)));
        minus.addEventListener("click", () => applyVal(this.config[meta.key] - this.scenario.bounds[meta.key].step));
        plus.addEventListener("click", () => applyVal(this.config[meta.key] + this.scenario.bounds[meta.key].step));
        this.resourceControls.set(meta.key, { slider, valEl, card, minus, plus });
        this.elResourceList.appendChild(card);
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      document.getElementById("btn-start-game").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("toggle", 0.6);
        this.startScenario(this.selectedTitleScenarioId);
      });
      document.getElementById("btn-scenario-menu").addEventListener("click", () => {
        this.audio.play("tick", 0.45);
        this.mode = "paused";
        this.screen = "title";
        this.buildScenarioCards();
        this.elTitleOverlay.classList.add("visible");
        this.elResultOverlay.classList.remove("visible");
        this.syncWindowState();
      });
      this.btnRun.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.toggleRunPause();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.play("tick", 0.45);
        this.simSpeed = this.simSpeed === 1 ? 2 : this.simSpeed === 2 ? 4 : 1;
        this.btnSpeed.textContent = `${this.simSpeed}x`;
      });
      this.btnHydro.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.triggerHydro();
      });
      this.btnBattSurge.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.triggerBatterySurge();
      });
      this.btnLoadShift.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.toggleLoadShift();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      document.getElementById("btn-help").addEventListener("click", () => {
        this.audio.play("tick", 0.45);
        this.elHelpOverlay.classList.add("visible");
      });
      document.getElementById("btn-close-help").addEventListener("click", () => {
        this.audio.play("tick", 0.45);
        this.elHelpOverlay.classList.remove("visible");
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.audio.play("toggle", 0.5);
        this.resetDay(false);
      });
      document.getElementById("btn-result-retry").addEventListener("click", () => {
        this.audio.play("toggle", 0.5);
        this.elResultOverlay.classList.remove("visible");
        this.resetDay(true);
      });
      document.getElementById("btn-result-next").addEventListener("click", () => {
        this.audio.play("toggle", 0.6);
        this.elResultOverlay.classList.remove("visible");
        const nextIdx = (this.scenario.index + 1) % SCENARIOS.length;
        this.startScenario(SCENARIOS[nextIdx].id);
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        const h = this.renderer.hitTestChartHour(e.clientX, e.clientY);
        if (h !== null) {
          this.audio.unlockAndStartBgm();
          this.isScrubbing = true;
          this.canvas.setPointerCapture(e.pointerId);
          if (this.mode === "running") this.mode = "paused";
          this.currentHour = h;
          this.syncHud();
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.isScrubbing) return;
        const h = this.renderer.hitTestChartHour(e.clientX, e.clientY);
        if (h !== null) {
          this.currentHour = h;
          this.syncHud();
        }
      });
      const endScrub = () => {
        this.isScrubbing = false;
      };
      this.canvas.addEventListener("pointerup", endScrub);
      this.canvas.addEventListener("pointercancel", endScrub);
      window.addEventListener("keydown", (e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (this.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startScenario(this.selectedTitleScenarioId);
          return;
        }
        if (this.elHelpOverlay.classList.contains("visible") && e.code === "Escape") {
          this.elHelpOverlay.classList.remove("visible");
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          this.toggleRunPause();
        } else if (e.code === "KeyH") {
          this.triggerHydro();
        } else if (e.code === "KeyB") {
          this.triggerBatterySurge();
        } else if (e.code === "KeyL") {
          this.toggleLoadShift();
        } else if (e.code === "KeyM") {
          this.audio.toggleMute();
          this.updateMuteIcon();
        } else if (e.code === "ArrowRight") {
          if (this.mode === "running") this.mode = "paused";
          this.currentHour = Math.min(23, Math.floor(this.currentHour) + 1);
          this.syncHud();
        } else if (e.code === "ArrowLeft") {
          if (this.mode === "running") this.mode = "paused";
          this.currentHour = Math.max(0, Math.floor(this.currentHour) - 1);
          this.syncHud();
        }
      });
    }
    startScenario(scenarioId) {
      const id = scenarioId ?? this.selectedTitleScenarioId;
      this.selectedTitleScenarioId = id;
      this.loadScenario(id, false);
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.elTitleOverlay.classList.remove("visible");
      this.elResultOverlay.classList.remove("visible");
      this.elHelpOverlay.classList.remove("visible");
      this.syncHud();
      this.syncWindowState();
    }
    loadScenario(id, keepConfig) {
      this.scenario = getScenarioById(id);
      if (!keepConfig) {
        this.config = { ...this.scenario.initialConfig };
      }
      this.dispatch = {
        loadShifting: false,
        hydroReleaseHours: [],
        batterySurgeHours: [],
        eventsEnabled: true
      };
      this.mode = "plan";
      this.currentHour = 18;
      this.lastAlertEventId = null;
      this.lastWarnHour = -1;
      this.recomputeSimulation();
      this.syncResourceUI();
      this.syncHud();
    }
    resetDay(keepConfig) {
      this.loadScenario(this.scenario.id, keepConfig);
      this.screen = "playing";
      this.syncWindowState();
    }
    runDay() {
      if (this.screen !== "playing") this.startScenario(this.scenario.id);
      if (this.mode === "plan" || this.mode === "finished") {
        this.dispatch.hydroReleaseHours = [];
        this.dispatch.batterySurgeHours = [];
        this.currentHour = 0;
        this.lastAlertEventId = null;
        this.lastWarnHour = -1;
        this.recomputeSimulation();
      }
      this.mode = "running";
      this.audio.play("toggle", 0.55);
      this.syncHud();
      this.syncWindowState();
    }
    toggleRunPause() {
      if (this.mode === "running") {
        this.mode = "paused";
        this.audio.play("tick", 0.45);
      } else if (this.mode === "paused") {
        this.mode = "running";
        this.audio.play("toggle", 0.5);
      } else {
        this.runDay();
        return;
      }
      this.syncHud();
      this.syncWindowState();
    }
    triggerHydro() {
      if (this.dispatch.hydroReleaseHours.length >= this.scenario.hydroReserves) return false;
      const h = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
      if (isEmergencyHydroActive(h, this.dispatch.hydroReleaseHours)) return false;
      this.dispatch.hydroReleaseHours.push(h);
      this.audio.play("hydro", 0.75);
      navigator.vibrate?.(18);
      this.recomputeSimulation();
      this.syncHud();
      return true;
    }
    triggerBatterySurge() {
      if (this.config.batteryMWh <= 0) return false;
      const h = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
      if (isBatterySurgeActive(h, this.dispatch.batterySurgeHours)) return false;
      if (this.dispatch.batterySurgeHours.length >= 2) return false;
      this.dispatch.batterySurgeHours.push(h);
      this.audio.play("battery", 0.7);
      navigator.vibrate?.(15);
      this.recomputeSimulation();
      this.syncHud();
      return true;
    }
    toggleLoadShift() {
      this.dispatch.loadShifting = !this.dispatch.loadShifting;
      this.audio.play("toggle", 0.55);
      this.recomputeSimulation();
      this.syncHud();
    }
    recomputeSimulation() {
      this.simResult = simulateDay(this.scenario, this.config, this.dispatch);
    }
    syncResourceUI() {
      this.elConsolePeak.textContent = `Peak: ${(this.scenario.peakDemandMW / 1e3).toFixed(1)} GW`;
      for (const meta of RESOURCE_META) {
        const ctrl = this.resourceControls.get(meta.key);
        if (!ctrl) continue;
        const b = this.scenario.bounds[meta.key];
        const val = this.config[meta.key];
        const locked = b.max === b.min;
        ctrl.slider.min = String(b.min);
        ctrl.slider.max = String(b.max);
        ctrl.slider.step = String(b.step);
        ctrl.slider.value = String(val);
        ctrl.slider.disabled = locked;
        ctrl.minus.disabled = locked || val <= b.min;
        ctrl.plus.disabled = locked || val >= b.max;
        ctrl.card.classList.toggle("locked", locked);
        ctrl.valEl.textContent = locked ? "RETIRED" : `${val.toLocaleString()} ${meta.unit}`;
        const capEl = ctrl.card.querySelector("[data-cap]");
        if (capEl) capEl.textContent = locked ? "0 MW Cap" : `Max ${(b.max / 1e3).toFixed(1)}k`;
      }
    }
    syncHud() {
      const hIdx = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
      const snap = this.simResult.hours[hIdx] ?? this.simResult.hours[0];
      this.elHudBadge.textContent = this.scenario.badge;
      this.elHudName.textContent = this.scenario.name;
      const mins = Math.floor((this.currentHour - Math.floor(this.currentHour)) * 60);
      this.elHudClock.textContent = `${String(hIdx).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
      this.elHudPhase.textContent = this.mode === "running" ? "LIVE" : this.mode === "paused" ? "HOLD" : this.mode === "finished" ? "DONE" : "PLAN";
      const stabVal = Math.round(this.simResult.minStabilityPct);
      this.elValStab.textContent = `${stabVal}%`;
      this.elBarStab.style.width = `${stabVal}%`;
      this.elBarStab.style.background = stabVal >= 75 ? "var(--lime)" : stabVal >= 50 ? "var(--amber)" : "var(--crimson)";
      this.elGaugeStab.className = `gauge-pill ${stabVal >= 75 ? "status-ok" : stabVal >= 50 ? "status-warn" : "status-bad"}`;
      this.elSubFreq.textContent = `${snap.frequencyHz.toFixed(2)} Hz`;
      this.elSubBrownouts.textContent = `${this.simResult.brownoutHours} brownout${this.simResult.brownoutHours === 1 ? "" : "s"}`;
      const lcoe = this.simResult.lcoePerKwh;
      const cap = this.scenario.budgetCapLcoe;
      const costPct = Math.max(5, Math.min(100, (lcoe - 0.05) / 0.1 * 100));
      const capPct = Math.max(5, Math.min(98, (cap - 0.05) / 0.1 * 100));
      this.elValCost.textContent = `$${lcoe.toFixed(3)}/kWh`;
      this.elBarCost.style.width = `${costPct}%`;
      this.elBarCost.style.background = this.simResult.passedBudget ? "var(--cyan)" : "var(--crimson)";
      this.elMarkCost.style.left = `${capPct}%`;
      this.elGaugeCost.className = `gauge-pill ${this.simResult.passedBudget ? "status-ok" : "status-bad"}`;
      this.elSubBill.textContent = `$${this.simResult.householdMonthlyBill}/mo home`;
      this.elSubCap.textContent = `Cap $${cap.toFixed(3)}`;
      const cPct = Math.round(this.simResult.carbonReductionPct);
      const cTarget = this.scenario.carbonTargetPct;
      this.elValCarbon.textContent = `${cPct}%`;
      this.elBarCarbon.style.width = `${cPct}%`;
      this.elBarCarbon.style.background = this.simResult.passedCarbon ? "var(--teal)" : "var(--amber)";
      this.elMarkCarbon.style.left = `${cTarget}%`;
      this.elGaugeCarbon.className = `gauge-pill ${this.simResult.passedCarbon ? "status-ok" : "status-warn"}`;
      this.elSubTarget.textContent = `Goal ${cTarget}%+`;
      if (this.mode === "running") {
        this.btnRun.textContent = "\u23F8 PAUSE";
        this.btnRun.classList.add("running");
      } else if (this.mode === "paused") {
        this.btnRun.textContent = "\u25B6 RESUME";
        this.btnRun.classList.remove("running");
      } else {
        this.btnRun.textContent = "\u25B6 RUN 24H";
        this.btnRun.classList.remove("running");
      }
      const hydroUsed = this.dispatch.hydroReleaseHours.length;
      const hydroActive = isEmergencyHydroActive(hIdx, this.dispatch.hydroReleaseHours);
      this.btnHydro.disabled = hydroUsed >= this.scenario.hydroReserves && !hydroActive;
      this.btnHydro.className = `btn-dispatch ${hydroActive ? "hydro-active" : "hydro-ready"}`;
      this.elHydroPips.innerHTML = Array.from(
        { length: this.scenario.hydroReserves },
        (_, i) => `<span class="pip ${i < this.scenario.hydroReserves - hydroUsed ? "" : "used"}"></span>`
      ).join("");
      const battActive = isBatterySurgeActive(hIdx, this.dispatch.batterySurgeHours);
      const battLeft = 2 - this.dispatch.batterySurgeHours.length;
      this.btnBattSurge.disabled = this.config.batteryMWh <= 0 || battLeft <= 0 && !battActive;
      this.btnBattSurge.className = `btn-dispatch ${battActive ? "batt-active" : ""}`;
      this.btnBattSurge.textContent = battActive ? "\u26A1 Surge ACTIVE" : `\u26A1 Batt Surge (${battLeft})`;
      this.btnLoadShift.className = `btn-dispatch ${this.dispatch.loadShifting ? "shift-on" : ""}`;
      this.btnLoadShift.textContent = `\u{1F319} Load Shift: ${this.dispatch.loadShifting ? "ON" : "OFF"}`;
      if (snap.activeEvent) {
        this.elEventBanner.className = "visible";
        this.elEventTag.textContent = `EVENT ${String(snap.activeEvent.startHour).padStart(2, "0")}:00`;
        this.elEventText.textContent = `${snap.activeEvent.title}: ${snap.activeEvent.description}`;
      } else if (snap.brownout) {
        this.elEventBanner.className = "visible";
        this.elEventTag.textContent = "DUSK BROWNOUT";
        this.elEventText.textContent = `Shortfall of ${Math.round(snap.deficitMW).toLocaleString()} MW! Add Battery MWh or fire Hydro Release.`;
      } else {
        this.elEventBanner.className = "";
      }
    }
    updateMuteIcon() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.btnMute.classList.toggle("active", muted);
    }
    finishDay() {
      this.mode = "finished";
      this.screen = "gameover";
      const res = this.simResult;
      if (res.won) {
        this.audio.play("win", 0.75);
        const prevStars = this.saveData.bestStars[this.scenario.id] ?? 0;
        const prevScore = this.saveData.bestScore[this.scenario.id] ?? 0;
        this.saveData.bestStars[this.scenario.id] = Math.max(prevStars, res.stars);
        this.saveData.bestScore[this.scenario.id] = Math.max(prevScore, res.score);
        this.saveData.unlockedScenarioIndex = Math.max(
          this.saveData.unlockedScenarioIndex,
          Math.min(SCENARIOS.length - 1, this.scenario.index + 1)
        );
        this.saveData.totalScore = Object.values(this.saveData.bestScore).reduce((a, b) => a + b, 0);
        void saveState("clean_grid_save", this.saveData);
      } else {
        this.audio.play("fail", 0.75);
      }
      const kicker = document.getElementById("result-kicker");
      const title = document.getElementById("result-title");
      const desc = document.getElementById("result-desc");
      const stats = document.getElementById("result-stats");
      const nextBtn = document.getElementById("btn-result-next");
      kicker.textContent = `${this.scenario.badge} \xB7 ${this.scenario.name.toUpperCase()} \u2014 24H REPORT`;
      if (res.won) {
        title.textContent = `GRID STABILIZED ${"\u2605".repeat(res.stars)}${"\u2606".repeat(3 - res.stars)}`;
        desc.textContent = `You powered 10 million residents cleanly through the dusk peak with a score of ${res.score.toLocaleString()} pts.`;
        nextBtn.style.display = "inline-flex";
        nextBtn.textContent = this.scenario.index < SCENARIOS.length - 1 ? "NEXT SCENARIO \u2192" : "REPLAY CAMPAIGN \u2192";
      } else {
        title.textContent = res.blackoutHour !== null ? "REGIONAL BLACKOUT" : "TARGET MISSED";
        desc.textContent = res.failReason ?? "Adjust generation mix and battery storage, then run the day again.";
        nextBtn.style.display = "none";
      }
      stats.innerHTML = `
      <div class="result-stat ${res.passedReliability ? "pass" : "fail"}">
        <span class="result-stat-label">Reliability</span>
        <span class="result-stat-val">${Math.round(res.minStabilityPct)}%</span>
        <span class="result-stat-sub">${res.brownoutHours} brownout hrs</span>
      </div>
      <div class="result-stat ${res.passedBudget ? "pass" : "fail"}">
        <span class="result-stat-label">LCOE Budget</span>
        <span class="result-stat-val">$${res.lcoePerKwh.toFixed(3)}</span>
        <span class="result-stat-sub">Cap $${this.scenario.budgetCapLcoe.toFixed(3)} \xB7 $${res.householdMonthlyBill}/mo</span>
      </div>
      <div class="result-stat ${res.passedCarbon ? "pass" : "fail"}">
        <span class="result-stat-label">CO\u2082 Cut</span>
        <span class="result-stat-val">${res.carbonReductionPct.toFixed(1)}%</span>
        <span class="result-stat-sub">Target ${this.scenario.carbonTargetPct}%+</span>
      </div>
    `;
      this.elResultOverlay.classList.add("visible");
      this.syncHud();
      this.syncWindowState();
    }
    pollGamepad(nowMs) {
      if (nowMs - this.lastGamepadPoll < 160) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      this.lastGamepadPoll = nowMs;
      if (pad.buttons[0]?.pressed) {
        if (this.screen === "title") this.startScenario(this.selectedTitleScenarioId);
        else if (this.screen === "playing") this.toggleRunPause();
      } else if (pad.buttons[2]?.pressed && this.screen === "playing") {
        this.triggerHydro();
      } else if (pad.buttons[3]?.pressed && this.screen === "playing") {
        this.triggerBatterySurge();
      } else if (pad.buttons[1]?.pressed && this.screen === "playing") {
        this.toggleLoadShift();
      }
    }
    stepSim(dtSec) {
      const dt = Math.max(0, Math.min(0.25, dtSec));
      this.timeSec += dt;
      if (this.screen === "title") {
        this.currentHour = (this.currentHour + dt * 1.1) % 24;
        return;
      }
      if (this.screen === "playing" && this.mode === "running") {
        const prevHourIdx = Math.floor(this.currentHour);
        const hoursPerSec = 1.35 * this.simSpeed;
        this.currentHour += dt * hoursPerSec;
        const currHourIdx = Math.min(23, Math.floor(this.currentHour));
        const snap = this.simResult.hours[currHourIdx];
        if (snap?.activeEvent && snap.activeEvent.id !== this.lastAlertEventId) {
          this.lastAlertEventId = snap.activeEvent.id;
          this.audio.play("alert", 0.65);
        }
        if (snap?.brownout && currHourIdx !== this.lastWarnHour) {
          this.lastWarnHour = currHourIdx;
          this.audio.play("warn", 0.55);
        }
        if (this.simResult.blackoutHour !== null && this.currentHour >= this.simResult.blackoutHour + 0.9) {
          this.currentHour = this.simResult.blackoutHour;
          this.finishDay();
          return;
        }
        if (this.currentHour >= 23.95) {
          this.currentHour = 23;
          this.finishDay();
          return;
        }
        if (currHourIdx !== prevHourIdx) {
          this.syncHud();
        } else {
          const mins = Math.floor((this.currentHour - Math.floor(this.currentHour)) * 60);
          this.elHudClock.textContent = `${String(currHourIdx).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
        }
      }
    }
    getStageRect() {
      const stageBox = this.elStageCol.getBoundingClientRect();
      const dockBox = this.elDispatchDock.getBoundingClientRect();
      const bannerVisible = this.elEventBanner.classList.contains("visible");
      const bannerBox = bannerVisible ? this.elEventBanner.getBoundingClientRect() : null;
      const canvasBox = this.canvas.getBoundingClientRect();
      const x = Math.max(6, stageBox.left - canvasBox.left);
      const y = Math.max(6, stageBox.top - canvasBox.top);
      const w = Math.max(120, stageBox.width);
      const bottomEdge = bannerBox && bannerBox.height > 0 ? Math.min(dockBox.top, bannerBox.top) : dockBox.top;
      const bottom = Math.max(y + 120, bottomEdge - canvasBox.top - 8);
      return { x, y, w, h: Math.max(120, bottom - y) };
    }
    onFrame = (nowMs) => {
      const dt = Math.min(0.1, (nowMs - this.lastRafMs) / 1e3);
      this.lastRafMs = nowMs;
      this.pollGamepad(nowMs);
      this.stepSim(dt);
      if (this.renderer) {
        this.renderer.render({
          timeSec: this.timeSec,
          scenario: this.scenario,
          config: this.config,
          dispatch: this.dispatch,
          sim: this.simResult,
          currentHour: this.currentHour,
          isRunning: this.mode === "running",
          stageRect: this.getStageRect()
        });
      }
      this.syncWindowState();
      this.rafId = requestAnimationFrame(this.onFrame);
    };
    syncWindowState() {
      if (!window.game) return;
      window.game.state = {
        screen: this.screen,
        mode: this.mode,
        score: this.simResult.score || this.saveData.totalScore,
        lives: Math.max(0, 3 - this.simResult.brownoutHours),
        scenarioId: this.scenario.id,
        hour: Number(this.currentHour.toFixed(2)),
        stability: Math.round(this.simResult.minStabilityPct),
        lcoe: Number(this.simResult.lcoePerKwh.toFixed(4)),
        carbonPct: Number(this.simResult.carbonReductionPct.toFixed(1)),
        blackout: this.simResult.blackoutHour !== null,
        won: this.simResult.won,
        player: { x: Math.round(this.currentHour * 40), y: Math.round(this.simResult.minStabilityPct) }
      };
    }
    registerWindowGame() {
      window.game = {
        state: {
          screen: this.screen,
          mode: this.mode,
          score: 0,
          lives: 3,
          scenarioId: this.scenario.id,
          hour: this.currentHour,
          stability: 100,
          lcoe: this.simResult.lcoePerKwh,
          carbonPct: this.simResult.carbonReductionPct,
          blackout: false,
          won: false,
          player: { x: 0, y: 100 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) this.stepSim(dt);
          this.syncHud();
          this.syncWindowState();
        },
        pause: () => {
          if (this.mode === "running") this.mode = "paused";
          this.syncHud();
          this.syncWindowState();
        },
        resume: () => {
          if (this.mode === "paused") this.mode = "running";
          this.syncHud();
          this.syncWindowState();
        },
        startScenario: (id) => this.startScenario(id),
        runDay: () => this.runDay(),
        triggerHydro: () => this.triggerHydro(),
        triggerBatterySurge: () => this.triggerBatterySurge(),
        toggleLoadShift: () => this.toggleLoadShift(),
        setResource: (key, value) => {
          const b = this.scenario.bounds[key];
          this.config[key] = Math.max(b.min, Math.min(b.max, value));
          this.recomputeSimulation();
          this.syncResourceUI();
          this.syncHud();
          this.syncWindowState();
        }
      };
      this.syncWindowState();
    }
  };
  var app = new CleanGridApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3NjZW5hcmlvcy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID1cbiAgfCAndGljaydcbiAgfCAndG9nZ2xlJ1xuICB8ICdoeWRybydcbiAgfCAnYmF0dGVyeSdcbiAgfCAnYWxlcnQnXG4gIHwgJ3dhcm4nXG4gIHwgJ3dpbidcbiAgfCAnZmFpbCc7XG5cbmV4cG9ydCBjbGFzcyBHcmlkQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjbGVhbl9ncmlkX2FyY2hpdGVjdF9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29udHJvbF9yb29tX2JnbS5tcDMnLFxuICAgICAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICAgICAgdG9nZ2xlOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2dnbGUud2F2JyxcbiAgICAgIGh5ZHJvOiAnYXNzZXRzL2F1ZGlvL3NmeF9oeWRyby53YXYnLFxuICAgICAgYmF0dGVyeTogJ2Fzc2V0cy9hdWRpby9zZnhfYmF0dGVyeS53YXYnLFxuICAgICAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FsZXJ0LndhdicsXG4gICAgICB3YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuLndhdicsXG4gICAgICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICAgICAgZmFpbDogJ2Fzc2V0cy9hdWRpby9zZnhfZmFpbC53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDcwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KHNmeDogU2Z4TmFtZSwgdm9sdW1lID0gMC42KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KHNmeCwge1xuICAgICAgdm9sdW1lLFxuICAgICAgaml0dGVyOiBzZnggPT09ICd0aWNrJyA/IDAuMDUgOiAwLjAyLFxuICAgICAgbWluR2FwTXM6IHNmeCA9PT0gJ3RpY2snID8gNDAgOiAxMjAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEFjdGl2ZURpc3BhdGNoU3RhdGUsXG4gIERheVNpbXVsYXRpb25SZXN1bHQsXG4gIEhvdXJseVNuYXBzaG90LFxuICBSZXNvdXJjZUNvbmZpZyxcbiAgU2NlbmFyaW9EZWYsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlcmVyQXNzZXRzIHtcbiAgbWFwQmc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xuICBpY29uczogUmVjb3JkPCdzb2xhcicgfCAnd2luZCcgfCAnaHlkcm8nIHwgJ251Y2xlYXInIHwgJ2NvYWwnIHwgJ2JhdHRlcnknLCBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbD47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2hhcnRSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBwbG90WDogbnVtYmVyO1xuICBwbG90WTogbnVtYmVyO1xuICBwbG90VzogbnVtYmVyO1xuICBwbG90SDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlckZyYW1lSW5wdXQge1xuICB0aW1lU2VjOiBudW1iZXI7XG4gIHNjZW5hcmlvOiBTY2VuYXJpb0RlZjtcbiAgY29uZmlnOiBSZXNvdXJjZUNvbmZpZztcbiAgZGlzcGF0Y2g6IEFjdGl2ZURpc3BhdGNoU3RhdGU7XG4gIHNpbTogRGF5U2ltdWxhdGlvblJlc3VsdDtcbiAgY3VycmVudEhvdXI6IG51bWJlcjsgLy8gMC4uMjMuOTlcbiAgaXNSdW5uaW5nOiBib29sZWFuO1xuICBzdGFnZVJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG59XG5cbmNvbnN0IENPTE9SUyA9IHtcbiAgbnVjbGVhcjogJyM4YjVjZjYnLFxuICBudWNsZWFyRmlsbDogJ3JnYmEoMTM5LCA5MiwgMjQ2LCAwLjcyKScsXG4gIGNvYWw6ICcjZWE1ODBjJyxcbiAgY29hbEZpbGw6ICdyZ2JhKDIzNCwgODgsIDEyLCAwLjYyKScsXG4gIGh5ZHJvOiAnIzJkZDRiZicsXG4gIGh5ZHJvRmlsbDogJ3JnYmEoNDUsIDIxMiwgMTkxLCAwLjcyKScsXG4gIHdpbmQ6ICcjMzhiZGY4JyxcbiAgd2luZEZpbGw6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC43MiknLFxuICBzb2xhcjogJyNmYmJmMjQnLFxuICBzb2xhckZpbGw6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC43OCknLFxuICBiYXR0ZXJ5OiAnIzRhZGU4MCcsXG4gIGJhdHRlcnlGaWxsOiAncmdiYSg3NCwgMjIyLCAxMjgsIDAuODApJyxcbiAgZGVtYW5kOiAnI2Y4ZmFmYycsXG4gIGRlZmljaXQ6ICdyZ2JhKDI0OCwgMTEzLCAxMTMsIDAuNDUpJyxcbiAgZGVmaWNpdFN0cm9rZTogJyNmODcxNzEnLFxuICBzb2M6ICcjODZlZmFjJyxcbn07XG5cbmZ1bmN0aW9uIGxvYWRJbWFnZShzcmM6IHN0cmluZyk6IFByb21pc2U8SFRNTEltYWdlRWxlbWVudCB8IG51bGw+IHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHJlc29sdmUoaW1nKTtcbiAgICBpbWcub25lcnJvciA9ICgpID0+IHJlc29sdmUobnVsbCk7XG4gICAgaW1nLnNyYyA9IHNyYztcbiAgfSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUmVuZGVyZXJBc3NldHMoKTogUHJvbWlzZTxSZW5kZXJlckFzc2V0cz4ge1xuICBjb25zdCBbbWFwQmcsIHNvbGFyLCB3aW5kLCBoeWRybywgbnVjbGVhciwgY29hbCwgYmF0dGVyeV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgbG9hZEltYWdlKCdhc3NldHMvYmFja2dyb3VuZHMvY29udHJvbF9yb29tX21hcC5wbmcnKSxcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2ljb25fc29sYXIucG5nJyksXG4gICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9pY29uX3dpbmQucG5nJyksXG4gICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9pY29uX2h5ZHJvLnBuZycpLFxuICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvaWNvbl9udWNsZWFyLnBuZycpLFxuICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvaWNvbl9jb2FsLnBuZycpLFxuICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvaWNvbl9iYXR0ZXJ5LnBuZycpLFxuICBdKTtcbiAgcmV0dXJuIHtcbiAgICBtYXBCZyxcbiAgICBpY29uczogeyBzb2xhciwgd2luZCwgaHlkcm8sIG51Y2xlYXIsIGNvYWwsIGJhdHRlcnkgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIEdyaWRSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBhc3NldHM6IFJlbmRlcmVyQXNzZXRzO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHVibGljIGxhc3RDaGFydFJlY3Q6IENoYXJ0UmVjdCA9IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCwgcGxvdFg6IDAsIHBsb3RZOiAwLCBwbG90VzogMCwgcGxvdEg6IDAgfTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBhc3NldHM6IFJlbmRlcmVyQXNzZXRzKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignMkQgY2FudmFzIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmFzc2V0cyA9IGFzc2V0cztcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgc2V0QXNzZXRzKGFzc2V0czogUmVuZGVyZXJBc3NldHMpOiB2b2lkIHtcbiAgICB0aGlzLmFzc2V0cyA9IGFzc2V0cztcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgTWF0aC5yb3VuZChyZWN0LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIE1hdGgucm91bmQocmVjdC5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgLyoqIENvbnZlcnRzIGEgY2FudmFzIGNsaWVudCBYIGNvb3JkaW5hdGUgdG8gYW4gaG91ciBpbiBbMCwgMjNdIGlmIGluc2lkZSB0aGUgY2hhcnQgcGxvdCAqL1xuICBoaXRUZXN0Q2hhcnRIb3VyKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgY29uc3QgYyA9IHRoaXMubGFzdENoYXJ0UmVjdDtcbiAgICBpZiAoYy5wbG90VyA8PSAxMCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKHggPj0gYy5wbG90WCAtIDEwICYmIHggPD0gYy5wbG90WCArIGMucGxvdFcgKyAxMCAmJiB5ID49IGMucGxvdFkgLSAxMiAmJiB5IDw9IGMucGxvdFkgKyBjLnBsb3RIICsgMjQpIHtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoeCAtIGMucGxvdFgpIC8gYy5wbG90VykpO1xuICAgICAgcmV0dXJuIHQgKiAyMztcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICByZW5kZXIoaW5wdXQ6IFJlbmRlckZyYW1lSW5wdXQpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gRnVsbC1ibGVlZCBkYXJrIGNvbnRyb2wtcm9vbSBjYXJ0b2dyYXBoaWMgYmFja2dyb3VuZFxuICAgIHRoaXMuZHJhd0JhY2tncm91bmQoY3R4LCBpbnB1dC50aW1lU2VjKTtcblxuICAgIGNvbnN0IHsgc3RhZ2VSZWN0IH0gPSBpbnB1dDtcbiAgICBpZiAoc3RhZ2VSZWN0LncgPiA4MCAmJiBzdGFnZVJlY3QuaCA+IDgwKSB7XG4gICAgICAvLyBTcGxpdCBzdGFnZSB2ZXJ0aWNhbGx5IGludG8gUG93ZXItRmxvdyBUb3BvbG9neSBzdHJpcCAodG9wKSBhbmQgMjRoIExvYWQgQ3VydmUgY2hhcnQgKGJvdHRvbSlcbiAgICAgIGNvbnN0IGNvbXBhY3QgPSBzdGFnZVJlY3QuaCA8IDMxMDtcbiAgICAgIGNvbnN0IHRvcG9IID0gY29tcGFjdCA/IE1hdGgubWF4KDY2LCBNYXRoLnJvdW5kKHN0YWdlUmVjdC5oICogMC4yNykpIDogTWF0aC5taW4oMTM4LCBNYXRoLnJvdW5kKHN0YWdlUmVjdC5oICogMC4yNikpO1xuICAgICAgY29uc3QgZ2FwID0gY29tcGFjdCA/IDYgOiAxMDtcblxuICAgICAgY29uc3QgdG9wb1JlY3QgPSB7XG4gICAgICAgIHg6IHN0YWdlUmVjdC54LFxuICAgICAgICB5OiBzdGFnZVJlY3QueSxcbiAgICAgICAgdzogc3RhZ2VSZWN0LncsXG4gICAgICAgIGg6IHRvcG9ILFxuICAgICAgfTtcbiAgICAgIGNvbnN0IGNoYXJ0Qm94ID0ge1xuICAgICAgICB4OiBzdGFnZVJlY3QueCxcbiAgICAgICAgeTogc3RhZ2VSZWN0LnkgKyB0b3BvSCArIGdhcCxcbiAgICAgICAgdzogc3RhZ2VSZWN0LncsXG4gICAgICAgIGg6IE1hdGgubWF4KDExMCwgc3RhZ2VSZWN0LmggLSB0b3BvSCAtIGdhcCksXG4gICAgICB9O1xuXG4gICAgICBjb25zdCBob3VySWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMjMsIE1hdGguZmxvb3IoaW5wdXQuY3VycmVudEhvdXIpKSk7XG4gICAgICBjb25zdCBzbmFwID0gaW5wdXQuc2ltLmhvdXJzW2hvdXJJZHhdID8/IGlucHV0LnNpbS5ob3Vyc1swXTtcblxuICAgICAgdGhpcy5kcmF3VG9wb2xvZ3lTdHJpcChjdHgsIHRvcG9SZWN0LCBzbmFwLCBpbnB1dCk7XG4gICAgICB0aGlzLmRyYXdMb2FkQ3VydmVDaGFydChjdHgsIGNoYXJ0Qm94LCBzbmFwLCBpbnB1dCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tncm91bmQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHRpbWVTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MGYxZCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGNvbnN0IGJnID0gdGhpcy5hc3NldHMubWFwQmc7XG4gICAgaWYgKGJnICYmIGJnLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIC8vIENvdmVyLWZpdCBtYXAgYmFja2Ryb3BcbiAgICAgIGNvbnN0IGltZ1JhdGlvID0gYmcubmF0dXJhbFdpZHRoIC8gYmcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHRoaXMud2lkdGggLyB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBkcmF3VyA9IHRoaXMud2lkdGg7XG4gICAgICBsZXQgZHJhd0ggPSB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBkcmF3WCA9IDA7XG4gICAgICBsZXQgZHJhd1kgPSAwO1xuICAgICAgaWYgKHZpZXdSYXRpbyA+IGltZ1JhdGlvKSB7XG4gICAgICAgIGRyYXdIID0gdGhpcy53aWR0aCAvIGltZ1JhdGlvO1xuICAgICAgICBkcmF3WSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdSYXRpbztcbiAgICAgICAgZHJhd1ggPSAodGhpcy53aWR0aCAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjUyO1xuICAgICAgY3R4LmRyYXdJbWFnZShiZywgZHJhd1gsIGRyYXdZLCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY29udHJvbC1yb29tIHZpZ25ldHRlXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjQyLFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ4LFxuICAgICAgdGhpcy53aWR0aCAqIDAuMTIsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICB0aGlzLndpZHRoICogMC43OCxcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDYsIDE1LCAyOSwgMC4xNSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzLCA4LCAxNywgMC43OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIHJhZGFyIHN3ZWVwIGxpbmVcbiAgICBjb25zdCBzd2VlcFggPSAoKHRpbWVTZWMgKiAzOCkgJSAodGhpcy53aWR0aCArIDI0MCkpIC0gMTIwO1xuICAgIGNvbnN0IHN3ZWVwR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzd2VlcFggLSA4MCwgMCwgc3dlZXBYICsgMjAsIDApO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMC44NSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA0NSknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3dlZXBHcmFkO1xuICAgIGN0eC5maWxsUmVjdChzd2VlcFggLSA4MCwgMCwgMTAwLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUb3BvbG9neVN0cmlwKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0sXG4gICAgc25hcDogSG91cmx5U25hcHNob3QsXG4gICAgaW5wdXQ6IFJlbmRlckZyYW1lSW5wdXQsXG4gICk6IHZvaWQge1xuICAgIC8vIEZyb3N0ZWQgY2FyZCBjb250YWluZXJcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCwgMTApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg4LCAxOSwgMzYsIDAuNzYpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuYXAuYnJvd25vdXQgPyAncmdiYSgyNDgsIDExMywgMTEzLCAwLjY1KScgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBjb21wYWN0ID0gcmVjdC5oIDwgOTA7XG4gICAgY29uc3Qgbm9kZXM6IEFycmF5PHtcbiAgICAgIGtleTogJ3NvbGFyJyB8ICd3aW5kJyB8ICdoeWRybycgfCAnbnVjbGVhcicgfCAnY29hbCcgfCAnYmF0dGVyeSc7XG4gICAgICBsYWJlbDogc3RyaW5nO1xuICAgICAgbXc6IG51bWJlcjtcbiAgICAgIGNhcDogbnVtYmVyO1xuICAgICAgY29sb3I6IHN0cmluZztcbiAgICAgIGV4dHJhPzogc3RyaW5nO1xuICAgIH0+ID0gW1xuICAgICAgeyBrZXk6ICdzb2xhcicsIGxhYmVsOiAnU09MQVInLCBtdzogc25hcC5zb2xhck1XLCBjYXA6IGlucHV0LmNvbmZpZy5zb2xhciwgY29sb3I6IENPTE9SUy5zb2xhciB9LFxuICAgICAgeyBrZXk6ICd3aW5kJywgbGFiZWw6ICdXSU5EJywgbXc6IHNuYXAud2luZE1XLCBjYXA6IGlucHV0LmNvbmZpZy53aW5kLCBjb2xvcjogQ09MT1JTLndpbmQgfSxcbiAgICAgIHtcbiAgICAgICAga2V5OiAnaHlkcm8nLFxuICAgICAgICBsYWJlbDogJ0hZRFJPJyxcbiAgICAgICAgbXc6IHNuYXAuaHlkcm9NVyArIHNuYXAuZW1lcmdlbmN5SHlkcm9NVyxcbiAgICAgICAgY2FwOiBpbnB1dC5jb25maWcuaHlkcm8gKyAoc25hcC5lbWVyZ2VuY3lIeWRyb01XID4gMCA/IDE4MDAgOiAwKSxcbiAgICAgICAgY29sb3I6IENPTE9SUy5oeWRybyxcbiAgICAgICAgZXh0cmE6IHNuYXAuZW1lcmdlbmN5SHlkcm9NVyA+IDAgPyAnU1VSR0UnIDogdW5kZWZpbmVkLFxuICAgICAgfSxcbiAgICAgIHsga2V5OiAnbnVjbGVhcicsIGxhYmVsOiAnTlVDTEVBUicsIG13OiBzbmFwLm51Y2xlYXJNVywgY2FwOiBpbnB1dC5jb25maWcubnVjbGVhciwgY29sb3I6IENPTE9SUy5udWNsZWFyIH0sXG4gICAgICB7IGtleTogJ2NvYWwnLCBsYWJlbDogJ0NPQUwnLCBtdzogc25hcC5jb2FsTVcsIGNhcDogaW5wdXQuY29uZmlnLmNvYWwsIGNvbG9yOiBDT0xPUlMuY29hbCB9LFxuICAgICAge1xuICAgICAgICBrZXk6ICdiYXR0ZXJ5JyxcbiAgICAgICAgbGFiZWw6ICdCQVRURVJZJyxcbiAgICAgICAgbXc6IHNuYXAuYmF0dGVyeURpc2NoYXJnZU1XID4gMCA/IHNuYXAuYmF0dGVyeURpc2NoYXJnZU1XIDogLXNuYXAuYmF0dGVyeUNoYXJnZU1XLFxuICAgICAgICBjYXA6IGlucHV0LmNvbmZpZy5iYXR0ZXJ5TVdoLFxuICAgICAgICBjb2xvcjogQ09MT1JTLmJhdHRlcnksXG4gICAgICAgIGV4dHJhOiBgJHtNYXRoLnJvdW5kKHNuYXAuYmF0dGVyeVNvY1BjdCl9JWAsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICAvLyBSZXNlcnZlIHJpZ2h0IHNsb3QgZm9yIHRoZSAxME0gTUVUUk8gR1JJRCBIVUJcbiAgICBjb25zdCB0b3RhbFNsb3RzID0gbm9kZXMubGVuZ3RoICsgMTtcbiAgICBjb25zdCBzbG90VyA9IHJlY3QudyAvIHRvdGFsU2xvdHM7XG4gICAgY29uc3QgaHViWCA9IHJlY3QueCArIHNsb3RXICogKHRvdGFsU2xvdHMgLSAwLjUpO1xuICAgIGNvbnN0IGh1YlkgPSByZWN0LnkgKyByZWN0LmggKiAwLjU7XG4gICAgY29uc3QgYnVzWSA9IHJlY3QueSArIHJlY3QuaCAqIDAuNTI7XG5cbiAgICAvLyBEcmF3IGdsb3dpbmcgc2hhcmVkIHRyYW5zbWlzc2lvbiBidXMgbGluZSBjb25uZWN0aW5nIHN0YXRpb25zIHRvIE1ldHJvIEh1YlxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc25hcC5icm93bm91dCA/ICdyZ2JhKDI0OCwgMTEzLCAxMTMsIDAuNDUpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHJlY3QueCArIHNsb3RXICogMC41LCBidXNZKTtcbiAgICBjdHgubGluZVRvKGh1YlggLSAyNCwgYnVzWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQW5pbWF0ZWQgcG93ZXIgcHVsc2VzIHRyYXZlbGluZyBhbG9uZyB0aGUgYnVzIHRvd2FyZCB0aGUgTWV0cm8gSHViXG4gICAgY29uc3QgcHVsc2VDb3VudCA9IDY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdWxzZUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSAoKGlucHV0LnRpbWVTZWMgKiAoaW5wdXQuaXNSdW5uaW5nID8gMC41NSA6IDAuMjIpICsgaSAvIHB1bHNlQ291bnQpICUgMSk7XG4gICAgICBjb25zdCBweCA9IHJlY3QueCArIHNsb3RXICogMC41ICsgcCAqIChodWJYIC0gMjQgLSAocmVjdC54ICsgc2xvdFcgKiAwLjUpKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIGJ1c1ksIDIuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNuYXAuYnJvd25vdXQgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBzbmFwLmJyb3dub3V0ID8gJyNmODcxNzEnIDogJyMzOGJkZjgnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGNvbnN0IGljb25TaXplID0gY29tcGFjdCA/IE1hdGgubWluKDM0LCByZWN0LmggLSAyOCkgOiBNYXRoLm1pbig1NCwgcmVjdC5oIC0gNDYpO1xuXG4gICAgbm9kZXMuZm9yRWFjaCgobiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjeCA9IHJlY3QueCArIHNsb3RXICogKGlkeCArIDAuNSk7XG4gICAgICBjb25zdCBjeSA9IHJlY3QueSArIChjb21wYWN0ID8gcmVjdC5oICogMC40MCA6IHJlY3QuaCAqIDAuNDIpO1xuICAgICAgY29uc3QgYWN0aXZlUmF0aW8gPSBuLmtleSA9PT0gJ2JhdHRlcnknXG4gICAgICAgID8gTWF0aC5taW4oMSwgTWF0aC5hYnMobi5tdykgLyBNYXRoLm1heCg0MDAsIG4uY2FwICogMC4zNSkpXG4gICAgICAgIDogbi5jYXAgPiAwID8gTWF0aC5taW4oMSwgbi5tdyAvIG4uY2FwKSA6IDA7XG5cbiAgICAgIC8vIFN1YnRsZSBhbmltYXRlZCBnbG93IGhhbG8gYmVuZWF0aCBlYWNoIHN0YXRpb25cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNzggKyAwLjIyICogTWF0aC5zaW4oaW5wdXQudGltZVNlYyAqICgyLjUgKyBhY3RpdmVSYXRpbyAqIDQpICsgaWR4KTtcbiAgICAgIGNvbnN0IGhhbG9SID0gaWNvblNpemUgKiAoMC40OCArIGFjdGl2ZVJhdGlvICogMC4yMiAqIHB1bHNlKTtcbiAgICAgIGNvbnN0IGhhbG8gPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCAyLCBjeCwgY3ksIGhhbG9SKTtcbiAgICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAsIG4ubXcgIT09IDAgPyBgJHtuLmNvbG9yfTU1YCA6ICdyZ2JhKDEwMCwxMTYsMTM5LDAuMTIpJyk7XG4gICAgICBoYWxvLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhhbG87XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgaGFsb1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIHdpbmQgcm90b3IgcmluZyBvciBoeWRybyBzdXJnZSByaW5nXG4gICAgICBpZiAobi5rZXkgPT09ICd3aW5kJyAmJiBuLm13ID4gMTAwKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjb25zdCBhbmcgPSBpbnB1dC50aW1lU2VjICogKDIuMiArIGFjdGl2ZVJhdGlvICogNSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhjeCwgY3kgLSBpY29uU2l6ZSAqIDAuMSwgaWNvblNpemUgKiAwLjQyLCBhbmcsIGFuZyArIDEuMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSBpZiAobi5rZXkgPT09ICdoeWRybycgJiYgc25hcC5lbWVyZ2VuY3lIeWRyb01XID4gMCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJkZDRiZic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICAgIGNvbnN0IHIgPSBpY29uU2l6ZSAqICgwLjQ0ICsgMC4xNCAqICgoaW5wdXQudGltZVNlYyAqIDIpICUgMSkpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3gsIGN5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSBpZiAobi5rZXkgPT09ICdiYXR0ZXJ5JyAmJiBuLmNhcCA+IDApIHtcbiAgICAgICAgLy8gTWluaSBiYXR0ZXJ5IFNvQyBhcmMgcmluZ1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsMjU1LDI1NSwwLjEyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhjeCwgY3ksIGljb25TaXplICogMC41MiwgLU1hdGguUEkgKiAwLjUsIE1hdGguUEkgKiAxLjUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc25hcC5iYXR0ZXJ5RGlzY2hhcmdlTVcgPiAwID8gJyM0YWRlODAnIDogJyMzOGJkZjgnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoXG4gICAgICAgICAgY3gsXG4gICAgICAgICAgY3ksXG4gICAgICAgICAgaWNvblNpemUgKiAwLjUyLFxuICAgICAgICAgIC1NYXRoLlBJICogMC41LFxuICAgICAgICAgIC1NYXRoLlBJICogMC41ICsgKE1hdGguUEkgKiAyKSAqIChzbmFwLmJhdHRlcnlTb2NQY3QgLyAxMDApLFxuICAgICAgICApO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgY3Jpc3AgaXNvbWV0cmljIHJhc3RlciBpY29uXG4gICAgICBjb25zdCBpbWcgPSB0aGlzLmFzc2V0cy5pY29uc1tuLmtleV07XG4gICAgICBpZiAoaW1nICYmIGltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IG4uY2FwID4gMCB8fCBuLm13ID4gMCA/IDEuMCA6IDAuMzU7XG4gICAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBjeCAtIGljb25TaXplICogMC41LCBjeSAtIGljb25TaXplICogMC41LCBpY29uU2l6ZSwgaWNvblNpemUpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gTGFiZWwgKyBMaXZlIE1XIHJlYWRvdXRcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScgOiAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjb25zdCBtd1RleHQgPSBuLmtleSA9PT0gJ2JhdHRlcnknXG4gICAgICAgID8gKG4ubXcgPiA1ID8gYCskeyhuLm13IC8gMTAwMCkudG9GaXhlZCgxKX1HV2AgOiBuLm13IDwgLTUgPyBgJHsobi5tdyAvIDEwMDApLnRvRml4ZWQoMSl9R1dgIDogYCR7TWF0aC5yb3VuZChzbmFwLmJhdHRlcnlTb2NQY3QpfSVgKVxuICAgICAgICA6IGAkeyhuLm13IC8gMTAwMCkudG9GaXhlZCgxKX1HV2A7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbi5tdyAhPT0gMCA/IG4uY29sb3IgOiAnIzY0NzQ4Yic7XG4gICAgICBjdHguZmlsbFRleHQobXdUZXh0LCBjeCwgcmVjdC55ICsgcmVjdC5oIC0gKGNvbXBhY3QgPyAyMiA6IDI4KSk7XG5cbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgOXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICAgIGN0eC5maWxsVGV4dChuLmV4dHJhID8gYCR7bi5sYWJlbH0gJHtuLmV4dHJhfWAgOiBuLmxhYmVsLCBjeCwgcmVjdC55ICsgcmVjdC5oIC0gKGNvbXBhY3QgPyAxMSA6IDE0KSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gTWV0cm8gR3JpZCBIdWIgbm9kZSAoMTBNIFJlc2lkZW50cylcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGh1YlIgPSBjb21wYWN0ID8gMjAgOiAyODtcbiAgICBjb25zdCBodWJQdWxzZSA9IDAuODUgKyAwLjE1ICogTWF0aC5zaW4oaW5wdXQudGltZVNlYyAqIChzbmFwLmJyb3dub3V0ID8gMTAgOiAyLjYpKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhodWJYLCBodWJZIC0gKGNvbXBhY3QgPyA0IDogNiksIGh1YlIgKiBodWJQdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzbmFwLmJyb3dub3V0ID8gJ3JnYmEoMjQ4LCAxMTMsIDExMywgMC4yMiknIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE2KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuYXAuYnJvd25vdXQgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gc25hcC5icm93bm91dCA/ICcjZjg3MTcxJyA6ICcjMzhiZGY4JztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyA6ICc3MDAgMTJweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5maWxsVGV4dChgJHsoc25hcC5kZW1hbmRNVyAvIDEwMDApLnRvRml4ZWQoMSl9YCwgaHViWCwgaHViWSAtIChjb21wYWN0ID8gOCA6IDExKSk7XG4gICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCA4cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicgOiAnNzAwIDlweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gc25hcC5icm93bm91dCA/ICcjZmNhNWE1JyA6ICcjN2RkM2ZjJztcbiAgICBjdHguZmlsbFRleHQoJ0dXIExPQUQnLCBodWJYLCBodWJZICsgKGNvbXBhY3QgPyAzIDogMykpO1xuXG4gICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCA5cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicgOiAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNuYXAuYnJvd25vdXQgPyAnI2Y4NzE3MScgOiAnI2UyZThmMCc7XG4gICAgY3R4LmZpbGxUZXh0KHNuYXAuYnJvd25vdXQgPyAnQlJPV05PVVQhJyA6ICdNRVRSTyAxME0nLCBodWJYLCByZWN0LnkgKyByZWN0LmggLSAoY29tcGFjdCA/IDExIDogMTQpKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TG9hZEN1cnZlQ2hhcnQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgYm94OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9LFxuICAgIGFjdGl2ZVNuYXA6IEhvdXJseVNuYXBzaG90LFxuICAgIGlucHV0OiBSZW5kZXJGcmFtZUlucHV0LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gYm94LmggPCAyMjA7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBib3gueCwgYm94LnksIGJveC53LCBib3guaCwgMTApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxNywgMzMsIDAuODQpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IHBhZEwgPSBjb21wYWN0ID8gNDIgOiA1MjtcbiAgICBjb25zdCBwYWRSID0gY29tcGFjdCA/IDM0IDogNDQ7XG4gICAgY29uc3QgcGFkVCA9IGNvbXBhY3QgPyAyNCA6IDMyO1xuICAgIGNvbnN0IHBhZEIgPSBjb21wYWN0ID8gMjQgOiAzMDtcbiAgICBjb25zdCBwbG90WCA9IGJveC54ICsgcGFkTDtcbiAgICBjb25zdCBwbG90WSA9IGJveC55ICsgcGFkVDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDgwLCBib3gudyAtIHBhZEwgLSBwYWRSKTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDYwLCBib3guaCAtIHBhZFQgLSBwYWRCKTtcblxuICAgIHRoaXMubGFzdENoYXJ0UmVjdCA9IHsgeDogYm94LngsIHk6IGJveC55LCB3OiBib3gudywgaDogYm94LmgsIHBsb3RYLCBwbG90WSwgcGxvdFcsIHBsb3RIIH07XG5cbiAgICBjb25zdCBob3VycyA9IGlucHV0LnNpbS5ob3VycztcbiAgICBsZXQgbWF4VmFsID0gaW5wdXQuc2NlbmFyaW8ucGVha0RlbWFuZE1XICogMS4yNDtcbiAgICBmb3IgKGNvbnN0IGggb2YgaG91cnMpIHtcbiAgICAgIG1heFZhbCA9IE1hdGgubWF4KG1heFZhbCwgaC5kZW1hbmRNVyAqIDEuMTUsIChoLnRvdGFsU3VwcGx5TVcgKyBoLmJhdHRlcnlDaGFyZ2VNVykgKiAxLjA4KTtcbiAgICB9XG4gICAgLy8gUm91bmQgbWF4VmFsIHVwIHRvIGNsZWFuIDIsMDAwIE1XIHN0ZXBcbiAgICBjb25zdCB5TWF4ID0gTWF0aC5jZWlsKG1heFZhbCAvIDIwMDApICogMjAwMDtcblxuICAgIGNvbnN0IHhGb3JIb3VyID0gKGhyOiBudW1iZXIpID0+IHBsb3RYICsgKGhyIC8gMjMpICogcGxvdFc7XG4gICAgY29uc3QgeUZvck1XID0gKG13OiBudW1iZXIpID0+IHBsb3RZICsgcGxvdEggLSAoTWF0aC5tYXgoMCwgTWF0aC5taW4oeU1heCwgbXcpKSAvIHlNYXgpICogcGxvdEg7XG4gICAgY29uc3QgeUZvclBjdCA9IChwY3Q6IG51bWJlcikgPT4gcGxvdFkgKyBwbG90SCAtIChNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHBjdCkpIC8gMTAwKSAqIHBsb3RIO1xuXG4gICAgLy8gSGVhZGVyIHRpdGxlICsgY29tcGFjdCBsZWdlbmRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGNvbnN0IGNoYXJ0VGl0bGUgPSBib3gudyA8IDY4MCA/ICcyNEggTE9BRCBDVVJWRScgOiAnMjQtSE9VUiBTVEFDS0VEIExPQUQgQ1VSVkUgKFNDUlVCIE9SIFBMQVkpJztcbiAgICBjdHguZmlsbFRleHQoY2hhcnRUaXRsZSwgcGxvdFgsIGJveC55ICsgcGFkVCAqIDAuNSk7XG5cbiAgICBpZiAoYm94LncgPj0gNDYwKSB7XG4gICAgICBjb25zdCBsZWdlbmRJdGVtcyA9IFtcbiAgICAgICAgeyBsYWJlbDogJ051Y2xlYXInLCBjb2xvcjogQ09MT1JTLm51Y2xlYXIgfSxcbiAgICAgICAgeyBsYWJlbDogJ0NvYWwnLCBjb2xvcjogQ09MT1JTLmNvYWwgfSxcbiAgICAgICAgeyBsYWJlbDogJ0h5ZHJvJywgY29sb3I6IENPTE9SUy5oeWRybyB9LFxuICAgICAgICB7IGxhYmVsOiAnV2luZCcsIGNvbG9yOiBDT0xPUlMud2luZCB9LFxuICAgICAgICB7IGxhYmVsOiAnU29sYXInLCBjb2xvcjogQ09MT1JTLnNvbGFyIH0sXG4gICAgICAgIHsgbGFiZWw6ICdCYXR0JywgY29sb3I6IENPTE9SUy5iYXR0ZXJ5IH0sXG4gICAgICBdO1xuICAgICAgbGV0IGx4ID0gYm94LnggKyBib3gudyAtIHBhZFI7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgOXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgZm9yIChsZXQgaSA9IGxlZ2VuZEl0ZW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgIGNvbnN0IGl0ID0gbGVnZW5kSXRlbXNbaV07XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChpdC5sYWJlbCwgbHgsIGJveC55ICsgcGFkVCAqIDAuNSk7XG4gICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGl0LmxhYmVsKS53aWR0aDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGl0LmNvbG9yO1xuICAgICAgICBjdHguZmlsbFJlY3QobHggLSB0dyAtIDEwLCBib3gueSArIHBhZFQgKiAwLjUgLSAzLjUsIDcsIDcpO1xuICAgICAgICBseCAtPSB0dyArIChjb21wYWN0ID8gMTYgOiAyMCk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBEdXNrIFBlYWsgc2hhZGluZyBiYW5kICgxNzowMCAtIDIxOjAwKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZHVza1gxID0geEZvckhvdXIoMTcpO1xuICAgIGNvbnN0IGR1c2tYMiA9IHhGb3JIb3VyKDIxKTtcbiAgICBjb25zdCBkdXNrR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChkdXNrWDEsIHBsb3RZLCBkdXNrWDEsIHBsb3RZICsgcGxvdEgpO1xuICAgIGR1c2tHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTEsIDE0NiwgNjAsIDAuMTYpJyk7XG4gICAgZHVza0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC4wMyknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZHVza0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KGR1c2tYMSwgcGxvdFksIGR1c2tYMiAtIGR1c2tYMSwgcGxvdEgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjcyKSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnRFVTSyBQRUFLJywgKGR1c2tYMSArIGR1c2tYMikgKiAwLjUsIHBsb3RZICsgMTEpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBHcmlkbGluZXMgKFkgYXhpcyBHVyArIFggYXhpcyBob3VycylcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCB5VGlja3MgPSA0O1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Yic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHlUaWNrczsgaSsrKSB7XG4gICAgICBjb25zdCBtdyA9ICh5TWF4IC8geVRpY2tzKSAqIGk7XG4gICAgICBjb25zdCB5ID0geUZvck1XKG13KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGxvdFgsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhwbG90WCArIHBsb3RXLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsVGV4dChgJHsobXcgLyAxMDAwKS50b0ZpeGVkKDApfUdgLCBwbG90WCAtIDYsIHkpO1xuICAgIH1cblxuICAgIC8vIFJpZ2h0IFkgYXhpczogQmF0dGVyeSBTb0MgJVxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEzNCwgMjM5LCAxNzIsIDAuNjUpJztcbiAgICBjdHguZmlsbFRleHQoJzEwMCUnLCBwbG90WCArIHBsb3RXICsgNSwgcGxvdFkgKyAyKTtcbiAgICBjdHguZmlsbFRleHQoJzUwJScsIHBsb3RYICsgcGxvdFcgKyA1LCBwbG90WSArIHBsb3RIICogMC41KTtcbiAgICBjdHguZmlsbFRleHQoJzAlJywgcGxvdFggKyBwbG90VyArIDUsIHBsb3RZICsgcGxvdEggLSAyKTtcblxuICAgIC8vIFggYXhpcyBsYWJlbHMgZXZlcnkgMyBob3Vyc1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjN2M5M2IwJztcbiAgICBmb3IgKGxldCBoID0gMDsgaCA8PSAyMzsgaCArPSAzKSB7XG4gICAgICBjb25zdCB4ID0geEZvckhvdXIoaCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHBsb3RZKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgcGxvdFkgKyBwbG90SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFRleHQoYCR7U3RyaW5nKGgpLnBhZFN0YXJ0KDIsICcwJyl9OjAwYCwgeCwgcGxvdFkgKyBwbG90SCArIDYpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ29tcHV0ZSBzdGFja2VkIGdlbmVyYXRpb24gbGF5ZXJzIHBlciBob3VyXG4gICAgY29uc3QgbGF5ZXJzOiBBcnJheTx7IGtleTogc3RyaW5nOyBmaWxsOiBzdHJpbmc7IHN0cm9rZTogc3RyaW5nOyB2YWxzOiBudW1iZXJbXSB9PiA9IFtcbiAgICAgIHsga2V5OiAnbnVjbGVhcicsIGZpbGw6IENPTE9SUy5udWNsZWFyRmlsbCwgc3Ryb2tlOiBDT0xPUlMubnVjbGVhciwgdmFsczogaG91cnMubWFwKChoKSA9PiBoLm51Y2xlYXJNVykgfSxcbiAgICAgIHsga2V5OiAnY29hbCcsIGZpbGw6IENPTE9SUy5jb2FsRmlsbCwgc3Ryb2tlOiBDT0xPUlMuY29hbCwgdmFsczogaG91cnMubWFwKChoKSA9PiBoLmNvYWxNVykgfSxcbiAgICAgIHsga2V5OiAnaHlkcm8nLCBmaWxsOiBDT0xPUlMuaHlkcm9GaWxsLCBzdHJva2U6IENPTE9SUy5oeWRybywgdmFsczogaG91cnMubWFwKChoKSA9PiBoLmh5ZHJvTVcgKyBoLmVtZXJnZW5jeUh5ZHJvTVcpIH0sXG4gICAgICB7IGtleTogJ3dpbmQnLCBmaWxsOiBDT0xPUlMud2luZEZpbGwsIHN0cm9rZTogQ09MT1JTLndpbmQsIHZhbHM6IGhvdXJzLm1hcCgoaCkgPT4gaC53aW5kTVcpIH0sXG4gICAgICB7IGtleTogJ3NvbGFyJywgZmlsbDogQ09MT1JTLnNvbGFyRmlsbCwgc3Ryb2tlOiBDT0xPUlMuc29sYXIsIHZhbHM6IGhvdXJzLm1hcCgoaCkgPT4gaC5zb2xhck1XKSB9LFxuICAgICAgeyBrZXk6ICdiYXR0ZXJ5JywgZmlsbDogQ09MT1JTLmJhdHRlcnlGaWxsLCBzdHJva2U6IENPTE9SUy5iYXR0ZXJ5LCB2YWxzOiBob3Vycy5tYXAoKGgpID0+IGguYmF0dGVyeURpc2NoYXJnZU1XKSB9LFxuICAgIF07XG5cbiAgICBjb25zdCBjdW1QcmV2ID0gbmV3IEFycmF5KDI0KS5maWxsKDApO1xuICAgIGNvbnN0IGN1bUN1cnIgPSBuZXcgQXJyYXkoMjQpLmZpbGwoMCk7XG5cbiAgICBmb3IgKGNvbnN0IGxheWVyIG9mIGxheWVycykge1xuICAgICAgbGV0IGhhc0FueSA9IGZhbHNlO1xuICAgICAgZm9yIChsZXQgaCA9IDA7IGggPCAyNDsgaCsrKSB7XG4gICAgICAgIGN1bUN1cnJbaF0gPSBjdW1QcmV2W2hdICsgbGF5ZXIudmFsc1toXTtcbiAgICAgICAgaWYgKGxheWVyLnZhbHNbaF0gPiAxKSBoYXNBbnkgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAoaGFzQW55KSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgZm9yIChsZXQgaCA9IDA7IGggPCAyNDsgaCsrKSB7XG4gICAgICAgICAgY29uc3QgeCA9IHhGb3JIb3VyKGgpO1xuICAgICAgICAgIGNvbnN0IHkgPSB5Rm9yTVcoY3VtQ3VycltoXSk7XG4gICAgICAgICAgaWYgKGggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAobGV0IGggPSAyMzsgaCA+PSAwOyBoLS0pIHtcbiAgICAgICAgICBjdHgubGluZVRvKHhGb3JIb3VyKGgpLCB5Rm9yTVcoY3VtUHJldltoXSkpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGxheWVyLmZpbGw7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgLy8gQ3Jpc3AgbHVtaW5vdXMgdG9wIGVkZ2VcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCBoID0gMDsgaCA8IDI0OyBoKyspIHtcbiAgICAgICAgICBjb25zdCB4ID0geEZvckhvdXIoaCk7XG4gICAgICAgICAgY29uc3QgeSA9IHlGb3JNVyhjdW1DdXJyW2hdKTtcbiAgICAgICAgICBpZiAoaCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbGF5ZXIuc3Ryb2tlO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICBmb3IgKGxldCBoID0gMDsgaCA8IDI0OyBoKyspIGN1bVByZXZbaF0gPSBjdW1DdXJyW2hdO1xuICAgIH1cblxuICAgIC8vIEhpZ2hsaWdodCBjcmltc29uIERlZmljaXQgLyBCcm93bm91dCB6b25lcyB3aGVyZSB0b3RhbFN1cHBseSA8IGRlbWFuZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgaCA9IDA7IGggPCAyMzsgaCsrKSB7XG4gICAgICBjb25zdCBhID0gaG91cnNbaF07XG4gICAgICBjb25zdCBiID0gaG91cnNbaCArIDFdO1xuICAgICAgaWYgKGEuZGVmaWNpdE1XID4gMzAgfHwgYi5kZWZpY2l0TVcgPiAzMCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oeEZvckhvdXIoaCksIHlGb3JNVyhhLmRlbWFuZE1XKSk7XG4gICAgICAgIGN0eC5saW5lVG8oeEZvckhvdXIoaCArIDEpLCB5Rm9yTVcoYi5kZW1hbmRNVykpO1xuICAgICAgICBjdHgubGluZVRvKHhGb3JIb3VyKGggKyAxKSwgeUZvck1XKGIudG90YWxTdXBwbHlNVykpO1xuICAgICAgICBjdHgubGluZVRvKHhGb3JIb3VyKGgpLCB5Rm9yTVcoYS50b3RhbFN1cHBseU1XKSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SUy5kZWZpY2l0O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQmF0dGVyeSBTdGF0ZSBvZiBDaGFyZ2UgKCUpIGRhc2hlZCBuZW9uIGN1cnZlXG4gICAgaWYgKGlucHV0LmNvbmZpZy5iYXR0ZXJ5TVdoID4gMCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLnNvYztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaCA9IDA7IGggPCAyNDsgaCsrKSB7XG4gICAgICAgIGNvbnN0IHggPSB4Rm9ySG91cihoKTtcbiAgICAgICAgY29uc3QgeSA9IHlGb3JQY3QoaG91cnNbaF0uYmF0dGVyeVNvY1BjdCk7XG4gICAgICAgIGlmIChoID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgUmVnaW9uYWwgRGVtYW5kIEN1cnZlIChib2xkIHdoaXRlIGxpbmUpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZGVtYW5kO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMjI0LCAyNDIsIDI1NCwgMC44KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBoID0gMDsgaCA8IDI0OyBoKyspIHtcbiAgICAgIGNvbnN0IHggPSB4Rm9ySG91cihoKTtcbiAgICAgIGNvbnN0IHkgPSB5Rm9yTVcoaG91cnNbaF0uZGVtYW5kTVcpO1xuICAgICAgaWYgKGggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gU2NlbmFyaW8gR3JpZCBFdmVudCBtYXJrZXJzIGFsb25nIHRvcCBvZiBwbG90XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IGV2IG9mIGlucHV0LnNjZW5hcmlvLmV2ZW50cykge1xuICAgICAgY29uc3QgZXggPSB4Rm9ySG91cihldi5zdGFydEhvdXIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZXgsIHBsb3RZICsgMik7XG4gICAgICBjdHgubGluZVRvKGV4ICsgNSwgcGxvdFkgKyA4KTtcbiAgICAgIGN0eC5saW5lVG8oZXgsIHBsb3RZICsgMTQpO1xuICAgICAgY3R4LmxpbmVUbyhleCAtIDUsIHBsb3RZICsgOCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSW50ZXJhY3RpdmUgUGxheWhlYWQgY3Vyc29yIGxpbmUgKyBmbG9hdGluZyB0ZWxlbWV0cnkgcmVhZG91dFxuICAgIGNvbnN0IHB4ID0geEZvckhvdXIoTWF0aC5tYXgoMCwgTWF0aC5taW4oMjMsIGlucHV0LmN1cnJlbnRIb3VyKSkpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWN0aXZlU25hcC5icm93bm91dCA/ICcjZjg3MTcxJyA6ICcjMzhiZGY4JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBhY3RpdmVTbmFwLmJyb3dub3V0ID8gJyNmODcxNzEnIDogJyMzOGJkZjgnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHgsIHBsb3RZKTtcbiAgICBjdHgubGluZVRvKHB4LCBwbG90WSArIHBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gUGxheWhlYWQgZGVtYW5kIGRvdFxuICAgIGNvbnN0IGR5ID0geUZvck1XKGFjdGl2ZVNuYXAuZGVtYW5kTVcpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHB4LCBkeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjdGl2ZVNuYXAuYnJvd25vdXQgPyAnI2VmNDQ0NCcgOiAnIzBlYTVlOSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgY29tcGFjdCB0ZWxlbWV0cnkgYm94IChhdXRvLWZsaXBzIGxlZnQvcmlnaHQgc28gaXQgbmV2ZXIgY2xpcHMpXG4gICAgY29uc3QgdGlwVyA9IDE0ODtcbiAgICBjb25zdCB0aXBIID0gYWN0aXZlU25hcC5kZWZpY2l0TVcgPiA2MCA/IDY4IDogNTQ7XG4gICAgY29uc3QgdGlwWCA9IHB4ICsgdGlwVyArIDE0ID4gcGxvdFggKyBwbG90VyA/IHB4IC0gdGlwVyAtIDEwIDogcHggKyAxMDtcbiAgICBjb25zdCB0aXBZID0gTWF0aC5tYXgocGxvdFkgKyA2LCBNYXRoLm1pbihwbG90WSArIHBsb3RIIC0gdGlwSCAtIDYsIHBsb3RZICsgMTYpKTtcblxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgdGlwWCwgdGlwWSwgdGlwVywgdGlwSCwgNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYsIDE1LCAyOSwgMC45MiknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWN0aXZlU25hcC5icm93bm91dCA/ICdyZ2JhKDI0OCwgMTEzLCAxMTMsIDAuOCknIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC5maWxsVGV4dChgJHtTdHJpbmcoYWN0aXZlU25hcC5ob3VyKS5wYWRTdGFydCgyLCAnMCcpfTowMCBURUxFTUVUUllgLCB0aXBYICsgOCwgdGlwWSArIDYpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZmlsbFRleHQoYERFTTogJHsoYWN0aXZlU25hcC5kZW1hbmRNVyAvIDEwMDApLnRvRml4ZWQoMil9IEdXYCwgdGlwWCArIDgsIHRpcFkgKyAyMSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjdGl2ZVNuYXAuYnJvd25vdXQgPyAnI2Y4NzE3MScgOiAnIzRhZGU4MCc7XG4gICAgY3R4LmZpbGxUZXh0KGBTVVA6ICR7KGFjdGl2ZVNuYXAudG90YWxTdXBwbHlNVyAvIDEwMDApLnRvRml4ZWQoMil9IEdXYCwgdGlwWCArIDgsIHRpcFkgKyAzNSk7XG5cbiAgICBpZiAoYWN0aXZlU25hcC5kZWZpY2l0TVcgPiA2MCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjg3MTcxJztcbiAgICAgIGN0eC5maWxsVGV4dChgREVGSUNJVDogLSR7TWF0aC5yb3VuZChhY3RpdmVTbmFwLmRlZmljaXRNVyl9IE1XYCwgdGlwWCArIDgsIHRpcFkgKyA0OSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdyAtIHIsIHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHIsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgU2NlbmFyaW9EZWYgfSBmcm9tICcuL3R5cGVzJztcblxuLy8gUmVhbGlzdGljIDI0LWhvdXIgcmVnaW9uYWwgc29sYXIgY2FwYWNpdHkgZmFjdG9yIChwZWFrcyAxMjowMCwgZHJvcHMgc2hhcnBseSBhdCAxNzowMC0xODowMCBkdXNrKVxuY29uc3QgU09MQVJfU1RBTkRBUkQgPSBbXG4gIDAuMDAsIDAuMDAsIDAuMDAsIDAuMDAsIDAuMDAsIDAuMDIsXG4gIDAuMTIsIDAuMzIsIDAuNTUsIDAuNzUsIDAuODksIDAuOTgsXG4gIDEuMDAsIDAuOTYsIDAuODcsIDAuNzEsIDAuNDYsIDAuMTgsXG4gIDAuMDIsIDAuMDAsIDAuMDAsIDAuMDAsIDAuMDAsIDAuMDAsXG5dO1xuXG4vLyBDb2FzdGFsICsgcmlkZ2Ugd2luZCBjYXBhY2l0eSBmYWN0b3IgKHN0cm9uZ2VyIG92ZXJuaWdodCBhbmQgbGF0ZSBldmVuaW5nLCBkaXBzIG1pZGRheSlcbmNvbnN0IFdJTkRfU1RBTkRBUkQgPSBbXG4gIDAuNjQsIDAuNjYsIDAuNjIsIDAuNTgsIDAuNTMsIDAuNDgsXG4gIDAuNDIsIDAuMzYsIDAuMzIsIDAuMzAsIDAuMzQsIDAuMzgsXG4gIDAuNDIsIDAuNDYsIDAuNTAsIDAuNTYsIDAuNjIsIDAuNjcsXG4gIDAuNzEsIDAuNzUsIDAuNzYsIDAuNzMsIDAuNjksIDAuNjUsXG5dO1xuXG4vLyBBZnRlcm5vb24gc2VhLWJyZWV6ZSB3aW5kIHByb2ZpbGUgKHNsaWdodGx5IHdlYWtlciBsYXRlIGV2ZW5pbmcpXG5jb25zdCBXSU5EX0NPQVNUQUwgPSBbXG4gIDAuNTgsIDAuNjAsIDAuNTcsIDAuNTMsIDAuNDksIDAuNDQsXG4gIDAuMzksIDAuMzQsIDAuMzEsIDAuMzMsIDAuMzgsIDAuNDUsXG4gIDAuNTIsIDAuNTgsIDAuNjMsIDAuNjgsIDAuNjYsIDAuNjAsXG4gIDAuNTQsIDAuNTIsIDAuNTYsIDAuNjIsIDAuNjQsIDAuNjEsXG5dO1xuXG4vLyBTdGFuZGFyZCBkdWNrLWN1cnZlIHJlZ2lvbmFsIGRlbWFuZCAobm9ybWFsaXplZCB0byAxLjAgcGVhayBhdCAxOTowMClcbmNvbnN0IERFTUFORF9TVEFOREFSRCA9IFtcbiAgMC41NCwgMC41MSwgMC40OSwgMC40OCwgMC41MCwgMC41NSxcbiAgMC42NCwgMC43MywgMC43OCwgMC44MCwgMC44MSwgMC44MixcbiAgMC44MiwgMC44MSwgMC44MiwgMC44NCwgMC44OCwgMC45NCxcbiAgMC45OSwgMS4wMCwgMC45NiwgMC44OCwgMC43NSwgMC42Myxcbl07XG5cbi8vIFNoYXJwIGhlYXR3YXZlIGV2ZW5pbmcgYWlyLWNvbmRpdGlvbmluZyBwZWFrXG5jb25zdCBERU1BTkRfSEVBVFdBVkUgPSBbXG4gIDAuNTIsIDAuNDksIDAuNDgsIDAuNDcsIDAuNDksIDAuNTQsXG4gIDAuNjIsIDAuNzAsIDAuNzYsIDAuNzksIDAuODIsIDAuODUsXG4gIDAuODcsIDAuODgsIDAuOTAsIDAuOTMsIDAuOTYsIDAuOTksXG4gIDEuMDAsIDAuOTksIDAuOTQsIDAuODUsIDAuNzMsIDAuNjEsXG5dO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0RlZltdID0gW1xuICB7XG4gICAgaWQ6ICdkdXNrLWNydW5jaCcsXG4gICAgaW5kZXg6IDAsXG4gICAgYmFkZ2U6ICdTMScsXG4gICAgbmFtZTogJ0R1c2sgQ3J1bmNoJyxcbiAgICBzdWJ0aXRsZTogJ0N1dCBjb2FsIGluIGhhbGYgYW5kIGJyaWRnZSB0aGUgMTg6MDAgc29sYXIgZHJvcCB3aXRoIGdyaWQtc2NhbGUgYmF0dGVyaWVzLicsXG4gICAgcGVha0RlbWFuZE1XOiAxMTQwMCxcbiAgICBkZW1hbmRQcm9maWxlOiBERU1BTkRfU1RBTkRBUkQsXG4gICAgc29sYXJQcm9maWxlOiBTT0xBUl9TVEFOREFSRCxcbiAgICB3aW5kUHJvZmlsZTogV0lORF9TVEFOREFSRCxcbiAgICBidWRnZXRDYXBMY29lOiAwLjExNSxcbiAgICBjYXJib25UYXJnZXRQY3Q6IDUwLFxuICAgIGh5ZHJvUmVzZXJ2ZXM6IDIsXG4gICAgaW5pdGlhbENvbmZpZzoge1xuICAgICAgc29sYXI6IDQyMDAsXG4gICAgICB3aW5kOiAyNDAwLFxuICAgICAgaHlkcm86IDE2MDAsXG4gICAgICBudWNsZWFyOiAyMjAwLFxuICAgICAgY29hbDogMzYwMCxcbiAgICAgIGJhdHRlcnlNV2g6IDQwMDAsXG4gICAgfSxcbiAgICBib3VuZHM6IHtcbiAgICAgIHNvbGFyOiB7IG1pbjogMCwgbWF4OiAxNDAwMCwgc3RlcDogMjAwIH0sXG4gICAgICB3aW5kOiB7IG1pbjogMCwgbWF4OiAxMDAwMCwgc3RlcDogMjAwIH0sXG4gICAgICBoeWRybzogeyBtaW46IDAsIG1heDogMjgwMCwgc3RlcDogMjAwIH0sXG4gICAgICBudWNsZWFyOiB7IG1pbjogMCwgbWF4OiA0MDAwLCBzdGVwOiAyMDAgfSxcbiAgICAgIGNvYWw6IHsgbWluOiAwLCBtYXg6IDcwMDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgYmF0dGVyeU1XaDogeyBtaW46IDAsIG1heDogMzIwMDAsIHN0ZXA6IDEwMDAgfSxcbiAgICB9LFxuICAgIGV2ZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2R1c2std2luZC1sdWxsJyxcbiAgICAgICAgc3RhcnRIb3VyOiAxOCxcbiAgICAgICAgZHVyYXRpb25Ib3VyczogMixcbiAgICAgICAgdGl0bGU6ICdEdXNrIFdpbmQgTHVsbCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQ29hc3RhbCBicmVlemUgZHJvcHMgNDAlIGF0IDE4OjAwXHUyMDEzMTk6MDAuIEZpcmUgSHlkcm8gUmVsZWFzZSBvciBCYXR0ZXJ5IFN1cmdlIScsXG4gICAgICAgIHdpbmRNdWx0aXBsaWVyOiAwLjYsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hlYXR3YXZlLXN1cmdlJyxcbiAgICBpbmRleDogMSxcbiAgICBiYWRnZTogJ1MyJyxcbiAgICBuYW1lOiAnSGVhdHdhdmUgU3VyZ2UnLFxuICAgIHN1YnRpdGxlOiAnU3Vydml2ZSBhbiBldmVuaW5nIEFDIHN1cmdlIHVzaW5nIExvYWQgU2hpZnRpbmcgYW5kIGNsZWFuIGRpc3BhdGNoYWJsZSByZXNlcnZlcy4nLFxuICAgIHBlYWtEZW1hbmRNVzogMTI0MDAsXG4gICAgZGVtYW5kUHJvZmlsZTogREVNQU5EX0hFQVRXQVZFLFxuICAgIHNvbGFyUHJvZmlsZTogU09MQVJfU1RBTkRBUkQsXG4gICAgd2luZFByb2ZpbGU6IFdJTkRfQ09BU1RBTCxcbiAgICBidWRnZXRDYXBMY29lOiAwLjExMyxcbiAgICBjYXJib25UYXJnZXRQY3Q6IDY4LFxuICAgIGh5ZHJvUmVzZXJ2ZXM6IDIsXG4gICAgaW5pdGlhbENvbmZpZzoge1xuICAgICAgc29sYXI6IDU2MDAsXG4gICAgICB3aW5kOiAzMjAwLFxuICAgICAgaHlkcm86IDE4MDAsXG4gICAgICBudWNsZWFyOiAyNjAwLFxuICAgICAgY29hbDogMjgwMCxcbiAgICAgIGJhdHRlcnlNV2g6IDcwMDAsXG4gICAgfSxcbiAgICBib3VuZHM6IHtcbiAgICAgIHNvbGFyOiB7IG1pbjogMCwgbWF4OiAxNjAwMCwgc3RlcDogMjAwIH0sXG4gICAgICB3aW5kOiB7IG1pbjogMCwgbWF4OiAxMTAwMCwgc3RlcDogMjAwIH0sXG4gICAgICBoeWRybzogeyBtaW46IDAsIG1heDogMzAwMCwgc3RlcDogMjAwIH0sXG4gICAgICBudWNsZWFyOiB7IG1pbjogMCwgbWF4OiA0NjAwLCBzdGVwOiAyMDAgfSxcbiAgICAgIGNvYWw6IHsgbWluOiAwLCBtYXg6IDYwMDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgYmF0dGVyeU1XaDogeyBtaW46IDAsIG1heDogMzYwMDAsIHN0ZXA6IDEwMDAgfSxcbiAgICB9LFxuICAgIGV2ZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ21pZGRheS1jbG91ZCcsXG4gICAgICAgIHN0YXJ0SG91cjogMTQsXG4gICAgICAgIGR1cmF0aW9uSG91cnM6IDIsXG4gICAgICAgIHRpdGxlOiAnTWlkZGF5IENsb3VkIEZyb250JyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdNYXJpbmUgbGF5ZXIgY3V0cyBzb2xhciBvdXRwdXQgMzUlIGF0IDE0OjAwXHUyMDEzMTU6MDAsIHNsb3dpbmcgYmF0dGVyeSBjaGFyZ2luZy4nLFxuICAgICAgICBzb2xhck11bHRpcGxpZXI6IDAuNjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V2ZW5pbmctYWMtc3Bpa2UnLFxuICAgICAgICBzdGFydEhvdXI6IDE5LFxuICAgICAgICBkdXJhdGlvbkhvdXJzOiAyLFxuICAgICAgICB0aXRsZTogJ0hlYXR3YXZlIEFDIFNwaWtlJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdFdmVuaW5nIGNvb2xpbmcgZGVtYW5kIHN1cmdlcyArOTAwIE1XISBVc2UgSHlkcm8gUmVsZWFzZSBvciBCYXR0ZXJ5IFN1cmdlLicsXG4gICAgICAgIGRlbWFuZEJvbnVzTVc6IDkwMCxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncmVuZXdhYmxlLXN1cmdlJyxcbiAgICBpbmRleDogMixcbiAgICBiYWRnZTogJ1MzJyxcbiAgICBuYW1lOiAnUmVuZXdhYmxlIFN1cmdlJyxcbiAgICBzdWJ0aXRsZTogJ1B1c2ggY2FyYm9uIHJlZHVjdGlvbiBwYXN0IDgyJSB1bmRlciBhIHRpZ2h0IGhvdXNlaG9sZCBlbGVjdHJpY2l0eSBiaWxsIGNhcC4nLFxuICAgIHBlYWtEZW1hbmRNVzogMTMwMDAsXG4gICAgZGVtYW5kUHJvZmlsZTogREVNQU5EX1NUQU5EQVJELFxuICAgIHNvbGFyUHJvZmlsZTogU09MQVJfU1RBTkRBUkQsXG4gICAgd2luZFByb2ZpbGU6IFdJTkRfU1RBTkRBUkQsXG4gICAgYnVkZ2V0Q2FwTGNvZTogMC4xMTAsXG4gICAgY2FyYm9uVGFyZ2V0UGN0OiA4MixcbiAgICBoeWRyb1Jlc2VydmVzOiAyLFxuICAgIGluaXRpYWxDb25maWc6IHtcbiAgICAgIHNvbGFyOiA3MjAwLFxuICAgICAgd2luZDogNDYwMCxcbiAgICAgIGh5ZHJvOiAyMjAwLFxuICAgICAgbnVjbGVhcjogMzAwMCxcbiAgICAgIGNvYWw6IDE4MDAsXG4gICAgICBiYXR0ZXJ5TVdoOiAxMDAwMCxcbiAgICB9LFxuICAgIGJvdW5kczoge1xuICAgICAgc29sYXI6IHsgbWluOiAwLCBtYXg6IDE4MDAwLCBzdGVwOiAyMDAgfSxcbiAgICAgIHdpbmQ6IHsgbWluOiAwLCBtYXg6IDEzMDAwLCBzdGVwOiAyMDAgfSxcbiAgICAgIGh5ZHJvOiB7IG1pbjogMCwgbWF4OiAzMjAwLCBzdGVwOiAyMDAgfSxcbiAgICAgIG51Y2xlYXI6IHsgbWluOiAwLCBtYXg6IDUwMDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgY29hbDogeyBtaW46IDAsIG1heDogNDAwMCwgc3RlcDogMjAwIH0sXG4gICAgICBiYXR0ZXJ5TVdoOiB7IG1pbjogMCwgbWF4OiA0MjAwMCwgc3RlcDogMTAwMCB9LFxuICAgIH0sXG4gICAgZXZlbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYWZ0ZXJub29uLXNxdWFsbCcsXG4gICAgICAgIHN0YXJ0SG91cjogMTUsXG4gICAgICAgIGR1cmF0aW9uSG91cnM6IDIsXG4gICAgICAgIHRpdGxlOiAnU3F1YWxsIExpbmUgUGFzc2luZycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnU3Rvcm0gY2xvdWRzIGRyb3AgU29sYXIgNDUlIGF0IDE1OjAwXHUyMDEzMTY6MDAganVzdCBiZWZvcmUgZHVzayByYW1wLicsXG4gICAgICAgIHNvbGFyTXVsdGlwbGllcjogMC41NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZHVzay1jYWxtJyxcbiAgICAgICAgc3RhcnRIb3VyOiAxOSxcbiAgICAgICAgZHVyYXRpb25Ib3VyczogMixcbiAgICAgICAgdGl0bGU6ICdFdmVuaW5nIFdpbmQgQ2FsbScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnV2luZCBnZW5lcmF0aW9uIGRyb3BzIDQ1JSBhY3Jvc3MgdGhlIDE5OjAwXHUyMDEzMjA6MDAgcGVhay4nLFxuICAgICAgICB3aW5kTXVsdGlwbGllcjogMC41NSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnemVyby1jb2FsLWNhcHN0b25lJyxcbiAgICBpbmRleDogMyxcbiAgICBiYWRnZTogJ1M0JyxcbiAgICBuYW1lOiAnWmVyby1Db2FsIENhcHN0b25lJyxcbiAgICBzdWJ0aXRsZTogJ1JldGlyZSBhbGwgY29hbCBwbGFudHMgcGVybWFuZW50bHkgYW5kIHBvd2VyIDEwTSByZXNpZGVudHMgb24gYSBjbGVhbiBncmlkLicsXG4gICAgcGVha0RlbWFuZE1XOiAxMzYwMCxcbiAgICBkZW1hbmRQcm9maWxlOiBERU1BTkRfSEVBVFdBVkUsXG4gICAgc29sYXJQcm9maWxlOiBTT0xBUl9TVEFOREFSRCxcbiAgICB3aW5kUHJvZmlsZTogV0lORF9TVEFOREFSRCxcbiAgICBidWRnZXRDYXBMY29lOiAwLjExMixcbiAgICBjYXJib25UYXJnZXRQY3Q6IDk1LFxuICAgIGh5ZHJvUmVzZXJ2ZXM6IDMsXG4gICAgaW5pdGlhbENvbmZpZzoge1xuICAgICAgc29sYXI6IDg2MDAsXG4gICAgICB3aW5kOiA1ODAwLFxuICAgICAgaHlkcm86IDI2MDAsXG4gICAgICBudWNsZWFyOiAzODAwLFxuICAgICAgY29hbDogMCxcbiAgICAgIGJhdHRlcnlNV2g6IDE0MDAwLFxuICAgIH0sXG4gICAgYm91bmRzOiB7XG4gICAgICBzb2xhcjogeyBtaW46IDAsIG1heDogMjAwMDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgd2luZDogeyBtaW46IDAsIG1heDogMTUwMDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgaHlkcm86IHsgbWluOiAwLCBtYXg6IDM0MDAsIHN0ZXA6IDIwMCB9LFxuICAgICAgbnVjbGVhcjogeyBtaW46IDAsIG1heDogNTYwMCwgc3RlcDogMjAwIH0sXG4gICAgICBjb2FsOiB7IG1pbjogMCwgbWF4OiAwLCBzdGVwOiAyMDAgfSwgLy8gQ29hbCBmdWxseSByZXRpcmVkIVxuICAgICAgYmF0dGVyeU1XaDogeyBtaW46IDAsIG1heDogNDgwMDAsIHN0ZXA6IDEwMDAgfSxcbiAgICB9LFxuICAgIGV2ZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N0b3JtLWZyb250JyxcbiAgICAgICAgc3RhcnRIb3VyOiAxNCxcbiAgICAgICAgZHVyYXRpb25Ib3VyczogMixcbiAgICAgICAgdGl0bGU6ICdSZWdpb25hbCBDbG91ZCBEZWNrJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdEZW5zZSBjbG91ZCBkZWNrIGN1dHMgU29sYXIgNDUlIGF0IDE0OjAwXHUyMDEzMTU6MDAuJyxcbiAgICAgICAgc29sYXJNdWx0aXBsaWVyOiAwLjU1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYXBzdG9uZS1kdXNrLWNyaXNpcycsXG4gICAgICAgIHN0YXJ0SG91cjogMTgsXG4gICAgICAgIGR1cmF0aW9uSG91cnM6IDIsXG4gICAgICAgIHRpdGxlOiAnRHVzayBJbnRlcm1pdHRlbmN5IENyaXNpcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnV2luZCBkcm9wcyA0MCUgd2hpbGUgZGVtYW5kIHN1cmdlcyArNzUwIE1XISBTdGFiaWxpemUgdGhlIGdyaWQhJyxcbiAgICAgICAgd2luZE11bHRpcGxpZXI6IDAuNixcbiAgICAgICAgZGVtYW5kQm9udXNNVzogNzUwLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNjZW5hcmlvQnlJZChpZDogc3RyaW5nKTogU2NlbmFyaW9EZWYge1xuICByZXR1cm4gU0NFTkFSSU9TLmZpbmQoKHMpID0+IHMuaWQgPT09IGlkKSA/PyBTQ0VOQVJJT1NbMF07XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBY3RpdmVEaXNwYXRjaFN0YXRlLFxuICBEYXlTaW11bGF0aW9uUmVzdWx0LFxuICBHcmlkRXZlbnQsXG4gIEhvdXJseVNuYXBzaG90LFxuICBSZXNvdXJjZUNvbmZpZyxcbiAgU2NlbmFyaW9EZWYsXG59IGZyb20gJy4vdHlwZXMnO1xuXG4vLyBFbmdpbmVlcmluZyAmIGVjb25vbWljIGNvbnN0YW50c1xuY29uc3QgTlVDTEVBUl9DRiA9IDAuOTQ7XG5jb25zdCBCQVRURVJZX0NfUkFURSA9IDAuMzY7ICAgICAgICAgIC8vIE1heCBNVyBjaGFyZ2UvZGlzY2hhcmdlIHBlciBNV2ggb2YgY2FwYWNpdHlcbmNvbnN0IEJBVFRFUllfU1VSR0VfTVVMVCA9IDEuNDI7ICAgICAgLy8gKzQyJSBkaXNjaGFyZ2UgY2VpbGluZyBkdXJpbmcgQmF0dGVyeSBTdXJnZVxuY29uc3QgQkFUVEVSWV9ST1VORFRSSVBfRUZGID0gMC44ODtcbmNvbnN0IEJBVFRFUllfQ0hBUkdFX0VGRiA9IE1hdGguc3FydChCQVRURVJZX1JPVU5EVFJJUF9FRkYpO1xuY29uc3QgQkFUVEVSWV9ESVNDSEFSR0VfRUZGID0gTWF0aC5zcXJ0KEJBVFRFUllfUk9VTkRUUklQX0VGRik7XG5jb25zdCBFTUVSR0VOQ1lfSFlEUk9fTVcgPSAxODAwOyAgICAgIC8vIEluc3RhbnQgemVyby1jYXJib24gcmVzZXJ2ZSBpbmplY3Rpb24gZm9yIDIgaG91cnNcblxuLy8gRGFpbHkgYW1vcnRpemVkIGNhcGl0YWwgKyBmaXhlZCBPJk0gKCQvTVctZGF5IG9yICQvTVdoLWRheSkgJiB2YXJpYWJsZSAkL01XaFxuY29uc3QgQ09TVF9GSVhFRF9QRVJfTVdfREFZID0ge1xuICBzb2xhcjogMjM1LFxuICB3aW5kOiAzNjUsXG4gIGh5ZHJvOiA0ODAsXG4gIG51Y2xlYXI6IDE0MjAsXG4gIGNvYWw6IDM5MCxcbn07XG5jb25zdCBDT1NUX1ZBUl9QRVJfTVdIID0ge1xuICBzb2xhcjogMCxcbiAgd2luZDogMCxcbiAgaHlkcm86IDcsXG4gIG51Y2xlYXI6IDksXG4gIGNvYWw6IDM4LFxufTtcbmNvbnN0IEJBVFRFUllfQ09TVF9QRVJfTVdIX0RBWSA9IDEwNTsgLy8gJC9NV2gtZGF5IGFtb3J0aXplZCBzdG9yYWdlIGNhcGl0YWxcbmNvbnN0IEdSSURfVERfQkFTRV9QRVJfS1dIID0gMC4wMzI7ICAgLy8gVHJhbnNtaXNzaW9uICYgZGlzdHJpYnV0aW9uIGJhc2VsaW5lICQva1doXG5jb25zdCBMT0FEX1NISUZUX0ZFRV9QRVJfS1dIID0gMC4wMDM1O1xuY29uc3QgRU1FUkdFTkNZX0hZRFJPX1VTRV9DT1NUID0gOTUwMDA7IC8vIFNwaWxsd2F5IHdlYXIvcmVzZXJ2ZSBjb3N0IHBlciBhY3RpdmF0aW9uXG5jb25zdCBIT1VTRUhPTERfTU9OVEhMWV9LV0ggPSA5MDA7XG5cbi8vIEVtaXNzaW9ucyAoZ3JhbXMgQ08yIHBlciBrV2gpXG5jb25zdCBDT0FMX0NPMl9HX1BFUl9LV0ggPSA5MDA7XG5jb25zdCBCQVNFTElORV9DTzJfR19QRVJfS1dIID0gNzIwOyAvLyBMZWdhY3kgcmVnaW9uYWwgY29hbC1kb21pbmF0ZWQgZ3JpZCBiYXNlbGluZVxuXG5leHBvcnQgZnVuY3Rpb24gaXNFbWVyZ2VuY3lIeWRyb0FjdGl2ZShob3VyOiBudW1iZXIsIHJlbGVhc2VIb3VyczogbnVtYmVyW10pOiBib29sZWFuIHtcbiAgcmV0dXJuIHJlbGVhc2VIb3Vycy5zb21lKChoKSA9PiBob3VyID49IGggJiYgaG91ciA8IGggKyAyKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzQmF0dGVyeVN1cmdlQWN0aXZlKGhvdXI6IG51bWJlciwgc3VyZ2VIb3VyczogbnVtYmVyW10pOiBib29sZWFuIHtcbiAgcmV0dXJuIHN1cmdlSG91cnMuc29tZSgoaCkgPT4gaG91ciA+PSBoICYmIGhvdXIgPCBoICsgMik7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBY3RpdmVFdmVudEF0SG91cihzY2VuYXJpbzogU2NlbmFyaW9EZWYsIGhvdXI6IG51bWJlciwgZXZlbnRzRW5hYmxlZDogYm9vbGVhbik6IEdyaWRFdmVudCB8IG51bGwge1xuICBpZiAoIWV2ZW50c0VuYWJsZWQpIHJldHVybiBudWxsO1xuICBmb3IgKGNvbnN0IGV2IG9mIHNjZW5hcmlvLmV2ZW50cykge1xuICAgIGlmIChob3VyID49IGV2LnN0YXJ0SG91ciAmJiBob3VyIDwgZXYuc3RhcnRIb3VyICsgZXYuZHVyYXRpb25Ib3Vycykge1xuICAgICAgcmV0dXJuIGV2O1xuICAgIH1cbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNpbXVsYXRlRGF5KFxuICBzY2VuYXJpbzogU2NlbmFyaW9EZWYsXG4gIGNvbmZpZzogUmVzb3VyY2VDb25maWcsXG4gIGRpc3BhdGNoOiBBY3RpdmVEaXNwYXRjaFN0YXRlLFxuKTogRGF5U2ltdWxhdGlvblJlc3VsdCB7XG4gIC8vIFByZWNvbXB1dGUgMjQtaG91ciBkZW1hbmQgd2l0aCBvcHRpb25hbCBMb2FkIFNoaWZ0aW5nIEluY2VudGl2ZXNcbiAgY29uc3QgYmFzZURlbWFuZHMgPSBzY2VuYXJpby5kZW1hbmRQcm9maWxlLm1hcCgodykgPT4gTWF0aC5yb3VuZCh3ICogc2NlbmFyaW8ucGVha0RlbWFuZE1XKSk7XG4gIGNvbnN0IHNoaWZ0ZWREZW1hbmRzID0gWy4uLmJhc2VEZW1hbmRzXTtcblxuICBpZiAoZGlzcGF0Y2gubG9hZFNoaWZ0aW5nKSB7XG4gICAgLy8gU2hpZnQgMTQlIG9mIGV2ZW5pbmcgcGVhayAoMTc6MDAtMjE6MDApIGludG8gb3Zlcm5pZ2h0IHZhbGxleSAoMDA6MDAtMDU6MDApXG4gICAgbGV0IHNoaWZ0ZWRUb3RhbCA9IDA7XG4gICAgZm9yIChsZXQgaCA9IDE3OyBoIDw9IDIxOyBoKyspIHtcbiAgICAgIGNvbnN0IGN1dCA9IHNoaWZ0ZWREZW1hbmRzW2hdICogMC4xNDtcbiAgICAgIHNoaWZ0ZWREZW1hbmRzW2hdIC09IGN1dDtcbiAgICAgIHNoaWZ0ZWRUb3RhbCArPSBjdXQ7XG4gICAgfVxuICAgIGNvbnN0IHBlck5pZ2h0SG91ciA9IHNoaWZ0ZWRUb3RhbCAvIDY7XG4gICAgZm9yIChsZXQgaCA9IDA7IGggPD0gNTsgaCsrKSB7XG4gICAgICBzaGlmdGVkRGVtYW5kc1toXSArPSBwZXJOaWdodEhvdXI7XG4gICAgfVxuICB9XG5cbiAgLy8gQmF0dGVyeSBzdGFydHMgdGhlIGRheSBhdCAzNSUgc3RhdGUgb2YgY2hhcmdlIChvdmVybmlnaHQgY2FycnlvdmVyKVxuICBsZXQgYmF0dGVyeVNvY01XaCA9IGNvbmZpZy5iYXR0ZXJ5TVdoICogMC4zNTtcbiAgY29uc3QgbWF4QmF0dGVyeVBvd2VyTVcgPSBjb25maWcuYmF0dGVyeU1XaCAqIEJBVFRFUllfQ19SQVRFO1xuXG4gIGNvbnN0IGhvdXJzOiBIb3VybHlTbmFwc2hvdFtdID0gW107XG4gIGxldCB0b3RhbERlbWFuZE1XaCA9IDA7XG4gIGxldCB0b3RhbENsZWFuTVdoID0gMDtcbiAgbGV0IHRvdGFsQ29hbE1XaCA9IDA7XG4gIGxldCB0b3RhbFZhckNvc3QgPSAwO1xuXG4gIGxldCBzdGFiaWxpdHkgPSAxMDA7XG4gIGxldCBtaW5TdGFiaWxpdHlQY3QgPSAxMDA7XG4gIGxldCBicm93bm91dEhvdXJzID0gMDtcbiAgbGV0IG1heERlZmljaXRNVyA9IDA7XG4gIGxldCBibGFja291dEhvdXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGZvciAobGV0IGggPSAwOyBoIDwgMjQ7IGgrKykge1xuICAgIGNvbnN0IGFjdGl2ZUV2ZW50ID0gZ2V0QWN0aXZlRXZlbnRBdEhvdXIoc2NlbmFyaW8sIGgsIGRpc3BhdGNoLmV2ZW50c0VuYWJsZWQpO1xuICAgIGNvbnN0IGJhc2VEZW1hbmRNVyA9IHNoaWZ0ZWREZW1hbmRzW2hdO1xuICAgIGNvbnN0IGRlbWFuZE1XID0gYmFzZURlbWFuZE1XICsgKGFjdGl2ZUV2ZW50Py5kZW1hbmRCb251c01XID8/IDApO1xuXG4gICAgLy8gTm9uLWRpc3BhdGNoYWJsZSBjbGVhbiBiYXNlbG9hZCAmIHJlbmV3YWJsZXNcbiAgICBjb25zdCBudWNsZWFyTVcgPSBjb25maWcubnVjbGVhciAqIE5VQ0xFQVJfQ0Y7XG4gICAgY29uc3Qgc29sYXJNdWx0ID0gYWN0aXZlRXZlbnQ/LnNvbGFyTXVsdGlwbGllciA/PyAxO1xuICAgIGNvbnN0IHdpbmRNdWx0ID0gYWN0aXZlRXZlbnQ/LndpbmRNdWx0aXBsaWVyID8/IDE7XG4gICAgY29uc3Qgc29sYXJNVyA9IGNvbmZpZy5zb2xhciAqIHNjZW5hcmlvLnNvbGFyUHJvZmlsZVtoXSAqIHNvbGFyTXVsdDtcbiAgICBjb25zdCB3aW5kTVcgPSBjb25maWcud2luZCAqIHNjZW5hcmlvLndpbmRQcm9maWxlW2hdICogd2luZE11bHQ7XG5cbiAgICAvLyBIeWRybyBoYXMgMzAlIG1pbmltdW0gcml2ZXItZmxvdyBiYXNlbG9hZCArIHVwIHRvIDcwJSBmYXN0IGRpc3BhdGNoYWJsZVxuICAgIGNvbnN0IGh5ZHJvTWluTVcgPSBjb25maWcuaHlkcm8gKiAwLjMwO1xuICAgIGNvbnN0IGh5ZHJvRGlzcGF0Y2hDYXBNVyA9IGNvbmZpZy5oeWRybyAqIDAuNzA7XG5cbiAgICAvLyBFbWVyZ2VuY3kgaHlkcm8gcmVsZWFzZSBhZGRzICsxLDgwMCBNVyBpbnN0YW50IHplcm8tY2FyYm9uIHJlc2VydmVcbiAgICBjb25zdCBlbWVyZ2VuY3lIeWRyb01XID0gaXNFbWVyZ2VuY3lIeWRyb0FjdGl2ZShoLCBkaXNwYXRjaC5oeWRyb1JlbGVhc2VIb3VycylcbiAgICAgID8gRU1FUkdFTkNZX0hZRFJPX01XXG4gICAgICA6IDA7XG5cbiAgICBjb25zdCBjbGVhbkZpeGVkTVcgPSBudWNsZWFyTVcgKyBzb2xhck1XICsgd2luZE1XICsgaHlkcm9NaW5NVyArIGVtZXJnZW5jeUh5ZHJvTVc7XG5cbiAgICBsZXQgaHlkcm9EaXNwYXRjaE1XID0gMDtcbiAgICBsZXQgY29hbE1XID0gMDtcbiAgICBsZXQgYmF0dGVyeUNoYXJnZU1XID0gMDtcbiAgICBsZXQgYmF0dGVyeURpc2NoYXJnZU1XID0gMDtcbiAgICBsZXQgY3VydGFpbGVkTVcgPSAwO1xuXG4gICAgaWYgKGNsZWFuRml4ZWRNVyA+PSBkZW1hbmRNVykge1xuICAgICAgLy8gQ2xlYW4gc3VycGx1cyEgQ2hhcmdlIGJhdHRlcnkgZmlyc3QsIGN1cnRhaWwgcmVtYWluZGVyXG4gICAgICBjb25zdCBzdXJwbHVzTVcgPSBjbGVhbkZpeGVkTVcgLSBkZW1hbmRNVztcbiAgICAgIGlmIChjb25maWcuYmF0dGVyeU1XaCA+IDAgJiYgYmF0dGVyeVNvY01XaCA8IGNvbmZpZy5iYXR0ZXJ5TVdoKSB7XG4gICAgICAgIGNvbnN0IHJvb21NV2ggPSBjb25maWcuYmF0dGVyeU1XaCAtIGJhdHRlcnlTb2NNV2g7XG4gICAgICAgIGNvbnN0IG1heEFjY2VwdE1XID0gTWF0aC5taW4obWF4QmF0dGVyeVBvd2VyTVcsIHJvb21NV2ggLyBCQVRURVJZX0NIQVJHRV9FRkYpO1xuICAgICAgICBiYXR0ZXJ5Q2hhcmdlTVcgPSBNYXRoLm1pbihzdXJwbHVzTVcsIG1heEFjY2VwdE1XKTtcbiAgICAgICAgYmF0dGVyeVNvY01XaCArPSBiYXR0ZXJ5Q2hhcmdlTVcgKiBCQVRURVJZX0NIQVJHRV9FRkY7XG4gICAgICB9XG4gICAgICBjdXJ0YWlsZWRNVyA9IE1hdGgubWF4KDAsIHN1cnBsdXNNVyAtIGJhdHRlcnlDaGFyZ2VNVyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlbWFpbmluZyBuZXQgbG9hZCBhZnRlciBmaXhlZCBjbGVhbiBnZW5lcmF0aW9uXG4gICAgICBsZXQgcmVtYWluaW5nID0gZGVtYW5kTVcgLSBjbGVhbkZpeGVkTVc7XG5cbiAgICAgIC8vIDEuIERpc3BhdGNoIGNsZWFuIEh5ZHJvIGZpcnN0ICh6ZXJvIGNhcmJvbiwgZmFzdCByYW1wKVxuICAgICAgaHlkcm9EaXNwYXRjaE1XID0gTWF0aC5taW4ocmVtYWluaW5nLCBoeWRyb0Rpc3BhdGNoQ2FwTVcpO1xuICAgICAgcmVtYWluaW5nIC09IGh5ZHJvRGlzcGF0Y2hNVztcblxuICAgICAgLy8gMi4gRGlzY2hhcmdlIEJhdHRlcnkgU3RvcmFnZSBuZXh0IChjbGVhbiBzdG9yZWQgZW5lcmd5KVxuICAgICAgaWYgKHJlbWFpbmluZyA+IDAgJiYgYmF0dGVyeVNvY01XaCA+IDAgJiYgY29uZmlnLmJhdHRlcnlNV2ggPiAwKSB7XG4gICAgICAgIGNvbnN0IHN1cmdlTXVsdCA9IGlzQmF0dGVyeVN1cmdlQWN0aXZlKGgsIGRpc3BhdGNoLmJhdHRlcnlTdXJnZUhvdXJzKSA/IEJBVFRFUllfU1VSR0VfTVVMVCA6IDEuMDtcbiAgICAgICAgY29uc3QgbWF4RGVsaXZlck1XID0gTWF0aC5taW4oXG4gICAgICAgICAgbWF4QmF0dGVyeVBvd2VyTVcgKiBzdXJnZU11bHQsXG4gICAgICAgICAgYmF0dGVyeVNvY01XaCAqIEJBVFRFUllfRElTQ0hBUkdFX0VGRixcbiAgICAgICAgKTtcbiAgICAgICAgYmF0dGVyeURpc2NoYXJnZU1XID0gTWF0aC5taW4ocmVtYWluaW5nLCBtYXhEZWxpdmVyTVcpO1xuICAgICAgICBiYXR0ZXJ5U29jTVdoID0gTWF0aC5tYXgoMCwgYmF0dGVyeVNvY01XaCAtIGJhdHRlcnlEaXNjaGFyZ2VNVyAvIEJBVFRFUllfRElTQ0hBUkdFX0VGRik7XG4gICAgICAgIHJlbWFpbmluZyAtPSBiYXR0ZXJ5RGlzY2hhcmdlTVc7XG4gICAgICB9XG5cbiAgICAgIC8vIDMuIERpc3BhdGNoIGxlZ2FjeSBDb2FsIGxhc3QgKGhpZ2ggY2FyYm9uIGZhbGxiYWNrKVxuICAgICAgaWYgKHJlbWFpbmluZyA+IDAgJiYgY29uZmlnLmNvYWwgPiAwKSB7XG4gICAgICAgIGNvYWxNVyA9IE1hdGgubWluKHJlbWFpbmluZywgY29uZmlnLmNvYWwpO1xuICAgICAgICByZW1haW5pbmcgLT0gY29hbE1XO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGh5ZHJvTVcgPSBoeWRyb01pbk1XICsgaHlkcm9EaXNwYXRjaE1XO1xuICAgIGNvbnN0IHRvdGFsU3VwcGx5TVcgPSBudWNsZWFyTVcgKyBjb2FsTVcgKyBoeWRyb01XICsgZW1lcmdlbmN5SHlkcm9NVyArIHdpbmRNVyArIHNvbGFyTVcgKyBiYXR0ZXJ5RGlzY2hhcmdlTVc7XG4gICAgY29uc3QgZGVmaWNpdE1XID0gTWF0aC5tYXgoMCwgZGVtYW5kTVcgLSB0b3RhbFN1cHBseU1XKTtcblxuICAgIC8vIEZyZXF1ZW5jeSAmIGdyaWQgc3RhYmlsaXR5IHBoeXNpY3NcbiAgICBjb25zdCBicm93bm91dCA9IGRlZmljaXRNVyA+IDYwO1xuICAgIGlmIChicm93bm91dCkge1xuICAgICAgYnJvd25vdXRIb3VycysrO1xuICAgICAgbWF4RGVmaWNpdE1XID0gTWF0aC5tYXgobWF4RGVmaWNpdE1XLCBkZWZpY2l0TVcpO1xuICAgICAgY29uc3Qgc2V2ZXJpdHkgPSBNYXRoLm1pbigxLCBkZWZpY2l0TVcgLyAxNDAwKTtcbiAgICAgIHN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHN0YWJpbGl0eSAtICgxNCArIHNldmVyaXR5ICogMzQpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGxlIHN0YWJpbGl0eSByZWNvdmVyeSB3aGVuIHN1cHBseSBtZWV0cyBkZW1hbmQgY2xlYW5seVxuICAgICAgc3RhYmlsaXR5ID0gTWF0aC5taW4oMTAwLCBzdGFiaWxpdHkgKyA0KTtcbiAgICB9XG5cbiAgICBtaW5TdGFiaWxpdHlQY3QgPSBNYXRoLm1pbihtaW5TdGFiaWxpdHlQY3QsIHN0YWJpbGl0eSk7XG5cbiAgICBpZiAoYmxhY2tvdXRIb3VyID09PSBudWxsICYmIChzdGFiaWxpdHkgPD0gMzUgfHwgZGVmaWNpdE1XID49IDE1MDAgfHwgYnJvd25vdXRIb3VycyA+PSA0KSkge1xuICAgICAgYmxhY2tvdXRIb3VyID0gaDtcbiAgICB9XG5cbiAgICBjb25zdCBmcmVxdWVuY3lIeiA9IGJyb3dub3V0XG4gICAgICA/IE1hdGgubWF4KDU4LjQsIDYwLjAgLSAoZGVmaWNpdE1XIC8gZGVtYW5kTVcpICogOS41KVxuICAgICAgOiA2MC4wO1xuXG4gICAgLy8gQWNjdW11bGF0ZSBlbmVyZ3kgJiB2YXJpYWJsZSBjb3N0XG4gICAgdG90YWxEZW1hbmRNV2ggKz0gZGVtYW5kTVc7XG4gICAgY29uc3QgZGVsaXZlcmVkQ2xlYW4gPSBNYXRoLm1heCgwLCBkZW1hbmRNVyAtIGRlZmljaXRNVyAtIGNvYWxNVyk7XG4gICAgdG90YWxDbGVhbk1XaCArPSBkZWxpdmVyZWRDbGVhbjtcbiAgICB0b3RhbENvYWxNV2ggKz0gY29hbE1XO1xuXG4gICAgdG90YWxWYXJDb3N0ICs9XG4gICAgICBoeWRyb01XICogQ09TVF9WQVJfUEVSX01XSC5oeWRybyArXG4gICAgICBudWNsZWFyTVcgKiBDT1NUX1ZBUl9QRVJfTVdILm51Y2xlYXIgK1xuICAgICAgY29hbE1XICogQ09TVF9WQVJfUEVSX01XSC5jb2FsO1xuXG4gICAgY29uc3QgYmF0dGVyeVNvY1BjdCA9IGNvbmZpZy5iYXR0ZXJ5TVdoID4gMCA/IChiYXR0ZXJ5U29jTVdoIC8gY29uZmlnLmJhdHRlcnlNV2gpICogMTAwIDogMDtcblxuICAgIGhvdXJzLnB1c2goe1xuICAgICAgaG91cjogaCxcbiAgICAgIGRlbWFuZE1XLFxuICAgICAgYmFzZURlbWFuZE1XLFxuICAgICAgbnVjbGVhck1XLFxuICAgICAgY29hbE1XLFxuICAgICAgaHlkcm9NVyxcbiAgICAgIGVtZXJnZW5jeUh5ZHJvTVcsXG4gICAgICB3aW5kTVcsXG4gICAgICBzb2xhck1XLFxuICAgICAgYmF0dGVyeURpc2NoYXJnZU1XLFxuICAgICAgYmF0dGVyeUNoYXJnZU1XLFxuICAgICAgYmF0dGVyeVNvY01XaCxcbiAgICAgIGJhdHRlcnlTb2NQY3QsXG4gICAgICBjdXJ0YWlsZWRNVyxcbiAgICAgIHRvdGFsU3VwcGx5TVcsXG4gICAgICBkZWZpY2l0TVcsXG4gICAgICBmcmVxdWVuY3lIeixcbiAgICAgIGJyb3dub3V0LFxuICAgICAgYWN0aXZlRXZlbnQsXG4gICAgfSk7XG4gIH1cblxuICAvLyBEYWlseSBmaXhlZCBjYXBpdGFsIGNvc3RzXG4gIGNvbnN0IGZpeGVkQ29zdCA9XG4gICAgY29uZmlnLnNvbGFyICogQ09TVF9GSVhFRF9QRVJfTVdfREFZLnNvbGFyICtcbiAgICBjb25maWcud2luZCAqIENPU1RfRklYRURfUEVSX01XX0RBWS53aW5kICtcbiAgICBjb25maWcuaHlkcm8gKiBDT1NUX0ZJWEVEX1BFUl9NV19EQVkuaHlkcm8gK1xuICAgIGNvbmZpZy5udWNsZWFyICogQ09TVF9GSVhFRF9QRVJfTVdfREFZLm51Y2xlYXIgK1xuICAgIGNvbmZpZy5jb2FsICogQ09TVF9GSVhFRF9QRVJfTVdfREFZLmNvYWwgK1xuICAgIGNvbmZpZy5iYXR0ZXJ5TVdoICogQkFUVEVSWV9DT1NUX1BFUl9NV0hfREFZICtcbiAgICBkaXNwYXRjaC5oeWRyb1JlbGVhc2VIb3Vycy5sZW5ndGggKiBFTUVSR0VOQ1lfSFlEUk9fVVNFX0NPU1Q7XG5cbiAgY29uc3QgZGVsaXZlcmVkTVdoID0gTWF0aC5tYXgoMSwgdG90YWxEZW1hbmRNV2gpO1xuICBjb25zdCBnZW5MY29lID0gKGZpeGVkQ29zdCArIHRvdGFsVmFyQ29zdCkgLyAoZGVsaXZlcmVkTVdoICogMTAwMCk7XG4gIGNvbnN0IGxjb2VQZXJLd2ggPSBnZW5MY29lICsgR1JJRF9URF9CQVNFX1BFUl9LV0ggKyAoZGlzcGF0Y2gubG9hZFNoaWZ0aW5nID8gTE9BRF9TSElGVF9GRUVfUEVSX0tXSCA6IDApO1xuICBjb25zdCBob3VzZWhvbGRNb250aGx5QmlsbCA9IE1hdGgucm91bmQobGNvZVBlckt3aCAqIEhPVVNFSE9MRF9NT05USExZX0tXSCk7XG5cbiAgLy8gQ2FyYm9uIHJlZHVjdGlvbiB2cyBiYXNlbGluZSBjb2FsIGdyaWRcbiAgY29uc3QgYWN0dWFsQ08yID0gdG90YWxDb2FsTVdoICogMTAwMCAqIENPQUxfQ08yX0dfUEVSX0tXSDtcbiAgY29uc3QgYmFzZWxpbmVDTzIgPSBkZWxpdmVyZWRNV2ggKiAxMDAwICogQkFTRUxJTkVfQ08yX0dfUEVSX0tXSDtcbiAgY29uc3QgY2FyYm9uUmVkdWN0aW9uUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAoMSAtIGFjdHVhbENPMiAvIGJhc2VsaW5lQ08yKSAqIDEwMCkpO1xuXG4gIGNvbnN0IHBhc3NlZFJlbGlhYmlsaXR5ID0gYmxhY2tvdXRIb3VyID09PSBudWxsICYmIGJyb3dub3V0SG91cnMgPD0gMSAmJiBtaW5TdGFiaWxpdHlQY3QgPj0gNjA7XG4gIGNvbnN0IHBhc3NlZEJ1ZGdldCA9IGxjb2VQZXJLd2ggPD0gc2NlbmFyaW8uYnVkZ2V0Q2FwTGNvZSArIDAuMDAwNDtcbiAgY29uc3QgcGFzc2VkQ2FyYm9uID0gY2FyYm9uUmVkdWN0aW9uUGN0ID49IHNjZW5hcmlvLmNhcmJvblRhcmdldFBjdCAtIDAuMTtcbiAgY29uc3Qgd29uID0gcGFzc2VkUmVsaWFiaWxpdHkgJiYgcGFzc2VkQnVkZ2V0ICYmIHBhc3NlZENhcmJvbjtcblxuICBsZXQgZmFpbFJlYXNvbjogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGlmICghcGFzc2VkUmVsaWFiaWxpdHkpIHtcbiAgICBmYWlsUmVhc29uID0gYmxhY2tvdXRIb3VyICE9PSBudWxsXG4gICAgICA/IGBSZWdpb25hbCBibGFja291dCB0cmlnZ2VyZWQgYXQgJHtTdHJpbmcoYmxhY2tvdXRIb3VyKS5wYWRTdGFydCgyLCAnMCcpfTowMCBkdWUgdG8gZHVzayBzdXBwbHkgc2hvcnRmYWxsICgke01hdGgucm91bmQobWF4RGVmaWNpdE1XKS50b0xvY2FsZVN0cmluZygpfSBNVyBkZWZpY2l0KS5gXG4gICAgICA6IGBHcmlkIHN1ZmZlcmVkICR7YnJvd25vdXRIb3Vyc30gYnJvd25vdXQgaG91cnMuIEFkZCBiYXR0ZXJ5IHN0b3JhZ2UsIGRpc3BhdGNoYWJsZSBwb3dlciwgb3IgZmlyZSBFbWVyZ2VuY3kgSHlkcm8gZHVyaW5nIGR1c2sgZHJvcHMuYDtcbiAgfSBlbHNlIGlmICghcGFzc2VkQ2FyYm9uKSB7XG4gICAgZmFpbFJlYXNvbiA9IGBDYXJib24gcmVkdWN0aW9uIHJlYWNoZWQgJHtjYXJib25SZWR1Y3Rpb25QY3QudG9GaXhlZCgxKX0lLCBzaG9ydCBvZiB0aGUgJHtzY2VuYXJpby5jYXJib25UYXJnZXRQY3R9JSB0YXJnZXQuIExvd2VyIENvYWwgTVcgYW5kIGV4cGFuZCByZW5ld2FibGVzLmA7XG4gIH0gZWxzZSBpZiAoIXBhc3NlZEJ1ZGdldCkge1xuICAgIGZhaWxSZWFzb24gPSBgTENPRSBjb3N0IGhpdCAkJHtsY29lUGVyS3doLnRvRml4ZWQoMyl9L2tXaCwgZXhjZWVkaW5nIHRoZSAkJHtzY2VuYXJpby5idWRnZXRDYXBMY29lLnRvRml4ZWQoMyl9L2tXaCBob3VzZWhvbGQgYnVkZ2V0IGNhcC4gVHJpbSBleGNlc3MgY2FwYWNpdHkuYDtcbiAgfVxuXG4gIC8vIFN0YXIgcmF0aW5nICYgc2NvcmVcbiAgbGV0IHN0YXJzID0gMDtcbiAgbGV0IHNjb3JlID0gMDtcbiAgaWYgKHdvbikge1xuICAgIHN0YXJzID0gMTtcbiAgICBjb25zdCBidWRnZXRNYXJnaW4gPSBzY2VuYXJpby5idWRnZXRDYXBMY29lIC0gbGNvZVBlckt3aDtcbiAgICBjb25zdCBjYXJib25NYXJnaW4gPSBjYXJib25SZWR1Y3Rpb25QY3QgLSBzY2VuYXJpby5jYXJib25UYXJnZXRQY3Q7XG4gICAgaWYgKGJyb3dub3V0SG91cnMgPT09IDAgJiYgKGJ1ZGdldE1hcmdpbiA+PSAwLjAwNCB8fCBjYXJib25NYXJnaW4gPj0gNikpIHN0YXJzID0gMjtcbiAgICBpZiAoYnJvd25vdXRIb3VycyA9PT0gMCAmJiBidWRnZXRNYXJnaW4gPj0gMC4wMDggJiYgY2FyYm9uTWFyZ2luID49IDEwKSBzdGFycyA9IDM7XG4gICAgc2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgICAgMTAwMCArXG4gICAgICBtaW5TdGFiaWxpdHlQY3QgKiA2ICtcbiAgICAgIE1hdGgubWF4KDAsIGJ1ZGdldE1hcmdpbikgKiA0NTAwMCArXG4gICAgICBNYXRoLm1heCgwLCBjYXJib25NYXJnaW4pICogMjggK1xuICAgICAgc3RhcnMgKiAyNTAsXG4gICAgKTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgaG91cnMsXG4gICAgdG90YWxEZW1hbmRNV2gsXG4gICAgdG90YWxDbGVhbk1XaCxcbiAgICB0b3RhbENvYWxNV2gsXG4gICAgbGNvZVBlckt3aCxcbiAgICBob3VzZWhvbGRNb250aGx5QmlsbCxcbiAgICBjYXJib25SZWR1Y3Rpb25QY3QsXG4gICAgYnJvd25vdXRIb3VycyxcbiAgICBtYXhEZWZpY2l0TVcsXG4gICAgbWluU3RhYmlsaXR5UGN0LFxuICAgIGZpbmFsU3RhYmlsaXR5UGN0OiBzdGFiaWxpdHksXG4gICAgYmxhY2tvdXRIb3VyLFxuICAgIHBhc3NlZFJlbGlhYmlsaXR5LFxuICAgIHBhc3NlZEJ1ZGdldCxcbiAgICBwYXNzZWRDYXJib24sXG4gICAgd29uLFxuICAgIHN0YXJzLFxuICAgIHNjb3JlLFxuICAgIGZhaWxSZWFzb24sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEdyaWRBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR3JpZFJlbmRlcmVyLCBsb2FkUmVuZGVyZXJBc3NldHMgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IFNDRU5BUklPUywgZ2V0U2NlbmFyaW9CeUlkIH0gZnJvbSAnLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHsgaXNCYXR0ZXJ5U3VyZ2VBY3RpdmUsIGlzRW1lcmdlbmN5SHlkcm9BY3RpdmUsIHNpbXVsYXRlRGF5IH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlRGlzcGF0Y2hTdGF0ZSxcbiAgRGF5U2ltdWxhdGlvblJlc3VsdCxcbiAgR2FtZVNjcmVlbixcbiAgUmVzb3VyY2VDb25maWcsXG4gIFJlc291cmNlS2V5LFxuICBTYXZlRGF0YSxcbiAgU2NlbmFyaW9EZWYsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZFNjZW5hcmlvSW5kZXg6IDAsXG4gIGJlc3RTdGFyczoge30sXG4gIGJlc3RTY29yZToge30sXG4gIHRvdGFsU2NvcmU6IDAsXG59O1xuXG5pbnRlcmZhY2UgUmVzb3VyY2VNZXRhIHtcbiAga2V5OiBSZXNvdXJjZUtleTtcbiAgbGFiZWw6IHN0cmluZztcbiAgdW5pdDogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xuICBpY29uOiBzdHJpbmc7XG4gIHRhZzogc3RyaW5nO1xufVxuXG5jb25zdCBSRVNPVVJDRV9NRVRBOiBSZXNvdXJjZU1ldGFbXSA9IFtcbiAgeyBrZXk6ICdzb2xhcicsIGxhYmVsOiAnU29sYXIgUFYnLCB1bml0OiAnTVcnLCBjb2xvcjogJyNmYmJmMjQnLCBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9zb2xhci5wbmcnLCB0YWc6ICcwIENPXHUyMDgyIFx1MjAyMiBNaWRkYXkgcGVhaycgfSxcbiAgeyBrZXk6ICd3aW5kJywgbGFiZWw6ICdXaW5kIEZhcm0nLCB1bml0OiAnTVcnLCBjb2xvcjogJyMzOGJkZjgnLCBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl93aW5kLnBuZycsIHRhZzogJzAgQ09cdTIwODIgXHUyMDIyIEV2ZW5pbmcgYnJlZXplJyB9LFxuICB7IGtleTogJ2JhdHRlcnlNV2gnLCBsYWJlbDogJ0dyaWQgQmF0dGVyeScsIHVuaXQ6ICdNV2gnLCBjb2xvcjogJyM0YWRlODAnLCBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9iYXR0ZXJ5LnBuZycsIHRhZzogJzAgQ09cdTIwODIgXHUyMDIyIER1c2sgYnJpZGdlJyB9LFxuICB7IGtleTogJ2h5ZHJvJywgbGFiZWw6ICdIeWRybyBEYW0nLCB1bml0OiAnTVcnLCBjb2xvcjogJyMyZGQ0YmYnLCBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9oeWRyby5wbmcnLCB0YWc6ICcwIENPXHUyMDgyIFx1MjAyMiBEaXNwYXRjaGFibGUnIH0sXG4gIHsga2V5OiAnbnVjbGVhcicsIGxhYmVsOiAnTnVjbGVhcicsIHVuaXQ6ICdNVycsIGNvbG9yOiAnIzhiNWNmNicsIGljb246ICdhc3NldHMvc3ByaXRlcy9pY29uX251Y2xlYXIucG5nJywgdGFnOiAnMCBDT1x1MjA4MiBcdTIwMjIgMjRoIGJhc2Vsb2FkJyB9LFxuICB7IGtleTogJ2NvYWwnLCBsYWJlbDogJ0xlZ2FjeSBDb2FsJywgdW5pdDogJ01XJywgY29sb3I6ICcjZWE1ODBjJywgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fY29hbC5wbmcnLCB0YWc6ICdIaWdoIENPXHUyMDgyIFx1MjAyMiBDaGVhcCcgfSxcbl07XG5cbmNsYXNzIENsZWFuR3JpZEFwcCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlciE6IEdyaWRSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBHcmlkQXVkaW8oKTtcblxuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgbW9kZTogJ3BsYW4nIHwgJ3J1bm5pbmcnIHwgJ3BhdXNlZCcgfCAnZmluaXNoZWQnID0gJ3BsYW4nO1xuXG4gIHByaXZhdGUgc2NlbmFyaW86IFNjZW5hcmlvRGVmID0gU0NFTkFSSU9TWzBdO1xuICBwcml2YXRlIHNlbGVjdGVkVGl0bGVTY2VuYXJpb0lkOiBzdHJpbmcgPSBTQ0VOQVJJT1NbMF0uaWQ7XG4gIHByaXZhdGUgY29uZmlnOiBSZXNvdXJjZUNvbmZpZyA9IHsgLi4uU0NFTkFSSU9TWzBdLmluaXRpYWxDb25maWcgfTtcbiAgcHJpdmF0ZSBkaXNwYXRjaDogQWN0aXZlRGlzcGF0Y2hTdGF0ZSA9IHtcbiAgICBsb2FkU2hpZnRpbmc6IGZhbHNlLFxuICAgIGh5ZHJvUmVsZWFzZUhvdXJzOiBbXSxcbiAgICBiYXR0ZXJ5U3VyZ2VIb3VyczogW10sXG4gICAgZXZlbnRzRW5hYmxlZDogdHJ1ZSxcbiAgfTtcbiAgcHJpdmF0ZSBzaW1SZXN1bHQ6IERheVNpbXVsYXRpb25SZXN1bHQ7XG5cbiAgcHJpdmF0ZSBjdXJyZW50SG91ciA9IDEyO1xuICBwcml2YXRlIHNpbVNwZWVkID0gMTsgLy8gMXggPSAxLjQgaG91cnMvc2VjLCAyeCA9IDIuOCBob3Vycy9zZWMsIDR4ID0gNS42IGhvdXJzL3NlY1xuICBwcml2YXRlIHRpbWVTZWMgPSAwO1xuICBwcml2YXRlIGxhc3RSYWZNcyA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGlzU2NydWJiaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdEFsZXJ0RXZlbnRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFdhcm5Ib3VyID0gLTE7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRQb2xsID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxSZXN1bHRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsSGVscE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsU2NlbmFyaW9HcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjZW5hcmlvLWdyaWQnKSE7XG4gIHByaXZhdGUgZWxSZXNvdXJjZUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzb3VyY2UtbGlzdCcpITtcbiAgcHJpdmF0ZSBlbFN0YWdlQ29sID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWNvbCcpITtcbiAgcHJpdmF0ZSBlbERpc3BhdGNoRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNwYXRjaC1kb2NrJykhO1xuICBwcml2YXRlIGVsRXZlbnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtYmFubmVyJykhO1xuICBwcml2YXRlIGVsRXZlbnRUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtdGFnJykhO1xuICBwcml2YXRlIGVsRXZlbnRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBlbEh1ZEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby1iYWRnZScpITtcbiAgcHJpdmF0ZSBlbEh1ZE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjZW5hcmlvLW5hbWUnKSE7XG4gIHByaXZhdGUgZWxIdWRDbG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2xvY2snKSE7XG4gIHByaXZhdGUgZWxIdWRQaGFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UnKSE7XG4gIHByaXZhdGUgZWxDb25zb2xlUGVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25zb2xlLXBlYWsnKSE7XG5cbiAgcHJpdmF0ZSBlbEdhdWdlU3RhYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYXVnZS1zdGFiaWxpdHknKSE7XG4gIHByaXZhdGUgZWxWYWxTdGFiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zdGFiaWxpdHknKSE7XG4gIHByaXZhdGUgZWxCYXJTdGFiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1zdGFiaWxpdHknKSE7XG4gIHByaXZhdGUgZWxTdWJGcmVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1mcmVxJykhO1xuICBwcml2YXRlIGVsU3ViQnJvd25vdXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1icm93bm91dHMnKSE7XG5cbiAgcHJpdmF0ZSBlbEdhdWdlQ29zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYXVnZS1jb3N0JykhO1xuICBwcml2YXRlIGVsVmFsQ29zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29zdCcpITtcbiAgcHJpdmF0ZSBlbEJhckNvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWNvc3QnKSE7XG4gIHByaXZhdGUgZWxNYXJrQ29zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXJrLWNvc3QnKSE7XG4gIHByaXZhdGUgZWxTdWJCaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1iaWxsJykhO1xuICBwcml2YXRlIGVsU3ViQ2FwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1jYXAnKSE7XG5cbiAgcHJpdmF0ZSBlbEdhdWdlQ2FyYm9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhdWdlLWNhcmJvbicpITtcbiAgcHJpdmF0ZSBlbFZhbENhcmJvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY2FyYm9uJykhO1xuICBwcml2YXRlIGVsQmFyQ2FyYm9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1jYXJib24nKSE7XG4gIHByaXZhdGUgZWxNYXJrQ2FyYm9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcmstY2FyYm9uJykhO1xuICBwcml2YXRlIGVsU3ViVGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi10YXJnZXQnKSE7XG5cbiAgcHJpdmF0ZSBidG5SdW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJ1bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGVlZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkh5ZHJvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oeWRybycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSHlkcm9QaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h5ZHJvLXBpcHMnKSE7XG4gIHByaXZhdGUgYnRuQmF0dFN1cmdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1iYXR0LXN1cmdlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTG9hZFNoaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2FkLXNoaWZ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVzb3VyY2VDb250cm9scyA9IG5ldyBNYXA8XG4gICAgUmVzb3VyY2VLZXksXG4gICAgeyBzbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7IHZhbEVsOiBIVE1MRWxlbWVudDsgY2FyZDogSFRNTEVsZW1lbnQ7IG1pbnVzOiBIVE1MQnV0dG9uRWxlbWVudDsgcGx1czogSFRNTEJ1dHRvbkVsZW1lbnQgfVxuICA+KCk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JpZC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnNpbVJlc3VsdCA9IHNpbXVsYXRlRGF5KHRoaXMuc2NlbmFyaW8sIHRoaXMuY29uZmlnLCB0aGlzLmRpc3BhdGNoKTtcbiAgfVxuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcblxuICAgIC8vIExvYWQgc2F2ZWQgcHJvZ3Jlc3Mgc2FmZWx5XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PignY2xlYW5fZ3JpZF9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAuLi5yYXcsXG4gICAgICB1bmxvY2tlZFNjZW5hcmlvSW5kZXg6IE51bWJlci5pc0Zpbml0ZShyYXc/LnVubG9ja2VkU2NlbmFyaW9JbmRleClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgcmF3LnVubG9ja2VkU2NlbmFyaW9JbmRleCEpKVxuICAgICAgICA6IDAsXG4gICAgICBiZXN0U3RhcnM6IHJhdz8uYmVzdFN0YXJzICYmIHR5cGVvZiByYXcuYmVzdFN0YXJzID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RTdGFycyB9IDoge30sXG4gICAgICBiZXN0U2NvcmU6IHJhdz8uYmVzdFNjb3JlICYmIHR5cGVvZiByYXcuYmVzdFNjb3JlID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RTY29yZSB9IDoge30sXG4gICAgICB0b3RhbFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py50b3RhbFNjb3JlKSA/IHJhdy50b3RhbFNjb3JlISA6IDAsXG4gICAgfTtcblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgY2xlYW5fZ3JpZF9zYXZlOiB0aGlzLnNhdmVEYXRhIH0pLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICB9KTtcblxuICAgIGNvbnN0IGFzc2V0cyA9IGF3YWl0IGxvYWRSZW5kZXJlckFzc2V0cygpO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgR3JpZFJlbmRlcmVyKHRoaXMuY2FudmFzLCBhc3NldHMpO1xuXG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXQoKTtcbiAgICB0aGlzLmJ1aWxkU2NlbmFyaW9DYXJkcygpO1xuICAgIHRoaXMuYnVpbGRSZXNvdXJjZUNvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW8odGhpcy5zY2VuYXJpby5pZCwgZmFsc2UpO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LmFkZCgnb24tdGl0bGUnKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcblxuICAgIHRoaXMubGFzdFJhZk1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLm9uRnJhbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNjZW5hcmlvQ2FyZHMoKTogdm9pZCB7XG4gICAgdGhpcy5lbFNjZW5hcmlvR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBTQ0VOQVJJT1MuZm9yRWFjaCgoc2MpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc2NlbmFyaW8tY2FyZCcgKyAoc2MuaWQgPT09IHRoaXMuc2VsZWN0ZWRUaXRsZVNjZW5hcmlvSWQgPyAnIHNlbGVjdGVkJyA6ICcnKTtcbiAgICAgIGNvbnN0IHN0YXJzID0gdGhpcy5zYXZlRGF0YS5iZXN0U3RhcnNbc2MuaWRdID8/IDA7XG4gICAgICBjb25zdCBzdGFyU3RyID0gc3RhcnMgPiAwID8gJ1x1MjYwNScucmVwZWF0KHN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gc3RhcnMpIDogJ05FVyc7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic2MtaGVhZFwiPlxuICAgICAgICAgIDxzcGFuPiR7c2MuYmFkZ2V9IFx1MDBCNyAke3NjLm5hbWV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2Mtc3RhcnNcIj4ke3N0YXJTdHJ9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNjLW1ldGFcIj5DT1x1MjA4MiBcdTIyNjUgJHtzYy5jYXJib25UYXJnZXRQY3R9JSBcdTAwQjcgQ2FwICQke3NjLmJ1ZGdldENhcExjb2UudG9GaXhlZCgzKX0va1doIFx1MDBCNyBQZWFrICR7KHNjLnBlYWtEZW1hbmRNVyAvIDEwMDApLnRvRml4ZWQoMSl9IEdXPC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIDAuNDUpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGl0bGVTY2VuYXJpb0lkID0gc2MuaWQ7XG4gICAgICAgIHRoaXMubG9hZFNjZW5hcmlvKHNjLmlkLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuYnVpbGRTY2VuYXJpb0NhcmRzKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTY2VuYXJpb0dyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSZXNvdXJjZUNvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxSZXNvdXJjZUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5yZXNvdXJjZUNvbnRyb2xzLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IG1ldGEgb2YgUkVTT1VSQ0VfTUVUQSkge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAncmVzb3VyY2UtY2FyZCc7XG5cbiAgICAgIGNvbnN0IGJvdW5kcyA9IHRoaXMuc2NlbmFyaW8uYm91bmRzW21ldGEua2V5XTtcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMuY29uZmlnW21ldGEua2V5XTtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXMtdG9wXCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cInJlcy1pY29uXCIgc3JjPVwiJHttZXRhLmljb259XCIgYWx0PVwiJHttZXRhLmxhYmVsfVwiIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlcy1tZXRhXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVzLW5hbWUtcm93XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVzLW5hbWVcIj48c3BhbiBjbGFzcz1cInJlcy1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttZXRhLmNvbG9yfTtcIj48L3NwYW4+JHttZXRhLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXMtdmFsdWVcIiBkYXRhLXZhbD4ke3ZhbC50b0xvY2FsZVN0cmluZygpfSAke21ldGEudW5pdH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXMtdGFnc1wiPlxuICAgICAgICAgICAgICA8c3Bhbj4ke21ldGEudGFnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gZGF0YS1jYXA+TWF4ICR7KGJvdW5kcy5tYXggLyAxMDAwKS50b0ZpeGVkKDEpfWs8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXMtY29udHJvbHNcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1taW51cyBhcmlhLWxhYmVsPVwiRGVjcmVhc2UgJHttZXRhLmxhYmVsfVwiPlx1MjIxMjwvYnV0dG9uPlxuICAgICAgICAgIDxpbnB1dCB0eXBlPVwicmFuZ2VcIiBjbGFzcz1cInJlcy1zbGlkZXJcIiBtaW49XCIke2JvdW5kcy5taW59XCIgbWF4PVwiJHtib3VuZHMubWF4fVwiIHN0ZXA9XCIke2JvdW5kcy5zdGVwfVwiIHZhbHVlPVwiJHt2YWx9XCIgc3R5bGU9XCJhY2NlbnQtY29sb3I6JHttZXRhLmNvbG9yfTtcIiAvPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic3RlcC1idG5cIiBkYXRhLXBsdXMgYXJpYS1sYWJlbD1cIkluY3JlYXNlICR7bWV0YS5sYWJlbH1cIj4rPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3Qgc2xpZGVyID0gY2FyZC5xdWVyeVNlbGVjdG9yKCcucmVzLXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICBjb25zdCB2YWxFbCA9IGNhcmQucXVlcnlTZWxlY3RvcignW2RhdGEtdmFsXScpIGFzIEhUTUxFbGVtZW50O1xuICAgICAgY29uc3QgbWludXMgPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLW1pbnVzXScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgICAgY29uc3QgcGx1cyA9IGNhcmQucXVlcnlTZWxlY3RvcignW2RhdGEtcGx1c10nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgICAgY29uc3QgYXBwbHlWYWwgPSAobmV4dDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLnNjZW5hcmlvLmJvdW5kc1ttZXRhLmtleV07XG4gICAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChiLm1pbiwgTWF0aC5taW4oYi5tYXgsIE1hdGgucm91bmQobmV4dCAvIGIuc3RlcCkgKiBiLnN0ZXApKTtcbiAgICAgICAgaWYgKHRoaXMuY29uZmlnW21ldGEua2V5XSAhPT0gY2xhbXBlZCkge1xuICAgICAgICAgIHRoaXMuY29uZmlnW21ldGEua2V5XSA9IGNsYW1wZWQ7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIDAuMzUpO1xuICAgICAgICAgIHRoaXMucmVjb21wdXRlU2ltdWxhdGlvbigpO1xuICAgICAgICAgIHRoaXMuc3luY1Jlc291cmNlVUkoKTtcbiAgICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcblxuICAgICAgc2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4gYXBwbHlWYWwoTnVtYmVyKHNsaWRlci52YWx1ZSkpKTtcbiAgICAgIG1pbnVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYXBwbHlWYWwodGhpcy5jb25maWdbbWV0YS5rZXldIC0gdGhpcy5zY2VuYXJpby5ib3VuZHNbbWV0YS5rZXldLnN0ZXApKTtcbiAgICAgIHBsdXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhcHBseVZhbCh0aGlzLmNvbmZpZ1ttZXRhLmtleV0gKyB0aGlzLnNjZW5hcmlvLmJvdW5kc1ttZXRhLmtleV0uc3RlcCkpO1xuXG4gICAgICB0aGlzLnJlc291cmNlQ29udHJvbHMuc2V0KG1ldGEua2V5LCB7IHNsaWRlciwgdmFsRWwsIGNhcmQsIG1pbnVzLCBwbHVzIH0pO1xuICAgICAgdGhpcy5lbFJlc291cmNlTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgLy8gU3RhcnQgQ1RBIG9uIFRpdGxlIHNjcmVlblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJywgMC42KTtcbiAgICAgIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNlbGVjdGVkVGl0bGVTY2VuYXJpb0lkKTtcbiAgICB9KTtcblxuICAgIC8vIFNjZW5hcmlvIG1lbnUgYnV0dG9uIGluIHRvcCBiYXJcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjZW5hcmlvLW1lbnUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCAwLjQ1KTtcbiAgICAgIHRoaXMubW9kZSA9ICdwYXVzZWQnO1xuICAgICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgICAgdGhpcy5idWlsZFNjZW5hcmlvQ2FyZHMoKTtcbiAgICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgdGhpcy5lbFJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICB9KTtcblxuICAgIC8vIFRyYW5zcG9ydCBidXR0b25zXG4gICAgdGhpcy5idG5SdW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRvZ2dsZVJ1blBhdXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0aWNrJywgMC40NSk7XG4gICAgICB0aGlzLnNpbVNwZWVkID0gdGhpcy5zaW1TcGVlZCA9PT0gMSA/IDIgOiB0aGlzLnNpbVNwZWVkID09PSAyID8gNCA6IDE7XG4gICAgICB0aGlzLmJ0blNwZWVkLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW1TcGVlZH14YDtcbiAgICB9KTtcblxuICAgIC8vIEFjdGl2ZSBkaXNwYXRjaCBidXR0b25zXG4gICAgdGhpcy5idG5IeWRyby5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudHJpZ2dlckh5ZHJvKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkJhdHRTdXJnZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudHJpZ2dlckJhdHRlcnlTdXJnZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Mb2FkU2hpZnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRvZ2dsZUxvYWRTaGlmdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVXRpbGl0eSBidXR0b25zXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCAwLjQ1KTtcbiAgICAgIHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1oZWxwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0aWNrJywgMC40NSk7XG4gICAgICB0aGlzLmVsSGVscE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJywgMC41KTtcbiAgICAgIHRoaXMucmVzZXREYXkoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVzdWx0IG1vZGFsIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1yZXRyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJywgMC41KTtcbiAgICAgIHRoaXMuZWxSZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMucmVzZXREYXkodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1uZXh0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGUnLCAwLjYpO1xuICAgICAgdGhpcy5lbFJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNjZW5hcmlvLmluZGV4ICsgMSkgJSBTQ0VOQVJJT1MubGVuZ3RoO1xuICAgICAgdGhpcy5zdGFydFNjZW5hcmlvKFNDRU5BUklPU1tuZXh0SWR4XS5pZCk7XG4gICAgfSk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBjaGFydCBzY3J1YmJpbmcgKHBvaW50ZXJkb3duIC8gcG9pbnRlcm1vdmUgLyBwb2ludGVydXApXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGggPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RDaGFydEhvdXIoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKGggIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmlzU2NydWJiaW5nID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAncnVubmluZycpIHRoaXMubW9kZSA9ICdwYXVzZWQnO1xuICAgICAgICB0aGlzLmN1cnJlbnRIb3VyID0gaDtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNTY3J1YmJpbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IGggPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RDaGFydEhvdXIoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKGggIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5jdXJyZW50SG91ciA9IGg7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kU2NydWIgPSAoKSA9PiB7XG4gICAgICB0aGlzLmlzU2NydWJiaW5nID0gZmFsc2U7XG4gICAgfTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmRTY3J1Yik7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZFNjcnViKTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCBpbnN0YW5jZW9mIEhUTUxJbnB1dEVsZW1lbnQpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNlbGVjdGVkVGl0bGVTY2VuYXJpb0lkKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ3Zpc2libGUnKSAmJiBlLmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZVJ1blBhdXNlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUgnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckh5ZHJvKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUInKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckJhdHRlcnlTdXJnZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlMJykge1xuICAgICAgICB0aGlzLnRvZ2dsZUxvYWRTaGlmdCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAncnVubmluZycpIHRoaXMubW9kZSA9ICdwYXVzZWQnO1xuICAgICAgICB0aGlzLmN1cnJlbnRIb3VyID0gTWF0aC5taW4oMjMsIE1hdGguZmxvb3IodGhpcy5jdXJyZW50SG91cikgKyAxKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3J1bm5pbmcnKSB0aGlzLm1vZGUgPSAncGF1c2VkJztcbiAgICAgICAgdGhpcy5jdXJyZW50SG91ciA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IodGhpcy5jdXJyZW50SG91cikgLSAxKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTY2VuYXJpbyhzY2VuYXJpb0lkPzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSBzY2VuYXJpb0lkID8/IHRoaXMuc2VsZWN0ZWRUaXRsZVNjZW5hcmlvSWQ7XG4gICAgdGhpcy5zZWxlY3RlZFRpdGxlU2NlbmFyaW9JZCA9IGlkO1xuICAgIHRoaXMubG9hZFNjZW5hcmlvKGlkLCBmYWxzZSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QucmVtb3ZlKCdvbi10aXRsZScpO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuZWxSZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsSGVscE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRTY2VuYXJpbyhpZDogc3RyaW5nLCBrZWVwQ29uZmlnOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpbyA9IGdldFNjZW5hcmlvQnlJZChpZCk7XG4gICAgaWYgKCFrZWVwQ29uZmlnKSB7XG4gICAgICB0aGlzLmNvbmZpZyA9IHsgLi4udGhpcy5zY2VuYXJpby5pbml0aWFsQ29uZmlnIH07XG4gICAgfVxuICAgIHRoaXMuZGlzcGF0Y2ggPSB7XG4gICAgICBsb2FkU2hpZnRpbmc6IGZhbHNlLFxuICAgICAgaHlkcm9SZWxlYXNlSG91cnM6IFtdLFxuICAgICAgYmF0dGVyeVN1cmdlSG91cnM6IFtdLFxuICAgICAgZXZlbnRzRW5hYmxlZDogdHJ1ZSxcbiAgICB9O1xuICAgIHRoaXMubW9kZSA9ICdwbGFuJztcbiAgICB0aGlzLmN1cnJlbnRIb3VyID0gMTg7IC8vIEZvY3VzIGluaXRpYWwgcGxheWhlYWQgcmlnaHQgb24gdGhlIGNyaXRpY2FsIGR1c2sgcGVhayFcbiAgICB0aGlzLmxhc3RBbGVydEV2ZW50SWQgPSBudWxsO1xuICAgIHRoaXMubGFzdFdhcm5Ib3VyID0gLTE7XG4gICAgdGhpcy5yZWNvbXB1dGVTaW11bGF0aW9uKCk7XG4gICAgdGhpcy5zeW5jUmVzb3VyY2VVSSgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldERheShrZWVwQ29uZmlnOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW8odGhpcy5zY2VuYXJpby5pZCwga2VlcENvbmZpZyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBydW5EYXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvLmlkKTtcbiAgICBpZiAodGhpcy5tb2RlID09PSAncGxhbicgfHwgdGhpcy5tb2RlID09PSAnZmluaXNoZWQnKSB7XG4gICAgICB0aGlzLmRpc3BhdGNoLmh5ZHJvUmVsZWFzZUhvdXJzID0gW107XG4gICAgICB0aGlzLmRpc3BhdGNoLmJhdHRlcnlTdXJnZUhvdXJzID0gW107XG4gICAgICB0aGlzLmN1cnJlbnRIb3VyID0gMDtcbiAgICAgIHRoaXMubGFzdEFsZXJ0RXZlbnRJZCA9IG51bGw7XG4gICAgICB0aGlzLmxhc3RXYXJuSG91ciA9IC0xO1xuICAgICAgdGhpcy5yZWNvbXB1dGVTaW11bGF0aW9uKCk7XG4gICAgfVxuICAgIHRoaXMubW9kZSA9ICdydW5uaW5nJztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScsIDAuNTUpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVJ1blBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdydW5uaW5nJykge1xuICAgICAgdGhpcy5tb2RlID0gJ3BhdXNlZCc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCAwLjQ1KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMubW9kZSA9ICdydW5uaW5nJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJywgMC41KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ydW5EYXkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VySHlkcm8oKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuZGlzcGF0Y2guaHlkcm9SZWxlYXNlSG91cnMubGVuZ3RoID49IHRoaXMuc2NlbmFyaW8uaHlkcm9SZXNlcnZlcykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgwLCBNYXRoLm1pbigyMywgTWF0aC5mbG9vcih0aGlzLmN1cnJlbnRIb3VyKSkpO1xuICAgIGlmIChpc0VtZXJnZW5jeUh5ZHJvQWN0aXZlKGgsIHRoaXMuZGlzcGF0Y2guaHlkcm9SZWxlYXNlSG91cnMpKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5kaXNwYXRjaC5oeWRyb1JlbGVhc2VIb3Vycy5wdXNoKGgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnaHlkcm8nLCAwLjc1KTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICB0aGlzLnJlY29tcHV0ZVNpbXVsYXRpb24oKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQmF0dGVyeVN1cmdlKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLmNvbmZpZy5iYXR0ZXJ5TVdoIDw9IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMjMsIE1hdGguZmxvb3IodGhpcy5jdXJyZW50SG91cikpKTtcbiAgICBpZiAoaXNCYXR0ZXJ5U3VyZ2VBY3RpdmUoaCwgdGhpcy5kaXNwYXRjaC5iYXR0ZXJ5U3VyZ2VIb3VycykpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5kaXNwYXRjaC5iYXR0ZXJ5U3VyZ2VIb3Vycy5sZW5ndGggPj0gMikgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuZGlzcGF0Y2guYmF0dGVyeVN1cmdlSG91cnMucHVzaChoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2JhdHRlcnknLCAwLjcpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgIHRoaXMucmVjb21wdXRlU2ltdWxhdGlvbigpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUxvYWRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLmRpc3BhdGNoLmxvYWRTaGlmdGluZyA9ICF0aGlzLmRpc3BhdGNoLmxvYWRTaGlmdGluZztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScsIDAuNTUpO1xuICAgIHRoaXMucmVjb21wdXRlU2ltdWxhdGlvbigpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVTaW11bGF0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltUmVzdWx0ID0gc2ltdWxhdGVEYXkodGhpcy5zY2VuYXJpbywgdGhpcy5jb25maWcsIHRoaXMuZGlzcGF0Y2gpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUmVzb3VyY2VVSSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsQ29uc29sZVBlYWsudGV4dENvbnRlbnQgPSBgUGVhazogJHsodGhpcy5zY2VuYXJpby5wZWFrRGVtYW5kTVcgLyAxMDAwKS50b0ZpeGVkKDEpfSBHV2A7XG4gICAgZm9yIChjb25zdCBtZXRhIG9mIFJFU09VUkNFX01FVEEpIHtcbiAgICAgIGNvbnN0IGN0cmwgPSB0aGlzLnJlc291cmNlQ29udHJvbHMuZ2V0KG1ldGEua2V5KTtcbiAgICAgIGlmICghY3RybCkgY29udGludWU7XG4gICAgICBjb25zdCBiID0gdGhpcy5zY2VuYXJpby5ib3VuZHNbbWV0YS5rZXldO1xuICAgICAgY29uc3QgdmFsID0gdGhpcy5jb25maWdbbWV0YS5rZXldO1xuICAgICAgY29uc3QgbG9ja2VkID0gYi5tYXggPT09IGIubWluO1xuICAgICAgY3RybC5zbGlkZXIubWluID0gU3RyaW5nKGIubWluKTtcbiAgICAgIGN0cmwuc2xpZGVyLm1heCA9IFN0cmluZyhiLm1heCk7XG4gICAgICBjdHJsLnNsaWRlci5zdGVwID0gU3RyaW5nKGIuc3RlcCk7XG4gICAgICBjdHJsLnNsaWRlci52YWx1ZSA9IFN0cmluZyh2YWwpO1xuICAgICAgY3RybC5zbGlkZXIuZGlzYWJsZWQgPSBsb2NrZWQ7XG4gICAgICBjdHJsLm1pbnVzLmRpc2FibGVkID0gbG9ja2VkIHx8IHZhbCA8PSBiLm1pbjtcbiAgICAgIGN0cmwucGx1cy5kaXNhYmxlZCA9IGxvY2tlZCB8fCB2YWwgPj0gYi5tYXg7XG4gICAgICBjdHJsLmNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgbG9ja2VkKTtcbiAgICAgIGN0cmwudmFsRWwudGV4dENvbnRlbnQgPSBsb2NrZWQgPyAnUkVUSVJFRCcgOiBgJHt2YWwudG9Mb2NhbGVTdHJpbmcoKX0gJHttZXRhLnVuaXR9YDtcbiAgICAgIGNvbnN0IGNhcEVsID0gY3RybC5jYXJkLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcF0nKTtcbiAgICAgIGlmIChjYXBFbCkgY2FwRWwudGV4dENvbnRlbnQgPSBsb2NrZWQgPyAnMCBNVyBDYXAnIDogYE1heCAkeyhiLm1heCAvIDEwMDApLnRvRml4ZWQoMSl9a2A7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGhJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbigyMywgTWF0aC5mbG9vcih0aGlzLmN1cnJlbnRIb3VyKSkpO1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbVJlc3VsdC5ob3Vyc1toSWR4XSA/PyB0aGlzLnNpbVJlc3VsdC5ob3Vyc1swXTtcblxuICAgIHRoaXMuZWxIdWRCYWRnZS50ZXh0Q29udGVudCA9IHRoaXMuc2NlbmFyaW8uYmFkZ2U7XG4gICAgdGhpcy5lbEh1ZE5hbWUudGV4dENvbnRlbnQgPSB0aGlzLnNjZW5hcmlvLm5hbWU7XG5cbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcigodGhpcy5jdXJyZW50SG91ciAtIE1hdGguZmxvb3IodGhpcy5jdXJyZW50SG91cikpICogNjApO1xuICAgIHRoaXMuZWxIdWRDbG9jay50ZXh0Q29udGVudCA9IGAke1N0cmluZyhoSWR4KS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgdGhpcy5lbEh1ZFBoYXNlLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMubW9kZSA9PT0gJ3J1bm5pbmcnID8gJ0xJVkUnIDogdGhpcy5tb2RlID09PSAncGF1c2VkJyA/ICdIT0xEJyA6IHRoaXMubW9kZSA9PT0gJ2ZpbmlzaGVkJyA/ICdET05FJyA6ICdQTEFOJztcblxuICAgIC8vIFN0YWJpbGl0eSBnYXVnZSAodXNlIHdvcnN0LXNvLWZhciBpbiBsaXZlIHJ1biwgb3IgcHJvamVjdGVkIGZ1bGwtZGF5IG1pbiBpbiBwbGFuIG1vZGUpXG4gICAgY29uc3Qgc3RhYlZhbCA9IE1hdGgucm91bmQodGhpcy5zaW1SZXN1bHQubWluU3RhYmlsaXR5UGN0KTtcbiAgICB0aGlzLmVsVmFsU3RhYi50ZXh0Q29udGVudCA9IGAke3N0YWJWYWx9JWA7XG4gICAgdGhpcy5lbEJhclN0YWIuc3R5bGUud2lkdGggPSBgJHtzdGFiVmFsfSVgO1xuICAgIHRoaXMuZWxCYXJTdGFiLnN0eWxlLmJhY2tncm91bmQgPSBzdGFiVmFsID49IDc1ID8gJ3ZhcigtLWxpbWUpJyA6IHN0YWJWYWwgPj0gNTAgPyAndmFyKC0tYW1iZXIpJyA6ICd2YXIoLS1jcmltc29uKSc7XG4gICAgdGhpcy5lbEdhdWdlU3RhYi5jbGFzc05hbWUgPSBgZ2F1Z2UtcGlsbCAke3N0YWJWYWwgPj0gNzUgPyAnc3RhdHVzLW9rJyA6IHN0YWJWYWwgPj0gNTAgPyAnc3RhdHVzLXdhcm4nIDogJ3N0YXR1cy1iYWQnfWA7XG4gICAgdGhpcy5lbFN1YkZyZXEudGV4dENvbnRlbnQgPSBgJHtzbmFwLmZyZXF1ZW5jeUh6LnRvRml4ZWQoMil9IEh6YDtcbiAgICB0aGlzLmVsU3ViQnJvd25vdXRzLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW1SZXN1bHQuYnJvd25vdXRIb3Vyc30gYnJvd25vdXQke3RoaXMuc2ltUmVzdWx0LmJyb3dub3V0SG91cnMgPT09IDEgPyAnJyA6ICdzJ31gO1xuXG4gICAgLy8gQ29zdCBMQ09FIGdhdWdlIChzY2FsZSAwLjA2Li4wLjE1ICQva1doKVxuICAgIGNvbnN0IGxjb2UgPSB0aGlzLnNpbVJlc3VsdC5sY29lUGVyS3doO1xuICAgIGNvbnN0IGNhcCA9IHRoaXMuc2NlbmFyaW8uYnVkZ2V0Q2FwTGNvZTtcbiAgICBjb25zdCBjb3N0UGN0ID0gTWF0aC5tYXgoNSwgTWF0aC5taW4oMTAwLCAoKGxjb2UgLSAwLjA1KSAvIDAuMTApICogMTAwKSk7XG4gICAgY29uc3QgY2FwUGN0ID0gTWF0aC5tYXgoNSwgTWF0aC5taW4oOTgsICgoY2FwIC0gMC4wNSkgLyAwLjEwKSAqIDEwMCkpO1xuICAgIHRoaXMuZWxWYWxDb3N0LnRleHRDb250ZW50ID0gYCQke2xjb2UudG9GaXhlZCgzKX0va1doYDtcbiAgICB0aGlzLmVsQmFyQ29zdC5zdHlsZS53aWR0aCA9IGAke2Nvc3RQY3R9JWA7XG4gICAgdGhpcy5lbEJhckNvc3Quc3R5bGUuYmFja2dyb3VuZCA9IHRoaXMuc2ltUmVzdWx0LnBhc3NlZEJ1ZGdldCA/ICd2YXIoLS1jeWFuKScgOiAndmFyKC0tY3JpbXNvbiknO1xuICAgIHRoaXMuZWxNYXJrQ29zdC5zdHlsZS5sZWZ0ID0gYCR7Y2FwUGN0fSVgO1xuICAgIHRoaXMuZWxHYXVnZUNvc3QuY2xhc3NOYW1lID0gYGdhdWdlLXBpbGwgJHt0aGlzLnNpbVJlc3VsdC5wYXNzZWRCdWRnZXQgPyAnc3RhdHVzLW9rJyA6ICdzdGF0dXMtYmFkJ31gO1xuICAgIHRoaXMuZWxTdWJCaWxsLnRleHRDb250ZW50ID0gYCQke3RoaXMuc2ltUmVzdWx0LmhvdXNlaG9sZE1vbnRobHlCaWxsfS9tbyBob21lYDtcbiAgICB0aGlzLmVsU3ViQ2FwLnRleHRDb250ZW50ID0gYENhcCAkJHtjYXAudG9GaXhlZCgzKX1gO1xuXG4gICAgLy8gQ2FyYm9uIHJlZHVjdGlvbiBnYXVnZVxuICAgIGNvbnN0IGNQY3QgPSBNYXRoLnJvdW5kKHRoaXMuc2ltUmVzdWx0LmNhcmJvblJlZHVjdGlvblBjdCk7XG4gICAgY29uc3QgY1RhcmdldCA9IHRoaXMuc2NlbmFyaW8uY2FyYm9uVGFyZ2V0UGN0O1xuICAgIHRoaXMuZWxWYWxDYXJib24udGV4dENvbnRlbnQgPSBgJHtjUGN0fSVgO1xuICAgIHRoaXMuZWxCYXJDYXJib24uc3R5bGUud2lkdGggPSBgJHtjUGN0fSVgO1xuICAgIHRoaXMuZWxCYXJDYXJib24uc3R5bGUuYmFja2dyb3VuZCA9IHRoaXMuc2ltUmVzdWx0LnBhc3NlZENhcmJvbiA/ICd2YXIoLS10ZWFsKScgOiAndmFyKC0tYW1iZXIpJztcbiAgICB0aGlzLmVsTWFya0NhcmJvbi5zdHlsZS5sZWZ0ID0gYCR7Y1RhcmdldH0lYDtcbiAgICB0aGlzLmVsR2F1Z2VDYXJib24uY2xhc3NOYW1lID0gYGdhdWdlLXBpbGwgJHt0aGlzLnNpbVJlc3VsdC5wYXNzZWRDYXJib24gPyAnc3RhdHVzLW9rJyA6ICdzdGF0dXMtd2Fybid9YDtcbiAgICB0aGlzLmVsU3ViVGFyZ2V0LnRleHRDb250ZW50ID0gYEdvYWwgJHtjVGFyZ2V0fSUrYDtcblxuICAgIC8vIFRyYW5zcG9ydCBidXR0b24gc3RhdGVcbiAgICBpZiAodGhpcy5tb2RlID09PSAncnVubmluZycpIHtcbiAgICAgIHRoaXMuYnRuUnVuLnRleHRDb250ZW50ID0gJ1x1MjNGOCBQQVVTRSc7XG4gICAgICB0aGlzLmJ0blJ1bi5jbGFzc0xpc3QuYWRkKCdydW5uaW5nJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdwYXVzZWQnKSB7XG4gICAgICB0aGlzLmJ0blJ1bi50ZXh0Q29udGVudCA9ICdcdTI1QjYgUkVTVU1FJztcbiAgICAgIHRoaXMuYnRuUnVuLmNsYXNzTGlzdC5yZW1vdmUoJ3J1bm5pbmcnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5SdW4udGV4dENvbnRlbnQgPSAnXHUyNUI2IFJVTiAyNEgnO1xuICAgICAgdGhpcy5idG5SdW4uY2xhc3NMaXN0LnJlbW92ZSgncnVubmluZycpO1xuICAgIH1cblxuICAgIC8vIEh5ZHJvIHJlbGVhc2UgYnV0dG9uICsgcGlwc1xuICAgIGNvbnN0IGh5ZHJvVXNlZCA9IHRoaXMuZGlzcGF0Y2guaHlkcm9SZWxlYXNlSG91cnMubGVuZ3RoO1xuICAgIGNvbnN0IGh5ZHJvQWN0aXZlID0gaXNFbWVyZ2VuY3lIeWRyb0FjdGl2ZShoSWR4LCB0aGlzLmRpc3BhdGNoLmh5ZHJvUmVsZWFzZUhvdXJzKTtcbiAgICB0aGlzLmJ0bkh5ZHJvLmRpc2FibGVkID0gaHlkcm9Vc2VkID49IHRoaXMuc2NlbmFyaW8uaHlkcm9SZXNlcnZlcyAmJiAhaHlkcm9BY3RpdmU7XG4gICAgdGhpcy5idG5IeWRyby5jbGFzc05hbWUgPSBgYnRuLWRpc3BhdGNoICR7aHlkcm9BY3RpdmUgPyAnaHlkcm8tYWN0aXZlJyA6ICdoeWRyby1yZWFkeSd9YDtcbiAgICB0aGlzLmVsSHlkcm9QaXBzLmlubmVySFRNTCA9IEFycmF5LmZyb20oeyBsZW5ndGg6IHRoaXMuc2NlbmFyaW8uaHlkcm9SZXNlcnZlcyB9LCAoXywgaSkgPT5cbiAgICAgIGA8c3BhbiBjbGFzcz1cInBpcCAke2kgPCB0aGlzLnNjZW5hcmlvLmh5ZHJvUmVzZXJ2ZXMgLSBoeWRyb1VzZWQgPyAnJyA6ICd1c2VkJ31cIj48L3NwYW4+YCxcbiAgICApLmpvaW4oJycpO1xuXG4gICAgLy8gQmF0dGVyeSBzdXJnZSBidXR0b25cbiAgICBjb25zdCBiYXR0QWN0aXZlID0gaXNCYXR0ZXJ5U3VyZ2VBY3RpdmUoaElkeCwgdGhpcy5kaXNwYXRjaC5iYXR0ZXJ5U3VyZ2VIb3Vycyk7XG4gICAgY29uc3QgYmF0dExlZnQgPSAyIC0gdGhpcy5kaXNwYXRjaC5iYXR0ZXJ5U3VyZ2VIb3Vycy5sZW5ndGg7XG4gICAgdGhpcy5idG5CYXR0U3VyZ2UuZGlzYWJsZWQgPSB0aGlzLmNvbmZpZy5iYXR0ZXJ5TVdoIDw9IDAgfHwgKGJhdHRMZWZ0IDw9IDAgJiYgIWJhdHRBY3RpdmUpO1xuICAgIHRoaXMuYnRuQmF0dFN1cmdlLmNsYXNzTmFtZSA9IGBidG4tZGlzcGF0Y2ggJHtiYXR0QWN0aXZlID8gJ2JhdHQtYWN0aXZlJyA6ICcnfWA7XG4gICAgdGhpcy5idG5CYXR0U3VyZ2UudGV4dENvbnRlbnQgPSBiYXR0QWN0aXZlID8gJ1x1MjZBMSBTdXJnZSBBQ1RJVkUnIDogYFx1MjZBMSBCYXR0IFN1cmdlICgke2JhdHRMZWZ0fSlgO1xuXG4gICAgLy8gTG9hZCBzaGlmdCB0b2dnbGVcbiAgICB0aGlzLmJ0bkxvYWRTaGlmdC5jbGFzc05hbWUgPSBgYnRuLWRpc3BhdGNoICR7dGhpcy5kaXNwYXRjaC5sb2FkU2hpZnRpbmcgPyAnc2hpZnQtb24nIDogJyd9YDtcbiAgICB0aGlzLmJ0bkxvYWRTaGlmdC50ZXh0Q29udGVudCA9IGBcdUQ4M0NcdURGMTkgTG9hZCBTaGlmdDogJHt0aGlzLmRpc3BhdGNoLmxvYWRTaGlmdGluZyA/ICdPTicgOiAnT0ZGJ31gO1xuXG4gICAgLy8gRXZlbnQgYmFubmVyXG4gICAgaWYgKHNuYXAuYWN0aXZlRXZlbnQpIHtcbiAgICAgIHRoaXMuZWxFdmVudEJhbm5lci5jbGFzc05hbWUgPSAndmlzaWJsZSc7XG4gICAgICB0aGlzLmVsRXZlbnRUYWcudGV4dENvbnRlbnQgPSBgRVZFTlQgJHtTdHJpbmcoc25hcC5hY3RpdmVFdmVudC5zdGFydEhvdXIpLnBhZFN0YXJ0KDIsICcwJyl9OjAwYDtcbiAgICAgIHRoaXMuZWxFdmVudFRleHQudGV4dENvbnRlbnQgPSBgJHtzbmFwLmFjdGl2ZUV2ZW50LnRpdGxlfTogJHtzbmFwLmFjdGl2ZUV2ZW50LmRlc2NyaXB0aW9ufWA7XG4gICAgfSBlbHNlIGlmIChzbmFwLmJyb3dub3V0KSB7XG4gICAgICB0aGlzLmVsRXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJ3Zpc2libGUnO1xuICAgICAgdGhpcy5lbEV2ZW50VGFnLnRleHRDb250ZW50ID0gJ0RVU0sgQlJPV05PVVQnO1xuICAgICAgdGhpcy5lbEV2ZW50VGV4dC50ZXh0Q29udGVudCA9IGBTaG9ydGZhbGwgb2YgJHtNYXRoLnJvdW5kKHNuYXAuZGVmaWNpdE1XKS50b0xvY2FsZVN0cmluZygpfSBNVyEgQWRkIEJhdHRlcnkgTVdoIG9yIGZpcmUgSHlkcm8gUmVsZWFzZS5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsRXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlSWNvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hEYXkoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RlID0gJ2ZpbmlzaGVkJztcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgY29uc3QgcmVzID0gdGhpcy5zaW1SZXN1bHQ7XG5cbiAgICBpZiAocmVzLndvbikge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd3aW4nLCAwLjc1KTtcbiAgICAgIGNvbnN0IHByZXZTdGFycyA9IHRoaXMuc2F2ZURhdGEuYmVzdFN0YXJzW3RoaXMuc2NlbmFyaW8uaWRdID8/IDA7XG4gICAgICBjb25zdCBwcmV2U2NvcmUgPSB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZVt0aGlzLnNjZW5hcmlvLmlkXSA/PyAwO1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0U3RhcnNbdGhpcy5zY2VuYXJpby5pZF0gPSBNYXRoLm1heChwcmV2U3RhcnMsIHJlcy5zdGFycyk7XG4gICAgICB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZVt0aGlzLnNjZW5hcmlvLmlkXSA9IE1hdGgubWF4KHByZXZTY29yZSwgcmVzLnNjb3JlKTtcbiAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRTY2VuYXJpb0luZGV4ID0gTWF0aC5tYXgoXG4gICAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRTY2VuYXJpb0luZGV4LFxuICAgICAgICBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgdGhpcy5zY2VuYXJpby5pbmRleCArIDEpLFxuICAgICAgKTtcbiAgICAgIHRoaXMuc2F2ZURhdGEudG90YWxTY29yZSA9IE9iamVjdC52YWx1ZXModGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUpLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2NsZWFuX2dyaWRfc2F2ZScsIHRoaXMuc2F2ZURhdGEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2ZhaWwnLCAwLjc1KTtcbiAgICB9XG5cbiAgICBjb25zdCBraWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWtpY2tlcicpITtcbiAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGl0bGUnKSE7XG4gICAgY29uc3QgZGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtZGVzYycpITtcbiAgICBjb25zdCBzdGF0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc3RhdHMnKSE7XG4gICAgY29uc3QgbmV4dEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdWx0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIGtpY2tlci50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NlbmFyaW8uYmFkZ2V9IFx1MDBCNyAke3RoaXMuc2NlbmFyaW8ubmFtZS50b1VwcGVyQ2FzZSgpfSBcdTIwMTQgMjRIIFJFUE9SVGA7XG4gICAgaWYgKHJlcy53b24pIHtcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gYEdSSUQgU1RBQklMSVpFRCAkeydcdTI2MDUnLnJlcGVhdChyZXMuc3RhcnMpfSR7J1x1MjYwNicucmVwZWF0KDMgLSByZXMuc3RhcnMpfWA7XG4gICAgICBkZXNjLnRleHRDb250ZW50ID0gYFlvdSBwb3dlcmVkIDEwIG1pbGxpb24gcmVzaWRlbnRzIGNsZWFubHkgdGhyb3VnaCB0aGUgZHVzayBwZWFrIHdpdGggYSBzY29yZSBvZiAke3Jlcy5zY29yZS50b0xvY2FsZVN0cmluZygpfSBwdHMuYDtcbiAgICAgIG5leHRCdG4uc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtZmxleCc7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gdGhpcy5zY2VuYXJpby5pbmRleCA8IFNDRU5BUklPUy5sZW5ndGggLSAxID8gJ05FWFQgU0NFTkFSSU8gXHUyMTkyJyA6ICdSRVBMQVkgQ0FNUEFJR04gXHUyMTkyJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSByZXMuYmxhY2tvdXRIb3VyICE9PSBudWxsID8gJ1JFR0lPTkFMIEJMQUNLT1VUJyA6ICdUQVJHRVQgTUlTU0VEJztcbiAgICAgIGRlc2MudGV4dENvbnRlbnQgPSByZXMuZmFpbFJlYXNvbiA/PyAnQWRqdXN0IGdlbmVyYXRpb24gbWl4IGFuZCBiYXR0ZXJ5IHN0b3JhZ2UsIHRoZW4gcnVuIHRoZSBkYXkgYWdhaW4uJztcbiAgICAgIG5leHRCdG4uc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB9XG5cbiAgICBzdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwicmVzdWx0LXN0YXQgJHtyZXMucGFzc2VkUmVsaWFiaWxpdHkgPyAncGFzcycgOiAnZmFpbCd9XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicmVzdWx0LXN0YXQtbGFiZWxcIj5SZWxpYWJpbGl0eTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXN1bHQtc3RhdC12YWxcIj4ke01hdGgucm91bmQocmVzLm1pblN0YWJpbGl0eVBjdCl9JTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXN1bHQtc3RhdC1zdWJcIj4ke3Jlcy5icm93bm91dEhvdXJzfSBicm93bm91dCBocnM8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtc3RhdCAke3Jlcy5wYXNzZWRCdWRnZXQgPyAncGFzcycgOiAnZmFpbCd9XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicmVzdWx0LXN0YXQtbGFiZWxcIj5MQ09FIEJ1ZGdldDwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXN1bHQtc3RhdC12YWxcIj4kJHtyZXMubGNvZVBlckt3aC50b0ZpeGVkKDMpfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXN1bHQtc3RhdC1zdWJcIj5DYXAgJCR7dGhpcy5zY2VuYXJpby5idWRnZXRDYXBMY29lLnRvRml4ZWQoMyl9IFx1MDBCNyAkJHtyZXMuaG91c2Vob2xkTW9udGhseUJpbGx9L21vPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicmVzdWx0LXN0YXQgJHtyZXMucGFzc2VkQ2FyYm9uID8gJ3Bhc3MnIDogJ2ZhaWwnfVwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInJlc3VsdC1zdGF0LWxhYmVsXCI+Q09cdTIwODIgQ3V0PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInJlc3VsdC1zdGF0LXZhbFwiPiR7cmVzLmNhcmJvblJlZHVjdGlvblBjdC50b0ZpeGVkKDEpfSU8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicmVzdWx0LXN0YXQtc3ViXCI+VGFyZ2V0ICR7dGhpcy5zY2VuYXJpby5jYXJib25UYXJnZXRQY3R9JSs8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5lbFJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKG5vd01zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RHYW1lcGFkUG9sbCA8IDE2MCkgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcbiAgICB0aGlzLmxhc3RHYW1lcGFkUG9sbCA9IG5vd01zO1xuXG4gICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNlbGVjdGVkVGl0bGVTY2VuYXJpb0lkKTtcbiAgICAgIGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudG9nZ2xlUnVuUGF1c2UoKTtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudHJpZ2dlckh5ZHJvKCk7XG4gICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1szXT8ucHJlc3NlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnRyaWdnZXJCYXR0ZXJ5U3VyZ2UoKTtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzFdPy5wcmVzc2VkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudG9nZ2xlTG9hZFNoaWZ0KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW0oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC4yNSwgZHRTZWMpKTtcbiAgICB0aGlzLnRpbWVTZWMgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBhbWJpZW50IDI0LWhvdXIgbG9vcCBiZWhpbmQgdGl0bGUgb3ZlcmxheVxuICAgICAgdGhpcy5jdXJyZW50SG91ciA9ICh0aGlzLmN1cnJlbnRIb3VyICsgZHQgKiAxLjEpICUgMjQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5tb2RlID09PSAncnVubmluZycpIHtcbiAgICAgIGNvbnN0IHByZXZIb3VySWR4ID0gTWF0aC5mbG9vcih0aGlzLmN1cnJlbnRIb3VyKTtcbiAgICAgIGNvbnN0IGhvdXJzUGVyU2VjID0gMS4zNSAqIHRoaXMuc2ltU3BlZWQ7XG4gICAgICB0aGlzLmN1cnJlbnRIb3VyICs9IGR0ICogaG91cnNQZXJTZWM7XG5cbiAgICAgIGNvbnN0IGN1cnJIb3VySWR4ID0gTWF0aC5taW4oMjMsIE1hdGguZmxvb3IodGhpcy5jdXJyZW50SG91cikpO1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltUmVzdWx0LmhvdXJzW2N1cnJIb3VySWR4XTtcblxuICAgICAgaWYgKHNuYXA/LmFjdGl2ZUV2ZW50ICYmIHNuYXAuYWN0aXZlRXZlbnQuaWQgIT09IHRoaXMubGFzdEFsZXJ0RXZlbnRJZCkge1xuICAgICAgICB0aGlzLmxhc3RBbGVydEV2ZW50SWQgPSBzbmFwLmFjdGl2ZUV2ZW50LmlkO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2FsZXJ0JywgMC42NSk7XG4gICAgICB9XG4gICAgICBpZiAoc25hcD8uYnJvd25vdXQgJiYgY3VyckhvdXJJZHggIT09IHRoaXMubGFzdFdhcm5Ib3VyKSB7XG4gICAgICAgIHRoaXMubGFzdFdhcm5Ib3VyID0gY3VyckhvdXJJZHg7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2FybicsIDAuNTUpO1xuICAgICAgfVxuXG4gICAgICAvLyBJbW1lZGlhdGUgYmxhY2tvdXQgY2hlY2sgZHVyaW5nIGxpdmUgcGxheWJhY2tcbiAgICAgIGlmICh0aGlzLnNpbVJlc3VsdC5ibGFja291dEhvdXIgIT09IG51bGwgJiYgdGhpcy5jdXJyZW50SG91ciA+PSB0aGlzLnNpbVJlc3VsdC5ibGFja291dEhvdXIgKyAwLjkpIHtcbiAgICAgICAgdGhpcy5jdXJyZW50SG91ciA9IHRoaXMuc2ltUmVzdWx0LmJsYWNrb3V0SG91cjtcbiAgICAgICAgdGhpcy5maW5pc2hEYXkoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5jdXJyZW50SG91ciA+PSAyMy45NSkge1xuICAgICAgICB0aGlzLmN1cnJlbnRIb3VyID0gMjM7XG4gICAgICAgIHRoaXMuZmluaXNoRGF5KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGN1cnJIb3VySWR4ICE9PSBwcmV2SG91cklkeCkge1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEtlZXAgY2xvY2sgbWludXRlcyBzbW9vdGhcbiAgICAgICAgY29uc3QgbWlucyA9IE1hdGguZmxvb3IoKHRoaXMuY3VycmVudEhvdXIgLSBNYXRoLmZsb29yKHRoaXMuY3VycmVudEhvdXIpKSAqIDYwKTtcbiAgICAgICAgdGhpcy5lbEh1ZENsb2NrLnRleHRDb250ZW50ID0gYCR7U3RyaW5nKGN1cnJIb3VySWR4KS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGFnZVJlY3QoKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSB7XG4gICAgY29uc3Qgc3RhZ2VCb3ggPSB0aGlzLmVsU3RhZ2VDb2wuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgZG9ja0JveCA9IHRoaXMuZWxEaXNwYXRjaERvY2suZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgYmFubmVyVmlzaWJsZSA9IHRoaXMuZWxFdmVudEJhbm5lci5jbGFzc0xpc3QuY29udGFpbnMoJ3Zpc2libGUnKTtcbiAgICBjb25zdCBiYW5uZXJCb3ggPSBiYW5uZXJWaXNpYmxlID8gdGhpcy5lbEV2ZW50QmFubmVyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIDogbnVsbDtcbiAgICBjb25zdCBjYW52YXNCb3ggPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcblxuICAgIGNvbnN0IHggPSBNYXRoLm1heCg2LCBzdGFnZUJveC5sZWZ0IC0gY2FudmFzQm94LmxlZnQpO1xuICAgIGNvbnN0IHkgPSBNYXRoLm1heCg2LCBzdGFnZUJveC50b3AgLSBjYW52YXNCb3gudG9wKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTIwLCBzdGFnZUJveC53aWR0aCk7XG4gICAgY29uc3QgYm90dG9tRWRnZSA9IGJhbm5lckJveCAmJiBiYW5uZXJCb3guaGVpZ2h0ID4gMCA/IE1hdGgubWluKGRvY2tCb3gudG9wLCBiYW5uZXJCb3gudG9wKSA6IGRvY2tCb3gudG9wO1xuICAgIGNvbnN0IGJvdHRvbSA9IE1hdGgubWF4KHkgKyAxMjAsIGJvdHRvbUVkZ2UgLSBjYW52YXNCb3gudG9wIC0gOCk7XG4gICAgcmV0dXJuIHsgeCwgeSwgdywgaDogTWF0aC5tYXgoMTIwLCBib3R0b20gLSB5KSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBvbkZyYW1lID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgKG5vd01zIC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMCk7XG4gICAgdGhpcy5sYXN0UmFmTXMgPSBub3dNcztcblxuICAgIHRoaXMucG9sbEdhbWVwYWQobm93TXMpO1xuICAgIHRoaXMuc3RlcFNpbShkdCk7XG5cbiAgICBpZiAodGhpcy5yZW5kZXJlcikge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgICB0aW1lU2VjOiB0aGlzLnRpbWVTZWMsXG4gICAgICAgIHNjZW5hcmlvOiB0aGlzLnNjZW5hcmlvLFxuICAgICAgICBjb25maWc6IHRoaXMuY29uZmlnLFxuICAgICAgICBkaXNwYXRjaDogdGhpcy5kaXNwYXRjaCxcbiAgICAgICAgc2ltOiB0aGlzLnNpbVJlc3VsdCxcbiAgICAgICAgY3VycmVudEhvdXI6IHRoaXMuY3VycmVudEhvdXIsXG4gICAgICAgIGlzUnVubmluZzogdGhpcy5tb2RlID09PSAncnVubmluZycsXG4gICAgICAgIHN0YWdlUmVjdDogdGhpcy5nZXRTdGFnZVJlY3QoKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLm9uRnJhbWUpO1xuICB9O1xuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zaW1SZXN1bHQuc2NvcmUgfHwgdGhpcy5zYXZlRGF0YS50b3RhbFNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDMgLSB0aGlzLnNpbVJlc3VsdC5icm93bm91dEhvdXJzKSxcbiAgICAgIHNjZW5hcmlvSWQ6IHRoaXMuc2NlbmFyaW8uaWQsXG4gICAgICBob3VyOiBOdW1iZXIodGhpcy5jdXJyZW50SG91ci50b0ZpeGVkKDIpKSxcbiAgICAgIHN0YWJpbGl0eTogTWF0aC5yb3VuZCh0aGlzLnNpbVJlc3VsdC5taW5TdGFiaWxpdHlQY3QpLFxuICAgICAgbGNvZTogTnVtYmVyKHRoaXMuc2ltUmVzdWx0Lmxjb2VQZXJLd2gudG9GaXhlZCg0KSksXG4gICAgICBjYXJib25QY3Q6IE51bWJlcih0aGlzLnNpbVJlc3VsdC5jYXJib25SZWR1Y3Rpb25QY3QudG9GaXhlZCgxKSksXG4gICAgICBibGFja291dDogdGhpcy5zaW1SZXN1bHQuYmxhY2tvdXRIb3VyICE9PSBudWxsLFxuICAgICAgd29uOiB0aGlzLnNpbVJlc3VsdC53b24sXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLmN1cnJlbnRIb3VyICogNDApLCB5OiBNYXRoLnJvdW5kKHRoaXMuc2ltUmVzdWx0Lm1pblN0YWJpbGl0eVBjdCkgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0dhbWUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgc2NlbmFyaW9JZDogdGhpcy5zY2VuYXJpby5pZCxcbiAgICAgICAgaG91cjogdGhpcy5jdXJyZW50SG91cixcbiAgICAgICAgc3RhYmlsaXR5OiAxMDAsXG4gICAgICAgIGxjb2U6IHRoaXMuc2ltUmVzdWx0Lmxjb2VQZXJLd2gsXG4gICAgICAgIGNhcmJvblBjdDogdGhpcy5zaW1SZXN1bHQuY2FyYm9uUmVkdWN0aW9uUGN0LFxuICAgICAgICBibGFja291dDogZmFsc2UsXG4gICAgICAgIHdvbjogZmFsc2UsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAxMDAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykgdGhpcy5zdGVwU2ltKGR0KTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3J1bm5pbmcnKSB0aGlzLm1vZGUgPSAncGF1c2VkJztcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdwYXVzZWQnKSB0aGlzLm1vZGUgPSAncnVubmluZyc7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U2NlbmFyaW86IChpZD86IHN0cmluZykgPT4gdGhpcy5zdGFydFNjZW5hcmlvKGlkKSxcbiAgICAgIHJ1bkRheTogKCkgPT4gdGhpcy5ydW5EYXkoKSxcbiAgICAgIHRyaWdnZXJIeWRybzogKCkgPT4gdGhpcy50cmlnZ2VySHlkcm8oKSxcbiAgICAgIHRyaWdnZXJCYXR0ZXJ5U3VyZ2U6ICgpID0+IHRoaXMudHJpZ2dlckJhdHRlcnlTdXJnZSgpLFxuICAgICAgdG9nZ2xlTG9hZFNoaWZ0OiAoKSA9PiB0aGlzLnRvZ2dsZUxvYWRTaGlmdCgpLFxuICAgICAgc2V0UmVzb3VyY2U6IChrZXk6IFJlc291cmNlS2V5LCB2YWx1ZTogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLnNjZW5hcmlvLmJvdW5kc1trZXldO1xuICAgICAgICB0aGlzLmNvbmZpZ1trZXldID0gTWF0aC5tYXgoYi5taW4sIE1hdGgubWluKGIubWF4LCB2YWx1ZSkpO1xuICAgICAgICB0aGlzLnJlY29tcHV0ZVNpbXVsYXRpb24oKTtcbiAgICAgICAgdGhpcy5zeW5jUmVzb3VyY2VVSSgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBDbGVhbkdyaWRBcHAoKTtcbnZvaWQgYXBwLmJvb3QoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0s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

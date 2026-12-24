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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_telemetry.mp3",
    register: "assets/audio/sfx_register.wav",
    click: "assets/audio/sfx_click.wav",
    error: "assets/audio/sfx_error.wav",
    anomaly: "assets/audio/sfx_anomaly.wav",
    lock: "assets/audio/sfx_lock.wav",
    certify: "assets/audio/sfx_certify.wav",
    tick: "assets/audio/sfx_tick.wav"
  };
  var ObservatoryAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    loadPromise = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.68,
        muteStorageKey: "macro_pulse_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loadPromise) {
        this.loadPromise = this.manager.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 700 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 700 });
      }
    }
    play(key, rate = 1) {
      if (!this.loaded) return;
      this.manager.playSfx(key, {
        rate,
        jitter: key === "tick" ? 0.04 : 0.02,
        minGapMs: key === "tick" ? 35 : 55
      });
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/canvas/AmbientCanvas.ts
  var AmbientCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    bgImg = null;
    bgLoaded = false;
    motes = [];
    particles = [];
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D context for ambient canvas");
      }
      this.ctx = context;
      this.loadBackground();
      this.resize();
      this.initMotes();
    }
    loadBackground() {
      const img = new Image();
      img.onload = () => {
        this.bgImg = img;
        this.bgLoaded = true;
      };
      img.src = "assets/backgrounds/observatory_bg.png";
    }
    initMotes() {
      this.motes.length = 0;
      for (let i = 0; i < 34; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 14,
          vy: -6 - Math.random() * 12,
          r: 1 + Math.random() * 1.8,
          alpha: 0.14 + Math.random() * 0.25
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    spawnBurst(x, y, color, count = 18) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 60 + Math.random() * 170;
        const maxLife = 0.45 + Math.random() * 0.35;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          size: 2 + Math.random() * 2.5,
          color
        });
      }
    }
    step(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.time += clamped;
      for (const m of this.motes) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.y < -10) {
          m.y = this.height + 10;
          m.x = Math.random() * this.width;
        }
        if (m.x < -10) m.x = this.width + 10;
        if (m.x > this.width + 10) m.x = -10;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= clamped;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clamped;
        p.y += p.vy * clamped;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    render() {
      const { ctx, width: w, height: h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg) {
        const iw = this.bgImg.naturalWidth || 2048;
        const ih = this.bgImg.naturalHeight || 1024;
        const scale = Math.max(w / iw, h / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      }
      const scanY = this.time * 38 % (h + 160) - 80;
      const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
      scanGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      scanGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.045)");
      scanGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 40, w, 80);
      ctx.save();
      ctx.beginPath();
      const baseY = h - 22;
      for (let x = 0; x <= w; x += 14) {
        const y = baseY + Math.sin(x * 0.011 + this.time * 1.6) * 6 + Math.sin(x * 0.029 - this.time * 0.9) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      for (const m of this.motes) {
        ctx.fillStyle = `rgba(56, 189, 248, ${m.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // src/canvas/CycleWaveChart.ts
  function drawBusinessCycleWave(canvas, opts) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const padL = opts.previewMode ? 18 : 48;
    const padR = opts.previewMode ? 18 : 26;
    const padT = opts.previewMode ? 16 : 24;
    const padB = opts.previewMode ? 18 : 30;
    const plotW = Math.max(10, w - padL - padR);
    const plotH = Math.max(10, h - padT - padB);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.1)";
    ctx.lineWidth = 1;
    const gridRows = 4;
    for (let i = 0; i <= gridRows; i++) {
      const gy = padT + plotH * i / gridRows;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
    }
    if (opts.previewMode) {
      const t = opts.animatedTime;
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
      ctx.beginPath();
      ctx.moveTo(padL, h - padB - plotH * 0.25);
      ctx.lineTo(w - padR, padT + plotH * 0.28);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = padL + u * plotW;
        const trendY = h - padB - plotH * (0.25 + u * 0.45);
        const wave = Math.sin(u * Math.PI * 3.2 - t * 1.1) * (plotH * 0.24);
        const y = trendY + wave;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 12;
      ctx.stroke();
      const dotU = t * 0.16 % 1;
      const dotX = padL + dotU * plotW;
      const dotY = h - padB - plotH * (0.25 + dotU * 0.45) + Math.sin(dotU * Math.PI * 3.2 - t * 1.1) * (plotH * 0.24);
      ctx.fillStyle = "#34d399";
      ctx.shadowColor = "#34d399";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const pts = opts.points;
    if (pts.length === 0) return;
    const vals = pts.map((p) => p.realGdp);
    if (opts.potentialGdp) vals.push(opts.potentialGdp);
    const minVal = Math.floor((Math.min(...vals) - 25) / 20) * 20;
    const maxVal = Math.ceil((Math.max(...vals) + 25) / 20) * 20;
    const span = Math.max(40, maxVal - minVal);
    const toX = (idx) => {
      const innerPad = 24;
      if (pts.length === 1) return padL + plotW * 0.5;
      return padL + innerPad + idx / (pts.length - 1) * Math.max(10, plotW - innerPad * 2);
    };
    const toY = (val) => padT + plotH - (val - minVal) / span * plotH;
    ctx.fillStyle = "#64748b";
    ctx.font = '10px "Space Mono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= gridRows; i++) {
      const val = Math.round(maxVal - span * i / gridRows);
      const gy = padT + plotH * i / gridRows;
      ctx.fillText(`$${val}B`, padL - 7, gy);
    }
    if (opts.potentialGdp) {
      const startPotential = opts.potentialGdp - (pts.length - 1) * 5;
      const y0 = toY(startPotential);
      const y1 = toY(opts.potentialGdp);
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.52)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, y0);
      ctx.lineTo(w - padR, y1);
      ctx.stroke();
      ctx.fillStyle = "rgba(251, 191, 36, 0.88)";
      ctx.textAlign = "left";
      ctx.fillText("POTENTIAL GDP TREND", padL + 8, Math.max(padT + 10, y0 - 11));
      ctx.restore();
    }
    const coords = pts.map((p, i) => ({ x: toX(i), y: toY(p.realGdp), p }));
    const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.25)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.01)");
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(coords[0].x, h - padB);
    ctx.lineTo(coords[0].x, coords[0].y);
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const midX = (curr.x + next.x) / 2;
      ctx.bezierCurveTo(midX, curr.y, midX, next.y, next.x, next.y);
    }
    ctx.lineTo(coords[coords.length - 1].x, h - padB);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(coords[0].x, coords[0].y);
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const midX = (curr.x + next.x) / 2;
      ctx.bezierCurveTo(midX, curr.y, midX, next.y, next.x, next.y);
    }
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
    coords.forEach((c, idx) => {
      const isLast = idx === coords.length - 1 && opts.highlightLast;
      if (isLast) {
        const pulse = 8 + Math.sin(opts.animatedTime * 4.5) * 3.5;
        ctx.save();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = isLast ? "#34d399" : "#38bdf8";
      ctx.shadowColor = isLast ? "#34d399" : "#38bdf8";
      ctx.shadowBlur = isLast ? 12 : 6;
      ctx.beginPath();
      ctx.arc(c.x, c.y, isLast ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = isLast ? "#a7f3d0" : "#cbd5e1";
      ctx.font = isLast ? '700 11px "Space Mono", monospace' : '10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(`$${c.p.realGdp}B`, c.x, c.y - 9);
      ctx.fillStyle = isLast ? "#38bdf8" : "#94a3b8";
      ctx.font = '10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(c.p.label.replace(" 20", " '"), c.x, h - padB + 8);
    });
  }

  // src/data/economics.ts
  var C_RECEIPTS = [
    {
      description: "Households buy fresh groceries and produce at retail supermarkets",
      baseAmount: 180,
      category: "C",
      reason: "Final consumer goods bought by households count in Consumption (C)."
    },
    {
      description: "Families pay for routine dental checkups and outpatient medical care",
      baseAmount: 140,
      category: "C",
      reason: "Household spending on personal services counts in Consumption (C)."
    },
    {
      description: "Consumers purchase newly manufactured electric bicycles",
      baseAmount: 110,
      category: "C",
      reason: "New durable goods purchased by households count in Consumption (C)."
    },
    {
      description: "Residents pay monthly streaming, internet, and home utility bills",
      baseAmount: 125,
      category: "C",
      reason: "Household purchases of ongoing services count in Consumption (C)."
    },
    {
      description: "Diners spend on freshly prepared meals at neighborhood restaurants",
      baseAmount: 135,
      category: "C",
      reason: "Final consumer food services count in Consumption (C)."
    },
    {
      description: "Consumers buy brand-new winter coats from domestic retail stores",
      baseAmount: 95,
      category: "C",
      reason: "New retail apparel bought by households counts in Consumption (C)."
    }
  ];
  var I_RECEIPTS = [
    {
      description: "Tech firm buys new high-density server racks for its data center",
      baseAmount: 150,
      category: "I",
      reason: "New business capital equipment counts in Investment (I)."
    },
    {
      description: "Developer constructs a brand-new residential apartment complex",
      baseAmount: 165,
      category: "I",
      reason: "New residential construction is classified under Investment (I)."
    },
    {
      description: "Farm machinery plant adds newly built unsold tractors to warehouse inventory",
      baseAmount: 85,
      category: "I",
      reason: "Additions to business inventories count as Investment (I)."
    },
    {
      description: "Logistics company purchases a fleet of new electric delivery vans",
      baseAmount: 120,
      category: "I",
      reason: "New commercial vehicles bought by firms count in Investment (I)."
    },
    {
      description: "Semiconductor manufacturer installs new robotic lithography machines",
      baseAmount: 140,
      category: "I",
      reason: "Business spending on new factory machinery counts in Investment (I)."
    }
  ];
  var G_RECEIPTS = [
    {
      description: "City government builds a new public suspension bridge over the river",
      baseAmount: 170,
      category: "G",
      reason: "Public infrastructure built by government counts in Government Spending (G)."
    },
    {
      description: "State agency purchases new fire engines and emergency rescue gear",
      baseAmount: 115,
      category: "G",
      reason: "Government purchases of new equipment count in Government Spending (G)."
    },
    {
      description: "Municipal school district pays salaries to public high school teachers",
      baseAmount: 130,
      category: "G",
      reason: "Government payroll for public services counts in Government Spending (G)."
    },
    {
      description: "National weather bureau upgrades Doppler radar stations nationwide",
      baseAmount: 105,
      category: "G",
      reason: "Federal purchases of goods and systems count in Government Spending (G)."
    },
    {
      description: "County transit authority commissions new electric commuter buses",
      baseAmount: 120,
      category: "G",
      reason: "Public transit capital purchases count in Government Spending (G)."
    }
  ];
  var NX_EXPORT_RECEIPTS = [
    {
      description: "Domestic vineyards export bottled wine to overseas distributors",
      baseAmount: 120,
      category: "NX",
      reason: "Domestically produced exports (+X) add to Net Exports (NX)."
    },
    {
      description: "Local aerospace factory sells commercial jet turbines to foreign airlines",
      baseAmount: 135,
      category: "NX",
      reason: "Exports of domestically made goods (+X) add to Net Exports (NX)."
    },
    {
      description: "Foreign tourists buy domestic rail passes and hotel stays",
      baseAmount: 80,
      category: "NX",
      reason: "Foreign spending on domestic services counts as an export (+X) in NX."
    }
  ];
  var NX_IMPORT_RECEIPTS = [
    {
      description: "Imported smartphones manufactured abroad are sold to local buyers",
      baseAmount: -90,
      category: "NX",
      reason: "Imports (-M) are subtracted in Net Exports (X - M) because they were made abroad."
    },
    {
      description: "Domestic retailers import foreign-built espresso machines for local sale",
      baseAmount: -65,
      category: "NX",
      reason: "Foreign-made imports (-M) subtract from Net Exports (NX)."
    },
    {
      description: "National energy grid imports refined natural gas from overseas suppliers",
      baseAmount: -75,
      category: "NX",
      reason: "Imported goods (-M) reduce Net Exports (X - M)."
    }
  ];
  var EXCLUDED_RECEIPTS = [
    {
      description: "Commercial bakery buys bulk flour to bake into loaves of bread",
      baseAmount: 40,
      category: "EXCLUDED",
      reason: "Intermediate good \u2014 flour is already counted in the final retail price of bread.",
      suspiciousKeyword: "flour to bake"
    },
    {
      description: "Used car is sold privately between two neighbors",
      baseAmount: 80,
      category: "EXCLUDED",
      reason: "Secondhand sale \u2014 used goods were already counted in GDP when first produced.",
      suspiciousKeyword: "Used car"
    },
    {
      description: "Government mails monthly Social Security checks to retired citizens",
      baseAmount: 110,
      category: "EXCLUDED",
      reason: "Transfer payment \u2014 no current good or service is produced in exchange.",
      suspiciousKeyword: "Social Security checks"
    },
    {
      description: "Investor buys 100 shares of existing corporate stock on an exchange",
      baseAmount: 95,
      category: "EXCLUDED",
      reason: "Pure financial transaction \u2014 transfers ownership without producing new output.",
      suspiciousKeyword: "existing corporate stock"
    },
    {
      description: "Auto assembly plant purchases steel sheets to stamp into new car doors",
      baseAmount: 55,
      category: "EXCLUDED",
      reason: "Intermediate good \u2014 counting steel plus the finished car would double-count.",
      suspiciousKeyword: "steel sheets to stamp"
    },
    {
      description: "Parent cooks a homemade dinner at home for the family (unpaid)",
      baseAmount: 30,
      category: "EXCLUDED",
      reason: "Non-market household production is excluded from official GDP figures.",
      suspiciousKeyword: "homemade dinner"
    },
    {
      description: "Collector buys a vintage 1998 comic book from an antique dealer",
      baseAmount: 25,
      category: "EXCLUDED",
      reason: "Used/vintage resale \u2014 not produced in the current accounting period.",
      suspiciousKeyword: "vintage 1998"
    },
    {
      description: "Federal bureau distributes unemployment insurance benefits to job seekers",
      baseAmount: 70,
      category: "EXCLUDED",
      reason: "Transfer payment \u2014 redistributes income rather than purchasing new output.",
      suspiciousKeyword: "unemployment insurance"
    }
  ];
  var UNEMPLOYMENT_SCENARIOS = [
    // Frictional
    {
      id: "u_fric_1",
      dispatch: "Recent university graduate is actively interviewing for her first data-analyst position (3 weeks searching).",
      type: "frictional",
      explanation: "Frictional unemployment occurs when workers are temporarily between jobs or newly entering the workforce."
    },
    {
      id: "u_fric_2",
      dispatch: "Experienced nurse voluntarily relocated to a new city and is comparing two hospital job offers.",
      type: "frictional",
      explanation: "Frictional unemployment reflects short-term job transitions and geographic moves."
    },
    {
      id: "u_fric_3",
      dispatch: "Software engineer quit a role to search for a better-matching startup opportunity in a growing market.",
      type: "frictional",
      explanation: "Voluntary job search for a better skill match is classic Frictional unemployment."
    },
    // Structural
    {
      id: "u_struc_1",
      dispatch: "Automated highway toll scanners permanently eliminate 38,000 manual toll-booth collector jobs.",
      type: "structural",
      explanation: "Structural unemployment happens when technology or industry shifts permanently obsolete specific job skills."
    },
    {
      id: "u_struc_2",
      dispatch: "Coal-plant technicians struggle to find openings as the region shifts permanently to solar and wind turbines.",
      type: "structural",
      explanation: "A long-term mismatch between workers\u2019 skills and evolving industry demand is Structural unemployment."
    },
    {
      id: "u_struc_3",
      dispatch: "Print-typesetting specialists remain unemployed after publishers permanently transition to digital workflows.",
      type: "structural",
      explanation: "Permanent technological displacement of an occupation causes Structural unemployment."
    },
    // Cyclical
    {
      id: "u_cyc_1",
      dispatch: "Appliance factories lay off 14,000 assembly workers as consumer demand drops sharply during an economic downturn.",
      type: "cyclical",
      explanation: "Cyclical unemployment rises directly from falling aggregate demand during a recession/contraction."
    },
    {
      id: "u_cyc_2",
      dispatch: "Commercial builders furlough construction crews nationwide as business investment contracts in a slump.",
      type: "cyclical",
      explanation: "Job losses tied to the downward phase of the business cycle are Cyclical unemployment."
    },
    {
      id: "u_cyc_3",
      dispatch: "Airlines and hotels cut 22,000 staff as travel spending falls during a broad macroeconomic recession.",
      type: "cyclical",
      explanation: "Downturn-driven layoffs across industries represent Cyclical unemployment."
    }
  ];
  var INITIAL_HISTORY = [
    { label: "Q2 2025", realGdp: 445, nominalGdp: 467, cpi: 105, phase: "trough" },
    { label: "Q3 2025", realGdp: 470, nominalGdp: 498, cpi: 106, phase: "expansion" },
    { label: "Q4 2025", realGdp: 495, nominalGdp: 535, cpi: 108, phase: "expansion" }
  ];
  var CYCLE_BLUEPRINTS = [
    {
      realGdp: 525,
      cpi: 112,
      potentialGdp: 515,
      phase: "expansion",
      macroWire: "Real GDP accelerates +6.1% above last quarter; factory orders and hiring climb steadily.",
      phaseExplanation: "Sustained positive Real GDP growth above the prior quarter signals an Expansion.",
      unemploymentPool: "frictional"
    },
    {
      realGdp: 540,
      cpi: 120,
      potentialGdp: 520,
      phase: "peak",
      macroWire: "Output hits a cycle crest above trend (+2.8%), capacity hits 98%, and inflation heats up as momentum stalls.",
      phaseExplanation: "Real GDP reaching its cycle high above potential with overheating CPI and slowing momentum marks a Peak.",
      unemploymentPool: "structural"
    },
    {
      realGdp: 500,
      cpi: 115,
      potentialGdp: 525,
      phase: "contraction",
      macroWire: "Real GDP falls -7.4% from the peak as business investment and consumer durable orders drop sharply.",
      phaseExplanation: "Declining Real GDP falling away from the peak signals a Contraction (Recession).",
      unemploymentPool: "cyclical"
    },
    {
      realGdp: 475,
      cpi: 108,
      potentialGdp: 530,
      phase: "trough",
      macroWire: "Output bottoms out far below potential trend, but rate of decline stabilizes with early signs of floor support.",
      phaseExplanation: "The lowest turning point below trend where contraction bottoms out is the Trough.",
      unemploymentPool: "cyclical"
    },
    {
      realGdp: 510,
      cpi: 110,
      potentialGdp: 535,
      phase: "expansion",
      macroWire: "Real GDP rebounds +7.4% off the trough as households resume spending and firms rebuild inventories.",
      phaseExplanation: "Rising Real GDP recovering upward from the trough marks a new Expansion.",
      unemploymentPool: "frictional"
    },
    {
      realGdp: 550,
      cpi: 122,
      potentialGdp: 540,
      phase: "peak",
      macroWire: "Output surges past potential GDP to a new cycle maximum; labor shortages push CPI to 122.",
      phaseExplanation: "Maximum Real GDP above potential accompanied by high inflation pressure indicates a Peak.",
      unemploymentPool: "structural"
    },
    {
      realGdp: 515,
      cpi: 116,
      potentialGdp: 545,
      phase: "contraction",
      macroWire: "Tighter credit cools demand; Real GDP contracts -6.4% as industrial output declines.",
      phaseExplanation: "A broad downturn with falling Real GDP following a peak is a Contraction (Recession).",
      unemploymentPool: "cyclical"
    },
    {
      realGdp: 490,
      cpi: 106,
      potentialGdp: 550,
      phase: "trough",
      macroWire: "Real GDP touches its cycle floor well below trend while inflation cools and inventory drawdowns end.",
      phaseExplanation: "The bottom-most point of the downturn before recovery begins is the Trough.",
      unemploymentPool: "structural"
    }
  ];
  function pick(arr, seedIndex) {
    return arr[(seedIndex % arr.length + arr.length) % arr.length];
  }
  function formatQuarterLabel(quarterIndex) {
    const zeroBased = quarterIndex - 1;
    const q = zeroBased % 4 + 1;
    const year = 2026 + Math.floor(zeroBased / 4);
    return `Q${q} ${year}`;
  }
  function formatBillions(val, showPlus = false) {
    const abs = Math.abs(val);
    const formatted = `$${abs.toLocaleString("en-US")}B`;
    if (val < 0) return `-${formatted}`;
    if (showPlus && val > 0) return `+${formatted}`;
    return formatted;
  }
  function generateQuarter(quarterIndex, assists) {
    const bp = CYCLE_BLUEPRINTS[(quarterIndex - 1) % CYCLE_BLUEPRINTS.length];
    const label = formatQuarterLabel(quarterIndex);
    const targetNominal = Math.round(bp.realGdp * bp.cpi / 100);
    const exactReal = Math.round(targetNominal / bp.cpi * 100);
    const cTpl = pick(C_RECEIPTS, quarterIndex - 1);
    const iTpl = pick(I_RECEIPTS, quarterIndex + 1);
    const gTpl = pick(G_RECEIPTS, quarterIndex + 2);
    const useImport = quarterIndex % 2 === 1;
    const nxTpl = useImport ? pick(NX_IMPORT_RECEIPTS, quarterIndex) : pick(NX_EXPORT_RECEIPTS, quarterIndex);
    const ex1Tpl = pick(EXCLUDED_RECEIPTS, (quarterIndex - 1) * 2);
    const ex2Tpl = pick(EXCLUDED_RECEIPTS, (quarterIndex - 1) * 2 + 1);
    const othersSum = iTpl.baseAmount + gTpl.baseAmount + nxTpl.baseAmount;
    const adjustedCAmount = Math.max(80, targetNominal - othersSum);
    const rawList = [
      { tpl: cTpl, amount: adjustedCAmount },
      { tpl: ex1Tpl, amount: ex1Tpl.baseAmount },
      { tpl: iTpl, amount: iTpl.baseAmount },
      { tpl: gTpl, amount: gTpl.baseAmount },
      { tpl: ex2Tpl, amount: ex2Tpl.baseAmount },
      { tpl: nxTpl, amount: nxTpl.baseAmount }
    ];
    const orderMaps = [
      [0, 1, 2, 3, 4, 5],
      [2, 4, 0, 5, 1, 3],
      [3, 0, 1, 5, 2, 4],
      [5, 2, 4, 0, 3, 1]
    ];
    const order = orderMaps[(quarterIndex - 1) % orderMaps.length];
    const receipts = order.map((origIdx, pos) => {
      const entry = rawList[origIdx];
      return {
        id: `q${quarterIndex}_r${pos}`,
        code: `TX-${2600 + quarterIndex * 10 + pos + 1}`,
        description: entry.tpl.description,
        amount: entry.amount,
        category: entry.tpl.category,
        reason: entry.tpl.reason,
        suspiciousKeyword: entry.tpl.suspiciousKeyword
      };
    });
    if (assists.doubleCountShield) {
      const firstExcluded = receipts.find((r) => r.category === "EXCLUDED");
      if (firstExcluded) {
        firstExcluded.autoFlaggedExcluded = true;
      }
    }
    const targetAnomalyReceipt = receipts.find((r, idx) => idx >= 2 && r.category !== "EXCLUDED" && r.amount > 0);
    if (targetAnomalyReceipt) {
      const isDecimalCorrupt = quarterIndex % 2 === 1;
      let anomaly;
      if (isDecimalCorrupt) {
        const corrupted = targetAnomalyReceipt.amount * 10;
        anomaly = {
          type: "decimal_corrupt",
          title: "CORRUPTED DECIMAL POINT",
          description: `Telemetry feed reports ${formatBillions(corrupted)} \u2014 10\xD7 above normal sector range! Fix decimal before sorting.`,
          displayedAmount: corrupted,
          correctedAmount: targetAnomalyReceipt.amount,
          fixLabel: `FIX DECIMAL (\xF710 \u2192 ${formatBillions(targetAnomalyReceipt.amount)})`,
          keepLabel: "ACCEPT AS-IS",
          resolved: false
        };
      } else {
        const shocked = targetAnomalyReceipt.amount + 50;
        anomaly = {
          type: "supply_shock",
          title: "SUPPLY CHAIN SHOCK ALERT",
          description: `Port disruption added a duplicate +$50B surcharge (${formatBillions(shocked)}). Strip duplicate surge before auditing!`,
          displayedAmount: shocked,
          correctedAmount: targetAnomalyReceipt.amount,
          fixLabel: `STRIP SURCHARGE (\u2192 ${formatBillions(targetAnomalyReceipt.amount)})`,
          keepLabel: "KEEP SURCHARGE",
          resolved: false
        };
      }
      targetAnomalyReceipt.anomaly = anomaly;
    }
    const pool = UNEMPLOYMENT_SCENARIOS.filter((s) => s.type === bp.unemploymentPool);
    const unemployment = pick(pool, quarterIndex - 1);
    const d1 = targetNominal;
    const d2 = Math.round(targetNominal * bp.cpi / 100);
    const d3 = Math.max(100, exactReal + (quarterIndex % 2 === 0 ? -35 : 35));
    const choiceSet = /* @__PURE__ */ new Set([exactReal, d1, d2, d3]);
    let fallbackOffset = 20;
    while (choiceSet.size < 4) {
      choiceSet.add(exactReal + fallbackOffset);
      fallbackOffset += 25;
    }
    const deflatorChoices = Array.from(choiceSet).sort((a, b) => a - b);
    return {
      index: quarterIndex,
      label,
      receipts,
      nominalGdp: targetNominal,
      cpi: bp.cpi,
      realGdp: exactReal,
      potentialGdp: bp.potentialGdp,
      phase: bp.phase,
      phaseExplanation: bp.phaseExplanation,
      macroWire: bp.macroWire,
      unemployment,
      deflatorChoices
    };
  }

  // src/game/GameController.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    quartersCertified: 0
  };
  var BIN_META = [
    { cat: "C", key: "1", code: "C", name: "Consumption", sub: "Household goods & services", color: "#38bdf8" },
    { cat: "I", key: "2", code: "I", name: "Investment", sub: "Capital, housing, inventory", color: "#34d399" },
    { cat: "G", key: "3", code: "G", name: "Government", sub: "Public goods & payroll", color: "#fbbf24" },
    { cat: "NX", key: "4", code: "NX", name: "Net Exports", sub: "Exports (+X) & Imports (-M)", color: "#a78bfa" },
    { cat: "EXCLUDED", key: "5", code: "EX", name: "Excluded", sub: "Intermediate, used, transfers", color: "#fb7185" }
  ];
  var PHASE_META = [
    { id: "expansion", label: "Expansion", hint: "Rising Real GDP & hiring" },
    { id: "peak", label: "Peak", hint: "Cycle high & overheating" },
    { id: "contraction", label: "Contraction", hint: "Falling Real GDP (Recession)" },
    { id: "trough", label: "Trough", hint: "Cycle floor before recovery" }
  ];
  var LABOR_META = [
    { id: "frictional", label: "Frictional", hint: "Between jobs / new grad" },
    { id: "structural", label: "Structural", hint: "Skills obsolete / tech shift" },
    { id: "cyclical", label: "Cyclical", hint: "Downturn / recession layoffs" }
  ];
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var GameController = class {
    root;
    ambient;
    audio;
    screen = "title";
    stage = "sort";
    paused = false;
    animTime = 0;
    rafId = 0;
    lastFrameMs = 0;
    save = { ...DEFAULT_SAVE };
    unsubscribeAutoSave = null;
    // Run state
    quarterIndex = 1;
    currentQuarter;
    history = [...INITIAL_HISTORY];
    score = 0;
    lives = 3;
    streak = 0;
    quartersCertifiedRun = 0;
    // Stage 1: Receipt sorting
    receiptCursor = 0;
    tallies = { C: 0, I: 0, G: 0, NX: 0 };
    excludedCount = 0;
    auditLog = [];
    quarterCorrectOps = 0;
    quarterTotalOps = 0;
    feedbackText = "Audit each transaction into C, I, G, NX, or Excluded.";
    feedbackTone = "neutral";
    // Stage 2: Deflator
    deflatorValue = 500;
    deflatorCorrect = false;
    // Stage 3: Diagnosis
    selectedPhase = null;
    selectedLabor = null;
    phaseCorrect = false;
    laborCorrect = false;
    lastQuarterAccuracy = 100;
    lastQuarterPoints = 0;
    newlyUnlockedAssist = null;
    // Drag state
    dragActive = false;
    dragGhost = null;
    hoveredBin = null;
    // Cached chart canvas for 60fps wave animation
    activeWaveCanvas = null;
    constructor(root, bgCanvas) {
      this.root = root;
      this.ambient = new AmbientCanvas(bgCanvas);
      this.audio = new ObservatoryAudio();
      this.currentQuarter = generateQuarter(1, this.getAssists());
      this.bindGlobalEvents();
    }
    async init() {
      await this.hydrateSave();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          macro_pulse_save: this.buildSaveSnapshot()
        }),
        { intervalMs: 12e3 }
      );
      this.render();
      this.startLoop();
    }
    async hydrateSave() {
      try {
        const raw = await loadState("macro_pulse_save", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.save = {
            schemaVersion: 1,
            highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
            bestStreak: Number.isFinite(raw.bestStreak) ? Number(raw.bestStreak) : 0,
            quartersCertified: Number.isFinite(raw.quartersCertified) ? Number(raw.quartersCertified) : 0
          };
        }
      } catch {
        this.save = { ...DEFAULT_SAVE };
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.save.highScore, this.score),
        bestStreak: Math.max(this.save.bestStreak, this.streak),
        quartersCertified: this.save.quartersCertified
      };
    }
    persistSave() {
      this.save = this.buildSaveSnapshot();
      void saveState("macro_pulse_save", this.save);
    }
    getAssists() {
      return {
        autoScanner: this.streak >= 1,
        doubleCountShield: this.streak >= 2,
        cpiCalibrator: this.streak >= 3
      };
    }
    countAssists() {
      const a = this.getAssists();
      return Number(a.autoScanner) + Number(a.doubleCountShield) + Number(a.cpiCalibrator);
    }
    getCurrentAccuracyPct() {
      if (this.quarterTotalOps === 0) return 100;
      return Math.round(this.quarterCorrectOps / this.quarterTotalOps * 100);
    }
    getPublicState() {
      const receiptsRemaining = this.stage === "sort" ? Math.max(0, this.currentQuarter.receipts.length - this.receiptCursor) : 0;
      return {
        screen: this.screen,
        stage: this.stage,
        quarterIndex: this.quarterIndex,
        quarterLabel: this.currentQuarter.label,
        score: this.score,
        lives: this.lives,
        streak: this.streak,
        accuracyPct: this.getCurrentAccuracyPct(),
        receiptsRemaining,
        nominalGdp: this.tallies.C + this.tallies.I + this.tallies.G + this.tallies.NX,
        realGdp: this.currentQuarter.realGdp,
        player: {
          assistsUnlocked: this.countAssists(),
          quartersCertified: this.quartersCertifiedRun
        }
      };
    }
    createHandle() {
      const controller = this;
      return {
        get state() {
          return controller.getPublicState();
        },
        sim: (seconds) => this.sim(seconds),
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startAudit: () => this.startNewRun(),
        sortCurrentReceipt: (cat) => this.handleSort(cat),
        resolveAnomaly: (fix) => this.handleAnomalyChoice(fix),
        lockRealGdp: (val) => {
          if (typeof val === "number" && Number.isFinite(val)) {
            this.deflatorValue = Math.round(val);
          }
          this.handleLockRealGdp();
        },
        selectDiagnosis: (unemployment, phase) => {
          this.selectedLabor = unemployment;
          this.selectedPhase = phase;
          this.render();
        },
        submitQuarterReport: () => this.handleSubmitQuarter(),
        nextQuarter: () => this.advanceToNextQuarter()
      };
    }
    bindGlobalEvents() {
      window.addEventListener("resize", this.onResize);
      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("pointermove", this.onPointerMove);
      window.addEventListener("pointerup", this.onPointerUp);
      window.addEventListener("pointercancel", this.onPointerUp);
    }
    onResize = () => {
      this.ambient.resize();
      this.renderWaveIfPresent();
    };
    onKeyDown = (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === "m") {
        this.toggleMute();
        return;
      }
      if (this.screen === "title") {
        if (key === "enter" || key === " ") {
          e.preventDefault();
          this.startNewRun();
        }
        return;
      }
      if (this.screen === "gameover") {
        if (key === "enter" || key === " ") {
          e.preventDefault();
          this.startNewRun();
        }
        return;
      }
      if (this.stage === "sort") {
        const curr = this.getActiveReceipt();
        if (curr?.anomaly && !curr.anomaly.resolved) {
          if (key === "f" || key === "enter") {
            e.preventDefault();
            this.handleAnomalyChoice(true);
          }
          return;
        }
        if (key === "1") this.handleSort("C");
        else if (key === "2") this.handleSort("I");
        else if (key === "3") this.handleSort("G");
        else if (key === "4") this.handleSort("NX");
        else if (key === "5") this.handleSort("EXCLUDED");
      } else if (this.stage === "deflate") {
        if (key === "arrowleft") {
          this.adjustDeflator(-5);
        } else if (key === "arrowright") {
          this.adjustDeflator(5);
        } else if (key === "enter") {
          e.preventDefault();
          this.handleLockRealGdp();
        }
      } else if (this.stage === "diagnose") {
        if (key === "enter" && this.selectedPhase && this.selectedLabor) {
          e.preventDefault();
          this.handleSubmitQuarter();
        }
      } else if (this.stage === "summary") {
        if (key === "enter" || key === " ") {
          e.preventDefault();
          this.advanceToNextQuarter();
        }
      }
    };
    startLoop() {
      this.lastFrameMs = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastFrameMs) / 1e3, 0.1);
        this.lastFrameMs = now;
        if (!this.paused) {
          this.stepVisuals(dt);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepVisuals(dt);
      }
    }
    stepVisuals(dt) {
      this.animTime += dt;
      this.ambient.step(dt);
      this.ambient.render();
      this.renderWaveIfPresent();
    }
    renderWaveIfPresent() {
      if (!this.activeWaveCanvas || !document.contains(this.activeWaveCanvas)) {
        this.activeWaveCanvas = null;
        return;
      }
      if (this.screen === "title") {
        drawBusinessCycleWave(this.activeWaveCanvas, {
          points: [],
          animatedTime: this.animTime,
          previewMode: true
        });
      } else if (this.stage === "diagnose" || this.stage === "summary") {
        drawBusinessCycleWave(this.activeWaveCanvas, {
          points: this.history.slice(-6),
          potentialGdp: this.currentQuarter.potentialGdp,
          highlightLast: true,
          animatedTime: this.animTime
        });
      }
    }
    toggleMute() {
      this.audio.toggleMute();
      const btn = this.root.querySelector("#btn-mute");
      if (btn) {
        btn.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
        btn.setAttribute("aria-label", this.audio.isMuted() ? "Unmute audio" : "Mute audio");
      }
    }
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.screen = "playing";
      this.quarterIndex = 1;
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.quartersCertifiedRun = 0;
      this.history = [...INITIAL_HISTORY];
      this.setupQuarter(1);
    }
    setupQuarter(qIndex) {
      this.quarterIndex = qIndex;
      this.currentQuarter = generateQuarter(qIndex, this.getAssists());
      this.stage = "sort";
      this.receiptCursor = 0;
      this.tallies = { C: 0, I: 0, G: 0, NX: 0 };
      this.excludedCount = 0;
      this.auditLog = [];
      this.quarterCorrectOps = 0;
      this.quarterTotalOps = 0;
      this.selectedPhase = null;
      this.selectedLabor = null;
      this.newlyUnlockedAssist = null;
      this.feedbackText = `Quarter ${this.currentQuarter.label} opened \u2014 sort 6 receipts to compute Nominal GDP.`;
      this.feedbackTone = "neutral";
      this.render();
    }
    getActiveReceipt() {
      return this.currentQuarter.receipts[this.receiptCursor] ?? null;
    }
    handleAnomalyChoice(fix) {
      const receipt = this.getActiveReceipt();
      if (!receipt?.anomaly || receipt.anomaly.resolved) return;
      this.audio.unlockAndStartBgm();
      receipt.anomaly.resolved = true;
      receipt.anomaly.resolvedCorrectly = fix;
      this.quarterTotalOps++;
      if (fix) {
        this.quarterCorrectOps++;
        this.score += 75;
        this.audio.play("register", 1.15);
        this.feedbackText = `\u2713 Anomaly corrected! Receipt restored to ${formatBillions(receipt.amount)}. Now sort it.`;
        this.feedbackTone = "ok";
        this.auditLog.unshift({
          text: `\u2713 Spot-check passed (+75 pts): Fixed ${receipt.code} to ${formatBillions(receipt.amount)}`,
          ok: true
        });
        this.ambient.spawnBurst(window.innerWidth * 0.45, window.innerHeight * 0.45, "#fbbf24", 18);
      } else {
        this.audio.play("error");
        this.feedbackText = `\u2717 Anomaly missed! Auto-audit restored ${receipt.code} to ${formatBillions(receipt.amount)}.`;
        this.feedbackTone = "err";
        this.auditLog.unshift({
          text: `\u2717 Missed ${receipt.anomaly.title} on ${receipt.code} \u2014 auto-restored.`,
          ok: false
        });
      }
      this.render();
    }
    handleSort(chosen, binEl) {
      if (this.screen !== "playing" || this.stage !== "sort") return;
      const receipt = this.getActiveReceipt();
      if (!receipt) return;
      if (receipt.anomaly && !receipt.anomaly.resolved) {
        this.audio.play("anomaly");
        this.feedbackText = "\u26A0 Resolve the active telemetry anomaly before sorting this receipt!";
        this.feedbackTone = "warn";
        this.render();
        return;
      }
      this.audio.unlockAndStartBgm();
      const isCorrect = chosen === receipt.category;
      this.quarterTotalOps++;
      if (receipt.category === "EXCLUDED") {
        this.excludedCount++;
      } else {
        this.tallies[receipt.category] += receipt.amount;
      }
      const binRect = binEl?.getBoundingClientRect();
      const burstX = binRect ? binRect.left + binRect.width / 2 : window.innerWidth * 0.5;
      const burstY = binRect ? binRect.top + binRect.height / 2 : window.innerHeight * 0.8;
      if (isCorrect) {
        this.quarterCorrectOps++;
        this.score += 100;
        this.audio.play("register");
        const binColor = BIN_META.find((b) => b.cat === chosen)?.color ?? "#34d399";
        this.ambient.spawnBurst(burstX, burstY, binColor, 20);
        const valTag = receipt.category === "EXCLUDED" ? "Excluded (not counted)" : `${formatBillions(receipt.amount, true)} \u2192 ${receipt.category}`;
        this.feedbackText = `\u2713 ${valTag} \u2014 ${receipt.reason}`;
        this.feedbackTone = "ok";
        this.auditLog.unshift({
          text: `\u2713 ${receipt.code} (${receipt.category}): ${valTag}`,
          ok: true
        });
      } else {
        this.audio.play("error");
        this.feedbackText = `\u2717 Belongs in ${receipt.category}: ${receipt.reason}`;
        this.feedbackTone = "err";
        this.auditLog.unshift({
          text: `\u2717 ${receipt.code}: Sent to ${chosen}, belongs in ${receipt.category}.`,
          ok: false
        });
      }
      this.receiptCursor++;
      const nextReceipt = this.getActiveReceipt();
      if (nextReceipt?.anomaly && !nextReceipt.anomaly.resolved) {
        this.audio.play("anomaly");
      }
      if (this.receiptCursor >= this.currentQuarter.receipts.length) {
        this.stage = "deflate";
        this.deflatorValue = this.currentQuarter.nominalGdp;
        this.feedbackText = `Nominal GDP tallied at ${formatBillions(this.currentQuarter.nominalGdp)}. Deflate using CPI ${this.currentQuarter.cpi}.`;
        this.feedbackTone = "neutral";
      }
      this.render();
    }
    adjustDeflator(delta) {
      const min = Math.max(150, Math.round(this.currentQuarter.realGdp * 0.65));
      const max = Math.round(this.currentQuarter.nominalGdp * 1.25);
      this.deflatorValue = Math.max(min, Math.min(max, this.deflatorValue + delta));
      this.audio.play("tick");
      this.updateDeflatorReadoutDom();
    }
    updateDeflatorReadoutDom() {
      const valEl = this.root.querySelector("#deflator-val");
      const slider = this.root.querySelector("#deflator-slider");
      const realBar = this.root.querySelector("#bar-real-fill");
      const realBarLabel = this.root.querySelector("#bar-real-label");
      if (valEl) valEl.textContent = formatBillions(this.deflatorValue);
      if (slider) slider.value = String(this.deflatorValue);
      const maxRef = Math.max(this.currentQuarter.nominalGdp, this.deflatorValue, 1);
      const pct = Math.min(100, Math.max(8, Math.round(this.deflatorValue / maxRef * 100)));
      if (realBar) realBar.style.width = `${pct}%`;
      if (realBarLabel) realBarLabel.textContent = formatBillions(this.deflatorValue);
      this.root.querySelectorAll(".chip-btn").forEach((btn) => {
        const chipVal = Number(btn.dataset.val);
        btn.classList.toggle("selected", chipVal === this.deflatorValue);
      });
    }
    handleLockRealGdp() {
      if (this.screen !== "playing" || this.stage !== "deflate") return;
      this.audio.unlockAndStartBgm();
      const exact = this.currentQuarter.realGdp;
      const isCorrect = Math.abs(this.deflatorValue - exact) <= 2;
      this.deflatorCorrect = isCorrect;
      this.quarterTotalOps++;
      if (isCorrect) {
        this.quarterCorrectOps++;
        this.score += 180;
        this.audio.play("lock");
        this.ambient.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, "#34d399", 26);
        this.feedbackText = `\u2713 Real GDP locked at ${formatBillions(exact)}! Inflation distortion stripped out.`;
        this.feedbackTone = "ok";
      } else {
        this.audio.play("error");
        this.feedbackText = `\u2717 Computed ${formatBillions(this.deflatorValue)}, exact Real GDP is ${formatBillions(exact)} ((${this.currentQuarter.nominalGdp} \xF7 ${this.currentQuarter.cpi}) \xD7 100).`;
        this.feedbackTone = "err";
      }
      this.history.push({
        label: this.currentQuarter.label,
        realGdp: this.currentQuarter.realGdp,
        nominalGdp: this.currentQuarter.nominalGdp,
        cpi: this.currentQuarter.cpi,
        phase: this.currentQuarter.phase
      });
      this.stage = "diagnose";
      this.render();
    }
    handleSubmitQuarter() {
      if (this.screen !== "playing" || this.stage !== "diagnose") return;
      if (!this.selectedPhase || !this.selectedLabor) return;
      this.audio.unlockAndStartBgm();
      this.phaseCorrect = this.selectedPhase === this.currentQuarter.phase;
      this.laborCorrect = this.selectedLabor === this.currentQuarter.unemployment.type;
      this.quarterTotalOps += 2;
      let bonusPts = 0;
      if (this.phaseCorrect) {
        this.quarterCorrectOps++;
        bonusPts += 150;
      }
      if (this.laborCorrect) {
        this.quarterCorrectOps++;
        bonusPts += 150;
      }
      const acc = this.getCurrentAccuracyPct();
      this.lastQuarterAccuracy = acc;
      const prevAssists = this.countAssists();
      if (acc >= 80) {
        this.streak++;
        bonusPts += this.streak * 50;
        this.quartersCertifiedRun++;
        this.save.quartersCertified++;
        this.audio.play("certify");
        this.ambient.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.4, "#38bdf8", 32);
      } else if (acc >= 50) {
        this.streak = 0;
        this.quartersCertifiedRun++;
        this.save.quartersCertified++;
        this.audio.play("lock");
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.audio.play("error");
      }
      this.score += bonusPts;
      this.lastQuarterPoints = bonusPts;
      const newAssists = this.countAssists();
      this.newlyUnlockedAssist = null;
      if (newAssists > prevAssists) {
        if (this.streak === 1) this.newlyUnlockedAssist = "Auto-Flag Scanner Unlocked (highlights Excluded keywords)";
        else if (this.streak === 2) this.newlyUnlockedAssist = "Double-Count Shield Unlocked (auto-tags 1 Excluded item/Q)";
        else if (this.streak === 3) this.newlyUnlockedAssist = "CPI Pre-Calibrator Unlocked (displays target Real GDP band)";
      }
      this.persistSave();
      this.feedbackText = acc >= 50 ? `\u2713 ${this.currentQuarter.label} report certified (${acc}% accuracy). Ready for next quarter.` : `\u26A0 ${this.currentQuarter.label} accuracy below 50% \u2014 Bureau Integrity seal lost.`;
      this.feedbackTone = acc >= 50 ? "ok" : "err";
      if (this.lives <= 0) {
        this.screen = "gameover";
      } else {
        this.stage = "summary";
      }
      this.render();
    }
    advanceToNextQuarter() {
      if (this.screen !== "playing") return;
      this.audio.play("click");
      this.setupQuarter(this.quarterIndex + 1);
    }
    // ================= POINTER DRAG & DROP =================
    startReceiptDrag(e, cardEl) {
      const receipt = this.getActiveReceipt();
      if (!receipt || receipt.anomaly && !receipt.anomaly.resolved) return;
      if (e.target?.closest("button")) return;
      this.audio.unlockAndStartBgm();
      this.dragActive = true;
      const ghost = cardEl.cloneNode(true);
      ghost.classList.add("dragging");
      ghost.style.left = `${e.clientX - 170}px`;
      ghost.style.top = `${e.clientY - 56}px`;
      document.body.appendChild(ghost);
      this.dragGhost = ghost;
      cardEl.style.opacity = "0.35";
    }
    onPointerMove = (e) => {
      if (!this.dragActive || !this.dragGhost) return;
      this.dragGhost.style.left = `${e.clientX - 170}px`;
      this.dragGhost.style.top = `${e.clientY - 56}px`;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const bin = el?.closest(".bin-btn") ?? null;
      if (this.hoveredBin && this.hoveredBin !== bin) {
        this.hoveredBin.classList.remove("drop-hover");
      }
      this.hoveredBin = bin;
      if (bin) {
        bin.classList.add("drop-hover");
      }
    };
    onPointerUp = () => {
      if (!this.dragActive) return;
      this.dragActive = false;
      const targetBin = this.hoveredBin;
      if (targetBin) {
        targetBin.classList.remove("drop-hover");
      }
      this.hoveredBin = null;
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
      const origCard = this.root.querySelector("#active-receipt-card");
      if (origCard) {
        origCard.style.opacity = "1";
      }
      if (targetBin) {
        const cat = targetBin.dataset.cat;
        if (cat) {
          this.handleSort(cat, targetBin);
        }
      }
    };
    // ================= RENDERING =================
    render() {
      this.activeWaveCanvas = null;
      if (this.screen === "title") {
        this.renderTitle();
      } else if (this.screen === "gameover") {
        this.renderGameOver();
      } else {
        this.renderGameplay();
      }
      this.renderWaveIfPresent();
    }
    renderTitle() {
      const hasRecords = this.save.highScore > 0 || this.save.quartersCertified > 0;
      this.root.innerHTML = `
      <div class="title-screen">
        <div class="title-card">
          <div class="title-header-row">
            <img class="bureau-emblem" src="assets/sprites/bureau_emblem.png" alt="National Statistics Bureau Emblem" />
            <div class="title-headings">
              <div class="title-kicker">National Statistics Bureau \u2022 Telemetry Deck</div>
              <h1 class="title-main">MACRO PULSE OBSERVATORY</h1>
            </div>
          </div>

          <p class="title-sub">
            Step into the Chief Statistician console. Audit raw transactions into C, I, G, and Net Exports,
            strip inflation with the CPI Deflator, and diagnose each quarter\u2019s business cycle.
          </p>

          <div class="title-wave-wrap">
            <canvas id="title-wave-canvas"></canvas>
          </div>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. Audit Receipts</strong>
              <span>Sort C, I, G, NX &amp; filter Excluded double-counts.</span>
            </div>
            <div class="pillar-chip">
              <strong>2. Deflate CPI</strong>
              <span>Convert Nominal GDP into Real GDP accurately.</span>
            </div>
            <div class="pillar-chip">
              <strong>3. Diagnose Cycle</strong>
              <span>Read the Real GDP wave &amp; classify unemployment.</span>
            </div>
          </div>

          ${hasRecords ? `<div class="title-records">
                  <span>Best Score: <b>${this.save.highScore.toLocaleString("en-US")}</b></span>
                  <span>Best Streak: <b>${this.save.bestStreak}Q</b></span>
                  <span>Certified Quarters: <b>${this.save.quartersCertified}</b></span>
                </div>` : ""}

          <button id="btn-start-audit" class="btn-primary" type="button">BEGIN AUDIT</button>
        </div>
      </div>
    `;
      this.activeWaveCanvas = this.root.querySelector("#title-wave-canvas");
      this.root.querySelector("#btn-start-audit")?.addEventListener("click", () => {
        this.startNewRun();
      });
    }
    renderTopHud() {
      const step1 = this.stage === "sort" ? "active" : "done";
      const step2 = this.stage === "deflate" ? "active" : this.stage === "sort" ? "" : "done";
      const step3 = this.stage === "diagnose" ? "active" : this.stage === "summary" ? "done" : "";
      const sealsHtml = [0, 1, 2].map((i) => `<span class="seal-dot ${i < this.lives ? "" : "lost"}" title="Bureau Integrity Seal"></span>`).join("");
      return `
      <header class="top-hud">
        <div class="hud-left">
          <img class="hud-emblem" src="assets/sprites/bureau_emblem.png" alt="" />
          <div class="hud-quarter">${escapeHtml(this.currentQuarter.label)}</div>
          <div class="stage-stepper">
            <span class="step-pill ${step1}">1. RECEIPTS</span>
            <span class="step-pill ${step2}">2. CPI DEFLATOR</span>
            <span class="step-pill ${step3}">3. CYCLE &amp; LABOR</span>
          </div>
        </div>
        <div class="hud-right">
          <div class="hud-metric">
            <span class="hud-metric-label">Score</span>
            <span class="hud-metric-val cyan">${this.score.toLocaleString("en-US")}</span>
          </div>
          <div class="hud-metric">
            <span class="hud-metric-label">Accuracy</span>
            <span class="hud-metric-val emerald">${this.getCurrentAccuracyPct()}%</span>
          </div>
          <div class="hud-metric">
            <span class="hud-metric-label">Streak</span>
            <span class="hud-metric-val amber">${this.streak}Q</span>
          </div>
          <div class="seals-wrap" aria-label="Bureau Integrity: ${this.lives} of 3">
            ${sealsHtml}
          </div>
          <button id="btn-mute" class="btn-icon" type="button" aria-label="${this.audio.isMuted() ? "Unmute audio" : "Mute audio"}">
            ${this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}"}
          </button>
        </div>
      </header>
    `;
    }
    renderAssistBar() {
      const a = this.getAssists();
      const feedbackCls = this.feedbackTone === "neutral" ? "" : this.feedbackTone;
      return `
      <div class="assist-bar">
        <div class="assist-badges">
          <span class="assist-tag ${a.autoScanner ? "" : "locked"}">
            ${a.autoScanner ? "\u2713 Scanner" : "\u{1F512} Scanner (1Q)"}
          </span>
          <span class="assist-tag ${a.doubleCountShield ? "" : "locked"}">
            ${a.doubleCountShield ? "\u2713 Shield" : "\u{1F512} Shield (2Q)"}
          </span>
          <span class="assist-tag ${a.cpiCalibrator ? "" : "locked"}">
            ${a.cpiCalibrator ? "\u2713 CPI Guide" : "\u{1F512} CPI Guide (3Q)"}
          </span>
        </div>
        <div class="feedback-banner ${feedbackCls}">${escapeHtml(this.feedbackText)}</div>
      </div>
    `;
    }
    renderGameplay() {
      let stageHtml = "";
      if (this.stage === "sort") stageHtml = this.renderSortStageHtml();
      else if (this.stage === "deflate") stageHtml = this.renderDeflateStageHtml();
      else if (this.stage === "diagnose") stageHtml = this.renderDiagnoseStageHtml();
      else stageHtml = this.renderSummaryStageHtml();
      this.root.innerHTML = `
      ${this.renderTopHud()}
      ${this.renderAssistBar()}
      <main class="stage-body">
        ${stageHtml}
      </main>
    `;
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => this.toggleMute());
      if (this.stage === "sort") this.bindSortStageEvents();
      else if (this.stage === "deflate") this.bindDeflateStageEvents();
      else if (this.stage === "diagnose") this.bindDiagnoseStageEvents();
      else this.bindSummaryStageEvents();
    }
    formatReceiptDescWithScanner(r) {
      const safe = escapeHtml(r.description);
      if (!this.getAssists().autoScanner || !r.suspiciousKeyword) return safe;
      const kw = escapeHtml(r.suspiciousKeyword);
      return safe.replace(kw, `<mark class="scanner-hl">${kw}</mark>`);
    }
    renderSortStageHtml() {
      const receipt = this.getActiveReceipt();
      const total = this.currentQuarter.receipts.length;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const nominalSoFar = this.tallies.C + this.tallies.I + this.tallies.G + this.tallies.NX;
      let cardHtml = "";
      if (receipt) {
        const hasActiveAnomaly = Boolean(receipt.anomaly && !receipt.anomaly.resolved);
        const displayVal = hasActiveAnomaly && receipt.anomaly ? receipt.anomaly.displayedAmount : receipt.amount;
        const amtCls = hasActiveAnomaly ? "corrupted" : displayVal < 0 ? "negative" : "";
        cardHtml = `
        <div id="active-receipt-card" class="receipt-card ${hasActiveAnomaly ? "anomaly-active" : ""}">
          <div class="receipt-meta-row">
            <span class="receipt-id">${escapeHtml(receipt.code)} \u2022 TELEMETRY RECEIPT</span>
            ${receipt.autoFlaggedExcluded ? '<span class="auto-flag-pill">AUTO-FLAGGED: EXCLUDED</span>' : `<span>${this.receiptCursor + 1} / ${total}</span>`}
          </div>
          <div class="receipt-desc">${this.formatReceiptDescWithScanner(receipt)}</div>
          <div class="receipt-value-row">
            <span class="receipt-amount ${amtCls}">${formatBillions(displayVal, receipt.category === "NX")}</span>
            <span class="receipt-hint">
              ${hasActiveAnomaly ? "\u26A0 Spot-check anomaly below first" : isCoarse ? "Drag receipt or tap a bin below" : "Drag to bin, click a bin, or press 1\u20135"}
            </span>
          </div>
          ${hasActiveAnomaly && receipt.anomaly ? `
                <div class="anomaly-box">
                  <div class="anomaly-header">
                    <span>\u26A0 ${escapeHtml(receipt.anomaly.title)}</span>
                    <span>SPOT CHECK</span>
                  </div>
                  <div class="anomaly-msg">${escapeHtml(receipt.anomaly.description)}</div>
                  <div class="anomaly-actions">
                    <button id="btn-anomaly-fix" class="btn-anomaly-fix" type="button">${escapeHtml(receipt.anomaly.fixLabel)}</button>
                    <button id="btn-anomaly-keep" class="btn-anomaly-keep" type="button">${escapeHtml(receipt.anomaly.keepLabel)}</button>
                  </div>
                </div>
              ` : ""}
        </div>
      `;
      }
      const logHtml = this.auditLog.length === 0 ? '<div class="log-item">Waiting for first audited transaction...</div>' : this.auditLog.slice(0, 5).map((entry) => `<div class="log-item ${entry.ok ? "ok" : "err"}">${escapeHtml(entry.text)}</div>`).join("");
      const binsHtml = BIN_META.map(
        (b) => `
        <button class="bin-btn" data-cat="${b.cat}" type="button">
          <span class="bin-key">${b.key}</span>
          <span class="bin-code">${b.code}</span>
          <span class="bin-name">${b.name}</span>
          <span class="bin-sub">${b.sub}</span>
        </button>
      `
      ).join("");
      const queueStripHtml = this.currentQuarter.receipts.map((item, idx) => {
        const cls = idx < this.receiptCursor ? "done" : idx === this.receiptCursor ? "current" : "";
        const icon = idx < this.receiptCursor ? "\u2713" : idx === this.receiptCursor ? "\u25B6" : `#${idx + 1}`;
        return `<div class="queue-slot ${cls}">${icon} ${escapeHtml(item.code.replace("TX-", ""))}</div>`;
      }).join("");
      return `
      <div class="sort-layout">
        <div class="audit-desk">
          <section class="receipt-stage">
            <div class="desk-header" style="margin-bottom:0;">
              <span class="desk-title">Incoming Receipt Tray</span>
              <span class="desk-counter">Remaining: ${Math.max(0, total - this.receiptCursor)} of ${total}</span>
            </div>
            <div class="receipt-queue-strip">${queueStripHtml}</div>
            <div class="receipt-card-wrap">${cardHtml}</div>
          </section>

          <aside class="ledger-panel">
            <div class="desk-header">
              <span class="desk-title">Live Nominal Ledger</span>
              <span class="desk-counter">Excluded: ${this.excludedCount}</span>
            </div>
            <div class="ledger-formula">
              <span>C + I + G + NX</span>
              <strong>${formatBillions(nominalSoFar)}</strong>
            </div>
            <div class="ledger-rows">
              <div class="ledger-row"><span><i class="dot" style="background:var(--cyan)"></i>Consumption (C)</span><b>${formatBillions(this.tallies.C)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--emerald)"></i>Investment (I)</span><b>${formatBillions(this.tallies.I)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--amber)"></i>Government (G)</span><b>${formatBillions(this.tallies.G)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--violet)"></i>Net Exports (NX)</span><b>${formatBillions(this.tallies.NX, true)}</b></div>
            </div>
            <div class="ledger-log">${logHtml}</div>
          </aside>
        </div>

        <section class="bins-grid" aria-label="GDP Sorting Bins">
          ${binsHtml}
        </section>
      </div>
    `;
    }
    bindSortStageEvents() {
      const card = this.root.querySelector("#active-receipt-card");
      card?.addEventListener("pointerdown", (e) => this.startReceiptDrag(e, card));
      this.root.querySelector("#btn-anomaly-fix")?.addEventListener("click", () => {
        this.handleAnomalyChoice(true);
      });
      this.root.querySelector("#btn-anomaly-keep")?.addEventListener("click", () => {
        this.handleAnomalyChoice(false);
      });
      this.root.querySelectorAll(".bin-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.dataset.cat;
          if (cat) this.handleSort(cat, btn);
        });
      });
    }
    renderDeflateStageHtml() {
      const q = this.currentQuarter;
      const inflationPct = q.cpi - 100;
      const inflationLabel = inflationPct >= 0 ? `+${inflationPct}% inflation vs base` : `${inflationPct}% deflation vs base`;
      const minSlider = Math.max(150, Math.round(q.realGdp * 0.65));
      const maxSlider = Math.round(q.nominalGdp * 1.25);
      const maxRef = Math.max(q.nominalGdp, this.deflatorValue, 1);
      const nomPct = Math.round(q.nominalGdp / maxRef * 100);
      const realPct = Math.min(100, Math.max(8, Math.round(this.deflatorValue / maxRef * 100)));
      const chipsHtml = q.deflatorChoices.map(
        (v) => `
        <button class="chip-btn ${v === this.deflatorValue ? "selected" : ""}" data-val="${v}" type="button">
          ${formatBillions(v)}
        </button>
      `
      ).join("");
      const calibratorNote = this.getAssists().cpiCalibrator ? `<div class="assist-tag" style="text-align:center;">CPI Guide Active: Target Real GDP is between ${formatBillions(q.realGdp - 20)} and ${formatBillions(q.realGdp + 20)}</div>` : "";
      return `
      <div class="deflate-layout">
        <section class="panel-box">
          <h2 class="panel-heading">Nominal Telemetry &amp; CPI Index</h2>
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Audited Nominal GDP</div>
              <div class="kpi-value" style="color:var(--amber)">${formatBillions(q.nominalGdp)}</div>
              <div class="kpi-sub">Current-dollar output</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">CPI Price Index</div>
              <div class="kpi-value" style="color:var(--cyan)">${q.cpi}</div>
              <div class="kpi-sub">${inflationLabel} (Base 100)</div>
            </div>
          </div>

          <div class="formula-banner">
            <strong>Real GDP = (Nominal GDP \xF7 CPI) \xD7 100</strong><br/>
            (${formatBillions(q.nominalGdp)} \xF7 ${q.cpi}) \xD7 100
          </div>

          <div class="bars-compare">
            <div class="bar-row">
              <div class="bar-row-head"><span>Nominal GDP (Inflated)</span><span>${formatBillions(q.nominalGdp)}</span></div>
              <div class="bar-track"><div class="bar-fill nominal" style="width:${nomPct}%"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>Your Real GDP Estimate</span><span id="bar-real-label">${formatBillions(this.deflatorValue)}</span></div>
              <div class="bar-track"><div id="bar-real-fill" class="bar-fill real" style="width:${realPct}%"></div></div>
            </div>
          </div>
          ${calibratorNote}
        </section>

        <section class="panel-box">
          <h2 class="panel-heading">Deflator Console</h2>
          <div class="deflate-readout">
            <span class="kpi-label" style="margin:0;">Selected Real GDP</span>
            <span id="deflator-val" class="deflate-readout-val">${formatBillions(this.deflatorValue)}</span>
          </div>

          <div class="slider-controls">
            <button class="step-btn" data-step="-10" type="button">-10</button>
            <button class="step-btn" data-step="-1" type="button">-1</button>
            <input id="deflator-slider" type="range" min="${minSlider}" max="${maxSlider}" step="1" value="${this.deflatorValue}" aria-label="Real GDP Deflator Slider" />
            <button class="step-btn" data-step="1" type="button">+1</button>
            <button class="step-btn" data-step="10" type="button">+10</button>
          </div>

          <div class="kpi-label" style="margin-top:4px;">Or Quick-Select Readout</div>
          <div class="quick-chips">${chipsHtml}</div>

          <button id="btn-lock-gdp" class="btn-primary" style="margin-top:auto;" type="button">
            LOCK REAL GDP \u2192
          </button>
        </section>
      </div>
    `;
    }
    bindDeflateStageEvents() {
      const slider = this.root.querySelector("#deflator-slider");
      slider?.addEventListener("input", () => {
        this.deflatorValue = Number(slider.value);
        this.audio.play("tick");
        this.updateDeflatorReadoutDom();
      });
      this.root.querySelectorAll(".step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.adjustDeflator(Number(btn.dataset.step));
        });
      });
      this.root.querySelectorAll(".chip-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.deflatorValue = Number(btn.dataset.val);
          this.audio.play("click");
          this.updateDeflatorReadoutDom();
        });
      });
      this.root.querySelector("#btn-lock-gdp")?.addEventListener("click", () => {
        this.handleLockRealGdp();
      });
    }
    renderDiagnoseStageHtml() {
      const q = this.currentQuarter;
      const prev = this.history[this.history.length - 2];
      const deltaPct = prev ? ((q.realGdp - prev.realGdp) / prev.realGdp * 100).toFixed(1) : "0.0";
      const deltaSign = Number(deltaPct) >= 0 ? "+" : "";
      const phaseCards = PHASE_META.map(
        (p) => `
        <button class="choice-card ${this.selectedPhase === p.id ? "selected" : ""}" data-phase="${p.id}" type="button">
          <strong>${p.label}</strong>
          <span>${p.hint}</span>
        </button>
      `
      ).join("");
      const laborCards = LABOR_META.map(
        (l) => `
        <button class="choice-card ${this.selectedLabor === l.id ? "selected" : ""}" data-labor="${l.id}" type="button">
          <strong>${l.label}</strong>
          <span>${l.hint}</span>
        </button>
      `
      ).join("");
      const canSubmit = Boolean(this.selectedPhase && this.selectedLabor);
      return `
      <div class="diagnose-layout">
        <section class="wave-panel">
          <div class="desk-header" style="margin:0;">
            <span class="panel-heading" style="font-size:15px;">Business-Cycle Wave (${escapeHtml(q.label)})</span>
            <span class="desk-counter">Real GDP: <b style="color:var(--emerald)">${formatBillions(q.realGdp)}</b> (${deltaSign}${deltaPct}%)</span>
          </div>
          <div class="wave-canvas-wrap">
            <canvas id="cycle-wave-canvas"></canvas>
          </div>
          <div class="macro-wire">
            <strong>Telemetry Wire:</strong> ${escapeHtml(q.macroWire)}
          </div>
          <div class="choice-grid-4">
            ${phaseCards}
          </div>
        </section>

        <section class="panel-box">
          <h2 class="panel-heading">Labor Market Dispatch</h2>
          <div class="labor-scenario-box">
            <span class="labor-scenario-tag">Field Report \u2022 Unemployment Classification</span>
            ${escapeHtml(q.unemployment.dispatch)}
          </div>

          <div class="kpi-label" style="margin:0;">Classify Unemployment Type</div>
          <div class="choice-grid-3">
            ${laborCards}
          </div>

          <button id="btn-submit-quarter" class="btn-primary" style="margin-top:auto;" type="button" ${canSubmit ? "" : "disabled"}>
            CERTIFY QUARTERLY REPORT
          </button>
        </section>
      </div>
    `;
    }
    bindDiagnoseStageEvents() {
      this.activeWaveCanvas = this.root.querySelector("#cycle-wave-canvas");
      this.root.querySelectorAll("[data-phase]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedPhase = btn.dataset.phase;
          this.audio.play("click");
          this.render();
        });
      });
      this.root.querySelectorAll("[data-labor]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedLabor = btn.dataset.labor;
          this.audio.play("click");
          this.render();
        });
      });
      this.root.querySelector("#btn-submit-quarter")?.addEventListener("click", () => {
        this.handleSubmitQuarter();
      });
    }
    renderSummaryStageHtml() {
      const q = this.currentQuarter;
      const acc = this.lastQuarterAccuracy;
      const isWarn = acc < 50;
      const gradeLabel = acc >= 90 ? "HONORS AUDIT" : acc >= 80 ? "CERTIFIED" : acc >= 50 ? "PASSED" : "AUDIT WARNING";
      return `
      <div class="center-modal-wrap">
        <div class="summary-card">
          <div class="summary-top">
            <div>
              <div class="title-kicker" style="margin-bottom:2px;">${escapeHtml(q.label)} Quarterly Report</div>
              <div class="summary-grade ${isWarn ? "warn" : ""}">${gradeLabel}</div>
            </div>
            <img class="bureau-emblem" style="width:54px;height:54px;" src="assets/sprites/bureau_emblem.png" alt="" />
          </div>

          <div class="summary-stats">
            <div class="stat-tile"><div class="lbl">Accuracy</div><div class="val">${acc}%</div></div>
            <div class="stat-tile"><div class="lbl">Real GDP</div><div class="val" style="color:var(--emerald)">${formatBillions(q.realGdp)}</div></div>
            <div class="stat-tile"><div class="lbl">Streak</div><div class="val" style="color:var(--amber)">${this.streak}Q</div></div>
            <div class="stat-tile"><div class="lbl">Quarter Bonus</div><div class="val">+${this.lastQuarterPoints}</div></div>
          </div>

          <div class="summary-notes">
            <div class="summary-note ${this.deflatorCorrect ? "ok" : "err"}">
              ${this.deflatorCorrect ? "\u2713" : "\u2717"} <b>CPI Deflation:</b> Nominal ${formatBillions(q.nominalGdp)} \xF7 CPI ${q.cpi} \xD7 100 = Real GDP ${formatBillions(q.realGdp)}.
            </div>
            <div class="summary-note ${this.phaseCorrect ? "ok" : "err"}">
              ${this.phaseCorrect ? "\u2713" : "\u2717"} <b>Cycle Phase (${q.phase.toUpperCase()}):</b> ${escapeHtml(q.phaseExplanation)}
            </div>
            <div class="summary-note ${this.laborCorrect ? "ok" : "err"}">
              ${this.laborCorrect ? "\u2713" : "\u2717"} <b>Unemployment (${q.unemployment.type.toUpperCase()}):</b> ${escapeHtml(q.unemployment.explanation)}
            </div>
            ${this.newlyUnlockedAssist ? `<div class="summary-note unlock">\u2605 ASSIST UNLOCKED: ${escapeHtml(this.newlyUnlockedAssist)}</div>` : ""}
            ${isWarn ? `<div class="summary-note err">\u26A0 Accuracy below 50% \u2014 1 Bureau Integrity Seal lost (${this.lives} remaining).</div>` : ""}
          </div>

          <div class="summary-actions">
            <button id="btn-next-quarter" class="btn-primary" type="button">
              NEXT QUARTER (${escapeHtml(generateQuarter(this.quarterIndex + 1, this.getAssists()).label)}) \u2192
            </button>
          </div>
        </div>
      </div>
    `;
    }
    bindSummaryStageEvents() {
      this.root.querySelector("#btn-next-quarter")?.addEventListener("click", () => {
        this.advanceToNextQuarter();
      });
    }
    renderGameOver() {
      this.root.innerHTML = `
      <div class="center-modal-wrap">
        <div class="summary-card">
          <div class="summary-top">
            <div>
              <div class="title-kicker" style="color:var(--coral);">Bureau Integrity Exhausted</div>
              <div class="summary-grade warn">AUDIT SUSPENDED</div>
            </div>
            <img class="bureau-emblem" style="width:58px;height:58px;opacity:0.75;" src="assets/sprites/bureau_emblem.png" alt="" />
          </div>

          <p class="title-sub" style="text-align:left;">
            Too many quarterly telemetry discrepancies triggered a Bureau recalibration. Review your metrics and launch a fresh audit cycle.
          </p>

          <div class="summary-stats">
            <div class="stat-tile"><div class="lbl">Final Score</div><div class="val">${this.score.toLocaleString("en-US")}</div></div>
            <div class="stat-tile"><div class="lbl">Best Score</div><div class="val" style="color:var(--emerald)">${this.save.highScore.toLocaleString("en-US")}</div></div>
            <div class="stat-tile"><div class="lbl">Quarters</div><div class="val" style="color:var(--amber)">${this.quartersCertifiedRun}</div></div>
            <div class="stat-tile"><div class="lbl">Best Streak</div><div class="val">${this.save.bestStreak}Q</div></div>
          </div>

          <div class="summary-actions">
            <button id="btn-restart-audit" class="btn-primary" type="button">RESTART AUDIT</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-restart-audit")?.addEventListener("click", () => {
        this.startNewRun();
      });
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("keydown", this.onKeyDown);
      window.removeEventListener("pointermove", this.onPointerMove);
      window.removeEventListener("pointerup", this.onPointerUp);
      window.removeEventListener("pointercancel", this.onPointerUp);
      this.unsubscribeAutoSave?.();
      this.audio.dispose();
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const root = document.getElementById("app");
    const bgCanvas = document.getElementById("bg-canvas");
    if (!root || !bgCanvas) {
      throw new Error("Missing #app or #bg-canvas root elements");
    }
    const controller = new GameController(root, bgCanvas);
    window.game = controller.createHandle();
    await controller.init();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzL0FtYmllbnRDYW52YXMudHMiLCAiLi4vc3JjL2NhbnZhcy9DeWNsZVdhdmVDaGFydC50cyIsICIuLi9zcmMvZGF0YS9lY29ub21pY3MudHMiLCAiLi4vc3JjL2dhbWUvR2FtZUNvbnRyb2xsZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gJ3JlZ2lzdGVyJyB8ICdjbGljaycgfCAnZXJyb3InIHwgJ2Fub21hbHknIHwgJ2xvY2snIHwgJ2NlcnRpZnknIHwgJ3RpY2snO1xuXG5jb25zdCBBVURJT19UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdGVsZW1ldHJ5Lm1wMycsXG4gIHJlZ2lzdGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZWdpc3Rlci53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gIGFub21hbHk6ICdhc3NldHMvYXVkaW8vc2Z4X2Fub21hbHkud2F2JyxcbiAgbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfbG9jay53YXYnLFxuICBjZXJ0aWZ5OiAnYXNzZXRzL2F1ZGlvL3NmeF9jZXJ0aWZ5LndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeUF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtYWNyb19wdWxzZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZFByb21pc2UpIHtcbiAgICAgIHRoaXMubG9hZFByb21pc2UgPSB0aGlzLm1hbmFnZXJcbiAgICAgICAgLmxvYWQoQVVESU9fVFJBQ0tTKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjksIGZhZGVNczogNzAwIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAvLyBBdWRpbyBsb2FkIGZhaWx1cmUgc2hvdWxkIG5ldmVyIGJsb2NrIGdhbWVwbGF5XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC45LCBmYWRlTXM6IDcwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7XG4gICAgICByYXRlLFxuICAgICAgaml0dGVyOiBrZXkgPT09ICd0aWNrJyA/IDAuMDQgOiAwLjAyLFxuICAgICAgbWluR2FwTXM6IGtleSA9PT0gJ3RpY2snID8gMzUgOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgTW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBBbWJpZW50Q2FudmFzIHtcbiAgcHJpdmF0ZSByZWFkb25seSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcmVhZG9ubHkgbW90ZXM6IE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHJlYWRvbmx5IHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIGFtYmllbnQgY2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcbiAgICB0aGlzLmxvYWRCYWNrZ3JvdW5kKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLmluaXRNb3RlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQmFja2dyb3VuZCgpOiB2b2lkIHtcbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0ltZyA9IGltZztcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvb2JzZXJ2YXRvcnlfYmcucG5nJztcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMubGVuZ3RoID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM0OyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5oZWlnaHQsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdnk6IC02IC0gTWF0aC5yYW5kb20oKSAqIDEyLFxuICAgICAgICByOiAxICsgTWF0aC5yYW5kb20oKSAqIDEuOCxcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudCA9IDE4KTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGVlZCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIDE3MDtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IG1heExpZmUsXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZDtcbiAgICAgIG0ueSArPSBtLnZ5ICogY2xhbXBlZDtcbiAgICAgIGlmIChtLnkgPCAtMTApIHtcbiAgICAgICAgbS55ID0gdGhpcy5oZWlnaHQgKyAxMDtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKSAqIHRoaXMud2lkdGg7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgLTEwKSBtLnggPSB0aGlzLndpZHRoICsgMTA7XG4gICAgICBpZiAobS54ID4gdGhpcy53aWR0aCArIDEwKSBtLnggPSAtMTA7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gY2xhbXBlZDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkO1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkO1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIHdpZHRoOiB3LCBoZWlnaHQ6IGggfSA9IHRoaXM7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIEJhc2Ugb2JzaWRpYW4gZmlsbFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA3MGIxNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gRHJhdyBnZW5lcmF0ZWQgb2JzZXJ2YXRvcnkgYmFja2Ryb3Agc2NhbGVkIGNvdmVyXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltZykge1xuICAgICAgY29uc3QgaXcgPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCB8fCAyMDQ4O1xuICAgICAgY29uc3QgaWggPSB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIGl3LCBoIC8gaWgpO1xuICAgICAgY29uc3QgZHcgPSBpdyAqIHNjYWxlO1xuICAgICAgY29uc3QgZGggPSBpaCAqIHNjYWxlO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNzI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsICh3IC0gZHcpIC8gMiwgKGggLSBkaCkgLyAyLCBkdywgZGgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgaG9yaXpvbnRhbCBzY2FuIGJlYW1cbiAgICBjb25zdCBzY2FuWSA9ICgodGhpcy50aW1lICogMzgpICUgKGggKyAxNjApKSAtIDgwO1xuICAgIGNvbnN0IHNjYW5HcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHNjYW5ZIC0gNDAsIDAsIHNjYW5ZICsgNDApO1xuICAgIHNjYW5HcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMTg5LCAyNDgsIDApJyk7XG4gICAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA0NSknKTtcbiAgICBzY2FuR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzY2FuR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgc2NhblkgLSA0MCwgdywgODApO1xuXG4gICAgLy8gU3VidGxlIGFtYmllbnQgdGVsZW1ldHJ5IHB1bHNlIHdhdmUgYWxvbmcgYm90dG9tIGVkZ2VcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBiYXNlWSA9IGggLSAyMjtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDE0KSB7XG4gICAgICBjb25zdCB5ID1cbiAgICAgICAgYmFzZVkgK1xuICAgICAgICBNYXRoLnNpbih4ICogMC4wMTEgKyB0aGlzLnRpbWUgKiAxLjYpICogNiArXG4gICAgICAgIE1hdGguc2luKHggKiAwLjAyOSAtIHRoaXMudGltZSAqIDAuOSkgKiAzO1xuICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGbG9hdGluZyB0ZWxlbWV0cnkgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDU2LCAxODksIDI0OCwgJHttLmFscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCwgbS55LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VsZWJyYXRvcnkgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHAuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgUXVhcnRlckhpc3RvcnlQb2ludCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBXYXZlQ2hhcnRPcHRpb25zIHtcbiAgcG9pbnRzOiBRdWFydGVySGlzdG9yeVBvaW50W107XG4gIHBvdGVudGlhbEdkcD86IG51bWJlcjtcbiAgaGlnaGxpZ2h0TGFzdD86IGJvb2xlYW47XG4gIGFuaW1hdGVkVGltZTogbnVtYmVyO1xuICBwcmV2aWV3TW9kZT86IGJvb2xlYW47XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkcmF3QnVzaW5lc3NDeWNsZVdhdmUoXG4gIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gIG9wdHM6IFdhdmVDaGFydE9wdGlvbnNcbik6IHZvaWQge1xuICBjb25zdCByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICBpZiAocmVjdC53aWR0aCA8IDIwIHx8IHJlY3QuaGVpZ2h0IDwgMjApIHJldHVybjtcblxuICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgY29uc3QgdyA9IE1hdGgucm91bmQocmVjdC53aWR0aCk7XG4gIGNvbnN0IGggPSBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0KTtcbiAgaWYgKGNhbnZhcy53aWR0aCAhPT0gTWF0aC5yb3VuZCh3ICogZHByKSB8fCBjYW52YXMuaGVpZ2h0ICE9PSBNYXRoLnJvdW5kKGggKiBkcHIpKSB7XG4gICAgY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgfVxuXG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuICBjdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICBjb25zdCBwYWRMID0gb3B0cy5wcmV2aWV3TW9kZSA/IDE4IDogNDg7XG4gIGNvbnN0IHBhZFIgPSBvcHRzLnByZXZpZXdNb2RlID8gMTggOiAyNjtcbiAgY29uc3QgcGFkVCA9IG9wdHMucHJldmlld01vZGUgPyAxNiA6IDI0O1xuICBjb25zdCBwYWRCID0gb3B0cy5wcmV2aWV3TW9kZSA/IDE4IDogMzA7XG4gIGNvbnN0IHBsb3RXID0gTWF0aC5tYXgoMTAsIHcgLSBwYWRMIC0gcGFkUik7XG4gIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoMTAsIGggLSBwYWRUIC0gcGFkQik7XG5cbiAgLy8gU3VidGxlIGNvb3JkaW5hdGUgZ3JpZFxuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMSknO1xuICBjdHgubGluZVdpZHRoID0gMTtcbiAgY29uc3QgZ3JpZFJvd3MgPSA0O1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSBncmlkUm93czsgaSsrKSB7XG4gICAgY29uc3QgZ3kgPSBwYWRUICsgKHBsb3RIICogaSkgLyBncmlkUm93cztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBneSk7XG4gICAgY3R4LmxpbmVUbyh3IC0gcGFkUiwgZ3kpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIGlmIChvcHRzLnByZXZpZXdNb2RlKSB7XG4gICAgLy8gTGl2ZSBhbmltYXRlZCBzaW5lLWxpa2UgbWFjcm8gd2F2ZSBmb3IgVGl0bGUgU2NyZWVuXG4gICAgY29uc3QgdCA9IG9wdHMuYW5pbWF0ZWRUaW1lO1xuICAgIC8vIFBvdGVudGlhbCB0cmVuZGxpbmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMzIpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBoIC0gcGFkQiAtIHBsb3RIICogMC4yNSk7XG4gICAgY3R4LmxpbmVUbyh3IC0gcGFkUiwgcGFkVCArIHBsb3RIICogMC4yOCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBnbG93aW5nIHdhdmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSA4MDsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIDgwO1xuICAgICAgY29uc3QgeCA9IHBhZEwgKyB1ICogcGxvdFc7XG4gICAgICBjb25zdCB0cmVuZFkgPSBoIC0gcGFkQiAtIHBsb3RIICogKDAuMjUgKyB1ICogMC40NSk7XG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odSAqIE1hdGguUEkgKiAzLjIgLSB0ICogMS4xKSAqIChwbG90SCAqIDAuMjQpO1xuICAgICAgY29uc3QgeSA9IHRyZW5kWSArIHdhdmU7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOGJkZjgnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTW92aW5nIHB1bHNlIGRvdFxuICAgIGNvbnN0IGRvdFUgPSAodCAqIDAuMTYpICUgMTtcbiAgICBjb25zdCBkb3RYID0gcGFkTCArIGRvdFUgKiBwbG90VztcbiAgICBjb25zdCBkb3RZID1cbiAgICAgIGggLSBwYWRCIC0gcGxvdEggKiAoMC4yNSArIGRvdFUgKiAwLjQ1KSArXG4gICAgICBNYXRoLnNpbihkb3RVICogTWF0aC5QSSAqIDMuMiAtIHQgKiAxLjEpICogKHBsb3RIICogMC4yNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzRkMzk5JztcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnIzM0ZDM5OSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhkb3RYLCBkb3RZLCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgcmV0dXJuO1xuICB9XG5cbiAgY29uc3QgcHRzID0gb3B0cy5wb2ludHM7XG4gIGlmIChwdHMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgY29uc3QgdmFscyA9IHB0cy5tYXAoKHApID0+IHAucmVhbEdkcCk7XG4gIGlmIChvcHRzLnBvdGVudGlhbEdkcCkgdmFscy5wdXNoKG9wdHMucG90ZW50aWFsR2RwKTtcbiAgY29uc3QgbWluVmFsID0gTWF0aC5mbG9vcigoTWF0aC5taW4oLi4udmFscykgLSAyNSkgLyAyMCkgKiAyMDtcbiAgY29uc3QgbWF4VmFsID0gTWF0aC5jZWlsKChNYXRoLm1heCguLi52YWxzKSArIDI1KSAvIDIwKSAqIDIwO1xuICBjb25zdCBzcGFuID0gTWF0aC5tYXgoNDAsIG1heFZhbCAtIG1pblZhbCk7XG5cbiAgY29uc3QgdG9YID0gKGlkeDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICBjb25zdCBpbm5lclBhZCA9IDI0O1xuICAgIGlmIChwdHMubGVuZ3RoID09PSAxKSByZXR1cm4gcGFkTCArIHBsb3RXICogMC41O1xuICAgIHJldHVybiBwYWRMICsgaW5uZXJQYWQgKyAoaWR4IC8gKHB0cy5sZW5ndGggLSAxKSkgKiBNYXRoLm1heCgxMCwgcGxvdFcgLSBpbm5lclBhZCAqIDIpO1xuICB9O1xuICBjb25zdCB0b1kgPSAodmFsOiBudW1iZXIpOiBudW1iZXIgPT4gcGFkVCArIHBsb3RIIC0gKCh2YWwgLSBtaW5WYWwpIC8gc3BhbikgKiBwbG90SDtcblxuICAvLyBZLWF4aXMgdGlja3NcbiAgY3R4LmZpbGxTdHlsZSA9ICcjNjQ3NDhiJztcbiAgY3R4LmZvbnQgPSAnMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgZm9yIChsZXQgaSA9IDA7IGkgPD0gZ3JpZFJvd3M7IGkrKykge1xuICAgIGNvbnN0IHZhbCA9IE1hdGgucm91bmQobWF4VmFsIC0gKHNwYW4gKiBpKSAvIGdyaWRSb3dzKTtcbiAgICBjb25zdCBneSA9IHBhZFQgKyAocGxvdEggKiBpKSAvIGdyaWRSb3dzO1xuICAgIGN0eC5maWxsVGV4dChgJCR7dmFsfUJgLCBwYWRMIC0gNywgZ3kpO1xuICB9XG5cbiAgLy8gUG90ZW50aWFsIEdEUCBUcmVuZGxpbmVcbiAgaWYgKG9wdHMucG90ZW50aWFsR2RwKSB7XG4gICAgY29uc3Qgc3RhcnRQb3RlbnRpYWwgPSBvcHRzLnBvdGVudGlhbEdkcCAtIChwdHMubGVuZ3RoIC0gMSkgKiA1O1xuICAgIGNvbnN0IHkwID0gdG9ZKHN0YXJ0UG90ZW50aWFsKTtcbiAgICBjb25zdCB5MSA9IHRvWShvcHRzLnBvdGVudGlhbEdkcCk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDVdKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIHkwKTtcbiAgICBjdHgubGluZVRvKHcgLSBwYWRSLCB5MSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuODgpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnUE9URU5USUFMIEdEUCBUUkVORCcsIHBhZEwgKyA4LCBNYXRoLm1heChwYWRUICsgMTAsIHkwIC0gMTEpKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgLy8gQ29vcmRpbmF0ZXMgZm9yIHBsb3R0ZWQgcG9pbnRzXG4gIGNvbnN0IGNvb3JkcyA9IHB0cy5tYXAoKHAsIGkpID0+ICh7IHg6IHRvWChpKSwgeTogdG9ZKHAucmVhbEdkcCksIHAgfSkpO1xuXG4gIC8vIEFyZWEgZmlsbCB1bmRlciBjdXJ2ZVxuICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBhZFQsIDAsIGggLSBwYWRCKTtcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI1KScpO1xuICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDEpJyk7XG4gIGN0eC5zYXZlKCk7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhjb29yZHNbMF0ueCwgaCAtIHBhZEIpO1xuICBjdHgubGluZVRvKGNvb3Jkc1swXS54LCBjb29yZHNbMF0ueSk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgY29vcmRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgIGNvbnN0IGN1cnIgPSBjb29yZHNbaV07XG4gICAgY29uc3QgbmV4dCA9IGNvb3Jkc1tpICsgMV07XG4gICAgY29uc3QgbWlkWCA9IChjdXJyLnggKyBuZXh0LngpIC8gMjtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhtaWRYLCBjdXJyLnksIG1pZFgsIG5leHQueSwgbmV4dC54LCBuZXh0LnkpO1xuICB9XG4gIGN0eC5saW5lVG8oY29vcmRzW2Nvb3Jkcy5sZW5ndGggLSAxXS54LCBoIC0gcGFkQik7XG4gIGN0eC5jbG9zZVBhdGgoKTtcbiAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gIGN0eC5maWxsKCk7XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gR2xvd2luZyBjdXJ2ZSBzdHJva2VcbiAgY3R4LnNhdmUoKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKGNvb3Jkc1swXS54LCBjb29yZHNbMF0ueSk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgY29vcmRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgIGNvbnN0IGN1cnIgPSBjb29yZHNbaV07XG4gICAgY29uc3QgbmV4dCA9IGNvb3Jkc1tpICsgMV07XG4gICAgY29uc3QgbWlkWCA9IChjdXJyLnggKyBuZXh0LngpIC8gMjtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhtaWRYLCBjdXJyLnksIG1pZFgsIG5leHQueSwgbmV4dC54LCBuZXh0LnkpO1xuICB9XG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gIGN0eC5zaGFkb3dDb2xvciA9ICcjMzhiZGY4JztcbiAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgY3R4LnN0cm9rZSgpO1xuICBjdHgucmVzdG9yZSgpO1xuXG4gIC8vIE5vZGVzICYgbGFiZWxzXG4gIGNvb3Jkcy5mb3JFYWNoKChjLCBpZHgpID0+IHtcbiAgICBjb25zdCBpc0xhc3QgPSBpZHggPT09IGNvb3Jkcy5sZW5ndGggLSAxICYmIG9wdHMuaGlnaGxpZ2h0TGFzdDtcbiAgICBpZiAoaXNMYXN0KSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDggKyBNYXRoLnNpbihvcHRzLmFuaW1hdGVkVGltZSAqIDQuNSkgKiAzLjU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjc1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYy54LCBjLnksIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzTGFzdCA/ICcjMzRkMzk5JyA6ICcjMzhiZGY4JztcbiAgICBjdHguc2hhZG93Q29sb3IgPSBpc0xhc3QgPyAnIzM0ZDM5OScgOiAnIzM4YmRmOCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBpc0xhc3QgPyAxMiA6IDY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYy54LCBjLnksIGlzTGFzdCA/IDUuNSA6IDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBWYWx1ZSBsYWJlbCBhYm92ZSBub2RlXG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzTGFzdCA/ICcjYTdmM2QwJyA6ICcjY2JkNWUxJztcbiAgICBjdHguZm9udCA9IGlzTGFzdCA/ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyA6ICcxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KGAkJHtjLnAucmVhbEdkcH1CYCwgYy54LCBjLnkgLSA5KTtcblxuICAgIC8vIFF1YXJ0ZXIgbGFiZWwgYWxvbmcgWC1heGlzXG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzTGFzdCA/ICcjMzhiZGY4JyA6ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICcxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KGMucC5sYWJlbC5yZXBsYWNlKCcgMjAnLCBcIiAnXCIpLCBjLngsIGggLSBwYWRCICsgOCk7XG4gIH0pO1xufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQW5vbWFseUNoZWNrLFxuICBDeWNsZVBoYXNlLFxuICBHZHBDYXRlZ29yeSxcbiAgTGVkZ2VyQXNzaXN0cyxcbiAgUXVhcnRlckRhdGEsXG4gIFF1YXJ0ZXJIaXN0b3J5UG9pbnQsXG4gIFJlY2VpcHRJdGVtLFxuICBVbmVtcGxveW1lbnRTY2VuYXJpbyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmVjZWlwdFRlbXBsYXRlIHtcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbiAgYmFzZUFtb3VudDogbnVtYmVyOyAvLyBwb3NpdGl2ZSBvciBuZWdhdGl2ZSAoaW1wb3J0cykgaW4gJEJcbiAgY2F0ZWdvcnk6IEdkcENhdGVnb3J5O1xuICByZWFzb246IHN0cmluZztcbiAgc3VzcGljaW91c0tleXdvcmQ/OiBzdHJpbmc7XG59XG5cbmNvbnN0IENfUkVDRUlQVFM6IFJlY2VpcHRUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgZGVzY3JpcHRpb246ICdIb3VzZWhvbGRzIGJ1eSBmcmVzaCBncm9jZXJpZXMgYW5kIHByb2R1Y2UgYXQgcmV0YWlsIHN1cGVybWFya2V0cycsXG4gICAgYmFzZUFtb3VudDogMTgwLFxuICAgIGNhdGVnb3J5OiAnQycsXG4gICAgcmVhc29uOiAnRmluYWwgY29uc3VtZXIgZ29vZHMgYm91Z2h0IGJ5IGhvdXNlaG9sZHMgY291bnQgaW4gQ29uc3VtcHRpb24gKEMpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0ZhbWlsaWVzIHBheSBmb3Igcm91dGluZSBkZW50YWwgY2hlY2t1cHMgYW5kIG91dHBhdGllbnQgbWVkaWNhbCBjYXJlJyxcbiAgICBiYXNlQW1vdW50OiAxNDAsXG4gICAgY2F0ZWdvcnk6ICdDJyxcbiAgICByZWFzb246ICdIb3VzZWhvbGQgc3BlbmRpbmcgb24gcGVyc29uYWwgc2VydmljZXMgY291bnRzIGluIENvbnN1bXB0aW9uIChDKS4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdDb25zdW1lcnMgcHVyY2hhc2UgbmV3bHkgbWFudWZhY3R1cmVkIGVsZWN0cmljIGJpY3ljbGVzJyxcbiAgICBiYXNlQW1vdW50OiAxMTAsXG4gICAgY2F0ZWdvcnk6ICdDJyxcbiAgICByZWFzb246ICdOZXcgZHVyYWJsZSBnb29kcyBwdXJjaGFzZWQgYnkgaG91c2Vob2xkcyBjb3VudCBpbiBDb25zdW1wdGlvbiAoQykuJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnUmVzaWRlbnRzIHBheSBtb250aGx5IHN0cmVhbWluZywgaW50ZXJuZXQsIGFuZCBob21lIHV0aWxpdHkgYmlsbHMnLFxuICAgIGJhc2VBbW91bnQ6IDEyNSxcbiAgICBjYXRlZ29yeTogJ0MnLFxuICAgIHJlYXNvbjogJ0hvdXNlaG9sZCBwdXJjaGFzZXMgb2Ygb25nb2luZyBzZXJ2aWNlcyBjb3VudCBpbiBDb25zdW1wdGlvbiAoQykuJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnRGluZXJzIHNwZW5kIG9uIGZyZXNobHkgcHJlcGFyZWQgbWVhbHMgYXQgbmVpZ2hib3Job29kIHJlc3RhdXJhbnRzJyxcbiAgICBiYXNlQW1vdW50OiAxMzUsXG4gICAgY2F0ZWdvcnk6ICdDJyxcbiAgICByZWFzb246ICdGaW5hbCBjb25zdW1lciBmb29kIHNlcnZpY2VzIGNvdW50IGluIENvbnN1bXB0aW9uIChDKS4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdDb25zdW1lcnMgYnV5IGJyYW5kLW5ldyB3aW50ZXIgY29hdHMgZnJvbSBkb21lc3RpYyByZXRhaWwgc3RvcmVzJyxcbiAgICBiYXNlQW1vdW50OiA5NSxcbiAgICBjYXRlZ29yeTogJ0MnLFxuICAgIHJlYXNvbjogJ05ldyByZXRhaWwgYXBwYXJlbCBib3VnaHQgYnkgaG91c2Vob2xkcyBjb3VudHMgaW4gQ29uc3VtcHRpb24gKEMpLicsXG4gIH0sXG5dO1xuXG5jb25zdCBJX1JFQ0VJUFRTOiBSZWNlaXB0VGVtcGxhdGVbXSA9IFtcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnVGVjaCBmaXJtIGJ1eXMgbmV3IGhpZ2gtZGVuc2l0eSBzZXJ2ZXIgcmFja3MgZm9yIGl0cyBkYXRhIGNlbnRlcicsXG4gICAgYmFzZUFtb3VudDogMTUwLFxuICAgIGNhdGVnb3J5OiAnSScsXG4gICAgcmVhc29uOiAnTmV3IGJ1c2luZXNzIGNhcGl0YWwgZXF1aXBtZW50IGNvdW50cyBpbiBJbnZlc3RtZW50IChJKS4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdEZXZlbG9wZXIgY29uc3RydWN0cyBhIGJyYW5kLW5ldyByZXNpZGVudGlhbCBhcGFydG1lbnQgY29tcGxleCcsXG4gICAgYmFzZUFtb3VudDogMTY1LFxuICAgIGNhdGVnb3J5OiAnSScsXG4gICAgcmVhc29uOiAnTmV3IHJlc2lkZW50aWFsIGNvbnN0cnVjdGlvbiBpcyBjbGFzc2lmaWVkIHVuZGVyIEludmVzdG1lbnQgKEkpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0Zhcm0gbWFjaGluZXJ5IHBsYW50IGFkZHMgbmV3bHkgYnVpbHQgdW5zb2xkIHRyYWN0b3JzIHRvIHdhcmVob3VzZSBpbnZlbnRvcnknLFxuICAgIGJhc2VBbW91bnQ6IDg1LFxuICAgIGNhdGVnb3J5OiAnSScsXG4gICAgcmVhc29uOiAnQWRkaXRpb25zIHRvIGJ1c2luZXNzIGludmVudG9yaWVzIGNvdW50IGFzIEludmVzdG1lbnQgKEkpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0xvZ2lzdGljcyBjb21wYW55IHB1cmNoYXNlcyBhIGZsZWV0IG9mIG5ldyBlbGVjdHJpYyBkZWxpdmVyeSB2YW5zJyxcbiAgICBiYXNlQW1vdW50OiAxMjAsXG4gICAgY2F0ZWdvcnk6ICdJJyxcbiAgICByZWFzb246ICdOZXcgY29tbWVyY2lhbCB2ZWhpY2xlcyBib3VnaHQgYnkgZmlybXMgY291bnQgaW4gSW52ZXN0bWVudCAoSSkuJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnU2VtaWNvbmR1Y3RvciBtYW51ZmFjdHVyZXIgaW5zdGFsbHMgbmV3IHJvYm90aWMgbGl0aG9ncmFwaHkgbWFjaGluZXMnLFxuICAgIGJhc2VBbW91bnQ6IDE0MCxcbiAgICBjYXRlZ29yeTogJ0knLFxuICAgIHJlYXNvbjogJ0J1c2luZXNzIHNwZW5kaW5nIG9uIG5ldyBmYWN0b3J5IG1hY2hpbmVyeSBjb3VudHMgaW4gSW52ZXN0bWVudCAoSSkuJyxcbiAgfSxcbl07XG5cbmNvbnN0IEdfUkVDRUlQVFM6IFJlY2VpcHRUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgZGVzY3JpcHRpb246ICdDaXR5IGdvdmVybm1lbnQgYnVpbGRzIGEgbmV3IHB1YmxpYyBzdXNwZW5zaW9uIGJyaWRnZSBvdmVyIHRoZSByaXZlcicsXG4gICAgYmFzZUFtb3VudDogMTcwLFxuICAgIGNhdGVnb3J5OiAnRycsXG4gICAgcmVhc29uOiAnUHVibGljIGluZnJhc3RydWN0dXJlIGJ1aWx0IGJ5IGdvdmVybm1lbnQgY291bnRzIGluIEdvdmVybm1lbnQgU3BlbmRpbmcgKEcpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ1N0YXRlIGFnZW5jeSBwdXJjaGFzZXMgbmV3IGZpcmUgZW5naW5lcyBhbmQgZW1lcmdlbmN5IHJlc2N1ZSBnZWFyJyxcbiAgICBiYXNlQW1vdW50OiAxMTUsXG4gICAgY2F0ZWdvcnk6ICdHJyxcbiAgICByZWFzb246ICdHb3Zlcm5tZW50IHB1cmNoYXNlcyBvZiBuZXcgZXF1aXBtZW50IGNvdW50IGluIEdvdmVybm1lbnQgU3BlbmRpbmcgKEcpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ011bmljaXBhbCBzY2hvb2wgZGlzdHJpY3QgcGF5cyBzYWxhcmllcyB0byBwdWJsaWMgaGlnaCBzY2hvb2wgdGVhY2hlcnMnLFxuICAgIGJhc2VBbW91bnQ6IDEzMCxcbiAgICBjYXRlZ29yeTogJ0cnLFxuICAgIHJlYXNvbjogJ0dvdmVybm1lbnQgcGF5cm9sbCBmb3IgcHVibGljIHNlcnZpY2VzIGNvdW50cyBpbiBHb3Zlcm5tZW50IFNwZW5kaW5nIChHKS4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdOYXRpb25hbCB3ZWF0aGVyIGJ1cmVhdSB1cGdyYWRlcyBEb3BwbGVyIHJhZGFyIHN0YXRpb25zIG5hdGlvbndpZGUnLFxuICAgIGJhc2VBbW91bnQ6IDEwNSxcbiAgICBjYXRlZ29yeTogJ0cnLFxuICAgIHJlYXNvbjogJ0ZlZGVyYWwgcHVyY2hhc2VzIG9mIGdvb2RzIGFuZCBzeXN0ZW1zIGNvdW50IGluIEdvdmVybm1lbnQgU3BlbmRpbmcgKEcpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0NvdW50eSB0cmFuc2l0IGF1dGhvcml0eSBjb21taXNzaW9ucyBuZXcgZWxlY3RyaWMgY29tbXV0ZXIgYnVzZXMnLFxuICAgIGJhc2VBbW91bnQ6IDEyMCxcbiAgICBjYXRlZ29yeTogJ0cnLFxuICAgIHJlYXNvbjogJ1B1YmxpYyB0cmFuc2l0IGNhcGl0YWwgcHVyY2hhc2VzIGNvdW50IGluIEdvdmVybm1lbnQgU3BlbmRpbmcgKEcpLicsXG4gIH0sXG5dO1xuXG5jb25zdCBOWF9FWFBPUlRfUkVDRUlQVFM6IFJlY2VpcHRUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgZGVzY3JpcHRpb246ICdEb21lc3RpYyB2aW5leWFyZHMgZXhwb3J0IGJvdHRsZWQgd2luZSB0byBvdmVyc2VhcyBkaXN0cmlidXRvcnMnLFxuICAgIGJhc2VBbW91bnQ6IDEyMCxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdEb21lc3RpY2FsbHkgcHJvZHVjZWQgZXhwb3J0cyAoK1gpIGFkZCB0byBOZXQgRXhwb3J0cyAoTlgpLicsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0xvY2FsIGFlcm9zcGFjZSBmYWN0b3J5IHNlbGxzIGNvbW1lcmNpYWwgamV0IHR1cmJpbmVzIHRvIGZvcmVpZ24gYWlybGluZXMnLFxuICAgIGJhc2VBbW91bnQ6IDEzNSxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdFeHBvcnRzIG9mIGRvbWVzdGljYWxseSBtYWRlIGdvb2RzICgrWCkgYWRkIHRvIE5ldCBFeHBvcnRzIChOWCkuJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnRm9yZWlnbiB0b3VyaXN0cyBidXkgZG9tZXN0aWMgcmFpbCBwYXNzZXMgYW5kIGhvdGVsIHN0YXlzJyxcbiAgICBiYXNlQW1vdW50OiA4MCxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdGb3JlaWduIHNwZW5kaW5nIG9uIGRvbWVzdGljIHNlcnZpY2VzIGNvdW50cyBhcyBhbiBleHBvcnQgKCtYKSBpbiBOWC4nLFxuICB9LFxuXTtcblxuY29uc3QgTlhfSU1QT1JUX1JFQ0VJUFRTOiBSZWNlaXB0VGVtcGxhdGVbXSA9IFtcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnSW1wb3J0ZWQgc21hcnRwaG9uZXMgbWFudWZhY3R1cmVkIGFicm9hZCBhcmUgc29sZCB0byBsb2NhbCBidXllcnMnLFxuICAgIGJhc2VBbW91bnQ6IC05MCxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdJbXBvcnRzICgtTSkgYXJlIHN1YnRyYWN0ZWQgaW4gTmV0IEV4cG9ydHMgKFggLSBNKSBiZWNhdXNlIHRoZXkgd2VyZSBtYWRlIGFicm9hZC4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdEb21lc3RpYyByZXRhaWxlcnMgaW1wb3J0IGZvcmVpZ24tYnVpbHQgZXNwcmVzc28gbWFjaGluZXMgZm9yIGxvY2FsIHNhbGUnLFxuICAgIGJhc2VBbW91bnQ6IC02NSxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdGb3JlaWduLW1hZGUgaW1wb3J0cyAoLU0pIHN1YnRyYWN0IGZyb20gTmV0IEV4cG9ydHMgKE5YKS4nLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdOYXRpb25hbCBlbmVyZ3kgZ3JpZCBpbXBvcnRzIHJlZmluZWQgbmF0dXJhbCBnYXMgZnJvbSBvdmVyc2VhcyBzdXBwbGllcnMnLFxuICAgIGJhc2VBbW91bnQ6IC03NSxcbiAgICBjYXRlZ29yeTogJ05YJyxcbiAgICByZWFzb246ICdJbXBvcnRlZCBnb29kcyAoLU0pIHJlZHVjZSBOZXQgRXhwb3J0cyAoWCAtIE0pLicsXG4gIH0sXG5dO1xuXG5jb25zdCBFWENMVURFRF9SRUNFSVBUUzogUmVjZWlwdFRlbXBsYXRlW10gPSBbXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0NvbW1lcmNpYWwgYmFrZXJ5IGJ1eXMgYnVsayBmbG91ciB0byBiYWtlIGludG8gbG9hdmVzIG9mIGJyZWFkJyxcbiAgICBiYXNlQW1vdW50OiA0MCxcbiAgICBjYXRlZ29yeTogJ0VYQ0xVREVEJyxcbiAgICByZWFzb246ICdJbnRlcm1lZGlhdGUgZ29vZCBcdTIwMTQgZmxvdXIgaXMgYWxyZWFkeSBjb3VudGVkIGluIHRoZSBmaW5hbCByZXRhaWwgcHJpY2Ugb2YgYnJlYWQuJyxcbiAgICBzdXNwaWNpb3VzS2V5d29yZDogJ2Zsb3VyIHRvIGJha2UnLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdVc2VkIGNhciBpcyBzb2xkIHByaXZhdGVseSBiZXR3ZWVuIHR3byBuZWlnaGJvcnMnLFxuICAgIGJhc2VBbW91bnQ6IDgwLFxuICAgIGNhdGVnb3J5OiAnRVhDTFVERUQnLFxuICAgIHJlYXNvbjogJ1NlY29uZGhhbmQgc2FsZSBcdTIwMTQgdXNlZCBnb29kcyB3ZXJlIGFscmVhZHkgY291bnRlZCBpbiBHRFAgd2hlbiBmaXJzdCBwcm9kdWNlZC4nLFxuICAgIHN1c3BpY2lvdXNLZXl3b3JkOiAnVXNlZCBjYXInLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdHb3Zlcm5tZW50IG1haWxzIG1vbnRobHkgU29jaWFsIFNlY3VyaXR5IGNoZWNrcyB0byByZXRpcmVkIGNpdGl6ZW5zJyxcbiAgICBiYXNlQW1vdW50OiAxMTAsXG4gICAgY2F0ZWdvcnk6ICdFWENMVURFRCcsXG4gICAgcmVhc29uOiAnVHJhbnNmZXIgcGF5bWVudCBcdTIwMTQgbm8gY3VycmVudCBnb29kIG9yIHNlcnZpY2UgaXMgcHJvZHVjZWQgaW4gZXhjaGFuZ2UuJyxcbiAgICBzdXNwaWNpb3VzS2V5d29yZDogJ1NvY2lhbCBTZWN1cml0eSBjaGVja3MnLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdJbnZlc3RvciBidXlzIDEwMCBzaGFyZXMgb2YgZXhpc3RpbmcgY29ycG9yYXRlIHN0b2NrIG9uIGFuIGV4Y2hhbmdlJyxcbiAgICBiYXNlQW1vdW50OiA5NSxcbiAgICBjYXRlZ29yeTogJ0VYQ0xVREVEJyxcbiAgICByZWFzb246ICdQdXJlIGZpbmFuY2lhbCB0cmFuc2FjdGlvbiBcdTIwMTQgdHJhbnNmZXJzIG93bmVyc2hpcCB3aXRob3V0IHByb2R1Y2luZyBuZXcgb3V0cHV0LicsXG4gICAgc3VzcGljaW91c0tleXdvcmQ6ICdleGlzdGluZyBjb3Jwb3JhdGUgc3RvY2snLFxuICB9LFxuICB7XG4gICAgZGVzY3JpcHRpb246ICdBdXRvIGFzc2VtYmx5IHBsYW50IHB1cmNoYXNlcyBzdGVlbCBzaGVldHMgdG8gc3RhbXAgaW50byBuZXcgY2FyIGRvb3JzJyxcbiAgICBiYXNlQW1vdW50OiA1NSxcbiAgICBjYXRlZ29yeTogJ0VYQ0xVREVEJyxcbiAgICByZWFzb246ICdJbnRlcm1lZGlhdGUgZ29vZCBcdTIwMTQgY291bnRpbmcgc3RlZWwgcGx1cyB0aGUgZmluaXNoZWQgY2FyIHdvdWxkIGRvdWJsZS1jb3VudC4nLFxuICAgIHN1c3BpY2lvdXNLZXl3b3JkOiAnc3RlZWwgc2hlZXRzIHRvIHN0YW1wJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnUGFyZW50IGNvb2tzIGEgaG9tZW1hZGUgZGlubmVyIGF0IGhvbWUgZm9yIHRoZSBmYW1pbHkgKHVucGFpZCknLFxuICAgIGJhc2VBbW91bnQ6IDMwLFxuICAgIGNhdGVnb3J5OiAnRVhDTFVERUQnLFxuICAgIHJlYXNvbjogJ05vbi1tYXJrZXQgaG91c2Vob2xkIHByb2R1Y3Rpb24gaXMgZXhjbHVkZWQgZnJvbSBvZmZpY2lhbCBHRFAgZmlndXJlcy4nLFxuICAgIHN1c3BpY2lvdXNLZXl3b3JkOiAnaG9tZW1hZGUgZGlubmVyJyxcbiAgfSxcbiAge1xuICAgIGRlc2NyaXB0aW9uOiAnQ29sbGVjdG9yIGJ1eXMgYSB2aW50YWdlIDE5OTggY29taWMgYm9vayBmcm9tIGFuIGFudGlxdWUgZGVhbGVyJyxcbiAgICBiYXNlQW1vdW50OiAyNSxcbiAgICBjYXRlZ29yeTogJ0VYQ0xVREVEJyxcbiAgICByZWFzb246ICdVc2VkL3ZpbnRhZ2UgcmVzYWxlIFx1MjAxNCBub3QgcHJvZHVjZWQgaW4gdGhlIGN1cnJlbnQgYWNjb3VudGluZyBwZXJpb2QuJyxcbiAgICBzdXNwaWNpb3VzS2V5d29yZDogJ3ZpbnRhZ2UgMTk5OCcsXG4gIH0sXG4gIHtcbiAgICBkZXNjcmlwdGlvbjogJ0ZlZGVyYWwgYnVyZWF1IGRpc3RyaWJ1dGVzIHVuZW1wbG95bWVudCBpbnN1cmFuY2UgYmVuZWZpdHMgdG8gam9iIHNlZWtlcnMnLFxuICAgIGJhc2VBbW91bnQ6IDcwLFxuICAgIGNhdGVnb3J5OiAnRVhDTFVERUQnLFxuICAgIHJlYXNvbjogJ1RyYW5zZmVyIHBheW1lbnQgXHUyMDE0IHJlZGlzdHJpYnV0ZXMgaW5jb21lIHJhdGhlciB0aGFuIHB1cmNoYXNpbmcgbmV3IG91dHB1dC4nLFxuICAgIHN1c3BpY2lvdXNLZXl3b3JkOiAndW5lbXBsb3ltZW50IGluc3VyYW5jZScsXG4gIH0sXG5dO1xuXG5jb25zdCBVTkVNUExPWU1FTlRfU0NFTkFSSU9TOiBVbmVtcGxveW1lbnRTY2VuYXJpb1tdID0gW1xuICAvLyBGcmljdGlvbmFsXG4gIHtcbiAgICBpZDogJ3VfZnJpY18xJyxcbiAgICBkaXNwYXRjaDogJ1JlY2VudCB1bml2ZXJzaXR5IGdyYWR1YXRlIGlzIGFjdGl2ZWx5IGludGVydmlld2luZyBmb3IgaGVyIGZpcnN0IGRhdGEtYW5hbHlzdCBwb3NpdGlvbiAoMyB3ZWVrcyBzZWFyY2hpbmcpLicsXG4gICAgdHlwZTogJ2ZyaWN0aW9uYWwnLFxuICAgIGV4cGxhbmF0aW9uOiAnRnJpY3Rpb25hbCB1bmVtcGxveW1lbnQgb2NjdXJzIHdoZW4gd29ya2VycyBhcmUgdGVtcG9yYXJpbHkgYmV0d2VlbiBqb2JzIG9yIG5ld2x5IGVudGVyaW5nIHRoZSB3b3JrZm9yY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndV9mcmljXzInLFxuICAgIGRpc3BhdGNoOiAnRXhwZXJpZW5jZWQgbnVyc2Ugdm9sdW50YXJpbHkgcmVsb2NhdGVkIHRvIGEgbmV3IGNpdHkgYW5kIGlzIGNvbXBhcmluZyB0d28gaG9zcGl0YWwgam9iIG9mZmVycy4nLFxuICAgIHR5cGU6ICdmcmljdGlvbmFsJyxcbiAgICBleHBsYW5hdGlvbjogJ0ZyaWN0aW9uYWwgdW5lbXBsb3ltZW50IHJlZmxlY3RzIHNob3J0LXRlcm0gam9iIHRyYW5zaXRpb25zIGFuZCBnZW9ncmFwaGljIG1vdmVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VfZnJpY18zJyxcbiAgICBkaXNwYXRjaDogJ1NvZnR3YXJlIGVuZ2luZWVyIHF1aXQgYSByb2xlIHRvIHNlYXJjaCBmb3IgYSBiZXR0ZXItbWF0Y2hpbmcgc3RhcnR1cCBvcHBvcnR1bml0eSBpbiBhIGdyb3dpbmcgbWFya2V0LicsXG4gICAgdHlwZTogJ2ZyaWN0aW9uYWwnLFxuICAgIGV4cGxhbmF0aW9uOiAnVm9sdW50YXJ5IGpvYiBzZWFyY2ggZm9yIGEgYmV0dGVyIHNraWxsIG1hdGNoIGlzIGNsYXNzaWMgRnJpY3Rpb25hbCB1bmVtcGxveW1lbnQuJyxcbiAgfSxcbiAgLy8gU3RydWN0dXJhbFxuICB7XG4gICAgaWQ6ICd1X3N0cnVjXzEnLFxuICAgIGRpc3BhdGNoOiAnQXV0b21hdGVkIGhpZ2h3YXkgdG9sbCBzY2FubmVycyBwZXJtYW5lbnRseSBlbGltaW5hdGUgMzgsMDAwIG1hbnVhbCB0b2xsLWJvb3RoIGNvbGxlY3RvciBqb2JzLicsXG4gICAgdHlwZTogJ3N0cnVjdHVyYWwnLFxuICAgIGV4cGxhbmF0aW9uOiAnU3RydWN0dXJhbCB1bmVtcGxveW1lbnQgaGFwcGVucyB3aGVuIHRlY2hub2xvZ3kgb3IgaW5kdXN0cnkgc2hpZnRzIHBlcm1hbmVudGx5IG9ic29sZXRlIHNwZWNpZmljIGpvYiBza2lsbHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndV9zdHJ1Y18yJyxcbiAgICBkaXNwYXRjaDogJ0NvYWwtcGxhbnQgdGVjaG5pY2lhbnMgc3RydWdnbGUgdG8gZmluZCBvcGVuaW5ncyBhcyB0aGUgcmVnaW9uIHNoaWZ0cyBwZXJtYW5lbnRseSB0byBzb2xhciBhbmQgd2luZCB0dXJiaW5lcy4nLFxuICAgIHR5cGU6ICdzdHJ1Y3R1cmFsJyxcbiAgICBleHBsYW5hdGlvbjogJ0EgbG9uZy10ZXJtIG1pc21hdGNoIGJldHdlZW4gd29ya2Vyc1x1MjAxOSBza2lsbHMgYW5kIGV2b2x2aW5nIGluZHVzdHJ5IGRlbWFuZCBpcyBTdHJ1Y3R1cmFsIHVuZW1wbG95bWVudC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd1X3N0cnVjXzMnLFxuICAgIGRpc3BhdGNoOiAnUHJpbnQtdHlwZXNldHRpbmcgc3BlY2lhbGlzdHMgcmVtYWluIHVuZW1wbG95ZWQgYWZ0ZXIgcHVibGlzaGVycyBwZXJtYW5lbnRseSB0cmFuc2l0aW9uIHRvIGRpZ2l0YWwgd29ya2Zsb3dzLicsXG4gICAgdHlwZTogJ3N0cnVjdHVyYWwnLFxuICAgIGV4cGxhbmF0aW9uOiAnUGVybWFuZW50IHRlY2hub2xvZ2ljYWwgZGlzcGxhY2VtZW50IG9mIGFuIG9jY3VwYXRpb24gY2F1c2VzIFN0cnVjdHVyYWwgdW5lbXBsb3ltZW50LicsXG4gIH0sXG4gIC8vIEN5Y2xpY2FsXG4gIHtcbiAgICBpZDogJ3VfY3ljXzEnLFxuICAgIGRpc3BhdGNoOiAnQXBwbGlhbmNlIGZhY3RvcmllcyBsYXkgb2ZmIDE0LDAwMCBhc3NlbWJseSB3b3JrZXJzIGFzIGNvbnN1bWVyIGRlbWFuZCBkcm9wcyBzaGFycGx5IGR1cmluZyBhbiBlY29ub21pYyBkb3dudHVybi4nLFxuICAgIHR5cGU6ICdjeWNsaWNhbCcsXG4gICAgZXhwbGFuYXRpb246ICdDeWNsaWNhbCB1bmVtcGxveW1lbnQgcmlzZXMgZGlyZWN0bHkgZnJvbSBmYWxsaW5nIGFnZ3JlZ2F0ZSBkZW1hbmQgZHVyaW5nIGEgcmVjZXNzaW9uL2NvbnRyYWN0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VfY3ljXzInLFxuICAgIGRpc3BhdGNoOiAnQ29tbWVyY2lhbCBidWlsZGVycyBmdXJsb3VnaCBjb25zdHJ1Y3Rpb24gY3Jld3MgbmF0aW9ud2lkZSBhcyBidXNpbmVzcyBpbnZlc3RtZW50IGNvbnRyYWN0cyBpbiBhIHNsdW1wLicsXG4gICAgdHlwZTogJ2N5Y2xpY2FsJyxcbiAgICBleHBsYW5hdGlvbjogJ0pvYiBsb3NzZXMgdGllZCB0byB0aGUgZG93bndhcmQgcGhhc2Ugb2YgdGhlIGJ1c2luZXNzIGN5Y2xlIGFyZSBDeWNsaWNhbCB1bmVtcGxveW1lbnQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndV9jeWNfMycsXG4gICAgZGlzcGF0Y2g6ICdBaXJsaW5lcyBhbmQgaG90ZWxzIGN1dCAyMiwwMDAgc3RhZmYgYXMgdHJhdmVsIHNwZW5kaW5nIGZhbGxzIGR1cmluZyBhIGJyb2FkIG1hY3JvZWNvbm9taWMgcmVjZXNzaW9uLicsXG4gICAgdHlwZTogJ2N5Y2xpY2FsJyxcbiAgICBleHBsYW5hdGlvbjogJ0Rvd250dXJuLWRyaXZlbiBsYXlvZmZzIGFjcm9zcyBpbmR1c3RyaWVzIHJlcHJlc2VudCBDeWNsaWNhbCB1bmVtcGxveW1lbnQuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBJTklUSUFMX0hJU1RPUlk6IFF1YXJ0ZXJIaXN0b3J5UG9pbnRbXSA9IFtcbiAgeyBsYWJlbDogJ1EyIDIwMjUnLCByZWFsR2RwOiA0NDUsIG5vbWluYWxHZHA6IDQ2NywgY3BpOiAxMDUsIHBoYXNlOiAndHJvdWdoJyB9LFxuICB7IGxhYmVsOiAnUTMgMjAyNScsIHJlYWxHZHA6IDQ3MCwgbm9taW5hbEdkcDogNDk4LCBjcGk6IDEwNiwgcGhhc2U6ICdleHBhbnNpb24nIH0sXG4gIHsgbGFiZWw6ICdRNCAyMDI1JywgcmVhbEdkcDogNDk1LCBub21pbmFsR2RwOiA1MzUsIGNwaTogMTA4LCBwaGFzZTogJ2V4cGFuc2lvbicgfSxcbl07XG5cbmludGVyZmFjZSBRdWFydGVyQmx1ZXByaW50IHtcbiAgcmVhbEdkcDogbnVtYmVyO1xuICBjcGk6IG51bWJlcjtcbiAgcG90ZW50aWFsR2RwOiBudW1iZXI7XG4gIHBoYXNlOiBDeWNsZVBoYXNlO1xuICBtYWNyb1dpcmU6IHN0cmluZztcbiAgcGhhc2VFeHBsYW5hdGlvbjogc3RyaW5nO1xuICB1bmVtcGxveW1lbnRQb29sOiAnZnJpY3Rpb25hbCcgfCAnc3RydWN0dXJhbCcgfCAnY3ljbGljYWwnO1xufVxuXG4vLyBSZXBlYXRpbmcgcmVhbGlzdGljIDgtcXVhcnRlciBtYWNybyBjeWNsZSAoRXhwYW5zaW9uIC0+IFBlYWsgLT4gQ29udHJhY3Rpb24gLT4gVHJvdWdoIC0+IEV4cGFuc2lvbi4uLilcbmNvbnN0IENZQ0xFX0JMVUVQUklOVFM6IFF1YXJ0ZXJCbHVlcHJpbnRbXSA9IFtcbiAge1xuICAgIHJlYWxHZHA6IDUyNSxcbiAgICBjcGk6IDExMixcbiAgICBwb3RlbnRpYWxHZHA6IDUxNSxcbiAgICBwaGFzZTogJ2V4cGFuc2lvbicsXG4gICAgbWFjcm9XaXJlOiAnUmVhbCBHRFAgYWNjZWxlcmF0ZXMgKzYuMSUgYWJvdmUgbGFzdCBxdWFydGVyOyBmYWN0b3J5IG9yZGVycyBhbmQgaGlyaW5nIGNsaW1iIHN0ZWFkaWx5LicsXG4gICAgcGhhc2VFeHBsYW5hdGlvbjogJ1N1c3RhaW5lZCBwb3NpdGl2ZSBSZWFsIEdEUCBncm93dGggYWJvdmUgdGhlIHByaW9yIHF1YXJ0ZXIgc2lnbmFscyBhbiBFeHBhbnNpb24uJyxcbiAgICB1bmVtcGxveW1lbnRQb29sOiAnZnJpY3Rpb25hbCcsXG4gIH0sXG4gIHtcbiAgICByZWFsR2RwOiA1NDAsXG4gICAgY3BpOiAxMjAsXG4gICAgcG90ZW50aWFsR2RwOiA1MjAsXG4gICAgcGhhc2U6ICdwZWFrJyxcbiAgICBtYWNyb1dpcmU6ICdPdXRwdXQgaGl0cyBhIGN5Y2xlIGNyZXN0IGFib3ZlIHRyZW5kICgrMi44JSksIGNhcGFjaXR5IGhpdHMgOTglLCBhbmQgaW5mbGF0aW9uIGhlYXRzIHVwIGFzIG1vbWVudHVtIHN0YWxscy4nLFxuICAgIHBoYXNlRXhwbGFuYXRpb246ICdSZWFsIEdEUCByZWFjaGluZyBpdHMgY3ljbGUgaGlnaCBhYm92ZSBwb3RlbnRpYWwgd2l0aCBvdmVyaGVhdGluZyBDUEkgYW5kIHNsb3dpbmcgbW9tZW50dW0gbWFya3MgYSBQZWFrLicsXG4gICAgdW5lbXBsb3ltZW50UG9vbDogJ3N0cnVjdHVyYWwnLFxuICB9LFxuICB7XG4gICAgcmVhbEdkcDogNTAwLFxuICAgIGNwaTogMTE1LFxuICAgIHBvdGVudGlhbEdkcDogNTI1LFxuICAgIHBoYXNlOiAnY29udHJhY3Rpb24nLFxuICAgIG1hY3JvV2lyZTogJ1JlYWwgR0RQIGZhbGxzIC03LjQlIGZyb20gdGhlIHBlYWsgYXMgYnVzaW5lc3MgaW52ZXN0bWVudCBhbmQgY29uc3VtZXIgZHVyYWJsZSBvcmRlcnMgZHJvcCBzaGFycGx5LicsXG4gICAgcGhhc2VFeHBsYW5hdGlvbjogJ0RlY2xpbmluZyBSZWFsIEdEUCBmYWxsaW5nIGF3YXkgZnJvbSB0aGUgcGVhayBzaWduYWxzIGEgQ29udHJhY3Rpb24gKFJlY2Vzc2lvbikuJyxcbiAgICB1bmVtcGxveW1lbnRQb29sOiAnY3ljbGljYWwnLFxuICB9LFxuICB7XG4gICAgcmVhbEdkcDogNDc1LFxuICAgIGNwaTogMTA4LFxuICAgIHBvdGVudGlhbEdkcDogNTMwLFxuICAgIHBoYXNlOiAndHJvdWdoJyxcbiAgICBtYWNyb1dpcmU6ICdPdXRwdXQgYm90dG9tcyBvdXQgZmFyIGJlbG93IHBvdGVudGlhbCB0cmVuZCwgYnV0IHJhdGUgb2YgZGVjbGluZSBzdGFiaWxpemVzIHdpdGggZWFybHkgc2lnbnMgb2YgZmxvb3Igc3VwcG9ydC4nLFxuICAgIHBoYXNlRXhwbGFuYXRpb246ICdUaGUgbG93ZXN0IHR1cm5pbmcgcG9pbnQgYmVsb3cgdHJlbmQgd2hlcmUgY29udHJhY3Rpb24gYm90dG9tcyBvdXQgaXMgdGhlIFRyb3VnaC4nLFxuICAgIHVuZW1wbG95bWVudFBvb2w6ICdjeWNsaWNhbCcsXG4gIH0sXG4gIHtcbiAgICByZWFsR2RwOiA1MTAsXG4gICAgY3BpOiAxMTAsXG4gICAgcG90ZW50aWFsR2RwOiA1MzUsXG4gICAgcGhhc2U6ICdleHBhbnNpb24nLFxuICAgIG1hY3JvV2lyZTogJ1JlYWwgR0RQIHJlYm91bmRzICs3LjQlIG9mZiB0aGUgdHJvdWdoIGFzIGhvdXNlaG9sZHMgcmVzdW1lIHNwZW5kaW5nIGFuZCBmaXJtcyByZWJ1aWxkIGludmVudG9yaWVzLicsXG4gICAgcGhhc2VFeHBsYW5hdGlvbjogJ1Jpc2luZyBSZWFsIEdEUCByZWNvdmVyaW5nIHVwd2FyZCBmcm9tIHRoZSB0cm91Z2ggbWFya3MgYSBuZXcgRXhwYW5zaW9uLicsXG4gICAgdW5lbXBsb3ltZW50UG9vbDogJ2ZyaWN0aW9uYWwnLFxuICB9LFxuICB7XG4gICAgcmVhbEdkcDogNTUwLFxuICAgIGNwaTogMTIyLFxuICAgIHBvdGVudGlhbEdkcDogNTQwLFxuICAgIHBoYXNlOiAncGVhaycsXG4gICAgbWFjcm9XaXJlOiAnT3V0cHV0IHN1cmdlcyBwYXN0IHBvdGVudGlhbCBHRFAgdG8gYSBuZXcgY3ljbGUgbWF4aW11bTsgbGFib3Igc2hvcnRhZ2VzIHB1c2ggQ1BJIHRvIDEyMi4nLFxuICAgIHBoYXNlRXhwbGFuYXRpb246ICdNYXhpbXVtIFJlYWwgR0RQIGFib3ZlIHBvdGVudGlhbCBhY2NvbXBhbmllZCBieSBoaWdoIGluZmxhdGlvbiBwcmVzc3VyZSBpbmRpY2F0ZXMgYSBQZWFrLicsXG4gICAgdW5lbXBsb3ltZW50UG9vbDogJ3N0cnVjdHVyYWwnLFxuICB9LFxuICB7XG4gICAgcmVhbEdkcDogNTE1LFxuICAgIGNwaTogMTE2LFxuICAgIHBvdGVudGlhbEdkcDogNTQ1LFxuICAgIHBoYXNlOiAnY29udHJhY3Rpb24nLFxuICAgIG1hY3JvV2lyZTogJ1RpZ2h0ZXIgY3JlZGl0IGNvb2xzIGRlbWFuZDsgUmVhbCBHRFAgY29udHJhY3RzIC02LjQlIGFzIGluZHVzdHJpYWwgb3V0cHV0IGRlY2xpbmVzLicsXG4gICAgcGhhc2VFeHBsYW5hdGlvbjogJ0EgYnJvYWQgZG93bnR1cm4gd2l0aCBmYWxsaW5nIFJlYWwgR0RQIGZvbGxvd2luZyBhIHBlYWsgaXMgYSBDb250cmFjdGlvbiAoUmVjZXNzaW9uKS4nLFxuICAgIHVuZW1wbG95bWVudFBvb2w6ICdjeWNsaWNhbCcsXG4gIH0sXG4gIHtcbiAgICByZWFsR2RwOiA0OTAsXG4gICAgY3BpOiAxMDYsXG4gICAgcG90ZW50aWFsR2RwOiA1NTAsXG4gICAgcGhhc2U6ICd0cm91Z2gnLFxuICAgIG1hY3JvV2lyZTogJ1JlYWwgR0RQIHRvdWNoZXMgaXRzIGN5Y2xlIGZsb29yIHdlbGwgYmVsb3cgdHJlbmQgd2hpbGUgaW5mbGF0aW9uIGNvb2xzIGFuZCBpbnZlbnRvcnkgZHJhd2Rvd25zIGVuZC4nLFxuICAgIHBoYXNlRXhwbGFuYXRpb246ICdUaGUgYm90dG9tLW1vc3QgcG9pbnQgb2YgdGhlIGRvd250dXJuIGJlZm9yZSByZWNvdmVyeSBiZWdpbnMgaXMgdGhlIFRyb3VnaC4nLFxuICAgIHVuZW1wbG95bWVudFBvb2w6ICdzdHJ1Y3R1cmFsJyxcbiAgfSxcbl07XG5cbmZ1bmN0aW9uIHBpY2s8VD4oYXJyOiBUW10sIHNlZWRJbmRleDogbnVtYmVyKTogVCB7XG4gIHJldHVybiBhcnJbKChzZWVkSW5kZXggJSBhcnIubGVuZ3RoKSArIGFyci5sZW5ndGgpICUgYXJyLmxlbmd0aF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRRdWFydGVyTGFiZWwocXVhcnRlckluZGV4OiBudW1iZXIpOiBzdHJpbmcge1xuICAvLyBxdWFydGVySW5kZXggMSA9PiBRMSAyMDI2XG4gIGNvbnN0IHplcm9CYXNlZCA9IHF1YXJ0ZXJJbmRleCAtIDE7XG4gIGNvbnN0IHEgPSAoemVyb0Jhc2VkICUgNCkgKyAxO1xuICBjb25zdCB5ZWFyID0gMjAyNiArIE1hdGguZmxvb3IoemVyb0Jhc2VkIC8gNCk7XG4gIHJldHVybiBgUSR7cX0gJHt5ZWFyfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRCaWxsaW9ucyh2YWw6IG51bWJlciwgc2hvd1BsdXMgPSBmYWxzZSk6IHN0cmluZyB7XG4gIGNvbnN0IGFicyA9IE1hdGguYWJzKHZhbCk7XG4gIGNvbnN0IGZvcm1hdHRlZCA9IGAkJHthYnMudG9Mb2NhbGVTdHJpbmcoJ2VuLVVTJyl9QmA7XG4gIGlmICh2YWwgPCAwKSByZXR1cm4gYC0ke2Zvcm1hdHRlZH1gO1xuICBpZiAoc2hvd1BsdXMgJiYgdmFsID4gMCkgcmV0dXJuIGArJHtmb3JtYXR0ZWR9YDtcbiAgcmV0dXJuIGZvcm1hdHRlZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlUXVhcnRlcihxdWFydGVySW5kZXg6IG51bWJlciwgYXNzaXN0czogTGVkZ2VyQXNzaXN0cyk6IFF1YXJ0ZXJEYXRhIHtcbiAgY29uc3QgYnAgPSBDWUNMRV9CTFVFUFJJTlRTWyhxdWFydGVySW5kZXggLSAxKSAlIENZQ0xFX0JMVUVQUklOVFMubGVuZ3RoXTtcbiAgY29uc3QgbGFiZWwgPSBmb3JtYXRRdWFydGVyTGFiZWwocXVhcnRlckluZGV4KTtcblxuICAvLyBFeGFjdCBpbnRlZ2VyIE5vbWluYWwgR0RQIGZyb20gUmVhbCBHRFAgKiBDUEkgLyAxMDBcbiAgLy8gQWxsIGJsdWVwcmludCBwYWlycyB5aWVsZCBleGFjdCBpbnRlZ2VyIG5vbWluYWxHZHAgKG9yIHJvdW5kZWQgY2xlYW5seSlcbiAgY29uc3QgdGFyZ2V0Tm9taW5hbCA9IE1hdGgucm91bmQoKGJwLnJlYWxHZHAgKiBicC5jcGkpIC8gMTAwKTtcbiAgLy8gUmVjb21wdXRlIGV4YWN0IHJlYWxHZHAgdG8gZ3VhcmFudGVlICh0YXJnZXROb21pbmFsIC8gY3BpKSAqIDEwMCA9PT0gcmVhbEdkcCB3aXRoaW4gaW50ZWdlciBwcmVjaXNpb25cbiAgY29uc3QgZXhhY3RSZWFsID0gTWF0aC5yb3VuZCgodGFyZ2V0Tm9taW5hbCAvIGJwLmNwaSkgKiAxMDApO1xuXG4gIC8vIFBpY2sgNiByZWNlaXB0czogMSBDLCAxIEksIDEgRywgMSBOWCAoYWx0ZXJuYXRpbmcgZXhwb3J0L2ltcG9ydCBvciBwYWlyKSwgYW5kIDIgRVhDTFVERURcbiAgY29uc3QgY1RwbCA9IHBpY2soQ19SRUNFSVBUUywgcXVhcnRlckluZGV4IC0gMSk7XG4gIGNvbnN0IGlUcGwgPSBwaWNrKElfUkVDRUlQVFMsIHF1YXJ0ZXJJbmRleCArIDEpO1xuICBjb25zdCBnVHBsID0gcGljayhHX1JFQ0VJUFRTLCBxdWFydGVySW5kZXggKyAyKTtcbiAgY29uc3QgdXNlSW1wb3J0ID0gcXVhcnRlckluZGV4ICUgMiA9PT0gMTtcbiAgY29uc3QgbnhUcGwgPSB1c2VJbXBvcnRcbiAgICA/IHBpY2soTlhfSU1QT1JUX1JFQ0VJUFRTLCBxdWFydGVySW5kZXgpXG4gICAgOiBwaWNrKE5YX0VYUE9SVF9SRUNFSVBUUywgcXVhcnRlckluZGV4KTtcbiAgY29uc3QgZXgxVHBsID0gcGljayhFWENMVURFRF9SRUNFSVBUUywgKHF1YXJ0ZXJJbmRleCAtIDEpICogMik7XG4gIGNvbnN0IGV4MlRwbCA9IHBpY2soRVhDTFVERURfUkVDRUlQVFMsIChxdWFydGVySW5kZXggLSAxKSAqIDIgKyAxKTtcblxuICAvLyBBZGp1c3QgQyByZWNlaXB0IGNsZWFubHkgc28gQyArIEkgKyBHICsgTlggPT09IHRhcmdldE5vbWluYWxcbiAgY29uc3Qgb3RoZXJzU3VtID0gaVRwbC5iYXNlQW1vdW50ICsgZ1RwbC5iYXNlQW1vdW50ICsgbnhUcGwuYmFzZUFtb3VudDtcbiAgY29uc3QgYWRqdXN0ZWRDQW1vdW50ID0gTWF0aC5tYXgoODAsIHRhcmdldE5vbWluYWwgLSBvdGhlcnNTdW0pO1xuXG4gIGNvbnN0IHJhd0xpc3Q6IEFycmF5PHsgdHBsOiBSZWNlaXB0VGVtcGxhdGU7IGFtb3VudDogbnVtYmVyIH0+ID0gW1xuICAgIHsgdHBsOiBjVHBsLCBhbW91bnQ6IGFkanVzdGVkQ0Ftb3VudCB9LFxuICAgIHsgdHBsOiBleDFUcGwsIGFtb3VudDogZXgxVHBsLmJhc2VBbW91bnQgfSxcbiAgICB7IHRwbDogaVRwbCwgYW1vdW50OiBpVHBsLmJhc2VBbW91bnQgfSxcbiAgICB7IHRwbDogZ1RwbCwgYW1vdW50OiBnVHBsLmJhc2VBbW91bnQgfSxcbiAgICB7IHRwbDogZXgyVHBsLCBhbW91bnQ6IGV4MlRwbC5iYXNlQW1vdW50IH0sXG4gICAgeyB0cGw6IG54VHBsLCBhbW91bnQ6IG54VHBsLmJhc2VBbW91bnQgfSxcbiAgXTtcblxuICAvLyBEZXRlcm1pbmlzdGljIHNodWZmbGUgcGVyIHF1YXJ0ZXIgc28gb3JkZXIgdmFyaWVzIG5hdHVyYWxseVxuICBjb25zdCBvcmRlck1hcHMgPSBbXG4gICAgWzAsIDEsIDIsIDMsIDQsIDVdLFxuICAgIFsyLCA0LCAwLCA1LCAxLCAzXSxcbiAgICBbMywgMCwgMSwgNSwgMiwgNF0sXG4gICAgWzUsIDIsIDQsIDAsIDMsIDFdLFxuICBdO1xuICBjb25zdCBvcmRlciA9IG9yZGVyTWFwc1socXVhcnRlckluZGV4IC0gMSkgJSBvcmRlck1hcHMubGVuZ3RoXTtcblxuICBjb25zdCByZWNlaXB0czogUmVjZWlwdEl0ZW1bXSA9IG9yZGVyLm1hcCgob3JpZ0lkeCwgcG9zKSA9PiB7XG4gICAgY29uc3QgZW50cnkgPSByYXdMaXN0W29yaWdJZHhdO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogYHEke3F1YXJ0ZXJJbmRleH1fciR7cG9zfWAsXG4gICAgICBjb2RlOiBgVFgtJHsyNjAwICsgcXVhcnRlckluZGV4ICogMTAgKyBwb3MgKyAxfWAsXG4gICAgICBkZXNjcmlwdGlvbjogZW50cnkudHBsLmRlc2NyaXB0aW9uLFxuICAgICAgYW1vdW50OiBlbnRyeS5hbW91bnQsXG4gICAgICBjYXRlZ29yeTogZW50cnkudHBsLmNhdGVnb3J5LFxuICAgICAgcmVhc29uOiBlbnRyeS50cGwucmVhc29uLFxuICAgICAgc3VzcGljaW91c0tleXdvcmQ6IGVudHJ5LnRwbC5zdXNwaWNpb3VzS2V5d29yZCxcbiAgICB9O1xuICB9KTtcblxuICAvLyBEb3VibGUtQ291bnQgU2hpZWxkIGFzc2lzdCAoU3RyZWFrID49IDIpOiBwcmUtZmxhZyB0aGUgZmlyc3QgRXhjbHVkZWQgcmVjZWlwdFxuICBpZiAoYXNzaXN0cy5kb3VibGVDb3VudFNoaWVsZCkge1xuICAgIGNvbnN0IGZpcnN0RXhjbHVkZWQgPSByZWNlaXB0cy5maW5kKChyKSA9PiByLmNhdGVnb3J5ID09PSAnRVhDTFVERUQnKTtcbiAgICBpZiAoZmlyc3RFeGNsdWRlZCkge1xuICAgICAgZmlyc3RFeGNsdWRlZC5hdXRvRmxhZ2dlZEV4Y2x1ZGVkID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICAvLyBFY29ub21pYyBBbm9tYWx5IFNwb3QtQ2hlY2s6IGF0dGFjaCB0byByZWNlaXB0ICMzIChpbmRleCAyKSBzbyBwbGF5ZXJzIGV4cGVyaWVuY2UgaXQgZXZlcnkgcXVhcnRlclxuICBjb25zdCB0YXJnZXRBbm9tYWx5UmVjZWlwdCA9IHJlY2VpcHRzLmZpbmQoKHIsIGlkeCkgPT4gaWR4ID49IDIgJiYgci5jYXRlZ29yeSAhPT0gJ0VYQ0xVREVEJyAmJiByLmFtb3VudCA+IDApO1xuICBpZiAodGFyZ2V0QW5vbWFseVJlY2VpcHQpIHtcbiAgICBjb25zdCBpc0RlY2ltYWxDb3JydXB0ID0gcXVhcnRlckluZGV4ICUgMiA9PT0gMTtcbiAgICBsZXQgYW5vbWFseTogQW5vbWFseUNoZWNrO1xuICAgIGlmIChpc0RlY2ltYWxDb3JydXB0KSB7XG4gICAgICBjb25zdCBjb3JydXB0ZWQgPSB0YXJnZXRBbm9tYWx5UmVjZWlwdC5hbW91bnQgKiAxMDtcbiAgICAgIGFub21hbHkgPSB7XG4gICAgICAgIHR5cGU6ICdkZWNpbWFsX2NvcnJ1cHQnLFxuICAgICAgICB0aXRsZTogJ0NPUlJVUFRFRCBERUNJTUFMIFBPSU5UJyxcbiAgICAgICAgZGVzY3JpcHRpb246IGBUZWxlbWV0cnkgZmVlZCByZXBvcnRzICR7Zm9ybWF0QmlsbGlvbnMoY29ycnVwdGVkKX0gXHUyMDE0IDEwXHUwMEQ3IGFib3ZlIG5vcm1hbCBzZWN0b3IgcmFuZ2UhIEZpeCBkZWNpbWFsIGJlZm9yZSBzb3J0aW5nLmAsXG4gICAgICAgIGRpc3BsYXllZEFtb3VudDogY29ycnVwdGVkLFxuICAgICAgICBjb3JyZWN0ZWRBbW91bnQ6IHRhcmdldEFub21hbHlSZWNlaXB0LmFtb3VudCxcbiAgICAgICAgZml4TGFiZWw6IGBGSVggREVDSU1BTCAoXHUwMEY3MTAgXHUyMTkyICR7Zm9ybWF0QmlsbGlvbnModGFyZ2V0QW5vbWFseVJlY2VpcHQuYW1vdW50KX0pYCxcbiAgICAgICAga2VlcExhYmVsOiAnQUNDRVBUIEFTLUlTJyxcbiAgICAgICAgcmVzb2x2ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3Qgc2hvY2tlZCA9IHRhcmdldEFub21hbHlSZWNlaXB0LmFtb3VudCArIDUwO1xuICAgICAgYW5vbWFseSA9IHtcbiAgICAgICAgdHlwZTogJ3N1cHBseV9zaG9jaycsXG4gICAgICAgIHRpdGxlOiAnU1VQUExZIENIQUlOIFNIT0NLIEFMRVJUJyxcbiAgICAgICAgZGVzY3JpcHRpb246IGBQb3J0IGRpc3J1cHRpb24gYWRkZWQgYSBkdXBsaWNhdGUgKyQ1MEIgc3VyY2hhcmdlICgke2Zvcm1hdEJpbGxpb25zKHNob2NrZWQpfSkuIFN0cmlwIGR1cGxpY2F0ZSBzdXJnZSBiZWZvcmUgYXVkaXRpbmchYCxcbiAgICAgICAgZGlzcGxheWVkQW1vdW50OiBzaG9ja2VkLFxuICAgICAgICBjb3JyZWN0ZWRBbW91bnQ6IHRhcmdldEFub21hbHlSZWNlaXB0LmFtb3VudCxcbiAgICAgICAgZml4TGFiZWw6IGBTVFJJUCBTVVJDSEFSR0UgKFx1MjE5MiAke2Zvcm1hdEJpbGxpb25zKHRhcmdldEFub21hbHlSZWNlaXB0LmFtb3VudCl9KWAsXG4gICAgICAgIGtlZXBMYWJlbDogJ0tFRVAgU1VSQ0hBUkdFJyxcbiAgICAgICAgcmVzb2x2ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICB9XG4gICAgdGFyZ2V0QW5vbWFseVJlY2VpcHQuYW5vbWFseSA9IGFub21hbHk7XG4gIH1cblxuICAvLyBVbmVtcGxveW1lbnQgc2NlbmFyaW8gbWF0Y2hlZCB0byBwb29sXG4gIGNvbnN0IHBvb2wgPSBVTkVNUExPWU1FTlRfU0NFTkFSSU9TLmZpbHRlcigocykgPT4gcy50eXBlID09PSBicC51bmVtcGxveW1lbnRQb29sKTtcbiAgY29uc3QgdW5lbXBsb3ltZW50ID0gcGljayhwb29sLCBxdWFydGVySW5kZXggLSAxKTtcblxuICAvLyBCdWlsZCA0IHF1aWNrLXNlbGVjdCBSZWFsIEdEUCBjaG9pY2VzIChleGFjdCArIDMgcmVhbGlzdGljIGRpc3RyYWN0b3JzKVxuICBjb25zdCBkMSA9IHRhcmdldE5vbWluYWw7IC8vIGZvcmdvdCB0byBkZWZsYXRlICh1c2VkIE5vbWluYWwgR0RQKVxuICBjb25zdCBkMiA9IE1hdGgucm91bmQoKHRhcmdldE5vbWluYWwgKiBicC5jcGkpIC8gMTAwKTsgLy8gbXVsdGlwbGllZCBpbnN0ZWFkIG9mIGRpdmlkZWRcbiAgY29uc3QgZDMgPSBNYXRoLm1heCgxMDAsIGV4YWN0UmVhbCArIChxdWFydGVySW5kZXggJSAyID09PSAwID8gLTM1IDogMzUpKTsgLy8gb2ZmLWJ5LWRyaWZ0IGRpc3RyYWN0b3JcbiAgY29uc3QgY2hvaWNlU2V0ID0gbmV3IFNldDxudW1iZXI+KFtleGFjdFJlYWwsIGQxLCBkMiwgZDNdKTtcbiAgbGV0IGZhbGxiYWNrT2Zmc2V0ID0gMjA7XG4gIHdoaWxlIChjaG9pY2VTZXQuc2l6ZSA8IDQpIHtcbiAgICBjaG9pY2VTZXQuYWRkKGV4YWN0UmVhbCArIGZhbGxiYWNrT2Zmc2V0KTtcbiAgICBmYWxsYmFja09mZnNldCArPSAyNTtcbiAgfVxuICBjb25zdCBkZWZsYXRvckNob2ljZXMgPSBBcnJheS5mcm9tKGNob2ljZVNldCkuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuXG4gIHJldHVybiB7XG4gICAgaW5kZXg6IHF1YXJ0ZXJJbmRleCxcbiAgICBsYWJlbCxcbiAgICByZWNlaXB0cyxcbiAgICBub21pbmFsR2RwOiB0YXJnZXROb21pbmFsLFxuICAgIGNwaTogYnAuY3BpLFxuICAgIHJlYWxHZHA6IGV4YWN0UmVhbCxcbiAgICBwb3RlbnRpYWxHZHA6IGJwLnBvdGVudGlhbEdkcCxcbiAgICBwaGFzZTogYnAucGhhc2UsXG4gICAgcGhhc2VFeHBsYW5hdGlvbjogYnAucGhhc2VFeHBsYW5hdGlvbixcbiAgICBtYWNyb1dpcmU6IGJwLm1hY3JvV2lyZSxcbiAgICB1bmVtcGxveW1lbnQsXG4gICAgZGVmbGF0b3JDaG9pY2VzLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgQW1iaWVudENhbnZhcyB9IGZyb20gJy4uL2NhbnZhcy9BbWJpZW50Q2FudmFzJztcbmltcG9ydCB7IGRyYXdCdXNpbmVzc0N5Y2xlV2F2ZSB9IGZyb20gJy4uL2NhbnZhcy9DeWNsZVdhdmVDaGFydCc7XG5pbXBvcnQge1xuICBmb3JtYXRCaWxsaW9ucyxcbiAgZ2VuZXJhdGVRdWFydGVyLFxuICBJTklUSUFMX0hJU1RPUlksXG59IGZyb20gJy4uL2RhdGEvZWNvbm9taWNzJztcbmltcG9ydCB0eXBlIHtcbiAgQXVkaXRMb2dFbnRyeSxcbiAgQ3ljbGVQaGFzZSxcbiAgR2FtZUhhbmRsZSxcbiAgR2RwQ2F0ZWdvcnksXG4gIExlZGdlckFzc2lzdHMsXG4gIFB1YmxpY0dhbWVTdGF0ZSxcbiAgUXVhcnRlckRhdGEsXG4gIFF1YXJ0ZXJIaXN0b3J5UG9pbnQsXG4gIFF1YXJ0ZXJTdGFnZSxcbiAgUmVjZWlwdEl0ZW0sXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5Nb2RlLFxuICBVbmVtcGxveW1lbnRUeXBlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgcXVhcnRlcnNDZXJ0aWZpZWQ6IDAsXG59O1xuXG5jb25zdCBCSU5fTUVUQTogQXJyYXk8e1xuICBjYXQ6IEdkcENhdGVnb3J5O1xuICBrZXk6IHN0cmluZztcbiAgY29kZTogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIHN1Yjogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xufT4gPSBbXG4gIHsgY2F0OiAnQycsIGtleTogJzEnLCBjb2RlOiAnQycsIG5hbWU6ICdDb25zdW1wdGlvbicsIHN1YjogJ0hvdXNlaG9sZCBnb29kcyAmIHNlcnZpY2VzJywgY29sb3I6ICcjMzhiZGY4JyB9LFxuICB7IGNhdDogJ0knLCBrZXk6ICcyJywgY29kZTogJ0knLCBuYW1lOiAnSW52ZXN0bWVudCcsIHN1YjogJ0NhcGl0YWwsIGhvdXNpbmcsIGludmVudG9yeScsIGNvbG9yOiAnIzM0ZDM5OScgfSxcbiAgeyBjYXQ6ICdHJywga2V5OiAnMycsIGNvZGU6ICdHJywgbmFtZTogJ0dvdmVybm1lbnQnLCBzdWI6ICdQdWJsaWMgZ29vZHMgJiBwYXlyb2xsJywgY29sb3I6ICcjZmJiZjI0JyB9LFxuICB7IGNhdDogJ05YJywga2V5OiAnNCcsIGNvZGU6ICdOWCcsIG5hbWU6ICdOZXQgRXhwb3J0cycsIHN1YjogJ0V4cG9ydHMgKCtYKSAmIEltcG9ydHMgKC1NKScsIGNvbG9yOiAnI2E3OGJmYScgfSxcbiAgeyBjYXQ6ICdFWENMVURFRCcsIGtleTogJzUnLCBjb2RlOiAnRVgnLCBuYW1lOiAnRXhjbHVkZWQnLCBzdWI6ICdJbnRlcm1lZGlhdGUsIHVzZWQsIHRyYW5zZmVycycsIGNvbG9yOiAnI2ZiNzE4NScgfSxcbl07XG5cbmNvbnN0IFBIQVNFX01FVEE6IEFycmF5PHsgaWQ6IEN5Y2xlUGhhc2U7IGxhYmVsOiBzdHJpbmc7IGhpbnQ6IHN0cmluZyB9PiA9IFtcbiAgeyBpZDogJ2V4cGFuc2lvbicsIGxhYmVsOiAnRXhwYW5zaW9uJywgaGludDogJ1Jpc2luZyBSZWFsIEdEUCAmIGhpcmluZycgfSxcbiAgeyBpZDogJ3BlYWsnLCBsYWJlbDogJ1BlYWsnLCBoaW50OiAnQ3ljbGUgaGlnaCAmIG92ZXJoZWF0aW5nJyB9LFxuICB7IGlkOiAnY29udHJhY3Rpb24nLCBsYWJlbDogJ0NvbnRyYWN0aW9uJywgaGludDogJ0ZhbGxpbmcgUmVhbCBHRFAgKFJlY2Vzc2lvbiknIH0sXG4gIHsgaWQ6ICd0cm91Z2gnLCBsYWJlbDogJ1Ryb3VnaCcsIGhpbnQ6ICdDeWNsZSBmbG9vciBiZWZvcmUgcmVjb3ZlcnknIH0sXG5dO1xuXG5jb25zdCBMQUJPUl9NRVRBOiBBcnJheTx7IGlkOiBVbmVtcGxveW1lbnRUeXBlOyBsYWJlbDogc3RyaW5nOyBoaW50OiBzdHJpbmcgfT4gPSBbXG4gIHsgaWQ6ICdmcmljdGlvbmFsJywgbGFiZWw6ICdGcmljdGlvbmFsJywgaGludDogJ0JldHdlZW4gam9icyAvIG5ldyBncmFkJyB9LFxuICB7IGlkOiAnc3RydWN0dXJhbCcsIGxhYmVsOiAnU3RydWN0dXJhbCcsIGhpbnQ6ICdTa2lsbHMgb2Jzb2xldGUgLyB0ZWNoIHNoaWZ0JyB9LFxuICB7IGlkOiAnY3ljbGljYWwnLCBsYWJlbDogJ0N5Y2xpY2FsJywgaGludDogJ0Rvd250dXJuIC8gcmVjZXNzaW9uIGxheW9mZnMnIH0sXG5dO1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGFtYmllbnQ6IEFtYmllbnRDYW52YXM7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW86IE9ic2VydmF0b3J5QXVkaW87XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHN0YWdlOiBRdWFydGVyU3RhZ2UgPSAnc29ydCc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVNcyA9IDA7XG5cbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gUnVuIHN0YXRlXG4gIHByaXZhdGUgcXVhcnRlckluZGV4ID0gMTtcbiAgcHJpdmF0ZSBjdXJyZW50UXVhcnRlcjogUXVhcnRlckRhdGE7XG4gIHByaXZhdGUgaGlzdG9yeTogUXVhcnRlckhpc3RvcnlQb2ludFtdID0gWy4uLklOSVRJQUxfSElTVE9SWV07XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIHF1YXJ0ZXJzQ2VydGlmaWVkUnVuID0gMDtcblxuICAvLyBTdGFnZSAxOiBSZWNlaXB0IHNvcnRpbmdcbiAgcHJpdmF0ZSByZWNlaXB0Q3Vyc29yID0gMDtcbiAgcHJpdmF0ZSB0YWxsaWVzOiBSZWNvcmQ8J0MnIHwgJ0knIHwgJ0cnIHwgJ05YJywgbnVtYmVyPiA9IHsgQzogMCwgSTogMCwgRzogMCwgTlg6IDAgfTtcbiAgcHJpdmF0ZSBleGNsdWRlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBhdWRpdExvZzogQXVkaXRMb2dFbnRyeVtdID0gW107XG4gIHByaXZhdGUgcXVhcnRlckNvcnJlY3RPcHMgPSAwO1xuICBwcml2YXRlIHF1YXJ0ZXJUb3RhbE9wcyA9IDA7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJ0F1ZGl0IGVhY2ggdHJhbnNhY3Rpb24gaW50byBDLCBJLCBHLCBOWCwgb3IgRXhjbHVkZWQuJztcbiAgcHJpdmF0ZSBmZWVkYmFja1RvbmU6ICduZXV0cmFsJyB8ICdvaycgfCAnZXJyJyB8ICd3YXJuJyA9ICduZXV0cmFsJztcblxuICAvLyBTdGFnZSAyOiBEZWZsYXRvclxuICBwcml2YXRlIGRlZmxhdG9yVmFsdWUgPSA1MDA7XG4gIHByaXZhdGUgZGVmbGF0b3JDb3JyZWN0ID0gZmFsc2U7XG5cbiAgLy8gU3RhZ2UgMzogRGlhZ25vc2lzXG4gIHByaXZhdGUgc2VsZWN0ZWRQaGFzZTogQ3ljbGVQaGFzZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkTGFib3I6IFVuZW1wbG95bWVudFR5cGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwaGFzZUNvcnJlY3QgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYWJvckNvcnJlY3QgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0UXVhcnRlckFjY3VyYWN5ID0gMTAwO1xuICBwcml2YXRlIGxhc3RRdWFydGVyUG9pbnRzID0gMDtcbiAgcHJpdmF0ZSBuZXdseVVubG9ja2VkQXNzaXN0OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAvLyBEcmFnIHN0YXRlXG4gIHByaXZhdGUgZHJhZ0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdHaG9zdDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkQmluOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBjaGFydCBjYW52YXMgZm9yIDYwZnBzIHdhdmUgYW5pbWF0aW9uXG4gIHByaXZhdGUgYWN0aXZlV2F2ZUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmFtYmllbnQgPSBuZXcgQW1iaWVudENhbnZhcyhiZ0NhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBPYnNlcnZhdG9yeUF1ZGlvKCk7XG4gICAgdGhpcy5jdXJyZW50UXVhcnRlciA9IGdlbmVyYXRlUXVhcnRlcigxLCB0aGlzLmdldEFzc2lzdHMoKSk7XG4gICAgdGhpcy5iaW5kR2xvYmFsRXZlbnRzKCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIG1hY3JvX3B1bHNlX3NhdmU6IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICAgKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdtYWNyb19wdWxzZV9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgICAgICAgIGJlc3RTdHJlYWs6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFN0cmVhaykgPyBOdW1iZXIocmF3LmJlc3RTdHJlYWspIDogMCxcbiAgICAgICAgICBxdWFydGVyc0NlcnRpZmllZDogTnVtYmVyLmlzRmluaXRlKHJhdy5xdWFydGVyc0NlcnRpZmllZClcbiAgICAgICAgICAgID8gTnVtYmVyKHJhdy5xdWFydGVyc0NlcnRpZmllZClcbiAgICAgICAgICAgIDogMCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdFN0cmVhazogTWF0aC5tYXgodGhpcy5zYXZlLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKSxcbiAgICAgIHF1YXJ0ZXJzQ2VydGlmaWVkOiB0aGlzLnNhdmUucXVhcnRlcnNDZXJ0aWZpZWQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlID0gdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdtYWNyb19wdWxzZV9zYXZlJywgdGhpcy5zYXZlKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBc3Npc3RzKCk6IExlZGdlckFzc2lzdHMge1xuICAgIHJldHVybiB7XG4gICAgICBhdXRvU2Nhbm5lcjogdGhpcy5zdHJlYWsgPj0gMSxcbiAgICAgIGRvdWJsZUNvdW50U2hpZWxkOiB0aGlzLnN0cmVhayA+PSAyLFxuICAgICAgY3BpQ2FsaWJyYXRvcjogdGhpcy5zdHJlYWsgPj0gMyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjb3VudEFzc2lzdHMoKTogbnVtYmVyIHtcbiAgICBjb25zdCBhID0gdGhpcy5nZXRBc3Npc3RzKCk7XG4gICAgcmV0dXJuIE51bWJlcihhLmF1dG9TY2FubmVyKSArIE51bWJlcihhLmRvdWJsZUNvdW50U2hpZWxkKSArIE51bWJlcihhLmNwaUNhbGlicmF0b3IpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50QWNjdXJhY3lQY3QoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5xdWFydGVyVG90YWxPcHMgPT09IDApIHJldHVybiAxMDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoKHRoaXMucXVhcnRlckNvcnJlY3RPcHMgLyB0aGlzLnF1YXJ0ZXJUb3RhbE9wcykgKiAxMDApO1xuICB9XG5cbiAgcHVibGljIGdldFB1YmxpY1N0YXRlKCk6IFB1YmxpY0dhbWVTdGF0ZSB7XG4gICAgY29uc3QgcmVjZWlwdHNSZW1haW5pbmcgPVxuICAgICAgdGhpcy5zdGFnZSA9PT0gJ3NvcnQnXG4gICAgICAgID8gTWF0aC5tYXgoMCwgdGhpcy5jdXJyZW50UXVhcnRlci5yZWNlaXB0cy5sZW5ndGggLSB0aGlzLnJlY2VpcHRDdXJzb3IpXG4gICAgICAgIDogMDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlLFxuICAgICAgcXVhcnRlckluZGV4OiB0aGlzLnF1YXJ0ZXJJbmRleCxcbiAgICAgIHF1YXJ0ZXJMYWJlbDogdGhpcy5jdXJyZW50UXVhcnRlci5sYWJlbCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYWNjdXJhY3lQY3Q6IHRoaXMuZ2V0Q3VycmVudEFjY3VyYWN5UGN0KCksXG4gICAgICByZWNlaXB0c1JlbWFpbmluZyxcbiAgICAgIG5vbWluYWxHZHA6IHRoaXMudGFsbGllcy5DICsgdGhpcy50YWxsaWVzLkkgKyB0aGlzLnRhbGxpZXMuRyArIHRoaXMudGFsbGllcy5OWCxcbiAgICAgIHJlYWxHZHA6IHRoaXMuY3VycmVudFF1YXJ0ZXIucmVhbEdkcCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBhc3Npc3RzVW5sb2NrZWQ6IHRoaXMuY291bnRBc3Npc3RzKCksXG4gICAgICAgIHF1YXJ0ZXJzQ2VydGlmaWVkOiB0aGlzLnF1YXJ0ZXJzQ2VydGlmaWVkUnVuLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZUhhbmRsZSgpOiBHYW1lSGFuZGxlIHtcbiAgICBjb25zdCBjb250cm9sbGVyID0gdGhpcztcbiAgICByZXR1cm4ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gY29udHJvbGxlci5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4gdGhpcy5zaW0oc2Vjb25kcyksXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRBdWRpdDogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgc29ydEN1cnJlbnRSZWNlaXB0OiAoY2F0OiBHZHBDYXRlZ29yeSkgPT4gdGhpcy5oYW5kbGVTb3J0KGNhdCksXG4gICAgICByZXNvbHZlQW5vbWFseTogKGZpeDogYm9vbGVhbikgPT4gdGhpcy5oYW5kbGVBbm9tYWx5Q2hvaWNlKGZpeCksXG4gICAgICBsb2NrUmVhbEdkcDogKHZhbD86IG51bWJlcikgPT4ge1xuICAgICAgICBpZiAodHlwZW9mIHZhbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHZhbCkpIHtcbiAgICAgICAgICB0aGlzLmRlZmxhdG9yVmFsdWUgPSBNYXRoLnJvdW5kKHZhbCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5oYW5kbGVMb2NrUmVhbEdkcCgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdERpYWdub3NpczogKHVuZW1wbG95bWVudDogVW5lbXBsb3ltZW50VHlwZSwgcGhhc2U6IEN5Y2xlUGhhc2UpID0+IHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZExhYm9yID0gdW5lbXBsb3ltZW50O1xuICAgICAgICB0aGlzLnNlbGVjdGVkUGhhc2UgPSBwaGFzZTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBzdWJtaXRRdWFydGVyUmVwb3J0OiAoKSA9PiB0aGlzLmhhbmRsZVN1Ym1pdFF1YXJ0ZXIoKSxcbiAgICAgIG5leHRRdWFydGVyOiAoKSA9PiB0aGlzLmFkdmFuY2VUb05leHRRdWFydGVyKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCB0aGlzLm9uUG9pbnRlclVwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVhZG9ubHkgb25SZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5hbWJpZW50LnJlc2l6ZSgpO1xuICAgIHRoaXMucmVuZGVyV2F2ZUlmUHJlc2VudCgpO1xuICB9O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgb25LZXlEb3duID0gKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuXG4gICAgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWdlID09PSAnc29ydCcpIHtcbiAgICAgIGNvbnN0IGN1cnIgPSB0aGlzLmdldEFjdGl2ZVJlY2VpcHQoKTtcbiAgICAgIGlmIChjdXJyPy5hbm9tYWx5ICYmICFjdXJyLmFub21hbHkucmVzb2x2ZWQpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJ2YnIHx8IGtleSA9PT0gJ2VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZUFub21hbHlDaG9pY2UodHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGtleSA9PT0gJzEnKSB0aGlzLmhhbmRsZVNvcnQoJ0MnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJzInKSB0aGlzLmhhbmRsZVNvcnQoJ0knKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJzMnKSB0aGlzLmhhbmRsZVNvcnQoJ0cnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJzQnKSB0aGlzLmhhbmRsZVNvcnQoJ05YJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICc1JykgdGhpcy5oYW5kbGVTb3J0KCdFWENMVURFRCcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ2RlZmxhdGUnKSB7XG4gICAgICBpZiAoa2V5ID09PSAnYXJyb3dsZWZ0Jykge1xuICAgICAgICB0aGlzLmFkanVzdERlZmxhdG9yKC01KTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnYXJyb3dyaWdodCcpIHtcbiAgICAgICAgdGhpcy5hZGp1c3REZWZsYXRvcig1KTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnZW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVMb2NrUmVhbEdkcCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ2RpYWdub3NlJykge1xuICAgICAgaWYgKGtleSA9PT0gJ2VudGVyJyAmJiB0aGlzLnNlbGVjdGVkUGhhc2UgJiYgdGhpcy5zZWxlY3RlZExhYm9yKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVTdWJtaXRRdWFydGVyKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnc3VtbWFyeScpIHtcbiAgICAgIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRRdWFydGVyKCk7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDAsIDAuMSk7XG4gICAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBWaXN1YWxzKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RlcFZpc3VhbHMoZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFZpc3VhbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG4gICAgdGhpcy5hbWJpZW50LnN0ZXAoZHQpO1xuICAgIHRoaXMuYW1iaWVudC5yZW5kZXIoKTtcbiAgICB0aGlzLnJlbmRlcldhdmVJZlByZXNlbnQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV2F2ZUlmUHJlc2VudCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlV2F2ZUNhbnZhcyB8fCAhZG9jdW1lbnQuY29udGFpbnModGhpcy5hY3RpdmVXYXZlQ2FudmFzKSkge1xuICAgICAgdGhpcy5hY3RpdmVXYXZlQ2FudmFzID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBkcmF3QnVzaW5lc3NDeWNsZVdhdmUodGhpcy5hY3RpdmVXYXZlQ2FudmFzLCB7XG4gICAgICAgIHBvaW50czogW10sXG4gICAgICAgIGFuaW1hdGVkVGltZTogdGhpcy5hbmltVGltZSxcbiAgICAgICAgcHJldmlld01vZGU6IHRydWUsXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UgPT09ICdkaWFnbm9zZScgfHwgdGhpcy5zdGFnZSA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICBkcmF3QnVzaW5lc3NDeWNsZVdhdmUodGhpcy5hY3RpdmVXYXZlQ2FudmFzLCB7XG4gICAgICAgIHBvaW50czogdGhpcy5oaXN0b3J5LnNsaWNlKC02KSxcbiAgICAgICAgcG90ZW50aWFsR2RwOiB0aGlzLmN1cnJlbnRRdWFydGVyLnBvdGVudGlhbEdkcCxcbiAgICAgICAgaGlnaGxpZ2h0TGFzdDogdHJ1ZSxcbiAgICAgICAgYW5pbWF0ZWRUaW1lOiB0aGlzLmFuaW1UaW1lLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGNvbnN0IGJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxCdXR0b25FbGVtZW50PignI2J0bi1tdXRlJyk7XG4gICAgaWYgKGJ0bikge1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgICAgYnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1VubXV0ZSBhdWRpbycgOiAnTXV0ZSBhdWRpbycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5xdWFydGVySW5kZXggPSAxO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnF1YXJ0ZXJzQ2VydGlmaWVkUnVuID0gMDtcbiAgICB0aGlzLmhpc3RvcnkgPSBbLi4uSU5JVElBTF9ISVNUT1JZXTtcbiAgICB0aGlzLnNldHVwUXVhcnRlcigxKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBRdWFydGVyKHFJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5xdWFydGVySW5kZXggPSBxSW5kZXg7XG4gICAgdGhpcy5jdXJyZW50UXVhcnRlciA9IGdlbmVyYXRlUXVhcnRlcihxSW5kZXgsIHRoaXMuZ2V0QXNzaXN0cygpKTtcbiAgICB0aGlzLnN0YWdlID0gJ3NvcnQnO1xuICAgIHRoaXMucmVjZWlwdEN1cnNvciA9IDA7XG4gICAgdGhpcy50YWxsaWVzID0geyBDOiAwLCBJOiAwLCBHOiAwLCBOWDogMCB9O1xuICAgIHRoaXMuZXhjbHVkZWRDb3VudCA9IDA7XG4gICAgdGhpcy5hdWRpdExvZyA9IFtdO1xuICAgIHRoaXMucXVhcnRlckNvcnJlY3RPcHMgPSAwO1xuICAgIHRoaXMucXVhcnRlclRvdGFsT3BzID0gMDtcbiAgICB0aGlzLnNlbGVjdGVkUGhhc2UgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWRMYWJvciA9IG51bGw7XG4gICAgdGhpcy5uZXdseVVubG9ja2VkQXNzaXN0ID0gbnVsbDtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBRdWFydGVyICR7dGhpcy5jdXJyZW50UXVhcnRlci5sYWJlbH0gb3BlbmVkIFx1MjAxNCBzb3J0IDYgcmVjZWlwdHMgdG8gY29tcHV0ZSBOb21pbmFsIEdEUC5gO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ25ldXRyYWwnO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVJlY2VpcHQoKTogUmVjZWlwdEl0ZW0gfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50UXVhcnRlci5yZWNlaXB0c1t0aGlzLnJlY2VpcHRDdXJzb3JdID8/IG51bGw7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlQW5vbWFseUNob2ljZShmaXg6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCByZWNlaXB0ID0gdGhpcy5nZXRBY3RpdmVSZWNlaXB0KCk7XG4gICAgaWYgKCFyZWNlaXB0Py5hbm9tYWx5IHx8IHJlY2VpcHQuYW5vbWFseS5yZXNvbHZlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHJlY2VpcHQuYW5vbWFseS5yZXNvbHZlZCA9IHRydWU7XG4gICAgcmVjZWlwdC5hbm9tYWx5LnJlc29sdmVkQ29ycmVjdGx5ID0gZml4O1xuICAgIHRoaXMucXVhcnRlclRvdGFsT3BzKys7XG5cbiAgICBpZiAoZml4KSB7XG4gICAgICB0aGlzLnF1YXJ0ZXJDb3JyZWN0T3BzKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDc1O1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWdpc3RlcicsIDEuMTUpO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgXHUyNzEzIEFub21hbHkgY29ycmVjdGVkISBSZWNlaXB0IHJlc3RvcmVkIHRvICR7Zm9ybWF0QmlsbGlvbnMocmVjZWlwdC5hbW91bnQpfS4gTm93IHNvcnQgaXQuYDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ29rJztcbiAgICAgIHRoaXMuYXVkaXRMb2cudW5zaGlmdCh7XG4gICAgICAgIHRleHQ6IGBcdTI3MTMgU3BvdC1jaGVjayBwYXNzZWQgKCs3NSBwdHMpOiBGaXhlZCAke3JlY2VpcHQuY29kZX0gdG8gJHtmb3JtYXRCaWxsaW9ucyhyZWNlaXB0LmFtb3VudCl9YCxcbiAgICAgICAgb2s6IHRydWUsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYW1iaWVudC5zcGF3bkJ1cnN0KHdpbmRvdy5pbm5lcldpZHRoICogMC40NSwgd2luZG93LmlubmVySGVpZ2h0ICogMC40NSwgJyNmYmJmMjQnLCAxOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYFx1MjcxNyBBbm9tYWx5IG1pc3NlZCEgQXV0by1hdWRpdCByZXN0b3JlZCAke3JlY2VpcHQuY29kZX0gdG8gJHtmb3JtYXRCaWxsaW9ucyhyZWNlaXB0LmFtb3VudCl9LmA7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdlcnInO1xuICAgICAgdGhpcy5hdWRpdExvZy51bnNoaWZ0KHtcbiAgICAgICAgdGV4dDogYFx1MjcxNyBNaXNzZWQgJHtyZWNlaXB0LmFub21hbHkudGl0bGV9IG9uICR7cmVjZWlwdC5jb2RlfSBcdTIwMTQgYXV0by1yZXN0b3JlZC5gLFxuICAgICAgICBvazogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVTb3J0KGNob3NlbjogR2RwQ2F0ZWdvcnksIGJpbkVsPzogSFRNTEVsZW1lbnQgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ3NvcnQnKSByZXR1cm47XG4gICAgY29uc3QgcmVjZWlwdCA9IHRoaXMuZ2V0QWN0aXZlUmVjZWlwdCgpO1xuICAgIGlmICghcmVjZWlwdCkgcmV0dXJuO1xuXG4gICAgaWYgKHJlY2VpcHQuYW5vbWFseSAmJiAhcmVjZWlwdC5hbm9tYWx5LnJlc29sdmVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Fub21hbHknKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJ1x1MjZBMCBSZXNvbHZlIHRoZSBhY3RpdmUgdGVsZW1ldHJ5IGFub21hbHkgYmVmb3JlIHNvcnRpbmcgdGhpcyByZWNlaXB0ISc7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICd3YXJuJztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGNob3NlbiA9PT0gcmVjZWlwdC5jYXRlZ29yeTtcbiAgICB0aGlzLnF1YXJ0ZXJUb3RhbE9wcysrO1xuXG4gICAgLy8gQWx3YXlzIGxvZyB0aGUgdHJ1ZSBjYXRlZ29yeSB0byB0YWxsaWVzIHNvIE5vbWluYWwgR0RQIGlzIGFjY3VyYXRlIGZvciBTdGFnZSAyXG4gICAgaWYgKHJlY2VpcHQuY2F0ZWdvcnkgPT09ICdFWENMVURFRCcpIHtcbiAgICAgIHRoaXMuZXhjbHVkZWRDb3VudCsrO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRhbGxpZXNbcmVjZWlwdC5jYXRlZ29yeV0gKz0gcmVjZWlwdC5hbW91bnQ7XG4gICAgfVxuXG4gICAgY29uc3QgYmluUmVjdCA9IGJpbkVsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBidXJzdFggPSBiaW5SZWN0ID8gYmluUmVjdC5sZWZ0ICsgYmluUmVjdC53aWR0aCAvIDIgOiB3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNTtcbiAgICBjb25zdCBidXJzdFkgPSBiaW5SZWN0ID8gYmluUmVjdC50b3AgKyBiaW5SZWN0LmhlaWdodCAvIDIgOiB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjg7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLnF1YXJ0ZXJDb3JyZWN0T3BzKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncmVnaXN0ZXInKTtcbiAgICAgIGNvbnN0IGJpbkNvbG9yID0gQklOX01FVEEuZmluZCgoYikgPT4gYi5jYXQgPT09IGNob3Nlbik/LmNvbG9yID8/ICcjMzRkMzk5JztcbiAgICAgIHRoaXMuYW1iaWVudC5zcGF3bkJ1cnN0KGJ1cnN0WCwgYnVyc3RZLCBiaW5Db2xvciwgMjApO1xuICAgICAgY29uc3QgdmFsVGFnID1cbiAgICAgICAgcmVjZWlwdC5jYXRlZ29yeSA9PT0gJ0VYQ0xVREVEJ1xuICAgICAgICAgID8gJ0V4Y2x1ZGVkIChub3QgY291bnRlZCknXG4gICAgICAgICAgOiBgJHtmb3JtYXRCaWxsaW9ucyhyZWNlaXB0LmFtb3VudCwgdHJ1ZSl9IFx1MjE5MiAke3JlY2VpcHQuY2F0ZWdvcnl9YDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYFx1MjcxMyAke3ZhbFRhZ30gXHUyMDE0ICR7cmVjZWlwdC5yZWFzb259YDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ29rJztcbiAgICAgIHRoaXMuYXVkaXRMb2cudW5zaGlmdCh7XG4gICAgICAgIHRleHQ6IGBcdTI3MTMgJHtyZWNlaXB0LmNvZGV9ICgke3JlY2VpcHQuY2F0ZWdvcnl9KTogJHt2YWxUYWd9YCxcbiAgICAgICAgb2s6IHRydWUsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgXHUyNzE3IEJlbG9uZ3MgaW4gJHtyZWNlaXB0LmNhdGVnb3J5fTogJHtyZWNlaXB0LnJlYXNvbn1gO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnZXJyJztcbiAgICAgIHRoaXMuYXVkaXRMb2cudW5zaGlmdCh7XG4gICAgICAgIHRleHQ6IGBcdTI3MTcgJHtyZWNlaXB0LmNvZGV9OiBTZW50IHRvICR7Y2hvc2VufSwgYmVsb25ncyBpbiAke3JlY2VpcHQuY2F0ZWdvcnl9LmAsXG4gICAgICAgIG9rOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVjZWlwdEN1cnNvcisrO1xuXG4gICAgLy8gQ2hlY2sgaWYgbmV4dCByZWNlaXB0IGhhcyBhbiBhbm9tYWx5IC0+IHBsYXkgYWxlcnQgY2hpbWVcbiAgICBjb25zdCBuZXh0UmVjZWlwdCA9IHRoaXMuZ2V0QWN0aXZlUmVjZWlwdCgpO1xuICAgIGlmIChuZXh0UmVjZWlwdD8uYW5vbWFseSAmJiAhbmV4dFJlY2VpcHQuYW5vbWFseS5yZXNvbHZlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdhbm9tYWx5Jyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucmVjZWlwdEN1cnNvciA+PSB0aGlzLmN1cnJlbnRRdWFydGVyLnJlY2VpcHRzLmxlbmd0aCkge1xuICAgICAgLy8gVHJhbnNpdGlvbiB0byBTdGFnZSAyOiBDUEkgRGVmbGF0b3JcbiAgICAgIHRoaXMuc3RhZ2UgPSAnZGVmbGF0ZSc7XG4gICAgICAvLyBTdGFydCBzbGlkZXIgYXQgTm9taW5hbCBHRFAgc28gdGhlIHBsYXllciB2aXN1YWxseSBwdWxscyBpdCBkb3duIChkZWZsYXRlcyBpdCEpXG4gICAgICB0aGlzLmRlZmxhdG9yVmFsdWUgPSB0aGlzLmN1cnJlbnRRdWFydGVyLm5vbWluYWxHZHA7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBOb21pbmFsIEdEUCB0YWxsaWVkIGF0ICR7Zm9ybWF0QmlsbGlvbnModGhpcy5jdXJyZW50UXVhcnRlci5ub21pbmFsR2RwKX0uIERlZmxhdGUgdXNpbmcgQ1BJICR7dGhpcy5jdXJyZW50UXVhcnRlci5jcGl9LmA7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICduZXV0cmFsJztcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGp1c3REZWZsYXRvcihkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWluID0gTWF0aC5tYXgoMTUwLCBNYXRoLnJvdW5kKHRoaXMuY3VycmVudFF1YXJ0ZXIucmVhbEdkcCAqIDAuNjUpKTtcbiAgICBjb25zdCBtYXggPSBNYXRoLnJvdW5kKHRoaXMuY3VycmVudFF1YXJ0ZXIubm9taW5hbEdkcCAqIDEuMjUpO1xuICAgIHRoaXMuZGVmbGF0b3JWYWx1ZSA9IE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB0aGlzLmRlZmxhdG9yVmFsdWUgKyBkZWx0YSkpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycpO1xuICAgIHRoaXMudXBkYXRlRGVmbGF0b3JSZWFkb3V0RG9tKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURlZmxhdG9yUmVhZG91dERvbSgpOiB2b2lkIHtcbiAgICBjb25zdCB2YWxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI2RlZmxhdG9yLXZhbCcpO1xuICAgIGNvbnN0IHNsaWRlciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCcjZGVmbGF0b3Itc2xpZGVyJyk7XG4gICAgY29uc3QgcmVhbEJhciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI2Jhci1yZWFsLWZpbGwnKTtcbiAgICBjb25zdCByZWFsQmFyTGFiZWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJyNiYXItcmVhbC1sYWJlbCcpO1xuICAgIGlmICh2YWxFbCkgdmFsRWwudGV4dENvbnRlbnQgPSBmb3JtYXRCaWxsaW9ucyh0aGlzLmRlZmxhdG9yVmFsdWUpO1xuICAgIGlmIChzbGlkZXIpIHNsaWRlci52YWx1ZSA9IFN0cmluZyh0aGlzLmRlZmxhdG9yVmFsdWUpO1xuICAgIGNvbnN0IG1heFJlZiA9IE1hdGgubWF4KHRoaXMuY3VycmVudFF1YXJ0ZXIubm9taW5hbEdkcCwgdGhpcy5kZWZsYXRvclZhbHVlLCAxKTtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDgsIE1hdGgucm91bmQoKHRoaXMuZGVmbGF0b3JWYWx1ZSAvIG1heFJlZikgKiAxMDApKSk7XG4gICAgaWYgKHJlYWxCYXIpIHJlYWxCYXIuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgaWYgKHJlYWxCYXJMYWJlbCkgcmVhbEJhckxhYmVsLnRleHRDb250ZW50ID0gZm9ybWF0QmlsbGlvbnModGhpcy5kZWZsYXRvclZhbHVlKTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNoaXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBjaGlwVmFsID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnZhbCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBjaGlwVmFsID09PSB0aGlzLmRlZmxhdG9yVmFsdWUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZUxvY2tSZWFsR2RwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhZ2UgIT09ICdkZWZsYXRlJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGV4YWN0ID0gdGhpcy5jdXJyZW50UXVhcnRlci5yZWFsR2RwO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IE1hdGguYWJzKHRoaXMuZGVmbGF0b3JWYWx1ZSAtIGV4YWN0KSA8PSAyO1xuICAgIHRoaXMuZGVmbGF0b3JDb3JyZWN0ID0gaXNDb3JyZWN0O1xuICAgIHRoaXMucXVhcnRlclRvdGFsT3BzKys7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLnF1YXJ0ZXJDb3JyZWN0T3BzKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDE4MDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnbG9jaycpO1xuICAgICAgdGhpcy5hbWJpZW50LnNwYXduQnVyc3Qod2luZG93LmlubmVyV2lkdGggKiAwLjUsIHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNSwgJyMzNGQzOTknLCAyNik7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBcdTI3MTMgUmVhbCBHRFAgbG9ja2VkIGF0ICR7Zm9ybWF0QmlsbGlvbnMoZXhhY3QpfSEgSW5mbGF0aW9uIGRpc3RvcnRpb24gc3RyaXBwZWQgb3V0LmA7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdvayc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYFx1MjcxNyBDb21wdXRlZCAke2Zvcm1hdEJpbGxpb25zKHRoaXMuZGVmbGF0b3JWYWx1ZSl9LCBleGFjdCBSZWFsIEdEUCBpcyAke2Zvcm1hdEJpbGxpb25zKGV4YWN0KX0gKCgke3RoaXMuY3VycmVudFF1YXJ0ZXIubm9taW5hbEdkcH0gXHUwMEY3ICR7dGhpcy5jdXJyZW50UXVhcnRlci5jcGl9KSBcdTAwRDcgMTAwKS5gO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnZXJyJztcbiAgICB9XG5cbiAgICAvLyBQbG90IHRoaXMgcXVhcnRlciBvbnRvIHRoZSBCdXNpbmVzcy1DeWNsZSBXYXZlIGhpc3RvcnlcbiAgICB0aGlzLmhpc3RvcnkucHVzaCh7XG4gICAgICBsYWJlbDogdGhpcy5jdXJyZW50UXVhcnRlci5sYWJlbCxcbiAgICAgIHJlYWxHZHA6IHRoaXMuY3VycmVudFF1YXJ0ZXIucmVhbEdkcCxcbiAgICAgIG5vbWluYWxHZHA6IHRoaXMuY3VycmVudFF1YXJ0ZXIubm9taW5hbEdkcCxcbiAgICAgIGNwaTogdGhpcy5jdXJyZW50UXVhcnRlci5jcGksXG4gICAgICBwaGFzZTogdGhpcy5jdXJyZW50UXVhcnRlci5waGFzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhZ2UgPSAnZGlhZ25vc2UnO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlU3VibWl0UXVhcnRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YWdlICE9PSAnZGlhZ25vc2UnKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkUGhhc2UgfHwgIXRoaXMuc2VsZWN0ZWRMYWJvcikgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMucGhhc2VDb3JyZWN0ID0gdGhpcy5zZWxlY3RlZFBoYXNlID09PSB0aGlzLmN1cnJlbnRRdWFydGVyLnBoYXNlO1xuICAgIHRoaXMubGFib3JDb3JyZWN0ID0gdGhpcy5zZWxlY3RlZExhYm9yID09PSB0aGlzLmN1cnJlbnRRdWFydGVyLnVuZW1wbG95bWVudC50eXBlO1xuXG4gICAgdGhpcy5xdWFydGVyVG90YWxPcHMgKz0gMjtcbiAgICBsZXQgYm9udXNQdHMgPSAwO1xuICAgIGlmICh0aGlzLnBoYXNlQ29ycmVjdCkge1xuICAgICAgdGhpcy5xdWFydGVyQ29ycmVjdE9wcysrO1xuICAgICAgYm9udXNQdHMgKz0gMTUwO1xuICAgIH1cbiAgICBpZiAodGhpcy5sYWJvckNvcnJlY3QpIHtcbiAgICAgIHRoaXMucXVhcnRlckNvcnJlY3RPcHMrKztcbiAgICAgIGJvbnVzUHRzICs9IDE1MDtcbiAgICB9XG5cbiAgICBjb25zdCBhY2MgPSB0aGlzLmdldEN1cnJlbnRBY2N1cmFjeVBjdCgpO1xuICAgIHRoaXMubGFzdFF1YXJ0ZXJBY2N1cmFjeSA9IGFjYztcblxuICAgIGNvbnN0IHByZXZBc3Npc3RzID0gdGhpcy5jb3VudEFzc2lzdHMoKTtcblxuICAgIGlmIChhY2MgPj0gODApIHtcbiAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICBib251c1B0cyArPSB0aGlzLnN0cmVhayAqIDUwO1xuICAgICAgdGhpcy5xdWFydGVyc0NlcnRpZmllZFJ1bisrO1xuICAgICAgdGhpcy5zYXZlLnF1YXJ0ZXJzQ2VydGlmaWVkKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NlcnRpZnknKTtcbiAgICAgIHRoaXMuYW1iaWVudC5zcGF3bkJ1cnN0KHdpbmRvdy5pbm5lcldpZHRoICogMC41LCB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjQsICcjMzhiZGY4JywgMzIpO1xuICAgIH0gZWxzZSBpZiAoYWNjID49IDUwKSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnF1YXJ0ZXJzQ2VydGlmaWVkUnVuKys7XG4gICAgICB0aGlzLnNhdmUucXVhcnRlcnNDZXJ0aWZpZWQrKztcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnbG9jaycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgIH1cblxuICAgIHRoaXMuc2NvcmUgKz0gYm9udXNQdHM7XG4gICAgdGhpcy5sYXN0UXVhcnRlclBvaW50cyA9IGJvbnVzUHRzO1xuXG4gICAgY29uc3QgbmV3QXNzaXN0cyA9IHRoaXMuY291bnRBc3Npc3RzKCk7XG4gICAgdGhpcy5uZXdseVVubG9ja2VkQXNzaXN0ID0gbnVsbDtcbiAgICBpZiAobmV3QXNzaXN0cyA+IHByZXZBc3Npc3RzKSB7XG4gICAgICBpZiAodGhpcy5zdHJlYWsgPT09IDEpIHRoaXMubmV3bHlVbmxvY2tlZEFzc2lzdCA9ICdBdXRvLUZsYWcgU2Nhbm5lciBVbmxvY2tlZCAoaGlnaGxpZ2h0cyBFeGNsdWRlZCBrZXl3b3JkcyknO1xuICAgICAgZWxzZSBpZiAodGhpcy5zdHJlYWsgPT09IDIpIHRoaXMubmV3bHlVbmxvY2tlZEFzc2lzdCA9ICdEb3VibGUtQ291bnQgU2hpZWxkIFVubG9ja2VkIChhdXRvLXRhZ3MgMSBFeGNsdWRlZCBpdGVtL1EpJztcbiAgICAgIGVsc2UgaWYgKHRoaXMuc3RyZWFrID09PSAzKSB0aGlzLm5ld2x5VW5sb2NrZWRBc3Npc3QgPSAnQ1BJIFByZS1DYWxpYnJhdG9yIFVubG9ja2VkIChkaXNwbGF5cyB0YXJnZXQgUmVhbCBHRFAgYmFuZCknO1xuICAgIH1cblxuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcblxuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgIGFjYyA+PSA1MFxuICAgICAgICA/IGBcdTI3MTMgJHt0aGlzLmN1cnJlbnRRdWFydGVyLmxhYmVsfSByZXBvcnQgY2VydGlmaWVkICgke2FjY30lIGFjY3VyYWN5KS4gUmVhZHkgZm9yIG5leHQgcXVhcnRlci5gXG4gICAgICAgIDogYFx1MjZBMCAke3RoaXMuY3VycmVudFF1YXJ0ZXIubGFiZWx9IGFjY3VyYWN5IGJlbG93IDUwJSBcdTIwMTQgQnVyZWF1IEludGVncml0eSBzZWFsIGxvc3QuYDtcbiAgICB0aGlzLmZlZWRiYWNrVG9uZSA9IGFjYyA+PSA1MCA/ICdvaycgOiAnZXJyJztcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFnZSA9ICdzdW1tYXJ5JztcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVG9OZXh0UXVhcnRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLnNldHVwUXVhcnRlcih0aGlzLnF1YXJ0ZXJJbmRleCArIDEpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT0gUE9JTlRFUiBEUkFHICYgRFJPUCA9PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHN0YXJ0UmVjZWlwdERyYWcoZTogUG9pbnRlckV2ZW50LCBjYXJkRWw6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgcmVjZWlwdCA9IHRoaXMuZ2V0QWN0aXZlUmVjZWlwdCgpO1xuICAgIGlmICghcmVjZWlwdCB8fCAocmVjZWlwdC5hbm9tYWx5ICYmICFyZWNlaXB0LmFub21hbHkucmVzb2x2ZWQpKSByZXR1cm47XG4gICAgaWYgKChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCk/LmNsb3Nlc3QoJ2J1dHRvbicpKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5kcmFnQWN0aXZlID0gdHJ1ZTtcblxuICAgIGNvbnN0IGdob3N0ID0gY2FyZEVsLmNsb25lTm9kZSh0cnVlKSBhcyBIVE1MRWxlbWVudDtcbiAgICBnaG9zdC5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgIGdob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFggLSAxNzB9cHhgO1xuICAgIGdob3N0LnN0eWxlLnRvcCA9IGAke2UuY2xpZW50WSAtIDU2fXB4YDtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKGdob3N0KTtcbiAgICB0aGlzLmRyYWdHaG9zdCA9IGdob3N0O1xuICAgIGNhcmRFbC5zdHlsZS5vcGFjaXR5ID0gJzAuMzUnO1xuICB9XG5cbiAgcHJpdmF0ZSByZWFkb25seSBvblBvaW50ZXJNb3ZlID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnQWN0aXZlIHx8ICF0aGlzLmRyYWdHaG9zdCkgcmV0dXJuO1xuICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFggLSAxNzB9cHhgO1xuICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLnRvcCA9IGAke2UuY2xpZW50WSAtIDU2fXB4YDtcblxuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZWxlbWVudEZyb21Qb2ludChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgY29uc3QgYmluID0gZWw/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCcuYmluLWJ0bicpID8/IG51bGw7XG4gICAgaWYgKHRoaXMuaG92ZXJlZEJpbiAmJiB0aGlzLmhvdmVyZWRCaW4gIT09IGJpbikge1xuICAgICAgdGhpcy5ob3ZlcmVkQmluLmNsYXNzTGlzdC5yZW1vdmUoJ2Ryb3AtaG92ZXInKTtcbiAgICB9XG4gICAgdGhpcy5ob3ZlcmVkQmluID0gYmluO1xuICAgIGlmIChiaW4pIHtcbiAgICAgIGJpbi5jbGFzc0xpc3QuYWRkKCdkcm9wLWhvdmVyJyk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgb25Qb2ludGVyVXAgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKCF0aGlzLmRyYWdBY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLmRyYWdBY3RpdmUgPSBmYWxzZTtcblxuICAgIGNvbnN0IHRhcmdldEJpbiA9IHRoaXMuaG92ZXJlZEJpbjtcbiAgICBpZiAodGFyZ2V0QmluKSB7XG4gICAgICB0YXJnZXRCaW4uY2xhc3NMaXN0LnJlbW92ZSgnZHJvcC1ob3ZlcicpO1xuICAgIH1cbiAgICB0aGlzLmhvdmVyZWRCaW4gPSBudWxsO1xuXG4gICAgaWYgKHRoaXMuZHJhZ0dob3N0KSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0ID0gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCBvcmlnQ2FyZCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI2FjdGl2ZS1yZWNlaXB0LWNhcmQnKTtcbiAgICBpZiAob3JpZ0NhcmQpIHtcbiAgICAgIG9yaWdDYXJkLnN0eWxlLm9wYWNpdHkgPSAnMSc7XG4gICAgfVxuXG4gICAgaWYgKHRhcmdldEJpbikge1xuICAgICAgY29uc3QgY2F0ID0gdGFyZ2V0QmluLmRhdGFzZXQuY2F0IGFzIEdkcENhdGVnb3J5IHwgdW5kZWZpbmVkO1xuICAgICAgaWYgKGNhdCkge1xuICAgICAgICB0aGlzLmhhbmRsZVNvcnQoY2F0LCB0YXJnZXRCaW4pO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvLyA9PT09PT09PT09PT09PT09PSBSRU5ERVJJTkcgPT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVXYXZlQ2FudmFzID0gbnVsbDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMucmVuZGVyR2FtZU92ZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJHYW1lcGxheSgpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyV2F2ZUlmUHJlc2VudCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYXNSZWNvcmRzID0gdGhpcy5zYXZlLmhpZ2hTY29yZSA+IDAgfHwgdGhpcy5zYXZlLnF1YXJ0ZXJzQ2VydGlmaWVkID4gMDtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXNjcmVlblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oZWFkZXItcm93XCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwiYnVyZWF1LWVtYmxlbVwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2J1cmVhdV9lbWJsZW0ucG5nXCIgYWx0PVwiTmF0aW9uYWwgU3RhdGlzdGljcyBCdXJlYXUgRW1ibGVtXCIgLz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nc1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+TmF0aW9uYWwgU3RhdGlzdGljcyBCdXJlYXUgXHUyMDIyIFRlbGVtZXRyeSBEZWNrPC9kaXY+XG4gICAgICAgICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLW1haW5cIj5NQUNSTyBQVUxTRSBPQlNFUlZBVE9SWTwvaDE+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBTdGVwIGludG8gdGhlIENoaWVmIFN0YXRpc3RpY2lhbiBjb25zb2xlLiBBdWRpdCByYXcgdHJhbnNhY3Rpb25zIGludG8gQywgSSwgRywgYW5kIE5ldCBFeHBvcnRzLFxuICAgICAgICAgICAgc3RyaXAgaW5mbGF0aW9uIHdpdGggdGhlIENQSSBEZWZsYXRvciwgYW5kIGRpYWdub3NlIGVhY2ggcXVhcnRlclx1MjAxOXMgYnVzaW5lc3MgY3ljbGUuXG4gICAgICAgICAgPC9wPlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXdhdmUtd3JhcFwiPlxuICAgICAgICAgICAgPGNhbnZhcyBpZD1cInRpdGxlLXdhdmUtY2FudmFzXCI+PC9jYW52YXM+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+MS4gQXVkaXQgUmVjZWlwdHM8L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+U29ydCBDLCBJLCBHLCBOWCAmYW1wOyBmaWx0ZXIgRXhjbHVkZWQgZG91YmxlLWNvdW50cy48L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItY2hpcFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPjIuIERlZmxhdGUgQ1BJPC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxzcGFuPkNvbnZlcnQgTm9taW5hbCBHRFAgaW50byBSZWFsIEdEUCBhY2N1cmF0ZWx5Ljwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+My4gRGlhZ25vc2UgQ3ljbGU8L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+UmVhZCB0aGUgUmVhbCBHRFAgd2F2ZSAmYW1wOyBjbGFzc2lmeSB1bmVtcGxveW1lbnQuPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgaGFzUmVjb3Jkc1xuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwidGl0bGUtcmVjb3Jkc1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4+QmVzdCBTY29yZTogPGI+JHt0aGlzLnNhdmUuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycpfTwvYj48L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5CZXN0IFN0cmVhazogPGI+JHt0aGlzLnNhdmUuYmVzdFN0cmVha31RPC9iPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPkNlcnRpZmllZCBRdWFydGVyczogPGI+JHt0aGlzLnNhdmUucXVhcnRlcnNDZXJ0aWZpZWR9PC9iPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LWF1ZGl0XCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIj5CRUdJTiBBVURJVDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmFjdGl2ZVdhdmVDYW52YXMgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MQ2FudmFzRWxlbWVudD4oJyN0aXRsZS13YXZlLWNhbnZhcycpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LWF1ZGl0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3BIdWQoKTogc3RyaW5nIHtcbiAgICBjb25zdCBzdGVwMSA9IHRoaXMuc3RhZ2UgPT09ICdzb3J0JyA/ICdhY3RpdmUnIDogJ2RvbmUnO1xuICAgIGNvbnN0IHN0ZXAyID0gdGhpcy5zdGFnZSA9PT0gJ2RlZmxhdGUnID8gJ2FjdGl2ZScgOiB0aGlzLnN0YWdlID09PSAnc29ydCcgPyAnJyA6ICdkb25lJztcbiAgICBjb25zdCBzdGVwMyA9IHRoaXMuc3RhZ2UgPT09ICdkaWFnbm9zZScgPyAnYWN0aXZlJyA6IHRoaXMuc3RhZ2UgPT09ICdzdW1tYXJ5JyA/ICdkb25lJyA6ICcnO1xuXG4gICAgY29uc3Qgc2VhbHNIdG1sID0gWzAsIDEsIDJdXG4gICAgICAubWFwKChpKSA9PiBgPHNwYW4gY2xhc3M9XCJzZWFsLWRvdCAke2kgPCB0aGlzLmxpdmVzID8gJycgOiAnbG9zdCd9XCIgdGl0bGU9XCJCdXJlYXUgSW50ZWdyaXR5IFNlYWxcIj48L3NwYW4+YClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8aGVhZGVyIGNsYXNzPVwidG9wLWh1ZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgICA8aW1nIGNsYXNzPVwiaHVkLWVtYmxlbVwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2J1cmVhdV9lbWJsZW0ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXF1YXJ0ZXJcIj4ke2VzY2FwZUh0bWwodGhpcy5jdXJyZW50UXVhcnRlci5sYWJlbCl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLXN0ZXBwZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RlcC1waWxsICR7c3RlcDF9XCI+MS4gUkVDRUlQVFM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtcGlsbCAke3N0ZXAyfVwiPjIuIENQSSBERUZMQVRPUjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RlcC1waWxsICR7c3RlcDN9XCI+My4gQ1lDTEUgJmFtcDsgTEFCT1I8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXJpZ2h0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1tZXRyaWNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLW1ldHJpYy1sYWJlbFwiPlNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbWV0cmljLXZhbCBjeWFuXCI+JHt0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1ldHJpY1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbWV0cmljLWxhYmVsXCI+QWNjdXJhY3k8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1tZXRyaWMtdmFsIGVtZXJhbGRcIj4ke3RoaXMuZ2V0Q3VycmVudEFjY3VyYWN5UGN0KCl9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1ldHJpY1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbWV0cmljLWxhYmVsXCI+U3RyZWFrPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbWV0cmljLXZhbCBhbWJlclwiPiR7dGhpcy5zdHJlYWt9UTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VhbHMtd3JhcFwiIGFyaWEtbGFiZWw9XCJCdXJlYXUgSW50ZWdyaXR5OiAke3RoaXMubGl2ZXN9IG9mIDNcIj5cbiAgICAgICAgICAgICR7c2VhbHNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbXV0ZVwiIGNsYXNzPVwiYnRuLWljb25cIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIiR7dGhpcy5hdWRpby5pc011dGVkKCkgPyAnVW5tdXRlIGF1ZGlvJyA6ICdNdXRlIGF1ZGlvJ31cIj5cbiAgICAgICAgICAgICR7dGhpcy5hdWRpby5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFzc2lzdEJhcigpOiBzdHJpbmcge1xuICAgIGNvbnN0IGEgPSB0aGlzLmdldEFzc2lzdHMoKTtcbiAgICBjb25zdCBmZWVkYmFja0NscyA9IHRoaXMuZmVlZGJhY2tUb25lID09PSAnbmV1dHJhbCcgPyAnJyA6IHRoaXMuZmVlZGJhY2tUb25lO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiYXNzaXN0LWJhclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXNzaXN0LWJhZGdlc1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYXNzaXN0LXRhZyAke2EuYXV0b1NjYW5uZXIgPyAnJyA6ICdsb2NrZWQnfVwiPlxuICAgICAgICAgICAgJHthLmF1dG9TY2FubmVyID8gJ1x1MjcxMyBTY2FubmVyJyA6ICdcdUQ4M0RcdUREMTIgU2Nhbm5lciAoMVEpJ31cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJhc3Npc3QtdGFnICR7YS5kb3VibGVDb3VudFNoaWVsZCA/ICcnIDogJ2xvY2tlZCd9XCI+XG4gICAgICAgICAgICAke2EuZG91YmxlQ291bnRTaGllbGQgPyAnXHUyNzEzIFNoaWVsZCcgOiAnXHVEODNEXHVERDEyIFNoaWVsZCAoMlEpJ31cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJhc3Npc3QtdGFnICR7YS5jcGlDYWxpYnJhdG9yID8gJycgOiAnbG9ja2VkJ31cIj5cbiAgICAgICAgICAgICR7YS5jcGlDYWxpYnJhdG9yID8gJ1x1MjcxMyBDUEkgR3VpZGUnIDogJ1x1RDgzRFx1REQxMiBDUEkgR3VpZGUgKDNRKSd9XG4gICAgICAgICAgPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke2ZlZWRiYWNrQ2xzfVwiPiR7ZXNjYXBlSHRtbCh0aGlzLmZlZWRiYWNrVGV4dCl9PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lcGxheSgpOiB2b2lkIHtcbiAgICBsZXQgc3RhZ2VIdG1sID0gJyc7XG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdzb3J0Jykgc3RhZ2VIdG1sID0gdGhpcy5yZW5kZXJTb3J0U3RhZ2VIdG1sKCk7XG4gICAgZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ2RlZmxhdGUnKSBzdGFnZUh0bWwgPSB0aGlzLnJlbmRlckRlZmxhdGVTdGFnZUh0bWwoKTtcbiAgICBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnZGlhZ25vc2UnKSBzdGFnZUh0bWwgPSB0aGlzLnJlbmRlckRpYWdub3NlU3RhZ2VIdG1sKCk7XG4gICAgZWxzZSBzdGFnZUh0bWwgPSB0aGlzLnJlbmRlclN1bW1hcnlTdGFnZUh0bWwoKTtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICAke3RoaXMucmVuZGVyVG9wSHVkKCl9XG4gICAgICAke3RoaXMucmVuZGVyQXNzaXN0QmFyKCl9XG4gICAgICA8bWFpbiBjbGFzcz1cInN0YWdlLWJvZHlcIj5cbiAgICAgICAgJHtzdGFnZUh0bWx9XG4gICAgICA8L21haW4+XG4gICAgYDtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSk7XG5cbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ3NvcnQnKSB0aGlzLmJpbmRTb3J0U3RhZ2VFdmVudHMoKTtcbiAgICBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnZGVmbGF0ZScpIHRoaXMuYmluZERlZmxhdGVTdGFnZUV2ZW50cygpO1xuICAgIGVsc2UgaWYgKHRoaXMuc3RhZ2UgPT09ICdkaWFnbm9zZScpIHRoaXMuYmluZERpYWdub3NlU3RhZ2VFdmVudHMoKTtcbiAgICBlbHNlIHRoaXMuYmluZFN1bW1hcnlTdGFnZUV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRSZWNlaXB0RGVzY1dpdGhTY2FubmVyKHI6IFJlY2VpcHRJdGVtKTogc3RyaW5nIHtcbiAgICBjb25zdCBzYWZlID0gZXNjYXBlSHRtbChyLmRlc2NyaXB0aW9uKTtcbiAgICBpZiAoIXRoaXMuZ2V0QXNzaXN0cygpLmF1dG9TY2FubmVyIHx8ICFyLnN1c3BpY2lvdXNLZXl3b3JkKSByZXR1cm4gc2FmZTtcbiAgICBjb25zdCBrdyA9IGVzY2FwZUh0bWwoci5zdXNwaWNpb3VzS2V5d29yZCk7XG4gICAgcmV0dXJuIHNhZmUucmVwbGFjZShrdywgYDxtYXJrIGNsYXNzPVwic2Nhbm5lci1obFwiPiR7a3d9PC9tYXJrPmApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTb3J0U3RhZ2VIdG1sKCk6IHN0cmluZyB7XG4gICAgY29uc3QgcmVjZWlwdCA9IHRoaXMuZ2V0QWN0aXZlUmVjZWlwdCgpO1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5jdXJyZW50UXVhcnRlci5yZWNlaXB0cy5sZW5ndGg7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IG5vbWluYWxTb0ZhciA9IHRoaXMudGFsbGllcy5DICsgdGhpcy50YWxsaWVzLkkgKyB0aGlzLnRhbGxpZXMuRyArIHRoaXMudGFsbGllcy5OWDtcblxuICAgIGxldCBjYXJkSHRtbCA9ICcnO1xuICAgIGlmIChyZWNlaXB0KSB7XG4gICAgICBjb25zdCBoYXNBY3RpdmVBbm9tYWx5ID0gQm9vbGVhbihyZWNlaXB0LmFub21hbHkgJiYgIXJlY2VpcHQuYW5vbWFseS5yZXNvbHZlZCk7XG4gICAgICBjb25zdCBkaXNwbGF5VmFsID0gaGFzQWN0aXZlQW5vbWFseSAmJiByZWNlaXB0LmFub21hbHlcbiAgICAgICAgPyByZWNlaXB0LmFub21hbHkuZGlzcGxheWVkQW1vdW50XG4gICAgICAgIDogcmVjZWlwdC5hbW91bnQ7XG4gICAgICBjb25zdCBhbXRDbHMgPSBoYXNBY3RpdmVBbm9tYWx5XG4gICAgICAgID8gJ2NvcnJ1cHRlZCdcbiAgICAgICAgOiBkaXNwbGF5VmFsIDwgMFxuICAgICAgICAgID8gJ25lZ2F0aXZlJ1xuICAgICAgICAgIDogJyc7XG5cbiAgICAgIGNhcmRIdG1sID0gYFxuICAgICAgICA8ZGl2IGlkPVwiYWN0aXZlLXJlY2VpcHQtY2FyZFwiIGNsYXNzPVwicmVjZWlwdC1jYXJkICR7aGFzQWN0aXZlQW5vbWFseSA/ICdhbm9tYWx5LWFjdGl2ZScgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVjZWlwdC1tZXRhLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWNlaXB0LWlkXCI+JHtlc2NhcGVIdG1sKHJlY2VpcHQuY29kZSl9IFx1MjAyMiBURUxFTUVUUlkgUkVDRUlQVDwvc3Bhbj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIHJlY2VpcHQuYXV0b0ZsYWdnZWRFeGNsdWRlZFxuICAgICAgICAgICAgICAgID8gJzxzcGFuIGNsYXNzPVwiYXV0by1mbGFnLXBpbGxcIj5BVVRPLUZMQUdHRUQ6IEVYQ0xVREVEPC9zcGFuPidcbiAgICAgICAgICAgICAgICA6IGA8c3Bhbj4ke3RoaXMucmVjZWlwdEN1cnNvciArIDF9IC8gJHt0b3RhbH08L3NwYW4+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LWRlc2NcIj4ke3RoaXMuZm9ybWF0UmVjZWlwdERlc2NXaXRoU2Nhbm5lcihyZWNlaXB0KX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVjZWlwdC12YWx1ZS1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVjZWlwdC1hbW91bnQgJHthbXRDbHN9XCI+JHtmb3JtYXRCaWxsaW9ucyhkaXNwbGF5VmFsLCByZWNlaXB0LmNhdGVnb3J5ID09PSAnTlgnKX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlY2VpcHQtaGludFwiPlxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIGhhc0FjdGl2ZUFub21hbHlcbiAgICAgICAgICAgICAgICAgID8gJ1x1MjZBMCBTcG90LWNoZWNrIGFub21hbHkgYmVsb3cgZmlyc3QnXG4gICAgICAgICAgICAgICAgICA6IGlzQ29hcnNlXG4gICAgICAgICAgICAgICAgICAgID8gJ0RyYWcgcmVjZWlwdCBvciB0YXAgYSBiaW4gYmVsb3cnXG4gICAgICAgICAgICAgICAgICAgIDogJ0RyYWcgdG8gYmluLCBjbGljayBhIGJpbiwgb3IgcHJlc3MgMVx1MjAxMzUnXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgaGFzQWN0aXZlQW5vbWFseSAmJiByZWNlaXB0LmFub21hbHlcbiAgICAgICAgICAgICAgPyBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFub21hbHktYm94XCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYW5vbWFseS1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4+XHUyNkEwICR7ZXNjYXBlSHRtbChyZWNlaXB0LmFub21hbHkudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4+U1BPVCBDSEVDSzwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFub21hbHktbXNnXCI+JHtlc2NhcGVIdG1sKHJlY2VpcHQuYW5vbWFseS5kZXNjcmlwdGlvbil9PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYW5vbWFseS1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYW5vbWFseS1maXhcIiBjbGFzcz1cImJ0bi1hbm9tYWx5LWZpeFwiIHR5cGU9XCJidXR0b25cIj4ke2VzY2FwZUh0bWwocmVjZWlwdC5hbm9tYWx5LmZpeExhYmVsKX08L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1hbm9tYWx5LWtlZXBcIiBjbGFzcz1cImJ0bi1hbm9tYWx5LWtlZXBcIiB0eXBlPVwiYnV0dG9uXCI+JHtlc2NhcGVIdG1sKHJlY2VpcHQuYW5vbWFseS5rZWVwTGFiZWwpfTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IGxvZ0h0bWwgPVxuICAgICAgdGhpcy5hdWRpdExvZy5sZW5ndGggPT09IDBcbiAgICAgICAgPyAnPGRpdiBjbGFzcz1cImxvZy1pdGVtXCI+V2FpdGluZyBmb3IgZmlyc3QgYXVkaXRlZCB0cmFuc2FjdGlvbi4uLjwvZGl2PidcbiAgICAgICAgOiB0aGlzLmF1ZGl0TG9nXG4gICAgICAgICAgICAuc2xpY2UoMCwgNSlcbiAgICAgICAgICAgIC5tYXAoKGVudHJ5KSA9PiBgPGRpdiBjbGFzcz1cImxvZy1pdGVtICR7ZW50cnkub2sgPyAnb2snIDogJ2Vycid9XCI+JHtlc2NhcGVIdG1sKGVudHJ5LnRleHQpfTwvZGl2PmApXG4gICAgICAgICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBiaW5zSHRtbCA9IEJJTl9NRVRBLm1hcChcbiAgICAgIChiKSA9PiBgXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJiaW4tYnRuXCIgZGF0YS1jYXQ9XCIke2IuY2F0fVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpbi1rZXlcIj4ke2Iua2V5fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpbi1jb2RlXCI+JHtiLmNvZGV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmluLW5hbWVcIj4ke2IubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiaW4tc3ViXCI+JHtiLnN1Yn08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYFxuICAgICkuam9pbignJyk7XG5cbiAgICBjb25zdCBxdWV1ZVN0cmlwSHRtbCA9IHRoaXMuY3VycmVudFF1YXJ0ZXIucmVjZWlwdHNcbiAgICAgIC5tYXAoKGl0ZW0sIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBjbHMgPSBpZHggPCB0aGlzLnJlY2VpcHRDdXJzb3IgPyAnZG9uZScgOiBpZHggPT09IHRoaXMucmVjZWlwdEN1cnNvciA/ICdjdXJyZW50JyA6ICcnO1xuICAgICAgICBjb25zdCBpY29uID0gaWR4IDwgdGhpcy5yZWNlaXB0Q3Vyc29yID8gJ1x1MjcxMycgOiBpZHggPT09IHRoaXMucmVjZWlwdEN1cnNvciA/ICdcdTI1QjYnIDogYCMke2lkeCArIDF9YDtcbiAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwicXVldWUtc2xvdCAke2Nsc31cIj4ke2ljb259ICR7ZXNjYXBlSHRtbChpdGVtLmNvZGUucmVwbGFjZSgnVFgtJywgJycpKX08L2Rpdj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwic29ydC1sYXlvdXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImF1ZGl0LWRlc2tcIj5cbiAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cInJlY2VpcHQtc3RhZ2VcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLWhlYWRlclwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTowO1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRlc2stdGl0bGVcIj5JbmNvbWluZyBSZWNlaXB0IFRyYXk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZGVzay1jb3VudGVyXCI+UmVtYWluaW5nOiAke01hdGgubWF4KDAsIHRvdGFsIC0gdGhpcy5yZWNlaXB0Q3Vyc29yKX0gb2YgJHt0b3RhbH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LXF1ZXVlLXN0cmlwXCI+JHtxdWV1ZVN0cmlwSHRtbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LWNhcmQtd3JhcFwiPiR7Y2FyZEh0bWx9PC9kaXY+XG4gICAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgICAgPGFzaWRlIGNsYXNzPVwibGVkZ2VyLXBhbmVsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkZXNrLXRpdGxlXCI+TGl2ZSBOb21pbmFsIExlZGdlcjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkZXNrLWNvdW50ZXJcIj5FeGNsdWRlZDogJHt0aGlzLmV4Y2x1ZGVkQ291bnR9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLWZvcm11bGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4+QyArIEkgKyBHICsgTlg8L3NwYW4+XG4gICAgICAgICAgICAgIDxzdHJvbmc+JHtmb3JtYXRCaWxsaW9ucyhub21pbmFsU29GYXIpfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLXJvd3NcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZGdlci1yb3dcIj48c3Bhbj48aSBjbGFzcz1cImRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDp2YXIoLS1jeWFuKVwiPjwvaT5Db25zdW1wdGlvbiAoQyk8L3NwYW4+PGI+JHtmb3JtYXRCaWxsaW9ucyh0aGlzLnRhbGxpZXMuQyl9PC9iPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLXJvd1wiPjxzcGFuPjxpIGNsYXNzPVwiZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOnZhcigtLWVtZXJhbGQpXCI+PC9pPkludmVzdG1lbnQgKEkpPC9zcGFuPjxiPiR7Zm9ybWF0QmlsbGlvbnModGhpcy50YWxsaWVzLkkpfTwvYj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZGdlci1yb3dcIj48c3Bhbj48aSBjbGFzcz1cImRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDp2YXIoLS1hbWJlcilcIj48L2k+R292ZXJubWVudCAoRyk8L3NwYW4+PGI+JHtmb3JtYXRCaWxsaW9ucyh0aGlzLnRhbGxpZXMuRyl9PC9iPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLXJvd1wiPjxzcGFuPjxpIGNsYXNzPVwiZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOnZhcigtLXZpb2xldClcIj48L2k+TmV0IEV4cG9ydHMgKE5YKTwvc3Bhbj48Yj4ke2Zvcm1hdEJpbGxpb25zKHRoaXMudGFsbGllcy5OWCwgdHJ1ZSl9PC9iPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLWxvZ1wiPiR7bG9nSHRtbH08L2Rpdj5cbiAgICAgICAgICA8L2FzaWRlPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8c2VjdGlvbiBjbGFzcz1cImJpbnMtZ3JpZFwiIGFyaWEtbGFiZWw9XCJHRFAgU29ydGluZyBCaW5zXCI+XG4gICAgICAgICAgJHtiaW5zSHRtbH1cbiAgICAgICAgPC9zZWN0aW9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNvcnRTdGFnZUV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcjYWN0aXZlLXJlY2VpcHQtY2FyZCcpO1xuICAgIGNhcmQ/LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHRoaXMuc3RhcnRSZWNlaXB0RHJhZyhlLCBjYXJkKSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1hbm9tYWx5LWZpeCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlQW5vbWFseUNob2ljZSh0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1hbm9tYWx5LWtlZXAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZUFub21hbHlDaG9pY2UoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuYmluLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjYXQgPSBidG4uZGF0YXNldC5jYXQgYXMgR2RwQ2F0ZWdvcnkgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChjYXQpIHRoaXMuaGFuZGxlU29ydChjYXQsIGJ0bik7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVmbGF0ZVN0YWdlSHRtbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IHEgPSB0aGlzLmN1cnJlbnRRdWFydGVyO1xuICAgIGNvbnN0IGluZmxhdGlvblBjdCA9IHEuY3BpIC0gMTAwO1xuICAgIGNvbnN0IGluZmxhdGlvbkxhYmVsID1cbiAgICAgIGluZmxhdGlvblBjdCA+PSAwID8gYCske2luZmxhdGlvblBjdH0lIGluZmxhdGlvbiB2cyBiYXNlYCA6IGAke2luZmxhdGlvblBjdH0lIGRlZmxhdGlvbiB2cyBiYXNlYDtcbiAgICBjb25zdCBtaW5TbGlkZXIgPSBNYXRoLm1heCgxNTAsIE1hdGgucm91bmQocS5yZWFsR2RwICogMC42NSkpO1xuICAgIGNvbnN0IG1heFNsaWRlciA9IE1hdGgucm91bmQocS5ub21pbmFsR2RwICogMS4yNSk7XG4gICAgY29uc3QgbWF4UmVmID0gTWF0aC5tYXgocS5ub21pbmFsR2RwLCB0aGlzLmRlZmxhdG9yVmFsdWUsIDEpO1xuICAgIGNvbnN0IG5vbVBjdCA9IE1hdGgucm91bmQoKHEubm9taW5hbEdkcCAvIG1heFJlZikgKiAxMDApO1xuICAgIGNvbnN0IHJlYWxQY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDgsIE1hdGgucm91bmQoKHRoaXMuZGVmbGF0b3JWYWx1ZSAvIG1heFJlZikgKiAxMDApKSk7XG5cbiAgICBjb25zdCBjaGlwc0h0bWwgPSBxLmRlZmxhdG9yQ2hvaWNlc1xuICAgICAgLm1hcChcbiAgICAgICAgKHYpID0+IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNoaXAtYnRuICR7diA9PT0gdGhpcy5kZWZsYXRvclZhbHVlID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtdmFsPVwiJHt2fVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAke2Zvcm1hdEJpbGxpb25zKHYpfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IGNhbGlicmF0b3JOb3RlID0gdGhpcy5nZXRBc3Npc3RzKCkuY3BpQ2FsaWJyYXRvclxuICAgICAgPyBgPGRpdiBjbGFzcz1cImFzc2lzdC10YWdcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPkNQSSBHdWlkZSBBY3RpdmU6IFRhcmdldCBSZWFsIEdEUCBpcyBiZXR3ZWVuICR7Zm9ybWF0QmlsbGlvbnMocS5yZWFsR2RwIC0gMjApfSBhbmQgJHtmb3JtYXRCaWxsaW9ucyhxLnJlYWxHZHAgKyAyMCl9PC9kaXY+YFxuICAgICAgOiAnJztcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZGVmbGF0ZS1sYXlvdXRcIj5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbC1ib3hcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC1oZWFkaW5nXCI+Tm9taW5hbCBUZWxlbWV0cnkgJmFtcDsgQ1BJIEluZGV4PC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWxhYmVsXCI+QXVkaXRlZCBOb21pbmFsIEdEUDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLXZhbHVlXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj4ke2Zvcm1hdEJpbGxpb25zKHEubm9taW5hbEdkcCl9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktc3ViXCI+Q3VycmVudC1kb2xsYXIgb3V0cHV0PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWxhYmVsXCI+Q1BJIFByaWNlIEluZGV4PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktdmFsdWVcIiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+JHtxLmNwaX08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1zdWJcIj4ke2luZmxhdGlvbkxhYmVsfSAoQmFzZSAxMDApPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb3JtdWxhLWJhbm5lclwiPlxuICAgICAgICAgICAgPHN0cm9uZz5SZWFsIEdEUCA9IChOb21pbmFsIEdEUCBcdTAwRjcgQ1BJKSBcdTAwRDcgMTAwPC9zdHJvbmc+PGJyLz5cbiAgICAgICAgICAgICgke2Zvcm1hdEJpbGxpb25zKHEubm9taW5hbEdkcCl9IFx1MDBGNyAke3EuY3BpfSkgXHUwMEQ3IDEwMFxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhcnMtY29tcGFyZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1yb3dcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1yb3ctaGVhZFwiPjxzcGFuPk5vbWluYWwgR0RQIChJbmZsYXRlZCk8L3NwYW4+PHNwYW4+JHtmb3JtYXRCaWxsaW9ucyhxLm5vbWluYWxHZHApfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci10cmFja1wiPjxkaXYgY2xhc3M9XCJiYXItZmlsbCBub21pbmFsXCIgc3R5bGU9XCJ3aWR0aDoke25vbVBjdH0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItcm93XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItcm93LWhlYWRcIj48c3Bhbj5Zb3VyIFJlYWwgR0RQIEVzdGltYXRlPC9zcGFuPjxzcGFuIGlkPVwiYmFyLXJlYWwtbGFiZWxcIj4ke2Zvcm1hdEJpbGxpb25zKHRoaXMuZGVmbGF0b3JWYWx1ZSl9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBpZD1cImJhci1yZWFsLWZpbGxcIiBjbGFzcz1cImJhci1maWxsIHJlYWxcIiBzdHlsZT1cIndpZHRoOiR7cmVhbFBjdH0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke2NhbGlicmF0b3JOb3RlfVxuICAgICAgICA8L3NlY3Rpb24+XG5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbC1ib3hcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC1oZWFkaW5nXCI+RGVmbGF0b3IgQ29uc29sZTwvaDI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlZmxhdGUtcmVhZG91dFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktbGFiZWxcIiBzdHlsZT1cIm1hcmdpbjowO1wiPlNlbGVjdGVkIFJlYWwgR0RQPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gaWQ9XCJkZWZsYXRvci12YWxcIiBjbGFzcz1cImRlZmxhdGUtcmVhZG91dC12YWxcIj4ke2Zvcm1hdEJpbGxpb25zKHRoaXMuZGVmbGF0b3JWYWx1ZSl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1jb250cm9sc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1zdGVwPVwiLTEwXCIgdHlwZT1cImJ1dHRvblwiPi0xMDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1zdGVwPVwiLTFcIiB0eXBlPVwiYnV0dG9uXCI+LTE8L2J1dHRvbj5cbiAgICAgICAgICAgIDxpbnB1dCBpZD1cImRlZmxhdG9yLXNsaWRlclwiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIiR7bWluU2xpZGVyfVwiIG1heD1cIiR7bWF4U2xpZGVyfVwiIHN0ZXA9XCIxXCIgdmFsdWU9XCIke3RoaXMuZGVmbGF0b3JWYWx1ZX1cIiBhcmlhLWxhYmVsPVwiUmVhbCBHRFAgRGVmbGF0b3IgU2xpZGVyXCIgLz5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGVwLWJ0blwiIGRhdGEtc3RlcD1cIjFcIiB0eXBlPVwiYnV0dG9uXCI+KzE8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGVwLWJ0blwiIGRhdGEtc3RlcD1cIjEwXCIgdHlwZT1cImJ1dHRvblwiPisxMDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1sYWJlbFwiIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7XCI+T3IgUXVpY2stU2VsZWN0IFJlYWRvdXQ8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicXVpY2stY2hpcHNcIj4ke2NoaXBzSHRtbH08L2Rpdj5cblxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbG9jay1nZHBcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgc3R5bGU9XCJtYXJnaW4tdG9wOmF1dG87XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgTE9DSyBSRUFMIEdEUCBcdTIxOTJcbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9zZWN0aW9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERlZmxhdGVTdGFnZUV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzbGlkZXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignI2RlZmxhdG9yLXNsaWRlcicpO1xuICAgIHNsaWRlcj8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlZmxhdG9yVmFsdWUgPSBOdW1iZXIoc2xpZGVyLnZhbHVlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycpO1xuICAgICAgdGhpcy51cGRhdGVEZWZsYXRvclJlYWRvdXREb20oKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0ZXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWRqdXN0RGVmbGF0b3IoTnVtYmVyKGJ0bi5kYXRhc2V0LnN0ZXApKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2hpcC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5kZWZsYXRvclZhbHVlID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnZhbCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy51cGRhdGVEZWZsYXRvclJlYWRvdXREb20oKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbG9jay1nZHAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZUxvY2tSZWFsR2RwKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRpYWdub3NlU3RhZ2VIdG1sKCk6IHN0cmluZyB7XG4gICAgY29uc3QgcSA9IHRoaXMuY3VycmVudFF1YXJ0ZXI7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuaGlzdG9yeVt0aGlzLmhpc3RvcnkubGVuZ3RoIC0gMl07XG4gICAgY29uc3QgZGVsdGFQY3QgPSBwcmV2XG4gICAgICA/ICgoKHEucmVhbEdkcCAtIHByZXYucmVhbEdkcCkgLyBwcmV2LnJlYWxHZHApICogMTAwKS50b0ZpeGVkKDEpXG4gICAgICA6ICcwLjAnO1xuICAgIGNvbnN0IGRlbHRhU2lnbiA9IE51bWJlcihkZWx0YVBjdCkgPj0gMCA/ICcrJyA6ICcnO1xuXG4gICAgY29uc3QgcGhhc2VDYXJkcyA9IFBIQVNFX01FVEEubWFwKFxuICAgICAgKHApID0+IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1jYXJkICR7dGhpcy5zZWxlY3RlZFBoYXNlID09PSBwLmlkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtcGhhc2U9XCIke3AuaWR9XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgIDxzdHJvbmc+JHtwLmxhYmVsfTwvc3Ryb25nPlxuICAgICAgICAgIDxzcGFuPiR7cC5oaW50fTwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgXG4gICAgKS5qb2luKCcnKTtcblxuICAgIGNvbnN0IGxhYm9yQ2FyZHMgPSBMQUJPUl9NRVRBLm1hcChcbiAgICAgIChsKSA9PiBgXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtY2FyZCAke3RoaXMuc2VsZWN0ZWRMYWJvciA9PT0gbC5pZCA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWxhYm9yPVwiJHtsLmlkfVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICA8c3Ryb25nPiR7bC5sYWJlbH08L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj4ke2wuaGludH08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYFxuICAgICkuam9pbignJyk7XG5cbiAgICBjb25zdCBjYW5TdWJtaXQgPSBCb29sZWFuKHRoaXMuc2VsZWN0ZWRQaGFzZSAmJiB0aGlzLnNlbGVjdGVkTGFib3IpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJkaWFnbm9zZS1sYXlvdXRcIj5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJ3YXZlLXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlc2staGVhZGVyXCIgc3R5bGU9XCJtYXJnaW46MDtcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtaGVhZGluZ1wiIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7XCI+QnVzaW5lc3MtQ3ljbGUgV2F2ZSAoJHtlc2NhcGVIdG1sKHEubGFiZWwpfSk8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRlc2stY291bnRlclwiPlJlYWwgR0RQOiA8YiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpXCI+JHtmb3JtYXRCaWxsaW9ucyhxLnJlYWxHZHApfTwvYj4gKCR7ZGVsdGFTaWdufSR7ZGVsdGFQY3R9JSk8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIndhdmUtY2FudmFzLXdyYXBcIj5cbiAgICAgICAgICAgIDxjYW52YXMgaWQ9XCJjeWNsZS13YXZlLWNhbnZhc1wiPjwvY2FudmFzPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYWNyby13aXJlXCI+XG4gICAgICAgICAgICA8c3Ryb25nPlRlbGVtZXRyeSBXaXJlOjwvc3Ryb25nPiAke2VzY2FwZUh0bWwocS5tYWNyb1dpcmUpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZ3JpZC00XCI+XG4gICAgICAgICAgICAke3BoYXNlQ2FyZHN9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvc2VjdGlvbj5cblxuICAgICAgICA8c2VjdGlvbiBjbGFzcz1cInBhbmVsLWJveFwiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLWhlYWRpbmdcIj5MYWJvciBNYXJrZXQgRGlzcGF0Y2g8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYWJvci1zY2VuYXJpby1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGFib3Itc2NlbmFyaW8tdGFnXCI+RmllbGQgUmVwb3J0IFx1MjAyMiBVbmVtcGxveW1lbnQgQ2xhc3NpZmljYXRpb248L3NwYW4+XG4gICAgICAgICAgICAke2VzY2FwZUh0bWwocS51bmVtcGxveW1lbnQuZGlzcGF0Y2gpfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1sYWJlbFwiIHN0eWxlPVwibWFyZ2luOjA7XCI+Q2xhc3NpZnkgVW5lbXBsb3ltZW50IFR5cGU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWdyaWQtM1wiPlxuICAgICAgICAgICAgJHtsYWJvckNhcmRzfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zdWJtaXQtcXVhcnRlclwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBzdHlsZT1cIm1hcmdpbi10b3A6YXV0bztcIiB0eXBlPVwiYnV0dG9uXCIgJHtjYW5TdWJtaXQgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgICAgQ0VSVElGWSBRVUFSVEVSTFkgUkVQT1JUXG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvc2VjdGlvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmREaWFnbm9zZVN0YWdlRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlV2F2ZUNhbnZhcyA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxDYW52YXNFbGVtZW50PignI2N5Y2xlLXdhdmUtY2FudmFzJyk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXBoYXNlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNlbGVjdGVkUGhhc2UgPSBidG4uZGF0YXNldC5waGFzZSBhcyBDeWNsZVBoYXNlO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtbGFib3JdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRMYWJvciA9IGJ0bi5kYXRhc2V0LmxhYm9yIGFzIFVuZW1wbG95bWVudFR5cGU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3VibWl0LXF1YXJ0ZXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVN1Ym1pdFF1YXJ0ZXIoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3VtbWFyeVN0YWdlSHRtbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IHEgPSB0aGlzLmN1cnJlbnRRdWFydGVyO1xuICAgIGNvbnN0IGFjYyA9IHRoaXMubGFzdFF1YXJ0ZXJBY2N1cmFjeTtcbiAgICBjb25zdCBpc1dhcm4gPSBhY2MgPCA1MDtcbiAgICBjb25zdCBncmFkZUxhYmVsID0gYWNjID49IDkwID8gJ0hPTk9SUyBBVURJVCcgOiBhY2MgPj0gODAgPyAnQ0VSVElGSUVEJyA6IGFjYyA+PSA1MCA/ICdQQVNTRUQnIDogJ0FVRElUIFdBUk5JTkcnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjZW50ZXItbW9kYWwtd3JhcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktdG9wXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjJweDtcIj4ke2VzY2FwZUh0bWwocS5sYWJlbCl9IFF1YXJ0ZXJseSBSZXBvcnQ8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktZ3JhZGUgJHtpc1dhcm4gPyAnd2FybicgOiAnJ31cIj4ke2dyYWRlTGFiZWx9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJidXJlYXUtZW1ibGVtXCIgc3R5bGU9XCJ3aWR0aDo1NHB4O2hlaWdodDo1NHB4O1wiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2J1cmVhdV9lbWJsZW0ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cImxibFwiPkFjY3VyYWN5PC9kaXY+PGRpdiBjbGFzcz1cInZhbFwiPiR7YWNjfSU8L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwibGJsXCI+UmVhbCBHRFA8L2Rpdj48ZGl2IGNsYXNzPVwidmFsXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKVwiPiR7Zm9ybWF0QmlsbGlvbnMocS5yZWFsR2RwKX08L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwibGJsXCI+U3RyZWFrPC9kaXY+PGRpdiBjbGFzcz1cInZhbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpXCI+JHt0aGlzLnN0cmVha31RPC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cImxibFwiPlF1YXJ0ZXIgQm9udXM8L2Rpdj48ZGl2IGNsYXNzPVwidmFsXCI+KyR7dGhpcy5sYXN0UXVhcnRlclBvaW50c308L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW5vdGVzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ub3RlICR7dGhpcy5kZWZsYXRvckNvcnJlY3QgPyAnb2snIDogJ2Vycid9XCI+XG4gICAgICAgICAgICAgICR7dGhpcy5kZWZsYXRvckNvcnJlY3QgPyAnXHUyNzEzJyA6ICdcdTI3MTcnfSA8Yj5DUEkgRGVmbGF0aW9uOjwvYj4gTm9taW5hbCAke2Zvcm1hdEJpbGxpb25zKHEubm9taW5hbEdkcCl9IFx1MDBGNyBDUEkgJHtxLmNwaX0gXHUwMEQ3IDEwMCA9IFJlYWwgR0RQICR7Zm9ybWF0QmlsbGlvbnMocS5yZWFsR2RwKX0uXG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW5vdGUgJHt0aGlzLnBoYXNlQ29ycmVjdCA/ICdvaycgOiAnZXJyJ31cIj5cbiAgICAgICAgICAgICAgJHt0aGlzLnBoYXNlQ29ycmVjdCA/ICdcdTI3MTMnIDogJ1x1MjcxNyd9IDxiPkN5Y2xlIFBoYXNlICgke3EucGhhc2UudG9VcHBlckNhc2UoKX0pOjwvYj4gJHtlc2NhcGVIdG1sKHEucGhhc2VFeHBsYW5hdGlvbil9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW5vdGUgJHt0aGlzLmxhYm9yQ29ycmVjdCA/ICdvaycgOiAnZXJyJ31cIj5cbiAgICAgICAgICAgICAgJHt0aGlzLmxhYm9yQ29ycmVjdCA/ICdcdTI3MTMnIDogJ1x1MjcxNyd9IDxiPlVuZW1wbG95bWVudCAoJHtxLnVuZW1wbG95bWVudC50eXBlLnRvVXBwZXJDYXNlKCl9KTo8L2I+ICR7ZXNjYXBlSHRtbChxLnVuZW1wbG95bWVudC5leHBsYW5hdGlvbil9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIHRoaXMubmV3bHlVbmxvY2tlZEFzc2lzdFxuICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW5vdGUgdW5sb2NrXCI+XHUyNjA1IEFTU0lTVCBVTkxPQ0tFRDogJHtlc2NhcGVIdG1sKHRoaXMubmV3bHlVbmxvY2tlZEFzc2lzdCl9PC9kaXY+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGlzV2FyblxuICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW5vdGUgZXJyXCI+XHUyNkEwIEFjY3VyYWN5IGJlbG93IDUwJSBcdTIwMTQgMSBCdXJlYXUgSW50ZWdyaXR5IFNlYWwgbG9zdCAoJHt0aGlzLmxpdmVzfSByZW1haW5pbmcpLjwvZGl2PmBcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW5leHQtcXVhcnRlclwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgICAgIE5FWFQgUVVBUlRFUiAoJHtlc2NhcGVIdG1sKGdlbmVyYXRlUXVhcnRlcih0aGlzLnF1YXJ0ZXJJbmRleCArIDEsIHRoaXMuZ2V0QXNzaXN0cygpKS5sYWJlbCl9KSBcdTIxOTJcbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdW1tYXJ5U3RhZ2VFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1xdWFydGVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0UXVhcnRlcigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNlbnRlci1tb2RhbC13cmFwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS10b3BcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIiBzdHlsZT1cImNvbG9yOnZhcigtLWNvcmFsKTtcIj5CdXJlYXUgSW50ZWdyaXR5IEV4aGF1c3RlZDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ncmFkZSB3YXJuXCI+QVVESVQgU1VTUEVOREVEPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJidXJlYXUtZW1ibGVtXCIgc3R5bGU9XCJ3aWR0aDo1OHB4O2hlaWdodDo1OHB4O29wYWNpdHk6MC43NTtcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9idXJlYXVfZW1ibGVtLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiIHN0eWxlPVwidGV4dC1hbGlnbjpsZWZ0O1wiPlxuICAgICAgICAgICAgVG9vIG1hbnkgcXVhcnRlcmx5IHRlbGVtZXRyeSBkaXNjcmVwYW5jaWVzIHRyaWdnZXJlZCBhIEJ1cmVhdSByZWNhbGlicmF0aW9uLiBSZXZpZXcgeW91ciBtZXRyaWNzIGFuZCBsYXVuY2ggYSBmcmVzaCBhdWRpdCBjeWNsZS5cbiAgICAgICAgICA8L3A+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPjxkaXYgY2xhc3M9XCJsYmxcIj5GaW5hbCBTY29yZTwvZGl2PjxkaXYgY2xhc3M9XCJ2YWxcIj4ke3RoaXMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoJ2VuLVVTJyl9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cImxibFwiPkJlc3QgU2NvcmU8L2Rpdj48ZGl2IGNsYXNzPVwidmFsXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKVwiPiR7dGhpcy5zYXZlLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygnZW4tVVMnKX08L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwibGJsXCI+UXVhcnRlcnM8L2Rpdj48ZGl2IGNsYXNzPVwidmFsXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj4ke3RoaXMucXVhcnRlcnNDZXJ0aWZpZWRSdW59PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cImxibFwiPkJlc3QgU3RyZWFrPC9kaXY+PGRpdiBjbGFzcz1cInZhbFwiPiR7dGhpcy5zYXZlLmJlc3RTdHJlYWt9UTwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1yZXN0YXJ0LWF1ZGl0XCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIj5SRVNUQVJUIEFVRElUPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3RhcnQtYXVkaXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZSk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcCk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCB0aGlzLm9uUG9pbnRlclVwKTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuL2dhbWUvR2FtZUNvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgbG9hZGVkIGJlZm9yZSBDYW52YXMgMkQgcmVuZGVycyB0eXBvZ3JhcGh5XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBDb250aW51ZSB3aXRoIGZhbGxiYWNrIGZvbnRzIGlmIGZvbnQgbG9hZGluZyB0aHJvd3NcbiAgICB9XG4gIH1cblxuICBjb25zdCByb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpO1xuICBjb25zdCBiZ0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghcm9vdCB8fCAhYmdDYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2FwcCBvciAjYmctY2FudmFzIHJvb3QgZWxlbWVudHMnKTtcbiAgfVxuXG4gIGNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgR2FtZUNvbnRyb2xsZXIocm9vdCwgYmdDYW52YXMpO1xuICB3aW5kb3cuZ2FtZSA9IGNvbnRyb2xsZXIuY3JlYXRlSGFuZGxlKCk7XG4gIGF3YWl0IGNvbnRyb2xsZXIuaW5pdCgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gICAgdm9pZCBib290c3RyYXAoKTtcbiAgfSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3RzdHJhcCgpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNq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LFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxJQUNWO0FBQUEsRUFDRjtBQUVBLE1BQU0sYUFBZ0M7QUFBQSxJQUNwQztBQUFBLE1BQ0UsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLHFCQUF3QztBQUFBLElBQzVDO0FBQUEsTUFDRSxhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxJQUNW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

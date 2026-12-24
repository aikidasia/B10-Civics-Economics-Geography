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
  var StudioAudio = class {
    audio;
    bgmTimer = null;
    bgmStep = 0;
    isPlayingBgm = false;
    lastTickAt = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.22,
        sfxVolume: 0.45,
        muteStorageKey: "statistically_tied_muted"
      });
    }
    unlock() {
      this.audio.unlock();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.isPlayingBgm) {
        this.startBgm();
      }
      return muted;
    }
    startBgm() {
      this.audio.unlock();
      if (this.isPlayingBgm) return;
      this.isPlayingBgm = true;
      this.bgmStep = 0;
      const schedulePulse = () => {
        if (!this.isPlayingBgm) return;
        const ctx = this.audio.context;
        const dest = this.audio.bgmGain;
        if (ctx && dest && ctx.state === "running" && !this.audio.isMuted()) {
          this.playBgmStep(ctx, dest, this.bgmStep);
        }
        this.bgmStep = (this.bgmStep + 1) % 16;
      };
      schedulePulse();
      this.bgmTimer = window.setInterval(schedulePulse, 268);
    }
    stopBgm() {
      this.isPlayingBgm = false;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
    playBgmStep(ctx, dest, step) {
      const now = ctx.currentTime;
      const bassNotes = [73.42, 73.42, 73.42, 87.31, 65.41, 65.41, 98, 87.31];
      if (step % 2 === 0) {
        const freq = bassNotes[Math.floor(step / 2) % bassNotes.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(240, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.25);
      }
      const arpFreqs = [293.66, 349.23, 440, 523.25, 440, 349.23, 392, 329.63];
      if (step % 2 === 1) {
        const freq = arpFreqs[Math.floor(step / 2) % arpFreqs.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.18);
      }
      if (step % 4 === 2) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1760, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.018, now + 5e-3);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.045);
      }
    }
    playTick() {
      const nowMs = performance.now();
      if (nowMs - this.lastTickAt < 45) return;
      this.lastTickAt = nowMs;
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.04);
      });
    }
    playClick() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.065);
      });
    }
    playBreakingNews() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const notes = [587.33, 880, 587.33, 880];
        notes.forEach((freq, idx) => {
          const t = now + idx * 0.095;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(1600, t);
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.085);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(dest);
          osc.start(t);
          osc.stop(t + 0.09);
        });
      });
    }
    playDisputeAlert() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const freqs = [440, 554.37, 659.25];
        freqs.forEach((f, i) => {
          const t = now + i * 0.08;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t);
          osc.stop(t + 0.15);
        });
      });
    }
    playCountdownTick() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1046.5, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.06);
      });
    }
    playSuccess() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, idx) => {
          const t = now + idx * 0.06;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.36);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t);
          osc.stop(t + 0.38);
        });
      });
    }
    playError() {
      this.withSfx((ctx, dest) => {
        const now = ctx.currentTime;
        [185, 138.59].forEach((freq, idx) => {
          const t = now + idx * 0.12;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(700, t);
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(dest);
          osc.start(t);
          osc.stop(t + 0.24);
        });
      });
    }
    withSfx(fn) {
      this.audio.unlock();
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      fn(ctx, dest);
    }
    dispose() {
      this.stopBgm();
      this.audio.dispose();
    }
  };

  // src/canvasBg.ts
  var AnalyticsCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    pings = [];
    elapsed = 0;
    sampleSize = 400;
    isTitle = true;
    resizeHandler;
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.initPings();
      this.resize();
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
    }
    initPings() {
      this.pings = [];
      for (let i = 0; i < 42; i++) {
        const isVance = i % 2 === 0;
        this.pings.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 0.012,
          radius: 1.5 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          color: isVance ? "#22d3ee" : "#f59e0b"
        });
      }
    }
    setTelemetry(sampleSize, isTitle) {
      this.sampleSize = sampleSize;
      this.isTitle = isTitle;
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    render(dt) {
      const ctx = this.ctx;
      if (!ctx) return;
      this.elapsed += dt;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.28,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, "#13203b");
      grad.addColorStop(0.55, "#0b1120");
      grad.addColorStop(1, "#060a14");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const gridSize = 48;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = this.elapsed * 4 % gridSize; x < this.width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = 0; y < this.height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
      const curveAlpha = this.isTitle ? 0.32 : 0.1;
      this.drawBellWave(ctx, this.height * 0.58, "#22d3ee", curveAlpha, 0, 44);
      this.drawBellWave(ctx, this.height * 0.62, "#f59e0b", curveAlpha * 0.9, 1.8, 38);
      const activeCount = this.isTitle ? 36 : Math.min(this.pings.length, Math.max(10, Math.round(this.sampleSize / 2500 * this.pings.length)));
      for (let i = 0; i < activeCount; i++) {
        const p = this.pings[i];
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;
        const px = p.x * this.width;
        const py = p.y * this.height;
        const pulse = 0.45 + 0.55 * Math.sin(this.elapsed * 2.4 + p.phase);
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = (this.isTitle ? 0.35 : 0.2) * pulse;
        ctx.fill();
        if (i % 6 === 0) {
          ctx.beginPath();
          ctx.arc(px, py, p.radius + pulse * 10, 0, Math.PI * 2);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = (this.isTitle ? 0.14 : 0.07) * (1 - pulse * 0.5);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    drawBellWave(ctx, baseY, color, alpha, phaseOffset, amplitude) {
      ctx.save();
      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * this.width;
        const distFromCenter = (t - 0.5) * 3.4;
        const bell = Math.exp(-distFromCenter * distFromCenter);
        const wave = Math.sin(t * 10 + this.elapsed * 0.8 + phaseOffset) * 10 + Math.cos(t * 5 - this.elapsed * 0.5 + phaseOffset) * 6;
        const y = baseY - bell * amplitude * 1.6 + wave * 0.6;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.resizeHandler);
    }
  };

  // src/data.ts
  var CANDIDATES = {
    vance: {
      id: "vance",
      name: "Elena Vance",
      shortName: "VANCE",
      party: "Civic Unity",
      color: "#22d3ee",
      accentBg: "rgba(34, 211, 238, 0.14)"
    },
    thorne: {
      id: "thorne",
      name: "Marcus Thorne",
      shortName: "THORNE",
      party: "Reform Coalition",
      color: "#f59e0b",
      accentBg: "rgba(245, 158, 11, 0.14)"
    }
  };
  var INITIAL_BUDGET = 2200;
  var INITIAL_CREDIBILITY = 80;
  var MIN_SAMPLE_SIZE = 100;
  var MAX_SAMPLE_SIZE = 2500;
  var SAMPLE_STEP = 25;
  var ROUNDS = [
    {
      id: 1,
      dayLabel: "DAY 1 \xB7 5 DAYS OUT",
      regionName: "Northridge",
      regionCode: "NR",
      electoralWeight: 14,
      briefing: "Baseline poll in Northridge. Rural phone response is slightly lagging. Increase sample size n to shrink the Margin of Error and align stratum weights with Census targets.",
      stipend: 0,
      deadlineSec: 55,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.34,
          trueVanceShare: 0.63,
          phoneWeight: 0.35,
          phoneRespRate: 0.44,
          onlineRespRate: 0.62,
          noiseSeed: 0.35
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.42,
          trueVanceShare: 0.55,
          phoneWeight: 0.5,
          phoneRespRate: 0.48,
          onlineRespRate: 0.54,
          noiseSeed: 0.18
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.24,
          trueVanceShare: 0.41,
          phoneWeight: 0.75,
          phoneRespRate: 0.28,
          onlineRespRate: 0.34,
          noiseSeed: -0.25
        }
      }
    },
    {
      id: 2,
      dayLabel: "DAY 2 \xB7 4 DAYS OUT",
      regionName: "Metro Basin",
      regionCode: "MB",
      electoralWeight: 18,
      briefing: "Metro Basin looks tilted in raw online responses, but watch the weighted confidence intervals carefully before calling a winner.",
      stipend: 650,
      deadlineSec: 46,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.42,
          trueVanceShare: 0.59,
          phoneWeight: 0.3,
          phoneRespRate: 0.42,
          onlineRespRate: 0.72,
          noiseSeed: 0.42
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.36,
          trueVanceShare: 0.48,
          phoneWeight: 0.5,
          phoneRespRate: 0.44,
          onlineRespRate: 0.48,
          noiseSeed: -0.15
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.22,
          trueVanceShare: 0.35,
          phoneWeight: 0.75,
          phoneRespRate: 0.26,
          onlineRespRate: 0.28,
          noiseSeed: -0.3
        }
      },
      breakingNews: {
        triggerAfterSec: 11,
        tag: "COHORT SURGE",
        headline: "Online Panel Spike in Metro Basin",
        detail: "Urban digital response jumps +24%. Raw poll exaggerates Vance lead\u2014re-weight immediately.",
        effects: [
          { stratumId: "urban", onlineRespDelta: 0.24 },
          { stratumId: "rural", phoneRespDelta: -0.06 }
        ]
      }
    },
    {
      id: 3,
      dayLabel: "DAY 3 \xB7 3 DAYS OUT",
      regionName: "Heartland",
      regionCode: "HL",
      electoralWeight: 20,
      briefing: "Heartland is a rural-heavy battleground. Watch for silent rural counties dropping off incoming phone polls.",
      stipend: 700,
      deadlineSec: 45,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.24,
          trueVanceShare: 0.61,
          phoneWeight: 0.3,
          phoneRespRate: 0.48,
          onlineRespRate: 0.7,
          noiseSeed: 0.28
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.34,
          trueVanceShare: 0.46,
          phoneWeight: 0.5,
          phoneRespRate: 0.45,
          onlineRespRate: 0.5,
          noiseSeed: -0.22
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.42,
          trueVanceShare: 0.32,
          phoneWeight: 0.8,
          phoneRespRate: 0.34,
          onlineRespRate: 0.32,
          noiseSeed: -0.35
        }
      },
      breakingNews: {
        triggerAfterSec: 10,
        tag: "SILENT VOTERS",
        headline: "Rural County Phone Outage Across Heartland",
        detail: "Rural landline response collapses to 10%. Unweighted numbers flip completely\u2014boost rural weights!",
        effects: [
          { stratumId: "rural", phoneRespDelta: -0.24, onlineRespDelta: -0.14 }
        ]
      },
      dispute: {
        challenger: "vance",
        challengerTitle: "Vance Campaign Strategist \xB7 Live Desk",
        quote: '"Your unweighted raw tally shows us competitive in Heartland! Why are you artificially inflating rural counties?"',
        timeLimitSec: 14,
        options: [
          {
            id: "weighting",
            title: "Stratum Weighting Audit",
            metricLabel: "RURAL WEIGHT",
            metricValue: (s) => `${s.strata.rural.weightMultiplier.toFixed(2)}\xD7 (Raw ${s.strata.rural.rawSamplePct.toFixed(0)}% \u2192 ${s.strata.rural.weightedPct.toFixed(0)}%)`,
            explanation: "Rural counties dropped to a tiny fraction of raw calls due to the outage. Weighting restores their 42% Census share.",
            isCorrect: true
          },
          {
            id: "sample",
            title: "Sample Size Cap",
            metricLabel: "SAMPLE n",
            metricValue: (s) => `n = ${s.sampleSize} (\xB1${s.moe.toFixed(1)}%)`,
            explanation: "Increasing sample size shrinks random variance, but does not fix systematic rural non-response bias.",
            isCorrect: false
          },
          {
            id: "online",
            title: "Online Turnout Bonus",
            metricLabel: "ONLINE RESP",
            metricValue: (s) => `${s.avgOnlineRespPct.toFixed(0)}% avg`,
            explanation: "Online response rates alone do not justify overweighting urban digital panels over Census demographics.",
            isCorrect: false
          }
        ]
      }
    },
    {
      id: 4,
      dayLabel: "DAY 4 \xB7 2 DAYS OUT",
      regionName: "Coastline",
      regionCode: "CL",
      electoralWeight: 22,
      briefing: "Coastline is moving fast. Tiny samples show massive \xB19.8% noise\u2014invest budget in n to see if a true lead emerges.",
      stipend: 750,
      deadlineSec: 44,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.44,
          trueVanceShare: 0.62,
          phoneWeight: 0.3,
          phoneRespRate: 0.4,
          onlineRespRate: 0.64,
          noiseSeed: -0.55
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.38,
          trueVanceShare: 0.51,
          phoneWeight: 0.5,
          phoneRespRate: 0.46,
          onlineRespRate: 0.52,
          noiseSeed: -0.35
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.18,
          trueVanceShare: 0.38,
          phoneWeight: 0.7,
          phoneRespRate: 0.32,
          onlineRespRate: 0.36,
          noiseSeed: 0.25
        }
      },
      breakingNews: {
        triggerAfterSec: 12,
        tag: "LATE SHIFT",
        headline: "Youth Turnout Surge Along Coastline",
        detail: "Urban and Suburban voters shift +3.5% toward Vance. Expand n to confirm if the CIs separate!",
        effects: [
          { stratumId: "urban", trueVanceDelta: 0.035, onlineRespDelta: 0.12 },
          { stratumId: "suburban", trueVanceDelta: 0.03 }
        ]
      }
    },
    {
      id: 5,
      dayLabel: "DAY 5 \xB7 EVE OF ELECTION",
      regionName: "Timberlands",
      regionCode: "TL",
      electoralWeight: 16,
      briefing: "Last night\u2019s televised debate shook up Timberlands. Re-check weights and confidence intervals as live waves arrive.",
      stipend: 750,
      deadlineSec: 42,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.28,
          trueVanceShare: 0.57,
          phoneWeight: 0.35,
          phoneRespRate: 0.45,
          onlineRespRate: 0.68,
          noiseSeed: 0.38
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.4,
          trueVanceShare: 0.49,
          phoneWeight: 0.5,
          phoneRespRate: 0.42,
          onlineRespRate: 0.54,
          noiseSeed: 0.2
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.32,
          trueVanceShare: 0.37,
          phoneWeight: 0.75,
          phoneRespRate: 0.22,
          onlineRespRate: 0.26,
          noiseSeed: -0.2
        }
      },
      breakingNews: {
        triggerAfterSec: 10,
        tag: "DEBATE BOUNCE",
        headline: "Suburban Voters Swing After Final Debate",
        detail: "Suburban preference shifts -4.5% toward Thorne while Rural phone response dips further.",
        effects: [
          { stratumId: "suburban", trueVanceDelta: -0.045 },
          { stratumId: "rural", phoneRespDelta: -0.08 }
        ]
      },
      dispute: {
        challenger: "thorne",
        challengerTitle: "Thorne Campaign Chair \xB7 Live Desk",
        quote: '"Every pundit says we have momentum! Why does your studio still show uncertainty bars instead of a landslide?"',
        timeLimitSec: 14,
        options: [
          {
            id: "moe",
            title: "Margin of Error Breakdown",
            metricLabel: "95% MoE",
            metricValue: (s) => `\xB1${s.moe.toFixed(1)}% (n = ${s.sampleSize})`,
            explanation: "At 95% confidence, MoE \u2248 0.98 / \u221An defines the honest sampling uncertainty\u2014we never hide error bars for headlines.",
            isCorrect: true
          },
          {
            id: "rural_cut",
            title: "Drop Rural Respondents",
            metricLabel: "RURAL RESP",
            metricValue: (s) => `${s.strata.rural.effectiveRespPct.toFixed(0)}% rate`,
            explanation: "Dropping low-response strata worsens selection bias instead of fixing sampling uncertainty.",
            isCorrect: false
          },
          {
            id: "raw_only",
            title: "Publish Raw Unweighted Tally",
            metricLabel: "RAW VANCE",
            metricValue: (s) => `${s.rawVancePct.toFixed(1)}% raw`,
            explanation: "Raw tallies ignore demographic non-response and distort the true electorate.",
            isCorrect: false
          }
        ]
      }
    },
    {
      id: 6,
      dayLabel: "ELECTION NIGHT \xB7 FINAL POLL",
      regionName: "National Bellwether",
      regionCode: "US",
      electoralWeight: 30,
      briefing: "Election Night finale. The entire country is watching Meridian Civic Polling. Balance silent rural counties, deploy remaining budget for precision, and protect editorial integrity.",
      stipend: 850,
      deadlineSec: 45,
      strata: {
        urban: {
          id: "urban",
          label: "Urban",
          censusShare: 0.36,
          trueVanceShare: 0.61,
          phoneWeight: 0.3,
          phoneRespRate: 0.44,
          onlineRespRate: 0.74,
          noiseSeed: 0.3
        },
        suburban: {
          id: "suburban",
          label: "Suburban",
          censusShare: 0.38,
          trueVanceShare: 0.495,
          phoneWeight: 0.5,
          phoneRespRate: 0.44,
          onlineRespRate: 0.56,
          noiseSeed: -0.18
        },
        rural: {
          id: "rural",
          label: "Rural",
          censusShare: 0.26,
          trueVanceShare: 0.365,
          phoneWeight: 0.78,
          phoneRespRate: 0.24,
          onlineRespRate: 0.28,
          noiseSeed: -0.25
        }
      },
      breakingNews: {
        triggerAfterSec: 11,
        tag: "ELECTION ALERT",
        headline: "Silent Rural Counties Stop Answering Phones",
        detail: "Rural response plunges to 9% as urban digital surveys flood in. Re-calibrate weights before calling!",
        effects: [
          { stratumId: "rural", phoneRespDelta: -0.16, onlineRespDelta: -0.1 },
          { stratumId: "urban", onlineRespDelta: 0.14 }
        ]
      },
      dispute: {
        challenger: "vance",
        challengerTitle: "Election Night Broadcast Anchor \xB7 Live",
        quote: '"Elena Vance leads in the raw unweighted tally by over 4 points! Why didn\u2019t your desk immediately project her the winner?"',
        timeLimitSec: 14,
        options: [
          {
            id: "overlap_bias",
            title: "Non-Response Bias & CI Overlap",
            metricLabel: "WEIGHTED GAP",
            metricValue: (s) => `${Math.abs(s.weightedVancePct - s.weightedThornePct).toFixed(1)} pts vs \xB1${s.moe.toFixed(1)}% MoE`,
            explanation: "Correcting rural non-response closes the raw urban skew, leaving overlapping confidence intervals\u2014a true Statistical Tie.",
            isCorrect: true
          },
          {
            id: "small_n",
            title: "Ignore Confidence Intervals",
            metricLabel: "RAW LEAD",
            metricValue: (s) => `${(s.rawVancePct - s.rawThornePct).toFixed(1)} pts raw`,
            explanation: "Calling a race on raw unweighted leads inside the Margin of Error violates nonpartisan statistical standards.",
            isCorrect: false
          },
          {
            id: "budget",
            title: "Cutoff Before Rural Count",
            metricLabel: "RURAL RESP",
            metricValue: (s) => `${s.strata.rural.effectiveRespPct.toFixed(0)}% resp`,
            explanation: "Publishing without weighting silent rural counties guarantees a systematic polling miss.",
            isCorrect: false
          }
        ]
      }
    }
  ];
  var TUTORIAL_TIPS = [
    "1. Drag SAMPLE SIZE (n) to shrink the Margin of Error (MoE \u2248 98 / \u221An).",
    "2. Adjust STRATUM WEIGHTS so Weighted % matches the Census Target markers.",
    "3. If the cyan & amber Confidence Intervals overlap, flag STATISTICAL TIE!"
  ];

  // src/simulation.ts
  var STRATUM_IDS = ["urban", "suburban", "rural"];
  function computeSampleCost(sampleSize) {
    const extra = Math.max(0, sampleSize - MIN_SAMPLE_SIZE);
    return Math.round(extra / 100 * 55);
  }
  function maxAffordableSampleSize(budget) {
    const maxExtra = Math.floor(Math.max(0, budget) / 55 * 100);
    const rawMax = MIN_SAMPLE_SIZE + maxExtra;
    const stepped = Math.floor(rawMax / SAMPLE_STEP) * SAMPLE_STEP;
    return Math.max(MIN_SAMPLE_SIZE, Math.min(MAX_SAMPLE_SIZE, stepped));
  }
  function computeMoE(sampleSize) {
    return 0.98 / Math.sqrt(Math.max(1, sampleSize)) * 100;
  }
  function getEffectiveStrata(round, newsTriggered) {
    const result = {
      urban: { ...round.strata.urban },
      suburban: { ...round.strata.suburban },
      rural: { ...round.strata.rural }
    };
    if (newsTriggered && round.breakingNews) {
      for (const eff of round.breakingNews.effects) {
        const target = result[eff.stratumId];
        if (eff.phoneRespDelta !== void 0) {
          target.phoneRespRate = clamp(target.phoneRespRate + eff.phoneRespDelta, 0.06, 0.95);
        }
        if (eff.onlineRespDelta !== void 0) {
          target.onlineRespRate = clamp(target.onlineRespRate + eff.onlineRespDelta, 0.06, 0.95);
        }
        if (eff.trueVanceDelta !== void 0) {
          target.trueVanceShare = clamp(target.trueVanceShare + eff.trueVanceDelta, 0.15, 0.85);
        }
      }
    }
    return result;
  }
  function computePollSnapshot(round, sampleSize, weights, newsTriggered) {
    const effectiveStrata = getEffectiveStrata(round, newsTriggered);
    const moe = computeMoE(sampleSize);
    const sampleCost = computeSampleCost(sampleSize);
    const effResp = {
      urban: 0,
      suburban: 0,
      rural: 0
    };
    let rawMassTotal = 0;
    let avgPhone = 0;
    let avgOnline = 0;
    for (const id of STRATUM_IDS) {
      const s = effectiveStrata[id];
      const rate = s.phoneWeight * s.phoneRespRate + (1 - s.phoneWeight) * s.onlineRespRate;
      effResp[id] = rate;
      rawMassTotal += s.censusShare * rate;
      avgPhone += s.censusShare * s.phoneRespRate;
      avgOnline += s.censusShare * s.onlineRespRate;
    }
    const rawShare = {
      urban: 0,
      suburban: 0,
      rural: 0
    };
    let weightedMassTotal = 0;
    for (const id of STRATUM_IDS) {
      const s = effectiveStrata[id];
      rawShare[id] = s.censusShare * effResp[id] / Math.max(1e-4, rawMassTotal);
      weightedMassTotal += rawShare[id] * weights[id];
    }
    let rawVance = 0;
    let weightedVance = 0;
    let trueVance = 0;
    let l1Bias = 0;
    const strataMetrics = {};
    for (const id of STRATUM_IDS) {
      const s = effectiveStrata[id];
      const wShare = rawShare[id] * weights[id] / Math.max(1e-4, weightedMassTotal);
      const sampleNoise = s.noiseSeed * (0.42 / Math.sqrt(sampleSize));
      const observedVance = clamp(s.trueVanceShare + sampleNoise, 0.05, 0.95);
      rawVance += rawShare[id] * observedVance;
      weightedVance += wShare * observedVance;
      trueVance += s.censusShare * s.trueVanceShare;
      l1Bias += Math.abs(wShare - s.censusShare);
      const diffPp = (wShare - s.censusShare) * 100;
      const status = Math.abs(diffPp) <= 2.2 ? "balanced" : diffPp < 0 ? "under" : "over";
      strataMetrics[id] = {
        id,
        label: s.label,
        censusPct: s.censusShare * 100,
        rawSamplePct: rawShare[id] * 100,
        weightedPct: wShare * 100,
        weightMultiplier: weights[id],
        idealWeight: clamp(s.censusShare / Math.max(0.02, rawShare[id]), 0.3, 3.5),
        phoneRespPct: s.phoneRespRate * 100,
        onlineRespPct: s.onlineRespRate * 100,
        effectiveRespPct: effResp[id] * 100,
        status
      };
    }
    const rawVancePct = rawVance * 100;
    const rawThornePct = 100 - rawVancePct;
    const weightedVancePct = weightedVance * 100;
    const weightedThornePct = 100 - weightedVancePct;
    const trueVancePct = trueVance * 100;
    const trueThornePct = 100 - trueVancePct;
    const vLow = clamp(weightedVancePct - moe, 0, 100);
    const vHigh = clamp(weightedVancePct + moe, 0, 100);
    const tLow = clamp(weightedThornePct - moe, 0, 100);
    const tHigh = clamp(weightedThornePct + moe, 0, 100);
    const overlapLow = Math.max(vLow, tLow);
    const overlapHigh = Math.min(vHigh, tHigh);
    const ciOverlap = overlapHigh >= overlapLow - 1e-3;
    const biasPp = 0.5 * l1Bias * 100;
    const biasLevel = biasPp <= 2.2 ? "low" : biasPp <= 6 ? "moderate" : "severe";
    return {
      sampleSize,
      sampleCost,
      moe,
      rawVancePct,
      rawThornePct,
      weightedVancePct,
      weightedThornePct,
      trueVancePct,
      trueThornePct,
      vanceCI: [vLow, vHigh],
      thorneCI: [tLow, tHigh],
      ciOverlap,
      overlapRange: ciOverlap ? [overlapLow, overlapHigh] : null,
      biasPp,
      biasLevel,
      avgPhoneRespPct: avgPhone * 100,
      avgOnlineRespPct: avgOnline * 100,
      strata: strataMetrics
    };
  }
  function evaluateEditorialCall(call, snapshot, timeRemaining) {
    if (call === "timeout") {
      return {
        call: "timeout",
        grade: "timeout",
        headline: "MISSED MORNING DEADLINE",
        summary: "The broadcast went live before your desk filed a report. Networks ran with noisy unweighted figures.",
        credibilityDelta: -15,
        scoreDelta: 0,
        isAccurate: false,
        snapshot
      };
    }
    const trueLeader = snapshot.trueVancePct >= snapshot.trueThornePct ? "vance" : "thorne";
    const trueGap = Math.abs(snapshot.trueVancePct - snapshot.trueThornePct);
    const speedBonus = Math.min(60, Math.round(timeRemaining * 1.5));
    if (call !== "tie" && snapshot.ciOverlap) {
      return {
        call,
        grade: "violation",
        headline: "EDITORIAL VIOLATION: CALLED INSIDE MoE",
        summary: `The two 95% confidence intervals overlapped (\xB1${snapshot.moe.toFixed(1)}% MoE). Calling a winner inside the margin of error compromises nonpartisan standards.`,
        credibilityDelta: -20,
        scoreDelta: 0,
        isAccurate: false,
        snapshot
      };
    }
    if (call === "tie") {
      if (snapshot.ciOverlap) {
        if (snapshot.biasPp <= 2.8) {
          const isTrueClose = trueGap <= 4.5;
          return {
            call,
            grade: isTrueClose ? "gold" : "accurate",
            headline: isTrueClose ? "GOLD STANDARD: HONEST STATISTICAL TIE" : "ACCURATE CALL: STATISTICAL TIE",
            summary: isTrueClose ? `Well-calibrated weights (Bias ${snapshot.biasPp.toFixed(1)}pp) and honest reporting of overlapping \xB1${snapshot.moe.toFixed(1)}% intervals in a razor-close race.` : `Confidence intervals overlapped at n=${snapshot.sampleSize} (\xB1${snapshot.moe.toFixed(1)}%). You responsibly refused to over-call the data.`,
            credibilityDelta: isTrueClose ? 12 : 8,
            scoreDelta: (isTrueClose ? 280 : 190) + speedBonus,
            isAccurate: true,
            snapshot
          };
        }
        return {
          call,
          grade: "cautious",
          headline: "CAUTIOUS TIE \xB7 UNCALIBRATED WEIGHTS",
          summary: `You avoided calling inside the MoE, but demographic bias remained at ${snapshot.biasPp.toFixed(1)}pp. Align stratum weights closer to Census targets.`,
          credibilityDelta: 2,
          scoreDelta: 90,
          isAccurate: true,
          snapshot
        };
      }
      return {
        call,
        grade: "cautious",
        headline: "OVER-CAUTIOUS: SEPARATED INTERVALS",
        summary: `Your confidence intervals did not overlap (${snapshot.weightedVancePct.toFixed(1)}% vs ${snapshot.weightedThornePct.toFixed(1)}% at \xB1${snapshot.moe.toFixed(1)}%), so a projection was statistically justified.`,
        credibilityDelta: -4,
        scoreDelta: 60,
        isAccurate: false,
        snapshot
      };
    }
    if (call === trueLeader) {
      const lowBias = snapshot.biasPp <= 3;
      const estimateErr = Math.abs(snapshot.weightedVancePct - snapshot.trueVancePct);
      const isGold = lowBias && estimateErr <= 2;
      return {
        call,
        grade: isGold ? "gold" : "accurate",
        headline: isGold ? "PRECISION PROJECTION \xB7 GOLD ACCURACY" : "ACCURATE RACE PROJECTION",
        summary: `Clean CI separation at n=${snapshot.sampleSize} (\xB1${snapshot.moe.toFixed(1)}% MoE). Weighted estimate (${snapshot.weightedVancePct.toFixed(1)}%) landed within ${estimateErr.toFixed(1)} pts of true electorate (${snapshot.trueVancePct.toFixed(1)}%).`,
        credibilityDelta: isGold ? 15 : 10,
        scoreDelta: (isGold ? 340 : 250) + speedBonus,
        isAccurate: true,
        snapshot
      };
    }
    return {
      call,
      grade: "miscall",
      headline: "BIASED MIS-CALL \xB7 NON-RESPONSE SKEW",
      summary: `Uncorrected demographic bias (${snapshot.biasPp.toFixed(1)}pp) skewed your estimate to ${snapshot.weightedVancePct.toFixed(1)}% vs true ${snapshot.trueVancePct.toFixed(1)}%. Weight under-responding strata before projecting!`,
      credibilityDelta: -22,
      scoreDelta: 0,
      isAccurate: false,
      snapshot
    };
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // src/ui.ts
  var StudioUI = class {
    root;
    handlers;
    lastScreen = null;
    lastRoundId = -1;
    lastNewsState = false;
    lastDisputeResultKey = "";
    lastTutorialDismissed = false;
    // Cached DOM refs for smooth 60Hz updates without rebuilding input elements while dragging
    refs = {};
    constructor(root, handlers) {
      this.root = root;
      this.handlers = handlers;
    }
    render(state, forceRebuild = false) {
      const disputeKey = state.disputeResult ? `${state.disputeResult.won}:${state.disputeResult.message}` : "";
      const structureChanged = forceRebuild || state.screen !== this.lastScreen || state.round.id !== this.lastRoundId || state.newsTriggered !== this.lastNewsState || disputeKey !== this.lastDisputeResultKey || state.tutorialDismissed !== this.lastTutorialDismissed;
      if (structureChanged) {
        this.lastScreen = state.screen;
        this.lastRoundId = state.round.id;
        this.lastNewsState = state.newsTriggered;
        this.lastDisputeResultKey = disputeKey;
        this.lastTutorialDismissed = state.tutorialDismissed;
        this.buildScreen(state);
      }
      if (state.screen === "playing") {
        this.patchPlayingTelemetry(state);
      } else if (state.screen === "dispute") {
        this.patchDisputeTimer(state);
      }
    }
    buildScreen(state) {
      this.refs = {};
      if (state.screen === "title") {
        this.root.innerHTML = this.renderTitleHTML(state);
        this.root.querySelector('[data-action="start"]')?.addEventListener("click", () => {
          this.handlers.onStartGame();
        });
        this.root.querySelector('[data-action="mute"]')?.addEventListener("click", () => {
          this.handlers.onToggleMute();
        });
        return;
      }
      if (state.screen === "gameover") {
        this.root.innerHTML = this.renderGameOverHTML(state);
        this.root.querySelector('[data-action="restart"]')?.addEventListener("click", () => {
          this.handlers.onRestartGame();
        });
        return;
      }
      this.root.innerHTML = `
      <div class="studio-shell">
        ${this.renderTopBarHTML(state)}
        <main class="studio-grid">
          ${this.renderLeftPanelHTML(state)}
          ${this.renderCenterPanelHTML(state)}
          ${this.renderRightPanelHTML(state)}
        </main>
        ${state.screen === "dispute" && state.activeDispute ? this.renderDisputeModalHTML(state) : ""}
        ${state.screen === "feedback" && state.lastEvaluation ? this.renderFeedbackModalHTML(state) : ""}
      </div>
    `;
      this.bindPlayingEvents();
      this.cachePlayingRefs();
    }
    renderTitleHTML(state) {
      const hasRecord = state.savedRecords.gamesCompleted > 0;
      return `
      <div class="title-overlay">
        <div class="title-topbar">
          <div class="live-badge"><span class="live-dot"></span>MERIDIAN CIVIC POLLING INSTITUTE</div>
          <button class="icon-btn" data-action="mute" aria-label="Toggle audio">
            ${state.muted ? "AUDIO OFF" : "AUDIO ON"}
          </button>
        </div>

        <div class="title-card">
          <div class="title-kicker">NONPARTISAN ELECTION ANALYTICS LAB</div>
          <h1 class="title-heading">STATISTICALLY TIED</h1>
          <p class="title-subtitle">
            Calibrate stratified samples, neutralize non-response bias, and report honest 95% confidence intervals before morning broadcast deadlines.
          </p>

          <div class="title-pillars">
            <div class="pillar">
              <div class="pillar-num">MoE \u2248 98 / \u221An</div>
              <div class="pillar-desc">Expand sample size <strong>n</strong> to narrow error bars</div>
            </div>
            <div class="pillar">
              <div class="pillar-num">WEIGHT STRATA</div>
              <div class="pillar-desc">Correct silent rural &amp; online cohort skew</div>
            </div>
            <div class="pillar">
              <div class="pillar-num">HONEST CALLS</div>
              <div class="pillar-desc">Flag Statistical Ties when intervals overlap</div>
            </div>
          </div>

          <div class="title-actions">
            <button class="primary-cta" data-action="start">LAUNCH POLLING DESK</button>
            ${hasRecord ? `<div class="record-pill">BEST SCORE: <span>${state.savedRecords.bestScore}</span> \xB7 BEST ACCURACY: <span>${state.savedRecords.bestAccuracyPct}%</span></div>` : `<div class="record-pill">6 REGIONS \xB7 VANCE (CIVIC UNITY) vs THORNE (REFORM COALITION)</div>`}
          </div>
        </div>
      </div>
    `;
    }
    renderTopBarHTML(state) {
      const credColor = state.credibility >= 70 ? "#22d3ee" : state.credibility >= 45 ? "#f59e0b" : "#f43f5e";
      return `
      <header class="top-hud">
        <div class="hud-brand">
          <span class="live-dot"></span>
          <div class="hud-title-group">
            <span class="hud-brand-name">STATISTICALLY TIED</span>
            <span class="hud-day-badge">${state.round.dayLabel} \xB7 <strong>${state.round.regionName.toUpperCase()}</strong></span>
          </div>
        </div>

        <div class="hud-metrics">
          <div class="hud-stat">
            <span class="hud-label">CREDIBILITY</span>
            <div class="cred-wrap">
              <div class="cred-track">
                <div class="cred-fill" id="ref-cred-fill" style="width:${state.credibility}%;background:${credColor}"></div>
              </div>
              <span class="hud-val mono" id="ref-cred-val">${state.credibility}%</span>
            </div>
          </div>

          <div class="hud-stat">
            <span class="hud-label">BUDGET</span>
            <span class="hud-val mono accent-gold" id="ref-budget-val">$${state.budget.toLocaleString()}</span>
          </div>

          <div class="hud-stat">
            <span class="hud-label">SCORE</span>
            <span class="hud-val mono" id="ref-score-val">${state.score}</span>
          </div>

          <div class="hud-stat deadline-stat" id="ref-deadline-box">
            <span class="hud-label">DEADLINE</span>
            <span class="hud-val mono" id="ref-deadline-val">${Math.ceil(state.timeRemaining)}s</span>
          </div>

          <button class="icon-btn mute-btn" data-action="mute" aria-label="Toggle audio" id="ref-mute-btn">
            ${state.muted ? "MUTED" : "SOUND"}
          </button>
        </div>
      </header>
    `;
    }
    renderLeftPanelHTML(state) {
      const maxN = maxAffordableSampleSize(state.budget);
      const snap = state.snapshot;
      const dialsHTML = ROUNDS.map((r, idx) => {
        const rec = state.records.find((x) => x.roundId === r.id);
        const isActive = idx === state.roundIndex;
        let stroke = "#334155";
        let badge = r.regionCode;
        if (rec) {
          if (!rec.isAccurate) stroke = "#f43f5e";
          else if (rec.call === "vance") stroke = "#22d3ee";
          else if (rec.call === "thorne") stroke = "#f59e0b";
          else stroke = "#a78bfa";
        } else if (isActive) {
          stroke = "#38bdf8";
        }
        const dashOffset = rec ? 0 : isActive ? 28 : 88;
        return `
        <div class="region-dial ${isActive ? "active" : ""} ${rec ? "done" : ""}" title="${r.regionName}">
          <svg viewBox="0 0 40 40" class="dial-svg">
            <circle cx="20" cy="20" r="15" class="dial-bg" />
            <circle cx="20" cy="20" r="15" class="dial-ring" style="stroke:${stroke};stroke-dashoffset:${dashOffset}" />
          </svg>
          <span class="dial-code mono">${badge}</span>
        </div>
      `;
      }).join("");
      const presets = [100, 400, 900, 1600, 2500];
      return `
      <section class="panel panel-left">
        <div class="panel-header">
          <span class="panel-title">REGION DIALS</span>
          <span class="panel-sub mono">${state.roundIndex + 1}/${ROUNDS.length}</span>
        </div>
        <div class="dials-row">${dialsHTML}</div>
        <p class="region-briefing">${state.round.briefing}</p>

        <div class="divider"></div>

        <div class="panel-header">
          <span class="panel-title">SAMPLE SIZE (n)</span>
          <span class="panel-sub mono accent-cyan" id="ref-n-readout">n = ${snap.sampleSize}</span>
        </div>

        <div class="moe-kpi-row">
          <div class="kpi-box">
            <span class="kpi-label">95% MoE</span>
            <span class="kpi-value mono" id="ref-moe-val">\xB1${snap.moe.toFixed(1)}%</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">WAVE COST</span>
            <span class="kpi-value mono accent-gold" id="ref-cost-val">$${snap.sampleCost}</span>
          </div>
        </div>

        <div class="slider-wrap">
          <input
            type="range"
            id="ref-n-slider"
            class="studio-slider cyan-slider"
            min="${MIN_SAMPLE_SIZE}"
            max="${MAX_SAMPLE_SIZE}"
            step="${SAMPLE_STEP}"
            value="${snap.sampleSize}"
            aria-label="Sample size n"
          />
          <div class="slider-ticks mono">
            <span>100 (\xB19.8%)</span>
            <span>900 (\xB13.3%)</span>
            <span>2500 (\xB12.0%)</span>
          </div>
        </div>

        <div class="preset-row">
          ${presets.map(
        (n) => `
            <button
              class="preset-chip mono ${snap.sampleSize === n ? "active" : ""}"
              data-preset-n="${n}"
              ${n > maxN ? "disabled" : ""}
            >${n}</button>
          `
      ).join("")}
        </div>

        <div class="divider"></div>

        <div class="panel-header">
          <span class="panel-title">COHORT RESPONSE RATES</span>
          <span class="panel-sub mono">PHONE vs ONLINE</span>
        </div>
        <div class="channel-bars">
          <div class="channel-row">
            <div class="channel-meta">
              <span>Phone Landline/Cell</span>
              <span class="mono" id="ref-phone-resp">${snap.avgPhoneRespPct.toFixed(0)}%</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill phone-fill" id="ref-phone-bar" style="width:${snap.avgPhoneRespPct}%"></div>
            </div>
          </div>
          <div class="channel-row">
            <div class="channel-meta">
              <span>Online Digital Panel</span>
              <span class="mono" id="ref-online-resp">${snap.avgOnlineRespPct.toFixed(0)}%</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill online-fill" id="ref-online-bar" style="width:${snap.avgOnlineRespPct}%"></div>
            </div>
          </div>
        </div>
      </section>
    `;
    }
    renderCenterPanelHTML(state) {
      const snap = state.snapshot;
      const showNews = state.newsTriggered && state.round.breakingNews;
      const showTutorial = state.round.id === 1 && !state.tutorialDismissed;
      return `
      <section class="panel panel-center">
        ${showNews && state.round.breakingNews ? `
          <div class="breaking-banner">
            <span class="breaking-tag">${state.round.breakingNews.tag}</span>
            <div class="breaking-text">
              <strong>${state.round.breakingNews.headline}</strong> \u2014 ${state.round.breakingNews.detail}
            </div>
          </div>
        ` : ""}

        ${showTutorial ? `
          <div class="tutorial-banner">
            <div class="tutorial-body">
              <div class="tutorial-title">QUICK-START LAB GUIDE</div>
              <div class="tutorial-steps">
                ${TUTORIAL_TIPS.map((t) => `<span>${t}</span>`).join("")}
              </div>
            </div>
            <button class="dismiss-btn" data-action="dismiss-tutorial">GOT IT</button>
          </div>
        ` : ""}

        <div class="panel-header">
          <span class="panel-title">95% CONFIDENCE INTERVAL ARENA</span>
          <span class="ci-status-pill mono ${snap.ciOverlap ? "overlap" : "separated"}" id="ref-ci-pill">
            ${snap.ciOverlap ? "INTERVALS OVERLAP" : "INTERVALS SEPARATED"}
          </span>
        </div>

        <div class="ci-arena">
          <div class="ci-scale mono">
            <span>30%</span>
            <span>40%</span>
            <span class="scale-mid">50%</span>
            <span>60%</span>
            <span>70%</span>
          </div>

          <div class="ci-chart-area">
            <div class="ci-midline"></div>
            <div class="ci-overlap-band" id="ref-overlap-band"></div>

            <!-- Candidate A: Elena Vance -->
            <div class="ci-candidate-row">
              <div class="ci-cand-header">
                <div class="cand-ident">
                  <span class="cand-swatch" style="background:${CANDIDATES.vance.color}"></span>
                  <span class="cand-name">${CANDIDATES.vance.name}</span>
                  <span class="cand-party">${CANDIDATES.vance.party}</span>
                </div>
                <div class="cand-numbers mono">
                  <span class="cand-pct accent-cyan" id="ref-vance-pct">${snap.weightedVancePct.toFixed(1)}%</span>
                  <span class="cand-range" id="ref-vance-range">[${snap.vanceCI[0].toFixed(1)}% \u2013 ${snap.vanceCI[1].toFixed(1)}%]</span>
                </div>
              </div>
              <div class="ci-track">
                <div class="ci-raw-marker vance-raw" id="ref-vance-raw" title="Raw Unweighted Estimate"></div>
                <div class="ci-bar vance-bar" id="ref-vance-bar">
                  <span class="ci-cap left"></span>
                  <span class="ci-dot"></span>
                  <span class="ci-cap right"></span>
                </div>
              </div>
            </div>

            <!-- Candidate B: Marcus Thorne -->
            <div class="ci-candidate-row">
              <div class="ci-cand-header">
                <div class="cand-ident">
                  <span class="cand-swatch" style="background:${CANDIDATES.thorne.color}"></span>
                  <span class="cand-name">${CANDIDATES.thorne.name}</span>
                  <span class="cand-party">${CANDIDATES.thorne.party}</span>
                </div>
                <div class="cand-numbers mono">
                  <span class="cand-pct accent-gold" id="ref-thorne-pct">${snap.weightedThornePct.toFixed(1)}%</span>
                  <span class="cand-range" id="ref-thorne-range">[${snap.thorneCI[0].toFixed(1)}% \u2013 ${snap.thorneCI[1].toFixed(1)}%]</span>
                </div>
              </div>
              <div class="ci-track">
                <div class="ci-raw-marker thorne-raw" id="ref-thorne-raw" title="Raw Unweighted Estimate"></div>
                <div class="ci-bar thorne-bar" id="ref-thorne-bar">
                  <span class="ci-cap left"></span>
                  <span class="ci-dot"></span>
                  <span class="ci-cap right"></span>
                </div>
              </div>
            </div>
          </div>

          <div class="ci-legend">
            <span><i class="legend-diamond"></i> Raw Unweighted</span>
            <span><i class="legend-bar"></i> Weighted 95% CI (\xB1MoE)</span>
            <span class="mono" id="ref-raw-vs-weighted">
              RAW: ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%
            </span>
          </div>
        </div>

        <div class="editorial-desk">
          <div class="desk-label">EDITORIAL CALL \xB7 LOCK &amp; PUBLISH BEFORE DEADLINE</div>
          <div class="call-buttons">
            <button class="call-btn call-vance" data-call="vance">
              <span class="call-key mono">1</span>
              <span class="call-main">CALL: VANCE</span>
              <span class="call-sub">Civic Unity</span>
            </button>
            <button class="call-btn call-tie" data-call="tie">
              <span class="call-key mono">2</span>
              <span class="call-main">STATISTICAL TIE</span>
              <span class="call-sub">Overlapping CIs</span>
            </button>
            <button class="call-btn call-thorne" data-call="thorne">
              <span class="call-key mono">3</span>
              <span class="call-main">CALL: THORNE</span>
              <span class="call-sub">Reform Coalition</span>
            </button>
          </div>
        </div>
      </section>
    `;
    }
    renderRightPanelHTML(state) {
      const snap = state.snapshot;
      const strataHTML = STRATUM_IDS.map((id) => {
        const m = snap.strata[id];
        return `
        <div class="stratum-card" id="ref-stratum-card-${id}">
          <div class="stratum-top">
            <div class="stratum-title-wrap">
              <span class="stratum-name">${m.label}</span>
              <span class="stratum-status ${m.status}" id="ref-st-status-${id}">
                ${m.status === "balanced" ? "BALANCED" : m.status === "under" ? "UNDER-WEIGHTED" : "OVER-WEIGHTED"}
              </span>
            </div>
            <span class="stratum-mult mono" id="ref-st-mult-${id}">${m.weightMultiplier.toFixed(2)}\xD7</span>
          </div>

          <div class="stratum-numbers mono">
            <span>Census: <strong>${m.censusPct.toFixed(0)}%</strong></span>
            <span>Raw: <strong id="ref-st-raw-${id}">${m.rawSamplePct.toFixed(0)}%</strong></span>
            <span>Weighted: <strong class="accent-cyan" id="ref-st-w-${id}">${m.weightedPct.toFixed(1)}%</strong></span>
          </div>

          <div class="gauge-track">
            <div class="gauge-raw" id="ref-st-rawbar-${id}" style="width:${Math.min(100, m.rawSamplePct * 1.4)}%"></div>
            <div class="gauge-weighted" id="ref-st-wbar-${id}" style="width:${Math.min(100, m.weightedPct * 1.4)}%"></div>
            <div class="gauge-target-pin" style="left:${Math.min(96, m.censusPct * 1.4)}%" title="Census Target ${m.censusPct.toFixed(0)}%"></div>
          </div>

          <input
            type="range"
            class="studio-slider weight-slider"
            data-stratum="${id}"
            id="ref-st-slider-${id}"
            min="0.30"
            max="3.50"
            step="0.05"
            value="${m.weightMultiplier.toFixed(2)}"
            aria-label="${m.label} weight multiplier"
          />

          <div class="stratum-resp mono">
            <span>Phone: <strong id="ref-st-phone-${id}">${m.phoneRespPct.toFixed(0)}%</strong></span>
            <span>Online: <strong id="ref-st-online-${id}">${m.onlineRespPct.toFixed(0)}%</strong></span>
          </div>
        </div>
      `;
      }).join("");
      return `
      <section class="panel panel-right">
        <div class="panel-header">
          <span class="panel-title">DEMOGRAPHIC WEIGHTING</span>
          <button class="reset-btn mono" data-action="reset-weights">RESET 1.0\xD7</button>
        </div>

        <div class="bias-banner ${snap.biasLevel}" id="ref-bias-banner">
          <span class="bias-label">NON-RESPONSE BIAS</span>
          <span class="bias-value mono" id="ref-bias-val">${snap.biasPp.toFixed(1)} pp \xB7 ${snap.biasLevel.toUpperCase()}</span>
        </div>

        <div class="strata-list">${strataHTML}</div>
      </section>
    `;
    }
    renderDisputeModalHTML(state) {
      const dispute = state.activeDispute;
      if (!dispute) return "";
      const snap = state.snapshot;
      const accent = dispute.challenger === "vance" ? CANDIDATES.vance.color : CANDIDATES.thorne.color;
      if (state.disputeResult) {
        return `
        <div class="modal-backdrop">
          <div class="modal-card dispute-card">
            <div class="modal-kicker ${state.disputeResult.won ? "good" : "bad"}">
              ${state.disputeResult.won ? "LIVE FACT-CHECK VERIFIED \xB7 +10 CREDIBILITY" : "FACT-CHECK MISSED \xB7 -8 CREDIBILITY"}
            </div>
            <p class="dispute-result-msg">${state.disputeResult.message}</p>
            <button class="primary-cta" data-action="next-round">VIEW ROUND REPORT</button>
          </div>
        </div>
      `;
      }
      return `
      <div class="modal-backdrop">
        <div class="modal-card dispute-card">
          <div class="dispute-header">
            <span class="breaking-tag">LIVE CANDIDATE DISPUTE</span>
            <span class="dispute-timer mono" id="ref-dispute-timer">${Math.ceil(state.disputeTimeRemaining)}s</span>
          </div>
          <div class="dispute-speaker" style="color:${accent}">${dispute.challengerTitle}</div>
          <blockquote class="dispute-quote">${dispute.quote}</blockquote>
          <div class="dispute-prompt">Select the methodology evidence that defends your studio\u2019s report:</div>
          <div class="dispute-options">
            ${dispute.options.map(
        (opt) => `
              <button class="dispute-opt-btn" data-dispute-opt="${opt.id}">
                <div class="opt-top">
                  <span class="opt-title">${opt.title}</span>
                  <span class="opt-badge mono">${opt.metricLabel}</span>
                </div>
                <div class="opt-value mono">${opt.metricValue(snap)}</div>
              </button>
            `
      ).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderFeedbackModalHTML(state) {
      const ev = state.lastEvaluation;
      if (!ev) return "";
      const snap = ev.snapshot;
      const isGood = ev.isAccurate;
      const isLastRound = state.roundIndex >= ROUNDS.length - 1;
      const credSign = ev.credibilityDelta >= 0 ? "+" : "";
      return `
      <div class="modal-backdrop">
        <div class="modal-card feedback-card">
          <div class="modal-kicker ${isGood ? "good" : "bad"}">${ev.headline}</div>
          <p class="feedback-summary">${ev.summary}</p>

          <div class="feedback-compare">
            <div class="compare-col">
              <div class="compare-label">YOUR WEIGHTED ESTIMATE</div>
              <div class="compare-vals mono">
                <span class="accent-cyan">Vance ${snap.weightedVancePct.toFixed(1)}%</span>
                <span class="accent-gold">Thorne ${snap.weightedThornePct.toFixed(1)}%</span>
              </div>
              <div class="compare-sub mono">n = ${snap.sampleSize} \xB7 MoE \xB1${snap.moe.toFixed(1)}% \xB7 Bias ${snap.biasPp.toFixed(1)}pp</div>
            </div>
            <div class="compare-col">
              <div class="compare-label">TRUE ELECTORATE RESULT</div>
              <div class="compare-vals mono">
                <span class="accent-cyan">Vance ${snap.trueVancePct.toFixed(1)}%</span>
                <span class="accent-gold">Thorne ${snap.trueThornePct.toFixed(1)}%</span>
              </div>
              <div class="compare-sub mono">Raw Unweighted was ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%</div>
            </div>
          </div>

          <div class="feedback-deltas mono">
            <span class="${ev.credibilityDelta >= 0 ? "good" : "bad"}">CREDIBILITY ${credSign}${ev.credibilityDelta}%</span>
            <span class="accent-gold">SCORE +${ev.scoreDelta}</span>
          </div>

          <button class="primary-cta" data-action="next-round">
            ${isLastRound ? "VIEW ELECTION NIGHT SUMMARY" : `ADVANCE TO ${ROUNDS[state.roundIndex + 1].regionName.toUpperCase()}`}
          </button>
        </div>
      </div>
    `;
    }
    renderGameOverHTML(state) {
      const total = state.records.length;
      const accurate = state.records.filter((r) => r.isAccurate).length;
      const accPct = total > 0 ? Math.round(accurate / total * 100) : 0;
      let letter = "C";
      if (accPct >= 95 && state.credibility >= 85) letter = "A+";
      else if (accPct >= 80 && state.credibility >= 70) letter = "A";
      else if (accPct >= 65 && state.credibility >= 55) letter = "B";
      else if (accPct < 45 || state.credibility < 35) letter = "D";
      return `
      <div class="summary-overlay">
        <div class="summary-card">
          <div class="title-kicker">ELECTION NIGHT FINAL AUDIT</div>
          <div class="summary-hero">
            <div class="grade-badge">${letter}</div>
            <div class="summary-hero-stats">
              <h2 class="summary-title">EDITORIAL ACCURACY REPORT</h2>
              <div class="summary-kpis mono">
                <div><span>SCORE</span><strong>${state.score}</strong></div>
                <div><span>ACCURATE CALLS</span><strong>${accurate}/${total} (${accPct}%)</strong></div>
                <div><span>CREDIBILITY</span><strong>${state.credibility}%</strong></div>
                <div><span>BEST SCORE</span><strong class="accent-gold">${state.savedRecords.bestScore}</strong></div>
              </div>
            </div>
          </div>

          <div class="summary-table">
            ${state.records.map(
        (r) => `
              <div class="summary-row">
                <span class="row-region">${r.regionName}</span>
                <span class="row-call mono">${r.call === "tie" ? "STATISTICAL TIE" : r.call === "timeout" ? "MISSED" : `CALL: ${r.call.toUpperCase()}`}</span>
                <span class="row-est mono">Est ${r.weightedVancePct.toFixed(1)}% vs True ${r.trueVancePct.toFixed(1)}%</span>
                <span class="row-badge ${r.isAccurate ? "good" : "bad"} mono">${r.isAccurate ? "VERIFIED" : "MISS"}</span>
              </div>
            `
      ).join("")}
          </div>

          <button class="primary-cta" data-action="restart">PLAY AGAIN</button>
        </div>
      </div>
    `;
    }
    bindPlayingEvents() {
      this.root.querySelector('[data-action="mute"]')?.addEventListener("click", () => {
        this.handlers.onToggleMute();
      });
      this.root.querySelector('[data-action="reset-weights"]')?.addEventListener("click", () => {
        this.handlers.onResetWeights();
      });
      this.root.querySelector('[data-action="dismiss-tutorial"]')?.addEventListener("click", () => {
        this.handlers.onDismissTutorial();
      });
      this.root.querySelector('[data-action="next-round"]')?.addEventListener("click", () => {
        this.handlers.onNextRound();
      });
      const nSlider = this.root.querySelector("#ref-n-slider");
      nSlider?.addEventListener("input", () => {
        this.handlers.onSampleSizeChange(Number(nSlider.value));
      });
      this.root.querySelectorAll("[data-preset-n]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number(btn.dataset.presetN);
          if (Number.isFinite(val)) this.handlers.onSampleSizeChange(val);
        });
      });
      this.root.querySelectorAll("[data-stratum]").forEach((input) => {
        input.addEventListener("input", () => {
          const id = input.dataset.stratum;
          this.handlers.onWeightChange(id, Number(input.value));
        });
      });
      this.root.querySelectorAll("[data-call]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const call = btn.dataset.call;
          this.handlers.onMakeCall(call);
        });
      });
      this.root.querySelectorAll("[data-dispute-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const optId = btn.dataset.disputeOpt;
          if (optId) this.handlers.onDisputeChoice(optId);
        });
      });
    }
    cachePlayingRefs() {
      const ids = [
        "ref-cred-fill",
        "ref-cred-val",
        "ref-budget-val",
        "ref-score-val",
        "ref-deadline-box",
        "ref-deadline-val",
        "ref-mute-btn",
        "ref-n-readout",
        "ref-moe-val",
        "ref-cost-val",
        "ref-n-slider",
        "ref-phone-resp",
        "ref-phone-bar",
        "ref-online-resp",
        "ref-online-bar",
        "ref-ci-pill",
        "ref-overlap-band",
        "ref-vance-pct",
        "ref-vance-range",
        "ref-vance-raw",
        "ref-vance-bar",
        "ref-thorne-pct",
        "ref-thorne-range",
        "ref-thorne-raw",
        "ref-thorne-bar",
        "ref-raw-vs-weighted",
        "ref-bias-banner",
        "ref-bias-val"
      ];
      for (const id of ids) {
        this.refs[id] = this.root.querySelector(`#${id}`);
      }
      for (const s of STRATUM_IDS) {
        for (const prefix of [
          "ref-st-status-",
          "ref-st-mult-",
          "ref-st-raw-",
          "ref-st-w-",
          "ref-st-rawbar-",
          "ref-st-wbar-",
          "ref-st-slider-",
          "ref-st-phone-",
          "ref-st-online-"
        ]) {
          const key = `${prefix}${s}`;
          this.refs[key] = this.root.querySelector(`#${key}`);
        }
      }
    }
    patchPlayingTelemetry(state) {
      const snap = state.snapshot;
      const maxN = maxAffordableSampleSize(state.budget);
      const credFill = this.refs["ref-cred-fill"];
      if (credFill) {
        credFill.style.width = `${state.credibility}%`;
        credFill.style.background = state.credibility >= 70 ? "#22d3ee" : state.credibility >= 45 ? "#f59e0b" : "#f43f5e";
      }
      this.setText("ref-cred-val", `${state.credibility}%`);
      this.setText("ref-budget-val", `$${state.budget.toLocaleString()}`);
      this.setText("ref-score-val", `${state.score}`);
      this.setText("ref-deadline-val", `${Math.ceil(state.timeRemaining)}s`);
      this.setText("ref-mute-btn", state.muted ? "MUTED" : "SOUND");
      const deadlineBox = this.refs["ref-deadline-box"];
      if (deadlineBox) {
        deadlineBox.classList.toggle("urgent", state.timeRemaining <= 10);
      }
      this.setText("ref-n-readout", `n = ${snap.sampleSize}`);
      this.setText("ref-moe-val", `\xB1${snap.moe.toFixed(1)}%`);
      this.setText("ref-cost-val", `$${snap.sampleCost}`);
      const nSlider = this.refs["ref-n-slider"];
      if (nSlider && Number(nSlider.value) !== snap.sampleSize) {
        nSlider.value = String(snap.sampleSize);
      }
      this.root.querySelectorAll("[data-preset-n]").forEach((btn) => {
        const n = Number(btn.dataset.presetN);
        btn.classList.toggle("active", n === snap.sampleSize);
        btn.disabled = n > maxN;
      });
      this.setText("ref-phone-resp", `${snap.avgPhoneRespPct.toFixed(0)}%`);
      this.setText("ref-online-resp", `${snap.avgOnlineRespPct.toFixed(0)}%`);
      const phoneBar = this.refs["ref-phone-bar"];
      if (phoneBar) phoneBar.style.width = `${snap.avgPhoneRespPct}%`;
      const onlineBar = this.refs["ref-online-bar"];
      if (onlineBar) onlineBar.style.width = `${snap.avgOnlineRespPct}%`;
      const toAxisPct = (v) => Math.max(0, Math.min(100, (v - 30) / 40 * 100));
      const pill = this.refs["ref-ci-pill"];
      if (pill) {
        pill.textContent = snap.ciOverlap ? "INTERVALS OVERLAP" : "INTERVALS SEPARATED";
        pill.className = `ci-status-pill mono ${snap.ciOverlap ? "overlap" : "separated"}`;
      }
      this.setText("ref-vance-pct", `${snap.weightedVancePct.toFixed(1)}%`);
      this.setText("ref-vance-range", `[${snap.vanceCI[0].toFixed(1)}% \u2013 ${snap.vanceCI[1].toFixed(1)}%]`);
      this.setText("ref-thorne-pct", `${snap.weightedThornePct.toFixed(1)}%`);
      this.setText("ref-thorne-range", `[${snap.thorneCI[0].toFixed(1)}% \u2013 ${snap.thorneCI[1].toFixed(1)}%]`);
      this.setText(
        "ref-raw-vs-weighted",
        `RAW: ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%`
      );
      const vBar = this.refs["ref-vance-bar"];
      if (vBar) {
        const left = toAxisPct(snap.vanceCI[0]);
        const right = toAxisPct(snap.vanceCI[1]);
        vBar.style.left = `${left}%`;
        vBar.style.width = `${Math.max(1.5, right - left)}%`;
      }
      const tBar = this.refs["ref-thorne-bar"];
      if (tBar) {
        const left = toAxisPct(snap.thorneCI[0]);
        const right = toAxisPct(snap.thorneCI[1]);
        tBar.style.left = `${left}%`;
        tBar.style.width = `${Math.max(1.5, right - left)}%`;
      }
      const vRaw = this.refs["ref-vance-raw"];
      if (vRaw) vRaw.style.left = `${toAxisPct(snap.rawVancePct)}%`;
      const tRaw = this.refs["ref-thorne-raw"];
      if (tRaw) tRaw.style.left = `${toAxisPct(snap.rawThornePct)}%`;
      const overlapBand = this.refs["ref-overlap-band"];
      if (overlapBand) {
        if (snap.ciOverlap && snap.overlapRange) {
          const left = toAxisPct(snap.overlapRange[0]);
          const right = toAxisPct(snap.overlapRange[1]);
          overlapBand.style.display = "block";
          overlapBand.style.left = `${left}%`;
          overlapBand.style.width = `${Math.max(0.8, right - left)}%`;
        } else {
          overlapBand.style.display = "none";
        }
      }
      const biasBanner = this.refs["ref-bias-banner"];
      if (biasBanner) biasBanner.className = `bias-banner ${snap.biasLevel}`;
      this.setText("ref-bias-val", `${snap.biasPp.toFixed(1)} pp \xB7 ${snap.biasLevel.toUpperCase()}`);
      for (const id of STRATUM_IDS) {
        const m = snap.strata[id];
        const statusEl = this.refs[`ref-st-status-${id}`];
        if (statusEl) {
          statusEl.className = `stratum-status ${m.status}`;
          statusEl.textContent = m.status === "balanced" ? "BALANCED" : m.status === "under" ? "UNDER-WEIGHTED" : "OVER-WEIGHTED";
        }
        this.setText(`ref-st-mult-${id}`, `${m.weightMultiplier.toFixed(2)}\xD7`);
        this.setText(`ref-st-raw-${id}`, `${m.rawSamplePct.toFixed(0)}%`);
        this.setText(`ref-st-w-${id}`, `${m.weightedPct.toFixed(1)}%`);
        this.setText(`ref-st-phone-${id}`, `${m.phoneRespPct.toFixed(0)}%`);
        this.setText(`ref-st-online-${id}`, `${m.onlineRespPct.toFixed(0)}%`);
        const rawBar = this.refs[`ref-st-rawbar-${id}`];
        if (rawBar) rawBar.style.width = `${Math.min(100, m.rawSamplePct * 1.4)}%`;
        const wBar = this.refs[`ref-st-wbar-${id}`];
        if (wBar) wBar.style.width = `${Math.min(100, m.weightedPct * 1.4)}%`;
        const slider = this.refs[`ref-st-slider-${id}`];
        if (slider && Math.abs(Number(slider.value) - m.weightMultiplier) > 1e-3) {
          slider.value = m.weightMultiplier.toFixed(2);
        }
      }
    }
    patchDisputeTimer(state) {
      const el = this.root.querySelector("#ref-dispute-timer");
      if (el) {
        el.textContent = `${Math.ceil(state.disputeTimeRemaining)}s`;
      }
    }
    setText(refKey, text) {
      const el = this.refs[refKey];
      if (el && el.textContent !== text) {
        el.textContent = text;
      }
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    bestScore: 0,
    bestAccuracyPct: 0,
    gamesCompleted: 0
  };
  var StatisticallyTiedGame = class {
    audio;
    bgCanvas;
    ui;
    screen = "title";
    roundIndex = 0;
    credibility = INITIAL_CREDIBILITY;
    budget = INITIAL_BUDGET;
    score = 0;
    sampleSize = 400;
    weights = { urban: 1, suburban: 1, rural: 1 };
    timeRemaining = ROUNDS[0].deadlineSec;
    roundElapsed = 0;
    newsTriggered = false;
    tutorialDismissed = false;
    records = [];
    lastEvaluation = null;
    activeDispute = null;
    disputeTimeRemaining = 0;
    disputeResult = null;
    savedRecords = { ...DEFAULT_RECORDS };
    paused = false;
    rafId = 0;
    lastFrameTime = 0;
    lastCountdownSec = 11;
    constructor() {
      const canvas = document.getElementById("bg-canvas");
      const root = document.getElementById("app");
      this.audio = new StudioAudio();
      this.bgCanvas = new AnalyticsCanvas(canvas);
      this.ui = new StudioUI(root, {
        onStartGame: () => this.startNewRun(),
        onRestartGame: () => this.startNewRun(),
        onSampleSizeChange: (n) => this.setSampleSize(n),
        onWeightChange: (id, val) => this.setWeight(id, val),
        onResetWeights: () => this.resetWeights(),
        onMakeCall: (call) => this.submitCall(call),
        onDisputeChoice: (optId) => this.resolveDispute(optId),
        onNextRound: () => this.advanceAfterModal(),
        onToggleMute: () => this.toggleMute(),
        onDismissTutorial: () => {
          this.audio.playClick();
          this.tutorialDismissed = true;
          this.syncUI();
        }
      });
      this.registerWindowHandle();
      this.bindKeyboard();
      this.hydrateRecords();
      this.syncUI(true);
      this.startLoop();
    }
    async hydrateRecords() {
      try {
        const loaded = await loadState("polling_records_v1", DEFAULT_RECORDS);
        if (loaded && typeof loaded === "object") {
          this.savedRecords = {
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            bestAccuracyPct: Number.isFinite(loaded.bestAccuracyPct) ? loaded.bestAccuracyPct : 0,
            gamesCompleted: Number.isFinite(loaded.gamesCompleted) ? loaded.gamesCompleted : 0
          };
          if (this.screen === "title" || this.screen === "gameover") {
            this.syncUI(true);
          }
        }
      } catch {
      }
    }
    persistRecords() {
      const total = this.records.length;
      const accurate = this.records.filter((r) => r.isAccurate).length;
      const accPct = total > 0 ? Math.round(accurate / total * 100) : 0;
      this.savedRecords = {
        bestScore: Math.max(this.savedRecords.bestScore, this.score),
        bestAccuracyPct: Math.max(this.savedRecords.bestAccuracyPct, accPct),
        gamesCompleted: this.savedRecords.gamesCompleted + 1
      };
      saveState("polling_records_v1", this.savedRecords).catch(() => {
      });
    }
    startNewRun() {
      this.audio.unlock();
      this.audio.playClick();
      this.audio.startBgm();
      this.roundIndex = 0;
      this.credibility = INITIAL_CREDIBILITY;
      this.budget = INITIAL_BUDGET;
      this.score = 0;
      this.records = [];
      this.tutorialDismissed = false;
      this.loadRound(0);
    }
    loadRound(index) {
      this.roundIndex = index;
      const round = ROUNDS[index];
      if (index > 0) {
        this.budget += round.stipend;
      }
      const maxN = maxAffordableSampleSize(this.budget);
      this.sampleSize = Math.min(200, maxN);
      this.weights = { urban: 1, suburban: 1, rural: 1 };
      this.timeRemaining = round.deadlineSec;
      this.roundElapsed = 0;
      this.newsTriggered = false;
      this.lastEvaluation = null;
      this.activeDispute = null;
      this.disputeResult = null;
      this.lastCountdownSec = 11;
      this.screen = "playing";
      this.syncUI(true);
    }
    setSampleSize(n) {
      if (this.screen !== "playing") return;
      const maxN = maxAffordableSampleSize(this.budget);
      const clamped = Math.max(MIN_SAMPLE_SIZE, Math.min(maxN, Math.round(n / 25) * 25));
      if (clamped !== this.sampleSize) {
        this.sampleSize = clamped;
        this.audio.playTick();
        this.syncUI();
      }
    }
    setWeight(stratumId, val) {
      if (this.screen !== "playing") return;
      const clamped = Math.max(0.3, Math.min(3.5, Math.round(val * 20) / 20));
      if (Math.abs(clamped - this.weights[stratumId]) > 1e-3) {
        this.weights[stratumId] = clamped;
        this.audio.playTick();
        this.syncUI();
      }
    }
    resetWeights() {
      if (this.screen !== "playing") return;
      this.audio.playClick();
      this.weights = { urban: 1, suburban: 1, rural: 1 };
      this.syncUI();
    }
    submitCall(call) {
      if (this.screen !== "playing") return;
      const round = ROUNDS[this.roundIndex];
      const snap = this.currentSnapshot();
      if (call !== "timeout") {
        this.budget = Math.max(0, this.budget - snap.sampleCost);
      }
      const evaluation = evaluateEditorialCall(call, snap, this.timeRemaining);
      this.lastEvaluation = evaluation;
      this.credibility = Math.max(0, Math.min(100, this.credibility + evaluation.credibilityDelta));
      this.score = Math.max(0, this.score + evaluation.scoreDelta);
      this.records.push({
        roundId: round.id,
        regionName: round.regionName,
        call,
        grade: evaluation.grade,
        isAccurate: evaluation.isAccurate,
        sampleSize: snap.sampleSize,
        moe: snap.moe,
        weightedVancePct: snap.weightedVancePct,
        trueVancePct: snap.trueVancePct
      });
      if (evaluation.isAccurate) {
        this.audio.playSuccess();
      } else {
        this.audio.playError();
      }
      if (round.dispute && call !== "timeout") {
        this.activeDispute = round.dispute;
        this.disputeTimeRemaining = round.dispute.timeLimitSec;
        this.disputeResult = null;
        this.screen = "dispute";
        this.audio.playDisputeAlert();
      } else {
        this.screen = "feedback";
      }
      this.syncUI(true);
    }
    resolveDispute(optionId) {
      if (this.screen !== "dispute" || !this.activeDispute || this.disputeResult) return;
      const opt = this.activeDispute.options.find((o) => o.id === optionId);
      if (!opt) return;
      if (opt.isCorrect) {
        this.credibility = Math.min(100, this.credibility + 10);
        this.score += 150;
        this.audio.playSuccess();
        this.disputeResult = { won: true, message: opt.explanation };
      } else {
        this.credibility = Math.max(0, this.credibility - 8);
        this.audio.playError();
        this.disputeResult = { won: false, message: opt.explanation };
      }
      const lastRec = this.records[this.records.length - 1];
      if (lastRec) lastRec.disputeWon = opt.isCorrect;
      this.syncUI(true);
    }
    advanceAfterModal() {
      this.audio.playClick();
      if (this.screen === "dispute") {
        this.screen = "feedback";
        this.syncUI(true);
        return;
      }
      if (this.screen === "feedback") {
        if (this.roundIndex >= ROUNDS.length - 1 || this.credibility <= 0) {
          this.screen = "gameover";
          this.persistRecords();
          this.syncUI(true);
        } else {
          this.loadRound(this.roundIndex + 1);
        }
      }
    }
    toggleMute() {
      this.audio.toggleMute();
      this.syncUI();
    }
    currentSnapshot() {
      return computePollSnapshot(
        ROUNDS[this.roundIndex],
        this.sampleSize,
        this.weights,
        this.newsTriggered
      );
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.bgCanvas.setTelemetry(this.sampleSize, this.screen === "title");
      this.bgCanvas.render(dt);
      if (this.screen === "playing") {
        const round = ROUNDS[this.roundIndex];
        this.roundElapsed += dt;
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (!this.newsTriggered && round.breakingNews && this.roundElapsed >= round.breakingNews.triggerAfterSec) {
          this.newsTriggered = true;
          this.audio.playBreakingNews();
          this.syncUI(true);
          return;
        }
        const ceilSec = Math.ceil(this.timeRemaining);
        if (ceilSec <= 10 && ceilSec > 0 && ceilSec < this.lastCountdownSec) {
          this.lastCountdownSec = ceilSec;
          this.audio.playCountdownTick();
        }
        if (this.timeRemaining <= 0) {
          this.submitCall("timeout");
          return;
        }
        this.syncUI();
      } else if (this.screen === "dispute" && !this.disputeResult) {
        this.disputeTimeRemaining = Math.max(0, this.disputeTimeRemaining - dt);
        if (this.disputeTimeRemaining <= 0) {
          this.credibility = Math.max(0, this.credibility - 8);
          this.audio.playError();
          this.disputeResult = {
            won: false,
            message: "Live segment ended before a methodology rebuttal was aired."
          };
          this.syncUI(true);
        } else {
          this.syncUI();
        }
      }
    }
    syncUI(forceRebuild = false) {
      const snap = this.currentSnapshot();
      const viewState = {
        screen: this.screen,
        roundIndex: this.roundIndex,
        round: ROUNDS[this.roundIndex],
        credibility: this.credibility,
        budget: this.budget,
        score: this.score,
        timeRemaining: this.timeRemaining,
        snapshot: snap,
        weights: { ...this.weights },
        newsTriggered: this.newsTriggered,
        tutorialDismissed: this.tutorialDismissed,
        muted: this.audio.isMuted(),
        records: this.records,
        lastEvaluation: this.lastEvaluation,
        activeDispute: this.activeDispute,
        disputeTimeRemaining: this.disputeTimeRemaining,
        disputeResult: this.disputeResult,
        savedRecords: this.savedRecords
      };
      this.ui.render(viewState, forceRebuild);
      this.updateWindowGameState(snap);
    }
    buildHandleState(snap) {
      const normalizedScreen = this.screen === "title" ? "title" : this.screen === "gameover" ? "gameover" : "playing";
      return {
        screen: normalizedScreen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.credibility / 25)),
        credibility: this.credibility,
        budget: this.budget,
        roundIndex: this.roundIndex,
        totalRounds: ROUNDS.length,
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        sampleSize: snap.sampleSize,
        moe: Number(snap.moe.toFixed(2)),
        ciOverlap: snap.ciOverlap,
        biasPp: Number(snap.biasPp.toFixed(2)),
        breakingNewsActive: this.newsTriggered,
        player: {
          credibility: this.credibility,
          budget: this.budget,
          accurateCalls: this.records.filter((r) => r.isAccurate).length
        }
      };
    }
    updateWindowGameState(snap) {
      if (window.game) {
        window.game.state = this.buildHandleState(snap);
      }
    }
    registerWindowHandle() {
      const snap = this.currentSnapshot();
      window.game = {
        state: this.buildHandleState(snap),
        sim: (seconds) => {
          const total = Math.max(0, Number(seconds) || 0);
          const step = 1 / 30;
          let rem = total;
          while (rem > 0) {
            const dt = Math.min(step, rem);
            this.stepSimulation(dt);
            rem -= dt;
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        }
      };
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.toggleMute();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewRun();
          return;
        }
        if (this.screen === "playing") {
          if (e.key === "1") this.submitCall("vance");
          else if (e.key === "2") this.submitCall("tie");
          else if (e.key === "3") this.submitCall("thorne");
        } else if ((this.screen === "feedback" || this.screen === "dispute" && this.disputeResult) && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.advanceAfterModal();
        } else if (this.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewRun();
        }
      });
    }
    startLoop() {
      this.lastFrameTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.1, Math.max(0, (now - this.lastFrameTime) / 1e3));
        this.lastFrameTime = now;
        this.stepSimulation(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new StatisticallyTiedGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzQmcudHMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9BdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21UaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RlcCA9IDA7XG4gIHByaXZhdGUgaXNQbGF5aW5nQmdtID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tBdCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yMixcbiAgICAgIHNmeFZvbHVtZTogMC40NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc3RhdGlzdGljYWxseV90aWVkX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmlzUGxheWluZ0JnbSkge1xuICAgICAgdGhpcy5zdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBzdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmlzUGxheWluZ0JnbSkgcmV0dXJuO1xuICAgIHRoaXMuaXNQbGF5aW5nQmdtID0gdHJ1ZTtcbiAgICB0aGlzLmJnbVN0ZXAgPSAwO1xuXG4gICAgLy8gU3VidGxlLCB0ZW5zZSBlbGVjdGlvbi1uaWdodCBhbmFseXRpY3MgcHVsc2UgKDExMiBCUE0gZWlnaHRoLW5vdGUgZ3JpZCA9IH4yNjhtcylcbiAgICBjb25zdCBzY2hlZHVsZVB1bHNlID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzUGxheWluZ0JnbSkgcmV0dXJuO1xuICAgICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uYmdtR2FpbjtcbiAgICAgIGlmIChjdHggJiYgZGVzdCAmJiBjdHguc3RhdGUgPT09ICdydW5uaW5nJyAmJiAhdGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgICAgdGhpcy5wbGF5QmdtU3RlcChjdHgsIGRlc3QsIHRoaXMuYmdtU3RlcCk7XG4gICAgICB9XG4gICAgICB0aGlzLmJnbVN0ZXAgPSAodGhpcy5iZ21TdGVwICsgMSkgJSAxNjtcbiAgICB9O1xuXG4gICAgc2NoZWR1bGVQdWxzZSgpO1xuICAgIHRoaXMuYmdtVGltZXIgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoc2NoZWR1bGVQdWxzZSwgMjY4KTtcbiAgfVxuXG4gIHN0b3BCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5pc1BsYXlpbmdCZ20gPSBmYWxzZTtcbiAgICBpZiAodGhpcy5iZ21UaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFySW50ZXJ2YWwodGhpcy5iZ21UaW1lcik7XG4gICAgICB0aGlzLmJnbVRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlCZ21TdGVwKGN0eDogQXVkaW9Db250ZXh0LCBkZXN0OiBHYWluTm9kZSwgc3RlcDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIERlZXAgYnJvYWRjYXN0IGJhc3Mgb3N0aW5hdG8gKEQgbWlub3IgLyBGIC8gQyAvIEcgcHJvZ3Jlc3Npb24gZmVlbClcbiAgICBjb25zdCBiYXNzTm90ZXMgPSBbNzMuNDIsIDczLjQyLCA3My40MiwgODcuMzEsIDY1LjQxLCA2NS40MSwgOTguMCwgODcuMzFdO1xuICAgIGlmIChzdGVwICUgMiA9PT0gMCkge1xuICAgICAgY29uc3QgZnJlcSA9IGJhc3NOb3Rlc1tNYXRoLmZsb29yKHN0ZXAgLyAyKSAlIGJhc3NOb3Rlcy5sZW5ndGhdO1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI0LCBub3cgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI0KTtcbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4yNSk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgYW5hbHl0aWNzIHRlbGVtZXRyeSBhcnBlZ2dpbyBwaW5nc1xuICAgIGNvbnN0IGFycEZyZXFzID0gWzI5My42NiwgMzQ5LjIzLCA0NDAuMCwgNTIzLjI1LCA0NDAuMCwgMzQ5LjIzLCAzOTIuMCwgMzI5LjYzXTtcbiAgICBpZiAoc3RlcCAlIDIgPT09IDEpIHtcbiAgICAgIGNvbnN0IGZyZXEgPSBhcnBGcmVxc1tNYXRoLmZsb29yKHN0ZXAgLyAyKSAlIGFycEZyZXFzLmxlbmd0aF07XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjA2NSwgbm93ICsgMC4wMSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4xOCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGhpLWhhdCAvIGRhdGEgY2xvY2sgdGljayBvbiBvZmZiZWF0c1xuICAgIGlmIChzdGVwICUgNCA9PT0gMikge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc3F1YXJlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTc2MCwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjAxOCwgbm93ICsgMC4wMDUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMDQ1KTtcbiAgICB9XG4gIH1cblxuICBwbGF5VGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBub3dNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3dNcyAtIHRoaXMubGFzdFRpY2tBdCA8IDQ1KSByZXR1cm47XG4gICAgdGhpcy5sYXN0VGlja0F0ID0gbm93TXM7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QpID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoODgwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDUyMCwgbm93ICsgMC4wMyk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNCk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QpID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTIwLCBub3cgKyAwLjA1KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMDY1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlCcmVha2luZ05ld3MoKTogdm9pZCB7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QpID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgIGNvbnN0IG5vdGVzID0gWzU4Ny4zMywgODgwLjAsIDU4Ny4zMywgODgwLjBdO1xuICAgICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA5NTtcbiAgICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNjAwLCB0KTtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIHQgKyAwLjAxKTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjA4NSk7XG4gICAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgICAgb3NjLnN0b3AodCArIDAuMDkpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5RGlzcHV0ZUFsZXJ0KCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0KSA9PiB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICBjb25zdCBmcmVxcyA9IFs0NDAsIDU1NC4zNywgNjU5LjI1XTtcbiAgICAgIGZyZXFzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA4O1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xOCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xNCk7XG4gICAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgICAgb3NjLnN0b3AodCArIDAuMTUpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5Q291bnRkb3duVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCkgPT4ge1xuICAgICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDEwNDYuNSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDU1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjA2KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlTdWNjZXNzKCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0KSA9PiB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICBjb25zdCBjaG9yZCA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgICAgY2hvcmQuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA2O1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCB0ICsgMC4wMTUpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzYpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjM4KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0KSA9PiB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICBbMTg1LCAxMzguNTldLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4xMjtcbiAgICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg3MDAsIHQpO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjIyKTtcbiAgICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgICBvc2Muc3RvcCh0ICsgMC4yNCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgd2l0aFNmeChmbjogKGN0eDogQXVkaW9Db250ZXh0LCBkZXN0OiBHYWluTm9kZSkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gICAgZm4oY3R4LCBkZXN0KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdG9wQmdtKCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgRGF0YVBpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBBbmFseXRpY3NDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQgfCBudWxsO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBwaW5nczogRGF0YVBpbmdbXSA9IFtdO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNhbXBsZVNpemUgPSA0MDA7XG4gIHByaXZhdGUgaXNUaXRsZSA9IHRydWU7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICB0aGlzLmluaXRQaW5ncygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBpbmdzKCk6IHZvaWQge1xuICAgIHRoaXMucGluZ3MgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIGNvbnN0IGlzVmFuY2UgPSBpICUgMiA9PT0gMDtcbiAgICAgIHRoaXMucGluZ3MucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAxMixcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDEyLFxuICAgICAgICByYWRpdXM6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGNvbG9yOiBpc1ZhbmNlID8gJyMyMmQzZWUnIDogJyNmNTllMGInLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc2V0VGVsZW1ldHJ5KHNhbXBsZVNpemU6IG51bWJlciwgaXNUaXRsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2FtcGxlU2l6ZSA9IHNhbXBsZVNpemU7XG4gICAgdGhpcy5pc1RpdGxlID0gaXNUaXRsZTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudD8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgTWF0aC5mbG9vcihyZWN0Py53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjQwLCBNYXRoLmZsb29yKHJlY3Q/LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICByZW5kZXIoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGlmICghY3R4KSByZXR1cm47XG5cbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIERlZXAgbmF2eS9zbGF0ZSBicm9hZGNhc3QgYmFja2Ryb3BcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC4yOCxcbiAgICAgIDQwLFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43OFxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxMzIwM2InKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzBiMTEyMCcpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDYwYTE0Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIENyaXNwIHRhY3RpY2FsIGNvb3JkaW5hdGUgZ3JpZFxuICAgIGNvbnN0IGdyaWRTaXplID0gNDg7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4wNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh0aGlzLmVsYXBzZWQgKiA0KSAlIGdyaWRTaXplOyB4IDwgdGhpcy53aWR0aDsgeCArPSBncmlkU2l6ZSkge1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IGdyaWRTaXplKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoLCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQW5pbWF0ZWQgdGVsZW1ldHJ5IGN1cnZlcyAoc3Ryb25nZXIgb24gdGl0bGUgc2NyZWVuLCBzdWJ0bGUgZHVyaW5nIHBsYXkpXG4gICAgY29uc3QgY3VydmVBbHBoYSA9IHRoaXMuaXNUaXRsZSA/IDAuMzIgOiAwLjE7XG4gICAgdGhpcy5kcmF3QmVsbFdhdmUoY3R4LCB0aGlzLmhlaWdodCAqIDAuNTgsICcjMjJkM2VlJywgY3VydmVBbHBoYSwgMC4wLCA0NCk7XG4gICAgdGhpcy5kcmF3QmVsbFdhdmUoY3R4LCB0aGlzLmhlaWdodCAqIDAuNjIsICcjZjU5ZTBiJywgY3VydmVBbHBoYSAqIDAuOSwgMS44LCAzOCk7XG5cbiAgICAvLyBTYW1wbGluZyBwaW5ncyBcdTIwMTQgbW9yZSBhY3RpdmUgbm9kZXMgYXMgc2FtcGxlIHNpemUgbiBncm93c1xuICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gdGhpcy5pc1RpdGxlXG4gICAgICA/IDM2XG4gICAgICA6IE1hdGgubWluKHRoaXMucGluZ3MubGVuZ3RoLCBNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCgodGhpcy5zYW1wbGVTaXplIC8gMjUwMCkgKiB0aGlzLnBpbmdzLmxlbmd0aCkpKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYWN0aXZlQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGluZ3NbaV07XG4gICAgICBwLnggPSAocC54ICsgcC52eCAqIGR0ICsgMSkgJSAxO1xuICAgICAgcC55ID0gKHAueSArIHAudnkgKiBkdCArIDEpICUgMTtcbiAgICAgIGNvbnN0IHB4ID0gcC54ICogdGhpcy53aWR0aDtcbiAgICAgIGNvbnN0IHB5ID0gcC55ICogdGhpcy5oZWlnaHQ7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNDUgKyAwLjU1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi40ICsgcC5waGFzZSk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCBwLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAodGhpcy5pc1RpdGxlID8gMC4zNSA6IDAuMikgKiBwdWxzZTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFN1YnRsZSByYWRhciByaW5nIG9uIHNlbGVjdCBub2Rlc1xuICAgICAgaWYgKGkgJSA2ID09PSAwKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHAucmFkaXVzICsgcHVsc2UgKiAxMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAodGhpcy5pc1RpdGxlID8gMC4xNCA6IDAuMDcpICogKDEgLSBwdWxzZSAqIDAuNSk7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVsbFdhdmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgYmFzZVk6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGFscGhhOiBudW1iZXIsXG4gICAgcGhhc2VPZmZzZXQ6IG51bWJlcixcbiAgICBhbXBsaXR1ZGU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzdGVwcyA9IDY0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCB4ID0gdCAqIHRoaXMud2lkdGg7XG4gICAgICBjb25zdCBkaXN0RnJvbUNlbnRlciA9ICh0IC0gMC41KSAqIDMuNDtcbiAgICAgIGNvbnN0IGJlbGwgPSBNYXRoLmV4cCgtZGlzdEZyb21DZW50ZXIgKiBkaXN0RnJvbUNlbnRlcik7XG4gICAgICBjb25zdCB3YXZlID1cbiAgICAgICAgTWF0aC5zaW4odCAqIDEwICsgdGhpcy5lbGFwc2VkICogMC44ICsgcGhhc2VPZmZzZXQpICogMTAgK1xuICAgICAgICBNYXRoLmNvcyh0ICogNSAtIHRoaXMuZWxhcHNlZCAqIDAuNSArIHBoYXNlT2Zmc2V0KSAqIDY7XG4gICAgICBjb25zdCB5ID0gYmFzZVkgLSBiZWxsICogYW1wbGl0dWRlICogMS42ICsgd2F2ZSAqIDAuNjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FuZGlkYXRlSW5mbywgUm91bmRDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENBTkRJREFURVM6IFJlY29yZDwndmFuY2UnIHwgJ3Rob3JuZScsIENhbmRpZGF0ZUluZm8+ID0ge1xuICB2YW5jZToge1xuICAgIGlkOiAndmFuY2UnLFxuICAgIG5hbWU6ICdFbGVuYSBWYW5jZScsXG4gICAgc2hvcnROYW1lOiAnVkFOQ0UnLFxuICAgIHBhcnR5OiAnQ2l2aWMgVW5pdHknLFxuICAgIGNvbG9yOiAnIzIyZDNlZScsXG4gICAgYWNjZW50Qmc6ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xNCknLFxuICB9LFxuICB0aG9ybmU6IHtcbiAgICBpZDogJ3Rob3JuZScsXG4gICAgbmFtZTogJ01hcmN1cyBUaG9ybmUnLFxuICAgIHNob3J0TmFtZTogJ1RIT1JORScsXG4gICAgcGFydHk6ICdSZWZvcm0gQ29hbGl0aW9uJyxcbiAgICBjb2xvcjogJyNmNTllMGInLFxuICAgIGFjY2VudEJnOiAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMTQpJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBJTklUSUFMX0JVREdFVCA9IDIyMDA7XG5leHBvcnQgY29uc3QgSU5JVElBTF9DUkVESUJJTElUWSA9IDgwO1xuZXhwb3J0IGNvbnN0IE1JTl9TQU1QTEVfU0laRSA9IDEwMDtcbmV4cG9ydCBjb25zdCBNQVhfU0FNUExFX1NJWkUgPSAyNTAwO1xuZXhwb3J0IGNvbnN0IFNBTVBMRV9TVEVQID0gMjU7XG5cbmV4cG9ydCBjb25zdCBST1VORFM6IFJvdW5kQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBkYXlMYWJlbDogJ0RBWSAxIFx1MDBCNyA1IERBWVMgT1VUJyxcbiAgICByZWdpb25OYW1lOiAnTm9ydGhyaWRnZScsXG4gICAgcmVnaW9uQ29kZTogJ05SJyxcbiAgICBlbGVjdG9yYWxXZWlnaHQ6IDE0LFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Jhc2VsaW5lIHBvbGwgaW4gTm9ydGhyaWRnZS4gUnVyYWwgcGhvbmUgcmVzcG9uc2UgaXMgc2xpZ2h0bHkgbGFnZ2luZy4gSW5jcmVhc2Ugc2FtcGxlIHNpemUgbiB0byBzaHJpbmsgdGhlIE1hcmdpbiBvZiBFcnJvciBhbmQgYWxpZ24gc3RyYXR1bSB3ZWlnaHRzIHdpdGggQ2Vuc3VzIHRhcmdldHMuJyxcbiAgICBzdGlwZW5kOiAwLFxuICAgIGRlYWRsaW5lU2VjOiA1NSxcbiAgICBzdHJhdGE6IHtcbiAgICAgIHVyYmFuOiB7XG4gICAgICAgIGlkOiAndXJiYW4nLFxuICAgICAgICBsYWJlbDogJ1VyYmFuJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuMzQsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjYzLFxuICAgICAgICBwaG9uZVdlaWdodDogMC4zNSxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40NCxcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNjIsXG4gICAgICAgIG5vaXNlU2VlZDogMC4zNSxcbiAgICAgIH0sXG4gICAgICBzdWJ1cmJhbjoge1xuICAgICAgICBpZDogJ3N1YnVyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdTdWJ1cmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjQyLFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC41NSxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuNSxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40OCxcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNTQsXG4gICAgICAgIG5vaXNlU2VlZDogMC4xOCxcbiAgICAgIH0sXG4gICAgICBydXJhbDoge1xuICAgICAgICBpZDogJ3J1cmFsJyxcbiAgICAgICAgbGFiZWw6ICdSdXJhbCcsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjI0LFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC40MSxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuNzUsXG4gICAgICAgIHBob25lUmVzcFJhdGU6IDAuMjgsXG4gICAgICAgIG9ubGluZVJlc3BSYXRlOiAwLjM0LFxuICAgICAgICBub2lzZVNlZWQ6IC0wLjI1LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgZGF5TGFiZWw6ICdEQVkgMiBcdTAwQjcgNCBEQVlTIE9VVCcsXG4gICAgcmVnaW9uTmFtZTogJ01ldHJvIEJhc2luJyxcbiAgICByZWdpb25Db2RlOiAnTUInLFxuICAgIGVsZWN0b3JhbFdlaWdodDogMTgsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnTWV0cm8gQmFzaW4gbG9va3MgdGlsdGVkIGluIHJhdyBvbmxpbmUgcmVzcG9uc2VzLCBidXQgd2F0Y2ggdGhlIHdlaWdodGVkIGNvbmZpZGVuY2UgaW50ZXJ2YWxzIGNhcmVmdWxseSBiZWZvcmUgY2FsbGluZyBhIHdpbm5lci4nLFxuICAgIHN0aXBlbmQ6IDY1MCxcbiAgICBkZWFkbGluZVNlYzogNDYsXG4gICAgc3RyYXRhOiB7XG4gICAgICB1cmJhbjoge1xuICAgICAgICBpZDogJ3VyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdVcmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjQyLFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC41OSxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuMyxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40MixcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNzIsXG4gICAgICAgIG5vaXNlU2VlZDogMC40MixcbiAgICAgIH0sXG4gICAgICBzdWJ1cmJhbjoge1xuICAgICAgICBpZDogJ3N1YnVyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdTdWJ1cmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjM2LFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC40OCxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuNSxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40NCxcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNDgsXG4gICAgICAgIG5vaXNlU2VlZDogLTAuMTUsXG4gICAgICB9LFxuICAgICAgcnVyYWw6IHtcbiAgICAgICAgaWQ6ICdydXJhbCcsXG4gICAgICAgIGxhYmVsOiAnUnVyYWwnLFxuICAgICAgICBjZW5zdXNTaGFyZTogMC4yMixcbiAgICAgICAgdHJ1ZVZhbmNlU2hhcmU6IDAuMzUsXG4gICAgICAgIHBob25lV2VpZ2h0OiAwLjc1LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjI2LFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC4yOCxcbiAgICAgICAgbm9pc2VTZWVkOiAtMC4zLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGJyZWFraW5nTmV3czoge1xuICAgICAgdHJpZ2dlckFmdGVyU2VjOiAxMSxcbiAgICAgIHRhZzogJ0NPSE9SVCBTVVJHRScsXG4gICAgICBoZWFkbGluZTogJ09ubGluZSBQYW5lbCBTcGlrZSBpbiBNZXRybyBCYXNpbicsXG4gICAgICBkZXRhaWw6ICdVcmJhbiBkaWdpdGFsIHJlc3BvbnNlIGp1bXBzICsyNCUuIFJhdyBwb2xsIGV4YWdnZXJhdGVzIFZhbmNlIGxlYWRcdTIwMTRyZS13ZWlnaHQgaW1tZWRpYXRlbHkuJyxcbiAgICAgIGVmZmVjdHM6IFtcbiAgICAgICAgeyBzdHJhdHVtSWQ6ICd1cmJhbicsIG9ubGluZVJlc3BEZWx0YTogMC4yNCB9LFxuICAgICAgICB7IHN0cmF0dW1JZDogJ3J1cmFsJywgcGhvbmVSZXNwRGVsdGE6IC0wLjA2IH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBkYXlMYWJlbDogJ0RBWSAzIFx1MDBCNyAzIERBWVMgT1VUJyxcbiAgICByZWdpb25OYW1lOiAnSGVhcnRsYW5kJyxcbiAgICByZWdpb25Db2RlOiAnSEwnLFxuICAgIGVsZWN0b3JhbFdlaWdodDogMjAsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnSGVhcnRsYW5kIGlzIGEgcnVyYWwtaGVhdnkgYmF0dGxlZ3JvdW5kLiBXYXRjaCBmb3Igc2lsZW50IHJ1cmFsIGNvdW50aWVzIGRyb3BwaW5nIG9mZiBpbmNvbWluZyBwaG9uZSBwb2xscy4nLFxuICAgIHN0aXBlbmQ6IDcwMCxcbiAgICBkZWFkbGluZVNlYzogNDUsXG4gICAgc3RyYXRhOiB7XG4gICAgICB1cmJhbjoge1xuICAgICAgICBpZDogJ3VyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdVcmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjI0LFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC42MSxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuMyxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40OCxcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNyxcbiAgICAgICAgbm9pc2VTZWVkOiAwLjI4LFxuICAgICAgfSxcbiAgICAgIHN1YnVyYmFuOiB7XG4gICAgICAgIGlkOiAnc3VidXJiYW4nLFxuICAgICAgICBsYWJlbDogJ1N1YnVyYmFuJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuMzQsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjQ2LFxuICAgICAgICBwaG9uZVdlaWdodDogMC41LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjQ1LFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC41LFxuICAgICAgICBub2lzZVNlZWQ6IC0wLjIyLFxuICAgICAgfSxcbiAgICAgIHJ1cmFsOiB7XG4gICAgICAgIGlkOiAncnVyYWwnLFxuICAgICAgICBsYWJlbDogJ1J1cmFsJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuNDIsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjMyLFxuICAgICAgICBwaG9uZVdlaWdodDogMC44LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjM0LFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC4zMixcbiAgICAgICAgbm9pc2VTZWVkOiAtMC4zNSxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBicmVha2luZ05ld3M6IHtcbiAgICAgIHRyaWdnZXJBZnRlclNlYzogMTAsXG4gICAgICB0YWc6ICdTSUxFTlQgVk9URVJTJyxcbiAgICAgIGhlYWRsaW5lOiAnUnVyYWwgQ291bnR5IFBob25lIE91dGFnZSBBY3Jvc3MgSGVhcnRsYW5kJyxcbiAgICAgIGRldGFpbDogJ1J1cmFsIGxhbmRsaW5lIHJlc3BvbnNlIGNvbGxhcHNlcyB0byAxMCUuIFVud2VpZ2h0ZWQgbnVtYmVycyBmbGlwIGNvbXBsZXRlbHlcdTIwMTRib29zdCBydXJhbCB3ZWlnaHRzIScsXG4gICAgICBlZmZlY3RzOiBbXG4gICAgICAgIHsgc3RyYXR1bUlkOiAncnVyYWwnLCBwaG9uZVJlc3BEZWx0YTogLTAuMjQsIG9ubGluZVJlc3BEZWx0YTogLTAuMTQgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBkaXNwdXRlOiB7XG4gICAgICBjaGFsbGVuZ2VyOiAndmFuY2UnLFxuICAgICAgY2hhbGxlbmdlclRpdGxlOiAnVmFuY2UgQ2FtcGFpZ24gU3RyYXRlZ2lzdCBcdTAwQjcgTGl2ZSBEZXNrJyxcbiAgICAgIHF1b3RlOlxuICAgICAgICAnXCJZb3VyIHVud2VpZ2h0ZWQgcmF3IHRhbGx5IHNob3dzIHVzIGNvbXBldGl0aXZlIGluIEhlYXJ0bGFuZCEgV2h5IGFyZSB5b3UgYXJ0aWZpY2lhbGx5IGluZmxhdGluZyBydXJhbCBjb3VudGllcz9cIicsXG4gICAgICB0aW1lTGltaXRTZWM6IDE0LFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd3ZWlnaHRpbmcnLFxuICAgICAgICAgIHRpdGxlOiAnU3RyYXR1bSBXZWlnaHRpbmcgQXVkaXQnLFxuICAgICAgICAgIG1ldHJpY0xhYmVsOiAnUlVSQUwgV0VJR0hUJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+XG4gICAgICAgICAgICBgJHtzLnN0cmF0YS5ydXJhbC53ZWlnaHRNdWx0aXBsaWVyLnRvRml4ZWQoMil9XHUwMEQ3IChSYXcgJHtzLnN0cmF0YS5ydXJhbC5yYXdTYW1wbGVQY3QudG9GaXhlZCgwKX0lIFx1MjE5MiAke3Muc3RyYXRhLnJ1cmFsLndlaWdodGVkUGN0LnRvRml4ZWQoMCl9JSlgLFxuICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgJ1J1cmFsIGNvdW50aWVzIGRyb3BwZWQgdG8gYSB0aW55IGZyYWN0aW9uIG9mIHJhdyBjYWxscyBkdWUgdG8gdGhlIG91dGFnZS4gV2VpZ2h0aW5nIHJlc3RvcmVzIHRoZWlyIDQyJSBDZW5zdXMgc2hhcmUuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3NhbXBsZScsXG4gICAgICAgICAgdGl0bGU6ICdTYW1wbGUgU2l6ZSBDYXAnLFxuICAgICAgICAgIG1ldHJpY0xhYmVsOiAnU0FNUExFIG4nLFxuICAgICAgICAgIG1ldHJpY1ZhbHVlOiAocykgPT4gYG4gPSAke3Muc2FtcGxlU2l6ZX0gKFx1MDBCMSR7cy5tb2UudG9GaXhlZCgxKX0lKWAsXG4gICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAnSW5jcmVhc2luZyBzYW1wbGUgc2l6ZSBzaHJpbmtzIHJhbmRvbSB2YXJpYW5jZSwgYnV0IGRvZXMgbm90IGZpeCBzeXN0ZW1hdGljIHJ1cmFsIG5vbi1yZXNwb25zZSBiaWFzLicsXG4gICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnb25saW5lJyxcbiAgICAgICAgICB0aXRsZTogJ09ubGluZSBUdXJub3V0IEJvbnVzJyxcbiAgICAgICAgICBtZXRyaWNMYWJlbDogJ09OTElORSBSRVNQJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+IGAke3MuYXZnT25saW5lUmVzcFBjdC50b0ZpeGVkKDApfSUgYXZnYCxcbiAgICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAgICdPbmxpbmUgcmVzcG9uc2UgcmF0ZXMgYWxvbmUgZG8gbm90IGp1c3RpZnkgb3ZlcndlaWdodGluZyB1cmJhbiBkaWdpdGFsIHBhbmVscyBvdmVyIENlbnN1cyBkZW1vZ3JhcGhpY3MuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgZGF5TGFiZWw6ICdEQVkgNCBcdTAwQjcgMiBEQVlTIE9VVCcsXG4gICAgcmVnaW9uTmFtZTogJ0NvYXN0bGluZScsXG4gICAgcmVnaW9uQ29kZTogJ0NMJyxcbiAgICBlbGVjdG9yYWxXZWlnaHQ6IDIyLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0NvYXN0bGluZSBpcyBtb3ZpbmcgZmFzdC4gVGlueSBzYW1wbGVzIHNob3cgbWFzc2l2ZSBcdTAwQjE5LjglIG5vaXNlXHUyMDE0aW52ZXN0IGJ1ZGdldCBpbiBuIHRvIHNlZSBpZiBhIHRydWUgbGVhZCBlbWVyZ2VzLicsXG4gICAgc3RpcGVuZDogNzUwLFxuICAgIGRlYWRsaW5lU2VjOiA0NCxcbiAgICBzdHJhdGE6IHtcbiAgICAgIHVyYmFuOiB7XG4gICAgICAgIGlkOiAndXJiYW4nLFxuICAgICAgICBsYWJlbDogJ1VyYmFuJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuNDQsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjYyLFxuICAgICAgICBwaG9uZVdlaWdodDogMC4zLFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjQsXG4gICAgICAgIG9ubGluZVJlc3BSYXRlOiAwLjY0LFxuICAgICAgICBub2lzZVNlZWQ6IC0wLjU1LFxuICAgICAgfSxcbiAgICAgIHN1YnVyYmFuOiB7XG4gICAgICAgIGlkOiAnc3VidXJiYW4nLFxuICAgICAgICBsYWJlbDogJ1N1YnVyYmFuJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuMzgsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjUxLFxuICAgICAgICBwaG9uZVdlaWdodDogMC41LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjQ2LFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC41MixcbiAgICAgICAgbm9pc2VTZWVkOiAtMC4zNSxcbiAgICAgIH0sXG4gICAgICBydXJhbDoge1xuICAgICAgICBpZDogJ3J1cmFsJyxcbiAgICAgICAgbGFiZWw6ICdSdXJhbCcsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjE4LFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC4zOCxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuNyxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC4zMixcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuMzYsXG4gICAgICAgIG5vaXNlU2VlZDogMC4yNSxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBicmVha2luZ05ld3M6IHtcbiAgICAgIHRyaWdnZXJBZnRlclNlYzogMTIsXG4gICAgICB0YWc6ICdMQVRFIFNISUZUJyxcbiAgICAgIGhlYWRsaW5lOiAnWW91dGggVHVybm91dCBTdXJnZSBBbG9uZyBDb2FzdGxpbmUnLFxuICAgICAgZGV0YWlsOiAnVXJiYW4gYW5kIFN1YnVyYmFuIHZvdGVycyBzaGlmdCArMy41JSB0b3dhcmQgVmFuY2UuIEV4cGFuZCBuIHRvIGNvbmZpcm0gaWYgdGhlIENJcyBzZXBhcmF0ZSEnLFxuICAgICAgZWZmZWN0czogW1xuICAgICAgICB7IHN0cmF0dW1JZDogJ3VyYmFuJywgdHJ1ZVZhbmNlRGVsdGE6IDAuMDM1LCBvbmxpbmVSZXNwRGVsdGE6IDAuMTIgfSxcbiAgICAgICAgeyBzdHJhdHVtSWQ6ICdzdWJ1cmJhbicsIHRydWVWYW5jZURlbHRhOiAwLjAzIH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBkYXlMYWJlbDogJ0RBWSA1IFx1MDBCNyBFVkUgT0YgRUxFQ1RJT04nLFxuICAgIHJlZ2lvbk5hbWU6ICdUaW1iZXJsYW5kcycsXG4gICAgcmVnaW9uQ29kZTogJ1RMJyxcbiAgICBlbGVjdG9yYWxXZWlnaHQ6IDE2LFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0xhc3QgbmlnaHRcdTIwMTlzIHRlbGV2aXNlZCBkZWJhdGUgc2hvb2sgdXAgVGltYmVybGFuZHMuIFJlLWNoZWNrIHdlaWdodHMgYW5kIGNvbmZpZGVuY2UgaW50ZXJ2YWxzIGFzIGxpdmUgd2F2ZXMgYXJyaXZlLicsXG4gICAgc3RpcGVuZDogNzUwLFxuICAgIGRlYWRsaW5lU2VjOiA0MixcbiAgICBzdHJhdGE6IHtcbiAgICAgIHVyYmFuOiB7XG4gICAgICAgIGlkOiAndXJiYW4nLFxuICAgICAgICBsYWJlbDogJ1VyYmFuJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuMjgsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjU3LFxuICAgICAgICBwaG9uZVdlaWdodDogMC4zNSxcbiAgICAgICAgcGhvbmVSZXNwUmF0ZTogMC40NSxcbiAgICAgICAgb25saW5lUmVzcFJhdGU6IDAuNjgsXG4gICAgICAgIG5vaXNlU2VlZDogMC4zOCxcbiAgICAgIH0sXG4gICAgICBzdWJ1cmJhbjoge1xuICAgICAgICBpZDogJ3N1YnVyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdTdWJ1cmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjQsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjQ5LFxuICAgICAgICBwaG9uZVdlaWdodDogMC41LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjQyLFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC41NCxcbiAgICAgICAgbm9pc2VTZWVkOiAwLjIsXG4gICAgICB9LFxuICAgICAgcnVyYWw6IHtcbiAgICAgICAgaWQ6ICdydXJhbCcsXG4gICAgICAgIGxhYmVsOiAnUnVyYWwnLFxuICAgICAgICBjZW5zdXNTaGFyZTogMC4zMixcbiAgICAgICAgdHJ1ZVZhbmNlU2hhcmU6IDAuMzcsXG4gICAgICAgIHBob25lV2VpZ2h0OiAwLjc1LFxuICAgICAgICBwaG9uZVJlc3BSYXRlOiAwLjIyLFxuICAgICAgICBvbmxpbmVSZXNwUmF0ZTogMC4yNixcbiAgICAgICAgbm9pc2VTZWVkOiAtMC4yLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGJyZWFraW5nTmV3czoge1xuICAgICAgdHJpZ2dlckFmdGVyU2VjOiAxMCxcbiAgICAgIHRhZzogJ0RFQkFURSBCT1VOQ0UnLFxuICAgICAgaGVhZGxpbmU6ICdTdWJ1cmJhbiBWb3RlcnMgU3dpbmcgQWZ0ZXIgRmluYWwgRGViYXRlJyxcbiAgICAgIGRldGFpbDogJ1N1YnVyYmFuIHByZWZlcmVuY2Ugc2hpZnRzIC00LjUlIHRvd2FyZCBUaG9ybmUgd2hpbGUgUnVyYWwgcGhvbmUgcmVzcG9uc2UgZGlwcyBmdXJ0aGVyLicsXG4gICAgICBlZmZlY3RzOiBbXG4gICAgICAgIHsgc3RyYXR1bUlkOiAnc3VidXJiYW4nLCB0cnVlVmFuY2VEZWx0YTogLTAuMDQ1IH0sXG4gICAgICAgIHsgc3RyYXR1bUlkOiAncnVyYWwnLCBwaG9uZVJlc3BEZWx0YTogLTAuMDggfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBkaXNwdXRlOiB7XG4gICAgICBjaGFsbGVuZ2VyOiAndGhvcm5lJyxcbiAgICAgIGNoYWxsZW5nZXJUaXRsZTogJ1Rob3JuZSBDYW1wYWlnbiBDaGFpciBcdTAwQjcgTGl2ZSBEZXNrJyxcbiAgICAgIHF1b3RlOlxuICAgICAgICAnXCJFdmVyeSBwdW5kaXQgc2F5cyB3ZSBoYXZlIG1vbWVudHVtISBXaHkgZG9lcyB5b3VyIHN0dWRpbyBzdGlsbCBzaG93IHVuY2VydGFpbnR5IGJhcnMgaW5zdGVhZCBvZiBhIGxhbmRzbGlkZT9cIicsXG4gICAgICB0aW1lTGltaXRTZWM6IDE0LFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtb2UnLFxuICAgICAgICAgIHRpdGxlOiAnTWFyZ2luIG9mIEVycm9yIEJyZWFrZG93bicsXG4gICAgICAgICAgbWV0cmljTGFiZWw6ICc5NSUgTW9FJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+IGBcdTAwQjEke3MubW9lLnRvRml4ZWQoMSl9JSAobiA9ICR7cy5zYW1wbGVTaXplfSlgLFxuICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgJ0F0IDk1JSBjb25maWRlbmNlLCBNb0UgXHUyMjQ4IDAuOTggLyBcdTIyMUFuIGRlZmluZXMgdGhlIGhvbmVzdCBzYW1wbGluZyB1bmNlcnRhaW50eVx1MjAxNHdlIG5ldmVyIGhpZGUgZXJyb3IgYmFycyBmb3IgaGVhZGxpbmVzLicsXG4gICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdydXJhbF9jdXQnLFxuICAgICAgICAgIHRpdGxlOiAnRHJvcCBSdXJhbCBSZXNwb25kZW50cycsXG4gICAgICAgICAgbWV0cmljTGFiZWw6ICdSVVJBTCBSRVNQJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+IGAke3Muc3RyYXRhLnJ1cmFsLmVmZmVjdGl2ZVJlc3BQY3QudG9GaXhlZCgwKX0lIHJhdGVgLFxuICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgJ0Ryb3BwaW5nIGxvdy1yZXNwb25zZSBzdHJhdGEgd29yc2VucyBzZWxlY3Rpb24gYmlhcyBpbnN0ZWFkIG9mIGZpeGluZyBzYW1wbGluZyB1bmNlcnRhaW50eS4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3Jhd19vbmx5JyxcbiAgICAgICAgICB0aXRsZTogJ1B1Ymxpc2ggUmF3IFVud2VpZ2h0ZWQgVGFsbHknLFxuICAgICAgICAgIG1ldHJpY0xhYmVsOiAnUkFXIFZBTkNFJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+IGAke3MucmF3VmFuY2VQY3QudG9GaXhlZCgxKX0lIHJhd2AsXG4gICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAnUmF3IHRhbGxpZXMgaWdub3JlIGRlbW9ncmFwaGljIG5vbi1yZXNwb25zZSBhbmQgZGlzdG9ydCB0aGUgdHJ1ZSBlbGVjdG9yYXRlLicsXG4gICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIGRheUxhYmVsOiAnRUxFQ1RJT04gTklHSFQgXHUwMEI3IEZJTkFMIFBPTEwnLFxuICAgIHJlZ2lvbk5hbWU6ICdOYXRpb25hbCBCZWxsd2V0aGVyJyxcbiAgICByZWdpb25Db2RlOiAnVVMnLFxuICAgIGVsZWN0b3JhbFdlaWdodDogMzAsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnRWxlY3Rpb24gTmlnaHQgZmluYWxlLiBUaGUgZW50aXJlIGNvdW50cnkgaXMgd2F0Y2hpbmcgTWVyaWRpYW4gQ2l2aWMgUG9sbGluZy4gQmFsYW5jZSBzaWxlbnQgcnVyYWwgY291bnRpZXMsIGRlcGxveSByZW1haW5pbmcgYnVkZ2V0IGZvciBwcmVjaXNpb24sIGFuZCBwcm90ZWN0IGVkaXRvcmlhbCBpbnRlZ3JpdHkuJyxcbiAgICBzdGlwZW5kOiA4NTAsXG4gICAgZGVhZGxpbmVTZWM6IDQ1LFxuICAgIHN0cmF0YToge1xuICAgICAgdXJiYW46IHtcbiAgICAgICAgaWQ6ICd1cmJhbicsXG4gICAgICAgIGxhYmVsOiAnVXJiYW4nLFxuICAgICAgICBjZW5zdXNTaGFyZTogMC4zNixcbiAgICAgICAgdHJ1ZVZhbmNlU2hhcmU6IDAuNjEsXG4gICAgICAgIHBob25lV2VpZ2h0OiAwLjMsXG4gICAgICAgIHBob25lUmVzcFJhdGU6IDAuNDQsXG4gICAgICAgIG9ubGluZVJlc3BSYXRlOiAwLjc0LFxuICAgICAgICBub2lzZVNlZWQ6IDAuMyxcbiAgICAgIH0sXG4gICAgICBzdWJ1cmJhbjoge1xuICAgICAgICBpZDogJ3N1YnVyYmFuJyxcbiAgICAgICAgbGFiZWw6ICdTdWJ1cmJhbicsXG4gICAgICAgIGNlbnN1c1NoYXJlOiAwLjM4LFxuICAgICAgICB0cnVlVmFuY2VTaGFyZTogMC40OTUsXG4gICAgICAgIHBob25lV2VpZ2h0OiAwLjUsXG4gICAgICAgIHBob25lUmVzcFJhdGU6IDAuNDQsXG4gICAgICAgIG9ubGluZVJlc3BSYXRlOiAwLjU2LFxuICAgICAgICBub2lzZVNlZWQ6IC0wLjE4LFxuICAgICAgfSxcbiAgICAgIHJ1cmFsOiB7XG4gICAgICAgIGlkOiAncnVyYWwnLFxuICAgICAgICBsYWJlbDogJ1J1cmFsJyxcbiAgICAgICAgY2Vuc3VzU2hhcmU6IDAuMjYsXG4gICAgICAgIHRydWVWYW5jZVNoYXJlOiAwLjM2NSxcbiAgICAgICAgcGhvbmVXZWlnaHQ6IDAuNzgsXG4gICAgICAgIHBob25lUmVzcFJhdGU6IDAuMjQsXG4gICAgICAgIG9ubGluZVJlc3BSYXRlOiAwLjI4LFxuICAgICAgICBub2lzZVNlZWQ6IC0wLjI1LFxuICAgICAgfSxcbiAgICB9LFxuICAgIGJyZWFraW5nTmV3czoge1xuICAgICAgdHJpZ2dlckFmdGVyU2VjOiAxMSxcbiAgICAgIHRhZzogJ0VMRUNUSU9OIEFMRVJUJyxcbiAgICAgIGhlYWRsaW5lOiAnU2lsZW50IFJ1cmFsIENvdW50aWVzIFN0b3AgQW5zd2VyaW5nIFBob25lcycsXG4gICAgICBkZXRhaWw6ICdSdXJhbCByZXNwb25zZSBwbHVuZ2VzIHRvIDklIGFzIHVyYmFuIGRpZ2l0YWwgc3VydmV5cyBmbG9vZCBpbi4gUmUtY2FsaWJyYXRlIHdlaWdodHMgYmVmb3JlIGNhbGxpbmchJyxcbiAgICAgIGVmZmVjdHM6IFtcbiAgICAgICAgeyBzdHJhdHVtSWQ6ICdydXJhbCcsIHBob25lUmVzcERlbHRhOiAtMC4xNiwgb25saW5lUmVzcERlbHRhOiAtMC4xIH0sXG4gICAgICAgIHsgc3RyYXR1bUlkOiAndXJiYW4nLCBvbmxpbmVSZXNwRGVsdGE6IDAuMTQgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBkaXNwdXRlOiB7XG4gICAgICBjaGFsbGVuZ2VyOiAndmFuY2UnLFxuICAgICAgY2hhbGxlbmdlclRpdGxlOiAnRWxlY3Rpb24gTmlnaHQgQnJvYWRjYXN0IEFuY2hvciBcdTAwQjcgTGl2ZScsXG4gICAgICBxdW90ZTpcbiAgICAgICAgJ1wiRWxlbmEgVmFuY2UgbGVhZHMgaW4gdGhlIHJhdyB1bndlaWdodGVkIHRhbGx5IGJ5IG92ZXIgNCBwb2ludHMhIFdoeSBkaWRuXHUyMDE5dCB5b3VyIGRlc2sgaW1tZWRpYXRlbHkgcHJvamVjdCBoZXIgdGhlIHdpbm5lcj9cIicsXG4gICAgICB0aW1lTGltaXRTZWM6IDE0LFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvdmVybGFwX2JpYXMnLFxuICAgICAgICAgIHRpdGxlOiAnTm9uLVJlc3BvbnNlIEJpYXMgJiBDSSBPdmVybGFwJyxcbiAgICAgICAgICBtZXRyaWNMYWJlbDogJ1dFSUdIVEVEIEdBUCcsXG4gICAgICAgICAgbWV0cmljVmFsdWU6IChzKSA9PlxuICAgICAgICAgICAgYCR7TWF0aC5hYnMocy53ZWlnaHRlZFZhbmNlUGN0IC0gcy53ZWlnaHRlZFRob3JuZVBjdCkudG9GaXhlZCgxKX0gcHRzIHZzIFx1MDBCMSR7cy5tb2UudG9GaXhlZCgxKX0lIE1vRWAsXG4gICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAnQ29ycmVjdGluZyBydXJhbCBub24tcmVzcG9uc2UgY2xvc2VzIHRoZSByYXcgdXJiYW4gc2tldywgbGVhdmluZyBvdmVybGFwcGluZyBjb25maWRlbmNlIGludGVydmFsc1x1MjAxNGEgdHJ1ZSBTdGF0aXN0aWNhbCBUaWUuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3NtYWxsX24nLFxuICAgICAgICAgIHRpdGxlOiAnSWdub3JlIENvbmZpZGVuY2UgSW50ZXJ2YWxzJyxcbiAgICAgICAgICBtZXRyaWNMYWJlbDogJ1JBVyBMRUFEJyxcbiAgICAgICAgICBtZXRyaWNWYWx1ZTogKHMpID0+IGAkeyhzLnJhd1ZhbmNlUGN0IC0gcy5yYXdUaG9ybmVQY3QpLnRvRml4ZWQoMSl9IHB0cyByYXdgLFxuICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgJ0NhbGxpbmcgYSByYWNlIG9uIHJhdyB1bndlaWdodGVkIGxlYWRzIGluc2lkZSB0aGUgTWFyZ2luIG9mIEVycm9yIHZpb2xhdGVzIG5vbnBhcnRpc2FuIHN0YXRpc3RpY2FsIHN0YW5kYXJkcy4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2J1ZGdldCcsXG4gICAgICAgICAgdGl0bGU6ICdDdXRvZmYgQmVmb3JlIFJ1cmFsIENvdW50JyxcbiAgICAgICAgICBtZXRyaWNMYWJlbDogJ1JVUkFMIFJFU1AnLFxuICAgICAgICAgIG1ldHJpY1ZhbHVlOiAocykgPT4gYCR7cy5zdHJhdGEucnVyYWwuZWZmZWN0aXZlUmVzcFBjdC50b0ZpeGVkKDApfSUgcmVzcGAsXG4gICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAnUHVibGlzaGluZyB3aXRob3V0IHdlaWdodGluZyBzaWxlbnQgcnVyYWwgY291bnRpZXMgZ3VhcmFudGVlcyBhIHN5c3RlbWF0aWMgcG9sbGluZyBtaXNzLicsXG4gICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9USVBTID0gW1xuICAnMS4gRHJhZyBTQU1QTEUgU0laRSAobikgdG8gc2hyaW5rIHRoZSBNYXJnaW4gb2YgRXJyb3IgKE1vRSBcdTIyNDggOTggLyBcdTIyMUFuKS4nLFxuICAnMi4gQWRqdXN0IFNUUkFUVU0gV0VJR0hUUyBzbyBXZWlnaHRlZCAlIG1hdGNoZXMgdGhlIENlbnN1cyBUYXJnZXQgbWFya2Vycy4nLFxuICAnMy4gSWYgdGhlIGN5YW4gJiBhbWJlciBDb25maWRlbmNlIEludGVydmFscyBvdmVybGFwLCBmbGFnIFNUQVRJU1RJQ0FMIFRJRSEnLFxuXTtcbiIsICJpbXBvcnQgeyBNQVhfU0FNUExFX1NJWkUsIE1JTl9TQU1QTEVfU0laRSwgU0FNUExFX1NURVAgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBDYWxsRXZhbHVhdGlvbixcbiAgRWRpdG9yaWFsQ2FsbCxcbiAgUG9sbFNuYXBzaG90LFxuICBSb3VuZENvbmZpZyxcbiAgU3RyYXR1bUNvbmZpZyxcbiAgU3RyYXR1bUlkLFxuICBTdHJhdHVtTWV0cmljcyxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTVFJBVFVNX0lEUzogU3RyYXR1bUlkW10gPSBbJ3VyYmFuJywgJ3N1YnVyYmFuJywgJ3J1cmFsJ107XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlU2FtcGxlQ29zdChzYW1wbGVTaXplOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBleHRyYSA9IE1hdGgubWF4KDAsIHNhbXBsZVNpemUgLSBNSU5fU0FNUExFX1NJWkUpO1xuICByZXR1cm4gTWF0aC5yb3VuZCgoZXh0cmEgLyAxMDApICogNTUpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbWF4QWZmb3JkYWJsZVNhbXBsZVNpemUoYnVkZ2V0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBtYXhFeHRyYSA9IE1hdGguZmxvb3IoKE1hdGgubWF4KDAsIGJ1ZGdldCkgLyA1NSkgKiAxMDApO1xuICBjb25zdCByYXdNYXggPSBNSU5fU0FNUExFX1NJWkUgKyBtYXhFeHRyYTtcbiAgY29uc3Qgc3RlcHBlZCA9IE1hdGguZmxvb3IocmF3TWF4IC8gU0FNUExFX1NURVApICogU0FNUExFX1NURVA7XG4gIHJldHVybiBNYXRoLm1heChNSU5fU0FNUExFX1NJWkUsIE1hdGgubWluKE1BWF9TQU1QTEVfU0laRSwgc3RlcHBlZCkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZU1vRShzYW1wbGVTaXplOiBudW1iZXIpOiBudW1iZXIge1xuICAvLyBTdGFuZGFyZCA5NSUgY29uZmlkZW5jZSBtYXJnaW4gb2YgZXJyb3IgZm9yIHA9MC41OiAxLjk2ICogMC41IC8gc3FydChuKSA9IDAuOTggLyBzcXJ0KG4pXG4gIHJldHVybiAoMC45OCAvIE1hdGguc3FydChNYXRoLm1heCgxLCBzYW1wbGVTaXplKSkpICogMTAwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RWZmZWN0aXZlU3RyYXRhKFxuICByb3VuZDogUm91bmRDb25maWcsXG4gIG5ld3NUcmlnZ2VyZWQ6IGJvb2xlYW5cbik6IFJlY29yZDxTdHJhdHVtSWQsIFN0cmF0dW1Db25maWc+IHtcbiAgY29uc3QgcmVzdWx0OiBSZWNvcmQ8U3RyYXR1bUlkLCBTdHJhdHVtQ29uZmlnPiA9IHtcbiAgICB1cmJhbjogeyAuLi5yb3VuZC5zdHJhdGEudXJiYW4gfSxcbiAgICBzdWJ1cmJhbjogeyAuLi5yb3VuZC5zdHJhdGEuc3VidXJiYW4gfSxcbiAgICBydXJhbDogeyAuLi5yb3VuZC5zdHJhdGEucnVyYWwgfSxcbiAgfTtcbiAgaWYgKG5ld3NUcmlnZ2VyZWQgJiYgcm91bmQuYnJlYWtpbmdOZXdzKSB7XG4gICAgZm9yIChjb25zdCBlZmYgb2Ygcm91bmQuYnJlYWtpbmdOZXdzLmVmZmVjdHMpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHJlc3VsdFtlZmYuc3RyYXR1bUlkXTtcbiAgICAgIGlmIChlZmYucGhvbmVSZXNwRGVsdGEgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICB0YXJnZXQucGhvbmVSZXNwUmF0ZSA9IGNsYW1wKHRhcmdldC5waG9uZVJlc3BSYXRlICsgZWZmLnBob25lUmVzcERlbHRhLCAwLjA2LCAwLjk1KTtcbiAgICAgIH1cbiAgICAgIGlmIChlZmYub25saW5lUmVzcERlbHRhICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgdGFyZ2V0Lm9ubGluZVJlc3BSYXRlID0gY2xhbXAodGFyZ2V0Lm9ubGluZVJlc3BSYXRlICsgZWZmLm9ubGluZVJlc3BEZWx0YSwgMC4wNiwgMC45NSk7XG4gICAgICB9XG4gICAgICBpZiAoZWZmLnRydWVWYW5jZURlbHRhICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgdGFyZ2V0LnRydWVWYW5jZVNoYXJlID0gY2xhbXAodGFyZ2V0LnRydWVWYW5jZVNoYXJlICsgZWZmLnRydWVWYW5jZURlbHRhLCAwLjE1LCAwLjg1KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlc3VsdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVQb2xsU25hcHNob3QoXG4gIHJvdW5kOiBSb3VuZENvbmZpZyxcbiAgc2FtcGxlU2l6ZTogbnVtYmVyLFxuICB3ZWlnaHRzOiBSZWNvcmQ8U3RyYXR1bUlkLCBudW1iZXI+LFxuICBuZXdzVHJpZ2dlcmVkOiBib29sZWFuXG4pOiBQb2xsU25hcHNob3Qge1xuICBjb25zdCBlZmZlY3RpdmVTdHJhdGEgPSBnZXRFZmZlY3RpdmVTdHJhdGEocm91bmQsIG5ld3NUcmlnZ2VyZWQpO1xuICBjb25zdCBtb2UgPSBjb21wdXRlTW9FKHNhbXBsZVNpemUpO1xuICBjb25zdCBzYW1wbGVDb3N0ID0gY29tcHV0ZVNhbXBsZUNvc3Qoc2FtcGxlU2l6ZSk7XG5cbiAgLy8gRWZmZWN0aXZlIHJlc3BvbnNlIHJhdGUgcGVyIHN0cmF0dW0gY29tYmluZXMgcGhvbmUgJiBvbmxpbmUgY2hhbm5lbHNcbiAgY29uc3QgZWZmUmVzcDogUmVjb3JkPFN0cmF0dW1JZCwgbnVtYmVyPiA9IHtcbiAgICB1cmJhbjogMCxcbiAgICBzdWJ1cmJhbjogMCxcbiAgICBydXJhbDogMCxcbiAgfTtcbiAgbGV0IHJhd01hc3NUb3RhbCA9IDA7XG4gIGxldCBhdmdQaG9uZSA9IDA7XG4gIGxldCBhdmdPbmxpbmUgPSAwO1xuXG4gIGZvciAoY29uc3QgaWQgb2YgU1RSQVRVTV9JRFMpIHtcbiAgICBjb25zdCBzID0gZWZmZWN0aXZlU3RyYXRhW2lkXTtcbiAgICBjb25zdCByYXRlID0gcy5waG9uZVdlaWdodCAqIHMucGhvbmVSZXNwUmF0ZSArICgxIC0gcy5waG9uZVdlaWdodCkgKiBzLm9ubGluZVJlc3BSYXRlO1xuICAgIGVmZlJlc3BbaWRdID0gcmF0ZTtcbiAgICByYXdNYXNzVG90YWwgKz0gcy5jZW5zdXNTaGFyZSAqIHJhdGU7XG4gICAgYXZnUGhvbmUgKz0gcy5jZW5zdXNTaGFyZSAqIHMucGhvbmVSZXNwUmF0ZTtcbiAgICBhdmdPbmxpbmUgKz0gcy5jZW5zdXNTaGFyZSAqIHMub25saW5lUmVzcFJhdGU7XG4gIH1cblxuICBjb25zdCByYXdTaGFyZTogUmVjb3JkPFN0cmF0dW1JZCwgbnVtYmVyPiA9IHtcbiAgICB1cmJhbjogMCxcbiAgICBzdWJ1cmJhbjogMCxcbiAgICBydXJhbDogMCxcbiAgfTtcbiAgbGV0IHdlaWdodGVkTWFzc1RvdGFsID0gMDtcblxuICBmb3IgKGNvbnN0IGlkIG9mIFNUUkFUVU1fSURTKSB7XG4gICAgY29uc3QgcyA9IGVmZmVjdGl2ZVN0cmF0YVtpZF07XG4gICAgcmF3U2hhcmVbaWRdID0gKHMuY2Vuc3VzU2hhcmUgKiBlZmZSZXNwW2lkXSkgLyBNYXRoLm1heCgwLjAwMDEsIHJhd01hc3NUb3RhbCk7XG4gICAgd2VpZ2h0ZWRNYXNzVG90YWwgKz0gcmF3U2hhcmVbaWRdICogd2VpZ2h0c1tpZF07XG4gIH1cblxuICBsZXQgcmF3VmFuY2UgPSAwO1xuICBsZXQgd2VpZ2h0ZWRWYW5jZSA9IDA7XG4gIGxldCB0cnVlVmFuY2UgPSAwO1xuICBsZXQgbDFCaWFzID0gMDtcblxuICBjb25zdCBzdHJhdGFNZXRyaWNzID0ge30gYXMgUmVjb3JkPFN0cmF0dW1JZCwgU3RyYXR1bU1ldHJpY3M+O1xuXG4gIGZvciAoY29uc3QgaWQgb2YgU1RSQVRVTV9JRFMpIHtcbiAgICBjb25zdCBzID0gZWZmZWN0aXZlU3RyYXRhW2lkXTtcbiAgICBjb25zdCB3U2hhcmUgPSAocmF3U2hhcmVbaWRdICogd2VpZ2h0c1tpZF0pIC8gTWF0aC5tYXgoMC4wMDAxLCB3ZWlnaHRlZE1hc3NUb3RhbCk7XG4gICAgLy8gU2FtcGxpbmcgbm9pc2Ugc2hyaW5rcyBhcyAxL3NxcnQobilcbiAgICBjb25zdCBzYW1wbGVOb2lzZSA9IHMubm9pc2VTZWVkICogKDAuNDIgLyBNYXRoLnNxcnQoc2FtcGxlU2l6ZSkpO1xuICAgIGNvbnN0IG9ic2VydmVkVmFuY2UgPSBjbGFtcChzLnRydWVWYW5jZVNoYXJlICsgc2FtcGxlTm9pc2UsIDAuMDUsIDAuOTUpO1xuXG4gICAgcmF3VmFuY2UgKz0gcmF3U2hhcmVbaWRdICogb2JzZXJ2ZWRWYW5jZTtcbiAgICB3ZWlnaHRlZFZhbmNlICs9IHdTaGFyZSAqIG9ic2VydmVkVmFuY2U7XG4gICAgdHJ1ZVZhbmNlICs9IHMuY2Vuc3VzU2hhcmUgKiBzLnRydWVWYW5jZVNoYXJlO1xuICAgIGwxQmlhcyArPSBNYXRoLmFicyh3U2hhcmUgLSBzLmNlbnN1c1NoYXJlKTtcblxuICAgIGNvbnN0IGRpZmZQcCA9ICh3U2hhcmUgLSBzLmNlbnN1c1NoYXJlKSAqIDEwMDtcbiAgICBjb25zdCBzdGF0dXM6IFN0cmF0dW1NZXRyaWNzWydzdGF0dXMnXSA9XG4gICAgICBNYXRoLmFicyhkaWZmUHApIDw9IDIuMiA/ICdiYWxhbmNlZCcgOiBkaWZmUHAgPCAwID8gJ3VuZGVyJyA6ICdvdmVyJztcblxuICAgIHN0cmF0YU1ldHJpY3NbaWRdID0ge1xuICAgICAgaWQsXG4gICAgICBsYWJlbDogcy5sYWJlbCxcbiAgICAgIGNlbnN1c1BjdDogcy5jZW5zdXNTaGFyZSAqIDEwMCxcbiAgICAgIHJhd1NhbXBsZVBjdDogcmF3U2hhcmVbaWRdICogMTAwLFxuICAgICAgd2VpZ2h0ZWRQY3Q6IHdTaGFyZSAqIDEwMCxcbiAgICAgIHdlaWdodE11bHRpcGxpZXI6IHdlaWdodHNbaWRdLFxuICAgICAgaWRlYWxXZWlnaHQ6IGNsYW1wKHMuY2Vuc3VzU2hhcmUgLyBNYXRoLm1heCgwLjAyLCByYXdTaGFyZVtpZF0pLCAwLjMsIDMuNSksXG4gICAgICBwaG9uZVJlc3BQY3Q6IHMucGhvbmVSZXNwUmF0ZSAqIDEwMCxcbiAgICAgIG9ubGluZVJlc3BQY3Q6IHMub25saW5lUmVzcFJhdGUgKiAxMDAsXG4gICAgICBlZmZlY3RpdmVSZXNwUGN0OiBlZmZSZXNwW2lkXSAqIDEwMCxcbiAgICAgIHN0YXR1cyxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgcmF3VmFuY2VQY3QgPSByYXdWYW5jZSAqIDEwMDtcbiAgY29uc3QgcmF3VGhvcm5lUGN0ID0gMTAwIC0gcmF3VmFuY2VQY3Q7XG4gIGNvbnN0IHdlaWdodGVkVmFuY2VQY3QgPSB3ZWlnaHRlZFZhbmNlICogMTAwO1xuICBjb25zdCB3ZWlnaHRlZFRob3JuZVBjdCA9IDEwMCAtIHdlaWdodGVkVmFuY2VQY3Q7XG4gIGNvbnN0IHRydWVWYW5jZVBjdCA9IHRydWVWYW5jZSAqIDEwMDtcbiAgY29uc3QgdHJ1ZVRob3JuZVBjdCA9IDEwMCAtIHRydWVWYW5jZVBjdDtcblxuICBjb25zdCB2TG93ID0gY2xhbXAod2VpZ2h0ZWRWYW5jZVBjdCAtIG1vZSwgMCwgMTAwKTtcbiAgY29uc3QgdkhpZ2ggPSBjbGFtcCh3ZWlnaHRlZFZhbmNlUGN0ICsgbW9lLCAwLCAxMDApO1xuICBjb25zdCB0TG93ID0gY2xhbXAod2VpZ2h0ZWRUaG9ybmVQY3QgLSBtb2UsIDAsIDEwMCk7XG4gIGNvbnN0IHRIaWdoID0gY2xhbXAod2VpZ2h0ZWRUaG9ybmVQY3QgKyBtb2UsIDAsIDEwMCk7XG5cbiAgY29uc3Qgb3ZlcmxhcExvdyA9IE1hdGgubWF4KHZMb3csIHRMb3cpO1xuICBjb25zdCBvdmVybGFwSGlnaCA9IE1hdGgubWluKHZIaWdoLCB0SGlnaCk7XG4gIGNvbnN0IGNpT3ZlcmxhcCA9IG92ZXJsYXBIaWdoID49IG92ZXJsYXBMb3cgLSAwLjAwMTtcblxuICAvLyBUb3RhbCB2YXJpYXRpb24gZGlzdGFuY2UgaW4gcGVyY2VudGFnZSBwb2ludHMgKDAgPSBwZXJmZWN0IG1hdGNoIHRvIENlbnN1cylcbiAgY29uc3QgYmlhc1BwID0gMC41ICogbDFCaWFzICogMTAwO1xuICBjb25zdCBiaWFzTGV2ZWw6IFBvbGxTbmFwc2hvdFsnYmlhc0xldmVsJ10gPVxuICAgIGJpYXNQcCA8PSAyLjIgPyAnbG93JyA6IGJpYXNQcCA8PSA2LjAgPyAnbW9kZXJhdGUnIDogJ3NldmVyZSc7XG5cbiAgcmV0dXJuIHtcbiAgICBzYW1wbGVTaXplLFxuICAgIHNhbXBsZUNvc3QsXG4gICAgbW9lLFxuICAgIHJhd1ZhbmNlUGN0LFxuICAgIHJhd1Rob3JuZVBjdCxcbiAgICB3ZWlnaHRlZFZhbmNlUGN0LFxuICAgIHdlaWdodGVkVGhvcm5lUGN0LFxuICAgIHRydWVWYW5jZVBjdCxcbiAgICB0cnVlVGhvcm5lUGN0LFxuICAgIHZhbmNlQ0k6IFt2TG93LCB2SGlnaF0sXG4gICAgdGhvcm5lQ0k6IFt0TG93LCB0SGlnaF0sXG4gICAgY2lPdmVybGFwLFxuICAgIG92ZXJsYXBSYW5nZTogY2lPdmVybGFwID8gW292ZXJsYXBMb3csIG92ZXJsYXBIaWdoXSA6IG51bGwsXG4gICAgYmlhc1BwLFxuICAgIGJpYXNMZXZlbCxcbiAgICBhdmdQaG9uZVJlc3BQY3Q6IGF2Z1Bob25lICogMTAwLFxuICAgIGF2Z09ubGluZVJlc3BQY3Q6IGF2Z09ubGluZSAqIDEwMCxcbiAgICBzdHJhdGE6IHN0cmF0YU1ldHJpY3MsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUVkaXRvcmlhbENhbGwoXG4gIGNhbGw6IEVkaXRvcmlhbENhbGwgfCAndGltZW91dCcsXG4gIHNuYXBzaG90OiBQb2xsU25hcHNob3QsXG4gIHRpbWVSZW1haW5pbmc6IG51bWJlclxuKTogQ2FsbEV2YWx1YXRpb24ge1xuICBpZiAoY2FsbCA9PT0gJ3RpbWVvdXQnKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGNhbGw6ICd0aW1lb3V0JyxcbiAgICAgIGdyYWRlOiAndGltZW91dCcsXG4gICAgICBoZWFkbGluZTogJ01JU1NFRCBNT1JOSU5HIERFQURMSU5FJyxcbiAgICAgIHN1bW1hcnk6XG4gICAgICAgICdUaGUgYnJvYWRjYXN0IHdlbnQgbGl2ZSBiZWZvcmUgeW91ciBkZXNrIGZpbGVkIGEgcmVwb3J0LiBOZXR3b3JrcyByYW4gd2l0aCBub2lzeSB1bndlaWdodGVkIGZpZ3VyZXMuJyxcbiAgICAgIGNyZWRpYmlsaXR5RGVsdGE6IC0xNSxcbiAgICAgIHNjb3JlRGVsdGE6IDAsXG4gICAgICBpc0FjY3VyYXRlOiBmYWxzZSxcbiAgICAgIHNuYXBzaG90LFxuICAgIH07XG4gIH1cblxuICBjb25zdCB0cnVlTGVhZGVyOiAndmFuY2UnIHwgJ3Rob3JuZScgPVxuICAgIHNuYXBzaG90LnRydWVWYW5jZVBjdCA+PSBzbmFwc2hvdC50cnVlVGhvcm5lUGN0ID8gJ3ZhbmNlJyA6ICd0aG9ybmUnO1xuICBjb25zdCB0cnVlR2FwID0gTWF0aC5hYnMoc25hcHNob3QudHJ1ZVZhbmNlUGN0IC0gc25hcHNob3QudHJ1ZVRob3JuZVBjdCk7XG4gIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLm1pbig2MCwgTWF0aC5yb3VuZCh0aW1lUmVtYWluaW5nICogMS41KSk7XG5cbiAgLy8gUnVsZSAxOiBDYWxsaW5nIGEgd2lubmVyIHdoZW4gY29uZmlkZW5jZSBpbnRlcnZhbHMgb3ZlcmxhcCB2aW9sYXRlcyBlZGl0b3JpYWwgYWNjdXJhY3lcbiAgaWYgKGNhbGwgIT09ICd0aWUnICYmIHNuYXBzaG90LmNpT3ZlcmxhcCkge1xuICAgIHJldHVybiB7XG4gICAgICBjYWxsLFxuICAgICAgZ3JhZGU6ICd2aW9sYXRpb24nLFxuICAgICAgaGVhZGxpbmU6ICdFRElUT1JJQUwgVklPTEFUSU9OOiBDQUxMRUQgSU5TSURFIE1vRScsXG4gICAgICBzdW1tYXJ5OiBgVGhlIHR3byA5NSUgY29uZmlkZW5jZSBpbnRlcnZhbHMgb3ZlcmxhcHBlZCAoXHUwMEIxJHtzbmFwc2hvdC5tb2UudG9GaXhlZCgxKX0lIE1vRSkuIENhbGxpbmcgYSB3aW5uZXIgaW5zaWRlIHRoZSBtYXJnaW4gb2YgZXJyb3IgY29tcHJvbWlzZXMgbm9ucGFydGlzYW4gc3RhbmRhcmRzLmAsXG4gICAgICBjcmVkaWJpbGl0eURlbHRhOiAtMjAsXG4gICAgICBzY29yZURlbHRhOiAwLFxuICAgICAgaXNBY2N1cmF0ZTogZmFsc2UsXG4gICAgICBzbmFwc2hvdCxcbiAgICB9O1xuICB9XG5cbiAgLy8gUnVsZSAyOiBGbGFnZ2luZyBhIFN0YXRpc3RpY2FsIFRpZVxuICBpZiAoY2FsbCA9PT0gJ3RpZScpIHtcbiAgICBpZiAoc25hcHNob3QuY2lPdmVybGFwKSB7XG4gICAgICBpZiAoc25hcHNob3QuYmlhc1BwIDw9IDIuOCkge1xuICAgICAgICBjb25zdCBpc1RydWVDbG9zZSA9IHRydWVHYXAgPD0gNC41O1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGNhbGwsXG4gICAgICAgICAgZ3JhZGU6IGlzVHJ1ZUNsb3NlID8gJ2dvbGQnIDogJ2FjY3VyYXRlJyxcbiAgICAgICAgICBoZWFkbGluZTogaXNUcnVlQ2xvc2VcbiAgICAgICAgICAgID8gJ0dPTEQgU1RBTkRBUkQ6IEhPTkVTVCBTVEFUSVNUSUNBTCBUSUUnXG4gICAgICAgICAgICA6ICdBQ0NVUkFURSBDQUxMOiBTVEFUSVNUSUNBTCBUSUUnLFxuICAgICAgICAgIHN1bW1hcnk6IGlzVHJ1ZUNsb3NlXG4gICAgICAgICAgICA/IGBXZWxsLWNhbGlicmF0ZWQgd2VpZ2h0cyAoQmlhcyAke3NuYXBzaG90LmJpYXNQcC50b0ZpeGVkKDEpfXBwKSBhbmQgaG9uZXN0IHJlcG9ydGluZyBvZiBvdmVybGFwcGluZyBcdTAwQjEke3NuYXBzaG90Lm1vZS50b0ZpeGVkKDEpfSUgaW50ZXJ2YWxzIGluIGEgcmF6b3ItY2xvc2UgcmFjZS5gXG4gICAgICAgICAgICA6IGBDb25maWRlbmNlIGludGVydmFscyBvdmVybGFwcGVkIGF0IG49JHtzbmFwc2hvdC5zYW1wbGVTaXplfSAoXHUwMEIxJHtzbmFwc2hvdC5tb2UudG9GaXhlZCgxKX0lKS4gWW91IHJlc3BvbnNpYmx5IHJlZnVzZWQgdG8gb3Zlci1jYWxsIHRoZSBkYXRhLmAsXG4gICAgICAgICAgY3JlZGliaWxpdHlEZWx0YTogaXNUcnVlQ2xvc2UgPyAxMiA6IDgsXG4gICAgICAgICAgc2NvcmVEZWx0YTogKGlzVHJ1ZUNsb3NlID8gMjgwIDogMTkwKSArIHNwZWVkQm9udXMsXG4gICAgICAgICAgaXNBY2N1cmF0ZTogdHJ1ZSxcbiAgICAgICAgICBzbmFwc2hvdCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNhbGwsXG4gICAgICAgIGdyYWRlOiAnY2F1dGlvdXMnLFxuICAgICAgICBoZWFkbGluZTogJ0NBVVRJT1VTIFRJRSBcdTAwQjcgVU5DQUxJQlJBVEVEIFdFSUdIVFMnLFxuICAgICAgICBzdW1tYXJ5OiBgWW91IGF2b2lkZWQgY2FsbGluZyBpbnNpZGUgdGhlIE1vRSwgYnV0IGRlbW9ncmFwaGljIGJpYXMgcmVtYWluZWQgYXQgJHtzbmFwc2hvdC5iaWFzUHAudG9GaXhlZCgxKX1wcC4gQWxpZ24gc3RyYXR1bSB3ZWlnaHRzIGNsb3NlciB0byBDZW5zdXMgdGFyZ2V0cy5gLFxuICAgICAgICBjcmVkaWJpbGl0eURlbHRhOiAyLFxuICAgICAgICBzY29yZURlbHRhOiA5MCxcbiAgICAgICAgaXNBY2N1cmF0ZTogdHJ1ZSxcbiAgICAgICAgc25hcHNob3QsXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIFBsYXllciBjYWxsZWQgdGllIGV2ZW4gdGhvdWdoIENJcyBkaWQgTk9UIG92ZXJsYXBcbiAgICByZXR1cm4ge1xuICAgICAgY2FsbCxcbiAgICAgIGdyYWRlOiAnY2F1dGlvdXMnLFxuICAgICAgaGVhZGxpbmU6ICdPVkVSLUNBVVRJT1VTOiBTRVBBUkFURUQgSU5URVJWQUxTJyxcbiAgICAgIHN1bW1hcnk6IGBZb3VyIGNvbmZpZGVuY2UgaW50ZXJ2YWxzIGRpZCBub3Qgb3ZlcmxhcCAoJHtzbmFwc2hvdC53ZWlnaHRlZFZhbmNlUGN0LnRvRml4ZWQoMSl9JSB2cyAke3NuYXBzaG90LndlaWdodGVkVGhvcm5lUGN0LnRvRml4ZWQoMSl9JSBhdCBcdTAwQjEke3NuYXBzaG90Lm1vZS50b0ZpeGVkKDEpfSUpLCBzbyBhIHByb2plY3Rpb24gd2FzIHN0YXRpc3RpY2FsbHkganVzdGlmaWVkLmAsXG4gICAgICBjcmVkaWJpbGl0eURlbHRhOiAtNCxcbiAgICAgIHNjb3JlRGVsdGE6IDYwLFxuICAgICAgaXNBY2N1cmF0ZTogZmFsc2UsXG4gICAgICBzbmFwc2hvdCxcbiAgICB9O1xuICB9XG5cbiAgLy8gUnVsZSAzOiBDYWxsaW5nIGEgd2lubmVyIHdoZW4gQ0lzIGRvIE5PVCBvdmVybGFwXG4gIGlmIChjYWxsID09PSB0cnVlTGVhZGVyKSB7XG4gICAgY29uc3QgbG93QmlhcyA9IHNuYXBzaG90LmJpYXNQcCA8PSAzLjA7XG4gICAgY29uc3QgZXN0aW1hdGVFcnIgPSBNYXRoLmFicyhzbmFwc2hvdC53ZWlnaHRlZFZhbmNlUGN0IC0gc25hcHNob3QudHJ1ZVZhbmNlUGN0KTtcbiAgICBjb25zdCBpc0dvbGQgPSBsb3dCaWFzICYmIGVzdGltYXRlRXJyIDw9IDIuMDtcbiAgICByZXR1cm4ge1xuICAgICAgY2FsbCxcbiAgICAgIGdyYWRlOiBpc0dvbGQgPyAnZ29sZCcgOiAnYWNjdXJhdGUnLFxuICAgICAgaGVhZGxpbmU6IGlzR29sZFxuICAgICAgICA/ICdQUkVDSVNJT04gUFJPSkVDVElPTiBcdTAwQjcgR09MRCBBQ0NVUkFDWSdcbiAgICAgICAgOiAnQUNDVVJBVEUgUkFDRSBQUk9KRUNUSU9OJyxcbiAgICAgIHN1bW1hcnk6IGBDbGVhbiBDSSBzZXBhcmF0aW9uIGF0IG49JHtzbmFwc2hvdC5zYW1wbGVTaXplfSAoXHUwMEIxJHtzbmFwc2hvdC5tb2UudG9GaXhlZCgxKX0lIE1vRSkuIFdlaWdodGVkIGVzdGltYXRlICgke3NuYXBzaG90LndlaWdodGVkVmFuY2VQY3QudG9GaXhlZCgxKX0lKSBsYW5kZWQgd2l0aGluICR7ZXN0aW1hdGVFcnIudG9GaXhlZCgxKX0gcHRzIG9mIHRydWUgZWxlY3RvcmF0ZSAoJHtzbmFwc2hvdC50cnVlVmFuY2VQY3QudG9GaXhlZCgxKX0lKS5gLFxuICAgICAgY3JlZGliaWxpdHlEZWx0YTogaXNHb2xkID8gMTUgOiAxMCxcbiAgICAgIHNjb3JlRGVsdGE6IChpc0dvbGQgPyAzNDAgOiAyNTApICsgc3BlZWRCb251cyxcbiAgICAgIGlzQWNjdXJhdGU6IHRydWUsXG4gICAgICBzbmFwc2hvdCxcbiAgICB9O1xuICB9XG5cbiAgLy8gQ2FsbGVkIHdyb25nIGxlYWRlciBkdWUgdG8gdW5jYWxpYnJhdGVkIG5vbi1yZXNwb25zZSBiaWFzXG4gIHJldHVybiB7XG4gICAgY2FsbCxcbiAgICBncmFkZTogJ21pc2NhbGwnLFxuICAgIGhlYWRsaW5lOiAnQklBU0VEIE1JUy1DQUxMIFx1MDBCNyBOT04tUkVTUE9OU0UgU0tFVycsXG4gICAgc3VtbWFyeTogYFVuY29ycmVjdGVkIGRlbW9ncmFwaGljIGJpYXMgKCR7c25hcHNob3QuYmlhc1BwLnRvRml4ZWQoMSl9cHApIHNrZXdlZCB5b3VyIGVzdGltYXRlIHRvICR7c25hcHNob3Qud2VpZ2h0ZWRWYW5jZVBjdC50b0ZpeGVkKDEpfSUgdnMgdHJ1ZSAke3NuYXBzaG90LnRydWVWYW5jZVBjdC50b0ZpeGVkKDEpfSUuIFdlaWdodCB1bmRlci1yZXNwb25kaW5nIHN0cmF0YSBiZWZvcmUgcHJvamVjdGluZyFgLFxuICAgIGNyZWRpYmlsaXR5RGVsdGE6IC0yMixcbiAgICBzY29yZURlbHRhOiAwLFxuICAgIGlzQWNjdXJhdGU6IGZhbHNlLFxuICAgIHNuYXBzaG90LFxuICB9O1xufVxuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuIiwgImltcG9ydCB7IENBTkRJREFURVMsIE1BWF9TQU1QTEVfU0laRSwgTUlOX1NBTVBMRV9TSVpFLCBST1VORFMsIFNBTVBMRV9TVEVQLCBUVVRPUklBTF9USVBTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IFNUUkFUVU1fSURTLCBtYXhBZmZvcmRhYmxlU2FtcGxlU2l6ZSB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7XG4gIENhbGxFdmFsdWF0aW9uLFxuICBDYW5kaWRhdGVEaXNwdXRlLFxuICBFZGl0b3JpYWxDYWxsLFxuICBQb2xsU25hcHNob3QsXG4gIFJvdW5kQ29uZmlnLFxuICBSb3VuZFJlY29yZCxcbiAgU2F2ZWRSZWNvcmRzLFxuICBTY3JlZW5Nb2RlLFxuICBTdHJhdHVtSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJVmlld1N0YXRlIHtcbiAgc2NyZWVuOiBTY3JlZW5Nb2RlO1xuICByb3VuZEluZGV4OiBudW1iZXI7XG4gIHJvdW5kOiBSb3VuZENvbmZpZztcbiAgY3JlZGliaWxpdHk6IG51bWJlcjtcbiAgYnVkZ2V0OiBudW1iZXI7XG4gIHNjb3JlOiBudW1iZXI7XG4gIHRpbWVSZW1haW5pbmc6IG51bWJlcjtcbiAgc25hcHNob3Q6IFBvbGxTbmFwc2hvdDtcbiAgd2VpZ2h0czogUmVjb3JkPFN0cmF0dW1JZCwgbnVtYmVyPjtcbiAgbmV3c1RyaWdnZXJlZDogYm9vbGVhbjtcbiAgdHV0b3JpYWxEaXNtaXNzZWQ6IGJvb2xlYW47XG4gIG11dGVkOiBib29sZWFuO1xuICByZWNvcmRzOiBSb3VuZFJlY29yZFtdO1xuICBsYXN0RXZhbHVhdGlvbjogQ2FsbEV2YWx1YXRpb24gfCBudWxsO1xuICBhY3RpdmVEaXNwdXRlOiBDYW5kaWRhdGVEaXNwdXRlIHwgbnVsbDtcbiAgZGlzcHV0ZVRpbWVSZW1haW5pbmc6IG51bWJlcjtcbiAgZGlzcHV0ZVJlc3VsdDogeyB3b246IGJvb2xlYW47IG1lc3NhZ2U6IHN0cmluZyB9IHwgbnVsbDtcbiAgc2F2ZWRSZWNvcmRzOiBTYXZlZFJlY29yZHM7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblNhbXBsZVNpemVDaGFuZ2U6IChuOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uV2VpZ2h0Q2hhbmdlOiAoc3RyYXR1bUlkOiBTdHJhdHVtSWQsIHZhbHVlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmVzZXRXZWlnaHRzOiAoKSA9PiB2b2lkO1xuICBvbk1ha2VDYWxsOiAoY2FsbDogRWRpdG9yaWFsQ2FsbCkgPT4gdm9pZDtcbiAgb25EaXNwdXRlQ2hvaWNlOiAob3B0aW9uSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25OZXh0Um91bmQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9VSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGFuZGxlcnM6IFVJSGFuZGxlcnM7XG4gIHByaXZhdGUgbGFzdFNjcmVlbjogU2NyZWVuTW9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RSb3VuZElkID0gLTE7XG4gIHByaXZhdGUgbGFzdE5ld3NTdGF0ZSA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3REaXNwdXRlUmVzdWx0S2V5ID0gJyc7XG4gIHByaXZhdGUgbGFzdFR1dG9yaWFsRGlzbWlzc2VkID0gZmFsc2U7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZzIGZvciBzbW9vdGggNjBIeiB1cGRhdGVzIHdpdGhvdXQgcmVidWlsZGluZyBpbnB1dCBlbGVtZW50cyB3aGlsZSBkcmFnZ2luZ1xuICBwcml2YXRlIHJlZnM6IFJlY29yZDxzdHJpbmcsIEhUTUxFbGVtZW50IHwgbnVsbD4gPSB7fTtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgaGFuZGxlcnM6IFVJSGFuZGxlcnMpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuaGFuZGxlcnMgPSBoYW5kbGVycztcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogVUlWaWV3U3RhdGUsIGZvcmNlUmVidWlsZCA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgZGlzcHV0ZUtleSA9IHN0YXRlLmRpc3B1dGVSZXN1bHRcbiAgICAgID8gYCR7c3RhdGUuZGlzcHV0ZVJlc3VsdC53b259OiR7c3RhdGUuZGlzcHV0ZVJlc3VsdC5tZXNzYWdlfWBcbiAgICAgIDogJyc7XG4gICAgY29uc3Qgc3RydWN0dXJlQ2hhbmdlZCA9XG4gICAgICBmb3JjZVJlYnVpbGQgfHxcbiAgICAgIHN0YXRlLnNjcmVlbiAhPT0gdGhpcy5sYXN0U2NyZWVuIHx8XG4gICAgICBzdGF0ZS5yb3VuZC5pZCAhPT0gdGhpcy5sYXN0Um91bmRJZCB8fFxuICAgICAgc3RhdGUubmV3c1RyaWdnZXJlZCAhPT0gdGhpcy5sYXN0TmV3c1N0YXRlIHx8XG4gICAgICBkaXNwdXRlS2V5ICE9PSB0aGlzLmxhc3REaXNwdXRlUmVzdWx0S2V5IHx8XG4gICAgICBzdGF0ZS50dXRvcmlhbERpc21pc3NlZCAhPT0gdGhpcy5sYXN0VHV0b3JpYWxEaXNtaXNzZWQ7XG5cbiAgICBpZiAoc3RydWN0dXJlQ2hhbmdlZCkge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc3RhdGUuc2NyZWVuO1xuICAgICAgdGhpcy5sYXN0Um91bmRJZCA9IHN0YXRlLnJvdW5kLmlkO1xuICAgICAgdGhpcy5sYXN0TmV3c1N0YXRlID0gc3RhdGUubmV3c1RyaWdnZXJlZDtcbiAgICAgIHRoaXMubGFzdERpc3B1dGVSZXN1bHRLZXkgPSBkaXNwdXRlS2V5O1xuICAgICAgdGhpcy5sYXN0VHV0b3JpYWxEaXNtaXNzZWQgPSBzdGF0ZS50dXRvcmlhbERpc21pc3NlZDtcbiAgICAgIHRoaXMuYnVpbGRTY3JlZW4oc3RhdGUpO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5wYXRjaFBsYXlpbmdUZWxlbWV0cnkoc3RhdGUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAnZGlzcHV0ZScpIHtcbiAgICAgIHRoaXMucGF0Y2hEaXNwdXRlVGltZXIoc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTY3JlZW4oc3RhdGU6IFVJVmlld1N0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5yZWZzID0ge307XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyVGl0bGVIVE1MKHN0YXRlKTtcbiAgICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJzdGFydFwiXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0R2FtZSgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwibXV0ZVwiXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlckdhbWVPdmVySFRNTChzdGF0ZSk7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwicmVzdGFydFwiXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblJlc3RhcnRHYW1lKCk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQbGF5aW5nLCBEaXNwdXRlLCBvciBGZWVkYmFjayBhbGwgc2hhcmUgdGhlIGxpdmUgc3R1ZGlvIHdvcmtzcGFjZSBzaGVsbFxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3R1ZGlvLXNoZWxsXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJUb3BCYXJIVE1MKHN0YXRlKX1cbiAgICAgICAgPG1haW4gY2xhc3M9XCJzdHVkaW8tZ3JpZFwiPlxuICAgICAgICAgICR7dGhpcy5yZW5kZXJMZWZ0UGFuZWxIVE1MKHN0YXRlKX1cbiAgICAgICAgICAke3RoaXMucmVuZGVyQ2VudGVyUGFuZWxIVE1MKHN0YXRlKX1cbiAgICAgICAgICAke3RoaXMucmVuZGVyUmlnaHRQYW5lbEhUTUwoc3RhdGUpfVxuICAgICAgICA8L21haW4+XG4gICAgICAgICR7c3RhdGUuc2NyZWVuID09PSAnZGlzcHV0ZScgJiYgc3RhdGUuYWN0aXZlRGlzcHV0ZSA/IHRoaXMucmVuZGVyRGlzcHV0ZU1vZGFsSFRNTChzdGF0ZSkgOiAnJ31cbiAgICAgICAgJHtzdGF0ZS5zY3JlZW4gPT09ICdmZWVkYmFjaycgJiYgc3RhdGUubGFzdEV2YWx1YXRpb24gPyB0aGlzLnJlbmRlckZlZWRiYWNrTW9kYWxIVE1MKHN0YXRlKSA6ICcnfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuYmluZFBsYXlpbmdFdmVudHMoKTtcbiAgICB0aGlzLmNhY2hlUGxheWluZ1JlZnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVIVE1MKHN0YXRlOiBVSVZpZXdTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgaGFzUmVjb3JkID0gc3RhdGUuc2F2ZWRSZWNvcmRzLmdhbWVzQ29tcGxldGVkID4gMDtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXRvcGJhclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsaXZlLWJhZGdlXCI+PHNwYW4gY2xhc3M9XCJsaXZlLWRvdFwiPjwvc3Bhbj5NRVJJRElBTiBDSVZJQyBQT0xMSU5HIElOU1RJVFVURTwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGRhdGEtYWN0aW9uPVwibXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgYXVkaW9cIj5cbiAgICAgICAgICAgICR7c3RhdGUubXV0ZWQgPyAnQVVESU8gT0ZGJyA6ICdBVURJTyBPTid9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWtpY2tlclwiPk5PTlBBUlRJU0FOIEVMRUNUSU9OIEFOQUxZVElDUyBMQUI8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+U1RBVElTVElDQUxMWSBUSUVEPC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICBDYWxpYnJhdGUgc3RyYXRpZmllZCBzYW1wbGVzLCBuZXV0cmFsaXplIG5vbi1yZXNwb25zZSBiaWFzLCBhbmQgcmVwb3J0IGhvbmVzdCA5NSUgY29uZmlkZW5jZSBpbnRlcnZhbHMgYmVmb3JlIG1vcm5pbmcgYnJvYWRjYXN0IGRlYWRsaW5lcy5cbiAgICAgICAgICA8L3A+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhclwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLW51bVwiPk1vRSBcdTIyNDggOTggLyBcdTIyMUFuPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItZGVzY1wiPkV4cGFuZCBzYW1wbGUgc2l6ZSA8c3Ryb25nPm48L3N0cm9uZz4gdG8gbmFycm93IGVycm9yIGJhcnM8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhclwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLW51bVwiPldFSUdIVCBTVFJBVEE8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1kZXNjXCI+Q29ycmVjdCBzaWxlbnQgcnVyYWwgJmFtcDsgb25saW5lIGNvaG9ydCBza2V3PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXJcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1udW1cIj5IT05FU1QgQ0FMTFM8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1kZXNjXCI+RmxhZyBTdGF0aXN0aWNhbCBUaWVzIHdoZW4gaW50ZXJ2YWxzIG92ZXJsYXA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWN0YVwiIGRhdGEtYWN0aW9uPVwic3RhcnRcIj5MQVVOQ0ggUE9MTElORyBERVNLPC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoYXNSZWNvcmRcbiAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwicmVjb3JkLXBpbGxcIj5CRVNUIFNDT1JFOiA8c3Bhbj4ke3N0YXRlLnNhdmVkUmVjb3Jkcy5iZXN0U2NvcmV9PC9zcGFuPiBcdTAwQjcgQkVTVCBBQ0NVUkFDWTogPHNwYW4+JHtzdGF0ZS5zYXZlZFJlY29yZHMuYmVzdEFjY3VyYWN5UGN0fSU8L3NwYW4+PC9kaXY+YFxuICAgICAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJyZWNvcmQtcGlsbFwiPjYgUkVHSU9OUyBcdTAwQjcgVkFOQ0UgKENJVklDIFVOSVRZKSB2cyBUSE9STkUgKFJFRk9STSBDT0FMSVRJT04pPC9kaXY+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvcEJhckhUTUwoc3RhdGU6IFVJVmlld1N0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBjcmVkQ29sb3IgPVxuICAgICAgc3RhdGUuY3JlZGliaWxpdHkgPj0gNzAgPyAnIzIyZDNlZScgOiBzdGF0ZS5jcmVkaWJpbGl0eSA+PSA0NSA/ICcjZjU5ZTBiJyA6ICcjZjQzZjVlJztcbiAgICByZXR1cm4gYFxuICAgICAgPGhlYWRlciBjbGFzcz1cInRvcC1odWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1icmFuZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGl2ZS1kb3RcIj48L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC10aXRsZS1ncm91cFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtYnJhbmQtbmFtZVwiPlNUQVRJU1RJQ0FMTFkgVElFRDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWRheS1iYWRnZVwiPiR7c3RhdGUucm91bmQuZGF5TGFiZWx9IFx1MDBCNyA8c3Ryb25nPiR7c3RhdGUucm91bmQucmVnaW9uTmFtZS50b1VwcGVyQ2FzZSgpfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1tZXRyaWNzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkNSRURJQklMSVRZPC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNyZWQtd3JhcFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3JlZC10cmFja1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcmVkLWZpbGxcIiBpZD1cInJlZi1jcmVkLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7c3RhdGUuY3JlZGliaWxpdHl9JTtiYWNrZ3JvdW5kOiR7Y3JlZENvbG9yfVwiPjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsIG1vbm9cIiBpZD1cInJlZi1jcmVkLXZhbFwiPiR7c3RhdGUuY3JlZGliaWxpdHl9JTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkJVREdFVDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbCBtb25vIGFjY2VudC1nb2xkXCIgaWQ9XCJyZWYtYnVkZ2V0LXZhbFwiPiQke3N0YXRlLmJ1ZGdldC50b0xvY2FsZVN0cmluZygpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5TQ09SRTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbCBtb25vXCIgaWQ9XCJyZWYtc2NvcmUtdmFsXCI+JHtzdGF0ZS5zY29yZX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXQgZGVhZGxpbmUtc3RhdFwiIGlkPVwicmVmLWRlYWRsaW5lLWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5ERUFETElORTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbCBtb25vXCIgaWQ9XCJyZWYtZGVhZGxpbmUtdmFsXCI+JHtNYXRoLmNlaWwoc3RhdGUudGltZVJlbWFpbmluZyl9czwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0biBtdXRlLWJ0blwiIGRhdGEtYWN0aW9uPVwibXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgYXVkaW9cIiBpZD1cInJlZi1tdXRlLWJ0blwiPlxuICAgICAgICAgICAgJHtzdGF0ZS5tdXRlZCA/ICdNVVRFRCcgOiAnU09VTkQnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxlZnRQYW5lbEhUTUwoc3RhdGU6IFVJVmlld1N0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBtYXhOID0gbWF4QWZmb3JkYWJsZVNhbXBsZVNpemUoc3RhdGUuYnVkZ2V0KTtcbiAgICBjb25zdCBzbmFwID0gc3RhdGUuc25hcHNob3Q7XG4gICAgY29uc3QgZGlhbHNIVE1MID0gUk9VTkRTLm1hcCgociwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByZWMgPSBzdGF0ZS5yZWNvcmRzLmZpbmQoKHgpID0+IHgucm91bmRJZCA9PT0gci5pZCk7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGlkeCA9PT0gc3RhdGUucm91bmRJbmRleDtcbiAgICAgIGxldCBzdHJva2UgPSAnIzMzNDE1NSc7XG4gICAgICBsZXQgYmFkZ2UgPSByLnJlZ2lvbkNvZGU7XG4gICAgICBpZiAocmVjKSB7XG4gICAgICAgIGlmICghcmVjLmlzQWNjdXJhdGUpIHN0cm9rZSA9ICcjZjQzZjVlJztcbiAgICAgICAgZWxzZSBpZiAocmVjLmNhbGwgPT09ICd2YW5jZScpIHN0cm9rZSA9ICcjMjJkM2VlJztcbiAgICAgICAgZWxzZSBpZiAocmVjLmNhbGwgPT09ICd0aG9ybmUnKSBzdHJva2UgPSAnI2Y1OWUwYic7XG4gICAgICAgIGVsc2Ugc3Ryb2tlID0gJyNhNzhiZmEnO1xuICAgICAgfSBlbHNlIGlmIChpc0FjdGl2ZSkge1xuICAgICAgICBzdHJva2UgPSAnIzM4YmRmOCc7XG4gICAgICB9XG4gICAgICBjb25zdCBkYXNoT2Zmc2V0ID0gcmVjID8gMCA6IGlzQWN0aXZlID8gMjggOiA4ODtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWdpb24tZGlhbCAke2lzQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ30gJHtyZWMgPyAnZG9uZScgOiAnJ31cIiB0aXRsZT1cIiR7ci5yZWdpb25OYW1lfVwiPlxuICAgICAgICAgIDxzdmcgdmlld0JveD1cIjAgMCA0MCA0MFwiIGNsYXNzPVwiZGlhbC1zdmdcIj5cbiAgICAgICAgICAgIDxjaXJjbGUgY3g9XCIyMFwiIGN5PVwiMjBcIiByPVwiMTVcIiBjbGFzcz1cImRpYWwtYmdcIiAvPlxuICAgICAgICAgICAgPGNpcmNsZSBjeD1cIjIwXCIgY3k9XCIyMFwiIHI9XCIxNVwiIGNsYXNzPVwiZGlhbC1yaW5nXCIgc3R5bGU9XCJzdHJva2U6JHtzdHJva2V9O3N0cm9rZS1kYXNob2Zmc2V0OiR7ZGFzaE9mZnNldH1cIiAvPlxuICAgICAgICAgIDwvc3ZnPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZGlhbC1jb2RlIG1vbm9cIj4ke2JhZGdlfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgY29uc3QgcHJlc2V0cyA9IFsxMDAsIDQwMCwgOTAwLCAxNjAwLCAyNTAwXTtcblxuICAgIHJldHVybiBgXG4gICAgICA8c2VjdGlvbiBjbGFzcz1cInBhbmVsIHBhbmVsLWxlZnRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5SRUdJT04gRElBTFM8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1zdWIgbW9ub1wiPiR7c3RhdGUucm91bmRJbmRleCArIDF9LyR7Uk9VTkRTLmxlbmd0aH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGlhbHMtcm93XCI+JHtkaWFsc0hUTUx9PC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwicmVnaW9uLWJyaWVmaW5nXCI+JHtzdGF0ZS5yb3VuZC5icmllZmluZ308L3A+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRpdmlkZXJcIj48L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC10aXRsZVwiPlNBTVBMRSBTSVpFIChuKTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLXN1YiBtb25vIGFjY2VudC1jeWFuXCIgaWQ9XCJyZWYtbi1yZWFkb3V0XCI+biA9ICR7c25hcC5zYW1wbGVTaXplfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZS1rcGktcm93XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3BpLWxhYmVsXCI+OTUlIE1vRTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3BpLXZhbHVlIG1vbm9cIiBpZD1cInJlZi1tb2UtdmFsXCI+XHUwMEIxJHtzbmFwLm1vZS50b0ZpeGVkKDEpfSU8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3BpLWxhYmVsXCI+V0FWRSBDT1NUPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktdmFsdWUgbW9ubyBhY2NlbnQtZ29sZFwiIGlkPVwicmVmLWNvc3QtdmFsXCI+JCR7c25hcC5zYW1wbGVDb3N0fTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci13cmFwXCI+XG4gICAgICAgICAgPGlucHV0XG4gICAgICAgICAgICB0eXBlPVwicmFuZ2VcIlxuICAgICAgICAgICAgaWQ9XCJyZWYtbi1zbGlkZXJcIlxuICAgICAgICAgICAgY2xhc3M9XCJzdHVkaW8tc2xpZGVyIGN5YW4tc2xpZGVyXCJcbiAgICAgICAgICAgIG1pbj1cIiR7TUlOX1NBTVBMRV9TSVpFfVwiXG4gICAgICAgICAgICBtYXg9XCIke01BWF9TQU1QTEVfU0laRX1cIlxuICAgICAgICAgICAgc3RlcD1cIiR7U0FNUExFX1NURVB9XCJcbiAgICAgICAgICAgIHZhbHVlPVwiJHtzbmFwLnNhbXBsZVNpemV9XCJcbiAgICAgICAgICAgIGFyaWEtbGFiZWw9XCJTYW1wbGUgc2l6ZSBuXCJcbiAgICAgICAgICAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItdGlja3MgbW9ub1wiPlxuICAgICAgICAgICAgPHNwYW4+MTAwIChcdTAwQjE5LjglKTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPjkwMCAoXHUwMEIxMy4zJSk8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4yNTAwIChcdTAwQjEyLjAlKTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByZXNldC1yb3dcIj5cbiAgICAgICAgICAke3ByZXNldHNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChuKSA9PiBgXG4gICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgIGNsYXNzPVwicHJlc2V0LWNoaXAgbW9ubyAke3NuYXAuc2FtcGxlU2l6ZSA9PT0gbiA/ICdhY3RpdmUnIDogJyd9XCJcbiAgICAgICAgICAgICAgZGF0YS1wcmVzZXQtbj1cIiR7bn1cIlxuICAgICAgICAgICAgICAke24gPiBtYXhOID8gJ2Rpc2FibGVkJyA6ICcnfVxuICAgICAgICAgICAgPiR7bn08L2J1dHRvbj5cbiAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaXZpZGVyXCI+PC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5DT0hPUlQgUkVTUE9OU0UgUkFURVM8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1zdWIgbW9ub1wiPlBIT05FIHZzIE9OTElORTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGFubmVsLWJhcnNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbm5lbC1yb3dcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaGFubmVsLW1ldGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4+UGhvbmUgTGFuZGxpbmUvQ2VsbDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb25vXCIgaWQ9XCJyZWYtcGhvbmUtcmVzcFwiPiR7c25hcC5hdmdQaG9uZVJlc3BQY3QudG9GaXhlZCgwKX0lPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS1maWxsIHBob25lLWZpbGxcIiBpZD1cInJlZi1waG9uZS1iYXJcIiBzdHlsZT1cIndpZHRoOiR7c25hcC5hdmdQaG9uZVJlc3BQY3R9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNoYW5uZWwtcm93XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbm5lbC1tZXRhXCI+XG4gICAgICAgICAgICAgIDxzcGFuPk9ubGluZSBEaWdpdGFsIFBhbmVsPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vbm9cIiBpZD1cInJlZi1vbmxpbmUtcmVzcFwiPiR7c25hcC5hdmdPbmxpbmVSZXNwUGN0LnRvRml4ZWQoMCl9JTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktdHJhY2tcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktZmlsbCBvbmxpbmUtZmlsbFwiIGlkPVwicmVmLW9ubGluZS1iYXJcIiBzdHlsZT1cIndpZHRoOiR7c25hcC5hdmdPbmxpbmVSZXNwUGN0fSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvc2VjdGlvbj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDZW50ZXJQYW5lbEhUTUwoc3RhdGU6IFVJVmlld1N0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBzbmFwID0gc3RhdGUuc25hcHNob3Q7XG4gICAgY29uc3Qgc2hvd05ld3MgPSBzdGF0ZS5uZXdzVHJpZ2dlcmVkICYmIHN0YXRlLnJvdW5kLmJyZWFraW5nTmV3cztcbiAgICBjb25zdCBzaG93VHV0b3JpYWwgPSBzdGF0ZS5yb3VuZC5pZCA9PT0gMSAmJiAhc3RhdGUudHV0b3JpYWxEaXNtaXNzZWQ7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbCBwYW5lbC1jZW50ZXJcIj5cbiAgICAgICAgJHtcbiAgICAgICAgICBzaG93TmV3cyAmJiBzdGF0ZS5yb3VuZC5icmVha2luZ05ld3NcbiAgICAgICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2luZy1iYW5uZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYnJlYWtpbmctdGFnXCI+JHtzdGF0ZS5yb3VuZC5icmVha2luZ05ld3MudGFnfTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2luZy10ZXh0XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+JHtzdGF0ZS5yb3VuZC5icmVha2luZ05ld3MuaGVhZGxpbmV9PC9zdHJvbmc+IFx1MjAxNCAke3N0YXRlLnJvdW5kLmJyZWFraW5nTmV3cy5kZXRhaWx9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG5cbiAgICAgICAgJHtcbiAgICAgICAgICBzaG93VHV0b3JpYWxcbiAgICAgICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1iYW5uZXJcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1ib2R5XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC10aXRsZVwiPlFVSUNLLVNUQVJUIExBQiBHVUlERTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtc3RlcHNcIj5cbiAgICAgICAgICAgICAgICAke1RVVE9SSUFMX1RJUFMubWFwKCh0KSA9PiBgPHNwYW4+JHt0fTwvc3Bhbj5gKS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJkaXNtaXNzLWJ0blwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy10dXRvcmlhbFwiPkdPVCBJVDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cblxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC10aXRsZVwiPjk1JSBDT05GSURFTkNFIElOVEVSVkFMIEFSRU5BPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2ktc3RhdHVzLXBpbGwgbW9ubyAke3NuYXAuY2lPdmVybGFwID8gJ292ZXJsYXAnIDogJ3NlcGFyYXRlZCd9XCIgaWQ9XCJyZWYtY2ktcGlsbFwiPlxuICAgICAgICAgICAgJHtzbmFwLmNpT3ZlcmxhcCA/ICdJTlRFUlZBTFMgT1ZFUkxBUCcgOiAnSU5URVJWQUxTIFNFUEFSQVRFRCd9XG4gICAgICAgICAgPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktYXJlbmFcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktc2NhbGUgbW9ub1wiPlxuICAgICAgICAgICAgPHNwYW4+MzAlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4+NDAlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzY2FsZS1taWRcIj41MCU8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj42MCU8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj43MCU8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktY2hhcnQtYXJlYVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNpLW1pZGxpbmVcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaS1vdmVybGFwLWJhbmRcIiBpZD1cInJlZi1vdmVybGFwLWJhbmRcIj48L2Rpdj5cblxuICAgICAgICAgICAgPCEtLSBDYW5kaWRhdGUgQTogRWxlbmEgVmFuY2UgLS0+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktY2FuZGlkYXRlLXJvd1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktY2FuZC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1pZGVudFwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLXN3YXRjaFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke0NBTkRJREFURVMudmFuY2UuY29sb3J9XCI+PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLW5hbWVcIj4ke0NBTkRJREFURVMudmFuY2UubmFtZX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhbmQtcGFydHlcIj4ke0NBTkRJREFURVMudmFuY2UucGFydHl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYW5kLW51bWJlcnMgbW9ub1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLXBjdCBhY2NlbnQtY3lhblwiIGlkPVwicmVmLXZhbmNlLXBjdFwiPiR7c25hcC53ZWlnaHRlZFZhbmNlUGN0LnRvRml4ZWQoMSl9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FuZC1yYW5nZVwiIGlkPVwicmVmLXZhbmNlLXJhbmdlXCI+WyR7c25hcC52YW5jZUNJWzBdLnRvRml4ZWQoMSl9JSBcdTIwMTMgJHtzbmFwLnZhbmNlQ0lbMV0udG9GaXhlZCgxKX0lXTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaS10cmFja1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaS1yYXctbWFya2VyIHZhbmNlLXJhd1wiIGlkPVwicmVmLXZhbmNlLXJhd1wiIHRpdGxlPVwiUmF3IFVud2VpZ2h0ZWQgRXN0aW1hdGVcIj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktYmFyIHZhbmNlLWJhclwiIGlkPVwicmVmLXZhbmNlLWJhclwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaS1jYXAgbGVmdFwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2ktZG90XCI+PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaS1jYXAgcmlnaHRcIj48L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDwhLS0gQ2FuZGlkYXRlIEI6IE1hcmN1cyBUaG9ybmUgLS0+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktY2FuZGlkYXRlLXJvd1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktY2FuZC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1pZGVudFwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLXN3YXRjaFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke0NBTkRJREFURVMudGhvcm5lLmNvbG9yfVwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FuZC1uYW1lXCI+JHtDQU5ESURBVEVTLnRob3JuZS5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FuZC1wYXJ0eVwiPiR7Q0FORElEQVRFUy50aG9ybmUucGFydHl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYW5kLW51bWJlcnMgbW9ub1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLXBjdCBhY2NlbnQtZ29sZFwiIGlkPVwicmVmLXRob3JuZS1wY3RcIj4ke3NuYXAud2VpZ2h0ZWRUaG9ybmVQY3QudG9GaXhlZCgxKX0lPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLXJhbmdlXCIgaWQ9XCJyZWYtdGhvcm5lLXJhbmdlXCI+WyR7c25hcC50aG9ybmVDSVswXS50b0ZpeGVkKDEpfSUgXHUyMDEzICR7c25hcC50aG9ybmVDSVsxXS50b0ZpeGVkKDEpfSVdPC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNpLXRyYWNrXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNpLXJhdy1tYXJrZXIgdGhvcm5lLXJhd1wiIGlkPVwicmVmLXRob3JuZS1yYXdcIiB0aXRsZT1cIlJhdyBVbndlaWdodGVkIEVzdGltYXRlXCI+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNpLWJhciB0aG9ybmUtYmFyXCIgaWQ9XCJyZWYtdGhvcm5lLWJhclwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaS1jYXAgbGVmdFwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2ktZG90XCI+PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaS1jYXAgcmlnaHRcIj48L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2ktbGVnZW5kXCI+XG4gICAgICAgICAgICA8c3Bhbj48aSBjbGFzcz1cImxlZ2VuZC1kaWFtb25kXCI+PC9pPiBSYXcgVW53ZWlnaHRlZDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPjxpIGNsYXNzPVwibGVnZW5kLWJhclwiPjwvaT4gV2VpZ2h0ZWQgOTUlIENJIChcdTAwQjFNb0UpPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb25vXCIgaWQ9XCJyZWYtcmF3LXZzLXdlaWdodGVkXCI+XG4gICAgICAgICAgICAgIFJBVzogJHtzbmFwLnJhd1ZhbmNlUGN0LnRvRml4ZWQoMSl9JSAvICR7c25hcC5yYXdUaG9ybmVQY3QudG9GaXhlZCgxKX0lXG4gICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJlZGl0b3JpYWwtZGVza1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLWxhYmVsXCI+RURJVE9SSUFMIENBTEwgXHUwMEI3IExPQ0sgJmFtcDsgUFVCTElTSCBCRUZPUkUgREVBRExJTkU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsbC1idXR0b25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2FsbC1idG4gY2FsbC12YW5jZVwiIGRhdGEtY2FsbD1cInZhbmNlXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1rZXkgbW9ub1wiPjE8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1tYWluXCI+Q0FMTDogVkFOQ0U8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1zdWJcIj5DaXZpYyBVbml0eTwvc3Bhbj5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNhbGwtYnRuIGNhbGwtdGllXCIgZGF0YS1jYWxsPVwidGllXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1rZXkgbW9ub1wiPjI8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1tYWluXCI+U1RBVElTVElDQUwgVElFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhbGwtc3ViXCI+T3ZlcmxhcHBpbmcgQ0lzPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2FsbC1idG4gY2FsbC10aG9ybmVcIiBkYXRhLWNhbGw9XCJ0aG9ybmVcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYWxsLWtleSBtb25vXCI+Mzwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYWxsLW1haW5cIj5DQUxMOiBUSE9STkU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbC1zdWJcIj5SZWZvcm0gQ29hbGl0aW9uPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJpZ2h0UGFuZWxIVE1MKHN0YXRlOiBVSVZpZXdTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3Qgc25hcCA9IHN0YXRlLnNuYXBzaG90O1xuICAgIGNvbnN0IHN0cmF0YUhUTUwgPSBTVFJBVFVNX0lEUy5tYXAoKGlkKSA9PiB7XG4gICAgICBjb25zdCBtID0gc25hcC5zdHJhdGFbaWRdO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0cmF0dW0tY2FyZFwiIGlkPVwicmVmLXN0cmF0dW0tY2FyZC0ke2lkfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdHJhdHVtLXRvcFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0cmF0dW0tdGl0bGUtd3JhcFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0cmF0dW0tbmFtZVwiPiR7bS5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RyYXR1bS1zdGF0dXMgJHttLnN0YXR1c31cIiBpZD1cInJlZi1zdC1zdGF0dXMtJHtpZH1cIj5cbiAgICAgICAgICAgICAgICAke20uc3RhdHVzID09PSAnYmFsYW5jZWQnID8gJ0JBTEFOQ0VEJyA6IG0uc3RhdHVzID09PSAndW5kZXInID8gJ1VOREVSLVdFSUdIVEVEJyA6ICdPVkVSLVdFSUdIVEVEJ31cbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0cmF0dW0tbXVsdCBtb25vXCIgaWQ9XCJyZWYtc3QtbXVsdC0ke2lkfVwiPiR7bS53ZWlnaHRNdWx0aXBsaWVyLnRvRml4ZWQoMil9XHUwMEQ3PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0cmF0dW0tbnVtYmVycyBtb25vXCI+XG4gICAgICAgICAgICA8c3Bhbj5DZW5zdXM6IDxzdHJvbmc+JHttLmNlbnN1c1BjdC50b0ZpeGVkKDApfSU8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5SYXc6IDxzdHJvbmcgaWQ9XCJyZWYtc3QtcmF3LSR7aWR9XCI+JHttLnJhd1NhbXBsZVBjdC50b0ZpeGVkKDApfSU8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5XZWlnaHRlZDogPHN0cm9uZyBjbGFzcz1cImFjY2VudC1jeWFuXCIgaWQ9XCJyZWYtc3Qtdy0ke2lkfVwiPiR7bS53ZWlnaHRlZFBjdC50b0ZpeGVkKDEpfSU8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtdHJhY2tcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS1yYXdcIiBpZD1cInJlZi1zdC1yYXdiYXItJHtpZH1cIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5taW4oMTAwLCBtLnJhd1NhbXBsZVBjdCAqIDEuNCl9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXdlaWdodGVkXCIgaWQ9XCJyZWYtc3Qtd2Jhci0ke2lkfVwiIHN0eWxlPVwid2lkdGg6JHtNYXRoLm1pbigxMDAsIG0ud2VpZ2h0ZWRQY3QgKiAxLjQpfSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS10YXJnZXQtcGluXCIgc3R5bGU9XCJsZWZ0OiR7TWF0aC5taW4oOTYsIG0uY2Vuc3VzUGN0ICogMS40KX0lXCIgdGl0bGU9XCJDZW5zdXMgVGFyZ2V0ICR7bS5jZW5zdXNQY3QudG9GaXhlZCgwKX0lXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8aW5wdXRcbiAgICAgICAgICAgIHR5cGU9XCJyYW5nZVwiXG4gICAgICAgICAgICBjbGFzcz1cInN0dWRpby1zbGlkZXIgd2VpZ2h0LXNsaWRlclwiXG4gICAgICAgICAgICBkYXRhLXN0cmF0dW09XCIke2lkfVwiXG4gICAgICAgICAgICBpZD1cInJlZi1zdC1zbGlkZXItJHtpZH1cIlxuICAgICAgICAgICAgbWluPVwiMC4zMFwiXG4gICAgICAgICAgICBtYXg9XCIzLjUwXCJcbiAgICAgICAgICAgIHN0ZXA9XCIwLjA1XCJcbiAgICAgICAgICAgIHZhbHVlPVwiJHttLndlaWdodE11bHRpcGxpZXIudG9GaXhlZCgyKX1cIlxuICAgICAgICAgICAgYXJpYS1sYWJlbD1cIiR7bS5sYWJlbH0gd2VpZ2h0IG11bHRpcGxpZXJcIlxuICAgICAgICAgIC8+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RyYXR1bS1yZXNwIG1vbm9cIj5cbiAgICAgICAgICAgIDxzcGFuPlBob25lOiA8c3Ryb25nIGlkPVwicmVmLXN0LXBob25lLSR7aWR9XCI+JHttLnBob25lUmVzcFBjdC50b0ZpeGVkKDApfSU8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5PbmxpbmU6IDxzdHJvbmcgaWQ9XCJyZWYtc3Qtb25saW5lLSR7aWR9XCI+JHttLm9ubGluZVJlc3BQY3QudG9GaXhlZCgwKX0lPC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbCBwYW5lbC1yaWdodFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC10aXRsZVwiPkRFTU9HUkFQSElDIFdFSUdIVElORzwvc3Bhbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicmVzZXQtYnRuIG1vbm9cIiBkYXRhLWFjdGlvbj1cInJlc2V0LXdlaWdodHNcIj5SRVNFVCAxLjBcdTAwRDc8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJpYXMtYmFubmVyICR7c25hcC5iaWFzTGV2ZWx9XCIgaWQ9XCJyZWYtYmlhcy1iYW5uZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpYXMtbGFiZWxcIj5OT04tUkVTUE9OU0UgQklBUzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpYXMtdmFsdWUgbW9ub1wiIGlkPVwicmVmLWJpYXMtdmFsXCI+JHtzbmFwLmJpYXNQcC50b0ZpeGVkKDEpfSBwcCBcdTAwQjcgJHtzbmFwLmJpYXNMZXZlbC50b1VwcGVyQ2FzZSgpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0cmF0YS1saXN0XCI+JHtzdHJhdGFIVE1MfTwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRpc3B1dGVNb2RhbEhUTUwoc3RhdGU6IFVJVmlld1N0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBkaXNwdXRlID0gc3RhdGUuYWN0aXZlRGlzcHV0ZTtcbiAgICBpZiAoIWRpc3B1dGUpIHJldHVybiAnJztcbiAgICBjb25zdCBzbmFwID0gc3RhdGUuc25hcHNob3Q7XG4gICAgY29uc3QgYWNjZW50ID0gZGlzcHV0ZS5jaGFsbGVuZ2VyID09PSAndmFuY2UnID8gQ0FORElEQVRFUy52YW5jZS5jb2xvciA6IENBTkRJREFURVMudGhvcm5lLmNvbG9yO1xuXG4gICAgaWYgKHN0YXRlLmRpc3B1dGVSZXN1bHQpIHtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIGRpc3B1dGUtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlciAke3N0YXRlLmRpc3B1dGVSZXN1bHQud29uID8gJ2dvb2QnIDogJ2JhZCd9XCI+XG4gICAgICAgICAgICAgICR7c3RhdGUuZGlzcHV0ZVJlc3VsdC53b24gPyAnTElWRSBGQUNULUNIRUNLIFZFUklGSUVEIFx1MDBCNyArMTAgQ1JFRElCSUxJVFknIDogJ0ZBQ1QtQ0hFQ0sgTUlTU0VEIFx1MDBCNyAtOCBDUkVESUJJTElUWSd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiZGlzcHV0ZS1yZXN1bHQtbXNnXCI+JHtzdGF0ZS5kaXNwdXRlUmVzdWx0Lm1lc3NhZ2V9PC9wPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktY3RhXCIgZGF0YS1hY3Rpb249XCJuZXh0LXJvdW5kXCI+VklFVyBST1VORCBSRVBPUlQ8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgZGlzcHV0ZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRpc3B1dGUtaGVhZGVyXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImJyZWFraW5nLXRhZ1wiPkxJVkUgQ0FORElEQVRFIERJU1BVVEU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRpc3B1dGUtdGltZXIgbW9ub1wiIGlkPVwicmVmLWRpc3B1dGUtdGltZXJcIj4ke01hdGguY2VpbChzdGF0ZS5kaXNwdXRlVGltZVJlbWFpbmluZyl9czwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGlzcHV0ZS1zcGVha2VyXCIgc3R5bGU9XCJjb2xvcjoke2FjY2VudH1cIj4ke2Rpc3B1dGUuY2hhbGxlbmdlclRpdGxlfTwvZGl2PlxuICAgICAgICAgIDxibG9ja3F1b3RlIGNsYXNzPVwiZGlzcHV0ZS1xdW90ZVwiPiR7ZGlzcHV0ZS5xdW90ZX08L2Jsb2NrcXVvdGU+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRpc3B1dGUtcHJvbXB0XCI+U2VsZWN0IHRoZSBtZXRob2RvbG9neSBldmlkZW5jZSB0aGF0IGRlZmVuZHMgeW91ciBzdHVkaW9cdTIwMTlzIHJlcG9ydDo8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGlzcHV0ZS1vcHRpb25zXCI+XG4gICAgICAgICAgICAke2Rpc3B1dGUub3B0aW9uc1xuICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgIChvcHQpID0+IGBcbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImRpc3B1dGUtb3B0LWJ0blwiIGRhdGEtZGlzcHV0ZS1vcHQ9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwib3B0LXRvcFwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJvcHQtdGl0bGVcIj4ke29wdC50aXRsZX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm9wdC1iYWRnZSBtb25vXCI+JHtvcHQubWV0cmljTGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJvcHQtdmFsdWUgbW9ub1wiPiR7b3B0Lm1ldHJpY1ZhbHVlKHNuYXApfTwvZGl2PlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRmVlZGJhY2tNb2RhbEhUTUwoc3RhdGU6IFVJVmlld1N0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBldiA9IHN0YXRlLmxhc3RFdmFsdWF0aW9uO1xuICAgIGlmICghZXYpIHJldHVybiAnJztcbiAgICBjb25zdCBzbmFwID0gZXYuc25hcHNob3Q7XG4gICAgY29uc3QgaXNHb29kID0gZXYuaXNBY2N1cmF0ZTtcbiAgICBjb25zdCBpc0xhc3RSb3VuZCA9IHN0YXRlLnJvdW5kSW5kZXggPj0gUk9VTkRTLmxlbmd0aCAtIDE7XG4gICAgY29uc3QgY3JlZFNpZ24gPSBldi5jcmVkaWJpbGl0eURlbHRhID49IDAgPyAnKycgOiAnJztcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgZmVlZGJhY2stY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXIgJHtpc0dvb2QgPyAnZ29vZCcgOiAnYmFkJ31cIj4ke2V2LmhlYWRsaW5lfTwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwiZmVlZGJhY2stc3VtbWFyeVwiPiR7ZXYuc3VtbWFyeX08L3A+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stY29tcGFyZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtY29sXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLWxhYmVsXCI+WU9VUiBXRUlHSFRFRCBFU1RJTUFURTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGFyZS12YWxzIG1vbm9cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImFjY2VudC1jeWFuXCI+VmFuY2UgJHtzbmFwLndlaWdodGVkVmFuY2VQY3QudG9GaXhlZCgxKX0lPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYWNjZW50LWdvbGRcIj5UaG9ybmUgJHtzbmFwLndlaWdodGVkVGhvcm5lUGN0LnRvRml4ZWQoMSl9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLXN1YiBtb25vXCI+biA9ICR7c25hcC5zYW1wbGVTaXplfSBcdTAwQjcgTW9FIFx1MDBCMSR7c25hcC5tb2UudG9GaXhlZCgxKX0lIFx1MDBCNyBCaWFzICR7c25hcC5iaWFzUHAudG9GaXhlZCgxKX1wcDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGFyZS1jb2xcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtbGFiZWxcIj5UUlVFIEVMRUNUT1JBVEUgUkVTVUxUPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLXZhbHMgbW9ub1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYWNjZW50LWN5YW5cIj5WYW5jZSAke3NuYXAudHJ1ZVZhbmNlUGN0LnRvRml4ZWQoMSl9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImFjY2VudC1nb2xkXCI+VGhvcm5lICR7c25hcC50cnVlVGhvcm5lUGN0LnRvRml4ZWQoMSl9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLXN1YiBtb25vXCI+UmF3IFVud2VpZ2h0ZWQgd2FzICR7c25hcC5yYXdWYW5jZVBjdC50b0ZpeGVkKDEpfSUgLyAke3NuYXAucmF3VGhvcm5lUGN0LnRvRml4ZWQoMSl9JTwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stZGVsdGFzIG1vbm9cIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiJHtldi5jcmVkaWJpbGl0eURlbHRhID49IDAgPyAnZ29vZCcgOiAnYmFkJ31cIj5DUkVESUJJTElUWSAke2NyZWRTaWdufSR7ZXYuY3JlZGliaWxpdHlEZWx0YX0lPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJhY2NlbnQtZ29sZFwiPlNDT1JFICske2V2LnNjb3JlRGVsdGF9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktY3RhXCIgZGF0YS1hY3Rpb249XCJuZXh0LXJvdW5kXCI+XG4gICAgICAgICAgICAke2lzTGFzdFJvdW5kID8gJ1ZJRVcgRUxFQ1RJT04gTklHSFQgU1VNTUFSWScgOiBgQURWQU5DRSBUTyAke1JPVU5EU1tzdGF0ZS5yb3VuZEluZGV4ICsgMV0ucmVnaW9uTmFtZS50b1VwcGVyQ2FzZSgpfWB9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2FtZU92ZXJIVE1MKHN0YXRlOiBVSVZpZXdTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgdG90YWwgPSBzdGF0ZS5yZWNvcmRzLmxlbmd0aDtcbiAgICBjb25zdCBhY2N1cmF0ZSA9IHN0YXRlLnJlY29yZHMuZmlsdGVyKChyKSA9PiByLmlzQWNjdXJhdGUpLmxlbmd0aDtcbiAgICBjb25zdCBhY2NQY3QgPSB0b3RhbCA+IDAgPyBNYXRoLnJvdW5kKChhY2N1cmF0ZSAvIHRvdGFsKSAqIDEwMCkgOiAwO1xuXG4gICAgbGV0IGxldHRlciA9ICdDJztcbiAgICBpZiAoYWNjUGN0ID49IDk1ICYmIHN0YXRlLmNyZWRpYmlsaXR5ID49IDg1KSBsZXR0ZXIgPSAnQSsnO1xuICAgIGVsc2UgaWYgKGFjY1BjdCA+PSA4MCAmJiBzdGF0ZS5jcmVkaWJpbGl0eSA+PSA3MCkgbGV0dGVyID0gJ0EnO1xuICAgIGVsc2UgaWYgKGFjY1BjdCA+PSA2NSAmJiBzdGF0ZS5jcmVkaWJpbGl0eSA+PSA1NSkgbGV0dGVyID0gJ0InO1xuICAgIGVsc2UgaWYgKGFjY1BjdCA8IDQ1IHx8IHN0YXRlLmNyZWRpYmlsaXR5IDwgMzUpIGxldHRlciA9ICdEJztcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+RUxFQ1RJT04gTklHSFQgRklOQUwgQVVESVQ8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1oZXJvXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ3JhZGUtYmFkZ2VcIj4ke2xldHRlcn08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWhlcm8tc3RhdHNcIj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwic3VtbWFyeS10aXRsZVwiPkVESVRPUklBTCBBQ0NVUkFDWSBSRVBPUlQ8L2gyPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1rcGlzIG1vbm9cIj5cbiAgICAgICAgICAgICAgICA8ZGl2PjxzcGFuPlNDT1JFPC9zcGFuPjxzdHJvbmc+JHtzdGF0ZS5zY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2PjxzcGFuPkFDQ1VSQVRFIENBTExTPC9zcGFuPjxzdHJvbmc+JHthY2N1cmF0ZX0vJHt0b3RhbH0gKCR7YWNjUGN0fSUpPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdj48c3Bhbj5DUkVESUJJTElUWTwvc3Bhbj48c3Ryb25nPiR7c3RhdGUuY3JlZGliaWxpdHl9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXY+PHNwYW4+QkVTVCBTQ09SRTwvc3Bhbj48c3Ryb25nIGNsYXNzPVwiYWNjZW50LWdvbGRcIj4ke3N0YXRlLnNhdmVkUmVjb3Jkcy5iZXN0U2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS10YWJsZVwiPlxuICAgICAgICAgICAgJHtzdGF0ZS5yZWNvcmRzXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKHIpID0+IGBcbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktcm93XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb3ctcmVnaW9uXCI+JHtyLnJlZ2lvbk5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm93LWNhbGwgbW9ub1wiPiR7ci5jYWxsID09PSAndGllJyA/ICdTVEFUSVNUSUNBTCBUSUUnIDogci5jYWxsID09PSAndGltZW91dCcgPyAnTUlTU0VEJyA6IGBDQUxMOiAke3IuY2FsbC50b1VwcGVyQ2FzZSgpfWB9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm93LWVzdCBtb25vXCI+RXN0ICR7ci53ZWlnaHRlZFZhbmNlUGN0LnRvRml4ZWQoMSl9JSB2cyBUcnVlICR7ci50cnVlVmFuY2VQY3QudG9GaXhlZCgxKX0lPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm93LWJhZGdlICR7ci5pc0FjY3VyYXRlID8gJ2dvb2QnIDogJ2JhZCd9IG1vbm9cIj4ke3IuaXNBY2N1cmF0ZSA/ICdWRVJJRklFRCcgOiAnTUlTUyd9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1jdGFcIiBkYXRhLWFjdGlvbj1cInJlc3RhcnRcIj5QTEFZIEFHQUlOPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFBsYXlpbmdFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cIm11dGVcIl0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJyZXNldC13ZWlnaHRzXCJdJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblJlc2V0V2VpZ2h0cygpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJkaXNtaXNzLXR1dG9yaWFsXCJdJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vbkRpc21pc3NUdXRvcmlhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJuZXh0LXJvdW5kXCJdJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vbk5leHRSb3VuZCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgblNsaWRlciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjcmVmLW4tc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gICAgblNsaWRlcj8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU2FtcGxlU2l6ZUNoYW5nZShOdW1iZXIoblNsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1wcmVzZXQtbl0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdmFsID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnByZXNldE4pO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHZhbCkpIHRoaXMuaGFuZGxlcnMub25TYW1wbGVTaXplQ2hhbmdlKHZhbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxJbnB1dEVsZW1lbnQ+KCdbZGF0YS1zdHJhdHVtXScpLmZvckVhY2goKGlucHV0KSA9PiB7XG4gICAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBpbnB1dC5kYXRhc2V0LnN0cmF0dW0gYXMgU3RyYXR1bUlkO1xuICAgICAgICB0aGlzLmhhbmRsZXJzLm9uV2VpZ2h0Q2hhbmdlKGlkLCBOdW1iZXIoaW5wdXQudmFsdWUpKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1jYWxsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjYWxsID0gYnRuLmRhdGFzZXQuY2FsbCBhcyBFZGl0b3JpYWxDYWxsO1xuICAgICAgICB0aGlzLmhhbmRsZXJzLm9uTWFrZUNhbGwoY2FsbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZGlzcHV0ZS1vcHRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG9wdElkID0gYnRuLmRhdGFzZXQuZGlzcHV0ZU9wdDtcbiAgICAgICAgaWYgKG9wdElkKSB0aGlzLmhhbmRsZXJzLm9uRGlzcHV0ZUNob2ljZShvcHRJZCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY2FjaGVQbGF5aW5nUmVmcygpOiB2b2lkIHtcbiAgICBjb25zdCBpZHMgPSBbXG4gICAgICAncmVmLWNyZWQtZmlsbCcsXG4gICAgICAncmVmLWNyZWQtdmFsJyxcbiAgICAgICdyZWYtYnVkZ2V0LXZhbCcsXG4gICAgICAncmVmLXNjb3JlLXZhbCcsXG4gICAgICAncmVmLWRlYWRsaW5lLWJveCcsXG4gICAgICAncmVmLWRlYWRsaW5lLXZhbCcsXG4gICAgICAncmVmLW11dGUtYnRuJyxcbiAgICAgICdyZWYtbi1yZWFkb3V0JyxcbiAgICAgICdyZWYtbW9lLXZhbCcsXG4gICAgICAncmVmLWNvc3QtdmFsJyxcbiAgICAgICdyZWYtbi1zbGlkZXInLFxuICAgICAgJ3JlZi1waG9uZS1yZXNwJyxcbiAgICAgICdyZWYtcGhvbmUtYmFyJyxcbiAgICAgICdyZWYtb25saW5lLXJlc3AnLFxuICAgICAgJ3JlZi1vbmxpbmUtYmFyJyxcbiAgICAgICdyZWYtY2ktcGlsbCcsXG4gICAgICAncmVmLW92ZXJsYXAtYmFuZCcsXG4gICAgICAncmVmLXZhbmNlLXBjdCcsXG4gICAgICAncmVmLXZhbmNlLXJhbmdlJyxcbiAgICAgICdyZWYtdmFuY2UtcmF3JyxcbiAgICAgICdyZWYtdmFuY2UtYmFyJyxcbiAgICAgICdyZWYtdGhvcm5lLXBjdCcsXG4gICAgICAncmVmLXRob3JuZS1yYW5nZScsXG4gICAgICAncmVmLXRob3JuZS1yYXcnLFxuICAgICAgJ3JlZi10aG9ybmUtYmFyJyxcbiAgICAgICdyZWYtcmF3LXZzLXdlaWdodGVkJyxcbiAgICAgICdyZWYtYmlhcy1iYW5uZXInLFxuICAgICAgJ3JlZi1iaWFzLXZhbCcsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGlkcykge1xuICAgICAgdGhpcy5yZWZzW2lkXSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKGAjJHtpZH1gKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBzIG9mIFNUUkFUVU1fSURTKSB7XG4gICAgICBmb3IgKGNvbnN0IHByZWZpeCBvZiBbXG4gICAgICAgICdyZWYtc3Qtc3RhdHVzLScsXG4gICAgICAgICdyZWYtc3QtbXVsdC0nLFxuICAgICAgICAncmVmLXN0LXJhdy0nLFxuICAgICAgICAncmVmLXN0LXctJyxcbiAgICAgICAgJ3JlZi1zdC1yYXdiYXItJyxcbiAgICAgICAgJ3JlZi1zdC13YmFyLScsXG4gICAgICAgICdyZWYtc3Qtc2xpZGVyLScsXG4gICAgICAgICdyZWYtc3QtcGhvbmUtJyxcbiAgICAgICAgJ3JlZi1zdC1vbmxpbmUtJyxcbiAgICAgIF0pIHtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7cHJlZml4fSR7c31gO1xuICAgICAgICB0aGlzLnJlZnNba2V5XSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKGAjJHtrZXl9YCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwYXRjaFBsYXlpbmdUZWxlbWV0cnkoc3RhdGU6IFVJVmlld1N0YXRlKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHN0YXRlLnNuYXBzaG90O1xuICAgIGNvbnN0IG1heE4gPSBtYXhBZmZvcmRhYmxlU2FtcGxlU2l6ZShzdGF0ZS5idWRnZXQpO1xuXG4gICAgLy8gVG9wIEhVRFxuICAgIGNvbnN0IGNyZWRGaWxsID0gdGhpcy5yZWZzWydyZWYtY3JlZC1maWxsJ107XG4gICAgaWYgKGNyZWRGaWxsKSB7XG4gICAgICBjcmVkRmlsbC5zdHlsZS53aWR0aCA9IGAke3N0YXRlLmNyZWRpYmlsaXR5fSVgO1xuICAgICAgY3JlZEZpbGwuc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICAgIHN0YXRlLmNyZWRpYmlsaXR5ID49IDcwID8gJyMyMmQzZWUnIDogc3RhdGUuY3JlZGliaWxpdHkgPj0gNDUgPyAnI2Y1OWUwYicgOiAnI2Y0M2Y1ZSc7XG4gICAgfVxuICAgIHRoaXMuc2V0VGV4dCgncmVmLWNyZWQtdmFsJywgYCR7c3RhdGUuY3JlZGliaWxpdHl9JWApO1xuICAgIHRoaXMuc2V0VGV4dCgncmVmLWJ1ZGdldC12YWwnLCBgJCR7c3RhdGUuYnVkZ2V0LnRvTG9jYWxlU3RyaW5nKCl9YCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtc2NvcmUtdmFsJywgYCR7c3RhdGUuc2NvcmV9YCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtZGVhZGxpbmUtdmFsJywgYCR7TWF0aC5jZWlsKHN0YXRlLnRpbWVSZW1haW5pbmcpfXNgKTtcbiAgICB0aGlzLnNldFRleHQoJ3JlZi1tdXRlLWJ0bicsIHN0YXRlLm11dGVkID8gJ01VVEVEJyA6ICdTT1VORCcpO1xuXG4gICAgY29uc3QgZGVhZGxpbmVCb3ggPSB0aGlzLnJlZnNbJ3JlZi1kZWFkbGluZS1ib3gnXTtcbiAgICBpZiAoZGVhZGxpbmVCb3gpIHtcbiAgICAgIGRlYWRsaW5lQm94LmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHN0YXRlLnRpbWVSZW1haW5pbmcgPD0gMTApO1xuICAgIH1cblxuICAgIC8vIExlZnQgcGFuZWwgc2FtcGxlIHNpemUgJiBjaGFubmVsc1xuICAgIHRoaXMuc2V0VGV4dCgncmVmLW4tcmVhZG91dCcsIGBuID0gJHtzbmFwLnNhbXBsZVNpemV9YCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtbW9lLXZhbCcsIGBcdTAwQjEke3NuYXAubW9lLnRvRml4ZWQoMSl9JWApO1xuICAgIHRoaXMuc2V0VGV4dCgncmVmLWNvc3QtdmFsJywgYCQke3NuYXAuc2FtcGxlQ29zdH1gKTtcbiAgICBjb25zdCBuU2xpZGVyID0gdGhpcy5yZWZzWydyZWYtbi1zbGlkZXInXSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAoblNsaWRlciAmJiBOdW1iZXIoblNsaWRlci52YWx1ZSkgIT09IHNuYXAuc2FtcGxlU2l6ZSkge1xuICAgICAgblNsaWRlci52YWx1ZSA9IFN0cmluZyhzbmFwLnNhbXBsZVNpemUpO1xuICAgIH1cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXByZXNldC1uXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgbiA9IE51bWJlcihidG4uZGF0YXNldC5wcmVzZXROKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBuID09PSBzbmFwLnNhbXBsZVNpemUpO1xuICAgICAgYnRuLmRpc2FibGVkID0gbiA+IG1heE47XG4gICAgfSk7XG5cbiAgICB0aGlzLnNldFRleHQoJ3JlZi1waG9uZS1yZXNwJywgYCR7c25hcC5hdmdQaG9uZVJlc3BQY3QudG9GaXhlZCgwKX0lYCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtb25saW5lLXJlc3AnLCBgJHtzbmFwLmF2Z09ubGluZVJlc3BQY3QudG9GaXhlZCgwKX0lYCk7XG4gICAgY29uc3QgcGhvbmVCYXIgPSB0aGlzLnJlZnNbJ3JlZi1waG9uZS1iYXInXTtcbiAgICBpZiAocGhvbmVCYXIpIHBob25lQmFyLnN0eWxlLndpZHRoID0gYCR7c25hcC5hdmdQaG9uZVJlc3BQY3R9JWA7XG4gICAgY29uc3Qgb25saW5lQmFyID0gdGhpcy5yZWZzWydyZWYtb25saW5lLWJhciddO1xuICAgIGlmIChvbmxpbmVCYXIpIG9ubGluZUJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAuYXZnT25saW5lUmVzcFBjdH0lYDtcblxuICAgIC8vIENlbnRlciBwYW5lbCBDb25maWRlbmNlIEludGVydmFscyAobWFwcGVkIHRvIDMwJS4uNzAlIGF4aXMpXG4gICAgY29uc3QgdG9BeGlzUGN0ID0gKHY6IG51bWJlcikgPT4gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAoKHYgLSAzMCkgLyA0MCkgKiAxMDApKTtcblxuICAgIGNvbnN0IHBpbGwgPSB0aGlzLnJlZnNbJ3JlZi1jaS1waWxsJ107XG4gICAgaWYgKHBpbGwpIHtcbiAgICAgIHBpbGwudGV4dENvbnRlbnQgPSBzbmFwLmNpT3ZlcmxhcCA/ICdJTlRFUlZBTFMgT1ZFUkxBUCcgOiAnSU5URVJWQUxTIFNFUEFSQVRFRCc7XG4gICAgICBwaWxsLmNsYXNzTmFtZSA9IGBjaS1zdGF0dXMtcGlsbCBtb25vICR7c25hcC5jaU92ZXJsYXAgPyAnb3ZlcmxhcCcgOiAnc2VwYXJhdGVkJ31gO1xuICAgIH1cblxuICAgIHRoaXMuc2V0VGV4dCgncmVmLXZhbmNlLXBjdCcsIGAke3NuYXAud2VpZ2h0ZWRWYW5jZVBjdC50b0ZpeGVkKDEpfSVgKTtcbiAgICB0aGlzLnNldFRleHQoJ3JlZi12YW5jZS1yYW5nZScsIGBbJHtzbmFwLnZhbmNlQ0lbMF0udG9GaXhlZCgxKX0lIFx1MjAxMyAke3NuYXAudmFuY2VDSVsxXS50b0ZpeGVkKDEpfSVdYCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtdGhvcm5lLXBjdCcsIGAke3NuYXAud2VpZ2h0ZWRUaG9ybmVQY3QudG9GaXhlZCgxKX0lYCk7XG4gICAgdGhpcy5zZXRUZXh0KCdyZWYtdGhvcm5lLXJhbmdlJywgYFske3NuYXAudGhvcm5lQ0lbMF0udG9GaXhlZCgxKX0lIFx1MjAxMyAke3NuYXAudGhvcm5lQ0lbMV0udG9GaXhlZCgxKX0lXWApO1xuICAgIHRoaXMuc2V0VGV4dChcbiAgICAgICdyZWYtcmF3LXZzLXdlaWdodGVkJyxcbiAgICAgIGBSQVc6ICR7c25hcC5yYXdWYW5jZVBjdC50b0ZpeGVkKDEpfSUgLyAke3NuYXAucmF3VGhvcm5lUGN0LnRvRml4ZWQoMSl9JWBcbiAgICApO1xuXG4gICAgY29uc3QgdkJhciA9IHRoaXMucmVmc1sncmVmLXZhbmNlLWJhciddO1xuICAgIGlmICh2QmFyKSB7XG4gICAgICBjb25zdCBsZWZ0ID0gdG9BeGlzUGN0KHNuYXAudmFuY2VDSVswXSk7XG4gICAgICBjb25zdCByaWdodCA9IHRvQXhpc1BjdChzbmFwLnZhbmNlQ0lbMV0pO1xuICAgICAgdkJhci5zdHlsZS5sZWZ0ID0gYCR7bGVmdH0lYDtcbiAgICAgIHZCYXIuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgxLjUsIHJpZ2h0IC0gbGVmdCl9JWA7XG4gICAgfVxuICAgIGNvbnN0IHRCYXIgPSB0aGlzLnJlZnNbJ3JlZi10aG9ybmUtYmFyJ107XG4gICAgaWYgKHRCYXIpIHtcbiAgICAgIGNvbnN0IGxlZnQgPSB0b0F4aXNQY3Qoc25hcC50aG9ybmVDSVswXSk7XG4gICAgICBjb25zdCByaWdodCA9IHRvQXhpc1BjdChzbmFwLnRob3JuZUNJWzFdKTtcbiAgICAgIHRCYXIuc3R5bGUubGVmdCA9IGAke2xlZnR9JWA7XG4gICAgICB0QmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMS41LCByaWdodCAtIGxlZnQpfSVgO1xuICAgIH1cblxuICAgIGNvbnN0IHZSYXcgPSB0aGlzLnJlZnNbJ3JlZi12YW5jZS1yYXcnXTtcbiAgICBpZiAodlJhdykgdlJhdy5zdHlsZS5sZWZ0ID0gYCR7dG9BeGlzUGN0KHNuYXAucmF3VmFuY2VQY3QpfSVgO1xuICAgIGNvbnN0IHRSYXcgPSB0aGlzLnJlZnNbJ3JlZi10aG9ybmUtcmF3J107XG4gICAgaWYgKHRSYXcpIHRSYXcuc3R5bGUubGVmdCA9IGAke3RvQXhpc1BjdChzbmFwLnJhd1Rob3JuZVBjdCl9JWA7XG5cbiAgICBjb25zdCBvdmVybGFwQmFuZCA9IHRoaXMucmVmc1sncmVmLW92ZXJsYXAtYmFuZCddO1xuICAgIGlmIChvdmVybGFwQmFuZCkge1xuICAgICAgaWYgKHNuYXAuY2lPdmVybGFwICYmIHNuYXAub3ZlcmxhcFJhbmdlKSB7XG4gICAgICAgIGNvbnN0IGxlZnQgPSB0b0F4aXNQY3Qoc25hcC5vdmVybGFwUmFuZ2VbMF0pO1xuICAgICAgICBjb25zdCByaWdodCA9IHRvQXhpc1BjdChzbmFwLm92ZXJsYXBSYW5nZVsxXSk7XG4gICAgICAgIG92ZXJsYXBCYW5kLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgICBvdmVybGFwQmFuZC5zdHlsZS5sZWZ0ID0gYCR7bGVmdH0lYDtcbiAgICAgICAgb3ZlcmxhcEJhbmQuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLjgsIHJpZ2h0IC0gbGVmdCl9JWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBvdmVybGFwQmFuZC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJpZ2h0IHBhbmVsIHdlaWdodGluZyBnYXVnZXNcbiAgICBjb25zdCBiaWFzQmFubmVyID0gdGhpcy5yZWZzWydyZWYtYmlhcy1iYW5uZXInXTtcbiAgICBpZiAoYmlhc0Jhbm5lcikgYmlhc0Jhbm5lci5jbGFzc05hbWUgPSBgYmlhcy1iYW5uZXIgJHtzbmFwLmJpYXNMZXZlbH1gO1xuICAgIHRoaXMuc2V0VGV4dCgncmVmLWJpYXMtdmFsJywgYCR7c25hcC5iaWFzUHAudG9GaXhlZCgxKX0gcHAgXHUwMEI3ICR7c25hcC5iaWFzTGV2ZWwudG9VcHBlckNhc2UoKX1gKTtcblxuICAgIGZvciAoY29uc3QgaWQgb2YgU1RSQVRVTV9JRFMpIHtcbiAgICAgIGNvbnN0IG0gPSBzbmFwLnN0cmF0YVtpZF07XG4gICAgICBjb25zdCBzdGF0dXNFbCA9IHRoaXMucmVmc1tgcmVmLXN0LXN0YXR1cy0ke2lkfWBdO1xuICAgICAgaWYgKHN0YXR1c0VsKSB7XG4gICAgICAgIHN0YXR1c0VsLmNsYXNzTmFtZSA9IGBzdHJhdHVtLXN0YXR1cyAke20uc3RhdHVzfWA7XG4gICAgICAgIHN0YXR1c0VsLnRleHRDb250ZW50ID1cbiAgICAgICAgICBtLnN0YXR1cyA9PT0gJ2JhbGFuY2VkJ1xuICAgICAgICAgICAgPyAnQkFMQU5DRUQnXG4gICAgICAgICAgICA6IG0uc3RhdHVzID09PSAndW5kZXInXG4gICAgICAgICAgICAgID8gJ1VOREVSLVdFSUdIVEVEJ1xuICAgICAgICAgICAgICA6ICdPVkVSLVdFSUdIVEVEJztcbiAgICAgIH1cbiAgICAgIHRoaXMuc2V0VGV4dChgcmVmLXN0LW11bHQtJHtpZH1gLCBgJHttLndlaWdodE11bHRpcGxpZXIudG9GaXhlZCgyKX1cdTAwRDdgKTtcbiAgICAgIHRoaXMuc2V0VGV4dChgcmVmLXN0LXJhdy0ke2lkfWAsIGAke20ucmF3U2FtcGxlUGN0LnRvRml4ZWQoMCl9JWApO1xuICAgICAgdGhpcy5zZXRUZXh0KGByZWYtc3Qtdy0ke2lkfWAsIGAke20ud2VpZ2h0ZWRQY3QudG9GaXhlZCgxKX0lYCk7XG4gICAgICB0aGlzLnNldFRleHQoYHJlZi1zdC1waG9uZS0ke2lkfWAsIGAke20ucGhvbmVSZXNwUGN0LnRvRml4ZWQoMCl9JWApO1xuICAgICAgdGhpcy5zZXRUZXh0KGByZWYtc3Qtb25saW5lLSR7aWR9YCwgYCR7bS5vbmxpbmVSZXNwUGN0LnRvRml4ZWQoMCl9JWApO1xuXG4gICAgICBjb25zdCByYXdCYXIgPSB0aGlzLnJlZnNbYHJlZi1zdC1yYXdiYXItJHtpZH1gXTtcbiAgICAgIGlmIChyYXdCYXIpIHJhd0Jhci5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgbS5yYXdTYW1wbGVQY3QgKiAxLjQpfSVgO1xuICAgICAgY29uc3Qgd0JhciA9IHRoaXMucmVmc1tgcmVmLXN0LXdiYXItJHtpZH1gXTtcbiAgICAgIGlmICh3QmFyKSB3QmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBtLndlaWdodGVkUGN0ICogMS40KX0lYDtcbiAgICAgIGNvbnN0IHNsaWRlciA9IHRoaXMucmVmc1tgcmVmLXN0LXNsaWRlci0ke2lkfWBdIGFzIEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKHNsaWRlciAmJiBNYXRoLmFicyhOdW1iZXIoc2xpZGVyLnZhbHVlKSAtIG0ud2VpZ2h0TXVsdGlwbGllcikgPiAwLjAwMSkge1xuICAgICAgICBzbGlkZXIudmFsdWUgPSBtLndlaWdodE11bHRpcGxpZXIudG9GaXhlZCgyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBhdGNoRGlzcHV0ZVRpbWVyKHN0YXRlOiBVSVZpZXdTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNyZWYtZGlzcHV0ZS10aW1lcicpO1xuICAgIGlmIChlbCkge1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLmNlaWwoc3RhdGUuZGlzcHV0ZVRpbWVSZW1haW5pbmcpfXNgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0VGV4dChyZWZLZXk6IHN0cmluZywgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLnJlZnNbcmVmS2V5XTtcbiAgICBpZiAoZWwgJiYgZWwudGV4dENvbnRlbnQgIT09IHRleHQpIHtcbiAgICAgIGVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEFuYWx5dGljc0NhbnZhcyB9IGZyb20gJy4vY2FudmFzQmcnO1xuaW1wb3J0IHtcbiAgSU5JVElBTF9CVURHRVQsXG4gIElOSVRJQUxfQ1JFRElCSUxJVFksXG4gIE1JTl9TQU1QTEVfU0laRSxcbiAgUk9VTkRTLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHtcbiAgY29tcHV0ZVBvbGxTbmFwc2hvdCxcbiAgZXZhbHVhdGVFZGl0b3JpYWxDYWxsLFxuICBtYXhBZmZvcmRhYmxlU2FtcGxlU2l6ZSxcbn0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FsbEV2YWx1YXRpb24sXG4gIENhbmRpZGF0ZURpc3B1dGUsXG4gIEVkaXRvcmlhbENhbGwsXG4gIEdhbWVIYW5kbGVTdGF0ZSxcbiAgUG9sbFNuYXBzaG90LFxuICBSb3VuZFJlY29yZCxcbiAgU2F2ZWRSZWNvcmRzLFxuICBTY3JlZW5Nb2RlLFxuICBTdHJhdHVtSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgU3R1ZGlvVUksIHR5cGUgVUlWaWV3U3RhdGUgfSBmcm9tICcuL3VpJztcblxuY29uc3QgREVGQVVMVF9SRUNPUkRTOiBTYXZlZFJlY29yZHMgPSB7XG4gIGJlc3RTY29yZTogMCxcbiAgYmVzdEFjY3VyYWN5UGN0OiAwLFxuICBnYW1lc0NvbXBsZXRlZDogMCxcbn07XG5cbmNsYXNzIFN0YXRpc3RpY2FsbHlUaWVkR2FtZSB7XG4gIHByaXZhdGUgYXVkaW86IFN0dWRpb0F1ZGlvO1xuICBwcml2YXRlIGJnQ2FudmFzOiBBbmFseXRpY3NDYW52YXM7XG4gIHByaXZhdGUgdWk6IFN0dWRpb1VJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSByb3VuZEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjcmVkaWJpbGl0eSA9IElOSVRJQUxfQ1JFRElCSUxJVFk7XG4gIHByaXZhdGUgYnVkZ2V0ID0gSU5JVElBTF9CVURHRVQ7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHNhbXBsZVNpemUgPSA0MDA7XG4gIHByaXZhdGUgd2VpZ2h0czogUmVjb3JkPFN0cmF0dW1JZCwgbnVtYmVyPiA9IHsgdXJiYW46IDEsIHN1YnVyYmFuOiAxLCBydXJhbDogMSB9O1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSBST1VORFNbMF0uZGVhZGxpbmVTZWM7XG4gIHByaXZhdGUgcm91bmRFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBuZXdzVHJpZ2dlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxEaXNtaXNzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZWNvcmRzOiBSb3VuZFJlY29yZFtdID0gW107XG4gIHByaXZhdGUgbGFzdEV2YWx1YXRpb246IENhbGxFdmFsdWF0aW9uIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlRGlzcHV0ZTogQ2FuZGlkYXRlRGlzcHV0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRpc3B1dGVUaW1lUmVtYWluaW5nID0gMDtcbiAgcHJpdmF0ZSBkaXNwdXRlUmVzdWx0OiB7IHdvbjogYm9vbGVhbjsgbWVzc2FnZTogc3RyaW5nIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzYXZlZFJlY29yZHM6IFNhdmVkUmVjb3JkcyA9IHsgLi4uREVGQVVMVF9SRUNPUkRTIH07XG5cbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lVGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdENvdW50ZG93blNlYyA9IDExO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCByb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5hdWRpbyA9IG5ldyBTdHVkaW9BdWRpbygpO1xuICAgIHRoaXMuYmdDYW52YXMgPSBuZXcgQW5hbHl0aWNzQ2FudmFzKGNhbnZhcyk7XG4gICAgdGhpcy51aSA9IG5ldyBTdHVkaW9VSShyb290LCB7XG4gICAgICBvblN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgb25SZXN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgb25TYW1wbGVTaXplQ2hhbmdlOiAobikgPT4gdGhpcy5zZXRTYW1wbGVTaXplKG4pLFxuICAgICAgb25XZWlnaHRDaGFuZ2U6IChpZCwgdmFsKSA9PiB0aGlzLnNldFdlaWdodChpZCwgdmFsKSxcbiAgICAgIG9uUmVzZXRXZWlnaHRzOiAoKSA9PiB0aGlzLnJlc2V0V2VpZ2h0cygpLFxuICAgICAgb25NYWtlQ2FsbDogKGNhbGwpID0+IHRoaXMuc3VibWl0Q2FsbChjYWxsKSxcbiAgICAgIG9uRGlzcHV0ZUNob2ljZTogKG9wdElkKSA9PiB0aGlzLnJlc29sdmVEaXNwdXRlKG9wdElkKSxcbiAgICAgIG9uTmV4dFJvdW5kOiAoKSA9PiB0aGlzLmFkdmFuY2VBZnRlck1vZGFsKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25EaXNtaXNzVHV0b3JpYWw6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy50dXRvcmlhbERpc21pc3NlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5oeWRyYXRlUmVjb3JkcygpO1xuICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVSZWNvcmRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRSZWNvcmRzPigncG9sbGluZ19yZWNvcmRzX3YxJywgREVGQVVMVF9SRUNPUkRTKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlZFJlY29yZHMgPSB7XG4gICAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmJlc3RTY29yZSkgPyBsb2FkZWQuYmVzdFNjb3JlIDogMCxcbiAgICAgICAgICBiZXN0QWNjdXJhY3lQY3Q6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdEFjY3VyYWN5UGN0KSA/IGxvYWRlZC5iZXN0QWNjdXJhY3lQY3QgOiAwLFxuICAgICAgICAgIGdhbWVzQ29tcGxldGVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmdhbWVzQ29tcGxldGVkKSA/IGxvYWRlZC5nYW1lc0NvbXBsZXRlZCA6IDAsXG4gICAgICAgIH07XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBhbHJlYWR5IHNldFxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFJlY29yZHMoKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLnJlY29yZHMubGVuZ3RoO1xuICAgIGNvbnN0IGFjY3VyYXRlID0gdGhpcy5yZWNvcmRzLmZpbHRlcigocikgPT4gci5pc0FjY3VyYXRlKS5sZW5ndGg7XG4gICAgY29uc3QgYWNjUGN0ID0gdG90YWwgPiAwID8gTWF0aC5yb3VuZCgoYWNjdXJhdGUgLyB0b3RhbCkgKiAxMDApIDogMDtcblxuICAgIHRoaXMuc2F2ZWRSZWNvcmRzID0ge1xuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVkUmVjb3Jkcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdEFjY3VyYWN5UGN0OiBNYXRoLm1heCh0aGlzLnNhdmVkUmVjb3Jkcy5iZXN0QWNjdXJhY3lQY3QsIGFjY1BjdCksXG4gICAgICBnYW1lc0NvbXBsZXRlZDogdGhpcy5zYXZlZFJlY29yZHMuZ2FtZXNDb21wbGV0ZWQgKyAxLFxuICAgIH07XG4gICAgc2F2ZVN0YXRlKCdwb2xsaW5nX3JlY29yZHNfdjEnLCB0aGlzLnNhdmVkUmVjb3JkcykuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hdWRpby5zdGFydEJnbSgpO1xuXG4gICAgdGhpcy5yb3VuZEluZGV4ID0gMDtcbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gSU5JVElBTF9DUkVESUJJTElUWTtcbiAgICB0aGlzLmJ1ZGdldCA9IElOSVRJQUxfQlVER0VUO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucmVjb3JkcyA9IFtdO1xuICAgIHRoaXMudHV0b3JpYWxEaXNtaXNzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxvYWRSb3VuZCgwKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFJvdW5kKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJvdW5kSW5kZXggPSBpbmRleDtcbiAgICBjb25zdCByb3VuZCA9IFJPVU5EU1tpbmRleF07XG4gICAgaWYgKGluZGV4ID4gMCkge1xuICAgICAgdGhpcy5idWRnZXQgKz0gcm91bmQuc3RpcGVuZDtcbiAgICB9XG4gICAgY29uc3QgbWF4TiA9IG1heEFmZm9yZGFibGVTYW1wbGVTaXplKHRoaXMuYnVkZ2V0KTtcbiAgICB0aGlzLnNhbXBsZVNpemUgPSBNYXRoLm1pbigyMDAsIG1heE4pO1xuICAgIHRoaXMud2VpZ2h0cyA9IHsgdXJiYW46IDEsIHN1YnVyYmFuOiAxLCBydXJhbDogMSB9O1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IHJvdW5kLmRlYWRsaW5lU2VjO1xuICAgIHRoaXMucm91bmRFbGFwc2VkID0gMDtcbiAgICB0aGlzLm5ld3NUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RFdmFsdWF0aW9uID0gbnVsbDtcbiAgICB0aGlzLmFjdGl2ZURpc3B1dGUgPSBudWxsO1xuICAgIHRoaXMuZGlzcHV0ZVJlc3VsdCA9IG51bGw7XG4gICAgdGhpcy5sYXN0Q291bnRkb3duU2VjID0gMTE7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHNldFNhbXBsZVNpemUobjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBtYXhOID0gbWF4QWZmb3JkYWJsZVNhbXBsZVNpemUodGhpcy5idWRnZXQpO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChNSU5fU0FNUExFX1NJWkUsIE1hdGgubWluKG1heE4sIE1hdGgucm91bmQobiAvIDI1KSAqIDI1KSk7XG4gICAgaWYgKGNsYW1wZWQgIT09IHRoaXMuc2FtcGxlU2l6ZSkge1xuICAgICAgdGhpcy5zYW1wbGVTaXplID0gY2xhbXBlZDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRXZWlnaHQoc3RyYXR1bUlkOiBTdHJhdHVtSWQsIHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMC4zLCBNYXRoLm1pbigzLjUsIE1hdGgucm91bmQodmFsICogMjApIC8gMjApKTtcbiAgICBpZiAoTWF0aC5hYnMoY2xhbXBlZCAtIHRoaXMud2VpZ2h0c1tzdHJhdHVtSWRdKSA+IDAuMDAxKSB7XG4gICAgICB0aGlzLndlaWdodHNbc3RyYXR1bUlkXSA9IGNsYW1wZWQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRXZWlnaHRzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLndlaWdodHMgPSB7IHVyYmFuOiAxLCBzdWJ1cmJhbjogMSwgcnVyYWw6IDEgfTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRDYWxsKGNhbGw6IEVkaXRvcmlhbENhbGwgfCAndGltZW91dCcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHJvdW5kID0gUk9VTkRTW3RoaXMucm91bmRJbmRleF07XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuY3VycmVudFNuYXBzaG90KCk7XG5cbiAgICAvLyBEZWR1Y3Qgc2FtcGxlIGNvc3Qgd2hlbiBwdWJsaXNoaW5nXG4gICAgaWYgKGNhbGwgIT09ICd0aW1lb3V0Jykge1xuICAgICAgdGhpcy5idWRnZXQgPSBNYXRoLm1heCgwLCB0aGlzLmJ1ZGdldCAtIHNuYXAuc2FtcGxlQ29zdCk7XG4gICAgfVxuXG4gICAgY29uc3QgZXZhbHVhdGlvbiA9IGV2YWx1YXRlRWRpdG9yaWFsQ2FsbChjYWxsLCBzbmFwLCB0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgIHRoaXMubGFzdEV2YWx1YXRpb24gPSBldmFsdWF0aW9uO1xuICAgIHRoaXMuY3JlZGliaWxpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuY3JlZGliaWxpdHkgKyBldmFsdWF0aW9uLmNyZWRpYmlsaXR5RGVsdGEpKTtcbiAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy5zY29yZSArIGV2YWx1YXRpb24uc2NvcmVEZWx0YSk7XG5cbiAgICB0aGlzLnJlY29yZHMucHVzaCh7XG4gICAgICByb3VuZElkOiByb3VuZC5pZCxcbiAgICAgIHJlZ2lvbk5hbWU6IHJvdW5kLnJlZ2lvbk5hbWUsXG4gICAgICBjYWxsLFxuICAgICAgZ3JhZGU6IGV2YWx1YXRpb24uZ3JhZGUsXG4gICAgICBpc0FjY3VyYXRlOiBldmFsdWF0aW9uLmlzQWNjdXJhdGUsXG4gICAgICBzYW1wbGVTaXplOiBzbmFwLnNhbXBsZVNpemUsXG4gICAgICBtb2U6IHNuYXAubW9lLFxuICAgICAgd2VpZ2h0ZWRWYW5jZVBjdDogc25hcC53ZWlnaHRlZFZhbmNlUGN0LFxuICAgICAgdHJ1ZVZhbmNlUGN0OiBzbmFwLnRydWVWYW5jZVBjdCxcbiAgICB9KTtcblxuICAgIGlmIChldmFsdWF0aW9uLmlzQWNjdXJhdGUpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN1Y2Nlc3MoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIExpdmUgQ2FuZGlkYXRlIERpc3B1dGUgaWYgY29uZmlndXJlZCBmb3IgdGhpcyByb3VuZCBhbmQgbm90IGEgdGltZW91dFxuICAgIGlmIChyb3VuZC5kaXNwdXRlICYmIGNhbGwgIT09ICd0aW1lb3V0Jykge1xuICAgICAgdGhpcy5hY3RpdmVEaXNwdXRlID0gcm91bmQuZGlzcHV0ZTtcbiAgICAgIHRoaXMuZGlzcHV0ZVRpbWVSZW1haW5pbmcgPSByb3VuZC5kaXNwdXRlLnRpbWVMaW1pdFNlYztcbiAgICAgIHRoaXMuZGlzcHV0ZVJlc3VsdCA9IG51bGw7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdkaXNwdXRlJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheURpc3B1dGVBbGVydCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdmZWVkYmFjayc7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVEaXNwdXRlKG9wdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdkaXNwdXRlJyB8fCAhdGhpcy5hY3RpdmVEaXNwdXRlIHx8IHRoaXMuZGlzcHV0ZVJlc3VsdCkgcmV0dXJuO1xuICAgIGNvbnN0IG9wdCA9IHRoaXMuYWN0aXZlRGlzcHV0ZS5vcHRpb25zLmZpbmQoKG8pID0+IG8uaWQgPT09IG9wdGlvbklkKTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuXG4gICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY3JlZGliaWxpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuY3JlZGliaWxpdHkgKyAxMCk7XG4gICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN1Y2Nlc3MoKTtcbiAgICAgIHRoaXMuZGlzcHV0ZVJlc3VsdCA9IHsgd29uOiB0cnVlLCBtZXNzYWdlOiBvcHQuZXhwbGFuYXRpb24gfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSA4KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICB0aGlzLmRpc3B1dGVSZXN1bHQgPSB7IHdvbjogZmFsc2UsIG1lc3NhZ2U6IG9wdC5leHBsYW5hdGlvbiB9O1xuICAgIH1cblxuICAgIGNvbnN0IGxhc3RSZWMgPSB0aGlzLnJlY29yZHNbdGhpcy5yZWNvcmRzLmxlbmd0aCAtIDFdO1xuICAgIGlmIChsYXN0UmVjKSBsYXN0UmVjLmRpc3B1dGVXb24gPSBvcHQuaXNDb3JyZWN0O1xuXG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlck1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZGlzcHV0ZScpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2ZlZWRiYWNrJztcbiAgICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2ZlZWRiYWNrJykge1xuICAgICAgaWYgKHRoaXMucm91bmRJbmRleCA+PSBST1VORFMubGVuZ3RoIC0gMSB8fCB0aGlzLmNyZWRpYmlsaXR5IDw9IDApIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sb2FkUm91bmQodGhpcy5yb3VuZEluZGV4ICsgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRTbmFwc2hvdCgpOiBQb2xsU25hcHNob3Qge1xuICAgIHJldHVybiBjb21wdXRlUG9sbFNuYXBzaG90KFxuICAgICAgUk9VTkRTW3RoaXMucm91bmRJbmRleF0sXG4gICAgICB0aGlzLnNhbXBsZVNpemUsXG4gICAgICB0aGlzLndlaWdodHMsXG4gICAgICB0aGlzLm5ld3NUcmlnZ2VyZWRcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICB0aGlzLmJnQ2FudmFzLnNldFRlbGVtZXRyeSh0aGlzLnNhbXBsZVNpemUsIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLmJnQ2FudmFzLnJlbmRlcihkdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3Qgcm91bmQgPSBST1VORFNbdGhpcy5yb3VuZEluZGV4XTtcbiAgICAgIHRoaXMucm91bmRFbGFwc2VkICs9IGR0O1xuICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gZHQpO1xuXG4gICAgICAvLyBUcmlnZ2VyIG1pZC1yb3VuZCBCcmVha2luZyBOZXdzIGV2ZW50XG4gICAgICBpZiAoXG4gICAgICAgICF0aGlzLm5ld3NUcmlnZ2VyZWQgJiZcbiAgICAgICAgcm91bmQuYnJlYWtpbmdOZXdzICYmXG4gICAgICAgIHRoaXMucm91bmRFbGFwc2VkID49IHJvdW5kLmJyZWFraW5nTmV3cy50cmlnZ2VyQWZ0ZXJTZWNcbiAgICAgICkge1xuICAgICAgICB0aGlzLm5ld3NUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCcmVha2luZ05ld3MoKTtcbiAgICAgICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnRkb3duIGF1ZGlvIHB1bHNlIGluIGZpbmFsIDEwc1xuICAgICAgY29uc3QgY2VpbFNlYyA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgICAgaWYgKGNlaWxTZWMgPD0gMTAgJiYgY2VpbFNlYyA+IDAgJiYgY2VpbFNlYyA8IHRoaXMubGFzdENvdW50ZG93blNlYykge1xuICAgICAgICB0aGlzLmxhc3RDb3VudGRvd25TZWMgPSBjZWlsU2VjO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDb3VudGRvd25UaWNrKCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLnN1Ym1pdENhbGwoJ3RpbWVvdXQnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdkaXNwdXRlJyAmJiAhdGhpcy5kaXNwdXRlUmVzdWx0KSB7XG4gICAgICB0aGlzLmRpc3B1dGVUaW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5kaXNwdXRlVGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGlmICh0aGlzLmRpc3B1dGVUaW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSA4KTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICAgICAgdGhpcy5kaXNwdXRlUmVzdWx0ID0ge1xuICAgICAgICAgIHdvbjogZmFsc2UsXG4gICAgICAgICAgbWVzc2FnZTogJ0xpdmUgc2VnbWVudCBlbmRlZCBiZWZvcmUgYSBtZXRob2RvbG9neSByZWJ1dHRhbCB3YXMgYWlyZWQuJyxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKGZvcmNlUmVidWlsZCA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuY3VycmVudFNuYXBzaG90KCk7XG4gICAgY29uc3Qgdmlld1N0YXRlOiBVSVZpZXdTdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICByb3VuZEluZGV4OiB0aGlzLnJvdW5kSW5kZXgsXG4gICAgICByb3VuZDogUk9VTkRTW3RoaXMucm91bmRJbmRleF0sXG4gICAgICBjcmVkaWJpbGl0eTogdGhpcy5jcmVkaWJpbGl0eSxcbiAgICAgIGJ1ZGdldDogdGhpcy5idWRnZXQsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHRpbWVSZW1haW5pbmc6IHRoaXMudGltZVJlbWFpbmluZyxcbiAgICAgIHNuYXBzaG90OiBzbmFwLFxuICAgICAgd2VpZ2h0czogeyAuLi50aGlzLndlaWdodHMgfSxcbiAgICAgIG5ld3NUcmlnZ2VyZWQ6IHRoaXMubmV3c1RyaWdnZXJlZCxcbiAgICAgIHR1dG9yaWFsRGlzbWlzc2VkOiB0aGlzLnR1dG9yaWFsRGlzbWlzc2VkLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcmVjb3JkczogdGhpcy5yZWNvcmRzLFxuICAgICAgbGFzdEV2YWx1YXRpb246IHRoaXMubGFzdEV2YWx1YXRpb24sXG4gICAgICBhY3RpdmVEaXNwdXRlOiB0aGlzLmFjdGl2ZURpc3B1dGUsXG4gICAgICBkaXNwdXRlVGltZVJlbWFpbmluZzogdGhpcy5kaXNwdXRlVGltZVJlbWFpbmluZyxcbiAgICAgIGRpc3B1dGVSZXN1bHQ6IHRoaXMuZGlzcHV0ZVJlc3VsdCxcbiAgICAgIHNhdmVkUmVjb3JkczogdGhpcy5zYXZlZFJlY29yZHMsXG4gICAgfTtcblxuICAgIHRoaXMudWkucmVuZGVyKHZpZXdTdGF0ZSwgZm9yY2VSZWJ1aWxkKTtcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd0dhbWVTdGF0ZShzbmFwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRIYW5kbGVTdGF0ZShzbmFwOiBQb2xsU25hcHNob3QpOiBHYW1lSGFuZGxlU3RhdGUge1xuICAgIGNvbnN0IG5vcm1hbGl6ZWRTY3JlZW46IFNjcmVlbk1vZGUgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZSdcbiAgICAgICAgPyAndGl0bGUnXG4gICAgICAgIDogdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcidcbiAgICAgICAgICA/ICdnYW1lb3ZlcidcbiAgICAgICAgICA6ICdwbGF5aW5nJztcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiBub3JtYWxpemVkU2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMuY3JlZGliaWxpdHkgLyAyNSkpLFxuICAgICAgY3JlZGliaWxpdHk6IHRoaXMuY3JlZGliaWxpdHksXG4gICAgICBidWRnZXQ6IHRoaXMuYnVkZ2V0LFxuICAgICAgcm91bmRJbmRleDogdGhpcy5yb3VuZEluZGV4LFxuICAgICAgdG90YWxSb3VuZHM6IFJPVU5EUy5sZW5ndGgsXG4gICAgICB0aW1lUmVtYWluaW5nOiBOdW1iZXIodGhpcy50aW1lUmVtYWluaW5nLnRvRml4ZWQoMikpLFxuICAgICAgc2FtcGxlU2l6ZTogc25hcC5zYW1wbGVTaXplLFxuICAgICAgbW9lOiBOdW1iZXIoc25hcC5tb2UudG9GaXhlZCgyKSksXG4gICAgICBjaU92ZXJsYXA6IHNuYXAuY2lPdmVybGFwLFxuICAgICAgYmlhc1BwOiBOdW1iZXIoc25hcC5iaWFzUHAudG9GaXhlZCgyKSksXG4gICAgICBicmVha2luZ05ld3NBY3RpdmU6IHRoaXMubmV3c1RyaWdnZXJlZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjcmVkaWJpbGl0eTogdGhpcy5jcmVkaWJpbGl0eSxcbiAgICAgICAgYnVkZ2V0OiB0aGlzLmJ1ZGdldCxcbiAgICAgICAgYWNjdXJhdGVDYWxsczogdGhpcy5yZWNvcmRzLmZpbHRlcigocikgPT4gci5pc0FjY3VyYXRlKS5sZW5ndGgsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVdpbmRvd0dhbWVTdGF0ZShzbmFwOiBQb2xsU25hcHNob3QpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5idWlsZEhhbmRsZVN0YXRlKHNuYXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuY3VycmVudFNuYXBzaG90KCk7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZEhhbmRsZVN0YXRlKHNuYXApLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMCwgTnVtYmVyKHNlY29uZHMpIHx8IDApO1xuICAgICAgICBjb25zdCBzdGVwID0gMSAvIDMwO1xuICAgICAgICBsZXQgcmVtID0gdG90YWw7XG4gICAgICAgIHdoaWxlIChyZW0gPiAwKSB7XG4gICAgICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW0pO1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICAgIHJlbSAtPSBkdDtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVNdXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJzEnKSB0aGlzLnN1Ym1pdENhbGwoJ3ZhbmNlJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuc3VibWl0Q2FsbCgndGllJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc3VibWl0Q2FsbCgndGhvcm5lJyk7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICAodGhpcy5zY3JlZW4gPT09ICdmZWVkYmFjaycgfHwgKHRoaXMuc2NyZWVuID09PSAnZGlzcHV0ZScgJiYgdGhpcy5kaXNwdXRlUmVzdWx0KSkgJiZcbiAgICAgICAgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpXG4gICAgICApIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkdmFuY2VBZnRlck1vZGFsKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0RnJhbWVUaW1lKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IG5vdztcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBTdGF0aXN0aWNhbGx5VGllZEdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7OztBQ3hGQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxjQUFOLE1BQWtCO0FBQUEsSUFDZjtBQUFBLElBQ0EsV0FBMEI7QUFBQSxJQUMxQixVQUFVO0FBQUEsSUFDVixlQUFlO0FBQUEsSUFDZixhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssUUFBUSxZQUFZO0FBQUEsUUFDdkIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsTUFDbEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLFNBQWU7QUFDYixXQUFLLE1BQU0sT0FBTztBQUFBLElBQ3BCO0FBQUEsSUFFQSxVQUFtQjtBQUNqQixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFlBQU0sUUFBUSxLQUFLLE1BQU0sV0FBVztBQUNwQyxVQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssY0FBYztBQUNoQyxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxXQUFpQjtBQUNmLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFVBQUksS0FBSyxhQUFjO0FBQ3ZCLFdBQUssZUFBZTtBQUNwQixXQUFLLFVBQVU7QUFHZixZQUFNLGdCQUFnQixNQUFNO0FBQzFCLFlBQUksQ0FBQyxLQUFLLGFBQWM7QUFDeEIsY0FBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixjQUFNLE9BQU8sS0FBSyxNQUFNO0FBQ3hCLFlBQUksT0FBTyxRQUFRLElBQUksVUFBVSxhQUFhLENBQUMsS0FBSyxNQUFNLFFBQVEsR0FBRztBQUNuRSxlQUFLLFlBQVksS0FBSyxNQUFNLEtBQUssT0FBTztBQUFBLFFBQzFDO0FBQ0EsYUFBSyxXQUFXLEtBQUssVUFBVSxLQUFLO0FBQUEsTUFDdEM7QUFFQSxvQkFBYztBQUNkLFdBQUssV0FBVyxPQUFPLFlBQVksZUFBZSxHQUFHO0FBQUEsSUFDdkQ7QUFBQSxJQUVBLFVBQWdCO0FBQ2QsV0FBSyxlQUFlO0FBQ3BCLFVBQUksS0FBSyxhQUFhLE1BQU07QUFDMUIsZUFBTyxjQUFjLEtBQUssUUFBUTtBQUNsQyxhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksS0FBbUIsTUFBZ0IsTUFBb0I7QUFDekUsWUFBTSxNQUFNLElBQUk7QUFFaEIsWUFBTSxZQUFZLENBQUMsT0FBTyxPQUFPLE9BQU8sT0FBTyxPQUFPLE9BQU8sSUFBTSxLQUFLO0FBQ3hFLFVBQUksT0FBTyxNQUFNLEdBQUc7QUFDbEIsY0FBTSxPQUFPLFVBQVUsS0FBSyxNQUFNLE9BQU8sQ0FBQyxJQUFJLFVBQVUsTUFBTTtBQUM5RCxjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsTUFBTSxHQUFHO0FBQ3RDLGVBQU8sT0FBTztBQUNkLGVBQU8sVUFBVSxlQUFlLEtBQUssR0FBRztBQUN4QyxhQUFLLEtBQUssZUFBZSxNQUFPLEdBQUc7QUFDbkMsYUFBSyxLQUFLLHdCQUF3QixNQUFNLE1BQU0sSUFBSTtBQUNsRCxhQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3hELFlBQUksUUFBUSxNQUFNO0FBQ2xCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxJQUFJO0FBQ2pCLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUFBLE1BQ3JCO0FBR0EsWUFBTSxXQUFXLENBQUMsUUFBUSxRQUFRLEtBQU8sUUFBUSxLQUFPLFFBQVEsS0FBTyxNQUFNO0FBQzdFLFVBQUksT0FBTyxNQUFNLEdBQUc7QUFDbEIsY0FBTSxPQUFPLFNBQVMsS0FBSyxNQUFNLE9BQU8sQ0FBQyxJQUFJLFNBQVMsTUFBTTtBQUM1RCxjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxNQUFNLEdBQUc7QUFDdEMsYUFBSyxLQUFLLGVBQWUsTUFBTyxHQUFHO0FBQ25DLGFBQUssS0FBSyx3QkFBd0IsT0FBTyxNQUFNLElBQUk7QUFDbkQsYUFBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUN4RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsSUFBSTtBQUNqQixZQUFJLE1BQU0sR0FBRztBQUNiLFlBQUksS0FBSyxNQUFNLElBQUk7QUFBQSxNQUNyQjtBQUdBLFVBQUksT0FBTyxNQUFNLEdBQUc7QUFDbEIsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsTUFBTSxHQUFHO0FBQ3RDLGFBQUssS0FBSyxlQUFlLE1BQU8sR0FBRztBQUNuQyxhQUFLLEtBQUssd0JBQXdCLE9BQU8sTUFBTSxJQUFLO0FBQ3BELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFDeEQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUk7QUFDakIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxLQUFLO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBQUEsSUFFQSxXQUFpQjtBQUNmLFlBQU0sUUFBUSxZQUFZLElBQUk7QUFDOUIsVUFBSSxRQUFRLEtBQUssYUFBYSxHQUFJO0FBQ2xDLFdBQUssYUFBYTtBQUNsQixXQUFLLFFBQVEsQ0FBQyxLQUFLLFNBQVM7QUFDMUIsY0FBTSxNQUFNLElBQUk7QUFDaEIsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFlBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFDMUQsYUFBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLEtBQUs7QUFDekQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUk7QUFDakIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsTUFDckIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFdBQUssUUFBUSxDQUFDLEtBQUssU0FBUztBQUMxQixjQUFNLE1BQU0sSUFBSTtBQUNoQixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDckMsWUFBSSxVQUFVLDZCQUE2QixLQUFLLE1BQU0sSUFBSTtBQUMxRCxhQUFLLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbEMsYUFBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUN4RCxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsSUFBSTtBQUNqQixZQUFJLE1BQU0sR0FBRztBQUNiLFlBQUksS0FBSyxNQUFNLEtBQUs7QUFBQSxNQUN0QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsbUJBQXlCO0FBQ3ZCLFdBQUssUUFBUSxDQUFDLEtBQUssU0FBUztBQUMxQixjQUFNLE1BQU0sSUFBSTtBQUNoQixjQUFNLFFBQVEsQ0FBQyxRQUFRLEtBQU8sUUFBUSxHQUFLO0FBQzNDLGNBQU0sUUFBUSxDQUFDLE1BQU0sUUFBUTtBQUMzQixnQkFBTSxJQUFJLE1BQU0sTUFBTTtBQUN0QixnQkFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQUksT0FBTztBQUNYLGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsaUJBQU8sT0FBTztBQUNkLGlCQUFPLFVBQVUsZUFBZSxNQUFNLENBQUM7QUFDdkMsY0FBSSxVQUFVLGVBQWUsTUFBTSxDQUFDO0FBQ3BDLGVBQUssS0FBSyxlQUFlLE1BQU8sQ0FBQztBQUNqQyxlQUFLLEtBQUssd0JBQXdCLE1BQU0sSUFBSSxJQUFJO0FBQ2hELGVBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLEtBQUs7QUFDdkQsY0FBSSxRQUFRLE1BQU07QUFDbEIsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxJQUFJO0FBQ2pCLGNBQUksTUFBTSxDQUFDO0FBQ1gsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxtQkFBeUI7QUFDdkIsV0FBSyxRQUFRLENBQUMsS0FBSyxTQUFTO0FBQzFCLGNBQU0sTUFBTSxJQUFJO0FBQ2hCLGNBQU0sUUFBUSxDQUFDLEtBQUssUUFBUSxNQUFNO0FBQ2xDLGNBQU0sUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUN0QixnQkFBTSxJQUFJLE1BQU0sSUFBSTtBQUNwQixnQkFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQUksT0FBTztBQUNYLGNBQUksVUFBVSxlQUFlLEdBQUcsQ0FBQztBQUNqQyxlQUFLLEtBQUssZUFBZSxNQUFNLENBQUM7QUFDaEMsZUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxjQUFJLFFBQVEsSUFBSTtBQUNoQixlQUFLLFFBQVEsSUFBSTtBQUNqQixjQUFJLE1BQU0sQ0FBQztBQUNYLGNBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxRQUNuQixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsb0JBQTBCO0FBQ3hCLFdBQUssUUFBUSxDQUFDLEtBQUssU0FBUztBQUMxQixjQUFNLE1BQU0sSUFBSTtBQUNoQixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxRQUFRLEdBQUc7QUFDeEMsYUFBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLEtBQUs7QUFDekQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLElBQUk7QUFDakIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsTUFDckIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLGNBQW9CO0FBQ2xCLFdBQUssUUFBUSxDQUFDLEtBQUssU0FBUztBQUMxQixjQUFNLE1BQU0sSUFBSTtBQUNoQixjQUFNLFFBQVEsQ0FBQyxRQUFRLFFBQVEsUUFBUSxNQUFNO0FBQzdDLGNBQU0sUUFBUSxDQUFDLE1BQU0sUUFBUTtBQUMzQixnQkFBTSxJQUFJLE1BQU0sTUFBTTtBQUN0QixnQkFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQUksT0FBTztBQUNYLGNBQUksVUFBVSxlQUFlLE1BQU0sQ0FBQztBQUNwQyxlQUFLLEtBQUssZUFBZSxNQUFPLENBQUM7QUFDakMsZUFBSyxLQUFLLHdCQUF3QixLQUFLLElBQUksS0FBSztBQUNoRCxlQUFLLEtBQUssNkJBQTZCLE1BQU8sSUFBSSxJQUFJO0FBQ3RELGNBQUksUUFBUSxJQUFJO0FBQ2hCLGVBQUssUUFBUSxJQUFJO0FBQ2pCLGNBQUksTUFBTSxDQUFDO0FBQ1gsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxZQUFrQjtBQUNoQixXQUFLLFFBQVEsQ0FBQyxLQUFLLFNBQVM7QUFDMUIsY0FBTSxNQUFNLElBQUk7QUFDaEIsU0FBQyxLQUFLLE1BQU0sRUFBRSxRQUFRLENBQUMsTUFBTSxRQUFRO0FBQ25DLGdCQUFNLElBQUksTUFBTSxNQUFNO0FBQ3RCLGdCQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBSSxPQUFPO0FBQ1gsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxpQkFBTyxPQUFPO0FBQ2QsaUJBQU8sVUFBVSxlQUFlLEtBQUssQ0FBQztBQUN0QyxjQUFJLFVBQVUsZUFBZSxNQUFNLENBQUM7QUFDcEMsZUFBSyxLQUFLLGVBQWUsS0FBSyxDQUFDO0FBQy9CLGVBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLElBQUk7QUFDdEQsY0FBSSxRQUFRLE1BQU07QUFDbEIsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxJQUFJO0FBQ2pCLGNBQUksTUFBTSxDQUFDO0FBQ1gsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxRQUFRLElBQXVEO0FBQ3JFLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxPQUFPLEtBQUssTUFBTTtBQUN4QixVQUFJLENBQUMsT0FBTyxDQUFDLFFBQVEsS0FBSyxNQUFNLFFBQVEsRUFBRztBQUMzQyxVQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLFlBQUksT0FBTyxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQzdCO0FBQ0EsU0FBRyxLQUFLLElBQUk7QUFBQSxJQUNkO0FBQUEsSUFFQSxVQUFnQjtBQUNkLFdBQUssUUFBUTtBQUNiLFdBQUssTUFBTSxRQUFRO0FBQUEsSUFDckI7QUFBQSxFQUNGOzs7QUMxUU8sTUFBTSxrQkFBTixNQUFzQjtBQUFBLElBQ25CO0FBQUEsSUFDQTtBQUFBLElBQ0EsUUFBUTtBQUFBLElBQ1IsU0FBUztBQUFBLElBQ1QsTUFBTTtBQUFBLElBQ04sUUFBb0IsQ0FBQztBQUFBLElBQ3JCLFVBQVU7QUFBQSxJQUNWLGFBQWE7QUFBQSxJQUNiLFVBQVU7QUFBQSxJQUNWO0FBQUEsSUFFUixZQUFZLFFBQTJCO0FBQ3JDLFdBQUssU0FBUztBQUNkLFdBQUssTUFBTSxPQUFPLFdBQVcsSUFBSTtBQUNqQyxXQUFLLFVBQVU7QUFDZixXQUFLLE9BQU87QUFDWixXQUFLLGdCQUFnQixNQUFNLEtBQUssT0FBTztBQUN2QyxhQUFPLGlCQUFpQixVQUFVLEtBQUssYUFBYTtBQUFBLElBQ3REO0FBQUEsSUFFUSxZQUFrQjtBQUN4QixXQUFLLFFBQVEsQ0FBQztBQUNkLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sVUFBVSxJQUFJLE1BQU07QUFDMUIsYUFBSyxNQUFNLEtBQUs7QUFBQSxVQUNkLEdBQUcsS0FBSyxPQUFPO0FBQUEsVUFDZixHQUFHLEtBQUssT0FBTztBQUFBLFVBQ2YsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDNUIsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDNUIsUUFBUSxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUIsT0FBTyxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxVQUNqQyxPQUFPLFVBQVUsWUFBWTtBQUFBLFFBQy9CLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRUEsYUFBYSxZQUFvQixTQUF3QjtBQUN2RCxXQUFLLGFBQWE7QUFDbEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVBLFNBQWU7QUFDYixZQUFNLE9BQU8sS0FBSyxPQUFPLGVBQWUsc0JBQXNCO0FBQzlELFdBQUssUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sTUFBTSxTQUFTLE9BQU8sVUFBVSxDQUFDO0FBQ3ZFLFdBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sTUFBTSxVQUFVLE9BQU8sV0FBVyxDQUFDO0FBQzFFLFdBQUssTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ25ELFdBQUssT0FBTyxRQUFRLEtBQUssTUFBTSxLQUFLLFFBQVEsS0FBSyxHQUFHO0FBQ3BELFdBQUssT0FBTyxTQUFTLEtBQUssTUFBTSxLQUFLLFNBQVMsS0FBSyxHQUFHO0FBQ3RELFdBQUssT0FBTyxNQUFNLFFBQVEsR0FBRyxLQUFLLEtBQUs7QUFDdkMsV0FBSyxPQUFPLE1BQU0sU0FBUyxHQUFHLEtBQUssTUFBTTtBQUFBLElBQzNDO0FBQUEsSUFFQSxPQUFPLElBQWtCO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFVBQUksQ0FBQyxJQUFLO0FBRVYsV0FBSyxXQUFXO0FBQ2hCLFVBQUksS0FBSztBQUNULFVBQUksTUFBTSxLQUFLLEtBQUssS0FBSyxHQUFHO0FBRzVCLFlBQU0sT0FBTyxJQUFJO0FBQUEsUUFDZixLQUFLLFFBQVE7QUFBQSxRQUNiLEtBQUssU0FBUztBQUFBLFFBQ2Q7QUFBQSxRQUNBLEtBQUssUUFBUTtBQUFBLFFBQ2IsS0FBSyxTQUFTO0FBQUEsUUFDZCxLQUFLLElBQUksS0FBSyxPQUFPLEtBQUssTUFBTSxJQUFJO0FBQUEsTUFDdEM7QUFDQSxXQUFLLGFBQWEsR0FBRyxTQUFTO0FBQzlCLFdBQUssYUFBYSxNQUFNLFNBQVM7QUFDakMsV0FBSyxhQUFhLEdBQUcsU0FBUztBQUM5QixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxLQUFLLE9BQU8sS0FBSyxNQUFNO0FBRzFDLFlBQU0sV0FBVztBQUNqQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLGVBQVMsSUFBSyxLQUFLLFVBQVUsSUFBSyxVQUFVLElBQUksS0FBSyxPQUFPLEtBQUssVUFBVTtBQUN6RSxZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPLEdBQUcsS0FBSyxNQUFNO0FBQUEsTUFDM0I7QUFDQSxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssUUFBUSxLQUFLLFVBQVU7QUFDOUMsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxLQUFLLE9BQU8sQ0FBQztBQUFBLE1BQzFCO0FBQ0EsVUFBSSxPQUFPO0FBR1gsWUFBTSxhQUFhLEtBQUssVUFBVSxPQUFPO0FBQ3pDLFdBQUssYUFBYSxLQUFLLEtBQUssU0FBUyxNQUFNLFdBQVcsWUFBWSxHQUFLLEVBQUU7QUFDekUsV0FBSyxhQUFhLEtBQUssS0FBSyxTQUFTLE1BQU0sV0FBVyxhQUFhLEtBQUssS0FBSyxFQUFFO0FBRy9FLFlBQU0sY0FBYyxLQUFLLFVBQ3JCLEtBQ0EsS0FBSyxJQUFJLEtBQUssTUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTyxLQUFLLGFBQWEsT0FBUSxLQUFLLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFFdEcsZUFBUyxJQUFJLEdBQUcsSUFBSSxhQUFhLEtBQUs7QUFDcEMsY0FBTSxJQUFJLEtBQUssTUFBTSxDQUFDO0FBQ3RCLFVBQUUsS0FBSyxFQUFFLElBQUksRUFBRSxLQUFLLEtBQUssS0FBSztBQUM5QixVQUFFLEtBQUssRUFBRSxJQUFJLEVBQUUsS0FBSyxLQUFLLEtBQUs7QUFDOUIsY0FBTSxLQUFLLEVBQUUsSUFBSSxLQUFLO0FBQ3RCLGNBQU0sS0FBSyxFQUFFLElBQUksS0FBSztBQUN0QixjQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxFQUFFLEtBQUs7QUFFakUsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLFFBQVEsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN4QyxZQUFJLFlBQVksRUFBRTtBQUNsQixZQUFJLGVBQWUsS0FBSyxVQUFVLE9BQU8sT0FBTztBQUNoRCxZQUFJLEtBQUs7QUFHVCxZQUFJLElBQUksTUFBTSxHQUFHO0FBQ2YsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLElBQUksSUFBSSxFQUFFLFNBQVMsUUFBUSxJQUFJLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckQsY0FBSSxjQUFjLEVBQUU7QUFDcEIsY0FBSSxlQUFlLEtBQUssVUFBVSxPQUFPLFNBQVMsSUFBSSxRQUFRO0FBQzlELGNBQUksWUFBWTtBQUNoQixjQUFJLE9BQU87QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUVBLFVBQUksY0FBYztBQUNsQixVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxhQUNOLEtBQ0EsT0FDQSxPQUNBLE9BQ0EsYUFDQSxXQUNNO0FBQ04sVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRO0FBQ2QsZUFBUyxJQUFJLEdBQUcsS0FBSyxPQUFPLEtBQUs7QUFDL0IsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLElBQUksSUFBSSxLQUFLO0FBQ25CLGNBQU0sa0JBQWtCLElBQUksT0FBTztBQUNuQyxjQUFNLE9BQU8sS0FBSyxJQUFJLENBQUMsaUJBQWlCLGNBQWM7QUFDdEQsY0FBTSxPQUNKLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxVQUFVLE1BQU0sV0FBVyxJQUFJLEtBQ3RELEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxVQUFVLE1BQU0sV0FBVyxJQUFJO0FBQ3ZELGNBQU0sSUFBSSxRQUFRLE9BQU8sWUFBWSxNQUFNLE9BQU87QUFDbEQsWUFBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLFlBQ3ZCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxNQUN0QjtBQUNBLFVBQUksY0FBYztBQUNsQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVBLFVBQWdCO0FBQ2QsYUFBTyxvQkFBb0IsVUFBVSxLQUFLLGFBQWE7QUFBQSxJQUN6RDtBQUFBLEVBQ0Y7OztBQzNLTyxNQUFNLGFBQXdEO0FBQUEsSUFDbkUsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxJQUNaO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQWlCO0FBQ3ZCLE1BQU0sc0JBQXNCO0FBQzVCLE1BQU0sa0JBQWtCO0FBQ3hCLE1BQU0sa0JBQWtCO0FBQ3hCLE1BQU0sY0FBYztBQUVwQixNQUFNLFNBQXdCO0FBQUEsSUFDbkM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLFVBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQSxVQUFVO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsT0FBTztBQUFBLFVBQ0wsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLFVBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQSxVQUFVO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsT0FBTztBQUFBLFVBQ0wsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxjQUFjO0FBQUEsUUFDWixpQkFBaUI7QUFBQSxRQUNqQixLQUFLO0FBQUEsUUFDTCxVQUFVO0FBQUEsUUFDVixRQUFRO0FBQUEsUUFDUixTQUFTO0FBQUEsVUFDUCxFQUFFLFdBQVcsU0FBUyxpQkFBaUIsS0FBSztBQUFBLFVBQzVDLEVBQUUsV0FBVyxTQUFTLGdCQUFnQixNQUFNO0FBQUEsUUFDOUM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLFVBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQSxVQUFVO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsT0FBTztBQUFBLFVBQ0wsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxjQUFjO0FBQUEsUUFDWixpQkFBaUI7QUFBQSxRQUNqQixLQUFLO0FBQUEsUUFDTCxVQUFVO0FBQUEsUUFDVixRQUFRO0FBQUEsUUFDUixTQUFTO0FBQUEsVUFDUCxFQUFFLFdBQVcsU0FBUyxnQkFBZ0IsT0FBTyxpQkFBaUIsTUFBTTtBQUFBLFFBQ3RFO0FBQUEsTUFDRjtBQUFBLE1BQ0EsU0FBUztBQUFBLFFBQ1AsWUFBWTtBQUFBLFFBQ1osaUJBQWlCO0FBQUEsUUFDakIsT0FDRTtBQUFBLFFBQ0YsY0FBYztBQUFBLFFBQ2QsU0FBUztBQUFBLFVBQ1A7QUFBQSxZQUNFLElBQUk7QUFBQSxZQUNKLE9BQU87QUFBQSxZQUNQLGFBQWE7QUFBQSxZQUNiLGFBQWEsQ0FBQyxNQUNaLEdBQUcsRUFBRSxPQUFPLE1BQU0saUJBQWlCLFFBQVEsQ0FBQyxDQUFDLGFBQVUsRUFBRSxPQUFPLE1BQU0sYUFBYSxRQUFRLENBQUMsQ0FBQyxZQUFPLEVBQUUsT0FBTyxNQUFNLFlBQVksUUFBUSxDQUFDLENBQUM7QUFBQSxZQUMzSSxhQUNFO0FBQUEsWUFDRixXQUFXO0FBQUEsVUFDYjtBQUFBLFVBQ0E7QUFBQSxZQUNFLElBQUk7QUFBQSxZQUNKLE9BQU87QUFBQSxZQUNQLGFBQWE7QUFBQSxZQUNiLGFBQWEsQ0FBQyxNQUFNLE9BQU8sRUFBRSxVQUFVLFNBQU0sRUFBRSxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDN0QsYUFDRTtBQUFBLFlBQ0YsV0FBVztBQUFBLFVBQ2I7QUFBQSxVQUNBO0FBQUEsWUFDRSxJQUFJO0FBQUEsWUFDSixPQUFPO0FBQUEsWUFDUCxhQUFhO0FBQUEsWUFDYixhQUFhLENBQUMsTUFBTSxHQUFHLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDcEQsYUFDRTtBQUFBLFlBQ0YsV0FBVztBQUFBLFVBQ2I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixpQkFBaUI7QUFBQSxNQUNqQixVQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsUUFDTixPQUFPO0FBQUEsVUFDTCxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsVUFBVTtBQUFBLFVBQ1IsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsY0FBYztBQUFBLFFBQ1osaUJBQWlCO0FBQUEsUUFDakIsS0FBSztBQUFBLFFBQ0wsVUFBVTtBQUFBLFFBQ1YsUUFBUTtBQUFBLFFBQ1IsU0FBUztBQUFBLFVBQ1AsRUFBRSxXQUFXLFNBQVMsZ0JBQWdCLE9BQU8saUJBQWlCLEtBQUs7QUFBQSxVQUNuRSxFQUFFLFdBQVcsWUFBWSxnQkFBZ0IsS0FBSztBQUFBLFFBQ2hEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixpQkFBaUI7QUFBQSxNQUNqQixVQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsUUFDTixPQUFPO0FBQUEsVUFDTCxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsVUFBVTtBQUFBLFVBQ1IsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsY0FBYztBQUFBLFFBQ1osaUJBQWlCO0FBQUEsUUFDakIsS0FBSztBQUFBLFFBQ0wsVUFBVTtBQUFBLFFBQ1YsUUFBUTtBQUFBLFFBQ1IsU0FBUztBQUFBLFVBQ1AsRUFBRSxXQUFXLFlBQVksZ0JBQWdCLE9BQU87QUFBQSxVQUNoRCxFQUFFLFdBQVcsU0FBUyxnQkFBZ0IsTUFBTTtBQUFBLFFBQzlDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsU0FBUztBQUFBLFFBQ1AsWUFBWTtBQUFBLFFBQ1osaUJBQWlCO0FBQUEsUUFDakIsT0FDRTtBQUFBLFFBQ0YsY0FBYztBQUFBLFFBQ2QsU0FBUztBQUFBLFVBQ1A7QUFBQSxZQUNFLElBQUk7QUFBQSxZQUNKLE9BQU87QUFBQSxZQUNQLGFBQWE7QUFBQSxZQUNiLGFBQWEsQ0FBQyxNQUFNLE9BQUksRUFBRSxJQUFJLFFBQVEsQ0FBQyxDQUFDLFVBQVUsRUFBRSxVQUFVO0FBQUEsWUFDOUQsYUFDRTtBQUFBLFlBQ0YsV0FBVztBQUFBLFVBQ2I7QUFBQSxVQUNBO0FBQUEsWUFDRSxJQUFJO0FBQUEsWUFDSixPQUFPO0FBQUEsWUFDUCxhQUFhO0FBQUEsWUFDYixhQUFhLENBQUMsTUFBTSxHQUFHLEVBQUUsT0FBTyxNQUFNLGlCQUFpQixRQUFRLENBQUMsQ0FBQztBQUFBLFlBQ2pFLGFBQ0U7QUFBQSxZQUNGLFdBQVc7QUFBQSxVQUNiO0FBQUEsVUFDQTtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsYUFBYTtBQUFBLFlBQ2IsYUFBYSxDQUFDLE1BQU0sR0FBRyxFQUFFLFlBQVksUUFBUSxDQUFDLENBQUM7QUFBQSxZQUMvQyxhQUNFO0FBQUEsWUFDRixXQUFXO0FBQUEsVUFDYjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLFVBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLGFBQWE7QUFBQSxVQUNiLGdCQUFnQjtBQUFBLFVBQ2hCLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLGdCQUFnQjtBQUFBLFVBQ2hCLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQSxVQUFVO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxhQUFhO0FBQUEsVUFDYixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixnQkFBZ0I7QUFBQSxVQUNoQixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0EsT0FBTztBQUFBLFVBQ0wsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsYUFBYTtBQUFBLFVBQ2IsZ0JBQWdCO0FBQUEsVUFDaEIsYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsZ0JBQWdCO0FBQUEsVUFDaEIsV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxjQUFjO0FBQUEsUUFDWixpQkFBaUI7QUFBQSxRQUNqQixLQUFLO0FBQUEsUUFDTCxVQUFVO0FBQUEsUUFDVixRQUFRO0FBQUEsUUFDUixTQUFTO0FBQUEsVUFDUCxFQUFFLFdBQVcsU0FBUyxnQkFBZ0IsT0FBTyxpQkFBaUIsS0FBSztBQUFBLFVBQ25FLEVBQUUsV0FBVyxTQUFTLGlCQUFpQixLQUFLO0FBQUEsUUFDOUM7QUFBQSxNQUNGO0FBQUEsTUFDQSxTQUFTO0FBQUEsUUFDUCxZQUFZO0FBQUEsUUFDWixpQkFBaUI7QUFBQSxRQUNqQixPQUNFO0FBQUEsUUFDRixjQUFjO0FBQUEsUUFDZCxTQUFTO0FBQUEsVUFDUDtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsYUFBYTtBQUFBLFlBQ2IsYUFBYSxDQUFDLE1BQ1osR0FBRyxLQUFLLElBQUksRUFBRSxtQkFBbUIsRUFBRSxpQkFBaUIsRUFBRSxRQUFRLENBQUMsQ0FBQyxlQUFZLEVBQUUsSUFBSSxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQzlGLGFBQ0U7QUFBQSxZQUNGLFdBQVc7QUFBQSxVQUNiO0FBQUEsVUFDQTtBQUFBLFlBQ0UsSUFBSTtBQUFBLFlBQ0osT0FBTztBQUFBLFlBQ1AsYUFBYTtBQUFBLFlBQ2IsYUFBYSxDQUFDLE1BQU0sSUFBSSxFQUFFLGNBQWMsRUFBRSxjQUFjLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDbEUsYUFDRTtBQUFBLFlBQ0YsV0FBVztBQUFBLFVBQ2I7QUFBQSxVQUNBO0FBQUEsWUFDRSxJQUFJO0FBQUEsWUFDSixPQUFPO0FBQUEsWUFDUCxhQUFhO0FBQUEsWUFDYixhQUFhLENBQUMsTUFBTSxHQUFHLEVBQUUsT0FBTyxNQUFNLGlCQUFpQixRQUFRLENBQUMsQ0FBQztBQUFBLFlBQ2pFLGFBQ0U7QUFBQSxZQUNGLFdBQVc7QUFBQSxVQUNiO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVPLE1BQU0sZ0JBQWdCO0FBQUEsSUFDM0I7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7OztBQ3hiTyxNQUFNLGNBQTJCLENBQUMsU0FBUyxZQUFZLE9BQU87QUFFOUQsV0FBUyxrQkFBa0IsWUFBNEI7QUFDNUQsVUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLGFBQWEsZUFBZTtBQUN0RCxXQUFPLEtBQUssTUFBTyxRQUFRLE1BQU8sRUFBRTtBQUFBLEVBQ3RDO0FBRU8sV0FBUyx3QkFBd0IsUUFBd0I7QUFDOUQsVUFBTSxXQUFXLEtBQUssTUFBTyxLQUFLLElBQUksR0FBRyxNQUFNLElBQUksS0FBTSxHQUFHO0FBQzVELFVBQU0sU0FBUyxrQkFBa0I7QUFDakMsVUFBTSxVQUFVLEtBQUssTUFBTSxTQUFTLFdBQVcsSUFBSTtBQUNuRCxXQUFPLEtBQUssSUFBSSxpQkFBaUIsS0FBSyxJQUFJLGlCQUFpQixPQUFPLENBQUM7QUFBQSxFQUNyRTtBQUVPLFdBQVMsV0FBVyxZQUE0QjtBQUVyRCxXQUFRLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLFVBQVUsQ0FBQyxJQUFLO0FBQUEsRUFDdkQ7QUFFTyxXQUFTLG1CQUNkLE9BQ0EsZUFDa0M7QUFDbEMsVUFBTSxTQUEyQztBQUFBLE1BQy9DLE9BQU8sRUFBRSxHQUFHLE1BQU0sT0FBTyxNQUFNO0FBQUEsTUFDL0IsVUFBVSxFQUFFLEdBQUcsTUFBTSxPQUFPLFNBQVM7QUFBQSxNQUNyQyxPQUFPLEVBQUUsR0FBRyxNQUFNLE9BQU8sTUFBTTtBQUFBLElBQ2pDO0FBQ0EsUUFBSSxpQkFBaUIsTUFBTSxjQUFjO0FBQ3ZDLGlCQUFXLE9BQU8sTUFBTSxhQUFhLFNBQVM7QUFDNUMsY0FBTSxTQUFTLE9BQU8sSUFBSSxTQUFTO0FBQ25DLFlBQUksSUFBSSxtQkFBbUIsUUFBVztBQUNwQyxpQkFBTyxnQkFBZ0IsTUFBTSxPQUFPLGdCQUFnQixJQUFJLGdCQUFnQixNQUFNLElBQUk7QUFBQSxRQUNwRjtBQUNBLFlBQUksSUFBSSxvQkFBb0IsUUFBVztBQUNyQyxpQkFBTyxpQkFBaUIsTUFBTSxPQUFPLGlCQUFpQixJQUFJLGlCQUFpQixNQUFNLElBQUk7QUFBQSxRQUN2RjtBQUNBLFlBQUksSUFBSSxtQkFBbUIsUUFBVztBQUNwQyxpQkFBTyxpQkFBaUIsTUFBTSxPQUFPLGlCQUFpQixJQUFJLGdCQUFnQixNQUFNLElBQUk7QUFBQSxRQUN0RjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFFTyxXQUFTLG9CQUNkLE9BQ0EsWUFDQSxTQUNBLGVBQ2M7QUFDZCxVQUFNLGtCQUFrQixtQkFBbUIsT0FBTyxhQUFhO0FBQy9ELFVBQU0sTUFBTSxXQUFXLFVBQVU7QUFDakMsVUFBTSxhQUFhLGtCQUFrQixVQUFVO0FBRy9DLFVBQU0sVUFBcUM7QUFBQSxNQUN6QyxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsSUFDVDtBQUNBLFFBQUksZUFBZTtBQUNuQixRQUFJLFdBQVc7QUFDZixRQUFJLFlBQVk7QUFFaEIsZUFBVyxNQUFNLGFBQWE7QUFDNUIsWUFBTSxJQUFJLGdCQUFnQixFQUFFO0FBQzVCLFlBQU0sT0FBTyxFQUFFLGNBQWMsRUFBRSxpQkFBaUIsSUFBSSxFQUFFLGVBQWUsRUFBRTtBQUN2RSxjQUFRLEVBQUUsSUFBSTtBQUNkLHNCQUFnQixFQUFFLGNBQWM7QUFDaEMsa0JBQVksRUFBRSxjQUFjLEVBQUU7QUFDOUIsbUJBQWEsRUFBRSxjQUFjLEVBQUU7QUFBQSxJQUNqQztBQUVBLFVBQU0sV0FBc0M7QUFBQSxNQUMxQyxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsSUFDVDtBQUNBLFFBQUksb0JBQW9CO0FBRXhCLGVBQVcsTUFBTSxhQUFhO0FBQzVCLFlBQU0sSUFBSSxnQkFBZ0IsRUFBRTtBQUM1QixlQUFTLEVBQUUsSUFBSyxFQUFFLGNBQWMsUUFBUSxFQUFFLElBQUssS0FBSyxJQUFJLE1BQVEsWUFBWTtBQUM1RSwyQkFBcUIsU0FBUyxFQUFFLElBQUksUUFBUSxFQUFFO0FBQUEsSUFDaEQ7QUFFQSxRQUFJLFdBQVc7QUFDZixRQUFJLGdCQUFnQjtBQUNwQixRQUFJLFlBQVk7QUFDaEIsUUFBSSxTQUFTO0FBRWIsVUFBTSxnQkFBZ0IsQ0FBQztBQUV2QixlQUFXLE1BQU0sYUFBYTtBQUM1QixZQUFNLElBQUksZ0JBQWdCLEVBQUU7QUFDNUIsWUFBTSxTQUFVLFNBQVMsRUFBRSxJQUFJLFFBQVEsRUFBRSxJQUFLLEtBQUssSUFBSSxNQUFRLGlCQUFpQjtBQUVoRixZQUFNLGNBQWMsRUFBRSxhQUFhLE9BQU8sS0FBSyxLQUFLLFVBQVU7QUFDOUQsWUFBTSxnQkFBZ0IsTUFBTSxFQUFFLGlCQUFpQixhQUFhLE1BQU0sSUFBSTtBQUV0RSxrQkFBWSxTQUFTLEVBQUUsSUFBSTtBQUMzQix1QkFBaUIsU0FBUztBQUMxQixtQkFBYSxFQUFFLGNBQWMsRUFBRTtBQUMvQixnQkFBVSxLQUFLLElBQUksU0FBUyxFQUFFLFdBQVc7QUFFekMsWUFBTSxVQUFVLFNBQVMsRUFBRSxlQUFlO0FBQzFDLFlBQU0sU0FDSixLQUFLLElBQUksTUFBTSxLQUFLLE1BQU0sYUFBYSxTQUFTLElBQUksVUFBVTtBQUVoRSxvQkFBYyxFQUFFLElBQUk7QUFBQSxRQUNsQjtBQUFBLFFBQ0EsT0FBTyxFQUFFO0FBQUEsUUFDVCxXQUFXLEVBQUUsY0FBYztBQUFBLFFBQzNCLGNBQWMsU0FBUyxFQUFFLElBQUk7QUFBQSxRQUM3QixhQUFhLFNBQVM7QUFBQSxRQUN0QixrQkFBa0IsUUFBUSxFQUFFO0FBQUEsUUFDNUIsYUFBYSxNQUFNLEVBQUUsY0FBYyxLQUFLLElBQUksTUFBTSxTQUFTLEVBQUUsQ0FBQyxHQUFHLEtBQUssR0FBRztBQUFBLFFBQ3pFLGNBQWMsRUFBRSxnQkFBZ0I7QUFBQSxRQUNoQyxlQUFlLEVBQUUsaUJBQWlCO0FBQUEsUUFDbEMsa0JBQWtCLFFBQVEsRUFBRSxJQUFJO0FBQUEsUUFDaEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sY0FBYyxXQUFXO0FBQy9CLFVBQU0sZUFBZSxNQUFNO0FBQzNCLFVBQU0sbUJBQW1CLGdCQUFnQjtBQUN6QyxVQUFNLG9CQUFvQixNQUFNO0FBQ2hDLFVBQU0sZUFBZSxZQUFZO0FBQ2pDLFVBQU0sZ0JBQWdCLE1BQU07QUFFNUIsVUFBTSxPQUFPLE1BQU0sbUJBQW1CLEtBQUssR0FBRyxHQUFHO0FBQ2pELFVBQU0sUUFBUSxNQUFNLG1CQUFtQixLQUFLLEdBQUcsR0FBRztBQUNsRCxVQUFNLE9BQU8sTUFBTSxvQkFBb0IsS0FBSyxHQUFHLEdBQUc7QUFDbEQsVUFBTSxRQUFRLE1BQU0sb0JBQW9CLEtBQUssR0FBRyxHQUFHO0FBRW5ELFVBQU0sYUFBYSxLQUFLLElBQUksTUFBTSxJQUFJO0FBQ3RDLFVBQU0sY0FBYyxLQUFLLElBQUksT0FBTyxLQUFLO0FBQ3pDLFVBQU0sWUFBWSxlQUFlLGFBQWE7QUFHOUMsVUFBTSxTQUFTLE1BQU0sU0FBUztBQUM5QixVQUFNLFlBQ0osVUFBVSxNQUFNLFFBQVEsVUFBVSxJQUFNLGFBQWE7QUFFdkQsV0FBTztBQUFBLE1BQ0w7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsU0FBUyxDQUFDLE1BQU0sS0FBSztBQUFBLE1BQ3JCLFVBQVUsQ0FBQyxNQUFNLEtBQUs7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsY0FBYyxZQUFZLENBQUMsWUFBWSxXQUFXLElBQUk7QUFBQSxNQUN0RDtBQUFBLE1BQ0E7QUFBQSxNQUNBLGlCQUFpQixXQUFXO0FBQUEsTUFDNUIsa0JBQWtCLFlBQVk7QUFBQSxNQUM5QixRQUFRO0FBQUEsSUFDVjtBQUFBLEVBQ0Y7QUFFTyxXQUFTLHNCQUNkLE1BQ0EsVUFDQSxlQUNnQjtBQUNoQixRQUFJLFNBQVMsV0FBVztBQUN0QixhQUFPO0FBQUEsUUFDTCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixTQUNFO0FBQUEsUUFDRixrQkFBa0I7QUFBQSxRQUNsQixZQUFZO0FBQUEsUUFDWixZQUFZO0FBQUEsUUFDWjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxhQUNKLFNBQVMsZ0JBQWdCLFNBQVMsZ0JBQWdCLFVBQVU7QUFDOUQsVUFBTSxVQUFVLEtBQUssSUFBSSxTQUFTLGVBQWUsU0FBUyxhQUFhO0FBQ3ZFLFVBQU0sYUFBYSxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sZ0JBQWdCLEdBQUcsQ0FBQztBQUcvRCxRQUFJLFNBQVMsU0FBUyxTQUFTLFdBQVc7QUFDeEMsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBLE9BQU87QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLFNBQVMsb0RBQWlELFNBQVMsSUFBSSxRQUFRLENBQUMsQ0FBQztBQUFBLFFBQ2pGLGtCQUFrQjtBQUFBLFFBQ2xCLFlBQVk7QUFBQSxRQUNaLFlBQVk7QUFBQSxRQUNaO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFHQSxRQUFJLFNBQVMsT0FBTztBQUNsQixVQUFJLFNBQVMsV0FBVztBQUN0QixZQUFJLFNBQVMsVUFBVSxLQUFLO0FBQzFCLGdCQUFNLGNBQWMsV0FBVztBQUMvQixpQkFBTztBQUFBLFlBQ0w7QUFBQSxZQUNBLE9BQU8sY0FBYyxTQUFTO0FBQUEsWUFDOUIsVUFBVSxjQUNOLDBDQUNBO0FBQUEsWUFDSixTQUFTLGNBQ0wsaUNBQWlDLFNBQVMsT0FBTyxRQUFRLENBQUMsQ0FBQywrQ0FBNEMsU0FBUyxJQUFJLFFBQVEsQ0FBQyxDQUFDLHVDQUM5SCx3Q0FBd0MsU0FBUyxVQUFVLFNBQU0sU0FBUyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDNUYsa0JBQWtCLGNBQWMsS0FBSztBQUFBLFlBQ3JDLGFBQWEsY0FBYyxNQUFNLE9BQU87QUFBQSxZQUN4QyxZQUFZO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQ0EsZUFBTztBQUFBLFVBQ0w7QUFBQSxVQUNBLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFNBQVMsd0VBQXdFLFNBQVMsT0FBTyxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQzNHLGtCQUFrQjtBQUFBLFVBQ2xCLFlBQVk7QUFBQSxVQUNaLFlBQVk7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxhQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsVUFBVTtBQUFBLFFBQ1YsU0FBUyw4Q0FBOEMsU0FBUyxpQkFBaUIsUUFBUSxDQUFDLENBQUMsUUFBUSxTQUFTLGtCQUFrQixRQUFRLENBQUMsQ0FBQyxZQUFTLFNBQVMsSUFBSSxRQUFRLENBQUMsQ0FBQztBQUFBLFFBQ3hLLGtCQUFrQjtBQUFBLFFBQ2xCLFlBQVk7QUFBQSxRQUNaLFlBQVk7QUFBQSxRQUNaO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFHQSxRQUFJLFNBQVMsWUFBWTtBQUN2QixZQUFNLFVBQVUsU0FBUyxVQUFVO0FBQ25DLFlBQU0sY0FBYyxLQUFLLElBQUksU0FBUyxtQkFBbUIsU0FBUyxZQUFZO0FBQzlFLFlBQU0sU0FBUyxXQUFXLGVBQWU7QUFDekMsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBLE9BQU8sU0FBUyxTQUFTO0FBQUEsUUFDekIsVUFBVSxTQUNOLDRDQUNBO0FBQUEsUUFDSixTQUFTLDRCQUE0QixTQUFTLFVBQVUsU0FBTSxTQUFTLElBQUksUUFBUSxDQUFDLENBQUMsOEJBQThCLFNBQVMsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDLG9CQUFvQixZQUFZLFFBQVEsQ0FBQyxDQUFDLDRCQUE0QixTQUFTLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUM3UCxrQkFBa0IsU0FBUyxLQUFLO0FBQUEsUUFDaEMsYUFBYSxTQUFTLE1BQU0sT0FBTztBQUFBLFFBQ25DLFlBQVk7QUFBQSxRQUNaO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFHQSxXQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0EsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsU0FBUyxpQ0FBaUMsU0FBUyxPQUFPLFFBQVEsQ0FBQyxDQUFDLCtCQUErQixTQUFTLGlCQUFpQixRQUFRLENBQUMsQ0FBQyxhQUFhLFNBQVMsYUFBYSxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ3BMLGtCQUFrQjtBQUFBLE1BQ2xCLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxXQUFTLE1BQU0sR0FBVyxLQUFhLEtBQXFCO0FBQzFELFdBQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssQ0FBQyxDQUFDO0FBQUEsRUFDdkM7OztBQ3hQTyxNQUFNLFdBQU4sTUFBZTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsSUFDQSxhQUFnQztBQUFBLElBQ2hDLGNBQWM7QUFBQSxJQUNkLGdCQUFnQjtBQUFBLElBQ2hCLHVCQUF1QjtBQUFBLElBQ3ZCLHdCQUF3QjtBQUFBO0FBQUEsSUFHeEIsT0FBMkMsQ0FBQztBQUFBLElBRXBELFlBQVksTUFBbUIsVUFBc0I7QUFDbkQsV0FBSyxPQUFPO0FBQ1osV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVBLE9BQU8sT0FBb0IsZUFBZSxPQUFhO0FBQ3JELFlBQU0sYUFBYSxNQUFNLGdCQUNyQixHQUFHLE1BQU0sY0FBYyxHQUFHLElBQUksTUFBTSxjQUFjLE9BQU8sS0FDekQ7QUFDSixZQUFNLG1CQUNKLGdCQUNBLE1BQU0sV0FBVyxLQUFLLGNBQ3RCLE1BQU0sTUFBTSxPQUFPLEtBQUssZUFDeEIsTUFBTSxrQkFBa0IsS0FBSyxpQkFDN0IsZUFBZSxLQUFLLHdCQUNwQixNQUFNLHNCQUFzQixLQUFLO0FBRW5DLFVBQUksa0JBQWtCO0FBQ3BCLGFBQUssYUFBYSxNQUFNO0FBQ3hCLGFBQUssY0FBYyxNQUFNLE1BQU07QUFDL0IsYUFBSyxnQkFBZ0IsTUFBTTtBQUMzQixhQUFLLHVCQUF1QjtBQUM1QixhQUFLLHdCQUF3QixNQUFNO0FBQ25DLGFBQUssWUFBWSxLQUFLO0FBQUEsTUFDeEI7QUFFQSxVQUFJLE1BQU0sV0FBVyxXQUFXO0FBQzlCLGFBQUssc0JBQXNCLEtBQUs7QUFBQSxNQUNsQyxXQUFXLE1BQU0sV0FBVyxXQUFXO0FBQ3JDLGFBQUssa0JBQWtCLEtBQUs7QUFBQSxNQUM5QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksT0FBMEI7QUFDNUMsV0FBSyxPQUFPLENBQUM7QUFDYixVQUFJLE1BQU0sV0FBVyxTQUFTO0FBQzVCLGFBQUssS0FBSyxZQUFZLEtBQUssZ0JBQWdCLEtBQUs7QUFDaEQsYUFBSyxLQUFLLGNBQWMsdUJBQXVCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRixlQUFLLFNBQVMsWUFBWTtBQUFBLFFBQzVCLENBQUM7QUFDRCxhQUFLLEtBQUssY0FBYyxzQkFBc0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQy9FLGVBQUssU0FBUyxhQUFhO0FBQUEsUUFDN0IsQ0FBQztBQUNEO0FBQUEsTUFDRjtBQUVBLFVBQUksTUFBTSxXQUFXLFlBQVk7QUFDL0IsYUFBSyxLQUFLLFlBQVksS0FBSyxtQkFBbUIsS0FBSztBQUNuRCxhQUFLLEtBQUssY0FBYyx5QkFBeUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xGLGVBQUssU0FBUyxjQUFjO0FBQUEsUUFDOUIsQ0FBQztBQUNEO0FBQUEsTUFDRjtBQUdBLFdBQUssS0FBSyxZQUFZO0FBQUE7QUFBQSxVQUVoQixLQUFLLGlCQUFpQixLQUFLLENBQUM7QUFBQTtBQUFBLFlBRTFCLEtBQUssb0JBQW9CLEtBQUssQ0FBQztBQUFBLFlBQy9CLEtBQUssc0JBQXNCLEtBQUssQ0FBQztBQUFBLFlBQ2pDLEtBQUsscUJBQXFCLEtBQUssQ0FBQztBQUFBO0FBQUEsVUFFbEMsTUFBTSxXQUFXLGFBQWEsTUFBTSxnQkFBZ0IsS0FBSyx1QkFBdUIsS0FBSyxJQUFJLEVBQUU7QUFBQSxVQUMzRixNQUFNLFdBQVcsY0FBYyxNQUFNLGlCQUFpQixLQUFLLHdCQUF3QixLQUFLLElBQUksRUFBRTtBQUFBO0FBQUE7QUFJcEcsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRVEsZ0JBQWdCLE9BQTRCO0FBQ2xELFlBQU0sWUFBWSxNQUFNLGFBQWEsaUJBQWlCO0FBQ3RELGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGNBS0csTUFBTSxRQUFRLGNBQWMsVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGNBNkJ0QyxZQUNJLDhDQUE4QyxNQUFNLGFBQWEsU0FBUyxxQ0FBa0MsTUFBTSxhQUFhLGVBQWUsbUJBQzlJLGdHQUNOO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtWO0FBQUEsSUFFUSxpQkFBaUIsT0FBNEI7QUFDbkQsWUFBTSxZQUNKLE1BQU0sZUFBZSxLQUFLLFlBQVksTUFBTSxlQUFlLEtBQUssWUFBWTtBQUM5RSxhQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLDBDQU0rQixNQUFNLE1BQU0sUUFBUSxpQkFBYyxNQUFNLE1BQU0sV0FBVyxZQUFZLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEseUVBU3ZDLE1BQU0sV0FBVyxnQkFBZ0IsU0FBUztBQUFBO0FBQUEsNkRBRXRELE1BQU0sV0FBVztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSwwRUFNSixNQUFNLE9BQU8sZUFBZSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSw0REFLM0MsTUFBTSxLQUFLO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSwrREFLUixLQUFLLEtBQUssTUFBTSxhQUFhLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQSxjQUkvRSxNQUFNLFFBQVEsVUFBVSxPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUszQztBQUFBLElBRVEsb0JBQW9CLE9BQTRCO0FBQ3RELFlBQU0sT0FBTyx3QkFBd0IsTUFBTSxNQUFNO0FBQ2pELFlBQU0sT0FBTyxNQUFNO0FBQ25CLFlBQU0sWUFBWSxPQUFPLElBQUksQ0FBQyxHQUFHLFFBQVE7QUFDdkMsY0FBTSxNQUFNLE1BQU0sUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLFlBQVksRUFBRSxFQUFFO0FBQ3hELGNBQU0sV0FBVyxRQUFRLE1BQU07QUFDL0IsWUFBSSxTQUFTO0FBQ2IsWUFBSSxRQUFRLEVBQUU7QUFDZCxZQUFJLEtBQUs7QUFDUCxjQUFJLENBQUMsSUFBSSxXQUFZLFVBQVM7QUFBQSxtQkFDckIsSUFBSSxTQUFTLFFBQVMsVUFBUztBQUFBLG1CQUMvQixJQUFJLFNBQVMsU0FBVSxVQUFTO0FBQUEsY0FDcEMsVUFBUztBQUFBLFFBQ2hCLFdBQVcsVUFBVTtBQUNuQixtQkFBUztBQUFBLFFBQ1g7QUFDQSxjQUFNLGFBQWEsTUFBTSxJQUFJLFdBQVcsS0FBSztBQUM3QyxlQUFPO0FBQUEsa0NBQ3FCLFdBQVcsV0FBVyxFQUFFLElBQUksTUFBTSxTQUFTLEVBQUUsWUFBWSxFQUFFLFVBQVU7QUFBQTtBQUFBO0FBQUEsNkVBRzFCLE1BQU0sc0JBQXNCLFVBQVU7QUFBQTtBQUFBLHlDQUUxRSxLQUFLO0FBQUE7QUFBQTtBQUFBLE1BRzFDLENBQUMsRUFBRSxLQUFLLEVBQUU7QUFFVixZQUFNLFVBQVUsQ0FBQyxLQUFLLEtBQUssS0FBSyxNQUFNLElBQUk7QUFFMUMsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQUk4QixNQUFNLGFBQWEsQ0FBQyxJQUFJLE9BQU8sTUFBTTtBQUFBO0FBQUEsaUNBRTdDLFNBQVM7QUFBQSxxQ0FDTCxNQUFNLE1BQU0sUUFBUTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSw0RUFNbUIsS0FBSyxVQUFVO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGdFQU05QixLQUFLLElBQUksUUFBUSxDQUFDLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQSwwRUFJTixLQUFLLFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsbUJBU3RFLGVBQWU7QUFBQSxtQkFDZixlQUFlO0FBQUEsb0JBQ2QsV0FBVztBQUFBLHFCQUNWLEtBQUssVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsWUFXeEIsUUFDQztBQUFBLFFBQ0MsQ0FBQyxNQUFNO0FBQUE7QUFBQSx3Q0FFbUIsS0FBSyxlQUFlLElBQUksV0FBVyxFQUFFO0FBQUEsK0JBQzlDLENBQUM7QUFBQSxnQkFDaEIsSUFBSSxPQUFPLGFBQWEsRUFBRTtBQUFBLGVBQzNCLENBQUM7QUFBQTtBQUFBLE1BRUosRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHVEQWFrQyxLQUFLLGdCQUFnQixRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQSxrRkFHSixLQUFLLGVBQWU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsd0RBTTlDLEtBQUssaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBLG9GQUdKLEtBQUssZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBTXZHO0FBQUEsSUFFUSxzQkFBc0IsT0FBNEI7QUFDeEQsWUFBTSxPQUFPLE1BQU07QUFDbkIsWUFBTSxXQUFXLE1BQU0saUJBQWlCLE1BQU0sTUFBTTtBQUNwRCxZQUFNLGVBQWUsTUFBTSxNQUFNLE9BQU8sS0FBSyxDQUFDLE1BQU07QUFFcEQsYUFBTztBQUFBO0FBQUEsVUFHRCxZQUFZLE1BQU0sTUFBTSxlQUNwQjtBQUFBO0FBQUEseUNBRTJCLE1BQU0sTUFBTSxhQUFhLEdBQUc7QUFBQTtBQUFBLHdCQUU3QyxNQUFNLE1BQU0sYUFBYSxRQUFRLG9CQUFlLE1BQU0sTUFBTSxhQUFhLE1BQU07QUFBQTtBQUFBO0FBQUEsWUFJekYsRUFDTjtBQUFBO0FBQUEsVUFHRSxlQUNJO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxrQkFLSSxjQUFjLElBQUksQ0FBQyxNQUFNLFNBQVMsQ0FBQyxTQUFTLEVBQUUsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFlBTTFELEVBQ047QUFBQTtBQUFBO0FBQUE7QUFBQSw2Q0FJcUMsS0FBSyxZQUFZLFlBQVksV0FBVztBQUFBLGNBQ3ZFLEtBQUssWUFBWSxzQkFBc0IscUJBQXFCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGdFQXFCVixXQUFXLE1BQU0sS0FBSztBQUFBLDRDQUMxQyxXQUFXLE1BQU0sSUFBSTtBQUFBLDZDQUNwQixXQUFXLE1BQU0sS0FBSztBQUFBO0FBQUE7QUFBQSwwRUFHTyxLQUFLLGlCQUFpQixRQUFRLENBQUMsQ0FBQztBQUFBLG1FQUN2QyxLQUFLLFFBQVEsQ0FBQyxFQUFFLFFBQVEsQ0FBQyxDQUFDLFlBQU8sS0FBSyxRQUFRLENBQUMsRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsZ0VBaUI5RCxXQUFXLE9BQU8sS0FBSztBQUFBLDRDQUMzQyxXQUFXLE9BQU8sSUFBSTtBQUFBLDZDQUNyQixXQUFXLE9BQU8sS0FBSztBQUFBO0FBQUE7QUFBQSwyRUFHTyxLQUFLLGtCQUFrQixRQUFRLENBQUMsQ0FBQztBQUFBLG9FQUN4QyxLQUFLLFNBQVMsQ0FBQyxFQUFFLFFBQVEsQ0FBQyxDQUFDLFlBQU8sS0FBSyxTQUFTLENBQUMsRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxxQkFrQjVHLEtBQUssWUFBWSxRQUFRLENBQUMsQ0FBQyxPQUFPLEtBQUssYUFBYSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQTJCakY7QUFBQSxJQUVRLHFCQUFxQixPQUE0QjtBQUN2RCxZQUFNLE9BQU8sTUFBTTtBQUNuQixZQUFNLGFBQWEsWUFBWSxJQUFJLENBQUMsT0FBTztBQUN6QyxjQUFNLElBQUksS0FBSyxPQUFPLEVBQUU7QUFDeEIsZUFBTztBQUFBLHlEQUM0QyxFQUFFO0FBQUE7QUFBQTtBQUFBLDJDQUdoQixFQUFFLEtBQUs7QUFBQSw0Q0FDTixFQUFFLE1BQU0sdUJBQXVCLEVBQUU7QUFBQSxrQkFDM0QsRUFBRSxXQUFXLGFBQWEsYUFBYSxFQUFFLFdBQVcsVUFBVSxtQkFBbUIsZUFBZTtBQUFBO0FBQUE7QUFBQSw4REFHcEQsRUFBRSxLQUFLLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEsb0NBSTlELEVBQUUsVUFBVSxRQUFRLENBQUMsQ0FBQztBQUFBLGdEQUNWLEVBQUUsS0FBSyxFQUFFLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSx1RUFDVCxFQUFFLEtBQUssRUFBRSxZQUFZLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEsdURBSS9DLEVBQUUsa0JBQWtCLEtBQUssSUFBSSxLQUFLLEVBQUUsZUFBZSxHQUFHLENBQUM7QUFBQSwwREFDcEQsRUFBRSxrQkFBa0IsS0FBSyxJQUFJLEtBQUssRUFBRSxjQUFjLEdBQUcsQ0FBQztBQUFBLHdEQUN4RCxLQUFLLElBQUksSUFBSSxFQUFFLFlBQVksR0FBRyxDQUFDLDJCQUEyQixFQUFFLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsNEJBTTVHLEVBQUU7QUFBQSxnQ0FDRSxFQUFFO0FBQUE7QUFBQTtBQUFBO0FBQUEscUJBSWIsRUFBRSxpQkFBaUIsUUFBUSxDQUFDLENBQUM7QUFBQSwwQkFDeEIsRUFBRSxLQUFLO0FBQUE7QUFBQTtBQUFBO0FBQUEsb0RBSW1CLEVBQUUsS0FBSyxFQUFFLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSxzREFDOUIsRUFBRSxLQUFLLEVBQUUsY0FBYyxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLE1BSW5GLENBQUMsRUFBRSxLQUFLLEVBQUU7QUFFVixhQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsa0NBT3VCLEtBQUssU0FBUztBQUFBO0FBQUEsNERBRVksS0FBSyxPQUFPLFFBQVEsQ0FBQyxDQUFDLFlBQVMsS0FBSyxVQUFVLFlBQVksQ0FBQztBQUFBO0FBQUE7QUFBQSxtQ0FHcEYsVUFBVTtBQUFBO0FBQUE7QUFBQSxJQUczQztBQUFBLElBRVEsdUJBQXVCLE9BQTRCO0FBQ3pELFlBQU0sVUFBVSxNQUFNO0FBQ3RCLFVBQUksQ0FBQyxRQUFTLFFBQU87QUFDckIsWUFBTSxPQUFPLE1BQU07QUFDbkIsWUFBTSxTQUFTLFFBQVEsZUFBZSxVQUFVLFdBQVcsTUFBTSxRQUFRLFdBQVcsT0FBTztBQUUzRixVQUFJLE1BQU0sZUFBZTtBQUN2QixlQUFPO0FBQUE7QUFBQTtBQUFBLHVDQUcwQixNQUFNLGNBQWMsTUFBTSxTQUFTLEtBQUs7QUFBQSxnQkFDL0QsTUFBTSxjQUFjLE1BQU0sa0RBQStDLHVDQUFvQztBQUFBO0FBQUEsNENBRWpGLE1BQU0sY0FBYyxPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxNQUtuRTtBQUVBLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHNFQUsyRCxLQUFLLEtBQUssTUFBTSxvQkFBb0IsQ0FBQztBQUFBO0FBQUEsc0RBRXJELE1BQU0sS0FBSyxRQUFRLGVBQWU7QUFBQSw4Q0FDMUMsUUFBUSxLQUFLO0FBQUE7QUFBQTtBQUFBLGNBRzdDLFFBQVEsUUFDUDtBQUFBLFFBQ0MsQ0FBQyxRQUFRO0FBQUEsa0VBQ3lDLElBQUksRUFBRTtBQUFBO0FBQUEsNENBRTVCLElBQUksS0FBSztBQUFBLGlEQUNKLElBQUksV0FBVztBQUFBO0FBQUEsOENBRWxCLElBQUksWUFBWSxJQUFJLENBQUM7QUFBQTtBQUFBO0FBQUEsTUFHckQsRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLckI7QUFBQSxJQUVRLHdCQUF3QixPQUE0QjtBQUMxRCxZQUFNLEtBQUssTUFBTTtBQUNqQixVQUFJLENBQUMsR0FBSSxRQUFPO0FBQ2hCLFlBQU0sT0FBTyxHQUFHO0FBQ2hCLFlBQU0sU0FBUyxHQUFHO0FBQ2xCLFlBQU0sY0FBYyxNQUFNLGNBQWMsT0FBTyxTQUFTO0FBQ3hELFlBQU0sV0FBVyxHQUFHLG9CQUFvQixJQUFJLE1BQU07QUFFbEQsYUFBTztBQUFBO0FBQUE7QUFBQSxxQ0FHMEIsU0FBUyxTQUFTLEtBQUssS0FBSyxHQUFHLFFBQVE7QUFBQSx3Q0FDcEMsR0FBRyxPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGtEQU1BLEtBQUssaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUEsbURBQy9CLEtBQUssa0JBQWtCLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQSxrREFFbEMsS0FBSyxVQUFVLGlCQUFXLEtBQUssSUFBSSxRQUFRLENBQUMsQ0FBQyxlQUFZLEtBQUssT0FBTyxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsa0RBSy9FLEtBQUssYUFBYSxRQUFRLENBQUMsQ0FBQztBQUFBLG1EQUMzQixLQUFLLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFBQTtBQUFBLGlFQUVmLEtBQUssWUFBWSxRQUFRLENBQUMsQ0FBQyxPQUFPLEtBQUssYUFBYSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsMkJBS3BHLEdBQUcsb0JBQW9CLElBQUksU0FBUyxLQUFLLGlCQUFpQixRQUFRLEdBQUcsR0FBRyxnQkFBZ0I7QUFBQSwrQ0FDcEUsR0FBRyxVQUFVO0FBQUE7QUFBQTtBQUFBO0FBQUEsY0FJOUMsY0FBYyxnQ0FBZ0MsY0FBYyxPQUFPLE1BQU0sYUFBYSxDQUFDLEVBQUUsV0FBVyxZQUFZLENBQUMsRUFBRTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLL0g7QUFBQSxJQUVRLG1CQUFtQixPQUE0QjtBQUNyRCxZQUFNLFFBQVEsTUFBTSxRQUFRO0FBQzVCLFlBQU0sV0FBVyxNQUFNLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxVQUFVLEVBQUU7QUFDM0QsWUFBTSxTQUFTLFFBQVEsSUFBSSxLQUFLLE1BQU8sV0FBVyxRQUFTLEdBQUcsSUFBSTtBQUVsRSxVQUFJLFNBQVM7QUFDYixVQUFJLFVBQVUsTUFBTSxNQUFNLGVBQWUsR0FBSSxVQUFTO0FBQUEsZUFDN0MsVUFBVSxNQUFNLE1BQU0sZUFBZSxHQUFJLFVBQVM7QUFBQSxlQUNsRCxVQUFVLE1BQU0sTUFBTSxlQUFlLEdBQUksVUFBUztBQUFBLGVBQ2xELFNBQVMsTUFBTSxNQUFNLGNBQWMsR0FBSSxVQUFTO0FBRXpELGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHVDQUs0QixNQUFNO0FBQUE7QUFBQTtBQUFBO0FBQUEsaURBSUksTUFBTSxLQUFLO0FBQUEsMERBQ0YsUUFBUSxJQUFJLEtBQUssS0FBSyxNQUFNO0FBQUEsdURBQy9CLE1BQU0sV0FBVztBQUFBLDBFQUNFLE1BQU0sYUFBYSxTQUFTO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGNBTXhGLE1BQU0sUUFDTDtBQUFBLFFBQ0MsQ0FBQyxNQUFNO0FBQUE7QUFBQSwyQ0FFb0IsRUFBRSxVQUFVO0FBQUEsOENBQ1QsRUFBRSxTQUFTLFFBQVEsb0JBQW9CLEVBQUUsU0FBUyxZQUFZLFdBQVcsU0FBUyxFQUFFLEtBQUssWUFBWSxDQUFDLEVBQUU7QUFBQSxpREFDckcsRUFBRSxpQkFBaUIsUUFBUSxDQUFDLENBQUMsYUFBYSxFQUFFLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSx5Q0FDM0UsRUFBRSxhQUFhLFNBQVMsS0FBSyxVQUFVLEVBQUUsYUFBYSxhQUFhLE1BQU07QUFBQTtBQUFBO0FBQUEsTUFHcEcsRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBT3JCO0FBQUEsSUFFUSxvQkFBMEI7QUFDaEMsV0FBSyxLQUFLLGNBQWMsc0JBQXNCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUMvRSxhQUFLLFNBQVMsYUFBYTtBQUFBLE1BQzdCLENBQUM7QUFDRCxXQUFLLEtBQUssY0FBYywrQkFBK0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hGLGFBQUssU0FBUyxlQUFlO0FBQUEsTUFDL0IsQ0FBQztBQUNELFdBQUssS0FBSyxjQUFjLGtDQUFrQyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDM0YsYUFBSyxTQUFTLGtCQUFrQjtBQUFBLE1BQ2xDLENBQUM7QUFDRCxXQUFLLEtBQUssY0FBYyw0QkFBNEIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3JGLGFBQUssU0FBUyxZQUFZO0FBQUEsTUFDNUIsQ0FBQztBQUVELFlBQU0sVUFBVSxLQUFLLEtBQUssY0FBYyxlQUFlO0FBQ3ZELGVBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUN2QyxhQUFLLFNBQVMsbUJBQW1CLE9BQU8sUUFBUSxLQUFLLENBQUM7QUFBQSxNQUN4RCxDQUFDO0FBRUQsV0FBSyxLQUFLLGlCQUFvQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUNoRixZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sTUFBTSxPQUFPLElBQUksUUFBUSxPQUFPO0FBQ3RDLGNBQUksT0FBTyxTQUFTLEdBQUcsRUFBRyxNQUFLLFNBQVMsbUJBQW1CLEdBQUc7QUFBQSxRQUNoRSxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBRUQsV0FBSyxLQUFLLGlCQUFtQyxnQkFBZ0IsRUFBRSxRQUFRLENBQUMsVUFBVTtBQUNoRixjQUFNLGlCQUFpQixTQUFTLE1BQU07QUFDcEMsZ0JBQU0sS0FBSyxNQUFNLFFBQVE7QUFDekIsZUFBSyxTQUFTLGVBQWUsSUFBSSxPQUFPLE1BQU0sS0FBSyxDQUFDO0FBQUEsUUFDdEQsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssS0FBSyxpQkFBb0MsYUFBYSxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQzVFLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxPQUFPLElBQUksUUFBUTtBQUN6QixlQUFLLFNBQVMsV0FBVyxJQUFJO0FBQUEsUUFDL0IsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssS0FBSyxpQkFBb0Msb0JBQW9CLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDbkYsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFNLFFBQVEsSUFBSSxRQUFRO0FBQzFCLGNBQUksTUFBTyxNQUFLLFNBQVMsZ0JBQWdCLEtBQUs7QUFBQSxRQUNoRCxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFlBQU0sTUFBTTtBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQ0EsaUJBQVcsTUFBTSxLQUFLO0FBQ3BCLGFBQUssS0FBSyxFQUFFLElBQUksS0FBSyxLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUU7QUFBQSxNQUNsRDtBQUNBLGlCQUFXLEtBQUssYUFBYTtBQUMzQixtQkFBVyxVQUFVO0FBQUEsVUFDbkI7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0YsR0FBRztBQUNELGdCQUFNLE1BQU0sR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUN6QixlQUFLLEtBQUssR0FBRyxJQUFJLEtBQUssS0FBSyxjQUFjLElBQUksR0FBRyxFQUFFO0FBQUEsUUFDcEQ7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQXNCLE9BQTBCO0FBQ3RELFlBQU0sT0FBTyxNQUFNO0FBQ25CLFlBQU0sT0FBTyx3QkFBd0IsTUFBTSxNQUFNO0FBR2pELFlBQU0sV0FBVyxLQUFLLEtBQUssZUFBZTtBQUMxQyxVQUFJLFVBQVU7QUFDWixpQkFBUyxNQUFNLFFBQVEsR0FBRyxNQUFNLFdBQVc7QUFDM0MsaUJBQVMsTUFBTSxhQUNiLE1BQU0sZUFBZSxLQUFLLFlBQVksTUFBTSxlQUFlLEtBQUssWUFBWTtBQUFBLE1BQ2hGO0FBQ0EsV0FBSyxRQUFRLGdCQUFnQixHQUFHLE1BQU0sV0FBVyxHQUFHO0FBQ3BELFdBQUssUUFBUSxrQkFBa0IsSUFBSSxNQUFNLE9BQU8sZUFBZSxDQUFDLEVBQUU7QUFDbEUsV0FBSyxRQUFRLGlCQUFpQixHQUFHLE1BQU0sS0FBSyxFQUFFO0FBQzlDLFdBQUssUUFBUSxvQkFBb0IsR0FBRyxLQUFLLEtBQUssTUFBTSxhQUFhLENBQUMsR0FBRztBQUNyRSxXQUFLLFFBQVEsZ0JBQWdCLE1BQU0sUUFBUSxVQUFVLE9BQU87QUFFNUQsWUFBTSxjQUFjLEtBQUssS0FBSyxrQkFBa0I7QUFDaEQsVUFBSSxhQUFhO0FBQ2Ysb0JBQVksVUFBVSxPQUFPLFVBQVUsTUFBTSxpQkFBaUIsRUFBRTtBQUFBLE1BQ2xFO0FBR0EsV0FBSyxRQUFRLGlCQUFpQixPQUFPLEtBQUssVUFBVSxFQUFFO0FBQ3RELFdBQUssUUFBUSxlQUFlLE9BQUksS0FBSyxJQUFJLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDdEQsV0FBSyxRQUFRLGdCQUFnQixJQUFJLEtBQUssVUFBVSxFQUFFO0FBQ2xELFlBQU0sVUFBVSxLQUFLLEtBQUssY0FBYztBQUN4QyxVQUFJLFdBQVcsT0FBTyxRQUFRLEtBQUssTUFBTSxLQUFLLFlBQVk7QUFDeEQsZ0JBQVEsUUFBUSxPQUFPLEtBQUssVUFBVTtBQUFBLE1BQ3hDO0FBQ0EsV0FBSyxLQUFLLGlCQUFvQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUNoRixjQUFNLElBQUksT0FBTyxJQUFJLFFBQVEsT0FBTztBQUNwQyxZQUFJLFVBQVUsT0FBTyxVQUFVLE1BQU0sS0FBSyxVQUFVO0FBQ3BELFlBQUksV0FBVyxJQUFJO0FBQUEsTUFDckIsQ0FBQztBQUVELFdBQUssUUFBUSxrQkFBa0IsR0FBRyxLQUFLLGdCQUFnQixRQUFRLENBQUMsQ0FBQyxHQUFHO0FBQ3BFLFdBQUssUUFBUSxtQkFBbUIsR0FBRyxLQUFLLGlCQUFpQixRQUFRLENBQUMsQ0FBQyxHQUFHO0FBQ3RFLFlBQU0sV0FBVyxLQUFLLEtBQUssZUFBZTtBQUMxQyxVQUFJLFNBQVUsVUFBUyxNQUFNLFFBQVEsR0FBRyxLQUFLLGVBQWU7QUFDNUQsWUFBTSxZQUFZLEtBQUssS0FBSyxnQkFBZ0I7QUFDNUMsVUFBSSxVQUFXLFdBQVUsTUFBTSxRQUFRLEdBQUcsS0FBSyxnQkFBZ0I7QUFHL0QsWUFBTSxZQUFZLENBQUMsTUFBYyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksTUFBTyxJQUFJLE1BQU0sS0FBTSxHQUFHLENBQUM7QUFFakYsWUFBTSxPQUFPLEtBQUssS0FBSyxhQUFhO0FBQ3BDLFVBQUksTUFBTTtBQUNSLGFBQUssY0FBYyxLQUFLLFlBQVksc0JBQXNCO0FBQzFELGFBQUssWUFBWSx1QkFBdUIsS0FBSyxZQUFZLFlBQVksV0FBVztBQUFBLE1BQ2xGO0FBRUEsV0FBSyxRQUFRLGlCQUFpQixHQUFHLEtBQUssaUJBQWlCLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDcEUsV0FBSyxRQUFRLG1CQUFtQixJQUFJLEtBQUssUUFBUSxDQUFDLEVBQUUsUUFBUSxDQUFDLENBQUMsWUFBTyxLQUFLLFFBQVEsQ0FBQyxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUk7QUFDbkcsV0FBSyxRQUFRLGtCQUFrQixHQUFHLEtBQUssa0JBQWtCLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDdEUsV0FBSyxRQUFRLG9CQUFvQixJQUFJLEtBQUssU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFDLENBQUMsWUFBTyxLQUFLLFNBQVMsQ0FBQyxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUk7QUFDdEcsV0FBSztBQUFBLFFBQ0g7QUFBQSxRQUNBLFFBQVEsS0FBSyxZQUFZLFFBQVEsQ0FBQyxDQUFDLE9BQU8sS0FBSyxhQUFhLFFBQVEsQ0FBQyxDQUFDO0FBQUEsTUFDeEU7QUFFQSxZQUFNLE9BQU8sS0FBSyxLQUFLLGVBQWU7QUFDdEMsVUFBSSxNQUFNO0FBQ1IsY0FBTSxPQUFPLFVBQVUsS0FBSyxRQUFRLENBQUMsQ0FBQztBQUN0QyxjQUFNLFFBQVEsVUFBVSxLQUFLLFFBQVEsQ0FBQyxDQUFDO0FBQ3ZDLGFBQUssTUFBTSxPQUFPLEdBQUcsSUFBSTtBQUN6QixhQUFLLE1BQU0sUUFBUSxHQUFHLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDbkQ7QUFDQSxZQUFNLE9BQU8sS0FBSyxLQUFLLGdCQUFnQjtBQUN2QyxVQUFJLE1BQU07QUFDUixjQUFNLE9BQU8sVUFBVSxLQUFLLFNBQVMsQ0FBQyxDQUFDO0FBQ3ZDLGNBQU0sUUFBUSxVQUFVLEtBQUssU0FBUyxDQUFDLENBQUM7QUFDeEMsYUFBSyxNQUFNLE9BQU8sR0FBRyxJQUFJO0FBQ3pCLGFBQUssTUFBTSxRQUFRLEdBQUcsS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNuRDtBQUVBLFlBQU0sT0FBTyxLQUFLLEtBQUssZUFBZTtBQUN0QyxVQUFJLEtBQU0sTUFBSyxNQUFNLE9BQU8sR0FBRyxVQUFVLEtBQUssV0FBVyxDQUFDO0FBQzFELFlBQU0sT0FBTyxLQUFLLEtBQUssZ0JBQWdCO0FBQ3ZDLFVBQUksS0FBTSxNQUFLLE1BQU0sT0FBTyxHQUFHLFVBQVUsS0FBSyxZQUFZLENBQUM7QUFFM0QsWUFBTSxjQUFjLEtBQUssS0FBSyxrQkFBa0I7QUFDaEQsVUFBSSxhQUFhO0FBQ2YsWUFBSSxLQUFLLGFBQWEsS0FBSyxjQUFjO0FBQ3ZDLGdCQUFNLE9BQU8sVUFBVSxLQUFLLGFBQWEsQ0FBQyxDQUFDO0FBQzNDLGdCQUFNLFFBQVEsVUFBVSxLQUFLLGFBQWEsQ0FBQyxDQUFDO0FBQzVDLHNCQUFZLE1BQU0sVUFBVTtBQUM1QixzQkFBWSxNQUFNLE9BQU8sR0FBRyxJQUFJO0FBQ2hDLHNCQUFZLE1BQU0sUUFBUSxHQUFHLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxDQUFDO0FBQUEsUUFDMUQsT0FBTztBQUNMLHNCQUFZLE1BQU0sVUFBVTtBQUFBLFFBQzlCO0FBQUEsTUFDRjtBQUdBLFlBQU0sYUFBYSxLQUFLLEtBQUssaUJBQWlCO0FBQzlDLFVBQUksV0FBWSxZQUFXLFlBQVksZUFBZSxLQUFLLFNBQVM7QUFDcEUsV0FBSyxRQUFRLGdCQUFnQixHQUFHLEtBQUssT0FBTyxRQUFRLENBQUMsQ0FBQyxZQUFTLEtBQUssVUFBVSxZQUFZLENBQUMsRUFBRTtBQUU3RixpQkFBVyxNQUFNLGFBQWE7QUFDNUIsY0FBTSxJQUFJLEtBQUssT0FBTyxFQUFFO0FBQ3hCLGNBQU0sV0FBVyxLQUFLLEtBQUssaUJBQWlCLEVBQUUsRUFBRTtBQUNoRCxZQUFJLFVBQVU7QUFDWixtQkFBUyxZQUFZLGtCQUFrQixFQUFFLE1BQU07QUFDL0MsbUJBQVMsY0FDUCxFQUFFLFdBQVcsYUFDVCxhQUNBLEVBQUUsV0FBVyxVQUNYLG1CQUNBO0FBQUEsUUFDVjtBQUNBLGFBQUssUUFBUSxlQUFlLEVBQUUsSUFBSSxHQUFHLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDLE1BQUc7QUFDckUsYUFBSyxRQUFRLGNBQWMsRUFBRSxJQUFJLEdBQUcsRUFBRSxhQUFhLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDaEUsYUFBSyxRQUFRLFlBQVksRUFBRSxJQUFJLEdBQUcsRUFBRSxZQUFZLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDN0QsYUFBSyxRQUFRLGdCQUFnQixFQUFFLElBQUksR0FBRyxFQUFFLGFBQWEsUUFBUSxDQUFDLENBQUMsR0FBRztBQUNsRSxhQUFLLFFBQVEsaUJBQWlCLEVBQUUsSUFBSSxHQUFHLEVBQUUsY0FBYyxRQUFRLENBQUMsQ0FBQyxHQUFHO0FBRXBFLGNBQU0sU0FBUyxLQUFLLEtBQUssaUJBQWlCLEVBQUUsRUFBRTtBQUM5QyxZQUFJLE9BQVEsUUFBTyxNQUFNLFFBQVEsR0FBRyxLQUFLLElBQUksS0FBSyxFQUFFLGVBQWUsR0FBRyxDQUFDO0FBQ3ZFLGNBQU0sT0FBTyxLQUFLLEtBQUssZUFBZSxFQUFFLEVBQUU7QUFDMUMsWUFBSSxLQUFNLE1BQUssTUFBTSxRQUFRLEdBQUcsS0FBSyxJQUFJLEtBQUssRUFBRSxjQUFjLEdBQUcsQ0FBQztBQUNsRSxjQUFNLFNBQVMsS0FBSyxLQUFLLGlCQUFpQixFQUFFLEVBQUU7QUFDOUMsWUFBSSxVQUFVLEtBQUssSUFBSSxPQUFPLE9BQU8sS0FBSyxJQUFJLEVBQUUsZ0JBQWdCLElBQUksTUFBTztBQUN6RSxpQkFBTyxRQUFRLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQztBQUFBLFFBQzdDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGtCQUFrQixPQUEwQjtBQUNsRCxZQUFNLEtBQUssS0FBSyxLQUFLLGNBQWMsb0JBQW9CO0FBQ3ZELFVBQUksSUFBSTtBQUNOLFdBQUcsY0FBYyxHQUFHLEtBQUssS0FBSyxNQUFNLG9CQUFvQixDQUFDO0FBQUEsTUFDM0Q7QUFBQSxJQUNGO0FBQUEsSUFFUSxRQUFRLFFBQWdCLE1BQW9CO0FBQ2xELFlBQU0sS0FBSyxLQUFLLEtBQUssTUFBTTtBQUMzQixVQUFJLE1BQU0sR0FBRyxnQkFBZ0IsTUFBTTtBQUNqQyxXQUFHLGNBQWM7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUN4NEJBLE1BQU0sa0JBQWdDO0FBQUEsSUFDcEMsV0FBVztBQUFBLElBQ1gsaUJBQWlCO0FBQUEsSUFDakIsZ0JBQWdCO0FBQUEsRUFDbEI7QUFFQSxNQUFNLHdCQUFOLE1BQTRCO0FBQUEsSUFDbEI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsU0FBcUI7QUFBQSxJQUNyQixhQUFhO0FBQUEsSUFDYixjQUFjO0FBQUEsSUFDZCxTQUFTO0FBQUEsSUFDVCxRQUFRO0FBQUEsSUFDUixhQUFhO0FBQUEsSUFDYixVQUFxQyxFQUFFLE9BQU8sR0FBRyxVQUFVLEdBQUcsT0FBTyxFQUFFO0FBQUEsSUFDdkUsZ0JBQWdCLE9BQU8sQ0FBQyxFQUFFO0FBQUEsSUFDMUIsZUFBZTtBQUFBLElBQ2YsZ0JBQWdCO0FBQUEsSUFDaEIsb0JBQW9CO0FBQUEsSUFDcEIsVUFBeUIsQ0FBQztBQUFBLElBQzFCLGlCQUF3QztBQUFBLElBQ3hDLGdCQUF5QztBQUFBLElBQ3pDLHVCQUF1QjtBQUFBLElBQ3ZCLGdCQUEwRDtBQUFBLElBQzFELGVBQTZCLEVBQUUsR0FBRyxnQkFBZ0I7QUFBQSxJQUVsRCxTQUFTO0FBQUEsSUFDVCxRQUFRO0FBQUEsSUFDUixnQkFBZ0I7QUFBQSxJQUNoQixtQkFBbUI7QUFBQSxJQUUzQixjQUFjO0FBQ1osWUFBTSxTQUFTLFNBQVMsZUFBZSxXQUFXO0FBQ2xELFlBQU0sT0FBTyxTQUFTLGVBQWUsS0FBSztBQUUxQyxXQUFLLFFBQVEsSUFBSSxZQUFZO0FBQzdCLFdBQUssV0FBVyxJQUFJLGdCQUFnQixNQUFNO0FBQzFDLFdBQUssS0FBSyxJQUFJLFNBQVMsTUFBTTtBQUFBLFFBQzNCLGFBQWEsTUFBTSxLQUFLLFlBQVk7QUFBQSxRQUNwQyxlQUFlLE1BQU0sS0FBSyxZQUFZO0FBQUEsUUFDdEMsb0JBQW9CLENBQUMsTUFBTSxLQUFLLGNBQWMsQ0FBQztBQUFBLFFBQy9DLGdCQUFnQixDQUFDLElBQUksUUFBUSxLQUFLLFVBQVUsSUFBSSxHQUFHO0FBQUEsUUFDbkQsZ0JBQWdCLE1BQU0sS0FBSyxhQUFhO0FBQUEsUUFDeEMsWUFBWSxDQUFDLFNBQVMsS0FBSyxXQUFXLElBQUk7QUFBQSxRQUMxQyxpQkFBaUIsQ0FBQyxVQUFVLEtBQUssZUFBZSxLQUFLO0FBQUEsUUFDckQsYUFBYSxNQUFNLEtBQUssa0JBQWtCO0FBQUEsUUFDMUMsY0FBYyxNQUFNLEtBQUssV0FBVztBQUFBLFFBQ3BDLG1CQUFtQixNQUFNO0FBQ3ZCLGVBQUssTUFBTSxVQUFVO0FBQ3JCLGVBQUssb0JBQW9CO0FBQ3pCLGVBQUssT0FBTztBQUFBLFFBQ2Q7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLHFCQUFxQjtBQUMxQixXQUFLLGFBQWE7QUFDbEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssT0FBTyxJQUFJO0FBQ2hCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFQSxNQUFjLGlCQUFnQztBQUM1QyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU0sVUFBd0Isc0JBQXNCLGVBQWU7QUFDbEYsWUFBSSxVQUFVLE9BQU8sV0FBVyxVQUFVO0FBQ3hDLGVBQUssZUFBZTtBQUFBLFlBQ2xCLFdBQVcsT0FBTyxTQUFTLE9BQU8sU0FBUyxJQUFJLE9BQU8sWUFBWTtBQUFBLFlBQ2xFLGlCQUFpQixPQUFPLFNBQVMsT0FBTyxlQUFlLElBQUksT0FBTyxrQkFBa0I7QUFBQSxZQUNwRixnQkFBZ0IsT0FBTyxTQUFTLE9BQU8sY0FBYyxJQUFJLE9BQU8saUJBQWlCO0FBQUEsVUFDbkY7QUFDQSxjQUFJLEtBQUssV0FBVyxXQUFXLEtBQUssV0FBVyxZQUFZO0FBQ3pELGlCQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ2xCO0FBQUEsUUFDRjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFUSxpQkFBdUI7QUFDN0IsWUFBTSxRQUFRLEtBQUssUUFBUTtBQUMzQixZQUFNLFdBQVcsS0FBSyxRQUFRLE9BQU8sQ0FBQyxNQUFNLEVBQUUsVUFBVSxFQUFFO0FBQzFELFlBQU0sU0FBUyxRQUFRLElBQUksS0FBSyxNQUFPLFdBQVcsUUFBUyxHQUFHLElBQUk7QUFFbEUsV0FBSyxlQUFlO0FBQUEsUUFDbEIsV0FBVyxLQUFLLElBQUksS0FBSyxhQUFhLFdBQVcsS0FBSyxLQUFLO0FBQUEsUUFDM0QsaUJBQWlCLEtBQUssSUFBSSxLQUFLLGFBQWEsaUJBQWlCLE1BQU07QUFBQSxRQUNuRSxnQkFBZ0IsS0FBSyxhQUFhLGlCQUFpQjtBQUFBLE1BQ3JEO0FBQ0EsZ0JBQVUsc0JBQXNCLEtBQUssWUFBWSxFQUFFLE1BQU0sTUFBTTtBQUFBLE1BQUMsQ0FBQztBQUFBLElBQ25FO0FBQUEsSUFFUSxjQUFvQjtBQUMxQixXQUFLLE1BQU0sT0FBTztBQUNsQixXQUFLLE1BQU0sVUFBVTtBQUNyQixXQUFLLE1BQU0sU0FBUztBQUVwQixXQUFLLGFBQWE7QUFDbEIsV0FBSyxjQUFjO0FBQ25CLFdBQUssU0FBUztBQUNkLFdBQUssUUFBUTtBQUNiLFdBQUssVUFBVSxDQUFDO0FBQ2hCLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssVUFBVSxDQUFDO0FBQUEsSUFDbEI7QUFBQSxJQUVRLFVBQVUsT0FBcUI7QUFDckMsV0FBSyxhQUFhO0FBQ2xCLFlBQU0sUUFBUSxPQUFPLEtBQUs7QUFDMUIsVUFBSSxRQUFRLEdBQUc7QUFDYixhQUFLLFVBQVUsTUFBTTtBQUFBLE1BQ3ZCO0FBQ0EsWUFBTSxPQUFPLHdCQUF3QixLQUFLLE1BQU07QUFDaEQsV0FBSyxhQUFhLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDcEMsV0FBSyxVQUFVLEVBQUUsT0FBTyxHQUFHLFVBQVUsR0FBRyxPQUFPLEVBQUU7QUFDakQsV0FBSyxnQkFBZ0IsTUFBTTtBQUMzQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxPQUFPLElBQUk7QUFBQSxJQUNsQjtBQUFBLElBRVEsY0FBYyxHQUFpQjtBQUNyQyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFlBQU0sT0FBTyx3QkFBd0IsS0FBSyxNQUFNO0FBQ2hELFlBQU0sVUFBVSxLQUFLLElBQUksaUJBQWlCLEtBQUssSUFBSSxNQUFNLEtBQUssTUFBTSxJQUFJLEVBQUUsSUFBSSxFQUFFLENBQUM7QUFDakYsVUFBSSxZQUFZLEtBQUssWUFBWTtBQUMvQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFNBQVM7QUFDcEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQVUsV0FBc0IsS0FBbUI7QUFDekQsVUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixZQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLE1BQU0sRUFBRSxJQUFJLEVBQUUsQ0FBQztBQUN0RSxVQUFJLEtBQUssSUFBSSxVQUFVLEtBQUssUUFBUSxTQUFTLENBQUMsSUFBSSxNQUFPO0FBQ3ZELGFBQUssUUFBUSxTQUFTLElBQUk7QUFDMUIsYUFBSyxNQUFNLFNBQVM7QUFDcEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxNQUFNLFVBQVU7QUFDckIsV0FBSyxVQUFVLEVBQUUsT0FBTyxHQUFHLFVBQVUsR0FBRyxPQUFPLEVBQUU7QUFDakQsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUFBLElBRVEsV0FBVyxNQUF1QztBQUN4RCxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFlBQU0sUUFBUSxPQUFPLEtBQUssVUFBVTtBQUNwQyxZQUFNLE9BQU8sS0FBSyxnQkFBZ0I7QUFHbEMsVUFBSSxTQUFTLFdBQVc7QUFDdEIsYUFBSyxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssU0FBUyxLQUFLLFVBQVU7QUFBQSxNQUN6RDtBQUVBLFlBQU0sYUFBYSxzQkFBc0IsTUFBTSxNQUFNLEtBQUssYUFBYTtBQUN2RSxXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxjQUFjLFdBQVcsZ0JBQWdCLENBQUM7QUFDNUYsV0FBSyxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssUUFBUSxXQUFXLFVBQVU7QUFFM0QsV0FBSyxRQUFRLEtBQUs7QUFBQSxRQUNoQixTQUFTLE1BQU07QUFBQSxRQUNmLFlBQVksTUFBTTtBQUFBLFFBQ2xCO0FBQUEsUUFDQSxPQUFPLFdBQVc7QUFBQSxRQUNsQixZQUFZLFdBQVc7QUFBQSxRQUN2QixZQUFZLEtBQUs7QUFBQSxRQUNqQixLQUFLLEtBQUs7QUFBQSxRQUNWLGtCQUFrQixLQUFLO0FBQUEsUUFDdkIsY0FBYyxLQUFLO0FBQUEsTUFDckIsQ0FBQztBQUVELFVBQUksV0FBVyxZQUFZO0FBQ3pCLGFBQUssTUFBTSxZQUFZO0FBQUEsTUFDekIsT0FBTztBQUNMLGFBQUssTUFBTSxVQUFVO0FBQUEsTUFDdkI7QUFHQSxVQUFJLE1BQU0sV0FBVyxTQUFTLFdBQVc7QUFDdkMsYUFBSyxnQkFBZ0IsTUFBTTtBQUMzQixhQUFLLHVCQUF1QixNQUFNLFFBQVE7QUFDMUMsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxTQUFTO0FBQ2QsYUFBSyxNQUFNLGlCQUFpQjtBQUFBLE1BQzlCLE9BQU87QUFDTCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUVBLFdBQUssT0FBTyxJQUFJO0FBQUEsSUFDbEI7QUFBQSxJQUVRLGVBQWUsVUFBd0I7QUFDN0MsVUFBSSxLQUFLLFdBQVcsYUFBYSxDQUFDLEtBQUssaUJBQWlCLEtBQUssY0FBZTtBQUM1RSxZQUFNLE1BQU0sS0FBSyxjQUFjLFFBQVEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLFFBQVE7QUFDcEUsVUFBSSxDQUFDLElBQUs7QUFFVixVQUFJLElBQUksV0FBVztBQUNqQixhQUFLLGNBQWMsS0FBSyxJQUFJLEtBQUssS0FBSyxjQUFjLEVBQUU7QUFDdEQsYUFBSyxTQUFTO0FBQ2QsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxnQkFBZ0IsRUFBRSxLQUFLLE1BQU0sU0FBUyxJQUFJLFlBQVk7QUFBQSxNQUM3RCxPQUFPO0FBQ0wsYUFBSyxjQUFjLEtBQUssSUFBSSxHQUFHLEtBQUssY0FBYyxDQUFDO0FBQ25ELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZ0JBQWdCLEVBQUUsS0FBSyxPQUFPLFNBQVMsSUFBSSxZQUFZO0FBQUEsTUFDOUQ7QUFFQSxZQUFNLFVBQVUsS0FBSyxRQUFRLEtBQUssUUFBUSxTQUFTLENBQUM7QUFDcEQsVUFBSSxRQUFTLFNBQVEsYUFBYSxJQUFJO0FBRXRDLFdBQUssT0FBTyxJQUFJO0FBQUEsSUFDbEI7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxXQUFLLE1BQU0sVUFBVTtBQUNyQixVQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLGFBQUssU0FBUztBQUNkLGFBQUssT0FBTyxJQUFJO0FBQ2hCO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxXQUFXLFlBQVk7QUFDOUIsWUFBSSxLQUFLLGNBQWMsT0FBTyxTQUFTLEtBQUssS0FBSyxlQUFlLEdBQUc7QUFDakUsZUFBSyxTQUFTO0FBQ2QsZUFBSyxlQUFlO0FBQ3BCLGVBQUssT0FBTyxJQUFJO0FBQUEsUUFDbEIsT0FBTztBQUNMLGVBQUssVUFBVSxLQUFLLGFBQWEsQ0FBQztBQUFBLFFBQ3BDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssTUFBTSxXQUFXO0FBQ3RCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLGtCQUFnQztBQUN0QyxhQUFPO0FBQUEsUUFDTCxPQUFPLEtBQUssVUFBVTtBQUFBLFFBQ3RCLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxNQUNQO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxJQUFrQjtBQUN2QyxVQUFJLEtBQUssT0FBUTtBQUVqQixXQUFLLFNBQVMsYUFBYSxLQUFLLFlBQVksS0FBSyxXQUFXLE9BQU87QUFDbkUsV0FBSyxTQUFTLE9BQU8sRUFBRTtBQUV2QixVQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLGNBQU0sUUFBUSxPQUFPLEtBQUssVUFBVTtBQUNwQyxhQUFLLGdCQUFnQjtBQUNyQixhQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixFQUFFO0FBR3hELFlBQ0UsQ0FBQyxLQUFLLGlCQUNOLE1BQU0sZ0JBQ04sS0FBSyxnQkFBZ0IsTUFBTSxhQUFhLGlCQUN4QztBQUNBLGVBQUssZ0JBQWdCO0FBQ3JCLGVBQUssTUFBTSxpQkFBaUI7QUFDNUIsZUFBSyxPQUFPLElBQUk7QUFDaEI7QUFBQSxRQUNGO0FBR0EsY0FBTSxVQUFVLEtBQUssS0FBSyxLQUFLLGFBQWE7QUFDNUMsWUFBSSxXQUFXLE1BQU0sVUFBVSxLQUFLLFVBQVUsS0FBSyxrQkFBa0I7QUFDbkUsZUFBSyxtQkFBbUI7QUFDeEIsZUFBSyxNQUFNLGtCQUFrQjtBQUFBLFFBQy9CO0FBRUEsWUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQUssV0FBVyxTQUFTO0FBQ3pCO0FBQUEsUUFDRjtBQUVBLGFBQUssT0FBTztBQUFBLE1BQ2QsV0FBVyxLQUFLLFdBQVcsYUFBYSxDQUFDLEtBQUssZUFBZTtBQUMzRCxhQUFLLHVCQUF1QixLQUFLLElBQUksR0FBRyxLQUFLLHVCQUF1QixFQUFFO0FBQ3RFLFlBQUksS0FBSyx3QkFBd0IsR0FBRztBQUNsQyxlQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLENBQUM7QUFDbkQsZUFBSyxNQUFNLFVBQVU7QUFDckIsZUFBSyxnQkFBZ0I7QUFBQSxZQUNuQixLQUFLO0FBQUEsWUFDTCxTQUFTO0FBQUEsVUFDWDtBQUNBLGVBQUssT0FBTyxJQUFJO0FBQUEsUUFDbEIsT0FBTztBQUNMLGVBQUssT0FBTztBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsT0FBTyxlQUFlLE9BQWE7QUFDekMsWUFBTSxPQUFPLEtBQUssZ0JBQWdCO0FBQ2xDLFlBQU0sWUFBeUI7QUFBQSxRQUM3QixRQUFRLEtBQUs7QUFBQSxRQUNiLFlBQVksS0FBSztBQUFBLFFBQ2pCLE9BQU8sT0FBTyxLQUFLLFVBQVU7QUFBQSxRQUM3QixhQUFhLEtBQUs7QUFBQSxRQUNsQixRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osZUFBZSxLQUFLO0FBQUEsUUFDcEIsVUFBVTtBQUFBLFFBQ1YsU0FBUyxFQUFFLEdBQUcsS0FBSyxRQUFRO0FBQUEsUUFDM0IsZUFBZSxLQUFLO0FBQUEsUUFDcEIsbUJBQW1CLEtBQUs7QUFBQSxRQUN4QixPQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsUUFDMUIsU0FBUyxLQUFLO0FBQUEsUUFDZCxnQkFBZ0IsS0FBSztBQUFBLFFBQ3JCLGVBQWUsS0FBSztBQUFBLFFBQ3BCLHNCQUFzQixLQUFLO0FBQUEsUUFDM0IsZUFBZSxLQUFLO0FBQUEsUUFDcEIsY0FBYyxLQUFLO0FBQUEsTUFDckI7QUFFQSxXQUFLLEdBQUcsT0FBTyxXQUFXLFlBQVk7QUFDdEMsV0FBSyxzQkFBc0IsSUFBSTtBQUFBLElBQ2pDO0FBQUEsSUFFUSxpQkFBaUIsTUFBcUM7QUFDNUQsWUFBTSxtQkFDSixLQUFLLFdBQVcsVUFDWixVQUNBLEtBQUssV0FBVyxhQUNkLGFBQ0E7QUFDUixhQUFPO0FBQUEsUUFDTCxRQUFRO0FBQUEsUUFDUixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLEtBQUssY0FBYyxFQUFFLENBQUM7QUFBQSxRQUNuRCxhQUFhLEtBQUs7QUFBQSxRQUNsQixRQUFRLEtBQUs7QUFBQSxRQUNiLFlBQVksS0FBSztBQUFBLFFBQ2pCLGFBQWEsT0FBTztBQUFBLFFBQ3BCLGVBQWUsT0FBTyxLQUFLLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUNuRCxZQUFZLEtBQUs7QUFBQSxRQUNqQixLQUFLLE9BQU8sS0FBSyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsUUFDL0IsV0FBVyxLQUFLO0FBQUEsUUFDaEIsUUFBUSxPQUFPLEtBQUssT0FBTyxRQUFRLENBQUMsQ0FBQztBQUFBLFFBQ3JDLG9CQUFvQixLQUFLO0FBQUEsUUFDekIsUUFBUTtBQUFBLFVBQ04sYUFBYSxLQUFLO0FBQUEsVUFDbEIsUUFBUSxLQUFLO0FBQUEsVUFDYixlQUFlLEtBQUssUUFBUSxPQUFPLENBQUMsTUFBTSxFQUFFLFVBQVUsRUFBRTtBQUFBLFFBQzFEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHNCQUFzQixNQUEwQjtBQUN0RCxVQUFJLE9BQU8sTUFBTTtBQUNmLGVBQU8sS0FBSyxRQUFRLEtBQUssaUJBQWlCLElBQUk7QUFBQSxNQUNoRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxZQUFNLE9BQU8sS0FBSyxnQkFBZ0I7QUFDbEMsYUFBTyxPQUFPO0FBQUEsUUFDWixPQUFPLEtBQUssaUJBQWlCLElBQUk7QUFBQSxRQUNqQyxLQUFLLENBQUMsWUFBb0I7QUFDeEIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxPQUFPLE9BQU8sS0FBSyxDQUFDO0FBQzlDLGdCQUFNLE9BQU8sSUFBSTtBQUNqQixjQUFJLE1BQU07QUFDVixpQkFBTyxNQUFNLEdBQUc7QUFDZCxrQkFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEdBQUc7QUFDN0IsaUJBQUssZUFBZSxFQUFFO0FBQ3RCLG1CQUFPO0FBQUEsVUFDVDtBQUFBLFFBQ0Y7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ2xDLGVBQUssV0FBVztBQUNoQjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssV0FBVyxZQUFZLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQ25FLFlBQUUsZUFBZTtBQUNqQixlQUFLLFlBQVk7QUFDakI7QUFBQSxRQUNGO0FBQ0EsWUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixjQUFJLEVBQUUsUUFBUSxJQUFLLE1BQUssV0FBVyxPQUFPO0FBQUEsbUJBQ2pDLEVBQUUsUUFBUSxJQUFLLE1BQUssV0FBVyxLQUFLO0FBQUEsbUJBQ3BDLEVBQUUsUUFBUSxJQUFLLE1BQUssV0FBVyxRQUFRO0FBQUEsUUFDbEQsWUFDRyxLQUFLLFdBQVcsY0FBZSxLQUFLLFdBQVcsYUFBYSxLQUFLLG1CQUNqRSxFQUFFLFFBQVEsV0FBVyxFQUFFLFFBQVEsTUFDaEM7QUFDQSxZQUFFLGVBQWU7QUFDakIsZUFBSyxrQkFBa0I7QUFBQSxRQUN6QixXQUFXLEtBQUssV0FBVyxlQUFlLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQzdFLFlBQUUsZUFBZTtBQUNqQixlQUFLLFlBQVk7QUFBQSxRQUNuQjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFdBQUssZ0JBQWdCLFlBQVksSUFBSTtBQUNyQyxZQUFNLE9BQU8sQ0FBQyxRQUFnQjtBQUM1QixjQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksTUFBTSxLQUFLLGlCQUFpQixHQUFJLENBQUM7QUFDdkUsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxlQUFlLEVBQUU7QUFDdEIsYUFBSyxRQUFRLHNCQUFzQixJQUFJO0FBQUEsTUFDekM7QUFDQSxXQUFLLFFBQVEsc0JBQXNCLElBQUk7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7QUFFQSxTQUFPLGlCQUFpQixvQkFBb0IsTUFBTTtBQUNoRCxRQUFJLHNCQUFzQjtBQUFBLEVBQzVCLENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==

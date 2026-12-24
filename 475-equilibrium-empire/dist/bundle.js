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

  // ../tmp/pf-build-phaser-shim-uFr26F/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-uFr26F/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.6,
    muteStorageKey: "equilibrium_empire_muted",
    defaultSfxMinGapMs: 45
  });
  var loaded = false;
  var bgmStarted = false;
  async function initAudioAssets() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/bgm_empire.mp3",
      tick: "assets/audio/sfx_tick.wav",
      tab: "assets/audio/sfx_tab.wav",
      toggle: "assets/audio/sfx_toggle.wav",
      cash: "assets/audio/sfx_cash.wav",
      alert: "assets/audio/sfx_alert.wav",
      mastery: "assets/audio/sfx_mastery.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
    }
  }
  function playTick() {
    audio.playSfx("tick", { volume: 0.35, jitter: 0.08, minGapMs: 55 });
  }
  function playTab() {
    audio.playSfx("tab", { volume: 0.5, jitter: 0.04 });
  }
  function playToggle() {
    audio.playSfx("toggle", { volume: 0.45, jitter: 0.05 });
  }
  function playCash() {
    audio.playSfx("cash", { volume: 0.65 });
  }
  function playAlert() {
    audio.playSfx("alert", { volume: 0.65, minGapMs: 260 });
  }
  function playMastery() {
    audio.playSfx("mastery", { volume: 0.75 });
  }
  function toggleAudioMute() {
    const muted = audio.toggleMute();
    return muted;
  }
  function isAudioMuted() {
    return audio.isMuted();
  }

  // src/scenes/StorefrontScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StorefrontScene = class extends import_phaser.default.Scene {
    bgImage;
    dwlOverlay;
    dwlLabel;
    surgeGlow;
    agents = [];
    tags = [];
    spawnTimer = 0;
    activeMarket = "farm";
    visualState;
    stageRect = { x: 0, y: 0, w: 800, h: 600 };
    isTitle = true;
    onResizeBound;
    onReady;
    constructor(onReady) {
      super({ key: "StorefrontScene" });
      this.onReady = onReady;
    }
    preload() {
      if (!this.textures.exists("bg_farm")) this.load.image("bg_farm", "assets/bg_farm.png");
      if (!this.textures.exists("bg_cafe")) this.load.image("bg_cafe", "assets/bg_cafe.png");
      if (!this.textures.exists("bg_airport")) this.load.image("bg_airport", "assets/bg_airport.png");
      if (!this.textures.exists("bg_water")) this.load.image("bg_water", "assets/bg_water.png");
      if (!this.textures.exists("sprite_truck")) this.load.image("sprite_truck", "assets/sprite_truck.png");
      if (!this.textures.exists("sprite_patron")) this.load.image("sprite_patron", "assets/sprite_patron.png");
      if (!this.textures.exists("sprite_plane")) this.load.image("sprite_plane", "assets/sprite_plane.png");
      if (!this.textures.exists("sprite_droplet")) this.load.image("sprite_droplet", "assets/sprite_droplet.png");
    }
    create() {
      this.agents = [];
      this.tags = [];
      this.spawnTimer = 0;
      this.bgImage = this.add.image(0, 0, this.getBgKey(this.activeMarket)).setOrigin(0.5, 0.5).setDepth(0);
      this.surgeGlow = this.add.rectangle(0, 0, 100, 100, 16096779, 0.14).setDepth(2).setVisible(false);
      this.dwlOverlay = this.add.rectangle(0, 0, 100, 100, 16007006, 0.28).setOrigin(1, 0.5).setDepth(3).setVisible(false);
      this.dwlLabel = this.add.text(0, 0, "UNSERVED\nDEADWEIGHT LOSS", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#ffe4e6",
        backgroundColor: "rgba(136, 19, 55, 0.84)",
        padding: { x: 8, y: 5 },
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
      this.layoutStage();
      this.seedInitialTraffic();
      this.onResizeBound = () => this.layoutStage();
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        this.clearAgents();
      });
      this.onReady?.();
    }
    setTitleMode(isTitle) {
      this.isTitle = isTitle;
      this.layoutStage();
    }
    syncVisualState(state) {
      const marketChanged = state.market !== this.activeMarket;
      this.visualState = state;
      if (marketChanged) {
        this.activeMarket = state.market;
        if (this.bgImage) {
          this.bgImage.setTexture(this.getBgKey(this.activeMarket));
        }
        this.clearAgents();
        this.seedInitialTraffic();
      }
      this.updateOverlays();
      this.layoutStage();
    }
    triggerDayCelebration(label, colorHex) {
      const cx = this.stageRect.x + this.stageRect.w * 0.5;
      const cy = this.stageRect.y + this.stageRect.h * 0.45;
      this.spawnFloatingTag(cx, cy, label, colorHex, 20, 1.45);
      for (let i = 0; i < 3; i++) {
        this.spawnAgent(0.12 + i * 0.18);
      }
    }
    stepSim(dtSeconds) {
      const dt = Math.min(0.05, Math.max(0, dtSeconds));
      this.spawnTimer += dt;
      const spawnInterval = this.getSpawnInterval();
      if (this.spawnTimer >= spawnInterval && this.agents.length < 18) {
        this.spawnTimer = 0;
        this.spawnAgent(0);
      }
      for (let i = this.agents.length - 1; i >= 0; i--) {
        const a = this.agents[i];
        a.progress += a.speed * dt;
        if (a.progress >= 1) {
          this.onAgentComplete(a);
          a.sprite.destroy();
          a.ring?.destroy();
          this.agents.splice(i, 1);
        } else {
          this.positionAgent(a);
        }
      }
      for (let i = this.tags.length - 1; i >= 0; i--) {
        const tag = this.tags[i];
        tag.life += dt;
        tag.text.y += tag.vy * dt;
        tag.text.setAlpha(Math.max(0, 1 - tag.life / tag.maxLife));
        if (tag.life >= tag.maxLife) {
          tag.text.destroy();
          this.tags.splice(i, 1);
        }
      }
    }
    update(_time, delta) {
      this.stepSim(delta / 1e3);
    }
    getBgKey(market) {
      switch (market) {
        case "farm":
          return "bg_farm";
        case "cafe":
          return "bg_cafe";
        case "airline":
          return "bg_airport";
        case "water":
          return "bg_water";
      }
    }
    layoutStage() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      if (this.isTitle) {
        this.stageRect = { x: 0, y: 0, w, h };
      } else {
        const topH = h <= 500 ? 44 : 58;
        const panelW = w <= 960 ? Math.min(410, w * 0.56) : Math.min(480, w * 0.42);
        this.stageRect = {
          x: 0,
          y: topH,
          w: Math.max(240, w - panelW),
          h: Math.max(200, h - topH)
        };
      }
      if (this.bgImage) {
        const cx = this.stageRect.x + this.stageRect.w * 0.5;
        const cy = this.stageRect.y + this.stageRect.h * 0.5;
        this.bgImage.setPosition(cx, cy);
        const texW = 2048;
        const texH = 1024;
        const scale = Math.max(this.stageRect.w / texW, this.stageRect.h / texH);
        this.bgImage.setScale(scale);
      }
      this.updateOverlays();
      for (const a of this.agents) {
        this.positionAgent(a);
      }
    }
    updateOverlays() {
      if (!this.dwlOverlay || !this.dwlLabel || !this.surgeGlow) return;
      const { x, y, w, h } = this.stageRect;
      if (this.activeMarket === "cafe" && this.visualState?.cafe.price && this.visualState.cafe.intercept >= 16) {
        this.surgeGlow.setPosition(x + w * 0.5, y + h * 0.5).setSize(w, h).setVisible(true);
      } else {
        this.surgeGlow.setVisible(false);
      }
      if (this.activeMarket === "water" && this.visualState) {
        const cov = this.visualState.water.coverageRatio;
        const unservedFrac = Math.max(0, 1 - cov);
        if (unservedFrac > 0.04) {
          const dryW = Math.max(56, w * 0.52 * unservedFrac);
          this.dwlOverlay.setPosition(x + w, y + h * 0.5).setSize(dryW, h).setVisible(true);
          this.dwlLabel.setPosition(x + w - dryW * 0.5, y + h * 0.52).setVisible(dryW > 78);
        } else {
          this.dwlOverlay.setVisible(false);
          this.dwlLabel.setVisible(false);
        }
      } else {
        this.dwlOverlay.setVisible(false);
        this.dwlLabel.setVisible(false);
      }
    }
    clearAgents() {
      for (const a of this.agents) {
        a.sprite.destroy();
        a.ring?.destroy();
      }
      this.agents = [];
      for (const t of this.tags) {
        t.text.destroy();
      }
      this.tags = [];
    }
    seedInitialTraffic() {
      for (let i = 0; i < 6; i++) {
        this.spawnAgent(0.1 + i * 0.14);
      }
    }
    getSpawnInterval() {
      if (!this.visualState) return 0.9;
      switch (this.activeMarket) {
        case "farm": {
          const q = this.visualState.farm.qty;
          return Math.max(0.45, 1.35 - q / 80 * 0.75);
        }
        case "cafe": {
          const q = this.visualState.cafe.qty;
          return Math.max(0.42, 1.3 - q / 90 * 0.75);
        }
        case "airline":
          return 0.85;
        case "water": {
          const cov = this.visualState.water.coverageRatio;
          return Math.max(0.28, 1.05 - cov * 0.65);
        }
      }
    }
    spawnAgent(initialProgress) {
      const lane = Math.floor(Math.random() * 3);
      if (this.activeMarket === "farm") {
        const zero = this.visualState?.farm.zeroSales ?? false;
        const sprite = this.add.image(0, 0, "sprite_truck").setDepth(5).setScale(0.26);
        const agent = {
          sprite,
          kind: "truck",
          progress: initialProgress,
          speed: 0.16 + Math.random() * 0.05,
          lane,
          variant: zero ? "rival" : "player",
          turnsIn: !zero
        };
        this.agents.push(agent);
        this.positionAgent(agent);
      } else if (this.activeMarket === "cafe") {
        const cafe = this.visualState?.cafe;
        const total = Math.max(1, (cafe?.loyalQty ?? 15) + (cafe?.casualQty ?? 20));
        const loyalProb = (cafe?.loyalQty ?? 15) / (total + 12);
        const isLoyal = Math.random() < Math.max(0.25, loyalProb);
        const turnsIn = isLoyal ? (cafe?.loyalQty ?? 15) > 2 : Math.random() < Math.min(0.92, (cafe?.casualQty ?? 20) / 45);
        const ringColor = isLoyal ? 16096779 : 3718648;
        const ring = this.add.circle(0, 0, 15, ringColor, 0.28).setStrokeStyle(2, ringColor, 0.9).setDepth(4);
        const sprite = this.add.image(0, 0, "sprite_patron").setDepth(5).setScale(0.15);
        const agent = {
          sprite,
          ring,
          kind: "patron",
          progress: initialProgress,
          speed: 0.15 + Math.random() * 0.06,
          lane,
          variant: isLoyal ? "loyal" : "casual",
          turnsIn
        };
        this.agents.push(agent);
        this.positionAgent(agent);
      } else if (this.activeMarket === "airline") {
        const share = this.visualState?.airline.playerShare ?? 0.5;
        const isPlayer = Math.random() < share;
        const sprite = this.add.image(0, 0, "sprite_plane").setDepth(5).setScale(0.22);
        if (!isPlayer) {
          sprite.setTint(16749168);
        }
        const agent = {
          sprite,
          kind: "plane",
          progress: initialProgress,
          speed: 0.2 + Math.random() * 0.06,
          lane,
          variant: isPlayer ? "player" : "rival",
          turnsIn: true
        };
        this.agents.push(agent);
        this.positionAgent(agent);
      } else {
        const sprite = this.add.image(0, 0, "sprite_droplet").setDepth(5).setScale(0.13);
        const agent = {
          sprite,
          kind: "droplet",
          progress: initialProgress,
          speed: 0.24 + Math.random() * 0.06,
          lane,
          variant: "player",
          turnsIn: true
        };
        this.agents.push(agent);
        this.positionAgent(agent);
      }
    }
    positionAgent(a) {
      const { x, y, w, h } = this.stageRect;
      const p = a.progress;
      const baseScale = Math.max(0.68, Math.min(1.15, w / 760));
      if (a.kind === "truck") {
        a.sprite.setScale(0.26 * baseScale);
        const roadY = y + h * 0.5;
        if (a.turnsIn) {
          if (p < 0.52) {
            const t = p / 0.52;
            a.sprite.setPosition(x + w * (0.04 + t * 0.54), roadY);
            a.sprite.setRotation(0);
          } else {
            const t = (p - 0.52) / 0.48;
            a.sprite.setPosition(x + w * (0.58 + t * 0.06), roadY - t * h * 0.22);
            a.sprite.setRotation(-0.42);
          }
        } else {
          if (p < 0.44) {
            const t = p / 0.44;
            a.sprite.setPosition(x + w * (0.04 + t * 0.44), roadY);
            a.sprite.setRotation(0);
          } else {
            const t = (p - 0.44) / 0.56;
            const targetX = a.lane % 2 === 0 ? 0.56 : 0.82;
            a.sprite.setPosition(x + w * (0.48 + t * (targetX - 0.48)), roadY + t * h * 0.3);
            a.sprite.setRotation(0.45);
          }
        }
      } else if (a.kind === "patron") {
        a.sprite.setScale(0.15 * baseScale);
        const walkY = y + h * (0.83 + (a.lane - 1) * 0.03);
        if (a.turnsIn) {
          if (p < 0.45) {
            const t = p / 0.45;
            a.sprite.setPosition(x + w * (0.05 + t * 0.45), walkY);
            a.sprite.setFlipX(false);
          } else {
            const t = (p - 0.45) / 0.55;
            const seatOffset = (a.lane - 1) * 0.12;
            a.sprite.setPosition(x + w * (0.5 + t * seatOffset), walkY - t * h * 0.42);
          }
        } else {
          a.sprite.setPosition(x + w * (0.04 + p * 0.92), walkY);
          a.sprite.setFlipX(false);
        }
        a.ring?.setPosition(a.sprite.x, a.sprite.y + 4).setScale(baseScale);
      } else if (a.kind === "plane") {
        a.sprite.setScale(0.22 * baseScale);
        if (a.variant === "player") {
          if (p < 0.38) {
            const t = p / 0.38;
            const gateY = y + h * (0.34 + a.lane * 0.16);
            a.sprite.setPosition(x + w * (0.14 + t * 0.25), gateY);
            a.sprite.setRotation(0);
          } else {
            const t = (p - 0.38) / 0.62;
            const startY = y + h * (0.34 + a.lane * 0.16);
            a.sprite.setPosition(x + w * 0.39, startY - t * h * 0.95);
            a.sprite.setRotation(-Math.PI / 2);
          }
        } else {
          if (p < 0.38) {
            const t = p / 0.38;
            const gateY = y + h * (0.32 + a.lane * 0.16);
            a.sprite.setPosition(x + w * (0.86 - t * 0.25), gateY);
            a.sprite.setRotation(Math.PI);
          } else {
            const t = (p - 0.38) / 0.62;
            const startY = y + h * (0.32 + a.lane * 0.16);
            a.sprite.setPosition(x + w * 0.61, startY + t * h * 0.95);
            a.sprite.setRotation(Math.PI / 2);
          }
        }
      } else if (a.kind === "droplet") {
        a.sprite.setScale(0.13 * baseScale);
        const cov = this.visualState?.water.coverageRatio ?? 0.6;
        const maxReachX = 0.44 + cov * 0.5;
        const pipeY = y + h * 0.52;
        if (p < 0.5) {
          const t = p / 0.5;
          a.sprite.setPosition(x + w * (0.28 + t * (maxReachX - 0.28)), pipeY);
        } else {
          const t = (p - 0.5) / 0.5;
          const branchDir = a.lane === 0 ? -1 : a.lane === 1 ? 1 : 0;
          const px = x + w * (0.5 + (maxReachX - 0.5) * (0.3 + a.lane * 0.3));
          a.sprite.setPosition(px, pipeY + branchDir * t * h * 0.34);
        }
      }
    }
    onAgentComplete(a) {
      if (this.isTitle) return;
      if (a.kind === "truck") {
        if (a.turnsIn) {
          this.spawnFloatingTag(a.sprite.x, a.sprite.y - 12, "+$", "#34d399", 14, 0.8);
        } else {
          this.spawnFloatingTag(a.sprite.x, a.sprite.y - 12, "RIVAL!", "#fb7185", 13, 0.85);
        }
      } else if (a.kind === "patron" && a.turnsIn) {
        const col = a.variant === "loyal" ? "#fbbf24" : "#38bdf8";
        this.spawnFloatingTag(a.sprite.x, a.sprite.y - 10, a.variant === "loyal" ? "LOYAL +$" : "+$", col, 12, 0.75);
      }
    }
    spawnFloatingTag(x, y, msg, color, fontSize, maxLife) {
      const text = this.add.text(x, y, msg, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: `${fontSize}px`,
        color,
        stroke: "#0f172a",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(10);
      this.tags.push({ text, life: 0, maxLife, vy: -34 });
    }
  };

  // src/economics.ts
  var FARM_MARKET_PRICE = 8;
  var FARM_MAX_QTY = 80;
  function farmTC(q) {
    return 100 + 2 * q + 0.06 * q * q;
  }
  function farmMC(q) {
    return 2 + 0.12 * q;
  }
  function farmATC(q) {
    return q <= 0 ? 100 : farmTC(q) / q;
  }
  function calcFarmMetrics(state) {
    const { price, qty } = state;
    const zeroSales = price > FARM_MARKET_PRICE + 1e-3;
    const salesQty = zeroSales ? 0 : qty;
    const mr = zeroSales ? 0 : price;
    const mc = farmMC(qty);
    const atc = farmATC(qty);
    const revenue = salesQty * price;
    const cost = farmTC(qty);
    const profit = revenue - cost;
    const optQty = 50;
    const optProfit = optQty * FARM_MARKET_PRICE - farmTC(optQty);
    const isOptimal = !zeroSales && Math.abs(price - FARM_MARKET_PRICE) < 0.05 && Math.abs(qty - optQty) <= 3;
    let insight = "";
    let trafficStatus = "";
    let tone = "neutral";
    if (zeroSales) {
      tone = "alert";
      insight = `Price ($${price.toFixed(2)}) exceeds the $${FARM_MARKET_PRICE.toFixed(2)} market price! In Perfect Competition, buyers immediately switch to identical rivals \u2014 your sales drop to ZERO.`;
      trafficStatus = `PRICE TOO HIGH ($${price.toFixed(2)} > $8.00) \u2014 Buyers swerving to rival stalls ($0 sales!)`;
    } else if (price < FARM_MARKET_PRICE - 0.05) {
      tone = "neutral";
      insight = `You are underpricing below market equilibrium ($${FARM_MARKET_PRICE.toFixed(2)}). As a price-taker, you can sell every bushel at $8.00 without losing buyers.`;
      trafficStatus = `Selling ${salesQty} bu at discount $${price.toFixed(2)} \u2014 leaving profit on the table.`;
    } else if (isOptimal) {
      tone = "optimal";
      insight = `Equilibrium locked! At P = $8.00 and Q = ${qty} bu, MR ($${mr.toFixed(2)}) \u2248 MC ($${mc.toFixed(2)}), maximizing daily profit at $${profit.toFixed(0)}.`;
      trafficStatus = `OPTIMAL FLOW \u2014 ${salesQty} bushels sold at $8.00 equilibrium!`;
    } else if (mr > mc) {
      insight = `MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}): Each extra bushel adds more revenue than cost. Increase Output toward Q = ${optQty} bu.`;
      trafficStatus = `Steady buyers (${salesQty} bu/day) \u2014 room to expand output for higher profit.`;
    } else {
      insight = `MC ($${mc.toFixed(2)}) > MR ($${mr.toFixed(2)}): Overproducing! Extra bushels cost more than $8.00 to harvest. Reduce Output toward Q = ${optQty} bu.`;
      trafficStatus = `Overproducing (${salesQty} bu/day) \u2014 rising harvest costs eating into margin.`;
    }
    return {
      marketPrice: FARM_MARKET_PRICE,
      price,
      qty,
      salesQty,
      zeroSales,
      mr,
      mc,
      atc,
      revenue,
      cost,
      profit,
      optQty,
      optProfit,
      isOptimal,
      insight,
      trafficStatus,
      tone
    };
  }
  function cafeIntercept(brandUpgrade, surgePricing) {
    return 14 + (brandUpgrade ? 3 : 0) + (surgePricing ? 2 : 0);
  }
  function cafeFC(brandUpgrade) {
    return brandUpgrade ? 120 : 80;
  }
  function cafeTC(q, brandUpgrade) {
    return cafeFC(brandUpgrade) + 2 * q + 0.05 * q * q;
  }
  function cafeMC(q) {
    return 2 + 0.1 * q;
  }
  function cafeATC(q, brandUpgrade) {
    return q <= 0 ? cafeFC(brandUpgrade) : cafeTC(q, brandUpgrade) / q;
  }
  function calcCafeMetrics(state) {
    const { price, brandUpgrade, surgePricing } = state;
    const a = cafeIntercept(brandUpgrade, surgePricing);
    const rawQty = Math.max(0, Math.round((a - price) / 0.1));
    const qty = Math.min(100, rawQty);
    const maxLoyal = brandUpgrade ? 34 : 20;
    const loyalRetention = Math.max(0, Math.min(1, (a - price) / (a - 5.5)));
    const loyalQty = Math.min(qty, Math.round(maxLoyal * Math.pow(loyalRetention, 0.55)));
    const casualQty = Math.max(0, qty - loyalQty);
    const mr = a - 0.2 * qty;
    const mc = cafeMC(qty);
    const atc = cafeATC(qty, brandUpgrade);
    const revenue = price * qty;
    const cost = cafeTC(qty, brandUpgrade);
    const profit = revenue - cost;
    const optQty = Math.round((a - 2) / 0.3);
    const optPrice = Number((a - 0.1 * optQty).toFixed(2));
    const optProfit = optPrice * optQty - cafeTC(optQty, brandUpgrade);
    const isOptimal = qty > 0 && Math.abs(price - optPrice) <= 0.6 && profit > 0;
    let insight = "";
    let trafficStatus = "";
    let tone = "neutral";
    if (qty <= 2) {
      tone = "alert";
      insight = `At $${price.toFixed(2)}/cup, even your loyal regulars stay away! Lower price to bring back differentiated demand.`;
      trafficStatus = `Empty patio \u2014 price too high for both casual and loyal patrons.`;
    } else if (isOptimal) {
      tone = "optimal";
      insight = `Sweet spot! At $${price.toFixed(2)}/cup (${qty} cups), MR ($${mr.toFixed(2)}) \u2248 MC ($${mc.toFixed(2)}). Loyal patrons anchor strong profit ($${profit.toFixed(0)}/day).`;
      trafficStatus = `OPTIMAL MIX \u2014 ${loyalQty} loyal regulars + ${casualQty} casual walk-ins.`;
    } else if (price > optPrice + 0.6) {
      insight = `Price ($${price.toFixed(2)}) is above optimal ($${optPrice.toFixed(2)}): casual foot traffic walked past, leaving MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}). Lower price to win volume.`;
      trafficStatus = `Casual traffic peeling away \u2014 ${loyalQty} loyal patrons keeping caf\xE9 afloat.`;
    } else {
      insight = `High volume (${qty} cups), but MR ($${mr.toFixed(2)}) < MC ($${mc.toFixed(2)}): you are discounting too aggressively. Raise price toward $${optPrice.toFixed(2)} using your brand power.`;
      trafficStatus = `Packed patio (${loyalQty} loyal, ${casualQty} casual) \u2014 raise price to boost margin!`;
    }
    return {
      price,
      qty,
      loyalQty,
      casualQty,
      mr,
      mc,
      atc,
      revenue,
      cost,
      profit,
      intercept: a,
      optQty,
      optPrice,
      optProfit,
      isOptimal,
      insight,
      trafficStatus,
      tone
    };
  }
  var AIRLINE_CELLS = [
    {
      player: "high",
      rival: "high",
      playerPayoff: 180,
      rivalPayoff: 180,
      label: "Mutual High Fare",
      isNash: false
    },
    {
      player: "high",
      rival: "low",
      playerPayoff: 60,
      rivalPayoff: 240,
      label: "Rival Undercuts",
      isNash: false
    },
    {
      player: "low",
      rival: "high",
      playerPayoff: 240,
      rivalPayoff: 60,
      label: "You Undercut",
      isNash: false
    },
    {
      player: "low",
      rival: "low",
      playerPayoff: 110,
      rivalPayoff: 110,
      label: "Nash Equilibrium",
      isNash: true
    }
  ];
  function calcAirlineMetrics(state) {
    const cell = AIRLINE_CELLS.find(
      (c) => c.player === state.playerStrategy && c.rival === state.rivalStrategy
    ) ?? AIRLINE_CELLS[3];
    const total = cell.playerPayoff + cell.rivalPayoff;
    const playerShare = cell.playerPayoff / total;
    const rivalShare = cell.rivalPayoff / total;
    let insight = "";
    let trafficStatus = "";
    let tone = "neutral";
    if (cell.isNash) {
      tone = "optimal";
      insight = `Nash Equilibrium reached (Discount $200, Discount $200): neither airline can unilaterally switch to High Fare without dropping from $110K to $60K. Dominant strategy drives a price war!`;
      trafficStatus = `NASH EQUILIBRIUM \u2014 Both airlines discount ($200): 50/50 split at $110K each.`;
    } else if (cell.player === "high" && cell.rival === "high") {
      tone = "neutral";
      insight = `Cooperative High Fare yields $180K each \u2014 higher than Nash! Yet both firms have an incentive to defect to Discount for $240K, making this unstable.`;
      trafficStatus = `High-fare truce ($320) \u2014 high margins, but unstable against defection.`;
    } else if (cell.player === "low" && cell.rival === "high") {
      tone = "neutral";
      insight = `Your Discount ($200) undercuts SkyVex ($320), surging profit to $240K! A rational rival will immediately retaliate by cutting fares too.`;
      trafficStatus = `You undercut SkyVex \u2014 passengers flooding AeroPulse gates!`;
    } else {
      tone = "alert";
      insight = `SkyVex undercut your $320 fare with a $200 discount! Your passengers defected across the tarmac, cutting profit to $60K.`;
      trafficStatus = `UNDERCUT BY RIVAL \u2014 Passengers swarming SkyVex coral terminal!`;
    }
    return {
      playerStrategy: state.playerStrategy,
      rivalStrategy: state.rivalStrategy,
      playerPayoff: cell.playerPayoff,
      rivalPayoff: cell.rivalPayoff,
      playerShare,
      rivalShare,
      isNash: cell.isNash,
      cells: AIRLINE_CELLS,
      insight,
      trafficStatus,
      tone
    };
  }
  var WATER_CAP_PRICE = 8;
  var WATER_OPT_MONOPOLY_Q = 36;
  var WATER_OPT_SOCIAL_Q = 60;
  function waterDemandP(q) {
    return Math.max(0, 20 - 0.2 * q);
  }
  function waterMR(q) {
    return 20 - 0.4 * q;
  }
  function waterTC(q) {
    return 180 + 2 * q + 0.05 * q * q;
  }
  function waterMC(q) {
    return 2 + 0.1 * q;
  }
  function waterATC(q) {
    return q <= 0 ? 180 : waterTC(q) / q;
  }
  function calcWaterMetrics(state) {
    const { regulatorCap } = state;
    const qty = regulatorCap ? Math.max(WATER_OPT_SOCIAL_Q, state.qty) : state.qty;
    const demandP = waterDemandP(qty);
    const price = regulatorCap ? Math.min(demandP, WATER_CAP_PRICE) : demandP;
    const mr = waterMR(qty);
    const mc = waterMC(qty);
    const atc = waterATC(qty);
    const revenue = price * qty;
    const cost = waterTC(qty);
    const profit = revenue - cost;
    const consumerSurplus = Math.max(0, 0.5 * (20 - demandP) * qty + Math.max(0, demandP - price) * qty);
    let deadweightLoss = 0;
    if (qty < WATER_OPT_SOCIAL_Q) {
      deadweightLoss = 0.5 * (waterDemandP(qty) - waterMC(qty)) * (WATER_OPT_SOCIAL_Q - qty);
    } else if (qty > WATER_OPT_SOCIAL_Q) {
      deadweightLoss = 0.5 * (waterMC(qty) - waterDemandP(qty)) * (qty - WATER_OPT_SOCIAL_Q);
    }
    deadweightLoss = Math.max(0, deadweightLoss);
    const coverageRatio = Math.max(0.15, Math.min(1, qty / WATER_OPT_SOCIAL_Q));
    const atMonopolyOpt = !regulatorCap && Math.abs(qty - WATER_OPT_MONOPOLY_Q) <= 3;
    const atRegulatedOpt = regulatorCap && Math.abs(qty - WATER_OPT_SOCIAL_Q) <= 3;
    const isOptimal = atMonopolyOpt || atRegulatedOpt;
    let insight = "";
    let trafficStatus = "";
    let tone = "neutral";
    if (atRegulatedOpt) {
      tone = "optimal";
      insight = `Socially Optimal Regulation (P = MC = $8.00, Q = ${qty} ML): Deadweight Loss drops to $0 and Consumer Surplus surges to $${consumerSurplus.toFixed(0)}!`;
      trafficStatus = `FULL MUNICIPAL FLOW \u2014 100% of city blocks supplied, $0 Deadweight Loss!`;
    } else if (atMonopolyOpt) {
      tone = "optimal";
      insight = `Unconstrained Monopoly Profit Max (MR = MC at Q = ${qty} ML, P = $${price.toFixed(2)}): Profit peaks at $${profit.toFixed(0)}, but creates $${deadweightLoss.toFixed(0)} Deadweight Loss. Try toggling Regulator Cap!`;
      trafficStatus = `Monopoly restriction (${Math.round(coverageRatio * 100)}% city flow) \u2014 outer blocks dry (DWL: $${deadweightLoss.toFixed(0)}).`;
    } else if (regulatorCap) {
      insight = `Regulator Price Ceiling ($8.00) active. Set output right at Q = ${WATER_OPT_SOCIAL_Q} ML where P = MC to eliminate Deadweight Loss without over-pumping.`;
      trafficStatus = `Regulated flow (${qty} ML) \u2014 adjust to 60 ML for exact P = MC balance.`;
    } else if (qty < WATER_OPT_MONOPOLY_Q) {
      insight = `MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}): Expanding water output toward Q = ${WATER_OPT_MONOPOLY_Q} ML increases both monopoly profit and city coverage.`;
      trafficStatus = `Severe rationing (${Math.round(coverageRatio * 100)}% grid pressure) \u2014 high Deadweight Loss ($${deadweightLoss.toFixed(0)}).`;
    } else {
      insight = `Between Monopoly (Q = 36) and Socially Optimal (Q = 60): Consumer Surplus rises to $${consumerSurplus.toFixed(0)} while Deadweight Loss shrinks to $${deadweightLoss.toFixed(0)}.`;
      trafficStatus = `Expanding city pressure (${Math.round(coverageRatio * 100)}% coverage) \u2014 DWL falling.`;
    }
    return {
      qty,
      price,
      mr,
      mc,
      atc,
      revenue,
      cost,
      profit,
      consumerSurplus,
      deadweightLoss,
      regulatorCap,
      capPrice: WATER_CAP_PRICE,
      optMonopolyQty: WATER_OPT_MONOPOLY_Q,
      optSocialQty: WATER_OPT_SOCIAL_Q,
      coverageRatio,
      isOptimal,
      insight,
      trafficStatus,
      tone
    };
  }

  // src/ui/charts.ts
  var W = 420;
  var H = 196;
  var PAD_L = 38;
  var PAD_R = 14;
  var PAD_T = 14;
  var PAD_B = 26;
  var PW = W - PAD_L - PAD_R;
  var PH = H - PAD_T - PAD_B;
  function sx(q, maxQ) {
    return PAD_L + Math.max(0, Math.min(maxQ, q)) / maxQ * PW;
  }
  function sy(p, maxP) {
    return PAD_T + PH - Math.max(0, Math.min(maxP, p)) / maxP * PH;
  }
  function polylinePath(points) {
    return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  }
  function buildAxes(maxQ, maxP, xLabel) {
    const yTicks = [0, maxP * 0.25, maxP * 0.5, maxP * 0.75, maxP];
    const xTicks = [0, maxQ * 0.25, maxQ * 0.5, maxQ * 0.75, maxQ];
    let out = "";
    for (const yt of yTicks) {
      const y = sy(yt, maxP);
      out += `<line x1="${PAD_L}" y1="${y.toFixed(1)}" x2="${W - PAD_R}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`;
      out += `<text x="${PAD_L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="9.5" font-family="SpaceMono, monospace">$${yt.toFixed(0)}</text>`;
    }
    for (const xt of xTicks) {
      const x = sx(xt, maxQ);
      out += `<line x1="${x.toFixed(1)}" y1="${PAD_T}" x2="${x.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>`;
      out += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="SpaceMono, monospace">${xt.toFixed(0)}</text>`;
    }
    out += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PH}" stroke="#64748b" stroke-width="1.4"/>`;
    out += `<line x1="${PAD_L}" y1="${PAD_T + PH}" x2="${W - PAD_R}" y2="${PAD_T + PH}" stroke="#64748b" stroke-width="1.4"/>`;
    out += `<text x="${W - PAD_R}" y="${H - 1}" text-anchor="end" fill="#cbd5e1" font-size="9" font-family="ChakraPetch, sans-serif">${xLabel}</text>`;
    return out;
  }
  function renderFarmChart(m) {
    const maxQ = FARM_MAX_QTY;
    const maxP = 14;
    const mcPts = [];
    const atcPts = [];
    for (let q = 10; q <= maxQ; q += 2) {
      mcPts.push([sx(q, maxQ), sy(farmMC(q), maxP)]);
      const atc = farmATC(q);
      if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
    }
    let profitRect = "";
    if (!m.zeroSales && m.qty > 0) {
      const x0 = sx(0, maxQ);
      const x1 = sx(m.qty, maxQ);
      const yP = sy(m.price, maxP);
      const yATC = sy(Math.min(maxP, m.atc), maxP);
      const top = Math.min(yP, yATC);
      const h = Math.abs(yATC - yP);
      const fill = m.profit >= 0 ? "rgba(16,185,129,0.22)" : "rgba(244,63,94,0.24)";
      profitRect = `<rect x="${x0.toFixed(1)}" y="${top.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"/>`;
    }
    const yEq = sy(m.marketPrice, maxP);
    const yPlayer = sy(m.price, maxP);
    const xPlayer = sx(m.qty, maxQ);
    const yMC = sy(m.mc, maxP);
    return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, "Output Q (bushels)")}
      ${profitRect}
      <!-- Market Equilibrium D = MR = $8 -->
      <line x1="${PAD_L}" y1="${yEq.toFixed(1)}" x2="${W - PAD_R}" y2="${yEq.toFixed(1)}" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="6,3"/>
      <text x="${W - PAD_R - 4}" y="${(yEq - 5).toFixed(1)}" text-anchor="end" fill="#38bdf8" font-size="10" font-family="ChakraPetch, sans-serif">Market D = MR ($8)</text>

      <!-- ATC & MC -->
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="2"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      <!-- Player price line if different from market -->
      ${Math.abs(m.price - m.marketPrice) > 0.05 ? `<line x1="${PAD_L}" y1="${yPlayer.toFixed(1)}" x2="${W - PAD_R}" y2="${yPlayer.toFixed(1)}" stroke="${m.zeroSales ? "#f43f5e" : "#34d399"}" stroke-width="1.8"/>` : ""}

      <!-- Vertical guide at player Q -->
      <line x1="${xPlayer.toFixed(1)}" y1="${PAD_T}" x2="${xPlayer.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>

      <!-- Optimal MR = MC marker -->
      <circle cx="${sx(m.optQty, maxQ).toFixed(1)}" cy="${sy(m.marketPrice, maxP).toFixed(1)}" r="4.5" fill="none" stroke="#34d399" stroke-width="2"/>

      <!-- Player current MC & Price dots -->
      <circle cx="${xPlayer.toFixed(1)}" cy="${yMC.toFixed(1)}" r="4.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.5"/>
      <circle cx="${xPlayer.toFixed(1)}" cy="${yPlayer.toFixed(1)}" r="5.5" fill="${m.zeroSales ? "#f43f5e" : "#34d399"}" stroke="#ffffff" stroke-width="1.8"/>

      ${m.zeroSales ? `<rect x="${PAD_L + 42}" y="${PAD_T + 14}" width="260" height="24" rx="6" fill="rgba(136,19,55,0.92)" stroke="#fb7185"/>
             <text x="${PAD_L + 172}" y="${PAD_T + 30}" text-anchor="middle" fill="#ffe4e6" font-size="11" font-family="ChakraPetch, sans-serif">PRICE > $8.00 \u2014 ZERO SALES!</text>` : ""}
    </svg>
  `;
  }
  function renderCafeChart(m, brandUpgrade) {
    const maxQ = 100;
    const maxP = 20;
    const a = m.intercept;
    const dPts = [];
    const mrPts = [];
    const mcPts = [];
    const atcPts = [];
    for (let q = 0; q <= maxQ; q += 2) {
      const pD = a - 0.1 * q;
      if (pD >= 0 && pD <= maxP) dPts.push([sx(q, maxQ), sy(pD, maxP)]);
      const mr = a - 0.2 * q;
      if (mr >= 0 && mr <= maxP) mrPts.push([sx(q, maxQ), sy(mr, maxP)]);
      mcPts.push([sx(q, maxQ), sy(cafeMC(q), maxP)]);
      if (q >= 10) {
        const atc = cafeATC(q, brandUpgrade);
        if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
      }
    }
    let profitRect = "";
    if (m.qty > 0) {
      const x0 = sx(0, maxQ);
      const x1 = sx(m.qty, maxQ);
      const yP2 = sy(m.price, maxP);
      const yATC = sy(Math.min(maxP, m.atc), maxP);
      const fill = m.profit >= 0 ? "rgba(16,185,129,0.22)" : "rgba(244,63,94,0.24)";
      profitRect = `<rect x="${x0.toFixed(1)}" y="${Math.min(yP2, yATC).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${Math.abs(yATC - yP2).toFixed(1)}" fill="${fill}"/>`;
    }
    const xQ = sx(m.qty, maxQ);
    const yP = sy(m.price, maxP);
    const yMR = sy(Math.max(0, m.mr), maxP);
    const yMC = sy(m.mc, maxP);
    return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, "Output Q (cups/day)")}
      ${profitRect}
      <path d="${polylinePath(dPts)}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
      <path d="${polylinePath(mrPts)}" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-dasharray="5,3"/>
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="1.9"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      <!-- Vertical guide -->
      <line x1="${xQ.toFixed(1)}" y1="${PAD_T}" x2="${xQ.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>

      <!-- MR=MC target ring -->
      <circle cx="${sx(m.optQty, maxQ).toFixed(1)}" cy="${sy(cafeMC(m.optQty), maxP).toFixed(1)}" r="4.5" fill="none" stroke="#34d399" stroke-width="2"/>

      <circle cx="${xQ.toFixed(1)}" cy="${yMR.toFixed(1)}" r="4" fill="#2dd4bf" stroke="#0f172a" stroke-width="1.3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yMC.toFixed(1)}" r="4" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yP.toFixed(1)}" r="5.5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.8"/>
    </svg>
  `;
  }
  function renderWaterChart(m) {
    const maxQ = 90;
    const maxP = 22;
    const dPts = [];
    const mrPts = [];
    const mcPts = [];
    const atcPts = [];
    for (let q = 0; q <= maxQ; q += 2) {
      const pD = waterDemandP(q);
      if (pD >= 0 && pD <= maxP) dPts.push([sx(q, maxQ), sy(pD, maxP)]);
      const mr = waterMR(q);
      if (mr >= 0 && mr <= maxP) mrPts.push([sx(q, maxQ), sy(mr, maxP)]);
      mcPts.push([sx(q, maxQ), sy(waterMC(q), maxP)]);
      if (q >= 12) {
        const atc = waterATC(q);
        if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
      }
    }
    const csPoly = `${sx(0, maxQ).toFixed(1)},${sy(20, maxP).toFixed(1)} ${sx(m.qty, maxQ).toFixed(1)},${sy(waterDemandP(m.qty), maxP).toFixed(1)} ${sx(m.qty, maxQ).toFixed(1)},${sy(m.price, maxP).toFixed(1)} ${sx(0, maxQ).toFixed(1)},${sy(m.price, maxP).toFixed(1)}`;
    let dwlPoly = "";
    if (m.deadweightLoss > 0.5) {
      const x1 = sx(m.qty, maxQ);
      const x2 = sx(m.optSocialQty, maxQ);
      const yD1 = sy(waterDemandP(m.qty), maxP);
      const yMC1 = sy(waterMC(m.qty), maxP);
      const yEq = sy(waterDemandP(m.optSocialQty), maxP);
      dwlPoly = `<polygon points="${x1.toFixed(1)},${yD1.toFixed(1)} ${x1.toFixed(1)},${yMC1.toFixed(1)} ${x2.toFixed(1)},${yEq.toFixed(1)}" fill="rgba(244,63,94,0.34)" stroke="#fb7185" stroke-width="1"/>`;
    }
    const x0 = sx(0, maxQ);
    const xQ = sx(m.qty, maxQ);
    const yP = sy(m.price, maxP);
    const yATC = sy(Math.min(maxP, m.atc), maxP);
    const profFill = m.profit >= 0 ? "rgba(56,189,248,0.18)" : "rgba(244,63,94,0.22)";
    const profRect = `<rect x="${x0.toFixed(1)}" y="${Math.min(yP, yATC).toFixed(1)}" width="${(xQ - x0).toFixed(1)}" height="${Math.abs(yATC - yP).toFixed(1)}" fill="${profFill}"/>`;
    const yCap = sy(m.capPrice, maxP);
    return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, "Output Q (ML/day)")}
      <!-- Consumer Surplus -->
      <polygon points="${csPoly}" fill="rgba(16,185,129,0.24)"/>
      <!-- Profit / Loss -->
      ${profRect}
      <!-- Deadweight Loss -->
      ${dwlPoly}

      <path d="${polylinePath(dPts)}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
      <path d="${polylinePath(mrPts)}" fill="none" stroke="#2dd4bf" stroke-width="1.9" stroke-dasharray="5,3"/>
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="1.8"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      ${m.regulatorCap ? `<line x1="${PAD_L}" y1="${yCap.toFixed(1)}" x2="${W - PAD_R}" y2="${yCap.toFixed(1)}" stroke="#34d399" stroke-width="2" stroke-dasharray="6,3"/>
             <text x="${W - PAD_R - 4}" y="${(yCap - 4).toFixed(1)}" text-anchor="end" fill="#34d399" font-size="9.5" font-family="ChakraPetch, sans-serif">Regulator Cap ($8)</text>` : ""}

      <line x1="${xQ.toFixed(1)}" y1="${PAD_T}" x2="${xQ.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yP.toFixed(1)}" r="5.5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.8"/>
    </svg>
  `;
  }
  function renderAirlineMatrix(m, onSelectCell) {
    const wrap = document.createElement("div");
    wrap.className = "matrix-wrap";
    const grid = document.createElement("div");
    grid.className = "matrix-grid";
    const corner = document.createElement("div");
    corner.className = "matrix-head";
    corner.innerHTML = `<span>You \\ Rival</span><small>Profit ($K)</small>`;
    grid.appendChild(corner);
    const colHigh = document.createElement("div");
    colHigh.className = "matrix-head";
    colHigh.innerHTML = `<span style="color:#fb923c">SkyVex High</span><small>$320 Fare</small>`;
    grid.appendChild(colHigh);
    const colLow = document.createElement("div");
    colLow.className = "matrix-head";
    colLow.innerHTML = `<span style="color:#fb923c">SkyVex Discount</span><small>$200 Fare</small>`;
    grid.appendChild(colLow);
    const rows = [
      { strat: "high", title: "AeroPulse High", sub: "$320 Fare" },
      { strat: "low", title: "AeroPulse Discount", sub: "$200 Fare" }
    ];
    for (const row of rows) {
      const rh = document.createElement("div");
      rh.className = "matrix-head";
      rh.innerHTML = `<span style="color:#38bdf8">${row.title}</span><small>${row.sub}</small>`;
      grid.appendChild(rh);
      for (const rStrat of ["high", "low"]) {
        const cell = m.cells.find((c) => c.player === row.strat && c.rival === rStrat);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "matrix-cell";
        if (m.playerStrategy === row.strat && m.rivalStrategy === rStrat) {
          btn.classList.add("selected");
        }
        if (cell.isNash) {
          btn.classList.add("nash");
        }
        btn.innerHTML = `
        <div class="cell-payoffs">
          <span class="pay-you">$${cell.playerPayoff}K</span>
          <span style="color:#64748b">/</span>
          <span class="pay-rival">$${cell.rivalPayoff}K</span>
        </div>
        <div class="cell-tag ${cell.isNash ? "nash-tag" : ""}">${cell.isNash ? "\u2605 Nash Eq." : cell.label}</div>
      `;
        btn.addEventListener("click", () => onSelectCell(row.strat, rStrat));
        grid.appendChild(btn);
      }
    }
    wrap.appendChild(grid);
    return wrap;
  }

  // src/ui/DashboardController.ts
  var MARKET_META = {
    farm: {
      name: "Golden Acre Wheat Farm",
      tag: "Perfect Competition",
      subtitle: "Price-taker market: identical wheat, horizontal Demand = MR = $8.00.",
      brief: "Many sellers offer identical bushels at the $8.00 equilibrium price. Raising price above $8.00 drops sales to $0 immediately. Maximize profit by setting Output where MR = MC (Q = 50 bu)."
    },
    cafe: {
      name: "Roast & Hearth Cafe",
      tag: "Monopolistic Competition",
      subtitle: "Differentiated brand: loyal regulars stay while casual traffic reacts to price.",
      brief: "Brand differentiation gives you a downward-sloping Demand curve. Balance margin vs. volume at MR = MC. Artisan Roastery boosts loyal regulars; Morning Rush shifts demand higher."
    },
    airline: {
      name: "AeroPulse Air vs. SkyVex",
      tag: "Oligopoly Duopoly",
      subtitle: "Strategic interdependence: rival pricing shapes your payoff in a 2\xD72 game.",
      brief: "In a duopoly, each firm considers its rival\u2019s best response. High fares earn $180K each, yet cutting fares to $200 is a dominant strategy\u2014locking both airlines into the ($110K, $110K) Nash Equilibrium."
    },
    water: {
      name: "AquaGrid Municipal Water",
      tag: "Regulated Monopoly",
      subtitle: "Sole utility supplier: compare Monopoly MR = MC against Regulated P = MC.",
      brief: "An unconstrained monopoly restricts output to MR = MC (Q = 36 ML, $12.80), earning high profit but creating Deadweight Loss. Enabling the Regulator Cap ($8.00) restores socially optimal flow (Q = 60 ML, $0 DWL)."
    }
  };
  var DashboardController = class {
    state;
    scene;
    onSave;
    toastTimer;
    lastFarmZero = false;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("start-btn");
    tabButtons = Array.from(document.querySelectorAll(".store-tab"));
    hudMastery = document.getElementById("hud-mastery");
    hudProfit = document.getElementById("hud-profit");
    btnBrief = document.getElementById("btn-brief");
    btnMute = document.getElementById("btn-mute");
    briefModal = document.getElementById("brief-modal");
    briefList = document.getElementById("brief-list");
    btnCloseBrief = document.getElementById("btn-close-brief");
    stageName = document.getElementById("stage-name");
    stageTag = document.getElementById("stage-tag");
    stageSubtitle = document.getElementById("stage-subtitle");
    trafficPill = document.getElementById("traffic-pill");
    trafficText = document.getElementById("traffic-text");
    kpiGrid = document.getElementById("kpi-grid");
    visualTitle = document.getElementById("visual-title");
    visualLegend = document.getElementById("visual-legend");
    chartHost = document.getElementById("chart-host");
    controlsHost = document.getElementById("controls-host");
    insightBox = document.getElementById("insight-box");
    btnLockDay = document.getElementById("btn-lock-day");
    toastBanner = document.getElementById("toast-banner");
    constructor(initialState, onSave) {
      this.state = initialState;
      this.onSave = onSave;
      this.bindStaticEvents();
      this.updateMuteButton();
      this.renderAll();
    }
    attachScene(scene) {
      this.scene = scene;
      this.scene.setTitleMode(this.state.screen === "title");
      this.syncScene();
    }
    getState() {
      return this.state;
    }
    getMasteryCount() {
      const m = this.state.mastery;
      return [m.farm, m.cafe, m.airline, m.water].filter(Boolean).length;
    }
    startGame() {
      if (this.state.screen === "playing") return;
      unlockAndStartBgm();
      playTab();
      this.state.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.scene?.setTitleMode(false);
      this.renderAll();
    }
    selectMarket(market) {
      if (this.state.activeMarket === market) return;
      unlockAndStartBgm();
      playTab();
      this.state.activeMarket = market;
      this.renderAll();
    }
    lockInDay() {
      unlockAndStartBgm();
      this.state.daysSimulated += 1;
      const mId = this.state.activeMarket;
      let dayProfit = 0;
      let newlyMastered = false;
      let toastMsg = "";
      let isWarn = false;
      if (mId === "farm") {
        const m = calcFarmMetrics(this.state.farm);
        dayProfit = Math.round(m.profit);
        if (m.zeroSales) {
          isWarn = true;
          playAlert();
          toastMsg = `Day ${this.state.daysSimulated}: $0 sales! Price > $8.00 drove buyers to rivals (Loss $${Math.abs(dayProfit)}).`;
          this.scene?.triggerDayCelebration("$0 SALES!", "#fb7185");
        } else {
          if (m.isOptimal && !this.state.mastery.farm) {
            this.state.mastery.farm = true;
            newlyMastered = true;
          }
          toastMsg = m.isOptimal ? `Day ${this.state.daysSimulated}: Optimal MR = MC locked! +$${dayProfit} profit.` : `Day ${this.state.daysSimulated}: Simulated Wheat Farm (${dayProfit >= 0 ? "+" : ""}$${dayProfit}).`;
          this.scene?.triggerDayCelebration(`${dayProfit >= 0 ? "+" : ""}$${dayProfit}`, dayProfit >= 0 ? "#34d399" : "#fb7185");
        }
      } else if (mId === "cafe") {
        const m = calcCafeMetrics(this.state.cafe);
        dayProfit = Math.round(m.profit);
        if (m.isOptimal && !this.state.mastery.cafe) {
          this.state.mastery.cafe = true;
          newlyMastered = true;
        }
        toastMsg = m.isOptimal ? `Day ${this.state.daysSimulated}: Cafe MR = MC sweet spot! +$${dayProfit} profit.` : `Day ${this.state.daysSimulated}: Served ${m.qty} cups (${dayProfit >= 0 ? "+" : ""}$${dayProfit}).`;
        this.scene?.triggerDayCelebration(`${dayProfit >= 0 ? "+" : ""}$${dayProfit}`, dayProfit >= 0 ? "#34d399" : "#fb7185");
      } else if (mId === "airline") {
        const m = calcAirlineMetrics(this.state.airline);
        dayProfit = m.playerPayoff;
        if (m.isNash && !this.state.mastery.airline) {
          this.state.mastery.airline = true;
          newlyMastered = true;
        }
        toastMsg = m.isNash ? `Day ${this.state.daysSimulated}: Nash Equilibrium locked! +$${dayProfit}K profit.` : `Day ${this.state.daysSimulated}: Duopoly outcome \u2014 +$${dayProfit}K vs Rival $${m.rivalPayoff}K.`;
        this.scene?.triggerDayCelebration(m.isNash ? "NASH EQ +$110K" : `+$${dayProfit}K`, "#38bdf8");
      } else {
        const m = calcWaterMetrics(this.state.water);
        dayProfit = Math.round(m.profit);
        if (m.regulatorCap) this.state.water.testedRegulated = true;
        else this.state.water.testedUnconstrained = true;
        if (m.isOptimal && !this.state.mastery.water) {
          this.state.mastery.water = true;
          newlyMastered = true;
        }
        toastMsg = m.regulatorCap && m.isOptimal ? `Day ${this.state.daysSimulated}: Socially Optimal P = MC! $0 DWL, CS $${m.consumerSurplus.toFixed(0)}.` : m.isOptimal ? `Day ${this.state.daysSimulated}: Monopoly MR = MC locked! Profit +$${dayProfit}, DWL $${m.deadweightLoss.toFixed(0)}.` : `Day ${this.state.daysSimulated}: Water Grid ran at Q = ${m.qty} ML (Profit ${dayProfit >= 0 ? "+" : ""}$${dayProfit}).`;
        this.scene?.triggerDayCelebration(
          m.regulatorCap && m.isOptimal ? "0 DWL \u2022 FULL FLOW" : `+$${dayProfit}`,
          "#34d399"
        );
      }
      this.state.totalProfit += dayProfit;
      if (newlyMastered) {
        playMastery();
        const count = this.getMasteryCount();
        this.showToast(
          count === 4 ? "EMPIRE MASTERED! All 4 Market Structures conquered!" : `MASTERY UNLOCKED (${count}/4): ${MARKET_META[mId].tag}!`,
          false
        );
      } else if (!isWarn) {
        playCash();
        this.showToast(toastMsg, false);
      } else {
        this.showToast(toastMsg, true);
      }
      this.renderAll();
      this.onSave?.(this.state);
    }
    bindStaticEvents() {
      this.startBtn.addEventListener("click", () => this.startGame());
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) this.startGame();
      });
      for (const btn of this.tabButtons) {
        btn.addEventListener("click", () => {
          const market = btn.dataset.market;
          if (market) this.selectMarket(market);
        });
      }
      this.btnLockDay.addEventListener("click", () => this.lockInDay());
      this.btnMute.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleAudioMute();
        this.updateMuteButton();
      });
      this.btnBrief.addEventListener("click", () => {
        unlockAndStartBgm();
        playTab();
        this.renderBriefModal();
        this.briefModal.classList.remove("hidden");
      });
      this.btnCloseBrief.addEventListener("click", () => {
        playTab();
        this.briefModal.classList.add("hidden");
      });
      this.briefModal.addEventListener("click", (e) => {
        if (e.target === this.briefModal) {
          this.briefModal.classList.add("hidden");
        }
      });
    }
    updateMuteButton() {
      const muted = isAudioMuted();
      this.btnMute.textContent = muted ? "Muted" : "SFX";
      this.btnMute.style.opacity = muted ? "0.65" : "1";
    }
    showToast(msg, isWarn) {
      this.toastBanner.textContent = msg;
      this.toastBanner.classList.toggle("warn", isWarn);
      this.toastBanner.classList.add("show");
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("show");
      }, 2800);
    }
    renderBriefModal() {
      const order = ["farm", "cafe", "airline", "water"];
      this.briefList.innerHTML = order.map((id) => {
        const meta = MARKET_META[id];
        const done = this.state.mastery[id];
        return `
          <div class="brief-item">
            <h4>
              <span>${meta.name} \u2014 ${meta.tag}</span>
              <span style="color:${done ? "#34d399" : "#94a3b8"}">${done ? "\u2605 Mastered" : "In Progress"}</span>
            </h4>
            <p>${meta.brief}</p>
          </div>
        `;
      }).join("");
    }
    renderAll() {
      const mId = this.state.activeMarket;
      const meta = MARKET_META[mId];
      const isTitle = this.state.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      document.getElementById("ui-root")?.classList.toggle("on-title", isTitle);
      for (const btn of this.tabButtons) {
        const id = btn.dataset.market;
        const mastered = this.state.mastery[id];
        btn.classList.toggle("active", id === mId);
        btn.classList.toggle("mastered", mastered);
        const badge = btn.querySelector(".tab-badge");
        if (badge) {
          badge.textContent = mastered ? "\u2605" : id === "farm" ? "PC" : id === "cafe" ? "MC" : id === "airline" ? "OL" : "MO";
        }
      }
      this.hudMastery.textContent = `${this.getMasteryCount()}/4`;
      this.hudProfit.textContent = `${this.state.totalProfit >= 0 ? "$" : "-$"}${Math.abs(this.state.totalProfit).toLocaleString()}`;
      this.hudProfit.style.color = this.state.totalProfit >= 0 ? "#34d399" : "#fb7185";
      this.stageName.textContent = meta.name;
      this.stageTag.textContent = meta.tag;
      this.stageSubtitle.textContent = meta.subtitle;
      if (mId === "farm") this.renderFarmView();
      else if (mId === "cafe") this.renderCafeView();
      else if (mId === "airline") this.renderAirlineView();
      else this.renderWaterView();
      this.syncScene();
    }
    syncScene() {
      if (!this.scene) return;
      this.scene.syncVisualState({
        market: this.state.activeMarket,
        farm: calcFarmMetrics(this.state.farm),
        cafe: calcCafeMetrics(this.state.cafe),
        airline: calcAirlineMetrics(this.state.airline),
        water: calcWaterMetrics(this.state.water)
      });
    }
    setStatusAndInsight(traffic, insight, tone) {
      this.trafficText.textContent = traffic;
      this.trafficPill.classList.toggle("alert", tone === "alert");
      this.trafficPill.classList.toggle("optimal", tone === "optimal");
      this.insightBox.textContent = insight;
      this.insightBox.classList.toggle("alert", tone === "alert");
      this.insightBox.classList.toggle("optimal", tone === "optimal");
    }
    setKPIs(items) {
      this.kpiGrid.innerHTML = items.map(
        (it) => `
        <div class="kpi-box">
          <div class="kpi-label">${it.label}</div>
          <div class="kpi-value ${it.cls ?? ""}">${it.value}</div>
        </div>
      `
      ).join("");
    }
    setLegend(items) {
      this.visualLegend.innerHTML = items.map(
        (it) => `<span class="legend-item"><span class="legend-swatch" style="background:${it.color}"></span>${it.label}</span>`
      ).join("");
    }
    buildSliderRow(opts) {
      const row = document.createElement("div");
      row.className = "control-row";
      const top = document.createElement("div");
      top.className = "control-top";
      top.innerHTML = `<span class="control-label">${opts.label}</span><span class="control-val">${opts.valueText}</span>`;
      const line = document.createElement("div");
      line.className = "slider-line";
      const dec = document.createElement("button");
      dec.type = "button";
      dec.className = "step-btn";
      dec.textContent = "\u2212";
      dec.addEventListener("click", () => {
        const next = Math.max(opts.min, Number((opts.value - opts.step).toFixed(2)));
        opts.onChange(next);
      });
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(opts.min);
      input.max = String(opts.max);
      input.step = String(opts.step);
      input.value = String(opts.value);
      input.addEventListener("input", () => {
        opts.onChange(Number(input.value));
      });
      const inc = document.createElement("button");
      inc.type = "button";
      inc.className = "step-btn";
      inc.textContent = "+";
      inc.addEventListener("click", () => {
        const next = Math.min(opts.max, Number((opts.value + opts.step).toFixed(2)));
        opts.onChange(next);
      });
      line.append(dec, input, inc);
      row.append(top, line);
      return row;
    }
    renderFarmView() {
      const m = calcFarmMetrics(this.state.farm);
      if (m.zeroSales && !this.lastFarmZero) {
        this.state.farm.sawZeroSales = true;
        playAlert();
      }
      this.lastFarmZero = m.zeroSales;
      this.setKPIs([
        { label: "Sales", value: `${m.salesQty} bu`, cls: m.zeroSales ? "neg" : "sky" },
        { label: "MR / MC", value: `$${m.mr.toFixed(1)} / $${m.mc.toFixed(1)}`, cls: m.isOptimal ? "pos" : "" },
        { label: "ATC", value: `$${m.atc.toFixed(2)}` },
        {
          label: "Daily Profit",
          value: `${m.profit >= 0 ? "+" : "-"}$${Math.abs(m.profit).toFixed(0)}`,
          cls: m.profit >= 0 ? "pos" : "neg"
        }
      ]);
      this.visualTitle.textContent = "Perfect Competition: MR = MC & ATC";
      this.setLegend([
        { label: "D=MR ($8)", color: "#38bdf8" },
        { label: "MC", color: "#f59e0b" },
        { label: "ATC", color: "#a78bfa" }
      ]);
      this.chartHost.innerHTML = renderFarmChart(m);
      this.controlsHost.innerHTML = "";
      this.controlsHost.appendChild(
        this.buildSliderRow({
          label: `Wheat Price (Market Eq: $${FARM_MARKET_PRICE.toFixed(2)})`,
          valueText: `$${this.state.farm.price.toFixed(2)}`,
          min: 5,
          max: 11,
          step: 0.25,
          value: this.state.farm.price,
          onChange: (v) => {
            unlockAndStartBgm();
            playTick();
            this.state.farm.price = v;
            this.renderAll();
          }
        })
      );
      this.controlsHost.appendChild(
        this.buildSliderRow({
          label: "Wheat Output Quantity (Q)",
          valueText: `${this.state.farm.qty} bu`,
          min: 10,
          max: FARM_MAX_QTY,
          step: 2,
          value: this.state.farm.qty,
          onChange: (v) => {
            unlockAndStartBgm();
            playTick();
            this.state.farm.qty = v;
            this.renderAll();
          }
        })
      );
      this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
    }
    renderCafeView() {
      const m = calcCafeMetrics(this.state.cafe);
      this.setKPIs([
        { label: "Patrons", value: `${m.loyalQty}L + ${m.casualQty}C`, cls: "sky" },
        { label: "MR / MC", value: `$${m.mr.toFixed(1)} / $${m.mc.toFixed(1)}`, cls: m.isOptimal ? "pos" : "" },
        { label: "Price", value: `$${m.price.toFixed(2)}` },
        {
          label: "Daily Profit",
          value: `${m.profit >= 0 ? "+" : "-"}$${Math.abs(m.profit).toFixed(0)}`,
          cls: m.profit >= 0 ? "pos" : "neg"
        }
      ]);
      this.visualTitle.textContent = "Monopolistic Competition: Brand Demand";
      this.setLegend([
        { label: "Demand", color: "#38bdf8" },
        { label: "MR", color: "#2dd4bf" },
        { label: "MC", color: "#f59e0b" },
        { label: "ATC", color: "#a78bfa" }
      ]);
      this.chartHost.innerHTML = renderCafeChart(m, this.state.cafe.brandUpgrade);
      this.controlsHost.innerHTML = "";
      this.controlsHost.appendChild(
        this.buildSliderRow({
          label: "Latte Price (Moves along Demand)",
          valueText: `$${this.state.cafe.price.toFixed(2)}`,
          min: 4,
          max: 17,
          step: 0.25,
          value: this.state.cafe.price,
          onChange: (v) => {
            unlockAndStartBgm();
            playTick();
            this.state.cafe.price = v;
            this.renderAll();
          }
        })
      );
      const toggleRow = document.createElement("div");
      toggleRow.className = "toggle-row";
      const brandBtn = document.createElement("button");
      brandBtn.type = "button";
      brandBtn.className = `toggle-btn ${this.state.cafe.brandUpgrade ? "on" : ""}`;
      brandBtn.innerHTML = `<span>Artisan Roastery (+Loyalty)</span><span class="toggle-pill">${this.state.cafe.brandUpgrade ? "ON" : "OFF"}</span>`;
      brandBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playToggle();
        this.state.cafe.brandUpgrade = !this.state.cafe.brandUpgrade;
        this.renderAll();
      });
      const surgeBtn = document.createElement("button");
      surgeBtn.type = "button";
      surgeBtn.className = `toggle-btn ${this.state.cafe.surgePricing ? "on" : ""}`;
      surgeBtn.innerHTML = `<span>Morning Surge (+Demand)</span><span class="toggle-pill">${this.state.cafe.surgePricing ? "ON" : "OFF"}</span>`;
      surgeBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playToggle();
        this.state.cafe.surgePricing = !this.state.cafe.surgePricing;
        this.renderAll();
      });
      toggleRow.append(brandBtn, surgeBtn);
      this.controlsHost.appendChild(toggleRow);
      this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
    }
    renderAirlineView() {
      const m = calcAirlineMetrics(this.state.airline);
      this.setKPIs([
        { label: "Your Profit", value: `$${m.playerPayoff}K`, cls: "sky" },
        { label: "Rival Profit", value: `$${m.rivalPayoff}K`, cls: "warn" },
        { label: "Market Share", value: `${Math.round(m.playerShare * 100)}%`, cls: "pos" },
        { label: "Outcome", value: m.isNash ? "NASH EQ" : "UNSTABLE", cls: m.isNash ? "pos" : "warn" }
      ]);
      this.visualTitle.textContent = "Oligopoly 2\xD72 Payoff Matrix (Click Cell or Pick Strategy)";
      this.setLegend([
        { label: "You (AeroPulse)", color: "#38bdf8" },
        { label: "Rival (SkyVex)", color: "#fb923c" },
        { label: "Nash Eq.", color: "#fbbf24" }
      ]);
      this.chartHost.innerHTML = "";
      this.chartHost.appendChild(
        renderAirlineMatrix(m, (pStrat, rStrat) => {
          unlockAndStartBgm();
          playToggle();
          this.state.airline.playerStrategy = pStrat;
          this.state.airline.rivalStrategy = rStrat;
          const key = `${pStrat}-${rStrat}`;
          if (!this.state.airline.testedCells.includes(key)) {
            this.state.airline.testedCells.push(key);
          }
          this.renderAll();
        })
      );
      this.controlsHost.innerHTML = "";
      const stratRow = document.createElement("div");
      stratRow.className = "toggle-row";
      const chooseStrategy = (pStrat) => {
        unlockAndStartBgm();
        playToggle();
        this.state.airline.playerStrategy = pStrat;
        if (this.state.airline.rivalMode === "rational") {
          this.state.airline.rivalStrategy = "low";
        } else if (this.state.airline.rivalMode === "cooperate") {
          this.state.airline.rivalStrategy = pStrat;
        }
        const key = `${this.state.airline.playerStrategy}-${this.state.airline.rivalStrategy}`;
        if (!this.state.airline.testedCells.includes(key)) {
          this.state.airline.testedCells.push(key);
        }
        this.renderAll();
      };
      const btnHigh = document.createElement("button");
      btnHigh.type = "button";
      btnHigh.className = `toggle-btn ${this.state.airline.playerStrategy === "high" ? "on" : ""}`;
      btnHigh.innerHTML = `<span>Set High Fare ($320)</span><span class="toggle-pill">HIGH</span>`;
      btnHigh.addEventListener("click", () => chooseStrategy("high"));
      const btnLow = document.createElement("button");
      btnLow.type = "button";
      btnLow.className = `toggle-btn ${this.state.airline.playerStrategy === "low" ? "on" : ""}`;
      btnLow.innerHTML = `<span>Set Discount ($200)</span><span class="toggle-pill">LOW</span>`;
      btnLow.addEventListener("click", () => chooseStrategy("low"));
      stratRow.append(btnHigh, btnLow);
      const modeRow = document.createElement("div");
      modeRow.className = "toggle-row";
      const rationalBtn = document.createElement("button");
      rationalBtn.type = "button";
      rationalBtn.className = `toggle-btn ${this.state.airline.rivalMode === "rational" ? "on" : ""}`;
      rationalBtn.innerHTML = `<span>Rival AI: Rational Best-Response</span><span class="toggle-pill">${this.state.airline.rivalMode === "rational" ? "ACTIVE" : "OFF"}</span>`;
      rationalBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playToggle();
        this.state.airline.rivalMode = this.state.airline.rivalMode === "rational" ? "cooperate" : "rational";
        if (this.state.airline.rivalMode === "rational") {
          this.state.airline.rivalStrategy = "low";
        } else {
          this.state.airline.rivalStrategy = this.state.airline.playerStrategy;
        }
        this.renderAll();
      });
      modeRow.appendChild(rationalBtn);
      this.controlsHost.append(stratRow, modeRow);
      this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
    }
    renderWaterView() {
      const m = calcWaterMetrics(this.state.water);
      this.setKPIs([
        { label: "Price / Qty", value: `$${m.price.toFixed(1)} / ${m.qty}`, cls: "sky" },
        {
          label: "Profit",
          value: `${m.profit >= 0 ? "+" : "-"}$${Math.abs(m.profit).toFixed(0)}`,
          cls: m.profit >= 0 ? "pos" : "neg"
        },
        { label: "Cons. Surplus", value: `$${m.consumerSurplus.toFixed(0)}`, cls: "pos" },
        { label: "Deadweight Loss", value: `$${m.deadweightLoss.toFixed(0)}`, cls: m.deadweightLoss > 5 ? "neg" : "pos" }
      ]);
      this.visualTitle.textContent = "Regulated Monopoly: CS, Profit & Deadweight Loss";
      this.setLegend([
        { label: "Demand", color: "#38bdf8" },
        { label: "MR", color: "#2dd4bf" },
        { label: "MC", color: "#f59e0b" },
        { label: "CS", color: "#10b981" },
        { label: "DWL", color: "#f43f5e" }
      ]);
      this.chartHost.innerHTML = renderWaterChart(m);
      this.controlsHost.innerHTML = "";
      this.controlsHost.appendChild(
        this.buildSliderRow({
          label: m.regulatorCap ? "Regulated Output (Ceiling P \u2264 $8.00)" : "Monopoly Output (Q)",
          valueText: `${m.qty} ML`,
          min: m.regulatorCap ? 60 : 12,
          max: 80,
          step: 2,
          value: m.qty,
          onChange: (v) => {
            unlockAndStartBgm();
            playTick();
            this.state.water.qty = v;
            this.renderAll();
          }
        })
      );
      const toggleRow = document.createElement("div");
      toggleRow.className = "toggle-row";
      const capBtn = document.createElement("button");
      capBtn.type = "button";
      capBtn.className = `toggle-btn ${this.state.water.regulatorCap ? "on" : ""}`;
      capBtn.innerHTML = `<span>Regulator Price Cap (P = MC = $8.00)</span><span class="toggle-pill">${this.state.water.regulatorCap ? "ON" : "OFF"}</span>`;
      capBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playToggle();
        this.state.water.regulatorCap = !this.state.water.regulatorCap;
        if (this.state.water.regulatorCap) {
          this.state.water.qty = 60;
        } else {
          this.state.water.qty = 36;
        }
        this.renderAll();
      });
      toggleRow.appendChild(capBtn);
      this.controlsHost.appendChild(toggleRow);
      this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
    }
  };

  // src/main.ts
  var STORAGE_KEY = "equilibrium_empire_save_v1";
  function createDefaultState() {
    return {
      screen: "title",
      activeMarket: "farm",
      daysSimulated: 0,
      totalProfit: 0,
      mastery: {
        farm: false,
        cafe: false,
        airline: false,
        water: false
      },
      farm: {
        price: 8,
        qty: 34,
        sawZeroSales: false
      },
      cafe: {
        price: 11.5,
        brandUpgrade: false,
        surgePricing: false
      },
      airline: {
        playerStrategy: "high",
        rivalStrategy: "high",
        rivalMode: "rational",
        testedCells: ["high-high"]
      },
      water: {
        qty: 36,
        regulatorCap: false,
        testedUnconstrained: false,
        testedRegulated: false
      }
    };
  }
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void initAudioAssets();
    const defaults = createDefaultState();
    const saved = await loadState(STORAGE_KEY, {});
    const initialState = {
      ...defaults,
      totalProfit: typeof saved.totalProfit === "number" ? saved.totalProfit : 0,
      daysSimulated: typeof saved.daysSimulated === "number" ? saved.daysSimulated : 0,
      mastery: {
        farm: Boolean(saved.mastery?.farm),
        cafe: Boolean(saved.mastery?.cafe),
        airline: Boolean(saved.mastery?.airline),
        water: Boolean(saved.mastery?.water)
      }
    };
    const controller = new DashboardController(initialState, (st) => {
      void saveState(STORAGE_KEY, {
        totalProfit: st.totalProfit,
        daysSimulated: st.daysSimulated,
        mastery: st.mastery
      });
    });
    const storefrontScene = new StorefrontScene(() => {
      controller.attachScene(storefrontScene);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0f172a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [storefrontScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      const st = controller.getState();
      if (st.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        controller.startGame();
        return;
      }
      if (st.screen !== "playing") return;
      if (e.key === "1") controller.selectMarket("farm");
      else if (e.key === "2") controller.selectMarket("cafe");
      else if (e.key === "3") controller.selectMarket("airline");
      else if (e.key === "4") controller.selectMarket("water");
      else if (e.key === "Enter") {
        e.preventDefault();
        controller.lockInDay();
      } else if (e.key.toLowerCase() === "m") {
        toggleAudioMute();
      }
    });
    window.game = {
      get state() {
        const st = controller.getState();
        return {
          screen: st.screen,
          score: st.totalProfit,
          lives: 4 - controller.getMasteryCount(),
          activeMarket: st.activeMarket,
          masteryCount: controller.getMasteryCount(),
          daysSimulated: st.daysSimulated,
          player: { x: 0, y: 0 },
          empire: st
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          storefrontScene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("StorefrontScene");
      },
      resume() {
        game.scene.resume("StorefrontScene");
      },
      selectMarket(market) {
        controller.selectMarket(market);
      },
      lockInDay() {
        controller.lockInDay();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXVGcjI2Ri9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9TdG9yZWZyb250U2NlbmUudHMiLCAiLi4vc3JjL2Vjb25vbWljcy50cyIsICIuLi9zcmMvdWkvY2hhcnRzLnRzIiwgIi4uL3NyYy91aS9EYXNoYm9hcmRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBpbml0QXVkaW9Bc3NldHMsIHRvZ2dsZUF1ZGlvTXV0ZSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgU3RvcmVmcm9udFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvU3RvcmVmcm9udFNjZW5lJztcbmltcG9ydCB7IEVtcGlyZVN0YXRlLCBNYXJrZXRJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgRGFzaGJvYXJkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvRGFzaGJvYXJkQ29udHJvbGxlcic7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ2VxdWlsaWJyaXVtX2VtcGlyZV9zYXZlX3YxJztcblxuZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFN0YXRlKCk6IEVtcGlyZVN0YXRlIHtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgYWN0aXZlTWFya2V0OiAnZmFybScsXG4gICAgZGF5c1NpbXVsYXRlZDogMCxcbiAgICB0b3RhbFByb2ZpdDogMCxcbiAgICBtYXN0ZXJ5OiB7XG4gICAgICBmYXJtOiBmYWxzZSxcbiAgICAgIGNhZmU6IGZhbHNlLFxuICAgICAgYWlybGluZTogZmFsc2UsXG4gICAgICB3YXRlcjogZmFsc2UsXG4gICAgfSxcbiAgICBmYXJtOiB7XG4gICAgICBwcmljZTogOC4wLFxuICAgICAgcXR5OiAzNCxcbiAgICAgIHNhd1plcm9TYWxlczogZmFsc2UsXG4gICAgfSxcbiAgICBjYWZlOiB7XG4gICAgICBwcmljZTogMTEuNSxcbiAgICAgIGJyYW5kVXBncmFkZTogZmFsc2UsXG4gICAgICBzdXJnZVByaWNpbmc6IGZhbHNlLFxuICAgIH0sXG4gICAgYWlybGluZToge1xuICAgICAgcGxheWVyU3RyYXRlZ3k6ICdoaWdoJyxcbiAgICAgIHJpdmFsU3RyYXRlZ3k6ICdoaWdoJyxcbiAgICAgIHJpdmFsTW9kZTogJ3JhdGlvbmFsJyxcbiAgICAgIHRlc3RlZENlbGxzOiBbJ2hpZ2gtaGlnaCddLFxuICAgIH0sXG4gICAgd2F0ZXI6IHtcbiAgICAgIHF0eTogMzYsXG4gICAgICByZWd1bGF0b3JDYXA6IGZhbHNlLFxuICAgICAgdGVzdGVkVW5jb25zdHJhaW5lZDogZmFsc2UsXG4gICAgICB0ZXN0ZWRSZWd1bGF0ZWQ6IGZhbHNlLFxuICAgIH0sXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIGN1c3RvbSBvZmZsaW5lIGZvbnRzIGFyZSByZWFkeSBiZWZvcmUgcmVuZGVyaW5nIENhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHByb21pc2UgZmFpbHNcbiAgICB9XG4gIH1cblxuICAvLyBLaWNrIG9mZiBhdWRpbyBidWZmZXIgcHJlbG9hZCBpbiBiYWNrZ3JvdW5kXG4gIHZvaWQgaW5pdEF1ZGlvQXNzZXRzKCk7XG5cbiAgLy8gSHlkcmF0ZSBzYXZlZCBwcm9ncmVzcyB3aGlsZSBhbHdheXMgc3RhcnRpbmcgZnJlc2ggb24gdGhlIHRpdGxlIHNjcmVlblxuICBjb25zdCBkZWZhdWx0cyA9IGNyZWF0ZURlZmF1bHRTdGF0ZSgpO1xuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPEVtcGlyZVN0YXRlPj4oU1RPUkFHRV9LRVksIHt9KTtcbiAgY29uc3QgaW5pdGlhbFN0YXRlOiBFbXBpcmVTdGF0ZSA9IHtcbiAgICAuLi5kZWZhdWx0cyxcbiAgICB0b3RhbFByb2ZpdDogdHlwZW9mIHNhdmVkLnRvdGFsUHJvZml0ID09PSAnbnVtYmVyJyA/IHNhdmVkLnRvdGFsUHJvZml0IDogMCxcbiAgICBkYXlzU2ltdWxhdGVkOiB0eXBlb2Ygc2F2ZWQuZGF5c1NpbXVsYXRlZCA9PT0gJ251bWJlcicgPyBzYXZlZC5kYXlzU2ltdWxhdGVkIDogMCxcbiAgICBtYXN0ZXJ5OiB7XG4gICAgICBmYXJtOiBCb29sZWFuKHNhdmVkLm1hc3Rlcnk/LmZhcm0pLFxuICAgICAgY2FmZTogQm9vbGVhbihzYXZlZC5tYXN0ZXJ5Py5jYWZlKSxcbiAgICAgIGFpcmxpbmU6IEJvb2xlYW4oc2F2ZWQubWFzdGVyeT8uYWlybGluZSksXG4gICAgICB3YXRlcjogQm9vbGVhbihzYXZlZC5tYXN0ZXJ5Py53YXRlciksXG4gICAgfSxcbiAgfTtcblxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IERhc2hib2FyZENvbnRyb2xsZXIoaW5pdGlhbFN0YXRlLCAoc3QpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwge1xuICAgICAgdG90YWxQcm9maXQ6IHN0LnRvdGFsUHJvZml0LFxuICAgICAgZGF5c1NpbXVsYXRlZDogc3QuZGF5c1NpbXVsYXRlZCxcbiAgICAgIG1hc3Rlcnk6IHN0Lm1hc3RlcnksXG4gICAgfSk7XG4gIH0pO1xuXG4gIGNvbnN0IHN0b3JlZnJvbnRTY2VuZSA9IG5ldyBTdG9yZWZyb250U2NlbmUoKCkgPT4ge1xuICAgIGNvbnRyb2xsZXIuYXR0YWNoU2NlbmUoc3RvcmVmcm9udFNjZW5lKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZjE3MmEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc3RvcmVmcm9udFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gV2ViR0wgY29udGV4dCBsb3NzIHJlc2lsaWVuY2VcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgY29uc3Qgc3QgPSBjb250cm9sbGVyLmdldFN0YXRlKCk7XG4gICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnRyb2xsZXIuc3RhcnRHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzdC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmtleSA9PT0gJzEnKSBjb250cm9sbGVyLnNlbGVjdE1hcmtldCgnZmFybScpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIGNvbnRyb2xsZXIuc2VsZWN0TWFya2V0KCdjYWZlJyk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgY29udHJvbGxlci5zZWxlY3RNYXJrZXQoJ2FpcmxpbmUnKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzQnKSBjb250cm9sbGVyLnNlbGVjdE1hcmtldCgnd2F0ZXInKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29udHJvbGxlci5sb2NrSW5EYXkoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgdG9nZ2xlQXVkaW9NdXRlKCk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLWluc3BlY3QgJiBwZi1wbGF5dGVzdFxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzdCA9IGNvbnRyb2xsZXIuZ2V0U3RhdGUoKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc3Quc2NyZWVuLFxuICAgICAgICBzY29yZTogc3QudG90YWxQcm9maXQsXG4gICAgICAgIGxpdmVzOiA0IC0gY29udHJvbGxlci5nZXRNYXN0ZXJ5Q291bnQoKSxcbiAgICAgICAgYWN0aXZlTWFya2V0OiBzdC5hY3RpdmVNYXJrZXQsXG4gICAgICAgIG1hc3RlcnlDb3VudDogY29udHJvbGxlci5nZXRNYXN0ZXJ5Q291bnQoKSxcbiAgICAgICAgZGF5c1NpbXVsYXRlZDogc3QuZGF5c1NpbXVsYXRlZCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgZW1waXJlOiBzdCxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzdG9yZWZyb250U2NlbmUuc3RlcFNpbShkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ1N0b3JlZnJvbnRTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ1N0b3JlZnJvbnRTY2VuZScpO1xuICAgIH0sXG4gICAgc2VsZWN0TWFya2V0KG1hcmtldDogTWFya2V0SWQpIHtcbiAgICAgIGNvbnRyb2xsZXIuc2VsZWN0TWFya2V0KG1hcmtldCk7XG4gICAgfSxcbiAgICBsb2NrSW5EYXkoKSB7XG4gICAgICBjb250cm9sbGVyLmxvY2tJbkRheSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMjgsXG4gIHNmeFZvbHVtZTogMC42LFxuICBtdXRlU3RvcmFnZUtleTogJ2VxdWlsaWJyaXVtX2VtcGlyZV9tdXRlZCcsXG4gIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG59KTtcblxubGV0IGxvYWRlZCA9IGZhbHNlO1xubGV0IGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGluaXRBdWRpb0Fzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGxvYWRlZCkgcmV0dXJuO1xuICBsb2FkZWQgPSB0cnVlO1xuICBhd2FpdCBhdWRpby5sb2FkKHtcbiAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2VtcGlyZS5tcDMnLFxuICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICB0YWI6ICdhc3NldHMvYXVkaW8vc2Z4X3RhYi53YXYnLFxuICAgIHRvZ2dsZTogJ2Fzc2V0cy9hdWRpby9zZnhfdG9nZ2xlLndhdicsXG4gICAgY2FzaDogJ2Fzc2V0cy9hdWRpby9zZnhfY2FzaC53YXYnLFxuICAgIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICAgIG1hc3Rlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X21hc3Rlcnkud2F2JyxcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIGlmICghYmdtU3RhcnRlZCkge1xuICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDQwMCB9KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVRpY2soKTogdm9pZCB7XG4gIGF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4zNSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTUgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5VGFiKCk6IHZvaWQge1xuICBhdWRpby5wbGF5U2Z4KCd0YWInLCB7IHZvbHVtZTogMC41LCBqaXR0ZXI6IDAuMDQgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5VG9nZ2xlKCk6IHZvaWQge1xuICBhdWRpby5wbGF5U2Z4KCd0b2dnbGUnLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA1IH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheUNhc2goKTogdm9pZCB7XG4gIGF1ZGlvLnBsYXlTZngoJ2Nhc2gnLCB7IHZvbHVtZTogMC42NSB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlBbGVydCgpOiB2b2lkIHtcbiAgYXVkaW8ucGxheVNmeCgnYWxlcnQnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDI2MCB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlNYXN0ZXJ5KCk6IHZvaWQge1xuICBhdWRpby5wbGF5U2Z4KCdtYXN0ZXJ5JywgeyB2b2x1bWU6IDAuNzUgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVBdWRpb011dGUoKTogYm9vbGVhbiB7XG4gIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICByZXR1cm4gbXV0ZWQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0F1ZGlvTXV0ZWQoKTogYm9vbGVhbiB7XG4gIHJldHVybiBhdWRpby5pc011dGVkKCk7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgQWlybGluZU1ldHJpY3MsXG4gIENhZmVNZXRyaWNzLFxuICBGYXJtTWV0cmljcyxcbiAgTWFya2V0SWQsXG4gIFdhdGVyTWV0cmljcyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgVHJhZmZpY0FnZW50IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJpbmc/OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBraW5kOiAndHJ1Y2snIHwgJ3BhdHJvbicgfCAncGxhbmUnIHwgJ2Ryb3BsZXQnO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBsYW5lOiBudW1iZXI7XG4gIHZhcmlhbnQ6ICdwbGF5ZXInIHwgJ3JpdmFsJyB8ICdsb3lhbCcgfCAnY2FzdWFsJztcbiAgdHVybnNJbjogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nVGFnIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lVmlzdWFsU3RhdGUge1xuICBtYXJrZXQ6IE1hcmtldElkO1xuICBmYXJtOiBGYXJtTWV0cmljcztcbiAgY2FmZTogQ2FmZU1ldHJpY3M7XG4gIGFpcmxpbmU6IEFpcmxpbmVNZXRyaWNzO1xuICB3YXRlcjogV2F0ZXJNZXRyaWNzO1xufVxuXG5leHBvcnQgY2xhc3MgU3RvcmVmcm9udFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGR3bE92ZXJsYXk/OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGR3bExhYmVsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3VyZ2VHbG93PzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBhZ2VudHM6IFRyYWZmaWNBZ2VudFtdID0gW107XG4gIHByaXZhdGUgdGFnczogRmxvYXRpbmdUYWdbXSA9IFtdO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIGFjdGl2ZU1hcmtldDogTWFya2V0SWQgPSAnZmFybSc7XG4gIHByaXZhdGUgdmlzdWFsU3RhdGU/OiBTY2VuZVZpc3VhbFN0YXRlO1xuICBwcml2YXRlIHN0YWdlUmVjdCA9IHsgeDogMCwgeTogMCwgdzogODAwLCBoOiA2MDAgfTtcbiAgcHJpdmF0ZSBpc1RpdGxlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblJlYWR5PzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihvblJlYWR5PzogKCkgPT4gdm9pZCkge1xuICAgIHN1cGVyKHsga2V5OiAnU3RvcmVmcm9udFNjZW5lJyB9KTtcbiAgICB0aGlzLm9uUmVhZHkgPSBvblJlYWR5O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiZ19mYXJtJykpIHRoaXMubG9hZC5pbWFnZSgnYmdfZmFybScsICdhc3NldHMvYmdfZmFybS5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiZ19jYWZlJykpIHRoaXMubG9hZC5pbWFnZSgnYmdfY2FmZScsICdhc3NldHMvYmdfY2FmZS5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiZ19haXJwb3J0JykpIHRoaXMubG9hZC5pbWFnZSgnYmdfYWlycG9ydCcsICdhc3NldHMvYmdfYWlycG9ydC5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiZ193YXRlcicpKSB0aGlzLmxvYWQuaW1hZ2UoJ2JnX3dhdGVyJywgJ2Fzc2V0cy9iZ193YXRlci5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcHJpdGVfdHJ1Y2snKSkgdGhpcy5sb2FkLmltYWdlKCdzcHJpdGVfdHJ1Y2snLCAnYXNzZXRzL3Nwcml0ZV90cnVjay5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcHJpdGVfcGF0cm9uJykpIHRoaXMubG9hZC5pbWFnZSgnc3ByaXRlX3BhdHJvbicsICdhc3NldHMvc3ByaXRlX3BhdHJvbi5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcHJpdGVfcGxhbmUnKSkgdGhpcy5sb2FkLmltYWdlKCdzcHJpdGVfcGxhbmUnLCAnYXNzZXRzL3Nwcml0ZV9wbGFuZS5wbmcnKTtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcHJpdGVfZHJvcGxldCcpKSB0aGlzLmxvYWQuaW1hZ2UoJ3Nwcml0ZV9kcm9wbGV0JywgJ2Fzc2V0cy9zcHJpdGVfZHJvcGxldC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmFnZW50cyA9IFtdO1xuICAgIHRoaXMudGFncyA9IFtdO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCB0aGlzLmdldEJnS2V5KHRoaXMuYWN0aXZlTWFya2V0KSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSB3YXJtIG92ZXJsYXkgZm9yIENhZmUgU3VyZ2UgUHJpY2luZ1xuICAgIHRoaXMuc3VyZ2VHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4ZjU5ZTBiLCAwLjE0KVxuICAgICAgLnNldERlcHRoKDIpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBEZWFkd2VpZ2h0IExvc3MgZHJ5LWRpc3RyaWN0IHNoYWRpbmcgZm9yIFdhdGVyIEdyaWQgTW9ub3BvbHlcbiAgICB0aGlzLmR3bE92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMDAsIDEwMCwgMHhmNDNmNWUsIDAuMjgpXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgzKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5kd2xMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVU5TRVJWRURcXG5ERUFEV0VJR0hUIExPU1MnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZTRlNicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTM2LCAxOSwgNTUsIDAuODQpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiA1IH0sXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDQpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLmxheW91dFN0YWdlKCk7XG4gICAgdGhpcy5zZWVkSW5pdGlhbFRyYWZmaWMoKTtcblxuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMubGF5b3V0U3RhZ2UoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJBZ2VudHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeT8uKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VGl0bGVNb2RlKGlzVGl0bGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGUgPSBpc1RpdGxlO1xuICAgIHRoaXMubGF5b3V0U3RhZ2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jVmlzdWFsU3RhdGUoc3RhdGU6IFNjZW5lVmlzdWFsU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBtYXJrZXRDaGFuZ2VkID0gc3RhdGUubWFya2V0ICE9PSB0aGlzLmFjdGl2ZU1hcmtldDtcbiAgICB0aGlzLnZpc3VhbFN0YXRlID0gc3RhdGU7XG4gICAgaWYgKG1hcmtldENoYW5nZWQpIHtcbiAgICAgIHRoaXMuYWN0aXZlTWFya2V0ID0gc3RhdGUubWFya2V0O1xuICAgICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgICB0aGlzLmJnSW1hZ2Uuc2V0VGV4dHVyZSh0aGlzLmdldEJnS2V5KHRoaXMuYWN0aXZlTWFya2V0KSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyQWdlbnRzKCk7XG4gICAgICB0aGlzLnNlZWRJbml0aWFsVHJhZmZpYygpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZU92ZXJsYXlzKCk7XG4gICAgdGhpcy5sYXlvdXRTdGFnZSgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJEYXlDZWxlYnJhdGlvbihsYWJlbDogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLnN0YWdlUmVjdC54ICsgdGhpcy5zdGFnZVJlY3QudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuc3RhZ2VSZWN0LnkgKyB0aGlzLnN0YWdlUmVjdC5oICogMC40NTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUYWcoY3gsIGN5LCBsYWJlbCwgY29sb3JIZXgsIDIwLCAxLjQ1KTtcbiAgICAvLyBTcGF3biBhIHF1aWNrIGJ1cnN0IG9mIDMgZXh0cmEgYWdlbnRzIHRvIHZpc3VhbGl6ZSBkYXkgbG9jay1pbiBhY3Rpdml0eVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduQWdlbnQoMC4xMiArIGkgKiAwLjE4KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgZHRTZWNvbmRzKSk7XG4gICAgdGhpcy5zcGF3blRpbWVyICs9IGR0O1xuXG4gICAgY29uc3Qgc3Bhd25JbnRlcnZhbCA9IHRoaXMuZ2V0U3Bhd25JbnRlcnZhbCgpO1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPj0gc3Bhd25JbnRlcnZhbCAmJiB0aGlzLmFnZW50cy5sZW5ndGggPCAxOCkge1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gMDtcbiAgICAgIHRoaXMuc3Bhd25BZ2VudCgwKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5hZ2VudHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmFnZW50c1tpXTtcbiAgICAgIGEucHJvZ3Jlc3MgKz0gYS5zcGVlZCAqIGR0O1xuICAgICAgaWYgKGEucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLm9uQWdlbnRDb21wbGV0ZShhKTtcbiAgICAgICAgYS5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICBhLnJpbmc/LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5hZ2VudHMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wb3NpdGlvbkFnZW50KGEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnRhZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHRhZyA9IHRoaXMudGFnc1tpXTtcbiAgICAgIHRhZy5saWZlICs9IGR0O1xuICAgICAgdGFnLnRleHQueSArPSB0YWcudnkgKiBkdDtcbiAgICAgIHRhZy50ZXh0LnNldEFscGhhKE1hdGgubWF4KDAsIDEgLSB0YWcubGlmZSAvIHRhZy5tYXhMaWZlKSk7XG4gICAgICBpZiAodGFnLmxpZmUgPj0gdGFnLm1heExpZmUpIHtcbiAgICAgICAgdGFnLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnRhZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIGdldEJnS2V5KG1hcmtldDogTWFya2V0SWQpOiBzdHJpbmcge1xuICAgIHN3aXRjaCAobWFya2V0KSB7XG4gICAgICBjYXNlICdmYXJtJzpcbiAgICAgICAgcmV0dXJuICdiZ19mYXJtJztcbiAgICAgIGNhc2UgJ2NhZmUnOlxuICAgICAgICByZXR1cm4gJ2JnX2NhZmUnO1xuICAgICAgY2FzZSAnYWlybGluZSc6XG4gICAgICAgIHJldHVybiAnYmdfYWlycG9ydCc7XG4gICAgICBjYXNlICd3YXRlcic6XG4gICAgICAgIHJldHVybiAnYmdfd2F0ZXInO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U3RhZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuXG4gICAgaWYgKHRoaXMuaXNUaXRsZSkge1xuICAgICAgdGhpcy5zdGFnZVJlY3QgPSB7IHg6IDAsIHk6IDAsIHcsIGggfTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUmVzZXJ2ZSByaWdodCBzaWRlIGZvciB0aGUgZGFzaGJvYXJkIHBhbmVsIHNvIHRoZSBkaW9yYW1hIGlzIGNlbnRlcmVkIGluIHRoZSBsZWZ0IHZpc2libGUgYXJlYVxuICAgICAgY29uc3QgdG9wSCA9IGggPD0gNTAwID8gNDQgOiA1ODtcbiAgICAgIGNvbnN0IHBhbmVsVyA9IHcgPD0gOTYwID8gTWF0aC5taW4oNDEwLCB3ICogMC41NikgOiBNYXRoLm1pbig0ODAsIHcgKiAwLjQyKTtcbiAgICAgIHRoaXMuc3RhZ2VSZWN0ID0ge1xuICAgICAgICB4OiAwLFxuICAgICAgICB5OiB0b3BILFxuICAgICAgICB3OiBNYXRoLm1heCgyNDAsIHcgLSBwYW5lbFcpLFxuICAgICAgICBoOiBNYXRoLm1heCgyMDAsIGggLSB0b3BIKSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3QgY3ggPSB0aGlzLnN0YWdlUmVjdC54ICsgdGhpcy5zdGFnZVJlY3QudyAqIDAuNTtcbiAgICAgIGNvbnN0IGN5ID0gdGhpcy5zdGFnZVJlY3QueSArIHRoaXMuc3RhZ2VSZWN0LmggKiAwLjU7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICAgIGNvbnN0IHRleFcgPSAyMDQ4O1xuICAgICAgY29uc3QgdGV4SCA9IDEwMjQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHRoaXMuc3RhZ2VSZWN0LncgLyB0ZXhXLCB0aGlzLnN0YWdlUmVjdC5oIC8gdGV4SCk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlT3ZlcmxheXMoKTtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hZ2VudHMpIHtcbiAgICAgIHRoaXMucG9zaXRpb25BZ2VudChhKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU92ZXJsYXlzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kd2xPdmVybGF5IHx8ICF0aGlzLmR3bExhYmVsIHx8ICF0aGlzLnN1cmdlR2xvdykgcmV0dXJuO1xuXG4gICAgY29uc3QgeyB4LCB5LCB3LCBoIH0gPSB0aGlzLnN0YWdlUmVjdDtcblxuICAgIC8vIENhZmUgc3VyZ2UgbGlnaHRpbmdcbiAgICBpZiAodGhpcy5hY3RpdmVNYXJrZXQgPT09ICdjYWZlJyAmJiB0aGlzLnZpc3VhbFN0YXRlPy5jYWZlLnByaWNlICYmIHRoaXMudmlzdWFsU3RhdGUuY2FmZS5pbnRlcmNlcHQgPj0gMTYpIHtcbiAgICAgIHRoaXMuc3VyZ2VHbG93LnNldFBvc2l0aW9uKHggKyB3ICogMC41LCB5ICsgaCAqIDAuNSkuc2V0U2l6ZSh3LCBoKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1cmdlR2xvdy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyBXYXRlciBncmlkIERlYWR3ZWlnaHQgTG9zcyBkcnktY2l0eSBvdmVybGF5XG4gICAgaWYgKHRoaXMuYWN0aXZlTWFya2V0ID09PSAnd2F0ZXInICYmIHRoaXMudmlzdWFsU3RhdGUpIHtcbiAgICAgIGNvbnN0IGNvdiA9IHRoaXMudmlzdWFsU3RhdGUud2F0ZXIuY292ZXJhZ2VSYXRpbztcbiAgICAgIGNvbnN0IHVuc2VydmVkRnJhYyA9IE1hdGgubWF4KDAsIDEgLSBjb3YpO1xuICAgICAgaWYgKHVuc2VydmVkRnJhYyA+IDAuMDQpIHtcbiAgICAgICAgY29uc3QgZHJ5VyA9IE1hdGgubWF4KDU2LCB3ICogMC41MiAqIHVuc2VydmVkRnJhYyk7XG4gICAgICAgIHRoaXMuZHdsT3ZlcmxheVxuICAgICAgICAgIC5zZXRQb3NpdGlvbih4ICsgdywgeSArIGggKiAwLjUpXG4gICAgICAgICAgLnNldFNpemUoZHJ5VywgaClcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgdGhpcy5kd2xMYWJlbFxuICAgICAgICAgIC5zZXRQb3NpdGlvbih4ICsgdyAtIGRyeVcgKiAwLjUsIHkgKyBoICogMC41MilcbiAgICAgICAgICAuc2V0VmlzaWJsZShkcnlXID4gNzgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5kd2xPdmVybGF5LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB0aGlzLmR3bExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmR3bE92ZXJsYXkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmR3bExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBZ2VudHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBhIG9mIHRoaXMuYWdlbnRzKSB7XG4gICAgICBhLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBhLnJpbmc/LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5hZ2VudHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50YWdzKSB7XG4gICAgICB0LnRleHQuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnRhZ3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZEluaXRpYWxUcmFmZmljKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduQWdlbnQoMC4xICsgaSAqIDAuMTQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3Bhd25JbnRlcnZhbCgpOiBudW1iZXIge1xuICAgIGlmICghdGhpcy52aXN1YWxTdGF0ZSkgcmV0dXJuIDAuOTtcbiAgICBzd2l0Y2ggKHRoaXMuYWN0aXZlTWFya2V0KSB7XG4gICAgICBjYXNlICdmYXJtJzoge1xuICAgICAgICBjb25zdCBxID0gdGhpcy52aXN1YWxTdGF0ZS5mYXJtLnF0eTtcbiAgICAgICAgcmV0dXJuIE1hdGgubWF4KDAuNDUsIDEuMzUgLSAocSAvIDgwKSAqIDAuNzUpO1xuICAgICAgfVxuICAgICAgY2FzZSAnY2FmZSc6IHtcbiAgICAgICAgY29uc3QgcSA9IHRoaXMudmlzdWFsU3RhdGUuY2FmZS5xdHk7XG4gICAgICAgIHJldHVybiBNYXRoLm1heCgwLjQyLCAxLjMgLSAocSAvIDkwKSAqIDAuNzUpO1xuICAgICAgfVxuICAgICAgY2FzZSAnYWlybGluZSc6XG4gICAgICAgIHJldHVybiAwLjg1O1xuICAgICAgY2FzZSAnd2F0ZXInOiB7XG4gICAgICAgIGNvbnN0IGNvdiA9IHRoaXMudmlzdWFsU3RhdGUud2F0ZXIuY292ZXJhZ2VSYXRpbztcbiAgICAgICAgcmV0dXJuIE1hdGgubWF4KDAuMjgsIDEuMDUgLSBjb3YgKiAwLjY1KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQWdlbnQoaW5pdGlhbFByb2dyZXNzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsYW5lID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMyk7XG4gICAgaWYgKHRoaXMuYWN0aXZlTWFya2V0ID09PSAnZmFybScpIHtcbiAgICAgIGNvbnN0IHplcm8gPSB0aGlzLnZpc3VhbFN0YXRlPy5mYXJtLnplcm9TYWxlcyA/PyBmYWxzZTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzcHJpdGVfdHJ1Y2snKS5zZXREZXB0aCg1KS5zZXRTY2FsZSgwLjI2KTtcbiAgICAgIGNvbnN0IGFnZW50OiBUcmFmZmljQWdlbnQgPSB7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAga2luZDogJ3RydWNrJyxcbiAgICAgICAgcHJvZ3Jlc3M6IGluaXRpYWxQcm9ncmVzcyxcbiAgICAgICAgc3BlZWQ6IDAuMTYgKyBNYXRoLnJhbmRvbSgpICogMC4wNSxcbiAgICAgICAgbGFuZSxcbiAgICAgICAgdmFyaWFudDogemVybyA/ICdyaXZhbCcgOiAncGxheWVyJyxcbiAgICAgICAgdHVybnNJbjogIXplcm8sXG4gICAgICB9O1xuICAgICAgdGhpcy5hZ2VudHMucHVzaChhZ2VudCk7XG4gICAgICB0aGlzLnBvc2l0aW9uQWdlbnQoYWdlbnQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVNYXJrZXQgPT09ICdjYWZlJykge1xuICAgICAgY29uc3QgY2FmZSA9IHRoaXMudmlzdWFsU3RhdGU/LmNhZmU7XG4gICAgICBjb25zdCB0b3RhbCA9IE1hdGgubWF4KDEsIChjYWZlPy5sb3lhbFF0eSA/PyAxNSkgKyAoY2FmZT8uY2FzdWFsUXR5ID8/IDIwKSk7XG4gICAgICBjb25zdCBsb3lhbFByb2IgPSAoY2FmZT8ubG95YWxRdHkgPz8gMTUpIC8gKHRvdGFsICsgMTIpO1xuICAgICAgY29uc3QgaXNMb3lhbCA9IE1hdGgucmFuZG9tKCkgPCBNYXRoLm1heCgwLjI1LCBsb3lhbFByb2IpO1xuICAgICAgY29uc3QgdHVybnNJbiA9IGlzTG95YWxcbiAgICAgICAgPyAoY2FmZT8ubG95YWxRdHkgPz8gMTUpID4gMlxuICAgICAgICA6IE1hdGgucmFuZG9tKCkgPCBNYXRoLm1pbigwLjkyLCAoY2FmZT8uY2FzdWFsUXR5ID8/IDIwKSAvIDQ1KTtcblxuICAgICAgY29uc3QgcmluZ0NvbG9yID0gaXNMb3lhbCA/IDB4ZjU5ZTBiIDogMHgzOGJkZjg7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDE1LCByaW5nQ29sb3IsIDAuMjgpLnNldFN0cm9rZVN0eWxlKDIsIHJpbmdDb2xvciwgMC45KS5zZXREZXB0aCg0KTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzcHJpdGVfcGF0cm9uJykuc2V0RGVwdGgoNSkuc2V0U2NhbGUoMC4xNSk7XG4gICAgICBjb25zdCBhZ2VudDogVHJhZmZpY0FnZW50ID0ge1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHJpbmcsXG4gICAgICAgIGtpbmQ6ICdwYXRyb24nLFxuICAgICAgICBwcm9ncmVzczogaW5pdGlhbFByb2dyZXNzLFxuICAgICAgICBzcGVlZDogMC4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjA2LFxuICAgICAgICBsYW5lLFxuICAgICAgICB2YXJpYW50OiBpc0xveWFsID8gJ2xveWFsJyA6ICdjYXN1YWwnLFxuICAgICAgICB0dXJuc0luLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYWdlbnRzLnB1c2goYWdlbnQpO1xuICAgICAgdGhpcy5wb3NpdGlvbkFnZW50KGFnZW50KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlTWFya2V0ID09PSAnYWlybGluZScpIHtcbiAgICAgIGNvbnN0IHNoYXJlID0gdGhpcy52aXN1YWxTdGF0ZT8uYWlybGluZS5wbGF5ZXJTaGFyZSA/PyAwLjU7XG4gICAgICBjb25zdCBpc1BsYXllciA9IE1hdGgucmFuZG9tKCkgPCBzaGFyZTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzcHJpdGVfcGxhbmUnKS5zZXREZXB0aCg1KS5zZXRTY2FsZSgwLjIyKTtcbiAgICAgIGlmICghaXNQbGF5ZXIpIHtcbiAgICAgICAgc3ByaXRlLnNldFRpbnQoMHhmZjkyNzApO1xuICAgICAgfVxuICAgICAgY29uc3QgYWdlbnQ6IFRyYWZmaWNBZ2VudCA9IHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBraW5kOiAncGxhbmUnLFxuICAgICAgICBwcm9ncmVzczogaW5pdGlhbFByb2dyZXNzLFxuICAgICAgICBzcGVlZDogMC4yICsgTWF0aC5yYW5kb20oKSAqIDAuMDYsXG4gICAgICAgIGxhbmUsXG4gICAgICAgIHZhcmlhbnQ6IGlzUGxheWVyID8gJ3BsYXllcicgOiAncml2YWwnLFxuICAgICAgICB0dXJuc0luOiB0cnVlLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYWdlbnRzLnB1c2goYWdlbnQpO1xuICAgICAgdGhpcy5wb3NpdGlvbkFnZW50KGFnZW50KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3Nwcml0ZV9kcm9wbGV0Jykuc2V0RGVwdGgoNSkuc2V0U2NhbGUoMC4xMyk7XG4gICAgICBjb25zdCBhZ2VudDogVHJhZmZpY0FnZW50ID0ge1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGtpbmQ6ICdkcm9wbGV0JyxcbiAgICAgICAgcHJvZ3Jlc3M6IGluaXRpYWxQcm9ncmVzcyxcbiAgICAgICAgc3BlZWQ6IDAuMjQgKyBNYXRoLnJhbmRvbSgpICogMC4wNixcbiAgICAgICAgbGFuZSxcbiAgICAgICAgdmFyaWFudDogJ3BsYXllcicsXG4gICAgICAgIHR1cm5zSW46IHRydWUsXG4gICAgICB9O1xuICAgICAgdGhpcy5hZ2VudHMucHVzaChhZ2VudCk7XG4gICAgICB0aGlzLnBvc2l0aW9uQWdlbnQoYWdlbnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25BZ2VudChhOiBUcmFmZmljQWdlbnQpOiB2b2lkIHtcbiAgICBjb25zdCB7IHgsIHksIHcsIGggfSA9IHRoaXMuc3RhZ2VSZWN0O1xuICAgIGNvbnN0IHAgPSBhLnByb2dyZXNzO1xuICAgIGNvbnN0IGJhc2VTY2FsZSA9IE1hdGgubWF4KDAuNjgsIE1hdGgubWluKDEuMTUsIHcgLyA3NjApKTtcblxuICAgIGlmIChhLmtpbmQgPT09ICd0cnVjaycpIHtcbiAgICAgIGEuc3ByaXRlLnNldFNjYWxlKDAuMjYgKiBiYXNlU2NhbGUpO1xuICAgICAgY29uc3Qgcm9hZFkgPSB5ICsgaCAqIDAuNTtcbiAgICAgIGlmIChhLnR1cm5zSW4pIHtcbiAgICAgICAgLy8gRHJpdmUgYWxvbmcgcm9hZCB0aGVuIHR1cm4gVVAgdG93YXJkIHBsYXllciBiYXJuIGF0ICgwLjY0LCAwLjI4KVxuICAgICAgICBpZiAocCA8IDAuNTIpIHtcbiAgICAgICAgICBjb25zdCB0ID0gcCAvIDAuNTI7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oeCArIHcgKiAoMC4wNCArIHQgKiAwLjU0KSwgcm9hZFkpO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFJvdGF0aW9uKDApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHQgPSAocCAtIDAuNTIpIC8gMC40ODtcbiAgICAgICAgICBhLnNwcml0ZS5zZXRQb3NpdGlvbih4ICsgdyAqICgwLjU4ICsgdCAqIDAuMDYpLCByb2FkWSAtIHQgKiBoICogMC4yMik7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0Um90YXRpb24oLTAuNDIpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQcmljZSB0b28gaGlnaCEgU3dlcnZlIERPV04gdG8gcml2YWwgc3RhbGxzIGF0IGJvdHRvbS1yaWdodFxuICAgICAgICBpZiAocCA8IDAuNDQpIHtcbiAgICAgICAgICBjb25zdCB0ID0gcCAvIDAuNDQ7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oeCArIHcgKiAoMC4wNCArIHQgKiAwLjQ0KSwgcm9hZFkpO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFJvdGF0aW9uKDApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHQgPSAocCAtIDAuNDQpIC8gMC41NjtcbiAgICAgICAgICBjb25zdCB0YXJnZXRYID0gYS5sYW5lICUgMiA9PT0gMCA/IDAuNTYgOiAwLjgyO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFBvc2l0aW9uKHggKyB3ICogKDAuNDggKyB0ICogKHRhcmdldFggLSAwLjQ4KSksIHJvYWRZICsgdCAqIGggKiAwLjMwKTtcbiAgICAgICAgICBhLnNwcml0ZS5zZXRSb3RhdGlvbigwLjQ1KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYS5raW5kID09PSAncGF0cm9uJykge1xuICAgICAgYS5zcHJpdGUuc2V0U2NhbGUoMC4xNSAqIGJhc2VTY2FsZSk7XG4gICAgICBjb25zdCB3YWxrWSA9IHkgKyBoICogKDAuODMgKyAoYS5sYW5lIC0gMSkgKiAwLjAzKTtcbiAgICAgIGlmIChhLnR1cm5zSW4pIHtcbiAgICAgICAgaWYgKHAgPCAwLjQ1KSB7XG4gICAgICAgICAgY29uc3QgdCA9IHAgLyAwLjQ1O1xuICAgICAgICAgIGEuc3ByaXRlLnNldFBvc2l0aW9uKHggKyB3ICogKDAuMDUgKyB0ICogMC40NSksIHdhbGtZKTtcbiAgICAgICAgICBhLnNwcml0ZS5zZXRGbGlwWChmYWxzZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgdCA9IChwIC0gMC40NSkgLyAwLjU1O1xuICAgICAgICAgIGNvbnN0IHNlYXRPZmZzZXQgPSAoYS5sYW5lIC0gMSkgKiAwLjEyO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFBvc2l0aW9uKHggKyB3ICogKDAuNSArIHQgKiBzZWF0T2Zmc2V0KSwgd2Fsa1kgLSB0ICogaCAqIDAuNDIpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBXYWxrIHN0cmFpZ2h0IHBhc3QgdGhlIGNhZmVcbiAgICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oeCArIHcgKiAoMC4wNCArIHAgKiAwLjkyKSwgd2Fsa1kpO1xuICAgICAgICBhLnNwcml0ZS5zZXRGbGlwWChmYWxzZSk7XG4gICAgICB9XG4gICAgICBhLnJpbmc/LnNldFBvc2l0aW9uKGEuc3ByaXRlLngsIGEuc3ByaXRlLnkgKyA0KS5zZXRTY2FsZShiYXNlU2NhbGUpO1xuICAgIH0gZWxzZSBpZiAoYS5raW5kID09PSAncGxhbmUnKSB7XG4gICAgICBhLnNwcml0ZS5zZXRTY2FsZSgwLjIyICogYmFzZVNjYWxlKTtcbiAgICAgIGlmIChhLnZhcmlhbnQgPT09ICdwbGF5ZXInKSB7XG4gICAgICAgIC8vIFRheGkgb3V0IGZyb20gbGVmdCB0ZWFsIHRlcm1pbmFsICgwLjE0KSB0byBsZWZ0IHJ1bndheSAoMC40MCkgdGhlbiBmbHkgdXB3YXJkXG4gICAgICAgIGlmIChwIDwgMC4zOCkge1xuICAgICAgICAgIGNvbnN0IHQgPSBwIC8gMC4zODtcbiAgICAgICAgICBjb25zdCBnYXRlWSA9IHkgKyBoICogKDAuMzQgKyBhLmxhbmUgKiAwLjE2KTtcbiAgICAgICAgICBhLnNwcml0ZS5zZXRQb3NpdGlvbih4ICsgdyAqICgwLjE0ICsgdCAqIDAuMjUpLCBnYXRlWSk7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0Um90YXRpb24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgdCA9IChwIC0gMC4zOCkgLyAwLjYyO1xuICAgICAgICAgIGNvbnN0IHN0YXJ0WSA9IHkgKyBoICogKDAuMzQgKyBhLmxhbmUgKiAwLjE2KTtcbiAgICAgICAgICBhLnNwcml0ZS5zZXRQb3NpdGlvbih4ICsgdyAqIDAuMzksIHN0YXJ0WSAtIHQgKiBoICogMC45NSk7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0Um90YXRpb24oLU1hdGguUEkgLyAyKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gVGF4aSBvdXQgZnJvbSByaWdodCBjb3JhbCB0ZXJtaW5hbCAoMC44NikgdG8gcmlnaHQgcnVud2F5ICgwLjYwKSB0aGVuIGZseSBkb3dud2FyZFxuICAgICAgICBpZiAocCA8IDAuMzgpIHtcbiAgICAgICAgICBjb25zdCB0ID0gcCAvIDAuMzg7XG4gICAgICAgICAgY29uc3QgZ2F0ZVkgPSB5ICsgaCAqICgwLjMyICsgYS5sYW5lICogMC4xNik7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oeCArIHcgKiAoMC44NiAtIHQgKiAwLjI1KSwgZ2F0ZVkpO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFJvdGF0aW9uKE1hdGguUEkpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHQgPSAocCAtIDAuMzgpIC8gMC42MjtcbiAgICAgICAgICBjb25zdCBzdGFydFkgPSB5ICsgaCAqICgwLjMyICsgYS5sYW5lICogMC4xNik7XG4gICAgICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oeCArIHcgKiAwLjYxLCBzdGFydFkgKyB0ICogaCAqIDAuOTUpO1xuICAgICAgICAgIGEuc3ByaXRlLnNldFJvdGF0aW9uKE1hdGguUEkgLyAyKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYS5raW5kID09PSAnZHJvcGxldCcpIHtcbiAgICAgIGEuc3ByaXRlLnNldFNjYWxlKDAuMTMgKiBiYXNlU2NhbGUpO1xuICAgICAgY29uc3QgY292ID0gdGhpcy52aXN1YWxTdGF0ZT8ud2F0ZXIuY292ZXJhZ2VSYXRpbyA/PyAwLjY7XG4gICAgICBjb25zdCBtYXhSZWFjaFggPSAwLjQ0ICsgY292ICogMC41MDtcbiAgICAgIGNvbnN0IHBpcGVZID0geSArIGggKiAwLjUyO1xuICAgICAgaWYgKHAgPCAwLjUpIHtcbiAgICAgICAgY29uc3QgdCA9IHAgLyAwLjU7XG4gICAgICAgIGEuc3ByaXRlLnNldFBvc2l0aW9uKHggKyB3ICogKDAuMjggKyB0ICogKG1heFJlYWNoWCAtIDAuMjgpKSwgcGlwZVkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdCA9IChwIC0gMC41KSAvIDAuNTtcbiAgICAgICAgY29uc3QgYnJhbmNoRGlyID0gYS5sYW5lID09PSAwID8gLTEgOiBhLmxhbmUgPT09IDEgPyAxIDogMDtcbiAgICAgICAgY29uc3QgcHggPSB4ICsgdyAqICgwLjUwICsgKG1heFJlYWNoWCAtIDAuNTApICogKDAuMyArIGEubGFuZSAqIDAuMykpO1xuICAgICAgICBhLnNwcml0ZS5zZXRQb3NpdGlvbihweCwgcGlwZVkgKyBicmFuY2hEaXIgKiB0ICogaCAqIDAuMzQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25BZ2VudENvbXBsZXRlKGE6IFRyYWZmaWNBZ2VudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmlzVGl0bGUpIHJldHVybjtcbiAgICBpZiAoYS5raW5kID09PSAndHJ1Y2snKSB7XG4gICAgICBpZiAoYS50dXJuc0luKSB7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhhLnNwcml0ZS54LCBhLnNwcml0ZS55IC0gMTIsICcrJCcsICcjMzRkMzk5JywgMTQsIDAuOCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUYWcoYS5zcHJpdGUueCwgYS5zcHJpdGUueSAtIDEyLCAnUklWQUwhJywgJyNmYjcxODUnLCAxMywgMC44NSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhLmtpbmQgPT09ICdwYXRyb24nICYmIGEudHVybnNJbikge1xuICAgICAgY29uc3QgY29sID0gYS52YXJpYW50ID09PSAnbG95YWwnID8gJyNmYmJmMjQnIDogJyMzOGJkZjgnO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGFnKGEuc3ByaXRlLngsIGEuc3ByaXRlLnkgLSAxMCwgYS52YXJpYW50ID09PSAnbG95YWwnID8gJ0xPWUFMICskJyA6ICcrJCcsIGNvbCwgMTIsIDAuNzUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RhZyhcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIG1zZzogc3RyaW5nLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgZm9udFNpemU6IG51bWJlcixcbiAgICBtYXhMaWZlOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBtc2csIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke2ZvbnRTaXplfXB4YCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwZjE3MmEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy50YWdzLnB1c2goeyB0ZXh0LCBsaWZlOiAwLCBtYXhMaWZlLCB2eTogLTM0IH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQWlybGluZUNlbGwsXG4gIEFpcmxpbmVNZXRyaWNzLFxuICBBaXJsaW5lU3RhdGUsXG4gIENhZmVNZXRyaWNzLFxuICBDYWZlU3RhdGUsXG4gIEZhcm1NZXRyaWNzLFxuICBGYXJtU3RhdGUsXG4gIFdhdGVyTWV0cmljcyxcbiAgV2F0ZXJTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbi8vIDEuIFdIRUFUIEZBUk0gXHUyMDE0IFBFUkZFQ1QgQ09NUEVUSVRJT05cbmV4cG9ydCBjb25zdCBGQVJNX01BUktFVF9QUklDRSA9IDguMDtcbmV4cG9ydCBjb25zdCBGQVJNX01BWF9RVFkgPSA4MDtcblxuZXhwb3J0IGZ1bmN0aW9uIGZhcm1UQyhxOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gMTAwICsgMiAqIHEgKyAwLjA2ICogcSAqIHE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmYXJtTUMocTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIDIgKyAwLjEyICogcTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZhcm1BVEMocTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIHEgPD0gMCA/IDEwMCA6IGZhcm1UQyhxKSAvIHE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjYWxjRmFybU1ldHJpY3Moc3RhdGU6IEZhcm1TdGF0ZSk6IEZhcm1NZXRyaWNzIHtcbiAgY29uc3QgeyBwcmljZSwgcXR5IH0gPSBzdGF0ZTtcbiAgY29uc3QgemVyb1NhbGVzID0gcHJpY2UgPiBGQVJNX01BUktFVF9QUklDRSArIDAuMDAxO1xuICBjb25zdCBzYWxlc1F0eSA9IHplcm9TYWxlcyA/IDAgOiBxdHk7XG4gIGNvbnN0IG1yID0gemVyb1NhbGVzID8gMCA6IHByaWNlO1xuICBjb25zdCBtYyA9IGZhcm1NQyhxdHkpO1xuICBjb25zdCBhdGMgPSBmYXJtQVRDKHF0eSk7XG4gIGNvbnN0IHJldmVudWUgPSBzYWxlc1F0eSAqIHByaWNlO1xuICBjb25zdCBjb3N0ID0gZmFybVRDKHF0eSk7XG4gIGNvbnN0IHByb2ZpdCA9IHJldmVudWUgLSBjb3N0O1xuICBjb25zdCBvcHRRdHkgPSA1MDsgLy8gMiArIDAuMTIqNTAgPSA4XG4gIGNvbnN0IG9wdFByb2ZpdCA9IG9wdFF0eSAqIEZBUk1fTUFSS0VUX1BSSUNFIC0gZmFybVRDKG9wdFF0eSk7IC8vIDQwMCAtIDM1MCA9IDUwXG4gIGNvbnN0IGlzT3B0aW1hbCA9ICF6ZXJvU2FsZXMgJiYgTWF0aC5hYnMocHJpY2UgLSBGQVJNX01BUktFVF9QUklDRSkgPCAwLjA1ICYmIE1hdGguYWJzKHF0eSAtIG9wdFF0eSkgPD0gMztcblxuICBsZXQgaW5zaWdodCA9ICcnO1xuICBsZXQgdHJhZmZpY1N0YXR1cyA9ICcnO1xuICBsZXQgdG9uZTogJ25ldXRyYWwnIHwgJ29wdGltYWwnIHwgJ2FsZXJ0JyA9ICduZXV0cmFsJztcblxuICBpZiAoemVyb1NhbGVzKSB7XG4gICAgdG9uZSA9ICdhbGVydCc7XG4gICAgaW5zaWdodCA9IGBQcmljZSAoJCR7cHJpY2UudG9GaXhlZCgyKX0pIGV4Y2VlZHMgdGhlICQke0ZBUk1fTUFSS0VUX1BSSUNFLnRvRml4ZWQoMil9IG1hcmtldCBwcmljZSEgSW4gUGVyZmVjdCBDb21wZXRpdGlvbiwgYnV5ZXJzIGltbWVkaWF0ZWx5IHN3aXRjaCB0byBpZGVudGljYWwgcml2YWxzIFx1MjAxNCB5b3VyIHNhbGVzIGRyb3AgdG8gWkVSTy5gO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgUFJJQ0UgVE9PIEhJR0ggKCQke3ByaWNlLnRvRml4ZWQoMil9ID4gJDguMDApIFx1MjAxNCBCdXllcnMgc3dlcnZpbmcgdG8gcml2YWwgc3RhbGxzICgkMCBzYWxlcyEpYDtcbiAgfSBlbHNlIGlmIChwcmljZSA8IEZBUk1fTUFSS0VUX1BSSUNFIC0gMC4wNSkge1xuICAgIHRvbmUgPSAnbmV1dHJhbCc7XG4gICAgaW5zaWdodCA9IGBZb3UgYXJlIHVuZGVycHJpY2luZyBiZWxvdyBtYXJrZXQgZXF1aWxpYnJpdW0gKCQke0ZBUk1fTUFSS0VUX1BSSUNFLnRvRml4ZWQoMil9KS4gQXMgYSBwcmljZS10YWtlciwgeW91IGNhbiBzZWxsIGV2ZXJ5IGJ1c2hlbCBhdCAkOC4wMCB3aXRob3V0IGxvc2luZyBidXllcnMuYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYFNlbGxpbmcgJHtzYWxlc1F0eX0gYnUgYXQgZGlzY291bnQgJCR7cHJpY2UudG9GaXhlZCgyKX0gXHUyMDE0IGxlYXZpbmcgcHJvZml0IG9uIHRoZSB0YWJsZS5gO1xuICB9IGVsc2UgaWYgKGlzT3B0aW1hbCkge1xuICAgIHRvbmUgPSAnb3B0aW1hbCc7XG4gICAgaW5zaWdodCA9IGBFcXVpbGlicml1bSBsb2NrZWQhIEF0IFAgPSAkOC4wMCBhbmQgUSA9ICR7cXR5fSBidSwgTVIgKCQke21yLnRvRml4ZWQoMil9KSBcdTIyNDggTUMgKCQke21jLnRvRml4ZWQoMil9KSwgbWF4aW1pemluZyBkYWlseSBwcm9maXQgYXQgJCR7cHJvZml0LnRvRml4ZWQoMCl9LmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBPUFRJTUFMIEZMT1cgXHUyMDE0ICR7c2FsZXNRdHl9IGJ1c2hlbHMgc29sZCBhdCAkOC4wMCBlcXVpbGlicml1bSFgO1xuICB9IGVsc2UgaWYgKG1yID4gbWMpIHtcbiAgICBpbnNpZ2h0ID0gYE1SICgkJHttci50b0ZpeGVkKDIpfSkgPiBNQyAoJCR7bWMudG9GaXhlZCgyKX0pOiBFYWNoIGV4dHJhIGJ1c2hlbCBhZGRzIG1vcmUgcmV2ZW51ZSB0aGFuIGNvc3QuIEluY3JlYXNlIE91dHB1dCB0b3dhcmQgUSA9ICR7b3B0UXR5fSBidS5gO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgU3RlYWR5IGJ1eWVycyAoJHtzYWxlc1F0eX0gYnUvZGF5KSBcdTIwMTQgcm9vbSB0byBleHBhbmQgb3V0cHV0IGZvciBoaWdoZXIgcHJvZml0LmA7XG4gIH0gZWxzZSB7XG4gICAgaW5zaWdodCA9IGBNQyAoJCR7bWMudG9GaXhlZCgyKX0pID4gTVIgKCQke21yLnRvRml4ZWQoMil9KTogT3ZlcnByb2R1Y2luZyEgRXh0cmEgYnVzaGVscyBjb3N0IG1vcmUgdGhhbiAkOC4wMCB0byBoYXJ2ZXN0LiBSZWR1Y2UgT3V0cHV0IHRvd2FyZCBRID0gJHtvcHRRdHl9IGJ1LmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBPdmVycHJvZHVjaW5nICgke3NhbGVzUXR5fSBidS9kYXkpIFx1MjAxNCByaXNpbmcgaGFydmVzdCBjb3N0cyBlYXRpbmcgaW50byBtYXJnaW4uYDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgbWFya2V0UHJpY2U6IEZBUk1fTUFSS0VUX1BSSUNFLFxuICAgIHByaWNlLFxuICAgIHF0eSxcbiAgICBzYWxlc1F0eSxcbiAgICB6ZXJvU2FsZXMsXG4gICAgbXIsXG4gICAgbWMsXG4gICAgYXRjLFxuICAgIHJldmVudWUsXG4gICAgY29zdCxcbiAgICBwcm9maXQsXG4gICAgb3B0UXR5LFxuICAgIG9wdFByb2ZpdCxcbiAgICBpc09wdGltYWwsXG4gICAgaW5zaWdodCxcbiAgICB0cmFmZmljU3RhdHVzLFxuICAgIHRvbmUsXG4gIH07XG59XG5cbi8vIDIuIE5FSUdIQk9SSE9PRCBDQUZFIFx1MjAxNCBNT05PUE9MSVNUSUMgQ09NUEVUSVRJT05cbmV4cG9ydCBmdW5jdGlvbiBjYWZlSW50ZXJjZXB0KGJyYW5kVXBncmFkZTogYm9vbGVhbiwgc3VyZ2VQcmljaW5nOiBib29sZWFuKTogbnVtYmVyIHtcbiAgcmV0dXJuIDE0ICsgKGJyYW5kVXBncmFkZSA/IDMgOiAwKSArIChzdXJnZVByaWNpbmcgPyAyIDogMCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjYWZlRkMoYnJhbmRVcGdyYWRlOiBib29sZWFuKTogbnVtYmVyIHtcbiAgcmV0dXJuIGJyYW5kVXBncmFkZSA/IDEyMCA6IDgwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2FmZVRDKHE6IG51bWJlciwgYnJhbmRVcGdyYWRlOiBib29sZWFuKTogbnVtYmVyIHtcbiAgcmV0dXJuIGNhZmVGQyhicmFuZFVwZ3JhZGUpICsgMiAqIHEgKyAwLjA1ICogcSAqIHE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjYWZlTUMocTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIDIgKyAwLjEgKiBxO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2FmZUFUQyhxOiBudW1iZXIsIGJyYW5kVXBncmFkZTogYm9vbGVhbik6IG51bWJlciB7XG4gIHJldHVybiBxIDw9IDAgPyBjYWZlRkMoYnJhbmRVcGdyYWRlKSA6IGNhZmVUQyhxLCBicmFuZFVwZ3JhZGUpIC8gcTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNhbGNDYWZlTWV0cmljcyhzdGF0ZTogQ2FmZVN0YXRlKTogQ2FmZU1ldHJpY3Mge1xuICBjb25zdCB7IHByaWNlLCBicmFuZFVwZ3JhZGUsIHN1cmdlUHJpY2luZyB9ID0gc3RhdGU7XG4gIGNvbnN0IGEgPSBjYWZlSW50ZXJjZXB0KGJyYW5kVXBncmFkZSwgc3VyZ2VQcmljaW5nKTtcbiAgLy8gRGVtYW5kOiBQID0gYSAtIDAuMTAqUSAgPT4gUSA9IGNsYW1wKChhIC0gUCkvMC4xMCwgMCwgMTAwKVxuICBjb25zdCByYXdRdHkgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKChhIC0gcHJpY2UpIC8gMC4xKSk7XG4gIGNvbnN0IHF0eSA9IE1hdGgubWluKDEwMCwgcmF3UXR5KTtcblxuICAvLyBTcGxpdCBpbnRvIGxveWFsIGNvcmUgcGF0cm9ucyAoc3RheSBldmVuIGF0IGhpZ2hlciBwcmljZXMpIHZzIGNhc3VhbCB3YWxrLWlucyAocHJpY2Utc2Vuc2l0aXZlKVxuICBjb25zdCBtYXhMb3lhbCA9IGJyYW5kVXBncmFkZSA/IDM0IDogMjA7XG4gIGNvbnN0IGxveWFsUmV0ZW50aW9uID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGEgLSBwcmljZSkgLyAoYSAtIDUuNSkpKTtcbiAgY29uc3QgbG95YWxRdHkgPSBNYXRoLm1pbihxdHksIE1hdGgucm91bmQobWF4TG95YWwgKiBNYXRoLnBvdyhsb3lhbFJldGVudGlvbiwgMC41NSkpKTtcbiAgY29uc3QgY2FzdWFsUXR5ID0gTWF0aC5tYXgoMCwgcXR5IC0gbG95YWxRdHkpO1xuXG4gIGNvbnN0IG1yID0gYSAtIDAuMiAqIHF0eTtcbiAgY29uc3QgbWMgPSBjYWZlTUMocXR5KTtcbiAgY29uc3QgYXRjID0gY2FmZUFUQyhxdHksIGJyYW5kVXBncmFkZSk7XG4gIGNvbnN0IHJldmVudWUgPSBwcmljZSAqIHF0eTtcbiAgY29uc3QgY29zdCA9IGNhZmVUQyhxdHksIGJyYW5kVXBncmFkZSk7XG4gIGNvbnN0IHByb2ZpdCA9IHJldmVudWUgLSBjb3N0O1xuXG4gIC8vIE9wdGltYWwgTVIgPSBNQyA9PiBhIC0gMC4yMCpRID0gMiArIDAuMTAqUSA9PiBRKiA9IChhIC0gMikgLyAwLjMwXG4gIGNvbnN0IG9wdFF0eSA9IE1hdGgucm91bmQoKGEgLSAyKSAvIDAuMyk7XG4gIGNvbnN0IG9wdFByaWNlID0gTnVtYmVyKChhIC0gMC4xICogb3B0UXR5KS50b0ZpeGVkKDIpKTtcbiAgY29uc3Qgb3B0UHJvZml0ID0gb3B0UHJpY2UgKiBvcHRRdHkgLSBjYWZlVEMob3B0UXR5LCBicmFuZFVwZ3JhZGUpO1xuXG4gIGNvbnN0IGlzT3B0aW1hbCA9IHF0eSA+IDAgJiYgTWF0aC5hYnMocHJpY2UgLSBvcHRQcmljZSkgPD0gMC42ICYmIHByb2ZpdCA+IDA7XG5cbiAgbGV0IGluc2lnaHQgPSAnJztcbiAgbGV0IHRyYWZmaWNTdGF0dXMgPSAnJztcbiAgbGV0IHRvbmU6ICduZXV0cmFsJyB8ICdvcHRpbWFsJyB8ICdhbGVydCcgPSAnbmV1dHJhbCc7XG5cbiAgaWYgKHF0eSA8PSAyKSB7XG4gICAgdG9uZSA9ICdhbGVydCc7XG4gICAgaW5zaWdodCA9IGBBdCAkJHtwcmljZS50b0ZpeGVkKDIpfS9jdXAsIGV2ZW4geW91ciBsb3lhbCByZWd1bGFycyBzdGF5IGF3YXkhIExvd2VyIHByaWNlIHRvIGJyaW5nIGJhY2sgZGlmZmVyZW50aWF0ZWQgZGVtYW5kLmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBFbXB0eSBwYXRpbyBcdTIwMTQgcHJpY2UgdG9vIGhpZ2ggZm9yIGJvdGggY2FzdWFsIGFuZCBsb3lhbCBwYXRyb25zLmA7XG4gIH0gZWxzZSBpZiAoaXNPcHRpbWFsKSB7XG4gICAgdG9uZSA9ICdvcHRpbWFsJztcbiAgICBpbnNpZ2h0ID0gYFN3ZWV0IHNwb3QhIEF0ICQke3ByaWNlLnRvRml4ZWQoMil9L2N1cCAoJHtxdHl9IGN1cHMpLCBNUiAoJCR7bXIudG9GaXhlZCgyKX0pIFx1MjI0OCBNQyAoJCR7bWMudG9GaXhlZCgyKX0pLiBMb3lhbCBwYXRyb25zIGFuY2hvciBzdHJvbmcgcHJvZml0ICgkJHtwcm9maXQudG9GaXhlZCgwKX0vZGF5KS5gO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgT1BUSU1BTCBNSVggXHUyMDE0ICR7bG95YWxRdHl9IGxveWFsIHJlZ3VsYXJzICsgJHtjYXN1YWxRdHl9IGNhc3VhbCB3YWxrLWlucy5gO1xuICB9IGVsc2UgaWYgKHByaWNlID4gb3B0UHJpY2UgKyAwLjYpIHtcbiAgICBpbnNpZ2h0ID0gYFByaWNlICgkJHtwcmljZS50b0ZpeGVkKDIpfSkgaXMgYWJvdmUgb3B0aW1hbCAoJCR7b3B0UHJpY2UudG9GaXhlZCgyKX0pOiBjYXN1YWwgZm9vdCB0cmFmZmljIHdhbGtlZCBwYXN0LCBsZWF2aW5nIE1SICgkJHttci50b0ZpeGVkKDIpfSkgPiBNQyAoJCR7bWMudG9GaXhlZCgyKX0pLiBMb3dlciBwcmljZSB0byB3aW4gdm9sdW1lLmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBDYXN1YWwgdHJhZmZpYyBwZWVsaW5nIGF3YXkgXHUyMDE0ICR7bG95YWxRdHl9IGxveWFsIHBhdHJvbnMga2VlcGluZyBjYWZcdTAwRTkgYWZsb2F0LmA7XG4gIH0gZWxzZSB7XG4gICAgaW5zaWdodCA9IGBIaWdoIHZvbHVtZSAoJHtxdHl9IGN1cHMpLCBidXQgTVIgKCQke21yLnRvRml4ZWQoMil9KSA8IE1DICgkJHttYy50b0ZpeGVkKDIpfSk6IHlvdSBhcmUgZGlzY291bnRpbmcgdG9vIGFnZ3Jlc3NpdmVseS4gUmFpc2UgcHJpY2UgdG93YXJkICQke29wdFByaWNlLnRvRml4ZWQoMil9IHVzaW5nIHlvdXIgYnJhbmQgcG93ZXIuYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYFBhY2tlZCBwYXRpbyAoJHtsb3lhbFF0eX0gbG95YWwsICR7Y2FzdWFsUXR5fSBjYXN1YWwpIFx1MjAxNCByYWlzZSBwcmljZSB0byBib29zdCBtYXJnaW4hYDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgcHJpY2UsXG4gICAgcXR5LFxuICAgIGxveWFsUXR5LFxuICAgIGNhc3VhbFF0eSxcbiAgICBtcixcbiAgICBtYyxcbiAgICBhdGMsXG4gICAgcmV2ZW51ZSxcbiAgICBjb3N0LFxuICAgIHByb2ZpdCxcbiAgICBpbnRlcmNlcHQ6IGEsXG4gICAgb3B0UXR5LFxuICAgIG9wdFByaWNlLFxuICAgIG9wdFByb2ZpdCxcbiAgICBpc09wdGltYWwsXG4gICAgaW5zaWdodCxcbiAgICB0cmFmZmljU3RhdHVzLFxuICAgIHRvbmUsXG4gIH07XG59XG5cbi8vIDMuIEFJUkxJTkUgRFVPUE9MWSBcdTIwMTQgT0xJR09QT0xZIFBBWU9GRiBNQVRSSVhcbmV4cG9ydCBjb25zdCBBSVJMSU5FX0NFTExTOiBBaXJsaW5lQ2VsbFtdID0gW1xuICB7XG4gICAgcGxheWVyOiAnaGlnaCcsXG4gICAgcml2YWw6ICdoaWdoJyxcbiAgICBwbGF5ZXJQYXlvZmY6IDE4MCxcbiAgICByaXZhbFBheW9mZjogMTgwLFxuICAgIGxhYmVsOiAnTXV0dWFsIEhpZ2ggRmFyZScsXG4gICAgaXNOYXNoOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIHBsYXllcjogJ2hpZ2gnLFxuICAgIHJpdmFsOiAnbG93JyxcbiAgICBwbGF5ZXJQYXlvZmY6IDYwLFxuICAgIHJpdmFsUGF5b2ZmOiAyNDAsXG4gICAgbGFiZWw6ICdSaXZhbCBVbmRlcmN1dHMnLFxuICAgIGlzTmFzaDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBwbGF5ZXI6ICdsb3cnLFxuICAgIHJpdmFsOiAnaGlnaCcsXG4gICAgcGxheWVyUGF5b2ZmOiAyNDAsXG4gICAgcml2YWxQYXlvZmY6IDYwLFxuICAgIGxhYmVsOiAnWW91IFVuZGVyY3V0JyxcbiAgICBpc05hc2g6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgcGxheWVyOiAnbG93JyxcbiAgICByaXZhbDogJ2xvdycsXG4gICAgcGxheWVyUGF5b2ZmOiAxMTAsXG4gICAgcml2YWxQYXlvZmY6IDExMCxcbiAgICBsYWJlbDogJ05hc2ggRXF1aWxpYnJpdW0nLFxuICAgIGlzTmFzaDogdHJ1ZSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjYWxjQWlybGluZU1ldHJpY3Moc3RhdGU6IEFpcmxpbmVTdGF0ZSk6IEFpcmxpbmVNZXRyaWNzIHtcbiAgY29uc3QgY2VsbCA9XG4gICAgQUlSTElORV9DRUxMUy5maW5kKFxuICAgICAgKGMpID0+IGMucGxheWVyID09PSBzdGF0ZS5wbGF5ZXJTdHJhdGVneSAmJiBjLnJpdmFsID09PSBzdGF0ZS5yaXZhbFN0cmF0ZWd5XG4gICAgKSA/PyBBSVJMSU5FX0NFTExTWzNdO1xuXG4gIGNvbnN0IHRvdGFsID0gY2VsbC5wbGF5ZXJQYXlvZmYgKyBjZWxsLnJpdmFsUGF5b2ZmO1xuICBjb25zdCBwbGF5ZXJTaGFyZSA9IGNlbGwucGxheWVyUGF5b2ZmIC8gdG90YWw7XG4gIGNvbnN0IHJpdmFsU2hhcmUgPSBjZWxsLnJpdmFsUGF5b2ZmIC8gdG90YWw7XG5cbiAgbGV0IGluc2lnaHQgPSAnJztcbiAgbGV0IHRyYWZmaWNTdGF0dXMgPSAnJztcbiAgbGV0IHRvbmU6ICduZXV0cmFsJyB8ICdvcHRpbWFsJyB8ICdhbGVydCcgPSAnbmV1dHJhbCc7XG5cbiAgaWYgKGNlbGwuaXNOYXNoKSB7XG4gICAgdG9uZSA9ICdvcHRpbWFsJztcbiAgICBpbnNpZ2h0ID0gYE5hc2ggRXF1aWxpYnJpdW0gcmVhY2hlZCAoRGlzY291bnQgJDIwMCwgRGlzY291bnQgJDIwMCk6IG5laXRoZXIgYWlybGluZSBjYW4gdW5pbGF0ZXJhbGx5IHN3aXRjaCB0byBIaWdoIEZhcmUgd2l0aG91dCBkcm9wcGluZyBmcm9tICQxMTBLIHRvICQ2MEsuIERvbWluYW50IHN0cmF0ZWd5IGRyaXZlcyBhIHByaWNlIHdhciFgO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgTkFTSCBFUVVJTElCUklVTSBcdTIwMTQgQm90aCBhaXJsaW5lcyBkaXNjb3VudCAoJDIwMCk6IDUwLzUwIHNwbGl0IGF0ICQxMTBLIGVhY2guYDtcbiAgfSBlbHNlIGlmIChjZWxsLnBsYXllciA9PT0gJ2hpZ2gnICYmIGNlbGwucml2YWwgPT09ICdoaWdoJykge1xuICAgIHRvbmUgPSAnbmV1dHJhbCc7XG4gICAgaW5zaWdodCA9IGBDb29wZXJhdGl2ZSBIaWdoIEZhcmUgeWllbGRzICQxODBLIGVhY2ggXHUyMDE0IGhpZ2hlciB0aGFuIE5hc2ghIFlldCBib3RoIGZpcm1zIGhhdmUgYW4gaW5jZW50aXZlIHRvIGRlZmVjdCB0byBEaXNjb3VudCBmb3IgJDI0MEssIG1ha2luZyB0aGlzIHVuc3RhYmxlLmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBIaWdoLWZhcmUgdHJ1Y2UgKCQzMjApIFx1MjAxNCBoaWdoIG1hcmdpbnMsIGJ1dCB1bnN0YWJsZSBhZ2FpbnN0IGRlZmVjdGlvbi5gO1xuICB9IGVsc2UgaWYgKGNlbGwucGxheWVyID09PSAnbG93JyAmJiBjZWxsLnJpdmFsID09PSAnaGlnaCcpIHtcbiAgICB0b25lID0gJ25ldXRyYWwnO1xuICAgIGluc2lnaHQgPSBgWW91ciBEaXNjb3VudCAoJDIwMCkgdW5kZXJjdXRzIFNreVZleCAoJDMyMCksIHN1cmdpbmcgcHJvZml0IHRvICQyNDBLISBBIHJhdGlvbmFsIHJpdmFsIHdpbGwgaW1tZWRpYXRlbHkgcmV0YWxpYXRlIGJ5IGN1dHRpbmcgZmFyZXMgdG9vLmA7XG4gICAgdHJhZmZpY1N0YXR1cyA9IGBZb3UgdW5kZXJjdXQgU2t5VmV4IFx1MjAxNCBwYXNzZW5nZXJzIGZsb29kaW5nIEFlcm9QdWxzZSBnYXRlcyFgO1xuICB9IGVsc2Uge1xuICAgIHRvbmUgPSAnYWxlcnQnO1xuICAgIGluc2lnaHQgPSBgU2t5VmV4IHVuZGVyY3V0IHlvdXIgJDMyMCBmYXJlIHdpdGggYSAkMjAwIGRpc2NvdW50ISBZb3VyIHBhc3NlbmdlcnMgZGVmZWN0ZWQgYWNyb3NzIHRoZSB0YXJtYWMsIGN1dHRpbmcgcHJvZml0IHRvICQ2MEsuYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYFVOREVSQ1VUIEJZIFJJVkFMIFx1MjAxNCBQYXNzZW5nZXJzIHN3YXJtaW5nIFNreVZleCBjb3JhbCB0ZXJtaW5hbCFgO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBwbGF5ZXJTdHJhdGVneTogc3RhdGUucGxheWVyU3RyYXRlZ3ksXG4gICAgcml2YWxTdHJhdGVneTogc3RhdGUucml2YWxTdHJhdGVneSxcbiAgICBwbGF5ZXJQYXlvZmY6IGNlbGwucGxheWVyUGF5b2ZmLFxuICAgIHJpdmFsUGF5b2ZmOiBjZWxsLnJpdmFsUGF5b2ZmLFxuICAgIHBsYXllclNoYXJlLFxuICAgIHJpdmFsU2hhcmUsXG4gICAgaXNOYXNoOiBjZWxsLmlzTmFzaCxcbiAgICBjZWxsczogQUlSTElORV9DRUxMUyxcbiAgICBpbnNpZ2h0LFxuICAgIHRyYWZmaWNTdGF0dXMsXG4gICAgdG9uZSxcbiAgfTtcbn1cblxuLy8gNC4gU09MRS1VVElMSVRZIFdBVEVSIEdSSUQgXHUyMDE0IFJFR1VMQVRFRCBNT05PUE9MWVxuZXhwb3J0IGNvbnN0IFdBVEVSX0NBUF9QUklDRSA9IDguMDtcbmV4cG9ydCBjb25zdCBXQVRFUl9PUFRfTU9OT1BPTFlfUSA9IDM2O1xuZXhwb3J0IGNvbnN0IFdBVEVSX09QVF9TT0NJQUxfUSA9IDYwO1xuXG5leHBvcnQgZnVuY3Rpb24gd2F0ZXJEZW1hbmRQKHE6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heCgwLCAyMCAtIDAuMiAqIHEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gd2F0ZXJNUihxOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gMjAgLSAwLjQgKiBxO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gd2F0ZXJUQyhxOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gMTgwICsgMiAqIHEgKyAwLjA1ICogcSAqIHE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB3YXRlck1DKHE6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiAyICsgMC4xICogcTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHdhdGVyQVRDKHE6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBxIDw9IDAgPyAxODAgOiB3YXRlclRDKHEpIC8gcTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNhbGNXYXRlck1ldHJpY3Moc3RhdGU6IFdhdGVyU3RhdGUpOiBXYXRlck1ldHJpY3Mge1xuICBjb25zdCB7IHJlZ3VsYXRvckNhcCB9ID0gc3RhdGU7XG4gIC8vIFdoZW4gUmVndWxhdG9yIENhcCAoUCA8PSAkOC4wMCkgaXMgYWN0aXZlLCBwcmljZSBjZWlsaW5nIGZvcmNlcyBvdXRwdXQgdG8gYXQgbGVhc3QgUT02MCBpZiB1c2VyIHNldHMgYmVsb3csIG9yIGNsYW1wcyBwcmljZSBhdCAkOFxuICBjb25zdCBxdHkgPSByZWd1bGF0b3JDYXAgPyBNYXRoLm1heChXQVRFUl9PUFRfU09DSUFMX1EsIHN0YXRlLnF0eSkgOiBzdGF0ZS5xdHk7XG4gIGNvbnN0IGRlbWFuZFAgPSB3YXRlckRlbWFuZFAocXR5KTtcbiAgY29uc3QgcHJpY2UgPSByZWd1bGF0b3JDYXAgPyBNYXRoLm1pbihkZW1hbmRQLCBXQVRFUl9DQVBfUFJJQ0UpIDogZGVtYW5kUDtcbiAgY29uc3QgbXIgPSB3YXRlck1SKHF0eSk7XG4gIGNvbnN0IG1jID0gd2F0ZXJNQyhxdHkpO1xuICBjb25zdCBhdGMgPSB3YXRlckFUQyhxdHkpO1xuICBjb25zdCByZXZlbnVlID0gcHJpY2UgKiBxdHk7XG4gIGNvbnN0IGNvc3QgPSB3YXRlclRDKHF0eSk7XG4gIGNvbnN0IHByb2ZpdCA9IHJldmVudWUgLSBjb3N0O1xuXG4gIC8vIENvbnN1bWVyIFN1cnBsdXMgPSBhcmVhIGJldHdlZW4gRGVtYW5kIGN1cnZlIChpbnRlcmNlcHQgMjApIGFuZCBQcmljZSB1cCB0byBxdHlcbiAgLy8gVW5kZXIgbGluZWFyIGRlbWFuZCBQID0gMjAgLSAwLjIqUSwgQ1MgPSAwLjUgKiAoMjAgLSBkZW1hbmRQKSAqIHF0eSArIChkZW1hbmRQIC0gcHJpY2UpICogcXR5XG4gIGNvbnN0IGNvbnN1bWVyU3VycGx1cyA9IE1hdGgubWF4KDAsIDAuNSAqICgyMCAtIGRlbWFuZFApICogcXR5ICsgTWF0aC5tYXgoMCwgZGVtYW5kUCAtIHByaWNlKSAqIHF0eSk7XG5cbiAgLy8gRGVhZHdlaWdodCBMb3NzIHJlbGF0aXZlIHRvIHNvY2lhbGx5IG9wdGltYWwgUSA9IDYwICh3aGVyZSBQID0gTUMgPSA4KVxuICBsZXQgZGVhZHdlaWdodExvc3MgPSAwO1xuICBpZiAocXR5IDwgV0FURVJfT1BUX1NPQ0lBTF9RKSB7XG4gICAgZGVhZHdlaWdodExvc3MgPSAwLjUgKiAod2F0ZXJEZW1hbmRQKHF0eSkgLSB3YXRlck1DKHF0eSkpICogKFdBVEVSX09QVF9TT0NJQUxfUSAtIHF0eSk7XG4gIH0gZWxzZSBpZiAocXR5ID4gV0FURVJfT1BUX1NPQ0lBTF9RKSB7XG4gICAgZGVhZHdlaWdodExvc3MgPSAwLjUgKiAod2F0ZXJNQyhxdHkpIC0gd2F0ZXJEZW1hbmRQKHF0eSkpICogKHF0eSAtIFdBVEVSX09QVF9TT0NJQUxfUSk7XG4gIH1cbiAgZGVhZHdlaWdodExvc3MgPSBNYXRoLm1heCgwLCBkZWFkd2VpZ2h0TG9zcyk7XG5cbiAgY29uc3QgY292ZXJhZ2VSYXRpbyA9IE1hdGgubWF4KDAuMTUsIE1hdGgubWluKDEsIHF0eSAvIFdBVEVSX09QVF9TT0NJQUxfUSkpO1xuICBjb25zdCBhdE1vbm9wb2x5T3B0ID0gIXJlZ3VsYXRvckNhcCAmJiBNYXRoLmFicyhxdHkgLSBXQVRFUl9PUFRfTU9OT1BPTFlfUSkgPD0gMztcbiAgY29uc3QgYXRSZWd1bGF0ZWRPcHQgPSByZWd1bGF0b3JDYXAgJiYgTWF0aC5hYnMocXR5IC0gV0FURVJfT1BUX1NPQ0lBTF9RKSA8PSAzO1xuICBjb25zdCBpc09wdGltYWwgPSBhdE1vbm9wb2x5T3B0IHx8IGF0UmVndWxhdGVkT3B0O1xuXG4gIGxldCBpbnNpZ2h0ID0gJyc7XG4gIGxldCB0cmFmZmljU3RhdHVzID0gJyc7XG4gIGxldCB0b25lOiAnbmV1dHJhbCcgfCAnb3B0aW1hbCcgfCAnYWxlcnQnID0gJ25ldXRyYWwnO1xuXG4gIGlmIChhdFJlZ3VsYXRlZE9wdCkge1xuICAgIHRvbmUgPSAnb3B0aW1hbCc7XG4gICAgaW5zaWdodCA9IGBTb2NpYWxseSBPcHRpbWFsIFJlZ3VsYXRpb24gKFAgPSBNQyA9ICQ4LjAwLCBRID0gJHtxdHl9IE1MKTogRGVhZHdlaWdodCBMb3NzIGRyb3BzIHRvICQwIGFuZCBDb25zdW1lciBTdXJwbHVzIHN1cmdlcyB0byAkJHtjb25zdW1lclN1cnBsdXMudG9GaXhlZCgwKX0hYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYEZVTEwgTVVOSUNJUEFMIEZMT1cgXHUyMDE0IDEwMCUgb2YgY2l0eSBibG9ja3Mgc3VwcGxpZWQsICQwIERlYWR3ZWlnaHQgTG9zcyFgO1xuICB9IGVsc2UgaWYgKGF0TW9ub3BvbHlPcHQpIHtcbiAgICB0b25lID0gJ29wdGltYWwnO1xuICAgIGluc2lnaHQgPSBgVW5jb25zdHJhaW5lZCBNb25vcG9seSBQcm9maXQgTWF4IChNUiA9IE1DIGF0IFEgPSAke3F0eX0gTUwsIFAgPSAkJHtwcmljZS50b0ZpeGVkKDIpfSk6IFByb2ZpdCBwZWFrcyBhdCAkJHtwcm9maXQudG9GaXhlZCgwKX0sIGJ1dCBjcmVhdGVzICQke2RlYWR3ZWlnaHRMb3NzLnRvRml4ZWQoMCl9IERlYWR3ZWlnaHQgTG9zcy4gVHJ5IHRvZ2dsaW5nIFJlZ3VsYXRvciBDYXAhYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYE1vbm9wb2x5IHJlc3RyaWN0aW9uICgke01hdGgucm91bmQoY292ZXJhZ2VSYXRpbyAqIDEwMCl9JSBjaXR5IGZsb3cpIFx1MjAxNCBvdXRlciBibG9ja3MgZHJ5IChEV0w6ICQke2RlYWR3ZWlnaHRMb3NzLnRvRml4ZWQoMCl9KS5gO1xuICB9IGVsc2UgaWYgKHJlZ3VsYXRvckNhcCkge1xuICAgIGluc2lnaHQgPSBgUmVndWxhdG9yIFByaWNlIENlaWxpbmcgKCQ4LjAwKSBhY3RpdmUuIFNldCBvdXRwdXQgcmlnaHQgYXQgUSA9ICR7V0FURVJfT1BUX1NPQ0lBTF9RfSBNTCB3aGVyZSBQID0gTUMgdG8gZWxpbWluYXRlIERlYWR3ZWlnaHQgTG9zcyB3aXRob3V0IG92ZXItcHVtcGluZy5gO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgUmVndWxhdGVkIGZsb3cgKCR7cXR5fSBNTCkgXHUyMDE0IGFkanVzdCB0byA2MCBNTCBmb3IgZXhhY3QgUCA9IE1DIGJhbGFuY2UuYDtcbiAgfSBlbHNlIGlmIChxdHkgPCBXQVRFUl9PUFRfTU9OT1BPTFlfUSkge1xuICAgIGluc2lnaHQgPSBgTVIgKCQke21yLnRvRml4ZWQoMil9KSA+IE1DICgkJHttYy50b0ZpeGVkKDIpfSk6IEV4cGFuZGluZyB3YXRlciBvdXRwdXQgdG93YXJkIFEgPSAke1dBVEVSX09QVF9NT05PUE9MWV9RfSBNTCBpbmNyZWFzZXMgYm90aCBtb25vcG9seSBwcm9maXQgYW5kIGNpdHkgY292ZXJhZ2UuYDtcbiAgICB0cmFmZmljU3RhdHVzID0gYFNldmVyZSByYXRpb25pbmcgKCR7TWF0aC5yb3VuZChjb3ZlcmFnZVJhdGlvICogMTAwKX0lIGdyaWQgcHJlc3N1cmUpIFx1MjAxNCBoaWdoIERlYWR3ZWlnaHQgTG9zcyAoJCR7ZGVhZHdlaWdodExvc3MudG9GaXhlZCgwKX0pLmA7XG4gIH0gZWxzZSB7XG4gICAgaW5zaWdodCA9IGBCZXR3ZWVuIE1vbm9wb2x5IChRID0gMzYpIGFuZCBTb2NpYWxseSBPcHRpbWFsIChRID0gNjApOiBDb25zdW1lciBTdXJwbHVzIHJpc2VzIHRvICQke2NvbnN1bWVyU3VycGx1cy50b0ZpeGVkKDApfSB3aGlsZSBEZWFkd2VpZ2h0IExvc3Mgc2hyaW5rcyB0byAkJHtkZWFkd2VpZ2h0TG9zcy50b0ZpeGVkKDApfS5gO1xuICAgIHRyYWZmaWNTdGF0dXMgPSBgRXhwYW5kaW5nIGNpdHkgcHJlc3N1cmUgKCR7TWF0aC5yb3VuZChjb3ZlcmFnZVJhdGlvICogMTAwKX0lIGNvdmVyYWdlKSBcdTIwMTQgRFdMIGZhbGxpbmcuYDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgcXR5LFxuICAgIHByaWNlLFxuICAgIG1yLFxuICAgIG1jLFxuICAgIGF0YyxcbiAgICByZXZlbnVlLFxuICAgIGNvc3QsXG4gICAgcHJvZml0LFxuICAgIGNvbnN1bWVyU3VycGx1cyxcbiAgICBkZWFkd2VpZ2h0TG9zcyxcbiAgICByZWd1bGF0b3JDYXAsXG4gICAgY2FwUHJpY2U6IFdBVEVSX0NBUF9QUklDRSxcbiAgICBvcHRNb25vcG9seVF0eTogV0FURVJfT1BUX01PTk9QT0xZX1EsXG4gICAgb3B0U29jaWFsUXR5OiBXQVRFUl9PUFRfU09DSUFMX1EsXG4gICAgY292ZXJhZ2VSYXRpbyxcbiAgICBpc09wdGltYWwsXG4gICAgaW5zaWdodCxcbiAgICB0cmFmZmljU3RhdHVzLFxuICAgIHRvbmUsXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgRkFSTV9NQVhfUVRZLFxuICBjYWZlQVRDLFxuICBjYWZlTUMsXG4gIGZhcm1BVEMsXG4gIGZhcm1NQyxcbiAgd2F0ZXJBVEMsXG4gIHdhdGVyRGVtYW5kUCxcbiAgd2F0ZXJNQyxcbiAgd2F0ZXJNUixcbn0gZnJvbSAnLi4vZWNvbm9taWNzJztcbmltcG9ydCB7XG4gIEFpcmxpbmVNZXRyaWNzLFxuICBBaXJsaW5lU3RyYXRlZ3ksXG4gIENhZmVNZXRyaWNzLFxuICBGYXJtTWV0cmljcyxcbiAgV2F0ZXJNZXRyaWNzLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFcgPSA0MjA7XG5jb25zdCBIID0gMTk2O1xuY29uc3QgUEFEX0wgPSAzODtcbmNvbnN0IFBBRF9SID0gMTQ7XG5jb25zdCBQQURfVCA9IDE0O1xuY29uc3QgUEFEX0IgPSAyNjtcbmNvbnN0IFBXID0gVyAtIFBBRF9MIC0gUEFEX1I7XG5jb25zdCBQSCA9IEggLSBQQURfVCAtIFBBRF9CO1xuXG5mdW5jdGlvbiBzeChxOiBudW1iZXIsIG1heFE6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBQQURfTCArIChNYXRoLm1heCgwLCBNYXRoLm1pbihtYXhRLCBxKSkgLyBtYXhRKSAqIFBXO1xufVxuXG5mdW5jdGlvbiBzeShwOiBudW1iZXIsIG1heFA6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBQQURfVCArIFBIIC0gKE1hdGgubWF4KDAsIE1hdGgubWluKG1heFAsIHApKSAvIG1heFApICogUEg7XG59XG5cbmZ1bmN0aW9uIHBvbHlsaW5lUGF0aChwb2ludHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+KTogc3RyaW5nIHtcbiAgcmV0dXJuIHBvaW50c1xuICAgIC5tYXAoKFt4LCB5XSwgaSkgPT4gYCR7aSA9PT0gMCA/ICdNJyA6ICdMJ30ke3gudG9GaXhlZCgxKX0sJHt5LnRvRml4ZWQoMSl9YClcbiAgICAuam9pbignICcpO1xufVxuXG5mdW5jdGlvbiBidWlsZEF4ZXMobWF4UTogbnVtYmVyLCBtYXhQOiBudW1iZXIsIHhMYWJlbDogc3RyaW5nKTogc3RyaW5nIHtcbiAgY29uc3QgeVRpY2tzID0gWzAsIG1heFAgKiAwLjI1LCBtYXhQICogMC41LCBtYXhQICogMC43NSwgbWF4UF07XG4gIGNvbnN0IHhUaWNrcyA9IFswLCBtYXhRICogMC4yNSwgbWF4USAqIDAuNSwgbWF4USAqIDAuNzUsIG1heFFdO1xuICBsZXQgb3V0ID0gJyc7XG5cbiAgZm9yIChjb25zdCB5dCBvZiB5VGlja3MpIHtcbiAgICBjb25zdCB5ID0gc3koeXQsIG1heFApO1xuICAgIG91dCArPSBgPGxpbmUgeDE9XCIke1BBRF9MfVwiIHkxPVwiJHt5LnRvRml4ZWQoMSl9XCIgeDI9XCIke1cgLSBQQURfUn1cIiB5Mj1cIiR7eS50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cInJnYmEoMTQ4LDE2MywxODQsMC4xNilcIiBzdHJva2Utd2lkdGg9XCIxXCIvPmA7XG4gICAgb3V0ICs9IGA8dGV4dCB4PVwiJHtQQURfTCAtIDZ9XCIgeT1cIiR7KHkgKyAzKS50b0ZpeGVkKDEpfVwiIHRleHQtYW5jaG9yPVwiZW5kXCIgZmlsbD1cIiM5NGEzYjhcIiBmb250LXNpemU9XCI5LjVcIiBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCI+JCR7eXQudG9GaXhlZCgwKX08L3RleHQ+YDtcbiAgfVxuXG4gIGZvciAoY29uc3QgeHQgb2YgeFRpY2tzKSB7XG4gICAgY29uc3QgeCA9IHN4KHh0LCBtYXhRKTtcbiAgICBvdXQgKz0gYDxsaW5lIHgxPVwiJHt4LnRvRml4ZWQoMSl9XCIgeTE9XCIke1BBRF9UfVwiIHgyPVwiJHt4LnRvRml4ZWQoMSl9XCIgeTI9XCIke1BBRF9UICsgUEh9XCIgc3Ryb2tlPVwicmdiYSgxNDgsMTYzLDE4NCwwLjEyKVwiIHN0cm9rZS13aWR0aD1cIjFcIi8+YDtcbiAgICBvdXQgKz0gYDx0ZXh0IHg9XCIke3gudG9GaXhlZCgxKX1cIiB5PVwiJHtIIC0gMTB9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiIzk0YTNiOFwiIGZvbnQtc2l6ZT1cIjkuNVwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vLCBtb25vc3BhY2VcIj4ke3h0LnRvRml4ZWQoMCl9PC90ZXh0PmA7XG4gIH1cblxuICAvLyBBeGlzIGxpbmVzXG4gIG91dCArPSBgPGxpbmUgeDE9XCIke1BBRF9MfVwiIHkxPVwiJHtQQURfVH1cIiB4Mj1cIiR7UEFEX0x9XCIgeTI9XCIke1BBRF9UICsgUEh9XCIgc3Ryb2tlPVwiIzY0NzQ4YlwiIHN0cm9rZS13aWR0aD1cIjEuNFwiLz5gO1xuICBvdXQgKz0gYDxsaW5lIHgxPVwiJHtQQURfTH1cIiB5MT1cIiR7UEFEX1QgKyBQSH1cIiB4Mj1cIiR7VyAtIFBBRF9SfVwiIHkyPVwiJHtQQURfVCArIFBIfVwiIHN0cm9rZT1cIiM2NDc0OGJcIiBzdHJva2Utd2lkdGg9XCIxLjRcIi8+YDtcbiAgb3V0ICs9IGA8dGV4dCB4PVwiJHtXIC0gUEFEX1J9XCIgeT1cIiR7SCAtIDF9XCIgdGV4dC1hbmNob3I9XCJlbmRcIiBmaWxsPVwiI2NiZDVlMVwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCI+JHt4TGFiZWx9PC90ZXh0PmA7XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJGYXJtQ2hhcnQobTogRmFybU1ldHJpY3MpOiBzdHJpbmcge1xuICBjb25zdCBtYXhRID0gRkFSTV9NQVhfUVRZO1xuICBjb25zdCBtYXhQID0gMTQ7XG5cbiAgLy8gTUMgY3VydmVcbiAgY29uc3QgbWNQdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW107XG4gIGNvbnN0IGF0Y1B0czogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXTtcbiAgZm9yIChsZXQgcSA9IDEwOyBxIDw9IG1heFE7IHEgKz0gMikge1xuICAgIG1jUHRzLnB1c2goW3N4KHEsIG1heFEpLCBzeShmYXJtTUMocSksIG1heFApXSk7XG4gICAgY29uc3QgYXRjID0gZmFybUFUQyhxKTtcbiAgICBpZiAoYXRjIDw9IG1heFApIGF0Y1B0cy5wdXNoKFtzeChxLCBtYXhRKSwgc3koYXRjLCBtYXhQKV0pO1xuICB9XG5cbiAgLy8gUHJvZml0IC8gTG9zcyBzaGFkaW5nXG4gIGxldCBwcm9maXRSZWN0ID0gJyc7XG4gIGlmICghbS56ZXJvU2FsZXMgJiYgbS5xdHkgPiAwKSB7XG4gICAgY29uc3QgeDAgPSBzeCgwLCBtYXhRKTtcbiAgICBjb25zdCB4MSA9IHN4KG0ucXR5LCBtYXhRKTtcbiAgICBjb25zdCB5UCA9IHN5KG0ucHJpY2UsIG1heFApO1xuICAgIGNvbnN0IHlBVEMgPSBzeShNYXRoLm1pbihtYXhQLCBtLmF0YyksIG1heFApO1xuICAgIGNvbnN0IHRvcCA9IE1hdGgubWluKHlQLCB5QVRDKTtcbiAgICBjb25zdCBoID0gTWF0aC5hYnMoeUFUQyAtIHlQKTtcbiAgICBjb25zdCBmaWxsID0gbS5wcm9maXQgPj0gMCA/ICdyZ2JhKDE2LDE4NSwxMjksMC4yMiknIDogJ3JnYmEoMjQ0LDYzLDk0LDAuMjQpJztcbiAgICBwcm9maXRSZWN0ID0gYDxyZWN0IHg9XCIke3gwLnRvRml4ZWQoMSl9XCIgeT1cIiR7dG9wLnRvRml4ZWQoMSl9XCIgd2lkdGg9XCIkeyh4MSAtIHgwKS50b0ZpeGVkKDEpfVwiIGhlaWdodD1cIiR7aC50b0ZpeGVkKDEpfVwiIGZpbGw9XCIke2ZpbGx9XCIvPmA7XG4gIH1cblxuICBjb25zdCB5RXEgPSBzeShtLm1hcmtldFByaWNlLCBtYXhQKTtcbiAgY29uc3QgeVBsYXllciA9IHN5KG0ucHJpY2UsIG1heFApO1xuICBjb25zdCB4UGxheWVyID0gc3gobS5xdHksIG1heFEpO1xuICBjb25zdCB5TUMgPSBzeShtLm1jLCBtYXhQKTtcblxuICByZXR1cm4gYFxuICAgIDxzdmcgdmlld0JveD1cIjAgMCAke1d9ICR7SH1cIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICAke2J1aWxkQXhlcyhtYXhRLCBtYXhQLCAnT3V0cHV0IFEgKGJ1c2hlbHMpJyl9XG4gICAgICAke3Byb2ZpdFJlY3R9XG4gICAgICA8IS0tIE1hcmtldCBFcXVpbGlicml1bSBEID0gTVIgPSAkOCAtLT5cbiAgICAgIDxsaW5lIHgxPVwiJHtQQURfTH1cIiB5MT1cIiR7eUVxLnRvRml4ZWQoMSl9XCIgeDI9XCIke1cgLSBQQURfUn1cIiB5Mj1cIiR7eUVxLnRvRml4ZWQoMSl9XCIgc3Ryb2tlPVwiIzM4YmRmOFwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIHN0cm9rZS1kYXNoYXJyYXk9XCI2LDNcIi8+XG4gICAgICA8dGV4dCB4PVwiJHtXIC0gUEFEX1IgLSA0fVwiIHk9XCIkeyh5RXEgLSA1KS50b0ZpeGVkKDEpfVwiIHRleHQtYW5jaG9yPVwiZW5kXCIgZmlsbD1cIiMzOGJkZjhcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj5NYXJrZXQgRCA9IE1SICgkOCk8L3RleHQ+XG5cbiAgICAgIDwhLS0gQVRDICYgTUMgLS0+XG4gICAgICA8cGF0aCBkPVwiJHtwb2x5bGluZVBhdGgoYXRjUHRzKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNhNzhiZmFcIiBzdHJva2Utd2lkdGg9XCIyXCIvPlxuICAgICAgPHBhdGggZD1cIiR7cG9seWxpbmVQYXRoKG1jUHRzKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNmNTllMGJcIiBzdHJva2Utd2lkdGg9XCIyLjRcIi8+XG5cbiAgICAgIDwhLS0gUGxheWVyIHByaWNlIGxpbmUgaWYgZGlmZmVyZW50IGZyb20gbWFya2V0IC0tPlxuICAgICAgJHtcbiAgICAgICAgTWF0aC5hYnMobS5wcmljZSAtIG0ubWFya2V0UHJpY2UpID4gMC4wNVxuICAgICAgICAgID8gYDxsaW5lIHgxPVwiJHtQQURfTH1cIiB5MT1cIiR7eVBsYXllci50b0ZpeGVkKDEpfVwiIHgyPVwiJHtXIC0gUEFEX1J9XCIgeTI9XCIke3lQbGF5ZXIudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIke20uemVyb1NhbGVzID8gJyNmNDNmNWUnIDogJyMzNGQzOTknfVwiIHN0cm9rZS13aWR0aD1cIjEuOFwiLz5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuXG4gICAgICA8IS0tIFZlcnRpY2FsIGd1aWRlIGF0IHBsYXllciBRIC0tPlxuICAgICAgPGxpbmUgeDE9XCIke3hQbGF5ZXIudG9GaXhlZCgxKX1cIiB5MT1cIiR7UEFEX1R9XCIgeDI9XCIke3hQbGF5ZXIudG9GaXhlZCgxKX1cIiB5Mj1cIiR7UEFEX1QgKyBQSH1cIiBzdHJva2U9XCJyZ2JhKDI0OCwyNTAsMjUyLDAuMzUpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMsM1wiLz5cblxuICAgICAgPCEtLSBPcHRpbWFsIE1SID0gTUMgbWFya2VyIC0tPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7c3gobS5vcHRRdHksIG1heFEpLnRvRml4ZWQoMSl9XCIgY3k9XCIke3N5KG0ubWFya2V0UHJpY2UsIG1heFApLnRvRml4ZWQoMSl9XCIgcj1cIjQuNVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiIzM0ZDM5OVwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG5cbiAgICAgIDwhLS0gUGxheWVyIGN1cnJlbnQgTUMgJiBQcmljZSBkb3RzIC0tPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7eFBsYXllci50b0ZpeGVkKDEpfVwiIGN5PVwiJHt5TUMudG9GaXhlZCgxKX1cIiByPVwiNC41XCIgZmlsbD1cIiNmNTllMGJcIiBzdHJva2U9XCIjMGYxNzJhXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIvPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7eFBsYXllci50b0ZpeGVkKDEpfVwiIGN5PVwiJHt5UGxheWVyLnRvRml4ZWQoMSl9XCIgcj1cIjUuNVwiIGZpbGw9XCIke20uemVyb1NhbGVzID8gJyNmNDNmNWUnIDogJyMzNGQzOTknfVwiIHN0cm9rZT1cIiNmZmZmZmZcIiBzdHJva2Utd2lkdGg9XCIxLjhcIi8+XG5cbiAgICAgICR7XG4gICAgICAgIG0uemVyb1NhbGVzXG4gICAgICAgICAgPyBgPHJlY3QgeD1cIiR7UEFEX0wgKyA0Mn1cIiB5PVwiJHtQQURfVCArIDE0fVwiIHdpZHRoPVwiMjYwXCIgaGVpZ2h0PVwiMjRcIiByeD1cIjZcIiBmaWxsPVwicmdiYSgxMzYsMTksNTUsMC45MilcIiBzdHJva2U9XCIjZmI3MTg1XCIvPlxuICAgICAgICAgICAgIDx0ZXh0IHg9XCIke1BBRF9MICsgMTcyfVwiIHk9XCIke1BBRF9UICsgMzB9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiI2ZmZTRlNlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiPlBSSUNFID4gJDguMDAgXHUyMDE0IFpFUk8gU0FMRVMhPC90ZXh0PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgPC9zdmc+XG4gIGA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJDYWZlQ2hhcnQobTogQ2FmZU1ldHJpY3MsIGJyYW5kVXBncmFkZTogYm9vbGVhbik6IHN0cmluZyB7XG4gIGNvbnN0IG1heFEgPSAxMDA7XG4gIGNvbnN0IG1heFAgPSAyMDtcbiAgY29uc3QgYSA9IG0uaW50ZXJjZXB0O1xuXG4gIGNvbnN0IGRQdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW107XG4gIGNvbnN0IG1yUHRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtdO1xuICBjb25zdCBtY1B0czogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXTtcbiAgY29uc3QgYXRjUHRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtdO1xuXG4gIGZvciAobGV0IHEgPSAwOyBxIDw9IG1heFE7IHEgKz0gMikge1xuICAgIGNvbnN0IHBEID0gYSAtIDAuMSAqIHE7XG4gICAgaWYgKHBEID49IDAgJiYgcEQgPD0gbWF4UCkgZFB0cy5wdXNoKFtzeChxLCBtYXhRKSwgc3kocEQsIG1heFApXSk7XG4gICAgY29uc3QgbXIgPSBhIC0gMC4yICogcTtcbiAgICBpZiAobXIgPj0gMCAmJiBtciA8PSBtYXhQKSBtclB0cy5wdXNoKFtzeChxLCBtYXhRKSwgc3kobXIsIG1heFApXSk7XG4gICAgbWNQdHMucHVzaChbc3gocSwgbWF4USksIHN5KGNhZmVNQyhxKSwgbWF4UCldKTtcbiAgICBpZiAocSA+PSAxMCkge1xuICAgICAgY29uc3QgYXRjID0gY2FmZUFUQyhxLCBicmFuZFVwZ3JhZGUpO1xuICAgICAgaWYgKGF0YyA8PSBtYXhQKSBhdGNQdHMucHVzaChbc3gocSwgbWF4USksIHN5KGF0YywgbWF4UCldKTtcbiAgICB9XG4gIH1cblxuICBsZXQgcHJvZml0UmVjdCA9ICcnO1xuICBpZiAobS5xdHkgPiAwKSB7XG4gICAgY29uc3QgeDAgPSBzeCgwLCBtYXhRKTtcbiAgICBjb25zdCB4MSA9IHN4KG0ucXR5LCBtYXhRKTtcbiAgICBjb25zdCB5UCA9IHN5KG0ucHJpY2UsIG1heFApO1xuICAgIGNvbnN0IHlBVEMgPSBzeShNYXRoLm1pbihtYXhQLCBtLmF0YyksIG1heFApO1xuICAgIGNvbnN0IGZpbGwgPSBtLnByb2ZpdCA+PSAwID8gJ3JnYmEoMTYsMTg1LDEyOSwwLjIyKScgOiAncmdiYSgyNDQsNjMsOTQsMC4yNCknO1xuICAgIHByb2ZpdFJlY3QgPSBgPHJlY3QgeD1cIiR7eDAudG9GaXhlZCgxKX1cIiB5PVwiJHtNYXRoLm1pbih5UCwgeUFUQykudG9GaXhlZCgxKX1cIiB3aWR0aD1cIiR7KHgxIC0geDApLnRvRml4ZWQoMSl9XCIgaGVpZ2h0PVwiJHtNYXRoLmFicyh5QVRDIC0geVApLnRvRml4ZWQoMSl9XCIgZmlsbD1cIiR7ZmlsbH1cIi8+YDtcbiAgfVxuXG4gIGNvbnN0IHhRID0gc3gobS5xdHksIG1heFEpO1xuICBjb25zdCB5UCA9IHN5KG0ucHJpY2UsIG1heFApO1xuICBjb25zdCB5TVIgPSBzeShNYXRoLm1heCgwLCBtLm1yKSwgbWF4UCk7XG4gIGNvbnN0IHlNQyA9IHN5KG0ubWMsIG1heFApO1xuXG4gIHJldHVybiBgXG4gICAgPHN2ZyB2aWV3Qm94PVwiMCAwICR7V30gJHtIfVwiIHhtbG5zPVwiaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmdcIj5cbiAgICAgICR7YnVpbGRBeGVzKG1heFEsIG1heFAsICdPdXRwdXQgUSAoY3Vwcy9kYXkpJyl9XG4gICAgICAke3Byb2ZpdFJlY3R9XG4gICAgICA8cGF0aCBkPVwiJHtwb2x5bGluZVBhdGgoZFB0cyl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMi40XCIvPlxuICAgICAgPHBhdGggZD1cIiR7cG9seWxpbmVQYXRoKG1yUHRzKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiMyZGQ0YmZcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjUsM1wiLz5cbiAgICAgIDxwYXRoIGQ9XCIke3BvbHlsaW5lUGF0aChhdGNQdHMpfVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI2E3OGJmYVwiIHN0cm9rZS13aWR0aD1cIjEuOVwiLz5cbiAgICAgIDxwYXRoIGQ9XCIke3BvbHlsaW5lUGF0aChtY1B0cyl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZjU5ZTBiXCIgc3Ryb2tlLXdpZHRoPVwiMi40XCIvPlxuXG4gICAgICA8IS0tIFZlcnRpY2FsIGd1aWRlIC0tPlxuICAgICAgPGxpbmUgeDE9XCIke3hRLnRvRml4ZWQoMSl9XCIgeTE9XCIke1BBRF9UfVwiIHgyPVwiJHt4US50b0ZpeGVkKDEpfVwiIHkyPVwiJHtQQURfVCArIFBIfVwiIHN0cm9rZT1cInJnYmEoMjQ4LDI1MCwyNTIsMC4zNSlcIiBzdHJva2UtZGFzaGFycmF5PVwiMywzXCIvPlxuXG4gICAgICA8IS0tIE1SPU1DIHRhcmdldCByaW5nIC0tPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7c3gobS5vcHRRdHksIG1heFEpLnRvRml4ZWQoMSl9XCIgY3k9XCIke3N5KGNhZmVNQyhtLm9wdFF0eSksIG1heFApLnRvRml4ZWQoMSl9XCIgcj1cIjQuNVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiIzM0ZDM5OVwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG5cbiAgICAgIDxjaXJjbGUgY3g9XCIke3hRLnRvRml4ZWQoMSl9XCIgY3k9XCIke3lNUi50b0ZpeGVkKDEpfVwiIHI9XCI0XCIgZmlsbD1cIiMyZGQ0YmZcIiBzdHJva2U9XCIjMGYxNzJhXCIgc3Ryb2tlLXdpZHRoPVwiMS4zXCIvPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7eFEudG9GaXhlZCgxKX1cIiBjeT1cIiR7eU1DLnRvRml4ZWQoMSl9XCIgcj1cIjRcIiBmaWxsPVwiI2Y1OWUwYlwiIHN0cm9rZT1cIiMwZjE3MmFcIiBzdHJva2Utd2lkdGg9XCIxLjNcIi8+XG4gICAgICA8Y2lyY2xlIGN4PVwiJHt4US50b0ZpeGVkKDEpfVwiIGN5PVwiJHt5UC50b0ZpeGVkKDEpfVwiIHI9XCI1LjVcIiBmaWxsPVwiIzM4YmRmOFwiIHN0cm9rZT1cIiNmZmZmZmZcIiBzdHJva2Utd2lkdGg9XCIxLjhcIi8+XG4gICAgPC9zdmc+XG4gIGA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJXYXRlckNoYXJ0KG06IFdhdGVyTWV0cmljcyk6IHN0cmluZyB7XG4gIGNvbnN0IG1heFEgPSA5MDtcbiAgY29uc3QgbWF4UCA9IDIyO1xuXG4gIGNvbnN0IGRQdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW107XG4gIGNvbnN0IG1yUHRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtdO1xuICBjb25zdCBtY1B0czogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXTtcbiAgY29uc3QgYXRjUHRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtdO1xuXG4gIGZvciAobGV0IHEgPSAwOyBxIDw9IG1heFE7IHEgKz0gMikge1xuICAgIGNvbnN0IHBEID0gd2F0ZXJEZW1hbmRQKHEpO1xuICAgIGlmIChwRCA+PSAwICYmIHBEIDw9IG1heFApIGRQdHMucHVzaChbc3gocSwgbWF4USksIHN5KHBELCBtYXhQKV0pO1xuICAgIGNvbnN0IG1yID0gd2F0ZXJNUihxKTtcbiAgICBpZiAobXIgPj0gMCAmJiBtciA8PSBtYXhQKSBtclB0cy5wdXNoKFtzeChxLCBtYXhRKSwgc3kobXIsIG1heFApXSk7XG4gICAgbWNQdHMucHVzaChbc3gocSwgbWF4USksIHN5KHdhdGVyTUMocSksIG1heFApXSk7XG4gICAgaWYgKHEgPj0gMTIpIHtcbiAgICAgIGNvbnN0IGF0YyA9IHdhdGVyQVRDKHEpO1xuICAgICAgaWYgKGF0YyA8PSBtYXhQKSBhdGNQdHMucHVzaChbc3gocSwgbWF4USksIHN5KGF0YywgbWF4UCldKTtcbiAgICB9XG4gIH1cblxuICAvLyBDb25zdW1lciBTdXJwbHVzIHBvbHlnb24gKGFib3ZlIHByaWNlIGxpbmUsIGJlbG93IGRlbWFuZCwgMC4ucXR5KVxuICBjb25zdCBjc1BvbHkgPSBgJHtzeCgwLCBtYXhRKS50b0ZpeGVkKDEpfSwke3N5KDIwLCBtYXhQKS50b0ZpeGVkKDEpfSAke3N4KG0ucXR5LCBtYXhRKS50b0ZpeGVkKDEpfSwke3N5KHdhdGVyRGVtYW5kUChtLnF0eSksIG1heFApLnRvRml4ZWQoMSl9ICR7c3gobS5xdHksIG1heFEpLnRvRml4ZWQoMSl9LCR7c3kobS5wcmljZSwgbWF4UCkudG9GaXhlZCgxKX0gJHtzeCgwLCBtYXhRKS50b0ZpeGVkKDEpfSwke3N5KG0ucHJpY2UsIG1heFApLnRvRml4ZWQoMSl9YDtcblxuICAvLyBEZWFkd2VpZ2h0IExvc3MgdHJpYW5nbGUgYmV0d2VlbiBxdHkgYW5kIG9wdFNvY2lhbFF0eSAoNjApXG4gIGxldCBkd2xQb2x5ID0gJyc7XG4gIGlmIChtLmRlYWR3ZWlnaHRMb3NzID4gMC41KSB7XG4gICAgY29uc3QgeDEgPSBzeChtLnF0eSwgbWF4USk7XG4gICAgY29uc3QgeDIgPSBzeChtLm9wdFNvY2lhbFF0eSwgbWF4USk7XG4gICAgY29uc3QgeUQxID0gc3kod2F0ZXJEZW1hbmRQKG0ucXR5KSwgbWF4UCk7XG4gICAgY29uc3QgeU1DMSA9IHN5KHdhdGVyTUMobS5xdHkpLCBtYXhQKTtcbiAgICBjb25zdCB5RXEgPSBzeSh3YXRlckRlbWFuZFAobS5vcHRTb2NpYWxRdHkpLCBtYXhQKTtcbiAgICBkd2xQb2x5ID0gYDxwb2x5Z29uIHBvaW50cz1cIiR7eDEudG9GaXhlZCgxKX0sJHt5RDEudG9GaXhlZCgxKX0gJHt4MS50b0ZpeGVkKDEpfSwke3lNQzEudG9GaXhlZCgxKX0gJHt4Mi50b0ZpeGVkKDEpfSwke3lFcS50b0ZpeGVkKDEpfVwiIGZpbGw9XCJyZ2JhKDI0NCw2Myw5NCwwLjM0KVwiIHN0cm9rZT1cIiNmYjcxODVcIiBzdHJva2Utd2lkdGg9XCIxXCIvPmA7XG4gIH1cblxuICAvLyBQcm9maXQgcmVjdGFuZ2xlXG4gIGNvbnN0IHgwID0gc3goMCwgbWF4USk7XG4gIGNvbnN0IHhRID0gc3gobS5xdHksIG1heFEpO1xuICBjb25zdCB5UCA9IHN5KG0ucHJpY2UsIG1heFApO1xuICBjb25zdCB5QVRDID0gc3koTWF0aC5taW4obWF4UCwgbS5hdGMpLCBtYXhQKTtcbiAgY29uc3QgcHJvZkZpbGwgPSBtLnByb2ZpdCA+PSAwID8gJ3JnYmEoNTYsMTg5LDI0OCwwLjE4KScgOiAncmdiYSgyNDQsNjMsOTQsMC4yMiknO1xuICBjb25zdCBwcm9mUmVjdCA9IGA8cmVjdCB4PVwiJHt4MC50b0ZpeGVkKDEpfVwiIHk9XCIke01hdGgubWluKHlQLCB5QVRDKS50b0ZpeGVkKDEpfVwiIHdpZHRoPVwiJHsoeFEgLSB4MCkudG9GaXhlZCgxKX1cIiBoZWlnaHQ9XCIke01hdGguYWJzKHlBVEMgLSB5UCkudG9GaXhlZCgxKX1cIiBmaWxsPVwiJHtwcm9mRmlsbH1cIi8+YDtcblxuICBjb25zdCB5Q2FwID0gc3kobS5jYXBQcmljZSwgbWF4UCk7XG5cbiAgcmV0dXJuIGBcbiAgICA8c3ZnIHZpZXdCb3g9XCIwIDAgJHtXfSAke0h9XCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiPlxuICAgICAgJHtidWlsZEF4ZXMobWF4USwgbWF4UCwgJ091dHB1dCBRIChNTC9kYXkpJyl9XG4gICAgICA8IS0tIENvbnN1bWVyIFN1cnBsdXMgLS0+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIke2NzUG9seX1cIiBmaWxsPVwicmdiYSgxNiwxODUsMTI5LDAuMjQpXCIvPlxuICAgICAgPCEtLSBQcm9maXQgLyBMb3NzIC0tPlxuICAgICAgJHtwcm9mUmVjdH1cbiAgICAgIDwhLS0gRGVhZHdlaWdodCBMb3NzIC0tPlxuICAgICAgJHtkd2xQb2x5fVxuXG4gICAgICA8cGF0aCBkPVwiJHtwb2x5bGluZVBhdGgoZFB0cyl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMi40XCIvPlxuICAgICAgPHBhdGggZD1cIiR7cG9seWxpbmVQYXRoKG1yUHRzKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiMyZGQ0YmZcIiBzdHJva2Utd2lkdGg9XCIxLjlcIiBzdHJva2UtZGFzaGFycmF5PVwiNSwzXCIvPlxuICAgICAgPHBhdGggZD1cIiR7cG9seWxpbmVQYXRoKGF0Y1B0cyl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjYTc4YmZhXCIgc3Ryb2tlLXdpZHRoPVwiMS44XCIvPlxuICAgICAgPHBhdGggZD1cIiR7cG9seWxpbmVQYXRoKG1jUHRzKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNmNTllMGJcIiBzdHJva2Utd2lkdGg9XCIyLjRcIi8+XG5cbiAgICAgICR7XG4gICAgICAgIG0ucmVndWxhdG9yQ2FwXG4gICAgICAgICAgPyBgPGxpbmUgeDE9XCIke1BBRF9MfVwiIHkxPVwiJHt5Q2FwLnRvRml4ZWQoMSl9XCIgeDI9XCIke1cgLSBQQURfUn1cIiB5Mj1cIiR7eUNhcC50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cIiMzNGQzOTlcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjYsM1wiLz5cbiAgICAgICAgICAgICA8dGV4dCB4PVwiJHtXIC0gUEFEX1IgLSA0fVwiIHk9XCIkeyh5Q2FwIC0gNCkudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiIGZpbGw9XCIjMzRkMzk5XCIgZm9udC1zaXplPVwiOS41XCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiPlJlZ3VsYXRvciBDYXAgKCQ4KTwvdGV4dD5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuXG4gICAgICA8bGluZSB4MT1cIiR7eFEudG9GaXhlZCgxKX1cIiB5MT1cIiR7UEFEX1R9XCIgeDI9XCIke3hRLnRvRml4ZWQoMSl9XCIgeTI9XCIke1BBRF9UICsgUEh9XCIgc3Ryb2tlPVwicmdiYSgyNDgsMjUwLDI1MiwwLjM1KVwiIHN0cm9rZS1kYXNoYXJyYXk9XCIzLDNcIi8+XG4gICAgICA8Y2lyY2xlIGN4PVwiJHt4US50b0ZpeGVkKDEpfVwiIGN5PVwiJHt5UC50b0ZpeGVkKDEpfVwiIHI9XCI1LjVcIiBmaWxsPVwiIzM4YmRmOFwiIHN0cm9rZT1cIiNmZmZmZmZcIiBzdHJva2Utd2lkdGg9XCIxLjhcIi8+XG4gICAgPC9zdmc+XG4gIGA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJBaXJsaW5lTWF0cml4KFxuICBtOiBBaXJsaW5lTWV0cmljcyxcbiAgb25TZWxlY3RDZWxsOiAocDogQWlybGluZVN0cmF0ZWd5LCByOiBBaXJsaW5lU3RyYXRlZ3kpID0+IHZvaWRcbik6IEhUTUxFbGVtZW50IHtcbiAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICB3cmFwLmNsYXNzTmFtZSA9ICdtYXRyaXgtd3JhcCc7XG5cbiAgY29uc3QgZ3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICBncmlkLmNsYXNzTmFtZSA9ICdtYXRyaXgtZ3JpZCc7XG5cbiAgY29uc3QgY29ybmVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gIGNvcm5lci5jbGFzc05hbWUgPSAnbWF0cml4LWhlYWQnO1xuICBjb3JuZXIuaW5uZXJIVE1MID0gYDxzcGFuPllvdSBcXFxcIFJpdmFsPC9zcGFuPjxzbWFsbD5Qcm9maXQgKCRLKTwvc21hbGw+YDtcbiAgZ3JpZC5hcHBlbmRDaGlsZChjb3JuZXIpO1xuXG4gIGNvbnN0IGNvbEhpZ2ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgY29sSGlnaC5jbGFzc05hbWUgPSAnbWF0cml4LWhlYWQnO1xuICBjb2xIaWdoLmlubmVySFRNTCA9IGA8c3BhbiBzdHlsZT1cImNvbG9yOiNmYjkyM2NcIj5Ta3lWZXggSGlnaDwvc3Bhbj48c21hbGw+JDMyMCBGYXJlPC9zbWFsbD5gO1xuICBncmlkLmFwcGVuZENoaWxkKGNvbEhpZ2gpO1xuXG4gIGNvbnN0IGNvbExvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICBjb2xMb3cuY2xhc3NOYW1lID0gJ21hdHJpeC1oZWFkJztcbiAgY29sTG93LmlubmVySFRNTCA9IGA8c3BhbiBzdHlsZT1cImNvbG9yOiNmYjkyM2NcIj5Ta3lWZXggRGlzY291bnQ8L3NwYW4+PHNtYWxsPiQyMDAgRmFyZTwvc21hbGw+YDtcbiAgZ3JpZC5hcHBlbmRDaGlsZChjb2xMb3cpO1xuXG4gIGNvbnN0IHJvd3M6IEFycmF5PHsgc3RyYXQ6IEFpcmxpbmVTdHJhdGVneTsgdGl0bGU6IHN0cmluZzsgc3ViOiBzdHJpbmcgfT4gPSBbXG4gICAgeyBzdHJhdDogJ2hpZ2gnLCB0aXRsZTogJ0Flcm9QdWxzZSBIaWdoJywgc3ViOiAnJDMyMCBGYXJlJyB9LFxuICAgIHsgc3RyYXQ6ICdsb3cnLCB0aXRsZTogJ0Flcm9QdWxzZSBEaXNjb3VudCcsIHN1YjogJyQyMDAgRmFyZScgfSxcbiAgXTtcblxuICBmb3IgKGNvbnN0IHJvdyBvZiByb3dzKSB7XG4gICAgY29uc3QgcmggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICByaC5jbGFzc05hbWUgPSAnbWF0cml4LWhlYWQnO1xuICAgIHJoLmlubmVySFRNTCA9IGA8c3BhbiBzdHlsZT1cImNvbG9yOiMzOGJkZjhcIj4ke3Jvdy50aXRsZX08L3NwYW4+PHNtYWxsPiR7cm93LnN1Yn08L3NtYWxsPmA7XG4gICAgZ3JpZC5hcHBlbmRDaGlsZChyaCk7XG5cbiAgICBmb3IgKGNvbnN0IHJTdHJhdCBvZiBbJ2hpZ2gnLCAnbG93J10gYXMgQWlybGluZVN0cmF0ZWd5W10pIHtcbiAgICAgIGNvbnN0IGNlbGwgPSBtLmNlbGxzLmZpbmQoKGMpID0+IGMucGxheWVyID09PSByb3cuc3RyYXQgJiYgYy5yaXZhbCA9PT0gclN0cmF0KSE7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ21hdHJpeC1jZWxsJztcbiAgICAgIGlmIChtLnBsYXllclN0cmF0ZWd5ID09PSByb3cuc3RyYXQgJiYgbS5yaXZhbFN0cmF0ZWd5ID09PSByU3RyYXQpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG4gICAgICB9XG4gICAgICBpZiAoY2VsbC5pc05hc2gpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ25hc2gnKTtcbiAgICAgIH1cbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjZWxsLXBheW9mZnNcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBheS15b3VcIj4kJHtjZWxsLnBsYXllclBheW9mZn1LPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6IzY0NzQ4YlwiPi88L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYXktcml2YWxcIj4kJHtjZWxsLnJpdmFsUGF5b2ZmfUs8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2VsbC10YWcgJHtjZWxsLmlzTmFzaCA/ICduYXNoLXRhZycgOiAnJ31cIj4ke2NlbGwuaXNOYXNoID8gJ1x1MjYwNSBOYXNoIEVxLicgOiBjZWxsLmxhYmVsfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9uU2VsZWN0Q2VsbChyb3cuc3RyYXQsIHJTdHJhdCkpO1xuICAgICAgZ3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHdyYXAuYXBwZW5kQ2hpbGQoZ3JpZCk7XG4gIHJldHVybiB3cmFwO1xufVxuIiwgImltcG9ydCB7XG4gIGlzQXVkaW9NdXRlZCxcbiAgcGxheUFsZXJ0LFxuICBwbGF5Q2FzaCxcbiAgcGxheU1hc3RlcnksXG4gIHBsYXlUYWIsXG4gIHBsYXlUaWNrLFxuICBwbGF5VG9nZ2xlLFxuICB0b2dnbGVBdWRpb011dGUsXG4gIHVubG9ja0FuZFN0YXJ0QmdtLFxufSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQge1xuICBGQVJNX01BUktFVF9QUklDRSxcbiAgRkFSTV9NQVhfUVRZLFxuICBjYWxjQWlybGluZU1ldHJpY3MsXG4gIGNhbGNDYWZlTWV0cmljcyxcbiAgY2FsY0Zhcm1NZXRyaWNzLFxuICBjYWxjV2F0ZXJNZXRyaWNzLFxufSBmcm9tICcuLi9lY29ub21pY3MnO1xuaW1wb3J0IHsgU3RvcmVmcm9udFNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1N0b3JlZnJvbnRTY2VuZSc7XG5pbXBvcnQgeyBBaXJsaW5lU3RyYXRlZ3ksIEVtcGlyZVN0YXRlLCBNYXJrZXRJZCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIHJlbmRlckFpcmxpbmVNYXRyaXgsXG4gIHJlbmRlckNhZmVDaGFydCxcbiAgcmVuZGVyRmFybUNoYXJ0LFxuICByZW5kZXJXYXRlckNoYXJ0LFxufSBmcm9tICcuL2NoYXJ0cyc7XG5cbmNvbnN0IE1BUktFVF9NRVRBOiBSZWNvcmQ8XG4gIE1hcmtldElkLFxuICB7IG5hbWU6IHN0cmluZzsgdGFnOiBzdHJpbmc7IHN1YnRpdGxlOiBzdHJpbmc7IGJyaWVmOiBzdHJpbmcgfVxuPiA9IHtcbiAgZmFybToge1xuICAgIG5hbWU6ICdHb2xkZW4gQWNyZSBXaGVhdCBGYXJtJyxcbiAgICB0YWc6ICdQZXJmZWN0IENvbXBldGl0aW9uJyxcbiAgICBzdWJ0aXRsZTogJ1ByaWNlLXRha2VyIG1hcmtldDogaWRlbnRpY2FsIHdoZWF0LCBob3Jpem9udGFsIERlbWFuZCA9IE1SID0gJDguMDAuJyxcbiAgICBicmllZjpcbiAgICAgICdNYW55IHNlbGxlcnMgb2ZmZXIgaWRlbnRpY2FsIGJ1c2hlbHMgYXQgdGhlICQ4LjAwIGVxdWlsaWJyaXVtIHByaWNlLiBSYWlzaW5nIHByaWNlIGFib3ZlICQ4LjAwIGRyb3BzIHNhbGVzIHRvICQwIGltbWVkaWF0ZWx5LiBNYXhpbWl6ZSBwcm9maXQgYnkgc2V0dGluZyBPdXRwdXQgd2hlcmUgTVIgPSBNQyAoUSA9IDUwIGJ1KS4nLFxuICB9LFxuICBjYWZlOiB7XG4gICAgbmFtZTogJ1JvYXN0ICYgSGVhcnRoIENhZmUnLFxuICAgIHRhZzogJ01vbm9wb2xpc3RpYyBDb21wZXRpdGlvbicsXG4gICAgc3VidGl0bGU6ICdEaWZmZXJlbnRpYXRlZCBicmFuZDogbG95YWwgcmVndWxhcnMgc3RheSB3aGlsZSBjYXN1YWwgdHJhZmZpYyByZWFjdHMgdG8gcHJpY2UuJyxcbiAgICBicmllZjpcbiAgICAgICdCcmFuZCBkaWZmZXJlbnRpYXRpb24gZ2l2ZXMgeW91IGEgZG93bndhcmQtc2xvcGluZyBEZW1hbmQgY3VydmUuIEJhbGFuY2UgbWFyZ2luIHZzLiB2b2x1bWUgYXQgTVIgPSBNQy4gQXJ0aXNhbiBSb2FzdGVyeSBib29zdHMgbG95YWwgcmVndWxhcnM7IE1vcm5pbmcgUnVzaCBzaGlmdHMgZGVtYW5kIGhpZ2hlci4nLFxuICB9LFxuICBhaXJsaW5lOiB7XG4gICAgbmFtZTogJ0Flcm9QdWxzZSBBaXIgdnMuIFNreVZleCcsXG4gICAgdGFnOiAnT2xpZ29wb2x5IER1b3BvbHknLFxuICAgIHN1YnRpdGxlOiAnU3RyYXRlZ2ljIGludGVyZGVwZW5kZW5jZTogcml2YWwgcHJpY2luZyBzaGFwZXMgeW91ciBwYXlvZmYgaW4gYSAyXHUwMEQ3MiBnYW1lLicsXG4gICAgYnJpZWY6XG4gICAgICAnSW4gYSBkdW9wb2x5LCBlYWNoIGZpcm0gY29uc2lkZXJzIGl0cyByaXZhbFx1MjAxOXMgYmVzdCByZXNwb25zZS4gSGlnaCBmYXJlcyBlYXJuICQxODBLIGVhY2gsIHlldCBjdXR0aW5nIGZhcmVzIHRvICQyMDAgaXMgYSBkb21pbmFudCBzdHJhdGVneVx1MjAxNGxvY2tpbmcgYm90aCBhaXJsaW5lcyBpbnRvIHRoZSAoJDExMEssICQxMTBLKSBOYXNoIEVxdWlsaWJyaXVtLicsXG4gIH0sXG4gIHdhdGVyOiB7XG4gICAgbmFtZTogJ0FxdWFHcmlkIE11bmljaXBhbCBXYXRlcicsXG4gICAgdGFnOiAnUmVndWxhdGVkIE1vbm9wb2x5JyxcbiAgICBzdWJ0aXRsZTogJ1NvbGUgdXRpbGl0eSBzdXBwbGllcjogY29tcGFyZSBNb25vcG9seSBNUiA9IE1DIGFnYWluc3QgUmVndWxhdGVkIFAgPSBNQy4nLFxuICAgIGJyaWVmOlxuICAgICAgJ0FuIHVuY29uc3RyYWluZWQgbW9ub3BvbHkgcmVzdHJpY3RzIG91dHB1dCB0byBNUiA9IE1DIChRID0gMzYgTUwsICQxMi44MCksIGVhcm5pbmcgaGlnaCBwcm9maXQgYnV0IGNyZWF0aW5nIERlYWR3ZWlnaHQgTG9zcy4gRW5hYmxpbmcgdGhlIFJlZ3VsYXRvciBDYXAgKCQ4LjAwKSByZXN0b3JlcyBzb2NpYWxseSBvcHRpbWFsIGZsb3cgKFEgPSA2MCBNTCwgJDAgRFdMKS4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNsYXNzIERhc2hib2FyZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHN0YXRlOiBFbXBpcmVTdGF0ZTtcbiAgcHJpdmF0ZSBzY2VuZT86IFN0b3JlZnJvbnRTY2VuZTtcbiAgcHJpdmF0ZSBvblNhdmU/OiAoc3RhdGU6IEVtcGlyZVN0YXRlKSA9PiB2b2lkO1xuICBwcml2YXRlIHRvYXN0VGltZXI/OiBudW1iZXI7XG4gIHByaXZhdGUgbGFzdEZhcm1aZXJvID0gZmFsc2U7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0YWJCdXR0b25zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0b3JlLXRhYicpKTtcbiAgcHJpdmF0ZSBodWRNYXN0ZXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1tYXN0ZXJ5JykhO1xuICBwcml2YXRlIGh1ZFByb2ZpdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZml0JykhO1xuICBwcml2YXRlIGJ0bkJyaWVmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1icmllZicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBicmllZk1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLW1vZGFsJykhO1xuICBwcml2YXRlIGJyaWVmTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZi1saXN0JykhO1xuICBwcml2YXRlIGJ0bkNsb3NlQnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWJyaWVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLW5hbWUnKSE7XG4gIHByaXZhdGUgc3RhZ2VUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtdGFnJykhO1xuICBwcml2YXRlIHN0YWdlU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2Utc3VidGl0bGUnKSE7XG4gIHByaXZhdGUgdHJhZmZpY1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJhZmZpYy1waWxsJykhO1xuICBwcml2YXRlIHRyYWZmaWNUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyYWZmaWMtdGV4dCcpITtcbiAgcHJpdmF0ZSBrcGlHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2twaS1ncmlkJykhO1xuICBwcml2YXRlIHZpc3VhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Zpc3VhbC10aXRsZScpITtcbiAgcHJpdmF0ZSB2aXN1YWxMZWdlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlzdWFsLWxlZ2VuZCcpITtcbiAgcHJpdmF0ZSBjaGFydEhvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhcnQtaG9zdCcpITtcbiAgcHJpdmF0ZSBjb250cm9sc0hvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbHMtaG9zdCcpITtcbiAgcHJpdmF0ZSBpbnNpZ2h0Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc2lnaHQtYm94JykhO1xuICBwcml2YXRlIGJ0bkxvY2tEYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvY2stZGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxTdGF0ZTogRW1waXJlU3RhdGUsIG9uU2F2ZT86IChzdGF0ZTogRW1waXJlU3RhdGUpID0+IHZvaWQpIHtcbiAgICB0aGlzLnN0YXRlID0gaW5pdGlhbFN0YXRlO1xuICAgIHRoaXMub25TYXZlID0gb25TYXZlO1xuICAgIHRoaXMuYmluZFN0YXRpY0V2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgYXR0YWNoU2NlbmUoc2NlbmU6IFN0b3JlZnJvbnRTY2VuZSk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLnNjZW5lLnNldFRpdGxlTW9kZSh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5zeW5jU2NlbmUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZSgpOiBFbXBpcmVTdGF0ZSB7XG4gICAgcmV0dXJuIHRoaXMuc3RhdGU7XG4gIH1cblxuICBwdWJsaWMgZ2V0TWFzdGVyeUNvdW50KCk6IG51bWJlciB7XG4gICAgY29uc3QgbSA9IHRoaXMuc3RhdGUubWFzdGVyeTtcbiAgICByZXR1cm4gW20uZmFybSwgbS5jYWZlLCBtLmFpcmxpbmUsIG0ud2F0ZXJdLmZpbHRlcihCb29sZWFuKS5sZW5ndGg7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBwbGF5VGFiKCk7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zY2VuZT8uc2V0VGl0bGVNb2RlKGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdE1hcmtldChtYXJrZXQ6IE1hcmtldElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuYWN0aXZlTWFya2V0ID09PSBtYXJrZXQpIHJldHVybjtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHBsYXlUYWIoKTtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1hcmtldCA9IG1hcmtldDtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIGxvY2tJbkRheSgpOiB2b2lkIHtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc3RhdGUuZGF5c1NpbXVsYXRlZCArPSAxO1xuXG4gICAgY29uc3QgbUlkID0gdGhpcy5zdGF0ZS5hY3RpdmVNYXJrZXQ7XG4gICAgbGV0IGRheVByb2ZpdCA9IDA7XG4gICAgbGV0IG5ld2x5TWFzdGVyZWQgPSBmYWxzZTtcbiAgICBsZXQgdG9hc3RNc2cgPSAnJztcbiAgICBsZXQgaXNXYXJuID0gZmFsc2U7XG5cbiAgICBpZiAobUlkID09PSAnZmFybScpIHtcbiAgICAgIGNvbnN0IG0gPSBjYWxjRmFybU1ldHJpY3ModGhpcy5zdGF0ZS5mYXJtKTtcbiAgICAgIGRheVByb2ZpdCA9IE1hdGgucm91bmQobS5wcm9maXQpO1xuICAgICAgaWYgKG0uemVyb1NhbGVzKSB7XG4gICAgICAgIGlzV2FybiA9IHRydWU7XG4gICAgICAgIHBsYXlBbGVydCgpO1xuICAgICAgICB0b2FzdE1zZyA9IGBEYXkgJHt0aGlzLnN0YXRlLmRheXNTaW11bGF0ZWR9OiAkMCBzYWxlcyEgUHJpY2UgPiAkOC4wMCBkcm92ZSBidXllcnMgdG8gcml2YWxzIChMb3NzICQke01hdGguYWJzKGRheVByb2ZpdCl9KS5gO1xuICAgICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyRGF5Q2VsZWJyYXRpb24oJyQwIFNBTEVTIScsICcjZmI3MTg1Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAobS5pc09wdGltYWwgJiYgIXRoaXMuc3RhdGUubWFzdGVyeS5mYXJtKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5tYXN0ZXJ5LmZhcm0gPSB0cnVlO1xuICAgICAgICAgIG5ld2x5TWFzdGVyZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIHRvYXN0TXNnID0gbS5pc09wdGltYWxcbiAgICAgICAgICA/IGBEYXkgJHt0aGlzLnN0YXRlLmRheXNTaW11bGF0ZWR9OiBPcHRpbWFsIE1SID0gTUMgbG9ja2VkISArJCR7ZGF5UHJvZml0fSBwcm9maXQuYFxuICAgICAgICAgIDogYERheSAke3RoaXMuc3RhdGUuZGF5c1NpbXVsYXRlZH06IFNpbXVsYXRlZCBXaGVhdCBGYXJtICgke2RheVByb2ZpdCA+PSAwID8gJysnIDogJyd9JCR7ZGF5UHJvZml0fSkuYDtcbiAgICAgICAgdGhpcy5zY2VuZT8udHJpZ2dlckRheUNlbGVicmF0aW9uKGAke2RheVByb2ZpdCA+PSAwID8gJysnIDogJyd9JCR7ZGF5UHJvZml0fWAsIGRheVByb2ZpdCA+PSAwID8gJyMzNGQzOTknIDogJyNmYjcxODUnKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKG1JZCA9PT0gJ2NhZmUnKSB7XG4gICAgICBjb25zdCBtID0gY2FsY0NhZmVNZXRyaWNzKHRoaXMuc3RhdGUuY2FmZSk7XG4gICAgICBkYXlQcm9maXQgPSBNYXRoLnJvdW5kKG0ucHJvZml0KTtcbiAgICAgIGlmIChtLmlzT3B0aW1hbCAmJiAhdGhpcy5zdGF0ZS5tYXN0ZXJ5LmNhZmUpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5tYXN0ZXJ5LmNhZmUgPSB0cnVlO1xuICAgICAgICBuZXdseU1hc3RlcmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRvYXN0TXNnID0gbS5pc09wdGltYWxcbiAgICAgICAgPyBgRGF5ICR7dGhpcy5zdGF0ZS5kYXlzU2ltdWxhdGVkfTogQ2FmZSBNUiA9IE1DIHN3ZWV0IHNwb3QhICskJHtkYXlQcm9maXR9IHByb2ZpdC5gXG4gICAgICAgIDogYERheSAke3RoaXMuc3RhdGUuZGF5c1NpbXVsYXRlZH06IFNlcnZlZCAke20ucXR5fSBjdXBzICgke2RheVByb2ZpdCA+PSAwID8gJysnIDogJyd9JCR7ZGF5UHJvZml0fSkuYDtcbiAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJEYXlDZWxlYnJhdGlvbihgJHtkYXlQcm9maXQgPj0gMCA/ICcrJyA6ICcnfSQke2RheVByb2ZpdH1gLCBkYXlQcm9maXQgPj0gMCA/ICcjMzRkMzk5JyA6ICcjZmI3MTg1Jyk7XG4gICAgfSBlbHNlIGlmIChtSWQgPT09ICdhaXJsaW5lJykge1xuICAgICAgY29uc3QgbSA9IGNhbGNBaXJsaW5lTWV0cmljcyh0aGlzLnN0YXRlLmFpcmxpbmUpO1xuICAgICAgZGF5UHJvZml0ID0gbS5wbGF5ZXJQYXlvZmY7IC8vIGluICRLLCBhZGRlZCBhcyBzY29yZSBwb2ludHNcbiAgICAgIGlmIChtLmlzTmFzaCAmJiAhdGhpcy5zdGF0ZS5tYXN0ZXJ5LmFpcmxpbmUpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5tYXN0ZXJ5LmFpcmxpbmUgPSB0cnVlO1xuICAgICAgICBuZXdseU1hc3RlcmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRvYXN0TXNnID0gbS5pc05hc2hcbiAgICAgICAgPyBgRGF5ICR7dGhpcy5zdGF0ZS5kYXlzU2ltdWxhdGVkfTogTmFzaCBFcXVpbGlicml1bSBsb2NrZWQhICskJHtkYXlQcm9maXR9SyBwcm9maXQuYFxuICAgICAgICA6IGBEYXkgJHt0aGlzLnN0YXRlLmRheXNTaW11bGF0ZWR9OiBEdW9wb2x5IG91dGNvbWUgXHUyMDE0ICskJHtkYXlQcm9maXR9SyB2cyBSaXZhbCAkJHttLnJpdmFsUGF5b2ZmfUsuYDtcbiAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJEYXlDZWxlYnJhdGlvbihtLmlzTmFzaCA/ICdOQVNIIEVRICskMTEwSycgOiBgKyQke2RheVByb2ZpdH1LYCwgJyMzOGJkZjgnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbSA9IGNhbGNXYXRlck1ldHJpY3ModGhpcy5zdGF0ZS53YXRlcik7XG4gICAgICBkYXlQcm9maXQgPSBNYXRoLnJvdW5kKG0ucHJvZml0KTtcbiAgICAgIGlmIChtLnJlZ3VsYXRvckNhcCkgdGhpcy5zdGF0ZS53YXRlci50ZXN0ZWRSZWd1bGF0ZWQgPSB0cnVlO1xuICAgICAgZWxzZSB0aGlzLnN0YXRlLndhdGVyLnRlc3RlZFVuY29uc3RyYWluZWQgPSB0cnVlO1xuXG4gICAgICBpZiAobS5pc09wdGltYWwgJiYgIXRoaXMuc3RhdGUubWFzdGVyeS53YXRlcikge1xuICAgICAgICB0aGlzLnN0YXRlLm1hc3Rlcnkud2F0ZXIgPSB0cnVlO1xuICAgICAgICBuZXdseU1hc3RlcmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRvYXN0TXNnID0gbS5yZWd1bGF0b3JDYXAgJiYgbS5pc09wdGltYWxcbiAgICAgICAgPyBgRGF5ICR7dGhpcy5zdGF0ZS5kYXlzU2ltdWxhdGVkfTogU29jaWFsbHkgT3B0aW1hbCBQID0gTUMhICQwIERXTCwgQ1MgJCR7bS5jb25zdW1lclN1cnBsdXMudG9GaXhlZCgwKX0uYFxuICAgICAgICA6IG0uaXNPcHRpbWFsXG4gICAgICAgICAgPyBgRGF5ICR7dGhpcy5zdGF0ZS5kYXlzU2ltdWxhdGVkfTogTW9ub3BvbHkgTVIgPSBNQyBsb2NrZWQhIFByb2ZpdCArJCR7ZGF5UHJvZml0fSwgRFdMICQke20uZGVhZHdlaWdodExvc3MudG9GaXhlZCgwKX0uYFxuICAgICAgICAgIDogYERheSAke3RoaXMuc3RhdGUuZGF5c1NpbXVsYXRlZH06IFdhdGVyIEdyaWQgcmFuIGF0IFEgPSAke20ucXR5fSBNTCAoUHJvZml0ICR7ZGF5UHJvZml0ID49IDAgPyAnKycgOiAnJ30kJHtkYXlQcm9maXR9KS5gO1xuICAgICAgdGhpcy5zY2VuZT8udHJpZ2dlckRheUNlbGVicmF0aW9uKFxuICAgICAgICBtLnJlZ3VsYXRvckNhcCAmJiBtLmlzT3B0aW1hbCA/ICcwIERXTCBcdTIwMjIgRlVMTCBGTE9XJyA6IGArJCR7ZGF5UHJvZml0fWAsXG4gICAgICAgICcjMzRkMzk5J1xuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLnRvdGFsUHJvZml0ICs9IGRheVByb2ZpdDtcblxuICAgIGlmIChuZXdseU1hc3RlcmVkKSB7XG4gICAgICBwbGF5TWFzdGVyeSgpO1xuICAgICAgY29uc3QgY291bnQgPSB0aGlzLmdldE1hc3RlcnlDb3VudCgpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGNvdW50ID09PSA0XG4gICAgICAgICAgPyAnRU1QSVJFIE1BU1RFUkVEISBBbGwgNCBNYXJrZXQgU3RydWN0dXJlcyBjb25xdWVyZWQhJ1xuICAgICAgICAgIDogYE1BU1RFUlkgVU5MT0NLRUQgKCR7Y291bnR9LzQpOiAke01BUktFVF9NRVRBW21JZF0udGFnfSFgLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKCFpc1dhcm4pIHtcbiAgICAgIHBsYXlDYXNoKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdCh0b2FzdE1zZywgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCh0b2FzdE1zZywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICB0aGlzLm9uU2F2ZT8uKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU3RhdGljRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5KSB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50YWJCdXR0b25zKSB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG1hcmtldCA9IGJ0bi5kYXRhc2V0Lm1hcmtldCBhcyBNYXJrZXRJZDtcbiAgICAgICAgaWYgKG1hcmtldCkgdGhpcy5zZWxlY3RNYXJrZXQobWFya2V0KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYnRuTG9ja0RheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMubG9ja0luRGF5KCkpO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRvZ2dsZUF1ZGlvTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkJyaWVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHBsYXlUYWIoKTtcbiAgICAgIHRoaXMucmVuZGVyQnJpZWZNb2RhbCgpO1xuICAgICAgdGhpcy5icmllZk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZUJyaWVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgcGxheVRhYigpO1xuICAgICAgdGhpcy5icmllZk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5icmllZk1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5icmllZk1vZGFsKSB7XG4gICAgICAgIHRoaXMuYnJpZWZNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IGlzQXVkaW9NdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlgnO1xuICAgIHRoaXMuYnRuTXV0ZS5zdHlsZS5vcGFjaXR5ID0gbXV0ZWQgPyAnMC42NScgOiAnMSc7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZywgaXNXYXJuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCBpc1dhcm4pO1xuICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnc2hvdycpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKTtcbiAgICB9LCAyODAwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQnJpZWZNb2RhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBvcmRlcjogTWFya2V0SWRbXSA9IFsnZmFybScsICdjYWZlJywgJ2FpcmxpbmUnLCAnd2F0ZXInXTtcbiAgICB0aGlzLmJyaWVmTGlzdC5pbm5lckhUTUwgPSBvcmRlclxuICAgICAgLm1hcCgoaWQpID0+IHtcbiAgICAgICAgY29uc3QgbWV0YSA9IE1BUktFVF9NRVRBW2lkXTtcbiAgICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc3RhdGUubWFzdGVyeVtpZF07XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyaWVmLWl0ZW1cIj5cbiAgICAgICAgICAgIDxoND5cbiAgICAgICAgICAgICAgPHNwYW4+JHttZXRhLm5hbWV9IFx1MjAxNCAke21ldGEudGFnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjoke2RvbmUgPyAnIzM0ZDM5OScgOiAnIzk0YTNiOCd9XCI+JHtkb25lID8gJ1x1MjYwNSBNYXN0ZXJlZCcgOiAnSW4gUHJvZ3Jlc3MnfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvaDQ+XG4gICAgICAgICAgICA8cD4ke21ldGEuYnJpZWZ9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IG1JZCA9IHRoaXMuc3RhdGUuYWN0aXZlTWFya2V0O1xuICAgIGNvbnN0IG1ldGEgPSBNQVJLRVRfTUVUQVttSWRdO1xuXG4gICAgLy8gVGl0bGUgb3ZlcmxheSB2aXNpYmlsaXR5XG4gICAgY29uc3QgaXNUaXRsZSA9IHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpPy5jbGFzc0xpc3QudG9nZ2xlKCdvbi10aXRsZScsIGlzVGl0bGUpO1xuXG4gICAgLy8gVG9wIGJhciB0YWJzICYgYmFkZ2VzXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50YWJCdXR0b25zKSB7XG4gICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0Lm1hcmtldCBhcyBNYXJrZXRJZDtcbiAgICAgIGNvbnN0IG1hc3RlcmVkID0gdGhpcy5zdGF0ZS5tYXN0ZXJ5W2lkXTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpZCA9PT0gbUlkKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdtYXN0ZXJlZCcsIG1hc3RlcmVkKTtcbiAgICAgIGNvbnN0IGJhZGdlID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJy50YWItYmFkZ2UnKTtcbiAgICAgIGlmIChiYWRnZSkge1xuICAgICAgICBiYWRnZS50ZXh0Q29udGVudCA9IG1hc3RlcmVkXG4gICAgICAgICAgPyAnXHUyNjA1J1xuICAgICAgICAgIDogaWQgPT09ICdmYXJtJ1xuICAgICAgICAgICAgPyAnUEMnXG4gICAgICAgICAgICA6IGlkID09PSAnY2FmZSdcbiAgICAgICAgICAgICAgPyAnTUMnXG4gICAgICAgICAgICAgIDogaWQgPT09ICdhaXJsaW5lJ1xuICAgICAgICAgICAgICAgID8gJ09MJ1xuICAgICAgICAgICAgICAgIDogJ01PJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmh1ZE1hc3RlcnkudGV4dENvbnRlbnQgPSBgJHt0aGlzLmdldE1hc3RlcnlDb3VudCgpfS80YDtcbiAgICB0aGlzLmh1ZFByb2ZpdC50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RhdGUudG90YWxQcm9maXQgPj0gMCA/ICckJyA6ICctJCd9JHtNYXRoLmFicyh0aGlzLnN0YXRlLnRvdGFsUHJvZml0KS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgdGhpcy5odWRQcm9maXQuc3R5bGUuY29sb3IgPSB0aGlzLnN0YXRlLnRvdGFsUHJvZml0ID49IDAgPyAnIzM0ZDM5OScgOiAnI2ZiNzE4NSc7XG5cbiAgICAvLyBTdGFnZSBoZWFkZXJcbiAgICB0aGlzLnN0YWdlTmFtZS50ZXh0Q29udGVudCA9IG1ldGEubmFtZTtcbiAgICB0aGlzLnN0YWdlVGFnLnRleHRDb250ZW50ID0gbWV0YS50YWc7XG4gICAgdGhpcy5zdGFnZVN1YnRpdGxlLnRleHRDb250ZW50ID0gbWV0YS5zdWJ0aXRsZTtcblxuICAgIGlmIChtSWQgPT09ICdmYXJtJykgdGhpcy5yZW5kZXJGYXJtVmlldygpO1xuICAgIGVsc2UgaWYgKG1JZCA9PT0gJ2NhZmUnKSB0aGlzLnJlbmRlckNhZmVWaWV3KCk7XG4gICAgZWxzZSBpZiAobUlkID09PSAnYWlybGluZScpIHRoaXMucmVuZGVyQWlybGluZVZpZXcoKTtcbiAgICBlbHNlIHRoaXMucmVuZGVyV2F0ZXJWaWV3KCk7XG5cbiAgICB0aGlzLnN5bmNTY2VuZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2NlbmUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lKSByZXR1cm47XG4gICAgdGhpcy5zY2VuZS5zeW5jVmlzdWFsU3RhdGUoe1xuICAgICAgbWFya2V0OiB0aGlzLnN0YXRlLmFjdGl2ZU1hcmtldCxcbiAgICAgIGZhcm06IGNhbGNGYXJtTWV0cmljcyh0aGlzLnN0YXRlLmZhcm0pLFxuICAgICAgY2FmZTogY2FsY0NhZmVNZXRyaWNzKHRoaXMuc3RhdGUuY2FmZSksXG4gICAgICBhaXJsaW5lOiBjYWxjQWlybGluZU1ldHJpY3ModGhpcy5zdGF0ZS5haXJsaW5lKSxcbiAgICAgIHdhdGVyOiBjYWxjV2F0ZXJNZXRyaWNzKHRoaXMuc3RhdGUud2F0ZXIpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRTdGF0dXNBbmRJbnNpZ2h0KHRyYWZmaWM6IHN0cmluZywgaW5zaWdodDogc3RyaW5nLCB0b25lOiAnbmV1dHJhbCcgfCAnb3B0aW1hbCcgfCAnYWxlcnQnKTogdm9pZCB7XG4gICAgdGhpcy50cmFmZmljVGV4dC50ZXh0Q29udGVudCA9IHRyYWZmaWM7XG4gICAgdGhpcy50cmFmZmljUGlsbC5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIHRvbmUgPT09ICdhbGVydCcpO1xuICAgIHRoaXMudHJhZmZpY1BpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnb3B0aW1hbCcsIHRvbmUgPT09ICdvcHRpbWFsJyk7XG5cbiAgICB0aGlzLmluc2lnaHRCb3gudGV4dENvbnRlbnQgPSBpbnNpZ2h0O1xuICAgIHRoaXMuaW5zaWdodEJveC5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIHRvbmUgPT09ICdhbGVydCcpO1xuICAgIHRoaXMuaW5zaWdodEJveC5jbGFzc0xpc3QudG9nZ2xlKCdvcHRpbWFsJywgdG9uZSA9PT0gJ29wdGltYWwnKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0S1BJcyhpdGVtczogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyB2YWx1ZTogc3RyaW5nOyBjbHM/OiBzdHJpbmcgfT4pOiB2b2lkIHtcbiAgICB0aGlzLmtwaUdyaWQuaW5uZXJIVE1MID0gaXRlbXNcbiAgICAgIC5tYXAoXG4gICAgICAgIChpdCkgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktbGFiZWxcIj4ke2l0LmxhYmVsfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktdmFsdWUgJHtpdC5jbHMgPz8gJyd9XCI+JHtpdC52YWx1ZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHNldExlZ2VuZChpdGVtczogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyBjb2xvcjogc3RyaW5nIH0+KTogdm9pZCB7XG4gICAgdGhpcy52aXN1YWxMZWdlbmQuaW5uZXJIVE1MID0gaXRlbXNcbiAgICAgIC5tYXAoXG4gICAgICAgIChpdCkgPT4gYDxzcGFuIGNsYXNzPVwibGVnZW5kLWl0ZW1cIj48c3BhbiBjbGFzcz1cImxlZ2VuZC1zd2F0Y2hcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtpdC5jb2xvcn1cIj48L3NwYW4+JHtpdC5sYWJlbH08L3NwYW4+YFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNsaWRlclJvdyhvcHRzOiB7XG4gICAgbGFiZWw6IHN0cmluZztcbiAgICB2YWx1ZVRleHQ6IHN0cmluZztcbiAgICBtaW46IG51bWJlcjtcbiAgICBtYXg6IG51bWJlcjtcbiAgICBzdGVwOiBudW1iZXI7XG4gICAgdmFsdWU6IG51bWJlcjtcbiAgICBvbkNoYW5nZTogKHY6IG51bWJlcikgPT4gdm9pZDtcbiAgfSk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICByb3cuY2xhc3NOYW1lID0gJ2NvbnRyb2wtcm93JztcblxuICAgIGNvbnN0IHRvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRvcC5jbGFzc05hbWUgPSAnY29udHJvbC10b3AnO1xuICAgIHRvcC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjb250cm9sLWxhYmVsXCI+JHtvcHRzLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImNvbnRyb2wtdmFsXCI+JHtvcHRzLnZhbHVlVGV4dH08L3NwYW4+YDtcblxuICAgIGNvbnN0IGxpbmUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBsaW5lLmNsYXNzTmFtZSA9ICdzbGlkZXItbGluZSc7XG5cbiAgICBjb25zdCBkZWMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBkZWMudHlwZSA9ICdidXR0b24nO1xuICAgIGRlYy5jbGFzc05hbWUgPSAnc3RlcC1idG4nO1xuICAgIGRlYy50ZXh0Q29udGVudCA9ICdcdTIyMTInO1xuICAgIGRlYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heChvcHRzLm1pbiwgTnVtYmVyKChvcHRzLnZhbHVlIC0gb3B0cy5zdGVwKS50b0ZpeGVkKDIpKSk7XG4gICAgICBvcHRzLm9uQ2hhbmdlKG5leHQpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgaW5wdXQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbnB1dCcpO1xuICAgIGlucHV0LnR5cGUgPSAncmFuZ2UnO1xuICAgIGlucHV0Lm1pbiA9IFN0cmluZyhvcHRzLm1pbik7XG4gICAgaW5wdXQubWF4ID0gU3RyaW5nKG9wdHMubWF4KTtcbiAgICBpbnB1dC5zdGVwID0gU3RyaW5nKG9wdHMuc3RlcCk7XG4gICAgaW5wdXQudmFsdWUgPSBTdHJpbmcob3B0cy52YWx1ZSk7XG4gICAgaW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBvcHRzLm9uQ2hhbmdlKE51bWJlcihpbnB1dC52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgaW5jID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgaW5jLnR5cGUgPSAnYnV0dG9uJztcbiAgICBpbmMuY2xhc3NOYW1lID0gJ3N0ZXAtYnRuJztcbiAgICBpbmMudGV4dENvbnRlbnQgPSAnKyc7XG4gICAgaW5jLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKG9wdHMubWF4LCBOdW1iZXIoKG9wdHMudmFsdWUgKyBvcHRzLnN0ZXApLnRvRml4ZWQoMikpKTtcbiAgICAgIG9wdHMub25DaGFuZ2UobmV4dCk7XG4gICAgfSk7XG5cbiAgICBsaW5lLmFwcGVuZChkZWMsIGlucHV0LCBpbmMpO1xuICAgIHJvdy5hcHBlbmQodG9wLCBsaW5lKTtcbiAgICByZXR1cm4gcm93O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGYXJtVmlldygpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gY2FsY0Zhcm1NZXRyaWNzKHRoaXMuc3RhdGUuZmFybSk7XG4gICAgaWYgKG0uemVyb1NhbGVzICYmICF0aGlzLmxhc3RGYXJtWmVybykge1xuICAgICAgdGhpcy5zdGF0ZS5mYXJtLnNhd1plcm9TYWxlcyA9IHRydWU7XG4gICAgICBwbGF5QWxlcnQoKTtcbiAgICB9XG4gICAgdGhpcy5sYXN0RmFybVplcm8gPSBtLnplcm9TYWxlcztcblxuICAgIHRoaXMuc2V0S1BJcyhbXG4gICAgICB7IGxhYmVsOiAnU2FsZXMnLCB2YWx1ZTogYCR7bS5zYWxlc1F0eX0gYnVgLCBjbHM6IG0uemVyb1NhbGVzID8gJ25lZycgOiAnc2t5JyB9LFxuICAgICAgeyBsYWJlbDogJ01SIC8gTUMnLCB2YWx1ZTogYCQke20ubXIudG9GaXhlZCgxKX0gLyAkJHttLm1jLnRvRml4ZWQoMSl9YCwgY2xzOiBtLmlzT3B0aW1hbCA/ICdwb3MnIDogJycgfSxcbiAgICAgIHsgbGFiZWw6ICdBVEMnLCB2YWx1ZTogYCQke20uYXRjLnRvRml4ZWQoMil9YCB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ0RhaWx5IFByb2ZpdCcsXG4gICAgICAgIHZhbHVlOiBgJHttLnByb2ZpdCA+PSAwID8gJysnIDogJy0nfSQke01hdGguYWJzKG0ucHJvZml0KS50b0ZpeGVkKDApfWAsXG4gICAgICAgIGNsczogbS5wcm9maXQgPj0gMCA/ICdwb3MnIDogJ25lZycsXG4gICAgICB9LFxuICAgIF0pO1xuXG4gICAgdGhpcy52aXN1YWxUaXRsZS50ZXh0Q29udGVudCA9ICdQZXJmZWN0IENvbXBldGl0aW9uOiBNUiA9IE1DICYgQVRDJztcbiAgICB0aGlzLnNldExlZ2VuZChbXG4gICAgICB7IGxhYmVsOiAnRD1NUiAoJDgpJywgY29sb3I6ICcjMzhiZGY4JyB9LFxuICAgICAgeyBsYWJlbDogJ01DJywgY29sb3I6ICcjZjU5ZTBiJyB9LFxuICAgICAgeyBsYWJlbDogJ0FUQycsIGNvbG9yOiAnI2E3OGJmYScgfSxcbiAgICBdKTtcbiAgICB0aGlzLmNoYXJ0SG9zdC5pbm5lckhUTUwgPSByZW5kZXJGYXJtQ2hhcnQobSk7XG5cbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5hcHBlbmRDaGlsZChcbiAgICAgIHRoaXMuYnVpbGRTbGlkZXJSb3coe1xuICAgICAgICBsYWJlbDogYFdoZWF0IFByaWNlIChNYXJrZXQgRXE6ICQke0ZBUk1fTUFSS0VUX1BSSUNFLnRvRml4ZWQoMil9KWAsXG4gICAgICAgIHZhbHVlVGV4dDogYCQke3RoaXMuc3RhdGUuZmFybS5wcmljZS50b0ZpeGVkKDIpfWAsXG4gICAgICAgIG1pbjogNSxcbiAgICAgICAgbWF4OiAxMSxcbiAgICAgICAgc3RlcDogMC4yNSxcbiAgICAgICAgdmFsdWU6IHRoaXMuc3RhdGUuZmFybS5wcmljZSxcbiAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICBwbGF5VGljaygpO1xuICAgICAgICAgIHRoaXMuc3RhdGUuZmFybS5wcmljZSA9IHY7XG4gICAgICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgKTtcbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5hcHBlbmRDaGlsZChcbiAgICAgIHRoaXMuYnVpbGRTbGlkZXJSb3coe1xuICAgICAgICBsYWJlbDogJ1doZWF0IE91dHB1dCBRdWFudGl0eSAoUSknLFxuICAgICAgICB2YWx1ZVRleHQ6IGAke3RoaXMuc3RhdGUuZmFybS5xdHl9IGJ1YCxcbiAgICAgICAgbWluOiAxMCxcbiAgICAgICAgbWF4OiBGQVJNX01BWF9RVFksXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIHZhbHVlOiB0aGlzLnN0YXRlLmZhcm0ucXR5LFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHBsYXlUaWNrKCk7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5mYXJtLnF0eSA9IHY7XG4gICAgICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgKTtcblxuICAgIHRoaXMuc2V0U3RhdHVzQW5kSW5zaWdodChtLnRyYWZmaWNTdGF0dXMsIG0uaW5zaWdodCwgbS50b25lKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FmZVZpZXcoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IGNhbGNDYWZlTWV0cmljcyh0aGlzLnN0YXRlLmNhZmUpO1xuXG4gICAgdGhpcy5zZXRLUElzKFtcbiAgICAgIHsgbGFiZWw6ICdQYXRyb25zJywgdmFsdWU6IGAke20ubG95YWxRdHl9TCArICR7bS5jYXN1YWxRdHl9Q2AsIGNsczogJ3NreScgfSxcbiAgICAgIHsgbGFiZWw6ICdNUiAvIE1DJywgdmFsdWU6IGAkJHttLm1yLnRvRml4ZWQoMSl9IC8gJCR7bS5tYy50b0ZpeGVkKDEpfWAsIGNsczogbS5pc09wdGltYWwgPyAncG9zJyA6ICcnIH0sXG4gICAgICB7IGxhYmVsOiAnUHJpY2UnLCB2YWx1ZTogYCQke20ucHJpY2UudG9GaXhlZCgyKX1gIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnRGFpbHkgUHJvZml0JyxcbiAgICAgICAgdmFsdWU6IGAke20ucHJvZml0ID49IDAgPyAnKycgOiAnLSd9JCR7TWF0aC5hYnMobS5wcm9maXQpLnRvRml4ZWQoMCl9YCxcbiAgICAgICAgY2xzOiBtLnByb2ZpdCA+PSAwID8gJ3BvcycgOiAnbmVnJyxcbiAgICAgIH0sXG4gICAgXSk7XG5cbiAgICB0aGlzLnZpc3VhbFRpdGxlLnRleHRDb250ZW50ID0gJ01vbm9wb2xpc3RpYyBDb21wZXRpdGlvbjogQnJhbmQgRGVtYW5kJztcbiAgICB0aGlzLnNldExlZ2VuZChbXG4gICAgICB7IGxhYmVsOiAnRGVtYW5kJywgY29sb3I6ICcjMzhiZGY4JyB9LFxuICAgICAgeyBsYWJlbDogJ01SJywgY29sb3I6ICcjMmRkNGJmJyB9LFxuICAgICAgeyBsYWJlbDogJ01DJywgY29sb3I6ICcjZjU5ZTBiJyB9LFxuICAgICAgeyBsYWJlbDogJ0FUQycsIGNvbG9yOiAnI2E3OGJmYScgfSxcbiAgICBdKTtcbiAgICB0aGlzLmNoYXJ0SG9zdC5pbm5lckhUTUwgPSByZW5kZXJDYWZlQ2hhcnQobSwgdGhpcy5zdGF0ZS5jYWZlLmJyYW5kVXBncmFkZSk7XG5cbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5hcHBlbmRDaGlsZChcbiAgICAgIHRoaXMuYnVpbGRTbGlkZXJSb3coe1xuICAgICAgICBsYWJlbDogJ0xhdHRlIFByaWNlIChNb3ZlcyBhbG9uZyBEZW1hbmQpJyxcbiAgICAgICAgdmFsdWVUZXh0OiBgJCR7dGhpcy5zdGF0ZS5jYWZlLnByaWNlLnRvRml4ZWQoMil9YCxcbiAgICAgICAgbWluOiA0LFxuICAgICAgICBtYXg6IDE3LFxuICAgICAgICBzdGVwOiAwLjI1LFxuICAgICAgICB2YWx1ZTogdGhpcy5zdGF0ZS5jYWZlLnByaWNlLFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHBsYXlUaWNrKCk7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5jYWZlLnByaWNlID0gdjtcbiAgICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgICB9LFxuICAgICAgfSlcbiAgICApO1xuXG4gICAgY29uc3QgdG9nZ2xlUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdG9nZ2xlUm93LmNsYXNzTmFtZSA9ICd0b2dnbGUtcm93JztcblxuICAgIGNvbnN0IGJyYW5kQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgYnJhbmRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIGJyYW5kQnRuLmNsYXNzTmFtZSA9IGB0b2dnbGUtYnRuICR7dGhpcy5zdGF0ZS5jYWZlLmJyYW5kVXBncmFkZSA/ICdvbicgOiAnJ31gO1xuICAgIGJyYW5kQnRuLmlubmVySFRNTCA9IGA8c3Bhbj5BcnRpc2FuIFJvYXN0ZXJ5ICgrTG95YWx0eSk8L3NwYW4+PHNwYW4gY2xhc3M9XCJ0b2dnbGUtcGlsbFwiPiR7dGhpcy5zdGF0ZS5jYWZlLmJyYW5kVXBncmFkZSA/ICdPTicgOiAnT0ZGJ308L3NwYW4+YDtcbiAgICBicmFuZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5VG9nZ2xlKCk7XG4gICAgICB0aGlzLnN0YXRlLmNhZmUuYnJhbmRVcGdyYWRlID0gIXRoaXMuc3RhdGUuY2FmZS5icmFuZFVwZ3JhZGU7XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc3VyZ2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBzdXJnZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgc3VyZ2VCdG4uY2xhc3NOYW1lID0gYHRvZ2dsZS1idG4gJHt0aGlzLnN0YXRlLmNhZmUuc3VyZ2VQcmljaW5nID8gJ29uJyA6ICcnfWA7XG4gICAgc3VyZ2VCdG4uaW5uZXJIVE1MID0gYDxzcGFuPk1vcm5pbmcgU3VyZ2UgKCtEZW1hbmQpPC9zcGFuPjxzcGFuIGNsYXNzPVwidG9nZ2xlLXBpbGxcIj4ke3RoaXMuc3RhdGUuY2FmZS5zdXJnZVByaWNpbmcgPyAnT04nIDogJ09GRid9PC9zcGFuPmA7XG4gICAgc3VyZ2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVRvZ2dsZSgpO1xuICAgICAgdGhpcy5zdGF0ZS5jYWZlLnN1cmdlUHJpY2luZyA9ICF0aGlzLnN0YXRlLmNhZmUuc3VyZ2VQcmljaW5nO1xuICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICB9KTtcblxuICAgIHRvZ2dsZVJvdy5hcHBlbmQoYnJhbmRCdG4sIHN1cmdlQnRuKTtcbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5hcHBlbmRDaGlsZCh0b2dnbGVSb3cpO1xuXG4gICAgdGhpcy5zZXRTdGF0dXNBbmRJbnNpZ2h0KG0udHJhZmZpY1N0YXR1cywgbS5pbnNpZ2h0LCBtLnRvbmUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBaXJsaW5lVmlldygpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gY2FsY0FpcmxpbmVNZXRyaWNzKHRoaXMuc3RhdGUuYWlybGluZSk7XG5cbiAgICB0aGlzLnNldEtQSXMoW1xuICAgICAgeyBsYWJlbDogJ1lvdXIgUHJvZml0JywgdmFsdWU6IGAkJHttLnBsYXllclBheW9mZn1LYCwgY2xzOiAnc2t5JyB9LFxuICAgICAgeyBsYWJlbDogJ1JpdmFsIFByb2ZpdCcsIHZhbHVlOiBgJCR7bS5yaXZhbFBheW9mZn1LYCwgY2xzOiAnd2FybicgfSxcbiAgICAgIHsgbGFiZWw6ICdNYXJrZXQgU2hhcmUnLCB2YWx1ZTogYCR7TWF0aC5yb3VuZChtLnBsYXllclNoYXJlICogMTAwKX0lYCwgY2xzOiAncG9zJyB9LFxuICAgICAgeyBsYWJlbDogJ091dGNvbWUnLCB2YWx1ZTogbS5pc05hc2ggPyAnTkFTSCBFUScgOiAnVU5TVEFCTEUnLCBjbHM6IG0uaXNOYXNoID8gJ3BvcycgOiAnd2FybicgfSxcbiAgICBdKTtcblxuICAgIHRoaXMudmlzdWFsVGl0bGUudGV4dENvbnRlbnQgPSAnT2xpZ29wb2x5IDJcdTAwRDcyIFBheW9mZiBNYXRyaXggKENsaWNrIENlbGwgb3IgUGljayBTdHJhdGVneSknO1xuICAgIHRoaXMuc2V0TGVnZW5kKFtcbiAgICAgIHsgbGFiZWw6ICdZb3UgKEFlcm9QdWxzZSknLCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gICAgICB7IGxhYmVsOiAnUml2YWwgKFNreVZleCknLCBjb2xvcjogJyNmYjkyM2MnIH0sXG4gICAgICB7IGxhYmVsOiAnTmFzaCBFcS4nLCBjb2xvcjogJyNmYmJmMjQnIH0sXG4gICAgXSk7XG5cbiAgICB0aGlzLmNoYXJ0SG9zdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNoYXJ0SG9zdC5hcHBlbmRDaGlsZChcbiAgICAgIHJlbmRlckFpcmxpbmVNYXRyaXgobSwgKHBTdHJhdCwgclN0cmF0KSA9PiB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHBsYXlUb2dnbGUoKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5haXJsaW5lLnBsYXllclN0cmF0ZWd5ID0gcFN0cmF0O1xuICAgICAgICB0aGlzLnN0YXRlLmFpcmxpbmUucml2YWxTdHJhdGVneSA9IHJTdHJhdDtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7cFN0cmF0fS0ke3JTdHJhdH1gO1xuICAgICAgICBpZiAoIXRoaXMuc3RhdGUuYWlybGluZS50ZXN0ZWRDZWxscy5pbmNsdWRlcyhrZXkpKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5haXJsaW5lLnRlc3RlZENlbGxzLnB1c2goa2V5KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgfSlcbiAgICApO1xuXG4gICAgdGhpcy5jb250cm9sc0hvc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgc3RyYXRSb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBzdHJhdFJvdy5jbGFzc05hbWUgPSAndG9nZ2xlLXJvdyc7XG5cbiAgICBjb25zdCBjaG9vc2VTdHJhdGVneSA9IChwU3RyYXQ6IEFpcmxpbmVTdHJhdGVneSkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHBsYXlUb2dnbGUoKTtcbiAgICAgIHRoaXMuc3RhdGUuYWlybGluZS5wbGF5ZXJTdHJhdGVneSA9IHBTdHJhdDtcbiAgICAgIC8vIFJpdmFsIHJlc3BvbmRzIGFjY29yZGluZyB0byByYXRpb25hbCBiZXN0LXJlc3BvbnNlIChkb21pbmFudCBzdHJhdGVneSBpcyBEaXNjb3VudCAnbG93JylcbiAgICAgIGlmICh0aGlzLnN0YXRlLmFpcmxpbmUucml2YWxNb2RlID09PSAncmF0aW9uYWwnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYWlybGluZS5yaXZhbFN0cmF0ZWd5ID0gJ2xvdyc7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuYWlybGluZS5yaXZhbE1vZGUgPT09ICdjb29wZXJhdGUnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYWlybGluZS5yaXZhbFN0cmF0ZWd5ID0gcFN0cmF0O1xuICAgICAgfVxuICAgICAgY29uc3Qga2V5ID0gYCR7dGhpcy5zdGF0ZS5haXJsaW5lLnBsYXllclN0cmF0ZWd5fS0ke3RoaXMuc3RhdGUuYWlybGluZS5yaXZhbFN0cmF0ZWd5fWA7XG4gICAgICBpZiAoIXRoaXMuc3RhdGUuYWlybGluZS50ZXN0ZWRDZWxscy5pbmNsdWRlcyhrZXkpKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYWlybGluZS50ZXN0ZWRDZWxscy5wdXNoKGtleSk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH07XG5cbiAgICBjb25zdCBidG5IaWdoID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgYnRuSGlnaC50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuSGlnaC5jbGFzc05hbWUgPSBgdG9nZ2xlLWJ0biAke3RoaXMuc3RhdGUuYWlybGluZS5wbGF5ZXJTdHJhdGVneSA9PT0gJ2hpZ2gnID8gJ29uJyA6ICcnfWA7XG4gICAgYnRuSGlnaC5pbm5lckhUTUwgPSBgPHNwYW4+U2V0IEhpZ2ggRmFyZSAoJDMyMCk8L3NwYW4+PHNwYW4gY2xhc3M9XCJ0b2dnbGUtcGlsbFwiPkhJR0g8L3NwYW4+YDtcbiAgICBidG5IaWdoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2hvb3NlU3RyYXRlZ3koJ2hpZ2gnKSk7XG5cbiAgICBjb25zdCBidG5Mb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBidG5Mb3cudHlwZSA9ICdidXR0b24nO1xuICAgIGJ0bkxvdy5jbGFzc05hbWUgPSBgdG9nZ2xlLWJ0biAke3RoaXMuc3RhdGUuYWlybGluZS5wbGF5ZXJTdHJhdGVneSA9PT0gJ2xvdycgPyAnb24nIDogJyd9YDtcbiAgICBidG5Mb3cuaW5uZXJIVE1MID0gYDxzcGFuPlNldCBEaXNjb3VudCAoJDIwMCk8L3NwYW4+PHNwYW4gY2xhc3M9XCJ0b2dnbGUtcGlsbFwiPkxPVzwvc3Bhbj5gO1xuICAgIGJ0bkxvdy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNob29zZVN0cmF0ZWd5KCdsb3cnKSk7XG5cbiAgICBzdHJhdFJvdy5hcHBlbmQoYnRuSGlnaCwgYnRuTG93KTtcblxuICAgIGNvbnN0IG1vZGVSb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBtb2RlUm93LmNsYXNzTmFtZSA9ICd0b2dnbGUtcm93JztcbiAgICBjb25zdCByYXRpb25hbEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHJhdGlvbmFsQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICByYXRpb25hbEJ0bi5jbGFzc05hbWUgPSBgdG9nZ2xlLWJ0biAke3RoaXMuc3RhdGUuYWlybGluZS5yaXZhbE1vZGUgPT09ICdyYXRpb25hbCcgPyAnb24nIDogJyd9YDtcbiAgICByYXRpb25hbEJ0bi5pbm5lckhUTUwgPSBgPHNwYW4+Uml2YWwgQUk6IFJhdGlvbmFsIEJlc3QtUmVzcG9uc2U8L3NwYW4+PHNwYW4gY2xhc3M9XCJ0b2dnbGUtcGlsbFwiPiR7dGhpcy5zdGF0ZS5haXJsaW5lLnJpdmFsTW9kZSA9PT0gJ3JhdGlvbmFsJyA/ICdBQ1RJVkUnIDogJ09GRid9PC9zcGFuPmA7XG4gICAgcmF0aW9uYWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVRvZ2dsZSgpO1xuICAgICAgdGhpcy5zdGF0ZS5haXJsaW5lLnJpdmFsTW9kZSA9IHRoaXMuc3RhdGUuYWlybGluZS5yaXZhbE1vZGUgPT09ICdyYXRpb25hbCcgPyAnY29vcGVyYXRlJyA6ICdyYXRpb25hbCc7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5haXJsaW5lLnJpdmFsTW9kZSA9PT0gJ3JhdGlvbmFsJykge1xuICAgICAgICB0aGlzLnN0YXRlLmFpcmxpbmUucml2YWxTdHJhdGVneSA9ICdsb3cnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5haXJsaW5lLnJpdmFsU3RyYXRlZ3kgPSB0aGlzLnN0YXRlLmFpcmxpbmUucGxheWVyU3RyYXRlZ3k7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH0pO1xuICAgIG1vZGVSb3cuYXBwZW5kQ2hpbGQocmF0aW9uYWxCdG4pO1xuXG4gICAgdGhpcy5jb250cm9sc0hvc3QuYXBwZW5kKHN0cmF0Um93LCBtb2RlUm93KTtcbiAgICB0aGlzLnNldFN0YXR1c0FuZEluc2lnaHQobS50cmFmZmljU3RhdHVzLCBtLmluc2lnaHQsIG0udG9uZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldhdGVyVmlldygpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gY2FsY1dhdGVyTWV0cmljcyh0aGlzLnN0YXRlLndhdGVyKTtcblxuICAgIHRoaXMuc2V0S1BJcyhbXG4gICAgICB7IGxhYmVsOiAnUHJpY2UgLyBRdHknLCB2YWx1ZTogYCQke20ucHJpY2UudG9GaXhlZCgxKX0gLyAke20ucXR5fWAsIGNsczogJ3NreScgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdQcm9maXQnLFxuICAgICAgICB2YWx1ZTogYCR7bS5wcm9maXQgPj0gMCA/ICcrJyA6ICctJ30kJHtNYXRoLmFicyhtLnByb2ZpdCkudG9GaXhlZCgwKX1gLFxuICAgICAgICBjbHM6IG0ucHJvZml0ID49IDAgPyAncG9zJyA6ICduZWcnLFxuICAgICAgfSxcbiAgICAgIHsgbGFiZWw6ICdDb25zLiBTdXJwbHVzJywgdmFsdWU6IGAkJHttLmNvbnN1bWVyU3VycGx1cy50b0ZpeGVkKDApfWAsIGNsczogJ3BvcycgfSxcbiAgICAgIHsgbGFiZWw6ICdEZWFkd2VpZ2h0IExvc3MnLCB2YWx1ZTogYCQke20uZGVhZHdlaWdodExvc3MudG9GaXhlZCgwKX1gLCBjbHM6IG0uZGVhZHdlaWdodExvc3MgPiA1ID8gJ25lZycgOiAncG9zJyB9LFxuICAgIF0pO1xuXG4gICAgdGhpcy52aXN1YWxUaXRsZS50ZXh0Q29udGVudCA9ICdSZWd1bGF0ZWQgTW9ub3BvbHk6IENTLCBQcm9maXQgJiBEZWFkd2VpZ2h0IExvc3MnO1xuICAgIHRoaXMuc2V0TGVnZW5kKFtcbiAgICAgIHsgbGFiZWw6ICdEZW1hbmQnLCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gICAgICB7IGxhYmVsOiAnTVInLCBjb2xvcjogJyMyZGQ0YmYnIH0sXG4gICAgICB7IGxhYmVsOiAnTUMnLCBjb2xvcjogJyNmNTllMGInIH0sXG4gICAgICB7IGxhYmVsOiAnQ1MnLCBjb2xvcjogJyMxMGI5ODEnIH0sXG4gICAgICB7IGxhYmVsOiAnRFdMJywgY29sb3I6ICcjZjQzZjVlJyB9LFxuICAgIF0pO1xuICAgIHRoaXMuY2hhcnRIb3N0LmlubmVySFRNTCA9IHJlbmRlcldhdGVyQ2hhcnQobSk7XG5cbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNvbnRyb2xzSG9zdC5hcHBlbmRDaGlsZChcbiAgICAgIHRoaXMuYnVpbGRTbGlkZXJSb3coe1xuICAgICAgICBsYWJlbDogbS5yZWd1bGF0b3JDYXAgPyAnUmVndWxhdGVkIE91dHB1dCAoQ2VpbGluZyBQIFx1MjI2NCAkOC4wMCknIDogJ01vbm9wb2x5IE91dHB1dCAoUSknLFxuICAgICAgICB2YWx1ZVRleHQ6IGAke20ucXR5fSBNTGAsXG4gICAgICAgIG1pbjogbS5yZWd1bGF0b3JDYXAgPyA2MCA6IDEyLFxuICAgICAgICBtYXg6IDgwLFxuICAgICAgICBzdGVwOiAyLFxuICAgICAgICB2YWx1ZTogbS5xdHksXG4gICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgcGxheVRpY2soKTtcbiAgICAgICAgICB0aGlzLnN0YXRlLndhdGVyLnF0eSA9IHY7XG4gICAgICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgKTtcblxuICAgIGNvbnN0IHRvZ2dsZVJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRvZ2dsZVJvdy5jbGFzc05hbWUgPSAndG9nZ2xlLXJvdyc7XG4gICAgY29uc3QgY2FwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgY2FwQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBjYXBCdG4uY2xhc3NOYW1lID0gYHRvZ2dsZS1idG4gJHt0aGlzLnN0YXRlLndhdGVyLnJlZ3VsYXRvckNhcCA/ICdvbicgOiAnJ31gO1xuICAgIGNhcEJ0bi5pbm5lckhUTUwgPSBgPHNwYW4+UmVndWxhdG9yIFByaWNlIENhcCAoUCA9IE1DID0gJDguMDApPC9zcGFuPjxzcGFuIGNsYXNzPVwidG9nZ2xlLXBpbGxcIj4ke3RoaXMuc3RhdGUud2F0ZXIucmVndWxhdG9yQ2FwID8gJ09OJyA6ICdPRkYnfTwvc3Bhbj5gO1xuICAgIGNhcEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5VG9nZ2xlKCk7XG4gICAgICB0aGlzLnN0YXRlLndhdGVyLnJlZ3VsYXRvckNhcCA9ICF0aGlzLnN0YXRlLndhdGVyLnJlZ3VsYXRvckNhcDtcbiAgICAgIGlmICh0aGlzLnN0YXRlLndhdGVyLnJlZ3VsYXRvckNhcCkge1xuICAgICAgICB0aGlzLnN0YXRlLndhdGVyLnF0eSA9IDYwO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS53YXRlci5xdHkgPSAzNjtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgfSk7XG4gICAgdG9nZ2xlUm93LmFwcGVuZENoaWxkKGNhcEJ0bik7XG4gICAgdGhpcy5jb250cm9sc0hvc3QuYXBwZW5kQ2hpbGQodG9nZ2xlUm93KTtcblxuICAgIHRoaXMuc2V0U3RhdHVzQW5kSW5zaWdodChtLnRyYWZmaWNTdGF0dXMsIG0uaW5zaWdodCwgbS50b25lKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN4RkEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU1DLFVBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQixrQkFBQUEsUUFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLGNBQUFBLFFBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQUFBLFNBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJBLE1BQU0sUUFBUSxZQUFZO0FBQUEsSUFDeEIsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBQ1gsZ0JBQWdCO0FBQUEsSUFDaEIsb0JBQW9CO0FBQUEsRUFDdEIsQ0FBQztBQUVELE1BQUksU0FBUztBQUNiLE1BQUksYUFBYTtBQUVqQixpQkFBc0Isa0JBQWlDO0FBQ3JELFFBQUksT0FBUTtBQUNaLGFBQVM7QUFDVCxVQUFNLE1BQU0sS0FBSztBQUFBLE1BQ2YsS0FBSztBQUFBLE1BQ0wsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLElBQ1gsQ0FBQztBQUFBLEVBQ0g7QUFFTyxXQUFTLG9CQUEwQjtBQUN4QyxVQUFNLE9BQU87QUFDYixRQUFJLENBQUMsWUFBWTtBQUNmLG1CQUFhO0FBQ2IsWUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsSUFDaEU7QUFBQSxFQUNGO0FBRU8sV0FBUyxXQUFpQjtBQUMvQixVQUFNLFFBQVEsUUFBUSxFQUFFLFFBQVEsTUFBTSxRQUFRLE1BQU0sVUFBVSxHQUFHLENBQUM7QUFBQSxFQUNwRTtBQUVPLFdBQVMsVUFBZ0I7QUFDOUIsVUFBTSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUssUUFBUSxLQUFLLENBQUM7QUFBQSxFQUNwRDtBQUVPLFdBQVMsYUFBbUI7QUFDakMsVUFBTSxRQUFRLFVBQVUsRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxFQUN4RDtBQUVPLFdBQVMsV0FBaUI7QUFDL0IsVUFBTSxRQUFRLFFBQVEsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLEVBQ3hDO0FBRU8sV0FBUyxZQUFrQjtBQUNoQyxVQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsTUFBTSxVQUFVLElBQUksQ0FBQztBQUFBLEVBQ3hEO0FBRU8sV0FBUyxjQUFvQjtBQUNsQyxVQUFNLFFBQVEsV0FBVyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsRUFDM0M7QUFFTyxXQUFTLGtCQUEyQjtBQUN6QyxVQUFNLFFBQVEsTUFBTSxXQUFXO0FBQy9CLFdBQU87QUFBQSxFQUNUO0FBRU8sV0FBUyxlQUF3QjtBQUN0QyxXQUFPLE1BQU0sUUFBUTtBQUFBLEVBQ3ZCOzs7QUNqRUEsc0JBQW1CO0FBbUNaLE1BQU0sa0JBQU4sY0FBOEIsY0FBQUMsUUFBTyxNQUFNO0FBQUEsSUFDeEM7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLFNBQXlCLENBQUM7QUFBQSxJQUMxQixPQUFzQixDQUFDO0FBQUEsSUFDdkIsYUFBYTtBQUFBLElBQ2IsZUFBeUI7QUFBQSxJQUN6QjtBQUFBLElBQ0EsWUFBWSxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLElBQ3pDLFVBQVU7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLElBRVIsWUFBWSxTQUFzQjtBQUNoQyxZQUFNLEVBQUUsS0FBSyxrQkFBa0IsQ0FBQztBQUNoQyxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxVQUFJLENBQUMsS0FBSyxTQUFTLE9BQU8sU0FBUyxFQUFHLE1BQUssS0FBSyxNQUFNLFdBQVcsb0JBQW9CO0FBQ3JGLFVBQUksQ0FBQyxLQUFLLFNBQVMsT0FBTyxTQUFTLEVBQUcsTUFBSyxLQUFLLE1BQU0sV0FBVyxvQkFBb0I7QUFDckYsVUFBSSxDQUFDLEtBQUssU0FBUyxPQUFPLFlBQVksRUFBRyxNQUFLLEtBQUssTUFBTSxjQUFjLHVCQUF1QjtBQUM5RixVQUFJLENBQUMsS0FBSyxTQUFTLE9BQU8sVUFBVSxFQUFHLE1BQUssS0FBSyxNQUFNLFlBQVkscUJBQXFCO0FBQ3hGLFVBQUksQ0FBQyxLQUFLLFNBQVMsT0FBTyxjQUFjLEVBQUcsTUFBSyxLQUFLLE1BQU0sZ0JBQWdCLHlCQUF5QjtBQUNwRyxVQUFJLENBQUMsS0FBSyxTQUFTLE9BQU8sZUFBZSxFQUFHLE1BQUssS0FBSyxNQUFNLGlCQUFpQiwwQkFBMEI7QUFDdkcsVUFBSSxDQUFDLEtBQUssU0FBUyxPQUFPLGNBQWMsRUFBRyxNQUFLLEtBQUssTUFBTSxnQkFBZ0IseUJBQXlCO0FBQ3BHLFVBQUksQ0FBQyxLQUFLLFNBQVMsT0FBTyxnQkFBZ0IsRUFBRyxNQUFLLEtBQUssTUFBTSxrQkFBa0IsMkJBQTJCO0FBQUEsSUFDNUc7QUFBQSxJQUVBLFNBQWU7QUFDYixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssT0FBTyxDQUFDO0FBQ2IsV0FBSyxhQUFhO0FBRWxCLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsS0FBSyxTQUFTLEtBQUssWUFBWSxDQUFDLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFHcEcsV0FBSyxZQUFZLEtBQUssSUFDbkIsVUFBVSxHQUFHLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxFQUN4QyxTQUFTLENBQUMsRUFDVixXQUFXLEtBQUs7QUFHbkIsV0FBSyxhQUFhLEtBQUssSUFDcEIsVUFBVSxHQUFHLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxFQUN4QyxVQUFVLEdBQUcsR0FBRyxFQUNoQixTQUFTLENBQUMsRUFDVixXQUFXLEtBQUs7QUFFbkIsV0FBSyxXQUFXLEtBQUssSUFDbEIsS0FBSyxHQUFHLEdBQUcsNkJBQTZCO0FBQUEsUUFDdkMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsaUJBQWlCO0FBQUEsUUFDakIsU0FBUyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUN0QixPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxDQUFDLEVBQ1YsV0FBVyxLQUFLO0FBRW5CLFdBQUssWUFBWTtBQUNqQixXQUFLLG1CQUFtQjtBQUV4QixXQUFLLGdCQUFnQixNQUFNLEtBQUssWUFBWTtBQUM1QyxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUMxQyxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFBQSxRQUM3QztBQUNBLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFFRCxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sYUFBYSxTQUF3QjtBQUMxQyxXQUFLLFVBQVU7QUFDZixXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sZ0JBQWdCLE9BQStCO0FBQ3BELFlBQU0sZ0JBQWdCLE1BQU0sV0FBVyxLQUFLO0FBQzVDLFdBQUssY0FBYztBQUNuQixVQUFJLGVBQWU7QUFDakIsYUFBSyxlQUFlLE1BQU07QUFDMUIsWUFBSSxLQUFLLFNBQVM7QUFDaEIsZUFBSyxRQUFRLFdBQVcsS0FBSyxTQUFTLEtBQUssWUFBWSxDQUFDO0FBQUEsUUFDMUQ7QUFDQSxhQUFLLFlBQVk7QUFDakIsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQjtBQUNBLFdBQUssZUFBZTtBQUNwQixXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sc0JBQXNCLE9BQWUsVUFBd0I7QUFDbEUsWUFBTSxLQUFLLEtBQUssVUFBVSxJQUFJLEtBQUssVUFBVSxJQUFJO0FBQ2pELFlBQU0sS0FBSyxLQUFLLFVBQVUsSUFBSSxLQUFLLFVBQVUsSUFBSTtBQUNqRCxXQUFLLGlCQUFpQixJQUFJLElBQUksT0FBTyxVQUFVLElBQUksSUFBSTtBQUV2RCxlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixhQUFLLFdBQVcsT0FBTyxJQUFJLElBQUk7QUFBQSxNQUNqQztBQUFBLElBQ0Y7QUFBQSxJQUVPLFFBQVEsV0FBeUI7QUFDdEMsWUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLFNBQVMsQ0FBQztBQUNoRCxXQUFLLGNBQWM7QUFFbkIsWUFBTSxnQkFBZ0IsS0FBSyxpQkFBaUI7QUFDNUMsVUFBSSxLQUFLLGNBQWMsaUJBQWlCLEtBQUssT0FBTyxTQUFTLElBQUk7QUFDL0QsYUFBSyxhQUFhO0FBQ2xCLGFBQUssV0FBVyxDQUFDO0FBQUEsTUFDbkI7QUFFQSxlQUFTLElBQUksS0FBSyxPQUFPLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoRCxjQUFNLElBQUksS0FBSyxPQUFPLENBQUM7QUFDdkIsVUFBRSxZQUFZLEVBQUUsUUFBUTtBQUN4QixZQUFJLEVBQUUsWUFBWSxHQUFHO0FBQ25CLGVBQUssZ0JBQWdCLENBQUM7QUFDdEIsWUFBRSxPQUFPLFFBQVE7QUFDakIsWUFBRSxNQUFNLFFBQVE7QUFDaEIsZUFBSyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDekIsT0FBTztBQUNMLGVBQUssY0FBYyxDQUFDO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBRUEsZUFBUyxJQUFJLEtBQUssS0FBSyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDOUMsY0FBTSxNQUFNLEtBQUssS0FBSyxDQUFDO0FBQ3ZCLFlBQUksUUFBUTtBQUNaLFlBQUksS0FBSyxLQUFLLElBQUksS0FBSztBQUN2QixZQUFJLEtBQUssU0FBUyxLQUFLLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxJQUFJLE9BQU8sQ0FBQztBQUN6RCxZQUFJLElBQUksUUFBUSxJQUFJLFNBQVM7QUFDM0IsY0FBSSxLQUFLLFFBQVE7QUFDakIsZUFBSyxLQUFLLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRUEsT0FBTyxPQUFlLE9BQXFCO0FBQ3pDLFdBQUssUUFBUSxRQUFRLEdBQUk7QUFBQSxJQUMzQjtBQUFBLElBRVEsU0FBUyxRQUEwQjtBQUN6QyxjQUFRLFFBQVE7QUFBQSxRQUNkLEtBQUs7QUFDSCxpQkFBTztBQUFBLFFBQ1QsS0FBSztBQUNILGlCQUFPO0FBQUEsUUFDVCxLQUFLO0FBQ0gsaUJBQU87QUFBQSxRQUNULEtBQUs7QUFDSCxpQkFBTztBQUFBLE1BQ1g7QUFBQSxJQUNGO0FBQUEsSUFFUSxjQUFvQjtBQUMxQixZQUFNLElBQUksS0FBSyxNQUFNLFNBQVM7QUFDOUIsWUFBTSxJQUFJLEtBQUssTUFBTSxVQUFVO0FBRS9CLFVBQUksS0FBSyxTQUFTO0FBQ2hCLGFBQUssWUFBWSxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDdEMsT0FBTztBQUVMLGNBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSztBQUM3QixjQUFNLFNBQVMsS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSTtBQUMxRSxhQUFLLFlBQVk7QUFBQSxVQUNmLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxNQUFNO0FBQUEsVUFDM0IsR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEtBQUssU0FBUztBQUNoQixjQUFNLEtBQUssS0FBSyxVQUFVLElBQUksS0FBSyxVQUFVLElBQUk7QUFDakQsY0FBTSxLQUFLLEtBQUssVUFBVSxJQUFJLEtBQUssVUFBVSxJQUFJO0FBQ2pELGFBQUssUUFBUSxZQUFZLElBQUksRUFBRTtBQUMvQixjQUFNLE9BQU87QUFDYixjQUFNLE9BQU87QUFDYixjQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssVUFBVSxJQUFJLE1BQU0sS0FBSyxVQUFVLElBQUksSUFBSTtBQUN2RSxhQUFLLFFBQVEsU0FBUyxLQUFLO0FBQUEsTUFDN0I7QUFFQSxXQUFLLGVBQWU7QUFDcEIsaUJBQVcsS0FBSyxLQUFLLFFBQVE7QUFDM0IsYUFBSyxjQUFjLENBQUM7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGlCQUF1QjtBQUM3QixVQUFJLENBQUMsS0FBSyxjQUFjLENBQUMsS0FBSyxZQUFZLENBQUMsS0FBSyxVQUFXO0FBRTNELFlBQU0sRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFLElBQUksS0FBSztBQUc1QixVQUFJLEtBQUssaUJBQWlCLFVBQVUsS0FBSyxhQUFhLEtBQUssU0FBUyxLQUFLLFlBQVksS0FBSyxhQUFhLElBQUk7QUFDekcsYUFBSyxVQUFVLFlBQVksSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLEdBQUcsRUFBRSxRQUFRLEdBQUcsQ0FBQyxFQUFFLFdBQVcsSUFBSTtBQUFBLE1BQ3BGLE9BQU87QUFDTCxhQUFLLFVBQVUsV0FBVyxLQUFLO0FBQUEsTUFDakM7QUFHQSxVQUFJLEtBQUssaUJBQWlCLFdBQVcsS0FBSyxhQUFhO0FBQ3JELGNBQU0sTUFBTSxLQUFLLFlBQVksTUFBTTtBQUNuQyxjQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsSUFBSSxHQUFHO0FBQ3hDLFlBQUksZUFBZSxNQUFNO0FBQ3ZCLGdCQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksSUFBSSxPQUFPLFlBQVk7QUFDakQsZUFBSyxXQUNGLFlBQVksSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHLEVBQzlCLFFBQVEsTUFBTSxDQUFDLEVBQ2YsV0FBVyxJQUFJO0FBQ2xCLGVBQUssU0FDRixZQUFZLElBQUksSUFBSSxPQUFPLEtBQUssSUFBSSxJQUFJLElBQUksRUFDNUMsV0FBVyxPQUFPLEVBQUU7QUFBQSxRQUN6QixPQUFPO0FBQ0wsZUFBSyxXQUFXLFdBQVcsS0FBSztBQUNoQyxlQUFLLFNBQVMsV0FBVyxLQUFLO0FBQUEsUUFDaEM7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLFdBQVcsV0FBVyxLQUFLO0FBQ2hDLGFBQUssU0FBUyxXQUFXLEtBQUs7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLGlCQUFXLEtBQUssS0FBSyxRQUFRO0FBQzNCLFVBQUUsT0FBTyxRQUFRO0FBQ2pCLFVBQUUsTUFBTSxRQUFRO0FBQUEsTUFDbEI7QUFDQSxXQUFLLFNBQVMsQ0FBQztBQUNmLGlCQUFXLEtBQUssS0FBSyxNQUFNO0FBQ3pCLFVBQUUsS0FBSyxRQUFRO0FBQUEsTUFDakI7QUFDQSxXQUFLLE9BQU8sQ0FBQztBQUFBLElBQ2Y7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixhQUFLLFdBQVcsTUFBTSxJQUFJLElBQUk7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUEyQjtBQUNqQyxVQUFJLENBQUMsS0FBSyxZQUFhLFFBQU87QUFDOUIsY0FBUSxLQUFLLGNBQWM7QUFBQSxRQUN6QixLQUFLLFFBQVE7QUFDWCxnQkFBTSxJQUFJLEtBQUssWUFBWSxLQUFLO0FBQ2hDLGlCQUFPLEtBQUssSUFBSSxNQUFNLE9BQVEsSUFBSSxLQUFNLElBQUk7QUFBQSxRQUM5QztBQUFBLFFBQ0EsS0FBSyxRQUFRO0FBQ1gsZ0JBQU0sSUFBSSxLQUFLLFlBQVksS0FBSztBQUNoQyxpQkFBTyxLQUFLLElBQUksTUFBTSxNQUFPLElBQUksS0FBTSxJQUFJO0FBQUEsUUFDN0M7QUFBQSxRQUNBLEtBQUs7QUFDSCxpQkFBTztBQUFBLFFBQ1QsS0FBSyxTQUFTO0FBQ1osZ0JBQU0sTUFBTSxLQUFLLFlBQVksTUFBTTtBQUNuQyxpQkFBTyxLQUFLLElBQUksTUFBTSxPQUFPLE1BQU0sSUFBSTtBQUFBLFFBQ3pDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsaUJBQStCO0FBQ2hELFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksQ0FBQztBQUN6QyxVQUFJLEtBQUssaUJBQWlCLFFBQVE7QUFDaEMsY0FBTSxPQUFPLEtBQUssYUFBYSxLQUFLLGFBQWE7QUFDakQsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxjQUFjLEVBQUUsU0FBUyxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQzdFLGNBQU0sUUFBc0I7QUFBQSxVQUMxQjtBQUFBLFVBQ0EsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUI7QUFBQSxVQUNBLFNBQVMsT0FBTyxVQUFVO0FBQUEsVUFDMUIsU0FBUyxDQUFDO0FBQUEsUUFDWjtBQUNBLGFBQUssT0FBTyxLQUFLLEtBQUs7QUFDdEIsYUFBSyxjQUFjLEtBQUs7QUFBQSxNQUMxQixXQUFXLEtBQUssaUJBQWlCLFFBQVE7QUFDdkMsY0FBTSxPQUFPLEtBQUssYUFBYTtBQUMvQixjQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksTUFBTSxZQUFZLE9BQU8sTUFBTSxhQUFhLEdBQUc7QUFDMUUsY0FBTSxhQUFhLE1BQU0sWUFBWSxPQUFPLFFBQVE7QUFDcEQsY0FBTSxVQUFVLEtBQUssT0FBTyxJQUFJLEtBQUssSUFBSSxNQUFNLFNBQVM7QUFDeEQsY0FBTSxVQUFVLFdBQ1gsTUFBTSxZQUFZLE1BQU0sSUFDekIsS0FBSyxPQUFPLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxhQUFhLE1BQU0sRUFBRTtBQUUvRCxjQUFNLFlBQVksVUFBVSxXQUFXO0FBQ3ZDLGNBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxHQUFHLEdBQUcsSUFBSSxXQUFXLElBQUksRUFBRSxlQUFlLEdBQUcsV0FBVyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBQ3BHLGNBQU0sU0FBUyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsZUFBZSxFQUFFLFNBQVMsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUM5RSxjQUFNLFFBQXNCO0FBQUEsVUFDMUI7QUFBQSxVQUNBO0FBQUEsVUFDQSxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM5QjtBQUFBLFVBQ0EsU0FBUyxVQUFVLFVBQVU7QUFBQSxVQUM3QjtBQUFBLFFBQ0Y7QUFDQSxhQUFLLE9BQU8sS0FBSyxLQUFLO0FBQ3RCLGFBQUssY0FBYyxLQUFLO0FBQUEsTUFDMUIsV0FBVyxLQUFLLGlCQUFpQixXQUFXO0FBQzFDLGNBQU0sUUFBUSxLQUFLLGFBQWEsUUFBUSxlQUFlO0FBQ3ZELGNBQU0sV0FBVyxLQUFLLE9BQU8sSUFBSTtBQUNqQyxjQUFNLFNBQVMsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGNBQWMsRUFBRSxTQUFTLENBQUMsRUFBRSxTQUFTLElBQUk7QUFDN0UsWUFBSSxDQUFDLFVBQVU7QUFDYixpQkFBTyxRQUFRLFFBQVE7QUFBQSxRQUN6QjtBQUNBLGNBQU0sUUFBc0I7QUFBQSxVQUMxQjtBQUFBLFVBQ0EsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsT0FBTyxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDN0I7QUFBQSxVQUNBLFNBQVMsV0FBVyxXQUFXO0FBQUEsVUFDL0IsU0FBUztBQUFBLFFBQ1g7QUFDQSxhQUFLLE9BQU8sS0FBSyxLQUFLO0FBQ3RCLGFBQUssY0FBYyxLQUFLO0FBQUEsTUFDMUIsT0FBTztBQUNMLGNBQU0sU0FBUyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsZ0JBQWdCLEVBQUUsU0FBUyxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQy9FLGNBQU0sUUFBc0I7QUFBQSxVQUMxQjtBQUFBLFVBQ0EsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUI7QUFBQSxVQUNBLFNBQVM7QUFBQSxVQUNULFNBQVM7QUFBQSxRQUNYO0FBQ0EsYUFBSyxPQUFPLEtBQUssS0FBSztBQUN0QixhQUFLLGNBQWMsS0FBSztBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBYyxHQUF1QjtBQUMzQyxZQUFNLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRSxJQUFJLEtBQUs7QUFDNUIsWUFBTSxJQUFJLEVBQUU7QUFDWixZQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU0sSUFBSSxHQUFHLENBQUM7QUFFeEQsVUFBSSxFQUFFLFNBQVMsU0FBUztBQUN0QixVQUFFLE9BQU8sU0FBUyxPQUFPLFNBQVM7QUFDbEMsY0FBTSxRQUFRLElBQUksSUFBSTtBQUN0QixZQUFJLEVBQUUsU0FBUztBQUViLGNBQUksSUFBSSxNQUFNO0FBQ1osa0JBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBRSxPQUFPLFlBQVksSUFBSSxLQUFLLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFDckQsY0FBRSxPQUFPLFlBQVksQ0FBQztBQUFBLFVBQ3hCLE9BQU87QUFDTCxrQkFBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFFLE9BQU8sWUFBWSxJQUFJLEtBQUssT0FBTyxJQUFJLE9BQU8sUUFBUSxJQUFJLElBQUksSUFBSTtBQUNwRSxjQUFFLE9BQU8sWUFBWSxLQUFLO0FBQUEsVUFDNUI7QUFBQSxRQUNGLE9BQU87QUFFTCxjQUFJLElBQUksTUFBTTtBQUNaLGtCQUFNLElBQUksSUFBSTtBQUNkLGNBQUUsT0FBTyxZQUFZLElBQUksS0FBSyxPQUFPLElBQUksT0FBTyxLQUFLO0FBQ3JELGNBQUUsT0FBTyxZQUFZLENBQUM7QUFBQSxVQUN4QixPQUFPO0FBQ0wsa0JBQU0sS0FBSyxJQUFJLFFBQVE7QUFDdkIsa0JBQU0sVUFBVSxFQUFFLE9BQU8sTUFBTSxJQUFJLE9BQU87QUFDMUMsY0FBRSxPQUFPLFlBQVksSUFBSSxLQUFLLE9BQU8sS0FBSyxVQUFVLFFBQVEsUUFBUSxJQUFJLElBQUksR0FBSTtBQUNoRixjQUFFLE9BQU8sWUFBWSxJQUFJO0FBQUEsVUFDM0I7QUFBQSxRQUNGO0FBQUEsTUFDRixXQUFXLEVBQUUsU0FBUyxVQUFVO0FBQzlCLFVBQUUsT0FBTyxTQUFTLE9BQU8sU0FBUztBQUNsQyxjQUFNLFFBQVEsSUFBSSxLQUFLLFFBQVEsRUFBRSxPQUFPLEtBQUs7QUFDN0MsWUFBSSxFQUFFLFNBQVM7QUFDYixjQUFJLElBQUksTUFBTTtBQUNaLGtCQUFNLElBQUksSUFBSTtBQUNkLGNBQUUsT0FBTyxZQUFZLElBQUksS0FBSyxPQUFPLElBQUksT0FBTyxLQUFLO0FBQ3JELGNBQUUsT0FBTyxTQUFTLEtBQUs7QUFBQSxVQUN6QixPQUFPO0FBQ0wsa0JBQU0sS0FBSyxJQUFJLFFBQVE7QUFDdkIsa0JBQU0sY0FBYyxFQUFFLE9BQU8sS0FBSztBQUNsQyxjQUFFLE9BQU8sWUFBWSxJQUFJLEtBQUssTUFBTSxJQUFJLGFBQWEsUUFBUSxJQUFJLElBQUksSUFBSTtBQUFBLFVBQzNFO0FBQUEsUUFDRixPQUFPO0FBRUwsWUFBRSxPQUFPLFlBQVksSUFBSSxLQUFLLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFDckQsWUFBRSxPQUFPLFNBQVMsS0FBSztBQUFBLFFBQ3pCO0FBQ0EsVUFBRSxNQUFNLFlBQVksRUFBRSxPQUFPLEdBQUcsRUFBRSxPQUFPLElBQUksQ0FBQyxFQUFFLFNBQVMsU0FBUztBQUFBLE1BQ3BFLFdBQVcsRUFBRSxTQUFTLFNBQVM7QUFDN0IsVUFBRSxPQUFPLFNBQVMsT0FBTyxTQUFTO0FBQ2xDLFlBQUksRUFBRSxZQUFZLFVBQVU7QUFFMUIsY0FBSSxJQUFJLE1BQU07QUFDWixrQkFBTSxJQUFJLElBQUk7QUFDZCxrQkFBTSxRQUFRLElBQUksS0FBSyxPQUFPLEVBQUUsT0FBTztBQUN2QyxjQUFFLE9BQU8sWUFBWSxJQUFJLEtBQUssT0FBTyxJQUFJLE9BQU8sS0FBSztBQUNyRCxjQUFFLE9BQU8sWUFBWSxDQUFDO0FBQUEsVUFDeEIsT0FBTztBQUNMLGtCQUFNLEtBQUssSUFBSSxRQUFRO0FBQ3ZCLGtCQUFNLFNBQVMsSUFBSSxLQUFLLE9BQU8sRUFBRSxPQUFPO0FBQ3hDLGNBQUUsT0FBTyxZQUFZLElBQUksSUFBSSxNQUFNLFNBQVMsSUFBSSxJQUFJLElBQUk7QUFDeEQsY0FBRSxPQUFPLFlBQVksQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUFBLFVBQ25DO0FBQUEsUUFDRixPQUFPO0FBRUwsY0FBSSxJQUFJLE1BQU07QUFDWixrQkFBTSxJQUFJLElBQUk7QUFDZCxrQkFBTSxRQUFRLElBQUksS0FBSyxPQUFPLEVBQUUsT0FBTztBQUN2QyxjQUFFLE9BQU8sWUFBWSxJQUFJLEtBQUssT0FBTyxJQUFJLE9BQU8sS0FBSztBQUNyRCxjQUFFLE9BQU8sWUFBWSxLQUFLLEVBQUU7QUFBQSxVQUM5QixPQUFPO0FBQ0wsa0JBQU0sS0FBSyxJQUFJLFFBQVE7QUFDdkIsa0JBQU0sU0FBUyxJQUFJLEtBQUssT0FBTyxFQUFFLE9BQU87QUFDeEMsY0FBRSxPQUFPLFlBQVksSUFBSSxJQUFJLE1BQU0sU0FBUyxJQUFJLElBQUksSUFBSTtBQUN4RCxjQUFFLE9BQU8sWUFBWSxLQUFLLEtBQUssQ0FBQztBQUFBLFVBQ2xDO0FBQUEsUUFDRjtBQUFBLE1BQ0YsV0FBVyxFQUFFLFNBQVMsV0FBVztBQUMvQixVQUFFLE9BQU8sU0FBUyxPQUFPLFNBQVM7QUFDbEMsY0FBTSxNQUFNLEtBQUssYUFBYSxNQUFNLGlCQUFpQjtBQUNyRCxjQUFNLFlBQVksT0FBTyxNQUFNO0FBQy9CLGNBQU0sUUFBUSxJQUFJLElBQUk7QUFDdEIsWUFBSSxJQUFJLEtBQUs7QUFDWCxnQkFBTSxJQUFJLElBQUk7QUFDZCxZQUFFLE9BQU8sWUFBWSxJQUFJLEtBQUssT0FBTyxLQUFLLFlBQVksUUFBUSxLQUFLO0FBQUEsUUFDckUsT0FBTztBQUNMLGdCQUFNLEtBQUssSUFBSSxPQUFPO0FBQ3RCLGdCQUFNLFlBQVksRUFBRSxTQUFTLElBQUksS0FBSyxFQUFFLFNBQVMsSUFBSSxJQUFJO0FBQ3pELGdCQUFNLEtBQUssSUFBSSxLQUFLLE9BQVEsWUFBWSxRQUFTLE1BQU0sRUFBRSxPQUFPO0FBQ2hFLFlBQUUsT0FBTyxZQUFZLElBQUksUUFBUSxZQUFZLElBQUksSUFBSSxJQUFJO0FBQUEsUUFDM0Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEdBQXVCO0FBQzdDLFVBQUksS0FBSyxRQUFTO0FBQ2xCLFVBQUksRUFBRSxTQUFTLFNBQVM7QUFDdEIsWUFBSSxFQUFFLFNBQVM7QUFDYixlQUFLLGlCQUFpQixFQUFFLE9BQU8sR0FBRyxFQUFFLE9BQU8sSUFBSSxJQUFJLE1BQU0sV0FBVyxJQUFJLEdBQUc7QUFBQSxRQUM3RSxPQUFPO0FBQ0wsZUFBSyxpQkFBaUIsRUFBRSxPQUFPLEdBQUcsRUFBRSxPQUFPLElBQUksSUFBSSxVQUFVLFdBQVcsSUFBSSxJQUFJO0FBQUEsUUFDbEY7QUFBQSxNQUNGLFdBQVcsRUFBRSxTQUFTLFlBQVksRUFBRSxTQUFTO0FBQzNDLGNBQU0sTUFBTSxFQUFFLFlBQVksVUFBVSxZQUFZO0FBQ2hELGFBQUssaUJBQWlCLEVBQUUsT0FBTyxHQUFHLEVBQUUsT0FBTyxJQUFJLElBQUksRUFBRSxZQUFZLFVBQVUsYUFBYSxNQUFNLEtBQUssSUFBSSxJQUFJO0FBQUEsTUFDN0c7QUFBQSxJQUNGO0FBQUEsSUFFUSxpQkFDTixHQUNBLEdBQ0EsS0FDQSxPQUNBLFVBQ0EsU0FDTTtBQUNOLFlBQU0sT0FBTyxLQUFLLElBQ2YsS0FBSyxHQUFHLEdBQUcsS0FBSztBQUFBLFFBQ2YsWUFBWTtBQUFBLFFBQ1osVUFBVSxHQUFHLFFBQVE7QUFBQSxRQUNyQjtBQUFBLFFBQ0EsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHLEVBQ2xCLFNBQVMsRUFBRTtBQUNkLFdBQUssS0FBSyxLQUFLLEVBQUUsTUFBTSxNQUFNLEdBQUcsU0FBUyxJQUFJLElBQUksQ0FBQztBQUFBLElBQ3BEO0FBQUEsRUFDRjs7O0FDL2VPLE1BQU0sb0JBQW9CO0FBQzFCLE1BQU0sZUFBZTtBQUVyQixXQUFTLE9BQU8sR0FBbUI7QUFDeEMsV0FBTyxNQUFNLElBQUksSUFBSSxPQUFPLElBQUk7QUFBQSxFQUNsQztBQUVPLFdBQVMsT0FBTyxHQUFtQjtBQUN4QyxXQUFPLElBQUksT0FBTztBQUFBLEVBQ3BCO0FBRU8sV0FBUyxRQUFRLEdBQW1CO0FBQ3pDLFdBQU8sS0FBSyxJQUFJLE1BQU0sT0FBTyxDQUFDLElBQUk7QUFBQSxFQUNwQztBQUVPLFdBQVMsZ0JBQWdCLE9BQStCO0FBQzdELFVBQU0sRUFBRSxPQUFPLElBQUksSUFBSTtBQUN2QixVQUFNLFlBQVksUUFBUSxvQkFBb0I7QUFDOUMsVUFBTSxXQUFXLFlBQVksSUFBSTtBQUNqQyxVQUFNLEtBQUssWUFBWSxJQUFJO0FBQzNCLFVBQU0sS0FBSyxPQUFPLEdBQUc7QUFDckIsVUFBTSxNQUFNLFFBQVEsR0FBRztBQUN2QixVQUFNLFVBQVUsV0FBVztBQUMzQixVQUFNLE9BQU8sT0FBTyxHQUFHO0FBQ3ZCLFVBQU0sU0FBUyxVQUFVO0FBQ3pCLFVBQU0sU0FBUztBQUNmLFVBQU0sWUFBWSxTQUFTLG9CQUFvQixPQUFPLE1BQU07QUFDNUQsVUFBTSxZQUFZLENBQUMsYUFBYSxLQUFLLElBQUksUUFBUSxpQkFBaUIsSUFBSSxRQUFRLEtBQUssSUFBSSxNQUFNLE1BQU0sS0FBSztBQUV4RyxRQUFJLFVBQVU7QUFDZCxRQUFJLGdCQUFnQjtBQUNwQixRQUFJLE9BQXdDO0FBRTVDLFFBQUksV0FBVztBQUNiLGFBQU87QUFDUCxnQkFBVSxXQUFXLE1BQU0sUUFBUSxDQUFDLENBQUMsa0JBQWtCLGtCQUFrQixRQUFRLENBQUMsQ0FBQztBQUNuRixzQkFBZ0Isb0JBQW9CLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFBQSxJQUN0RCxXQUFXLFFBQVEsb0JBQW9CLE1BQU07QUFDM0MsYUFBTztBQUNQLGdCQUFVLG1EQUFtRCxrQkFBa0IsUUFBUSxDQUFDLENBQUM7QUFDekYsc0JBQWdCLFdBQVcsUUFBUSxvQkFBb0IsTUFBTSxRQUFRLENBQUMsQ0FBQztBQUFBLElBQ3pFLFdBQVcsV0FBVztBQUNwQixhQUFPO0FBQ1AsZ0JBQVUsNENBQTRDLEdBQUcsYUFBYSxHQUFHLFFBQVEsQ0FBQyxDQUFDLGlCQUFZLEdBQUcsUUFBUSxDQUFDLENBQUMsa0NBQWtDLE9BQU8sUUFBUSxDQUFDLENBQUM7QUFDL0osc0JBQWdCLHVCQUFrQixRQUFRO0FBQUEsSUFDNUMsV0FBVyxLQUFLLElBQUk7QUFDbEIsZ0JBQVUsUUFBUSxHQUFHLFFBQVEsQ0FBQyxDQUFDLFlBQVksR0FBRyxRQUFRLENBQUMsQ0FBQyxnRkFBZ0YsTUFBTTtBQUM5SSxzQkFBZ0Isa0JBQWtCLFFBQVE7QUFBQSxJQUM1QyxPQUFPO0FBQ0wsZ0JBQVUsUUFBUSxHQUFHLFFBQVEsQ0FBQyxDQUFDLFlBQVksR0FBRyxRQUFRLENBQUMsQ0FBQyw2RkFBNkYsTUFBTTtBQUMzSixzQkFBZ0Isa0JBQWtCLFFBQVE7QUFBQSxJQUM1QztBQUVBLFdBQU87QUFBQSxNQUNMLGFBQWE7QUFBQSxNQUNiO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFHTyxXQUFTLGNBQWMsY0FBdUIsY0FBK0I7QUFDbEYsV0FBTyxNQUFNLGVBQWUsSUFBSSxNQUFNLGVBQWUsSUFBSTtBQUFBLEVBQzNEO0FBRU8sV0FBUyxPQUFPLGNBQStCO0FBQ3BELFdBQU8sZUFBZSxNQUFNO0FBQUEsRUFDOUI7QUFFTyxXQUFTLE9BQU8sR0FBVyxjQUErQjtBQUMvRCxXQUFPLE9BQU8sWUFBWSxJQUFJLElBQUksSUFBSSxPQUFPLElBQUk7QUFBQSxFQUNuRDtBQUVPLFdBQVMsT0FBTyxHQUFtQjtBQUN4QyxXQUFPLElBQUksTUFBTTtBQUFBLEVBQ25CO0FBRU8sV0FBUyxRQUFRLEdBQVcsY0FBK0I7QUFDaEUsV0FBTyxLQUFLLElBQUksT0FBTyxZQUFZLElBQUksT0FBTyxHQUFHLFlBQVksSUFBSTtBQUFBLEVBQ25FO0FBRU8sV0FBUyxnQkFBZ0IsT0FBK0I7QUFDN0QsVUFBTSxFQUFFLE9BQU8sY0FBYyxhQUFhLElBQUk7QUFDOUMsVUFBTSxJQUFJLGNBQWMsY0FBYyxZQUFZO0FBRWxELFVBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLE9BQU8sSUFBSSxTQUFTLEdBQUcsQ0FBQztBQUN4RCxVQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssTUFBTTtBQUdoQyxVQUFNLFdBQVcsZUFBZSxLQUFLO0FBQ3JDLFVBQU0saUJBQWlCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLElBQUksVUFBVSxJQUFJLElBQUksQ0FBQztBQUN2RSxVQUFNLFdBQVcsS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLFdBQVcsS0FBSyxJQUFJLGdCQUFnQixJQUFJLENBQUMsQ0FBQztBQUNwRixVQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsTUFBTSxRQUFRO0FBRTVDLFVBQU0sS0FBSyxJQUFJLE1BQU07QUFDckIsVUFBTSxLQUFLLE9BQU8sR0FBRztBQUNyQixVQUFNLE1BQU0sUUFBUSxLQUFLLFlBQVk7QUFDckMsVUFBTSxVQUFVLFFBQVE7QUFDeEIsVUFBTSxPQUFPLE9BQU8sS0FBSyxZQUFZO0FBQ3JDLFVBQU0sU0FBUyxVQUFVO0FBR3pCLFVBQU0sU0FBUyxLQUFLLE9BQU8sSUFBSSxLQUFLLEdBQUc7QUFDdkMsVUFBTSxXQUFXLFFBQVEsSUFBSSxNQUFNLFFBQVEsUUFBUSxDQUFDLENBQUM7QUFDckQsVUFBTSxZQUFZLFdBQVcsU0FBUyxPQUFPLFFBQVEsWUFBWTtBQUVqRSxVQUFNLFlBQVksTUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLFFBQVEsS0FBSyxPQUFPLFNBQVM7QUFFM0UsUUFBSSxVQUFVO0FBQ2QsUUFBSSxnQkFBZ0I7QUFDcEIsUUFBSSxPQUF3QztBQUU1QyxRQUFJLE9BQU8sR0FBRztBQUNaLGFBQU87QUFDUCxnQkFBVSxPQUFPLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFDakMsc0JBQWdCO0FBQUEsSUFDbEIsV0FBVyxXQUFXO0FBQ3BCLGFBQU87QUFDUCxnQkFBVSxtQkFBbUIsTUFBTSxRQUFRLENBQUMsQ0FBQyxTQUFTLEdBQUcsZ0JBQWdCLEdBQUcsUUFBUSxDQUFDLENBQUMsaUJBQVksR0FBRyxRQUFRLENBQUMsQ0FBQywyQ0FBMkMsT0FBTyxRQUFRLENBQUMsQ0FBQztBQUMzSyxzQkFBZ0Isc0JBQWlCLFFBQVEscUJBQXFCLFNBQVM7QUFBQSxJQUN6RSxXQUFXLFFBQVEsV0FBVyxLQUFLO0FBQ2pDLGdCQUFVLFdBQVcsTUFBTSxRQUFRLENBQUMsQ0FBQyx3QkFBd0IsU0FBUyxRQUFRLENBQUMsQ0FBQyxvREFBb0QsR0FBRyxRQUFRLENBQUMsQ0FBQyxZQUFZLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFDMUssc0JBQWdCLHNDQUFpQyxRQUFRO0FBQUEsSUFDM0QsT0FBTztBQUNMLGdCQUFVLGdCQUFnQixHQUFHLG9CQUFvQixHQUFHLFFBQVEsQ0FBQyxDQUFDLFlBQVksR0FBRyxRQUFRLENBQUMsQ0FBQyxnRUFBZ0UsU0FBUyxRQUFRLENBQUMsQ0FBQztBQUMxSyxzQkFBZ0IsaUJBQWlCLFFBQVEsV0FBVyxTQUFTO0FBQUEsSUFDL0Q7QUFFQSxXQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsV0FBVztBQUFBLE1BQ1g7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUdPLE1BQU0sZ0JBQStCO0FBQUEsSUFDMUM7QUFBQSxNQUNFLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsY0FBYztBQUFBLE1BQ2QsYUFBYTtBQUFBLE1BQ2IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxJQUNWO0FBQUEsRUFDRjtBQUVPLFdBQVMsbUJBQW1CLE9BQXFDO0FBQ3RFLFVBQU0sT0FDSixjQUFjO0FBQUEsTUFDWixDQUFDLE1BQU0sRUFBRSxXQUFXLE1BQU0sa0JBQWtCLEVBQUUsVUFBVSxNQUFNO0FBQUEsSUFDaEUsS0FBSyxjQUFjLENBQUM7QUFFdEIsVUFBTSxRQUFRLEtBQUssZUFBZSxLQUFLO0FBQ3ZDLFVBQU0sY0FBYyxLQUFLLGVBQWU7QUFDeEMsVUFBTSxhQUFhLEtBQUssY0FBYztBQUV0QyxRQUFJLFVBQVU7QUFDZCxRQUFJLGdCQUFnQjtBQUNwQixRQUFJLE9BQXdDO0FBRTVDLFFBQUksS0FBSyxRQUFRO0FBQ2YsYUFBTztBQUNQLGdCQUFVO0FBQ1Ysc0JBQWdCO0FBQUEsSUFDbEIsV0FBVyxLQUFLLFdBQVcsVUFBVSxLQUFLLFVBQVUsUUFBUTtBQUMxRCxhQUFPO0FBQ1AsZ0JBQVU7QUFDVixzQkFBZ0I7QUFBQSxJQUNsQixXQUFXLEtBQUssV0FBVyxTQUFTLEtBQUssVUFBVSxRQUFRO0FBQ3pELGFBQU87QUFDUCxnQkFBVTtBQUNWLHNCQUFnQjtBQUFBLElBQ2xCLE9BQU87QUFDTCxhQUFPO0FBQ1AsZ0JBQVU7QUFDVixzQkFBZ0I7QUFBQSxJQUNsQjtBQUVBLFdBQU87QUFBQSxNQUNMLGdCQUFnQixNQUFNO0FBQUEsTUFDdEIsZUFBZSxNQUFNO0FBQUEsTUFDckIsY0FBYyxLQUFLO0FBQUEsTUFDbkIsYUFBYSxLQUFLO0FBQUEsTUFDbEI7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLEtBQUs7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUdPLE1BQU0sa0JBQWtCO0FBQ3hCLE1BQU0sdUJBQXVCO0FBQzdCLE1BQU0scUJBQXFCO0FBRTNCLFdBQVMsYUFBYSxHQUFtQjtBQUM5QyxXQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxDQUFDO0FBQUEsRUFDakM7QUFFTyxXQUFTLFFBQVEsR0FBbUI7QUFDekMsV0FBTyxLQUFLLE1BQU07QUFBQSxFQUNwQjtBQUVPLFdBQVMsUUFBUSxHQUFtQjtBQUN6QyxXQUFPLE1BQU0sSUFBSSxJQUFJLE9BQU8sSUFBSTtBQUFBLEVBQ2xDO0FBRU8sV0FBUyxRQUFRLEdBQW1CO0FBQ3pDLFdBQU8sSUFBSSxNQUFNO0FBQUEsRUFDbkI7QUFFTyxXQUFTLFNBQVMsR0FBbUI7QUFDMUMsV0FBTyxLQUFLLElBQUksTUFBTSxRQUFRLENBQUMsSUFBSTtBQUFBLEVBQ3JDO0FBRU8sV0FBUyxpQkFBaUIsT0FBaUM7QUFDaEUsVUFBTSxFQUFFLGFBQWEsSUFBSTtBQUV6QixVQUFNLE1BQU0sZUFBZSxLQUFLLElBQUksb0JBQW9CLE1BQU0sR0FBRyxJQUFJLE1BQU07QUFDM0UsVUFBTSxVQUFVLGFBQWEsR0FBRztBQUNoQyxVQUFNLFFBQVEsZUFBZSxLQUFLLElBQUksU0FBUyxlQUFlLElBQUk7QUFDbEUsVUFBTSxLQUFLLFFBQVEsR0FBRztBQUN0QixVQUFNLEtBQUssUUFBUSxHQUFHO0FBQ3RCLFVBQU0sTUFBTSxTQUFTLEdBQUc7QUFDeEIsVUFBTSxVQUFVLFFBQVE7QUFDeEIsVUFBTSxPQUFPLFFBQVEsR0FBRztBQUN4QixVQUFNLFNBQVMsVUFBVTtBQUl6QixVQUFNLGtCQUFrQixLQUFLLElBQUksR0FBRyxPQUFPLEtBQUssV0FBVyxNQUFNLEtBQUssSUFBSSxHQUFHLFVBQVUsS0FBSyxJQUFJLEdBQUc7QUFHbkcsUUFBSSxpQkFBaUI7QUFDckIsUUFBSSxNQUFNLG9CQUFvQjtBQUM1Qix1QkFBaUIsT0FBTyxhQUFhLEdBQUcsSUFBSSxRQUFRLEdBQUcsTUFBTSxxQkFBcUI7QUFBQSxJQUNwRixXQUFXLE1BQU0sb0JBQW9CO0FBQ25DLHVCQUFpQixPQUFPLFFBQVEsR0FBRyxJQUFJLGFBQWEsR0FBRyxNQUFNLE1BQU07QUFBQSxJQUNyRTtBQUNBLHFCQUFpQixLQUFLLElBQUksR0FBRyxjQUFjO0FBRTNDLFVBQU0sZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLE1BQU0sa0JBQWtCLENBQUM7QUFDMUUsVUFBTSxnQkFBZ0IsQ0FBQyxnQkFBZ0IsS0FBSyxJQUFJLE1BQU0sb0JBQW9CLEtBQUs7QUFDL0UsVUFBTSxpQkFBaUIsZ0JBQWdCLEtBQUssSUFBSSxNQUFNLGtCQUFrQixLQUFLO0FBQzdFLFVBQU0sWUFBWSxpQkFBaUI7QUFFbkMsUUFBSSxVQUFVO0FBQ2QsUUFBSSxnQkFBZ0I7QUFDcEIsUUFBSSxPQUF3QztBQUU1QyxRQUFJLGdCQUFnQjtBQUNsQixhQUFPO0FBQ1AsZ0JBQVUsb0RBQW9ELEdBQUcscUVBQXFFLGdCQUFnQixRQUFRLENBQUMsQ0FBQztBQUNoSyxzQkFBZ0I7QUFBQSxJQUNsQixXQUFXLGVBQWU7QUFDeEIsYUFBTztBQUNQLGdCQUFVLHFEQUFxRCxHQUFHLGFBQWEsTUFBTSxRQUFRLENBQUMsQ0FBQyx1QkFBdUIsT0FBTyxRQUFRLENBQUMsQ0FBQyxrQkFBa0IsZUFBZSxRQUFRLENBQUMsQ0FBQztBQUNsTCxzQkFBZ0IseUJBQXlCLEtBQUssTUFBTSxnQkFBZ0IsR0FBRyxDQUFDLCtDQUEwQyxlQUFlLFFBQVEsQ0FBQyxDQUFDO0FBQUEsSUFDN0ksV0FBVyxjQUFjO0FBQ3ZCLGdCQUFVLG1FQUFtRSxrQkFBa0I7QUFDL0Ysc0JBQWdCLG1CQUFtQixHQUFHO0FBQUEsSUFDeEMsV0FBVyxNQUFNLHNCQUFzQjtBQUNyQyxnQkFBVSxRQUFRLEdBQUcsUUFBUSxDQUFDLENBQUMsWUFBWSxHQUFHLFFBQVEsQ0FBQyxDQUFDLHdDQUF3QyxvQkFBb0I7QUFDcEgsc0JBQWdCLHFCQUFxQixLQUFLLE1BQU0sZ0JBQWdCLEdBQUcsQ0FBQyxrREFBNkMsZUFBZSxRQUFRLENBQUMsQ0FBQztBQUFBLElBQzVJLE9BQU87QUFDTCxnQkFBVSx1RkFBdUYsZ0JBQWdCLFFBQVEsQ0FBQyxDQUFDLHNDQUFzQyxlQUFlLFFBQVEsQ0FBQyxDQUFDO0FBQzFMLHNCQUFnQiw0QkFBNEIsS0FBSyxNQUFNLGdCQUFnQixHQUFHLENBQUM7QUFBQSxJQUM3RTtBQUVBLFdBQU87QUFBQSxNQUNMO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsY0FBYztBQUFBLE1BQ2Q7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ3JWQSxNQUFNLElBQUk7QUFDVixNQUFNLElBQUk7QUFDVixNQUFNLFFBQVE7QUFDZCxNQUFNLFFBQVE7QUFDZCxNQUFNLFFBQVE7QUFDZCxNQUFNLFFBQVE7QUFDZCxNQUFNLEtBQUssSUFBSSxRQUFRO0FBQ3ZCLE1BQU0sS0FBSyxJQUFJLFFBQVE7QUFFdkIsV0FBUyxHQUFHLEdBQVcsTUFBc0I7QUFDM0MsV0FBTyxRQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxNQUFNLENBQUMsQ0FBQyxJQUFJLE9BQVE7QUFBQSxFQUMzRDtBQUVBLFdBQVMsR0FBRyxHQUFXLE1BQXNCO0FBQzNDLFdBQU8sUUFBUSxLQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxNQUFNLENBQUMsQ0FBQyxJQUFJLE9BQVE7QUFBQSxFQUNoRTtBQUVBLFdBQVMsYUFBYSxRQUF5QztBQUM3RCxXQUFPLE9BQ0osSUFBSSxDQUFDLENBQUMsR0FBRyxDQUFDLEdBQUcsTUFBTSxHQUFHLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxFQUFFLEVBQzFFLEtBQUssR0FBRztBQUFBLEVBQ2I7QUFFQSxXQUFTLFVBQVUsTUFBYyxNQUFjLFFBQXdCO0FBQ3JFLFVBQU0sU0FBUyxDQUFDLEdBQUcsT0FBTyxNQUFNLE9BQU8sS0FBSyxPQUFPLE1BQU0sSUFBSTtBQUM3RCxVQUFNLFNBQVMsQ0FBQyxHQUFHLE9BQU8sTUFBTSxPQUFPLEtBQUssT0FBTyxNQUFNLElBQUk7QUFDN0QsUUFBSSxNQUFNO0FBRVYsZUFBVyxNQUFNLFFBQVE7QUFDdkIsWUFBTSxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQ3JCLGFBQU8sYUFBYSxLQUFLLFNBQVMsRUFBRSxRQUFRLENBQUMsQ0FBQyxTQUFTLElBQUksS0FBSyxTQUFTLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFDckYsYUFBTyxZQUFZLFFBQVEsQ0FBQyxTQUFTLElBQUksR0FBRyxRQUFRLENBQUMsQ0FBQywwRkFBMEYsR0FBRyxRQUFRLENBQUMsQ0FBQztBQUFBLElBQy9KO0FBRUEsZUFBVyxNQUFNLFFBQVE7QUFDdkIsWUFBTSxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQ3JCLGFBQU8sYUFBYSxFQUFFLFFBQVEsQ0FBQyxDQUFDLFNBQVMsS0FBSyxTQUFTLEVBQUUsUUFBUSxDQUFDLENBQUMsU0FBUyxRQUFRLEVBQUU7QUFDdEYsYUFBTyxZQUFZLEVBQUUsUUFBUSxDQUFDLENBQUMsUUFBUSxJQUFJLEVBQUUsNEZBQTRGLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFBQSxJQUN4SjtBQUdBLFdBQU8sYUFBYSxLQUFLLFNBQVMsS0FBSyxTQUFTLEtBQUssU0FBUyxRQUFRLEVBQUU7QUFDeEUsV0FBTyxhQUFhLEtBQUssU0FBUyxRQUFRLEVBQUUsU0FBUyxJQUFJLEtBQUssU0FBUyxRQUFRLEVBQUU7QUFDakYsV0FBTyxZQUFZLElBQUksS0FBSyxRQUFRLElBQUksQ0FBQywwRkFBMEYsTUFBTTtBQUN6SSxXQUFPO0FBQUEsRUFDVDtBQUVPLFdBQVMsZ0JBQWdCLEdBQXdCO0FBQ3RELFVBQU0sT0FBTztBQUNiLFVBQU0sT0FBTztBQUdiLFVBQU0sUUFBaUMsQ0FBQztBQUN4QyxVQUFNLFNBQWtDLENBQUM7QUFDekMsYUFBUyxJQUFJLElBQUksS0FBSyxNQUFNLEtBQUssR0FBRztBQUNsQyxZQUFNLEtBQUssQ0FBQyxHQUFHLEdBQUcsSUFBSSxHQUFHLEdBQUcsT0FBTyxDQUFDLEdBQUcsSUFBSSxDQUFDLENBQUM7QUFDN0MsWUFBTSxNQUFNLFFBQVEsQ0FBQztBQUNyQixVQUFJLE9BQU8sS0FBTSxRQUFPLEtBQUssQ0FBQyxHQUFHLEdBQUcsSUFBSSxHQUFHLEdBQUcsS0FBSyxJQUFJLENBQUMsQ0FBQztBQUFBLElBQzNEO0FBR0EsUUFBSSxhQUFhO0FBQ2pCLFFBQUksQ0FBQyxFQUFFLGFBQWEsRUFBRSxNQUFNLEdBQUc7QUFDN0IsWUFBTSxLQUFLLEdBQUcsR0FBRyxJQUFJO0FBQ3JCLFlBQU0sS0FBSyxHQUFHLEVBQUUsS0FBSyxJQUFJO0FBQ3pCLFlBQU0sS0FBSyxHQUFHLEVBQUUsT0FBTyxJQUFJO0FBQzNCLFlBQU0sT0FBTyxHQUFHLEtBQUssSUFBSSxNQUFNLEVBQUUsR0FBRyxHQUFHLElBQUk7QUFDM0MsWUFBTSxNQUFNLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDN0IsWUFBTSxJQUFJLEtBQUssSUFBSSxPQUFPLEVBQUU7QUFDNUIsWUFBTSxPQUFPLEVBQUUsVUFBVSxJQUFJLDBCQUEwQjtBQUN2RCxtQkFBYSxZQUFZLEdBQUcsUUFBUSxDQUFDLENBQUMsUUFBUSxJQUFJLFFBQVEsQ0FBQyxDQUFDLGFBQWEsS0FBSyxJQUFJLFFBQVEsQ0FBQyxDQUFDLGFBQWEsRUFBRSxRQUFRLENBQUMsQ0FBQyxXQUFXLElBQUk7QUFBQSxJQUN0STtBQUVBLFVBQU0sTUFBTSxHQUFHLEVBQUUsYUFBYSxJQUFJO0FBQ2xDLFVBQU0sVUFBVSxHQUFHLEVBQUUsT0FBTyxJQUFJO0FBQ2hDLFVBQU0sVUFBVSxHQUFHLEVBQUUsS0FBSyxJQUFJO0FBQzlCLFVBQU0sTUFBTSxHQUFHLEVBQUUsSUFBSSxJQUFJO0FBRXpCLFdBQU87QUFBQSx3QkFDZSxDQUFDLElBQUksQ0FBQztBQUFBLFFBQ3RCLFVBQVUsTUFBTSxNQUFNLG9CQUFvQixDQUFDO0FBQUEsUUFDM0MsVUFBVTtBQUFBO0FBQUEsa0JBRUEsS0FBSyxTQUFTLElBQUksUUFBUSxDQUFDLENBQUMsU0FBUyxJQUFJLEtBQUssU0FBUyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsaUJBQ3RFLElBQUksUUFBUSxDQUFDLFNBQVMsTUFBTSxHQUFHLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBLGlCQUd6QyxhQUFhLE1BQU0sQ0FBQztBQUFBLGlCQUNwQixhQUFhLEtBQUssQ0FBQztBQUFBO0FBQUE7QUFBQSxRQUk1QixLQUFLLElBQUksRUFBRSxRQUFRLEVBQUUsV0FBVyxJQUFJLE9BQ2hDLGFBQWEsS0FBSyxTQUFTLFFBQVEsUUFBUSxDQUFDLENBQUMsU0FBUyxJQUFJLEtBQUssU0FBUyxRQUFRLFFBQVEsQ0FBQyxDQUFDLGFBQWEsRUFBRSxZQUFZLFlBQVksU0FBUywyQkFDMUksRUFDTjtBQUFBO0FBQUE7QUFBQSxrQkFHWSxRQUFRLFFBQVEsQ0FBQyxDQUFDLFNBQVMsS0FBSyxTQUFTLFFBQVEsUUFBUSxDQUFDLENBQUMsU0FBUyxRQUFRLEVBQUU7QUFBQTtBQUFBO0FBQUEsb0JBRzVFLEdBQUcsRUFBRSxRQUFRLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxTQUFTLEdBQUcsRUFBRSxhQUFhLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQSxvQkFHeEUsUUFBUSxRQUFRLENBQUMsQ0FBQyxTQUFTLElBQUksUUFBUSxDQUFDLENBQUM7QUFBQSxvQkFDekMsUUFBUSxRQUFRLENBQUMsQ0FBQyxTQUFTLFFBQVEsUUFBUSxDQUFDLENBQUMsbUJBQW1CLEVBQUUsWUFBWSxZQUFZLFNBQVM7QUFBQTtBQUFBLFFBRy9HLEVBQUUsWUFDRSxZQUFZLFFBQVEsRUFBRSxRQUFRLFFBQVEsRUFBRTtBQUFBLHdCQUM1QixRQUFRLEdBQUcsUUFBUSxRQUFRLEVBQUUsdUlBQ3pDLEVBQ047QUFBQTtBQUFBO0FBQUEsRUFHTjtBQUVPLFdBQVMsZ0JBQWdCLEdBQWdCLGNBQStCO0FBQzdFLFVBQU0sT0FBTztBQUNiLFVBQU0sT0FBTztBQUNiLFVBQU0sSUFBSSxFQUFFO0FBRVosVUFBTSxPQUFnQyxDQUFDO0FBQ3ZDLFVBQU0sUUFBaUMsQ0FBQztBQUN4QyxVQUFNLFFBQWlDLENBQUM7QUFDeEMsVUFBTSxTQUFrQyxDQUFDO0FBRXpDLGFBQVMsSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLEdBQUc7QUFDakMsWUFBTSxLQUFLLElBQUksTUFBTTtBQUNyQixVQUFJLE1BQU0sS0FBSyxNQUFNLEtBQU0sTUFBSyxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxDQUFDLENBQUM7QUFDaEUsWUFBTSxLQUFLLElBQUksTUFBTTtBQUNyQixVQUFJLE1BQU0sS0FBSyxNQUFNLEtBQU0sT0FBTSxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxDQUFDLENBQUM7QUFDakUsWUFBTSxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLE9BQU8sQ0FBQyxHQUFHLElBQUksQ0FBQyxDQUFDO0FBQzdDLFVBQUksS0FBSyxJQUFJO0FBQ1gsY0FBTSxNQUFNLFFBQVEsR0FBRyxZQUFZO0FBQ25DLFlBQUksT0FBTyxLQUFNLFFBQU8sS0FBSyxDQUFDLEdBQUcsR0FBRyxJQUFJLEdBQUcsR0FBRyxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQUEsTUFDM0Q7QUFBQSxJQUNGO0FBRUEsUUFBSSxhQUFhO0FBQ2pCLFFBQUksRUFBRSxNQUFNLEdBQUc7QUFDYixZQUFNLEtBQUssR0FBRyxHQUFHLElBQUk7QUFDckIsWUFBTSxLQUFLLEdBQUcsRUFBRSxLQUFLLElBQUk7QUFDekIsWUFBTUMsTUFBSyxHQUFHLEVBQUUsT0FBTyxJQUFJO0FBQzNCLFlBQU0sT0FBTyxHQUFHLEtBQUssSUFBSSxNQUFNLEVBQUUsR0FBRyxHQUFHLElBQUk7QUFDM0MsWUFBTSxPQUFPLEVBQUUsVUFBVSxJQUFJLDBCQUEwQjtBQUN2RCxtQkFBYSxZQUFZLEdBQUcsUUFBUSxDQUFDLENBQUMsUUFBUSxLQUFLLElBQUlBLEtBQUksSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDLGFBQWEsS0FBSyxJQUFJLFFBQVEsQ0FBQyxDQUFDLGFBQWEsS0FBSyxJQUFJLE9BQU9BLEdBQUUsRUFBRSxRQUFRLENBQUMsQ0FBQyxXQUFXLElBQUk7QUFBQSxJQUN2SztBQUVBLFVBQU0sS0FBSyxHQUFHLEVBQUUsS0FBSyxJQUFJO0FBQ3pCLFVBQU0sS0FBSyxHQUFHLEVBQUUsT0FBTyxJQUFJO0FBQzNCLFVBQU0sTUFBTSxHQUFHLEtBQUssSUFBSSxHQUFHLEVBQUUsRUFBRSxHQUFHLElBQUk7QUFDdEMsVUFBTSxNQUFNLEdBQUcsRUFBRSxJQUFJLElBQUk7QUFFekIsV0FBTztBQUFBLHdCQUNlLENBQUMsSUFBSSxDQUFDO0FBQUEsUUFDdEIsVUFBVSxNQUFNLE1BQU0scUJBQXFCLENBQUM7QUFBQSxRQUM1QyxVQUFVO0FBQUEsaUJBQ0QsYUFBYSxJQUFJLENBQUM7QUFBQSxpQkFDbEIsYUFBYSxLQUFLLENBQUM7QUFBQSxpQkFDbkIsYUFBYSxNQUFNLENBQUM7QUFBQSxpQkFDcEIsYUFBYSxLQUFLLENBQUM7QUFBQTtBQUFBO0FBQUEsa0JBR2xCLEdBQUcsUUFBUSxDQUFDLENBQUMsU0FBUyxLQUFLLFNBQVMsR0FBRyxRQUFRLENBQUMsQ0FBQyxTQUFTLFFBQVEsRUFBRTtBQUFBO0FBQUE7QUFBQSxvQkFHbEUsR0FBRyxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDLFNBQVMsR0FBRyxPQUFPLEVBQUUsTUFBTSxHQUFHLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUEsb0JBRTNFLEdBQUcsUUFBUSxDQUFDLENBQUMsU0FBUyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsb0JBQ3BDLEdBQUcsUUFBUSxDQUFDLENBQUMsU0FBUyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsb0JBQ3BDLEdBQUcsUUFBUSxDQUFDLENBQUMsU0FBUyxHQUFHLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBLEVBR3ZEO0FBRU8sV0FBUyxpQkFBaUIsR0FBeUI7QUFDeEQsVUFBTSxPQUFPO0FBQ2IsVUFBTSxPQUFPO0FBRWIsVUFBTSxPQUFnQyxDQUFDO0FBQ3ZDLFVBQU0sUUFBaUMsQ0FBQztBQUN4QyxVQUFNLFFBQWlDLENBQUM7QUFDeEMsVUFBTSxTQUFrQyxDQUFDO0FBRXpDLGFBQVMsSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLEdBQUc7QUFDakMsWUFBTSxLQUFLLGFBQWEsQ0FBQztBQUN6QixVQUFJLE1BQU0sS0FBSyxNQUFNLEtBQU0sTUFBSyxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxDQUFDLENBQUM7QUFDaEUsWUFBTSxLQUFLLFFBQVEsQ0FBQztBQUNwQixVQUFJLE1BQU0sS0FBSyxNQUFNLEtBQU0sT0FBTSxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxDQUFDLENBQUM7QUFDakUsWUFBTSxLQUFLLENBQUMsR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLFFBQVEsQ0FBQyxHQUFHLElBQUksQ0FBQyxDQUFDO0FBQzlDLFVBQUksS0FBSyxJQUFJO0FBQ1gsY0FBTSxNQUFNLFNBQVMsQ0FBQztBQUN0QixZQUFJLE9BQU8sS0FBTSxRQUFPLEtBQUssQ0FBQyxHQUFHLEdBQUcsSUFBSSxHQUFHLEdBQUcsS0FBSyxJQUFJLENBQUMsQ0FBQztBQUFBLE1BQzNEO0FBQUEsSUFDRjtBQUdBLFVBQU0sU0FBUyxHQUFHLEdBQUcsR0FBRyxJQUFJLEVBQUUsUUFBUSxDQUFDLENBQUMsSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUksR0FBRyxFQUFFLEtBQUssSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUksR0FBRyxhQUFhLEVBQUUsR0FBRyxHQUFHLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxJQUFJLEdBQUcsRUFBRSxLQUFLLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxJQUFJLEdBQUcsRUFBRSxPQUFPLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxJQUFJLEdBQUcsR0FBRyxJQUFJLEVBQUUsUUFBUSxDQUFDLENBQUMsSUFBSSxHQUFHLEVBQUUsT0FBTyxJQUFJLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFHclEsUUFBSSxVQUFVO0FBQ2QsUUFBSSxFQUFFLGlCQUFpQixLQUFLO0FBQzFCLFlBQU0sS0FBSyxHQUFHLEVBQUUsS0FBSyxJQUFJO0FBQ3pCLFlBQU0sS0FBSyxHQUFHLEVBQUUsY0FBYyxJQUFJO0FBQ2xDLFlBQU0sTUFBTSxHQUFHLGFBQWEsRUFBRSxHQUFHLEdBQUcsSUFBSTtBQUN4QyxZQUFNLE9BQU8sR0FBRyxRQUFRLEVBQUUsR0FBRyxHQUFHLElBQUk7QUFDcEMsWUFBTSxNQUFNLEdBQUcsYUFBYSxFQUFFLFlBQVksR0FBRyxJQUFJO0FBQ2pELGdCQUFVLG9CQUFvQixHQUFHLFFBQVEsQ0FBQyxDQUFDLElBQUksSUFBSSxRQUFRLENBQUMsQ0FBQyxJQUFJLEdBQUcsUUFBUSxDQUFDLENBQUMsSUFBSSxLQUFLLFFBQVEsQ0FBQyxDQUFDLElBQUksR0FBRyxRQUFRLENBQUMsQ0FBQyxJQUFJLElBQUksUUFBUSxDQUFDLENBQUM7QUFBQSxJQUN0STtBQUdBLFVBQU0sS0FBSyxHQUFHLEdBQUcsSUFBSTtBQUNyQixVQUFNLEtBQUssR0FBRyxFQUFFLEtBQUssSUFBSTtBQUN6QixVQUFNLEtBQUssR0FBRyxFQUFFLE9BQU8sSUFBSTtBQUMzQixVQUFNLE9BQU8sR0FBRyxLQUFLLElBQUksTUFBTSxFQUFFLEdBQUcsR0FBRyxJQUFJO0FBQzNDLFVBQU0sV0FBVyxFQUFFLFVBQVUsSUFBSSwwQkFBMEI7QUFDM0QsVUFBTSxXQUFXLFlBQVksR0FBRyxRQUFRLENBQUMsQ0FBQyxRQUFRLEtBQUssSUFBSSxJQUFJLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQyxhQUFhLEtBQUssSUFBSSxRQUFRLENBQUMsQ0FBQyxhQUFhLEtBQUssSUFBSSxPQUFPLEVBQUUsRUFBRSxRQUFRLENBQUMsQ0FBQyxXQUFXLFFBQVE7QUFFN0ssVUFBTSxPQUFPLEdBQUcsRUFBRSxVQUFVLElBQUk7QUFFaEMsV0FBTztBQUFBLHdCQUNlLENBQUMsSUFBSSxDQUFDO0FBQUEsUUFDdEIsVUFBVSxNQUFNLE1BQU0sbUJBQW1CLENBQUM7QUFBQTtBQUFBLHlCQUV6QixNQUFNO0FBQUE7QUFBQSxRQUV2QixRQUFRO0FBQUE7QUFBQSxRQUVSLE9BQU87QUFBQTtBQUFBLGlCQUVFLGFBQWEsSUFBSSxDQUFDO0FBQUEsaUJBQ2xCLGFBQWEsS0FBSyxDQUFDO0FBQUEsaUJBQ25CLGFBQWEsTUFBTSxDQUFDO0FBQUEsaUJBQ3BCLGFBQWEsS0FBSyxDQUFDO0FBQUE7QUFBQSxRQUc1QixFQUFFLGVBQ0UsYUFBYSxLQUFLLFNBQVMsS0FBSyxRQUFRLENBQUMsQ0FBQyxTQUFTLElBQUksS0FBSyxTQUFTLEtBQUssUUFBUSxDQUFDLENBQUM7QUFBQSx3QkFDeEUsSUFBSSxRQUFRLENBQUMsU0FBUyxPQUFPLEdBQUcsUUFBUSxDQUFDLENBQUMsdUhBQ3RELEVBQ047QUFBQTtBQUFBLGtCQUVZLEdBQUcsUUFBUSxDQUFDLENBQUMsU0FBUyxLQUFLLFNBQVMsR0FBRyxRQUFRLENBQUMsQ0FBQyxTQUFTLFFBQVEsRUFBRTtBQUFBLG9CQUNsRSxHQUFHLFFBQVEsQ0FBQyxDQUFDLFNBQVMsR0FBRyxRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQSxFQUd2RDtBQUVPLFdBQVMsb0JBQ2QsR0FDQSxjQUNhO0FBQ2IsVUFBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLFNBQUssWUFBWTtBQUVqQixVQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsU0FBSyxZQUFZO0FBRWpCLFVBQU0sU0FBUyxTQUFTLGNBQWMsS0FBSztBQUMzQyxXQUFPLFlBQVk7QUFDbkIsV0FBTyxZQUFZO0FBQ25CLFNBQUssWUFBWSxNQUFNO0FBRXZCLFVBQU0sVUFBVSxTQUFTLGNBQWMsS0FBSztBQUM1QyxZQUFRLFlBQVk7QUFDcEIsWUFBUSxZQUFZO0FBQ3BCLFNBQUssWUFBWSxPQUFPO0FBRXhCLFVBQU0sU0FBUyxTQUFTLGNBQWMsS0FBSztBQUMzQyxXQUFPLFlBQVk7QUFDbkIsV0FBTyxZQUFZO0FBQ25CLFNBQUssWUFBWSxNQUFNO0FBRXZCLFVBQU0sT0FBc0U7QUFBQSxNQUMxRSxFQUFFLE9BQU8sUUFBUSxPQUFPLGtCQUFrQixLQUFLLFlBQVk7QUFBQSxNQUMzRCxFQUFFLE9BQU8sT0FBTyxPQUFPLHNCQUFzQixLQUFLLFlBQVk7QUFBQSxJQUNoRTtBQUVBLGVBQVcsT0FBTyxNQUFNO0FBQ3RCLFlBQU0sS0FBSyxTQUFTLGNBQWMsS0FBSztBQUN2QyxTQUFHLFlBQVk7QUFDZixTQUFHLFlBQVksK0JBQStCLElBQUksS0FBSyxpQkFBaUIsSUFBSSxHQUFHO0FBQy9FLFdBQUssWUFBWSxFQUFFO0FBRW5CLGlCQUFXLFVBQVUsQ0FBQyxRQUFRLEtBQUssR0FBd0I7QUFDekQsY0FBTSxPQUFPLEVBQUUsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFdBQVcsSUFBSSxTQUFTLEVBQUUsVUFBVSxNQUFNO0FBQzdFLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxFQUFFLG1CQUFtQixJQUFJLFNBQVMsRUFBRSxrQkFBa0IsUUFBUTtBQUNoRSxjQUFJLFVBQVUsSUFBSSxVQUFVO0FBQUEsUUFDOUI7QUFDQSxZQUFJLEtBQUssUUFBUTtBQUNmLGNBQUksVUFBVSxJQUFJLE1BQU07QUFBQSxRQUMxQjtBQUNBLFlBQUksWUFBWTtBQUFBO0FBQUEsbUNBRWEsS0FBSyxZQUFZO0FBQUE7QUFBQSxxQ0FFZixLQUFLLFdBQVc7QUFBQTtBQUFBLCtCQUV0QixLQUFLLFNBQVMsYUFBYSxFQUFFLEtBQUssS0FBSyxTQUFTLG9CQUFlLEtBQUssS0FBSztBQUFBO0FBRWxHLFlBQUksaUJBQWlCLFNBQVMsTUFBTSxhQUFhLElBQUksT0FBTyxNQUFNLENBQUM7QUFDbkUsYUFBSyxZQUFZLEdBQUc7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFFQSxTQUFLLFlBQVksSUFBSTtBQUNyQixXQUFPO0FBQUEsRUFDVDs7O0FDOVNBLE1BQU0sY0FHRjtBQUFBLElBQ0YsTUFBTTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLE1BQ1YsT0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLE1BQU07QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxNQUNMLFVBQVU7QUFBQSxNQUNWLE9BQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsTUFDVixPQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0EsT0FBTztBQUFBLE1BQ0wsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLE1BQ1YsT0FDRTtBQUFBLElBQ0o7QUFBQSxFQUNGO0FBRU8sTUFBTSxzQkFBTixNQUEwQjtBQUFBLElBQ3ZCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxlQUFlO0FBQUE7QUFBQSxJQUdmLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsYUFBYSxNQUFNLEtBQUssU0FBUyxpQkFBb0MsWUFBWSxDQUFDO0FBQUEsSUFDbEYsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN6RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDeEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFDNUMsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDbkQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBRTVELFlBQVksY0FBMkIsUUFBdUM7QUFDNUUsV0FBSyxRQUFRO0FBQ2IsV0FBSyxTQUFTO0FBQ2QsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLFlBQVksT0FBOEI7QUFDL0MsV0FBSyxRQUFRO0FBQ2IsV0FBSyxNQUFNLGFBQWEsS0FBSyxNQUFNLFdBQVcsT0FBTztBQUNyRCxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sV0FBd0I7QUFDN0IsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBRU8sa0JBQTBCO0FBQy9CLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsYUFBTyxDQUFDLEVBQUUsTUFBTSxFQUFFLE1BQU0sRUFBRSxTQUFTLEVBQUUsS0FBSyxFQUFFLE9BQU8sT0FBTyxFQUFFO0FBQUEsSUFDOUQ7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFVBQUksS0FBSyxNQUFNLFdBQVcsVUFBVztBQUNyQyx3QkFBa0I7QUFDbEIsY0FBUTtBQUNSLFdBQUssTUFBTSxTQUFTO0FBQ3BCLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLE9BQU8sYUFBYSxLQUFLO0FBQzlCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxhQUFhLFFBQXdCO0FBQzFDLFVBQUksS0FBSyxNQUFNLGlCQUFpQixPQUFRO0FBQ3hDLHdCQUFrQjtBQUNsQixjQUFRO0FBQ1IsV0FBSyxNQUFNLGVBQWU7QUFDMUIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLHdCQUFrQjtBQUNsQixXQUFLLE1BQU0saUJBQWlCO0FBRTVCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZ0JBQWdCO0FBQ3BCLFVBQUksV0FBVztBQUNmLFVBQUksU0FBUztBQUViLFVBQUksUUFBUSxRQUFRO0FBQ2xCLGNBQU0sSUFBSSxnQkFBZ0IsS0FBSyxNQUFNLElBQUk7QUFDekMsb0JBQVksS0FBSyxNQUFNLEVBQUUsTUFBTTtBQUMvQixZQUFJLEVBQUUsV0FBVztBQUNmLG1CQUFTO0FBQ1Qsb0JBQVU7QUFDVixxQkFBVyxPQUFPLEtBQUssTUFBTSxhQUFhLDJEQUEyRCxLQUFLLElBQUksU0FBUyxDQUFDO0FBQ3hILGVBQUssT0FBTyxzQkFBc0IsYUFBYSxTQUFTO0FBQUEsUUFDMUQsT0FBTztBQUNMLGNBQUksRUFBRSxhQUFhLENBQUMsS0FBSyxNQUFNLFFBQVEsTUFBTTtBQUMzQyxpQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQiw0QkFBZ0I7QUFBQSxVQUNsQjtBQUNBLHFCQUFXLEVBQUUsWUFDVCxPQUFPLEtBQUssTUFBTSxhQUFhLCtCQUErQixTQUFTLGFBQ3ZFLE9BQU8sS0FBSyxNQUFNLGFBQWEsMkJBQTJCLGFBQWEsSUFBSSxNQUFNLEVBQUUsSUFBSSxTQUFTO0FBQ3BHLGVBQUssT0FBTyxzQkFBc0IsR0FBRyxhQUFhLElBQUksTUFBTSxFQUFFLElBQUksU0FBUyxJQUFJLGFBQWEsSUFBSSxZQUFZLFNBQVM7QUFBQSxRQUN2SDtBQUFBLE1BQ0YsV0FBVyxRQUFRLFFBQVE7QUFDekIsY0FBTSxJQUFJLGdCQUFnQixLQUFLLE1BQU0sSUFBSTtBQUN6QyxvQkFBWSxLQUFLLE1BQU0sRUFBRSxNQUFNO0FBQy9CLFlBQUksRUFBRSxhQUFhLENBQUMsS0FBSyxNQUFNLFFBQVEsTUFBTTtBQUMzQyxlQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsbUJBQVcsRUFBRSxZQUNULE9BQU8sS0FBSyxNQUFNLGFBQWEsZ0NBQWdDLFNBQVMsYUFDeEUsT0FBTyxLQUFLLE1BQU0sYUFBYSxZQUFZLEVBQUUsR0FBRyxVQUFVLGFBQWEsSUFBSSxNQUFNLEVBQUUsSUFBSSxTQUFTO0FBQ3BHLGFBQUssT0FBTyxzQkFBc0IsR0FBRyxhQUFhLElBQUksTUFBTSxFQUFFLElBQUksU0FBUyxJQUFJLGFBQWEsSUFBSSxZQUFZLFNBQVM7QUFBQSxNQUN2SCxXQUFXLFFBQVEsV0FBVztBQUM1QixjQUFNLElBQUksbUJBQW1CLEtBQUssTUFBTSxPQUFPO0FBQy9DLG9CQUFZLEVBQUU7QUFDZCxZQUFJLEVBQUUsVUFBVSxDQUFDLEtBQUssTUFBTSxRQUFRLFNBQVM7QUFDM0MsZUFBSyxNQUFNLFFBQVEsVUFBVTtBQUM3QiwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLG1CQUFXLEVBQUUsU0FDVCxPQUFPLEtBQUssTUFBTSxhQUFhLGdDQUFnQyxTQUFTLGNBQ3hFLE9BQU8sS0FBSyxNQUFNLGFBQWEsOEJBQXlCLFNBQVMsZUFBZSxFQUFFLFdBQVc7QUFDakcsYUFBSyxPQUFPLHNCQUFzQixFQUFFLFNBQVMsbUJBQW1CLEtBQUssU0FBUyxLQUFLLFNBQVM7QUFBQSxNQUM5RixPQUFPO0FBQ0wsY0FBTSxJQUFJLGlCQUFpQixLQUFLLE1BQU0sS0FBSztBQUMzQyxvQkFBWSxLQUFLLE1BQU0sRUFBRSxNQUFNO0FBQy9CLFlBQUksRUFBRSxhQUFjLE1BQUssTUFBTSxNQUFNLGtCQUFrQjtBQUFBLFlBQ2xELE1BQUssTUFBTSxNQUFNLHNCQUFzQjtBQUU1QyxZQUFJLEVBQUUsYUFBYSxDQUFDLEtBQUssTUFBTSxRQUFRLE9BQU87QUFDNUMsZUFBSyxNQUFNLFFBQVEsUUFBUTtBQUMzQiwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLG1CQUFXLEVBQUUsZ0JBQWdCLEVBQUUsWUFDM0IsT0FBTyxLQUFLLE1BQU0sYUFBYSwwQ0FBMEMsRUFBRSxnQkFBZ0IsUUFBUSxDQUFDLENBQUMsTUFDckcsRUFBRSxZQUNBLE9BQU8sS0FBSyxNQUFNLGFBQWEsdUNBQXVDLFNBQVMsVUFBVSxFQUFFLGVBQWUsUUFBUSxDQUFDLENBQUMsTUFDcEgsT0FBTyxLQUFLLE1BQU0sYUFBYSwyQkFBMkIsRUFBRSxHQUFHLGVBQWUsYUFBYSxJQUFJLE1BQU0sRUFBRSxJQUFJLFNBQVM7QUFDMUgsYUFBSyxPQUFPO0FBQUEsVUFDVixFQUFFLGdCQUFnQixFQUFFLFlBQVksMkJBQXNCLEtBQUssU0FBUztBQUFBLFVBQ3BFO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLE1BQU0sZUFBZTtBQUUxQixVQUFJLGVBQWU7QUFDakIsb0JBQVk7QUFDWixjQUFNLFFBQVEsS0FBSyxnQkFBZ0I7QUFDbkMsYUFBSztBQUFBLFVBQ0gsVUFBVSxJQUNOLHdEQUNBLHFCQUFxQixLQUFLLFFBQVEsWUFBWSxHQUFHLEVBQUUsR0FBRztBQUFBLFVBQzFEO0FBQUEsUUFDRjtBQUFBLE1BQ0YsV0FBVyxDQUFDLFFBQVE7QUFDbEIsaUJBQVM7QUFDVCxhQUFLLFVBQVUsVUFBVSxLQUFLO0FBQUEsTUFDaEMsT0FBTztBQUNMLGFBQUssVUFBVSxVQUFVLElBQUk7QUFBQSxNQUMvQjtBQUVBLFdBQUssVUFBVTtBQUNmLFdBQUssU0FBUyxLQUFLLEtBQUs7QUFBQSxJQUMxQjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxDQUFDO0FBQzlELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDakQsWUFBSSxFQUFFLFdBQVcsS0FBSyxhQUFjLE1BQUssVUFBVTtBQUFBLE1BQ3JELENBQUM7QUFFRCxpQkFBVyxPQUFPLEtBQUssWUFBWTtBQUNqQyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sU0FBUyxJQUFJLFFBQVE7QUFDM0IsY0FBSSxPQUFRLE1BQUssYUFBYSxNQUFNO0FBQUEsUUFDdEMsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLFVBQVUsQ0FBQztBQUVoRSxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQywwQkFBa0I7QUFDbEIsd0JBQWdCO0FBQ2hCLGFBQUssaUJBQWlCO0FBQUEsTUFDeEIsQ0FBQztBQUVELFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQzVDLDBCQUFrQjtBQUNsQixnQkFBUTtBQUNSLGFBQUssaUJBQWlCO0FBQ3RCLGFBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQzNDLENBQUM7QUFFRCxXQUFLLGNBQWMsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRCxnQkFBUTtBQUNSLGFBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3hDLENBQUM7QUFFRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQy9DLFlBQUksRUFBRSxXQUFXLEtBQUssWUFBWTtBQUNoQyxlQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxRQUN4QztBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixZQUFNLFFBQVEsYUFBYTtBQUMzQixXQUFLLFFBQVEsY0FBYyxRQUFRLFVBQVU7QUFDN0MsV0FBSyxRQUFRLE1BQU0sVUFBVSxRQUFRLFNBQVM7QUFBQSxJQUNoRDtBQUFBLElBRVEsVUFBVSxLQUFhLFFBQXVCO0FBQ3BELFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssWUFBWSxVQUFVLE9BQU8sUUFBUSxNQUFNO0FBQ2hELFdBQUssWUFBWSxVQUFVLElBQUksTUFBTTtBQUNyQyxVQUFJLEtBQUssV0FBWSxRQUFPLGFBQWEsS0FBSyxVQUFVO0FBQ3hELFdBQUssYUFBYSxPQUFPLFdBQVcsTUFBTTtBQUN4QyxhQUFLLFlBQVksVUFBVSxPQUFPLE1BQU07QUFBQSxNQUMxQyxHQUFHLElBQUk7QUFBQSxJQUNUO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsWUFBTSxRQUFvQixDQUFDLFFBQVEsUUFBUSxXQUFXLE9BQU87QUFDN0QsV0FBSyxVQUFVLFlBQVksTUFDeEIsSUFBSSxDQUFDLE9BQU87QUFDWCxjQUFNLE9BQU8sWUFBWSxFQUFFO0FBQzNCLGNBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxFQUFFO0FBQ2xDLGVBQU87QUFBQTtBQUFBO0FBQUEsc0JBR08sS0FBSyxJQUFJLFdBQU0sS0FBSyxHQUFHO0FBQUEsbUNBQ1YsT0FBTyxZQUFZLFNBQVMsS0FBSyxPQUFPLG9CQUFlLGFBQWE7QUFBQTtBQUFBLGlCQUV0RixLQUFLLEtBQUs7QUFBQTtBQUFBO0FBQUEsTUFHckIsQ0FBQyxFQUNBLEtBQUssRUFBRTtBQUFBLElBQ1o7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxPQUFPLFlBQVksR0FBRztBQUc1QixZQUFNLFVBQVUsS0FBSyxNQUFNLFdBQVc7QUFDdEMsV0FBSyxhQUFhLFVBQVUsT0FBTyxVQUFVLENBQUMsT0FBTztBQUNyRCxlQUFTLGVBQWUsU0FBUyxHQUFHLFVBQVUsT0FBTyxZQUFZLE9BQU87QUFHeEUsaUJBQVcsT0FBTyxLQUFLLFlBQVk7QUFDakMsY0FBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFNLFdBQVcsS0FBSyxNQUFNLFFBQVEsRUFBRTtBQUN0QyxZQUFJLFVBQVUsT0FBTyxVQUFVLE9BQU8sR0FBRztBQUN6QyxZQUFJLFVBQVUsT0FBTyxZQUFZLFFBQVE7QUFDekMsY0FBTSxRQUFRLElBQUksY0FBYyxZQUFZO0FBQzVDLFlBQUksT0FBTztBQUNULGdCQUFNLGNBQWMsV0FDaEIsV0FDQSxPQUFPLFNBQ0wsT0FDQSxPQUFPLFNBQ0wsT0FDQSxPQUFPLFlBQ0wsT0FDQTtBQUFBLFFBQ1o7QUFBQSxNQUNGO0FBRUEsV0FBSyxXQUFXLGNBQWMsR0FBRyxLQUFLLGdCQUFnQixDQUFDO0FBQ3ZELFdBQUssVUFBVSxjQUFjLEdBQUcsS0FBSyxNQUFNLGVBQWUsSUFBSSxNQUFNLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxNQUFNLFdBQVcsRUFBRSxlQUFlLENBQUM7QUFDNUgsV0FBSyxVQUFVLE1BQU0sUUFBUSxLQUFLLE1BQU0sZUFBZSxJQUFJLFlBQVk7QUFHdkUsV0FBSyxVQUFVLGNBQWMsS0FBSztBQUNsQyxXQUFLLFNBQVMsY0FBYyxLQUFLO0FBQ2pDLFdBQUssY0FBYyxjQUFjLEtBQUs7QUFFdEMsVUFBSSxRQUFRLE9BQVEsTUFBSyxlQUFlO0FBQUEsZUFDL0IsUUFBUSxPQUFRLE1BQUssZUFBZTtBQUFBLGVBQ3BDLFFBQVEsVUFBVyxNQUFLLGtCQUFrQjtBQUFBLFVBQzlDLE1BQUssZ0JBQWdCO0FBRTFCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFUSxZQUFrQjtBQUN4QixVQUFJLENBQUMsS0FBSyxNQUFPO0FBQ2pCLFdBQUssTUFBTSxnQkFBZ0I7QUFBQSxRQUN6QixRQUFRLEtBQUssTUFBTTtBQUFBLFFBQ25CLE1BQU0sZ0JBQWdCLEtBQUssTUFBTSxJQUFJO0FBQUEsUUFDckMsTUFBTSxnQkFBZ0IsS0FBSyxNQUFNLElBQUk7QUFBQSxRQUNyQyxTQUFTLG1CQUFtQixLQUFLLE1BQU0sT0FBTztBQUFBLFFBQzlDLE9BQU8saUJBQWlCLEtBQUssTUFBTSxLQUFLO0FBQUEsTUFDMUMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG9CQUFvQixTQUFpQixTQUFpQixNQUE2QztBQUN6RyxXQUFLLFlBQVksY0FBYztBQUMvQixXQUFLLFlBQVksVUFBVSxPQUFPLFNBQVMsU0FBUyxPQUFPO0FBQzNELFdBQUssWUFBWSxVQUFVLE9BQU8sV0FBVyxTQUFTLFNBQVM7QUFFL0QsV0FBSyxXQUFXLGNBQWM7QUFDOUIsV0FBSyxXQUFXLFVBQVUsT0FBTyxTQUFTLFNBQVMsT0FBTztBQUMxRCxXQUFLLFdBQVcsVUFBVSxPQUFPLFdBQVcsU0FBUyxTQUFTO0FBQUEsSUFDaEU7QUFBQSxJQUVRLFFBQVEsT0FBb0U7QUFDbEYsV0FBSyxRQUFRLFlBQVksTUFDdEI7QUFBQSxRQUNDLENBQUMsT0FBTztBQUFBO0FBQUEsbUNBRW1CLEdBQUcsS0FBSztBQUFBLGtDQUNULEdBQUcsT0FBTyxFQUFFLEtBQUssR0FBRyxLQUFLO0FBQUE7QUFBQTtBQUFBLE1BR3JELEVBQ0MsS0FBSyxFQUFFO0FBQUEsSUFDWjtBQUFBLElBRVEsVUFBVSxPQUFzRDtBQUN0RSxXQUFLLGFBQWEsWUFBWSxNQUMzQjtBQUFBLFFBQ0MsQ0FBQyxPQUFPLDJFQUEyRSxHQUFHLEtBQUssWUFBWSxHQUFHLEtBQUs7QUFBQSxNQUNqSCxFQUNDLEtBQUssRUFBRTtBQUFBLElBQ1o7QUFBQSxJQUVRLGVBQWUsTUFRUDtBQUNkLFlBQU0sTUFBTSxTQUFTLGNBQWMsS0FBSztBQUN4QyxVQUFJLFlBQVk7QUFFaEIsWUFBTSxNQUFNLFNBQVMsY0FBYyxLQUFLO0FBQ3hDLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVksK0JBQStCLEtBQUssS0FBSyxvQ0FBb0MsS0FBSyxTQUFTO0FBRTNHLFlBQU0sT0FBTyxTQUFTLGNBQWMsS0FBSztBQUN6QyxXQUFLLFlBQVk7QUFFakIsWUFBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGNBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLFFBQVEsS0FBSyxRQUFRLEtBQUssTUFBTSxRQUFRLENBQUMsQ0FBQyxDQUFDO0FBQzNFLGFBQUssU0FBUyxJQUFJO0FBQUEsTUFDcEIsQ0FBQztBQUVELFlBQU0sUUFBUSxTQUFTLGNBQWMsT0FBTztBQUM1QyxZQUFNLE9BQU87QUFDYixZQUFNLE1BQU0sT0FBTyxLQUFLLEdBQUc7QUFDM0IsWUFBTSxNQUFNLE9BQU8sS0FBSyxHQUFHO0FBQzNCLFlBQU0sT0FBTyxPQUFPLEtBQUssSUFBSTtBQUM3QixZQUFNLFFBQVEsT0FBTyxLQUFLLEtBQUs7QUFDL0IsWUFBTSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BDLGFBQUssU0FBUyxPQUFPLE1BQU0sS0FBSyxDQUFDO0FBQUEsTUFDbkMsQ0FBQztBQUVELFlBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxVQUFJLE9BQU87QUFDWCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxjQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxRQUFRLEtBQUssUUFBUSxLQUFLLE1BQU0sUUFBUSxDQUFDLENBQUMsQ0FBQztBQUMzRSxhQUFLLFNBQVMsSUFBSTtBQUFBLE1BQ3BCLENBQUM7QUFFRCxXQUFLLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDM0IsVUFBSSxPQUFPLEtBQUssSUFBSTtBQUNwQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sSUFBSSxnQkFBZ0IsS0FBSyxNQUFNLElBQUk7QUFDekMsVUFBSSxFQUFFLGFBQWEsQ0FBQyxLQUFLLGNBQWM7QUFDckMsYUFBSyxNQUFNLEtBQUssZUFBZTtBQUMvQixrQkFBVTtBQUFBLE1BQ1o7QUFDQSxXQUFLLGVBQWUsRUFBRTtBQUV0QixXQUFLLFFBQVE7QUFBQSxRQUNYLEVBQUUsT0FBTyxTQUFTLE9BQU8sR0FBRyxFQUFFLFFBQVEsT0FBTyxLQUFLLEVBQUUsWUFBWSxRQUFRLE1BQU07QUFBQSxRQUM5RSxFQUFFLE9BQU8sV0FBVyxPQUFPLElBQUksRUFBRSxHQUFHLFFBQVEsQ0FBQyxDQUFDLE9BQU8sRUFBRSxHQUFHLFFBQVEsQ0FBQyxDQUFDLElBQUksS0FBSyxFQUFFLFlBQVksUUFBUSxHQUFHO0FBQUEsUUFDdEcsRUFBRSxPQUFPLE9BQU8sT0FBTyxJQUFJLEVBQUUsSUFBSSxRQUFRLENBQUMsQ0FBQyxHQUFHO0FBQUEsUUFDOUM7QUFBQSxVQUNFLE9BQU87QUFBQSxVQUNQLE9BQU8sR0FBRyxFQUFFLFVBQVUsSUFBSSxNQUFNLEdBQUcsSUFBSSxLQUFLLElBQUksRUFBRSxNQUFNLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNwRSxLQUFLLEVBQUUsVUFBVSxJQUFJLFFBQVE7QUFBQSxRQUMvQjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssVUFBVTtBQUFBLFFBQ2IsRUFBRSxPQUFPLGFBQWEsT0FBTyxVQUFVO0FBQUEsUUFDdkMsRUFBRSxPQUFPLE1BQU0sT0FBTyxVQUFVO0FBQUEsUUFDaEMsRUFBRSxPQUFPLE9BQU8sT0FBTyxVQUFVO0FBQUEsTUFDbkMsQ0FBQztBQUNELFdBQUssVUFBVSxZQUFZLGdCQUFnQixDQUFDO0FBRTVDLFdBQUssYUFBYSxZQUFZO0FBQzlCLFdBQUssYUFBYTtBQUFBLFFBQ2hCLEtBQUssZUFBZTtBQUFBLFVBQ2xCLE9BQU8sNEJBQTRCLGtCQUFrQixRQUFRLENBQUMsQ0FBQztBQUFBLFVBQy9ELFdBQVcsSUFBSSxLQUFLLE1BQU0sS0FBSyxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDL0MsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsTUFBTTtBQUFBLFVBQ04sT0FBTyxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ3ZCLFVBQVUsQ0FBQyxNQUFNO0FBQ2YsOEJBQWtCO0FBQ2xCLHFCQUFTO0FBQ1QsaUJBQUssTUFBTSxLQUFLLFFBQVE7QUFDeEIsaUJBQUssVUFBVTtBQUFBLFVBQ2pCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUNBLFdBQUssYUFBYTtBQUFBLFFBQ2hCLEtBQUssZUFBZTtBQUFBLFVBQ2xCLE9BQU87QUFBQSxVQUNQLFdBQVcsR0FBRyxLQUFLLE1BQU0sS0FBSyxHQUFHO0FBQUEsVUFDakMsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0wsTUFBTTtBQUFBLFVBQ04sT0FBTyxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ3ZCLFVBQVUsQ0FBQyxNQUFNO0FBQ2YsOEJBQWtCO0FBQ2xCLHFCQUFTO0FBQ1QsaUJBQUssTUFBTSxLQUFLLE1BQU07QUFDdEIsaUJBQUssVUFBVTtBQUFBLFVBQ2pCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUVBLFdBQUssb0JBQW9CLEVBQUUsZUFBZSxFQUFFLFNBQVMsRUFBRSxJQUFJO0FBQUEsSUFDN0Q7QUFBQSxJQUVRLGlCQUF1QjtBQUM3QixZQUFNLElBQUksZ0JBQWdCLEtBQUssTUFBTSxJQUFJO0FBRXpDLFdBQUssUUFBUTtBQUFBLFFBQ1gsRUFBRSxPQUFPLFdBQVcsT0FBTyxHQUFHLEVBQUUsUUFBUSxPQUFPLEVBQUUsU0FBUyxLQUFLLEtBQUssTUFBTTtBQUFBLFFBQzFFLEVBQUUsT0FBTyxXQUFXLE9BQU8sSUFBSSxFQUFFLEdBQUcsUUFBUSxDQUFDLENBQUMsT0FBTyxFQUFFLEdBQUcsUUFBUSxDQUFDLENBQUMsSUFBSSxLQUFLLEVBQUUsWUFBWSxRQUFRLEdBQUc7QUFBQSxRQUN0RyxFQUFFLE9BQU8sU0FBUyxPQUFPLElBQUksRUFBRSxNQUFNLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFBQSxRQUNsRDtBQUFBLFVBQ0UsT0FBTztBQUFBLFVBQ1AsT0FBTyxHQUFHLEVBQUUsVUFBVSxJQUFJLE1BQU0sR0FBRyxJQUFJLEtBQUssSUFBSSxFQUFFLE1BQU0sRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQ3BFLEtBQUssRUFBRSxVQUFVLElBQUksUUFBUTtBQUFBLFFBQy9CO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxZQUFZLGNBQWM7QUFDL0IsV0FBSyxVQUFVO0FBQUEsUUFDYixFQUFFLE9BQU8sVUFBVSxPQUFPLFVBQVU7QUFBQSxRQUNwQyxFQUFFLE9BQU8sTUFBTSxPQUFPLFVBQVU7QUFBQSxRQUNoQyxFQUFFLE9BQU8sTUFBTSxPQUFPLFVBQVU7QUFBQSxRQUNoQyxFQUFFLE9BQU8sT0FBTyxPQUFPLFVBQVU7QUFBQSxNQUNuQyxDQUFDO0FBQ0QsV0FBSyxVQUFVLFlBQVksZ0JBQWdCLEdBQUcsS0FBSyxNQUFNLEtBQUssWUFBWTtBQUUxRSxXQUFLLGFBQWEsWUFBWTtBQUM5QixXQUFLLGFBQWE7QUFBQSxRQUNoQixLQUFLLGVBQWU7QUFBQSxVQUNsQixPQUFPO0FBQUEsVUFDUCxXQUFXLElBQUksS0FBSyxNQUFNLEtBQUssTUFBTSxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQy9DLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLE1BQU07QUFBQSxVQUNOLE9BQU8sS0FBSyxNQUFNLEtBQUs7QUFBQSxVQUN2QixVQUFVLENBQUMsTUFBTTtBQUNmLDhCQUFrQjtBQUNsQixxQkFBUztBQUNULGlCQUFLLE1BQU0sS0FBSyxRQUFRO0FBQ3hCLGlCQUFLLFVBQVU7QUFBQSxVQUNqQjtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFFQSxZQUFNLFlBQVksU0FBUyxjQUFjLEtBQUs7QUFDOUMsZ0JBQVUsWUFBWTtBQUV0QixZQUFNLFdBQVcsU0FBUyxjQUFjLFFBQVE7QUFDaEQsZUFBUyxPQUFPO0FBQ2hCLGVBQVMsWUFBWSxjQUFjLEtBQUssTUFBTSxLQUFLLGVBQWUsT0FBTyxFQUFFO0FBQzNFLGVBQVMsWUFBWSxxRUFBcUUsS0FBSyxNQUFNLEtBQUssZUFBZSxPQUFPLEtBQUs7QUFDckksZUFBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZDLDBCQUFrQjtBQUNsQixtQkFBVztBQUNYLGFBQUssTUFBTSxLQUFLLGVBQWUsQ0FBQyxLQUFLLE1BQU0sS0FBSztBQUNoRCxhQUFLLFVBQVU7QUFBQSxNQUNqQixDQUFDO0FBRUQsWUFBTSxXQUFXLFNBQVMsY0FBYyxRQUFRO0FBQ2hELGVBQVMsT0FBTztBQUNoQixlQUFTLFlBQVksY0FBYyxLQUFLLE1BQU0sS0FBSyxlQUFlLE9BQU8sRUFBRTtBQUMzRSxlQUFTLFlBQVksaUVBQWlFLEtBQUssTUFBTSxLQUFLLGVBQWUsT0FBTyxLQUFLO0FBQ2pJLGVBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUN2QywwQkFBa0I7QUFDbEIsbUJBQVc7QUFDWCxhQUFLLE1BQU0sS0FBSyxlQUFlLENBQUMsS0FBSyxNQUFNLEtBQUs7QUFDaEQsYUFBSyxVQUFVO0FBQUEsTUFDakIsQ0FBQztBQUVELGdCQUFVLE9BQU8sVUFBVSxRQUFRO0FBQ25DLFdBQUssYUFBYSxZQUFZLFNBQVM7QUFFdkMsV0FBSyxvQkFBb0IsRUFBRSxlQUFlLEVBQUUsU0FBUyxFQUFFLElBQUk7QUFBQSxJQUM3RDtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFlBQU0sSUFBSSxtQkFBbUIsS0FBSyxNQUFNLE9BQU87QUFFL0MsV0FBSyxRQUFRO0FBQUEsUUFDWCxFQUFFLE9BQU8sZUFBZSxPQUFPLElBQUksRUFBRSxZQUFZLEtBQUssS0FBSyxNQUFNO0FBQUEsUUFDakUsRUFBRSxPQUFPLGdCQUFnQixPQUFPLElBQUksRUFBRSxXQUFXLEtBQUssS0FBSyxPQUFPO0FBQUEsUUFDbEUsRUFBRSxPQUFPLGdCQUFnQixPQUFPLEdBQUcsS0FBSyxNQUFNLEVBQUUsY0FBYyxHQUFHLENBQUMsS0FBSyxLQUFLLE1BQU07QUFBQSxRQUNsRixFQUFFLE9BQU8sV0FBVyxPQUFPLEVBQUUsU0FBUyxZQUFZLFlBQVksS0FBSyxFQUFFLFNBQVMsUUFBUSxPQUFPO0FBQUEsTUFDL0YsQ0FBQztBQUVELFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssVUFBVTtBQUFBLFFBQ2IsRUFBRSxPQUFPLG1CQUFtQixPQUFPLFVBQVU7QUFBQSxRQUM3QyxFQUFFLE9BQU8sa0JBQWtCLE9BQU8sVUFBVTtBQUFBLFFBQzVDLEVBQUUsT0FBTyxZQUFZLE9BQU8sVUFBVTtBQUFBLE1BQ3hDLENBQUM7QUFFRCxXQUFLLFVBQVUsWUFBWTtBQUMzQixXQUFLLFVBQVU7QUFBQSxRQUNiLG9CQUFvQixHQUFHLENBQUMsUUFBUSxXQUFXO0FBQ3pDLDRCQUFrQjtBQUNsQixxQkFBVztBQUNYLGVBQUssTUFBTSxRQUFRLGlCQUFpQjtBQUNwQyxlQUFLLE1BQU0sUUFBUSxnQkFBZ0I7QUFDbkMsZ0JBQU0sTUFBTSxHQUFHLE1BQU0sSUFBSSxNQUFNO0FBQy9CLGNBQUksQ0FBQyxLQUFLLE1BQU0sUUFBUSxZQUFZLFNBQVMsR0FBRyxHQUFHO0FBQ2pELGlCQUFLLE1BQU0sUUFBUSxZQUFZLEtBQUssR0FBRztBQUFBLFVBQ3pDO0FBQ0EsZUFBSyxVQUFVO0FBQUEsUUFDakIsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLGFBQWEsWUFBWTtBQUM5QixZQUFNLFdBQVcsU0FBUyxjQUFjLEtBQUs7QUFDN0MsZUFBUyxZQUFZO0FBRXJCLFlBQU0saUJBQWlCLENBQUMsV0FBNEI7QUFDbEQsMEJBQWtCO0FBQ2xCLG1CQUFXO0FBQ1gsYUFBSyxNQUFNLFFBQVEsaUJBQWlCO0FBRXBDLFlBQUksS0FBSyxNQUFNLFFBQVEsY0FBYyxZQUFZO0FBQy9DLGVBQUssTUFBTSxRQUFRLGdCQUFnQjtBQUFBLFFBQ3JDLFdBQVcsS0FBSyxNQUFNLFFBQVEsY0FBYyxhQUFhO0FBQ3ZELGVBQUssTUFBTSxRQUFRLGdCQUFnQjtBQUFBLFFBQ3JDO0FBQ0EsY0FBTSxNQUFNLEdBQUcsS0FBSyxNQUFNLFFBQVEsY0FBYyxJQUFJLEtBQUssTUFBTSxRQUFRLGFBQWE7QUFDcEYsWUFBSSxDQUFDLEtBQUssTUFBTSxRQUFRLFlBQVksU0FBUyxHQUFHLEdBQUc7QUFDakQsZUFBSyxNQUFNLFFBQVEsWUFBWSxLQUFLLEdBQUc7QUFBQSxRQUN6QztBQUNBLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBRUEsWUFBTSxVQUFVLFNBQVMsY0FBYyxRQUFRO0FBQy9DLGNBQVEsT0FBTztBQUNmLGNBQVEsWUFBWSxjQUFjLEtBQUssTUFBTSxRQUFRLG1CQUFtQixTQUFTLE9BQU8sRUFBRTtBQUMxRixjQUFRLFlBQVk7QUFDcEIsY0FBUSxpQkFBaUIsU0FBUyxNQUFNLGVBQWUsTUFBTSxDQUFDO0FBRTlELFlBQU0sU0FBUyxTQUFTLGNBQWMsUUFBUTtBQUM5QyxhQUFPLE9BQU87QUFDZCxhQUFPLFlBQVksY0FBYyxLQUFLLE1BQU0sUUFBUSxtQkFBbUIsUUFBUSxPQUFPLEVBQUU7QUFDeEYsYUFBTyxZQUFZO0FBQ25CLGFBQU8saUJBQWlCLFNBQVMsTUFBTSxlQUFlLEtBQUssQ0FBQztBQUU1RCxlQUFTLE9BQU8sU0FBUyxNQUFNO0FBRS9CLFlBQU0sVUFBVSxTQUFTLGNBQWMsS0FBSztBQUM1QyxjQUFRLFlBQVk7QUFDcEIsWUFBTSxjQUFjLFNBQVMsY0FBYyxRQUFRO0FBQ25ELGtCQUFZLE9BQU87QUFDbkIsa0JBQVksWUFBWSxjQUFjLEtBQUssTUFBTSxRQUFRLGNBQWMsYUFBYSxPQUFPLEVBQUU7QUFDN0Ysa0JBQVksWUFBWSwwRUFBMEUsS0FBSyxNQUFNLFFBQVEsY0FBYyxhQUFhLFdBQVcsS0FBSztBQUNoSyxrQkFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQzFDLDBCQUFrQjtBQUNsQixtQkFBVztBQUNYLGFBQUssTUFBTSxRQUFRLFlBQVksS0FBSyxNQUFNLFFBQVEsY0FBYyxhQUFhLGNBQWM7QUFDM0YsWUFBSSxLQUFLLE1BQU0sUUFBUSxjQUFjLFlBQVk7QUFDL0MsZUFBSyxNQUFNLFFBQVEsZ0JBQWdCO0FBQUEsUUFDckMsT0FBTztBQUNMLGVBQUssTUFBTSxRQUFRLGdCQUFnQixLQUFLLE1BQU0sUUFBUTtBQUFBLFFBQ3hEO0FBQ0EsYUFBSyxVQUFVO0FBQUEsTUFDakIsQ0FBQztBQUNELGNBQVEsWUFBWSxXQUFXO0FBRS9CLFdBQUssYUFBYSxPQUFPLFVBQVUsT0FBTztBQUMxQyxXQUFLLG9CQUFvQixFQUFFLGVBQWUsRUFBRSxTQUFTLEVBQUUsSUFBSTtBQUFBLElBQzdEO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsWUFBTSxJQUFJLGlCQUFpQixLQUFLLE1BQU0sS0FBSztBQUUzQyxXQUFLLFFBQVE7QUFBQSxRQUNYLEVBQUUsT0FBTyxlQUFlLE9BQU8sSUFBSSxFQUFFLE1BQU0sUUFBUSxDQUFDLENBQUMsTUFBTSxFQUFFLEdBQUcsSUFBSSxLQUFLLE1BQU07QUFBQSxRQUMvRTtBQUFBLFVBQ0UsT0FBTztBQUFBLFVBQ1AsT0FBTyxHQUFHLEVBQUUsVUFBVSxJQUFJLE1BQU0sR0FBRyxJQUFJLEtBQUssSUFBSSxFQUFFLE1BQU0sRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQ3BFLEtBQUssRUFBRSxVQUFVLElBQUksUUFBUTtBQUFBLFFBQy9CO0FBQUEsUUFDQSxFQUFFLE9BQU8saUJBQWlCLE9BQU8sSUFBSSxFQUFFLGdCQUFnQixRQUFRLENBQUMsQ0FBQyxJQUFJLEtBQUssTUFBTTtBQUFBLFFBQ2hGLEVBQUUsT0FBTyxtQkFBbUIsT0FBTyxJQUFJLEVBQUUsZUFBZSxRQUFRLENBQUMsQ0FBQyxJQUFJLEtBQUssRUFBRSxpQkFBaUIsSUFBSSxRQUFRLE1BQU07QUFBQSxNQUNsSCxDQUFDO0FBRUQsV0FBSyxZQUFZLGNBQWM7QUFDL0IsV0FBSyxVQUFVO0FBQUEsUUFDYixFQUFFLE9BQU8sVUFBVSxPQUFPLFVBQVU7QUFBQSxRQUNwQyxFQUFFLE9BQU8sTUFBTSxPQUFPLFVBQVU7QUFBQSxRQUNoQyxFQUFFLE9BQU8sTUFBTSxPQUFPLFVBQVU7QUFBQSxRQUNoQyxFQUFFLE9BQU8sTUFBTSxPQUFPLFVBQVU7QUFBQSxRQUNoQyxFQUFFLE9BQU8sT0FBTyxPQUFPLFVBQVU7QUFBQSxNQUNuQyxDQUFDO0FBQ0QsV0FBSyxVQUFVLFlBQVksaUJBQWlCLENBQUM7QUFFN0MsV0FBSyxhQUFhLFlBQVk7QUFDOUIsV0FBSyxhQUFhO0FBQUEsUUFDaEIsS0FBSyxlQUFlO0FBQUEsVUFDbEIsT0FBTyxFQUFFLGVBQWUsOENBQXlDO0FBQUEsVUFDakUsV0FBVyxHQUFHLEVBQUUsR0FBRztBQUFBLFVBQ25CLEtBQUssRUFBRSxlQUFlLEtBQUs7QUFBQSxVQUMzQixLQUFLO0FBQUEsVUFDTCxNQUFNO0FBQUEsVUFDTixPQUFPLEVBQUU7QUFBQSxVQUNULFVBQVUsQ0FBQyxNQUFNO0FBQ2YsOEJBQWtCO0FBQ2xCLHFCQUFTO0FBQ1QsaUJBQUssTUFBTSxNQUFNLE1BQU07QUFDdkIsaUJBQUssVUFBVTtBQUFBLFVBQ2pCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUVBLFlBQU0sWUFBWSxTQUFTLGNBQWMsS0FBSztBQUM5QyxnQkFBVSxZQUFZO0FBQ3RCLFlBQU0sU0FBUyxTQUFTLGNBQWMsUUFBUTtBQUM5QyxhQUFPLE9BQU87QUFDZCxhQUFPLFlBQVksY0FBYyxLQUFLLE1BQU0sTUFBTSxlQUFlLE9BQU8sRUFBRTtBQUMxRSxhQUFPLFlBQVksOEVBQThFLEtBQUssTUFBTSxNQUFNLGVBQWUsT0FBTyxLQUFLO0FBQzdJLGFBQU8saUJBQWlCLFNBQVMsTUFBTTtBQUNyQywwQkFBa0I7QUFDbEIsbUJBQVc7QUFDWCxhQUFLLE1BQU0sTUFBTSxlQUFlLENBQUMsS0FBSyxNQUFNLE1BQU07QUFDbEQsWUFBSSxLQUFLLE1BQU0sTUFBTSxjQUFjO0FBQ2pDLGVBQUssTUFBTSxNQUFNLE1BQU07QUFBQSxRQUN6QixPQUFPO0FBQ0wsZUFBSyxNQUFNLE1BQU0sTUFBTTtBQUFBLFFBQ3pCO0FBQ0EsYUFBSyxVQUFVO0FBQUEsTUFDakIsQ0FBQztBQUNELGdCQUFVLFlBQVksTUFBTTtBQUM1QixXQUFLLGFBQWEsWUFBWSxTQUFTO0FBRXZDLFdBQUssb0JBQW9CLEVBQUUsZUFBZSxFQUFFLFNBQVMsRUFBRSxJQUFJO0FBQUEsSUFDN0Q7QUFBQSxFQUNGOzs7QVB0dEJBLE1BQU0sY0FBYztBQUVwQixXQUFTLHFCQUFrQztBQUN6QyxXQUFPO0FBQUEsTUFDTCxRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsTUFBTTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsS0FBSztBQUFBLFFBQ0wsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxNQUFNO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxjQUFjO0FBQUEsUUFDZCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFNBQVM7QUFBQSxRQUNQLGdCQUFnQjtBQUFBLFFBQ2hCLGVBQWU7QUFBQSxRQUNmLFdBQVc7QUFBQSxRQUNYLGFBQWEsQ0FBQyxXQUFXO0FBQUEsTUFDM0I7QUFBQSxNQUNBLE9BQU87QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMLGNBQWM7QUFBQSxRQUNkLHFCQUFxQjtBQUFBLFFBQ3JCLGlCQUFpQjtBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxZQUEyQjtBQUV4QyxRQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFHQSxTQUFLLGdCQUFnQjtBQUdyQixVQUFNLFdBQVcsbUJBQW1CO0FBQ3BDLFVBQU0sUUFBUSxNQUFNLFVBQWdDLGFBQWEsQ0FBQyxDQUFDO0FBQ25FLFVBQU0sZUFBNEI7QUFBQSxNQUNoQyxHQUFHO0FBQUEsTUFDSCxhQUFhLE9BQU8sTUFBTSxnQkFBZ0IsV0FBVyxNQUFNLGNBQWM7QUFBQSxNQUN6RSxlQUFlLE9BQU8sTUFBTSxrQkFBa0IsV0FBVyxNQUFNLGdCQUFnQjtBQUFBLE1BQy9FLFNBQVM7QUFBQSxRQUNQLE1BQU0sUUFBUSxNQUFNLFNBQVMsSUFBSTtBQUFBLFFBQ2pDLE1BQU0sUUFBUSxNQUFNLFNBQVMsSUFBSTtBQUFBLFFBQ2pDLFNBQVMsUUFBUSxNQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3ZDLE9BQU8sUUFBUSxNQUFNLFNBQVMsS0FBSztBQUFBLE1BQ3JDO0FBQUEsSUFDRjtBQUVBLFVBQU0sYUFBYSxJQUFJLG9CQUFvQixjQUFjLENBQUMsT0FBTztBQUMvRCxXQUFLLFVBQVUsYUFBYTtBQUFBLFFBQzFCLGFBQWEsR0FBRztBQUFBLFFBQ2hCLGVBQWUsR0FBRztBQUFBLFFBQ2xCLFNBQVMsR0FBRztBQUFBLE1BQ2QsQ0FBQztBQUFBLElBQ0gsQ0FBQztBQUVELFVBQU0sa0JBQWtCLElBQUksZ0JBQWdCLE1BQU07QUFDaEQsaUJBQVcsWUFBWSxlQUFlO0FBQUEsSUFDeEMsQ0FBQztBQUVELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxlQUFlO0FBQUEsSUFDekIsQ0FBQztBQUdELFNBQUssT0FBTyxLQUFLLFNBQVMsTUFBTTtBQUM5QixZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELFlBQUUsZUFBZTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxpQkFBaUIsV0FBVyxDQUFDLE1BQU07QUFDeEMsWUFBTSxLQUFLLFdBQVcsU0FBUztBQUMvQixVQUFJLEdBQUcsV0FBVyxZQUFZLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQ2pFLFVBQUUsZUFBZTtBQUNqQixtQkFBVyxVQUFVO0FBQ3JCO0FBQUEsTUFDRjtBQUNBLFVBQUksR0FBRyxXQUFXLFVBQVc7QUFDN0IsVUFBSSxFQUFFLFFBQVEsSUFBSyxZQUFXLGFBQWEsTUFBTTtBQUFBLGVBQ3hDLEVBQUUsUUFBUSxJQUFLLFlBQVcsYUFBYSxNQUFNO0FBQUEsZUFDN0MsRUFBRSxRQUFRLElBQUssWUFBVyxhQUFhLFNBQVM7QUFBQSxlQUNoRCxFQUFFLFFBQVEsSUFBSyxZQUFXLGFBQWEsT0FBTztBQUFBLGVBQzlDLEVBQUUsUUFBUSxTQUFTO0FBQzFCLFVBQUUsZUFBZTtBQUNqQixtQkFBVyxVQUFVO0FBQUEsTUFDdkIsV0FBVyxFQUFFLElBQUksWUFBWSxNQUFNLEtBQUs7QUFDdEMsd0JBQWdCO0FBQUEsTUFDbEI7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGNBQU0sS0FBSyxXQUFXLFNBQVM7QUFDL0IsZUFBTztBQUFBLFVBQ0wsUUFBUSxHQUFHO0FBQUEsVUFDWCxPQUFPLEdBQUc7QUFBQSxVQUNWLE9BQU8sSUFBSSxXQUFXLGdCQUFnQjtBQUFBLFVBQ3RDLGNBQWMsR0FBRztBQUFBLFVBQ2pCLGNBQWMsV0FBVyxnQkFBZ0I7QUFBQSxVQUN6QyxlQUFlLEdBQUc7QUFBQSxVQUNsQixRQUFRLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLFVBQ3JCLFFBQVE7QUFBQSxRQUNWO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QiwwQkFBZ0IsUUFBUSxFQUFFO0FBQUEsUUFDNUI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0saUJBQWlCO0FBQUEsTUFDcEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxpQkFBaUI7QUFBQSxNQUNyQztBQUFBLE1BQ0EsYUFBYSxRQUFrQjtBQUM3QixtQkFBVyxhQUFhLE1BQU07QUFBQSxNQUNoQztBQUFBLE1BQ0EsWUFBWTtBQUNWLG1CQUFXLFVBQVU7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgImxvYWRlZCIsICJQaGFzZXIiLCAieVAiLCAiUGhhc2VyIl0KfQo=

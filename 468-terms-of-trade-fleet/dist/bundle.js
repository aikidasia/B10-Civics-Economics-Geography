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

  // ../tmp/pf-build-phaser-shim-Aezws6/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Aezws6/phaser-global-shim.cjs"(exports, module) {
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
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "tot_fleet_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_maritime.mp3",
        click: "assets/audio/sfx_click.wav",
        lock: "assets/audio/sfx_lock.wav",
        horn: "assets/audio/sfx_horn.wav",
        accept: "assets/audio/sfx_accept.wav",
        reject: "assets/audio/sfx_reject.wav",
        coins: "assets/audio/sfx_coins.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key) {
      this.audio.unlock();
      this.audio.playSfx(key, { jitter: key === "click" ? 0.05 : 0.02 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/HarborScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var HarborScene = class extends import_phaser.default.Scene {
    ocean;
    routeGraphics;
    portAurelia;
    portBorealis;
    labelAurelia;
    labelBorealis;
    beaconAurelia;
    beaconBorealis;
    activeShips = [];
    ambientShips = [];
    wakes = [];
    coins = [];
    popups = [];
    elapsed = 0;
    isTitleMode = true;
    onVoyageCompleteCb = null;
    voyagePendingArrival = false;
    voyageRewards = null;
    resizeHandler;
    constructor() {
      super("HarborScene");
    }
    preload() {
      this.load.image("ocean_water", "assets/backgrounds/ocean_water.png");
      this.load.image("port_aurelia", "assets/sprites/port_aurelia.png");
      this.load.image("port_borealis", "assets/sprites/port_borealis.png");
      this.load.image("ship_chips", "assets/sprites/ship_chips.png");
      this.load.image("ship_rice", "assets/sprites/ship_rice.png");
      this.load.image("gold_coin", "assets/sprites/gold_coin.png");
    }
    create() {
      this.activeShips = [];
      this.ambientShips = [];
      this.wakes = [];
      this.coins = [];
      this.popups = [];
      this.elapsed = 0;
      this.voyagePendingArrival = false;
      this.voyageRewards = null;
      if (!this.textures.exists("wake_dot")) {
        const tex = this.textures.createCanvas("wake_dot", 32, 32);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
          grad.addColorStop(0, "rgba(220, 248, 255, 0.85)");
          grad.addColorStop(0.6, "rgba(130, 220, 240, 0.35)");
          grad.addColorStop(1, "rgba(130, 220, 240, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          tex.refresh();
        }
      }
      const { width, height } = this.scale;
      this.ocean = this.add.tileSprite(width / 2, height / 2, width, height, "ocean_water");
      this.ocean.setTint(10406364);
      this.ocean.setDepth(0);
      this.routeGraphics = this.add.graphics();
      this.routeGraphics.setDepth(2);
      this.portAurelia = this.add.image(0, 0, "port_aurelia").setDepth(4);
      this.portBorealis = this.add.image(0, 0, "port_borealis").setDepth(4);
      this.beaconAurelia = this.add.circle(0, 0, 8, 16040274, 0.9).setDepth(6);
      this.beaconBorealis = this.add.circle(0, 0, 8, 3461567, 0.9).setDepth(6);
      this.labelAurelia = this.add.text(0, 0, "AURELIA PORT", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffe08a",
        backgroundColor: "rgba(7, 20, 34, 0.82)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(12);
      this.labelBorealis = this.add.text(0, 0, "BOREALIS PORT", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#7ef2e4",
        backgroundColor: "rgba(7, 20, 34, 0.82)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(12);
      this.layoutScene(width, height);
      this.spawnAmbientFleet();
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
    }
    getChannelY(height) {
      if (height < 500) return height * 0.27;
      return height * 0.3;
    }
    layoutScene(width, height) {
      if (!this.ocean) return;
      this.ocean.setPosition(width / 2, height / 2);
      this.ocean.setSize(width, height);
      const seaY = this.getChannelY(height);
      const compact = width < 920 || height < 500;
      const portScaleAur = compact ? 0.36 : 0.52;
      const portScaleBor = compact ? 0.3 : 0.42;
      const leftX = Math.max(82, width * 0.13);
      const rightX = Math.min(width - 82, width * 0.87);
      this.portAurelia.setPosition(leftX, seaY).setScale(portScaleAur);
      this.portBorealis.setPosition(rightX, seaY).setScale(portScaleBor);
      this.beaconAurelia.setPosition(leftX + (compact ? 42 : 66), seaY - (compact ? 22 : 34));
      this.beaconBorealis.setPosition(rightX - (compact ? 42 : 66), seaY - (compact ? 22 : 34));
      const labelOffset = compact ? 52 : 76;
      this.labelAurelia.setPosition(leftX, seaY + labelOffset);
      this.labelBorealis.setPosition(rightX, seaY + labelOffset);
      this.drawShippingLanes(leftX, rightX, seaY, compact);
    }
    drawShippingLanes(leftX, rightX, seaY, compact) {
      this.routeGraphics.clear();
      const startX = leftX + (compact ? 68 : 108);
      const endX = rightX - (compact ? 68 : 108);
      if (endX <= startX + 20) return;
      const laneOffset = compact ? 18 : 26;
      const dashLen = 14;
      const gapLen = 12;
      this.routeGraphics.lineStyle(2, 16040274, 0.32);
      for (let x = startX; x < endX; x += dashLen + gapLen) {
        this.routeGraphics.lineBetween(x, seaY - laneOffset, Math.min(x + dashLen, endX), seaY - laneOffset);
      }
      this.routeGraphics.lineStyle(2, 3461567, 0.32);
      for (let x = startX; x < endX; x += dashLen + gapLen) {
        this.routeGraphics.lineBetween(x, seaY + laneOffset, Math.min(x + dashLen, endX), seaY + laneOffset);
      }
    }
    setTitleMode(enabled) {
      this.isTitleMode = enabled;
      if (!enabled) {
        for (const s of this.ambientShips) {
          s.sprite.destroy();
          s.label.destroy();
        }
        this.ambientShips = [];
      } else if (this.ambientShips.length === 0 && this.scene.isActive()) {
        this.spawnAmbientFleet();
      }
    }
    spawnAmbientFleet() {
      const { width, height } = this.scale;
      const seaY = this.getChannelY(height);
      const compact = width < 920;
      const shipScale = compact ? 0.24 : 0.32;
      const createAmbient = (key, dir, yOff, initialProg) => {
        const startX = dir === 1 ? width * 0.2 : width * 0.8;
        const endX = dir === 1 ? width * 0.8 : width * 0.2;
        const sprite = this.add.image(startX, seaY + yOff, key).setScale(shipScale).setDepth(7);
        if (dir === -1) sprite.setFlipX(true);
        const label = this.add.text(startX, seaY + yOff - 22, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#ffffff"
        }).setOrigin(0.5).setDepth(8).setVisible(false);
        return {
          sprite,
          label,
          startX,
          endX,
          baseY: seaY + yOff,
          progress: initialProg,
          duration: 9,
          direction: dir,
          wakeTimer: 0,
          cargoText: ""
        };
      };
      this.ambientShips.push(createAmbient("ship_chips", 1, -24, 0.15));
      this.ambientShips.push(createAmbient("ship_rice", -1, 24, 0.35));
    }
    /**
     * Launches twin container ships across the maritime strait for a sealed trade deal.
     */
    launchTradeVoyage(params) {
      for (const s of this.activeShips) {
        s.sprite.destroy();
        s.label.destroy();
      }
      this.activeShips = [];
      const { width, height } = this.scale;
      const seaY = this.getChannelY(height);
      const compact = width < 920 || height < 500;
      const shipScale = compact ? 0.26 : 0.36;
      const laneOffset = compact ? 18 : 26;
      const leftStart = Math.max(130, width * 0.2);
      const rightStart = Math.min(width - 130, width * 0.8);
      const aurKey = params.aureliaExportGood === "chips" ? "ship_chips" : "ship_rice";
      const borKey = params.borealisExportGood === "chips" ? "ship_chips" : "ship_rice";
      const aurCargo = `${params.aureliaExportQty} ${params.aureliaExportGood === "chips" ? "Chips" : "Rice"}`;
      const borCargo = `${params.borealisExportQty} ${params.borealisExportGood === "chips" ? "Chips" : "Rice"}`;
      const s1 = this.add.image(leftStart, seaY - laneOffset, aurKey).setScale(shipScale).setDepth(8);
      const l1 = this.add.text(leftStart, seaY - laneOffset - 22, aurCargo, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: params.aureliaExportGood === "chips" ? "#bae6fd" : "#fde68a",
        backgroundColor: "rgba(7, 20, 34, 0.85)",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5).setDepth(9);
      const s2 = this.add.image(rightStart, seaY + laneOffset, borKey).setScale(shipScale).setFlipX(true).setDepth(8);
      const l2 = this.add.text(rightStart, seaY + laneOffset + 22, borCargo, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: params.borealisExportGood === "chips" ? "#bae6fd" : "#fde68a",
        backgroundColor: "rgba(7, 20, 34, 0.85)",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5).setDepth(9);
      this.activeShips.push(
        {
          sprite: s1,
          label: l1,
          startX: leftStart,
          endX: rightStart,
          baseY: seaY - laneOffset,
          progress: 0,
          duration: 2.3,
          direction: 1,
          wakeTimer: 0,
          cargoText: aurCargo
        },
        {
          sprite: s2,
          label: l2,
          startX: rightStart,
          endX: leftStart,
          baseY: seaY + laneOffset,
          progress: 0,
          duration: 2.3,
          direction: -1,
          wakeTimer: 0,
          cargoText: borCargo
        }
      );
      this.voyagePendingArrival = true;
      this.voyageRewards = {
        aurWealth: params.aurWealthGain,
        borWealth: params.borWealthGain
      };
      this.onVoyageCompleteCb = params.onComplete;
    }
    /**
     * Triggers a brief red beacon flash on the rejecting port.
     */
    flashRejection(nation) {
      const beacon = nation === "aurelia" ? this.beaconAurelia : this.beaconBorealis;
      const origColor = nation === "aurelia" ? 16040274 : 3461567;
      beacon.setFillStyle(16014185, 1);
      beacon.setScale(1.8);
      this.tweens.add({
        targets: beacon,
        scale: 1,
        duration: 420,
        ease: "Back.easeOut",
        onComplete: () => beacon.setFillStyle(origColor, 0.9)
      });
    }
    /**
     * Erupts sparkling golden currency bursts over both twin ports!
     */
    triggerGoldBursts(aurWealth, borWealth) {
      const spawnBurst = (x, y, labelText) => {
        const ring = this.add.circle(x, y - 6, 18, 16769162, 0).setStrokeStyle(4, 16769162, 0.95).setDepth(14);
        this.tweens.add({
          targets: ring,
          scale: 3.4,
          alpha: 0,
          duration: 720,
          ease: "Cubic.easeOut",
          onComplete: () => ring.destroy()
        });
        for (let i = 0; i < 22; i++) {
          const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
          const speed = 115 + Math.random() * 170;
          const coin = this.add.image(x, y - 12, "gold_coin").setScale(0.1 + Math.random() * 0.06).setDepth(15);
          this.coins.push({
            sprite: coin,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 65,
            gravity: 340,
            rotSpeed: (Math.random() - 0.5) * 9,
            life: 0,
            maxLife: 1.15 + Math.random() * 0.35
          });
        }
        const popup = this.add.text(x, y - 48, labelText, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "19px",
          fontStyle: "bold",
          color: "#ffe08a",
          stroke: "#071422",
          strokeThickness: 5
        }).setOrigin(0.5).setDepth(16);
        this.popups.push({
          text: popup,
          vy: -38,
          life: 0,
          maxLife: 1.9
        });
      };
      spawnBurst(this.portAurelia.x, this.portAurelia.y, `+$${aurWealth} Wealth`);
      spawnBurst(this.portBorealis.x, this.portBorealis.y, `+$${borWealth} Wealth`);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    /**
     * Deterministic simulation step (called by update() and window.game.sim()).
     */
    stepSimulation(dt) {
      if (!this.ocean) return;
      this.elapsed += dt;
      this.ocean.tilePositionX += dt * 14;
      this.ocean.tilePositionY += Math.sin(this.elapsed * 0.6) * dt * 4;
      const pulse = 0.85 + Math.sin(this.elapsed * 3.2) * 0.2;
      this.beaconAurelia.setScale(pulse);
      this.beaconBorealis.setScale(pulse);
      if (this.isTitleMode) {
        for (const s of this.ambientShips) {
          s.progress = (s.progress + dt / s.duration) % 1;
          const x = import_phaser.default.Math.Linear(s.startX, s.endX, s.progress);
          const bob = Math.sin(this.elapsed * 3.5 + s.direction) * 2.5;
          s.sprite.setPosition(x, s.baseY + bob);
          this.emitWake(s, dt);
        }
      }
      let allArrived = this.activeShips.length > 0;
      for (const s of this.activeShips) {
        s.progress = Math.min(1, s.progress + dt / s.duration);
        const t = s.progress;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const x = import_phaser.default.Math.Linear(s.startX, s.endX, eased);
        const bob = Math.sin(this.elapsed * 5 + s.direction) * 2.2;
        s.sprite.setPosition(x, s.baseY + bob);
        s.label.setPosition(x, s.baseY + (s.direction === 1 ? -24 : 24) + bob);
        if (s.progress < 0.96) {
          this.emitWake(s, dt);
          allArrived = false;
        }
      }
      if (this.voyagePendingArrival && allArrived) {
        this.voyagePendingArrival = false;
        if (this.voyageRewards) {
          this.triggerGoldBursts(this.voyageRewards.aurWealth, this.voyageRewards.borWealth);
        }
        const cb = this.onVoyageCompleteCb;
        this.onVoyageCompleteCb = null;
        if (cb) cb();
      }
      for (let i = this.wakes.length - 1; i >= 0; i--) {
        const w = this.wakes[i];
        w.life += dt;
        if (w.life >= w.maxLife) {
          w.sprite.destroy();
          this.wakes.splice(i, 1);
        } else {
          const k = w.life / w.maxLife;
          w.sprite.x += w.vx * dt;
          w.sprite.y += w.vy * dt;
          w.sprite.setAlpha((1 - k) * 0.55);
          w.sprite.setScale(0.35 + k * 0.65);
        }
      }
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.life += dt;
        if (c.life >= c.maxLife) {
          c.sprite.destroy();
          this.coins.splice(i, 1);
        } else {
          c.vy += c.gravity * dt;
          c.sprite.x += c.vx * dt;
          c.sprite.y += c.vy * dt;
          c.sprite.rotation += c.rotSpeed * dt;
          const fade = c.life > c.maxLife * 0.7 ? 1 - (c.life - c.maxLife * 0.7) / (c.maxLife * 0.3) : 1;
          c.sprite.setAlpha(fade);
        }
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.text.destroy();
          this.popups.splice(i, 1);
        } else {
          p.text.y += p.vy * dt;
          const fade = p.life > p.maxLife * 0.65 ? 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35) : 1;
          p.text.setAlpha(fade);
        }
      }
    }
    emitWake(ship, dt) {
      ship.wakeTimer += dt;
      if (ship.wakeTimer < 0.085) return;
      ship.wakeTimer = 0;
      const sternOffset = ship.direction === 1 ? -58 : 58;
      const sprite = this.add.image(
        ship.sprite.x + sternOffset,
        ship.sprite.y + (Math.random() - 0.5) * 6,
        "wake_dot"
      ).setScale(0.35).setAlpha(0.55).setDepth(5);
      this.wakes.push({
        sprite,
        life: 0,
        maxLife: 0.8,
        vx: -ship.direction * 14,
        vy: (Math.random() - 0.5) * 6
      });
    }
  };

  // src/economics.ts
  function makeNation(id, name, maxChips, maxRice, ocChoices) {
    return {
      id,
      name,
      maxChips,
      maxRice,
      ocChipInRice: Number((maxRice / maxChips).toFixed(2)),
      ocRiceInChip: Number((maxChips / maxRice).toFixed(4)),
      ocChoices
    };
  }
  var ROUNDS = [
    {
      id: 1,
      name: "Strait of Dawn",
      briefing: "Aurelia leads in both goods. Find who gives up less Rice per Microchip!",
      aurelia: makeNation("aurelia", "Aurelia", 120, 240, [1.5, 2, 3]),
      borealis: makeNation("borealis", "Borealis", 40, 160, [2, 3, 4]),
      correctSpec: { aurelia: "chips", borealis: "rice" },
      sliderMin: 1,
      sliderMax: 5,
      sliderStep: 0.25,
      sliderInitial: 3
    },
    {
      id: 2,
      name: "Monsoon Harvest",
      briefing: "Bumper rice yields hit Aurelia! Recalculate \u2014 comparative advantage has shifted.",
      aurelia: makeNation("aurelia", "Aurelia", 100, 400, [2, 3, 4]),
      borealis: makeNation("borealis", "Borealis", 60, 120, [1.5, 2, 3.5]),
      correctSpec: { aurelia: "rice", borealis: "chips" },
      sliderMin: 1,
      sliderMax: 5,
      sliderStep: 0.25,
      sliderInitial: 2.5
    },
    {
      id: 3,
      name: "Silicon Boom",
      briefing: "Aurelia upgraded its chip foundries. Negotiate inside a tighter Terms-of-Trade band!",
      aurelia: makeNation("aurelia", "Aurelia", 160, 240, [1.5, 2, 2.5]),
      borealis: makeNation("borealis", "Borealis", 60, 180, [2, 3, 4]),
      correctSpec: { aurelia: "chips", borealis: "rice" },
      sliderMin: 1,
      sliderMax: 4.5,
      sliderStep: 0.25,
      sliderInitial: 2.25
    },
    {
      id: 4,
      name: "Golden Delta",
      briefing: "Borealis expanded coastal tech docks. Check both opportunity-cost ratios carefully.",
      aurelia: makeNation("aurelia", "Aurelia", 90, 270, [2, 3, 3.5]),
      borealis: makeNation("borealis", "Borealis", 80, 120, [1.5, 2, 2.5]),
      correctSpec: { aurelia: "rice", borealis: "chips" },
      sliderMin: 1,
      sliderMax: 4,
      sliderStep: 0.25,
      sliderInitial: 2.25
    },
    {
      id: 5,
      name: "Harbor Surge",
      briefing: "Watch Market Saturation meters! Flooding the same good lowers global trade payouts.",
      aurelia: makeNation("aurelia", "Aurelia", 200, 500, [2, 2.5, 3]),
      borealis: makeNation("borealis", "Borealis", 50, 200, [3, 4, 5]),
      correctSpec: { aurelia: "chips", borealis: "rice" },
      sliderMin: 1.5,
      sliderMax: 5,
      sliderStep: 0.25,
      sliderInitial: 3.25
    },
    {
      id: 6,
      name: "Grand Maritime Accord",
      briefing: "Final summit! Seal a mutually beneficial swap to maximize total Fleet Wealth.",
      aurelia: makeNation("aurelia", "Aurelia", 150, 600, [3, 4, 4.5]),
      borealis: makeNation("borealis", "Borealis", 90, 225, [2, 2.5, 3.5]),
      correctSpec: { aurelia: "rice", borealis: "chips" },
      sliderMin: 1.5,
      sliderMax: 5,
      sliderStep: 0.25,
      sliderInitial: 3.25
    }
  ];
  function getSaturationMultiplier(saturationLevel) {
    if (saturationLevel >= 75) return 0.65;
    if (saturationLevel >= 55) return 0.78;
    if (saturationLevel >= 35) return 0.9;
    return 1;
  }
  function validateSpecialization(round, selectedOC, selectedSpec) {
    const aurOC = selectedOC.aurelia;
    const borOC = selectedOC.borealis;
    const aurSpec = selectedSpec.aurelia;
    const borSpec = selectedSpec.borealis;
    if (aurOC === null || borOC === null) {
      return {
        valid: false,
        message: "Select each nation's opportunity cost (1 Microchip = ? Rice) before locking specialization."
      };
    }
    if (aurSpec === null || borSpec === null) {
      return {
        valid: false,
        message: "Assign both Aurelia and Borealis a good to specialize in."
      };
    }
    if (Math.abs(aurOC - round.aurelia.ocChipInRice) > 0.01) {
      return {
        valid: false,
        message: `Check Aurelia's opportunity cost: ${round.aurelia.maxRice} Rice \xF7 ${round.aurelia.maxChips} Chips = ${round.aurelia.ocChipInRice.toFixed(1)} Rice per Chip.`
      };
    }
    if (Math.abs(borOC - round.borealis.ocChipInRice) > 0.01) {
      return {
        valid: false,
        message: `Check Borealis's opportunity cost: ${round.borealis.maxRice} Rice \xF7 ${round.borealis.maxChips} Chips = ${round.borealis.ocChipInRice.toFixed(1)} Rice per Chip.`
      };
    }
    if (aurSpec === borSpec) {
      return {
        valid: false,
        message: "Both ports cannot specialize in the same good! Assign each nation its comparative advantage."
      };
    }
    if (aurSpec !== round.correctSpec.aurelia || borSpec !== round.correctSpec.borealis) {
      const chipNation = round.correctSpec.aurelia === "chips" ? round.aurelia : round.borealis;
      const riceNation = round.correctSpec.aurelia === "rice" ? round.aurelia : round.borealis;
      return {
        valid: false,
        message: `Wrong specialization! ${chipNation.name} gives up only ${chipNation.ocChipInRice.toFixed(1)} Rice per Chip (vs. ${riceNation.name}'s ${riceNation.ocChipInRice.toFixed(1)}), so ${chipNation.name} has the comparative advantage in Microchips and ${riceNation.name} in Rice.`
      };
    }
    const minOC = Math.min(round.aurelia.ocChipInRice, round.borealis.ocChipInRice);
    const maxOC = Math.max(round.aurelia.ocChipInRice, round.borealis.ocChipInRice);
    return {
      valid: true,
      message: `Specialization locked! Now set Terms of Trade strictly between ${minOC.toFixed(1)} and ${maxOC.toFixed(1)} Rice per Microchip.`
    };
  }
  function evaluateTrade(round, totRicePerChip, volume, saturation) {
    const chipExporterId = round.correctSpec.aurelia === "chips" ? "aurelia" : "borealis";
    const riceExporterId = chipExporterId === "aurelia" ? "borealis" : "aurelia";
    const chipNation = chipExporterId === "aurelia" ? round.aurelia : round.borealis;
    const riceNation = riceExporterId === "aurelia" ? round.aurelia : round.borealis;
    const minValidToT = chipNation.ocChipInRice;
    const maxValidToT = riceNation.ocChipInRice;
    const chipsPriceMult = getSaturationMultiplier(saturation.chips);
    const ricePriceMult = getSaturationMultiplier(saturation.rice);
    const volScale = volume === "conservative" ? 0.65 : volume === "balanced" ? 0.85 : 1;
    const chipAutarky = { chips: chipNation.maxChips * 0.5, rice: chipNation.maxRice * 0.5 };
    const riceAutarky = { chips: riceNation.maxChips * 0.5, rice: riceNation.maxRice * 0.5 };
    const maxFeasibleChips = Math.min(
      chipNation.maxChips * 0.48,
      riceNation.maxRice * 0.48 / Math.max(totRicePerChip, 0.25)
    );
    const minFeasibleChips = Math.max(
      chipNation.maxChips * 0.22,
      Math.min(riceNation.maxChips * 0.55, maxFeasibleChips * 0.72)
    );
    const tradedChips = Math.max(
      4,
      Math.round(minFeasibleChips + (maxFeasibleChips - minFeasibleChips) * volScale)
    );
    const tradedRice = Math.round(tradedChips * totRicePerChip);
    const buildOutcome = (nation, isChipExporter) => {
      const autarky = {
        chips: Math.round(nation.maxChips * 0.5),
        rice: Math.round(nation.maxRice * 0.5)
      };
      const specialized = isChipExporter ? { chips: nation.maxChips, rice: 0 } : { chips: 0, rice: nation.maxRice };
      const postTrade = isChipExporter ? { chips: nation.maxChips - tradedChips, rice: tradedRice } : { chips: tradedChips, rice: nation.maxRice - tradedRice };
      const gainChips = postTrade.chips - autarky.chips;
      const gainRice = postTrade.rice - autarky.rice;
      const ppfRatio = postTrade.chips / nation.maxChips + postTrade.rice / nation.maxRice;
      const beyondPPF = ppfRatio > 1.005;
      const baseChipValue = 18 * chipsPriceMult;
      const baseRiceValue = 7 * ricePriceMult;
      const netSurplusValue = Math.max(
        0,
        Math.round((ppfRatio - 1) * (nation.maxChips * baseChipValue + nation.maxRice * baseRiceValue) * 0.55)
      );
      return {
        autarky,
        specialized,
        postTrade,
        gainChips,
        gainRice,
        wealthGain: netSurplusValue,
        exportGood: isChipExporter ? "chips" : "rice",
        exportQty: isChipExporter ? tradedChips : tradedRice,
        importGood: isChipExporter ? "rice" : "chips",
        importQty: isChipExporter ? tradedRice : tradedChips,
        beyondPPF
      };
    };
    const chipOutcome = buildOutcome(chipNation, true);
    const riceOutcome = buildOutcome(riceNation, false);
    const aureliaOutcome = chipExporterId === "aurelia" ? chipOutcome : riceOutcome;
    const borealisOutcome = chipExporterId === "borealis" ? chipOutcome : riceOutcome;
    if (totRicePerChip <= minValidToT + 1e-3) {
      return {
        accepted: false,
        rejectingNation: chipExporterId,
        reason: `${chipNation.name} rejects! Receiving ${totRicePerChip.toFixed(2)} Rice/Chip is not better than its domestic cost of ${minValidToT.toFixed(1)} Rice/Chip.`,
        totRicePerChip,
        minValidToT,
        maxValidToT,
        aurelia: aureliaOutcome,
        borealis: borealisOutcome,
        totalWealthGain: 0,
        chipsPriceMult,
        ricePriceMult
      };
    }
    if (totRicePerChip >= maxValidToT - 1e-3) {
      return {
        accepted: false,
        rejectingNation: riceExporterId,
        reason: `${riceNation.name} rejects! Paying ${totRicePerChip.toFixed(2)} Rice/Chip is no better than making chips domestically for ${maxValidToT.toFixed(1)} Rice/Chip.`,
        totRicePerChip,
        minValidToT,
        maxValidToT,
        aurelia: aureliaOutcome,
        borealis: borealisOutcome,
        totalWealthGain: 0,
        chipsPriceMult,
        ricePriceMult
      };
    }
    const totalWealthGain = aureliaOutcome.wealthGain + borealisOutcome.wealthGain;
    return {
      accepted: true,
      reason: `Deal sealed at 1 Chip = ${totRicePerChip.toFixed(2)} Rice! Both ports consume strictly beyond their PPF!`,
      totRicePerChip,
      minValidToT,
      maxValidToT,
      aurelia: aureliaOutcome,
      borealis: borealisOutcome,
      totalWealthGain,
      chipsPriceMult,
      ricePriceMult
    };
  }
  function updateMarketSaturation(current, volume, round) {
    const primaryGood = round.correctSpec.aurelia;
    const secondaryGood = primaryGood === "chips" ? "rice" : "chips";
    const primaryDelta = volume === "full" ? 38 : volume === "balanced" ? 18 : 6;
    const secondaryDelta = volume === "full" ? 16 : volume === "balanced" ? 4 : -10;
    const naturalDecay = -14;
    const next = { ...current };
    next[primaryGood] = Math.max(0, Math.min(100, current[primaryGood] + primaryDelta));
    next[secondaryGood] = Math.max(0, Math.min(100, current[secondaryGood] + secondaryDelta + naturalDecay));
    return next;
  }

  // src/ui/PPFChart.ts
  function renderPPFChart(svgEl, state) {
    const { nation, accentColor, autarky, specialized, postTrade, postTradeAccepted } = state;
    const padL = 32;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const plotW = 180 - padL - padR;
    const plotH = 140 - padT - padB;
    const axisMaxX = Math.max(nation.maxChips * 1.24, postTrade ? postTrade.chips * 1.12 : 1);
    const axisMaxY = Math.max(nation.maxRice * 1.24, postTrade ? postTrade.rice * 1.12 : 1);
    const toX = (chips) => padL + chips / axisMaxX * plotW;
    const toY = (rice) => padT + plotH - rice / axisMaxY * plotH;
    const x0 = padL;
    const y0 = padT + plotH;
    const xMax = toX(nation.maxChips);
    const yMax = toY(nation.maxRice);
    const autX = toX(autarky.chips);
    const autY = toY(autarky.rice);
    let extraMarkup = "";
    if (specialized) {
      const spX = toX(specialized.chips);
      const spY = toY(specialized.rice);
      extraMarkup += `
      <line x1="${autX.toFixed(1)}" y1="${autY.toFixed(1)}" x2="${spX.toFixed(1)}" y2="${spY.toFixed(1)}"
            stroke="${accentColor}" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.65"/>
      <circle cx="${spX.toFixed(1)}" cy="${spY.toFixed(1)}" r="4.5" fill="${accentColor}" stroke="#071422" stroke-width="1.4"/>
      <text x="${(spX + (specialized.chips > 0 ? -16 : 6)).toFixed(1)}" y="${(spY + (specialized.chips > 0 ? -7 : 4)).toFixed(1)}"
            fill="${accentColor}" font-family="SpaceMono" font-size="8.5" font-weight="700">PROD</text>
    `;
    }
    if (postTrade) {
      const ptX = toX(postTrade.chips);
      const ptY = toY(postTrade.rice);
      const ptColor = postTradeAccepted ? "#34d399" : "#f45b69";
      extraMarkup += `
      <line x1="${autX.toFixed(1)}" y1="${autY.toFixed(1)}" x2="${ptX.toFixed(1)}" y2="${ptY.toFixed(1)}"
            stroke="${ptColor}" stroke-width="1.8" stroke-dasharray="2.5 2"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="8" fill="${ptColor}" opacity="0.22"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="4.8" fill="${ptColor}" stroke="#ffffff" stroke-width="1.4"/>
      <text x="${Math.min(168, ptX + 6).toFixed(1)}" y="${Math.max(12, ptY - 5).toFixed(1)}"
            fill="${ptColor}" font-family="SpaceMono" font-size="8.5" font-weight="700">${postTradeAccepted ? "TRADE+" : "LOSS"}</text>
    `;
    }
    svgEl.innerHTML = `
    <!-- Gridlines -->
    <line x1="${x0}" y1="${yMax.toFixed(1)}" x2="${(padL + plotW).toFixed(1)}" y2="${yMax.toFixed(1)}" stroke="rgba(152,184,208,0.14)" stroke-width="1"/>
    <line x1="${xMax.toFixed(1)}" y1="${padT}" x2="${xMax.toFixed(1)}" y2="${y0}" stroke="rgba(152,184,208,0.14)" stroke-width="1"/>

    <!-- Feasible PPF Region -->
    <polygon points="${x0},${y0} ${x0},${yMax.toFixed(1)} ${xMax.toFixed(1)},${y0}"
             fill="${accentColor}" fill-opacity="0.14"/>

    <!-- Axes -->
    <line x1="${x0}" y1="${padT - 4}" x2="${x0}" y2="${y0}" stroke="#98b8d0" stroke-width="1.4"/>
    <line x1="${x0}" y1="${y0}" x2="${padL + plotW + 4}" y2="${y0}" stroke="#98b8d0" stroke-width="1.4"/>

    <!-- Linear PPF Frontier -->
    <line x1="${x0}" y1="${yMax.toFixed(1)}" x2="${xMax.toFixed(1)}" y2="${y0}"
          stroke="${accentColor}" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Axis Intercept Labels -->
    <text x="${x0 - 4}" y="${(yMax + 3).toFixed(1)}" text-anchor="end" fill="#f5b942" font-family="SpaceMono" font-size="9">${nation.maxRice}</text>
    <text x="${xMax.toFixed(1)}" y="${y0 + 11}" text-anchor="middle" fill="#38bdf8" font-family="SpaceMono" font-size="9">${nation.maxChips}</text>

    <!-- Axis Titles -->
    <text x="4" y="${padT + 2}" fill="#f5b942" font-family="ChakraPetch" font-size="9" font-weight="700">RICE</text>
    <text x="${padL + plotW + 2}" y="${y0 + 21}" text-anchor="end" fill="#38bdf8" font-family="ChakraPetch" font-size="9" font-weight="700">MICROCHIPS</text>

    <!-- Autarky Midpoint -->
    <circle cx="${autX.toFixed(1)}" cy="${autY.toFixed(1)}" r="3.6" fill="#98b8d0" stroke="#071422" stroke-width="1.2"/>
    <text x="${(autX + 5).toFixed(1)}" y="${(autY + 10).toFixed(1)}" fill="#98b8d0" font-family="SpaceMono" font-size="8">AUT</text>

    ${extraMarkup}
  `;
  }

  // src/ui/HudController.ts
  var HudController = class {
    sound;
    getScene;
    state;
    roundFirstTry = true;
    lastEvaluation = null;
    // DOM elements
    titleOverlay = document.getElementById("title-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    topHud = document.getElementById("top-hud");
    ledgerDock = document.getElementById("ledger-dock");
    feedbackBanner = document.getElementById("feedback-banner");
    hudRound = document.getElementById("hud-round");
    hudRoundName = document.getElementById("hud-round-name");
    hudWealth = document.getElementById("hud-wealth");
    step1Chip = document.getElementById("step-1-chip");
    step2Chip = document.getElementById("step-2-chip");
    step3Chip = document.getElementById("step-3-chip");
    satChipsBar = document.getElementById("sat-chips-bar");
    satRiceBar = document.getElementById("sat-rice-bar");
    satChipsMult = document.getElementById("sat-chips-mult");
    satRiceMult = document.getElementById("sat-rice-mult");
    btnMute = document.getElementById("btn-mute");
    btnStart = document.getElementById("btn-start-game");
    btnRestart = document.getElementById("btn-restart-game");
    actionBtn = document.getElementById("action-btn");
    ppfAurelia = document.getElementById("ppf-aurelia");
    ppfBorealis = document.getElementById("ppf-borealis");
    aurMaxChips = document.getElementById("aur-max-chips");
    aurMaxRice = document.getElementById("aur-max-rice");
    borMaxChips = document.getElementById("bor-max-chips");
    borMaxRice = document.getElementById("bor-max-rice");
    aurOcContainer = document.getElementById("aur-oc-choices");
    borOcContainer = document.getElementById("bor-oc-choices");
    aurSpecContainer = document.getElementById("aur-spec-choices");
    borSpecContainer = document.getElementById("bor-spec-choices");
    aurGainReadout = document.getElementById("aur-gain-readout");
    borGainReadout = document.getElementById("bor-gain-readout");
    scaleStatus = document.getElementById("scale-status");
    scaleBeamGroup = document.getElementById("scale-beam-group");
    scaleBeam = document.getElementById("scale-beam");
    scaleRiceLabel = document.getElementById("scale-rice-label");
    totReadout = document.getElementById("tot-readout");
    totSlider = document.getElementById("tot-slider");
    tickMin = document.getElementById("tick-min");
    tickMax = document.getElementById("tick-max");
    volSelector = document.getElementById("vol-selector");
    summaryRank = document.getElementById("summary-rank");
    summaryMessage = document.getElementById("summary-message");
    summaryWealth = document.getElementById("summary-wealth");
    summaryAccuracy = document.getElementById("summary-accuracy");
    summaryChips = document.getElementById("summary-chips");
    summaryRice = document.getElementById("summary-rice");
    constructor(sound, getScene) {
      this.sound = sound;
      this.getScene = getScene;
      this.state = this.createInitialState();
      this.bindEvents();
      this.updateMuteButton();
    }
    createInitialState() {
      const r0 = ROUNDS[0];
      return {
        screen: "title",
        phase: "specialize",
        roundIndex: 0,
        totalRounds: ROUNDS.length,
        score: 0,
        lives: 3,
        wealth: 0,
        firstTrySolves: 0,
        totalBonusChips: 0,
        totalBonusRice: 0,
        saturation: { chips: 10, rice: 10 },
        player: {
          selectedOC: { aurelia: null, borealis: null },
          selectedSpec: { aurelia: null, borealis: null },
          totRatio: r0.sliderInitial,
          volume: "balanced"
        }
      };
    }
    getState() {
      return this.state;
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.startGame());
      this.btnRestart.addEventListener("click", () => this.restartGame());
      this.btnMute.addEventListener("click", () => {
        this.sound.toggleMute();
        this.updateMuteButton();
      });
      const handleSpecClick = (e) => {
        if (this.state.phase !== "specialize") return;
        const btn = e.target.closest("button[data-nation]");
        if (!btn) return;
        const nation = btn.dataset.nation;
        const good = btn.dataset.good;
        this.state.player.selectedSpec[nation] = good;
        this.sound.play("click");
        this.renderSpecButtons();
      };
      this.aurSpecContainer.addEventListener("click", handleSpecClick);
      this.borSpecContainer.addEventListener("click", handleSpecClick);
      this.totSlider.addEventListener("input", () => {
        if (this.state.phase !== "negotiate") return;
        this.state.player.totRatio = parseFloat(this.totSlider.value);
        this.renderTradePreview();
      });
      this.volSelector.addEventListener("click", (e) => {
        if (this.state.phase !== "negotiate") return;
        const btn = e.target.closest("button[data-vol]");
        if (!btn) return;
        this.state.player.volume = btn.dataset.vol;
        this.sound.play("click");
        this.renderVolumeButtons();
        this.renderTradePreview();
      });
      this.actionBtn.addEventListener("click", () => this.handlePrimaryAction());
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          if (this.state.screen === "title") {
            this.startGame();
          } else if (this.state.screen === "playing" && !this.actionBtn.disabled) {
            this.handlePrimaryAction();
          } else if (this.state.screen === "gameover") {
            this.restartGame();
          }
        } else if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.updateMuteButton();
        }
      });
    }
    updateMuteButton() {
      const muted = this.sound.isMuted();
      this.btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.play("click");
      this.state = this.createInitialState();
      this.state.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.ledgerDock.classList.remove("hidden");
      this.getScene()?.setTitleMode(false);
      this.loadRound(0);
    }
    restartGame() {
      this.startGame();
    }
    loadRound(index) {
      const round = ROUNDS[index];
      this.state.roundIndex = index;
      this.state.phase = "specialize";
      this.roundFirstTry = true;
      this.lastEvaluation = null;
      this.state.player.selectedOC = { aurelia: null, borealis: null };
      this.state.player.selectedSpec = { aurelia: null, borealis: null };
      this.state.player.totRatio = round.sliderInitial;
      this.hudRound.textContent = `R${round.id}/${ROUNDS.length}`;
      this.hudRoundName.textContent = round.name;
      this.aurMaxChips.textContent = String(round.aurelia.maxChips);
      this.aurMaxRice.textContent = String(round.aurelia.maxRice);
      this.borMaxChips.textContent = String(round.borealis.maxChips);
      this.borMaxRice.textContent = String(round.borealis.maxRice);
      this.buildOcChoices("aurelia", this.aurOcContainer, round.aurelia.ocChoices);
      this.buildOcChoices("borealis", this.borOcContainer, round.borealis.ocChoices);
      this.totSlider.min = String(round.sliderMin);
      this.totSlider.max = String(round.sliderMax);
      this.totSlider.step = String(round.sliderStep);
      this.totSlider.value = String(round.sliderInitial);
      this.tickMin.textContent = round.sliderMin.toFixed(1);
      this.tickMax.textContent = round.sliderMax.toFixed(1);
      this.setPhaseUI("specialize");
      this.showFeedback(round.briefing, "info");
      this.renderHeaderStats();
      this.renderSpecButtons();
      this.renderVolumeButtons();
      this.renderBaselinePPFs();
    }
    buildOcChoices(nation, container, choices) {
      container.innerHTML = "";
      for (const val of choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = `${val.toFixed(1)}R`;
        btn.dataset.val = String(val);
        btn.addEventListener("click", () => {
          if (this.state.phase !== "specialize") return;
          this.state.player.selectedOC[nation] = val;
          this.sound.play("click");
          Array.from(container.querySelectorAll("button")).forEach((b) => {
            b.classList.toggle("selected", b === btn);
          });
        });
        container.appendChild(btn);
      }
    }
    renderSpecButtons() {
      const updateGroup = (container, nation) => {
        const chosen = this.state.player.selectedSpec[nation];
        const locked = this.state.phase !== "specialize";
        Array.from(container.querySelectorAll("button")).forEach((btn) => {
          const good = btn.dataset.good;
          btn.disabled = locked;
          btn.classList.toggle("selected", chosen === good);
          btn.classList.toggle("chips-sel", chosen === good && good === "chips");
          btn.classList.toggle("rice-sel", chosen === good && good === "rice");
        });
      };
      updateGroup(this.aurSpecContainer, "aurelia");
      updateGroup(this.borSpecContainer, "borealis");
      const ocLocked = this.state.phase !== "specialize";
      [this.aurOcContainer, this.borOcContainer].forEach((c) => {
        Array.from(c.querySelectorAll("button")).forEach((b) => {
          b.disabled = ocLocked;
        });
      });
    }
    renderVolumeButtons() {
      const enabled = this.state.phase === "negotiate";
      Array.from(this.volSelector.querySelectorAll("button")).forEach((btn) => {
        const b = btn;
        b.disabled = !enabled;
        b.classList.toggle("selected", b.dataset.vol === this.state.player.volume);
      });
    }
    renderHeaderStats() {
      this.hudWealth.textContent = `$${this.state.wealth.toLocaleString()}`;
      this.state.score = this.state.wealth;
      const updateSat = (level, bar, multEl) => {
        const mult = getSaturationMultiplier(level);
        bar.style.width = `${Math.max(6, level)}%`;
        bar.classList.toggle("warn", level >= 55);
        multEl.textContent = `${mult.toFixed(2)}x`;
        multEl.classList.toggle("saturated", mult < 1);
      };
      updateSat(this.state.saturation.chips, this.satChipsBar, this.satChipsMult);
      updateSat(this.state.saturation.rice, this.satRiceBar, this.satRiceMult);
    }
    setPhaseUI(phase) {
      this.state.phase = phase;
      this.step1Chip.className = `step-chip ${phase === "specialize" ? "active" : "done"}`;
      this.step2Chip.className = `step-chip ${phase === "negotiate" ? "active" : phase === "sailing" || phase === "results" ? "done" : ""}`;
      this.step3Chip.className = `step-chip ${phase === "sailing" || phase === "results" ? "active" : ""}`;
      this.totSlider.disabled = phase !== "negotiate";
      this.renderSpecButtons();
      this.renderVolumeButtons();
      if (phase === "specialize") {
        this.scaleStatus.textContent = "STEP 1";
        this.actionBtn.textContent = "Lock Specialization";
        this.actionBtn.disabled = false;
        this.scaleBeamGroup.setAttribute("transform", "rotate(0 130 22)");
        this.scaleBeam.setAttribute("fill", "#98b8d0");
      } else if (phase === "negotiate") {
        this.scaleStatus.textContent = "NEGOTIATE";
        this.actionBtn.textContent = "Propose Trade Deal";
        this.actionBtn.disabled = false;
        this.renderTradePreview();
      } else if (phase === "sailing") {
        this.scaleStatus.textContent = "SAILING";
        this.actionBtn.textContent = "Fleet Sailing...";
        this.actionBtn.disabled = true;
      } else if (phase === "results") {
        this.scaleStatus.textContent = "SEALED";
        const isLast = this.state.roundIndex >= ROUNDS.length - 1;
        this.actionBtn.textContent = isLast ? "View Fleet Report" : `Next Strait (R${this.state.roundIndex + 2})`;
        this.actionBtn.disabled = false;
      }
    }
    showFeedback(text, kind) {
      this.feedbackBanner.textContent = text;
      this.feedbackBanner.classList.remove("hidden", "error", "success");
      if (kind === "error") this.feedbackBanner.classList.add("error");
      if (kind === "success") this.feedbackBanner.classList.add("success");
    }
    renderBaselinePPFs() {
      const round = ROUNDS[this.state.roundIndex];
      const aurAut = { chips: round.aurelia.maxChips / 2, rice: round.aurelia.maxRice / 2 };
      const borAut = { chips: round.borealis.maxChips / 2, rice: round.borealis.maxRice / 2 };
      renderPPFChart(this.ppfAurelia, {
        nation: round.aurelia,
        accentColor: "#f4c152",
        autarky: aurAut
      });
      renderPPFChart(this.ppfBorealis, {
        nation: round.borealis,
        accentColor: "#34d1bf",
        autarky: borAut
      });
      this.aurGainReadout.classList.remove("negative");
      this.borGainReadout.classList.remove("negative");
      this.aurGainReadout.innerHTML = `<span>Autarky: ${aurAut.chips}C / ${aurAut.rice}R</span><span>On PPF</span>`;
      this.borGainReadout.innerHTML = `<span>Autarky: ${borAut.chips}C / ${borAut.rice}R</span><span>On PPF</span>`;
      const initToT = this.state.player.totRatio;
      this.totReadout.textContent = `1 Chip = ${initToT.toFixed(2)} Rice`;
      this.scaleRiceLabel.textContent = `${initToT.toFixed(1)} RICE`;
    }
    renderTradePreview() {
      const round = ROUNDS[this.state.roundIndex];
      const evalRes = evaluateTrade(
        round,
        this.state.player.totRatio,
        this.state.player.volume,
        this.state.saturation
      );
      this.lastEvaluation = evalRes;
      const tot = evalRes.totRicePerChip;
      this.totReadout.textContent = `1 Chip = ${tot.toFixed(2)} Rice`;
      this.scaleRiceLabel.textContent = `${tot.toFixed(2)} RICE`;
      const midValid = (evalRes.minValidToT + evalRes.maxValidToT) / 2;
      const rawTilt = (tot - midValid) * 7.5;
      const clampedTilt = Math.max(-16, Math.min(16, rawTilt));
      this.scaleBeamGroup.setAttribute("transform", `rotate(${clampedTilt.toFixed(1)} 130 22)`);
      this.scaleBeam.setAttribute("fill", evalRes.accepted ? "#ffe08a" : "#f45b69");
      this.scaleStatus.textContent = evalRes.accepted ? "MUTUAL GAIN" : "OUT OF BAND";
      renderPPFChart(this.ppfAurelia, {
        nation: round.aurelia,
        accentColor: "#f4c152",
        autarky: evalRes.aurelia.autarky,
        specialized: evalRes.aurelia.specialized,
        postTrade: evalRes.aurelia.postTrade,
        postTradeAccepted: evalRes.aurelia.beyondPPF && evalRes.accepted
      });
      renderPPFChart(this.ppfBorealis, {
        nation: round.borealis,
        accentColor: "#34d1bf",
        autarky: evalRes.borealis.autarky,
        specialized: evalRes.borealis.specialized,
        postTrade: evalRes.borealis.postTrade,
        postTradeAccepted: evalRes.borealis.beyondPPF && evalRes.accepted
      });
      const formatGain = (el, o, maxChips, maxRice) => {
        const ppfPct = Math.round((o.postTrade.chips / maxChips + o.postTrade.rice / maxRice - 1) * 100);
        const ok = o.beyondPPF && evalRes.accepted;
        el.classList.toggle("negative", !ok);
        const badge = ppfPct > 0 ? `+${ppfPct}% > PPF` : `${ppfPct}% PPF`;
        el.innerHTML = `<span>Post: ${o.postTrade.chips}C / ${o.postTrade.rice}R</span><span>${badge}</span>`;
      };
      formatGain(this.aurGainReadout, evalRes.aurelia, round.aurelia.maxChips, round.aurelia.maxRice);
      formatGain(this.borGainReadout, evalRes.borealis, round.borealis.maxChips, round.borealis.maxRice);
    }
    handlePrimaryAction() {
      const round = ROUNDS[this.state.roundIndex];
      if (this.state.phase === "specialize") {
        const check = validateSpecialization(
          round,
          this.state.player.selectedOC,
          this.state.player.selectedSpec
        );
        if (!check.valid) {
          this.roundFirstTry = false;
          this.sound.play("reject");
          this.showFeedback(check.message, "error");
          return;
        }
        this.sound.play("lock");
        this.showFeedback(check.message, "success");
        this.setPhaseUI("negotiate");
        return;
      }
      if (this.state.phase === "negotiate") {
        const evalRes = evaluateTrade(
          round,
          this.state.player.totRatio,
          this.state.player.volume,
          this.state.saturation
        );
        this.lastEvaluation = evalRes;
        if (!evalRes.accepted) {
          this.roundFirstTry = false;
          this.sound.play("reject");
          if (evalRes.rejectingNation) {
            this.getScene()?.flashRejection(evalRes.rejectingNation);
          }
          this.showFeedback(evalRes.reason, "error");
          return;
        }
        this.sound.play("accept");
        this.sound.play("horn");
        this.setPhaseUI("sailing");
        this.showFeedback(evalRes.reason, "success");
        const scene = this.getScene();
        const finalizeRound = () => {
          this.sound.play("coins");
          if (this.roundFirstTry) {
            this.state.firstTrySolves += 1;
          }
          this.state.wealth += evalRes.totalWealthGain;
          this.state.totalBonusChips += Math.max(0, evalRes.aurelia.gainChips) + Math.max(0, evalRes.borealis.gainChips);
          this.state.totalBonusRice += Math.max(0, evalRes.aurelia.gainRice) + Math.max(0, evalRes.borealis.gainRice);
          const prevSat = { ...this.state.saturation };
          this.state.saturation = updateMarketSaturation(
            this.state.saturation,
            this.state.player.volume,
            round
          );
          const satWarning = this.state.saturation.chips >= 55 && prevSat.chips < 55 ? " Warning: Global Microchips market is now saturated (price multiplier lowered)!" : this.state.saturation.rice >= 55 && prevSat.rice < 55 ? " Warning: Global Rice market is now saturated (price multiplier lowered)!" : "";
          this.renderHeaderStats();
          this.setPhaseUI("results");
          this.showFeedback(
            `Cargo delivered! +$${evalRes.totalWealthGain.toLocaleString()} Fleet Wealth earned beyond both PPFs.${satWarning}`,
            "success"
          );
        };
        if (scene) {
          scene.launchTradeVoyage({
            aureliaExportGood: evalRes.aurelia.exportGood,
            aureliaExportQty: evalRes.aurelia.exportQty,
            borealisExportGood: evalRes.borealis.exportGood,
            borealisExportQty: evalRes.borealis.exportQty,
            aurWealthGain: evalRes.aurelia.wealthGain,
            borWealthGain: evalRes.borealis.wealthGain,
            onComplete: finalizeRound
          });
        } else {
          finalizeRound();
        }
        return;
      }
      if (this.state.phase === "results") {
        this.sound.play("click");
        if (this.state.roundIndex + 1 < ROUNDS.length) {
          this.loadRound(this.state.roundIndex + 1);
        } else {
          this.showSummary();
        }
      }
    }
    showSummary() {
      this.state.screen = "gameover";
      this.summaryOverlay.classList.remove("hidden");
      const rank = this.state.firstTrySolves >= 5 && this.state.wealth >= 4200 ? "S" : this.state.firstTrySolves >= 4 ? "A" : "B";
      this.summaryRank.textContent = rank;
      this.summaryWealth.textContent = `$${this.state.wealth.toLocaleString()}`;
      this.summaryAccuracy.textContent = `${this.state.firstTrySolves} / ${ROUNDS.length}`;
      this.summaryChips.textContent = `+${this.state.totalBonusChips}`;
      this.summaryRice.textContent = `+${this.state.totalBonusRice}`;
      this.summaryMessage.textContent = rank === "S" ? "Masterful economic diplomacy! Both ports achieved sustained gains beyond their PPFs while managing global market saturation." : "Strong maritime trade accord! Review opportunity costs and balanced export volumes to reach Rank S.";
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const sound = new SoundController();
    void sound.preload();
    const harborScene = new HarborScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#071422",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [harborScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const getActiveScene = () => {
      const s = game.scene.getScene("HarborScene");
      return s && s.scene.isActive() ? s : null;
    };
    const hud = new HudController(sound, getActiveScene);
    window.game = {
      get state() {
        return hud.getState();
      },
      sim(seconds) {
        const scene = getActiveScene();
        if (!scene) return;
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(step, remaining);
          scene.stepSimulation(dt);
          remaining -= dt;
        }
      },
      pause() {
        game.scene.pause("HarborScene");
      },
      resume() {
        game.scene.resume("HarborScene");
      },
      startGame() {
        hud.startGame();
      },
      restartGame() {
        hud.restartGame();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFlendzNi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9IYXJib3JTY2VuZS50cyIsICIuLi9zcmMvZWNvbm9taWNzLnRzIiwgIi4uL3NyYy91aS9QUEZDaGFydC50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEhhcmJvclNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvSGFyYm9yU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5cbi8qKlxuICogUGhhc2VyIDQgVGlsZVNwcml0ZSBoYXJkd2FyZS1yZXBlYXQgcGF0Y2ggc28gc2VhbWxlc3Mgb2NlYW5fd2F0ZXIgdGlsZXNcbiAqIHJlbmRlciBjbGVhbmx5IHVuZGVyIExJTkVBUl9NSVBNQVBfTElORUFSIHdpdGggemVybyBVViBib3JkZXIgc2VhbXMuXG4gKi9cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyB0byBsb2FkIGJlZm9yZSBkcmF3aW5nIFBoYXNlciB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGhhcmJvclNjZW5lID0gbmV3IEhhcmJvclNjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzE0MjInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbaGFyYm9yU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2V0QWN0aXZlU2NlbmUgPSAoKTogSGFyYm9yU2NlbmUgfCBudWxsID0+IHtcbiAgICBjb25zdCBzID0gZ2FtZS5zY2VuZS5nZXRTY2VuZSgnSGFyYm9yU2NlbmUnKSBhcyBIYXJib3JTY2VuZSB8IG51bGw7XG4gICAgcmV0dXJuIHMgJiYgcy5zY2VuZS5pc0FjdGl2ZSgpID8gcyA6IG51bGw7XG4gIH07XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoc291bmQsIGdldEFjdGl2ZVNjZW5lKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gaHVkLmdldFN0YXRlKCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzY2VuZSA9IGdldEFjdGl2ZVNjZW5lKCk7XG4gICAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgICAgd2hpbGUgKHJlbWFpbmluZyA+IDApIHtcbiAgICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnSGFyYm9yU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdIYXJib3JTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgaHVkLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdGFydEdhbWUoKSB7XG4gICAgICBodWQucmVzdGFydEdhbWUoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RvdF9mbGVldF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX21hcml0aW1lLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2sud2F2JyxcbiAgICAgIGhvcm46ICdhc3NldHMvYXVkaW8vc2Z4X2hvcm4ud2F2JyxcbiAgICAgIGFjY2VwdDogJ2Fzc2V0cy9hdWRpby9zZnhfYWNjZXB0LndhdicsXG4gICAgICByZWplY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3JlamVjdC53YXYnLFxuICAgICAgY29pbnM6ICdhc3NldHMvYXVkaW8vc2Z4X2NvaW5zLndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogJ2NsaWNrJyB8ICdsb2NrJyB8ICdob3JuJyB8ICdhY2NlcHQnIHwgJ3JlamVjdCcgfCAnY29pbnMnKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IGppdHRlcjoga2V5ID09PSAnY2xpY2snID8gMC4wNSA6IDAuMDIgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdvb2RUeXBlLCBOYXRpb25JZCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEFjdGl2ZVNoaXAge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGFydFg6IG51bWJlcjtcbiAgZW5kWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xuICBkaXJlY3Rpb246IDEgfCAtMTsgLy8gMSA9IGxlZnQtPnJpZ2h0LCAtMSA9IHJpZ2h0LT5sZWZ0XG4gIHdha2VUaW1lcjogbnVtYmVyO1xuICBjYXJnb1RleHQ6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nUG9wdXAge1xuICB0ZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBXYWtlUGFydGljbGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBDb2luUGFydGljbGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgZ3Jhdml0eTogbnVtYmVyO1xuICByb3RTcGVlZDogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEhhcmJvclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBvY2VhbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHJvdXRlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcG9ydEF1cmVsaWEhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcG9ydEJvcmVhbGlzITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxhYmVsQXVyZWxpYSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsQm9yZWFsaXMhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBiZWFjb25BdXJlbGlhITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBiZWFjb25Cb3JlYWxpcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG5cbiAgcHJpdmF0ZSBhY3RpdmVTaGlwczogQWN0aXZlU2hpcFtdID0gW107XG4gIHByaXZhdGUgYW1iaWVudFNoaXBzOiBBY3RpdmVTaGlwW10gPSBbXTtcbiAgcHJpdmF0ZSB3YWtlczogV2FrZVBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBjb2luczogQ29pblBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBwb3B1cHM6IEZsb2F0aW5nUG9wdXBbXSA9IFtdO1xuXG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgaXNUaXRsZU1vZGUgPSB0cnVlO1xuICBwcml2YXRlIG9uVm95YWdlQ29tcGxldGVDYjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdm95YWdlUGVuZGluZ0Fycml2YWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSB2b3lhZ2VSZXdhcmRzOiB7IGF1cldlYWx0aDogbnVtYmVyOyBib3JXZWFsdGg6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdIYXJib3JTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvY2Vhbl93YXRlcicsICdhc3NldHMvYmFja2dyb3VuZHMvb2NlYW5fd2F0ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwb3J0X2F1cmVsaWEnLCAnYXNzZXRzL3Nwcml0ZXMvcG9ydF9hdXJlbGlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncG9ydF9ib3JlYWxpcycsICdhc3NldHMvc3ByaXRlcy9wb3J0X2JvcmVhbGlzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF9jaGlwcycsICdhc3NldHMvc3ByaXRlcy9zaGlwX2NoaXBzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF9yaWNlJywgJ2Fzc2V0cy9zcHJpdGVzL3NoaXBfcmljZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dvbGRfY29pbicsICdhc3NldHMvc3ByaXRlcy9nb2xkX2NvaW4ucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gc3RhdGUgY2xlYW5seVxuICAgIHRoaXMuYWN0aXZlU2hpcHMgPSBbXTtcbiAgICB0aGlzLmFtYmllbnRTaGlwcyA9IFtdO1xuICAgIHRoaXMud2FrZXMgPSBbXTtcbiAgICB0aGlzLmNvaW5zID0gW107XG4gICAgdGhpcy5wb3B1cHMgPSBbXTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMudm95YWdlUGVuZGluZ0Fycml2YWwgPSBmYWxzZTtcbiAgICB0aGlzLnZveWFnZVJld2FyZHMgPSBudWxsO1xuXG4gICAgLy8gR2VuZXJhdGUgc29mdCB3YWtlIGZvYW0gZG90IHRleHR1cmUgb25jZVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3dha2VfZG90JykpIHtcbiAgICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCd3YWtlX2RvdCcsIDMyLCAzMik7XG4gICAgICBpZiAodGV4KSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IHRleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTYsIDE2LCAyLCAxNiwgMTYsIDE1KTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjIwLCAyNDgsIDI1NSwgMC44NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC42LCAncmdiYSgxMzAsIDIyMCwgMjQwLCAwLjM1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMzAsIDIyMCwgMjQwLCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDMyLCAzMik7XG4gICAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnNjYWxlO1xuXG4gICAgLy8gU2VhbWxlc3Mgb2NlYW4gYmFja2dyb3VuZFxuICAgIHRoaXMub2NlYW4gPSB0aGlzLmFkZC50aWxlU3ByaXRlKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMiwgd2lkdGgsIGhlaWdodCwgJ29jZWFuX3dhdGVyJyk7XG4gICAgdGhpcy5vY2Vhbi5zZXRUaW50KDB4OWVjOWRjKTtcbiAgICB0aGlzLm9jZWFuLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIG5hdXRpY2FsIHJvdXRlIGxhbmVzXG4gICAgdGhpcy5yb3V0ZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJvdXRlR3JhcGhpY3Muc2V0RGVwdGgoMik7XG5cbiAgICAvLyBUd2luIFBvcnRzXG4gICAgdGhpcy5wb3J0QXVyZWxpYSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwb3J0X2F1cmVsaWEnKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLnBvcnRCb3JlYWxpcyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwb3J0X2JvcmVhbGlzJykuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBHbG93aW5nIHBvcnQgYmVhY29uc1xuICAgIHRoaXMuYmVhY29uQXVyZWxpYSA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA4LCAweGY0YzE1MiwgMC45KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmJlYWNvbkJvcmVhbGlzID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDgsIDB4MzRkMWJmLCAwLjkpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gUG9ydCBuYW1lcGxhdGVzXG4gICAgdGhpcy5sYWJlbEF1cmVsaWEgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdBVVJFTElBIFBPUlQnLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZlMDhhJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNywgMjAsIDM0LCAwLjgyKScsXG4gICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLmxhYmVsQm9yZWFsaXMgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdCT1JFQUxJUyBQT1JUJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzdlZjJlNCcsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsIDIwLCAzNCwgMC44MiknLFxuICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgfSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMTIpO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh3aWR0aCwgaGVpZ2h0KTtcbiAgICB0aGlzLnNwYXduQW1iaWVudEZsZWV0KCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldENoYW5uZWxZKGhlaWdodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAvLyBLZWVwIHRoZSBtYXJpdGltZSBjaGFubmVsIGZyYW1lZCBpbiB0aGUgdXBwZXItbWlkZGxlIG9wZW4gc2VhIHdpbmRvdyBhYm92ZSB0aGUgbGVkZ2VyIGRvY2tcbiAgICBpZiAoaGVpZ2h0IDwgNTAwKSByZXR1cm4gaGVpZ2h0ICogMC4yNztcbiAgICByZXR1cm4gaGVpZ2h0ICogMC4zMDtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMub2NlYW4pIHJldHVybjtcbiAgICB0aGlzLm9jZWFuLnNldFBvc2l0aW9uKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMik7XG4gICAgdGhpcy5vY2Vhbi5zZXRTaXplKHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgY29uc3Qgc2VhWSA9IHRoaXMuZ2V0Q2hhbm5lbFkoaGVpZ2h0KTtcbiAgICBjb25zdCBjb21wYWN0ID0gd2lkdGggPCA5MjAgfHwgaGVpZ2h0IDwgNTAwO1xuICAgIGNvbnN0IHBvcnRTY2FsZUF1ciA9IGNvbXBhY3QgPyAwLjM2IDogMC41MjtcbiAgICBjb25zdCBwb3J0U2NhbGVCb3IgPSBjb21wYWN0ID8gMC4zMCA6IDAuNDI7XG5cbiAgICBjb25zdCBsZWZ0WCA9IE1hdGgubWF4KDgyLCB3aWR0aCAqIDAuMTMpO1xuICAgIGNvbnN0IHJpZ2h0WCA9IE1hdGgubWluKHdpZHRoIC0gODIsIHdpZHRoICogMC44Nyk7XG5cbiAgICB0aGlzLnBvcnRBdXJlbGlhLnNldFBvc2l0aW9uKGxlZnRYLCBzZWFZKS5zZXRTY2FsZShwb3J0U2NhbGVBdXIpO1xuICAgIHRoaXMucG9ydEJvcmVhbGlzLnNldFBvc2l0aW9uKHJpZ2h0WCwgc2VhWSkuc2V0U2NhbGUocG9ydFNjYWxlQm9yKTtcblxuICAgIHRoaXMuYmVhY29uQXVyZWxpYS5zZXRQb3NpdGlvbihsZWZ0WCArIChjb21wYWN0ID8gNDIgOiA2NiksIHNlYVkgLSAoY29tcGFjdCA/IDIyIDogMzQpKTtcbiAgICB0aGlzLmJlYWNvbkJvcmVhbGlzLnNldFBvc2l0aW9uKHJpZ2h0WCAtIChjb21wYWN0ID8gNDIgOiA2NiksIHNlYVkgLSAoY29tcGFjdCA/IDIyIDogMzQpKTtcblxuICAgIGNvbnN0IGxhYmVsT2Zmc2V0ID0gY29tcGFjdCA/IDUyIDogNzY7XG4gICAgdGhpcy5sYWJlbEF1cmVsaWEuc2V0UG9zaXRpb24obGVmdFgsIHNlYVkgKyBsYWJlbE9mZnNldCk7XG4gICAgdGhpcy5sYWJlbEJvcmVhbGlzLnNldFBvc2l0aW9uKHJpZ2h0WCwgc2VhWSArIGxhYmVsT2Zmc2V0KTtcblxuICAgIHRoaXMuZHJhd1NoaXBwaW5nTGFuZXMobGVmdFgsIHJpZ2h0WCwgc2VhWSwgY29tcGFjdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaGlwcGluZ0xhbmVzKGxlZnRYOiBudW1iZXIsIHJpZ2h0WDogbnVtYmVyLCBzZWFZOiBudW1iZXIsIGNvbXBhY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnJvdXRlR3JhcGhpY3MuY2xlYXIoKTtcbiAgICBjb25zdCBzdGFydFggPSBsZWZ0WCArIChjb21wYWN0ID8gNjggOiAxMDgpO1xuICAgIGNvbnN0IGVuZFggPSByaWdodFggLSAoY29tcGFjdCA/IDY4IDogMTA4KTtcbiAgICBpZiAoZW5kWCA8PSBzdGFydFggKyAyMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgbGFuZU9mZnNldCA9IGNvbXBhY3QgPyAxOCA6IDI2O1xuICAgIGNvbnN0IGRhc2hMZW4gPSAxNDtcbiAgICBjb25zdCBnYXBMZW4gPSAxMjtcblxuICAgIC8vIFVwcGVyIGxhbmUgKEVhc3Rib3VuZDogQXVyZWxpYSAtPiBCb3JlYWxpcylcbiAgICB0aGlzLnJvdXRlR3JhcGhpY3MubGluZVN0eWxlKDIsIDB4ZjRjMTUyLCAwLjMyKTtcbiAgICBmb3IgKGxldCB4ID0gc3RhcnRYOyB4IDwgZW5kWDsgeCArPSBkYXNoTGVuICsgZ2FwTGVuKSB7XG4gICAgICB0aGlzLnJvdXRlR3JhcGhpY3MubGluZUJldHdlZW4oeCwgc2VhWSAtIGxhbmVPZmZzZXQsIE1hdGgubWluKHggKyBkYXNoTGVuLCBlbmRYKSwgc2VhWSAtIGxhbmVPZmZzZXQpO1xuICAgIH1cblxuICAgIC8vIExvd2VyIGxhbmUgKFdlc3Rib3VuZDogQm9yZWFsaXMgLT4gQXVyZWxpYSlcbiAgICB0aGlzLnJvdXRlR3JhcGhpY3MubGluZVN0eWxlKDIsIDB4MzRkMWJmLCAwLjMyKTtcbiAgICBmb3IgKGxldCB4ID0gc3RhcnRYOyB4IDwgZW5kWDsgeCArPSBkYXNoTGVuICsgZ2FwTGVuKSB7XG4gICAgICB0aGlzLnJvdXRlR3JhcGhpY3MubGluZUJldHdlZW4oeCwgc2VhWSArIGxhbmVPZmZzZXQsIE1hdGgubWluKHggKyBkYXNoTGVuLCBlbmRYKSwgc2VhWSArIGxhbmVPZmZzZXQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRUaXRsZU1vZGUoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNUaXRsZU1vZGUgPSBlbmFibGVkO1xuICAgIGlmICghZW5hYmxlZCkge1xuICAgICAgLy8gQ2xlYXIgYW1iaWVudCBzaGlwcyBnZW50bHkgd2hlbiBlbnRlcmluZyBhY3RpdmUgcGxheVxuICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuYW1iaWVudFNoaXBzKSB7XG4gICAgICAgIHMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgcy5sYWJlbC5kZXN0cm95KCk7XG4gICAgICB9XG4gICAgICB0aGlzLmFtYmllbnRTaGlwcyA9IFtdO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hbWJpZW50U2hpcHMubGVuZ3RoID09PSAwICYmIHRoaXMuc2NlbmUuaXNBY3RpdmUoKSkge1xuICAgICAgdGhpcy5zcGF3bkFtYmllbnRGbGVldCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25BbWJpZW50RmxlZXQoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnNjYWxlO1xuICAgIGNvbnN0IHNlYVkgPSB0aGlzLmdldENoYW5uZWxZKGhlaWdodCk7XG4gICAgY29uc3QgY29tcGFjdCA9IHdpZHRoIDwgOTIwO1xuICAgIGNvbnN0IHNoaXBTY2FsZSA9IGNvbXBhY3QgPyAwLjI0IDogMC4zMjtcblxuICAgIGNvbnN0IGNyZWF0ZUFtYmllbnQgPSAoa2V5OiBzdHJpbmcsIGRpcjogMSB8IC0xLCB5T2ZmOiBudW1iZXIsIGluaXRpYWxQcm9nOiBudW1iZXIpOiBBY3RpdmVTaGlwID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IGRpciA9PT0gMSA/IHdpZHRoICogMC4yMCA6IHdpZHRoICogMC44MDtcbiAgICAgIGNvbnN0IGVuZFggPSBkaXIgPT09IDEgPyB3aWR0aCAqIDAuODAgOiB3aWR0aCAqIDAuMjA7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShzdGFydFgsIHNlYVkgKyB5T2ZmLCBrZXkpLnNldFNjYWxlKHNoaXBTY2FsZSkuc2V0RGVwdGgoNyk7XG4gICAgICBpZiAoZGlyID09PSAtMSkgc3ByaXRlLnNldEZsaXBYKHRydWUpO1xuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZC50ZXh0KHN0YXJ0WCwgc2VhWSArIHlPZmYgLSAyMiwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDgpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBzdGFydFgsXG4gICAgICAgIGVuZFgsXG4gICAgICAgIGJhc2VZOiBzZWFZICsgeU9mZixcbiAgICAgICAgcHJvZ3Jlc3M6IGluaXRpYWxQcm9nLFxuICAgICAgICBkdXJhdGlvbjogOS4wLFxuICAgICAgICBkaXJlY3Rpb246IGRpcixcbiAgICAgICAgd2FrZVRpbWVyOiAwLFxuICAgICAgICBjYXJnb1RleHQ6ICcnLFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgdGhpcy5hbWJpZW50U2hpcHMucHVzaChjcmVhdGVBbWJpZW50KCdzaGlwX2NoaXBzJywgMSwgLTI0LCAwLjE1KSk7XG4gICAgdGhpcy5hbWJpZW50U2hpcHMucHVzaChjcmVhdGVBbWJpZW50KCdzaGlwX3JpY2UnLCAtMSwgMjQsIDAuMzUpKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBMYXVuY2hlcyB0d2luIGNvbnRhaW5lciBzaGlwcyBhY3Jvc3MgdGhlIG1hcml0aW1lIHN0cmFpdCBmb3IgYSBzZWFsZWQgdHJhZGUgZGVhbC5cbiAgICovXG4gIHB1YmxpYyBsYXVuY2hUcmFkZVZveWFnZShwYXJhbXM6IHtcbiAgICBhdXJlbGlhRXhwb3J0R29vZDogR29vZFR5cGU7XG4gICAgYXVyZWxpYUV4cG9ydFF0eTogbnVtYmVyO1xuICAgIGJvcmVhbGlzRXhwb3J0R29vZDogR29vZFR5cGU7XG4gICAgYm9yZWFsaXNFeHBvcnRRdHk6IG51bWJlcjtcbiAgICBhdXJXZWFsdGhHYWluOiBudW1iZXI7XG4gICAgYm9yV2VhbHRoR2FpbjogbnVtYmVyO1xuICAgIG9uQ29tcGxldGU6ICgpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICAvLyBDbGVhciBhbnkgcHJldmlvdXMgdHJhZGUgc2hpcHNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5hY3RpdmVTaGlwcykge1xuICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgcy5sYWJlbC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlU2hpcHMgPSBbXTtcblxuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5zY2FsZTtcbiAgICBjb25zdCBzZWFZID0gdGhpcy5nZXRDaGFubmVsWShoZWlnaHQpO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3aWR0aCA8IDkyMCB8fCBoZWlnaHQgPCA1MDA7XG4gICAgY29uc3Qgc2hpcFNjYWxlID0gY29tcGFjdCA/IDAuMjYgOiAwLjM2O1xuICAgIGNvbnN0IGxhbmVPZmZzZXQgPSBjb21wYWN0ID8gMTggOiAyNjtcblxuICAgIGNvbnN0IGxlZnRTdGFydCA9IE1hdGgubWF4KDEzMCwgd2lkdGggKiAwLjIwKTtcbiAgICBjb25zdCByaWdodFN0YXJ0ID0gTWF0aC5taW4od2lkdGggLSAxMzAsIHdpZHRoICogMC44MCk7XG5cbiAgICBjb25zdCBhdXJLZXkgPSBwYXJhbXMuYXVyZWxpYUV4cG9ydEdvb2QgPT09ICdjaGlwcycgPyAnc2hpcF9jaGlwcycgOiAnc2hpcF9yaWNlJztcbiAgICBjb25zdCBib3JLZXkgPSBwYXJhbXMuYm9yZWFsaXNFeHBvcnRHb29kID09PSAnY2hpcHMnID8gJ3NoaXBfY2hpcHMnIDogJ3NoaXBfcmljZSc7XG5cbiAgICBjb25zdCBhdXJDYXJnbyA9IGAke3BhcmFtcy5hdXJlbGlhRXhwb3J0UXR5fSAke3BhcmFtcy5hdXJlbGlhRXhwb3J0R29vZCA9PT0gJ2NoaXBzJyA/ICdDaGlwcycgOiAnUmljZSd9YDtcbiAgICBjb25zdCBib3JDYXJnbyA9IGAke3BhcmFtcy5ib3JlYWxpc0V4cG9ydFF0eX0gJHtwYXJhbXMuYm9yZWFsaXNFeHBvcnRHb29kID09PSAnY2hpcHMnID8gJ0NoaXBzJyA6ICdSaWNlJ31gO1xuXG4gICAgLy8gU2hpcCAxOiBBdXJlbGlhIC0+IEJvcmVhbGlzICh0b3AgbGFuZSwgZmFjaW5nIHJpZ2h0KVxuICAgIGNvbnN0IHMxID0gdGhpcy5hZGQuaW1hZ2UobGVmdFN0YXJ0LCBzZWFZIC0gbGFuZU9mZnNldCwgYXVyS2V5KS5zZXRTY2FsZShzaGlwU2NhbGUpLnNldERlcHRoKDgpO1xuICAgIGNvbnN0IGwxID0gdGhpcy5hZGQudGV4dChsZWZ0U3RhcnQsIHNlYVkgLSBsYW5lT2Zmc2V0IC0gMjIsIGF1ckNhcmdvLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgIGNvbG9yOiBwYXJhbXMuYXVyZWxpYUV4cG9ydEdvb2QgPT09ICdjaGlwcycgPyAnI2JhZTZmZCcgOiAnI2ZkZTY4YScsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsIDIwLCAzNCwgMC44NSknLFxuICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgfSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoOSk7XG5cbiAgICAvLyBTaGlwIDI6IEJvcmVhbGlzIC0+IEF1cmVsaWEgKGJvdHRvbSBsYW5lLCBmYWNpbmcgbGVmdClcbiAgICBjb25zdCBzMiA9IHRoaXMuYWRkLmltYWdlKHJpZ2h0U3RhcnQsIHNlYVkgKyBsYW5lT2Zmc2V0LCBib3JLZXkpLnNldFNjYWxlKHNoaXBTY2FsZSkuc2V0RmxpcFgodHJ1ZSkuc2V0RGVwdGgoOCk7XG4gICAgY29uc3QgbDIgPSB0aGlzLmFkZC50ZXh0KHJpZ2h0U3RhcnQsIHNlYVkgKyBsYW5lT2Zmc2V0ICsgMjIsIGJvckNhcmdvLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgIGNvbG9yOiBwYXJhbXMuYm9yZWFsaXNFeHBvcnRHb29kID09PSAnY2hpcHMnID8gJyNiYWU2ZmQnIDogJyNmZGU2OGEnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LCAyMCwgMzQsIDAuODUpJyxcbiAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5hY3RpdmVTaGlwcy5wdXNoKFxuICAgICAge1xuICAgICAgICBzcHJpdGU6IHMxLFxuICAgICAgICBsYWJlbDogbDEsXG4gICAgICAgIHN0YXJ0WDogbGVmdFN0YXJ0LFxuICAgICAgICBlbmRYOiByaWdodFN0YXJ0LFxuICAgICAgICBiYXNlWTogc2VhWSAtIGxhbmVPZmZzZXQsXG4gICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICBkdXJhdGlvbjogMi4zLFxuICAgICAgICBkaXJlY3Rpb246IDEsXG4gICAgICAgIHdha2VUaW1lcjogMCxcbiAgICAgICAgY2FyZ29UZXh0OiBhdXJDYXJnbyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwcml0ZTogczIsXG4gICAgICAgIGxhYmVsOiBsMixcbiAgICAgICAgc3RhcnRYOiByaWdodFN0YXJ0LFxuICAgICAgICBlbmRYOiBsZWZ0U3RhcnQsXG4gICAgICAgIGJhc2VZOiBzZWFZICsgbGFuZU9mZnNldCxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAyLjMsXG4gICAgICAgIGRpcmVjdGlvbjogLTEsXG4gICAgICAgIHdha2VUaW1lcjogMCxcbiAgICAgICAgY2FyZ29UZXh0OiBib3JDYXJnbyxcbiAgICAgIH0sXG4gICAgKTtcblxuICAgIHRoaXMudm95YWdlUGVuZGluZ0Fycml2YWwgPSB0cnVlO1xuICAgIHRoaXMudm95YWdlUmV3YXJkcyA9IHtcbiAgICAgIGF1cldlYWx0aDogcGFyYW1zLmF1cldlYWx0aEdhaW4sXG4gICAgICBib3JXZWFsdGg6IHBhcmFtcy5ib3JXZWFsdGhHYWluLFxuICAgIH07XG4gICAgdGhpcy5vblZveWFnZUNvbXBsZXRlQ2IgPSBwYXJhbXMub25Db21wbGV0ZTtcbiAgfVxuXG4gIC8qKlxuICAgKiBUcmlnZ2VycyBhIGJyaWVmIHJlZCBiZWFjb24gZmxhc2ggb24gdGhlIHJlamVjdGluZyBwb3J0LlxuICAgKi9cbiAgcHVibGljIGZsYXNoUmVqZWN0aW9uKG5hdGlvbjogTmF0aW9uSWQpOiB2b2lkIHtcbiAgICBjb25zdCBiZWFjb24gPSBuYXRpb24gPT09ICdhdXJlbGlhJyA/IHRoaXMuYmVhY29uQXVyZWxpYSA6IHRoaXMuYmVhY29uQm9yZWFsaXM7XG4gICAgY29uc3Qgb3JpZ0NvbG9yID0gbmF0aW9uID09PSAnYXVyZWxpYScgPyAweGY0YzE1MiA6IDB4MzRkMWJmO1xuICAgIGJlYWNvbi5zZXRGaWxsU3R5bGUoMHhmNDViNjksIDEpO1xuICAgIGJlYWNvbi5zZXRTY2FsZSgxLjgpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBiZWFjb24sXG4gICAgICBzY2FsZTogMSxcbiAgICAgIGR1cmF0aW9uOiA0MjAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IGJlYWNvbi5zZXRGaWxsU3R5bGUob3JpZ0NvbG9yLCAwLjkpLFxuICAgIH0pO1xuICB9XG5cbiAgLyoqXG4gICAqIEVydXB0cyBzcGFya2xpbmcgZ29sZGVuIGN1cnJlbmN5IGJ1cnN0cyBvdmVyIGJvdGggdHdpbiBwb3J0cyFcbiAgICovXG4gIHB1YmxpYyB0cmlnZ2VyR29sZEJ1cnN0cyhhdXJXZWFsdGg6IG51bWJlciwgYm9yV2VhbHRoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzcGF3bkJ1cnN0ID0gKHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbFRleHQ6IHN0cmluZykgPT4ge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZSh4LCB5IC0gNiwgMTgsIDB4ZmZlMDhhLCAwLjApXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSg0LCAweGZmZTA4YSwgMC45NSlcbiAgICAgICAgLnNldERlcHRoKDE0KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHJpbmcsXG4gICAgICAgIHNjYWxlOiAzLjQsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogNzIwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHJpbmcuZGVzdHJveSgpLFxuICAgICAgfSk7XG5cbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjI7IGkrKykge1xuICAgICAgICBjb25zdCBhbmdsZSA9IC1NYXRoLlBJICogMC45MiArIE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMC44NDtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSAxMTUgKyBNYXRoLnJhbmRvbSgpICogMTcwO1xuICAgICAgICBjb25zdCBjb2luID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSAtIDEyLCAnZ29sZF9jb2luJylcbiAgICAgICAgICAuc2V0U2NhbGUoMC4xMCArIE1hdGgucmFuZG9tKCkgKiAwLjA2KVxuICAgICAgICAgIC5zZXREZXB0aCgxNSk7XG4gICAgICAgIHRoaXMuY29pbnMucHVzaCh7XG4gICAgICAgICAgc3ByaXRlOiBjb2luLFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA2NSxcbiAgICAgICAgICBncmF2aXR5OiAzNDAsXG4gICAgICAgICAgcm90U3BlZWQ6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDksXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAxLjE1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBwb3B1cCA9IHRoaXMuYWRkLnRleHQoeCwgeSAtIDQ4LCBsYWJlbFRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxOXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZTA4YScsXG4gICAgICAgIHN0cm9rZTogJyMwNzE0MjInLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxNik7XG5cbiAgICAgIHRoaXMucG9wdXBzLnB1c2goe1xuICAgICAgICB0ZXh0OiBwb3B1cCxcbiAgICAgICAgdnk6IC0zOCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS45LFxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHNwYXduQnVyc3QodGhpcy5wb3J0QXVyZWxpYS54LCB0aGlzLnBvcnRBdXJlbGlhLnksIGArJCR7YXVyV2VhbHRofSBXZWFsdGhgKTtcbiAgICBzcGF3bkJ1cnN0KHRoaXMucG9ydEJvcmVhbGlzLngsIHRoaXMucG9ydEJvcmVhbGlzLnksIGArJCR7Ym9yV2VhbHRofSBXZWFsdGhgKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIC8qKlxuICAgKiBEZXRlcm1pbmlzdGljIHNpbXVsYXRpb24gc3RlcCAoY2FsbGVkIGJ5IHVwZGF0ZSgpIGFuZCB3aW5kb3cuZ2FtZS5zaW0oKSkuXG4gICAqL1xuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5vY2VhbikgcmV0dXJuO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBvY2VhbiBkcmlmdFxuICAgIHRoaXMub2NlYW4udGlsZVBvc2l0aW9uWCArPSBkdCAqIDE0O1xuICAgIHRoaXMub2NlYW4udGlsZVBvc2l0aW9uWSArPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjYpICogZHQgKiA0O1xuXG4gICAgLy8gQmVhY29uIHB1bHNlXG4gICAgY29uc3QgcHVsc2UgPSAwLjg1ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy4yKSAqIDAuMjtcbiAgICB0aGlzLmJlYWNvbkF1cmVsaWEuc2V0U2NhbGUocHVsc2UpO1xuICAgIHRoaXMuYmVhY29uQm9yZWFsaXMuc2V0U2NhbGUocHVsc2UpO1xuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgdGl0bGUgc2hpcHNcbiAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSkge1xuICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuYW1iaWVudFNoaXBzKSB7XG4gICAgICAgIHMucHJvZ3Jlc3MgPSAocy5wcm9ncmVzcyArIGR0IC8gcy5kdXJhdGlvbikgJSAxO1xuICAgICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHMuc3RhcnRYLCBzLmVuZFgsIHMucHJvZ3Jlc3MpO1xuICAgICAgICBjb25zdCBib2IgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjUgKyBzLmRpcmVjdGlvbikgKiAyLjU7XG4gICAgICAgIHMuc3ByaXRlLnNldFBvc2l0aW9uKHgsIHMuYmFzZVkgKyBib2IpO1xuICAgICAgICB0aGlzLmVtaXRXYWtlKHMsIGR0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYWN0aXZlIHRyYWRlIHZveWFnZSBzaGlwc1xuICAgIGxldCBhbGxBcnJpdmVkID0gdGhpcy5hY3RpdmVTaGlwcy5sZW5ndGggPiAwO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmFjdGl2ZVNoaXBzKSB7XG4gICAgICBzLnByb2dyZXNzID0gTWF0aC5taW4oMSwgcy5wcm9ncmVzcyArIGR0IC8gcy5kdXJhdGlvbik7XG4gICAgICAvLyBTbW9vdGggZWFzZS1pbi1vdXQgY3ViaWNcbiAgICAgIGNvbnN0IHQgPSBzLnByb2dyZXNzO1xuICAgICAgY29uc3QgZWFzZWQgPSB0IDwgMC41ID8gMiAqIHQgKiB0IDogMSAtIE1hdGgucG93KC0yICogdCArIDIsIDIpIC8gMjtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIocy5zdGFydFgsIHMuZW5kWCwgZWFzZWQpO1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSArIHMuZGlyZWN0aW9uKSAqIDIuMjtcbiAgICAgIHMuc3ByaXRlLnNldFBvc2l0aW9uKHgsIHMuYmFzZVkgKyBib2IpO1xuICAgICAgcy5sYWJlbC5zZXRQb3NpdGlvbih4LCBzLmJhc2VZICsgKHMuZGlyZWN0aW9uID09PSAxID8gLTI0IDogMjQpICsgYm9iKTtcbiAgICAgIGlmIChzLnByb2dyZXNzIDwgMC45Nikge1xuICAgICAgICB0aGlzLmVtaXRXYWtlKHMsIGR0KTtcbiAgICAgICAgYWxsQXJyaXZlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnZveWFnZVBlbmRpbmdBcnJpdmFsICYmIGFsbEFycml2ZWQpIHtcbiAgICAgIHRoaXMudm95YWdlUGVuZGluZ0Fycml2YWwgPSBmYWxzZTtcbiAgICAgIGlmICh0aGlzLnZveWFnZVJld2FyZHMpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyR29sZEJ1cnN0cyh0aGlzLnZveWFnZVJld2FyZHMuYXVyV2VhbHRoLCB0aGlzLnZveWFnZVJld2FyZHMuYm9yV2VhbHRoKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGNiID0gdGhpcy5vblZveWFnZUNvbXBsZXRlQ2I7XG4gICAgICB0aGlzLm9uVm95YWdlQ29tcGxldGVDYiA9IG51bGw7XG4gICAgICBpZiAoY2IpIGNiKCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHdha2UgZm9hbSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy53YWtlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMud2FrZXNbaV07XG4gICAgICB3LmxpZmUgKz0gZHQ7XG4gICAgICBpZiAody5saWZlID49IHcubWF4TGlmZSkge1xuICAgICAgICB3LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMud2FrZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgayA9IHcubGlmZSAvIHcubWF4TGlmZTtcbiAgICAgICAgdy5zcHJpdGUueCArPSB3LnZ4ICogZHQ7XG4gICAgICAgIHcuc3ByaXRlLnkgKz0gdy52eSAqIGR0O1xuICAgICAgICB3LnNwcml0ZS5zZXRBbHBoYSgoMSAtIGspICogMC41NSk7XG4gICAgICAgIHcuc3ByaXRlLnNldFNjYWxlKDAuMzUgKyBrICogMC42NSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGdvbGRlbiBjdXJyZW5jeSBidXJzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jb2lucy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY29pbnNbaV07XG4gICAgICBjLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoYy5saWZlID49IGMubWF4TGlmZSkge1xuICAgICAgICBjLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY29pbnMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYy52eSArPSBjLmdyYXZpdHkgKiBkdDtcbiAgICAgICAgYy5zcHJpdGUueCArPSBjLnZ4ICogZHQ7XG4gICAgICAgIGMuc3ByaXRlLnkgKz0gYy52eSAqIGR0O1xuICAgICAgICBjLnNwcml0ZS5yb3RhdGlvbiArPSBjLnJvdFNwZWVkICogZHQ7XG4gICAgICAgIGNvbnN0IGZhZGUgPSBjLmxpZmUgPiBjLm1heExpZmUgKiAwLjcgPyAxIC0gKGMubGlmZSAtIGMubWF4TGlmZSAqIDAuNykgLyAoYy5tYXhMaWZlICogMC4zKSA6IDE7XG4gICAgICAgIGMuc3ByaXRlLnNldEFscGhhKGZhZGUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB3ZWFsdGggcG9wdXBzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucG9wdXBzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wb3B1cHNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICBwLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnBvcHVwcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnRleHQueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIGNvbnN0IGZhZGUgPSBwLmxpZmUgPiBwLm1heExpZmUgKiAwLjY1ID8gMSAtIChwLmxpZmUgLSBwLm1heExpZmUgKiAwLjY1KSAvIChwLm1heExpZmUgKiAwLjM1KSA6IDE7XG4gICAgICAgIHAudGV4dC5zZXRBbHBoYShmYWRlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVtaXRXYWtlKHNoaXA6IEFjdGl2ZVNoaXAsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBzaGlwLndha2VUaW1lciArPSBkdDtcbiAgICBpZiAoc2hpcC53YWtlVGltZXIgPCAwLjA4NSkgcmV0dXJuO1xuICAgIHNoaXAud2FrZVRpbWVyID0gMDtcblxuICAgIGNvbnN0IHN0ZXJuT2Zmc2V0ID0gc2hpcC5kaXJlY3Rpb24gPT09IDEgPyAtNTggOiA1ODtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShcbiAgICAgIHNoaXAuc3ByaXRlLnggKyBzdGVybk9mZnNldCxcbiAgICAgIHNoaXAuc3ByaXRlLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2LFxuICAgICAgJ3dha2VfZG90JyxcbiAgICApLnNldFNjYWxlKDAuMzUpLnNldEFscGhhKDAuNTUpLnNldERlcHRoKDUpO1xuXG4gICAgdGhpcy53YWtlcy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjgsXG4gICAgICB2eDogLXNoaXAuZGlyZWN0aW9uICogMTQsXG4gICAgICB2eTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNixcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEV4cG9ydFZvbHVtZSxcbiAgR29vZFR5cGUsXG4gIE1hcmtldFNhdHVyYXRpb24sXG4gIE5hdGlvbkNhcGFjaXR5LFxuICBOYXRpb25JZCxcbiAgTmF0aW9uVHJhZGVPdXRjb21lLFxuICBSb3VuZENvbmZpZyxcbiAgVHJhZGVFdmFsdWF0aW9uLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gbWFrZU5hdGlvbihcbiAgaWQ6IE5hdGlvbklkLFxuICBuYW1lOiBzdHJpbmcsXG4gIG1heENoaXBzOiBudW1iZXIsXG4gIG1heFJpY2U6IG51bWJlcixcbiAgb2NDaG9pY2VzOiBudW1iZXJbXSxcbik6IE5hdGlvbkNhcGFjaXR5IHtcbiAgcmV0dXJuIHtcbiAgICBpZCxcbiAgICBuYW1lLFxuICAgIG1heENoaXBzLFxuICAgIG1heFJpY2UsXG4gICAgb2NDaGlwSW5SaWNlOiBOdW1iZXIoKG1heFJpY2UgLyBtYXhDaGlwcykudG9GaXhlZCgyKSksXG4gICAgb2NSaWNlSW5DaGlwOiBOdW1iZXIoKG1heENoaXBzIC8gbWF4UmljZSkudG9GaXhlZCg0KSksXG4gICAgb2NDaG9pY2VzLFxuICB9O1xufVxuXG4vKipcbiAqIDYgcHJvZ3Jlc3NpdmUgbWFyaXRpbWUgZWNvbm9taWNzIHJvdW5kcy5cbiAqIEluIGV2ZXJ5IHJvdW5kLCBBdXJlbGlhIGhvbGRzIEFic29sdXRlIEFkdmFudGFnZSBpbiBCT1RIIE1pY3JvY2hpcHMgJiBSaWNlLFxuICogd2hpbGUgQ29tcGFyYXRpdmUgQWR2YW50YWdlIGFsdGVybmF0ZXMgc28gcGxheWVycyBjYWxjdWxhdGUgb3Bwb3J0dW5pdHkgY29zdHMgZXZlcnkgcm91bmQuXG4gKi9cbmV4cG9ydCBjb25zdCBST1VORFM6IFJvdW5kQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnU3RyYWl0IG9mIERhd24nLFxuICAgIGJyaWVmaW5nOiAnQXVyZWxpYSBsZWFkcyBpbiBib3RoIGdvb2RzLiBGaW5kIHdobyBnaXZlcyB1cCBsZXNzIFJpY2UgcGVyIE1pY3JvY2hpcCEnLFxuICAgIGF1cmVsaWE6IG1ha2VOYXRpb24oJ2F1cmVsaWEnLCAnQXVyZWxpYScsIDEyMCwgMjQwLCBbMS41LCAyLjAsIDMuMF0pLFxuICAgIGJvcmVhbGlzOiBtYWtlTmF0aW9uKCdib3JlYWxpcycsICdCb3JlYWxpcycsIDQwLCAxNjAsIFsyLjAsIDMuMCwgNC4wXSksXG4gICAgY29ycmVjdFNwZWM6IHsgYXVyZWxpYTogJ2NoaXBzJywgYm9yZWFsaXM6ICdyaWNlJyB9LFxuICAgIHNsaWRlck1pbjogMS4wLFxuICAgIHNsaWRlck1heDogNS4wLFxuICAgIHNsaWRlclN0ZXA6IDAuMjUsXG4gICAgc2xpZGVySW5pdGlhbDogMy4wLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ01vbnNvb24gSGFydmVzdCcsXG4gICAgYnJpZWZpbmc6ICdCdW1wZXIgcmljZSB5aWVsZHMgaGl0IEF1cmVsaWEhIFJlY2FsY3VsYXRlIFx1MjAxNCBjb21wYXJhdGl2ZSBhZHZhbnRhZ2UgaGFzIHNoaWZ0ZWQuJyxcbiAgICBhdXJlbGlhOiBtYWtlTmF0aW9uKCdhdXJlbGlhJywgJ0F1cmVsaWEnLCAxMDAsIDQwMCwgWzIuMCwgMy4wLCA0LjBdKSxcbiAgICBib3JlYWxpczogbWFrZU5hdGlvbignYm9yZWFsaXMnLCAnQm9yZWFsaXMnLCA2MCwgMTIwLCBbMS41LCAyLjAsIDMuNV0pLFxuICAgIGNvcnJlY3RTcGVjOiB7IGF1cmVsaWE6ICdyaWNlJywgYm9yZWFsaXM6ICdjaGlwcycgfSxcbiAgICBzbGlkZXJNaW46IDEuMCxcbiAgICBzbGlkZXJNYXg6IDUuMCxcbiAgICBzbGlkZXJTdGVwOiAwLjI1LFxuICAgIHNsaWRlckluaXRpYWw6IDIuNSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdTaWxpY29uIEJvb20nLFxuICAgIGJyaWVmaW5nOiAnQXVyZWxpYSB1cGdyYWRlZCBpdHMgY2hpcCBmb3VuZHJpZXMuIE5lZ290aWF0ZSBpbnNpZGUgYSB0aWdodGVyIFRlcm1zLW9mLVRyYWRlIGJhbmQhJyxcbiAgICBhdXJlbGlhOiBtYWtlTmF0aW9uKCdhdXJlbGlhJywgJ0F1cmVsaWEnLCAxNjAsIDI0MCwgWzEuNSwgMi4wLCAyLjVdKSxcbiAgICBib3JlYWxpczogbWFrZU5hdGlvbignYm9yZWFsaXMnLCAnQm9yZWFsaXMnLCA2MCwgMTgwLCBbMi4wLCAzLjAsIDQuMF0pLFxuICAgIGNvcnJlY3RTcGVjOiB7IGF1cmVsaWE6ICdjaGlwcycsIGJvcmVhbGlzOiAncmljZScgfSxcbiAgICBzbGlkZXJNaW46IDEuMCxcbiAgICBzbGlkZXJNYXg6IDQuNSxcbiAgICBzbGlkZXJTdGVwOiAwLjI1LFxuICAgIHNsaWRlckluaXRpYWw6IDIuMjUsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnR29sZGVuIERlbHRhJyxcbiAgICBicmllZmluZzogJ0JvcmVhbGlzIGV4cGFuZGVkIGNvYXN0YWwgdGVjaCBkb2Nrcy4gQ2hlY2sgYm90aCBvcHBvcnR1bml0eS1jb3N0IHJhdGlvcyBjYXJlZnVsbHkuJyxcbiAgICBhdXJlbGlhOiBtYWtlTmF0aW9uKCdhdXJlbGlhJywgJ0F1cmVsaWEnLCA5MCwgMjcwLCBbMi4wLCAzLjAsIDMuNV0pLFxuICAgIGJvcmVhbGlzOiBtYWtlTmF0aW9uKCdib3JlYWxpcycsICdCb3JlYWxpcycsIDgwLCAxMjAsIFsxLjUsIDIuMCwgMi41XSksXG4gICAgY29ycmVjdFNwZWM6IHsgYXVyZWxpYTogJ3JpY2UnLCBib3JlYWxpczogJ2NoaXBzJyB9LFxuICAgIHNsaWRlck1pbjogMS4wLFxuICAgIHNsaWRlck1heDogNC4wLFxuICAgIHNsaWRlclN0ZXA6IDAuMjUsXG4gICAgc2xpZGVySW5pdGlhbDogMi4yNSxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIG5hbWU6ICdIYXJib3IgU3VyZ2UnLFxuICAgIGJyaWVmaW5nOiAnV2F0Y2ggTWFya2V0IFNhdHVyYXRpb24gbWV0ZXJzISBGbG9vZGluZyB0aGUgc2FtZSBnb29kIGxvd2VycyBnbG9iYWwgdHJhZGUgcGF5b3V0cy4nLFxuICAgIGF1cmVsaWE6IG1ha2VOYXRpb24oJ2F1cmVsaWEnLCAnQXVyZWxpYScsIDIwMCwgNTAwLCBbMi4wLCAyLjUsIDMuMF0pLFxuICAgIGJvcmVhbGlzOiBtYWtlTmF0aW9uKCdib3JlYWxpcycsICdCb3JlYWxpcycsIDUwLCAyMDAsIFszLjAsIDQuMCwgNS4wXSksXG4gICAgY29ycmVjdFNwZWM6IHsgYXVyZWxpYTogJ2NoaXBzJywgYm9yZWFsaXM6ICdyaWNlJyB9LFxuICAgIHNsaWRlck1pbjogMS41LFxuICAgIHNsaWRlck1heDogNS4wLFxuICAgIHNsaWRlclN0ZXA6IDAuMjUsXG4gICAgc2xpZGVySW5pdGlhbDogMy4yNSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIG5hbWU6ICdHcmFuZCBNYXJpdGltZSBBY2NvcmQnLFxuICAgIGJyaWVmaW5nOiAnRmluYWwgc3VtbWl0ISBTZWFsIGEgbXV0dWFsbHkgYmVuZWZpY2lhbCBzd2FwIHRvIG1heGltaXplIHRvdGFsIEZsZWV0IFdlYWx0aC4nLFxuICAgIGF1cmVsaWE6IG1ha2VOYXRpb24oJ2F1cmVsaWEnLCAnQXVyZWxpYScsIDE1MCwgNjAwLCBbMy4wLCA0LjAsIDQuNV0pLFxuICAgIGJvcmVhbGlzOiBtYWtlTmF0aW9uKCdib3JlYWxpcycsICdCb3JlYWxpcycsIDkwLCAyMjUsIFsyLjAsIDIuNSwgMy41XSksXG4gICAgY29ycmVjdFNwZWM6IHsgYXVyZWxpYTogJ3JpY2UnLCBib3JlYWxpczogJ2NoaXBzJyB9LFxuICAgIHNsaWRlck1pbjogMS41LFxuICAgIHNsaWRlck1heDogNS4wLFxuICAgIHNsaWRlclN0ZXA6IDAuMjUsXG4gICAgc2xpZGVySW5pdGlhbDogMy4yNSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTYXR1cmF0aW9uTXVsdGlwbGllcihzYXR1cmF0aW9uTGV2ZWw6IG51bWJlcik6IG51bWJlciB7XG4gIGlmIChzYXR1cmF0aW9uTGV2ZWwgPj0gNzUpIHJldHVybiAwLjY1O1xuICBpZiAoc2F0dXJhdGlvbkxldmVsID49IDU1KSByZXR1cm4gMC43ODtcbiAgaWYgKHNhdHVyYXRpb25MZXZlbCA+PSAzNSkgcmV0dXJuIDAuOTA7XG4gIHJldHVybiAxLjA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB2YWxpZGF0ZVNwZWNpYWxpemF0aW9uKFxuICByb3VuZDogUm91bmRDb25maWcsXG4gIHNlbGVjdGVkT0M6IFJlY29yZDxOYXRpb25JZCwgbnVtYmVyIHwgbnVsbD4sXG4gIHNlbGVjdGVkU3BlYzogUmVjb3JkPE5hdGlvbklkLCBHb29kVHlwZSB8IG51bGw+LFxuKTogeyB2YWxpZDogYm9vbGVhbjsgbWVzc2FnZTogc3RyaW5nIH0ge1xuICBjb25zdCBhdXJPQyA9IHNlbGVjdGVkT0MuYXVyZWxpYTtcbiAgY29uc3QgYm9yT0MgPSBzZWxlY3RlZE9DLmJvcmVhbGlzO1xuICBjb25zdCBhdXJTcGVjID0gc2VsZWN0ZWRTcGVjLmF1cmVsaWE7XG4gIGNvbnN0IGJvclNwZWMgPSBzZWxlY3RlZFNwZWMuYm9yZWFsaXM7XG5cbiAgaWYgKGF1ck9DID09PSBudWxsIHx8IGJvck9DID09PSBudWxsKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIG1lc3NhZ2U6ICdTZWxlY3QgZWFjaCBuYXRpb25cXCdzIG9wcG9ydHVuaXR5IGNvc3QgKDEgTWljcm9jaGlwID0gPyBSaWNlKSBiZWZvcmUgbG9ja2luZyBzcGVjaWFsaXphdGlvbi4nLFxuICAgIH07XG4gIH1cbiAgaWYgKGF1clNwZWMgPT09IG51bGwgfHwgYm9yU3BlYyA9PT0gbnVsbCkge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICBtZXNzYWdlOiAnQXNzaWduIGJvdGggQXVyZWxpYSBhbmQgQm9yZWFsaXMgYSBnb29kIHRvIHNwZWNpYWxpemUgaW4uJyxcbiAgICB9O1xuICB9XG5cbiAgaWYgKE1hdGguYWJzKGF1ck9DIC0gcm91bmQuYXVyZWxpYS5vY0NoaXBJblJpY2UpID4gMC4wMSkge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICBtZXNzYWdlOiBgQ2hlY2sgQXVyZWxpYSdzIG9wcG9ydHVuaXR5IGNvc3Q6ICR7cm91bmQuYXVyZWxpYS5tYXhSaWNlfSBSaWNlIFx1MDBGNyAke3JvdW5kLmF1cmVsaWEubWF4Q2hpcHN9IENoaXBzID0gJHtyb3VuZC5hdXJlbGlhLm9jQ2hpcEluUmljZS50b0ZpeGVkKDEpfSBSaWNlIHBlciBDaGlwLmAsXG4gICAgfTtcbiAgfVxuICBpZiAoTWF0aC5hYnMoYm9yT0MgLSByb3VuZC5ib3JlYWxpcy5vY0NoaXBJblJpY2UpID4gMC4wMSkge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICBtZXNzYWdlOiBgQ2hlY2sgQm9yZWFsaXMncyBvcHBvcnR1bml0eSBjb3N0OiAke3JvdW5kLmJvcmVhbGlzLm1heFJpY2V9IFJpY2UgXHUwMEY3ICR7cm91bmQuYm9yZWFsaXMubWF4Q2hpcHN9IENoaXBzID0gJHtyb3VuZC5ib3JlYWxpcy5vY0NoaXBJblJpY2UudG9GaXhlZCgxKX0gUmljZSBwZXIgQ2hpcC5gLFxuICAgIH07XG4gIH1cblxuICBpZiAoYXVyU3BlYyA9PT0gYm9yU3BlYykge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICBtZXNzYWdlOiAnQm90aCBwb3J0cyBjYW5ub3Qgc3BlY2lhbGl6ZSBpbiB0aGUgc2FtZSBnb29kISBBc3NpZ24gZWFjaCBuYXRpb24gaXRzIGNvbXBhcmF0aXZlIGFkdmFudGFnZS4nLFxuICAgIH07XG4gIH1cblxuICBpZiAoYXVyU3BlYyAhPT0gcm91bmQuY29ycmVjdFNwZWMuYXVyZWxpYSB8fCBib3JTcGVjICE9PSByb3VuZC5jb3JyZWN0U3BlYy5ib3JlYWxpcykge1xuICAgIGNvbnN0IGNoaXBOYXRpb24gPSByb3VuZC5jb3JyZWN0U3BlYy5hdXJlbGlhID09PSAnY2hpcHMnID8gcm91bmQuYXVyZWxpYSA6IHJvdW5kLmJvcmVhbGlzO1xuICAgIGNvbnN0IHJpY2VOYXRpb24gPSByb3VuZC5jb3JyZWN0U3BlYy5hdXJlbGlhID09PSAncmljZScgPyByb3VuZC5hdXJlbGlhIDogcm91bmQuYm9yZWFsaXM7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIG1lc3NhZ2U6IGBXcm9uZyBzcGVjaWFsaXphdGlvbiEgJHtjaGlwTmF0aW9uLm5hbWV9IGdpdmVzIHVwIG9ubHkgJHtjaGlwTmF0aW9uLm9jQ2hpcEluUmljZS50b0ZpeGVkKDEpfSBSaWNlIHBlciBDaGlwICh2cy4gJHtyaWNlTmF0aW9uLm5hbWV9J3MgJHtyaWNlTmF0aW9uLm9jQ2hpcEluUmljZS50b0ZpeGVkKDEpfSksIHNvICR7Y2hpcE5hdGlvbi5uYW1lfSBoYXMgdGhlIGNvbXBhcmF0aXZlIGFkdmFudGFnZSBpbiBNaWNyb2NoaXBzIGFuZCAke3JpY2VOYXRpb24ubmFtZX0gaW4gUmljZS5gLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBtaW5PQyA9IE1hdGgubWluKHJvdW5kLmF1cmVsaWEub2NDaGlwSW5SaWNlLCByb3VuZC5ib3JlYWxpcy5vY0NoaXBJblJpY2UpO1xuICBjb25zdCBtYXhPQyA9IE1hdGgubWF4KHJvdW5kLmF1cmVsaWEub2NDaGlwSW5SaWNlLCByb3VuZC5ib3JlYWxpcy5vY0NoaXBJblJpY2UpO1xuICByZXR1cm4ge1xuICAgIHZhbGlkOiB0cnVlLFxuICAgIG1lc3NhZ2U6IGBTcGVjaWFsaXphdGlvbiBsb2NrZWQhIE5vdyBzZXQgVGVybXMgb2YgVHJhZGUgc3RyaWN0bHkgYmV0d2VlbiAke21pbk9DLnRvRml4ZWQoMSl9IGFuZCAke21heE9DLnRvRml4ZWQoMSl9IFJpY2UgcGVyIE1pY3JvY2hpcC5gLFxuICB9O1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyBhIHByb3Bvc2VkIFRlcm1zLW9mLVRyYWRlIHJhdGlvIChSaWNlIHBlciAxIE1pY3JvY2hpcCkgYW5kIGNhcmdvIHZvbHVtZS5cbiAqIFJldHVybnMgZXhhY3QgYXV0YXJreSwgc3BlY2lhbGl6ZWQsIGFuZCBwb3N0LXRyYWRlIGNvbnN1bXB0aW9uIHBvaW50cyBmb3IgYm90aCBuYXRpb25zLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVUcmFkZShcbiAgcm91bmQ6IFJvdW5kQ29uZmlnLFxuICB0b3RSaWNlUGVyQ2hpcDogbnVtYmVyLFxuICB2b2x1bWU6IEV4cG9ydFZvbHVtZSxcbiAgc2F0dXJhdGlvbjogTWFya2V0U2F0dXJhdGlvbixcbik6IFRyYWRlRXZhbHVhdGlvbiB7XG4gIGNvbnN0IGNoaXBFeHBvcnRlcklkOiBOYXRpb25JZCA9IHJvdW5kLmNvcnJlY3RTcGVjLmF1cmVsaWEgPT09ICdjaGlwcycgPyAnYXVyZWxpYScgOiAnYm9yZWFsaXMnO1xuICBjb25zdCByaWNlRXhwb3J0ZXJJZDogTmF0aW9uSWQgPSBjaGlwRXhwb3J0ZXJJZCA9PT0gJ2F1cmVsaWEnID8gJ2JvcmVhbGlzJyA6ICdhdXJlbGlhJztcblxuICBjb25zdCBjaGlwTmF0aW9uID0gY2hpcEV4cG9ydGVySWQgPT09ICdhdXJlbGlhJyA/IHJvdW5kLmF1cmVsaWEgOiByb3VuZC5ib3JlYWxpcztcbiAgY29uc3QgcmljZU5hdGlvbiA9IHJpY2VFeHBvcnRlcklkID09PSAnYXVyZWxpYScgPyByb3VuZC5hdXJlbGlhIDogcm91bmQuYm9yZWFsaXM7XG5cbiAgY29uc3QgbWluVmFsaWRUb1QgPSBjaGlwTmF0aW9uLm9jQ2hpcEluUmljZTsgLy8gU2VsbGVyIG9mIGNoaXBzIHdhbnRzID4gaXRzIG93biBPQ1xuICBjb25zdCBtYXhWYWxpZFRvVCA9IHJpY2VOYXRpb24ub2NDaGlwSW5SaWNlOyAvLyBCdXllciBvZiBjaGlwcyB3YW50cyA8IGl0cyBvd24gT0NcblxuICBjb25zdCBjaGlwc1ByaWNlTXVsdCA9IGdldFNhdHVyYXRpb25NdWx0aXBsaWVyKHNhdHVyYXRpb24uY2hpcHMpO1xuICBjb25zdCByaWNlUHJpY2VNdWx0ID0gZ2V0U2F0dXJhdGlvbk11bHRpcGxpZXIoc2F0dXJhdGlvbi5yaWNlKTtcblxuICAvLyBWb2x1bWUgZmFjdG9yIGRldGVybWluZXMgaG93IG11Y2ggb2YgdGhlIHNwZWNpYWxpemVkIHN1cnBsdXMgaXMgZXhwb3J0ZWQgKHdoaWxlIGtlZXBpbmcgZG9tZXN0aWMgc3VwcGx5KVxuICAvLyBQaWNrIHRyYWRlZCBjaGlwcyBxdWFudGl0eSBzbyB0aGF0IHdoZW4gVG9UIGlzIHN0cmljdGx5IGluIChtaW5WYWxpZFRvVCwgbWF4VmFsaWRUb1QpLFxuICAvLyBCT1RIIG5hdGlvbnMgc3RyaWN0bHkgZXhjZWVkIHRoZWlyIGF1dGFya3kgbWlkcG9pbnQgaW4gQk9USCBnb29kcyAoY29uc3VtaW5nIGJleW9uZCB0aGVpciBQUEYhKS5cbiAgY29uc3Qgdm9sU2NhbGUgPSB2b2x1bWUgPT09ICdjb25zZXJ2YXRpdmUnID8gMC42NSA6IHZvbHVtZSA9PT0gJ2JhbGFuY2VkJyA/IDAuODUgOiAxLjA7XG5cbiAgLy8gQXV0YXJreSBtaWRwb2ludHMgKDUwJSBjaGlwcywgNTAlIHJpY2UpXG4gIGNvbnN0IGNoaXBBdXRhcmt5ID0geyBjaGlwczogY2hpcE5hdGlvbi5tYXhDaGlwcyAqIDAuNSwgcmljZTogY2hpcE5hdGlvbi5tYXhSaWNlICogMC41IH07XG4gIGNvbnN0IHJpY2VBdXRhcmt5ID0geyBjaGlwczogcmljZU5hdGlvbi5tYXhDaGlwcyAqIDAuNSwgcmljZTogcmljZU5hdGlvbi5tYXhSaWNlICogMC41IH07XG5cbiAgLy8gVG8gZ3VhcmFudGVlIGJvdGggbmF0aW9ucyBnYWluIHN0cmljdGx5IGJleW9uZCBhdXRhcmt5IHdoZW4gVG9UIGlzIHZhbGlkOlxuICAvLyBDaGlwIGV4cG9ydGVyIGV4cG9ydHMgUV9jIGNoaXBzIChrZWVwcyBtYXhDaGlwcyAtIFFfYykgYW5kIHJlY2VpdmVzIFFfciA9IFFfYyAqIHRvdCBSaWNlLlxuICAvLyBCb3VuZHMgZm9yIG11dHVhbCBnYWluIGluIGJvdGggZ29vZHM6XG4gIC8vICAgUV9jIDwgY2hpcE5hdGlvbi5tYXhDaGlwcyAqIDAuNSAoa2VlcHMgPiBhdXRhcmt5IGNoaXBzKVxuICAvLyAgIFFfYyA+IHJpY2VOYXRpb24ubWF4Q2hpcHMgKiAwLjUgKHJpY2UgZXhwb3J0ZXIgZ2V0cyA+IGF1dGFya3kgY2hpcHMpIFx1MjAxNCBpZiBwb3NzaWJsZTtcbiAgLy8gICBhbmQgUV9yID4gY2hpcEF1dGFya3kucmljZSBhbmQgUV9yIDwgcmljZUF1dGFya3kucmljZS5cbiAgLy8gV2UgY29tcHV0ZSBhIGNsZWFuIGZlYXNpYmxlIGV4cG9ydCBxdWFudGl0eSBRX2Mgc2NhbGVkIHNtb290aGx5IGJ5IHZvbFNjYWxlOlxuICBjb25zdCBtYXhGZWFzaWJsZUNoaXBzID0gTWF0aC5taW4oXG4gICAgY2hpcE5hdGlvbi5tYXhDaGlwcyAqIDAuNDgsXG4gICAgKHJpY2VOYXRpb24ubWF4UmljZSAqIDAuNDgpIC8gTWF0aC5tYXgodG90UmljZVBlckNoaXAsIDAuMjUpLFxuICApO1xuICBjb25zdCBtaW5GZWFzaWJsZUNoaXBzID0gTWF0aC5tYXgoXG4gICAgY2hpcE5hdGlvbi5tYXhDaGlwcyAqIDAuMjIsXG4gICAgTWF0aC5taW4ocmljZU5hdGlvbi5tYXhDaGlwcyAqIDAuNTUsIG1heEZlYXNpYmxlQ2hpcHMgKiAwLjcyKSxcbiAgKTtcbiAgY29uc3QgdHJhZGVkQ2hpcHMgPSBNYXRoLm1heChcbiAgICA0LFxuICAgIE1hdGgucm91bmQobWluRmVhc2libGVDaGlwcyArIChtYXhGZWFzaWJsZUNoaXBzIC0gbWluRmVhc2libGVDaGlwcykgKiB2b2xTY2FsZSksXG4gICk7XG4gIGNvbnN0IHRyYWRlZFJpY2UgPSBNYXRoLnJvdW5kKHRyYWRlZENoaXBzICogdG90UmljZVBlckNoaXApO1xuXG4gIGNvbnN0IGJ1aWxkT3V0Y29tZSA9IChcbiAgICBuYXRpb246IE5hdGlvbkNhcGFjaXR5LFxuICAgIGlzQ2hpcEV4cG9ydGVyOiBib29sZWFuLFxuICApOiBOYXRpb25UcmFkZU91dGNvbWUgPT4ge1xuICAgIGNvbnN0IGF1dGFya3kgPSB7XG4gICAgICBjaGlwczogTWF0aC5yb3VuZChuYXRpb24ubWF4Q2hpcHMgKiAwLjUpLFxuICAgICAgcmljZTogTWF0aC5yb3VuZChuYXRpb24ubWF4UmljZSAqIDAuNSksXG4gICAgfTtcbiAgICBjb25zdCBzcGVjaWFsaXplZCA9IGlzQ2hpcEV4cG9ydGVyXG4gICAgICA/IHsgY2hpcHM6IG5hdGlvbi5tYXhDaGlwcywgcmljZTogMCB9XG4gICAgICA6IHsgY2hpcHM6IDAsIHJpY2U6IG5hdGlvbi5tYXhSaWNlIH07XG5cbiAgICBjb25zdCBwb3N0VHJhZGUgPSBpc0NoaXBFeHBvcnRlclxuICAgICAgPyB7IGNoaXBzOiBuYXRpb24ubWF4Q2hpcHMgLSB0cmFkZWRDaGlwcywgcmljZTogdHJhZGVkUmljZSB9XG4gICAgICA6IHsgY2hpcHM6IHRyYWRlZENoaXBzLCByaWNlOiBuYXRpb24ubWF4UmljZSAtIHRyYWRlZFJpY2UgfTtcblxuICAgIGNvbnN0IGdhaW5DaGlwcyA9IHBvc3RUcmFkZS5jaGlwcyAtIGF1dGFya3kuY2hpcHM7XG4gICAgY29uc3QgZ2FpblJpY2UgPSBwb3N0VHJhZGUucmljZSAtIGF1dGFya3kucmljZTtcblxuICAgIC8vIENoZWNrIHN0cmljdGx5IGJleW9uZCBsaW5lYXIgUFBGOiAoY2hpcHMgLyBtYXhDaGlwcykgKyAocmljZSAvIG1heFJpY2UpID4gMS4wMDFcbiAgICBjb25zdCBwcGZSYXRpbyA9IHBvc3RUcmFkZS5jaGlwcyAvIG5hdGlvbi5tYXhDaGlwcyArIHBvc3RUcmFkZS5yaWNlIC8gbmF0aW9uLm1heFJpY2U7XG4gICAgY29uc3QgYmV5b25kUFBGID0gcHBmUmF0aW8gPiAxLjAwNTtcblxuICAgIC8vIFdlYWx0aCBjYWxjdWxhdGlvbiBpbmNvcnBvcmF0ZXMgTWFya2V0IFNhdHVyYXRpb24gbXVsdGlwbGllcnNcbiAgICBjb25zdCBiYXNlQ2hpcFZhbHVlID0gMTggKiBjaGlwc1ByaWNlTXVsdDtcbiAgICBjb25zdCBiYXNlUmljZVZhbHVlID0gNyAqIHJpY2VQcmljZU11bHQ7XG4gICAgY29uc3QgbmV0U3VycGx1c1ZhbHVlID0gTWF0aC5tYXgoXG4gICAgICAwLFxuICAgICAgTWF0aC5yb3VuZCgocHBmUmF0aW8gLSAxKSAqIChuYXRpb24ubWF4Q2hpcHMgKiBiYXNlQ2hpcFZhbHVlICsgbmF0aW9uLm1heFJpY2UgKiBiYXNlUmljZVZhbHVlKSAqIDAuNTUpLFxuICAgICk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgYXV0YXJreSxcbiAgICAgIHNwZWNpYWxpemVkLFxuICAgICAgcG9zdFRyYWRlLFxuICAgICAgZ2FpbkNoaXBzLFxuICAgICAgZ2FpblJpY2UsXG4gICAgICB3ZWFsdGhHYWluOiBuZXRTdXJwbHVzVmFsdWUsXG4gICAgICBleHBvcnRHb29kOiBpc0NoaXBFeHBvcnRlciA/ICdjaGlwcycgOiAncmljZScsXG4gICAgICBleHBvcnRRdHk6IGlzQ2hpcEV4cG9ydGVyID8gdHJhZGVkQ2hpcHMgOiB0cmFkZWRSaWNlLFxuICAgICAgaW1wb3J0R29vZDogaXNDaGlwRXhwb3J0ZXIgPyAncmljZScgOiAnY2hpcHMnLFxuICAgICAgaW1wb3J0UXR5OiBpc0NoaXBFeHBvcnRlciA/IHRyYWRlZFJpY2UgOiB0cmFkZWRDaGlwcyxcbiAgICAgIGJleW9uZFBQRixcbiAgICB9O1xuICB9O1xuXG4gIGNvbnN0IGNoaXBPdXRjb21lID0gYnVpbGRPdXRjb21lKGNoaXBOYXRpb24sIHRydWUpO1xuICBjb25zdCByaWNlT3V0Y29tZSA9IGJ1aWxkT3V0Y29tZShyaWNlTmF0aW9uLCBmYWxzZSk7XG5cbiAgY29uc3QgYXVyZWxpYU91dGNvbWUgPSBjaGlwRXhwb3J0ZXJJZCA9PT0gJ2F1cmVsaWEnID8gY2hpcE91dGNvbWUgOiByaWNlT3V0Y29tZTtcbiAgY29uc3QgYm9yZWFsaXNPdXRjb21lID0gY2hpcEV4cG9ydGVySWQgPT09ICdib3JlYWxpcycgPyBjaGlwT3V0Y29tZSA6IHJpY2VPdXRjb21lO1xuXG4gIC8vIFN0cmljdCBUZXJtcy1vZi1UcmFkZSBhY2NlcHRhbmNlIHRlc3RcbiAgaWYgKHRvdFJpY2VQZXJDaGlwIDw9IG1pblZhbGlkVG9UICsgMC4wMDEpIHtcbiAgICByZXR1cm4ge1xuICAgICAgYWNjZXB0ZWQ6IGZhbHNlLFxuICAgICAgcmVqZWN0aW5nTmF0aW9uOiBjaGlwRXhwb3J0ZXJJZCxcbiAgICAgIHJlYXNvbjogYCR7Y2hpcE5hdGlvbi5uYW1lfSByZWplY3RzISBSZWNlaXZpbmcgJHt0b3RSaWNlUGVyQ2hpcC50b0ZpeGVkKDIpfSBSaWNlL0NoaXAgaXMgbm90IGJldHRlciB0aGFuIGl0cyBkb21lc3RpYyBjb3N0IG9mICR7bWluVmFsaWRUb1QudG9GaXhlZCgxKX0gUmljZS9DaGlwLmAsXG4gICAgICB0b3RSaWNlUGVyQ2hpcCxcbiAgICAgIG1pblZhbGlkVG9ULFxuICAgICAgbWF4VmFsaWRUb1QsXG4gICAgICBhdXJlbGlhOiBhdXJlbGlhT3V0Y29tZSxcbiAgICAgIGJvcmVhbGlzOiBib3JlYWxpc091dGNvbWUsXG4gICAgICB0b3RhbFdlYWx0aEdhaW46IDAsXG4gICAgICBjaGlwc1ByaWNlTXVsdCxcbiAgICAgIHJpY2VQcmljZU11bHQsXG4gICAgfTtcbiAgfVxuXG4gIGlmICh0b3RSaWNlUGVyQ2hpcCA+PSBtYXhWYWxpZFRvVCAtIDAuMDAxKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGFjY2VwdGVkOiBmYWxzZSxcbiAgICAgIHJlamVjdGluZ05hdGlvbjogcmljZUV4cG9ydGVySWQsXG4gICAgICByZWFzb246IGAke3JpY2VOYXRpb24ubmFtZX0gcmVqZWN0cyEgUGF5aW5nICR7dG90UmljZVBlckNoaXAudG9GaXhlZCgyKX0gUmljZS9DaGlwIGlzIG5vIGJldHRlciB0aGFuIG1ha2luZyBjaGlwcyBkb21lc3RpY2FsbHkgZm9yICR7bWF4VmFsaWRUb1QudG9GaXhlZCgxKX0gUmljZS9DaGlwLmAsXG4gICAgICB0b3RSaWNlUGVyQ2hpcCxcbiAgICAgIG1pblZhbGlkVG9ULFxuICAgICAgbWF4VmFsaWRUb1QsXG4gICAgICBhdXJlbGlhOiBhdXJlbGlhT3V0Y29tZSxcbiAgICAgIGJvcmVhbGlzOiBib3JlYWxpc091dGNvbWUsXG4gICAgICB0b3RhbFdlYWx0aEdhaW46IDAsXG4gICAgICBjaGlwc1ByaWNlTXVsdCxcbiAgICAgIHJpY2VQcmljZU11bHQsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IHRvdGFsV2VhbHRoR2FpbiA9IGF1cmVsaWFPdXRjb21lLndlYWx0aEdhaW4gKyBib3JlYWxpc091dGNvbWUud2VhbHRoR2FpbjtcbiAgcmV0dXJuIHtcbiAgICBhY2NlcHRlZDogdHJ1ZSxcbiAgICByZWFzb246IGBEZWFsIHNlYWxlZCBhdCAxIENoaXAgPSAke3RvdFJpY2VQZXJDaGlwLnRvRml4ZWQoMil9IFJpY2UhIEJvdGggcG9ydHMgY29uc3VtZSBzdHJpY3RseSBiZXlvbmQgdGhlaXIgUFBGIWAsXG4gICAgdG90UmljZVBlckNoaXAsXG4gICAgbWluVmFsaWRUb1QsXG4gICAgbWF4VmFsaWRUb1QsXG4gICAgYXVyZWxpYTogYXVyZWxpYU91dGNvbWUsXG4gICAgYm9yZWFsaXM6IGJvcmVhbGlzT3V0Y29tZSxcbiAgICB0b3RhbFdlYWx0aEdhaW4sXG4gICAgY2hpcHNQcmljZU11bHQsXG4gICAgcmljZVByaWNlTXVsdCxcbiAgfTtcbn1cblxuLyoqXG4gKiBVcGRhdGVzIGdsb2JhbCBNYXJrZXQgU2F0dXJhdGlvbiBhZnRlciBhIGNvbXBsZXRlZCB0cmFkZSByb3VuZC5cbiAqIEZ1bGwgZXhwb3J0cyBwdXNoIHNhdHVyYXRpb24gc2hhcnBseSBvbiB0aGUgaGVhdmlseSBleHBvcnRlZCB2b2x1bWU7XG4gKiBjb25zZXJ2YXRpdmUvYmFsYW5jZWQgZXhwb3J0cyBrZWVwIGdsb2JhbCBtYXJrZXRzIGhlYWx0aHkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB1cGRhdGVNYXJrZXRTYXR1cmF0aW9uKFxuICBjdXJyZW50OiBNYXJrZXRTYXR1cmF0aW9uLFxuICB2b2x1bWU6IEV4cG9ydFZvbHVtZSxcbiAgcm91bmQ6IFJvdW5kQ29uZmlnLFxuKTogTWFya2V0U2F0dXJhdGlvbiB7XG4gIC8vIEF1cmVsaWEgaXMgdGhlIGxhcmdlciBwcm9kdWNlciwgc28gaXRzIHNwZWNpYWxpemVkIGV4cG9ydCBkcml2ZXMgaGVhdmllciBnbG9iYWwgc3VwcGx5IHByZXNzdXJlXG4gIGNvbnN0IHByaW1hcnlHb29kID0gcm91bmQuY29ycmVjdFNwZWMuYXVyZWxpYTtcbiAgY29uc3Qgc2Vjb25kYXJ5R29vZDogR29vZFR5cGUgPSBwcmltYXJ5R29vZCA9PT0gJ2NoaXBzJyA/ICdyaWNlJyA6ICdjaGlwcyc7XG5cbiAgY29uc3QgcHJpbWFyeURlbHRhID0gdm9sdW1lID09PSAnZnVsbCcgPyAzOCA6IHZvbHVtZSA9PT0gJ2JhbGFuY2VkJyA/IDE4IDogNjtcbiAgY29uc3Qgc2Vjb25kYXJ5RGVsdGEgPSB2b2x1bWUgPT09ICdmdWxsJyA/IDE2IDogdm9sdW1lID09PSAnYmFsYW5jZWQnID8gNCA6IC0xMDtcbiAgY29uc3QgbmF0dXJhbERlY2F5ID0gLTE0O1xuXG4gIGNvbnN0IG5leHQ6IE1hcmtldFNhdHVyYXRpb24gPSB7IC4uLmN1cnJlbnQgfTtcbiAgbmV4dFtwcmltYXJ5R29vZF0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGN1cnJlbnRbcHJpbWFyeUdvb2RdICsgcHJpbWFyeURlbHRhKSk7XG4gIG5leHRbc2Vjb25kYXJ5R29vZF0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGN1cnJlbnRbc2Vjb25kYXJ5R29vZF0gKyBzZWNvbmRhcnlEZWx0YSArIG5hdHVyYWxEZWNheSkpO1xuICByZXR1cm4gbmV4dDtcbn1cbiIsICJpbXBvcnQgeyBOYXRpb25DYXBhY2l0eSwgUG9pbnQyRCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQUEZDaGFydFJlbmRlclN0YXRlIHtcbiAgbmF0aW9uOiBOYXRpb25DYXBhY2l0eTtcbiAgYWNjZW50Q29sb3I6IHN0cmluZztcbiAgYXV0YXJreTogUG9pbnQyRDtcbiAgc3BlY2lhbGl6ZWQ/OiBQb2ludDJEO1xuICBwb3N0VHJhZGU/OiBQb2ludDJEO1xuICBwb3N0VHJhZGVBY2NlcHRlZD86IGJvb2xlYW47XG4gIHNob3dHYWluQmFkZ2U/OiBib29sZWFuO1xufVxuXG4vKipcbiAqIFJlbmRlcnMgYSBjcmlzcCwgcmVhZGFibGUgU1ZHIFByb2R1Y3Rpb24gUG9zc2liaWxpdGllcyBGcm9udGllciAoUFBGKSBjaGFydFxuICogc2hvd2luZyBsaW5lYXIgUFBGLCBmZWFzaWJsZSByZWdpb24sIEF1dGFya3kgcG9pbnQsIFNwZWNpYWxpemVkIHByb2R1Y3Rpb24gcG9pbnQsXG4gKiBhbmQgcG9zdC10cmFkZSBjb25zdW1wdGlvbiBwb2ludCBzdHJpY3RseSBiZXlvbmQgdGhlIFBQRiFcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlclBQRkNoYXJ0KHN2Z0VsOiBTVkdTVkdFbGVtZW50LCBzdGF0ZTogUFBGQ2hhcnRSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICBjb25zdCB7IG5hdGlvbiwgYWNjZW50Q29sb3IsIGF1dGFya3ksIHNwZWNpYWxpemVkLCBwb3N0VHJhZGUsIHBvc3RUcmFkZUFjY2VwdGVkIH0gPSBzdGF0ZTtcblxuICAvLyBDb29yZGluYXRlIHNwYWNlOiB2aWV3Qm94IDAgMCAxODAgMTQwXG4gIGNvbnN0IHBhZEwgPSAzMjtcbiAgY29uc3QgcGFkUiA9IDE0O1xuICBjb25zdCBwYWRUID0gMTY7XG4gIGNvbnN0IHBhZEIgPSAyNjtcbiAgY29uc3QgcGxvdFcgPSAxODAgLSBwYWRMIC0gcGFkUjtcbiAgY29uc3QgcGxvdEggPSAxNDAgLSBwYWRUIC0gcGFkQjtcblxuICAvLyBHaXZlIDIyJSBoZWFkcm9vbSBiZXlvbmQgbWF4Q2hpcHMgJiBtYXhSaWNlIHNvIHBvc3QtdHJhZGUgcG9pbnRzIGJleW9uZCB0aGUgUFBGIGZpdCBjb21mb3J0YWJseSFcbiAgY29uc3QgYXhpc01heFggPSBNYXRoLm1heChuYXRpb24ubWF4Q2hpcHMgKiAxLjI0LCBwb3N0VHJhZGUgPyBwb3N0VHJhZGUuY2hpcHMgKiAxLjEyIDogMSk7XG4gIGNvbnN0IGF4aXNNYXhZID0gTWF0aC5tYXgobmF0aW9uLm1heFJpY2UgKiAxLjI0LCBwb3N0VHJhZGUgPyBwb3N0VHJhZGUucmljZSAqIDEuMTIgOiAxKTtcblxuICBjb25zdCB0b1ggPSAoY2hpcHM6IG51bWJlcikgPT4gcGFkTCArIChjaGlwcyAvIGF4aXNNYXhYKSAqIHBsb3RXO1xuICBjb25zdCB0b1kgPSAocmljZTogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggLSAocmljZSAvIGF4aXNNYXhZKSAqIHBsb3RIO1xuXG4gIGNvbnN0IHgwID0gcGFkTDtcbiAgY29uc3QgeTAgPSBwYWRUICsgcGxvdEg7XG4gIGNvbnN0IHhNYXggPSB0b1gobmF0aW9uLm1heENoaXBzKTtcbiAgY29uc3QgeU1heCA9IHRvWShuYXRpb24ubWF4UmljZSk7XG5cbiAgY29uc3QgYXV0WCA9IHRvWChhdXRhcmt5LmNoaXBzKTtcbiAgY29uc3QgYXV0WSA9IHRvWShhdXRhcmt5LnJpY2UpO1xuXG4gIGxldCBleHRyYU1hcmt1cCA9ICcnO1xuXG4gIC8vIFNwZWNpYWxpemVkIHByb2R1Y3Rpb24gZG90XG4gIGlmIChzcGVjaWFsaXplZCkge1xuICAgIGNvbnN0IHNwWCA9IHRvWChzcGVjaWFsaXplZC5jaGlwcyk7XG4gICAgY29uc3Qgc3BZID0gdG9ZKHNwZWNpYWxpemVkLnJpY2UpO1xuICAgIGV4dHJhTWFya3VwICs9IGBcbiAgICAgIDxsaW5lIHgxPVwiJHthdXRYLnRvRml4ZWQoMSl9XCIgeTE9XCIke2F1dFkudG9GaXhlZCgxKX1cIiB4Mj1cIiR7c3BYLnRvRml4ZWQoMSl9XCIgeTI9XCIke3NwWS50b0ZpeGVkKDEpfVwiXG4gICAgICAgICAgICBzdHJva2U9XCIke2FjY2VudENvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjEuM1wiIHN0cm9rZS1kYXNoYXJyYXk9XCIzIDJcIiBvcGFjaXR5PVwiMC42NVwiLz5cbiAgICAgIDxjaXJjbGUgY3g9XCIke3NwWC50b0ZpeGVkKDEpfVwiIGN5PVwiJHtzcFkudG9GaXhlZCgxKX1cIiByPVwiNC41XCIgZmlsbD1cIiR7YWNjZW50Q29sb3J9XCIgc3Ryb2tlPVwiIzA3MTQyMlwiIHN0cm9rZS13aWR0aD1cIjEuNFwiLz5cbiAgICAgIDx0ZXh0IHg9XCIkeyhzcFggKyAoc3BlY2lhbGl6ZWQuY2hpcHMgPiAwID8gLTE2IDogNikpLnRvRml4ZWQoMSl9XCIgeT1cIiR7KHNwWSArIChzcGVjaWFsaXplZC5jaGlwcyA+IDAgPyAtNyA6IDQpKS50b0ZpeGVkKDEpfVwiXG4gICAgICAgICAgICBmaWxsPVwiJHthY2NlbnRDb2xvcn1cIiBmb250LWZhbWlseT1cIlNwYWNlTW9ub1wiIGZvbnQtc2l6ZT1cIjguNVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+UFJPRDwvdGV4dD5cbiAgICBgO1xuICB9XG5cbiAgLy8gUG9zdC10cmFkZSBjb25zdW1wdGlvbiBwb2ludCAoYmV5b25kIFBQRiB3aGVuIGFjY2VwdGVkISlcbiAgaWYgKHBvc3RUcmFkZSkge1xuICAgIGNvbnN0IHB0WCA9IHRvWChwb3N0VHJhZGUuY2hpcHMpO1xuICAgIGNvbnN0IHB0WSA9IHRvWShwb3N0VHJhZGUucmljZSk7XG4gICAgY29uc3QgcHRDb2xvciA9IHBvc3RUcmFkZUFjY2VwdGVkID8gJyMzNGQzOTknIDogJyNmNDViNjknO1xuXG4gICAgZXh0cmFNYXJrdXAgKz0gYFxuICAgICAgPGxpbmUgeDE9XCIke2F1dFgudG9GaXhlZCgxKX1cIiB5MT1cIiR7YXV0WS50b0ZpeGVkKDEpfVwiIHgyPVwiJHtwdFgudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cHRZLnRvRml4ZWQoMSl9XCJcbiAgICAgICAgICAgIHN0cm9rZT1cIiR7cHRDb2xvcn1cIiBzdHJva2Utd2lkdGg9XCIxLjhcIiBzdHJva2UtZGFzaGFycmF5PVwiMi41IDJcIi8+XG4gICAgICA8Y2lyY2xlIGN4PVwiJHtwdFgudG9GaXhlZCgxKX1cIiBjeT1cIiR7cHRZLnRvRml4ZWQoMSl9XCIgcj1cIjhcIiBmaWxsPVwiJHtwdENvbG9yfVwiIG9wYWNpdHk9XCIwLjIyXCIvPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7cHRYLnRvRml4ZWQoMSl9XCIgY3k9XCIke3B0WS50b0ZpeGVkKDEpfVwiIHI9XCI0LjhcIiBmaWxsPVwiJHtwdENvbG9yfVwiIHN0cm9rZT1cIiNmZmZmZmZcIiBzdHJva2Utd2lkdGg9XCIxLjRcIi8+XG4gICAgICA8dGV4dCB4PVwiJHtNYXRoLm1pbigxNjgsIHB0WCArIDYpLnRvRml4ZWQoMSl9XCIgeT1cIiR7TWF0aC5tYXgoMTIsIHB0WSAtIDUpLnRvRml4ZWQoMSl9XCJcbiAgICAgICAgICAgIGZpbGw9XCIke3B0Q29sb3J9XCIgZm9udC1mYW1pbHk9XCJTcGFjZU1vbm9cIiBmb250LXNpemU9XCI4LjVcIiBmb250LXdlaWdodD1cIjcwMFwiPiR7cG9zdFRyYWRlQWNjZXB0ZWQgPyAnVFJBREUrJyA6ICdMT1NTJ308L3RleHQ+XG4gICAgYDtcbiAgfVxuXG4gIHN2Z0VsLmlubmVySFRNTCA9IGBcbiAgICA8IS0tIEdyaWRsaW5lcyAtLT5cbiAgICA8bGluZSB4MT1cIiR7eDB9XCIgeTE9XCIke3lNYXgudG9GaXhlZCgxKX1cIiB4Mj1cIiR7KHBhZEwgKyBwbG90VykudG9GaXhlZCgxKX1cIiB5Mj1cIiR7eU1heC50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cInJnYmEoMTUyLDE4NCwyMDgsMC4xNClcIiBzdHJva2Utd2lkdGg9XCIxXCIvPlxuICAgIDxsaW5lIHgxPVwiJHt4TWF4LnRvRml4ZWQoMSl9XCIgeTE9XCIke3BhZFR9XCIgeDI9XCIke3hNYXgudG9GaXhlZCgxKX1cIiB5Mj1cIiR7eTB9XCIgc3Ryb2tlPVwicmdiYSgxNTIsMTg0LDIwOCwwLjE0KVwiIHN0cm9rZS13aWR0aD1cIjFcIi8+XG5cbiAgICA8IS0tIEZlYXNpYmxlIFBQRiBSZWdpb24gLS0+XG4gICAgPHBvbHlnb24gcG9pbnRzPVwiJHt4MH0sJHt5MH0gJHt4MH0sJHt5TWF4LnRvRml4ZWQoMSl9ICR7eE1heC50b0ZpeGVkKDEpfSwke3kwfVwiXG4gICAgICAgICAgICAgZmlsbD1cIiR7YWNjZW50Q29sb3J9XCIgZmlsbC1vcGFjaXR5PVwiMC4xNFwiLz5cblxuICAgIDwhLS0gQXhlcyAtLT5cbiAgICA8bGluZSB4MT1cIiR7eDB9XCIgeTE9XCIke3BhZFQgLSA0fVwiIHgyPVwiJHt4MH1cIiB5Mj1cIiR7eTB9XCIgc3Ryb2tlPVwiIzk4YjhkMFwiIHN0cm9rZS13aWR0aD1cIjEuNFwiLz5cbiAgICA8bGluZSB4MT1cIiR7eDB9XCIgeTE9XCIke3kwfVwiIHgyPVwiJHtwYWRMICsgcGxvdFcgKyA0fVwiIHkyPVwiJHt5MH1cIiBzdHJva2U9XCIjOThiOGQwXCIgc3Ryb2tlLXdpZHRoPVwiMS40XCIvPlxuXG4gICAgPCEtLSBMaW5lYXIgUFBGIEZyb250aWVyIC0tPlxuICAgIDxsaW5lIHgxPVwiJHt4MH1cIiB5MT1cIiR7eU1heC50b0ZpeGVkKDEpfVwiIHgyPVwiJHt4TWF4LnRvRml4ZWQoMSl9XCIgeTI9XCIke3kwfVwiXG4gICAgICAgICAgc3Ryb2tlPVwiJHthY2NlbnRDb2xvcn1cIiBzdHJva2Utd2lkdGg9XCIyLjRcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPlxuXG4gICAgPCEtLSBBeGlzIEludGVyY2VwdCBMYWJlbHMgLS0+XG4gICAgPHRleHQgeD1cIiR7eDAgLSA0fVwiIHk9XCIkeyh5TWF4ICsgMykudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiIGZpbGw9XCIjZjViOTQyXCIgZm9udC1mYW1pbHk9XCJTcGFjZU1vbm9cIiBmb250LXNpemU9XCI5XCI+JHtuYXRpb24ubWF4UmljZX08L3RleHQ+XG4gICAgPHRleHQgeD1cIiR7eE1heC50b0ZpeGVkKDEpfVwiIHk9XCIke3kwICsgMTF9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiIzM4YmRmOFwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vXCIgZm9udC1zaXplPVwiOVwiPiR7bmF0aW9uLm1heENoaXBzfTwvdGV4dD5cblxuICAgIDwhLS0gQXhpcyBUaXRsZXMgLS0+XG4gICAgPHRleHQgeD1cIjRcIiB5PVwiJHtwYWRUICsgMn1cIiBmaWxsPVwiI2Y1Yjk0MlwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2hcIiBmb250LXNpemU9XCI5XCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5SSUNFPC90ZXh0PlxuICAgIDx0ZXh0IHg9XCIke3BhZEwgKyBwbG90VyArIDJ9XCIgeT1cIiR7eTAgKyAyMX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiIGZpbGw9XCIjMzhiZGY4XCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaFwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LXdlaWdodD1cIjcwMFwiPk1JQ1JPQ0hJUFM8L3RleHQ+XG5cbiAgICA8IS0tIEF1dGFya3kgTWlkcG9pbnQgLS0+XG4gICAgPGNpcmNsZSBjeD1cIiR7YXV0WC50b0ZpeGVkKDEpfVwiIGN5PVwiJHthdXRZLnRvRml4ZWQoMSl9XCIgcj1cIjMuNlwiIGZpbGw9XCIjOThiOGQwXCIgc3Ryb2tlPVwiIzA3MTQyMlwiIHN0cm9rZS13aWR0aD1cIjEuMlwiLz5cbiAgICA8dGV4dCB4PVwiJHsoYXV0WCArIDUpLnRvRml4ZWQoMSl9XCIgeT1cIiR7KGF1dFkgKyAxMCkudG9GaXhlZCgxKX1cIiBmaWxsPVwiIzk4YjhkMFwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vXCIgZm9udC1zaXplPVwiOFwiPkFVVDwvdGV4dD5cblxuICAgICR7ZXh0cmFNYXJrdXB9XG4gIGA7XG59XG4iLCAiaW1wb3J0IHtcbiAgZXZhbHVhdGVUcmFkZSxcbiAgZ2V0U2F0dXJhdGlvbk11bHRpcGxpZXIsXG4gIFJPVU5EUyxcbiAgdXBkYXRlTWFya2V0U2F0dXJhdGlvbixcbiAgdmFsaWRhdGVTcGVjaWFsaXphdGlvbixcbn0gZnJvbSAnLi4vZWNvbm9taWNzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IEhhcmJvclNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL0hhcmJvclNjZW5lJztcbmltcG9ydCB7XG4gIEV4cG9ydFZvbHVtZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEdvb2RUeXBlLFxuICBNYXJrZXRTYXR1cmF0aW9uLFxuICBOYXRpb25JZCxcbiAgVHJhZGVFdmFsdWF0aW9uLFxuICBUcmFkZVBoYXNlLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyByZW5kZXJQUEZDaGFydCB9IGZyb20gJy4vUFBGQ2hhcnQnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBnZXRTY2VuZTogKCkgPT4gSGFyYm9yU2NlbmUgfCBudWxsO1xuXG4gIHByaXZhdGUgc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90O1xuICBwcml2YXRlIHJvdW5kRmlyc3RUcnkgPSB0cnVlO1xuICBwcml2YXRlIGxhc3RFdmFsdWF0aW9uOiBUcmFkZUV2YWx1YXRpb24gfCBudWxsID0gbnVsbDtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgbGVkZ2VyRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWRnZXItZG9jaycpITtcbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBodWRSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm91bmQnKSE7XG4gIHByaXZhdGUgaHVkUm91bmROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb3VuZC1uYW1lJykhO1xuICBwcml2YXRlIGh1ZFdlYWx0aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2VhbHRoJykhO1xuICBwcml2YXRlIHN0ZXAxQ2hpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLTEtY2hpcCcpITtcbiAgcHJpdmF0ZSBzdGVwMkNoaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC0yLWNoaXAnKSE7XG4gIHByaXZhdGUgc3RlcDNDaGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAtMy1jaGlwJykhO1xuXG4gIHByaXZhdGUgc2F0Q2hpcHNCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2F0LWNoaXBzLWJhcicpITtcbiAgcHJpdmF0ZSBzYXRSaWNlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhdC1yaWNlLWJhcicpITtcbiAgcHJpdmF0ZSBzYXRDaGlwc011bHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2F0LWNoaXBzLW11bHQnKSE7XG4gIHByaXZhdGUgc2F0UmljZU11bHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2F0LXJpY2UtbXVsdCcpITtcblxuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGFjdGlvbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhY3Rpb24tYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwcGZBdXJlbGlhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BwZi1hdXJlbGlhJykgYXMgdW5rbm93biBhcyBTVkdTVkdFbGVtZW50O1xuICBwcml2YXRlIHBwZkJvcmVhbGlzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BwZi1ib3JlYWxpcycpIGFzIHVua25vd24gYXMgU1ZHU1ZHRWxlbWVudDtcblxuICBwcml2YXRlIGF1ck1heENoaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ci1tYXgtY2hpcHMnKSE7XG4gIHByaXZhdGUgYXVyTWF4UmljZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdXItbWF4LXJpY2UnKSE7XG4gIHByaXZhdGUgYm9yTWF4Q2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9yLW1heC1jaGlwcycpITtcbiAgcHJpdmF0ZSBib3JNYXhSaWNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvci1tYXgtcmljZScpITtcblxuICBwcml2YXRlIGF1ck9jQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ci1vYy1jaG9pY2VzJykhO1xuICBwcml2YXRlIGJvck9jQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvci1vYy1jaG9pY2VzJykhO1xuICBwcml2YXRlIGF1clNwZWNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXVyLXNwZWMtY2hvaWNlcycpITtcbiAgcHJpdmF0ZSBib3JTcGVjQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvci1zcGVjLWNob2ljZXMnKSE7XG4gIHByaXZhdGUgYXVyR2FpblJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXVyLWdhaW4tcmVhZG91dCcpITtcbiAgcHJpdmF0ZSBib3JHYWluUmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3ItZ2Fpbi1yZWFkb3V0JykhO1xuXG4gIHByaXZhdGUgc2NhbGVTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NhbGUtc3RhdHVzJykhO1xuICBwcml2YXRlIHNjYWxlQmVhbUdyb3VwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxlLWJlYW0tZ3JvdXAnKSE7XG4gIHByaXZhdGUgc2NhbGVCZWFtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxlLWJlYW0nKSE7XG4gIHByaXZhdGUgc2NhbGVSaWNlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NhbGUtcmljZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSB0b3RSZWFkb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdC1yZWFkb3V0JykhO1xuICBwcml2YXRlIHRvdFNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3Qtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB0aWNrTWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpY2stbWluJykhO1xuICBwcml2YXRlIHRpY2tNYXggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGljay1tYXgnKSE7XG4gIHByaXZhdGUgdm9sU2VsZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndm9sLXNlbGVjdG9yJykhO1xuXG4gIHByaXZhdGUgc3VtbWFyeVJhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1yYW5rJykhO1xuICBwcml2YXRlIHN1bW1hcnlNZXNzYWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbWVzc2FnZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5V2VhbHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktd2VhbHRoJykhO1xuICBwcml2YXRlIHN1bW1hcnlBY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHN1bW1hcnlDaGlwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWNoaXBzJykhO1xuICBwcml2YXRlIHN1bW1hcnlSaWNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcmljZScpITtcblxuICBjb25zdHJ1Y3Rvcihzb3VuZDogU291bmRDb250cm9sbGVyLCBnZXRTY2VuZTogKCkgPT4gSGFyYm9yU2NlbmUgfCBudWxsKSB7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIHRoaXMuZ2V0U2NlbmUgPSBnZXRTY2VuZTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCByMCA9IFJPVU5EU1swXTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgcGhhc2U6ICdzcGVjaWFsaXplJyxcbiAgICAgIHJvdW5kSW5kZXg6IDAsXG4gICAgICB0b3RhbFJvdW5kczogUk9VTkRTLmxlbmd0aCxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICB3ZWFsdGg6IDAsXG4gICAgICBmaXJzdFRyeVNvbHZlczogMCxcbiAgICAgIHRvdGFsQm9udXNDaGlwczogMCxcbiAgICAgIHRvdGFsQm9udXNSaWNlOiAwLFxuICAgICAgc2F0dXJhdGlvbjogeyBjaGlwczogMTAsIHJpY2U6IDEwIH0sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgc2VsZWN0ZWRPQzogeyBhdXJlbGlhOiBudWxsLCBib3JlYWxpczogbnVsbCB9LFxuICAgICAgICBzZWxlY3RlZFNwZWM6IHsgYXVyZWxpYTogbnVsbCwgYm9yZWFsaXM6IG51bGwgfSxcbiAgICAgICAgdG90UmF0aW86IHIwLnNsaWRlckluaXRpYWwsXG4gICAgICAgIHZvbHVtZTogJ2JhbGFuY2VkJyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHRoaXMuc3RhdGU7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKCkpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucmVzdGFydEdhbWUoKSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gU3BlY2lhbGl6YXRpb24gYnV0dG9uc1xuICAgIGNvbnN0IGhhbmRsZVNwZWNDbGljayA9IChlOiBFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgIT09ICdzcGVjaWFsaXplJykgcmV0dXJuO1xuICAgICAgY29uc3QgYnRuID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0KCdidXR0b25bZGF0YS1uYXRpb25dJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKCFidG4pIHJldHVybjtcbiAgICAgIGNvbnN0IG5hdGlvbiA9IGJ0bi5kYXRhc2V0Lm5hdGlvbiBhcyBOYXRpb25JZDtcbiAgICAgIGNvbnN0IGdvb2QgPSBidG4uZGF0YXNldC5nb29kIGFzIEdvb2RUeXBlO1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRTcGVjW25hdGlvbl0gPSBnb29kO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5yZW5kZXJTcGVjQnV0dG9ucygpO1xuICAgIH07XG4gICAgdGhpcy5hdXJTcGVjQ29udGFpbmVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgaGFuZGxlU3BlY0NsaWNrKTtcbiAgICB0aGlzLmJvclNwZWNDb250YWluZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBoYW5kbGVTcGVjQ2xpY2spO1xuXG4gICAgLy8gVGVybXMtb2YtVHJhZGUgc2xpZGVyXG4gICAgdGhpcy50b3RTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSAhPT0gJ25lZ290aWF0ZScpIHJldHVybjtcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLnRvdFJhdGlvID0gcGFyc2VGbG9hdCh0aGlzLnRvdFNsaWRlci52YWx1ZSk7XG4gICAgICB0aGlzLnJlbmRlclRyYWRlUHJldmlldygpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2FyZ28gVm9sdW1lIHNlbGVjdG9yXG4gICAgdGhpcy52b2xTZWxlY3Rvci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSAhPT0gJ25lZ290aWF0ZScpIHJldHVybjtcbiAgICAgIGNvbnN0IGJ0biA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdCgnYnV0dG9uW2RhdGEtdm9sXScpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmICghYnRuKSByZXR1cm47XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci52b2x1bWUgPSBidG4uZGF0YXNldC52b2wgYXMgRXhwb3J0Vm9sdW1lO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5yZW5kZXJWb2x1bWVCdXR0b25zKCk7XG4gICAgICB0aGlzLnJlbmRlclRyYWRlUHJldmlldygpO1xuICAgIH0pO1xuXG4gICAgLy8gUHJpbWFyeSBhY3Rpb24gYnV0dG9uIChMb2NrIFNwZWNpYWxpemF0aW9uIC8gUHJvcG9zZSBEZWFsIC8gTmV4dCBSb3VuZClcbiAgICB0aGlzLmFjdGlvbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUFjdGlvbigpKTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0OiBFbnRlciB0byB0cmlnZ2VyIHByaW1hcnkgYWN0aW9uXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5hY3Rpb25CdG4uZGlzYWJsZWQpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb24oKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIHRoaXMucmVzdGFydEdhbWUoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5zb3VuZC5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYOiBPRkYnIDogJ1NGWDogT04nO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5sZWRnZXJEb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5nZXRTY2VuZSgpPy5zZXRUaXRsZU1vZGUoZmFsc2UpO1xuICAgIHRoaXMubG9hZFJvdW5kKDApO1xuICB9XG5cbiAgcHVibGljIHJlc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRSb3VuZChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgcm91bmQgPSBST1VORFNbaW5kZXhdO1xuICAgIHRoaXMuc3RhdGUucm91bmRJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSAnc3BlY2lhbGl6ZSc7XG4gICAgdGhpcy5yb3VuZEZpcnN0VHJ5ID0gdHJ1ZTtcbiAgICB0aGlzLmxhc3RFdmFsdWF0aW9uID0gbnVsbDtcblxuICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkT0MgPSB7IGF1cmVsaWE6IG51bGwsIGJvcmVhbGlzOiBudWxsIH07XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRTcGVjID0geyBhdXJlbGlhOiBudWxsLCBib3JlYWxpczogbnVsbCB9O1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnRvdFJhdGlvID0gcm91bmQuc2xpZGVySW5pdGlhbDtcblxuICAgIHRoaXMuaHVkUm91bmQudGV4dENvbnRlbnQgPSBgUiR7cm91bmQuaWR9LyR7Uk9VTkRTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkUm91bmROYW1lLnRleHRDb250ZW50ID0gcm91bmQubmFtZTtcbiAgICB0aGlzLmF1ck1heENoaXBzLnRleHRDb250ZW50ID0gU3RyaW5nKHJvdW5kLmF1cmVsaWEubWF4Q2hpcHMpO1xuICAgIHRoaXMuYXVyTWF4UmljZS50ZXh0Q29udGVudCA9IFN0cmluZyhyb3VuZC5hdXJlbGlhLm1heFJpY2UpO1xuICAgIHRoaXMuYm9yTWF4Q2hpcHMudGV4dENvbnRlbnQgPSBTdHJpbmcocm91bmQuYm9yZWFsaXMubWF4Q2hpcHMpO1xuICAgIHRoaXMuYm9yTWF4UmljZS50ZXh0Q29udGVudCA9IFN0cmluZyhyb3VuZC5ib3JlYWxpcy5tYXhSaWNlKTtcblxuICAgIC8vIFBvcHVsYXRlIE9DIG11bHRpcGxlIGNob2ljZSBidXR0b25zXG4gICAgdGhpcy5idWlsZE9jQ2hvaWNlcygnYXVyZWxpYScsIHRoaXMuYXVyT2NDb250YWluZXIsIHJvdW5kLmF1cmVsaWEub2NDaG9pY2VzKTtcbiAgICB0aGlzLmJ1aWxkT2NDaG9pY2VzKCdib3JlYWxpcycsIHRoaXMuYm9yT2NDb250YWluZXIsIHJvdW5kLmJvcmVhbGlzLm9jQ2hvaWNlcyk7XG5cbiAgICAvLyBDb25maWd1cmUgc2xpZGVyIHJhbmdlXG4gICAgdGhpcy50b3RTbGlkZXIubWluID0gU3RyaW5nKHJvdW5kLnNsaWRlck1pbik7XG4gICAgdGhpcy50b3RTbGlkZXIubWF4ID0gU3RyaW5nKHJvdW5kLnNsaWRlck1heCk7XG4gICAgdGhpcy50b3RTbGlkZXIuc3RlcCA9IFN0cmluZyhyb3VuZC5zbGlkZXJTdGVwKTtcbiAgICB0aGlzLnRvdFNsaWRlci52YWx1ZSA9IFN0cmluZyhyb3VuZC5zbGlkZXJJbml0aWFsKTtcbiAgICB0aGlzLnRpY2tNaW4udGV4dENvbnRlbnQgPSByb3VuZC5zbGlkZXJNaW4udG9GaXhlZCgxKTtcbiAgICB0aGlzLnRpY2tNYXgudGV4dENvbnRlbnQgPSByb3VuZC5zbGlkZXJNYXgudG9GaXhlZCgxKTtcblxuICAgIHRoaXMuc2V0UGhhc2VVSSgnc3BlY2lhbGl6ZScpO1xuICAgIHRoaXMuc2hvd0ZlZWRiYWNrKHJvdW5kLmJyaWVmaW5nLCAnaW5mbycpO1xuICAgIHRoaXMucmVuZGVySGVhZGVyU3RhdHMoKTtcbiAgICB0aGlzLnJlbmRlclNwZWNCdXR0b25zKCk7XG4gICAgdGhpcy5yZW5kZXJWb2x1bWVCdXR0b25zKCk7XG4gICAgdGhpcy5yZW5kZXJCYXNlbGluZVBQRnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRPY0Nob2ljZXMobmF0aW9uOiBOYXRpb25JZCwgY29udGFpbmVyOiBIVE1MRWxlbWVudCwgY2hvaWNlczogbnVtYmVyW10pOiB2b2lkIHtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCB2YWwgb2YgY2hvaWNlcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGAke3ZhbC50b0ZpeGVkKDEpfVJgO1xuICAgICAgYnRuLmRhdGFzZXQudmFsID0gU3RyaW5nKHZhbCk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnBoYXNlICE9PSAnc3BlY2lhbGl6ZScpIHJldHVybjtcbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRPQ1tuYXRpb25dID0gdmFsO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIEFycmF5LmZyb20oY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpKS5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAgICAgYi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIGIgPT09IGJ0bik7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNwZWNCdXR0b25zKCk6IHZvaWQge1xuICAgIGNvbnN0IHVwZGF0ZUdyb3VwID0gKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIG5hdGlvbjogTmF0aW9uSWQpID0+IHtcbiAgICAgIGNvbnN0IGNob3NlbiA9IHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkU3BlY1tuYXRpb25dO1xuICAgICAgY29uc3QgbG9ja2VkID0gdGhpcy5zdGF0ZS5waGFzZSAhPT0gJ3NwZWNpYWxpemUnO1xuICAgICAgQXJyYXkuZnJvbShjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uJykpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBjb25zdCBnb29kID0gYnRuLmRhdGFzZXQuZ29vZCBhcyBHb29kVHlwZTtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gbG9ja2VkO1xuICAgICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBjaG9zZW4gPT09IGdvb2QpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnY2hpcHMtc2VsJywgY2hvc2VuID09PSBnb29kICYmIGdvb2QgPT09ICdjaGlwcycpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgncmljZS1zZWwnLCBjaG9zZW4gPT09IGdvb2QgJiYgZ29vZCA9PT0gJ3JpY2UnKTtcbiAgICAgIH0pO1xuICAgIH07XG4gICAgdXBkYXRlR3JvdXAodGhpcy5hdXJTcGVjQ29udGFpbmVyLCAnYXVyZWxpYScpO1xuICAgIHVwZGF0ZUdyb3VwKHRoaXMuYm9yU3BlY0NvbnRhaW5lciwgJ2JvcmVhbGlzJyk7XG5cbiAgICBjb25zdCBvY0xvY2tlZCA9IHRoaXMuc3RhdGUucGhhc2UgIT09ICdzcGVjaWFsaXplJztcbiAgICBbdGhpcy5hdXJPY0NvbnRhaW5lciwgdGhpcy5ib3JPY0NvbnRhaW5lcl0uZm9yRWFjaCgoYykgPT4ge1xuICAgICAgQXJyYXkuZnJvbShjLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpKS5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAgIChiIGFzIEhUTUxCdXR0b25FbGVtZW50KS5kaXNhYmxlZCA9IG9jTG9ja2VkO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZvbHVtZUJ1dHRvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgZW5hYmxlZCA9IHRoaXMuc3RhdGUucGhhc2UgPT09ICduZWdvdGlhdGUnO1xuICAgIEFycmF5LmZyb20odGhpcy52b2xTZWxlY3Rvci5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKSkuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBiID0gYnRuIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgICAgYi5kaXNhYmxlZCA9ICFlbmFibGVkO1xuICAgICAgYi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIGIuZGF0YXNldC52b2wgPT09IHRoaXMuc3RhdGUucGxheWVyLnZvbHVtZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckhlYWRlclN0YXRzKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkV2VhbHRoLnRleHRDb250ZW50ID0gYCQke3RoaXMuc3RhdGUud2VhbHRoLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gdGhpcy5zdGF0ZS53ZWFsdGg7XG5cbiAgICBjb25zdCB1cGRhdGVTYXQgPSAobGV2ZWw6IG51bWJlciwgYmFyOiBIVE1MRWxlbWVudCwgbXVsdEVsOiBIVE1MRWxlbWVudCkgPT4ge1xuICAgICAgY29uc3QgbXVsdCA9IGdldFNhdHVyYXRpb25NdWx0aXBsaWVyKGxldmVsKTtcbiAgICAgIGJhci5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDYsIGxldmVsKX0lYDtcbiAgICAgIGJhci5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgbGV2ZWwgPj0gNTUpO1xuICAgICAgbXVsdEVsLnRleHRDb250ZW50ID0gYCR7bXVsdC50b0ZpeGVkKDIpfXhgO1xuICAgICAgbXVsdEVsLmNsYXNzTGlzdC50b2dnbGUoJ3NhdHVyYXRlZCcsIG11bHQgPCAxLjApO1xuICAgIH07XG4gICAgdXBkYXRlU2F0KHRoaXMuc3RhdGUuc2F0dXJhdGlvbi5jaGlwcywgdGhpcy5zYXRDaGlwc0JhciwgdGhpcy5zYXRDaGlwc011bHQpO1xuICAgIHVwZGF0ZVNhdCh0aGlzLnN0YXRlLnNhdHVyYXRpb24ucmljZSwgdGhpcy5zYXRSaWNlQmFyLCB0aGlzLnNhdFJpY2VNdWx0KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0UGhhc2VVSShwaGFzZTogVHJhZGVQaGFzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSBwaGFzZTtcblxuICAgIHRoaXMuc3RlcDFDaGlwLmNsYXNzTmFtZSA9IGBzdGVwLWNoaXAgJHtwaGFzZSA9PT0gJ3NwZWNpYWxpemUnID8gJ2FjdGl2ZScgOiAnZG9uZSd9YDtcbiAgICB0aGlzLnN0ZXAyQ2hpcC5jbGFzc05hbWUgPSBgc3RlcC1jaGlwICR7cGhhc2UgPT09ICduZWdvdGlhdGUnID8gJ2FjdGl2ZScgOiBwaGFzZSA9PT0gJ3NhaWxpbmcnIHx8IHBoYXNlID09PSAncmVzdWx0cycgPyAnZG9uZScgOiAnJ31gO1xuICAgIHRoaXMuc3RlcDNDaGlwLmNsYXNzTmFtZSA9IGBzdGVwLWNoaXAgJHtwaGFzZSA9PT0gJ3NhaWxpbmcnIHx8IHBoYXNlID09PSAncmVzdWx0cycgPyAnYWN0aXZlJyA6ICcnfWA7XG5cbiAgICB0aGlzLnRvdFNsaWRlci5kaXNhYmxlZCA9IHBoYXNlICE9PSAnbmVnb3RpYXRlJztcbiAgICB0aGlzLnJlbmRlclNwZWNCdXR0b25zKCk7XG4gICAgdGhpcy5yZW5kZXJWb2x1bWVCdXR0b25zKCk7XG5cbiAgICBpZiAocGhhc2UgPT09ICdzcGVjaWFsaXplJykge1xuICAgICAgdGhpcy5zY2FsZVN0YXR1cy50ZXh0Q29udGVudCA9ICdTVEVQIDEnO1xuICAgICAgdGhpcy5hY3Rpb25CdG4udGV4dENvbnRlbnQgPSAnTG9jayBTcGVjaWFsaXphdGlvbic7XG4gICAgICB0aGlzLmFjdGlvbkJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2FsZUJlYW1Hcm91cC5zZXRBdHRyaWJ1dGUoJ3RyYW5zZm9ybScsICdyb3RhdGUoMCAxMzAgMjIpJyk7XG4gICAgICB0aGlzLnNjYWxlQmVhbS5zZXRBdHRyaWJ1dGUoJ2ZpbGwnLCAnIzk4YjhkMCcpO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICduZWdvdGlhdGUnKSB7XG4gICAgICB0aGlzLnNjYWxlU3RhdHVzLnRleHRDb250ZW50ID0gJ05FR09USUFURSc7XG4gICAgICB0aGlzLmFjdGlvbkJ0bi50ZXh0Q29udGVudCA9ICdQcm9wb3NlIFRyYWRlIERlYWwnO1xuICAgICAgdGhpcy5hY3Rpb25CdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVuZGVyVHJhZGVQcmV2aWV3KCk7XG4gICAgfSBlbHNlIGlmIChwaGFzZSA9PT0gJ3NhaWxpbmcnKSB7XG4gICAgICB0aGlzLnNjYWxlU3RhdHVzLnRleHRDb250ZW50ID0gJ1NBSUxJTkcnO1xuICAgICAgdGhpcy5hY3Rpb25CdG4udGV4dENvbnRlbnQgPSAnRmxlZXQgU2FpbGluZy4uLic7XG4gICAgICB0aGlzLmFjdGlvbkJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChwaGFzZSA9PT0gJ3Jlc3VsdHMnKSB7XG4gICAgICB0aGlzLnNjYWxlU3RhdHVzLnRleHRDb250ZW50ID0gJ1NFQUxFRCc7XG4gICAgICBjb25zdCBpc0xhc3QgPSB0aGlzLnN0YXRlLnJvdW5kSW5kZXggPj0gUk9VTkRTLmxlbmd0aCAtIDE7XG4gICAgICB0aGlzLmFjdGlvbkJ0bi50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdWaWV3IEZsZWV0IFJlcG9ydCcgOiBgTmV4dCBTdHJhaXQgKFIke3RoaXMuc3RhdGUucm91bmRJbmRleCArIDJ9KWA7XG4gICAgICB0aGlzLmFjdGlvbkJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrKHRleHQ6IHN0cmluZywga2luZDogJ2luZm8nIHwgJ2Vycm9yJyB8ICdzdWNjZXNzJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ2Vycm9yJywgJ3N1Y2Nlc3MnKTtcbiAgICBpZiAoa2luZCA9PT0gJ2Vycm9yJykgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdlcnJvcicpO1xuICAgIGlmIChraW5kID09PSAnc3VjY2VzcycpIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnc3VjY2VzcycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCYXNlbGluZVBQRnMoKTogdm9pZCB7XG4gICAgY29uc3Qgcm91bmQgPSBST1VORFNbdGhpcy5zdGF0ZS5yb3VuZEluZGV4XTtcbiAgICBjb25zdCBhdXJBdXQgPSB7IGNoaXBzOiByb3VuZC5hdXJlbGlhLm1heENoaXBzIC8gMiwgcmljZTogcm91bmQuYXVyZWxpYS5tYXhSaWNlIC8gMiB9O1xuICAgIGNvbnN0IGJvckF1dCA9IHsgY2hpcHM6IHJvdW5kLmJvcmVhbGlzLm1heENoaXBzIC8gMiwgcmljZTogcm91bmQuYm9yZWFsaXMubWF4UmljZSAvIDIgfTtcblxuICAgIHJlbmRlclBQRkNoYXJ0KHRoaXMucHBmQXVyZWxpYSwge1xuICAgICAgbmF0aW9uOiByb3VuZC5hdXJlbGlhLFxuICAgICAgYWNjZW50Q29sb3I6ICcjZjRjMTUyJyxcbiAgICAgIGF1dGFya3k6IGF1ckF1dCxcbiAgICB9KTtcbiAgICByZW5kZXJQUEZDaGFydCh0aGlzLnBwZkJvcmVhbGlzLCB7XG4gICAgICBuYXRpb246IHJvdW5kLmJvcmVhbGlzLFxuICAgICAgYWNjZW50Q29sb3I6ICcjMzRkMWJmJyxcbiAgICAgIGF1dGFya3k6IGJvckF1dCxcbiAgICB9KTtcblxuICAgIHRoaXMuYXVyR2FpblJlYWRvdXQuY2xhc3NMaXN0LnJlbW92ZSgnbmVnYXRpdmUnKTtcbiAgICB0aGlzLmJvckdhaW5SZWFkb3V0LmNsYXNzTGlzdC5yZW1vdmUoJ25lZ2F0aXZlJyk7XG4gICAgdGhpcy5hdXJHYWluUmVhZG91dC5pbm5lckhUTUwgPSBgPHNwYW4+QXV0YXJreTogJHthdXJBdXQuY2hpcHN9QyAvICR7YXVyQXV0LnJpY2V9Ujwvc3Bhbj48c3Bhbj5PbiBQUEY8L3NwYW4+YDtcbiAgICB0aGlzLmJvckdhaW5SZWFkb3V0LmlubmVySFRNTCA9IGA8c3Bhbj5BdXRhcmt5OiAke2JvckF1dC5jaGlwc31DIC8gJHtib3JBdXQucmljZX1SPC9zcGFuPjxzcGFuPk9uIFBQRjwvc3Bhbj5gO1xuXG4gICAgY29uc3QgaW5pdFRvVCA9IHRoaXMuc3RhdGUucGxheWVyLnRvdFJhdGlvO1xuICAgIHRoaXMudG90UmVhZG91dC50ZXh0Q29udGVudCA9IGAxIENoaXAgPSAke2luaXRUb1QudG9GaXhlZCgyKX0gUmljZWA7XG4gICAgdGhpcy5zY2FsZVJpY2VMYWJlbC50ZXh0Q29udGVudCA9IGAke2luaXRUb1QudG9GaXhlZCgxKX0gUklDRWA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRyYWRlUHJldmlldygpOiB2b2lkIHtcbiAgICBjb25zdCByb3VuZCA9IFJPVU5EU1t0aGlzLnN0YXRlLnJvdW5kSW5kZXhdO1xuICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZVRyYWRlKFxuICAgICAgcm91bmQsXG4gICAgICB0aGlzLnN0YXRlLnBsYXllci50b3RSYXRpbyxcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLnZvbHVtZSxcbiAgICAgIHRoaXMuc3RhdGUuc2F0dXJhdGlvbixcbiAgICApO1xuICAgIHRoaXMubGFzdEV2YWx1YXRpb24gPSBldmFsUmVzO1xuXG4gICAgY29uc3QgdG90ID0gZXZhbFJlcy50b3RSaWNlUGVyQ2hpcDtcbiAgICB0aGlzLnRvdFJlYWRvdXQudGV4dENvbnRlbnQgPSBgMSBDaGlwID0gJHt0b3QudG9GaXhlZCgyKX0gUmljZWA7XG4gICAgdGhpcy5zY2FsZVJpY2VMYWJlbC50ZXh0Q29udGVudCA9IGAke3RvdC50b0ZpeGVkKDIpfSBSSUNFYDtcblxuICAgIC8vIFRpbHQgdGhlIGJhbGFuY2UgYmVhbSB2aXN1YWxseSByZWxhdGl2ZSB0byB0aGUgbWlkcG9pbnQgb2YgdGhlIHZhbGlkIGJhbmRcbiAgICBjb25zdCBtaWRWYWxpZCA9IChldmFsUmVzLm1pblZhbGlkVG9UICsgZXZhbFJlcy5tYXhWYWxpZFRvVCkgLyAyO1xuICAgIGNvbnN0IHJhd1RpbHQgPSAodG90IC0gbWlkVmFsaWQpICogNy41O1xuICAgIGNvbnN0IGNsYW1wZWRUaWx0ID0gTWF0aC5tYXgoLTE2LCBNYXRoLm1pbigxNiwgcmF3VGlsdCkpO1xuICAgIHRoaXMuc2NhbGVCZWFtR3JvdXAuc2V0QXR0cmlidXRlKCd0cmFuc2Zvcm0nLCBgcm90YXRlKCR7Y2xhbXBlZFRpbHQudG9GaXhlZCgxKX0gMTMwIDIyKWApO1xuXG4gICAgLy8gR2xvd2luZyBnb2xkIHdoZW4gc3RyaWN0bHkgaW5zaWRlIG11dHVhbGx5IGJlbmVmaWNpYWwgYmFuZCwgY3JpbXNvbiBvdXRzaWRlXG4gICAgdGhpcy5zY2FsZUJlYW0uc2V0QXR0cmlidXRlKCdmaWxsJywgZXZhbFJlcy5hY2NlcHRlZCA/ICcjZmZlMDhhJyA6ICcjZjQ1YjY5Jyk7XG4gICAgdGhpcy5zY2FsZVN0YXR1cy50ZXh0Q29udGVudCA9IGV2YWxSZXMuYWNjZXB0ZWQgPyAnTVVUVUFMIEdBSU4nIDogJ09VVCBPRiBCQU5EJztcblxuICAgIC8vIFVwZGF0ZSBib3RoIFBQRiBjaGFydHMgd2l0aCBsaXZlIHNwZWNpYWxpemVkICYgcHJvamVjdGVkIHBvc3QtdHJhZGUgZG90c1xuICAgIHJlbmRlclBQRkNoYXJ0KHRoaXMucHBmQXVyZWxpYSwge1xuICAgICAgbmF0aW9uOiByb3VuZC5hdXJlbGlhLFxuICAgICAgYWNjZW50Q29sb3I6ICcjZjRjMTUyJyxcbiAgICAgIGF1dGFya3k6IGV2YWxSZXMuYXVyZWxpYS5hdXRhcmt5LFxuICAgICAgc3BlY2lhbGl6ZWQ6IGV2YWxSZXMuYXVyZWxpYS5zcGVjaWFsaXplZCxcbiAgICAgIHBvc3RUcmFkZTogZXZhbFJlcy5hdXJlbGlhLnBvc3RUcmFkZSxcbiAgICAgIHBvc3RUcmFkZUFjY2VwdGVkOiBldmFsUmVzLmF1cmVsaWEuYmV5b25kUFBGICYmIGV2YWxSZXMuYWNjZXB0ZWQsXG4gICAgfSk7XG5cbiAgICByZW5kZXJQUEZDaGFydCh0aGlzLnBwZkJvcmVhbGlzLCB7XG4gICAgICBuYXRpb246IHJvdW5kLmJvcmVhbGlzLFxuICAgICAgYWNjZW50Q29sb3I6ICcjMzRkMWJmJyxcbiAgICAgIGF1dGFya3k6IGV2YWxSZXMuYm9yZWFsaXMuYXV0YXJreSxcbiAgICAgIHNwZWNpYWxpemVkOiBldmFsUmVzLmJvcmVhbGlzLnNwZWNpYWxpemVkLFxuICAgICAgcG9zdFRyYWRlOiBldmFsUmVzLmJvcmVhbGlzLnBvc3RUcmFkZSxcbiAgICAgIHBvc3RUcmFkZUFjY2VwdGVkOiBldmFsUmVzLmJvcmVhbGlzLmJleW9uZFBQRiAmJiBldmFsUmVzLmFjY2VwdGVkLFxuICAgIH0pO1xuXG4gICAgY29uc3QgZm9ybWF0R2FpbiA9IChcbiAgICAgIGVsOiBIVE1MRWxlbWVudCxcbiAgICAgIG86IFRyYWRlRXZhbHVhdGlvblsnYXVyZWxpYSddLFxuICAgICAgbWF4Q2hpcHM6IG51bWJlcixcbiAgICAgIG1heFJpY2U6IG51bWJlcixcbiAgICApID0+IHtcbiAgICAgIGNvbnN0IHBwZlBjdCA9IE1hdGgucm91bmQoKChvLnBvc3RUcmFkZS5jaGlwcyAvIG1heENoaXBzICsgby5wb3N0VHJhZGUucmljZSAvIG1heFJpY2UpIC0gMSkgKiAxMDApO1xuICAgICAgY29uc3Qgb2sgPSBvLmJleW9uZFBQRiAmJiBldmFsUmVzLmFjY2VwdGVkO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnbmVnYXRpdmUnLCAhb2spO1xuICAgICAgY29uc3QgYmFkZ2UgPSBwcGZQY3QgPiAwID8gYCske3BwZlBjdH0lID4gUFBGYCA6IGAke3BwZlBjdH0lIFBQRmA7XG4gICAgICBlbC5pbm5lckhUTUwgPSBgPHNwYW4+UG9zdDogJHtvLnBvc3RUcmFkZS5jaGlwc31DIC8gJHtvLnBvc3RUcmFkZS5yaWNlfVI8L3NwYW4+PHNwYW4+JHtiYWRnZX08L3NwYW4+YDtcbiAgICB9O1xuICAgIGZvcm1hdEdhaW4odGhpcy5hdXJHYWluUmVhZG91dCwgZXZhbFJlcy5hdXJlbGlhLCByb3VuZC5hdXJlbGlhLm1heENoaXBzLCByb3VuZC5hdXJlbGlhLm1heFJpY2UpO1xuICAgIGZvcm1hdEdhaW4odGhpcy5ib3JHYWluUmVhZG91dCwgZXZhbFJlcy5ib3JlYWxpcywgcm91bmQuYm9yZWFsaXMubWF4Q2hpcHMsIHJvdW5kLmJvcmVhbGlzLm1heFJpY2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQcmltYXJ5QWN0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHJvdW5kID0gUk9VTkRTW3RoaXMuc3RhdGUucm91bmRJbmRleF07XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSA9PT0gJ3NwZWNpYWxpemUnKSB7XG4gICAgICBjb25zdCBjaGVjayA9IHZhbGlkYXRlU3BlY2lhbGl6YXRpb24oXG4gICAgICAgIHJvdW5kLFxuICAgICAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZE9DLFxuICAgICAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZFNwZWMsXG4gICAgICApO1xuICAgICAgaWYgKCFjaGVjay52YWxpZCkge1xuICAgICAgICB0aGlzLnJvdW5kRmlyc3RUcnkgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdyZWplY3QnKTtcbiAgICAgICAgdGhpcy5zaG93RmVlZGJhY2soY2hlY2subWVzc2FnZSwgJ2Vycm9yJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdsb2NrJyk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhjaGVjay5tZXNzYWdlLCAnc3VjY2VzcycpO1xuICAgICAgdGhpcy5zZXRQaGFzZVVJKCduZWdvdGlhdGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSA9PT0gJ25lZ290aWF0ZScpIHtcbiAgICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZVRyYWRlKFxuICAgICAgICByb3VuZCxcbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIudG90UmF0aW8sXG4gICAgICAgIHRoaXMuc3RhdGUucGxheWVyLnZvbHVtZSxcbiAgICAgICAgdGhpcy5zdGF0ZS5zYXR1cmF0aW9uLFxuICAgICAgKTtcbiAgICAgIHRoaXMubGFzdEV2YWx1YXRpb24gPSBldmFsUmVzO1xuXG4gICAgICBpZiAoIWV2YWxSZXMuYWNjZXB0ZWQpIHtcbiAgICAgICAgdGhpcy5yb3VuZEZpcnN0VHJ5ID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgncmVqZWN0Jyk7XG4gICAgICAgIGlmIChldmFsUmVzLnJlamVjdGluZ05hdGlvbikge1xuICAgICAgICAgIHRoaXMuZ2V0U2NlbmUoKT8uZmxhc2hSZWplY3Rpb24oZXZhbFJlcy5yZWplY3RpbmdOYXRpb24pO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGV2YWxSZXMucmVhc29uLCAnZXJyb3InKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBEZWFsIGFjY2VwdGVkISBMYXVuY2ggY29udGFpbmVyIHNoaXBzIVxuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdhY2NlcHQnKTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnaG9ybicpO1xuICAgICAgdGhpcy5zZXRQaGFzZVVJKCdzYWlsaW5nJyk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhldmFsUmVzLnJlYXNvbiwgJ3N1Y2Nlc3MnKTtcblxuICAgICAgY29uc3Qgc2NlbmUgPSB0aGlzLmdldFNjZW5lKCk7XG4gICAgICBjb25zdCBmaW5hbGl6ZVJvdW5kID0gKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NvaW5zJyk7XG4gICAgICAgIGlmICh0aGlzLnJvdW5kRmlyc3RUcnkpIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLmZpcnN0VHJ5U29sdmVzICs9IDE7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zdGF0ZS53ZWFsdGggKz0gZXZhbFJlcy50b3RhbFdlYWx0aEdhaW47XG4gICAgICAgIHRoaXMuc3RhdGUudG90YWxCb251c0NoaXBzICs9IE1hdGgubWF4KDAsIGV2YWxSZXMuYXVyZWxpYS5nYWluQ2hpcHMpICsgTWF0aC5tYXgoMCwgZXZhbFJlcy5ib3JlYWxpcy5nYWluQ2hpcHMpO1xuICAgICAgICB0aGlzLnN0YXRlLnRvdGFsQm9udXNSaWNlICs9IE1hdGgubWF4KDAsIGV2YWxSZXMuYXVyZWxpYS5nYWluUmljZSkgKyBNYXRoLm1heCgwLCBldmFsUmVzLmJvcmVhbGlzLmdhaW5SaWNlKTtcblxuICAgICAgICAvLyBBcHBseSBNYXJrZXQgU2F0dXJhdGlvbiB1cGRhdGVcbiAgICAgICAgY29uc3QgcHJldlNhdCA9IHsgLi4udGhpcy5zdGF0ZS5zYXR1cmF0aW9uIH07XG4gICAgICAgIHRoaXMuc3RhdGUuc2F0dXJhdGlvbiA9IHVwZGF0ZU1hcmtldFNhdHVyYXRpb24oXG4gICAgICAgICAgdGhpcy5zdGF0ZS5zYXR1cmF0aW9uLFxuICAgICAgICAgIHRoaXMuc3RhdGUucGxheWVyLnZvbHVtZSxcbiAgICAgICAgICByb3VuZCxcbiAgICAgICAgKTtcblxuICAgICAgICBjb25zdCBzYXRXYXJuaW5nID1cbiAgICAgICAgICB0aGlzLnN0YXRlLnNhdHVyYXRpb24uY2hpcHMgPj0gNTUgJiYgcHJldlNhdC5jaGlwcyA8IDU1XG4gICAgICAgICAgICA/ICcgV2FybmluZzogR2xvYmFsIE1pY3JvY2hpcHMgbWFya2V0IGlzIG5vdyBzYXR1cmF0ZWQgKHByaWNlIG11bHRpcGxpZXIgbG93ZXJlZCkhJ1xuICAgICAgICAgICAgOiB0aGlzLnN0YXRlLnNhdHVyYXRpb24ucmljZSA+PSA1NSAmJiBwcmV2U2F0LnJpY2UgPCA1NVxuICAgICAgICAgICAgPyAnIFdhcm5pbmc6IEdsb2JhbCBSaWNlIG1hcmtldCBpcyBub3cgc2F0dXJhdGVkIChwcmljZSBtdWx0aXBsaWVyIGxvd2VyZWQpISdcbiAgICAgICAgICAgIDogJyc7XG5cbiAgICAgICAgdGhpcy5yZW5kZXJIZWFkZXJTdGF0cygpO1xuICAgICAgICB0aGlzLnNldFBoYXNlVUkoJ3Jlc3VsdHMnKTtcbiAgICAgICAgdGhpcy5zaG93RmVlZGJhY2soXG4gICAgICAgICAgYENhcmdvIGRlbGl2ZXJlZCEgKyQke2V2YWxSZXMudG90YWxXZWFsdGhHYWluLnRvTG9jYWxlU3RyaW5nKCl9IEZsZWV0IFdlYWx0aCBlYXJuZWQgYmV5b25kIGJvdGggUFBGcy4ke3NhdFdhcm5pbmd9YCxcbiAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICk7XG4gICAgICB9O1xuXG4gICAgICBpZiAoc2NlbmUpIHtcbiAgICAgICAgc2NlbmUubGF1bmNoVHJhZGVWb3lhZ2Uoe1xuICAgICAgICAgIGF1cmVsaWFFeHBvcnRHb29kOiBldmFsUmVzLmF1cmVsaWEuZXhwb3J0R29vZCxcbiAgICAgICAgICBhdXJlbGlhRXhwb3J0UXR5OiBldmFsUmVzLmF1cmVsaWEuZXhwb3J0UXR5LFxuICAgICAgICAgIGJvcmVhbGlzRXhwb3J0R29vZDogZXZhbFJlcy5ib3JlYWxpcy5leHBvcnRHb29kLFxuICAgICAgICAgIGJvcmVhbGlzRXhwb3J0UXR5OiBldmFsUmVzLmJvcmVhbGlzLmV4cG9ydFF0eSxcbiAgICAgICAgICBhdXJXZWFsdGhHYWluOiBldmFsUmVzLmF1cmVsaWEud2VhbHRoR2FpbixcbiAgICAgICAgICBib3JXZWFsdGhHYWluOiBldmFsUmVzLmJvcmVhbGlzLndlYWx0aEdhaW4sXG4gICAgICAgICAgb25Db21wbGV0ZTogZmluYWxpemVSb3VuZCxcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmaW5hbGl6ZVJvdW5kKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgPT09ICdyZXN1bHRzJykge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUucm91bmRJbmRleCArIDEgPCBST1VORFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMubG9hZFJvdW5kKHRoaXMuc3RhdGUucm91bmRJbmRleCArIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zaG93U3VtbWFyeSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1bW1hcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCByYW5rID1cbiAgICAgIHRoaXMuc3RhdGUuZmlyc3RUcnlTb2x2ZXMgPj0gNSAmJiB0aGlzLnN0YXRlLndlYWx0aCA+PSA0MjAwXG4gICAgICAgID8gJ1MnXG4gICAgICAgIDogdGhpcy5zdGF0ZS5maXJzdFRyeVNvbHZlcyA+PSA0XG4gICAgICAgID8gJ0EnXG4gICAgICAgIDogJ0InO1xuXG4gICAgdGhpcy5zdW1tYXJ5UmFuay50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgdGhpcy5zdW1tYXJ5V2VhbHRoLnRleHRDb250ZW50ID0gYCQke3RoaXMuc3RhdGUud2VhbHRoLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICB0aGlzLnN1bW1hcnlBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RhdGUuZmlyc3RUcnlTb2x2ZXN9IC8gJHtST1VORFMubGVuZ3RofWA7XG4gICAgdGhpcy5zdW1tYXJ5Q2hpcHMudGV4dENvbnRlbnQgPSBgKyR7dGhpcy5zdGF0ZS50b3RhbEJvbnVzQ2hpcHN9YDtcbiAgICB0aGlzLnN1bW1hcnlSaWNlLnRleHRDb250ZW50ID0gYCske3RoaXMuc3RhdGUudG90YWxCb251c1JpY2V9YDtcbiAgICB0aGlzLnN1bW1hcnlNZXNzYWdlLnRleHRDb250ZW50ID1cbiAgICAgIHJhbmsgPT09ICdTJ1xuICAgICAgICA/ICdNYXN0ZXJmdWwgZWNvbm9taWMgZGlwbG9tYWN5ISBCb3RoIHBvcnRzIGFjaGlldmVkIHN1c3RhaW5lZCBnYWlucyBiZXlvbmQgdGhlaXIgUFBGcyB3aGlsZSBtYW5hZ2luZyBnbG9iYWwgbWFya2V0IHNhdHVyYXRpb24uJ1xuICAgICAgICA6ICdTdHJvbmcgbWFyaXRpbWUgdHJhZGUgYWNjb3JkISBSZXZpZXcgb3Bwb3J0dW5pdHkgY29zdHMgYW5kIGJhbGFuY2VkIGV4cG9ydCB2b2x1bWVzIHRvIHJlYWNoIFJhbmsgUy4nO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFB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

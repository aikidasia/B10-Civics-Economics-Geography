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

  // ../tmp/pf-build-phaser-shim-hhbytg/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hhbytg/phaser-global-shim.cjs"(exports, module) {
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

  // src/sim/Events.ts
  function buildCrisisDeck() {
    return {
      storm_prep_vote: {
        id: "storm_prep_vote",
        kind: "charter",
        title: "Sol 7 Charter Vote: Dust Storm Protocol",
        description: "Orbital telemetry confirms a 14-sol global dust storm arrives on Sol 10. Solar output will plunge by up to 78%. The crew assembly demands a vote on pre-storm rationing and shift schedules.",
        choices: [
          {
            id: "compromise",
            label: "Charter Compromise: Voluntary 15% Ration Trim",
            tag: "CHARTER VOTE",
            effectsText: "+60 L H\u2082O saved, +35 rations, +5% Charter Trust, -4% Morale",
            apply: (s) => {
              s.waterL = Math.min(600, s.waterL + 60);
              s.foodRations += 35;
              s.charterTrust = Math.min(100, s.charterTrust + 5);
              s.morale = Math.max(0, s.morale - 4);
              s.rationFactor = 0.88;
              return "Crew ratified the Storm Compromise. Water and food reserves bolstered.";
            }
          },
          {
            id: "decree",
            label: "Authoritarian Decree: Mandatory Double Shifts",
            tag: "OVERRIDE VOTE",
            effectsText: "+40 kWh Battery charge & +80 L H\u2082O, -18% Morale, -16% Trust",
            apply: (s) => {
              s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 40);
              s.waterL = Math.min(600, s.waterL + 80);
              s.morale = Math.max(0, s.morale - 18);
              s.charterTrust = Math.max(0, s.charterTrust - 16);
              return "Commander bypassed the Charter. Reserves topped up, but crew resentment spiked.";
            }
          },
          {
            id: "power_surge",
            label: "Power Surge: Pre-cut Dorm Lighting for Capacitors",
            tag: "DORM DARKNESS",
            effectsText: "Enables Dorm Reroute (-5.5 kW), +30 kWh charge, -10% Morale",
            apply: (s) => {
              s.controls.dormReroute = true;
              s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 30);
              s.morale = Math.max(0, s.morale - 10);
              return "Living quarters plunged into low-power mode to bank emergency kWh.";
            }
          }
        ]
      },
      sabotage_stash: {
        id: "sabotage_stash",
        kind: "sabotage",
        title: "Sabotage Roulette: Hidden Resource Stash",
        description: "Mass-balance telemetry shows an unexplained leak! Someone among the 12 astronauts is secretly siphoning water and O\u2082 canisters into a hidden locker stash out of dust-storm panic.",
        choices: [
          {
            id: "charter_audit",
            label: "Charter Audit: Transparent Peer Locker Check",
            tag: "FAIR PROCESS",
            effectsText: "Stops leak, recovers +55 L H\u2082O & +25 rations, +7% Morale, +8% Trust",
            apply: (s) => {
              s.sabotageActive = false;
              s.waterL = Math.min(600, s.waterL + 55);
              s.foodRations += 25;
              s.morale = Math.min(100, s.morale + 7);
              s.charterTrust = Math.min(100, s.charterTrust + 8);
              return "Peer audit uncovered the hidden stash peacefully. Crew solidarity strengthened.";
            }
          },
          {
            id: "lockdown_raid",
            label: "Authoritarian Lockdown: Immediate Bunk Sweep",
            tag: "DECREE",
            effectsText: "Stops leak, recovers +75 L H\u2082O & +1.2% O\u2082, -17% Morale, -14% Trust",
            apply: (s) => {
              s.sabotageActive = false;
              s.waterL = Math.min(600, s.waterL + 75);
              s.o2Pct = Math.min(24, s.o2Pct + 1.2);
              s.morale = Math.max(0, s.morale - 17);
              s.charterTrust = Math.max(0, s.charterTrust - 14);
              return "Lockdown sweep confiscated the stash immediately, fracturing crew trust.";
            }
          },
          {
            id: "amnesty_rations",
            label: "No-Questions Amnesty & Comfort Rations",
            tag: "CONCILIATION",
            effectsText: "Stops leak, costs 25 rations, +12% Morale, +5% Trust",
            apply: (s) => {
              s.sabotageActive = false;
              s.foodRations = Math.max(0, s.foodRations - 25);
              s.morale = Math.min(100, s.morale + 12);
              s.charterTrust = Math.min(100, s.charterTrust + 5);
              return "Anonymous return bin recovered the gear; crew morale lifted by empathy.";
            }
          }
        ]
      },
      mid_storm_vote: {
        id: "mid_storm_vote",
        kind: "charter",
        title: "Sol 16 Crisis Vote: Mid-Storm Power Allocation",
        description: "Six sols into the dust storm, solar panels are coated in crimson grit. Engineers want to cut greenhouse grow-lights; Botanists warn crops will die without power.",
        choices: [
          {
            id: "hybrid_compromise",
            label: "Charter Compromise: Alternating Bio-Shift Cycle",
            tag: "CHARTER VOTE",
            effectsText: "+28 kWh Battery, +10% Crop Health, +6% Charter Trust",
            apply: (s) => {
              s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 28);
              s.cropHealth = Math.min(100, s.cropHealth + 10);
              s.charterTrust = Math.min(100, s.charterTrust + 6);
              s.morale = Math.min(100, s.morale + 3);
              return "Engineers and Botanists agreed on pulsed grow-lights, stabilizing both grids.";
            }
          },
          {
            id: "dorm_blackout",
            label: "Power Surge: Cut Dorm Heating & Lights",
            tag: "POWER SURGE",
            effectsText: "Dorm Reroute ON, +45 kWh Battery, -14% Morale",
            apply: (s) => {
              s.controls.dormReroute = true;
              s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 45);
              s.morale = Math.max(0, s.morale - 14);
              return "Dorms went dark to keep Sabatier and Hydroponics online through the storm.";
            }
          },
          {
            id: "override_boost",
            label: "Authoritarian Decree: Overclock Sabatier & Scrubbers",
            tag: "OVERRIDE VOTE",
            effectsText: "-450 ppm CO\u2082, +1.5% O\u2082, +45 L H\u2082O, -20% Morale, -15% Trust",
            apply: (s) => {
              s.co2Ppm = Math.max(350, s.co2Ppm - 450);
              s.o2Pct = Math.min(24, s.o2Pct + 1.5);
              s.waterL = Math.min(600, s.waterL + 45);
              s.morale = Math.max(0, s.morale - 20);
              s.charterTrust = Math.max(0, s.charterTrust - 15);
              return "Emergency override purged CO\u2082 and recycled water, sparking angry protests.";
            }
          }
        ]
      },
      final_charter_accord: {
        id: "final_charter_accord",
        kind: "charter",
        title: "Sol 25 Accord: Post-Storm Recovery Charter",
        description: "The dust storm has finally cleared and solar arrays are surging back to life! The crew proposes a permanent Colony Charter amendment to restore full rations and celebrate.",
        choices: [
          {
            id: "ratify_accord",
            label: "Ratify Full-Ration Recovery Charter",
            tag: "CHARTER VOTE",
            effectsText: "Restores full rations, +15% Morale, +10% Trust, Dorm Reroute OFF",
            apply: (s) => {
              s.rationFactor = 1;
              s.controls.dormReroute = false;
              s.morale = Math.min(100, s.morale + 15);
              s.charterTrust = Math.min(100, s.charterTrust + 10);
              return "Full rations and warm dorm lighting restored! Crew celebrates clearing skies.";
            }
          },
          {
            id: "cautious_reserve",
            label: "Cautious Charter: Bank Surplus Before Celebrating",
            tag: "PRUDENT",
            effectsText: "+50 L H\u2082O, +35 kWh Battery, +5% Morale, +4% Trust",
            apply: (s) => {
              s.waterL = Math.min(600, s.waterL + 50);
              s.batteryKwh = Math.min(s.batteryMaxKwh, s.batteryKwh + 35);
              s.morale = Math.min(100, s.morale + 5);
              s.charterTrust = Math.min(100, s.charterTrust + 4);
              return "Crew voted to top off reserves first for a rock-solid final stretch.";
            }
          }
        ]
      }
    };
  }

  // src/sim/HabitatSim.ts
  var SECONDS_PER_SOL = 6;
  var STORM_WARN_SOL = 7;
  var STORM_START_SOL = 10;
  var STORM_END_SOL = 24;
  var HabitatSim = class {
    state;
    deck;
    callbacks;
    lastAlertAt = -99;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.deck = buildCrisisDeck();
      this.state = this.createInitialState();
    }
    createInitialState() {
      return {
        screen: "title",
        victory: false,
        failReason: "",
        sol: 1,
        solProgress: 0.25,
        // Start in Martian morning sunlight
        targetSols: 30,
        o2Pct: 21,
        co2Ppm: 480,
        h2Buffer: 55,
        waterL: 480,
        cropHealth: 96,
        foodRations: 180,
        weather: "clear",
        stormIntensity: 0,
        solarOutputKw: 18,
        powerDemandKw: 12.2,
        netPowerKw: 5.8,
        batteryKwh: 96,
        batteryMaxKwh: 120,
        batteryUpgrades: 0,
        brownout: false,
        crewAlive: 12,
        morale: 86,
        charterTrust: 84,
        crewSpeedFactor: 1,
        rationFactor: 1,
        sabotageActive: false,
        deltaO2: 0,
        deltaCo2: 0,
        deltaWater: 0,
        activeWarnings: [],
        lastLog: "Sol 1: All dome seals nominal. Closed-loop life support online.",
        pendingEvent: null,
        triggeredEventIds: [],
        hypoxiaTimer: 0,
        score: 0,
        controls: {
          electrolysis: 55,
          sabatier: 55,
          hydroponics: 65,
          dormReroute: false,
          speed: 1
        }
      };
    }
    reset(startPlaying = false) {
      this.deck = buildCrisisDeck();
      this.state = this.createInitialState();
      this.lastAlertAt = -99;
      if (startPlaying) {
        this.state.screen = "playing";
      }
    }
    setControl(key, value) {
      this.state.controls[key] = value;
    }
    expandBattery() {
      const s = this.state;
      if (s.screen !== "playing" || s.batteryUpgrades >= 3) return false;
      if (s.batteryKwh < 30) {
        this.pushLog("Need at least 30 kWh stored to fabricate & wire a new battery rack.");
        return false;
      }
      s.batteryKwh -= 25;
      s.batteryUpgrades += 1;
      s.batteryMaxKwh += 40;
      this.pushLog(`Battery bank expanded to ${s.batteryMaxKwh} kWh (+40 kWh rack online).`);
      return true;
    }
    resolveEvent(choiceId) {
      const s = this.state;
      if (!s.pendingEvent) return false;
      const choice = s.pendingEvent.choices.find((c) => c.id === choiceId);
      if (!choice) return false;
      const summary = choice.apply(s);
      s.pendingEvent = null;
      this.pushLog(summary);
      return true;
    }
    step(rawDtSeconds) {
      const s = this.state;
      if (s.screen !== "playing") return;
      if (s.pendingEvent) return;
      if (s.controls.speed === 0) return;
      const dt = Math.min(rawDtSeconds, 0.1) * s.controls.speed;
      const dSol = dt / SECONDS_PER_SOL;
      const prevSolInt = Math.floor(s.sol);
      s.sol += dSol;
      s.solProgress = (s.solProgress + dSol) % 1;
      const solInt = Math.floor(s.sol);
      let weather = "clear";
      let targetStorm = 0;
      if (solInt >= STORM_START_SOL && solInt < STORM_END_SOL) {
        weather = "storm";
        const mid = (s.sol - STORM_START_SOL) / (STORM_END_SOL - STORM_START_SOL);
        targetStorm = 0.65 + 0.17 * Math.sin(mid * Math.PI);
      } else if (solInt >= STORM_WARN_SOL && solInt < STORM_START_SOL) {
        weather = "warning";
        targetStorm = 0.12;
      }
      s.weather = weather;
      s.stormIntensity += (targetStorm - s.stormIntensity) * Math.min(1, dt * 1.4);
      const sunAngle = Math.sin(s.solProgress * Math.PI);
      const clearSolarKw = 4 + 25 * Math.pow(Math.max(0, sunAngle), 1.35);
      s.solarOutputKw = clearSolarKw * (1 - s.stormIntensity * 0.88);
      const elecRate = s.controls.electrolysis / 100;
      const sabaRate = s.controls.sabatier / 100;
      const hydroRate = s.controls.hydroponics / 100;
      const baseHabitatKw = s.controls.dormReroute ? 1.8 : 7.3;
      const elecKw = elecRate * 6.8;
      const sabaKw = sabaRate * 3.8;
      const hydroKw = hydroRate * 5.2;
      s.powerDemandKw = baseHabitatKw + elecKw + sabaKw + hydroKw;
      s.netPowerKw = s.solarOutputKw - s.powerDemandKw;
      const dKwh = s.netPowerKw * (dSol * 10.5);
      s.batteryKwh = Math.max(0, Math.min(s.batteryMaxKwh, s.batteryKwh + dKwh));
      s.brownout = s.batteryKwh <= 0.2 && s.netPowerKw < -0.1;
      const powerFactor = s.brownout ? Math.max(0.2, s.solarOutputKw / Math.max(1, s.powerDemandKw)) : 1;
      const crewO2Use = 3.2;
      const crewCo2Gen = 740;
      const crewWaterNetUse = 32;
      const crewFoodUse = 12 * s.rationFactor;
      const waterAvailFactor = s.waterL > 20 ? 1 : Math.max(0.1, s.waterL / 20);
      const effElec = elecRate * powerFactor * waterAvailFactor;
      const elecO2Gen = effElec * 3.6;
      const elecWaterUse = effElec * 34;
      const elecH2Gen = effElec * 75;
      const sabaH2Need = sabaRate * powerFactor * 70;
      const h2AvailRatio = sabaH2Need > 0.01 ? Math.min(1, (s.h2Buffer + elecH2Gen * dSol) / Math.max(1, sabaH2Need * dSol * 4 + 8)) : 1;
      const co2AvailRatio = Math.min(1, Math.max(0.15, (s.co2Ppm - 260) / 300));
      const effSaba = sabaRate * powerFactor * h2AvailRatio * co2AvailRatio;
      const sabaCo2Scrub = effSaba * 760;
      const sabaWaterGen = effSaba * 66;
      const sabaH2Use = effSaba * 70;
      s.h2Buffer = Math.max(0, Math.min(100, s.h2Buffer + (elecH2Gen - sabaH2Use) * dSol));
      const cropSupport = hydroRate > 0.15 && s.waterL > 80 && s.co2Ppm > 280 && !s.brownout ? 1 : -1;
      const cropTargetDelta = cropSupport > 0 ? 12 * hydroRate : -22;
      s.cropHealth = Math.max(10, Math.min(100, s.cropHealth + cropTargetDelta * dSol));
      const effHydro = hydroRate * powerFactor * (s.cropHealth / 100) * waterAvailFactor;
      const hydroO2Gen = effHydro * 2.4;
      const hydroCo2Scrub = effHydro * 520;
      const hydroWaterUse = effHydro * 16;
      const hydroFoodGen = effHydro * 19;
      const sabWaterLeak = s.sabotageActive ? 18 : 0;
      const sabFoodLeak = s.sabotageActive ? 5 : 0;
      const sabO2Leak = s.sabotageActive ? 0.55 : 0;
      s.deltaO2 = elecO2Gen + hydroO2Gen - crewO2Use - sabO2Leak;
      s.deltaCo2 = crewCo2Gen - sabaCo2Scrub - hydroCo2Scrub;
      s.deltaWater = sabaWaterGen - crewWaterNetUse - elecWaterUse - hydroWaterUse - sabWaterLeak;
      const deltaFood = hydroFoodGen - crewFoodUse - sabFoodLeak;
      s.o2Pct = Math.max(10, Math.min(26, s.o2Pct + s.deltaO2 * dSol));
      s.co2Ppm = Math.max(250, Math.min(6e3, s.co2Ppm + s.deltaCo2 * dSol));
      s.waterL = Math.max(0, Math.min(600, s.waterL + s.deltaWater * dSol));
      s.foodRations = Math.max(0, Math.min(400, s.foodRations + deltaFood * dSol));
      if (s.o2Pct < 18.5) {
        const severity = Math.min(1, (18.5 - s.o2Pct) / 4);
        s.crewSpeedFactor = Math.max(0.35, 1 - severity * 0.65);
      } else {
        s.crewSpeedFactor = 1;
      }
      let moraleDelta = 1.8;
      if (s.controls.dormReroute) moraleDelta -= 6.5;
      if (s.brownout) moraleDelta -= 9;
      if (s.o2Pct < 18.5) moraleDelta -= 7.5;
      if (s.co2Ppm > 1500) moraleDelta -= 6.5;
      if (s.waterL < 120) moraleDelta -= 5;
      if (s.foodRations < 20) moraleDelta -= 8;
      if (s.cropHealth > 80 && hydroRate >= 0.4) moraleDelta += 1.6;
      if (s.weather === "storm") moraleDelta -= 1.2;
      s.morale = Math.max(0, Math.min(100, s.morale + moraleDelta * dSol));
      const warnings = [];
      if (s.o2Pct < 18.5) warnings.push("LOW O\u2082 \u2014 CREW FATIGUE");
      if (s.co2Ppm > 1500) warnings.push("HIGH CO\u2082 \u2014 SCRUBBER NEEDED");
      if (s.waterL < 140) warnings.push("LOW WATER \u2014 BOOST SABATIER");
      if (s.brownout) warnings.push("POWER BROWNOUT \u2014 REROUTE DORMS");
      if (s.controls.dormReroute) warnings.push("DORMS IN DARKNESS (-MORALE)");
      if (s.sabotageActive) warnings.push("UNEXPLAINED RESOURCE DRAIN");
      if (s.morale < 30) warnings.push("LOW MORALE \u2014 MUTINY RISK");
      s.activeWarnings = warnings;
      if (warnings.length > 0 && s.sol - this.lastAlertAt > 1.8) {
        this.lastAlertAt = s.sol;
        this.callbacks.onAlert?.(warnings[0]);
      }
      if (s.o2Pct <= 14.2 || s.co2Ppm >= 4500) {
        s.hypoxiaTimer += dt;
      } else {
        s.hypoxiaTimer = Math.max(0, s.hypoxiaTimer - dt * 1.5);
      }
      if (Math.floor(s.sol) > prevSolInt) {
        this.onNewSol(Math.floor(s.sol));
      }
      s.score = Math.round(
        (s.sol - 1) * 120 + s.morale * 10 + s.charterTrust * 8 + s.cropHealth * 4 + s.batteryUpgrades * 150
      );
      if (s.hypoxiaTimer >= 4.5) {
        const cause = s.o2Pct <= 14.2 ? "Catastrophic Oxygen Depletion: Atmosphere dropped below breathable threshold." : "Acute CO\u2082 Toxicity: Unscrubbed carbon dioxide overwhelmed life support.";
        this.finishMission(false, cause);
        return;
      }
      if (s.morale <= 0.1) {
        this.finishMission(
          false,
          "Colony Charter Collapse: Crew morale hit zero and mutiny ended command."
        );
        return;
      }
      if (s.waterL <= 0.1 && s.foodRations <= 0.1) {
        this.finishMission(
          false,
          "Closed-Loop Breakdown: Both water and food reserves exhausted."
        );
        return;
      }
      if (s.sol >= s.targetSols + 0.01) {
        s.sol = s.targetSols;
        this.finishMission(
          true,
          "All 12 astronauts survived 30 Sols and the 14-day Martian dust storm with closed-loop life support intact!"
        );
      }
    }
    onNewSol(solNum) {
      const s = this.state;
      if (solNum === 7) {
        this.pushLog("Sol 7: Orbital radar detects a massive dust storm forming! Expand batteries.");
        this.triggerEvent("storm_prep_vote");
      } else if (solNum === 10) {
        this.pushLog("Sol 10: 14-SOL DUST STORM HAS ARRIVED! Solar output plummeting.");
        this.callbacks.onAlert?.("14-SOL DUST STORM ARRIVED \u2014 SOLAR DROPPING");
      } else if (solNum === 13) {
        s.sabotageActive = true;
        this.pushLog("Sol 13: Telemetry anomaly! Unexplained water & ration loss detected.");
        this.triggerEvent("sabotage_stash");
      } else if (solNum === 16) {
        this.triggerEvent("mid_storm_vote");
      } else if (solNum === 24) {
        this.pushLog("Sol 24: Skies clearing! Solar arrays recovering to full Martian daylight.");
      } else if (solNum === 25) {
        this.triggerEvent("final_charter_accord");
      }
    }
    triggerEvent(id) {
      const s = this.state;
      if (s.triggeredEventIds.includes(id)) return;
      const ev = this.deck[id];
      if (!ev) return;
      s.triggeredEventIds.push(id);
      s.pendingEvent = ev;
      this.callbacks.onEvent?.(ev);
    }
    pushLog(msg) {
      this.state.lastLog = msg;
      this.callbacks.onLog?.(msg);
    }
    finishMission(victory, reason) {
      const s = this.state;
      s.screen = "gameover";
      s.victory = victory;
      s.failReason = reason;
      if (victory) {
        s.score += 1e3;
      }
      this.callbacks.onEnd?.(victory, reason);
    }
  };

  // src/scenes/HabitatScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var HabitatScene = class extends import_phaser.default.Scene {
    sim;
    bg;
    skyTint;
    dome;
    solarLeft;
    solarLeft2;
    batteries = [];
    fxGraphics;
    dustGraphics;
    bayLabels = [];
    crewAgents = [];
    particles = [];
    dustParticles = [];
    domeBounds = { x: 640, y: 360, w: 640, h: 320, scale: 0.625 };
    hasWalkAnim = false;
    resizeHandler;
    constructor() {
      super({ key: "HabitatScene" });
    }
    attachSim(sim) {
      this.sim = sim;
    }
    preload() {
      this.load.image("mars_horizon", "assets/backgrounds/mars_horizon.png");
      this.load.image("habitat_dome", "assets/sprites/habitat_dome.png");
      this.load.image("solar_array", "assets/sprites/solar_array.png");
      this.load.image("battery_bank", "assets/sprites/battery_bank.png");
      this.load.image("astronaut_crew", "assets/sprites/astronaut_crew.png");
      this.load.pack("crew_walk_pack", "assets/crew_walk/pack.json");
      this.load.animation("crew_walk_anim", "assets/crew_walk/animation.json");
    }
    create() {
      this.batteries = [];
      this.bayLabels = [];
      this.crewAgents = [];
      this.particles = [];
      this.dustParticles = [];
      this.hasWalkAnim = this.anims.exists("crew_walk");
      this.bg = this.add.image(0, 0, "mars_horizon").setOrigin(0.5, 0.5).setDepth(0);
      this.skyTint = this.add.rectangle(0, 0, 1280, 720, 725026, 0).setOrigin(0.5, 0.5).setDepth(1);
      this.solarLeft2 = this.add.image(0, 0, "solar_array").setOrigin(0.5, 1).setDepth(3);
      this.solarLeft = this.add.image(0, 0, "solar_array").setOrigin(0.5, 1).setDepth(4);
      for (let i = 0; i < 4; i++) {
        const b = this.add.image(0, 0, "battery_bank").setOrigin(0.5, 1).setDepth(4 - i * 0.1).setVisible(i === 0);
        this.batteries.push(b);
      }
      this.dome = this.add.image(0, 0, "habitat_dome").setOrigin(0.5, 0.5).setDepth(5);
      this.fxGraphics = this.add.graphics().setDepth(6);
      this.spawnCrew();
      const labelStyle = {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        color: "#e2e8f0",
        backgroundColor: "#0b1320cc",
        padding: { x: 5, y: 2 }
      };
      const names = ["BIO-DOME", "SABATIER / H\u2082O", "CREW DORMS", "SOLAR ARRAY", "BATTERY BANK"];
      for (const n of names) {
        const txt = this.add.text(0, 0, n, labelStyle).setOrigin(0.5, 0.5).setDepth(8);
        this.bayLabels.push(txt);
      }
      this.dustGraphics = this.add.graphics().setDepth(9);
      this.initParticles();
      this.layoutScene(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        if (!this.sys || !this.sys.isActive()) return;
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
    spawnCrew() {
      const bays = [
        "greenhouse",
        "greenhouse",
        "greenhouse",
        "reactor",
        "reactor",
        "reactor",
        "dorm_low",
        "dorm_low",
        "dorm_low",
        "dorm_high",
        "dorm_high",
        "dorm_high"
      ];
      const startKey = this.hasWalkAnim ? "crew_walk__f000" : "astronaut_crew";
      const originY = this.hasWalkAnim ? 0.9922 : 1;
      for (let i = 0; i < 12; i++) {
        const sprite = this.add.sprite(0, 0, startKey).setOrigin(0.5, originY).setDepth(7);
        if (this.hasWalkAnim) {
          sprite.play({ key: "crew_walk", startFrame: i % 14 });
        }
        this.crewAgents.push({
          sprite,
          bay: bays[i],
          normX: 0.15 + i * 0.27 % 0.72,
          dir: i % 2 === 0 ? 1 : -1,
          baseSpeed: 0.11 + i % 4 * 0.025,
          phase: i * 1.15
        });
      }
    }
    initParticles() {
      for (let i = 0; i < 28; i++) {
        this.particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.05,
          vy: -0.08 - Math.random() * 0.12,
          kind: i < 14 ? "o2" : "h2o",
          size: 2.2 + Math.random() * 2.4,
          alpha: 0.5 + Math.random() * 0.45
        });
      }
      for (let i = 0; i < 65; i++) {
        this.dustParticles.push({
          x: Math.random(),
          y: Math.random(),
          vx: 0.35 + Math.random() * 0.55,
          vy: 0.03 + Math.random() * 0.08,
          kind: "dust",
          size: 2 + Math.random() * 4.5,
          alpha: 0.25 + Math.random() * 0.55
        });
      }
    }
    layoutScene(w, h) {
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.skyTint.setPosition(w * 0.5, h * 0.5).setSize(w, h);
      const topSafe = h < 460 ? 52 : 84;
      const botSafe = h < 460 ? 108 : w < 960 ? 185 : 148;
      const usableH = Math.max(160, h - topSafe - botSafe);
      const centerY = topSafe + usableH * 0.54;
      const maxDomeW = w * 0.66;
      const maxDomeH = usableH * 0.92;
      const domeScale = Math.min(maxDomeW / 1024, maxDomeH / 512, 0.95);
      const domeW = 1024 * domeScale;
      const domeH = 512 * domeScale;
      this.domeBounds = {
        x: w * 0.5,
        y: centerY,
        w: domeW,
        h: domeH,
        scale: domeScale
      };
      this.dome.setPosition(w * 0.5, centerY).setScale(domeScale);
      const groundY = centerY + domeH * 0.48;
      const solarScale = domeScale * 0.78;
      const solarX = w * 0.5 - domeW * 0.5 - 115 * solarScale;
      this.solarLeft.setPosition(Math.max(46, solarX), groundY).setScale(solarScale);
      this.solarLeft2.setPosition(Math.max(24, solarX - 95 * solarScale), groundY - 8 * solarScale).setScale(solarScale * 0.82);
      const battScale = domeScale * 0.62;
      const battBaseX = w * 0.5 + domeW * 0.5 + 88 * battScale;
      for (let i = 0; i < this.batteries.length; i++) {
        const bx = Math.min(w - 36, battBaseX + i * 74 * battScale);
        const by = groundY - i % 2 * 4 * battScale;
        this.batteries[i].setPosition(bx, by).setScale(battScale * (i === 0 ? 1 : 0.92));
      }
      const leftX = w * 0.5 - domeW * 0.25;
      const midX = w * 0.5;
      const rightX = w * 0.5 + domeW * 0.26;
      const labelY = centerY - domeH * 0.34;
      const showLabels = h >= 440;
      const labelPositions = [
        { x: leftX, y: labelY },
        { x: midX, y: centerY + domeH * 0.43 },
        { x: rightX, y: labelY },
        { x: this.solarLeft.x, y: groundY + 10 },
        { x: this.batteries[0].x, y: groundY + 10 }
      ];
      for (let i = 0; i < this.bayLabels.length; i++) {
        this.bayLabels[i].setPosition(labelPositions[i].x, labelPositions[i].y).setVisible(showLabels);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      if (!this.sim) return;
      this.sim.step(dt);
      const s = this.sim.state;
      const animDt = s.controls.speed === 0 && s.screen === "playing" ? dt * 0.15 : dt * Math.max(1, s.controls.speed);
      for (let i = 0; i < this.batteries.length; i++) {
        this.batteries[i].setVisible(i <= s.batteryUpgrades);
      }
      const daylight = Math.sin(s.solProgress * Math.PI);
      if (s.stormIntensity > 0.2) {
        this.skyTint.setFillStyle(11817737, 0.16 + s.stormIntensity * 0.36);
      } else {
        const nightAlpha = Math.max(0, (0.55 - daylight) * 0.62);
        this.skyTint.setFillStyle(725028, nightAlpha);
      }
      this.drawBayVisuals(animDt);
      this.updateCrew(animDt);
      this.drawDustStorm(dt);
    }
    drawBayVisuals(dt) {
      const g = this.fxGraphics;
      g.clear();
      const s = this.sim.state;
      const { x: cx, y: cy, w: dw, h: dh, scale } = this.domeBounds;
      const leftEdge = cx - dw * 0.5;
      const topEdge = cy - dh * 0.5;
      const sx = (px) => leftEdge + px * scale;
      const sy = (py) => topEdge + py * scale;
      const hydroActive = s.controls.hydroponics / 100 * (s.brownout ? 0.25 : 1);
      const cropHealthy = s.cropHealth / 100;
      const greenColor = cropHealthy > 0.55 ? 1096065 : 14251782;
      g.fillStyle(greenColor, 0.06 + hydroActive * 0.22);
      g.fillRoundedRect(sx(138), sy(188), 255 * scale, 240 * scale, 18 * scale);
      const chemActivity = (s.controls.electrolysis + s.controls.sabatier) / 200 * (s.brownout ? 0.2 : 1);
      g.fillStyle(3718648, 0.04 + chemActivity * 0.2);
      g.fillRoundedRect(sx(368), sy(272), 286 * scale, 160 * scale, 14 * scale);
      for (const p of this.particles) {
        if (p.kind === "o2") {
          const rate = 0.2 + hydroActive * 1.3;
          p.y += p.vy * dt * rate;
          if (p.y < 0) {
            p.y = 1;
            p.x = Math.random();
          }
          if (hydroActive > 0.08) {
            const px = sx(160 + p.x * 205);
            const py = sy(210 + p.y * 200);
            g.fillStyle(cropHealthy > 0.55 ? 7268279 : 16569165, p.alpha * hydroActive);
            g.fillCircle(px, py, p.size * scale * 1.1);
          }
        } else {
          const rate = 0.2 + chemActivity * 1.5;
          p.y += p.vy * dt * rate;
          if (p.y < 0) {
            p.y = 1;
            p.x = Math.random();
          }
          if (chemActivity > 0.08) {
            const px = sx(395 + p.x * 230);
            const py = sy(292 + p.y * 125);
            const col = p.x > 0.5 ? 3718648 : 8490232;
            g.fillStyle(col, p.alpha * chemActivity);
            g.fillCircle(px, py, p.size * scale * 1.05);
          }
        }
      }
      if (s.controls.dormReroute || s.brownout) {
        g.fillStyle(132631, 0.72);
        g.fillRoundedRect(sx(605), sy(182), 275 * scale, 250 * scale, 24 * scale);
        const pulse = 0.45 + 0.45 * Math.sin(this.time.now * 8e-3);
        g.fillStyle(15680580, pulse);
        g.fillCircle(sx(735), sy(214), 5.5 * scale);
      } else {
        g.fillStyle(16498468, 0.08);
        g.fillRoundedRect(sx(610), sy(195), 260 * scale, 230 * scale, 20 * scale);
      }
      const batt0 = this.batteries[0];
      if (batt0 && batt0.visible) {
        const pct = Math.max(0, Math.min(1, s.batteryKwh / Math.max(1, s.batteryMaxKwh)));
        const bw = 64 * scale;
        const bh = 9 * scale;
        const bx = batt0.x - bw * 0.5;
        const by = batt0.y - batt0.displayHeight - 14 * scale;
        g.fillStyle(988970, 0.85);
        g.fillRoundedRect(bx - 2, by - 2, bw + 4, bh + 4, 4);
        const col = pct > 0.4 ? 3462041 : pct > 0.18 ? 16498468 : 15680580;
        g.fillStyle(col, 0.95);
        g.fillRoundedRect(bx, by, bw * pct, bh, 3);
      }
      if (s.solarOutputKw > 9 && s.stormIntensity < 0.4) {
        const sheen = Math.min(0.45, (s.solarOutputKw - 8) / 38);
        g.fillStyle(16639626, sheen);
        g.fillCircle(this.solarLeft.x, this.solarLeft.y - this.solarLeft.displayHeight * 0.65, 22 * scale);
      }
    }
    updateCrew(dt) {
      const s = this.sim.state;
      const { x: cx, y: cy, w: dw, h: dh, scale } = this.domeBounds;
      const leftEdge = cx - dw * 0.5;
      const topEdge = cy - dh * 0.5;
      const sx = (px) => leftEdge + px * scale;
      const sy = (py) => topEdge + py * scale;
      const walkways = {
        greenhouse: { x0: 165, x1: 365, floorY: 432 },
        reactor: { x0: 385, x1: 630, floorY: 432 },
        dorm_low: { x0: 660, x1: 845, floorY: 432 },
        dorm_high: { x0: 645, x1: 825, floorY: 318 }
      };
      const astroScale = 54 / 256 * scale;
      const fatigueFactor = s.crewSpeedFactor;
      for (const agent of this.crewAgents) {
        agent.normX += agent.dir * agent.baseSpeed * fatigueFactor * dt;
        if (agent.normX >= 1) {
          agent.normX = 1;
          agent.dir = -1;
        } else if (agent.normX <= 0) {
          agent.normX = 0;
          agent.dir = 1;
        }
        const w = walkways[agent.bay];
        const worldX = sx(w.x0 + (w.x1 - w.x0) * agent.normX);
        const bob = this.hasWalkAnim ? 0 : Math.abs(Math.sin(this.time.now * 8e-3 * fatigueFactor + agent.phase)) * 3.5 * scale;
        const worldY = sy(w.floorY) - bob;
        agent.sprite.setPosition(worldX, worldY);
        agent.sprite.setScale(astroScale);
        agent.sprite.setFlipX(agent.dir < 0);
        if (this.hasWalkAnim && agent.sprite.anims.isPlaying) {
          agent.sprite.anims.timeScale = fatigueFactor;
        }
        const inDarkDorm = (agent.bay === "dorm_low" || agent.bay === "dorm_high") && (s.controls.dormReroute || s.brownout);
        if (inDarkDorm) {
          agent.sprite.setTint(6583435);
        } else if (s.o2Pct < 18.5) {
          agent.sprite.setTint(16557477);
        } else {
          agent.sprite.clearTint();
        }
      }
    }
    drawDustStorm(dt) {
      const g = this.dustGraphics;
      g.clear();
      const intensity = this.sim.state.stormIntensity;
      if (intensity <= 0.04) return;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const p of this.dustParticles) {
        p.x += p.vx * (0.5 + intensity * 1.4) * dt;
        p.y += p.vy * dt;
        if (p.x > 1.05) {
          p.x = -0.05;
          p.y = Math.random();
        }
        if (p.y > 1.05) p.y = 0;
        const px = p.x * w;
        const py = p.y * h;
        g.fillStyle(14251782, p.alpha * intensity * 0.72);
        g.fillRoundedRect(px, py, p.size * (6 + intensity * 12), p.size * 0.9, 2);
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    audio;
    onStartCallback;
    onRestartCallback;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    topBar = document.getElementById("top-bar");
    controlDeck = document.getElementById("control-deck");
    briefingBanner = document.getElementById("briefing-banner");
    alertRibbon = document.getElementById("alert-ribbon");
    eventModal = document.getElementById("event-modal");
    endModal = document.getElementById("end-modal");
    solDisplay = document.getElementById("sol-display");
    weatherPill = document.getElementById("weather-pill");
    gaugeO2 = document.getElementById("gauge-o2");
    valO2 = document.getElementById("val-o2");
    deltaO2 = document.getElementById("delta-o2");
    barO2 = document.getElementById("bar-o2");
    gaugeCo2 = document.getElementById("gauge-co2");
    valCo2 = document.getElementById("val-co2");
    deltaCo2 = document.getElementById("delta-co2");
    barCo2 = document.getElementById("bar-co2");
    gaugeH2o = document.getElementById("gauge-h2o");
    valH2o = document.getElementById("val-h2o");
    deltaH2o = document.getElementById("delta-h2o");
    barH2o = document.getElementById("bar-h2o");
    gaugePwr = document.getElementById("gauge-pwr");
    valPwr = document.getElementById("val-pwr");
    deltaPwr = document.getElementById("delta-pwr");
    barPwr = document.getElementById("bar-pwr");
    gaugeMorale = document.getElementById("gauge-morale");
    valMorale = document.getElementById("val-morale");
    valCrew = document.getElementById("val-crew");
    barMorale = document.getElementById("bar-morale");
    slElectrolysis = document.getElementById("sl-electrolysis");
    lblElectrolysis = document.getElementById("lbl-electrolysis");
    slSabatier = document.getElementById("sl-sabatier");
    lblSabatier = document.getElementById("lbl-sabatier");
    valH2Status = document.getElementById("val-h2-status");
    slHydroponics = document.getElementById("sl-hydroponics");
    lblHydroponics = document.getElementById("lbl-hydroponics");
    valCropHealth = document.getElementById("val-crop-health");
    valFood = document.getElementById("val-food");
    valSolarKw = document.getElementById("val-solar-kw");
    valLoadKw = document.getElementById("val-load-kw");
    btnExpandBatt = document.getElementById("btn-expand-batt");
    btnDormReroute = document.getElementById("btn-dorm-reroute");
    valCharter = document.getElementById("val-charter");
    valCrewSpeed = document.getElementById("val-crew-speed");
    missionLog = document.getElementById("mission-log");
    btnPause = document.getElementById("btn-pause");
    btn1x = document.getElementById("btn-1x");
    btn2x = document.getElementById("btn-2x");
    btnHelp = document.getElementById("btn-help");
    btnMute = document.getElementById("btn-mute");
    renderedEventId = null;
    briefingDismissed = false;
    constructor(sim, audio, onStart, onRestart) {
      this.sim = sim;
      this.audio = audio;
      this.onStartCallback = onStart;
      this.onRestartCallback = onRestart;
      this.bindEvents();
      this.syncControlsFromSim();
    }
    bindEvents() {
      document.getElementById("btn-start-mission").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("click");
        this.onStartCallback();
      });
      document.getElementById("btn-restart-mission").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("click");
        this.briefingDismissed = true;
        this.renderedEventId = null;
        this.onRestartCallback();
      });
      document.getElementById("btn-dismiss-briefing").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.briefingDismissed = true;
        this.briefingBanner.classList.add("hud-hidden");
      });
      this.slElectrolysis.addEventListener("input", () => {
        const v = Number(this.slElectrolysis.value);
        this.sim.setControl("electrolysis", v);
        this.lblElectrolysis.textContent = `${v}%`;
        this.audio.playSfx("tick", { minGapMs: 70 });
      });
      this.slSabatier.addEventListener("input", () => {
        const v = Number(this.slSabatier.value);
        this.sim.setControl("sabatier", v);
        this.lblSabatier.textContent = `${v}%`;
        this.audio.playSfx("tick", { minGapMs: 70 });
      });
      this.slHydroponics.addEventListener("input", () => {
        const v = Number(this.slHydroponics.value);
        this.sim.setControl("hydroponics", v);
        this.lblHydroponics.textContent = `${v}%`;
        this.audio.playSfx("tick", { minGapMs: 70 });
      });
      this.btnExpandBatt.addEventListener("click", () => {
        const ok = this.sim.expandBattery();
        this.audio.playSfx(ok ? "upgrade" : "alert");
      });
      this.btnDormReroute.addEventListener("click", () => {
        const next = !this.sim.state.controls.dormReroute;
        this.sim.setControl("dormReroute", next);
        this.audio.playSfx("power");
      });
      this.btnPause.addEventListener("click", () => this.setSpeed(0));
      this.btn1x.addEventListener("click", () => this.setSpeed(1));
      this.btn2x.addEventListener("click", () => this.setSpeed(2));
      this.btnHelp.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.briefingDismissed = !this.briefingDismissed;
        this.briefingBanner.classList.toggle("hud-hidden", this.briefingDismissed);
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "MUTE" : "SFX";
        this.btnMute.classList.toggle("active", !muted);
      });
      window.addEventListener("keydown", (e) => {
        if (this.sim.state.screen !== "playing" || this.sim.state.pendingEvent) return;
        if (e.code === "Space") {
          e.preventDefault();
          this.setSpeed(this.sim.state.controls.speed === 0 ? 1 : 0);
        } else if (e.key === "1") {
          this.setSpeed(1);
        } else if (e.key === "2") {
          this.setSpeed(2);
        }
      });
    }
    setSpeed(speed) {
      this.sim.setControl("speed", speed);
      this.audio.playSfx("click");
      this.updateSpeedButtons();
    }
    updateSpeedButtons() {
      const sp = this.sim.state.controls.speed;
      this.btnPause.classList.toggle("active", sp === 0);
      this.btn1x.classList.toggle("active", sp === 1);
      this.btn2x.classList.toggle("active", sp === 2);
    }
    syncControlsFromSim() {
      const c = this.sim.state.controls;
      this.slElectrolysis.value = String(c.electrolysis);
      this.lblElectrolysis.textContent = `${c.electrolysis}%`;
      this.slSabatier.value = String(c.sabatier);
      this.lblSabatier.textContent = `${c.sabatier}%`;
      this.slHydroponics.value = String(c.hydroponics);
      this.lblHydroponics.textContent = `${c.hydroponics}%`;
      this.updateSpeedButtons();
    }
    showEventModal(ev) {
      this.renderedEventId = ev.id;
      const tagEl = document.getElementById("event-tag");
      tagEl.textContent = ev.kind === "sabotage" ? "SABOTAGE ROULETTE" : "COLONY CHARTER VOTE";
      tagEl.classList.toggle("sabotage", ev.kind === "sabotage");
      document.getElementById("event-title").textContent = ev.title;
      document.getElementById("event-desc").textContent = ev.description;
      const container = document.getElementById("event-choices");
      container.innerHTML = "";
      for (const ch of ev.choices) {
        const btn = document.createElement("button");
        btn.className = "choice-btn";
        btn.innerHTML = `
        <div class="choice-head"><span>${ch.label}</span><span class="choice-tag">${ch.tag}</span></div>
        <div class="choice-fx">${ch.effectsText}</div>
      `;
        btn.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.sim.resolveEvent(ch.id);
          this.renderedEventId = null;
          this.eventModal.classList.add("hud-hidden");
        });
        container.appendChild(btn);
      }
      this.eventModal.classList.remove("hud-hidden");
    }
    showEndModal(victory, reason) {
      const s = this.sim.state;
      document.getElementById("end-kicker").textContent = victory ? "MISSION ACCOMPLISHED" : "LIFE SUPPORT FAILURE";
      const titleEl = document.getElementById("end-title");
      titleEl.textContent = victory ? "COLONY SUSTAINED" : "MISSION LOST";
      titleEl.style.color = victory ? "#34d399" : "#f87171";
      document.getElementById("end-desc").textContent = reason;
      document.getElementById("end-sols").textContent = `${Math.floor(s.sol)} / ${s.targetSols}`;
      document.getElementById("end-morale").textContent = `${Math.round(s.morale)}%`;
      document.getElementById("end-trust").textContent = `${Math.round(s.charterTrust)}%`;
      document.getElementById("end-score").textContent = `${s.score}`;
      this.endModal.classList.remove("hud-hidden");
    }
    render() {
      const s = this.sim.state;
      const isPlaying = s.screen === "playing";
      const isTitle = s.screen === "title";
      this.titleOverlay.classList.toggle("hud-hidden", !isTitle);
      this.topBar.classList.toggle("hud-hidden", isTitle);
      this.controlDeck.classList.toggle("hud-hidden", isTitle);
      if (isTitle) {
        this.briefingBanner.classList.add("hud-hidden");
        this.alertRibbon.classList.add("hud-hidden");
        this.eventModal.classList.add("hud-hidden");
        this.endModal.classList.add("hud-hidden");
        return;
      }
      if (isPlaying) {
        this.endModal.classList.add("hud-hidden");
        if (!this.briefingDismissed && s.sol < 4) {
          this.briefingBanner.classList.remove("hud-hidden");
        }
      }
      if (s.pendingEvent && this.renderedEventId !== s.pendingEvent.id) {
        this.showEventModal(s.pendingEvent);
      } else if (!s.pendingEvent && !this.eventModal.classList.contains("hud-hidden")) {
        this.eventModal.classList.add("hud-hidden");
      }
      const solNum = String(Math.min(s.targetSols, Math.floor(s.sol))).padStart(2, "0");
      this.solDisplay.textContent = `SOL ${solNum}/${s.targetSols}`;
      this.weatherPill.className = "weather-pill";
      if (s.weather === "storm") {
        this.weatherPill.classList.add("storm");
        const drop = Math.round(s.stormIntensity * 88);
        this.weatherPill.textContent = `DUST STORM -${drop}% SOLAR`;
      } else if (s.weather === "warning") {
        this.weatherPill.classList.add("warning");
        this.weatherPill.textContent = "STORM APPROACHING (SOL 10)";
      } else {
        this.weatherPill.textContent = s.solProgress > 0.15 && s.solProgress < 0.85 ? "CLEAR DAY" : "MARTIAN NIGHT";
      }
      this.valO2.textContent = `${s.o2Pct.toFixed(1)}%`;
      this.deltaO2.textContent = `${s.deltaO2 >= 0 ? "+" : ""}${s.deltaO2.toFixed(1)}`;
      this.barO2.style.width = `${Math.max(0, Math.min(100, (s.o2Pct - 12) / 13 * 100))}%`;
      this.barO2.style.background = s.o2Pct < 18.5 ? "#f87171" : "#38bdf8";
      this.setGaugeAlert(this.gaugeO2, s.o2Pct < 16.5 ? "crit" : s.o2Pct < 18.5 ? "warn" : "ok");
      this.valCo2.textContent = `${Math.round(s.co2Ppm)}ppm`;
      this.deltaCo2.textContent = `${s.deltaCo2 >= 0 ? "+" : ""}${Math.round(s.deltaCo2)}`;
      this.barCo2.style.width = `${Math.max(4, Math.min(100, s.co2Ppm / 4e3 * 100))}%`;
      this.barCo2.style.background = s.co2Ppm > 1800 ? "#f87171" : s.co2Ppm > 1200 ? "#fbbf24" : "#34d399";
      this.setGaugeAlert(this.gaugeCo2, s.co2Ppm > 2500 ? "crit" : s.co2Ppm > 1500 ? "warn" : "ok");
      this.valH2o.textContent = `${Math.round(s.waterL)} L`;
      this.deltaH2o.textContent = `${s.deltaWater >= 0 ? "+" : ""}${Math.round(s.deltaWater)}L`;
      this.barH2o.style.width = `${Math.max(0, Math.min(100, s.waterL / 600 * 100))}%`;
      this.barH2o.style.background = s.waterL < 140 ? "#f87171" : "#60a5fa";
      this.setGaugeAlert(this.gaugeH2o, s.waterL < 80 ? "crit" : s.waterL < 150 ? "warn" : "ok");
      this.valPwr.textContent = `${Math.round(s.batteryKwh)}/${s.batteryMaxKwh}`;
      this.deltaPwr.textContent = `${s.netPowerKw >= 0 ? "+" : ""}${s.netPowerKw.toFixed(1)}kW`;
      const battPct = s.batteryKwh / Math.max(1, s.batteryMaxKwh) * 100;
      this.barPwr.style.width = `${Math.max(0, Math.min(100, battPct))}%`;
      this.barPwr.style.background = s.brownout ? "#f87171" : battPct < 25 ? "#fbbf24" : "#34d399";
      this.setGaugeAlert(this.gaugePwr, s.brownout ? "crit" : battPct < 22 ? "warn" : "ok");
      this.valMorale.textContent = `${Math.round(s.morale)}%`;
      this.valCrew.textContent = `${s.crewAlive}/12`;
      this.barMorale.style.width = `${Math.max(0, Math.min(100, s.morale))}%`;
      this.barMorale.style.background = s.morale < 30 ? "#f87171" : s.morale < 55 ? "#fbbf24" : "#a78bfa";
      this.setGaugeAlert(this.gaugeMorale, s.morale < 25 ? "crit" : s.morale < 45 ? "warn" : "ok");
      if (s.activeWarnings.length > 0 && isPlaying) {
        this.alertRibbon.textContent = `ALERT: ${s.activeWarnings.slice(0, 2).join("  \u2022  ")}`;
        this.alertRibbon.classList.remove("hud-hidden");
      } else {
        this.alertRibbon.classList.add("hud-hidden");
      }
      this.valH2Status.textContent = s.h2Buffer < 12 ? "LOW H\u2082 (BOOST ELEC)" : s.h2Buffer > 85 ? "SURPLUS H\u2082" : "BALANCED";
      this.valH2Status.style.color = s.h2Buffer < 12 ? "#fbbf24" : "#38bdf8";
      this.valCropHealth.textContent = s.cropHealth > 70 ? `${Math.round(s.cropHealth)}% THRIVING` : s.cropHealth > 40 ? `${Math.round(s.cropHealth)}% STRESSED` : `${Math.round(s.cropHealth)}% WILTING`;
      this.valCropHealth.style.color = s.cropHealth > 70 ? "#34d399" : "#fbbf24";
      this.valFood.textContent = `${Math.round(s.foodRations)} rations`;
      this.valSolarKw.textContent = `${s.solarOutputKw.toFixed(1)} kW IN`;
      this.valLoadKw.textContent = `${s.powerDemandKw.toFixed(1)} kW`;
      if (s.batteryUpgrades >= 3) {
        this.btnExpandBatt.textContent = `BATTERY MAX (${s.batteryMaxKwh} kWh)`;
        this.btnExpandBatt.disabled = true;
      } else {
        this.btnExpandBatt.textContent = `EXPAND BATTERY (+40 kWh \u2022 25 kWh)`;
        this.btnExpandBatt.disabled = s.batteryKwh < 30;
      }
      this.btnDormReroute.classList.toggle("active", s.controls.dormReroute);
      this.btnDormReroute.textContent = s.controls.dormReroute ? "DORM REROUTE: ON (DARK)" : "DORM REROUTE: OFF (-5.5 kW)";
      this.valCharter.textContent = `TRUST ${Math.round(s.charterTrust)}%`;
      this.valCrewSpeed.textContent = s.crewSpeedFactor < 0.92 ? `${Math.round(s.crewSpeedFactor * 100)}% HYPOXIA FATIGUE` : "100% NOMINAL";
      this.valCrewSpeed.style.color = s.crewSpeedFactor < 0.92 ? "#f87171" : "#34d399";
      this.missionLog.textContent = s.lastLog;
    }
    setGaugeAlert(el, level) {
      el.classList.toggle("warn", level === "warn");
      el.classList.toggle("crit", level === "crit");
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.55,
      muteStorageKey: "red_dome_biosystem_muted"
    });
    audio.load({
      bgm: "assets/audio/mars_ambient.mp3",
      click: "assets/audio/sfx_click.wav",
      tick: "assets/audio/sfx_tick.wav",
      alert: "assets/audio/sfx_alert.wav",
      charter: "assets/audio/sfx_charter.wav",
      power: "assets/audio/sfx_power.wav",
      upgrade: "assets/audio/sfx_upgrade.wav",
      victory: "assets/audio/sfx_victory.wav",
      fail: "assets/audio/sfx_fail.wav"
    });
    let bgmStarted = false;
    const ensureAudioStarted = () => {
      audio.unlock();
      if (!bgmStarted) {
        bgmStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    };
    window.addEventListener("pointerdown", ensureAudioStarted, { once: true });
    let hud = null;
    const sim = new HabitatSim({
      onAlert: () => {
        audio.playSfx("alert", { minGapMs: 1200 });
      },
      onEvent: (ev) => {
        audio.playSfx("charter");
        hud?.showEventModal(ev);
      },
      onEnd: (victory, reason) => {
        audio.playSfx(victory ? "victory" : "fail");
        hud?.showEndModal(victory, reason);
      }
    });
    const scene = new HabitatScene();
    scene.attachSim(sim);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#140d12",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const startMission = () => {
      ensureAudioStarted();
      sim.reset(true);
      hud?.syncControlsFromSim();
      hud?.render();
    };
    const restartMission = () => {
      ensureAudioStarted();
      sim.reset(true);
      hud?.syncControlsFromSim();
      hud?.render();
    };
    hud = new HudController(sim, audio, startMission, restartMission);
    const hudLoop = () => {
      hud?.render();
      requestAnimationFrame(hudLoop);
    };
    requestAnimationFrame(hudLoop);
    const syncPublicState = () => ({
      screen: sim.state.screen,
      score: sim.state.score,
      lives: sim.state.crewAlive,
      sol: Number(sim.state.sol.toFixed(2)),
      o2Pct: Number(sim.state.o2Pct.toFixed(2)),
      co2Ppm: Math.round(sim.state.co2Ppm),
      waterL: Math.round(sim.state.waterL),
      batteryKwh: Math.round(sim.state.batteryKwh),
      morale: Math.round(sim.state.morale),
      weather: sim.state.weather,
      player: { x: 640, y: 360 }
    });
    window.game = {
      get state() {
        return syncPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud?.render();
      },
      pause() {
        sim.setControl("speed", 0);
        hud?.syncControlsFromSim();
      },
      resume() {
        sim.setControl("speed", 1);
        hud?.syncControlsFromSim();
      },
      startMission,
      restart: restartMission
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhoYnl0Zy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc2ltL0V2ZW50cy50cyIsICIuLi9zcmMvc2ltL0hhYml0YXRTaW0udHMiLCAiLi4vc3JjL3NjZW5lcy9IYWJpdGF0U2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IEhhYml0YXRTaW0gfSBmcm9tICcuL3NpbS9IYWJpdGF0U2ltJztcbmltcG9ydCB7IEhhYml0YXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0hhYml0YXRTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBjYW52YXMgbGFiZWxzXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IGxvYWQgZXJyb3JzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIC8vIEluaXRpYWxpemUgYXVkaW8gbWFuYWdlciAocHJlLWluc3RhbGxlZCBAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvKVxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgIG11dGVTdG9yYWdlS2V5OiAncmVkX2RvbWVfYmlvc3lzdGVtX211dGVkJyxcbiAgfSk7XG5cbiAgLy8gTG9hZCBhbWJpZW50IEJHTSBhbmQgY3Jpc3Agc3ludGhlc2l6ZWQgU0ZYXG4gIGF1ZGlvLmxvYWQoe1xuICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9tYXJzX2FtYmllbnQubXAzJyxcbiAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gICAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FsZXJ0LndhdicsXG4gICAgY2hhcnRlcjogJ2Fzc2V0cy9hdWRpby9zZnhfY2hhcnRlci53YXYnLFxuICAgIHBvd2VyOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3dlci53YXYnLFxuICAgIHVwZ3JhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3VwZ3JhZGUud2F2JyxcbiAgICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gICAgZmFpbDogJ2Fzc2V0cy9hdWRpby9zZnhfZmFpbC53YXYnLFxuICB9KTtcblxuICBsZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBjb25zdCBlbnN1cmVBdWRpb1N0YXJ0ZWQgPSAoKTogdm9pZCA9PiB7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCFiZ21TdGFydGVkKSB7XG4gICAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIGVuc3VyZUF1ZGlvU3RhcnRlZCwgeyBvbmNlOiB0cnVlIH0pO1xuXG4gIGxldCBodWQ6IEh1ZENvbnRyb2xsZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCBzaW0gPSBuZXcgSGFiaXRhdFNpbSh7XG4gICAgb25BbGVydDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnYWxlcnQnLCB7IG1pbkdhcE1zOiAxMjAwIH0pO1xuICAgIH0sXG4gICAgb25FdmVudDogKGV2KSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjaGFydGVyJyk7XG4gICAgICBodWQ/LnNob3dFdmVudE1vZGFsKGV2KTtcbiAgICB9LFxuICAgIG9uRW5kOiAodmljdG9yeSwgcmVhc29uKSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KHZpY3RvcnkgPyAndmljdG9yeScgOiAnZmFpbCcpO1xuICAgICAgaHVkPy5zaG93RW5kTW9kYWwodmljdG9yeSwgcmVhc29uKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBIYWJpdGF0U2NlbmUoKTtcbiAgc2NlbmUuYXR0YWNoU2ltKHNpbSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTQwZDEyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3RhcnRNaXNzaW9uID0gKCk6IHZvaWQgPT4ge1xuICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgIHNpbS5yZXNldCh0cnVlKTtcbiAgICBodWQ/LnN5bmNDb250cm9sc0Zyb21TaW0oKTtcbiAgICBodWQ/LnJlbmRlcigpO1xuICB9O1xuXG4gIGNvbnN0IHJlc3RhcnRNaXNzaW9uID0gKCk6IHZvaWQgPT4ge1xuICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgIHNpbS5yZXNldCh0cnVlKTtcbiAgICBodWQ/LnN5bmNDb250cm9sc0Zyb21TaW0oKTtcbiAgICBodWQ/LnJlbmRlcigpO1xuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgYXVkaW8sIHN0YXJ0TWlzc2lvbiwgcmVzdGFydE1pc3Npb24pO1xuXG4gIC8vIFN5bmMgSFVEIHNtb290aGx5IG9uIGFuaW1hdGlvbiBmcmFtZVxuICBjb25zdCBodWRMb29wID0gKCk6IHZvaWQgPT4ge1xuICAgIGh1ZD8ucmVuZGVyKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGh1ZExvb3ApO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoaHVkTG9vcCk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgdGVsZW1ldHJ5XG4gIGNvbnN0IHN5bmNQdWJsaWNTdGF0ZSA9ICgpID0+ICh7XG4gICAgc2NyZWVuOiBzaW0uc3RhdGUuc2NyZWVuLFxuICAgIHNjb3JlOiBzaW0uc3RhdGUuc2NvcmUsXG4gICAgbGl2ZXM6IHNpbS5zdGF0ZS5jcmV3QWxpdmUsXG4gICAgc29sOiBOdW1iZXIoc2ltLnN0YXRlLnNvbC50b0ZpeGVkKDIpKSxcbiAgICBvMlBjdDogTnVtYmVyKHNpbS5zdGF0ZS5vMlBjdC50b0ZpeGVkKDIpKSxcbiAgICBjbzJQcG06IE1hdGgucm91bmQoc2ltLnN0YXRlLmNvMlBwbSksXG4gICAgd2F0ZXJMOiBNYXRoLnJvdW5kKHNpbS5zdGF0ZS53YXRlckwpLFxuICAgIGJhdHRlcnlLd2g6IE1hdGgucm91bmQoc2ltLnN0YXRlLmJhdHRlcnlLd2gpLFxuICAgIG1vcmFsZTogTWF0aC5yb3VuZChzaW0uc3RhdGUubW9yYWxlKSxcbiAgICB3ZWF0aGVyOiBzaW0uc3RhdGUud2VhdGhlcixcbiAgICBwbGF5ZXI6IHsgeDogNjQwLCB5OiAzNjAgfSxcbiAgfSk7XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHN5bmNQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZD8ucmVuZGVyKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5zZXRDb250cm9sKCdzcGVlZCcsIDApO1xuICAgICAgaHVkPy5zeW5jQ29udHJvbHNGcm9tU2ltKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc2V0Q29udHJvbCgnc3BlZWQnLCAxKTtcbiAgICAgIGh1ZD8uc3luY0NvbnRyb2xzRnJvbVNpbSgpO1xuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uLFxuICAgIHJlc3RhcnQ6IHJlc3RhcnRNaXNzaW9uLFxuICB9O1xufVxuXG5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IENyaXNpc0V2ZW50LCBIYWJpdGF0U3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENyaXNpc0RlY2soKTogUmVjb3JkPHN0cmluZywgQ3Jpc2lzRXZlbnQ+IHtcbiAgcmV0dXJuIHtcbiAgICBzdG9ybV9wcmVwX3ZvdGU6IHtcbiAgICAgIGlkOiAnc3Rvcm1fcHJlcF92b3RlJyxcbiAgICAgIGtpbmQ6ICdjaGFydGVyJyxcbiAgICAgIHRpdGxlOiAnU29sIDcgQ2hhcnRlciBWb3RlOiBEdXN0IFN0b3JtIFByb3RvY29sJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnT3JiaXRhbCB0ZWxlbWV0cnkgY29uZmlybXMgYSAxNC1zb2wgZ2xvYmFsIGR1c3Qgc3Rvcm0gYXJyaXZlcyBvbiBTb2wgMTAuIFNvbGFyIG91dHB1dCB3aWxsIHBsdW5nZSBieSB1cCB0byA3OCUuIFRoZSBjcmV3IGFzc2VtYmx5IGRlbWFuZHMgYSB2b3RlIG9uIHByZS1zdG9ybSByYXRpb25pbmcgYW5kIHNoaWZ0IHNjaGVkdWxlcy4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjb21wcm9taXNlJyxcbiAgICAgICAgICBsYWJlbDogJ0NoYXJ0ZXIgQ29tcHJvbWlzZTogVm9sdW50YXJ5IDE1JSBSYXRpb24gVHJpbScsXG4gICAgICAgICAgdGFnOiAnQ0hBUlRFUiBWT1RFJyxcbiAgICAgICAgICBlZmZlY3RzVGV4dDogJys2MCBMIEhcdTIwODJPIHNhdmVkLCArMzUgcmF0aW9ucywgKzUlIENoYXJ0ZXIgVHJ1c3QsIC00JSBNb3JhbGUnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLndhdGVyTCA9IE1hdGgubWluKDYwMCwgcy53YXRlckwgKyA2MCk7XG4gICAgICAgICAgICBzLmZvb2RSYXRpb25zICs9IDM1O1xuICAgICAgICAgICAgcy5jaGFydGVyVHJ1c3QgPSBNYXRoLm1pbigxMDAsIHMuY2hhcnRlclRydXN0ICsgNSk7XG4gICAgICAgICAgICBzLm1vcmFsZSA9IE1hdGgubWF4KDAsIHMubW9yYWxlIC0gNCk7XG4gICAgICAgICAgICBzLnJhdGlvbkZhY3RvciA9IDAuODg7XG4gICAgICAgICAgICByZXR1cm4gJ0NyZXcgcmF0aWZpZWQgdGhlIFN0b3JtIENvbXByb21pc2UuIFdhdGVyIGFuZCBmb29kIHJlc2VydmVzIGJvbHN0ZXJlZC4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2RlY3JlZScsXG4gICAgICAgICAgbGFiZWw6ICdBdXRob3JpdGFyaWFuIERlY3JlZTogTWFuZGF0b3J5IERvdWJsZSBTaGlmdHMnLFxuICAgICAgICAgIHRhZzogJ09WRVJSSURFIFZPVEUnLFxuICAgICAgICAgIGVmZmVjdHNUZXh0OiAnKzQwIGtXaCBCYXR0ZXJ5IGNoYXJnZSAmICs4MCBMIEhcdTIwODJPLCAtMTglIE1vcmFsZSwgLTE2JSBUcnVzdCcsXG4gICAgICAgICAgYXBwbHk6IChzOiBIYWJpdGF0U3RhdGUpID0+IHtcbiAgICAgICAgICAgIHMuYmF0dGVyeUt3aCA9IE1hdGgubWluKHMuYmF0dGVyeU1heEt3aCwgcy5iYXR0ZXJ5S3doICsgNDApO1xuICAgICAgICAgICAgcy53YXRlckwgPSBNYXRoLm1pbig2MDAsIHMud2F0ZXJMICsgODApO1xuICAgICAgICAgICAgcy5tb3JhbGUgPSBNYXRoLm1heCgwLCBzLm1vcmFsZSAtIDE4KTtcbiAgICAgICAgICAgIHMuY2hhcnRlclRydXN0ID0gTWF0aC5tYXgoMCwgcy5jaGFydGVyVHJ1c3QgLSAxNik7XG4gICAgICAgICAgICByZXR1cm4gJ0NvbW1hbmRlciBieXBhc3NlZCB0aGUgQ2hhcnRlci4gUmVzZXJ2ZXMgdG9wcGVkIHVwLCBidXQgY3JldyByZXNlbnRtZW50IHNwaWtlZC4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3Bvd2VyX3N1cmdlJyxcbiAgICAgICAgICBsYWJlbDogJ1Bvd2VyIFN1cmdlOiBQcmUtY3V0IERvcm0gTGlnaHRpbmcgZm9yIENhcGFjaXRvcnMnLFxuICAgICAgICAgIHRhZzogJ0RPUk0gREFSS05FU1MnLFxuICAgICAgICAgIGVmZmVjdHNUZXh0OiAnRW5hYmxlcyBEb3JtIFJlcm91dGUgKC01LjUga1cpLCArMzAga1doIGNoYXJnZSwgLTEwJSBNb3JhbGUnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLmNvbnRyb2xzLmRvcm1SZXJvdXRlID0gdHJ1ZTtcbiAgICAgICAgICAgIHMuYmF0dGVyeUt3aCA9IE1hdGgubWluKHMuYmF0dGVyeU1heEt3aCwgcy5iYXR0ZXJ5S3doICsgMzApO1xuICAgICAgICAgICAgcy5tb3JhbGUgPSBNYXRoLm1heCgwLCBzLm1vcmFsZSAtIDEwKTtcbiAgICAgICAgICAgIHJldHVybiAnTGl2aW5nIHF1YXJ0ZXJzIHBsdW5nZWQgaW50byBsb3ctcG93ZXIgbW9kZSB0byBiYW5rIGVtZXJnZW5jeSBrV2guJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuXG4gICAgc2Fib3RhZ2Vfc3Rhc2g6IHtcbiAgICAgIGlkOiAnc2Fib3RhZ2Vfc3Rhc2gnLFxuICAgICAga2luZDogJ3NhYm90YWdlJyxcbiAgICAgIHRpdGxlOiAnU2Fib3RhZ2UgUm91bGV0dGU6IEhpZGRlbiBSZXNvdXJjZSBTdGFzaCcsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ01hc3MtYmFsYW5jZSB0ZWxlbWV0cnkgc2hvd3MgYW4gdW5leHBsYWluZWQgbGVhayEgU29tZW9uZSBhbW9uZyB0aGUgMTIgYXN0cm9uYXV0cyBpcyBzZWNyZXRseSBzaXBob25pbmcgd2F0ZXIgYW5kIE9cdTIwODIgY2FuaXN0ZXJzIGludG8gYSBoaWRkZW4gbG9ja2VyIHN0YXNoIG91dCBvZiBkdXN0LXN0b3JtIHBhbmljLicsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NoYXJ0ZXJfYXVkaXQnLFxuICAgICAgICAgIGxhYmVsOiAnQ2hhcnRlciBBdWRpdDogVHJhbnNwYXJlbnQgUGVlciBMb2NrZXIgQ2hlY2snLFxuICAgICAgICAgIHRhZzogJ0ZBSVIgUFJPQ0VTUycsXG4gICAgICAgICAgZWZmZWN0c1RleHQ6ICdTdG9wcyBsZWFrLCByZWNvdmVycyArNTUgTCBIXHUyMDgyTyAmICsyNSByYXRpb25zLCArNyUgTW9yYWxlLCArOCUgVHJ1c3QnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLnNhYm90YWdlQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBzLndhdGVyTCA9IE1hdGgubWluKDYwMCwgcy53YXRlckwgKyA1NSk7XG4gICAgICAgICAgICBzLmZvb2RSYXRpb25zICs9IDI1O1xuICAgICAgICAgICAgcy5tb3JhbGUgPSBNYXRoLm1pbigxMDAsIHMubW9yYWxlICsgNyk7XG4gICAgICAgICAgICBzLmNoYXJ0ZXJUcnVzdCA9IE1hdGgubWluKDEwMCwgcy5jaGFydGVyVHJ1c3QgKyA4KTtcbiAgICAgICAgICAgIHJldHVybiAnUGVlciBhdWRpdCB1bmNvdmVyZWQgdGhlIGhpZGRlbiBzdGFzaCBwZWFjZWZ1bGx5LiBDcmV3IHNvbGlkYXJpdHkgc3RyZW5ndGhlbmVkLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbG9ja2Rvd25fcmFpZCcsXG4gICAgICAgICAgbGFiZWw6ICdBdXRob3JpdGFyaWFuIExvY2tkb3duOiBJbW1lZGlhdGUgQnVuayBTd2VlcCcsXG4gICAgICAgICAgdGFnOiAnREVDUkVFJyxcbiAgICAgICAgICBlZmZlY3RzVGV4dDogJ1N0b3BzIGxlYWssIHJlY292ZXJzICs3NSBMIEhcdTIwODJPICYgKzEuMiUgT1x1MjA4MiwgLTE3JSBNb3JhbGUsIC0xNCUgVHJ1c3QnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLnNhYm90YWdlQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBzLndhdGVyTCA9IE1hdGgubWluKDYwMCwgcy53YXRlckwgKyA3NSk7XG4gICAgICAgICAgICBzLm8yUGN0ID0gTWF0aC5taW4oMjQsIHMubzJQY3QgKyAxLjIpO1xuICAgICAgICAgICAgcy5tb3JhbGUgPSBNYXRoLm1heCgwLCBzLm1vcmFsZSAtIDE3KTtcbiAgICAgICAgICAgIHMuY2hhcnRlclRydXN0ID0gTWF0aC5tYXgoMCwgcy5jaGFydGVyVHJ1c3QgLSAxNCk7XG4gICAgICAgICAgICByZXR1cm4gJ0xvY2tkb3duIHN3ZWVwIGNvbmZpc2NhdGVkIHRoZSBzdGFzaCBpbW1lZGlhdGVseSwgZnJhY3R1cmluZyBjcmV3IHRydXN0Lic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYW1uZXN0eV9yYXRpb25zJyxcbiAgICAgICAgICBsYWJlbDogJ05vLVF1ZXN0aW9ucyBBbW5lc3R5ICYgQ29tZm9ydCBSYXRpb25zJyxcbiAgICAgICAgICB0YWc6ICdDT05DSUxJQVRJT04nLFxuICAgICAgICAgIGVmZmVjdHNUZXh0OiAnU3RvcHMgbGVhaywgY29zdHMgMjUgcmF0aW9ucywgKzEyJSBNb3JhbGUsICs1JSBUcnVzdCcsXG4gICAgICAgICAgYXBwbHk6IChzOiBIYWJpdGF0U3RhdGUpID0+IHtcbiAgICAgICAgICAgIHMuc2Fib3RhZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICAgIHMuZm9vZFJhdGlvbnMgPSBNYXRoLm1heCgwLCBzLmZvb2RSYXRpb25zIC0gMjUpO1xuICAgICAgICAgICAgcy5tb3JhbGUgPSBNYXRoLm1pbigxMDAsIHMubW9yYWxlICsgMTIpO1xuICAgICAgICAgICAgcy5jaGFydGVyVHJ1c3QgPSBNYXRoLm1pbigxMDAsIHMuY2hhcnRlclRydXN0ICsgNSk7XG4gICAgICAgICAgICByZXR1cm4gJ0Fub255bW91cyByZXR1cm4gYmluIHJlY292ZXJlZCB0aGUgZ2VhcjsgY3JldyBtb3JhbGUgbGlmdGVkIGJ5IGVtcGF0aHkuJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuXG4gICAgbWlkX3N0b3JtX3ZvdGU6IHtcbiAgICAgIGlkOiAnbWlkX3N0b3JtX3ZvdGUnLFxuICAgICAga2luZDogJ2NoYXJ0ZXInLFxuICAgICAgdGl0bGU6ICdTb2wgMTYgQ3Jpc2lzIFZvdGU6IE1pZC1TdG9ybSBQb3dlciBBbGxvY2F0aW9uJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnU2l4IHNvbHMgaW50byB0aGUgZHVzdCBzdG9ybSwgc29sYXIgcGFuZWxzIGFyZSBjb2F0ZWQgaW4gY3JpbXNvbiBncml0LiBFbmdpbmVlcnMgd2FudCB0byBjdXQgZ3JlZW5ob3VzZSBncm93LWxpZ2h0czsgQm90YW5pc3RzIHdhcm4gY3JvcHMgd2lsbCBkaWUgd2l0aG91dCBwb3dlci4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdoeWJyaWRfY29tcHJvbWlzZScsXG4gICAgICAgICAgbGFiZWw6ICdDaGFydGVyIENvbXByb21pc2U6IEFsdGVybmF0aW5nIEJpby1TaGlmdCBDeWNsZScsXG4gICAgICAgICAgdGFnOiAnQ0hBUlRFUiBWT1RFJyxcbiAgICAgICAgICBlZmZlY3RzVGV4dDogJysyOCBrV2ggQmF0dGVyeSwgKzEwJSBDcm9wIEhlYWx0aCwgKzYlIENoYXJ0ZXIgVHJ1c3QnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLmJhdHRlcnlLd2ggPSBNYXRoLm1pbihzLmJhdHRlcnlNYXhLd2gsIHMuYmF0dGVyeUt3aCArIDI4KTtcbiAgICAgICAgICAgIHMuY3JvcEhlYWx0aCA9IE1hdGgubWluKDEwMCwgcy5jcm9wSGVhbHRoICsgMTApO1xuICAgICAgICAgICAgcy5jaGFydGVyVHJ1c3QgPSBNYXRoLm1pbigxMDAsIHMuY2hhcnRlclRydXN0ICsgNik7XG4gICAgICAgICAgICBzLm1vcmFsZSA9IE1hdGgubWluKDEwMCwgcy5tb3JhbGUgKyAzKTtcbiAgICAgICAgICAgIHJldHVybiAnRW5naW5lZXJzIGFuZCBCb3RhbmlzdHMgYWdyZWVkIG9uIHB1bHNlZCBncm93LWxpZ2h0cywgc3RhYmlsaXppbmcgYm90aCBncmlkcy4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2Rvcm1fYmxhY2tvdXQnLFxuICAgICAgICAgIGxhYmVsOiAnUG93ZXIgU3VyZ2U6IEN1dCBEb3JtIEhlYXRpbmcgJiBMaWdodHMnLFxuICAgICAgICAgIHRhZzogJ1BPV0VSIFNVUkdFJyxcbiAgICAgICAgICBlZmZlY3RzVGV4dDogJ0Rvcm0gUmVyb3V0ZSBPTiwgKzQ1IGtXaCBCYXR0ZXJ5LCAtMTQlIE1vcmFsZScsXG4gICAgICAgICAgYXBwbHk6IChzOiBIYWJpdGF0U3RhdGUpID0+IHtcbiAgICAgICAgICAgIHMuY29udHJvbHMuZG9ybVJlcm91dGUgPSB0cnVlO1xuICAgICAgICAgICAgcy5iYXR0ZXJ5S3doID0gTWF0aC5taW4ocy5iYXR0ZXJ5TWF4S3doLCBzLmJhdHRlcnlLd2ggKyA0NSk7XG4gICAgICAgICAgICBzLm1vcmFsZSA9IE1hdGgubWF4KDAsIHMubW9yYWxlIC0gMTQpO1xuICAgICAgICAgICAgcmV0dXJuICdEb3JtcyB3ZW50IGRhcmsgdG8ga2VlcCBTYWJhdGllciBhbmQgSHlkcm9wb25pY3Mgb25saW5lIHRocm91Z2ggdGhlIHN0b3JtLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnb3ZlcnJpZGVfYm9vc3QnLFxuICAgICAgICAgIGxhYmVsOiAnQXV0aG9yaXRhcmlhbiBEZWNyZWU6IE92ZXJjbG9jayBTYWJhdGllciAmIFNjcnViYmVycycsXG4gICAgICAgICAgdGFnOiAnT1ZFUlJJREUgVk9URScsXG4gICAgICAgICAgZWZmZWN0c1RleHQ6ICctNDUwIHBwbSBDT1x1MjA4MiwgKzEuNSUgT1x1MjA4MiwgKzQ1IEwgSFx1MjA4Mk8sIC0yMCUgTW9yYWxlLCAtMTUlIFRydXN0JyxcbiAgICAgICAgICBhcHBseTogKHM6IEhhYml0YXRTdGF0ZSkgPT4ge1xuICAgICAgICAgICAgcy5jbzJQcG0gPSBNYXRoLm1heCgzNTAsIHMuY28yUHBtIC0gNDUwKTtcbiAgICAgICAgICAgIHMubzJQY3QgPSBNYXRoLm1pbigyNCwgcy5vMlBjdCArIDEuNSk7XG4gICAgICAgICAgICBzLndhdGVyTCA9IE1hdGgubWluKDYwMCwgcy53YXRlckwgKyA0NSk7XG4gICAgICAgICAgICBzLm1vcmFsZSA9IE1hdGgubWF4KDAsIHMubW9yYWxlIC0gMjApO1xuICAgICAgICAgICAgcy5jaGFydGVyVHJ1c3QgPSBNYXRoLm1heCgwLCBzLmNoYXJ0ZXJUcnVzdCAtIDE1KTtcbiAgICAgICAgICAgIHJldHVybiAnRW1lcmdlbmN5IG92ZXJyaWRlIHB1cmdlZCBDT1x1MjA4MiBhbmQgcmVjeWNsZWQgd2F0ZXIsIHNwYXJraW5nIGFuZ3J5IHByb3Rlc3RzLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcblxuICAgIGZpbmFsX2NoYXJ0ZXJfYWNjb3JkOiB7XG4gICAgICBpZDogJ2ZpbmFsX2NoYXJ0ZXJfYWNjb3JkJyxcbiAgICAgIGtpbmQ6ICdjaGFydGVyJyxcbiAgICAgIHRpdGxlOiAnU29sIDI1IEFjY29yZDogUG9zdC1TdG9ybSBSZWNvdmVyeSBDaGFydGVyJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnVGhlIGR1c3Qgc3Rvcm0gaGFzIGZpbmFsbHkgY2xlYXJlZCBhbmQgc29sYXIgYXJyYXlzIGFyZSBzdXJnaW5nIGJhY2sgdG8gbGlmZSEgVGhlIGNyZXcgcHJvcG9zZXMgYSBwZXJtYW5lbnQgQ29sb255IENoYXJ0ZXIgYW1lbmRtZW50IHRvIHJlc3RvcmUgZnVsbCByYXRpb25zIGFuZCBjZWxlYnJhdGUuJyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncmF0aWZ5X2FjY29yZCcsXG4gICAgICAgICAgbGFiZWw6ICdSYXRpZnkgRnVsbC1SYXRpb24gUmVjb3ZlcnkgQ2hhcnRlcicsXG4gICAgICAgICAgdGFnOiAnQ0hBUlRFUiBWT1RFJyxcbiAgICAgICAgICBlZmZlY3RzVGV4dDogJ1Jlc3RvcmVzIGZ1bGwgcmF0aW9ucywgKzE1JSBNb3JhbGUsICsxMCUgVHJ1c3QsIERvcm0gUmVyb3V0ZSBPRkYnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLnJhdGlvbkZhY3RvciA9IDEuMDtcbiAgICAgICAgICAgIHMuY29udHJvbHMuZG9ybVJlcm91dGUgPSBmYWxzZTtcbiAgICAgICAgICAgIHMubW9yYWxlID0gTWF0aC5taW4oMTAwLCBzLm1vcmFsZSArIDE1KTtcbiAgICAgICAgICAgIHMuY2hhcnRlclRydXN0ID0gTWF0aC5taW4oMTAwLCBzLmNoYXJ0ZXJUcnVzdCArIDEwKTtcbiAgICAgICAgICAgIHJldHVybiAnRnVsbCByYXRpb25zIGFuZCB3YXJtIGRvcm0gbGlnaHRpbmcgcmVzdG9yZWQhIENyZXcgY2VsZWJyYXRlcyBjbGVhcmluZyBza2llcy4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NhdXRpb3VzX3Jlc2VydmUnLFxuICAgICAgICAgIGxhYmVsOiAnQ2F1dGlvdXMgQ2hhcnRlcjogQmFuayBTdXJwbHVzIEJlZm9yZSBDZWxlYnJhdGluZycsXG4gICAgICAgICAgdGFnOiAnUFJVREVOVCcsXG4gICAgICAgICAgZWZmZWN0c1RleHQ6ICcrNTAgTCBIXHUyMDgyTywgKzM1IGtXaCBCYXR0ZXJ5LCArNSUgTW9yYWxlLCArNCUgVHJ1c3QnLFxuICAgICAgICAgIGFwcGx5OiAoczogSGFiaXRhdFN0YXRlKSA9PiB7XG4gICAgICAgICAgICBzLndhdGVyTCA9IE1hdGgubWluKDYwMCwgcy53YXRlckwgKyA1MCk7XG4gICAgICAgICAgICBzLmJhdHRlcnlLd2ggPSBNYXRoLm1pbihzLmJhdHRlcnlNYXhLd2gsIHMuYmF0dGVyeUt3aCArIDM1KTtcbiAgICAgICAgICAgIHMubW9yYWxlID0gTWF0aC5taW4oMTAwLCBzLm1vcmFsZSArIDUpO1xuICAgICAgICAgICAgcy5jaGFydGVyVHJ1c3QgPSBNYXRoLm1pbigxMDAsIHMuY2hhcnRlclRydXN0ICsgNCk7XG4gICAgICAgICAgICByZXR1cm4gJ0NyZXcgdm90ZWQgdG8gdG9wIG9mZiByZXNlcnZlcyBmaXJzdCBmb3IgYSByb2NrLXNvbGlkIGZpbmFsIHN0cmV0Y2guJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IENyaXNpc0V2ZW50LCBIYWJpdGF0U3RhdGUsIFdlYXRoZXJTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGJ1aWxkQ3Jpc2lzRGVjayB9IGZyb20gJy4vRXZlbnRzJztcblxuLy8gMSBTb2wgPSA2IHJlYWwgc2Vjb25kcyBhdCAxeCBzcGVlZCAtPiAzMCBTb2xzID0gMyBtaW51dGVzIGF0IDF4ICg5MHMgYXQgMngpXG5leHBvcnQgY29uc3QgU0VDT05EU19QRVJfU09MID0gNi4wO1xuY29uc3QgU1RPUk1fV0FSTl9TT0wgPSA3O1xuY29uc3QgU1RPUk1fU1RBUlRfU09MID0gMTA7XG5jb25zdCBTVE9STV9FTkRfU09MID0gMjQ7IC8vIDE0LXNvbCBkdXN0IHN0b3JtIChTb2xzIDEwLi4yMyBpbmNsdXNpdmUpXG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25BbGVydD86IChtc2c6IHN0cmluZykgPT4gdm9pZDtcbiAgb25FdmVudD86IChldjogQ3Jpc2lzRXZlbnQpID0+IHZvaWQ7XG4gIG9uTG9nPzogKG1zZzogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkVuZD86ICh2aWN0b3J5OiBib29sZWFuLCByZWFzb246IHN0cmluZykgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEhhYml0YXRTaW0ge1xuICBwdWJsaWMgc3RhdGU6IEhhYml0YXRTdGF0ZTtcbiAgcHJpdmF0ZSBkZWNrOiBSZWNvcmQ8c3RyaW5nLCBDcmlzaXNFdmVudD47XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgbGFzdEFsZXJ0QXQgPSAtOTk7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MgPSB7fSkge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuZGVjayA9IGJ1aWxkQ3Jpc2lzRGVjaygpO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZUluaXRpYWxTdGF0ZSgpOiBIYWJpdGF0U3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgIGZhaWxSZWFzb246ICcnLFxuICAgICAgc29sOiAxLjAsXG4gICAgICBzb2xQcm9ncmVzczogMC4yNSwgLy8gU3RhcnQgaW4gTWFydGlhbiBtb3JuaW5nIHN1bmxpZ2h0XG4gICAgICB0YXJnZXRTb2xzOiAzMCxcblxuICAgICAgbzJQY3Q6IDIxLjAsXG4gICAgICBjbzJQcG06IDQ4MCxcbiAgICAgIGgyQnVmZmVyOiA1NSxcbiAgICAgIHdhdGVyTDogNDgwLFxuXG4gICAgICBjcm9wSGVhbHRoOiA5NixcbiAgICAgIGZvb2RSYXRpb25zOiAxODAsXG5cbiAgICAgIHdlYXRoZXI6ICdjbGVhcicsXG4gICAgICBzdG9ybUludGVuc2l0eTogMCxcbiAgICAgIHNvbGFyT3V0cHV0S3c6IDE4LjAsXG4gICAgICBwb3dlckRlbWFuZEt3OiAxMi4yLFxuICAgICAgbmV0UG93ZXJLdzogNS44LFxuICAgICAgYmF0dGVyeUt3aDogOTYsXG4gICAgICBiYXR0ZXJ5TWF4S3doOiAxMjAsXG4gICAgICBiYXR0ZXJ5VXBncmFkZXM6IDAsXG4gICAgICBicm93bm91dDogZmFsc2UsXG5cbiAgICAgIGNyZXdBbGl2ZTogMTIsXG4gICAgICBtb3JhbGU6IDg2LFxuICAgICAgY2hhcnRlclRydXN0OiA4NCxcbiAgICAgIGNyZXdTcGVlZEZhY3RvcjogMS4wLFxuICAgICAgcmF0aW9uRmFjdG9yOiAxLjAsXG4gICAgICBzYWJvdGFnZUFjdGl2ZTogZmFsc2UsXG5cbiAgICAgIGRlbHRhTzI6IDAsXG4gICAgICBkZWx0YUNvMjogMCxcbiAgICAgIGRlbHRhV2F0ZXI6IDAsXG5cbiAgICAgIGFjdGl2ZVdhcm5pbmdzOiBbXSxcbiAgICAgIGxhc3RMb2c6ICdTb2wgMTogQWxsIGRvbWUgc2VhbHMgbm9taW5hbC4gQ2xvc2VkLWxvb3AgbGlmZSBzdXBwb3J0IG9ubGluZS4nLFxuICAgICAgcGVuZGluZ0V2ZW50OiBudWxsLFxuICAgICAgdHJpZ2dlcmVkRXZlbnRJZHM6IFtdLFxuICAgICAgaHlwb3hpYVRpbWVyOiAwLFxuICAgICAgc2NvcmU6IDAsXG5cbiAgICAgIGNvbnRyb2xzOiB7XG4gICAgICAgIGVsZWN0cm9seXNpczogNTUsXG4gICAgICAgIHNhYmF0aWVyOiA1NSxcbiAgICAgICAgaHlkcm9wb25pY3M6IDY1LFxuICAgICAgICBkb3JtUmVyb3V0ZTogZmFsc2UsXG4gICAgICAgIHNwZWVkOiAxLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlc2V0KHN0YXJ0UGxheWluZyA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5kZWNrID0gYnVpbGRDcmlzaXNEZWNrKCk7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgdGhpcy5sYXN0QWxlcnRBdCA9IC05OTtcbiAgICBpZiAoc3RhcnRQbGF5aW5nKSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0Q29udHJvbDxLIGV4dGVuZHMga2V5b2YgSGFiaXRhdFN0YXRlWydjb250cm9scyddPihcbiAgICBrZXk6IEssXG4gICAgdmFsdWU6IEhhYml0YXRTdGF0ZVsnY29udHJvbHMnXVtLXVxuICApOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNvbnRyb2xzW2tleV0gPSB2YWx1ZTtcbiAgfVxuXG4gIHB1YmxpYyBleHBhbmRCYXR0ZXJ5KCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMuYmF0dGVyeVVwZ3JhZGVzID49IDMpIHJldHVybiBmYWxzZTtcbiAgICAvLyBDb3N0cyAyNSBrV2ggb2Ygc3RvcmVkIGVuZXJneSArIGNyZXcgZWZmb3J0IChyZXF1aXJlcyA+PSAzMCBrV2ggaW4gYmF0dGVyeSlcbiAgICBpZiAocy5iYXR0ZXJ5S3doIDwgMzApIHtcbiAgICAgIHRoaXMucHVzaExvZygnTmVlZCBhdCBsZWFzdCAzMCBrV2ggc3RvcmVkIHRvIGZhYnJpY2F0ZSAmIHdpcmUgYSBuZXcgYmF0dGVyeSByYWNrLicpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBzLmJhdHRlcnlLd2ggLT0gMjU7XG4gICAgcy5iYXR0ZXJ5VXBncmFkZXMgKz0gMTtcbiAgICBzLmJhdHRlcnlNYXhLd2ggKz0gNDA7XG4gICAgdGhpcy5wdXNoTG9nKGBCYXR0ZXJ5IGJhbmsgZXhwYW5kZWQgdG8gJHtzLmJhdHRlcnlNYXhLd2h9IGtXaCAoKzQwIGtXaCByYWNrIG9ubGluZSkuYCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVzb2x2ZUV2ZW50KGNob2ljZUlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAoIXMucGVuZGluZ0V2ZW50KSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2hvaWNlID0gcy5wZW5kaW5nRXZlbnQuY2hvaWNlcy5maW5kKChjKSA9PiBjLmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFjaG9pY2UpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBzdW1tYXJ5ID0gY2hvaWNlLmFwcGx5KHMpO1xuICAgIHMucGVuZGluZ0V2ZW50ID0gbnVsbDtcbiAgICB0aGlzLnB1c2hMb2coc3VtbWFyeSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc3RlcChyYXdEdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHMucGVuZGluZ0V2ZW50KSByZXR1cm47IC8vIFBhdXNlIHNpbXVsYXRpb24gd2hpbGUgcGxheWVyIHJlc29sdmVzIENoYXJ0ZXIgVm90ZSAvIFNhYm90YWdlXG4gICAgaWYgKHMuY29udHJvbHMuc3BlZWQgPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4ocmF3RHRTZWNvbmRzLCAwLjEpICogcy5jb250cm9scy5zcGVlZDtcbiAgICBjb25zdCBkU29sID0gZHQgLyBTRUNPTkRTX1BFUl9TT0w7XG4gICAgY29uc3QgcHJldlNvbEludCA9IE1hdGguZmxvb3Iocy5zb2wpO1xuICAgIHMuc29sICs9IGRTb2w7XG4gICAgcy5zb2xQcm9ncmVzcyA9IChzLnNvbFByb2dyZXNzICsgZFNvbCkgJSAxLjA7XG5cbiAgICAvLyAxLiBXZWF0aGVyICYgTWFydGlhbiBEdXN0IFN0b3JtIChTb2xzIDEwLi4yMyA9IDE0LXNvbCBzdG9ybSlcbiAgICBjb25zdCBzb2xJbnQgPSBNYXRoLmZsb29yKHMuc29sKTtcbiAgICBsZXQgd2VhdGhlcjogV2VhdGhlclN0YXRlID0gJ2NsZWFyJztcbiAgICBsZXQgdGFyZ2V0U3Rvcm0gPSAwO1xuICAgIGlmIChzb2xJbnQgPj0gU1RPUk1fU1RBUlRfU09MICYmIHNvbEludCA8IFNUT1JNX0VORF9TT0wpIHtcbiAgICAgIHdlYXRoZXIgPSAnc3Rvcm0nO1xuICAgICAgLy8gUGVha3MgaW4gbWlkZGxlIG9mIHRoZSAxNC1zb2wgZHVzdCBzdG9ybSAoMC42OCB0byAwLjgyIHNvbGFyIHJlZHVjdGlvbilcbiAgICAgIGNvbnN0IG1pZCA9IChzLnNvbCAtIFNUT1JNX1NUQVJUX1NPTCkgLyAoU1RPUk1fRU5EX1NPTCAtIFNUT1JNX1NUQVJUX1NPTCk7XG4gICAgICB0YXJnZXRTdG9ybSA9IDAuNjUgKyAwLjE3ICogTWF0aC5zaW4obWlkICogTWF0aC5QSSk7XG4gICAgfSBlbHNlIGlmIChzb2xJbnQgPj0gU1RPUk1fV0FSTl9TT0wgJiYgc29sSW50IDwgU1RPUk1fU1RBUlRfU09MKSB7XG4gICAgICB3ZWF0aGVyID0gJ3dhcm5pbmcnO1xuICAgICAgdGFyZ2V0U3Rvcm0gPSAwLjEyO1xuICAgIH1cbiAgICBzLndlYXRoZXIgPSB3ZWF0aGVyO1xuICAgIHMuc3Rvcm1JbnRlbnNpdHkgKz0gKHRhcmdldFN0b3JtIC0gcy5zdG9ybUludGVuc2l0eSkgKiBNYXRoLm1pbigxLCBkdCAqIDEuNCk7XG5cbiAgICAvLyAyLiBTb2xhciBQb3dlciBHZW5lcmF0aW9uIChNYXJ0aWFuIGRheWxpZ2h0IGN1cnZlKVxuICAgIC8vIERheWxpZ2h0IHNwYW5zIHNvbFByb2dyZXNzIDAuMTIuLjAuODggd2l0aCBzbW9vdGggc2luZSBwZWFrOyBhbWJpZW50IGRpZmZ1c2UgbGlnaHQga2VlcHMgbWluID4gMFxuICAgIGNvbnN0IHN1bkFuZ2xlID0gTWF0aC5zaW4ocy5zb2xQcm9ncmVzcyAqIE1hdGguUEkpO1xuICAgIGNvbnN0IGNsZWFyU29sYXJLdyA9IDQuMCArIDI1LjAgKiBNYXRoLnBvdyhNYXRoLm1heCgwLCBzdW5BbmdsZSksIDEuMzUpO1xuICAgIHMuc29sYXJPdXRwdXRLdyA9IGNsZWFyU29sYXJLdyAqICgxLjAgLSBzLnN0b3JtSW50ZW5zaXR5ICogMC44OCk7XG5cbiAgICAvLyAzLiBQb3dlciBEZW1hbmQgJiBCcm93bm91dCBQaHlzaWNzXG4gICAgY29uc3QgZWxlY1JhdGUgPSBzLmNvbnRyb2xzLmVsZWN0cm9seXNpcyAvIDEwMDtcbiAgICBjb25zdCBzYWJhUmF0ZSA9IHMuY29udHJvbHMuc2FiYXRpZXIgLyAxMDA7XG4gICAgY29uc3QgaHlkcm9SYXRlID0gcy5jb250cm9scy5oeWRyb3BvbmljcyAvIDEwMDtcblxuICAgIGNvbnN0IGJhc2VIYWJpdGF0S3cgPSBzLmNvbnRyb2xzLmRvcm1SZXJvdXRlID8gMS44IDogNy4zOyAvLyBEb3JtIHJlcm91dGUgc2F2ZXMgNS41IGtXXG4gICAgY29uc3QgZWxlY0t3ID0gZWxlY1JhdGUgKiA2Ljg7XG4gICAgY29uc3Qgc2FiYUt3ID0gc2FiYVJhdGUgKiAzLjg7XG4gICAgY29uc3QgaHlkcm9LdyA9IGh5ZHJvUmF0ZSAqIDUuMjtcblxuICAgIHMucG93ZXJEZW1hbmRLdyA9IGJhc2VIYWJpdGF0S3cgKyBlbGVjS3cgKyBzYWJhS3cgKyBoeWRyb0t3O1xuICAgIHMubmV0UG93ZXJLdyA9IHMuc29sYXJPdXRwdXRLdyAtIHMucG93ZXJEZW1hbmRLdztcblxuICAgIC8vIEJhdHRlcnkgc3RvcmFnZSBpbnRlZ3JhdGlvbiAoMSBTb2wgPSAyNC42IE1hcnRpYW4gaG91cnMsIHNjYWxlZCB0byBrV2gvc29sIGZvciByZWFkYWJpbGl0eSlcbiAgICBjb25zdCBkS3doID0gcy5uZXRQb3dlckt3ICogKGRTb2wgKiAxMC41KTtcbiAgICBzLmJhdHRlcnlLd2ggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihzLmJhdHRlcnlNYXhLd2gsIHMuYmF0dGVyeUt3aCArIGRLd2gpKTtcbiAgICBzLmJyb3dub3V0ID0gcy5iYXR0ZXJ5S3doIDw9IDAuMiAmJiBzLm5ldFBvd2VyS3cgPCAtMC4xO1xuXG4gICAgLy8gUG93ZXIgdGhyb3R0bGUgZmFjdG9yIGlmIGluIGJyb3dub3V0XG4gICAgY29uc3QgcG93ZXJGYWN0b3IgPSBzLmJyb3dub3V0XG4gICAgICA/IE1hdGgubWF4KDAuMiwgcy5zb2xhck91dHB1dEt3IC8gTWF0aC5tYXgoMSwgcy5wb3dlckRlbWFuZEt3KSlcbiAgICAgIDogMS4wO1xuXG4gICAgLy8gNC4gU3RvaWNoaW9tZXRyaWMgQ2hlbWlzdHJ5ICYgQmlvbG9neSBSYXRlcyAocGVyIFNvbClcbiAgICAvLyBDcmV3ICgxMiBhc3Ryb25hdXRzKTogLTMuMiUgTzIvc29sLCArNzIwIHBwbSBDTzIvc29sLCAtMzYgTCB3YXRlci9zb2wgKDMwTCByZWNvdmVyYWJsZSB2aWEgdXJpbmUvY29uZGVuc2F0ZSwgbmV0IC0zNiBiZWZvcmUgU2FiYXRpZXIpXG4gICAgY29uc3QgY3Jld08yVXNlID0gMy4yO1xuICAgIGNvbnN0IGNyZXdDbzJHZW4gPSA3NDA7XG4gICAgY29uc3QgY3Jld1dhdGVyTmV0VXNlID0gMzI7IC8vIE5ldCB3YXRlciBsb3N0IGJlZm9yZSBTYWJhdGllciByZWN5Y2xpbmdcbiAgICBjb25zdCBjcmV3Rm9vZFVzZSA9IDEyICogcy5yYXRpb25GYWN0b3I7XG5cbiAgICAvLyBFbGVjdHJvbHlzaXM6IDJIMk8gLT4gMkgyICsgTzJcbiAgICBjb25zdCB3YXRlckF2YWlsRmFjdG9yID0gcy53YXRlckwgPiAyMCA/IDEuMCA6IE1hdGgubWF4KDAuMSwgcy53YXRlckwgLyAyMCk7XG4gICAgY29uc3QgZWZmRWxlYyA9IGVsZWNSYXRlICogcG93ZXJGYWN0b3IgKiB3YXRlckF2YWlsRmFjdG9yO1xuICAgIGNvbnN0IGVsZWNPMkdlbiA9IGVmZkVsZWMgKiAzLjY7ICAgICAgICAvLyB1cCB0byArMy42JSBPMi9zb2xcbiAgICBjb25zdCBlbGVjV2F0ZXJVc2UgPSBlZmZFbGVjICogMzQ7ICAgICAgLy8gdXAgdG8gLTM0IEwvc29sXG4gICAgY29uc3QgZWxlY0gyR2VuID0gZWZmRWxlYyAqIDc1OyAgICAgICAgIC8vIGZlZWRzIFNhYmF0aWVyXG5cbiAgICAvLyBIMiBCdWZmZXIgY29ubmVjdHMgRWxlY3Ryb2x5c2lzIC0+IFNhYmF0aWVyIHN0b2ljaGlvbWV0cmljYWxseVxuICAgIGNvbnN0IHNhYmFIMk5lZWQgPSBzYWJhUmF0ZSAqIHBvd2VyRmFjdG9yICogNzA7XG4gICAgY29uc3QgaDJBdmFpbFJhdGlvID0gc2FiYUgyTmVlZCA+IDAuMDEgPyBNYXRoLm1pbigxLjAsIChzLmgyQnVmZmVyICsgZWxlY0gyR2VuICogZFNvbCkgLyBNYXRoLm1heCgxLCBzYWJhSDJOZWVkICogZFNvbCAqIDQgKyA4KSkgOiAxLjA7XG4gICAgY29uc3QgY28yQXZhaWxSYXRpbyA9IE1hdGgubWluKDEuMCwgTWF0aC5tYXgoMC4xNSwgKHMuY28yUHBtIC0gMjYwKSAvIDMwMCkpO1xuICAgIGNvbnN0IGVmZlNhYmEgPSBzYWJhUmF0ZSAqIHBvd2VyRmFjdG9yICogaDJBdmFpbFJhdGlvICogY28yQXZhaWxSYXRpbztcblxuICAgIGNvbnN0IHNhYmFDbzJTY3J1YiA9IGVmZlNhYmEgKiA3NjA7ICAgICAvLyB1cCB0byAtNzYwIHBwbSBDTzIvc29sXG4gICAgY29uc3Qgc2FiYVdhdGVyR2VuID0gZWZmU2FiYSAqIDY2OyAgICAgIC8vIHVwIHRvICs2NiBML3NvbCByZWN5Y2xlZCB3YXRlciFcbiAgICBjb25zdCBzYWJhSDJVc2UgPSBlZmZTYWJhICogNzA7XG5cbiAgICBzLmgyQnVmZmVyID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzLmgyQnVmZmVyICsgKGVsZWNIMkdlbiAtIHNhYmFIMlVzZSkgKiBkU29sKSk7XG5cbiAgICAvLyBCaW9sb2d5IChIeWRyb3Bvbmljcyk6IENPMiArIEgyTyArIExpZ2h0IC0+IE8yICsgRm9vZFxuICAgIC8vIENyb3BzIHRocml2ZSB3aGVuIGh5ZHJvcG9uaWNzID49IDMwJSwgd2F0ZXIgPiAxMDBMLCBDTzIgPiAzMjBwcG0sIGFuZCBub3QgaW4gYnJvd25vdXRcbiAgICBjb25zdCBjcm9wU3VwcG9ydCA9XG4gICAgICBoeWRyb1JhdGUgPiAwLjE1ICYmIHMud2F0ZXJMID4gODAgJiYgcy5jbzJQcG0gPiAyODAgJiYgIXMuYnJvd25vdXQgPyAxIDogLTE7XG4gICAgY29uc3QgY3JvcFRhcmdldERlbHRhID0gY3JvcFN1cHBvcnQgPiAwID8gMTIgKiBoeWRyb1JhdGUgOiAtMjI7XG4gICAgcy5jcm9wSGVhbHRoID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDEwMCwgcy5jcm9wSGVhbHRoICsgY3JvcFRhcmdldERlbHRhICogZFNvbCkpO1xuXG4gICAgY29uc3QgZWZmSHlkcm8gPSBoeWRyb1JhdGUgKiBwb3dlckZhY3RvciAqIChzLmNyb3BIZWFsdGggLyAxMDApICogd2F0ZXJBdmFpbEZhY3RvcjtcbiAgICBjb25zdCBoeWRyb08yR2VuID0gZWZmSHlkcm8gKiAyLjQ7ICAgICAgLy8gdXAgdG8gKzIuNCUgTzIvc29sXG4gICAgY29uc3QgaHlkcm9DbzJTY3J1YiA9IGVmZkh5ZHJvICogNTIwOyAgIC8vIHVwIHRvIC01MjAgcHBtIENPMi9zb2xcbiAgICBjb25zdCBoeWRyb1dhdGVyVXNlID0gZWZmSHlkcm8gKiAxNjsgICAgLy8gdXAgdG8gLTE2IEwvc29sXG4gICAgY29uc3QgaHlkcm9Gb29kR2VuID0gZWZmSHlkcm8gKiAxOTsgICAgIC8vIHVwIHRvICsxOSByYXRpb25zL3NvbFxuXG4gICAgLy8gU2Fib3RhZ2Ugc2VjcmV0IGxlYWsgaWYgYWN0aXZlXG4gICAgY29uc3Qgc2FiV2F0ZXJMZWFrID0gcy5zYWJvdGFnZUFjdGl2ZSA/IDE4IDogMDtcbiAgICBjb25zdCBzYWJGb29kTGVhayA9IHMuc2Fib3RhZ2VBY3RpdmUgPyA1IDogMDtcbiAgICBjb25zdCBzYWJPMkxlYWsgPSBzLnNhYm90YWdlQWN0aXZlID8gMC41NSA6IDA7XG5cbiAgICAvLyBOZXQgY2xvc2VkLWxvb3AgZGVsdGFzIHBlciBTb2xcbiAgICBzLmRlbHRhTzIgPSBlbGVjTzJHZW4gKyBoeWRyb08yR2VuIC0gY3Jld08yVXNlIC0gc2FiTzJMZWFrO1xuICAgIHMuZGVsdGFDbzIgPSBjcmV3Q28yR2VuIC0gc2FiYUNvMlNjcnViIC0gaHlkcm9DbzJTY3J1YjtcbiAgICBzLmRlbHRhV2F0ZXIgPSBzYWJhV2F0ZXJHZW4gLSBjcmV3V2F0ZXJOZXRVc2UgLSBlbGVjV2F0ZXJVc2UgLSBoeWRyb1dhdGVyVXNlIC0gc2FiV2F0ZXJMZWFrO1xuICAgIGNvbnN0IGRlbHRhRm9vZCA9IGh5ZHJvRm9vZEdlbiAtIGNyZXdGb29kVXNlIC0gc2FiRm9vZExlYWs7XG5cbiAgICBzLm8yUGN0ID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDI2LCBzLm8yUGN0ICsgcy5kZWx0YU8yICogZFNvbCkpO1xuICAgIHMuY28yUHBtID0gTWF0aC5tYXgoMjUwLCBNYXRoLm1pbig2MDAwLCBzLmNvMlBwbSArIHMuZGVsdGFDbzIgKiBkU29sKSk7XG4gICAgcy53YXRlckwgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig2MDAsIHMud2F0ZXJMICsgcy5kZWx0YVdhdGVyICogZFNvbCkpO1xuICAgIHMuZm9vZFJhdGlvbnMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig0MDAsIHMuZm9vZFJhdGlvbnMgKyBkZWx0YUZvb2QgKiBkU29sKSk7XG5cbiAgICAvLyA1LiBDcmV3IEZhdGlndWUgKE8yIERlcGxldGlvbikgJiBNb3JhbGUgRHluYW1pY3NcbiAgICBpZiAocy5vMlBjdCA8IDE4LjUpIHtcbiAgICAgIGNvbnN0IHNldmVyaXR5ID0gTWF0aC5taW4oMSwgKDE4LjUgLSBzLm8yUGN0KSAvIDQuMCk7XG4gICAgICBzLmNyZXdTcGVlZEZhY3RvciA9IE1hdGgubWF4KDAuMzUsIDEuMCAtIHNldmVyaXR5ICogMC42NSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuY3Jld1NwZWVkRmFjdG9yID0gMS4wO1xuICAgIH1cblxuICAgIGxldCBtb3JhbGVEZWx0YSA9IDEuODsgLy8gQmFzZWxpbmUgc3RlYWR5IHJlY292ZXJ5IHdoZW4gbGlmZSBzdXBwb3J0IGlzIGhlYWx0aHlcbiAgICBpZiAocy5jb250cm9scy5kb3JtUmVyb3V0ZSkgbW9yYWxlRGVsdGEgLT0gNi41O1xuICAgIGlmIChzLmJyb3dub3V0KSBtb3JhbGVEZWx0YSAtPSA5LjA7XG4gICAgaWYgKHMubzJQY3QgPCAxOC41KSBtb3JhbGVEZWx0YSAtPSA3LjU7XG4gICAgaWYgKHMuY28yUHBtID4gMTUwMCkgbW9yYWxlRGVsdGEgLT0gNi41O1xuICAgIGlmIChzLndhdGVyTCA8IDEyMCkgbW9yYWxlRGVsdGEgLT0gNS4wO1xuICAgIGlmIChzLmZvb2RSYXRpb25zIDwgMjApIG1vcmFsZURlbHRhIC09IDguMDtcbiAgICBpZiAocy5jcm9wSGVhbHRoID4gODAgJiYgaHlkcm9SYXRlID49IDAuNCkgbW9yYWxlRGVsdGEgKz0gMS42OyAvLyBHcmVlbiBkb21lIGJpb3BoaWxpYSBib251cyFcbiAgICBpZiAocy53ZWF0aGVyID09PSAnc3Rvcm0nKSBtb3JhbGVEZWx0YSAtPSAxLjI7XG5cbiAgICBzLm1vcmFsZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgcy5tb3JhbGUgKyBtb3JhbGVEZWx0YSAqIGRTb2wpKTtcblxuICAgIC8vIDYuIFdhcm5pbmdzICYgQ3JpdGljYWwgRmFpbHVyZSBUaW1lcnNcbiAgICBjb25zdCB3YXJuaW5nczogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAocy5vMlBjdCA8IDE4LjUpIHdhcm5pbmdzLnB1c2goJ0xPVyBPXHUyMDgyIFx1MjAxNCBDUkVXIEZBVElHVUUnKTtcbiAgICBpZiAocy5jbzJQcG0gPiAxNTAwKSB3YXJuaW5ncy5wdXNoKCdISUdIIENPXHUyMDgyIFx1MjAxNCBTQ1JVQkJFUiBORUVERUQnKTtcbiAgICBpZiAocy53YXRlckwgPCAxNDApIHdhcm5pbmdzLnB1c2goJ0xPVyBXQVRFUiBcdTIwMTQgQk9PU1QgU0FCQVRJRVInKTtcbiAgICBpZiAocy5icm93bm91dCkgd2FybmluZ3MucHVzaCgnUE9XRVIgQlJPV05PVVQgXHUyMDE0IFJFUk9VVEUgRE9STVMnKTtcbiAgICBpZiAocy5jb250cm9scy5kb3JtUmVyb3V0ZSkgd2FybmluZ3MucHVzaCgnRE9STVMgSU4gREFSS05FU1MgKC1NT1JBTEUpJyk7XG4gICAgaWYgKHMuc2Fib3RhZ2VBY3RpdmUpIHdhcm5pbmdzLnB1c2goJ1VORVhQTEFJTkVEIFJFU09VUkNFIERSQUlOJyk7XG4gICAgaWYgKHMubW9yYWxlIDwgMzApIHdhcm5pbmdzLnB1c2goJ0xPVyBNT1JBTEUgXHUyMDE0IE1VVElOWSBSSVNLJyk7XG4gICAgcy5hY3RpdmVXYXJuaW5ncyA9IHdhcm5pbmdzO1xuXG4gICAgaWYgKHdhcm5pbmdzLmxlbmd0aCA+IDAgJiYgcy5zb2wgLSB0aGlzLmxhc3RBbGVydEF0ID4gMS44KSB7XG4gICAgICB0aGlzLmxhc3RBbGVydEF0ID0gcy5zb2w7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkFsZXJ0Py4od2FybmluZ3NbMF0pO1xuICAgIH1cblxuICAgIC8vIENyaXRpY2FsIGh5cG94aWEgLyBDTzIgdG94aWNpdHkgY2hlY2tcbiAgICBpZiAocy5vMlBjdCA8PSAxNC4yIHx8IHMuY28yUHBtID49IDQ1MDApIHtcbiAgICAgIHMuaHlwb3hpYVRpbWVyICs9IGR0O1xuICAgIH0gZWxzZSB7XG4gICAgICBzLmh5cG94aWFUaW1lciA9IE1hdGgubWF4KDAsIHMuaHlwb3hpYVRpbWVyIC0gZHQgKiAxLjUpO1xuICAgIH1cblxuICAgIC8vIDcuIFNjaGVkdWxlZCBTb2wgTG9ncyAmIENpdmljcyAvIFNhYm90YWdlIEV2ZW50c1xuICAgIGlmIChNYXRoLmZsb29yKHMuc29sKSA+IHByZXZTb2xJbnQpIHtcbiAgICAgIHRoaXMub25OZXdTb2woTWF0aC5mbG9vcihzLnNvbCkpO1xuICAgIH1cblxuICAgIC8vIDguIFNjb3JlIGNvbXB1dGF0aW9uXG4gICAgcy5zY29yZSA9IE1hdGgucm91bmQoXG4gICAgICAocy5zb2wgLSAxKSAqIDEyMCArXG4gICAgICAgIHMubW9yYWxlICogMTAgK1xuICAgICAgICBzLmNoYXJ0ZXJUcnVzdCAqIDggK1xuICAgICAgICBzLmNyb3BIZWFsdGggKiA0ICtcbiAgICAgICAgcy5iYXR0ZXJ5VXBncmFkZXMgKiAxNTBcbiAgICApO1xuXG4gICAgLy8gOS4gV2luIC8gTG9zcyBDaGVja3NcbiAgICBpZiAocy5oeXBveGlhVGltZXIgPj0gNC41KSB7XG4gICAgICBjb25zdCBjYXVzZSA9XG4gICAgICAgIHMubzJQY3QgPD0gMTQuMlxuICAgICAgICAgID8gJ0NhdGFzdHJvcGhpYyBPeHlnZW4gRGVwbGV0aW9uOiBBdG1vc3BoZXJlIGRyb3BwZWQgYmVsb3cgYnJlYXRoYWJsZSB0aHJlc2hvbGQuJ1xuICAgICAgICAgIDogJ0FjdXRlIENPXHUyMDgyIFRveGljaXR5OiBVbnNjcnViYmVkIGNhcmJvbiBkaW94aWRlIG92ZXJ3aGVsbWVkIGxpZmUgc3VwcG9ydC4nO1xuICAgICAgdGhpcy5maW5pc2hNaXNzaW9uKGZhbHNlLCBjYXVzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzLm1vcmFsZSA8PSAwLjEpIHtcbiAgICAgIHRoaXMuZmluaXNoTWlzc2lvbihcbiAgICAgICAgZmFsc2UsXG4gICAgICAgICdDb2xvbnkgQ2hhcnRlciBDb2xsYXBzZTogQ3JldyBtb3JhbGUgaGl0IHplcm8gYW5kIG11dGlueSBlbmRlZCBjb21tYW5kLidcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzLndhdGVyTCA8PSAwLjEgJiYgcy5mb29kUmF0aW9ucyA8PSAwLjEpIHtcbiAgICAgIHRoaXMuZmluaXNoTWlzc2lvbihcbiAgICAgICAgZmFsc2UsXG4gICAgICAgICdDbG9zZWQtTG9vcCBCcmVha2Rvd246IEJvdGggd2F0ZXIgYW5kIGZvb2QgcmVzZXJ2ZXMgZXhoYXVzdGVkLidcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzLnNvbCA+PSBzLnRhcmdldFNvbHMgKyAwLjAxKSB7XG4gICAgICBzLnNvbCA9IHMudGFyZ2V0U29scztcbiAgICAgIHRoaXMuZmluaXNoTWlzc2lvbihcbiAgICAgICAgdHJ1ZSxcbiAgICAgICAgJ0FsbCAxMiBhc3Ryb25hdXRzIHN1cnZpdmVkIDMwIFNvbHMgYW5kIHRoZSAxNC1kYXkgTWFydGlhbiBkdXN0IHN0b3JtIHdpdGggY2xvc2VkLWxvb3AgbGlmZSBzdXBwb3J0IGludGFjdCEnXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25OZXdTb2woc29sTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAoc29sTnVtID09PSA3KSB7XG4gICAgICB0aGlzLnB1c2hMb2coJ1NvbCA3OiBPcmJpdGFsIHJhZGFyIGRldGVjdHMgYSBtYXNzaXZlIGR1c3Qgc3Rvcm0gZm9ybWluZyEgRXhwYW5kIGJhdHRlcmllcy4nKTtcbiAgICAgIHRoaXMudHJpZ2dlckV2ZW50KCdzdG9ybV9wcmVwX3ZvdGUnKTtcbiAgICB9IGVsc2UgaWYgKHNvbE51bSA9PT0gMTApIHtcbiAgICAgIHRoaXMucHVzaExvZygnU29sIDEwOiAxNC1TT0wgRFVTVCBTVE9STSBIQVMgQVJSSVZFRCEgU29sYXIgb3V0cHV0IHBsdW1tZXRpbmcuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkFsZXJ0Py4oJzE0LVNPTCBEVVNUIFNUT1JNIEFSUklWRUQgXHUyMDE0IFNPTEFSIERST1BQSU5HJyk7XG4gICAgfSBlbHNlIGlmIChzb2xOdW0gPT09IDEzKSB7XG4gICAgICBzLnNhYm90YWdlQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMucHVzaExvZygnU29sIDEzOiBUZWxlbWV0cnkgYW5vbWFseSEgVW5leHBsYWluZWQgd2F0ZXIgJiByYXRpb24gbG9zcyBkZXRlY3RlZC4nKTtcbiAgICAgIHRoaXMudHJpZ2dlckV2ZW50KCdzYWJvdGFnZV9zdGFzaCcpO1xuICAgIH0gZWxzZSBpZiAoc29sTnVtID09PSAxNikge1xuICAgICAgdGhpcy50cmlnZ2VyRXZlbnQoJ21pZF9zdG9ybV92b3RlJyk7XG4gICAgfSBlbHNlIGlmIChzb2xOdW0gPT09IDI0KSB7XG4gICAgICB0aGlzLnB1c2hMb2coJ1NvbCAyNDogU2tpZXMgY2xlYXJpbmchIFNvbGFyIGFycmF5cyByZWNvdmVyaW5nIHRvIGZ1bGwgTWFydGlhbiBkYXlsaWdodC4nKTtcbiAgICB9IGVsc2UgaWYgKHNvbE51bSA9PT0gMjUpIHtcbiAgICAgIHRoaXMudHJpZ2dlckV2ZW50KCdmaW5hbF9jaGFydGVyX2FjY29yZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckV2ZW50KGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAocy50cmlnZ2VyZWRFdmVudElkcy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICBjb25zdCBldiA9IHRoaXMuZGVja1tpZF07XG4gICAgaWYgKCFldikgcmV0dXJuO1xuICAgIHMudHJpZ2dlcmVkRXZlbnRJZHMucHVzaChpZCk7XG4gICAgcy5wZW5kaW5nRXZlbnQgPSBldjtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkV2ZW50Py4oZXYpO1xuICB9XG5cbiAgcHJpdmF0ZSBwdXNoTG9nKG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5sYXN0TG9nID0gbXNnO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uTG9nPy4obXNnKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoTWlzc2lvbih2aWN0b3J5OiBib29sZWFuLCByZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBzLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHMuZmFpbFJlYXNvbiA9IHJlYXNvbjtcbiAgICBpZiAodmljdG9yeSkge1xuICAgICAgcy5zY29yZSArPSAxMDAwO1xuICAgIH1cbiAgICB0aGlzLmNhbGxiYWNrcy5vbkVuZD8uKHZpY3RvcnksIHJlYXNvbik7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBIYWJpdGF0U2ltIH0gZnJvbSAnLi4vc2ltL0hhYml0YXRTaW0nO1xuXG5pbnRlcmZhY2UgQ3Jld0FnZW50IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBiYXk6ICdncmVlbmhvdXNlJyB8ICdyZWFjdG9yJyB8ICdkb3JtX2xvdycgfCAnZG9ybV9oaWdoJztcbiAgbm9ybVg6IG51bWJlcjsgLy8gMC4uMSB3aXRoaW4gYmF5IHdhbGt3YXlcbiAgZGlyOiAxIHwgLTE7XG4gIGJhc2VTcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvd1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyOyAvLyBub3JtYWxpemVkIDAuLjEgaW4gZG9tZSBsb2NhbCBzcGFjZVxuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGtpbmQ6ICdvMicgfCAnaDJvJyB8ICdjbzInIHwgJ2R1c3QnO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBIYWJpdGF0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IEhhYml0YXRTaW07XG5cbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBza3lUaW50ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBkb21lITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNvbGFyTGVmdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzb2xhckxlZnQyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJhdHRlcmllczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcblxuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHVzdEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJheUxhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgY3Jld0FnZW50czogQ3Jld0FnZW50W10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZHVzdFBhcnRpY2xlczogRmxvd1BhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIGRvbWVCb3VuZHMgPSB7IHg6IDY0MCwgeTogMzYwLCB3OiA2NDAsIGg6IDMyMCwgc2NhbGU6IDAuNjI1IH07XG4gIHByaXZhdGUgaGFzV2Fsa0FuaW0gPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSGFiaXRhdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhdHRhY2hTaW0oc2ltOiBIYWJpdGF0U2ltKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hcnNfaG9yaXpvbicsICdhc3NldHMvYmFja2dyb3VuZHMvbWFyc19ob3Jpem9uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGFiaXRhdF9kb21lJywgJ2Fzc2V0cy9zcHJpdGVzL2hhYml0YXRfZG9tZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NvbGFyX2FycmF5JywgJ2Fzc2V0cy9zcHJpdGVzL3NvbGFyX2FycmF5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmF0dGVyeV9iYW5rJywgJ2Fzc2V0cy9zcHJpdGVzL2JhdHRlcnlfYmFuay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FzdHJvbmF1dF9jcmV3JywgJ2Fzc2V0cy9zcHJpdGVzL2FzdHJvbmF1dF9jcmV3LnBuZycpO1xuXG4gICAgLy8gTG9hZCBnZW5lcmF0ZWQgMTQtZnJhbWUgbG9vcGluZyBjcmV3IHdhbGsgYW5pbWF0aW9uIHBhY2tcbiAgICB0aGlzLmxvYWQucGFjaygnY3Jld193YWxrX3BhY2snLCAnYXNzZXRzL2NyZXdfd2Fsay9wYWNrLmpzb24nKTtcbiAgICB0aGlzLmxvYWQuYW5pbWF0aW9uKCdjcmV3X3dhbGtfYW5pbScsICdhc3NldHMvY3Jld193YWxrL2FuaW1hdGlvbi5qc29uJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IGFycmF5cyBvbiBzY2VuZSByZXN0YXJ0XG4gICAgdGhpcy5iYXR0ZXJpZXMgPSBbXTtcbiAgICB0aGlzLmJheUxhYmVscyA9IFtdO1xuICAgIHRoaXMuY3Jld0FnZW50cyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5kdXN0UGFydGljbGVzID0gW107XG4gICAgdGhpcy5oYXNXYWxrQW5pbSA9IHRoaXMuYW5pbXMuZXhpc3RzKCdjcmV3X3dhbGsnKTtcblxuICAgIC8vIDEuIE1hcnMgSG9yaXpvbiBCYWNrZHJvcFxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbWFyc19ob3Jpem9uJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLnNreVRpbnQgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA3MjAsIDB4MGIxMDIyLCAwLjApXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gMi4gRXh0ZXJpb3IgU29sYXIgQXJyYXlzIChsZWZ0KSAmIEJhdHRlcnkgQmFua3MgKHJpZ2h0KVxuICAgIHRoaXMuc29sYXJMZWZ0MiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzb2xhcl9hcnJheScpLnNldE9yaWdpbigwLjUsIDEpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuc29sYXJMZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NvbGFyX2FycmF5Jykuc2V0T3JpZ2luKDAuNSwgMSkuc2V0RGVwdGgoNCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAnYmF0dGVyeV9iYW5rJylcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAgIC5zZXREZXB0aCg0IC0gaSAqIDAuMSlcbiAgICAgICAgLnNldFZpc2libGUoaSA9PT0gMCk7XG4gICAgICB0aGlzLmJhdHRlcmllcy5wdXNoKGIpO1xuICAgIH1cblxuICAgIC8vIDMuIENlbnRlcnBpZWNlIEhhYml0YXQgQ3V0YXdheSBEb21lXG4gICAgdGhpcy5kb21lID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2hhYml0YXRfZG9tZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyA0LiBMaXZlIEJheSBMaWdodGluZywgUGlwZXMgJiBHYXVnZSBHcmFwaGljcyAoZHJhd24gb3ZlciBkb21lKVxuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyA1LiAxMiBBbmltYXRlZCBNaW5pLUFzdHJvbmF1dHMgaW5zaWRlIHRoZSBDdXRhd2F5IEJheXNcbiAgICB0aGlzLnNwYXduQ3JldygpO1xuXG4gICAgLy8gNi4gRGllZ2V0aWMgQmF5IENhbGxvdXQgTGFiZWxzXG4gICAgY29uc3QgbGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMzIwY2MnLFxuICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgfTtcbiAgICBjb25zdCBuYW1lcyA9IFsnQklPLURPTUUnLCAnU0FCQVRJRVIgLyBIXHUyMDgyTycsICdDUkVXIERPUk1TJywgJ1NPTEFSIEFSUkFZJywgJ0JBVFRFUlkgQkFOSyddO1xuICAgIGZvciAoY29uc3QgbiBvZiBuYW1lcykge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCBuLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDgpO1xuICAgICAgdGhpcy5iYXlMYWJlbHMucHVzaCh0eHQpO1xuICAgIH1cblxuICAgIC8vIDcuIFN3aXJsaW5nIER1c3QgU3Rvcm0gUGFydGljbGUgTGF5ZXJcbiAgICB0aGlzLmR1c3RHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSk7XG4gICAgdGhpcy5pbml0UGFydGljbGVzKCk7XG5cbiAgICAvLyA4LiBSZXNwb25zaXZlIExheW91dCAmIFJlc2l6ZSBDbGVhbnVwXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc3lzIHx8ICF0aGlzLnN5cy5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DcmV3KCk6IHZvaWQge1xuICAgIGNvbnN0IGJheXM6IENyZXdBZ2VudFsnYmF5J11bXSA9IFtcbiAgICAgICdncmVlbmhvdXNlJyxcbiAgICAgICdncmVlbmhvdXNlJyxcbiAgICAgICdncmVlbmhvdXNlJyxcbiAgICAgICdyZWFjdG9yJyxcbiAgICAgICdyZWFjdG9yJyxcbiAgICAgICdyZWFjdG9yJyxcbiAgICAgICdkb3JtX2xvdycsXG4gICAgICAnZG9ybV9sb3cnLFxuICAgICAgJ2Rvcm1fbG93JyxcbiAgICAgICdkb3JtX2hpZ2gnLFxuICAgICAgJ2Rvcm1faGlnaCcsXG4gICAgICAnZG9ybV9oaWdoJyxcbiAgICBdO1xuXG4gICAgY29uc3Qgc3RhcnRLZXkgPSB0aGlzLmhhc1dhbGtBbmltID8gJ2NyZXdfd2Fsa19fZjAwMCcgOiAnYXN0cm9uYXV0X2NyZXcnO1xuICAgIGNvbnN0IG9yaWdpblkgPSB0aGlzLmhhc1dhbGtBbmltID8gMC45OTIyIDogMS4wO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoMCwgMCwgc3RhcnRLZXkpLnNldE9yaWdpbigwLjUsIG9yaWdpblkpLnNldERlcHRoKDcpO1xuICAgICAgaWYgKHRoaXMuaGFzV2Fsa0FuaW0pIHtcbiAgICAgICAgc3ByaXRlLnBsYXkoeyBrZXk6ICdjcmV3X3dhbGsnLCBzdGFydEZyYW1lOiBpICUgMTQgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNyZXdBZ2VudHMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYmF5OiBiYXlzW2ldLFxuICAgICAgICBub3JtWDogMC4xNSArICgoaSAqIDAuMjcpICUgMC43MiksXG4gICAgICAgIGRpcjogaSAlIDIgPT09IDAgPyAxIDogLTEsXG4gICAgICAgIGJhc2VTcGVlZDogMC4xMSArIChpICUgNCkgKiAwLjAyNSxcbiAgICAgICAgcGhhc2U6IGkgKiAxLjE1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbml0UGFydGljbGVzKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjA1LFxuICAgICAgICB2eTogLTAuMDggLSBNYXRoLnJhbmRvbSgpICogMC4xMixcbiAgICAgICAga2luZDogaSA8IDE0ID8gJ28yJyA6ICdoMm8nLFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMi40LFxuICAgICAgICBhbHBoYTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NTsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3RQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICAgIHZ5OiAwLjAzICsgTWF0aC5yYW5kb20oKSAqIDAuMDgsXG4gICAgICAgIGtpbmQ6ICdkdXN0JyxcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgdGhpcy5za3lUaW50LnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNpemUodywgaCk7XG5cbiAgICAvLyBSZXNlcnZlIHRvcCBiYXIgKH43OHB4KSBhbmQgYm90dG9tIGNvbnRyb2wgZGVjayAofjE1MnB4IG9uIGRlc2t0b3AsIH4xMjBweCBjb21wYWN0KVxuICAgIGNvbnN0IHRvcFNhZmUgPSBoIDwgNDYwID8gNTIgOiA4NDtcbiAgICBjb25zdCBib3RTYWZlID0gaCA8IDQ2MCA/IDEwOCA6IHcgPCA5NjAgPyAxODUgOiAxNDg7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE2MCwgaCAtIHRvcFNhZmUgLSBib3RTYWZlKTtcbiAgICBjb25zdCBjZW50ZXJZID0gdG9wU2FmZSArIHVzYWJsZUggKiAwLjU0O1xuXG4gICAgLy8gRml0IGRvbWUgY2xlYW5seSB3aXRoIHNwYWNlIG9uIHNpZGVzIGZvciBzb2xhciBhcnJheXMgJiBiYXR0ZXJ5IGJhbmtzXG4gICAgY29uc3QgbWF4RG9tZVcgPSB3ICogMC42NjtcbiAgICBjb25zdCBtYXhEb21lSCA9IHVzYWJsZUggKiAwLjkyO1xuICAgIGNvbnN0IGRvbWVTY2FsZSA9IE1hdGgubWluKG1heERvbWVXIC8gMTAyNCwgbWF4RG9tZUggLyA1MTIsIDAuOTUpO1xuICAgIGNvbnN0IGRvbWVXID0gMTAyNCAqIGRvbWVTY2FsZTtcbiAgICBjb25zdCBkb21lSCA9IDUxMiAqIGRvbWVTY2FsZTtcblxuICAgIHRoaXMuZG9tZUJvdW5kcyA9IHtcbiAgICAgIHg6IHcgKiAwLjUsXG4gICAgICB5OiBjZW50ZXJZLFxuICAgICAgdzogZG9tZVcsXG4gICAgICBoOiBkb21lSCxcbiAgICAgIHNjYWxlOiBkb21lU2NhbGUsXG4gICAgfTtcblxuICAgIHRoaXMuZG9tZS5zZXRQb3NpdGlvbih3ICogMC41LCBjZW50ZXJZKS5zZXRTY2FsZShkb21lU2NhbGUpO1xuXG4gICAgLy8gR3JvdW5kIGxpbmUgYWxpZ25zIHdpdGggaGFiaXRhdCBmb3VuZGF0aW9uIGJvdHRvbSAoeTA9NDQ1KzYzPTUwOCBpbiA1MTJweCB0ZXh0dXJlKVxuICAgIGNvbnN0IGdyb3VuZFkgPSBjZW50ZXJZICsgZG9tZUggKiAwLjQ4O1xuXG4gICAgLy8gU29sYXIgYXJyYXlzIG9uIGxlZnQgcGxhdGVhdVxuICAgIGNvbnN0IHNvbGFyU2NhbGUgPSBkb21lU2NhbGUgKiAwLjc4O1xuICAgIGNvbnN0IHNvbGFyWCA9IHcgKiAwLjUgLSBkb21lVyAqIDAuNSAtIDExNSAqIHNvbGFyU2NhbGU7XG4gICAgdGhpcy5zb2xhckxlZnQuc2V0UG9zaXRpb24oTWF0aC5tYXgoNDYsIHNvbGFyWCksIGdyb3VuZFkpLnNldFNjYWxlKHNvbGFyU2NhbGUpO1xuICAgIHRoaXMuc29sYXJMZWZ0MlxuICAgICAgLnNldFBvc2l0aW9uKE1hdGgubWF4KDI0LCBzb2xhclggLSA5NSAqIHNvbGFyU2NhbGUpLCBncm91bmRZIC0gOCAqIHNvbGFyU2NhbGUpXG4gICAgICAuc2V0U2NhbGUoc29sYXJTY2FsZSAqIDAuODIpO1xuXG4gICAgLy8gQmF0dGVyeSBiYW5rcyBvbiByaWdodCBwbGF0ZWF1ICh1cCB0byA0IHJhY2tzIGFzIHBsYXllciB1cGdyYWRlcylcbiAgICBjb25zdCBiYXR0U2NhbGUgPSBkb21lU2NhbGUgKiAwLjYyO1xuICAgIGNvbnN0IGJhdHRCYXNlWCA9IHcgKiAwLjUgKyBkb21lVyAqIDAuNSArIDg4ICogYmF0dFNjYWxlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5iYXR0ZXJpZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGJ4ID0gTWF0aC5taW4odyAtIDM2LCBiYXR0QmFzZVggKyBpICogNzQgKiBiYXR0U2NhbGUpO1xuICAgICAgY29uc3QgYnkgPSBncm91bmRZIC0gKGkgJSAyKSAqIDQgKiBiYXR0U2NhbGU7XG4gICAgICB0aGlzLmJhdHRlcmllc1tpXS5zZXRQb3NpdGlvbihieCwgYnkpLnNldFNjYWxlKGJhdHRTY2FsZSAqIChpID09PSAwID8gMSA6IDAuOTIpKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBkaWVnZXRpYyBiYXkgbGFiZWxzIG5lYXRseSBhbmNob3JlZCBuZWFyIGVhY2ggc3Vic3lzdGVtXG4gICAgY29uc3QgbGVmdFggPSB3ICogMC41IC0gZG9tZVcgKiAwLjI1O1xuICAgIGNvbnN0IG1pZFggPSB3ICogMC41O1xuICAgIGNvbnN0IHJpZ2h0WCA9IHcgKiAwLjUgKyBkb21lVyAqIDAuMjY7XG4gICAgY29uc3QgbGFiZWxZID0gY2VudGVyWSAtIGRvbWVIICogMC4zNDtcbiAgICBjb25zdCBzaG93TGFiZWxzID0gaCA+PSA0NDA7XG4gICAgY29uc3QgbGFiZWxQb3NpdGlvbnMgPSBbXG4gICAgICB7IHg6IGxlZnRYLCB5OiBsYWJlbFkgfSxcbiAgICAgIHsgeDogbWlkWCwgeTogY2VudGVyWSArIGRvbWVIICogMC40MyB9LFxuICAgICAgeyB4OiByaWdodFgsIHk6IGxhYmVsWSB9LFxuICAgICAgeyB4OiB0aGlzLnNvbGFyTGVmdC54LCB5OiBncm91bmRZICsgMTAgfSxcbiAgICAgIHsgeDogdGhpcy5iYXR0ZXJpZXNbMF0ueCwgeTogZ3JvdW5kWSArIDEwIH0sXG4gICAgXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYmF5TGFiZWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmJheUxhYmVsc1tpXVxuICAgICAgICAuc2V0UG9zaXRpb24obGFiZWxQb3NpdGlvbnNbaV0ueCwgbGFiZWxQb3NpdGlvbnNbaV0ueSlcbiAgICAgICAgLnNldFZpc2libGUoc2hvd0xhYmVscyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuXG4gICAgLy8gQWR2YW5jZSBjbG9zZWQtbG9vcCBzaW11bGF0aW9uXG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG5cbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgYW5pbUR0ID0gcy5jb250cm9scy5zcGVlZCA9PT0gMCAmJiBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gZHQgKiAwLjE1IDogZHQgKiBNYXRoLm1heCgxLCBzLmNvbnRyb2xzLnNwZWVkKTtcblxuICAgIC8vIDEuIFVwZGF0ZSBiYXR0ZXJ5IHJhY2sgdmlzaWJpbGl0eSBiYXNlZCBvbiB1cGdyYWRlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5iYXR0ZXJpZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuYmF0dGVyaWVzW2ldLnNldFZpc2libGUoaSA8PSBzLmJhdHRlcnlVcGdyYWRlcyk7XG4gICAgfVxuXG4gICAgLy8gMi4gRHluYW1pYyBNYXJ0aWFuIERheS9OaWdodCArIER1c3QgU3Rvcm0gU2t5IFRpbnRcbiAgICBjb25zdCBkYXlsaWdodCA9IE1hdGguc2luKHMuc29sUHJvZ3Jlc3MgKiBNYXRoLlBJKTsgLy8gMCBhdCBtaWRuaWdodCwgMSBhdCBub29uXG4gICAgaWYgKHMuc3Rvcm1JbnRlbnNpdHkgPiAwLjIpIHtcbiAgICAgIHRoaXMuc2t5VGludC5zZXRGaWxsU3R5bGUoMHhiNDUzMDksIDAuMTYgKyBzLnN0b3JtSW50ZW5zaXR5ICogMC4zNik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG5pZ2h0QWxwaGEgPSBNYXRoLm1heCgwLCAoMC41NSAtIGRheWxpZ2h0KSAqIDAuNjIpO1xuICAgICAgdGhpcy5za3lUaW50LnNldEZpbGxTdHlsZSgweDBiMTAyNCwgbmlnaHRBbHBoYSk7XG4gICAgfVxuXG4gICAgLy8gMy4gRHJhdyBDdXRhd2F5IEJheSBSZWFjdGl2ZSBWaXN1YWxzXG4gICAgdGhpcy5kcmF3QmF5VmlzdWFscyhhbmltRHQpO1xuXG4gICAgLy8gNC4gVXBkYXRlIDEyIE1pbmktQXN0cm9uYXV0c1xuICAgIHRoaXMudXBkYXRlQ3JldyhhbmltRHQpO1xuXG4gICAgLy8gNS4gVXBkYXRlIFN3aXJsaW5nIER1c3QgU3Rvcm0gUGFydGljbGVzXG4gICAgdGhpcy5kcmF3RHVzdFN0b3JtKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JheVZpc3VhbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ4R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IHsgeDogY3gsIHk6IGN5LCB3OiBkdywgaDogZGgsIHNjYWxlIH0gPSB0aGlzLmRvbWVCb3VuZHM7XG4gICAgY29uc3QgbGVmdEVkZ2UgPSBjeCAtIGR3ICogMC41O1xuICAgIGNvbnN0IHRvcEVkZ2UgPSBjeSAtIGRoICogMC41O1xuXG4gICAgLy8gSGVscGVyOiBjb252ZXJ0IGhhYml0YXRfZG9tZS5wbmcgc291cmNlIHBpeGVscyAoMTAyNHg1MTIpIC0+IHNjcmVlbiBjb29yZHNcbiAgICBjb25zdCBzeCA9IChweDogbnVtYmVyKSA9PiBsZWZ0RWRnZSArIHB4ICogc2NhbGU7XG4gICAgY29uc3Qgc3kgPSAocHk6IG51bWJlcikgPT4gdG9wRWRnZSArIHB5ICogc2NhbGU7XG5cbiAgICAvLyBBKSBHcmVlbmhvdXNlIEh5ZHJvcG9uaWMgR2xvdyAocGFydHMuZ3JlZW5ob3VzZTogeDA9MTIxLCB5MD0xNzUsIHc9MzE3LCBoPTI3MClcbiAgICBjb25zdCBoeWRyb0FjdGl2ZSA9IChzLmNvbnRyb2xzLmh5ZHJvcG9uaWNzIC8gMTAwKSAqIChzLmJyb3dub3V0ID8gMC4yNSA6IDEpO1xuICAgIGNvbnN0IGNyb3BIZWFsdGh5ID0gcy5jcm9wSGVhbHRoIC8gMTAwO1xuICAgIGNvbnN0IGdyZWVuQ29sb3IgPSBjcm9wSGVhbHRoeSA+IDAuNTUgPyAweDEwYjk4MSA6IDB4ZDk3NzA2O1xuICAgIGcuZmlsbFN0eWxlKGdyZWVuQ29sb3IsIDAuMDYgKyBoeWRyb0FjdGl2ZSAqIDAuMjIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHN4KDEzOCksIHN5KDE4OCksIDI1NSAqIHNjYWxlLCAyNDAgKiBzY2FsZSwgMTggKiBzY2FsZSk7XG5cbiAgICAvLyBCKSBSZWFjdG9yIENoYW1iZXIgR2xvdyAmIEFuaW1hdGVkIFBpcGVzIChwYXJ0cy5yZWFjdG9yOiB4MD0zMzUsIHkwPTI1OCwgdz0zNTQsIGg9MTg3KVxuICAgIGNvbnN0IGNoZW1BY3Rpdml0eSA9ICgocy5jb250cm9scy5lbGVjdHJvbHlzaXMgKyBzLmNvbnRyb2xzLnNhYmF0aWVyKSAvIDIwMCkgKiAocy5icm93bm91dCA/IDAuMiA6IDEpO1xuICAgIGcuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjA0ICsgY2hlbUFjdGl2aXR5ICogMC4yKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChzeCgzNjgpLCBzeSgyNzIpLCAyODYgKiBzY2FsZSwgMTYwICogc2NhbGUsIDE0ICogc2NhbGUpO1xuXG4gICAgLy8gRmxvd2luZyBidWJibGVzIGluc2lkZSBHcmVlbmhvdXNlIChPMiByaXNpbmcpICYgUmVhY3RvciAoSDJPL0gyKVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgaWYgKHAua2luZCA9PT0gJ28yJykge1xuICAgICAgICBjb25zdCByYXRlID0gMC4yICsgaHlkcm9BY3RpdmUgKiAxLjM7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQgKiByYXRlO1xuICAgICAgICBpZiAocC55IDwgMCkge1xuICAgICAgICAgIHAueSA9IDE7XG4gICAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoaHlkcm9BY3RpdmUgPiAwLjA4KSB7XG4gICAgICAgICAgY29uc3QgcHggPSBzeCgxNjAgKyBwLnggKiAyMDUpO1xuICAgICAgICAgIGNvbnN0IHB5ID0gc3koMjEwICsgcC55ICogMjAwKTtcbiAgICAgICAgICBnLmZpbGxTdHlsZShjcm9wSGVhbHRoeSA+IDAuNTUgPyAweDZlZTdiNyA6IDB4ZmNkMzRkLCBwLmFscGhhICogaHlkcm9BY3RpdmUpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIHAuc2l6ZSAqIHNjYWxlICogMS4xKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcmF0ZSA9IDAuMiArIGNoZW1BY3Rpdml0eSAqIDEuNTtcbiAgICAgICAgcC55ICs9IHAudnkgKiBkdCAqIHJhdGU7XG4gICAgICAgIGlmIChwLnkgPCAwKSB7XG4gICAgICAgICAgcC55ID0gMTtcbiAgICAgICAgICBwLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjaGVtQWN0aXZpdHkgPiAwLjA4KSB7XG4gICAgICAgICAgY29uc3QgcHggPSBzeCgzOTUgKyBwLnggKiAyMzApO1xuICAgICAgICAgIGNvbnN0IHB5ID0gc3koMjkyICsgcC55ICogMTI1KTtcbiAgICAgICAgICBjb25zdCBjb2wgPSBwLnggPiAwLjUgPyAweDM4YmRmOCA6IDB4ODE4Y2Y4O1xuICAgICAgICAgIGcuZmlsbFN0eWxlKGNvbCwgcC5hbHBoYSAqIGNoZW1BY3Rpdml0eSk7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgcC5zaXplICogc2NhbGUgKiAxLjA1KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEMpIExpdmluZyBRdWFydGVycyAvIERvcm1zIExpZ2h0aW5nIHZzLiBEYXJrbmVzcyBSZXJvdXRlIChwYXJ0cy5saXZpbmdfcXVhcnRlcnM6IHgwPTU4NiwgeTA9MTc1LCB3PTMxNywgaD0yNzApXG4gICAgaWYgKHMuY29udHJvbHMuZG9ybVJlcm91dGUgfHwgcy5icm93bm91dCkge1xuICAgICAgLy8gUGx1bmdlIGRvcm1zIGludG8gY29sZCBkYXJrIGJsdWUtYmxhY2sgc2hhZG93c1xuICAgICAgZy5maWxsU3R5bGUoMHgwMjA2MTcsIDAuNzIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc3goNjA1KSwgc3koMTgyKSwgMjc1ICogc2NhbGUsIDI1MCAqIHNjYWxlLCAyNCAqIHNjYWxlKTtcbiAgICAgIC8vIFB1bHNpbmcgZW1lcmdlbmN5IHJlZCBiZWFjb24gaW4gZGFyayBkb3JtXG4gICAgICBjb25zdCBwdWxzZSA9IDAuNDUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDA4KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZWY0NDQ0LCBwdWxzZSk7XG4gICAgICBnLmZpbGxDaXJjbGUoc3goNzM1KSwgc3koMjE0KSwgNS41ICogc2NhbGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBXYXJtIGNvenkgYW1iZXIgZG9ybSBnbG93XG4gICAgICBnLmZpbGxTdHlsZSgweGZiYmYyNCwgMC4wOCk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChzeCg2MTApLCBzeSgxOTUpLCAyNjAgKiBzY2FsZSwgMjMwICogc2NhbGUsIDIwICogc2NhbGUpO1xuICAgIH1cblxuICAgIC8vIEQpIExpdmUgQmF0dGVyeSBCYW5rIExFRCBDaGFyZ2UgTWV0ZXIgb24gRXh0ZXJpb3IgQmF0dGVyeSBTcHJpdGVcbiAgICBjb25zdCBiYXR0MCA9IHRoaXMuYmF0dGVyaWVzWzBdO1xuICAgIGlmIChiYXR0MCAmJiBiYXR0MC52aXNpYmxlKSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBzLmJhdHRlcnlLd2ggLyBNYXRoLm1heCgxLCBzLmJhdHRlcnlNYXhLd2gpKSk7XG4gICAgICBjb25zdCBidyA9IDY0ICogc2NhbGU7XG4gICAgICBjb25zdCBiaCA9IDkgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGJ4ID0gYmF0dDAueCAtIGJ3ICogMC41O1xuICAgICAgY29uc3QgYnkgPSBiYXR0MC55IC0gYmF0dDAuZGlzcGxheUhlaWdodCAtIDE0ICogc2NhbGU7XG4gICAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC44NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChieCAtIDIsIGJ5IC0gMiwgYncgKyA0LCBiaCArIDQsIDQpO1xuICAgICAgY29uc3QgY29sID0gcGN0ID4gMC40ID8gMHgzNGQzOTkgOiBwY3QgPiAwLjE4ID8gMHhmYmJmMjQgOiAweGVmNDQ0NDtcbiAgICAgIGcuZmlsbFN0eWxlKGNvbCwgMC45NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChieCwgYnksIGJ3ICogcGN0LCBiaCwgMyk7XG4gICAgfVxuXG4gICAgLy8gRSkgU29sYXIgQXJyYXkgU3VubGlnaHQgU2hlZW4gSW5kaWNhdG9yXG4gICAgaWYgKHMuc29sYXJPdXRwdXRLdyA+IDkgJiYgcy5zdG9ybUludGVuc2l0eSA8IDAuNCkge1xuICAgICAgY29uc3Qgc2hlZW4gPSBNYXRoLm1pbigwLjQ1LCAocy5zb2xhck91dHB1dEt3IC0gOCkgLyAzOCk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZkZTY4YSwgc2hlZW4pO1xuICAgICAgZy5maWxsQ2lyY2xlKHRoaXMuc29sYXJMZWZ0LngsIHRoaXMuc29sYXJMZWZ0LnkgLSB0aGlzLnNvbGFyTGVmdC5kaXNwbGF5SGVpZ2h0ICogMC42NSwgMjIgKiBzY2FsZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDcmV3KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgeyB4OiBjeCwgeTogY3ksIHc6IGR3LCBoOiBkaCwgc2NhbGUgfSA9IHRoaXMuZG9tZUJvdW5kcztcbiAgICBjb25zdCBsZWZ0RWRnZSA9IGN4IC0gZHcgKiAwLjU7XG4gICAgY29uc3QgdG9wRWRnZSA9IGN5IC0gZGggKiAwLjU7XG4gICAgY29uc3Qgc3ggPSAocHg6IG51bWJlcikgPT4gbGVmdEVkZ2UgKyBweCAqIHNjYWxlO1xuICAgIGNvbnN0IHN5ID0gKHB5OiBudW1iZXIpID0+IHRvcEVkZ2UgKyBweSAqIHNjYWxlO1xuXG4gICAgLy8gV2Fsa3dheXMgbWFwcGVkIGFjY3VyYXRlbHkgaW5zaWRlIGhhYml0YXRfZG9tZS5wbmcgY2hhbWJlcnNcbiAgICBjb25zdCB3YWxrd2F5czogUmVjb3JkPENyZXdBZ2VudFsnYmF5J10sIHsgeDA6IG51bWJlcjsgeDE6IG51bWJlcjsgZmxvb3JZOiBudW1iZXIgfT4gPSB7XG4gICAgICBncmVlbmhvdXNlOiB7IHgwOiAxNjUsIHgxOiAzNjUsIGZsb29yWTogNDMyIH0sXG4gICAgICByZWFjdG9yOiB7IHgwOiAzODUsIHgxOiA2MzAsIGZsb29yWTogNDMyIH0sXG4gICAgICBkb3JtX2xvdzogeyB4MDogNjYwLCB4MTogODQ1LCBmbG9vclk6IDQzMiB9LFxuICAgICAgZG9ybV9oaWdoOiB7IHgwOiA2NDUsIHgxOiA4MjUsIGZsb29yWTogMzE4IH0sXG4gICAgfTtcblxuICAgIC8vIEFzdHJvbmF1dCBzcHJpdGUgaGVpZ2h0IHNjYWxlZCBjbGVhbmx5IHRvIGN1dGF3YXkgY2hhbWJlciBoZWlnaHQgKH40NiBzb3VyY2UgcHggdGFsbClcbiAgICBjb25zdCBhc3Ryb1NjYWxlID0gKDU0IC8gMjU2KSAqIHNjYWxlO1xuICAgIGNvbnN0IGZhdGlndWVGYWN0b3IgPSBzLmNyZXdTcGVlZEZhY3RvcjtcblxuICAgIGZvciAoY29uc3QgYWdlbnQgb2YgdGhpcy5jcmV3QWdlbnRzKSB7XG4gICAgICBhZ2VudC5ub3JtWCArPSBhZ2VudC5kaXIgKiBhZ2VudC5iYXNlU3BlZWQgKiBmYXRpZ3VlRmFjdG9yICogZHQ7XG4gICAgICBpZiAoYWdlbnQubm9ybVggPj0gMSkge1xuICAgICAgICBhZ2VudC5ub3JtWCA9IDE7XG4gICAgICAgIGFnZW50LmRpciA9IC0xO1xuICAgICAgfSBlbHNlIGlmIChhZ2VudC5ub3JtWCA8PSAwKSB7XG4gICAgICAgIGFnZW50Lm5vcm1YID0gMDtcbiAgICAgICAgYWdlbnQuZGlyID0gMTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdyA9IHdhbGt3YXlzW2FnZW50LmJheV07XG4gICAgICBjb25zdCB3b3JsZFggPSBzeCh3LngwICsgKHcueDEgLSB3LngwKSAqIGFnZW50Lm5vcm1YKTtcbiAgICAgIGNvbnN0IGJvYiA9IHRoaXMuaGFzV2Fsa0FuaW1cbiAgICAgICAgPyAwXG4gICAgICAgIDogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDA4ICogZmF0aWd1ZUZhY3RvciArIGFnZW50LnBoYXNlKSkgKiAzLjUgKiBzY2FsZTtcbiAgICAgIGNvbnN0IHdvcmxkWSA9IHN5KHcuZmxvb3JZKSAtIGJvYjtcblxuICAgICAgYWdlbnQuc3ByaXRlLnNldFBvc2l0aW9uKHdvcmxkWCwgd29ybGRZKTtcbiAgICAgIGFnZW50LnNwcml0ZS5zZXRTY2FsZShhc3Ryb1NjYWxlKTtcbiAgICAgIGFnZW50LnNwcml0ZS5zZXRGbGlwWChhZ2VudC5kaXIgPCAwKTtcblxuICAgICAgaWYgKHRoaXMuaGFzV2Fsa0FuaW0gJiYgYWdlbnQuc3ByaXRlLmFuaW1zLmlzUGxheWluZykge1xuICAgICAgICBhZ2VudC5zcHJpdGUuYW5pbXMudGltZVNjYWxlID0gZmF0aWd1ZUZhY3RvcjtcbiAgICAgIH1cblxuICAgICAgLy8gRGltIGFzdHJvbmF1dHMgc2xpZ2h0bHkgaWYgaW5zaWRlIGRhcmsgZG9ybXNcbiAgICAgIGNvbnN0IGluRGFya0Rvcm0gPVxuICAgICAgICAoYWdlbnQuYmF5ID09PSAnZG9ybV9sb3cnIHx8IGFnZW50LmJheSA9PT0gJ2Rvcm1faGlnaCcpICYmXG4gICAgICAgIChzLmNvbnRyb2xzLmRvcm1SZXJvdXRlIHx8IHMuYnJvd25vdXQpO1xuICAgICAgaWYgKGluRGFya0Rvcm0pIHtcbiAgICAgICAgYWdlbnQuc3ByaXRlLnNldFRpbnQoMHg2NDc0OGIpO1xuICAgICAgfSBlbHNlIGlmIChzLm8yUGN0IDwgMTguNSkge1xuICAgICAgICBhZ2VudC5zcHJpdGUuc2V0VGludCgweGZjYTVhNSk7IC8vIEh5cG94aWEgdGludCBjdWVcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFnZW50LnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEdXN0U3Rvcm0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmR1c3RHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgaW50ZW5zaXR5ID0gdGhpcy5zaW0uc3RhdGUuc3Rvcm1JbnRlbnNpdHk7XG4gICAgaWYgKGludGVuc2l0eSA8PSAwLjA0KSByZXR1cm47XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5kdXN0UGFydGljbGVzKSB7XG4gICAgICBwLnggKz0gcC52eCAqICgwLjUgKyBpbnRlbnNpdHkgKiAxLjQpICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgaWYgKHAueCA+IDEuMDUpIHtcbiAgICAgICAgcC54ID0gLTAuMDU7XG4gICAgICAgIHAueSA9IE1hdGgucmFuZG9tKCk7XG4gICAgICB9XG4gICAgICBpZiAocC55ID4gMS4wNSkgcC55ID0gMDtcblxuICAgICAgY29uc3QgcHggPSBwLnggKiB3O1xuICAgICAgY29uc3QgcHkgPSBwLnkgKiBoO1xuICAgICAgLy8gRWxvbmdhdGVkIHdpbmQtc3RyZWFrZWQgTWFydGlhbiBkdXN0IGd1c3RzXG4gICAgICBnLmZpbGxTdHlsZSgweGQ5NzcwNiwgcC5hbHBoYSAqIGludGVuc2l0eSAqIDAuNzIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QocHgsIHB5LCBwLnNpemUgKiAoNiArIGludGVuc2l0eSAqIDEyKSwgcC5zaXplICogMC45LCAyKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IEhhYml0YXRTaW0gfSBmcm9tICcuLi9zaW0vSGFiaXRhdFNpbSc7XG5pbXBvcnQgeyBDcmlzaXNFdmVudCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogSGFiaXRhdFNpbTtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIG9uU3RhcnRDYWxsYmFjazogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblJlc3RhcnRDYWxsYmFjazogKCkgPT4gdm9pZDtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRvcEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtYmFyJykhO1xuICBwcml2YXRlIGNvbnRyb2xEZWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtZGVjaycpITtcbiAgcHJpdmF0ZSBicmllZmluZ0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZmluZy1iYW5uZXInKSE7XG4gIHByaXZhdGUgYWxlcnRSaWJib24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtcmliYm9uJykhO1xuICBwcml2YXRlIGV2ZW50TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtbW9kYWwnKSE7XG4gIHByaXZhdGUgZW5kTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLW1vZGFsJykhO1xuXG4gIHByaXZhdGUgc29sRGlzcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb2wtZGlzcGxheScpITtcbiAgcHJpdmF0ZSB3ZWF0aGVyUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3ZWF0aGVyLXBpbGwnKSE7XG5cbiAgcHJpdmF0ZSBnYXVnZU8yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhdWdlLW8yJykhO1xuICBwcml2YXRlIHZhbE8yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1vMicpITtcbiAgcHJpdmF0ZSBkZWx0YU8yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlbHRhLW8yJykhO1xuICBwcml2YXRlIGJhck8yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1vMicpITtcblxuICBwcml2YXRlIGdhdWdlQ28yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhdWdlLWNvMicpITtcbiAgcHJpdmF0ZSB2YWxDbzIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWNvMicpITtcbiAgcHJpdmF0ZSBkZWx0YUNvMiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWx0YS1jbzInKSE7XG4gIHByaXZhdGUgYmFyQ28yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1jbzInKSE7XG5cbiAgcHJpdmF0ZSBnYXVnZUgybyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYXVnZS1oMm8nKSE7XG4gIHByaXZhdGUgdmFsSDJvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1oMm8nKSE7XG4gIHByaXZhdGUgZGVsdGFIMm8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVsdGEtaDJvJykhO1xuICBwcml2YXRlIGJhckgybyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItaDJvJykhO1xuXG4gIHByaXZhdGUgZ2F1Z2VQd3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2F1Z2UtcHdyJykhO1xuICBwcml2YXRlIHZhbFB3ciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcHdyJykhO1xuICBwcml2YXRlIGRlbHRhUHdyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlbHRhLXB3cicpITtcbiAgcHJpdmF0ZSBiYXJQd3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXB3cicpITtcblxuICBwcml2YXRlIGdhdWdlTW9yYWxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhdWdlLW1vcmFsZScpITtcbiAgcHJpdmF0ZSB2YWxNb3JhbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1vcmFsZScpITtcbiAgcHJpdmF0ZSB2YWxDcmV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jcmV3JykhO1xuICBwcml2YXRlIGJhck1vcmFsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItbW9yYWxlJykhO1xuXG4gIHByaXZhdGUgc2xFbGVjdHJvbHlzaXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtZWxlY3Ryb2x5c2lzJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBsYmxFbGVjdHJvbHlzaXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWVsZWN0cm9seXNpcycpITtcbiAgcHJpdmF0ZSBzbFNhYmF0aWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsLXNhYmF0aWVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBsYmxTYWJhdGllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYmwtc2FiYXRpZXInKSE7XG4gIHByaXZhdGUgdmFsSDJTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWgyLXN0YXR1cycpITtcblxuICBwcml2YXRlIHNsSHlkcm9wb25pY3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtaHlkcm9wb25pY3MnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGxibEh5ZHJvcG9uaWNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xibC1oeWRyb3BvbmljcycpITtcbiAgcHJpdmF0ZSB2YWxDcm9wSGVhbHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jcm9wLWhlYWx0aCcpITtcbiAgcHJpdmF0ZSB2YWxGb29kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1mb29kJykhO1xuXG4gIHByaXZhdGUgdmFsU29sYXJLdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtc29sYXIta3cnKSE7XG4gIHByaXZhdGUgdmFsTG9hZEt3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1sb2FkLWt3JykhO1xuICBwcml2YXRlIGJ0bkV4cGFuZEJhdHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4cGFuZC1iYXR0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRG9ybVJlcm91dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRvcm0tcmVyb3V0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdmFsQ2hhcnRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY2hhcnRlcicpITtcbiAgcHJpdmF0ZSB2YWxDcmV3U3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWNyZXctc3BlZWQnKSE7XG4gIHByaXZhdGUgbWlzc2lvbkxvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWxvZycpITtcblxuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bjF4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi0xeCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bjJ4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi0yeCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZW5kZXJlZEV2ZW50SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJyaWVmaW5nRGlzbWlzc2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2ltOiBIYWJpdGF0U2ltLFxuICAgIGF1ZGlvOiBBdWRpb01hbmFnZXIsXG4gICAgb25TdGFydDogKCkgPT4gdm9pZCxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHZvaWRcbiAgKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25TdGFydENhbGxiYWNrID0gb25TdGFydDtcbiAgICB0aGlzLm9uUmVzdGFydENhbGxiYWNrID0gb25SZXN0YXJ0O1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuc3luY0NvbnRyb2xzRnJvbVNpbSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbWlzc2lvbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9uU3RhcnRDYWxsYmFjaygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LW1pc3Npb24nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5icmllZmluZ0Rpc21pc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IG51bGw7XG4gICAgICB0aGlzLm9uUmVzdGFydENhbGxiYWNrKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRpc21pc3MtYnJpZWZpbmcnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmJyaWVmaW5nRGlzbWlzc2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnJpZWZpbmdCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbEVsZWN0cm9seXNpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHYgPSBOdW1iZXIodGhpcy5zbEVsZWN0cm9seXNpcy52YWx1ZSk7XG4gICAgICB0aGlzLnNpbS5zZXRDb250cm9sKCdlbGVjdHJvbHlzaXMnLCB2KTtcbiAgICAgIHRoaXMubGJsRWxlY3Ryb2x5c2lzLnRleHRDb250ZW50ID0gYCR7dn0lYDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGljaycsIHsgbWluR2FwTXM6IDcwIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbFNhYmF0aWVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgdiA9IE51bWJlcih0aGlzLnNsU2FiYXRpZXIudmFsdWUpO1xuICAgICAgdGhpcy5zaW0uc2V0Q29udHJvbCgnc2FiYXRpZXInLCB2KTtcbiAgICAgIHRoaXMubGJsU2FiYXRpZXIudGV4dENvbnRlbnQgPSBgJHt2fSVgO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyBtaW5HYXBNczogNzAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsSHlkcm9wb25pY3MuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2ID0gTnVtYmVyKHRoaXMuc2xIeWRyb3Bvbmljcy52YWx1ZSk7XG4gICAgICB0aGlzLnNpbS5zZXRDb250cm9sKCdoeWRyb3BvbmljcycsIHYpO1xuICAgICAgdGhpcy5sYmxIeWRyb3Bvbmljcy50ZXh0Q29udGVudCA9IGAke3Z9JWA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IG1pbkdhcE1zOiA3MCB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRXhwYW5kQmF0dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG9rID0gdGhpcy5zaW0uZXhwYW5kQmF0dGVyeSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KG9rID8gJ3VwZ3JhZGUnIDogJ2FsZXJ0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkRvcm1SZXJvdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9ICF0aGlzLnNpbS5zdGF0ZS5jb250cm9scy5kb3JtUmVyb3V0ZTtcbiAgICAgIHRoaXMuc2ltLnNldENvbnRyb2woJ2Rvcm1SZXJvdXRlJywgbmV4dCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Bvd2VyJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZXRTcGVlZCgwKSk7XG4gICAgdGhpcy5idG4xeC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0U3BlZWQoMSkpO1xuICAgIHRoaXMuYnRuMnguYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNldFNwZWVkKDIpKTtcblxuICAgIHRoaXMuYnRuSGVscC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYnJpZWZpbmdEaXNtaXNzZWQgPSAhdGhpcy5icmllZmluZ0Rpc21pc3NlZDtcbiAgICAgIHRoaXMuYnJpZWZpbmdCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsIHRoaXMuYnJpZWZpbmdEaXNtaXNzZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFJyA6ICdTRlgnO1xuICAgICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFtdXRlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHM6IFNwYWNlIHBhdXNlL3Jlc3VtZSwgMS8yIHNwZWVkXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLnN0YXRlLnBlbmRpbmdFdmVudCkgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0U3BlZWQodGhpcy5zaW0uc3RhdGUuY29udHJvbHMuc3BlZWQgPT09IDAgPyAxIDogMCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5zZXRTcGVlZCgxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnNldFNwZWVkKDIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRTcGVlZChzcGVlZDogMCB8IDEgfCAyKTogdm9pZCB7XG4gICAgdGhpcy5zaW0uc2V0Q29udHJvbCgnc3BlZWQnLCBzcGVlZCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMudXBkYXRlU3BlZWRCdXR0b25zKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwZWVkQnV0dG9ucygpOiB2b2lkIHtcbiAgICBjb25zdCBzcCA9IHRoaXMuc2ltLnN0YXRlLmNvbnRyb2xzLnNwZWVkO1xuICAgIHRoaXMuYnRuUGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3AgPT09IDApO1xuICAgIHRoaXMuYnRuMXguY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3AgPT09IDEpO1xuICAgIHRoaXMuYnRuMnguY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3AgPT09IDIpO1xuICB9XG5cbiAgcHVibGljIHN5bmNDb250cm9sc0Zyb21TaW0oKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuc2ltLnN0YXRlLmNvbnRyb2xzO1xuICAgIHRoaXMuc2xFbGVjdHJvbHlzaXMudmFsdWUgPSBTdHJpbmcoYy5lbGVjdHJvbHlzaXMpO1xuICAgIHRoaXMubGJsRWxlY3Ryb2x5c2lzLnRleHRDb250ZW50ID0gYCR7Yy5lbGVjdHJvbHlzaXN9JWA7XG4gICAgdGhpcy5zbFNhYmF0aWVyLnZhbHVlID0gU3RyaW5nKGMuc2FiYXRpZXIpO1xuICAgIHRoaXMubGJsU2FiYXRpZXIudGV4dENvbnRlbnQgPSBgJHtjLnNhYmF0aWVyfSVgO1xuICAgIHRoaXMuc2xIeWRyb3Bvbmljcy52YWx1ZSA9IFN0cmluZyhjLmh5ZHJvcG9uaWNzKTtcbiAgICB0aGlzLmxibEh5ZHJvcG9uaWNzLnRleHRDb250ZW50ID0gYCR7Yy5oeWRyb3Bvbmljc30lYDtcbiAgICB0aGlzLnVwZGF0ZVNwZWVkQnV0dG9ucygpO1xuICB9XG5cbiAgcHVibGljIHNob3dFdmVudE1vZGFsKGV2OiBDcmlzaXNFdmVudCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZWRFdmVudElkID0gZXYuaWQ7XG4gICAgY29uc3QgdGFnRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtdGFnJykhO1xuICAgIHRhZ0VsLnRleHRDb250ZW50ID0gZXYua2luZCA9PT0gJ3NhYm90YWdlJyA/ICdTQUJPVEFHRSBST1VMRVRURScgOiAnQ09MT05ZIENIQVJURVIgVk9URSc7XG4gICAgdGFnRWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2Fib3RhZ2UnLCBldi5raW5kID09PSAnc2Fib3RhZ2UnKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC10aXRsZScpIS50ZXh0Q29udGVudCA9IGV2LnRpdGxlO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1kZXNjJykhLnRleHRDb250ZW50ID0gZXYuZGVzY3JpcHRpb247XG5cbiAgICBjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtY2hvaWNlcycpITtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjaCBvZiBldi5jaG9pY2VzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWhlYWRcIj48c3Bhbj4ke2NoLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImNob2ljZS10YWdcIj4ke2NoLnRhZ308L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZnhcIj4ke2NoLmVmZmVjdHNUZXh0fTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNpbS5yZXNvbHZlRXZlbnQoY2guaWQpO1xuICAgICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuZXZlbnRNb2RhbC5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIHRoaXMuZXZlbnRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0VuZE1vZGFsKHZpY3Rvcnk6IGJvb2xlYW4sIHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhLnRleHRDb250ZW50ID0gdmljdG9yeVxuICAgICAgPyAnTUlTU0lPTiBBQ0NPTVBMSVNIRUQnXG4gICAgICA6ICdMSUZFIFNVUFBPUlQgRkFJTFVSRSc7XG4gICAgY29uc3QgdGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gICAgdGl0bGVFbC50ZXh0Q29udGVudCA9IHZpY3RvcnkgPyAnQ09MT05ZIFNVU1RBSU5FRCcgOiAnTUlTU0lPTiBMT1NUJztcbiAgICB0aXRsZUVsLnN0eWxlLmNvbG9yID0gdmljdG9yeSA/ICcjMzRkMzk5JyA6ICcjZjg3MTcxJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWRlc2MnKSEudGV4dENvbnRlbnQgPSByZWFzb247XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zb2xzJykhLnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzLnNvbCl9IC8gJHtzLnRhcmdldFNvbHN9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLW1vcmFsZScpIS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQocy5tb3JhbGUpfSVgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdHJ1c3QnKSEudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuY2hhcnRlclRydXN0KX0lYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhLnRleHRDb250ZW50ID0gYCR7cy5zY29yZX1gO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc1RpdGxlID0gcy5zY3JlZW4gPT09ICd0aXRsZSc7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMudG9wQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmNvbnRyb2xEZWNrLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBpc1RpdGxlKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLmJyaWVmaW5nQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuYWxlcnRSaWJib24uY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgdGhpcy5ldmVudE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChpc1BsYXlpbmcpIHtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgaWYgKCF0aGlzLmJyaWVmaW5nRGlzbWlzc2VkICYmIHMuc29sIDwgNC4wKSB7XG4gICAgICAgIHRoaXMuYnJpZWZpbmdCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNob3cgcGVuZGluZyBldmVudCBtb2RhbCBpZiB0cmlnZ2VyZWRcbiAgICBpZiAocy5wZW5kaW5nRXZlbnQgJiYgdGhpcy5yZW5kZXJlZEV2ZW50SWQgIT09IHMucGVuZGluZ0V2ZW50LmlkKSB7XG4gICAgICB0aGlzLnNob3dFdmVudE1vZGFsKHMucGVuZGluZ0V2ZW50KTtcbiAgICB9IGVsc2UgaWYgKCFzLnBlbmRpbmdFdmVudCAmJiAhdGhpcy5ldmVudE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaHVkLWhpZGRlbicpKSB7XG4gICAgICB0aGlzLmV2ZW50TW9kYWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFRvcCBiYXIgdGVsZW1ldHJ5XG4gICAgY29uc3Qgc29sTnVtID0gU3RyaW5nKE1hdGgubWluKHMudGFyZ2V0U29scywgTWF0aC5mbG9vcihzLnNvbCkpKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIHRoaXMuc29sRGlzcGxheS50ZXh0Q29udGVudCA9IGBTT0wgJHtzb2xOdW19LyR7cy50YXJnZXRTb2xzfWA7XG5cbiAgICB0aGlzLndlYXRoZXJQaWxsLmNsYXNzTmFtZSA9ICd3ZWF0aGVyLXBpbGwnO1xuICAgIGlmIChzLndlYXRoZXIgPT09ICdzdG9ybScpIHtcbiAgICAgIHRoaXMud2VhdGhlclBpbGwuY2xhc3NMaXN0LmFkZCgnc3Rvcm0nKTtcbiAgICAgIGNvbnN0IGRyb3AgPSBNYXRoLnJvdW5kKHMuc3Rvcm1JbnRlbnNpdHkgKiA4OCk7XG4gICAgICB0aGlzLndlYXRoZXJQaWxsLnRleHRDb250ZW50ID0gYERVU1QgU1RPUk0gLSR7ZHJvcH0lIFNPTEFSYDtcbiAgICB9IGVsc2UgaWYgKHMud2VhdGhlciA9PT0gJ3dhcm5pbmcnKSB7XG4gICAgICB0aGlzLndlYXRoZXJQaWxsLmNsYXNzTGlzdC5hZGQoJ3dhcm5pbmcnKTtcbiAgICAgIHRoaXMud2VhdGhlclBpbGwudGV4dENvbnRlbnQgPSAnU1RPUk0gQVBQUk9BQ0hJTkcgKFNPTCAxMCknO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndlYXRoZXJQaWxsLnRleHRDb250ZW50ID0gcy5zb2xQcm9ncmVzcyA+IDAuMTUgJiYgcy5zb2xQcm9ncmVzcyA8IDAuODUgPyAnQ0xFQVIgREFZJyA6ICdNQVJUSUFOIE5JR0hUJztcbiAgICB9XG5cbiAgICAvLyBPMiBHYXVnZVxuICAgIHRoaXMudmFsTzIudGV4dENvbnRlbnQgPSBgJHtzLm8yUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5kZWx0YU8yLnRleHRDb250ZW50ID0gYCR7cy5kZWx0YU8yID49IDAgPyAnKycgOiAnJ30ke3MuZGVsdGFPMi50b0ZpeGVkKDEpfWA7XG4gICAgdGhpcy5iYXJPMi5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKChzLm8yUGN0IC0gMTIpIC8gMTMpICogMTAwKSl9JWA7XG4gICAgdGhpcy5iYXJPMi5zdHlsZS5iYWNrZ3JvdW5kID0gcy5vMlBjdCA8IDE4LjUgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgdGhpcy5zZXRHYXVnZUFsZXJ0KHRoaXMuZ2F1Z2VPMiwgcy5vMlBjdCA8IDE2LjUgPyAnY3JpdCcgOiBzLm8yUGN0IDwgMTguNSA/ICd3YXJuJyA6ICdvaycpO1xuXG4gICAgLy8gQ08yIEdhdWdlXG4gICAgdGhpcy52YWxDbzIudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuY28yUHBtKX1wcG1gO1xuICAgIHRoaXMuZGVsdGFDbzIudGV4dENvbnRlbnQgPSBgJHtzLmRlbHRhQ28yID49IDAgPyAnKycgOiAnJ30ke01hdGgucm91bmQocy5kZWx0YUNvMil9YDtcbiAgICB0aGlzLmJhckNvMi5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDQsIE1hdGgubWluKDEwMCwgKHMuY28yUHBtIC8gNDAwMCkgKiAxMDApKX0lYDtcbiAgICB0aGlzLmJhckNvMi5zdHlsZS5iYWNrZ3JvdW5kID0gcy5jbzJQcG0gPiAxODAwID8gJyNmODcxNzEnIDogcy5jbzJQcG0gPiAxMjAwID8gJyNmYmJmMjQnIDogJyMzNGQzOTknO1xuICAgIHRoaXMuc2V0R2F1Z2VBbGVydCh0aGlzLmdhdWdlQ28yLCBzLmNvMlBwbSA+IDI1MDAgPyAnY3JpdCcgOiBzLmNvMlBwbSA+IDE1MDAgPyAnd2FybicgOiAnb2snKTtcblxuICAgIC8vIFdhdGVyIEdhdWdlXG4gICAgdGhpcy52YWxIMm8udGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMud2F0ZXJMKX0gTGA7XG4gICAgdGhpcy5kZWx0YUgyby50ZXh0Q29udGVudCA9IGAke3MuZGVsdGFXYXRlciA+PSAwID8gJysnIDogJyd9JHtNYXRoLnJvdW5kKHMuZGVsdGFXYXRlcil9TGA7XG4gICAgdGhpcy5iYXJIMm8uc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChzLndhdGVyTCAvIDYwMCkgKiAxMDApKX0lYDtcbiAgICB0aGlzLmJhckgyby5zdHlsZS5iYWNrZ3JvdW5kID0gcy53YXRlckwgPCAxNDAgPyAnI2Y4NzE3MScgOiAnIzYwYTVmYSc7XG4gICAgdGhpcy5zZXRHYXVnZUFsZXJ0KHRoaXMuZ2F1Z2VIMm8sIHMud2F0ZXJMIDwgODAgPyAnY3JpdCcgOiBzLndhdGVyTCA8IDE1MCA/ICd3YXJuJyA6ICdvaycpO1xuXG4gICAgLy8gQmF0dGVyeSAmIE5ldCBQb3dlciBHYXVnZVxuICAgIHRoaXMudmFsUHdyLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzLmJhdHRlcnlLd2gpfS8ke3MuYmF0dGVyeU1heEt3aH1gO1xuICAgIHRoaXMuZGVsdGFQd3IudGV4dENvbnRlbnQgPSBgJHtzLm5ldFBvd2VyS3cgPj0gMCA/ICcrJyA6ICcnfSR7cy5uZXRQb3dlckt3LnRvRml4ZWQoMSl9a1dgO1xuICAgIGNvbnN0IGJhdHRQY3QgPSAocy5iYXR0ZXJ5S3doIC8gTWF0aC5tYXgoMSwgcy5iYXR0ZXJ5TWF4S3doKSkgKiAxMDA7XG4gICAgdGhpcy5iYXJQd3Iuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGJhdHRQY3QpKX0lYDtcbiAgICB0aGlzLmJhclB3ci5zdHlsZS5iYWNrZ3JvdW5kID0gcy5icm93bm91dCA/ICcjZjg3MTcxJyA6IGJhdHRQY3QgPCAyNSA/ICcjZmJiZjI0JyA6ICcjMzRkMzk5JztcbiAgICB0aGlzLnNldEdhdWdlQWxlcnQodGhpcy5nYXVnZVB3ciwgcy5icm93bm91dCA/ICdjcml0JyA6IGJhdHRQY3QgPCAyMiA/ICd3YXJuJyA6ICdvaycpO1xuXG4gICAgLy8gTW9yYWxlIEdhdWdlXG4gICAgdGhpcy52YWxNb3JhbGUudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMubW9yYWxlKX0lYDtcbiAgICB0aGlzLnZhbENyZXcudGV4dENvbnRlbnQgPSBgJHtzLmNyZXdBbGl2ZX0vMTJgO1xuICAgIHRoaXMuYmFyTW9yYWxlLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzLm1vcmFsZSkpfSVgO1xuICAgIHRoaXMuYmFyTW9yYWxlLnN0eWxlLmJhY2tncm91bmQgPSBzLm1vcmFsZSA8IDMwID8gJyNmODcxNzEnIDogcy5tb3JhbGUgPCA1NSA/ICcjZmJiZjI0JyA6ICcjYTc4YmZhJztcbiAgICB0aGlzLnNldEdhdWdlQWxlcnQodGhpcy5nYXVnZU1vcmFsZSwgcy5tb3JhbGUgPCAyNSA/ICdjcml0JyA6IHMubW9yYWxlIDwgNDUgPyAnd2FybicgOiAnb2snKTtcblxuICAgIC8vIFdhcm5pbmcgUmliYm9uXG4gICAgaWYgKHMuYWN0aXZlV2FybmluZ3MubGVuZ3RoID4gMCAmJiBpc1BsYXlpbmcpIHtcbiAgICAgIHRoaXMuYWxlcnRSaWJib24udGV4dENvbnRlbnQgPSBgQUxFUlQ6ICR7cy5hY3RpdmVXYXJuaW5ncy5zbGljZSgwLCAyKS5qb2luKCcgIFx1MjAyMiAgJyl9YDtcbiAgICAgIHRoaXMuYWxlcnRSaWJib24uY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsZXJ0UmliYm9uLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gRGVjayBMaXZlIFJlYWRvdXRzXG4gICAgdGhpcy52YWxIMlN0YXR1cy50ZXh0Q29udGVudCA9XG4gICAgICBzLmgyQnVmZmVyIDwgMTIgPyAnTE9XIEhcdTIwODIgKEJPT1NUIEVMRUMpJyA6IHMuaDJCdWZmZXIgPiA4NSA/ICdTVVJQTFVTIEhcdTIwODInIDogJ0JBTEFOQ0VEJztcbiAgICB0aGlzLnZhbEgyU3RhdHVzLnN0eWxlLmNvbG9yID0gcy5oMkJ1ZmZlciA8IDEyID8gJyNmYmJmMjQnIDogJyMzOGJkZjgnO1xuXG4gICAgdGhpcy52YWxDcm9wSGVhbHRoLnRleHRDb250ZW50ID1cbiAgICAgIHMuY3JvcEhlYWx0aCA+IDcwXG4gICAgICAgID8gYCR7TWF0aC5yb3VuZChzLmNyb3BIZWFsdGgpfSUgVEhSSVZJTkdgXG4gICAgICAgIDogcy5jcm9wSGVhbHRoID4gNDBcbiAgICAgICAgPyBgJHtNYXRoLnJvdW5kKHMuY3JvcEhlYWx0aCl9JSBTVFJFU1NFRGBcbiAgICAgICAgOiBgJHtNYXRoLnJvdW5kKHMuY3JvcEhlYWx0aCl9JSBXSUxUSU5HYDtcbiAgICB0aGlzLnZhbENyb3BIZWFsdGguc3R5bGUuY29sb3IgPSBzLmNyb3BIZWFsdGggPiA3MCA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0JztcbiAgICB0aGlzLnZhbEZvb2QudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuZm9vZFJhdGlvbnMpfSByYXRpb25zYDtcblxuICAgIHRoaXMudmFsU29sYXJLdy50ZXh0Q29udGVudCA9IGAke3Muc29sYXJPdXRwdXRLdy50b0ZpeGVkKDEpfSBrVyBJTmA7XG4gICAgdGhpcy52YWxMb2FkS3cudGV4dENvbnRlbnQgPSBgJHtzLnBvd2VyRGVtYW5kS3cudG9GaXhlZCgxKX0ga1dgO1xuXG4gICAgaWYgKHMuYmF0dGVyeVVwZ3JhZGVzID49IDMpIHtcbiAgICAgIHRoaXMuYnRuRXhwYW5kQmF0dC50ZXh0Q29udGVudCA9IGBCQVRURVJZIE1BWCAoJHtzLmJhdHRlcnlNYXhLd2h9IGtXaClgO1xuICAgICAgdGhpcy5idG5FeHBhbmRCYXR0LmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5FeHBhbmRCYXR0LnRleHRDb250ZW50ID0gYEVYUEFORCBCQVRURVJZICgrNDAga1doIFx1MjAyMiAyNSBrV2gpYDtcbiAgICAgIHRoaXMuYnRuRXhwYW5kQmF0dC5kaXNhYmxlZCA9IHMuYmF0dGVyeUt3aCA8IDMwO1xuICAgIH1cblxuICAgIHRoaXMuYnRuRG9ybVJlcm91dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5jb250cm9scy5kb3JtUmVyb3V0ZSk7XG4gICAgdGhpcy5idG5Eb3JtUmVyb3V0ZS50ZXh0Q29udGVudCA9IHMuY29udHJvbHMuZG9ybVJlcm91dGVcbiAgICAgID8gJ0RPUk0gUkVST1VURTogT04gKERBUkspJ1xuICAgICAgOiAnRE9STSBSRVJPVVRFOiBPRkYgKC01LjUga1cpJztcblxuICAgIHRoaXMudmFsQ2hhcnRlci50ZXh0Q29udGVudCA9IGBUUlVTVCAke01hdGgucm91bmQocy5jaGFydGVyVHJ1c3QpfSVgO1xuICAgIHRoaXMudmFsQ3Jld1NwZWVkLnRleHRDb250ZW50ID1cbiAgICAgIHMuY3Jld1NwZWVkRmFjdG9yIDwgMC45MlxuICAgICAgICA/IGAke01hdGgucm91bmQocy5jcmV3U3BlZWRGYWN0b3IgKiAxMDApfSUgSFlQT1hJQSBGQVRJR1VFYFxuICAgICAgICA6ICcxMDAlIE5PTUlOQUwnO1xuICAgIHRoaXMudmFsQ3Jld1NwZWVkLnN0eWxlLmNvbG9yID0gcy5jcmV3U3BlZWRGYWN0b3IgPCAwLjkyID8gJyNmODcxNzEnIDogJyMzNGQzOTknO1xuXG4gICAgdGhpcy5taXNzaW9uTG9nLnRleHRDb250ZW50ID0gcy5sYXN0TG9nO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRHYXVnZUFsZXJ0KGVsOiBIVE1MRWxlbWVudCwgbGV2ZWw6ICdvaycgfCAnd2FybicgfCAnY3JpdCcpOiB2b2lkIHtcbiAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgbGV2ZWwgPT09ICd3YXJuJyk7XG4gICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnY3JpdCcsIGxldmVsID09PSAnY3JpdCcpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FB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LElBQUk7QUFDZCxXQUFLLG9CQUFvQjtBQUN6QixXQUFLLE9BQU87QUFBQSxJQUNkO0FBRUEsVUFBTSxJQUFJLGNBQWMsS0FBSyxPQUFPLGNBQWMsY0FBYztBQUdoRSxVQUFNLFVBQVUsTUFBWTtBQUMxQixXQUFLLE9BQU87QUFDWiw0QkFBc0IsT0FBTztBQUFBLElBQy9CO0FBQ0EsMEJBQXNCLE9BQU87QUFHN0IsVUFBTSxrQkFBa0IsT0FBTztBQUFBLE1BQzdCLFFBQVEsSUFBSSxNQUFNO0FBQUEsTUFDbEIsT0FBTyxJQUFJLE1BQU07QUFBQSxNQUNqQixPQUFPLElBQUksTUFBTTtBQUFBLE1BQ2pCLEtBQUssT0FBTyxJQUFJLE1BQU0sSUFBSSxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ3BDLE9BQU8sT0FBTyxJQUFJLE1BQU0sTUFBTSxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ3hDLFFBQVEsS0FBSyxNQUFNLElBQUksTUFBTSxNQUFNO0FBQUEsTUFDbkMsUUFBUSxLQUFLLE1BQU0sSUFBSSxNQUFNLE1BQU07QUFBQSxNQUNuQyxZQUFZLEtBQUssTUFBTSxJQUFJLE1BQU0sVUFBVTtBQUFBLE1BQzNDLFFBQVEsS0FBSyxNQUFNLElBQUksTUFBTSxNQUFNO0FBQUEsTUFDbkMsU0FBUyxJQUFJLE1BQU07QUFBQSxNQUNuQixRQUFRLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLElBQzNCO0FBRUEsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLGdCQUFnQjtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxJQUFJLENBQUM7QUFDbkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQUksS0FBSyxFQUFFO0FBQUEsUUFDYjtBQUNBLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFdBQVcsU0FBUyxDQUFDO0FBQ3pCLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFdBQVcsU0FBUyxDQUFDO0FBQ3pCLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFBQSxNQUNBO0FBQUEsTUFDQSxTQUFTO0FBQUEsSUFDWDtBQUFBLEVBQ0Y7QUFFQSxPQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

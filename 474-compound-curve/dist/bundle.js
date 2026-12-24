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

  // src/finance.ts
  var TOTAL_QUARTERS = 108;
  var START_AGE = 18;
  var HYSA_APY = 0.042;
  var COMPOUNDING_N = 12;
  var QUARTER_YEARS = 0.25;
  var MILESTONES = [
    {
      id: "efund_1k",
      title: "First $1,000 Safety Net",
      subtitle: "Your emergency fund can now absorb sudden car repairs.",
      badgeIndex: 0
    },
    {
      id: "efund_3mo",
      title: "3-Month Emergency Cushion",
      subtitle: "Full 3 months of essential expenses saved at 4.2% APY!",
      badgeIndex: 0
    },
    {
      id: "debt_free",
      title: "Debt-Free Champion",
      subtitle: "Zero high-APR credit card debt\u2014interest works for you, not against you.",
      badgeIndex: 1
    },
    {
      id: "prime_credit",
      title: "Prime Credit (750+)",
      subtitle: "Low utilization and on-time payments unlocked top-tier credit.",
      badgeIndex: 1
    },
    {
      id: "invest_25k",
      title: "Compound Takeoff ($25k)",
      subtitle: "Your diversified index fund crossed $25,000 and is snowballing!",
      badgeIndex: 2
    },
    {
      id: "networth_100k",
      title: "Six-Figure Club ($100k)",
      subtitle: "$100,000 Net Worth! Compound interest is now a powerhouse.",
      badgeIndex: 2
    },
    {
      id: "networth_250k",
      title: "Quarter-Millionaire",
      subtitle: "$250,000 Net Worth\u2014your early discipline paid off massively.",
      badgeIndex: 3
    },
    {
      id: "age45_ready",
      title: "Age 45 Retirement Ready",
      subtitle: "Reached Age 45 with $400,000+ Net Worth and financial freedom!",
      badgeIndex: 3
    }
  ];
  function compoundAmount(principal, annualRate, n = COMPOUNDING_N, years = QUARTER_YEARS) {
    if (principal <= 0) return 0;
    return principal * Math.pow(1 + annualRate / n, n * years);
  }
  function nextRand(state) {
    let t = state.rngSeed += 1831565813;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function getNetWorth(state) {
    return Math.round(state.emergencyFund + state.indexFund - state.creditCardDebt - state.loanDebt);
  }
  function getPortfolioExpectedAPR(style) {
    if (style === "balanced") return 0.062;
    if (style === "hype") return 0.065;
    return 0.082;
  }
  function createInitialFinanceState(seed = 4742026) {
    const initial = {
      quarter: 0,
      age: START_AGE,
      monthlyIncome: 2400,
      monthlyEssentials: 1450,
      emergencyFund: 500,
      indexFund: 0,
      creditCardDebt: 0,
      creditLimit: 3500,
      creditCardAPR: 0.2499,
      loanDebt: 0,
      loanAPR: 0.065,
      loanMonthlyPayment: 0,
      creditScore: 650,
      onTimeQuarters: 0,
      missedQuarters: 0,
      hasComprehensiveAuto: false,
      hasHealthShield: false,
      hasEmployerMatch: false,
      portfolioStyle: "index",
      carReliabilityPenalty: 0,
      allocEmergency: 250,
      allocInvest: 250,
      allocLifestyle: 450,
      creditPayMode: "full",
      principalContributed: 500,
      compoundEarned: 0,
      debtInterestPaid: 0,
      everHadCardDebt: false,
      unlockedMilestones: [],
      lastQuarterNote: "Age 18 Q1: Set your monthly savings, investing, and credit card plan, then advance!",
      lastQuarterCompoundDelta: 0,
      lastQuarterDebtInterest: 0,
      history: [],
      seenEvents: [],
      rngSeed: seed
    };
    initial.history.push(makeHistoryPoint(initial));
    return initial;
  }
  function makeHistoryPoint(state, milestoneBadgeIndex) {
    const totalAssets = Math.round(state.emergencyFund + state.indexFund);
    const totalDebt = Math.round(state.creditCardDebt + state.loanDebt);
    return {
      quarter: state.quarter,
      age: Number((START_AGE + state.quarter * 0.25).toFixed(2)),
      netWorth: totalAssets - totalDebt,
      totalAssets,
      emergencyFund: Math.round(state.emergencyFund),
      indexFund: Math.round(state.indexFund),
      totalDebt,
      creditCardDebt: Math.round(state.creditCardDebt),
      loanDebt: Math.round(state.loanDebt),
      creditScore: Math.round(state.creditScore),
      compoundEarnedCumulative: Math.round(state.compoundEarned),
      principalContributedCumulative: Math.round(state.principalContributed),
      interestPaidCumulative: Math.round(state.debtInterestPaid),
      milestoneBadgeIndex
    };
  }
  function stepQuarter(state) {
    if (state.quarter >= TOTAL_QUARTERS) {
      return { newlyUnlocked: [], marketReturnPct: 0 };
    }
    state.quarter += 1;
    state.age = Number((START_AGE + state.quarter * 0.25).toFixed(2));
    if (state.quarter % 4 === 0) {
      state.monthlyIncome = Math.round(state.monthlyIncome * 1.036);
      state.monthlyEssentials = Math.round(state.monthlyEssentials * 1.018);
      if (state.creditScore >= 680) {
        state.creditLimit = Math.min(25e3, Math.round(state.creditLimit + 600));
      }
    }
    const eFundBefore = state.emergencyFund;
    const eFundAfter = compoundAmount(eFundBefore, HYSA_APY, COMPOUNDING_N, QUARTER_YEARS);
    const eFundGain = eFundAfter - eFundBefore;
    state.emergencyFund = eFundAfter;
    const rand = nextRand(state);
    let annualMarketRate = getPortfolioExpectedAPR(state.portfolioStyle);
    if (state.portfolioStyle === "index") {
      annualMarketRate += (rand - 0.48) * 0.12;
    } else if (state.portfolioStyle === "balanced") {
      annualMarketRate += (rand - 0.5) * 0.05;
    } else {
      annualMarketRate += (rand - 0.54) * 0.42;
    }
    const idxBefore = state.indexFund;
    const idxAfter = compoundAmount(idxBefore, annualMarketRate, COMPOUNDING_N, QUARTER_YEARS);
    const idxGain = idxAfter - idxBefore;
    state.indexFund = Math.max(0, idxAfter);
    const quarterCompound = eFundGain + idxGain;
    state.compoundEarned += quarterCompound;
    state.lastQuarterCompoundDelta = Math.round(quarterCompound);
    let ccInterest = 0;
    if (state.creditCardDebt > 0) {
      state.everHadCardDebt = true;
      const ccAfter = compoundAmount(state.creditCardDebt, state.creditCardAPR, COMPOUNDING_N, QUARTER_YEARS);
      ccInterest = ccAfter - state.creditCardDebt;
      state.creditCardDebt = ccAfter;
      state.debtInterestPaid += ccInterest;
    }
    let loanInterest = 0;
    if (state.loanDebt > 0) {
      const loanAfter = compoundAmount(state.loanDebt, state.loanAPR, COMPOUNDING_N, QUARTER_YEARS);
      loanInterest = loanAfter - state.loanDebt;
      state.loanDebt = loanAfter;
      state.debtInterestPaid += loanInterest;
    }
    state.lastQuarterDebtInterest = Math.round(ccInterest + loanInterest);
    const insuranceAdd = (state.hasComprehensiveAuto ? 65 : 0) + (state.hasHealthShield ? 45 : 0);
    const loanReqMonthly = state.loanDebt > 0 ? Math.min(state.loanDebt / 3, state.loanMonthlyPayment) : 0;
    const fixedMonthly = state.monthlyEssentials + insuranceAdd + loanReqMonthly;
    const quarterlyCashIn = state.monthlyIncome * 3;
    const quarterlyFixedOut = fixedMonthly * 3;
    if (state.loanDebt > 0) {
      const paidLoan = Math.min(state.loanDebt, loanReqMonthly * 3);
      state.loanDebt = Math.max(0, state.loanDebt - paidLoan);
      if (state.loanDebt < 1) {
        state.loanDebt = 0;
        state.loanMonthlyPayment = 0;
      }
    }
    let availableForQuarter = quarterlyCashIn - quarterlyFixedOut;
    const lifestyleCost = state.allocLifestyle * 3;
    availableForQuarter -= lifestyleCost;
    let ccPaidThisQuarter = 0;
    let paidOnTime = true;
    if (state.creditCardDebt > 0) {
      const minPaymentQuarter = Math.min(
        state.creditCardDebt,
        Math.max(105, state.creditCardDebt * 0.06)
        // ~2%/mo minimum
      );
      let targetPay = minPaymentQuarter;
      if (state.creditPayMode === "extra") {
        targetPay = Math.min(state.creditCardDebt, minPaymentQuarter + 750);
      } else if (state.creditPayMode === "full") {
        targetPay = state.creditCardDebt;
      }
      if (availableForQuarter >= targetPay) {
        ccPaidThisQuarter = targetPay;
        availableForQuarter -= targetPay;
        state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
      } else if (availableForQuarter >= minPaymentQuarter) {
        ccPaidThisQuarter = Math.max(minPaymentQuarter, availableForQuarter);
        availableForQuarter -= ccPaidThisQuarter;
        state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
      } else {
        const shortfall = minPaymentQuarter - Math.max(0, availableForQuarter);
        if (state.emergencyFund >= shortfall) {
          state.emergencyFund -= shortfall;
          ccPaidThisQuarter = minPaymentQuarter;
          availableForQuarter = Math.min(0, availableForQuarter);
          state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
        } else {
          paidOnTime = false;
        }
      }
    }
    if (availableForQuarter < 0) {
      state.creditCardDebt += Math.abs(availableForQuarter);
      state.everHadCardDebt = true;
      availableForQuarter = 0;
    }
    const desiredEF = state.allocEmergency * 3;
    const desiredInv = state.allocInvest * 3;
    const desiredTotal = desiredEF + desiredInv;
    let actualEF = 0;
    let actualInv = 0;
    if (desiredTotal > 0 && availableForQuarter > 0) {
      const scale = Math.min(1, availableForQuarter / desiredTotal);
      actualEF = desiredEF * scale;
      actualInv = desiredInv * scale;
      const leftover = availableForQuarter - (actualEF + actualInv);
      actualEF += leftover;
    } else if (availableForQuarter > 0) {
      actualEF = availableForQuarter;
    }
    state.emergencyFund += actualEF;
    state.principalContributed += actualEF;
    let matchBonus = 0;
    if (state.hasEmployerMatch && actualInv > 0) {
      matchBonus = Math.min(actualInv * 0.5, quarterlyCashIn * 0.05);
    }
    state.indexFund += actualInv + matchBonus;
    state.principalContributed += actualInv;
    if (paidOnTime) {
      state.onTimeQuarters += 1;
    } else {
      state.missedQuarters += 1;
    }
    state.creditScore = computeCreditScore(state);
    const newlyUnlocked = evaluateMilestones(state);
    const badgeIdx = newlyUnlocked.length > 0 ? newlyUnlocked[0].badgeIndex : void 0;
    const notes = [];
    if (state.lastQuarterCompoundDelta > 0) {
      notes.push(`Compound growth earned +$${state.lastQuarterCompoundDelta.toLocaleString()}`);
    } else if (state.lastQuarterCompoundDelta < 0) {
      notes.push(`Market dip: -$${Math.abs(state.lastQuarterCompoundDelta).toLocaleString()} (stay diversified!)`);
    }
    if (ccInterest > 8) {
      notes.push(`Card APR added +$${Math.round(ccInterest).toLocaleString()} in interest!`);
    } else if (matchBonus > 0) {
      notes.push(`Employer match added +$${Math.round(matchBonus).toLocaleString()}!`);
    }
    if (!paidOnTime) {
      notes.push("Missed minimum payment\u2014credit score took a hit!");
    }
    state.lastQuarterNote = notes.length > 0 ? `Age ${state.age.toFixed(1)}: ${notes.join(" \xB7 ")}` : `Age ${state.age.toFixed(1)}: Steady quarter! Cash flow balanced.`;
    state.history.push(makeHistoryPoint(state, badgeIdx));
    return {
      newlyUnlocked,
      marketReturnPct: annualMarketRate * 100
    };
  }
  function computeCreditScore(state) {
    const paymentBoost = Math.min(105, state.onTimeQuarters * 2.2) - state.missedQuarters * 48;
    const utilization = state.creditLimit > 0 ? state.creditCardDebt / state.creditLimit : 0;
    let utilScore = 0;
    if (utilization <= 0.01) utilScore = 75;
    else if (utilization <= 0.1) utilScore = 82;
    else if (utilization <= 0.3) utilScore = 48;
    else if (utilization <= 0.5) utilScore = -18;
    else if (utilization <= 0.8) utilScore = -75;
    else utilScore = -130;
    const ageHistory = Math.min(48, state.quarter / TOTAL_QUARTERS * 48);
    const annualIncome = Math.max(1, state.monthlyIncome * 12);
    const dti = (state.creditCardDebt + state.loanDebt) / annualIncome;
    const dtiAdj = dti < 0.15 ? 20 : dti < 0.4 ? 0 : -Math.min(60, (dti - 0.4) * 80);
    const raw = 605 + paymentBoost + utilScore + ageHistory + dtiAdj;
    return Math.max(300, Math.min(850, Math.round(raw)));
  }
  function evaluateMilestones(state) {
    const unlocked = [];
    const nw = getNetWorth(state);
    const checks = {
      efund_1k: state.emergencyFund >= 1e3,
      efund_3mo: state.emergencyFund >= state.monthlyEssentials * 3,
      debt_free: state.creditCardDebt <= 0 && (state.everHadCardDebt && state.quarter >= 4 || state.quarter >= 28),
      prime_credit: state.creditScore >= 750,
      invest_25k: state.indexFund >= 25e3,
      networth_100k: nw >= 1e5,
      networth_250k: nw >= 25e4,
      age45_ready: state.quarter >= TOTAL_QUARTERS && nw >= 4e5
    };
    for (const m of MILESTONES) {
      if (!state.unlockedMilestones.includes(m.id) && checks[m.id]) {
        state.unlockedMilestones.push(m.id);
        unlocked.push(m);
      }
    }
    return unlocked;
  }
  function formatCurrency(amount) {
    const neg = amount < 0;
    const abs = Math.abs(Math.round(amount));
    if (abs >= 1e6) {
      return `${neg ? "-" : ""}$${(abs / 1e6).toFixed(2)}M`;
    }
    return `${neg ? "-" : ""}$${abs.toLocaleString("en-US")}`;
  }

  // src/events.ts
  function pickEventForQuarter(state) {
    const q = state.quarter;
    const age = state.age;
    if (q === 6 && !state.seenEvents.includes("car_breakdown_1")) {
      state.seenEvents.push("car_breakdown_1");
      return makeCarBreakdownEvent(state, "car_breakdown_1", 1150, "Alternator & Battery Failure");
    }
    if (q === 12 && !state.seenEvents.includes("employer_match")) {
      state.seenEvents.push("employer_match");
      return {
        id: "employer_match",
        category: "Investing Milestone",
        iconIndex: 2,
        title: "Employer 401(k) Match Unlocked!",
        description: "Your employer offers a 50% match on index fund investments up to 5% of your pay. That is an instant 50% return before compound interest even starts!",
        choices: [
          {
            id: "enable_match",
            label: "Enroll & Automate Index Investing",
            tag: "Free 50% Match",
            tagStyle: "good",
            description: "Enables automatic employer match every quarter and sets Index Fund to at least $300/mo.",
            apply: (s) => {
              s.hasEmployerMatch = true;
              s.allocInvest = Math.max(s.allocInvest, 300);
              return "Enrolled in employer match! Free match money now compounds in your index fund.";
            }
          },
          {
            id: "skip_match",
            label: "Keep Extra Cash for Spending",
            tag: "No Match",
            tagStyle: "warn",
            description: "Skip the match for now and keep +$150/mo in lifestyle spending.",
            apply: (s) => {
              s.allocLifestyle += 150;
              return "Skipped employer match\u2014watch how much compound growth you leave on the table.";
            }
          }
        ]
      };
    }
    if (q === 18 && !state.seenEvents.includes("apr_trap_offer")) {
      state.seenEvents.push("apr_trap_offer");
      return {
        id: "apr_trap_offer",
        category: "Credit Decision",
        iconIndex: 1,
        title: "Shiny New Laptop & 26.99% APR Store Card",
        description: 'A retailer offers a $1,600 laptop with "$0 down and easy $35 minimum payments!" \u2014 buried in the fine print is a 26.99% APR compounded monthly.',
        choices: [
          {
            id: "take_trap",
            label: "Finance on Store Card (Min Payments)",
            tag: "+$1,600 @ 26.99% APR",
            tagStyle: "warn",
            description: "Adds $1,600 to credit card debt and switches payment mode to Minimum Only.",
            apply: (s) => {
              s.creditCardDebt += 1600;
              s.creditCardAPR = 0.2699;
              s.creditPayMode = "minimum";
              s.everHadCardDebt = true;
              return "Financed $1,600 at 26.99% APR! Watch the red debt line snowball if you stay on minimums.";
            }
          },
          {
            id: "buy_efund",
            label: "Buy Refurbished ($650) from Savings",
            tag: "-$650 Savings",
            tagStyle: "good",
            disabled: state.emergencyFund < 650,
            disabledReason: "Need $650 in Emergency Fund",
            description: "Avoid high-APR debt completely and keep your credit utilization spotless.",
            apply: (s) => {
              s.emergencyFund -= 650;
              return "Paid $650 cash for a refurbished laptop\u2014zero APR interest paid!";
            }
          },
          {
            id: "wait_save",
            label: "Wait & Keep Using Current Setup",
            tag: "$0 Cost",
            tagStyle: "good",
            description: "Delay the purchase and invest $150 extra into your index fund instead.",
            apply: (s) => {
              s.indexFund += 150;
              s.principalContributed += 150;
              return "Delayed gratification! Put $150 to work compounding in your index fund.";
            }
          }
        ]
      };
    }
    if (q % 8 !== 0) {
      if (q > 10 && q % 4 === 2 && state.carReliabilityPenalty > 0 && nextRand(state) < 0.38) {
        state.carReliabilityPenalty = Math.max(0, state.carReliabilityPenalty - 1);
        return makeCarBreakdownEvent(state, `car_extra_${q}`, 1450, "Transmission Slip & Tow");
      }
      return null;
    }
    const pool = [];
    if (!state.seenEvents.includes("auto_insurance")) {
      pool.push(() => {
        const discount = state.creditScore >= 720 ? 15 : 0;
        const cost = 65 - discount;
        return {
          id: "auto_insurance",
          category: "Insurance Choice",
          iconIndex: 0,
          title: "Auto Insurance Renewal",
          description: discount > 0 ? `Your strong credit score (${state.creditScore}) earned a $15/mo discount! Upgrade to Comprehensive coverage to slash sudden car repair bills by 70%.` : "Choose your auto coverage tier. Comprehensive costs $65/mo more but cuts unexpected car breakdown bills by 70%.",
          choices: [
            {
              id: "buy_comp",
              label: "Comprehensive Coverage",
              tag: `+$${cost}/mo`,
              tagStyle: "good",
              description: "Protects your emergency fund by covering 70% of future car breakdown costs.",
              apply: (s) => {
                s.hasComprehensiveAuto = true;
                s.seenEvents.push("auto_insurance");
                return "Comprehensive auto insurance active\u2014future repair bills reduced by 70%!";
              }
            },
            {
              id: "min_auto",
              label: "Keep Minimum Liability",
              tag: "$0 extra/mo",
              tagStyle: "neutral",
              description: "Lower monthly bill, but you pay 100% of any car breakdown repairs.",
              apply: (s) => {
                s.seenEvents.push("auto_insurance");
                return "Kept minimum auto insurance\u2014make sure your emergency fund is ready!";
              }
            }
          ]
        };
      });
    }
    if (!state.seenEvents.includes("career_cert") && age >= 21) {
      pool.push(() => ({
        id: "career_cert",
        category: "Career & Education",
        iconIndex: 3,
        title: "Industry Certification Program",
        description: "A 6-month professional certification costs $2,400 and boosts your monthly take-home pay by +$650/mo for the rest of your career.",
        choices: [
          {
            id: "cert_cash",
            label: "Pay from Emergency Fund",
            tag: "-$2,400 \xB7 +$650/mo",
            tagStyle: "good",
            disabled: state.emergencyFund < 2400,
            disabledReason: "Need $2,400 in Emergency Fund",
            description: "Zero debt! Massive permanent boost to monthly cash flow.",
            apply: (s) => {
              s.emergencyFund -= 2400;
              s.monthlyIncome += 650;
              s.seenEvents.push("career_cert");
              return "Earned certification debt-free! Monthly income jumped +$650/mo.";
            }
          },
          {
            id: "cert_loan",
            label: "Take Low-APR Career Loan",
            tag: `${state.creditScore >= 720 ? "5.5%" : "8.5%"} Loan \xB7 +$650/mo`,
            tagStyle: "good",
            description: "Borrow $2,400 at a fixed student/career APR ($95/mo payment) to unlock the raise.",
            apply: (s) => {
              s.loanDebt += 2400;
              s.loanAPR = s.creditScore >= 720 ? 0.055 : 0.085;
              s.loanMonthlyPayment += 95;
              s.monthlyIncome += 650;
              s.seenEvents.push("career_cert");
              return "Completed certification with a career loan! Income boosted +$650/mo.";
            }
          },
          {
            id: "cert_skip",
            label: "Skip Certification",
            tag: "Stay Current",
            tagStyle: "neutral",
            description: "Keep your current income and savings untouched.",
            apply: (s) => {
              s.seenEvents.push("career_cert");
              return "Passed on certification to preserve short-term savings.";
            }
          }
        ]
      }));
    }
    if (!state.seenEvents.includes("diversification_choice") && age >= 24) {
      pool.push(() => ({
        id: "diversification_choice",
        category: "Investing Strategy",
        iconIndex: 2,
        title: "Portfolio Diversification Checkup",
        description: 'A friend brags about going "all-in" on a single trendy tech stock. How should your investment portfolio be structured?',
        choices: [
          {
            id: "stay_index",
            label: "Diversified Total-Market Index Fund",
            tag: "~8.2% APY \xB7 Low Fee",
            tagStyle: "good",
            description: "Own thousands of companies for steady long-term compounding.",
            apply: (s) => {
              s.portfolioStyle = "index";
              s.seenEvents.push("diversification_choice");
              return "Stayed diversified in low-cost index funds\u2014optimal long-term compounding!";
            }
          },
          {
            id: "balanced_fund",
            label: "60/40 Stock & Bond Balanced Fund",
            tag: "~6.2% APY \xB7 Low Risk",
            tagStyle: "neutral",
            description: "Smoother ride with smaller market swings, slightly lower long-term growth.",
            apply: (s) => {
              s.portfolioStyle = "balanced";
              s.seenEvents.push("diversification_choice");
              return "Shifted to a 60/40 balanced fund for smoother, steadier returns.";
            }
          },
          {
            id: "hype_stock",
            label: "Concentrated Single Hype Stock",
            tag: "Extreme Volatility",
            tagStyle: "warn",
            description: "Huge potential swings up or down\u2014concentration risk can wreck compounding.",
            apply: (s) => {
              s.portfolioStyle = "hype";
              s.seenEvents.push("diversification_choice");
              return "Concentrated in a single hype stock\u2014brace for wild quarterly swings!";
            }
          }
        ]
      }));
    }
    if (!state.seenEvents.includes("lifestyle_creep") && age >= 26) {
      pool.push(() => ({
        id: "lifestyle_creep",
        category: "Budget Decision",
        iconIndex: 3,
        title: "Promotion & Apartment Upgrade?",
        description: "Congratulations on a +$550/mo raise! A sleek downtown apartment is available for +$500/mo more rent, or you can keep your cozy place and invest the raise.",
        choices: [
          {
            id: "invest_raise",
            label: "Keep Cozy Place & Invest Raise",
            tag: "+$550/mo Income",
            tagStyle: "good",
            description: "Avoid lifestyle creep and automatically route +$350/mo into index investing.",
            apply: (s) => {
              s.monthlyIncome += 550;
              s.allocInvest += 350;
              s.seenEvents.push("lifestyle_creep");
              return "Beat lifestyle creep! Your raise is now supercharging your compound curve.";
            }
          },
          {
            id: "luxury_apt",
            label: "Upgrade to Luxury Apartment",
            tag: "+$500/mo Rent",
            tagStyle: "warn",
            description: "Takes the raise (+$550/mo) but permanently increases essentials by +$500/mo.",
            apply: (s) => {
              s.monthlyIncome += 550;
              s.monthlyEssentials += 500;
              s.seenEvents.push("lifestyle_creep");
              return "Upgraded apartment! Lifestyle creep absorbed almost the entire raise.";
            }
          }
        ]
      }));
    }
    if (!state.seenEvents.includes("health_shield") && age >= 28) {
      pool.push(() => ({
        id: "health_shield",
        category: "Insurance Choice",
        iconIndex: 0,
        title: "Health & Dental Deductible Plan",
        description: "Open enrollment is here. Adding supplemental health protection costs $45/mo and shields you from surprise $2,000+ clinic bills.",
        choices: [
          {
            id: "add_health",
            label: "Add Supplemental Shield",
            tag: "+$45/mo",
            tagStyle: "good",
            description: "Caps unexpected medical expenses so you never have to raid your index fund.",
            apply: (s) => {
              s.hasHealthShield = true;
              s.seenEvents.push("health_shield");
              return "Supplemental health shield active\u2014protected against medical shocks.";
            }
          },
          {
            id: "skip_health",
            label: "Self-Insure with Savings",
            tag: "$0 extra/mo",
            tagStyle: "neutral",
            description: "Keep $45/mo free, relying on your emergency fund if medical bills arrive.",
            apply: (s) => {
              s.seenEvents.push("health_shield");
              return "Chose to self-insure\u2014keep your emergency fund well-stocked.";
            }
          }
        ]
      }));
    }
    if (pool.length === 0) {
      const r = nextRand(state);
      if (r < 0.45) {
        const repair = 1050 + Math.round(nextRand(state) * 750);
        return makeCarBreakdownEvent(state, `car_bd_${q}`, repair, "Unexpected Car Breakdown");
      }
      if (r < 0.78) {
        const bonus = 1200 + Math.round(state.monthlyIncome * 0.35);
        return {
          id: `bonus_${q}`,
          category: "Financial Windfall",
          iconIndex: 3,
          title: `Year-End Bonus: ${formatCurrency(bonus)}!`,
          description: `Great work this year! You received a ${formatCurrency(bonus)} net bonus. Where will it make the biggest impact?`,
          choices: [
            {
              id: "bonus_debt",
              label: state.creditCardDebt > 0 ? "Crush High-APR Card Debt" : "Boost Emergency Fund",
              tag: state.creditCardDebt > 0 ? "Saves 25% APR" : "4.2% APY",
              tagStyle: "good",
              description: state.creditCardDebt > 0 ? "Pay down high-interest credit card debt first; any remainder goes to savings." : "Strengthen your liquid emergency cushion.",
              apply: (s) => {
                if (s.creditCardDebt > 0) {
                  const paid = Math.min(s.creditCardDebt, bonus);
                  s.creditCardDebt -= paid;
                  const rem = bonus - paid;
                  s.emergencyFund += rem;
                  return `Crushed ${formatCurrency(paid)} of credit card debt!`;
                }
                s.emergencyFund += bonus;
                s.principalContributed += bonus;
                return `Added ${formatCurrency(bonus)} to your Emergency Fund!`;
              }
            },
            {
              id: "bonus_invest",
              label: "Invest Lump Sum in Index Fund",
              tag: "Long-Term Growth",
              tagStyle: "good",
              description: `Put all ${formatCurrency(bonus)} to work compounding until Age 45.`,
              apply: (s) => {
                s.indexFund += bonus;
                s.principalContributed += bonus;
                return `Invested ${formatCurrency(bonus)} into your diversified index fund!`;
              }
            },
            {
              id: "bonus_splurge",
              label: "Treat Yourself to a Getaway",
              tag: "Spend Now",
              tagStyle: "neutral",
              description: "Enjoy the bonus today\u2014no change to savings or debt.",
              apply: () => "Enjoyed a memorable getaway! Back to building the curve."
            }
          ]
        };
      }
      const bill = state.hasHealthShield ? 350 : 1650;
      return {
        id: `medical_${q}`,
        category: "Unexpected Expense",
        urgent: true,
        iconIndex: 1,
        title: "Sudden Dental & Clinic Bill",
        description: state.hasHealthShield ? `An unexpected clinic visit happened, but your Health Shield capped your bill at just ${formatCurrency(bill)}!` : `An unexpected dental & clinic bill of ${formatCurrency(bill)} just arrived. How will you cover it?`,
        choices: [
          {
            id: "med_efund",
            label: "Pay from Emergency Fund",
            tag: `-${formatCurrency(bill)}`,
            tagStyle: "good",
            disabled: state.emergencyFund < bill,
            disabledReason: `Need ${formatCurrency(bill)} in Emergency Fund`,
            description: "Avoid 24.99% APR credit card debt completely.",
            apply: (s) => {
              s.emergencyFund -= bill;
              return `Paid ${formatCurrency(bill)} from Emergency Fund\u2014zero debt added!`;
            }
          },
          {
            id: "med_card",
            label: "Put on Credit Card",
            tag: `+${formatCurrency(bill)} Debt`,
            tagStyle: "warn",
            description: "Adds to your high-APR credit card balance.",
            apply: (s) => {
              s.creditCardDebt += bill;
              s.everHadCardDebt = true;
              return `Charged ${formatCurrency(bill)} to credit card\u2014pay it down quickly to dodge APR!`;
            }
          }
        ]
      };
    }
    const pickIdx = Math.floor(nextRand(state) * pool.length);
    return pool[pickIdx]();
  }
  function makeCarBreakdownEvent(state, id, baseCost, title) {
    const bill = state.hasComprehensiveAuto ? Math.round(baseCost * 0.3) : baseCost;
    const cheapFix = Math.round(bill * 0.45);
    return {
      id,
      category: "Car Breakdown!",
      urgent: true,
      iconIndex: 0,
      title,
      description: state.hasComprehensiveAuto ? `Steam is pouring from under your hood! Your Comprehensive Auto Insurance covers 70%, leaving a ${formatCurrency(bill)} deductible.` : `Your car broke down on the way to work! The mechanic quotes ${formatCurrency(bill)} for a reliable repair. Drain your emergency fund or put it on your ${(state.creditCardAPR * 100).toFixed(1)}% APR credit card?`,
      choices: [
        {
          id: "car_efund",
          label: "Pay from Emergency Fund",
          tag: `-${formatCurrency(bill)} \xB7 0% APR`,
          tagStyle: "good",
          disabled: state.emergencyFund < bill,
          disabledReason: `Need ${formatCurrency(bill)} in Emergency Fund`,
          description: "Exactly what an emergency fund is for! Zero interest and credit score stays strong.",
          apply: (s) => {
            s.emergencyFund -= bill;
            return `Paid ${formatCurrency(bill)} car repair from Emergency Fund\u2014no high-APR debt!`;
          }
        },
        {
          id: "car_credit",
          label: `Put on Credit Card (${(state.creditCardAPR * 100).toFixed(1)}% APR)`,
          tag: `+${formatCurrency(bill)} Debt`,
          tagStyle: "warn",
          description: "Gets you back on the road immediately, but carrying this balance at high APR snowballs fast.",
          apply: (s) => {
            s.creditCardDebt += bill;
            s.everHadCardDebt = true;
            return `Charged ${formatCurrency(bill)} repair to credit card! Raise payoff mode to avoid APR snowball.`;
          }
        },
        {
          id: "car_patch",
          label: "Patch Job Repair",
          tag: `-${formatCurrency(cheapFix)} \xB7 Risky`,
          tagStyle: "neutral",
          disabled: state.emergencyFund < cheapFix,
          disabledReason: `Need ${formatCurrency(cheapFix)} in Emergency Fund`,
          description: "Cheaper upfront from savings, but increases the chance of another breakdown later.",
          apply: (s) => {
            s.emergencyFund -= cheapFix;
            s.carReliabilityPenalty += 1;
            return `Paid ${formatCurrency(cheapFix)} for a patch job\u2014car might act up again soon.`;
          }
        }
      ]
    };
  }

  // src/canvasView.ts
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  async function loadAllAssets() {
    const [backdrop, protagonist, badges, events] = await Promise.all([
      loadImage("assets/backgrounds/fintech_backdrop.png"),
      loadImage("assets/sprites/protagonist_stages_4x1.png"),
      loadImage("assets/sprites/milestone_badges_4x1.png"),
      loadImage("assets/sprites/event_icons_4x1.png")
    ]);
    return { backdrop, protagonist, badges, events, loaded: true };
  }
  function drawBadgeIcon(canvas, assets, badgeIndex) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const idx = Math.max(0, Math.min(3, badgeIndex));
    if (assets.badges) {
      const sx = idx * 512 + 92;
      const sy = 196;
      const sw = 328;
      const sh = 316;
      ctx.drawImage(assets.badges, sx, sy, sw, sh, 4, 4, canvas.width - 8, canvas.height - 8);
    } else {
      ctx.fillStyle = "#E8A838";
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawEventIcon(canvas, assets, iconIndex) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const idx = Math.max(0, Math.min(3, iconIndex));
    if (assets.events) {
      const sx = idx * 256 + 4;
      const sy = 44;
      const sw = 248;
      const sh = 212;
      ctx.drawImage(assets.events, sx, sy, sw, sh, 6, 8, canvas.width - 12, canvas.height - 16);
    }
  }
  var CanvasView = class {
    canvas;
    ctx;
    assets;
    width = 1280;
    height = 720;
    dpr = 1;
    animTime = 0;
    displayCreditScore = 650;
    hoverNormX = null;
    chartRect = { x: 0, y: 0, w: 0, h: 0 };
    particles = [];
    constructor(canvas, assets) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.assets = assets;
      this.handleResize();
      this.canvas.addEventListener("pointermove", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (x >= this.chartRect.x && x <= this.chartRect.x + this.chartRect.w && y >= this.chartRect.y && y <= this.chartRect.y + this.chartRect.h) {
          this.hoverNormX = (x - this.chartRect.x) / Math.max(1, this.chartRect.w);
        } else {
          this.hoverNormX = null;
        }
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoverNormX = null;
      });
    }
    setAssets(assets) {
      this.assets = assets;
    }
    handleResize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    spawnCelebration() {
      const cx = this.chartRect.w > 0 ? this.chartRect.x + this.chartRect.w * 0.5 : this.width * 0.35;
      const cy = this.chartRect.h > 0 ? this.chartRect.y + this.chartRect.h * 0.35 : this.height * 0.4;
      const colors = ["#E8A838", "#F5C451", "#1A8A68", "#2BB673", "#E06D53", "#FFFFFF"];
      for (let i = 0; i < 42; i++) {
        const angle = Math.PI * 2 * i / 42 + (Math.random() - 0.5) * 0.4;
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          size: 5 + Math.random() * 6,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 1.2 + Math.random() * 0.7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8
        });
      }
    }
    update(dt, finance) {
      this.animTime += dt;
      this.displayCreditScore += (finance.creditScore - this.displayCreditScore) * Math.min(1, dt * 6.5);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }
    render(screen, finance, spacerEl) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackdrop(ctx);
      if (screen === "title") {
        this.drawTitlePreviewCurve(ctx);
        return;
      }
      const rect = spacerEl ? spacerEl.getBoundingClientRect() : new DOMRect(16, 72, this.width - 360, this.height - 96);
      const pad = 4;
      const areaX = Math.max(8, rect.left + pad);
      const areaY = Math.max(64, rect.top + pad);
      const areaW = Math.max(240, rect.width - pad * 2);
      const areaH = Math.max(190, rect.height - pad * 2 - 34);
      const compact = areaH < 320 || areaW < 420;
      const topRowH = compact ? Math.min(108, areaH * 0.36) : Math.min(156, areaH * 0.31);
      const gap = compact ? 8 : 12;
      const dialW = compact ? Math.min(176, areaW * 0.45) : Math.min(255, areaW * 0.38);
      const charW = Math.max(120, areaW - dialW - gap);
      this.drawCharacterCard(ctx, areaX, areaY, charW, topRowH, finance, compact);
      this.drawCreditScoreDial(ctx, areaX + charW + gap, areaY, dialW, topRowH, finance, compact);
      const chartY = areaY + topRowH + gap;
      const chartH = Math.max(110, areaH - topRowH - gap);
      this.chartRect = { x: areaX, y: chartY, w: areaW, h: chartH };
      this.drawTrajectoryChart(ctx, areaX, chartY, areaW, chartH, finance, compact);
      this.drawParticles(ctx);
    }
    drawBackdrop(ctx) {
      ctx.fillStyle = "#FAF6F0";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.assets.backdrop) {
        const img = this.assets.backdrop;
        const scale = Math.max(this.width / img.width, this.height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
      }
      const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
      const shift = 0.03 * Math.sin(this.animTime * 0.7);
      grad.addColorStop(0, `rgba(255, 245, 224, ${0.14 + shift})`);
      grad.addColorStop(1, "rgba(250, 246, 240, 0.06)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawTitlePreviewCurve(ctx) {
      const padX = this.width * 0.08;
      const baseY = this.height * 0.82;
      const spanX = this.width * 0.84;
      const spanY = this.height * 0.52;
      const steps = 60;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = padX + u * spanX;
        const curveVal = (Math.pow(1.08, u * 27) - 1) / (Math.pow(1.08, 27) - 1);
        const wave = Math.sin(this.animTime * 1.4 + u * 5) * 4;
        const y = baseY - curveVal * spanY + wave;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(padX + spanX, baseY);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, baseY - spanY, 0, baseY);
      fill.addColorStop(0, "rgba(26, 138, 104, 0.22)");
      fill.addColorStop(1, "rgba(26, 138, 104, 0.01)");
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = padX + u * spanX;
        const curveVal = (Math.pow(1.08, u * 27) - 1) / (Math.pow(1.08, 27) - 1);
        const wave = Math.sin(this.animTime * 1.4 + u * 5) * 4;
        const y = baseY - curveVal * spanY + wave;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#1A8A68";
      ctx.lineWidth = 4;
      ctx.stroke();
      const tDot = this.animTime * 0.14 % 1;
      const dotX = padX + tDot * spanX;
      const dotVal = (Math.pow(1.08, tDot * 27) - 1) / (Math.pow(1.08, 27) - 1);
      const dotY = baseY - dotVal * spanY;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#F5C451";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1A8A68";
      ctx.stroke();
      ctx.restore();
    }
    drawRoundCard(ctx, x, y, w, h, radius = 16) {
      ctx.save();
      ctx.shadowColor = "rgba(45, 38, 28, 0.09)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = "rgba(255, 252, 247, 0.94)";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(182, 164, 140, 0.36)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }
    drawCharacterCard(ctx, x, y, w, h, finance, compact) {
      this.drawRoundCard(ctx, x, y, w, h, 16);
      let stage = 0;
      let stageLabel = "Starting Out";
      if (finance.age >= 42) {
        stage = 3;
        stageLabel = "Financial Freedom";
      } else if (finance.age >= 33) {
        stage = 2;
        stageLabel = "Prime Earner";
      } else if (finance.age >= 24) {
        stage = 1;
        stageLabel = "Early Career";
      }
      const avatarSize = Math.min(h - 18, compact ? 74 : 114);
      const ax = x + 12;
      const ay = y + (h - avatarSize) * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = "#F3EAD9";
      ctx.fill();
      ctx.clip();
      if (this.assets.protagonist) {
        const bob = Math.sin(this.animTime * 2.4) * 1.8;
        const sx = stage * 512 + 104;
        const sy = 212;
        const sw = 304;
        const sh = 300;
        ctx.drawImage(this.assets.protagonist, sx, sy, sw, sh, ax, ay + bob, avatarSize, avatarSize);
      }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(217, 148, 34, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      const tx = ax + avatarSize + 14;
      const maxTw = Math.max(60, w - (tx - x) - 12);
      ctx.save();
      ctx.fillStyle = "#1A8A68";
      ctx.font = `700 ${compact ? 11 : 12}px VarelaRound, sans-serif`;
      ctx.fillText(`STAGE ${stage + 1} \xB7 ${stageLabel.toUpperCase()}`, tx, y + (compact ? 24 : 30), maxTw);
      ctx.fillStyle = "#1F2A37";
      ctx.font = `700 ${compact ? 16 : 20}px SpaceMono, monospace`;
      ctx.fillText(`Age ${finance.age.toFixed(1)}`, tx, y + (compact ? 45 : 56), maxTw);
      ctx.fillStyle = "#5A6572";
      ctx.font = `${compact ? 11 : 12.5}px VarelaRound, sans-serif`;
      ctx.fillText("Compound Interest Earned:", tx, y + (compact ? 64 : 80), maxTw);
      ctx.fillStyle = finance.compoundEarned >= 0 ? "#1A8A68" : "#D44D44";
      ctx.font = `700 ${compact ? 15 : 19}px SpaceMono, monospace`;
      ctx.fillText(
        `+${formatCurrency(Math.max(0, finance.compoundEarned))}`,
        tx,
        y + (compact ? 83 : 103),
        maxTw
      );
      if (!compact && h >= 132) {
        const pillY = y + h - 30;
        ctx.fillStyle = "#FFF7E6";
        ctx.beginPath();
        ctx.roundRect(tx, pillY, Math.min(205, maxTw), 21, 7);
        ctx.fill();
        ctx.fillStyle = "#9E650D";
        ctx.font = "700 11px SpaceMono, monospace";
        ctx.fillText("A = P(1 + r/n)^(nt) \xB7 n=12", tx + 8, pillY + 14, maxTw - 12);
      }
      ctx.restore();
    }
    drawCreditScoreDial(ctx, x, y, w, h, finance, compact) {
      this.drawRoundCard(ctx, x, y, w, h, 16);
      const cx = x + w * 0.5;
      const radius = Math.min(w * 0.35, h * (compact ? 0.41 : 0.45));
      const cy = y + h * (compact ? 0.61 : 0.65);
      const thickness = compact ? 9 : 13;
      ctx.save();
      ctx.fillStyle = "#5A6572";
      ctx.font = `700 ${compact ? 10.5 : 12}px VarelaRound, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("CREDIT SCORE DIAL", cx, y + (compact ? 18 : 23));
      const zones = [
        [300, 580, "#D44D44"],
        // Poor
        [580, 670, "#E68A3E"],
        // Fair
        [670, 740, "#E8B938"],
        // Good
        [740, 800, "#59B56F"],
        // Very Good
        [800, 850, "#1A8A68"]
        // Exceptional
      ];
      const scoreToAngle = (s) => {
        const clamped = Math.max(300, Math.min(850, s));
        return Math.PI + (clamped - 300) / 550 * Math.PI;
      };
      ctx.lineCap = "butt";
      ctx.lineWidth = thickness;
      for (const [lo, hi, col] of zones) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, scoreToAngle(lo) + 0.015, scoreToAngle(hi) - 0.015);
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      const angle = scoreToAngle(this.displayCreditScore);
      const nx = cx + Math.cos(angle) * (radius - thickness * 0.1);
      const ny = cy + Math.sin(angle) * (radius - thickness * 0.1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = "#1F2A37";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#1F2A37";
      ctx.fill();
      const score = Math.round(this.displayCreditScore);
      let tier = "Good";
      let tierColor = "#B4750E";
      if (score >= 800) {
        tier = "Exceptional";
        tierColor = "#1A8A68";
      } else if (score >= 740) {
        tier = "Very Good";
        tierColor = "#2E9158";
      } else if (score < 580) {
        tier = "Poor";
        tierColor = "#D44D44";
      } else if (score < 670) {
        tier = "Fair";
        tierColor = "#C96D24";
      }
      ctx.fillStyle = "#1F2A37";
      ctx.font = `700 ${compact ? 18 : 23}px SpaceMono, monospace`;
      ctx.fillText(`${score}`, cx, cy + (compact ? 22 : 28));
      const utilPct = finance.creditLimit > 0 ? Math.round(finance.creditCardDebt / finance.creditLimit * 100) : 0;
      ctx.fillStyle = utilPct > 30 ? "#D44D44" : tierColor;
      ctx.font = `700 ${compact ? 10 : 11.5}px VarelaRound, sans-serif`;
      ctx.fillText(`${tier} \xB7 ${utilPct}% Util`, cx, y + h - (compact ? 6 : 10));
      ctx.restore();
    }
    drawTrajectoryChart(ctx, x, y, w, h, finance, compact) {
      this.drawRoundCard(ctx, x, y, w, h, 16);
      const padL = compact ? 52 : 66;
      const padR = 18;
      const padT = compact ? 32 : 38;
      const padB = compact ? 24 : 30;
      const plotX = x + padL;
      const plotY = y + padT;
      const plotW = Math.max(80, w - padL - padR);
      const plotH = Math.max(60, h - padT - padB);
      ctx.save();
      ctx.fillStyle = "#1F2A37";
      ctx.font = `700 ${compact ? 12.5 : 14.5}px VarelaRound, sans-serif`;
      ctx.fillText("Wealth Trajectory (Age 18 \u2192 45)", x + 14, y + (compact ? 20 : 24));
      const legendItems = [
        { label: "Net Worth", color: "#1A8A68" },
        { label: "Assets", color: "#D99422" },
        { label: "Debt", color: "#D44D44" }
      ];
      let lx = x + w - 14;
      ctx.font = `700 ${compact ? 10.5 : 11.5}px VarelaRound, sans-serif`;
      ctx.textAlign = "right";
      for (let i = legendItems.length - 1; i >= 0; i--) {
        const item = legendItems[i];
        ctx.fillStyle = "#3E4A59";
        ctx.fillText(item.label, lx, y + (compact ? 20 : 24));
        const tw = ctx.measureText(item.label).width;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(lx - tw - 7, y + (compact ? 16 : 20), 4, 0, Math.PI * 2);
        ctx.fill();
        lx -= tw + 22;
      }
      ctx.textAlign = "left";
      const hist = finance.history;
      let minVal = 0;
      let maxVal = 25e3;
      for (const pt of hist) {
        if (pt.netWorth < minVal) minVal = pt.netWorth;
        if (pt.totalAssets > maxVal) maxVal = pt.totalAssets;
        if (pt.totalDebt > maxVal) maxVal = pt.totalDebt;
      }
      maxVal = Math.ceil(maxVal * 1.15 / 5e3) * 5e3;
      if (minVal < 0) minVal = Math.floor(minVal * 1.15 / 2500) * 2500;
      const valSpan = Math.max(1e3, maxVal - minVal);
      const mapX = (quarter) => plotX + quarter / TOTAL_QUARTERS * plotW;
      const mapY = (val) => plotY + plotH - (val - minVal) / valSpan * plotH;
      const gridSteps = 4;
      ctx.font = `700 ${compact ? 10 : 11}px SpaceMono, monospace`;
      ctx.textAlign = "right";
      for (let i = 0; i <= gridSteps; i++) {
        const v = minVal + valSpan * i / gridSteps;
        const gy = mapY(v);
        ctx.strokeStyle = Math.abs(v) < 1 ? "rgba(31, 42, 55, 0.25)" : "rgba(182, 164, 140, 0.24)";
        ctx.lineWidth = Math.abs(v) < 1 ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
        ctx.fillStyle = "#6B7280";
        ctx.fillText(formatCurrency(v), plotX - 7, gy + 4);
      }
      ctx.textAlign = "center";
      const ageTicks = [18, 25, 30, 35, 40, 45];
      for (const ageTick of ageTicks) {
        const qTick = (ageTick - 18) * 4;
        const gx = mapX(qTick);
        ctx.fillStyle = "#6B7280";
        ctx.fillText(`${ageTick}`, gx, plotY + plotH + (compact ? 15 : 18));
      }
      if (hist.length > 0) {
        const hasAnyDebt = hist.some((p) => p.totalDebt > 0);
        if (hasAnyDebt) {
          ctx.beginPath();
          ctx.moveTo(mapX(hist[0].quarter), mapY(0));
          for (const pt of hist) {
            ctx.lineTo(mapX(pt.quarter), mapY(pt.totalDebt));
          }
          ctx.lineTo(mapX(hist[hist.length - 1].quarter), mapY(0));
          ctx.closePath();
          ctx.fillStyle = "rgba(212, 77, 68, 0.14)";
          ctx.fill();
          ctx.beginPath();
          hist.forEach((pt, idx) => {
            const px = mapX(pt.quarter);
            const py = mapY(pt.totalDebt);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = "#D44D44";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const px = mapX(pt.quarter);
          const py = mapY(pt.totalAssets);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = "#D99422";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(mapX(hist[0].quarter), mapY(Math.max(0, minVal)));
        for (const pt of hist) {
          ctx.lineTo(mapX(pt.quarter), mapY(pt.netWorth));
        }
        ctx.lineTo(mapX(hist[hist.length - 1].quarter), mapY(Math.max(0, minVal)));
        ctx.closePath();
        const nwGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
        nwGrad.addColorStop(0, "rgba(26, 138, 104, 0.28)");
        nwGrad.addColorStop(1, "rgba(26, 138, 104, 0.02)");
        ctx.fillStyle = nwGrad;
        ctx.fill();
        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const px = mapX(pt.quarter);
          const py = mapY(pt.netWorth);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = "#1A8A68";
        ctx.lineWidth = 3.2;
        ctx.lineJoin = "round";
        ctx.stroke();
        for (const pt of hist) {
          if (pt.milestoneBadgeIndex !== void 0) {
            const mx = mapX(pt.quarter);
            const my = mapY(pt.netWorth);
            ctx.beginPath();
            ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = "#F5C451";
            ctx.fill();
            ctx.strokeStyle = "#9E650D";
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }
        const last = hist[hist.length - 1];
        const lxHead = mapX(last.quarter);
        const lyHead = mapY(last.netWorth);
        const pulse = 5 + Math.sin(this.animTime * 4) * 2;
        ctx.beginPath();
        ctx.arc(lxHead, lyHead, pulse + 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(26, 138, 104, 0.22)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lxHead, lyHead, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#1A8A68";
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (this.hoverNormX !== null && hist.length > 1) {
          const targetQ = Math.round(this.hoverNormX * TOTAL_QUARTERS);
          let closest = hist[0];
          let bestDist = Infinity;
          for (const pt of hist) {
            const d = Math.abs(pt.quarter - targetQ);
            if (d < bestDist) {
              bestDist = d;
              closest = pt;
            }
          }
          const hx = mapX(closest.quarter);
          const hy = mapY(closest.netWorth);
          ctx.strokeStyle = "rgba(31, 42, 55, 0.32)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hx, plotY);
          ctx.lineTo(hx, plotY + plotH);
          ctx.stroke();
          const boxW = 152;
          const boxH = 66;
          const bx = hx + 12 + boxW > plotX + plotW ? hx - boxW - 12 : hx + 12;
          const by = Math.max(plotY + 4, Math.min(plotY + plotH - boxH - 4, hy - boxH * 0.5));
          ctx.fillStyle = "rgba(31, 42, 55, 0.92)";
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 10);
          ctx.fill();
          ctx.textAlign = "left";
          ctx.fillStyle = "#F5C451";
          ctx.font = "700 11px SpaceMono, monospace";
          ctx.fillText(`Age ${closest.age.toFixed(1)} \xB7 Score ${closest.creditScore}`, bx + 9, by + 17);
          ctx.fillStyle = "#6EE7B7";
          ctx.fillText(`Net:  ${formatCurrency(closest.netWorth)}`, bx + 9, by + 35);
          ctx.fillStyle = "#FCA5A5";
          ctx.fillText(`Debt: ${formatCurrency(closest.totalDebt)}`, bx + 9, by + 53);
        }
      }
      ctx.restore();
    }
    drawParticles(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    bestNetWorth: 0,
    bestCreditScore: 650,
    runsCompleted: 0,
    totalBadgesUnlocked: []
  };
  var CompoundCurveApp = class {
    screen = "title";
    finance = createInitialFinanceState();
    records = { ...DEFAULT_RECORDS };
    activeEvent = null;
    autoRun = false;
    autoTimer = 0;
    paused = false;
    toastTimer = 0;
    lastRafTime = 0;
    audioUnlocked = false;
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: "compound_curve_muted"
    });
    assets = {
      backdrop: null,
      protagonist: null,
      badges: null,
      events: null,
      loaded: false
    };
    view;
    // DOM Elements
    elUiRoot = document.getElementById("ui-root");
    elTitleOverlay = document.getElementById("title-overlay");
    elTitleBest = document.getElementById("title-best");
    elSpacer = document.getElementById("canvas-spacer");
    elHudAge = document.getElementById("hud-age");
    elHudNetWorth = document.getElementById("hud-networth");
    elHudEFund = document.getElementById("hud-efund");
    elHudIndex = document.getElementById("hud-index");
    elHudDebt = document.getElementById("hud-debt");
    elCfIncome = document.getElementById("cf-income");
    elCfEssentials = document.getElementById("cf-essentials");
    elSurplus = document.getElementById("lbl-surplus");
    elSliderEF = document.getElementById("slider-efund");
    elSliderInv = document.getElementById("slider-invest");
    elSliderLife = document.getElementById("slider-life");
    elValEF = document.getElementById("val-efund-mo");
    elValInv = document.getElementById("val-invest-mo");
    elValLife = document.getElementById("val-life-mo");
    elTagInvRate = document.getElementById("tag-inv-rate");
    elLblApr = document.getElementById("lbl-apr");
    elCcHint = document.getElementById("cc-hint");
    elQuarterNote = document.getElementById("quarter-note");
    elBtnStart = document.getElementById("btn-start");
    elBtnAdvance = document.getElementById("btn-advance");
    elBtnAuto = document.getElementById("btn-auto");
    elBtnMute = document.getElementById("btn-mute");
    elBtnRestart = document.getElementById("btn-restart");
    elBadgeStrip = document.getElementById("badge-strip");
    // Modals & Toast
    elDecisionModal = document.getElementById("decision-modal");
    elModalCat = document.getElementById("modal-cat");
    elModalTitle = document.getElementById("modal-title");
    elModalDesc = document.getElementById("modal-desc");
    elModalChoices = document.getElementById("modal-choices");
    elModalIconCanvas = document.getElementById("modal-icon-canvas");
    elToast = document.getElementById("milestone-toast");
    elToastTitle = document.getElementById("toast-title");
    elToastSub = document.getElementById("toast-sub");
    elToastCanvas = document.getElementById("toast-badge-canvas");
    elSummaryModal = document.getElementById("summary-modal");
    elSummaryBadgeCanvas = document.getElementById("summary-badge-canvas");
    elSummaryTier = document.getElementById("summary-tier");
    elSummaryHeadline = document.getElementById("summary-headline");
    elSumNetWorth = document.getElementById("sum-networth");
    elSumCompound = document.getElementById("sum-compound");
    elSumCredit = document.getElementById("sum-credit");
    elSumDebtInt = document.getElementById("sum-debt-int");
    elSumInsight = document.getElementById("sum-insight");
    elSumBadges = document.getElementById("sum-badges");
    elBtnPlayAgain = document.getElementById("btn-play-again");
    constructor() {
      const canvas = document.getElementById("game-canvas");
      this.view = new CanvasView(canvas, this.assets);
      this.bindEvents();
      this.registerWindowHandle();
      this.syncUI();
      this.initAsync();
      this.lastRafTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
    async initAsync() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const [loadedAssets, savedRec] = await Promise.all([
        loadAllAssets(),
        loadState("lifetime_records", DEFAULT_RECORDS),
        this.audio.load({
          bgm: "assets/audio/bgm_warm_fintech.mp3",
          click: "assets/audio/sfx_click.wav",
          advance: "assets/audio/sfx_advance.wav",
          coin: "assets/audio/sfx_coin.wav",
          badge: "assets/audio/sfx_badge.wav",
          alert: "assets/audio/sfx_alert.wav",
          debt: "assets/audio/sfx_debt.wav",
          victory: "assets/audio/sfx_victory.wav"
        })
      ]);
      this.assets = loadedAssets;
      this.view.setAssets(loadedAssets);
      if (savedRec && typeof savedRec === "object") {
        this.records = {
          ...DEFAULT_RECORDS,
          ...savedRec,
          bestNetWorth: Number.isFinite(savedRec.bestNetWorth) ? savedRec.bestNetWorth : 0,
          bestCreditScore: Number.isFinite(savedRec.bestCreditScore) ? savedRec.bestCreditScore : 650,
          runsCompleted: Number.isFinite(savedRec.runsCompleted) ? savedRec.runsCompleted : 0,
          totalBadgesUnlocked: Array.isArray(savedRec.totalBadgesUnlocked) ? savedRec.totalBadgesUnlocked : []
        };
      }
      registerAutoSave(() => ({ lifetime_records: this.records }), { intervalMs: 15e3 });
      this.updateTitleBest();
      this.updateMuteButton();
    }
    unlockAudioOnce() {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
    }
    updateTitleBest() {
      if (this.records.runsCompleted > 0 || this.records.bestNetWorth > 0) {
        this.elTitleBest.textContent = `Best Age 45 Net Worth: ${formatCurrency(this.records.bestNetWorth)} \xB7 Best Credit: ${this.records.bestCreditScore}`;
      } else {
        this.elTitleBest.textContent = "Tip: Build a $1k emergency fund early & pay cards in full!";
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.view.handleResize());
      this.elBtnStart.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.audio.playSfx("click");
        this.startNewRun();
      });
      this.elBtnPlayAgain.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.audio.playSfx("click");
        this.startNewRun();
      });
      this.elBtnRestart.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.audio.playSfx("click");
        this.startNewRun();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.audio.toggleMute();
        this.updateMuteButton();
        if (!this.audio.isMuted()) {
          this.audio.playSfx("click");
        }
      });
      this.elBtnAdvance.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.advanceOneQuarter();
      });
      this.elBtnAuto.addEventListener("click", () => {
        this.unlockAudioOnce();
        this.audio.playSfx("click");
        this.setAutoRun(!this.autoRun);
      });
      this.elSliderEF.addEventListener("input", () => {
        this.finance.allocEmergency = Number(this.elSliderEF.value);
        this.syncUI();
      });
      this.elSliderInv.addEventListener("input", () => {
        this.finance.allocInvest = Number(this.elSliderInv.value);
        this.syncUI();
      });
      this.elSliderLife.addEventListener("input", () => {
        this.finance.allocLifestyle = Number(this.elSliderLife.value);
        this.syncUI();
      });
      document.querySelectorAll(".mode-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.unlockAudioOnce();
          this.audio.playSfx("click");
          const mode = btn.dataset.mode;
          if (mode) {
            this.finance.creditPayMode = mode;
            this.syncUI();
          }
        });
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.unlockAudioOnce();
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.unlockAudioOnce();
          this.startNewRun();
          return;
        }
        if (this.screen === "playing") {
          if (this.activeEvent) {
            if (e.key === "1" || e.key === "2" || e.key === "3") {
              this.chooseEventOption(Number(e.key) - 1);
            }
            return;
          }
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            this.unlockAudioOnce();
            this.advanceOneQuarter();
          }
        }
      });
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.elBtnMute.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
    }
    setAutoRun(enabled) {
      this.autoRun = enabled;
      this.autoTimer = 0;
      this.elBtnAuto.classList.toggle("running", enabled);
      this.elBtnAuto.textContent = enabled ? "\u23F8 Pause" : "\u25B6 Auto";
    }
    startNewRun() {
      this.finance = createInitialFinanceState(4742026 + Math.floor(Math.random() * 1e4));
      this.activeEvent = null;
      this.setAutoRun(false);
      this.screen = "playing";
      this.elUiRoot.classList.remove("title-mode");
      this.elTitleOverlay.classList.add("hidden");
      this.elDecisionModal.classList.add("hidden");
      this.elSummaryModal.classList.add("hidden");
      this.syncUI();
    }
    advanceOneQuarter() {
      if (this.screen !== "playing" || this.activeEvent) return;
      const result = stepQuarter(this.finance);
      if (result.newlyUnlocked.length > 0) {
        this.audio.playSfx("badge");
        this.view.spawnCelebration();
        this.showMilestoneToast(result.newlyUnlocked[0]);
      } else if (this.finance.lastQuarterDebtInterest > 25) {
        this.audio.playSfx("debt", { jitter: 0.04 });
      } else if (this.finance.lastQuarterCompoundDelta >= 250) {
        this.audio.playSfx("coin", { jitter: 0.05 });
      } else {
        this.audio.playSfx("advance", { jitter: 0.04 });
      }
      if (this.finance.quarter >= TOTAL_QUARTERS) {
        this.finishRun();
        return;
      }
      const ev = pickEventForQuarter(this.finance);
      if (ev) {
        this.setAutoRun(false);
        this.openEventModal(ev);
      }
      this.syncUI();
    }
    openEventModal(ev) {
      this.activeEvent = ev;
      this.elModalCat.textContent = ev.category;
      this.elModalCat.classList.toggle("urgent", Boolean(ev.urgent));
      this.elModalTitle.textContent = ev.title;
      this.elModalDesc.textContent = ev.description;
      drawEventIcon(this.elModalIconCanvas, this.assets, ev.iconIndex);
      this.elModalChoices.innerHTML = "";
      ev.choices.forEach((choice, idx) => {
        const btn = document.createElement("button");
        btn.className = "choice-btn";
        btn.disabled = Boolean(choice.disabled);
        const tagClass = choice.tagStyle === "good" ? "good" : choice.tagStyle === "warn" ? "warn" : "";
        const subText = choice.disabled && choice.disabledReason ? `${choice.disabledReason} \u2014 ${choice.description}` : choice.description;
        btn.innerHTML = `
        <div class="choice-title">
          <span>${idx + 1}. ${choice.label}</span>
          <span class="choice-tag mono ${tagClass}">${choice.tag}</span>
        </div>
        <div class="choice-sub">${subText}</div>
      `;
        btn.addEventListener("click", () => {
          this.unlockAudioOnce();
          this.chooseEventOption(idx);
        });
        this.elModalChoices.appendChild(btn);
      });
      this.elDecisionModal.classList.remove("hidden");
      if (ev.urgent) {
        this.audio.playSfx("alert");
      } else {
        this.audio.playSfx("click");
      }
    }
    chooseEventOption(index) {
      if (!this.activeEvent) return;
      const choice = this.activeEvent.choices[index];
      if (!choice || choice.disabled) return;
      const note = choice.apply(this.finance);
      this.finance.lastQuarterNote = note;
      this.activeEvent = null;
      this.elDecisionModal.classList.add("hidden");
      this.audio.playSfx("click");
      this.syncUI();
    }
    showMilestoneToast(m) {
      this.elToastTitle.textContent = m.title;
      this.elToastSub.textContent = m.subtitle;
      drawBadgeIcon(this.elToastCanvas, this.assets, m.badgeIndex);
      this.elToast.classList.add("show");
      this.toastTimer = 4.2;
    }
    finishRun() {
      this.setAutoRun(false);
      this.screen = "gameover";
      this.audio.playSfx("victory");
      this.view.spawnCelebration();
      const nw = getNetWorth(this.finance);
      const score = this.finance.creditScore;
      this.records.runsCompleted += 1;
      this.records.bestNetWorth = Math.max(this.records.bestNetWorth, nw);
      this.records.bestCreditScore = Math.max(this.records.bestCreditScore, score);
      for (const id of this.finance.unlockedMilestones) {
        if (!this.records.totalBadgesUnlocked.includes(id)) {
          this.records.totalBadgesUnlocked.push(id);
        }
      }
      saveState("lifetime_records", this.records).catch(() => {
      });
      let headline = "Building Momentum";
      let tier = "Age 45 Trajectory Report";
      let badgeIdx = 1;
      if (nw >= 4e5) {
        headline = "Retirement Ready Champion!";
        tier = "GOLD TIER \xB7 FINANCIAL FREEDOM";
        badgeIdx = 3;
      } else if (nw >= 2e5) {
        headline = "Strong Wealth Builder!";
        tier = "SILVER TIER \xB7 ON TRACK";
        badgeIdx = 2;
      } else if (nw < 25e3) {
        headline = "Caught in the APR Snowball";
        tier = "LESSON LEARNED \xB7 TRY AGAIN";
        badgeIdx = 0;
      }
      drawBadgeIcon(this.elSummaryBadgeCanvas, this.assets, badgeIdx);
      this.elSummaryTier.textContent = tier;
      this.elSummaryHeadline.textContent = headline;
      this.elSumNetWorth.textContent = formatCurrency(nw);
      this.elSumCompound.textContent = `+${formatCurrency(Math.max(0, this.finance.compoundEarned))}`;
      this.elSumCredit.textContent = `${score}`;
      this.elSumDebtInt.textContent = formatCurrency(this.finance.debtInterestPaid);
      const compoundShare = nw > 0 ? Math.min(99, Math.round(Math.max(0, this.finance.compoundEarned) / Math.max(1, nw) * 100)) : 0;
      if (this.finance.debtInterestPaid > 2500) {
        this.elSumInsight.textContent = `High-APR debt cost you ${formatCurrency(this.finance.debtInterestPaid)} in interest over 27 years! Next run, keep a $1,000+ emergency fund for car breakdowns and switch credit cards to Full Payoff so compound interest works strictly in your favor.`;
      } else {
        this.elSumInsight.textContent = `Compound growth generated ${compoundShare}% of your Age 45 net worth (${formatCurrency(this.finance.compoundEarned)} earned on ${formatCurrency(this.finance.principalContributed)} contributed)! Early automated index investing bent your curve dramatically upward.`;
      }
      this.elSumBadges.innerHTML = "";
      for (const id of this.finance.unlockedMilestones) {
        const def = MILESTONES.find((m) => m.id === id);
        if (def) {
          const el = document.createElement("span");
          el.className = "mini-badge";
          el.textContent = `\u2605 ${def.title}`;
          this.elSumBadges.appendChild(el);
        }
      }
      if (this.finance.unlockedMilestones.length === 0) {
        const el = document.createElement("span");
        el.className = "mini-badge";
        el.textContent = "Keep building your $1k Emergency Fund to unlock badges!";
        this.elSumBadges.appendChild(el);
      }
      this.elSummaryModal.classList.remove("hidden");
      this.syncUI();
    }
    syncUI() {
      const f = this.finance;
      const nw = getNetWorth(f);
      this.elHudAge.textContent = `${f.age.toFixed(1)} / 45`;
      this.elHudNetWorth.textContent = formatCurrency(nw);
      this.elHudEFund.textContent = formatCurrency(f.emergencyFund);
      this.elHudIndex.textContent = formatCurrency(f.indexFund);
      this.elHudDebt.textContent = formatCurrency(f.creditCardDebt + f.loanDebt);
      const insMonthly = (f.hasComprehensiveAuto ? 65 : 0) + (f.hasHealthShield ? 45 : 0);
      const fixedMonthly = f.monthlyEssentials + insMonthly + (f.loanDebt > 0 ? f.loanMonthlyPayment : 0);
      const minCcMo = f.creditCardDebt > 0 ? Math.min(f.creditCardDebt, Math.max(35, Math.round(f.creditCardDebt * 0.02))) : 0;
      const plannedOut = fixedMonthly + f.allocEmergency + f.allocInvest + f.allocLifestyle + minCcMo;
      const surplus = Math.round(f.monthlyIncome - plannedOut);
      this.elCfIncome.textContent = formatCurrency(f.monthlyIncome);
      this.elCfEssentials.textContent = formatCurrency(fixedMonthly);
      this.elSurplus.textContent = `${surplus >= 0 ? "+" : ""}${formatCurrency(surplus)}/mo`;
      this.elSurplus.classList.toggle("neg", surplus < 0);
      const maxSlider = Math.max(1500, Math.round(f.monthlyIncome * 0.75 / 50) * 50);
      this.elSliderEF.max = String(maxSlider);
      this.elSliderInv.max = String(maxSlider);
      this.elSliderLife.max = String(maxSlider);
      this.elSliderEF.value = String(f.allocEmergency);
      this.elSliderInv.value = String(f.allocInvest);
      this.elSliderLife.value = String(f.allocLifestyle);
      this.elValEF.textContent = `${formatCurrency(f.allocEmergency)}/mo`;
      this.elValInv.textContent = `${formatCurrency(f.allocInvest)}/mo`;
      this.elValLife.textContent = `${formatCurrency(f.allocLifestyle)}/mo`;
      const expectedApr = (getPortfolioExpectedAPR(f.portfolioStyle) * 100).toFixed(1);
      this.elTagInvRate.textContent = `~${expectedApr}% APY`;
      this.elLblApr.textContent = `${(f.creditCardAPR * 100).toFixed(2)}% APR`;
      document.querySelectorAll(".mode-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === f.creditPayMode);
      });
      if (f.creditPayMode === "minimum") {
        this.elCcHint.textContent = "Warning: Paying only the 2% minimum lets 24.99% APR compound monthly and snowball debt!";
      } else if (f.creditPayMode === "extra") {
        this.elCcHint.textContent = "Extra Paydown adds +$250/mo above minimum to shrink credit card balances faster.";
      } else {
        this.elCcHint.textContent = "Full Payoff clears your credit card balance whenever cash flow allows\u2014$0 APR trap!";
      }
      this.elQuarterNote.textContent = f.lastQuarterNote;
      this.elBadgeStrip.innerHTML = "";
      for (const id of f.unlockedMilestones) {
        const def = MILESTONES.find((m) => m.id === id);
        if (def) {
          const chip = document.createElement("span");
          chip.className = "mini-badge";
          chip.textContent = `\u2605 ${def.title}`;
          this.elBadgeStrip.appendChild(chip);
        }
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.view.update(dt, this.finance);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.elToast.classList.remove("show");
        }
      }
      if (this.screen === "playing" && this.autoRun && !this.activeEvent) {
        this.autoTimer += dt;
        if (this.autoTimer >= 0.45) {
          this.autoTimer = 0;
          this.advanceOneQuarter();
        }
      }
    }
    loop(now) {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.stepSimulation(dt);
      this.view.render(this.screen, this.finance, this.elSpacer);
      requestAnimationFrame((t) => this.loop(t));
    }
    registerWindowHandle() {
      const app = this;
      window.game = {
        get state() {
          const nw = getNetWorth(app.finance);
          const stage = app.finance.age >= 42 ? 3 : app.finance.age >= 33 ? 2 : app.finance.age >= 24 ? 1 : 0;
          return {
            screen: app.screen,
            score: nw,
            lives: 1,
            age: app.finance.age,
            quarter: app.finance.quarter,
            netWorth: nw,
            creditScore: app.finance.creditScore,
            creditCardDebt: Math.round(app.finance.creditCardDebt),
            emergencyFund: Math.round(app.finance.emergencyFund),
            indexFund: Math.round(app.finance.indexFund),
            activeEventId: app.activeEvent ? app.activeEvent.id : null,
            player: { age: app.finance.age, stage }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app.stepSimulation(dt);
          }
          app.view.render(app.screen, app.finance, app.elSpacer);
        },
        pause() {
          app.paused = true;
        },
        resume() {
          app.paused = false;
        },
        advanceQuarter() {
          app.advanceOneQuarter();
        },
        chooseOption(index) {
          app.chooseEventOption(index);
        }
      };
    }
  };
  new CompoundCurveApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9maW5hbmNlLnRzIiwgIi4uL3NyYy9ldmVudHMudHMiLCAiLi4vc3JjL2NhbnZhc1ZpZXcudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBGaW5hbmNlU3RhdGUsIEhpc3RvcnlQb2ludCwgTWlsZXN0b25lRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUT1RBTF9RVUFSVEVSUyA9IDEwODsgLy8gMjcgeWVhcnM6IEFnZSAxOCAtPiA0NVxuZXhwb3J0IGNvbnN0IFNUQVJUX0FHRSA9IDE4O1xuZXhwb3J0IGNvbnN0IEhZU0FfQVBZID0gMC4wNDI7IC8vIDQuMiUgQVBZIEVtZXJnZW5jeSBGdW5kXG5leHBvcnQgY29uc3QgQ09NUE9VTkRJTkdfTiA9IDEyOyAvLyBNb250aGx5IGNvbXBvdW5kaW5nIChuID0gMTIpXG5leHBvcnQgY29uc3QgUVVBUlRFUl9ZRUFSUyA9IDAuMjU7IC8vIHQgPSAwLjI1IHllYXJzIHBlciBxdWFydGVyXG5cbmV4cG9ydCBjb25zdCBNSUxFU1RPTkVTOiBNaWxlc3RvbmVEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnZWZ1bmRfMWsnLFxuICAgIHRpdGxlOiAnRmlyc3QgJDEsMDAwIFNhZmV0eSBOZXQnLFxuICAgIHN1YnRpdGxlOiAnWW91ciBlbWVyZ2VuY3kgZnVuZCBjYW4gbm93IGFic29yYiBzdWRkZW4gY2FyIHJlcGFpcnMuJyxcbiAgICBiYWRnZUluZGV4OiAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlZnVuZF8zbW8nLFxuICAgIHRpdGxlOiAnMy1Nb250aCBFbWVyZ2VuY3kgQ3VzaGlvbicsXG4gICAgc3VidGl0bGU6ICdGdWxsIDMgbW9udGhzIG9mIGVzc2VudGlhbCBleHBlbnNlcyBzYXZlZCBhdCA0LjIlIEFQWSEnLFxuICAgIGJhZGdlSW5kZXg6IDAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlYnRfZnJlZScsXG4gICAgdGl0bGU6ICdEZWJ0LUZyZWUgQ2hhbXBpb24nLFxuICAgIHN1YnRpdGxlOiAnWmVybyBoaWdoLUFQUiBjcmVkaXQgY2FyZCBkZWJ0XHUyMDE0aW50ZXJlc3Qgd29ya3MgZm9yIHlvdSwgbm90IGFnYWluc3QgeW91LicsXG4gICAgYmFkZ2VJbmRleDogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJpbWVfY3JlZGl0JyxcbiAgICB0aXRsZTogJ1ByaW1lIENyZWRpdCAoNzUwKyknLFxuICAgIHN1YnRpdGxlOiAnTG93IHV0aWxpemF0aW9uIGFuZCBvbi10aW1lIHBheW1lbnRzIHVubG9ja2VkIHRvcC10aWVyIGNyZWRpdC4nLFxuICAgIGJhZGdlSW5kZXg6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludmVzdF8yNWsnLFxuICAgIHRpdGxlOiAnQ29tcG91bmQgVGFrZW9mZiAoJDI1ayknLFxuICAgIHN1YnRpdGxlOiAnWW91ciBkaXZlcnNpZmllZCBpbmRleCBmdW5kIGNyb3NzZWQgJDI1LDAwMCBhbmQgaXMgc25vd2JhbGxpbmchJyxcbiAgICBiYWRnZUluZGV4OiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICduZXR3b3J0aF8xMDBrJyxcbiAgICB0aXRsZTogJ1NpeC1GaWd1cmUgQ2x1YiAoJDEwMGspJyxcbiAgICBzdWJ0aXRsZTogJyQxMDAsMDAwIE5ldCBXb3J0aCEgQ29tcG91bmQgaW50ZXJlc3QgaXMgbm93IGEgcG93ZXJob3VzZS4nLFxuICAgIGJhZGdlSW5kZXg6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ25ldHdvcnRoXzI1MGsnLFxuICAgIHRpdGxlOiAnUXVhcnRlci1NaWxsaW9uYWlyZScsXG4gICAgc3VidGl0bGU6ICckMjUwLDAwMCBOZXQgV29ydGhcdTIwMTR5b3VyIGVhcmx5IGRpc2NpcGxpbmUgcGFpZCBvZmYgbWFzc2l2ZWx5LicsXG4gICAgYmFkZ2VJbmRleDogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWdlNDVfcmVhZHknLFxuICAgIHRpdGxlOiAnQWdlIDQ1IFJldGlyZW1lbnQgUmVhZHknLFxuICAgIHN1YnRpdGxlOiAnUmVhY2hlZCBBZ2UgNDUgd2l0aCAkNDAwLDAwMCsgTmV0IFdvcnRoIGFuZCBmaW5hbmNpYWwgZnJlZWRvbSEnLFxuICAgIGJhZGdlSW5kZXg6IDMsXG4gIH0sXG5dO1xuXG4vKipcbiAqIEV4YWN0IENvbXBvdW5kIEludGVyZXN0IEZvcm11bGE6XG4gKiBBID0gUCAqICgxICsgciAvIG4pXihuICogdClcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBvdW5kQW1vdW50KFxuICBwcmluY2lwYWw6IG51bWJlcixcbiAgYW5udWFsUmF0ZTogbnVtYmVyLFxuICBuOiBudW1iZXIgPSBDT01QT1VORElOR19OLFxuICB5ZWFyczogbnVtYmVyID0gUVVBUlRFUl9ZRUFSU1xuKTogbnVtYmVyIHtcbiAgaWYgKHByaW5jaXBhbCA8PSAwKSByZXR1cm4gMDtcbiAgcmV0dXJuIHByaW5jaXBhbCAqIE1hdGgucG93KDEgKyBhbm51YWxSYXRlIC8gbiwgbiAqIHllYXJzKTtcbn1cblxuLyoqIERldGVybWluaXN0aWMgUFJORyAoTXVsYmVycnkzMikgc28gc2ltKCkgYW5kIHJ1bnMgYXJlIHJlcHJvZHVjaWJsZSAmIHNtb290aCAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5leHRSYW5kKHN0YXRlOiBGaW5hbmNlU3RhdGUpOiBudW1iZXIge1xuICBsZXQgdCA9IChzdGF0ZS5ybmdTZWVkICs9IDB4NmQyYjc5ZjUpO1xuICB0ID0gTWF0aC5pbXVsKHQgXiAodCA+Pj4gMTUpLCB0IHwgMSk7XG4gIHQgXj0gdCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCB0IHwgNjEpO1xuICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5Njtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldE5ldFdvcnRoKHN0YXRlOiBGaW5hbmNlU3RhdGUpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5yb3VuZChzdGF0ZS5lbWVyZ2VuY3lGdW5kICsgc3RhdGUuaW5kZXhGdW5kIC0gc3RhdGUuY3JlZGl0Q2FyZERlYnQgLSBzdGF0ZS5sb2FuRGVidCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQb3J0Zm9saW9FeHBlY3RlZEFQUihzdHlsZTogRmluYW5jZVN0YXRlWydwb3J0Zm9saW9TdHlsZSddKTogbnVtYmVyIHtcbiAgaWYgKHN0eWxlID09PSAnYmFsYW5jZWQnKSByZXR1cm4gMC4wNjI7XG4gIGlmIChzdHlsZSA9PT0gJ2h5cGUnKSByZXR1cm4gMC4wNjU7IC8vIGhpZ2hlciByaXNrLCBub2lzeVxuICByZXR1cm4gMC4wODI7IC8vIGRpdmVyc2lmaWVkIGxvdy1jb3N0IHRvdGFsLW1hcmtldCBpbmRleCBmdW5kXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsRmluYW5jZVN0YXRlKHNlZWQgPSA0NzQyMDI2KTogRmluYW5jZVN0YXRlIHtcbiAgY29uc3QgaW5pdGlhbDogRmluYW5jZVN0YXRlID0ge1xuICAgIHF1YXJ0ZXI6IDAsXG4gICAgYWdlOiBTVEFSVF9BR0UsXG4gICAgbW9udGhseUluY29tZTogMjQwMCxcbiAgICBtb250aGx5RXNzZW50aWFsczogMTQ1MCxcbiAgICBlbWVyZ2VuY3lGdW5kOiA1MDAsXG4gICAgaW5kZXhGdW5kOiAwLFxuICAgIGNyZWRpdENhcmREZWJ0OiAwLFxuICAgIGNyZWRpdExpbWl0OiAzNTAwLFxuICAgIGNyZWRpdENhcmRBUFI6IDAuMjQ5OSxcbiAgICBsb2FuRGVidDogMCxcbiAgICBsb2FuQVBSOiAwLjA2NSxcbiAgICBsb2FuTW9udGhseVBheW1lbnQ6IDAsXG4gICAgY3JlZGl0U2NvcmU6IDY1MCxcbiAgICBvblRpbWVRdWFydGVyczogMCxcbiAgICBtaXNzZWRRdWFydGVyczogMCxcbiAgICBoYXNDb21wcmVoZW5zaXZlQXV0bzogZmFsc2UsXG4gICAgaGFzSGVhbHRoU2hpZWxkOiBmYWxzZSxcbiAgICBoYXNFbXBsb3llck1hdGNoOiBmYWxzZSxcbiAgICBwb3J0Zm9saW9TdHlsZTogJ2luZGV4JyxcbiAgICBjYXJSZWxpYWJpbGl0eVBlbmFsdHk6IDAsXG4gICAgYWxsb2NFbWVyZ2VuY3k6IDI1MCxcbiAgICBhbGxvY0ludmVzdDogMjUwLFxuICAgIGFsbG9jTGlmZXN0eWxlOiA0NTAsXG4gICAgY3JlZGl0UGF5TW9kZTogJ2Z1bGwnLFxuICAgIHByaW5jaXBhbENvbnRyaWJ1dGVkOiA1MDAsXG4gICAgY29tcG91bmRFYXJuZWQ6IDAsXG4gICAgZGVidEludGVyZXN0UGFpZDogMCxcbiAgICBldmVySGFkQ2FyZERlYnQ6IGZhbHNlLFxuICAgIHVubG9ja2VkTWlsZXN0b25lczogW10sXG4gICAgbGFzdFF1YXJ0ZXJOb3RlOiAnQWdlIDE4IFExOiBTZXQgeW91ciBtb250aGx5IHNhdmluZ3MsIGludmVzdGluZywgYW5kIGNyZWRpdCBjYXJkIHBsYW4sIHRoZW4gYWR2YW5jZSEnLFxuICAgIGxhc3RRdWFydGVyQ29tcG91bmREZWx0YTogMCxcbiAgICBsYXN0UXVhcnRlckRlYnRJbnRlcmVzdDogMCxcbiAgICBoaXN0b3J5OiBbXSxcbiAgICBzZWVuRXZlbnRzOiBbXSxcbiAgICBybmdTZWVkOiBzZWVkLFxuICB9O1xuXG4gIGluaXRpYWwuaGlzdG9yeS5wdXNoKG1ha2VIaXN0b3J5UG9pbnQoaW5pdGlhbCkpO1xuICByZXR1cm4gaW5pdGlhbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG1ha2VIaXN0b3J5UG9pbnQoc3RhdGU6IEZpbmFuY2VTdGF0ZSwgbWlsZXN0b25lQmFkZ2VJbmRleD86IG51bWJlcik6IEhpc3RvcnlQb2ludCB7XG4gIGNvbnN0IHRvdGFsQXNzZXRzID0gTWF0aC5yb3VuZChzdGF0ZS5lbWVyZ2VuY3lGdW5kICsgc3RhdGUuaW5kZXhGdW5kKTtcbiAgY29uc3QgdG90YWxEZWJ0ID0gTWF0aC5yb3VuZChzdGF0ZS5jcmVkaXRDYXJkRGVidCArIHN0YXRlLmxvYW5EZWJ0KTtcbiAgcmV0dXJuIHtcbiAgICBxdWFydGVyOiBzdGF0ZS5xdWFydGVyLFxuICAgIGFnZTogTnVtYmVyKChTVEFSVF9BR0UgKyBzdGF0ZS5xdWFydGVyICogMC4yNSkudG9GaXhlZCgyKSksXG4gICAgbmV0V29ydGg6IHRvdGFsQXNzZXRzIC0gdG90YWxEZWJ0LFxuICAgIHRvdGFsQXNzZXRzLFxuICAgIGVtZXJnZW5jeUZ1bmQ6IE1hdGgucm91bmQoc3RhdGUuZW1lcmdlbmN5RnVuZCksXG4gICAgaW5kZXhGdW5kOiBNYXRoLnJvdW5kKHN0YXRlLmluZGV4RnVuZCksXG4gICAgdG90YWxEZWJ0LFxuICAgIGNyZWRpdENhcmREZWJ0OiBNYXRoLnJvdW5kKHN0YXRlLmNyZWRpdENhcmREZWJ0KSxcbiAgICBsb2FuRGVidDogTWF0aC5yb3VuZChzdGF0ZS5sb2FuRGVidCksXG4gICAgY3JlZGl0U2NvcmU6IE1hdGgucm91bmQoc3RhdGUuY3JlZGl0U2NvcmUpLFxuICAgIGNvbXBvdW5kRWFybmVkQ3VtdWxhdGl2ZTogTWF0aC5yb3VuZChzdGF0ZS5jb21wb3VuZEVhcm5lZCksXG4gICAgcHJpbmNpcGFsQ29udHJpYnV0ZWRDdW11bGF0aXZlOiBNYXRoLnJvdW5kKHN0YXRlLnByaW5jaXBhbENvbnRyaWJ1dGVkKSxcbiAgICBpbnRlcmVzdFBhaWRDdW11bGF0aXZlOiBNYXRoLnJvdW5kKHN0YXRlLmRlYnRJbnRlcmVzdFBhaWQpLFxuICAgIG1pbGVzdG9uZUJhZGdlSW5kZXgsXG4gIH07XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUXVhcnRlclN0ZXBSZXN1bHQge1xuICBuZXdseVVubG9ja2VkOiBNaWxlc3RvbmVEZWZbXTtcbiAgbWFya2V0UmV0dXJuUGN0OiBudW1iZXI7XG59XG5cbi8qKlxuICogQWR2YW5jZXMgdGhlIHNpbXVsYXRpb24gYnkgMSBxdWFydGVyICgzIG1vbnRocywgdCA9IDAuMjUgeWVhcnMpXG4gKiB1c2luZyBleGFjdCBBID0gUCgxICsgci9uKV4obnQpIGNvbXBvdW5kaW5nIGZvciBzYXZpbmdzLCBpbmRleCBmdW5kLCBhbmQgY3JlZGl0IGNhcmQgZGVidC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHN0ZXBRdWFydGVyKHN0YXRlOiBGaW5hbmNlU3RhdGUpOiBRdWFydGVyU3RlcFJlc3VsdCB7XG4gIGlmIChzdGF0ZS5xdWFydGVyID49IFRPVEFMX1FVQVJURVJTKSB7XG4gICAgcmV0dXJuIHsgbmV3bHlVbmxvY2tlZDogW10sIG1hcmtldFJldHVyblBjdDogMCB9O1xuICB9XG5cbiAgc3RhdGUucXVhcnRlciArPSAxO1xuICBzdGF0ZS5hZ2UgPSBOdW1iZXIoKFNUQVJUX0FHRSArIHN0YXRlLnF1YXJ0ZXIgKiAwLjI1KS50b0ZpeGVkKDIpKTtcblxuICAvLyBPcmdhbmljIGFubnVhbCBjYXJlZXIgZ3Jvd3RoICh+My41JSByYWlzZSBldmVyeSA0IHF1YXJ0ZXJzKSArIG1vZGVzdCBpbmZsYXRpb24gKH4yJSlcbiAgaWYgKHN0YXRlLnF1YXJ0ZXIgJSA0ID09PSAwKSB7XG4gICAgc3RhdGUubW9udGhseUluY29tZSA9IE1hdGgucm91bmQoc3RhdGUubW9udGhseUluY29tZSAqIDEuMDM2KTtcbiAgICBzdGF0ZS5tb250aGx5RXNzZW50aWFscyA9IE1hdGgucm91bmQoc3RhdGUubW9udGhseUVzc2VudGlhbHMgKiAxLjAxOCk7XG4gICAgLy8gQ3JlZGl0IGxpbWl0IGdyb3dzIHNsb3dseSB3aXRoIHJlc3BvbnNpYmxlIGFnZSAmIGluY29tZVxuICAgIGlmIChzdGF0ZS5jcmVkaXRTY29yZSA+PSA2ODApIHtcbiAgICAgIHN0YXRlLmNyZWRpdExpbWl0ID0gTWF0aC5taW4oMjUwMDAsIE1hdGgucm91bmQoc3RhdGUuY3JlZGl0TGltaXQgKyA2MDApKTtcbiAgICB9XG4gIH1cblxuICAvLyAxLiBDb21wb3VuZCBleGlzdGluZyBiYWxhbmNlcyBmb3IgdGhlIHF1YXJ0ZXIgdXNpbmcgQSA9IFAoMSArIHIvbileKG50KVxuICBjb25zdCBlRnVuZEJlZm9yZSA9IHN0YXRlLmVtZXJnZW5jeUZ1bmQ7XG4gIGNvbnN0IGVGdW5kQWZ0ZXIgPSBjb21wb3VuZEFtb3VudChlRnVuZEJlZm9yZSwgSFlTQV9BUFksIENPTVBPVU5ESU5HX04sIFFVQVJURVJfWUVBUlMpO1xuICBjb25zdCBlRnVuZEdhaW4gPSBlRnVuZEFmdGVyIC0gZUZ1bmRCZWZvcmU7XG4gIHN0YXRlLmVtZXJnZW5jeUZ1bmQgPSBlRnVuZEFmdGVyO1xuXG4gIC8vIE1hcmtldCByZXR1cm4gZm9yIGluZGV4IC8gYmFsYW5jZWQgLyBoeXBlIHBvcnRmb2xpb1xuICBjb25zdCByYW5kID0gbmV4dFJhbmQoc3RhdGUpO1xuICBsZXQgYW5udWFsTWFya2V0UmF0ZSA9IGdldFBvcnRmb2xpb0V4cGVjdGVkQVBSKHN0YXRlLnBvcnRmb2xpb1N0eWxlKTtcbiAgaWYgKHN0YXRlLnBvcnRmb2xpb1N0eWxlID09PSAnaW5kZXgnKSB7XG4gICAgLy8gUmVhbGlzdGljIHF1YXJ0ZXJseSB2YXJpYXRpb24gYXJvdW5kIH44LjIlIGFubnVhbFxuICAgIGFubnVhbE1hcmtldFJhdGUgKz0gKHJhbmQgLSAwLjQ4KSAqIDAuMTI7XG4gIH0gZWxzZSBpZiAoc3RhdGUucG9ydGZvbGlvU3R5bGUgPT09ICdiYWxhbmNlZCcpIHtcbiAgICBhbm51YWxNYXJrZXRSYXRlICs9IChyYW5kIC0gMC41KSAqIDAuMDU7XG4gIH0gZWxzZSB7XG4gICAgLy8gSHlwZSBzaW5nbGUgc3RvY2s6IHdpbGQgc3dpbmdzIVxuICAgIGFubnVhbE1hcmtldFJhdGUgKz0gKHJhbmQgLSAwLjU0KSAqIDAuNDI7XG4gIH1cbiAgY29uc3QgaWR4QmVmb3JlID0gc3RhdGUuaW5kZXhGdW5kO1xuICBjb25zdCBpZHhBZnRlciA9IGNvbXBvdW5kQW1vdW50KGlkeEJlZm9yZSwgYW5udWFsTWFya2V0UmF0ZSwgQ09NUE9VTkRJTkdfTiwgUVVBUlRFUl9ZRUFSUyk7XG4gIGNvbnN0IGlkeEdhaW4gPSBpZHhBZnRlciAtIGlkeEJlZm9yZTtcbiAgc3RhdGUuaW5kZXhGdW5kID0gTWF0aC5tYXgoMCwgaWR4QWZ0ZXIpO1xuXG4gIGNvbnN0IHF1YXJ0ZXJDb21wb3VuZCA9IGVGdW5kR2FpbiArIGlkeEdhaW47XG4gIHN0YXRlLmNvbXBvdW5kRWFybmVkICs9IHF1YXJ0ZXJDb21wb3VuZDtcbiAgc3RhdGUubGFzdFF1YXJ0ZXJDb21wb3VuZERlbHRhID0gTWF0aC5yb3VuZChxdWFydGVyQ29tcG91bmQpO1xuXG4gIC8vIDIuIENyZWRpdCBDYXJkIERlYnQgY29tcG91bmRpbmcgYXQgaGlnaCBBUFIgKDI0Ljk5JSBkZWZhdWx0KSB1c2luZyBleGFjdCBBID0gUCgxICsgci9uKV4obnQpXG4gIGxldCBjY0ludGVyZXN0ID0gMDtcbiAgaWYgKHN0YXRlLmNyZWRpdENhcmREZWJ0ID4gMCkge1xuICAgIHN0YXRlLmV2ZXJIYWRDYXJkRGVidCA9IHRydWU7XG4gICAgY29uc3QgY2NBZnRlciA9IGNvbXBvdW5kQW1vdW50KHN0YXRlLmNyZWRpdENhcmREZWJ0LCBzdGF0ZS5jcmVkaXRDYXJkQVBSLCBDT01QT1VORElOR19OLCBRVUFSVEVSX1lFQVJTKTtcbiAgICBjY0ludGVyZXN0ID0gY2NBZnRlciAtIHN0YXRlLmNyZWRpdENhcmREZWJ0O1xuICAgIHN0YXRlLmNyZWRpdENhcmREZWJ0ID0gY2NBZnRlcjtcbiAgICBzdGF0ZS5kZWJ0SW50ZXJlc3RQYWlkICs9IGNjSW50ZXJlc3Q7XG4gIH1cblxuICAvLyAzLiBMb2FuIGludGVyZXN0IGNvbXBvdW5kaW5nXG4gIGxldCBsb2FuSW50ZXJlc3QgPSAwO1xuICBpZiAoc3RhdGUubG9hbkRlYnQgPiAwKSB7XG4gICAgY29uc3QgbG9hbkFmdGVyID0gY29tcG91bmRBbW91bnQoc3RhdGUubG9hbkRlYnQsIHN0YXRlLmxvYW5BUFIsIENPTVBPVU5ESU5HX04sIFFVQVJURVJfWUVBUlMpO1xuICAgIGxvYW5JbnRlcmVzdCA9IGxvYW5BZnRlciAtIHN0YXRlLmxvYW5EZWJ0O1xuICAgIHN0YXRlLmxvYW5EZWJ0ID0gbG9hbkFmdGVyO1xuICAgIHN0YXRlLmRlYnRJbnRlcmVzdFBhaWQgKz0gbG9hbkludGVyZXN0O1xuICB9XG4gIHN0YXRlLmxhc3RRdWFydGVyRGVidEludGVyZXN0ID0gTWF0aC5yb3VuZChjY0ludGVyZXN0ICsgbG9hbkludGVyZXN0KTtcblxuICAvLyA0LiBNb250aGx5IGNhc2ggZmxvdyBvdmVyIHRoZSAzIG1vbnRocyBvZiB0aGlzIHF1YXJ0ZXJcbiAgY29uc3QgaW5zdXJhbmNlQWRkID0gKHN0YXRlLmhhc0NvbXByZWhlbnNpdmVBdXRvID8gNjUgOiAwKSArIChzdGF0ZS5oYXNIZWFsdGhTaGllbGQgPyA0NSA6IDApO1xuICBjb25zdCBsb2FuUmVxTW9udGhseSA9IHN0YXRlLmxvYW5EZWJ0ID4gMCA/IE1hdGgubWluKHN0YXRlLmxvYW5EZWJ0IC8gMywgc3RhdGUubG9hbk1vbnRobHlQYXltZW50KSA6IDA7XG4gIGNvbnN0IGZpeGVkTW9udGhseSA9IHN0YXRlLm1vbnRobHlFc3NlbnRpYWxzICsgaW5zdXJhbmNlQWRkICsgbG9hblJlcU1vbnRobHk7XG4gIGNvbnN0IHF1YXJ0ZXJseUNhc2hJbiA9IHN0YXRlLm1vbnRobHlJbmNvbWUgKiAzO1xuICBjb25zdCBxdWFydGVybHlGaXhlZE91dCA9IGZpeGVkTW9udGhseSAqIDM7XG5cbiAgLy8gUGF5IGRvd24gbG9hbiBwcmluY2lwYWxcbiAgaWYgKHN0YXRlLmxvYW5EZWJ0ID4gMCkge1xuICAgIGNvbnN0IHBhaWRMb2FuID0gTWF0aC5taW4oc3RhdGUubG9hbkRlYnQsIGxvYW5SZXFNb250aGx5ICogMyk7XG4gICAgc3RhdGUubG9hbkRlYnQgPSBNYXRoLm1heCgwLCBzdGF0ZS5sb2FuRGVidCAtIHBhaWRMb2FuKTtcbiAgICBpZiAoc3RhdGUubG9hbkRlYnQgPCAxKSB7XG4gICAgICBzdGF0ZS5sb2FuRGVidCA9IDA7XG4gICAgICBzdGF0ZS5sb2FuTW9udGhseVBheW1lbnQgPSAwO1xuICAgIH1cbiAgfVxuXG4gIGxldCBhdmFpbGFibGVGb3JRdWFydGVyID0gcXVhcnRlcmx5Q2FzaEluIC0gcXVhcnRlcmx5Rml4ZWRPdXQ7XG4gIGNvbnN0IGxpZmVzdHlsZUNvc3QgPSBzdGF0ZS5hbGxvY0xpZmVzdHlsZSAqIDM7XG4gIGF2YWlsYWJsZUZvclF1YXJ0ZXIgLT0gbGlmZXN0eWxlQ29zdDtcblxuICAvLyBDcmVkaXQgQ2FyZCBQYXltZW50IGJhc2VkIG9uIHNlbGVjdGVkIHN0cmF0ZWd5XG4gIGxldCBjY1BhaWRUaGlzUXVhcnRlciA9IDA7XG4gIGxldCBwYWlkT25UaW1lID0gdHJ1ZTtcbiAgaWYgKHN0YXRlLmNyZWRpdENhcmREZWJ0ID4gMCkge1xuICAgIGNvbnN0IG1pblBheW1lbnRRdWFydGVyID0gTWF0aC5taW4oXG4gICAgICBzdGF0ZS5jcmVkaXRDYXJkRGVidCxcbiAgICAgIE1hdGgubWF4KDEwNSwgc3RhdGUuY3JlZGl0Q2FyZERlYnQgKiAwLjA2KSAvLyB+MiUvbW8gbWluaW11bVxuICAgICk7XG5cbiAgICBsZXQgdGFyZ2V0UGF5ID0gbWluUGF5bWVudFF1YXJ0ZXI7XG4gICAgaWYgKHN0YXRlLmNyZWRpdFBheU1vZGUgPT09ICdleHRyYScpIHtcbiAgICAgIHRhcmdldFBheSA9IE1hdGgubWluKHN0YXRlLmNyZWRpdENhcmREZWJ0LCBtaW5QYXltZW50UXVhcnRlciArIDc1MCk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5jcmVkaXRQYXlNb2RlID09PSAnZnVsbCcpIHtcbiAgICAgIHRhcmdldFBheSA9IHN0YXRlLmNyZWRpdENhcmREZWJ0O1xuICAgIH1cblxuICAgIGlmIChhdmFpbGFibGVGb3JRdWFydGVyID49IHRhcmdldFBheSkge1xuICAgICAgY2NQYWlkVGhpc1F1YXJ0ZXIgPSB0YXJnZXRQYXk7XG4gICAgICBhdmFpbGFibGVGb3JRdWFydGVyIC09IHRhcmdldFBheTtcbiAgICAgIHN0YXRlLmNyZWRpdENhcmREZWJ0ID0gTWF0aC5tYXgoMCwgc3RhdGUuY3JlZGl0Q2FyZERlYnQgLSBjY1BhaWRUaGlzUXVhcnRlcik7XG4gICAgfSBlbHNlIGlmIChhdmFpbGFibGVGb3JRdWFydGVyID49IG1pblBheW1lbnRRdWFydGVyKSB7XG4gICAgICAvLyBQYXkgd2hhdCB3ZSBoYXZlIGFib3ZlIG1pbmltdW1cbiAgICAgIGNjUGFpZFRoaXNRdWFydGVyID0gTWF0aC5tYXgobWluUGF5bWVudFF1YXJ0ZXIsIGF2YWlsYWJsZUZvclF1YXJ0ZXIpO1xuICAgICAgYXZhaWxhYmxlRm9yUXVhcnRlciAtPSBjY1BhaWRUaGlzUXVhcnRlcjtcbiAgICAgIHN0YXRlLmNyZWRpdENhcmREZWJ0ID0gTWF0aC5tYXgoMCwgc3RhdGUuY3JlZGl0Q2FyZERlYnQgLSBjY1BhaWRUaGlzUXVhcnRlcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFB1bGwgZnJvbSBlbWVyZ2VuY3kgZnVuZCB0byBhdm9pZCBkZWZhdWx0IGlmIHBvc3NpYmxlXG4gICAgICBjb25zdCBzaG9ydGZhbGwgPSBtaW5QYXltZW50UXVhcnRlciAtIE1hdGgubWF4KDAsIGF2YWlsYWJsZUZvclF1YXJ0ZXIpO1xuICAgICAgaWYgKHN0YXRlLmVtZXJnZW5jeUZ1bmQgPj0gc2hvcnRmYWxsKSB7XG4gICAgICAgIHN0YXRlLmVtZXJnZW5jeUZ1bmQgLT0gc2hvcnRmYWxsO1xuICAgICAgICBjY1BhaWRUaGlzUXVhcnRlciA9IG1pblBheW1lbnRRdWFydGVyO1xuICAgICAgICBhdmFpbGFibGVGb3JRdWFydGVyID0gTWF0aC5taW4oMCwgYXZhaWxhYmxlRm9yUXVhcnRlcik7XG4gICAgICAgIHN0YXRlLmNyZWRpdENhcmREZWJ0ID0gTWF0aC5tYXgoMCwgc3RhdGUuY3JlZGl0Q2FyZERlYnQgLSBjY1BhaWRUaGlzUXVhcnRlcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwYWlkT25UaW1lID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gSWYgY2FzaCBmbG93IGlzIG5lZ2F0aXZlIChvdmVyc3BlbmRpbmcgbGlmZXN0eWxlKSwgZGVmaWNpdCBnb2VzIG9udG8gdGhlIGhpZ2gtQVBSIGNyZWRpdCBjYXJkIVxuICBpZiAoYXZhaWxhYmxlRm9yUXVhcnRlciA8IDApIHtcbiAgICBzdGF0ZS5jcmVkaXRDYXJkRGVidCArPSBNYXRoLmFicyhhdmFpbGFibGVGb3JRdWFydGVyKTtcbiAgICBzdGF0ZS5ldmVySGFkQ2FyZERlYnQgPSB0cnVlO1xuICAgIGF2YWlsYWJsZUZvclF1YXJ0ZXIgPSAwO1xuICB9XG5cbiAgLy8gQWxsb2NhdGUgcmVtYWluaW5nIHBvc2l0aXZlIGNhc2ggZmxvdyB0byBFbWVyZ2VuY3kgRnVuZCAmIEluZGV4IEZ1bmRcbiAgY29uc3QgZGVzaXJlZEVGID0gc3RhdGUuYWxsb2NFbWVyZ2VuY3kgKiAzO1xuICBjb25zdCBkZXNpcmVkSW52ID0gc3RhdGUuYWxsb2NJbnZlc3QgKiAzO1xuICBjb25zdCBkZXNpcmVkVG90YWwgPSBkZXNpcmVkRUYgKyBkZXNpcmVkSW52O1xuXG4gIGxldCBhY3R1YWxFRiA9IDA7XG4gIGxldCBhY3R1YWxJbnYgPSAwO1xuICBpZiAoZGVzaXJlZFRvdGFsID4gMCAmJiBhdmFpbGFibGVGb3JRdWFydGVyID4gMCkge1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4oMSwgYXZhaWxhYmxlRm9yUXVhcnRlciAvIGRlc2lyZWRUb3RhbCk7XG4gICAgYWN0dWFsRUYgPSBkZXNpcmVkRUYgKiBzY2FsZTtcbiAgICBhY3R1YWxJbnYgPSBkZXNpcmVkSW52ICogc2NhbGU7XG4gICAgY29uc3QgbGVmdG92ZXIgPSBhdmFpbGFibGVGb3JRdWFydGVyIC0gKGFjdHVhbEVGICsgYWN0dWFsSW52KTtcbiAgICAvLyBBbnkgZXh0cmEgY2FzaCBmbG93IHN1cnBsdXMgZ29lcyBpbnRvIEVtZXJnZW5jeSBGdW5kIGFzIHNhZmUgYnVmZmVyXG4gICAgYWN0dWFsRUYgKz0gbGVmdG92ZXI7XG4gIH0gZWxzZSBpZiAoYXZhaWxhYmxlRm9yUXVhcnRlciA+IDApIHtcbiAgICBhY3R1YWxFRiA9IGF2YWlsYWJsZUZvclF1YXJ0ZXI7XG4gIH1cblxuICBzdGF0ZS5lbWVyZ2VuY3lGdW5kICs9IGFjdHVhbEVGO1xuICBzdGF0ZS5wcmluY2lwYWxDb250cmlidXRlZCArPSBhY3R1YWxFRjtcblxuICAvLyBFbXBsb3llciA0MDEoaykgTWF0Y2g6ICs1MCUgbWF0Y2ggdXAgdG8gNSUgb2YgcXVhcnRlcmx5IGluY29tZSB3aGVuIGludmVzdGluZyFcbiAgbGV0IG1hdGNoQm9udXMgPSAwO1xuICBpZiAoc3RhdGUuaGFzRW1wbG95ZXJNYXRjaCAmJiBhY3R1YWxJbnYgPiAwKSB7XG4gICAgbWF0Y2hCb251cyA9IE1hdGgubWluKGFjdHVhbEludiAqIDAuNSwgcXVhcnRlcmx5Q2FzaEluICogMC4wNSk7XG4gIH1cbiAgc3RhdGUuaW5kZXhGdW5kICs9IGFjdHVhbEludiArIG1hdGNoQm9udXM7XG4gIHN0YXRlLnByaW5jaXBhbENvbnRyaWJ1dGVkICs9IGFjdHVhbEludjtcblxuICAvLyA1LiBVcGRhdGUgQ3JlZGl0IFNjb3JlICgzMDAuLjg1MClcbiAgaWYgKHBhaWRPblRpbWUpIHtcbiAgICBzdGF0ZS5vblRpbWVRdWFydGVycyArPSAxO1xuICB9IGVsc2Uge1xuICAgIHN0YXRlLm1pc3NlZFF1YXJ0ZXJzICs9IDE7XG4gIH1cbiAgc3RhdGUuY3JlZGl0U2NvcmUgPSBjb21wdXRlQ3JlZGl0U2NvcmUoc3RhdGUpO1xuXG4gIC8vIDYuIENoZWNrIE1pbGVzdG9uZXNcbiAgY29uc3QgbmV3bHlVbmxvY2tlZCA9IGV2YWx1YXRlTWlsZXN0b25lcyhzdGF0ZSk7XG4gIGNvbnN0IGJhZGdlSWR4ID0gbmV3bHlVbmxvY2tlZC5sZW5ndGggPiAwID8gbmV3bHlVbmxvY2tlZFswXS5iYWRnZUluZGV4IDogdW5kZWZpbmVkO1xuXG4gIC8vIDcuIEJ1aWxkIGZyaWVuZGx5IHF1YXJ0ZXJseSBmZWVkYmFjayBub3RlXG4gIGNvbnN0IG5vdGVzOiBzdHJpbmdbXSA9IFtdO1xuICBpZiAoc3RhdGUubGFzdFF1YXJ0ZXJDb21wb3VuZERlbHRhID4gMCkge1xuICAgIG5vdGVzLnB1c2goYENvbXBvdW5kIGdyb3d0aCBlYXJuZWQgKyQke3N0YXRlLmxhc3RRdWFydGVyQ29tcG91bmREZWx0YS50b0xvY2FsZVN0cmluZygpfWApO1xuICB9IGVsc2UgaWYgKHN0YXRlLmxhc3RRdWFydGVyQ29tcG91bmREZWx0YSA8IDApIHtcbiAgICBub3Rlcy5wdXNoKGBNYXJrZXQgZGlwOiAtJCR7TWF0aC5hYnMoc3RhdGUubGFzdFF1YXJ0ZXJDb21wb3VuZERlbHRhKS50b0xvY2FsZVN0cmluZygpfSAoc3RheSBkaXZlcnNpZmllZCEpYCk7XG4gIH1cbiAgaWYgKGNjSW50ZXJlc3QgPiA4KSB7XG4gICAgbm90ZXMucHVzaChgQ2FyZCBBUFIgYWRkZWQgKyQke01hdGgucm91bmQoY2NJbnRlcmVzdCkudG9Mb2NhbGVTdHJpbmcoKX0gaW4gaW50ZXJlc3QhYCk7XG4gIH0gZWxzZSBpZiAobWF0Y2hCb251cyA+IDApIHtcbiAgICBub3Rlcy5wdXNoKGBFbXBsb3llciBtYXRjaCBhZGRlZCArJCR7TWF0aC5yb3VuZChtYXRjaEJvbnVzKS50b0xvY2FsZVN0cmluZygpfSFgKTtcbiAgfVxuICBpZiAoIXBhaWRPblRpbWUpIHtcbiAgICBub3Rlcy5wdXNoKCdNaXNzZWQgbWluaW11bSBwYXltZW50XHUyMDE0Y3JlZGl0IHNjb3JlIHRvb2sgYSBoaXQhJyk7XG4gIH1cbiAgc3RhdGUubGFzdFF1YXJ0ZXJOb3RlID1cbiAgICBub3Rlcy5sZW5ndGggPiAwXG4gICAgICA/IGBBZ2UgJHtzdGF0ZS5hZ2UudG9GaXhlZCgxKX06ICR7bm90ZXMuam9pbignIFx1MDBCNyAnKX1gXG4gICAgICA6IGBBZ2UgJHtzdGF0ZS5hZ2UudG9GaXhlZCgxKX06IFN0ZWFkeSBxdWFydGVyISBDYXNoIGZsb3cgYmFsYW5jZWQuYDtcblxuICBzdGF0ZS5oaXN0b3J5LnB1c2gobWFrZUhpc3RvcnlQb2ludChzdGF0ZSwgYmFkZ2VJZHgpKTtcblxuICByZXR1cm4ge1xuICAgIG5ld2x5VW5sb2NrZWQsXG4gICAgbWFya2V0UmV0dXJuUGN0OiBhbm51YWxNYXJrZXRSYXRlICogMTAwLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUNyZWRpdFNjb3JlKHN0YXRlOiBGaW5hbmNlU3RhdGUpOiBudW1iZXIge1xuICAvLyBCYXNlIHNjb3JlIHN0YXJ0cyBhcm91bmQgNjIwXG4gIC8vIDEuIFBheW1lbnQgaGlzdG9yeSAodXAgdG8gKzEwNSwgcGVuYWx0aWVzIGZvciBtaXNzZWQpXG4gIGNvbnN0IHBheW1lbnRCb29zdCA9IE1hdGgubWluKDEwNSwgc3RhdGUub25UaW1lUXVhcnRlcnMgKiAyLjIpIC0gc3RhdGUubWlzc2VkUXVhcnRlcnMgKiA0ODtcblxuICAvLyAyLiBDcmVkaXQgVXRpbGl6YXRpb24gKDMwJSBvZiBGSUNPKVxuICBjb25zdCB1dGlsaXphdGlvbiA9IHN0YXRlLmNyZWRpdExpbWl0ID4gMCA/IHN0YXRlLmNyZWRpdENhcmREZWJ0IC8gc3RhdGUuY3JlZGl0TGltaXQgOiAwO1xuICBsZXQgdXRpbFNjb3JlID0gMDtcbiAgaWYgKHV0aWxpemF0aW9uIDw9IDAuMDEpIHV0aWxTY29yZSA9IDc1O1xuICBlbHNlIGlmICh1dGlsaXphdGlvbiA8PSAwLjEpIHV0aWxTY29yZSA9IDgyO1xuICBlbHNlIGlmICh1dGlsaXphdGlvbiA8PSAwLjMpIHV0aWxTY29yZSA9IDQ4O1xuICBlbHNlIGlmICh1dGlsaXphdGlvbiA8PSAwLjUpIHV0aWxTY29yZSA9IC0xODtcbiAgZWxzZSBpZiAodXRpbGl6YXRpb24gPD0gMC44KSB1dGlsU2NvcmUgPSAtNzU7XG4gIGVsc2UgdXRpbFNjb3JlID0gLTEzMDtcblxuICAvLyAzLiBMZW5ndGggb2YgQ3JlZGl0IEhpc3RvcnkgKHVwIHRvICs0OCBvdmVyIDI3IHllYXJzKVxuICBjb25zdCBhZ2VIaXN0b3J5ID0gTWF0aC5taW4oNDgsIChzdGF0ZS5xdWFydGVyIC8gVE9UQUxfUVVBUlRFUlMpICogNDgpO1xuXG4gIC8vIDQuIERlYnQtdG8tSW5jb21lICYgUGF5b2ZmIGJvbnVzXG4gIGNvbnN0IGFubnVhbEluY29tZSA9IE1hdGgubWF4KDEsIHN0YXRlLm1vbnRobHlJbmNvbWUgKiAxMik7XG4gIGNvbnN0IGR0aSA9IChzdGF0ZS5jcmVkaXRDYXJkRGVidCArIHN0YXRlLmxvYW5EZWJ0KSAvIGFubnVhbEluY29tZTtcbiAgY29uc3QgZHRpQWRqID0gZHRpIDwgMC4xNSA/IDIwIDogZHRpIDwgMC40ID8gMCA6IC1NYXRoLm1pbig2MCwgKGR0aSAtIDAuNCkgKiA4MCk7XG5cbiAgY29uc3QgcmF3ID0gNjA1ICsgcGF5bWVudEJvb3N0ICsgdXRpbFNjb3JlICsgYWdlSGlzdG9yeSArIGR0aUFkajtcbiAgcmV0dXJuIE1hdGgubWF4KDMwMCwgTWF0aC5taW4oODUwLCBNYXRoLnJvdW5kKHJhdykpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlTWlsZXN0b25lcyhzdGF0ZTogRmluYW5jZVN0YXRlKTogTWlsZXN0b25lRGVmW10ge1xuICBjb25zdCB1bmxvY2tlZDogTWlsZXN0b25lRGVmW10gPSBbXTtcbiAgY29uc3QgbncgPSBnZXROZXRXb3J0aChzdGF0ZSk7XG5cbiAgY29uc3QgY2hlY2tzOiBSZWNvcmQ8c3RyaW5nLCBib29sZWFuPiA9IHtcbiAgICBlZnVuZF8xazogc3RhdGUuZW1lcmdlbmN5RnVuZCA+PSAxMDAwLFxuICAgIGVmdW5kXzNtbzogc3RhdGUuZW1lcmdlbmN5RnVuZCA+PSBzdGF0ZS5tb250aGx5RXNzZW50aWFscyAqIDMsXG4gICAgZGVidF9mcmVlOlxuICAgICAgc3RhdGUuY3JlZGl0Q2FyZERlYnQgPD0gMCAmJlxuICAgICAgKChzdGF0ZS5ldmVySGFkQ2FyZERlYnQgJiYgc3RhdGUucXVhcnRlciA+PSA0KSB8fCBzdGF0ZS5xdWFydGVyID49IDI4KSxcbiAgICBwcmltZV9jcmVkaXQ6IHN0YXRlLmNyZWRpdFNjb3JlID49IDc1MCxcbiAgICBpbnZlc3RfMjVrOiBzdGF0ZS5pbmRleEZ1bmQgPj0gMjUwMDAsXG4gICAgbmV0d29ydGhfMTAwazogbncgPj0gMTAwMDAwLFxuICAgIG5ldHdvcnRoXzI1MGs6IG53ID49IDI1MDAwMCxcbiAgICBhZ2U0NV9yZWFkeTogc3RhdGUucXVhcnRlciA+PSBUT1RBTF9RVUFSVEVSUyAmJiBudyA+PSA0MDAwMDAsXG4gIH07XG5cbiAgZm9yIChjb25zdCBtIG9mIE1JTEVTVE9ORVMpIHtcbiAgICBpZiAoIXN0YXRlLnVubG9ja2VkTWlsZXN0b25lcy5pbmNsdWRlcyhtLmlkKSAmJiBjaGVja3NbbS5pZF0pIHtcbiAgICAgIHN0YXRlLnVubG9ja2VkTWlsZXN0b25lcy5wdXNoKG0uaWQpO1xuICAgICAgdW5sb2NrZWQucHVzaChtKTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHVubG9ja2VkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Q3VycmVuY3koYW1vdW50OiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBuZWcgPSBhbW91bnQgPCAwO1xuICBjb25zdCBhYnMgPSBNYXRoLmFicyhNYXRoLnJvdW5kKGFtb3VudCkpO1xuICBpZiAoYWJzID49IDFfMDAwXzAwMCkge1xuICAgIHJldHVybiBgJHtuZWcgPyAnLScgOiAnJ30kJHsoYWJzIC8gMV8wMDBfMDAwKS50b0ZpeGVkKDIpfU1gO1xuICB9XG4gIHJldHVybiBgJHtuZWcgPyAnLScgOiAnJ30kJHthYnMudG9Mb2NhbGVTdHJpbmcoJ2VuLVVTJyl9YDtcbn1cbiIsICJpbXBvcnQgeyBGaW5hbmNlU3RhdGUsIExpZmVFdmVudENhcmQgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGZvcm1hdEN1cnJlbmN5LCBuZXh0UmFuZCB9IGZyb20gJy4vZmluYW5jZSc7XG5cbi8qKlxuICogR2VuZXJhdGVzIGNvbnRleHR1YWwgcXVhcnRlcmx5IGRlY2lzaW9ucyBhbmQgbGlmZSBldmVudHMgKGNhciBicmVha2Rvd25zLFxuICogQVBSIHRyYXBzLCBpbnN1cmFuY2UsIGRpdmVyc2lmaWNhdGlvbiwgY2FyZWVyIGdyb3d0aCwgYW5kIGxpZmVzdHlsZSBjaG9pY2VzKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBpY2tFdmVudEZvclF1YXJ0ZXIoc3RhdGU6IEZpbmFuY2VTdGF0ZSk6IExpZmVFdmVudENhcmQgfCBudWxsIHtcbiAgY29uc3QgcSA9IHN0YXRlLnF1YXJ0ZXI7XG4gIGNvbnN0IGFnZSA9IHN0YXRlLmFnZTtcblxuICAvLyBHdWFyYW50ZWVkIGVhcmx5IENhciBCcmVha2Rvd24gYXJvdW5kIEFnZSAxOS41IChRNikgc28gcGxheWVyIGltbWVkaWF0ZWx5IGV4cGVyaWVuY2VzXG4gIC8vIEVtZXJnZW5jeSBGdW5kIHZzIEhpZ2gtQVBSIENyZWRpdCBDYXJkIGRlY2lzaW9uIVxuICBpZiAocSA9PT0gNiAmJiAhc3RhdGUuc2VlbkV2ZW50cy5pbmNsdWRlcygnY2FyX2JyZWFrZG93bl8xJykpIHtcbiAgICBzdGF0ZS5zZWVuRXZlbnRzLnB1c2goJ2Nhcl9icmVha2Rvd25fMScpO1xuICAgIHJldHVybiBtYWtlQ2FyQnJlYWtkb3duRXZlbnQoc3RhdGUsICdjYXJfYnJlYWtkb3duXzEnLCAxMTUwLCAnQWx0ZXJuYXRvciAmIEJhdHRlcnkgRmFpbHVyZScpO1xuICB9XG5cbiAgLy8gR3VhcmFudGVlZCBFbXBsb3llciA0MDEoaykgTWF0Y2ggb2ZmZXIgYXQgQWdlIDIxIChRMTIpXG4gIGlmIChxID09PSAxMiAmJiAhc3RhdGUuc2VlbkV2ZW50cy5pbmNsdWRlcygnZW1wbG95ZXJfbWF0Y2gnKSkge1xuICAgIHN0YXRlLnNlZW5FdmVudHMucHVzaCgnZW1wbG95ZXJfbWF0Y2gnKTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6ICdlbXBsb3llcl9tYXRjaCcsXG4gICAgICBjYXRlZ29yeTogJ0ludmVzdGluZyBNaWxlc3RvbmUnLFxuICAgICAgaWNvbkluZGV4OiAyLFxuICAgICAgdGl0bGU6ICdFbXBsb3llciA0MDEoaykgTWF0Y2ggVW5sb2NrZWQhJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnWW91ciBlbXBsb3llciBvZmZlcnMgYSA1MCUgbWF0Y2ggb24gaW5kZXggZnVuZCBpbnZlc3RtZW50cyB1cCB0byA1JSBvZiB5b3VyIHBheS4gVGhhdCBpcyBhbiBpbnN0YW50IDUwJSByZXR1cm4gYmVmb3JlIGNvbXBvdW5kIGludGVyZXN0IGV2ZW4gc3RhcnRzIScsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2VuYWJsZV9tYXRjaCcsXG4gICAgICAgICAgbGFiZWw6ICdFbnJvbGwgJiBBdXRvbWF0ZSBJbmRleCBJbnZlc3RpbmcnLFxuICAgICAgICAgIHRhZzogJ0ZyZWUgNTAlIE1hdGNoJyxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRW5hYmxlcyBhdXRvbWF0aWMgZW1wbG95ZXIgbWF0Y2ggZXZlcnkgcXVhcnRlciBhbmQgc2V0cyBJbmRleCBGdW5kIHRvIGF0IGxlYXN0ICQzMDAvbW8uJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuaGFzRW1wbG95ZXJNYXRjaCA9IHRydWU7XG4gICAgICAgICAgICBzLmFsbG9jSW52ZXN0ID0gTWF0aC5tYXgocy5hbGxvY0ludmVzdCwgMzAwKTtcbiAgICAgICAgICAgIHJldHVybiAnRW5yb2xsZWQgaW4gZW1wbG95ZXIgbWF0Y2ghIEZyZWUgbWF0Y2ggbW9uZXkgbm93IGNvbXBvdW5kcyBpbiB5b3VyIGluZGV4IGZ1bmQuJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdza2lwX21hdGNoJyxcbiAgICAgICAgICBsYWJlbDogJ0tlZXAgRXh0cmEgQ2FzaCBmb3IgU3BlbmRpbmcnLFxuICAgICAgICAgIHRhZzogJ05vIE1hdGNoJyxcbiAgICAgICAgICB0YWdTdHlsZTogJ3dhcm4nLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnU2tpcCB0aGUgbWF0Y2ggZm9yIG5vdyBhbmQga2VlcCArJDE1MC9tbyBpbiBsaWZlc3R5bGUgc3BlbmRpbmcuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuYWxsb2NMaWZlc3R5bGUgKz0gMTUwO1xuICAgICAgICAgICAgcmV0dXJuICdTa2lwcGVkIGVtcGxveWVyIG1hdGNoXHUyMDE0d2F0Y2ggaG93IG11Y2ggY29tcG91bmQgZ3Jvd3RoIHlvdSBsZWF2ZSBvbiB0aGUgdGFibGUuJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9O1xuICB9XG5cbiAgLy8gR3VhcmFudGVlZCBDcmVkaXQgQ2FyZCBBUFIgVHJhcCBvZmZlciBhdCBBZ2UgMjIuNSAoUTE4KVxuICBpZiAocSA9PT0gMTggJiYgIXN0YXRlLnNlZW5FdmVudHMuaW5jbHVkZXMoJ2Fwcl90cmFwX29mZmVyJykpIHtcbiAgICBzdGF0ZS5zZWVuRXZlbnRzLnB1c2goJ2Fwcl90cmFwX29mZmVyJyk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnYXByX3RyYXBfb2ZmZXInLFxuICAgICAgY2F0ZWdvcnk6ICdDcmVkaXQgRGVjaXNpb24nLFxuICAgICAgaWNvbkluZGV4OiAxLFxuICAgICAgdGl0bGU6ICdTaGlueSBOZXcgTGFwdG9wICYgMjYuOTklIEFQUiBTdG9yZSBDYXJkJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQSByZXRhaWxlciBvZmZlcnMgYSAkMSw2MDAgbGFwdG9wIHdpdGggXCIkMCBkb3duIGFuZCBlYXN5ICQzNSBtaW5pbXVtIHBheW1lbnRzIVwiIFx1MjAxNCBidXJpZWQgaW4gdGhlIGZpbmUgcHJpbnQgaXMgYSAyNi45OSUgQVBSIGNvbXBvdW5kZWQgbW9udGhseS4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd0YWtlX3RyYXAnLFxuICAgICAgICAgIGxhYmVsOiAnRmluYW5jZSBvbiBTdG9yZSBDYXJkIChNaW4gUGF5bWVudHMpJyxcbiAgICAgICAgICB0YWc6ICcrJDEsNjAwIEAgMjYuOTklIEFQUicsXG4gICAgICAgICAgdGFnU3R5bGU6ICd3YXJuJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0FkZHMgJDEsNjAwIHRvIGNyZWRpdCBjYXJkIGRlYnQgYW5kIHN3aXRjaGVzIHBheW1lbnQgbW9kZSB0byBNaW5pbXVtIE9ubHkuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuY3JlZGl0Q2FyZERlYnQgKz0gMTYwMDtcbiAgICAgICAgICAgIHMuY3JlZGl0Q2FyZEFQUiA9IDAuMjY5OTtcbiAgICAgICAgICAgIHMuY3JlZGl0UGF5TW9kZSA9ICdtaW5pbXVtJztcbiAgICAgICAgICAgIHMuZXZlckhhZENhcmREZWJ0ID0gdHJ1ZTtcbiAgICAgICAgICAgIHJldHVybiAnRmluYW5jZWQgJDEsNjAwIGF0IDI2Ljk5JSBBUFIhIFdhdGNoIHRoZSByZWQgZGVidCBsaW5lIHNub3diYWxsIGlmIHlvdSBzdGF5IG9uIG1pbmltdW1zLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYnV5X2VmdW5kJyxcbiAgICAgICAgICBsYWJlbDogJ0J1eSBSZWZ1cmJpc2hlZCAoJDY1MCkgZnJvbSBTYXZpbmdzJyxcbiAgICAgICAgICB0YWc6ICctJDY1MCBTYXZpbmdzJyxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRpc2FibGVkOiBzdGF0ZS5lbWVyZ2VuY3lGdW5kIDwgNjUwLFxuICAgICAgICAgIGRpc2FibGVkUmVhc29uOiAnTmVlZCAkNjUwIGluIEVtZXJnZW5jeSBGdW5kJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0F2b2lkIGhpZ2gtQVBSIGRlYnQgY29tcGxldGVseSBhbmQga2VlcCB5b3VyIGNyZWRpdCB1dGlsaXphdGlvbiBzcG90bGVzcy4nLFxuICAgICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgICAgcy5lbWVyZ2VuY3lGdW5kIC09IDY1MDtcbiAgICAgICAgICAgIHJldHVybiAnUGFpZCAkNjUwIGNhc2ggZm9yIGEgcmVmdXJiaXNoZWQgbGFwdG9wXHUyMDE0emVybyBBUFIgaW50ZXJlc3QgcGFpZCEnO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3dhaXRfc2F2ZScsXG4gICAgICAgICAgbGFiZWw6ICdXYWl0ICYgS2VlcCBVc2luZyBDdXJyZW50IFNldHVwJyxcbiAgICAgICAgICB0YWc6ICckMCBDb3N0JyxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRGVsYXkgdGhlIHB1cmNoYXNlIGFuZCBpbnZlc3QgJDE1MCBleHRyYSBpbnRvIHlvdXIgaW5kZXggZnVuZCBpbnN0ZWFkLicsXG4gICAgICAgICAgYXBwbHk6IChzKSA9PiB7XG4gICAgICAgICAgICBzLmluZGV4RnVuZCArPSAxNTA7XG4gICAgICAgICAgICBzLnByaW5jaXBhbENvbnRyaWJ1dGVkICs9IDE1MDtcbiAgICAgICAgICAgIHJldHVybiAnRGVsYXllZCBncmF0aWZpY2F0aW9uISBQdXQgJDE1MCB0byB3b3JrIGNvbXBvdW5kaW5nIGluIHlvdXIgaW5kZXggZnVuZC4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH07XG4gIH1cblxuICAvLyBQZXJpb2RpYyBkZWNpc2lvbiBjYWRlbmNlOiBldmVyeSA4IHF1YXJ0ZXJzIChldmVyeSAyIHllYXJzKSwgb3IgcmFuZG9tIGNhciBicmVha2Rvd25cbiAgaWYgKHEgJSA4ICE9PSAwKSB7XG4gICAgLy8gU21hbGwgY2hhbmNlIG9mIGV4dHJhIGJyZWFrZG93biBpZiBjYXIgbWFpbnRlbmFuY2Ugd2FzIHNraXBwZWRcbiAgICBpZiAocSA+IDEwICYmIHEgJSA0ID09PSAyICYmIHN0YXRlLmNhclJlbGlhYmlsaXR5UGVuYWx0eSA+IDAgJiYgbmV4dFJhbmQoc3RhdGUpIDwgMC4zOCkge1xuICAgICAgc3RhdGUuY2FyUmVsaWFiaWxpdHlQZW5hbHR5ID0gTWF0aC5tYXgoMCwgc3RhdGUuY2FyUmVsaWFiaWxpdHlQZW5hbHR5IC0gMSk7XG4gICAgICByZXR1cm4gbWFrZUNhckJyZWFrZG93bkV2ZW50KHN0YXRlLCBgY2FyX2V4dHJhXyR7cX1gLCAxNDUwLCAnVHJhbnNtaXNzaW9uIFNsaXAgJiBUb3cnKTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICAvLyBDdXJhdGVkIHJvdGF0aW5nIHBvb2wgb2YgZGVjaXNpb25zIGZvciBldmVyeSAyIHllYXJzXG4gIGNvbnN0IHBvb2w6ICgoKSA9PiBMaWZlRXZlbnRDYXJkKVtdID0gW107XG5cbiAgaWYgKCFzdGF0ZS5zZWVuRXZlbnRzLmluY2x1ZGVzKCdhdXRvX2luc3VyYW5jZScpKSB7XG4gICAgcG9vbC5wdXNoKCgpID0+IHtcbiAgICAgIGNvbnN0IGRpc2NvdW50ID0gc3RhdGUuY3JlZGl0U2NvcmUgPj0gNzIwID8gMTUgOiAwO1xuICAgICAgY29uc3QgY29zdCA9IDY1IC0gZGlzY291bnQ7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpZDogJ2F1dG9faW5zdXJhbmNlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdJbnN1cmFuY2UgQ2hvaWNlJyxcbiAgICAgICAgaWNvbkluZGV4OiAwLFxuICAgICAgICB0aXRsZTogJ0F1dG8gSW5zdXJhbmNlIFJlbmV3YWwnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICBkaXNjb3VudCA+IDBcbiAgICAgICAgICAgID8gYFlvdXIgc3Ryb25nIGNyZWRpdCBzY29yZSAoJHtzdGF0ZS5jcmVkaXRTY29yZX0pIGVhcm5lZCBhICQxNS9tbyBkaXNjb3VudCEgVXBncmFkZSB0byBDb21wcmVoZW5zaXZlIGNvdmVyYWdlIHRvIHNsYXNoIHN1ZGRlbiBjYXIgcmVwYWlyIGJpbGxzIGJ5IDcwJS5gXG4gICAgICAgICAgICA6ICdDaG9vc2UgeW91ciBhdXRvIGNvdmVyYWdlIHRpZXIuIENvbXByZWhlbnNpdmUgY29zdHMgJDY1L21vIG1vcmUgYnV0IGN1dHMgdW5leHBlY3RlZCBjYXIgYnJlYWtkb3duIGJpbGxzIGJ5IDcwJS4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdidXlfY29tcCcsXG4gICAgICAgICAgICBsYWJlbDogJ0NvbXByZWhlbnNpdmUgQ292ZXJhZ2UnLFxuICAgICAgICAgICAgdGFnOiBgKyQke2Nvc3R9L21vYCxcbiAgICAgICAgICAgIHRhZ1N0eWxlOiAnZ29vZCcsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1Byb3RlY3RzIHlvdXIgZW1lcmdlbmN5IGZ1bmQgYnkgY292ZXJpbmcgNzAlIG9mIGZ1dHVyZSBjYXIgYnJlYWtkb3duIGNvc3RzLicsXG4gICAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgICAgcy5oYXNDb21wcmVoZW5zaXZlQXV0byA9IHRydWU7XG4gICAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdhdXRvX2luc3VyYW5jZScpO1xuICAgICAgICAgICAgICByZXR1cm4gJ0NvbXByZWhlbnNpdmUgYXV0byBpbnN1cmFuY2UgYWN0aXZlXHUyMDE0ZnV0dXJlIHJlcGFpciBiaWxscyByZWR1Y2VkIGJ5IDcwJSEnO1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbWluX2F1dG8nLFxuICAgICAgICAgICAgbGFiZWw6ICdLZWVwIE1pbmltdW0gTGlhYmlsaXR5JyxcbiAgICAgICAgICAgIHRhZzogJyQwIGV4dHJhL21vJyxcbiAgICAgICAgICAgIHRhZ1N0eWxlOiAnbmV1dHJhbCcsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0xvd2VyIG1vbnRobHkgYmlsbCwgYnV0IHlvdSBwYXkgMTAwJSBvZiBhbnkgY2FyIGJyZWFrZG93biByZXBhaXJzLicsXG4gICAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgICAgcy5zZWVuRXZlbnRzLnB1c2goJ2F1dG9faW5zdXJhbmNlJyk7XG4gICAgICAgICAgICAgIHJldHVybiAnS2VwdCBtaW5pbXVtIGF1dG8gaW5zdXJhbmNlXHUyMDE0bWFrZSBzdXJlIHlvdXIgZW1lcmdlbmN5IGZ1bmQgaXMgcmVhZHkhJztcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICBpZiAoIXN0YXRlLnNlZW5FdmVudHMuaW5jbHVkZXMoJ2NhcmVlcl9jZXJ0JykgJiYgYWdlID49IDIxKSB7XG4gICAgcG9vbC5wdXNoKCgpID0+ICh7XG4gICAgICBpZDogJ2NhcmVlcl9jZXJ0JyxcbiAgICAgIGNhdGVnb3J5OiAnQ2FyZWVyICYgRWR1Y2F0aW9uJyxcbiAgICAgIGljb25JbmRleDogMyxcbiAgICAgIHRpdGxlOiAnSW5kdXN0cnkgQ2VydGlmaWNhdGlvbiBQcm9ncmFtJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQSA2LW1vbnRoIHByb2Zlc3Npb25hbCBjZXJ0aWZpY2F0aW9uIGNvc3RzICQyLDQwMCBhbmQgYm9vc3RzIHlvdXIgbW9udGhseSB0YWtlLWhvbWUgcGF5IGJ5ICskNjUwL21vIGZvciB0aGUgcmVzdCBvZiB5b3VyIGNhcmVlci4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjZXJ0X2Nhc2gnLFxuICAgICAgICAgIGxhYmVsOiAnUGF5IGZyb20gRW1lcmdlbmN5IEZ1bmQnLFxuICAgICAgICAgIHRhZzogJy0kMiw0MDAgXHUwMEI3ICskNjUwL21vJyxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRpc2FibGVkOiBzdGF0ZS5lbWVyZ2VuY3lGdW5kIDwgMjQwMCxcbiAgICAgICAgICBkaXNhYmxlZFJlYXNvbjogJ05lZWQgJDIsNDAwIGluIEVtZXJnZW5jeSBGdW5kJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ1plcm8gZGVidCEgTWFzc2l2ZSBwZXJtYW5lbnQgYm9vc3QgdG8gbW9udGhseSBjYXNoIGZsb3cuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuZW1lcmdlbmN5RnVuZCAtPSAyNDAwO1xuICAgICAgICAgICAgcy5tb250aGx5SW5jb21lICs9IDY1MDtcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdjYXJlZXJfY2VydCcpO1xuICAgICAgICAgICAgcmV0dXJuICdFYXJuZWQgY2VydGlmaWNhdGlvbiBkZWJ0LWZyZWUhIE1vbnRobHkgaW5jb21lIGp1bXBlZCArJDY1MC9tby4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NlcnRfbG9hbicsXG4gICAgICAgICAgbGFiZWw6ICdUYWtlIExvdy1BUFIgQ2FyZWVyIExvYW4nLFxuICAgICAgICAgIHRhZzogYCR7c3RhdGUuY3JlZGl0U2NvcmUgPj0gNzIwID8gJzUuNSUnIDogJzguNSUnfSBMb2FuIFx1MDBCNyArJDY1MC9tb2AsXG4gICAgICAgICAgdGFnU3R5bGU6ICdnb29kJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0JvcnJvdyAkMiw0MDAgYXQgYSBmaXhlZCBzdHVkZW50L2NhcmVlciBBUFIgKCQ5NS9tbyBwYXltZW50KSB0byB1bmxvY2sgdGhlIHJhaXNlLicsXG4gICAgICAgICAgYXBwbHk6IChzKSA9PiB7XG4gICAgICAgICAgICBzLmxvYW5EZWJ0ICs9IDI0MDA7XG4gICAgICAgICAgICBzLmxvYW5BUFIgPSBzLmNyZWRpdFNjb3JlID49IDcyMCA/IDAuMDU1IDogMC4wODU7XG4gICAgICAgICAgICBzLmxvYW5Nb250aGx5UGF5bWVudCArPSA5NTtcbiAgICAgICAgICAgIHMubW9udGhseUluY29tZSArPSA2NTA7XG4gICAgICAgICAgICBzLnNlZW5FdmVudHMucHVzaCgnY2FyZWVyX2NlcnQnKTtcbiAgICAgICAgICAgIHJldHVybiAnQ29tcGxldGVkIGNlcnRpZmljYXRpb24gd2l0aCBhIGNhcmVlciBsb2FuISBJbmNvbWUgYm9vc3RlZCArJDY1MC9tby4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NlcnRfc2tpcCcsXG4gICAgICAgICAgbGFiZWw6ICdTa2lwIENlcnRpZmljYXRpb24nLFxuICAgICAgICAgIHRhZzogJ1N0YXkgQ3VycmVudCcsXG4gICAgICAgICAgdGFnU3R5bGU6ICduZXV0cmFsJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0tlZXAgeW91ciBjdXJyZW50IGluY29tZSBhbmQgc2F2aW5ncyB1bnRvdWNoZWQuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdjYXJlZXJfY2VydCcpO1xuICAgICAgICAgICAgcmV0dXJuICdQYXNzZWQgb24gY2VydGlmaWNhdGlvbiB0byBwcmVzZXJ2ZSBzaG9ydC10ZXJtIHNhdmluZ3MuJztcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9KSk7XG4gIH1cblxuICBpZiAoIXN0YXRlLnNlZW5FdmVudHMuaW5jbHVkZXMoJ2RpdmVyc2lmaWNhdGlvbl9jaG9pY2UnKSAmJiBhZ2UgPj0gMjQpIHtcbiAgICBwb29sLnB1c2goKCkgPT4gKHtcbiAgICAgIGlkOiAnZGl2ZXJzaWZpY2F0aW9uX2Nob2ljZScsXG4gICAgICBjYXRlZ29yeTogJ0ludmVzdGluZyBTdHJhdGVneScsXG4gICAgICBpY29uSW5kZXg6IDIsXG4gICAgICB0aXRsZTogJ1BvcnRmb2xpbyBEaXZlcnNpZmljYXRpb24gQ2hlY2t1cCcsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0EgZnJpZW5kIGJyYWdzIGFib3V0IGdvaW5nIFwiYWxsLWluXCIgb24gYSBzaW5nbGUgdHJlbmR5IHRlY2ggc3RvY2suIEhvdyBzaG91bGQgeW91ciBpbnZlc3RtZW50IHBvcnRmb2xpbyBiZSBzdHJ1Y3R1cmVkPycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3N0YXlfaW5kZXgnLFxuICAgICAgICAgIGxhYmVsOiAnRGl2ZXJzaWZpZWQgVG90YWwtTWFya2V0IEluZGV4IEZ1bmQnLFxuICAgICAgICAgIHRhZzogJ344LjIlIEFQWSBcdTAwQjcgTG93IEZlZScsXG4gICAgICAgICAgdGFnU3R5bGU6ICdnb29kJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ093biB0aG91c2FuZHMgb2YgY29tcGFuaWVzIGZvciBzdGVhZHkgbG9uZy10ZXJtIGNvbXBvdW5kaW5nLicsXG4gICAgICAgICAgYXBwbHk6IChzKSA9PiB7XG4gICAgICAgICAgICBzLnBvcnRmb2xpb1N0eWxlID0gJ2luZGV4JztcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdkaXZlcnNpZmljYXRpb25fY2hvaWNlJyk7XG4gICAgICAgICAgICByZXR1cm4gJ1N0YXllZCBkaXZlcnNpZmllZCBpbiBsb3ctY29zdCBpbmRleCBmdW5kc1x1MjAxNG9wdGltYWwgbG9uZy10ZXJtIGNvbXBvdW5kaW5nISc7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYmFsYW5jZWRfZnVuZCcsXG4gICAgICAgICAgbGFiZWw6ICc2MC80MCBTdG9jayAmIEJvbmQgQmFsYW5jZWQgRnVuZCcsXG4gICAgICAgICAgdGFnOiAnfjYuMiUgQVBZIFx1MDBCNyBMb3cgUmlzaycsXG4gICAgICAgICAgdGFnU3R5bGU6ICduZXV0cmFsJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ1Ntb290aGVyIHJpZGUgd2l0aCBzbWFsbGVyIG1hcmtldCBzd2luZ3MsIHNsaWdodGx5IGxvd2VyIGxvbmctdGVybSBncm93dGguJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMucG9ydGZvbGlvU3R5bGUgPSAnYmFsYW5jZWQnO1xuICAgICAgICAgICAgcy5zZWVuRXZlbnRzLnB1c2goJ2RpdmVyc2lmaWNhdGlvbl9jaG9pY2UnKTtcbiAgICAgICAgICAgIHJldHVybiAnU2hpZnRlZCB0byBhIDYwLzQwIGJhbGFuY2VkIGZ1bmQgZm9yIHNtb290aGVyLCBzdGVhZGllciByZXR1cm5zLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnaHlwZV9zdG9jaycsXG4gICAgICAgICAgbGFiZWw6ICdDb25jZW50cmF0ZWQgU2luZ2xlIEh5cGUgU3RvY2snLFxuICAgICAgICAgIHRhZzogJ0V4dHJlbWUgVm9sYXRpbGl0eScsXG4gICAgICAgICAgdGFnU3R5bGU6ICd3YXJuJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0h1Z2UgcG90ZW50aWFsIHN3aW5ncyB1cCBvciBkb3duXHUyMDE0Y29uY2VudHJhdGlvbiByaXNrIGNhbiB3cmVjayBjb21wb3VuZGluZy4nLFxuICAgICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgICAgcy5wb3J0Zm9saW9TdHlsZSA9ICdoeXBlJztcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdkaXZlcnNpZmljYXRpb25fY2hvaWNlJyk7XG4gICAgICAgICAgICByZXR1cm4gJ0NvbmNlbnRyYXRlZCBpbiBhIHNpbmdsZSBoeXBlIHN0b2NrXHUyMDE0YnJhY2UgZm9yIHdpbGQgcXVhcnRlcmx5IHN3aW5ncyEnO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0pKTtcbiAgfVxuXG4gIGlmICghc3RhdGUuc2VlbkV2ZW50cy5pbmNsdWRlcygnbGlmZXN0eWxlX2NyZWVwJykgJiYgYWdlID49IDI2KSB7XG4gICAgcG9vbC5wdXNoKCgpID0+ICh7XG4gICAgICBpZDogJ2xpZmVzdHlsZV9jcmVlcCcsXG4gICAgICBjYXRlZ29yeTogJ0J1ZGdldCBEZWNpc2lvbicsXG4gICAgICBpY29uSW5kZXg6IDMsXG4gICAgICB0aXRsZTogJ1Byb21vdGlvbiAmIEFwYXJ0bWVudCBVcGdyYWRlPycsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0NvbmdyYXR1bGF0aW9ucyBvbiBhICskNTUwL21vIHJhaXNlISBBIHNsZWVrIGRvd250b3duIGFwYXJ0bWVudCBpcyBhdmFpbGFibGUgZm9yICskNTAwL21vIG1vcmUgcmVudCwgb3IgeW91IGNhbiBrZWVwIHlvdXIgY296eSBwbGFjZSBhbmQgaW52ZXN0IHRoZSByYWlzZS4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdpbnZlc3RfcmFpc2UnLFxuICAgICAgICAgIGxhYmVsOiAnS2VlcCBDb3p5IFBsYWNlICYgSW52ZXN0IFJhaXNlJyxcbiAgICAgICAgICB0YWc6ICcrJDU1MC9tbyBJbmNvbWUnLFxuICAgICAgICAgIHRhZ1N0eWxlOiAnZ29vZCcsXG4gICAgICAgICAgZGVzY3JpcHRpb246ICdBdm9pZCBsaWZlc3R5bGUgY3JlZXAgYW5kIGF1dG9tYXRpY2FsbHkgcm91dGUgKyQzNTAvbW8gaW50byBpbmRleCBpbnZlc3RpbmcuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMubW9udGhseUluY29tZSArPSA1NTA7XG4gICAgICAgICAgICBzLmFsbG9jSW52ZXN0ICs9IDM1MDtcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdsaWZlc3R5bGVfY3JlZXAnKTtcbiAgICAgICAgICAgIHJldHVybiAnQmVhdCBsaWZlc3R5bGUgY3JlZXAhIFlvdXIgcmFpc2UgaXMgbm93IHN1cGVyY2hhcmdpbmcgeW91ciBjb21wb3VuZCBjdXJ2ZS4nO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2x1eHVyeV9hcHQnLFxuICAgICAgICAgIGxhYmVsOiAnVXBncmFkZSB0byBMdXh1cnkgQXBhcnRtZW50JyxcbiAgICAgICAgICB0YWc6ICcrJDUwMC9tbyBSZW50JyxcbiAgICAgICAgICB0YWdTdHlsZTogJ3dhcm4nLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnVGFrZXMgdGhlIHJhaXNlICgrJDU1MC9tbykgYnV0IHBlcm1hbmVudGx5IGluY3JlYXNlcyBlc3NlbnRpYWxzIGJ5ICskNTAwL21vLicsXG4gICAgICAgICAgYXBwbHk6IChzKSA9PiB7XG4gICAgICAgICAgICBzLm1vbnRobHlJbmNvbWUgKz0gNTUwO1xuICAgICAgICAgICAgcy5tb250aGx5RXNzZW50aWFscyArPSA1MDA7XG4gICAgICAgICAgICBzLnNlZW5FdmVudHMucHVzaCgnbGlmZXN0eWxlX2NyZWVwJyk7XG4gICAgICAgICAgICByZXR1cm4gJ1VwZ3JhZGVkIGFwYXJ0bWVudCEgTGlmZXN0eWxlIGNyZWVwIGFic29yYmVkIGFsbW9zdCB0aGUgZW50aXJlIHJhaXNlLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSkpO1xuICB9XG5cbiAgaWYgKCFzdGF0ZS5zZWVuRXZlbnRzLmluY2x1ZGVzKCdoZWFsdGhfc2hpZWxkJykgJiYgYWdlID49IDI4KSB7XG4gICAgcG9vbC5wdXNoKCgpID0+ICh7XG4gICAgICBpZDogJ2hlYWx0aF9zaGllbGQnLFxuICAgICAgY2F0ZWdvcnk6ICdJbnN1cmFuY2UgQ2hvaWNlJyxcbiAgICAgIGljb25JbmRleDogMCxcbiAgICAgIHRpdGxlOiAnSGVhbHRoICYgRGVudGFsIERlZHVjdGlibGUgUGxhbicsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ09wZW4gZW5yb2xsbWVudCBpcyBoZXJlLiBBZGRpbmcgc3VwcGxlbWVudGFsIGhlYWx0aCBwcm90ZWN0aW9uIGNvc3RzICQ0NS9tbyBhbmQgc2hpZWxkcyB5b3UgZnJvbSBzdXJwcmlzZSAkMiwwMDArIGNsaW5pYyBiaWxscy4nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdhZGRfaGVhbHRoJyxcbiAgICAgICAgICBsYWJlbDogJ0FkZCBTdXBwbGVtZW50YWwgU2hpZWxkJyxcbiAgICAgICAgICB0YWc6ICcrJDQ1L21vJyxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQ2FwcyB1bmV4cGVjdGVkIG1lZGljYWwgZXhwZW5zZXMgc28geW91IG5ldmVyIGhhdmUgdG8gcmFpZCB5b3VyIGluZGV4IGZ1bmQuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuaGFzSGVhbHRoU2hpZWxkID0gdHJ1ZTtcbiAgICAgICAgICAgIHMuc2VlbkV2ZW50cy5wdXNoKCdoZWFsdGhfc2hpZWxkJyk7XG4gICAgICAgICAgICByZXR1cm4gJ1N1cHBsZW1lbnRhbCBoZWFsdGggc2hpZWxkIGFjdGl2ZVx1MjAxNHByb3RlY3RlZCBhZ2FpbnN0IG1lZGljYWwgc2hvY2tzLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc2tpcF9oZWFsdGgnLFxuICAgICAgICAgIGxhYmVsOiAnU2VsZi1JbnN1cmUgd2l0aCBTYXZpbmdzJyxcbiAgICAgICAgICB0YWc6ICckMCBleHRyYS9tbycsXG4gICAgICAgICAgdGFnU3R5bGU6ICduZXV0cmFsJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0tlZXAgJDQ1L21vIGZyZWUsIHJlbHlpbmcgb24geW91ciBlbWVyZ2VuY3kgZnVuZCBpZiBtZWRpY2FsIGJpbGxzIGFycml2ZS4nLFxuICAgICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgICAgcy5zZWVuRXZlbnRzLnB1c2goJ2hlYWx0aF9zaGllbGQnKTtcbiAgICAgICAgICAgIHJldHVybiAnQ2hvc2UgdG8gc2VsZi1pbnN1cmVcdTIwMTRrZWVwIHlvdXIgZW1lcmdlbmN5IGZ1bmQgd2VsbC1zdG9ja2VkLic7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSkpO1xuICB9XG5cbiAgLy8gQWx3YXlzIGFsbG93IGEgcmVjdXJyaW5nIENhciBCcmVha2Rvd24gb3IgV2luZGZhbGwvVGF4IFJlZnVuZCBzbyBldmVyeSBkZWNhZGUgZmVlbHMgYWxpdmUhXG4gIGlmIChwb29sLmxlbmd0aCA9PT0gMCkge1xuICAgIGNvbnN0IHIgPSBuZXh0UmFuZChzdGF0ZSk7XG4gICAgaWYgKHIgPCAwLjQ1KSB7XG4gICAgICBjb25zdCByZXBhaXIgPSAxMDUwICsgTWF0aC5yb3VuZChuZXh0UmFuZChzdGF0ZSkgKiA3NTApO1xuICAgICAgcmV0dXJuIG1ha2VDYXJCcmVha2Rvd25FdmVudChzdGF0ZSwgYGNhcl9iZF8ke3F9YCwgcmVwYWlyLCAnVW5leHBlY3RlZCBDYXIgQnJlYWtkb3duJyk7XG4gICAgfVxuICAgIGlmIChyIDwgMC43OCkge1xuICAgICAgY29uc3QgYm9udXMgPSAxMjAwICsgTWF0aC5yb3VuZChzdGF0ZS5tb250aGx5SW5jb21lICogMC4zNSk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpZDogYGJvbnVzXyR7cX1gLFxuICAgICAgICBjYXRlZ29yeTogJ0ZpbmFuY2lhbCBXaW5kZmFsbCcsXG4gICAgICAgIGljb25JbmRleDogMyxcbiAgICAgICAgdGl0bGU6IGBZZWFyLUVuZCBCb251czogJHtmb3JtYXRDdXJyZW5jeShib251cyl9IWAsXG4gICAgICAgIGRlc2NyaXB0aW9uOiBgR3JlYXQgd29yayB0aGlzIHllYXIhIFlvdSByZWNlaXZlZCBhICR7Zm9ybWF0Q3VycmVuY3koYm9udXMpfSBuZXQgYm9udXMuIFdoZXJlIHdpbGwgaXQgbWFrZSB0aGUgYmlnZ2VzdCBpbXBhY3Q/YCxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYm9udXNfZGVidCcsXG4gICAgICAgICAgICBsYWJlbDogc3RhdGUuY3JlZGl0Q2FyZERlYnQgPiAwID8gJ0NydXNoIEhpZ2gtQVBSIENhcmQgRGVidCcgOiAnQm9vc3QgRW1lcmdlbmN5IEZ1bmQnLFxuICAgICAgICAgICAgdGFnOiBzdGF0ZS5jcmVkaXRDYXJkRGVidCA+IDAgPyAnU2F2ZXMgMjUlIEFQUicgOiAnNC4yJSBBUFknLFxuICAgICAgICAgICAgdGFnU3R5bGU6ICdnb29kJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICAgICBzdGF0ZS5jcmVkaXRDYXJkRGVidCA+IDBcbiAgICAgICAgICAgICAgICA/ICdQYXkgZG93biBoaWdoLWludGVyZXN0IGNyZWRpdCBjYXJkIGRlYnQgZmlyc3Q7IGFueSByZW1haW5kZXIgZ29lcyB0byBzYXZpbmdzLidcbiAgICAgICAgICAgICAgICA6ICdTdHJlbmd0aGVuIHlvdXIgbGlxdWlkIGVtZXJnZW5jeSBjdXNoaW9uLicsXG4gICAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgICAgaWYgKHMuY3JlZGl0Q2FyZERlYnQgPiAwKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgcGFpZCA9IE1hdGgubWluKHMuY3JlZGl0Q2FyZERlYnQsIGJvbnVzKTtcbiAgICAgICAgICAgICAgICBzLmNyZWRpdENhcmREZWJ0IC09IHBhaWQ7XG4gICAgICAgICAgICAgICAgY29uc3QgcmVtID0gYm9udXMgLSBwYWlkO1xuICAgICAgICAgICAgICAgIHMuZW1lcmdlbmN5RnVuZCArPSByZW07XG4gICAgICAgICAgICAgICAgcmV0dXJuIGBDcnVzaGVkICR7Zm9ybWF0Q3VycmVuY3kocGFpZCl9IG9mIGNyZWRpdCBjYXJkIGRlYnQhYDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBzLmVtZXJnZW5jeUZ1bmQgKz0gYm9udXM7XG4gICAgICAgICAgICAgIHMucHJpbmNpcGFsQ29udHJpYnV0ZWQgKz0gYm9udXM7XG4gICAgICAgICAgICAgIHJldHVybiBgQWRkZWQgJHtmb3JtYXRDdXJyZW5jeShib251cyl9IHRvIHlvdXIgRW1lcmdlbmN5IEZ1bmQhYDtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2JvbnVzX2ludmVzdCcsXG4gICAgICAgICAgICBsYWJlbDogJ0ludmVzdCBMdW1wIFN1bSBpbiBJbmRleCBGdW5kJyxcbiAgICAgICAgICAgIHRhZzogJ0xvbmctVGVybSBHcm93dGgnLFxuICAgICAgICAgICAgdGFnU3R5bGU6ICdnb29kJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBgUHV0IGFsbCAke2Zvcm1hdEN1cnJlbmN5KGJvbnVzKX0gdG8gd29yayBjb21wb3VuZGluZyB1bnRpbCBBZ2UgNDUuYCxcbiAgICAgICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgICAgICBzLmluZGV4RnVuZCArPSBib251cztcbiAgICAgICAgICAgICAgcy5wcmluY2lwYWxDb250cmlidXRlZCArPSBib251cztcbiAgICAgICAgICAgICAgcmV0dXJuIGBJbnZlc3RlZCAke2Zvcm1hdEN1cnJlbmN5KGJvbnVzKX0gaW50byB5b3VyIGRpdmVyc2lmaWVkIGluZGV4IGZ1bmQhYDtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2JvbnVzX3NwbHVyZ2UnLFxuICAgICAgICAgICAgbGFiZWw6ICdUcmVhdCBZb3Vyc2VsZiB0byBhIEdldGF3YXknLFxuICAgICAgICAgICAgdGFnOiAnU3BlbmQgTm93JyxcbiAgICAgICAgICAgIHRhZ1N0eWxlOiAnbmV1dHJhbCcsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0Vuam95IHRoZSBib251cyB0b2RheVx1MjAxNG5vIGNoYW5nZSB0byBzYXZpbmdzIG9yIGRlYnQuJyxcbiAgICAgICAgICAgIGFwcGx5OiAoKSA9PiAnRW5qb3llZCBhIG1lbW9yYWJsZSBnZXRhd2F5ISBCYWNrIHRvIGJ1aWxkaW5nIHRoZSBjdXJ2ZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIE1lZGljYWwgLyBIb21lIHN1cnByaXNlIGJpbGxcbiAgICBjb25zdCBiaWxsID0gc3RhdGUuaGFzSGVhbHRoU2hpZWxkID8gMzUwIDogMTY1MDtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IGBtZWRpY2FsXyR7cX1gLFxuICAgICAgY2F0ZWdvcnk6ICdVbmV4cGVjdGVkIEV4cGVuc2UnLFxuICAgICAgdXJnZW50OiB0cnVlLFxuICAgICAgaWNvbkluZGV4OiAxLFxuICAgICAgdGl0bGU6ICdTdWRkZW4gRGVudGFsICYgQ2xpbmljIEJpbGwnLFxuICAgICAgZGVzY3JpcHRpb246IHN0YXRlLmhhc0hlYWx0aFNoaWVsZFxuICAgICAgICA/IGBBbiB1bmV4cGVjdGVkIGNsaW5pYyB2aXNpdCBoYXBwZW5lZCwgYnV0IHlvdXIgSGVhbHRoIFNoaWVsZCBjYXBwZWQgeW91ciBiaWxsIGF0IGp1c3QgJHtmb3JtYXRDdXJyZW5jeShiaWxsKX0hYFxuICAgICAgICA6IGBBbiB1bmV4cGVjdGVkIGRlbnRhbCAmIGNsaW5pYyBiaWxsIG9mICR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9IGp1c3QgYXJyaXZlZC4gSG93IHdpbGwgeW91IGNvdmVyIGl0P2AsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ21lZF9lZnVuZCcsXG4gICAgICAgICAgbGFiZWw6ICdQYXkgZnJvbSBFbWVyZ2VuY3kgRnVuZCcsXG4gICAgICAgICAgdGFnOiBgLSR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9YCxcbiAgICAgICAgICB0YWdTdHlsZTogJ2dvb2QnLFxuICAgICAgICAgIGRpc2FibGVkOiBzdGF0ZS5lbWVyZ2VuY3lGdW5kIDwgYmlsbCxcbiAgICAgICAgICBkaXNhYmxlZFJlYXNvbjogYE5lZWQgJHtmb3JtYXRDdXJyZW5jeShiaWxsKX0gaW4gRW1lcmdlbmN5IEZ1bmRgLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQXZvaWQgMjQuOTklIEFQUiBjcmVkaXQgY2FyZCBkZWJ0IGNvbXBsZXRlbHkuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuZW1lcmdlbmN5RnVuZCAtPSBiaWxsO1xuICAgICAgICAgICAgcmV0dXJuIGBQYWlkICR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9IGZyb20gRW1lcmdlbmN5IEZ1bmRcdTIwMTR6ZXJvIGRlYnQgYWRkZWQhYDtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtZWRfY2FyZCcsXG4gICAgICAgICAgbGFiZWw6ICdQdXQgb24gQ3JlZGl0IENhcmQnLFxuICAgICAgICAgIHRhZzogYCske2Zvcm1hdEN1cnJlbmN5KGJpbGwpfSBEZWJ0YCxcbiAgICAgICAgICB0YWdTdHlsZTogJ3dhcm4nLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQWRkcyB0byB5b3VyIGhpZ2gtQVBSIGNyZWRpdCBjYXJkIGJhbGFuY2UuJyxcbiAgICAgICAgICBhcHBseTogKHMpID0+IHtcbiAgICAgICAgICAgIHMuY3JlZGl0Q2FyZERlYnQgKz0gYmlsbDtcbiAgICAgICAgICAgIHMuZXZlckhhZENhcmREZWJ0ID0gdHJ1ZTtcbiAgICAgICAgICAgIHJldHVybiBgQ2hhcmdlZCAke2Zvcm1hdEN1cnJlbmN5KGJpbGwpfSB0byBjcmVkaXQgY2FyZFx1MjAxNHBheSBpdCBkb3duIHF1aWNrbHkgdG8gZG9kZ2UgQVBSIWA7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IHBpY2tJZHggPSBNYXRoLmZsb29yKG5leHRSYW5kKHN0YXRlKSAqIHBvb2wubGVuZ3RoKTtcbiAgcmV0dXJuIHBvb2xbcGlja0lkeF0oKTtcbn1cblxuZnVuY3Rpb24gbWFrZUNhckJyZWFrZG93bkV2ZW50KFxuICBzdGF0ZTogRmluYW5jZVN0YXRlLFxuICBpZDogc3RyaW5nLFxuICBiYXNlQ29zdDogbnVtYmVyLFxuICB0aXRsZTogc3RyaW5nXG4pOiBMaWZlRXZlbnRDYXJkIHtcbiAgY29uc3QgYmlsbCA9IHN0YXRlLmhhc0NvbXByZWhlbnNpdmVBdXRvID8gTWF0aC5yb3VuZChiYXNlQ29zdCAqIDAuMykgOiBiYXNlQ29zdDtcbiAgY29uc3QgY2hlYXBGaXggPSBNYXRoLnJvdW5kKGJpbGwgKiAwLjQ1KTtcblxuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIGNhdGVnb3J5OiAnQ2FyIEJyZWFrZG93biEnLFxuICAgIHVyZ2VudDogdHJ1ZSxcbiAgICBpY29uSW5kZXg6IDAsXG4gICAgdGl0bGUsXG4gICAgZGVzY3JpcHRpb246IHN0YXRlLmhhc0NvbXByZWhlbnNpdmVBdXRvXG4gICAgICA/IGBTdGVhbSBpcyBwb3VyaW5nIGZyb20gdW5kZXIgeW91ciBob29kISBZb3VyIENvbXByZWhlbnNpdmUgQXV0byBJbnN1cmFuY2UgY292ZXJzIDcwJSwgbGVhdmluZyBhICR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9IGRlZHVjdGlibGUuYFxuICAgICAgOiBgWW91ciBjYXIgYnJva2UgZG93biBvbiB0aGUgd2F5IHRvIHdvcmshIFRoZSBtZWNoYW5pYyBxdW90ZXMgJHtmb3JtYXRDdXJyZW5jeShiaWxsKX0gZm9yIGEgcmVsaWFibGUgcmVwYWlyLiBEcmFpbiB5b3VyIGVtZXJnZW5jeSBmdW5kIG9yIHB1dCBpdCBvbiB5b3VyICR7KHN0YXRlLmNyZWRpdENhcmRBUFIgKiAxMDApLnRvRml4ZWQoMSl9JSBBUFIgY3JlZGl0IGNhcmQ/YCxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2FyX2VmdW5kJyxcbiAgICAgICAgbGFiZWw6ICdQYXkgZnJvbSBFbWVyZ2VuY3kgRnVuZCcsXG4gICAgICAgIHRhZzogYC0ke2Zvcm1hdEN1cnJlbmN5KGJpbGwpfSBcdTAwQjcgMCUgQVBSYCxcbiAgICAgICAgdGFnU3R5bGU6ICdnb29kJyxcbiAgICAgICAgZGlzYWJsZWQ6IHN0YXRlLmVtZXJnZW5jeUZ1bmQgPCBiaWxsLFxuICAgICAgICBkaXNhYmxlZFJlYXNvbjogYE5lZWQgJHtmb3JtYXRDdXJyZW5jeShiaWxsKX0gaW4gRW1lcmdlbmN5IEZ1bmRgLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0V4YWN0bHkgd2hhdCBhbiBlbWVyZ2VuY3kgZnVuZCBpcyBmb3IhIFplcm8gaW50ZXJlc3QgYW5kIGNyZWRpdCBzY29yZSBzdGF5cyBzdHJvbmcuJyxcbiAgICAgICAgYXBwbHk6IChzKSA9PiB7XG4gICAgICAgICAgcy5lbWVyZ2VuY3lGdW5kIC09IGJpbGw7XG4gICAgICAgICAgcmV0dXJuIGBQYWlkICR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9IGNhciByZXBhaXIgZnJvbSBFbWVyZ2VuY3kgRnVuZFx1MjAxNG5vIGhpZ2gtQVBSIGRlYnQhYDtcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2FyX2NyZWRpdCcsXG4gICAgICAgIGxhYmVsOiBgUHV0IG9uIENyZWRpdCBDYXJkICgkeyhzdGF0ZS5jcmVkaXRDYXJkQVBSICogMTAwKS50b0ZpeGVkKDEpfSUgQVBSKWAsXG4gICAgICAgIHRhZzogYCske2Zvcm1hdEN1cnJlbmN5KGJpbGwpfSBEZWJ0YCxcbiAgICAgICAgdGFnU3R5bGU6ICd3YXJuJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdHZXRzIHlvdSBiYWNrIG9uIHRoZSByb2FkIGltbWVkaWF0ZWx5LCBidXQgY2FycnlpbmcgdGhpcyBiYWxhbmNlIGF0IGhpZ2ggQVBSIHNub3diYWxscyBmYXN0LicsXG4gICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgIHMuY3JlZGl0Q2FyZERlYnQgKz0gYmlsbDtcbiAgICAgICAgICBzLmV2ZXJIYWRDYXJkRGVidCA9IHRydWU7XG4gICAgICAgICAgcmV0dXJuIGBDaGFyZ2VkICR7Zm9ybWF0Q3VycmVuY3koYmlsbCl9IHJlcGFpciB0byBjcmVkaXQgY2FyZCEgUmFpc2UgcGF5b2ZmIG1vZGUgdG8gYXZvaWQgQVBSIHNub3diYWxsLmA7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Nhcl9wYXRjaCcsXG4gICAgICAgIGxhYmVsOiAnUGF0Y2ggSm9iIFJlcGFpcicsXG4gICAgICAgIHRhZzogYC0ke2Zvcm1hdEN1cnJlbmN5KGNoZWFwRml4KX0gXHUwMEI3IFJpc2t5YCxcbiAgICAgICAgdGFnU3R5bGU6ICduZXV0cmFsJyxcbiAgICAgICAgZGlzYWJsZWQ6IHN0YXRlLmVtZXJnZW5jeUZ1bmQgPCBjaGVhcEZpeCxcbiAgICAgICAgZGlzYWJsZWRSZWFzb246IGBOZWVkICR7Zm9ybWF0Q3VycmVuY3koY2hlYXBGaXgpfSBpbiBFbWVyZ2VuY3kgRnVuZGAsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQ2hlYXBlciB1cGZyb250IGZyb20gc2F2aW5ncywgYnV0IGluY3JlYXNlcyB0aGUgY2hhbmNlIG9mIGFub3RoZXIgYnJlYWtkb3duIGxhdGVyLicsXG4gICAgICAgIGFwcGx5OiAocykgPT4ge1xuICAgICAgICAgIHMuZW1lcmdlbmN5RnVuZCAtPSBjaGVhcEZpeDtcbiAgICAgICAgICBzLmNhclJlbGlhYmlsaXR5UGVuYWx0eSArPSAxO1xuICAgICAgICAgIHJldHVybiBgUGFpZCAke2Zvcm1hdEN1cnJlbmN5KGNoZWFwRml4KX0gZm9yIGEgcGF0Y2ggam9iXHUyMDE0Y2FyIG1pZ2h0IGFjdCB1cCBhZ2FpbiBzb29uLmA7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgRmluYW5jZVN0YXRlLCBTY3JlZW5TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgVE9UQUxfUVVBUlRFUlMsIGZvcm1hdEN1cnJlbmN5IH0gZnJvbSAnLi9maW5hbmNlJztcblxuZXhwb3J0IGludGVyZmFjZSBTcHJpdGVBc3NldHMge1xuICBiYWNrZHJvcDogSFRNTEltYWdlRWxlbWVudCB8IG51bGw7XG4gIHByb3RhZ29uaXN0OiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgYmFkZ2VzOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgZXZlbnRzOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgbG9hZGVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQ29uZmV0dGlQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xufVxuXG5mdW5jdGlvbiBsb2FkSW1hZ2Uoc3JjOiBzdHJpbmcpOiBQcm9taXNlPEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsPiB7XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiByZXNvbHZlKGltZyk7XG4gICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZXNvbHZlKG51bGwpO1xuICAgIGltZy5zcmMgPSBzcmM7XG4gIH0pO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEFsbEFzc2V0cygpOiBQcm9taXNlPFNwcml0ZUFzc2V0cz4ge1xuICBjb25zdCBbYmFja2Ryb3AsIHByb3RhZ29uaXN0LCBiYWRnZXMsIGV2ZW50c10gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgbG9hZEltYWdlKCdhc3NldHMvYmFja2dyb3VuZHMvZmludGVjaF9iYWNrZHJvcC5wbmcnKSxcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL3Byb3RhZ29uaXN0X3N0YWdlc180eDEucG5nJyksXG4gICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9taWxlc3RvbmVfYmFkZ2VzXzR4MS5wbmcnKSxcbiAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2V2ZW50X2ljb25zXzR4MS5wbmcnKSxcbiAgXSk7XG4gIHJldHVybiB7IGJhY2tkcm9wLCBwcm90YWdvbmlzdCwgYmFkZ2VzLCBldmVudHMsIGxvYWRlZDogdHJ1ZSB9O1xufVxuXG4vKiogRHJhdyBvbmUgb2YgdGhlIDQgc2hpbnkgZ29sZCBiYWRnZXMgKDAuLjMpIGludG8gYSBzcXVhcmUgaGVscGVyIGNhbnZhcyAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdCYWRnZUljb24oXG4gIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gIGFzc2V0czogU3ByaXRlQXNzZXRzLFxuICBiYWRnZUluZGV4OiBudW1iZXJcbik6IHZvaWQge1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKCFjdHgpIHJldHVybjtcbiAgY3R4LmNsZWFyUmVjdCgwLCAwLCBjYW52YXMud2lkdGgsIGNhbnZhcy5oZWlnaHQpO1xuICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbigzLCBiYWRnZUluZGV4KSk7XG4gIGlmIChhc3NldHMuYmFkZ2VzKSB7XG4gICAgLy8gRWFjaCBjZWxsIGlzIDUxMng1MTI7IGJhZGdlIGFydHdvcmsgc2l0cyBjb21mb3J0YWJseSBpbiB5OiAyMDAuLjUxMiwgeDogOTYuLjQxNlxuICAgIGNvbnN0IHN4ID0gaWR4ICogNTEyICsgOTI7XG4gICAgY29uc3Qgc3kgPSAxOTY7XG4gICAgY29uc3Qgc3cgPSAzMjg7XG4gICAgY29uc3Qgc2ggPSAzMTY7XG4gICAgY3R4LmRyYXdJbWFnZShhc3NldHMuYmFkZ2VzLCBzeCwgc3ksIHN3LCBzaCwgNCwgNCwgY2FudmFzLndpZHRoIC0gOCwgY2FudmFzLmhlaWdodCAtIDgpO1xuICB9IGVsc2Uge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0U4QTgzOCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY2FudmFzLndpZHRoIC8gMiwgY2FudmFzLmhlaWdodCAvIDIsIGNhbnZhcy53aWR0aCAqIDAuNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gIH1cbn1cblxuLyoqIERyYXcgb25lIG9mIHRoZSA0IGxpZmUtZXZlbnQgcHJvcCBpY29ucyAoMC4uMykgaW50byBhIHNxdWFyZSBoZWxwZXIgY2FudmFzICovXG5leHBvcnQgZnVuY3Rpb24gZHJhd0V2ZW50SWNvbihcbiAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgYXNzZXRzOiBTcHJpdGVBc3NldHMsXG4gIGljb25JbmRleDogbnVtYmVyXG4pOiB2b2lkIHtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gIGlmICghY3R4KSByZXR1cm47XG4gIGN0eC5jbGVhclJlY3QoMCwgMCwgY2FudmFzLndpZHRoLCBjYW52YXMuaGVpZ2h0KTtcbiAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMywgaWNvbkluZGV4KSk7XG4gIGlmIChhc3NldHMuZXZlbnRzKSB7XG4gICAgLy8gRWFjaCBjZWxsIGlzIDI1NngyNTY7IGljb25zIHNpdCBpbiB5OiA0OC4uMjU2XG4gICAgY29uc3Qgc3ggPSBpZHggKiAyNTYgKyA0O1xuICAgIGNvbnN0IHN5ID0gNDQ7XG4gICAgY29uc3Qgc3cgPSAyNDg7XG4gICAgY29uc3Qgc2ggPSAyMTI7XG4gICAgY3R4LmRyYXdJbWFnZShhc3NldHMuZXZlbnRzLCBzeCwgc3ksIHN3LCBzaCwgNiwgOCwgY2FudmFzLndpZHRoIC0gMTIsIGNhbnZhcy5oZWlnaHQgLSAxNik7XG4gIH1cbn1cblxuZXhwb3J0IGNsYXNzIENhbnZhc1ZpZXcge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYXNzZXRzOiBTcHJpdGVBc3NldHM7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBkaXNwbGF5Q3JlZGl0U2NvcmUgPSA2NTA7XG4gIHByaXZhdGUgaG92ZXJOb3JtWDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hhcnRSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH07XG4gIHByaXZhdGUgcGFydGljbGVzOiBDb25mZXR0aVBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBhc3NldHM6IFNwcml0ZUFzc2V0cykge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmFzc2V0cyA9IGFzc2V0cztcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgeCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICAgIGlmIChcbiAgICAgICAgeCA+PSB0aGlzLmNoYXJ0UmVjdC54ICYmXG4gICAgICAgIHggPD0gdGhpcy5jaGFydFJlY3QueCArIHRoaXMuY2hhcnRSZWN0LncgJiZcbiAgICAgICAgeSA+PSB0aGlzLmNoYXJ0UmVjdC55ICYmXG4gICAgICAgIHkgPD0gdGhpcy5jaGFydFJlY3QueSArIHRoaXMuY2hhcnRSZWN0LmhcbiAgICAgICkge1xuICAgICAgICB0aGlzLmhvdmVyTm9ybVggPSAoeCAtIHRoaXMuY2hhcnRSZWN0LngpIC8gTWF0aC5tYXgoMSwgdGhpcy5jaGFydFJlY3Qudyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhvdmVyTm9ybVggPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJOb3JtWCA9IG51bGw7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QXNzZXRzKGFzc2V0czogU3ByaXRlQXNzZXRzKTogdm9pZCB7XG4gICAgdGhpcy5hc3NldHMgPSBhc3NldHM7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25DZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuY2hhcnRSZWN0LncgPiAwID8gdGhpcy5jaGFydFJlY3QueCArIHRoaXMuY2hhcnRSZWN0LncgKiAwLjUgOiB0aGlzLndpZHRoICogMC4zNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuY2hhcnRSZWN0LmggPiAwID8gdGhpcy5jaGFydFJlY3QueSArIHRoaXMuY2hhcnRSZWN0LmggKiAwLjM1IDogdGhpcy5oZWlnaHQgKiAwLjQ7XG4gICAgY29uc3QgY29sb3JzID0gWycjRThBODM4JywgJyNGNUM0NTEnLCAnIzFBOEE2OCcsICcjMkJCNjczJywgJyNFMDZENTMnLCAnI0ZGRkZGRiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDQyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDkwLFxuICAgICAgICBzaXplOiA1ICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlciwgZmluYW5jZTogRmluYW5jZVN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcbiAgICAvLyBTbW9vdGggc3ByaW5nLWxpa2UgaW50ZXJwb2xhdGlvbiBmb3IgdGhlIENyZWRpdCBTY29yZSBEaWFsXG4gICAgdGhpcy5kaXNwbGF5Q3JlZGl0U2NvcmUgKz0gKGZpbmFuY2UuY3JlZGl0U2NvcmUgLSB0aGlzLmRpc3BsYXlDcmVkaXRTY29yZSkgKiBNYXRoLm1pbigxLCBkdCAqIDYuNSk7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IDMyMCAqIGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBkdDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNjcmVlbjogU2NyZWVuU3RhdGUsIGZpbmFuY2U6IEZpbmFuY2VTdGF0ZSwgc3BhY2VyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gMS4gV2FybSBJbGx1c3RyYXRlZCBGaW50ZWNoIEJhY2tkcm9wXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4KTtcblxuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZHJhd1RpdGxlUHJldmlld0N1cnZlKGN0eCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gTWVhc3VyZSB0aGUgc2FmZSBjYW52YXMtc3BhY2VyIHJlZ2lvbiBzbyB3ZSBuZXZlciBvdmVybGFwIEhVRCBvciBDb250cm9sIFBhbmVsXG4gICAgY29uc3QgcmVjdCA9IHNwYWNlckVsXG4gICAgICA/IHNwYWNlckVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpXG4gICAgICA6IG5ldyBET01SZWN0KDE2LCA3MiwgdGhpcy53aWR0aCAtIDM2MCwgdGhpcy5oZWlnaHQgLSA5Nik7XG5cbiAgICBjb25zdCBwYWQgPSA0O1xuICAgIGNvbnN0IGFyZWFYID0gTWF0aC5tYXgoOCwgcmVjdC5sZWZ0ICsgcGFkKTtcbiAgICBjb25zdCBhcmVhWSA9IE1hdGgubWF4KDY0LCByZWN0LnRvcCArIHBhZCk7XG4gICAgY29uc3QgYXJlYVcgPSBNYXRoLm1heCgyNDAsIHJlY3Qud2lkdGggLSBwYWQgKiAyKTtcbiAgICBjb25zdCBhcmVhSCA9IE1hdGgubWF4KDE5MCwgcmVjdC5oZWlnaHQgLSBwYWQgKiAyIC0gMzQpOyAvLyBsZWF2ZSByb29tIGZvciBib3R0b20gYmFkZ2Ugc3RyaXBcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBhcmVhSCA8IDMyMCB8fCBhcmVhVyA8IDQyMDtcbiAgICBjb25zdCB0b3BSb3dIID0gY29tcGFjdCA/IE1hdGgubWluKDEwOCwgYXJlYUggKiAwLjM2KSA6IE1hdGgubWluKDE1NiwgYXJlYUggKiAwLjMxKTtcbiAgICBjb25zdCBnYXAgPSBjb21wYWN0ID8gOCA6IDEyO1xuXG4gICAgLy8gVG9wIHJvdzogUHJvdGFnb25pc3QgTGlmZS1TdGFnZSBDYXJkIChsZWZ0KSArIENyZWRpdCBTY29yZSBEaWFsIChyaWdodClcbiAgICBjb25zdCBkaWFsVyA9IGNvbXBhY3QgPyBNYXRoLm1pbigxNzYsIGFyZWFXICogMC40NSkgOiBNYXRoLm1pbigyNTUsIGFyZWFXICogMC4zOCk7XG4gICAgY29uc3QgY2hhclcgPSBNYXRoLm1heCgxMjAsIGFyZWFXIC0gZGlhbFcgLSBnYXApO1xuXG4gICAgdGhpcy5kcmF3Q2hhcmFjdGVyQ2FyZChjdHgsIGFyZWFYLCBhcmVhWSwgY2hhclcsIHRvcFJvd0gsIGZpbmFuY2UsIGNvbXBhY3QpO1xuICAgIHRoaXMuZHJhd0NyZWRpdFNjb3JlRGlhbChjdHgsIGFyZWFYICsgY2hhclcgKyBnYXAsIGFyZWFZLCBkaWFsVywgdG9wUm93SCwgZmluYW5jZSwgY29tcGFjdCk7XG5cbiAgICAvLyBCb3R0b20gbWFpbiBhcmVhOiBMaXZlIENvbXBvdW5kIE5ldC1Xb3J0aCAmIERlYnQgVHJhamVjdG9yeSBDaGFydFxuICAgIGNvbnN0IGNoYXJ0WSA9IGFyZWFZICsgdG9wUm93SCArIGdhcDtcbiAgICBjb25zdCBjaGFydEggPSBNYXRoLm1heCgxMTAsIGFyZWFIIC0gdG9wUm93SCAtIGdhcCk7XG4gICAgdGhpcy5jaGFydFJlY3QgPSB7IHg6IGFyZWFYLCB5OiBjaGFydFksIHc6IGFyZWFXLCBoOiBjaGFydEggfTtcbiAgICB0aGlzLmRyYXdUcmFqZWN0b3J5Q2hhcnQoY3R4LCBhcmVhWCwgY2hhcnRZLCBhcmVhVywgY2hhcnRILCBmaW5hbmNlLCBjb21wYWN0KTtcblxuICAgIC8vIDMuIENvbmZldHRpIGNlbGVicmF0aW9uIHBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGQUY2RjAnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5hc3NldHMuYmFja2Ryb3ApIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLmJhY2tkcm9wO1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gaW1nLndpZHRoLCB0aGlzLmhlaWdodCAvIGltZy5oZWlnaHQpO1xuICAgICAgY29uc3QgZHcgPSBpbWcud2lkdGggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaW1nLmhlaWdodCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodGhpcy53aWR0aCAtIGR3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKHRoaXMuaGVpZ2h0IC0gZGgpICogMC41O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODg7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgc3VubGl0IHdhcm10aCBzaGltbWVyXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgY29uc3Qgc2hpZnQgPSAwLjAzICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDAuNyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyNDUsIDIyNCwgJHswLjE0ICsgc2hpZnR9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MCwgMjQ2LCAyNDAsIDAuMDYpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpdGxlUHJldmlld0N1cnZlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgLy8gQW5pbWF0ZWQgZ2xvd2luZyBleHBvbmVudGlhbCBjdXJ2ZSBpbiB0aGUgYmFja2dyb3VuZCBiZWhpbmQgdGhlIHRpdGxlIGNhcmRcbiAgICBjb25zdCBwYWRYID0gdGhpcy53aWR0aCAqIDAuMDg7XG4gICAgY29uc3QgYmFzZVkgPSB0aGlzLmhlaWdodCAqIDAuODI7XG4gICAgY29uc3Qgc3BhblggPSB0aGlzLndpZHRoICogMC44NDtcbiAgICBjb25zdCBzcGFuWSA9IHRoaXMuaGVpZ2h0ICogMC41MjtcbiAgICBjb25zdCBzdGVwcyA9IDYwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBBcmVhIGZpbGwgdW5kZXIgY29tcG91bmQgY3VydmVcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRYLCBiYXNlWSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSBwYWRYICsgdSAqIHNwYW5YO1xuICAgICAgY29uc3QgY3VydmVWYWwgPSAoTWF0aC5wb3coMS4wOCwgdSAqIDI3KSAtIDEpIC8gKE1hdGgucG93KDEuMDgsIDI3KSAtIDEpO1xuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAxLjQgKyB1ICogNSkgKiA0O1xuICAgICAgY29uc3QgeSA9IGJhc2VZIC0gY3VydmVWYWwgKiBzcGFuWSArIHdhdmU7XG4gICAgICBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHgubGluZVRvKHBhZFggKyBzcGFuWCwgYmFzZVkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjb25zdCBmaWxsID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIGJhc2VZIC0gc3BhblksIDAsIGJhc2VZKTtcbiAgICBmaWxsLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNiwgMTM4LCAxMDQsIDAuMjIpJyk7XG4gICAgZmlsbC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjYsIDEzOCwgMTA0LCAwLjAxKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBHbG93aW5nIGVtZXJhbGQgbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeCA9IHBhZFggKyB1ICogc3Bhblg7XG4gICAgICBjb25zdCBjdXJ2ZVZhbCA9IChNYXRoLnBvdygxLjA4LCB1ICogMjcpIC0gMSkgLyAoTWF0aC5wb3coMS4wOCwgMjcpIC0gMSk7XG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDEuNCArIHUgKiA1KSAqIDQ7XG4gICAgICBjb25zdCB5ID0gYmFzZVkgLSBjdXJ2ZVZhbCAqIHNwYW5ZICsgd2F2ZTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFBOEE2OCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTW92aW5nIGdvbGRlbiBkb3QgcmlkaW5nIHRoZSBjb21wb3VuZCBjdXJ2ZVxuICAgIGNvbnN0IHREb3QgPSAodGhpcy5hbmltVGltZSAqIDAuMTQpICUgMTtcbiAgICBjb25zdCBkb3RYID0gcGFkWCArIHREb3QgKiBzcGFuWDtcbiAgICBjb25zdCBkb3RWYWwgPSAoTWF0aC5wb3coMS4wOCwgdERvdCAqIDI3KSAtIDEpIC8gKE1hdGgucG93KDEuMDgsIDI3KSAtIDEpO1xuICAgIGNvbnN0IGRvdFkgPSBiYXNlWSAtIGRvdFZhbCAqIHNwYW5ZO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGRvdFgsIGRvdFksIDksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGNUM0NTEnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxQThBNjgnO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Um91bmRDYXJkKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByYWRpdXMgPSAxNlxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDQ1LCAzOCwgMjgsIDAuMDkpJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gNTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTIsIDI0NywgMC45NCknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIHcsIGgsIHJhZGl1cyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAndHJhbnNwYXJlbnQnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE4MiwgMTY0LCAxNDAsIDAuMzYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NoYXJhY3RlckNhcmQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGZpbmFuY2U6IEZpbmFuY2VTdGF0ZSxcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHRoaXMuZHJhd1JvdW5kQ2FyZChjdHgsIHgsIHksIHcsIGgsIDE2KTtcblxuICAgIC8vIERldGVybWluZSBsaWZlIHN0YWdlIDAuLjMgZnJvbSBBZ2UgMTguLjQ1XG4gICAgbGV0IHN0YWdlID0gMDtcbiAgICBsZXQgc3RhZ2VMYWJlbCA9ICdTdGFydGluZyBPdXQnO1xuICAgIGlmIChmaW5hbmNlLmFnZSA+PSA0Mikge1xuICAgICAgc3RhZ2UgPSAzO1xuICAgICAgc3RhZ2VMYWJlbCA9ICdGaW5hbmNpYWwgRnJlZWRvbSc7XG4gICAgfSBlbHNlIGlmIChmaW5hbmNlLmFnZSA+PSAzMykge1xuICAgICAgc3RhZ2UgPSAyO1xuICAgICAgc3RhZ2VMYWJlbCA9ICdQcmltZSBFYXJuZXInO1xuICAgIH0gZWxzZSBpZiAoZmluYW5jZS5hZ2UgPj0gMjQpIHtcbiAgICAgIHN0YWdlID0gMTtcbiAgICAgIHN0YWdlTGFiZWwgPSAnRWFybHkgQ2FyZWVyJztcbiAgICB9XG5cbiAgICBjb25zdCBhdmF0YXJTaXplID0gTWF0aC5taW4oaCAtIDE4LCBjb21wYWN0ID8gNzQgOiAxMTQpO1xuICAgIGNvbnN0IGF4ID0geCArIDEyO1xuICAgIGNvbnN0IGF5ID0geSArIChoIC0gYXZhdGFyU2l6ZSkgKiAwLjU7XG5cbiAgICAvLyBDaXJjdWxhciB3YXJtIGZyYW1lIGZvciBwcm90YWdvbmlzdCBwb3J0cmFpdFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYXggKyBhdmF0YXJTaXplIC8gMiwgYXkgKyBhdmF0YXJTaXplIC8gMiwgYXZhdGFyU2l6ZSAvIDIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGM0VBRDknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIGlmICh0aGlzLmFzc2V0cy5wcm90YWdvbmlzdCkge1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIuNCkgKiAxLjg7XG4gICAgICAvLyBDcm9wIHdhaXN0LXVwIHBvcnRyYWl0IGNsZWFubHkgZnJvbSA1MTJ4NTEyIGNlbGxcbiAgICAgIGNvbnN0IHN4ID0gc3RhZ2UgKiA1MTIgKyAxMDQ7XG4gICAgICBjb25zdCBzeSA9IDIxMjtcbiAgICAgIGNvbnN0IHN3ID0gMzA0O1xuICAgICAgY29uc3Qgc2ggPSAzMDA7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYXNzZXRzLnByb3RhZ29uaXN0LCBzeCwgc3ksIHN3LCBzaCwgYXgsIGF5ICsgYm9iLCBhdmF0YXJTaXplLCBhdmF0YXJTaXplKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN1YnRsZSBnb2xkIHJpbmcgYXJvdW5kIHBvcnRyYWl0XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhheCArIGF2YXRhclNpemUgLyAyLCBheSArIGF2YXRhclNpemUgLyAyLCBhdmF0YXJTaXplIC8gMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIxNywgMTQ4LCAzNCwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBUZXh0IGNvbHVtbiBiZXNpZGUgcG9ydHJhaXRcbiAgICBjb25zdCB0eCA9IGF4ICsgYXZhdGFyU2l6ZSArIDE0O1xuICAgIGNvbnN0IG1heFR3ID0gTWF0aC5tYXgoNjAsIHcgLSAodHggLSB4KSAtIDEyKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUE4QTY4JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxMn1weCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxUZXh0KGBTVEFHRSAke3N0YWdlICsgMX0gXHUwMEI3ICR7c3RhZ2VMYWJlbC50b1VwcGVyQ2FzZSgpfWAsIHR4LCB5ICsgKGNvbXBhY3QgPyAyNCA6IDMwKSwgbWF4VHcpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUYyQTM3JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTYgOiAyMH1weCBTcGFjZU1vbm8sIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGBBZ2UgJHtmaW5hbmNlLmFnZS50b0ZpeGVkKDEpfWAsIHR4LCB5ICsgKGNvbXBhY3QgPyA0NSA6IDU2KSwgbWF4VHcpO1xuXG4gICAgLy8gQ29tcG91bmQgaW50ZXJlc3QgZWFybmVkIGNhbGxvdXRcbiAgICBjdHguZmlsbFN0eWxlID0gJyM1QTY1NzInO1xuICAgIGN0eC5mb250ID0gYCR7Y29tcGFjdCA/IDExIDogMTIuNX1weCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxUZXh0KCdDb21wb3VuZCBJbnRlcmVzdCBFYXJuZWQ6JywgdHgsIHkgKyAoY29tcGFjdCA/IDY0IDogODApLCBtYXhUdyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gZmluYW5jZS5jb21wb3VuZEVhcm5lZCA+PSAwID8gJyMxQThBNjgnIDogJyNENDRENDQnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxNSA6IDE5fXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgKyR7Zm9ybWF0Q3VycmVuY3koTWF0aC5tYXgoMCwgZmluYW5jZS5jb21wb3VuZEVhcm5lZCkpfWAsXG4gICAgICB0eCxcbiAgICAgIHkgKyAoY29tcGFjdCA/IDgzIDogMTAzKSxcbiAgICAgIG1heFR3XG4gICAgKTtcblxuICAgIC8vIExpdmUgZXhhY3QgZm9ybXVsYSBwaWxsIGlmIHNwYWNlIGFsbG93c1xuICAgIGlmICghY29tcGFjdCAmJiBoID49IDEzMikge1xuICAgICAgY29uc3QgcGlsbFkgPSB5ICsgaCAtIDMwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGN0U2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QodHgsIHBpbGxZLCBNYXRoLm1pbigyMDUsIG1heFR3KSwgMjEsIDcpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzlFNjUwRCc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFRleHQoJ0EgPSBQKDEgKyByL24pXihudCkgXHUwMEI3IG49MTInLCB0eCArIDgsIHBpbGxZICsgMTQsIG1heFR3IC0gMTIpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3JlZGl0U2NvcmVEaWFsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBmaW5hbmNlOiBGaW5hbmNlU3RhdGUsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLmRyYXdSb3VuZENhcmQoY3R4LCB4LCB5LCB3LCBoLCAxNik7XG5cbiAgICBjb25zdCBjeCA9IHggKyB3ICogMC41O1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWluKHcgKiAwLjM1LCBoICogKGNvbXBhY3QgPyAwLjQxIDogMC40NSkpO1xuICAgIGNvbnN0IGN5ID0geSArIGggKiAoY29tcGFjdCA/IDAuNjEgOiAwLjY1KTtcbiAgICBjb25zdCB0aGlja25lc3MgPSBjb21wYWN0ID8gOSA6IDEzO1xuXG4gICAgLy8gVGl0bGVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzVBNjU3Mic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwLjUgOiAxMn1weCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnQ1JFRElUIFNDT1JFIERJQUwnLCBjeCwgeSArIChjb21wYWN0ID8gMTggOiAyMykpO1xuXG4gICAgLy8gNSBGSUNPIGNvbG9yIHpvbmVzIGFjcm9zcyBzZW1pY2lyY2xlIChQSSAtPiAyKlBJKVxuICAgIGNvbnN0IHpvbmVzOiBbbnVtYmVyLCBudW1iZXIsIHN0cmluZ11bXSA9IFtcbiAgICAgIFszMDAsIDU4MCwgJyNENDRENDQnXSwgLy8gUG9vclxuICAgICAgWzU4MCwgNjcwLCAnI0U2OEEzRSddLCAvLyBGYWlyXG4gICAgICBbNjcwLCA3NDAsICcjRThCOTM4J10sIC8vIEdvb2RcbiAgICAgIFs3NDAsIDgwMCwgJyM1OUI1NkYnXSwgLy8gVmVyeSBHb29kXG4gICAgICBbODAwLCA4NTAsICcjMUE4QTY4J10sIC8vIEV4Y2VwdGlvbmFsXG4gICAgXTtcblxuICAgIGNvbnN0IHNjb3JlVG9BbmdsZSA9IChzOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgzMDAsIE1hdGgubWluKDg1MCwgcykpO1xuICAgICAgcmV0dXJuIE1hdGguUEkgKyAoKGNsYW1wZWQgLSAzMDApIC8gNTUwKSAqIE1hdGguUEk7XG4gICAgfTtcblxuICAgIGN0eC5saW5lQ2FwID0gJ2J1dHQnO1xuICAgIGN0eC5saW5lV2lkdGggPSB0aGlja25lc3M7XG4gICAgZm9yIChjb25zdCBbbG8sIGhpLCBjb2xdIG9mIHpvbmVzKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzLCBzY29yZVRvQW5nbGUobG8pICsgMC4wMTUsIHNjb3JlVG9BbmdsZShoaSkgLSAwLjAxNSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2w7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZWQgbmVlZGxlXG4gICAgY29uc3QgYW5nbGUgPSBzY29yZVRvQW5nbGUodGhpcy5kaXNwbGF5Q3JlZGl0U2NvcmUpO1xuICAgIGNvbnN0IG54ID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiAocmFkaXVzIC0gdGhpY2tuZXNzICogMC4xKTtcbiAgICBjb25zdCBueSA9IGN5ICsgTWF0aC5zaW4oYW5nbGUpICogKHJhZGl1cyAtIHRoaWNrbmVzcyAqIDAuMSk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICAgIGN0eC5saW5lVG8obngsIG55KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFGMkEzNyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFGMkEzNyc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE51bWVyaWMgU2NvcmVcbiAgICBjb25zdCBzY29yZSA9IE1hdGgucm91bmQodGhpcy5kaXNwbGF5Q3JlZGl0U2NvcmUpO1xuICAgIGxldCB0aWVyID0gJ0dvb2QnO1xuICAgIGxldCB0aWVyQ29sb3IgPSAnI0I0NzUwRSc7XG4gICAgaWYgKHNjb3JlID49IDgwMCkge1xuICAgICAgdGllciA9ICdFeGNlcHRpb25hbCc7XG4gICAgICB0aWVyQ29sb3IgPSAnIzFBOEE2OCc7XG4gICAgfSBlbHNlIGlmIChzY29yZSA+PSA3NDApIHtcbiAgICAgIHRpZXIgPSAnVmVyeSBHb29kJztcbiAgICAgIHRpZXJDb2xvciA9ICcjMkU5MTU4JztcbiAgICB9IGVsc2UgaWYgKHNjb3JlIDwgNTgwKSB7XG4gICAgICB0aWVyID0gJ1Bvb3InO1xuICAgICAgdGllckNvbG9yID0gJyNENDRENDQnO1xuICAgIH0gZWxzZSBpZiAoc2NvcmUgPCA2NzApIHtcbiAgICAgIHRpZXIgPSAnRmFpcic7XG4gICAgICB0aWVyQ29sb3IgPSAnI0M5NkQyNCc7XG4gICAgfVxuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUYyQTM3JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTggOiAyM31weCBTcGFjZU1vbm8sIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGAke3Njb3JlfWAsIGN4LCBjeSArIChjb21wYWN0ID8gMjIgOiAyOCkpO1xuXG4gICAgLy8gVXRpbGl6YXRpb24gc3VidGl0bGVcbiAgICBjb25zdCB1dGlsUGN0ID0gZmluYW5jZS5jcmVkaXRMaW1pdCA+IDAgPyBNYXRoLnJvdW5kKChmaW5hbmNlLmNyZWRpdENhcmREZWJ0IC8gZmluYW5jZS5jcmVkaXRMaW1pdCkgKiAxMDApIDogMDtcbiAgICBjdHguZmlsbFN0eWxlID0gdXRpbFBjdCA+IDMwID8gJyNENDRENDQnIDogdGllckNvbG9yO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExLjV9cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dChgJHt0aWVyfSBcdTAwQjcgJHt1dGlsUGN0fSUgVXRpbGAsIGN4LCB5ICsgaCAtIChjb21wYWN0ID8gNiA6IDEwKSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RyYWplY3RvcnlDaGFydChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZmluYW5jZTogRmluYW5jZVN0YXRlLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5kcmF3Um91bmRDYXJkKGN0eCwgeCwgeSwgdywgaCwgMTYpO1xuXG4gICAgY29uc3QgcGFkTCA9IGNvbXBhY3QgPyA1MiA6IDY2O1xuICAgIGNvbnN0IHBhZFIgPSAxODtcbiAgICBjb25zdCBwYWRUID0gY29tcGFjdCA/IDMyIDogMzg7XG4gICAgY29uc3QgcGFkQiA9IGNvbXBhY3QgPyAyNCA6IDMwO1xuICAgIGNvbnN0IHBsb3RYID0geCArIHBhZEw7XG4gICAgY29uc3QgcGxvdFkgPSB5ICsgcGFkVDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDgwLCB3IC0gcGFkTCAtIHBhZFIpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoNjAsIGggLSBwYWRUIC0gcGFkQik7XG5cbiAgICAvLyBIZWFkZXIgJiBMZWdlbmRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFGMkEzNyc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEyLjUgOiAxNC41fXB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFRleHQoJ1dlYWx0aCBUcmFqZWN0b3J5IChBZ2UgMTggXHUyMTkyIDQ1KScsIHggKyAxNCwgeSArIChjb21wYWN0ID8gMjAgOiAyNCkpO1xuXG4gICAgLy8gTGVnZW5kIHBpbGxzIG9uIHJpZ2h0XG4gICAgY29uc3QgbGVnZW5kSXRlbXMgPSBbXG4gICAgICB7IGxhYmVsOiAnTmV0IFdvcnRoJywgY29sb3I6ICcjMUE4QTY4JyB9LFxuICAgICAgeyBsYWJlbDogJ0Fzc2V0cycsIGNvbG9yOiAnI0Q5OTQyMicgfSxcbiAgICAgIHsgbGFiZWw6ICdEZWJ0JywgY29sb3I6ICcjRDQ0RDQ0JyB9LFxuICAgIF07XG4gICAgbGV0IGx4ID0geCArIHcgLSAxNDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAuNSA6IDExLjV9cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGZvciAobGV0IGkgPSBsZWdlbmRJdGVtcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgaXRlbSA9IGxlZ2VuZEl0ZW1zW2ldO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjM0U0QTU5JztcbiAgICAgIGN0eC5maWxsVGV4dChpdGVtLmxhYmVsLCBseCwgeSArIChjb21wYWN0ID8gMjAgOiAyNCkpO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoaXRlbS5sYWJlbCkud2lkdGg7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXRlbS5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobHggLSB0dyAtIDcsIHkgKyAoY29tcGFjdCA/IDE2IDogMjApLCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgbHggLT0gdHcgKyAyMjtcbiAgICB9XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcblxuICAgIC8vIERldGVybWluZSBZIGJvdW5kcyBkeW5hbWljYWxseSBmcm9tIGhpc3RvcnlcbiAgICBjb25zdCBoaXN0ID0gZmluYW5jZS5oaXN0b3J5O1xuICAgIGxldCBtaW5WYWwgPSAwO1xuICAgIGxldCBtYXhWYWwgPSAyNTAwMDtcbiAgICBmb3IgKGNvbnN0IHB0IG9mIGhpc3QpIHtcbiAgICAgIGlmIChwdC5uZXRXb3J0aCA8IG1pblZhbCkgbWluVmFsID0gcHQubmV0V29ydGg7XG4gICAgICBpZiAocHQudG90YWxBc3NldHMgPiBtYXhWYWwpIG1heFZhbCA9IHB0LnRvdGFsQXNzZXRzO1xuICAgICAgaWYgKHB0LnRvdGFsRGVidCA+IG1heFZhbCkgbWF4VmFsID0gcHQudG90YWxEZWJ0O1xuICAgIH1cbiAgICAvLyBBZGQgbmljZSBoZWFkcm9vbVxuICAgIG1heFZhbCA9IE1hdGguY2VpbCgobWF4VmFsICogMS4xNSkgLyA1MDAwKSAqIDUwMDA7XG4gICAgaWYgKG1pblZhbCA8IDApIG1pblZhbCA9IE1hdGguZmxvb3IoKG1pblZhbCAqIDEuMTUpIC8gMjUwMCkgKiAyNTAwO1xuICAgIGNvbnN0IHZhbFNwYW4gPSBNYXRoLm1heCgxMDAwLCBtYXhWYWwgLSBtaW5WYWwpO1xuXG4gICAgY29uc3QgbWFwWCA9IChxdWFydGVyOiBudW1iZXIpID0+IHBsb3RYICsgKHF1YXJ0ZXIgLyBUT1RBTF9RVUFSVEVSUykgKiBwbG90VztcbiAgICBjb25zdCBtYXBZID0gKHZhbDogbnVtYmVyKSA9PiBwbG90WSArIHBsb3RIIC0gKCh2YWwgLSBtaW5WYWwpIC8gdmFsU3BhbikgKiBwbG90SDtcblxuICAgIC8vIEhvcml6b250YWwgR3JpZGxpbmVzICYgWS1heGlzIGxhYmVsc1xuICAgIGNvbnN0IGdyaWRTdGVwcyA9IDQ7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwIDogMTF9cHggU3BhY2VNb25vLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGdyaWRTdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB2ID0gbWluVmFsICsgKHZhbFNwYW4gKiBpKSAvIGdyaWRTdGVwcztcbiAgICAgIGNvbnN0IGd5ID0gbWFwWSh2KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IE1hdGguYWJzKHYpIDwgMSA/ICdyZ2JhKDMxLCA0MiwgNTUsIDAuMjUpJyA6ICdyZ2JhKDE4MiwgMTY0LCAxNDAsIDAuMjQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLmFicyh2KSA8IDEgPyAxLjIgOiAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwbG90WCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyhwbG90WCArIHBsb3RXLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzZCNzI4MCc7XG4gICAgICBjdHguZmlsbFRleHQoZm9ybWF0Q3VycmVuY3kodiksIHBsb3RYIC0gNywgZ3kgKyA0KTtcbiAgICB9XG5cbiAgICAvLyBYLWF4aXMgQWdlIHRpY2tzICgxOCwgMjUsIDMwLCAzNSwgNDAsIDQ1KVxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjb25zdCBhZ2VUaWNrcyA9IFsxOCwgMjUsIDMwLCAzNSwgNDAsIDQ1XTtcbiAgICBmb3IgKGNvbnN0IGFnZVRpY2sgb2YgYWdlVGlja3MpIHtcbiAgICAgIGNvbnN0IHFUaWNrID0gKGFnZVRpY2sgLSAxOCkgKiA0O1xuICAgICAgY29uc3QgZ3ggPSBtYXBYKHFUaWNrKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzZCNzI4MCc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7YWdlVGlja31gLCBneCwgcGxvdFkgKyBwbG90SCArIChjb21wYWN0ID8gMTUgOiAxOCkpO1xuICAgIH1cblxuICAgIGlmIChoaXN0Lmxlbmd0aCA+IDApIHtcbiAgICAgIC8vIDEuIERlYnQgQ3VydmUgKENvcmFsLVJlZCBmaWxsICsgc3Ryb2tlIHNvIEFQUiBzbm93YmFsbCBpcyBzdXBlciB2aXNpYmxlISlcbiAgICAgIGNvbnN0IGhhc0FueURlYnQgPSBoaXN0LnNvbWUoKHApID0+IHAudG90YWxEZWJ0ID4gMCk7XG4gICAgICBpZiAoaGFzQW55RGVidCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8obWFwWChoaXN0WzBdLnF1YXJ0ZXIpLCBtYXBZKDApKTtcbiAgICAgICAgZm9yIChjb25zdCBwdCBvZiBoaXN0KSB7XG4gICAgICAgICAgY3R4LmxpbmVUbyhtYXBYKHB0LnF1YXJ0ZXIpLCBtYXBZKHB0LnRvdGFsRGVidCkpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5saW5lVG8obWFwWChoaXN0W2hpc3QubGVuZ3RoIC0gMV0ucXVhcnRlciksIG1hcFkoMCkpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMTIsIDc3LCA2OCwgMC4xNCknO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgaGlzdC5mb3JFYWNoKChwdCwgaWR4KSA9PiB7XG4gICAgICAgICAgY29uc3QgcHggPSBtYXBYKHB0LnF1YXJ0ZXIpO1xuICAgICAgICAgIGNvbnN0IHB5ID0gbWFwWShwdC50b3RhbERlYnQpO1xuICAgICAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRDQ0RDQ0JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyAyLiBUb3RhbCBBc3NldHMgQ3VydmUgKEdvbGQgZGFzaGVkIGxpbmUpXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBoaXN0LmZvckVhY2goKHB0LCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgcHggPSBtYXBYKHB0LnF1YXJ0ZXIpO1xuICAgICAgICBjb25zdCBweSA9IG1hcFkocHQudG90YWxBc3NldHMpO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0Q5OTQyMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIC8vIDMuIE5ldCBXb3J0aCBBcmVhIEZpbGwgKyBNYWluIEVtZXJhbGQgQ3VydmVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obWFwWChoaXN0WzBdLnF1YXJ0ZXIpLCBtYXBZKE1hdGgubWF4KDAsIG1pblZhbCkpKTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2YgaGlzdCkge1xuICAgICAgICBjdHgubGluZVRvKG1hcFgocHQucXVhcnRlciksIG1hcFkocHQubmV0V29ydGgpKTtcbiAgICAgIH1cbiAgICAgIGN0eC5saW5lVG8obWFwWChoaXN0W2hpc3QubGVuZ3RoIC0gMV0ucXVhcnRlciksIG1hcFkoTWF0aC5tYXgoMCwgbWluVmFsKSkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY29uc3QgbndHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBsb3RZLCAwLCBwbG90WSArIHBsb3RIKTtcbiAgICAgIG53R3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjYsIDEzOCwgMTA0LCAwLjI4KScpO1xuICAgICAgbndHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNiwgMTM4LCAxMDQsIDAuMDIpJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbndHcmFkO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgaGlzdC5mb3JFYWNoKChwdCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHB4ID0gbWFwWChwdC5xdWFydGVyKTtcbiAgICAgICAgY29uc3QgcHkgPSBtYXBZKHB0Lm5ldFdvcnRoKTtcbiAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxQThBNjgnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuMjtcbiAgICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIE1pbGVzdG9uZSBnb2xkIGRvdHMgYWxvbmcgdGhlIGN1cnZlXG4gICAgICBmb3IgKGNvbnN0IHB0IG9mIGhpc3QpIHtcbiAgICAgICAgaWYgKHB0Lm1pbGVzdG9uZUJhZGdlSW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgIGNvbnN0IG14ID0gbWFwWChwdC5xdWFydGVyKTtcbiAgICAgICAgICBjb25zdCBteSA9IG1hcFkocHQubmV0V29ydGgpO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHguYXJjKG14LCBteSwgNS41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjVDNDUxJztcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjOUU2NTBEJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBMaXZlIHB1bHNpbmcgaGVhZCBkb3QgYXQgbGF0ZXN0IHF1YXJ0ZXJcbiAgICAgIGNvbnN0IGxhc3QgPSBoaXN0W2hpc3QubGVuZ3RoIC0gMV07XG4gICAgICBjb25zdCBseEhlYWQgPSBtYXBYKGxhc3QucXVhcnRlcik7XG4gICAgICBjb25zdCBseUhlYWQgPSBtYXBZKGxhc3QubmV0V29ydGgpO1xuICAgICAgY29uc3QgcHVsc2UgPSA1ICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDQpICogMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobHhIZWFkLCBseUhlYWQsIHB1bHNlICsgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI2LCAxMzgsIDEwNCwgMC4yMiknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobHhIZWFkLCBseUhlYWQsIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFBOEE2OCc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEludGVyYWN0aXZlIGhvdmVyIHRvb2x0aXBcbiAgICAgIGlmICh0aGlzLmhvdmVyTm9ybVggIT09IG51bGwgJiYgaGlzdC5sZW5ndGggPiAxKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFEgPSBNYXRoLnJvdW5kKHRoaXMuaG92ZXJOb3JtWCAqIFRPVEFMX1FVQVJURVJTKTtcbiAgICAgICAgbGV0IGNsb3Nlc3QgPSBoaXN0WzBdO1xuICAgICAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgICAgICAgZm9yIChjb25zdCBwdCBvZiBoaXN0KSB7XG4gICAgICAgICAgY29uc3QgZCA9IE1hdGguYWJzKHB0LnF1YXJ0ZXIgLSB0YXJnZXRRKTtcbiAgICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgICBjbG9zZXN0ID0gcHQ7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGh4ID0gbWFwWChjbG9zZXN0LnF1YXJ0ZXIpO1xuICAgICAgICBjb25zdCBoeSA9IG1hcFkoY2xvc2VzdC5uZXRXb3J0aCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzEsIDQyLCA1NSwgMC4zMiknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGh4LCBwbG90WSk7XG4gICAgICAgIGN0eC5saW5lVG8oaHgsIHBsb3RZICsgcGxvdEgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY29uc3QgYm94VyA9IDE1MjtcbiAgICAgICAgY29uc3QgYm94SCA9IDY2O1xuICAgICAgICBjb25zdCBieCA9IGh4ICsgMTIgKyBib3hXID4gcGxvdFggKyBwbG90VyA/IGh4IC0gYm94VyAtIDEyIDogaHggKyAxMjtcbiAgICAgICAgY29uc3QgYnkgPSBNYXRoLm1heChwbG90WSArIDQsIE1hdGgubWluKHBsb3RZICsgcGxvdEggLSBib3hIIC0gNCwgaHkgLSBib3hIICogMC41KSk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDMxLCA0MiwgNTUsIDAuOTIpJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgucm91bmRSZWN0KGJ4LCBieSwgYm94VywgYm94SCwgMTApO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y1QzQ1MSc7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGBBZ2UgJHtjbG9zZXN0LmFnZS50b0ZpeGVkKDEpfSBcdTAwQjcgU2NvcmUgJHtjbG9zZXN0LmNyZWRpdFNjb3JlfWAsIGJ4ICsgOSwgYnkgKyAxNyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzZFRTdCNyc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgTmV0OiAgJHtmb3JtYXRDdXJyZW5jeShjbG9zZXN0Lm5ldFdvcnRoKX1gLCBieCArIDksIGJ5ICsgMzUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNGQ0E1QTUnO1xuICAgICAgICBjdHguZmlsbFRleHQoYERlYnQ6ICR7Zm9ybWF0Q3VycmVuY3koY2xvc2VzdC50b3RhbERlYnQpfWAsIGJ4ICsgOSwgYnkgKyA1Myk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocC5yb3QpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAvIDIsIC1wLnNpemUgLyAyLCBwLnNpemUsIHAuc2l6ZSAqIDAuNjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENyZWRpdFBheU1vZGUsIEZpbmFuY2VTdGF0ZSwgTGlmZUV2ZW50Q2FyZCwgTWlsZXN0b25lRGVmLCBTYXZlZFJlY29yZHMsIFNjcmVlblN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQge1xuICBNSUxFU1RPTkVTLFxuICBUT1RBTF9RVUFSVEVSUyxcbiAgY3JlYXRlSW5pdGlhbEZpbmFuY2VTdGF0ZSxcbiAgZm9ybWF0Q3VycmVuY3ksXG4gIGdldE5ldFdvcnRoLFxuICBnZXRQb3J0Zm9saW9FeHBlY3RlZEFQUixcbiAgc3RlcFF1YXJ0ZXIsXG59IGZyb20gJy4vZmluYW5jZSc7XG5pbXBvcnQgeyBwaWNrRXZlbnRGb3JRdWFydGVyIH0gZnJvbSAnLi9ldmVudHMnO1xuaW1wb3J0IHsgQ2FudmFzVmlldywgU3ByaXRlQXNzZXRzLCBkcmF3QmFkZ2VJY29uLCBkcmF3RXZlbnRJY29uLCBsb2FkQWxsQXNzZXRzIH0gZnJvbSAnLi9jYW52YXNWaWV3JztcblxuY29uc3QgREVGQVVMVF9SRUNPUkRTOiBTYXZlZFJlY29yZHMgPSB7XG4gIGJlc3ROZXRXb3J0aDogMCxcbiAgYmVzdENyZWRpdFNjb3JlOiA2NTAsXG4gIHJ1bnNDb21wbGV0ZWQ6IDAsXG4gIHRvdGFsQmFkZ2VzVW5sb2NrZWQ6IFtdLFxufTtcblxuY2xhc3MgQ29tcG91bmRDdXJ2ZUFwcCB7XG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgZmluYW5jZTogRmluYW5jZVN0YXRlID0gY3JlYXRlSW5pdGlhbEZpbmFuY2VTdGF0ZSgpO1xuICBwcml2YXRlIHJlY29yZHM6IFNhdmVkUmVjb3JkcyA9IHsgLi4uREVGQVVMVF9SRUNPUkRTIH07XG4gIHByaXZhdGUgYWN0aXZlRXZlbnQ6IExpZmVFdmVudENhcmQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhdXRvUnVuID0gZmFsc2U7XG4gIHByaXZhdGUgYXV0b1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG4gIHByaXZhdGUgYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICBtdXRlU3RvcmFnZUtleTogJ2NvbXBvdW5kX2N1cnZlX211dGVkJyxcbiAgfSk7XG5cbiAgcHJpdmF0ZSBhc3NldHM6IFNwcml0ZUFzc2V0cyA9IHtcbiAgICBiYWNrZHJvcDogbnVsbCxcbiAgICBwcm90YWdvbmlzdDogbnVsbCxcbiAgICBiYWRnZXM6IG51bGwsXG4gICAgZXZlbnRzOiBudWxsLFxuICAgIGxvYWRlZDogZmFsc2UsXG4gIH07XG4gIHByaXZhdGUgdmlldzogQ2FudmFzVmlldztcblxuICAvLyBET00gRWxlbWVudHNcbiAgcHJpdmF0ZSBlbFVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxUaXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcbiAgcHJpdmF0ZSBlbFNwYWNlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYW52YXMtc3BhY2VyJykhO1xuICBwcml2YXRlIGVsSHVkQWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hZ2UnKSE7XG4gIHByaXZhdGUgZWxIdWROZXRXb3J0aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbmV0d29ydGgnKSE7XG4gIHByaXZhdGUgZWxIdWRFRnVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZWZ1bmQnKSE7XG4gIHByaXZhdGUgZWxIdWRJbmRleCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW5kZXgnKSE7XG4gIHByaXZhdGUgZWxIdWREZWJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kZWJ0JykhO1xuICBwcml2YXRlIGVsQ2ZJbmNvbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2YtaW5jb21lJykhO1xuICBwcml2YXRlIGVsQ2ZFc3NlbnRpYWxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NmLWVzc2VudGlhbHMnKSE7XG4gIHByaXZhdGUgZWxTdXJwbHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xibC1zdXJwbHVzJykhO1xuICBwcml2YXRlIGVsU2xpZGVyRUYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWVmdW5kJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNsaWRlckludiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItaW52ZXN0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNsaWRlckxpZmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWxpZmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsVmFsRUYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWVmdW5kLW1vJykhO1xuICBwcml2YXRlIGVsVmFsSW52ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1pbnZlc3QtbW8nKSE7XG4gIHByaXZhdGUgZWxWYWxMaWZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1saWZlLW1vJykhO1xuICBwcml2YXRlIGVsVGFnSW52UmF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWctaW52LXJhdGUnKSE7XG4gIHByaXZhdGUgZWxMYmxBcHIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWFwcicpITtcbiAgcHJpdmF0ZSBlbENjSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYy1oaW50JykhO1xuICBwcml2YXRlIGVsUXVhcnRlck5vdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVhcnRlci1ub3RlJykhO1xuICBwcml2YXRlIGVsQnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICBwcml2YXRlIGVsQnRuQWR2YW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWR2YW5jZScpITtcbiAgcHJpdmF0ZSBlbEJ0bkF1dG8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1dG8nKSE7XG4gIHByaXZhdGUgZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIGVsQnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpITtcbiAgcHJpdmF0ZSBlbEJhZGdlU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFkZ2Utc3RyaXAnKSE7XG5cbiAgLy8gTW9kYWxzICYgVG9hc3RcbiAgcHJpdmF0ZSBlbERlY2lzaW9uTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjaXNpb24tbW9kYWwnKSE7XG4gIHByaXZhdGUgZWxNb2RhbENhdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jYXQnKSE7XG4gIHByaXZhdGUgZWxNb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICBwcml2YXRlIGVsTW9kYWxEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWRlc2MnKSE7XG4gIHByaXZhdGUgZWxNb2RhbENob2ljZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2hvaWNlcycpITtcbiAgcHJpdmF0ZSBlbE1vZGFsSWNvbkNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1pY29uLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaWxlc3RvbmUtdG9hc3QnKSE7XG4gIHByaXZhdGUgZWxUb2FzdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LXRpdGxlJykhO1xuICBwcml2YXRlIGVsVG9hc3RTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3Qtc3ViJykhO1xuICBwcml2YXRlIGVsVG9hc3RDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFkZ2UtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGVsU3VtbWFyeUJhZGdlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmFkZ2UtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdW1tYXJ5VGllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpZXInKSE7XG4gIHByaXZhdGUgZWxTdW1tYXJ5SGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1oZWFkbGluZScpITtcbiAgcHJpdmF0ZSBlbFN1bU5ldFdvcnRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1uZXR3b3J0aCcpITtcbiAgcHJpdmF0ZSBlbFN1bUNvbXBvdW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1jb21wb3VuZCcpITtcbiAgcHJpdmF0ZSBlbFN1bUNyZWRpdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tY3JlZGl0JykhO1xuICBwcml2YXRlIGVsU3VtRGVidEludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZGVidC1pbnQnKSE7XG4gIHByaXZhdGUgZWxTdW1JbnNpZ2h0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1pbnNpZ2h0JykhO1xuICBwcml2YXRlIGVsU3VtQmFkZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1iYWRnZXMnKSE7XG4gIHByaXZhdGUgZWxCdG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSE7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy52aWV3ID0gbmV3IENhbnZhc1ZpZXcoY2FudmFzLCB0aGlzLmFzc2V0cyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgICB0aGlzLmluaXRBc3luYygpO1xuXG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaW5pdEFzeW5jKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZVxuICAgIH1cblxuICAgIGNvbnN0IFtsb2FkZWRBc3NldHMsIHNhdmVkUmVjXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRBbGxBc3NldHMoKSxcbiAgICAgIGxvYWRTdGF0ZTxTYXZlZFJlY29yZHM+KCdsaWZldGltZV9yZWNvcmRzJywgREVGQVVMVF9SRUNPUkRTKSxcbiAgICAgIHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fd2FybV9maW50ZWNoLm1wMycsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgICBhZHZhbmNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9hZHZhbmNlLndhdicsXG4gICAgICAgIGNvaW46ICdhc3NldHMvYXVkaW8vc2Z4X2NvaW4ud2F2JyxcbiAgICAgICAgYmFkZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X2JhZGdlLndhdicsXG4gICAgICAgIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICAgICAgICBkZWJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWJ0LndhdicsXG4gICAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICAgIH0pLFxuICAgIF0pO1xuXG4gICAgdGhpcy5hc3NldHMgPSBsb2FkZWRBc3NldHM7XG4gICAgdGhpcy52aWV3LnNldEFzc2V0cyhsb2FkZWRBc3NldHMpO1xuXG4gICAgaWYgKHNhdmVkUmVjICYmIHR5cGVvZiBzYXZlZFJlYyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMucmVjb3JkcyA9IHtcbiAgICAgICAgLi4uREVGQVVMVF9SRUNPUkRTLFxuICAgICAgICAuLi5zYXZlZFJlYyxcbiAgICAgICAgYmVzdE5ldFdvcnRoOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRSZWMuYmVzdE5ldFdvcnRoKSA/IHNhdmVkUmVjLmJlc3ROZXRXb3J0aCA6IDAsXG4gICAgICAgIGJlc3RDcmVkaXRTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkUmVjLmJlc3RDcmVkaXRTY29yZSkgPyBzYXZlZFJlYy5iZXN0Q3JlZGl0U2NvcmUgOiA2NTAsXG4gICAgICAgIHJ1bnNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShzYXZlZFJlYy5ydW5zQ29tcGxldGVkKSA/IHNhdmVkUmVjLnJ1bnNDb21wbGV0ZWQgOiAwLFxuICAgICAgICB0b3RhbEJhZGdlc1VubG9ja2VkOiBBcnJheS5pc0FycmF5KHNhdmVkUmVjLnRvdGFsQmFkZ2VzVW5sb2NrZWQpXG4gICAgICAgICAgPyBzYXZlZFJlYy50b3RhbEJhZGdlc1VubG9ja2VkXG4gICAgICAgICAgOiBbXSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBsaWZldGltZV9yZWNvcmRzOiB0aGlzLnJlY29yZHMgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG4gICAgdGhpcy51cGRhdGVUaXRsZUJlc3QoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5sb2NrQXVkaW9PbmNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1ZGlvVW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlQmVzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yZWNvcmRzLnJ1bnNDb21wbGV0ZWQgPiAwIHx8IHRoaXMucmVjb3Jkcy5iZXN0TmV0V29ydGggPiAwKSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LnRleHRDb250ZW50ID0gYEJlc3QgQWdlIDQ1IE5ldCBXb3J0aDogJHtmb3JtYXRDdXJyZW5jeSh0aGlzLnJlY29yZHMuYmVzdE5ldFdvcnRoKX0gXHUwMEI3IEJlc3QgQ3JlZGl0OiAke3RoaXMucmVjb3Jkcy5iZXN0Q3JlZGl0U2NvcmV9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFRpdGxlQmVzdC50ZXh0Q29udGVudCA9ICdUaXA6IEJ1aWxkIGEgJDFrIGVtZXJnZW5jeSBmdW5kIGVhcmx5ICYgcGF5IGNhcmRzIGluIGZ1bGwhJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMudmlldy5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICB0aGlzLmVsQnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvT25jZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgaWYgKCF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQWR2YW5jZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICB0aGlzLmFkdmFuY2VPbmVRdWFydGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQXV0by5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNldEF1dG9SdW4oIXRoaXMuYXV0b1J1bik7XG4gICAgfSk7XG5cbiAgICAvLyBDYXNoLWZsb3cgc2xpZGVyc1xuICAgIHRoaXMuZWxTbGlkZXJFRi5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuZmluYW5jZS5hbGxvY0VtZXJnZW5jeSA9IE51bWJlcih0aGlzLmVsU2xpZGVyRUYudmFsdWUpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsU2xpZGVySW52LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5maW5hbmNlLmFsbG9jSW52ZXN0ID0gTnVtYmVyKHRoaXMuZWxTbGlkZXJJbnYudmFsdWUpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsU2xpZGVyTGlmZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuZmluYW5jZS5hbGxvY0xpZmVzdHlsZSA9IE51bWJlcih0aGlzLmVsU2xpZGVyTGlmZS52YWx1ZSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ3JlZGl0IGNhcmQgcGF5b2ZmIHN0cmF0ZWd5IGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLm1vZGUtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgbW9kZSA9IGJ0bi5kYXRhc2V0Lm1vZGUgYXMgQ3JlZGl0UGF5TW9kZTtcbiAgICAgICAgaWYgKG1vZGUpIHtcbiAgICAgICAgICB0aGlzLmZpbmFuY2UuY3JlZGl0UGF5TW9kZSA9IG1vZGU7XG4gICAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW9PbmNlKCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlRXZlbnQpIHtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICcxJyB8fCBlLmtleSA9PT0gJzInIHx8IGUua2V5ID09PSAnMycpIHtcbiAgICAgICAgICAgIHRoaXMuY2hvb3NlRXZlbnRPcHRpb24oTnVtYmVyKGUua2V5KSAtIDEpO1xuICAgICAgICAgIH1cbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy51bmxvY2tBdWRpb09uY2UoKTtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VPbmVRdWFydGVyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3IE11dGVkJyA6ICdcdUQ4M0RcdUREMEEgU291bmQnO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRBdXRvUnVuKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1dG9SdW4gPSBlbmFibGVkO1xuICAgIHRoaXMuYXV0b1RpbWVyID0gMDtcbiAgICB0aGlzLmVsQnRuQXV0by5jbGFzc0xpc3QudG9nZ2xlKCdydW5uaW5nJywgZW5hYmxlZCk7XG4gICAgdGhpcy5lbEJ0bkF1dG8udGV4dENvbnRlbnQgPSBlbmFibGVkID8gJ1x1MjNGOCBQYXVzZScgOiAnXHUyNUI2IEF1dG8nO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuZmluYW5jZSA9IGNyZWF0ZUluaXRpYWxGaW5hbmNlU3RhdGUoNDc0MjAyNiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDEwMDAwKSk7XG4gICAgdGhpcy5hY3RpdmVFdmVudCA9IG51bGw7XG4gICAgdGhpcy5zZXRBdXRvUnVuKGZhbHNlKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVsVWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ3RpdGxlLW1vZGUnKTtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxEZWNpc2lvbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxTdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlT25lUXVhcnRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUV2ZW50KSByZXR1cm47XG5cbiAgICBjb25zdCByZXN1bHQgPSBzdGVwUXVhcnRlcih0aGlzLmZpbmFuY2UpO1xuXG4gICAgLy8gQXVkaW8gZmVlZGJhY2sgZm9yIHRoZSBxdWFydGVyXG4gICAgaWYgKHJlc3VsdC5uZXdseVVubG9ja2VkLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYmFkZ2UnKTtcbiAgICAgIHRoaXMudmlldy5zcGF3bkNlbGVicmF0aW9uKCk7XG4gICAgICB0aGlzLnNob3dNaWxlc3RvbmVUb2FzdChyZXN1bHQubmV3bHlVbmxvY2tlZFswXSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmZpbmFuY2UubGFzdFF1YXJ0ZXJEZWJ0SW50ZXJlc3QgPiAyNSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkZWJ0JywgeyBqaXR0ZXI6IDAuMDQgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmZpbmFuY2UubGFzdFF1YXJ0ZXJDb21wb3VuZERlbHRhID49IDI1MCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb2luJywgeyBqaXR0ZXI6IDAuMDUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWR2YW5jZScsIHsgaml0dGVyOiAwLjA0IH0pO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBBZ2UgNDUgY29tcGxldGlvblxuICAgIGlmICh0aGlzLmZpbmFuY2UucXVhcnRlciA+PSBUT1RBTF9RVUFSVEVSUykge1xuICAgICAgdGhpcy5maW5pc2hSdW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmb3IgcXVhcnRlcmx5IGxpZmUgZXZlbnQgLyBkZWNpc2lvblxuICAgIGNvbnN0IGV2ID0gcGlja0V2ZW50Rm9yUXVhcnRlcih0aGlzLmZpbmFuY2UpO1xuICAgIGlmIChldikge1xuICAgICAgdGhpcy5zZXRBdXRvUnVuKGZhbHNlKTtcbiAgICAgIHRoaXMub3BlbkV2ZW50TW9kYWwoZXYpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5FdmVudE1vZGFsKGV2OiBMaWZlRXZlbnRDYXJkKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVFdmVudCA9IGV2O1xuICAgIHRoaXMuZWxNb2RhbENhdC50ZXh0Q29udGVudCA9IGV2LmNhdGVnb3J5O1xuICAgIHRoaXMuZWxNb2RhbENhdC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBCb29sZWFuKGV2LnVyZ2VudCkpO1xuICAgIHRoaXMuZWxNb2RhbFRpdGxlLnRleHRDb250ZW50ID0gZXYudGl0bGU7XG4gICAgdGhpcy5lbE1vZGFsRGVzYy50ZXh0Q29udGVudCA9IGV2LmRlc2NyaXB0aW9uO1xuICAgIGRyYXdFdmVudEljb24odGhpcy5lbE1vZGFsSWNvbkNhbnZhcywgdGhpcy5hc3NldHMsIGV2Lmljb25JbmRleCk7XG5cbiAgICB0aGlzLmVsTW9kYWxDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuICAgIGV2LmNob2ljZXMuZm9yRWFjaCgoY2hvaWNlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IEJvb2xlYW4oY2hvaWNlLmRpc2FibGVkKTtcblxuICAgICAgY29uc3QgdGFnQ2xhc3MgPVxuICAgICAgICBjaG9pY2UudGFnU3R5bGUgPT09ICdnb29kJyA/ICdnb29kJyA6IGNob2ljZS50YWdTdHlsZSA9PT0gJ3dhcm4nID8gJ3dhcm4nIDogJyc7XG4gICAgICBjb25zdCBzdWJUZXh0ID0gY2hvaWNlLmRpc2FibGVkICYmIGNob2ljZS5kaXNhYmxlZFJlYXNvblxuICAgICAgICA/IGAke2Nob2ljZS5kaXNhYmxlZFJlYXNvbn0gXHUyMDE0ICR7Y2hvaWNlLmRlc2NyaXB0aW9ufWBcbiAgICAgICAgOiBjaG9pY2UuZGVzY3JpcHRpb247XG5cbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj5cbiAgICAgICAgICA8c3Bhbj4ke2lkeCArIDF9LiAke2Nob2ljZS5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGFnIG1vbm8gJHt0YWdDbGFzc31cIj4ke2Nob2ljZS50YWd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1zdWJcIj4ke3N1YlRleHR9PC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvT25jZSgpO1xuICAgICAgICB0aGlzLmNob29zZUV2ZW50T3B0aW9uKGlkeCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxNb2RhbENob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxEZWNpc2lvbk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmIChldi51cmdlbnQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWxlcnQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjaG9vc2VFdmVudE9wdGlvbihpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUV2ZW50KSByZXR1cm47XG4gICAgY29uc3QgY2hvaWNlID0gdGhpcy5hY3RpdmVFdmVudC5jaG9pY2VzW2luZGV4XTtcbiAgICBpZiAoIWNob2ljZSB8fCBjaG9pY2UuZGlzYWJsZWQpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdGUgPSBjaG9pY2UuYXBwbHkodGhpcy5maW5hbmNlKTtcbiAgICB0aGlzLmZpbmFuY2UubGFzdFF1YXJ0ZXJOb3RlID0gbm90ZTtcbiAgICB0aGlzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcbiAgICB0aGlzLmVsRGVjaXNpb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd01pbGVzdG9uZVRvYXN0KG06IE1pbGVzdG9uZURlZik6IHZvaWQge1xuICAgIHRoaXMuZWxUb2FzdFRpdGxlLnRleHRDb250ZW50ID0gbS50aXRsZTtcbiAgICB0aGlzLmVsVG9hc3RTdWIudGV4dENvbnRlbnQgPSBtLnN1YnRpdGxlO1xuICAgIGRyYXdCYWRnZUljb24odGhpcy5lbFRvYXN0Q2FudmFzLCB0aGlzLmFzc2V0cywgbS5iYWRnZUluZGV4KTtcbiAgICB0aGlzLmVsVG9hc3QuY2xhc3NMaXN0LmFkZCgnc2hvdycpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IDQuMjtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2V0QXV0b1J1bihmYWxzZSk7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmljdG9yeScpO1xuICAgIHRoaXMudmlldy5zcGF3bkNlbGVicmF0aW9uKCk7XG5cbiAgICBjb25zdCBudyA9IGdldE5ldFdvcnRoKHRoaXMuZmluYW5jZSk7XG4gICAgY29uc3Qgc2NvcmUgPSB0aGlzLmZpbmFuY2UuY3JlZGl0U2NvcmU7XG5cbiAgICAvLyBQZXJzaXN0IGxpZmV0aW1lIGJlc3RzXG4gICAgdGhpcy5yZWNvcmRzLnJ1bnNDb21wbGV0ZWQgKz0gMTtcbiAgICB0aGlzLnJlY29yZHMuYmVzdE5ldFdvcnRoID0gTWF0aC5tYXgodGhpcy5yZWNvcmRzLmJlc3ROZXRXb3J0aCwgbncpO1xuICAgIHRoaXMucmVjb3Jkcy5iZXN0Q3JlZGl0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdENyZWRpdFNjb3JlLCBzY29yZSk7XG4gICAgZm9yIChjb25zdCBpZCBvZiB0aGlzLmZpbmFuY2UudW5sb2NrZWRNaWxlc3RvbmVzKSB7XG4gICAgICBpZiAoIXRoaXMucmVjb3Jkcy50b3RhbEJhZGdlc1VubG9ja2VkLmluY2x1ZGVzKGlkKSkge1xuICAgICAgICB0aGlzLnJlY29yZHMudG90YWxCYWRnZXNVbmxvY2tlZC5wdXNoKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gICAgc2F2ZVN0YXRlKCdsaWZldGltZV9yZWNvcmRzJywgdGhpcy5yZWNvcmRzKS5jYXRjaCgoKSA9PiB7fSk7XG5cbiAgICAvLyBQb3B1bGF0ZSBzdW1tYXJ5IG1vZGFsXG4gICAgbGV0IGhlYWRsaW5lID0gJ0J1aWxkaW5nIE1vbWVudHVtJztcbiAgICBsZXQgdGllciA9ICdBZ2UgNDUgVHJhamVjdG9yeSBSZXBvcnQnO1xuICAgIGxldCBiYWRnZUlkeCA9IDE7XG4gICAgaWYgKG53ID49IDQwMDAwMCkge1xuICAgICAgaGVhZGxpbmUgPSAnUmV0aXJlbWVudCBSZWFkeSBDaGFtcGlvbiEnO1xuICAgICAgdGllciA9ICdHT0xEIFRJRVIgXHUwMEI3IEZJTkFOQ0lBTCBGUkVFRE9NJztcbiAgICAgIGJhZGdlSWR4ID0gMztcbiAgICB9IGVsc2UgaWYgKG53ID49IDIwMDAwMCkge1xuICAgICAgaGVhZGxpbmUgPSAnU3Ryb25nIFdlYWx0aCBCdWlsZGVyISc7XG4gICAgICB0aWVyID0gJ1NJTFZFUiBUSUVSIFx1MDBCNyBPTiBUUkFDSyc7XG4gICAgICBiYWRnZUlkeCA9IDI7XG4gICAgfSBlbHNlIGlmIChudyA8IDI1MDAwKSB7XG4gICAgICBoZWFkbGluZSA9ICdDYXVnaHQgaW4gdGhlIEFQUiBTbm93YmFsbCc7XG4gICAgICB0aWVyID0gJ0xFU1NPTiBMRUFSTkVEIFx1MDBCNyBUUlkgQUdBSU4nO1xuICAgICAgYmFkZ2VJZHggPSAwO1xuICAgIH1cblxuICAgIGRyYXdCYWRnZUljb24odGhpcy5lbFN1bW1hcnlCYWRnZUNhbnZhcywgdGhpcy5hc3NldHMsIGJhZGdlSWR4KTtcbiAgICB0aGlzLmVsU3VtbWFyeVRpZXIudGV4dENvbnRlbnQgPSB0aWVyO1xuICAgIHRoaXMuZWxTdW1tYXJ5SGVhZGxpbmUudGV4dENvbnRlbnQgPSBoZWFkbGluZTtcbiAgICB0aGlzLmVsU3VtTmV0V29ydGgudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShudyk7XG4gICAgdGhpcy5lbFN1bUNvbXBvdW5kLnRleHRDb250ZW50ID0gYCske2Zvcm1hdEN1cnJlbmN5KE1hdGgubWF4KDAsIHRoaXMuZmluYW5jZS5jb21wb3VuZEVhcm5lZCkpfWA7XG4gICAgdGhpcy5lbFN1bUNyZWRpdC50ZXh0Q29udGVudCA9IGAke3Njb3JlfWA7XG4gICAgdGhpcy5lbFN1bURlYnRJbnQudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeSh0aGlzLmZpbmFuY2UuZGVidEludGVyZXN0UGFpZCk7XG5cbiAgICBjb25zdCBjb21wb3VuZFNoYXJlID1cbiAgICAgIG53ID4gMCA/IE1hdGgubWluKDk5LCBNYXRoLnJvdW5kKChNYXRoLm1heCgwLCB0aGlzLmZpbmFuY2UuY29tcG91bmRFYXJuZWQpIC8gTWF0aC5tYXgoMSwgbncpKSAqIDEwMCkpIDogMDtcblxuICAgIGlmICh0aGlzLmZpbmFuY2UuZGVidEludGVyZXN0UGFpZCA+IDI1MDApIHtcbiAgICAgIHRoaXMuZWxTdW1JbnNpZ2h0LnRleHRDb250ZW50ID0gYEhpZ2gtQVBSIGRlYnQgY29zdCB5b3UgJHtmb3JtYXRDdXJyZW5jeSh0aGlzLmZpbmFuY2UuZGVidEludGVyZXN0UGFpZCl9IGluIGludGVyZXN0IG92ZXIgMjcgeWVhcnMhIE5leHQgcnVuLCBrZWVwIGEgJDEsMDAwKyBlbWVyZ2VuY3kgZnVuZCBmb3IgY2FyIGJyZWFrZG93bnMgYW5kIHN3aXRjaCBjcmVkaXQgY2FyZHMgdG8gRnVsbCBQYXlvZmYgc28gY29tcG91bmQgaW50ZXJlc3Qgd29ya3Mgc3RyaWN0bHkgaW4geW91ciBmYXZvci5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsU3VtSW5zaWdodC50ZXh0Q29udGVudCA9IGBDb21wb3VuZCBncm93dGggZ2VuZXJhdGVkICR7Y29tcG91bmRTaGFyZX0lIG9mIHlvdXIgQWdlIDQ1IG5ldCB3b3J0aCAoJHtmb3JtYXRDdXJyZW5jeSh0aGlzLmZpbmFuY2UuY29tcG91bmRFYXJuZWQpfSBlYXJuZWQgb24gJHtmb3JtYXRDdXJyZW5jeSh0aGlzLmZpbmFuY2UucHJpbmNpcGFsQ29udHJpYnV0ZWQpfSBjb250cmlidXRlZCkhIEVhcmx5IGF1dG9tYXRlZCBpbmRleCBpbnZlc3RpbmcgYmVudCB5b3VyIGN1cnZlIGRyYW1hdGljYWxseSB1cHdhcmQuYDtcbiAgICB9XG5cbiAgICB0aGlzLmVsU3VtQmFkZ2VzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgdGhpcy5maW5hbmNlLnVubG9ja2VkTWlsZXN0b25lcykge1xuICAgICAgY29uc3QgZGVmID0gTUlMRVNUT05FUy5maW5kKChtKSA9PiBtLmlkID09PSBpZCk7XG4gICAgICBpZiAoZGVmKSB7XG4gICAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBlbC5jbGFzc05hbWUgPSAnbWluaS1iYWRnZSc7XG4gICAgICAgIGVsLnRleHRDb250ZW50ID0gYFx1MjYwNSAke2RlZi50aXRsZX1gO1xuICAgICAgICB0aGlzLmVsU3VtQmFkZ2VzLmFwcGVuZENoaWxkKGVsKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuZmluYW5jZS51bmxvY2tlZE1pbGVzdG9uZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGVsLmNsYXNzTmFtZSA9ICdtaW5pLWJhZGdlJztcbiAgICAgIGVsLnRleHRDb250ZW50ID0gJ0tlZXAgYnVpbGRpbmcgeW91ciAkMWsgRW1lcmdlbmN5IEZ1bmQgdG8gdW5sb2NrIGJhZGdlcyEnO1xuICAgICAgdGhpcy5lbFN1bUJhZGdlcy5hcHBlbmRDaGlsZChlbCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbFN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVUkoKTogdm9pZCB7XG4gICAgY29uc3QgZiA9IHRoaXMuZmluYW5jZTtcbiAgICBjb25zdCBudyA9IGdldE5ldFdvcnRoKGYpO1xuXG4gICAgdGhpcy5lbEh1ZEFnZS50ZXh0Q29udGVudCA9IGAke2YuYWdlLnRvRml4ZWQoMSl9IC8gNDVgO1xuICAgIHRoaXMuZWxIdWROZXRXb3J0aC50ZXh0Q29udGVudCA9IGZvcm1hdEN1cnJlbmN5KG53KTtcbiAgICB0aGlzLmVsSHVkRUZ1bmQudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShmLmVtZXJnZW5jeUZ1bmQpO1xuICAgIHRoaXMuZWxIdWRJbmRleC50ZXh0Q29udGVudCA9IGZvcm1hdEN1cnJlbmN5KGYuaW5kZXhGdW5kKTtcbiAgICB0aGlzLmVsSHVkRGVidC50ZXh0Q29udGVudCA9IGZvcm1hdEN1cnJlbmN5KGYuY3JlZGl0Q2FyZERlYnQgKyBmLmxvYW5EZWJ0KTtcblxuICAgIGNvbnN0IGluc01vbnRobHkgPSAoZi5oYXNDb21wcmVoZW5zaXZlQXV0byA/IDY1IDogMCkgKyAoZi5oYXNIZWFsdGhTaGllbGQgPyA0NSA6IDApO1xuICAgIGNvbnN0IGZpeGVkTW9udGhseSA9IGYubW9udGhseUVzc2VudGlhbHMgKyBpbnNNb250aGx5ICsgKGYubG9hbkRlYnQgPiAwID8gZi5sb2FuTW9udGhseVBheW1lbnQgOiAwKTtcbiAgICBjb25zdCBtaW5DY01vID0gZi5jcmVkaXRDYXJkRGVidCA+IDAgPyBNYXRoLm1pbihmLmNyZWRpdENhcmREZWJ0LCBNYXRoLm1heCgzNSwgTWF0aC5yb3VuZChmLmNyZWRpdENhcmREZWJ0ICogMC4wMikpKSA6IDA7XG4gICAgY29uc3QgcGxhbm5lZE91dCA9IGZpeGVkTW9udGhseSArIGYuYWxsb2NFbWVyZ2VuY3kgKyBmLmFsbG9jSW52ZXN0ICsgZi5hbGxvY0xpZmVzdHlsZSArIG1pbkNjTW87XG4gICAgY29uc3Qgc3VycGx1cyA9IE1hdGgucm91bmQoZi5tb250aGx5SW5jb21lIC0gcGxhbm5lZE91dCk7XG5cbiAgICB0aGlzLmVsQ2ZJbmNvbWUudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShmLm1vbnRobHlJbmNvbWUpO1xuICAgIHRoaXMuZWxDZkVzc2VudGlhbHMudGV4dENvbnRlbnQgPSBmb3JtYXRDdXJyZW5jeShmaXhlZE1vbnRobHkpO1xuICAgIHRoaXMuZWxTdXJwbHVzLnRleHRDb250ZW50ID0gYCR7c3VycGx1cyA+PSAwID8gJysnIDogJyd9JHtmb3JtYXRDdXJyZW5jeShzdXJwbHVzKX0vbW9gO1xuICAgIHRoaXMuZWxTdXJwbHVzLmNsYXNzTGlzdC50b2dnbGUoJ25lZycsIHN1cnBsdXMgPCAwKTtcblxuICAgIC8vIEFkanVzdCBzbGlkZXIgbWF4ZXMgZ3JhY2VmdWxseSBhcyBpbmNvbWUgZ3Jvd3NcbiAgICBjb25zdCBtYXhTbGlkZXIgPSBNYXRoLm1heCgxNTAwLCBNYXRoLnJvdW5kKChmLm1vbnRobHlJbmNvbWUgKiAwLjc1KSAvIDUwKSAqIDUwKTtcbiAgICB0aGlzLmVsU2xpZGVyRUYubWF4ID0gU3RyaW5nKG1heFNsaWRlcik7XG4gICAgdGhpcy5lbFNsaWRlckludi5tYXggPSBTdHJpbmcobWF4U2xpZGVyKTtcbiAgICB0aGlzLmVsU2xpZGVyTGlmZS5tYXggPSBTdHJpbmcobWF4U2xpZGVyKTtcblxuICAgIHRoaXMuZWxTbGlkZXJFRi52YWx1ZSA9IFN0cmluZyhmLmFsbG9jRW1lcmdlbmN5KTtcbiAgICB0aGlzLmVsU2xpZGVySW52LnZhbHVlID0gU3RyaW5nKGYuYWxsb2NJbnZlc3QpO1xuICAgIHRoaXMuZWxTbGlkZXJMaWZlLnZhbHVlID0gU3RyaW5nKGYuYWxsb2NMaWZlc3R5bGUpO1xuXG4gICAgdGhpcy5lbFZhbEVGLnRleHRDb250ZW50ID0gYCR7Zm9ybWF0Q3VycmVuY3koZi5hbGxvY0VtZXJnZW5jeSl9L21vYDtcbiAgICB0aGlzLmVsVmFsSW52LnRleHRDb250ZW50ID0gYCR7Zm9ybWF0Q3VycmVuY3koZi5hbGxvY0ludmVzdCl9L21vYDtcbiAgICB0aGlzLmVsVmFsTGlmZS50ZXh0Q29udGVudCA9IGAke2Zvcm1hdEN1cnJlbmN5KGYuYWxsb2NMaWZlc3R5bGUpfS9tb2A7XG5cbiAgICBjb25zdCBleHBlY3RlZEFwciA9IChnZXRQb3J0Zm9saW9FeHBlY3RlZEFQUihmLnBvcnRmb2xpb1N0eWxlKSAqIDEwMCkudG9GaXhlZCgxKTtcbiAgICB0aGlzLmVsVGFnSW52UmF0ZS50ZXh0Q29udGVudCA9IGB+JHtleHBlY3RlZEFwcn0lIEFQWWA7XG4gICAgdGhpcy5lbExibEFwci50ZXh0Q29udGVudCA9IGAkeyhmLmNyZWRpdENhcmRBUFIgKiAxMDApLnRvRml4ZWQoMil9JSBBUFJgO1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5tb2RlLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0Lm1vZGUgPT09IGYuY3JlZGl0UGF5TW9kZSk7XG4gICAgfSk7XG5cbiAgICBpZiAoZi5jcmVkaXRQYXlNb2RlID09PSAnbWluaW11bScpIHtcbiAgICAgIHRoaXMuZWxDY0hpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnV2FybmluZzogUGF5aW5nIG9ubHkgdGhlIDIlIG1pbmltdW0gbGV0cyAyNC45OSUgQVBSIGNvbXBvdW5kIG1vbnRobHkgYW5kIHNub3diYWxsIGRlYnQhJztcbiAgICB9IGVsc2UgaWYgKGYuY3JlZGl0UGF5TW9kZSA9PT0gJ2V4dHJhJykge1xuICAgICAgdGhpcy5lbENjSGludC50ZXh0Q29udGVudCA9XG4gICAgICAgICdFeHRyYSBQYXlkb3duIGFkZHMgKyQyNTAvbW8gYWJvdmUgbWluaW11bSB0byBzaHJpbmsgY3JlZGl0IGNhcmQgYmFsYW5jZXMgZmFzdGVyLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxDY0hpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnRnVsbCBQYXlvZmYgY2xlYXJzIHlvdXIgY3JlZGl0IGNhcmQgYmFsYW5jZSB3aGVuZXZlciBjYXNoIGZsb3cgYWxsb3dzXHUyMDE0JDAgQVBSIHRyYXAhJztcbiAgICB9XG5cbiAgICB0aGlzLmVsUXVhcnRlck5vdGUudGV4dENvbnRlbnQgPSBmLmxhc3RRdWFydGVyTm90ZTtcblxuICAgIC8vIFVwZGF0ZSB1bmxvY2tlZCBnb2xkIGJhZGdlIHN0cmlwXG4gICAgdGhpcy5lbEJhZGdlU3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBmLnVubG9ja2VkTWlsZXN0b25lcykge1xuICAgICAgY29uc3QgZGVmID0gTUlMRVNUT05FUy5maW5kKChtKSA9PiBtLmlkID09PSBpZCk7XG4gICAgICBpZiAoZGVmKSB7XG4gICAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ21pbmktYmFkZ2UnO1xuICAgICAgICBjaGlwLnRleHRDb250ZW50ID0gYFx1MjYwNSAke2RlZi50aXRsZX1gO1xuICAgICAgICB0aGlzLmVsQmFkZ2VTdHJpcC5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIHRoaXMudmlldy51cGRhdGUoZHQsIHRoaXMuZmluYW5jZSk7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZWxUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdzaG93Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5hdXRvUnVuICYmICF0aGlzLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmF1dG9UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmF1dG9UaW1lciA+PSAwLjQ1KSB7XG4gICAgICAgIHRoaXMuYXV0b1RpbWVyID0gMDtcbiAgICAgICAgdGhpcy5hZHZhbmNlT25lUXVhcnRlcigpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcblxuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMudmlldy5yZW5kZXIodGhpcy5zY3JlZW4sIHRoaXMuZmluYW5jZSwgdGhpcy5lbFNwYWNlcik7XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IG53ID0gZ2V0TmV0V29ydGgoYXBwLmZpbmFuY2UpO1xuICAgICAgICBjb25zdCBzdGFnZSA9XG4gICAgICAgICAgYXBwLmZpbmFuY2UuYWdlID49IDQyID8gMyA6IGFwcC5maW5hbmNlLmFnZSA+PSAzMyA/IDIgOiBhcHAuZmluYW5jZS5hZ2UgPj0gMjQgPyAxIDogMDtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IGFwcC5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IG53LFxuICAgICAgICAgIGxpdmVzOiAxLFxuICAgICAgICAgIGFnZTogYXBwLmZpbmFuY2UuYWdlLFxuICAgICAgICAgIHF1YXJ0ZXI6IGFwcC5maW5hbmNlLnF1YXJ0ZXIsXG4gICAgICAgICAgbmV0V29ydGg6IG53LFxuICAgICAgICAgIGNyZWRpdFNjb3JlOiBhcHAuZmluYW5jZS5jcmVkaXRTY29yZSxcbiAgICAgICAgICBjcmVkaXRDYXJkRGVidDogTWF0aC5yb3VuZChhcHAuZmluYW5jZS5jcmVkaXRDYXJkRGVidCksXG4gICAgICAgICAgZW1lcmdlbmN5RnVuZDogTWF0aC5yb3VuZChhcHAuZmluYW5jZS5lbWVyZ2VuY3lGdW5kKSxcbiAgICAgICAgICBpbmRleEZ1bmQ6IE1hdGgucm91bmQoYXBwLmZpbmFuY2UuaW5kZXhGdW5kKSxcbiAgICAgICAgICBhY3RpdmVFdmVudElkOiBhcHAuYWN0aXZlRXZlbnQgPyBhcHAuYWN0aXZlRXZlbnQuaWQgOiBudWxsLFxuICAgICAgICAgIHBsYXllcjogeyBhZ2U6IGFwcC5maW5hbmNlLmFnZSwgc3RhZ2UgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGFwcC5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgYXBwLnZpZXcucmVuZGVyKGFwcC5zY3JlZW4sIGFwcC5maW5hbmNlLCBhcHAuZWxTcGFjZXIpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBhcHAucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBhZHZhbmNlUXVhcnRlcigpIHtcbiAgICAgICAgYXBwLmFkdmFuY2VPbmVRdWFydGVyKCk7XG4gICAgICB9LFxuICAgICAgY2hvb3NlT3B0aW9uKGluZGV4OiBudW1iZXIpIHtcbiAgICAgICAgYXBwLmNob29zZUV2ZW50T3B0aW9uKGluZGV4KTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgQ29tcG91bmRDdXJ2ZUFwcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1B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

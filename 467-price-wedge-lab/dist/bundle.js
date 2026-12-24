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

  // src/scenarios.ts
  var SCENARIOS = [
    {
      id: "rent",
      shortName: "Rent Cap",
      title: "Urban Apartments",
      category: "Inelastic Necessity",
      priceScale: 40,
      // P=50 => $2,000/mo
      priceDecimals: 0,
      priceUnit: "/mo",
      qtyUnit: "k apts",
      defaultDemandSlope: 1.75,
      defaultSupplySlope: 1.85,
      defaultMode: "ceiling",
      defaultCeilingNorm: 36,
      // $1,440 (binding ceiling below $2,000)
      defaultFloorNorm: 64,
      blurb: "Steep curves mean housing supply cannot expand quickly\u2014binding rent caps trigger sharp shortages."
    },
    {
      id: "insulin",
      shortName: "Insulin",
      title: "Life-Saving Insulin",
      category: "Highly Inelastic Demand",
      priceScale: 2,
      // P=50 => $100/vial
      priceDecimals: 0,
      priceUnit: "/vial",
      qtyUnit: "k vials",
      defaultDemandSlope: 2.25,
      defaultSupplySlope: 1.15,
      defaultMode: "ceiling",
      defaultCeilingNorm: 34,
      // $68/vial
      defaultFloorNorm: 66,
      blurb: "Nearly vertical demand means patients need medicine regardless of price; caps transfer huge surplus but risk supply shortfalls."
    },
    {
      id: "coffee",
      shortName: "Coffee",
      title: "Artisan Coffee",
      category: "Elastic Luxury",
      priceScale: 0.12,
      // P=50 => $6.00/cup
      priceDecimals: 2,
      priceUnit: "/cup",
      qtyUnit: "k cups",
      defaultDemandSlope: 0.45,
      defaultSupplySlope: 0.52,
      defaultMode: "ceiling",
      defaultCeilingNorm: 40,
      // $4.80/cup
      defaultFloorNorm: 62,
      blurb: "Flat elastic curves mean small price wedges cause massive quantity drops, huge shortages, and wide deadweight loss."
    },
    {
      id: "wheat",
      shortName: "Wheat Floor",
      title: "Agricultural Wheat",
      category: "Price Support Floor",
      priceScale: 0.2,
      // P=50 => $10.00/bu
      priceDecimals: 2,
      priceUnit: "/bu",
      qtyUnit: "k bu",
      defaultDemandSlope: 0.85,
      defaultSupplySlope: 0.65,
      defaultMode: "floor",
      defaultCeilingNorm: 38,
      defaultFloorNorm: 66,
      // $13.20/bu (binding floor above $10)
      blurb: "Price floors above equilibrium guarantee farmer revenue per unit, but leave unsold surplus grain and deadweight loss."
    }
  ];
  function getScenario(id) {
    return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  }
  function formatPrice(normP, scenario) {
    const val = Math.max(0, normP * scenario.priceScale);
    if (scenario.priceDecimals === 0) {
      return `$${Math.round(val).toLocaleString("en-US")}`;
    }
    return `$${val.toFixed(scenario.priceDecimals)}`;
  }
  function formatMoneyArea(normArea, scenario) {
    const dollars = Math.max(0, normArea * scenario.priceScale * 1e3);
    if (dollars >= 1e6) {
      return `$${(dollars / 1e6).toFixed(2)}M`;
    }
    if (dollars >= 1e4) {
      return `$${Math.round(dollars / 1e3).toLocaleString("en-US")}k`;
    }
    if (dollars >= 1e3) {
      return `$${(dollars / 1e3).toFixed(1)}k`;
    }
    return `$${Math.round(dollars)}`;
  }
  function formatQty(normQ, scenario) {
    return `${Math.max(0, normQ).toFixed(1)}${scenario.qtyUnit}`;
  }

  // src/econ.ts
  var BASE_Q = 50;
  var BASE_P = 50;
  var SHOCK_SHIFT_P = 20;
  var BINDING_EPS = 0.6;
  function demandPriceAtQ(q, dInt, bD) {
    return dInt - bD * q;
  }
  function supplyPriceAtQ(q, sInt, bS) {
    return sInt + bS * q;
  }
  function demandQAtPrice(p, dInt, bD) {
    return Math.max(0, (dInt - p) / bD);
  }
  function supplyQAtPrice(p, sInt, bS) {
    return Math.max(0, (p - sInt) / bS);
  }
  function polygonArea(pts) {
    if (pts.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      sum += a.q * b.p - b.q * a.p;
    }
    return Math.abs(sum) * 0.5;
  }
  function buildCSPoly(qMax, price, dInt, bD) {
    if (qMax <= 0.01) return [];
    const pAt0 = Math.max(price, dInt);
    const pAtQ = Math.max(price, demandPriceAtQ(qMax, dInt, bD));
    if (pAt0 <= price + 0.01) return [];
    const pts = [
      { q: 0, p: price },
      { q: 0, p: pAt0 },
      { q: qMax, p: pAtQ },
      { q: qMax, p: price }
    ];
    return pts;
  }
  function buildPSPoly(qMax, price, sInt, bS) {
    if (qMax <= 0.01) return [];
    const pS0 = supplyPriceAtQ(0, sInt, bS);
    const pSQ = supplyPriceAtQ(qMax, sInt, bS);
    if (pS0 >= price - 0.01) return [];
    const pts = [{ q: 0, p: price }];
    if (pS0 >= 0) {
      pts.push({ q: 0, p: pS0 });
    } else {
      const qZero = Math.min(qMax, Math.max(0, -sInt / bS));
      pts.push({ q: 0, p: 0 });
      if (qZero > 0.01) {
        pts.push({ q: qZero, p: 0 });
      }
    }
    pts.push({ q: qMax, p: Math.max(0, Math.min(price, pSQ)) });
    pts.push({ q: qMax, p: price });
    return pts;
  }
  function buildDWLPoly(qTrans, qStar, pStar, dInt, bD, sInt, bS) {
    if (qStar - qTrans <= 0.05) return [];
    const pD = Math.max(0, demandPriceAtQ(qTrans, dInt, bD));
    const pS = Math.max(0, supplyPriceAtQ(qTrans, sInt, bS));
    return [
      { q: qTrans, p: pD },
      { q: qStar, p: pStar },
      { q: qTrans, p: pS }
    ];
  }
  function classifyElasticity(e) {
    if (e < 0.85) return "Inelastic";
    if (e > 1.15) return "Elastic";
    return "Unit";
  }
  function buildMarginNote(status, scenario, state, pStar, demandElasticity, supplyElasticity, shortage, surplus) {
    const shocked = state.shockLevel > 0.25;
    const avgElast = (demandElasticity + supplyElasticity) * 0.5;
    const elastWord = avgElast < 0.85 ? "inelastic" : avgElast > 1.15 ? "elastic" : "unit-elastic";
    if (status === "deadlock") {
      return {
        tag: "POLICY CONFLICT",
        tone: "deadlock",
        headline: "Legal Deadlock: Floor Above Ceiling",
        body: "No transaction can legally satisfy both mandates simultaneously. Market quantity collapses to zero, wiping out all Consumer and Producer Surplus into total Deadweight Loss.",
        formula: "P_floor > P_ceil  \u21D2  Q_transacted = 0"
      };
    }
    if (status === "binding-ceiling") {
      if (shocked) {
        return {
          tag: "PANIC SHOCK + CEILING",
          tone: "shock",
          headline: "Demand Spike Supercharges Shortage",
          body: `Panic buying shifted Demand rightward (D\u2080 \u2192 D\u2081), lifting equilibrium to ${formatPrice(pStar, scenario)}. Because the ceiling caps price below P*, the shortage widened to ${shortage.toFixed(1)}${scenario.qtyUnit} with severe Deadweight Loss.`,
          formula: "Shortage = Q_d(P_ceil) \u2212 Q_s(P_ceil)"
        };
      }
      const elastNote = avgElast > 1.15 ? "Because curves are elastic (flat), even a modest price cap triggers a wide shortage and large DWL wedge." : "Because curves are inelastic (steep), buyers retain high willingness to pay, creating intense competition for scarce units.";
      return {
        tag: "BINDING PRICE CEILING",
        tone: "ceiling",
        headline: `Cap Below Equilibrium Creates Shortage`,
        body: `At ${formatPrice(state.ceilingPrice, scenario)} (below P* = ${formatPrice(pStar, scenario)}), quantity supplied drops to Q_s while buyers want Q_d. ${elastNote}`,
        formula: "P_ceil < P*  \u21D2  Q_t = Q_s,  Shortage = Q_d \u2212 Q_s"
      };
    }
    if (status === "binding-floor") {
      const elastNote = avgElast > 1.15 ? "With elastic curves, sellers flood the market while buyers walk away, inflating the unsold surplus." : "With inelastic curves, quantity falls less sharply, transferring a larger block of surplus from buyers to sellers.";
      return {
        tag: "BINDING PRICE FLOOR",
        tone: "floor",
        headline: `Support Above Equilibrium Creates Surplus`,
        body: `At ${formatPrice(state.floorPrice, scenario)} (above P* = ${formatPrice(pStar, scenario)}), quantity demanded falls to Q_d while sellers produce Q_s, leaving ${surplus.toFixed(1)}${scenario.qtyUnit} unsold. ${elastNote}`,
        formula: "P_floor > P*  \u21D2  Q_t = Q_d,  Surplus = Q_s \u2212 Q_d"
      };
    }
    if (status === "non-binding-ceiling") {
      if (shocked) {
        return {
          tag: "NON-BINDING CEILING",
          tone: "neutral",
          headline: "Even After Shock, Ceiling Stays Above P*",
          body: `Equilibrium rose to ${formatPrice(pStar, scenario)}, yet the ceiling remains above it. Drag the ceiling bar below P* to watch a shortage appear.`,
          formula: "P_ceil \u2265 P*  \u21D2  DWL = $0 (No Effect)"
        };
      }
      return {
        tag: "NON-BINDING CEILING",
        tone: "neutral",
        headline: "Zero Market Effect Above Equilibrium",
        body: `A price ceiling set at or above P* (${formatPrice(pStar, scenario)}) does not constrain trades. The market clears naturally at equilibrium with zero Deadweight Loss. Try dragging it below P*\u2014or trigger a Panic Shock!`,
        formula: "P_ceil \u2265 P*  \u21D2  Market clears at (P*, Q*)"
      };
    }
    if (status === "non-binding-floor") {
      return {
        tag: "NON-BINDING FLOOR",
        tone: "neutral",
        headline: "Zero Market Effect Below Equilibrium",
        body: `A price floor set at or below P* (${formatPrice(pStar, scenario)}) allows the market to trade freely at equilibrium with zero Deadweight Loss. Drag the purple bar above P* to test a binding price support.`,
        formula: "P_floor \u2264 P*  \u21D2  Market clears at (P*, Q*)"
      };
    }
    if (status === "non-binding-both") {
      return {
        tag: "NON-BINDING CORRIDOR",
        tone: "neutral",
        headline: "Equilibrium Sits Safely Inside Price Band",
        body: `Both controls are non-binding (P_floor \u2264 P* \u2264 P_ceil) in this ${elastWord} market. Total welfare is maximized with zero Deadweight Loss.`,
        formula: "P_floor \u2264 P* \u2264 P_ceil  \u21D2  DWL = $0"
      };
    }
    return {
      tag: "MARKET EQUILIBRIUM",
      tone: "neutral",
      headline: `Clearing Price at ${formatPrice(pStar, scenario)}`,
      body: `${scenario.blurb} Drag the glowing policy bar to test binding vs. non-binding controls.`,
      formula: "Q_d(P*) = Q_s(P*)  \u21D2  Total Surplus Maximized"
    };
  }
  function computeMarketMetrics(state, scenario) {
    const bD = state.demandSlope;
    const bS = state.supplySlope;
    const baseDemandIntercept = BASE_P + bD * BASE_Q;
    const supplyIntercept = BASE_P - bS * BASE_Q;
    const demandIntercept = baseDemandIntercept + state.shockLevel * SHOCK_SHIFT_P;
    const qStar = Math.max(2, Math.min(96, (demandIntercept - supplyIntercept) / (bD + bS)));
    const pStar = Math.max(2, Math.min(98, supplyPriceAtQ(qStar, supplyIntercept, bS)));
    const ratio = pStar / Math.max(1, qStar);
    const demandElasticity = ratio / bD;
    const supplyElasticity = ratio / bS;
    const hasCeiling = state.mode === "ceiling" || state.mode === "both";
    const hasFloor = state.mode === "floor" || state.mode === "both";
    const ceilingBinding = hasCeiling && state.ceilingPrice < pStar - BINDING_EPS;
    const floorBinding = hasFloor && state.floorPrice > pStar + BINDING_EPS;
    const isDeadlock = hasCeiling && hasFloor && state.floorPrice > state.ceilingPrice + 0.5;
    let status = "equilibrium";
    let marketPrice = pStar;
    let qtyTransacted = qStar;
    let qtyDemandedAtControl = qStar;
    let qtySuppliedAtControl = qStar;
    let shortage = 0;
    let surplus = 0;
    if (isDeadlock) {
      status = "deadlock";
      marketPrice = pStar;
      qtyTransacted = 0;
      qtyDemandedAtControl = demandQAtPrice(state.ceilingPrice, demandIntercept, bD);
      qtySuppliedAtControl = supplyQAtPrice(state.floorPrice, supplyIntercept, bS);
    } else if (ceilingBinding) {
      status = "binding-ceiling";
      marketPrice = state.ceilingPrice;
      qtySuppliedAtControl = supplyQAtPrice(marketPrice, supplyIntercept, bS);
      qtyDemandedAtControl = demandQAtPrice(marketPrice, demandIntercept, bD);
      qtyTransacted = Math.min(qStar, qtySuppliedAtControl);
      shortage = Math.max(0, qtyDemandedAtControl - qtySuppliedAtControl);
    } else if (floorBinding) {
      status = "binding-floor";
      marketPrice = state.floorPrice;
      qtyDemandedAtControl = demandQAtPrice(marketPrice, demandIntercept, bD);
      qtySuppliedAtControl = supplyQAtPrice(marketPrice, supplyIntercept, bS);
      qtyTransacted = Math.min(qStar, qtyDemandedAtControl);
      surplus = Math.max(0, qtySuppliedAtControl - qtyDemandedAtControl);
    } else {
      if (state.mode === "ceiling") status = "non-binding-ceiling";
      else if (state.mode === "floor") status = "non-binding-floor";
      else status = "non-binding-both";
    }
    const eqCsPoly = buildCSPoly(qStar, pStar, demandIntercept, bD);
    const eqPsPoly = buildPSPoly(qStar, pStar, supplyIntercept, bS);
    const eqConsumerSurplus = polygonArea(eqCsPoly);
    const eqProducerSurplus = polygonArea(eqPsPoly);
    const csPoly = isDeadlock ? [] : buildCSPoly(qtyTransacted, marketPrice, demandIntercept, bD);
    const psPoly = isDeadlock ? [] : buildPSPoly(qtyTransacted, marketPrice, supplyIntercept, bS);
    const dwlPoly = isDeadlock ? [
      { q: 0, p: Math.max(0, demandIntercept) },
      { q: qStar, p: pStar },
      { q: 0, p: Math.max(0, supplyIntercept) }
    ] : buildDWLPoly(qtyTransacted, qStar, pStar, demandIntercept, bD, supplyIntercept, bS);
    const consumerSurplus = polygonArea(csPoly);
    const producerSurplus = polygonArea(psPoly);
    const deadweightLoss = polygonArea(dwlPoly);
    const note = buildMarginNote(
      status,
      scenario,
      state,
      pStar,
      demandElasticity,
      supplyElasticity,
      shortage,
      surplus
    );
    return {
      baseQStar: BASE_Q,
      basePStar: BASE_P,
      qStar,
      pStar,
      demandIntercept,
      baseDemandIntercept,
      supplyIntercept,
      demandSlope: bD,
      supplySlope: bS,
      demandElasticity,
      supplyElasticity,
      status,
      ceilingBinding,
      floorBinding,
      marketPrice,
      qtyTransacted,
      qtyDemandedAtControl,
      qtySuppliedAtControl,
      shortage,
      surplus,
      consumerSurplus,
      producerSurplus,
      deadweightLoss,
      eqConsumerSurplus,
      eqProducerSurplus,
      csPoly,
      psPoly,
      dwlPoly,
      note
    };
  }

  // src/renderer.ts
  var MAX_DOMAIN = 100;
  function clipPolygonToBox(pts, minQ, maxQ, minP, maxP) {
    const clipEdge = (poly, inside, intersect) => {
      if (poly.length === 0) return [];
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const curr = poly[i];
        const prev = poly[(i + poly.length - 1) % poly.length];
        const currIn = inside(curr);
        const prevIn = inside(prev);
        if (currIn) {
          if (!prevIn) out.push(intersect(prev, curr));
          out.push(curr);
        } else if (prevIn) {
          out.push(intersect(prev, curr));
        }
      }
      return out;
    };
    let res = pts;
    res = clipEdge(
      res,
      (p) => p.q >= minQ,
      (a, b) => {
        const t = (minQ - a.q) / (b.q - a.q || 1e-6);
        return { q: minQ, p: a.p + t * (b.p - a.p) };
      }
    );
    res = clipEdge(
      res,
      (p) => p.q <= maxQ,
      (a, b) => {
        const t = (maxQ - a.q) / (b.q - a.q || 1e-6);
        return { q: maxQ, p: a.p + t * (b.p - a.p) };
      }
    );
    res = clipEdge(
      res,
      (p) => p.p >= minP,
      (a, b) => {
        const t = (minP - a.p) / (b.p - a.p || 1e-6);
        return { q: a.q + t * (b.q - a.q), p: minP };
      }
    );
    res = clipEdge(
      res,
      (p) => p.p <= maxP,
      (a, b) => {
        const t = (maxP - a.p) / (b.p - a.p || 1e-6);
        return { q: a.q + t * (b.q - a.q), p: maxP };
      }
    );
    return res;
  }
  function polygonCentroid(pts) {
    if (pts.length < 3) return null;
    let cx = 0;
    let cy = 0;
    let area2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const cross = a.q * b.p - b.q * a.p;
      area2 += cross;
      cx += (a.q + b.q) * cross;
      cy += (a.p + b.p) * cross;
    }
    if (Math.abs(area2) < 1e-4) return null;
    return { q: cx / (3 * area2), p: cy / (3 * area2) };
  }
  function clipLineToBox(q0, p0, q1, p1, minQ = 0, maxQ = MAX_DOMAIN, minP = 0, maxP = MAX_DOMAIN) {
    const dq = q1 - q0;
    const dp = p1 - p0;
    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dq, q0 - minQ],
      [dq, maxQ - q0],
      [-dp, p0 - minP],
      [dp, maxP - p0]
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-9) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return [
      { q: q0 + t0 * dq, p: p0 + t0 * dp },
      { q: q0 + t1 * dq, p: p0 + t1 * dp }
    ];
  }
  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
  var GraphRenderer = class {
    canvas;
    ctx;
    width = 600;
    height = 450;
    dpr = 1;
    plot = { x: 70, y: 36, w: 460, h: 350 };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
    }
    resize(cssWidth, cssHeight) {
      this.width = Math.max(240, Math.floor(cssWidth));
      this.height = Math.max(220, Math.floor(cssHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      const compact = this.width < 480 || this.height < 360;
      const padLeft = compact ? 68 : 74;
      const padRight = compact ? 24 : 34;
      const padTop = compact ? 18 : 28;
      const padBottom = compact ? 42 : 52;
      this.plot = {
        x: padLeft,
        y: padTop,
        w: Math.max(120, this.width - padLeft - padRight),
        h: Math.max(120, this.height - padTop - padBottom)
      };
    }
    getPlotRect() {
      return this.plot;
    }
    qToX(q) {
      return this.plot.x + q / MAX_DOMAIN * this.plot.w;
    }
    pToY(p) {
      return this.plot.y + (1 - p / MAX_DOMAIN) * this.plot.h;
    }
    yToP(y) {
      const norm = (1 - (y - this.plot.y) / this.plot.h) * MAX_DOMAIN;
      return Math.max(4, Math.min(96, norm));
    }
    hitTestBar(x, y, state) {
      if (x < this.plot.x - 16 || x > this.plot.x + this.plot.w + 24) return null;
      const grabRadius = 24;
      const hasCeiling = state.mode === "ceiling" || state.mode === "both";
      const hasFloor = state.mode === "floor" || state.mode === "both";
      const distC = hasCeiling ? Math.abs(y - this.pToY(state.ceilingPrice)) : Infinity;
      const distF = hasFloor ? Math.abs(y - this.pToY(state.floorPrice)) : Infinity;
      if (distC <= grabRadius && distC <= distF) return "ceiling";
      if (distF <= grabRadius) return "floor";
      return null;
    }
    render(state, metrics, scenario) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#FBF8F1";
      ctx.fillRect(0, 0, this.width, this.height);
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        Math.min(this.width, this.height) * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      vig.addColorStop(0, "rgba(255,255,255,0)");
      vig.addColorStop(1, "rgba(180, 166, 138, 0.13)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
      const { x, y, w, h } = this.plot;
      ctx.fillStyle = "#FFFDF9";
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i <= 10; i++) {
        const gx = this.qToX(i * 10);
        const gy = this.pToY(i * 10);
        const isMajor = i % 2 === 0;
        ctx.strokeStyle = isMajor ? "rgba(148, 138, 118, 0.28)" : "rgba(148, 138, 118, 0.13)";
        ctx.lineWidth = isMajor ? 1 : 0.75;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      this.drawWelfarePoly(
        metrics.csPoly,
        "rgba(37, 137, 224, 0.23)",
        "rgba(2, 132, 199, 0.45)",
        "CS",
        "#0369A1",
        false
      );
      this.drawWelfarePoly(
        metrics.psPoly,
        "rgba(16, 168, 120, 0.23)",
        "rgba(5, 150, 105, 0.45)",
        "PS",
        "#047857",
        false
      );
      this.drawWelfarePoly(
        metrics.dwlPoly,
        "rgba(234, 88, 12, 0.30)",
        "rgba(194, 65, 12, 0.72)",
        "DWL",
        "#9A3412",
        true
      );
      const eqX = this.qToX(metrics.qStar);
      const eqY = this.pToY(metrics.pStar);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(71, 85, 105, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, eqY);
      ctx.lineTo(eqX, eqY);
      ctx.lineTo(eqX, y + h);
      ctx.stroke();
      ctx.restore();
      if (metrics.status === "binding-ceiling" || metrics.status === "binding-floor") {
        const qtX = this.qToX(metrics.qtyTransacted);
        const pD = Math.min(MAX_DOMAIN, Math.max(0, demandPriceAtQ(metrics.qtyTransacted, metrics.demandIntercept, metrics.demandSlope)));
        const pS = Math.min(MAX_DOMAIN, Math.max(0, supplyPriceAtQ(metrics.qtyTransacted, metrics.supplyIntercept, metrics.supplySlope)));
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(194, 65, 12, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(qtX, this.pToY(Math.max(pD, pS)));
        ctx.lineTo(qtX, y + h);
        ctx.stroke();
        ctx.restore();
      }
      if (state.shockLevel > 0.03) {
        this.drawCurve(
          0,
          demandPriceAtQ(0, metrics.baseDemandIntercept, metrics.demandSlope),
          MAX_DOMAIN,
          demandPriceAtQ(MAX_DOMAIN, metrics.baseDemandIntercept, metrics.demandSlope),
          "rgba(37, 99, 235, 0.34)",
          2.2,
          [6, 5],
          "D\u2080",
          true
        );
        const arrowP = Math.min(82, Math.max(22, metrics.pStar + 8));
        const qOld = (metrics.baseDemandIntercept - arrowP) / metrics.demandSlope;
        const qNew = (metrics.demandIntercept - arrowP) / metrics.demandSlope;
        if (qOld > 6 && qNew < 94 && qNew - qOld > 2) {
          const ax0 = this.qToX(qOld) + 6;
          const ax1 = this.qToX(qNew) - 6;
          const ay = this.pToY(arrowP);
          if (ax1 - ax0 > 10) {
            ctx.save();
            ctx.strokeStyle = "#DC2626";
            ctx.fillStyle = "#DC2626";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(ax0, ay);
            ctx.lineTo(ax1, ay);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ax1 + 2, ay);
            ctx.lineTo(ax1 - 7, ay - 4.5);
            ctx.lineTo(ax1 - 7, ay + 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
      this.drawCurve(
        0,
        supplyPriceAtQ(0, metrics.supplyIntercept, metrics.supplySlope),
        MAX_DOMAIN,
        supplyPriceAtQ(MAX_DOMAIN, metrics.supplyIntercept, metrics.supplySlope),
        "#059669",
        3.2,
        [],
        "S",
        false
      );
      this.drawCurve(
        0,
        demandPriceAtQ(0, metrics.demandIntercept, metrics.demandSlope),
        MAX_DOMAIN,
        demandPriceAtQ(MAX_DOMAIN, metrics.demandIntercept, metrics.demandSlope),
        state.shockLevel > 0.2 ? "#1D4ED8" : "#2563EB",
        3.2,
        [],
        state.shockLevel > 0.2 ? "D\u2081" : "D",
        false
      );
      if (metrics.status === "binding-ceiling" && metrics.shortage > 0.2) {
        this.drawGapStripe(
          metrics.qtySuppliedAtControl,
          metrics.qtyDemandedAtControl,
          metrics.marketPrice,
          "shortage",
          `SHORTAGE: ${metrics.shortage.toFixed(1)}${scenario.qtyUnit}`,
          state.time
        );
      }
      if (metrics.status === "binding-floor" && metrics.surplus > 0.2) {
        this.drawGapStripe(
          metrics.qtyDemandedAtControl,
          metrics.qtySuppliedAtControl,
          metrics.marketPrice,
          "surplus",
          `SURPLUS: ${metrics.surplus.toFixed(1)}${scenario.qtyUnit}`,
          state.time
        );
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(eqX, eqY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFDF9";
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#1B2432";
      ctx.stroke();
      const eqLabelX = eqX + 10;
      const eqLabelY = eqY - 12;
      ctx.font = '700 12px "SpaceMono", monospace';
      ctx.fillStyle = "#1B2432";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("E*", eqLabelX, eqLabelY);
      ctx.restore();
      ctx.restore();
      this.drawAxes(metrics, scenario);
      const hasCeiling = state.mode === "ceiling" || state.mode === "both";
      const hasFloor = state.mode === "floor" || state.mode === "both";
      if (hasFloor) {
        this.drawPolicyBar(
          "floor",
          state.floorPrice,
          metrics.floorBinding || metrics.status === "deadlock",
          state.draggingBar === "floor",
          state.hoveredBar === "floor",
          scenario,
          state.time
        );
      }
      if (hasCeiling) {
        this.drawPolicyBar(
          "ceiling",
          state.ceilingPrice,
          metrics.ceilingBinding || metrics.status === "deadlock",
          state.draggingBar === "ceiling",
          state.hoveredBar === "ceiling",
          scenario,
          state.time
        );
      }
      if (state.shockLevel > 0.15) {
        ctx.save();
        const pulse = 0.7 + 0.3 * Math.sin(state.time * 6.5);
        const bx = x + 12;
        const by = y + 10;
        const label = "\u26A1 PANIC BUYING SHOCK (D\u2080 \u2192 D\u2081)";
        ctx.font = '700 11px "SpaceMono", monospace';
        const tw = ctx.measureText(label).width;
        drawRoundedRect(ctx, bx, by, tw + 18, 24, 6);
        ctx.fillStyle = `rgba(220, 38, 38, ${0.88 + 0.1 * pulse})`;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, bx + 9, by + 12);
        ctx.restore();
      }
      ctx.restore();
    }
    drawWelfarePoly(rawPoly, fill, stroke, label, labelColor, hatched) {
      const poly = clipPolygonToBox(rawPoly, 0, MAX_DOMAIN, 0, MAX_DOMAIN);
      if (poly.length < 3) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const px = this.qToX(poly[i].q);
        const py = this.pToY(poly[i].p);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (hatched) {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "rgba(194, 65, 12, 0.25)";
        ctx.lineWidth = 1.4;
        const step = 9;
        for (let d = -this.plot.h; d < this.plot.w + this.plot.h; d += step) {
          ctx.beginPath();
          ctx.moveTo(this.plot.x + d, this.plot.y);
          ctx.lineTo(this.plot.x + d - this.plot.h, this.plot.y + this.plot.h);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const centroid = polygonCentroid(poly);
      if (centroid) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of poly) {
          const sx = this.qToX(p.q);
          const sy = this.pToY(p.p);
          minX = Math.min(minX, sx);
          maxX = Math.max(maxX, sx);
          minY = Math.min(minY, sy);
          maxY = Math.max(maxY, sy);
        }
        if (maxX - minX > 22 && maxY - minY > 18) {
          const cx = this.qToX(centroid.q);
          const cy = this.pToY(centroid.p);
          ctx.font = '700 12px "SpaceMono", monospace';
          const tw = ctx.measureText(label).width;
          drawRoundedRect(ctx, cx - tw / 2 - 5, cy - 9, tw + 10, 18, 4);
          ctx.fillStyle = "rgba(255, 253, 249, 0.82)";
          ctx.fill();
          ctx.fillStyle = labelColor;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, cx, cy);
        }
      }
      ctx.restore();
    }
    drawCurve(q0, p0, q1, p1, color, lineWidth, dash, tag, isGhost) {
      const clipped = clipLineToBox(q0, p0, q1, p1);
      if (!clipped) return;
      const [a, b] = clipped;
      const x0 = this.qToX(a.q);
      const y0 = this.pToY(a.p);
      const x1 = this.qToX(b.q);
      const y1 = this.pToY(b.p);
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      if (dash.length > 0) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const inset = Math.min(20, len * 0.2);
      const bx = x1 - dx / len * inset;
      const by = y1 - dy / len * inset;
      ctx.font = '700 12px "SpaceMono", monospace';
      const r = 11;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = isGhost ? "rgba(255, 253, 249, 0.88)" : color;
      ctx.fill();
      if (isGhost) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = isGhost ? color : "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, bx, by + 0.5);
      ctx.restore();
    }
    drawGapStripe(qLeft, qRight, priceNorm, kind, label, time) {
      const clampedL = Math.max(0, Math.min(MAX_DOMAIN, qLeft));
      const clampedR = Math.max(0, Math.min(MAX_DOMAIN, qRight));
      if (clampedR - clampedL < 0.4) return;
      const xL = this.qToX(clampedL);
      const xR = this.qToX(clampedR);
      const barY = this.pToY(priceNorm);
      const bandH = 18;
      const isShortage = kind === "shortage";
      const stripeY = isShortage ? barY + 2 : barY - bandH - 2;
      const pulse = 0.5 + 0.5 * Math.sin(time * (isShortage ? 6.2 : 3.5));
      const ctx = this.ctx;
      ctx.save();
      if (isShortage) {
        ctx.shadowColor = `rgba(239, 68, 68, ${0.35 + 0.35 * pulse})`;
        ctx.shadowBlur = 12 + 6 * pulse;
      }
      drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
      ctx.fillStyle = isShortage ? `rgba(239, 68, 68, ${0.28 + 0.22 * pulse})` : `rgba(124, 58, 237, ${0.22 + 0.12 * pulse})`;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
      ctx.clip();
      const stripeSpacing = 12;
      const offset = time * (isShortage ? 34 : 18) % stripeSpacing;
      ctx.strokeStyle = isShortage ? `rgba(220, 38, 38, ${0.52 + 0.28 * pulse})` : `rgba(109, 40, 217, 0.42)`;
      ctx.lineWidth = 4.5;
      for (let sx = xL - bandH - stripeSpacing + offset; sx < xR + bandH + stripeSpacing; sx += stripeSpacing) {
        ctx.beginPath();
        ctx.moveTo(sx, stripeY + bandH + 2);
        ctx.lineTo(sx + bandH, stripeY - 2);
        ctx.stroke();
      }
      ctx.restore();
      drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
      ctx.strokeStyle = isShortage ? "#DC2626" : "#6D28D9";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      for (const px of [xL, xR]) {
        ctx.beginPath();
        ctx.arc(px, barY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isShortage ? "#DC2626" : "#6D28D9";
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.font = '700 11px "SpaceMono", monospace';
      const tw = ctx.measureText(label).width;
      const pillW = tw + 14;
      const pillH = 20;
      const midX = (xL + xR) * 0.5;
      const pillX = Math.max(this.plot.x + 6, Math.min(this.plot.x + this.plot.w - pillW - 6, midX - pillW / 2));
      const pillY = isShortage ? Math.min(this.plot.y + this.plot.h - pillH - 4, stripeY + bandH + 4) : Math.max(this.plot.y + 4, stripeY - pillH - 4);
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 5);
      ctx.fillStyle = isShortage ? "#B91C1C" : "#5B21B6";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      ctx.restore();
    }
    drawAxes(metrics, scenario) {
      const ctx = this.ctx;
      const { x, y, w, h } = this.plot;
      const compact = this.width < 480;
      ctx.save();
      ctx.strokeStyle = "#1B2432";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();
      ctx.strokeStyle = "rgba(27, 36, 50, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();
      const eqX = this.qToX(metrics.qStar);
      const eqY = this.pToY(metrics.pStar);
      ctx.font = `${compact ? 10 : 11}px "SpaceMono", monospace`;
      ctx.fillStyle = "#556070";
      for (let i = 0; i <= 5; i++) {
        const val = i * 20;
        const py = this.pToY(val);
        ctx.strokeStyle = "#1B2432";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - 5, py);
        ctx.lineTo(x, py);
        ctx.stroke();
        if (Math.abs(py - eqY) > 14) {
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(formatPrice(val, scenario), x - 9, py);
        }
        const qx = this.qToX(val);
        ctx.beginPath();
        ctx.moveTo(qx, y + h);
        ctx.lineTo(qx, y + h + 5);
        ctx.stroke();
        if (Math.abs(qx - eqX) > 18) {
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(`${val}k`, qx, y + h + 8);
        }
      }
      ctx.font = '700 10px "SpaceMono", monospace';
      const pStarText = "P*";
      drawRoundedRect(ctx, x - 28, eqY - 8, 22, 16, 4);
      ctx.fillStyle = "#1B2432";
      ctx.fill();
      ctx.fillStyle = "#FFFDF9";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pStarText, x - 17, eqY + 0.5);
      drawRoundedRect(ctx, eqX - 11, y + h + 4, 22, 16, 4);
      ctx.fillStyle = "#1B2432";
      ctx.fill();
      ctx.fillStyle = "#FFFDF9";
      ctx.fillText("Q*", eqX, y + h + 12.5);
      ctx.font = `700 ${compact ? 11 : 12}px "Spectral", Georgia, serif`;
      ctx.fillStyle = "#1B2432";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(`Quantity (${scenario.qtyUnit})`, x + w / 2, this.height - 6);
      ctx.save();
      ctx.translate(14, y + h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(`Price (${scenario.priceUnit})`, 0, 0);
      ctx.restore();
      ctx.restore();
    }
    drawPolicyBar(kind, priceNorm, isBinding, isDragging, isHovered, scenario, time) {
      const ctx = this.ctx;
      const { x, w } = this.plot;
      const barY = this.pToY(priceNorm);
      const isCeiling = kind === "ceiling";
      const activeColor = isCeiling ? "#DC2626" : "#6D28D9";
      const glowColor = isCeiling ? "rgba(220, 38, 38, 0.45)" : "rgba(109, 40, 217, 0.42)";
      const idleColor = "#64748B";
      const lineColor = isBinding ? activeColor : idleColor;
      ctx.save();
      const glowPulse = isBinding ? 0.65 + 0.35 * Math.sin(time * 4.2) : 0.35;
      ctx.strokeStyle = isBinding ? glowColor : "rgba(100, 116, 139, 0.22)";
      ctx.lineWidth = isDragging ? 11 : isHovered ? 9 : 7;
      ctx.beginPath();
      ctx.moveTo(x, barY);
      ctx.lineTo(x + w, barY);
      ctx.stroke();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = isDragging ? 3.5 : 2.8;
      if (!isBinding) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(x, barY);
      ctx.lineTo(x + w, barY);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!isBinding) {
        const nbText = `${isCeiling ? "CEILING" : "FLOOR"}: NON-BINDING (No Market Effect)`;
        ctx.font = '700 10.5px "SpaceMono", monospace';
        const tw = ctx.measureText(nbText).width;
        const pillW = tw + 16;
        const pillX = Math.max(x + 10, x + w * 0.52 - pillW * 0.5);
        const pillY = isCeiling ? barY - 25 : barY + 7;
        if (pillW < w - 16) {
          drawRoundedRect(ctx, pillX, pillY, pillW, 19, 5);
          ctx.fillStyle = "rgba(241, 245, 249, 0.96)";
          ctx.fill();
          ctx.strokeStyle = "#94A3B8";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = "#475569";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(nbText, pillX + 8, pillY + 9.5);
        }
      }
      const handleText = `${isCeiling ? "CEILING" : "FLOOR"} ${formatPrice(priceNorm, scenario)}`;
      ctx.font = '700 11px "SpaceMono", monospace';
      const textW = ctx.measureText(handleText).width;
      const handleW = textW + 30;
      const handleH = 26;
      const handleX = x + w - handleW + 8;
      const handleY = barY - handleH / 2;
      if (isBinding || isDragging || isHovered) {
        ctx.shadowColor = isBinding ? glowColor : "rgba(15, 23, 42, 0.25)";
        ctx.shadowBlur = isDragging ? 14 : 8 * glowPulse;
      }
      drawRoundedRect(ctx, handleX, handleY, handleW, handleH, 13);
      ctx.fillStyle = isBinding ? activeColor : isDragging || isHovered ? "#334155" : "#475569";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = isDragging ? 2.2 : 1.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.beginPath();
          ctx.arc(handleX + 10 + c * 4, handleY + 8 + r * 5, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(handleText, handleX + 20, barY + 0.5);
      ctx.restore();
    }
  };

  // src/main.ts
  var SAVE_KEY = "price_wedge_lab_v1";
  var audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.65,
    defaultSfxMinGapMs: 35
  });
  var audioLoaded = false;
  var bgmStarted = false;
  async function initAudio() {
    if (audioLoaded) return;
    audioLoaded = true;
    await audio.load({
      bgm: "assets/audio/bgm_lab.mp3",
      tick: "assets/audio/sfx_tick.wav",
      click: "assets/audio/sfx_click.wav",
      binding: "assets/audio/sfx_binding.wav",
      nonbinding: "assets/audio/sfx_nonbinding.wav",
      shock: "assets/audio/sfx_shock.wav",
      reset: "assets/audio/sfx_reset.wav",
      discover: "assets/audio/sfx_discover.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted && !audio.isMuted()) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
    }
  }
  function slopeToSliderValue(slope) {
    const t = (2.4 - slope) / (2.4 - 0.35);
    return Math.round(Math.max(0, Math.min(100, t * 100)));
  }
  function sliderValueToSlope(val) {
    const t = Math.max(0, Math.min(100, val)) / 100;
    return 2.4 - t * (2.4 - 0.35);
  }
  function createInitialState() {
    const scenario = SCENARIOS[0];
    return {
      screen: "title",
      scenarioId: scenario.id,
      mode: scenario.defaultMode,
      ceilingPrice: scenario.defaultCeilingNorm,
      floorPrice: scenario.defaultFloorNorm,
      demandSlope: scenario.defaultDemandSlope,
      supplySlope: scenario.defaultSupplySlope,
      shockTarget: 0,
      shockLevel: 0,
      time: 0,
      paused: false,
      muted: false,
      draggingBar: null,
      hoveredBar: null,
      discoveries: {
        nonBindingTested: false,
        bindingCeiling: false,
        bindingFloor: false,
        panicShockSqueeze: false,
        elasticityExplored: false
      },
      score: 0,
      lastToast: "",
      toastTimer: 0
    };
  }
  var PriceWedgeLabApp = class {
    state = createInitialState();
    renderer;
    canvas;
    canvasWrap;
    rafId = 0;
    lastFrameMs = 0;
    lastTickPrice = -999;
    prevStatus = "equilibrium";
    gamepadCooldown = 0;
    // Cached DOM references
    titleOverlay;
    startBtn;
    scenarioBar;
    modeBtns;
    shockBtn;
    resetBtn;
    muteBtn;
    progressEl;
    hintEl;
    toastEl;
    // Readout DOM elements
    valPrice;
    valQty;
    valGapLabel;
    valGap;
    cardGap;
    valDwl;
    valCs;
    valPs;
    // Elasticity controls
    sliderDemand;
    sliderSupply;
    valEd;
    valEs;
    badgeEd;
    badgeEs;
    fillEd;
    fillEs;
    // Margin note DOM
    noteCard;
    noteTag;
    noteHeadline;
    noteBody;
    noteFormula;
    constructor() {
      this.canvas = document.getElementById("lab-canvas");
      this.canvasWrap = document.getElementById("canvas-wrap");
      this.renderer = new GraphRenderer(this.canvas);
      this.titleOverlay = document.getElementById("title-overlay");
      this.startBtn = document.getElementById("btn-start");
      this.scenarioBar = document.getElementById("scenario-bar");
      this.modeBtns = document.querySelectorAll("[data-mode]");
      this.shockBtn = document.getElementById("btn-shock");
      this.resetBtn = document.getElementById("btn-reset");
      this.muteBtn = document.getElementById("btn-mute");
      this.progressEl = document.getElementById("lab-progress");
      this.hintEl = document.getElementById("canvas-hint");
      this.toastEl = document.getElementById("discovery-toast");
      this.valPrice = document.getElementById("val-price");
      this.valQty = document.getElementById("val-qty");
      this.valGapLabel = document.getElementById("val-gap-label");
      this.valGap = document.getElementById("val-gap");
      this.cardGap = document.getElementById("card-gap");
      this.valDwl = document.getElementById("val-dwl");
      this.valCs = document.getElementById("val-cs");
      this.valPs = document.getElementById("val-ps");
      this.sliderDemand = document.getElementById("slider-demand");
      this.sliderSupply = document.getElementById("slider-supply");
      this.valEd = document.getElementById("val-ed");
      this.valEs = document.getElementById("val-es");
      this.badgeEd = document.getElementById("badge-ed");
      this.badgeEs = document.getElementById("badge-es");
      this.fillEd = document.getElementById("fill-ed");
      this.fillEs = document.getElementById("fill-es");
      this.noteCard = document.getElementById("margin-note");
      this.noteTag = document.getElementById("note-tag");
      this.noteHeadline = document.getElementById("note-headline");
      this.noteBody = document.getElementById("note-body");
      this.noteFormula = document.getElementById("note-formula");
      this.buildScenarioButtons();
      this.bindEvents();
      this.updateDeviceHint();
      this.exposeWindowHandle();
      void loadState(SAVE_KEY, {}).then((saved) => {
        if (saved?.discoveries) {
          this.state.discoveries = { ...this.state.discoveries, ...saved.discoveries };
          this.recomputeScore();
          this.syncHud(this.getMetrics());
        }
      });
      void initAudio();
      const initialMetrics = this.getMetrics();
      this.prevStatus = initialMetrics.status;
      this.handleResize();
      this.syncControlsToState();
      this.syncHud(initialMetrics);
      void document.fonts.ready.then(() => {
        this.renderer.render(this.state, this.getMetrics(), getScenario(this.state.scenarioId));
      });
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    }
    getMetrics() {
      return computeMarketMetrics(this.state, getScenario(this.state.scenarioId));
    }
    buildScenarioButtons() {
      this.scenarioBar.innerHTML = "";
      for (const sc of SCENARIOS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scenario-pill";
        btn.dataset.scenario = sc.id;
        btn.textContent = sc.shortName;
        btn.addEventListener("click", () => {
          unlockAndStartBgm();
          this.selectScenario(sc.id);
        });
        this.scenarioBar.appendChild(btn);
      }
    }
    selectScenario(id) {
      const sc = getScenario(id);
      this.state.scenarioId = sc.id;
      this.state.mode = sc.defaultMode;
      this.state.demandSlope = sc.defaultDemandSlope;
      this.state.supplySlope = sc.defaultSupplySlope;
      this.state.ceilingPrice = sc.defaultCeilingNorm;
      this.state.floorPrice = sc.defaultFloorNorm;
      this.state.shockTarget = 0;
      this.state.shockLevel = 0;
      audio.playSfx("click", { volume: 0.55 });
      this.syncControlsToState();
      const m = this.getMetrics();
      this.prevStatus = m.status;
      this.checkDiscoveries(m, false);
      this.syncHud(m);
    }
    bindEvents() {
      const startGame = () => {
        if (this.state.screen === "playing") return;
        unlockAndStartBgm();
        this.state.screen = "playing";
        document.body.classList.remove("is-title");
        this.titleOverlay.classList.add("hidden");
        this.titleOverlay.setAttribute("aria-hidden", "true");
        this.handleResize();
        audio.playSfx("reset", { volume: 0.55 });
        const sc = getScenario(this.state.scenarioId);
        this.state.ceilingPrice = sc.defaultCeilingNorm;
        this.state.floorPrice = sc.defaultFloorNorm;
        const m = this.getMetrics();
        this.prevStatus = m.status;
        this.syncHud(m);
      };
      this.startBtn.addEventListener("click", startGame);
      this.modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          unlockAndStartBgm();
          const mode = btn.dataset.mode;
          this.state.mode = mode;
          audio.playSfx("click", { volume: 0.5 });
          this.syncControlsToState();
          const m = this.getMetrics();
          this.handleStatusTransition(m);
          this.syncHud(m);
        });
      });
      this.shockBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        this.toggleShock();
      });
      this.resetBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        this.resetToEquilibrium();
      });
      this.muteBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        const muted = audio.toggleMute();
        this.state.muted = muted;
        if (!muted && !bgmStarted) {
          bgmStarted = true;
          audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 400 });
        }
        this.muteBtn.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
        this.muteBtn.setAttribute("aria-label", muted ? "Unmute Audio" : "Mute Audio");
      });
      this.sliderDemand.addEventListener("input", () => {
        unlockAndStartBgm();
        this.state.demandSlope = sliderValueToSlope(Number(this.sliderDemand.value));
        this.markDiscovery("elasticityExplored", "Discovery: Elasticity & Wedge Impact");
        const m = this.getMetrics();
        this.syncHud(m);
      });
      this.sliderSupply.addEventListener("input", () => {
        unlockAndStartBgm();
        this.state.supplySlope = sliderValueToSlope(Number(this.sliderSupply.value));
        this.markDiscovery("elasticityExplored", "Discovery: Elasticity & Wedge Impact");
        const m = this.getMetrics();
        this.syncHud(m);
      });
      const getCanvasCoords = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state.screen !== "playing") return;
        unlockAndStartBgm();
        const { x, y } = getCanvasCoords(e);
        let hit = this.renderer.hitTestBar(x, y, this.state);
        if (!hit && this.state.mode !== "both") {
          const plot = this.renderer.getPlotRect();
          if (x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h) {
            hit = this.state.mode;
          }
        }
        if (hit) {
          this.state.draggingBar = hit;
          this.canvas.setPointerCapture(e.pointerId);
          this.updateDraggedPrice(this.renderer.yToP(y), true);
          navigator.vibrate?.(10);
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state.screen !== "playing") return;
        const { x, y } = getCanvasCoords(e);
        if (this.state.draggingBar) {
          this.updateDraggedPrice(this.renderer.yToP(y), false);
        } else {
          const hit = this.renderer.hitTestBar(x, y, this.state);
          this.state.hoveredBar = hit;
          this.canvas.style.cursor = hit ? "ns-resize" : "default";
        }
      });
      const endDrag = (e) => {
        if (!this.state.draggingBar) return;
        this.state.draggingBar = null;
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
        this.canvas.style.cursor = "default";
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
      window.addEventListener("keydown", (e) => {
        if (this.state.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            startGame();
          }
          return;
        }
        if (e.target instanceof HTMLInputElement) return;
        const step = e.shiftKey ? 0.8 : 2.5;
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          e.preventDefault();
          unlockAndStartBgm();
          this.nudgeActiveBar(step);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          e.preventDefault();
          unlockAndStartBgm();
          this.nudgeActiveBar(-step);
        } else if (e.key === "p" || e.key === "P") {
          unlockAndStartBgm();
          this.toggleShock();
        } else if (e.key === "r" || e.key === "R") {
          unlockAndStartBgm();
          this.resetToEquilibrium();
        } else if (e.key === "c" || e.key === "C") {
          unlockAndStartBgm();
          this.state.mode = "ceiling";
          this.syncControlsToState();
          this.syncHud(this.getMetrics());
        } else if (e.key === "f" || e.key === "F") {
          unlockAndStartBgm();
          this.state.mode = "floor";
          this.syncControlsToState();
          this.syncHud(this.getMetrics());
        } else if (e.key === "b" || e.key === "B") {
          unlockAndStartBgm();
          this.state.mode = "both";
          this.syncControlsToState();
          this.syncHud(this.getMetrics());
        } else if (e.key === "m" || e.key === "M") {
          this.muteBtn.click();
        }
      });
      window.addEventListener("resize", () => this.handleResize());
    }
    updateDeviceHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.hintEl.textContent = isCoarse ? "Drag the glowing policy bar up or down along the price axis" : "Drag policy bar up/down \xB7 \u2191\u2193 Arrows to fine-tune \xB7 P Panic Shock \xB7 R Reset";
    }
    updateDraggedPrice(newP, immediateClick) {
      const clamped = Math.max(6, Math.min(94, newP));
      if (this.state.draggingBar === "ceiling") {
        this.state.ceilingPrice = clamped;
      } else if (this.state.draggingBar === "floor") {
        this.state.floorPrice = clamped;
      }
      if (immediateClick || Math.abs(clamped - this.lastTickPrice) >= 2.2) {
        this.lastTickPrice = clamped;
        audio.playSfx("tick", {
          volume: 0.32,
          rate: 0.85 + clamped / 100 * 0.4
        });
      }
      const m = this.getMetrics();
      this.handleStatusTransition(m);
      this.checkDiscoveries(m, true);
      this.syncHud(m);
    }
    nudgeActiveBar(delta) {
      if (this.state.mode === "floor") {
        this.state.floorPrice = Math.max(6, Math.min(94, this.state.floorPrice + delta));
      } else {
        this.state.ceilingPrice = Math.max(6, Math.min(94, this.state.ceilingPrice + delta));
      }
      audio.playSfx("tick", { volume: 0.3 });
      const m = this.getMetrics();
      this.handleStatusTransition(m);
      this.checkDiscoveries(m, true);
      this.syncHud(m);
    }
    toggleShock() {
      this.state.shockTarget = this.state.shockTarget > 0.5 ? 0 : 1;
      audio.playSfx(this.state.shockTarget > 0.5 ? "shock" : "reset", { volume: 0.65 });
      navigator.vibrate?.(18);
      this.syncControlsToState();
      const m = this.getMetrics();
      this.syncHud(m);
    }
    resetToEquilibrium() {
      const sc = getScenario(this.state.scenarioId);
      this.state.shockTarget = 0;
      this.state.shockLevel = 0;
      this.state.demandSlope = sc.defaultDemandSlope;
      this.state.supplySlope = sc.defaultSupplySlope;
      this.state.ceilingPrice = 50;
      this.state.floorPrice = 50;
      audio.playSfx("reset", { volume: 0.55 });
      this.syncControlsToState();
      const m = this.getMetrics();
      this.prevStatus = m.status;
      this.syncHud(m);
    }
    handleStatusTransition(m) {
      if (m.status === this.prevStatus) return;
      const wasBinding = this.prevStatus === "binding-ceiling" || this.prevStatus === "binding-floor" || this.prevStatus === "deadlock";
      const isNowBinding = m.status === "binding-ceiling" || m.status === "binding-floor" || m.status === "deadlock";
      if (!wasBinding && isNowBinding) {
        audio.playSfx("binding", { volume: 0.55 });
        navigator.vibrate?.(15);
      } else if (wasBinding && !isNowBinding) {
        audio.playSfx("nonbinding", { volume: 0.45 });
      }
      this.prevStatus = m.status;
    }
    checkDiscoveries(m, userAction) {
      if (!userAction && this.state.screen !== "playing") return;
      if (m.status === "non-binding-ceiling" || m.status === "non-binding-floor" || m.status === "non-binding-both") {
        if (userAction) {
          this.markDiscovery("nonBindingTested", "Discovery: Non-Binding Control (Zero DWL)");
        }
      }
      if (m.status === "binding-ceiling" && m.shortage > 2) {
        this.markDiscovery("bindingCeiling", "Discovery: Binding Ceiling Shortage");
        if (this.state.shockLevel > 0.5) {
          this.markDiscovery("panicShockSqueeze", "Discovery: Panic Shock Shortage Spike");
        }
      }
      if (m.status === "binding-floor" && m.surplus > 2) {
        this.markDiscovery("bindingFloor", "Discovery: Binding Floor Surplus");
      }
    }
    markDiscovery(key, label) {
      if (this.state.discoveries[key]) return;
      this.state.discoveries[key] = true;
      this.recomputeScore();
      this.state.lastToast = label;
      this.state.toastTimer = 3.2;
      this.toastEl.textContent = `\u2605 ${label}`;
      this.toastEl.classList.add("visible");
      audio.playSfx("discover", { volume: 0.6 });
      void saveState(SAVE_KEY, { discoveries: this.state.discoveries });
    }
    recomputeScore() {
      const vals = Object.values(this.state.discoveries);
      const count = vals.filter(Boolean).length;
      this.state.score = count * 100;
    }
    syncControlsToState() {
      const pills = this.scenarioBar.querySelectorAll(".scenario-pill");
      pills.forEach((p) => {
        p.classList.toggle("active", p.dataset.scenario === this.state.scenarioId);
      });
      this.modeBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === this.state.mode);
      });
      const shockOn = this.state.shockTarget > 0.5;
      this.shockBtn.classList.toggle("active", shockOn);
      this.shockBtn.textContent = shockOn ? "\u26A1 Clear Panic Shock" : "\u26A1 Panic Buying Shock";
      this.sliderDemand.value = String(slopeToSliderValue(this.state.demandSlope));
      this.sliderSupply.value = String(slopeToSliderValue(this.state.supplySlope));
    }
    syncHud(m) {
      const sc = getScenario(this.state.scenarioId);
      const discCount = Object.values(this.state.discoveries).filter(Boolean).length;
      this.progressEl.textContent = `${discCount}/5 Lab Notes`;
      this.valPrice.textContent = m.status === "deadlock" ? "DEADLOCK" : formatPrice(m.marketPrice, sc);
      this.valQty.textContent = formatQty(m.qtyTransacted, sc);
      this.cardGap.classList.remove("tone-shortage", "tone-surplus", "tone-eq");
      if (m.status === "deadlock") {
        this.valGapLabel.textContent = "Market Status";
        this.valGap.textContent = "NO TRADES";
        this.cardGap.classList.add("tone-shortage");
      } else if (m.shortage > 0.2) {
        this.valGapLabel.textContent = "Shortage (Qd\u2212Qs)";
        this.valGap.textContent = formatQty(m.shortage, sc);
        this.cardGap.classList.add("tone-shortage");
      } else if (m.surplus > 0.2) {
        this.valGapLabel.textContent = "Surplus (Qs\u2212Qd)";
        this.valGap.textContent = formatQty(m.surplus, sc);
        this.cardGap.classList.add("tone-surplus");
      } else {
        this.valGapLabel.textContent = "Market Balance";
        this.valGap.textContent = "Equilibrium";
        this.cardGap.classList.add("tone-eq");
      }
      this.valDwl.textContent = formatMoneyArea(m.deadweightLoss, sc);
      this.valCs.textContent = formatMoneyArea(m.consumerSurplus, sc);
      this.valPs.textContent = formatMoneyArea(m.producerSurplus, sc);
      const edClass = classifyElasticity(m.demandElasticity);
      const esClass = classifyElasticity(m.supplyElasticity);
      this.valEd.textContent = `|Ed| ${m.demandElasticity.toFixed(2)}`;
      this.valEs.textContent = `Es ${m.supplyElasticity.toFixed(2)}`;
      this.badgeEd.textContent = edClass;
      this.badgeEs.textContent = esClass;
      this.badgeEd.dataset.kind = edClass.toLowerCase();
      this.badgeEs.dataset.kind = esClass.toLowerCase();
      this.fillEd.style.width = `${Math.min(100, Math.max(8, m.demandElasticity / 2.8 * 100))}%`;
      this.fillEs.style.width = `${Math.min(100, Math.max(8, m.supplyElasticity / 2.8 * 100))}%`;
      this.noteCard.dataset.tone = m.note.tone;
      this.noteTag.textContent = m.note.tag;
      this.noteHeadline.textContent = m.note.headline;
      this.noteBody.textContent = m.note.body;
      this.noteFormula.textContent = m.note.formula ?? "";
    }
    handleResize() {
      const rect = this.canvasWrap.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height);
        this.renderer.render(this.state, this.getMetrics(), getScenario(this.state.scenarioId));
      }
    }
    pollGamepad(dt) {
      if (this.state.screen !== "playing") return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        const axisY = pad.axes[1] ?? 0;
        const dUp = pad.buttons[12]?.pressed ? -1 : 0;
        const dDown = pad.buttons[13]?.pressed ? 1 : 0;
        const move = Math.abs(axisY) > 0.25 ? axisY : dUp + dDown;
        if (Math.abs(move) > 0.1) {
          this.nudgeActiveBar(-move * dt * 36);
        }
        if (this.gamepadCooldown > 0) {
          this.gamepadCooldown -= dt;
        } else {
          if (pad.buttons[0]?.pressed) {
            this.toggleShock();
            this.gamepadCooldown = 0.35;
          } else if (pad.buttons[1]?.pressed) {
            this.resetToEquilibrium();
            this.gamepadCooldown = 0.35;
          }
        }
        break;
      }
    }
    stepSimulation(dt) {
      this.state.time += dt;
      if (this.state.screen === "title") {
        this.state.ceilingPrice = 44 + Math.sin(this.state.time * 0.85) * 14;
      }
      const prevShock = this.state.shockLevel;
      const diff = this.state.shockTarget - this.state.shockLevel;
      if (Math.abs(diff) > 2e-3) {
        this.state.shockLevel += diff * Math.min(1, dt * 6.5);
      } else {
        this.state.shockLevel = this.state.shockTarget;
      }
      if (Math.abs(this.state.shockLevel - prevShock) > 1e-3) {
        const m = this.getMetrics();
        this.handleStatusTransition(m);
        this.checkDiscoveries(m, true);
        this.syncHud(m);
      }
      if (this.state.toastTimer > 0) {
        this.state.toastTimer -= dt;
        if (this.state.toastTimer <= 0) {
          this.toastEl.classList.remove("visible");
        }
      }
      this.pollGamepad(dt);
    }
    loop(nowMs) {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      if (!this.state.paused) {
        this.stepSimulation(dt);
      }
      const sc = getScenario(this.state.scenarioId);
      const m = this.getMetrics();
      this.renderer.render(this.state, m, sc);
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    exposeWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          const m = self.getMetrics();
          return {
            screen: self.state.screen,
            score: self.state.score,
            lives: 1,
            player: {
              scenarioId: self.state.scenarioId,
              mode: self.state.mode,
              ceilingPrice: Number(self.state.ceilingPrice.toFixed(2)),
              floorPrice: Number(self.state.floorPrice.toFixed(2)),
              shockActive: self.state.shockTarget > 0.5,
              status: m.status,
              shortage: Number(m.shortage.toFixed(2)),
              surplus: Number(m.surplus.toFixed(2)),
              deadweightLoss: Number(m.deadweightLoss.toFixed(2))
            },
            metrics: m,
            discoveries: { ...self.state.discoveries }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          const sc = getScenario(self.state.scenarioId);
          const m = self.getMetrics();
          self.syncHud(m);
          self.renderer.render(self.state, m, sc);
        },
        pause() {
          self.state.paused = true;
        },
        resume() {
          self.state.paused = false;
        },
        setPolicy(opts) {
          if (opts.scenarioId) self.selectScenario(opts.scenarioId);
          if (opts.mode) self.state.mode = opts.mode;
          if (typeof opts.ceilingPrice === "number") self.state.ceilingPrice = opts.ceilingPrice;
          if (typeof opts.floorPrice === "number") self.state.floorPrice = opts.floorPrice;
          if (typeof opts.demandSlope === "number") self.state.demandSlope = opts.demandSlope;
          if (typeof opts.supplySlope === "number") self.state.supplySlope = opts.supplySlope;
          if (typeof opts.shock === "boolean") {
            self.state.shockTarget = opts.shock ? 1 : 0;
            self.state.shockLevel = self.state.shockTarget;
          }
          self.syncControlsToState();
          const m = self.getMetrics();
          self.checkDiscoveries(m, true);
          self.syncHud(m);
          self.renderer.render(self.state, m, getScenario(self.state.scenarioId));
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new PriceWedgeLabApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuYXJpb3MudHMiLCAiLi4vc3JjL2Vjb24udHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTY2VuYXJpb0NvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0NvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdyZW50JyxcbiAgICBzaG9ydE5hbWU6ICdSZW50IENhcCcsXG4gICAgdGl0bGU6ICdVcmJhbiBBcGFydG1lbnRzJyxcbiAgICBjYXRlZ29yeTogJ0luZWxhc3RpYyBOZWNlc3NpdHknLFxuICAgIHByaWNlU2NhbGU6IDQwLCAvLyBQPTUwID0+ICQyLDAwMC9tb1xuICAgIHByaWNlRGVjaW1hbHM6IDAsXG4gICAgcHJpY2VVbml0OiAnL21vJyxcbiAgICBxdHlVbml0OiAnayBhcHRzJyxcbiAgICBkZWZhdWx0RGVtYW5kU2xvcGU6IDEuNzUsXG4gICAgZGVmYXVsdFN1cHBseVNsb3BlOiAxLjg1LFxuICAgIGRlZmF1bHRNb2RlOiAnY2VpbGluZycsXG4gICAgZGVmYXVsdENlaWxpbmdOb3JtOiAzNiwgLy8gJDEsNDQwIChiaW5kaW5nIGNlaWxpbmcgYmVsb3cgJDIsMDAwKVxuICAgIGRlZmF1bHRGbG9vck5vcm06IDY0LFxuICAgIGJsdXJiOiAnU3RlZXAgY3VydmVzIG1lYW4gaG91c2luZyBzdXBwbHkgY2Fubm90IGV4cGFuZCBxdWlja2x5XHUyMDE0YmluZGluZyByZW50IGNhcHMgdHJpZ2dlciBzaGFycCBzaG9ydGFnZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaW5zdWxpbicsXG4gICAgc2hvcnROYW1lOiAnSW5zdWxpbicsXG4gICAgdGl0bGU6ICdMaWZlLVNhdmluZyBJbnN1bGluJyxcbiAgICBjYXRlZ29yeTogJ0hpZ2hseSBJbmVsYXN0aWMgRGVtYW5kJyxcbiAgICBwcmljZVNjYWxlOiAyLCAvLyBQPTUwID0+ICQxMDAvdmlhbFxuICAgIHByaWNlRGVjaW1hbHM6IDAsXG4gICAgcHJpY2VVbml0OiAnL3ZpYWwnLFxuICAgIHF0eVVuaXQ6ICdrIHZpYWxzJyxcbiAgICBkZWZhdWx0RGVtYW5kU2xvcGU6IDIuMjUsXG4gICAgZGVmYXVsdFN1cHBseVNsb3BlOiAxLjE1LFxuICAgIGRlZmF1bHRNb2RlOiAnY2VpbGluZycsXG4gICAgZGVmYXVsdENlaWxpbmdOb3JtOiAzNCwgLy8gJDY4L3ZpYWxcbiAgICBkZWZhdWx0Rmxvb3JOb3JtOiA2NixcbiAgICBibHVyYjogJ05lYXJseSB2ZXJ0aWNhbCBkZW1hbmQgbWVhbnMgcGF0aWVudHMgbmVlZCBtZWRpY2luZSByZWdhcmRsZXNzIG9mIHByaWNlOyBjYXBzIHRyYW5zZmVyIGh1Z2Ugc3VycGx1cyBidXQgcmlzayBzdXBwbHkgc2hvcnRmYWxscy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb2ZmZWUnLFxuICAgIHNob3J0TmFtZTogJ0NvZmZlZScsXG4gICAgdGl0bGU6ICdBcnRpc2FuIENvZmZlZScsXG4gICAgY2F0ZWdvcnk6ICdFbGFzdGljIEx1eHVyeScsXG4gICAgcHJpY2VTY2FsZTogMC4xMiwgLy8gUD01MCA9PiAkNi4wMC9jdXBcbiAgICBwcmljZURlY2ltYWxzOiAyLFxuICAgIHByaWNlVW5pdDogJy9jdXAnLFxuICAgIHF0eVVuaXQ6ICdrIGN1cHMnLFxuICAgIGRlZmF1bHREZW1hbmRTbG9wZTogMC40NSxcbiAgICBkZWZhdWx0U3VwcGx5U2xvcGU6IDAuNTIsXG4gICAgZGVmYXVsdE1vZGU6ICdjZWlsaW5nJyxcbiAgICBkZWZhdWx0Q2VpbGluZ05vcm06IDQwLCAvLyAkNC44MC9jdXBcbiAgICBkZWZhdWx0Rmxvb3JOb3JtOiA2MixcbiAgICBibHVyYjogJ0ZsYXQgZWxhc3RpYyBjdXJ2ZXMgbWVhbiBzbWFsbCBwcmljZSB3ZWRnZXMgY2F1c2UgbWFzc2l2ZSBxdWFudGl0eSBkcm9wcywgaHVnZSBzaG9ydGFnZXMsIGFuZCB3aWRlIGRlYWR3ZWlnaHQgbG9zcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3aGVhdCcsXG4gICAgc2hvcnROYW1lOiAnV2hlYXQgRmxvb3InLFxuICAgIHRpdGxlOiAnQWdyaWN1bHR1cmFsIFdoZWF0JyxcbiAgICBjYXRlZ29yeTogJ1ByaWNlIFN1cHBvcnQgRmxvb3InLFxuICAgIHByaWNlU2NhbGU6IDAuMiwgLy8gUD01MCA9PiAkMTAuMDAvYnVcbiAgICBwcmljZURlY2ltYWxzOiAyLFxuICAgIHByaWNlVW5pdDogJy9idScsXG4gICAgcXR5VW5pdDogJ2sgYnUnLFxuICAgIGRlZmF1bHREZW1hbmRTbG9wZTogMC44NSxcbiAgICBkZWZhdWx0U3VwcGx5U2xvcGU6IDAuNjUsXG4gICAgZGVmYXVsdE1vZGU6ICdmbG9vcicsXG4gICAgZGVmYXVsdENlaWxpbmdOb3JtOiAzOCxcbiAgICBkZWZhdWx0Rmxvb3JOb3JtOiA2NiwgLy8gJDEzLjIwL2J1IChiaW5kaW5nIGZsb29yIGFib3ZlICQxMClcbiAgICBibHVyYjogJ1ByaWNlIGZsb29ycyBhYm92ZSBlcXVpbGlicml1bSBndWFyYW50ZWUgZmFybWVyIHJldmVudWUgcGVyIHVuaXQsIGJ1dCBsZWF2ZSB1bnNvbGQgc3VycGx1cyBncmFpbiBhbmQgZGVhZHdlaWdodCBsb3NzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2NlbmFyaW8oaWQ6IHN0cmluZyk6IFNjZW5hcmlvQ29uZmlnIHtcbiAgcmV0dXJuIFNDRU5BUklPUy5maW5kKChzKSA9PiBzLmlkID09PSBpZCkgPz8gU0NFTkFSSU9TWzBdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UHJpY2Uobm9ybVA6IG51bWJlciwgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnKTogc3RyaW5nIHtcbiAgY29uc3QgdmFsID0gTWF0aC5tYXgoMCwgbm9ybVAgKiBzY2VuYXJpby5wcmljZVNjYWxlKTtcbiAgaWYgKHNjZW5hcmlvLnByaWNlRGVjaW1hbHMgPT09IDApIHtcbiAgICByZXR1cm4gYCQke01hdGgucm91bmQodmFsKS50b0xvY2FsZVN0cmluZygnZW4tVVMnKX1gO1xuICB9XG4gIHJldHVybiBgJCR7dmFsLnRvRml4ZWQoc2NlbmFyaW8ucHJpY2VEZWNpbWFscyl9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE1vbmV5QXJlYShub3JtQXJlYTogbnVtYmVyLCBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiBzdHJpbmcge1xuICAvLyBOb3JtYWxpemVkIGFyZWEgaXMgKFBfbm9ybSAqIFFfbm9ybSkuIFJlYWwgdmFsdWUgaXMgbm9ybUFyZWEgKiBwcmljZVNjYWxlICogMSwwMDAgKHNpbmNlIHF0eSBpcyBpbiAnaycpXG4gIGNvbnN0IGRvbGxhcnMgPSBNYXRoLm1heCgwLCBub3JtQXJlYSAqIHNjZW5hcmlvLnByaWNlU2NhbGUgKiAxMDAwKTtcbiAgaWYgKGRvbGxhcnMgPj0gMV8wMDBfMDAwKSB7XG4gICAgcmV0dXJuIGAkJHsoZG9sbGFycyAvIDFfMDAwXzAwMCkudG9GaXhlZCgyKX1NYDtcbiAgfVxuICBpZiAoZG9sbGFycyA+PSAxMF8wMDApIHtcbiAgICByZXR1cm4gYCQke01hdGgucm91bmQoZG9sbGFycyAvIDEwMDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycpfWtgO1xuICB9XG4gIGlmIChkb2xsYXJzID49IDEwMDApIHtcbiAgICByZXR1cm4gYCQkeyhkb2xsYXJzIC8gMTAwMCkudG9GaXhlZCgxKX1rYDtcbiAgfVxuICByZXR1cm4gYCQke01hdGgucm91bmQoZG9sbGFycyl9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFF0eShub3JtUTogbnVtYmVyLCBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiBzdHJpbmcge1xuICByZXR1cm4gYCR7TWF0aC5tYXgoMCwgbm9ybVEpLnRvRml4ZWQoMSl9JHtzY2VuYXJpby5xdHlVbml0fWA7XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCaW5kaW5nU3RhdHVzLFxuICBMYWJTdGF0ZSxcbiAgTWFyZ2luTm90ZSxcbiAgTWFya2V0TWV0cmljcyxcbiAgUG9pbnQyRCxcbiAgU2NlbmFyaW9Db25maWcsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgZm9ybWF0UHJpY2UgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5cbmV4cG9ydCBjb25zdCBCQVNFX1EgPSA1MDtcbmV4cG9ydCBjb25zdCBCQVNFX1AgPSA1MDtcbmV4cG9ydCBjb25zdCBTSE9DS19TSElGVF9QID0gMjA7IC8vIHZlcnRpY2FsIHNoaWZ0IG9mIGRlbWFuZCBjdXJ2ZSBkdXJpbmcgcGFuaWMgYnV5aW5nXG5jb25zdCBCSU5ESU5HX0VQUyA9IDAuNjtcblxuZXhwb3J0IGZ1bmN0aW9uIGRlbWFuZFByaWNlQXRRKHE6IG51bWJlciwgZEludDogbnVtYmVyLCBiRDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIGRJbnQgLSBiRCAqIHE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzdXBwbHlQcmljZUF0UShxOiBudW1iZXIsIHNJbnQ6IG51bWJlciwgYlM6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBzSW50ICsgYlMgKiBxO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZGVtYW5kUUF0UHJpY2UocDogbnVtYmVyLCBkSW50OiBudW1iZXIsIGJEOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgoMCwgKGRJbnQgLSBwKSAvIGJEKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHN1cHBseVFBdFByaWNlKHA6IG51bWJlciwgc0ludDogbnVtYmVyLCBiUzogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KDAsIChwIC0gc0ludCkgLyBiUyk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgZXhhY3QgYXJlYSBvZiBhIDJEIHBvbHlnb24gdXNpbmcgdGhlIHNob2VsYWNlIGZvcm11bGEuXG4gKi9cbmZ1bmN0aW9uIHBvbHlnb25BcmVhKHB0czogUG9pbnQyRFtdKTogbnVtYmVyIHtcbiAgaWYgKHB0cy5sZW5ndGggPCAzKSByZXR1cm4gMDtcbiAgbGV0IHN1bSA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgYSA9IHB0c1tpXTtcbiAgICBjb25zdCBiID0gcHRzWyhpICsgMSkgJSBwdHMubGVuZ3RoXTtcbiAgICBzdW0gKz0gYS5xICogYi5wIC0gYi5xICogYS5wO1xuICB9XG4gIHJldHVybiBNYXRoLmFicyhzdW0pICogMC41O1xufVxuXG4vKipcbiAqIEJ1aWxkcyBDb25zdW1lciBTdXJwbHVzIHBvbHlnb24gZnJvbSBRPTAgdG8gUT1xTWF4IGJldHdlZW4gUF9kKFEpIGFuZCBQPXByaWNlLlxuICogQ2xhbXBzIFBfZChRKSB0byA+PSBwcmljZSBhbmQgPj0gMC5cbiAqL1xuZnVuY3Rpb24gYnVpbGRDU1BvbHkocU1heDogbnVtYmVyLCBwcmljZTogbnVtYmVyLCBkSW50OiBudW1iZXIsIGJEOiBudW1iZXIpOiBQb2ludDJEW10ge1xuICBpZiAocU1heCA8PSAwLjAxKSByZXR1cm4gW107XG4gIGNvbnN0IHBBdDAgPSBNYXRoLm1heChwcmljZSwgZEludCk7XG4gIGNvbnN0IHBBdFEgPSBNYXRoLm1heChwcmljZSwgZGVtYW5kUHJpY2VBdFEocU1heCwgZEludCwgYkQpKTtcbiAgaWYgKHBBdDAgPD0gcHJpY2UgKyAwLjAxKSByZXR1cm4gW107XG4gIGNvbnN0IHB0czogUG9pbnQyRFtdID0gW1xuICAgIHsgcTogMCwgcDogcHJpY2UgfSxcbiAgICB7IHE6IDAsIHA6IHBBdDAgfSxcbiAgICB7IHE6IHFNYXgsIHA6IHBBdFEgfSxcbiAgICB7IHE6IHFNYXgsIHA6IHByaWNlIH0sXG4gIF07XG4gIHJldHVybiBwdHM7XG59XG5cbi8qKlxuICogQnVpbGRzIFByb2R1Y2VyIFN1cnBsdXMgcG9seWdvbiBmcm9tIFE9MCB0byBRPXFNYXggYmV0d2VlbiBQPXByaWNlIGFuZCBtYXgoMCwgUF9zKFEpKS5cbiAqL1xuZnVuY3Rpb24gYnVpbGRQU1BvbHkocU1heDogbnVtYmVyLCBwcmljZTogbnVtYmVyLCBzSW50OiBudW1iZXIsIGJTOiBudW1iZXIpOiBQb2ludDJEW10ge1xuICBpZiAocU1heCA8PSAwLjAxKSByZXR1cm4gW107XG4gIGNvbnN0IHBTMCA9IHN1cHBseVByaWNlQXRRKDAsIHNJbnQsIGJTKTtcbiAgY29uc3QgcFNRID0gc3VwcGx5UHJpY2VBdFEocU1heCwgc0ludCwgYlMpO1xuICBpZiAocFMwID49IHByaWNlIC0gMC4wMSkgcmV0dXJuIFtdO1xuXG4gIGNvbnN0IHB0czogUG9pbnQyRFtdID0gW3sgcTogMCwgcDogcHJpY2UgfV07XG4gIGlmIChwUzAgPj0gMCkge1xuICAgIHB0cy5wdXNoKHsgcTogMCwgcDogcFMwIH0pO1xuICB9IGVsc2Uge1xuICAgIC8vIFN1cHBseSBjdXJ2ZSBjcm9zc2VzIFA9MCBhdCBxWmVybyA9IC1zSW50IC8gYlNcbiAgICBjb25zdCBxWmVybyA9IE1hdGgubWluKHFNYXgsIE1hdGgubWF4KDAsIC1zSW50IC8gYlMpKTtcbiAgICBwdHMucHVzaCh7IHE6IDAsIHA6IDAgfSk7XG4gICAgaWYgKHFaZXJvID4gMC4wMSkge1xuICAgICAgcHRzLnB1c2goeyBxOiBxWmVybywgcDogMCB9KTtcbiAgICB9XG4gIH1cbiAgcHRzLnB1c2goeyBxOiBxTWF4LCBwOiBNYXRoLm1heCgwLCBNYXRoLm1pbihwcmljZSwgcFNRKSkgfSk7XG4gIHB0cy5wdXNoKHsgcTogcU1heCwgcDogcHJpY2UgfSk7XG4gIHJldHVybiBwdHM7XG59XG5cbi8qKlxuICogQnVpbGRzIERlYWR3ZWlnaHQgTG9zcyB0cmlhbmdsZSBiZXR3ZWVuIFE9cVRyYW5zIGFuZCBRPXFTdGFyLlxuICovXG5mdW5jdGlvbiBidWlsZERXTFBvbHkoXG4gIHFUcmFuczogbnVtYmVyLFxuICBxU3RhcjogbnVtYmVyLFxuICBwU3RhcjogbnVtYmVyLFxuICBkSW50OiBudW1iZXIsXG4gIGJEOiBudW1iZXIsXG4gIHNJbnQ6IG51bWJlcixcbiAgYlM6IG51bWJlcixcbik6IFBvaW50MkRbXSB7XG4gIGlmIChxU3RhciAtIHFUcmFucyA8PSAwLjA1KSByZXR1cm4gW107XG4gIGNvbnN0IHBEID0gTWF0aC5tYXgoMCwgZGVtYW5kUHJpY2VBdFEocVRyYW5zLCBkSW50LCBiRCkpO1xuICBjb25zdCBwUyA9IE1hdGgubWF4KDAsIHN1cHBseVByaWNlQXRRKHFUcmFucywgc0ludCwgYlMpKTtcbiAgcmV0dXJuIFtcbiAgICB7IHE6IHFUcmFucywgcDogcEQgfSxcbiAgICB7IHE6IHFTdGFyLCBwOiBwU3RhciB9LFxuICAgIHsgcTogcVRyYW5zLCBwOiBwUyB9LFxuICBdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2xhc3NpZnlFbGFzdGljaXR5KGU6IG51bWJlcik6ICdJbmVsYXN0aWMnIHwgJ1VuaXQnIHwgJ0VsYXN0aWMnIHtcbiAgaWYgKGUgPCAwLjg1KSByZXR1cm4gJ0luZWxhc3RpYyc7XG4gIGlmIChlID4gMS4xNSkgcmV0dXJuICdFbGFzdGljJztcbiAgcmV0dXJuICdVbml0Jztcbn1cblxuZnVuY3Rpb24gYnVpbGRNYXJnaW5Ob3RlKFxuICBzdGF0dXM6IEJpbmRpbmdTdGF0dXMsXG4gIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyxcbiAgc3RhdGU6IExhYlN0YXRlLFxuICBwU3RhcjogbnVtYmVyLFxuICBkZW1hbmRFbGFzdGljaXR5OiBudW1iZXIsXG4gIHN1cHBseUVsYXN0aWNpdHk6IG51bWJlcixcbiAgc2hvcnRhZ2U6IG51bWJlcixcbiAgc3VycGx1czogbnVtYmVyLFxuKTogTWFyZ2luTm90ZSB7XG4gIGNvbnN0IHNob2NrZWQgPSBzdGF0ZS5zaG9ja0xldmVsID4gMC4yNTtcbiAgY29uc3QgYXZnRWxhc3QgPSAoZGVtYW5kRWxhc3RpY2l0eSArIHN1cHBseUVsYXN0aWNpdHkpICogMC41O1xuICBjb25zdCBlbGFzdFdvcmQgPSBhdmdFbGFzdCA8IDAuODUgPyAnaW5lbGFzdGljJyA6IGF2Z0VsYXN0ID4gMS4xNSA/ICdlbGFzdGljJyA6ICd1bml0LWVsYXN0aWMnO1xuXG4gIGlmIChzdGF0dXMgPT09ICdkZWFkbG9jaycpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGFnOiAnUE9MSUNZIENPTkZMSUNUJyxcbiAgICAgIHRvbmU6ICdkZWFkbG9jaycsXG4gICAgICBoZWFkbGluZTogJ0xlZ2FsIERlYWRsb2NrOiBGbG9vciBBYm92ZSBDZWlsaW5nJyxcbiAgICAgIGJvZHk6ICdObyB0cmFuc2FjdGlvbiBjYW4gbGVnYWxseSBzYXRpc2Z5IGJvdGggbWFuZGF0ZXMgc2ltdWx0YW5lb3VzbHkuIE1hcmtldCBxdWFudGl0eSBjb2xsYXBzZXMgdG8gemVybywgd2lwaW5nIG91dCBhbGwgQ29uc3VtZXIgYW5kIFByb2R1Y2VyIFN1cnBsdXMgaW50byB0b3RhbCBEZWFkd2VpZ2h0IExvc3MuJyxcbiAgICAgIGZvcm11bGE6ICdQX2Zsb29yID4gUF9jZWlsICBcdTIxRDIgIFFfdHJhbnNhY3RlZCA9IDAnLFxuICAgIH07XG4gIH1cblxuICBpZiAoc3RhdHVzID09PSAnYmluZGluZy1jZWlsaW5nJykge1xuICAgIGlmIChzaG9ja2VkKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0YWc6ICdQQU5JQyBTSE9DSyArIENFSUxJTkcnLFxuICAgICAgICB0b25lOiAnc2hvY2snLFxuICAgICAgICBoZWFkbGluZTogJ0RlbWFuZCBTcGlrZSBTdXBlcmNoYXJnZXMgU2hvcnRhZ2UnLFxuICAgICAgICBib2R5OiBgUGFuaWMgYnV5aW5nIHNoaWZ0ZWQgRGVtYW5kIHJpZ2h0d2FyZCAoRFx1MjA4MCBcdTIxOTIgRFx1MjA4MSksIGxpZnRpbmcgZXF1aWxpYnJpdW0gdG8gJHtmb3JtYXRQcmljZShwU3Rhciwgc2NlbmFyaW8pfS4gQmVjYXVzZSB0aGUgY2VpbGluZyBjYXBzIHByaWNlIGJlbG93IFAqLCB0aGUgc2hvcnRhZ2Ugd2lkZW5lZCB0byAke3Nob3J0YWdlLnRvRml4ZWQoMSl9JHtzY2VuYXJpby5xdHlVbml0fSB3aXRoIHNldmVyZSBEZWFkd2VpZ2h0IExvc3MuYCxcbiAgICAgICAgZm9ybXVsYTogJ1Nob3J0YWdlID0gUV9kKFBfY2VpbCkgXHUyMjEyIFFfcyhQX2NlaWwpJyxcbiAgICAgIH07XG4gICAgfVxuICAgIGNvbnN0IGVsYXN0Tm90ZSA9XG4gICAgICBhdmdFbGFzdCA+IDEuMTVcbiAgICAgICAgPyAnQmVjYXVzZSBjdXJ2ZXMgYXJlIGVsYXN0aWMgKGZsYXQpLCBldmVuIGEgbW9kZXN0IHByaWNlIGNhcCB0cmlnZ2VycyBhIHdpZGUgc2hvcnRhZ2UgYW5kIGxhcmdlIERXTCB3ZWRnZS4nXG4gICAgICAgIDogJ0JlY2F1c2UgY3VydmVzIGFyZSBpbmVsYXN0aWMgKHN0ZWVwKSwgYnV5ZXJzIHJldGFpbiBoaWdoIHdpbGxpbmduZXNzIHRvIHBheSwgY3JlYXRpbmcgaW50ZW5zZSBjb21wZXRpdGlvbiBmb3Igc2NhcmNlIHVuaXRzLic7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRhZzogJ0JJTkRJTkcgUFJJQ0UgQ0VJTElORycsXG4gICAgICB0b25lOiAnY2VpbGluZycsXG4gICAgICBoZWFkbGluZTogYENhcCBCZWxvdyBFcXVpbGlicml1bSBDcmVhdGVzIFNob3J0YWdlYCxcbiAgICAgIGJvZHk6IGBBdCAke2Zvcm1hdFByaWNlKHN0YXRlLmNlaWxpbmdQcmljZSwgc2NlbmFyaW8pfSAoYmVsb3cgUCogPSAke2Zvcm1hdFByaWNlKHBTdGFyLCBzY2VuYXJpbyl9KSwgcXVhbnRpdHkgc3VwcGxpZWQgZHJvcHMgdG8gUV9zIHdoaWxlIGJ1eWVycyB3YW50IFFfZC4gJHtlbGFzdE5vdGV9YCxcbiAgICAgIGZvcm11bGE6ICdQX2NlaWwgPCBQKiAgXHUyMUQyICBRX3QgPSBRX3MsICBTaG9ydGFnZSA9IFFfZCBcdTIyMTIgUV9zJyxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHN0YXR1cyA9PT0gJ2JpbmRpbmctZmxvb3InKSB7XG4gICAgY29uc3QgZWxhc3ROb3RlID1cbiAgICAgIGF2Z0VsYXN0ID4gMS4xNVxuICAgICAgICA/ICdXaXRoIGVsYXN0aWMgY3VydmVzLCBzZWxsZXJzIGZsb29kIHRoZSBtYXJrZXQgd2hpbGUgYnV5ZXJzIHdhbGsgYXdheSwgaW5mbGF0aW5nIHRoZSB1bnNvbGQgc3VycGx1cy4nXG4gICAgICAgIDogJ1dpdGggaW5lbGFzdGljIGN1cnZlcywgcXVhbnRpdHkgZmFsbHMgbGVzcyBzaGFycGx5LCB0cmFuc2ZlcnJpbmcgYSBsYXJnZXIgYmxvY2sgb2Ygc3VycGx1cyBmcm9tIGJ1eWVycyB0byBzZWxsZXJzLic7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRhZzogJ0JJTkRJTkcgUFJJQ0UgRkxPT1InLFxuICAgICAgdG9uZTogJ2Zsb29yJyxcbiAgICAgIGhlYWRsaW5lOiBgU3VwcG9ydCBBYm92ZSBFcXVpbGlicml1bSBDcmVhdGVzIFN1cnBsdXNgLFxuICAgICAgYm9keTogYEF0ICR7Zm9ybWF0UHJpY2Uoc3RhdGUuZmxvb3JQcmljZSwgc2NlbmFyaW8pfSAoYWJvdmUgUCogPSAke2Zvcm1hdFByaWNlKHBTdGFyLCBzY2VuYXJpbyl9KSwgcXVhbnRpdHkgZGVtYW5kZWQgZmFsbHMgdG8gUV9kIHdoaWxlIHNlbGxlcnMgcHJvZHVjZSBRX3MsIGxlYXZpbmcgJHtzdXJwbHVzLnRvRml4ZWQoMSl9JHtzY2VuYXJpby5xdHlVbml0fSB1bnNvbGQuICR7ZWxhc3ROb3RlfWAsXG4gICAgICBmb3JtdWxhOiAnUF9mbG9vciA+IFAqICBcdTIxRDIgIFFfdCA9IFFfZCwgIFN1cnBsdXMgPSBRX3MgXHUyMjEyIFFfZCcsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChzdGF0dXMgPT09ICdub24tYmluZGluZy1jZWlsaW5nJykge1xuICAgIGlmIChzaG9ja2VkKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0YWc6ICdOT04tQklORElORyBDRUlMSU5HJyxcbiAgICAgICAgdG9uZTogJ25ldXRyYWwnLFxuICAgICAgICBoZWFkbGluZTogJ0V2ZW4gQWZ0ZXIgU2hvY2ssIENlaWxpbmcgU3RheXMgQWJvdmUgUConLFxuICAgICAgICBib2R5OiBgRXF1aWxpYnJpdW0gcm9zZSB0byAke2Zvcm1hdFByaWNlKHBTdGFyLCBzY2VuYXJpbyl9LCB5ZXQgdGhlIGNlaWxpbmcgcmVtYWlucyBhYm92ZSBpdC4gRHJhZyB0aGUgY2VpbGluZyBiYXIgYmVsb3cgUCogdG8gd2F0Y2ggYSBzaG9ydGFnZSBhcHBlYXIuYCxcbiAgICAgICAgZm9ybXVsYTogJ1BfY2VpbCBcdTIyNjUgUCogIFx1MjFEMiAgRFdMID0gJDAgKE5vIEVmZmVjdCknLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHRhZzogJ05PTi1CSU5ESU5HIENFSUxJTkcnLFxuICAgICAgdG9uZTogJ25ldXRyYWwnLFxuICAgICAgaGVhZGxpbmU6ICdaZXJvIE1hcmtldCBFZmZlY3QgQWJvdmUgRXF1aWxpYnJpdW0nLFxuICAgICAgYm9keTogYEEgcHJpY2UgY2VpbGluZyBzZXQgYXQgb3IgYWJvdmUgUCogKCR7Zm9ybWF0UHJpY2UocFN0YXIsIHNjZW5hcmlvKX0pIGRvZXMgbm90IGNvbnN0cmFpbiB0cmFkZXMuIFRoZSBtYXJrZXQgY2xlYXJzIG5hdHVyYWxseSBhdCBlcXVpbGlicml1bSB3aXRoIHplcm8gRGVhZHdlaWdodCBMb3NzLiBUcnkgZHJhZ2dpbmcgaXQgYmVsb3cgUCpcdTIwMTRvciB0cmlnZ2VyIGEgUGFuaWMgU2hvY2shYCxcbiAgICAgIGZvcm11bGE6ICdQX2NlaWwgXHUyMjY1IFAqICBcdTIxRDIgIE1hcmtldCBjbGVhcnMgYXQgKFAqLCBRKiknLFxuICAgIH07XG4gIH1cblxuICBpZiAoc3RhdHVzID09PSAnbm9uLWJpbmRpbmctZmxvb3InKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRhZzogJ05PTi1CSU5ESU5HIEZMT09SJyxcbiAgICAgIHRvbmU6ICduZXV0cmFsJyxcbiAgICAgIGhlYWRsaW5lOiAnWmVybyBNYXJrZXQgRWZmZWN0IEJlbG93IEVxdWlsaWJyaXVtJyxcbiAgICAgIGJvZHk6IGBBIHByaWNlIGZsb29yIHNldCBhdCBvciBiZWxvdyBQKiAoJHtmb3JtYXRQcmljZShwU3Rhciwgc2NlbmFyaW8pfSkgYWxsb3dzIHRoZSBtYXJrZXQgdG8gdHJhZGUgZnJlZWx5IGF0IGVxdWlsaWJyaXVtIHdpdGggemVybyBEZWFkd2VpZ2h0IExvc3MuIERyYWcgdGhlIHB1cnBsZSBiYXIgYWJvdmUgUCogdG8gdGVzdCBhIGJpbmRpbmcgcHJpY2Ugc3VwcG9ydC5gLFxuICAgICAgZm9ybXVsYTogJ1BfZmxvb3IgXHUyMjY0IFAqICBcdTIxRDIgIE1hcmtldCBjbGVhcnMgYXQgKFAqLCBRKiknLFxuICAgIH07XG4gIH1cblxuICBpZiAoc3RhdHVzID09PSAnbm9uLWJpbmRpbmctYm90aCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGFnOiAnTk9OLUJJTkRJTkcgQ09SUklET1InLFxuICAgICAgdG9uZTogJ25ldXRyYWwnLFxuICAgICAgaGVhZGxpbmU6ICdFcXVpbGlicml1bSBTaXRzIFNhZmVseSBJbnNpZGUgUHJpY2UgQmFuZCcsXG4gICAgICBib2R5OiBgQm90aCBjb250cm9scyBhcmUgbm9uLWJpbmRpbmcgKFBfZmxvb3IgXHUyMjY0IFAqIFx1MjI2NCBQX2NlaWwpIGluIHRoaXMgJHtlbGFzdFdvcmR9IG1hcmtldC4gVG90YWwgd2VsZmFyZSBpcyBtYXhpbWl6ZWQgd2l0aCB6ZXJvIERlYWR3ZWlnaHQgTG9zcy5gLFxuICAgICAgZm9ybXVsYTogJ1BfZmxvb3IgXHUyMjY0IFAqIFx1MjI2NCBQX2NlaWwgIFx1MjFEMiAgRFdMID0gJDAnLFxuICAgIH07XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHRhZzogJ01BUktFVCBFUVVJTElCUklVTScsXG4gICAgdG9uZTogJ25ldXRyYWwnLFxuICAgIGhlYWRsaW5lOiBgQ2xlYXJpbmcgUHJpY2UgYXQgJHtmb3JtYXRQcmljZShwU3Rhciwgc2NlbmFyaW8pfWAsXG4gICAgYm9keTogYCR7c2NlbmFyaW8uYmx1cmJ9IERyYWcgdGhlIGdsb3dpbmcgcG9saWN5IGJhciB0byB0ZXN0IGJpbmRpbmcgdnMuIG5vbi1iaW5kaW5nIGNvbnRyb2xzLmAsXG4gICAgZm9ybXVsYTogJ1FfZChQKikgPSBRX3MoUCopICBcdTIxRDIgIFRvdGFsIFN1cnBsdXMgTWF4aW1pemVkJyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVNYXJrZXRNZXRyaWNzKHN0YXRlOiBMYWJTdGF0ZSwgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnKTogTWFya2V0TWV0cmljcyB7XG4gIGNvbnN0IGJEID0gc3RhdGUuZGVtYW5kU2xvcGU7XG4gIGNvbnN0IGJTID0gc3RhdGUuc3VwcGx5U2xvcGU7XG5cbiAgY29uc3QgYmFzZURlbWFuZEludGVyY2VwdCA9IEJBU0VfUCArIGJEICogQkFTRV9RO1xuICBjb25zdCBzdXBwbHlJbnRlcmNlcHQgPSBCQVNFX1AgLSBiUyAqIEJBU0VfUTtcbiAgY29uc3QgZGVtYW5kSW50ZXJjZXB0ID0gYmFzZURlbWFuZEludGVyY2VwdCArIHN0YXRlLnNob2NrTGV2ZWwgKiBTSE9DS19TSElGVF9QO1xuXG4gIC8vIEVxdWlsaWJyaXVtXG4gIGNvbnN0IHFTdGFyID0gTWF0aC5tYXgoMiwgTWF0aC5taW4oOTYsIChkZW1hbmRJbnRlcmNlcHQgLSBzdXBwbHlJbnRlcmNlcHQpIC8gKGJEICsgYlMpKSk7XG4gIGNvbnN0IHBTdGFyID0gTWF0aC5tYXgoMiwgTWF0aC5taW4oOTgsIHN1cHBseVByaWNlQXRRKHFTdGFyLCBzdXBwbHlJbnRlcmNlcHQsIGJTKSkpO1xuXG4gIC8vIFBvaW50IGVsYXN0aWNpdGllcyBhdCBjdXJyZW50IGVxdWlsaWJyaXVtOiB8RWR8ID0gKFAqL1EqKSAvIGJELCBFcyA9IChQKi9RKikgLyBiU1xuICBjb25zdCByYXRpbyA9IHBTdGFyIC8gTWF0aC5tYXgoMSwgcVN0YXIpO1xuICBjb25zdCBkZW1hbmRFbGFzdGljaXR5ID0gcmF0aW8gLyBiRDtcbiAgY29uc3Qgc3VwcGx5RWxhc3RpY2l0eSA9IHJhdGlvIC8gYlM7XG5cbiAgY29uc3QgaGFzQ2VpbGluZyA9IHN0YXRlLm1vZGUgPT09ICdjZWlsaW5nJyB8fCBzdGF0ZS5tb2RlID09PSAnYm90aCc7XG4gIGNvbnN0IGhhc0Zsb29yID0gc3RhdGUubW9kZSA9PT0gJ2Zsb29yJyB8fCBzdGF0ZS5tb2RlID09PSAnYm90aCc7XG5cbiAgY29uc3QgY2VpbGluZ0JpbmRpbmcgPSBoYXNDZWlsaW5nICYmIHN0YXRlLmNlaWxpbmdQcmljZSA8IHBTdGFyIC0gQklORElOR19FUFM7XG4gIGNvbnN0IGZsb29yQmluZGluZyA9IGhhc0Zsb29yICYmIHN0YXRlLmZsb29yUHJpY2UgPiBwU3RhciArIEJJTkRJTkdfRVBTO1xuICBjb25zdCBpc0RlYWRsb2NrID0gaGFzQ2VpbGluZyAmJiBoYXNGbG9vciAmJiBzdGF0ZS5mbG9vclByaWNlID4gc3RhdGUuY2VpbGluZ1ByaWNlICsgMC41O1xuXG4gIGxldCBzdGF0dXM6IEJpbmRpbmdTdGF0dXMgPSAnZXF1aWxpYnJpdW0nO1xuICBsZXQgbWFya2V0UHJpY2UgPSBwU3RhcjtcbiAgbGV0IHF0eVRyYW5zYWN0ZWQgPSBxU3RhcjtcbiAgbGV0IHF0eURlbWFuZGVkQXRDb250cm9sID0gcVN0YXI7XG4gIGxldCBxdHlTdXBwbGllZEF0Q29udHJvbCA9IHFTdGFyO1xuICBsZXQgc2hvcnRhZ2UgPSAwO1xuICBsZXQgc3VycGx1cyA9IDA7XG5cbiAgaWYgKGlzRGVhZGxvY2spIHtcbiAgICBzdGF0dXMgPSAnZGVhZGxvY2snO1xuICAgIG1hcmtldFByaWNlID0gcFN0YXI7XG4gICAgcXR5VHJhbnNhY3RlZCA9IDA7XG4gICAgcXR5RGVtYW5kZWRBdENvbnRyb2wgPSBkZW1hbmRRQXRQcmljZShzdGF0ZS5jZWlsaW5nUHJpY2UsIGRlbWFuZEludGVyY2VwdCwgYkQpO1xuICAgIHF0eVN1cHBsaWVkQXRDb250cm9sID0gc3VwcGx5UUF0UHJpY2Uoc3RhdGUuZmxvb3JQcmljZSwgc3VwcGx5SW50ZXJjZXB0LCBiUyk7XG4gIH0gZWxzZSBpZiAoY2VpbGluZ0JpbmRpbmcpIHtcbiAgICBzdGF0dXMgPSAnYmluZGluZy1jZWlsaW5nJztcbiAgICBtYXJrZXRQcmljZSA9IHN0YXRlLmNlaWxpbmdQcmljZTtcbiAgICBxdHlTdXBwbGllZEF0Q29udHJvbCA9IHN1cHBseVFBdFByaWNlKG1hcmtldFByaWNlLCBzdXBwbHlJbnRlcmNlcHQsIGJTKTtcbiAgICBxdHlEZW1hbmRlZEF0Q29udHJvbCA9IGRlbWFuZFFBdFByaWNlKG1hcmtldFByaWNlLCBkZW1hbmRJbnRlcmNlcHQsIGJEKTtcbiAgICBxdHlUcmFuc2FjdGVkID0gTWF0aC5taW4ocVN0YXIsIHF0eVN1cHBsaWVkQXRDb250cm9sKTtcbiAgICBzaG9ydGFnZSA9IE1hdGgubWF4KDAsIHF0eURlbWFuZGVkQXRDb250cm9sIC0gcXR5U3VwcGxpZWRBdENvbnRyb2wpO1xuICB9IGVsc2UgaWYgKGZsb29yQmluZGluZykge1xuICAgIHN0YXR1cyA9ICdiaW5kaW5nLWZsb29yJztcbiAgICBtYXJrZXRQcmljZSA9IHN0YXRlLmZsb29yUHJpY2U7XG4gICAgcXR5RGVtYW5kZWRBdENvbnRyb2wgPSBkZW1hbmRRQXRQcmljZShtYXJrZXRQcmljZSwgZGVtYW5kSW50ZXJjZXB0LCBiRCk7XG4gICAgcXR5U3VwcGxpZWRBdENvbnRyb2wgPSBzdXBwbHlRQXRQcmljZShtYXJrZXRQcmljZSwgc3VwcGx5SW50ZXJjZXB0LCBiUyk7XG4gICAgcXR5VHJhbnNhY3RlZCA9IE1hdGgubWluKHFTdGFyLCBxdHlEZW1hbmRlZEF0Q29udHJvbCk7XG4gICAgc3VycGx1cyA9IE1hdGgubWF4KDAsIHF0eVN1cHBsaWVkQXRDb250cm9sIC0gcXR5RGVtYW5kZWRBdENvbnRyb2wpO1xuICB9IGVsc2Uge1xuICAgIGlmIChzdGF0ZS5tb2RlID09PSAnY2VpbGluZycpIHN0YXR1cyA9ICdub24tYmluZGluZy1jZWlsaW5nJztcbiAgICBlbHNlIGlmIChzdGF0ZS5tb2RlID09PSAnZmxvb3InKSBzdGF0dXMgPSAnbm9uLWJpbmRpbmctZmxvb3InO1xuICAgIGVsc2Ugc3RhdHVzID0gJ25vbi1iaW5kaW5nLWJvdGgnO1xuICB9XG5cbiAgY29uc3QgZXFDc1BvbHkgPSBidWlsZENTUG9seShxU3RhciwgcFN0YXIsIGRlbWFuZEludGVyY2VwdCwgYkQpO1xuICBjb25zdCBlcVBzUG9seSA9IGJ1aWxkUFNQb2x5KHFTdGFyLCBwU3Rhciwgc3VwcGx5SW50ZXJjZXB0LCBiUyk7XG4gIGNvbnN0IGVxQ29uc3VtZXJTdXJwbHVzID0gcG9seWdvbkFyZWEoZXFDc1BvbHkpO1xuICBjb25zdCBlcVByb2R1Y2VyU3VycGx1cyA9IHBvbHlnb25BcmVhKGVxUHNQb2x5KTtcblxuICBjb25zdCBjc1BvbHkgPSBpc0RlYWRsb2NrID8gW10gOiBidWlsZENTUG9seShxdHlUcmFuc2FjdGVkLCBtYXJrZXRQcmljZSwgZGVtYW5kSW50ZXJjZXB0LCBiRCk7XG4gIGNvbnN0IHBzUG9seSA9IGlzRGVhZGxvY2sgPyBbXSA6IGJ1aWxkUFNQb2x5KHF0eVRyYW5zYWN0ZWQsIG1hcmtldFByaWNlLCBzdXBwbHlJbnRlcmNlcHQsIGJTKTtcbiAgY29uc3QgZHdsUG9seSA9IGlzRGVhZGxvY2tcbiAgICA/IFtcbiAgICAgICAgeyBxOiAwLCBwOiBNYXRoLm1heCgwLCBkZW1hbmRJbnRlcmNlcHQpIH0sXG4gICAgICAgIHsgcTogcVN0YXIsIHA6IHBTdGFyIH0sXG4gICAgICAgIHsgcTogMCwgcDogTWF0aC5tYXgoMCwgc3VwcGx5SW50ZXJjZXB0KSB9LFxuICAgICAgXVxuICAgIDogYnVpbGREV0xQb2x5KHF0eVRyYW5zYWN0ZWQsIHFTdGFyLCBwU3RhciwgZGVtYW5kSW50ZXJjZXB0LCBiRCwgc3VwcGx5SW50ZXJjZXB0LCBiUyk7XG5cbiAgY29uc3QgY29uc3VtZXJTdXJwbHVzID0gcG9seWdvbkFyZWEoY3NQb2x5KTtcbiAgY29uc3QgcHJvZHVjZXJTdXJwbHVzID0gcG9seWdvbkFyZWEocHNQb2x5KTtcbiAgY29uc3QgZGVhZHdlaWdodExvc3MgPSBwb2x5Z29uQXJlYShkd2xQb2x5KTtcblxuICBjb25zdCBub3RlID0gYnVpbGRNYXJnaW5Ob3RlKFxuICAgIHN0YXR1cyxcbiAgICBzY2VuYXJpbyxcbiAgICBzdGF0ZSxcbiAgICBwU3RhcixcbiAgICBkZW1hbmRFbGFzdGljaXR5LFxuICAgIHN1cHBseUVsYXN0aWNpdHksXG4gICAgc2hvcnRhZ2UsXG4gICAgc3VycGx1cyxcbiAgKTtcblxuICByZXR1cm4ge1xuICAgIGJhc2VRU3RhcjogQkFTRV9RLFxuICAgIGJhc2VQU3RhcjogQkFTRV9QLFxuICAgIHFTdGFyLFxuICAgIHBTdGFyLFxuICAgIGRlbWFuZEludGVyY2VwdCxcbiAgICBiYXNlRGVtYW5kSW50ZXJjZXB0LFxuICAgIHN1cHBseUludGVyY2VwdCxcbiAgICBkZW1hbmRTbG9wZTogYkQsXG4gICAgc3VwcGx5U2xvcGU6IGJTLFxuICAgIGRlbWFuZEVsYXN0aWNpdHksXG4gICAgc3VwcGx5RWxhc3RpY2l0eSxcbiAgICBzdGF0dXMsXG4gICAgY2VpbGluZ0JpbmRpbmcsXG4gICAgZmxvb3JCaW5kaW5nLFxuICAgIG1hcmtldFByaWNlLFxuICAgIHF0eVRyYW5zYWN0ZWQsXG4gICAgcXR5RGVtYW5kZWRBdENvbnRyb2wsXG4gICAgcXR5U3VwcGxpZWRBdENvbnRyb2wsXG4gICAgc2hvcnRhZ2UsXG4gICAgc3VycGx1cyxcbiAgICBjb25zdW1lclN1cnBsdXMsXG4gICAgcHJvZHVjZXJTdXJwbHVzLFxuICAgIGRlYWR3ZWlnaHRMb3NzLFxuICAgIGVxQ29uc3VtZXJTdXJwbHVzLFxuICAgIGVxUHJvZHVjZXJTdXJwbHVzLFxuICAgIGNzUG9seSxcbiAgICBwc1BvbHksXG4gICAgZHdsUG9seSxcbiAgICBub3RlLFxuICB9O1xufVxuIiwgImltcG9ydCB0eXBlIHsgTGFiU3RhdGUsIE1hcmtldE1ldHJpY3MsIFBvaW50MkQsIFNjZW5hcmlvQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBkZW1hbmRQcmljZUF0USwgc3VwcGx5UHJpY2VBdFEgfSBmcm9tICcuL2Vjb24nO1xuaW1wb3J0IHsgZm9ybWF0UHJpY2UgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGxvdFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmNvbnN0IE1BWF9ET01BSU4gPSAxMDA7XG5cbmZ1bmN0aW9uIGNsaXBQb2x5Z29uVG9Cb3gocHRzOiBQb2ludDJEW10sIG1pblE6IG51bWJlciwgbWF4UTogbnVtYmVyLCBtaW5QOiBudW1iZXIsIG1heFA6IG51bWJlcik6IFBvaW50MkRbXSB7XG4gIGNvbnN0IGNsaXBFZGdlID0gKFxuICAgIHBvbHk6IFBvaW50MkRbXSxcbiAgICBpbnNpZGU6IChwOiBQb2ludDJEKSA9PiBib29sZWFuLFxuICAgIGludGVyc2VjdDogKGE6IFBvaW50MkQsIGI6IFBvaW50MkQpID0+IFBvaW50MkQsXG4gICk6IFBvaW50MkRbXSA9PiB7XG4gICAgaWYgKHBvbHkubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG4gICAgY29uc3Qgb3V0OiBQb2ludDJEW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvbHkubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGN1cnIgPSBwb2x5W2ldO1xuICAgICAgY29uc3QgcHJldiA9IHBvbHlbKGkgKyBwb2x5Lmxlbmd0aCAtIDEpICUgcG9seS5sZW5ndGhdO1xuICAgICAgY29uc3QgY3VyckluID0gaW5zaWRlKGN1cnIpO1xuICAgICAgY29uc3QgcHJldkluID0gaW5zaWRlKHByZXYpO1xuICAgICAgaWYgKGN1cnJJbikge1xuICAgICAgICBpZiAoIXByZXZJbikgb3V0LnB1c2goaW50ZXJzZWN0KHByZXYsIGN1cnIpKTtcbiAgICAgICAgb3V0LnB1c2goY3Vycik7XG4gICAgICB9IGVsc2UgaWYgKHByZXZJbikge1xuICAgICAgICBvdXQucHVzaChpbnRlcnNlY3QocHJldiwgY3VycikpO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gb3V0O1xuICB9O1xuXG4gIGxldCByZXMgPSBwdHM7XG4gIHJlcyA9IGNsaXBFZGdlKFxuICAgIHJlcyxcbiAgICAocCkgPT4gcC5xID49IG1pblEsXG4gICAgKGEsIGIpID0+IHtcbiAgICAgIGNvbnN0IHQgPSAobWluUSAtIGEucSkgLyAoYi5xIC0gYS5xIHx8IDFlLTYpO1xuICAgICAgcmV0dXJuIHsgcTogbWluUSwgcDogYS5wICsgdCAqIChiLnAgLSBhLnApIH07XG4gICAgfSxcbiAgKTtcbiAgcmVzID0gY2xpcEVkZ2UoXG4gICAgcmVzLFxuICAgIChwKSA9PiBwLnEgPD0gbWF4USxcbiAgICAoYSwgYikgPT4ge1xuICAgICAgY29uc3QgdCA9IChtYXhRIC0gYS5xKSAvIChiLnEgLSBhLnEgfHwgMWUtNik7XG4gICAgICByZXR1cm4geyBxOiBtYXhRLCBwOiBhLnAgKyB0ICogKGIucCAtIGEucCkgfTtcbiAgICB9LFxuICApO1xuICByZXMgPSBjbGlwRWRnZShcbiAgICByZXMsXG4gICAgKHApID0+IHAucCA+PSBtaW5QLFxuICAgIChhLCBiKSA9PiB7XG4gICAgICBjb25zdCB0ID0gKG1pblAgLSBhLnApIC8gKGIucCAtIGEucCB8fCAxZS02KTtcbiAgICAgIHJldHVybiB7IHE6IGEucSArIHQgKiAoYi5xIC0gYS5xKSwgcDogbWluUCB9O1xuICAgIH0sXG4gICk7XG4gIHJlcyA9IGNsaXBFZGdlKFxuICAgIHJlcyxcbiAgICAocCkgPT4gcC5wIDw9IG1heFAsXG4gICAgKGEsIGIpID0+IHtcbiAgICAgIGNvbnN0IHQgPSAobWF4UCAtIGEucCkgLyAoYi5wIC0gYS5wIHx8IDFlLTYpO1xuICAgICAgcmV0dXJuIHsgcTogYS5xICsgdCAqIChiLnEgLSBhLnEpLCBwOiBtYXhQIH07XG4gICAgfSxcbiAgKTtcbiAgcmV0dXJuIHJlcztcbn1cblxuZnVuY3Rpb24gcG9seWdvbkNlbnRyb2lkKHB0czogUG9pbnQyRFtdKTogUG9pbnQyRCB8IG51bGwge1xuICBpZiAocHRzLmxlbmd0aCA8IDMpIHJldHVybiBudWxsO1xuICBsZXQgY3ggPSAwO1xuICBsZXQgY3kgPSAwO1xuICBsZXQgYXJlYTIgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IGEgPSBwdHNbaV07XG4gICAgY29uc3QgYiA9IHB0c1soaSArIDEpICUgcHRzLmxlbmd0aF07XG4gICAgY29uc3QgY3Jvc3MgPSBhLnEgKiBiLnAgLSBiLnEgKiBhLnA7XG4gICAgYXJlYTIgKz0gY3Jvc3M7XG4gICAgY3ggKz0gKGEucSArIGIucSkgKiBjcm9zcztcbiAgICBjeSArPSAoYS5wICsgYi5wKSAqIGNyb3NzO1xuICB9XG4gIGlmIChNYXRoLmFicyhhcmVhMikgPCAxZS00KSByZXR1cm4gbnVsbDtcbiAgcmV0dXJuIHsgcTogY3ggLyAoMyAqIGFyZWEyKSwgcDogY3kgLyAoMyAqIGFyZWEyKSB9O1xufVxuXG5mdW5jdGlvbiBjbGlwTGluZVRvQm94KFxuICBxMDogbnVtYmVyLFxuICBwMDogbnVtYmVyLFxuICBxMTogbnVtYmVyLFxuICBwMTogbnVtYmVyLFxuICBtaW5RID0gMCxcbiAgbWF4USA9IE1BWF9ET01BSU4sXG4gIG1pblAgPSAwLFxuICBtYXhQID0gTUFYX0RPTUFJTixcbik6IFtQb2ludDJELCBQb2ludDJEXSB8IG51bGwge1xuICAvLyBMaWFuZy1CYXJza3lcbiAgY29uc3QgZHEgPSBxMSAtIHEwO1xuICBjb25zdCBkcCA9IHAxIC0gcDA7XG4gIGxldCB0MCA9IDA7XG4gIGxldCB0MSA9IDE7XG4gIGNvbnN0IGNoZWNrczogW251bWJlciwgbnVtYmVyXVtdID0gW1xuICAgIFstZHEsIHEwIC0gbWluUV0sXG4gICAgW2RxLCBtYXhRIC0gcTBdLFxuICAgIFstZHAsIHAwIC0gbWluUF0sXG4gICAgW2RwLCBtYXhQIC0gcDBdLFxuICBdO1xuICBmb3IgKGNvbnN0IFtwLCBxXSBvZiBjaGVja3MpIHtcbiAgICBpZiAoTWF0aC5hYnMocCkgPCAxZS05KSB7XG4gICAgICBpZiAocSA8IDApIHJldHVybiBudWxsO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByID0gcSAvIHA7XG4gICAgICBpZiAocCA8IDApIHtcbiAgICAgICAgaWYgKHIgPiB0MSkgcmV0dXJuIG51bGw7XG4gICAgICAgIGlmIChyID4gdDApIHQwID0gcjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGlmIChyIDwgdDApIHJldHVybiBudWxsO1xuICAgICAgICBpZiAociA8IHQxKSB0MSA9IHI7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBbXG4gICAgeyBxOiBxMCArIHQwICogZHEsIHA6IHAwICsgdDAgKiBkcCB9LFxuICAgIHsgcTogcTAgKyB0MSAqIGRxLCBwOiBwMCArIHQxICogZHAgfSxcbiAgXTtcbn1cblxuZnVuY3Rpb24gZHJhd1JvdW5kZWRSZWN0KFxuICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIHc6IG51bWJlcixcbiAgaDogbnVtYmVyLFxuICByOiBudW1iZXIsXG4pOiB2b2lkIHtcbiAgY29uc3QgcmFkaXVzID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKHggKyByYWRpdXMsIHkpO1xuICBjdHgubGluZVRvKHggKyB3IC0gcmFkaXVzLCB5KTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHksIHggKyB3LCB5ICsgcmFkaXVzKTtcbiAgY3R4LmxpbmVUbyh4ICsgdywgeSArIGggLSByYWRpdXMpO1xuICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSArIGgsIHggKyB3IC0gcmFkaXVzLCB5ICsgaCk7XG4gIGN0eC5saW5lVG8oeCArIHJhZGl1cywgeSArIGgpO1xuICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5ICsgaCwgeCwgeSArIGggLSByYWRpdXMpO1xuICBjdHgubGluZVRvKHgsIHkgKyByYWRpdXMpO1xuICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5LCB4ICsgcmFkaXVzLCB5KTtcbiAgY3R4LmNsb3NlUGF0aCgpO1xufVxuXG5leHBvcnQgY2xhc3MgR3JhcGhSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDYwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA0NTA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBwbG90OiBQbG90UmVjdCA9IHsgeDogNzAsIHk6IDM2LCB3OiA0NjAsIGg6IDM1MCB9O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICB9XG5cbiAgcmVzaXplKGNzc1dpZHRoOiBudW1iZXIsIGNzc0hlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDI0MCwgTWF0aC5mbG9vcihjc3NXaWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjIwLCBNYXRoLmZsb29yKGNzc0hlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNDgwIHx8IHRoaXMuaGVpZ2h0IDwgMzYwO1xuICAgIGNvbnN0IHBhZExlZnQgPSBjb21wYWN0ID8gNjggOiA3NDtcbiAgICBjb25zdCBwYWRSaWdodCA9IGNvbXBhY3QgPyAyNCA6IDM0O1xuICAgIGNvbnN0IHBhZFRvcCA9IGNvbXBhY3QgPyAxOCA6IDI4O1xuICAgIGNvbnN0IHBhZEJvdHRvbSA9IGNvbXBhY3QgPyA0MiA6IDUyO1xuXG4gICAgdGhpcy5wbG90ID0ge1xuICAgICAgeDogcGFkTGVmdCxcbiAgICAgIHk6IHBhZFRvcCxcbiAgICAgIHc6IE1hdGgubWF4KDEyMCwgdGhpcy53aWR0aCAtIHBhZExlZnQgLSBwYWRSaWdodCksXG4gICAgICBoOiBNYXRoLm1heCgxMjAsIHRoaXMuaGVpZ2h0IC0gcGFkVG9wIC0gcGFkQm90dG9tKSxcbiAgICB9O1xuICB9XG5cbiAgZ2V0UGxvdFJlY3QoKTogUGxvdFJlY3Qge1xuICAgIHJldHVybiB0aGlzLnBsb3Q7XG4gIH1cblxuICBxVG9YKHE6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucGxvdC54ICsgKHEgLyBNQVhfRE9NQUlOKSAqIHRoaXMucGxvdC53O1xuICB9XG5cbiAgcFRvWShwOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnBsb3QueSArICgxIC0gcCAvIE1BWF9ET01BSU4pICogdGhpcy5wbG90Lmg7XG4gIH1cblxuICB5VG9QKHk6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3Qgbm9ybSA9ICgxIC0gKHkgLSB0aGlzLnBsb3QueSkgLyB0aGlzLnBsb3QuaCkgKiBNQVhfRE9NQUlOO1xuICAgIHJldHVybiBNYXRoLm1heCg0LCBNYXRoLm1pbig5Niwgbm9ybSkpO1xuICB9XG5cbiAgaGl0VGVzdEJhcih4OiBudW1iZXIsIHk6IG51bWJlciwgc3RhdGU6IExhYlN0YXRlKTogJ2NlaWxpbmcnIHwgJ2Zsb29yJyB8IG51bGwge1xuICAgIGlmICh4IDwgdGhpcy5wbG90LnggLSAxNiB8fCB4ID4gdGhpcy5wbG90LnggKyB0aGlzLnBsb3QudyArIDI0KSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBncmFiUmFkaXVzID0gMjQ7IC8vIDQ4cHggdmVydGljYWwgdG91Y2ggdGFyZ2V0XG5cbiAgICBjb25zdCBoYXNDZWlsaW5nID0gc3RhdGUubW9kZSA9PT0gJ2NlaWxpbmcnIHx8IHN0YXRlLm1vZGUgPT09ICdib3RoJztcbiAgICBjb25zdCBoYXNGbG9vciA9IHN0YXRlLm1vZGUgPT09ICdmbG9vcicgfHwgc3RhdGUubW9kZSA9PT0gJ2JvdGgnO1xuXG4gICAgY29uc3QgZGlzdEMgPSBoYXNDZWlsaW5nID8gTWF0aC5hYnMoeSAtIHRoaXMucFRvWShzdGF0ZS5jZWlsaW5nUHJpY2UpKSA6IEluZmluaXR5O1xuICAgIGNvbnN0IGRpc3RGID0gaGFzRmxvb3IgPyBNYXRoLmFicyh5IC0gdGhpcy5wVG9ZKHN0YXRlLmZsb29yUHJpY2UpKSA6IEluZmluaXR5O1xuXG4gICAgaWYgKGRpc3RDIDw9IGdyYWJSYWRpdXMgJiYgZGlzdEMgPD0gZGlzdEYpIHJldHVybiAnY2VpbGluZyc7XG4gICAgaWYgKGRpc3RGIDw9IGdyYWJSYWRpdXMpIHJldHVybiAnZmxvb3InO1xuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBMYWJTdGF0ZSwgbWV0cmljczogTWFya2V0TWV0cmljcywgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIDEuIFdhcm0gYXJjaGl2YWwgdGV4dGJvb2sgcGFwZXIgYmFja2Ryb3BcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGQkY4RjEnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgd2FybSBwYXBlciBjb3JuZXIgdmlnbmV0dGVcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ1LFxuICAgICAgTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4yNSxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzgsXG4gICAgKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwyNTUsMjU1LDApJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxODAsIDE2NiwgMTM4LCAwLjEzKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gdGhpcy5wbG90O1xuXG4gICAgLy8gMi4gUGxvdCBwYXBlciBzdXJmYWNlICsgY3Jpc3AgZW5naW5lZXJpbmcgZ3JpZFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGOSc7XG4gICAgY3R4LmZpbGxSZWN0KHgsIHksIHcsIGgpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTA7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSB0aGlzLnFUb1goaSAqIDEwKTtcbiAgICAgIGNvbnN0IGd5ID0gdGhpcy5wVG9ZKGkgKiAxMCk7XG4gICAgICBjb25zdCBpc01ham9yID0gaSAlIDIgPT09IDA7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFqb3IgPyAncmdiYSgxNDgsIDEzOCwgMTE4LCAwLjI4KScgOiAncmdiYSgxNDgsIDEzOCwgMTE4LCAwLjEzKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNNYWpvciA/IDEgOiAwLjc1O1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGd4LCB5KTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIHkgKyBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBneSk7XG4gICAgICBjdHgubGluZVRvKHggKyB3LCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQ2xpcHBlZCBwbG90IGludGVyaW9yOiBTdXJwbHVzIHBvbHlnb25zLCBEV0wsIGN1cnZlcywgc2hvcnRhZ2Uvc3VycGx1cyBzdHJpcGVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoeCwgeSwgdywgaCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIENvbnN1bWVyIFN1cnBsdXMgcG9seWdvbiAoc2t5IGJsdWUpXG4gICAgdGhpcy5kcmF3V2VsZmFyZVBvbHkoXG4gICAgICBtZXRyaWNzLmNzUG9seSxcbiAgICAgICdyZ2JhKDM3LCAxMzcsIDIyNCwgMC4yMyknLFxuICAgICAgJ3JnYmEoMiwgMTMyLCAxOTksIDAuNDUpJyxcbiAgICAgICdDUycsXG4gICAgICAnIzAzNjlBMScsXG4gICAgICBmYWxzZSxcbiAgICApO1xuXG4gICAgLy8gUHJvZHVjZXIgU3VycGx1cyBwb2x5Z29uIChlbWVyYWxkIHRlYWwpXG4gICAgdGhpcy5kcmF3V2VsZmFyZVBvbHkoXG4gICAgICBtZXRyaWNzLnBzUG9seSxcbiAgICAgICdyZ2JhKDE2LCAxNjgsIDEyMCwgMC4yMyknLFxuICAgICAgJ3JnYmEoNSwgMTUwLCAxMDUsIDAuNDUpJyxcbiAgICAgICdQUycsXG4gICAgICAnIzA0Nzg1NycsXG4gICAgICBmYWxzZSxcbiAgICApO1xuXG4gICAgLy8gRGVhZHdlaWdodCBMb3NzIHdlZGdlICh3YXJtIGFtYmVyL2NvcmFsIHdpdGggZGlhZ29uYWwgaGF0Y2gpXG4gICAgdGhpcy5kcmF3V2VsZmFyZVBvbHkoXG4gICAgICBtZXRyaWNzLmR3bFBvbHksXG4gICAgICAncmdiYSgyMzQsIDg4LCAxMiwgMC4zMCknLFxuICAgICAgJ3JnYmEoMTk0LCA2NSwgMTIsIDAuNzIpJyxcbiAgICAgICdEV0wnLFxuICAgICAgJyM5QTM0MTInLFxuICAgICAgdHJ1ZSxcbiAgICApO1xuXG4gICAgLy8gRXF1aWxpYnJpdW0gZGFzaGVkIGd1aWRlIGxpbmVzXG4gICAgY29uc3QgZXFYID0gdGhpcy5xVG9YKG1ldHJpY3MucVN0YXIpO1xuICAgIGNvbnN0IGVxWSA9IHRoaXMucFRvWShtZXRyaWNzLnBTdGFyKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcxLCA4NSwgMTA1LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCBlcVkpO1xuICAgIGN0eC5saW5lVG8oZXFYLCBlcVkpO1xuICAgIGN0eC5saW5lVG8oZXFYLCB5ICsgaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBWZXJ0aWNhbCB0cmFuc2FjdGVkIHF1YW50aXR5IGd1aWRlIGxpbmUgd2hlbiBiaW5kaW5nXG4gICAgaWYgKG1ldHJpY3Muc3RhdHVzID09PSAnYmluZGluZy1jZWlsaW5nJyB8fCBtZXRyaWNzLnN0YXR1cyA9PT0gJ2JpbmRpbmctZmxvb3InKSB7XG4gICAgICBjb25zdCBxdFggPSB0aGlzLnFUb1gobWV0cmljcy5xdHlUcmFuc2FjdGVkKTtcbiAgICAgIGNvbnN0IHBEID0gTWF0aC5taW4oTUFYX0RPTUFJTiwgTWF0aC5tYXgoMCwgZGVtYW5kUHJpY2VBdFEobWV0cmljcy5xdHlUcmFuc2FjdGVkLCBtZXRyaWNzLmRlbWFuZEludGVyY2VwdCwgbWV0cmljcy5kZW1hbmRTbG9wZSkpKTtcbiAgICAgIGNvbnN0IHBTID0gTWF0aC5taW4oTUFYX0RPTUFJTiwgTWF0aC5tYXgoMCwgc3VwcGx5UHJpY2VBdFEobWV0cmljcy5xdHlUcmFuc2FjdGVkLCBtZXRyaWNzLnN1cHBseUludGVyY2VwdCwgbWV0cmljcy5zdXBwbHlTbG9wZSkpKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE5NCwgNjUsIDEyLCAwLjY1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhxdFgsIHRoaXMucFRvWShNYXRoLm1heChwRCwgcFMpKSk7XG4gICAgICBjdHgubGluZVRvKHF0WCwgeSArIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBHaG9zdGVkIG9yaWdpbmFsIERlbWFuZCBjdXJ2ZSBEXHUyMDgwIGR1cmluZyBQYW5pYyBCdXlpbmcgU2hvY2tcbiAgICBpZiAoc3RhdGUuc2hvY2tMZXZlbCA+IDAuMDMpIHtcbiAgICAgIHRoaXMuZHJhd0N1cnZlKFxuICAgICAgICAwLFxuICAgICAgICBkZW1hbmRQcmljZUF0USgwLCBtZXRyaWNzLmJhc2VEZW1hbmRJbnRlcmNlcHQsIG1ldHJpY3MuZGVtYW5kU2xvcGUpLFxuICAgICAgICBNQVhfRE9NQUlOLFxuICAgICAgICBkZW1hbmRQcmljZUF0UShNQVhfRE9NQUlOLCBtZXRyaWNzLmJhc2VEZW1hbmRJbnRlcmNlcHQsIG1ldHJpY3MuZGVtYW5kU2xvcGUpLFxuICAgICAgICAncmdiYSgzNywgOTksIDIzNSwgMC4zNCknLFxuICAgICAgICAyLjIsXG4gICAgICAgIFs2LCA1XSxcbiAgICAgICAgJ0RcdTIwODAnLFxuICAgICAgICB0cnVlLFxuICAgICAgKTtcblxuICAgICAgLy8gU2hpZnQgYXJyb3cgZnJvbSBEXHUyMDgwIHRvIERcdTIwODFcbiAgICAgIGNvbnN0IGFycm93UCA9IE1hdGgubWluKDgyLCBNYXRoLm1heCgyMiwgbWV0cmljcy5wU3RhciArIDgpKTtcbiAgICAgIGNvbnN0IHFPbGQgPSAobWV0cmljcy5iYXNlRGVtYW5kSW50ZXJjZXB0IC0gYXJyb3dQKSAvIG1ldHJpY3MuZGVtYW5kU2xvcGU7XG4gICAgICBjb25zdCBxTmV3ID0gKG1ldHJpY3MuZGVtYW5kSW50ZXJjZXB0IC0gYXJyb3dQKSAvIG1ldHJpY3MuZGVtYW5kU2xvcGU7XG4gICAgICBpZiAocU9sZCA+IDYgJiYgcU5ldyA8IDk0ICYmIHFOZXcgLSBxT2xkID4gMikge1xuICAgICAgICBjb25zdCBheDAgPSB0aGlzLnFUb1gocU9sZCkgKyA2O1xuICAgICAgICBjb25zdCBheDEgPSB0aGlzLnFUb1gocU5ldykgLSA2O1xuICAgICAgICBjb25zdCBheSA9IHRoaXMucFRvWShhcnJvd1ApO1xuICAgICAgICBpZiAoYXgxIC0gYXgwID4gMTApIHtcbiAgICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjREMyNjI2JztcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNEQzI2MjYnO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5tb3ZlVG8oYXgwLCBheSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhheDEsIGF5KTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgICAgLy8gQXJyb3doZWFkXG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5tb3ZlVG8oYXgxICsgMiwgYXkpO1xuICAgICAgICAgIGN0eC5saW5lVG8oYXgxIC0gNywgYXkgLSA0LjUpO1xuICAgICAgICAgIGN0eC5saW5lVG8oYXgxIC0gNywgYXkgKyA0LjUpO1xuICAgICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgU3VwcGx5IGN1cnZlIChTKVxuICAgIHRoaXMuZHJhd0N1cnZlKFxuICAgICAgMCxcbiAgICAgIHN1cHBseVByaWNlQXRRKDAsIG1ldHJpY3Muc3VwcGx5SW50ZXJjZXB0LCBtZXRyaWNzLnN1cHBseVNsb3BlKSxcbiAgICAgIE1BWF9ET01BSU4sXG4gICAgICBzdXBwbHlQcmljZUF0UShNQVhfRE9NQUlOLCBtZXRyaWNzLnN1cHBseUludGVyY2VwdCwgbWV0cmljcy5zdXBwbHlTbG9wZSksXG4gICAgICAnIzA1OTY2OScsXG4gICAgICAzLjIsXG4gICAgICBbXSxcbiAgICAgICdTJyxcbiAgICAgIGZhbHNlLFxuICAgICk7XG5cbiAgICAvLyBBY3RpdmUgRGVtYW5kIGN1cnZlIChEIG9yIERcdTIwODEpXG4gICAgdGhpcy5kcmF3Q3VydmUoXG4gICAgICAwLFxuICAgICAgZGVtYW5kUHJpY2VBdFEoMCwgbWV0cmljcy5kZW1hbmRJbnRlcmNlcHQsIG1ldHJpY3MuZGVtYW5kU2xvcGUpLFxuICAgICAgTUFYX0RPTUFJTixcbiAgICAgIGRlbWFuZFByaWNlQXRRKE1BWF9ET01BSU4sIG1ldHJpY3MuZGVtYW5kSW50ZXJjZXB0LCBtZXRyaWNzLmRlbWFuZFNsb3BlKSxcbiAgICAgIHN0YXRlLnNob2NrTGV2ZWwgPiAwLjIgPyAnIzFENEVEOCcgOiAnIzI1NjNFQicsXG4gICAgICAzLjIsXG4gICAgICBbXSxcbiAgICAgIHN0YXRlLnNob2NrTGV2ZWwgPiAwLjIgPyAnRFx1MjA4MScgOiAnRCcsXG4gICAgICBmYWxzZSxcbiAgICApO1xuXG4gICAgLy8gUHVsc2luZyBSZWQgU2hvcnRhZ2UgV2FybmluZyBTdHJpcGUgKEJpbmRpbmcgQ2VpbGluZylcbiAgICBpZiAobWV0cmljcy5zdGF0dXMgPT09ICdiaW5kaW5nLWNlaWxpbmcnICYmIG1ldHJpY3Muc2hvcnRhZ2UgPiAwLjIpIHtcbiAgICAgIHRoaXMuZHJhd0dhcFN0cmlwZShcbiAgICAgICAgbWV0cmljcy5xdHlTdXBwbGllZEF0Q29udHJvbCxcbiAgICAgICAgbWV0cmljcy5xdHlEZW1hbmRlZEF0Q29udHJvbCxcbiAgICAgICAgbWV0cmljcy5tYXJrZXRQcmljZSxcbiAgICAgICAgJ3Nob3J0YWdlJyxcbiAgICAgICAgYFNIT1JUQUdFOiAke21ldHJpY3Muc2hvcnRhZ2UudG9GaXhlZCgxKX0ke3NjZW5hcmlvLnF0eVVuaXR9YCxcbiAgICAgICAgc3RhdGUudGltZSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gVmlvbGV0IFN1cnBsdXMgU3RyaXBlIChCaW5kaW5nIEZsb29yKVxuICAgIGlmIChtZXRyaWNzLnN0YXR1cyA9PT0gJ2JpbmRpbmctZmxvb3InICYmIG1ldHJpY3Muc3VycGx1cyA+IDAuMikge1xuICAgICAgdGhpcy5kcmF3R2FwU3RyaXBlKFxuICAgICAgICBtZXRyaWNzLnF0eURlbWFuZGVkQXRDb250cm9sLFxuICAgICAgICBtZXRyaWNzLnF0eVN1cHBsaWVkQXRDb250cm9sLFxuICAgICAgICBtZXRyaWNzLm1hcmtldFByaWNlLFxuICAgICAgICAnc3VycGx1cycsXG4gICAgICAgIGBTVVJQTFVTOiAke21ldHJpY3Muc3VycGx1cy50b0ZpeGVkKDEpfSR7c2NlbmFyaW8ucXR5VW5pdH1gLFxuICAgICAgICBzdGF0ZS50aW1lLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBFcXVpbGlicml1bSBtYXJrZXIgZG90XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhlcVgsIGVxWSwgNi41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY5JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxQjI0MzInO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNtYWxsIEUqIGxhYmVsIG5lYXIgZXF1aWxpYnJpdW1cbiAgICBjb25zdCBlcUxhYmVsWCA9IGVxWCArIDEwO1xuICAgIGNvbnN0IGVxTGFiZWxZID0gZXFZIC0gMTI7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxQjI0MzInO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnRSonLCBlcUxhYmVsWCwgZXFMYWJlbFkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpOyAvLyBFbmQgcGxvdCBjbGlwXG5cbiAgICAvLyA0LiBDcmlzcCBBeGVzICYgVGljayBNYXJrc1xuICAgIHRoaXMuZHJhd0F4ZXMobWV0cmljcywgc2NlbmFyaW8pO1xuXG4gICAgLy8gNS4gRHJhZ2dhYmxlIEdsb3dpbmcgUG9saWN5IEJhcnMgKGRyYXduIG92ZXIgcGxvdCAmIHNsaWdodGx5IHBhc3QgcmlnaHQgZWRnZSBmb3IgaGFuZGxlKVxuICAgIGNvbnN0IGhhc0NlaWxpbmcgPSBzdGF0ZS5tb2RlID09PSAnY2VpbGluZycgfHwgc3RhdGUubW9kZSA9PT0gJ2JvdGgnO1xuICAgIGNvbnN0IGhhc0Zsb29yID0gc3RhdGUubW9kZSA9PT0gJ2Zsb29yJyB8fCBzdGF0ZS5tb2RlID09PSAnYm90aCc7XG5cbiAgICBpZiAoaGFzRmxvb3IpIHtcbiAgICAgIHRoaXMuZHJhd1BvbGljeUJhcihcbiAgICAgICAgJ2Zsb29yJyxcbiAgICAgICAgc3RhdGUuZmxvb3JQcmljZSxcbiAgICAgICAgbWV0cmljcy5mbG9vckJpbmRpbmcgfHwgbWV0cmljcy5zdGF0dXMgPT09ICdkZWFkbG9jaycsXG4gICAgICAgIHN0YXRlLmRyYWdnaW5nQmFyID09PSAnZmxvb3InLFxuICAgICAgICBzdGF0ZS5ob3ZlcmVkQmFyID09PSAnZmxvb3InLFxuICAgICAgICBzY2VuYXJpbyxcbiAgICAgICAgc3RhdGUudGltZSxcbiAgICAgICk7XG4gICAgfVxuICAgIGlmIChoYXNDZWlsaW5nKSB7XG4gICAgICB0aGlzLmRyYXdQb2xpY3lCYXIoXG4gICAgICAgICdjZWlsaW5nJyxcbiAgICAgICAgc3RhdGUuY2VpbGluZ1ByaWNlLFxuICAgICAgICBtZXRyaWNzLmNlaWxpbmdCaW5kaW5nIHx8IG1ldHJpY3Muc3RhdHVzID09PSAnZGVhZGxvY2snLFxuICAgICAgICBzdGF0ZS5kcmFnZ2luZ0JhciA9PT0gJ2NlaWxpbmcnLFxuICAgICAgICBzdGF0ZS5ob3ZlcmVkQmFyID09PSAnY2VpbGluZycsXG4gICAgICAgIHNjZW5hcmlvLFxuICAgICAgICBzdGF0ZS50aW1lLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyA2LiBQYW5pYyBTaG9jayBiYWRnZSBpbnNpZGUgdG9wLWxlZnQgb2YgcGxvdCB3aGVuIGFjdGl2ZVxuICAgIGlmIChzdGF0ZS5zaG9ja0xldmVsID4gMC4xNSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC43ICsgMC4zICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDYuNSk7XG4gICAgICBjb25zdCBieCA9IHggKyAxMjtcbiAgICAgIGNvbnN0IGJ5ID0geSArIDEwO1xuICAgICAgY29uc3QgbGFiZWwgPSAnXHUyNkExIFBBTklDIEJVWUlORyBTSE9DSyAoRFx1MjA4MCBcdTIxOTIgRFx1MjA4MSknO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIGJ4LCBieSwgdHcgKyAxOCwgMjQsIDYpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIyMCwgMzgsIDM4LCAkezAuODggKyAwLjEgKiBwdWxzZX0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgYnggKyA5LCBieSArIDEyKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dlbGZhcmVQb2x5KFxuICAgIHJhd1BvbHk6IFBvaW50MkRbXSxcbiAgICBmaWxsOiBzdHJpbmcsXG4gICAgc3Ryb2tlOiBzdHJpbmcsXG4gICAgbGFiZWw6IHN0cmluZyxcbiAgICBsYWJlbENvbG9yOiBzdHJpbmcsXG4gICAgaGF0Y2hlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcG9seSA9IGNsaXBQb2x5Z29uVG9Cb3gocmF3UG9seSwgMCwgTUFYX0RPTUFJTiwgMCwgTUFYX0RPTUFJTik7XG4gICAgaWYgKHBvbHkubGVuZ3RoIDwgMykgcmV0dXJuO1xuXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb2x5Lmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IHRoaXMucVRvWChwb2x5W2ldLnEpO1xuICAgICAgY29uc3QgcHkgPSB0aGlzLnBUb1kocG9seVtpXS5wKTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBpZiAoaGF0Y2hlZCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5jbGlwKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxOTQsIDY1LCAxMiwgMC4yNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGNvbnN0IHN0ZXAgPSA5O1xuICAgICAgZm9yIChsZXQgZCA9IC10aGlzLnBsb3QuaDsgZCA8IHRoaXMucGxvdC53ICsgdGhpcy5wbG90Lmg7IGQgKz0gc3RlcCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8odGhpcy5wbG90LnggKyBkLCB0aGlzLnBsb3QueSk7XG4gICAgICAgIGN0eC5saW5lVG8odGhpcy5wbG90LnggKyBkIC0gdGhpcy5wbG90LmgsIHRoaXMucGxvdC55ICsgdGhpcy5wbG90LmgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZTtcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERyYXcgbGFiZWwgYXQgY2VudHJvaWQgaWYgcG9seWdvbiBpcyBsYXJnZSBlbm91Z2ggdmlzdWFsbHlcbiAgICBjb25zdCBjZW50cm9pZCA9IHBvbHlnb25DZW50cm9pZChwb2x5KTtcbiAgICBpZiAoY2VudHJvaWQpIHtcbiAgICAgIGxldCBtaW5YID0gSW5maW5pdHksIG1heFggPSAtSW5maW5pdHksIG1pblkgPSBJbmZpbml0eSwgbWF4WSA9IC1JbmZpbml0eTtcbiAgICAgIGZvciAoY29uc3QgcCBvZiBwb2x5KSB7XG4gICAgICAgIGNvbnN0IHN4ID0gdGhpcy5xVG9YKHAucSk7XG4gICAgICAgIGNvbnN0IHN5ID0gdGhpcy5wVG9ZKHAucCk7XG4gICAgICAgIG1pblggPSBNYXRoLm1pbihtaW5YLCBzeCk7XG4gICAgICAgIG1heFggPSBNYXRoLm1heChtYXhYLCBzeCk7XG4gICAgICAgIG1pblkgPSBNYXRoLm1pbihtaW5ZLCBzeSk7XG4gICAgICAgIG1heFkgPSBNYXRoLm1heChtYXhZLCBzeSk7XG4gICAgICB9XG4gICAgICBpZiAobWF4WCAtIG1pblggPiAyMiAmJiBtYXhZIC0gbWluWSA+IDE4KSB7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5xVG9YKGNlbnRyb2lkLnEpO1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMucFRvWShjZW50cm9pZC5wKTtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoO1xuICAgICAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCBjeCAtIHR3IC8gMiAtIDUsIGN5IC0gOSwgdHcgKyAxMCwgMTgsIDQpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTMsIDI0OSwgMC44MiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gbGFiZWxDb2xvcjtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgY3gsIGN5KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3VydmUoXG4gICAgcTA6IG51bWJlcixcbiAgICBwMDogbnVtYmVyLFxuICAgIHExOiBudW1iZXIsXG4gICAgcDE6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICAgIGRhc2g6IG51bWJlcltdLFxuICAgIHRhZzogc3RyaW5nLFxuICAgIGlzR2hvc3Q6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNsaXBwZWQgPSBjbGlwTGluZVRvQm94KHEwLCBwMCwgcTEsIHAxKTtcbiAgICBpZiAoIWNsaXBwZWQpIHJldHVybjtcbiAgICBjb25zdCBbYSwgYl0gPSBjbGlwcGVkO1xuICAgIGNvbnN0IHgwID0gdGhpcy5xVG9YKGEucSk7XG4gICAgY29uc3QgeTAgPSB0aGlzLnBUb1koYS5wKTtcbiAgICBjb25zdCB4MSA9IHRoaXMucVRvWChiLnEpO1xuICAgIGNvbnN0IHkxID0gdGhpcy5wVG9ZKGIucCk7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lV2lkdGg7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGlmIChkYXNoLmxlbmd0aCA+IDApIGN0eC5zZXRMaW5lRGFzaChkYXNoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIEVuZGNhcCBiYWRnZSBuZWFyIHJpZ2h0L3VwcGVyIGVuZCBvZiBjdXJ2ZSAocHVsbGVkIGlud2FyZCAxOHB4IHNvIGl0IG5ldmVyIGNsaXBzKVxuICAgIGNvbnN0IGR4ID0geDEgLSB4MDtcbiAgICBjb25zdCBkeSA9IHkxIC0geTA7XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgY29uc3QgaW5zZXQgPSBNYXRoLm1pbigyMCwgbGVuICogMC4yKTtcbiAgICBjb25zdCBieCA9IHgxIC0gKGR4IC8gbGVuKSAqIGluc2V0O1xuICAgIGNvbnN0IGJ5ID0geTEgLSAoZHkgLyBsZW4pICogaW5zZXQ7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGNvbnN0IHIgPSAxMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhieCwgYnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaXNHaG9zdCA/ICdyZ2JhKDI1NSwgMjUzLCAyNDksIDAuODgpJyA6IGNvbG9yO1xuICAgIGN0eC5maWxsKCk7XG4gICAgaWYgKGlzR2hvc3QpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzR2hvc3QgPyBjb2xvciA6ICcjRkZGRkZGJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCh0YWcsIGJ4LCBieSArIDAuNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2FwU3RyaXBlKFxuICAgIHFMZWZ0OiBudW1iZXIsXG4gICAgcVJpZ2h0OiBudW1iZXIsXG4gICAgcHJpY2VOb3JtOiBudW1iZXIsXG4gICAga2luZDogJ3Nob3J0YWdlJyB8ICdzdXJwbHVzJyxcbiAgICBsYWJlbDogc3RyaW5nLFxuICAgIHRpbWU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZEwgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNQVhfRE9NQUlOLCBxTGVmdCkpO1xuICAgIGNvbnN0IGNsYW1wZWRSID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUFYX0RPTUFJTiwgcVJpZ2h0KSk7XG4gICAgaWYgKGNsYW1wZWRSIC0gY2xhbXBlZEwgPCAwLjQpIHJldHVybjtcblxuICAgIGNvbnN0IHhMID0gdGhpcy5xVG9YKGNsYW1wZWRMKTtcbiAgICBjb25zdCB4UiA9IHRoaXMucVRvWChjbGFtcGVkUik7XG4gICAgY29uc3QgYmFyWSA9IHRoaXMucFRvWShwcmljZU5vcm0pO1xuICAgIGNvbnN0IGJhbmRIID0gMTg7XG4gICAgY29uc3QgaXNTaG9ydGFnZSA9IGtpbmQgPT09ICdzaG9ydGFnZSc7XG5cbiAgICAvLyBQb3NpdGlvbiBzdHJpcGUganVzdCBiZWxvdyBjZWlsaW5nIGJhciAoZm9yIHNob3J0YWdlKSBvciBqdXN0IGFib3ZlIGZsb29yIGJhciAoZm9yIHN1cnBsdXMpXG4gICAgY29uc3Qgc3RyaXBlWSA9IGlzU2hvcnRhZ2UgPyBiYXJZICsgMiA6IGJhclkgLSBiYW5kSCAtIDI7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aW1lICogKGlzU2hvcnRhZ2UgPyA2LjIgOiAzLjUpKTtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBHbG93aW5nIGJhY2tkcm9wXG4gICAgaWYgKGlzU2hvcnRhZ2UpIHtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGByZ2JhKDIzOSwgNjgsIDY4LCAkezAuMzUgKyAwLjM1ICogcHVsc2V9KWA7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyICsgNiAqIHB1bHNlO1xuICAgIH1cblxuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIHhMLCBzdHJpcGVZLCB4UiAtIHhMLCBiYW5kSCwgNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzU2hvcnRhZ2VcbiAgICAgID8gYHJnYmEoMjM5LCA2OCwgNjgsICR7MC4yOCArIDAuMjIgKiBwdWxzZX0pYFxuICAgICAgOiBgcmdiYSgxMjQsIDU4LCAyMzcsICR7MC4yMiArIDAuMTIgKiBwdWxzZX0pYDtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIEFuaW1hdGVkIGRpYWdvbmFsIGhhemFyZCBzdHJpcGVzIGNsaXBwZWQgdG8gdGhlIGdhcCBiYW5kXG4gICAgY3R4LnNhdmUoKTtcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCB4TCwgc3RyaXBlWSwgeFIgLSB4TCwgYmFuZEgsIDQpO1xuICAgIGN0eC5jbGlwKCk7XG4gICAgY29uc3Qgc3RyaXBlU3BhY2luZyA9IDEyO1xuICAgIGNvbnN0IG9mZnNldCA9ICh0aW1lICogKGlzU2hvcnRhZ2UgPyAzNCA6IDE4KSkgJSBzdHJpcGVTcGFjaW5nO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2hvcnRhZ2VcbiAgICAgID8gYHJnYmEoMjIwLCAzOCwgMzgsICR7MC41MiArIDAuMjggKiBwdWxzZX0pYFxuICAgICAgOiBgcmdiYSgxMDksIDQwLCAyMTcsIDAuNDIpYDtcbiAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgIGZvciAobGV0IHN4ID0geEwgLSBiYW5kSCAtIHN0cmlwZVNwYWNpbmcgKyBvZmZzZXQ7IHN4IDwgeFIgKyBiYW5kSCArIHN0cmlwZVNwYWNpbmc7IHN4ICs9IHN0cmlwZVNwYWNpbmcpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oc3gsIHN0cmlwZVkgKyBiYW5kSCArIDIpO1xuICAgICAgY3R4LmxpbmVUbyhzeCArIGJhbmRILCBzdHJpcGVZIC0gMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDcmlzcCBib3JkZXIgYXJvdW5kIGdhcFxuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIHhMLCBzdHJpcGVZLCB4UiAtIHhMLCBiYW5kSCwgNCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTaG9ydGFnZSA/ICcjREMyNjI2JyA6ICcjNkQyOEQ5JztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFZlcnRpY2FsIGVuZC1jYXAgZG90cyBhdCBRX3MgYW5kIFFfZCBvbiB0aGUgYmFyXG4gICAgZm9yIChjb25zdCBweCBvZiBbeEwsIHhSXSkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgYmFyWSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTaG9ydGFnZSA/ICcjREMyNjI2JyA6ICcjNkQyOEQ5JztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENhbGxvdXQgcGlsbCBjZW50ZXJlZCBvdmVyL3VuZGVyIHRoZSBnYXAgKGNsYW1wZWQgaW5zaWRlIHBsb3QpXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgY29uc3QgcGlsbFcgPSB0dyArIDE0O1xuICAgIGNvbnN0IHBpbGxIID0gMjA7XG4gICAgY29uc3QgbWlkWCA9ICh4TCArIHhSKSAqIDAuNTtcbiAgICBjb25zdCBwaWxsWCA9IE1hdGgubWF4KHRoaXMucGxvdC54ICsgNiwgTWF0aC5taW4odGhpcy5wbG90LnggKyB0aGlzLnBsb3QudyAtIHBpbGxXIC0gNiwgbWlkWCAtIHBpbGxXIC8gMikpO1xuICAgIGNvbnN0IHBpbGxZID0gaXNTaG9ydGFnZVxuICAgICAgPyBNYXRoLm1pbih0aGlzLnBsb3QueSArIHRoaXMucGxvdC5oIC0gcGlsbEggLSA0LCBzdHJpcGVZICsgYmFuZEggKyA0KVxuICAgICAgOiBNYXRoLm1heCh0aGlzLnBsb3QueSArIDQsIHN0cmlwZVkgLSBwaWxsSCAtIDQpO1xuXG4gICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgcGlsbFgsIHBpbGxZLCBwaWxsVywgcGlsbEgsIDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBpc1Nob3J0YWdlID8gJyNCOTFDMUMnIDogJyM1QjIxQjYnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcGlsbFggKyBwaWxsVyAvIDIsIHBpbGxZICsgcGlsbEggLyAyICsgMC41KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBeGVzKG1ldHJpY3M6IE1hcmtldE1ldHJpY3MsIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gdGhpcy5wbG90O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNDgwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTaGFycCB0ZXh0Ym9vayBheGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxQjI0MzInO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIHkpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIGgpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdWJ0bGUgdG9wL3JpZ2h0IGJvcmRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI3LCAzNiwgNTAsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5KTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRXF1aWxpYnJpdW0gUCogYW5kIFEqIGF4aXMgY29vcmRpbmF0ZXNcbiAgICBjb25zdCBlcVggPSB0aGlzLnFUb1gobWV0cmljcy5xU3Rhcik7XG4gICAgY29uc3QgZXFZID0gdGhpcy5wVG9ZKG1ldHJpY3MucFN0YXIpO1xuXG4gICAgLy8gVGlja3NcbiAgICBjdHguZm9udCA9IGAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNTU2MDcwJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDU7IGkrKykge1xuICAgICAgY29uc3QgdmFsID0gaSAqIDIwO1xuICAgICAgLy8gWS1heGlzIHRpY2tzIChQcmljZSlcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5wVG9ZKHZhbCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFCMjQzMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4IC0gNSwgcHkpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBweSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmIChNYXRoLmFicyhweSAtIGVxWSkgPiAxNCkge1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoZm9ybWF0UHJpY2UodmFsLCBzY2VuYXJpbyksIHggLSA5LCBweSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFgtYXhpcyB0aWNrcyAoUXVhbnRpdHkpXG4gICAgICBjb25zdCBxeCA9IHRoaXMucVRvWCh2YWwpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhxeCwgeSArIGgpO1xuICAgICAgY3R4LmxpbmVUbyhxeCwgeSArIGggKyA1KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgaWYgKE1hdGguYWJzKHF4IC0gZXFYKSA+IDE4KSB7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgICBjdHguZmlsbFRleHQoYCR7dmFsfWtgLCBxeCwgeSArIGggKyA4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFcXVpbGlicml1bSBQKiBhbmQgUSogYXhpcyBtYXJrZXJzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcblxuICAgIC8vIFAqIHBpbGwgb24gWS1heGlzXG4gICAgY29uc3QgcFN0YXJUZXh0ID0gJ1AqJztcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCB4IC0gMjgsIGVxWSAtIDgsIDIyLCAxNiwgNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUIyNDMyJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGOSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQocFN0YXJUZXh0LCB4IC0gMTcsIGVxWSArIDAuNSk7XG5cbiAgICAvLyBRKiBwaWxsIG9uIFgtYXhpc1xuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIGVxWCAtIDExLCB5ICsgaCArIDQsIDIyLCAxNiwgNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUIyNDMyJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGOSc7XG4gICAgY3R4LmZpbGxUZXh0KCdRKicsIGVxWCwgeSArIGggKyAxMi41KTtcblxuICAgIC8vIEF4aXMgdGl0bGVzXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTJ9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUIyNDMyJztcblxuICAgIC8vIFgtYXhpcyB0aXRsZVxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KGBRdWFudGl0eSAoJHtzY2VuYXJpby5xdHlVbml0fSlgLCB4ICsgdyAvIDIsIHRoaXMuaGVpZ2h0IC0gNik7XG5cbiAgICAvLyBZLWF4aXMgdGl0bGUgKHJvdGF0ZWQpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKDE0LCB5ICsgaCAvIDIpO1xuICAgIGN0eC5yb3RhdGUoLU1hdGguUEkgLyAyKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dChgUHJpY2UgKCR7c2NlbmFyaW8ucHJpY2VVbml0fSlgLCAwLCAwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BvbGljeUJhcihcbiAgICBraW5kOiAnY2VpbGluZycgfCAnZmxvb3InLFxuICAgIHByaWNlTm9ybTogbnVtYmVyLFxuICAgIGlzQmluZGluZzogYm9vbGVhbixcbiAgICBpc0RyYWdnaW5nOiBib29sZWFuLFxuICAgIGlzSG92ZXJlZDogYm9vbGVhbixcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICAgdGltZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB7IHgsIHcgfSA9IHRoaXMucGxvdDtcbiAgICBjb25zdCBiYXJZID0gdGhpcy5wVG9ZKHByaWNlTm9ybSk7XG4gICAgY29uc3QgaXNDZWlsaW5nID0ga2luZCA9PT0gJ2NlaWxpbmcnO1xuXG4gICAgY29uc3QgYWN0aXZlQ29sb3IgPSBpc0NlaWxpbmcgPyAnI0RDMjYyNicgOiAnIzZEMjhEOSc7XG4gICAgY29uc3QgZ2xvd0NvbG9yID0gaXNDZWlsaW5nID8gJ3JnYmEoMjIwLCAzOCwgMzgsIDAuNDUpJyA6ICdyZ2JhKDEwOSwgNDAsIDIxNywgMC40MiknO1xuICAgIGNvbnN0IGlkbGVDb2xvciA9ICcjNjQ3NDhCJztcbiAgICBjb25zdCBsaW5lQ29sb3IgPSBpc0JpbmRpbmcgPyBhY3RpdmVDb2xvciA6IGlkbGVDb2xvcjtcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBHbG93aW5nIGF1cmEgYmVoaW5kIGJhclxuICAgIGNvbnN0IGdsb3dQdWxzZSA9IGlzQmluZGluZyA/IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGltZSAqIDQuMikgOiAwLjM1O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQmluZGluZyA/IGdsb3dDb2xvciA6ICdyZ2JhKDEwMCwgMTE2LCAxMzksIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gaXNEcmFnZ2luZyA/IDExIDogaXNIb3ZlcmVkID8gOSA6IDc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCwgYmFyWSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdywgYmFyWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWFpbiBwb2xpY3kgYmFyIGxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBsaW5lQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzRHJhZ2dpbmcgPyAzLjUgOiAyLjg7XG4gICAgaWYgKCFpc0JpbmRpbmcpIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIGJhclkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIGJhclkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gTm9uLWJpbmRpbmcgc3RhdHVzIHBpbGwgKHBvc2l0aW9uZWQgcmlnaHQtb2YtY2VudGVyIHRvIGF2b2lkIENTL1BTIGxhYmVscylcbiAgICBpZiAoIWlzQmluZGluZykge1xuICAgICAgY29uc3QgbmJUZXh0ID0gYCR7aXNDZWlsaW5nID8gJ0NFSUxJTkcnIDogJ0ZMT09SJ306IE5PTi1CSU5ESU5HIChObyBNYXJrZXQgRWZmZWN0KWA7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTAuNXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChuYlRleHQpLndpZHRoO1xuICAgICAgY29uc3QgcGlsbFcgPSB0dyArIDE2O1xuICAgICAgY29uc3QgcGlsbFggPSBNYXRoLm1heCh4ICsgMTAsIHggKyB3ICogMC41MiAtIHBpbGxXICogMC41KTtcbiAgICAgIGNvbnN0IHBpbGxZID0gaXNDZWlsaW5nID8gYmFyWSAtIDI1IDogYmFyWSArIDc7XG4gICAgICBpZiAocGlsbFcgPCB3IC0gMTYpIHtcbiAgICAgICAgZHJhd1JvdW5kZWRSZWN0KGN0eCwgcGlsbFgsIHBpbGxZLCBwaWxsVywgMTksIDUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQxLCAyNDUsIDI0OSwgMC45NiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzk0QTNCOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNDc1NTY5JztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQobmJUZXh0LCBwaWxsWCArIDgsIHBpbGxZICsgOS41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUYWN0aWxlIGRyYWdnYWJsZSBwaWxsIGhhbmRsZSBvbiB0aGUgcmlnaHQgc2lkZSBvZiB0aGUgYmFyXG4gICAgY29uc3QgaGFuZGxlVGV4dCA9IGAke2lzQ2VpbGluZyA/ICdDRUlMSU5HJyA6ICdGTE9PUid9ICR7Zm9ybWF0UHJpY2UocHJpY2VOb3JtLCBzY2VuYXJpbyl9YDtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGNvbnN0IHRleHRXID0gY3R4Lm1lYXN1cmVUZXh0KGhhbmRsZVRleHQpLndpZHRoO1xuICAgIGNvbnN0IGhhbmRsZVcgPSB0ZXh0VyArIDMwO1xuICAgIGNvbnN0IGhhbmRsZUggPSAyNjtcbiAgICBjb25zdCBoYW5kbGVYID0geCArIHcgLSBoYW5kbGVXICsgODtcbiAgICBjb25zdCBoYW5kbGVZID0gYmFyWSAtIGhhbmRsZUggLyAyO1xuXG4gICAgaWYgKGlzQmluZGluZyB8fCBpc0RyYWdnaW5nIHx8IGlzSG92ZXJlZCkge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gaXNCaW5kaW5nID8gZ2xvd0NvbG9yIDogJ3JnYmEoMTUsIDIzLCA0MiwgMC4yNSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0RyYWdnaW5nID8gMTQgOiA4ICogZ2xvd1B1bHNlO1xuICAgIH1cblxuICAgIGRyYXdSb3VuZGVkUmVjdChjdHgsIGhhbmRsZVgsIGhhbmRsZVksIGhhbmRsZVcsIGhhbmRsZUgsIDEzKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaXNCaW5kaW5nID8gYWN0aXZlQ29sb3IgOiBpc0RyYWdnaW5nIHx8IGlzSG92ZXJlZCA/ICcjMzM0MTU1JyA6ICcjNDc1NTY5JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHgubGluZVdpZHRoID0gaXNEcmFnZ2luZyA/IDIuMiA6IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHcmlwIGRvdHMgKDJ4MyB0YWN0aWxlIGRvdHMgb24gbGVmdCBvZiBoYW5kbGUpXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuODUpJztcbiAgICBmb3IgKGxldCByID0gMDsgciA8IDM7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCAyOyBjKyspIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGhhbmRsZVggKyAxMCArIGMgKiA0LCBoYW5kbGVZICsgOCArIHIgKiA1LCAxLjE1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGFiZWwgdGV4dFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGhhbmRsZVRleHQsIGhhbmRsZVggKyAyMCwgYmFyWSArIDAuNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IEJpbmRpbmdTdGF0dXMsIExhYlN0YXRlLCBNYXJrZXRNZXRyaWNzLCBQb2xpY3lNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBTQ0VOQVJJT1MsIGZvcm1hdE1vbmV5QXJlYSwgZm9ybWF0UHJpY2UsIGZvcm1hdFF0eSwgZ2V0U2NlbmFyaW8gfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBjbGFzc2lmeUVsYXN0aWNpdHksIGNvbXB1dGVNYXJrZXRNZXRyaWNzIH0gZnJvbSAnLi9lY29uJztcbmltcG9ydCB7IEdyYXBoUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcblxuY29uc3QgU0FWRV9LRVkgPSAncHJpY2Vfd2VkZ2VfbGFiX3YxJztcblxuY29uc3QgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gIGJnbVZvbHVtZTogMC4yOCxcbiAgc2Z4Vm9sdW1lOiAwLjY1LFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxufSk7XG5cbmxldCBhdWRpb0xvYWRlZCA9IGZhbHNlO1xubGV0IGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuYXN5bmMgZnVuY3Rpb24gaW5pdEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoYXVkaW9Mb2FkZWQpIHJldHVybjtcbiAgYXVkaW9Mb2FkZWQgPSB0cnVlO1xuICBhd2FpdCBhdWRpby5sb2FkKHtcbiAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICBiaW5kaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF9iaW5kaW5nLndhdicsXG4gICAgbm9uYmluZGluZzogJ2Fzc2V0cy9hdWRpby9zZnhfbm9uYmluZGluZy53YXYnLFxuICAgIHNob2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaG9jay53YXYnLFxuICAgIHJlc2V0OiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXNldC53YXYnLFxuICAgIGRpc2NvdmVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNjb3Zlci53YXYnLFxuICB9KTtcbn1cblxuZnVuY3Rpb24gdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gIGF1ZGlvLnVubG9jaygpO1xuICBpZiAoIWJnbVN0YXJ0ZWQgJiYgIWF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxufVxuXG5mdW5jdGlvbiBzbG9wZVRvU2xpZGVyVmFsdWUoc2xvcGU6IG51bWJlcik6IG51bWJlciB7XG4gIC8vIFNsaWRlciAwLi4xMDA6IGxlZnQgKDApID0gdmVyeSBpbmVsYXN0aWMgKHNsb3BlIDIuNCksIHJpZ2h0ICgxMDApID0gdmVyeSBlbGFzdGljIChzbG9wZSAwLjM1KVxuICBjb25zdCB0ID0gKDIuNCAtIHNsb3BlKSAvICgyLjQgLSAwLjM1KTtcbiAgcmV0dXJuIE1hdGgucm91bmQoTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0ICogMTAwKSkpO1xufVxuXG5mdW5jdGlvbiBzbGlkZXJWYWx1ZVRvU2xvcGUodmFsOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB2YWwpKSAvIDEwMDtcbiAgcmV0dXJuIDIuNCAtIHQgKiAoMi40IC0gMC4zNSk7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdGF0ZSgpOiBMYWJTdGF0ZSB7XG4gIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TWzBdO1xuICByZXR1cm4ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICBzY2VuYXJpb0lkOiBzY2VuYXJpby5pZCxcbiAgICBtb2RlOiBzY2VuYXJpby5kZWZhdWx0TW9kZSxcbiAgICBjZWlsaW5nUHJpY2U6IHNjZW5hcmlvLmRlZmF1bHRDZWlsaW5nTm9ybSxcbiAgICBmbG9vclByaWNlOiBzY2VuYXJpby5kZWZhdWx0Rmxvb3JOb3JtLFxuICAgIGRlbWFuZFNsb3BlOiBzY2VuYXJpby5kZWZhdWx0RGVtYW5kU2xvcGUsXG4gICAgc3VwcGx5U2xvcGU6IHNjZW5hcmlvLmRlZmF1bHRTdXBwbHlTbG9wZSxcbiAgICBzaG9ja1RhcmdldDogMCxcbiAgICBzaG9ja0xldmVsOiAwLFxuICAgIHRpbWU6IDAsXG4gICAgcGF1c2VkOiBmYWxzZSxcbiAgICBtdXRlZDogZmFsc2UsXG4gICAgZHJhZ2dpbmdCYXI6IG51bGwsXG4gICAgaG92ZXJlZEJhcjogbnVsbCxcbiAgICBkaXNjb3Zlcmllczoge1xuICAgICAgbm9uQmluZGluZ1Rlc3RlZDogZmFsc2UsXG4gICAgICBiaW5kaW5nQ2VpbGluZzogZmFsc2UsXG4gICAgICBiaW5kaW5nRmxvb3I6IGZhbHNlLFxuICAgICAgcGFuaWNTaG9ja1NxdWVlemU6IGZhbHNlLFxuICAgICAgZWxhc3RpY2l0eUV4cGxvcmVkOiBmYWxzZSxcbiAgICB9LFxuICAgIHNjb3JlOiAwLFxuICAgIGxhc3RUb2FzdDogJycsXG4gICAgdG9hc3RUaW1lcjogMCxcbiAgfTtcbn1cblxuY2xhc3MgUHJpY2VXZWRnZUxhYkFwcCB7XG4gIHByaXZhdGUgc3RhdGU6IExhYlN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gIHByaXZhdGUgcmVuZGVyZXI6IEdyYXBoUmVuZGVyZXI7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjYW52YXNXcmFwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIGxhc3RUaWNrUHJpY2UgPSAtOTk5O1xuICBwcml2YXRlIHByZXZTdGF0dXM6IEJpbmRpbmdTdGF0dXMgPSAnZXF1aWxpYnJpdW0nO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmFyaW9CYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGVCdG5zOiBOb2RlTGlzdE9mPEhUTUxCdXR0b25FbGVtZW50PjtcbiAgcHJpdmF0ZSBzaG9ja0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzZXRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHByb2dyZXNzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhpbnRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RFbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gUmVhZG91dCBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB2YWxQcmljZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUXR5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxHYXBMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsR2FwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkR2FwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxEd2w6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbENzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxQczogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gRWxhc3RpY2l0eSBjb250cm9sc1xuICBwcml2YXRlIHNsaWRlckRlbWFuZDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJTdXBwbHk6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsRWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYWRnZUVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYWRnZUVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmaWxsRWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZpbGxFczogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gTWFyZ2luIG5vdGUgRE9NXG4gIHByaXZhdGUgbm90ZUNhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5vdGVUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5vdGVIZWFkbGluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbm90ZUJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5vdGVGb3JtdWxhOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYWItY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5jYW52YXNXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbnZhcy13cmFwJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBHcmFwaFJlbmRlcmVyKHRoaXMuY2FudmFzKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc2NlbmFyaW9CYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NlbmFyaW8tYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5tb2RlQnRucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1tb2RlXScpO1xuICAgIHRoaXMuc2hvY2tCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNob2NrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXNldEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnByb2dyZXNzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGFiLXByb2dyZXNzJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5oaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FudmFzLWhpbnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzY292ZXJ5LXRvYXN0JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICB0aGlzLnZhbFByaWNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wcmljZScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudmFsUXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1xdHknKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnZhbEdhcExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1nYXAtbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnZhbEdhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZ2FwJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5jYXJkR2FwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtZ2FwJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy52YWxEd2wgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWR3bCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudmFsQ3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWNzJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy52YWxQcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcHMnKSBhcyBIVE1MRWxlbWVudDtcblxuICAgIHRoaXMuc2xpZGVyRGVtYW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1kZW1hbmQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2xpZGVyU3VwcGx5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1zdXBwbHknKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMudmFsRWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy52YWxFcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJhZGdlRWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFkZ2UtZWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJhZGdlRXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFkZ2UtZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmZpbGxFZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaWxsLWVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5maWxsRXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmlsbC1lcycpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5ub3RlQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXJnaW4tbm90ZScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubm90ZVRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3RlLXRhZycpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubm90ZUhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGUtaGVhZGxpbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm5vdGVCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGUtYm9keScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubm90ZUZvcm11bGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZS1mb3JtdWxhJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICB0aGlzLmJ1aWxkU2NlbmFyaW9CdXR0b25zKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVEZXZpY2VIaW50KCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgZGlzY292ZXJpZXNcbiAgICB2b2lkIGxvYWRTdGF0ZTx7IGRpc2NvdmVyaWVzPzogUGFydGlhbDxMYWJTdGF0ZVsnZGlzY292ZXJpZXMnXT4gfT4oU0FWRV9LRVksIHt9KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKHNhdmVkPy5kaXNjb3Zlcmllcykge1xuICAgICAgICB0aGlzLnN0YXRlLmRpc2NvdmVyaWVzID0geyAuLi50aGlzLnN0YXRlLmRpc2NvdmVyaWVzLCAuLi5zYXZlZC5kaXNjb3ZlcmllcyB9O1xuICAgICAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmdldE1ldHJpY3MoKSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB2b2lkIGluaXRBdWRpbygpO1xuXG4gICAgY29uc3QgaW5pdGlhbE1ldHJpY3MgPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICB0aGlzLnByZXZTdGF0dXMgPSBpbml0aWFsTWV0cmljcy5zdGF0dXM7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnN5bmNDb250cm9sc1RvU3RhdGUoKTtcbiAgICB0aGlzLnN5bmNIdWQoaW5pdGlhbE1ldHJpY3MpO1xuXG4gICAgLy8gV2FpdCBmb3Igb2ZmbGluZSBmb250cyB0aGVuIHJlbmRlciBjcmlzcCB0ZXh0XG4gICAgdm9pZCBkb2N1bWVudC5mb250cy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc3RhdGUsIHRoaXMuZ2V0TWV0cmljcygpLCBnZXRTY2VuYXJpbyh0aGlzLnN0YXRlLnNjZW5hcmlvSWQpKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChub3cpID0+IHRoaXMubG9vcChub3cpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TWV0cmljcygpOiBNYXJrZXRNZXRyaWNzIHtcbiAgICByZXR1cm4gY29tcHV0ZU1hcmtldE1ldHJpY3ModGhpcy5zdGF0ZSwgZ2V0U2NlbmFyaW8odGhpcy5zdGF0ZS5zY2VuYXJpb0lkKSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2NlbmFyaW9CdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW9CYXIuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzYyBvZiBTQ0VOQVJJT1MpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc2NlbmFyaW8tcGlsbCc7XG4gICAgICBidG4uZGF0YXNldC5zY2VuYXJpbyA9IHNjLmlkO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gc2Muc2hvcnROYW1lO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdFNjZW5hcmlvKHNjLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zY2VuYXJpb0Jhci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0U2NlbmFyaW8oaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gZ2V0U2NlbmFyaW8oaWQpO1xuICAgIHRoaXMuc3RhdGUuc2NlbmFyaW9JZCA9IHNjLmlkO1xuICAgIHRoaXMuc3RhdGUubW9kZSA9IHNjLmRlZmF1bHRNb2RlO1xuICAgIHRoaXMuc3RhdGUuZGVtYW5kU2xvcGUgPSBzYy5kZWZhdWx0RGVtYW5kU2xvcGU7XG4gICAgdGhpcy5zdGF0ZS5zdXBwbHlTbG9wZSA9IHNjLmRlZmF1bHRTdXBwbHlTbG9wZTtcbiAgICB0aGlzLnN0YXRlLmNlaWxpbmdQcmljZSA9IHNjLmRlZmF1bHRDZWlsaW5nTm9ybTtcbiAgICB0aGlzLnN0YXRlLmZsb29yUHJpY2UgPSBzYy5kZWZhdWx0Rmxvb3JOb3JtO1xuICAgIHRoaXMuc3RhdGUuc2hvY2tUYXJnZXQgPSAwO1xuICAgIHRoaXMuc3RhdGUuc2hvY2tMZXZlbCA9IDA7XG4gICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLnN5bmNDb250cm9sc1RvU3RhdGUoKTtcbiAgICBjb25zdCBtID0gdGhpcy5nZXRNZXRyaWNzKCk7XG4gICAgdGhpcy5wcmV2U3RhdHVzID0gbS5zdGF0dXM7XG4gICAgdGhpcy5jaGVja0Rpc2NvdmVyaWVzKG0sIGZhbHNlKTtcbiAgICB0aGlzLnN5bmNIdWQobSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gU3RhcnQgYnV0dG9uIChhbmQgY2xpY2tpbmcgYW55d2hlcmUgb24gb3ZlcmxheSBDVEEpXG4gICAgY29uc3Qgc3RhcnRHYW1lID0gKCk6IHZvaWQgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnaXMtdGl0bGUnKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XG4gICAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgncmVzZXQnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIGNvbnN0IHNjID0gZ2V0U2NlbmFyaW8odGhpcy5zdGF0ZS5zY2VuYXJpb0lkKTtcbiAgICAgIHRoaXMuc3RhdGUuY2VpbGluZ1ByaWNlID0gc2MuZGVmYXVsdENlaWxpbmdOb3JtO1xuICAgICAgdGhpcy5zdGF0ZS5mbG9vclByaWNlID0gc2MuZGVmYXVsdEZsb29yTm9ybTtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICAgIHRoaXMucHJldlN0YXR1cyA9IG0uc3RhdHVzO1xuICAgICAgdGhpcy5zeW5jSHVkKG0pO1xuICAgIH07XG5cbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRHYW1lKTtcblxuICAgIC8vIFBvbGljeSBtb2RlIHRvZ2dsZXNcbiAgICB0aGlzLm1vZGVCdG5zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBtb2RlID0gYnRuLmRhdGFzZXQubW9kZSBhcyBQb2xpY3lNb2RlO1xuICAgICAgICB0aGlzLnN0YXRlLm1vZGUgPSBtb2RlO1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICAgIHRoaXMuc3luY0NvbnRyb2xzVG9TdGF0ZSgpO1xuICAgICAgICBjb25zdCBtID0gdGhpcy5nZXRNZXRyaWNzKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlU3RhdHVzVHJhbnNpdGlvbihtKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKG0pO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBQYW5pYyBCdXlpbmcgU2hvY2sgYnV0dG9uXG4gICAgdGhpcy5zaG9ja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRvZ2dsZVNob2NrKCk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNldCBFcXVpbGlicml1bSBidXR0b25cbiAgICB0aGlzLnJlc2V0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucmVzZXRUb0VxdWlsaWJyaXVtKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNdXRlIGJ1dHRvblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3RhdGUubXV0ZWQgPSBtdXRlZDtcbiAgICAgIGlmICghbXV0ZWQgJiYgIWJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDQwMCB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICAgIHRoaXMubXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBtdXRlZCA/ICdVbm11dGUgQXVkaW8nIDogJ011dGUgQXVkaW8nKTtcbiAgICB9KTtcblxuICAgIC8vIEVsYXN0aWNpdHkgc2xpZGVyc1xuICAgIHRoaXMuc2xpZGVyRGVtYW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhdGUuZGVtYW5kU2xvcGUgPSBzbGlkZXJWYWx1ZVRvU2xvcGUoTnVtYmVyKHRoaXMuc2xpZGVyRGVtYW5kLnZhbHVlKSk7XG4gICAgICB0aGlzLm1hcmtEaXNjb3ZlcnkoJ2VsYXN0aWNpdHlFeHBsb3JlZCcsICdEaXNjb3Zlcnk6IEVsYXN0aWNpdHkgJiBXZWRnZSBJbXBhY3QnKTtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICAgIHRoaXMuc3luY0h1ZChtKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyU3VwcGx5LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhdGUuc3VwcGx5U2xvcGUgPSBzbGlkZXJWYWx1ZVRvU2xvcGUoTnVtYmVyKHRoaXMuc2xpZGVyU3VwcGx5LnZhbHVlKSk7XG4gICAgICB0aGlzLm1hcmtEaXNjb3ZlcnkoJ2VsYXN0aWNpdHlFeHBsb3JlZCcsICdEaXNjb3Zlcnk6IEVsYXN0aWNpdHkgJiBXZWRnZSBJbXBhY3QnKTtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICAgIHRoaXMuc3luY0h1ZChtKTtcbiAgICB9KTtcblxuICAgIC8vIERpcmVjdCBjYW52YXMgcG9pbnRlciBkcmFnZ2luZ1xuICAgIGNvbnN0IGdldENhbnZhc0Nvb3JkcyA9IChlOiBQb2ludGVyRXZlbnQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHsgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IHsgeCwgeSB9ID0gZ2V0Q2FudmFzQ29vcmRzKGUpO1xuICAgICAgbGV0IGhpdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdEJhcih4LCB5LCB0aGlzLnN0YXRlKTtcblxuICAgICAgLy8gSWYgdXNlciB0YXBzIGluc2lkZSBwbG90IHdoaWxlIGluIHNpbmdsZS1iYXIgbW9kZSwgaW1tZWRpYXRlbHkganVtcC9kcmFnIHRoYXQgYmFyIVxuICAgICAgaWYgKCFoaXQgJiYgdGhpcy5zdGF0ZS5tb2RlICE9PSAnYm90aCcpIHtcbiAgICAgICAgY29uc3QgcGxvdCA9IHRoaXMucmVuZGVyZXIuZ2V0UGxvdFJlY3QoKTtcbiAgICAgICAgaWYgKHggPj0gcGxvdC54ICYmIHggPD0gcGxvdC54ICsgcGxvdC53ICYmIHkgPj0gcGxvdC55ICYmIHkgPD0gcGxvdC55ICsgcGxvdC5oKSB7XG4gICAgICAgICAgaGl0ID0gdGhpcy5zdGF0ZS5tb2RlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5kcmFnZ2luZ0JhciA9IGhpdDtcbiAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgICB0aGlzLnVwZGF0ZURyYWdnZWRQcmljZSh0aGlzLnJlbmRlcmVyLnlUb1AoeSksIHRydWUpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEwKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCB7IHgsIHkgfSA9IGdldENhbnZhc0Nvb3JkcyhlKTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmRyYWdnaW5nQmFyKSB7XG4gICAgICAgIHRoaXMudXBkYXRlRHJhZ2dlZFByaWNlKHRoaXMucmVuZGVyZXIueVRvUCh5KSwgZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgaGl0ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0QmFyKHgsIHksIHRoaXMuc3RhdGUpO1xuICAgICAgICB0aGlzLnN0YXRlLmhvdmVyZWRCYXIgPSBoaXQ7XG4gICAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGhpdCA/ICducy1yZXNpemUnIDogJ2RlZmF1bHQnO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICAgIGlmICghdGhpcy5zdGF0ZS5kcmFnZ2luZ0JhcikgcmV0dXJuO1xuICAgICAgdGhpcy5zdGF0ZS5kcmFnZ2luZ0JhciA9IG51bGw7XG4gICAgICBpZiAodGhpcy5jYW52YXMuaGFzUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpKSB7XG4gICAgICAgIHRoaXMuY2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGUudGFyZ2V0IGluc3RhbmNlb2YgSFRNTElucHV0RWxlbWVudCkgcmV0dXJuO1xuXG4gICAgICBjb25zdCBzdGVwID0gZS5zaGlmdEtleSA/IDAuOCA6IDIuNTtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMubnVkZ2VBY3RpdmVCYXIoc3RlcCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLm51ZGdlQWN0aXZlQmFyKC1zdGVwKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdwJyB8fCBlLmtleSA9PT0gJ1AnKSB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMudG9nZ2xlU2hvY2soKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMucmVzZXRUb0VxdWlsaWJyaXVtKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnYycgfHwgZS5rZXkgPT09ICdDJykge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXRlLm1vZGUgPSAnY2VpbGluZyc7XG4gICAgICAgIHRoaXMuc3luY0NvbnRyb2xzVG9TdGF0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5nZXRNZXRyaWNzKCkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2YnIHx8IGUua2V5ID09PSAnRicpIHtcbiAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5tb2RlID0gJ2Zsb29yJztcbiAgICAgICAgdGhpcy5zeW5jQ29udHJvbHNUb1N0YXRlKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCh0aGlzLmdldE1ldHJpY3MoKSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnYicgfHwgZS5rZXkgPT09ICdCJykge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXRlLm1vZGUgPSAnYm90aCc7XG4gICAgICAgIHRoaXMuc3luY0NvbnRyb2xzVG9TdGF0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQodGhpcy5nZXRNZXRyaWNzKCkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5tdXRlQnRuLmNsaWNrKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURldmljZUhpbnQoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy5oaW50RWwudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnRHJhZyB0aGUgZ2xvd2luZyBwb2xpY3kgYmFyIHVwIG9yIGRvd24gYWxvbmcgdGhlIHByaWNlIGF4aXMnXG4gICAgICA6ICdEcmFnIHBvbGljeSBiYXIgdXAvZG93biBcdTAwQjcgXHUyMTkxXHUyMTkzIEFycm93cyB0byBmaW5lLXR1bmUgXHUwMEI3IFAgUGFuaWMgU2hvY2sgXHUwMEI3IFIgUmVzZXQnO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEcmFnZ2VkUHJpY2UobmV3UDogbnVtYmVyLCBpbW1lZGlhdGVDbGljazogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCg2LCBNYXRoLm1pbig5NCwgbmV3UCkpO1xuICAgIGlmICh0aGlzLnN0YXRlLmRyYWdnaW5nQmFyID09PSAnY2VpbGluZycpIHtcbiAgICAgIHRoaXMuc3RhdGUuY2VpbGluZ1ByaWNlID0gY2xhbXBlZDtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuZHJhZ2dpbmdCYXIgPT09ICdmbG9vcicpIHtcbiAgICAgIHRoaXMuc3RhdGUuZmxvb3JQcmljZSA9IGNsYW1wZWQ7XG4gICAgfVxuXG4gICAgaWYgKGltbWVkaWF0ZUNsaWNrIHx8IE1hdGguYWJzKGNsYW1wZWQgLSB0aGlzLmxhc3RUaWNrUHJpY2UpID49IDIuMikge1xuICAgICAgdGhpcy5sYXN0VGlja1ByaWNlID0gY2xhbXBlZDtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7XG4gICAgICAgIHZvbHVtZTogMC4zMixcbiAgICAgICAgcmF0ZTogMC44NSArIChjbGFtcGVkIC8gMTAwKSAqIDAuNCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICB0aGlzLmhhbmRsZVN0YXR1c1RyYW5zaXRpb24obSk7XG4gICAgdGhpcy5jaGVja0Rpc2NvdmVyaWVzKG0sIHRydWUpO1xuICAgIHRoaXMuc3luY0h1ZChtKTtcbiAgfVxuXG4gIHByaXZhdGUgbnVkZ2VBY3RpdmVCYXIoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLm1vZGUgPT09ICdmbG9vcicpIHtcbiAgICAgIHRoaXMuc3RhdGUuZmxvb3JQcmljZSA9IE1hdGgubWF4KDYsIE1hdGgubWluKDk0LCB0aGlzLnN0YXRlLmZsb29yUHJpY2UgKyBkZWx0YSkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRlLmNlaWxpbmdQcmljZSA9IE1hdGgubWF4KDYsIE1hdGgubWluKDk0LCB0aGlzLnN0YXRlLmNlaWxpbmdQcmljZSArIGRlbHRhKSk7XG4gICAgfVxuICAgIGF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4zIH0pO1xuICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICB0aGlzLmhhbmRsZVN0YXR1c1RyYW5zaXRpb24obSk7XG4gICAgdGhpcy5jaGVja0Rpc2NvdmVyaWVzKG0sIHRydWUpO1xuICAgIHRoaXMuc3luY0h1ZChtKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlU2hvY2soKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zaG9ja1RhcmdldCA9IHRoaXMuc3RhdGUuc2hvY2tUYXJnZXQgPiAwLjUgPyAwIDogMTtcbiAgICBhdWRpby5wbGF5U2Z4KHRoaXMuc3RhdGUuc2hvY2tUYXJnZXQgPiAwLjUgPyAnc2hvY2snIDogJ3Jlc2V0JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgdGhpcy5zeW5jQ29udHJvbHNUb1N0YXRlKCk7XG4gICAgY29uc3QgbSA9IHRoaXMuZ2V0TWV0cmljcygpO1xuICAgIHRoaXMuc3luY0h1ZChtKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRUb0VxdWlsaWJyaXVtKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gZ2V0U2NlbmFyaW8odGhpcy5zdGF0ZS5zY2VuYXJpb0lkKTtcbiAgICB0aGlzLnN0YXRlLnNob2NrVGFyZ2V0ID0gMDtcbiAgICB0aGlzLnN0YXRlLnNob2NrTGV2ZWwgPSAwO1xuICAgIHRoaXMuc3RhdGUuZGVtYW5kU2xvcGUgPSBzYy5kZWZhdWx0RGVtYW5kU2xvcGU7XG4gICAgdGhpcy5zdGF0ZS5zdXBwbHlTbG9wZSA9IHNjLmRlZmF1bHRTdXBwbHlTbG9wZTtcbiAgICB0aGlzLnN0YXRlLmNlaWxpbmdQcmljZSA9IDUwOyAvLyBFeGFjdGx5IGF0IGVxdWlsaWJyaXVtIChub24tYmluZGluZylcbiAgICB0aGlzLnN0YXRlLmZsb29yUHJpY2UgPSA1MDtcbiAgICBhdWRpby5wbGF5U2Z4KCdyZXNldCcsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIHRoaXMuc3luY0NvbnRyb2xzVG9TdGF0ZSgpO1xuICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICB0aGlzLnByZXZTdGF0dXMgPSBtLnN0YXR1cztcbiAgICB0aGlzLnN5bmNIdWQobSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0YXR1c1RyYW5zaXRpb24obTogTWFya2V0TWV0cmljcyk6IHZvaWQge1xuICAgIGlmIChtLnN0YXR1cyA9PT0gdGhpcy5wcmV2U3RhdHVzKSByZXR1cm47XG4gICAgY29uc3Qgd2FzQmluZGluZyA9IHRoaXMucHJldlN0YXR1cyA9PT0gJ2JpbmRpbmctY2VpbGluZycgfHwgdGhpcy5wcmV2U3RhdHVzID09PSAnYmluZGluZy1mbG9vcicgfHwgdGhpcy5wcmV2U3RhdHVzID09PSAnZGVhZGxvY2snO1xuICAgIGNvbnN0IGlzTm93QmluZGluZyA9IG0uc3RhdHVzID09PSAnYmluZGluZy1jZWlsaW5nJyB8fCBtLnN0YXR1cyA9PT0gJ2JpbmRpbmctZmxvb3InIHx8IG0uc3RhdHVzID09PSAnZGVhZGxvY2snO1xuICAgIGlmICghd2FzQmluZGluZyAmJiBpc05vd0JpbmRpbmcpIHtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2JpbmRpbmcnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgIH0gZWxzZSBpZiAod2FzQmluZGluZyAmJiAhaXNOb3dCaW5kaW5nKSB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdub25iaW5kaW5nJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgfVxuICAgIHRoaXMucHJldlN0YXR1cyA9IG0uc3RhdHVzO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0Rpc2NvdmVyaWVzKG06IE1hcmtldE1ldHJpY3MsIHVzZXJBY3Rpb246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXVzZXJBY3Rpb24gJiYgdGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChcbiAgICAgIG0uc3RhdHVzID09PSAnbm9uLWJpbmRpbmctY2VpbGluZycgfHxcbiAgICAgIG0uc3RhdHVzID09PSAnbm9uLWJpbmRpbmctZmxvb3InIHx8XG4gICAgICBtLnN0YXR1cyA9PT0gJ25vbi1iaW5kaW5nLWJvdGgnXG4gICAgKSB7XG4gICAgICBpZiAodXNlckFjdGlvbikge1xuICAgICAgICB0aGlzLm1hcmtEaXNjb3ZlcnkoJ25vbkJpbmRpbmdUZXN0ZWQnLCAnRGlzY292ZXJ5OiBOb24tQmluZGluZyBDb250cm9sIChaZXJvIERXTCknKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKG0uc3RhdHVzID09PSAnYmluZGluZy1jZWlsaW5nJyAmJiBtLnNob3J0YWdlID4gMikge1xuICAgICAgdGhpcy5tYXJrRGlzY292ZXJ5KCdiaW5kaW5nQ2VpbGluZycsICdEaXNjb3Zlcnk6IEJpbmRpbmcgQ2VpbGluZyBTaG9ydGFnZScpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2hvY2tMZXZlbCA+IDAuNSkge1xuICAgICAgICB0aGlzLm1hcmtEaXNjb3ZlcnkoJ3BhbmljU2hvY2tTcXVlZXplJywgJ0Rpc2NvdmVyeTogUGFuaWMgU2hvY2sgU2hvcnRhZ2UgU3Bpa2UnKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKG0uc3RhdHVzID09PSAnYmluZGluZy1mbG9vcicgJiYgbS5zdXJwbHVzID4gMikge1xuICAgICAgdGhpcy5tYXJrRGlzY292ZXJ5KCdiaW5kaW5nRmxvb3InLCAnRGlzY292ZXJ5OiBCaW5kaW5nIEZsb29yIFN1cnBsdXMnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG1hcmtEaXNjb3Zlcnkoa2V5OiBrZXlvZiBMYWJTdGF0ZVsnZGlzY292ZXJpZXMnXSwgbGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLmRpc2NvdmVyaWVzW2tleV0pIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLmRpc2NvdmVyaWVzW2tleV0gPSB0cnVlO1xuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICB0aGlzLnN0YXRlLmxhc3RUb2FzdCA9IGxhYmVsO1xuICAgIHRoaXMuc3RhdGUudG9hc3RUaW1lciA9IDMuMjtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBgXHUyNjA1ICR7bGFiZWx9YDtcbiAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2Rpc2NvdmVyJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgeyBkaXNjb3ZlcmllczogdGhpcy5zdGF0ZS5kaXNjb3ZlcmllcyB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlU2NvcmUoKTogdm9pZCB7XG4gICAgY29uc3QgdmFscyA9IE9iamVjdC52YWx1ZXModGhpcy5zdGF0ZS5kaXNjb3Zlcmllcyk7XG4gICAgY29uc3QgY291bnQgPSB2YWxzLmZpbHRlcihCb29sZWFuKS5sZW5ndGg7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IGNvdW50ICogMTAwO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ29udHJvbHNUb1N0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHBpbGxzID0gdGhpcy5zY2VuYXJpb0Jhci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnNjZW5hcmlvLXBpbGwnKTtcbiAgICBwaWxscy5mb3JFYWNoKChwKSA9PiB7XG4gICAgICBwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHAuZGF0YXNldC5zY2VuYXJpbyA9PT0gdGhpcy5zdGF0ZS5zY2VuYXJpb0lkKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kZUJ0bnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQubW9kZSA9PT0gdGhpcy5zdGF0ZS5tb2RlKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHNob2NrT24gPSB0aGlzLnN0YXRlLnNob2NrVGFyZ2V0ID4gMC41O1xuICAgIHRoaXMuc2hvY2tCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc2hvY2tPbik7XG4gICAgdGhpcy5zaG9ja0J0bi50ZXh0Q29udGVudCA9IHNob2NrT24gPyAnXHUyNkExIENsZWFyIFBhbmljIFNob2NrJyA6ICdcdTI2QTEgUGFuaWMgQnV5aW5nIFNob2NrJztcblxuICAgIHRoaXMuc2xpZGVyRGVtYW5kLnZhbHVlID0gU3RyaW5nKHNsb3BlVG9TbGlkZXJWYWx1ZSh0aGlzLnN0YXRlLmRlbWFuZFNsb3BlKSk7XG4gICAgdGhpcy5zbGlkZXJTdXBwbHkudmFsdWUgPSBTdHJpbmcoc2xvcGVUb1NsaWRlclZhbHVlKHRoaXMuc3RhdGUuc3VwcGx5U2xvcGUpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZChtOiBNYXJrZXRNZXRyaWNzKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSBnZXRTY2VuYXJpbyh0aGlzLnN0YXRlLnNjZW5hcmlvSWQpO1xuICAgIGNvbnN0IGRpc2NDb3VudCA9IE9iamVjdC52YWx1ZXModGhpcy5zdGF0ZS5kaXNjb3ZlcmllcykuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICB0aGlzLnByb2dyZXNzRWwudGV4dENvbnRlbnQgPSBgJHtkaXNjQ291bnR9LzUgTGFiIE5vdGVzYDtcblxuICAgIC8vIExpdmUgbnVtZXJpYyByZWFkb3V0c1xuICAgIHRoaXMudmFsUHJpY2UudGV4dENvbnRlbnQgPVxuICAgICAgbS5zdGF0dXMgPT09ICdkZWFkbG9jaycgPyAnREVBRExPQ0snIDogZm9ybWF0UHJpY2UobS5tYXJrZXRQcmljZSwgc2MpO1xuICAgIHRoaXMudmFsUXR5LnRleHRDb250ZW50ID0gZm9ybWF0UXR5KG0ucXR5VHJhbnNhY3RlZCwgc2MpO1xuXG4gICAgdGhpcy5jYXJkR2FwLmNsYXNzTGlzdC5yZW1vdmUoJ3RvbmUtc2hvcnRhZ2UnLCAndG9uZS1zdXJwbHVzJywgJ3RvbmUtZXEnKTtcbiAgICBpZiAobS5zdGF0dXMgPT09ICdkZWFkbG9jaycpIHtcbiAgICAgIHRoaXMudmFsR2FwTGFiZWwudGV4dENvbnRlbnQgPSAnTWFya2V0IFN0YXR1cyc7XG4gICAgICB0aGlzLnZhbEdhcC50ZXh0Q29udGVudCA9ICdOTyBUUkFERVMnO1xuICAgICAgdGhpcy5jYXJkR2FwLmNsYXNzTGlzdC5hZGQoJ3RvbmUtc2hvcnRhZ2UnKTtcbiAgICB9IGVsc2UgaWYgKG0uc2hvcnRhZ2UgPiAwLjIpIHtcbiAgICAgIHRoaXMudmFsR2FwTGFiZWwudGV4dENvbnRlbnQgPSAnU2hvcnRhZ2UgKFFkXHUyMjEyUXMpJztcbiAgICAgIHRoaXMudmFsR2FwLnRleHRDb250ZW50ID0gZm9ybWF0UXR5KG0uc2hvcnRhZ2UsIHNjKTtcbiAgICAgIHRoaXMuY2FyZEdhcC5jbGFzc0xpc3QuYWRkKCd0b25lLXNob3J0YWdlJyk7XG4gICAgfSBlbHNlIGlmIChtLnN1cnBsdXMgPiAwLjIpIHtcbiAgICAgIHRoaXMudmFsR2FwTGFiZWwudGV4dENvbnRlbnQgPSAnU3VycGx1cyAoUXNcdTIyMTJRZCknO1xuICAgICAgdGhpcy52YWxHYXAudGV4dENvbnRlbnQgPSBmb3JtYXRRdHkobS5zdXJwbHVzLCBzYyk7XG4gICAgICB0aGlzLmNhcmRHYXAuY2xhc3NMaXN0LmFkZCgndG9uZS1zdXJwbHVzJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmFsR2FwTGFiZWwudGV4dENvbnRlbnQgPSAnTWFya2V0IEJhbGFuY2UnO1xuICAgICAgdGhpcy52YWxHYXAudGV4dENvbnRlbnQgPSAnRXF1aWxpYnJpdW0nO1xuICAgICAgdGhpcy5jYXJkR2FwLmNsYXNzTGlzdC5hZGQoJ3RvbmUtZXEnKTtcbiAgICB9XG5cbiAgICB0aGlzLnZhbER3bC50ZXh0Q29udGVudCA9IGZvcm1hdE1vbmV5QXJlYShtLmRlYWR3ZWlnaHRMb3NzLCBzYyk7XG4gICAgdGhpcy52YWxDcy50ZXh0Q29udGVudCA9IGZvcm1hdE1vbmV5QXJlYShtLmNvbnN1bWVyU3VycGx1cywgc2MpO1xuICAgIHRoaXMudmFsUHMudGV4dENvbnRlbnQgPSBmb3JtYXRNb25leUFyZWEobS5wcm9kdWNlclN1cnBsdXMsIHNjKTtcblxuICAgIC8vIEVsYXN0aWNpdHkgZ2F1Z2VzXG4gICAgY29uc3QgZWRDbGFzcyA9IGNsYXNzaWZ5RWxhc3RpY2l0eShtLmRlbWFuZEVsYXN0aWNpdHkpO1xuICAgIGNvbnN0IGVzQ2xhc3MgPSBjbGFzc2lmeUVsYXN0aWNpdHkobS5zdXBwbHlFbGFzdGljaXR5KTtcbiAgICB0aGlzLnZhbEVkLnRleHRDb250ZW50ID0gYHxFZHwgJHttLmRlbWFuZEVsYXN0aWNpdHkudG9GaXhlZCgyKX1gO1xuICAgIHRoaXMudmFsRXMudGV4dENvbnRlbnQgPSBgRXMgJHttLnN1cHBseUVsYXN0aWNpdHkudG9GaXhlZCgyKX1gO1xuICAgIHRoaXMuYmFkZ2VFZC50ZXh0Q29udGVudCA9IGVkQ2xhc3M7XG4gICAgdGhpcy5iYWRnZUVzLnRleHRDb250ZW50ID0gZXNDbGFzcztcbiAgICB0aGlzLmJhZGdlRWQuZGF0YXNldC5raW5kID0gZWRDbGFzcy50b0xvd2VyQ2FzZSgpO1xuICAgIHRoaXMuYmFkZ2VFcy5kYXRhc2V0LmtpbmQgPSBlc0NsYXNzLnRvTG93ZXJDYXNlKCk7XG4gICAgdGhpcy5maWxsRWQuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIE1hdGgubWF4KDgsIChtLmRlbWFuZEVsYXN0aWNpdHkgLyAyLjgpICogMTAwKSl9JWA7XG4gICAgdGhpcy5maWxsRXMuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIE1hdGgubWF4KDgsIChtLnN1cHBseUVsYXN0aWNpdHkgLyAyLjgpICogMTAwKSl9JWA7XG5cbiAgICAvLyBNYXJnaW4gbm90ZVxuICAgIHRoaXMubm90ZUNhcmQuZGF0YXNldC50b25lID0gbS5ub3RlLnRvbmU7XG4gICAgdGhpcy5ub3RlVGFnLnRleHRDb250ZW50ID0gbS5ub3RlLnRhZztcbiAgICB0aGlzLm5vdGVIZWFkbGluZS50ZXh0Q29udGVudCA9IG0ubm90ZS5oZWFkbGluZTtcbiAgICB0aGlzLm5vdGVCb2R5LnRleHRDb250ZW50ID0gbS5ub3RlLmJvZHk7XG4gICAgdGhpcy5ub3RlRm9ybXVsYS50ZXh0Q29udGVudCA9IG0ubm90ZS5mb3JtdWxhID8/ICcnO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzV3JhcC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA+IDAgJiYgcmVjdC5oZWlnaHQgPiAwKSB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZShyZWN0LndpZHRoLCByZWN0LmhlaWdodCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnN0YXRlLCB0aGlzLmdldE1ldHJpY3MoKSwgZ2V0U2NlbmFyaW8odGhpcy5zdGF0ZS5zY2VuYXJpb0lkKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IHBhZCBvZiBwYWRzKSB7XG4gICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICBjb25zdCBheGlzWSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICBjb25zdCBkVXAgPSBwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQgPyAtMSA6IDA7XG4gICAgICBjb25zdCBkRG93biA9IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCA/IDEgOiAwO1xuICAgICAgY29uc3QgbW92ZSA9IE1hdGguYWJzKGF4aXNZKSA+IDAuMjUgPyBheGlzWSA6IGRVcCArIGREb3duO1xuICAgICAgaWYgKE1hdGguYWJzKG1vdmUpID4gMC4xKSB7XG4gICAgICAgIHRoaXMubnVkZ2VBY3RpdmVCYXIoLW1vdmUgKiBkdCAqIDM2KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gLT0gZHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgICAgICB0aGlzLnRvZ2dsZVNob2NrKCk7XG4gICAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzFdPy5wcmVzc2VkKSB7XG4gICAgICAgICAgdGhpcy5yZXNldFRvRXF1aWxpYnJpdW0oKTtcbiAgICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUudGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBsaXZlIGRlbW8gbW90aW9uIHdoaWxlIG9uIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGF0ZS5jZWlsaW5nUHJpY2UgPSA0NCArIE1hdGguc2luKHRoaXMuc3RhdGUudGltZSAqIDAuODUpICogMTQ7XG4gICAgfVxuXG4gICAgLy8gU21vb3RobHkgaW50ZXJwb2xhdGUgcGFuaWMgYnV5aW5nIHNob2NrXG4gICAgY29uc3QgcHJldlNob2NrID0gdGhpcy5zdGF0ZS5zaG9ja0xldmVsO1xuICAgIGNvbnN0IGRpZmYgPSB0aGlzLnN0YXRlLnNob2NrVGFyZ2V0IC0gdGhpcy5zdGF0ZS5zaG9ja0xldmVsO1xuICAgIGlmIChNYXRoLmFicyhkaWZmKSA+IDAuMDAyKSB7XG4gICAgICB0aGlzLnN0YXRlLnNob2NrTGV2ZWwgKz0gZGlmZiAqIE1hdGgubWluKDEsIGR0ICogNi41KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5zaG9ja0xldmVsID0gdGhpcy5zdGF0ZS5zaG9ja1RhcmdldDtcbiAgICB9XG5cbiAgICBpZiAoTWF0aC5hYnModGhpcy5zdGF0ZS5zaG9ja0xldmVsIC0gcHJldlNob2NrKSA+IDAuMDAxKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5nZXRNZXRyaWNzKCk7XG4gICAgICB0aGlzLmhhbmRsZVN0YXR1c1RyYW5zaXRpb24obSk7XG4gICAgICB0aGlzLmNoZWNrRGlzY292ZXJpZXMobSwgdHJ1ZSk7XG4gICAgICB0aGlzLnN5bmNIdWQobSk7XG4gICAgfVxuXG4gICAgLy8gVG9hc3QgZmFkZSB0aW1lclxuICAgIGlmICh0aGlzLnN0YXRlLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnRvYXN0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zdGF0ZS50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3dNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vd01zIC0gdGhpcy5sYXN0RnJhbWVNcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IG5vd01zO1xuXG4gICAgaWYgKCF0aGlzLnN0YXRlLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2MgPSBnZXRTY2VuYXJpbyh0aGlzLnN0YXRlLnNjZW5hcmlvSWQpO1xuICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnN0YXRlLCBtLCBzYyk7XG5cbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IG0gPSBzZWxmLmdldE1ldHJpY3MoKTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc3RhdGUuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzZWxmLnN0YXRlLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiAxLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgc2NlbmFyaW9JZDogc2VsZi5zdGF0ZS5zY2VuYXJpb0lkLFxuICAgICAgICAgICAgbW9kZTogc2VsZi5zdGF0ZS5tb2RlLFxuICAgICAgICAgICAgY2VpbGluZ1ByaWNlOiBOdW1iZXIoc2VsZi5zdGF0ZS5jZWlsaW5nUHJpY2UudG9GaXhlZCgyKSksXG4gICAgICAgICAgICBmbG9vclByaWNlOiBOdW1iZXIoc2VsZi5zdGF0ZS5mbG9vclByaWNlLnRvRml4ZWQoMikpLFxuICAgICAgICAgICAgc2hvY2tBY3RpdmU6IHNlbGYuc3RhdGUuc2hvY2tUYXJnZXQgPiAwLjUsXG4gICAgICAgICAgICBzdGF0dXM6IG0uc3RhdHVzLFxuICAgICAgICAgICAgc2hvcnRhZ2U6IE51bWJlcihtLnNob3J0YWdlLnRvRml4ZWQoMikpLFxuICAgICAgICAgICAgc3VycGx1czogTnVtYmVyKG0uc3VycGx1cy50b0ZpeGVkKDIpKSxcbiAgICAgICAgICAgIGRlYWR3ZWlnaHRMb3NzOiBOdW1iZXIobS5kZWFkd2VpZ2h0TG9zcy50b0ZpeGVkKDIpKSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIG1ldHJpY3M6IG0sXG4gICAgICAgICAgZGlzY292ZXJpZXM6IHsgLi4uc2VsZi5zdGF0ZS5kaXNjb3ZlcmllcyB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qgc2MgPSBnZXRTY2VuYXJpbyhzZWxmLnN0YXRlLnNjZW5hcmlvSWQpO1xuICAgICAgICBjb25zdCBtID0gc2VsZi5nZXRNZXRyaWNzKCk7XG4gICAgICAgIHNlbGYuc3luY0h1ZChtKTtcbiAgICAgICAgc2VsZi5yZW5kZXJlci5yZW5kZXIoc2VsZi5zdGF0ZSwgbSwgc2MpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNldFBvbGljeShvcHRzKSB7XG4gICAgICAgIGlmIChvcHRzLnNjZW5hcmlvSWQpIHNlbGYuc2VsZWN0U2NlbmFyaW8ob3B0cy5zY2VuYXJpb0lkKTtcbiAgICAgICAgaWYgKG9wdHMubW9kZSkgc2VsZi5zdGF0ZS5tb2RlID0gb3B0cy5tb2RlO1xuICAgICAgICBpZiAodHlwZW9mIG9wdHMuY2VpbGluZ1ByaWNlID09PSAnbnVtYmVyJykgc2VsZi5zdGF0ZS5jZWlsaW5nUHJpY2UgPSBvcHRzLmNlaWxpbmdQcmljZTtcbiAgICAgICAgaWYgKHR5cGVvZiBvcHRzLmZsb29yUHJpY2UgPT09ICdudW1iZXInKSBzZWxmLnN0YXRlLmZsb29yUHJpY2UgPSBvcHRzLmZsb29yUHJpY2U7XG4gICAgICAgIGlmICh0eXBlb2Ygb3B0cy5kZW1hbmRTbG9wZSA9PT0gJ251bWJlcicpIHNlbGYuc3RhdGUuZGVtYW5kU2xvcGUgPSBvcHRzLmRlbWFuZFNsb3BlO1xuICAgICAgICBpZiAodHlwZW9mIG9wdHMuc3VwcGx5U2xvcGUgPT09ICdudW1iZXInKSBzZWxmLnN0YXRlLnN1cHBseVNsb3BlID0gb3B0cy5zdXBwbHlTbG9wZTtcbiAgICAgICAgaWYgKHR5cGVvZiBvcHRzLnNob2NrID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlLnNob2NrVGFyZ2V0ID0gb3B0cy5zaG9jayA/IDEgOiAwO1xuICAgICAgICAgIHNlbGYuc3RhdGUuc2hvY2tMZXZlbCA9IHNlbGYuc3RhdGUuc2hvY2tUYXJnZXQ7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5zeW5jQ29udHJvbHNUb1N0YXRlKCk7XG4gICAgICAgIGNvbnN0IG0gPSBzZWxmLmdldE1ldHJpY3MoKTtcbiAgICAgICAgc2VsZi5jaGVja0Rpc2NvdmVyaWVzKG0sIHRydWUpO1xuICAgICAgICBzZWxmLnN5bmNIdWQobSk7XG4gICAgICAgIHNlbGYucmVuZGVyZXIucmVuZGVyKHNlbGYuc3RhdGUsIG0sIGdldFNjZW5hcmlvKHNlbGYuc3RhdGUuc2NlbmFyaW9JZCkpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgUHJpY2VXZWRnZUxhYkFwcCgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtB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

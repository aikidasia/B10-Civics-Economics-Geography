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
  var TRACKS = {
    bgm: "assets/audio/chambers_bgm.mp3",
    paper: "assets/audio/sfx_paper.wav",
    link: "assets/audio/sfx_link.wav",
    unlink: "assets/audio/sfx_unlink.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    verified: "assets/audio/sfx_verified.wav",
    remanded: "assets/audio/sfx_remanded.wav",
    tick: "assets/audio/sfx_tick.wav"
  };
  var DeskAudio = class {
    mgr;
    loaded = false;
    unlocked = false;
    bgmStarted = false;
    constructor(initialMuted = false) {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muted: initialMuted,
        muteStorageKey: "marble_docket_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.mgr.unlock();
      }
      if (!this.loaded) {
        void this.preload().then(() => {
          if (!this.bgmStarted && !this.mgr.isMuted()) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
          }
        });
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.unlockAndStartBgm();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playPaper() {
      this.mgr.playSfx("paper", { volume: 0.6, jitter: 0.06 });
    }
    playLink() {
      this.mgr.playSfx("link", { volume: 0.65, jitter: 0.04 });
    }
    playUnlink() {
      this.mgr.playSfx("unlink", { volume: 0.55, jitter: 0.05 });
    }
    playStamp() {
      this.mgr.playSfx("stamp", { volume: 0.92, jitter: 0.02, minGapMs: 120 });
    }
    playVerified() {
      this.mgr.playSfx("verified", { volume: 0.72, minGapMs: 150 });
    }
    playRemanded() {
      this.mgr.playSfx("remanded", { volume: 0.7, minGapMs: 150 });
    }
    playTick() {
      this.mgr.playSfx("tick", { volume: 0.45, minGapMs: 250 });
    }
  };

  // src/data/cases.ts
  var CONSTITUTIONAL_CLAUSES = [
    {
      id: "article_iii_supremacy",
      shortTitle: "Art. III & Supremacy",
      citation: "Article III & Art. VI, Cl. 2",
      excerpt: "The judicial Power shall extend to all Cases arising under this Constitution, which shall be the supreme Law of the Land.",
      principle: "Judicial review & constitutional supremacy over ordinary statutes."
    },
    {
      id: "necessary_proper",
      shortTitle: "Necessary & Proper",
      citation: "Article I, \xA78, Cl. 18",
      excerpt: "Congress shall have Power to make all Laws which shall be necessary and proper for carrying into Execution the foregoing Powers.",
      principle: "Implied federal powers & immunity from hostile state taxation."
    },
    {
      id: "commerce_clause",
      shortTitle: "Commerce Clause",
      citation: "Article I, \xA78, Cl. 3",
      excerpt: "The Congress shall have Power to regulate Commerce with foreign Nations, and among the several States.",
      principle: "Federal authority over interstate trade and navigation."
    },
    {
      id: "first_amendment",
      shortTitle: "1st Amendment",
      citation: "Amendment I \u2014 Free Speech",
      excerpt: "Congress shall make no law abridging the freedom of speech, or of the press.",
      principle: "Protects peaceful symbolic & political expression."
    },
    {
      id: "fifth_amendment",
      shortTitle: "5th Amendment",
      citation: "Amendment V \u2014 Self-Incrimination",
      excerpt: "No person shall be compelled in any criminal case to be a witness against himself.",
      principle: "Procedural safeguards during custodial police interrogation."
    },
    {
      id: "sixth_amendment",
      shortTitle: "6th Amendment",
      citation: "Amendment VI \u2014 Right to Counsel",
      excerpt: "In all criminal prosecutions, the accused shall enjoy the right to have the Assistance of Counsel for his defence.",
      principle: "Guarantees appointed counsel for indigent felony defendants."
    }
  ];
  var PRECEDENT_CASES = [
    {
      id: "marbury",
      name: "Marbury v. Madison",
      year: 1803,
      bookStyle: "navy",
      clauseHint: "Article III / Supremacy",
      holding: "Established judicial review: federal courts must declare unconstitutional statutes void.",
      statusNote: "Binding Landmark \u2022 Foundational Review"
    },
    {
      id: "mcculloch",
      name: "McCulloch v. Maryland",
      year: 1819,
      bookStyle: "red",
      clauseHint: "Necessary & Proper",
      holding: "Upheld implied federal powers and ruled states may not tax federal institutions.",
      statusNote: "Binding Landmark \u2022 Federalism"
    },
    {
      id: "gibbons",
      name: "Gibbons v. Ogden",
      year: 1824,
      bookStyle: "navy",
      clauseHint: "Commerce Clause",
      holding: "Interstate navigation is commerce; federal licensing overrides conflicting state monopolies.",
      statusNote: "Binding Landmark \u2022 Commerce"
    },
    {
      id: "gideon",
      name: "Gideon v. Wainwright",
      year: 1963,
      bookStyle: "red",
      clauseHint: "6th Amendment",
      holding: "States must provide free counsel to indigent felony defendants; expressly overruled Betts v. Brady.",
      statusNote: "Binding Landmark \u2022 Overruled Betts"
    },
    {
      id: "betts",
      name: "Betts v. Brady",
      year: 1942,
      bookStyle: "navy",
      clauseHint: "14th / 6th Amendment",
      holding: "Held states need not appoint defense counsel in non-capital felonies absent special circumstances.",
      statusNote: "Archival Vol. 316 U.S. 455 \u2022 Overruled 1963",
      isOverturned: true,
      overturnedBy: "Gideon v. Wainwright (1963)"
    },
    {
      id: "miranda",
      name: "Miranda v. Arizona",
      year: 1966,
      bookStyle: "red",
      clauseHint: "5th Amendment",
      holding: "Police must inform suspects in custody of their right to remain silent and to counsel before questioning.",
      statusNote: "Binding Landmark \u2022 Criminal Procedure"
    },
    {
      id: "tinker",
      name: "Tinker v. Des Moines",
      year: 1969,
      bookStyle: "navy",
      clauseHint: "1st Amendment",
      holding: "Public schools cannot ban peaceful student symbolic speech unless it causes substantial disruption.",
      statusNote: "Binding Landmark \u2022 Student Speech"
    }
  ];
  var DOCKET_CASES = [
    {
      id: "case_marbury_jurisdiction",
      docketNumber: "No. 24-101",
      title: "Calder v. Federal Appeals Commission",
      statuteName: "Original Jurisdiction Expansion Act",
      summary: "Congress enacted a statute granting the Supreme Court original jurisdiction over all routine municipal contract disputes, adding powers outside Article III.",
      lowerCourtRuling: "Lower court certified the question, noting Congress attempted to alter Article III by ordinary statute.",
      expectedVerdict: "strike_down",
      expectedClauseId: "article_iii_supremacy",
      expectedPrecedentIds: ["marbury"],
      requiresSupremacyAnchor: false,
      rationales: [
        {
          id: "r_marbury_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "An act of Congress repugnant to the Constitution is void; ordinary statutes cannot expand Article III original jurisdiction."
        },
        {
          id: "r_marbury_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "Courts should defer to Congress on court workload and allow ordinary statutes to enlarge Supreme Court original jurisdiction."
        }
      ],
      verificationPassNote: "Verified! Under Marbury v. Madison (1803) and Article III, the Constitution is supreme law and courts must invalidate statutes that exceed constitutional limits.",
      hint: "Check Article III & Supremacy and the landmark case that established judicial review."
    },
    {
      id: "case_mcculloch_tax",
      docketNumber: "No. 24-102",
      title: "State of Chesapeake v. National Infrastructure Bank",
      statuteName: "State Stamp Tax on Federal Reserve Notes",
      summary: "A state legislature imposed a 5% annual tax exclusively on banknotes issued by a federally chartered national infrastructure bank operating within the state.",
      lowerCourtRuling: "State appellate court upheld the tax as an exercise of local revenue authority.",
      expectedVerdict: "strike_down",
      expectedClauseId: "necessary_proper",
      expectedPrecedentIds: ["mcculloch", "marbury"],
      requiresSupremacyAnchor: true,
      rationales: [
        {
          id: "r_mcculloch_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "Congress holds implied power to charter the bank, and state taxation of federal operations violates constitutional supremacy."
        },
        {
          id: "r_mcculloch_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "Because banks are not expressly listed in Article I, states retain sovereign authority to tax any federal branch inside their borders."
        }
      ],
      verificationPassNote: "Verified! McCulloch v. Maryland (1819) confirmed implied congressional powers under the Necessary & Proper Clause, and Marbury anchors judicial review to strike down the state tax.",
      hint: "Pair the Necessary & Proper Clause with McCulloch v. Maryland \u2014 and cite Marbury to strike down the unconstitutional statute."
    },
    {
      id: "case_gibbons_commerce",
      docketNumber: "No. 24-103",
      title: "Harbor Line Transit v. Coastal Ferry Authority",
      statuteName: "Federal Interstate Waterways Licensing Act",
      summary: "Congress passed a federal statute licensing interstate electric ferries across shared coastal bays. A state sued to invalidate the federal law in favor of its exclusive state ferry monopoly.",
      lowerCourtRuling: "Circuit court upheld the federal licensing statute and enjoined the conflicting state monopoly.",
      expectedVerdict: "uphold",
      expectedClauseId: "commerce_clause",
      expectedPrecedentIds: ["gibbons"],
      requiresSupremacyAnchor: false,
      rationales: [
        {
          id: "r_gibbons_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "Interstate navigation falls squarely within Congress\u2019s Commerce Clause power, so the federal licensing statute survives review."
        },
        {
          id: "r_gibbons_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "Commerce covers only physical goods bought and sold, leaving passenger ferry traffic strictly to state monopolies."
        }
      ],
      verificationPassNote: "Verified! Under Gibbons v. Ogden (1824) and the Commerce Clause, federal regulation of interstate navigation is constitutional and overrides conflicting state monopolies.",
      hint: "Here the federal statute itself is being challenged \u2014 check whether the Commerce Clause and Gibbons v. Ogden uphold Congress\u2019s power."
    },
    {
      id: "case_gideon_counsel",
      docketNumber: "No. 24-104",
      title: "Mercer v. State Department of Corrections",
      statuteName: "Felony Indigent Counsel Restriction Act",
      summary: 'A state statute denies court-appointed defense lawyers to indigent felony defendants unless they prove "special circumstances," leaving a defendant unrepresented at trial.',
      lowerCourtRuling: "Lower state court upheld the statute by citing Betts v. Brady (1942).",
      expectedVerdict: "strike_down",
      expectedClauseId: "sixth_amendment",
      expectedPrecedentIds: ["gideon", "marbury"],
      requiresSupremacyAnchor: true,
      rationales: [
        {
          id: "r_gideon_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "The 6th Amendment right to counsel is fundamental and binding on the states; indigent felony defendants must receive appointed counsel."
        },
        {
          id: "r_gideon_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "Under Betts v. Brady, states should only provide counsel in capital cases or extraordinary trials to conserve county budgets."
        }
      ],
      verificationPassNote: "Verified! Gideon v. Wainwright (1963) expressly overruled Betts v. Brady and enforced the 6th Amendment right to counsel across the states, while Marbury anchors judicial review.",
      hint: "Beware the lower court\u2019s trap citation! Check which 6th Amendment precedent overruled Betts v. Brady, and anchor judicial review with Marbury."
    },
    {
      id: "case_miranda_interrogation",
      docketNumber: "No. 24-105",
      title: "Vargas v. Metropolitan Police Bureau",
      statuteName: "Expedited Custodial Questioning Act",
      summary: "A new state statute authorizes prosecutors to admit confessions taken during custodial station-house interrogation even when officers omit warnings about silence and counsel.",
      lowerCourtRuling: 'Trial court admitted the unwarned confession as "voluntary" under the new statute.',
      expectedVerdict: "strike_down",
      expectedClauseId: "fifth_amendment",
      expectedPrecedentIds: ["miranda", "marbury"],
      requiresSupremacyAnchor: true,
      rationales: [
        {
          id: "r_miranda_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "Custodial interrogation carries inherent compulsion; statements taken without procedural warnings violate the 5th Amendment."
        },
        {
          id: "r_miranda_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "Because the 5th Amendment text does not list verbatim warnings, legislatures may eliminate them to speed up investigations."
        }
      ],
      verificationPassNote: "Verified! Miranda v. Arizona (1966) established mandatory 5th Amendment procedural safeguards for custodial interrogation, and Marbury empowers the Court to strike down the statute.",
      hint: "Link the 5th Amendment with Miranda v. Arizona and anchor judicial review with Marbury v. Madison."
    },
    {
      id: "case_tinker_speech",
      docketNumber: "No. 24-106",
      title: "Lin v. Oakridge Public School District",
      statuteName: "Student Civic Ribbon Prohibition Policy",
      summary: "A public school board enacted a ban prohibiting students from wearing silent green civic-reform ribbons in class, despite zero classroom disruption or safety risk.",
      lowerCourtRuling: "District court upheld the policy to prevent potential future controversy.",
      expectedVerdict: "strike_down",
      expectedClauseId: "first_amendment",
      expectedPrecedentIds: ["tinker", "marbury"],
      requiresSupremacyAnchor: true,
      rationales: [
        {
          id: "r_tinker_maj",
          role: "majority",
          label: "Majority Rationale",
          text: "Students do not shed their 1st Amendment rights at the schoolhouse gate; peaceful symbolic speech cannot be banned without material disruption."
        },
        {
          id: "r_tinker_dis",
          role: "dissent",
          label: "Dissenting Rationale",
          text: "School administrators should have blanket authority to ban any political symbol on campus regardless of whether disruption occurs."
        }
      ],
      verificationPassNote: "Verified! Tinker v. Des Moines (1969) protects non-disruptive student symbolic speech under the 1st Amendment, and Marbury anchors the Court\u2019s power to invalidate the policy.",
      hint: "Connect the 1st Amendment with Tinker v. Des Moines and cite Marbury v. Madison to strike down the ban."
    }
  ];
  function getClauseById(id) {
    if (!id) return void 0;
    return CONSTITUTIONAL_CLAUSES.find((c) => c.id === id);
  }
  function getPrecedentById(id) {
    if (!id) return void 0;
    return PRECEDENT_CASES.find((p) => p.id === id);
  }

  // src/deskCanvas.ts
  var DeskCanvas = class {
    bgCanvas;
    bgCtx;
    fxCanvas;
    fxCtx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    motes = [];
    particles = [];
    shockwaves = [];
    connections = [];
    dragTether = null;
    shakeTime = 0;
    shakeIntensity = 0;
    constructor(bgCanvas, fxCanvas) {
      this.bgCanvas = bgCanvas;
      this.fxCanvas = fxCanvas;
      const bgCtx = bgCanvas.getContext("2d");
      const fxCtx = fxCanvas.getContext("2d");
      if (!bgCtx || !fxCtx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.bgCtx = bgCtx;
      this.fxCtx = fxCtx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/marble_desk.png";
      this.initMotes();
      this.resize();
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random() * 1400,
          y: Math.random() * 900,
          vx: (Math.random() - 0.5) * 9,
          vy: -4 - Math.random() * 7,
          radius: 1.1 + Math.random() * 2,
          alpha: 0.14 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      for (const c of [this.bgCanvas, this.fxCanvas]) {
        c.width = Math.round(this.width * this.dpr);
        c.height = Math.round(this.height * this.dpr);
        c.style.width = `${this.width}px`;
        c.style.height = `${this.height}px`;
      }
    }
    setConnections(connections) {
      this.connections = connections;
    }
    setDragTether(tether) {
      this.dragTether = tether;
    }
    triggerStampEffect(x, y, passed) {
      this.shakeTime = 0.24;
      this.shakeIntensity = passed ? 5 : 7;
      const primaryColor = passed ? "#9e1b24" : "#b8252a";
      const accentColor = passed ? "#c89b3c" : "#7f1d1d";
      this.shockwaves.push({
        x,
        y,
        radius: 18,
        maxRadius: 155,
        alpha: 0.72,
        color: primaryColor
      });
      const count = passed ? 26 : 18;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 75 + Math.random() * 195;
        const maxLife = 0.45 + Math.random() * 0.45;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2.2 + Math.random() * 3.8,
          color: i % 3 === 0 ? accentColor : primaryColor,
          alpha: 0.94,
          life: maxLife,
          maxLife
        });
      }
    }
    triggerLinkSparkle(x, y) {
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 95;
        const maxLife = 0.35 + Math.random() * 0.3;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 2.6,
          color: i % 2 === 0 ? "#f0c75e" : "#fff5cc",
          alpha: 0.95,
          life: maxLife,
          maxLife
        });
      }
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.time += clampedDt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
      }
      for (const m of this.motes) {
        m.x += m.vx * clampedDt;
        m.y += m.vy * clampedDt;
        if (m.y < -12) {
          m.y = this.height + 12;
          m.x = Math.random() * this.width;
        }
        if (m.x < -12) m.x = this.width + 12;
        if (m.x > this.width + 12) m.x = -12;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= clampedDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= Math.pow(0.08, clampedDt);
        p.vy *= Math.pow(0.08, clampedDt);
        p.alpha = Math.max(0, p.life / p.maxLife);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const s = this.shockwaves[i];
        s.radius += 340 * clampedDt;
        s.alpha = Math.max(0, 1 - s.radius / s.maxRadius) * 0.7;
        if (s.radius >= s.maxRadius) {
          this.shockwaves.splice(i, 1);
        }
      }
    }
    render() {
      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0) {
        const decay = this.shakeTime / 0.24;
        sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
        sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      }
      const bg = this.bgCtx;
      bg.save();
      bg.scale(this.dpr, this.dpr);
      bg.translate(sx, sy);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let ox = 0;
        let oy = 0;
        if (viewRatio > imgRatio) {
          drawH = this.width / imgRatio;
          oy = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgRatio;
          ox = (this.width - drawW) * 0.5;
        }
        bg.drawImage(this.bgImg, ox, oy, drawW, drawH);
      } else {
        const grad = bg.createLinearGradient(0, 0, this.width, this.height);
        grad.addColorStop(0, "#f4ede0");
        grad.addColorStop(0.5, "#ede2cf");
        grad.addColorStop(1, "#dfd1b8");
        bg.fillStyle = grad;
        bg.fillRect(0, 0, this.width, this.height);
      }
      const vig = bg.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        this.width * 0.22,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.72
      );
      vig.addColorStop(0, "rgba(255, 250, 240, 0.04)");
      vig.addColorStop(1, "rgba(34, 22, 12, 0.24)");
      bg.fillStyle = vig;
      bg.fillRect(0, 0, this.width, this.height);
      for (const m of this.motes) {
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.8 + m.phase);
        bg.beginPath();
        bg.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        bg.fillStyle = `rgba(212, 168, 72, ${(m.alpha * pulse).toFixed(3)})`;
        bg.fill();
      }
      bg.restore();
      const fx = this.fxCtx;
      fx.save();
      fx.setTransform(1, 0, 0, 1, 0, 0);
      fx.clearRect(0, 0, this.fxCanvas.width, this.fxCanvas.height);
      fx.scale(this.dpr, this.dpr);
      fx.translate(sx, sy);
      for (const conn of this.connections) {
        if (!conn.fromEl.isConnected || !conn.toEl.isConnected) continue;
        const fromRect = conn.fromEl.getBoundingClientRect();
        const toRect = conn.toEl.getBoundingClientRect();
        if (fromRect.width === 0 || toRect.width === 0) continue;
        const isFromLeft = fromRect.left < toRect.left;
        const x1 = isFromLeft ? fromRect.right - 2 : fromRect.left + 2;
        const y1 = fromRect.top + fromRect.height * 0.5;
        const x2 = isFromLeft ? toRect.left + 2 : toRect.right - 2;
        const y2 = toRect.top + toRect.height * 0.5;
        this.drawGoldCurve(fx, x1, y1, x2, y2, conn.kind === "clause", false);
      }
      if (this.dragTether) {
        this.drawGoldCurve(
          fx,
          this.dragTether.fromX,
          this.dragTether.fromY,
          this.dragTether.toX,
          this.dragTether.toY,
          this.dragTether.kind === "clause",
          true
        );
      }
      for (const s of this.shockwaves) {
        fx.save();
        fx.beginPath();
        fx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        fx.strokeStyle = s.color;
        fx.globalAlpha = s.alpha;
        fx.lineWidth = 3;
        fx.stroke();
        fx.restore();
      }
      for (const p of this.particles) {
        fx.save();
        fx.globalAlpha = p.alpha;
        fx.fillStyle = p.color;
        fx.beginPath();
        fx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        fx.fill();
        fx.restore();
      }
      fx.restore();
    }
    drawGoldCurve(ctx, x1, y1, x2, y2, isClause, isDashed) {
      const dx = Math.abs(x2 - x1);
      const cpOffset = Math.max(36, Math.min(115, dx * 0.48));
      const dir = x2 >= x1 ? 1 : -1;
      const cx1 = x1 + dir * cpOffset;
      const cy1 = y1;
      const cx2 = x2 - dir * cpOffset;
      const cy2 = y2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 2);
      ctx.bezierCurveTo(cx1, cy1 + 2, cx2, cy2 + 2, x2, y2 + 2);
      ctx.strokeStyle = "rgba(34, 22, 10, 0.22)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
      ctx.strokeStyle = isClause ? "rgba(224, 173, 60, 0.45)" : "rgba(218, 160, 48, 0.48)";
      ctx.lineWidth = isDashed ? 6 : 8;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, "#b98324");
      grad.addColorStop(0.5, "#fae08c");
      grad.addColorStop(1, "#c48f2c");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.8;
      if (isDashed) {
        ctx.setLineDash([8, 6]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (!isDashed) {
        const t = (this.time * 0.55 + (isClause ? 0 : 0.4)) % 1;
        const inv = 1 - t;
        const px = inv * inv * inv * x1 + 3 * inv * inv * t * cx1 + 3 * inv * t * t * cx2 + t * t * t * x2;
        const py = inv * inv * inv * y1 + 3 * inv * inv * t * cy1 + 3 * inv * t * t * cy2 + t * t * t * y2;
        ctx.beginPath();
        ctx.arc(px, py, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = "#fff8d6";
        ctx.shadowColor = "#f0c14b";
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (const [bx, by] of [
        [x1, y1],
        [x2, y2]
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = "#f2cf74";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#6f4b10";
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // src/verifier.ts
  function verifyOpinionDraft(docketCase, draft, attemptNumber, streak) {
    const citedPrecedents = draft.precedentIds.map((id) => getPrecedentById(id)).filter((p) => Boolean(p));
    const overturned = citedPrecedents.find((p) => p.isOverturned);
    if (overturned) {
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "OVERTURNED PRECEDENT",
        headline: `Stare Decisis Violation: ${overturned.name} (${overturned.year})`,
        explanation: `${overturned.name} (${overturned.year}) is no longer binding law\u2014it was expressly overruled by ${overturned.overturnedBy}. Remove it and cite the controlling landmark precedent instead.`,
        errorType: "overturned",
        pointsAwarded: 0
      };
    }
    if (docketCase.requiresSupremacyAnchor && !draft.precedentIds.includes("marbury")) {
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "MISSING SUPREMACY ANCHOR",
        headline: "Constitutional Supremacy Omitted",
        explanation: "To strike down an unconstitutional statute, your opinion must anchor judicial review in Marbury v. Madison (1803) alongside the controlling substantive precedent.",
        errorType: "supremacy",
        pointsAwarded: 0
      };
    }
    if (draft.clauseId !== docketCase.expectedClauseId) {
      const chosen = getClauseById(draft.clauseId);
      const chosenLabel = chosen ? chosen.shortTitle : "No clause";
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "CLAUSE MISMATCH",
        headline: `Constitutional Text Mismatch (${chosenLabel})`,
        explanation: `The challenged statute does not turn on ${chosenLabel}. Re-read the statute summary and link the specific Constitutional Clause directly governing this issue.`,
        errorType: "clause",
        pointsAwarded: 0
      };
    }
    const expectedSet = new Set(docketCase.expectedPrecedentIds);
    const chosenSet = new Set(draft.precedentIds);
    const exactPrecedents = expectedSet.size === chosenSet.size && [...expectedSet].every((id) => chosenSet.has(id));
    if (!exactPrecedents) {
      const missingCount = docketCase.expectedPrecedentIds.filter(
        (id) => !chosenSet.has(id)
      ).length;
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "PRECEDENT CHAIN ERROR",
        headline: missingCount > 0 ? "Incomplete or Incorrect Precedent Chain" : "Unrelated Precedent Cited",
        explanation: "Review the holdings in your leather-bound reporters on the right. Every linked volume must directly control this constitutional question.",
        errorType: "precedent",
        pointsAwarded: 0
      };
    }
    if (draft.verdict !== docketCase.expectedVerdict) {
      const expectedLabel = docketCase.expectedVerdict === "strike_down" ? "Strike Down Statute" : "Uphold Statute";
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "HOLDING REVERSED",
        headline: `Verdict Conflicts with Binding Precedent`,
        explanation: `Your constitutional clause and precedent chain point to "${expectedLabel}." Re-examine whether the challenged statute survives appellate review.`,
        errorType: "verdict",
        pointsAwarded: 0
      };
    }
    const chosenRationale = docketCase.rationales.find(
      (r) => r.id === draft.rationaleId
    );
    if (!chosenRationale || chosenRationale.role !== "majority") {
      return {
        passed: false,
        stampText: "REMANDED",
        stampSubtext: "DISSENTING RATIONALE",
        headline: "Dissenting View Selected for Majority Opinion",
        explanation: "You drafted a dissenting rationale that contradicts controlling Supreme Court precedent. Select the Majority Rationale that faithfully applies stare decisis.",
        errorType: "rationale",
        pointsAwarded: 0
      };
    }
    const basePoints = attemptNumber === 1 ? 250 : Math.max(100, 250 - (attemptNumber - 1) * 60);
    const streakBonus = attemptNumber === 1 ? streak * 35 : 0;
    const totalPoints = basePoints + streakBonus;
    const verdictSeal = docketCase.expectedVerdict === "strike_down" ? "STRUCK DOWN" : "UPHELD";
    return {
      passed: true,
      stampText: "VERIFIED",
      stampSubtext: verdictSeal,
      headline: `Opinion Verified \u2022 Statute ${docketCase.expectedVerdict === "strike_down" ? "Struck Down" : "Upheld"}`,
      explanation: docketCase.verificationPassNote,
      pointsAwarded: totalPoints
    };
  }

  // src/main.ts
  var RUSH_DURATION_SECONDS = 180;
  var RUSH_BONUS_SECONDS = 12;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScoreStandard: 0,
    bestScoreRush: 0,
    bestAccuracy: 0,
    docketsCompleted: 0,
    muted: false
  };
  var MarbleDocketGame = class {
    canvas;
    audio;
    saveData = { ...DEFAULT_SAVE };
    screen = "title";
    mode = "standard";
    paused = false;
    caseIndex = 0;
    score = 0;
    lives = 3;
    streak = 0;
    attemptsOnCurrent = 0;
    totalSubmissions = 0;
    firstTryPasses = 0;
    timeRemaining = RUSH_DURATION_SECONDS;
    lastTickSecond = -1;
    hintVisible = false;
    draft = {
      clauseId: null,
      precedentIds: [],
      verdict: null,
      rationaleId: null
    };
    currentRationaleOrder = DOCKET_CASES[0].rationales;
    lastResult = null;
    caseRecords = [];
    activeDrag = null;
    lastFrameTime = performance.now();
    // DOM References
    appShell = document.getElementById("app-shell");
    titleOverlay = document.getElementById("title-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    dragGhost = document.getElementById("drag-ghost");
    hudModePill = document.getElementById("hud-mode-pill");
    hudCase = document.getElementById("hud-case");
    hudScore = document.getElementById("hud-score");
    hudAccuracy = document.getElementById("hud-accuracy");
    hudTimer = document.getElementById("hud-timer");
    hudTimerChip = document.getElementById("hud-timer-chip");
    btnHint = document.getElementById("btn-hint");
    btnMute = document.getElementById("btn-mute");
    btnMenu = document.getElementById("btn-menu");
    clauseListEl = document.getElementById("clause-list");
    clauseInspectorText = document.getElementById("clause-inspector-text");
    precedentListEl = document.getElementById("precedent-list");
    digestStatusEl = document.getElementById("digest-status");
    digestTextEl = document.getElementById("digest-text");
    docketNumberEl = document.getElementById("docket-number");
    statuteNameEl = document.getElementById("statute-name");
    caseTitleEl = document.getElementById("case-title");
    statuteSummaryEl = document.getElementById("statute-summary");
    lowerRulingEl = document.getElementById("lower-ruling");
    requiredCountLabel = document.getElementById("required-count-label");
    hintInlineEl = document.getElementById("hint-inline");
    slotClauseEl = document.getElementById("slot-clause");
    precedentSlotsEl = document.getElementById("precedent-slots");
    btnStrike = document.getElementById("btn-strike");
    btnUphold = document.getElementById("btn-uphold");
    rationaleGridEl = document.getElementById("rationale-grid");
    btnClear = document.getElementById("btn-clear");
    btnSubmit = document.getElementById("btn-submit");
    stampSealEl = document.getElementById("stamp-seal");
    stampSealMainEl = document.getElementById("stamp-seal-main");
    stampSealSubEl = document.getElementById("stamp-seal-sub");
    feedbackBarEl = document.getElementById("feedback-bar");
    feedbackHeadlineEl = document.getElementById("feedback-headline");
    feedbackTextEl = document.getElementById("feedback-text");
    btnFeedbackNext = document.getElementById("btn-feedback-next");
    modeStandardBtn = document.getElementById("mode-standard");
    modeRushBtn = document.getElementById("mode-rush");
    btnStart = document.getElementById("btn-start");
    recStandardEl = document.getElementById("rec-standard");
    recRushEl = document.getElementById("rec-rush");
    recAccuracyEl = document.getElementById("rec-accuracy");
    summaryKickerEl = document.getElementById("summary-kicker");
    summaryTitleEl = document.getElementById("summary-title");
    summarySubtitleEl = document.getElementById("summary-subtitle");
    sumScoreEl = document.getElementById("sum-score");
    sumAccuracyEl = document.getElementById("sum-accuracy");
    sumVerifiedEl = document.getElementById("sum-verified");
    summaryListEl = document.getElementById("summary-list");
    btnPlayAgain = document.getElementById("btn-play-again");
    btnSwitchMode = document.getElementById("btn-switch-mode");
    constructor() {
      const canvasEl = document.getElementById("desk-canvas");
      const linksCanvasEl = document.getElementById("links-canvas");
      this.canvas = new DeskCanvas(canvasEl, linksCanvasEl);
      this.audio = new DeskAudio(false);
      this.buildStaticLibraryCards();
      this.bindEvents();
      this.registerWindowHandle();
      void this.hydrateSave();
      this.lastFrameTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    async hydrateSave() {
      try {
        const raw = await loadState("marble_docket_records", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            schemaVersion: 1,
            bestScoreStandard: Number.isFinite(raw.bestScoreStandard) ? Number(raw.bestScoreStandard) : 0,
            bestScoreRush: Number.isFinite(raw.bestScoreRush) ? Number(raw.bestScoreRush) : 0,
            bestAccuracy: Number.isFinite(raw.bestAccuracy) ? Number(raw.bestAccuracy) : 0,
            docketsCompleted: Number.isFinite(raw.docketsCompleted) ? Number(raw.docketsCompleted) : 0,
            muted: Boolean(raw.muted)
          };
        }
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      this.updateRecordDisplay();
      this.updateMuteLabel();
      registerAutoSave(() => ({ marble_docket_records: this.saveData }), {
        intervalMs: 15e3
      });
    }
    persistSave() {
      void saveState("marble_docket_records", this.saveData);
      this.updateRecordDisplay();
    }
    updateRecordDisplay() {
      this.recStandardEl.textContent = String(this.saveData.bestScoreStandard);
      this.recRushEl.textContent = String(this.saveData.bestScoreRush);
      this.recAccuracyEl.textContent = `${this.saveData.bestAccuracy}%`;
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: Off" : "Sound: On";
    }
    buildStaticLibraryCards() {
      this.clauseListEl.innerHTML = "";
      for (const clause of CONSTITUTIONAL_CLAUSES) {
        const card = document.createElement("div");
        card.className = "clause-card";
        card.dataset.clauseId = clause.id;
        card.tabIndex = 0;
        card.innerHTML = `
        <div class="clause-card-top">
          <span class="clause-title">${clause.shortTitle}</span>
          <span class="clause-cite">${clause.citation}</span>
        </div>
        <div class="clause-principle">${clause.principle}</div>
      `;
        card.addEventListener("mouseenter", () => {
          this.clauseInspectorText.textContent = `"${clause.excerpt}"`;
        });
        card.addEventListener("pointerdown", (e) => {
          if (this.screen !== "playing" || this.lastResult?.passed) return;
          this.clauseInspectorText.textContent = `"${clause.excerpt}"`;
          this.beginPointerDrag(e, "clause", clause.id, clause.shortTitle, card);
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.toggleClauseLink(clause.id);
          }
        });
        this.clauseListEl.appendChild(card);
      }
      this.precedentListEl.innerHTML = "";
      for (const prec of PRECEDENT_CASES) {
        const book = document.createElement("div");
        book.className = "book-card";
        book.dataset.precedentId = prec.id;
        book.tabIndex = 0;
        const imgSrc = prec.bookStyle === "red" ? "assets/sprites/leather_book_red.png" : "assets/sprites/leather_book_navy.png";
        book.innerHTML = `
        <img class="book-thumb" src="${imgSrc}" alt="" draggable="false" />
        <div class="book-info">
          <div class="book-name-row">
            <span class="book-name">${prec.name}</span>
            <span class="book-year">${prec.year}</span>
          </div>
          <div class="book-sub">${prec.clauseHint}</div>
        </div>
      `;
        book.addEventListener("mouseenter", () => {
          this.showPrecedentDigest(prec.id);
        });
        book.addEventListener("pointerdown", (e) => {
          if (this.screen !== "playing" || this.lastResult?.passed) return;
          this.showPrecedentDigest(prec.id);
          this.beginPointerDrag(e, "precedent", prec.id, `${prec.name} (${prec.year})`, book);
        });
        book.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.togglePrecedentLink(prec.id);
          }
        });
        this.precedentListEl.appendChild(book);
      }
    }
    showPrecedentDigest(id) {
      const prec = getPrecedentById(id);
      if (!prec) return;
      this.digestStatusEl.textContent = `${prec.name} (${prec.year}) \u2014 ${prec.statusNote}`;
      this.digestTextEl.textContent = prec.holding;
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.canvas.resize();
        this.syncCanvasLinks();
      });
      this.modeStandardBtn.addEventListener("click", () => this.selectMode("standard"));
      this.modeRushBtn.addEventListener("click", () => this.selectMode("rush"));
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startGame(this.mode);
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playPaper();
        this.hintVisible = !this.hintVisible;
        this.hintInlineEl.classList.toggle("visible", this.hintVisible);
        this.syncCanvasLinks();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.saveData.muted = muted;
        this.updateMuteLabel();
        this.persistSave();
      });
      this.btnMenu.addEventListener("click", () => {
        this.audio.playPaper();
        this.screen = "title";
        this.appShell.classList.add("hidden");
        this.summaryOverlay.classList.add("hidden");
        this.titleOverlay.classList.remove("hidden");
        this.canvas.setConnections([]);
      });
      this.slotClauseEl.addEventListener("click", () => {
        if (this.draft.clauseId && !this.lastResult?.passed) {
          this.draft.clauseId = null;
          this.audio.playUnlink();
          this.clearRemandBanner();
          this.renderDraft();
        }
      });
      this.btnStrike.addEventListener("click", () => {
        if (this.lastResult?.passed) return;
        this.audio.unlockAndStartBgm();
        this.audio.playPaper();
        this.draft.verdict = "strike_down";
        this.clearRemandBanner();
        this.renderDraft();
      });
      this.btnUphold.addEventListener("click", () => {
        if (this.lastResult?.passed) return;
        this.audio.unlockAndStartBgm();
        this.audio.playPaper();
        this.draft.verdict = "uphold";
        this.clearRemandBanner();
        this.renderDraft();
      });
      this.btnClear.addEventListener("click", () => {
        if (this.lastResult?.passed) return;
        this.audio.playUnlink();
        this.draft = {
          clauseId: null,
          precedentIds: [],
          verdict: null,
          rationaleId: null
        };
        this.clearRemandBanner();
        this.renderDraft();
      });
      this.btnSubmit.addEventListener("click", () => this.submitOpinion());
      this.btnFeedbackNext.addEventListener("click", () => {
        if (this.lastResult?.passed) {
          this.advanceCase();
        } else {
          this.clearRemandBanner();
          this.audio.playPaper();
        }
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startGame(this.mode);
      });
      this.btnSwitchMode.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const nextMode = this.mode === "standard" ? "rush" : "standard";
        this.selectMode(nextMode);
        this.startGame(nextMode);
      });
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", () => this.cancelDrag());
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startGame(this.mode);
        } else if (this.screen === "playing" && e.key === "Enter") {
          if (this.lastResult?.passed) {
            this.advanceCase();
          } else if (!this.btnSubmit.disabled) {
            this.submitOpinion();
          }
        }
      });
    }
    beginPointerDrag(e, kind, id, label, sourceEl) {
      this.audio.unlockAndStartBgm();
      this.activeDrag = {
        kind,
        id,
        label,
        sourceEl,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        moved: false
      };
    }
    onPointerMove(e) {
      if (!this.activeDrag) return;
      const dx = e.clientX - this.activeDrag.startX;
      const dy = e.clientY - this.activeDrag.startY;
      if (!this.activeDrag.moved && Math.hypot(dx, dy) > 8) {
        this.activeDrag.moved = true;
        this.dragGhost.textContent = this.activeDrag.label;
        this.dragGhost.style.display = "block";
      }
      if (!this.activeDrag.moved) return;
      this.activeDrag.currentX = e.clientX;
      this.activeDrag.currentY = e.clientY;
      this.dragGhost.style.left = `${e.clientX}px`;
      this.dragGhost.style.top = `${e.clientY}px`;
      const rect = this.activeDrag.sourceEl.getBoundingClientRect();
      const fromX = this.activeDrag.kind === "clause" ? rect.right : rect.left;
      const fromY = rect.top + rect.height * 0.5;
      this.canvas.setDragTether({
        fromX,
        fromY,
        toX: e.clientX,
        toY: e.clientY,
        kind: this.activeDrag.kind
      });
      this.highlightDropTarget(e.clientX, e.clientY);
    }
    highlightDropTarget(x, y) {
      const slots = document.querySelectorAll(".drop-slot");
      slots.forEach((s) => s.classList.remove("drag-over"));
      if (!this.activeDrag) return;
      const target = this.findDropSlotAt(x, y, this.activeDrag.kind);
      if (target) {
        target.classList.add("drag-over");
      }
    }
    findDropSlotAt(x, y, kind) {
      const selector = kind === "clause" ? '[data-slot="clause"]' : '[data-slot="precedent"]';
      const candidates = document.querySelectorAll(selector);
      for (const el of candidates) {
        const r = el.getBoundingClientRect();
        if (x >= r.left - 18 && x <= r.right + 18 && y >= r.top - 14 && y <= r.bottom + 14) {
          return el;
        }
      }
      return null;
    }
    onPointerUp(e) {
      if (!this.activeDrag) return;
      const drag = this.activeDrag;
      this.cancelDrag();
      if (!drag.moved) {
        if (drag.kind === "clause") {
          this.toggleClauseLink(drag.id);
        } else {
          this.togglePrecedentLink(drag.id);
        }
        return;
      }
      const opinionRect = document.getElementById("opinion-card").getBoundingClientRect();
      const droppedOnOpinion = e.clientX >= opinionRect.left - 16 && e.clientX <= opinionRect.right + 16 && e.clientY >= opinionRect.top - 16 && e.clientY <= opinionRect.bottom + 16;
      const slot = this.findDropSlotAt(e.clientX, e.clientY, drag.kind);
      if (slot || droppedOnOpinion) {
        if (drag.kind === "clause") {
          this.linkClause(drag.id);
        } else {
          const slotIdx = slot?.dataset.index ? Number(slot.dataset.index) : void 0;
          this.linkPrecedent(drag.id, slotIdx);
        }
      }
    }
    cancelDrag() {
      this.activeDrag = null;
      this.dragGhost.style.display = "none";
      this.canvas.setDragTether(null);
      document.querySelectorAll(".drop-slot.drag-over").forEach((s) => s.classList.remove("drag-over"));
    }
    getCurrentCase() {
      return DOCKET_CASES[Math.min(this.caseIndex, DOCKET_CASES.length - 1)];
    }
    getRequiredPrecedentCount() {
      return this.getCurrentCase().expectedPrecedentIds.length;
    }
    toggleClauseLink(clauseId) {
      if (this.lastResult?.passed) return;
      if (this.draft.clauseId === clauseId) {
        this.draft.clauseId = null;
        this.audio.playUnlink();
      } else {
        this.linkClause(clauseId);
        return;
      }
      this.clearRemandBanner();
      this.renderDraft();
    }
    linkClause(clauseId) {
      if (this.lastResult?.passed) return;
      this.draft.clauseId = clauseId;
      this.audio.playLink();
      const r = this.slotClauseEl.getBoundingClientRect();
      this.canvas.triggerLinkSparkle(r.left + r.width * 0.5, r.top + r.height * 0.5);
      this.clearRemandBanner();
      this.renderDraft();
    }
    togglePrecedentLink(precedentId) {
      if (this.lastResult?.passed) return;
      const existingIdx = this.draft.precedentIds.indexOf(precedentId);
      if (existingIdx >= 0) {
        this.draft.precedentIds.splice(existingIdx, 1);
        this.audio.playUnlink();
        this.clearRemandBanner();
        this.renderDraft();
        return;
      }
      this.linkPrecedent(precedentId);
    }
    linkPrecedent(precedentId, targetSlotIndex) {
      if (this.lastResult?.passed) return;
      const maxSlots = this.getRequiredPrecedentCount();
      const existingIdx = this.draft.precedentIds.indexOf(precedentId);
      if (existingIdx >= 0) return;
      if (typeof targetSlotIndex === "number" && targetSlotIndex >= 0 && targetSlotIndex < maxSlots) {
        this.draft.precedentIds[targetSlotIndex] = precedentId;
        this.draft.precedentIds = this.draft.precedentIds.filter(Boolean);
      } else if (this.draft.precedentIds.length < maxSlots) {
        this.draft.precedentIds.push(precedentId);
      } else {
        this.draft.precedentIds[maxSlots - 1] = precedentId;
      }
      this.audio.playLink();
      const slotEls = this.precedentSlotsEl.querySelectorAll(".drop-slot");
      const lastSlot = slotEls[Math.min(this.draft.precedentIds.length - 1, slotEls.length - 1)];
      if (lastSlot) {
        const r = lastSlot.getBoundingClientRect();
        this.canvas.triggerLinkSparkle(r.left + r.width * 0.5, r.top + r.height * 0.5);
      }
      this.clearRemandBanner();
      this.renderDraft();
    }
    selectMode(mode) {
      this.mode = mode;
      this.modeStandardBtn.classList.toggle("active", mode === "standard");
      this.modeRushBtn.classList.toggle("active", mode === "rush");
    }
    startGame(mode) {
      if (mode) this.selectMode(mode);
      this.screen = "playing";
      this.paused = false;
      this.caseIndex = 0;
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.attemptsOnCurrent = 0;
      this.totalSubmissions = 0;
      this.firstTryPasses = 0;
      this.timeRemaining = RUSH_DURATION_SECONDS;
      this.lastTickSecond = -1;
      this.caseRecords = [];
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.appShell.classList.remove("hidden");
      this.hudModePill.textContent = this.mode === "rush" ? "DOCKET RUSH" : "STANDARD REVIEW";
      this.hudModePill.classList.toggle("rush", this.mode === "rush");
      this.audio.playPaper();
      this.loadCase(0);
    }
    loadCase(index) {
      this.caseIndex = index;
      const c = this.getCurrentCase();
      this.attemptsOnCurrent = 0;
      this.lastResult = null;
      this.hintVisible = false;
      this.draft = {
        clauseId: null,
        precedentIds: [],
        verdict: null,
        rationaleId: null
      };
      this.currentRationaleOrder = index % 2 === 1 ? [c.rationales[1], c.rationales[0]] : [c.rationales[0], c.rationales[1]];
      this.docketNumberEl.textContent = c.docketNumber;
      this.statuteNameEl.textContent = c.statuteName;
      this.caseTitleEl.textContent = c.title;
      this.statuteSummaryEl.textContent = c.summary;
      this.lowerRulingEl.textContent = `Lower Court: ${c.lowerCourtRuling}`;
      this.hintInlineEl.textContent = `Bench Hint: ${c.hint}`;
      this.hintInlineEl.classList.remove("visible");
      const precCount = c.expectedPrecedentIds.length;
      this.requiredCountLabel.textContent = `1 Clause \u2022 ${precCount} Precedent${precCount > 1 ? "s" : ""}`;
      this.stampSealEl.classList.remove("visible", "verified");
      this.feedbackBarEl.classList.remove("visible", "pass", "fail");
      this.renderDraft();
      this.updateHud();
    }
    clearRemandBanner() {
      if (this.lastResult && !this.lastResult.passed) {
        this.lastResult = null;
        this.stampSealEl.classList.remove("visible", "verified");
        this.feedbackBarEl.classList.remove("visible", "pass", "fail");
      }
    }
    renderDraft() {
      const c = this.getCurrentCase();
      const maxSlots = c.expectedPrecedentIds.length;
      const clause = getClauseById(this.draft.clauseId);
      if (clause) {
        this.slotClauseEl.classList.add("filled");
        this.slotClauseEl.innerHTML = `
        <span class="slot-value">${clause.shortTitle}</span>
        <button class="slot-remove" type="button" aria-label="Remove clause">\u2715</button>
      `;
      } else {
        this.slotClauseEl.classList.remove("filled");
        this.slotClauseEl.innerHTML = `<span class="slot-placeholder">Drop or click a Clause</span>`;
      }
      this.precedentSlotsEl.innerHTML = "";
      for (let i = 0; i < maxSlots; i++) {
        const slot = document.createElement("div");
        slot.className = "drop-slot";
        slot.dataset.slot = "precedent";
        slot.dataset.index = String(i);
        slot.tabIndex = 0;
        const precId = this.draft.precedentIds[i] ?? null;
        const prec = getPrecedentById(precId);
        if (prec) {
          slot.classList.add("filled");
          slot.innerHTML = `
          <span class="slot-value">${prec.name} (${prec.year})</span>
          <button class="slot-remove" type="button" aria-label="Remove precedent">\u2715</button>
        `;
          slot.addEventListener("click", () => {
            if (this.lastResult?.passed) return;
            this.draft.precedentIds.splice(i, 1);
            this.audio.playUnlink();
            this.clearRemandBanner();
            this.renderDraft();
          });
        } else {
          const placeholder = i === 0 ? "Drop or click Primary Precedent" : "Drop or click Supremacy / Review Anchor";
          slot.innerHTML = `<span class="slot-placeholder">${placeholder}</span>`;
        }
        this.precedentSlotsEl.appendChild(slot);
      }
      this.btnStrike.classList.toggle("selected-strike", this.draft.verdict === "strike_down");
      this.btnUphold.classList.toggle("selected-uphold", this.draft.verdict === "uphold");
      this.rationaleGridEl.innerHTML = "";
      this.currentRationaleOrder.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rationale-option";
        if (this.draft.rationaleId === opt.id) {
          btn.classList.add("selected");
        }
        const tag = idx === 0 ? "Opinion Rationale A" : "Opinion Rationale B";
        btn.innerHTML = `
        <div class="rationale-tag">${tag}</div>
        <div class="rationale-text">${opt.text}</div>
      `;
        btn.addEventListener("click", () => {
          if (this.lastResult?.passed) return;
          this.audio.unlockAndStartBgm();
          this.audio.playPaper();
          this.draft.rationaleId = opt.id;
          this.clearRemandBanner();
          this.renderDraft();
        });
        this.rationaleGridEl.appendChild(btn);
      });
      this.clauseListEl.querySelectorAll(".clause-card").forEach((el) => {
        el.classList.toggle("linked", el.dataset.clauseId === this.draft.clauseId);
      });
      this.precedentListEl.querySelectorAll(".book-card").forEach((el) => {
        const id = el.dataset.precedentId ?? "";
        el.classList.toggle("linked", this.draft.precedentIds.includes(id));
      });
      const ready = Boolean(this.draft.clauseId) && this.draft.precedentIds.length === maxSlots && Boolean(this.draft.verdict) && Boolean(this.draft.rationaleId) && !this.lastResult?.passed;
      this.btnSubmit.disabled = !ready;
      requestAnimationFrame(() => this.syncCanvasLinks());
    }
    syncCanvasLinks() {
      if (this.screen !== "playing") {
        this.canvas.setConnections([]);
        return;
      }
      const connections = [];
      if (this.draft.clauseId) {
        const fromEl = this.clauseListEl.querySelector(
          `[data-clause-id="${this.draft.clauseId}"]`
        );
        if (fromEl) {
          connections.push({
            fromEl,
            toEl: this.slotClauseEl,
            kind: "clause"
          });
        }
      }
      const precSlotEls = this.precedentSlotsEl.querySelectorAll(".drop-slot");
      this.draft.precedentIds.forEach((precId, idx) => {
        const fromEl = this.precedentListEl.querySelector(
          `[data-precedent-id="${precId}"]`
        );
        const toEl = precSlotEls[idx];
        if (fromEl && toEl) {
          connections.push({
            fromEl,
            toEl,
            kind: "precedent"
          });
        }
      });
      this.canvas.setConnections(connections);
    }
    submitOpinion() {
      if (this.screen !== "playing" || this.btnSubmit.disabled) return;
      this.audio.unlockAndStartBgm();
      const currentCase = this.getCurrentCase();
      this.attemptsOnCurrent += 1;
      this.totalSubmissions += 1;
      const result = verifyOpinionDraft(
        currentCase,
        this.draft,
        this.attemptsOnCurrent,
        this.streak
      );
      this.lastResult = result;
      this.audio.playStamp();
      navigator.vibrate?.(result.passed ? 18 : [20, 40, 20]);
      const opinionRect = document.getElementById("opinion-card").getBoundingClientRect();
      this.canvas.triggerStampEffect(
        opinionRect.left + opinionRect.width * 0.5,
        opinionRect.top + opinionRect.height * 0.46,
        result.passed
      );
      this.stampSealMainEl.textContent = result.stampText;
      this.stampSealSubEl.textContent = result.stampSubtext;
      this.stampSealEl.classList.remove("visible");
      void this.stampSealEl.offsetWidth;
      this.stampSealEl.classList.add("visible");
      this.stampSealEl.classList.toggle("verified", result.passed);
      this.feedbackHeadlineEl.textContent = result.headline;
      this.feedbackTextEl.textContent = result.explanation;
      this.feedbackBarEl.classList.add("visible");
      this.feedbackBarEl.classList.toggle("pass", result.passed);
      this.feedbackBarEl.classList.toggle("fail", !result.passed);
      if (result.passed) {
        this.score += result.pointsAwarded;
        const passedFirstTry = this.attemptsOnCurrent === 1;
        if (passedFirstTry) {
          this.firstTryPasses += 1;
          this.streak += 1;
          if (this.mode === "rush") {
            this.timeRemaining = Math.min(
              RUSH_DURATION_SECONDS,
              this.timeRemaining + RUSH_BONUS_SECONDS
            );
          }
        } else {
          this.streak = 0;
        }
        this.caseRecords.push({
          caseId: currentCase.id,
          title: currentCase.title,
          attempts: this.attemptsOnCurrent,
          passedFirstTry,
          points: result.pointsAwarded
        });
        this.btnFeedbackNext.textContent = this.caseIndex + 1 < DOCKET_CASES.length ? "Next Docket Case \u2192" : "View Clerk Summary \u2192";
        setTimeout(() => this.audio.playVerified(), 140);
      } else {
        this.streak = 0;
        this.btnFeedbackNext.textContent = "Revise Draft";
        setTimeout(() => this.audio.playRemanded(), 140);
      }
      this.btnSubmit.disabled = true;
      this.updateHud();
    }
    advanceCase() {
      this.audio.playPaper();
      if (this.caseIndex + 1 < DOCKET_CASES.length) {
        this.loadCase(this.caseIndex + 1);
      } else {
        this.finishDocket(false);
      }
    }
    finishDocket(timedOut) {
      this.screen = "gameover";
      this.canvas.setConnections([]);
      if (!timedOut && this.mode === "rush") {
        this.score += Math.round(this.timeRemaining * 4);
      }
      const accuracy = this.computeAccuracy();
      const verifiedCount = this.caseRecords.length;
      if (this.mode === "standard") {
        this.saveData.bestScoreStandard = Math.max(
          this.saveData.bestScoreStandard,
          this.score
        );
      } else {
        this.saveData.bestScoreRush = Math.max(this.saveData.bestScoreRush, this.score);
      }
      this.saveData.bestAccuracy = Math.max(this.saveData.bestAccuracy, accuracy);
      if (!timedOut) {
        this.saveData.docketsCompleted += 1;
      }
      this.persistSave();
      const rank = this.computeRank(verifiedCount, accuracy, timedOut);
      this.summaryKickerEl.textContent = timedOut ? "Filing Deadline Expired" : `Docket Adjourned \u2022 ${rank}`;
      this.summaryTitleEl.textContent = timedOut ? "Daily Filing Deadline Reached" : "Clerk Performance Summary";
      this.summarySubtitleEl.textContent = timedOut ? `The chambers clock closed with ${verifiedCount} of ${DOCKET_CASES.length} opinions verified. Review your precedent chains and try again!` : `You verified all ${verifiedCount} appellate opinions under ${this.mode === "rush" ? "Docket Rush" : "Standard Review"} and earned the distinction of ${rank}.`;
      this.sumScoreEl.textContent = String(this.score);
      this.sumAccuracyEl.textContent = `${accuracy}%`;
      this.sumVerifiedEl.textContent = `${verifiedCount}/${DOCKET_CASES.length}`;
      this.summaryListEl.innerHTML = "";
      for (const c of DOCKET_CASES) {
        const rec = this.caseRecords.find((r) => r.caseId === c.id);
        const row = document.createElement("div");
        row.className = "summary-row";
        const status = rec ? rec.passedFirstTry ? `\u2713 Verified (1st try \u2022 +${rec.points})` : `\u2713 Verified (${rec.attempts} tries \u2022 +${rec.points})` : "\u2014 Pending";
        row.innerHTML = `<span><strong>${c.docketNumber}</strong> ${c.title}</span><span>${status}</span>`;
        this.summaryListEl.appendChild(row);
      }
      this.btnSwitchMode.textContent = this.mode === "standard" ? "Try Docket Rush (3:00)" : "Switch to Standard Review";
      this.summaryOverlay.classList.remove("hidden");
    }
    computeAccuracy() {
      if (this.totalSubmissions === 0) return 100;
      return Math.round(this.caseRecords.length / this.totalSubmissions * 100);
    }
    computeRank(verified, accuracy, timedOut) {
      if (timedOut || verified < DOCKET_CASES.length) return "Junior Appellate Clerk";
      if (accuracy >= 95) return "Chief Appellate Clerk";
      if (accuracy >= 75) return "Senior Judicial Clerk";
      return "Associate Law Clerk";
    }
    updateHud() {
      this.hudCase.textContent = `${Math.min(this.caseIndex + 1, DOCKET_CASES.length)}/${DOCKET_CASES.length}`;
      this.hudScore.textContent = String(this.score);
      this.hudAccuracy.textContent = `${this.computeAccuracy()}%`;
      if (this.mode === "rush") {
        const secs = Math.max(0, Math.ceil(this.timeRemaining));
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        this.hudTimer.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
        this.hudTimerChip.classList.toggle("timer-urgent", secs <= 20 && this.screen === "playing");
      } else {
        this.hudTimer.textContent = "UNTIMED";
        this.hudTimerChip.classList.remove("timer-urgent");
      }
    }
    stepSimulation(dt) {
      this.canvas.step(dt);
      if (this.screen === "playing" && !this.paused && this.mode === "rush" && !this.lastResult?.passed) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const secInt = Math.ceil(this.timeRemaining);
        if (secInt !== this.lastTickSecond) {
          this.lastTickSecond = secInt;
          this.updateHud();
          if (secInt > 0 && secInt <= 15) {
            this.audio.playTick();
          }
        }
        if (this.timeRemaining <= 0) {
          this.audio.playRemanded();
          this.finishDocket(true);
        }
      }
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1e3));
      this.lastFrameTime = now;
      this.stepSimulation(dt);
      this.canvas.render();
      requestAnimationFrame((t) => this.loop(t));
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            mode: self.mode,
            score: self.score,
            lives: self.lives,
            caseIndex: self.caseIndex,
            totalCases: DOCKET_CASES.length,
            accuracy: self.computeAccuracy(),
            timeRemaining: Math.round(self.timeRemaining * 10) / 10,
            draft: {
              clauseId: self.draft.clauseId,
              precedentIds: [...self.draft.precedentIds],
              verdict: self.draft.verdict,
              rationaleId: self.draft.rationaleId
            },
            lastResult: self.lastResult,
            player: {
              rank: self.computeRank(
                self.caseRecords.length,
                self.computeAccuracy(),
                self.screen === "gameover" && self.caseRecords.length < DOCKET_CASES.length
              ),
              verifiedCount: self.caseRecords.length,
              streak: self.streak
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.canvas.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectMode(mode) {
          self.selectMode(mode);
        },
        startGame(mode) {
          self.startGame(mode);
        }
      };
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new MarbleDocketGame();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void boot());
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvZGVza0NhbnZhcy50cyIsICIuLi9zcmMvdmVyaWZpZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY2hhbWJlcnNfYmdtLm1wMycsXG4gIHBhcGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXBlci53YXYnLFxuICBsaW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9saW5rLndhdicsXG4gIHVubGluazogJ2Fzc2V0cy9hdWRpby9zZnhfdW5saW5rLndhdicsXG4gIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICB2ZXJpZmllZDogJ2Fzc2V0cy9hdWRpby9zZnhfdmVyaWZpZWQud2F2JyxcbiAgcmVtYW5kZWQ6ICdhc3NldHMvYXVkaW8vc2Z4X3JlbWFuZGVkLndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBEZXNrQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxNdXRlZCA9IGZhbHNlKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtYXJibGVfZG9ja2V0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBhdWRpbyBmaWxlcyBmYWlsIHRvIGRlY29kZSBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLm1nci5pc011dGVkKCkpIHtcbiAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA1MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBhcGVyKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3BhcGVyJywgeyB2b2x1bWU6IDAuNiwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMaW5rKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xpbmsnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlVbmxpbmsoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndW5saW5rJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3RhbXAnLCB7IHZvbHVtZTogMC45Miwgaml0dGVyOiAwLjAyLCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWZXJpZmllZCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd2ZXJpZmllZCcsIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogMTUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSZW1hbmRlZCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdyZW1hbmRlZCcsIHsgdm9sdW1lOiAwLjcsIG1pbkdhcE1zOiAxNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndGljaycsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25zdGl0dXRpb25hbENsYXVzZSwgRG9ja2V0Q2FzZSwgUHJlY2VkZW50Q2FzZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTlNUSVRVVElPTkFMX0NMQVVTRVM6IENvbnN0aXR1dGlvbmFsQ2xhdXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2FydGljbGVfaWlpX3N1cHJlbWFjeScsXG4gICAgc2hvcnRUaXRsZTogJ0FydC4gSUlJICYgU3VwcmVtYWN5JyxcbiAgICBjaXRhdGlvbjogJ0FydGljbGUgSUlJICYgQXJ0LiBWSSwgQ2wuIDInLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnVGhlIGp1ZGljaWFsIFBvd2VyIHNoYWxsIGV4dGVuZCB0byBhbGwgQ2FzZXMgYXJpc2luZyB1bmRlciB0aGlzIENvbnN0aXR1dGlvbiwgd2hpY2ggc2hhbGwgYmUgdGhlIHN1cHJlbWUgTGF3IG9mIHRoZSBMYW5kLicsXG4gICAgcHJpbmNpcGxlOiAnSnVkaWNpYWwgcmV2aWV3ICYgY29uc3RpdHV0aW9uYWwgc3VwcmVtYWN5IG92ZXIgb3JkaW5hcnkgc3RhdHV0ZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbmVjZXNzYXJ5X3Byb3BlcicsXG4gICAgc2hvcnRUaXRsZTogJ05lY2Vzc2FyeSAmIFByb3BlcicsXG4gICAgY2l0YXRpb246ICdBcnRpY2xlIEksIFx1MDBBNzgsIENsLiAxOCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdDb25ncmVzcyBzaGFsbCBoYXZlIFBvd2VyIHRvIG1ha2UgYWxsIExhd3Mgd2hpY2ggc2hhbGwgYmUgbmVjZXNzYXJ5IGFuZCBwcm9wZXIgZm9yIGNhcnJ5aW5nIGludG8gRXhlY3V0aW9uIHRoZSBmb3JlZ29pbmcgUG93ZXJzLicsXG4gICAgcHJpbmNpcGxlOiAnSW1wbGllZCBmZWRlcmFsIHBvd2VycyAmIGltbXVuaXR5IGZyb20gaG9zdGlsZSBzdGF0ZSB0YXhhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21tZXJjZV9jbGF1c2UnLFxuICAgIHNob3J0VGl0bGU6ICdDb21tZXJjZSBDbGF1c2UnLFxuICAgIGNpdGF0aW9uOiAnQXJ0aWNsZSBJLCBcdTAwQTc4LCBDbC4gMycsXG4gICAgZXhjZXJwdDpcbiAgICAgICdUaGUgQ29uZ3Jlc3Mgc2hhbGwgaGF2ZSBQb3dlciB0byByZWd1bGF0ZSBDb21tZXJjZSB3aXRoIGZvcmVpZ24gTmF0aW9ucywgYW5kIGFtb25nIHRoZSBzZXZlcmFsIFN0YXRlcy4nLFxuICAgIHByaW5jaXBsZTogJ0ZlZGVyYWwgYXV0aG9yaXR5IG92ZXIgaW50ZXJzdGF0ZSB0cmFkZSBhbmQgbmF2aWdhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXJzdF9hbWVuZG1lbnQnLFxuICAgIHNob3J0VGl0bGU6ICcxc3QgQW1lbmRtZW50JyxcbiAgICBjaXRhdGlvbjogJ0FtZW5kbWVudCBJIFx1MjAxNCBGcmVlIFNwZWVjaCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdDb25ncmVzcyBzaGFsbCBtYWtlIG5vIGxhdyBhYnJpZGdpbmcgdGhlIGZyZWVkb20gb2Ygc3BlZWNoLCBvciBvZiB0aGUgcHJlc3MuJyxcbiAgICBwcmluY2lwbGU6ICdQcm90ZWN0cyBwZWFjZWZ1bCBzeW1ib2xpYyAmIHBvbGl0aWNhbCBleHByZXNzaW9uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZpZnRoX2FtZW5kbWVudCcsXG4gICAgc2hvcnRUaXRsZTogJzV0aCBBbWVuZG1lbnQnLFxuICAgIGNpdGF0aW9uOiAnQW1lbmRtZW50IFYgXHUyMDE0IFNlbGYtSW5jcmltaW5hdGlvbicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdObyBwZXJzb24gc2hhbGwgYmUgY29tcGVsbGVkIGluIGFueSBjcmltaW5hbCBjYXNlIHRvIGJlIGEgd2l0bmVzcyBhZ2FpbnN0IGhpbXNlbGYuJyxcbiAgICBwcmluY2lwbGU6ICdQcm9jZWR1cmFsIHNhZmVndWFyZHMgZHVyaW5nIGN1c3RvZGlhbCBwb2xpY2UgaW50ZXJyb2dhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaXh0aF9hbWVuZG1lbnQnLFxuICAgIHNob3J0VGl0bGU6ICc2dGggQW1lbmRtZW50JyxcbiAgICBjaXRhdGlvbjogJ0FtZW5kbWVudCBWSSBcdTIwMTQgUmlnaHQgdG8gQ291bnNlbCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdJbiBhbGwgY3JpbWluYWwgcHJvc2VjdXRpb25zLCB0aGUgYWNjdXNlZCBzaGFsbCBlbmpveSB0aGUgcmlnaHQgdG8gaGF2ZSB0aGUgQXNzaXN0YW5jZSBvZiBDb3Vuc2VsIGZvciBoaXMgZGVmZW5jZS4nLFxuICAgIHByaW5jaXBsZTogJ0d1YXJhbnRlZXMgYXBwb2ludGVkIGNvdW5zZWwgZm9yIGluZGlnZW50IGZlbG9ueSBkZWZlbmRhbnRzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUFJFQ0VERU5UX0NBU0VTOiBQcmVjZWRlbnRDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ21hcmJ1cnknLFxuICAgIG5hbWU6ICdNYXJidXJ5IHYuIE1hZGlzb24nLFxuICAgIHllYXI6IDE4MDMsXG4gICAgYm9va1N0eWxlOiAnbmF2eScsXG4gICAgY2xhdXNlSGludDogJ0FydGljbGUgSUlJIC8gU3VwcmVtYWN5JyxcbiAgICBob2xkaW5nOlxuICAgICAgJ0VzdGFibGlzaGVkIGp1ZGljaWFsIHJldmlldzogZmVkZXJhbCBjb3VydHMgbXVzdCBkZWNsYXJlIHVuY29uc3RpdHV0aW9uYWwgc3RhdHV0ZXMgdm9pZC4nLFxuICAgIHN0YXR1c05vdGU6ICdCaW5kaW5nIExhbmRtYXJrIFx1MjAyMiBGb3VuZGF0aW9uYWwgUmV2aWV3JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWNjdWxsb2NoJyxcbiAgICBuYW1lOiAnTWNDdWxsb2NoIHYuIE1hcnlsYW5kJyxcbiAgICB5ZWFyOiAxODE5LFxuICAgIGJvb2tTdHlsZTogJ3JlZCcsXG4gICAgY2xhdXNlSGludDogJ05lY2Vzc2FyeSAmIFByb3BlcicsXG4gICAgaG9sZGluZzpcbiAgICAgICdVcGhlbGQgaW1wbGllZCBmZWRlcmFsIHBvd2VycyBhbmQgcnVsZWQgc3RhdGVzIG1heSBub3QgdGF4IGZlZGVyYWwgaW5zdGl0dXRpb25zLicsXG4gICAgc3RhdHVzTm90ZTogJ0JpbmRpbmcgTGFuZG1hcmsgXHUyMDIyIEZlZGVyYWxpc20nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnaWJib25zJyxcbiAgICBuYW1lOiAnR2liYm9ucyB2LiBPZ2RlbicsXG4gICAgeWVhcjogMTgyNCxcbiAgICBib29rU3R5bGU6ICduYXZ5JyxcbiAgICBjbGF1c2VIaW50OiAnQ29tbWVyY2UgQ2xhdXNlJyxcbiAgICBob2xkaW5nOlxuICAgICAgJ0ludGVyc3RhdGUgbmF2aWdhdGlvbiBpcyBjb21tZXJjZTsgZmVkZXJhbCBsaWNlbnNpbmcgb3ZlcnJpZGVzIGNvbmZsaWN0aW5nIHN0YXRlIG1vbm9wb2xpZXMuJyxcbiAgICBzdGF0dXNOb3RlOiAnQmluZGluZyBMYW5kbWFyayBcdTIwMjIgQ29tbWVyY2UnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnaWRlb24nLFxuICAgIG5hbWU6ICdHaWRlb24gdi4gV2FpbndyaWdodCcsXG4gICAgeWVhcjogMTk2MyxcbiAgICBib29rU3R5bGU6ICdyZWQnLFxuICAgIGNsYXVzZUhpbnQ6ICc2dGggQW1lbmRtZW50JyxcbiAgICBob2xkaW5nOlxuICAgICAgJ1N0YXRlcyBtdXN0IHByb3ZpZGUgZnJlZSBjb3Vuc2VsIHRvIGluZGlnZW50IGZlbG9ueSBkZWZlbmRhbnRzOyBleHByZXNzbHkgb3ZlcnJ1bGVkIEJldHRzIHYuIEJyYWR5LicsXG4gICAgc3RhdHVzTm90ZTogJ0JpbmRpbmcgTGFuZG1hcmsgXHUyMDIyIE92ZXJydWxlZCBCZXR0cycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JldHRzJyxcbiAgICBuYW1lOiAnQmV0dHMgdi4gQnJhZHknLFxuICAgIHllYXI6IDE5NDIsXG4gICAgYm9va1N0eWxlOiAnbmF2eScsXG4gICAgY2xhdXNlSGludDogJzE0dGggLyA2dGggQW1lbmRtZW50JyxcbiAgICBob2xkaW5nOlxuICAgICAgJ0hlbGQgc3RhdGVzIG5lZWQgbm90IGFwcG9pbnQgZGVmZW5zZSBjb3Vuc2VsIGluIG5vbi1jYXBpdGFsIGZlbG9uaWVzIGFic2VudCBzcGVjaWFsIGNpcmN1bXN0YW5jZXMuJyxcbiAgICBzdGF0dXNOb3RlOiAnQXJjaGl2YWwgVm9sLiAzMTYgVS5TLiA0NTUgXHUyMDIyIE92ZXJydWxlZCAxOTYzJyxcbiAgICBpc092ZXJ0dXJuZWQ6IHRydWUsXG4gICAgb3ZlcnR1cm5lZEJ5OiAnR2lkZW9uIHYuIFdhaW53cmlnaHQgKDE5NjMpJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlyYW5kYScsXG4gICAgbmFtZTogJ01pcmFuZGEgdi4gQXJpem9uYScsXG4gICAgeWVhcjogMTk2NixcbiAgICBib29rU3R5bGU6ICdyZWQnLFxuICAgIGNsYXVzZUhpbnQ6ICc1dGggQW1lbmRtZW50JyxcbiAgICBob2xkaW5nOlxuICAgICAgJ1BvbGljZSBtdXN0IGluZm9ybSBzdXNwZWN0cyBpbiBjdXN0b2R5IG9mIHRoZWlyIHJpZ2h0IHRvIHJlbWFpbiBzaWxlbnQgYW5kIHRvIGNvdW5zZWwgYmVmb3JlIHF1ZXN0aW9uaW5nLicsXG4gICAgc3RhdHVzTm90ZTogJ0JpbmRpbmcgTGFuZG1hcmsgXHUyMDIyIENyaW1pbmFsIFByb2NlZHVyZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RpbmtlcicsXG4gICAgbmFtZTogJ1RpbmtlciB2LiBEZXMgTW9pbmVzJyxcbiAgICB5ZWFyOiAxOTY5LFxuICAgIGJvb2tTdHlsZTogJ25hdnknLFxuICAgIGNsYXVzZUhpbnQ6ICcxc3QgQW1lbmRtZW50JyxcbiAgICBob2xkaW5nOlxuICAgICAgJ1B1YmxpYyBzY2hvb2xzIGNhbm5vdCBiYW4gcGVhY2VmdWwgc3R1ZGVudCBzeW1ib2xpYyBzcGVlY2ggdW5sZXNzIGl0IGNhdXNlcyBzdWJzdGFudGlhbCBkaXNydXB0aW9uLicsXG4gICAgc3RhdHVzTm90ZTogJ0JpbmRpbmcgTGFuZG1hcmsgXHUyMDIyIFN0dWRlbnQgU3BlZWNoJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBET0NLRVRfQ0FTRVM6IERvY2tldENhc2VbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZV9tYXJidXJ5X2p1cmlzZGljdGlvbicsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LTEwMScsXG4gICAgdGl0bGU6ICdDYWxkZXIgdi4gRmVkZXJhbCBBcHBlYWxzIENvbW1pc3Npb24nLFxuICAgIHN0YXR1dGVOYW1lOiAnT3JpZ2luYWwgSnVyaXNkaWN0aW9uIEV4cGFuc2lvbiBBY3QnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ29uZ3Jlc3MgZW5hY3RlZCBhIHN0YXR1dGUgZ3JhbnRpbmcgdGhlIFN1cHJlbWUgQ291cnQgb3JpZ2luYWwganVyaXNkaWN0aW9uIG92ZXIgYWxsIHJvdXRpbmUgbXVuaWNpcGFsIGNvbnRyYWN0IGRpc3B1dGVzLCBhZGRpbmcgcG93ZXJzIG91dHNpZGUgQXJ0aWNsZSBJSUkuJyxcbiAgICBsb3dlckNvdXJ0UnVsaW5nOlxuICAgICAgJ0xvd2VyIGNvdXJ0IGNlcnRpZmllZCB0aGUgcXVlc3Rpb24sIG5vdGluZyBDb25ncmVzcyBhdHRlbXB0ZWQgdG8gYWx0ZXIgQXJ0aWNsZSBJSUkgYnkgb3JkaW5hcnkgc3RhdHV0ZS4nLFxuICAgIGV4cGVjdGVkVmVyZGljdDogJ3N0cmlrZV9kb3duJyxcbiAgICBleHBlY3RlZENsYXVzZUlkOiAnYXJ0aWNsZV9paWlfc3VwcmVtYWN5JyxcbiAgICBleHBlY3RlZFByZWNlZGVudElkczogWydtYXJidXJ5J10sXG4gICAgcmVxdWlyZXNTdXByZW1hY3lBbmNob3I6IGZhbHNlLFxuICAgIHJhdGlvbmFsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX21hcmJ1cnlfbWFqJyxcbiAgICAgICAgcm9sZTogJ21ham9yaXR5JyxcbiAgICAgICAgbGFiZWw6ICdNYWpvcml0eSBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQW4gYWN0IG9mIENvbmdyZXNzIHJlcHVnbmFudCB0byB0aGUgQ29uc3RpdHV0aW9uIGlzIHZvaWQ7IG9yZGluYXJ5IHN0YXR1dGVzIGNhbm5vdCBleHBhbmQgQXJ0aWNsZSBJSUkgb3JpZ2luYWwganVyaXNkaWN0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JfbWFyYnVyeV9kaXMnLFxuICAgICAgICByb2xlOiAnZGlzc2VudCcsXG4gICAgICAgIGxhYmVsOiAnRGlzc2VudGluZyBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQ291cnRzIHNob3VsZCBkZWZlciB0byBDb25ncmVzcyBvbiBjb3VydCB3b3JrbG9hZCBhbmQgYWxsb3cgb3JkaW5hcnkgc3RhdHV0ZXMgdG8gZW5sYXJnZSBTdXByZW1lIENvdXJ0IG9yaWdpbmFsIGp1cmlzZGljdGlvbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHZlcmlmaWNhdGlvblBhc3NOb3RlOlxuICAgICAgJ1ZlcmlmaWVkISBVbmRlciBNYXJidXJ5IHYuIE1hZGlzb24gKDE4MDMpIGFuZCBBcnRpY2xlIElJSSwgdGhlIENvbnN0aXR1dGlvbiBpcyBzdXByZW1lIGxhdyBhbmQgY291cnRzIG11c3QgaW52YWxpZGF0ZSBzdGF0dXRlcyB0aGF0IGV4Y2VlZCBjb25zdGl0dXRpb25hbCBsaW1pdHMuJyxcbiAgICBoaW50OiAnQ2hlY2sgQXJ0aWNsZSBJSUkgJiBTdXByZW1hY3kgYW5kIHRoZSBsYW5kbWFyayBjYXNlIHRoYXQgZXN0YWJsaXNoZWQganVkaWNpYWwgcmV2aWV3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfbWNjdWxsb2NoX3RheCcsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LTEwMicsXG4gICAgdGl0bGU6ICdTdGF0ZSBvZiBDaGVzYXBlYWtlIHYuIE5hdGlvbmFsIEluZnJhc3RydWN0dXJlIEJhbmsnLFxuICAgIHN0YXR1dGVOYW1lOiAnU3RhdGUgU3RhbXAgVGF4IG9uIEZlZGVyYWwgUmVzZXJ2ZSBOb3RlcycsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIHN0YXRlIGxlZ2lzbGF0dXJlIGltcG9zZWQgYSA1JSBhbm51YWwgdGF4IGV4Y2x1c2l2ZWx5IG9uIGJhbmtub3RlcyBpc3N1ZWQgYnkgYSBmZWRlcmFsbHkgY2hhcnRlcmVkIG5hdGlvbmFsIGluZnJhc3RydWN0dXJlIGJhbmsgb3BlcmF0aW5nIHdpdGhpbiB0aGUgc3RhdGUuJyxcbiAgICBsb3dlckNvdXJ0UnVsaW5nOlxuICAgICAgJ1N0YXRlIGFwcGVsbGF0ZSBjb3VydCB1cGhlbGQgdGhlIHRheCBhcyBhbiBleGVyY2lzZSBvZiBsb2NhbCByZXZlbnVlIGF1dGhvcml0eS4nLFxuICAgIGV4cGVjdGVkVmVyZGljdDogJ3N0cmlrZV9kb3duJyxcbiAgICBleHBlY3RlZENsYXVzZUlkOiAnbmVjZXNzYXJ5X3Byb3BlcicsXG4gICAgZXhwZWN0ZWRQcmVjZWRlbnRJZHM6IFsnbWNjdWxsb2NoJywgJ21hcmJ1cnknXSxcbiAgICByZXF1aXJlc1N1cHJlbWFjeUFuY2hvcjogdHJ1ZSxcbiAgICByYXRpb25hbGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncl9tY2N1bGxvY2hfbWFqJyxcbiAgICAgICAgcm9sZTogJ21ham9yaXR5JyxcbiAgICAgICAgbGFiZWw6ICdNYWpvcml0eSBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQ29uZ3Jlc3MgaG9sZHMgaW1wbGllZCBwb3dlciB0byBjaGFydGVyIHRoZSBiYW5rLCBhbmQgc3RhdGUgdGF4YXRpb24gb2YgZmVkZXJhbCBvcGVyYXRpb25zIHZpb2xhdGVzIGNvbnN0aXR1dGlvbmFsIHN1cHJlbWFjeS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX21jY3VsbG9jaF9kaXMnLFxuICAgICAgICByb2xlOiAnZGlzc2VudCcsXG4gICAgICAgIGxhYmVsOiAnRGlzc2VudGluZyBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQmVjYXVzZSBiYW5rcyBhcmUgbm90IGV4cHJlc3NseSBsaXN0ZWQgaW4gQXJ0aWNsZSBJLCBzdGF0ZXMgcmV0YWluIHNvdmVyZWlnbiBhdXRob3JpdHkgdG8gdGF4IGFueSBmZWRlcmFsIGJyYW5jaCBpbnNpZGUgdGhlaXIgYm9yZGVycy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHZlcmlmaWNhdGlvblBhc3NOb3RlOlxuICAgICAgJ1ZlcmlmaWVkISBNY0N1bGxvY2ggdi4gTWFyeWxhbmQgKDE4MTkpIGNvbmZpcm1lZCBpbXBsaWVkIGNvbmdyZXNzaW9uYWwgcG93ZXJzIHVuZGVyIHRoZSBOZWNlc3NhcnkgJiBQcm9wZXIgQ2xhdXNlLCBhbmQgTWFyYnVyeSBhbmNob3JzIGp1ZGljaWFsIHJldmlldyB0byBzdHJpa2UgZG93biB0aGUgc3RhdGUgdGF4LicsXG4gICAgaGludDogJ1BhaXIgdGhlIE5lY2Vzc2FyeSAmIFByb3BlciBDbGF1c2Ugd2l0aCBNY0N1bGxvY2ggdi4gTWFyeWxhbmQgXHUyMDE0IGFuZCBjaXRlIE1hcmJ1cnkgdG8gc3RyaWtlIGRvd24gdGhlIHVuY29uc3RpdHV0aW9uYWwgc3RhdHV0ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlX2dpYmJvbnNfY29tbWVyY2UnLFxuICAgIGRvY2tldE51bWJlcjogJ05vLiAyNC0xMDMnLFxuICAgIHRpdGxlOiAnSGFyYm9yIExpbmUgVHJhbnNpdCB2LiBDb2FzdGFsIEZlcnJ5IEF1dGhvcml0eScsXG4gICAgc3RhdHV0ZU5hbWU6ICdGZWRlcmFsIEludGVyc3RhdGUgV2F0ZXJ3YXlzIExpY2Vuc2luZyBBY3QnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ29uZ3Jlc3MgcGFzc2VkIGEgZmVkZXJhbCBzdGF0dXRlIGxpY2Vuc2luZyBpbnRlcnN0YXRlIGVsZWN0cmljIGZlcnJpZXMgYWNyb3NzIHNoYXJlZCBjb2FzdGFsIGJheXMuIEEgc3RhdGUgc3VlZCB0byBpbnZhbGlkYXRlIHRoZSBmZWRlcmFsIGxhdyBpbiBmYXZvciBvZiBpdHMgZXhjbHVzaXZlIHN0YXRlIGZlcnJ5IG1vbm9wb2x5LicsXG4gICAgbG93ZXJDb3VydFJ1bGluZzpcbiAgICAgICdDaXJjdWl0IGNvdXJ0IHVwaGVsZCB0aGUgZmVkZXJhbCBsaWNlbnNpbmcgc3RhdHV0ZSBhbmQgZW5qb2luZWQgdGhlIGNvbmZsaWN0aW5nIHN0YXRlIG1vbm9wb2x5LicsXG4gICAgZXhwZWN0ZWRWZXJkaWN0OiAndXBob2xkJyxcbiAgICBleHBlY3RlZENsYXVzZUlkOiAnY29tbWVyY2VfY2xhdXNlJyxcbiAgICBleHBlY3RlZFByZWNlZGVudElkczogWydnaWJib25zJ10sXG4gICAgcmVxdWlyZXNTdXByZW1hY3lBbmNob3I6IGZhbHNlLFxuICAgIHJhdGlvbmFsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX2dpYmJvbnNfbWFqJyxcbiAgICAgICAgcm9sZTogJ21ham9yaXR5JyxcbiAgICAgICAgbGFiZWw6ICdNYWpvcml0eSBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnSW50ZXJzdGF0ZSBuYXZpZ2F0aW9uIGZhbGxzIHNxdWFyZWx5IHdpdGhpbiBDb25ncmVzc1x1MjAxOXMgQ29tbWVyY2UgQ2xhdXNlIHBvd2VyLCBzbyB0aGUgZmVkZXJhbCBsaWNlbnNpbmcgc3RhdHV0ZSBzdXJ2aXZlcyByZXZpZXcuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncl9naWJib25zX2RpcycsXG4gICAgICAgIHJvbGU6ICdkaXNzZW50JyxcbiAgICAgICAgbGFiZWw6ICdEaXNzZW50aW5nIFJhdGlvbmFsZScsXG4gICAgICAgIHRleHQ6ICdDb21tZXJjZSBjb3ZlcnMgb25seSBwaHlzaWNhbCBnb29kcyBib3VnaHQgYW5kIHNvbGQsIGxlYXZpbmcgcGFzc2VuZ2VyIGZlcnJ5IHRyYWZmaWMgc3RyaWN0bHkgdG8gc3RhdGUgbW9ub3BvbGllcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHZlcmlmaWNhdGlvblBhc3NOb3RlOlxuICAgICAgJ1ZlcmlmaWVkISBVbmRlciBHaWJib25zIHYuIE9nZGVuICgxODI0KSBhbmQgdGhlIENvbW1lcmNlIENsYXVzZSwgZmVkZXJhbCByZWd1bGF0aW9uIG9mIGludGVyc3RhdGUgbmF2aWdhdGlvbiBpcyBjb25zdGl0dXRpb25hbCBhbmQgb3ZlcnJpZGVzIGNvbmZsaWN0aW5nIHN0YXRlIG1vbm9wb2xpZXMuJyxcbiAgICBoaW50OiAnSGVyZSB0aGUgZmVkZXJhbCBzdGF0dXRlIGl0c2VsZiBpcyBiZWluZyBjaGFsbGVuZ2VkIFx1MjAxNCBjaGVjayB3aGV0aGVyIHRoZSBDb21tZXJjZSBDbGF1c2UgYW5kIEdpYmJvbnMgdi4gT2dkZW4gdXBob2xkIENvbmdyZXNzXHUyMDE5cyBwb3dlci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlX2dpZGVvbl9jb3Vuc2VsJyxcbiAgICBkb2NrZXROdW1iZXI6ICdOby4gMjQtMTA0JyxcbiAgICB0aXRsZTogJ01lcmNlciB2LiBTdGF0ZSBEZXBhcnRtZW50IG9mIENvcnJlY3Rpb25zJyxcbiAgICBzdGF0dXRlTmFtZTogJ0ZlbG9ueSBJbmRpZ2VudCBDb3Vuc2VsIFJlc3RyaWN0aW9uIEFjdCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIHN0YXRlIHN0YXR1dGUgZGVuaWVzIGNvdXJ0LWFwcG9pbnRlZCBkZWZlbnNlIGxhd3llcnMgdG8gaW5kaWdlbnQgZmVsb255IGRlZmVuZGFudHMgdW5sZXNzIHRoZXkgcHJvdmUgXCJzcGVjaWFsIGNpcmN1bXN0YW5jZXMsXCIgbGVhdmluZyBhIGRlZmVuZGFudCB1bnJlcHJlc2VudGVkIGF0IHRyaWFsLicsXG4gICAgbG93ZXJDb3VydFJ1bGluZzpcbiAgICAgICdMb3dlciBzdGF0ZSBjb3VydCB1cGhlbGQgdGhlIHN0YXR1dGUgYnkgY2l0aW5nIEJldHRzIHYuIEJyYWR5ICgxOTQyKS4nLFxuICAgIGV4cGVjdGVkVmVyZGljdDogJ3N0cmlrZV9kb3duJyxcbiAgICBleHBlY3RlZENsYXVzZUlkOiAnc2l4dGhfYW1lbmRtZW50JyxcbiAgICBleHBlY3RlZFByZWNlZGVudElkczogWydnaWRlb24nLCAnbWFyYnVyeSddLFxuICAgIHJlcXVpcmVzU3VwcmVtYWN5QW5jaG9yOiB0cnVlLFxuICAgIHJhdGlvbmFsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX2dpZGVvbl9tYWonLFxuICAgICAgICByb2xlOiAnbWFqb3JpdHknLFxuICAgICAgICBsYWJlbDogJ01ham9yaXR5IFJhdGlvbmFsZScsXG4gICAgICAgIHRleHQ6ICdUaGUgNnRoIEFtZW5kbWVudCByaWdodCB0byBjb3Vuc2VsIGlzIGZ1bmRhbWVudGFsIGFuZCBiaW5kaW5nIG9uIHRoZSBzdGF0ZXM7IGluZGlnZW50IGZlbG9ueSBkZWZlbmRhbnRzIG11c3QgcmVjZWl2ZSBhcHBvaW50ZWQgY291bnNlbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX2dpZGVvbl9kaXMnLFxuICAgICAgICByb2xlOiAnZGlzc2VudCcsXG4gICAgICAgIGxhYmVsOiAnRGlzc2VudGluZyBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnVW5kZXIgQmV0dHMgdi4gQnJhZHksIHN0YXRlcyBzaG91bGQgb25seSBwcm92aWRlIGNvdW5zZWwgaW4gY2FwaXRhbCBjYXNlcyBvciBleHRyYW9yZGluYXJ5IHRyaWFscyB0byBjb25zZXJ2ZSBjb3VudHkgYnVkZ2V0cy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHZlcmlmaWNhdGlvblBhc3NOb3RlOlxuICAgICAgJ1ZlcmlmaWVkISBHaWRlb24gdi4gV2FpbndyaWdodCAoMTk2MykgZXhwcmVzc2x5IG92ZXJydWxlZCBCZXR0cyB2LiBCcmFkeSBhbmQgZW5mb3JjZWQgdGhlIDZ0aCBBbWVuZG1lbnQgcmlnaHQgdG8gY291bnNlbCBhY3Jvc3MgdGhlIHN0YXRlcywgd2hpbGUgTWFyYnVyeSBhbmNob3JzIGp1ZGljaWFsIHJldmlldy4nLFxuICAgIGhpbnQ6ICdCZXdhcmUgdGhlIGxvd2VyIGNvdXJ0XHUyMDE5cyB0cmFwIGNpdGF0aW9uISBDaGVjayB3aGljaCA2dGggQW1lbmRtZW50IHByZWNlZGVudCBvdmVycnVsZWQgQmV0dHMgdi4gQnJhZHksIGFuZCBhbmNob3IganVkaWNpYWwgcmV2aWV3IHdpdGggTWFyYnVyeS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlX21pcmFuZGFfaW50ZXJyb2dhdGlvbicsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LTEwNScsXG4gICAgdGl0bGU6ICdWYXJnYXMgdi4gTWV0cm9wb2xpdGFuIFBvbGljZSBCdXJlYXUnLFxuICAgIHN0YXR1dGVOYW1lOiAnRXhwZWRpdGVkIEN1c3RvZGlhbCBRdWVzdGlvbmluZyBBY3QnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBuZXcgc3RhdGUgc3RhdHV0ZSBhdXRob3JpemVzIHByb3NlY3V0b3JzIHRvIGFkbWl0IGNvbmZlc3Npb25zIHRha2VuIGR1cmluZyBjdXN0b2RpYWwgc3RhdGlvbi1ob3VzZSBpbnRlcnJvZ2F0aW9uIGV2ZW4gd2hlbiBvZmZpY2VycyBvbWl0IHdhcm5pbmdzIGFib3V0IHNpbGVuY2UgYW5kIGNvdW5zZWwuJyxcbiAgICBsb3dlckNvdXJ0UnVsaW5nOlxuICAgICAgJ1RyaWFsIGNvdXJ0IGFkbWl0dGVkIHRoZSB1bndhcm5lZCBjb25mZXNzaW9uIGFzIFwidm9sdW50YXJ5XCIgdW5kZXIgdGhlIG5ldyBzdGF0dXRlLicsXG4gICAgZXhwZWN0ZWRWZXJkaWN0OiAnc3RyaWtlX2Rvd24nLFxuICAgIGV4cGVjdGVkQ2xhdXNlSWQ6ICdmaWZ0aF9hbWVuZG1lbnQnLFxuICAgIGV4cGVjdGVkUHJlY2VkZW50SWRzOiBbJ21pcmFuZGEnLCAnbWFyYnVyeSddLFxuICAgIHJlcXVpcmVzU3VwcmVtYWN5QW5jaG9yOiB0cnVlLFxuICAgIHJhdGlvbmFsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyX21pcmFuZGFfbWFqJyxcbiAgICAgICAgcm9sZTogJ21ham9yaXR5JyxcbiAgICAgICAgbGFiZWw6ICdNYWpvcml0eSBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQ3VzdG9kaWFsIGludGVycm9nYXRpb24gY2FycmllcyBpbmhlcmVudCBjb21wdWxzaW9uOyBzdGF0ZW1lbnRzIHRha2VuIHdpdGhvdXQgcHJvY2VkdXJhbCB3YXJuaW5ncyB2aW9sYXRlIHRoZSA1dGggQW1lbmRtZW50LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JfbWlyYW5kYV9kaXMnLFxuICAgICAgICByb2xlOiAnZGlzc2VudCcsXG4gICAgICAgIGxhYmVsOiAnRGlzc2VudGluZyBSYXRpb25hbGUnLFxuICAgICAgICB0ZXh0OiAnQmVjYXVzZSB0aGUgNXRoIEFtZW5kbWVudCB0ZXh0IGRvZXMgbm90IGxpc3QgdmVyYmF0aW0gd2FybmluZ3MsIGxlZ2lzbGF0dXJlcyBtYXkgZWxpbWluYXRlIHRoZW0gdG8gc3BlZWQgdXAgaW52ZXN0aWdhdGlvbnMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB2ZXJpZmljYXRpb25QYXNzTm90ZTpcbiAgICAgICdWZXJpZmllZCEgTWlyYW5kYSB2LiBBcml6b25hICgxOTY2KSBlc3RhYmxpc2hlZCBtYW5kYXRvcnkgNXRoIEFtZW5kbWVudCBwcm9jZWR1cmFsIHNhZmVndWFyZHMgZm9yIGN1c3RvZGlhbCBpbnRlcnJvZ2F0aW9uLCBhbmQgTWFyYnVyeSBlbXBvd2VycyB0aGUgQ291cnQgdG8gc3RyaWtlIGRvd24gdGhlIHN0YXR1dGUuJyxcbiAgICBoaW50OiAnTGluayB0aGUgNXRoIEFtZW5kbWVudCB3aXRoIE1pcmFuZGEgdi4gQXJpem9uYSBhbmQgYW5jaG9yIGp1ZGljaWFsIHJldmlldyB3aXRoIE1hcmJ1cnkgdi4gTWFkaXNvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlX3Rpbmtlcl9zcGVlY2gnLFxuICAgIGRvY2tldE51bWJlcjogJ05vLiAyNC0xMDYnLFxuICAgIHRpdGxlOiAnTGluIHYuIE9ha3JpZGdlIFB1YmxpYyBTY2hvb2wgRGlzdHJpY3QnLFxuICAgIHN0YXR1dGVOYW1lOiAnU3R1ZGVudCBDaXZpYyBSaWJib24gUHJvaGliaXRpb24gUG9saWN5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0EgcHVibGljIHNjaG9vbCBib2FyZCBlbmFjdGVkIGEgYmFuIHByb2hpYml0aW5nIHN0dWRlbnRzIGZyb20gd2VhcmluZyBzaWxlbnQgZ3JlZW4gY2l2aWMtcmVmb3JtIHJpYmJvbnMgaW4gY2xhc3MsIGRlc3BpdGUgemVybyBjbGFzc3Jvb20gZGlzcnVwdGlvbiBvciBzYWZldHkgcmlzay4nLFxuICAgIGxvd2VyQ291cnRSdWxpbmc6XG4gICAgICAnRGlzdHJpY3QgY291cnQgdXBoZWxkIHRoZSBwb2xpY3kgdG8gcHJldmVudCBwb3RlbnRpYWwgZnV0dXJlIGNvbnRyb3ZlcnN5LicsXG4gICAgZXhwZWN0ZWRWZXJkaWN0OiAnc3RyaWtlX2Rvd24nLFxuICAgIGV4cGVjdGVkQ2xhdXNlSWQ6ICdmaXJzdF9hbWVuZG1lbnQnLFxuICAgIGV4cGVjdGVkUHJlY2VkZW50SWRzOiBbJ3RpbmtlcicsICdtYXJidXJ5J10sXG4gICAgcmVxdWlyZXNTdXByZW1hY3lBbmNob3I6IHRydWUsXG4gICAgcmF0aW9uYWxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3JfdGlua2VyX21haicsXG4gICAgICAgIHJvbGU6ICdtYWpvcml0eScsXG4gICAgICAgIGxhYmVsOiAnTWFqb3JpdHkgUmF0aW9uYWxlJyxcbiAgICAgICAgdGV4dDogJ1N0dWRlbnRzIGRvIG5vdCBzaGVkIHRoZWlyIDFzdCBBbWVuZG1lbnQgcmlnaHRzIGF0IHRoZSBzY2hvb2xob3VzZSBnYXRlOyBwZWFjZWZ1bCBzeW1ib2xpYyBzcGVlY2ggY2Fubm90IGJlIGJhbm5lZCB3aXRob3V0IG1hdGVyaWFsIGRpc3J1cHRpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncl90aW5rZXJfZGlzJyxcbiAgICAgICAgcm9sZTogJ2Rpc3NlbnQnLFxuICAgICAgICBsYWJlbDogJ0Rpc3NlbnRpbmcgUmF0aW9uYWxlJyxcbiAgICAgICAgdGV4dDogJ1NjaG9vbCBhZG1pbmlzdHJhdG9ycyBzaG91bGQgaGF2ZSBibGFua2V0IGF1dGhvcml0eSB0byBiYW4gYW55IHBvbGl0aWNhbCBzeW1ib2wgb24gY2FtcHVzIHJlZ2FyZGxlc3Mgb2Ygd2hldGhlciBkaXNydXB0aW9uIG9jY3Vycy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHZlcmlmaWNhdGlvblBhc3NOb3RlOlxuICAgICAgJ1ZlcmlmaWVkISBUaW5rZXIgdi4gRGVzIE1vaW5lcyAoMTk2OSkgcHJvdGVjdHMgbm9uLWRpc3J1cHRpdmUgc3R1ZGVudCBzeW1ib2xpYyBzcGVlY2ggdW5kZXIgdGhlIDFzdCBBbWVuZG1lbnQsIGFuZCBNYXJidXJ5IGFuY2hvcnMgdGhlIENvdXJ0XHUyMDE5cyBwb3dlciB0byBpbnZhbGlkYXRlIHRoZSBwb2xpY3kuJyxcbiAgICBoaW50OiAnQ29ubmVjdCB0aGUgMXN0IEFtZW5kbWVudCB3aXRoIFRpbmtlciB2LiBEZXMgTW9pbmVzIGFuZCBjaXRlIE1hcmJ1cnkgdi4gTWFkaXNvbiB0byBzdHJpa2UgZG93biB0aGUgYmFuLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q2xhdXNlQnlJZChpZDogc3RyaW5nIHwgbnVsbCk6IENvbnN0aXR1dGlvbmFsQ2xhdXNlIHwgdW5kZWZpbmVkIHtcbiAgaWYgKCFpZCkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgcmV0dXJuIENPTlNUSVRVVElPTkFMX0NMQVVTRVMuZmluZCgoYykgPT4gYy5pZCA9PT0gaWQpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UHJlY2VkZW50QnlJZChpZDogc3RyaW5nIHwgbnVsbCk6IFByZWNlZGVudENhc2UgfCB1bmRlZmluZWQge1xuICBpZiAoIWlkKSByZXR1cm4gdW5kZWZpbmVkO1xuICByZXR1cm4gUFJFQ0VERU5UX0NBU0VTLmZpbmQoKHApID0+IHAuaWQgPT09IGlkKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExpbmtDb25uZWN0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIElua1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFN0YW1wU2hvY2t3YXZlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBEcmFnVGV0aGVyIHtcbiAgZnJvbVg6IG51bWJlcjtcbiAgZnJvbVk6IG51bWJlcjtcbiAgdG9YOiBudW1iZXI7XG4gIHRvWTogbnVtYmVyO1xuICBraW5kOiAnY2xhdXNlJyB8ICdwcmVjZWRlbnQnO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza0NhbnZhcyB7XG4gIHByaXZhdGUgYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGJnQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZnhDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGZ4Q3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogSW5rUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHNob2Nrd2F2ZXM6IFN0YW1wU2hvY2t3YXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBjb25uZWN0aW9uczogTGlua0Nvbm5lY3Rpb25bXSA9IFtdO1xuICBwcml2YXRlIGRyYWdUZXRoZXI6IERyYWdUZXRoZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzaGFrZVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlSW50ZW5zaXR5ID0gMDtcblxuICBjb25zdHJ1Y3RvcihiZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGZ4Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuYmdDYW52YXMgPSBiZ0NhbnZhcztcbiAgICB0aGlzLmZ4Q2FudmFzID0gZnhDYW52YXM7XG4gICAgY29uc3QgYmdDdHggPSBiZ0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGNvbnN0IGZ4Q3R4ID0gZnhDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWJnQ3R4IHx8ICFmeEN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmJnQ3R4ID0gYmdDdHg7XG4gICAgdGhpcy5meEN0eCA9IGZ4Q3R4O1xuXG4gICAgdGhpcy5iZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvbWFyYmxlX2Rlc2sucG5nJztcblxuICAgIHRoaXMuaW5pdE1vdGVzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiAxNDAwLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogOTAwLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgICAgdnk6IC00IC0gTWF0aC5yYW5kb20oKSAqIDcsXG4gICAgICAgIHJhZGl1czogMS4xICsgTWF0aC5yYW5kb20oKSAqIDIuMCxcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4yOCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgW3RoaXMuYmdDYW52YXMsIHRoaXMuZnhDYW52YXNdKSB7XG4gICAgICBjLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgICAgYy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgICAgYy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgICAgYy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldENvbm5lY3Rpb25zKGNvbm5lY3Rpb25zOiBMaW5rQ29ubmVjdGlvbltdKTogdm9pZCB7XG4gICAgdGhpcy5jb25uZWN0aW9ucyA9IGNvbm5lY3Rpb25zO1xuICB9XG5cbiAgcHVibGljIHNldERyYWdUZXRoZXIodGV0aGVyOiBEcmFnVGV0aGVyIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuZHJhZ1RldGhlciA9IHRldGhlcjtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3RhbXBFZmZlY3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIHBhc3NlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2hha2VUaW1lID0gMC4yNDtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gcGFzc2VkID8gNSA6IDc7XG5cbiAgICBjb25zdCBwcmltYXJ5Q29sb3IgPSBwYXNzZWQgPyAnIzllMWIyNCcgOiAnI2I4MjUyYSc7XG4gICAgY29uc3QgYWNjZW50Q29sb3IgPSBwYXNzZWQgPyAnI2M4OWIzYycgOiAnIzdmMWQxZCc7XG5cbiAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTgsXG4gICAgICBtYXhSYWRpdXM6IDE1NSxcbiAgICAgIGFscGhhOiAwLjcyLFxuICAgICAgY29sb3I6IHByaW1hcnlDb2xvcixcbiAgICB9KTtcblxuICAgIGNvbnN0IGNvdW50ID0gcGFzc2VkID8gMjYgOiAxODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDc1ICsgTWF0aC5yYW5kb20oKSAqIDE5NTtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgICB5OiB5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTYsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICByYWRpdXM6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAzLjgsXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/IGFjY2VudENvbG9yIDogcHJpbWFyeUNvbG9yLFxuICAgICAgICBhbHBoYTogMC45NCxcbiAgICAgICAgbGlmZTogbWF4TGlmZSxcbiAgICAgICAgbWF4TGlmZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTGlua1NwYXJrbGUoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSAzNSArIE1hdGgucmFuZG9tKCkgKiA5NTtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgcmFkaXVzOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi42LFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAnI2YwYzc1ZScgOiAnI2ZmZjVjYycsXG4gICAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgICBsaWZlOiBtYXhMaWZlLFxuICAgICAgICBtYXhMaWZlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWUgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZSAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZER0O1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAobS55IDwgLTEyKSB7XG4gICAgICAgIG0ueSA9IHRoaXMuaGVpZ2h0ICsgMTI7XG4gICAgICAgIG0ueCA9IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0xMikgbS54ID0gdGhpcy53aWR0aCArIDEyO1xuICAgICAgaWYgKG0ueCA+IHRoaXMud2lkdGggKyAxMikgbS54ID0gLTEyO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAudnggKj0gTWF0aC5wb3coMC4wOCwgY2xhbXBlZER0KTtcbiAgICAgIHAudnkgKj0gTWF0aC5wb3coMC4wOCwgY2xhbXBlZER0KTtcbiAgICAgIHAuYWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNob2Nrd2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzLnJhZGl1cyArPSAzNDAgKiBjbGFtcGVkRHQ7XG4gICAgICBzLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHMucmFkaXVzIC8gcy5tYXhSYWRpdXMpICogMC43O1xuICAgICAgaWYgKHMucmFkaXVzID49IHMubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBsZXQgc3ggPSAwO1xuICAgIGxldCBzeSA9IDA7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgY29uc3QgZGVjYXkgPSB0aGlzLnNoYWtlVGltZSAvIDAuMjQ7XG4gICAgICBzeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgICBzeSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgfVxuXG4gICAgLy8gLS0tIExBWUVSIDE6IE1hcmJsZSBEZXNrIEJhY2tncm91bmQgKyBEdXN0IE1vdGVzIC0tLVxuICAgIGNvbnN0IGJnID0gdGhpcy5iZ0N0eDtcbiAgICBiZy5zYXZlKCk7XG4gICAgYmcuc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcbiAgICBiZy50cmFuc2xhdGUoc3gsIHN5KTtcblxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHRoaXMud2lkdGggLyB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBkcmF3VyA9IHRoaXMud2lkdGg7XG4gICAgICBsZXQgZHJhd0ggPSB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdSYXRpbyA+IGltZ1JhdGlvKSB7XG4gICAgICAgIGRyYXdIID0gdGhpcy53aWR0aCAvIGltZ1JhdGlvO1xuICAgICAgICBveSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdSYXRpbztcbiAgICAgICAgb3ggPSAodGhpcy53aWR0aCAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGJnLmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGdyYWQgPSBiZy5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI2Y0ZWRlMCcpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAnI2VkZTJjZicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyNkZmQxYjgnKTtcbiAgICAgIGJnLmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBiZy5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgfVxuXG4gICAgY29uc3QgdmlnID0gYmcuY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ4LFxuICAgICAgdGhpcy53aWR0aCAqIDAuMjIsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICB0aGlzLndpZHRoICogMC43MlxuICAgICk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1MCwgMjQwLCAwLjA0KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMzQsIDIyLCAxMiwgMC4yNCknKTtcbiAgICBiZy5maWxsU3R5bGUgPSB2aWc7XG4gICAgYmcuZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjggKyBtLnBoYXNlKTtcbiAgICAgIGJnLmJlZ2luUGF0aCgpO1xuICAgICAgYmcuYXJjKG0ueCwgbS55LCBtLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgYmcuZmlsbFN0eWxlID0gYHJnYmEoMjEyLCAxNjgsIDcyLCAkeyhtLmFscGhhICogcHVsc2UpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBiZy5maWxsKCk7XG4gICAgfVxuICAgIGJnLnJlc3RvcmUoKTtcblxuICAgIC8vIC0tLSBMQVlFUiAyOiBGb3JlZ3JvdW5kIEdvbGQgUHJlY2VkZW50IExpbmtzICYgU3RhbXAgRlggLS0tXG4gICAgY29uc3QgZnggPSB0aGlzLmZ4Q3R4O1xuICAgIGZ4LnNhdmUoKTtcbiAgICBmeC5zZXRUcmFuc2Zvcm0oMSwgMCwgMCwgMSwgMCwgMCk7XG4gICAgZnguY2xlYXJSZWN0KDAsIDAsIHRoaXMuZnhDYW52YXMud2lkdGgsIHRoaXMuZnhDYW52YXMuaGVpZ2h0KTtcbiAgICBmeC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuICAgIGZ4LnRyYW5zbGF0ZShzeCwgc3kpO1xuXG4gICAgZm9yIChjb25zdCBjb25uIG9mIHRoaXMuY29ubmVjdGlvbnMpIHtcbiAgICAgIGlmICghY29ubi5mcm9tRWwuaXNDb25uZWN0ZWQgfHwgIWNvbm4udG9FbC5pc0Nvbm5lY3RlZCkgY29udGludWU7XG4gICAgICBjb25zdCBmcm9tUmVjdCA9IGNvbm4uZnJvbUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgdG9SZWN0ID0gY29ubi50b0VsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKGZyb21SZWN0LndpZHRoID09PSAwIHx8IHRvUmVjdC53aWR0aCA9PT0gMCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGlzRnJvbUxlZnQgPSBmcm9tUmVjdC5sZWZ0IDwgdG9SZWN0LmxlZnQ7XG4gICAgICBjb25zdCB4MSA9IGlzRnJvbUxlZnQgPyBmcm9tUmVjdC5yaWdodCAtIDIgOiBmcm9tUmVjdC5sZWZ0ICsgMjtcbiAgICAgIGNvbnN0IHkxID0gZnJvbVJlY3QudG9wICsgZnJvbVJlY3QuaGVpZ2h0ICogMC41O1xuICAgICAgY29uc3QgeDIgPSBpc0Zyb21MZWZ0ID8gdG9SZWN0LmxlZnQgKyAyIDogdG9SZWN0LnJpZ2h0IC0gMjtcbiAgICAgIGNvbnN0IHkyID0gdG9SZWN0LnRvcCArIHRvUmVjdC5oZWlnaHQgKiAwLjU7XG5cbiAgICAgIHRoaXMuZHJhd0dvbGRDdXJ2ZShmeCwgeDEsIHkxLCB4MiwgeTIsIGNvbm4ua2luZCA9PT0gJ2NsYXVzZScsIGZhbHNlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kcmFnVGV0aGVyKSB7XG4gICAgICB0aGlzLmRyYXdHb2xkQ3VydmUoXG4gICAgICAgIGZ4LFxuICAgICAgICB0aGlzLmRyYWdUZXRoZXIuZnJvbVgsXG4gICAgICAgIHRoaXMuZHJhZ1RldGhlci5mcm9tWSxcbiAgICAgICAgdGhpcy5kcmFnVGV0aGVyLnRvWCxcbiAgICAgICAgdGhpcy5kcmFnVGV0aGVyLnRvWSxcbiAgICAgICAgdGhpcy5kcmFnVGV0aGVyLmtpbmQgPT09ICdjbGF1c2UnLFxuICAgICAgICB0cnVlXG4gICAgICApO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNob2Nrd2F2ZXMpIHtcbiAgICAgIGZ4LnNhdmUoKTtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgZnguYXJjKHMueCwgcy55LCBzLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgZnguc3Ryb2tlU3R5bGUgPSBzLmNvbG9yO1xuICAgICAgZnguZ2xvYmFsQWxwaGEgPSBzLmFscGhhO1xuICAgICAgZngubGluZVdpZHRoID0gMztcbiAgICAgIGZ4LnN0cm9rZSgpO1xuICAgICAgZngucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgZnguc2F2ZSgpO1xuICAgICAgZnguZ2xvYmFsQWxwaGEgPSBwLmFscGhhO1xuICAgICAgZnguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgZnguYXJjKHAueCwgcC55LCBwLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgZnguZmlsbCgpO1xuICAgICAgZngucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGZ4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dvbGRDdXJ2ZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGlzQ2xhdXNlOiBib29sZWFuLFxuICAgIGlzRGFzaGVkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGR4ID0gTWF0aC5hYnMoeDIgLSB4MSk7XG4gICAgY29uc3QgY3BPZmZzZXQgPSBNYXRoLm1heCgzNiwgTWF0aC5taW4oMTE1LCBkeCAqIDAuNDgpKTtcbiAgICBjb25zdCBkaXIgPSB4MiA+PSB4MSA/IDEgOiAtMTtcbiAgICBjb25zdCBjeDEgPSB4MSArIGRpciAqIGNwT2Zmc2V0O1xuICAgIGNvbnN0IGN5MSA9IHkxO1xuICAgIGNvbnN0IGN4MiA9IHgyIC0gZGlyICogY3BPZmZzZXQ7XG4gICAgY29uc3QgY3kyID0geTI7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFNvZnQgZGFyayBkcm9wIHNoYWRvdyBmb3IgY3Jpc3AgcmVhZGFiaWxpdHkgb3ZlciBwYXJjaG1lbnRcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEgKyAyKTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhjeDEsIGN5MSArIDIsIGN4MiwgY3kyICsgMiwgeDIsIHkyICsgMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIyLCAxMCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSA2O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBPdXRlciB3YXJtIGdvbGQgZ2xvd1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oY3gxLCBjeTEsIGN4MiwgY3kyLCB4MiwgeTIpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQ2xhdXNlXG4gICAgICA/ICdyZ2JhKDIyNCwgMTczLCA2MCwgMC40NSknXG4gICAgICA6ICdyZ2JhKDIxOCwgMTYwLCA0OCwgMC40OCknO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc0Rhc2hlZCA/IDYgOiA4O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDcmlzcCBtZXRhbGxpYyBnb2xkIHRocmVhZFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oY3gxLCBjeTEsIGN4MiwgY3kyLCB4MiwgeTIpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoeDEsIHkxLCB4MiwgeTIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjYjk4MzI0Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAnI2ZhZTA4YycpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjYzQ4ZjJjJyk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gZ3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gMi44O1xuICAgIGlmIChpc0Rhc2hlZCkge1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs4LCA2XSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gVHJhdmVsbGluZyBnb2xkZW4gc3BhcmsgcHVsc2UgYWxvbmcgbGlua2VkIHRocmVhZHNcbiAgICBpZiAoIWlzRGFzaGVkKSB7XG4gICAgICBjb25zdCB0ID0gKHRoaXMudGltZSAqIDAuNTUgKyAoaXNDbGF1c2UgPyAwIDogMC40KSkgJSAxO1xuICAgICAgY29uc3QgaW52ID0gMSAtIHQ7XG4gICAgICBjb25zdCBweCA9XG4gICAgICAgIGludiAqIGludiAqIGludiAqIHgxICtcbiAgICAgICAgMyAqIGludiAqIGludiAqIHQgKiBjeDEgK1xuICAgICAgICAzICogaW52ICogdCAqIHQgKiBjeDIgK1xuICAgICAgICB0ICogdCAqIHQgKiB4MjtcbiAgICAgIGNvbnN0IHB5ID1cbiAgICAgICAgaW52ICogaW52ICogaW52ICogeTEgK1xuICAgICAgICAzICogaW52ICogaW52ICogdCAqIGN5MSArXG4gICAgICAgIDMgKiBpbnYgKiB0ICogdCAqIGN5MiArXG4gICAgICAgIHQgKiB0ICogdCAqIHkyO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgNC40LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmY4ZDYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmMGMxNGInO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfVxuXG4gICAgLy8gQnJhc3MgcGluIHJpdmV0cyBhdCBib3RoIGVuZHBvaW50c1xuICAgIGZvciAoY29uc3QgW2J4LCBieV0gb2YgW1xuICAgICAgW3gxLCB5MV0sXG4gICAgICBbeDIsIHkyXSxcbiAgICBdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJ4LCBieSwgNC44LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmMmNmNzQnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzZmNGIxMCc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGdldENsYXVzZUJ5SWQsIGdldFByZWNlZGVudEJ5SWQgfSBmcm9tICcuL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHR5cGUgeyBEb2NrZXRDYXNlLCBEcmFmdFN0YXRlLCBWZXJpZmljYXRpb25SZXN1bHQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIHZlcmlmeU9waW5pb25EcmFmdChcbiAgZG9ja2V0Q2FzZTogRG9ja2V0Q2FzZSxcbiAgZHJhZnQ6IERyYWZ0U3RhdGUsXG4gIGF0dGVtcHROdW1iZXI6IG51bWJlcixcbiAgc3RyZWFrOiBudW1iZXJcbik6IFZlcmlmaWNhdGlvblJlc3VsdCB7XG4gIGNvbnN0IGNpdGVkUHJlY2VkZW50cyA9IGRyYWZ0LnByZWNlZGVudElkc1xuICAgIC5tYXAoKGlkKSA9PiBnZXRQcmVjZWRlbnRCeUlkKGlkKSlcbiAgICAuZmlsdGVyKChwKTogcCBpcyBOb25OdWxsYWJsZTx0eXBlb2YgcD4gPT4gQm9vbGVhbihwKSk7XG5cbiAgLy8gMS4gQ2hlY2sgZm9yIG92ZXJ0dXJuZWQgcHJlY2VkZW50IHRyYXAgKGUuZy4sIEJldHRzIHYuIEJyYWR5KVxuICBjb25zdCBvdmVydHVybmVkID0gY2l0ZWRQcmVjZWRlbnRzLmZpbmQoKHApID0+IHAuaXNPdmVydHVybmVkKTtcbiAgaWYgKG92ZXJ0dXJuZWQpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgIHN0YW1wVGV4dDogJ1JFTUFOREVEJyxcbiAgICAgIHN0YW1wU3VidGV4dDogJ09WRVJUVVJORUQgUFJFQ0VERU5UJyxcbiAgICAgIGhlYWRsaW5lOiBgU3RhcmUgRGVjaXNpcyBWaW9sYXRpb246ICR7b3ZlcnR1cm5lZC5uYW1lfSAoJHtvdmVydHVybmVkLnllYXJ9KWAsXG4gICAgICBleHBsYW5hdGlvbjogYCR7b3ZlcnR1cm5lZC5uYW1lfSAoJHtvdmVydHVybmVkLnllYXJ9KSBpcyBubyBsb25nZXIgYmluZGluZyBsYXdcdTIwMTRpdCB3YXMgZXhwcmVzc2x5IG92ZXJydWxlZCBieSAke292ZXJ0dXJuZWQub3ZlcnR1cm5lZEJ5fS4gUmVtb3ZlIGl0IGFuZCBjaXRlIHRoZSBjb250cm9sbGluZyBsYW5kbWFyayBwcmVjZWRlbnQgaW5zdGVhZC5gLFxuICAgICAgZXJyb3JUeXBlOiAnb3ZlcnR1cm5lZCcsXG4gICAgICBwb2ludHNBd2FyZGVkOiAwLFxuICAgIH07XG4gIH1cblxuICAvLyAyLiBDaGVjayBDb25zdGl0dXRpb25hbCBTdXByZW1hY3kgLyBKdWRpY2lhbCBSZXZpZXcgcmVxdWlyZW1lbnQgKE1hcmJ1cnkgdi4gTWFkaXNvbilcbiAgaWYgKFxuICAgIGRvY2tldENhc2UucmVxdWlyZXNTdXByZW1hY3lBbmNob3IgJiZcbiAgICAhZHJhZnQucHJlY2VkZW50SWRzLmluY2x1ZGVzKCdtYXJidXJ5JylcbiAgKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICBzdGFtcFRleHQ6ICdSRU1BTkRFRCcsXG4gICAgICBzdGFtcFN1YnRleHQ6ICdNSVNTSU5HIFNVUFJFTUFDWSBBTkNIT1InLFxuICAgICAgaGVhZGxpbmU6ICdDb25zdGl0dXRpb25hbCBTdXByZW1hY3kgT21pdHRlZCcsXG4gICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgJ1RvIHN0cmlrZSBkb3duIGFuIHVuY29uc3RpdHV0aW9uYWwgc3RhdHV0ZSwgeW91ciBvcGluaW9uIG11c3QgYW5jaG9yIGp1ZGljaWFsIHJldmlldyBpbiBNYXJidXJ5IHYuIE1hZGlzb24gKDE4MDMpIGFsb25nc2lkZSB0aGUgY29udHJvbGxpbmcgc3Vic3RhbnRpdmUgcHJlY2VkZW50LicsXG4gICAgICBlcnJvclR5cGU6ICdzdXByZW1hY3knLFxuICAgICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICB9O1xuICB9XG5cbiAgLy8gMy4gQ2hlY2sgQ29uc3RpdHV0aW9uYWwgQ2xhdXNlIG1hdGNoXG4gIGlmIChkcmFmdC5jbGF1c2VJZCAhPT0gZG9ja2V0Q2FzZS5leHBlY3RlZENsYXVzZUlkKSB7XG4gICAgY29uc3QgY2hvc2VuID0gZ2V0Q2xhdXNlQnlJZChkcmFmdC5jbGF1c2VJZCk7XG4gICAgY29uc3QgY2hvc2VuTGFiZWwgPSBjaG9zZW4gPyBjaG9zZW4uc2hvcnRUaXRsZSA6ICdObyBjbGF1c2UnO1xuICAgIHJldHVybiB7XG4gICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgc3RhbXBUZXh0OiAnUkVNQU5ERUQnLFxuICAgICAgc3RhbXBTdWJ0ZXh0OiAnQ0xBVVNFIE1JU01BVENIJyxcbiAgICAgIGhlYWRsaW5lOiBgQ29uc3RpdHV0aW9uYWwgVGV4dCBNaXNtYXRjaCAoJHtjaG9zZW5MYWJlbH0pYCxcbiAgICAgIGV4cGxhbmF0aW9uOiBgVGhlIGNoYWxsZW5nZWQgc3RhdHV0ZSBkb2VzIG5vdCB0dXJuIG9uICR7Y2hvc2VuTGFiZWx9LiBSZS1yZWFkIHRoZSBzdGF0dXRlIHN1bW1hcnkgYW5kIGxpbmsgdGhlIHNwZWNpZmljIENvbnN0aXR1dGlvbmFsIENsYXVzZSBkaXJlY3RseSBnb3Zlcm5pbmcgdGhpcyBpc3N1ZS5gLFxuICAgICAgZXJyb3JUeXBlOiAnY2xhdXNlJyxcbiAgICAgIHBvaW50c0F3YXJkZWQ6IDAsXG4gICAgfTtcbiAgfVxuXG4gIC8vIDQuIENoZWNrIEJpbmRpbmcgUHJlY2VkZW50IGNoYWluIG1hdGNoXG4gIGNvbnN0IGV4cGVjdGVkU2V0ID0gbmV3IFNldChkb2NrZXRDYXNlLmV4cGVjdGVkUHJlY2VkZW50SWRzKTtcbiAgY29uc3QgY2hvc2VuU2V0ID0gbmV3IFNldChkcmFmdC5wcmVjZWRlbnRJZHMpO1xuICBjb25zdCBleGFjdFByZWNlZGVudHMgPVxuICAgIGV4cGVjdGVkU2V0LnNpemUgPT09IGNob3NlblNldC5zaXplICYmXG4gICAgWy4uLmV4cGVjdGVkU2V0XS5ldmVyeSgoaWQpID0+IGNob3NlblNldC5oYXMoaWQpKTtcblxuICBpZiAoIWV4YWN0UHJlY2VkZW50cykge1xuICAgIGNvbnN0IG1pc3NpbmdDb3VudCA9IGRvY2tldENhc2UuZXhwZWN0ZWRQcmVjZWRlbnRJZHMuZmlsdGVyKFxuICAgICAgKGlkKSA9PiAhY2hvc2VuU2V0LmhhcyhpZClcbiAgICApLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgIHN0YW1wVGV4dDogJ1JFTUFOREVEJyxcbiAgICAgIHN0YW1wU3VidGV4dDogJ1BSRUNFREVOVCBDSEFJTiBFUlJPUicsXG4gICAgICBoZWFkbGluZTpcbiAgICAgICAgbWlzc2luZ0NvdW50ID4gMFxuICAgICAgICAgID8gJ0luY29tcGxldGUgb3IgSW5jb3JyZWN0IFByZWNlZGVudCBDaGFpbidcbiAgICAgICAgICA6ICdVbnJlbGF0ZWQgUHJlY2VkZW50IENpdGVkJyxcbiAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAnUmV2aWV3IHRoZSBob2xkaW5ncyBpbiB5b3VyIGxlYXRoZXItYm91bmQgcmVwb3J0ZXJzIG9uIHRoZSByaWdodC4gRXZlcnkgbGlua2VkIHZvbHVtZSBtdXN0IGRpcmVjdGx5IGNvbnRyb2wgdGhpcyBjb25zdGl0dXRpb25hbCBxdWVzdGlvbi4nLFxuICAgICAgZXJyb3JUeXBlOiAncHJlY2VkZW50JyxcbiAgICAgIHBvaW50c0F3YXJkZWQ6IDAsXG4gICAgfTtcbiAgfVxuXG4gIC8vIDUuIENoZWNrIFZlcmRpY3QgKFN0cmlrZSBEb3duIHZzLiBVcGhvbGQpXG4gIGlmIChkcmFmdC52ZXJkaWN0ICE9PSBkb2NrZXRDYXNlLmV4cGVjdGVkVmVyZGljdCkge1xuICAgIGNvbnN0IGV4cGVjdGVkTGFiZWwgPVxuICAgICAgZG9ja2V0Q2FzZS5leHBlY3RlZFZlcmRpY3QgPT09ICdzdHJpa2VfZG93bidcbiAgICAgICAgPyAnU3RyaWtlIERvd24gU3RhdHV0ZSdcbiAgICAgICAgOiAnVXBob2xkIFN0YXR1dGUnO1xuICAgIHJldHVybiB7XG4gICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgc3RhbXBUZXh0OiAnUkVNQU5ERUQnLFxuICAgICAgc3RhbXBTdWJ0ZXh0OiAnSE9MRElORyBSRVZFUlNFRCcsXG4gICAgICBoZWFkbGluZTogYFZlcmRpY3QgQ29uZmxpY3RzIHdpdGggQmluZGluZyBQcmVjZWRlbnRgLFxuICAgICAgZXhwbGFuYXRpb246IGBZb3VyIGNvbnN0aXR1dGlvbmFsIGNsYXVzZSBhbmQgcHJlY2VkZW50IGNoYWluIHBvaW50IHRvIFwiJHtleHBlY3RlZExhYmVsfS5cIiBSZS1leGFtaW5lIHdoZXRoZXIgdGhlIGNoYWxsZW5nZWQgc3RhdHV0ZSBzdXJ2aXZlcyBhcHBlbGxhdGUgcmV2aWV3LmAsXG4gICAgICBlcnJvclR5cGU6ICd2ZXJkaWN0JyxcbiAgICAgIHBvaW50c0F3YXJkZWQ6IDAsXG4gICAgfTtcbiAgfVxuXG4gIC8vIDYuIENoZWNrIE1ham9yaXR5IHZzLiBEaXNzZW50aW5nIFJhdGlvbmFsZVxuICBjb25zdCBjaG9zZW5SYXRpb25hbGUgPSBkb2NrZXRDYXNlLnJhdGlvbmFsZXMuZmluZChcbiAgICAocikgPT4gci5pZCA9PT0gZHJhZnQucmF0aW9uYWxlSWRcbiAgKTtcbiAgaWYgKCFjaG9zZW5SYXRpb25hbGUgfHwgY2hvc2VuUmF0aW9uYWxlLnJvbGUgIT09ICdtYWpvcml0eScpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgIHN0YW1wVGV4dDogJ1JFTUFOREVEJyxcbiAgICAgIHN0YW1wU3VidGV4dDogJ0RJU1NFTlRJTkcgUkFUSU9OQUxFJyxcbiAgICAgIGhlYWRsaW5lOiAnRGlzc2VudGluZyBWaWV3IFNlbGVjdGVkIGZvciBNYWpvcml0eSBPcGluaW9uJyxcbiAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAnWW91IGRyYWZ0ZWQgYSBkaXNzZW50aW5nIHJhdGlvbmFsZSB0aGF0IGNvbnRyYWRpY3RzIGNvbnRyb2xsaW5nIFN1cHJlbWUgQ291cnQgcHJlY2VkZW50LiBTZWxlY3QgdGhlIE1ham9yaXR5IFJhdGlvbmFsZSB0aGF0IGZhaXRoZnVsbHkgYXBwbGllcyBzdGFyZSBkZWNpc2lzLicsXG4gICAgICBlcnJvclR5cGU6ICdyYXRpb25hbGUnLFxuICAgICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICB9O1xuICB9XG5cbiAgLy8gUGFzc2VkIGFsbCBjaGVja3MhXG4gIGNvbnN0IGJhc2VQb2ludHMgPSBhdHRlbXB0TnVtYmVyID09PSAxID8gMjUwIDogTWF0aC5tYXgoMTAwLCAyNTAgLSAoYXR0ZW1wdE51bWJlciAtIDEpICogNjApO1xuICBjb25zdCBzdHJlYWtCb251cyA9IGF0dGVtcHROdW1iZXIgPT09IDEgPyBzdHJlYWsgKiAzNSA6IDA7XG4gIGNvbnN0IHRvdGFsUG9pbnRzID0gYmFzZVBvaW50cyArIHN0cmVha0JvbnVzO1xuXG4gIGNvbnN0IHZlcmRpY3RTZWFsID1cbiAgICBkb2NrZXRDYXNlLmV4cGVjdGVkVmVyZGljdCA9PT0gJ3N0cmlrZV9kb3duJyA/ICdTVFJVQ0sgRE9XTicgOiAnVVBIRUxEJztcblxuICByZXR1cm4ge1xuICAgIHBhc3NlZDogdHJ1ZSxcbiAgICBzdGFtcFRleHQ6ICdWRVJJRklFRCcsXG4gICAgc3RhbXBTdWJ0ZXh0OiB2ZXJkaWN0U2VhbCxcbiAgICBoZWFkbGluZTogYE9waW5pb24gVmVyaWZpZWQgXHUyMDIyIFN0YXR1dGUgJHtcbiAgICAgIGRvY2tldENhc2UuZXhwZWN0ZWRWZXJkaWN0ID09PSAnc3RyaWtlX2Rvd24nID8gJ1N0cnVjayBEb3duJyA6ICdVcGhlbGQnXG4gICAgfWAsXG4gICAgZXhwbGFuYXRpb246IGRvY2tldENhc2UudmVyaWZpY2F0aW9uUGFzc05vdGUsXG4gICAgcG9pbnRzQXdhcmRlZDogdG90YWxQb2ludHMsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERlc2tBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQ09OU1RJVFVUSU9OQUxfQ0xBVVNFUyxcbiAgRE9DS0VUX0NBU0VTLFxuICBQUkVDRURFTlRfQ0FTRVMsXG4gIGdldENsYXVzZUJ5SWQsXG4gIGdldFByZWNlZGVudEJ5SWQsXG59IGZyb20gJy4vZGF0YS9jYXNlcyc7XG5pbXBvcnQgeyBEZXNrQ2FudmFzIH0gZnJvbSAnLi9kZXNrQ2FudmFzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FzZVJlY29yZCxcbiAgRG9ja2V0Q2FzZSxcbiAgRHJhZnRTdGF0ZSxcbiAgR2FtZU1vZGUsXG4gIExpbmtDb25uZWN0aW9uLFxuICBSYXRpb25hbGVPcHRpb24sXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgVmVyaWZpY2F0aW9uUmVzdWx0LFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IHZlcmlmeU9waW5pb25EcmFmdCB9IGZyb20gJy4vdmVyaWZpZXInO1xuXG5jb25zdCBSVVNIX0RVUkFUSU9OX1NFQ09ORFMgPSAxODA7XG5jb25zdCBSVVNIX0JPTlVTX1NFQ09ORFMgPSAxMjtcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlU3RhbmRhcmQ6IDAsXG4gIGJlc3RTY29yZVJ1c2g6IDAsXG4gIGJlc3RBY2N1cmFjeTogMCxcbiAgZG9ja2V0c0NvbXBsZXRlZDogMCxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuaW50ZXJmYWNlIEFjdGl2ZURyYWcge1xuICBraW5kOiAnY2xhdXNlJyB8ICdwcmVjZWRlbnQnO1xuICBpZDogc3RyaW5nO1xuICBsYWJlbDogc3RyaW5nO1xuICBzb3VyY2VFbDogSFRNTEVsZW1lbnQ7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgY3VycmVudFg6IG51bWJlcjtcbiAgY3VycmVudFk6IG51bWJlcjtcbiAgbW92ZWQ6IGJvb2xlYW47XG59XG5cbmNsYXNzIE1hcmJsZURvY2tldEdhbWUge1xuICBwcml2YXRlIGNhbnZhczogRGVza0NhbnZhcztcbiAgcHJpdmF0ZSBhdWRpbzogRGVza0F1ZGlvO1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdzdGFuZGFyZCc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0c09uQ3VycmVudCA9IDA7XG4gIHByaXZhdGUgdG90YWxTdWJtaXNzaW9ucyA9IDA7XG4gIHByaXZhdGUgZmlyc3RUcnlQYXNzZXMgPSAwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSBSVVNIX0RVUkFUSU9OX1NFQ09ORFM7XG4gIHByaXZhdGUgbGFzdFRpY2tTZWNvbmQgPSAtMTtcbiAgcHJpdmF0ZSBoaW50VmlzaWJsZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgZHJhZnQ6IERyYWZ0U3RhdGUgPSB7XG4gICAgY2xhdXNlSWQ6IG51bGwsXG4gICAgcHJlY2VkZW50SWRzOiBbXSxcbiAgICB2ZXJkaWN0OiBudWxsLFxuICAgIHJhdGlvbmFsZUlkOiBudWxsLFxuICB9O1xuICBwcml2YXRlIGN1cnJlbnRSYXRpb25hbGVPcmRlcjogW1JhdGlvbmFsZU9wdGlvbiwgUmF0aW9uYWxlT3B0aW9uXSA9XG4gICAgRE9DS0VUX0NBU0VTWzBdLnJhdGlvbmFsZXM7XG4gIHByaXZhdGUgbGFzdFJlc3VsdDogVmVyaWZpY2F0aW9uUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2FzZVJlY29yZHM6IENhc2VSZWNvcmRbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZURyYWc6IEFjdGl2ZURyYWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG5cbiAgLy8gRE9NIFJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBhcHBTaGVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtc2hlbGwnKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1vdmVybGF5JykhO1xuICBwcml2YXRlIGRyYWdHaG9zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFnLWdob3N0JykhO1xuXG4gIHByaXZhdGUgaHVkTW9kZVBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1vZGUtcGlsbCcpITtcbiAgcHJpdmF0ZSBodWRDYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYXNlJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBodWRBY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYWNjdXJhY3knKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIGh1ZFRpbWVyQ2hpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXItY2hpcCcpITtcblxuICBwcml2YXRlIGJ0bkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTWVudSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbWVudScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY2xhdXNlTGlzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsYXVzZS1saXN0JykhO1xuICBwcml2YXRlIGNsYXVzZUluc3BlY3RvclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xhdXNlLWluc3BlY3Rvci10ZXh0JykhO1xuICBwcml2YXRlIHByZWNlZGVudExpc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmVjZWRlbnQtbGlzdCcpITtcbiAgcHJpdmF0ZSBkaWdlc3RTdGF0dXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWdlc3Qtc3RhdHVzJykhO1xuICBwcml2YXRlIGRpZ2VzdFRleHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWdlc3QtdGV4dCcpITtcblxuICBwcml2YXRlIGRvY2tldE51bWJlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvY2tldC1udW1iZXInKSE7XG4gIHByaXZhdGUgc3RhdHV0ZU5hbWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXRlLW5hbWUnKSE7XG4gIHByaXZhdGUgY2FzZVRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdGF0dXRlU3VtbWFyeUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1dGUtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBsb3dlclJ1bGluZ0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvd2VyLXJ1bGluZycpITtcbiAgcHJpdmF0ZSByZXF1aXJlZENvdW50TGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVxdWlyZWQtY291bnQtbGFiZWwnKSE7XG4gIHByaXZhdGUgaGludElubGluZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtaW5saW5lJykhO1xuXG4gIHByaXZhdGUgc2xvdENsYXVzZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nsb3QtY2xhdXNlJykhO1xuICBwcml2YXRlIHByZWNlZGVudFNsb3RzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJlY2VkZW50LXNsb3RzJykhO1xuICBwcml2YXRlIGJ0blN0cmlrZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RyaWtlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVXBob2xkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGhvbGQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByYXRpb25hbGVHcmlkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmF0aW9uYWxlLWdyaWQnKSE7XG4gIHByaXZhdGUgYnRuQ2xlYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VibWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdWJtaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0YW1wU2VhbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YW1wLXNlYWwnKSE7XG4gIHByaXZhdGUgc3RhbXBTZWFsTWFpbkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YW1wLXNlYWwtbWFpbicpITtcbiAgcHJpdmF0ZSBzdGFtcFNlYWxTdWJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1zZWFsLXN1YicpITtcblxuICBwcml2YXRlIGZlZWRiYWNrQmFyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYmFyJykhO1xuICBwcml2YXRlIGZlZWRiYWNrSGVhZGxpbmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1oZWFkbGluZScpITtcbiAgcHJpdmF0ZSBmZWVkYmFja1RleHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10ZXh0JykhO1xuICBwcml2YXRlIGJ0bkZlZWRiYWNrTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmVlZGJhY2stbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbW9kZVN0YW5kYXJkQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtc3RhbmRhcmQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RlUnVzaEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RlLXJ1c2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWNTdGFuZGFyZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYy1zdGFuZGFyZCcpITtcbiAgcHJpdmF0ZSByZWNSdXNoRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVjLXJ1c2gnKSE7XG4gIHByaXZhdGUgcmVjQWNjdXJhY3lFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWMtYWNjdXJhY3knKSE7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5S2lja2VyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1raWNrZXInKSE7XG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U3VidGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN1YnRpdGxlJykhO1xuICBwcml2YXRlIHN1bVNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjb3JlJykhO1xuICBwcml2YXRlIHN1bUFjY3VyYWN5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHN1bVZlcmlmaWVkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXZlcmlmaWVkJykhO1xuICBwcml2YXRlIHN1bW1hcnlMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1saXN0JykhO1xuICBwcml2YXRlIGJ0blBsYXlBZ2FpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN3aXRjaE1vZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN3aXRjaC1tb2RlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBsaW5rc0NhbnZhc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpbmtzLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuY2FudmFzID0gbmV3IERlc2tDYW52YXMoY2FudmFzRWwsIGxpbmtzQ2FudmFzRWwpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgRGVza0F1ZGlvKGZhbHNlKTtcblxuICAgIHRoaXMuYnVpbGRTdGF0aWNMaWJyYXJ5Q2FyZHMoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZVRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5vdykgPT4gdGhpcy5sb29wKG5vdykpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PignbWFyYmxlX2RvY2tldF9yZWNvcmRzJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGJlc3RTY29yZVN0YW5kYXJkOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTY29yZVN0YW5kYXJkKVxuICAgICAgICAgICAgPyBOdW1iZXIocmF3LmJlc3RTY29yZVN0YW5kYXJkKVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIGJlc3RTY29yZVJ1c2g6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlUnVzaClcbiAgICAgICAgICAgID8gTnVtYmVyKHJhdy5iZXN0U2NvcmVSdXNoKVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIGJlc3RBY2N1cmFjeTogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0QWNjdXJhY3kpXG4gICAgICAgICAgICA/IE51bWJlcihyYXcuYmVzdEFjY3VyYWN5KVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIGRvY2tldHNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcuZG9ja2V0c0NvbXBsZXRlZClcbiAgICAgICAgICAgID8gTnVtYmVyKHJhdy5kb2NrZXRzQ29tcGxldGVkKVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIG11dGVkOiBCb29sZWFuKHJhdy5tdXRlZCksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVJlY29yZERpc3BsYXkoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBtYXJibGVfZG9ja2V0X3JlY29yZHM6IHRoaXMuc2F2ZURhdGEgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDE1MDAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnbWFyYmxlX2RvY2tldF9yZWNvcmRzJywgdGhpcy5zYXZlRGF0YSk7XG4gICAgdGhpcy51cGRhdGVSZWNvcmREaXNwbGF5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVJlY29yZERpc3BsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5yZWNTdGFuZGFyZEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlU3RhbmRhcmQpO1xuICAgIHRoaXMucmVjUnVzaEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlUnVzaCk7XG4gICAgdGhpcy5yZWNBY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlRGF0YS5iZXN0QWNjdXJhY3l9JWA7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YXRpY0xpYnJhcnlDYXJkcygpOiB2b2lkIHtcbiAgICAvLyBDb25zdGl0dXRpb25hbCBDbGF1c2VzXG4gICAgdGhpcy5jbGF1c2VMaXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjbGF1c2Ugb2YgQ09OU1RJVFVUSU9OQUxfQ0xBVVNFUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnY2xhdXNlLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LmNsYXVzZUlkID0gY2xhdXNlLmlkO1xuICAgICAgY2FyZC50YWJJbmRleCA9IDA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNsYXVzZS1jYXJkLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xhdXNlLXRpdGxlXCI+JHtjbGF1c2Uuc2hvcnRUaXRsZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjbGF1c2UtY2l0ZVwiPiR7Y2xhdXNlLmNpdGF0aW9ufTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjbGF1c2UtcHJpbmNpcGxlXCI+JHtjbGF1c2UucHJpbmNpcGxlfTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWVudGVyJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNsYXVzZUluc3BlY3RvclRleHQudGV4dENvbnRlbnQgPSBgXCIke2NsYXVzZS5leGNlcnB0fVwiYDtcbiAgICAgIH0pO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubGFzdFJlc3VsdD8ucGFzc2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuY2xhdXNlSW5zcGVjdG9yVGV4dC50ZXh0Q29udGVudCA9IGBcIiR7Y2xhdXNlLmV4Y2VycHR9XCJgO1xuICAgICAgICB0aGlzLmJlZ2luUG9pbnRlckRyYWcoZSwgJ2NsYXVzZScsIGNsYXVzZS5pZCwgY2xhdXNlLnNob3J0VGl0bGUsIGNhcmQpO1xuICAgICAgfSk7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnRvZ2dsZUNsYXVzZUxpbmsoY2xhdXNlLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2xhdXNlTGlzdEVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cblxuICAgIC8vIExlYXRoZXItQm91bmQgUHJlY2VkZW50c1xuICAgIHRoaXMucHJlY2VkZW50TGlzdEVsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcHJlYyBvZiBQUkVDRURFTlRfQ0FTRVMpIHtcbiAgICAgIGNvbnN0IGJvb2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGJvb2suY2xhc3NOYW1lID0gJ2Jvb2stY2FyZCc7XG4gICAgICBib29rLmRhdGFzZXQucHJlY2VkZW50SWQgPSBwcmVjLmlkO1xuICAgICAgYm9vay50YWJJbmRleCA9IDA7XG4gICAgICBjb25zdCBpbWdTcmMgPVxuICAgICAgICBwcmVjLmJvb2tTdHlsZSA9PT0gJ3JlZCdcbiAgICAgICAgICA/ICdhc3NldHMvc3ByaXRlcy9sZWF0aGVyX2Jvb2tfcmVkLnBuZydcbiAgICAgICAgICA6ICdhc3NldHMvc3ByaXRlcy9sZWF0aGVyX2Jvb2tfbmF2eS5wbmcnO1xuXG4gICAgICBib29rLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGltZyBjbGFzcz1cImJvb2stdGh1bWJcIiBzcmM9XCIke2ltZ1NyY31cIiBhbHQ9XCJcIiBkcmFnZ2FibGU9XCJmYWxzZVwiIC8+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJib29rLWluZm9cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYm9vay1uYW1lLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJib29rLW5hbWVcIj4ke3ByZWMubmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImJvb2steWVhclwiPiR7cHJlYy55ZWFyfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYm9vay1zdWJcIj4ke3ByZWMuY2xhdXNlSGludH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBib29rLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hvd1ByZWNlZGVudERpZ2VzdChwcmVjLmlkKTtcbiAgICAgIH0pO1xuICAgICAgYm9vay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubGFzdFJlc3VsdD8ucGFzc2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2hvd1ByZWNlZGVudERpZ2VzdChwcmVjLmlkKTtcbiAgICAgICAgdGhpcy5iZWdpblBvaW50ZXJEcmFnKGUsICdwcmVjZWRlbnQnLCBwcmVjLmlkLCBgJHtwcmVjLm5hbWV9ICgke3ByZWMueWVhcn0pYCwgYm9vayk7XG4gICAgICB9KTtcbiAgICAgIGJvb2suYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMudG9nZ2xlUHJlY2VkZW50TGluayhwcmVjLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMucHJlY2VkZW50TGlzdEVsLmFwcGVuZENoaWxkKGJvb2spO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1ByZWNlZGVudERpZ2VzdChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcHJlYyA9IGdldFByZWNlZGVudEJ5SWQoaWQpO1xuICAgIGlmICghcHJlYykgcmV0dXJuO1xuICAgIHRoaXMuZGlnZXN0U3RhdHVzRWwudGV4dENvbnRlbnQgPSBgJHtwcmVjLm5hbWV9ICgke3ByZWMueWVhcn0pIFx1MjAxNCAke3ByZWMuc3RhdHVzTm90ZX1gO1xuICAgIHRoaXMuZGlnZXN0VGV4dEVsLnRleHRDb250ZW50ID0gcHJlYy5ob2xkaW5nO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbnZhcy5yZXNpemUoKTtcbiAgICAgIHRoaXMuc3luY0NhbnZhc0xpbmtzKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2RlIHNlbGVjdGlvbiBvbiBUaXRsZVxuICAgIHRoaXMubW9kZVN0YW5kYXJkQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RNb2RlKCdzdGFuZGFyZCcpKTtcbiAgICB0aGlzLm1vZGVSdXNoQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RNb2RlKCdydXNoJykpO1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSh0aGlzLm1vZGUpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCBhY3Rpb25zXG4gICAgdGhpcy5idG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGFwZXIoKTtcbiAgICAgIHRoaXMuaGludFZpc2libGUgPSAhdGhpcy5oaW50VmlzaWJsZTtcbiAgICAgIHRoaXMuaGludElubGluZUVsLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB0aGlzLmhpbnRWaXNpYmxlKTtcbiAgICAgIHRoaXMuc3luY0NhbnZhc0xpbmtzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zYXZlRGF0YS5tdXRlZCA9IG11dGVkO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTWVudS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB0aGlzLmFwcFNoZWxsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYW52YXMuc2V0Q29ubmVjdGlvbnMoW10pO1xuICAgIH0pO1xuXG4gICAgLy8gT3BpbmlvbiBEcmFmdCBpbnRlcmFjdGlvbnNcbiAgICB0aGlzLnNsb3RDbGF1c2VFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWZ0LmNsYXVzZUlkICYmICF0aGlzLmxhc3RSZXN1bHQ/LnBhc3NlZCkge1xuICAgICAgICB0aGlzLmRyYWZ0LmNsYXVzZUlkID0gbnVsbDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VW5saW5rKCk7XG4gICAgICAgIHRoaXMuY2xlYXJSZW1hbmRCYW5uZXIoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJEcmFmdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdHJpa2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyKCk7XG4gICAgICB0aGlzLmRyYWZ0LnZlcmRpY3QgPSAnc3RyaWtlX2Rvd24nO1xuICAgICAgdGhpcy5jbGVhclJlbWFuZEJhbm5lcigpO1xuICAgICAgdGhpcy5yZW5kZXJEcmFmdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5VcGhvbGQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyKCk7XG4gICAgICB0aGlzLmRyYWZ0LnZlcmRpY3QgPSAndXBob2xkJztcbiAgICAgIHRoaXMuY2xlYXJSZW1hbmRCYW5uZXIoKTtcbiAgICAgIHRoaXMucmVuZGVyRHJhZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2xlYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubGluaygpO1xuICAgICAgdGhpcy5kcmFmdCA9IHtcbiAgICAgICAgY2xhdXNlSWQ6IG51bGwsXG4gICAgICAgIHByZWNlZGVudElkczogW10sXG4gICAgICAgIHZlcmRpY3Q6IG51bGwsXG4gICAgICAgIHJhdGlvbmFsZUlkOiBudWxsLFxuICAgICAgfTtcbiAgICAgIHRoaXMuY2xlYXJSZW1hbmRCYW5uZXIoKTtcbiAgICAgIHRoaXMucmVuZGVyRHJhZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VibWl0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdWJtaXRPcGluaW9uKCkpO1xuXG4gICAgdGhpcy5idG5GZWVkYmFja05leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHtcbiAgICAgICAgdGhpcy5hZHZhbmNlQ2FzZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbGVhclJlbWFuZEJhbm5lcigpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU3VtbWFyeSBhY3Rpb25zXG4gICAgdGhpcy5idG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSh0aGlzLm1vZGUpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU3dpdGNoTW9kZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG5leHRNb2RlOiBHYW1lTW9kZSA9IHRoaXMubW9kZSA9PT0gJ3N0YW5kYXJkJyA/ICdydXNoJyA6ICdzdGFuZGFyZCc7XG4gICAgICB0aGlzLnNlbGVjdE1vZGUobmV4dE1vZGUpO1xuICAgICAgdGhpcy5zdGFydEdhbWUobmV4dE1vZGUpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIFBvaW50ZXIgRHJhZ2dpbmdcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMub25Qb2ludGVyVXAoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gdGhpcy5jYW5jZWxEcmFnKCkpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUodGhpcy5tb2RlKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VDYXNlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuYnRuU3VibWl0LmRpc2FibGVkKSB7XG4gICAgICAgICAgdGhpcy5zdWJtaXRPcGluaW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmVnaW5Qb2ludGVyRHJhZyhcbiAgICBlOiBQb2ludGVyRXZlbnQsXG4gICAga2luZDogJ2NsYXVzZScgfCAncHJlY2VkZW50JyxcbiAgICBpZDogc3RyaW5nLFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgc291cmNlRWw6IEhUTUxFbGVtZW50XG4gICk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmFjdGl2ZURyYWcgPSB7XG4gICAgICBraW5kLFxuICAgICAgaWQsXG4gICAgICBsYWJlbCxcbiAgICAgIHNvdXJjZUVsLFxuICAgICAgc3RhcnRYOiBlLmNsaWVudFgsXG4gICAgICBzdGFydFk6IGUuY2xpZW50WSxcbiAgICAgIGN1cnJlbnRYOiBlLmNsaWVudFgsXG4gICAgICBjdXJyZW50WTogZS5jbGllbnRZLFxuICAgICAgbW92ZWQ6IGZhbHNlLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZURyYWcpIHJldHVybjtcbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMuYWN0aXZlRHJhZy5zdGFydFg7XG4gICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSB0aGlzLmFjdGl2ZURyYWcuc3RhcnRZO1xuICAgIGlmICghdGhpcy5hY3RpdmVEcmFnLm1vdmVkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDgpIHtcbiAgICAgIHRoaXMuYWN0aXZlRHJhZy5tb3ZlZCA9IHRydWU7XG4gICAgICB0aGlzLmRyYWdHaG9zdC50ZXh0Q29udGVudCA9IHRoaXMuYWN0aXZlRHJhZy5sYWJlbDtcbiAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYWN0aXZlRHJhZy5tb3ZlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5hY3RpdmVEcmFnLmN1cnJlbnRYID0gZS5jbGllbnRYO1xuICAgIHRoaXMuYWN0aXZlRHJhZy5jdXJyZW50WSA9IGUuY2xpZW50WTtcbiAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5sZWZ0ID0gYCR7ZS5jbGllbnRYfXB4YDtcbiAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFl9cHhgO1xuXG4gICAgY29uc3QgcmVjdCA9IHRoaXMuYWN0aXZlRHJhZy5zb3VyY2VFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBmcm9tWCA9IHRoaXMuYWN0aXZlRHJhZy5raW5kID09PSAnY2xhdXNlJyA/IHJlY3QucmlnaHQgOiByZWN0LmxlZnQ7XG4gICAgY29uc3QgZnJvbVkgPSByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41O1xuICAgIHRoaXMuY2FudmFzLnNldERyYWdUZXRoZXIoe1xuICAgICAgZnJvbVgsXG4gICAgICBmcm9tWSxcbiAgICAgIHRvWDogZS5jbGllbnRYLFxuICAgICAgdG9ZOiBlLmNsaWVudFksXG4gICAgICBraW5kOiB0aGlzLmFjdGl2ZURyYWcua2luZCxcbiAgICB9KTtcblxuICAgIHRoaXMuaGlnaGxpZ2h0RHJvcFRhcmdldChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gIH1cblxuICBwcml2YXRlIGhpZ2hsaWdodERyb3BUYXJnZXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZHJvcC1zbG90Jyk7XG4gICAgc2xvdHMuZm9yRWFjaCgocykgPT4gcy5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKSk7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZURyYWcpIHJldHVybjtcblxuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZmluZERyb3BTbG90QXQoeCwgeSwgdGhpcy5hY3RpdmVEcmFnLmtpbmQpO1xuICAgIGlmICh0YXJnZXQpIHtcbiAgICAgIHRhcmdldC5jbGFzc0xpc3QuYWRkKCdkcmFnLW92ZXInKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmREcm9wU2xvdEF0KFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAga2luZDogJ2NsYXVzZScgfCAncHJlY2VkZW50J1xuICApOiBIVE1MRWxlbWVudCB8IG51bGwge1xuICAgIGNvbnN0IHNlbGVjdG9yID1cbiAgICAgIGtpbmQgPT09ICdjbGF1c2UnID8gJ1tkYXRhLXNsb3Q9XCJjbGF1c2VcIl0nIDogJ1tkYXRhLXNsb3Q9XCJwcmVjZWRlbnRcIl0nO1xuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PihzZWxlY3Rvcik7XG4gICAgZm9yIChjb25zdCBlbCBvZiBjYW5kaWRhdGVzKSB7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoeCA+PSByLmxlZnQgLSAxOCAmJiB4IDw9IHIucmlnaHQgKyAxOCAmJiB5ID49IHIudG9wIC0gMTQgJiYgeSA8PSByLmJvdHRvbSArIDE0KSB7XG4gICAgICAgIHJldHVybiBlbDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVEcmFnKSByZXR1cm47XG4gICAgY29uc3QgZHJhZyA9IHRoaXMuYWN0aXZlRHJhZztcbiAgICB0aGlzLmNhbmNlbERyYWcoKTtcblxuICAgIGlmICghZHJhZy5tb3ZlZCkge1xuICAgICAgLy8gQ2xpY2stdG8tbGluayBmYWxsYmFjayFcbiAgICAgIGlmIChkcmFnLmtpbmQgPT09ICdjbGF1c2UnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlQ2xhdXNlTGluayhkcmFnLmlkKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudG9nZ2xlUHJlY2VkZW50TGluayhkcmFnLmlkKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBkcm9wIG9uIHNsb3Qgb3IgYW55d2hlcmUgb3ZlciB0aGUgb3BpbmlvbiBkcmFmdCBjYXJkXG4gICAgY29uc3Qgb3BpbmlvblJlY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Bpbmlvbi1jYXJkJykhLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRyb3BwZWRPbk9waW5pb24gPVxuICAgICAgZS5jbGllbnRYID49IG9waW5pb25SZWN0LmxlZnQgLSAxNiAmJlxuICAgICAgZS5jbGllbnRYIDw9IG9waW5pb25SZWN0LnJpZ2h0ICsgMTYgJiZcbiAgICAgIGUuY2xpZW50WSA+PSBvcGluaW9uUmVjdC50b3AgLSAxNiAmJlxuICAgICAgZS5jbGllbnRZIDw9IG9waW5pb25SZWN0LmJvdHRvbSArIDE2O1xuXG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuZmluZERyb3BTbG90QXQoZS5jbGllbnRYLCBlLmNsaWVudFksIGRyYWcua2luZCk7XG4gICAgaWYgKHNsb3QgfHwgZHJvcHBlZE9uT3Bpbmlvbikge1xuICAgICAgaWYgKGRyYWcua2luZCA9PT0gJ2NsYXVzZScpIHtcbiAgICAgICAgdGhpcy5saW5rQ2xhdXNlKGRyYWcuaWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgc2xvdElkeCA9IHNsb3Q/LmRhdGFzZXQuaW5kZXggPyBOdW1iZXIoc2xvdC5kYXRhc2V0LmluZGV4KSA6IHVuZGVmaW5lZDtcbiAgICAgICAgdGhpcy5saW5rUHJlY2VkZW50KGRyYWcuaWQsIHNsb3RJZHgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2FuY2VsRHJhZygpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZURyYWcgPSBudWxsO1xuICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5jYW52YXMuc2V0RHJhZ1RldGhlcihudWxsKTtcbiAgICBkb2N1bWVudFxuICAgICAgLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZHJvcC1zbG90LmRyYWctb3ZlcicpXG4gICAgICAuZm9yRWFjaCgocykgPT4gcy5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKSk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRDYXNlKCk6IERvY2tldENhc2Uge1xuICAgIHJldHVybiBET0NLRVRfQ0FTRVNbTWF0aC5taW4odGhpcy5jYXNlSW5kZXgsIERPQ0tFVF9DQVNFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGdldFJlcXVpcmVkUHJlY2VkZW50Q291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5nZXRDdXJyZW50Q2FzZSgpLmV4cGVjdGVkUHJlY2VkZW50SWRzLmxlbmd0aDtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlQ2xhdXNlTGluayhjbGF1c2VJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGFzdFJlc3VsdD8ucGFzc2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZHJhZnQuY2xhdXNlSWQgPT09IGNsYXVzZUlkKSB7XG4gICAgICB0aGlzLmRyYWZ0LmNsYXVzZUlkID0gbnVsbDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubGluaygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxpbmtDbGF1c2UoY2xhdXNlSWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNsZWFyUmVtYW5kQmFubmVyKCk7XG4gICAgdGhpcy5yZW5kZXJEcmFmdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsaW5rQ2xhdXNlKGNsYXVzZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICB0aGlzLmRyYWZ0LmNsYXVzZUlkID0gY2xhdXNlSWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5TGluaygpO1xuICAgIGNvbnN0IHIgPSB0aGlzLnNsb3RDbGF1c2VFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLmNhbnZhcy50cmlnZ2VyTGlua1NwYXJrbGUoci5sZWZ0ICsgci53aWR0aCAqIDAuNSwgci50b3AgKyByLmhlaWdodCAqIDAuNSk7XG4gICAgdGhpcy5jbGVhclJlbWFuZEJhbm5lcigpO1xuICAgIHRoaXMucmVuZGVyRHJhZnQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlUHJlY2VkZW50TGluayhwcmVjZWRlbnRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGFzdFJlc3VsdD8ucGFzc2VkKSByZXR1cm47XG4gICAgY29uc3QgZXhpc3RpbmdJZHggPSB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5pbmRleE9mKHByZWNlZGVudElkKTtcbiAgICBpZiAoZXhpc3RpbmdJZHggPj0gMCkge1xuICAgICAgdGhpcy5kcmFmdC5wcmVjZWRlbnRJZHMuc3BsaWNlKGV4aXN0aW5nSWR4LCAxKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubGluaygpO1xuICAgICAgdGhpcy5jbGVhclJlbWFuZEJhbm5lcigpO1xuICAgICAgdGhpcy5yZW5kZXJEcmFmdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmxpbmtQcmVjZWRlbnQocHJlY2VkZW50SWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsaW5rUHJlY2VkZW50KHByZWNlZGVudElkOiBzdHJpbmcsIHRhcmdldFNsb3RJbmRleD86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmxhc3RSZXN1bHQ/LnBhc3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG1heFNsb3RzID0gdGhpcy5nZXRSZXF1aXJlZFByZWNlZGVudENvdW50KCk7XG4gICAgY29uc3QgZXhpc3RpbmdJZHggPSB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5pbmRleE9mKHByZWNlZGVudElkKTtcbiAgICBpZiAoZXhpc3RpbmdJZHggPj0gMCkgcmV0dXJuO1xuXG4gICAgaWYgKFxuICAgICAgdHlwZW9mIHRhcmdldFNsb3RJbmRleCA9PT0gJ251bWJlcicgJiZcbiAgICAgIHRhcmdldFNsb3RJbmRleCA+PSAwICYmXG4gICAgICB0YXJnZXRTbG90SW5kZXggPCBtYXhTbG90c1xuICAgICkge1xuICAgICAgdGhpcy5kcmFmdC5wcmVjZWRlbnRJZHNbdGFyZ2V0U2xvdEluZGV4XSA9IHByZWNlZGVudElkO1xuICAgICAgLy8gQ29tcGFjdCBhbnkgc3BhcnNlIGhvbGVzIGlmIHVzZXIgZHJvcHBlZCBpbnRvIHNsb3QgMSBiZWZvcmUgc2xvdCAwXG4gICAgICB0aGlzLmRyYWZ0LnByZWNlZGVudElkcyA9IHRoaXMuZHJhZnQucHJlY2VkZW50SWRzLmZpbHRlcihCb29sZWFuKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZHJhZnQucHJlY2VkZW50SWRzLmxlbmd0aCA8IG1heFNsb3RzKSB7XG4gICAgICB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5wdXNoKHByZWNlZGVudElkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUmVwbGFjZSBsYXN0IHNsb3Qgc28gY2xpY2tpbmcgYSBuZXcgYm9vayBmZWVscyByZXNwb25zaXZlXG4gICAgICB0aGlzLmRyYWZ0LnByZWNlZGVudElkc1ttYXhTbG90cyAtIDFdID0gcHJlY2VkZW50SWQ7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5TGluaygpO1xuICAgIGNvbnN0IHNsb3RFbHMgPSB0aGlzLnByZWNlZGVudFNsb3RzRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5kcm9wLXNsb3QnKTtcbiAgICBjb25zdCBsYXN0U2xvdCA9IHNsb3RFbHNbTWF0aC5taW4odGhpcy5kcmFmdC5wcmVjZWRlbnRJZHMubGVuZ3RoIC0gMSwgc2xvdEVscy5sZW5ndGggLSAxKV07XG4gICAgaWYgKGxhc3RTbG90KSB7XG4gICAgICBjb25zdCByID0gbGFzdFNsb3QuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLmNhbnZhcy50cmlnZ2VyTGlua1NwYXJrbGUoci5sZWZ0ICsgci53aWR0aCAqIDAuNSwgci50b3AgKyByLmhlaWdodCAqIDAuNSk7XG4gICAgfVxuICAgIHRoaXMuY2xlYXJSZW1hbmRCYW5uZXIoKTtcbiAgICB0aGlzLnJlbmRlckRyYWZ0KCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0TW9kZShtb2RlOiBHYW1lTW9kZSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5tb2RlU3RhbmRhcmRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbW9kZSA9PT0gJ3N0YW5kYXJkJyk7XG4gICAgdGhpcy5tb2RlUnVzaEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAncnVzaCcpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZShtb2RlPzogR2FtZU1vZGUpOiB2b2lkIHtcbiAgICBpZiAobW9kZSkgdGhpcy5zZWxlY3RNb2RlKG1vZGUpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jYXNlSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzT25DdXJyZW50ID0gMDtcbiAgICB0aGlzLnRvdGFsU3VibWlzc2lvbnMgPSAwO1xuICAgIHRoaXMuZmlyc3RUcnlQYXNzZXMgPSAwO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IFJVU0hfRFVSQVRJT05fU0VDT05EUztcbiAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gLTE7XG4gICAgdGhpcy5jYXNlUmVjb3JkcyA9IFtdO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmFwcFNoZWxsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5odWRNb2RlUGlsbC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLm1vZGUgPT09ICdydXNoJyA/ICdET0NLRVQgUlVTSCcgOiAnU1RBTkRBUkQgUkVWSUVXJztcbiAgICB0aGlzLmh1ZE1vZGVQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3J1c2gnLCB0aGlzLm1vZGUgPT09ICdydXNoJyk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlcigpO1xuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5hdHRlbXB0c09uQ3VycmVudCA9IDA7XG4gICAgdGhpcy5sYXN0UmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLmhpbnRWaXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5kcmFmdCA9IHtcbiAgICAgIGNsYXVzZUlkOiBudWxsLFxuICAgICAgcHJlY2VkZW50SWRzOiBbXSxcbiAgICAgIHZlcmRpY3Q6IG51bGwsXG4gICAgICByYXRpb25hbGVJZDogbnVsbCxcbiAgICB9O1xuXG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBhbHRlcm5hdGluZyBvcmRlciBmb3IgTWFqb3JpdHkgdnMuIERpc3NlbnRpbmcgc28gcGxheWVycyByZWFkIGNhcmVmdWxseVxuICAgIHRoaXMuY3VycmVudFJhdGlvbmFsZU9yZGVyID1cbiAgICAgIGluZGV4ICUgMiA9PT0gMSA/IFtjLnJhdGlvbmFsZXNbMV0sIGMucmF0aW9uYWxlc1swXV0gOiBbYy5yYXRpb25hbGVzWzBdLCBjLnJhdGlvbmFsZXNbMV1dO1xuXG4gICAgdGhpcy5kb2NrZXROdW1iZXJFbC50ZXh0Q29udGVudCA9IGMuZG9ja2V0TnVtYmVyO1xuICAgIHRoaXMuc3RhdHV0ZU5hbWVFbC50ZXh0Q29udGVudCA9IGMuc3RhdHV0ZU5hbWU7XG4gICAgdGhpcy5jYXNlVGl0bGVFbC50ZXh0Q29udGVudCA9IGMudGl0bGU7XG4gICAgdGhpcy5zdGF0dXRlU3VtbWFyeUVsLnRleHRDb250ZW50ID0gYy5zdW1tYXJ5O1xuICAgIHRoaXMubG93ZXJSdWxpbmdFbC50ZXh0Q29udGVudCA9IGBMb3dlciBDb3VydDogJHtjLmxvd2VyQ291cnRSdWxpbmd9YDtcbiAgICB0aGlzLmhpbnRJbmxpbmVFbC50ZXh0Q29udGVudCA9IGBCZW5jaCBIaW50OiAke2MuaGludH1gO1xuICAgIHRoaXMuaGludElubGluZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcblxuICAgIGNvbnN0IHByZWNDb3VudCA9IGMuZXhwZWN0ZWRQcmVjZWRlbnRJZHMubGVuZ3RoO1xuICAgIHRoaXMucmVxdWlyZWRDb3VudExhYmVsLnRleHRDb250ZW50ID0gYDEgQ2xhdXNlIFx1MjAyMiAke3ByZWNDb3VudH0gUHJlY2VkZW50JHtcbiAgICAgIHByZWNDb3VudCA+IDEgPyAncycgOiAnJ1xuICAgIH1gO1xuXG4gICAgdGhpcy5zdGFtcFNlYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJywgJ3ZlcmlmaWVkJyk7XG4gICAgdGhpcy5mZWVkYmFja0JhckVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnLCAncGFzcycsICdmYWlsJyk7XG5cbiAgICB0aGlzLnJlbmRlckRyYWZ0KCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJSZW1hbmRCYW5uZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGFzdFJlc3VsdCAmJiAhdGhpcy5sYXN0UmVzdWx0LnBhc3NlZCkge1xuICAgICAgdGhpcy5sYXN0UmVzdWx0ID0gbnVsbDtcbiAgICAgIHRoaXMuc3RhbXBTZWFsRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScsICd2ZXJpZmllZCcpO1xuICAgICAgdGhpcy5mZWVkYmFja0JhckVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnLCAncGFzcycsICdmYWlsJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcmFmdCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IG1heFNsb3RzID0gYy5leHBlY3RlZFByZWNlZGVudElkcy5sZW5ndGg7XG5cbiAgICAvLyAxLiBDbGF1c2UgU2xvdFxuICAgIGNvbnN0IGNsYXVzZSA9IGdldENsYXVzZUJ5SWQodGhpcy5kcmFmdC5jbGF1c2VJZCk7XG4gICAgaWYgKGNsYXVzZSkge1xuICAgICAgdGhpcy5zbG90Q2xhdXNlRWwuY2xhc3NMaXN0LmFkZCgnZmlsbGVkJyk7XG4gICAgICB0aGlzLnNsb3RDbGF1c2VFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwic2xvdC12YWx1ZVwiPiR7Y2xhdXNlLnNob3J0VGl0bGV9PC9zcGFuPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwic2xvdC1yZW1vdmVcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIlJlbW92ZSBjbGF1c2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2xvdENsYXVzZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2ZpbGxlZCcpO1xuICAgICAgdGhpcy5zbG90Q2xhdXNlRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic2xvdC1wbGFjZWhvbGRlclwiPkRyb3Agb3IgY2xpY2sgYSBDbGF1c2U8L3NwYW4+YDtcbiAgICB9XG5cbiAgICAvLyAyLiBQcmVjZWRlbnQgU2xvdHNcbiAgICB0aGlzLnByZWNlZGVudFNsb3RzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtYXhTbG90czsgaSsrKSB7XG4gICAgICBjb25zdCBzbG90ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBzbG90LmNsYXNzTmFtZSA9ICdkcm9wLXNsb3QnO1xuICAgICAgc2xvdC5kYXRhc2V0LnNsb3QgPSAncHJlY2VkZW50JztcbiAgICAgIHNsb3QuZGF0YXNldC5pbmRleCA9IFN0cmluZyhpKTtcbiAgICAgIHNsb3QudGFiSW5kZXggPSAwO1xuXG4gICAgICBjb25zdCBwcmVjSWQgPSB0aGlzLmRyYWZ0LnByZWNlZGVudElkc1tpXSA/PyBudWxsO1xuICAgICAgY29uc3QgcHJlYyA9IGdldFByZWNlZGVudEJ5SWQocHJlY0lkKTtcbiAgICAgIGlmIChwcmVjKSB7XG4gICAgICAgIHNsb3QuY2xhc3NMaXN0LmFkZCgnZmlsbGVkJyk7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2xvdC12YWx1ZVwiPiR7cHJlYy5uYW1lfSAoJHtwcmVjLnllYXJ9KTwvc3Bhbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwic2xvdC1yZW1vdmVcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIlJlbW92ZSBwcmVjZWRlbnRcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgICAgc2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICAgICAgICB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5VW5saW5rKCk7XG4gICAgICAgICAgdGhpcy5jbGVhclJlbWFuZEJhbm5lcigpO1xuICAgICAgICAgIHRoaXMucmVuZGVyRHJhZnQoKTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwbGFjZWhvbGRlciA9XG4gICAgICAgICAgaSA9PT0gMFxuICAgICAgICAgICAgPyAnRHJvcCBvciBjbGljayBQcmltYXJ5IFByZWNlZGVudCdcbiAgICAgICAgICAgIDogJ0Ryb3Agb3IgY2xpY2sgU3VwcmVtYWN5IC8gUmV2aWV3IEFuY2hvcic7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic2xvdC1wbGFjZWhvbGRlclwiPiR7cGxhY2Vob2xkZXJ9PC9zcGFuPmA7XG4gICAgICB9XG4gICAgICB0aGlzLnByZWNlZGVudFNsb3RzRWwuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuXG4gICAgLy8gMy4gVmVyZGljdCBidXR0b25zXG4gICAgdGhpcy5idG5TdHJpa2UuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQtc3RyaWtlJywgdGhpcy5kcmFmdC52ZXJkaWN0ID09PSAnc3RyaWtlX2Rvd24nKTtcbiAgICB0aGlzLmJ0blVwaG9sZC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZC11cGhvbGQnLCB0aGlzLmRyYWZ0LnZlcmRpY3QgPT09ICd1cGhvbGQnKTtcblxuICAgIC8vIDQuIFJhdGlvbmFsZSBjYXJkc1xuICAgIHRoaXMucmF0aW9uYWxlR3JpZEVsLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuY3VycmVudFJhdGlvbmFsZU9yZGVyLmZvckVhY2goKG9wdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3JhdGlvbmFsZS1vcHRpb24nO1xuICAgICAgaWYgKHRoaXMuZHJhZnQucmF0aW9uYWxlSWQgPT09IG9wdC5pZCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHRhZyA9IGlkeCA9PT0gMCA/ICdPcGluaW9uIFJhdGlvbmFsZSBBJyA6ICdPcGluaW9uIFJhdGlvbmFsZSBCJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyYXRpb25hbGUtdGFnXCI+JHt0YWd9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyYXRpb25hbGUtdGV4dFwiPiR7b3B0LnRleHR9PC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5sYXN0UmVzdWx0Py5wYXNzZWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlcigpO1xuICAgICAgICB0aGlzLmRyYWZ0LnJhdGlvbmFsZUlkID0gb3B0LmlkO1xuICAgICAgICB0aGlzLmNsZWFyUmVtYW5kQmFubmVyKCk7XG4gICAgICAgIHRoaXMucmVuZGVyRHJhZnQoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yYXRpb25hbGVHcmlkRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIC8vIDUuIEhpZ2hsaWdodCBsaW5rZWQgc291cmNlIGNhcmRzIG9uIGxlZnQvcmlnaHQgcGFuZWxzXG4gICAgdGhpcy5jbGF1c2VMaXN0RWxcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmNsYXVzZS1jYXJkJylcbiAgICAgIC5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdsaW5rZWQnLCBlbC5kYXRhc2V0LmNsYXVzZUlkID09PSB0aGlzLmRyYWZ0LmNsYXVzZUlkKTtcbiAgICAgIH0pO1xuXG4gICAgdGhpcy5wcmVjZWRlbnRMaXN0RWxcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmJvb2stY2FyZCcpXG4gICAgICAuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBlbC5kYXRhc2V0LnByZWNlZGVudElkID8/ICcnO1xuICAgICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdsaW5rZWQnLCB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5pbmNsdWRlcyhpZCkpO1xuICAgICAgfSk7XG5cbiAgICAvLyA2LiBFbmFibGUvZGlzYWJsZSBTdGFtcCAmIFN1Ym1pdCBidXR0b25cbiAgICBjb25zdCByZWFkeSA9XG4gICAgICBCb29sZWFuKHRoaXMuZHJhZnQuY2xhdXNlSWQpICYmXG4gICAgICB0aGlzLmRyYWZ0LnByZWNlZGVudElkcy5sZW5ndGggPT09IG1heFNsb3RzICYmXG4gICAgICBCb29sZWFuKHRoaXMuZHJhZnQudmVyZGljdCkgJiZcbiAgICAgIEJvb2xlYW4odGhpcy5kcmFmdC5yYXRpb25hbGVJZCkgJiZcbiAgICAgICF0aGlzLmxhc3RSZXN1bHQ/LnBhc3NlZDtcbiAgICB0aGlzLmJ0blN1Ym1pdC5kaXNhYmxlZCA9ICFyZWFkeTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnN5bmNDYW52YXNMaW5rcygpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0NhbnZhc0xpbmtzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRDb25uZWN0aW9ucyhbXSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY29ubmVjdGlvbnM6IExpbmtDb25uZWN0aW9uW10gPSBbXTtcblxuICAgIGlmICh0aGlzLmRyYWZ0LmNsYXVzZUlkKSB7XG4gICAgICBjb25zdCBmcm9tRWwgPSB0aGlzLmNsYXVzZUxpc3RFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihcbiAgICAgICAgYFtkYXRhLWNsYXVzZS1pZD1cIiR7dGhpcy5kcmFmdC5jbGF1c2VJZH1cIl1gXG4gICAgICApO1xuICAgICAgaWYgKGZyb21FbCkge1xuICAgICAgICBjb25uZWN0aW9ucy5wdXNoKHtcbiAgICAgICAgICBmcm9tRWwsXG4gICAgICAgICAgdG9FbDogdGhpcy5zbG90Q2xhdXNlRWwsXG4gICAgICAgICAga2luZDogJ2NsYXVzZScsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHByZWNTbG90RWxzID0gdGhpcy5wcmVjZWRlbnRTbG90c0VsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZHJvcC1zbG90Jyk7XG4gICAgdGhpcy5kcmFmdC5wcmVjZWRlbnRJZHMuZm9yRWFjaCgocHJlY0lkLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGZyb21FbCA9IHRoaXMucHJlY2VkZW50TGlzdEVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KFxuICAgICAgICBgW2RhdGEtcHJlY2VkZW50LWlkPVwiJHtwcmVjSWR9XCJdYFxuICAgICAgKTtcbiAgICAgIGNvbnN0IHRvRWwgPSBwcmVjU2xvdEVsc1tpZHhdO1xuICAgICAgaWYgKGZyb21FbCAmJiB0b0VsKSB7XG4gICAgICAgIGNvbm5lY3Rpb25zLnB1c2goe1xuICAgICAgICAgIGZyb21FbCxcbiAgICAgICAgICB0b0VsLFxuICAgICAgICAgIGtpbmQ6ICdwcmVjZWRlbnQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLnNldENvbm5lY3Rpb25zKGNvbm5lY3Rpb25zKTtcbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0T3BpbmlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmJ0blN1Ym1pdC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGN1cnJlbnRDYXNlID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnQgKz0gMTtcbiAgICB0aGlzLnRvdGFsU3VibWlzc2lvbnMgKz0gMTtcblxuICAgIGNvbnN0IHJlc3VsdCA9IHZlcmlmeU9waW5pb25EcmFmdChcbiAgICAgIGN1cnJlbnRDYXNlLFxuICAgICAgdGhpcy5kcmFmdCxcbiAgICAgIHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnQsXG4gICAgICB0aGlzLnN0cmVha1xuICAgICk7XG4gICAgdGhpcy5sYXN0UmVzdWx0ID0gcmVzdWx0O1xuXG4gICAgLy8gVGFjdGlsZSBSdWJiZXIgU3RhbXAgU2xhbSFcbiAgICB0aGlzLmF1ZGlvLnBsYXlTdGFtcCgpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4ocmVzdWx0LnBhc3NlZCA/IDE4IDogWzIwLCA0MCwgMjBdKTtcblxuICAgIGNvbnN0IG9waW5pb25SZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29waW5pb24tY2FyZCcpIS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLmNhbnZhcy50cmlnZ2VyU3RhbXBFZmZlY3QoXG4gICAgICBvcGluaW9uUmVjdC5sZWZ0ICsgb3BpbmlvblJlY3Qud2lkdGggKiAwLjUsXG4gICAgICBvcGluaW9uUmVjdC50b3AgKyBvcGluaW9uUmVjdC5oZWlnaHQgKiAwLjQ2LFxuICAgICAgcmVzdWx0LnBhc3NlZFxuICAgICk7XG5cbiAgICB0aGlzLnN0YW1wU2VhbE1haW5FbC50ZXh0Q29udGVudCA9IHJlc3VsdC5zdGFtcFRleHQ7XG4gICAgdGhpcy5zdGFtcFNlYWxTdWJFbC50ZXh0Q29udGVudCA9IHJlc3VsdC5zdGFtcFN1YnRleHQ7XG4gICAgdGhpcy5zdGFtcFNlYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdm9pZCB0aGlzLnN0YW1wU2VhbEVsLm9mZnNldFdpZHRoOyAvLyByZXN0YXJ0IHNsYW0gYW5pbWF0aW9uXG4gICAgdGhpcy5zdGFtcFNlYWxFbC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5zdGFtcFNlYWxFbC5jbGFzc0xpc3QudG9nZ2xlKCd2ZXJpZmllZCcsIHJlc3VsdC5wYXNzZWQpO1xuXG4gICAgdGhpcy5mZWVkYmFja0hlYWRsaW5lRWwudGV4dENvbnRlbnQgPSByZXN1bHQuaGVhZGxpbmU7XG4gICAgdGhpcy5mZWVkYmFja1RleHRFbC50ZXh0Q29udGVudCA9IHJlc3VsdC5leHBsYW5hdGlvbjtcbiAgICB0aGlzLmZlZWRiYWNrQmFyRWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMuZmVlZGJhY2tCYXJFbC5jbGFzc0xpc3QudG9nZ2xlKCdwYXNzJywgcmVzdWx0LnBhc3NlZCk7XG4gICAgdGhpcy5mZWVkYmFja0JhckVsLmNsYXNzTGlzdC50b2dnbGUoJ2ZhaWwnLCAhcmVzdWx0LnBhc3NlZCk7XG5cbiAgICBpZiAocmVzdWx0LnBhc3NlZCkge1xuICAgICAgdGhpcy5zY29yZSArPSByZXN1bHQucG9pbnRzQXdhcmRlZDtcbiAgICAgIGNvbnN0IHBhc3NlZEZpcnN0VHJ5ID0gdGhpcy5hdHRlbXB0c09uQ3VycmVudCA9PT0gMTtcbiAgICAgIGlmIChwYXNzZWRGaXJzdFRyeSkge1xuICAgICAgICB0aGlzLmZpcnN0VHJ5UGFzc2VzICs9IDE7XG4gICAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdydXNoJykge1xuICAgICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWluKFxuICAgICAgICAgICAgUlVTSF9EVVJBVElPTl9TRUNPTkRTLFxuICAgICAgICAgICAgdGhpcy50aW1lUmVtYWluaW5nICsgUlVTSF9CT05VU19TRUNPTkRTXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmNhc2VSZWNvcmRzLnB1c2goe1xuICAgICAgICBjYXNlSWQ6IGN1cnJlbnRDYXNlLmlkLFxuICAgICAgICB0aXRsZTogY3VycmVudENhc2UudGl0bGUsXG4gICAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzT25DdXJyZW50LFxuICAgICAgICBwYXNzZWRGaXJzdFRyeSxcbiAgICAgICAgcG9pbnRzOiByZXN1bHQucG9pbnRzQXdhcmRlZCxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJ0bkZlZWRiYWNrTmV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMuY2FzZUluZGV4ICsgMSA8IERPQ0tFVF9DQVNFUy5sZW5ndGhcbiAgICAgICAgICA/ICdOZXh0IERvY2tldCBDYXNlIFx1MjE5MidcbiAgICAgICAgICA6ICdWaWV3IENsZXJrIFN1bW1hcnkgXHUyMTkyJztcblxuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlWZXJpZmllZCgpLCAxNDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmJ0bkZlZWRiYWNrTmV4dC50ZXh0Q29udGVudCA9ICdSZXZpc2UgRHJhZnQnO1xuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlSZW1hbmRlZCgpLCAxNDApO1xuICAgIH1cblxuICAgIHRoaXMuYnRuU3VibWl0LmRpc2FibGVkID0gdHJ1ZTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQ2FzZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQYXBlcigpO1xuICAgIGlmICh0aGlzLmNhc2VJbmRleCArIDEgPCBET0NLRVRfQ0FTRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmluaXNoRG9ja2V0KGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaERvY2tldCh0aW1lZE91dDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmNhbnZhcy5zZXRDb25uZWN0aW9ucyhbXSk7XG5cbiAgICAvLyBTcGVlZCBib251cyBpbiBEb2NrZXQgUnVzaCBpZiBjb21wbGV0ZWQgYmVmb3JlIGRlYWRsaW5lXG4gICAgaWYgKCF0aW1lZE91dCAmJiB0aGlzLm1vZGUgPT09ICdydXNoJykge1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDQpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjY3VyYWN5ID0gdGhpcy5jb21wdXRlQWNjdXJhY3koKTtcbiAgICBjb25zdCB2ZXJpZmllZENvdW50ID0gdGhpcy5jYXNlUmVjb3Jkcy5sZW5ndGg7XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAnc3RhbmRhcmQnKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZVN0YW5kYXJkID0gTWF0aC5tYXgoXG4gICAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlU3RhbmRhcmQsXG4gICAgICAgIHRoaXMuc2NvcmVcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlUnVzaCA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlUnVzaCwgdGhpcy5zY29yZSk7XG4gICAgfVxuICAgIHRoaXMuc2F2ZURhdGEuYmVzdEFjY3VyYWN5ID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0QWNjdXJhY3ksIGFjY3VyYWN5KTtcbiAgICBpZiAoIXRpbWVkT3V0KSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmRvY2tldHNDb21wbGV0ZWQgKz0gMTtcbiAgICB9XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuXG4gICAgY29uc3QgcmFuayA9IHRoaXMuY29tcHV0ZVJhbmsodmVyaWZpZWRDb3VudCwgYWNjdXJhY3ksIHRpbWVkT3V0KTtcbiAgICB0aGlzLnN1bW1hcnlLaWNrZXJFbC50ZXh0Q29udGVudCA9IHRpbWVkT3V0XG4gICAgICA/ICdGaWxpbmcgRGVhZGxpbmUgRXhwaXJlZCdcbiAgICAgIDogYERvY2tldCBBZGpvdXJuZWQgXHUyMDIyICR7cmFua31gO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlRWwudGV4dENvbnRlbnQgPSB0aW1lZE91dFxuICAgICAgPyAnRGFpbHkgRmlsaW5nIERlYWRsaW5lIFJlYWNoZWQnXG4gICAgICA6ICdDbGVyayBQZXJmb3JtYW5jZSBTdW1tYXJ5JztcbiAgICB0aGlzLnN1bW1hcnlTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gdGltZWRPdXRcbiAgICAgID8gYFRoZSBjaGFtYmVycyBjbG9jayBjbG9zZWQgd2l0aCAke3ZlcmlmaWVkQ291bnR9IG9mICR7RE9DS0VUX0NBU0VTLmxlbmd0aH0gb3BpbmlvbnMgdmVyaWZpZWQuIFJldmlldyB5b3VyIHByZWNlZGVudCBjaGFpbnMgYW5kIHRyeSBhZ2FpbiFgXG4gICAgICA6IGBZb3UgdmVyaWZpZWQgYWxsICR7dmVyaWZpZWRDb3VudH0gYXBwZWxsYXRlIG9waW5pb25zIHVuZGVyICR7XG4gICAgICAgICAgdGhpcy5tb2RlID09PSAncnVzaCcgPyAnRG9ja2V0IFJ1c2gnIDogJ1N0YW5kYXJkIFJldmlldydcbiAgICAgICAgfSBhbmQgZWFybmVkIHRoZSBkaXN0aW5jdGlvbiBvZiAke3Jhbmt9LmA7XG5cbiAgICB0aGlzLnN1bVNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5zdW1BY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3l9JWA7XG4gICAgdGhpcy5zdW1WZXJpZmllZEVsLnRleHRDb250ZW50ID0gYCR7dmVyaWZpZWRDb3VudH0vJHtET0NLRVRfQ0FTRVMubGVuZ3RofWA7XG5cbiAgICB0aGlzLnN1bW1hcnlMaXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjIG9mIERPQ0tFVF9DQVNFUykge1xuICAgICAgY29uc3QgcmVjID0gdGhpcy5jYXNlUmVjb3Jkcy5maW5kKChyKSA9PiByLmNhc2VJZCA9PT0gYy5pZCk7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAnc3VtbWFyeS1yb3cnO1xuICAgICAgY29uc3Qgc3RhdHVzID0gcmVjXG4gICAgICAgID8gcmVjLnBhc3NlZEZpcnN0VHJ5XG4gICAgICAgICAgPyBgXHUyNzEzIFZlcmlmaWVkICgxc3QgdHJ5IFx1MjAyMiArJHtyZWMucG9pbnRzfSlgXG4gICAgICAgICAgOiBgXHUyNzEzIFZlcmlmaWVkICgke3JlYy5hdHRlbXB0c30gdHJpZXMgXHUyMDIyICske3JlYy5wb2ludHN9KWBcbiAgICAgICAgOiAnXHUyMDE0IFBlbmRpbmcnO1xuICAgICAgcm93LmlubmVySFRNTCA9IGA8c3Bhbj48c3Ryb25nPiR7Yy5kb2NrZXROdW1iZXJ9PC9zdHJvbmc+ICR7Yy50aXRsZX08L3NwYW4+PHNwYW4+JHtzdGF0dXN9PC9zcGFuPmA7XG4gICAgICB0aGlzLnN1bW1hcnlMaXN0RWwuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG5cbiAgICB0aGlzLmJ0blN3aXRjaE1vZGUudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5tb2RlID09PSAnc3RhbmRhcmQnID8gJ1RyeSBEb2NrZXQgUnVzaCAoMzowMCknIDogJ1N3aXRjaCB0byBTdGFuZGFyZCBSZXZpZXcnO1xuXG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUFjY3VyYWN5KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMudG90YWxTdWJtaXNzaW9ucyA9PT0gMCkgcmV0dXJuIDEwMDtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgodGhpcy5jYXNlUmVjb3Jkcy5sZW5ndGggLyB0aGlzLnRvdGFsU3VibWlzc2lvbnMpICogMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVJhbmsodmVyaWZpZWQ6IG51bWJlciwgYWNjdXJhY3k6IG51bWJlciwgdGltZWRPdXQ6IGJvb2xlYW4pOiBzdHJpbmcge1xuICAgIGlmICh0aW1lZE91dCB8fCB2ZXJpZmllZCA8IERPQ0tFVF9DQVNFUy5sZW5ndGgpIHJldHVybiAnSnVuaW9yIEFwcGVsbGF0ZSBDbGVyayc7XG4gICAgaWYgKGFjY3VyYWN5ID49IDk1KSByZXR1cm4gJ0NoaWVmIEFwcGVsbGF0ZSBDbGVyayc7XG4gICAgaWYgKGFjY3VyYWN5ID49IDc1KSByZXR1cm4gJ1NlbmlvciBKdWRpY2lhbCBDbGVyayc7XG4gICAgcmV0dXJuICdBc3NvY2lhdGUgTGF3IENsZXJrJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkQ2FzZS50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHRoaXMuY2FzZUluZGV4ICsgMSwgRE9DS0VUX0NBU0VTLmxlbmd0aCl9LyR7XG4gICAgICBET0NLRVRfQ0FTRVMubGVuZ3RoXG4gICAgfWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmh1ZEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7dGhpcy5jb21wdXRlQWNjdXJhY3koKX0lYDtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdydXNoJykge1xuICAgICAgY29uc3Qgc2VjcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpKTtcbiAgICAgIGNvbnN0IG0gPSBNYXRoLmZsb29yKHNlY3MgLyA2MCk7XG4gICAgICBjb25zdCBzID0gc2VjcyAlIDYwO1xuICAgICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGAke1N0cmluZyhtKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhzKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgICB0aGlzLmh1ZFRpbWVyQ2hpcC5jbGFzc0xpc3QudG9nZ2xlKCd0aW1lci11cmdlbnQnLCBzZWNzIDw9IDIwICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gJ1VOVElNRUQnO1xuICAgICAgdGhpcy5odWRUaW1lckNoaXAuY2xhc3NMaXN0LnJlbW92ZSgndGltZXItdXJnZW50Jyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYW52YXMuc3RlcChkdCk7XG5cbiAgICBpZiAoXG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICAhdGhpcy5wYXVzZWQgJiZcbiAgICAgIHRoaXMubW9kZSA9PT0gJ3J1c2gnICYmXG4gICAgICAhdGhpcy5sYXN0UmVzdWx0Py5wYXNzZWRcbiAgICApIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGNvbnN0IHNlY0ludCA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgICAgaWYgKHNlY0ludCAhPT0gdGhpcy5sYXN0VGlja1NlY29uZCkge1xuICAgICAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gc2VjSW50O1xuICAgICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgICBpZiAoc2VjSW50ID4gMCAmJiBzZWNJbnQgPD0gMTUpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlSZW1hbmRlZCgpO1xuICAgICAgICB0aGlzLmZpbmlzaERvY2tldCh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RGcmFtZVRpbWUpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IG5vdztcblxuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMuY2FudmFzLnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBzZWxmLnNjcmVlbixcbiAgICAgICAgICBtb2RlOiBzZWxmLm1vZGUsXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IHNlbGYubGl2ZXMsXG4gICAgICAgICAgY2FzZUluZGV4OiBzZWxmLmNhc2VJbmRleCxcbiAgICAgICAgICB0b3RhbENhc2VzOiBET0NLRVRfQ0FTRVMubGVuZ3RoLFxuICAgICAgICAgIGFjY3VyYWN5OiBzZWxmLmNvbXB1dGVBY2N1cmFjeSgpLFxuICAgICAgICAgIHRpbWVSZW1haW5pbmc6IE1hdGgucm91bmQoc2VsZi50aW1lUmVtYWluaW5nICogMTApIC8gMTAsXG4gICAgICAgICAgZHJhZnQ6IHtcbiAgICAgICAgICAgIGNsYXVzZUlkOiBzZWxmLmRyYWZ0LmNsYXVzZUlkLFxuICAgICAgICAgICAgcHJlY2VkZW50SWRzOiBbLi4uc2VsZi5kcmFmdC5wcmVjZWRlbnRJZHNdLFxuICAgICAgICAgICAgdmVyZGljdDogc2VsZi5kcmFmdC52ZXJkaWN0LFxuICAgICAgICAgICAgcmF0aW9uYWxlSWQ6IHNlbGYuZHJhZnQucmF0aW9uYWxlSWQsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBsYXN0UmVzdWx0OiBzZWxmLmxhc3RSZXN1bHQsXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICByYW5rOiBzZWxmLmNvbXB1dGVSYW5rKFxuICAgICAgICAgICAgICBzZWxmLmNhc2VSZWNvcmRzLmxlbmd0aCxcbiAgICAgICAgICAgICAgc2VsZi5jb21wdXRlQWNjdXJhY3koKSxcbiAgICAgICAgICAgICAgc2VsZi5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgc2VsZi5jYXNlUmVjb3Jkcy5sZW5ndGggPCBET0NLRVRfQ0FTRVMubGVuZ3RoXG4gICAgICAgICAgICApLFxuICAgICAgICAgICAgdmVyaWZpZWRDb3VudDogc2VsZi5jYXNlUmVjb3Jkcy5sZW5ndGgsXG4gICAgICAgICAgICBzdHJlYWs6IHNlbGYuc3RyZWFrLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5jYW52YXMucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2VsZWN0TW9kZShtb2RlOiBHYW1lTW9kZSkge1xuICAgICAgICBzZWxmLnNlbGVjdE1vZGUobW9kZSk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKG1vZGU/OiBHYW1lTW9kZSkge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZShtb2RlKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayBpZiBmb250cyBBUEkgdW5hdmFpbGFibGVcbiAgfVxuICBuZXcgTWFyYmxlRG9ja2V0R2FtZSgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3QoKSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xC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

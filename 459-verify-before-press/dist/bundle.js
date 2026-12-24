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
  var SFX_TRACKS = {
    bgm: "assets/audio/newsroom_bgm.mp3",
    click: "assets/audio/click_tab.wav",
    redline: "assets/audio/redline_scan.wav",
    verified: "assets/audio/stamp_verified.wav",
    wrong: "assets/audio/stamp_wrong.wav",
    lockdown: "assets/audio/lockdown_alarm.wav",
    incoming: "assets/audio/case_incoming.wav",
    complete: "assets/audio/shift_complete.wav"
  };
  var NewsroomAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "vbp_audio_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(SFX_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
      return muted;
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.65, jitter: 0.04 });
    }
    playRedline() {
      this.manager.playSfx("redline", { volume: 0.7 });
    }
    playStampVerified() {
      this.manager.playSfx("verified", { volume: 0.85 });
    }
    playStampWrong() {
      this.manager.playSfx("wrong", { volume: 0.85 });
    }
    playLockdown() {
      this.manager.playSfx("lockdown", { volume: 0.75 });
    }
    playCaseIncoming() {
      this.manager.playSfx("incoming", { volume: 0.65 });
    }
    playShiftComplete() {
      this.manager.playSfx("complete", { volume: 0.8 });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data/cases.ts
  var FACT_CHECK_CASES = [
    {
      id: "case-transit-axis",
      caseCode: "WIRE-01",
      categoryLabel: "VIRAL DATA CLAIM",
      headline: "METRO RAIL DELAYS SKYROCKET 400% AFTER TRANSIT FARE HIKE",
      outlet: "Civic Pulse Daily",
      outletBadge: "VIRAL SOCIAL POST",
      outletTone: "caution",
      excerpt: '"Commuters are paying more for a collapsed rail network\u2014our chart proves monthly delays quadrupled the moment fares increased in January."',
      deadlineSeconds: 85,
      exhibit: {
        kind: "bar-chart",
        title: "Monthly Rail Delay Rate (%)",
        unit: "%",
        shownMin: 12,
        shownMax: 13.4,
        trueMin: 0,
        trueMax: 15,
        isMisleading: true,
        data: [
          { label: "Jan", value: 12.2 },
          { label: "Feb", value: 12.5 },
          { label: "Mar", value: 12.8 },
          { label: "Apr", value: 13.1 }
        ],
        redlineCallout: "TRUNCATED Y-AXIS (12.0%\u201313.4%)",
        redlineDetail: 'Cropping the axis at 12.0% visually exaggerates a +0.9 percentage-point shift into a fake "400% spike."'
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "Metro Transit Q1 Operations Ledger",
          badgeText: "OFFICIAL DATA",
          badgeTone: "verified",
          summary: "Systemwide delay rates moved from 12.2% in January to 13.1% in April (+0.9 percentage points), driven by scheduled winter signal-box upgrades.",
          keyQuote: '"Table 2B: Systemwide delay share rose 0.9 pts QoQ (12.2% to 13.1%) during planned Corridor C signal modernization."',
          trustRating: "Primary Municipal Record"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "Media Transparency Registry",
          badgeText: "CONFLICT OF INTEREST",
          badgeTone: "danger",
          summary: "Civic Pulse Daily is 88% funded by AutoLane Coalition, a highway lobbying group currently campaigning against the upcoming rail bond measure.",
          keyQuote: '"Annual Filing 990-E: Civic Pulse Media LLC received $420,000 in operating grants from AutoLane Highway PAC."',
          trustRating: "Advocacy-Funded Outlet"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "Harbor Chronicle & Civic Audit",
          badgeText: "CHART DISPUTED",
          badgeTone: "caution",
          summary: "Two independent regional outlets reviewed the transit ledger and confirmed the raw numbers are real, but the viral graphic distorts the scale.",
          keyQuote: '"Delays ticked up slightly by less than one point\u2014not 400%. The viral bar chart omits 0\u201312% on the vertical axis."',
          trustRating: "2 Independent Newsrooms"
        }
      ],
      correctVerdict: "Misleading Context",
      feedbackTitle: "Truncated Y-Axis Exaggerated Real Numbers",
      feedbackExplanation: 'The underlying delay numbers (12.2% to 13.1%) came from real transit records, but Civic Pulse Daily cropped the vertical axis to start at 12% and framed a +0.9-point shift as a "400% surge."',
      mediaLiteracyTakeaway: "Always check whether a bar chart starts at zero\u2014and trace who funds the publisher."
    },
    {
      id: "case-reservoir-rumor",
      caseCode: "WIRE-02",
      categoryLabel: "BREAKING RUMOR",
      headline: "BREAKING: CRESTVIEW RESERVOIR TO SHUT OFF CITY WATER FOR 10 DAYS FRIDAY",
      outlet: "AlertWire24",
      outletBadge: "UNVERIFIED THREAD",
      outletTone: "danger",
      excerpt: '"Insider sources confirm Crestview Water Authority will drain the main reservoir this Friday morning. Stock up immediately\u2014city officials are hiding the notice!"',
      deadlineSeconds: 80,
      exhibit: {
        kind: "timeline",
        title: "Viral Claim Propagation Timeline",
        isMisleading: true,
        nodes: [
          {
            date: "Tue 14:10",
            title: "Anonymous Forum Post",
            sourceTag: "User @HydroTip99",
            status: "unverified",
            redlineNote: "No credentials or attached document"
          },
          {
            date: "Tue 15:40",
            title: "AlertWire24 Repost",
            sourceTag: "Aggregator Bot",
            status: "altered",
            redlineNote: 'Added "10 DAYS" & "CONFIRMED"'
          },
          {
            date: "Tue 17:05",
            title: "18,000 Viral Shares",
            sourceTag: "No Agency Bulletin",
            status: "unverified",
            redlineNote: "Zero official municipal notice issued"
          }
        ],
        redlineCallout: "NO OFFICIAL ORIGIN RECORD",
        redlineDetail: "Claim traces back to an anonymous forum rumor that AlertWire24 embellished without contacting Crestview Utilities."
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "Crestview Public Utilities Docket",
          badgeText: "DENIED BY AGENCY",
          badgeTone: "danger",
          summary: "Official municipal maintenance logs list only a routine 2-hour valve inspection on Oak Street. No reservoir shutdown order exists.",
          keyQuote: '"Public Notice #441: Crestview Reservoir remains at 94% capacity with normal service. Reports of a 10-day shutoff are completely false."',
          trustRating: "Official Utility Docket"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "Domain & Masthead Audit",
          badgeText: "ANONYMOUS SITE",
          badgeTone: "danger",
          summary: "AlertWire24 lists no editors, no physical newsroom address, and no corrections policy. It monetizes panic traffic via pop-up ad networks.",
          keyQuote: '"WHOIS & Masthead Check: Registered 3 months ago via privacy proxy; 14 prior viral alerts retracted or debunked."',
          trustRating: "Unaccountable Aggregator"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "Crestview Dispatch & Emergency Ops",
          badgeText: "ZERO CORROBORATION",
          badgeTone: "danger",
          summary: "Neither local emergency management nor any accredited newsroom has found a single primary document or named source supporting the shutdown claim.",
          keyQuote: '"Emergency Operations Center confirmed zero disruption to municipal drinking water supply for the upcoming week."',
          trustRating: "Multi-Agency Confirmation"
        }
      ],
      correctVerdict: "Uncorroborated",
      feedbackTitle: "Anonymous Rumor With Zero Primary Backing",
      feedbackExplanation: "AlertWire24 amplified an anonymous forum post with no named sources, no municipal bulletin, and direct denial from Crestview Public Utilities. Publishing it would trigger public panic.",
      mediaLiteracyTakeaway: 'Urgent "BREAKING" posts from anonymous aggregators require official primary corroboration before press.'
    },
    {
      id: "case-1928-charter",
      caseCode: "ARCH-03",
      categoryLabel: "HISTORICAL DOCUMENT",
      headline: "1928 HARBOR CANAL CHARTER GUARANTEED TOLL-FREE PUBLIC FERRY CROSSINGS",
      outlet: "Archival Dispatch",
      outletBadge: "HISTORICAL FEATURE",
      outletTone: "neutral",
      excerpt: '"Newly digitized municipal vaults confirm the original 1928 Harbor Charter included a binding clause keeping foot-passenger ferry crossings free of tolls."',
      deadlineSeconds: 85,
      exhibit: {
        kind: "timeline",
        title: "Harbor Canal Archival Record Trail",
        isMisleading: false,
        nodes: [
          {
            date: "1924",
            title: "Channel Survey Filed",
            sourceTag: "City Engineer Box 12",
            status: "verified",
            redlineNote: "Matches Vault Ledger #1924-08"
          },
          {
            date: "1928",
            title: "Charter Art. IV Sec. 4B",
            sourceTag: "Ratified Oct 14, 1928",
            status: "verified",
            redlineNote: "Verbatim toll-free ferry clause"
          },
          {
            date: "1931",
            title: "North Channel Ferry Opens",
            sourceTag: "Port Logbook Vol. 3",
            status: "verified",
            redlineNote: "Logged $0.00 foot-passenger fare"
          }
        ],
        redlineCallout: "ALL ARCHIVAL DATES VERIFIED",
        redlineDetail: "Every date, section number, and charter quotation matches the digitized Municipal Archives ledger without alteration."
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "1928 Municipal Charter (Vault Scan)",
          badgeText: "PRIMARY MATCH",
          badgeTone: "verified",
          summary: "Original signed parchment scan of Article IV, Section 4B contains the exact toll-free foot-passenger provision cited in the headline.",
          keyQuote: '"Art. IV, Sec. 4B: Foot-passenger ferry transit across the North Channel shall remain toll-free for all residents in perpetuity."',
          trustRating: "Authenticated 1928 Primary Document"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "State Historical Society Registry",
          badgeText: "TRANSPARENT NON-PROFIT",
          badgeTone: "verified",
          summary: "Archival Dispatch is published by the non-profit State Historical Society, funded by public library endowments with peer-reviewed citations.",
          keyQuote: '"Disclosure: Open-access civic history journal with mandatory primary-source footnote verification."',
          trustRating: "Public Academic Publisher"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "Bayview Univ. History Dept. & Council Minutes",
          badgeText: "CORROBORATED",
          badgeTone: "verified",
          summary: "Two maritime historians and the 1928 City Council ratification minutes independently confirm both the charter language and its 1931 implementation.",
          keyQuote: '"Council Minutes (Oct 14, 1928) record a 9\u20131 vote approving Section 4B specifically to protect dockworkers from crossing fees."',
          trustRating: "Independent Academic & Archival Match"
        }
      ],
      correctVerdict: "Verified",
      feedbackTitle: "Primary Document & Independent Records Align",
      feedbackExplanation: "The claim accurately quotes Article IV, Section 4B of the digitized 1928 Charter, comes from a transparent non-profit archive, and is corroborated by contemporaneous council minutes.",
      mediaLiteracyTakeaway: "Tracing a historical claim back to the original primary record and corroborating minutes establishes high confidence."
    },
    {
      id: "case-solar-opinion",
      caseCode: "EDIT-04",
      categoryLabel: "SOCIAL SCREENSHOT",
      headline: "SUNSET PARK'S NEW SOLAR CANOPY IS AN EYESORE THAT RUINS DOWNTOWN'S SOUL",
      outlet: "MetroView Commentary",
      outletBadge: "CROPPED SCREENSHOT",
      outletTone: "caution",
      excerpt: '"Installed in May with 140 panels, this clunky metal canopy is a soulless eyesore and a misguided vanity project that ruins our historic skyline."',
      deadlineSeconds: 80,
      exhibit: {
        kind: "tone-analysis",
        title: "Viral Excerpt & Attribution Scan",
        croppedHeader: "GUEST EDITORIAL \u2022 OPINION COLUMN",
        segments: [
          { text: "Installed in May with ", kind: "normal" },
          { text: "140 solar panels", kind: "fact" },
          { text: ", this ", kind: "normal" },
          { text: "clunky eyesore", kind: "loaded" },
          { text: " is a ", kind: "normal" },
          { text: "misguided vanity project", kind: "loaded" },
          { text: " that ", kind: "normal" },
          { text: "ruins downtown's soul", kind: "loaded" },
          { text: ".", kind: "normal" }
        ],
        redlineCallout: 'CROPPED "OPINION" BANNER + VALUE JUDGMENTS',
        redlineDetail: 'Viral share cropped out the "Guest Editorial" label. Words like "eyesore," "vanity project," and "ruins soul" are subjective judgments, not testable facts.'
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "MetroView Original Web Page",
          badgeText: "OPINION SECTION",
          badgeTone: "caution",
          summary: 'The live article sits inside MetroView\u2019s "Guest Editorial" section with an explicit Opinion tag that was cropped out of the viral screenshot.',
          keyQuote: '"Section Banner: OPINION / GUEST COLUMN \u2014 Views expressed are those of the columnist and not a news report."',
          trustRating: "Original Published Source"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "Author Bio & Ethics Disclosure",
          badgeText: "EDITORIAL VOICE",
          badgeTone: "neutral",
          summary: "Written by an independent architectural critic expressing personal aesthetic taste; no undisclosed corporate funding, but explicitly persuasive commentary.",
          keyQuote: '"Author Note: J. Mercer writes weekly architectural criticism and urban design commentary for MetroView."',
          trustRating: "Disclosed Columnist"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "Civic Parks Resident Survey",
          badgeText: "SUBJECTIVE TASTE",
          badgeTone: "neutral",
          summary: 'While 140 panels were indeed installed in May, whether the canopy "ruins downtown" cannot be proven true or false; residents polled 58% favorable, 31% unfavorable.',
          keyQuote: '"Parks Poll (n=1,200): 58% like the shade and clean power; 31% prefer the previous open-sky plaza design."',
          trustRating: "Independent Public Poll"
        }
      ],
      correctVerdict: "Opinion",
      feedbackTitle: "Editorial Commentary Disguised as Hard News",
      feedbackExplanation: `Although the piece mentions one real detail (140 panels), its core claim ("eyesore that ruins downtown's soul") is a subjective aesthetic value judgment originally published as a Guest Editorial.`,
      mediaLiteracyTakeaway: 'Check if a viral screenshot cropped off an "Opinion" or "Editorial" header, and separate testable facts from loaded value words.'
    },
    {
      id: "case-school-cherrypick",
      caseCode: "WIRE-05",
      categoryLabel: "POLICY CHART CLAIM",
      headline: "LATER HIGH SCHOOL START TIME CAUSED ATTENDANCE TO COLLAPSE THIS SEMESTER",
      outlet: "ParentWatch Blog",
      outletBadge: "ADVOCACY BLOG",
      outletTone: "caution",
      excerpt: '"Just look at the district numbers: as soon as the later bell schedule launched, student attendance plunged week after week in a total policy failure."',
      deadlineSeconds: 85,
      exhibit: {
        kind: "line-chart",
        title: "District High School Attendance (%)",
        unit: "%",
        shownMin: 86,
        shownMax: 96,
        fullMin: 84,
        fullMax: 98,
        isMisleading: true,
        baselineValue: 93.1,
        baselineLabel: "Prior Year Avg (93.1%)",
        points: [
          { label: "W1", value: 94.8, inCherryPickedWindow: true },
          { label: "W2", value: 92.6, inCherryPickedWindow: true },
          { label: "W3", value: 88.4, inCherryPickedWindow: true },
          { label: "W6", value: 94.9 },
          { label: "W10", value: 95.6 },
          { label: "W14", value: 95.8 },
          { label: "W16", value: 95.4 }
        ],
        redlineCallout: "CHERRY-PICKED 3-WEEK WINDOW",
        redlineDetail: "Blog isolated Weeks 1\u20133 during a regional flu outbreak and hid Weeks 6\u201316, when full-semester attendance climbed to 95.4% (+2.3% above last year)."
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "District Full-Semester Attendance Registry",
          badgeText: "FULL DATASET",
          badgeTone: "verified",
          summary: "Full 16-week records show average attendance reached 95.4%\u2014up from 93.1% the prior year. Week 3 dipped solely during a county-wide flu spike.",
          keyQuote: '"Semester Summary: Overall attendance rose +2.3 pts YoY. Week 3 dip (88.4%) matched county health flu absenteeism across all grades."',
          trustRating: "Official District Dataset"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "Campaign Committee Filing",
          badgeText: "SINGLE-ISSUE LOBBY",
          badgeTone: "danger",
          summary: "ParentWatch Blog is operated by the Early Bell Coalition, a political committee organized specifically to overturn the new schedule before fall.",
          keyQuote: '"Committee Charter: Formed to campaign for reinstatement of the 7:15 AM high school start schedule."',
          trustRating: "Advocacy Campaign Site"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "State Education Bureau Audit",
          badgeText: "CONTEXT OMITTED",
          badgeTone: "caution",
          summary: "State auditors confirmed the blog\u2019s 3-week excerpt used real weekly numbers but omitted the flu advisory and the remaining 13 weeks of recovery.",
          keyQuote: '"Independent Review: Evaluating only Weeks 1\u20133 produces a false downward trend contradicted by full-term outcomes."',
          trustRating: "Independent State Audit"
        }
      ],
      correctVerdict: "Misleading Context",
      feedbackTitle: "Cherry-Picked Date Range Hid Full-Term Recovery",
      feedbackExplanation: "ParentWatch Blog used three real early-semester data points during a flu outbreak while omitting the next 13 weeks, where attendance rebounded to 95.4%\u2014higher than the previous year.",
      mediaLiteracyTakeaway: "Beware of narrow time windows on trend charts; inspect the full dataset and external confounding events."
    },
    {
      id: "case-wetland-verified",
      caseCode: "SCI-06",
      categoryLabel: "SCIENCE & CIVIC REPORT",
      headline: "COASTAL WETLAND RESTORATION CUT STORM SURGE FLOODING BY 38% OVER 5 YEARS",
      outlet: "Bayland Science Desk",
      outletBadge: "PEER-REVIEWED REPORT",
      outletTone: "verified",
      excerpt: '"Five years of tide-gauge monitoring across 12 restored marsh basins confirm a 38% median drop in peak storm-surge flood extent compared to pre-project baselines."',
      deadlineSeconds: 85,
      exhibit: {
        kind: "bar-chart",
        title: "Mean Storm-Surge Flood Area (% of Basin)",
        unit: "%",
        shownMin: 0,
        shownMax: 50,
        trueMin: 0,
        trueMax: 50,
        isMisleading: false,
        data: [
          { label: "Pre-2021", value: 42 },
          { label: "Yr 1", value: 36.5 },
          { label: "Yr 3", value: 30.1 },
          { label: "Yr 5", value: 26 }
        ],
        redlineCallout: "ZERO-ANCHORED AXIS \u2022 FULL 5-YEAR SAMPLE",
        redlineDetail: "Vertical axis begins honestly at 0%. Flood area declined from 42.0% to 26.0%\u2014an exact 38.1% relative reduction matching Table 3."
      },
      sources: [
        {
          id: "primary",
          tabLabel: "Primary Source",
          sourceName: "Coastal Hydrological Survey (5-Yr Study)",
          badgeText: "PEER-REVIEWED",
          badgeTone: "verified",
          summary: "Open-access peer-reviewed paper documents tide-gauge and aerial data across all 12 basins, reporting a 38.1% median reduction (42.0% down to 26.0%).",
          keyQuote: '"Table 3: Restored marsh buffers reduced inundated basin acreage by 38.1% (CI 34%\u201342%) across 19 recorded coastal storm events."',
          trustRating: "Peer-Reviewed Primary Study"
        },
        {
          id: "funding",
          tabLabel: "Funding & Bias",
          sourceName: "University Grant Disclosure",
          badgeText: "PUBLIC RESEARCH GRANT",
          badgeTone: "verified",
          summary: "Funded via competitive public university environmental grants with published raw sensor CSVs and zero commercial developer conflicts.",
          keyQuote: '"Conflict Statement: Authors report no financial ties to contractors; full tide-sensor datasets archived publicly."',
          trustRating: "Transparent Public Funding"
        },
        {
          id: "corroboration",
          tabLabel: "Corroboration",
          sourceName: "National Weather Obs. & Flood District",
          badgeText: "REPLICATED",
          badgeTone: "verified",
          summary: "Independent satellite radar analysis by the National Weather Observatory and Regional Flood Control District replicated the ~38% flood reduction.",
          keyQuote: '"Satellite flood-mask comparison independently confirms a 37\u201339% reduction in peak surge intrusion across the restored coastline."',
          trustRating: "2 Independent Scientific Agencies"
        }
      ],
      correctVerdict: "Verified",
      feedbackTitle: "Honest Chart, Peer-Reviewed Data & Independent Replication",
      feedbackExplanation: "The headline matches the primary 5-year hydrological study, the bar chart uses an honest zero-anchored y-axis, funding is transparent, and two independent agencies replicated the finding.",
      mediaLiteracyTakeaway: "When primary data, honest visual scaling, funding transparency, and independent corroboration all align, a claim is cleared for press."
    }
  ];

  // src/deskCanvas.ts
  var DeskCanvas = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 1280;
    height = 720;
    elapsed = 0;
    scanPulse = 0;
    lockdownIntensity = 0;
    redlineMode = false;
    motes = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for desk canvas");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/newsroom_desk.png";
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -3e-3 - Math.random() * 7e-3,
          r: 1 + Math.random() * 1.8,
          alpha: 0.14 + Math.random() * 0.24,
          tint: i % 3 === 0 ? "amber" : "cyan"
        });
      }
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(240, window.innerHeight);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    triggerRedlineScan(active) {
      this.redlineMode = active;
      this.scanPulse = 1;
    }
    setLockdownIntensity(value) {
      this.lockdownIntensity = Math.max(0, Math.min(1, value));
    }
    update(dt) {
      this.elapsed += dt;
      if (this.scanPulse > 0) {
        this.scanPulse = Math.max(0, this.scanPulse - dt * 1.45);
      }
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
      }
    }
    render() {
      const { ctx, width: w, height: h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#08101c";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
        const imgW = this.bgImage.naturalWidth;
        const imgH = this.bgImage.naturalHeight;
        const scale = Math.max(w / imgW, h / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (w - drawW) * 0.5;
        const dy = (h - drawH) * 0.5;
        ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
        ctx.fillStyle = "rgba(7, 13, 24, 0.42)";
        ctx.fillRect(0, 0, w, h);
      }
      const sweepPos = this.elapsed * 0.065 % 1.5 - 0.25;
      const sweepGrad = ctx.createLinearGradient(
        w * (sweepPos - 0.2),
        0,
        w * (sweepPos + 0.2),
        h
      );
      sweepGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      sweepGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.045)");
      sweepGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = this.redlineMode ? "rgba(244, 63, 94, 0.22)" : "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      const pad = 18;
      const arm = 20;
      ctx.beginPath();
      ctx.moveTo(pad, pad + arm);
      ctx.lineTo(pad, pad);
      ctx.lineTo(pad + arm, pad);
      ctx.moveTo(w - pad - arm, h - pad);
      ctx.lineTo(w - pad, h - pad);
      ctx.lineTo(w - pad, h - pad - arm);
      ctx.stroke();
      ctx.restore();
      for (const m of this.motes) {
        const px = m.x * w;
        const py = m.y * h;
        const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 1.8 + m.x * 12);
        ctx.fillStyle = m.tint === "amber" ? `rgba(245, 158, 11, ${m.alpha * pulse})` : `rgba(56, 189, 248, ${m.alpha * pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.scanPulse > 0.01) {
        const progress = 1 - this.scanPulse;
        const y = progress * h;
        const grad = ctx.createLinearGradient(0, y - 48, 0, y + 18);
        const color = this.redlineMode ? "244, 63, 94" : "56, 189, 248";
        grad.addColorStop(0, `rgba(${color}, 0)`);
        grad.addColorStop(0.75, `rgba(${color}, ${0.22 * this.scanPulse})`);
        grad.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, y - 48, w, 66);
        ctx.strokeStyle = `rgba(${color}, ${0.65 * this.scanPulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      if (this.lockdownIntensity > 0.01) {
        const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
        const alpha = 0.32 * this.lockdownIntensity * pulse;
        const rad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          Math.min(w, h) * 0.22,
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.72
        );
        rad.addColorStop(0, "rgba(225, 29, 72, 0)");
        rad.addColorStop(1, `rgba(225, 29, 72, ${alpha})`);
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
      }
    }
  };

  // src/visuals.ts
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function renderBarChart(exhibit, redline) {
    const minVal = redline ? exhibit.trueMin : exhibit.shownMin;
    const maxVal = redline ? exhibit.trueMax : exhibit.shownMax;
    const range = Math.max(1e-3, maxVal - minVal);
    const w = 440;
    const h = 172;
    const padL = 48;
    const padR = 16;
    const padT = 32;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const accent = redline && exhibit.isMisleading ? "#fb7185" : redline && !exhibit.isMisleading ? "#34d399" : "#38bdf8";
    let gridSvg = "";
    for (let i = 0; i <= 3; i++) {
      const frac = i / 3;
      const y = padT + plotH * (1 - frac);
      const val = minVal + range * frac;
      const label = `${val.toFixed(val % 1 === 0 ? 0 : 1)}${exhibit.unit}`;
      gridSvg += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}"
        stroke="rgba(148,163,184,0.18)" stroke-dasharray="${i === 0 ? "" : "3 3"}" />
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="${i === 0 && redline && exhibit.isMisleading ? "#fda4af" : "#94a3b8"}"
        font-family="Space Mono, monospace" font-size="10">${escapeHtml(label)}</text>
    `;
    }
    const count = exhibit.data.length;
    const slotW = plotW / count;
    const barW = Math.min(54, slotW * 0.56);
    let barsSvg = "";
    exhibit.data.forEach((d, idx) => {
      const norm = Math.max(0.02, Math.min(1, (d.value - minVal) / range));
      const bh = norm * plotH;
      const bx = padL + idx * slotW + (slotW - barW) * 0.5;
      const by = padT + plotH - bh;
      const cx = bx + barW * 0.5;
      barsSvg += `
      <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}"
        rx="4" fill="url(#barGrad)" stroke="${accent}" stroke-width="1.2" />
      <text x="${cx.toFixed(1)}" y="${(by - 5).toFixed(1)}" text-anchor="middle"
        fill="#f1f5f9" font-family="Space Mono, monospace" font-size="10.5" font-weight="700">
        ${d.value.toFixed(1)}${escapeHtml(exhibit.unit)}
      </text>
      <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle"
        fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" font-weight="600">
        ${escapeHtml(d.label)}
      </text>
    `;
    });
    let overlaySvg = "";
    if (redline && exhibit.isMisleading) {
      overlaySvg = `
      <rect x="${padL - 44}" y="${padT + plotH - 13}" width="42" height="18" rx="4"
        fill="rgba(225,29,72,0.28)" stroke="#f43f5e" stroke-width="1.4" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}"
        stroke="#f43f5e" stroke-width="2" />
      <text x="${padL + 6}" y="13" fill="#fda4af"
        font-family="Space Mono, monospace" font-size="10" font-weight="700">
        TRUE 0% BASELINE RESTORED (ONLY +0.9 PTS)
      </text>
    `;
    } else if (redline && !exhibit.isMisleading) {
      overlaySvg = `
      <rect x="${padL - 42}" y="${padT + plotH - 13}" width="40" height="18" rx="4"
        fill="rgba(16,185,129,0.25)" stroke="#34d399" stroke-width="1.4" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}"
        stroke="#34d399" stroke-width="2" />
      <text x="${w - padR - 4}" y="13" text-anchor="end" fill="#6ee7b7"
        font-family="Space Mono, monospace" font-size="10" font-weight="700">
        0% BASELINE VERIFIED (-38.1%)
      </text>
    `;
    }
    return `
    <svg class="exhibit-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(exhibit.title)}">
      <defs>
        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.88" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.22" />
        </linearGradient>
      </defs>
      ${gridSvg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      ${barsSvg}
      ${overlaySvg}
    </svg>
  `;
  }
  function renderLineChart(exhibit, redline) {
    const visiblePoints = redline ? exhibit.points : exhibit.points.filter((p) => p.inCherryPickedWindow);
    const minVal = redline ? exhibit.fullMin : exhibit.shownMin;
    const maxVal = redline ? exhibit.fullMax : exhibit.shownMax;
    const range = Math.max(1e-3, maxVal - minVal);
    const w = 440;
    const h = 170;
    const padL = 46;
    const padR = 20;
    const padT = 28;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const coords = visiblePoints.map((pt, idx) => {
      const x = visiblePoints.length <= 1 ? padL + plotW * 0.5 : padL + idx / (visiblePoints.length - 1) * plotW;
      const norm = (pt.value - minVal) / range;
      const y = padT + plotH * (1 - norm);
      return { ...pt, x, y };
    });
    let gridSvg = "";
    for (let i = 0; i <= 3; i++) {
      const frac = i / 3;
      const y = padT + plotH * (1 - frac);
      const val = minVal + range * frac;
      gridSvg += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}"
        stroke="rgba(148,163,184,0.18)" stroke-dasharray="${i === 0 ? "" : "3 3"}" />
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="#94a3b8" font-family="Space Mono, monospace" font-size="10">
        ${val.toFixed(0)}${escapeHtml(exhibit.unit)}
      </text>
    `;
    }
    let baselineSvg = "";
    if (redline && typeof exhibit.baselineValue === "number") {
      const by = padT + plotH * (1 - (exhibit.baselineValue - minVal) / range);
      baselineSvg = `
      <line x1="${padL}" y1="${by.toFixed(1)}" x2="${w - padR}" y2="${by.toFixed(1)}"
        stroke="#34d399" stroke-width="1.4" stroke-dasharray="5 4" />
      <text x="${w - padR}" y="${(by - 5).toFixed(1)}" text-anchor="end"
        fill="#6ee7b7" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        ${escapeHtml(exhibit.baselineLabel ?? "Prior Avg")}
      </text>
    `;
    }
    let cherryBoxSvg = "";
    if (redline && coords.length >= 3) {
      const xStart = coords[0].x - 8;
      const xEnd = coords[2].x + 10;
      cherryBoxSvg = `
      <rect x="${xStart.toFixed(1)}" y="${padT}" width="${(xEnd - xStart).toFixed(1)}" height="${plotH}"
        fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="1.3" stroke-dasharray="4 3" rx="4" />
      <text x="${((xStart + xEnd) * 0.5).toFixed(1)}" y="14" text-anchor="middle"
        fill="#fda4af" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        BLOG CROP (W1\u2013W3)
      </text>
    `;
    }
    const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const strokeColor = redline ? "#38bdf8" : "#f97316";
    let dotsSvg = "";
    coords.forEach((c) => {
      const dotColor = redline && c.inCherryPickedWindow ? "#f43f5e" : strokeColor;
      dotsSvg += `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.2"
        fill="#0f172a" stroke="${dotColor}" stroke-width="2.2" />
      <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle"
        fill="#f1f5f9" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        ${c.value.toFixed(1)}%
      </text>
      <text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle"
        fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="10.5" font-weight="600">
        ${escapeHtml(c.label)}
      </text>
    `;
    });
    return `
    <svg class="exhibit-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(exhibit.title)}">
      ${gridSvg}
      ${cherryBoxSvg}
      ${baselineSvg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <polyline points="${polyPoints}" fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
      ${dotsSvg}
    </svg>
  `;
  }
  function renderTimeline(exhibit, redline) {
    const nodesHtml = exhibit.nodes.map((node) => {
      const redlineClass = redline ? node.status === "verified" ? "tl-node--verified" : "tl-node--alert" : "";
      const noteHtml = redline ? `<div class="tl-redline-note">${escapeHtml(node.redlineNote)}</div>` : "";
      return `
        <div class="tl-node ${redlineClass}">
          <div class="tl-date">${escapeHtml(node.date)}</div>
          <div class="tl-dot"></div>
          <div class="tl-title">${escapeHtml(node.title)}</div>
          <div class="tl-source">${escapeHtml(node.sourceTag)}</div>
          ${noteHtml}
        </div>
      `;
    }).join("");
    return `<div class="timeline-track ${redline ? "is-redline" : ""}">${nodesHtml}</div>`;
  }
  function renderToneAnalysis(exhibit, redline) {
    const headerBanner = redline ? `<div class="tone-cropped-banner">RESTORED CROPPED HEADER: ${escapeHtml(exhibit.croppedHeader)}</div>` : `<div class="tone-cropped-banner tone-cropped-banner--hidden">SCREENSHOT HEADER CROPPED \u2014 TOGGLE REDLINE TO INSPECT</div>`;
    const body = exhibit.segments.map((seg) => {
      if (!redline || seg.kind === "normal") {
        return escapeHtml(seg.text);
      }
      if (seg.kind === "loaded") {
        return `<mark class="tone-mark tone-mark--loaded">${escapeHtml(seg.text)}</mark>`;
      }
      return `<mark class="tone-mark tone-mark--fact">${escapeHtml(seg.text)}</mark>`;
    }).join("");
    const legend = redline ? `<div class="tone-legend">
         <span class="tone-pill tone-pill--loaded">Red = Subjective Value Judgment</span>
         <span class="tone-pill tone-pill--fact">Green = Verifiable Fact</span>
       </div>` : "";
    return `
    <div class="tone-card ${redline ? "is-redline" : ""}">
      ${headerBanner}
      <p class="tone-quote">\u201C${body}\u201D</p>
      ${legend}
    </div>
  `;
  }
  function renderExhibitMarkup(exhibit, redline) {
    let inner = "";
    if (exhibit.kind === "bar-chart") {
      inner = renderBarChart(exhibit, redline);
    } else if (exhibit.kind === "line-chart") {
      inner = renderLineChart(exhibit, redline);
    } else if (exhibit.kind === "timeline") {
      inner = renderTimeline(exhibit, redline);
    } else {
      inner = renderToneAnalysis(exhibit, redline);
    }
    const isAlert = exhibit.kind === "tone-analysis" || exhibit.isMisleading;
    const calloutClass = isAlert ? "redline-callout--alert" : "redline-callout--verified";
    const callout = redline ? `<div class="redline-callout ${calloutClass}">
         <span class="redline-callout-tag">${escapeHtml(exhibit.redlineCallout)}</span>
         <span class="redline-callout-detail">${escapeHtml(exhibit.redlineDetail)}</span>
       </div>` : "";
    return `${inner}${callout}`;
  }

  // src/main.ts
  var STORAGE_KEY_BEST = "vbp_high_score";
  var LOCKDOWN_SECONDS = 2.6;
  var VerifyBeforePressGame = class {
    audio = new NewsroomAudio();
    deskCanvas;
    screen = "title";
    paused = false;
    score = 0;
    highScore = 0;
    credibility = 100;
    caseIndex = 0;
    timeRemaining = 85;
    activeTab = "primary";
    inspectedTabs = /* @__PURE__ */ new Set(["primary"]);
    redlineActive = false;
    usedRedlineOnCase = false;
    selectedVerdict = null;
    lockdownRemaining = 0;
    awaitingNextCase = false;
    results = [];
    lastRafTime = 0;
    // Cached DOM references
    elTitleOverlay = document.getElementById("title-overlay");
    elHudBar = document.getElementById("hud-bar");
    elDeskWorkspace = document.getElementById("desk-workspace");
    elFeedbackOverlay = document.getElementById("feedback-overlay");
    elSummaryOverlay = document.getElementById("summary-overlay");
    elLockdownBanner = document.getElementById("lockdown-banner");
    elLockdownTimer = document.getElementById("lockdown-timer");
    elTitleBest = document.getElementById("title-best-score");
    elHudCase = document.getElementById("hud-case");
    elHudCredValue = document.getElementById("hud-cred-value");
    elHudCredFill = document.getElementById("hud-cred-fill");
    elHudTimer = document.getElementById("hud-timer");
    elHudScore = document.getElementById("hud-score");
    elMuteBtn = document.getElementById("btn-mute");
    elCaseCode = document.getElementById("case-code");
    elCaseCategory = document.getElementById("case-category");
    elCaseOutlet = document.getElementById("case-outlet");
    elCaseOutletBadge = document.getElementById("case-outlet-badge");
    elCaseHeadline = document.getElementById("case-headline");
    elCaseExcerpt = document.getElementById("case-excerpt");
    elExhibitTitle = document.getElementById("exhibit-title");
    elExhibitBody = document.getElementById("exhibit-body");
    elRedlineBtn = document.getElementById("btn-redline");
    elTabButtons = Array.from(
      document.querySelectorAll("[data-tab]")
    );
    elSourcesProgress = document.getElementById("sources-progress");
    elSourceName = document.getElementById("source-name");
    elSourceBadge = document.getElementById("source-badge");
    elSourceSummary = document.getElementById("source-summary");
    elSourceQuote = document.getElementById("source-quote");
    elSourceTrust = document.getElementById("source-trust");
    elVerdictButtons = Array.from(
      document.querySelectorAll("[data-verdict]")
    );
    elPublishBtn = document.getElementById("btn-publish");
    elFeedbackBadge = document.getElementById("feedback-badge");
    elFeedbackTitle = document.getElementById("feedback-title");
    elFeedbackDelta = document.getElementById("feedback-delta");
    elFeedbackExplanation = document.getElementById("feedback-explanation");
    elFeedbackTakeaway = document.getElementById("feedback-takeaway");
    elFeedbackVerdicts = document.getElementById("feedback-verdicts");
    elNextCaseBtn = document.getElementById("btn-next-case");
    elSummaryRank = document.getElementById("summary-rank");
    elSummaryScore = document.getElementById("summary-score");
    elSummaryBest = document.getElementById("summary-best");
    elSummaryCred = document.getElementById("summary-cred");
    elSummaryAcc = document.getElementById("summary-acc");
    elSummaryList = document.getElementById("summary-list");
    constructor() {
      const canvas = document.getElementById("desk-canvas");
      this.deskCanvas = new DeskCanvas(canvas);
      this.bindEvents();
      this.exposeWindowHandle();
      void this.bootstrap();
    }
    async bootstrap() {
      await Promise.all([
        this.audio.init(),
        this.loadPersistentBest(),
        document.fonts?.ready?.catch(() => void 0)
      ]);
      this.updateMuteButton();
      this.syncTitleBest();
      this.renderScreenVisibility();
      this.lastRafTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
    async loadPersistentBest() {
      try {
        const saved = await loadState(STORAGE_KEY_BEST, 0);
        this.highScore = Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
      } catch {
        this.highScore = 0;
      }
    }
    syncTitleBest() {
      this.elTitleBest.textContent = this.highScore > 0 ? `BEST SHIFT: ${this.highScore.toLocaleString()} PTS` : "SHIFT QUEUE: 6 CASES";
    }
    bindEvents() {
      window.addEventListener("resize", () => this.deskCanvas.resize());
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startShift();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startShift();
      });
      this.elMuteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.elRedlineBtn.addEventListener("click", () => {
        if (this.screen !== "playing" || this.awaitingNextCase) return;
        this.audio.unlockAndStartBgm();
        this.toggleRedline();
      });
      this.elTabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.screen !== "playing" || this.awaitingNextCase) return;
          const tab = btn.dataset.tab;
          if (!tab) return;
          this.audio.unlockAndStartBgm();
          this.selectTab(tab);
        });
      });
      this.elVerdictButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.screen !== "playing" || this.awaitingNextCase) return;
          const verdict = btn.dataset.verdict;
          if (!verdict) return;
          this.audio.unlockAndStartBgm();
          this.selectVerdict(verdict);
        });
      });
      this.elPublishBtn.addEventListener("click", () => {
        if (this.screen !== "playing" || this.awaitingNextCase || !this.selectedVerdict) return;
        this.audio.unlockAndStartBgm();
        this.submitVerdict(this.selectedVerdict);
      });
      this.elNextCaseBtn.addEventListener("click", () => {
        if (!this.awaitingNextCase || this.lockdownRemaining > 0) return;
        this.audio.playClick();
        this.advanceCase();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (key === "m" && (e.ctrlKey || e.metaKey)) return;
        if (this.screen === "title" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startShift();
          return;
        }
        if (this.screen === "gameover" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startShift();
          return;
        }
        if (this.screen !== "playing") return;
        if (this.awaitingNextCase) {
          if ((key === "enter" || key === " ") && this.lockdownRemaining <= 0) {
            e.preventDefault();
            this.audio.playClick();
            this.advanceCase();
          }
          return;
        }
        if (key === "1") this.selectTab("primary");
        else if (key === "2") this.selectTab("funding");
        else if (key === "3") this.selectTab("corroboration");
        else if (key === "r") this.toggleRedline();
        else if (key === "v") this.selectVerdict("Verified");
        else if (key === "c") this.selectVerdict("Misleading Context");
        else if (key === "o") this.selectVerdict("Opinion");
        else if (key === "u") this.selectVerdict("Uncorroborated");
        else if (key === "enter" && this.selectedVerdict) {
          e.preventDefault();
          this.submitVerdict(this.selectedVerdict);
        }
      });
    }
    getCurrentCase() {
      return FACT_CHECK_CASES[Math.min(this.caseIndex, FACT_CHECK_CASES.length - 1)];
    }
    startShift() {
      this.screen = "playing";
      this.score = 0;
      this.credibility = 100;
      this.caseIndex = 0;
      this.results = [];
      this.lockdownRemaining = 0;
      this.awaitingNextCase = false;
      this.deskCanvas.setLockdownIntensity(0);
      this.loadCase(0);
      this.renderScreenVisibility();
      this.audio.playCaseIncoming();
    }
    loadCase(index) {
      this.caseIndex = index;
      const c = this.getCurrentCase();
      this.timeRemaining = c.deadlineSeconds;
      this.activeTab = "primary";
      this.inspectedTabs = /* @__PURE__ */ new Set(["primary"]);
      this.redlineActive = false;
      this.usedRedlineOnCase = false;
      this.selectedVerdict = null;
      this.awaitingNextCase = false;
      this.deskCanvas.triggerRedlineScan(false);
      this.elCaseCode.textContent = c.caseCode;
      this.elCaseCategory.textContent = c.categoryLabel;
      this.elCaseOutlet.textContent = c.outlet;
      this.elCaseOutletBadge.textContent = c.outletBadge;
      this.elCaseOutletBadge.className = `badge badge--${c.outletTone}`;
      this.elCaseHeadline.textContent = c.headline;
      this.elCaseExcerpt.textContent = c.excerpt;
      this.elExhibitTitle.textContent = c.exhibit.title;
      this.renderExhibit();
      this.renderLateralReading();
      this.renderVerdictButtons();
      this.updateHud();
    }
    toggleRedline() {
      this.redlineActive = !this.redlineActive;
      if (this.redlineActive) {
        this.usedRedlineOnCase = true;
      }
      this.audio.playRedline();
      this.deskCanvas.triggerRedlineScan(this.redlineActive);
      this.renderExhibit();
    }
    renderExhibit() {
      const c = this.getCurrentCase();
      this.elExhibitBody.innerHTML = renderExhibitMarkup(c.exhibit, this.redlineActive);
      this.elRedlineBtn.classList.toggle("is-active", this.redlineActive);
      this.elRedlineBtn.setAttribute("aria-pressed", String(this.redlineActive));
      this.elRedlineBtn.textContent = this.redlineActive ? "REDLINE: ACTIVE" : "REDLINE INSPECTOR";
      document.getElementById("claim-card")?.classList.toggle("is-redline-active", this.redlineActive);
    }
    selectTab(tab) {
      if (this.activeTab !== tab) {
        this.audio.playClick();
      }
      this.activeTab = tab;
      this.inspectedTabs.add(tab);
      this.renderLateralReading();
    }
    renderLateralReading() {
      const c = this.getCurrentCase();
      const src = c.sources.find((s) => s.id === this.activeTab) ?? c.sources[0];
      this.elTabButtons.forEach((btn) => {
        const id = btn.dataset.tab;
        const isActive = id === this.activeTab;
        const isInspected = this.inspectedTabs.has(id);
        btn.classList.toggle("is-active", isActive);
        btn.classList.toggle("is-inspected", isInspected);
        btn.setAttribute("aria-selected", String(isActive));
      });
      this.elSourcesProgress.textContent = `${this.inspectedTabs.size}/3 SOURCES CHECKED`;
      this.elSourcesProgress.classList.toggle("is-complete", this.inspectedTabs.size === 3);
      this.elSourceName.textContent = src.sourceName;
      this.elSourceBadge.textContent = src.badgeText;
      this.elSourceBadge.className = `badge badge--${src.badgeTone}`;
      this.elSourceSummary.textContent = src.summary;
      this.elSourceQuote.textContent = src.keyQuote;
      this.elSourceTrust.textContent = `SOURCE TYPE: ${src.trustRating}`;
    }
    selectVerdict(verdict) {
      this.selectedVerdict = verdict;
      this.audio.playClick();
      this.renderVerdictButtons();
    }
    renderVerdictButtons() {
      this.elVerdictButtons.forEach((btn) => {
        const v = btn.dataset.verdict;
        const selected = v === this.selectedVerdict;
        btn.classList.toggle("is-selected", selected);
        btn.setAttribute("aria-pressed", String(selected));
      });
      this.elPublishBtn.disabled = !this.selectedVerdict || this.awaitingNextCase;
    }
    submitVerdict(chosen) {
      if (this.awaitingNextCase) return;
      const c = this.getCurrentCase();
      const isCorrect = chosen === c.correctVerdict;
      const isPublishedUnverifiedRumor = c.correctVerdict === "Uncorroborated" && chosen === "Verified";
      let pointsEarned = 0;
      let credDelta = 0;
      if (isCorrect) {
        const speedBonus = Math.round(Math.max(0, this.timeRemaining) * 3);
        const lateralBonus = this.inspectedTabs.size === 3 ? 150 : this.inspectedTabs.size * 35;
        const redlineBonus = this.usedRedlineOnCase ? 100 : 0;
        pointsEarned = 250 + speedBonus + lateralBonus + redlineBonus;
        credDelta = this.credibility < 100 ? Math.min(5, 100 - this.credibility) : 0;
        this.score += pointsEarned;
        this.credibility = Math.min(100, this.credibility + credDelta);
        this.audio.playStampVerified();
      } else {
        credDelta = isPublishedUnverifiedRumor ? -30 : -20;
        this.credibility = Math.max(0, this.credibility + credDelta);
        this.lockdownRemaining = LOCKDOWN_SECONDS;
        this.deskCanvas.setLockdownIntensity(1);
        this.audio.playStampWrong();
        this.audio.playLockdown();
      }
      this.results.push({
        caseId: c.id,
        caseCode: c.caseCode,
        headline: c.headline,
        chosenVerdict: chosen,
        correctVerdict: c.correctVerdict,
        isCorrect,
        pointsEarned,
        credibilityDelta: credDelta,
        tabsInspected: this.inspectedTabs.size,
        usedRedline: this.usedRedlineOnCase
      });
      this.awaitingNextCase = true;
      this.updateHud();
      this.showFeedbackModal(c, chosen, isCorrect, pointsEarned, credDelta, isPublishedUnverifiedRumor);
    }
    showFeedbackModal(c, chosen, isCorrect, pointsEarned, credDelta, publishedRumor) {
      this.elFeedbackBadge.textContent = isCorrect ? "VERDICT CONFIRMED" : publishedRumor ? "RUMOR PUBLISHED \u2014 LOCKDOWN" : chosen === "Timed Out" ? "DEADLINE MISSED \u2014 LOCKDOWN" : "EDITORIAL ERROR \u2014 LOCKDOWN";
      this.elFeedbackBadge.className = `feedback-badge ${isCorrect ? "feedback-badge--pass" : "feedback-badge--fail"}`;
      this.elFeedbackTitle.textContent = c.feedbackTitle;
      if (isCorrect) {
        const credNote = credDelta > 0 ? ` \u2022 +${credDelta}% CREDIBILITY` : " \u2022 CREDIBILITY HELD";
        this.elFeedbackDelta.textContent = `+${pointsEarned} PTS${credNote}`;
        this.elFeedbackDelta.className = "feedback-delta feedback-delta--pass";
      } else {
        this.elFeedbackDelta.textContent = `${credDelta}% NEWSROOM CREDIBILITY`;
        this.elFeedbackDelta.className = "feedback-delta feedback-delta--fail";
      }
      this.elFeedbackVerdicts.innerHTML = `
      <span class="fv-pill">YOUR TAG: <strong>${chosen}</strong></span>
      <span class="fv-pill fv-pill--answer">ACTUAL: <strong>${c.correctVerdict}</strong></span>
    `;
      this.elFeedbackExplanation.textContent = c.feedbackExplanation;
      this.elFeedbackTakeaway.textContent = `TAKEAWAY: ${c.mediaLiteracyTakeaway}`;
      this.updateNextCaseButton();
      this.elFeedbackOverlay.classList.remove("is-hidden");
    }
    updateNextCaseButton() {
      const isFinal = this.credibility <= 0 || this.caseIndex >= FACT_CHECK_CASES.length - 1;
      if (this.lockdownRemaining > 0) {
        this.elNextCaseBtn.disabled = true;
        this.elNextCaseBtn.textContent = `LOCKDOWN (${this.lockdownRemaining.toFixed(1)}s)...`;
      } else {
        this.elNextCaseBtn.disabled = false;
        this.elNextCaseBtn.textContent = isFinal ? "VIEW SHIFT REPORT" : "NEXT CASE \u2192";
      }
    }
    advanceCase() {
      this.elFeedbackOverlay.classList.add("is-hidden");
      this.deskCanvas.setLockdownIntensity(0);
      if (this.credibility <= 0 || this.caseIndex >= FACT_CHECK_CASES.length - 1) {
        this.finishShift();
        return;
      }
      this.loadCase(this.caseIndex + 1);
      this.audio.playCaseIncoming();
    }
    finishShift() {
      this.screen = "gameover";
      this.awaitingNextCase = false;
      this.lockdownRemaining = 0;
      this.deskCanvas.setLockdownIntensity(0);
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState(STORAGE_KEY_BEST, this.highScore);
      }
      const correctCount = this.results.filter((r) => r.isCorrect).length;
      const total = FACT_CHECK_CASES.length;
      const accuracyPct = Math.round(correctCount / total * 100);
      let rank = "DESK REPORTER";
      if (this.credibility <= 0) {
        rank = "PRESS SUSPENDED";
      } else if (correctCount === total && this.credibility >= 90) {
        rank = "CHIEF VERIFICATION EDITOR";
      } else if (correctCount >= 4) {
        rank = "SENIOR FACT-CHECKER";
      }
      this.elSummaryRank.textContent = rank;
      this.elSummaryRank.className = `summary-rank ${this.credibility <= 0 ? "summary-rank--fail" : "summary-rank--pass"}`;
      this.elSummaryScore.textContent = `${this.score.toLocaleString()} PTS`;
      this.elSummaryBest.textContent = `${this.highScore.toLocaleString()} PTS`;
      this.elSummaryCred.textContent = `${this.credibility}%`;
      this.elSummaryAcc.textContent = `${correctCount}/${total} (${accuracyPct}%)`;
      this.elSummaryList.innerHTML = this.results.map(
        (r) => `
          <div class="summary-row ${r.isCorrect ? "is-pass" : "is-fail"}">
            <div class="summary-row-main">
              <span class="summary-code">${r.caseCode}</span>
              <span class="summary-headline">${r.headline}</span>
            </div>
            <div class="summary-row-meta">
              <span class="summary-tag">${r.isCorrect ? "\u2713" : "\u2715"} ${r.chosenVerdict}</span>
              ${r.isCorrect ? `<span class="summary-pts">+${r.pointsEarned}</span>` : `<span class="summary-ans">Actual: ${r.correctVerdict}</span>`}
            </div>
          </div>
        `
      ).join("");
      this.syncTitleBest();
      this.renderScreenVisibility();
      this.audio.playShiftComplete();
    }
    renderScreenVisibility() {
      this.elTitleOverlay.classList.toggle("is-hidden", this.screen !== "title");
      this.elHudBar.classList.toggle("is-hidden", this.screen !== "playing");
      this.elDeskWorkspace.classList.toggle("is-hidden", this.screen !== "playing");
      this.elSummaryOverlay.classList.toggle("is-hidden", this.screen !== "gameover");
      if (this.screen !== "playing") {
        this.elFeedbackOverlay.classList.add("is-hidden");
        this.elLockdownBanner.classList.add("is-hidden");
      }
    }
    updateHud() {
      const total = FACT_CHECK_CASES.length;
      this.elHudCase.textContent = `CASE ${this.caseIndex + 1} / ${total}`;
      this.elHudCredValue.textContent = `${this.credibility}%`;
      this.elHudCredFill.style.width = `${this.credibility}%`;
      this.elHudCredFill.className = `cred-fill ${this.credibility >= 70 ? "cred-fill--high" : this.credibility >= 40 ? "cred-fill--mid" : "cred-fill--low"}`;
      const secs = Math.max(0, Math.ceil(this.timeRemaining));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.elHudTimer.textContent = `${mm}:${ss}`;
      this.elHudTimer.classList.toggle("is-urgent", secs <= 15 && !this.awaitingNextCase);
      this.elHudScore.textContent = `${this.score.toLocaleString()} PTS`;
      const inLockdown = this.lockdownRemaining > 0;
      this.elLockdownBanner.classList.toggle("is-hidden", !inLockdown);
      if (inLockdown) {
        this.elLockdownTimer.textContent = `${this.lockdownRemaining.toFixed(1)}s`;
      }
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.elMuteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
      this.elMuteBtn.classList.toggle("is-muted", muted);
      this.elMuteBtn.setAttribute("aria-pressed", String(muted));
    }
    step(dt) {
      this.deskCanvas.update(dt);
      if (this.screen === "playing" && !this.paused) {
        if (this.lockdownRemaining > 0) {
          this.lockdownRemaining = Math.max(0, this.lockdownRemaining - dt);
          this.deskCanvas.setLockdownIntensity(
            Math.min(1, this.lockdownRemaining / LOCKDOWN_SECONDS)
          );
          this.updateNextCaseButton();
          this.updateHud();
        } else if (!this.awaitingNextCase) {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt);
          if (this.timeRemaining <= 0) {
            this.submitVerdict("Timed Out");
          } else {
            this.updateHud();
          }
        }
      }
      this.deskCanvas.render();
    }
    loop(now) {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.step(dt);
      requestAnimationFrame((t) => this.loop(t));
    }
    getSnapshot() {
      const correctCount = this.results.filter((r) => r.isCorrect).length;
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        credibility: this.credibility,
        lives: Math.ceil(this.credibility / 20),
        caseIndex: this.caseIndex,
        totalCases: FACT_CHECK_CASES.length,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        activeTab: this.activeTab,
        redlineActive: this.redlineActive,
        selectedVerdict: this.selectedVerdict,
        lockdownRemaining: Math.round(this.lockdownRemaining * 10) / 10,
        awaitingNextCase: this.awaitingNextCase,
        muted: this.audio.isMuted(),
        player: {
          correctCount,
          casesCompleted: this.results.length
        }
      };
    }
    exposeWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startShift() {
          self.startShift();
        }
      };
    }
  };
  new VerifyBeforePressGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvZGVza0NhbnZhcy50cyIsICIuLi9zcmMvdmlzdWFscy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBTRlhfVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vbmV3c3Jvb21fYmdtLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrX3RhYi53YXYnLFxuICByZWRsaW5lOiAnYXNzZXRzL2F1ZGlvL3JlZGxpbmVfc2Nhbi53YXYnLFxuICB2ZXJpZmllZDogJ2Fzc2V0cy9hdWRpby9zdGFtcF92ZXJpZmllZC53YXYnLFxuICB3cm9uZzogJ2Fzc2V0cy9hdWRpby9zdGFtcF93cm9uZy53YXYnLFxuICBsb2NrZG93bjogJ2Fzc2V0cy9hdWRpby9sb2NrZG93bl9hbGFybS53YXYnLFxuICBpbmNvbWluZzogJ2Fzc2V0cy9hdWRpby9jYXNlX2luY29taW5nLndhdicsXG4gIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NoaWZ0X2NvbXBsZXRlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgTmV3c3Jvb21BdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3ZicF9hdWRpb19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKFNGWF9UUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGlmIGFuIGF1ZGlvIGZpbGUgZmFpbHMgdG8gZGVjb2RlIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlSZWRsaW5lKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdyZWRsaW5lJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgfVxuXG4gIHBsYXlTdGFtcFZlcmlmaWVkKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd2ZXJpZmllZCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcGxheVN0YW1wV3JvbmcoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3dyb25nJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5TG9ja2Rvd24oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2xvY2tkb3duJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5Q2FzZUluY29taW5nKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdpbmNvbWluZycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcGxheVNoaWZ0Q29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NvbXBsZXRlJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRmFjdENoZWNrQ2FzZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEZBQ1RfQ0hFQ0tfQ0FTRVM6IEZhY3RDaGVja0Nhc2VbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZS10cmFuc2l0LWF4aXMnLFxuICAgIGNhc2VDb2RlOiAnV0lSRS0wMScsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ1ZJUkFMIERBVEEgQ0xBSU0nLFxuICAgIGhlYWRsaW5lOiAnTUVUUk8gUkFJTCBERUxBWVMgU0tZUk9DS0VUIDQwMCUgQUZURVIgVFJBTlNJVCBGQVJFIEhJS0UnLFxuICAgIG91dGxldDogJ0NpdmljIFB1bHNlIERhaWx5JyxcbiAgICBvdXRsZXRCYWRnZTogJ1ZJUkFMIFNPQ0lBTCBQT1NUJyxcbiAgICBvdXRsZXRUb25lOiAnY2F1dGlvbicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkNvbW11dGVycyBhcmUgcGF5aW5nIG1vcmUgZm9yIGEgY29sbGFwc2VkIHJhaWwgbmV0d29ya1x1MjAxNG91ciBjaGFydCBwcm92ZXMgbW9udGhseSBkZWxheXMgcXVhZHJ1cGxlZCB0aGUgbW9tZW50IGZhcmVzIGluY3JlYXNlZCBpbiBKYW51YXJ5LlwiJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDg1LFxuICAgIGV4aGliaXQ6IHtcbiAgICAgIGtpbmQ6ICdiYXItY2hhcnQnLFxuICAgICAgdGl0bGU6ICdNb250aGx5IFJhaWwgRGVsYXkgUmF0ZSAoJSknLFxuICAgICAgdW5pdDogJyUnLFxuICAgICAgc2hvd25NaW46IDEyLjAsXG4gICAgICBzaG93bk1heDogMTMuNCxcbiAgICAgIHRydWVNaW46IDAsXG4gICAgICB0cnVlTWF4OiAxNSxcbiAgICAgIGlzTWlzbGVhZGluZzogdHJ1ZSxcbiAgICAgIGRhdGE6IFtcbiAgICAgICAgeyBsYWJlbDogJ0phbicsIHZhbHVlOiAxMi4yIH0sXG4gICAgICAgIHsgbGFiZWw6ICdGZWInLCB2YWx1ZTogMTIuNSB9LFxuICAgICAgICB7IGxhYmVsOiAnTWFyJywgdmFsdWU6IDEyLjggfSxcbiAgICAgICAgeyBsYWJlbDogJ0FwcicsIHZhbHVlOiAxMy4xIH0sXG4gICAgICBdLFxuICAgICAgcmVkbGluZUNhbGxvdXQ6ICdUUlVOQ0FURUQgWS1BWElTICgxMi4wJVx1MjAxMzEzLjQlKScsXG4gICAgICByZWRsaW5lRGV0YWlsOlxuICAgICAgICAnQ3JvcHBpbmcgdGhlIGF4aXMgYXQgMTIuMCUgdmlzdWFsbHkgZXhhZ2dlcmF0ZXMgYSArMC45IHBlcmNlbnRhZ2UtcG9pbnQgc2hpZnQgaW50byBhIGZha2UgXCI0MDAlIHNwaWtlLlwiJyxcbiAgICB9LFxuICAgIHNvdXJjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcmltYXJ5JyxcbiAgICAgICAgdGFiTGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdNZXRybyBUcmFuc2l0IFExIE9wZXJhdGlvbnMgTGVkZ2VyJyxcbiAgICAgICAgYmFkZ2VUZXh0OiAnT0ZGSUNJQUwgREFUQScsXG4gICAgICAgIGJhZGdlVG9uZTogJ3ZlcmlmaWVkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnU3lzdGVtd2lkZSBkZWxheSByYXRlcyBtb3ZlZCBmcm9tIDEyLjIlIGluIEphbnVhcnkgdG8gMTMuMSUgaW4gQXByaWwgKCswLjkgcGVyY2VudGFnZSBwb2ludHMpLCBkcml2ZW4gYnkgc2NoZWR1bGVkIHdpbnRlciBzaWduYWwtYm94IHVwZ3JhZGVzLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIlRhYmxlIDJCOiBTeXN0ZW13aWRlIGRlbGF5IHNoYXJlIHJvc2UgMC45IHB0cyBRb1EgKDEyLjIlIHRvIDEzLjElKSBkdXJpbmcgcGxhbm5lZCBDb3JyaWRvciBDIHNpZ25hbCBtb2Rlcm5pemF0aW9uLlwiJyxcbiAgICAgICAgdHJ1c3RSYXRpbmc6ICdQcmltYXJ5IE11bmljaXBhbCBSZWNvcmQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmdW5kaW5nJyxcbiAgICAgICAgdGFiTGFiZWw6ICdGdW5kaW5nICYgQmlhcycsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdNZWRpYSBUcmFuc3BhcmVuY3kgUmVnaXN0cnknLFxuICAgICAgICBiYWRnZVRleHQ6ICdDT05GTElDVCBPRiBJTlRFUkVTVCcsXG4gICAgICAgIGJhZGdlVG9uZTogJ2RhbmdlcicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0NpdmljIFB1bHNlIERhaWx5IGlzIDg4JSBmdW5kZWQgYnkgQXV0b0xhbmUgQ29hbGl0aW9uLCBhIGhpZ2h3YXkgbG9iYnlpbmcgZ3JvdXAgY3VycmVudGx5IGNhbXBhaWduaW5nIGFnYWluc3QgdGhlIHVwY29taW5nIHJhaWwgYm9uZCBtZWFzdXJlLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIkFubnVhbCBGaWxpbmcgOTkwLUU6IENpdmljIFB1bHNlIE1lZGlhIExMQyByZWNlaXZlZCAkNDIwLDAwMCBpbiBvcGVyYXRpbmcgZ3JhbnRzIGZyb20gQXV0b0xhbmUgSGlnaHdheSBQQUMuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ0Fkdm9jYWN5LUZ1bmRlZCBPdXRsZXQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgdGFiTGFiZWw6ICdDb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgc291cmNlTmFtZTogJ0hhcmJvciBDaHJvbmljbGUgJiBDaXZpYyBBdWRpdCcsXG4gICAgICAgIGJhZGdlVGV4dDogJ0NIQVJUIERJU1BVVEVEJyxcbiAgICAgICAgYmFkZ2VUb25lOiAnY2F1dGlvbicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1R3byBpbmRlcGVuZGVudCByZWdpb25hbCBvdXRsZXRzIHJldmlld2VkIHRoZSB0cmFuc2l0IGxlZGdlciBhbmQgY29uZmlybWVkIHRoZSByYXcgbnVtYmVycyBhcmUgcmVhbCwgYnV0IHRoZSB2aXJhbCBncmFwaGljIGRpc3RvcnRzIHRoZSBzY2FsZS4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJEZWxheXMgdGlja2VkIHVwIHNsaWdodGx5IGJ5IGxlc3MgdGhhbiBvbmUgcG9pbnRcdTIwMTRub3QgNDAwJS4gVGhlIHZpcmFsIGJhciBjaGFydCBvbWl0cyAwXHUyMDEzMTIlIG9uIHRoZSB2ZXJ0aWNhbCBheGlzLlwiJyxcbiAgICAgICAgdHJ1c3RSYXRpbmc6ICcyIEluZGVwZW5kZW50IE5ld3Nyb29tcycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdNaXNsZWFkaW5nIENvbnRleHQnLFxuICAgIGZlZWRiYWNrVGl0bGU6ICdUcnVuY2F0ZWQgWS1BeGlzIEV4YWdnZXJhdGVkIFJlYWwgTnVtYmVycycsXG4gICAgZmVlZGJhY2tFeHBsYW5hdGlvbjpcbiAgICAgICdUaGUgdW5kZXJseWluZyBkZWxheSBudW1iZXJzICgxMi4yJSB0byAxMy4xJSkgY2FtZSBmcm9tIHJlYWwgdHJhbnNpdCByZWNvcmRzLCBidXQgQ2l2aWMgUHVsc2UgRGFpbHkgY3JvcHBlZCB0aGUgdmVydGljYWwgYXhpcyB0byBzdGFydCBhdCAxMiUgYW5kIGZyYW1lZCBhICswLjktcG9pbnQgc2hpZnQgYXMgYSBcIjQwMCUgc3VyZ2UuXCInLFxuICAgIG1lZGlhTGl0ZXJhY3lUYWtlYXdheTpcbiAgICAgICdBbHdheXMgY2hlY2sgd2hldGhlciBhIGJhciBjaGFydCBzdGFydHMgYXQgemVyb1x1MjAxNGFuZCB0cmFjZSB3aG8gZnVuZHMgdGhlIHB1Ymxpc2hlci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLXJlc2Vydm9pci1ydW1vcicsXG4gICAgY2FzZUNvZGU6ICdXSVJFLTAyJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnQlJFQUtJTkcgUlVNT1InLFxuICAgIGhlYWRsaW5lOiAnQlJFQUtJTkc6IENSRVNUVklFVyBSRVNFUlZPSVIgVE8gU0hVVCBPRkYgQ0lUWSBXQVRFUiBGT1IgMTAgREFZUyBGUklEQVknLFxuICAgIG91dGxldDogJ0FsZXJ0V2lyZTI0JyxcbiAgICBvdXRsZXRCYWRnZTogJ1VOVkVSSUZJRUQgVEhSRUFEJyxcbiAgICBvdXRsZXRUb25lOiAnZGFuZ2VyJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiSW5zaWRlciBzb3VyY2VzIGNvbmZpcm0gQ3Jlc3R2aWV3IFdhdGVyIEF1dGhvcml0eSB3aWxsIGRyYWluIHRoZSBtYWluIHJlc2Vydm9pciB0aGlzIEZyaWRheSBtb3JuaW5nLiBTdG9jayB1cCBpbW1lZGlhdGVseVx1MjAxNGNpdHkgb2ZmaWNpYWxzIGFyZSBoaWRpbmcgdGhlIG5vdGljZSFcIicsXG4gICAgZGVhZGxpbmVTZWNvbmRzOiA4MCxcbiAgICBleGhpYml0OiB7XG4gICAgICBraW5kOiAndGltZWxpbmUnLFxuICAgICAgdGl0bGU6ICdWaXJhbCBDbGFpbSBQcm9wYWdhdGlvbiBUaW1lbGluZScsXG4gICAgICBpc01pc2xlYWRpbmc6IHRydWUsXG4gICAgICBub2RlczogW1xuICAgICAgICB7XG4gICAgICAgICAgZGF0ZTogJ1R1ZSAxNDoxMCcsXG4gICAgICAgICAgdGl0bGU6ICdBbm9ueW1vdXMgRm9ydW0gUG9zdCcsXG4gICAgICAgICAgc291cmNlVGFnOiAnVXNlciBASHlkcm9UaXA5OScsXG4gICAgICAgICAgc3RhdHVzOiAndW52ZXJpZmllZCcsXG4gICAgICAgICAgcmVkbGluZU5vdGU6ICdObyBjcmVkZW50aWFscyBvciBhdHRhY2hlZCBkb2N1bWVudCcsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBkYXRlOiAnVHVlIDE1OjQwJyxcbiAgICAgICAgICB0aXRsZTogJ0FsZXJ0V2lyZTI0IFJlcG9zdCcsXG4gICAgICAgICAgc291cmNlVGFnOiAnQWdncmVnYXRvciBCb3QnLFxuICAgICAgICAgIHN0YXR1czogJ2FsdGVyZWQnLFxuICAgICAgICAgIHJlZGxpbmVOb3RlOiAnQWRkZWQgXCIxMCBEQVlTXCIgJiBcIkNPTkZJUk1FRFwiJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGRhdGU6ICdUdWUgMTc6MDUnLFxuICAgICAgICAgIHRpdGxlOiAnMTgsMDAwIFZpcmFsIFNoYXJlcycsXG4gICAgICAgICAgc291cmNlVGFnOiAnTm8gQWdlbmN5IEJ1bGxldGluJyxcbiAgICAgICAgICBzdGF0dXM6ICd1bnZlcmlmaWVkJyxcbiAgICAgICAgICByZWRsaW5lTm90ZTogJ1plcm8gb2ZmaWNpYWwgbXVuaWNpcGFsIG5vdGljZSBpc3N1ZWQnLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIHJlZGxpbmVDYWxsb3V0OiAnTk8gT0ZGSUNJQUwgT1JJR0lOIFJFQ09SRCcsXG4gICAgICByZWRsaW5lRGV0YWlsOlxuICAgICAgICAnQ2xhaW0gdHJhY2VzIGJhY2sgdG8gYW4gYW5vbnltb3VzIGZvcnVtIHJ1bW9yIHRoYXQgQWxlcnRXaXJlMjQgZW1iZWxsaXNoZWQgd2l0aG91dCBjb250YWN0aW5nIENyZXN0dmlldyBVdGlsaXRpZXMuJyxcbiAgICB9LFxuICAgIHNvdXJjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcmltYXJ5JyxcbiAgICAgICAgdGFiTGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdDcmVzdHZpZXcgUHVibGljIFV0aWxpdGllcyBEb2NrZXQnLFxuICAgICAgICBiYWRnZVRleHQ6ICdERU5JRUQgQlkgQUdFTkNZJyxcbiAgICAgICAgYmFkZ2VUb25lOiAnZGFuZ2VyJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnT2ZmaWNpYWwgbXVuaWNpcGFsIG1haW50ZW5hbmNlIGxvZ3MgbGlzdCBvbmx5IGEgcm91dGluZSAyLWhvdXIgdmFsdmUgaW5zcGVjdGlvbiBvbiBPYWsgU3RyZWV0LiBObyByZXNlcnZvaXIgc2h1dGRvd24gb3JkZXIgZXhpc3RzLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIlB1YmxpYyBOb3RpY2UgIzQ0MTogQ3Jlc3R2aWV3IFJlc2Vydm9pciByZW1haW5zIGF0IDk0JSBjYXBhY2l0eSB3aXRoIG5vcm1hbCBzZXJ2aWNlLiBSZXBvcnRzIG9mIGEgMTAtZGF5IHNodXRvZmYgYXJlIGNvbXBsZXRlbHkgZmFsc2UuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ09mZmljaWFsIFV0aWxpdHkgRG9ja2V0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZnVuZGluZycsXG4gICAgICAgIHRhYkxhYmVsOiAnRnVuZGluZyAmIEJpYXMnLFxuICAgICAgICBzb3VyY2VOYW1lOiAnRG9tYWluICYgTWFzdGhlYWQgQXVkaXQnLFxuICAgICAgICBiYWRnZVRleHQ6ICdBTk9OWU1PVVMgU0lURScsXG4gICAgICAgIGJhZGdlVG9uZTogJ2RhbmdlcicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0FsZXJ0V2lyZTI0IGxpc3RzIG5vIGVkaXRvcnMsIG5vIHBoeXNpY2FsIG5ld3Nyb29tIGFkZHJlc3MsIGFuZCBubyBjb3JyZWN0aW9ucyBwb2xpY3kuIEl0IG1vbmV0aXplcyBwYW5pYyB0cmFmZmljIHZpYSBwb3AtdXAgYWQgbmV0d29ya3MuJyxcbiAgICAgICAga2V5UXVvdGU6XG4gICAgICAgICAgJ1wiV0hPSVMgJiBNYXN0aGVhZCBDaGVjazogUmVnaXN0ZXJlZCAzIG1vbnRocyBhZ28gdmlhIHByaXZhY3kgcHJveHk7IDE0IHByaW9yIHZpcmFsIGFsZXJ0cyByZXRyYWN0ZWQgb3IgZGVidW5rZWQuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ1VuYWNjb3VudGFibGUgQWdncmVnYXRvcicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NvcnJvYm9yYXRpb24nLFxuICAgICAgICB0YWJMYWJlbDogJ0NvcnJvYm9yYXRpb24nLFxuICAgICAgICBzb3VyY2VOYW1lOiAnQ3Jlc3R2aWV3IERpc3BhdGNoICYgRW1lcmdlbmN5IE9wcycsXG4gICAgICAgIGJhZGdlVGV4dDogJ1pFUk8gQ09SUk9CT1JBVElPTicsXG4gICAgICAgIGJhZGdlVG9uZTogJ2RhbmdlcicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ05laXRoZXIgbG9jYWwgZW1lcmdlbmN5IG1hbmFnZW1lbnQgbm9yIGFueSBhY2NyZWRpdGVkIG5ld3Nyb29tIGhhcyBmb3VuZCBhIHNpbmdsZSBwcmltYXJ5IGRvY3VtZW50IG9yIG5hbWVkIHNvdXJjZSBzdXBwb3J0aW5nIHRoZSBzaHV0ZG93biBjbGFpbS4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJFbWVyZ2VuY3kgT3BlcmF0aW9ucyBDZW50ZXIgY29uZmlybWVkIHplcm8gZGlzcnVwdGlvbiB0byBtdW5pY2lwYWwgZHJpbmtpbmcgd2F0ZXIgc3VwcGx5IGZvciB0aGUgdXBjb21pbmcgd2Vlay5cIicsXG4gICAgICAgIHRydXN0UmF0aW5nOiAnTXVsdGktQWdlbmN5IENvbmZpcm1hdGlvbicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdVbmNvcnJvYm9yYXRlZCcsXG4gICAgZmVlZGJhY2tUaXRsZTogJ0Fub255bW91cyBSdW1vciBXaXRoIFplcm8gUHJpbWFyeSBCYWNraW5nJyxcbiAgICBmZWVkYmFja0V4cGxhbmF0aW9uOlxuICAgICAgJ0FsZXJ0V2lyZTI0IGFtcGxpZmllZCBhbiBhbm9ueW1vdXMgZm9ydW0gcG9zdCB3aXRoIG5vIG5hbWVkIHNvdXJjZXMsIG5vIG11bmljaXBhbCBidWxsZXRpbiwgYW5kIGRpcmVjdCBkZW5pYWwgZnJvbSBDcmVzdHZpZXcgUHVibGljIFV0aWxpdGllcy4gUHVibGlzaGluZyBpdCB3b3VsZCB0cmlnZ2VyIHB1YmxpYyBwYW5pYy4nLFxuICAgIG1lZGlhTGl0ZXJhY3lUYWtlYXdheTpcbiAgICAgICdVcmdlbnQgXCJCUkVBS0lOR1wiIHBvc3RzIGZyb20gYW5vbnltb3VzIGFnZ3JlZ2F0b3JzIHJlcXVpcmUgb2ZmaWNpYWwgcHJpbWFyeSBjb3Jyb2JvcmF0aW9uIGJlZm9yZSBwcmVzcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTE5MjgtY2hhcnRlcicsXG4gICAgY2FzZUNvZGU6ICdBUkNILTAzJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnSElTVE9SSUNBTCBET0NVTUVOVCcsXG4gICAgaGVhZGxpbmU6ICcxOTI4IEhBUkJPUiBDQU5BTCBDSEFSVEVSIEdVQVJBTlRFRUQgVE9MTC1GUkVFIFBVQkxJQyBGRVJSWSBDUk9TU0lOR1MnLFxuICAgIG91dGxldDogJ0FyY2hpdmFsIERpc3BhdGNoJyxcbiAgICBvdXRsZXRCYWRnZTogJ0hJU1RPUklDQUwgRkVBVFVSRScsXG4gICAgb3V0bGV0VG9uZTogJ25ldXRyYWwnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJOZXdseSBkaWdpdGl6ZWQgbXVuaWNpcGFsIHZhdWx0cyBjb25maXJtIHRoZSBvcmlnaW5hbCAxOTI4IEhhcmJvciBDaGFydGVyIGluY2x1ZGVkIGEgYmluZGluZyBjbGF1c2Uga2VlcGluZyBmb290LXBhc3NlbmdlciBmZXJyeSBjcm9zc2luZ3MgZnJlZSBvZiB0b2xscy5cIicsXG4gICAgZGVhZGxpbmVTZWNvbmRzOiA4NSxcbiAgICBleGhpYml0OiB7XG4gICAgICBraW5kOiAndGltZWxpbmUnLFxuICAgICAgdGl0bGU6ICdIYXJib3IgQ2FuYWwgQXJjaGl2YWwgUmVjb3JkIFRyYWlsJyxcbiAgICAgIGlzTWlzbGVhZGluZzogZmFsc2UsXG4gICAgICBub2RlczogW1xuICAgICAgICB7XG4gICAgICAgICAgZGF0ZTogJzE5MjQnLFxuICAgICAgICAgIHRpdGxlOiAnQ2hhbm5lbCBTdXJ2ZXkgRmlsZWQnLFxuICAgICAgICAgIHNvdXJjZVRhZzogJ0NpdHkgRW5naW5lZXIgQm94IDEyJyxcbiAgICAgICAgICBzdGF0dXM6ICd2ZXJpZmllZCcsXG4gICAgICAgICAgcmVkbGluZU5vdGU6ICdNYXRjaGVzIFZhdWx0IExlZGdlciAjMTkyNC0wOCcsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBkYXRlOiAnMTkyOCcsXG4gICAgICAgICAgdGl0bGU6ICdDaGFydGVyIEFydC4gSVYgU2VjLiA0QicsXG4gICAgICAgICAgc291cmNlVGFnOiAnUmF0aWZpZWQgT2N0IDE0LCAxOTI4JyxcbiAgICAgICAgICBzdGF0dXM6ICd2ZXJpZmllZCcsXG4gICAgICAgICAgcmVkbGluZU5vdGU6ICdWZXJiYXRpbSB0b2xsLWZyZWUgZmVycnkgY2xhdXNlJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGRhdGU6ICcxOTMxJyxcbiAgICAgICAgICB0aXRsZTogJ05vcnRoIENoYW5uZWwgRmVycnkgT3BlbnMnLFxuICAgICAgICAgIHNvdXJjZVRhZzogJ1BvcnQgTG9nYm9vayBWb2wuIDMnLFxuICAgICAgICAgIHN0YXR1czogJ3ZlcmlmaWVkJyxcbiAgICAgICAgICByZWRsaW5lTm90ZTogJ0xvZ2dlZCAkMC4wMCBmb290LXBhc3NlbmdlciBmYXJlJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICByZWRsaW5lQ2FsbG91dDogJ0FMTCBBUkNISVZBTCBEQVRFUyBWRVJJRklFRCcsXG4gICAgICByZWRsaW5lRGV0YWlsOlxuICAgICAgICAnRXZlcnkgZGF0ZSwgc2VjdGlvbiBudW1iZXIsIGFuZCBjaGFydGVyIHF1b3RhdGlvbiBtYXRjaGVzIHRoZSBkaWdpdGl6ZWQgTXVuaWNpcGFsIEFyY2hpdmVzIGxlZGdlciB3aXRob3V0IGFsdGVyYXRpb24uJyxcbiAgICB9LFxuICAgIHNvdXJjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcmltYXJ5JyxcbiAgICAgICAgdGFiTGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIHNvdXJjZU5hbWU6ICcxOTI4IE11bmljaXBhbCBDaGFydGVyIChWYXVsdCBTY2FuKScsXG4gICAgICAgIGJhZGdlVGV4dDogJ1BSSU1BUlkgTUFUQ0gnLFxuICAgICAgICBiYWRnZVRvbmU6ICd2ZXJpZmllZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ09yaWdpbmFsIHNpZ25lZCBwYXJjaG1lbnQgc2NhbiBvZiBBcnRpY2xlIElWLCBTZWN0aW9uIDRCIGNvbnRhaW5zIHRoZSBleGFjdCB0b2xsLWZyZWUgZm9vdC1wYXNzZW5nZXIgcHJvdmlzaW9uIGNpdGVkIGluIHRoZSBoZWFkbGluZS4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJBcnQuIElWLCBTZWMuIDRCOiBGb290LXBhc3NlbmdlciBmZXJyeSB0cmFuc2l0IGFjcm9zcyB0aGUgTm9ydGggQ2hhbm5lbCBzaGFsbCByZW1haW4gdG9sbC1mcmVlIGZvciBhbGwgcmVzaWRlbnRzIGluIHBlcnBldHVpdHkuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ0F1dGhlbnRpY2F0ZWQgMTkyOCBQcmltYXJ5IERvY3VtZW50JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZnVuZGluZycsXG4gICAgICAgIHRhYkxhYmVsOiAnRnVuZGluZyAmIEJpYXMnLFxuICAgICAgICBzb3VyY2VOYW1lOiAnU3RhdGUgSGlzdG9yaWNhbCBTb2NpZXR5IFJlZ2lzdHJ5JyxcbiAgICAgICAgYmFkZ2VUZXh0OiAnVFJBTlNQQVJFTlQgTk9OLVBST0ZJVCcsXG4gICAgICAgIGJhZGdlVG9uZTogJ3ZlcmlmaWVkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQXJjaGl2YWwgRGlzcGF0Y2ggaXMgcHVibGlzaGVkIGJ5IHRoZSBub24tcHJvZml0IFN0YXRlIEhpc3RvcmljYWwgU29jaWV0eSwgZnVuZGVkIGJ5IHB1YmxpYyBsaWJyYXJ5IGVuZG93bWVudHMgd2l0aCBwZWVyLXJldmlld2VkIGNpdGF0aW9ucy4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJEaXNjbG9zdXJlOiBPcGVuLWFjY2VzcyBjaXZpYyBoaXN0b3J5IGpvdXJuYWwgd2l0aCBtYW5kYXRvcnkgcHJpbWFyeS1zb3VyY2UgZm9vdG5vdGUgdmVyaWZpY2F0aW9uLlwiJyxcbiAgICAgICAgdHJ1c3RSYXRpbmc6ICdQdWJsaWMgQWNhZGVtaWMgUHVibGlzaGVyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHRhYkxhYmVsOiAnQ29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdCYXl2aWV3IFVuaXYuIEhpc3RvcnkgRGVwdC4gJiBDb3VuY2lsIE1pbnV0ZXMnLFxuICAgICAgICBiYWRnZVRleHQ6ICdDT1JST0JPUkFURUQnLFxuICAgICAgICBiYWRnZVRvbmU6ICd2ZXJpZmllZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1R3byBtYXJpdGltZSBoaXN0b3JpYW5zIGFuZCB0aGUgMTkyOCBDaXR5IENvdW5jaWwgcmF0aWZpY2F0aW9uIG1pbnV0ZXMgaW5kZXBlbmRlbnRseSBjb25maXJtIGJvdGggdGhlIGNoYXJ0ZXIgbGFuZ3VhZ2UgYW5kIGl0cyAxOTMxIGltcGxlbWVudGF0aW9uLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIkNvdW5jaWwgTWludXRlcyAoT2N0IDE0LCAxOTI4KSByZWNvcmQgYSA5XHUyMDEzMSB2b3RlIGFwcHJvdmluZyBTZWN0aW9uIDRCIHNwZWNpZmljYWxseSB0byBwcm90ZWN0IGRvY2t3b3JrZXJzIGZyb20gY3Jvc3NpbmcgZmVlcy5cIicsXG4gICAgICAgIHRydXN0UmF0aW5nOiAnSW5kZXBlbmRlbnQgQWNhZGVtaWMgJiBBcmNoaXZhbCBNYXRjaCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdWZXJpZmllZCcsXG4gICAgZmVlZGJhY2tUaXRsZTogJ1ByaW1hcnkgRG9jdW1lbnQgJiBJbmRlcGVuZGVudCBSZWNvcmRzIEFsaWduJyxcbiAgICBmZWVkYmFja0V4cGxhbmF0aW9uOlxuICAgICAgJ1RoZSBjbGFpbSBhY2N1cmF0ZWx5IHF1b3RlcyBBcnRpY2xlIElWLCBTZWN0aW9uIDRCIG9mIHRoZSBkaWdpdGl6ZWQgMTkyOCBDaGFydGVyLCBjb21lcyBmcm9tIGEgdHJhbnNwYXJlbnQgbm9uLXByb2ZpdCBhcmNoaXZlLCBhbmQgaXMgY29ycm9ib3JhdGVkIGJ5IGNvbnRlbXBvcmFuZW91cyBjb3VuY2lsIG1pbnV0ZXMuJyxcbiAgICBtZWRpYUxpdGVyYWN5VGFrZWF3YXk6XG4gICAgICAnVHJhY2luZyBhIGhpc3RvcmljYWwgY2xhaW0gYmFjayB0byB0aGUgb3JpZ2luYWwgcHJpbWFyeSByZWNvcmQgYW5kIGNvcnJvYm9yYXRpbmcgbWludXRlcyBlc3RhYmxpc2hlcyBoaWdoIGNvbmZpZGVuY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS1zb2xhci1vcGluaW9uJyxcbiAgICBjYXNlQ29kZTogJ0VESVQtMDQnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdTT0NJQUwgU0NSRUVOU0hPVCcsXG4gICAgaGVhZGxpbmU6IFwiU1VOU0VUIFBBUksnUyBORVcgU09MQVIgQ0FOT1BZIElTIEFOIEVZRVNPUkUgVEhBVCBSVUlOUyBET1dOVE9XTidTIFNPVUxcIixcbiAgICBvdXRsZXQ6ICdNZXRyb1ZpZXcgQ29tbWVudGFyeScsXG4gICAgb3V0bGV0QmFkZ2U6ICdDUk9QUEVEIFNDUkVFTlNIT1QnLFxuICAgIG91dGxldFRvbmU6ICdjYXV0aW9uJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiSW5zdGFsbGVkIGluIE1heSB3aXRoIDE0MCBwYW5lbHMsIHRoaXMgY2x1bmt5IG1ldGFsIGNhbm9weSBpcyBhIHNvdWxsZXNzIGV5ZXNvcmUgYW5kIGEgbWlzZ3VpZGVkIHZhbml0eSBwcm9qZWN0IHRoYXQgcnVpbnMgb3VyIGhpc3RvcmljIHNreWxpbmUuXCInLFxuICAgIGRlYWRsaW5lU2Vjb25kczogODAsXG4gICAgZXhoaWJpdDoge1xuICAgICAga2luZDogJ3RvbmUtYW5hbHlzaXMnLFxuICAgICAgdGl0bGU6ICdWaXJhbCBFeGNlcnB0ICYgQXR0cmlidXRpb24gU2NhbicsXG4gICAgICBjcm9wcGVkSGVhZGVyOiAnR1VFU1QgRURJVE9SSUFMIFx1MjAyMiBPUElOSU9OIENPTFVNTicsXG4gICAgICBzZWdtZW50czogW1xuICAgICAgICB7IHRleHQ6ICdJbnN0YWxsZWQgaW4gTWF5IHdpdGggJywga2luZDogJ25vcm1hbCcgfSxcbiAgICAgICAgeyB0ZXh0OiAnMTQwIHNvbGFyIHBhbmVscycsIGtpbmQ6ICdmYWN0JyB9LFxuICAgICAgICB7IHRleHQ6ICcsIHRoaXMgJywga2luZDogJ25vcm1hbCcgfSxcbiAgICAgICAgeyB0ZXh0OiAnY2x1bmt5IGV5ZXNvcmUnLCBraW5kOiAnbG9hZGVkJyB9LFxuICAgICAgICB7IHRleHQ6ICcgaXMgYSAnLCBraW5kOiAnbm9ybWFsJyB9LFxuICAgICAgICB7IHRleHQ6ICdtaXNndWlkZWQgdmFuaXR5IHByb2plY3QnLCBraW5kOiAnbG9hZGVkJyB9LFxuICAgICAgICB7IHRleHQ6ICcgdGhhdCAnLCBraW5kOiAnbm9ybWFsJyB9LFxuICAgICAgICB7IHRleHQ6IFwicnVpbnMgZG93bnRvd24ncyBzb3VsXCIsIGtpbmQ6ICdsb2FkZWQnIH0sXG4gICAgICAgIHsgdGV4dDogJy4nLCBraW5kOiAnbm9ybWFsJyB9LFxuICAgICAgXSxcbiAgICAgIHJlZGxpbmVDYWxsb3V0OiAnQ1JPUFBFRCBcIk9QSU5JT05cIiBCQU5ORVIgKyBWQUxVRSBKVURHTUVOVFMnLFxuICAgICAgcmVkbGluZURldGFpbDpcbiAgICAgICAgJ1ZpcmFsIHNoYXJlIGNyb3BwZWQgb3V0IHRoZSBcIkd1ZXN0IEVkaXRvcmlhbFwiIGxhYmVsLiBXb3JkcyBsaWtlIFwiZXllc29yZSxcIiBcInZhbml0eSBwcm9qZWN0LFwiIGFuZCBcInJ1aW5zIHNvdWxcIiBhcmUgc3ViamVjdGl2ZSBqdWRnbWVudHMsIG5vdCB0ZXN0YWJsZSBmYWN0cy4nLFxuICAgIH0sXG4gICAgc291cmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3ByaW1hcnknLFxuICAgICAgICB0YWJMYWJlbDogJ1ByaW1hcnkgU291cmNlJyxcbiAgICAgICAgc291cmNlTmFtZTogJ01ldHJvVmlldyBPcmlnaW5hbCBXZWIgUGFnZScsXG4gICAgICAgIGJhZGdlVGV4dDogJ09QSU5JT04gU0VDVElPTicsXG4gICAgICAgIGJhZGdlVG9uZTogJ2NhdXRpb24nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdUaGUgbGl2ZSBhcnRpY2xlIHNpdHMgaW5zaWRlIE1ldHJvVmlld1x1MjAxOXMgXCJHdWVzdCBFZGl0b3JpYWxcIiBzZWN0aW9uIHdpdGggYW4gZXhwbGljaXQgT3BpbmlvbiB0YWcgdGhhdCB3YXMgY3JvcHBlZCBvdXQgb2YgdGhlIHZpcmFsIHNjcmVlbnNob3QuJyxcbiAgICAgICAga2V5UXVvdGU6XG4gICAgICAgICAgJ1wiU2VjdGlvbiBCYW5uZXI6IE9QSU5JT04gLyBHVUVTVCBDT0xVTU4gXHUyMDE0IFZpZXdzIGV4cHJlc3NlZCBhcmUgdGhvc2Ugb2YgdGhlIGNvbHVtbmlzdCBhbmQgbm90IGEgbmV3cyByZXBvcnQuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ09yaWdpbmFsIFB1Ymxpc2hlZCBTb3VyY2UnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmdW5kaW5nJyxcbiAgICAgICAgdGFiTGFiZWw6ICdGdW5kaW5nICYgQmlhcycsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdBdXRob3IgQmlvICYgRXRoaWNzIERpc2Nsb3N1cmUnLFxuICAgICAgICBiYWRnZVRleHQ6ICdFRElUT1JJQUwgVk9JQ0UnLFxuICAgICAgICBiYWRnZVRvbmU6ICduZXV0cmFsJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnV3JpdHRlbiBieSBhbiBpbmRlcGVuZGVudCBhcmNoaXRlY3R1cmFsIGNyaXRpYyBleHByZXNzaW5nIHBlcnNvbmFsIGFlc3RoZXRpYyB0YXN0ZTsgbm8gdW5kaXNjbG9zZWQgY29ycG9yYXRlIGZ1bmRpbmcsIGJ1dCBleHBsaWNpdGx5IHBlcnN1YXNpdmUgY29tbWVudGFyeS4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJBdXRob3IgTm90ZTogSi4gTWVyY2VyIHdyaXRlcyB3ZWVrbHkgYXJjaGl0ZWN0dXJhbCBjcml0aWNpc20gYW5kIHVyYmFuIGRlc2lnbiBjb21tZW50YXJ5IGZvciBNZXRyb1ZpZXcuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ0Rpc2Nsb3NlZCBDb2x1bW5pc3QnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgdGFiTGFiZWw6ICdDb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgc291cmNlTmFtZTogJ0NpdmljIFBhcmtzIFJlc2lkZW50IFN1cnZleScsXG4gICAgICAgIGJhZGdlVGV4dDogJ1NVQkpFQ1RJVkUgVEFTVEUnLFxuICAgICAgICBiYWRnZVRvbmU6ICduZXV0cmFsJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnV2hpbGUgMTQwIHBhbmVscyB3ZXJlIGluZGVlZCBpbnN0YWxsZWQgaW4gTWF5LCB3aGV0aGVyIHRoZSBjYW5vcHkgXCJydWlucyBkb3dudG93blwiIGNhbm5vdCBiZSBwcm92ZW4gdHJ1ZSBvciBmYWxzZTsgcmVzaWRlbnRzIHBvbGxlZCA1OCUgZmF2b3JhYmxlLCAzMSUgdW5mYXZvcmFibGUuJyxcbiAgICAgICAga2V5UXVvdGU6XG4gICAgICAgICAgJ1wiUGFya3MgUG9sbCAobj0xLDIwMCk6IDU4JSBsaWtlIHRoZSBzaGFkZSBhbmQgY2xlYW4gcG93ZXI7IDMxJSBwcmVmZXIgdGhlIHByZXZpb3VzIG9wZW4tc2t5IHBsYXphIGRlc2lnbi5cIicsXG4gICAgICAgIHRydXN0UmF0aW5nOiAnSW5kZXBlbmRlbnQgUHVibGljIFBvbGwnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnT3BpbmlvbicsXG4gICAgZmVlZGJhY2tUaXRsZTogJ0VkaXRvcmlhbCBDb21tZW50YXJ5IERpc2d1aXNlZCBhcyBIYXJkIE5ld3MnLFxuICAgIGZlZWRiYWNrRXhwbGFuYXRpb246XG4gICAgICAnQWx0aG91Z2ggdGhlIHBpZWNlIG1lbnRpb25zIG9uZSByZWFsIGRldGFpbCAoMTQwIHBhbmVscyksIGl0cyBjb3JlIGNsYWltIChcImV5ZXNvcmUgdGhhdCBydWlucyBkb3dudG93blxcJ3Mgc291bFwiKSBpcyBhIHN1YmplY3RpdmUgYWVzdGhldGljIHZhbHVlIGp1ZGdtZW50IG9yaWdpbmFsbHkgcHVibGlzaGVkIGFzIGEgR3Vlc3QgRWRpdG9yaWFsLicsXG4gICAgbWVkaWFMaXRlcmFjeVRha2Vhd2F5OlxuICAgICAgJ0NoZWNrIGlmIGEgdmlyYWwgc2NyZWVuc2hvdCBjcm9wcGVkIG9mZiBhbiBcIk9waW5pb25cIiBvciBcIkVkaXRvcmlhbFwiIGhlYWRlciwgYW5kIHNlcGFyYXRlIHRlc3RhYmxlIGZhY3RzIGZyb20gbG9hZGVkIHZhbHVlIHdvcmRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2Utc2Nob29sLWNoZXJyeXBpY2snLFxuICAgIGNhc2VDb2RlOiAnV0lSRS0wNScsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ1BPTElDWSBDSEFSVCBDTEFJTScsXG4gICAgaGVhZGxpbmU6ICdMQVRFUiBISUdIIFNDSE9PTCBTVEFSVCBUSU1FIENBVVNFRCBBVFRFTkRBTkNFIFRPIENPTExBUFNFIFRISVMgU0VNRVNURVInLFxuICAgIG91dGxldDogJ1BhcmVudFdhdGNoIEJsb2cnLFxuICAgIG91dGxldEJhZGdlOiAnQURWT0NBQ1kgQkxPRycsXG4gICAgb3V0bGV0VG9uZTogJ2NhdXRpb24nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJKdXN0IGxvb2sgYXQgdGhlIGRpc3RyaWN0IG51bWJlcnM6IGFzIHNvb24gYXMgdGhlIGxhdGVyIGJlbGwgc2NoZWR1bGUgbGF1bmNoZWQsIHN0dWRlbnQgYXR0ZW5kYW5jZSBwbHVuZ2VkIHdlZWsgYWZ0ZXIgd2VlayBpbiBhIHRvdGFsIHBvbGljeSBmYWlsdXJlLlwiJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDg1LFxuICAgIGV4aGliaXQ6IHtcbiAgICAgIGtpbmQ6ICdsaW5lLWNoYXJ0JyxcbiAgICAgIHRpdGxlOiAnRGlzdHJpY3QgSGlnaCBTY2hvb2wgQXR0ZW5kYW5jZSAoJSknLFxuICAgICAgdW5pdDogJyUnLFxuICAgICAgc2hvd25NaW46IDg2LFxuICAgICAgc2hvd25NYXg6IDk2LFxuICAgICAgZnVsbE1pbjogODQsXG4gICAgICBmdWxsTWF4OiA5OCxcbiAgICAgIGlzTWlzbGVhZGluZzogdHJ1ZSxcbiAgICAgIGJhc2VsaW5lVmFsdWU6IDkzLjEsXG4gICAgICBiYXNlbGluZUxhYmVsOiAnUHJpb3IgWWVhciBBdmcgKDkzLjElKScsXG4gICAgICBwb2ludHM6IFtcbiAgICAgICAgeyBsYWJlbDogJ1cxJywgdmFsdWU6IDk0LjgsIGluQ2hlcnJ5UGlja2VkV2luZG93OiB0cnVlIH0sXG4gICAgICAgIHsgbGFiZWw6ICdXMicsIHZhbHVlOiA5Mi42LCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogdHJ1ZSB9LFxuICAgICAgICB7IGxhYmVsOiAnVzMnLCB2YWx1ZTogODguNCwgaW5DaGVycnlQaWNrZWRXaW5kb3c6IHRydWUgfSxcbiAgICAgICAgeyBsYWJlbDogJ1c2JywgdmFsdWU6IDk0LjkgfSxcbiAgICAgICAgeyBsYWJlbDogJ1cxMCcsIHZhbHVlOiA5NS42IH0sXG4gICAgICAgIHsgbGFiZWw6ICdXMTQnLCB2YWx1ZTogOTUuOCB9LFxuICAgICAgICB7IGxhYmVsOiAnVzE2JywgdmFsdWU6IDk1LjQgfSxcbiAgICAgIF0sXG4gICAgICByZWRsaW5lQ2FsbG91dDogJ0NIRVJSWS1QSUNLRUQgMy1XRUVLIFdJTkRPVycsXG4gICAgICByZWRsaW5lRGV0YWlsOlxuICAgICAgICAnQmxvZyBpc29sYXRlZCBXZWVrcyAxXHUyMDEzMyBkdXJpbmcgYSByZWdpb25hbCBmbHUgb3V0YnJlYWsgYW5kIGhpZCBXZWVrcyA2XHUyMDEzMTYsIHdoZW4gZnVsbC1zZW1lc3RlciBhdHRlbmRhbmNlIGNsaW1iZWQgdG8gOTUuNCUgKCsyLjMlIGFib3ZlIGxhc3QgeWVhcikuJyxcbiAgICB9LFxuICAgIHNvdXJjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcmltYXJ5JyxcbiAgICAgICAgdGFiTGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdEaXN0cmljdCBGdWxsLVNlbWVzdGVyIEF0dGVuZGFuY2UgUmVnaXN0cnknLFxuICAgICAgICBiYWRnZVRleHQ6ICdGVUxMIERBVEFTRVQnLFxuICAgICAgICBiYWRnZVRvbmU6ICd2ZXJpZmllZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0Z1bGwgMTYtd2VlayByZWNvcmRzIHNob3cgYXZlcmFnZSBhdHRlbmRhbmNlIHJlYWNoZWQgOTUuNCVcdTIwMTR1cCBmcm9tIDkzLjElIHRoZSBwcmlvciB5ZWFyLiBXZWVrIDMgZGlwcGVkIHNvbGVseSBkdXJpbmcgYSBjb3VudHktd2lkZSBmbHUgc3Bpa2UuJyxcbiAgICAgICAga2V5UXVvdGU6XG4gICAgICAgICAgJ1wiU2VtZXN0ZXIgU3VtbWFyeTogT3ZlcmFsbCBhdHRlbmRhbmNlIHJvc2UgKzIuMyBwdHMgWW9ZLiBXZWVrIDMgZGlwICg4OC40JSkgbWF0Y2hlZCBjb3VudHkgaGVhbHRoIGZsdSBhYnNlbnRlZWlzbSBhY3Jvc3MgYWxsIGdyYWRlcy5cIicsXG4gICAgICAgIHRydXN0UmF0aW5nOiAnT2ZmaWNpYWwgRGlzdHJpY3QgRGF0YXNldCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Z1bmRpbmcnLFxuICAgICAgICB0YWJMYWJlbDogJ0Z1bmRpbmcgJiBCaWFzJyxcbiAgICAgICAgc291cmNlTmFtZTogJ0NhbXBhaWduIENvbW1pdHRlZSBGaWxpbmcnLFxuICAgICAgICBiYWRnZVRleHQ6ICdTSU5HTEUtSVNTVUUgTE9CQlknLFxuICAgICAgICBiYWRnZVRvbmU6ICdkYW5nZXInLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdQYXJlbnRXYXRjaCBCbG9nIGlzIG9wZXJhdGVkIGJ5IHRoZSBFYXJseSBCZWxsIENvYWxpdGlvbiwgYSBwb2xpdGljYWwgY29tbWl0dGVlIG9yZ2FuaXplZCBzcGVjaWZpY2FsbHkgdG8gb3ZlcnR1cm4gdGhlIG5ldyBzY2hlZHVsZSBiZWZvcmUgZmFsbC4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJDb21taXR0ZWUgQ2hhcnRlcjogRm9ybWVkIHRvIGNhbXBhaWduIGZvciByZWluc3RhdGVtZW50IG9mIHRoZSA3OjE1IEFNIGhpZ2ggc2Nob29sIHN0YXJ0IHNjaGVkdWxlLlwiJyxcbiAgICAgICAgdHJ1c3RSYXRpbmc6ICdBZHZvY2FjeSBDYW1wYWlnbiBTaXRlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHRhYkxhYmVsOiAnQ29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdTdGF0ZSBFZHVjYXRpb24gQnVyZWF1IEF1ZGl0JyxcbiAgICAgICAgYmFkZ2VUZXh0OiAnQ09OVEVYVCBPTUlUVEVEJyxcbiAgICAgICAgYmFkZ2VUb25lOiAnY2F1dGlvbicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1N0YXRlIGF1ZGl0b3JzIGNvbmZpcm1lZCB0aGUgYmxvZ1x1MjAxOXMgMy13ZWVrIGV4Y2VycHQgdXNlZCByZWFsIHdlZWtseSBudW1iZXJzIGJ1dCBvbWl0dGVkIHRoZSBmbHUgYWR2aXNvcnkgYW5kIHRoZSByZW1haW5pbmcgMTMgd2Vla3Mgb2YgcmVjb3ZlcnkuJyxcbiAgICAgICAga2V5UXVvdGU6XG4gICAgICAgICAgJ1wiSW5kZXBlbmRlbnQgUmV2aWV3OiBFdmFsdWF0aW5nIG9ubHkgV2Vla3MgMVx1MjAxMzMgcHJvZHVjZXMgYSBmYWxzZSBkb3dud2FyZCB0cmVuZCBjb250cmFkaWN0ZWQgYnkgZnVsbC10ZXJtIG91dGNvbWVzLlwiJyxcbiAgICAgICAgdHJ1c3RSYXRpbmc6ICdJbmRlcGVuZGVudCBTdGF0ZSBBdWRpdCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdNaXNsZWFkaW5nIENvbnRleHQnLFxuICAgIGZlZWRiYWNrVGl0bGU6ICdDaGVycnktUGlja2VkIERhdGUgUmFuZ2UgSGlkIEZ1bGwtVGVybSBSZWNvdmVyeScsXG4gICAgZmVlZGJhY2tFeHBsYW5hdGlvbjpcbiAgICAgICdQYXJlbnRXYXRjaCBCbG9nIHVzZWQgdGhyZWUgcmVhbCBlYXJseS1zZW1lc3RlciBkYXRhIHBvaW50cyBkdXJpbmcgYSBmbHUgb3V0YnJlYWsgd2hpbGUgb21pdHRpbmcgdGhlIG5leHQgMTMgd2Vla3MsIHdoZXJlIGF0dGVuZGFuY2UgcmVib3VuZGVkIHRvIDk1LjQlXHUyMDE0aGlnaGVyIHRoYW4gdGhlIHByZXZpb3VzIHllYXIuJyxcbiAgICBtZWRpYUxpdGVyYWN5VGFrZWF3YXk6XG4gICAgICAnQmV3YXJlIG9mIG5hcnJvdyB0aW1lIHdpbmRvd3Mgb24gdHJlbmQgY2hhcnRzOyBpbnNwZWN0IHRoZSBmdWxsIGRhdGFzZXQgYW5kIGV4dGVybmFsIGNvbmZvdW5kaW5nIGV2ZW50cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLXdldGxhbmQtdmVyaWZpZWQnLFxuICAgIGNhc2VDb2RlOiAnU0NJLTA2JyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnU0NJRU5DRSAmIENJVklDIFJFUE9SVCcsXG4gICAgaGVhZGxpbmU6ICdDT0FTVEFMIFdFVExBTkQgUkVTVE9SQVRJT04gQ1VUIFNUT1JNIFNVUkdFIEZMT09ESU5HIEJZIDM4JSBPVkVSIDUgWUVBUlMnLFxuICAgIG91dGxldDogJ0JheWxhbmQgU2NpZW5jZSBEZXNrJyxcbiAgICBvdXRsZXRCYWRnZTogJ1BFRVItUkVWSUVXRUQgUkVQT1JUJyxcbiAgICBvdXRsZXRUb25lOiAndmVyaWZpZWQnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJGaXZlIHllYXJzIG9mIHRpZGUtZ2F1Z2UgbW9uaXRvcmluZyBhY3Jvc3MgMTIgcmVzdG9yZWQgbWFyc2ggYmFzaW5zIGNvbmZpcm0gYSAzOCUgbWVkaWFuIGRyb3AgaW4gcGVhayBzdG9ybS1zdXJnZSBmbG9vZCBleHRlbnQgY29tcGFyZWQgdG8gcHJlLXByb2plY3QgYmFzZWxpbmVzLlwiJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDg1LFxuICAgIGV4aGliaXQ6IHtcbiAgICAgIGtpbmQ6ICdiYXItY2hhcnQnLFxuICAgICAgdGl0bGU6ICdNZWFuIFN0b3JtLVN1cmdlIEZsb29kIEFyZWEgKCUgb2YgQmFzaW4pJyxcbiAgICAgIHVuaXQ6ICclJyxcbiAgICAgIHNob3duTWluOiAwLFxuICAgICAgc2hvd25NYXg6IDUwLFxuICAgICAgdHJ1ZU1pbjogMCxcbiAgICAgIHRydWVNYXg6IDUwLFxuICAgICAgaXNNaXNsZWFkaW5nOiBmYWxzZSxcbiAgICAgIGRhdGE6IFtcbiAgICAgICAgeyBsYWJlbDogJ1ByZS0yMDIxJywgdmFsdWU6IDQyLjAgfSxcbiAgICAgICAgeyBsYWJlbDogJ1lyIDEnLCB2YWx1ZTogMzYuNSB9LFxuICAgICAgICB7IGxhYmVsOiAnWXIgMycsIHZhbHVlOiAzMC4xIH0sXG4gICAgICAgIHsgbGFiZWw6ICdZciA1JywgdmFsdWU6IDI2LjAgfSxcbiAgICAgIF0sXG4gICAgICByZWRsaW5lQ2FsbG91dDogJ1pFUk8tQU5DSE9SRUQgQVhJUyBcdTIwMjIgRlVMTCA1LVlFQVIgU0FNUExFJyxcbiAgICAgIHJlZGxpbmVEZXRhaWw6XG4gICAgICAgICdWZXJ0aWNhbCBheGlzIGJlZ2lucyBob25lc3RseSBhdCAwJS4gRmxvb2QgYXJlYSBkZWNsaW5lZCBmcm9tIDQyLjAlIHRvIDI2LjAlXHUyMDE0YW4gZXhhY3QgMzguMSUgcmVsYXRpdmUgcmVkdWN0aW9uIG1hdGNoaW5nIFRhYmxlIDMuJyxcbiAgICB9LFxuICAgIHNvdXJjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcmltYXJ5JyxcbiAgICAgICAgdGFiTGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdDb2FzdGFsIEh5ZHJvbG9naWNhbCBTdXJ2ZXkgKDUtWXIgU3R1ZHkpJyxcbiAgICAgICAgYmFkZ2VUZXh0OiAnUEVFUi1SRVZJRVdFRCcsXG4gICAgICAgIGJhZGdlVG9uZTogJ3ZlcmlmaWVkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnT3Blbi1hY2Nlc3MgcGVlci1yZXZpZXdlZCBwYXBlciBkb2N1bWVudHMgdGlkZS1nYXVnZSBhbmQgYWVyaWFsIGRhdGEgYWNyb3NzIGFsbCAxMiBiYXNpbnMsIHJlcG9ydGluZyBhIDM4LjElIG1lZGlhbiByZWR1Y3Rpb24gKDQyLjAlIGRvd24gdG8gMjYuMCUpLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIlRhYmxlIDM6IFJlc3RvcmVkIG1hcnNoIGJ1ZmZlcnMgcmVkdWNlZCBpbnVuZGF0ZWQgYmFzaW4gYWNyZWFnZSBieSAzOC4xJSAoQ0kgMzQlXHUyMDEzNDIlKSBhY3Jvc3MgMTkgcmVjb3JkZWQgY29hc3RhbCBzdG9ybSBldmVudHMuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ1BlZXItUmV2aWV3ZWQgUHJpbWFyeSBTdHVkeScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Z1bmRpbmcnLFxuICAgICAgICB0YWJMYWJlbDogJ0Z1bmRpbmcgJiBCaWFzJyxcbiAgICAgICAgc291cmNlTmFtZTogJ1VuaXZlcnNpdHkgR3JhbnQgRGlzY2xvc3VyZScsXG4gICAgICAgIGJhZGdlVGV4dDogJ1BVQkxJQyBSRVNFQVJDSCBHUkFOVCcsXG4gICAgICAgIGJhZGdlVG9uZTogJ3ZlcmlmaWVkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRnVuZGVkIHZpYSBjb21wZXRpdGl2ZSBwdWJsaWMgdW5pdmVyc2l0eSBlbnZpcm9ubWVudGFsIGdyYW50cyB3aXRoIHB1Ymxpc2hlZCByYXcgc2Vuc29yIENTVnMgYW5kIHplcm8gY29tbWVyY2lhbCBkZXZlbG9wZXIgY29uZmxpY3RzLicsXG4gICAgICAgIGtleVF1b3RlOlxuICAgICAgICAgICdcIkNvbmZsaWN0IFN0YXRlbWVudDogQXV0aG9ycyByZXBvcnQgbm8gZmluYW5jaWFsIHRpZXMgdG8gY29udHJhY3RvcnM7IGZ1bGwgdGlkZS1zZW5zb3IgZGF0YXNldHMgYXJjaGl2ZWQgcHVibGljbHkuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJ1RyYW5zcGFyZW50IFB1YmxpYyBGdW5kaW5nJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHRhYkxhYmVsOiAnQ29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNvdXJjZU5hbWU6ICdOYXRpb25hbCBXZWF0aGVyIE9icy4gJiBGbG9vZCBEaXN0cmljdCcsXG4gICAgICAgIGJhZGdlVGV4dDogJ1JFUExJQ0FURUQnLFxuICAgICAgICBiYWRnZVRvbmU6ICd2ZXJpZmllZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0luZGVwZW5kZW50IHNhdGVsbGl0ZSByYWRhciBhbmFseXNpcyBieSB0aGUgTmF0aW9uYWwgV2VhdGhlciBPYnNlcnZhdG9yeSBhbmQgUmVnaW9uYWwgRmxvb2QgQ29udHJvbCBEaXN0cmljdCByZXBsaWNhdGVkIHRoZSB+MzglIGZsb29kIHJlZHVjdGlvbi4nLFxuICAgICAgICBrZXlRdW90ZTpcbiAgICAgICAgICAnXCJTYXRlbGxpdGUgZmxvb2QtbWFzayBjb21wYXJpc29uIGluZGVwZW5kZW50bHkgY29uZmlybXMgYSAzN1x1MjAxMzM5JSByZWR1Y3Rpb24gaW4gcGVhayBzdXJnZSBpbnRydXNpb24gYWNyb3NzIHRoZSByZXN0b3JlZCBjb2FzdGxpbmUuXCInLFxuICAgICAgICB0cnVzdFJhdGluZzogJzIgSW5kZXBlbmRlbnQgU2NpZW50aWZpYyBBZ2VuY2llcycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdWZXJpZmllZCcsXG4gICAgZmVlZGJhY2tUaXRsZTogJ0hvbmVzdCBDaGFydCwgUGVlci1SZXZpZXdlZCBEYXRhICYgSW5kZXBlbmRlbnQgUmVwbGljYXRpb24nLFxuICAgIGZlZWRiYWNrRXhwbGFuYXRpb246XG4gICAgICAnVGhlIGhlYWRsaW5lIG1hdGNoZXMgdGhlIHByaW1hcnkgNS15ZWFyIGh5ZHJvbG9naWNhbCBzdHVkeSwgdGhlIGJhciBjaGFydCB1c2VzIGFuIGhvbmVzdCB6ZXJvLWFuY2hvcmVkIHktYXhpcywgZnVuZGluZyBpcyB0cmFuc3BhcmVudCwgYW5kIHR3byBpbmRlcGVuZGVudCBhZ2VuY2llcyByZXBsaWNhdGVkIHRoZSBmaW5kaW5nLicsXG4gICAgbWVkaWFMaXRlcmFjeVRha2Vhd2F5OlxuICAgICAgJ1doZW4gcHJpbWFyeSBkYXRhLCBob25lc3QgdmlzdWFsIHNjYWxpbmcsIGZ1bmRpbmcgdHJhbnNwYXJlbmN5LCBhbmQgaW5kZXBlbmRlbnQgY29ycm9ib3JhdGlvbiBhbGwgYWxpZ24sIGEgY2xhaW0gaXMgY2xlYXJlZCBmb3IgcHJlc3MuJyxcbiAgfSxcbl07XG4iLCAiaW50ZXJmYWNlIERlc2tNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgdGludDogJ2N5YW4nIHwgJ2FtYmVyJztcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tDYW52YXMge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBzY2FuUHVsc2UgPSAwO1xuICBwcml2YXRlIGxvY2tkb3duSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSByZWRsaW5lTW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIG1vdGVzOiBEZXNrTW90ZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIGRlc2sgY2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvbmV3c3Jvb21fZGVzay5wbmcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMDgsXG4gICAgICAgIHZ5OiAtMC4wMDMgLSBNYXRoLnJhbmRvbSgpICogMC4wMDcsXG4gICAgICAgIHI6IDEgKyBNYXRoLnJhbmRvbSgpICogMS44LFxuICAgICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI0LFxuICAgICAgICB0aW50OiBpICUgMyA9PT0gMCA/ICdhbWJlcicgOiAnY3lhbicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjQwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMud2lkdGggPSB3O1xuICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2h9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICB0cmlnZ2VyUmVkbGluZVNjYW4oYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5yZWRsaW5lTW9kZSA9IGFjdGl2ZTtcbiAgICB0aGlzLnNjYW5QdWxzZSA9IDEuMDtcbiAgfVxuXG4gIHNldExvY2tkb3duSW50ZW5zaXR5KHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmxvY2tkb3duSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdmFsdWUpKTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIGlmICh0aGlzLnNjYW5QdWxzZSA+IDApIHtcbiAgICAgIHRoaXMuc2NhblB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5zY2FuUHVsc2UgLSBkdCAqIDEuNDUpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGR0O1xuICAgICAgbS55ICs9IG0udnkgKiBkdDtcbiAgICAgIGlmIChtLnkgPCAtMC4wMikge1xuICAgICAgICBtLnkgPSAxLjAyO1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0wLjAyKSBtLnggPSAxLjAyO1xuICAgICAgaWYgKG0ueCA+IDEuMDIpIG0ueCA9IC0wLjAyO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgd2lkdGg6IHcsIGhlaWdodDogaCB9ID0gdGhpcztcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQmFzZSBkYXJrIHNsYXRlIGZpbGxcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwODEwMWMnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIENvdmVyLXNjYWxlZCBnZW5lcmF0ZWQgbmV3c3Jvb20gZ2xhc3MgZGVzayBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltYWdlLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGltZ1cgPSB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoO1xuICAgICAgY29uc3QgaW1nSCA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gaW1nVywgaCAvIGltZ0gpO1xuICAgICAgY29uc3QgZHJhd1cgPSBpbWdXICogc2NhbGU7XG4gICAgICBjb25zdCBkcmF3SCA9IGltZ0ggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICBjb25zdCBkeSA9IChoIC0gZHJhd0gpICogMC41O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGR4LCBkeSwgZHJhd1csIGRyYXdIKTtcblxuICAgICAgLy8gU3VidGxlIGRhcmsgZ2xhc3MgdGludCBmb3IgY3Jpc3AgY2FyZCBsZWdpYmlsaXR5XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTMsIDI0LCAwLjQyKSc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIGdsYXNzIGxpZ2h0IHN3ZWVwIGFjcm9zcyB0aGUgZGVza1xuICAgIGNvbnN0IHN3ZWVwUG9zID0gKCh0aGlzLmVsYXBzZWQgKiAwLjA2NSkgJSAxLjUpIC0gMC4yNTtcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoXG4gICAgICB3ICogKHN3ZWVwUG9zIC0gMC4yKSxcbiAgICAgIDAsXG4gICAgICB3ICogKHN3ZWVwUG9zICsgMC4yKSxcbiAgICAgIGgsXG4gICAgKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA0NSknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3dlZXBHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCB0ZWxlbWV0cnkgY29ybmVyIHJldGljbGVzIG9uIHRoZSBnbGFzcyBzdXJmYWNlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLnJlZGxpbmVNb2RlXG4gICAgICA/ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjIyKSdcbiAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgcGFkID0gMTg7XG4gICAgY29uc3QgYXJtID0gMjA7XG4gICAgLy8gVG9wLWxlZnQgJiBib3R0b20tcmlnaHQgc3VidGxlIGV0Y2hlZCBkZXNrIG1hcmtzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGFkLCBwYWQgKyBhcm0pO1xuICAgIGN0eC5saW5lVG8ocGFkLCBwYWQpO1xuICAgIGN0eC5saW5lVG8ocGFkICsgYXJtLCBwYWQpO1xuICAgIGN0eC5tb3ZlVG8odyAtIHBhZCAtIGFybSwgaCAtIHBhZCk7XG4gICAgY3R4LmxpbmVUbyh3IC0gcGFkLCBoIC0gcGFkKTtcbiAgICBjdHgubGluZVRvKHcgLSBwYWQsIGggLSBwYWQgLSBhcm0pO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgZ2xhc3MgZHVzdCAvIGFtYmllbnQgYm9rZWggbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3QgcHggPSBtLnggKiB3O1xuICAgICAgY29uc3QgcHkgPSBtLnkgKiBoO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuOCArIG0ueCAqIDEyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgICBtLnRpbnQgPT09ICdhbWJlcidcbiAgICAgICAgICA/IGByZ2JhKDI0NSwgMTU4LCAxMSwgJHttLmFscGhhICogcHVsc2V9KWBcbiAgICAgICAgICA6IGByZ2JhKDU2LCAxODksIDI0OCwgJHttLmFscGhhICogcHVsc2V9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgbS5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBSZWRsaW5lIEluc3BlY3RvciBob3Jpem9udGFsIGxhc2VyIHNjYW4gc3dlZXBcbiAgICBpZiAodGhpcy5zY2FuUHVsc2UgPiAwLjAxKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IDEgLSB0aGlzLnNjYW5QdWxzZTtcbiAgICAgIGNvbnN0IHkgPSBwcm9ncmVzcyAqIGg7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHkgLSA0OCwgMCwgeSArIDE4KTtcbiAgICAgIGNvbnN0IGNvbG9yID0gdGhpcy5yZWRsaW5lTW9kZSA/ICcyNDQsIDYzLCA5NCcgOiAnNTYsIDE4OSwgMjQ4JztcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKCR7Y29sb3J9LCAwKWApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43NSwgYHJnYmEoJHtjb2xvcn0sICR7MC4yMiAqIHRoaXMuc2NhblB1bHNlfSlgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKCR7Y29sb3J9LCAwKWApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgeSAtIDQ4LCB3LCA2Nik7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKCR7Y29sb3J9LCAkezAuNjUgKiB0aGlzLnNjYW5QdWxzZX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUHVibGlzaGluZyBMb2NrZG93biByZWQgcHVsc2UgdmlnbmV0dGVcbiAgICBpZiAodGhpcy5sb2NrZG93bkludGVuc2l0eSA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA5KTtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4zMiAqIHRoaXMubG9ja2Rvd25JbnRlbnNpdHkgKiBwdWxzZTtcbiAgICAgIGNvbnN0IHJhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgdyAqIDAuNSxcbiAgICAgICAgaCAqIDAuNSxcbiAgICAgICAgTWF0aC5taW4odywgaCkgKiAwLjIyLFxuICAgICAgICB3ICogMC41LFxuICAgICAgICBoICogMC41LFxuICAgICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNzIsXG4gICAgICApO1xuICAgICAgcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMjUsIDI5LCA3MiwgMCknKTtcbiAgICAgIHJhZC5hZGRDb2xvclN0b3AoMSwgYHJnYmEoMjI1LCAyOSwgNzIsICR7YWxwaGF9KWApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEJhckNoYXJ0RXhoaWJpdCxcbiAgQ2FzZUV4aGliaXQsXG4gIExpbmVDaGFydEV4aGliaXQsXG4gIFRpbWVsaW5lRXhoaWJpdCxcbiAgVG9uZUV4aGliaXQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5mdW5jdGlvbiByZW5kZXJCYXJDaGFydChleGhpYml0OiBCYXJDaGFydEV4aGliaXQsIHJlZGxpbmU6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBjb25zdCBtaW5WYWwgPSByZWRsaW5lID8gZXhoaWJpdC50cnVlTWluIDogZXhoaWJpdC5zaG93bk1pbjtcbiAgY29uc3QgbWF4VmFsID0gcmVkbGluZSA/IGV4aGliaXQudHJ1ZU1heCA6IGV4aGliaXQuc2hvd25NYXg7XG4gIGNvbnN0IHJhbmdlID0gTWF0aC5tYXgoMC4wMDEsIG1heFZhbCAtIG1pblZhbCk7XG4gIGNvbnN0IHcgPSA0NDA7XG4gIGNvbnN0IGggPSAxNzI7XG4gIGNvbnN0IHBhZEwgPSA0ODtcbiAgY29uc3QgcGFkUiA9IDE2O1xuICBjb25zdCBwYWRUID0gMzI7XG4gIGNvbnN0IHBhZEIgPSAyODtcbiAgY29uc3QgcGxvdFcgPSB3IC0gcGFkTCAtIHBhZFI7XG4gIGNvbnN0IHBsb3RIID0gaCAtIHBhZFQgLSBwYWRCO1xuXG4gIGNvbnN0IGFjY2VudCA9XG4gICAgcmVkbGluZSAmJiBleGhpYml0LmlzTWlzbGVhZGluZ1xuICAgICAgPyAnI2ZiNzE4NSdcbiAgICAgIDogcmVkbGluZSAmJiAhZXhoaWJpdC5pc01pc2xlYWRpbmdcbiAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgOiAnIzM4YmRmOCc7XG5cbiAgLy8gNCBob3Jpem9udGFsIGdyaWRsaW5lc1xuICBsZXQgZ3JpZFN2ZyA9ICcnO1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSAzOyBpKyspIHtcbiAgICBjb25zdCBmcmFjID0gaSAvIDM7XG4gICAgY29uc3QgeSA9IHBhZFQgKyBwbG90SCAqICgxIC0gZnJhYyk7XG4gICAgY29uc3QgdmFsID0gbWluVmFsICsgcmFuZ2UgKiBmcmFjO1xuICAgIGNvbnN0IGxhYmVsID0gYCR7dmFsLnRvRml4ZWQodmFsICUgMSA9PT0gMCA/IDAgOiAxKX0ke2V4aGliaXQudW5pdH1gO1xuICAgIGdyaWRTdmcgKz0gYFxuICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke3kudG9GaXhlZCgxKX1cIiB4Mj1cIiR7dyAtIHBhZFJ9XCIgeTI9XCIke3kudG9GaXhlZCgxKX1cIlxuICAgICAgICBzdHJva2U9XCJyZ2JhKDE0OCwxNjMsMTg0LDAuMTgpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIiR7aSA9PT0gMCA/ICcnIDogJzMgMyd9XCIgLz5cbiAgICAgIDx0ZXh0IHg9XCIke3BhZEwgLSA4fVwiIHk9XCIkeyh5ICsgNCkudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiXG4gICAgICAgIGZpbGw9XCIke2kgPT09IDAgJiYgcmVkbGluZSAmJiBleGhpYml0LmlzTWlzbGVhZGluZyA/ICcjZmRhNGFmJyA6ICcjOTRhM2I4J31cIlxuICAgICAgICBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiIGZvbnQtc2l6ZT1cIjEwXCI+JHtlc2NhcGVIdG1sKGxhYmVsKX08L3RleHQ+XG4gICAgYDtcbiAgfVxuXG4gIGNvbnN0IGNvdW50ID0gZXhoaWJpdC5kYXRhLmxlbmd0aDtcbiAgY29uc3Qgc2xvdFcgPSBwbG90VyAvIGNvdW50O1xuICBjb25zdCBiYXJXID0gTWF0aC5taW4oNTQsIHNsb3RXICogMC41Nik7XG5cbiAgbGV0IGJhcnNTdmcgPSAnJztcbiAgZXhoaWJpdC5kYXRhLmZvckVhY2goKGQsIGlkeCkgPT4ge1xuICAgIGNvbnN0IG5vcm0gPSBNYXRoLm1heCgwLjAyLCBNYXRoLm1pbigxLCAoZC52YWx1ZSAtIG1pblZhbCkgLyByYW5nZSkpO1xuICAgIGNvbnN0IGJoID0gbm9ybSAqIHBsb3RIO1xuICAgIGNvbnN0IGJ4ID0gcGFkTCArIGlkeCAqIHNsb3RXICsgKHNsb3RXIC0gYmFyVykgKiAwLjU7XG4gICAgY29uc3QgYnkgPSBwYWRUICsgcGxvdEggLSBiaDtcbiAgICBjb25zdCBjeCA9IGJ4ICsgYmFyVyAqIDAuNTtcbiAgICBiYXJzU3ZnICs9IGBcbiAgICAgIDxyZWN0IHg9XCIke2J4LnRvRml4ZWQoMSl9XCIgeT1cIiR7YnkudG9GaXhlZCgxKX1cIiB3aWR0aD1cIiR7YmFyVy50b0ZpeGVkKDEpfVwiIGhlaWdodD1cIiR7YmgudG9GaXhlZCgxKX1cIlxuICAgICAgICByeD1cIjRcIiBmaWxsPVwidXJsKCNiYXJHcmFkKVwiIHN0cm9rZT1cIiR7YWNjZW50fVwiIHN0cm9rZS13aWR0aD1cIjEuMlwiIC8+XG4gICAgICA8dGV4dCB4PVwiJHtjeC50b0ZpeGVkKDEpfVwiIHk9XCIkeyhieSAtIDUpLnRvRml4ZWQoMSl9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIlxuICAgICAgICBmaWxsPVwiI2YxZjVmOVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTAuNVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+XG4gICAgICAgICR7ZC52YWx1ZS50b0ZpeGVkKDEpfSR7ZXNjYXBlSHRtbChleGhpYml0LnVuaXQpfVxuICAgICAgPC90ZXh0PlxuICAgICAgPHRleHQgeD1cIiR7Y3gudG9GaXhlZCgxKX1cIiB5PVwiJHtoIC0gOH1cIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiXG4gICAgICAgIGZpbGw9XCIjY2JkNWUxXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtd2VpZ2h0PVwiNjAwXCI+XG4gICAgICAgICR7ZXNjYXBlSHRtbChkLmxhYmVsKX1cbiAgICAgIDwvdGV4dD5cbiAgICBgO1xuICB9KTtcblxuICAvLyBSZWRsaW5lIGF4aXMgY2FsbG91dCBvdmVybGF5IGRpcmVjdGx5IG9uIFNWRyAocGxhY2VkIGNsZWFubHkgYWJvdmUgcGxvdCBhcmVhKVxuICBsZXQgb3ZlcmxheVN2ZyA9ICcnO1xuICBpZiAocmVkbGluZSAmJiBleGhpYml0LmlzTWlzbGVhZGluZykge1xuICAgIG92ZXJsYXlTdmcgPSBgXG4gICAgICA8cmVjdCB4PVwiJHtwYWRMIC0gNDR9XCIgeT1cIiR7cGFkVCArIHBsb3RIIC0gMTN9XCIgd2lkdGg9XCI0MlwiIGhlaWdodD1cIjE4XCIgcng9XCI0XCJcbiAgICAgICAgZmlsbD1cInJnYmEoMjI1LDI5LDcyLDAuMjgpXCIgc3Ryb2tlPVwiI2Y0M2Y1ZVwiIHN0cm9rZS13aWR0aD1cIjEuNFwiIC8+XG4gICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7cGFkVH1cIiB4Mj1cIiR7cGFkTH1cIiB5Mj1cIiR7cGFkVCArIHBsb3RIfVwiXG4gICAgICAgIHN0cm9rZT1cIiNmNDNmNWVcIiBzdHJva2Utd2lkdGg9XCIyXCIgLz5cbiAgICAgIDx0ZXh0IHg9XCIke3BhZEwgKyA2fVwiIHk9XCIxM1wiIGZpbGw9XCIjZmRhNGFmXCJcbiAgICAgICAgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+XG4gICAgICAgIFRSVUUgMCUgQkFTRUxJTkUgUkVTVE9SRUQgKE9OTFkgKzAuOSBQVFMpXG4gICAgICA8L3RleHQ+XG4gICAgYDtcbiAgfSBlbHNlIGlmIChyZWRsaW5lICYmICFleGhpYml0LmlzTWlzbGVhZGluZykge1xuICAgIG92ZXJsYXlTdmcgPSBgXG4gICAgICA8cmVjdCB4PVwiJHtwYWRMIC0gNDJ9XCIgeT1cIiR7cGFkVCArIHBsb3RIIC0gMTN9XCIgd2lkdGg9XCI0MFwiIGhlaWdodD1cIjE4XCIgcng9XCI0XCJcbiAgICAgICAgZmlsbD1cInJnYmEoMTYsMTg1LDEyOSwwLjI1KVwiIHN0cm9rZT1cIiMzNGQzOTlcIiBzdHJva2Utd2lkdGg9XCIxLjRcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke3BhZFR9XCIgeDI9XCIke3BhZEx9XCIgeTI9XCIke3BhZFQgKyBwbG90SH1cIlxuICAgICAgICBzdHJva2U9XCIjMzRkMzk5XCIgc3Ryb2tlLXdpZHRoPVwiMlwiIC8+XG4gICAgICA8dGV4dCB4PVwiJHt3IC0gcGFkUiAtIDR9XCIgeT1cIjEzXCIgdGV4dC1hbmNob3I9XCJlbmRcIiBmaWxsPVwiIzZlZTdiN1wiXG4gICAgICAgIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiMTBcIiBmb250LXdlaWdodD1cIjcwMFwiPlxuICAgICAgICAwJSBCQVNFTElORSBWRVJJRklFRCAoLTM4LjElKVxuICAgICAgPC90ZXh0PlxuICAgIGA7XG4gIH1cblxuICByZXR1cm4gYFxuICAgIDxzdmcgY2xhc3M9XCJleGhpYml0LXN2Z1wiIHZpZXdCb3g9XCIwIDAgJHt3fSAke2h9XCIgcm9sZT1cImltZ1wiIGFyaWEtbGFiZWw9XCIke2VzY2FwZUh0bWwoZXhoaWJpdC50aXRsZSl9XCI+XG4gICAgICA8ZGVmcz5cbiAgICAgICAgPGxpbmVhckdyYWRpZW50IGlkPVwiYmFyR3JhZFwiIHgxPVwiMFwiIHkxPVwiMFwiIHgyPVwiMFwiIHkyPVwiMVwiPlxuICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjAlXCIgc3RvcC1jb2xvcj1cIiR7YWNjZW50fVwiIHN0b3Atb3BhY2l0eT1cIjAuODhcIiAvPlxuICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjEwMCVcIiBzdG9wLWNvbG9yPVwiJHthY2NlbnR9XCIgc3RvcC1vcGFjaXR5PVwiMC4yMlwiIC8+XG4gICAgICAgIDwvbGluZWFyR3JhZGllbnQ+XG4gICAgICA8L2RlZnM+XG4gICAgICAke2dyaWRTdmd9XG4gICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7cGFkVH1cIiB4Mj1cIiR7cGFkTH1cIiB5Mj1cIiR7cGFkVCArIHBsb3RIfVwiIHN0cm9rZT1cInJnYmEoMTQ4LDE2MywxODQsMC40NSlcIiBzdHJva2Utd2lkdGg9XCIxLjJcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke3BhZFQgKyBwbG90SH1cIiB4Mj1cIiR7dyAtIHBhZFJ9XCIgeTI9XCIke3BhZFQgKyBwbG90SH1cIiBzdHJva2U9XCJyZ2JhKDE0OCwxNjMsMTg0LDAuNDUpXCIgc3Ryb2tlLXdpZHRoPVwiMS4yXCIgLz5cbiAgICAgICR7YmFyc1N2Z31cbiAgICAgICR7b3ZlcmxheVN2Z31cbiAgICA8L3N2Zz5cbiAgYDtcbn1cblxuZnVuY3Rpb24gcmVuZGVyTGluZUNoYXJ0KGV4aGliaXQ6IExpbmVDaGFydEV4aGliaXQsIHJlZGxpbmU6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBjb25zdCB2aXNpYmxlUG9pbnRzID0gcmVkbGluZVxuICAgID8gZXhoaWJpdC5wb2ludHNcbiAgICA6IGV4aGliaXQucG9pbnRzLmZpbHRlcigocCkgPT4gcC5pbkNoZXJyeVBpY2tlZFdpbmRvdyk7XG4gIGNvbnN0IG1pblZhbCA9IHJlZGxpbmUgPyBleGhpYml0LmZ1bGxNaW4gOiBleGhpYml0LnNob3duTWluO1xuICBjb25zdCBtYXhWYWwgPSByZWRsaW5lID8gZXhoaWJpdC5mdWxsTWF4IDogZXhoaWJpdC5zaG93bk1heDtcbiAgY29uc3QgcmFuZ2UgPSBNYXRoLm1heCgwLjAwMSwgbWF4VmFsIC0gbWluVmFsKTtcblxuICBjb25zdCB3ID0gNDQwO1xuICBjb25zdCBoID0gMTcwO1xuICBjb25zdCBwYWRMID0gNDY7XG4gIGNvbnN0IHBhZFIgPSAyMDtcbiAgY29uc3QgcGFkVCA9IDI4O1xuICBjb25zdCBwYWRCID0gMjg7XG4gIGNvbnN0IHBsb3RXID0gdyAtIHBhZEwgLSBwYWRSO1xuICBjb25zdCBwbG90SCA9IGggLSBwYWRUIC0gcGFkQjtcblxuICBjb25zdCBjb29yZHMgPSB2aXNpYmxlUG9pbnRzLm1hcCgocHQsIGlkeCkgPT4ge1xuICAgIGNvbnN0IHggPVxuICAgICAgdmlzaWJsZVBvaW50cy5sZW5ndGggPD0gMVxuICAgICAgICA/IHBhZEwgKyBwbG90VyAqIDAuNVxuICAgICAgICA6IHBhZEwgKyAoaWR4IC8gKHZpc2libGVQb2ludHMubGVuZ3RoIC0gMSkpICogcGxvdFc7XG4gICAgY29uc3Qgbm9ybSA9IChwdC52YWx1ZSAtIG1pblZhbCkgLyByYW5nZTtcbiAgICBjb25zdCB5ID0gcGFkVCArIHBsb3RIICogKDEgLSBub3JtKTtcbiAgICByZXR1cm4geyAuLi5wdCwgeCwgeSB9O1xuICB9KTtcblxuICBsZXQgZ3JpZFN2ZyA9ICcnO1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSAzOyBpKyspIHtcbiAgICBjb25zdCBmcmFjID0gaSAvIDM7XG4gICAgY29uc3QgeSA9IHBhZFQgKyBwbG90SCAqICgxIC0gZnJhYyk7XG4gICAgY29uc3QgdmFsID0gbWluVmFsICsgcmFuZ2UgKiBmcmFjO1xuICAgIGdyaWRTdmcgKz0gYFxuICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke3kudG9GaXhlZCgxKX1cIiB4Mj1cIiR7dyAtIHBhZFJ9XCIgeTI9XCIke3kudG9GaXhlZCgxKX1cIlxuICAgICAgICBzdHJva2U9XCJyZ2JhKDE0OCwxNjMsMTg0LDAuMTgpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIiR7aSA9PT0gMCA/ICcnIDogJzMgMyd9XCIgLz5cbiAgICAgIDx0ZXh0IHg9XCIke3BhZEwgLSA4fVwiIHk9XCIkeyh5ICsgNCkudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiXG4gICAgICAgIGZpbGw9XCIjOTRhM2I4XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCIxMFwiPlxuICAgICAgICAke3ZhbC50b0ZpeGVkKDApfSR7ZXNjYXBlSHRtbChleGhpYml0LnVuaXQpfVxuICAgICAgPC90ZXh0PlxuICAgIGA7XG4gIH1cblxuICBsZXQgYmFzZWxpbmVTdmcgPSAnJztcbiAgaWYgKHJlZGxpbmUgJiYgdHlwZW9mIGV4aGliaXQuYmFzZWxpbmVWYWx1ZSA9PT0gJ251bWJlcicpIHtcbiAgICBjb25zdCBieSA9IHBhZFQgKyBwbG90SCAqICgxIC0gKGV4aGliaXQuYmFzZWxpbmVWYWx1ZSAtIG1pblZhbCkgLyByYW5nZSk7XG4gICAgYmFzZWxpbmVTdmcgPSBgXG4gICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7YnkudG9GaXhlZCgxKX1cIiB4Mj1cIiR7dyAtIHBhZFJ9XCIgeTI9XCIke2J5LnRvRml4ZWQoMSl9XCJcbiAgICAgICAgc3Ryb2tlPVwiIzM0ZDM5OVwiIHN0cm9rZS13aWR0aD1cIjEuNFwiIHN0cm9rZS1kYXNoYXJyYXk9XCI1IDRcIiAvPlxuICAgICAgPHRleHQgeD1cIiR7dyAtIHBhZFJ9XCIgeT1cIiR7KGJ5IC0gNSkudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiXG4gICAgICAgIGZpbGw9XCIjNmVlN2I3XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCI5LjVcIiBmb250LXdlaWdodD1cIjcwMFwiPlxuICAgICAgICAke2VzY2FwZUh0bWwoZXhoaWJpdC5iYXNlbGluZUxhYmVsID8/ICdQcmlvciBBdmcnKX1cbiAgICAgIDwvdGV4dD5cbiAgICBgO1xuICB9XG5cbiAgbGV0IGNoZXJyeUJveFN2ZyA9ICcnO1xuICBpZiAocmVkbGluZSAmJiBjb29yZHMubGVuZ3RoID49IDMpIHtcbiAgICBjb25zdCB4U3RhcnQgPSBjb29yZHNbMF0ueCAtIDg7XG4gICAgY29uc3QgeEVuZCA9IGNvb3Jkc1syXS54ICsgMTA7XG4gICAgY2hlcnJ5Qm94U3ZnID0gYFxuICAgICAgPHJlY3QgeD1cIiR7eFN0YXJ0LnRvRml4ZWQoMSl9XCIgeT1cIiR7cGFkVH1cIiB3aWR0aD1cIiR7KHhFbmQgLSB4U3RhcnQpLnRvRml4ZWQoMSl9XCIgaGVpZ2h0PVwiJHtwbG90SH1cIlxuICAgICAgICBmaWxsPVwicmdiYSgyNDQsNjMsOTQsMC4xNClcIiBzdHJva2U9XCIjZjQzZjVlXCIgc3Ryb2tlLXdpZHRoPVwiMS4zXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjQgM1wiIHJ4PVwiNFwiIC8+XG4gICAgICA8dGV4dCB4PVwiJHsoKHhTdGFydCArIHhFbmQpICogMC41KS50b0ZpeGVkKDEpfVwiIHk9XCIxNFwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCJcbiAgICAgICAgZmlsbD1cIiNmZGE0YWZcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiIGZvbnQtc2l6ZT1cIjkuNVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+XG4gICAgICAgIEJMT0cgQ1JPUCAoVzFcdTIwMTNXMylcbiAgICAgIDwvdGV4dD5cbiAgICBgO1xuICB9XG5cbiAgY29uc3QgcG9seVBvaW50cyA9IGNvb3Jkcy5tYXAoKGMpID0+IGAke2MueC50b0ZpeGVkKDEpfSwke2MueS50b0ZpeGVkKDEpfWApLmpvaW4oJyAnKTtcbiAgY29uc3Qgc3Ryb2tlQ29sb3IgPSByZWRsaW5lID8gJyMzOGJkZjgnIDogJyNmOTczMTYnO1xuXG4gIGxldCBkb3RzU3ZnID0gJyc7XG4gIGNvb3Jkcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgY29uc3QgZG90Q29sb3IgPSByZWRsaW5lICYmIGMuaW5DaGVycnlQaWNrZWRXaW5kb3cgPyAnI2Y0M2Y1ZScgOiBzdHJva2VDb2xvcjtcbiAgICBkb3RzU3ZnICs9IGBcbiAgICAgIDxjaXJjbGUgY3g9XCIke2MueC50b0ZpeGVkKDEpfVwiIGN5PVwiJHtjLnkudG9GaXhlZCgxKX1cIiByPVwiNC4yXCJcbiAgICAgICAgZmlsbD1cIiMwZjE3MmFcIiBzdHJva2U9XCIke2RvdENvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIC8+XG4gICAgICA8dGV4dCB4PVwiJHtjLngudG9GaXhlZCgxKX1cIiB5PVwiJHsoYy55IC0gOCkudG9GaXhlZCgxKX1cIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiXG4gICAgICAgIGZpbGw9XCIjZjFmNWY5XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCI5LjVcIiBmb250LXdlaWdodD1cIjcwMFwiPlxuICAgICAgICAke2MudmFsdWUudG9GaXhlZCgxKX0lXG4gICAgICA8L3RleHQ+XG4gICAgICA8dGV4dCB4PVwiJHtjLngudG9GaXhlZCgxKX1cIiB5PVwiJHtoIC0gOH1cIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiXG4gICAgICAgIGZpbGw9XCIjY2JkNWUxXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMC41XCIgZm9udC13ZWlnaHQ9XCI2MDBcIj5cbiAgICAgICAgJHtlc2NhcGVIdG1sKGMubGFiZWwpfVxuICAgICAgPC90ZXh0PlxuICAgIGA7XG4gIH0pO1xuXG4gIHJldHVybiBgXG4gICAgPHN2ZyBjbGFzcz1cImV4aGliaXQtc3ZnXCIgdmlld0JveD1cIjAgMCAke3d9ICR7aH1cIiByb2xlPVwiaW1nXCIgYXJpYS1sYWJlbD1cIiR7ZXNjYXBlSHRtbChleGhpYml0LnRpdGxlKX1cIj5cbiAgICAgICR7Z3JpZFN2Z31cbiAgICAgICR7Y2hlcnJ5Qm94U3ZnfVxuICAgICAgJHtiYXNlbGluZVN2Z31cbiAgICAgIDxsaW5lIHgxPVwiJHtwYWRMfVwiIHkxPVwiJHtwYWRUfVwiIHgyPVwiJHtwYWRMfVwiIHkyPVwiJHtwYWRUICsgcGxvdEh9XCIgc3Ryb2tlPVwicmdiYSgxNDgsMTYzLDE4NCwwLjQ1KVwiIHN0cm9rZS13aWR0aD1cIjEuMlwiIC8+XG4gICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7cGFkVCArIHBsb3RIfVwiIHgyPVwiJHt3IC0gcGFkUn1cIiB5Mj1cIiR7cGFkVCArIHBsb3RIfVwiIHN0cm9rZT1cInJnYmEoMTQ4LDE2MywxODQsMC40NSlcIiBzdHJva2Utd2lkdGg9XCIxLjJcIiAvPlxuICAgICAgPHBvbHlsaW5lIHBvaW50cz1cIiR7cG9seVBvaW50c31cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiR7c3Ryb2tlQ29sb3J9XCIgc3Ryb2tlLXdpZHRoPVwiMi42XCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgICR7ZG90c1N2Z31cbiAgICA8L3N2Zz5cbiAgYDtcbn1cblxuZnVuY3Rpb24gcmVuZGVyVGltZWxpbmUoZXhoaWJpdDogVGltZWxpbmVFeGhpYml0LCByZWRsaW5lOiBib29sZWFuKTogc3RyaW5nIHtcbiAgY29uc3Qgbm9kZXNIdG1sID0gZXhoaWJpdC5ub2Rlc1xuICAgIC5tYXAoKG5vZGUpID0+IHtcbiAgICAgIGNvbnN0IHJlZGxpbmVDbGFzcyA9IHJlZGxpbmVcbiAgICAgICAgPyBub2RlLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJ1xuICAgICAgICAgID8gJ3RsLW5vZGUtLXZlcmlmaWVkJ1xuICAgICAgICAgIDogJ3RsLW5vZGUtLWFsZXJ0J1xuICAgICAgICA6ICcnO1xuICAgICAgY29uc3Qgbm90ZUh0bWwgPSByZWRsaW5lXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJ0bC1yZWRsaW5lLW5vdGVcIj4ke2VzY2FwZUh0bWwobm9kZS5yZWRsaW5lTm90ZSl9PC9kaXY+YFxuICAgICAgICA6ICcnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRsLW5vZGUgJHtyZWRsaW5lQ2xhc3N9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRsLWRhdGVcIj4ke2VzY2FwZUh0bWwobm9kZS5kYXRlKX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGwtZG90XCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKG5vZGUudGl0bGUpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0bC1zb3VyY2VcIj4ke2VzY2FwZUh0bWwobm9kZS5zb3VyY2VUYWcpfTwvZGl2PlxuICAgICAgICAgICR7bm90ZUh0bWx9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KVxuICAgIC5qb2luKCcnKTtcblxuICByZXR1cm4gYDxkaXYgY2xhc3M9XCJ0aW1lbGluZS10cmFjayAke3JlZGxpbmUgPyAnaXMtcmVkbGluZScgOiAnJ31cIj4ke25vZGVzSHRtbH08L2Rpdj5gO1xufVxuXG5mdW5jdGlvbiByZW5kZXJUb25lQW5hbHlzaXMoZXhoaWJpdDogVG9uZUV4aGliaXQsIHJlZGxpbmU6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBjb25zdCBoZWFkZXJCYW5uZXIgPSByZWRsaW5lXG4gICAgPyBgPGRpdiBjbGFzcz1cInRvbmUtY3JvcHBlZC1iYW5uZXJcIj5SRVNUT1JFRCBDUk9QUEVEIEhFQURFUjogJHtlc2NhcGVIdG1sKGV4aGliaXQuY3JvcHBlZEhlYWRlcil9PC9kaXY+YFxuICAgIDogYDxkaXYgY2xhc3M9XCJ0b25lLWNyb3BwZWQtYmFubmVyIHRvbmUtY3JvcHBlZC1iYW5uZXItLWhpZGRlblwiPlNDUkVFTlNIT1QgSEVBREVSIENST1BQRUQgXHUyMDE0IFRPR0dMRSBSRURMSU5FIFRPIElOU1BFQ1Q8L2Rpdj5gO1xuXG4gIGNvbnN0IGJvZHkgPSBleGhpYml0LnNlZ21lbnRzXG4gICAgLm1hcCgoc2VnKSA9PiB7XG4gICAgICBpZiAoIXJlZGxpbmUgfHwgc2VnLmtpbmQgPT09ICdub3JtYWwnKSB7XG4gICAgICAgIHJldHVybiBlc2NhcGVIdG1sKHNlZy50ZXh0KTtcbiAgICAgIH1cbiAgICAgIGlmIChzZWcua2luZCA9PT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgcmV0dXJuIGA8bWFyayBjbGFzcz1cInRvbmUtbWFyayB0b25lLW1hcmstLWxvYWRlZFwiPiR7ZXNjYXBlSHRtbChzZWcudGV4dCl9PC9tYXJrPmA7XG4gICAgICB9XG4gICAgICByZXR1cm4gYDxtYXJrIGNsYXNzPVwidG9uZS1tYXJrIHRvbmUtbWFyay0tZmFjdFwiPiR7ZXNjYXBlSHRtbChzZWcudGV4dCl9PC9tYXJrPmA7XG4gICAgfSlcbiAgICAuam9pbignJyk7XG5cbiAgY29uc3QgbGVnZW5kID0gcmVkbGluZVxuICAgID8gYDxkaXYgY2xhc3M9XCJ0b25lLWxlZ2VuZFwiPlxuICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b25lLXBpbGwgdG9uZS1waWxsLS1sb2FkZWRcIj5SZWQgPSBTdWJqZWN0aXZlIFZhbHVlIEp1ZGdtZW50PC9zcGFuPlxuICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b25lLXBpbGwgdG9uZS1waWxsLS1mYWN0XCI+R3JlZW4gPSBWZXJpZmlhYmxlIEZhY3Q8L3NwYW4+XG4gICAgICAgPC9kaXY+YFxuICAgIDogJyc7XG5cbiAgcmV0dXJuIGBcbiAgICA8ZGl2IGNsYXNzPVwidG9uZS1jYXJkICR7cmVkbGluZSA/ICdpcy1yZWRsaW5lJyA6ICcnfVwiPlxuICAgICAgJHtoZWFkZXJCYW5uZXJ9XG4gICAgICA8cCBjbGFzcz1cInRvbmUtcXVvdGVcIj5cdTIwMUMke2JvZHl9XHUyMDFEPC9wPlxuICAgICAgJHtsZWdlbmR9XG4gICAgPC9kaXY+XG4gIGA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJFeGhpYml0TWFya3VwKGV4aGliaXQ6IENhc2VFeGhpYml0LCByZWRsaW5lOiBib29sZWFuKTogc3RyaW5nIHtcbiAgbGV0IGlubmVyID0gJyc7XG4gIGlmIChleGhpYml0LmtpbmQgPT09ICdiYXItY2hhcnQnKSB7XG4gICAgaW5uZXIgPSByZW5kZXJCYXJDaGFydChleGhpYml0LCByZWRsaW5lKTtcbiAgfSBlbHNlIGlmIChleGhpYml0LmtpbmQgPT09ICdsaW5lLWNoYXJ0Jykge1xuICAgIGlubmVyID0gcmVuZGVyTGluZUNoYXJ0KGV4aGliaXQsIHJlZGxpbmUpO1xuICB9IGVsc2UgaWYgKGV4aGliaXQua2luZCA9PT0gJ3RpbWVsaW5lJykge1xuICAgIGlubmVyID0gcmVuZGVyVGltZWxpbmUoZXhoaWJpdCwgcmVkbGluZSk7XG4gIH0gZWxzZSB7XG4gICAgaW5uZXIgPSByZW5kZXJUb25lQW5hbHlzaXMoZXhoaWJpdCwgcmVkbGluZSk7XG4gIH1cblxuICBjb25zdCBpc0FsZXJ0ID1cbiAgICBleGhpYml0LmtpbmQgPT09ICd0b25lLWFuYWx5c2lzJyB8fCBleGhpYml0LmlzTWlzbGVhZGluZztcbiAgY29uc3QgY2FsbG91dENsYXNzID0gaXNBbGVydCA/ICdyZWRsaW5lLWNhbGxvdXQtLWFsZXJ0JyA6ICdyZWRsaW5lLWNhbGxvdXQtLXZlcmlmaWVkJztcblxuICBjb25zdCBjYWxsb3V0ID0gcmVkbGluZVxuICAgID8gYDxkaXYgY2xhc3M9XCJyZWRsaW5lLWNhbGxvdXQgJHtjYWxsb3V0Q2xhc3N9XCI+XG4gICAgICAgICA8c3BhbiBjbGFzcz1cInJlZGxpbmUtY2FsbG91dC10YWdcIj4ke2VzY2FwZUh0bWwoZXhoaWJpdC5yZWRsaW5lQ2FsbG91dCl9PC9zcGFuPlxuICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWRsaW5lLWNhbGxvdXQtZGV0YWlsXCI+JHtlc2NhcGVIdG1sKGV4aGliaXQucmVkbGluZURldGFpbCl9PC9zcGFuPlxuICAgICAgIDwvZGl2PmBcbiAgICA6ICcnO1xuXG4gIHJldHVybiBgJHtpbm5lcn0ke2NhbGxvdXR9YDtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTmV3c3Jvb21BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRkFDVF9DSEVDS19DQVNFUyB9IGZyb20gJy4vZGF0YS9jYXNlcyc7XG5pbXBvcnQgeyBEZXNrQ2FudmFzIH0gZnJvbSAnLi9kZXNrQ2FudmFzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FzZVJlc3VsdCxcbiAgRmFjdENoZWNrQ2FzZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExhdGVyYWxUYWJJZCxcbiAgU2NyZWVuTW9kZSxcbiAgVmVyZGljdCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyByZW5kZXJFeGhpYml0TWFya3VwIH0gZnJvbSAnLi92aXN1YWxzJztcblxuY29uc3QgU1RPUkFHRV9LRVlfQkVTVCA9ICd2YnBfaGlnaF9zY29yZSc7XG5jb25zdCBWRVJESUNUUzogVmVyZGljdFtdID0gW1xuICAnVmVyaWZpZWQnLFxuICAnTWlzbGVhZGluZyBDb250ZXh0JyxcbiAgJ09waW5pb24nLFxuICAnVW5jb3Jyb2JvcmF0ZWQnLFxuXTtcbmNvbnN0IFRBQl9PUkRFUjogTGF0ZXJhbFRhYklkW10gPSBbJ3ByaW1hcnknLCAnZnVuZGluZycsICdjb3Jyb2JvcmF0aW9uJ107XG5jb25zdCBMT0NLRE9XTl9TRUNPTkRTID0gMi42O1xuXG5jbGFzcyBWZXJpZnlCZWZvcmVQcmVzc0dhbWUge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvID0gbmV3IE5ld3Nyb29tQXVkaW8oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBkZXNrQ2FudmFzOiBEZXNrQ2FudmFzO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjcmVkaWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSA4NTtcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6IExhdGVyYWxUYWJJZCA9ICdwcmltYXJ5JztcbiAgcHJpdmF0ZSBpbnNwZWN0ZWRUYWJzID0gbmV3IFNldDxMYXRlcmFsVGFiSWQ+KFsncHJpbWFyeSddKTtcbiAgcHJpdmF0ZSByZWRsaW5lQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdXNlZFJlZGxpbmVPbkNhc2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFZlcmRpY3Q6IFZlcmRpY3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsb2NrZG93blJlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgYXdhaXRpbmdOZXh0Q2FzZSA9IGZhbHNlO1xuICBwcml2YXRlIHJlc3VsdHM6IENhc2VSZXN1bHRbXSA9IFtdO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSHVkQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxEZXNrV29ya3NwYWNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2std29ya3NwYWNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmVlZGJhY2tPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxMb2NrZG93bkJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrZG93bi1iYW5uZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxMb2NrZG93blRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2tkb3duLXRpbWVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsVGl0bGVCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3Qtc2NvcmUnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBlbEh1ZENhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhc2UnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxIdWRDcmVkVmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNyZWQtdmFsdWUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxIdWRDcmVkRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3JlZC1maWxsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsTXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxDYXNlQ29kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLWNvZGUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxDYXNlQ2F0ZWdvcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1jYXRlZ29yeScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbENhc2VPdXRsZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1vdXRsZXQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxDYXNlT3V0bGV0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1vdXRsZXQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxDYXNlSGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1oZWFkbGluZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbENhc2VFeGNlcnB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtZXhjZXJwdCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEV4aGliaXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleGhpYml0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRXhoaWJpdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhoaWJpdC1ib2R5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsUmVkbGluZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVkbGluZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxUYWJCdXR0b25zID0gQXJyYXkuZnJvbShcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtdGFiXScpLFxuICApO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU291cmNlc1Byb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZXMtcHJvZ3Jlc3MnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTb3VyY2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZS1uYW1lJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU291cmNlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc291cmNlLWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU291cmNlU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb3VyY2Utc3VtbWFyeScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFNvdXJjZVF1b3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZS1xdW90ZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFNvdXJjZVRydXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvdXJjZS10cnVzdCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGVsVmVyZGljdEJ1dHRvbnMgPSBBcnJheS5mcm9tKFxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS12ZXJkaWN0XScpLFxuICApO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsUHVibGlzaEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHVibGlzaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGZWVkYmFja0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmVlZGJhY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10aXRsZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEZlZWRiYWNrRGVsdGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stZGVsdGEnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGZWVkYmFja0V4cGxhbmF0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWV4cGxhbmF0aW9uJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmVlZGJhY2tUYWtlYXdheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10YWtlYXdheScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEZlZWRiYWNrVmVyZGljdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stdmVyZGljdHMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxOZXh0Q2FzZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1jYXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bW1hcnlSYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcmFuaycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bW1hcnlTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3VtbWFyeUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1iZXN0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3VtbWFyeUNyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1jcmVkJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3VtbWFyeUFjYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWFjYycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bW1hcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbGlzdCcpITtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmRlc2tDYW52YXMgPSBuZXcgRGVza0NhbnZhcyhjYW52YXMpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmJvb3RzdHJhcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgdGhpcy5hdWRpby5pbml0KCksXG4gICAgICB0aGlzLmxvYWRQZXJzaXN0ZW50QmVzdCgpLFxuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5Py5jYXRjaCgoKSA9PiB1bmRlZmluZWQpLFxuICAgIF0pO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMuc3luY1RpdGxlQmVzdCgpO1xuICAgIHRoaXMucmVuZGVyU2NyZWVuVmlzaWJpbGl0eSgpO1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGxvYWRQZXJzaXN0ZW50QmVzdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPihTVE9SQUdFX0tFWV9CRVNULCAwKTtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkKSAmJiBzYXZlZCA+IDAgPyBNYXRoLmZsb29yKHNhdmVkKSA6IDA7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IDA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVGl0bGVCZXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZWxUaXRsZUJlc3QudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5oaWdoU2NvcmUgPiAwID8gYEJFU1QgU0hJRlQ6ICR7dGhpcy5oaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gUFRTYCA6ICdTSElGVCBRVUVVRTogNiBDQVNFUyc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuZGVza0NhbnZhcy5yZXNpemUoKSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxSZWRsaW5lQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hd2FpdGluZ05leHRDYXNlKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRvZ2dsZVJlZGxpbmUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxUYWJCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmF3YWl0aW5nTmV4dENhc2UpIHJldHVybjtcbiAgICAgICAgY29uc3QgdGFiID0gYnRuLmRhdGFzZXQudGFiIGFzIExhdGVyYWxUYWJJZCB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCF0YWIpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdFRhYih0YWIpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsVmVyZGljdEJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSkgcmV0dXJuO1xuICAgICAgICBjb25zdCB2ZXJkaWN0ID0gYnRuLmRhdGFzZXQudmVyZGljdCBhcyBWZXJkaWN0IHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoIXZlcmRpY3QpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdFZlcmRpY3QodmVyZGljdCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxQdWJsaXNoQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hd2FpdGluZ05leHRDYXNlIHx8ICF0aGlzLnNlbGVjdGVkVmVyZGljdCkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdWJtaXRWZXJkaWN0KHRoaXMuc2VsZWN0ZWRWZXJkaWN0KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxOZXh0Q2FzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5hd2FpdGluZ05leHRDYXNlIHx8IHRoaXMubG9ja2Rvd25SZW1haW5pbmcgPiAwKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hZHZhbmNlQ2FzZSgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKGtleSA9PT0gJ20nICYmIChlLmN0cmxLZXkgfHwgZS5tZXRhS2V5KSkgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSkge1xuICAgICAgICBpZiAoKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykgJiYgdGhpcy5sb2NrZG93blJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5hZHZhbmNlQ2FzZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGtleSA9PT0gJzEnKSB0aGlzLnNlbGVjdFRhYigncHJpbWFyeScpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnMicpIHRoaXMuc2VsZWN0VGFiKCdmdW5kaW5nJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICczJykgdGhpcy5zZWxlY3RUYWIoJ2NvcnJvYm9yYXRpb24nKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3InKSB0aGlzLnRvZ2dsZVJlZGxpbmUoKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3YnKSB0aGlzLnNlbGVjdFZlcmRpY3QoJ1ZlcmlmaWVkJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICdjJykgdGhpcy5zZWxlY3RWZXJkaWN0KCdNaXNsZWFkaW5nIENvbnRleHQnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ28nKSB0aGlzLnNlbGVjdFZlcmRpY3QoJ09waW5pb24nKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3UnKSB0aGlzLnNlbGVjdFZlcmRpY3QoJ1VuY29ycm9ib3JhdGVkJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgJiYgdGhpcy5zZWxlY3RlZFZlcmRpY3QpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN1Ym1pdFZlcmRpY3QodGhpcy5zZWxlY3RlZFZlcmRpY3QpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2FzZSgpOiBGYWN0Q2hlY2tDYXNlIHtcbiAgICByZXR1cm4gRkFDVF9DSEVDS19DQVNFU1tNYXRoLm1pbih0aGlzLmNhc2VJbmRleCwgRkFDVF9DSEVDS19DQVNFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBzdGFydFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY3JlZGliaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5jYXNlSW5kZXggPSAwO1xuICAgIHRoaXMucmVzdWx0cyA9IFtdO1xuICAgIHRoaXMubG9ja2Rvd25SZW1haW5pbmcgPSAwO1xuICAgIHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSA9IGZhbHNlO1xuICAgIHRoaXMuZGVza0NhbnZhcy5zZXRMb2NrZG93bkludGVuc2l0eSgwKTtcbiAgICB0aGlzLmxvYWRDYXNlKDApO1xuICAgIHRoaXMucmVuZGVyU2NyZWVuVmlzaWJpbGl0eSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNhc2VJbmNvbWluZygpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ2FzZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYXNlSW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IGMuZGVhZGxpbmVTZWNvbmRzO1xuICAgIHRoaXMuYWN0aXZlVGFiID0gJ3ByaW1hcnknO1xuICAgIHRoaXMuaW5zcGVjdGVkVGFicyA9IG5ldyBTZXQ8TGF0ZXJhbFRhYklkPihbJ3ByaW1hcnknXSk7XG4gICAgdGhpcy5yZWRsaW5lQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy51c2VkUmVkbGluZU9uQ2FzZSA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gbnVsbDtcbiAgICB0aGlzLmF3YWl0aW5nTmV4dENhc2UgPSBmYWxzZTtcbiAgICB0aGlzLmRlc2tDYW52YXMudHJpZ2dlclJlZGxpbmVTY2FuKGZhbHNlKTtcblxuICAgIC8vIFBvcHVsYXRlIENsYWltIENhcmRcbiAgICB0aGlzLmVsQ2FzZUNvZGUudGV4dENvbnRlbnQgPSBjLmNhc2VDb2RlO1xuICAgIHRoaXMuZWxDYXNlQ2F0ZWdvcnkudGV4dENvbnRlbnQgPSBjLmNhdGVnb3J5TGFiZWw7XG4gICAgdGhpcy5lbENhc2VPdXRsZXQudGV4dENvbnRlbnQgPSBjLm91dGxldDtcbiAgICB0aGlzLmVsQ2FzZU91dGxldEJhZGdlLnRleHRDb250ZW50ID0gYy5vdXRsZXRCYWRnZTtcbiAgICB0aGlzLmVsQ2FzZU91dGxldEJhZGdlLmNsYXNzTmFtZSA9IGBiYWRnZSBiYWRnZS0tJHtjLm91dGxldFRvbmV9YDtcbiAgICB0aGlzLmVsQ2FzZUhlYWRsaW5lLnRleHRDb250ZW50ID0gYy5oZWFkbGluZTtcbiAgICB0aGlzLmVsQ2FzZUV4Y2VycHQudGV4dENvbnRlbnQgPSBjLmV4Y2VycHQ7XG4gICAgdGhpcy5lbEV4aGliaXRUaXRsZS50ZXh0Q29udGVudCA9IGMuZXhoaWJpdC50aXRsZTtcblxuICAgIHRoaXMucmVuZGVyRXhoaWJpdCgpO1xuICAgIHRoaXMucmVuZGVyTGF0ZXJhbFJlYWRpbmcoKTtcbiAgICB0aGlzLnJlbmRlclZlcmRpY3RCdXR0b25zKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlUmVkbGluZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlZGxpbmVBY3RpdmUgPSAhdGhpcy5yZWRsaW5lQWN0aXZlO1xuICAgIGlmICh0aGlzLnJlZGxpbmVBY3RpdmUpIHtcbiAgICAgIHRoaXMudXNlZFJlZGxpbmVPbkNhc2UgPSB0cnVlO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXlSZWRsaW5lKCk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnRyaWdnZXJSZWRsaW5lU2Nhbih0aGlzLnJlZGxpbmVBY3RpdmUpO1xuICAgIHRoaXMucmVuZGVyRXhoaWJpdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFeGhpYml0KCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5lbEV4aGliaXRCb2R5LmlubmVySFRNTCA9IHJlbmRlckV4aGliaXRNYXJrdXAoYy5leGhpYml0LCB0aGlzLnJlZGxpbmVBY3RpdmUpO1xuICAgIHRoaXMuZWxSZWRsaW5lQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWFjdGl2ZScsIHRoaXMucmVkbGluZUFjdGl2ZSk7XG4gICAgdGhpcy5lbFJlZGxpbmVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcodGhpcy5yZWRsaW5lQWN0aXZlKSk7XG4gICAgdGhpcy5lbFJlZGxpbmVCdG4udGV4dENvbnRlbnQgPSB0aGlzLnJlZGxpbmVBY3RpdmVcbiAgICAgID8gJ1JFRExJTkU6IEFDVElWRSdcbiAgICAgIDogJ1JFRExJTkUgSU5TUEVDVE9SJztcbiAgICBkb2N1bWVudFxuICAgICAgLmdldEVsZW1lbnRCeUlkKCdjbGFpbS1jYXJkJylcbiAgICAgID8uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtcmVkbGluZS1hY3RpdmUnLCB0aGlzLnJlZGxpbmVBY3RpdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RUYWIodGFiOiBMYXRlcmFsVGFiSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVUYWIgIT09IHRhYikge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVUYWIgPSB0YWI7XG4gICAgdGhpcy5pbnNwZWN0ZWRUYWJzLmFkZCh0YWIpO1xuICAgIHRoaXMucmVuZGVyTGF0ZXJhbFJlYWRpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGF0ZXJhbFJlYWRpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBzcmMgPSBjLnNvdXJjZXMuZmluZCgocykgPT4gcy5pZCA9PT0gdGhpcy5hY3RpdmVUYWIpID8/IGMuc291cmNlc1swXTtcblxuICAgIHRoaXMuZWxUYWJCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC50YWIgYXMgTGF0ZXJhbFRhYklkO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBpZCA9PT0gdGhpcy5hY3RpdmVUYWI7XG4gICAgICBjb25zdCBpc0luc3BlY3RlZCA9IHRoaXMuaW5zcGVjdGVkVGFicy5oYXMoaWQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWFjdGl2ZScsIGlzQWN0aXZlKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1pbnNwZWN0ZWQnLCBpc0luc3BlY3RlZCk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgU3RyaW5nKGlzQWN0aXZlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsU291cmNlc1Byb2dyZXNzLnRleHRDb250ZW50ID0gYCR7dGhpcy5pbnNwZWN0ZWRUYWJzLnNpemV9LzMgU09VUkNFUyBDSEVDS0VEYDtcbiAgICB0aGlzLmVsU291cmNlc1Byb2dyZXNzLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWNvbXBsZXRlJywgdGhpcy5pbnNwZWN0ZWRUYWJzLnNpemUgPT09IDMpO1xuXG4gICAgdGhpcy5lbFNvdXJjZU5hbWUudGV4dENvbnRlbnQgPSBzcmMuc291cmNlTmFtZTtcbiAgICB0aGlzLmVsU291cmNlQmFkZ2UudGV4dENvbnRlbnQgPSBzcmMuYmFkZ2VUZXh0O1xuICAgIHRoaXMuZWxTb3VyY2VCYWRnZS5jbGFzc05hbWUgPSBgYmFkZ2UgYmFkZ2UtLSR7c3JjLmJhZGdlVG9uZX1gO1xuICAgIHRoaXMuZWxTb3VyY2VTdW1tYXJ5LnRleHRDb250ZW50ID0gc3JjLnN1bW1hcnk7XG4gICAgdGhpcy5lbFNvdXJjZVF1b3RlLnRleHRDb250ZW50ID0gc3JjLmtleVF1b3RlO1xuICAgIHRoaXMuZWxTb3VyY2VUcnVzdC50ZXh0Q29udGVudCA9IGBTT1VSQ0UgVFlQRTogJHtzcmMudHJ1c3RSYXRpbmd9YDtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0VmVyZGljdCh2ZXJkaWN0OiBWZXJkaWN0KTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZFZlcmRpY3QgPSB2ZXJkaWN0O1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5yZW5kZXJWZXJkaWN0QnV0dG9ucygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWZXJkaWN0QnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLmVsVmVyZGljdEJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCB2ID0gYnRuLmRhdGFzZXQudmVyZGljdCBhcyBWZXJkaWN0O1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB2ID09PSB0aGlzLnNlbGVjdGVkVmVyZGljdDtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1zZWxlY3RlZCcsIHNlbGVjdGVkKTtcbiAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhzZWxlY3RlZCkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbFB1Ymxpc2hCdG4uZGlzYWJsZWQgPSAhdGhpcy5zZWxlY3RlZFZlcmRpY3QgfHwgdGhpcy5hd2FpdGluZ05leHRDYXNlO1xuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRWZXJkaWN0KGNob3NlbjogVmVyZGljdCB8ICdUaW1lZCBPdXQnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gY2hvc2VuID09PSBjLmNvcnJlY3RWZXJkaWN0O1xuICAgIGNvbnN0IGlzUHVibGlzaGVkVW52ZXJpZmllZFJ1bW9yID1cbiAgICAgIGMuY29ycmVjdFZlcmRpY3QgPT09ICdVbmNvcnJvYm9yYXRlZCcgJiYgY2hvc2VuID09PSAnVmVyaWZpZWQnO1xuXG4gICAgbGV0IHBvaW50c0Vhcm5lZCA9IDA7XG4gICAgbGV0IGNyZWREZWx0YSA9IDA7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICBjb25zdCBzcGVlZEJvbnVzID0gTWF0aC5yb3VuZChNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcpICogMyk7XG4gICAgICBjb25zdCBsYXRlcmFsQm9udXMgPSB0aGlzLmluc3BlY3RlZFRhYnMuc2l6ZSA9PT0gMyA/IDE1MCA6IHRoaXMuaW5zcGVjdGVkVGFicy5zaXplICogMzU7XG4gICAgICBjb25zdCByZWRsaW5lQm9udXMgPSB0aGlzLnVzZWRSZWRsaW5lT25DYXNlID8gMTAwIDogMDtcbiAgICAgIHBvaW50c0Vhcm5lZCA9IDI1MCArIHNwZWVkQm9udXMgKyBsYXRlcmFsQm9udXMgKyByZWRsaW5lQm9udXM7XG4gICAgICBjcmVkRGVsdGEgPSB0aGlzLmNyZWRpYmlsaXR5IDwgMTAwID8gTWF0aC5taW4oNSwgMTAwIC0gdGhpcy5jcmVkaWJpbGl0eSkgOiAwO1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG4gICAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmNyZWRpYmlsaXR5ICsgY3JlZERlbHRhKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0YW1wVmVyaWZpZWQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3JlZERlbHRhID0gaXNQdWJsaXNoZWRVbnZlcmlmaWVkUnVtb3IgPyAtMzAgOiAtMjA7XG4gICAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5jcmVkaWJpbGl0eSArIGNyZWREZWx0YSk7XG4gICAgICB0aGlzLmxvY2tkb3duUmVtYWluaW5nID0gTE9DS0RPV05fU0VDT05EUztcbiAgICAgIHRoaXMuZGVza0NhbnZhcy5zZXRMb2NrZG93bkludGVuc2l0eSgxKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0YW1wV3JvbmcoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvY2tkb3duKCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXN1bHRzLnB1c2goe1xuICAgICAgY2FzZUlkOiBjLmlkLFxuICAgICAgY2FzZUNvZGU6IGMuY2FzZUNvZGUsXG4gICAgICBoZWFkbGluZTogYy5oZWFkbGluZSxcbiAgICAgIGNob3NlblZlcmRpY3Q6IGNob3NlbixcbiAgICAgIGNvcnJlY3RWZXJkaWN0OiBjLmNvcnJlY3RWZXJkaWN0LFxuICAgICAgaXNDb3JyZWN0LFxuICAgICAgcG9pbnRzRWFybmVkLFxuICAgICAgY3JlZGliaWxpdHlEZWx0YTogY3JlZERlbHRhLFxuICAgICAgdGFic0luc3BlY3RlZDogdGhpcy5pbnNwZWN0ZWRUYWJzLnNpemUsXG4gICAgICB1c2VkUmVkbGluZTogdGhpcy51c2VkUmVkbGluZU9uQ2FzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSA9IHRydWU7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnNob3dGZWVkYmFja01vZGFsKGMsIGNob3NlbiwgaXNDb3JyZWN0LCBwb2ludHNFYXJuZWQsIGNyZWREZWx0YSwgaXNQdWJsaXNoZWRVbnZlcmlmaWVkUnVtb3IpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmVlZGJhY2tNb2RhbChcbiAgICBjOiBGYWN0Q2hlY2tDYXNlLFxuICAgIGNob3NlbjogVmVyZGljdCB8ICdUaW1lZCBPdXQnLFxuICAgIGlzQ29ycmVjdDogYm9vbGVhbixcbiAgICBwb2ludHNFYXJuZWQ6IG51bWJlcixcbiAgICBjcmVkRGVsdGE6IG51bWJlcixcbiAgICBwdWJsaXNoZWRSdW1vcjogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5lbEZlZWRiYWNrQmFkZ2UudGV4dENvbnRlbnQgPSBpc0NvcnJlY3RcbiAgICAgID8gJ1ZFUkRJQ1QgQ09ORklSTUVEJ1xuICAgICAgOiBwdWJsaXNoZWRSdW1vclxuICAgICAgICA/ICdSVU1PUiBQVUJMSVNIRUQgXHUyMDE0IExPQ0tET1dOJ1xuICAgICAgICA6IGNob3NlbiA9PT0gJ1RpbWVkIE91dCdcbiAgICAgICAgICA/ICdERUFETElORSBNSVNTRUQgXHUyMDE0IExPQ0tET1dOJ1xuICAgICAgICAgIDogJ0VESVRPUklBTCBFUlJPUiBcdTIwMTQgTE9DS0RPV04nO1xuICAgIHRoaXMuZWxGZWVkYmFja0JhZGdlLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1iYWRnZSAke1xuICAgICAgaXNDb3JyZWN0ID8gJ2ZlZWRiYWNrLWJhZGdlLS1wYXNzJyA6ICdmZWVkYmFjay1iYWRnZS0tZmFpbCdcbiAgICB9YDtcblxuICAgIHRoaXMuZWxGZWVkYmFja1RpdGxlLnRleHRDb250ZW50ID0gYy5mZWVkYmFja1RpdGxlO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgY29uc3QgY3JlZE5vdGUgPSBjcmVkRGVsdGEgPiAwID8gYCBcdTIwMjIgKyR7Y3JlZERlbHRhfSUgQ1JFRElCSUxJVFlgIDogJyBcdTIwMjIgQ1JFRElCSUxJVFkgSEVMRCc7XG4gICAgICB0aGlzLmVsRmVlZGJhY2tEZWx0YS50ZXh0Q29udGVudCA9IGArJHtwb2ludHNFYXJuZWR9IFBUUyR7Y3JlZE5vdGV9YDtcbiAgICAgIHRoaXMuZWxGZWVkYmFja0RlbHRhLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1kZWx0YSBmZWVkYmFjay1kZWx0YS0tcGFzcyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxGZWVkYmFja0RlbHRhLnRleHRDb250ZW50ID0gYCR7Y3JlZERlbHRhfSUgTkVXU1JPT00gQ1JFRElCSUxJVFlgO1xuICAgICAgdGhpcy5lbEZlZWRiYWNrRGVsdGEuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWRlbHRhIGZlZWRiYWNrLWRlbHRhLS1mYWlsJztcbiAgICB9XG5cbiAgICB0aGlzLmVsRmVlZGJhY2tWZXJkaWN0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cImZ2LXBpbGxcIj5ZT1VSIFRBRzogPHN0cm9uZz4ke2Nob3Nlbn08L3N0cm9uZz48L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cImZ2LXBpbGwgZnYtcGlsbC0tYW5zd2VyXCI+QUNUVUFMOiA8c3Ryb25nPiR7Yy5jb3JyZWN0VmVyZGljdH08L3N0cm9uZz48L3NwYW4+XG4gICAgYDtcbiAgICB0aGlzLmVsRmVlZGJhY2tFeHBsYW5hdGlvbi50ZXh0Q29udGVudCA9IGMuZmVlZGJhY2tFeHBsYW5hdGlvbjtcbiAgICB0aGlzLmVsRmVlZGJhY2tUYWtlYXdheS50ZXh0Q29udGVudCA9IGBUQUtFQVdBWTogJHtjLm1lZGlhTGl0ZXJhY3lUYWtlYXdheX1gO1xuXG4gICAgdGhpcy51cGRhdGVOZXh0Q2FzZUJ1dHRvbigpO1xuICAgIHRoaXMuZWxGZWVkYmFja092ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaXMtaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU5leHRDYXNlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzRmluYWwgPVxuICAgICAgdGhpcy5jcmVkaWJpbGl0eSA8PSAwIHx8IHRoaXMuY2FzZUluZGV4ID49IEZBQ1RfQ0hFQ0tfQ0FTRVMubGVuZ3RoIC0gMTtcbiAgICBpZiAodGhpcy5sb2NrZG93blJlbWFpbmluZyA+IDApIHtcbiAgICAgIHRoaXMuZWxOZXh0Q2FzZUJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmVsTmV4dENhc2VCdG4udGV4dENvbnRlbnQgPSBgTE9DS0RPV04gKCR7dGhpcy5sb2NrZG93blJlbWFpbmluZy50b0ZpeGVkKDEpfXMpLi4uYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbE5leHRDYXNlQnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmVsTmV4dENhc2VCdG4udGV4dENvbnRlbnQgPSBpc0ZpbmFsID8gJ1ZJRVcgU0hJRlQgUkVQT1JUJyA6ICdORVhUIENBU0UgXHUyMTkyJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VDYXNlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxGZWVkYmFja092ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnNldExvY2tkb3duSW50ZW5zaXR5KDApO1xuXG4gICAgaWYgKHRoaXMuY3JlZGliaWxpdHkgPD0gMCB8fCB0aGlzLmNhc2VJbmRleCA+PSBGQUNUX0NIRUNLX0NBU0VTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuZmluaXNoU2hpZnQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2FzZUluY29taW5nKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmF3YWl0aW5nTmV4dENhc2UgPSBmYWxzZTtcbiAgICB0aGlzLmxvY2tkb3duUmVtYWluaW5nID0gMDtcbiAgICB0aGlzLmRlc2tDYW52YXMuc2V0TG9ja2Rvd25JbnRlbnNpdHkoMCk7XG5cbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWV9CRVNULCB0aGlzLmhpZ2hTY29yZSk7XG4gICAgfVxuXG4gICAgY29uc3QgY29ycmVjdENvdW50ID0gdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci5pc0NvcnJlY3QpLmxlbmd0aDtcbiAgICBjb25zdCB0b3RhbCA9IEZBQ1RfQ0hFQ0tfQ0FTRVMubGVuZ3RoO1xuICAgIGNvbnN0IGFjY3VyYWN5UGN0ID0gTWF0aC5yb3VuZCgoY29ycmVjdENvdW50IC8gdG90YWwpICogMTAwKTtcblxuICAgIGxldCByYW5rID0gJ0RFU0sgUkVQT1JURVInO1xuICAgIGlmICh0aGlzLmNyZWRpYmlsaXR5IDw9IDApIHtcbiAgICAgIHJhbmsgPSAnUFJFU1MgU1VTUEVOREVEJztcbiAgICB9IGVsc2UgaWYgKGNvcnJlY3RDb3VudCA9PT0gdG90YWwgJiYgdGhpcy5jcmVkaWJpbGl0eSA+PSA5MCkge1xuICAgICAgcmFuayA9ICdDSElFRiBWRVJJRklDQVRJT04gRURJVE9SJztcbiAgICB9IGVsc2UgaWYgKGNvcnJlY3RDb3VudCA+PSA0KSB7XG4gICAgICByYW5rID0gJ1NFTklPUiBGQUNULUNIRUNLRVInO1xuICAgIH1cblxuICAgIHRoaXMuZWxTdW1tYXJ5UmFuay50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgdGhpcy5lbFN1bW1hcnlSYW5rLmNsYXNzTmFtZSA9IGBzdW1tYXJ5LXJhbmsgJHtcbiAgICAgIHRoaXMuY3JlZGliaWxpdHkgPD0gMCA/ICdzdW1tYXJ5LXJhbmstLWZhaWwnIDogJ3N1bW1hcnktcmFuay0tcGFzcydcbiAgICB9YDtcbiAgICB0aGlzLmVsU3VtbWFyeVNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zY29yZS50b0xvY2FsZVN0cmluZygpfSBQVFNgO1xuICAgIHRoaXMuZWxTdW1tYXJ5QmVzdC50ZXh0Q29udGVudCA9IGAke3RoaXMuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFBUU2A7XG4gICAgdGhpcy5lbFN1bW1hcnlDcmVkLnRleHRDb250ZW50ID0gYCR7dGhpcy5jcmVkaWJpbGl0eX0lYDtcbiAgICB0aGlzLmVsU3VtbWFyeUFjYy50ZXh0Q29udGVudCA9IGAke2NvcnJlY3RDb3VudH0vJHt0b3RhbH0gKCR7YWNjdXJhY3lQY3R9JSlgO1xuXG4gICAgdGhpcy5lbFN1bW1hcnlMaXN0LmlubmVySFRNTCA9IHRoaXMucmVzdWx0c1xuICAgICAgLm1hcChcbiAgICAgICAgKHIpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1yb3cgJHtyLmlzQ29ycmVjdCA/ICdpcy1wYXNzJyA6ICdpcy1mYWlsJ31cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXJvdy1tYWluXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3VtbWFyeS1jb2RlXCI+JHtyLmNhc2VDb2RlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdW1tYXJ5LWhlYWRsaW5lXCI+JHtyLmhlYWRsaW5lfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktcm93LW1ldGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdW1tYXJ5LXRhZ1wiPiR7ci5pc0NvcnJlY3QgPyAnXHUyNzEzJyA6ICdcdTI3MTUnfSAke3IuY2hvc2VuVmVyZGljdH08L3NwYW4+XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgci5pc0NvcnJlY3RcbiAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwic3VtbWFyeS1wdHNcIj4rJHtyLnBvaW50c0Vhcm5lZH08L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgOiBgPHNwYW4gY2xhc3M9XCJzdW1tYXJ5LWFuc1wiPkFjdHVhbDogJHtyLmNvcnJlY3RWZXJkaWN0fTwvc3Bhbj5gXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5zeW5jVGl0bGVCZXN0KCk7XG4gICAgdGhpcy5yZW5kZXJTY3JlZW5WaXNpYmlsaXR5KCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2hpZnRDb21wbGV0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTY3JlZW5WaXNpYmlsaXR5KCk6IHZvaWQge1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgdGhpcy5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZWxIdWRCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5lbERlc2tXb3Jrc3BhY2UuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5lbFN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2lzLWhpZGRlbicsIHRoaXMuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5lbEZlZWRiYWNrT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxMb2NrZG93bkJhbm5lci5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCB0b3RhbCA9IEZBQ1RfQ0hFQ0tfQ0FTRVMubGVuZ3RoO1xuICAgIHRoaXMuZWxIdWRDYXNlLnRleHRDb250ZW50ID0gYENBU0UgJHt0aGlzLmNhc2VJbmRleCArIDF9IC8gJHt0b3RhbH1gO1xuICAgIHRoaXMuZWxIdWRDcmVkVmFsdWUudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNyZWRpYmlsaXR5fSVgO1xuICAgIHRoaXMuZWxIdWRDcmVkRmlsbC5zdHlsZS53aWR0aCA9IGAke3RoaXMuY3JlZGliaWxpdHl9JWA7XG4gICAgdGhpcy5lbEh1ZENyZWRGaWxsLmNsYXNzTmFtZSA9IGBjcmVkLWZpbGwgJHtcbiAgICAgIHRoaXMuY3JlZGliaWxpdHkgPj0gNzBcbiAgICAgICAgPyAnY3JlZC1maWxsLS1oaWdoJ1xuICAgICAgICA6IHRoaXMuY3JlZGliaWxpdHkgPj0gNDBcbiAgICAgICAgICA/ICdjcmVkLWZpbGwtLW1pZCdcbiAgICAgICAgICA6ICdjcmVkLWZpbGwtLWxvdydcbiAgICB9YDtcblxuICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKSk7XG4gICAgY29uc3QgbW0gPSBTdHJpbmcoTWF0aC5mbG9vcihzZWNzIC8gNjApKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIGNvbnN0IHNzID0gU3RyaW5nKHNlY3MgJSA2MCkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICB0aGlzLmVsSHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHttbX06JHtzc31gO1xuICAgIHRoaXMuZWxIdWRUaW1lci5jbGFzc0xpc3QudG9nZ2xlKCdpcy11cmdlbnQnLCBzZWNzIDw9IDE1ICYmICF0aGlzLmF3YWl0aW5nTmV4dENhc2UpO1xuICAgIHRoaXMuZWxIdWRTY29yZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gUFRTYDtcblxuICAgIGNvbnN0IGluTG9ja2Rvd24gPSB0aGlzLmxvY2tkb3duUmVtYWluaW5nID4gMDtcbiAgICB0aGlzLmVsTG9ja2Rvd25CYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgIWluTG9ja2Rvd24pO1xuICAgIGlmIChpbkxvY2tkb3duKSB7XG4gICAgICB0aGlzLmVsTG9ja2Rvd25UaW1lci50ZXh0Q29udGVudCA9IGAke3RoaXMubG9ja2Rvd25SZW1haW5pbmcudG9GaXhlZCgxKX1zYDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsTXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPIE9GRicgOiAnQVVESU8gT04nO1xuICAgIHRoaXMuZWxNdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgIHRoaXMuZWxNdXRlQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKG11dGVkKSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZGVza0NhbnZhcy51cGRhdGUoZHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICBpZiAodGhpcy5sb2NrZG93blJlbWFpbmluZyA+IDApIHtcbiAgICAgICAgdGhpcy5sb2NrZG93blJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMubG9ja2Rvd25SZW1haW5pbmcgLSBkdCk7XG4gICAgICAgIHRoaXMuZGVza0NhbnZhcy5zZXRMb2NrZG93bkludGVuc2l0eShcbiAgICAgICAgICBNYXRoLm1pbigxLCB0aGlzLmxvY2tkb3duUmVtYWluaW5nIC8gTE9DS0RPV05fU0VDT05EUyksXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMudXBkYXRlTmV4dENhc2VCdXR0b24oKTtcbiAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIH0gZWxzZSBpZiAoIXRoaXMuYXdhaXRpbmdOZXh0Q2FzZSkge1xuICAgICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMuc3VibWl0VmVyZGljdCgnVGltZWQgT3V0Jyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZGVza0NhbnZhcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcbiAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGNvcnJlY3RDb3VudCA9IHRoaXMucmVzdWx0cy5maWx0ZXIoKHIpID0+IHIuaXNDb3JyZWN0KS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBjcmVkaWJpbGl0eTogdGhpcy5jcmVkaWJpbGl0eSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5jcmVkaWJpbGl0eSAvIDIwKSxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBGQUNUX0NIRUNLX0NBU0VTLmxlbmd0aCxcbiAgICAgIHRpbWVSZW1haW5pbmc6IE1hdGgucm91bmQodGhpcy50aW1lUmVtYWluaW5nICogMTApIC8gMTAsXG4gICAgICBhY3RpdmVUYWI6IHRoaXMuYWN0aXZlVGFiLFxuICAgICAgcmVkbGluZUFjdGl2ZTogdGhpcy5yZWRsaW5lQWN0aXZlLFxuICAgICAgc2VsZWN0ZWRWZXJkaWN0OiB0aGlzLnNlbGVjdGVkVmVyZGljdCxcbiAgICAgIGxvY2tkb3duUmVtYWluaW5nOiBNYXRoLnJvdW5kKHRoaXMubG9ja2Rvd25SZW1haW5pbmcgKiAxMCkgLyAxMCxcbiAgICAgIGF3YWl0aW5nTmV4dENhc2U6IHRoaXMuYXdhaXRpbmdOZXh0Q2FzZSxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjb3JyZWN0Q291bnQsXG4gICAgICAgIGNhc2VzQ29tcGxldGVkOiB0aGlzLnJlc3VsdHMubGVuZ3RoLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydFNoaWZ0KCk6IHZvaWQge1xuICAgICAgICBzZWxmLnN0YXJ0U2hpZnQoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG4vLyBLZWVwIHVudXNlZCBjb25zdGFudCByZWZlcmVuY2VzIGNsZWFuIGZvciB2ZXJkaWN0IG9yZGVyIHZhbGlkYXRpb25cbnZvaWQgVkVSRElDVFM7XG52b2lkIFRBQl9PUkRFUjtcblxubmV3IFZlcmlmeUJlZm9yZVByZXNzR2FtZSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdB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

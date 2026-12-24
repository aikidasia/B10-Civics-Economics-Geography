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

  // ../tmp/pf-build-phaser-shim-GR2D0J/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-GR2D0J/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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

  // src/scenes/DeliberationScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/cases.ts
  var CASES = [
    {
      id: "case_1_burglary",
      caseNumber: "CR-2026-014",
      title: "State v. Marcus Vance",
      charge: "Felony Commercial Burglary",
      courtType: "criminal",
      requiredStandard: "beyond_reasonable_doubt",
      thresholdPercent: 90,
      baselineProof: 20,
      correctVerdict: "guilty",
      summary: 'At 2:14 AM, $18,000 in precision tools were stolen from Oakridge Hardware. The prosecution charges former employee Marcus Vance with felony burglary. As a criminal trial, you must reach 90%+ proof ("Beyond a Reasonable Doubt") and a unanimous 6/6 jury to convict.',
      civicsLesson: "In criminal trials, the state carries the heavy burden of proving guilt Beyond a Reasonable Doubt, and a felony conviction requires a unanimous jury verdict to protect individual liberty.",
      exhibits: [
        {
          id: "c1_ex1",
          label: "EX-A",
          title: "Security Gate Footage",
          source: "Verified CCTV Chain-of-Custody",
          summary: "Timestamped 2:11 AM footage clearly shows Vance entering the loading bay using his unreturned keycard.",
          side: "prosecution",
          weight: 22,
          inadmissible: false,
          rulingNote: "Authenticated digital surveillance is directly admissible physical evidence."
        },
        {
          id: "c1_ex2",
          label: "EX-B",
          title: "Crowbar Paint Transfer",
          source: "State Crime Lab Forensics",
          summary: "Lab spectroscopy matches green security-door enamel flakes on a crowbar found in Vance\u2019s truck under warrant.",
          side: "prosecution",
          weight: 24,
          inadmissible: false,
          rulingNote: "Forensic lab evidence collected under a valid search warrant carries strong weight."
        },
        {
          id: "c1_ex3",
          label: "EX-C",
          title: "Signed Pawn Shop Ledger",
          source: "Subpoenaed Business Record",
          summary: "Certified receipt signed by Vance at 9:05 AM the next morning, pawning three laser levels matching the store\u2019s serial numbers.",
          side: "prosecution",
          weight: 22,
          inadmissible: false,
          rulingNote: "Official business records tied to serial numbers directly establish possession."
        },
        {
          id: "c1_ex4",
          label: "EX-D",
          title: "Sworn Store Manager Log",
          source: "Cross-Examined Testimony",
          summary: "Manager testifies under oath that Vance was fired two weeks prior and had no permission to enter the warehouse.",
          side: "prosecution",
          weight: 12,
          inadmissible: false,
          rulingNote: "Firsthand sworn testimony subject to cross-examination is admissible."
        },
        {
          id: "c1_ex5",
          label: "EX-E",
          title: "Neighbor\u2019s Bar Rumor",
          source: "Unverified Secondhand Gossip",
          summary: 'A tavern regular claims his cousin heard someone bragging at a bowling alley that Vance "always had sticky fingers."',
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Secondhand rumors and character gossip cannot be weighed as proof in court."
        },
        {
          id: "c1_ex6",
          label: "EX-F",
          title: "Late-Night Diner Receipt",
          source: "Defense Exhibit (Cash Ticket)",
          summary: "An unsigned cash receipt from a diner 10 minutes away timestamped 1:40 AM \u2014 half an hour before the break-in.",
          side: "defense",
          weight: -6,
          inadmissible: false,
          rulingNote: "Admissible defense evidence, though it does not rule out arriving at 2:11 AM."
        }
      ],
      jurors: [
        {
          id: "j1",
          name: "Arthur",
          role: "Retired Teacher",
          portraitFrame: 0,
          initialLean: "undecided",
          affirmThreshold: 78,
          concernQuote: "Let us examine the verified exhibits carefully before jumping to conclusions.",
          convincedQuote: "The timeline and physical evidence leave no reasonable doubt.",
          skepticalQuote: "We still need stronger verified proof before convicting."
        },
        {
          id: "j2",
          name: "Maya",
          role: "Structural Engineer",
          portraitFrame: 1,
          initialLean: "undecided",
          keyExhibitId: "c1_ex2",
          affirmThreshold: 84,
          concernQuote: "Show me physical forensics linking his tools to the warehouse door.",
          convincedQuote: "The lab paint spectroscopy on that crowbar is conclusive.",
          skepticalQuote: "Without forensic proof on the scale, I cannot vote guilty."
        },
        {
          id: "j3",
          name: "Tomas",
          role: "Hardware Shopkeeper",
          portraitFrame: 2,
          initialLean: "undecided",
          affirmThreshold: 76,
          concernQuote: "I want to see solid records, not neighborhood rumors.",
          convincedQuote: "The serial numbers and keycard footage settle it for me.",
          skepticalQuote: "Not enough verified evidence on the scale yet."
        },
        {
          id: "j4",
          name: "Clara",
          role: "Clinic Nurse",
          portraitFrame: 4,
          initialLean: "undecided",
          affirmThreshold: 80,
          concernQuote: "A felony conviction changes a life\u2014make sure our proof is airtight.",
          convincedQuote: "Every verified exhibit aligns beyond a reasonable doubt.",
          skepticalQuote: "I still have reasonable doubts right now."
        },
        {
          id: "j5",
          name: "Victor",
          role: "Senior Accountant",
          portraitFrame: 5,
          initialLean: "acquit",
          keyExhibitId: "c1_ex3",
          affirmThreshold: 88,
          concernQuote: "Stubborn holdout: I need a paper trail proving he possessed the stolen goods!",
          convincedQuote: "That signed pawn ledger with matching serial numbers convinces me.",
          skepticalQuote: "No signed financial trail, no guilty vote from me."
        },
        {
          id: "j6",
          name: "Devon",
          role: "Civic Student",
          portraitFrame: 6,
          initialLean: "undecided",
          affirmThreshold: 82,
          concernQuote: "Remember: we must hit 90% and be unanimous for a criminal conviction.",
          convincedQuote: "Over 90% verified proof\u2014I am ready to vote guilty.",
          skepticalQuote: "We have not cleared the criminal burden of proof yet."
        }
      ]
    },
    {
      id: "case_2_contract",
      caseNumber: "CV-2026-109",
      title: "Greenwood Bakery v. Apex Roofing",
      charge: "Civil Breach of Contract & Water Damage",
      courtType: "civil",
      requiredStandard: "preponderance",
      thresholdPercent: 51,
      baselineProof: 35,
      correctVerdict: "liable",
      summary: "Two weeks after Apex Roofing replaced Greenwood Bakery\u2019s roof under a waterproof guarantee, heavy rain ruined the bakery\u2019s ovens. This is a Civil Dispute: the plaintiff only needs a Preponderance of the Evidence (>50%) and a majority jury (\u22654/6) to prove liability.",
      civicsLesson: 'Civil disputes resolve financial and contractual harm using Preponderance of the Evidence\u2014meaning "more likely than not" (>50%)\u2014rather than the strict 90%+ criminal standard.',
      exhibits: [
        {
          id: "c2_ex1",
          label: "EX-A",
          title: "Signed Waterproof Warranty",
          source: "Authenticated Contract",
          summary: "Signed agreement guaranteeing leak-free flashing installation for 5 years with full liability for water intrusion.",
          side: "prosecution",
          weight: 16,
          inadmissible: false,
          rulingNote: "A signed written contract is foundational evidence in a civil dispute."
        },
        {
          id: "c2_ex2",
          label: "EX-B",
          title: "Licensed Inspector Report",
          source: "Certified Building Engineer",
          summary: "Independent inspection photographed unsealed flashing seams directly above the bakery\u2019s damaged ovens.",
          side: "prosecution",
          weight: 22,
          inadmissible: false,
          rulingNote: "Expert inspection reports directly establish causation in negligence/contract claims."
        },
        {
          id: "c2_ex3",
          label: "EX-C",
          title: "Oven Repair Invoices",
          source: "Verified Financial Damages",
          summary: "Itemized receipts documenting $14,200 in water-damaged electrical relays and lost pastry inventory.",
          side: "prosecution",
          weight: 10,
          inadmissible: false,
          rulingNote: "Documented invoices substantiate the monetary damages claimed."
        },
        {
          id: "c2_ex4",
          label: "EX-D",
          title: "Regional Storm Advisory",
          source: "National Weather Archive",
          summary: "Defense submits official weather data showing 55 mph wind gusts during the storm, arguing extreme weather contributed.",
          side: "defense",
          weight: -14,
          inadmissible: false,
          rulingNote: "Admissible defense context that weighs slightly against plaintiff, though 55 mph is not a hurricane."
        },
        {
          id: "c2_ex5",
          label: "EX-E",
          title: "Anonymous 1-Star Post",
          source: "Unverified Online Forum",
          summary: 'An anonymous username posted "Apex Roofing always cuts corners on every job in town!" with no dates or proof.',
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Anonymous internet comments cannot be cross-examined and must be excluded."
        },
        {
          id: "c2_ex6",
          label: "EX-F",
          title: "Delivery Driver\u2019s Hearsay",
          source: "Secondhand Remark",
          summary: "A flour driver says he overheard someone at a diner claim Apex forgot to order sealant last month.",
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Overheard secondhand remarks without firsthand testimony are excluded."
        }
      ],
      jurors: [
        {
          id: "j1",
          name: "Arthur",
          role: "Retired Teacher",
          portraitFrame: 0,
          initialLean: "undecided",
          affirmThreshold: 52,
          concernQuote: "In civil court, we ask whether liability is more likely than not.",
          convincedQuote: "Over 50% proof\u2014Apex more likely than not breached the contract.",
          skepticalQuote: "Not yet past the 50% civil tipping point."
        },
        {
          id: "j2",
          name: "Maya",
          role: "Structural Engineer",
          portraitFrame: 1,
          initialLean: "acquit",
          keyExhibitId: "c2_ex2",
          affirmThreshold: 55,
          concernQuote: "Stubborn holdout: Storms happen\u2014show me an engineering report proving bad flashing!",
          convincedQuote: "Unsealed flashing seams in the inspector report prove faulty workmanship.",
          skepticalQuote: "Without an engineering report, I blame the storm."
        },
        {
          id: "j3",
          name: "Tomas",
          role: "Hardware Shopkeeper",
          portraitFrame: 2,
          initialLean: "undecided",
          affirmThreshold: 54,
          concernQuote: "A signed warranty means something if the roof actually leaked from poor work.",
          convincedQuote: "The warranty and inspection outweigh the storm defense.",
          skepticalQuote: "Still leaning defense until more proof is weighed."
        },
        {
          id: "j4",
          name: "Clara",
          role: "Clinic Nurse",
          portraitFrame: 4,
          initialLean: "undecided",
          affirmThreshold: 51,
          concernQuote: "Let us filter out the anonymous online gossip first.",
          convincedQuote: "The verified records tip the scale past 50% for the bakery.",
          skepticalQuote: "We need verified evidence above 50%."
        },
        {
          id: "j5",
          name: "Victor",
          role: "Senior Accountant",
          portraitFrame: 5,
          initialLean: "acquit",
          affirmThreshold: 74,
          concernQuote: "Even in civil court, I hold out unless the numbers are overwhelming.",
          convincedQuote: "The financial and technical proof is compelling.",
          skepticalQuote: "I remain skeptical\u2014though in civil court, a majority still decides!"
        },
        {
          id: "j6",
          name: "Devon",
          role: "Civic Student",
          portraitFrame: 6,
          initialLean: "undecided",
          affirmThreshold: 52,
          concernQuote: "Civil standard: >50% proof and a majority of 4+ jurors.",
          convincedQuote: "Preponderance of evidence is clearly met!",
          skepticalQuote: "Plaintiff has not crossed 50% yet."
        }
      ]
    },
    {
      id: "case_3_arson",
      caseNumber: "CR-2026-041",
      title: "State v. Elena Rostova",
      charge: "Felony Arson at Harbor Pier",
      courtType: "criminal",
      requiredStandard: "beyond_reasonable_doubt",
      thresholdPercent: 90,
      baselineProof: 20,
      correctVerdict: "not_guilty",
      summary: "A late-night fire destroyed Pier 7 Storage. Prosecutors accuse co-owner Elena Rostova of felony arson for insurance money. Weigh every verified exhibit honestly\u2014and watch carefully whether the evidence actually clears the 90% criminal threshold!",
      civicsLesson: 'Reasonable Doubt protects the innocent: even when evidence looks "more likely than not" (55\u201365%), a jury MUST acquit in a criminal trial if reasonable doubt remains. Applying a 51% civil standard to a felony is a mistrial.',
      exhibits: [
        {
          id: "c3_ex1",
          label: "EX-A",
          title: "Insurance Policy Update",
          source: "Subpoenaed Insurer File",
          summary: "Rostova increased fire coverage on Pier 7 by 20% three months earlier after renovating the warehouse roof.",
          side: "prosecution",
          weight: 18,
          inadmissible: false,
          rulingNote: "Admissible circumstantial motive evidence, though roof renovations also explain higher coverage."
        },
        {
          id: "c3_ex2",
          label: "EX-B",
          title: "Distant Witness Sighting",
          source: "Sworn Night Watchman",
          summary: "Watchman saw a dark blue sedan near the pier in fog at 11:20 PM; Rostova owns a dark blue sedan, though no plate was read.",
          side: "prosecution",
          weight: 16,
          inadmissible: false,
          rulingNote: "Admissible eyewitness account, but foggy conditions and no license plate leave doubt."
        },
        {
          id: "c3_ex3",
          label: "EX-C",
          title: "Garage Gasoline Can",
          source: "Warrant Search Inventory",
          summary: "Investigators found a standard 2-gallon gas can in Rostova\u2019s home garage alongside a lawnmower.",
          side: "prosecution",
          weight: 14,
          inadmissible: false,
          rulingNote: "Admissible physical item, though common in ordinary households."
        },
        {
          id: "c3_ex4",
          label: "EX-D",
          title: "Pier Transformer Fault Log",
          source: "City Utility Maintenance Record",
          summary: "Defense submits official utility logs showing two electrical arcing complaints on Pier 7\u2019s aging transformer that same week.",
          side: "defense",
          weight: -16,
          inadmissible: false,
          rulingNote: "Strong verified defense evidence offering a plausible accidental cause for the fire."
        },
        {
          id: "c3_ex5",
          label: "EX-E",
          title: "Warrantless Phone Text Dump",
          source: "Excluded \u2014 4th Amendment Violation",
          summary: "Detective copied private messages from Rostova\u2019s locked phone without a warrant or consent. Judge ruled it unlawfully seized.",
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE (EXCLUSIONARY RULE): Evidence seized without a valid warrant violates the 4th Amendment and must be rejected."
        },
        {
          id: "c3_ex6",
          label: "EX-F",
          title: "Dockworker Coffee Rumor",
          source: "Unverified Hearsay",
          summary: 'An unnamed pier worker told a reporter that "everyone knows Elena wanted out of that lease."',
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Unverified third-party rumor cannot be used to convict."
        }
      ],
      jurors: [
        {
          id: "j1",
          name: "Arthur",
          role: "Retired Teacher",
          portraitFrame: 0,
          initialLean: "undecided",
          affirmThreshold: 88,
          concernQuote: "Circumstantial clues are intriguing, but is there reasonable doubt?",
          convincedQuote: "The proof is airtight.",
          skepticalQuote: "That faulty electrical transformer creates serious reasonable doubt."
        },
        {
          id: "j2",
          name: "Maya",
          role: "Structural Engineer",
          portraitFrame: 1,
          initialLean: "acquit",
          affirmThreshold: 90,
          concernQuote: "An arcing pier transformer can ignite old timber easily.",
          convincedQuote: "All doubts are resolved.",
          skepticalQuote: "Nowhere near 90% proof\u2014I must vote Not Guilty."
        },
        {
          id: "j3",
          name: "Tomas",
          role: "Hardware Shopkeeper",
          portraitFrame: 2,
          initialLean: "undecided",
          affirmThreshold: 86,
          concernQuote: "Everyone with a lawnmower owns a gas can.",
          convincedQuote: "Conclusive proof.",
          skepticalQuote: "Maybe 50-50, which is NOT enough for felony arson!"
        },
        {
          id: "j4",
          name: "Clara",
          role: "Clinic Nurse",
          portraitFrame: 4,
          initialLean: "undecided",
          affirmThreshold: 88,
          concernQuote: "We cannot use warrantless phone records\u2014due process matters.",
          convincedQuote: "Beyond a reasonable doubt.",
          skepticalQuote: "Too many unanswered questions for a criminal conviction."
        },
        {
          id: "j5",
          name: "Victor",
          role: "Senior Accountant",
          portraitFrame: 5,
          initialLean: "undecided",
          affirmThreshold: 90,
          concernQuote: "Suspicion is not proof beyond a reasonable doubt.",
          convincedQuote: "The numbers prove guilt.",
          skepticalQuote: "The state failed to meet its 90% burden. Not Guilty."
        },
        {
          id: "j6",
          name: "Devon",
          role: "Civic Student",
          portraitFrame: 6,
          initialLean: "acquit",
          affirmThreshold: 90,
          concernQuote: "Careful! Do not apply a 51% civil standard to a criminal felony.",
          convincedQuote: "Threshold met.",
          skepticalQuote: "Reasonable doubt remains\u2014we must acquit (Not Guilty)."
        }
      ]
    },
    {
      id: "case_4_transit",
      caseNumber: "CV-2026-218",
      title: "Rivera v. Metro Transit",
      charge: "Civil Negligence & Slip Injury",
      courtType: "civil",
      requiredStandard: "preponderance",
      thresholdPercent: 51,
      baselineProof: 40,
      correctVerdict: "not_liable",
      summary: "Passenger Luis Rivera slipped while boarding Bus #42 and sues Metro Transit for negligence, claiming the steps were left slick with oil. Determine whether the plaintiff meets the >50% civil Preponderance of the Evidence standard.",
      civicsLesson: "Even under the lower >50% civil burden of proof, the plaintiff still bears the responsibility to prove negligence. When verified defense evidence outweighs the claim, the proper verdict is Not Liable.",
      exhibits: [
        {
          id: "c4_ex1",
          label: "EX-A",
          title: "Urgent Care Sprain Bill",
          source: "Certified Medical Record",
          summary: "Hospital invoice confirming Rivera suffered a sprained ankle on the afternoon of the bus ride.",
          side: "prosecution",
          weight: 14,
          inadmissible: false,
          rulingNote: "Proves injury occurred, though not whether Metro Transit caused it."
        },
        {
          id: "c4_ex2",
          label: "EX-B",
          title: "Plaintiff Sworn Statement",
          source: "Cross-Examined Testimony",
          summary: "Rivera testifies he hurried onto the bus while checking his phone and felt his sneaker slip on the top step.",
          side: "prosecution",
          weight: 10,
          inadmissible: false,
          rulingNote: "Admissible firsthand testimony, though hurrying while distracted weakens negligence."
        },
        {
          id: "c4_ex3",
          label: "EX-C",
          title: "Bus Interior Dashcam",
          source: "Verified Transit Video",
          summary: "HD doorway video shows dry, non-slip ribbed rubber treads with zero oil sheen and a yellow caution decal clearly visible.",
          side: "defense",
          weight: -22,
          inadmissible: false,
          rulingNote: "Direct video evidence strongly refutes the claim of an oily floor."
        },
        {
          id: "c4_ex4",
          label: "EX-D",
          title: "Morning Inspection Log",
          source: "Signed Depot Checklist",
          summary: "Certified 6:00 AM mechanic checklist confirming Bus #42 passed step-tread safety and cleaning inspection.",
          side: "defense",
          weight: -12,
          inadmissible: false,
          rulingNote: "Verified maintenance records show reasonable care by the transit authority."
        },
        {
          id: "c4_ex5",
          label: "EX-E",
          title: "Viral Social Media Clip",
          source: "Unauthenticated Post (Different Bus)",
          summary: "A random commuter\u2019s post from 6 months ago complaining about a wet floor on a completely different route.",
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE / IRRELEVANT: Unverified posts about other routes cannot prove negligence on Bus #42."
        },
        {
          id: "c4_ex6",
          label: "EX-F",
          title: "Cousin\u2019s Secondhand Note",
          source: "Inadmissible Hearsay",
          summary: 'Rivera\u2019s cousin wrote a note saying "someone at the bus stop told me the driver never mops."',
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Out-of-court statements from unidentified speakers are excluded."
        }
      ],
      jurors: [
        {
          id: "j1",
          name: "Arthur",
          role: "Retired Teacher",
          portraitFrame: 0,
          initialLean: "undecided",
          affirmThreshold: 52,
          concernQuote: "An injury alone does not prove negligence\u2014let us check the bus video.",
          convincedQuote: "Plaintiff crossed 50%.",
          skepticalQuote: "The doorway video shows dry treads. Metro Transit is Not Liable."
        },
        {
          id: "j2",
          name: "Maya",
          role: "Structural Engineer",
          portraitFrame: 1,
          initialLean: "undecided",
          affirmThreshold: 55,
          concernQuote: "Show me the surface condition of the bus steps.",
          convincedQuote: "Negligence proven.",
          skepticalQuote: "Dry ribbed rubber treads and a signed safety log\u2014Not Liable."
        },
        {
          id: "j3",
          name: "Tomas",
          role: "Hardware Shopkeeper",
          portraitFrame: 2,
          initialLean: "undecided",
          affirmThreshold: 52,
          concernQuote: "I feel for his sprained ankle, but was it the bus company\u2019s fault?",
          convincedQuote: "More likely than not liable.",
          skepticalQuote: "Scale tips below 50%. Not Liable."
        },
        {
          id: "j4",
          name: "Clara",
          role: "Clinic Nurse",
          portraitFrame: 4,
          initialLean: "affirm",
          affirmThreshold: 51,
          concernQuote: "He clearly sprained his ankle\u2014let us see if the transit authority was negligent.",
          convincedQuote: "Evidence favors the plaintiff.",
          skepticalQuote: "Looking at the video, it was an unfortunate accident, not negligence."
        },
        {
          id: "j5",
          name: "Victor",
          role: "Senior Accountant",
          portraitFrame: 5,
          initialLean: "acquit",
          affirmThreshold: 60,
          concernQuote: "Taxpayers should not pay unless negligence is actually proven >50%.",
          convincedQuote: "Liability proven.",
          skepticalQuote: "Defense evidence clearly outweighs the claim. Not Liable."
        },
        {
          id: "j6",
          name: "Devon",
          role: "Civic Student",
          portraitFrame: 6,
          initialLean: "undecided",
          affirmThreshold: 52,
          concernQuote: "Plaintiff must beat 50% on the scale to win a civil negligence suit.",
          convincedQuote: "Preponderance met.",
          skepticalQuote: "Well under 50%\u2014the proper civil verdict is Not Liable."
        }
      ]
    },
    {
      id: "case_5_forgery",
      caseNumber: "CR-2026-088",
      title: "State v. Julian Mercer",
      charge: "Felony Art Forgery & Wire Fraud",
      courtType: "criminal",
      requiredStandard: "beyond_reasonable_doubt",
      thresholdPercent: 90,
      baselineProof: 18,
      correctVerdict: "guilty",
      summary: "Restorer Julian Mercer sold a purported 18th-century oil painting to the Civic Museum for $240,000. Prosecutors charge him with felony forgery and wire fraud. Filter out two tainted exhibits, weigh the verified science and bank records, and persuade two stubborn jurors!",
      civicsLesson: "Due Process demands excluding illegally obtained evidence AND hearsay\u2014yet when lawful warrants, forensic science, and financial records unite above 90%, a unanimous jury upholds justice.",
      exhibits: [
        {
          id: "c5_ex1",
          label: "EX-A",
          title: "Pigment Mass Spectrometry",
          source: "Museum Conservation Lab",
          summary: 'Chemical analysis detects synthetic titanium white pigment invented in 1921 beneath the canvas\u2019s "1780" varnish layer.',
          side: "prosecution",
          weight: 24,
          inadmissible: false,
          rulingNote: "Peer-reviewed laboratory chemical dating is decisive physical evidence."
        },
        {
          id: "c5_ex2",
          label: "EX-B",
          title: "Subpoenaed Bank Wire Trace",
          source: "Federal Financial Records",
          summary: "Verified wire transfer routes the museum\u2019s $240,000 directly into Mercer\u2019s private offshore shell account within 4 hours.",
          side: "prosecution",
          weight: 22,
          inadmissible: false,
          rulingNote: "Authenticated banking records establish intentional wire fraud."
        },
        {
          id: "c5_ex3",
          label: "EX-C",
          title: "Warrant Studio Seizure",
          source: "Executed Judicial Warrant",
          summary: "Lawful studio search uncovered tracing grids, artificial craquelure chemicals, and practice drafts of the forged signature.",
          side: "prosecution",
          weight: 22,
          inadmissible: false,
          rulingNote: "Physical tools of forgery seized under a valid warrant carry immense weight."
        },
        {
          id: "c5_ex4",
          label: "EX-D",
          title: "Handwriting Expert Analysis",
          source: "Forensic Document Examiner",
          summary: "Certified examiner matched pen-pressure loops on the provenance certificate directly to Mercer\u2019s studio ledger.",
          side: "prosecution",
          weight: 14,
          inadmissible: false,
          rulingNote: "Qualified expert testimony supports the forgery charge."
        },
        {
          id: "c5_ex5",
          label: "EX-E",
          title: "Gallery Character Letter",
          source: "Defense Character Witness",
          summary: "A former colleague testifies Mercer previously restored three genuine watercolors honestly in 2019.",
          side: "defense",
          weight: -6,
          inadmissible: false,
          rulingNote: "Admissible character testimony, though past honest work does not undo physical forgery."
        },
        {
          id: "c5_ex6",
          label: "EX-F",
          title: "Warrantless Desk Photo",
          source: "Excluded \u2014 Unlawful Search",
          summary: "A private security guard broke into Mercer\u2019s locked desk drawer without a warrant and snapped a blurry phone photo.",
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE: Unlawfully obtained evidence must be excluded to protect constitutional due process."
        },
        {
          id: "c5_ex7",
          label: "EX-G",
          title: "Auction House Gossip",
          source: "Unverified Hearsay",
          summary: 'An anonymous bidder whispered to a clerk that "Mercer bragged at a gala about fooling museums."',
          side: "inadmissible",
          weight: 0,
          inadmissible: true,
          rulingNote: "INADMISSIBLE HEARSAY: Unsworn anonymous gossip must be stamped inadmissible."
        }
      ],
      jurors: [
        {
          id: "j1",
          name: "Arthur",
          role: "Retired Teacher",
          portraitFrame: 0,
          initialLean: "undecided",
          affirmThreshold: 84,
          concernQuote: "Art history is subtle\u2014we need hard proof of intentional fraud.",
          convincedQuote: "The forged drafts and modern pigment prove guilt beyond doubt.",
          skepticalQuote: "Keep weighing the verified exhibits."
        },
        {
          id: "j2",
          name: "Maya",
          role: "Structural Engineer",
          portraitFrame: 1,
          initialLean: "acquit",
          keyExhibitId: "c5_ex1",
          affirmThreshold: 86,
          concernQuote: "Stubborn holdout: Show me chemical proof the painting itself is modern!",
          convincedQuote: '1921 titanium white under "1780" varnish\u2014scientific proof positive!',
          skepticalQuote: "I need lab spectrometry on the scale before I budge."
        },
        {
          id: "j3",
          name: "Tomas",
          role: "Hardware Shopkeeper",
          portraitFrame: 2,
          initialLean: "undecided",
          affirmThreshold: 82,
          concernQuote: "Discard the gossip and warrantless photos\u2014stick to lawful proof.",
          convincedQuote: "Caught red-handed with lawful warrants.",
          skepticalQuote: "Not quite past reasonable doubt yet."
        },
        {
          id: "j4",
          name: "Clara",
          role: "Clinic Nurse",
          portraitFrame: 4,
          initialLean: "undecided",
          affirmThreshold: 84,
          concernQuote: "Make sure every exhibit we rely on respects due process.",
          convincedQuote: "Lawful, thorough, and beyond a reasonable doubt.",
          skepticalQuote: "We still need more verified evidence."
        },
        {
          id: "j5",
          name: "Victor",
          role: "Senior Accountant",
          portraitFrame: 5,
          initialLean: "acquit",
          keyExhibitId: "c5_ex2",
          affirmThreshold: 88,
          concernQuote: "Stubborn holdout: Follow the money\u2014where did the $240,000 wire go?",
          convincedQuote: "An offshore shell transfer in 4 hours proves deliberate wire fraud.",
          skepticalQuote: "Put the subpoenaed bank wire trace on the scale first!"
        },
        {
          id: "j6",
          name: "Devon",
          role: "Civic Student",
          portraitFrame: 6,
          initialLean: "undecided",
          affirmThreshold: 88,
          concernQuote: "Final criminal trial: \u226590% proof and 6/6 unanimous consensus!",
          convincedQuote: "All 6 jurors united above 90%\u2014ready for the verdict form!",
          skepticalQuote: "Not yet at 90% proof."
        }
      ]
    }
  ];

  // src/scenes/DeliberationScene.ts
  var DeliberationScene = class extends import_phaser.default.Scene {
    bus;
    audio;
    // Game progression state
    screen = "title";
    caseIndex = 0;
    reputation = 100;
    results = [];
    selectedExhibitId = null;
    placements = /* @__PURE__ */ new Map();
    hearsayWarnedIds = /* @__PURE__ */ new Set();
    proofPercent = 20;
    targetScaleAngle = 0;
    currentScaleAngle = 0;
    elapsedTime = 0;
    paused = false;
    // Display objects
    bgTable;
    lampGlow;
    scaleContainer;
    scaleSprite;
    scaleDropRing;
    scaleLabel;
    scaleCountText;
    trayContainer;
    traySprite;
    trayDropRing;
    trayLabel;
    trayCountText;
    gavelContainer;
    gavelSprite;
    gavelLabel;
    folders = [];
    jurors = [];
    resizeHandler;
    constructor() {
      super({ key: "DeliberationScene" });
    }
    init(data) {
      if (data?.bus) this.bus = data.bus;
      if (data?.audio) this.audio = data.audio;
      this.screen = "title";
      this.caseIndex = 0;
      this.reputation = 100;
      this.results = [];
      this.selectedExhibitId = null;
      this.placements.clear();
      this.hearsayWarnedIds.clear();
      this.proofPercent = 20;
      this.elapsedTime = 0;
      this.paused = false;
    }
    preload() {
      this.load.image("oak_table", "assets/backgrounds/oak_table.png");
      this.load.image("folder_manila", "assets/sprites/folder_manila.png");
      this.load.image("brass_scale", "assets/sprites/brass_scale.png");
      this.load.image("reject_tray", "assets/sprites/reject_tray.png");
      this.load.image("gavel", "assets/sprites/gavel.png");
      this.load.spritesheet("juror_portraits", "assets/sprites/juror_portraits_4x2.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.folders = [];
      this.jurors = [];
      this.bgTable = this.add.image(0, 0, "oak_table").setOrigin(0.5, 0.5).setDepth(0);
      this.lampGlow = this.add.circle(0, 0, 320, 16766858, 0.08).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(1);
      this.scaleContainer = this.add.container(0, 0).setDepth(10);
      this.scaleDropRing = this.add.circle(0, 0, 92, 13935690, 0.08).setStrokeStyle(2.5, 15780988, 0.55);
      this.scaleSprite = this.add.image(0, -6, "brass_scale").setOrigin(0.5, 0.5);
      this.scaleLabel = this.add.text(0, 82, "PROOF SCALE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#f6eedc",
        backgroundColor: "#23140ccc",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5);
      this.scaleCountText = this.add.text(0, 102, "0 Exhibits Weighed", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "12px",
        color: "#f0cc7c",
        stroke: "#1b1009",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.scaleContainer.add([
        this.scaleDropRing,
        this.scaleSprite,
        this.scaleLabel,
        this.scaleCountText
      ]);
      this.trayContainer = this.add.container(0, 0).setDepth(10);
      this.trayDropRing = this.add.rectangle(0, 0, 146, 126, 10363936, 0.08).setStrokeStyle(2, 14244690, 0.55);
      this.traySprite = this.add.image(0, 0, "reject_tray").setOrigin(0.5, 0.5);
      this.trayLabel = this.add.text(0, 56, "INADMISSIBLE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#ffd9d4",
        backgroundColor: "#7a1916dd",
        padding: { x: 7, y: 2 }
      }).setOrigin(0.5);
      this.trayCountText = this.add.text(0, 74, "0 Excluded", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "12px",
        color: "#f5d5cf",
        stroke: "#1b1009",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.trayContainer.add([
        this.trayDropRing,
        this.traySprite,
        this.trayLabel,
        this.trayCountText
      ]);
      this.gavelContainer = this.add.container(0, 0).setDepth(12);
      this.gavelSprite = this.add.image(0, 0, "gavel").setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      this.gavelLabel = this.add.text(0, 56, "VERDICT GAVEL", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#f6eedc",
        backgroundColor: "#3e2415dd",
        padding: { x: 7, y: 2 }
      }).setOrigin(0.5);
      this.gavelContainer.add([this.gavelSprite, this.gavelLabel]);
      this.gavelSprite.on("pointerdown", () => {
        if (this.screen !== "playing") return;
        this.audio?.playSfx("click");
        this.bus?.emit("request-verdict-modal");
      });
      this.gavelSprite.on("pointerover", () => {
        if (this.screen !== "playing") return;
        this.tweens.add({ targets: this.gavelContainer, scale: 1.07, duration: 120 });
      });
      this.gavelSprite.on("pointerout", () => {
        this.tweens.add({ targets: this.gavelContainer, scale: 1, duration: 120 });
      });
      this.input.on(
        "dragstart",
        (_pointer, gameObject) => {
          if (this.screen !== "playing") return;
          const exId = gameObject.getData("exhibitId");
          if (!exId) return;
          this.selectExhibit(exId);
          gameObject.setDepth(50);
          this.tweens.add({ targets: gameObject, scale: 1.12, angle: 0, duration: 100 });
          this.audio?.playSfx("paper", { volume: 0.65 });
        }
      );
      this.input.on(
        "drag",
        (_pointer, gameObject, dragX, dragY) => {
          if (this.screen !== "playing") return;
          gameObject.setPosition(dragX, dragY);
          const overScale = this.isOverScale(dragX, dragY);
          const overTray = this.isOverTray(dragX, dragY);
          this.scaleDropRing.setFillStyle(13935690, overScale ? 0.28 : 0.08);
          this.trayDropRing.setFillStyle(10363936, overTray ? 0.34 : 0.08);
        }
      );
      this.input.on(
        "dragend",
        (_pointer, gameObject) => {
          if (this.screen !== "playing") return;
          this.scaleDropRing.setFillStyle(13935690, 0.08);
          this.trayDropRing.setFillStyle(10363936, 0.08);
          const exId = gameObject.getData("exhibitId");
          if (!exId) return;
          const folder = this.folders.find((f) => f.exhibit.id === exId);
          if (!folder) return;
          if (this.isOverTray(gameObject.x, gameObject.y)) {
            this.placeExhibit(exId, "rejected");
          } else if (this.isOverScale(gameObject.x, gameObject.y)) {
            const side = folder.exhibit.side === "defense" ? "defense" : "prosecution";
            this.placeExhibit(exId, side);
          } else {
            this.snapFolderToSlot(folder);
          }
        }
      );
      this.buildCaseVisuals(CASES[0]);
      this.layoutAll(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutAll(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.bus?.emit("scene-ready");
    }
    update(_time, delta) {
      if (this.paused) return;
      this.stepSimulation(delta / 1e3);
    }
    stepSimulation(dtSeconds) {
      const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
      this.elapsedTime += dt;
      if (this.lampGlow) {
        this.lampGlow.setAlpha(0.065 + Math.sin(this.elapsedTime * 1.3) * 0.02);
      }
      const neutralOffset = (this.proofPercent - 50) / 50;
      const ambientSway = Math.sin(this.elapsedTime * 1.6) * 0.015;
      this.targetScaleAngle = import_phaser.default.Math.Clamp(neutralOffset * 0.16, -0.18, 0.18) + ambientSway;
      this.currentScaleAngle += (this.targetScaleAngle - this.currentScaleAngle) * Math.min(1, dt * 6);
      if (this.scaleSprite) {
        this.scaleSprite.setRotation(this.currentScaleAngle);
      }
    }
    startNewSession() {
      this.screen = "playing";
      this.caseIndex = 0;
      this.reputation = 100;
      this.results = [];
      this.loadCase(0);
      this.audio?.unlockAndStartBgm();
      this.audio?.playSfx("gavel", { volume: 0.75 });
    }
    loadCase(index) {
      this.caseIndex = index;
      const c = this.getCurrentCase();
      this.selectedExhibitId = null;
      this.placements.clear();
      this.hearsayWarnedIds.clear();
      this.proofPercent = c.baselineProof;
      this.buildCaseVisuals(c);
      this.layoutAll(this.scale.width, this.scale.height);
      this.recomputeProofAndJurors(false);
      if (c.exhibits.length > 0) {
        this.selectExhibit(c.exhibits[0].id, true);
      }
      this.bus?.emit("case-loaded", {
        caseData: c,
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
        reputation: this.reputation
      });
      this.emitFullState();
    }
    getCurrentCase() {
      return CASES[import_phaser.default.Math.Clamp(this.caseIndex, 0, CASES.length - 1)];
    }
    getSelectedExhibit() {
      if (!this.selectedExhibitId) return null;
      return this.getCurrentCase().exhibits.find((e) => e.id === this.selectedExhibitId) ?? null;
    }
    getPlacement(exhibitId) {
      return this.placements.get(exhibitId) ?? "table";
    }
    selectExhibit(exhibitId, silent = false) {
      this.selectedExhibitId = exhibitId;
      for (const f of this.folders) {
        const selected = f.exhibit.id === exhibitId;
        f.sprite.setTint(selected ? 16774084 : 16777215);
        f.container.setDepth(selected ? 28 : f.placement === "table" ? 18 : 14);
      }
      if (!silent) {
        this.audio?.playSfx("paper", { volume: 0.55 });
      }
      const ex = this.getSelectedExhibit();
      this.bus?.emit("exhibit-selected", {
        exhibit: ex,
        placement: ex ? this.getPlacement(ex.id) : "table"
      });
    }
    placeExhibit(exhibitId, placement) {
      const c = this.getCurrentCase();
      const ex = c.exhibits.find((e) => e.id === exhibitId);
      const folder = this.folders.find((f) => f.exhibit.id === exhibitId);
      if (!ex || !folder) return;
      this.placements.set(exhibitId, placement);
      folder.placement = placement;
      if (ex.inadmissible && (placement === "prosecution" || placement === "defense")) {
        this.audio?.playSfx("warning");
        if (!this.hearsayWarnedIds.has(ex.id)) {
          this.hearsayWarnedIds.add(ex.id);
          this.reputation = Math.max(0, this.reputation - 8);
        }
        this.bus?.emit("judicial-notice", {
          text: `Judicial Warning (-8 Rep): "${ex.title}" is ${ex.rulingNote} Stamp it INADMISSIBLE instead!`,
          isWarning: true
        });
        this.cameras.main.shake(180, 4e-3);
      } else if (placement === "rejected") {
        this.audio?.playSfx("reject");
        this.spawnStampBurst(this.trayContainer.x, this.trayContainer.y, 13185835);
        if (ex.inadmissible) {
          this.bus?.emit("judicial-notice", {
            text: `Properly Excluded: "${ex.title}" stamped INADMISSIBLE and removed from deliberation.`,
            isWarning: false
          });
        } else {
          this.bus?.emit("judicial-notice", {
            text: `Note: "${ex.title}" is actually admissible evidence. You can return it to the table if needed.`,
            isWarning: true
          });
        }
      } else if (placement === "prosecution") {
        this.audio?.playSfx("scale_up");
        this.spawnStampBurst(this.scaleContainer.x, this.scaleContainer.y, 13935690);
        this.bus?.emit("judicial-notice", {
          text: `Weighed for ${c.courtType === "criminal" ? "Prosecution" : "Plaintiff"}: "${ex.title}".`,
          isWarning: false
        });
      } else if (placement === "defense") {
        this.audio?.playSfx("scale_down");
        this.spawnStampBurst(this.scaleContainer.x, this.scaleContainer.y, 5209768);
        this.bus?.emit("judicial-notice", {
          text: `Weighed for Defense: "${ex.title}".`,
          isWarning: false
        });
      } else {
        this.audio?.playSfx("paper");
      }
      this.updateFolderBadge(folder);
      this.snapFolderToSlot(folder);
      this.recomputeProofAndJurors(true);
      this.selectExhibit(exhibitId, true);
      this.emitFullState();
    }
    submitVerdict(chosenVerdict, chosenStandard) {
      const c = this.getCurrentCase();
      this.playGavelStrike();
      const hearsayExhibits = c.exhibits.filter((e) => e.inadmissible);
      const hearsayCaught = hearsayExhibits.filter(
        (e) => this.placements.get(e.id) === "rejected"
      ).length;
      const hearsayOnScale = hearsayExhibits.filter((e) => {
        const p = this.placements.get(e.id);
        return p === "prosecution" || p === "defense";
      }).length;
      const wrongStandard = chosenStandard !== c.requiredStandard;
      const isHung = chosenVerdict === "hung_jury";
      const isCorrectVerdict = chosenVerdict === c.correctVerdict && !wrongStandard;
      const affirming = this.getAffirmingJurorCount();
      const criminalUnanimityError = c.courtType === "criminal" && chosenVerdict === "guilty" && affirming < 6;
      const criminalThresholdError = c.courtType === "criminal" && chosenVerdict === "guilty" && this.proofPercent < c.thresholdPercent;
      const mistrial = wrongStandard || isHung || criminalUnanimityError || criminalThresholdError || hearsayOnScale > 0;
      let repDelta = 0;
      if (isCorrectVerdict && !mistrial) {
        repDelta = 10 + (hearsayCaught === hearsayExhibits.length ? 5 : 0);
      } else if (wrongStandard) {
        repDelta = -25;
      } else if (isHung) {
        repDelta = -18;
      } else {
        repDelta = -20;
      }
      this.reputation = import_phaser.default.Math.Clamp(this.reputation + repDelta, 0, 100);
      const result = {
        caseId: c.id,
        caseTitle: c.title,
        courtType: c.courtType,
        chosenVerdict,
        chosenStandard,
        correct: isCorrectVerdict && !mistrial,
        mistrial,
        reputationDelta: repDelta,
        hearsayCaught,
        hearsayTotal: hearsayExhibits.length,
        finalProof: Math.round(this.proofPercent)
      };
      this.results.push(result);
      this.emitFullState();
      return result;
    }
    advanceAfterRuling() {
      if (this.reputation <= 0 || this.caseIndex + 1 >= CASES.length) {
        this.screen = "gameover";
        this.bus?.emit("session-complete", {
          results: this.results,
          reputation: this.reputation
        });
        this.emitFullState();
        return;
      }
      this.loadCase(this.caseIndex + 1);
    }
    getAffirmingJurorCount() {
      return this.jurors.filter((j) => j.currentVote === "affirm").length;
    }
    getSnapshot() {
      const c = this.getCurrentCase();
      return {
        screen: this.screen,
        score: this.reputation,
        lives: Math.max(0, Math.ceil(this.reputation / 25)),
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
        courtType: c.courtType,
        proofPercent: Math.round(this.proofPercent),
        thresholdPercent: c.thresholdPercent,
        jurorsAffirming: this.getAffirmingJurorCount(),
        reputation: this.reputation,
        selectedExhibitId: this.selectedExhibitId,
        player: {
          reputation: this.reputation,
          casesCleared: this.results.filter((r) => r.correct).length
        }
      };
    }
    setPaused(p) {
      this.paused = p;
    }
    // ---------- INTERNAL HELPERS ----------
    buildCaseVisuals(c) {
      for (const f of this.folders) f.container.destroy();
      for (const j of this.jurors) j.container.destroy();
      this.folders = [];
      this.jurors = [];
      for (const jd of c.jurors) {
        const container = this.add.container(0, 0).setDepth(15);
        const ring = this.add.circle(0, 0, 34, 2825492, 0.85).setStrokeStyle(3.5, 13935690, 0.9);
        const portrait = this.add.sprite(0, -28, "juror_portraits", jd.portraitFrame).setDisplaySize(142, 142).setInteractive({
          hitArea: new import_phaser.default.Geom.Circle(256, 355, 130),
          hitAreaCallback: import_phaser.default.Geom.Circle.Contains,
          useHandCursor: true
        });
        const nameText = this.add.text(0, 42, jd.name, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#f6eedc",
          stroke: "#1b1009",
          strokeThickness: 3
        }).setOrigin(0.5);
        const votePillBg = this.add.rectangle(0, 58, 72, 16, 3877406, 0.95).setStrokeStyle(1, 13935690, 0.65);
        const votePillText = this.add.text(0, 58, "UNDECIDED", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "9px",
          color: "#f6eedc"
        }).setOrigin(0.5);
        const holdoutBadge = this.add.text(26, -24, "!", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#fff",
          backgroundColor: "#b83227",
          padding: { x: 5, y: 1 }
        }).setOrigin(0.5).setVisible(Boolean(jd.keyExhibitId));
        container.add([ring, portrait, nameText, votePillBg, votePillText, holdoutBadge]);
        const jv = {
          data: jd,
          container,
          portrait,
          ring,
          nameText,
          votePillBg,
          votePillText,
          holdoutBadge,
          currentVote: jd.initialLean
        };
        portrait.on("pointerdown", () => {
          if (this.screen !== "playing") return;
          this.audio?.playSfx("click");
          const quote = jv.currentVote === "affirm" ? jd.convincedQuote : jd.keyExhibitId && !this.isWeighed(jd.keyExhibitId) ? jd.concernQuote : jd.skepticalQuote;
          this.bus?.emit("juror-clicked", {
            juror: jd,
            vote: jv.currentVote,
            quote
          });
          this.tweens.add({
            targets: container,
            scale: { from: container.scale, to: container.scale * 1.09 },
            duration: 110,
            yoyo: true
          });
        });
        this.jurors.push(jv);
      }
      c.exhibits.forEach((ex, idx) => {
        const container = this.add.container(0, 0).setDepth(18);
        const sprite = this.add.image(0, 0, "folder_manila").setOrigin(0.5, 0.5);
        sprite.setDisplaySize(188, 94);
        const idText = this.add.text(-42, -30, ex.label, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "10px",
          color: "#532518"
        }).setOrigin(0, 0.5);
        const titleText = this.add.text(0, 4, ex.title, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "11.5px",
          fontStyle: "bold",
          color: "#221912",
          align: "center",
          wordWrap: { width: 88 }
        }).setOrigin(0.5);
        const stampBadge = this.add.text(0, 32, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "9px",
          color: "#ffffff",
          backgroundColor: "#1f4d35",
          padding: { x: 5, y: 1 }
        }).setOrigin(0.5).setVisible(false);
        container.add([sprite, idText, titleText, stampBadge]);
        container.setSize(102, 92);
        container.setData("exhibitId", ex.id);
        container.setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(container);
        const baseRot = (idx % 3 - 1) * 2.2;
        container.setAngle(baseRot);
        container.on("pointerdown", () => {
          if (this.screen !== "playing") return;
          this.selectExhibit(ex.id);
        });
        this.folders.push({
          exhibit: ex,
          container,
          sprite,
          idText,
          titleText,
          stampBadge,
          homeX: 0,
          homeY: 0,
          baseRotation: baseRot,
          placement: "table"
        });
      });
    }
    layoutAll(width, height) {
      const W = Math.max(width, 320);
      const H = Math.max(height, 300);
      const compact = H < 520 || W < 860;
      if (this.bgTable) {
        this.bgTable.setPosition(W / 2, H / 2);
        const scaleX2 = W / this.bgTable.width;
        const scaleY2 = H / this.bgTable.height;
        this.bgTable.setScale(Math.max(scaleX2, scaleY2));
      }
      if (this.lampGlow) {
        this.lampGlow.setPosition(W * 0.5, H * 0.44);
        this.lampGlow.setRadius(Math.min(W, H) * 0.48);
      }
      const topBand = compact ? 106 : 152;
      const bottomBand = compact ? 114 : 154;
      const playTop = topBand;
      const playH = Math.max(130, H - topBand - bottomBand);
      const jurorY = playTop + Math.min(40, playH * 0.12);
      const jurorScale = compact ? 0.68 : Math.min(0.98, W / 1140);
      const jurorSpan = Math.min(W * 0.84, 860);
      const jurorStartX = (W - jurorSpan) / 2 + jurorSpan / (this.jurors.length * 2);
      const jurorStep = jurorSpan / Math.max(1, this.jurors.length);
      this.jurors.forEach((jv, i) => {
        jv.container.setPosition(jurorStartX + i * jurorStep, jurorY);
        jv.container.setScale(jurorScale);
      });
      const midY = playTop + playH * 0.62;
      const propScale = compact ? 0.64 : Math.min(1, Math.min(W / 1200, playH / 390));
      const scaleX = W * 0.57;
      const scaleY = midY;
      this.scaleContainer.setPosition(scaleX, scaleY);
      this.scaleContainer.setScale(propScale);
      this.scaleSprite.setDisplaySize(235, 235);
      const trayX = W * 0.82;
      const trayY = playTop + playH * 0.46;
      this.trayContainer.setPosition(trayX, trayY);
      this.trayContainer.setScale(propScale * 0.92);
      this.traySprite.setDisplaySize(216, 108);
      const gavelX = W * 0.82;
      const gavelY = playTop + playH * 0.8;
      this.gavelContainer.setPosition(gavelX, gavelY);
      this.gavelContainer.setScale(propScale * 0.88);
      this.gavelSprite.setDisplaySize(156, 156);
      const cols = this.folders.length > 6 ? 4 : 3;
      const rows = Math.ceil(this.folders.length / cols);
      const deckLeft = W * 0.06;
      const deckWidth = W * 0.37;
      const cellW = deckWidth / cols;
      const cellH = Math.min(108, playH * 0.62 / Math.max(1, rows));
      const deckTop = playTop + playH * 0.44;
      const folderScale = compact ? 0.68 : Math.min(1, cellW / 112);
      this.folders.forEach((f, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        f.homeX = deckLeft + col * cellW + cellW * 0.5;
        f.homeY = deckTop + row * cellH + cellH * 0.42;
        f.container.setScale(folderScale);
        this.snapFolderToSlot(f, true);
      });
    }
    snapFolderToSlot(folder, immediate = false) {
      let tx = folder.homeX;
      let ty = folder.homeY;
      let rot = folder.baseRotation;
      let alpha = 1;
      if (folder.placement === "prosecution") {
        const idx = this.folders.filter((f) => f.placement === "prosecution").indexOf(folder);
        tx = this.scaleContainer.x - 42 + idx % 2 * 14;
        ty = this.scaleContainer.y - 16 + idx * 10;
        rot = -5 + idx * 3;
      } else if (folder.placement === "defense") {
        const idx = this.folders.filter((f) => f.placement === "defense").indexOf(folder);
        tx = this.scaleContainer.x + 42 - idx % 2 * 14;
        ty = this.scaleContainer.y - 14 + idx * 10;
        rot = 5 - idx * 3;
      } else if (folder.placement === "rejected") {
        const idx = this.folders.filter((f) => f.placement === "rejected").indexOf(folder);
        tx = this.trayContainer.x + (idx % 2 === 0 ? -6 : 6);
        ty = this.trayContainer.y - 4 + idx * 5;
        rot = -8 + idx * 6;
        alpha = 0.88;
      }
      const baseScale = this.scale.height < 520 || this.scale.width < 860 ? 0.68 : 0.92;
      const targetScale = folder.placement === "table" ? baseScale : baseScale * 0.72;
      if (immediate) {
        folder.container.setPosition(tx, ty).setAngle(rot).setAlpha(alpha).setScale(targetScale);
      } else {
        this.tweens.add({
          targets: folder.container,
          x: tx,
          y: ty,
          angle: rot,
          alpha,
          scale: targetScale,
          duration: 240,
          ease: "Back.easeOut"
        });
      }
    }
    updateFolderBadge(folder) {
      const c = this.getCurrentCase();
      if (folder.placement === "table") {
        folder.stampBadge.setVisible(false);
      } else if (folder.placement === "rejected") {
        folder.stampBadge.setText("INADMISSIBLE").setBackgroundColor("#9e2420").setVisible(true);
      } else if (folder.placement === "prosecution") {
        folder.stampBadge.setText(c.courtType === "criminal" ? "PROSECUTION" : "PLAINTIFF").setBackgroundColor("#1f4d35").setVisible(true);
      } else if (folder.placement === "defense") {
        folder.stampBadge.setText("DEFENSE").setBackgroundColor("#1f3c5c").setVisible(true);
      }
    }
    isWeighed(exhibitId) {
      const p = this.placements.get(exhibitId);
      return p === "prosecution" || p === "defense";
    }
    recomputeProofAndJurors(playFlipAudio) {
      const c = this.getCurrentCase();
      let proof = c.baselineProof;
      let weighedCount = 0;
      let rejectedCount = 0;
      for (const ex of c.exhibits) {
        const p = this.placements.get(ex.id) ?? "table";
        if (p === "prosecution") {
          weighedCount++;
          if (!ex.inadmissible) {
            proof += ex.side === "defense" ? ex.weight * 0.5 : ex.weight;
          }
        } else if (p === "defense") {
          weighedCount++;
          if (!ex.inadmissible) {
            proof += ex.side === "defense" ? ex.weight : -Math.round(ex.weight * 0.35);
          }
        } else if (p === "rejected") {
          rejectedCount++;
        }
      }
      this.proofPercent = import_phaser.default.Math.Clamp(proof, 5, 99);
      this.scaleCountText?.setText(`${weighedCount} Exhibit${weighedCount === 1 ? "" : "s"} Weighed`);
      this.trayCountText?.setText(`${rejectedCount} Excluded`);
      let anyFlipped = false;
      const affirmLabel = c.courtType === "criminal" ? "GUILTY" : "LIABLE";
      const acquitLabel = c.courtType === "criminal" ? "NOT GUILTY" : "NOT LIABLE";
      for (const jv of this.jurors) {
        const jd = jv.data;
        const prevVote = jv.currentVote;
        const keyMet = !jd.keyExhibitId || this.isWeighed(jd.keyExhibitId);
        if (keyMet && this.proofPercent >= jd.affirmThreshold) {
          jv.currentVote = "affirm";
        } else if (weighedCount >= 2 && this.proofPercent < jd.affirmThreshold - 10) {
          jv.currentVote = "acquit";
        } else if (weighedCount === 0) {
          jv.currentVote = jd.initialLean;
        } else {
          jv.currentVote = "undecided";
        }
        if (prevVote !== "affirm" && jv.currentVote === "affirm") {
          anyFlipped = true;
          this.tweens.add({
            targets: jv.container,
            scale: { from: jv.container.scale * 1.15, to: jv.container.scale },
            duration: 240
          });
        }
        jv.holdoutBadge.setVisible(Boolean(jd.keyExhibitId && !keyMet));
        if (jv.currentVote === "affirm") {
          jv.ring.setStrokeStyle(3.5, 3842923, 1);
          jv.votePillBg.setFillStyle(2051381, 0.96);
          jv.votePillText.setText(affirmLabel);
        } else if (jv.currentVote === "acquit") {
          jv.ring.setStrokeStyle(3.5, 6064824, 1);
          jv.votePillBg.setFillStyle(2047068, 0.96);
          jv.votePillText.setText(acquitLabel);
        } else {
          jv.ring.setStrokeStyle(3, 13935690, 0.85);
          jv.votePillBg.setFillStyle(3877406, 0.94);
          jv.votePillText.setText("UNDECIDED");
        }
      }
      if (playFlipAudio && anyFlipped) {
        this.audio?.playSfx("juror_flip", { volume: 0.7 });
      }
    }
    isOverScale(x, y) {
      const dist = import_phaser.default.Math.Distance.Between(x, y, this.scaleContainer.x, this.scaleContainer.y);
      return dist < 110;
    }
    isOverTray(x, y) {
      return Math.abs(x - this.trayContainer.x) < 92 && Math.abs(y - this.trayContainer.y) < 80;
    }
    spawnStampBurst(x, y, color) {
      const ring = this.add.circle(x, y, 16, color, 0.25).setStrokeStyle(3, color, 0.9).setDepth(40);
      this.tweens.add({
        targets: ring,
        radius: 72,
        alpha: 0,
        duration: 340,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
    }
    playGavelStrike() {
      this.audio?.playSfx("stamp", { volume: 0.8 });
      this.time.delayedCall(120, () => {
        this.audio?.playSfx("gavel", { volume: 0.9 });
        this.cameras.main.shake(160, 5e-3);
        this.spawnStampBurst(this.gavelContainer.x, this.gavelContainer.y, 15780988);
      });
      this.tweens.add({
        targets: this.gavelSprite,
        angle: { from: -24, to: 12 },
        scale: { from: 1.18, to: 0.96 },
        duration: 130,
        yoyo: true,
        ease: "Cubic.easeIn"
      });
    }
    emitFullState() {
      const c = this.getCurrentCase();
      const affirming = this.getAffirmingJurorCount();
      const acquitting = this.jurors.filter((j) => j.currentVote === "acquit").length;
      this.bus?.emit("state-updated", {
        snapshot: this.getSnapshot(),
        caseData: c,
        affirming,
        acquitting,
        undecided: this.jurors.length - affirming - acquitting,
        processedCount: Array.from(this.placements.values()).filter((p) => p !== "table").length,
        totalExhibits: c.exhibits.length
      });
    }
  };

  // src/ui/CourtroomUI.ts
  var CourtroomUI = class {
    bus;
    scene;
    audio;
    onSaveRecord;
    // Cached DOM references
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    titleRecord = document.getElementById("title-record");
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    courtBadge = document.getElementById("court-badge");
    caseTitle = document.getElementById("case-title");
    caseCharge = document.getElementById("case-charge");
    hudCaseNum = document.getElementById("hud-case-num");
    hudRep = document.getElementById("hud-rep");
    btnBrief = document.getElementById("btn-brief");
    btnMute = document.getElementById("btn-mute");
    proofValue = document.getElementById("proof-value");
    proofFill = document.getElementById("proof-fill");
    proofThresholdPin = document.getElementById("proof-threshold-pin");
    proofThresholdTag = document.getElementById("proof-threshold-tag");
    standardPill = document.getElementById("standard-pill");
    hintBanner = document.getElementById("hint-banner");
    dossierId = document.getElementById("dossier-id");
    dossierTitle = document.getElementById("dossier-title");
    dossierSource = document.getElementById("dossier-source");
    dossierBody = document.getElementById("dossier-body");
    dossierActions = document.getElementById("dossier-actions");
    btnWeighPros = document.getElementById("btn-weigh-pros");
    btnWeighDef = document.getElementById("btn-weigh-def");
    btnReject = document.getElementById("btn-reject");
    btnResetExhibit = document.getElementById("btn-reset-exhibit");
    jurorSummaryChip = document.getElementById("juror-summary-chip");
    btnOpenVerdict = document.getElementById("btn-open-verdict");
    // Modals
    verdictModal = document.getElementById("verdict-modal");
    verdictModalTitle = document.getElementById("verdict-modal-title");
    verdictChoicesEl = document.getElementById("verdict-choices");
    standardChoicesEl = document.getElementById("standard-choices");
    verdictPollNote = document.getElementById("verdict-poll-note");
    btnCancelVerdict = document.getElementById("btn-cancel-verdict");
    btnSubmitVerdict = document.getElementById("btn-submit-verdict");
    briefModal = document.getElementById("brief-modal");
    briefTitle = document.getElementById("brief-title");
    briefMeta = document.getElementById("brief-meta");
    briefSummary = document.getElementById("brief-summary");
    briefRules = document.getElementById("brief-rules");
    btnCloseBrief = document.getElementById("btn-close-brief");
    rulingModal = document.getElementById("ruling-modal");
    rulingStamp = document.getElementById("ruling-stamp");
    rulingTitle = document.getElementById("ruling-title");
    rulingDelta = document.getElementById("ruling-delta");
    rulingFeedback = document.getElementById("ruling-feedback");
    rulingCivics = document.getElementById("ruling-civics");
    btnNextCase = document.getElementById("btn-next-case");
    summaryModal = document.getElementById("summary-modal");
    summaryStamp = document.getElementById("summary-stamp");
    summarySub = document.getElementById("summary-sub");
    summaryLedger = document.getElementById("summary-ledger");
    summaryStats = document.getElementById("summary-stats");
    btnRestart = document.getElementById("btn-restart");
    selectedStandard = null;
    selectedVerdict = null;
    hintTimer = null;
    constructor(bus, scene, audio, onSaveRecord) {
      this.bus = bus;
      this.scene = scene;
      this.audio = audio;
      this.onSaveRecord = onSaveRecord;
      this.btnStart.disabled = true;
      this.bindDomEvents();
      this.bindBusEvents();
      this.syncMuteLabel();
    }
    showRecord(record) {
      if (record.sessionsCompleted > 0) {
        this.titleRecord.textContent = `Best Foreperson Standing: ${record.bestReputation}/100 \u2022 Sessions Completed: ${record.sessionsCompleted}`;
      } else {
        this.titleRecord.textContent = "5 Alternating Criminal & Civil Cases \u2022 Drag or Click Evidence Folders";
      }
    }
    bindDomEvents() {
      const startGame = () => {
        if (this.btnStart.disabled) return;
        this.titleOverlay.classList.add("hidden");
        this.hudTop.classList.remove("hidden");
        this.hudBottom.classList.remove("hidden");
        this.scene.startNewSession();
      };
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        startGame();
      });
      this.titleOverlay.addEventListener("click", () => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          startGame();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (!this.titleOverlay.classList.contains("hidden") && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startGame();
        }
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.syncMuteLabel();
      });
      this.btnBrief.addEventListener("click", () => {
        this.audio.playSfx("paper");
        this.openBriefModal();
      });
      this.btnCloseBrief.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.briefModal.classList.add("hidden");
      });
      this.btnWeighPros.addEventListener("click", () => {
        const ex = this.scene.getSelectedExhibit();
        if (ex) this.scene.placeExhibit(ex.id, "prosecution");
      });
      this.btnWeighDef.addEventListener("click", () => {
        const ex = this.scene.getSelectedExhibit();
        if (ex) this.scene.placeExhibit(ex.id, "defense");
      });
      this.btnReject.addEventListener("click", () => {
        const ex = this.scene.getSelectedExhibit();
        if (ex) this.scene.placeExhibit(ex.id, "rejected");
      });
      this.btnResetExhibit.addEventListener("click", () => {
        const ex = this.scene.getSelectedExhibit();
        if (ex) this.scene.placeExhibit(ex.id, "table");
      });
      this.btnOpenVerdict.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.openVerdictModal();
      });
      this.btnCancelVerdict.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.verdictModal.classList.add("hidden");
      });
      this.standardChoicesEl.querySelectorAll(".choice-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.selectedStandard = btn.dataset.standard;
          this.standardChoicesEl.querySelectorAll(".choice-card").forEach((b) => b.classList.toggle("selected", b === btn));
        });
      });
      this.btnSubmitVerdict.addEventListener("click", () => {
        if (!this.selectedStandard || !this.selectedVerdict) {
          this.audio.playSfx("warning");
          this.verdictPollNote.textContent = "Please select BOTH the legal burden of proof standard and a verdict before stamping.";
          return;
        }
        this.verdictModal.classList.add("hidden");
        const result = this.scene.submitVerdict(this.selectedVerdict, this.selectedStandard);
        this.openRulingModal(result);
      });
      this.btnNextCase.addEventListener("click", () => {
        this.audio.playSfx("paper");
        this.rulingModal.classList.add("hidden");
        this.scene.advanceAfterRuling();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.playSfx("gavel");
        this.summaryModal.classList.add("hidden");
        this.hudTop.classList.remove("hidden");
        this.hudBottom.classList.remove("hidden");
        this.scene.startNewSession();
      });
    }
    bindBusEvents() {
      this.bus.on("scene-ready", () => {
        this.btnStart.disabled = false;
      });
      this.bus.on(
        "case-loaded",
        (payload) => {
          const { caseData, caseIndex, totalCases, reputation } = payload;
          const isCrim = caseData.courtType === "criminal";
          this.courtBadge.textContent = isCrim ? "CRIMINAL TRIAL" : "CIVIL DISPUTE";
          this.courtBadge.className = `court-badge ${isCrim ? "criminal" : "civil"}`;
          this.caseTitle.textContent = `${caseData.caseNumber}: ${caseData.title}`;
          this.caseCharge.textContent = caseData.charge;
          this.hudCaseNum.textContent = `${caseIndex + 1}/${totalCases}`;
          this.hudRep.textContent = String(reputation);
          this.proofThresholdPin.style.left = `${caseData.thresholdPercent}%`;
          this.proofThresholdTag.textContent = isCrim ? "90% DOUBT" : "51% PREPONDERANCE";
          this.proofThresholdTag.className = `proof-threshold-tag ${isCrim ? "" : "civil"}`;
          this.standardPill.innerHTML = isCrim ? "Beyond a Reasonable Doubt<br/>Unanimous (6/6)" : "Preponderance of Evidence<br/>Majority (\u22654/6)";
          this.btnWeighPros.textContent = isCrim ? "Weigh for Prosecution" : "Weigh for Plaintiff";
          if (caseIndex === 0) {
            this.showHint(
              "Tip: Drag or click folders to weigh verified evidence on the Brass Scale, and stamp Hearsay into the Crimson Tray.",
              false,
              8500
            );
          } else {
            this.showHint(
              isCrim ? `Criminal Trial convened: Requires \u226590% proof and a unanimous 6/6 jury to convict.` : `Civil Dispute convened: Requires >50% proof and a majority (\u22654/6) jury to find liable.`,
              false,
              6e3
            );
          }
        }
      );
      this.bus.on(
        "exhibit-selected",
        (payload) => {
          const { exhibit, placement } = payload;
          if (!exhibit) {
            this.dossierActions.classList.add("hidden");
            return;
          }
          this.dossierId.textContent = exhibit.label;
          this.dossierTitle.textContent = exhibit.title;
          this.dossierSource.textContent = exhibit.source;
          this.dossierBody.textContent = exhibit.summary;
          this.dossierActions.classList.remove("hidden");
          this.btnResetExhibit.classList.toggle("hidden", placement === "table");
        }
      );
      this.bus.on(
        "state-updated",
        (payload) => {
          const { snapshot, caseData, affirming, acquitting } = payload;
          this.hudRep.textContent = String(snapshot.reputation);
          this.proofValue.textContent = `${snapshot.proofPercent}% / REQ ${snapshot.thresholdPercent}%`;
          this.proofFill.style.width = `${snapshot.proofPercent}%`;
          this.proofFill.classList.toggle(
            "cleared",
            snapshot.proofPercent >= snapshot.thresholdPercent
          );
          const isCrim = caseData.courtType === "criminal";
          const affirmWord = isCrim ? "Guilty" : "Liable";
          const acquitWord = isCrim ? "Not Guilty" : "Not Liable";
          this.jurorSummaryChip.innerHTML = `Jury Poll: <strong>${affirming}/6 ${affirmWord}</strong> \u2022 ${acquitting}/6 ${acquitWord}`;
        }
      );
      this.bus.on("judicial-notice", (payload) => {
        this.showHint(payload.text, payload.isWarning, 5200);
      });
      this.bus.on(
        "juror-clicked",
        (payload) => {
          this.showHint(
            `Juror ${payload.juror.name} (${payload.juror.role}): "${payload.quote}"`,
            false,
            5600
          );
        }
      );
      this.bus.on("request-verdict-modal", () => {
        this.openVerdictModal();
      });
      this.bus.on(
        "session-complete",
        (payload) => {
          this.openSummaryModal(payload.results, payload.reputation);
        }
      );
    }
    openBriefModal() {
      const c = this.scene.getCurrentCase();
      this.briefTitle.textContent = `${c.caseNumber} \u2014 ${c.title}`;
      this.briefMeta.textContent = `${c.courtType === "criminal" ? "CRIMINAL COURT" : "CIVIL COURT"} \u2022 ${c.charge}`;
      this.briefSummary.textContent = c.summary;
      this.briefRules.innerHTML = c.courtType === "criminal" ? '<strong>Criminal Standard:</strong> Must reach <strong>\u226590%</strong> verified proof ("Beyond a Reasonable Doubt") AND a <strong>6/6 Unanimous</strong> jury to convict. Otherwise, acquit (Not Guilty). Applying a 51% civil standard causes a Mistrial.' : '<strong>Civil Standard:</strong> Must exceed <strong>50%</strong> verified proof ("Preponderance of the Evidence") AND a <strong>\u22654/6 Majority</strong> jury to find Liable. Otherwise, find Not Liable.';
      this.briefModal.classList.remove("hidden");
    }
    openVerdictModal() {
      const c = this.scene.getCurrentCase();
      const snap = this.scene.getSnapshot();
      const isCrim = c.courtType === "criminal";
      this.verdictModalTitle.textContent = `Verdict Form \u2014 ${c.title}`;
      this.selectedStandard = null;
      this.selectedVerdict = null;
      this.standardChoicesEl.querySelectorAll(".choice-card").forEach((b) => b.classList.remove("selected"));
      const options = isCrim ? [
        {
          id: "guilty",
          title: "GUILTY",
          desc: "Requires \u226590% proof & 6/6 unanimous jury."
        },
        {
          id: "not_guilty",
          title: "NOT GUILTY",
          desc: "Reasonable doubt remains (<90% proof)."
        },
        {
          id: "hung_jury",
          title: "HUNG JURY",
          desc: "Deadlock \u2014 triggers mistrial & review board."
        }
      ] : [
        {
          id: "liable",
          title: "LIABLE",
          desc: "Requires >50% proof & majority (\u22654/6) jury."
        },
        {
          id: "not_liable",
          title: "NOT LIABLE",
          desc: "Plaintiff did not prove claim >50%."
        },
        {
          id: "hung_jury",
          title: "HUNG JURY",
          desc: "Deadlock \u2014 triggers mistrial & review board."
        }
      ];
      this.verdictChoicesEl.innerHTML = "";
      for (const opt of options) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card";
        btn.dataset.verdict = opt.id;
        btn.innerHTML = `<strong>${opt.title}</strong><span>${opt.desc}</span>`;
        btn.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.selectedVerdict = opt.id;
          this.verdictChoicesEl.querySelectorAll(".choice-card").forEach((b) => b.classList.toggle("selected", b === btn));
        });
        this.verdictChoicesEl.appendChild(btn);
      }
      this.verdictPollNote.innerHTML = `<strong>Current Scale Reading:</strong> ${snap.proofPercent}% proof (Threshold: ${snap.thresholdPercent}%) \u2022 <strong>Jurors Affirming:</strong> ${snap.jurorsAffirming}/6.`;
      this.verdictModal.classList.remove("hidden");
    }
    openRulingModal(result) {
      const c = this.scene.getCurrentCase();
      const isGood = result.correct && !result.mistrial;
      this.rulingStamp.textContent = isGood ? "VERDICT UPHELD" : result.chosenStandard !== c.requiredStandard ? "MISTRIAL \u2014 WRONG STANDARD" : result.chosenVerdict === "hung_jury" ? "MISTRIAL \u2014 HUNG JURY" : "REVIEW BOARD REPRIMAND";
      this.rulingStamp.className = `ruling-stamp ${isGood ? "good" : "bad"}`;
      this.rulingTitle.textContent = `${c.title} \u2014 Court Ruling`;
      const sign = result.reputationDelta >= 0 ? "+" : "";
      this.rulingDelta.textContent = `Foreperson Standing: ${sign}${result.reputationDelta} pts \u2022 Hearsay Filtered: ${result.hearsayCaught}/${result.hearsayTotal} \u2022 Scale Proof: ${result.finalProof}%`;
      if (isGood) {
        this.rulingFeedback.textContent = `Exemplary deliberation! You applied the proper ${c.courtType === "criminal" ? "Beyond a Reasonable Doubt" : "Preponderance of the Evidence"} standard and delivered the legally sound verdict (${result.chosenVerdict.replace("_", " ").toUpperCase()}).`;
      } else if (result.chosenStandard !== c.requiredStandard) {
        this.rulingFeedback.textContent = `MISTRIAL DECLARED: You applied the wrong constitutional burden of proof! ${c.courtType === "criminal" ? "Applying a 51% civil preponderance standard to a criminal felony violates Due Process." : "Civil disputes use Preponderance of the Evidence (>50%), not the 90% criminal standard."}`;
      } else if (result.chosenVerdict === "hung_jury") {
        this.rulingFeedback.textContent = "The trial ended in a Hung Jury. The Public Review Board recorded a reputation penalty for failing to reach a verdict.";
      } else {
        this.rulingFeedback.textContent = `The Public Review Board overturned the verdict. Based on the admissible evidence (${result.finalProof}% proof vs. ${c.thresholdPercent}% required), the legally sound verdict was ${c.correctVerdict.replace("_", " ").toUpperCase()}.`;
      }
      this.rulingCivics.innerHTML = `<strong>Civic Principle:</strong> ${c.civicsLesson}`;
      const isLast = this.scene.getSnapshot().reputation <= 0 || this.scene.getSnapshot().caseIndex + 1 >= this.scene.getSnapshot().totalCases;
      this.btnNextCase.textContent = isLast ? "VIEW REVIEW BOARD REPORT" : "NEXT CASE ON DOCKET";
      this.rulingModal.classList.remove("hidden");
    }
    openSummaryModal(results, reputation) {
      const perfectCount = results.filter((r) => r.correct).length;
      const totalHearsayCaught = results.reduce((s, r) => s + r.hearsayCaught, 0);
      const totalHearsay = results.reduce((s, r) => s + r.hearsayTotal, 0);
      this.onSaveRecord(reputation, perfectCount);
      let rank = "DISTINGUISHED FOREPERSON";
      let good = true;
      if (reputation < 40) {
        rank = "DISMISSED BY REVIEW BOARD";
        good = false;
      } else if (reputation < 75) {
        rank = "UNDER JUDICIAL REVIEW";
        good = false;
      } else if (reputation < 90) {
        rank = "HONORABLE CITIZEN JUROR";
      }
      this.summaryStamp.textContent = rank;
      this.summaryStamp.className = `ruling-stamp ${good ? "good" : "bad"}`;
      this.summarySub.textContent = `Final Foreperson Standing: ${reputation}/100 \u2022 Cases Upheld: ${perfectCount}/${results.length}`;
      this.summaryLedger.innerHTML = "";
      for (const r of results) {
        const row = document.createElement("div");
        row.className = "ledger-row";
        row.innerHTML = `
        <span><strong>${r.caseTitle}</strong> (${r.courtType.toUpperCase()}) \u2014 ${r.chosenVerdict.replace("_", " ").toUpperCase()}</span>
        <span class="ledger-badge ${r.correct ? "ok" : "err"}">${r.correct ? "UPHELD" : r.mistrial ? "MISTRIAL" : "OVERTURNED"}</span>
      `;
        this.summaryLedger.appendChild(row);
      }
      this.summaryStats.innerHTML = `<strong>Hearsay &amp; Exclusionary Accuracy:</strong> ${totalHearsayCaught}/${totalHearsay} inadmissible exhibits properly filtered.<br/><strong>Key Takeaway:</strong> Criminal trials demand Beyond a Reasonable Doubt (\u226590% &amp; unanimous), while Civil disputes require a Preponderance of the Evidence (&gt;50% &amp; majority).`;
      this.summaryModal.classList.remove("hidden");
    }
    showHint(text, isWarning, durationMs) {
      this.hintBanner.textContent = text;
      this.hintBanner.classList.toggle("warning", isWarning);
      this.hintBanner.classList.remove("hidden");
      if (this.hintTimer !== null) {
        window.clearTimeout(this.hintTimer);
      }
      this.hintTimer = window.setTimeout(() => {
        this.hintBanner.classList.add("hidden");
        this.hintTimer = null;
      }, durationMs);
    }
    syncMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "SFX OFF" : "SFX ON";
    }
  };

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
    bgm: "assets/audio/bgm_deliberation.mp3",
    paper: "assets/audio/sfx_paper.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    gavel: "assets/audio/sfx_gavel.wav",
    scale_up: "assets/audio/sfx_scale_up.wav",
    scale_down: "assets/audio/sfx_scale_down.wav",
    reject: "assets/audio/sfx_reject.wav",
    warning: "assets/audio/sfx_warning.wav",
    click: "assets/audio/sfx_click.wav",
    juror_flip: "assets/audio/sfx_juror_flip.wav"
  };
  var CourtAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "scales_of_deliberation_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.audio.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loaded) {
        this.preload().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/main.ts
  var DEFAULT_RECORD = {
    bestReputation: 0,
    sessionsCompleted: 0,
    perfectCases: 0
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const bus = new eventemitter3_default();
    const audio = new CourtAudio();
    void audio.preload();
    const scene = new DeliberationScene();
    const savedRaw = await loadState("foreperson_record", DEFAULT_RECORD);
    const record = {
      bestReputation: Number.isFinite(savedRaw?.bestReputation) ? Number(savedRaw.bestReputation) : 0,
      sessionsCompleted: Number.isFinite(savedRaw?.sessionsCompleted) ? Number(savedRaw.sessionsCompleted) : 0,
      perfectCases: Number.isFinite(savedRaw?.perfectCases) ? Number(savedRaw.perfectCases) : 0
    };
    const ui = new CourtroomUI(bus, scene, audio, (rep, perfectCount) => {
      record.sessionsCompleted += 1;
      record.bestReputation = Math.max(record.bestReputation, rep);
      record.perfectCases = Math.max(record.perfectCases, perfectCount);
      void saveState("foreperson_record", record);
      ui.showRecord(record);
    });
    ui.showRecord(record);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#1b1009",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: []
    });
    game.scene.add("DeliberationScene", scene, true, { bus, audio });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUdSMkQwSi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3NjZW5lcy9EZWxpYmVyYXRpb25TY2VuZS50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvdWkvQ291cnRyb29tVUkudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRGVsaWJlcmF0aW9uU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9EZWxpYmVyYXRpb25TY2VuZSc7XG5pbXBvcnQgeyBDb3VydHJvb21VSSB9IGZyb20gJy4vdWkvQ291cnRyb29tVUknO1xuaW1wb3J0IHsgQ291cnRBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgUGVyc2lzdGVudFJlY29yZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1JFQ09SRDogUGVyc2lzdGVudFJlY29yZCA9IHtcbiAgYmVzdFJlcHV0YXRpb246IDAsXG4gIHNlc3Npb25zQ29tcGxldGVkOiAwLFxuICBwZXJmZWN0Q2FzZXM6IDAsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHMuXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBDb3VydEF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IERlbGliZXJhdGlvblNjZW5lKCk7XG5cbiAgY29uc3Qgc2F2ZWRSYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxQZXJzaXN0ZW50UmVjb3JkPj4oJ2ZvcmVwZXJzb25fcmVjb3JkJywgREVGQVVMVF9SRUNPUkQpO1xuICBjb25zdCByZWNvcmQ6IFBlcnNpc3RlbnRSZWNvcmQgPSB7XG4gICAgYmVzdFJlcHV0YXRpb246IE51bWJlci5pc0Zpbml0ZShzYXZlZFJhdz8uYmVzdFJlcHV0YXRpb24pXG4gICAgICA/IE51bWJlcihzYXZlZFJhdy5iZXN0UmVwdXRhdGlvbilcbiAgICAgIDogMCxcbiAgICBzZXNzaW9uc0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKHNhdmVkUmF3Py5zZXNzaW9uc0NvbXBsZXRlZClcbiAgICAgID8gTnVtYmVyKHNhdmVkUmF3LnNlc3Npb25zQ29tcGxldGVkKVxuICAgICAgOiAwLFxuICAgIHBlcmZlY3RDYXNlczogTnVtYmVyLmlzRmluaXRlKHNhdmVkUmF3Py5wZXJmZWN0Q2FzZXMpXG4gICAgICA/IE51bWJlcihzYXZlZFJhdy5wZXJmZWN0Q2FzZXMpXG4gICAgICA6IDAsXG4gIH07XG5cbiAgY29uc3QgdWkgPSBuZXcgQ291cnRyb29tVUkoYnVzLCBzY2VuZSwgYXVkaW8sIChyZXAsIHBlcmZlY3RDb3VudCkgPT4ge1xuICAgIHJlY29yZC5zZXNzaW9uc0NvbXBsZXRlZCArPSAxO1xuICAgIHJlY29yZC5iZXN0UmVwdXRhdGlvbiA9IE1hdGgubWF4KHJlY29yZC5iZXN0UmVwdXRhdGlvbiwgcmVwKTtcbiAgICByZWNvcmQucGVyZmVjdENhc2VzID0gTWF0aC5tYXgocmVjb3JkLnBlcmZlY3RDYXNlcywgcGVyZmVjdENvdW50KTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnZm9yZXBlcnNvbl9yZWNvcmQnLCByZWNvcmQpO1xuICAgIHVpLnNob3dSZWNvcmQocmVjb3JkKTtcbiAgfSk7XG4gIHVpLnNob3dSZWNvcmQocmVjb3JkKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFiMTAwOScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtdLFxuICB9KTtcblxuICBnYW1lLnNjZW5lLmFkZCgnRGVsaWJlcmF0aW9uU2NlbmUnLCBzY2VuZSwgdHJ1ZSwgeyBidXMsIGF1ZGlvIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDQVNFUyB9IGZyb20gJy4uL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgQ291cnRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIEJ1cmRlblN0YW5kYXJkLFxuICBDYXNlRGF0YSxcbiAgQ2FzZVJlc3VsdCxcbiAgRXhoaWJpdERhdGEsXG4gIEV4aGliaXRQbGFjZW1lbnQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBKdXJvckRhdGEsXG4gIFZlcmRpY3RDaG9pY2UsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEZvbGRlclZpc3VhbCB7XG4gIGV4aGliaXQ6IEV4aGliaXREYXRhO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBpZFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB0aXRsZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGFtcEJhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaG9tZVg6IG51bWJlcjtcbiAgaG9tZVk6IG51bWJlcjtcbiAgYmFzZVJvdGF0aW9uOiBudW1iZXI7XG4gIHBsYWNlbWVudDogRXhoaWJpdFBsYWNlbWVudDtcbn1cblxuaW50ZXJmYWNlIEp1cm9yVmlzdWFsIHtcbiAgZGF0YTogSnVyb3JEYXRhO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHBvcnRyYWl0OiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZvdGVQaWxsQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHZvdGVQaWxsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhvbGRvdXRCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGN1cnJlbnRWb3RlOiAnYWZmaXJtJyB8ICdhY3F1aXQnIHwgJ3VuZGVjaWRlZCc7XG59XG5cbmV4cG9ydCBjbGFzcyBEZWxpYmVyYXRpb25TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyBidXMhOiBFdmVudEVtaXR0ZXI7XG4gIHB1YmxpYyBhdWRpbyE6IENvdXJ0QXVkaW87XG5cbiAgLy8gR2FtZSBwcm9ncmVzc2lvbiBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIGNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgcmVwdXRhdGlvbiA9IDEwMDtcbiAgcHJpdmF0ZSByZXN1bHRzOiBDYXNlUmVzdWx0W10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZEV4aGliaXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGxhY2VtZW50czogTWFwPHN0cmluZywgRXhoaWJpdFBsYWNlbWVudD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgaGVhcnNheVdhcm5lZElkczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgcHJvb2ZQZXJjZW50ID0gMjA7XG4gIHByaXZhdGUgdGFyZ2V0U2NhbGVBbmdsZSA9IDA7XG4gIHByaXZhdGUgY3VycmVudFNjYWxlQW5nbGUgPSAwO1xuICBwcml2YXRlIGVsYXBzZWRUaW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ1RhYmxlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxhbXBHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBzY2FsZUNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc2NhbGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2NhbGVEcm9wUmluZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgc2NhbGVMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHNjYWxlQ291bnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSB0cmF5Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0cmF5U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRyYXlEcm9wUmluZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgdHJheUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdHJheUNvdW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZ2F2ZWxDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGdhdmVsU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdhdmVsTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIGZvbGRlcnM6IEZvbGRlclZpc3VhbFtdID0gW107XG4gIHByaXZhdGUganVyb3JzOiBKdXJvclZpc3VhbFtdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRGVsaWJlcmF0aW9uU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGluaXQoZGF0YTogeyBidXM/OiBFdmVudEVtaXR0ZXI7IGF1ZGlvPzogQ291cnRBdWRpbyB9KTogdm9pZCB7XG4gICAgaWYgKGRhdGE/LmJ1cykgdGhpcy5idXMgPSBkYXRhLmJ1cztcbiAgICBpZiAoZGF0YT8uYXVkaW8pIHRoaXMuYXVkaW8gPSBkYXRhLmF1ZGlvO1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5yZXB1dGF0aW9uID0gMTAwO1xuICAgIHRoaXMucmVzdWx0cyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQgPSBudWxsO1xuICAgIHRoaXMucGxhY2VtZW50cy5jbGVhcigpO1xuICAgIHRoaXMuaGVhcnNheVdhcm5lZElkcy5jbGVhcigpO1xuICAgIHRoaXMucHJvb2ZQZXJjZW50ID0gMjA7XG4gICAgdGhpcy5lbGFwc2VkVGltZSA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb2FrX3RhYmxlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9vYWtfdGFibGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmb2xkZXJfbWFuaWxhJywgJ2Fzc2V0cy9zcHJpdGVzL2ZvbGRlcl9tYW5pbGEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc19zY2FsZScsICdhc3NldHMvc3ByaXRlcy9icmFzc19zY2FsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlamVjdF90cmF5JywgJ2Fzc2V0cy9zcHJpdGVzL3JlamVjdF90cmF5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F2ZWwnLCAnYXNzZXRzL3Nwcml0ZXMvZ2F2ZWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdqdXJvcl9wb3J0cmFpdHMnLCAnYXNzZXRzL3Nwcml0ZXMvanVyb3JfcG9ydHJhaXRzXzR4Mi5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmZvbGRlcnMgPSBbXTtcbiAgICB0aGlzLmp1cm9ycyA9IFtdO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBvYWsgZGVsaWJlcmF0aW9uIHRhYmxlXG4gICAgdGhpcy5iZ1RhYmxlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ29ha190YWJsZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdWJ0bGUgd2FybSBvdmVyaGVhZCBiYW5rZXIncyBsYW1wIHNwb3RsaWdodFxuICAgIHRoaXMubGFtcEdsb3cgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCAzMjAsIDB4ZmZkNzhhLCAwLjA4KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyAyLiBDYWxpYnJhdGVkIEJyYXNzIFNjYWxlIGNlbnRlcnBpZWNlXG4gICAgdGhpcy5zY2FsZUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy5zY2FsZURyb3BSaW5nID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoMCwgMCwgOTIsIDB4ZDRhNDRhLCAwLjA4KVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDIuNSwgMHhmMGNjN2MsIDAuNTUpO1xuICAgIHRoaXMuc2NhbGVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAtNiwgJ2JyYXNzX3NjYWxlJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnNjYWxlTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgODIsICdQUk9PRiBTQ0FMRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZjZlZWRjJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzIzMTQwY2NjJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuc2NhbGVDb3VudFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTAyLCAnMCBFeGhpYml0cyBXZWlnaGVkJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZjBjYzdjJyxcbiAgICAgICAgc3Ryb2tlOiAnIzFiMTAwOScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5zY2FsZUNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy5zY2FsZURyb3BSaW5nLFxuICAgICAgdGhpcy5zY2FsZVNwcml0ZSxcbiAgICAgIHRoaXMuc2NhbGVMYWJlbCxcbiAgICAgIHRoaXMuc2NhbGVDb3VudFRleHQsXG4gICAgXSk7XG5cbiAgICAvLyAzLiBJbmFkbWlzc2libGUgUmVqZWN0IFRyYXlcbiAgICB0aGlzLnRyYXlDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMudHJheURyb3BSaW5nID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTQ2LCAxMjYsIDB4OWUyNDIwLCAwLjA4KVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIDB4ZDk1YjUyLCAwLjU1KTtcbiAgICB0aGlzLnRyYXlTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncmVqZWN0X3RyYXknKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMudHJheUxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDU2LCAnSU5BRE1JU1NJQkxFJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyNmZmQ5ZDQnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjN2ExOTE2ZGQnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy50cmF5Q291bnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDc0LCAnMCBFeGNsdWRlZCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y1ZDVjZicsXG4gICAgICAgIHN0cm9rZTogJyMxYjEwMDknLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMudHJheUNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy50cmF5RHJvcFJpbmcsXG4gICAgICB0aGlzLnRyYXlTcHJpdGUsXG4gICAgICB0aGlzLnRyYXlMYWJlbCxcbiAgICAgIHRoaXMudHJheUNvdW50VGV4dCxcbiAgICBdKTtcblxuICAgIC8vIDQuIENvdXJ0cm9vbSBHYXZlbCAoaW50ZXJhY3RpdmUgc2hvcnRjdXQgdG8gb3BlbiBWZXJkaWN0IEZvcm0pXG4gICAgdGhpcy5nYXZlbENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5nYXZlbFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2dhdmVsJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuZ2F2ZWxMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA1NiwgJ1ZFUkRJQ1QgR0FWRUwnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y2ZWVkYycsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMzZTI0MTVkZCcsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNywgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmdhdmVsQ29udGFpbmVyLmFkZChbdGhpcy5nYXZlbFNwcml0ZSwgdGhpcy5nYXZlbExhYmVsXSk7XG5cbiAgICB0aGlzLmdhdmVsU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5idXM/LmVtaXQoJ3JlcXVlc3QtdmVyZGljdC1tb2RhbCcpO1xuICAgIH0pO1xuICAgIHRoaXMuZ2F2ZWxTcHJpdGUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IHRoaXMuZ2F2ZWxDb250YWluZXIsIHNjYWxlOiAxLjA3LCBkdXJhdGlvbjogMTIwIH0pO1xuICAgIH0pO1xuICAgIHRoaXMuZ2F2ZWxTcHJpdGUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiB0aGlzLmdhdmVsQ29udGFpbmVyLCBzY2FsZTogMS4wLCBkdXJhdGlvbjogMTIwIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIGRyYWcgaGFuZGxlcnNcbiAgICB0aGlzLmlucHV0Lm9uKFxuICAgICAgJ2RyYWdzdGFydCcsXG4gICAgICAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBnYW1lT2JqZWN0OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICAgIGNvbnN0IGV4SWQgPSBnYW1lT2JqZWN0LmdldERhdGEoJ2V4aGliaXRJZCcpIGFzIHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCFleElkKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2VsZWN0RXhoaWJpdChleElkKTtcbiAgICAgICAgZ2FtZU9iamVjdC5zZXREZXB0aCg1MCk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IGdhbWVPYmplY3QsIHNjYWxlOiAxLjEyLCBhbmdsZTogMCwgZHVyYXRpb246IDEwMCB9KTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncGFwZXInLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5pbnB1dC5vbihcbiAgICAgICdkcmFnJyxcbiAgICAgIChcbiAgICAgICAgX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLFxuICAgICAgICBnYW1lT2JqZWN0OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyLFxuICAgICAgICBkcmFnWDogbnVtYmVyLFxuICAgICAgICBkcmFnWTogbnVtYmVyXG4gICAgICApID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgZ2FtZU9iamVjdC5zZXRQb3NpdGlvbihkcmFnWCwgZHJhZ1kpO1xuICAgICAgICBjb25zdCBvdmVyU2NhbGUgPSB0aGlzLmlzT3ZlclNjYWxlKGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIGNvbnN0IG92ZXJUcmF5ID0gdGhpcy5pc092ZXJUcmF5KGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIHRoaXMuc2NhbGVEcm9wUmluZy5zZXRGaWxsU3R5bGUoMHhkNGE0NGEsIG92ZXJTY2FsZSA/IDAuMjggOiAwLjA4KTtcbiAgICAgICAgdGhpcy50cmF5RHJvcFJpbmcuc2V0RmlsbFN0eWxlKDB4OWUyNDIwLCBvdmVyVHJheSA/IDAuMzQgOiAwLjA4KTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5pbnB1dC5vbihcbiAgICAgICdkcmFnZW5kJyxcbiAgICAgIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGdhbWVPYmplY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5zY2FsZURyb3BSaW5nLnNldEZpbGxTdHlsZSgweGQ0YTQ0YSwgMC4wOCk7XG4gICAgICAgIHRoaXMudHJheURyb3BSaW5nLnNldEZpbGxTdHlsZSgweDllMjQyMCwgMC4wOCk7XG4gICAgICAgIGNvbnN0IGV4SWQgPSBnYW1lT2JqZWN0LmdldERhdGEoJ2V4aGliaXRJZCcpIGFzIHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCFleElkKSByZXR1cm47XG4gICAgICAgIGNvbnN0IGZvbGRlciA9IHRoaXMuZm9sZGVycy5maW5kKChmKSA9PiBmLmV4aGliaXQuaWQgPT09IGV4SWQpO1xuICAgICAgICBpZiAoIWZvbGRlcikgcmV0dXJuO1xuXG4gICAgICAgIGlmICh0aGlzLmlzT3ZlclRyYXkoZ2FtZU9iamVjdC54LCBnYW1lT2JqZWN0LnkpKSB7XG4gICAgICAgICAgdGhpcy5wbGFjZUV4aGliaXQoZXhJZCwgJ3JlamVjdGVkJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5pc092ZXJTY2FsZShnYW1lT2JqZWN0LngsIGdhbWVPYmplY3QueSkpIHtcbiAgICAgICAgICAvLyBEZWZhdWx0IGRyb3Agb24gc2NhbGUgdXNlcyBleGhpYml0J3MgbmF0dXJhbCBzaWRlIChvciBwcm9zZWN1dGlvbiBpZiBpbmFkbWlzc2libGUgc28gd2FybmluZyB0cmlnZ2VycylcbiAgICAgICAgICBjb25zdCBzaWRlOiBFeGhpYml0UGxhY2VtZW50ID1cbiAgICAgICAgICAgIGZvbGRlci5leGhpYml0LnNpZGUgPT09ICdkZWZlbnNlJyA/ICdkZWZlbnNlJyA6ICdwcm9zZWN1dGlvbic7XG4gICAgICAgICAgdGhpcy5wbGFjZUV4aGliaXQoZXhJZCwgc2lkZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gU25hcCBiYWNrIHNtb290aGx5IHRvIGN1cnJlbnQgc2xvdFxuICAgICAgICAgIHRoaXMuc25hcEZvbGRlclRvU2xvdChmb2xkZXIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgKTtcblxuICAgIC8vIExvYWQgQ2FzZSAxIHZpc3VhbGx5IGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuIHNvIHRoZSBsaXZlIHRhYmxlIGlzIGltbWVkaWF0ZWx5IHJpY2hcbiAgICB0aGlzLmJ1aWxkQ2FzZVZpc3VhbHMoQ0FTRVNbMF0pO1xuICAgIHRoaXMubGF5b3V0QWxsKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgcmVzaXplIGhhbmRsaW5nXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEFsbChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idXM/LmVtaXQoJ3NjZW5lLXJlYWR5Jyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKE1hdGgubWF4KGR0U2Vjb25kcywgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkVGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBsYW1wIGJyZWF0aGluZ1xuICAgIGlmICh0aGlzLmxhbXBHbG93KSB7XG4gICAgICB0aGlzLmxhbXBHbG93LnNldEFscGhhKDAuMDY1ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDEuMykgKiAwLjAyKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggc3ByaW5nIHRpbHQgb24gdGhlIGJyYXNzIHNjYWxlIGJhc2VkIG9uIHByb29mIHBlcmNlbnRhZ2VcbiAgICBjb25zdCBuZXV0cmFsT2Zmc2V0ID0gKHRoaXMucHJvb2ZQZXJjZW50IC0gNTApIC8gNTA7IC8vIC0xIHRvICsxXG4gICAgY29uc3QgYW1iaWVudFN3YXkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogMS42KSAqIDAuMDE1O1xuICAgIHRoaXMudGFyZ2V0U2NhbGVBbmdsZSA9IFBoYXNlci5NYXRoLkNsYW1wKG5ldXRyYWxPZmZzZXQgKiAwLjE2LCAtMC4xOCwgMC4xOCkgKyBhbWJpZW50U3dheTtcbiAgICB0aGlzLmN1cnJlbnRTY2FsZUFuZ2xlICs9ICh0aGlzLnRhcmdldFNjYWxlQW5nbGUgLSB0aGlzLmN1cnJlbnRTY2FsZUFuZ2xlKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG4gICAgaWYgKHRoaXMuc2NhbGVTcHJpdGUpIHtcbiAgICAgIHRoaXMuc2NhbGVTcHJpdGUuc2V0Um90YXRpb24odGhpcy5jdXJyZW50U2NhbGVBbmdsZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3U2Vzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5yZXB1dGF0aW9uID0gMTAwO1xuICAgIHRoaXMucmVzdWx0cyA9IFtdO1xuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdnYXZlbCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcHVibGljIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5zZWxlY3RlZEV4aGliaXRJZCA9IG51bGw7XG4gICAgdGhpcy5wbGFjZW1lbnRzLmNsZWFyKCk7XG4gICAgdGhpcy5oZWFyc2F5V2FybmVkSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5wcm9vZlBlcmNlbnQgPSBjLmJhc2VsaW5lUHJvb2Y7XG5cbiAgICB0aGlzLmJ1aWxkQ2FzZVZpc3VhbHMoYyk7XG4gICAgdGhpcy5sYXlvdXRBbGwodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMucmVjb21wdXRlUHJvb2ZBbmRKdXJvcnMoZmFsc2UpO1xuXG4gICAgLy8gQXV0by1zZWxlY3QgZmlyc3QgZXhoaWJpdCBmb3Igc21vb3RoIG9uYm9hcmRpbmdcbiAgICBpZiAoYy5leGhpYml0cy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNlbGVjdEV4aGliaXQoYy5leGhpYml0c1swXS5pZCwgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5idXM/LmVtaXQoJ2Nhc2UtbG9hZGVkJywge1xuICAgICAgY2FzZURhdGE6IGMsXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgdG90YWxDYXNlczogQ0FTRVMubGVuZ3RoLFxuICAgICAgcmVwdXRhdGlvbjogdGhpcy5yZXB1dGF0aW9uLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnJlbnRDYXNlKCk6IENhc2VEYXRhIHtcbiAgICByZXR1cm4gQ0FTRVNbUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jYXNlSW5kZXgsIDAsIENBU0VTLmxlbmd0aCAtIDEpXTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTZWxlY3RlZEV4aGliaXQoKTogRXhoaWJpdERhdGEgfCBudWxsIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRFeGhpYml0SWQpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB0aGlzLmdldEN1cnJlbnRDYXNlKCkuZXhoaWJpdHMuZmluZCgoZSkgPT4gZS5pZCA9PT0gdGhpcy5zZWxlY3RlZEV4aGliaXRJZCkgPz8gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQbGFjZW1lbnQoZXhoaWJpdElkOiBzdHJpbmcpOiBFeGhpYml0UGxhY2VtZW50IHtcbiAgICByZXR1cm4gdGhpcy5wbGFjZW1lbnRzLmdldChleGhpYml0SWQpID8/ICd0YWJsZSc7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0RXhoaWJpdChleGhpYml0SWQ6IHN0cmluZywgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkRXhoaWJpdElkID0gZXhoaWJpdElkO1xuICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmZvbGRlcnMpIHtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gZi5leGhpYml0LmlkID09PSBleGhpYml0SWQ7XG4gICAgICBmLnNwcml0ZS5zZXRUaW50KHNlbGVjdGVkID8gMHhmZmYzYzQgOiAweGZmZmZmZik7XG4gICAgICBmLmNvbnRhaW5lci5zZXREZXB0aChzZWxlY3RlZCA/IDI4IDogZi5wbGFjZW1lbnQgPT09ICd0YWJsZScgPyAxOCA6IDE0KTtcbiAgICB9XG4gICAgaWYgKCFzaWxlbnQpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BhcGVyJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgfVxuICAgIGNvbnN0IGV4ID0gdGhpcy5nZXRTZWxlY3RlZEV4aGliaXQoKTtcbiAgICB0aGlzLmJ1cz8uZW1pdCgnZXhoaWJpdC1zZWxlY3RlZCcsIHtcbiAgICAgIGV4aGliaXQ6IGV4LFxuICAgICAgcGxhY2VtZW50OiBleCA/IHRoaXMuZ2V0UGxhY2VtZW50KGV4LmlkKSA6ICd0YWJsZScsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxhY2VFeGhpYml0KGV4aGliaXRJZDogc3RyaW5nLCBwbGFjZW1lbnQ6IEV4aGliaXRQbGFjZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGV4ID0gYy5leGhpYml0cy5maW5kKChlKSA9PiBlLmlkID09PSBleGhpYml0SWQpO1xuICAgIGNvbnN0IGZvbGRlciA9IHRoaXMuZm9sZGVycy5maW5kKChmKSA9PiBmLmV4aGliaXQuaWQgPT09IGV4aGliaXRJZCk7XG4gICAgaWYgKCFleCB8fCAhZm9sZGVyKSByZXR1cm47XG5cbiAgICB0aGlzLnBsYWNlbWVudHMuc2V0KGV4aGliaXRJZCwgcGxhY2VtZW50KTtcbiAgICBmb2xkZXIucGxhY2VtZW50ID0gcGxhY2VtZW50O1xuXG4gICAgLy8gQ2hlY2sgaW5hZG1pc3NpYmxlIGhlYXJzYXkgZXJyb3IgaWYgcGxhY2VkIG9uIHNjYWxlXG4gICAgaWYgKGV4LmluYWRtaXNzaWJsZSAmJiAocGxhY2VtZW50ID09PSAncHJvc2VjdXRpb24nIHx8IHBsYWNlbWVudCA9PT0gJ2RlZmVuc2UnKSkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnd2FybmluZycpO1xuICAgICAgaWYgKCF0aGlzLmhlYXJzYXlXYXJuZWRJZHMuaGFzKGV4LmlkKSkge1xuICAgICAgICB0aGlzLmhlYXJzYXlXYXJuZWRJZHMuYWRkKGV4LmlkKTtcbiAgICAgICAgdGhpcy5yZXB1dGF0aW9uID0gTWF0aC5tYXgoMCwgdGhpcy5yZXB1dGF0aW9uIC0gOCk7XG4gICAgICB9XG4gICAgICB0aGlzLmJ1cz8uZW1pdCgnanVkaWNpYWwtbm90aWNlJywge1xuICAgICAgICB0ZXh0OiBgSnVkaWNpYWwgV2FybmluZyAoLTggUmVwKTogXCIke2V4LnRpdGxlfVwiIGlzICR7ZXgucnVsaW5nTm90ZX0gU3RhbXAgaXQgSU5BRE1JU1NJQkxFIGluc3RlYWQhYCxcbiAgICAgICAgaXNXYXJuaW5nOiB0cnVlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0KTtcbiAgICB9IGVsc2UgaWYgKHBsYWNlbWVudCA9PT0gJ3JlamVjdGVkJykge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncmVqZWN0Jyk7XG4gICAgICB0aGlzLnNwYXduU3RhbXBCdXJzdCh0aGlzLnRyYXlDb250YWluZXIueCwgdGhpcy50cmF5Q29udGFpbmVyLnksIDB4YzkzMzJiKTtcbiAgICAgIGlmIChleC5pbmFkbWlzc2libGUpIHtcbiAgICAgICAgdGhpcy5idXM/LmVtaXQoJ2p1ZGljaWFsLW5vdGljZScsIHtcbiAgICAgICAgICB0ZXh0OiBgUHJvcGVybHkgRXhjbHVkZWQ6IFwiJHtleC50aXRsZX1cIiBzdGFtcGVkIElOQURNSVNTSUJMRSBhbmQgcmVtb3ZlZCBmcm9tIGRlbGliZXJhdGlvbi5gLFxuICAgICAgICAgIGlzV2FybmluZzogZmFsc2UsXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5idXM/LmVtaXQoJ2p1ZGljaWFsLW5vdGljZScsIHtcbiAgICAgICAgICB0ZXh0OiBgTm90ZTogXCIke2V4LnRpdGxlfVwiIGlzIGFjdHVhbGx5IGFkbWlzc2libGUgZXZpZGVuY2UuIFlvdSBjYW4gcmV0dXJuIGl0IHRvIHRoZSB0YWJsZSBpZiBuZWVkZWQuYCxcbiAgICAgICAgICBpc1dhcm5pbmc6IHRydWUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocGxhY2VtZW50ID09PSAncHJvc2VjdXRpb24nKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdzY2FsZV91cCcpO1xuICAgICAgdGhpcy5zcGF3blN0YW1wQnVyc3QodGhpcy5zY2FsZUNvbnRhaW5lci54LCB0aGlzLnNjYWxlQ29udGFpbmVyLnksIDB4ZDRhNDRhKTtcbiAgICAgIHRoaXMuYnVzPy5lbWl0KCdqdWRpY2lhbC1ub3RpY2UnLCB7XG4gICAgICAgIHRleHQ6IGBXZWlnaGVkIGZvciAke2MuY291cnRUeXBlID09PSAnY3JpbWluYWwnID8gJ1Byb3NlY3V0aW9uJyA6ICdQbGFpbnRpZmYnfTogXCIke2V4LnRpdGxlfVwiLmAsXG4gICAgICAgIGlzV2FybmluZzogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHBsYWNlbWVudCA9PT0gJ2RlZmVuc2UnKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdzY2FsZV9kb3duJyk7XG4gICAgICB0aGlzLnNwYXduU3RhbXBCdXJzdCh0aGlzLnNjYWxlQ29udGFpbmVyLngsIHRoaXMuc2NhbGVDb250YWluZXIueSwgMHg0ZjdlYTgpO1xuICAgICAgdGhpcy5idXM/LmVtaXQoJ2p1ZGljaWFsLW5vdGljZScsIHtcbiAgICAgICAgdGV4dDogYFdlaWdoZWQgZm9yIERlZmVuc2U6IFwiJHtleC50aXRsZX1cIi5gLFxuICAgICAgICBpc1dhcm5pbmc6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BhcGVyJyk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVGb2xkZXJCYWRnZShmb2xkZXIpO1xuICAgIHRoaXMuc25hcEZvbGRlclRvU2xvdChmb2xkZXIpO1xuICAgIHRoaXMucmVjb21wdXRlUHJvb2ZBbmRKdXJvcnModHJ1ZSk7XG4gICAgdGhpcy5zZWxlY3RFeGhpYml0KGV4aGliaXRJZCwgdHJ1ZSk7XG4gICAgdGhpcy5lbWl0RnVsbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0VmVyZGljdChjaG9zZW5WZXJkaWN0OiBWZXJkaWN0Q2hvaWNlLCBjaG9zZW5TdGFuZGFyZDogQnVyZGVuU3RhbmRhcmQpOiBDYXNlUmVzdWx0IHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuXG4gICAgLy8gQW5pbWF0ZSBnYXZlbCBzdHJpa2UhXG4gICAgdGhpcy5wbGF5R2F2ZWxTdHJpa2UoKTtcblxuICAgIGNvbnN0IGhlYXJzYXlFeGhpYml0cyA9IGMuZXhoaWJpdHMuZmlsdGVyKChlKSA9PiBlLmluYWRtaXNzaWJsZSk7XG4gICAgY29uc3QgaGVhcnNheUNhdWdodCA9IGhlYXJzYXlFeGhpYml0cy5maWx0ZXIoXG4gICAgICAoZSkgPT4gdGhpcy5wbGFjZW1lbnRzLmdldChlLmlkKSA9PT0gJ3JlamVjdGVkJ1xuICAgICkubGVuZ3RoO1xuICAgIGNvbnN0IGhlYXJzYXlPblNjYWxlID0gaGVhcnNheUV4aGliaXRzLmZpbHRlcigoZSkgPT4ge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGxhY2VtZW50cy5nZXQoZS5pZCk7XG4gICAgICByZXR1cm4gcCA9PT0gJ3Byb3NlY3V0aW9uJyB8fCBwID09PSAnZGVmZW5zZSc7XG4gICAgfSkubGVuZ3RoO1xuXG4gICAgY29uc3Qgd3JvbmdTdGFuZGFyZCA9IGNob3NlblN0YW5kYXJkICE9PSBjLnJlcXVpcmVkU3RhbmRhcmQ7XG4gICAgY29uc3QgaXNIdW5nID0gY2hvc2VuVmVyZGljdCA9PT0gJ2h1bmdfanVyeSc7XG4gICAgY29uc3QgaXNDb3JyZWN0VmVyZGljdCA9IGNob3NlblZlcmRpY3QgPT09IGMuY29ycmVjdFZlcmRpY3QgJiYgIXdyb25nU3RhbmRhcmQ7XG5cbiAgICBjb25zdCBhZmZpcm1pbmcgPSB0aGlzLmdldEFmZmlybWluZ0p1cm9yQ291bnQoKTtcbiAgICBjb25zdCBjcmltaW5hbFVuYW5pbWl0eUVycm9yID1cbiAgICAgIGMuY291cnRUeXBlID09PSAnY3JpbWluYWwnICYmIGNob3NlblZlcmRpY3QgPT09ICdndWlsdHknICYmIGFmZmlybWluZyA8IDY7XG4gICAgY29uc3QgY3JpbWluYWxUaHJlc2hvbGRFcnJvciA9XG4gICAgICBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJyAmJiBjaG9zZW5WZXJkaWN0ID09PSAnZ3VpbHR5JyAmJiB0aGlzLnByb29mUGVyY2VudCA8IGMudGhyZXNob2xkUGVyY2VudDtcblxuICAgIGNvbnN0IG1pc3RyaWFsID1cbiAgICAgIHdyb25nU3RhbmRhcmQgfHwgaXNIdW5nIHx8IGNyaW1pbmFsVW5hbmltaXR5RXJyb3IgfHwgY3JpbWluYWxUaHJlc2hvbGRFcnJvciB8fCBoZWFyc2F5T25TY2FsZSA+IDA7XG5cbiAgICBsZXQgcmVwRGVsdGEgPSAwO1xuICAgIGlmIChpc0NvcnJlY3RWZXJkaWN0ICYmICFtaXN0cmlhbCkge1xuICAgICAgcmVwRGVsdGEgPSAxMCArIChoZWFyc2F5Q2F1Z2h0ID09PSBoZWFyc2F5RXhoaWJpdHMubGVuZ3RoID8gNSA6IDApO1xuICAgIH0gZWxzZSBpZiAod3JvbmdTdGFuZGFyZCkge1xuICAgICAgcmVwRGVsdGEgPSAtMjU7XG4gICAgfSBlbHNlIGlmIChpc0h1bmcpIHtcbiAgICAgIHJlcERlbHRhID0gLTE4O1xuICAgIH0gZWxzZSB7XG4gICAgICByZXBEZWx0YSA9IC0yMDtcbiAgICB9XG5cbiAgICB0aGlzLnJlcHV0YXRpb24gPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnJlcHV0YXRpb24gKyByZXBEZWx0YSwgMCwgMTAwKTtcblxuICAgIGNvbnN0IHJlc3VsdDogQ2FzZVJlc3VsdCA9IHtcbiAgICAgIGNhc2VJZDogYy5pZCxcbiAgICAgIGNhc2VUaXRsZTogYy50aXRsZSxcbiAgICAgIGNvdXJ0VHlwZTogYy5jb3VydFR5cGUsXG4gICAgICBjaG9zZW5WZXJkaWN0LFxuICAgICAgY2hvc2VuU3RhbmRhcmQsXG4gICAgICBjb3JyZWN0OiBpc0NvcnJlY3RWZXJkaWN0ICYmICFtaXN0cmlhbCxcbiAgICAgIG1pc3RyaWFsLFxuICAgICAgcmVwdXRhdGlvbkRlbHRhOiByZXBEZWx0YSxcbiAgICAgIGhlYXJzYXlDYXVnaHQsXG4gICAgICBoZWFyc2F5VG90YWw6IGhlYXJzYXlFeGhpYml0cy5sZW5ndGgsXG4gICAgICBmaW5hbFByb29mOiBNYXRoLnJvdW5kKHRoaXMucHJvb2ZQZXJjZW50KSxcbiAgICB9O1xuXG4gICAgdGhpcy5yZXN1bHRzLnB1c2gocmVzdWx0KTtcbiAgICB0aGlzLmVtaXRGdWxsU3RhdGUoKTtcbiAgICByZXR1cm4gcmVzdWx0O1xuICB9XG5cbiAgcHVibGljIGFkdmFuY2VBZnRlclJ1bGluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yZXB1dGF0aW9uIDw9IDAgfHwgdGhpcy5jYXNlSW5kZXggKyAxID49IENBU0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5idXM/LmVtaXQoJ3Nlc3Npb24tY29tcGxldGUnLCB7XG4gICAgICAgIHJlc3VsdHM6IHRoaXMucmVzdWx0cyxcbiAgICAgICAgcmVwdXRhdGlvbjogdGhpcy5yZXB1dGF0aW9uLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVtaXRGdWxsU3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5sb2FkQ2FzZSh0aGlzLmNhc2VJbmRleCArIDEpO1xuICB9XG5cbiAgcHVibGljIGdldEFmZmlybWluZ0p1cm9yQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5qdXJvcnMuZmlsdGVyKChqKSA9PiBqLmN1cnJlbnRWb3RlID09PSAnYWZmaXJtJykubGVuZ3RoO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMucmVwdXRhdGlvbixcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy5yZXB1dGF0aW9uIC8gMjUpKSxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBjb3VydFR5cGU6IGMuY291cnRUeXBlLFxuICAgICAgcHJvb2ZQZXJjZW50OiBNYXRoLnJvdW5kKHRoaXMucHJvb2ZQZXJjZW50KSxcbiAgICAgIHRocmVzaG9sZFBlcmNlbnQ6IGMudGhyZXNob2xkUGVyY2VudCxcbiAgICAgIGp1cm9yc0FmZmlybWluZzogdGhpcy5nZXRBZmZpcm1pbmdKdXJvckNvdW50KCksXG4gICAgICByZXB1dGF0aW9uOiB0aGlzLnJlcHV0YXRpb24sXG4gICAgICBzZWxlY3RlZEV4aGliaXRJZDogdGhpcy5zZWxlY3RlZEV4aGliaXRJZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByZXB1dGF0aW9uOiB0aGlzLnJlcHV0YXRpb24sXG4gICAgICAgIGNhc2VzQ2xlYXJlZDogdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci5jb3JyZWN0KS5sZW5ndGgsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIElOVEVSTkFMIEhFTFBFUlMgLS0tLS0tLS0tLVxuXG4gIHByaXZhdGUgYnVpbGRDYXNlVmlzdWFscyhjOiBDYXNlRGF0YSk6IHZvaWQge1xuICAgIC8vIENsZWFyIHByZXZpb3VzIGZvbGRlcnMgJiBqdXJvcnNcbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5mb2xkZXJzKSBmLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBqIG9mIHRoaXMuanVyb3JzKSBqLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgdGhpcy5mb2xkZXJzID0gW107XG4gICAgdGhpcy5qdXJvcnMgPSBbXTtcblxuICAgIC8vIEJ1aWxkIDYganVyb3IgcG9ydHJhaXRzXG4gICAgZm9yIChjb25zdCBqZCBvZiBjLmp1cm9ycykge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE1KTtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMzQsIDB4MmIxZDE0LCAwLjg1KS5zZXRTdHJva2VTdHlsZSgzLjUsIDB4ZDRhNDRhLCAwLjkpO1xuICAgICAgLy8gRWFjaCBwb3J0cmFpdCBtZWRhbGxpb24gaXMgYm90dG9tLWNlbnRlciBhbmNob3JlZCBpbnNpZGUgaXRzIDUxMng1MTIgY2VsbFxuICAgICAgY29uc3QgcG9ydHJhaXQgPSB0aGlzLmFkZFxuICAgICAgICAuc3ByaXRlKDAsIC0yOCwgJ2p1cm9yX3BvcnRyYWl0cycsIGpkLnBvcnRyYWl0RnJhbWUpXG4gICAgICAgIC5zZXREaXNwbGF5U2l6ZSgxNDIsIDE0MilcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHtcbiAgICAgICAgICBoaXRBcmVhOiBuZXcgUGhhc2VyLkdlb20uQ2lyY2xlKDI1NiwgMzU1LCAxMzApLFxuICAgICAgICAgIGhpdEFyZWFDYWxsYmFjazogUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zLFxuICAgICAgICAgIHVzZUhhbmRDdXJzb3I6IHRydWUsXG4gICAgICAgIH0pO1xuXG4gICAgICBjb25zdCBuYW1lVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDQyLCBqZC5uYW1lLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmNmVlZGMnLFxuICAgICAgICAgIHN0cm9rZTogJyMxYjEwMDknLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCB2b3RlUGlsbEJnID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgwLCA1OCwgNzIsIDE2LCAweDNiMmExZSwgMC45NSlcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEsIDB4ZDRhNDRhLCAwLjY1KTtcbiAgICAgIGNvbnN0IHZvdGVQaWxsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDU4LCAnVU5ERUNJREVEJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICc5cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y2ZWVkYycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgaG9sZG91dEJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMjYsIC0yNCwgJyEnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2I4MzIyNycsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAxIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0VmlzaWJsZShCb29sZWFuKGpkLmtleUV4aGliaXRJZCkpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtyaW5nLCBwb3J0cmFpdCwgbmFtZVRleHQsIHZvdGVQaWxsQmcsIHZvdGVQaWxsVGV4dCwgaG9sZG91dEJhZGdlXSk7XG5cbiAgICAgIGNvbnN0IGp2OiBKdXJvclZpc3VhbCA9IHtcbiAgICAgICAgZGF0YTogamQsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgcG9ydHJhaXQsXG4gICAgICAgIHJpbmcsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICB2b3RlUGlsbEJnLFxuICAgICAgICB2b3RlUGlsbFRleHQsXG4gICAgICAgIGhvbGRvdXRCYWRnZSxcbiAgICAgICAgY3VycmVudFZvdGU6IGpkLmluaXRpYWxMZWFuLFxuICAgICAgfTtcblxuICAgICAgcG9ydHJhaXQub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICBjb25zdCBxdW90ZSA9XG4gICAgICAgICAganYuY3VycmVudFZvdGUgPT09ICdhZmZpcm0nXG4gICAgICAgICAgICA/IGpkLmNvbnZpbmNlZFF1b3RlXG4gICAgICAgICAgICA6IGpkLmtleUV4aGliaXRJZCAmJiAhdGhpcy5pc1dlaWdoZWQoamQua2V5RXhoaWJpdElkKVxuICAgICAgICAgICAgICA/IGpkLmNvbmNlcm5RdW90ZVxuICAgICAgICAgICAgICA6IGpkLnNrZXB0aWNhbFF1b3RlO1xuICAgICAgICB0aGlzLmJ1cz8uZW1pdCgnanVyb3ItY2xpY2tlZCcsIHtcbiAgICAgICAgICBqdXJvcjogamQsXG4gICAgICAgICAgdm90ZToganYuY3VycmVudFZvdGUsXG4gICAgICAgICAgcXVvdGUsXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgICBzY2FsZTogeyBmcm9tOiBjb250YWluZXIuc2NhbGUsIHRvOiBjb250YWluZXIuc2NhbGUgKiAxLjA5IH0sXG4gICAgICAgICAgZHVyYXRpb246IDExMCxcbiAgICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmp1cm9ycy5wdXNoKGp2KTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBldmlkZW5jZSBmb2xkZXJzIChmb2xkZXJfbWFuaWxhLnBuZyBpcyA1MTJ4MjU2IHdpdGggb3BhcXVlIGJvZHkgfjI3MXgyNDUpXG4gICAgYy5leGhpYml0cy5mb3JFYWNoKChleCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTgpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2ZvbGRlcl9tYW5pbGEnKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgc3ByaXRlLnNldERpc3BsYXlTaXplKDE4OCwgOTQpO1xuXG4gICAgICBjb25zdCBpZFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgtNDIsIC0zMCwgZXgubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgY29sb3I6ICcjNTMyNTE4JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjb25zdCB0aXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA0LCBleC50aXRsZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTEuNXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyMyMjE5MTInLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogODggfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBzdGFtcEJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzIsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzlweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMWY0ZDM1JyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDEgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgICAgY29udGFpbmVyLmFkZChbc3ByaXRlLCBpZFRleHQsIHRpdGxlVGV4dCwgc3RhbXBCYWRnZV0pO1xuICAgICAgY29udGFpbmVyLnNldFNpemUoMTAyLCA5Mik7XG4gICAgICBjb250YWluZXIuc2V0RGF0YSgnZXhoaWJpdElkJywgZXguaWQpO1xuICAgICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSwgZHJhZ2dhYmxlOiB0cnVlIH0pO1xuICAgICAgdGhpcy5pbnB1dC5zZXREcmFnZ2FibGUoY29udGFpbmVyKTtcblxuICAgICAgY29uc3QgYmFzZVJvdCA9ICgoaWR4ICUgMykgLSAxKSAqIDIuMjtcbiAgICAgIGNvbnRhaW5lci5zZXRBbmdsZShiYXNlUm90KTtcblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5zZWxlY3RFeGhpYml0KGV4LmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmZvbGRlcnMucHVzaCh7XG4gICAgICAgIGV4aGliaXQ6IGV4LFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgaWRUZXh0LFxuICAgICAgICB0aXRsZVRleHQsXG4gICAgICAgIHN0YW1wQmFkZ2UsXG4gICAgICAgIGhvbWVYOiAwLFxuICAgICAgICBob21lWTogMCxcbiAgICAgICAgYmFzZVJvdGF0aW9uOiBiYXNlUm90LFxuICAgICAgICBwbGFjZW1lbnQ6ICd0YWJsZScsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QWxsKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgVyA9IE1hdGgubWF4KHdpZHRoLCAzMjApO1xuICAgIGNvbnN0IEggPSBNYXRoLm1heChoZWlnaHQsIDMwMCk7XG4gICAgY29uc3QgY29tcGFjdCA9IEggPCA1MjAgfHwgVyA8IDg2MDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgcHJvcG9ydGlvbmFsbHlcbiAgICBpZiAodGhpcy5iZ1RhYmxlKSB7XG4gICAgICB0aGlzLmJnVGFibGUuc2V0UG9zaXRpb24oVyAvIDIsIEggLyAyKTtcbiAgICAgIGNvbnN0IHNjYWxlWCA9IFcgLyB0aGlzLmJnVGFibGUud2lkdGg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBIIC8gdGhpcy5iZ1RhYmxlLmhlaWdodDtcbiAgICAgIHRoaXMuYmdUYWJsZS5zZXRTY2FsZShNYXRoLm1heChzY2FsZVgsIHNjYWxlWSkpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmxhbXBHbG93KSB7XG4gICAgICB0aGlzLmxhbXBHbG93LnNldFBvc2l0aW9uKFcgKiAwLjUsIEggKiAwLjQ0KTtcbiAgICAgIHRoaXMubGFtcEdsb3cuc2V0UmFkaXVzKE1hdGgubWluKFcsIEgpICogMC40OCk7XG4gICAgfVxuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIGJhbmRzIGZvciBUb3AgSFVEICgrIGhpbnQgc3RyaXApIGFuZCBCb3R0b20gRG9zc2llclxuICAgIGNvbnN0IHRvcEJhbmQgPSBjb21wYWN0ID8gMTA2IDogMTUyO1xuICAgIGNvbnN0IGJvdHRvbUJhbmQgPSBjb21wYWN0ID8gMTE0IDogMTU0O1xuICAgIGNvbnN0IHBsYXlUb3AgPSB0b3BCYW5kO1xuICAgIGNvbnN0IHBsYXlIID0gTWF0aC5tYXgoMTMwLCBIIC0gdG9wQmFuZCAtIGJvdHRvbUJhbmQpO1xuXG4gICAgLy8gMS4gSnVyb3IgcG9ydHJhaXRzIGFsb25nIHRvcCBhcmMgb2YgdGhlIG9hayB0YWJsZSwgY2xlYW5seSBiZWxvdyB0aGUgaGludCBiYW5uZXJcbiAgICBjb25zdCBqdXJvclkgPSBwbGF5VG9wICsgTWF0aC5taW4oNDAsIHBsYXlIICogMC4xMik7XG4gICAgY29uc3QganVyb3JTY2FsZSA9IGNvbXBhY3QgPyAwLjY4IDogTWF0aC5taW4oMC45OCwgVyAvIDExNDApO1xuICAgIGNvbnN0IGp1cm9yU3BhbiA9IE1hdGgubWluKFcgKiAwLjg0LCA4NjApO1xuICAgIGNvbnN0IGp1cm9yU3RhcnRYID0gKFcgLSBqdXJvclNwYW4pIC8gMiArIGp1cm9yU3BhbiAvICh0aGlzLmp1cm9ycy5sZW5ndGggKiAyKTtcbiAgICBjb25zdCBqdXJvclN0ZXAgPSBqdXJvclNwYW4gLyBNYXRoLm1heCgxLCB0aGlzLmp1cm9ycy5sZW5ndGgpO1xuXG4gICAgdGhpcy5qdXJvcnMuZm9yRWFjaCgoanYsIGkpID0+IHtcbiAgICAgIGp2LmNvbnRhaW5lci5zZXRQb3NpdGlvbihqdXJvclN0YXJ0WCArIGkgKiBqdXJvclN0ZXAsIGp1cm9yWSk7XG4gICAgICBqdi5jb250YWluZXIuc2V0U2NhbGUoanVyb3JTY2FsZSk7XG4gICAgfSk7XG5cbiAgICAvLyAyLiBDZW50ZXJwaWVjZSByb3cgKEZvbGRlcnMgb24gTGVmdCwgQnJhc3MgU2NhbGUgaW4gQ2VudGVyLCBSZWplY3QgVHJheSAmIEdhdmVsIG9uIFJpZ2h0KVxuICAgIGNvbnN0IG1pZFkgPSBwbGF5VG9wICsgcGxheUggKiAwLjYyO1xuICAgIGNvbnN0IHByb3BTY2FsZSA9IGNvbXBhY3QgPyAwLjY0IDogTWF0aC5taW4oMS4wLCBNYXRoLm1pbihXIC8gMTIwMCwgcGxheUggLyAzOTApKTtcblxuICAgIC8vIEJyYXNzIFNjYWxlIChjZW50ZXIgb2YgZ3JlZW4gYmFpemUgYmxvdHRlcjsgNTEyeDUxMiBwYWRkZWQgc3ByaXRlKVxuICAgIGNvbnN0IHNjYWxlWCA9IFcgKiAwLjU3O1xuICAgIGNvbnN0IHNjYWxlWSA9IG1pZFk7XG4gICAgdGhpcy5zY2FsZUNvbnRhaW5lci5zZXRQb3NpdGlvbihzY2FsZVgsIHNjYWxlWSk7XG4gICAgdGhpcy5zY2FsZUNvbnRhaW5lci5zZXRTY2FsZShwcm9wU2NhbGUpO1xuICAgIHRoaXMuc2NhbGVTcHJpdGUuc2V0RGlzcGxheVNpemUoMjM1LCAyMzUpO1xuXG4gICAgLy8gUmVqZWN0IFRyYXkgKHVwcGVyLXJpZ2h0OyA1MTJ4MjU2IHNwcml0ZSB3aXRoIH4yODB4MjQwIG9wYXF1ZSBpbnRlcmlvcilcbiAgICBjb25zdCB0cmF5WCA9IFcgKiAwLjgyO1xuICAgIGNvbnN0IHRyYXlZID0gcGxheVRvcCArIHBsYXlIICogMC40NjtcbiAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0UG9zaXRpb24odHJheVgsIHRyYXlZKTtcbiAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0U2NhbGUocHJvcFNjYWxlICogMC45Mik7XG4gICAgdGhpcy50cmF5U3ByaXRlLnNldERpc3BsYXlTaXplKDIxNiwgMTA4KTtcblxuICAgIC8vIEdhdmVsIChsb3dlci1yaWdodDsgNTEyeDUxMiBzcHJpdGUgd2l0aCB+MjQ1eDI0NSBvcGFxdWUgYm9keSlcbiAgICBjb25zdCBnYXZlbFggPSBXICogMC44MjtcbiAgICBjb25zdCBnYXZlbFkgPSBwbGF5VG9wICsgcGxheUggKiAwLjgwO1xuICAgIHRoaXMuZ2F2ZWxDb250YWluZXIuc2V0UG9zaXRpb24oZ2F2ZWxYLCBnYXZlbFkpO1xuICAgIHRoaXMuZ2F2ZWxDb250YWluZXIuc2V0U2NhbGUocHJvcFNjYWxlICogMC44OCk7XG4gICAgdGhpcy5nYXZlbFNwcml0ZS5zZXREaXNwbGF5U2l6ZSgxNTYsIDE1Nik7XG5cbiAgICAvLyAzLiBFdmlkZW5jZSBGb2xkZXJzIGdyaWQgb24gdGhlIExlZnQgc2lkZSBvZiB0aGUgb2FrIHRhYmxlXG4gICAgY29uc3QgY29scyA9IHRoaXMuZm9sZGVycy5sZW5ndGggPiA2ID8gNCA6IDM7XG4gICAgY29uc3Qgcm93cyA9IE1hdGguY2VpbCh0aGlzLmZvbGRlcnMubGVuZ3RoIC8gY29scyk7XG4gICAgY29uc3QgZGVja0xlZnQgPSBXICogMC4wNjtcbiAgICBjb25zdCBkZWNrV2lkdGggPSBXICogMC4zNztcbiAgICBjb25zdCBjZWxsVyA9IGRlY2tXaWR0aCAvIGNvbHM7XG4gICAgY29uc3QgY2VsbEggPSBNYXRoLm1pbigxMDgsIChwbGF5SCAqIDAuNjIpIC8gTWF0aC5tYXgoMSwgcm93cykpO1xuICAgIGNvbnN0IGRlY2tUb3AgPSBwbGF5VG9wICsgcGxheUggKiAwLjQ0O1xuICAgIGNvbnN0IGZvbGRlclNjYWxlID0gY29tcGFjdCA/IDAuNjggOiBNYXRoLm1pbigxLjAsIGNlbGxXIC8gMTEyKTtcblxuICAgIHRoaXMuZm9sZGVycy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNvbCA9IGlkeCAlIGNvbHM7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGlkeCAvIGNvbHMpO1xuICAgICAgZi5ob21lWCA9IGRlY2tMZWZ0ICsgY29sICogY2VsbFcgKyBjZWxsVyAqIDAuNTtcbiAgICAgIGYuaG9tZVkgPSBkZWNrVG9wICsgcm93ICogY2VsbEggKyBjZWxsSCAqIDAuNDI7XG4gICAgICBmLmNvbnRhaW5lci5zZXRTY2FsZShmb2xkZXJTY2FsZSk7XG4gICAgICB0aGlzLnNuYXBGb2xkZXJUb1Nsb3QoZiwgdHJ1ZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNuYXBGb2xkZXJUb1Nsb3QoZm9sZGVyOiBGb2xkZXJWaXN1YWwsIGltbWVkaWF0ZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgbGV0IHR4ID0gZm9sZGVyLmhvbWVYO1xuICAgIGxldCB0eSA9IGZvbGRlci5ob21lWTtcbiAgICBsZXQgcm90ID0gZm9sZGVyLmJhc2VSb3RhdGlvbjtcbiAgICBsZXQgYWxwaGEgPSAxO1xuXG4gICAgaWYgKGZvbGRlci5wbGFjZW1lbnQgPT09ICdwcm9zZWN1dGlvbicpIHtcbiAgICAgIGNvbnN0IGlkeCA9IHRoaXMuZm9sZGVyc1xuICAgICAgICAuZmlsdGVyKChmKSA9PiBmLnBsYWNlbWVudCA9PT0gJ3Byb3NlY3V0aW9uJylcbiAgICAgICAgLmluZGV4T2YoZm9sZGVyKTtcbiAgICAgIHR4ID0gdGhpcy5zY2FsZUNvbnRhaW5lci54IC0gNDIgKyAoaWR4ICUgMikgKiAxNDtcbiAgICAgIHR5ID0gdGhpcy5zY2FsZUNvbnRhaW5lci55IC0gMTYgKyBpZHggKiAxMDtcbiAgICAgIHJvdCA9IC01ICsgaWR4ICogMztcbiAgICB9IGVsc2UgaWYgKGZvbGRlci5wbGFjZW1lbnQgPT09ICdkZWZlbnNlJykge1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5mb2xkZXJzXG4gICAgICAgIC5maWx0ZXIoKGYpID0+IGYucGxhY2VtZW50ID09PSAnZGVmZW5zZScpXG4gICAgICAgIC5pbmRleE9mKGZvbGRlcik7XG4gICAgICB0eCA9IHRoaXMuc2NhbGVDb250YWluZXIueCArIDQyIC0gKGlkeCAlIDIpICogMTQ7XG4gICAgICB0eSA9IHRoaXMuc2NhbGVDb250YWluZXIueSAtIDE0ICsgaWR4ICogMTA7XG4gICAgICByb3QgPSA1IC0gaWR4ICogMztcbiAgICB9IGVsc2UgaWYgKGZvbGRlci5wbGFjZW1lbnQgPT09ICdyZWplY3RlZCcpIHtcbiAgICAgIGNvbnN0IGlkeCA9IHRoaXMuZm9sZGVyc1xuICAgICAgICAuZmlsdGVyKChmKSA9PiBmLnBsYWNlbWVudCA9PT0gJ3JlamVjdGVkJylcbiAgICAgICAgLmluZGV4T2YoZm9sZGVyKTtcbiAgICAgIHR4ID0gdGhpcy50cmF5Q29udGFpbmVyLnggKyAoaWR4ICUgMiA9PT0gMCA/IC02IDogNik7XG4gICAgICB0eSA9IHRoaXMudHJheUNvbnRhaW5lci55IC0gNCArIGlkeCAqIDU7XG4gICAgICByb3QgPSAtOCArIGlkeCAqIDY7XG4gICAgICBhbHBoYSA9IDAuODg7XG4gICAgfVxuXG4gICAgY29uc3QgYmFzZVNjYWxlID0gdGhpcy5zY2FsZS5oZWlnaHQgPCA1MjAgfHwgdGhpcy5zY2FsZS53aWR0aCA8IDg2MCA/IDAuNjggOiAwLjkyO1xuICAgIGNvbnN0IHRhcmdldFNjYWxlID0gZm9sZGVyLnBsYWNlbWVudCA9PT0gJ3RhYmxlJyA/IGJhc2VTY2FsZSA6IGJhc2VTY2FsZSAqIDAuNzI7XG5cbiAgICBpZiAoaW1tZWRpYXRlKSB7XG4gICAgICBmb2xkZXIuY29udGFpbmVyLnNldFBvc2l0aW9uKHR4LCB0eSkuc2V0QW5nbGUocm90KS5zZXRBbHBoYShhbHBoYSkuc2V0U2NhbGUodGFyZ2V0U2NhbGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBmb2xkZXIuY29udGFpbmVyLFxuICAgICAgICB4OiB0eCxcbiAgICAgICAgeTogdHksXG4gICAgICAgIGFuZ2xlOiByb3QsXG4gICAgICAgIGFscGhhLFxuICAgICAgICBzY2FsZTogdGFyZ2V0U2NhbGUsXG4gICAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVGb2xkZXJCYWRnZShmb2xkZXI6IEZvbGRlclZpc3VhbCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgaWYgKGZvbGRlci5wbGFjZW1lbnQgPT09ICd0YWJsZScpIHtcbiAgICAgIGZvbGRlci5zdGFtcEJhZGdlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAoZm9sZGVyLnBsYWNlbWVudCA9PT0gJ3JlamVjdGVkJykge1xuICAgICAgZm9sZGVyLnN0YW1wQmFkZ2VcbiAgICAgICAgLnNldFRleHQoJ0lOQURNSVNTSUJMRScpXG4gICAgICAgIC5zZXRCYWNrZ3JvdW5kQ29sb3IoJyM5ZTI0MjAnKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2UgaWYgKGZvbGRlci5wbGFjZW1lbnQgPT09ICdwcm9zZWN1dGlvbicpIHtcbiAgICAgIGZvbGRlci5zdGFtcEJhZGdlXG4gICAgICAgIC5zZXRUZXh0KGMuY291cnRUeXBlID09PSAnY3JpbWluYWwnID8gJ1BST1NFQ1VUSU9OJyA6ICdQTEFJTlRJRkYnKVxuICAgICAgICAuc2V0QmFja2dyb3VuZENvbG9yKCcjMWY0ZDM1JylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChmb2xkZXIucGxhY2VtZW50ID09PSAnZGVmZW5zZScpIHtcbiAgICAgIGZvbGRlci5zdGFtcEJhZGdlXG4gICAgICAgIC5zZXRUZXh0KCdERUZFTlNFJylcbiAgICAgICAgLnNldEJhY2tncm91bmRDb2xvcignIzFmM2M1YycpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNXZWlnaGVkKGV4aGliaXRJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgcCA9IHRoaXMucGxhY2VtZW50cy5nZXQoZXhoaWJpdElkKTtcbiAgICByZXR1cm4gcCA9PT0gJ3Byb3NlY3V0aW9uJyB8fCBwID09PSAnZGVmZW5zZSc7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVByb29mQW5kSnVyb3JzKHBsYXlGbGlwQXVkaW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGxldCBwcm9vZiA9IGMuYmFzZWxpbmVQcm9vZjtcbiAgICBsZXQgd2VpZ2hlZENvdW50ID0gMDtcbiAgICBsZXQgcmVqZWN0ZWRDb3VudCA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IGV4IG9mIGMuZXhoaWJpdHMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBsYWNlbWVudHMuZ2V0KGV4LmlkKSA/PyAndGFibGUnO1xuICAgICAgaWYgKHAgPT09ICdwcm9zZWN1dGlvbicpIHtcbiAgICAgICAgd2VpZ2hlZENvdW50Kys7XG4gICAgICAgIGlmICghZXguaW5hZG1pc3NpYmxlKSB7XG4gICAgICAgICAgcHJvb2YgKz0gZXguc2lkZSA9PT0gJ2RlZmVuc2UnID8gZXgud2VpZ2h0ICogMC41IDogZXgud2VpZ2h0O1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHAgPT09ICdkZWZlbnNlJykge1xuICAgICAgICB3ZWlnaGVkQ291bnQrKztcbiAgICAgICAgaWYgKCFleC5pbmFkbWlzc2libGUpIHtcbiAgICAgICAgICBwcm9vZiArPSBleC5zaWRlID09PSAnZGVmZW5zZScgPyBleC53ZWlnaHQgOiAtTWF0aC5yb3VuZChleC53ZWlnaHQgKiAwLjM1KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChwID09PSAncmVqZWN0ZWQnKSB7XG4gICAgICAgIHJlamVjdGVkQ291bnQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnByb29mUGVyY2VudCA9IFBoYXNlci5NYXRoLkNsYW1wKHByb29mLCA1LCA5OSk7XG4gICAgdGhpcy5zY2FsZUNvdW50VGV4dD8uc2V0VGV4dChgJHt3ZWlnaGVkQ291bnR9IEV4aGliaXQke3dlaWdoZWRDb3VudCA9PT0gMSA/ICcnIDogJ3MnfSBXZWlnaGVkYCk7XG4gICAgdGhpcy50cmF5Q291bnRUZXh0Py5zZXRUZXh0KGAke3JlamVjdGVkQ291bnR9IEV4Y2x1ZGVkYCk7XG5cbiAgICAvLyBVcGRhdGUgZWFjaCBqdXJvcidzIGxpdmUgb3BpbmlvblxuICAgIGxldCBhbnlGbGlwcGVkID0gZmFsc2U7XG4gICAgY29uc3QgYWZmaXJtTGFiZWwgPSBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJyA/ICdHVUlMVFknIDogJ0xJQUJMRSc7XG4gICAgY29uc3QgYWNxdWl0TGFiZWwgPSBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJyA/ICdOT1QgR1VJTFRZJyA6ICdOT1QgTElBQkxFJztcblxuICAgIGZvciAoY29uc3QganYgb2YgdGhpcy5qdXJvcnMpIHtcbiAgICAgIGNvbnN0IGpkID0ganYuZGF0YTtcbiAgICAgIGNvbnN0IHByZXZWb3RlID0ganYuY3VycmVudFZvdGU7XG4gICAgICBjb25zdCBrZXlNZXQgPSAhamQua2V5RXhoaWJpdElkIHx8IHRoaXMuaXNXZWlnaGVkKGpkLmtleUV4aGliaXRJZCk7XG5cbiAgICAgIGlmIChrZXlNZXQgJiYgdGhpcy5wcm9vZlBlcmNlbnQgPj0gamQuYWZmaXJtVGhyZXNob2xkKSB7XG4gICAgICAgIGp2LmN1cnJlbnRWb3RlID0gJ2FmZmlybSc7XG4gICAgICB9IGVsc2UgaWYgKHdlaWdoZWRDb3VudCA+PSAyICYmIHRoaXMucHJvb2ZQZXJjZW50IDwgamQuYWZmaXJtVGhyZXNob2xkIC0gMTApIHtcbiAgICAgICAganYuY3VycmVudFZvdGUgPSAnYWNxdWl0JztcbiAgICAgIH0gZWxzZSBpZiAod2VpZ2hlZENvdW50ID09PSAwKSB7XG4gICAgICAgIGp2LmN1cnJlbnRWb3RlID0gamQuaW5pdGlhbExlYW47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBqdi5jdXJyZW50Vm90ZSA9ICd1bmRlY2lkZWQnO1xuICAgICAgfVxuXG4gICAgICBpZiAocHJldlZvdGUgIT09ICdhZmZpcm0nICYmIGp2LmN1cnJlbnRWb3RlID09PSAnYWZmaXJtJykge1xuICAgICAgICBhbnlGbGlwcGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBqdi5jb250YWluZXIsXG4gICAgICAgICAgc2NhbGU6IHsgZnJvbToganYuY29udGFpbmVyLnNjYWxlICogMS4xNSwgdG86IGp2LmNvbnRhaW5lci5zY2FsZSB9LFxuICAgICAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdmlzdWFsIHJpbmcgJiBwaWxsXG4gICAgICBqdi5ob2xkb3V0QmFkZ2Uuc2V0VmlzaWJsZShCb29sZWFuKGpkLmtleUV4aGliaXRJZCAmJiAha2V5TWV0KSk7XG4gICAgICBpZiAoanYuY3VycmVudFZvdGUgPT09ICdhZmZpcm0nKSB7XG4gICAgICAgIGp2LnJpbmcuc2V0U3Ryb2tlU3R5bGUoMy41LCAweDNhYTM2YiwgMSk7XG4gICAgICAgIGp2LnZvdGVQaWxsQmcuc2V0RmlsbFN0eWxlKDB4MWY0ZDM1LCAwLjk2KTtcbiAgICAgICAganYudm90ZVBpbGxUZXh0LnNldFRleHQoYWZmaXJtTGFiZWwpO1xuICAgICAgfSBlbHNlIGlmIChqdi5jdXJyZW50Vm90ZSA9PT0gJ2FjcXVpdCcpIHtcbiAgICAgICAganYucmluZy5zZXRTdHJva2VTdHlsZSgzLjUsIDB4NWM4YWI4LCAxKTtcbiAgICAgICAganYudm90ZVBpbGxCZy5zZXRGaWxsU3R5bGUoMHgxZjNjNWMsIDAuOTYpO1xuICAgICAgICBqdi52b3RlUGlsbFRleHQuc2V0VGV4dChhY3F1aXRMYWJlbCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBqdi5yaW5nLnNldFN0cm9rZVN0eWxlKDMsIDB4ZDRhNDRhLCAwLjg1KTtcbiAgICAgICAganYudm90ZVBpbGxCZy5zZXRGaWxsU3R5bGUoMHgzYjJhMWUsIDAuOTQpO1xuICAgICAgICBqdi52b3RlUGlsbFRleHQuc2V0VGV4dCgnVU5ERUNJREVEJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHBsYXlGbGlwQXVkaW8gJiYgYW55RmxpcHBlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnanVyb3JfZmxpcCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpc092ZXJTY2FsZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIHRoaXMuc2NhbGVDb250YWluZXIueCwgdGhpcy5zY2FsZUNvbnRhaW5lci55KTtcbiAgICByZXR1cm4gZGlzdCA8IDExMDtcbiAgfVxuXG4gIHByaXZhdGUgaXNPdmVyVHJheSh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICBNYXRoLmFicyh4IC0gdGhpcy50cmF5Q29udGFpbmVyLngpIDwgOTIgJiZcbiAgICAgIE1hdGguYWJzKHkgLSB0aGlzLnRyYXlDb250YWluZXIueSkgPCA4MFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3RhbXBCdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMTYsIGNvbG9yLCAwLjI1KS5zZXRTdHJva2VTdHlsZSgzLCBjb2xvciwgMC45KS5zZXREZXB0aCg0MCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHJpbmcsXG4gICAgICByYWRpdXM6IDcyLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMzQwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZy5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlHYXZlbFN0cmlrZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdzdGFtcCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDEyMCwgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnZ2F2ZWwnLCB7IHZvbHVtZTogMC45IH0pO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTYwLCAwLjAwNSk7XG4gICAgICB0aGlzLnNwYXduU3RhbXBCdXJzdCh0aGlzLmdhdmVsQ29udGFpbmVyLngsIHRoaXMuZ2F2ZWxDb250YWluZXIueSwgMHhmMGNjN2MpO1xuICAgIH0pO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmdhdmVsU3ByaXRlLFxuICAgICAgYW5nbGU6IHsgZnJvbTogLTI0LCB0bzogMTIgfSxcbiAgICAgIHNjYWxlOiB7IGZyb206IDEuMTgsIHRvOiAwLjk2IH0sXG4gICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0RnVsbFN0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgYWZmaXJtaW5nID0gdGhpcy5nZXRBZmZpcm1pbmdKdXJvckNvdW50KCk7XG4gICAgY29uc3QgYWNxdWl0dGluZyA9IHRoaXMuanVyb3JzLmZpbHRlcigoaikgPT4gai5jdXJyZW50Vm90ZSA9PT0gJ2FjcXVpdCcpLmxlbmd0aDtcbiAgICB0aGlzLmJ1cz8uZW1pdCgnc3RhdGUtdXBkYXRlZCcsIHtcbiAgICAgIHNuYXBzaG90OiB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICBjYXNlRGF0YTogYyxcbiAgICAgIGFmZmlybWluZyxcbiAgICAgIGFjcXVpdHRpbmcsXG4gICAgICB1bmRlY2lkZWQ6IHRoaXMuanVyb3JzLmxlbmd0aCAtIGFmZmlybWluZyAtIGFjcXVpdHRpbmcsXG4gICAgICBwcm9jZXNzZWRDb3VudDogQXJyYXkuZnJvbSh0aGlzLnBsYWNlbWVudHMudmFsdWVzKCkpLmZpbHRlcigocCkgPT4gcCAhPT0gJ3RhYmxlJykubGVuZ3RoLFxuICAgICAgdG90YWxFeGhpYml0czogYy5leGhpYml0cy5sZW5ndGgsXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDYXNlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENBU0VTOiBDYXNlRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdjYXNlXzFfYnVyZ2xhcnknLFxuICAgIGNhc2VOdW1iZXI6ICdDUi0yMDI2LTAxNCcsXG4gICAgdGl0bGU6ICdTdGF0ZSB2LiBNYXJjdXMgVmFuY2UnLFxuICAgIGNoYXJnZTogJ0ZlbG9ueSBDb21tZXJjaWFsIEJ1cmdsYXJ5JyxcbiAgICBjb3VydFR5cGU6ICdjcmltaW5hbCcsXG4gICAgcmVxdWlyZWRTdGFuZGFyZDogJ2JleW9uZF9yZWFzb25hYmxlX2RvdWJ0JyxcbiAgICB0aHJlc2hvbGRQZXJjZW50OiA5MCxcbiAgICBiYXNlbGluZVByb29mOiAyMCxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2d1aWx0eScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBdCAyOjE0IEFNLCAkMTgsMDAwIGluIHByZWNpc2lvbiB0b29scyB3ZXJlIHN0b2xlbiBmcm9tIE9ha3JpZGdlIEhhcmR3YXJlLiBUaGUgcHJvc2VjdXRpb24gY2hhcmdlcyBmb3JtZXIgZW1wbG95ZWUgTWFyY3VzIFZhbmNlIHdpdGggZmVsb255IGJ1cmdsYXJ5LiBBcyBhIGNyaW1pbmFsIHRyaWFsLCB5b3UgbXVzdCByZWFjaCA5MCUrIHByb29mIChcIkJleW9uZCBhIFJlYXNvbmFibGUgRG91YnRcIikgYW5kIGEgdW5hbmltb3VzIDYvNiBqdXJ5IHRvIGNvbnZpY3QuJyxcbiAgICBjaXZpY3NMZXNzb246XG4gICAgICAnSW4gY3JpbWluYWwgdHJpYWxzLCB0aGUgc3RhdGUgY2FycmllcyB0aGUgaGVhdnkgYnVyZGVuIG9mIHByb3ZpbmcgZ3VpbHQgQmV5b25kIGEgUmVhc29uYWJsZSBEb3VidCwgYW5kIGEgZmVsb255IGNvbnZpY3Rpb24gcmVxdWlyZXMgYSB1bmFuaW1vdXMganVyeSB2ZXJkaWN0IHRvIHByb3RlY3QgaW5kaXZpZHVhbCBsaWJlcnR5LicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9leDEnLFxuICAgICAgICBsYWJlbDogJ0VYLUEnLFxuICAgICAgICB0aXRsZTogJ1NlY3VyaXR5IEdhdGUgRm9vdGFnZScsXG4gICAgICAgIHNvdXJjZTogJ1ZlcmlmaWVkIENDVFYgQ2hhaW4tb2YtQ3VzdG9keScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1RpbWVzdGFtcGVkIDI6MTEgQU0gZm9vdGFnZSBjbGVhcmx5IHNob3dzIFZhbmNlIGVudGVyaW5nIHRoZSBsb2FkaW5nIGJheSB1c2luZyBoaXMgdW5yZXR1cm5lZCBrZXljYXJkLicsXG4gICAgICAgIHNpZGU6ICdwcm9zZWN1dGlvbicsXG4gICAgICAgIHdlaWdodDogMjIsXG4gICAgICAgIGluYWRtaXNzaWJsZTogZmFsc2UsXG4gICAgICAgIHJ1bGluZ05vdGU6ICdBdXRoZW50aWNhdGVkIGRpZ2l0YWwgc3VydmVpbGxhbmNlIGlzIGRpcmVjdGx5IGFkbWlzc2libGUgcGh5c2ljYWwgZXZpZGVuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfZXgyJyxcbiAgICAgICAgbGFiZWw6ICdFWC1CJyxcbiAgICAgICAgdGl0bGU6ICdDcm93YmFyIFBhaW50IFRyYW5zZmVyJyxcbiAgICAgICAgc291cmNlOiAnU3RhdGUgQ3JpbWUgTGFiIEZvcmVuc2ljcycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0xhYiBzcGVjdHJvc2NvcHkgbWF0Y2hlcyBncmVlbiBzZWN1cml0eS1kb29yIGVuYW1lbCBmbGFrZXMgb24gYSBjcm93YmFyIGZvdW5kIGluIFZhbmNlXHUyMDE5cyB0cnVjayB1bmRlciB3YXJyYW50LicsXG4gICAgICAgIHNpZGU6ICdwcm9zZWN1dGlvbicsXG4gICAgICAgIHdlaWdodDogMjQsXG4gICAgICAgIGluYWRtaXNzaWJsZTogZmFsc2UsXG4gICAgICAgIHJ1bGluZ05vdGU6ICdGb3JlbnNpYyBsYWIgZXZpZGVuY2UgY29sbGVjdGVkIHVuZGVyIGEgdmFsaWQgc2VhcmNoIHdhcnJhbnQgY2FycmllcyBzdHJvbmcgd2VpZ2h0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX2V4MycsXG4gICAgICAgIGxhYmVsOiAnRVgtQycsXG4gICAgICAgIHRpdGxlOiAnU2lnbmVkIFBhd24gU2hvcCBMZWRnZXInLFxuICAgICAgICBzb3VyY2U6ICdTdWJwb2VuYWVkIEJ1c2luZXNzIFJlY29yZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0NlcnRpZmllZCByZWNlaXB0IHNpZ25lZCBieSBWYW5jZSBhdCA5OjA1IEFNIHRoZSBuZXh0IG1vcm5pbmcsIHBhd25pbmcgdGhyZWUgbGFzZXIgbGV2ZWxzIG1hdGNoaW5nIHRoZSBzdG9yZVx1MjAxOXMgc2VyaWFsIG51bWJlcnMuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAyMixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ09mZmljaWFsIGJ1c2luZXNzIHJlY29yZHMgdGllZCB0byBzZXJpYWwgbnVtYmVycyBkaXJlY3RseSBlc3RhYmxpc2ggcG9zc2Vzc2lvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9leDQnLFxuICAgICAgICBsYWJlbDogJ0VYLUQnLFxuICAgICAgICB0aXRsZTogJ1N3b3JuIFN0b3JlIE1hbmFnZXIgTG9nJyxcbiAgICAgICAgc291cmNlOiAnQ3Jvc3MtRXhhbWluZWQgVGVzdGltb255JyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnTWFuYWdlciB0ZXN0aWZpZXMgdW5kZXIgb2F0aCB0aGF0IFZhbmNlIHdhcyBmaXJlZCB0d28gd2Vla3MgcHJpb3IgYW5kIGhhZCBubyBwZXJtaXNzaW9uIHRvIGVudGVyIHRoZSB3YXJlaG91c2UuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAxMixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0ZpcnN0aGFuZCBzd29ybiB0ZXN0aW1vbnkgc3ViamVjdCB0byBjcm9zcy1leGFtaW5hdGlvbiBpcyBhZG1pc3NpYmxlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX2V4NScsXG4gICAgICAgIGxhYmVsOiAnRVgtRScsXG4gICAgICAgIHRpdGxlOiAnTmVpZ2hib3JcdTIwMTlzIEJhciBSdW1vcicsXG4gICAgICAgIHNvdXJjZTogJ1VudmVyaWZpZWQgU2Vjb25kaGFuZCBHb3NzaXAnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdBIHRhdmVybiByZWd1bGFyIGNsYWltcyBoaXMgY291c2luIGhlYXJkIHNvbWVvbmUgYnJhZ2dpbmcgYXQgYSBib3dsaW5nIGFsbGV5IHRoYXQgVmFuY2UgXCJhbHdheXMgaGFkIHN0aWNreSBmaW5nZXJzLlwiJyxcbiAgICAgICAgc2lkZTogJ2luYWRtaXNzaWJsZScsXG4gICAgICAgIHdlaWdodDogMCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiB0cnVlLFxuICAgICAgICBydWxpbmdOb3RlOlxuICAgICAgICAgICdJTkFETUlTU0lCTEUgSEVBUlNBWTogU2Vjb25kaGFuZCBydW1vcnMgYW5kIGNoYXJhY3RlciBnb3NzaXAgY2Fubm90IGJlIHdlaWdoZWQgYXMgcHJvb2YgaW4gY291cnQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfZXg2JyxcbiAgICAgICAgbGFiZWw6ICdFWC1GJyxcbiAgICAgICAgdGl0bGU6ICdMYXRlLU5pZ2h0IERpbmVyIFJlY2VpcHQnLFxuICAgICAgICBzb3VyY2U6ICdEZWZlbnNlIEV4aGliaXQgKENhc2ggVGlja2V0KScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0FuIHVuc2lnbmVkIGNhc2ggcmVjZWlwdCBmcm9tIGEgZGluZXIgMTAgbWludXRlcyBhd2F5IHRpbWVzdGFtcGVkIDE6NDAgQU0gXHUyMDE0IGhhbGYgYW4gaG91ciBiZWZvcmUgdGhlIGJyZWFrLWluLicsXG4gICAgICAgIHNpZGU6ICdkZWZlbnNlJyxcbiAgICAgICAgd2VpZ2h0OiAtNixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0FkbWlzc2libGUgZGVmZW5zZSBldmlkZW5jZSwgdGhvdWdoIGl0IGRvZXMgbm90IHJ1bGUgb3V0IGFycml2aW5nIGF0IDI6MTEgQU0uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBqdXJvcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqMScsXG4gICAgICAgIG5hbWU6ICdBcnRodXInLFxuICAgICAgICByb2xlOiAnUmV0aXJlZCBUZWFjaGVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMCxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDc4LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdMZXQgdXMgZXhhbWluZSB0aGUgdmVyaWZpZWQgZXhoaWJpdHMgY2FyZWZ1bGx5IGJlZm9yZSBqdW1waW5nIHRvIGNvbmNsdXNpb25zLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnVGhlIHRpbWVsaW5lIGFuZCBwaHlzaWNhbCBldmlkZW5jZSBsZWF2ZSBubyByZWFzb25hYmxlIGRvdWJ0LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnV2Ugc3RpbGwgbmVlZCBzdHJvbmdlciB2ZXJpZmllZCBwcm9vZiBiZWZvcmUgY29udmljdGluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqMicsXG4gICAgICAgIG5hbWU6ICdNYXlhJyxcbiAgICAgICAgcm9sZTogJ1N0cnVjdHVyYWwgRW5naW5lZXInLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiAxLFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGtleUV4aGliaXRJZDogJ2MxX2V4MicsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogODQsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ1Nob3cgbWUgcGh5c2ljYWwgZm9yZW5zaWNzIGxpbmtpbmcgaGlzIHRvb2xzIHRvIHRoZSB3YXJlaG91c2UgZG9vci4nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ1RoZSBsYWIgcGFpbnQgc3BlY3Ryb3Njb3B5IG9uIHRoYXQgY3Jvd2JhciBpcyBjb25jbHVzaXZlLicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnV2l0aG91dCBmb3JlbnNpYyBwcm9vZiBvbiB0aGUgc2NhbGUsIEkgY2Fubm90IHZvdGUgZ3VpbHR5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ozJyxcbiAgICAgICAgbmFtZTogJ1RvbWFzJyxcbiAgICAgICAgcm9sZTogJ0hhcmR3YXJlIFNob3BrZWVwZXInLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiAyLFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogNzYsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0kgd2FudCB0byBzZWUgc29saWQgcmVjb3Jkcywgbm90IG5laWdoYm9yaG9vZCBydW1vcnMuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdUaGUgc2VyaWFsIG51bWJlcnMgYW5kIGtleWNhcmQgZm9vdGFnZSBzZXR0bGUgaXQgZm9yIG1lLicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnTm90IGVub3VnaCB2ZXJpZmllZCBldmlkZW5jZSBvbiB0aGUgc2NhbGUgeWV0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2o0JyxcbiAgICAgICAgbmFtZTogJ0NsYXJhJyxcbiAgICAgICAgcm9sZTogJ0NsaW5pYyBOdXJzZScsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDQsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4MCxcbiAgICAgICAgY29uY2VyblF1b3RlOiAnQSBmZWxvbnkgY29udmljdGlvbiBjaGFuZ2VzIGEgbGlmZVx1MjAxNG1ha2Ugc3VyZSBvdXIgcHJvb2YgaXMgYWlydGlnaHQuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdFdmVyeSB2ZXJpZmllZCBleGhpYml0IGFsaWducyBiZXlvbmQgYSByZWFzb25hYmxlIGRvdWJ0LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnSSBzdGlsbCBoYXZlIHJlYXNvbmFibGUgZG91YnRzIHJpZ2h0IG5vdy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqNScsXG4gICAgICAgIG5hbWU6ICdWaWN0b3InLFxuICAgICAgICByb2xlOiAnU2VuaW9yIEFjY291bnRhbnQnLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiA1LFxuICAgICAgICBpbml0aWFsTGVhbjogJ2FjcXVpdCcsXG4gICAgICAgIGtleUV4aGliaXRJZDogJ2MxX2V4MycsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogODgsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ1N0dWJib3JuIGhvbGRvdXQ6IEkgbmVlZCBhIHBhcGVyIHRyYWlsIHByb3ZpbmcgaGUgcG9zc2Vzc2VkIHRoZSBzdG9sZW4gZ29vZHMhJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdUaGF0IHNpZ25lZCBwYXduIGxlZGdlciB3aXRoIG1hdGNoaW5nIHNlcmlhbCBudW1iZXJzIGNvbnZpbmNlcyBtZS4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ05vIHNpZ25lZCBmaW5hbmNpYWwgdHJhaWwsIG5vIGd1aWx0eSB2b3RlIGZyb20gbWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajYnLFxuICAgICAgICBuYW1lOiAnRGV2b24nLFxuICAgICAgICByb2xlOiAnQ2l2aWMgU3R1ZGVudCcsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDYsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4MixcbiAgICAgICAgY29uY2VyblF1b3RlOiAnUmVtZW1iZXI6IHdlIG11c3QgaGl0IDkwJSBhbmQgYmUgdW5hbmltb3VzIGZvciBhIGNyaW1pbmFsIGNvbnZpY3Rpb24uJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdPdmVyIDkwJSB2ZXJpZmllZCBwcm9vZlx1MjAxNEkgYW0gcmVhZHkgdG8gdm90ZSBndWlsdHkuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdXZSBoYXZlIG5vdCBjbGVhcmVkIHRoZSBjcmltaW5hbCBidXJkZW4gb2YgcHJvb2YgeWV0LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfMl9jb250cmFjdCcsXG4gICAgY2FzZU51bWJlcjogJ0NWLTIwMjYtMTA5JyxcbiAgICB0aXRsZTogJ0dyZWVud29vZCBCYWtlcnkgdi4gQXBleCBSb29maW5nJyxcbiAgICBjaGFyZ2U6ICdDaXZpbCBCcmVhY2ggb2YgQ29udHJhY3QgJiBXYXRlciBEYW1hZ2UnLFxuICAgIGNvdXJ0VHlwZTogJ2NpdmlsJyxcbiAgICByZXF1aXJlZFN0YW5kYXJkOiAncHJlcG9uZGVyYW5jZScsXG4gICAgdGhyZXNob2xkUGVyY2VudDogNTEsXG4gICAgYmFzZWxpbmVQcm9vZjogMzUsXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdsaWFibGUnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnVHdvIHdlZWtzIGFmdGVyIEFwZXggUm9vZmluZyByZXBsYWNlZCBHcmVlbndvb2QgQmFrZXJ5XHUyMDE5cyByb29mIHVuZGVyIGEgd2F0ZXJwcm9vZiBndWFyYW50ZWUsIGhlYXZ5IHJhaW4gcnVpbmVkIHRoZSBiYWtlcnlcdTIwMTlzIG92ZW5zLiBUaGlzIGlzIGEgQ2l2aWwgRGlzcHV0ZTogdGhlIHBsYWludGlmZiBvbmx5IG5lZWRzIGEgUHJlcG9uZGVyYW5jZSBvZiB0aGUgRXZpZGVuY2UgKD41MCUpIGFuZCBhIG1ham9yaXR5IGp1cnkgKFx1MjI2NTQvNikgdG8gcHJvdmUgbGlhYmlsaXR5LicsXG4gICAgY2l2aWNzTGVzc29uOlxuICAgICAgJ0NpdmlsIGRpc3B1dGVzIHJlc29sdmUgZmluYW5jaWFsIGFuZCBjb250cmFjdHVhbCBoYXJtIHVzaW5nIFByZXBvbmRlcmFuY2Ugb2YgdGhlIEV2aWRlbmNlXHUyMDE0bWVhbmluZyBcIm1vcmUgbGlrZWx5IHRoYW4gbm90XCIgKD41MCUpXHUyMDE0cmF0aGVyIHRoYW4gdGhlIHN0cmljdCA5MCUrIGNyaW1pbmFsIHN0YW5kYXJkLicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9leDEnLFxuICAgICAgICBsYWJlbDogJ0VYLUEnLFxuICAgICAgICB0aXRsZTogJ1NpZ25lZCBXYXRlcnByb29mIFdhcnJhbnR5JyxcbiAgICAgICAgc291cmNlOiAnQXV0aGVudGljYXRlZCBDb250cmFjdCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1NpZ25lZCBhZ3JlZW1lbnQgZ3VhcmFudGVlaW5nIGxlYWstZnJlZSBmbGFzaGluZyBpbnN0YWxsYXRpb24gZm9yIDUgeWVhcnMgd2l0aCBmdWxsIGxpYWJpbGl0eSBmb3Igd2F0ZXIgaW50cnVzaW9uLicsXG4gICAgICAgIHNpZGU6ICdwcm9zZWN1dGlvbicsXG4gICAgICAgIHdlaWdodDogMTYsXG4gICAgICAgIGluYWRtaXNzaWJsZTogZmFsc2UsXG4gICAgICAgIHJ1bGluZ05vdGU6ICdBIHNpZ25lZCB3cml0dGVuIGNvbnRyYWN0IGlzIGZvdW5kYXRpb25hbCBldmlkZW5jZSBpbiBhIGNpdmlsIGRpc3B1dGUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfZXgyJyxcbiAgICAgICAgbGFiZWw6ICdFWC1CJyxcbiAgICAgICAgdGl0bGU6ICdMaWNlbnNlZCBJbnNwZWN0b3IgUmVwb3J0JyxcbiAgICAgICAgc291cmNlOiAnQ2VydGlmaWVkIEJ1aWxkaW5nIEVuZ2luZWVyJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnSW5kZXBlbmRlbnQgaW5zcGVjdGlvbiBwaG90b2dyYXBoZWQgdW5zZWFsZWQgZmxhc2hpbmcgc2VhbXMgZGlyZWN0bHkgYWJvdmUgdGhlIGJha2VyeVx1MjAxOXMgZGFtYWdlZCBvdmVucy4nLFxuICAgICAgICBzaWRlOiAncHJvc2VjdXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDIyLFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnRXhwZXJ0IGluc3BlY3Rpb24gcmVwb3J0cyBkaXJlY3RseSBlc3RhYmxpc2ggY2F1c2F0aW9uIGluIG5lZ2xpZ2VuY2UvY29udHJhY3QgY2xhaW1zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2V4MycsXG4gICAgICAgIGxhYmVsOiAnRVgtQycsXG4gICAgICAgIHRpdGxlOiAnT3ZlbiBSZXBhaXIgSW52b2ljZXMnLFxuICAgICAgICBzb3VyY2U6ICdWZXJpZmllZCBGaW5hbmNpYWwgRGFtYWdlcycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0l0ZW1pemVkIHJlY2VpcHRzIGRvY3VtZW50aW5nICQxNCwyMDAgaW4gd2F0ZXItZGFtYWdlZCBlbGVjdHJpY2FsIHJlbGF5cyBhbmQgbG9zdCBwYXN0cnkgaW52ZW50b3J5LicsXG4gICAgICAgIHNpZGU6ICdwcm9zZWN1dGlvbicsXG4gICAgICAgIHdlaWdodDogMTAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogZmFsc2UsXG4gICAgICAgIHJ1bGluZ05vdGU6ICdEb2N1bWVudGVkIGludm9pY2VzIHN1YnN0YW50aWF0ZSB0aGUgbW9uZXRhcnkgZGFtYWdlcyBjbGFpbWVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2V4NCcsXG4gICAgICAgIGxhYmVsOiAnRVgtRCcsXG4gICAgICAgIHRpdGxlOiAnUmVnaW9uYWwgU3Rvcm0gQWR2aXNvcnknLFxuICAgICAgICBzb3VyY2U6ICdOYXRpb25hbCBXZWF0aGVyIEFyY2hpdmUnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdEZWZlbnNlIHN1Ym1pdHMgb2ZmaWNpYWwgd2VhdGhlciBkYXRhIHNob3dpbmcgNTUgbXBoIHdpbmQgZ3VzdHMgZHVyaW5nIHRoZSBzdG9ybSwgYXJndWluZyBleHRyZW1lIHdlYXRoZXIgY29udHJpYnV0ZWQuJyxcbiAgICAgICAgc2lkZTogJ2RlZmVuc2UnLFxuICAgICAgICB3ZWlnaHQ6IC0xNCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0FkbWlzc2libGUgZGVmZW5zZSBjb250ZXh0IHRoYXQgd2VpZ2hzIHNsaWdodGx5IGFnYWluc3QgcGxhaW50aWZmLCB0aG91Z2ggNTUgbXBoIGlzIG5vdCBhIGh1cnJpY2FuZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9leDUnLFxuICAgICAgICBsYWJlbDogJ0VYLUUnLFxuICAgICAgICB0aXRsZTogJ0Fub255bW91cyAxLVN0YXIgUG9zdCcsXG4gICAgICAgIHNvdXJjZTogJ1VudmVyaWZpZWQgT25saW5lIEZvcnVtJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQW4gYW5vbnltb3VzIHVzZXJuYW1lIHBvc3RlZCBcIkFwZXggUm9vZmluZyBhbHdheXMgY3V0cyBjb3JuZXJzIG9uIGV2ZXJ5IGpvYiBpbiB0b3duIVwiIHdpdGggbm8gZGF0ZXMgb3IgcHJvb2YuJyxcbiAgICAgICAgc2lkZTogJ2luYWRtaXNzaWJsZScsXG4gICAgICAgIHdlaWdodDogMCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiB0cnVlLFxuICAgICAgICBydWxpbmdOb3RlOlxuICAgICAgICAgICdJTkFETUlTU0lCTEUgSEVBUlNBWTogQW5vbnltb3VzIGludGVybmV0IGNvbW1lbnRzIGNhbm5vdCBiZSBjcm9zcy1leGFtaW5lZCBhbmQgbXVzdCBiZSBleGNsdWRlZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9leDYnLFxuICAgICAgICBsYWJlbDogJ0VYLUYnLFxuICAgICAgICB0aXRsZTogJ0RlbGl2ZXJ5IERyaXZlclx1MjAxOXMgSGVhcnNheScsXG4gICAgICAgIHNvdXJjZTogJ1NlY29uZGhhbmQgUmVtYXJrJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQSBmbG91ciBkcml2ZXIgc2F5cyBoZSBvdmVyaGVhcmQgc29tZW9uZSBhdCBhIGRpbmVyIGNsYWltIEFwZXggZm9yZ290IHRvIG9yZGVyIHNlYWxhbnQgbGFzdCBtb250aC4nLFxuICAgICAgICBzaWRlOiAnaW5hZG1pc3NpYmxlJyxcbiAgICAgICAgd2VpZ2h0OiAwLFxuICAgICAgICBpbmFkbWlzc2libGU6IHRydWUsXG4gICAgICAgIHJ1bGluZ05vdGU6XG4gICAgICAgICAgJ0lOQURNSVNTSUJMRSBIRUFSU0FZOiBPdmVyaGVhcmQgc2Vjb25kaGFuZCByZW1hcmtzIHdpdGhvdXQgZmlyc3RoYW5kIHRlc3RpbW9ueSBhcmUgZXhjbHVkZWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBqdXJvcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqMScsXG4gICAgICAgIG5hbWU6ICdBcnRodXInLFxuICAgICAgICByb2xlOiAnUmV0aXJlZCBUZWFjaGVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMCxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDUyLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdJbiBjaXZpbCBjb3VydCwgd2UgYXNrIHdoZXRoZXIgbGlhYmlsaXR5IGlzIG1vcmUgbGlrZWx5IHRoYW4gbm90LicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnT3ZlciA1MCUgcHJvb2ZcdTIwMTRBcGV4IG1vcmUgbGlrZWx5IHRoYW4gbm90IGJyZWFjaGVkIHRoZSBjb250cmFjdC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ05vdCB5ZXQgcGFzdCB0aGUgNTAlIGNpdmlsIHRpcHBpbmcgcG9pbnQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajInLFxuICAgICAgICBuYW1lOiAnTWF5YScsXG4gICAgICAgIHJvbGU6ICdTdHJ1Y3R1cmFsIEVuZ2luZWVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMSxcbiAgICAgICAgaW5pdGlhbExlYW46ICdhY3F1aXQnLFxuICAgICAgICBrZXlFeGhpYml0SWQ6ICdjMl9leDInLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDU1LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdTdHViYm9ybiBob2xkb3V0OiBTdG9ybXMgaGFwcGVuXHUyMDE0c2hvdyBtZSBhbiBlbmdpbmVlcmluZyByZXBvcnQgcHJvdmluZyBiYWQgZmxhc2hpbmchJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdVbnNlYWxlZCBmbGFzaGluZyBzZWFtcyBpbiB0aGUgaW5zcGVjdG9yIHJlcG9ydCBwcm92ZSBmYXVsdHkgd29ya21hbnNoaXAuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdXaXRob3V0IGFuIGVuZ2luZWVyaW5nIHJlcG9ydCwgSSBibGFtZSB0aGUgc3Rvcm0uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajMnLFxuICAgICAgICBuYW1lOiAnVG9tYXMnLFxuICAgICAgICByb2xlOiAnSGFyZHdhcmUgU2hvcGtlZXBlcicsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDIsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA1NCxcbiAgICAgICAgY29uY2VyblF1b3RlOiAnQSBzaWduZWQgd2FycmFudHkgbWVhbnMgc29tZXRoaW5nIGlmIHRoZSByb29mIGFjdHVhbGx5IGxlYWtlZCBmcm9tIHBvb3Igd29yay4nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ1RoZSB3YXJyYW50eSBhbmQgaW5zcGVjdGlvbiBvdXR3ZWlnaCB0aGUgc3Rvcm0gZGVmZW5zZS4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ1N0aWxsIGxlYW5pbmcgZGVmZW5zZSB1bnRpbCBtb3JlIHByb29mIGlzIHdlaWdoZWQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajQnLFxuICAgICAgICBuYW1lOiAnQ2xhcmEnLFxuICAgICAgICByb2xlOiAnQ2xpbmljIE51cnNlJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNCxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDUxLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdMZXQgdXMgZmlsdGVyIG91dCB0aGUgYW5vbnltb3VzIG9ubGluZSBnb3NzaXAgZmlyc3QuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdUaGUgdmVyaWZpZWQgcmVjb3JkcyB0aXAgdGhlIHNjYWxlIHBhc3QgNTAlIGZvciB0aGUgYmFrZXJ5LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnV2UgbmVlZCB2ZXJpZmllZCBldmlkZW5jZSBhYm92ZSA1MCUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajUnLFxuICAgICAgICBuYW1lOiAnVmljdG9yJyxcbiAgICAgICAgcm9sZTogJ1NlbmlvciBBY2NvdW50YW50JyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNSxcbiAgICAgICAgaW5pdGlhbExlYW46ICdhY3F1aXQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDc0LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdFdmVuIGluIGNpdmlsIGNvdXJ0LCBJIGhvbGQgb3V0IHVubGVzcyB0aGUgbnVtYmVycyBhcmUgb3ZlcndoZWxtaW5nLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnVGhlIGZpbmFuY2lhbCBhbmQgdGVjaG5pY2FsIHByb29mIGlzIGNvbXBlbGxpbmcuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdJIHJlbWFpbiBza2VwdGljYWxcdTIwMTR0aG91Z2ggaW4gY2l2aWwgY291cnQsIGEgbWFqb3JpdHkgc3RpbGwgZGVjaWRlcyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqNicsXG4gICAgICAgIG5hbWU6ICdEZXZvbicsXG4gICAgICAgIHJvbGU6ICdDaXZpYyBTdHVkZW50JyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNixcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDUyLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdDaXZpbCBzdGFuZGFyZDogPjUwJSBwcm9vZiBhbmQgYSBtYWpvcml0eSBvZiA0KyBqdXJvcnMuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdQcmVwb25kZXJhbmNlIG9mIGV2aWRlbmNlIGlzIGNsZWFybHkgbWV0IScsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnUGxhaW50aWZmIGhhcyBub3QgY3Jvc3NlZCA1MCUgeWV0LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfM19hcnNvbicsXG4gICAgY2FzZU51bWJlcjogJ0NSLTIwMjYtMDQxJyxcbiAgICB0aXRsZTogJ1N0YXRlIHYuIEVsZW5hIFJvc3RvdmEnLFxuICAgIGNoYXJnZTogJ0ZlbG9ueSBBcnNvbiBhdCBIYXJib3IgUGllcicsXG4gICAgY291cnRUeXBlOiAnY3JpbWluYWwnLFxuICAgIHJlcXVpcmVkU3RhbmRhcmQ6ICdiZXlvbmRfcmVhc29uYWJsZV9kb3VidCcsXG4gICAgdGhyZXNob2xkUGVyY2VudDogOTAsXG4gICAgYmFzZWxpbmVQcm9vZjogMjAsXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdub3RfZ3VpbHR5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0EgbGF0ZS1uaWdodCBmaXJlIGRlc3Ryb3llZCBQaWVyIDcgU3RvcmFnZS4gUHJvc2VjdXRvcnMgYWNjdXNlIGNvLW93bmVyIEVsZW5hIFJvc3RvdmEgb2YgZmVsb255IGFyc29uIGZvciBpbnN1cmFuY2UgbW9uZXkuIFdlaWdoIGV2ZXJ5IHZlcmlmaWVkIGV4aGliaXQgaG9uZXN0bHlcdTIwMTRhbmQgd2F0Y2ggY2FyZWZ1bGx5IHdoZXRoZXIgdGhlIGV2aWRlbmNlIGFjdHVhbGx5IGNsZWFycyB0aGUgOTAlIGNyaW1pbmFsIHRocmVzaG9sZCEnLFxuICAgIGNpdmljc0xlc3NvbjpcbiAgICAgICdSZWFzb25hYmxlIERvdWJ0IHByb3RlY3RzIHRoZSBpbm5vY2VudDogZXZlbiB3aGVuIGV2aWRlbmNlIGxvb2tzIFwibW9yZSBsaWtlbHkgdGhhbiBub3RcIiAoNTVcdTIwMTM2NSUpLCBhIGp1cnkgTVVTVCBhY3F1aXQgaW4gYSBjcmltaW5hbCB0cmlhbCBpZiByZWFzb25hYmxlIGRvdWJ0IHJlbWFpbnMuIEFwcGx5aW5nIGEgNTElIGNpdmlsIHN0YW5kYXJkIHRvIGEgZmVsb255IGlzIGEgbWlzdHJpYWwuJyxcbiAgICBleGhpYml0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzX2V4MScsXG4gICAgICAgIGxhYmVsOiAnRVgtQScsXG4gICAgICAgIHRpdGxlOiAnSW5zdXJhbmNlIFBvbGljeSBVcGRhdGUnLFxuICAgICAgICBzb3VyY2U6ICdTdWJwb2VuYWVkIEluc3VyZXIgRmlsZScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1Jvc3RvdmEgaW5jcmVhc2VkIGZpcmUgY292ZXJhZ2Ugb24gUGllciA3IGJ5IDIwJSB0aHJlZSBtb250aHMgZWFybGllciBhZnRlciByZW5vdmF0aW5nIHRoZSB3YXJlaG91c2Ugcm9vZi4nLFxuICAgICAgICBzaWRlOiAncHJvc2VjdXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDE4LFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnQWRtaXNzaWJsZSBjaXJjdW1zdGFudGlhbCBtb3RpdmUgZXZpZGVuY2UsIHRob3VnaCByb29mIHJlbm92YXRpb25zIGFsc28gZXhwbGFpbiBoaWdoZXIgY292ZXJhZ2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfZXgyJyxcbiAgICAgICAgbGFiZWw6ICdFWC1CJyxcbiAgICAgICAgdGl0bGU6ICdEaXN0YW50IFdpdG5lc3MgU2lnaHRpbmcnLFxuICAgICAgICBzb3VyY2U6ICdTd29ybiBOaWdodCBXYXRjaG1hbicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1dhdGNobWFuIHNhdyBhIGRhcmsgYmx1ZSBzZWRhbiBuZWFyIHRoZSBwaWVyIGluIGZvZyBhdCAxMToyMCBQTTsgUm9zdG92YSBvd25zIGEgZGFyayBibHVlIHNlZGFuLCB0aG91Z2ggbm8gcGxhdGUgd2FzIHJlYWQuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAxNixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0FkbWlzc2libGUgZXlld2l0bmVzcyBhY2NvdW50LCBidXQgZm9nZ3kgY29uZGl0aW9ucyBhbmQgbm8gbGljZW5zZSBwbGF0ZSBsZWF2ZSBkb3VidC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19leDMnLFxuICAgICAgICBsYWJlbDogJ0VYLUMnLFxuICAgICAgICB0aXRsZTogJ0dhcmFnZSBHYXNvbGluZSBDYW4nLFxuICAgICAgICBzb3VyY2U6ICdXYXJyYW50IFNlYXJjaCBJbnZlbnRvcnknLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdJbnZlc3RpZ2F0b3JzIGZvdW5kIGEgc3RhbmRhcmQgMi1nYWxsb24gZ2FzIGNhbiBpbiBSb3N0b3ZhXHUyMDE5cyBob21lIGdhcmFnZSBhbG9uZ3NpZGUgYSBsYXdubW93ZXIuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAxNCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0FkbWlzc2libGUgcGh5c2ljYWwgaXRlbSwgdGhvdWdoIGNvbW1vbiBpbiBvcmRpbmFyeSBob3VzZWhvbGRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2V4NCcsXG4gICAgICAgIGxhYmVsOiAnRVgtRCcsXG4gICAgICAgIHRpdGxlOiAnUGllciBUcmFuc2Zvcm1lciBGYXVsdCBMb2cnLFxuICAgICAgICBzb3VyY2U6ICdDaXR5IFV0aWxpdHkgTWFpbnRlbmFuY2UgUmVjb3JkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRGVmZW5zZSBzdWJtaXRzIG9mZmljaWFsIHV0aWxpdHkgbG9ncyBzaG93aW5nIHR3byBlbGVjdHJpY2FsIGFyY2luZyBjb21wbGFpbnRzIG9uIFBpZXIgN1x1MjAxOXMgYWdpbmcgdHJhbnNmb3JtZXIgdGhhdCBzYW1lIHdlZWsuJyxcbiAgICAgICAgc2lkZTogJ2RlZmVuc2UnLFxuICAgICAgICB3ZWlnaHQ6IC0xNixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ1N0cm9uZyB2ZXJpZmllZCBkZWZlbnNlIGV2aWRlbmNlIG9mZmVyaW5nIGEgcGxhdXNpYmxlIGFjY2lkZW50YWwgY2F1c2UgZm9yIHRoZSBmaXJlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2V4NScsXG4gICAgICAgIGxhYmVsOiAnRVgtRScsXG4gICAgICAgIHRpdGxlOiAnV2FycmFudGxlc3MgUGhvbmUgVGV4dCBEdW1wJyxcbiAgICAgICAgc291cmNlOiAnRXhjbHVkZWQgXHUyMDE0IDR0aCBBbWVuZG1lbnQgVmlvbGF0aW9uJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRGV0ZWN0aXZlIGNvcGllZCBwcml2YXRlIG1lc3NhZ2VzIGZyb20gUm9zdG92YVx1MjAxOXMgbG9ja2VkIHBob25lIHdpdGhvdXQgYSB3YXJyYW50IG9yIGNvbnNlbnQuIEp1ZGdlIHJ1bGVkIGl0IHVubGF3ZnVsbHkgc2VpemVkLicsXG4gICAgICAgIHNpZGU6ICdpbmFkbWlzc2libGUnLFxuICAgICAgICB3ZWlnaHQ6IDAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogdHJ1ZSxcbiAgICAgICAgcnVsaW5nTm90ZTpcbiAgICAgICAgICAnSU5BRE1JU1NJQkxFIChFWENMVVNJT05BUlkgUlVMRSk6IEV2aWRlbmNlIHNlaXplZCB3aXRob3V0IGEgdmFsaWQgd2FycmFudCB2aW9sYXRlcyB0aGUgNHRoIEFtZW5kbWVudCBhbmQgbXVzdCBiZSByZWplY3RlZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19leDYnLFxuICAgICAgICBsYWJlbDogJ0VYLUYnLFxuICAgICAgICB0aXRsZTogJ0RvY2t3b3JrZXIgQ29mZmVlIFJ1bW9yJyxcbiAgICAgICAgc291cmNlOiAnVW52ZXJpZmllZCBIZWFyc2F5JyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQW4gdW5uYW1lZCBwaWVyIHdvcmtlciB0b2xkIGEgcmVwb3J0ZXIgdGhhdCBcImV2ZXJ5b25lIGtub3dzIEVsZW5hIHdhbnRlZCBvdXQgb2YgdGhhdCBsZWFzZS5cIicsXG4gICAgICAgIHNpZGU6ICdpbmFkbWlzc2libGUnLFxuICAgICAgICB3ZWlnaHQ6IDAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogdHJ1ZSxcbiAgICAgICAgcnVsaW5nTm90ZTpcbiAgICAgICAgICAnSU5BRE1JU1NJQkxFIEhFQVJTQVk6IFVudmVyaWZpZWQgdGhpcmQtcGFydHkgcnVtb3IgY2Fubm90IGJlIHVzZWQgdG8gY29udmljdC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGp1cm9yczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2oxJyxcbiAgICAgICAgbmFtZTogJ0FydGh1cicsXG4gICAgICAgIHJvbGU6ICdSZXRpcmVkIFRlYWNoZXInLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiAwLFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogODgsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0NpcmN1bXN0YW50aWFsIGNsdWVzIGFyZSBpbnRyaWd1aW5nLCBidXQgaXMgdGhlcmUgcmVhc29uYWJsZSBkb3VidD8nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ1RoZSBwcm9vZiBpcyBhaXJ0aWdodC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ1RoYXQgZmF1bHR5IGVsZWN0cmljYWwgdHJhbnNmb3JtZXIgY3JlYXRlcyBzZXJpb3VzIHJlYXNvbmFibGUgZG91YnQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajInLFxuICAgICAgICBuYW1lOiAnTWF5YScsXG4gICAgICAgIHJvbGU6ICdTdHJ1Y3R1cmFsIEVuZ2luZWVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMSxcbiAgICAgICAgaW5pdGlhbExlYW46ICdhY3F1aXQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDkwLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdBbiBhcmNpbmcgcGllciB0cmFuc2Zvcm1lciBjYW4gaWduaXRlIG9sZCB0aW1iZXIgZWFzaWx5LicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnQWxsIGRvdWJ0cyBhcmUgcmVzb2x2ZWQuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdOb3doZXJlIG5lYXIgOTAlIHByb29mXHUyMDE0SSBtdXN0IHZvdGUgTm90IEd1aWx0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqMycsXG4gICAgICAgIG5hbWU6ICdUb21hcycsXG4gICAgICAgIHJvbGU6ICdIYXJkd2FyZSBTaG9wa2VlcGVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMixcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDg2LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdFdmVyeW9uZSB3aXRoIGEgbGF3bm1vd2VyIG93bnMgYSBnYXMgY2FuLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnQ29uY2x1c2l2ZSBwcm9vZi4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ01heWJlIDUwLTUwLCB3aGljaCBpcyBOT1QgZW5vdWdoIGZvciBmZWxvbnkgYXJzb24hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajQnLFxuICAgICAgICBuYW1lOiAnQ2xhcmEnLFxuICAgICAgICByb2xlOiAnQ2xpbmljIE51cnNlJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNCxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDg4LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdXZSBjYW5ub3QgdXNlIHdhcnJhbnRsZXNzIHBob25lIHJlY29yZHNcdTIwMTRkdWUgcHJvY2VzcyBtYXR0ZXJzLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnQmV5b25kIGEgcmVhc29uYWJsZSBkb3VidC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ1RvbyBtYW55IHVuYW5zd2VyZWQgcXVlc3Rpb25zIGZvciBhIGNyaW1pbmFsIGNvbnZpY3Rpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajUnLFxuICAgICAgICBuYW1lOiAnVmljdG9yJyxcbiAgICAgICAgcm9sZTogJ1NlbmlvciBBY2NvdW50YW50JyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNSxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDkwLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdTdXNwaWNpb24gaXMgbm90IHByb29mIGJleW9uZCBhIHJlYXNvbmFibGUgZG91YnQuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdUaGUgbnVtYmVycyBwcm92ZSBndWlsdC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ1RoZSBzdGF0ZSBmYWlsZWQgdG8gbWVldCBpdHMgOTAlIGJ1cmRlbi4gTm90IEd1aWx0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqNicsXG4gICAgICAgIG5hbWU6ICdEZXZvbicsXG4gICAgICAgIHJvbGU6ICdDaXZpYyBTdHVkZW50JyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNixcbiAgICAgICAgaW5pdGlhbExlYW46ICdhY3F1aXQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDkwLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdDYXJlZnVsISBEbyBub3QgYXBwbHkgYSA1MSUgY2l2aWwgc3RhbmRhcmQgdG8gYSBjcmltaW5hbCBmZWxvbnkuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdUaHJlc2hvbGQgbWV0LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnUmVhc29uYWJsZSBkb3VidCByZW1haW5zXHUyMDE0d2UgbXVzdCBhY3F1aXQgKE5vdCBHdWlsdHkpLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNF90cmFuc2l0JyxcbiAgICBjYXNlTnVtYmVyOiAnQ1YtMjAyNi0yMTgnLFxuICAgIHRpdGxlOiAnUml2ZXJhIHYuIE1ldHJvIFRyYW5zaXQnLFxuICAgIGNoYXJnZTogJ0NpdmlsIE5lZ2xpZ2VuY2UgJiBTbGlwIEluanVyeScsXG4gICAgY291cnRUeXBlOiAnY2l2aWwnLFxuICAgIHJlcXVpcmVkU3RhbmRhcmQ6ICdwcmVwb25kZXJhbmNlJyxcbiAgICB0aHJlc2hvbGRQZXJjZW50OiA1MSxcbiAgICBiYXNlbGluZVByb29mOiA0MCxcbiAgICBjb3JyZWN0VmVyZGljdDogJ25vdF9saWFibGUnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnUGFzc2VuZ2VyIEx1aXMgUml2ZXJhIHNsaXBwZWQgd2hpbGUgYm9hcmRpbmcgQnVzICM0MiBhbmQgc3VlcyBNZXRybyBUcmFuc2l0IGZvciBuZWdsaWdlbmNlLCBjbGFpbWluZyB0aGUgc3RlcHMgd2VyZSBsZWZ0IHNsaWNrIHdpdGggb2lsLiBEZXRlcm1pbmUgd2hldGhlciB0aGUgcGxhaW50aWZmIG1lZXRzIHRoZSA+NTAlIGNpdmlsIFByZXBvbmRlcmFuY2Ugb2YgdGhlIEV2aWRlbmNlIHN0YW5kYXJkLicsXG4gICAgY2l2aWNzTGVzc29uOlxuICAgICAgJ0V2ZW4gdW5kZXIgdGhlIGxvd2VyID41MCUgY2l2aWwgYnVyZGVuIG9mIHByb29mLCB0aGUgcGxhaW50aWZmIHN0aWxsIGJlYXJzIHRoZSByZXNwb25zaWJpbGl0eSB0byBwcm92ZSBuZWdsaWdlbmNlLiBXaGVuIHZlcmlmaWVkIGRlZmVuc2UgZXZpZGVuY2Ugb3V0d2VpZ2hzIHRoZSBjbGFpbSwgdGhlIHByb3BlciB2ZXJkaWN0IGlzIE5vdCBMaWFibGUuJyxcbiAgICBleGhpYml0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0X2V4MScsXG4gICAgICAgIGxhYmVsOiAnRVgtQScsXG4gICAgICAgIHRpdGxlOiAnVXJnZW50IENhcmUgU3ByYWluIEJpbGwnLFxuICAgICAgICBzb3VyY2U6ICdDZXJ0aWZpZWQgTWVkaWNhbCBSZWNvcmQnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdIb3NwaXRhbCBpbnZvaWNlIGNvbmZpcm1pbmcgUml2ZXJhIHN1ZmZlcmVkIGEgc3ByYWluZWQgYW5rbGUgb24gdGhlIGFmdGVybm9vbiBvZiB0aGUgYnVzIHJpZGUuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAxNCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ1Byb3ZlcyBpbmp1cnkgb2NjdXJyZWQsIHRob3VnaCBub3Qgd2hldGhlciBNZXRybyBUcmFuc2l0IGNhdXNlZCBpdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9leDInLFxuICAgICAgICBsYWJlbDogJ0VYLUInLFxuICAgICAgICB0aXRsZTogJ1BsYWludGlmZiBTd29ybiBTdGF0ZW1lbnQnLFxuICAgICAgICBzb3VyY2U6ICdDcm9zcy1FeGFtaW5lZCBUZXN0aW1vbnknLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdSaXZlcmEgdGVzdGlmaWVzIGhlIGh1cnJpZWQgb250byB0aGUgYnVzIHdoaWxlIGNoZWNraW5nIGhpcyBwaG9uZSBhbmQgZmVsdCBoaXMgc25lYWtlciBzbGlwIG9uIHRoZSB0b3Agc3RlcC4nLFxuICAgICAgICBzaWRlOiAncHJvc2VjdXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDEwLFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnQWRtaXNzaWJsZSBmaXJzdGhhbmQgdGVzdGltb255LCB0aG91Z2ggaHVycnlpbmcgd2hpbGUgZGlzdHJhY3RlZCB3ZWFrZW5zIG5lZ2xpZ2VuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfZXgzJyxcbiAgICAgICAgbGFiZWw6ICdFWC1DJyxcbiAgICAgICAgdGl0bGU6ICdCdXMgSW50ZXJpb3IgRGFzaGNhbScsXG4gICAgICAgIHNvdXJjZTogJ1ZlcmlmaWVkIFRyYW5zaXQgVmlkZW8nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdIRCBkb29yd2F5IHZpZGVvIHNob3dzIGRyeSwgbm9uLXNsaXAgcmliYmVkIHJ1YmJlciB0cmVhZHMgd2l0aCB6ZXJvIG9pbCBzaGVlbiBhbmQgYSB5ZWxsb3cgY2F1dGlvbiBkZWNhbCBjbGVhcmx5IHZpc2libGUuJyxcbiAgICAgICAgc2lkZTogJ2RlZmVuc2UnLFxuICAgICAgICB3ZWlnaHQ6IC0yMixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0RpcmVjdCB2aWRlbyBldmlkZW5jZSBzdHJvbmdseSByZWZ1dGVzIHRoZSBjbGFpbSBvZiBhbiBvaWx5IGZsb29yLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0X2V4NCcsXG4gICAgICAgIGxhYmVsOiAnRVgtRCcsXG4gICAgICAgIHRpdGxlOiAnTW9ybmluZyBJbnNwZWN0aW9uIExvZycsXG4gICAgICAgIHNvdXJjZTogJ1NpZ25lZCBEZXBvdCBDaGVja2xpc3QnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdDZXJ0aWZpZWQgNjowMCBBTSBtZWNoYW5pYyBjaGVja2xpc3QgY29uZmlybWluZyBCdXMgIzQyIHBhc3NlZCBzdGVwLXRyZWFkIHNhZmV0eSBhbmQgY2xlYW5pbmcgaW5zcGVjdGlvbi4nLFxuICAgICAgICBzaWRlOiAnZGVmZW5zZScsXG4gICAgICAgIHdlaWdodDogLTEyLFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnVmVyaWZpZWQgbWFpbnRlbmFuY2UgcmVjb3JkcyBzaG93IHJlYXNvbmFibGUgY2FyZSBieSB0aGUgdHJhbnNpdCBhdXRob3JpdHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfZXg1JyxcbiAgICAgICAgbGFiZWw6ICdFWC1FJyxcbiAgICAgICAgdGl0bGU6ICdWaXJhbCBTb2NpYWwgTWVkaWEgQ2xpcCcsXG4gICAgICAgIHNvdXJjZTogJ1VuYXV0aGVudGljYXRlZCBQb3N0IChEaWZmZXJlbnQgQnVzKScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0EgcmFuZG9tIGNvbW11dGVyXHUyMDE5cyBwb3N0IGZyb20gNiBtb250aHMgYWdvIGNvbXBsYWluaW5nIGFib3V0IGEgd2V0IGZsb29yIG9uIGEgY29tcGxldGVseSBkaWZmZXJlbnQgcm91dGUuJyxcbiAgICAgICAgc2lkZTogJ2luYWRtaXNzaWJsZScsXG4gICAgICAgIHdlaWdodDogMCxcbiAgICAgICAgaW5hZG1pc3NpYmxlOiB0cnVlLFxuICAgICAgICBydWxpbmdOb3RlOlxuICAgICAgICAgICdJTkFETUlTU0lCTEUgLyBJUlJFTEVWQU5UOiBVbnZlcmlmaWVkIHBvc3RzIGFib3V0IG90aGVyIHJvdXRlcyBjYW5ub3QgcHJvdmUgbmVnbGlnZW5jZSBvbiBCdXMgIzQyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0X2V4NicsXG4gICAgICAgIGxhYmVsOiAnRVgtRicsXG4gICAgICAgIHRpdGxlOiAnQ291c2luXHUyMDE5cyBTZWNvbmRoYW5kIE5vdGUnLFxuICAgICAgICBzb3VyY2U6ICdJbmFkbWlzc2libGUgSGVhcnNheScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1JpdmVyYVx1MjAxOXMgY291c2luIHdyb3RlIGEgbm90ZSBzYXlpbmcgXCJzb21lb25lIGF0IHRoZSBidXMgc3RvcCB0b2xkIG1lIHRoZSBkcml2ZXIgbmV2ZXIgbW9wcy5cIicsXG4gICAgICAgIHNpZGU6ICdpbmFkbWlzc2libGUnLFxuICAgICAgICB3ZWlnaHQ6IDAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogdHJ1ZSxcbiAgICAgICAgcnVsaW5nTm90ZTpcbiAgICAgICAgICAnSU5BRE1JU1NJQkxFIEhFQVJTQVk6IE91dC1vZi1jb3VydCBzdGF0ZW1lbnRzIGZyb20gdW5pZGVudGlmaWVkIHNwZWFrZXJzIGFyZSBleGNsdWRlZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGp1cm9yczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2oxJyxcbiAgICAgICAgbmFtZTogJ0FydGh1cicsXG4gICAgICAgIHJvbGU6ICdSZXRpcmVkIFRlYWNoZXInLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiAwLFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogNTIsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0FuIGluanVyeSBhbG9uZSBkb2VzIG5vdCBwcm92ZSBuZWdsaWdlbmNlXHUyMDE0bGV0IHVzIGNoZWNrIHRoZSBidXMgdmlkZW8uJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdQbGFpbnRpZmYgY3Jvc3NlZCA1MCUuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdUaGUgZG9vcndheSB2aWRlbyBzaG93cyBkcnkgdHJlYWRzLiBNZXRybyBUcmFuc2l0IGlzIE5vdCBMaWFibGUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajInLFxuICAgICAgICBuYW1lOiAnTWF5YScsXG4gICAgICAgIHJvbGU6ICdTdHJ1Y3R1cmFsIEVuZ2luZWVyJyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogMSxcbiAgICAgICAgaW5pdGlhbExlYW46ICd1bmRlY2lkZWQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDU1LFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdTaG93IG1lIHRoZSBzdXJmYWNlIGNvbmRpdGlvbiBvZiB0aGUgYnVzIHN0ZXBzLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnTmVnbGlnZW5jZSBwcm92ZW4uJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdEcnkgcmliYmVkIHJ1YmJlciB0cmVhZHMgYW5kIGEgc2lnbmVkIHNhZmV0eSBsb2dcdTIwMTROb3QgTGlhYmxlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ozJyxcbiAgICAgICAgbmFtZTogJ1RvbWFzJyxcbiAgICAgICAgcm9sZTogJ0hhcmR3YXJlIFNob3BrZWVwZXInLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiAyLFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogNTIsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0kgZmVlbCBmb3IgaGlzIHNwcmFpbmVkIGFua2xlLCBidXQgd2FzIGl0IHRoZSBidXMgY29tcGFueVx1MjAxOXMgZmF1bHQ/JyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdNb3JlIGxpa2VseSB0aGFuIG5vdCBsaWFibGUuJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdTY2FsZSB0aXBzIGJlbG93IDUwJS4gTm90IExpYWJsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqNCcsXG4gICAgICAgIG5hbWU6ICdDbGFyYScsXG4gICAgICAgIHJvbGU6ICdDbGluaWMgTnVyc2UnLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiA0LFxuICAgICAgICBpbml0aWFsTGVhbjogJ2FmZmlybScsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogNTEsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0hlIGNsZWFybHkgc3ByYWluZWQgaGlzIGFua2xlXHUyMDE0bGV0IHVzIHNlZSBpZiB0aGUgdHJhbnNpdCBhdXRob3JpdHkgd2FzIG5lZ2xpZ2VudC4nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ0V2aWRlbmNlIGZhdm9ycyB0aGUgcGxhaW50aWZmLicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnTG9va2luZyBhdCB0aGUgdmlkZW8sIGl0IHdhcyBhbiB1bmZvcnR1bmF0ZSBhY2NpZGVudCwgbm90IG5lZ2xpZ2VuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajUnLFxuICAgICAgICBuYW1lOiAnVmljdG9yJyxcbiAgICAgICAgcm9sZTogJ1NlbmlvciBBY2NvdW50YW50JyxcbiAgICAgICAgcG9ydHJhaXRGcmFtZTogNSxcbiAgICAgICAgaW5pdGlhbExlYW46ICdhY3F1aXQnLFxuICAgICAgICBhZmZpcm1UaHJlc2hvbGQ6IDYwLFxuICAgICAgICBjb25jZXJuUXVvdGU6ICdUYXhwYXllcnMgc2hvdWxkIG5vdCBwYXkgdW5sZXNzIG5lZ2xpZ2VuY2UgaXMgYWN0dWFsbHkgcHJvdmVuID41MCUuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdMaWFiaWxpdHkgcHJvdmVuLicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnRGVmZW5zZSBldmlkZW5jZSBjbGVhcmx5IG91dHdlaWdocyB0aGUgY2xhaW0uIE5vdCBMaWFibGUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajYnLFxuICAgICAgICBuYW1lOiAnRGV2b24nLFxuICAgICAgICByb2xlOiAnQ2l2aWMgU3R1ZGVudCcsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDYsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA1MixcbiAgICAgICAgY29uY2VyblF1b3RlOiAnUGxhaW50aWZmIG11c3QgYmVhdCA1MCUgb24gdGhlIHNjYWxlIHRvIHdpbiBhIGNpdmlsIG5lZ2xpZ2VuY2Ugc3VpdC4nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ1ByZXBvbmRlcmFuY2UgbWV0LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnV2VsbCB1bmRlciA1MCVcdTIwMTR0aGUgcHJvcGVyIGNpdmlsIHZlcmRpY3QgaXMgTm90IExpYWJsZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzVfZm9yZ2VyeScsXG4gICAgY2FzZU51bWJlcjogJ0NSLTIwMjYtMDg4JyxcbiAgICB0aXRsZTogJ1N0YXRlIHYuIEp1bGlhbiBNZXJjZXInLFxuICAgIGNoYXJnZTogJ0ZlbG9ueSBBcnQgRm9yZ2VyeSAmIFdpcmUgRnJhdWQnLFxuICAgIGNvdXJ0VHlwZTogJ2NyaW1pbmFsJyxcbiAgICByZXF1aXJlZFN0YW5kYXJkOiAnYmV5b25kX3JlYXNvbmFibGVfZG91YnQnLFxuICAgIHRocmVzaG9sZFBlcmNlbnQ6IDkwLFxuICAgIGJhc2VsaW5lUHJvb2Y6IDE4LFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnZ3VpbHR5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1Jlc3RvcmVyIEp1bGlhbiBNZXJjZXIgc29sZCBhIHB1cnBvcnRlZCAxOHRoLWNlbnR1cnkgb2lsIHBhaW50aW5nIHRvIHRoZSBDaXZpYyBNdXNldW0gZm9yICQyNDAsMDAwLiBQcm9zZWN1dG9ycyBjaGFyZ2UgaGltIHdpdGggZmVsb255IGZvcmdlcnkgYW5kIHdpcmUgZnJhdWQuIEZpbHRlciBvdXQgdHdvIHRhaW50ZWQgZXhoaWJpdHMsIHdlaWdoIHRoZSB2ZXJpZmllZCBzY2llbmNlIGFuZCBiYW5rIHJlY29yZHMsIGFuZCBwZXJzdWFkZSB0d28gc3R1YmJvcm4ganVyb3JzIScsXG4gICAgY2l2aWNzTGVzc29uOlxuICAgICAgJ0R1ZSBQcm9jZXNzIGRlbWFuZHMgZXhjbHVkaW5nIGlsbGVnYWxseSBvYnRhaW5lZCBldmlkZW5jZSBBTkQgaGVhcnNheVx1MjAxNHlldCB3aGVuIGxhd2Z1bCB3YXJyYW50cywgZm9yZW5zaWMgc2NpZW5jZSwgYW5kIGZpbmFuY2lhbCByZWNvcmRzIHVuaXRlIGFib3ZlIDkwJSwgYSB1bmFuaW1vdXMganVyeSB1cGhvbGRzIGp1c3RpY2UuJyxcbiAgICBleGhpYml0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M1X2V4MScsXG4gICAgICAgIGxhYmVsOiAnRVgtQScsXG4gICAgICAgIHRpdGxlOiAnUGlnbWVudCBNYXNzIFNwZWN0cm9tZXRyeScsXG4gICAgICAgIHNvdXJjZTogJ011c2V1bSBDb25zZXJ2YXRpb24gTGFiJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQ2hlbWljYWwgYW5hbHlzaXMgZGV0ZWN0cyBzeW50aGV0aWMgdGl0YW5pdW0gd2hpdGUgcGlnbWVudCBpbnZlbnRlZCBpbiAxOTIxIGJlbmVhdGggdGhlIGNhbnZhc1x1MjAxOXMgXCIxNzgwXCIgdmFybmlzaCBsYXllci4nLFxuICAgICAgICBzaWRlOiAncHJvc2VjdXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDI0LFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnUGVlci1yZXZpZXdlZCBsYWJvcmF0b3J5IGNoZW1pY2FsIGRhdGluZyBpcyBkZWNpc2l2ZSBwaHlzaWNhbCBldmlkZW5jZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNV9leDInLFxuICAgICAgICBsYWJlbDogJ0VYLUInLFxuICAgICAgICB0aXRsZTogJ1N1YnBvZW5hZWQgQmFuayBXaXJlIFRyYWNlJyxcbiAgICAgICAgc291cmNlOiAnRmVkZXJhbCBGaW5hbmNpYWwgUmVjb3JkcycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1ZlcmlmaWVkIHdpcmUgdHJhbnNmZXIgcm91dGVzIHRoZSBtdXNldW1cdTIwMTlzICQyNDAsMDAwIGRpcmVjdGx5IGludG8gTWVyY2VyXHUyMDE5cyBwcml2YXRlIG9mZnNob3JlIHNoZWxsIGFjY291bnQgd2l0aGluIDQgaG91cnMuJyxcbiAgICAgICAgc2lkZTogJ3Byb3NlY3V0aW9uJyxcbiAgICAgICAgd2VpZ2h0OiAyMixcbiAgICAgICAgaW5hZG1pc3NpYmxlOiBmYWxzZSxcbiAgICAgICAgcnVsaW5nTm90ZTogJ0F1dGhlbnRpY2F0ZWQgYmFua2luZyByZWNvcmRzIGVzdGFibGlzaCBpbnRlbnRpb25hbCB3aXJlIGZyYXVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2V4MycsXG4gICAgICAgIGxhYmVsOiAnRVgtQycsXG4gICAgICAgIHRpdGxlOiAnV2FycmFudCBTdHVkaW8gU2VpenVyZScsXG4gICAgICAgIHNvdXJjZTogJ0V4ZWN1dGVkIEp1ZGljaWFsIFdhcnJhbnQnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdMYXdmdWwgc3R1ZGlvIHNlYXJjaCB1bmNvdmVyZWQgdHJhY2luZyBncmlkcywgYXJ0aWZpY2lhbCBjcmFxdWVsdXJlIGNoZW1pY2FscywgYW5kIHByYWN0aWNlIGRyYWZ0cyBvZiB0aGUgZm9yZ2VkIHNpZ25hdHVyZS4nLFxuICAgICAgICBzaWRlOiAncHJvc2VjdXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDIyLFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnUGh5c2ljYWwgdG9vbHMgb2YgZm9yZ2VyeSBzZWl6ZWQgdW5kZXIgYSB2YWxpZCB3YXJyYW50IGNhcnJ5IGltbWVuc2Ugd2VpZ2h0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2V4NCcsXG4gICAgICAgIGxhYmVsOiAnRVgtRCcsXG4gICAgICAgIHRpdGxlOiAnSGFuZHdyaXRpbmcgRXhwZXJ0IEFuYWx5c2lzJyxcbiAgICAgICAgc291cmNlOiAnRm9yZW5zaWMgRG9jdW1lbnQgRXhhbWluZXInLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdDZXJ0aWZpZWQgZXhhbWluZXIgbWF0Y2hlZCBwZW4tcHJlc3N1cmUgbG9vcHMgb24gdGhlIHByb3ZlbmFuY2UgY2VydGlmaWNhdGUgZGlyZWN0bHkgdG8gTWVyY2VyXHUyMDE5cyBzdHVkaW8gbGVkZ2VyLicsXG4gICAgICAgIHNpZGU6ICdwcm9zZWN1dGlvbicsXG4gICAgICAgIHdlaWdodDogMTQsXG4gICAgICAgIGluYWRtaXNzaWJsZTogZmFsc2UsXG4gICAgICAgIHJ1bGluZ05vdGU6ICdRdWFsaWZpZWQgZXhwZXJ0IHRlc3RpbW9ueSBzdXBwb3J0cyB0aGUgZm9yZ2VyeSBjaGFyZ2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzVfZXg1JyxcbiAgICAgICAgbGFiZWw6ICdFWC1FJyxcbiAgICAgICAgdGl0bGU6ICdHYWxsZXJ5IENoYXJhY3RlciBMZXR0ZXInLFxuICAgICAgICBzb3VyY2U6ICdEZWZlbnNlIENoYXJhY3RlciBXaXRuZXNzJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQSBmb3JtZXIgY29sbGVhZ3VlIHRlc3RpZmllcyBNZXJjZXIgcHJldmlvdXNseSByZXN0b3JlZCB0aHJlZSBnZW51aW5lIHdhdGVyY29sb3JzIGhvbmVzdGx5IGluIDIwMTkuJyxcbiAgICAgICAgc2lkZTogJ2RlZmVuc2UnLFxuICAgICAgICB3ZWlnaHQ6IC02LFxuICAgICAgICBpbmFkbWlzc2libGU6IGZhbHNlLFxuICAgICAgICBydWxpbmdOb3RlOiAnQWRtaXNzaWJsZSBjaGFyYWN0ZXIgdGVzdGltb255LCB0aG91Z2ggcGFzdCBob25lc3Qgd29yayBkb2VzIG5vdCB1bmRvIHBoeXNpY2FsIGZvcmdlcnkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzVfZXg2JyxcbiAgICAgICAgbGFiZWw6ICdFWC1GJyxcbiAgICAgICAgdGl0bGU6ICdXYXJyYW50bGVzcyBEZXNrIFBob3RvJyxcbiAgICAgICAgc291cmNlOiAnRXhjbHVkZWQgXHUyMDE0IFVubGF3ZnVsIFNlYXJjaCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0EgcHJpdmF0ZSBzZWN1cml0eSBndWFyZCBicm9rZSBpbnRvIE1lcmNlclx1MjAxOXMgbG9ja2VkIGRlc2sgZHJhd2VyIHdpdGhvdXQgYSB3YXJyYW50IGFuZCBzbmFwcGVkIGEgYmx1cnJ5IHBob25lIHBob3RvLicsXG4gICAgICAgIHNpZGU6ICdpbmFkbWlzc2libGUnLFxuICAgICAgICB3ZWlnaHQ6IDAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogdHJ1ZSxcbiAgICAgICAgcnVsaW5nTm90ZTpcbiAgICAgICAgICAnSU5BRE1JU1NJQkxFOiBVbmxhd2Z1bGx5IG9idGFpbmVkIGV2aWRlbmNlIG11c3QgYmUgZXhjbHVkZWQgdG8gcHJvdGVjdCBjb25zdGl0dXRpb25hbCBkdWUgcHJvY2Vzcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNV9leDcnLFxuICAgICAgICBsYWJlbDogJ0VYLUcnLFxuICAgICAgICB0aXRsZTogJ0F1Y3Rpb24gSG91c2UgR29zc2lwJyxcbiAgICAgICAgc291cmNlOiAnVW52ZXJpZmllZCBIZWFyc2F5JyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQW4gYW5vbnltb3VzIGJpZGRlciB3aGlzcGVyZWQgdG8gYSBjbGVyayB0aGF0IFwiTWVyY2VyIGJyYWdnZWQgYXQgYSBnYWxhIGFib3V0IGZvb2xpbmcgbXVzZXVtcy5cIicsXG4gICAgICAgIHNpZGU6ICdpbmFkbWlzc2libGUnLFxuICAgICAgICB3ZWlnaHQ6IDAsXG4gICAgICAgIGluYWRtaXNzaWJsZTogdHJ1ZSxcbiAgICAgICAgcnVsaW5nTm90ZTpcbiAgICAgICAgICAnSU5BRE1JU1NJQkxFIEhFQVJTQVk6IFVuc3dvcm4gYW5vbnltb3VzIGdvc3NpcCBtdXN0IGJlIHN0YW1wZWQgaW5hZG1pc3NpYmxlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAganVyb3JzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnajEnLFxuICAgICAgICBuYW1lOiAnQXJ0aHVyJyxcbiAgICAgICAgcm9sZTogJ1JldGlyZWQgVGVhY2hlcicsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDAsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4NCxcbiAgICAgICAgY29uY2VyblF1b3RlOiAnQXJ0IGhpc3RvcnkgaXMgc3VidGxlXHUyMDE0d2UgbmVlZCBoYXJkIHByb29mIG9mIGludGVudGlvbmFsIGZyYXVkLicsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnVGhlIGZvcmdlZCBkcmFmdHMgYW5kIG1vZGVybiBwaWdtZW50IHByb3ZlIGd1aWx0IGJleW9uZCBkb3VidC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ0tlZXAgd2VpZ2hpbmcgdGhlIHZlcmlmaWVkIGV4aGliaXRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2oyJyxcbiAgICAgICAgbmFtZTogJ01heWEnLFxuICAgICAgICByb2xlOiAnU3RydWN0dXJhbCBFbmdpbmVlcicsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDEsXG4gICAgICAgIGluaXRpYWxMZWFuOiAnYWNxdWl0JyxcbiAgICAgICAga2V5RXhoaWJpdElkOiAnYzVfZXgxJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4NixcbiAgICAgICAgY29uY2VyblF1b3RlOiAnU3R1YmJvcm4gaG9sZG91dDogU2hvdyBtZSBjaGVtaWNhbCBwcm9vZiB0aGUgcGFpbnRpbmcgaXRzZWxmIGlzIG1vZGVybiEnLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJzE5MjEgdGl0YW5pdW0gd2hpdGUgdW5kZXIgXCIxNzgwXCIgdmFybmlzaFx1MjAxNHNjaWVudGlmaWMgcHJvb2YgcG9zaXRpdmUhJyxcbiAgICAgICAgc2tlcHRpY2FsUXVvdGU6ICdJIG5lZWQgbGFiIHNwZWN0cm9tZXRyeSBvbiB0aGUgc2NhbGUgYmVmb3JlIEkgYnVkZ2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnajMnLFxuICAgICAgICBuYW1lOiAnVG9tYXMnLFxuICAgICAgICByb2xlOiAnSGFyZHdhcmUgU2hvcGtlZXBlcicsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDIsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4MixcbiAgICAgICAgY29uY2VyblF1b3RlOiAnRGlzY2FyZCB0aGUgZ29zc2lwIGFuZCB3YXJyYW50bGVzcyBwaG90b3NcdTIwMTRzdGljayB0byBsYXdmdWwgcHJvb2YuJyxcbiAgICAgICAgY29udmluY2VkUXVvdGU6ICdDYXVnaHQgcmVkLWhhbmRlZCB3aXRoIGxhd2Z1bCB3YXJyYW50cy4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ05vdCBxdWl0ZSBwYXN0IHJlYXNvbmFibGUgZG91YnQgeWV0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2o0JyxcbiAgICAgICAgbmFtZTogJ0NsYXJhJyxcbiAgICAgICAgcm9sZTogJ0NsaW5pYyBOdXJzZScsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDQsXG4gICAgICAgIGluaXRpYWxMZWFuOiAndW5kZWNpZGVkJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4NCxcbiAgICAgICAgY29uY2VyblF1b3RlOiAnTWFrZSBzdXJlIGV2ZXJ5IGV4aGliaXQgd2UgcmVseSBvbiByZXNwZWN0cyBkdWUgcHJvY2Vzcy4nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ0xhd2Z1bCwgdGhvcm91Z2gsIGFuZCBiZXlvbmQgYSByZWFzb25hYmxlIGRvdWJ0LicsXG4gICAgICAgIHNrZXB0aWNhbFF1b3RlOiAnV2Ugc3RpbGwgbmVlZCBtb3JlIHZlcmlmaWVkIGV2aWRlbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2o1JyxcbiAgICAgICAgbmFtZTogJ1ZpY3RvcicsXG4gICAgICAgIHJvbGU6ICdTZW5pb3IgQWNjb3VudGFudCcsXG4gICAgICAgIHBvcnRyYWl0RnJhbWU6IDUsXG4gICAgICAgIGluaXRpYWxMZWFuOiAnYWNxdWl0JyxcbiAgICAgICAga2V5RXhoaWJpdElkOiAnYzVfZXgyJyxcbiAgICAgICAgYWZmaXJtVGhyZXNob2xkOiA4OCxcbiAgICAgICAgY29uY2VyblF1b3RlOiAnU3R1YmJvcm4gaG9sZG91dDogRm9sbG93IHRoZSBtb25leVx1MjAxNHdoZXJlIGRpZCB0aGUgJDI0MCwwMDAgd2lyZSBnbz8nLFxuICAgICAgICBjb252aW5jZWRRdW90ZTogJ0FuIG9mZnNob3JlIHNoZWxsIHRyYW5zZmVyIGluIDQgaG91cnMgcHJvdmVzIGRlbGliZXJhdGUgd2lyZSBmcmF1ZC4nLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ1B1dCB0aGUgc3VicG9lbmFlZCBiYW5rIHdpcmUgdHJhY2Ugb24gdGhlIHNjYWxlIGZpcnN0IScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2o2JyxcbiAgICAgICAgbmFtZTogJ0Rldm9uJyxcbiAgICAgICAgcm9sZTogJ0NpdmljIFN0dWRlbnQnLFxuICAgICAgICBwb3J0cmFpdEZyYW1lOiA2LFxuICAgICAgICBpbml0aWFsTGVhbjogJ3VuZGVjaWRlZCcsXG4gICAgICAgIGFmZmlybVRocmVzaG9sZDogODgsXG4gICAgICAgIGNvbmNlcm5RdW90ZTogJ0ZpbmFsIGNyaW1pbmFsIHRyaWFsOiBcdTIyNjU5MCUgcHJvb2YgYW5kIDYvNiB1bmFuaW1vdXMgY29uc2Vuc3VzIScsXG4gICAgICAgIGNvbnZpbmNlZFF1b3RlOiAnQWxsIDYganVyb3JzIHVuaXRlZCBhYm92ZSA5MCVcdTIwMTRyZWFkeSBmb3IgdGhlIHZlcmRpY3QgZm9ybSEnLFxuICAgICAgICBza2VwdGljYWxRdW90ZTogJ05vdCB5ZXQgYXQgOTAlIHByb29mLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBEZWxpYmVyYXRpb25TY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9EZWxpYmVyYXRpb25TY2VuZSc7XG5pbXBvcnQgeyBDb3VydEF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQnVyZGVuU3RhbmRhcmQsXG4gIENhc2VEYXRhLFxuICBDYXNlUmVzdWx0LFxuICBFeGhpYml0RGF0YSxcbiAgRXhoaWJpdFBsYWNlbWVudCxcbiAgSnVyb3JEYXRhLFxuICBQZXJzaXN0ZW50UmVjb3JkLFxuICBWZXJkaWN0Q2hvaWNlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBDb3VydHJvb21VSSB7XG4gIHByaXZhdGUgYnVzOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgc2NlbmU6IERlbGliZXJhdGlvblNjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBDb3VydEF1ZGlvO1xuICBwcml2YXRlIG9uU2F2ZVJlY29yZDogKHJlcDogbnVtYmVyLCBwZXJmZWN0Q291bnQ6IG51bWJlcikgPT4gdm9pZDtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZVJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1yZWNvcmQnKSE7XG5cbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSBjb3VydEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvdXJ0LWJhZGdlJykhO1xuICBwcml2YXRlIGNhc2VUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLXRpdGxlJykhO1xuICBwcml2YXRlIGNhc2VDaGFyZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1jaGFyZ2UnKSE7XG4gIHByaXZhdGUgaHVkQ2FzZU51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZS1udW0nKSE7XG4gIHByaXZhdGUgaHVkUmVwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXAnKSE7XG4gIHByaXZhdGUgYnRuQnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJyaWVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcHJvb2ZWYWx1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi12YWx1ZScpITtcbiAgcHJpdmF0ZSBwcm9vZkZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvb2YtZmlsbCcpITtcbiAgcHJpdmF0ZSBwcm9vZlRocmVzaG9sZFBpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi10aHJlc2hvbGQtcGluJykhO1xuICBwcml2YXRlIHByb29mVGhyZXNob2xkVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLXRocmVzaG9sZC10YWcnKSE7XG4gIHByaXZhdGUgc3RhbmRhcmRQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YW5kYXJkLXBpbGwnKSE7XG4gIHByaXZhdGUgaGludEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWJhbm5lcicpITtcblxuICBwcml2YXRlIGRvc3NpZXJJZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb3NzaWVyLWlkJykhO1xuICBwcml2YXRlIGRvc3NpZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb3NzaWVyLXRpdGxlJykhO1xuICBwcml2YXRlIGRvc3NpZXJTb3VyY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9zc2llci1zb3VyY2UnKSE7XG4gIHByaXZhdGUgZG9zc2llckJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9zc2llci1ib2R5JykhO1xuICBwcml2YXRlIGRvc3NpZXJBY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rvc3NpZXItYWN0aW9ucycpITtcbiAgcHJpdmF0ZSBidG5XZWlnaFByb3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdlaWdoLXByb3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XZWlnaERlZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2VpZ2gtZGVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVqZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZWplY3QnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldEV4aGliaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LWV4aGliaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGp1cm9yU3VtbWFyeUNoaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnanVyb3Itc3VtbWFyeS1jaGlwJykhO1xuICBwcml2YXRlIGJ0bk9wZW5WZXJkaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcGVuLXZlcmRpY3QnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBNb2RhbHNcbiAgcHJpdmF0ZSB2ZXJkaWN0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0TW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LW1vZGFsLXRpdGxlJykhO1xuICBwcml2YXRlIHZlcmRpY3RDaG9pY2VzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1jaG9pY2VzJykhO1xuICBwcml2YXRlIHN0YW5kYXJkQ2hvaWNlc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YW5kYXJkLWNob2ljZXMnKSE7XG4gIHByaXZhdGUgdmVyZGljdFBvbGxOb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZlcmRpY3QtcG9sbC1ub3RlJykhO1xuICBwcml2YXRlIGJ0bkNhbmNlbFZlcmRpY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhbmNlbC12ZXJkaWN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VibWl0VmVyZGljdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VibWl0LXZlcmRpY3QnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJyaWVmTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtbW9kYWwnKSE7XG4gIHByaXZhdGUgYnJpZWZUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZi10aXRsZScpITtcbiAgcHJpdmF0ZSBicmllZk1ldGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtbWV0YScpITtcbiAgcHJpdmF0ZSBicmllZlN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBicmllZlJ1bGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLXJ1bGVzJykhO1xuICBwcml2YXRlIGJ0bkNsb3NlQnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWJyaWVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBydWxpbmdNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxpbmctbW9kYWwnKSE7XG4gIHByaXZhdGUgcnVsaW5nU3RhbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncnVsaW5nLXN0YW1wJykhO1xuICBwcml2YXRlIHJ1bGluZ1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGluZy10aXRsZScpITtcbiAgcHJpdmF0ZSBydWxpbmdEZWx0YSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxpbmctZGVsdGEnKSE7XG4gIHByaXZhdGUgcnVsaW5nRmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncnVsaW5nLWZlZWRiYWNrJykhO1xuICBwcml2YXRlIHJ1bGluZ0NpdmljcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxpbmctY2l2aWNzJykhO1xuICBwcml2YXRlIGJ0bk5leHRDYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWNhc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIHN1bW1hcnlTdGFtcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN0YW1wJykhO1xuICBwcml2YXRlIHN1bW1hcnlTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdWInKSE7XG4gIHByaXZhdGUgc3VtbWFyeUxlZGdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWxlZGdlcicpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U3RhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdGF0cycpITtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZFN0YW5kYXJkOiBCdXJkZW5TdGFuZGFyZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkVmVyZGljdDogVmVyZGljdENob2ljZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpbnRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgYnVzOiBFdmVudEVtaXR0ZXIsXG4gICAgc2NlbmU6IERlbGliZXJhdGlvblNjZW5lLFxuICAgIGF1ZGlvOiBDb3VydEF1ZGlvLFxuICAgIG9uU2F2ZVJlY29yZDogKHJlcDogbnVtYmVyLCBwZXJmZWN0Q291bnQ6IG51bWJlcikgPT4gdm9pZFxuICApIHtcbiAgICB0aGlzLmJ1cyA9IGJ1cztcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25TYXZlUmVjb3JkID0gb25TYXZlUmVjb3JkO1xuXG4gICAgLy8gR2F0ZSBzdGFydCBidXR0b24gdW50aWwgc2NlbmUtcmVhZHlcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gdHJ1ZTtcbiAgICB0aGlzLmJpbmREb21FdmVudHMoKTtcbiAgICB0aGlzLmJpbmRCdXNFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UmVjb3JkKHJlY29yZDogUGVyc2lzdGVudFJlY29yZCk6IHZvaWQge1xuICAgIGlmIChyZWNvcmQuc2Vzc2lvbnNDb21wbGV0ZWQgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlUmVjb3JkLnRleHRDb250ZW50ID0gYEJlc3QgRm9yZXBlcnNvbiBTdGFuZGluZzogJHtyZWNvcmQuYmVzdFJlcHV0YXRpb259LzEwMCBcdTIwMjIgU2Vzc2lvbnMgQ29tcGxldGVkOiAke3JlY29yZC5zZXNzaW9uc0NvbXBsZXRlZH1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlUmVjb3JkLnRleHRDb250ZW50ID0gJzUgQWx0ZXJuYXRpbmcgQ3JpbWluYWwgJiBDaXZpbCBDYXNlcyBcdTIwMjIgRHJhZyBvciBDbGljayBFdmlkZW5jZSBGb2xkZXJzJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmREb21FdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRHYW1lID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdTZXNzaW9uKCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgc3RhcnRHYW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoXG4gICAgICAgICF0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpICYmXG4gICAgICAgIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKVxuICAgICAgKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhcnRHYW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5CcmllZi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXInKTtcbiAgICAgIHRoaXMub3BlbkJyaWVmTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2xvc2VCcmllZi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYnJpZWZNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuV2VpZ2hQcm9zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgZXggPSB0aGlzLnNjZW5lLmdldFNlbGVjdGVkRXhoaWJpdCgpO1xuICAgICAgaWYgKGV4KSB0aGlzLnNjZW5lLnBsYWNlRXhoaWJpdChleC5pZCwgJ3Byb3NlY3V0aW9uJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bldlaWdoRGVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgZXggPSB0aGlzLnNjZW5lLmdldFNlbGVjdGVkRXhoaWJpdCgpO1xuICAgICAgaWYgKGV4KSB0aGlzLnNjZW5lLnBsYWNlRXhoaWJpdChleC5pZCwgJ2RlZmVuc2UnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVqZWN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgZXggPSB0aGlzLnNjZW5lLmdldFNlbGVjdGVkRXhoaWJpdCgpO1xuICAgICAgaWYgKGV4KSB0aGlzLnNjZW5lLnBsYWNlRXhoaWJpdChleC5pZCwgJ3JlamVjdGVkJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0RXhoaWJpdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IGV4ID0gdGhpcy5zY2VuZS5nZXRTZWxlY3RlZEV4aGliaXQoKTtcbiAgICAgIGlmIChleCkgdGhpcy5zY2VuZS5wbGFjZUV4aGliaXQoZXguaWQsICd0YWJsZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5PcGVuVmVyZGljdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub3BlblZlcmRpY3RNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DYW5jZWxWZXJkaWN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy52ZXJkaWN0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YW5kYXJkQ2hvaWNlc0VsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2hvaWNlLWNhcmQnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkU3RhbmRhcmQgPSBidG4uZGF0YXNldC5zdGFuZGFyZCBhcyBCdXJkZW5TdGFuZGFyZDtcbiAgICAgICAgdGhpcy5zdGFuZGFyZENob2ljZXNFbFxuICAgICAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcuY2hvaWNlLWNhcmQnKVxuICAgICAgICAgIC5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYiA9PT0gYnRuKSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VibWl0VmVyZGljdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zZWxlY3RlZFN0YW5kYXJkIHx8ICF0aGlzLnNlbGVjdGVkVmVyZGljdCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dhcm5pbmcnKTtcbiAgICAgICAgdGhpcy52ZXJkaWN0UG9sbE5vdGUudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdQbGVhc2Ugc2VsZWN0IEJPVEggdGhlIGxlZ2FsIGJ1cmRlbiBvZiBwcm9vZiBzdGFuZGFyZCBhbmQgYSB2ZXJkaWN0IGJlZm9yZSBzdGFtcGluZy4nO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLnZlcmRpY3RNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMuc2NlbmUuc3VibWl0VmVyZGljdCh0aGlzLnNlbGVjdGVkVmVyZGljdCwgdGhpcy5zZWxlY3RlZFN0YW5kYXJkKTtcbiAgICAgIHRoaXMub3BlblJ1bGluZ01vZGFsKHJlc3VsdCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRDYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcicpO1xuICAgICAgdGhpcy5ydWxpbmdNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NlbmUuYWR2YW5jZUFmdGVyUnVsaW5nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dhdmVsJyk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3U2Vzc2lvbigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQnVzRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzLm9uKCdzY2VuZS1yZWFkeScsICgpID0+IHtcbiAgICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKFxuICAgICAgJ2Nhc2UtbG9hZGVkJyxcbiAgICAgIChwYXlsb2FkOiB7XG4gICAgICAgIGNhc2VEYXRhOiBDYXNlRGF0YTtcbiAgICAgICAgY2FzZUluZGV4OiBudW1iZXI7XG4gICAgICAgIHRvdGFsQ2FzZXM6IG51bWJlcjtcbiAgICAgICAgcmVwdXRhdGlvbjogbnVtYmVyO1xuICAgICAgfSkgPT4ge1xuICAgICAgICBjb25zdCB7IGNhc2VEYXRhLCBjYXNlSW5kZXgsIHRvdGFsQ2FzZXMsIHJlcHV0YXRpb24gfSA9IHBheWxvYWQ7XG4gICAgICAgIGNvbnN0IGlzQ3JpbSA9IGNhc2VEYXRhLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJztcbiAgICAgICAgdGhpcy5jb3VydEJhZGdlLnRleHRDb250ZW50ID0gaXNDcmltID8gJ0NSSU1JTkFMIFRSSUFMJyA6ICdDSVZJTCBESVNQVVRFJztcbiAgICAgICAgdGhpcy5jb3VydEJhZGdlLmNsYXNzTmFtZSA9IGBjb3VydC1iYWRnZSAke2lzQ3JpbSA/ICdjcmltaW5hbCcgOiAnY2l2aWwnfWA7XG4gICAgICAgIHRoaXMuY2FzZVRpdGxlLnRleHRDb250ZW50ID0gYCR7Y2FzZURhdGEuY2FzZU51bWJlcn06ICR7Y2FzZURhdGEudGl0bGV9YDtcbiAgICAgICAgdGhpcy5jYXNlQ2hhcmdlLnRleHRDb250ZW50ID0gY2FzZURhdGEuY2hhcmdlO1xuICAgICAgICB0aGlzLmh1ZENhc2VOdW0udGV4dENvbnRlbnQgPSBgJHtjYXNlSW5kZXggKyAxfS8ke3RvdGFsQ2FzZXN9YDtcbiAgICAgICAgdGhpcy5odWRSZXAudGV4dENvbnRlbnQgPSBTdHJpbmcocmVwdXRhdGlvbik7XG5cbiAgICAgICAgdGhpcy5wcm9vZlRocmVzaG9sZFBpbi5zdHlsZS5sZWZ0ID0gYCR7Y2FzZURhdGEudGhyZXNob2xkUGVyY2VudH0lYDtcbiAgICAgICAgdGhpcy5wcm9vZlRocmVzaG9sZFRhZy50ZXh0Q29udGVudCA9IGlzQ3JpbSA/ICc5MCUgRE9VQlQnIDogJzUxJSBQUkVQT05ERVJBTkNFJztcbiAgICAgICAgdGhpcy5wcm9vZlRocmVzaG9sZFRhZy5jbGFzc05hbWUgPSBgcHJvb2YtdGhyZXNob2xkLXRhZyAke2lzQ3JpbSA/ICcnIDogJ2NpdmlsJ31gO1xuICAgICAgICB0aGlzLnN0YW5kYXJkUGlsbC5pbm5lckhUTUwgPSBpc0NyaW1cbiAgICAgICAgICA/ICdCZXlvbmQgYSBSZWFzb25hYmxlIERvdWJ0PGJyLz5VbmFuaW1vdXMgKDYvNiknXG4gICAgICAgICAgOiAnUHJlcG9uZGVyYW5jZSBvZiBFdmlkZW5jZTxici8+TWFqb3JpdHkgKFx1MjI2NTQvNiknO1xuXG4gICAgICAgIHRoaXMuYnRuV2VpZ2hQcm9zLnRleHRDb250ZW50ID0gaXNDcmltID8gJ1dlaWdoIGZvciBQcm9zZWN1dGlvbicgOiAnV2VpZ2ggZm9yIFBsYWludGlmZic7XG5cbiAgICAgICAgLy8gQ2FzZSAxIGd1aWRlZCBvbmJvYXJkaW5nIHRpcFxuICAgICAgICBpZiAoY2FzZUluZGV4ID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5zaG93SGludChcbiAgICAgICAgICAgICdUaXA6IERyYWcgb3IgY2xpY2sgZm9sZGVycyB0byB3ZWlnaCB2ZXJpZmllZCBldmlkZW5jZSBvbiB0aGUgQnJhc3MgU2NhbGUsIGFuZCBzdGFtcCBIZWFyc2F5IGludG8gdGhlIENyaW1zb24gVHJheS4nLFxuICAgICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgICA4NTAwXG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dIaW50KFxuICAgICAgICAgICAgaXNDcmltXG4gICAgICAgICAgICAgID8gYENyaW1pbmFsIFRyaWFsIGNvbnZlbmVkOiBSZXF1aXJlcyBcdTIyNjU5MCUgcHJvb2YgYW5kIGEgdW5hbmltb3VzIDYvNiBqdXJ5IHRvIGNvbnZpY3QuYFxuICAgICAgICAgICAgICA6IGBDaXZpbCBEaXNwdXRlIGNvbnZlbmVkOiBSZXF1aXJlcyA+NTAlIHByb29mIGFuZCBhIG1ham9yaXR5IChcdTIyNjU0LzYpIGp1cnkgdG8gZmluZCBsaWFibGUuYCxcbiAgICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgICAgNjAwMFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5idXMub24oXG4gICAgICAnZXhoaWJpdC1zZWxlY3RlZCcsXG4gICAgICAocGF5bG9hZDogeyBleGhpYml0OiBFeGhpYml0RGF0YSB8IG51bGw7IHBsYWNlbWVudDogRXhoaWJpdFBsYWNlbWVudCB9KSA9PiB7XG4gICAgICAgIGNvbnN0IHsgZXhoaWJpdCwgcGxhY2VtZW50IH0gPSBwYXlsb2FkO1xuICAgICAgICBpZiAoIWV4aGliaXQpIHtcbiAgICAgICAgICB0aGlzLmRvc3NpZXJBY3Rpb25zLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRvc3NpZXJJZC50ZXh0Q29udGVudCA9IGV4aGliaXQubGFiZWw7XG4gICAgICAgIHRoaXMuZG9zc2llclRpdGxlLnRleHRDb250ZW50ID0gZXhoaWJpdC50aXRsZTtcbiAgICAgICAgdGhpcy5kb3NzaWVyU291cmNlLnRleHRDb250ZW50ID0gZXhoaWJpdC5zb3VyY2U7XG4gICAgICAgIHRoaXMuZG9zc2llckJvZHkudGV4dENvbnRlbnQgPSBleGhpYml0LnN1bW1hcnk7XG4gICAgICAgIHRoaXMuZG9zc2llckFjdGlvbnMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYnRuUmVzZXRFeGhpYml0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHBsYWNlbWVudCA9PT0gJ3RhYmxlJyk7XG4gICAgICB9XG4gICAgKTtcblxuICAgIHRoaXMuYnVzLm9uKFxuICAgICAgJ3N0YXRlLXVwZGF0ZWQnLFxuICAgICAgKHBheWxvYWQ6IHtcbiAgICAgICAgc25hcHNob3Q6IHsgcHJvb2ZQZXJjZW50OiBudW1iZXI7IHRocmVzaG9sZFBlcmNlbnQ6IG51bWJlcjsgcmVwdXRhdGlvbjogbnVtYmVyIH07XG4gICAgICAgIGNhc2VEYXRhOiBDYXNlRGF0YTtcbiAgICAgICAgYWZmaXJtaW5nOiBudW1iZXI7XG4gICAgICAgIGFjcXVpdHRpbmc6IG51bWJlcjtcbiAgICAgICAgdW5kZWNpZGVkOiBudW1iZXI7XG4gICAgICB9KSA9PiB7XG4gICAgICAgIGNvbnN0IHsgc25hcHNob3QsIGNhc2VEYXRhLCBhZmZpcm1pbmcsIGFjcXVpdHRpbmcgfSA9IHBheWxvYWQ7XG4gICAgICAgIHRoaXMuaHVkUmVwLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXBzaG90LnJlcHV0YXRpb24pO1xuICAgICAgICB0aGlzLnByb29mVmFsdWUudGV4dENvbnRlbnQgPSBgJHtzbmFwc2hvdC5wcm9vZlBlcmNlbnR9JSAvIFJFUSAke3NuYXBzaG90LnRocmVzaG9sZFBlcmNlbnR9JWA7XG4gICAgICAgIHRoaXMucHJvb2ZGaWxsLnN0eWxlLndpZHRoID0gYCR7c25hcHNob3QucHJvb2ZQZXJjZW50fSVgO1xuICAgICAgICB0aGlzLnByb29mRmlsbC5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgICAgICdjbGVhcmVkJyxcbiAgICAgICAgICBzbmFwc2hvdC5wcm9vZlBlcmNlbnQgPj0gc25hcHNob3QudGhyZXNob2xkUGVyY2VudFxuICAgICAgICApO1xuXG4gICAgICAgIGNvbnN0IGlzQ3JpbSA9IGNhc2VEYXRhLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJztcbiAgICAgICAgY29uc3QgYWZmaXJtV29yZCA9IGlzQ3JpbSA/ICdHdWlsdHknIDogJ0xpYWJsZSc7XG4gICAgICAgIGNvbnN0IGFjcXVpdFdvcmQgPSBpc0NyaW0gPyAnTm90IEd1aWx0eScgOiAnTm90IExpYWJsZSc7XG4gICAgICAgIHRoaXMuanVyb3JTdW1tYXJ5Q2hpcC5pbm5lckhUTUwgPSBgSnVyeSBQb2xsOiA8c3Ryb25nPiR7YWZmaXJtaW5nfS82ICR7YWZmaXJtV29yZH08L3N0cm9uZz4gXHUyMDIyICR7YWNxdWl0dGluZ30vNiAke2FjcXVpdFdvcmR9YDtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5idXMub24oJ2p1ZGljaWFsLW5vdGljZScsIChwYXlsb2FkOiB7IHRleHQ6IHN0cmluZzsgaXNXYXJuaW5nOiBib29sZWFuIH0pID0+IHtcbiAgICAgIHRoaXMuc2hvd0hpbnQocGF5bG9hZC50ZXh0LCBwYXlsb2FkLmlzV2FybmluZywgNTIwMCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5vbihcbiAgICAgICdqdXJvci1jbGlja2VkJyxcbiAgICAgIChwYXlsb2FkOiB7IGp1cm9yOiBKdXJvckRhdGE7IHZvdGU6IHN0cmluZzsgcXVvdGU6IHN0cmluZyB9KSA9PiB7XG4gICAgICAgIHRoaXMuc2hvd0hpbnQoXG4gICAgICAgICAgYEp1cm9yICR7cGF5bG9hZC5qdXJvci5uYW1lfSAoJHtwYXlsb2FkLmp1cm9yLnJvbGV9KTogXCIke3BheWxvYWQucXVvdGV9XCJgLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgIDU2MDBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5idXMub24oJ3JlcXVlc3QtdmVyZGljdC1tb2RhbCcsICgpID0+IHtcbiAgICAgIHRoaXMub3BlblZlcmRpY3RNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oXG4gICAgICAnc2Vzc2lvbi1jb21wbGV0ZScsXG4gICAgICAocGF5bG9hZDogeyByZXN1bHRzOiBDYXNlUmVzdWx0W107IHJlcHV0YXRpb246IG51bWJlciB9KSA9PiB7XG4gICAgICAgIHRoaXMub3BlblN1bW1hcnlNb2RhbChwYXlsb2FkLnJlc3VsdHMsIHBheWxvYWQucmVwdXRhdGlvbik7XG4gICAgICB9XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkJyaWVmTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuc2NlbmUuZ2V0Q3VycmVudENhc2UoKTtcbiAgICB0aGlzLmJyaWVmVGl0bGUudGV4dENvbnRlbnQgPSBgJHtjLmNhc2VOdW1iZXJ9IFx1MjAxNCAke2MudGl0bGV9YDtcbiAgICB0aGlzLmJyaWVmTWV0YS50ZXh0Q29udGVudCA9IGAke2MuY291cnRUeXBlID09PSAnY3JpbWluYWwnID8gJ0NSSU1JTkFMIENPVVJUJyA6ICdDSVZJTCBDT1VSVCd9IFx1MjAyMiAke2MuY2hhcmdlfWA7XG4gICAgdGhpcy5icmllZlN1bW1hcnkudGV4dENvbnRlbnQgPSBjLnN1bW1hcnk7XG4gICAgdGhpcy5icmllZlJ1bGVzLmlubmVySFRNTCA9XG4gICAgICBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJ1xuICAgICAgICA/ICc8c3Ryb25nPkNyaW1pbmFsIFN0YW5kYXJkOjwvc3Ryb25nPiBNdXN0IHJlYWNoIDxzdHJvbmc+XHUyMjY1OTAlPC9zdHJvbmc+IHZlcmlmaWVkIHByb29mIChcIkJleW9uZCBhIFJlYXNvbmFibGUgRG91YnRcIikgQU5EIGEgPHN0cm9uZz42LzYgVW5hbmltb3VzPC9zdHJvbmc+IGp1cnkgdG8gY29udmljdC4gT3RoZXJ3aXNlLCBhY3F1aXQgKE5vdCBHdWlsdHkpLiBBcHBseWluZyBhIDUxJSBjaXZpbCBzdGFuZGFyZCBjYXVzZXMgYSBNaXN0cmlhbC4nXG4gICAgICAgIDogJzxzdHJvbmc+Q2l2aWwgU3RhbmRhcmQ6PC9zdHJvbmc+IE11c3QgZXhjZWVkIDxzdHJvbmc+NTAlPC9zdHJvbmc+IHZlcmlmaWVkIHByb29mIChcIlByZXBvbmRlcmFuY2Ugb2YgdGhlIEV2aWRlbmNlXCIpIEFORCBhIDxzdHJvbmc+XHUyMjY1NC82IE1ham9yaXR5PC9zdHJvbmc+IGp1cnkgdG8gZmluZCBMaWFibGUuIE90aGVyd2lzZSwgZmluZCBOb3QgTGlhYmxlLic7XG4gICAgdGhpcy5icmllZk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuVmVyZGljdE1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLnNjZW5lLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICBjb25zdCBpc0NyaW0gPSBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJztcblxuICAgIHRoaXMudmVyZGljdE1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBgVmVyZGljdCBGb3JtIFx1MjAxNCAke2MudGl0bGV9YDtcbiAgICB0aGlzLnNlbGVjdGVkU3RhbmRhcmQgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gbnVsbDtcblxuICAgIHRoaXMuc3RhbmRhcmRDaG9pY2VzRWxcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcuY2hvaWNlLWNhcmQnKVxuICAgICAgLmZvckVhY2goKGIpID0+IGIuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKSk7XG5cbiAgICBjb25zdCBvcHRpb25zOiBBcnJheTx7IGlkOiBWZXJkaWN0Q2hvaWNlOyB0aXRsZTogc3RyaW5nOyBkZXNjOiBzdHJpbmcgfT4gPSBpc0NyaW1cbiAgICAgID8gW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZ3VpbHR5JyxcbiAgICAgICAgICAgIHRpdGxlOiAnR1VJTFRZJyxcbiAgICAgICAgICAgIGRlc2M6ICdSZXF1aXJlcyBcdTIyNjU5MCUgcHJvb2YgJiA2LzYgdW5hbmltb3VzIGp1cnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbm90X2d1aWx0eScsXG4gICAgICAgICAgICB0aXRsZTogJ05PVCBHVUlMVFknLFxuICAgICAgICAgICAgZGVzYzogJ1JlYXNvbmFibGUgZG91YnQgcmVtYWlucyAoPDkwJSBwcm9vZikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaHVuZ19qdXJ5JyxcbiAgICAgICAgICAgIHRpdGxlOiAnSFVORyBKVVJZJyxcbiAgICAgICAgICAgIGRlc2M6ICdEZWFkbG9jayBcdTIwMTQgdHJpZ2dlcnMgbWlzdHJpYWwgJiByZXZpZXcgYm9hcmQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdXG4gICAgICA6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2xpYWJsZScsXG4gICAgICAgICAgICB0aXRsZTogJ0xJQUJMRScsXG4gICAgICAgICAgICBkZXNjOiAnUmVxdWlyZXMgPjUwJSBwcm9vZiAmIG1ham9yaXR5IChcdTIyNjU0LzYpIGp1cnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbm90X2xpYWJsZScsXG4gICAgICAgICAgICB0aXRsZTogJ05PVCBMSUFCTEUnLFxuICAgICAgICAgICAgZGVzYzogJ1BsYWludGlmZiBkaWQgbm90IHByb3ZlIGNsYWltID41MCUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaHVuZ19qdXJ5JyxcbiAgICAgICAgICAgIHRpdGxlOiAnSFVORyBKVVJZJyxcbiAgICAgICAgICAgIGRlc2M6ICdEZWFkbG9jayBcdTIwMTQgdHJpZ2dlcnMgbWlzdHJpYWwgJiByZXZpZXcgYm9hcmQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdO1xuXG4gICAgdGhpcy52ZXJkaWN0Q2hvaWNlc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgb3B0IG9mIG9wdGlvbnMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWNhcmQnO1xuICAgICAgYnRuLmRhdGFzZXQudmVyZGljdCA9IG9wdC5pZDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke29wdC50aXRsZX08L3N0cm9uZz48c3Bhbj4ke29wdC5kZXNjfTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gb3B0LmlkO1xuICAgICAgICB0aGlzLnZlcmRpY3RDaG9pY2VzRWxcbiAgICAgICAgICAucXVlcnlTZWxlY3RvckFsbCgnLmNob2ljZS1jYXJkJylcbiAgICAgICAgICAuZm9yRWFjaCgoYikgPT4gYi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIGIgPT09IGJ0bikpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnZlcmRpY3RDaG9pY2VzRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLnZlcmRpY3RQb2xsTm90ZS5pbm5lckhUTUwgPSBgPHN0cm9uZz5DdXJyZW50IFNjYWxlIFJlYWRpbmc6PC9zdHJvbmc+ICR7c25hcC5wcm9vZlBlcmNlbnR9JSBwcm9vZiAoVGhyZXNob2xkOiAke3NuYXAudGhyZXNob2xkUGVyY2VudH0lKSBcdTIwMjIgPHN0cm9uZz5KdXJvcnMgQWZmaXJtaW5nOjwvc3Ryb25nPiAke3NuYXAuanVyb3JzQWZmaXJtaW5nfS82LmA7XG4gICAgdGhpcy52ZXJkaWN0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5SdWxpbmdNb2RhbChyZXN1bHQ6IENhc2VSZXN1bHQpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5zY2VuZS5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGlzR29vZCA9IHJlc3VsdC5jb3JyZWN0ICYmICFyZXN1bHQubWlzdHJpYWw7XG5cbiAgICB0aGlzLnJ1bGluZ1N0YW1wLnRleHRDb250ZW50ID0gaXNHb29kXG4gICAgICA/ICdWRVJESUNUIFVQSEVMRCdcbiAgICAgIDogcmVzdWx0LmNob3NlblN0YW5kYXJkICE9PSBjLnJlcXVpcmVkU3RhbmRhcmRcbiAgICAgICAgPyAnTUlTVFJJQUwgXHUyMDE0IFdST05HIFNUQU5EQVJEJ1xuICAgICAgICA6IHJlc3VsdC5jaG9zZW5WZXJkaWN0ID09PSAnaHVuZ19qdXJ5J1xuICAgICAgICAgID8gJ01JU1RSSUFMIFx1MjAxNCBIVU5HIEpVUlknXG4gICAgICAgICAgOiAnUkVWSUVXIEJPQVJEIFJFUFJJTUFORCc7XG4gICAgdGhpcy5ydWxpbmdTdGFtcC5jbGFzc05hbWUgPSBgcnVsaW5nLXN0YW1wICR7aXNHb29kID8gJ2dvb2QnIDogJ2JhZCd9YDtcbiAgICB0aGlzLnJ1bGluZ1RpdGxlLnRleHRDb250ZW50ID0gYCR7Yy50aXRsZX0gXHUyMDE0IENvdXJ0IFJ1bGluZ2A7XG5cbiAgICBjb25zdCBzaWduID0gcmVzdWx0LnJlcHV0YXRpb25EZWx0YSA+PSAwID8gJysnIDogJyc7XG4gICAgdGhpcy5ydWxpbmdEZWx0YS50ZXh0Q29udGVudCA9IGBGb3JlcGVyc29uIFN0YW5kaW5nOiAke3NpZ259JHtyZXN1bHQucmVwdXRhdGlvbkRlbHRhfSBwdHMgXHUyMDIyIEhlYXJzYXkgRmlsdGVyZWQ6ICR7cmVzdWx0LmhlYXJzYXlDYXVnaHR9LyR7cmVzdWx0LmhlYXJzYXlUb3RhbH0gXHUyMDIyIFNjYWxlIFByb29mOiAke3Jlc3VsdC5maW5hbFByb29mfSVgO1xuXG4gICAgaWYgKGlzR29vZCkge1xuICAgICAgdGhpcy5ydWxpbmdGZWVkYmFjay50ZXh0Q29udGVudCA9IGBFeGVtcGxhcnkgZGVsaWJlcmF0aW9uISBZb3UgYXBwbGllZCB0aGUgcHJvcGVyICR7XG4gICAgICAgIGMuY291cnRUeXBlID09PSAnY3JpbWluYWwnID8gJ0JleW9uZCBhIFJlYXNvbmFibGUgRG91YnQnIDogJ1ByZXBvbmRlcmFuY2Ugb2YgdGhlIEV2aWRlbmNlJ1xuICAgICAgfSBzdGFuZGFyZCBhbmQgZGVsaXZlcmVkIHRoZSBsZWdhbGx5IHNvdW5kIHZlcmRpY3QgKCR7cmVzdWx0LmNob3NlblZlcmRpY3RcbiAgICAgICAgLnJlcGxhY2UoJ18nLCAnICcpXG4gICAgICAgIC50b1VwcGVyQ2FzZSgpfSkuYDtcbiAgICB9IGVsc2UgaWYgKHJlc3VsdC5jaG9zZW5TdGFuZGFyZCAhPT0gYy5yZXF1aXJlZFN0YW5kYXJkKSB7XG4gICAgICB0aGlzLnJ1bGluZ0ZlZWRiYWNrLnRleHRDb250ZW50ID0gYE1JU1RSSUFMIERFQ0xBUkVEOiBZb3UgYXBwbGllZCB0aGUgd3JvbmcgY29uc3RpdHV0aW9uYWwgYnVyZGVuIG9mIHByb29mISAke1xuICAgICAgICBjLmNvdXJ0VHlwZSA9PT0gJ2NyaW1pbmFsJ1xuICAgICAgICAgID8gJ0FwcGx5aW5nIGEgNTElIGNpdmlsIHByZXBvbmRlcmFuY2Ugc3RhbmRhcmQgdG8gYSBjcmltaW5hbCBmZWxvbnkgdmlvbGF0ZXMgRHVlIFByb2Nlc3MuJ1xuICAgICAgICAgIDogJ0NpdmlsIGRpc3B1dGVzIHVzZSBQcmVwb25kZXJhbmNlIG9mIHRoZSBFdmlkZW5jZSAoPjUwJSksIG5vdCB0aGUgOTAlIGNyaW1pbmFsIHN0YW5kYXJkLidcbiAgICAgIH1gO1xuICAgIH0gZWxzZSBpZiAocmVzdWx0LmNob3NlblZlcmRpY3QgPT09ICdodW5nX2p1cnknKSB7XG4gICAgICB0aGlzLnJ1bGluZ0ZlZWRiYWNrLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1RoZSB0cmlhbCBlbmRlZCBpbiBhIEh1bmcgSnVyeS4gVGhlIFB1YmxpYyBSZXZpZXcgQm9hcmQgcmVjb3JkZWQgYSByZXB1dGF0aW9uIHBlbmFsdHkgZm9yIGZhaWxpbmcgdG8gcmVhY2ggYSB2ZXJkaWN0Lic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucnVsaW5nRmVlZGJhY2sudGV4dENvbnRlbnQgPSBgVGhlIFB1YmxpYyBSZXZpZXcgQm9hcmQgb3ZlcnR1cm5lZCB0aGUgdmVyZGljdC4gQmFzZWQgb24gdGhlIGFkbWlzc2libGUgZXZpZGVuY2UgKCR7cmVzdWx0LmZpbmFsUHJvb2Z9JSBwcm9vZiB2cy4gJHtjLnRocmVzaG9sZFBlcmNlbnR9JSByZXF1aXJlZCksIHRoZSBsZWdhbGx5IHNvdW5kIHZlcmRpY3Qgd2FzICR7Yy5jb3JyZWN0VmVyZGljdFxuICAgICAgICAucmVwbGFjZSgnXycsICcgJylcbiAgICAgICAgLnRvVXBwZXJDYXNlKCl9LmA7XG4gICAgfVxuXG4gICAgdGhpcy5ydWxpbmdDaXZpY3MuaW5uZXJIVE1MID0gYDxzdHJvbmc+Q2l2aWMgUHJpbmNpcGxlOjwvc3Ryb25nPiAke2MuY2l2aWNzTGVzc29ufWA7XG5cbiAgICBjb25zdCBpc0xhc3QgPVxuICAgICAgdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpLnJlcHV0YXRpb24gPD0gMCB8fFxuICAgICAgdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpLmNhc2VJbmRleCArIDEgPj0gdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpLnRvdGFsQ2FzZXM7XG4gICAgdGhpcy5idG5OZXh0Q2FzZS50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdWSUVXIFJFVklFVyBCT0FSRCBSRVBPUlQnIDogJ05FWFQgQ0FTRSBPTiBET0NLRVQnO1xuICAgIHRoaXMucnVsaW5nTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5TdW1tYXJ5TW9kYWwocmVzdWx0czogQ2FzZVJlc3VsdFtdLCByZXB1dGF0aW9uOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwZXJmZWN0Q291bnQgPSByZXN1bHRzLmZpbHRlcigocikgPT4gci5jb3JyZWN0KS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWxIZWFyc2F5Q2F1Z2h0ID0gcmVzdWx0cy5yZWR1Y2UoKHMsIHIpID0+IHMgKyByLmhlYXJzYXlDYXVnaHQsIDApO1xuICAgIGNvbnN0IHRvdGFsSGVhcnNheSA9IHJlc3VsdHMucmVkdWNlKChzLCByKSA9PiBzICsgci5oZWFyc2F5VG90YWwsIDApO1xuXG4gICAgdGhpcy5vblNhdmVSZWNvcmQocmVwdXRhdGlvbiwgcGVyZmVjdENvdW50KTtcblxuICAgIGxldCByYW5rID0gJ0RJU1RJTkdVSVNIRUQgRk9SRVBFUlNPTic7XG4gICAgbGV0IGdvb2QgPSB0cnVlO1xuICAgIGlmIChyZXB1dGF0aW9uIDwgNDApIHtcbiAgICAgIHJhbmsgPSAnRElTTUlTU0VEIEJZIFJFVklFVyBCT0FSRCc7XG4gICAgICBnb29kID0gZmFsc2U7XG4gICAgfSBlbHNlIGlmIChyZXB1dGF0aW9uIDwgNzUpIHtcbiAgICAgIHJhbmsgPSAnVU5ERVIgSlVESUNJQUwgUkVWSUVXJztcbiAgICAgIGdvb2QgPSBmYWxzZTtcbiAgICB9IGVsc2UgaWYgKHJlcHV0YXRpb24gPCA5MCkge1xuICAgICAgcmFuayA9ICdIT05PUkFCTEUgQ0lUSVpFTiBKVVJPUic7XG4gICAgfVxuXG4gICAgdGhpcy5zdW1tYXJ5U3RhbXAudGV4dENvbnRlbnQgPSByYW5rO1xuICAgIHRoaXMuc3VtbWFyeVN0YW1wLmNsYXNzTmFtZSA9IGBydWxpbmctc3RhbXAgJHtnb29kID8gJ2dvb2QnIDogJ2JhZCd9YDtcbiAgICB0aGlzLnN1bW1hcnlTdWIudGV4dENvbnRlbnQgPSBgRmluYWwgRm9yZXBlcnNvbiBTdGFuZGluZzogJHtyZXB1dGF0aW9ufS8xMDAgXHUyMDIyIENhc2VzIFVwaGVsZDogJHtwZXJmZWN0Q291bnR9LyR7cmVzdWx0cy5sZW5ndGh9YDtcblxuICAgIHRoaXMuc3VtbWFyeUxlZGdlci5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHIgb2YgcmVzdWx0cykge1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ2xlZGdlci1yb3cnO1xuICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4+PHN0cm9uZz4ke3IuY2FzZVRpdGxlfTwvc3Ryb25nPiAoJHtyLmNvdXJ0VHlwZS50b1VwcGVyQ2FzZSgpfSkgXHUyMDE0ICR7ci5jaG9zZW5WZXJkaWN0LnJlcGxhY2UoJ18nLCAnICcpLnRvVXBwZXJDYXNlKCl9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImxlZGdlci1iYWRnZSAke3IuY29ycmVjdCA/ICdvaycgOiAnZXJyJ31cIj4ke3IuY29ycmVjdCA/ICdVUEhFTEQnIDogci5taXN0cmlhbCA/ICdNSVNUUklBTCcgOiAnT1ZFUlRVUk5FRCd9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIHRoaXMuc3VtbWFyeUxlZGdlci5hcHBlbmRDaGlsZChyb3cpO1xuICAgIH1cblxuICAgIHRoaXMuc3VtbWFyeVN0YXRzLmlubmVySFRNTCA9IGA8c3Ryb25nPkhlYXJzYXkgJmFtcDsgRXhjbHVzaW9uYXJ5IEFjY3VyYWN5Ojwvc3Ryb25nPiAke3RvdGFsSGVhcnNheUNhdWdodH0vJHt0b3RhbEhlYXJzYXl9IGluYWRtaXNzaWJsZSBleGhpYml0cyBwcm9wZXJseSBmaWx0ZXJlZC48YnIvPjxzdHJvbmc+S2V5IFRha2Vhd2F5Ojwvc3Ryb25nPiBDcmltaW5hbCB0cmlhbHMgZGVtYW5kIEJleW9uZCBhIFJlYXNvbmFibGUgRG91YnQgKFx1MjI2NTkwJSAmYW1wOyB1bmFuaW1vdXMpLCB3aGlsZSBDaXZpbCBkaXNwdXRlcyByZXF1aXJlIGEgUHJlcG9uZGVyYW5jZSBvZiB0aGUgRXZpZGVuY2UgKCZndDs1MCUgJmFtcDsgbWFqb3JpdHkpLmA7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hpbnQodGV4dDogc3RyaW5nLCBpc1dhcm5pbmc6IGJvb2xlYW4sIGR1cmF0aW9uTXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGludEJhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5oaW50QmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm5pbmcnLCBpc1dhcm5pbmcpO1xuICAgIHRoaXMuaGludEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5oaW50VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5oaW50VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLmhpbnRUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuaGludEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaGludFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZGVsaWJlcmF0aW9uLm1wMycsXG4gIHBhcGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXBlci53YXYnLFxuICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vc2Z4X2dhdmVsLndhdicsXG4gIHNjYWxlX3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FsZV91cC53YXYnLFxuICBzY2FsZV9kb3duOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FsZV9kb3duLndhdicsXG4gIHJlamVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVqZWN0LndhdicsXG4gIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGp1cm9yX2ZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2p1cm9yX2ZsaXAud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBDb3VydEF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzY2FsZXNfb2ZfZGVsaWJlcmF0aW9uX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgbWF5IGRlZmVyIHVudGlsIGdlc3R1cmUgb24gc29tZSBicm93c2Vycy5cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChcbiAgICBrZXk6IGtleW9mIHR5cGVvZiBUUkFDS1MsXG4gICAgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFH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QixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxNQUFNLFlBQVk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxlQUFlLEVBQUU7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgInNjYWxlWCIsICJzY2FsZVkiLCAiUGhhc2VyIl0KfQo=

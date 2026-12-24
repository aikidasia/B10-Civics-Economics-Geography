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

  // ../tmp/pf-build-phaser-shim-lUvULW/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-lUvULW/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/MapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/scenarios.ts
  var COLS = 12;
  var ROWS = 8;
  var ROW_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  var BASE_TERRAIN_MAP = [
    "OOOCIIMMMMII",
    // Row A (0)
    "OOOOCIMMMMII",
    // Row B (1)
    "OOOOCIMMMMII",
    // Row C (2)
    "OOOOOOCIIMMM",
    // Row D (3)
    "OOOOOOCIIMMM",
    // Row E (4)
    "OOOOOOOCIIMM",
    // Row F (5)
    "OOOOOOOOCII M".replace(" ", ""),
    // Row G (6)
    "OOOOOOOOOCII"
    // Row H (7)
  ];
  var CHAR_TO_TERRAIN = {
    O: "ocean",
    C: "coast",
    I: "inland",
    M: "mountain"
  };
  function distToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function minDistToPolylines(col, row, lines) {
    let best = Infinity;
    for (const line of lines) {
      for (let i = 0; i < line.length - 1; i++) {
        const d = distToSegment(col, row, line[i].col, line[i].row, line[i + 1].col, line[i + 1].row);
        if (d < best) best = d;
      }
    }
    return best;
  }
  function buildSectors(faultLines, quakeIntensity, stormLandfall, surgeIntensity, popSpecs) {
    const popLookup = /* @__PURE__ */ new Map();
    for (const p of popSpecs) {
      popLookup.set(`${p.col},${p.row}`, p);
    }
    const sectors = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const ch = BASE_TERRAIN_MAP[row][col] || "O";
        const terrain = CHAR_TO_TERRAIN[ch] || "ocean";
        const id = `${ROW_LETTERS[row]}-${String(col + 1).padStart(2, "0")}`;
        const spec = popLookup.get(`${col},${row}`);
        let name = spec?.name ?? "";
        if (!name) {
          if (terrain === "ocean") name = "Offshore Basin";
          else if (terrain === "coast") name = `Coastal Sector ${id}`;
          else if (terrain === "mountain") name = `Ridge Sector ${id}`;
          else name = `Basin Sector ${id}`;
        }
        let seismicRisk = 0;
        let surgeRisk = 0;
        if (terrain !== "ocean") {
          const dFault = minDistToPolylines(col, row, faultLines);
          const rawSeismic = Math.exp(-dFault * 0.62) * quakeIntensity;
          const soilAmp = terrain === "inland" ? 1.06 : terrain === "coast" ? 1.04 : 0.94;
          seismicRisk = Math.max(0.08, Math.min(0.98, rawSeismic * soilAmp));
          const dStorm = Math.hypot(col - stormLandfall.col, row - stormLandfall.row);
          if (terrain === "coast") {
            surgeRisk = Math.max(0.28, Math.min(0.96, (0.98 - dStorm * 0.11) * surgeIntensity));
          } else if (terrain === "inland") {
            let nearCoast = false;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && BASE_TERRAIN_MAP[nr][nc] === "C") {
                  nearCoast = true;
                }
              }
            }
            if (nearCoast) {
              surgeRisk = Math.max(0.12, Math.min(0.68, (0.64 - dStorm * 0.09) * surgeIntensity));
            } else {
              surgeRisk = 0.04;
            }
          } else {
            surgeRisk = 0;
          }
        }
        const population = terrain === "ocean" ? 0 : spec?.pop ?? (terrain === "mountain" ? 2500 : 4e3);
        sectors.push({
          id,
          col,
          row,
          name,
          terrain,
          population,
          seismicRisk: Number(seismicRisk.toFixed(2)),
          surgeRisk: Number(surgeRisk.toFixed(2))
        });
      }
    }
    return sectors;
  }
  var SCENARIOS = [
    {
      id: "cascadia-bay",
      index: 0,
      title: "Cascadia Bay",
      subtitle: "Scenario 1 of 3 \u2014 Coastal Subduction & Cyclone",
      hazardSummary: "M7.2 Fault Rupture + Cat-4 Cyclone",
      quakeLabel: "M7.2 FAULT RUPTURE",
      stormLabel: "CATEGORY-4 CYCLONE SURGE",
      budget: 100,
      cols: COLS,
      rows: ROWS,
      faultLines: [
        [
          { col: 5.1, row: -0.2 },
          { col: 6.4, row: 1.5 },
          { col: 7.7, row: 3.1 },
          { col: 8.8, row: 4.8 },
          { col: 10.2, row: 6.4 },
          { col: 11.4, row: 7.9 }
        ]
      ],
      epicenter: { col: 7.7, row: 3.1 },
      stormTrack: [
        { col: 0.4, row: 6.4 },
        { col: 2.3, row: 5.5 },
        { col: 4.2, row: 4.6 },
        { col: 6, row: 4 },
        { col: 7.8, row: 3.5 }
      ],
      mapTint: 16777215,
      sectors: buildSectors(
        [
          [
            { col: 5.1, row: -0.2 },
            { col: 6.4, row: 1.5 },
            { col: 7.7, row: 3.1 },
            { col: 8.8, row: 4.8 },
            { col: 10.2, row: 6.4 },
            { col: 11.4, row: 7.9 }
          ]
        ],
        0.95,
        { col: 6, row: 4 },
        0.95,
        [
          { col: 3, row: 0, name: "Northpoint Pier", pop: 12e3 },
          { col: 4, row: 1, name: "Cape Solis", pop: 18e3 },
          { col: 4, row: 2, name: "Harborview", pop: 28e3 },
          { col: 5, row: 1, name: "Oakridge", pop: 22e3 },
          { col: 5, row: 2, name: "Midvale", pop: 32e3 },
          { col: 6, row: 2, name: "Faultline Junction", pop: 42e3 },
          { col: 6, row: 3, name: "Crescent Port", pop: 54e3 },
          { col: 7, row: 3, name: "Cascadia Metro", pop: 62e3 },
          { col: 6, row: 4, name: "Bayshore Core", pop: 48e3 },
          { col: 7, row: 4, name: "Riverbend", pop: 38e3 },
          { col: 8, row: 4, name: "Foothill Terrace", pop: 34e3 },
          { col: 7, row: 5, name: "South Spit", pop: 26e3 },
          { col: 8, row: 5, name: "Delta Plains", pop: 24e3 },
          { col: 8, row: 6, name: "Tidewater Town", pop: 19e3 },
          { col: 9, row: 6, name: "Cedar Valley", pop: 29e3 },
          { col: 9, row: 7, name: "Cape Marina", pop: 14e3 },
          { col: 10, row: 6, name: "Eastgate", pop: 16e3 },
          { col: 10, row: 1, name: "Highland Station", pop: 9e3 },
          { col: 8, row: 2, name: "Summit Pass", pop: 11e3 }
        ]
      )
    },
    {
      id: "pacific-caldera",
      index: 1,
      title: "Pacific Caldera",
      subtitle: "Scenario 2 of 3 \u2014 Dual-Branch Fault & Cat-5 Typhoon",
      hazardSummary: "M7.8 Megathrust + Cat-5 Super Typhoon",
      quakeLabel: "M7.8 MEGATHRUST QUAKE",
      stormLabel: "CATEGORY-5 SUPER TYPHOON",
      budget: 115,
      cols: COLS,
      rows: ROWS,
      faultLines: [
        [
          { col: 4, row: -0.2 },
          { col: 5.5, row: 1.8 },
          { col: 6.8, row: 3.8 },
          { col: 8.1, row: 5.6 },
          { col: 9.5, row: 7.8 }
        ],
        [
          { col: 6.8, row: 3.8 },
          { col: 8.6, row: 3.2 },
          { col: 10.6, row: 2.3 },
          { col: 11.8, row: 1.5 }
        ]
      ],
      epicenter: { col: 6.8, row: 3.8 },
      stormTrack: [
        { col: 0.3, row: 3.2 },
        { col: 2.2, row: 2.9 },
        { col: 4.1, row: 2.7 },
        { col: 5.9, row: 3.1 },
        { col: 7.7, row: 3.8 }
      ],
      mapTint: 15135231,
      sectors: buildSectors(
        [
          [
            { col: 4, row: -0.2 },
            { col: 5.5, row: 1.8 },
            { col: 6.8, row: 3.8 },
            { col: 8.1, row: 5.6 },
            { col: 9.5, row: 7.8 }
          ],
          [
            { col: 6.8, row: 3.8 },
            { col: 8.6, row: 3.2 },
            { col: 10.6, row: 2.3 },
            { col: 11.8, row: 1.5 }
          ]
        ],
        1.02,
        { col: 5, row: 3 },
        1.06,
        [
          { col: 3, row: 0, name: "Beacon Head", pop: 24e3 },
          { col: 4, row: 1, name: "Caldera Wharf", pop: 44e3 },
          { col: 4, row: 2, name: "North Bay City", pop: 58e3 },
          { col: 5, row: 1, name: "Basalt Ridge", pop: 36e3 },
          { col: 5, row: 2, name: "Westgate Core", pop: 52e3 },
          { col: 6, row: 3, name: "Port Meridian", pop: 6e4 },
          { col: 7, row: 3, name: "Central Nexus", pop: 56e3 },
          { col: 8, row: 3, name: "Ironworks", pop: 32e3 },
          { col: 6, row: 4, name: "Lagoon District", pop: 46e3 },
          { col: 7, row: 4, name: "Southbridge", pop: 39e3 },
          { col: 7, row: 5, name: "Pelican Point", pop: 34e3 },
          { col: 8, row: 5, name: "Estuary Commons", pop: 42e3 },
          { col: 8, row: 6, name: "Coral Reach", pop: 28e3 },
          { col: 9, row: 6, name: "Rift Valley", pop: 31e3 },
          { col: 9, row: 7, name: "Southern Quay", pop: 26e3 },
          { col: 10, row: 2, name: "Observatory", pop: 18e3 },
          { col: 10, row: 7, name: "Pine Bluff", pop: 15e3 }
        ]
      )
    },
    {
      id: "twin-rift",
      index: 2,
      title: "Twin-Rift Corridor",
      subtitle: "Scenario 3 of 3 \u2014 Maximum Triage Resilience Test",
      hazardSummary: "M8.0 Triple-Junction Quake + Cat-5 Surge",
      quakeLabel: "M8.0 TRIPLE-JUNCTION QUAKE",
      stormLabel: "CATEGORY-5 MEGA SURGE",
      budget: 120,
      cols: COLS,
      rows: ROWS,
      faultLines: [
        [
          { col: 3.4, row: -0.2 },
          { col: 4.6, row: 2.2 },
          { col: 6.4, row: 4.1 },
          { col: 8.6, row: 6.2 },
          { col: 10.6, row: 7.9 }
        ],
        [
          { col: 6.4, row: 4.1 },
          { col: 8.2, row: 2.4 },
          { col: 10.2, row: 0.4 }
        ]
      ],
      epicenter: { col: 6.4, row: 4.1 },
      stormTrack: [
        { col: 0.5, row: 7.1 },
        { col: 2.8, row: 6.1 },
        { col: 5, row: 5.2 },
        { col: 7, row: 4.8 },
        { col: 8.8, row: 4.5 }
      ],
      mapTint: 16772848,
      sectors: buildSectors(
        [
          [
            { col: 3.4, row: -0.2 },
            { col: 4.6, row: 2.2 },
            { col: 6.4, row: 4.1 },
            { col: 8.6, row: 6.2 },
            { col: 10.6, row: 7.9 }
          ],
          [
            { col: 6.4, row: 4.1 },
            { col: 8.2, row: 2.4 },
            { col: 10.2, row: 0.4 }
          ]
        ],
        1.08,
        { col: 7, row: 5 },
        1.1,
        [
          { col: 3, row: 0, name: "Breakwater North", pop: 28e3 },
          { col: 4, row: 1, name: "Seawall Terrace", pop: 38e3 },
          { col: 4, row: 2, name: "Old Harbor", pop: 49e3 },
          { col: 5, row: 2, name: "Granite Civic", pop: 42e3 },
          { col: 6, row: 3, name: "Bayfront Plaza", pop: 64e3 },
          { col: 7, row: 3, name: "Apex Metro", pop: 68e3 },
          { col: 6, row: 4, name: "Tidal Docks", pop: 58e3 },
          { col: 7, row: 4, name: "Confluence Hub", pop: 54e3 },
          { col: 8, row: 4, name: "Canyon Overlook", pop: 36e3 },
          { col: 7, row: 5, name: "Barrier Port", pop: 52e3 },
          { col: 8, row: 5, name: "Lowland Metro", pop: 48e3 },
          { col: 8, row: 6, name: "Estuary Cape", pop: 44e3 },
          { col: 9, row: 6, name: "South Valley", pop: 38e3 },
          { col: 9, row: 7, name: "Shoal Harbor", pop: 34e3 },
          { col: 10, row: 7, name: "Outpost East", pop: 22e3 },
          { col: 9, row: 1, name: "Ridge Relay", pop: 18e3 }
        ]
      )
    }
  ];
  function cloneScenarioSectors(scenario) {
    return scenario.sectors.map((s) => ({
      ...s,
      mitigations: {
        retrofit: false,
        mangrove: false,
        siren: false
      }
    }));
  }

  // src/simulation/riskModel.ts
  var MITIGATION_SPECS = {
    retrofit: {
      id: "retrofit",
      name: "Seismic Retrofit",
      shortName: "Retrofit",
      cost: 20,
      description: "Reinforces structures & enforces seismic codes. Cuts quake casualties -65% & damage -70%.",
      eligibleNote: "Land sectors with population or fault exposure",
      color: "#38bdf8",
      spriteKey: "mitigation_retrofit"
    },
    mangrove: {
      id: "mangrove",
      name: "Mangrove Buffer",
      shortName: "Mangroves",
      cost: 15,
      description: "Restores coastal wetlands. Cuts surge casualties -60%, flood damage -75% (+20% inland buffer).",
      eligibleNote: "Coastal sectors only",
      color: "#10b981",
      spriteKey: "mitigation_mangrove"
    },
    siren: {
      id: "siren",
      name: "Warning Sirens",
      shortName: "Sirens",
      cost: 10,
      description: "Acoustic & mobile alert network. Cuts casualties -45% across both quakes and cyclones.",
      eligibleNote: "Any populated land sector",
      color: "#f59e0b",
      spriteKey: "mitigation_siren"
    }
  };
  function canFundMitigation(sector, type) {
    if (sector.terrain === "ocean") {
      return { allowed: false, reason: "OCEAN" };
    }
    if (type === "mangrove") {
      if (sector.terrain !== "coast") {
        return { allowed: false, reason: "COAST ONLY" };
      }
      return { allowed: true };
    }
    if (type === "siren") {
      if (sector.population <= 0) {
        return { allowed: false, reason: "NO POP" };
      }
      return { allowed: true };
    }
    if (sector.population <= 0 && sector.seismicRisk < 0.25) {
      return { allowed: false, reason: "NO INFRA" };
    }
    return { allowed: true };
  }
  function isHighRiskSector(sector) {
    if (sector.terrain === "ocean" || sector.population < 8e3) return false;
    const peakHazard = Math.max(sector.seismicRisk, sector.surgeRisk);
    const combined = sector.seismicRisk * 0.6 + sector.surgeRisk * 0.6;
    return peakHazard >= 0.55 || combined >= 0.65;
  }
  function isSectorProtected(sector) {
    const m = sector.mitigations;
    return m.retrofit || m.mangrove || m.siren;
  }
  function isSectorWellMitigated(sector, allSectors) {
    if (!isHighRiskSector(sector)) return true;
    const m = sector.mitigations;
    const needsQuake = sector.seismicRisk >= 0.55;
    const needsSurge = sector.surgeRisk >= 0.5;
    const hasNeighborMangrove = hasAdjacentMangrove(sector, allSectors);
    const quakeCovered = !needsQuake || m.retrofit || m.siren;
    const surgeCovered = !needsSurge || m.mangrove || m.siren || sector.terrain !== "coast" && hasNeighborMangrove;
    return quakeCovered && surgeCovered;
  }
  function hasAdjacentMangrove(sector, allSectors) {
    return allSectors.some(
      (other) => other.mitigations.mangrove && Math.abs(other.col - sector.col) + Math.abs(other.row - sector.row) === 1
    );
  }
  function computeBudgetSpent(sectors) {
    let spent = 0;
    for (const s of sectors) {
      if (s.mitigations.retrofit) spent += MITIGATION_SPECS.retrofit.cost;
      if (s.mitigations.mangrove) spent += MITIGATION_SPECS.mangrove.cost;
      if (s.mitigations.siren) spent += MITIGATION_SPECS.siren.cost;
    }
    return spent;
  }
  function evaluateDisaster(scenario, sectors) {
    let baselineCasualties = 0;
    let mitigatedCasualties = 0;
    let baselineCost = 0;
    let mitigatedCost = 0;
    let protectedCount = 0;
    const sectorImpacts = [];
    for (const s of sectors) {
      if (s.terrain === "ocean") continue;
      const hasMit = isSectorProtected(s);
      if (hasMit) protectedCount++;
      const popK = s.population / 1e3;
      const neighborMangrove = s.terrain !== "coast" && hasAdjacentMangrove(s, sectors);
      const quakeCasBase = popK * Math.pow(s.seismicRisk, 1.45) * 14.5;
      const surgeCasBase = popK * Math.pow(s.surgeRisk, 1.4) * 13.5;
      const sBaseCas = quakeCasBase + surgeCasBase;
      const infraValue = 4 + popK * 0.95 + (s.terrain === "coast" ? 4 : 0);
      const quakeCostBase = infraValue * Math.pow(s.seismicRisk, 1.3) * 0.95;
      const surgeCostBase = infraValue * Math.pow(s.surgeRisk, 1.25) * 0.9;
      const sBaseCost = quakeCostBase + surgeCostBase;
      const quakeCasMult = (s.mitigations.retrofit ? 0.35 : 1) * (s.mitigations.siren ? 0.55 : 1);
      const surgeCasMult = (s.mitigations.mangrove ? 0.4 : neighborMangrove ? 0.8 : 1) * (s.mitigations.siren ? 0.55 : 1);
      const quakeCostMult = s.mitigations.retrofit ? 0.3 : 1;
      const surgeCostMult = s.mitigations.mangrove ? 0.25 : neighborMangrove ? 0.8 : 1;
      const sMitCas = quakeCasBase * quakeCasMult + surgeCasBase * surgeCasMult;
      const sMitCost = quakeCostBase * quakeCostMult + surgeCostBase * surgeCostMult;
      baselineCasualties += sBaseCas;
      mitigatedCasualties += sMitCas;
      baselineCost += sBaseCost;
      mitigatedCost += sMitCost;
      const quakeDamage = Math.min(1, s.seismicRisk * quakeCostMult);
      const surgeDamage = Math.min(1, s.surgeRisk * surgeCostMult);
      sectorImpacts.push({
        sectorId: s.id,
        sectorName: s.name,
        col: s.col,
        row: s.row,
        baselineCasualties: Math.round(sBaseCas),
        mitigatedCasualties: Math.round(sMitCas),
        baselineCost: Math.round(sBaseCost),
        mitigatedCost: Math.round(sMitCost),
        quakeDamage,
        surgeDamage,
        hadMitigation: hasMit,
        mangroveNeighborProtected: neighborMangrove
      });
    }
    const baseCasRound = Math.max(1, Math.round(baselineCasualties));
    const mitCasRound = Math.round(mitigatedCasualties);
    const casPrevented = Math.max(0, baseCasRound - mitCasRound);
    const casPct = Math.round(casPrevented / baseCasRound * 100);
    const baseCostRound = Math.max(1, Math.round(baselineCost));
    const mitCostRound = Math.round(mitigatedCost);
    const costSaved = Math.max(0, baseCostRound - mitCostRound);
    const costPct = Math.round(costSaved / baseCostRound * 100);
    const budgetSpent = computeBudgetSpent(sectors);
    const combinedPct = casPct * 0.65 + costPct * 0.35;
    let grade = "D";
    if (combinedPct >= 50) grade = "S";
    else if (combinedPct >= 38) grade = "A";
    else if (combinedPct >= 26) grade = "B";
    else if (combinedPct >= 14) grade = "C";
    const score = Math.round(Math.min(1e3, combinedPct * 16 + (budgetSpent > 0 ? 40 : 0)));
    const sortedSaved = [...sectorImpacts].filter((i) => i.baselineCasualties - i.mitigatedCasualties >= 15 || i.baselineCost - i.mitigatedCost >= 8).sort(
      (a, b) => b.baselineCasualties - b.mitigatedCasualties - (a.baselineCasualties - a.mitigatedCasualties)
    );
    const sortedExposed = [...sectorImpacts].filter((i) => !i.hadMitigation && (i.mitigatedCasualties >= 25 || i.mitigatedCost >= 12)).sort((a, b) => b.mitigatedCasualties - a.mitigatedCasualties);
    const highlights = [];
    for (const item of sortedSaved.slice(0, 3)) {
      const savedLives = item.baselineCasualties - item.mitigatedCasualties;
      const savedMoney = item.baselineCost - item.mitigatedCost;
      highlights.push(
        `${item.sectorName} (${item.sectorId}): prevented ~${savedLives.toLocaleString()} casualties & $${savedMoney}M damage.`
      );
    }
    if (highlights.length === 0) {
      highlights.push("No major mitigations were funded before landfall. Allocate budget to high-risk hubs!");
    }
    const vulnerabilities = [];
    for (const item of sortedExposed.slice(0, 2)) {
      vulnerabilities.push(
        `${item.sectorName} (${item.sectorId}) remained exposed: ~${item.mitigatedCasualties.toLocaleString()} casualties, $${item.mitigatedCost}M loss.`
      );
    }
    if (vulnerabilities.length === 0 && protectedCount > 0) {
      vulnerabilities.push("All primary high-density risk corridors received active mitigation coverage.");
    }
    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      grade,
      score,
      baselineCasualties: baseCasRound,
      mitigatedCasualties: mitCasRound,
      casualtiesPrevented: casPrevented,
      casualtyReductionPct: casPct,
      baselineCost: baseCostRound,
      mitigatedCost: mitCostRound,
      costSaved,
      costReductionPct: costPct,
      budgetTotal: scenario.budget,
      budgetSpent,
      protectedCount,
      highlights,
      vulnerabilities,
      sectorImpacts
    };
  }

  // src/scenes/MapScene.ts
  var MapScene = class extends import_phaser.default.Scene {
    bus;
    audio;
    screen = "title";
    scenarioIndex = 0;
    scenario = SCENARIOS[0];
    sectors = [];
    layers = {
      faults: true,
      surge: true,
      population: true
    };
    selectedCol = -1;
    selectedRow = -1;
    hoverCol = -1;
    hoverRow = -1;
    elapsed = 0;
    simTimer = 0;
    simPhase = "idle";
    lastOutcome = null;
    lastGrade = null;
    score = 0;
    paused = false;
    mapRect = { x: 0, y: 0, width: 720, height: 480, cellW: 60, cellH: 60 };
    // Display objects recreated on create()
    bgImage;
    frameGfx;
    heatGfx;
    vectorGfx;
    fxGfx;
    coordLabels = [];
    sectorSprites = /* @__PURE__ */ new Map();
    spriteLayer;
    resizeHandler;
    // Gamepad repeat throttle
    padCooldown = 0;
    constructor() {
      super("MapScene");
    }
    init(data) {
      if (data?.bus) this.bus = data.bus;
      if (data?.audio) this.audio = data.audio;
      this.screen = "title";
      this.scenarioIndex = 0;
      this.scenario = SCENARIOS[0];
      this.sectors = cloneScenarioSectors(this.scenario);
      this.layers = { faults: true, surge: true, population: true };
      this.selectedCol = -1;
      this.selectedRow = -1;
      this.hoverCol = -1;
      this.hoverRow = -1;
      this.elapsed = 0;
      this.simTimer = 0;
      this.simPhase = "idle";
      this.lastOutcome = null;
      this.lastGrade = null;
      this.score = 0;
      this.paused = false;
      this.coordLabels = [];
      this.sectorSprites = /* @__PURE__ */ new Map();
    }
    preload() {
      if (!this.textures.exists("gis_region_map")) {
        this.load.image("gis_region_map", "assets/backgrounds/gis_region_map.png");
      }
      if (!this.textures.exists("city_hub")) {
        this.load.image("city_hub", "assets/sprites/city_hub.png");
      }
      if (!this.textures.exists("mitigation_retrofit")) {
        this.load.image("mitigation_retrofit", "assets/sprites/mitigation_retrofit.png");
      }
      if (!this.textures.exists("mitigation_mangrove")) {
        this.load.image("mitigation_mangrove", "assets/sprites/mitigation_mangrove.png");
      }
      if (!this.textures.exists("mitigation_siren")) {
        this.load.image("mitigation_siren", "assets/sprites/mitigation_siren.png");
      }
    }
    create() {
      this.cameras.main.setBackgroundColor(462100);
      this.bgImage = this.add.image(0, 0, "gis_region_map").setOrigin(0, 0).setDepth(1);
      this.bgImage.setTint(this.scenario.mapTint);
      this.heatGfx = this.add.graphics().setDepth(2);
      this.frameGfx = this.add.graphics().setDepth(3);
      this.spriteLayer = this.add.container(0, 0).setDepth(4);
      this.vectorGfx = this.add.graphics().setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(6);
      this.rebuildSectorSprites();
      this.handleResize(this.scale.gameSize);
      this.resizeHandler = (gameSize) => {
        this.handleResize(gameSize);
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.on("pointermove", (pointer) => {
        if (this.screen !== "playing") {
          this.hoverCol = -1;
          this.hoverRow = -1;
          return;
        }
        const cell = this.screenToCell(pointer.x, pointer.y);
        this.hoverCol = cell ? cell.col : -1;
        this.hoverRow = cell ? cell.row : -1;
      });
      this.input.on("pointerdown", (pointer) => {
        this.audio?.unlockAndStartBgm();
        if (this.screen !== "playing") return;
        const cell = this.screenToCell(pointer.x, pointer.y);
        if (cell) {
          this.selectSector(cell.col, cell.row);
        }
      });
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.clearSectorSprites();
        this.clearCoordLabels();
      });
      this.emitFullState();
      this.bus?.emit("scene:ready");
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.1);
      this.stepSimulation(dt);
      this.pollGamepad(dt);
      this.redrawFrame();
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      if (this.screen === "simulating") {
        const prevPhase = this.simPhase;
        this.simTimer += dt;
        if (this.simTimer < 2.2) {
          this.simPhase = "quake";
          if (prevPhase !== "quake") {
            this.audio?.playSfx("quake", { volume: 0.78 });
            this.bus?.emit("sim:phase", {
              phase: "quake",
              label: this.scenario.quakeLabel
            });
          }
          const intensity = Math.max(0, 1 - this.simTimer / 2) * 55e-4;
          if (intensity > 8e-4 && this.cameras?.main) {
            this.cameras.main.shake(90, intensity, false);
          }
        } else if (this.simTimer < 4.6) {
          this.simPhase = "surge";
          if (prevPhase !== "surge") {
            this.audio?.playSfx("surge", { volume: 0.78 });
            this.bus?.emit("sim:phase", {
              phase: "surge",
              label: this.scenario.stormLabel
            });
          }
        } else {
          this.simPhase = "complete";
          this.screen = "gameover";
          this.lastOutcome = evaluateDisaster(this.scenario, this.sectors);
          this.lastGrade = this.lastOutcome.grade;
          this.score = this.lastOutcome.score;
          this.audio?.playSfx("results", { volume: 0.8 });
          this.bus?.emit("sim:complete", this.lastOutcome);
          this.emitFullState();
        }
      }
    }
    simDeterministic(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(stepDt);
      }
      this.redrawFrame();
    }
    setPaused(p) {
      this.paused = p;
    }
    startGame() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playSfx("select", { volume: 0.7 });
      this.screen = "playing";
      this.simPhase = "idle";
      this.simTimer = 0;
      const hot = this.findHighestRiskSector();
      if (hot) {
        this.selectedCol = hot.col;
        this.selectedRow = hot.row;
      }
      this.emitFullState();
    }
    loadScenario(index) {
      const safeIdx = (index % SCENARIOS.length + SCENARIOS.length) % SCENARIOS.length;
      this.scenarioIndex = safeIdx;
      this.scenario = SCENARIOS[safeIdx];
      this.sectors = cloneScenarioSectors(this.scenario);
      this.screen = "playing";
      this.simPhase = "idle";
      this.simTimer = 0;
      this.lastOutcome = null;
      this.bgImage?.setTint(this.scenario.mapTint);
      this.rebuildSectorSprites();
      this.layoutSectorSprites();
      const hot = this.findHighestRiskSector();
      if (hot) {
        this.selectedCol = hot.col;
        this.selectedRow = hot.row;
      } else {
        this.selectedCol = -1;
        this.selectedRow = -1;
      }
      this.audio?.playSfx("select", { volume: 0.65 });
      this.emitFullState();
    }
    retryCurrentScenario() {
      this.screen = "playing";
      this.simPhase = "idle";
      this.simTimer = 0;
      this.lastOutcome = null;
      this.audio?.playSfx("select", { volume: 0.65 });
      this.emitFullState();
    }
    clearAllocations() {
      if (this.screen !== "playing") return;
      for (const s of this.sectors) {
        s.mitigations.retrofit = false;
        s.mitigations.mangrove = false;
        s.mitigations.siren = false;
      }
      this.syncMitigationSprites();
      this.audio?.playSfx("refund", { volume: 0.65 });
      this.emitFullState();
    }
    toggleLayer(layer) {
      this.audio?.unlockAndStartBgm();
      this.layers[layer] = !this.layers[layer];
      this.audio?.playSfx("toggle", { volume: 0.65 });
      this.syncMitigationSprites();
      this.emitFullState();
    }
    selectSector(col, row) {
      if (col < 0 || col >= this.scenario.cols || row < 0 || row >= this.scenario.rows) return;
      this.selectedCol = col;
      this.selectedRow = row;
      const sec = this.getSector(col, row);
      if (sec && isHighRiskSector(sec) && !isSectorWellMitigated(sec, this.sectors)) {
        this.audio?.playSfx("warning", { volume: 0.55 });
      } else {
        this.audio?.playSfx("select", { volume: 0.6 });
      }
      this.emitFullState();
    }
    deselectSector() {
      this.selectedCol = -1;
      this.selectedRow = -1;
      this.emitFullState();
    }
    toggleMitigation(type) {
      if (this.screen !== "playing") return;
      const sec = this.getSelectedSector();
      if (!sec) return;
      const check = canFundMitigation(sec, type);
      if (!check.allowed) {
        this.audio?.playSfx("warning", { volume: 0.5 });
        return;
      }
      const spec = MITIGATION_SPECS[type];
      const currentlyFunded = sec.mitigations[type];
      if (currentlyFunded) {
        sec.mitigations[type] = false;
        this.audio?.playSfx("refund", { volume: 0.7 });
      } else {
        const remaining = this.scenario.budget - computeBudgetSpent(this.sectors);
        if (remaining < spec.cost) {
          this.audio?.playSfx("warning", { volume: 0.65 });
          this.bus?.emit("hud:toast", `Insufficient budget \u2014 need $${spec.cost}M ($${remaining}M left)`);
          return;
        }
        sec.mitigations[type] = true;
        this.audio?.playSfx("fund", { volume: 0.75 });
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(14);
        }
      }
      this.syncMitigationSprites();
      this.emitFullState();
    }
    runSimulation() {
      if (this.screen !== "playing") return;
      this.audio?.unlockAndStartBgm();
      this.screen = "simulating";
      this.simTimer = 0;
      this.simPhase = "idle";
      this.lastOutcome = evaluateDisaster(this.scenario, this.sectors);
      this.emitFullState();
    }
    getStateSnapshot() {
      const spent = computeBudgetSpent(this.sectors);
      const selected = this.getSelectedSector();
      let highRiskUnmitigated = 0;
      let protectedSectors = 0;
      for (const s of this.sectors) {
        if (isSectorProtected(s)) protectedSectors++;
        if (isHighRiskSector(s) && !isSectorWellMitigated(s, this.sectors)) {
          highRiskUnmitigated++;
        }
      }
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, 5 - highRiskUnmitigated),
        scenarioIndex: this.scenarioIndex,
        scenarioTitle: this.scenario.title,
        budgetTotal: this.scenario.budget,
        budgetRemaining: this.scenario.budget - spent,
        layers: { ...this.layers },
        selectedSectorId: selected ? selected.id : null,
        highRiskUnmitigated,
        protectedSectors,
        muted: this.audio?.isMuted() ?? false,
        simPhase: this.simPhase,
        lastGrade: this.lastGrade,
        player: {
          x: selected ? Math.round(this.mapRect.x + (selected.col + 0.5) * this.mapRect.cellW) : 0,
          y: selected ? Math.round(this.mapRect.y + (selected.row + 0.5) * this.mapRect.cellH) : 0,
          selectedCol: this.selectedCol,
          selectedRow: this.selectedRow
        }
      };
    }
    getSelectedSector() {
      if (this.selectedCol < 0 || this.selectedRow < 0) return null;
      return this.getSector(this.selectedCol, this.selectedRow);
    }
    getScenario() {
      return this.scenario;
    }
    getSectors() {
      return this.sectors;
    }
    getSector(col, row) {
      const idx = row * this.scenario.cols + col;
      return this.sectors[idx] ?? null;
    }
    findHighestRiskSector() {
      let best = null;
      let bestScore = -1;
      for (const s of this.sectors) {
        if (s.terrain === "ocean") continue;
        const risk = (s.seismicRisk + s.surgeRisk) * (s.population / 1e3);
        if (risk > bestScore) {
          bestScore = risk;
          best = s;
        }
      }
      return best;
    }
    emitFullState() {
      this.bus?.emit("state:changed", {
        snapshot: this.getStateSnapshot(),
        scenario: this.scenario,
        selectedSector: this.getSelectedSector(),
        sectors: this.sectors
      });
    }
    computeMapRect(vw, vh) {
      const isPortrait = vw < 680;
      const isCompact = vw < 980 || vh < 520;
      let topInset = isCompact ? 50 : 60;
      let bottomInset = isCompact ? 14 : 20;
      let leftInset = 236;
      let rightInset = 282;
      if (isPortrait) {
        topInset = 54;
        leftInset = 14;
        rightInset = 14;
        bottomInset = Math.round(vh * 0.44);
      } else if (isCompact) {
        leftInset = 178;
        rightInset = 208;
      }
      const availW = Math.max(240, vw - leftInset - rightInset - 20);
      const availH = Math.max(160, vh - topInset - bottomInset - 18);
      const targetAspect = this.scenario.cols / this.scenario.rows;
      let mapW = availW;
      let mapH = mapW / targetAspect;
      if (mapH > availH) {
        mapH = availH;
        mapW = mapH * targetAspect;
      }
      const x = Math.round(leftInset + (availW - mapW) / 2 + 10);
      const y = Math.round(topInset + (availH - mapH) / 2 + 10);
      return {
        x,
        y,
        width: Math.round(mapW),
        height: Math.round(mapH),
        cellW: mapW / this.scenario.cols,
        cellH: mapH / this.scenario.rows
      };
    }
    handleResize(gameSize) {
      const vw = gameSize.width || window.innerWidth;
      const vh = gameSize.height || window.innerHeight;
      this.cameras.main.setViewport(0, 0, vw, vh);
      this.mapRect = this.computeMapRect(vw, vh);
      if (this.bgImage) {
        this.bgImage.setPosition(this.mapRect.x, this.mapRect.y);
        this.bgImage.setDisplaySize(this.mapRect.width, this.mapRect.height);
      }
      this.rebuildCoordLabels();
      this.layoutSectorSprites();
      this.redrawFrame();
    }
    clearCoordLabels() {
      for (const lbl of this.coordLabels) {
        lbl.destroy();
      }
      this.coordLabels = [];
    }
    rebuildCoordLabels() {
      this.clearCoordLabels();
      const { x, y, cellW, cellH } = this.mapRect;
      const fontSize = cellW < 42 ? "9px" : "11px";
      const style = {
        fontFamily: '"Space Mono", monospace',
        fontSize,
        color: "#7dd3fc"
      };
      for (let c = 0; c < this.scenario.cols; c++) {
        const lbl = this.add.text(x + (c + 0.5) * cellW, y - 10, String(c + 1).padStart(2, "0"), style).setOrigin(0.5, 0.5).setAlpha(0.75).setDepth(5);
        this.coordLabels.push(lbl);
      }
      const rowLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      for (let r = 0; r < this.scenario.rows; r++) {
        const lbl = this.add.text(x - 11, y + (r + 0.5) * cellH, rowLetters[r], style).setOrigin(0.5, 0.5).setAlpha(0.75).setDepth(5);
        this.coordLabels.push(lbl);
      }
    }
    clearSectorSprites() {
      for (const entry of this.sectorSprites.values()) {
        entry.city?.destroy();
        entry.retrofit?.destroy();
        entry.mangrove?.destroy();
        entry.siren?.destroy();
        entry.popLabel?.destroy();
      }
      this.sectorSprites.clear();
    }
    rebuildSectorSprites() {
      this.clearSectorSprites();
      for (const s of this.sectors) {
        if (s.terrain === "ocean") continue;
        const entry = {};
        if (s.population >= 12e3) {
          entry.city = this.add.image(0, 0, "city_hub").setOrigin(0.5, 0.5).setAlpha(0.88);
          this.spriteLayer.add(entry.city);
        }
        if (s.population >= 24e3) {
          entry.popLabel = this.add.text(0, 0, `${Math.round(s.population / 1e3)}k`, {
            fontFamily: '"Space Mono", monospace',
            fontSize: "10px",
            color: "#fef3c7",
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            padding: { x: 3, y: 1 }
          }).setOrigin(0.5, 1);
          this.spriteLayer.add(entry.popLabel);
        }
        entry.retrofit = this.add.image(0, 0, "mitigation_retrofit").setOrigin(0.5, 0.5).setVisible(false);
        entry.mangrove = this.add.image(0, 0, "mitigation_mangrove").setOrigin(0.5, 0.5).setVisible(false);
        entry.siren = this.add.image(0, 0, "mitigation_siren").setOrigin(0.5, 0.5).setVisible(false);
        this.spriteLayer.add([entry.retrofit, entry.mangrove, entry.siren]);
        this.sectorSprites.set(s.id, entry);
      }
      this.syncMitigationSprites();
    }
    layoutSectorSprites() {
      const { x, y, cellW, cellH } = this.mapRect;
      const minDim = Math.min(cellW, cellH);
      for (const s of this.sectors) {
        const entry = this.sectorSprites.get(s.id);
        if (!entry) continue;
        const cx = x + (s.col + 0.5) * cellW;
        const cy = y + (s.row + 0.5) * cellH;
        if (entry.city) {
          const popFactor = s.population >= 5e4 ? 0.56 : s.population >= 3e4 ? 0.48 : 0.38;
          const size = minDim * popFactor;
          entry.city.setPosition(cx, cy).setDisplaySize(size, size);
        }
        if (entry.popLabel) {
          entry.popLabel.setPosition(cx, y + (s.row + 0.96) * cellH);
          entry.popLabel.setFontSize(minDim < 44 ? 8 : 10);
        }
        const iconSize = Math.max(15, minDim * 0.35);
        if (entry.retrofit) {
          entry.retrofit.setPosition(x + (s.col + 0.24) * cellW, y + (s.row + 0.24) * cellH).setDisplaySize(iconSize, iconSize);
        }
        if (entry.mangrove) {
          entry.mangrove.setPosition(x + (s.col + 0.24) * cellW, y + (s.row + 0.62) * cellH).setDisplaySize(iconSize * 1.02, iconSize * 1.02);
        }
        if (entry.siren) {
          entry.siren.setPosition(x + (s.col + 0.76) * cellW, y + (s.row + 0.24) * cellH).setDisplaySize(iconSize * 0.92, iconSize * 0.92);
        }
      }
      this.syncMitigationSprites();
    }
    syncMitigationSprites() {
      for (const s of this.sectors) {
        const entry = this.sectorSprites.get(s.id);
        if (!entry) continue;
        if (entry.city) {
          entry.city.setVisible(this.layers.population);
        }
        if (entry.popLabel) {
          entry.popLabel.setVisible(this.layers.population);
        }
        entry.retrofit?.setVisible(s.mitigations.retrofit);
        entry.mangrove?.setVisible(s.mitigations.mangrove);
        entry.siren?.setVisible(s.mitigations.siren);
      }
    }
    screenToCell(px, py) {
      const { x, y, width, height, cellW, cellH } = this.mapRect;
      if (px < x || px >= x + width || py < y || py >= y + height) return null;
      const col = Math.floor((px - x) / cellW);
      const row = Math.floor((py - y) / cellH);
      if (col < 0 || col >= this.scenario.cols || row < 0 || row >= this.scenario.rows) return null;
      return { col, row };
    }
    pollGamepad(dt) {
      if (this.screen !== "playing") return;
      if (this.padCooldown > 0) {
        this.padCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (!pad) return;
      const dx = Math.abs(pad.axes[0] ?? 0) > 0.5 ? Math.sign(pad.axes[0]) : pad.buttons[15]?.pressed ? 1 : pad.buttons[14]?.pressed ? -1 : 0;
      const dy = Math.abs(pad.axes[1] ?? 0) > 0.5 ? Math.sign(pad.axes[1]) : pad.buttons[13]?.pressed ? 1 : pad.buttons[12]?.pressed ? -1 : 0;
      if (dx !== 0 || dy !== 0) {
        const curCol = this.selectedCol < 0 ? 6 : this.selectedCol;
        const curRow = this.selectedRow < 0 ? 3 : this.selectedRow;
        const nextCol = import_phaser.default.Math.Clamp(curCol + dx, 0, this.scenario.cols - 1);
        const nextRow = import_phaser.default.Math.Clamp(curRow + dy, 0, this.scenario.rows - 1);
        this.selectSector(nextCol, nextRow);
        this.padCooldown = 0.18;
        return;
      }
      if (pad.buttons[0]?.pressed) {
        this.toggleMitigation("retrofit");
        this.padCooldown = 0.25;
      } else if (pad.buttons[1]?.pressed) {
        this.toggleMitigation("mangrove");
        this.padCooldown = 0.25;
      } else if (pad.buttons[2]?.pressed) {
        this.toggleMitigation("siren");
        this.padCooldown = 0.25;
      } else if (pad.buttons[9]?.pressed) {
        this.runSimulation();
        this.padCooldown = 0.4;
      }
    }
    redrawFrame() {
      const { x, y, width, height, cellW, cellH } = this.mapRect;
      const t = this.elapsed;
      this.heatGfx.clear();
      this.frameGfx.clear();
      this.vectorGfx.clear();
      this.fxGfx.clear();
      this.frameGfx.lineStyle(1.5, 3718648, 0.45);
      this.frameGfx.strokeRect(x - 1, y - 1, width + 2, height + 2);
      for (const s of this.sectors) {
        const sx = x + s.col * cellW;
        const sy = y + s.row * cellH;
        const cx = sx + cellW * 0.5;
        const cy = sy + cellH * 0.5;
        this.frameGfx.lineStyle(1, 9741240, s.terrain === "ocean" ? 0.08 : 0.16);
        this.frameGfx.strokeRect(sx, sy, cellW, cellH);
        if (s.terrain === "ocean") continue;
        if (this.layers.faults && s.seismicRisk >= 0.22) {
          const alpha = 0.12 + s.seismicRisk * 0.34;
          const color = s.seismicRisk >= 0.65 ? 15680580 : 16347926;
          this.heatGfx.fillStyle(color, alpha);
          this.heatGfx.fillRect(sx + 1, sy + 1, cellW - 2, cellH - 2);
        }
        if (this.layers.surge && s.surgeRisk >= 0.18) {
          const alpha = 0.14 + s.surgeRisk * 0.36;
          const color = s.surgeRisk >= 0.65 ? 440020 : 3718648;
          this.heatGfx.fillStyle(color, alpha);
          this.heatGfx.fillRect(sx + 1, sy + 1, cellW - 2, cellH - 2);
          this.vectorGfx.lineStyle(1.2, 6809849, 0.5);
          const inset = 5;
          this.vectorGfx.strokeRoundedRect(sx + inset, sy + inset, cellW - inset * 2, cellH - inset * 2, 4);
        }
        if (this.layers.population && s.population >= 1e4) {
          const popNorm = Math.min(1, s.population / 64e3);
          const popColor = popNorm >= 0.65 ? 16478597 : 16498468;
          this.heatGfx.fillStyle(popColor, 0.12 + popNorm * 0.2);
          this.heatGfx.fillCircle(cx, cy, Math.min(cellW, cellH) * (0.28 + popNorm * 0.16));
        }
        if (isSectorProtected(s)) {
          this.vectorGfx.lineStyle(2, 1096065, 0.85);
          this.vectorGfx.strokeRect(sx + 2, sy + 2, cellW - 4, cellH - 4);
        }
        if (isHighRiskSector(s) && !isSectorWellMitigated(s, this.sectors)) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + s.col * 0.7 + s.row * 0.9);
          const baseR = Math.min(cellW, cellH) * 0.36;
          const r = baseR + pulse * 4;
          this.vectorGfx.lineStyle(2.2, 16726832, 0.45 + pulse * 0.5);
          this.vectorGfx.strokeCircle(cx, cy, r);
          this.vectorGfx.lineStyle(1, 16557477, 0.25 + pulse * 0.35);
          this.vectorGfx.strokeCircle(cx, cy, r + 3.5);
        }
        if (s.col === this.hoverCol && s.row === this.hoverRow && this.screen === "playing") {
          this.vectorGfx.lineStyle(1.8, 14870768, 0.75);
          this.vectorGfx.strokeRect(sx + 1, sy + 1, cellW - 2, cellH - 2);
        }
        if (s.col === this.selectedCol && s.row === this.selectedRow) {
          const corner = Math.min(cellW, cellH) * 0.24;
          this.vectorGfx.lineStyle(2.5, 3718648, 1);
          this.vectorGfx.beginPath();
          this.vectorGfx.moveTo(sx + 1, sy + corner);
          this.vectorGfx.lineTo(sx + 1, sy + 1);
          this.vectorGfx.lineTo(sx + corner, sy + 1);
          this.vectorGfx.moveTo(sx + cellW - corner, sy + 1);
          this.vectorGfx.lineTo(sx + cellW - 1, sy + 1);
          this.vectorGfx.lineTo(sx + cellW - 1, sy + corner);
          this.vectorGfx.moveTo(sx + cellW - 1, sy + cellH - corner);
          this.vectorGfx.lineTo(sx + cellW - 1, sy + cellH - 1);
          this.vectorGfx.lineTo(sx + cellW - corner, sy + cellH - 1);
          this.vectorGfx.moveTo(sx + corner, sy + cellH - 1);
          this.vectorGfx.lineTo(sx + 1, sy + cellH - 1);
          this.vectorGfx.lineTo(sx + 1, sy + cellH - corner);
          this.vectorGfx.strokePath();
        }
      }
      if (this.layers.faults || this.simPhase === "quake") {
        const quakeBoost = this.simPhase === "quake" ? 1 : 0;
        const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);
        for (const line of this.scenario.faultLines) {
          this.vectorGfx.lineStyle(quakeBoost ? 10 : 7, 15680580, quakeBoost ? 0.55 : 0.25 * pulse);
          this.strokeGridPolyline(this.vectorGfx, line);
          this.vectorGfx.lineStyle(quakeBoost ? 3.5 : 2.4, quakeBoost ? 16707722 : 16742473, 0.95);
          this.strokeGridPolyline(this.vectorGfx, line);
        }
        const ex = x + this.scenario.epicenter.col * cellW;
        const ey = y + this.scenario.epicenter.row * cellH;
        const er = 6 + 2 * Math.sin(t * 4);
        this.vectorGfx.lineStyle(2, 16707722, 0.9);
        this.vectorGfx.strokeCircle(ex, ey, er);
      }
      if (this.layers.surge || this.simPhase === "surge") {
        const pts = this.scenario.stormTrack;
        this.vectorGfx.lineStyle(8, 440020, 0.18);
        this.strokeGridPolyline(this.vectorGfx, pts);
        this.vectorGfx.lineStyle(2, 6809849, 0.85);
        this.strokeDashedGridPolyline(this.vectorGfx, pts, 8, 6, t * 24 % 14);
        if (this.simPhase !== "surge") {
          const start = pts[0];
          const sx = x + start.col * cellW;
          const sy = y + start.row * cellH;
          this.drawCycloneSpiral(this.vectorGfx, sx, sy, 14, t * 2.4, 0.72);
        }
      }
      if (this.screen === "simulating") {
        this.drawDisasterFx();
      }
    }
    drawDisasterFx() {
      const { x, y, width, cellW, cellH } = this.mapRect;
      const impacts = this.lastOutcome?.sectorImpacts ?? [];
      if (this.simPhase === "quake") {
        const p = import_phaser.default.Math.Clamp(this.simTimer / 2.2, 0, 1);
        const ex = x + this.scenario.epicenter.col * cellW;
        const ey = y + this.scenario.epicenter.row * cellH;
        const maxR = width * 0.85;
        for (let w = 0; w < 3; w++) {
          const wp = import_phaser.default.Math.Clamp((p - w * 0.16) / 0.7, 0, 1);
          if (wp <= 0 || wp >= 1) continue;
          const r = wp * maxR;
          const alpha = (1 - wp) * 0.85;
          this.fxGfx.lineStyle(w === 0 ? 5 : 2.5, w === 0 ? 16707722 : 16347926, alpha);
          this.fxGfx.strokeCircle(ex, ey, r);
        }
        const waveR = p * maxR;
        for (const imp of impacts) {
          const cx = x + (imp.col + 0.5) * cellW;
          const cy = y + (imp.row + 0.5) * cellH;
          const d = Math.hypot(cx - ex, cy - ey);
          if (d < waveR && d > waveR - cellW * 2.2) {
            const sec = this.getSector(imp.col, imp.row);
            const shielded = sec?.mitigations.retrofit || sec?.mitigations.siren;
            this.fxGfx.fillStyle(shielded ? 1096065 : 15680580, shielded ? 0.35 : 0.45);
            this.fxGfx.fillRect(x + imp.col * cellW + 2, y + imp.row * cellH + 2, cellW - 4, cellH - 4);
          }
        }
      } else if (this.simPhase === "surge") {
        const p = import_phaser.default.Math.Clamp((this.simTimer - 2.2) / 2.4, 0, 1);
        const pts = this.scenario.stormTrack;
        const pos = this.sampleGridPolyline(pts, p);
        const cx = x + pos.col * cellW;
        const cy = y + pos.row * cellH;
        this.fxGfx.fillStyle(440020, 0.16);
        this.fxGfx.fillCircle(cx, cy, cellW * 1.45);
        this.drawCycloneSpiral(this.fxGfx, cx, cy, cellW * 0.85, this.elapsed * 6.5, 0.95);
        if (p > 0.32) {
          const surgeP = (p - 0.32) / 0.68;
          for (const imp of impacts) {
            const sec = this.getSector(imp.col, imp.row);
            if (!sec || sec.surgeRisk < 0.25) continue;
            const sx = x + (imp.col + 0.5) * cellW;
            const sy = y + (imp.row + 0.5) * cellH;
            const buffered = sec.mitigations.mangrove;
            const pulse = Math.sin(surgeP * Math.PI);
            this.fxGfx.fillStyle(buffered ? 1096065 : 3718648, 0.42 * pulse);
            this.fxGfx.fillRect(x + imp.col * cellW + 2, y + imp.row * cellH + 2, cellW - 4, cellH - 4);
            if (buffered) {
              this.fxGfx.lineStyle(2.5, 3462041, 0.9 * pulse);
              this.fxGfx.strokeCircle(sx, sy, cellW * 0.42 * (0.7 + 0.3 * surgeP));
            }
          }
        }
      }
    }
    drawCycloneSpiral(gfx, cx, cy, radius, angleOffset, alpha) {
      gfx.lineStyle(2.5, 10875900, alpha);
      gfx.strokeCircle(cx, cy, radius * 0.26);
      for (let arm = 0; arm < 3; arm++) {
        const baseAngle = angleOffset + arm * Math.PI * 2 / 3;
        gfx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const f = i / 16;
          const a = baseAngle + f * 2.1;
          const r = radius * (0.28 + f * 0.72);
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) gfx.moveTo(px, py);
          else gfx.lineTo(px, py);
        }
        gfx.strokePath();
      }
    }
    strokeGridPolyline(gfx, pts) {
      const { x, y, cellW, cellH } = this.mapRect;
      if (pts.length < 2) return;
      gfx.beginPath();
      gfx.moveTo(x + pts[0].col * cellW, y + pts[0].row * cellH);
      for (let i = 1; i < pts.length; i++) {
        gfx.lineTo(x + pts[i].col * cellW, y + pts[i].row * cellH);
      }
      gfx.strokePath();
    }
    strokeDashedGridPolyline(gfx, pts, dashLen, gapLen, offset) {
      const { x, y, cellW, cellH } = this.mapRect;
      const cycle = dashLen + gapLen;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = x + pts[i].col * cellW;
        const ay = y + pts[i].row * cellH;
        const bx = x + pts[i + 1].col * cellW;
        const by = y + pts[i + 1].row * cellH;
        const dist = Math.hypot(bx - ax, by - ay);
        if (dist <= 0) continue;
        const ux = (bx - ax) / dist;
        const uy = (by - ay) / dist;
        let d = -offset;
        while (d < dist) {
          const s = Math.max(0, d);
          const e = Math.min(dist, d + dashLen);
          if (e > s) {
            gfx.beginPath();
            gfx.moveTo(ax + ux * s, ay + uy * s);
            gfx.lineTo(ax + ux * e, ay + uy * e);
            gfx.strokePath();
          }
          d += cycle;
        }
      }
    }
    sampleGridPolyline(pts, t) {
      if (pts.length === 0) return { col: 0, row: 0 };
      if (pts.length === 1) return pts[0];
      const scaled = import_phaser.default.Math.Clamp(t, 0, 1) * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(scaled));
      const frac = scaled - i;
      return {
        col: pts[i].col + (pts[i + 1].col - pts[i].col) * frac,
        row: pts[i].row + (pts[i + 1].row - pts[i].row) * frac
      };
    }
  };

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
  var AudioController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.65,
        muteStorageKey: "faultline_surge_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/tactical_ambient.mp3",
        toggle: "assets/audio/sfx_toggle.wav",
        select: "assets/audio/sfx_select.wav",
        fund: "assets/audio/sfx_fund.wav",
        refund: "assets/audio/sfx_refund.wav",
        warning: "assets/audio/sfx_warning.wav",
        quake: "assets/audio/sfx_quake.wav",
        surge: "assets/audio/sfx_surge.wav",
        results: "assets/audio/sfx_results.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
      }
    }
    playSfx(key, opts) {
      this.manager.unlock();
      this.manager.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.manager.unlock();
      const next = this.manager.toggleMute();
      if (!next && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/ui/hud.ts
  var HudController = class {
    bus;
    scene;
    audio;
    toastTimeout = null;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("btn-start");
    hudRoot = document.getElementById("hud-root");
    scenarioBadge = document.getElementById("hud-scenario-title");
    hazardSub = document.getElementById("hud-hazard-sub");
    budgetVal = document.getElementById("hud-budget-val");
    budgetBar = document.getElementById("hud-budget-fill");
    alertsVal = document.getElementById("hud-alerts-val");
    muteBtn = document.getElementById("btn-mute");
    runBtn = document.getElementById("btn-run-sim");
    clearBtn = document.getElementById("btn-clear-budget");
    chkFaults = document.getElementById("layer-faults");
    chkSurge = document.getElementById("layer-surge");
    chkPop = document.getElementById("layer-population");
    inspectorEmpty = document.getElementById("inspector-empty");
    inspectorContent = document.getElementById("inspector-content");
    secTitle = document.getElementById("sec-title");
    secTerrain = document.getElementById("sec-terrain");
    secPop = document.getElementById("sec-pop");
    secStatus = document.getElementById("sec-status");
    secQuakeBar = document.getElementById("sec-quake-bar");
    secQuakePct = document.getElementById("sec-quake-pct");
    secSurgeBar = document.getElementById("sec-surge-bar");
    secSurgePct = document.getElementById("sec-surge-pct");
    mitList = document.getElementById("mitigation-list");
    simBanner = document.getElementById("sim-banner");
    simBannerText = document.getElementById("sim-banner-text");
    toastEl = document.getElementById("hud-toast");
    resultsModal = document.getElementById("results-modal");
    resGrade = document.getElementById("res-grade");
    resSubtitle = document.getElementById("res-subtitle");
    resCasBase = document.getElementById("res-cas-base");
    resCasMit = document.getElementById("res-cas-mit");
    resCasSaved = document.getElementById("res-cas-saved");
    resCostBase = document.getElementById("res-cost-base");
    resCostMit = document.getElementById("res-cost-mit");
    resCostSaved = document.getElementById("res-cost-saved");
    resBudgetUsed = document.getElementById("res-budget-used");
    resHighlights = document.getElementById("res-highlights");
    resVulns = document.getElementById("res-vulns");
    btnRetry = document.getElementById("btn-retry");
    btnNext = document.getElementById("btn-next-scenario");
    sceneReady = false;
    constructor(bus, scene, audio) {
      this.bus = bus;
      this.scene = scene;
      this.audio = audio;
      this.startBtn.disabled = true;
      this.bindEvents();
      this.bindBus();
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        if (!this.sceneReady) return;
        this.scene.startGame();
      });
      this.chkFaults.addEventListener("change", () => this.scene.toggleLayer("faults"));
      this.chkSurge.addEventListener("change", () => this.scene.toggleLayer("surge"));
      this.chkPop.addEventListener("change", () => this.scene.toggleLayer("population"));
      this.runBtn.addEventListener("click", () => this.scene.runSimulation());
      this.clearBtn.addEventListener("click", () => this.scene.clearAllocations());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.updateMuteButton(muted);
      });
      this.btnRetry.addEventListener("click", () => {
        this.resultsModal.classList.add("hidden");
        this.scene.retryCurrentScenario();
      });
      this.btnNext.addEventListener("click", () => {
        this.resultsModal.classList.add("hidden");
        const snap = this.scene.getStateSnapshot();
        const nextIndex = (snap.scenarioIndex + 1) % SCENARIOS.length;
        this.scene.loadScenario(nextIndex);
      });
      window.addEventListener("keydown", (e) => {
        const snap = this.scene.getStateSnapshot();
        if (snap.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          if (this.sceneReady) {
            e.preventDefault();
            this.scene.startGame();
          }
          return;
        }
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.updateMuteButton(muted);
        } else if (snap.screen === "playing") {
          if (e.key === "1") this.scene.toggleLayer("faults");
          else if (e.key === "2") this.scene.toggleLayer("surge");
          else if (e.key === "3") this.scene.toggleLayer("population");
          else if (e.key === "Escape") this.scene.deselectSector();
        }
      });
    }
    bindBus() {
      this.bus.on("scene:ready", () => {
        this.sceneReady = true;
        this.startBtn.disabled = false;
        this.updateMuteButton(this.audio.isMuted());
      });
      this.bus.on(
        "state:changed",
        (payload) => {
          this.renderState(payload.snapshot, payload.scenario, payload.selectedSector, payload.sectors);
        }
      );
      this.bus.on("sim:phase", (payload) => {
        this.simBanner.classList.remove("hidden", "phase-quake", "phase-surge");
        this.simBanner.classList.add(payload.phase === "quake" ? "phase-quake" : "phase-surge");
        this.simBannerText.textContent = payload.label;
      });
      this.bus.on("sim:complete", (outcome) => {
        this.simBanner.classList.add("hidden");
        this.renderResults(outcome);
      });
      this.bus.on("hud:toast", (msg) => {
        this.showToast(msg);
      });
    }
    updateMuteButton(muted) {
      this.muteBtn.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.muteBtn.classList.toggle("is-muted", muted);
    }
    showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove("hidden");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastEl.classList.add("hidden");
        this.toastTimeout = null;
      }, 2400);
    }
    renderState(snap, scenario, selected, sectors) {
      const isTitle = snap.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudRoot.classList.toggle("hidden", isTitle);
      if (snap.screen !== "gameover") {
        this.resultsModal.classList.add("hidden");
      }
      if (snap.screen !== "simulating") {
        this.simBanner.classList.add("hidden");
      }
      this.scenarioBadge.textContent = `${scenario.title.toUpperCase()} (${scenario.index + 1}/${SCENARIOS.length})`;
      this.hazardSub.textContent = scenario.hazardSummary;
      this.budgetVal.textContent = `$${snap.budgetRemaining}M / $${snap.budgetTotal}M`;
      const budgetPct = Math.max(0, Math.min(100, snap.budgetRemaining / snap.budgetTotal * 100));
      this.budgetBar.style.width = `${budgetPct}%`;
      this.budgetBar.classList.toggle("is-low", snap.budgetRemaining <= 15);
      this.alertsVal.textContent = snap.highRiskUnmitigated > 0 ? `${snap.highRiskUnmitigated} EXPOSED` : `${snap.protectedSectors} PROTECTED`;
      this.alertsVal.classList.toggle("status-danger", snap.highRiskUnmitigated > 0);
      this.alertsVal.classList.toggle("status-safe", snap.highRiskUnmitigated === 0);
      this.runBtn.disabled = snap.screen !== "playing";
      this.clearBtn.disabled = snap.screen !== "playing" || snap.budgetRemaining === snap.budgetTotal;
      this.chkFaults.checked = snap.layers.faults;
      this.chkSurge.checked = snap.layers.surge;
      this.chkPop.checked = snap.layers.population;
      this.renderInspector(selected, sectors, snap);
    }
    renderInspector(sector, sectors, snap) {
      if (!sector || sector.terrain === "ocean") {
        this.inspectorEmpty.classList.remove("hidden");
        this.inspectorContent.classList.add("hidden");
        return;
      }
      this.inspectorEmpty.classList.add("hidden");
      this.inspectorContent.classList.remove("hidden");
      this.secTitle.textContent = `${sector.name} (${sector.id})`;
      this.secTerrain.textContent = sector.terrain.toUpperCase();
      this.secPop.textContent = sector.population > 0 ? `${sector.population.toLocaleString()} pop` : "Uninhabited";
      const highRisk = isHighRiskSector(sector);
      const covered = isSectorWellMitigated(sector, sectors);
      const neighborMangrove = sector.terrain !== "coast" && hasAdjacentMangrove(sector, sectors);
      if (highRisk && !covered) {
        this.secStatus.textContent = "HIGH RISK \u2014 UNMITIGATED";
        this.secStatus.className = "sec-status badge-danger";
      } else if (sector.mitigations.retrofit || sector.mitigations.mangrove || sector.mitigations.siren) {
        this.secStatus.textContent = "MITIGATION ACTIVE";
        this.secStatus.className = "sec-status badge-safe";
      } else if (neighborMangrove) {
        this.secStatus.textContent = "INLAND MANGROVE BUFFER";
        this.secStatus.className = "sec-status badge-info";
      } else {
        this.secStatus.textContent = "MODERATE / LOW RISK";
        this.secStatus.className = "sec-status badge-neutral";
      }
      const qPct = Math.round(sector.seismicRisk * 100);
      const sPct = Math.round(sector.surgeRisk * 100);
      this.secQuakeBar.style.width = `${qPct}%`;
      this.secQuakePct.textContent = `${qPct}%`;
      this.secSurgeBar.style.width = `${sPct}%`;
      this.secSurgePct.textContent = `${sPct}%`;
      this.mitList.innerHTML = "";
      const types = ["retrofit", "mangrove", "siren"];
      for (const type of types) {
        const spec = MITIGATION_SPECS[type];
        const check = canFundMitigation(sector, type);
        const isFunded = sector.mitigations[type];
        const canAfford = snap.budgetRemaining >= spec.cost;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mit-card";
        if (isFunded) btn.classList.add("is-funded");
        if (!check.allowed) btn.classList.add("is-ineligible");
        else if (!isFunded && !canAfford) btn.classList.add("is-unaffordable");
        btn.disabled = snap.screen !== "playing" || !check.allowed;
        const actionLabel = isFunded ? `REFUND +$${spec.cost}M` : !check.allowed ? check.reason ?? "N/A" : `FUND $${spec.cost}M`;
        btn.innerHTML = `
        <div class="mit-head">
          <span class="mit-name">${spec.name}</span>
          <span class="mit-action">${actionLabel}</span>
        </div>
        <div class="mit-desc">${spec.description}</div>
      `;
        btn.addEventListener("click", () => {
          this.scene.toggleMitigation(type);
        });
        this.mitList.appendChild(btn);
      }
    }
    renderResults(outcome) {
      this.resultsModal.classList.remove("hidden");
      this.resGrade.textContent = outcome.grade;
      this.resGrade.className = `grade-badge grade-${outcome.grade.toLowerCase()}`;
      this.resSubtitle.textContent = `${outcome.scenarioTitle} \u2014 Resilience Score ${outcome.score}/1000`;
      this.resCasBase.textContent = outcome.baselineCasualties.toLocaleString();
      this.resCasMit.textContent = outcome.mitigatedCasualties.toLocaleString();
      this.resCasSaved.textContent = `-${outcome.casualtyReductionPct}% (${outcome.casualtiesPrevented.toLocaleString()} saved)`;
      this.resCostBase.textContent = `$${outcome.baselineCost}M`;
      this.resCostMit.textContent = `$${outcome.mitigatedCost}M`;
      this.resCostSaved.textContent = `-${outcome.costReductionPct}% ($${outcome.costSaved}M saved)`;
      this.resBudgetUsed.textContent = `Budget Deployed: $${outcome.budgetSpent}M / $${outcome.budgetTotal}M across ${outcome.protectedCount} sectors`;
      this.resHighlights.innerHTML = outcome.highlights.map((h) => `<li>${h}</li>`).join("");
      this.resVulns.innerHTML = outcome.vulnerabilities.map((v) => `<li>${v}</li>`).join("");
      const snap = this.scene.getStateSnapshot();
      const isLast = snap.scenarioIndex >= SCENARIOS.length - 1;
      this.btnNext.textContent = isLast ? "PLAY AGAIN" : "NEXT SCENARIO";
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
    const bus = new eventemitter3_default();
    const audio = new AudioController();
    void audio.preload();
    const mapScene = new MapScene();
    new HudController(bus, mapScene, audio);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070d14",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "default"
      },
      scene: [mapScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.scene.start("MapScene", { bus, audio });
    game.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
    });
    const handle = {
      get state() {
        return mapScene.getStateSnapshot();
      },
      sim(seconds) {
        mapScene.simDeterministic(seconds);
      },
      pause() {
        mapScene.setPaused(true);
      },
      resume() {
        mapScene.setPaused(false);
      },
      startGame() {
        mapScene.startGame();
      },
      selectSector(col, row) {
        mapScene.selectSector(col, row);
      },
      toggleLayer(layer) {
        mapScene.toggleLayer(layer);
      },
      toggleMitigation(type) {
        mapScene.toggleMitigation(type);
      },
      runSimulation() {
        mapScene.runSimulation();
      },
      loadScenario(index) {
        mapScene.loadScenario(index);
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWxVdlVMVy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zY2VuZXMvTWFwU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uL3Jpc2tNb2RlbC50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy91aS9odWQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBNYXBTY2VuZSB9IGZyb20gJy4vc2NlbmVzL01hcFNjZW5lJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvaHVkJztcbmltcG9ydCB0eXBlIHsgR2FtZUhhbmRsZSwgTGF5ZXJTdGF0ZSwgTWl0aWdhdGlvblR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQ29udGludWUgZXZlbiBpZiBmb250IHJlYWRpbmVzcyBjaGVjayByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgbWFwU2NlbmUgPSBuZXcgTWFwU2NlbmUoKTtcbiAgbmV3IEh1ZENvbnRyb2xsZXIoYnVzLCBtYXBTY2VuZSwgYXVkaW8pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMTQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6ICcxMDAlJyxcbiAgICAgIGhlaWdodDogJzEwMCUnLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICBwb3dlclByZWZlcmVuY2U6ICdkZWZhdWx0JyxcbiAgICB9LFxuICAgIHNjZW5lOiBbbWFwU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBQYXNzIHNoYXJlZCBidXMgJiBhdWRpbyBpbnRvIE1hcFNjZW5lIG9uY2UgUGhhc2VyIGNyZWF0ZXMgaXRcbiAgZ2FtZS5zY2VuZS5zdGFydCgnTWFwU2NlbmUnLCB7IGJ1cywgYXVkaW8gfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXZlbnQpID0+IHtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIG1hcFNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIG1hcFNjZW5lLnNpbURldGVybWluaXN0aWMoc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIG1hcFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIG1hcFNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBtYXBTY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdFNlY3Rvcihjb2w6IG51bWJlciwgcm93OiBudW1iZXIpIHtcbiAgICAgIG1hcFNjZW5lLnNlbGVjdFNlY3Rvcihjb2wsIHJvdyk7XG4gICAgfSxcbiAgICB0b2dnbGVMYXllcihsYXllcjoga2V5b2YgTGF5ZXJTdGF0ZSkge1xuICAgICAgbWFwU2NlbmUudG9nZ2xlTGF5ZXIobGF5ZXIpO1xuICAgIH0sXG4gICAgdG9nZ2xlTWl0aWdhdGlvbih0eXBlOiBNaXRpZ2F0aW9uVHlwZSkge1xuICAgICAgbWFwU2NlbmUudG9nZ2xlTWl0aWdhdGlvbih0eXBlKTtcbiAgICB9LFxuICAgIHJ1blNpbXVsYXRpb24oKSB7XG4gICAgICBtYXBTY2VuZS5ydW5TaW11bGF0aW9uKCk7XG4gICAgfSxcbiAgICBsb2FkU2NlbmFyaW8oaW5kZXg6IG51bWJlcikge1xuICAgICAgbWFwU2NlbmUubG9hZFNjZW5hcmlvKGluZGV4KTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0NFTkFSSU9TLCBjbG9uZVNjZW5hcmlvU2VjdG9ycyB9IGZyb20gJy4uL2RhdGEvc2NlbmFyaW9zJztcbmltcG9ydCB7XG4gIGNhbkZ1bmRNaXRpZ2F0aW9uLFxuICBjb21wdXRlQnVkZ2V0U3BlbnQsXG4gIGV2YWx1YXRlRGlzYXN0ZXIsXG4gIGlzSGlnaFJpc2tTZWN0b3IsXG4gIGlzU2VjdG9yUHJvdGVjdGVkLFxuICBpc1NlY3RvcldlbGxNaXRpZ2F0ZWQsXG4gIE1JVElHQVRJT05fU1BFQ1MsXG59IGZyb20gJy4uL3NpbXVsYXRpb24vcmlza01vZGVsJztcbmltcG9ydCB0eXBlIHtcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExheWVyU3RhdGUsXG4gIE1pdGlnYXRpb25UeXBlLFxuICBSZXNpbGllbmNlR3JhZGUsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTZWN0b3JEYXRhLFxuICBTaW11bGF0aW9uT3V0Y29tZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpbyc7XG5cbmludGVyZmFjZSBNYXBSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBjZWxsVzogbnVtYmVyO1xuICBjZWxsSDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2VjdG9yU3ByaXRlcyB7XG4gIGNpdHk/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJldHJvZml0PzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBtYW5ncm92ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgc2lyZW4/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHBvcExhYmVsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG59XG5cbmV4cG9ydCBjbGFzcyBNYXBTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYnVzITogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY2VuYXJpb0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcgPSBTQ0VOQVJJT1NbMF07XG4gIHByaXZhdGUgc2VjdG9yczogU2VjdG9yRGF0YVtdID0gW107XG4gIHByaXZhdGUgbGF5ZXJzOiBMYXllclN0YXRlID0ge1xuICAgIGZhdWx0czogdHJ1ZSxcbiAgICBzdXJnZTogdHJ1ZSxcbiAgICBwb3B1bGF0aW9uOiB0cnVlLFxuICB9O1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRDb2wgPSAtMTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFJvdyA9IC0xO1xuICBwcml2YXRlIGhvdmVyQ29sID0gLTE7XG4gIHByaXZhdGUgaG92ZXJSb3cgPSAtMTtcblxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNpbVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzaW1QaGFzZTogJ2lkbGUnIHwgJ3F1YWtlJyB8ICdzdXJnZScgfCAnY29tcGxldGUnID0gJ2lkbGUnO1xuICBwcml2YXRlIGxhc3RPdXRjb21lOiBTaW11bGF0aW9uT3V0Y29tZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RHcmFkZTogUmVzaWxpZW5jZUdyYWRlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbWFwUmVjdDogTWFwUmVjdCA9IHsgeDogMCwgeTogMCwgd2lkdGg6IDcyMCwgaGVpZ2h0OiA0ODAsIGNlbGxXOiA2MCwgY2VsbEg6IDYwIH07XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzIHJlY3JlYXRlZCBvbiBjcmVhdGUoKVxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZnJhbWVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGVhdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2ZWN0b3JHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29vcmRMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBzZWN0b3JTcHJpdGVzOiBNYXA8c3RyaW5nLCBTZWN0b3JTcHJpdGVzPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBzcHJpdGVMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICAvLyBHYW1lcGFkIHJlcGVhdCB0aHJvdHRsZVxuICBwcml2YXRlIHBhZENvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignTWFwU2NlbmUnKTtcbiAgfVxuXG4gIGluaXQoZGF0YT86IHsgYnVzPzogRXZlbnRFbWl0dGVyOyBhdWRpbz86IEF1ZGlvQ29udHJvbGxlciB9KTogdm9pZCB7XG4gICAgaWYgKGRhdGE/LmJ1cykgdGhpcy5idXMgPSBkYXRhLmJ1cztcbiAgICBpZiAoZGF0YT8uYXVkaW8pIHRoaXMuYXVkaW8gPSBkYXRhLmF1ZGlvO1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnNjZW5hcmlvSW5kZXggPSAwO1xuICAgIHRoaXMuc2NlbmFyaW8gPSBTQ0VOQVJJT1NbMF07XG4gICAgdGhpcy5zZWN0b3JzID0gY2xvbmVTY2VuYXJpb1NlY3RvcnModGhpcy5zY2VuYXJpbyk7XG4gICAgdGhpcy5sYXllcnMgPSB7IGZhdWx0czogdHJ1ZSwgc3VyZ2U6IHRydWUsIHBvcHVsYXRpb246IHRydWUgfTtcbiAgICB0aGlzLnNlbGVjdGVkQ29sID0gLTE7XG4gICAgdGhpcy5zZWxlY3RlZFJvdyA9IC0xO1xuICAgIHRoaXMuaG92ZXJDb2wgPSAtMTtcbiAgICB0aGlzLmhvdmVyUm93ID0gLTE7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnNpbVRpbWVyID0gMDtcbiAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMubGFzdE91dGNvbWUgPSBudWxsO1xuICAgIHRoaXMubGFzdEdyYWRlID0gbnVsbDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29vcmRMYWJlbHMgPSBbXTtcbiAgICB0aGlzLnNlY3RvclNwcml0ZXMgPSBuZXcgTWFwKCk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2dpc19yZWdpb25fbWFwJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnZ2lzX3JlZ2lvbl9tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL2dpc19yZWdpb25fbWFwLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdjaXR5X2h1YicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NpdHlfaHViJywgJ2Fzc2V0cy9zcHJpdGVzL2NpdHlfaHViLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdtaXRpZ2F0aW9uX3JldHJvZml0JykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnbWl0aWdhdGlvbl9yZXRyb2ZpdCcsICdhc3NldHMvc3ByaXRlcy9taXRpZ2F0aW9uX3JldHJvZml0LnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdtaXRpZ2F0aW9uX21hbmdyb3ZlJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnbWl0aWdhdGlvbl9tYW5ncm92ZScsICdhc3NldHMvc3ByaXRlcy9taXRpZ2F0aW9uX21hbmdyb3ZlLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdtaXRpZ2F0aW9uX3NpcmVuJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnbWl0aWdhdGlvbl9zaXJlbicsICdhc3NldHMvc3ByaXRlcy9taXRpZ2F0aW9uX3NpcmVuLnBuZycpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCYWNrZ3JvdW5kQ29sb3IoMHgwNzBkMTQpO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2dpc19yZWdpb25fbWFwJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDEpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRUaW50KHRoaXMuc2NlbmFyaW8ubWFwVGludCk7XG5cbiAgICB0aGlzLmhlYXRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZnJhbWVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuc3ByaXRlTGF5ZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy52ZWN0b3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5yZWJ1aWxkU2VjdG9yU3ByaXRlcygpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUuZ2FtZVNpemUpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVJlc2l6ZShnYW1lU2l6ZSk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuaG92ZXJDb2wgPSAtMTtcbiAgICAgICAgdGhpcy5ob3ZlclJvdyA9IC0xO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5zY3JlZW5Ub0NlbGwocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy5ob3ZlckNvbCA9IGNlbGwgPyBjZWxsLmNvbCA6IC0xO1xuICAgICAgdGhpcy5ob3ZlclJvdyA9IGNlbGwgPyBjZWxsLnJvdyA6IC0xO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2NyZWVuVG9DZWxsKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChjZWxsKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0U2VjdG9yKGNlbGwuY29sLCBjZWxsLnJvdyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJTZWN0b3JTcHJpdGVzKCk7XG4gICAgICB0aGlzLmNsZWFyQ29vcmRMYWJlbHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgICB0aGlzLnJlZHJhd0ZyYW1lKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdzaW11bGF0aW5nJykge1xuICAgICAgY29uc3QgcHJldlBoYXNlID0gdGhpcy5zaW1QaGFzZTtcbiAgICAgIHRoaXMuc2ltVGltZXIgKz0gZHQ7XG5cbiAgICAgIGlmICh0aGlzLnNpbVRpbWVyIDwgMi4yKSB7XG4gICAgICAgIHRoaXMuc2ltUGhhc2UgPSAncXVha2UnO1xuICAgICAgICBpZiAocHJldlBoYXNlICE9PSAncXVha2UnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncXVha2UnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgICAgICAgICB0aGlzLmJ1cz8uZW1pdCgnc2ltOnBoYXNlJywge1xuICAgICAgICAgICAgcGhhc2U6ICdxdWFrZScsXG4gICAgICAgICAgICBsYWJlbDogdGhpcy5zY2VuYXJpby5xdWFrZUxhYmVsLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIC8vIFN1YnRsZSBjYW1lcmEgc2hha2UgZHVyaW5nIHNlaXNtaWMgcnVwdHVyZVxuICAgICAgICBjb25zdCBpbnRlbnNpdHkgPSBNYXRoLm1heCgwLCAxIC0gdGhpcy5zaW1UaW1lciAvIDIuMCkgKiAwLjAwNTU7XG4gICAgICAgIGlmIChpbnRlbnNpdHkgPiAwLjAwMDggJiYgdGhpcy5jYW1lcmFzPy5tYWluKSB7XG4gICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoOTAsIGludGVuc2l0eSwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltVGltZXIgPCA0LjYpIHtcbiAgICAgICAgdGhpcy5zaW1QaGFzZSA9ICdzdXJnZSc7XG4gICAgICAgIGlmIChwcmV2UGhhc2UgIT09ICdzdXJnZScpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdzdXJnZScsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICAgICAgICAgIHRoaXMuYnVzPy5lbWl0KCdzaW06cGhhc2UnLCB7XG4gICAgICAgICAgICBwaGFzZTogJ3N1cmdlJyxcbiAgICAgICAgICAgIGxhYmVsOiB0aGlzLnNjZW5hcmlvLnN0b3JtTGFiZWwsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2ltUGhhc2UgPSAnY29tcGxldGUnO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgIHRoaXMubGFzdE91dGNvbWUgPSBldmFsdWF0ZURpc2FzdGVyKHRoaXMuc2NlbmFyaW8sIHRoaXMuc2VjdG9ycyk7XG4gICAgICAgIHRoaXMubGFzdEdyYWRlID0gdGhpcy5sYXN0T3V0Y29tZS5ncmFkZTtcbiAgICAgICAgdGhpcy5zY29yZSA9IHRoaXMubGFzdE91dGNvbWUuc2NvcmU7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3Jlc3VsdHMnLCB7IHZvbHVtZTogMC44IH0pO1xuICAgICAgICB0aGlzLmJ1cz8uZW1pdCgnc2ltOmNvbXBsZXRlJywgdGhpcy5sYXN0T3V0Y29tZSk7XG4gICAgICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaW1EZXRlcm1pbmlzdGljKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oc3RlcER0KTtcbiAgICB9XG4gICAgdGhpcy5yZWRyYXdGcmFtZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaW1QaGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLnNpbVRpbWVyID0gMDtcbiAgICAvLyBBdXRvLXNlbGVjdCB0aGUgaGlnaGVzdC1yaXNrIG1ldHJvIHNlY3RvciBzbyB0aGUgcGxheWVyIGltbWVkaWF0ZWx5IHNlZXMgdGhlIFNlY3RvciBJbnNwZWN0b3IgaW4gYWN0aW9uIVxuICAgIGNvbnN0IGhvdCA9IHRoaXMuZmluZEhpZ2hlc3RSaXNrU2VjdG9yKCk7XG4gICAgaWYgKGhvdCkge1xuICAgICAgdGhpcy5zZWxlY3RlZENvbCA9IGhvdC5jb2w7XG4gICAgICB0aGlzLnNlbGVjdGVkUm93ID0gaG90LnJvdztcbiAgICB9XG4gICAgdGhpcy5lbWl0RnVsbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFNjZW5hcmlvKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSWR4ID0gKChpbmRleCAlIFNDRU5BUklPUy5sZW5ndGgpICsgU0NFTkFSSU9TLmxlbmd0aCkgJSBTQ0VOQVJJT1MubGVuZ3RoO1xuICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9IHNhZmVJZHg7XG4gICAgdGhpcy5zY2VuYXJpbyA9IFNDRU5BUklPU1tzYWZlSWR4XTtcbiAgICB0aGlzLnNlY3RvcnMgPSBjbG9uZVNjZW5hcmlvU2VjdG9ycyh0aGlzLnNjZW5hcmlvKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgIHRoaXMubGFzdE91dGNvbWUgPSBudWxsO1xuICAgIHRoaXMuYmdJbWFnZT8uc2V0VGludCh0aGlzLnNjZW5hcmlvLm1hcFRpbnQpO1xuICAgIHRoaXMucmVidWlsZFNlY3RvclNwcml0ZXMoKTtcbiAgICB0aGlzLmxheW91dFNlY3RvclNwcml0ZXMoKTtcblxuICAgIGNvbnN0IGhvdCA9IHRoaXMuZmluZEhpZ2hlc3RSaXNrU2VjdG9yKCk7XG4gICAgaWYgKGhvdCkge1xuICAgICAgdGhpcy5zZWxlY3RlZENvbCA9IGhvdC5jb2w7XG4gICAgICB0aGlzLnNlbGVjdGVkUm93ID0gaG90LnJvdztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZWxlY3RlZENvbCA9IC0xO1xuICAgICAgdGhpcy5zZWxlY3RlZFJvdyA9IC0xO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdzZWxlY3QnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLmVtaXRGdWxsU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXRyeUN1cnJlbnRTY2VuYXJpbygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgIHRoaXMubGFzdE91dGNvbWUgPSBudWxsO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGNsZWFyQWxsb2NhdGlvbnMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zZWN0b3JzKSB7XG4gICAgICBzLm1pdGlnYXRpb25zLnJldHJvZml0ID0gZmFsc2U7XG4gICAgICBzLm1pdGlnYXRpb25zLm1hbmdyb3ZlID0gZmFsc2U7XG4gICAgICBzLm1pdGlnYXRpb25zLnNpcmVuID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuc3luY01pdGlnYXRpb25TcHJpdGVzKCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncmVmdW5kJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgdGhpcy5lbWl0RnVsbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTGF5ZXIobGF5ZXI6IGtleW9mIExheWVyU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMubGF5ZXJzW2xheWVyXSA9ICF0aGlzLmxheWVyc1tsYXllcl07XG4gICAgdGhpcy5hdWRpbz8ucGxheVNmeCgndG9nZ2xlJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgdGhpcy5zeW5jTWl0aWdhdGlvblNwcml0ZXMoKTtcbiAgICB0aGlzLmVtaXRGdWxsU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTZWN0b3IoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGNvbCA8IDAgfHwgY29sID49IHRoaXMuc2NlbmFyaW8uY29scyB8fCByb3cgPCAwIHx8IHJvdyA+PSB0aGlzLnNjZW5hcmlvLnJvd3MpIHJldHVybjtcbiAgICB0aGlzLnNlbGVjdGVkQ29sID0gY29sO1xuICAgIHRoaXMuc2VsZWN0ZWRSb3cgPSByb3c7XG4gICAgY29uc3Qgc2VjID0gdGhpcy5nZXRTZWN0b3IoY29sLCByb3cpO1xuICAgIGlmIChzZWMgJiYgaXNIaWdoUmlza1NlY3RvcihzZWMpICYmICFpc1NlY3RvcldlbGxNaXRpZ2F0ZWQoc2VjLCB0aGlzLnNlY3RvcnMpKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCd3YXJuaW5nJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGRlc2VsZWN0U2VjdG9yKCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRDb2wgPSAtMTtcbiAgICB0aGlzLnNlbGVjdGVkUm93ID0gLTE7XG4gICAgdGhpcy5lbWl0RnVsbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTWl0aWdhdGlvbih0eXBlOiBNaXRpZ2F0aW9uVHlwZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3Qgc2VjID0gdGhpcy5nZXRTZWxlY3RlZFNlY3RvcigpO1xuICAgIGlmICghc2VjKSByZXR1cm47XG4gICAgY29uc3QgY2hlY2sgPSBjYW5GdW5kTWl0aWdhdGlvbihzZWMsIHR5cGUpO1xuICAgIGlmICghY2hlY2suYWxsb3dlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnd2FybmluZycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3BlYyA9IE1JVElHQVRJT05fU1BFQ1NbdHlwZV07XG4gICAgY29uc3QgY3VycmVudGx5RnVuZGVkID0gc2VjLm1pdGlnYXRpb25zW3R5cGVdO1xuICAgIGlmIChjdXJyZW50bHlGdW5kZWQpIHtcbiAgICAgIHNlYy5taXRpZ2F0aW9uc1t0eXBlXSA9IGZhbHNlO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncmVmdW5kJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVtYWluaW5nID0gdGhpcy5zY2VuYXJpby5idWRnZXQgLSBjb21wdXRlQnVkZ2V0U3BlbnQodGhpcy5zZWN0b3JzKTtcbiAgICAgIGlmIChyZW1haW5pbmcgPCBzcGVjLmNvc3QpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnd2FybmluZycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgICB0aGlzLmJ1cz8uZW1pdCgnaHVkOnRvYXN0JywgYEluc3VmZmljaWVudCBidWRnZXQgXHUyMDE0IG5lZWQgJCR7c3BlYy5jb3N0fU0gKCQke3JlbWFpbmluZ31NIGxlZnQpYCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHNlYy5taXRpZ2F0aW9uc1t0eXBlXSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdmdW5kJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY01pdGlnYXRpb25TcHJpdGVzKCk7XG4gICAgdGhpcy5lbWl0RnVsbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcnVuU2ltdWxhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAnc2ltdWxhdGluZyc7XG4gICAgdGhpcy5zaW1UaW1lciA9IDA7XG4gICAgdGhpcy5zaW1QaGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLmxhc3RPdXRjb21lID0gZXZhbHVhdGVEaXNhc3Rlcih0aGlzLnNjZW5hcmlvLCB0aGlzLnNlY3RvcnMpO1xuICAgIHRoaXMuZW1pdEZ1bGxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHNwZW50ID0gY29tcHV0ZUJ1ZGdldFNwZW50KHRoaXMuc2VjdG9ycyk7XG4gICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLmdldFNlbGVjdGVkU2VjdG9yKCk7XG4gICAgbGV0IGhpZ2hSaXNrVW5taXRpZ2F0ZWQgPSAwO1xuICAgIGxldCBwcm90ZWN0ZWRTZWN0b3JzID0gMDtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zZWN0b3JzKSB7XG4gICAgICBpZiAoaXNTZWN0b3JQcm90ZWN0ZWQocykpIHByb3RlY3RlZFNlY3RvcnMrKztcbiAgICAgIGlmIChpc0hpZ2hSaXNrU2VjdG9yKHMpICYmICFpc1NlY3RvcldlbGxNaXRpZ2F0ZWQocywgdGhpcy5zZWN0b3JzKSkge1xuICAgICAgICBoaWdoUmlza1VubWl0aWdhdGVkKys7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgNSAtIGhpZ2hSaXNrVW5taXRpZ2F0ZWQpLFxuICAgICAgc2NlbmFyaW9JbmRleDogdGhpcy5zY2VuYXJpb0luZGV4LFxuICAgICAgc2NlbmFyaW9UaXRsZTogdGhpcy5zY2VuYXJpby50aXRsZSxcbiAgICAgIGJ1ZGdldFRvdGFsOiB0aGlzLnNjZW5hcmlvLmJ1ZGdldCxcbiAgICAgIGJ1ZGdldFJlbWFpbmluZzogdGhpcy5zY2VuYXJpby5idWRnZXQgLSBzcGVudCxcbiAgICAgIGxheWVyczogeyAuLi50aGlzLmxheWVycyB9LFxuICAgICAgc2VsZWN0ZWRTZWN0b3JJZDogc2VsZWN0ZWQgPyBzZWxlY3RlZC5pZCA6IG51bGwsXG4gICAgICBoaWdoUmlza1VubWl0aWdhdGVkLFxuICAgICAgcHJvdGVjdGVkU2VjdG9ycyxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvPy5pc011dGVkKCkgPz8gZmFsc2UsXG4gICAgICBzaW1QaGFzZTogdGhpcy5zaW1QaGFzZSxcbiAgICAgIGxhc3RHcmFkZTogdGhpcy5sYXN0R3JhZGUsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogc2VsZWN0ZWQgPyBNYXRoLnJvdW5kKHRoaXMubWFwUmVjdC54ICsgKHNlbGVjdGVkLmNvbCArIDAuNSkgKiB0aGlzLm1hcFJlY3QuY2VsbFcpIDogMCxcbiAgICAgICAgeTogc2VsZWN0ZWQgPyBNYXRoLnJvdW5kKHRoaXMubWFwUmVjdC55ICsgKHNlbGVjdGVkLnJvdyArIDAuNSkgKiB0aGlzLm1hcFJlY3QuY2VsbEgpIDogMCxcbiAgICAgICAgc2VsZWN0ZWRDb2w6IHRoaXMuc2VsZWN0ZWRDb2wsXG4gICAgICAgIHNlbGVjdGVkUm93OiB0aGlzLnNlbGVjdGVkUm93LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldFNlbGVjdGVkU2VjdG9yKCk6IFNlY3RvckRhdGEgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zZWxlY3RlZENvbCA8IDAgfHwgdGhpcy5zZWxlY3RlZFJvdyA8IDApIHJldHVybiBudWxsO1xuICAgIHJldHVybiB0aGlzLmdldFNlY3Rvcih0aGlzLnNlbGVjdGVkQ29sLCB0aGlzLnNlbGVjdGVkUm93KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTY2VuYXJpbygpOiBTY2VuYXJpb0NvbmZpZyB7XG4gICAgcmV0dXJuIHRoaXMuc2NlbmFyaW87XG4gIH1cblxuICBwdWJsaWMgZ2V0U2VjdG9ycygpOiBTZWN0b3JEYXRhW10ge1xuICAgIHJldHVybiB0aGlzLnNlY3RvcnM7XG4gIH1cblxuICBwcml2YXRlIGdldFNlY3Rvcihjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBTZWN0b3JEYXRhIHwgbnVsbCB7XG4gICAgY29uc3QgaWR4ID0gcm93ICogdGhpcy5zY2VuYXJpby5jb2xzICsgY29sO1xuICAgIHJldHVybiB0aGlzLnNlY3RvcnNbaWR4XSA/PyBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kSGlnaGVzdFJpc2tTZWN0b3IoKTogU2VjdG9yRGF0YSB8IG51bGwge1xuICAgIGxldCBiZXN0OiBTZWN0b3JEYXRhIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3RTY29yZSA9IC0xO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlY3RvcnMpIHtcbiAgICAgIGlmIChzLnRlcnJhaW4gPT09ICdvY2VhbicpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcmlzayA9IChzLnNlaXNtaWNSaXNrICsgcy5zdXJnZVJpc2spICogKHMucG9wdWxhdGlvbiAvIDEwMDApO1xuICAgICAgaWYgKHJpc2sgPiBiZXN0U2NvcmUpIHtcbiAgICAgICAgYmVzdFNjb3JlID0gcmlzaztcbiAgICAgICAgYmVzdCA9IHM7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0RnVsbFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzPy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJywge1xuICAgICAgc25hcHNob3Q6IHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpLFxuICAgICAgc2NlbmFyaW86IHRoaXMuc2NlbmFyaW8sXG4gICAgICBzZWxlY3RlZFNlY3RvcjogdGhpcy5nZXRTZWxlY3RlZFNlY3RvcigpLFxuICAgICAgc2VjdG9yczogdGhpcy5zZWN0b3JzLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTWFwUmVjdCh2dzogbnVtYmVyLCB2aDogbnVtYmVyKTogTWFwUmVjdCB7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHZ3IDwgNjgwO1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHZ3IDwgOTgwIHx8IHZoIDwgNTIwO1xuXG4gICAgbGV0IHRvcEluc2V0ID0gaXNDb21wYWN0ID8gNTAgOiA2MDtcbiAgICBsZXQgYm90dG9tSW5zZXQgPSBpc0NvbXBhY3QgPyAxNCA6IDIwO1xuICAgIGxldCBsZWZ0SW5zZXQgPSAyMzY7XG4gICAgbGV0IHJpZ2h0SW5zZXQgPSAyODI7XG5cbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgdG9wSW5zZXQgPSA1NDtcbiAgICAgIGxlZnRJbnNldCA9IDE0O1xuICAgICAgcmlnaHRJbnNldCA9IDE0O1xuICAgICAgYm90dG9tSW5zZXQgPSBNYXRoLnJvdW5kKHZoICogMC40NCk7XG4gICAgfSBlbHNlIGlmIChpc0NvbXBhY3QpIHtcbiAgICAgIGxlZnRJbnNldCA9IDE3ODtcbiAgICAgIHJpZ2h0SW5zZXQgPSAyMDg7XG4gICAgfVxuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCB2dyAtIGxlZnRJbnNldCAtIHJpZ2h0SW5zZXQgLSAyMCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCB2aCAtIHRvcEluc2V0IC0gYm90dG9tSW5zZXQgLSAxOCk7XG5cbiAgICAvLyBNYWludGFpbiAxMjo4ICgxLjUpIGdyaWQgYXNwZWN0IHJhdGlvIGNsZWFubHkgaW5zaWRlIGF2YWlsYWJsZSBzcGFjZVxuICAgIGNvbnN0IHRhcmdldEFzcGVjdCA9IHRoaXMuc2NlbmFyaW8uY29scyAvIHRoaXMuc2NlbmFyaW8ucm93cztcbiAgICBsZXQgbWFwVyA9IGF2YWlsVztcbiAgICBsZXQgbWFwSCA9IG1hcFcgLyB0YXJnZXRBc3BlY3Q7XG4gICAgaWYgKG1hcEggPiBhdmFpbEgpIHtcbiAgICAgIG1hcEggPSBhdmFpbEg7XG4gICAgICBtYXBXID0gbWFwSCAqIHRhcmdldEFzcGVjdDtcbiAgICB9XG5cbiAgICBjb25zdCB4ID0gTWF0aC5yb3VuZChsZWZ0SW5zZXQgKyAoYXZhaWxXIC0gbWFwVykgLyAyICsgMTApO1xuICAgIGNvbnN0IHkgPSBNYXRoLnJvdW5kKHRvcEluc2V0ICsgKGF2YWlsSCAtIG1hcEgpIC8gMiArIDEwKTtcblxuICAgIHJldHVybiB7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHdpZHRoOiBNYXRoLnJvdW5kKG1hcFcpLFxuICAgICAgaGVpZ2h0OiBNYXRoLnJvdW5kKG1hcEgpLFxuICAgICAgY2VsbFc6IG1hcFcgLyB0aGlzLnNjZW5hcmlvLmNvbHMsXG4gICAgICBjZWxsSDogbWFwSCAvIHRoaXMuc2NlbmFyaW8ucm93cyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICBjb25zdCB2dyA9IGdhbWVTaXplLndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IHZoID0gZ2FtZVNpemUuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRWaWV3cG9ydCgwLCAwLCB2dywgdmgpO1xuICAgIHRoaXMubWFwUmVjdCA9IHRoaXMuY29tcHV0ZU1hcFJlY3QodncsIHZoKTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLm1hcFJlY3QueCwgdGhpcy5tYXBSZWN0LnkpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldERpc3BsYXlTaXplKHRoaXMubWFwUmVjdC53aWR0aCwgdGhpcy5tYXBSZWN0LmhlaWdodCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWJ1aWxkQ29vcmRMYWJlbHMoKTtcbiAgICB0aGlzLmxheW91dFNlY3RvclNwcml0ZXMoKTtcbiAgICB0aGlzLnJlZHJhd0ZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQ29vcmRMYWJlbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy5jb29yZExhYmVscykge1xuICAgICAgbGJsLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5jb29yZExhYmVscyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQ29vcmRMYWJlbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckNvb3JkTGFiZWxzKCk7XG4gICAgY29uc3QgeyB4LCB5LCBjZWxsVywgY2VsbEggfSA9IHRoaXMubWFwUmVjdDtcbiAgICBjb25zdCBmb250U2l6ZSA9IGNlbGxXIDwgNDIgPyAnOXB4JyA6ICcxMXB4JztcbiAgICBjb25zdCBzdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemUsXG4gICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgIH07XG5cbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuc2NlbmFyaW8uY29sczsgYysrKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCh4ICsgKGMgKyAwLjUpICogY2VsbFcsIHkgLSAxMCwgU3RyaW5nKGMgKyAxKS5wYWRTdGFydCgyLCAnMCcpLCBzdHlsZSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldEFscGhhKDAuNzUpXG4gICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgIHRoaXMuY29vcmRMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cbiAgICBjb25zdCByb3dMZXR0ZXJzID0gWydBJywgJ0InLCAnQycsICdEJywgJ0UnLCAnRicsICdHJywgJ0gnXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMuc2NlbmFyaW8ucm93czsgcisrKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCh4IC0gMTEsIHkgKyAociArIDAuNSkgKiBjZWxsSCwgcm93TGV0dGVyc1tyXSwgc3R5bGUpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRBbHBoYSgwLjc1KVxuICAgICAgICAuc2V0RGVwdGgoNSk7XG4gICAgICB0aGlzLmNvb3JkTGFiZWxzLnB1c2gobGJsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyU2VjdG9yU3ByaXRlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHRoaXMuc2VjdG9yU3ByaXRlcy52YWx1ZXMoKSkge1xuICAgICAgZW50cnkuY2l0eT8uZGVzdHJveSgpO1xuICAgICAgZW50cnkucmV0cm9maXQ/LmRlc3Ryb3koKTtcbiAgICAgIGVudHJ5Lm1hbmdyb3ZlPy5kZXN0cm95KCk7XG4gICAgICBlbnRyeS5zaXJlbj8uZGVzdHJveSgpO1xuICAgICAgZW50cnkucG9wTGFiZWw/LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5zZWN0b3JTcHJpdGVzLmNsZWFyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRTZWN0b3JTcHJpdGVzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJTZWN0b3JTcHJpdGVzKCk7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VjdG9ycykge1xuICAgICAgaWYgKHMudGVycmFpbiA9PT0gJ29jZWFuJykgY29udGludWU7XG4gICAgICBjb25zdCBlbnRyeTogU2VjdG9yU3ByaXRlcyA9IHt9O1xuXG4gICAgICBpZiAocy5wb3B1bGF0aW9uID49IDEyMDAwKSB7XG4gICAgICAgIGVudHJ5LmNpdHkgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2l0eV9odWInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldEFscGhhKDAuODgpO1xuICAgICAgICB0aGlzLnNwcml0ZUxheWVyLmFkZChlbnRyeS5jaXR5KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHMucG9wdWxhdGlvbiA+PSAyNDAwMCkge1xuICAgICAgICBlbnRyeS5wb3BMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgMCwgYCR7TWF0aC5yb3VuZChzLnBvcHVsYXRpb24gLyAxMDAwKX1rYCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2ZlZjNjNycsXG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE1LCAyMywgNDIsIDAuNzIpJyxcbiAgICAgICAgICAgIHBhZGRpbmc6IHsgeDogMywgeTogMSB9LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpO1xuICAgICAgICB0aGlzLnNwcml0ZUxheWVyLmFkZChlbnRyeS5wb3BMYWJlbCk7XG4gICAgICB9XG5cbiAgICAgIGVudHJ5LnJldHJvZml0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ21pdGlnYXRpb25fcmV0cm9maXQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgZW50cnkubWFuZ3JvdmUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbWl0aWdhdGlvbl9tYW5ncm92ZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBlbnRyeS5zaXJlbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdtaXRpZ2F0aW9uX3NpcmVuJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuc3ByaXRlTGF5ZXIuYWRkKFtlbnRyeS5yZXRyb2ZpdCwgZW50cnkubWFuZ3JvdmUsIGVudHJ5LnNpcmVuXSk7XG5cbiAgICAgIHRoaXMuc2VjdG9yU3ByaXRlcy5zZXQocy5pZCwgZW50cnkpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNNaXRpZ2F0aW9uU3ByaXRlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTZWN0b3JTcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgeCwgeSwgY2VsbFcsIGNlbGxIIH0gPSB0aGlzLm1hcFJlY3Q7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4oY2VsbFcsIGNlbGxIKTtcblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlY3RvcnMpIHtcbiAgICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5zZWN0b3JTcHJpdGVzLmdldChzLmlkKTtcbiAgICAgIGlmICghZW50cnkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3ggPSB4ICsgKHMuY29sICsgMC41KSAqIGNlbGxXO1xuICAgICAgY29uc3QgY3kgPSB5ICsgKHMucm93ICsgMC41KSAqIGNlbGxIO1xuXG4gICAgICBpZiAoZW50cnkuY2l0eSkge1xuICAgICAgICBjb25zdCBwb3BGYWN0b3IgPSBzLnBvcHVsYXRpb24gPj0gNTAwMDAgPyAwLjU2IDogcy5wb3B1bGF0aW9uID49IDMwMDAwID8gMC40OCA6IDAuMzg7XG4gICAgICAgIGNvbnN0IHNpemUgPSBtaW5EaW0gKiBwb3BGYWN0b3I7XG4gICAgICAgIGVudHJ5LmNpdHkuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXREaXNwbGF5U2l6ZShzaXplLCBzaXplKTtcbiAgICAgIH1cblxuICAgICAgaWYgKGVudHJ5LnBvcExhYmVsKSB7XG4gICAgICAgIGVudHJ5LnBvcExhYmVsLnNldFBvc2l0aW9uKGN4LCB5ICsgKHMucm93ICsgMC45NikgKiBjZWxsSCk7XG4gICAgICAgIGVudHJ5LnBvcExhYmVsLnNldEZvbnRTaXplKG1pbkRpbSA8IDQ0ID8gOCA6IDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gQXJyYW5nZSBhY3RpdmUgbWl0aWdhdGlvbiBiYWRnZXMgbmVhdGx5IGluIHVwcGVyIGNvcm5lcnMgLyBtaWQtbGVmdCBzbyB0aGV5IG5ldmVyIG92ZXJsYXAgcG9wTGFiZWxcbiAgICAgIGNvbnN0IGljb25TaXplID0gTWF0aC5tYXgoMTUsIG1pbkRpbSAqIDAuMzUpO1xuICAgICAgaWYgKGVudHJ5LnJldHJvZml0KSB7XG4gICAgICAgIGVudHJ5LnJldHJvZml0XG4gICAgICAgICAgLnNldFBvc2l0aW9uKHggKyAocy5jb2wgKyAwLjI0KSAqIGNlbGxXLCB5ICsgKHMucm93ICsgMC4yNCkgKiBjZWxsSClcbiAgICAgICAgICAuc2V0RGlzcGxheVNpemUoaWNvblNpemUsIGljb25TaXplKTtcbiAgICAgIH1cbiAgICAgIGlmIChlbnRyeS5tYW5ncm92ZSkge1xuICAgICAgICBlbnRyeS5tYW5ncm92ZVxuICAgICAgICAgIC5zZXRQb3NpdGlvbih4ICsgKHMuY29sICsgMC4yNCkgKiBjZWxsVywgeSArIChzLnJvdyArIDAuNjIpICogY2VsbEgpXG4gICAgICAgICAgLnNldERpc3BsYXlTaXplKGljb25TaXplICogMS4wMiwgaWNvblNpemUgKiAxLjAyKTtcbiAgICAgIH1cbiAgICAgIGlmIChlbnRyeS5zaXJlbikge1xuICAgICAgICBlbnRyeS5zaXJlblxuICAgICAgICAgIC5zZXRQb3NpdGlvbih4ICsgKHMuY29sICsgMC43NikgKiBjZWxsVywgeSArIChzLnJvdyArIDAuMjQpICogY2VsbEgpXG4gICAgICAgICAgLnNldERpc3BsYXlTaXplKGljb25TaXplICogMC45MiwgaWNvblNpemUgKiAwLjkyKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jTWl0aWdhdGlvblNwcml0ZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY01pdGlnYXRpb25TcHJpdGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlY3RvcnMpIHtcbiAgICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5zZWN0b3JTcHJpdGVzLmdldChzLmlkKTtcbiAgICAgIGlmICghZW50cnkpIGNvbnRpbnVlO1xuICAgICAgaWYgKGVudHJ5LmNpdHkpIHtcbiAgICAgICAgZW50cnkuY2l0eS5zZXRWaXNpYmxlKHRoaXMubGF5ZXJzLnBvcHVsYXRpb24pO1xuICAgICAgfVxuICAgICAgaWYgKGVudHJ5LnBvcExhYmVsKSB7XG4gICAgICAgIGVudHJ5LnBvcExhYmVsLnNldFZpc2libGUodGhpcy5sYXllcnMucG9wdWxhdGlvbik7XG4gICAgICB9XG4gICAgICBlbnRyeS5yZXRyb2ZpdD8uc2V0VmlzaWJsZShzLm1pdGlnYXRpb25zLnJldHJvZml0KTtcbiAgICAgIGVudHJ5Lm1hbmdyb3ZlPy5zZXRWaXNpYmxlKHMubWl0aWdhdGlvbnMubWFuZ3JvdmUpO1xuICAgICAgZW50cnkuc2lyZW4/LnNldFZpc2libGUocy5taXRpZ2F0aW9ucy5zaXJlbik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0NlbGwocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCB7IHgsIHksIHdpZHRoLCBoZWlnaHQsIGNlbGxXLCBjZWxsSCB9ID0gdGhpcy5tYXBSZWN0O1xuICAgIGlmIChweCA8IHggfHwgcHggPj0geCArIHdpZHRoIHx8IHB5IDwgeSB8fCBweSA+PSB5ICsgaGVpZ2h0KSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKChweCAtIHgpIC8gY2VsbFcpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKHB5IC0geSkgLyBjZWxsSCk7XG4gICAgaWYgKGNvbCA8IDAgfHwgY29sID49IHRoaXMuc2NlbmFyaW8uY29scyB8fCByb3cgPCAwIHx8IHJvdyA+PSB0aGlzLnNjZW5hcmlvLnJvd3MpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGNvbCwgcm93IH07XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBhZENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5wYWRDb29sZG93biAtPSBkdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZHggPSBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuNSA/IE1hdGguc2lnbihwYWQuYXhlc1swXSkgOiAocGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkID8gMSA6IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCA/IC0xIDogMCk7XG4gICAgY29uc3QgZHkgPSBNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuNSA/IE1hdGguc2lnbihwYWQuYXhlc1sxXSkgOiAocGFkLmJ1dHRvbnNbMTNdPy5wcmVzc2VkID8gMSA6IHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCA/IC0xIDogMCk7XG5cbiAgICBpZiAoZHggIT09IDAgfHwgZHkgIT09IDApIHtcbiAgICAgIGNvbnN0IGN1ckNvbCA9IHRoaXMuc2VsZWN0ZWRDb2wgPCAwID8gNiA6IHRoaXMuc2VsZWN0ZWRDb2w7XG4gICAgICBjb25zdCBjdXJSb3cgPSB0aGlzLnNlbGVjdGVkUm93IDwgMCA/IDMgOiB0aGlzLnNlbGVjdGVkUm93O1xuICAgICAgY29uc3QgbmV4dENvbCA9IFBoYXNlci5NYXRoLkNsYW1wKGN1ckNvbCArIGR4LCAwLCB0aGlzLnNjZW5hcmlvLmNvbHMgLSAxKTtcbiAgICAgIGNvbnN0IG5leHRSb3cgPSBQaGFzZXIuTWF0aC5DbGFtcChjdXJSb3cgKyBkeSwgMCwgdGhpcy5zY2VuYXJpby5yb3dzIC0gMSk7XG4gICAgICB0aGlzLnNlbGVjdFNlY3RvcihuZXh0Q29sLCBuZXh0Um93KTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjE4O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMudG9nZ2xlTWl0aWdhdGlvbigncmV0cm9maXQnKTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjI1O1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMudG9nZ2xlTWl0aWdhdGlvbignbWFuZ3JvdmUnKTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjI1O1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMudG9nZ2xlTWl0aWdhdGlvbignc2lyZW4nKTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjI1O1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbOV0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMucnVuU2ltdWxhdGlvbigpO1xuICAgICAgdGhpcy5wYWRDb29sZG93biA9IDAuNDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd0ZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgeCwgeSwgd2lkdGgsIGhlaWdodCwgY2VsbFcsIGNlbGxIIH0gPSB0aGlzLm1hcFJlY3Q7XG4gICAgY29uc3QgdCA9IHRoaXMuZWxhcHNlZDtcblxuICAgIHRoaXMuaGVhdEdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnJhbWVHZnguY2xlYXIoKTtcbiAgICB0aGlzLnZlY3RvckdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIC8vIDEuIFN1YnRsZSBvdXRlciBHSVMgbWFwIGJvcmRlclxuICAgIHRoaXMuZnJhbWVHZngubGluZVN0eWxlKDEuNSwgMHgzOGJkZjgsIDAuNDUpO1xuICAgIHRoaXMuZnJhbWVHZnguc3Ryb2tlUmVjdCh4IC0gMSwgeSAtIDEsIHdpZHRoICsgMiwgaGVpZ2h0ICsgMik7XG5cbiAgICAvLyAyLiBQZXItc2VjdG9yIEdJUyBkYXRhc2V0IG92ZXJsYXlzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VjdG9ycykge1xuICAgICAgY29uc3Qgc3ggPSB4ICsgcy5jb2wgKiBjZWxsVztcbiAgICAgIGNvbnN0IHN5ID0geSArIHMucm93ICogY2VsbEg7XG4gICAgICBjb25zdCBjeCA9IHN4ICsgY2VsbFcgKiAwLjU7XG4gICAgICBjb25zdCBjeSA9IHN5ICsgY2VsbEggKiAwLjU7XG5cbiAgICAgIC8vIFN1YnRsZSB0YWN0aWNhbCBncmlkIGJvcmRlclxuICAgICAgdGhpcy5mcmFtZUdmeC5saW5lU3R5bGUoMSwgMHg5NGEzYjgsIHMudGVycmFpbiA9PT0gJ29jZWFuJyA/IDAuMDggOiAwLjE2KTtcbiAgICAgIHRoaXMuZnJhbWVHZnguc3Ryb2tlUmVjdChzeCwgc3ksIGNlbGxXLCBjZWxsSCk7XG5cbiAgICAgIGlmIChzLnRlcnJhaW4gPT09ICdvY2VhbicpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBMYXllciAxOiBUZWN0b25pYyBTZWlzbWljIEludGVuc2l0eSBIZWF0bWFwXG4gICAgICBpZiAodGhpcy5sYXllcnMuZmF1bHRzICYmIHMuc2Vpc21pY1Jpc2sgPj0gMC4yMikge1xuICAgICAgICBjb25zdCBhbHBoYSA9IDAuMTIgKyBzLnNlaXNtaWNSaXNrICogMC4zNDtcbiAgICAgICAgY29uc3QgY29sb3IgPSBzLnNlaXNtaWNSaXNrID49IDAuNjUgPyAweGVmNDQ0NCA6IDB4Zjk3MzE2O1xuICAgICAgICB0aGlzLmhlYXRHZnguZmlsbFN0eWxlKGNvbG9yLCBhbHBoYSk7XG4gICAgICAgIHRoaXMuaGVhdEdmeC5maWxsUmVjdChzeCArIDEsIHN5ICsgMSwgY2VsbFcgLSAyLCBjZWxsSCAtIDIpO1xuICAgICAgfVxuXG4gICAgICAvLyBMYXllciAyOiBDb2FzdGFsIFN0b3JtLVN1cmdlIENvbnRvdXJzXG4gICAgICBpZiAodGhpcy5sYXllcnMuc3VyZ2UgJiYgcy5zdXJnZVJpc2sgPj0gMC4xOCkge1xuICAgICAgICBjb25zdCBhbHBoYSA9IDAuMTQgKyBzLnN1cmdlUmlzayAqIDAuMzY7XG4gICAgICAgIGNvbnN0IGNvbG9yID0gcy5zdXJnZVJpc2sgPj0gMC42NSA/IDB4MDZiNmQ0IDogMHgzOGJkZjg7XG4gICAgICAgIHRoaXMuaGVhdEdmeC5maWxsU3R5bGUoY29sb3IsIGFscGhhKTtcbiAgICAgICAgdGhpcy5oZWF0R2Z4LmZpbGxSZWN0KHN4ICsgMSwgc3kgKyAxLCBjZWxsVyAtIDIsIGNlbGxIIC0gMik7XG5cbiAgICAgICAgLy8gU3RlcHBlZCBjeWFuIGNvbnRvdXIgbGluZXMgaW5zaWRlIGhpZ2gtc3VyZ2UgY29hc3RhbCB6b25lc1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5saW5lU3R5bGUoMS4yLCAweDY3ZThmOSwgMC41KTtcbiAgICAgICAgY29uc3QgaW5zZXQgPSA1O1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5zdHJva2VSb3VuZGVkUmVjdChzeCArIGluc2V0LCBzeSArIGluc2V0LCBjZWxsVyAtIGluc2V0ICogMiwgY2VsbEggLSBpbnNldCAqIDIsIDQpO1xuICAgICAgfVxuXG4gICAgICAvLyBMYXllciAzOiBQb3B1bGF0aW9uIERlbnNpdHkgSGVhdCBXYXNoXG4gICAgICBpZiAodGhpcy5sYXllcnMucG9wdWxhdGlvbiAmJiBzLnBvcHVsYXRpb24gPj0gMTAwMDApIHtcbiAgICAgICAgY29uc3QgcG9wTm9ybSA9IE1hdGgubWluKDEsIHMucG9wdWxhdGlvbiAvIDY0MDAwKTtcbiAgICAgICAgY29uc3QgcG9wQ29sb3IgPSBwb3BOb3JtID49IDAuNjUgPyAweGZiNzE4NSA6IDB4ZmJiZjI0O1xuICAgICAgICB0aGlzLmhlYXRHZnguZmlsbFN0eWxlKHBvcENvbG9yLCAwLjEyICsgcG9wTm9ybSAqIDAuMik7XG4gICAgICAgIHRoaXMuaGVhdEdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgTWF0aC5taW4oY2VsbFcsIGNlbGxIKSAqICgwLjI4ICsgcG9wTm9ybSAqIDAuMTYpKTtcbiAgICAgIH1cblxuICAgICAgLy8gUHJvdGVjdGVkIHNlY3RvciBlbWVyYWxkL2N5YW4gc2hpZWxkIGJvcmRlclxuICAgICAgaWYgKGlzU2VjdG9yUHJvdGVjdGVkKHMpKSB7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVTdHlsZSgyLCAweDEwYjk4MSwgMC44NSk7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LnN0cm9rZVJlY3Qoc3ggKyAyLCBzeSArIDIsIGNlbGxXIC0gNCwgY2VsbEggLSA0KTtcbiAgICAgIH1cblxuICAgICAgLy8gR2xvd2luZyByZWQgd2FybmluZyByaW5nIG9uIGhpZ2gtcmlzayB1bm1pdGlnYXRlZCBwb3B1bGF0ZWQgc2VjdG9ycyFcbiAgICAgIGlmIChpc0hpZ2hSaXNrU2VjdG9yKHMpICYmICFpc1NlY3RvcldlbGxNaXRpZ2F0ZWQocywgdGhpcy5zZWN0b3JzKSkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHQgKiA0LjQgKyBzLmNvbCAqIDAuNyArIHMucm93ICogMC45KTtcbiAgICAgICAgY29uc3QgYmFzZVIgPSBNYXRoLm1pbihjZWxsVywgY2VsbEgpICogMC4zNjtcbiAgICAgICAgY29uc3QgciA9IGJhc2VSICsgcHVsc2UgKiA0O1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5saW5lU3R5bGUoMi4yLCAweGZmM2IzMCwgMC40NSArIHB1bHNlICogMC41KTtcbiAgICAgICAgdGhpcy52ZWN0b3JHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcik7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVTdHlsZSgxLCAweGZjYTVhNSwgMC4yNSArIHB1bHNlICogMC4zNSk7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHIgKyAzLjUpO1xuICAgICAgfVxuXG4gICAgICAvLyBIb3ZlciBoaWdobGlnaHRcbiAgICAgIGlmIChzLmNvbCA9PT0gdGhpcy5ob3ZlckNvbCAmJiBzLnJvdyA9PT0gdGhpcy5ob3ZlclJvdyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVTdHlsZSgxLjgsIDB4ZTJlOGYwLCAwLjc1KTtcbiAgICAgICAgdGhpcy52ZWN0b3JHZnguc3Ryb2tlUmVjdChzeCArIDEsIHN5ICsgMSwgY2VsbFcgLSAyLCBjZWxsSCAtIDIpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3RlZCBzZWN0b3IgdGFyZ2V0aW5nIHJldGljbGVcbiAgICAgIGlmIChzLmNvbCA9PT0gdGhpcy5zZWxlY3RlZENvbCAmJiBzLnJvdyA9PT0gdGhpcy5zZWxlY3RlZFJvdykge1xuICAgICAgICBjb25zdCBjb3JuZXIgPSBNYXRoLm1pbihjZWxsVywgY2VsbEgpICogMC4yNDtcbiAgICAgICAgdGhpcy52ZWN0b3JHZngubGluZVN0eWxlKDIuNSwgMHgzOGJkZjgsIDEpO1xuICAgICAgICAvLyBUb3AtbGVmdCBicmFja2V0XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5tb3ZlVG8oc3ggKyAxLCBzeSArIGNvcm5lcik7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVUbyhzeCArIDEsIHN5ICsgMSk7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVUbyhzeCArIGNvcm5lciwgc3kgKyAxKTtcbiAgICAgICAgLy8gVG9wLXJpZ2h0IGJyYWNrZXRcbiAgICAgICAgdGhpcy52ZWN0b3JHZngubW92ZVRvKHN4ICsgY2VsbFcgLSBjb3JuZXIsIHN5ICsgMSk7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVUbyhzeCArIGNlbGxXIC0gMSwgc3kgKyAxKTtcbiAgICAgICAgdGhpcy52ZWN0b3JHZngubGluZVRvKHN4ICsgY2VsbFcgLSAxLCBzeSArIGNvcm5lcik7XG4gICAgICAgIC8vIEJvdHRvbS1yaWdodCBicmFja2V0XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4Lm1vdmVUbyhzeCArIGNlbGxXIC0gMSwgc3kgKyBjZWxsSCAtIGNvcm5lcik7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVUbyhzeCArIGNlbGxXIC0gMSwgc3kgKyBjZWxsSCAtIDEpO1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5saW5lVG8oc3ggKyBjZWxsVyAtIGNvcm5lciwgc3kgKyBjZWxsSCAtIDEpO1xuICAgICAgICAvLyBCb3R0b20tbGVmdCBicmFja2V0XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4Lm1vdmVUbyhzeCArIGNvcm5lciwgc3kgKyBjZWxsSCAtIDEpO1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5saW5lVG8oc3ggKyAxLCBzeSArIGNlbGxIIC0gMSk7XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVUbyhzeCArIDEsIHN5ICsgY2VsbEggLSBjb3JuZXIpO1xuICAgICAgICB0aGlzLnZlY3RvckdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gRHJhdyBUZWN0b25pYyBGYXVsdCBMaW5lIHZlY3RvcnMgKGFsd2F5cyB2aXNpYmxlIGR1cmluZyBxdWFrZSBwaGFzZSBvciB3aGVuIGZhdWx0cyBsYXllciBlbmFibGVkKVxuICAgIGlmICh0aGlzLmxheWVycy5mYXVsdHMgfHwgdGhpcy5zaW1QaGFzZSA9PT0gJ3F1YWtlJykge1xuICAgICAgY29uc3QgcXVha2VCb29zdCA9IHRoaXMuc2ltUGhhc2UgPT09ICdxdWFrZScgPyAxIDogMDtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0ICogMy41KTtcblxuICAgICAgZm9yIChjb25zdCBsaW5lIG9mIHRoaXMuc2NlbmFyaW8uZmF1bHRMaW5lcykge1xuICAgICAgICAvLyBPdXRlciBnbG93XG4gICAgICAgIHRoaXMudmVjdG9yR2Z4LmxpbmVTdHlsZShxdWFrZUJvb3N0ID8gMTAgOiA3LCAweGVmNDQ0NCwgcXVha2VCb29zdCA/IDAuNTUgOiAwLjI1ICogcHVsc2UpO1xuICAgICAgICB0aGlzLnN0cm9rZUdyaWRQb2x5bGluZSh0aGlzLnZlY3RvckdmeCwgbGluZSk7XG4gICAgICAgIC8vIElubmVyIGFtYmVyIGNvcmVcbiAgICAgICAgdGhpcy52ZWN0b3JHZngubGluZVN0eWxlKHF1YWtlQm9vc3QgPyAzLjUgOiAyLjQsIHF1YWtlQm9vc3QgPyAweGZlZjA4YSA6IDB4ZmY3ODQ5LCAwLjk1KTtcbiAgICAgICAgdGhpcy5zdHJva2VHcmlkUG9seWxpbmUodGhpcy52ZWN0b3JHZngsIGxpbmUpO1xuICAgICAgfVxuXG4gICAgICAvLyBFcGljZW50ZXIgZGlhbW9uZCBtYXJrZXJcbiAgICAgIGNvbnN0IGV4ID0geCArIHRoaXMuc2NlbmFyaW8uZXBpY2VudGVyLmNvbCAqIGNlbGxXO1xuICAgICAgY29uc3QgZXkgPSB5ICsgdGhpcy5zY2VuYXJpby5lcGljZW50ZXIucm93ICogY2VsbEg7XG4gICAgICBjb25zdCBlciA9IDYgKyAyICogTWF0aC5zaW4odCAqIDQpO1xuICAgICAgdGhpcy52ZWN0b3JHZngubGluZVN0eWxlKDIsIDB4ZmVmMDhhLCAwLjkpO1xuICAgICAgdGhpcy52ZWN0b3JHZnguc3Ryb2tlQ2lyY2xlKGV4LCBleSwgZXIpO1xuICAgIH1cblxuICAgIC8vIDQuIERyYXcgQ3ljbG9uZSBTdG9ybSBUcmFjayB2ZWN0b3IgKHdoZW4gc3VyZ2UgbGF5ZXIgZW5hYmxlZCBvciBkdXJpbmcgc3VyZ2UgcGhhc2UpXG4gICAgaWYgKHRoaXMubGF5ZXJzLnN1cmdlIHx8IHRoaXMuc2ltUGhhc2UgPT09ICdzdXJnZScpIHtcbiAgICAgIGNvbnN0IHB0cyA9IHRoaXMuc2NlbmFyaW8uc3Rvcm1UcmFjaztcbiAgICAgIC8vIFNvZnQgdHJhY2sgY29uZSBnbG93XG4gICAgICB0aGlzLnZlY3RvckdmeC5saW5lU3R5bGUoOCwgMHgwNmI2ZDQsIDAuMTgpO1xuICAgICAgdGhpcy5zdHJva2VHcmlkUG9seWxpbmUodGhpcy52ZWN0b3JHZngsIHB0cyk7XG4gICAgICAvLyBEYXNoZWQgY3lhbiBzdG9ybSB0cmFqZWN0b3J5XG4gICAgICB0aGlzLnZlY3RvckdmeC5saW5lU3R5bGUoMiwgMHg2N2U4ZjksIDAuODUpO1xuICAgICAgdGhpcy5zdHJva2VEYXNoZWRHcmlkUG9seWxpbmUodGhpcy52ZWN0b3JHZngsIHB0cywgOCwgNiwgKHQgKiAyNCkgJSAxNCk7XG5cbiAgICAgIC8vIE9mZnNob3JlIGN5Y2xvbmUgd2F0Y2ggaWNvbiBhdCB0cmFjayBzdGFydCAod2hlbiBub3QgbWlkLXN1cmdlKVxuICAgICAgaWYgKHRoaXMuc2ltUGhhc2UgIT09ICdzdXJnZScpIHtcbiAgICAgICAgY29uc3Qgc3RhcnQgPSBwdHNbMF07XG4gICAgICAgIGNvbnN0IHN4ID0geCArIHN0YXJ0LmNvbCAqIGNlbGxXO1xuICAgICAgICBjb25zdCBzeSA9IHkgKyBzdGFydC5yb3cgKiBjZWxsSDtcbiAgICAgICAgdGhpcy5kcmF3Q3ljbG9uZVNwaXJhbCh0aGlzLnZlY3RvckdmeCwgc3gsIHN5LCAxNCwgdCAqIDIuNCwgMC43Mik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gQWN0aXZlIERpc2FzdGVyIFNpbXVsYXRpb24gVkZYXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnc2ltdWxhdGluZycpIHtcbiAgICAgIHRoaXMuZHJhd0Rpc2FzdGVyRngoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEaXNhc3RlckZ4KCk6IHZvaWQge1xuICAgIGNvbnN0IHsgeCwgeSwgd2lkdGgsIGNlbGxXLCBjZWxsSCB9ID0gdGhpcy5tYXBSZWN0O1xuICAgIGNvbnN0IGltcGFjdHMgPSB0aGlzLmxhc3RPdXRjb21lPy5zZWN0b3JJbXBhY3RzID8/IFtdO1xuXG4gICAgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdxdWFrZScpIHtcbiAgICAgIGNvbnN0IHAgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnNpbVRpbWVyIC8gMi4yLCAwLCAxKTtcbiAgICAgIGNvbnN0IGV4ID0geCArIHRoaXMuc2NlbmFyaW8uZXBpY2VudGVyLmNvbCAqIGNlbGxXO1xuICAgICAgY29uc3QgZXkgPSB5ICsgdGhpcy5zY2VuYXJpby5lcGljZW50ZXIucm93ICogY2VsbEg7XG4gICAgICBjb25zdCBtYXhSID0gd2lkdGggKiAwLjg1O1xuXG4gICAgICAvLyAzIGV4cGFuZGluZyBzZWlzbWljIHNob2Nrd2F2ZXNcbiAgICAgIGZvciAobGV0IHcgPSAwOyB3IDwgMzsgdysrKSB7XG4gICAgICAgIGNvbnN0IHdwID0gUGhhc2VyLk1hdGguQ2xhbXAoKHAgLSB3ICogMC4xNikgLyAwLjcsIDAsIDEpO1xuICAgICAgICBpZiAod3AgPD0gMCB8fCB3cCA+PSAxKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgciA9IHdwICogbWF4UjtcbiAgICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHdwKSAqIDAuODU7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKHcgPT09IDAgPyA1IDogMi41LCB3ID09PSAwID8gMHhmZWYwOGEgOiAweGY5NzMxNiwgYWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShleCwgZXksIHIpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWN0b3IgaW1wYWN0IC8gcmV0cm9maXQgc2hpZWxkIGZsYXNoZXMgYXMgd2F2ZSBwYXNzZXNcbiAgICAgIGNvbnN0IHdhdmVSID0gcCAqIG1heFI7XG4gICAgICBmb3IgKGNvbnN0IGltcCBvZiBpbXBhY3RzKSB7XG4gICAgICAgIGNvbnN0IGN4ID0geCArIChpbXAuY29sICsgMC41KSAqIGNlbGxXO1xuICAgICAgICBjb25zdCBjeSA9IHkgKyAoaW1wLnJvdyArIDAuNSkgKiBjZWxsSDtcbiAgICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoY3ggLSBleCwgY3kgLSBleSk7XG4gICAgICAgIGlmIChkIDwgd2F2ZVIgJiYgZCA+IHdhdmVSIC0gY2VsbFcgKiAyLjIpIHtcbiAgICAgICAgICBjb25zdCBzZWMgPSB0aGlzLmdldFNlY3RvcihpbXAuY29sLCBpbXAucm93KTtcbiAgICAgICAgICBjb25zdCBzaGllbGRlZCA9IHNlYz8ubWl0aWdhdGlvbnMucmV0cm9maXQgfHwgc2VjPy5taXRpZ2F0aW9ucy5zaXJlbjtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShzaGllbGRlZCA/IDB4MTBiOTgxIDogMHhlZjQ0NDQsIHNoaWVsZGVkID8gMC4zNSA6IDAuNDUpO1xuICAgICAgICAgIHRoaXMuZnhHZnguZmlsbFJlY3QoeCArIGltcC5jb2wgKiBjZWxsVyArIDIsIHkgKyBpbXAucm93ICogY2VsbEggKyAyLCBjZWxsVyAtIDQsIGNlbGxIIC0gNCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdzdXJnZScpIHtcbiAgICAgIGNvbnN0IHAgPSBQaGFzZXIuTWF0aC5DbGFtcCgodGhpcy5zaW1UaW1lciAtIDIuMikgLyAyLjQsIDAsIDEpO1xuICAgICAgY29uc3QgcHRzID0gdGhpcy5zY2VuYXJpby5zdG9ybVRyYWNrO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5zYW1wbGVHcmlkUG9seWxpbmUocHRzLCBwKTtcbiAgICAgIGNvbnN0IGN4ID0geCArIHBvcy5jb2wgKiBjZWxsVztcbiAgICAgIGNvbnN0IGN5ID0geSArIHBvcy5yb3cgKiBjZWxsSDtcblxuICAgICAgLy8gTGFyZ2Ugc3dlZXBpbmcgY3ljbG9uZSBleWVcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4MDZiNmQ0LCAwLjE2KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShjeCwgY3ksIGNlbGxXICogMS40NSk7XG4gICAgICB0aGlzLmRyYXdDeWNsb25lU3BpcmFsKHRoaXMuZnhHZngsIGN4LCBjeSwgY2VsbFcgKiAwLjg1LCB0aGlzLmVsYXBzZWQgKiA2LjUsIDAuOTUpO1xuXG4gICAgICAvLyBTd2VlcGluZyBzdG9ybS1zdXJnZSB3YXZlIGNyZXN0IGhpdHRpbmcgY29hc3RhbCBzZWN0b3JzXG4gICAgICBpZiAocCA+IDAuMzIpIHtcbiAgICAgICAgY29uc3Qgc3VyZ2VQID0gKHAgLSAwLjMyKSAvIDAuNjg7XG4gICAgICAgIGZvciAoY29uc3QgaW1wIG9mIGltcGFjdHMpIHtcbiAgICAgICAgICBjb25zdCBzZWMgPSB0aGlzLmdldFNlY3RvcihpbXAuY29sLCBpbXAucm93KTtcbiAgICAgICAgICBpZiAoIXNlYyB8fCBzZWMuc3VyZ2VSaXNrIDwgMC4yNSkgY29udGludWU7XG4gICAgICAgICAgY29uc3Qgc3ggPSB4ICsgKGltcC5jb2wgKyAwLjUpICogY2VsbFc7XG4gICAgICAgICAgY29uc3Qgc3kgPSB5ICsgKGltcC5yb3cgKyAwLjUpICogY2VsbEg7XG4gICAgICAgICAgY29uc3QgYnVmZmVyZWQgPSBzZWMubWl0aWdhdGlvbnMubWFuZ3JvdmU7XG4gICAgICAgICAgY29uc3QgcHVsc2UgPSBNYXRoLnNpbihzdXJnZVAgKiBNYXRoLlBJKTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShidWZmZXJlZCA/IDB4MTBiOTgxIDogMHgzOGJkZjgsIDAuNDIgKiBwdWxzZSk7XG4gICAgICAgICAgdGhpcy5meEdmeC5maWxsUmVjdCh4ICsgaW1wLmNvbCAqIGNlbGxXICsgMiwgeSArIGltcC5yb3cgKiBjZWxsSCArIDIsIGNlbGxXIC0gNCwgY2VsbEggLSA0KTtcbiAgICAgICAgICBpZiAoYnVmZmVyZWQpIHtcbiAgICAgICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgMHgzNGQzOTksIDAuOSAqIHB1bHNlKTtcbiAgICAgICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHN4LCBzeSwgY2VsbFcgKiAwLjQyICogKDAuNyArIDAuMyAqIHN1cmdlUCkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0N5Y2xvbmVTcGlyYWwoXG4gICAgZ2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGFuZ2xlT2Zmc2V0OiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBnZngubGluZVN0eWxlKDIuNSwgMHhhNWYzZmMsIGFscGhhKTtcbiAgICBnZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogMC4yNik7XG4gICAgZm9yIChsZXQgYXJtID0gMDsgYXJtIDwgMzsgYXJtKyspIHtcbiAgICAgIGNvbnN0IGJhc2VBbmdsZSA9IGFuZ2xlT2Zmc2V0ICsgKGFybSAqIE1hdGguUEkgKiAyKSAvIDM7XG4gICAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAxNjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGYgPSBpIC8gMTY7XG4gICAgICAgIGNvbnN0IGEgPSBiYXNlQW5nbGUgKyBmICogMi4xO1xuICAgICAgICBjb25zdCByID0gcmFkaXVzICogKDAuMjggKyBmICogMC43Mik7XG4gICAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICAgIGNvbnN0IHB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHI7XG4gICAgICAgIGlmIChpID09PSAwKSBnZngubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZ2Z4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0cm9rZUdyaWRQb2x5bGluZShnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgcHRzOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9W10pOiB2b2lkIHtcbiAgICBjb25zdCB7IHgsIHksIGNlbGxXLCBjZWxsSCB9ID0gdGhpcy5tYXBSZWN0O1xuICAgIGlmIChwdHMubGVuZ3RoIDwgMikgcmV0dXJuO1xuICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICBnZngubW92ZVRvKHggKyBwdHNbMF0uY29sICogY2VsbFcsIHkgKyBwdHNbMF0ucm93ICogY2VsbEgpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBnZngubGluZVRvKHggKyBwdHNbaV0uY29sICogY2VsbFcsIHkgKyBwdHNbaV0ucm93ICogY2VsbEgpO1xuICAgIH1cbiAgICBnZnguc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdHJva2VEYXNoZWRHcmlkUG9seWxpbmUoXG4gICAgZ2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgcHRzOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9W10sXG4gICAgZGFzaExlbjogbnVtYmVyLFxuICAgIGdhcExlbjogbnVtYmVyLFxuICAgIG9mZnNldDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgeCwgeSwgY2VsbFcsIGNlbGxIIH0gPSB0aGlzLm1hcFJlY3Q7XG4gICAgY29uc3QgY3ljbGUgPSBkYXNoTGVuICsgZ2FwTGVuO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgYXggPSB4ICsgcHRzW2ldLmNvbCAqIGNlbGxXO1xuICAgICAgY29uc3QgYXkgPSB5ICsgcHRzW2ldLnJvdyAqIGNlbGxIO1xuICAgICAgY29uc3QgYnggPSB4ICsgcHRzW2kgKyAxXS5jb2wgKiBjZWxsVztcbiAgICAgIGNvbnN0IGJ5ID0geSArIHB0c1tpICsgMV0ucm93ICogY2VsbEg7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChieCAtIGF4LCBieSAtIGF5KTtcbiAgICAgIGlmIChkaXN0IDw9IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdXggPSAoYnggLSBheCkgLyBkaXN0O1xuICAgICAgY29uc3QgdXkgPSAoYnkgLSBheSkgLyBkaXN0O1xuICAgICAgbGV0IGQgPSAtb2Zmc2V0O1xuICAgICAgd2hpbGUgKGQgPCBkaXN0KSB7XG4gICAgICAgIGNvbnN0IHMgPSBNYXRoLm1heCgwLCBkKTtcbiAgICAgICAgY29uc3QgZSA9IE1hdGgubWluKGRpc3QsIGQgKyBkYXNoTGVuKTtcbiAgICAgICAgaWYgKGUgPiBzKSB7XG4gICAgICAgICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGdmeC5tb3ZlVG8oYXggKyB1eCAqIHMsIGF5ICsgdXkgKiBzKTtcbiAgICAgICAgICBnZngubGluZVRvKGF4ICsgdXggKiBlLCBheSArIHV5ICogZSk7XG4gICAgICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuICAgICAgICBkICs9IGN5Y2xlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlR3JpZFBvbHlsaW5lKHB0czogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfVtdLCB0OiBudW1iZXIpOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHtcbiAgICBpZiAocHRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHsgY29sOiAwLCByb3c6IDAgfTtcbiAgICBpZiAocHRzLmxlbmd0aCA9PT0gMSkgcmV0dXJuIHB0c1swXTtcbiAgICBjb25zdCBzY2FsZWQgPSBQaGFzZXIuTWF0aC5DbGFtcCh0LCAwLCAxKSAqIChwdHMubGVuZ3RoIC0gMSk7XG4gICAgY29uc3QgaSA9IE1hdGgubWluKHB0cy5sZW5ndGggLSAyLCBNYXRoLmZsb29yKHNjYWxlZCkpO1xuICAgIGNvbnN0IGZyYWMgPSBzY2FsZWQgLSBpO1xuICAgIHJldHVybiB7XG4gICAgICBjb2w6IHB0c1tpXS5jb2wgKyAocHRzW2kgKyAxXS5jb2wgLSBwdHNbaV0uY29sKSAqIGZyYWMsXG4gICAgICByb3c6IHB0c1tpXS5yb3cgKyAocHRzW2kgKyAxXS5yb3cgLSBwdHNbaV0ucm93KSAqIGZyYWMsXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR3JpZFBvaW50LCBTY2VuYXJpb0NvbmZpZywgU2VjdG9yRGF0YSwgVGVycmFpblR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IENPTFMgPSAxMjtcbmNvbnN0IFJPV1MgPSA4O1xuXG5jb25zdCBST1dfTEVUVEVSUyA9IFsnQScsICdCJywgJ0MnLCAnRCcsICdFJywgJ0YnLCAnRycsICdIJ107XG5cbi8vIFRlcnJhaW4gZ3JpZCBhbGlnbmVkIHByZWNpc2VseSB3aXRoIGFzc2V0cy9iYWNrZ3JvdW5kcy9naXNfcmVnaW9uX21hcC5wbmdcbi8vIE8gPSBvY2VhbiwgQyA9IGNvYXN0LCBJID0gaW5sYW5kIHBsYWluLCBNID0gbW91bnRhaW4gcmlkZ2VcbmNvbnN0IEJBU0VfVEVSUkFJTl9NQVA6IHN0cmluZ1tdID0gW1xuICAnT09PQ0lJTU1NTUlJJywgLy8gUm93IEEgKDApXG4gICdPT09PQ0lNTU1NSUknLCAvLyBSb3cgQiAoMSlcbiAgJ09PT09DSU1NTU1JSScsIC8vIFJvdyBDICgyKVxuICAnT09PT09PQ0lJTU1NJywgLy8gUm93IEQgKDMpXG4gICdPT09PT09DSUlNTU0nLCAvLyBSb3cgRSAoNClcbiAgJ09PT09PT09DSUlNTScsIC8vIFJvdyBGICg1KVxuICAnT09PT09PT09DSUkgTScucmVwbGFjZSgnICcsICcnKSwgLy8gUm93IEcgKDYpXG4gICdPT09PT09PT09DSUknLCAvLyBSb3cgSCAoNylcbl07XG5cbmNvbnN0IENIQVJfVE9fVEVSUkFJTjogUmVjb3JkPHN0cmluZywgVGVycmFpblR5cGU+ID0ge1xuICBPOiAnb2NlYW4nLFxuICBDOiAnY29hc3QnLFxuICBJOiAnaW5sYW5kJyxcbiAgTTogJ21vdW50YWluJyxcbn07XG5cbmZ1bmN0aW9uIGRpc3RUb1NlZ21lbnQocHg6IG51bWJlciwgcHk6IG51bWJlciwgYXg6IG51bWJlciwgYXk6IG51bWJlciwgYng6IG51bWJlciwgYnk6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGR4ID0gYnggLSBheDtcbiAgY29uc3QgZHkgPSBieSAtIGF5O1xuICBjb25zdCBsZW5TcSA9IGR4ICogZHggKyBkeSAqIGR5O1xuICBpZiAobGVuU3EgPT09IDApIHJldHVybiBNYXRoLmh5cG90KHB4IC0gYXgsIHB5IC0gYXkpO1xuICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKChweCAtIGF4KSAqIGR4ICsgKHB5IC0gYXkpICogZHkpIC8gbGVuU3EpKTtcbiAgcmV0dXJuIE1hdGguaHlwb3QocHggLSAoYXggKyB0ICogZHgpLCBweSAtIChheSArIHQgKiBkeSkpO1xufVxuXG5mdW5jdGlvbiBtaW5EaXN0VG9Qb2x5bGluZXMoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBsaW5lczogR3JpZFBvaW50W11bXSk6IG51bWJlciB7XG4gIGxldCBiZXN0ID0gSW5maW5pdHk7XG4gIGZvciAoY29uc3QgbGluZSBvZiBsaW5lcykge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGluZS5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGQgPSBkaXN0VG9TZWdtZW50KGNvbCwgcm93LCBsaW5lW2ldLmNvbCwgbGluZVtpXS5yb3csIGxpbmVbaSArIDFdLmNvbCwgbGluZVtpICsgMV0ucm93KTtcbiAgICAgIGlmIChkIDwgYmVzdCkgYmVzdCA9IGQ7XG4gICAgfVxuICB9XG4gIHJldHVybiBiZXN0O1xufVxuXG5pbnRlcmZhY2UgUG9wU3BlYyB7XG4gIGNvbDogbnVtYmVyO1xuICByb3c6IG51bWJlcjtcbiAgbmFtZTogc3RyaW5nO1xuICBwb3A6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gYnVpbGRTZWN0b3JzKFxuICBmYXVsdExpbmVzOiBHcmlkUG9pbnRbXVtdLFxuICBxdWFrZUludGVuc2l0eTogbnVtYmVyLFxuICBzdG9ybUxhbmRmYWxsOiBHcmlkUG9pbnQsXG4gIHN1cmdlSW50ZW5zaXR5OiBudW1iZXIsXG4gIHBvcFNwZWNzOiBQb3BTcGVjW11cbik6IE9taXQ8U2VjdG9yRGF0YSwgJ21pdGlnYXRpb25zJz5bXSB7XG4gIGNvbnN0IHBvcExvb2t1cCA9IG5ldyBNYXA8c3RyaW5nLCBQb3BTcGVjPigpO1xuICBmb3IgKGNvbnN0IHAgb2YgcG9wU3BlY3MpIHtcbiAgICBwb3BMb29rdXAuc2V0KGAke3AuY29sfSwke3Aucm93fWAsIHApO1xuICB9XG5cbiAgY29uc3Qgc2VjdG9yczogT21pdDxTZWN0b3JEYXRhLCAnbWl0aWdhdGlvbnMnPltdID0gW107XG4gIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IFJPV1M7IHJvdysrKSB7XG4gICAgZm9yIChsZXQgY29sID0gMDsgY29sIDwgQ09MUzsgY29sKyspIHtcbiAgICAgIGNvbnN0IGNoID0gQkFTRV9URVJSQUlOX01BUFtyb3ddW2NvbF0gfHwgJ08nO1xuICAgICAgY29uc3QgdGVycmFpbiA9IENIQVJfVE9fVEVSUkFJTltjaF0gfHwgJ29jZWFuJztcbiAgICAgIGNvbnN0IGlkID0gYCR7Uk9XX0xFVFRFUlNbcm93XX0tJHtTdHJpbmcoY29sICsgMSkucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgICAgY29uc3Qgc3BlYyA9IHBvcExvb2t1cC5nZXQoYCR7Y29sfSwke3Jvd31gKTtcblxuICAgICAgbGV0IG5hbWUgPSBzcGVjPy5uYW1lID8/ICcnO1xuICAgICAgaWYgKCFuYW1lKSB7XG4gICAgICAgIGlmICh0ZXJyYWluID09PSAnb2NlYW4nKSBuYW1lID0gJ09mZnNob3JlIEJhc2luJztcbiAgICAgICAgZWxzZSBpZiAodGVycmFpbiA9PT0gJ2NvYXN0JykgbmFtZSA9IGBDb2FzdGFsIFNlY3RvciAke2lkfWA7XG4gICAgICAgIGVsc2UgaWYgKHRlcnJhaW4gPT09ICdtb3VudGFpbicpIG5hbWUgPSBgUmlkZ2UgU2VjdG9yICR7aWR9YDtcbiAgICAgICAgZWxzZSBuYW1lID0gYEJhc2luIFNlY3RvciAke2lkfWA7XG4gICAgICB9XG5cbiAgICAgIGxldCBzZWlzbWljUmlzayA9IDA7XG4gICAgICBsZXQgc3VyZ2VSaXNrID0gMDtcblxuICAgICAgaWYgKHRlcnJhaW4gIT09ICdvY2VhbicpIHtcbiAgICAgICAgLy8gU2Vpc21pYyBpbnRlbnNpdHkgZGVjYXlzIHdpdGggZGlzdGFuY2UgZnJvbSBmYXVsdCBwb2x5bGluZVxuICAgICAgICBjb25zdCBkRmF1bHQgPSBtaW5EaXN0VG9Qb2x5bGluZXMoY29sLCByb3csIGZhdWx0TGluZXMpO1xuICAgICAgICBjb25zdCByYXdTZWlzbWljID0gTWF0aC5leHAoLWRGYXVsdCAqIDAuNjIpICogcXVha2VJbnRlbnNpdHk7XG4gICAgICAgIC8vIFNvZnQgY29hc3RhbCBiYXNpbnMgc2xpZ2h0bHkgYW1wbGlmeSBzaGFraW5nXG4gICAgICAgIGNvbnN0IHNvaWxBbXAgPSB0ZXJyYWluID09PSAnaW5sYW5kJyA/IDEuMDYgOiB0ZXJyYWluID09PSAnY29hc3QnID8gMS4wNCA6IDAuOTQ7XG4gICAgICAgIHNlaXNtaWNSaXNrID0gTWF0aC5tYXgoMC4wOCwgTWF0aC5taW4oMC45OCwgcmF3U2Vpc21pYyAqIHNvaWxBbXApKTtcblxuICAgICAgICAvLyBTdG9ybSBzdXJnZSBoaXRzIGNvYXN0bGluZSBoYXJkZXN0LCBlc3BlY2lhbGx5IG5lYXIgc3Rvcm0gbGFuZGZhbGwgYmF5LCBhbmQgc3BpbGxzIG1vZGVzdGx5IGludG8gYWRqYWNlbnQgaW5sYW5kIHBsYWluc1xuICAgICAgICBjb25zdCBkU3Rvcm0gPSBNYXRoLmh5cG90KGNvbCAtIHN0b3JtTGFuZGZhbGwuY29sLCByb3cgLSBzdG9ybUxhbmRmYWxsLnJvdyk7XG4gICAgICAgIGlmICh0ZXJyYWluID09PSAnY29hc3QnKSB7XG4gICAgICAgICAgc3VyZ2VSaXNrID0gTWF0aC5tYXgoMC4yOCwgTWF0aC5taW4oMC45NiwgKDAuOTggLSBkU3Rvcm0gKiAwLjExKSAqIHN1cmdlSW50ZW5zaXR5KSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGVycmFpbiA9PT0gJ2lubGFuZCcpIHtcbiAgICAgICAgICAvLyBDaGVjayBpZiBhZGphY2VudCB0byBhIGNvYXN0IGNlbGxcbiAgICAgICAgICBsZXQgbmVhckNvYXN0ID0gZmFsc2U7XG4gICAgICAgICAgZm9yIChsZXQgZHIgPSAtMTsgZHIgPD0gMTsgZHIrKykge1xuICAgICAgICAgICAgZm9yIChsZXQgZGMgPSAtMTsgZGMgPD0gMTsgZGMrKykge1xuICAgICAgICAgICAgICBjb25zdCBuciA9IHJvdyArIGRyO1xuICAgICAgICAgICAgICBjb25zdCBuYyA9IGNvbCArIGRjO1xuICAgICAgICAgICAgICBpZiAobnIgPj0gMCAmJiBuciA8IFJPV1MgJiYgbmMgPj0gMCAmJiBuYyA8IENPTFMgJiYgQkFTRV9URVJSQUlOX01BUFtucl1bbmNdID09PSAnQycpIHtcbiAgICAgICAgICAgICAgICBuZWFyQ29hc3QgPSB0cnVlO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChuZWFyQ29hc3QpIHtcbiAgICAgICAgICAgIHN1cmdlUmlzayA9IE1hdGgubWF4KDAuMTIsIE1hdGgubWluKDAuNjgsICgwLjY0IC0gZFN0b3JtICogMC4wOSkgKiBzdXJnZUludGVuc2l0eSkpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzdXJnZVJpc2sgPSAwLjA0O1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzdXJnZVJpc2sgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHBvcHVsYXRpb24gPSB0ZXJyYWluID09PSAnb2NlYW4nID8gMCA6IHNwZWM/LnBvcCA/PyAodGVycmFpbiA9PT0gJ21vdW50YWluJyA/IDI1MDAgOiA0MDAwKTtcblxuICAgICAgc2VjdG9ycy5wdXNoKHtcbiAgICAgICAgaWQsXG4gICAgICAgIGNvbCxcbiAgICAgICAgcm93LFxuICAgICAgICBuYW1lLFxuICAgICAgICB0ZXJyYWluLFxuICAgICAgICBwb3B1bGF0aW9uLFxuICAgICAgICBzZWlzbWljUmlzazogTnVtYmVyKHNlaXNtaWNSaXNrLnRvRml4ZWQoMikpLFxuICAgICAgICBzdXJnZVJpc2s6IE51bWJlcihzdXJnZVJpc2sudG9GaXhlZCgyKSksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHNlY3RvcnM7XG59XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2Nhc2NhZGlhLWJheScsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdDYXNjYWRpYSBCYXknLFxuICAgIHN1YnRpdGxlOiAnU2NlbmFyaW8gMSBvZiAzIFx1MjAxNCBDb2FzdGFsIFN1YmR1Y3Rpb24gJiBDeWNsb25lJyxcbiAgICBoYXphcmRTdW1tYXJ5OiAnTTcuMiBGYXVsdCBSdXB0dXJlICsgQ2F0LTQgQ3ljbG9uZScsXG4gICAgcXVha2VMYWJlbDogJ003LjIgRkFVTFQgUlVQVFVSRScsXG4gICAgc3Rvcm1MYWJlbDogJ0NBVEVHT1JZLTQgQ1lDTE9ORSBTVVJHRScsXG4gICAgYnVkZ2V0OiAxMDAsXG4gICAgY29sczogQ09MUyxcbiAgICByb3dzOiBST1dTLFxuICAgIGZhdWx0TGluZXM6IFtcbiAgICAgIFtcbiAgICAgICAgeyBjb2w6IDUuMSwgcm93OiAtMC4yIH0sXG4gICAgICAgIHsgY29sOiA2LjQsIHJvdzogMS41IH0sXG4gICAgICAgIHsgY29sOiA3LjcsIHJvdzogMy4xIH0sXG4gICAgICAgIHsgY29sOiA4LjgsIHJvdzogNC44IH0sXG4gICAgICAgIHsgY29sOiAxMC4yLCByb3c6IDYuNCB9LFxuICAgICAgICB7IGNvbDogMTEuNCwgcm93OiA3LjkgfSxcbiAgICAgIF0sXG4gICAgXSxcbiAgICBlcGljZW50ZXI6IHsgY29sOiA3LjcsIHJvdzogMy4xIH0sXG4gICAgc3Rvcm1UcmFjazogW1xuICAgICAgeyBjb2w6IDAuNCwgcm93OiA2LjQgfSxcbiAgICAgIHsgY29sOiAyLjMsIHJvdzogNS41IH0sXG4gICAgICB7IGNvbDogNC4yLCByb3c6IDQuNiB9LFxuICAgICAgeyBjb2w6IDYuMCwgcm93OiA0LjAgfSxcbiAgICAgIHsgY29sOiA3LjgsIHJvdzogMy41IH0sXG4gICAgXSxcbiAgICBtYXBUaW50OiAweGZmZmZmZixcbiAgICBzZWN0b3JzOiBidWlsZFNlY3RvcnMoXG4gICAgICBbXG4gICAgICAgIFtcbiAgICAgICAgICB7IGNvbDogNS4xLCByb3c6IC0wLjIgfSxcbiAgICAgICAgICB7IGNvbDogNi40LCByb3c6IDEuNSB9LFxuICAgICAgICAgIHsgY29sOiA3LjcsIHJvdzogMy4xIH0sXG4gICAgICAgICAgeyBjb2w6IDguOCwgcm93OiA0LjggfSxcbiAgICAgICAgICB7IGNvbDogMTAuMiwgcm93OiA2LjQgfSxcbiAgICAgICAgICB7IGNvbDogMTEuNCwgcm93OiA3LjkgfSxcbiAgICAgICAgXSxcbiAgICAgIF0sXG4gICAgICAwLjk1LFxuICAgICAgeyBjb2w6IDYsIHJvdzogNCB9LFxuICAgICAgMC45NSxcbiAgICAgIFtcbiAgICAgICAgeyBjb2w6IDMsIHJvdzogMCwgbmFtZTogJ05vcnRocG9pbnQgUGllcicsIHBvcDogMTIwMDAgfSxcbiAgICAgICAgeyBjb2w6IDQsIHJvdzogMSwgbmFtZTogJ0NhcGUgU29saXMnLCBwb3A6IDE4MDAwIH0sXG4gICAgICAgIHsgY29sOiA0LCByb3c6IDIsIG5hbWU6ICdIYXJib3J2aWV3JywgcG9wOiAyODAwMCB9LFxuICAgICAgICB7IGNvbDogNSwgcm93OiAxLCBuYW1lOiAnT2FrcmlkZ2UnLCBwb3A6IDIyMDAwIH0sXG4gICAgICAgIHsgY29sOiA1LCByb3c6IDIsIG5hbWU6ICdNaWR2YWxlJywgcG9wOiAzMjAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiAyLCBuYW1lOiAnRmF1bHRsaW5lIEp1bmN0aW9uJywgcG9wOiA0MjAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiAzLCBuYW1lOiAnQ3Jlc2NlbnQgUG9ydCcsIHBvcDogNTQwMDAgfSxcbiAgICAgICAgeyBjb2w6IDcsIHJvdzogMywgbmFtZTogJ0Nhc2NhZGlhIE1ldHJvJywgcG9wOiA2MjAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiA0LCBuYW1lOiAnQmF5c2hvcmUgQ29yZScsIHBvcDogNDgwMDAgfSxcbiAgICAgICAgeyBjb2w6IDcsIHJvdzogNCwgbmFtZTogJ1JpdmVyYmVuZCcsIHBvcDogMzgwMDAgfSxcbiAgICAgICAgeyBjb2w6IDgsIHJvdzogNCwgbmFtZTogJ0Zvb3RoaWxsIFRlcnJhY2UnLCBwb3A6IDM0MDAwIH0sXG4gICAgICAgIHsgY29sOiA3LCByb3c6IDUsIG5hbWU6ICdTb3V0aCBTcGl0JywgcG9wOiAyNjAwMCB9LFxuICAgICAgICB7IGNvbDogOCwgcm93OiA1LCBuYW1lOiAnRGVsdGEgUGxhaW5zJywgcG9wOiAyNDAwMCB9LFxuICAgICAgICB7IGNvbDogOCwgcm93OiA2LCBuYW1lOiAnVGlkZXdhdGVyIFRvd24nLCBwb3A6IDE5MDAwIH0sXG4gICAgICAgIHsgY29sOiA5LCByb3c6IDYsIG5hbWU6ICdDZWRhciBWYWxsZXknLCBwb3A6IDI5MDAwIH0sXG4gICAgICAgIHsgY29sOiA5LCByb3c6IDcsIG5hbWU6ICdDYXBlIE1hcmluYScsIHBvcDogMTQwMDAgfSxcbiAgICAgICAgeyBjb2w6IDEwLCByb3c6IDYsIG5hbWU6ICdFYXN0Z2F0ZScsIHBvcDogMTYwMDAgfSxcbiAgICAgICAgeyBjb2w6IDEwLCByb3c6IDEsIG5hbWU6ICdIaWdobGFuZCBTdGF0aW9uJywgcG9wOiA5MDAwIH0sXG4gICAgICAgIHsgY29sOiA4LCByb3c6IDIsIG5hbWU6ICdTdW1taXQgUGFzcycsIHBvcDogMTEwMDAgfSxcbiAgICAgIF1cbiAgICApLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwYWNpZmljLWNhbGRlcmEnLFxuICAgIGluZGV4OiAxLFxuICAgIHRpdGxlOiAnUGFjaWZpYyBDYWxkZXJhJyxcbiAgICBzdWJ0aXRsZTogJ1NjZW5hcmlvIDIgb2YgMyBcdTIwMTQgRHVhbC1CcmFuY2ggRmF1bHQgJiBDYXQtNSBUeXBob29uJyxcbiAgICBoYXphcmRTdW1tYXJ5OiAnTTcuOCBNZWdhdGhydXN0ICsgQ2F0LTUgU3VwZXIgVHlwaG9vbicsXG4gICAgcXVha2VMYWJlbDogJ003LjggTUVHQVRIUlVTVCBRVUFLRScsXG4gICAgc3Rvcm1MYWJlbDogJ0NBVEVHT1JZLTUgU1VQRVIgVFlQSE9PTicsXG4gICAgYnVkZ2V0OiAxMTUsXG4gICAgY29sczogQ09MUyxcbiAgICByb3dzOiBST1dTLFxuICAgIGZhdWx0TGluZXM6IFtcbiAgICAgIFtcbiAgICAgICAgeyBjb2w6IDQuMCwgcm93OiAtMC4yIH0sXG4gICAgICAgIHsgY29sOiA1LjUsIHJvdzogMS44IH0sXG4gICAgICAgIHsgY29sOiA2LjgsIHJvdzogMy44IH0sXG4gICAgICAgIHsgY29sOiA4LjEsIHJvdzogNS42IH0sXG4gICAgICAgIHsgY29sOiA5LjUsIHJvdzogNy44IH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7IGNvbDogNi44LCByb3c6IDMuOCB9LFxuICAgICAgICB7IGNvbDogOC42LCByb3c6IDMuMiB9LFxuICAgICAgICB7IGNvbDogMTAuNiwgcm93OiAyLjMgfSxcbiAgICAgICAgeyBjb2w6IDExLjgsIHJvdzogMS41IH0sXG4gICAgICBdLFxuICAgIF0sXG4gICAgZXBpY2VudGVyOiB7IGNvbDogNi44LCByb3c6IDMuOCB9LFxuICAgIHN0b3JtVHJhY2s6IFtcbiAgICAgIHsgY29sOiAwLjMsIHJvdzogMy4yIH0sXG4gICAgICB7IGNvbDogMi4yLCByb3c6IDIuOSB9LFxuICAgICAgeyBjb2w6IDQuMSwgcm93OiAyLjcgfSxcbiAgICAgIHsgY29sOiA1LjksIHJvdzogMy4xIH0sXG4gICAgICB7IGNvbDogNy43LCByb3c6IDMuOCB9LFxuICAgIF0sXG4gICAgbWFwVGludDogMHhlNmYxZmYsXG4gICAgc2VjdG9yczogYnVpbGRTZWN0b3JzKFxuICAgICAgW1xuICAgICAgICBbXG4gICAgICAgICAgeyBjb2w6IDQuMCwgcm93OiAtMC4yIH0sXG4gICAgICAgICAgeyBjb2w6IDUuNSwgcm93OiAxLjggfSxcbiAgICAgICAgICB7IGNvbDogNi44LCByb3c6IDMuOCB9LFxuICAgICAgICAgIHsgY29sOiA4LjEsIHJvdzogNS42IH0sXG4gICAgICAgICAgeyBjb2w6IDkuNSwgcm93OiA3LjggfSxcbiAgICAgICAgXSxcbiAgICAgICAgW1xuICAgICAgICAgIHsgY29sOiA2LjgsIHJvdzogMy44IH0sXG4gICAgICAgICAgeyBjb2w6IDguNiwgcm93OiAzLjIgfSxcbiAgICAgICAgICB7IGNvbDogMTAuNiwgcm93OiAyLjMgfSxcbiAgICAgICAgICB7IGNvbDogMTEuOCwgcm93OiAxLjUgfSxcbiAgICAgICAgXSxcbiAgICAgIF0sXG4gICAgICAxLjAyLFxuICAgICAgeyBjb2w6IDUsIHJvdzogMyB9LFxuICAgICAgMS4wNixcbiAgICAgIFtcbiAgICAgICAgeyBjb2w6IDMsIHJvdzogMCwgbmFtZTogJ0JlYWNvbiBIZWFkJywgcG9wOiAyNDAwMCB9LFxuICAgICAgICB7IGNvbDogNCwgcm93OiAxLCBuYW1lOiAnQ2FsZGVyYSBXaGFyZicsIHBvcDogNDQwMDAgfSxcbiAgICAgICAgeyBjb2w6IDQsIHJvdzogMiwgbmFtZTogJ05vcnRoIEJheSBDaXR5JywgcG9wOiA1ODAwMCB9LFxuICAgICAgICB7IGNvbDogNSwgcm93OiAxLCBuYW1lOiAnQmFzYWx0IFJpZGdlJywgcG9wOiAzNjAwMCB9LFxuICAgICAgICB7IGNvbDogNSwgcm93OiAyLCBuYW1lOiAnV2VzdGdhdGUgQ29yZScsIHBvcDogNTIwMDAgfSxcbiAgICAgICAgeyBjb2w6IDYsIHJvdzogMywgbmFtZTogJ1BvcnQgTWVyaWRpYW4nLCBwb3A6IDYwMDAwIH0sXG4gICAgICAgIHsgY29sOiA3LCByb3c6IDMsIG5hbWU6ICdDZW50cmFsIE5leHVzJywgcG9wOiA1NjAwMCB9LFxuICAgICAgICB7IGNvbDogOCwgcm93OiAzLCBuYW1lOiAnSXJvbndvcmtzJywgcG9wOiAzMjAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiA0LCBuYW1lOiAnTGFnb29uIERpc3RyaWN0JywgcG9wOiA0NjAwMCB9LFxuICAgICAgICB7IGNvbDogNywgcm93OiA0LCBuYW1lOiAnU291dGhicmlkZ2UnLCBwb3A6IDM5MDAwIH0sXG4gICAgICAgIHsgY29sOiA3LCByb3c6IDUsIG5hbWU6ICdQZWxpY2FuIFBvaW50JywgcG9wOiAzNDAwMCB9LFxuICAgICAgICB7IGNvbDogOCwgcm93OiA1LCBuYW1lOiAnRXN0dWFyeSBDb21tb25zJywgcG9wOiA0MjAwMCB9LFxuICAgICAgICB7IGNvbDogOCwgcm93OiA2LCBuYW1lOiAnQ29yYWwgUmVhY2gnLCBwb3A6IDI4MDAwIH0sXG4gICAgICAgIHsgY29sOiA5LCByb3c6IDYsIG5hbWU6ICdSaWZ0IFZhbGxleScsIHBvcDogMzEwMDAgfSxcbiAgICAgICAgeyBjb2w6IDksIHJvdzogNywgbmFtZTogJ1NvdXRoZXJuIFF1YXknLCBwb3A6IDI2MDAwIH0sXG4gICAgICAgIHsgY29sOiAxMCwgcm93OiAyLCBuYW1lOiAnT2JzZXJ2YXRvcnknLCBwb3A6IDE4MDAwIH0sXG4gICAgICAgIHsgY29sOiAxMCwgcm93OiA3LCBuYW1lOiAnUGluZSBCbHVmZicsIHBvcDogMTUwMDAgfSxcbiAgICAgIF1cbiAgICApLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0d2luLXJpZnQnLFxuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnVHdpbi1SaWZ0IENvcnJpZG9yJyxcbiAgICBzdWJ0aXRsZTogJ1NjZW5hcmlvIDMgb2YgMyBcdTIwMTQgTWF4aW11bSBUcmlhZ2UgUmVzaWxpZW5jZSBUZXN0JyxcbiAgICBoYXphcmRTdW1tYXJ5OiAnTTguMCBUcmlwbGUtSnVuY3Rpb24gUXVha2UgKyBDYXQtNSBTdXJnZScsXG4gICAgcXVha2VMYWJlbDogJ004LjAgVFJJUExFLUpVTkNUSU9OIFFVQUtFJyxcbiAgICBzdG9ybUxhYmVsOiAnQ0FURUdPUlktNSBNRUdBIFNVUkdFJyxcbiAgICBidWRnZXQ6IDEyMCxcbiAgICBjb2xzOiBDT0xTLFxuICAgIHJvd3M6IFJPV1MsXG4gICAgZmF1bHRMaW5lczogW1xuICAgICAgW1xuICAgICAgICB7IGNvbDogMy40LCByb3c6IC0wLjIgfSxcbiAgICAgICAgeyBjb2w6IDQuNiwgcm93OiAyLjIgfSxcbiAgICAgICAgeyBjb2w6IDYuNCwgcm93OiA0LjEgfSxcbiAgICAgICAgeyBjb2w6IDguNiwgcm93OiA2LjIgfSxcbiAgICAgICAgeyBjb2w6IDEwLjYsIHJvdzogNy45IH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7IGNvbDogNi40LCByb3c6IDQuMSB9LFxuICAgICAgICB7IGNvbDogOC4yLCByb3c6IDIuNCB9LFxuICAgICAgICB7IGNvbDogMTAuMiwgcm93OiAwLjQgfSxcbiAgICAgIF0sXG4gICAgXSxcbiAgICBlcGljZW50ZXI6IHsgY29sOiA2LjQsIHJvdzogNC4xIH0sXG4gICAgc3Rvcm1UcmFjazogW1xuICAgICAgeyBjb2w6IDAuNSwgcm93OiA3LjEgfSxcbiAgICAgIHsgY29sOiAyLjgsIHJvdzogNi4xIH0sXG4gICAgICB7IGNvbDogNS4wLCByb3c6IDUuMiB9LFxuICAgICAgeyBjb2w6IDcuMCwgcm93OiA0LjggfSxcbiAgICAgIHsgY29sOiA4LjgsIHJvdzogNC41IH0sXG4gICAgXSxcbiAgICBtYXBUaW50OiAweGZmZWVmMCxcbiAgICBzZWN0b3JzOiBidWlsZFNlY3RvcnMoXG4gICAgICBbXG4gICAgICAgIFtcbiAgICAgICAgICB7IGNvbDogMy40LCByb3c6IC0wLjIgfSxcbiAgICAgICAgICB7IGNvbDogNC42LCByb3c6IDIuMiB9LFxuICAgICAgICAgIHsgY29sOiA2LjQsIHJvdzogNC4xIH0sXG4gICAgICAgICAgeyBjb2w6IDguNiwgcm93OiA2LjIgfSxcbiAgICAgICAgICB7IGNvbDogMTAuNiwgcm93OiA3LjkgfSxcbiAgICAgICAgXSxcbiAgICAgICAgW1xuICAgICAgICAgIHsgY29sOiA2LjQsIHJvdzogNC4xIH0sXG4gICAgICAgICAgeyBjb2w6IDguMiwgcm93OiAyLjQgfSxcbiAgICAgICAgICB7IGNvbDogMTAuMiwgcm93OiAwLjQgfSxcbiAgICAgICAgXSxcbiAgICAgIF0sXG4gICAgICAxLjA4LFxuICAgICAgeyBjb2w6IDcsIHJvdzogNSB9LFxuICAgICAgMS4xLFxuICAgICAgW1xuICAgICAgICB7IGNvbDogMywgcm93OiAwLCBuYW1lOiAnQnJlYWt3YXRlciBOb3J0aCcsIHBvcDogMjgwMDAgfSxcbiAgICAgICAgeyBjb2w6IDQsIHJvdzogMSwgbmFtZTogJ1NlYXdhbGwgVGVycmFjZScsIHBvcDogMzgwMDAgfSxcbiAgICAgICAgeyBjb2w6IDQsIHJvdzogMiwgbmFtZTogJ09sZCBIYXJib3InLCBwb3A6IDQ5MDAwIH0sXG4gICAgICAgIHsgY29sOiA1LCByb3c6IDIsIG5hbWU6ICdHcmFuaXRlIENpdmljJywgcG9wOiA0MjAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiAzLCBuYW1lOiAnQmF5ZnJvbnQgUGxhemEnLCBwb3A6IDY0MDAwIH0sXG4gICAgICAgIHsgY29sOiA3LCByb3c6IDMsIG5hbWU6ICdBcGV4IE1ldHJvJywgcG9wOiA2ODAwMCB9LFxuICAgICAgICB7IGNvbDogNiwgcm93OiA0LCBuYW1lOiAnVGlkYWwgRG9ja3MnLCBwb3A6IDU4MDAwIH0sXG4gICAgICAgIHsgY29sOiA3LCByb3c6IDQsIG5hbWU6ICdDb25mbHVlbmNlIEh1YicsIHBvcDogNTQwMDAgfSxcbiAgICAgICAgeyBjb2w6IDgsIHJvdzogNCwgbmFtZTogJ0NhbnlvbiBPdmVybG9vaycsIHBvcDogMzYwMDAgfSxcbiAgICAgICAgeyBjb2w6IDcsIHJvdzogNSwgbmFtZTogJ0JhcnJpZXIgUG9ydCcsIHBvcDogNTIwMDAgfSxcbiAgICAgICAgeyBjb2w6IDgsIHJvdzogNSwgbmFtZTogJ0xvd2xhbmQgTWV0cm8nLCBwb3A6IDQ4MDAwIH0sXG4gICAgICAgIHsgY29sOiA4LCByb3c6IDYsIG5hbWU6ICdFc3R1YXJ5IENhcGUnLCBwb3A6IDQ0MDAwIH0sXG4gICAgICAgIHsgY29sOiA5LCByb3c6IDYsIG5hbWU6ICdTb3V0aCBWYWxsZXknLCBwb3A6IDM4MDAwIH0sXG4gICAgICAgIHsgY29sOiA5LCByb3c6IDcsIG5hbWU6ICdTaG9hbCBIYXJib3InLCBwb3A6IDM0MDAwIH0sXG4gICAgICAgIHsgY29sOiAxMCwgcm93OiA3LCBuYW1lOiAnT3V0cG9zdCBFYXN0JywgcG9wOiAyMjAwMCB9LFxuICAgICAgICB7IGNvbDogOSwgcm93OiAxLCBuYW1lOiAnUmlkZ2UgUmVsYXknLCBwb3A6IDE4MDAwIH0sXG4gICAgICBdXG4gICAgKSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjbG9uZVNjZW5hcmlvU2VjdG9ycyhzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiBTZWN0b3JEYXRhW10ge1xuICByZXR1cm4gc2NlbmFyaW8uc2VjdG9ycy5tYXAoKHMpID0+ICh7XG4gICAgLi4ucyxcbiAgICBtaXRpZ2F0aW9uczoge1xuICAgICAgcmV0cm9maXQ6IGZhbHNlLFxuICAgICAgbWFuZ3JvdmU6IGZhbHNlLFxuICAgICAgc2lyZW46IGZhbHNlLFxuICAgIH0sXG4gIH0pKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIE1pdGlnYXRpb25TcGVjLFxuICBNaXRpZ2F0aW9uVHlwZSxcbiAgUmVzaWxpZW5jZUdyYWRlLFxuICBTY2VuYXJpb0NvbmZpZyxcbiAgU2VjdG9yRGF0YSxcbiAgU2VjdG9ySW1wYWN0LFxuICBTaW11bGF0aW9uT3V0Y29tZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUlUSUdBVElPTl9TUEVDUzogUmVjb3JkPE1pdGlnYXRpb25UeXBlLCBNaXRpZ2F0aW9uU3BlYz4gPSB7XG4gIHJldHJvZml0OiB7XG4gICAgaWQ6ICdyZXRyb2ZpdCcsXG4gICAgbmFtZTogJ1NlaXNtaWMgUmV0cm9maXQnLFxuICAgIHNob3J0TmFtZTogJ1JldHJvZml0JyxcbiAgICBjb3N0OiAyMCxcbiAgICBkZXNjcmlwdGlvbjogJ1JlaW5mb3JjZXMgc3RydWN0dXJlcyAmIGVuZm9yY2VzIHNlaXNtaWMgY29kZXMuIEN1dHMgcXVha2UgY2FzdWFsdGllcyAtNjUlICYgZGFtYWdlIC03MCUuJyxcbiAgICBlbGlnaWJsZU5vdGU6ICdMYW5kIHNlY3RvcnMgd2l0aCBwb3B1bGF0aW9uIG9yIGZhdWx0IGV4cG9zdXJlJyxcbiAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgIHNwcml0ZUtleTogJ21pdGlnYXRpb25fcmV0cm9maXQnLFxuICB9LFxuICBtYW5ncm92ZToge1xuICAgIGlkOiAnbWFuZ3JvdmUnLFxuICAgIG5hbWU6ICdNYW5ncm92ZSBCdWZmZXInLFxuICAgIHNob3J0TmFtZTogJ01hbmdyb3ZlcycsXG4gICAgY29zdDogMTUsXG4gICAgZGVzY3JpcHRpb246ICdSZXN0b3JlcyBjb2FzdGFsIHdldGxhbmRzLiBDdXRzIHN1cmdlIGNhc3VhbHRpZXMgLTYwJSwgZmxvb2QgZGFtYWdlIC03NSUgKCsyMCUgaW5sYW5kIGJ1ZmZlcikuJyxcbiAgICBlbGlnaWJsZU5vdGU6ICdDb2FzdGFsIHNlY3RvcnMgb25seScsXG4gICAgY29sb3I6ICcjMTBiOTgxJyxcbiAgICBzcHJpdGVLZXk6ICdtaXRpZ2F0aW9uX21hbmdyb3ZlJyxcbiAgfSxcbiAgc2lyZW46IHtcbiAgICBpZDogJ3NpcmVuJyxcbiAgICBuYW1lOiAnV2FybmluZyBTaXJlbnMnLFxuICAgIHNob3J0TmFtZTogJ1NpcmVucycsXG4gICAgY29zdDogMTAsXG4gICAgZGVzY3JpcHRpb246ICdBY291c3RpYyAmIG1vYmlsZSBhbGVydCBuZXR3b3JrLiBDdXRzIGNhc3VhbHRpZXMgLTQ1JSBhY3Jvc3MgYm90aCBxdWFrZXMgYW5kIGN5Y2xvbmVzLicsXG4gICAgZWxpZ2libGVOb3RlOiAnQW55IHBvcHVsYXRlZCBsYW5kIHNlY3RvcicsXG4gICAgY29sb3I6ICcjZjU5ZTBiJyxcbiAgICBzcHJpdGVLZXk6ICdtaXRpZ2F0aW9uX3NpcmVuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBjYW5GdW5kTWl0aWdhdGlvbihzZWN0b3I6IFNlY3RvckRhdGEsIHR5cGU6IE1pdGlnYXRpb25UeXBlKToge1xuICBhbGxvd2VkOiBib29sZWFuO1xuICByZWFzb24/OiBzdHJpbmc7XG59IHtcbiAgaWYgKHNlY3Rvci50ZXJyYWluID09PSAnb2NlYW4nKSB7XG4gICAgcmV0dXJuIHsgYWxsb3dlZDogZmFsc2UsIHJlYXNvbjogJ09DRUFOJyB9O1xuICB9XG4gIGlmICh0eXBlID09PSAnbWFuZ3JvdmUnKSB7XG4gICAgaWYgKHNlY3Rvci50ZXJyYWluICE9PSAnY29hc3QnKSB7XG4gICAgICByZXR1cm4geyBhbGxvd2VkOiBmYWxzZSwgcmVhc29uOiAnQ09BU1QgT05MWScgfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgYWxsb3dlZDogdHJ1ZSB9O1xuICB9XG4gIGlmICh0eXBlID09PSAnc2lyZW4nKSB7XG4gICAgaWYgKHNlY3Rvci5wb3B1bGF0aW9uIDw9IDApIHtcbiAgICAgIHJldHVybiB7IGFsbG93ZWQ6IGZhbHNlLCByZWFzb246ICdOTyBQT1AnIH07XG4gICAgfVxuICAgIHJldHVybiB7IGFsbG93ZWQ6IHRydWUgfTtcbiAgfVxuICAvLyByZXRyb2ZpdFxuICBpZiAoc2VjdG9yLnBvcHVsYXRpb24gPD0gMCAmJiBzZWN0b3Iuc2Vpc21pY1Jpc2sgPCAwLjI1KSB7XG4gICAgcmV0dXJuIHsgYWxsb3dlZDogZmFsc2UsIHJlYXNvbjogJ05PIElORlJBJyB9O1xuICB9XG4gIHJldHVybiB7IGFsbG93ZWQ6IHRydWUgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzSGlnaFJpc2tTZWN0b3Ioc2VjdG9yOiBTZWN0b3JEYXRhKTogYm9vbGVhbiB7XG4gIGlmIChzZWN0b3IudGVycmFpbiA9PT0gJ29jZWFuJyB8fCBzZWN0b3IucG9wdWxhdGlvbiA8IDgwMDApIHJldHVybiBmYWxzZTtcbiAgY29uc3QgcGVha0hhemFyZCA9IE1hdGgubWF4KHNlY3Rvci5zZWlzbWljUmlzaywgc2VjdG9yLnN1cmdlUmlzayk7XG4gIGNvbnN0IGNvbWJpbmVkID0gc2VjdG9yLnNlaXNtaWNSaXNrICogMC42ICsgc2VjdG9yLnN1cmdlUmlzayAqIDAuNjtcbiAgcmV0dXJuIHBlYWtIYXphcmQgPj0gMC41NSB8fCBjb21iaW5lZCA+PSAwLjY1O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNTZWN0b3JQcm90ZWN0ZWQoc2VjdG9yOiBTZWN0b3JEYXRhKTogYm9vbGVhbiB7XG4gIGNvbnN0IG0gPSBzZWN0b3IubWl0aWdhdGlvbnM7XG4gIHJldHVybiBtLnJldHJvZml0IHx8IG0ubWFuZ3JvdmUgfHwgbS5zaXJlbjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzU2VjdG9yV2VsbE1pdGlnYXRlZChzZWN0b3I6IFNlY3RvckRhdGEsIGFsbFNlY3RvcnM6IFNlY3RvckRhdGFbXSk6IGJvb2xlYW4ge1xuICBpZiAoIWlzSGlnaFJpc2tTZWN0b3Ioc2VjdG9yKSkgcmV0dXJuIHRydWU7XG4gIGNvbnN0IG0gPSBzZWN0b3IubWl0aWdhdGlvbnM7XG4gIGNvbnN0IG5lZWRzUXVha2UgPSBzZWN0b3Iuc2Vpc21pY1Jpc2sgPj0gMC41NTtcbiAgY29uc3QgbmVlZHNTdXJnZSA9IHNlY3Rvci5zdXJnZVJpc2sgPj0gMC41O1xuICBjb25zdCBoYXNOZWlnaGJvck1hbmdyb3ZlID0gaGFzQWRqYWNlbnRNYW5ncm92ZShzZWN0b3IsIGFsbFNlY3RvcnMpO1xuICBjb25zdCBxdWFrZUNvdmVyZWQgPSAhbmVlZHNRdWFrZSB8fCBtLnJldHJvZml0IHx8IG0uc2lyZW47XG4gIGNvbnN0IHN1cmdlQ292ZXJlZCA9ICFuZWVkc1N1cmdlIHx8IG0ubWFuZ3JvdmUgfHwgbS5zaXJlbiB8fCAoc2VjdG9yLnRlcnJhaW4gIT09ICdjb2FzdCcgJiYgaGFzTmVpZ2hib3JNYW5ncm92ZSk7XG4gIHJldHVybiBxdWFrZUNvdmVyZWQgJiYgc3VyZ2VDb3ZlcmVkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaGFzQWRqYWNlbnRNYW5ncm92ZShzZWN0b3I6IFNlY3RvckRhdGEsIGFsbFNlY3RvcnM6IFNlY3RvckRhdGFbXSk6IGJvb2xlYW4ge1xuICByZXR1cm4gYWxsU2VjdG9ycy5zb21lKFxuICAgIChvdGhlcikgPT5cbiAgICAgIG90aGVyLm1pdGlnYXRpb25zLm1hbmdyb3ZlICYmXG4gICAgICBNYXRoLmFicyhvdGhlci5jb2wgLSBzZWN0b3IuY29sKSArIE1hdGguYWJzKG90aGVyLnJvdyAtIHNlY3Rvci5yb3cpID09PSAxXG4gICk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQnVkZ2V0U3BlbnQoc2VjdG9yczogU2VjdG9yRGF0YVtdKTogbnVtYmVyIHtcbiAgbGV0IHNwZW50ID0gMDtcbiAgZm9yIChjb25zdCBzIG9mIHNlY3RvcnMpIHtcbiAgICBpZiAocy5taXRpZ2F0aW9ucy5yZXRyb2ZpdCkgc3BlbnQgKz0gTUlUSUdBVElPTl9TUEVDUy5yZXRyb2ZpdC5jb3N0O1xuICAgIGlmIChzLm1pdGlnYXRpb25zLm1hbmdyb3ZlKSBzcGVudCArPSBNSVRJR0FUSU9OX1NQRUNTLm1hbmdyb3ZlLmNvc3Q7XG4gICAgaWYgKHMubWl0aWdhdGlvbnMuc2lyZW4pIHNwZW50ICs9IE1JVElHQVRJT05fU1BFQ1Muc2lyZW4uY29zdDtcbiAgfVxuICByZXR1cm4gc3BlbnQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZURpc2FzdGVyKFxuICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gIHNlY3RvcnM6IFNlY3RvckRhdGFbXVxuKTogU2ltdWxhdGlvbk91dGNvbWUge1xuICBsZXQgYmFzZWxpbmVDYXN1YWx0aWVzID0gMDtcbiAgbGV0IG1pdGlnYXRlZENhc3VhbHRpZXMgPSAwO1xuICBsZXQgYmFzZWxpbmVDb3N0ID0gMDtcbiAgbGV0IG1pdGlnYXRlZENvc3QgPSAwO1xuICBsZXQgcHJvdGVjdGVkQ291bnQgPSAwO1xuXG4gIGNvbnN0IHNlY3RvckltcGFjdHM6IFNlY3RvckltcGFjdFtdID0gW107XG5cbiAgZm9yIChjb25zdCBzIG9mIHNlY3RvcnMpIHtcbiAgICBpZiAocy50ZXJyYWluID09PSAnb2NlYW4nKSBjb250aW51ZTtcbiAgICBjb25zdCBoYXNNaXQgPSBpc1NlY3RvclByb3RlY3RlZChzKTtcbiAgICBpZiAoaGFzTWl0KSBwcm90ZWN0ZWRDb3VudCsrO1xuXG4gICAgY29uc3QgcG9wSyA9IHMucG9wdWxhdGlvbiAvIDEwMDA7XG4gICAgY29uc3QgbmVpZ2hib3JNYW5ncm92ZSA9IHMudGVycmFpbiAhPT0gJ2NvYXN0JyAmJiBoYXNBZGphY2VudE1hbmdyb3ZlKHMsIHNlY3RvcnMpO1xuXG4gICAgLy8gQmFzZWxpbmUgY2FzdWFsdGllcyAocGVyIDFrIHBvcHVsYXRpb24sIG5vbmxpbmVhciB3aXRoIGV4dHJlbWUgaGF6YXJkKVxuICAgIGNvbnN0IHF1YWtlQ2FzQmFzZSA9IHBvcEsgKiBNYXRoLnBvdyhzLnNlaXNtaWNSaXNrLCAxLjQ1KSAqIDE0LjU7XG4gICAgY29uc3Qgc3VyZ2VDYXNCYXNlID0gcG9wSyAqIE1hdGgucG93KHMuc3VyZ2VSaXNrLCAxLjQpICogMTMuNTtcbiAgICBjb25zdCBzQmFzZUNhcyA9IHF1YWtlQ2FzQmFzZSArIHN1cmdlQ2FzQmFzZTtcblxuICAgIC8vIEJhc2VsaW5lIGluZnJhc3RydWN0dXJlIHJlY292ZXJ5IGNvc3QgKCRNKVxuICAgIGNvbnN0IGluZnJhVmFsdWUgPSA0ICsgcG9wSyAqIDAuOTUgKyAocy50ZXJyYWluID09PSAnY29hc3QnID8gNCA6IDApO1xuICAgIGNvbnN0IHF1YWtlQ29zdEJhc2UgPSBpbmZyYVZhbHVlICogTWF0aC5wb3cocy5zZWlzbWljUmlzaywgMS4zKSAqIDAuOTU7XG4gICAgY29uc3Qgc3VyZ2VDb3N0QmFzZSA9IGluZnJhVmFsdWUgKiBNYXRoLnBvdyhzLnN1cmdlUmlzaywgMS4yNSkgKiAwLjk7XG4gICAgY29uc3Qgc0Jhc2VDb3N0ID0gcXVha2VDb3N0QmFzZSArIHN1cmdlQ29zdEJhc2U7XG5cbiAgICAvLyBNaXRpZ2F0aW9uIG11bHRpcGxpZXJzXG4gICAgY29uc3QgcXVha2VDYXNNdWx0ID0gKHMubWl0aWdhdGlvbnMucmV0cm9maXQgPyAwLjM1IDogMS4wKSAqIChzLm1pdGlnYXRpb25zLnNpcmVuID8gMC41NSA6IDEuMCk7XG4gICAgY29uc3Qgc3VyZ2VDYXNNdWx0ID1cbiAgICAgIChzLm1pdGlnYXRpb25zLm1hbmdyb3ZlID8gMC40IDogbmVpZ2hib3JNYW5ncm92ZSA/IDAuOCA6IDEuMCkgKlxuICAgICAgKHMubWl0aWdhdGlvbnMuc2lyZW4gPyAwLjU1IDogMS4wKTtcblxuICAgIGNvbnN0IHF1YWtlQ29zdE11bHQgPSBzLm1pdGlnYXRpb25zLnJldHJvZml0ID8gMC4zIDogMS4wO1xuICAgIGNvbnN0IHN1cmdlQ29zdE11bHQgPSBzLm1pdGlnYXRpb25zLm1hbmdyb3ZlID8gMC4yNSA6IG5laWdoYm9yTWFuZ3JvdmUgPyAwLjggOiAxLjA7XG5cbiAgICBjb25zdCBzTWl0Q2FzID0gcXVha2VDYXNCYXNlICogcXVha2VDYXNNdWx0ICsgc3VyZ2VDYXNCYXNlICogc3VyZ2VDYXNNdWx0O1xuICAgIGNvbnN0IHNNaXRDb3N0ID0gcXVha2VDb3N0QmFzZSAqIHF1YWtlQ29zdE11bHQgKyBzdXJnZUNvc3RCYXNlICogc3VyZ2VDb3N0TXVsdDtcblxuICAgIGJhc2VsaW5lQ2FzdWFsdGllcyArPSBzQmFzZUNhcztcbiAgICBtaXRpZ2F0ZWRDYXN1YWx0aWVzICs9IHNNaXRDYXM7XG4gICAgYmFzZWxpbmVDb3N0ICs9IHNCYXNlQ29zdDtcbiAgICBtaXRpZ2F0ZWRDb3N0ICs9IHNNaXRDb3N0O1xuXG4gICAgY29uc3QgcXVha2VEYW1hZ2UgPSBNYXRoLm1pbigxLCBzLnNlaXNtaWNSaXNrICogcXVha2VDb3N0TXVsdCk7XG4gICAgY29uc3Qgc3VyZ2VEYW1hZ2UgPSBNYXRoLm1pbigxLCBzLnN1cmdlUmlzayAqIHN1cmdlQ29zdE11bHQpO1xuXG4gICAgc2VjdG9ySW1wYWN0cy5wdXNoKHtcbiAgICAgIHNlY3RvcklkOiBzLmlkLFxuICAgICAgc2VjdG9yTmFtZTogcy5uYW1lLFxuICAgICAgY29sOiBzLmNvbCxcbiAgICAgIHJvdzogcy5yb3csXG4gICAgICBiYXNlbGluZUNhc3VhbHRpZXM6IE1hdGgucm91bmQoc0Jhc2VDYXMpLFxuICAgICAgbWl0aWdhdGVkQ2FzdWFsdGllczogTWF0aC5yb3VuZChzTWl0Q2FzKSxcbiAgICAgIGJhc2VsaW5lQ29zdDogTWF0aC5yb3VuZChzQmFzZUNvc3QpLFxuICAgICAgbWl0aWdhdGVkQ29zdDogTWF0aC5yb3VuZChzTWl0Q29zdCksXG4gICAgICBxdWFrZURhbWFnZSxcbiAgICAgIHN1cmdlRGFtYWdlLFxuICAgICAgaGFkTWl0aWdhdGlvbjogaGFzTWl0LFxuICAgICAgbWFuZ3JvdmVOZWlnaGJvclByb3RlY3RlZDogbmVpZ2hib3JNYW5ncm92ZSxcbiAgICB9KTtcbiAgfVxuXG4gIGNvbnN0IGJhc2VDYXNSb3VuZCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoYmFzZWxpbmVDYXN1YWx0aWVzKSk7XG4gIGNvbnN0IG1pdENhc1JvdW5kID0gTWF0aC5yb3VuZChtaXRpZ2F0ZWRDYXN1YWx0aWVzKTtcbiAgY29uc3QgY2FzUHJldmVudGVkID0gTWF0aC5tYXgoMCwgYmFzZUNhc1JvdW5kIC0gbWl0Q2FzUm91bmQpO1xuICBjb25zdCBjYXNQY3QgPSBNYXRoLnJvdW5kKChjYXNQcmV2ZW50ZWQgLyBiYXNlQ2FzUm91bmQpICogMTAwKTtcblxuICBjb25zdCBiYXNlQ29zdFJvdW5kID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChiYXNlbGluZUNvc3QpKTtcbiAgY29uc3QgbWl0Q29zdFJvdW5kID0gTWF0aC5yb3VuZChtaXRpZ2F0ZWRDb3N0KTtcbiAgY29uc3QgY29zdFNhdmVkID0gTWF0aC5tYXgoMCwgYmFzZUNvc3RSb3VuZCAtIG1pdENvc3RSb3VuZCk7XG4gIGNvbnN0IGNvc3RQY3QgPSBNYXRoLnJvdW5kKChjb3N0U2F2ZWQgLyBiYXNlQ29zdFJvdW5kKSAqIDEwMCk7XG5cbiAgY29uc3QgYnVkZ2V0U3BlbnQgPSBjb21wdXRlQnVkZ2V0U3BlbnQoc2VjdG9ycyk7XG5cbiAgLy8gQ29tYmluZWQgd2VpZ2h0ZWQgcmVzaWxpZW5jZSBpbmRleCAoY2FzdWFsdGllcyB3ZWlnaHRlZCA2NSUsIHJlY292ZXJ5IGNvc3QgMzUlKVxuICBjb25zdCBjb21iaW5lZFBjdCA9IGNhc1BjdCAqIDAuNjUgKyBjb3N0UGN0ICogMC4zNTtcbiAgbGV0IGdyYWRlOiBSZXNpbGllbmNlR3JhZGUgPSAnRCc7XG4gIGlmIChjb21iaW5lZFBjdCA+PSA1MCkgZ3JhZGUgPSAnUyc7XG4gIGVsc2UgaWYgKGNvbWJpbmVkUGN0ID49IDM4KSBncmFkZSA9ICdBJztcbiAgZWxzZSBpZiAoY29tYmluZWRQY3QgPj0gMjYpIGdyYWRlID0gJ0InO1xuICBlbHNlIGlmIChjb21iaW5lZFBjdCA+PSAxNCkgZ3JhZGUgPSAnQyc7XG5cbiAgY29uc3Qgc2NvcmUgPSBNYXRoLnJvdW5kKE1hdGgubWluKDEwMDAsIGNvbWJpbmVkUGN0ICogMTYgKyAoYnVkZ2V0U3BlbnQgPiAwID8gNDAgOiAwKSkpO1xuXG4gIC8vIEJ1aWxkIGNyaXNwIHRhY3RpY2FsIGhpZ2hsaWdodHMgJiB2dWxuZXJhYmlsaXRpZXNcbiAgY29uc3Qgc29ydGVkU2F2ZWQgPSBbLi4uc2VjdG9ySW1wYWN0c11cbiAgICAuZmlsdGVyKChpKSA9PiBpLmJhc2VsaW5lQ2FzdWFsdGllcyAtIGkubWl0aWdhdGVkQ2FzdWFsdGllcyA+PSAxNSB8fCBpLmJhc2VsaW5lQ29zdCAtIGkubWl0aWdhdGVkQ29zdCA+PSA4KVxuICAgIC5zb3J0KFxuICAgICAgKGEsIGIpID0+XG4gICAgICAgIGIuYmFzZWxpbmVDYXN1YWx0aWVzIC0gYi5taXRpZ2F0ZWRDYXN1YWx0aWVzIC0gKGEuYmFzZWxpbmVDYXN1YWx0aWVzIC0gYS5taXRpZ2F0ZWRDYXN1YWx0aWVzKVxuICAgICk7XG5cbiAgY29uc3Qgc29ydGVkRXhwb3NlZCA9IFsuLi5zZWN0b3JJbXBhY3RzXVxuICAgIC5maWx0ZXIoKGkpID0+ICFpLmhhZE1pdGlnYXRpb24gJiYgKGkubWl0aWdhdGVkQ2FzdWFsdGllcyA+PSAyNSB8fCBpLm1pdGlnYXRlZENvc3QgPj0gMTIpKVxuICAgIC5zb3J0KChhLCBiKSA9PiBiLm1pdGlnYXRlZENhc3VhbHRpZXMgLSBhLm1pdGlnYXRlZENhc3VhbHRpZXMpO1xuXG4gIGNvbnN0IGhpZ2hsaWdodHM6IHN0cmluZ1tdID0gW107XG4gIGZvciAoY29uc3QgaXRlbSBvZiBzb3J0ZWRTYXZlZC5zbGljZSgwLCAzKSkge1xuICAgIGNvbnN0IHNhdmVkTGl2ZXMgPSBpdGVtLmJhc2VsaW5lQ2FzdWFsdGllcyAtIGl0ZW0ubWl0aWdhdGVkQ2FzdWFsdGllcztcbiAgICBjb25zdCBzYXZlZE1vbmV5ID0gaXRlbS5iYXNlbGluZUNvc3QgLSBpdGVtLm1pdGlnYXRlZENvc3Q7XG4gICAgaGlnaGxpZ2h0cy5wdXNoKFxuICAgICAgYCR7aXRlbS5zZWN0b3JOYW1lfSAoJHtpdGVtLnNlY3RvcklkfSk6IHByZXZlbnRlZCB+JHtzYXZlZExpdmVzLnRvTG9jYWxlU3RyaW5nKCl9IGNhc3VhbHRpZXMgJiAkJHtzYXZlZE1vbmV5fU0gZGFtYWdlLmBcbiAgICApO1xuICB9XG4gIGlmIChoaWdobGlnaHRzLmxlbmd0aCA9PT0gMCkge1xuICAgIGhpZ2hsaWdodHMucHVzaCgnTm8gbWFqb3IgbWl0aWdhdGlvbnMgd2VyZSBmdW5kZWQgYmVmb3JlIGxhbmRmYWxsLiBBbGxvY2F0ZSBidWRnZXQgdG8gaGlnaC1yaXNrIGh1YnMhJyk7XG4gIH1cblxuICBjb25zdCB2dWxuZXJhYmlsaXRpZXM6IHN0cmluZ1tdID0gW107XG4gIGZvciAoY29uc3QgaXRlbSBvZiBzb3J0ZWRFeHBvc2VkLnNsaWNlKDAsIDIpKSB7XG4gICAgdnVsbmVyYWJpbGl0aWVzLnB1c2goXG4gICAgICBgJHtpdGVtLnNlY3Rvck5hbWV9ICgke2l0ZW0uc2VjdG9ySWR9KSByZW1haW5lZCBleHBvc2VkOiB+JHtpdGVtLm1pdGlnYXRlZENhc3VhbHRpZXMudG9Mb2NhbGVTdHJpbmcoKX0gY2FzdWFsdGllcywgJCR7aXRlbS5taXRpZ2F0ZWRDb3N0fU0gbG9zcy5gXG4gICAgKTtcbiAgfVxuICBpZiAodnVsbmVyYWJpbGl0aWVzLmxlbmd0aCA9PT0gMCAmJiBwcm90ZWN0ZWRDb3VudCA+IDApIHtcbiAgICB2dWxuZXJhYmlsaXRpZXMucHVzaCgnQWxsIHByaW1hcnkgaGlnaC1kZW5zaXR5IHJpc2sgY29ycmlkb3JzIHJlY2VpdmVkIGFjdGl2ZSBtaXRpZ2F0aW9uIGNvdmVyYWdlLicpO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBzY2VuYXJpb0lkOiBzY2VuYXJpby5pZCxcbiAgICBzY2VuYXJpb1RpdGxlOiBzY2VuYXJpby50aXRsZSxcbiAgICBncmFkZSxcbiAgICBzY29yZSxcbiAgICBiYXNlbGluZUNhc3VhbHRpZXM6IGJhc2VDYXNSb3VuZCxcbiAgICBtaXRpZ2F0ZWRDYXN1YWx0aWVzOiBtaXRDYXNSb3VuZCxcbiAgICBjYXN1YWx0aWVzUHJldmVudGVkOiBjYXNQcmV2ZW50ZWQsXG4gICAgY2FzdWFsdHlSZWR1Y3Rpb25QY3Q6IGNhc1BjdCxcbiAgICBiYXNlbGluZUNvc3Q6IGJhc2VDb3N0Um91bmQsXG4gICAgbWl0aWdhdGVkQ29zdDogbWl0Q29zdFJvdW5kLFxuICAgIGNvc3RTYXZlZCxcbiAgICBjb3N0UmVkdWN0aW9uUGN0OiBjb3N0UGN0LFxuICAgIGJ1ZGdldFRvdGFsOiBzY2VuYXJpby5idWRnZXQsXG4gICAgYnVkZ2V0U3BlbnQsXG4gICAgcHJvdGVjdGVkQ291bnQsXG4gICAgaGlnaGxpZ2h0cyxcbiAgICB2dWxuZXJhYmlsaXRpZXMsXG4gICAgc2VjdG9ySW1wYWN0cyxcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3RvZ2dsZSdcbiAgfCAnc2VsZWN0J1xuICB8ICdmdW5kJ1xuICB8ICdyZWZ1bmQnXG4gIHwgJ3dhcm5pbmcnXG4gIHwgJ3F1YWtlJ1xuICB8ICdzdXJnZSdcbiAgfCAncmVzdWx0cyc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmYXVsdGxpbmVfc3VyZ2VfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby90YWN0aWNhbF9hbWJpZW50Lm1wMycsXG4gICAgICB0b2dnbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3RvZ2dsZS53YXYnLFxuICAgICAgc2VsZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWxlY3Qud2F2JyxcbiAgICAgIGZ1bmQ6ICdhc3NldHMvYXVkaW8vc2Z4X2Z1bmQud2F2JyxcbiAgICAgIHJlZnVuZDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVmdW5kLndhdicsXG4gICAgICB3YXJuaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuaW5nLndhdicsXG4gICAgICBxdWFrZTogJ2Fzc2V0cy9hdWRpby9zZnhfcXVha2Uud2F2JyxcbiAgICAgIHN1cmdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdXJnZS53YXYnLFxuICAgICAgcmVzdWx0czogJ2Fzc2V0cy9hdWRpby9zZnhfcmVzdWx0cy53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC43MixcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDQsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW5leHQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHtcbiAgY2FuRnVuZE1pdGlnYXRpb24sXG4gIGhhc0FkamFjZW50TWFuZ3JvdmUsXG4gIGlzSGlnaFJpc2tTZWN0b3IsXG4gIGlzU2VjdG9yV2VsbE1pdGlnYXRlZCxcbiAgTUlUSUdBVElPTl9TUEVDUyxcbn0gZnJvbSAnLi4vc2ltdWxhdGlvbi9yaXNrTW9kZWwnO1xuaW1wb3J0IHR5cGUge1xuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTGF5ZXJTdGF0ZSxcbiAgTWl0aWdhdGlvblR5cGUsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTZWN0b3JEYXRhLFxuICBTaW11bGF0aW9uT3V0Y29tZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBNYXBTY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9NYXBTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGJ1czogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIHJlYWRvbmx5IHNjZW5lOiBNYXBTY2VuZTtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzY2VuYXJpb0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGhhemFyZFN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGF6YXJkLXN1YicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ1ZGdldFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnVkZ2V0LXZhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ1ZGdldEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnVkZ2V0LWZpbGwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBhbGVydHNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFsZXJ0cy12YWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcnVuQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydW4tc2ltJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2xlYXJCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyLWJ1ZGdldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgY2hrRmF1bHRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xheWVyLWZhdWx0cycpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2hrU3VyZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGF5ZXItc3VyZ2UnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNoa1BvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYXllci1wb3B1bGF0aW9uJykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGluc3BlY3RvckVtcHR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Rvci1lbXB0eScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGluc3BlY3RvckNvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcGVjdG9yLWNvbnRlbnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzZWNUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWMtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzZWNUZXJyYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYy10ZXJyYWluJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2VjUG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYy1wb3AnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzZWNTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VjLXN0YXR1cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNlY1F1YWtlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYy1xdWFrZS1iYXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzZWNRdWFrZVBjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWMtcXVha2UtcGN0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2VjU3VyZ2VCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VjLXN1cmdlLWJhcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNlY1N1cmdlUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYy1zdXJnZS1wY3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtaXRMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pdGlnYXRpb24tbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc2ltQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbS1iYW5uZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzaW1CYW5uZXJUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbS1iYW5uZXItdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvYXN0JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSByZXN1bHRzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0cy1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc0dyYWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1ncmFkZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc1N1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1zdWJ0aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc0Nhc0Jhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWNhcy1iYXNlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzQ2FzTWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1jYXMtbWl0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzQ2FzU2F2ZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWNhcy1zYXZlZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc0Nvc3RCYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1jb3N0LWJhc2UnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXNDb3N0TWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1jb3N0LW1pdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc0Nvc3RTYXZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtY29zdC1zYXZlZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc0J1ZGdldFVzZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJ1ZGdldC11c2VkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzSGlnaGxpZ2h0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtaGlnaGxpZ2h0cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc1Z1bG5zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy12dWxucycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtc2NlbmFyaW8nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihidXM6IEV2ZW50RW1pdHRlciwgc2NlbmU6IE1hcFNjZW5lLCBhdWRpbzogQXVkaW9Db250cm9sbGVyKSB7XG4gICAgdGhpcy5idXMgPSBidXM7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuYmluZEJ1cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc2NlbmVSZWFkeSkgcmV0dXJuO1xuICAgICAgdGhpcy5zY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2hrRmF1bHRzLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMuc2NlbmUudG9nZ2xlTGF5ZXIoJ2ZhdWx0cycpKTtcbiAgICB0aGlzLmNoa1N1cmdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMuc2NlbmUudG9nZ2xlTGF5ZXIoJ3N1cmdlJykpO1xuICAgIHRoaXMuY2hrUG9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMuc2NlbmUudG9nZ2xlTGF5ZXIoJ3BvcHVsYXRpb24nKSk7XG5cbiAgICB0aGlzLnJ1bkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUucnVuU2ltdWxhdGlvbigpKTtcbiAgICB0aGlzLmNsZWFyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5jbGVhckFsbG9jYXRpb25zKCkpO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJldHJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5yZXN1bHRzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnJldHJ5Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlc3VsdHNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIGNvbnN0IG5leHRJbmRleCA9IChzbmFwLnNjZW5hcmlvSW5kZXggKyAxKSAlIFNDRU5BUklPUy5sZW5ndGg7XG4gICAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbyhuZXh0SW5kZXgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuc2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24obXV0ZWQpO1xuICAgICAgfSBlbHNlIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJzEnKSB0aGlzLnNjZW5lLnRvZ2dsZUxheWVyKCdmYXVsdHMnKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcyJykgdGhpcy5zY2VuZS50b2dnbGVMYXllcignc3VyZ2UnKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgdGhpcy5zY2VuZS50b2dnbGVMYXllcigncG9wdWxhdGlvbicpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHRoaXMuc2NlbmUuZGVzZWxlY3RTZWN0b3IoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEJ1cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5vbignc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lUmVhZHkgPSB0cnVlO1xuICAgICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKFxuICAgICAgJ3N0YXRlOmNoYW5nZWQnLFxuICAgICAgKHBheWxvYWQ6IHtcbiAgICAgICAgc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90O1xuICAgICAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWc7XG4gICAgICAgIHNlbGVjdGVkU2VjdG9yOiBTZWN0b3JEYXRhIHwgbnVsbDtcbiAgICAgICAgc2VjdG9yczogU2VjdG9yRGF0YVtdO1xuICAgICAgfSkgPT4ge1xuICAgICAgICB0aGlzLnJlbmRlclN0YXRlKHBheWxvYWQuc25hcHNob3QsIHBheWxvYWQuc2NlbmFyaW8sIHBheWxvYWQuc2VsZWN0ZWRTZWN0b3IsIHBheWxvYWQuc2VjdG9ycyk7XG4gICAgICB9XG4gICAgKTtcblxuICAgIHRoaXMuYnVzLm9uKCdzaW06cGhhc2UnLCAocGF5bG9hZDogeyBwaGFzZTogJ3F1YWtlJyB8ICdzdXJnZSc7IGxhYmVsOiBzdHJpbmcgfSkgPT4ge1xuICAgICAgdGhpcy5zaW1CYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ3BoYXNlLXF1YWtlJywgJ3BoYXNlLXN1cmdlJyk7XG4gICAgICB0aGlzLnNpbUJhbm5lci5jbGFzc0xpc3QuYWRkKHBheWxvYWQucGhhc2UgPT09ICdxdWFrZScgPyAncGhhc2UtcXVha2UnIDogJ3BoYXNlLXN1cmdlJyk7XG4gICAgICB0aGlzLnNpbUJhbm5lclRleHQudGV4dENvbnRlbnQgPSBwYXlsb2FkLmxhYmVsO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3NpbTpjb21wbGV0ZScsIChvdXRjb21lOiBTaW11bGF0aW9uT3V0Y29tZSkgPT4ge1xuICAgICAgdGhpcy5zaW1CYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlclJlc3VsdHMob3V0Y29tZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5vbignaHVkOnRvYXN0JywgKG1zZzogc3RyaW5nKSA9PiB7XG4gICAgICB0aGlzLnNob3dUb2FzdChtc2cpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICB0aGlzLm11dGVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbXV0ZWQnLCBtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZW91dCA9IG51bGw7XG4gICAgfSwgMjQwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0YXRlKFxuICAgIHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90LFxuICAgIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyxcbiAgICBzZWxlY3RlZDogU2VjdG9yRGF0YSB8IG51bGwsXG4gICAgc2VjdG9yczogU2VjdG9yRGF0YVtdXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlc3VsdHNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgaWYgKHNuYXAuc2NyZWVuICE9PSAnc2ltdWxhdGluZycpIHtcbiAgICAgIHRoaXMuc2ltQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMuc2NlbmFyaW9CYWRnZS50ZXh0Q29udGVudCA9IGAke3NjZW5hcmlvLnRpdGxlLnRvVXBwZXJDYXNlKCl9ICgke3NjZW5hcmlvLmluZGV4ICsgMX0vJHtTQ0VOQVJJT1MubGVuZ3RofSlgO1xuICAgIHRoaXMuaGF6YXJkU3ViLnRleHRDb250ZW50ID0gc2NlbmFyaW8uaGF6YXJkU3VtbWFyeTtcblxuICAgIHRoaXMuYnVkZ2V0VmFsLnRleHRDb250ZW50ID0gYCQke3NuYXAuYnVkZ2V0UmVtYWluaW5nfU0gLyAkJHtzbmFwLmJ1ZGdldFRvdGFsfU1gO1xuICAgIGNvbnN0IGJ1ZGdldFBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHNuYXAuYnVkZ2V0UmVtYWluaW5nIC8gc25hcC5idWRnZXRUb3RhbCkgKiAxMDApKTtcbiAgICB0aGlzLmJ1ZGdldEJhci5zdHlsZS53aWR0aCA9IGAke2J1ZGdldFBjdH0lYDtcbiAgICB0aGlzLmJ1ZGdldEJhci5jbGFzc0xpc3QudG9nZ2xlKCdpcy1sb3cnLCBzbmFwLmJ1ZGdldFJlbWFpbmluZyA8PSAxNSk7XG5cbiAgICB0aGlzLmFsZXJ0c1ZhbC50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLmhpZ2hSaXNrVW5taXRpZ2F0ZWQgPiAwXG4gICAgICAgID8gYCR7c25hcC5oaWdoUmlza1VubWl0aWdhdGVkfSBFWFBPU0VEYFxuICAgICAgICA6IGAke3NuYXAucHJvdGVjdGVkU2VjdG9yc30gUFJPVEVDVEVEYDtcbiAgICB0aGlzLmFsZXJ0c1ZhbC5jbGFzc0xpc3QudG9nZ2xlKCdzdGF0dXMtZGFuZ2VyJywgc25hcC5oaWdoUmlza1VubWl0aWdhdGVkID4gMCk7XG4gICAgdGhpcy5hbGVydHNWYWwuY2xhc3NMaXN0LnRvZ2dsZSgnc3RhdHVzLXNhZmUnLCBzbmFwLmhpZ2hSaXNrVW5taXRpZ2F0ZWQgPT09IDApO1xuXG4gICAgdGhpcy5ydW5CdG4uZGlzYWJsZWQgPSBzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuY2xlYXJCdG4uZGlzYWJsZWQgPSBzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNuYXAuYnVkZ2V0UmVtYWluaW5nID09PSBzbmFwLmJ1ZGdldFRvdGFsO1xuXG4gICAgdGhpcy5jaGtGYXVsdHMuY2hlY2tlZCA9IHNuYXAubGF5ZXJzLmZhdWx0cztcbiAgICB0aGlzLmNoa1N1cmdlLmNoZWNrZWQgPSBzbmFwLmxheWVycy5zdXJnZTtcbiAgICB0aGlzLmNoa1BvcC5jaGVja2VkID0gc25hcC5sYXllcnMucG9wdWxhdGlvbjtcblxuICAgIHRoaXMucmVuZGVySW5zcGVjdG9yKHNlbGVjdGVkLCBzZWN0b3JzLCBzbmFwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5zcGVjdG9yKFxuICAgIHNlY3RvcjogU2VjdG9yRGF0YSB8IG51bGwsXG4gICAgc2VjdG9yczogU2VjdG9yRGF0YVtdLFxuICAgIHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90XG4gICk6IHZvaWQge1xuICAgIGlmICghc2VjdG9yIHx8IHNlY3Rvci50ZXJyYWluID09PSAnb2NlYW4nKSB7XG4gICAgICB0aGlzLmluc3BlY3RvckVtcHR5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5pbnNwZWN0b3JDb250ZW50LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaW5zcGVjdG9yRW1wdHkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5pbnNwZWN0b3JDb250ZW50LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5zZWNUaXRsZS50ZXh0Q29udGVudCA9IGAke3NlY3Rvci5uYW1lfSAoJHtzZWN0b3IuaWR9KWA7XG4gICAgdGhpcy5zZWNUZXJyYWluLnRleHRDb250ZW50ID0gc2VjdG9yLnRlcnJhaW4udG9VcHBlckNhc2UoKTtcbiAgICB0aGlzLnNlY1BvcC50ZXh0Q29udGVudCA9XG4gICAgICBzZWN0b3IucG9wdWxhdGlvbiA+IDAgPyBgJHtzZWN0b3IucG9wdWxhdGlvbi50b0xvY2FsZVN0cmluZygpfSBwb3BgIDogJ1VuaW5oYWJpdGVkJztcblxuICAgIGNvbnN0IGhpZ2hSaXNrID0gaXNIaWdoUmlza1NlY3RvcihzZWN0b3IpO1xuICAgIGNvbnN0IGNvdmVyZWQgPSBpc1NlY3RvcldlbGxNaXRpZ2F0ZWQoc2VjdG9yLCBzZWN0b3JzKTtcbiAgICBjb25zdCBuZWlnaGJvck1hbmdyb3ZlID0gc2VjdG9yLnRlcnJhaW4gIT09ICdjb2FzdCcgJiYgaGFzQWRqYWNlbnRNYW5ncm92ZShzZWN0b3IsIHNlY3RvcnMpO1xuXG4gICAgaWYgKGhpZ2hSaXNrICYmICFjb3ZlcmVkKSB7XG4gICAgICB0aGlzLnNlY1N0YXR1cy50ZXh0Q29udGVudCA9ICdISUdIIFJJU0sgXHUyMDE0IFVOTUlUSUdBVEVEJztcbiAgICAgIHRoaXMuc2VjU3RhdHVzLmNsYXNzTmFtZSA9ICdzZWMtc3RhdHVzIGJhZGdlLWRhbmdlcic7XG4gICAgfSBlbHNlIGlmIChzZWN0b3IubWl0aWdhdGlvbnMucmV0cm9maXQgfHwgc2VjdG9yLm1pdGlnYXRpb25zLm1hbmdyb3ZlIHx8IHNlY3Rvci5taXRpZ2F0aW9ucy5zaXJlbikge1xuICAgICAgdGhpcy5zZWNTdGF0dXMudGV4dENvbnRlbnQgPSAnTUlUSUdBVElPTiBBQ1RJVkUnO1xuICAgICAgdGhpcy5zZWNTdGF0dXMuY2xhc3NOYW1lID0gJ3NlYy1zdGF0dXMgYmFkZ2Utc2FmZSc7XG4gICAgfSBlbHNlIGlmIChuZWlnaGJvck1hbmdyb3ZlKSB7XG4gICAgICB0aGlzLnNlY1N0YXR1cy50ZXh0Q29udGVudCA9ICdJTkxBTkQgTUFOR1JPVkUgQlVGRkVSJztcbiAgICAgIHRoaXMuc2VjU3RhdHVzLmNsYXNzTmFtZSA9ICdzZWMtc3RhdHVzIGJhZGdlLWluZm8nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNlY1N0YXR1cy50ZXh0Q29udGVudCA9ICdNT0RFUkFURSAvIExPVyBSSVNLJztcbiAgICAgIHRoaXMuc2VjU3RhdHVzLmNsYXNzTmFtZSA9ICdzZWMtc3RhdHVzIGJhZGdlLW5ldXRyYWwnO1xuICAgIH1cblxuICAgIGNvbnN0IHFQY3QgPSBNYXRoLnJvdW5kKHNlY3Rvci5zZWlzbWljUmlzayAqIDEwMCk7XG4gICAgY29uc3Qgc1BjdCA9IE1hdGgucm91bmQoc2VjdG9yLnN1cmdlUmlzayAqIDEwMCk7XG4gICAgdGhpcy5zZWNRdWFrZUJhci5zdHlsZS53aWR0aCA9IGAke3FQY3R9JWA7XG4gICAgdGhpcy5zZWNRdWFrZVBjdC50ZXh0Q29udGVudCA9IGAke3FQY3R9JWA7XG4gICAgdGhpcy5zZWNTdXJnZUJhci5zdHlsZS53aWR0aCA9IGAke3NQY3R9JWA7XG4gICAgdGhpcy5zZWNTdXJnZVBjdC50ZXh0Q29udGVudCA9IGAke3NQY3R9JWA7XG5cbiAgICAvLyBCdWlsZCBtaXRpZ2F0aW9uIGNhcmRzXG4gICAgdGhpcy5taXRMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHR5cGVzOiBNaXRpZ2F0aW9uVHlwZVtdID0gWydyZXRyb2ZpdCcsICdtYW5ncm92ZScsICdzaXJlbiddO1xuICAgIGZvciAoY29uc3QgdHlwZSBvZiB0eXBlcykge1xuICAgICAgY29uc3Qgc3BlYyA9IE1JVElHQVRJT05fU1BFQ1NbdHlwZV07XG4gICAgICBjb25zdCBjaGVjayA9IGNhbkZ1bmRNaXRpZ2F0aW9uKHNlY3RvciwgdHlwZSk7XG4gICAgICBjb25zdCBpc0Z1bmRlZCA9IHNlY3Rvci5taXRpZ2F0aW9uc1t0eXBlXTtcbiAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHNuYXAuYnVkZ2V0UmVtYWluaW5nID49IHNwZWMuY29zdDtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdtaXQtY2FyZCc7XG4gICAgICBpZiAoaXNGdW5kZWQpIGJ0bi5jbGFzc0xpc3QuYWRkKCdpcy1mdW5kZWQnKTtcbiAgICAgIGlmICghY2hlY2suYWxsb3dlZCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2lzLWluZWxpZ2libGUnKTtcbiAgICAgIGVsc2UgaWYgKCFpc0Z1bmRlZCAmJiAhY2FuQWZmb3JkKSBidG4uY2xhc3NMaXN0LmFkZCgnaXMtdW5hZmZvcmRhYmxlJyk7XG5cbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHNuYXAuc2NyZWVuICE9PSAncGxheWluZycgfHwgIWNoZWNrLmFsbG93ZWQ7XG5cbiAgICAgIGNvbnN0IGFjdGlvbkxhYmVsID0gaXNGdW5kZWRcbiAgICAgICAgPyBgUkVGVU5EICskJHtzcGVjLmNvc3R9TWBcbiAgICAgICAgOiAhY2hlY2suYWxsb3dlZFxuICAgICAgICAgID8gY2hlY2sucmVhc29uID8/ICdOL0EnXG4gICAgICAgICAgOiBgRlVORCAkJHtzcGVjLmNvc3R9TWA7XG5cbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaXQtaGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWl0LW5hbWVcIj4ke3NwZWMubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtaXQtYWN0aW9uXCI+JHthY3Rpb25MYWJlbH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWl0LWRlc2NcIj4ke3NwZWMuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnRvZ2dsZU1pdGlnYXRpb24odHlwZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubWl0TGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUmVzdWx0cyhvdXRjb21lOiBTaW11bGF0aW9uT3V0Y29tZSk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0c01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5yZXNHcmFkZS50ZXh0Q29udGVudCA9IG91dGNvbWUuZ3JhZGU7XG4gICAgdGhpcy5yZXNHcmFkZS5jbGFzc05hbWUgPSBgZ3JhZGUtYmFkZ2UgZ3JhZGUtJHtvdXRjb21lLmdyYWRlLnRvTG93ZXJDYXNlKCl9YDtcbiAgICB0aGlzLnJlc1N1YnRpdGxlLnRleHRDb250ZW50ID0gYCR7b3V0Y29tZS5zY2VuYXJpb1RpdGxlfSBcdTIwMTQgUmVzaWxpZW5jZSBTY29yZSAke291dGNvbWUuc2NvcmV9LzEwMDBgO1xuXG4gICAgdGhpcy5yZXNDYXNCYXNlLnRleHRDb250ZW50ID0gb3V0Y29tZS5iYXNlbGluZUNhc3VhbHRpZXMudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnJlc0Nhc01pdC50ZXh0Q29udGVudCA9IG91dGNvbWUubWl0aWdhdGVkQ2FzdWFsdGllcy50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMucmVzQ2FzU2F2ZWQudGV4dENvbnRlbnQgPSBgLSR7b3V0Y29tZS5jYXN1YWx0eVJlZHVjdGlvblBjdH0lICgke291dGNvbWUuY2FzdWFsdGllc1ByZXZlbnRlZC50b0xvY2FsZVN0cmluZygpfSBzYXZlZClgO1xuXG4gICAgdGhpcy5yZXNDb3N0QmFzZS50ZXh0Q29udGVudCA9IGAkJHtvdXRjb21lLmJhc2VsaW5lQ29zdH1NYDtcbiAgICB0aGlzLnJlc0Nvc3RNaXQudGV4dENvbnRlbnQgPSBgJCR7b3V0Y29tZS5taXRpZ2F0ZWRDb3N0fU1gO1xuICAgIHRoaXMucmVzQ29zdFNhdmVkLnRleHRDb250ZW50ID0gYC0ke291dGNvbWUuY29zdFJlZHVjdGlvblBjdH0lICgkJHtvdXRjb21lLmNvc3RTYXZlZH1NIHNhdmVkKWA7XG5cbiAgICB0aGlzLnJlc0J1ZGdldFVzZWQudGV4dENvbnRlbnQgPSBgQnVkZ2V0IERlcGxveWVkOiAkJHtvdXRjb21lLmJ1ZGdldFNwZW50fU0gLyAkJHtvdXRjb21lLmJ1ZGdldFRvdGFsfU0gYWNyb3NzICR7b3V0Y29tZS5wcm90ZWN0ZWRDb3VudH0gc2VjdG9yc2A7XG5cbiAgICB0aGlzLnJlc0hpZ2hsaWdodHMuaW5uZXJIVE1MID0gb3V0Y29tZS5oaWdobGlnaHRzLm1hcCgoaCkgPT4gYDxsaT4ke2h9PC9saT5gKS5qb2luKCcnKTtcbiAgICB0aGlzLnJlc1Z1bG5zLmlubmVySFRNTCA9IG91dGNvbWUudnVsbmVyYWJpbGl0aWVzLm1hcCgodikgPT4gYDxsaT4ke3Z9PC9saT5gKS5qb2luKCcnKTtcblxuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICBjb25zdCBpc0xhc3QgPSBzbmFwLnNjZW5hcmlvSW5kZXggPj0gU0NFTkFSSU9TLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5idG5OZXh0LnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ1BMQVkgQUdBSU4nIDogJ05FWFQgU0NFTkFSSU8nO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMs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QSxNQUNQLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRSxFQUFFLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFBQSxVQUN0QixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssTUFBTSxLQUFLLElBQUk7QUFBQSxVQUN0QixFQUFFLEtBQUssTUFBTSxLQUFLLElBQUk7QUFBQSxRQUN4QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFdBQVcsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsTUFDaEMsWUFBWTtBQUFBLFFBQ1YsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDckIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDckIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDckIsRUFBRSxLQUFLLEdBQUssS0FBSyxFQUFJO0FBQUEsUUFDckIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsTUFDdkI7QUFBQSxNQUNBLFNBQVM7QUFBQSxNQUNULFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRTtBQUFBLFlBQ0UsRUFBRSxLQUFLLEtBQUssS0FBSyxLQUFLO0FBQUEsWUFDdEIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsWUFDckIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsWUFDckIsRUFBRSxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsWUFDckIsRUFBRSxLQUFLLE1BQU0sS0FBSyxJQUFJO0FBQUEsWUFDdEIsRUFBRSxLQUFLLE1BQU0sS0FBSyxJQUFJO0FBQUEsVUFDeEI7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QSxNQUNSLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRSxFQUFFLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFBQSxVQUN0QixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxVQUNyQixFQUFFLEtBQUssTUFBTSxLQUFLLElBQUk7QUFBQSxRQUN4QjtBQUFBLFFBQ0E7QUFBQSxVQUNFLEVBQUUsS0FBSyxLQUFLLEtBQUssSUFBSTtBQUFBLFVBQ3JCLEVBQUUsS0FBSyxLQUFLLEtBQUssSUFBSTtBQUFBLFVBQ3JCLEVBQUUsS0FBSyxNQUFNLEtBQUssSUFBSTtBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsV0FBVyxFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxNQUNoQyxZQUFZO0FBQUEsUUFDVixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxRQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxRQUNyQixFQUFFLEtBQUssR0FBSyxLQUFLLElBQUk7QUFBQSxRQUNyQixFQUFFLEtBQUssR0FBSyxLQUFLLElBQUk7QUFBQSxRQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsU0FBUztBQUFBLE1BQ1QsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFO0FBQUEsWUFDRSxFQUFFLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFBQSxZQUN0QixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxZQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxZQUNyQixFQUFFLEtBQUssS0FBSyxLQUFLLElBQUk7QUFBQSxZQUNyQixFQUFFLEtBQUssTUFBTSxLQUFLLElBQUk7QUFBQSxVQUN4QjtBQUFBLFVBQ0E7QUFBQSxZQUNFLEVBQUUsS0FBSyxLQUFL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UTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxNQUFNLElBQUksc0JBQWE7QUFDN0IsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFNBQUssTUFBTSxRQUFRO0FBRW5CLFVBQU0sV0FBVyxJQUFJLFNBQVM7QUFDOUIsUUFBSSxjQUFjLEtBQUssVUFBVSxLQUFLO0FBRXRDLFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxNQUNWO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsUUFDZCxpQkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQjtBQUVBLFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR25DLFNBQUssTUFBTSxNQUFNLFlBQVksRUFBRSxLQUFLLE1BQU0sQ0FBQztBQUczQyxTQUFLLE9BQU8saUJBQWlCLG9CQUFvQixDQUFDLFVBQVU7QUFDMUQsWUFBTSxlQUFlO0FBQUEsSUFDdkIsQ0FBQztBQUVELFVBQU0sU0FBcUI7QUFBQSxNQUN6QixJQUFJLFFBQVE7QUFDVixlQUFPLFNBQVMsaUJBQWlCO0FBQUEsTUFDbkM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsaUJBQVMsaUJBQWlCLE9BQU87QUFBQSxNQUNuQztBQUFBLE1BQ0EsUUFBUTtBQUNOLGlCQUFTLFVBQVUsSUFBSTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsaUJBQVMsVUFBVSxLQUFLO0FBQUEsTUFDMUI7QUFBQSxNQUNBLFlBQVk7QUFDVixpQkFBUyxVQUFVO0FBQUEsTUFDckI7QUFBQSxNQUNBLGFBQWEsS0FBYSxLQUFhO0FBQ3JDLGlCQUFTLGFBQWEsS0FBSyxHQUFHO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFlBQVksT0FBeUI7QUFDbkMsaUJBQVMsWUFBWSxLQUFLO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGlCQUFpQixNQUFzQjtBQUNyQyxpQkFBUyxpQkFBaUIsSUFBSTtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxnQkFBZ0I7QUFDZCxpQkFBUyxjQUFjO0FBQUEsTUFDekI7QUFBQSxNQUNBLGFBQWEsT0FBZTtBQUMxQixpQkFBUyxhQUFhLEtBQUs7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

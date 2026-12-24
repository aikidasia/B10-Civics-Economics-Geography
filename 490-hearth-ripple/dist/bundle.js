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

  // ../tmp/pf-build-phaser-shim-xuSwwQ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-xuSwwQ/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/scenarios.ts
  var MECHANISM_META = {
    hierarchical: {
      label: "Hierarchical Diffusion",
      colorHex: "#3b5bdb",
      colorNum: 3890139,
      shortDesc: "Jumps to major urban hubs first, then trickles to nearby towns."
    },
    contagious: {
      label: "Contagious Diffusion",
      colorHex: "#d9480f",
      colorNum: 14239759,
      shortDesc: "Spreads rapidly neighbor-to-neighbor across contiguous borders."
    },
    relocation: {
      label: "Relocation Diffusion",
      colorHex: "#0ca678",
      colorNum: 829048,
      shortDesc: "Carried by migrants across long distances to distant enclaves."
    },
    stimulus: {
      label: "Stimulus Diffusion",
      colorHex: "#7950f2",
      colorNum: 7950578,
      shortDesc: "Underlying idea spreads, then mutates into a local hybrid form."
    }
  };
  var BARRIER_META = {
    mountain: {
      label: "Mountain Range",
      icon: "\u26F0",
      colorNum: 7032629,
      colorHex: "#6b4f35"
    },
    language: {
      label: "Language Boundary",
      icon: "\u{1F5E3}",
      colorNum: 13183530,
      colorHex: "#c92a2a"
    },
    policy: {
      label: "Policy Border",
      icon: "\u2696",
      colorNum: 8793756,
      colorHex: "#862e9c"
    }
  };
  var HYBRID_COLOR_NUM = 14037868;
  var SCENARIOS = [
    {
      id: "coffeehouses",
      title: "Coffeehouse Culture",
      era: "1500\u20131700",
      startYear: 1500,
      endYear: 1700,
      hearthName: "Mocha, Arabian Peninsula",
      traitCategory: "Cuisine & Social Institution",
      brief: "Brewed coffeehouses leap from Red Sea ports straight to imperial capitals\u2014Cairo, Istanbul, Venice, and London\u2014before trickling out to regional market towns.",
      mechanism: "hierarchical",
      barrier: "policy",
      unlockCost: 0,
      duration: 12,
      focus: { u: 0.56, v: 0.39, zoom: 1.45 },
      nodes: [
        {
          id: "mocha",
          name: "Mocha (Hearth)",
          u: 0.632,
          v: 0.515,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Red Sea port hearth where roasted coffeehouse gatherings first flourished."
        },
        {
          id: "cairo",
          name: "Cairo",
          u: 0.592,
          v: 0.435,
          tier: "hub",
          arriveAt: 1.8,
          fromId: "mocha",
          note: "Major scholarly metropolis; adopted coffeehouses early along Red Sea trade."
        },
        {
          id: "istanbul",
          name: "Istanbul",
          u: 0.588,
          v: 0.368,
          tier: "hub",
          arriveAt: 3.4,
          fromId: "cairo",
          note: "Imperial capital where grand coffeehouses became hubs of debate and poetry."
        },
        {
          id: "venice",
          name: "Venice",
          u: 0.538,
          v: 0.338,
          tier: "hub",
          arriveAt: 5.2,
          fromId: "istanbul",
          note: "Maritime trade republic; first European metropolis to embrace coffeehouses."
        },
        {
          id: "london",
          name: "London",
          u: 0.49,
          v: 0.285,
          tier: "hub",
          arriveAt: 6.8,
          fromId: "venice",
          labelPos: "right",
          note: "Global financial hub; penny universities sprang up despite royal suspicion."
        },
        {
          id: "paris",
          name: "Paris",
          u: 0.502,
          v: 0.315,
          tier: "hub",
          arriveAt: 7.4,
          fromId: "venice",
          labelPos: "left",
          note: "Literary salons and boulevard caf\xE9s transformed urban public life."
        },
        {
          id: "aleppo",
          name: "Aleppo",
          u: 0.616,
          v: 0.402,
          tier: "town",
          arriveAt: 8.6,
          fromId: "cairo",
          labelPos: "right",
          note: "Regional caravan town receiving the trend after major imperial hubs."
        },
        {
          id: "thessaloniki",
          name: "Thessaloniki",
          u: 0.571,
          v: 0.372,
          tier: "town",
          arriveAt: 9.2,
          fromId: "istanbul",
          labelPos: "above",
          note: "Provincial port town adopting coffeehouses from the nearby capital."
        },
        {
          id: "oxford",
          name: "Oxford",
          u: 0.483,
          v: 0.282,
          tier: "town",
          arriveAt: 10,
          fromId: "london",
          labelPos: "above",
          note: "University town catching the wave shortly after London."
        },
        {
          id: "lyon",
          name: "Lyon",
          u: 0.508,
          v: 0.332,
          tier: "town",
          arriveAt: 10.5,
          fromId: "paris",
          labelPos: "right",
          note: "Silk-weaving regional town adopting caf\xE9 culture from Paris."
        }
      ],
      barriers: [
        {
          id: "edict_wall",
          name: "Imperial & Royal Licensing Edicts",
          type: "policy",
          points: [
            { u: 0.558, v: 0.315 },
            { u: 0.562, v: 0.355 },
            { u: 0.554, v: 0.395 }
          ],
          triggerAt: 4.5,
          note: "Periodic royal bans and tavern-guild restrictions slowed coffeehouse charters across political borders."
        }
      ],
      hiddenRoute: {
        name: "Red Sea \u2013 Levant Mocha Spice Corridor",
        note: "Ottoman & Venetian merchant convoys linking Yemen, Cairo, Istanbul, and Venice.",
        points: [
          { u: 0.632, v: 0.515 },
          { u: 0.612, v: 0.47 },
          { u: 0.592, v: 0.435 },
          { u: 0.588, v: 0.368 },
          { u: 0.538, v: 0.338 },
          { u: 0.49, v: 0.285 }
        ]
      },
      explanation: {
        mechanismText: "Hierarchical Diffusion: Coffeehouses jumped directly between major metropolitan hubs (Mocha \u2192 Cairo \u2192 Istanbul \u2192 Venice \u2192 London) before trickling down to smaller regional towns.",
        barrierText: "Policy Border: Sultans, monarchs, and tavern guilds repeatedly issued edicts and taxes trying to curb political debate in coffeehouses, slowing cross-border adoption."
      }
    },
    {
      id: "writing_scripts",
      title: "Mediterranean Writing Scripts",
      era: "1050\u2013500 BCE",
      startYear: -1050,
      endYear: -500,
      hearthName: "Levant Coast (Byblos & Tyre)",
      traitCategory: "Language & Literacy",
      brief: "A compact phonetic alphabet bleeds outward like ink across neighboring coastal communities around the Mediterranean basin, crossing adjacent borders step by step.",
      mechanism: "contagious",
      barrier: "language",
      unlockCost: 0,
      duration: 12,
      focus: { u: 0.555, v: 0.395, zoom: 1.85 },
      nodes: [
        {
          id: "byblos",
          name: "Byblos (Hearth)",
          u: 0.608,
          v: 0.41,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Levantine trading hearth of the compact 22-letter phonetic alphabet."
        },
        {
          id: "damascus",
          name: "Damascus",
          u: 0.618,
          v: 0.405,
          tier: "town",
          arriveAt: 1.6,
          fromId: "byblos",
          note: "Neighboring inland trade hub adopting Aramaic script variants immediately."
        },
        {
          id: "cyprus",
          name: "Cyprus",
          u: 0.596,
          v: 0.404,
          tier: "town",
          arriveAt: 2.3,
          fromId: "byblos",
          note: "Adjacent island trading post absorbing phonetic writing from Levantine sailors."
        },
        {
          id: "rhodes",
          name: "Rhodes",
          u: 0.584,
          v: 0.394,
          tier: "town",
          arriveAt: 3.6,
          fromId: "cyprus",
          note: "Aegean stepping stone bridging Semitic and Greek speaking communities."
        },
        {
          id: "athens",
          name: "Athens",
          u: 0.573,
          v: 0.382,
          tier: "hub",
          arriveAt: 5.2,
          fromId: "rhodes",
          note: "Adapted unused consonant glyphs into dedicated vowels for Greek speech."
        },
        {
          id: "carthage",
          name: "Carthage",
          u: 0.525,
          v: 0.398,
          tier: "hub",
          arriveAt: 6.8,
          fromId: "cyprus",
          note: "North African coastal neighbor carrying Punic script westward."
        },
        {
          id: "syracuse",
          name: "Syracuse",
          u: 0.545,
          v: 0.386,
          tier: "town",
          arriveAt: 7.4,
          fromId: "athens",
          note: "Sicilian trading town transmitting Greek letters to the Italian peninsula."
        },
        {
          id: "rome",
          name: "Rome",
          u: 0.538,
          v: 0.362,
          tier: "hub",
          arriveAt: 9,
          fromId: "syracuse",
          note: "Etruscan and Latin neighbors reshaped the script into the Latin alphabet."
        },
        {
          id: "gades",
          name: "Gades (Iberia)",
          u: 0.485,
          v: 0.384,
          tier: "town",
          arriveAt: 10.2,
          fromId: "carthage",
          note: "Western Mediterranean coast receiving the script via contiguous coastal trade."
        }
      ],
      barriers: [
        {
          id: "aegean_lang",
          name: "Semitic\u2013Indo-European Language Boundary",
          type: "language",
          points: [
            { u: 0.586, v: 0.365 },
            { u: 0.582, v: 0.392 },
            { u: 0.578, v: 0.415 }
          ],
          triggerAt: 4.1,
          note: "Crossing from Semitic to Indo-European languages required inventing explicit vowel symbols."
        }
      ],
      hiddenRoute: {
        name: "Ancient Levantine\u2013Aegean Inkway",
        note: "Dense cabotage sailing routes hugging Mediterranean coastlines from Tyre to Iberia.",
        points: [
          { u: 0.608, v: 0.41 },
          { u: 0.596, v: 0.404 },
          { u: 0.584, v: 0.394 },
          { u: 0.573, v: 0.382 },
          { u: 0.545, v: 0.386 },
          { u: 0.538, v: 0.362 },
          { u: 0.525, v: 0.398 },
          { u: 0.485, v: 0.384 }
        ]
      },
      explanation: {
        mechanismText: "Contagious Diffusion: Writing spread neighbor-to-neighbor across contiguous Mediterranean ports and inland neighbors, bleeding steadily outward from the Levant hearth.",
        barrierText: "Language Boundary: Moving across language families (Semitic \u2192 Greek \u2192 Etruscan/Latin) acted as a linguistic filter, slowing direct copying until local scribes adapted symbols for new sounds."
      }
    },
    {
      id: "tea_porcelain",
      title: "Highland Tea & Kiln Craft",
      era: "700\u20131400",
      startYear: 700,
      endYear: 1400,
      hearthName: "Yangtze River Basin",
      traitCategory: "Craft & Culinary Tradition",
      brief: "Tea drinking and high-fire porcelain spread westward from East Asia. Watch carefully what happens when the wave strikes the towering alpine ranges of Central Asia!",
      mechanism: "stimulus",
      barrier: "mountain",
      unlockCost: 120,
      duration: 12,
      focus: { u: 0.74, v: 0.425, zoom: 1.75 },
      nodes: [
        {
          id: "hangzhou",
          name: "Hangzhou (Hearth)",
          u: 0.822,
          v: 0.422,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Yangtze basin hearth of loose-leaf tea cultivation and celadon kilns."
        },
        {
          id: "xian",
          name: "Xi'an",
          u: 0.798,
          v: 0.402,
          tier: "hub",
          arriveAt: 2,
          fromId: "hangzhou",
          note: "Eastern caravan terminus packing compressed tea bricks and glazed wares."
        },
        {
          id: "chengdu",
          name: "Chengdu",
          u: 0.785,
          v: 0.428,
          tier: "hub",
          arriveAt: 2.8,
          fromId: "hangzhou",
          note: "Sichuan gateway where tea merchants prepared high-altitude pack trains."
        },
        {
          id: "lhasa",
          name: "Lhasa",
          u: 0.755,
          v: 0.43,
          tier: "town",
          arriveAt: 5.8,
          fromId: "chengdu",
          isHybrid: true,
          hybridLabel: "Hybrid: Yak-Butter Po Cha",
          note: "High-altitude adaptation: tea bricks churned with yak butter and salt for mountain warmth."
        },
        {
          id: "kashgar",
          name: "Kashgar",
          u: 0.725,
          v: 0.375,
          tier: "hub",
          arriveAt: 6.4,
          fromId: "xian",
          isHybrid: true,
          hybridLabel: "Hybrid: Samovar Spice Tea",
          note: "Oasis crossroads blending tea with cardamom, saffron, and local glazed bowls."
        },
        {
          id: "delhi",
          name: "Delhi",
          u: 0.722,
          v: 0.455,
          tier: "hub",
          arriveAt: 8.6,
          fromId: "lhasa",
          isHybrid: true,
          hybridLabel: "Hybrid: Masala Chai & Fritware",
          note: "Reinvented tea with ginger, cloves, and milk; potters developed quartz fritware."
        },
        {
          id: "samarkand",
          name: "Samarkand",
          u: 0.695,
          v: 0.375,
          tier: "hub",
          arriveAt: 9.2,
          fromId: "kashgar",
          isHybrid: true,
          hybridLabel: "Hybrid: Turquoise Fritware",
          note: "Inspired by porcelain, artisans crafted vibrant cobalt-and-turquoise tin-glazed ceramics."
        }
      ],
      barriers: [
        {
          id: "himalayas",
          name: "Himalayan & Tian Shan Ranges",
          type: "mountain",
          points: [
            { u: 0.768, v: 0.365 },
            { u: 0.768, v: 0.41 },
            { u: 0.755, v: 0.448 },
            { u: 0.732, v: 0.442 }
          ],
          triggerAt: 4.5,
          twistsToHybrid: true,
          hybridAnnouncement: "BARRIER TWIST \u2192 HYBRID ADAPTATION!",
          note: "Extreme mountain passes blocked fragile kiln imports and fresh leaves, sparking bold local hybrids."
        }
      ],
      hiddenRoute: {
        name: "Tea-Horse Alpine Caravan Trail",
        note: "High-altitude mountain trails exchanging compressed Sichuan tea bricks for plateau horses.",
        points: [
          { u: 0.822, v: 0.422 },
          { u: 0.785, v: 0.428 },
          { u: 0.755, v: 0.43 },
          { u: 0.722, v: 0.455 },
          { u: 0.695, v: 0.375 }
        ]
      },
      explanation: {
        mechanismText: "Stimulus Diffusion: The core concepts of tea brewing and fine glazed ceramics spread outward, then mutated into distinct local inventions (butter tea, spiced chai, quartz fritware) where original materials were unavailable.",
        barrierText: "Mountain Range: The Himalayas and Tian Shan ranges made hauling fragile porcelain and fresh leaves impractical, forcing artisans and cooks to adapt the idea with local ingredients."
      }
    },
    {
      id: "printing_press",
      title: "Movable-Type Printing",
      era: "1450\u20131550",
      startYear: 1450,
      endYear: 1550,
      hearthName: "Rhine Valley, Central Europe",
      traitCategory: "Communication Technology",
      brief: "Metal movable-type workshops leap rapidly from the Rhine Valley to major university and banking capitals across Europe before reaching smaller provincial towns.",
      mechanism: "hierarchical",
      barrier: "policy",
      unlockCost: 220,
      duration: 12,
      focus: { u: 0.525, v: 0.32, zoom: 2.1 },
      nodes: [
        {
          id: "rhine",
          name: "Rhine Valley (Hearth)",
          u: 0.525,
          v: 0.305,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Metallurgical hearth combining oil-based ink, wine-press screws, and cast lead type."
        },
        {
          id: "venice_p",
          name: "Venice",
          u: 0.538,
          v: 0.338,
          tier: "hub",
          arriveAt: 1.9,
          fromId: "rhine",
          note: "Became Europe\u2019s publishing powerhouse with pocket-sized italic editions."
        },
        {
          id: "paris_p",
          name: "Paris",
          u: 0.502,
          v: 0.315,
          tier: "hub",
          arriveAt: 2.9,
          fromId: "rhine",
          note: "University scholars invited master printers straight to the Latin Quarter."
        },
        {
          id: "antwerp",
          name: "Antwerp",
          u: 0.512,
          v: 0.285,
          tier: "hub",
          arriveAt: 4.1,
          fromId: "rhine",
          note: "Bustling merchant hub distributing printed atlases and polyglot books."
        },
        {
          id: "london_p",
          name: "London",
          u: 0.49,
          v: 0.285,
          tier: "hub",
          arriveAt: 5.5,
          fromId: "antwerp",
          note: "Westminster presses standardized vernacular English spelling."
        },
        {
          id: "krakow",
          name: "Krakow",
          u: 0.562,
          v: 0.3,
          tier: "hub",
          arriveAt: 6.4,
          fromId: "rhine",
          note: "Major Central European university hub adopting Latin and Slavic print shops."
        },
        {
          id: "vienna_p",
          name: "Vienna",
          u: 0.55,
          v: 0.315,
          tier: "town",
          arriveAt: 8.2,
          fromId: "krakow",
          note: "Danube center catching print trade after the initial major capitals."
        },
        {
          id: "seville",
          name: "Seville",
          u: 0.478,
          v: 0.375,
          tier: "town",
          arriveAt: 9.4,
          fromId: "paris_p",
          note: "Port city establishing presses later under strict royal licensing charters."
        },
        {
          id: "istanbul_p",
          name: "Istanbul",
          u: 0.588,
          v: 0.368,
          tier: "town",
          arriveAt: 10.6,
          fromId: "venice_p",
          note: "Imperial decree restricted Arabic-script printing for centuries, delaying local adoption."
        }
      ],
      barriers: [
        {
          id: "censorship_line",
          name: "Royal Licensing & Censorship Borders",
          type: "policy",
          points: [
            { u: 0.568, v: 0.31 },
            { u: 0.57, v: 0.355 },
            { u: 0.562, v: 0.39 }
          ],
          triggerAt: 7,
          note: "State printing monopolies, censorship indexes, and scribe-guild decrees restricted presses across borders."
        }
      ],
      hiddenRoute: {
        name: "Rhine\u2013Venice Book Fair Circuit",
        note: "Annual merchant book fairs connecting Frankfurt, Antwerp, Lyon, and Venice.",
        points: [
          { u: 0.49, v: 0.285 },
          { u: 0.512, v: 0.285 },
          { u: 0.525, v: 0.305 },
          { u: 0.538, v: 0.338 },
          { u: 0.562, v: 0.3 }
        ]
      },
      explanation: {
        mechanismText: "Hierarchical Diffusion: Expensive presses required capital, paper mills, and literate elites\u2014so printing leaped directly to major university and commercial capitals before spreading to smaller towns.",
        barrierText: "Policy Border: Royal licensing monopolies, censorship edicts, and imperial decrees sharply delayed printing adoption across certain political borders."
      }
    },
    {
      id: "diaspora_courtyards",
      title: "Maritime Diaspora Architecture",
      era: "1500\u20131850",
      startYear: 1500,
      endYear: 1850,
      hearthName: "Southern China & Maritime SE Asia",
      traitCategory: "Architecture & Urban Quarters",
      brief: "Merchant and migrant families carry shophouse colonnades and glazed courtyard tilework across long ocean voyages to distant port enclaves\u2014leaving vast intermediate continents untouched.",
      mechanism: "relocation",
      barrier: "language",
      unlockCost: 320,
      duration: 12,
      focus: { u: 0.58, v: 0.54, zoom: 1.15 },
      nodes: [
        {
          id: "quanzhou",
          name: "Quanzhou (Hearth)",
          u: 0.812,
          v: 0.468,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Fujian maritime hearth of arched shophouses and ceramic ridge roofs."
        },
        {
          id: "malacca",
          name: "Malacca Enclave",
          u: 0.778,
          v: 0.578,
          tier: "enclave",
          arriveAt: 2.4,
          fromId: "quanzhou",
          note: "Straits port quarter built by seafaring merchant families."
        },
        {
          id: "manila",
          name: "Manila Parian",
          u: 0.835,
          v: 0.515,
          tier: "enclave",
          arriveAt: 3.6,
          fromId: "quanzhou",
          note: "Artisan enclave linking Asian tilework with Pacific galleon ports."
        },
        {
          id: "zanzibar",
          name: "Zanzibar Quarter",
          u: 0.612,
          v: 0.625,
          tier: "enclave",
          arriveAt: 6,
          fromId: "malacca",
          note: "Indian Ocean monsoon migrants carried carved doorways and courtyard layouts."
        },
        {
          id: "havana",
          name: "Havana Barrio",
          u: 0.265,
          v: 0.48,
          tier: "enclave",
          arriveAt: 8.4,
          fromId: "manila",
          note: "Trans-oceanic migrant enclave preserving ancestral guild halls and kitchens."
        },
        {
          id: "lima_enclave",
          name: "Lima Barrio",
          u: 0.29,
          v: 0.635,
          tier: "enclave",
          arriveAt: 9.6,
          fromId: "manila",
          note: "Pacific diaspora community establishing distinct streetscapes and tea houses."
        },
        {
          id: "san_fran",
          name: "San Francisco Quarter",
          u: 0.165,
          v: 0.37,
          tier: "enclave",
          arriveAt: 10.6,
          fromId: "quanzhou",
          note: "Trans-Pacific enclave transplanting upturned eaves and clan-hall courtyards."
        }
      ],
      barriers: [
        {
          id: "enclave_lang",
          name: "Port-Quarter Language Boundary",
          type: "language",
          points: [
            { u: 0.245, v: 0.445 },
            { u: 0.285, v: 0.455 },
            { u: 0.295, v: 0.505 }
          ],
          triggerAt: 8.6,
          note: "Distinct dialect and script communities kept architectural guilds clustered inside port enclaves."
        }
      ],
      hiddenRoute: {
        name: "Monsoon & Manila Galleon Migration Lanes",
        note: "Long-haul ocean voyages linking Fujian, Malacca, Manila, East Africa, and the Americas.",
        points: [
          { u: 0.812, v: 0.468 },
          { u: 0.778, v: 0.578 },
          { u: 0.612, v: 0.625 },
          { u: 0.29, v: 0.635 },
          { u: 0.265, v: 0.48 }
        ]
      },
      explanation: {
        mechanismText: "Relocation Diffusion: People physically migrated across oceans carrying their architectural traditions to distant port enclaves, without filling the vast regions in between.",
        barrierText: "Language Boundary: Shared dialects and kinship networks anchored migrant artisans inside distinct port quarters, limiting rapid outward assimilation into surrounding inland provinces."
      }
    },
    {
      id: "fusion_cuisine",
      title: "Andean & Pacific Fusion Cuisine",
      era: "1550\u20131900",
      startYear: 1550,
      endYear: 1900,
      hearthName: "Andean & Mesoamerican Hearths",
      traitCategory: "Fusion Gastronomy",
      brief: "Highland tubers, chilies, and curing techniques spread from the Andes across the Americas. Notice how towering mountain cordilleras reshape the recipes into vibrant new regional hybrids!",
      mechanism: "stimulus",
      barrier: "mountain",
      unlockCost: 420,
      duration: 12,
      focus: { u: 0.28, v: 0.57, zoom: 1.75 },
      nodes: [
        {
          id: "cusco",
          name: "Cusco (Hearth)",
          u: 0.305,
          v: 0.655,
          tier: "hearth",
          arriveAt: 0.2,
          note: "Andean agricultural hearth of freeze-dried potatoes, quinoa, and aji peppers."
        },
        {
          id: "quito",
          name: "Quito",
          u: 0.285,
          v: 0.58,
          tier: "hub",
          arriveAt: 2,
          fromId: "cusco",
          note: "Highland corridor sharing terraced maize and stew techniques."
        },
        {
          id: "lima_food",
          name: "Lima Coast",
          u: 0.288,
          v: 0.635,
          tier: "hub",
          arriveAt: 4.8,
          fromId: "cusco",
          isHybrid: true,
          hybridLabel: "Hybrid: Citrus Ceviche & Tiradito",
          note: "Andean chili marinades met coastal seafood & citrus, creating bright ceviche."
        },
        {
          id: "bogota",
          name: "Bogot\xE1",
          u: 0.295,
          v: 0.56,
          tier: "town",
          arriveAt: 6.4,
          fromId: "quito",
          isHybrid: true,
          hybridLabel: "Hybrid: Highland Ajiaco",
          note: "Mountain-basin stews fused native tubers with imported herbs and capers."
        },
        {
          id: "mexico_city",
          name: "Mexico City",
          u: 0.215,
          v: 0.485,
          tier: "hub",
          arriveAt: 8.2,
          fromId: "quito",
          isHybrid: true,
          hybridLabel: "Hybrid: Mole & Masa Fusion",
          note: "Chili-spice roasting merged with trade-route nuts, sesame, and cinnamon."
        },
        {
          id: "buenos_aires",
          name: "Buenos Aires",
          u: 0.335,
          v: 0.775,
          tier: "hub",
          arriveAt: 9.6,
          fromId: "cusco",
          isHybrid: true,
          hybridLabel: "Hybrid: Pampas Chimichurri Asado",
          note: "Crossing the southern Andes shifted highland grilling into pastoral cattle asado."
        }
      ],
      barriers: [
        {
          id: "andes_range",
          name: "Andes Cordillera",
          type: "mountain",
          points: [
            { u: 0.296, v: 0.55 },
            { u: 0.298, v: 0.62 },
            { u: 0.308, v: 0.7 },
            { u: 0.302, v: 0.77 }
          ],
          triggerAt: 3.9,
          twistsToHybrid: true,
          hybridAnnouncement: "CORDILLERA TWIST \u2192 FUSION CUISINE!",
          note: "Sharp elevation and climate shifts across the Andes prevented highland crops from growing identically on the coasts or plains, sparking inventive culinary hybrids."
        }
      ],
      hiddenRoute: {
        name: "Qhapaq \xD1an Andean Culinary Spine",
        note: "Highland stone road network connecting ecological zones from Quito to the southern plains.",
        points: [
          { u: 0.215, v: 0.485 },
          { u: 0.295, v: 0.56 },
          { u: 0.285, v: 0.58 },
          { u: 0.305, v: 0.655 },
          { u: 0.335, v: 0.775 }
        ]
      },
      explanation: {
        mechanismText: "Stimulus Diffusion: Core techniques (chili marinades, hearth roasting, tuber stews) inspired chefs across the Americas to invent new hybrid dishes tailored to local ingredients.",
        barrierText: "Mountain Range: The Andes Cordillera separates alpine, coastal, and lowland ecosystems\u2014twisting the original highland cuisine into coastal ceviche and lowland asado."
      }
    }
  ];
  function getScenarioById(id) {
    return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  }

  // src/scenes/MapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var MAP_W = 2048;
  var MAP_H = 1024;
  var MapScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    scenario = SCENARIOS[0];
    revealedRouteIds = /* @__PURE__ */ new Set();
    mapImage;
    compassSprite;
    hearthSprite;
    inkGraphics;
    hiddenRouteGraphics;
    routeGraphics;
    barrierGraphics;
    rippleGraphics;
    nodeGraphics;
    labelObjects = [];
    twistCallout = null;
    waveTime = 0;
    wavePlaying = true;
    waveSpeed = 1;
    ambientTitleMode = true;
    ambientClock = 0;
    activatedNodeIds = /* @__PURE__ */ new Set();
    triggeredBarrierIds = /* @__PURE__ */ new Set();
    pulses = [];
    // Camera drag & zoom state
    isDragging = false;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    camStartScrollX = 0;
    camStartScrollY = 0;
    minZoom = 0.65;
    maxZoom = 3.2;
    onResizeBound;
    constructor() {
      super({ key: "MapScene" });
    }
    configure(audio, callbacks) {
      this.audio = audio;
      this.callbacks = callbacks;
    }
    preload() {
      if (!this.textures.exists("world_map")) {
        this.load.image("world_map", "assets/backgrounds/world_map_parchment.png");
      }
      if (!this.textures.exists("compass_rose")) {
        this.load.image("compass_rose", "assets/sprites/compass_rose.png");
      }
      if (!this.textures.exists("hearth_emblem")) {
        this.load.image("hearth_emblem", "assets/sprites/hearth_emblem.png");
      }
    }
    create() {
      this.activatedNodeIds.clear();
      this.triggeredBarrierIds.clear();
      this.pulses = [];
      this.isDragging = false;
      this.dragMoved = false;
      this.dragStartX = 0;
      this.dragStartY = 0;
      this.camStartScrollX = 0;
      this.camStartScrollY = 0;
      this.waveTime = 0;
      this.wavePlaying = false;
      this.mapImage = this.add.image(0, 0, "world_map").setOrigin(0, 0).setDepth(0);
      this.inkGraphics = this.add.graphics().setDepth(2);
      this.hiddenRouteGraphics = this.add.graphics().setDepth(4);
      this.routeGraphics = this.add.graphics().setDepth(5);
      this.barrierGraphics = this.add.graphics().setDepth(7);
      this.rippleGraphics = this.add.graphics().setDepth(8);
      this.nodeGraphics = this.add.graphics().setDepth(10);
      this.compassSprite = this.add.image(MAP_W * 0.095, MAP_H * 0.78, "compass_rose").setScale(0.55).setAlpha(0.72).setDepth(3);
      this.hearthSprite = this.add.image(MAP_W * 0.5, MAP_H * 0.5, "hearth_emblem").setScale(0.18).setDepth(12);
      const cam = this.cameras.main;
      cam.setBounds(0, 0, MAP_W, MAP_H);
      this.updateMinZoom();
      cam.setZoom(Math.max(this.minZoom, 1.05));
      cam.centerOn(MAP_W * 0.52, MAP_H * 0.44);
      this.input.on("pointerdown", (pointer) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        this.camStartScrollX = cam.scrollX;
        this.camStartScrollY = cam.scrollY;
      });
      this.input.on("pointermove", (pointer) => {
        if (this.isDragging && pointer.isDown) {
          const dx = pointer.x - this.dragStartX;
          const dy = pointer.y - this.dragStartY;
          if (Math.hypot(dx, dy) > 6) {
            this.dragMoved = true;
            this.callbacks?.onTooltip(null);
          }
          cam.scrollX = this.camStartScrollX - dx / cam.zoom;
          cam.scrollY = this.camStartScrollY - dy / cam.zoom;
          return;
        }
        if (!this.ambientTitleMode) {
          this.checkHoverAt(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerup", (pointer) => {
        const wasClick = !this.dragMoved;
        this.isDragging = false;
        if (wasClick && !this.ambientTitleMode) {
          this.checkHoverAt(pointer.x, pointer.y, true);
        }
      });
      this.input.on(
        "wheel",
        (_pointer, _gameObjects, _dx, dy) => {
          if (this.ambientTitleMode) return;
          const factor = dy > 0 ? 0.9 : 1.11;
          this.setZoomSmooth(cam.zoom * factor);
        }
      );
      this.onResizeBound = () => {
        this.updateMinZoom();
        if (cam.zoom < this.minZoom) {
          cam.setZoom(this.minZoom);
        }
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        this.clearLabels();
      });
      this.loadScenario(this.scenario.id, false);
      this.callbacks?.onReady();
    }
    updateMinZoom() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      this.minZoom = Math.max(w / MAP_W, h / MAP_H);
    }
    setTitleMode(isTitle) {
      this.ambientTitleMode = isTitle;
      if (!isTitle) {
        this.replayWave();
        this.focusScenarioCamera(true);
      }
    }
    setRevealedRoutes(ids) {
      this.revealedRouteIds = new Set(ids);
    }
    loadScenario(scenarioId, animateCamera = true) {
      this.scenario = getScenarioById(scenarioId);
      this.waveTime = 0;
      this.wavePlaying = true;
      this.activatedNodeIds.clear();
      this.triggeredBarrierIds.clear();
      this.pulses = [];
      this.destroyTwistCallout();
      this.rebuildLabels();
      const hearth = this.scenario.nodes.find((n) => n.tier === "hearth") ?? this.scenario.nodes[0];
      if (this.hearthSprite && hearth) {
        this.hearthSprite.setPosition(hearth.u * MAP_W, hearth.v * MAP_H);
      }
      if (!this.ambientTitleMode) {
        this.focusScenarioCamera(animateCamera);
      }
      this.redrawFrame();
      this.emitWaveProgress();
    }
    focusScenarioCamera(smooth = true) {
      const cam = this.cameras?.main;
      if (!cam) return;
      this.updateMinZoom();
      const viewW = this.scale.width || 1280;
      const offsetU = viewW > 760 ? 0.045 : 0;
      const targetX = import_phaser.default.Math.Clamp((this.scenario.focus.u + offsetU) * MAP_W, 0, MAP_W);
      const targetY = import_phaser.default.Math.Clamp(this.scenario.focus.v * MAP_H, 0, MAP_H);
      const targetZoom = import_phaser.default.Math.Clamp(this.scenario.focus.zoom * (viewW / 1280), this.minZoom, this.maxZoom);
      if (smooth) {
        cam.pan(targetX, targetY, 520, "Sine.easeInOut", true);
        cam.zoomTo(targetZoom, 520, "Sine.easeInOut", true);
      } else {
        cam.setZoom(targetZoom);
        cam.centerOn(targetX, targetY);
      }
    }
    setZoomSmooth(zoom) {
      const cam = this.cameras?.main;
      if (!cam) return;
      const clamped = import_phaser.default.Math.Clamp(zoom, this.minZoom, this.maxZoom);
      cam.setZoom(clamped);
    }
    zoomBy(factor) {
      const cam = this.cameras?.main;
      if (!cam) return;
      this.setZoomSmooth(cam.zoom * factor);
    }
    setPlaying(playing) {
      this.wavePlaying = playing;
    }
    isPlaying() {
      return this.wavePlaying;
    }
    setSpeed(speed) {
      this.waveSpeed = speed;
    }
    getSpeed() {
      return this.waveSpeed;
    }
    replayWave() {
      this.waveTime = 0;
      this.wavePlaying = true;
      this.activatedNodeIds.clear();
      this.triggeredBarrierIds.clear();
      this.pulses = [];
      this.destroyTwistCallout();
      this.redrawFrame();
      this.emitWaveProgress();
    }
    getWaveProgress() {
      return import_phaser.default.Math.Clamp(this.waveTime / this.scenario.duration, 0, 1);
    }
    getCameraSnapshot() {
      const cam = this.cameras?.main;
      if (!cam) return { x: 0, y: 0, zoom: 1 };
      return {
        x: Math.round(cam.midPoint.x),
        y: Math.round(cam.midPoint.y),
        zoom: Number(cam.zoom.toFixed(2))
      };
    }
    stepWave(dtSeconds) {
      if (!this.scene?.isActive()) return;
      const dt = Math.min(Math.max(dtSeconds, 0), 0.25);
      this.ambientClock += dt;
      if (this.compassSprite) {
        this.compassSprite.rotation = Math.sin(this.ambientClock * 0.45) * 0.06;
      }
      if (this.hearthSprite) {
        const s = 0.175 + Math.sin(this.ambientClock * 3.2) * 0.014;
        this.hearthSprite.setScale(s);
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        this.pulses[i].age += dt;
        if (this.pulses[i].age >= this.pulses[i].maxAge) {
          this.pulses.splice(i, 1);
        }
      }
      if (this.ambientTitleMode) {
        if (Math.floor((this.ambientClock - dt) * 1.1) < Math.floor(this.ambientClock * 1.1)) {
          const demoNode = this.scenario.nodes[Math.floor(this.ambientClock * 1.1) % this.scenario.nodes.length];
          if (demoNode) {
            this.pulses.push({
              x: demoNode.u * MAP_W,
              y: demoNode.v * MAP_H,
              age: 0,
              maxAge: 2.2,
              maxRadius: 95,
              color: MECHANISM_META[this.scenario.mechanism].colorNum,
              isHybrid: false
            });
          }
        }
        this.waveTime = (this.waveTime + dt * 0.85) % (this.scenario.duration + 1.5);
        this.redrawFrame();
        return;
      }
      if (this.wavePlaying) {
        this.waveTime += dt * this.waveSpeed;
        if (this.waveTime > this.scenario.duration) {
          this.waveTime = this.scenario.duration;
          this.wavePlaying = false;
        }
        for (const node of this.scenario.nodes) {
          if (this.waveTime >= node.arriveAt && !this.activatedNodeIds.has(node.id)) {
            this.activatedNodeIds.add(node.id);
            const color = node.isHybrid ? HYBRID_COLOR_NUM : MECHANISM_META[this.scenario.mechanism].colorNum;
            this.pulses.push({
              x: node.u * MAP_W,
              y: node.v * MAP_H,
              age: 0,
              maxAge: node.tier === "hearth" ? 2.4 : 1.7,
              maxRadius: node.tier === "hearth" ? 110 : node.tier === "hub" ? 78 : 56,
              color,
              isHybrid: Boolean(node.isHybrid)
            });
            if (this.scenario.mechanism === "contagious") {
              this.audio?.playInkBleed();
            } else if (this.scenario.mechanism === "hierarchical" && node.tier === "hub") {
              this.audio?.playJump();
            } else {
              this.audio?.playRipple();
            }
          }
        }
        for (const barrier of this.scenario.barriers) {
          if (this.waveTime >= barrier.triggerAt && !this.triggeredBarrierIds.has(barrier.id)) {
            this.triggeredBarrierIds.add(barrier.id);
            const mid = barrier.points[Math.floor(barrier.points.length / 2)];
            if (barrier.twistsToHybrid && mid) {
              this.audio?.playBarrierTwist();
              this.pulses.push({
                x: mid.u * MAP_W,
                y: mid.v * MAP_H,
                age: 0,
                maxAge: 2.2,
                maxRadius: 135,
                color: HYBRID_COLOR_NUM,
                isHybrid: true
              });
              this.spawnTwistCallout(
                mid.u * MAP_W,
                mid.v * MAP_H - 26,
                barrier.hybridAnnouncement ?? "BARRIER TWIST \u2192 HYBRID ADAPTATION!"
              );
              this.callbacks?.onBarrierTwist?.(
                barrier.hybridAnnouncement ?? "Barrier Twist: Hybrid Variant Emerged!"
              );
            }
          }
        }
        this.emitWaveProgress();
      }
      this.redrawFrame();
    }
    update(_time, delta) {
      this.stepWave(delta / 1e3);
    }
    emitWaveProgress() {
      const progress = this.getWaveProgress();
      const year = Math.round(
        import_phaser.default.Math.Linear(this.scenario.startYear, this.scenario.endYear, progress)
      );
      let phaseLabel = "Hearth Igniting\u2026";
      if (progress > 0.88) {
        phaseLabel = "Wave Complete \u2014 Ready to Diagnose";
      } else if (this.scenario.mechanism === "stimulus" && this.triggeredBarrierIds.size > 0) {
        phaseLabel = "Barrier Twist: Hybrid Variant Spreading";
      } else if (this.scenario.mechanism === "contagious" && progress > 0.15) {
        phaseLabel = "Ink Bleeding Across Borders\u2026";
      } else if (this.scenario.mechanism === "hierarchical" && progress > 0.65) {
        phaseLabel = "Trickling to Regional Towns\u2026";
      } else if (this.scenario.mechanism === "hierarchical" && progress > 0.12) {
        phaseLabel = "Leaping Between Major Hubs\u2026";
      } else if (this.scenario.mechanism === "relocation" && progress > 0.15) {
        phaseLabel = "Migrating to Distant Enclaves\u2026";
      }
      this.callbacks?.onWaveUpdate(progress, year, phaseLabel);
    }
    clearLabels() {
      for (const lbl of this.labelObjects) {
        lbl.destroy();
      }
      this.labelObjects = [];
    }
    rebuildLabels() {
      this.clearLabels();
      for (const node of this.scenario.nodes) {
        const x = node.u * MAP_W;
        const y = node.v * MAP_H;
        const isMajor = node.tier === "hearth" || node.tier === "hub" || node.tier === "enclave";
        const pad = isMajor ? 18 : 13;
        let lx = x;
        let ly = y + pad;
        let ox = 0.5;
        let oy = 0;
        if (node.labelPos === "above") {
          ly = y - pad;
          oy = 1;
        } else if (node.labelPos === "left") {
          lx = x - pad;
          ly = y;
          ox = 1;
          oy = 0.5;
        } else if (node.labelPos === "right") {
          lx = x + pad;
          ly = y;
          ox = 0;
          oy = 0.5;
        }
        const txt = this.add.text(lx, ly, node.name.replace(" (Hearth)", ""), {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: isMajor ? "15px" : "12px",
          fontStyle: isMajor ? "bold" : "normal",
          color: "#261c12",
          backgroundColor: "rgba(248, 240, 222, 0.88)",
          padding: { left: 5, right: 5, top: 2, bottom: 2 }
        }).setOrigin(ox, oy).setDepth(13).setAlpha(0.4);
        txt.setData("nodeId", node.id);
        this.labelObjects.push(txt);
      }
    }
    destroyTwistCallout() {
      if (this.twistCallout) {
        this.twistCallout.destroy();
        this.twistCallout = null;
      }
    }
    spawnTwistCallout(x, y, message) {
      this.destroyTwistCallout();
      const txt = this.add.text(x, y, message, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fff5f8",
        backgroundColor: "#a61e4d",
        padding: { left: 8, right: 8, top: 4, bottom: 4 }
      }).setOrigin(0.5, 1).setDepth(16);
      this.twistCallout = txt;
      this.tweens.add({
        targets: txt,
        y: y - 16,
        duration: 500,
        ease: "Back.easeOut"
      });
    }
    redrawFrame() {
      this.inkGraphics.clear();
      this.hiddenRouteGraphics.clear();
      this.routeGraphics.clear();
      this.barrierGraphics.clear();
      this.rippleGraphics.clear();
      this.nodeGraphics.clear();
      const mechColor = MECHANISM_META[this.scenario.mechanism].colorNum;
      const nodeMap = new Map(this.scenario.nodes.map((n) => [n.id, n]));
      for (const sc of SCENARIOS) {
        if (!this.revealedRouteIds.has(sc.id)) continue;
        const pts = sc.hiddenRoute.points;
        if (pts.length < 2) continue;
        const isCurrent = sc.id === this.scenario.id;
        this.hiddenRouteGraphics.lineStyle(isCurrent ? 4.5 : 2.5, 14261030, isCurrent ? 0.85 : 0.42);
        this.hiddenRouteGraphics.beginPath();
        this.hiddenRouteGraphics.moveTo(pts[0].u * MAP_W, pts[0].v * MAP_H);
        for (let i = 1; i < pts.length; i++) {
          this.hiddenRouteGraphics.lineTo(pts[i].u * MAP_W, pts[i].v * MAP_H);
        }
        this.hiddenRouteGraphics.strokePath();
        if (isCurrent) {
          for (let i = 0; i < pts.length - 1; i++) {
            const t = (this.ambientClock * 0.45 + i * 0.27) % 1;
            const gx = import_phaser.default.Math.Linear(pts[i].u * MAP_W, pts[i + 1].u * MAP_W, t);
            const gy = import_phaser.default.Math.Linear(pts[i].v * MAP_H, pts[i + 1].v * MAP_H, t);
            this.hiddenRouteGraphics.fillStyle(16772249, 0.92);
            this.hiddenRouteGraphics.fillCircle(gx, gy, 3.8);
          }
        }
      }
      if (this.scenario.mechanism === "contagious") {
        for (let idx = 0; idx < this.scenario.nodes.length; idx++) {
          const node = this.scenario.nodes[idx];
          const elapsed = this.waveTime - node.arriveAt;
          if (elapsed <= 0) continue;
          const grow = import_phaser.default.Math.Clamp(elapsed / 2.6, 0, 1);
          const eased = 1 - Math.pow(1 - grow, 3);
          const cx = node.u * MAP_W;
          const cy = node.v * MAP_H;
          const baseR = (node.tier === "hearth" ? 84 : node.tier === "hub" ? 68 : 54) * eased;
          this.inkGraphics.fillStyle(mechColor, 0.16);
          this.drawOrganicInkBlot(this.inkGraphics, cx, cy, baseR * 1.24, idx * 1.7, this.ambientClock);
          this.inkGraphics.fillStyle(mechColor, 0.24);
          this.drawOrganicInkBlot(this.inkGraphics, cx, cy, baseR * 0.86, idx * 2.3 + 0.9, this.ambientClock);
          if (node.fromId) {
            const parent = nodeMap.get(node.fromId);
            if (parent) {
              const px = parent.u * MAP_W;
              const py = parent.v * MAP_H;
              this.inkGraphics.lineStyle(18 * eased, mechColor, 0.15);
              this.inkGraphics.beginPath();
              this.inkGraphics.moveTo(px, py);
              this.inkGraphics.lineTo(cx, cy);
              this.inkGraphics.strokePath();
            }
          }
        }
      }
      for (const node of this.scenario.nodes) {
        if (!node.fromId) continue;
        const parent = nodeMap.get(node.fromId);
        if (!parent) continue;
        const x1 = parent.u * MAP_W;
        const y1 = parent.v * MAP_H;
        const x2 = node.u * MAP_W;
        const y2 = node.v * MAP_H;
        this.routeGraphics.lineStyle(1.4, 6048312, 0.2);
        this.drawCurvedPath(this.routeGraphics, x1, y1, x2, y2, 1, this.scenario.mechanism === "relocation", 0.2);
        const startT = Math.max(0, parent.arriveAt);
        const endT = Math.max(startT + 0.4, node.arriveAt);
        const segProgress = import_phaser.default.Math.Clamp((this.waveTime - startT) / (endT - startT), 0, 1);
        if (segProgress <= 0) continue;
        const isHybridArc = Boolean(node.isHybrid);
        const lineColor = isHybridArc ? HYBRID_COLOR_NUM : mechColor;
        const isJump = this.scenario.mechanism === "hierarchical" || this.scenario.mechanism === "relocation";
        const arcLift = isJump ? 0.22 : 0.08;
        this.routeGraphics.lineStyle(isJump ? 6 : 4.5, lineColor, 0.25);
        this.drawCurvedPath(
          this.routeGraphics,
          x1,
          y1,
          x2,
          y2,
          segProgress,
          this.scenario.mechanism === "relocation",
          arcLift
        );
        this.routeGraphics.lineStyle(isJump ? 2.8 : 2.2, lineColor, 0.92);
        this.drawCurvedPath(
          this.routeGraphics,
          x1,
          y1,
          x2,
          y2,
          segProgress,
          this.scenario.mechanism === "relocation",
          arcLift
        );
        if (segProgress > 0.02 && segProgress < 0.99) {
          const pt = this.sampleQuadratic(x1, y1, x2, y2, segProgress, arcLift);
          this.routeGraphics.fillStyle(16777215, 0.95);
          this.routeGraphics.fillCircle(pt.x, pt.y, 4.5);
          this.routeGraphics.lineStyle(2.2, lineColor, 0.95);
          this.routeGraphics.strokeCircle(pt.x, pt.y, 7.5);
        }
      }
      for (const barrier of this.scenario.barriers) {
        this.drawBarrier(barrier);
      }
      for (const pulse of this.pulses) {
        const t = pulse.age / pulse.maxAge;
        const radius = import_phaser.default.Math.Linear(10, pulse.maxRadius, 1 - Math.pow(1 - t, 2.2));
        const alpha = (1 - t) * 0.85;
        this.rippleGraphics.lineStyle(3.2 * (1 - t * 0.5), pulse.color, alpha);
        if (pulse.isHybrid) {
          this.drawDiamond(this.rippleGraphics, pulse.x, pulse.y, radius);
        } else {
          this.rippleGraphics.strokeCircle(pulse.x, pulse.y, radius);
        }
        this.rippleGraphics.lineStyle(1.4, 16777215, alpha * 0.6);
        this.rippleGraphics.strokeCircle(pulse.x, pulse.y, radius * 0.72);
      }
      for (const node of this.scenario.nodes) {
        const x = node.u * MAP_W;
        const y = node.v * MAP_H;
        const active = this.waveTime >= node.arriveAt;
        const color = node.isHybrid ? HYBRID_COLOR_NUM : mechColor;
        const radius = node.tier === "hearth" ? 14 : node.tier === "hub" ? 10 : node.tier === "enclave" ? 9 : 6.5;
        if (active) {
          const haloPulse = 1 + Math.sin(this.ambientClock * 4 + x * 0.01) * 0.14;
          this.nodeGraphics.fillStyle(color, 0.24);
          this.nodeGraphics.fillCircle(x, y, radius * 2.1 * haloPulse);
          if (node.isHybrid) {
            this.nodeGraphics.lineStyle(2.6, HYBRID_COLOR_NUM, 0.95);
            this.drawDiamond(this.nodeGraphics, x, y, radius * 1.65);
          } else if (node.tier === "hub") {
            this.nodeGraphics.lineStyle(2.2, color, 0.95);
            this.nodeGraphics.strokeCircle(x, y, radius + 4.5);
          } else if (node.tier === "enclave") {
            this.nodeGraphics.lineStyle(2.2, color, 0.95);
            this.nodeGraphics.strokeRect(x - radius - 3, y - radius - 3, (radius + 3) * 2, (radius + 3) * 2);
          }
          this.nodeGraphics.fillStyle(color, 1);
          this.nodeGraphics.fillCircle(x, y, radius);
          this.nodeGraphics.lineStyle(2, 16775399, 0.95);
          this.nodeGraphics.strokeCircle(x, y, radius);
        } else {
          this.nodeGraphics.fillStyle(16116694, 0.9);
          this.nodeGraphics.fillCircle(x, y, radius * 0.85);
          this.nodeGraphics.lineStyle(2, 4863523, 0.72);
          this.nodeGraphics.strokeCircle(x, y, radius * 0.85);
        }
      }
      for (const lbl of this.labelObjects) {
        const id = lbl.getData("nodeId");
        const node = nodeMap.get(id);
        if (!node) continue;
        const active = this.waveTime >= node.arriveAt;
        lbl.setAlpha(active ? 0.98 : 0.45);
        if (active && node.isHybrid) {
          lbl.setColor("#a61e4d");
        } else {
          lbl.setColor("#261c12");
        }
      }
    }
    drawOrganicInkBlot(g, cx, cy, radius, seed, clock) {
      const steps = 18;
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = i / steps * Math.PI * 2;
        const wobble = 1 + 0.16 * Math.sin(a * 3 + seed + clock * 0.7) + 0.11 * Math.cos(a * 5 - seed * 1.4);
        const px = cx + Math.cos(a) * radius * wobble;
        const py = cy + Math.sin(a) * radius * wobble * 0.84;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
    }
    sampleQuadratic(x1, y1, x2, y2, t, liftFactor) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 - dist * liftFactor;
      const inv = 1 - t;
      return {
        x: inv * inv * x1 + 2 * inv * t * mx + t * t * x2,
        y: inv * inv * y1 + 2 * inv * t * my + t * t * y2
      };
    }
    drawCurvedPath(g, x1, y1, x2, y2, progress, dashed, liftFactor) {
      const segments = 24;
      const maxSeg = Math.max(1, Math.floor(segments * progress));
      if (!dashed) {
        g.beginPath();
        for (let i = 0; i <= maxSeg; i++) {
          const t = i / segments;
          const pt = this.sampleQuadratic(x1, y1, x2, y2, Math.min(t, progress), liftFactor);
          if (i === 0) g.moveTo(pt.x, pt.y);
          else g.lineTo(pt.x, pt.y);
        }
        g.strokePath();
        return;
      }
      for (let i = 0; i < maxSeg; i += 2) {
        const t0 = i / segments;
        const t1 = Math.min((i + 1.2) / segments, progress);
        const p0 = this.sampleQuadratic(x1, y1, x2, y2, t0, liftFactor);
        const p1 = this.sampleQuadratic(x1, y1, x2, y2, t1, liftFactor);
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.strokePath();
      }
    }
    drawDiamond(g, cx, cy, r) {
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.lineTo(cx + r, cy);
      g.lineTo(cx, cy + r);
      g.lineTo(cx - r, cy);
      g.closePath();
      g.strokePath();
    }
    drawBarrier(barrier) {
      const pts = barrier.points.map((p) => ({ x: p.u * MAP_W, y: p.v * MAP_H }));
      if (pts.length < 2) return;
      const triggered = this.waveTime >= barrier.triggerAt;
      const meta = BARRIER_META[barrier.type];
      const glowAlpha = triggered ? 0.5 + Math.sin(this.ambientClock * 5) * 0.2 : 0.22;
      this.barrierGraphics.lineStyle(12, triggered && barrier.twistsToHybrid ? HYBRID_COLOR_NUM : meta.colorNum, glowAlpha * 0.45);
      this.barrierGraphics.beginPath();
      this.barrierGraphics.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.barrierGraphics.lineTo(pts[i].x, pts[i].y);
      this.barrierGraphics.strokePath();
      this.barrierGraphics.lineStyle(3.4, meta.colorNum, 0.92);
      this.barrierGraphics.beginPath();
      this.barrierGraphics.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.barrierGraphics.lineTo(pts[i].x, pts[i].y);
      this.barrierGraphics.strokePath();
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const count = Math.max(2, Math.floor(segLen / 22));
        for (let k = 1; k < count; k++) {
          const t = k / count;
          const x = import_phaser.default.Math.Linear(p0.x, p1.x, t);
          const y = import_phaser.default.Math.Linear(p0.y, p1.y, t);
          if (barrier.type === "mountain") {
            this.barrierGraphics.fillStyle(16116694, 0.92);
            this.barrierGraphics.fillTriangle(x - 7, y + 5, x, y - 8, x + 7, y + 5);
            this.barrierGraphics.lineStyle(2, 4863523, 0.95);
            this.barrierGraphics.strokeTriangle(x - 7, y + 5, x, y - 8, x + 7, y + 5);
          } else if (barrier.type === "language") {
            this.barrierGraphics.lineStyle(2.2, 13183530, 0.95);
            this.barrierGraphics.strokeCircle(x, y, 3.5);
          } else {
            this.barrierGraphics.fillStyle(8793756, 0.95);
            this.barrierGraphics.fillRect(x - 3.5, y - 3.5, 7, 7);
          }
        }
      }
    }
    checkHoverAt(screenX, screenY, isTap = false) {
      const cam = this.cameras?.main;
      if (!cam) return;
      const worldPt = cam.getWorldPoint(screenX, screenY);
      const hitRadius = 26 / Math.max(cam.zoom, 0.8);
      for (const node of this.scenario.nodes) {
        const nx = node.u * MAP_W;
        const ny = node.v * MAP_H;
        if (Math.hypot(worldPt.x - nx, worldPt.y - ny) <= hitRadius) {
          const tierLabel = node.tier === "hearth" ? "Cultural Hearth" : node.tier === "hub" ? "Major Urban Hub" : node.tier === "enclave" ? "Distant Enclave" : "Regional Town";
          const active = this.waveTime >= node.arriveAt;
          this.callbacks?.onTooltip({
            kind: tierLabel,
            name: node.name,
            note: node.note,
            badge: active && node.isHybrid ? node.hybridLabel ?? "Hybrid Variant" : void 0,
            screenX,
            screenY
          });
          return;
        }
      }
      for (const barrier of this.scenario.barriers) {
        for (let i = 0; i < barrier.points.length - 1; i++) {
          const a = { x: barrier.points[i].u * MAP_W, y: barrier.points[i].v * MAP_H };
          const b = { x: barrier.points[i + 1].u * MAP_W, y: barrier.points[i + 1].v * MAP_H };
          if (this.pointToSegmentDist(worldPt.x, worldPt.y, a.x, a.y, b.x, b.y) <= hitRadius * 0.9) {
            const meta = BARRIER_META[barrier.type];
            this.callbacks?.onTooltip({
              kind: `${meta.icon} ${meta.label}`,
              name: barrier.name,
              note: barrier.note,
              badge: barrier.twistsToHybrid ? "Twists Trend \u2192 Hybrid Variant" : void 0,
              screenX,
              screenY
            });
            return;
          }
        }
      }
      if (isTap || true) {
        this.callbacks?.onTooltip(null);
      }
    }
    pointToSegmentDist(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - ax, py - ay);
      const t = import_phaser.default.Math.Clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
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

  // src/systems/audio.ts
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_cartography.mp3",
    ripple: "assets/audio/sfx_ripple.wav",
    ink: "assets/audio/sfx_ink_bleed.wav",
    jump: "assets/audio/sfx_jump.wav",
    twist: "assets/audio/sfx_barrier_twist.wav",
    correct: "assets/audio/sfx_correct.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    unlock: "assets/audio/sfx_unlock.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "hearth_ripple_muted_v1",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.manager.load(SFX_TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.loaded) {
          this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 700 });
        } else {
          void this.preload().then(() => {
            this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 700 });
          });
        }
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    playRipple() {
      this.manager.playSfx("ripple", { volume: 0.55, jitter: 0.08, minGapMs: 90 });
    }
    playInkBleed() {
      this.manager.playSfx("ink", { volume: 0.6, jitter: 0.07, minGapMs: 140 });
    }
    playJump() {
      this.manager.playSfx("jump", { volume: 0.52, jitter: 0.06, minGapMs: 90 });
    }
    playBarrierTwist() {
      this.manager.playSfx("twist", { volume: 0.8, minGapMs: 250 });
    }
    playCorrect() {
      this.manager.playSfx("correct", { volume: 0.8, minGapMs: 120 });
    }
    playWrong() {
      this.manager.playSfx("wrong", { volume: 0.65, minGapMs: 120 });
    }
    playUnlock() {
      this.manager.playSfx("unlock", { volume: 0.8, minGapMs: 150 });
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.45, minGapMs: 45 });
    }
  };

  // src/systems/storage.ts
  var SAVE_KEY = "hearth_ripple_progress_v1";
  var HIGH_SCORE_KEY = "high_score";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    researchPoints: 0,
    highScore: 0,
    streak: 0,
    bestStreak: 0,
    unlockedIds: ["coffeehouses", "writing_scripts"],
    solvedIds: [],
    revealedRouteIds: [],
    activeScenarioId: "coffeehouses"
  };
  var VALID_SCENARIO_IDS = new Set(SCENARIOS.map((s) => s.id));
  async function hydrateProgress() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const validUnlocked = Array.isArray(raw?.unlockedIds) ? raw.unlockedIds.filter((id) => typeof id === "string" && VALID_SCENARIO_IDS.has(id)) : [...DEFAULT_SAVE.unlockedIds];
    for (const starter of DEFAULT_SAVE.unlockedIds) {
      if (!validUnlocked.includes(starter)) validUnlocked.push(starter);
    }
    const validSolved = Array.isArray(raw?.solvedIds) ? raw.solvedIds.filter((id) => typeof id === "string" && VALID_SCENARIO_IDS.has(id)) : [];
    const validRoutes = Array.isArray(raw?.revealedRouteIds) ? raw.revealedRouteIds.filter((id) => typeof id === "string" && VALID_SCENARIO_IDS.has(id)) : [];
    const activeScenarioId = typeof raw?.activeScenarioId === "string" && validUnlocked.includes(raw.activeScenarioId) ? raw.activeScenarioId : DEFAULT_SAVE.activeScenarioId;
    const rp = Number.isFinite(raw?.researchPoints) ? Math.max(0, Number(raw.researchPoints)) : 0;
    const highScore = Number.isFinite(raw?.highScore) ? Math.max(rp, Number(raw.highScore)) : rp;
    const streak = Number.isFinite(raw?.streak) ? Math.max(0, Number(raw.streak)) : 0;
    const bestStreak = Number.isFinite(raw?.bestStreak) ? Math.max(streak, Number(raw.bestStreak)) : streak;
    return {
      schemaVersion: 1,
      researchPoints: rp,
      highScore,
      streak,
      bestStreak,
      unlockedIds: validUnlocked,
      solvedIds: validSolved,
      revealedRouteIds: validRoutes,
      activeScenarioId
    };
  }
  async function persistProgress(state) {
    try {
      await saveState(SAVE_KEY, state);
      await saveState(HIGH_SCORE_KEY, state.highScore);
    } catch {
    }
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(
      () => {
        const snap = getSnapshot();
        return {
          [SAVE_KEY]: snap,
          [HIGH_SCORE_KEY]: snap.highScore
        };
      },
      { intervalMs: 12e3 }
    );
  }

  // src/ui/HudController.ts
  var HudController = class {
    audio;
    actions;
    selectedMechanism = null;
    selectedBarrier = null;
    toastTimer = null;
    currentSave;
    currentScenario = SCENARIOS[0];
    // Cached DOM references
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnScenarios = document.getElementById("btn-scenarios");
    hudScenarioName = document.getElementById("hud-scenario-name");
    hudScenarioEra = document.getElementById("hud-scenario-era");
    hudRp = document.getElementById("hud-rp");
    hudStreak = document.getElementById("hud-streak");
    btnTogglePanel = document.getElementById("btn-toggle-panel");
    btnMute = document.getElementById("btn-mute");
    diagnosisPanel = document.getElementById("diagnosis-panel");
    btnClosePanel = document.getElementById("btn-close-panel");
    panelTitle = document.getElementById("panel-title");
    panelHearth = document.getElementById("panel-hearth");
    panelBrief = document.getElementById("panel-brief");
    step1Status = document.getElementById("step1-status");
    step2Status = document.getElementById("step2-status");
    btnSubmit = document.getElementById("btn-submit");
    btnPlayPause = document.getElementById("btn-play-pause");
    btnReplay = document.getElementById("btn-replay");
    btnSpeed = document.getElementById("btn-speed");
    timelinePhase = document.getElementById("timeline-phase");
    timelineYear = document.getElementById("timeline-year");
    timelineFill = document.getElementById("timeline-fill");
    btnZoomOut = document.getElementById("btn-zoom-out");
    btnZoomReset = document.getElementById("btn-zoom-reset");
    btnZoomIn = document.getElementById("btn-zoom-in");
    tooltipEl = document.getElementById("map-tooltip");
    ttKind = document.getElementById("tt-kind");
    ttName = document.getElementById("tt-name");
    ttNote = document.getElementById("tt-note");
    ttBadge = document.getElementById("tt-badge");
    toastBanner = document.getElementById("toast-banner");
    scenarioModal = document.getElementById("scenario-modal");
    scenarioGrid = document.getElementById("scenario-grid");
    btnCloseScenarios = document.getElementById("btn-close-scenarios");
    feedbackModal = document.getElementById("feedback-modal");
    fbTitle = document.getElementById("fb-title");
    fbBanner = document.getElementById("fb-banner");
    fbVerdict = document.getElementById("fb-verdict");
    fbPoints = document.getElementById("fb-points");
    fbBody = document.getElementById("fb-body");
    fbRoute = document.getElementById("fb-route");
    btnCloseFeedback = document.getElementById("btn-close-feedback");
    btnFbReplay = document.getElementById("btn-fb-replay");
    btnFbNext = document.getElementById("btn-fb-next");
    constructor(audio, actions) {
      this.audio = audio;
      this.actions = actions;
      this.bindEvents();
      this.updateMuteIcon();
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Begin Fieldwork";
    }
    hideTitle() {
      this.titleOverlay.classList.add("hidden");
      const uiRoot = document.getElementById("ui-root");
      uiRoot?.classList.remove("hud-hidden");
      if (window.innerHeight <= 460) {
        this.diagnosisPanel.classList.add("collapsed");
      }
    }
    syncState(save, scenario) {
      this.currentSave = save;
      this.currentScenario = scenario;
      this.hudScenarioName.textContent = scenario.title;
      this.hudScenarioEra.textContent = scenario.era;
      this.hudRp.textContent = String(save.researchPoints);
      this.hudStreak.textContent = `${save.streak}\xD7`;
      this.panelTitle.textContent = scenario.title;
      this.panelHearth.textContent = `Hearth: ${scenario.hearthName}`;
      this.panelBrief.textContent = scenario.brief;
      this.clearSelections();
      this.renderScenarioModal();
    }
    updateWaveBar(progress, year, phaseLabel) {
      this.timelineFill.style.width = `${Math.round(progress * 100)}%`;
      this.timelinePhase.textContent = phaseLabel;
      this.timelineYear.textContent = year < 0 ? `${Math.abs(year)} BCE` : `Year ${year}`;
    }
    setPlayButtonState(playing) {
      this.btnPlayPause.textContent = playing ? "\u23F8" : "\u25B6";
    }
    setSpeedButtonState(speed) {
      this.btnSpeed.textContent = `${speed}\xD7`;
      this.btnSpeed.classList.toggle("active", speed === 2);
    }
    showTooltip(tip) {
      if (!tip) {
        this.tooltipEl.classList.remove("visible");
        return;
      }
      this.ttKind.textContent = tip.kind;
      this.ttName.textContent = tip.name;
      this.ttNote.textContent = tip.note;
      if (tip.badge) {
        this.ttBadge.textContent = tip.badge;
        this.ttBadge.style.display = "inline-block";
      } else {
        this.ttBadge.style.display = "none";
      }
      this.tooltipEl.classList.add("visible");
      const pad = 16;
      const rect = this.tooltipEl.getBoundingClientRect();
      let x = tip.screenX + 16;
      let y = tip.screenY - rect.height - 12;
      if (x + rect.width + pad > window.innerWidth) {
        x = Math.max(pad, tip.screenX - rect.width - 16);
      }
      if (y < pad) {
        y = Math.min(window.innerHeight - rect.height - pad, tip.screenY + 18);
      }
      this.tooltipEl.style.left = `${Math.round(x)}px`;
      this.tooltipEl.style.top = `${Math.round(y)}px`;
    }
    showToast(message) {
      this.toastBanner.textContent = message;
      this.toastBanner.classList.add("show");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("show");
      }, 3200);
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.actions.onStartGame();
      });
      this.btnScenarios.addEventListener("click", () => {
        this.audio.playClick();
        this.renderScenarioModal();
        this.scenarioModal.classList.remove("hidden");
      });
      this.btnCloseScenarios.addEventListener("click", () => {
        this.audio.playClick();
        this.scenarioModal.classList.add("hidden");
      });
      this.scenarioModal.addEventListener("click", (e) => {
        if (e.target === this.scenarioModal) {
          this.scenarioModal.classList.add("hidden");
        }
      });
      this.btnTogglePanel.addEventListener("click", () => {
        this.audio.playClick();
        this.diagnosisPanel.classList.toggle("collapsed");
      });
      this.btnClosePanel.addEventListener("click", () => {
        this.audio.playClick();
        this.diagnosisPanel.classList.add("collapsed");
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      document.querySelectorAll("#mechanism-choices .choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playClick();
          const val = btn.dataset.mechanism;
          this.selectedMechanism = val;
          document.querySelectorAll("#mechanism-choices .choice-btn").forEach((b) => b.classList.toggle("selected", b === btn));
          this.step1Status.textContent = MECHANISM_META[val].label.replace(" Diffusion", "");
          this.updateSubmitEnabled();
        });
      });
      document.querySelectorAll("#barrier-choices .choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playClick();
          const val = btn.dataset.barrier;
          this.selectedBarrier = val;
          document.querySelectorAll("#barrier-choices .choice-btn").forEach((b) => b.classList.toggle("selected", b === btn));
          this.step2Status.textContent = BARRIER_META[val].label;
          this.updateSubmitEnabled();
        });
      });
      this.btnSubmit.addEventListener("click", () => {
        if (!this.selectedMechanism || !this.selectedBarrier) return;
        const result = this.actions.onSubmitPrediction(this.selectedMechanism, this.selectedBarrier);
        if (result) {
          this.showFeedbackModal(result);
        }
      });
      this.btnPlayPause.addEventListener("click", () => {
        this.audio.playClick();
        const playing = this.actions.onTogglePlay();
        this.setPlayButtonState(playing);
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.playClick();
        this.actions.onReplay();
        this.setPlayButtonState(true);
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.playClick();
        const speed = this.actions.onToggleSpeed();
        this.setSpeedButtonState(speed);
      });
      this.btnZoomIn.addEventListener("click", () => {
        this.audio.playClick();
        this.actions.onZoomIn();
      });
      this.btnZoomOut.addEventListener("click", () => {
        this.audio.playClick();
        this.actions.onZoomOut();
      });
      this.btnZoomReset.addEventListener("click", () => {
        this.audio.playClick();
        this.actions.onZoomReset();
      });
      this.btnCloseFeedback.addEventListener("click", () => {
        this.audio.playClick();
        this.feedbackModal.classList.add("hidden");
      });
      this.btnFbReplay.addEventListener("click", () => {
        this.audio.playClick();
        this.feedbackModal.classList.add("hidden");
        this.actions.onReplay();
        this.setPlayButtonState(true);
      });
      this.btnFbNext.addEventListener("click", () => {
        this.audio.playClick();
        this.feedbackModal.classList.add("hidden");
        this.renderScenarioModal();
        this.scenarioModal.classList.remove("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          if ((e.key === "Enter" || e.key === " ") && !this.btnStart.disabled) {
            e.preventDefault();
            this.btnStart.click();
          }
          return;
        }
        if (e.key === " ") {
          e.preventDefault();
          this.btnPlayPause.click();
        } else if (e.key === "r" || e.key === "R") {
          this.btnReplay.click();
        } else if (e.key === "m" || e.key === "M") {
          this.btnMute.click();
        } else if (e.key === "Escape") {
          this.scenarioModal.classList.add("hidden");
          this.feedbackModal.classList.add("hidden");
        }
      });
    }
    clearSelections() {
      this.selectedMechanism = null;
      this.selectedBarrier = null;
      document.querySelectorAll("#mechanism-choices .choice-btn, #barrier-choices .choice-btn").forEach((b) => b.classList.remove("selected"));
      this.step1Status.textContent = "Select one";
      this.step2Status.textContent = "Select one";
      this.updateSubmitEnabled();
    }
    updateSubmitEnabled() {
      this.btnSubmit.disabled = !(this.selectedMechanism && this.selectedBarrier);
    }
    updateMuteIcon() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    renderScenarioModal() {
      if (!this.currentSave) return;
      this.scenarioGrid.innerHTML = "";
      for (const sc of SCENARIOS) {
        const unlocked = this.currentSave.unlockedIds.includes(sc.id);
        const solved = this.currentSave.solvedIds.includes(sc.id);
        const isActive = sc.id === this.currentScenario.id;
        const card = document.createElement("div");
        card.className = `scenario-card${isActive ? " active" : ""}${unlocked ? "" : " locked"}`;
        const statusClass = solved ? "solved" : unlocked ? "open" : "locked";
        const statusText = solved ? "\u2713 Diagnosed" : unlocked ? "Open" : `${sc.unlockCost} RP`;
        card.innerHTML = `
        <div class="sc-top">
          <span class="sc-name">${sc.title}</span>
          <span class="sc-status ${statusClass}">${statusText}</span>
        </div>
        <div class="sc-meta"><strong>${sc.era}</strong> \xB7 ${sc.hearthName}</div>
        <div class="sc-meta">${sc.traitCategory}</div>
      `;
        if (unlocked) {
          card.addEventListener("click", () => {
            this.audio.playClick();
            this.scenarioModal.classList.add("hidden");
            this.actions.onSelectScenario(sc.id);
          });
        } else {
          const canAfford = this.currentSave.researchPoints >= sc.unlockCost;
          const unlockBtn = document.createElement("button");
          unlockBtn.className = "sc-unlock-btn";
          unlockBtn.disabled = !canAfford;
          unlockBtn.textContent = canAfford ? `Unlock Scenario (${sc.unlockCost} RP)` : `Need ${sc.unlockCost} RP`;
          unlockBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.actions.onUnlockScenario(sc.id)) {
              this.scenarioModal.classList.add("hidden");
            }
          });
          card.appendChild(unlockBtn);
        }
        this.scenarioGrid.appendChild(card);
      }
    }
    showFeedbackModal(result) {
      const sc = getScenarioById(result.scenarioId);
      this.fbTitle.textContent = `Field Report: ${sc.title}`;
      this.fbBanner.classList.remove("success", "partial", "miss");
      if (result.fullyCorrect) {
        this.fbBanner.classList.add("success");
        this.fbVerdict.textContent = result.streak > 1 ? `Spot-On Diagnosis! (${result.streak}\xD7 Streak)` : "Spot-On Diagnosis!";
        this.fbPoints.textContent = `+${result.pointsAwarded} RP`;
      } else if (result.mechanismCorrect || result.barrierCorrect) {
        this.fbBanner.classList.add("partial");
        this.fbVerdict.textContent = result.mechanismCorrect ? "Mechanism Correct \u2014 Check the Barrier!" : "Barrier Correct \u2014 Check the Mechanism!";
        this.fbPoints.textContent = `+${result.pointsAwarded} RP`;
      } else {
        this.fbBanner.classList.add("miss");
        this.fbVerdict.textContent = "Re-Examine the Wave Pattern";
        this.fbPoints.textContent = "+0 RP";
      }
      const bonusLine = result.fullyCorrect && (result.speedBonus > 0 || result.streakMultiplier > 1) ? `<p style="margin:0 0 10px;color:#8d5114;font-weight:700;">Speed Bonus: +${result.speedBonus} RP \xB7 Streak Multiplier: ${result.streakMultiplier.toFixed(1)}\xD7</p>` : "";
      this.fbBody.innerHTML = `
      ${bonusLine}
      <p style="margin:0 0 8px;"><strong>Mechanism:</strong> ${sc.explanation.mechanismText}</p>
      <p style="margin:0;"><strong>Barrier Effect:</strong> ${sc.explanation.barrierText}</p>
    `;
      if (result.revealedRoute) {
        this.fbRoute.style.display = "block";
        this.fbRoute.innerHTML = `<strong>\u2726 Hidden Historical Trade Route Revealed:</strong> ${result.revealedRoute.name} \u2014 ${result.revealedRoute.note}`;
      } else {
        this.fbRoute.style.display = "none";
      }
      this.btnFbNext.textContent = result.newlyAffordableIds.length > 0 ? "Unlock New Scenario \u2192" : "Scenario Atlas \u2192";
      this.feedbackModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new GameAudio();
    void audio.preload();
    let save = structuredClone(DEFAULT_SAVE);
    try {
      save = await hydrateProgress();
    } catch {
      save = structuredClone(DEFAULT_SAVE);
    }
    let screen = "title";
    let activeScenario = getScenarioById(save.activeScenarioId);
    let observationStartMs = performance.now();
    const mapScene = new MapScene();
    let hud;
    const selectScenario = (id) => {
      if (!save.unlockedIds.includes(id)) return false;
      activeScenario = getScenarioById(id);
      save.activeScenarioId = activeScenario.id;
      observationStartMs = performance.now();
      mapScene.setRevealedRoutes(save.revealedRouteIds);
      mapScene.loadScenario(activeScenario.id, true);
      hud.syncState(save, activeScenario);
      hud.setPlayButtonState(true);
      void persistProgress(save);
      return true;
    };
    const unlockScenario = (id) => {
      const target = getScenarioById(id);
      if (save.unlockedIds.includes(target.id)) return true;
      if (save.researchPoints < target.unlockCost) return false;
      save.researchPoints -= target.unlockCost;
      save.unlockedIds.push(target.id);
      audio.playUnlock();
      hud.showToast(`Unlocked: ${target.title}!`);
      selectScenario(target.id);
      return true;
    };
    const submitPrediction = (mechanism, barrier) => {
      const mechOk = mechanism === activeScenario.mechanism;
      const barOk = barrier === activeScenario.barrier;
      const fullyCorrect = mechOk && barOk;
      let pointsAwarded = 0;
      let speedBonus = 0;
      let streakMultiplier = 1;
      let revealedRoute = null;
      const elapsedSec = (performance.now() - observationStartMs) / 1e3;
      const alreadySolved = save.solvedIds.includes(activeScenario.id);
      if (fullyCorrect) {
        save.streak += 1;
        save.bestStreak = Math.max(save.bestStreak, save.streak);
        streakMultiplier = Math.min(2.5, 1 + (save.streak - 1) * 0.5);
        speedBonus = elapsedSec < 18 ? 45 : elapsedSec < 32 ? 25 : 10;
        const basePoints = alreadySolved ? 40 : 100;
        pointsAwarded = Math.round((basePoints + speedBonus) * streakMultiplier);
        save.researchPoints += pointsAwarded;
        save.highScore = Math.max(save.highScore, save.researchPoints);
        if (!alreadySolved) {
          save.solvedIds.push(activeScenario.id);
        }
        if (!save.revealedRouteIds.includes(activeScenario.id)) {
          save.revealedRouteIds.push(activeScenario.id);
          revealedRoute = activeScenario.hiddenRoute;
          mapScene.setRevealedRoutes(save.revealedRouteIds);
        }
        audio.playCorrect();
      } else {
        save.streak = 0;
        if (mechOk || barOk) {
          pointsAwarded = alreadySolved ? 10 : 25;
          save.researchPoints += pointsAwarded;
          save.highScore = Math.max(save.highScore, save.researchPoints);
        }
        audio.playWrong();
      }
      const newlyAffordableIds = SCENARIOS.filter(
        (s) => !save.unlockedIds.includes(s.id) && save.researchPoints >= s.unlockCost
      ).map((s) => s.id);
      hud.syncState(save, activeScenario);
      void persistProgress(save);
      return {
        scenarioId: activeScenario.id,
        mechanismCorrect: mechOk,
        barrierCorrect: barOk,
        fullyCorrect,
        pointsAwarded,
        speedBonus,
        streakMultiplier,
        streak: save.streak,
        revealedRoute,
        newlyAffordableIds
      };
    };
    hud = new HudController(audio, {
      onStartGame: () => {
        screen = "playing";
        hud.hideTitle();
        observationStartMs = performance.now();
        mapScene.setRevealedRoutes(save.revealedRouteIds);
        mapScene.setTitleMode(false);
        hud.syncState(save, activeScenario);
        hud.setPlayButtonState(true);
      },
      onSelectScenario: (id) => {
        selectScenario(id);
      },
      onUnlockScenario: (id) => unlockScenario(id),
      onSubmitPrediction: (m, b) => submitPrediction(m, b),
      onTogglePlay: () => {
        const next = !mapScene.isPlaying();
        if (next && mapScene.getWaveProgress() >= 0.99) {
          mapScene.replayWave();
          return true;
        }
        mapScene.setPlaying(next);
        return next;
      },
      onReplay: () => {
        mapScene.replayWave();
      },
      onToggleSpeed: () => {
        const next = mapScene.getSpeed() === 1 ? 2 : 1;
        mapScene.setSpeed(next);
        return next;
      },
      onZoomIn: () => mapScene.zoomBy(1.22),
      onZoomOut: () => mapScene.zoomBy(0.82),
      onZoomReset: () => mapScene.focusScenarioCamera(true)
    });
    mapScene.configure(audio, {
      onReady: () => {
        mapScene.setRevealedRoutes(save.revealedRouteIds);
        mapScene.loadScenario(activeScenario.id, false);
        hud.syncState(save, activeScenario);
        hud.setSceneReady();
      },
      onWaveUpdate: (progress, year, phaseLabel) => {
        hud.updateWaveBar(progress, year, phaseLabel);
        if (progress >= 1) {
          hud.setPlayButtonState(false);
        }
      },
      onTooltip: (tip) => {
        hud.showTooltip(tip);
      },
      onBarrierTwist: (msg) => {
        hud.showToast(msg);
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#233338",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [mapScene]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    bindAutoSave(() => ({ ...save }));
    window.game = {
      get state() {
        return {
          screen,
          score: save.researchPoints,
          lives: 3,
          researchPoints: save.researchPoints,
          streak: save.streak,
          scenarioId: activeScenario.id,
          waveProgress: Number(mapScene.getWaveProgress().toFixed(3)),
          playing: mapScene.isPlaying(),
          speed: mapScene.getSpeed(),
          solvedCount: save.solvedIds.length,
          unlockedCount: save.unlockedIds.length,
          player: mapScene.getCameraSnapshot()
        };
      },
      sim(seconds) {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(step, remaining);
          mapScene.stepWave(dt);
          remaining -= dt;
        }
      },
      pause() {
        mapScene.setPlaying(false);
        hud.setPlayButtonState(false);
      },
      resume() {
        mapScene.setPlaying(true);
        hud.setPlayButtonState(true);
      },
      selectScenario,
      submitPrediction
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXh1U3d3US9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9kYXRhL3NjZW5hcmlvcy50cyIsICIuLi9zcmMvc2NlbmVzL01hcFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJhcnJpZXJUeXBlLCBEaWZmdXNpb25UeXBlLCBIaWRkZW5UcmFkZVJvdXRlLCBQcmVkaWN0aW9uUmVzdWx0LCBTYXZlU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFNDRU5BUklPUywgZ2V0U2NlbmFyaW9CeUlkIH0gZnJvbSAnLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBNYXBTY2VuZSB9IGZyb20gJy4vc2NlbmVzL01hcFNjZW5lJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIGJpbmRBdXRvU2F2ZSwgaHlkcmF0ZVByb2dyZXNzLCBwZXJzaXN0UHJvZ3Jlc3MgfSBmcm9tICcuL3N5c3RlbXMvc3RvcmFnZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB3aXRoIGZhbGxiYWNrIHNlcmlmXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCBzYXZlOiBTYXZlU3RhdGUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgdHJ5IHtcbiAgICBzYXZlID0gYXdhaXQgaHlkcmF0ZVByb2dyZXNzKCk7XG4gIH0gY2F0Y2gge1xuICAgIHNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuXG4gIGxldCBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgbGV0IGFjdGl2ZVNjZW5hcmlvID0gZ2V0U2NlbmFyaW9CeUlkKHNhdmUuYWN0aXZlU2NlbmFyaW9JZCk7XG4gIGxldCBvYnNlcnZhdGlvblN0YXJ0TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcblxuICBjb25zdCBtYXBTY2VuZSA9IG5ldyBNYXBTY2VuZSgpO1xuICBsZXQgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICBjb25zdCBzZWxlY3RTY2VuYXJpbyA9IChpZDogc3RyaW5nKTogYm9vbGVhbiA9PiB7XG4gICAgaWYgKCFzYXZlLnVubG9ja2VkSWRzLmluY2x1ZGVzKGlkKSkgcmV0dXJuIGZhbHNlO1xuICAgIGFjdGl2ZVNjZW5hcmlvID0gZ2V0U2NlbmFyaW9CeUlkKGlkKTtcbiAgICBzYXZlLmFjdGl2ZVNjZW5hcmlvSWQgPSBhY3RpdmVTY2VuYXJpby5pZDtcbiAgICBvYnNlcnZhdGlvblN0YXJ0TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBtYXBTY2VuZS5zZXRSZXZlYWxlZFJvdXRlcyhzYXZlLnJldmVhbGVkUm91dGVJZHMpO1xuICAgIG1hcFNjZW5lLmxvYWRTY2VuYXJpbyhhY3RpdmVTY2VuYXJpby5pZCwgdHJ1ZSk7XG4gICAgaHVkLnN5bmNTdGF0ZShzYXZlLCBhY3RpdmVTY2VuYXJpbyk7XG4gICAgaHVkLnNldFBsYXlCdXR0b25TdGF0ZSh0cnVlKTtcbiAgICB2b2lkIHBlcnNpc3RQcm9ncmVzcyhzYXZlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfTtcblxuICBjb25zdCB1bmxvY2tTY2VuYXJpbyA9IChpZDogc3RyaW5nKTogYm9vbGVhbiA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gZ2V0U2NlbmFyaW9CeUlkKGlkKTtcbiAgICBpZiAoc2F2ZS51bmxvY2tlZElkcy5pbmNsdWRlcyh0YXJnZXQuaWQpKSByZXR1cm4gdHJ1ZTtcbiAgICBpZiAoc2F2ZS5yZXNlYXJjaFBvaW50cyA8IHRhcmdldC51bmxvY2tDb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICBzYXZlLnJlc2VhcmNoUG9pbnRzIC09IHRhcmdldC51bmxvY2tDb3N0O1xuICAgIHNhdmUudW5sb2NrZWRJZHMucHVzaCh0YXJnZXQuaWQpO1xuICAgIGF1ZGlvLnBsYXlVbmxvY2soKTtcbiAgICBodWQuc2hvd1RvYXN0KGBVbmxvY2tlZDogJHt0YXJnZXQudGl0bGV9IWApO1xuICAgIHNlbGVjdFNjZW5hcmlvKHRhcmdldC5pZCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH07XG5cbiAgY29uc3Qgc3VibWl0UHJlZGljdGlvbiA9IChcbiAgICBtZWNoYW5pc206IERpZmZ1c2lvblR5cGUsXG4gICAgYmFycmllcjogQmFycmllclR5cGVcbiAgKTogUHJlZGljdGlvblJlc3VsdCB8IG51bGwgPT4ge1xuICAgIGNvbnN0IG1lY2hPayA9IG1lY2hhbmlzbSA9PT0gYWN0aXZlU2NlbmFyaW8ubWVjaGFuaXNtO1xuICAgIGNvbnN0IGJhck9rID0gYmFycmllciA9PT0gYWN0aXZlU2NlbmFyaW8uYmFycmllcjtcbiAgICBjb25zdCBmdWxseUNvcnJlY3QgPSBtZWNoT2sgJiYgYmFyT2s7XG5cbiAgICBsZXQgcG9pbnRzQXdhcmRlZCA9IDA7XG4gICAgbGV0IHNwZWVkQm9udXMgPSAwO1xuICAgIGxldCBzdHJlYWtNdWx0aXBsaWVyID0gMTtcbiAgICBsZXQgcmV2ZWFsZWRSb3V0ZTogSGlkZGVuVHJhZGVSb3V0ZSB8IG51bGwgPSBudWxsO1xuXG4gICAgY29uc3QgZWxhcHNlZFNlYyA9IChwZXJmb3JtYW5jZS5ub3coKSAtIG9ic2VydmF0aW9uU3RhcnRNcykgLyAxMDAwO1xuICAgIGNvbnN0IGFscmVhZHlTb2x2ZWQgPSBzYXZlLnNvbHZlZElkcy5pbmNsdWRlcyhhY3RpdmVTY2VuYXJpby5pZCk7XG5cbiAgICBpZiAoZnVsbHlDb3JyZWN0KSB7XG4gICAgICBzYXZlLnN0cmVhayArPSAxO1xuICAgICAgc2F2ZS5iZXN0U3RyZWFrID0gTWF0aC5tYXgoc2F2ZS5iZXN0U3RyZWFrLCBzYXZlLnN0cmVhayk7XG4gICAgICBzdHJlYWtNdWx0aXBsaWVyID0gTWF0aC5taW4oMi41LCAxICsgKHNhdmUuc3RyZWFrIC0gMSkgKiAwLjUpO1xuICAgICAgc3BlZWRCb251cyA9IGVsYXBzZWRTZWMgPCAxOCA/IDQ1IDogZWxhcHNlZFNlYyA8IDMyID8gMjUgOiAxMDtcbiAgICAgIGNvbnN0IGJhc2VQb2ludHMgPSBhbHJlYWR5U29sdmVkID8gNDAgOiAxMDA7XG4gICAgICBwb2ludHNBd2FyZGVkID0gTWF0aC5yb3VuZCgoYmFzZVBvaW50cyArIHNwZWVkQm9udXMpICogc3RyZWFrTXVsdGlwbGllcik7XG4gICAgICBzYXZlLnJlc2VhcmNoUG9pbnRzICs9IHBvaW50c0F3YXJkZWQ7XG4gICAgICBzYXZlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHNhdmUuaGlnaFNjb3JlLCBzYXZlLnJlc2VhcmNoUG9pbnRzKTtcblxuICAgICAgaWYgKCFhbHJlYWR5U29sdmVkKSB7XG4gICAgICAgIHNhdmUuc29sdmVkSWRzLnB1c2goYWN0aXZlU2NlbmFyaW8uaWQpO1xuICAgICAgfVxuICAgICAgaWYgKCFzYXZlLnJldmVhbGVkUm91dGVJZHMuaW5jbHVkZXMoYWN0aXZlU2NlbmFyaW8uaWQpKSB7XG4gICAgICAgIHNhdmUucmV2ZWFsZWRSb3V0ZUlkcy5wdXNoKGFjdGl2ZVNjZW5hcmlvLmlkKTtcbiAgICAgICAgcmV2ZWFsZWRSb3V0ZSA9IGFjdGl2ZVNjZW5hcmlvLmhpZGRlblJvdXRlO1xuICAgICAgICBtYXBTY2VuZS5zZXRSZXZlYWxlZFJvdXRlcyhzYXZlLnJldmVhbGVkUm91dGVJZHMpO1xuICAgICAgfVxuICAgICAgYXVkaW8ucGxheUNvcnJlY3QoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc2F2ZS5zdHJlYWsgPSAwO1xuICAgICAgaWYgKG1lY2hPayB8fCBiYXJPaykge1xuICAgICAgICBwb2ludHNBd2FyZGVkID0gYWxyZWFkeVNvbHZlZCA/IDEwIDogMjU7XG4gICAgICAgIHNhdmUucmVzZWFyY2hQb2ludHMgKz0gcG9pbnRzQXdhcmRlZDtcbiAgICAgICAgc2F2ZS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlLmhpZ2hTY29yZSwgc2F2ZS5yZXNlYXJjaFBvaW50cyk7XG4gICAgICB9XG4gICAgICBhdWRpby5wbGF5V3JvbmcoKTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXdseUFmZm9yZGFibGVJZHMgPSBTQ0VOQVJJT1MuZmlsdGVyKFxuICAgICAgKHMpID0+ICFzYXZlLnVubG9ja2VkSWRzLmluY2x1ZGVzKHMuaWQpICYmIHNhdmUucmVzZWFyY2hQb2ludHMgPj0gcy51bmxvY2tDb3N0XG4gICAgKS5tYXAoKHMpID0+IHMuaWQpO1xuXG4gICAgaHVkLnN5bmNTdGF0ZShzYXZlLCBhY3RpdmVTY2VuYXJpbyk7XG4gICAgdm9pZCBwZXJzaXN0UHJvZ3Jlc3Moc2F2ZSk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NlbmFyaW9JZDogYWN0aXZlU2NlbmFyaW8uaWQsXG4gICAgICBtZWNoYW5pc21Db3JyZWN0OiBtZWNoT2ssXG4gICAgICBiYXJyaWVyQ29ycmVjdDogYmFyT2ssXG4gICAgICBmdWxseUNvcnJlY3QsXG4gICAgICBwb2ludHNBd2FyZGVkLFxuICAgICAgc3BlZWRCb251cyxcbiAgICAgIHN0cmVha011bHRpcGxpZXIsXG4gICAgICBzdHJlYWs6IHNhdmUuc3RyZWFrLFxuICAgICAgcmV2ZWFsZWRSb3V0ZSxcbiAgICAgIG5ld2x5QWZmb3JkYWJsZUlkcyxcbiAgICB9O1xuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGF1ZGlvLCB7XG4gICAgb25TdGFydEdhbWU6ICgpID0+IHtcbiAgICAgIHNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIGh1ZC5oaWRlVGl0bGUoKTtcbiAgICAgIG9ic2VydmF0aW9uU3RhcnRNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgbWFwU2NlbmUuc2V0UmV2ZWFsZWRSb3V0ZXMoc2F2ZS5yZXZlYWxlZFJvdXRlSWRzKTtcbiAgICAgIG1hcFNjZW5lLnNldFRpdGxlTW9kZShmYWxzZSk7XG4gICAgICBodWQuc3luY1N0YXRlKHNhdmUsIGFjdGl2ZVNjZW5hcmlvKTtcbiAgICAgIGh1ZC5zZXRQbGF5QnV0dG9uU3RhdGUodHJ1ZSk7XG4gICAgfSxcbiAgICBvblNlbGVjdFNjZW5hcmlvOiAoaWQpID0+IHtcbiAgICAgIHNlbGVjdFNjZW5hcmlvKGlkKTtcbiAgICB9LFxuICAgIG9uVW5sb2NrU2NlbmFyaW86IChpZCkgPT4gdW5sb2NrU2NlbmFyaW8oaWQpLFxuICAgIG9uU3VibWl0UHJlZGljdGlvbjogKG0sIGIpID0+IHN1Ym1pdFByZWRpY3Rpb24obSwgYiksXG4gICAgb25Ub2dnbGVQbGF5OiAoKSA9PiB7XG4gICAgICBjb25zdCBuZXh0ID0gIW1hcFNjZW5lLmlzUGxheWluZygpO1xuICAgICAgaWYgKG5leHQgJiYgbWFwU2NlbmUuZ2V0V2F2ZVByb2dyZXNzKCkgPj0gMC45OSkge1xuICAgICAgICBtYXBTY2VuZS5yZXBsYXlXYXZlKCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgICAgbWFwU2NlbmUuc2V0UGxheWluZyhuZXh0KTtcbiAgICAgIHJldHVybiBuZXh0O1xuICAgIH0sXG4gICAgb25SZXBsYXk6ICgpID0+IHtcbiAgICAgIG1hcFNjZW5lLnJlcGxheVdhdmUoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlU3BlZWQ6ICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQ6IDEgfCAyID0gbWFwU2NlbmUuZ2V0U3BlZWQoKSA9PT0gMSA/IDIgOiAxO1xuICAgICAgbWFwU2NlbmUuc2V0U3BlZWQobmV4dCk7XG4gICAgICByZXR1cm4gbmV4dDtcbiAgICB9LFxuICAgIG9uWm9vbUluOiAoKSA9PiBtYXBTY2VuZS56b29tQnkoMS4yMiksXG4gICAgb25ab29tT3V0OiAoKSA9PiBtYXBTY2VuZS56b29tQnkoMC44MiksXG4gICAgb25ab29tUmVzZXQ6ICgpID0+IG1hcFNjZW5lLmZvY3VzU2NlbmFyaW9DYW1lcmEodHJ1ZSksXG4gIH0pO1xuXG4gIG1hcFNjZW5lLmNvbmZpZ3VyZShhdWRpbywge1xuICAgIG9uUmVhZHk6ICgpID0+IHtcbiAgICAgIG1hcFNjZW5lLnNldFJldmVhbGVkUm91dGVzKHNhdmUucmV2ZWFsZWRSb3V0ZUlkcyk7XG4gICAgICBtYXBTY2VuZS5sb2FkU2NlbmFyaW8oYWN0aXZlU2NlbmFyaW8uaWQsIGZhbHNlKTtcbiAgICAgIGh1ZC5zeW5jU3RhdGUoc2F2ZSwgYWN0aXZlU2NlbmFyaW8pO1xuICAgICAgaHVkLnNldFNjZW5lUmVhZHkoKTtcbiAgICB9LFxuICAgIG9uV2F2ZVVwZGF0ZTogKHByb2dyZXNzLCB5ZWFyLCBwaGFzZUxhYmVsKSA9PiB7XG4gICAgICBodWQudXBkYXRlV2F2ZUJhcihwcm9ncmVzcywgeWVhciwgcGhhc2VMYWJlbCk7XG4gICAgICBpZiAocHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICBodWQuc2V0UGxheUJ1dHRvblN0YXRlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uVG9vbHRpcDogKHRpcCkgPT4ge1xuICAgICAgaHVkLnNob3dUb29sdGlwKHRpcCk7XG4gICAgfSxcbiAgICBvbkJhcnJpZXJUd2lzdDogKG1zZykgPT4ge1xuICAgICAgaHVkLnNob3dUb2FzdChtc2cpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzIzMzMzOCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFttYXBTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIFJlZ2lzdGVyIHBlcmlvZGljIC8gdGFiLWNsb3NlIGF1dG8tc2F2ZVxuICBiaW5kQXV0b1NhdmUoKCkgPT4gKHsgLi4uc2F2ZSB9KSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGRlYnVnZ2luZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzYXZlLnJlc2VhcmNoUG9pbnRzLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgcmVzZWFyY2hQb2ludHM6IHNhdmUucmVzZWFyY2hQb2ludHMsXG4gICAgICAgIHN0cmVhazogc2F2ZS5zdHJlYWssXG4gICAgICAgIHNjZW5hcmlvSWQ6IGFjdGl2ZVNjZW5hcmlvLmlkLFxuICAgICAgICB3YXZlUHJvZ3Jlc3M6IE51bWJlcihtYXBTY2VuZS5nZXRXYXZlUHJvZ3Jlc3MoKS50b0ZpeGVkKDMpKSxcbiAgICAgICAgcGxheWluZzogbWFwU2NlbmUuaXNQbGF5aW5nKCksXG4gICAgICAgIHNwZWVkOiBtYXBTY2VuZS5nZXRTcGVlZCgpLFxuICAgICAgICBzb2x2ZWRDb3VudDogc2F2ZS5zb2x2ZWRJZHMubGVuZ3RoLFxuICAgICAgICB1bmxvY2tlZENvdW50OiBzYXZlLnVubG9ja2VkSWRzLmxlbmd0aCxcbiAgICAgICAgcGxheWVyOiBtYXBTY2VuZS5nZXRDYW1lcmFTbmFwc2hvdCgpLFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICAgIG1hcFNjZW5lLnN0ZXBXYXZlKGR0KTtcbiAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBtYXBTY2VuZS5zZXRQbGF5aW5nKGZhbHNlKTtcbiAgICAgIGh1ZC5zZXRQbGF5QnV0dG9uU3RhdGUoZmFsc2UpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgbWFwU2NlbmUuc2V0UGxheWluZyh0cnVlKTtcbiAgICAgIGh1ZC5zZXRQbGF5QnV0dG9uU3RhdGUodHJ1ZSk7XG4gICAgfSxcbiAgICBzZWxlY3RTY2VuYXJpbyxcbiAgICBzdWJtaXRQcmVkaWN0aW9uLFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCB7IERpZmZ1c2lvblR5cGUsIEJhcnJpZXJUeXBlLCBTY2VuYXJpb0NvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1FQ0hBTklTTV9NRVRBOiBSZWNvcmQ8XG4gIERpZmZ1c2lvblR5cGUsXG4gIHsgbGFiZWw6IHN0cmluZzsgY29sb3JIZXg6IHN0cmluZzsgY29sb3JOdW06IG51bWJlcjsgc2hvcnREZXNjOiBzdHJpbmcgfVxuPiA9IHtcbiAgaGllcmFyY2hpY2FsOiB7XG4gICAgbGFiZWw6ICdIaWVyYXJjaGljYWwgRGlmZnVzaW9uJyxcbiAgICBjb2xvckhleDogJyMzYjViZGInLFxuICAgIGNvbG9yTnVtOiAweDNiNWJkYixcbiAgICBzaG9ydERlc2M6ICdKdW1wcyB0byBtYWpvciB1cmJhbiBodWJzIGZpcnN0LCB0aGVuIHRyaWNrbGVzIHRvIG5lYXJieSB0b3ducy4nLFxuICB9LFxuICBjb250YWdpb3VzOiB7XG4gICAgbGFiZWw6ICdDb250YWdpb3VzIERpZmZ1c2lvbicsXG4gICAgY29sb3JIZXg6ICcjZDk0ODBmJyxcbiAgICBjb2xvck51bTogMHhkOTQ4MGYsXG4gICAgc2hvcnREZXNjOiAnU3ByZWFkcyByYXBpZGx5IG5laWdoYm9yLXRvLW5laWdoYm9yIGFjcm9zcyBjb250aWd1b3VzIGJvcmRlcnMuJyxcbiAgfSxcbiAgcmVsb2NhdGlvbjoge1xuICAgIGxhYmVsOiAnUmVsb2NhdGlvbiBEaWZmdXNpb24nLFxuICAgIGNvbG9ySGV4OiAnIzBjYTY3OCcsXG4gICAgY29sb3JOdW06IDB4MGNhNjc4LFxuICAgIHNob3J0RGVzYzogJ0NhcnJpZWQgYnkgbWlncmFudHMgYWNyb3NzIGxvbmcgZGlzdGFuY2VzIHRvIGRpc3RhbnQgZW5jbGF2ZXMuJyxcbiAgfSxcbiAgc3RpbXVsdXM6IHtcbiAgICBsYWJlbDogJ1N0aW11bHVzIERpZmZ1c2lvbicsXG4gICAgY29sb3JIZXg6ICcjNzk1MGYyJyxcbiAgICBjb2xvck51bTogMHg3OTUwZjIsXG4gICAgc2hvcnREZXNjOiAnVW5kZXJseWluZyBpZGVhIHNwcmVhZHMsIHRoZW4gbXV0YXRlcyBpbnRvIGEgbG9jYWwgaHlicmlkIGZvcm0uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBCQVJSSUVSX01FVEE6IFJlY29yZDxcbiAgQmFycmllclR5cGUsXG4gIHsgbGFiZWw6IHN0cmluZzsgaWNvbjogc3RyaW5nOyBjb2xvck51bTogbnVtYmVyOyBjb2xvckhleDogc3RyaW5nIH1cbj4gPSB7XG4gIG1vdW50YWluOiB7XG4gICAgbGFiZWw6ICdNb3VudGFpbiBSYW5nZScsXG4gICAgaWNvbjogJ1x1MjZGMCcsXG4gICAgY29sb3JOdW06IDB4NmI0ZjM1LFxuICAgIGNvbG9ySGV4OiAnIzZiNGYzNScsXG4gIH0sXG4gIGxhbmd1YWdlOiB7XG4gICAgbGFiZWw6ICdMYW5ndWFnZSBCb3VuZGFyeScsXG4gICAgaWNvbjogJ1x1RDgzRFx1RERFMycsXG4gICAgY29sb3JOdW06IDB4YzkyYTJhLFxuICAgIGNvbG9ySGV4OiAnI2M5MmEyYScsXG4gIH0sXG4gIHBvbGljeToge1xuICAgIGxhYmVsOiAnUG9saWN5IEJvcmRlcicsXG4gICAgaWNvbjogJ1x1MjY5NicsXG4gICAgY29sb3JOdW06IDB4ODYyZTljLFxuICAgIGNvbG9ySGV4OiAnIzg2MmU5YycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgSFlCUklEX0NPTE9SX05VTSA9IDB4ZDYzMzZjO1xuZXhwb3J0IGNvbnN0IEhZQlJJRF9DT0xPUl9IRVggPSAnI2Q2MzM2Yyc7XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2NvZmZlZWhvdXNlcycsXG4gICAgdGl0bGU6ICdDb2ZmZWVob3VzZSBDdWx0dXJlJyxcbiAgICBlcmE6ICcxNTAwXHUyMDEzMTcwMCcsXG4gICAgc3RhcnRZZWFyOiAxNTAwLFxuICAgIGVuZFllYXI6IDE3MDAsXG4gICAgaGVhcnRoTmFtZTogJ01vY2hhLCBBcmFiaWFuIFBlbmluc3VsYScsXG4gICAgdHJhaXRDYXRlZ29yeTogJ0N1aXNpbmUgJiBTb2NpYWwgSW5zdGl0dXRpb24nLFxuICAgIGJyaWVmOlxuICAgICAgJ0JyZXdlZCBjb2ZmZWVob3VzZXMgbGVhcCBmcm9tIFJlZCBTZWEgcG9ydHMgc3RyYWlnaHQgdG8gaW1wZXJpYWwgY2FwaXRhbHNcdTIwMTRDYWlybywgSXN0YW5idWwsIFZlbmljZSwgYW5kIExvbmRvblx1MjAxNGJlZm9yZSB0cmlja2xpbmcgb3V0IHRvIHJlZ2lvbmFsIG1hcmtldCB0b3ducy4nLFxuICAgIG1lY2hhbmlzbTogJ2hpZXJhcmNoaWNhbCcsXG4gICAgYmFycmllcjogJ3BvbGljeScsXG4gICAgdW5sb2NrQ29zdDogMCxcbiAgICBkdXJhdGlvbjogMTIsXG4gICAgZm9jdXM6IHsgdTogMC41NiwgdjogMC4zOSwgem9vbTogMS40NSB9LFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW9jaGEnLFxuICAgICAgICBuYW1lOiAnTW9jaGEgKEhlYXJ0aCknLFxuICAgICAgICB1OiAwLjYzMixcbiAgICAgICAgdjogMC41MTUsXG4gICAgICAgIHRpZXI6ICdoZWFydGgnLFxuICAgICAgICBhcnJpdmVBdDogMC4yLFxuICAgICAgICBub3RlOiAnUmVkIFNlYSBwb3J0IGhlYXJ0aCB3aGVyZSByb2FzdGVkIGNvZmZlZWhvdXNlIGdhdGhlcmluZ3MgZmlyc3QgZmxvdXJpc2hlZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYWlybycsXG4gICAgICAgIG5hbWU6ICdDYWlybycsXG4gICAgICAgIHU6IDAuNTkyLFxuICAgICAgICB2OiAwLjQzNSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiAxLjgsXG4gICAgICAgIGZyb21JZDogJ21vY2hhJyxcbiAgICAgICAgbm90ZTogJ01ham9yIHNjaG9sYXJseSBtZXRyb3BvbGlzOyBhZG9wdGVkIGNvZmZlZWhvdXNlcyBlYXJseSBhbG9uZyBSZWQgU2VhIHRyYWRlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2lzdGFuYnVsJyxcbiAgICAgICAgbmFtZTogJ0lzdGFuYnVsJyxcbiAgICAgICAgdTogMC41ODgsXG4gICAgICAgIHY6IDAuMzY4LFxuICAgICAgICB0aWVyOiAnaHViJyxcbiAgICAgICAgYXJyaXZlQXQ6IDMuNCxcbiAgICAgICAgZnJvbUlkOiAnY2Fpcm8nLFxuICAgICAgICBub3RlOiAnSW1wZXJpYWwgY2FwaXRhbCB3aGVyZSBncmFuZCBjb2ZmZWVob3VzZXMgYmVjYW1lIGh1YnMgb2YgZGViYXRlIGFuZCBwb2V0cnkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndmVuaWNlJyxcbiAgICAgICAgbmFtZTogJ1ZlbmljZScsXG4gICAgICAgIHU6IDAuNTM4LFxuICAgICAgICB2OiAwLjMzOCxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA1LjIsXG4gICAgICAgIGZyb21JZDogJ2lzdGFuYnVsJyxcbiAgICAgICAgbm90ZTogJ01hcml0aW1lIHRyYWRlIHJlcHVibGljOyBmaXJzdCBFdXJvcGVhbiBtZXRyb3BvbGlzIHRvIGVtYnJhY2UgY29mZmVlaG91c2VzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xvbmRvbicsXG4gICAgICAgIG5hbWU6ICdMb25kb24nLFxuICAgICAgICB1OiAwLjQ5LFxuICAgICAgICB2OiAwLjI4NSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA2LjgsXG4gICAgICAgIGZyb21JZDogJ3ZlbmljZScsXG4gICAgICAgIGxhYmVsUG9zOiAncmlnaHQnLFxuICAgICAgICBub3RlOiAnR2xvYmFsIGZpbmFuY2lhbCBodWI7IHBlbm55IHVuaXZlcnNpdGllcyBzcHJhbmcgdXAgZGVzcGl0ZSByb3lhbCBzdXNwaWNpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGFyaXMnLFxuICAgICAgICBuYW1lOiAnUGFyaXMnLFxuICAgICAgICB1OiAwLjUwMixcbiAgICAgICAgdjogMC4zMTUsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogNy40LFxuICAgICAgICBmcm9tSWQ6ICd2ZW5pY2UnLFxuICAgICAgICBsYWJlbFBvczogJ2xlZnQnLFxuICAgICAgICBub3RlOiAnTGl0ZXJhcnkgc2Fsb25zIGFuZCBib3VsZXZhcmQgY2FmXHUwMEU5cyB0cmFuc2Zvcm1lZCB1cmJhbiBwdWJsaWMgbGlmZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhbGVwcG8nLFxuICAgICAgICBuYW1lOiAnQWxlcHBvJyxcbiAgICAgICAgdTogMC42MTYsXG4gICAgICAgIHY6IDAuNDAyLFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiA4LjYsXG4gICAgICAgIGZyb21JZDogJ2NhaXJvJyxcbiAgICAgICAgbGFiZWxQb3M6ICdyaWdodCcsXG4gICAgICAgIG5vdGU6ICdSZWdpb25hbCBjYXJhdmFuIHRvd24gcmVjZWl2aW5nIHRoZSB0cmVuZCBhZnRlciBtYWpvciBpbXBlcmlhbCBodWJzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RoZXNzYWxvbmlraScsXG4gICAgICAgIG5hbWU6ICdUaGVzc2Fsb25pa2knLFxuICAgICAgICB1OiAwLjU3MSxcbiAgICAgICAgdjogMC4zNzIsXG4gICAgICAgIHRpZXI6ICd0b3duJyxcbiAgICAgICAgYXJyaXZlQXQ6IDkuMixcbiAgICAgICAgZnJvbUlkOiAnaXN0YW5idWwnLFxuICAgICAgICBsYWJlbFBvczogJ2Fib3ZlJyxcbiAgICAgICAgbm90ZTogJ1Byb3ZpbmNpYWwgcG9ydCB0b3duIGFkb3B0aW5nIGNvZmZlZWhvdXNlcyBmcm9tIHRoZSBuZWFyYnkgY2FwaXRhbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdveGZvcmQnLFxuICAgICAgICBuYW1lOiAnT3hmb3JkJyxcbiAgICAgICAgdTogMC40ODMsXG4gICAgICAgIHY6IDAuMjgyLFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiAxMC4wLFxuICAgICAgICBmcm9tSWQ6ICdsb25kb24nLFxuICAgICAgICBsYWJlbFBvczogJ2Fib3ZlJyxcbiAgICAgICAgbm90ZTogJ1VuaXZlcnNpdHkgdG93biBjYXRjaGluZyB0aGUgd2F2ZSBzaG9ydGx5IGFmdGVyIExvbmRvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdseW9uJyxcbiAgICAgICAgbmFtZTogJ0x5b24nLFxuICAgICAgICB1OiAwLjUwOCxcbiAgICAgICAgdjogMC4zMzIsXG4gICAgICAgIHRpZXI6ICd0b3duJyxcbiAgICAgICAgYXJyaXZlQXQ6IDEwLjUsXG4gICAgICAgIGZyb21JZDogJ3BhcmlzJyxcbiAgICAgICAgbGFiZWxQb3M6ICdyaWdodCcsXG4gICAgICAgIG5vdGU6ICdTaWxrLXdlYXZpbmcgcmVnaW9uYWwgdG93biBhZG9wdGluZyBjYWZcdTAwRTkgY3VsdHVyZSBmcm9tIFBhcmlzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYmFycmllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlZGljdF93YWxsJyxcbiAgICAgICAgbmFtZTogJ0ltcGVyaWFsICYgUm95YWwgTGljZW5zaW5nIEVkaWN0cycsXG4gICAgICAgIHR5cGU6ICdwb2xpY3knLFxuICAgICAgICBwb2ludHM6IFtcbiAgICAgICAgICB7IHU6IDAuNTU4LCB2OiAwLjMxNSB9LFxuICAgICAgICAgIHsgdTogMC41NjIsIHY6IDAuMzU1IH0sXG4gICAgICAgICAgeyB1OiAwLjU1NCwgdjogMC4zOTUgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJpZ2dlckF0OiA0LjUsXG4gICAgICAgIG5vdGU6ICdQZXJpb2RpYyByb3lhbCBiYW5zIGFuZCB0YXZlcm4tZ3VpbGQgcmVzdHJpY3Rpb25zIHNsb3dlZCBjb2ZmZWVob3VzZSBjaGFydGVycyBhY3Jvc3MgcG9saXRpY2FsIGJvcmRlcnMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBoaWRkZW5Sb3V0ZToge1xuICAgICAgbmFtZTogJ1JlZCBTZWEgXHUyMDEzIExldmFudCBNb2NoYSBTcGljZSBDb3JyaWRvcicsXG4gICAgICBub3RlOiAnT3R0b21hbiAmIFZlbmV0aWFuIG1lcmNoYW50IGNvbnZveXMgbGlua2luZyBZZW1lbiwgQ2Fpcm8sIElzdGFuYnVsLCBhbmQgVmVuaWNlLicsXG4gICAgICBwb2ludHM6IFtcbiAgICAgICAgeyB1OiAwLjYzMiwgdjogMC41MTUgfSxcbiAgICAgICAgeyB1OiAwLjYxMiwgdjogMC40NyB9LFxuICAgICAgICB7IHU6IDAuNTkyLCB2OiAwLjQzNSB9LFxuICAgICAgICB7IHU6IDAuNTg4LCB2OiAwLjM2OCB9LFxuICAgICAgICB7IHU6IDAuNTM4LCB2OiAwLjMzOCB9LFxuICAgICAgICB7IHU6IDAuNDksIHY6IDAuMjg1IH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246IHtcbiAgICAgIG1lY2hhbmlzbVRleHQ6XG4gICAgICAgICdIaWVyYXJjaGljYWwgRGlmZnVzaW9uOiBDb2ZmZWVob3VzZXMganVtcGVkIGRpcmVjdGx5IGJldHdlZW4gbWFqb3IgbWV0cm9wb2xpdGFuIGh1YnMgKE1vY2hhIFx1MjE5MiBDYWlybyBcdTIxOTIgSXN0YW5idWwgXHUyMTkyIFZlbmljZSBcdTIxOTIgTG9uZG9uKSBiZWZvcmUgdHJpY2tsaW5nIGRvd24gdG8gc21hbGxlciByZWdpb25hbCB0b3ducy4nLFxuICAgICAgYmFycmllclRleHQ6XG4gICAgICAgICdQb2xpY3kgQm9yZGVyOiBTdWx0YW5zLCBtb25hcmNocywgYW5kIHRhdmVybiBndWlsZHMgcmVwZWF0ZWRseSBpc3N1ZWQgZWRpY3RzIGFuZCB0YXhlcyB0cnlpbmcgdG8gY3VyYiBwb2xpdGljYWwgZGViYXRlIGluIGNvZmZlZWhvdXNlcywgc2xvd2luZyBjcm9zcy1ib3JkZXIgYWRvcHRpb24uJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICd3cml0aW5nX3NjcmlwdHMnLFxuICAgIHRpdGxlOiAnTWVkaXRlcnJhbmVhbiBXcml0aW5nIFNjcmlwdHMnLFxuICAgIGVyYTogJzEwNTBcdTIwMTM1MDAgQkNFJyxcbiAgICBzdGFydFllYXI6IC0xMDUwLFxuICAgIGVuZFllYXI6IC01MDAsXG4gICAgaGVhcnRoTmFtZTogJ0xldmFudCBDb2FzdCAoQnlibG9zICYgVHlyZSknLFxuICAgIHRyYWl0Q2F0ZWdvcnk6ICdMYW5ndWFnZSAmIExpdGVyYWN5JyxcbiAgICBicmllZjpcbiAgICAgICdBIGNvbXBhY3QgcGhvbmV0aWMgYWxwaGFiZXQgYmxlZWRzIG91dHdhcmQgbGlrZSBpbmsgYWNyb3NzIG5laWdoYm9yaW5nIGNvYXN0YWwgY29tbXVuaXRpZXMgYXJvdW5kIHRoZSBNZWRpdGVycmFuZWFuIGJhc2luLCBjcm9zc2luZyBhZGphY2VudCBib3JkZXJzIHN0ZXAgYnkgc3RlcC4nLFxuICAgIG1lY2hhbmlzbTogJ2NvbnRhZ2lvdXMnLFxuICAgIGJhcnJpZXI6ICdsYW5ndWFnZScsXG4gICAgdW5sb2NrQ29zdDogMCxcbiAgICBkdXJhdGlvbjogMTIsXG4gICAgZm9jdXM6IHsgdTogMC41NTUsIHY6IDAuMzk1LCB6b29tOiAxLjg1IH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdieWJsb3MnLFxuICAgICAgICBuYW1lOiAnQnlibG9zIChIZWFydGgpJyxcbiAgICAgICAgdTogMC42MDgsXG4gICAgICAgIHY6IDAuNDEsXG4gICAgICAgIHRpZXI6ICdoZWFydGgnLFxuICAgICAgICBhcnJpdmVBdDogMC4yLFxuICAgICAgICBub3RlOiAnTGV2YW50aW5lIHRyYWRpbmcgaGVhcnRoIG9mIHRoZSBjb21wYWN0IDIyLWxldHRlciBwaG9uZXRpYyBhbHBoYWJldC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkYW1hc2N1cycsXG4gICAgICAgIG5hbWU6ICdEYW1hc2N1cycsXG4gICAgICAgIHU6IDAuNjE4LFxuICAgICAgICB2OiAwLjQwNSxcbiAgICAgICAgdGllcjogJ3Rvd24nLFxuICAgICAgICBhcnJpdmVBdDogMS42LFxuICAgICAgICBmcm9tSWQ6ICdieWJsb3MnLFxuICAgICAgICBub3RlOiAnTmVpZ2hib3JpbmcgaW5sYW5kIHRyYWRlIGh1YiBhZG9wdGluZyBBcmFtYWljIHNjcmlwdCB2YXJpYW50cyBpbW1lZGlhdGVseS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjeXBydXMnLFxuICAgICAgICBuYW1lOiAnQ3lwcnVzJyxcbiAgICAgICAgdTogMC41OTYsXG4gICAgICAgIHY6IDAuNDA0LFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiAyLjMsXG4gICAgICAgIGZyb21JZDogJ2J5YmxvcycsXG4gICAgICAgIG5vdGU6ICdBZGphY2VudCBpc2xhbmQgdHJhZGluZyBwb3N0IGFic29yYmluZyBwaG9uZXRpYyB3cml0aW5nIGZyb20gTGV2YW50aW5lIHNhaWxvcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmhvZGVzJyxcbiAgICAgICAgbmFtZTogJ1Job2RlcycsXG4gICAgICAgIHU6IDAuNTg0LFxuICAgICAgICB2OiAwLjM5NCxcbiAgICAgICAgdGllcjogJ3Rvd24nLFxuICAgICAgICBhcnJpdmVBdDogMy42LFxuICAgICAgICBmcm9tSWQ6ICdjeXBydXMnLFxuICAgICAgICBub3RlOiAnQWVnZWFuIHN0ZXBwaW5nIHN0b25lIGJyaWRnaW5nIFNlbWl0aWMgYW5kIEdyZWVrIHNwZWFraW5nIGNvbW11bml0aWVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2F0aGVucycsXG4gICAgICAgIG5hbWU6ICdBdGhlbnMnLFxuICAgICAgICB1OiAwLjU3MyxcbiAgICAgICAgdjogMC4zODIsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogNS4yLFxuICAgICAgICBmcm9tSWQ6ICdyaG9kZXMnLFxuICAgICAgICBub3RlOiAnQWRhcHRlZCB1bnVzZWQgY29uc29uYW50IGdseXBocyBpbnRvIGRlZGljYXRlZCB2b3dlbHMgZm9yIEdyZWVrIHNwZWVjaC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYXJ0aGFnZScsXG4gICAgICAgIG5hbWU6ICdDYXJ0aGFnZScsXG4gICAgICAgIHU6IDAuNTI1LFxuICAgICAgICB2OiAwLjM5OCxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA2LjgsXG4gICAgICAgIGZyb21JZDogJ2N5cHJ1cycsXG4gICAgICAgIG5vdGU6ICdOb3J0aCBBZnJpY2FuIGNvYXN0YWwgbmVpZ2hib3IgY2FycnlpbmcgUHVuaWMgc2NyaXB0IHdlc3R3YXJkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N5cmFjdXNlJyxcbiAgICAgICAgbmFtZTogJ1N5cmFjdXNlJyxcbiAgICAgICAgdTogMC41NDUsXG4gICAgICAgIHY6IDAuMzg2LFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiA3LjQsXG4gICAgICAgIGZyb21JZDogJ2F0aGVucycsXG4gICAgICAgIG5vdGU6ICdTaWNpbGlhbiB0cmFkaW5nIHRvd24gdHJhbnNtaXR0aW5nIEdyZWVrIGxldHRlcnMgdG8gdGhlIEl0YWxpYW4gcGVuaW5zdWxhLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JvbWUnLFxuICAgICAgICBuYW1lOiAnUm9tZScsXG4gICAgICAgIHU6IDAuNTM4LFxuICAgICAgICB2OiAwLjM2MixcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA5LjAsXG4gICAgICAgIGZyb21JZDogJ3N5cmFjdXNlJyxcbiAgICAgICAgbm90ZTogJ0V0cnVzY2FuIGFuZCBMYXRpbiBuZWlnaGJvcnMgcmVzaGFwZWQgdGhlIHNjcmlwdCBpbnRvIHRoZSBMYXRpbiBhbHBoYWJldC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnYWRlcycsXG4gICAgICAgIG5hbWU6ICdHYWRlcyAoSWJlcmlhKScsXG4gICAgICAgIHU6IDAuNDg1LFxuICAgICAgICB2OiAwLjM4NCxcbiAgICAgICAgdGllcjogJ3Rvd24nLFxuICAgICAgICBhcnJpdmVBdDogMTAuMixcbiAgICAgICAgZnJvbUlkOiAnY2FydGhhZ2UnLFxuICAgICAgICBub3RlOiAnV2VzdGVybiBNZWRpdGVycmFuZWFuIGNvYXN0IHJlY2VpdmluZyB0aGUgc2NyaXB0IHZpYSBjb250aWd1b3VzIGNvYXN0YWwgdHJhZGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBiYXJyaWVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2FlZ2Vhbl9sYW5nJyxcbiAgICAgICAgbmFtZTogJ1NlbWl0aWNcdTIwMTNJbmRvLUV1cm9wZWFuIExhbmd1YWdlIEJvdW5kYXJ5JyxcbiAgICAgICAgdHlwZTogJ2xhbmd1YWdlJyxcbiAgICAgICAgcG9pbnRzOiBbXG4gICAgICAgICAgeyB1OiAwLjU4NiwgdjogMC4zNjUgfSxcbiAgICAgICAgICB7IHU6IDAuNTgyLCB2OiAwLjM5MiB9LFxuICAgICAgICAgIHsgdTogMC41NzgsIHY6IDAuNDE1IH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyaWdnZXJBdDogNC4xLFxuICAgICAgICBub3RlOiAnQ3Jvc3NpbmcgZnJvbSBTZW1pdGljIHRvIEluZG8tRXVyb3BlYW4gbGFuZ3VhZ2VzIHJlcXVpcmVkIGludmVudGluZyBleHBsaWNpdCB2b3dlbCBzeW1ib2xzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaGlkZGVuUm91dGU6IHtcbiAgICAgIG5hbWU6ICdBbmNpZW50IExldmFudGluZVx1MjAxM0FlZ2VhbiBJbmt3YXknLFxuICAgICAgbm90ZTogJ0RlbnNlIGNhYm90YWdlIHNhaWxpbmcgcm91dGVzIGh1Z2dpbmcgTWVkaXRlcnJhbmVhbiBjb2FzdGxpbmVzIGZyb20gVHlyZSB0byBJYmVyaWEuJyxcbiAgICAgIHBvaW50czogW1xuICAgICAgICB7IHU6IDAuNjA4LCB2OiAwLjQxIH0sXG4gICAgICAgIHsgdTogMC41OTYsIHY6IDAuNDA0IH0sXG4gICAgICAgIHsgdTogMC41ODQsIHY6IDAuMzk0IH0sXG4gICAgICAgIHsgdTogMC41NzMsIHY6IDAuMzgyIH0sXG4gICAgICAgIHsgdTogMC41NDUsIHY6IDAuMzg2IH0sXG4gICAgICAgIHsgdTogMC41MzgsIHY6IDAuMzYyIH0sXG4gICAgICAgIHsgdTogMC41MjUsIHY6IDAuMzk4IH0sXG4gICAgICAgIHsgdTogMC40ODUsIHY6IDAuMzg0IH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246IHtcbiAgICAgIG1lY2hhbmlzbVRleHQ6XG4gICAgICAgICdDb250YWdpb3VzIERpZmZ1c2lvbjogV3JpdGluZyBzcHJlYWQgbmVpZ2hib3ItdG8tbmVpZ2hib3IgYWNyb3NzIGNvbnRpZ3VvdXMgTWVkaXRlcnJhbmVhbiBwb3J0cyBhbmQgaW5sYW5kIG5laWdoYm9ycywgYmxlZWRpbmcgc3RlYWRpbHkgb3V0d2FyZCBmcm9tIHRoZSBMZXZhbnQgaGVhcnRoLicsXG4gICAgICBiYXJyaWVyVGV4dDpcbiAgICAgICAgJ0xhbmd1YWdlIEJvdW5kYXJ5OiBNb3ZpbmcgYWNyb3NzIGxhbmd1YWdlIGZhbWlsaWVzIChTZW1pdGljIFx1MjE5MiBHcmVlayBcdTIxOTIgRXRydXNjYW4vTGF0aW4pIGFjdGVkIGFzIGEgbGluZ3Vpc3RpYyBmaWx0ZXIsIHNsb3dpbmcgZGlyZWN0IGNvcHlpbmcgdW50aWwgbG9jYWwgc2NyaWJlcyBhZGFwdGVkIHN5bWJvbHMgZm9yIG5ldyBzb3VuZHMuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0ZWFfcG9yY2VsYWluJyxcbiAgICB0aXRsZTogJ0hpZ2hsYW5kIFRlYSAmIEtpbG4gQ3JhZnQnLFxuICAgIGVyYTogJzcwMFx1MjAxMzE0MDAnLFxuICAgIHN0YXJ0WWVhcjogNzAwLFxuICAgIGVuZFllYXI6IDE0MDAsXG4gICAgaGVhcnRoTmFtZTogJ1lhbmd0emUgUml2ZXIgQmFzaW4nLFxuICAgIHRyYWl0Q2F0ZWdvcnk6ICdDcmFmdCAmIEN1bGluYXJ5IFRyYWRpdGlvbicsXG4gICAgYnJpZWY6XG4gICAgICAnVGVhIGRyaW5raW5nIGFuZCBoaWdoLWZpcmUgcG9yY2VsYWluIHNwcmVhZCB3ZXN0d2FyZCBmcm9tIEVhc3QgQXNpYS4gV2F0Y2ggY2FyZWZ1bGx5IHdoYXQgaGFwcGVucyB3aGVuIHRoZSB3YXZlIHN0cmlrZXMgdGhlIHRvd2VyaW5nIGFscGluZSByYW5nZXMgb2YgQ2VudHJhbCBBc2lhIScsXG4gICAgbWVjaGFuaXNtOiAnc3RpbXVsdXMnLFxuICAgIGJhcnJpZXI6ICdtb3VudGFpbicsXG4gICAgdW5sb2NrQ29zdDogMTIwLFxuICAgIGR1cmF0aW9uOiAxMixcbiAgICBmb2N1czogeyB1OiAwLjc0LCB2OiAwLjQyNSwgem9vbTogMS43NSB9LFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGFuZ3pob3UnLFxuICAgICAgICBuYW1lOiAnSGFuZ3pob3UgKEhlYXJ0aCknLFxuICAgICAgICB1OiAwLjgyMixcbiAgICAgICAgdjogMC40MjIsXG4gICAgICAgIHRpZXI6ICdoZWFydGgnLFxuICAgICAgICBhcnJpdmVBdDogMC4yLFxuICAgICAgICBub3RlOiAnWWFuZ3R6ZSBiYXNpbiBoZWFydGggb2YgbG9vc2UtbGVhZiB0ZWEgY3VsdGl2YXRpb24gYW5kIGNlbGFkb24ga2lsbnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAneGlhbicsXG4gICAgICAgIG5hbWU6IFwiWGknYW5cIixcbiAgICAgICAgdTogMC43OTgsXG4gICAgICAgIHY6IDAuNDAyLFxuICAgICAgICB0aWVyOiAnaHViJyxcbiAgICAgICAgYXJyaXZlQXQ6IDIuMCxcbiAgICAgICAgZnJvbUlkOiAnaGFuZ3pob3UnLFxuICAgICAgICBub3RlOiAnRWFzdGVybiBjYXJhdmFuIHRlcm1pbnVzIHBhY2tpbmcgY29tcHJlc3NlZCB0ZWEgYnJpY2tzIGFuZCBnbGF6ZWQgd2FyZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2hlbmdkdScsXG4gICAgICAgIG5hbWU6ICdDaGVuZ2R1JyxcbiAgICAgICAgdTogMC43ODUsXG4gICAgICAgIHY6IDAuNDI4LFxuICAgICAgICB0aWVyOiAnaHViJyxcbiAgICAgICAgYXJyaXZlQXQ6IDIuOCxcbiAgICAgICAgZnJvbUlkOiAnaGFuZ3pob3UnLFxuICAgICAgICBub3RlOiAnU2ljaHVhbiBnYXRld2F5IHdoZXJlIHRlYSBtZXJjaGFudHMgcHJlcGFyZWQgaGlnaC1hbHRpdHVkZSBwYWNrIHRyYWlucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaGFzYScsXG4gICAgICAgIG5hbWU6ICdMaGFzYScsXG4gICAgICAgIHU6IDAuNzU1LFxuICAgICAgICB2OiAwLjQzLFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiA1LjgsXG4gICAgICAgIGZyb21JZDogJ2NoZW5nZHUnLFxuICAgICAgICBpc0h5YnJpZDogdHJ1ZSxcbiAgICAgICAgaHlicmlkTGFiZWw6ICdIeWJyaWQ6IFlhay1CdXR0ZXIgUG8gQ2hhJyxcbiAgICAgICAgbm90ZTogJ0hpZ2gtYWx0aXR1ZGUgYWRhcHRhdGlvbjogdGVhIGJyaWNrcyBjaHVybmVkIHdpdGggeWFrIGJ1dHRlciBhbmQgc2FsdCBmb3IgbW91bnRhaW4gd2FybXRoLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2thc2hnYXInLFxuICAgICAgICBuYW1lOiAnS2FzaGdhcicsXG4gICAgICAgIHU6IDAuNzI1LFxuICAgICAgICB2OiAwLjM3NSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA2LjQsXG4gICAgICAgIGZyb21JZDogJ3hpYW4nLFxuICAgICAgICBpc0h5YnJpZDogdHJ1ZSxcbiAgICAgICAgaHlicmlkTGFiZWw6ICdIeWJyaWQ6IFNhbW92YXIgU3BpY2UgVGVhJyxcbiAgICAgICAgbm90ZTogJ09hc2lzIGNyb3Nzcm9hZHMgYmxlbmRpbmcgdGVhIHdpdGggY2FyZGFtb20sIHNhZmZyb24sIGFuZCBsb2NhbCBnbGF6ZWQgYm93bHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZGVsaGknLFxuICAgICAgICBuYW1lOiAnRGVsaGknLFxuICAgICAgICB1OiAwLjcyMixcbiAgICAgICAgdjogMC40NTUsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogOC42LFxuICAgICAgICBmcm9tSWQ6ICdsaGFzYScsXG4gICAgICAgIGlzSHlicmlkOiB0cnVlLFxuICAgICAgICBoeWJyaWRMYWJlbDogJ0h5YnJpZDogTWFzYWxhIENoYWkgJiBGcml0d2FyZScsXG4gICAgICAgIG5vdGU6ICdSZWludmVudGVkIHRlYSB3aXRoIGdpbmdlciwgY2xvdmVzLCBhbmQgbWlsazsgcG90dGVycyBkZXZlbG9wZWQgcXVhcnR6IGZyaXR3YXJlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NhbWFya2FuZCcsXG4gICAgICAgIG5hbWU6ICdTYW1hcmthbmQnLFxuICAgICAgICB1OiAwLjY5NSxcbiAgICAgICAgdjogMC4zNzUsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogOS4yLFxuICAgICAgICBmcm9tSWQ6ICdrYXNoZ2FyJyxcbiAgICAgICAgaXNIeWJyaWQ6IHRydWUsXG4gICAgICAgIGh5YnJpZExhYmVsOiAnSHlicmlkOiBUdXJxdW9pc2UgRnJpdHdhcmUnLFxuICAgICAgICBub3RlOiAnSW5zcGlyZWQgYnkgcG9yY2VsYWluLCBhcnRpc2FucyBjcmFmdGVkIHZpYnJhbnQgY29iYWx0LWFuZC10dXJxdW9pc2UgdGluLWdsYXplZCBjZXJhbWljcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJhcnJpZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGltYWxheWFzJyxcbiAgICAgICAgbmFtZTogJ0hpbWFsYXlhbiAmIFRpYW4gU2hhbiBSYW5nZXMnLFxuICAgICAgICB0eXBlOiAnbW91bnRhaW4nLFxuICAgICAgICBwb2ludHM6IFtcbiAgICAgICAgICB7IHU6IDAuNzY4LCB2OiAwLjM2NSB9LFxuICAgICAgICAgIHsgdTogMC43NjgsIHY6IDAuNDEgfSxcbiAgICAgICAgICB7IHU6IDAuNzU1LCB2OiAwLjQ0OCB9LFxuICAgICAgICAgIHsgdTogMC43MzIsIHY6IDAuNDQyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyaWdnZXJBdDogNC41LFxuICAgICAgICB0d2lzdHNUb0h5YnJpZDogdHJ1ZSxcbiAgICAgICAgaHlicmlkQW5ub3VuY2VtZW50OiAnQkFSUklFUiBUV0lTVCBcdTIxOTIgSFlCUklEIEFEQVBUQVRJT04hJyxcbiAgICAgICAgbm90ZTogJ0V4dHJlbWUgbW91bnRhaW4gcGFzc2VzIGJsb2NrZWQgZnJhZ2lsZSBraWxuIGltcG9ydHMgYW5kIGZyZXNoIGxlYXZlcywgc3BhcmtpbmcgYm9sZCBsb2NhbCBoeWJyaWRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaGlkZGVuUm91dGU6IHtcbiAgICAgIG5hbWU6ICdUZWEtSG9yc2UgQWxwaW5lIENhcmF2YW4gVHJhaWwnLFxuICAgICAgbm90ZTogJ0hpZ2gtYWx0aXR1ZGUgbW91bnRhaW4gdHJhaWxzIGV4Y2hhbmdpbmcgY29tcHJlc3NlZCBTaWNodWFuIHRlYSBicmlja3MgZm9yIHBsYXRlYXUgaG9yc2VzLicsXG4gICAgICBwb2ludHM6IFtcbiAgICAgICAgeyB1OiAwLjgyMiwgdjogMC40MjIgfSxcbiAgICAgICAgeyB1OiAwLjc4NSwgdjogMC40MjggfSxcbiAgICAgICAgeyB1OiAwLjc1NSwgdjogMC40MyB9LFxuICAgICAgICB7IHU6IDAuNzIyLCB2OiAwLjQ1NSB9LFxuICAgICAgICB7IHU6IDAuNjk1LCB2OiAwLjM3NSB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiB7XG4gICAgICBtZWNoYW5pc21UZXh0OlxuICAgICAgICAnU3RpbXVsdXMgRGlmZnVzaW9uOiBUaGUgY29yZSBjb25jZXB0cyBvZiB0ZWEgYnJld2luZyBhbmQgZmluZSBnbGF6ZWQgY2VyYW1pY3Mgc3ByZWFkIG91dHdhcmQsIHRoZW4gbXV0YXRlZCBpbnRvIGRpc3RpbmN0IGxvY2FsIGludmVudGlvbnMgKGJ1dHRlciB0ZWEsIHNwaWNlZCBjaGFpLCBxdWFydHogZnJpdHdhcmUpIHdoZXJlIG9yaWdpbmFsIG1hdGVyaWFscyB3ZXJlIHVuYXZhaWxhYmxlLicsXG4gICAgICBiYXJyaWVyVGV4dDpcbiAgICAgICAgJ01vdW50YWluIFJhbmdlOiBUaGUgSGltYWxheWFzIGFuZCBUaWFuIFNoYW4gcmFuZ2VzIG1hZGUgaGF1bGluZyBmcmFnaWxlIHBvcmNlbGFpbiBhbmQgZnJlc2ggbGVhdmVzIGltcHJhY3RpY2FsLCBmb3JjaW5nIGFydGlzYW5zIGFuZCBjb29rcyB0byBhZGFwdCB0aGUgaWRlYSB3aXRoIGxvY2FsIGluZ3JlZGllbnRzLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJpbnRpbmdfcHJlc3MnLFxuICAgIHRpdGxlOiAnTW92YWJsZS1UeXBlIFByaW50aW5nJyxcbiAgICBlcmE6ICcxNDUwXHUyMDEzMTU1MCcsXG4gICAgc3RhcnRZZWFyOiAxNDUwLFxuICAgIGVuZFllYXI6IDE1NTAsXG4gICAgaGVhcnRoTmFtZTogJ1JoaW5lIFZhbGxleSwgQ2VudHJhbCBFdXJvcGUnLFxuICAgIHRyYWl0Q2F0ZWdvcnk6ICdDb21tdW5pY2F0aW9uIFRlY2hub2xvZ3knLFxuICAgIGJyaWVmOlxuICAgICAgJ01ldGFsIG1vdmFibGUtdHlwZSB3b3Jrc2hvcHMgbGVhcCByYXBpZGx5IGZyb20gdGhlIFJoaW5lIFZhbGxleSB0byBtYWpvciB1bml2ZXJzaXR5IGFuZCBiYW5raW5nIGNhcGl0YWxzIGFjcm9zcyBFdXJvcGUgYmVmb3JlIHJlYWNoaW5nIHNtYWxsZXIgcHJvdmluY2lhbCB0b3ducy4nLFxuICAgIG1lY2hhbmlzbTogJ2hpZXJhcmNoaWNhbCcsXG4gICAgYmFycmllcjogJ3BvbGljeScsXG4gICAgdW5sb2NrQ29zdDogMjIwLFxuICAgIGR1cmF0aW9uOiAxMixcbiAgICBmb2N1czogeyB1OiAwLjUyNSwgdjogMC4zMiwgem9vbTogMi4xIH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyaGluZScsXG4gICAgICAgIG5hbWU6ICdSaGluZSBWYWxsZXkgKEhlYXJ0aCknLFxuICAgICAgICB1OiAwLjUyNSxcbiAgICAgICAgdjogMC4zMDUsXG4gICAgICAgIHRpZXI6ICdoZWFydGgnLFxuICAgICAgICBhcnJpdmVBdDogMC4yLFxuICAgICAgICBub3RlOiAnTWV0YWxsdXJnaWNhbCBoZWFydGggY29tYmluaW5nIG9pbC1iYXNlZCBpbmssIHdpbmUtcHJlc3Mgc2NyZXdzLCBhbmQgY2FzdCBsZWFkIHR5cGUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndmVuaWNlX3AnLFxuICAgICAgICBuYW1lOiAnVmVuaWNlJyxcbiAgICAgICAgdTogMC41MzgsXG4gICAgICAgIHY6IDAuMzM4LFxuICAgICAgICB0aWVyOiAnaHViJyxcbiAgICAgICAgYXJyaXZlQXQ6IDEuOSxcbiAgICAgICAgZnJvbUlkOiAncmhpbmUnLFxuICAgICAgICBub3RlOiAnQmVjYW1lIEV1cm9wZVx1MjAxOXMgcHVibGlzaGluZyBwb3dlcmhvdXNlIHdpdGggcG9ja2V0LXNpemVkIGl0YWxpYyBlZGl0aW9ucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwYXJpc19wJyxcbiAgICAgICAgbmFtZTogJ1BhcmlzJyxcbiAgICAgICAgdTogMC41MDIsXG4gICAgICAgIHY6IDAuMzE1LFxuICAgICAgICB0aWVyOiAnaHViJyxcbiAgICAgICAgYXJyaXZlQXQ6IDIuOSxcbiAgICAgICAgZnJvbUlkOiAncmhpbmUnLFxuICAgICAgICBub3RlOiAnVW5pdmVyc2l0eSBzY2hvbGFycyBpbnZpdGVkIG1hc3RlciBwcmludGVycyBzdHJhaWdodCB0byB0aGUgTGF0aW4gUXVhcnRlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhbnR3ZXJwJyxcbiAgICAgICAgbmFtZTogJ0FudHdlcnAnLFxuICAgICAgICB1OiAwLjUxMixcbiAgICAgICAgdjogMC4yODUsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogNC4xLFxuICAgICAgICBmcm9tSWQ6ICdyaGluZScsXG4gICAgICAgIG5vdGU6ICdCdXN0bGluZyBtZXJjaGFudCBodWIgZGlzdHJpYnV0aW5nIHByaW50ZWQgYXRsYXNlcyBhbmQgcG9seWdsb3QgYm9va3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbG9uZG9uX3AnLFxuICAgICAgICBuYW1lOiAnTG9uZG9uJyxcbiAgICAgICAgdTogMC40OSxcbiAgICAgICAgdjogMC4yODUsXG4gICAgICAgIHRpZXI6ICdodWInLFxuICAgICAgICBhcnJpdmVBdDogNS41LFxuICAgICAgICBmcm9tSWQ6ICdhbnR3ZXJwJyxcbiAgICAgICAgbm90ZTogJ1dlc3RtaW5zdGVyIHByZXNzZXMgc3RhbmRhcmRpemVkIHZlcm5hY3VsYXIgRW5nbGlzaCBzcGVsbGluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdrcmFrb3cnLFxuICAgICAgICBuYW1lOiAnS3Jha293JyxcbiAgICAgICAgdTogMC41NjIsXG4gICAgICAgIHY6IDAuMyxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA2LjQsXG4gICAgICAgIGZyb21JZDogJ3JoaW5lJyxcbiAgICAgICAgbm90ZTogJ01ham9yIENlbnRyYWwgRXVyb3BlYW4gdW5pdmVyc2l0eSBodWIgYWRvcHRpbmcgTGF0aW4gYW5kIFNsYXZpYyBwcmludCBzaG9wcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2aWVubmFfcCcsXG4gICAgICAgIG5hbWU6ICdWaWVubmEnLFxuICAgICAgICB1OiAwLjU1LFxuICAgICAgICB2OiAwLjMxNSxcbiAgICAgICAgdGllcjogJ3Rvd24nLFxuICAgICAgICBhcnJpdmVBdDogOC4yLFxuICAgICAgICBmcm9tSWQ6ICdrcmFrb3cnLFxuICAgICAgICBub3RlOiAnRGFudWJlIGNlbnRlciBjYXRjaGluZyBwcmludCB0cmFkZSBhZnRlciB0aGUgaW5pdGlhbCBtYWpvciBjYXBpdGFscy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZXZpbGxlJyxcbiAgICAgICAgbmFtZTogJ1NldmlsbGUnLFxuICAgICAgICB1OiAwLjQ3OCxcbiAgICAgICAgdjogMC4zNzUsXG4gICAgICAgIHRpZXI6ICd0b3duJyxcbiAgICAgICAgYXJyaXZlQXQ6IDkuNCxcbiAgICAgICAgZnJvbUlkOiAncGFyaXNfcCcsXG4gICAgICAgIG5vdGU6ICdQb3J0IGNpdHkgZXN0YWJsaXNoaW5nIHByZXNzZXMgbGF0ZXIgdW5kZXIgc3RyaWN0IHJveWFsIGxpY2Vuc2luZyBjaGFydGVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpc3RhbmJ1bF9wJyxcbiAgICAgICAgbmFtZTogJ0lzdGFuYnVsJyxcbiAgICAgICAgdTogMC41ODgsXG4gICAgICAgIHY6IDAuMzY4LFxuICAgICAgICB0aWVyOiAndG93bicsXG4gICAgICAgIGFycml2ZUF0OiAxMC42LFxuICAgICAgICBmcm9tSWQ6ICd2ZW5pY2VfcCcsXG4gICAgICAgIG5vdGU6ICdJbXBlcmlhbCBkZWNyZWUgcmVzdHJpY3RlZCBBcmFiaWMtc2NyaXB0IHByaW50aW5nIGZvciBjZW50dXJpZXMsIGRlbGF5aW5nIGxvY2FsIGFkb3B0aW9uLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYmFycmllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjZW5zb3JzaGlwX2xpbmUnLFxuICAgICAgICBuYW1lOiAnUm95YWwgTGljZW5zaW5nICYgQ2Vuc29yc2hpcCBCb3JkZXJzJyxcbiAgICAgICAgdHlwZTogJ3BvbGljeScsXG4gICAgICAgIHBvaW50czogW1xuICAgICAgICAgIHsgdTogMC41NjgsIHY6IDAuMzEgfSxcbiAgICAgICAgICB7IHU6IDAuNTcsIHY6IDAuMzU1IH0sXG4gICAgICAgICAgeyB1OiAwLjU2MiwgdjogMC4zOSB9LFxuICAgICAgICBdLFxuICAgICAgICB0cmlnZ2VyQXQ6IDcuMCxcbiAgICAgICAgbm90ZTogJ1N0YXRlIHByaW50aW5nIG1vbm9wb2xpZXMsIGNlbnNvcnNoaXAgaW5kZXhlcywgYW5kIHNjcmliZS1ndWlsZCBkZWNyZWVzIHJlc3RyaWN0ZWQgcHJlc3NlcyBhY3Jvc3MgYm9yZGVycy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGhpZGRlblJvdXRlOiB7XG4gICAgICBuYW1lOiAnUmhpbmVcdTIwMTNWZW5pY2UgQm9vayBGYWlyIENpcmN1aXQnLFxuICAgICAgbm90ZTogJ0FubnVhbCBtZXJjaGFudCBib29rIGZhaXJzIGNvbm5lY3RpbmcgRnJhbmtmdXJ0LCBBbnR3ZXJwLCBMeW9uLCBhbmQgVmVuaWNlLicsXG4gICAgICBwb2ludHM6IFtcbiAgICAgICAgeyB1OiAwLjQ5LCB2OiAwLjI4NSB9LFxuICAgICAgICB7IHU6IDAuNTEyLCB2OiAwLjI4NSB9LFxuICAgICAgICB7IHU6IDAuNTI1LCB2OiAwLjMwNSB9LFxuICAgICAgICB7IHU6IDAuNTM4LCB2OiAwLjMzOCB9LFxuICAgICAgICB7IHU6IDAuNTYyLCB2OiAwLjMgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBleHBsYW5hdGlvbjoge1xuICAgICAgbWVjaGFuaXNtVGV4dDpcbiAgICAgICAgJ0hpZXJhcmNoaWNhbCBEaWZmdXNpb246IEV4cGVuc2l2ZSBwcmVzc2VzIHJlcXVpcmVkIGNhcGl0YWwsIHBhcGVyIG1pbGxzLCBhbmQgbGl0ZXJhdGUgZWxpdGVzXHUyMDE0c28gcHJpbnRpbmcgbGVhcGVkIGRpcmVjdGx5IHRvIG1ham9yIHVuaXZlcnNpdHkgYW5kIGNvbW1lcmNpYWwgY2FwaXRhbHMgYmVmb3JlIHNwcmVhZGluZyB0byBzbWFsbGVyIHRvd25zLicsXG4gICAgICBiYXJyaWVyVGV4dDpcbiAgICAgICAgJ1BvbGljeSBCb3JkZXI6IFJveWFsIGxpY2Vuc2luZyBtb25vcG9saWVzLCBjZW5zb3JzaGlwIGVkaWN0cywgYW5kIGltcGVyaWFsIGRlY3JlZXMgc2hhcnBseSBkZWxheWVkIHByaW50aW5nIGFkb3B0aW9uIGFjcm9zcyBjZXJ0YWluIHBvbGl0aWNhbCBib3JkZXJzLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGlhc3BvcmFfY291cnR5YXJkcycsXG4gICAgdGl0bGU6ICdNYXJpdGltZSBEaWFzcG9yYSBBcmNoaXRlY3R1cmUnLFxuICAgIGVyYTogJzE1MDBcdTIwMTMxODUwJyxcbiAgICBzdGFydFllYXI6IDE1MDAsXG4gICAgZW5kWWVhcjogMTg1MCxcbiAgICBoZWFydGhOYW1lOiAnU291dGhlcm4gQ2hpbmEgJiBNYXJpdGltZSBTRSBBc2lhJyxcbiAgICB0cmFpdENhdGVnb3J5OiAnQXJjaGl0ZWN0dXJlICYgVXJiYW4gUXVhcnRlcnMnLFxuICAgIGJyaWVmOlxuICAgICAgJ01lcmNoYW50IGFuZCBtaWdyYW50IGZhbWlsaWVzIGNhcnJ5IHNob3Bob3VzZSBjb2xvbm5hZGVzIGFuZCBnbGF6ZWQgY291cnR5YXJkIHRpbGV3b3JrIGFjcm9zcyBsb25nIG9jZWFuIHZveWFnZXMgdG8gZGlzdGFudCBwb3J0IGVuY2xhdmVzXHUyMDE0bGVhdmluZyB2YXN0IGludGVybWVkaWF0ZSBjb250aW5lbnRzIHVudG91Y2hlZC4nLFxuICAgIG1lY2hhbmlzbTogJ3JlbG9jYXRpb24nLFxuICAgIGJhcnJpZXI6ICdsYW5ndWFnZScsXG4gICAgdW5sb2NrQ29zdDogMzIwLFxuICAgIGR1cmF0aW9uOiAxMixcbiAgICBmb2N1czogeyB1OiAwLjU4LCB2OiAwLjU0LCB6b29tOiAxLjE1IH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdxdWFuemhvdScsXG4gICAgICAgIG5hbWU6ICdRdWFuemhvdSAoSGVhcnRoKScsXG4gICAgICAgIHU6IDAuODEyLFxuICAgICAgICB2OiAwLjQ2OCxcbiAgICAgICAgdGllcjogJ2hlYXJ0aCcsXG4gICAgICAgIGFycml2ZUF0OiAwLjIsXG4gICAgICAgIG5vdGU6ICdGdWppYW4gbWFyaXRpbWUgaGVhcnRoIG9mIGFyY2hlZCBzaG9waG91c2VzIGFuZCBjZXJhbWljIHJpZGdlIHJvb2ZzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hbGFjY2EnLFxuICAgICAgICBuYW1lOiAnTWFsYWNjYSBFbmNsYXZlJyxcbiAgICAgICAgdTogMC43NzgsXG4gICAgICAgIHY6IDAuNTc4LFxuICAgICAgICB0aWVyOiAnZW5jbGF2ZScsXG4gICAgICAgIGFycml2ZUF0OiAyLjQsXG4gICAgICAgIGZyb21JZDogJ3F1YW56aG91JyxcbiAgICAgICAgbm90ZTogJ1N0cmFpdHMgcG9ydCBxdWFydGVyIGJ1aWx0IGJ5IHNlYWZhcmluZyBtZXJjaGFudCBmYW1pbGllcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYW5pbGEnLFxuICAgICAgICBuYW1lOiAnTWFuaWxhIFBhcmlhbicsXG4gICAgICAgIHU6IDAuODM1LFxuICAgICAgICB2OiAwLjUxNSxcbiAgICAgICAgdGllcjogJ2VuY2xhdmUnLFxuICAgICAgICBhcnJpdmVBdDogMy42LFxuICAgICAgICBmcm9tSWQ6ICdxdWFuemhvdScsXG4gICAgICAgIG5vdGU6ICdBcnRpc2FuIGVuY2xhdmUgbGlua2luZyBBc2lhbiB0aWxld29yayB3aXRoIFBhY2lmaWMgZ2FsbGVvbiBwb3J0cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd6YW56aWJhcicsXG4gICAgICAgIG5hbWU6ICdaYW56aWJhciBRdWFydGVyJyxcbiAgICAgICAgdTogMC42MTIsXG4gICAgICAgIHY6IDAuNjI1LFxuICAgICAgICB0aWVyOiAnZW5jbGF2ZScsXG4gICAgICAgIGFycml2ZUF0OiA2LjAsXG4gICAgICAgIGZyb21JZDogJ21hbGFjY2EnLFxuICAgICAgICBub3RlOiAnSW5kaWFuIE9jZWFuIG1vbnNvb24gbWlncmFudHMgY2FycmllZCBjYXJ2ZWQgZG9vcndheXMgYW5kIGNvdXJ0eWFyZCBsYXlvdXRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hhdmFuYScsXG4gICAgICAgIG5hbWU6ICdIYXZhbmEgQmFycmlvJyxcbiAgICAgICAgdTogMC4yNjUsXG4gICAgICAgIHY6IDAuNDgsXG4gICAgICAgIHRpZXI6ICdlbmNsYXZlJyxcbiAgICAgICAgYXJyaXZlQXQ6IDguNCxcbiAgICAgICAgZnJvbUlkOiAnbWFuaWxhJyxcbiAgICAgICAgbm90ZTogJ1RyYW5zLW9jZWFuaWMgbWlncmFudCBlbmNsYXZlIHByZXNlcnZpbmcgYW5jZXN0cmFsIGd1aWxkIGhhbGxzIGFuZCBraXRjaGVucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaW1hX2VuY2xhdmUnLFxuICAgICAgICBuYW1lOiAnTGltYSBCYXJyaW8nLFxuICAgICAgICB1OiAwLjI5LFxuICAgICAgICB2OiAwLjYzNSxcbiAgICAgICAgdGllcjogJ2VuY2xhdmUnLFxuICAgICAgICBhcnJpdmVBdDogOS42LFxuICAgICAgICBmcm9tSWQ6ICdtYW5pbGEnLFxuICAgICAgICBub3RlOiAnUGFjaWZpYyBkaWFzcG9yYSBjb21tdW5pdHkgZXN0YWJsaXNoaW5nIGRpc3RpbmN0IHN0cmVldHNjYXBlcyBhbmQgdGVhIGhvdXNlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzYW5fZnJhbicsXG4gICAgICAgIG5hbWU6ICdTYW4gRnJhbmNpc2NvIFF1YXJ0ZXInLFxuICAgICAgICB1OiAwLjE2NSxcbiAgICAgICAgdjogMC4zNyxcbiAgICAgICAgdGllcjogJ2VuY2xhdmUnLFxuICAgICAgICBhcnJpdmVBdDogMTAuNixcbiAgICAgICAgZnJvbUlkOiAncXVhbnpob3UnLFxuICAgICAgICBub3RlOiAnVHJhbnMtUGFjaWZpYyBlbmNsYXZlIHRyYW5zcGxhbnRpbmcgdXB0dXJuZWQgZWF2ZXMgYW5kIGNsYW4taGFsbCBjb3VydHlhcmRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYmFycmllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlbmNsYXZlX2xhbmcnLFxuICAgICAgICBuYW1lOiAnUG9ydC1RdWFydGVyIExhbmd1YWdlIEJvdW5kYXJ5JyxcbiAgICAgICAgdHlwZTogJ2xhbmd1YWdlJyxcbiAgICAgICAgcG9pbnRzOiBbXG4gICAgICAgICAgeyB1OiAwLjI0NSwgdjogMC40NDUgfSxcbiAgICAgICAgICB7IHU6IDAuMjg1LCB2OiAwLjQ1NSB9LFxuICAgICAgICAgIHsgdTogMC4yOTUsIHY6IDAuNTA1IH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyaWdnZXJBdDogOC42LFxuICAgICAgICBub3RlOiAnRGlzdGluY3QgZGlhbGVjdCBhbmQgc2NyaXB0IGNvbW11bml0aWVzIGtlcHQgYXJjaGl0ZWN0dXJhbCBndWlsZHMgY2x1c3RlcmVkIGluc2lkZSBwb3J0IGVuY2xhdmVzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaGlkZGVuUm91dGU6IHtcbiAgICAgIG5hbWU6ICdNb25zb29uICYgTWFuaWxhIEdhbGxlb24gTWlncmF0aW9uIExhbmVzJyxcbiAgICAgIG5vdGU6ICdMb25nLWhhdWwgb2NlYW4gdm95YWdlcyBsaW5raW5nIEZ1amlhbiwgTWFsYWNjYSwgTWFuaWxhLCBFYXN0IEFmcmljYSwgYW5kIHRoZSBBbWVyaWNhcy4nLFxuICAgICAgcG9pbnRzOiBbXG4gICAgICAgIHsgdTogMC44MTIsIHY6IDAuNDY4IH0sXG4gICAgICAgIHsgdTogMC43NzgsIHY6IDAuNTc4IH0sXG4gICAgICAgIHsgdTogMC42MTIsIHY6IDAuNjI1IH0sXG4gICAgICAgIHsgdTogMC4yOSwgdjogMC42MzUgfSxcbiAgICAgICAgeyB1OiAwLjI2NSwgdjogMC40OCB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiB7XG4gICAgICBtZWNoYW5pc21UZXh0OlxuICAgICAgICAnUmVsb2NhdGlvbiBEaWZmdXNpb246IFBlb3BsZSBwaHlzaWNhbGx5IG1pZ3JhdGVkIGFjcm9zcyBvY2VhbnMgY2FycnlpbmcgdGhlaXIgYXJjaGl0ZWN0dXJhbCB0cmFkaXRpb25zIHRvIGRpc3RhbnQgcG9ydCBlbmNsYXZlcywgd2l0aG91dCBmaWxsaW5nIHRoZSB2YXN0IHJlZ2lvbnMgaW4gYmV0d2Vlbi4nLFxuICAgICAgYmFycmllclRleHQ6XG4gICAgICAgICdMYW5ndWFnZSBCb3VuZGFyeTogU2hhcmVkIGRpYWxlY3RzIGFuZCBraW5zaGlwIG5ldHdvcmtzIGFuY2hvcmVkIG1pZ3JhbnQgYXJ0aXNhbnMgaW5zaWRlIGRpc3RpbmN0IHBvcnQgcXVhcnRlcnMsIGxpbWl0aW5nIHJhcGlkIG91dHdhcmQgYXNzaW1pbGF0aW9uIGludG8gc3Vycm91bmRpbmcgaW5sYW5kIHByb3ZpbmNlcy4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Z1c2lvbl9jdWlzaW5lJyxcbiAgICB0aXRsZTogJ0FuZGVhbiAmIFBhY2lmaWMgRnVzaW9uIEN1aXNpbmUnLFxuICAgIGVyYTogJzE1NTBcdTIwMTMxOTAwJyxcbiAgICBzdGFydFllYXI6IDE1NTAsXG4gICAgZW5kWWVhcjogMTkwMCxcbiAgICBoZWFydGhOYW1lOiAnQW5kZWFuICYgTWVzb2FtZXJpY2FuIEhlYXJ0aHMnLFxuICAgIHRyYWl0Q2F0ZWdvcnk6ICdGdXNpb24gR2FzdHJvbm9teScsXG4gICAgYnJpZWY6XG4gICAgICAnSGlnaGxhbmQgdHViZXJzLCBjaGlsaWVzLCBhbmQgY3VyaW5nIHRlY2huaXF1ZXMgc3ByZWFkIGZyb20gdGhlIEFuZGVzIGFjcm9zcyB0aGUgQW1lcmljYXMuIE5vdGljZSBob3cgdG93ZXJpbmcgbW91bnRhaW4gY29yZGlsbGVyYXMgcmVzaGFwZSB0aGUgcmVjaXBlcyBpbnRvIHZpYnJhbnQgbmV3IHJlZ2lvbmFsIGh5YnJpZHMhJyxcbiAgICBtZWNoYW5pc206ICdzdGltdWx1cycsXG4gICAgYmFycmllcjogJ21vdW50YWluJyxcbiAgICB1bmxvY2tDb3N0OiA0MjAsXG4gICAgZHVyYXRpb246IDEyLFxuICAgIGZvY3VzOiB7IHU6IDAuMjgsIHY6IDAuNTcsIHpvb206IDEuNzUgfSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2N1c2NvJyxcbiAgICAgICAgbmFtZTogJ0N1c2NvIChIZWFydGgpJyxcbiAgICAgICAgdTogMC4zMDUsXG4gICAgICAgIHY6IDAuNjU1LFxuICAgICAgICB0aWVyOiAnaGVhcnRoJyxcbiAgICAgICAgYXJyaXZlQXQ6IDAuMixcbiAgICAgICAgbm90ZTogJ0FuZGVhbiBhZ3JpY3VsdHVyYWwgaGVhcnRoIG9mIGZyZWV6ZS1kcmllZCBwb3RhdG9lcywgcXVpbm9hLCBhbmQgYWppIHBlcHBlcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncXVpdG8nLFxuICAgICAgICBuYW1lOiAnUXVpdG8nLFxuICAgICAgICB1OiAwLjI4NSxcbiAgICAgICAgdjogMC41OCxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiAyLjAsXG4gICAgICAgIGZyb21JZDogJ2N1c2NvJyxcbiAgICAgICAgbm90ZTogJ0hpZ2hsYW5kIGNvcnJpZG9yIHNoYXJpbmcgdGVycmFjZWQgbWFpemUgYW5kIHN0ZXcgdGVjaG5pcXVlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaW1hX2Zvb2QnLFxuICAgICAgICBuYW1lOiAnTGltYSBDb2FzdCcsXG4gICAgICAgIHU6IDAuMjg4LFxuICAgICAgICB2OiAwLjYzNSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA0LjgsXG4gICAgICAgIGZyb21JZDogJ2N1c2NvJyxcbiAgICAgICAgaXNIeWJyaWQ6IHRydWUsXG4gICAgICAgIGh5YnJpZExhYmVsOiAnSHlicmlkOiBDaXRydXMgQ2V2aWNoZSAmIFRpcmFkaXRvJyxcbiAgICAgICAgbm90ZTogJ0FuZGVhbiBjaGlsaSBtYXJpbmFkZXMgbWV0IGNvYXN0YWwgc2VhZm9vZCAmIGNpdHJ1cywgY3JlYXRpbmcgYnJpZ2h0IGNldmljaGUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYm9nb3RhJyxcbiAgICAgICAgbmFtZTogJ0JvZ290XHUwMEUxJyxcbiAgICAgICAgdTogMC4yOTUsXG4gICAgICAgIHY6IDAuNTYsXG4gICAgICAgIHRpZXI6ICd0b3duJyxcbiAgICAgICAgYXJyaXZlQXQ6IDYuNCxcbiAgICAgICAgZnJvbUlkOiAncXVpdG8nLFxuICAgICAgICBpc0h5YnJpZDogdHJ1ZSxcbiAgICAgICAgaHlicmlkTGFiZWw6ICdIeWJyaWQ6IEhpZ2hsYW5kIEFqaWFjbycsXG4gICAgICAgIG5vdGU6ICdNb3VudGFpbi1iYXNpbiBzdGV3cyBmdXNlZCBuYXRpdmUgdHViZXJzIHdpdGggaW1wb3J0ZWQgaGVyYnMgYW5kIGNhcGVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtZXhpY29fY2l0eScsXG4gICAgICAgIG5hbWU6ICdNZXhpY28gQ2l0eScsXG4gICAgICAgIHU6IDAuMjE1LFxuICAgICAgICB2OiAwLjQ4NSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA4LjIsXG4gICAgICAgIGZyb21JZDogJ3F1aXRvJyxcbiAgICAgICAgaXNIeWJyaWQ6IHRydWUsXG4gICAgICAgIGh5YnJpZExhYmVsOiAnSHlicmlkOiBNb2xlICYgTWFzYSBGdXNpb24nLFxuICAgICAgICBub3RlOiAnQ2hpbGktc3BpY2Ugcm9hc3RpbmcgbWVyZ2VkIHdpdGggdHJhZGUtcm91dGUgbnV0cywgc2VzYW1lLCBhbmQgY2lubmFtb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnVlbm9zX2FpcmVzJyxcbiAgICAgICAgbmFtZTogJ0J1ZW5vcyBBaXJlcycsXG4gICAgICAgIHU6IDAuMzM1LFxuICAgICAgICB2OiAwLjc3NSxcbiAgICAgICAgdGllcjogJ2h1YicsXG4gICAgICAgIGFycml2ZUF0OiA5LjYsXG4gICAgICAgIGZyb21JZDogJ2N1c2NvJyxcbiAgICAgICAgaXNIeWJyaWQ6IHRydWUsXG4gICAgICAgIGh5YnJpZExhYmVsOiAnSHlicmlkOiBQYW1wYXMgQ2hpbWljaHVycmkgQXNhZG8nLFxuICAgICAgICBub3RlOiAnQ3Jvc3NpbmcgdGhlIHNvdXRoZXJuIEFuZGVzIHNoaWZ0ZWQgaGlnaGxhbmQgZ3JpbGxpbmcgaW50byBwYXN0b3JhbCBjYXR0bGUgYXNhZG8uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBiYXJyaWVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2FuZGVzX3JhbmdlJyxcbiAgICAgICAgbmFtZTogJ0FuZGVzIENvcmRpbGxlcmEnLFxuICAgICAgICB0eXBlOiAnbW91bnRhaW4nLFxuICAgICAgICBwb2ludHM6IFtcbiAgICAgICAgICB7IHU6IDAuMjk2LCB2OiAwLjU1IH0sXG4gICAgICAgICAgeyB1OiAwLjI5OCwgdjogMC42MiB9LFxuICAgICAgICAgIHsgdTogMC4zMDgsIHY6IDAuNyB9LFxuICAgICAgICAgIHsgdTogMC4zMDIsIHY6IDAuNzcgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJpZ2dlckF0OiAzLjksXG4gICAgICAgIHR3aXN0c1RvSHlicmlkOiB0cnVlLFxuICAgICAgICBoeWJyaWRBbm5vdW5jZW1lbnQ6ICdDT1JESUxMRVJBIFRXSVNUIFx1MjE5MiBGVVNJT04gQ1VJU0lORSEnLFxuICAgICAgICBub3RlOiAnU2hhcnAgZWxldmF0aW9uIGFuZCBjbGltYXRlIHNoaWZ0cyBhY3Jvc3MgdGhlIEFuZGVzIHByZXZlbnRlZCBoaWdobGFuZCBjcm9wcyBmcm9tIGdyb3dpbmcgaWRlbnRpY2FsbHkgb24gdGhlIGNvYXN0cyBvciBwbGFpbnMsIHNwYXJraW5nIGludmVudGl2ZSBjdWxpbmFyeSBoeWJyaWRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaGlkZGVuUm91dGU6IHtcbiAgICAgIG5hbWU6ICdRaGFwYXEgXHUwMEQxYW4gQW5kZWFuIEN1bGluYXJ5IFNwaW5lJyxcbiAgICAgIG5vdGU6ICdIaWdobGFuZCBzdG9uZSByb2FkIG5ldHdvcmsgY29ubmVjdGluZyBlY29sb2dpY2FsIHpvbmVzIGZyb20gUXVpdG8gdG8gdGhlIHNvdXRoZXJuIHBsYWlucy4nLFxuICAgICAgcG9pbnRzOiBbXG4gICAgICAgIHsgdTogMC4yMTUsIHY6IDAuNDg1IH0sXG4gICAgICAgIHsgdTogMC4yOTUsIHY6IDAuNTYgfSxcbiAgICAgICAgeyB1OiAwLjI4NSwgdjogMC41OCB9LFxuICAgICAgICB7IHU6IDAuMzA1LCB2OiAwLjY1NSB9LFxuICAgICAgICB7IHU6IDAuMzM1LCB2OiAwLjc3NSB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiB7XG4gICAgICBtZWNoYW5pc21UZXh0OlxuICAgICAgICAnU3RpbXVsdXMgRGlmZnVzaW9uOiBDb3JlIHRlY2huaXF1ZXMgKGNoaWxpIG1hcmluYWRlcywgaGVhcnRoIHJvYXN0aW5nLCB0dWJlciBzdGV3cykgaW5zcGlyZWQgY2hlZnMgYWNyb3NzIHRoZSBBbWVyaWNhcyB0byBpbnZlbnQgbmV3IGh5YnJpZCBkaXNoZXMgdGFpbG9yZWQgdG8gbG9jYWwgaW5ncmVkaWVudHMuJyxcbiAgICAgIGJhcnJpZXJUZXh0OlxuICAgICAgICAnTW91bnRhaW4gUmFuZ2U6IFRoZSBBbmRlcyBDb3JkaWxsZXJhIHNlcGFyYXRlcyBhbHBpbmUsIGNvYXN0YWwsIGFuZCBsb3dsYW5kIGVjb3N5c3RlbXNcdTIwMTR0d2lzdGluZyB0aGUgb3JpZ2luYWwgaGlnaGxhbmQgY3Vpc2luZSBpbnRvIGNvYXN0YWwgY2V2aWNoZSBhbmQgbG93bGFuZCBhc2Fkby4nLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2NlbmFyaW9CeUlkKGlkOiBzdHJpbmcpOiBTY2VuYXJpb0NvbmZpZyB7XG4gIHJldHVybiBTQ0VOQVJJT1MuZmluZCgocykgPT4gcy5pZCA9PT0gaWQpID8/IFNDRU5BUklPU1swXTtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBNYXBCYXJyaWVyLFxuICBNYXBOb2RlLFxuICBTY2VuYXJpb0NvbmZpZyxcbiAgVG9vbHRpcERhdGEsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIEJBUlJJRVJfTUVUQSxcbiAgSFlCUklEX0NPTE9SX05VTSxcbiAgTUVDSEFOSVNNX01FVEEsXG4gIFNDRU5BUklPUyxcbiAgZ2V0U2NlbmFyaW9CeUlkLFxufSBmcm9tICcuLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuLi9zeXN0ZW1zL2F1ZGlvJztcblxuZXhwb3J0IGNvbnN0IE1BUF9XID0gMjA0ODtcbmV4cG9ydCBjb25zdCBNQVBfSCA9IDEwMjQ7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWFwU2NlbmVDYWxsYmFja3Mge1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xuICBvbldhdmVVcGRhdGU6IChwcm9ncmVzczogbnVtYmVyLCB5ZWFyOiBudW1iZXIsIHBoYXNlTGFiZWw6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Ub29sdGlwOiAodGlwOiBUb29sdGlwRGF0YSB8IG51bGwpID0+IHZvaWQ7XG4gIG9uQmFycmllclR3aXN0PzogKGFubm91bmNlbWVudDogc3RyaW5nKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUmlwcGxlUHVsc2Uge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIG1heEFnZTogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgaXNIeWJyaWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBNYXBTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgY2FsbGJhY2tzITogTWFwU2NlbmVDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcgPSBTQ0VOQVJJT1NbMF07XG4gIHByaXZhdGUgcmV2ZWFsZWRSb3V0ZUlkczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG5cbiAgcHJpdmF0ZSBtYXBJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb21wYXNzU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGhlYXJ0aFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIGlua0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGhpZGRlblJvdXRlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcm91dGVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBiYXJyaWVyR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmlwcGxlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbm9kZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhYmVsT2JqZWN0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHR3aXN0Q2FsbG91dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHdhdmVUaW1lID0gMDtcbiAgcHJpdmF0ZSB3YXZlUGxheWluZyA9IHRydWU7XG4gIHByaXZhdGUgd2F2ZVNwZWVkOiAxIHwgMiA9IDE7XG4gIHByaXZhdGUgYW1iaWVudFRpdGxlTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgYW1iaWVudENsb2NrID0gMDtcblxuICBwcml2YXRlIGFjdGl2YXRlZE5vZGVJZHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHRyaWdnZXJlZEJhcnJpZXJJZHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHB1bHNlczogUmlwcGxlUHVsc2VbXSA9IFtdO1xuXG4gIC8vIENhbWVyYSBkcmFnICYgem9vbSBzdGF0ZVxuICBwcml2YXRlIGlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBjYW1TdGFydFNjcm9sbFggPSAwO1xuICBwcml2YXRlIGNhbVN0YXJ0U2Nyb2xsWSA9IDA7XG4gIHByaXZhdGUgbWluWm9vbSA9IDAuNjU7XG4gIHByaXZhdGUgbWF4Wm9vbSA9IDMuMjtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdNYXBTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgY29uZmlndXJlKGF1ZGlvOiBHYW1lQXVkaW8sIGNhbGxiYWNrczogTWFwU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCd3b3JsZF9tYXAnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCd3b3JsZF9tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL3dvcmxkX21hcF9wYXJjaG1lbnQucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2NvbXBhc3Nfcm9zZScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbXBhc3Nfcm9zZScsICdhc3NldHMvc3ByaXRlcy9jb21wYXNzX3Jvc2UucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2hlYXJ0aF9lbWJsZW0nKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdoZWFydGhfZW1ibGVtJywgJ2Fzc2V0cy9zcHJpdGVzL2hlYXJ0aF9lbWJsZW0ucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2YXRlZE5vZGVJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnRyaWdnZXJlZEJhcnJpZXJJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnU3RhcnRYID0gMDtcbiAgICB0aGlzLmRyYWdTdGFydFkgPSAwO1xuICAgIHRoaXMuY2FtU3RhcnRTY3JvbGxYID0gMDtcbiAgICB0aGlzLmNhbVN0YXJ0U2Nyb2xsWSA9IDA7XG4gICAgdGhpcy53YXZlVGltZSA9IDA7XG4gICAgdGhpcy53YXZlUGxheWluZyA9IGZhbHNlO1xuXG4gICAgLy8gMS4gUGFyY2htZW50IFdvcmxkIE1hcFxuICAgIHRoaXMubWFwSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd29ybGRfbWFwJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gTGF5ZXJlZCBHcmFwaGljcyAoYmFjayB0byBmcm9udClcbiAgICB0aGlzLmlua0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmhpZGRlblJvdXRlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMucm91dGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuICAgIHRoaXMucmlwcGxlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuICAgIHRoaXMubm9kZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMCk7XG5cbiAgICAvLyAzLiBPcm5hdGUgQ29tcGFzcyBSb3NlIFdhdGVybWFyayBpbiB0aGUgUGFjaWZpYyBjb3JuZXJcbiAgICB0aGlzLmNvbXBhc3NTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKE1BUF9XICogMC4wOTUsIE1BUF9IICogMC43OCwgJ2NvbXBhc3Nfcm9zZScpXG4gICAgICAuc2V0U2NhbGUoMC41NSlcbiAgICAgIC5zZXRBbHBoYSgwLjcyKVxuICAgICAgLnNldERlcHRoKDMpO1xuXG4gICAgLy8gNC4gUmFkaWFudCBIZWFydGggRW1ibGVtIFNwcml0ZSAocG9zaXRpb25lZCBvbiBhY3RpdmUgc2NlbmFyaW8ncyBoZWFydGgpXG4gICAgdGhpcy5oZWFydGhTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKE1BUF9XICogMC41LCBNQVBfSCAqIDAuNSwgJ2hlYXJ0aF9lbWJsZW0nKVxuICAgICAgLnNldFNjYWxlKDAuMTgpXG4gICAgICAuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gNS4gQ2FtZXJhIHNldHVwXG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgY2FtLnNldEJvdW5kcygwLCAwLCBNQVBfVywgTUFQX0gpO1xuICAgIHRoaXMudXBkYXRlTWluWm9vbSgpO1xuICAgIGNhbS5zZXRab29tKE1hdGgubWF4KHRoaXMubWluWm9vbSwgMS4wNSkpO1xuICAgIGNhbS5jZW50ZXJPbihNQVBfVyAqIDAuNTIsIE1BUF9IICogMC40NCk7XG5cbiAgICAvLyA2LiBQb2ludGVyIHBhbiAvIHpvb20gLyBob3ZlciAvIHRhcCBoYW5kbGVyc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IHBvaW50ZXIueTtcbiAgICAgIHRoaXMuY2FtU3RhcnRTY3JvbGxYID0gY2FtLnNjcm9sbFg7XG4gICAgICB0aGlzLmNhbVN0YXJ0U2Nyb2xsWSA9IGNhbS5zY3JvbGxZO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmcgJiYgcG9pbnRlci5pc0Rvd24pIHtcbiAgICAgICAgY29uc3QgZHggPSBwb2ludGVyLnggLSB0aGlzLmRyYWdTdGFydFg7XG4gICAgICAgIGNvbnN0IGR5ID0gcG9pbnRlci55IC0gdGhpcy5kcmFnU3RhcnRZO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpID4gNikge1xuICAgICAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub29sdGlwKG51bGwpO1xuICAgICAgICB9XG4gICAgICAgIGNhbS5zY3JvbGxYID0gdGhpcy5jYW1TdGFydFNjcm9sbFggLSBkeCAvIGNhbS56b29tO1xuICAgICAgICBjYW0uc2Nyb2xsWSA9IHRoaXMuY2FtU3RhcnRTY3JvbGxZIC0gZHkgLyBjYW0uem9vbTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMuYW1iaWVudFRpdGxlTW9kZSkge1xuICAgICAgICB0aGlzLmNoZWNrSG92ZXJBdChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IHdhc0NsaWNrID0gIXRoaXMuZHJhZ01vdmVkO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgICBpZiAod2FzQ2xpY2sgJiYgIXRoaXMuYW1iaWVudFRpdGxlTW9kZSkge1xuICAgICAgICB0aGlzLmNoZWNrSG92ZXJBdChwb2ludGVyLngsIHBvaW50ZXIueSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKFxuICAgICAgJ3doZWVsJyxcbiAgICAgIChcbiAgICAgICAgX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLFxuICAgICAgICBfZ2FtZU9iamVjdHM6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0W10sXG4gICAgICAgIF9keDogbnVtYmVyLFxuICAgICAgICBkeTogbnVtYmVyXG4gICAgICApID0+IHtcbiAgICAgICAgaWYgKHRoaXMuYW1iaWVudFRpdGxlTW9kZSkgcmV0dXJuO1xuICAgICAgICBjb25zdCBmYWN0b3IgPSBkeSA+IDAgPyAwLjkgOiAxLjExO1xuICAgICAgICB0aGlzLnNldFpvb21TbW9vdGgoY2FtLnpvb20gKiBmYWN0b3IpO1xuICAgICAgfVxuICAgICk7XG5cbiAgICAvLyA3LiBSZXNpemUgbGlzdGVuZXJcbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZU1pblpvb20oKTtcbiAgICAgIGlmIChjYW0uem9vbSA8IHRoaXMubWluWm9vbSkge1xuICAgICAgICBjYW0uc2V0Wm9vbSh0aGlzLm1pblpvb20pO1xuICAgICAgfVxuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJMYWJlbHMoKTtcbiAgICB9KTtcblxuICAgIC8vIExvYWQgZGVmYXVsdCBzY2VuYXJpbyB2aXN1YWxzIGluIGJhY2tncm91bmRcbiAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvLmlkLCBmYWxzZSk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uUmVhZHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWluWm9vbSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5taW5ab29tID0gTWF0aC5tYXgodyAvIE1BUF9XLCBoIC8gTUFQX0gpO1xuICB9XG5cbiAgcHVibGljIHNldFRpdGxlTW9kZShpc1RpdGxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hbWJpZW50VGl0bGVNb2RlID0gaXNUaXRsZTtcbiAgICBpZiAoIWlzVGl0bGUpIHtcbiAgICAgIHRoaXMucmVwbGF5V2F2ZSgpO1xuICAgICAgdGhpcy5mb2N1c1NjZW5hcmlvQ2FtZXJhKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRSZXZlYWxlZFJvdXRlcyhpZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgdGhpcy5yZXZlYWxlZFJvdXRlSWRzID0gbmV3IFNldChpZHMpO1xuICB9XG5cbiAgcHVibGljIGxvYWRTY2VuYXJpbyhzY2VuYXJpb0lkOiBzdHJpbmcsIGFuaW1hdGVDYW1lcmEgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpbyA9IGdldFNjZW5hcmlvQnlJZChzY2VuYXJpb0lkKTtcbiAgICB0aGlzLndhdmVUaW1lID0gMDtcbiAgICB0aGlzLndhdmVQbGF5aW5nID0gdHJ1ZTtcbiAgICB0aGlzLmFjdGl2YXRlZE5vZGVJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnRyaWdnZXJlZEJhcnJpZXJJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMuZGVzdHJveVR3aXN0Q2FsbG91dCgpO1xuICAgIHRoaXMucmVidWlsZExhYmVscygpO1xuXG4gICAgY29uc3QgaGVhcnRoID0gdGhpcy5zY2VuYXJpby5ub2Rlcy5maW5kKChuKSA9PiBuLnRpZXIgPT09ICdoZWFydGgnKSA/PyB0aGlzLnNjZW5hcmlvLm5vZGVzWzBdO1xuICAgIGlmICh0aGlzLmhlYXJ0aFNwcml0ZSAmJiBoZWFydGgpIHtcbiAgICAgIHRoaXMuaGVhcnRoU3ByaXRlLnNldFBvc2l0aW9uKGhlYXJ0aC51ICogTUFQX1csIGhlYXJ0aC52ICogTUFQX0gpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5hbWJpZW50VGl0bGVNb2RlKSB7XG4gICAgICB0aGlzLmZvY3VzU2NlbmFyaW9DYW1lcmEoYW5pbWF0ZUNhbWVyYSk7XG4gICAgfVxuICAgIHRoaXMucmVkcmF3RnJhbWUoKTtcbiAgICB0aGlzLmVtaXRXYXZlUHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHB1YmxpYyBmb2N1c1NjZW5hcmlvQ2FtZXJhKHNtb290aCA9IHRydWUpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXM/Lm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcbiAgICB0aGlzLnVwZGF0ZU1pblpvb20oKTtcbiAgICAvLyBBY2NvdW50IGZvciByaWdodC1zaWRlIGRpYWdub3NpcyBwYW5lbCBvbiB3aWRlciB2aWV3cG9ydHMgYnkgc2hpZnRpbmcgZm9jdXMgc2xpZ2h0bHkgcmlnaHRcbiAgICBjb25zdCB2aWV3VyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCBvZmZzZXRVID0gdmlld1cgPiA3NjAgPyAwLjA0NSA6IDA7XG4gICAgY29uc3QgdGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLnNjZW5hcmlvLmZvY3VzLnUgKyBvZmZzZXRVKSAqIE1BUF9XLCAwLCBNQVBfVyk7XG4gICAgY29uc3QgdGFyZ2V0WSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc2NlbmFyaW8uZm9jdXMudiAqIE1BUF9ILCAwLCBNQVBfSCk7XG4gICAgY29uc3QgdGFyZ2V0Wm9vbSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc2NlbmFyaW8uZm9jdXMuem9vbSAqICh2aWV3VyAvIDEyODApLCB0aGlzLm1pblpvb20sIHRoaXMubWF4Wm9vbSk7XG5cbiAgICBpZiAoc21vb3RoKSB7XG4gICAgICBjYW0ucGFuKHRhcmdldFgsIHRhcmdldFksIDUyMCwgJ1NpbmUuZWFzZUluT3V0JywgdHJ1ZSk7XG4gICAgICBjYW0uem9vbVRvKHRhcmdldFpvb20sIDUyMCwgJ1NpbmUuZWFzZUluT3V0JywgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNhbS5zZXRab29tKHRhcmdldFpvb20pO1xuICAgICAgY2FtLmNlbnRlck9uKHRhcmdldFgsIHRhcmdldFkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRab29tU21vb3RoKHpvb206IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcz8ubWFpbjtcbiAgICBpZiAoIWNhbSkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBQaGFzZXIuTWF0aC5DbGFtcCh6b29tLCB0aGlzLm1pblpvb20sIHRoaXMubWF4Wm9vbSk7XG4gICAgY2FtLnNldFpvb20oY2xhbXBlZCk7XG4gIH1cblxuICBwdWJsaWMgem9vbUJ5KGZhY3RvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzPy5tYWluO1xuICAgIGlmICghY2FtKSByZXR1cm47XG4gICAgdGhpcy5zZXRab29tU21vb3RoKGNhbS56b29tICogZmFjdG9yKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQbGF5aW5nKHBsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLndhdmVQbGF5aW5nID0gcGxheWluZztcbiAgfVxuXG4gIHB1YmxpYyBpc1BsYXlpbmcoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMud2F2ZVBsYXlpbmc7XG4gIH1cblxuICBwdWJsaWMgc2V0U3BlZWQoc3BlZWQ6IDEgfCAyKTogdm9pZCB7XG4gICAgdGhpcy53YXZlU3BlZWQgPSBzcGVlZDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTcGVlZCgpOiAxIHwgMiB7XG4gICAgcmV0dXJuIHRoaXMud2F2ZVNwZWVkO1xuICB9XG5cbiAgcHVibGljIHJlcGxheVdhdmUoKTogdm9pZCB7XG4gICAgdGhpcy53YXZlVGltZSA9IDA7XG4gICAgdGhpcy53YXZlUGxheWluZyA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmF0ZWROb2RlSWRzLmNsZWFyKCk7XG4gICAgdGhpcy50cmlnZ2VyZWRCYXJyaWVySWRzLmNsZWFyKCk7XG4gICAgdGhpcy5wdWxzZXMgPSBbXTtcbiAgICB0aGlzLmRlc3Ryb3lUd2lzdENhbGxvdXQoKTtcbiAgICB0aGlzLnJlZHJhd0ZyYW1lKCk7XG4gICAgdGhpcy5lbWl0V2F2ZVByb2dyZXNzKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0V2F2ZVByb2dyZXNzKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIFBoYXNlci5NYXRoLkNsYW1wKHRoaXMud2F2ZVRpbWUgLyB0aGlzLnNjZW5hcmlvLmR1cmF0aW9uLCAwLCAxKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDYW1lcmFTbmFwc2hvdCgpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6b29tOiBudW1iZXIgfSB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzPy5tYWluO1xuICAgIGlmICghY2FtKSByZXR1cm4geyB4OiAwLCB5OiAwLCB6b29tOiAxIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IE1hdGgucm91bmQoY2FtLm1pZFBvaW50LngpLFxuICAgICAgeTogTWF0aC5yb3VuZChjYW0ubWlkUG9pbnQueSksXG4gICAgICB6b29tOiBOdW1iZXIoY2FtLnpvb20udG9GaXhlZCgyKSksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwV2F2ZShkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZT8uaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHRTZWNvbmRzLCAwKSwgMC4yNSk7XG5cbiAgICB0aGlzLmFtYmllbnRDbG9jayArPSBkdDtcbiAgICBpZiAodGhpcy5jb21wYXNzU3ByaXRlKSB7XG4gICAgICB0aGlzLmNvbXBhc3NTcHJpdGUucm90YXRpb24gPSBNYXRoLnNpbih0aGlzLmFtYmllbnRDbG9jayAqIDAuNDUpICogMC4wNjtcbiAgICB9XG5cbiAgICAvLyBQdWxzZSBoZWFydGggZW1ibGVtIGdlbnRseVxuICAgIGlmICh0aGlzLmhlYXJ0aFNwcml0ZSkge1xuICAgICAgY29uc3QgcyA9IDAuMTc1ICsgTWF0aC5zaW4odGhpcy5hbWJpZW50Q2xvY2sgKiAzLjIpICogMC4wMTQ7XG4gICAgICB0aGlzLmhlYXJ0aFNwcml0ZS5zZXRTY2FsZShzKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZXhwYW5kaW5nIHJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucHVsc2VzW2ldLmFnZSArPSBkdDtcbiAgICAgIGlmICh0aGlzLnB1bHNlc1tpXS5hZ2UgPj0gdGhpcy5wdWxzZXNbaV0ubWF4QWdlKSB7XG4gICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IHRpdGxlIGRlbW8gbG9vcFxuICAgIGlmICh0aGlzLmFtYmllbnRUaXRsZU1vZGUpIHtcbiAgICAgIGlmIChNYXRoLmZsb29yKCh0aGlzLmFtYmllbnRDbG9jayAtIGR0KSAqIDEuMSkgPCBNYXRoLmZsb29yKHRoaXMuYW1iaWVudENsb2NrICogMS4xKSkge1xuICAgICAgICBjb25zdCBkZW1vTm9kZSA9IHRoaXMuc2NlbmFyaW8ubm9kZXNbTWF0aC5mbG9vcih0aGlzLmFtYmllbnRDbG9jayAqIDEuMSkgJSB0aGlzLnNjZW5hcmlvLm5vZGVzLmxlbmd0aF07XG4gICAgICAgIGlmIChkZW1vTm9kZSkge1xuICAgICAgICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgICAgICAgeDogZGVtb05vZGUudSAqIE1BUF9XLFxuICAgICAgICAgICAgeTogZGVtb05vZGUudiAqIE1BUF9ILFxuICAgICAgICAgICAgYWdlOiAwLFxuICAgICAgICAgICAgbWF4QWdlOiAyLjIsXG4gICAgICAgICAgICBtYXhSYWRpdXM6IDk1LFxuICAgICAgICAgICAgY29sb3I6IE1FQ0hBTklTTV9NRVRBW3RoaXMuc2NlbmFyaW8ubWVjaGFuaXNtXS5jb2xvck51bSxcbiAgICAgICAgICAgIGlzSHlicmlkOiBmYWxzZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy53YXZlVGltZSA9ICh0aGlzLndhdmVUaW1lICsgZHQgKiAwLjg1KSAlICh0aGlzLnNjZW5hcmlvLmR1cmF0aW9uICsgMS41KTtcbiAgICAgIHRoaXMucmVkcmF3RnJhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy53YXZlUGxheWluZykge1xuICAgICAgdGhpcy53YXZlVGltZSArPSBkdCAqIHRoaXMud2F2ZVNwZWVkO1xuICAgICAgaWYgKHRoaXMud2F2ZVRpbWUgPiB0aGlzLnNjZW5hcmlvLmR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMud2F2ZVRpbWUgPSB0aGlzLnNjZW5hcmlvLmR1cmF0aW9uO1xuICAgICAgICB0aGlzLndhdmVQbGF5aW5nID0gZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIFRyaWdnZXIgbm9kZSBhcnJpdmFsc1xuICAgICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc2NlbmFyaW8ubm9kZXMpIHtcbiAgICAgICAgaWYgKHRoaXMud2F2ZVRpbWUgPj0gbm9kZS5hcnJpdmVBdCAmJiAhdGhpcy5hY3RpdmF0ZWROb2RlSWRzLmhhcyhub2RlLmlkKSkge1xuICAgICAgICAgIHRoaXMuYWN0aXZhdGVkTm9kZUlkcy5hZGQobm9kZS5pZCk7XG4gICAgICAgICAgY29uc3QgY29sb3IgPSBub2RlLmlzSHlicmlkXG4gICAgICAgICAgICA/IEhZQlJJRF9DT0xPUl9OVU1cbiAgICAgICAgICAgIDogTUVDSEFOSVNNX01FVEFbdGhpcy5zY2VuYXJpby5tZWNoYW5pc21dLmNvbG9yTnVtO1xuICAgICAgICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgICAgICAgeDogbm9kZS51ICogTUFQX1csXG4gICAgICAgICAgICB5OiBub2RlLnYgKiBNQVBfSCxcbiAgICAgICAgICAgIGFnZTogMCxcbiAgICAgICAgICAgIG1heEFnZTogbm9kZS50aWVyID09PSAnaGVhcnRoJyA/IDIuNCA6IDEuNyxcbiAgICAgICAgICAgIG1heFJhZGl1czogbm9kZS50aWVyID09PSAnaGVhcnRoJyA/IDExMCA6IG5vZGUudGllciA9PT0gJ2h1YicgPyA3OCA6IDU2LFxuICAgICAgICAgICAgY29sb3IsXG4gICAgICAgICAgICBpc0h5YnJpZDogQm9vbGVhbihub2RlLmlzSHlicmlkKSxcbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIC8vIERpc3RpbmN0IFNGWCBwZXIgZGlmZnVzaW9uIHR5cGVcbiAgICAgICAgICBpZiAodGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdjb250YWdpb3VzJykge1xuICAgICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUlua0JsZWVkKCk7XG4gICAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjZW5hcmlvLm1lY2hhbmlzbSA9PT0gJ2hpZXJhcmNoaWNhbCcgJiYgbm9kZS50aWVyID09PSAnaHViJykge1xuICAgICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUp1bXAoKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVJpcHBsZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBUcmlnZ2VyIGJhcnJpZXIgaW50ZXJhY3Rpb25zXG4gICAgICBmb3IgKGNvbnN0IGJhcnJpZXIgb2YgdGhpcy5zY2VuYXJpby5iYXJyaWVycykge1xuICAgICAgICBpZiAodGhpcy53YXZlVGltZSA+PSBiYXJyaWVyLnRyaWdnZXJBdCAmJiAhdGhpcy50cmlnZ2VyZWRCYXJyaWVySWRzLmhhcyhiYXJyaWVyLmlkKSkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlcmVkQmFycmllcklkcy5hZGQoYmFycmllci5pZCk7XG4gICAgICAgICAgY29uc3QgbWlkID0gYmFycmllci5wb2ludHNbTWF0aC5mbG9vcihiYXJyaWVyLnBvaW50cy5sZW5ndGggLyAyKV07XG4gICAgICAgICAgaWYgKGJhcnJpZXIudHdpc3RzVG9IeWJyaWQgJiYgbWlkKSB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5QmFycmllclR3aXN0KCk7XG4gICAgICAgICAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgICAgICAgICAgeDogbWlkLnUgKiBNQVBfVyxcbiAgICAgICAgICAgICAgeTogbWlkLnYgKiBNQVBfSCxcbiAgICAgICAgICAgICAgYWdlOiAwLFxuICAgICAgICAgICAgICBtYXhBZ2U6IDIuMixcbiAgICAgICAgICAgICAgbWF4UmFkaXVzOiAxMzUsXG4gICAgICAgICAgICAgIGNvbG9yOiBIWUJSSURfQ09MT1JfTlVNLFxuICAgICAgICAgICAgICBpc0h5YnJpZDogdHJ1ZSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy5zcGF3blR3aXN0Q2FsbG91dChcbiAgICAgICAgICAgICAgbWlkLnUgKiBNQVBfVyxcbiAgICAgICAgICAgICAgbWlkLnYgKiBNQVBfSCAtIDI2LFxuICAgICAgICAgICAgICBiYXJyaWVyLmh5YnJpZEFubm91bmNlbWVudCA/PyAnQkFSUklFUiBUV0lTVCBcdTIxOTIgSFlCUklEIEFEQVBUQVRJT04hJ1xuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkJhcnJpZXJUd2lzdD8uKFxuICAgICAgICAgICAgICBiYXJyaWVyLmh5YnJpZEFubm91bmNlbWVudCA/PyAnQmFycmllciBUd2lzdDogSHlicmlkIFZhcmlhbnQgRW1lcmdlZCEnXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmVtaXRXYXZlUHJvZ3Jlc3MoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZHJhd0ZyYW1lKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0ZXBXYXZlKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRXYXZlUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLmdldFdhdmVQcm9ncmVzcygpO1xuICAgIGNvbnN0IHllYXIgPSBNYXRoLnJvdW5kKFxuICAgICAgUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuc2NlbmFyaW8uc3RhcnRZZWFyLCB0aGlzLnNjZW5hcmlvLmVuZFllYXIsIHByb2dyZXNzKVxuICAgICk7XG4gICAgbGV0IHBoYXNlTGFiZWwgPSAnSGVhcnRoIElnbml0aW5nXHUyMDI2JztcbiAgICBpZiAocHJvZ3Jlc3MgPiAwLjg4KSB7XG4gICAgICBwaGFzZUxhYmVsID0gJ1dhdmUgQ29tcGxldGUgXHUyMDE0IFJlYWR5IHRvIERpYWdub3NlJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8ubWVjaGFuaXNtID09PSAnc3RpbXVsdXMnICYmIHRoaXMudHJpZ2dlcmVkQmFycmllcklkcy5zaXplID4gMCkge1xuICAgICAgcGhhc2VMYWJlbCA9ICdCYXJyaWVyIFR3aXN0OiBIeWJyaWQgVmFyaWFudCBTcHJlYWRpbmcnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdjb250YWdpb3VzJyAmJiBwcm9ncmVzcyA+IDAuMTUpIHtcbiAgICAgIHBoYXNlTGFiZWwgPSAnSW5rIEJsZWVkaW5nIEFjcm9zcyBCb3JkZXJzXHUyMDI2JztcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8ubWVjaGFuaXNtID09PSAnaGllcmFyY2hpY2FsJyAmJiBwcm9ncmVzcyA+IDAuNjUpIHtcbiAgICAgIHBoYXNlTGFiZWwgPSAnVHJpY2tsaW5nIHRvIFJlZ2lvbmFsIFRvd25zXHUyMDI2JztcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8ubWVjaGFuaXNtID09PSAnaGllcmFyY2hpY2FsJyAmJiBwcm9ncmVzcyA+IDAuMTIpIHtcbiAgICAgIHBoYXNlTGFiZWwgPSAnTGVhcGluZyBCZXR3ZWVuIE1ham9yIEh1YnNcdTIwMjYnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdyZWxvY2F0aW9uJyAmJiBwcm9ncmVzcyA+IDAuMTUpIHtcbiAgICAgIHBoYXNlTGFiZWwgPSAnTWlncmF0aW5nIHRvIERpc3RhbnQgRW5jbGF2ZXNcdTIwMjYnO1xuICAgIH1cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25XYXZlVXBkYXRlKHByb2dyZXNzLCB5ZWFyLCBwaGFzZUxhYmVsKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJMYWJlbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy5sYWJlbE9iamVjdHMpIHtcbiAgICAgIGxibC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMubGFiZWxPYmplY3RzID0gW107XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRMYWJlbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckxhYmVscygpO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNjZW5hcmlvLm5vZGVzKSB7XG4gICAgICBjb25zdCB4ID0gbm9kZS51ICogTUFQX1c7XG4gICAgICBjb25zdCB5ID0gbm9kZS52ICogTUFQX0g7XG4gICAgICBjb25zdCBpc01ham9yID0gbm9kZS50aWVyID09PSAnaGVhcnRoJyB8fCBub2RlLnRpZXIgPT09ICdodWInIHx8IG5vZGUudGllciA9PT0gJ2VuY2xhdmUnO1xuICAgICAgY29uc3QgcGFkID0gaXNNYWpvciA/IDE4IDogMTM7XG4gICAgICBsZXQgbHggPSB4O1xuICAgICAgbGV0IGx5ID0geSArIHBhZDtcbiAgICAgIGxldCBveCA9IDAuNTtcbiAgICAgIGxldCBveSA9IDA7XG4gICAgICBpZiAobm9kZS5sYWJlbFBvcyA9PT0gJ2Fib3ZlJykge1xuICAgICAgICBseSA9IHkgLSBwYWQ7XG4gICAgICAgIG95ID0gMTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5sYWJlbFBvcyA9PT0gJ2xlZnQnKSB7XG4gICAgICAgIGx4ID0geCAtIHBhZDtcbiAgICAgICAgbHkgPSB5O1xuICAgICAgICBveCA9IDE7XG4gICAgICAgIG95ID0gMC41O1xuICAgICAgfSBlbHNlIGlmIChub2RlLmxhYmVsUG9zID09PSAncmlnaHQnKSB7XG4gICAgICAgIGx4ID0geCArIHBhZDtcbiAgICAgICAgbHkgPSB5O1xuICAgICAgICBveCA9IDA7XG4gICAgICAgIG95ID0gMC41O1xuICAgICAgfVxuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQobHgsIGx5LCBub2RlLm5hbWUucmVwbGFjZSgnIChIZWFydGgpJywgJycpLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGlzTWFqb3IgPyAnMTVweCcgOiAnMTJweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiBpc01ham9yID8gJ2JvbGQnIDogJ25vcm1hbCcsXG4gICAgICAgICAgY29sb3I6ICcjMjYxYzEyJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDI0OCwgMjQwLCAyMjIsIDAuODgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDUsIHJpZ2h0OiA1LCB0b3A6IDIsIGJvdHRvbTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKG94LCBveSlcbiAgICAgICAgLnNldERlcHRoKDEzKVxuICAgICAgICAuc2V0QWxwaGEoMC40KTtcbiAgICAgIHR4dC5zZXREYXRhKCdub2RlSWQnLCBub2RlLmlkKTtcbiAgICAgIHRoaXMubGFiZWxPYmplY3RzLnB1c2godHh0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRlc3Ryb3lUd2lzdENhbGxvdXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHdpc3RDYWxsb3V0KSB7XG4gICAgICB0aGlzLnR3aXN0Q2FsbG91dC5kZXN0cm95KCk7XG4gICAgICB0aGlzLnR3aXN0Q2FsbG91dCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blR3aXN0Q2FsbG91dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5kZXN0cm95VHdpc3RDYWxsb3V0KCk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIG1lc3NhZ2UsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmY1ZjgnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjYTYxZTRkJyxcbiAgICAgICAgcGFkZGluZzogeyBsZWZ0OiA4LCByaWdodDogOCwgdG9wOiA0LCBib3R0b206IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgxNik7XG4gICAgdGhpcy50d2lzdENhbGxvdXQgPSB0eHQ7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSAxNixcbiAgICAgIGR1cmF0aW9uOiA1MDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3RnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5pbmtHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuaGlkZGVuUm91dGVHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMucm91dGVHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuYmFycmllckdyYXBoaWNzLmNsZWFyKCk7XG4gICAgdGhpcy5yaXBwbGVHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMubm9kZUdyYXBoaWNzLmNsZWFyKCk7XG5cbiAgICBjb25zdCBtZWNoQ29sb3IgPSBNRUNIQU5JU01fTUVUQVt0aGlzLnNjZW5hcmlvLm1lY2hhbmlzbV0uY29sb3JOdW07XG4gICAgY29uc3Qgbm9kZU1hcCA9IG5ldyBNYXA8c3RyaW5nLCBNYXBOb2RlPih0aGlzLnNjZW5hcmlvLm5vZGVzLm1hcCgobikgPT4gW24uaWQsIG5dKSk7XG5cbiAgICAvLyAxLiBEcmF3IFJldmVhbGVkIEhpZGRlbiBIaXN0b3JpY2FsIFRyYWRlIFJvdXRlcyBhY3Jvc3MgdGhlIHdvcmxkIGF0bGFzIChnb2xkZW4gZmlsaWdyZWUpXG4gICAgZm9yIChjb25zdCBzYyBvZiBTQ0VOQVJJT1MpIHtcbiAgICAgIGlmICghdGhpcy5yZXZlYWxlZFJvdXRlSWRzLmhhcyhzYy5pZCkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcHRzID0gc2MuaGlkZGVuUm91dGUucG9pbnRzO1xuICAgICAgaWYgKHB0cy5sZW5ndGggPCAyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGlzQ3VycmVudCA9IHNjLmlkID09PSB0aGlzLnNjZW5hcmlvLmlkO1xuICAgICAgdGhpcy5oaWRkZW5Sb3V0ZUdyYXBoaWNzLmxpbmVTdHlsZShpc0N1cnJlbnQgPyA0LjUgOiAyLjUsIDB4ZDk5YjI2LCBpc0N1cnJlbnQgPyAwLjg1IDogMC40Mik7XG4gICAgICB0aGlzLmhpZGRlblJvdXRlR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmhpZGRlblJvdXRlR3JhcGhpY3MubW92ZVRvKHB0c1swXS51ICogTUFQX1csIHB0c1swXS52ICogTUFQX0gpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdGhpcy5oaWRkZW5Sb3V0ZUdyYXBoaWNzLmxpbmVUbyhwdHNbaV0udSAqIE1BUF9XLCBwdHNbaV0udiAqIE1BUF9IKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaGlkZGVuUm91dGVHcmFwaGljcy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIFNoaW1tZXJpbmcgZ29sZCBkdXN0IGJlYWRzIGFsb25nIGN1cnJlbnQgcmV2ZWFsZWQgcm91dGVcbiAgICAgIGlmIChpc0N1cnJlbnQpIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgdCA9ICh0aGlzLmFtYmllbnRDbG9jayAqIDAuNDUgKyBpICogMC4yNykgJSAxO1xuICAgICAgICAgIGNvbnN0IGd4ID0gUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS51ICogTUFQX1csIHB0c1tpICsgMV0udSAqIE1BUF9XLCB0KTtcbiAgICAgICAgICBjb25zdCBneSA9IFBoYXNlci5NYXRoLkxpbmVhcihwdHNbaV0udiAqIE1BUF9ILCBwdHNbaSArIDFdLnYgKiBNQVBfSCwgdCk7XG4gICAgICAgICAgdGhpcy5oaWRkZW5Sb3V0ZUdyYXBoaWNzLmZpbGxTdHlsZSgweGZmZWM5OSwgMC45Mik7XG4gICAgICAgICAgdGhpcy5oaWRkZW5Sb3V0ZUdyYXBoaWNzLmZpbGxDaXJjbGUoZ3gsIGd5LCAzLjgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ29udGFnaW91cyBEaWZmdXNpb246IEFuaW1hdGVkIEluayBCbGVlZGluZyBhY3Jvc3MgcmVnaW9uYWwgYm9yZGVyc1xuICAgIGlmICh0aGlzLnNjZW5hcmlvLm1lY2hhbmlzbSA9PT0gJ2NvbnRhZ2lvdXMnKSB7XG4gICAgICBmb3IgKGxldCBpZHggPSAwOyBpZHggPCB0aGlzLnNjZW5hcmlvLm5vZGVzLmxlbmd0aDsgaWR4KyspIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuc2NlbmFyaW8ubm9kZXNbaWR4XTtcbiAgICAgICAgY29uc3QgZWxhcHNlZCA9IHRoaXMud2F2ZVRpbWUgLSBub2RlLmFycml2ZUF0O1xuICAgICAgICBpZiAoZWxhcHNlZCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZ3JvdyA9IFBoYXNlci5NYXRoLkNsYW1wKGVsYXBzZWQgLyAyLjYsIDAsIDEpO1xuICAgICAgICBjb25zdCBlYXNlZCA9IDEgLSBNYXRoLnBvdygxIC0gZ3JvdywgMyk7XG4gICAgICAgIGNvbnN0IGN4ID0gbm9kZS51ICogTUFQX1c7XG4gICAgICAgIGNvbnN0IGN5ID0gbm9kZS52ICogTUFQX0g7XG4gICAgICAgIGNvbnN0IGJhc2VSID0gKG5vZGUudGllciA9PT0gJ2hlYXJ0aCcgPyA4NCA6IG5vZGUudGllciA9PT0gJ2h1YicgPyA2OCA6IDU0KSAqIGVhc2VkO1xuXG4gICAgICAgIC8vIE91dGVyIHRyYW5zbHVjZW50IHBhcmNobWVudCBpbmsgd2FzaCAobXVsdGktbG9iZWQgb3JnYW5pYyBibGVlZClcbiAgICAgICAgdGhpcy5pbmtHcmFwaGljcy5maWxsU3R5bGUobWVjaENvbG9yLCAwLjE2KTtcbiAgICAgICAgdGhpcy5kcmF3T3JnYW5pY0lua0Jsb3QodGhpcy5pbmtHcmFwaGljcywgY3gsIGN5LCBiYXNlUiAqIDEuMjQsIGlkeCAqIDEuNywgdGhpcy5hbWJpZW50Q2xvY2spO1xuXG4gICAgICAgIC8vIE1pZCBwaWdtZW50IGxheWVyXG4gICAgICAgIHRoaXMuaW5rR3JhcGhpY3MuZmlsbFN0eWxlKG1lY2hDb2xvciwgMC4yNCk7XG4gICAgICAgIHRoaXMuZHJhd09yZ2FuaWNJbmtCbG90KHRoaXMuaW5rR3JhcGhpY3MsIGN4LCBjeSwgYmFzZVIgKiAwLjg2LCBpZHggKiAyLjMgKyAwLjksIHRoaXMuYW1iaWVudENsb2NrKTtcblxuICAgICAgICAvLyBDYXBpbGxhcnkgaW5rIHRlbmRyaWxzIGJsZWVkaW5nIHRvd2FyZCBwYXJlbnQvbmVpZ2hib3IgYm9yZGVyXG4gICAgICAgIGlmIChub2RlLmZyb21JZCkge1xuICAgICAgICAgIGNvbnN0IHBhcmVudCA9IG5vZGVNYXAuZ2V0KG5vZGUuZnJvbUlkKTtcbiAgICAgICAgICBpZiAocGFyZW50KSB7XG4gICAgICAgICAgICBjb25zdCBweCA9IHBhcmVudC51ICogTUFQX1c7XG4gICAgICAgICAgICBjb25zdCBweSA9IHBhcmVudC52ICogTUFQX0g7XG4gICAgICAgICAgICB0aGlzLmlua0dyYXBoaWNzLmxpbmVTdHlsZSgxOCAqIGVhc2VkLCBtZWNoQ29sb3IsIDAuMTUpO1xuICAgICAgICAgICAgdGhpcy5pbmtHcmFwaGljcy5iZWdpblBhdGgoKTtcbiAgICAgICAgICAgIHRoaXMuaW5rR3JhcGhpY3MubW92ZVRvKHB4LCBweSk7XG4gICAgICAgICAgICB0aGlzLmlua0dyYXBoaWNzLmxpbmVUbyhjeCwgY3kpO1xuICAgICAgICAgICAgdGhpcy5pbmtHcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gRGlmZnVzaW9uIE5ldHdvcmsgUm91dGVzICYgVHJhdmVsaW5nIFdhdmUgU3BhcmtzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc2NlbmFyaW8ubm9kZXMpIHtcbiAgICAgIGlmICghbm9kZS5mcm9tSWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGFyZW50ID0gbm9kZU1hcC5nZXQobm9kZS5mcm9tSWQpO1xuICAgICAgaWYgKCFwYXJlbnQpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB4MSA9IHBhcmVudC51ICogTUFQX1c7XG4gICAgICBjb25zdCB5MSA9IHBhcmVudC52ICogTUFQX0g7XG4gICAgICBjb25zdCB4MiA9IG5vZGUudSAqIE1BUF9XO1xuICAgICAgY29uc3QgeTIgPSBub2RlLnYgKiBNQVBfSDtcblxuICAgICAgLy8gU3VidGxlIGNhcnRvZ3JhcGhpYyBmYWludCBndWlkZSBsaW5lIGJlZm9yZSB3YXZlIGFycml2ZXNcbiAgICAgIHRoaXMucm91dGVHcmFwaGljcy5saW5lU3R5bGUoMS40LCAweDVjNGEzOCwgMC4yKTtcbiAgICAgIHRoaXMuZHJhd0N1cnZlZFBhdGgodGhpcy5yb3V0ZUdyYXBoaWNzLCB4MSwgeTEsIHgyLCB5MiwgMSwgdGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdyZWxvY2F0aW9uJywgMC4yKTtcblxuICAgICAgY29uc3Qgc3RhcnRUID0gTWF0aC5tYXgoMCwgcGFyZW50LmFycml2ZUF0KTtcbiAgICAgIGNvbnN0IGVuZFQgPSBNYXRoLm1heChzdGFydFQgKyAwLjQsIG5vZGUuYXJyaXZlQXQpO1xuICAgICAgY29uc3Qgc2VnUHJvZ3Jlc3MgPSBQaGFzZXIuTWF0aC5DbGFtcCgodGhpcy53YXZlVGltZSAtIHN0YXJ0VCkgLyAoZW5kVCAtIHN0YXJ0VCksIDAsIDEpO1xuICAgICAgaWYgKHNlZ1Byb2dyZXNzIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBpc0h5YnJpZEFyYyA9IEJvb2xlYW4obm9kZS5pc0h5YnJpZCk7XG4gICAgICBjb25zdCBsaW5lQ29sb3IgPSBpc0h5YnJpZEFyYyA/IEhZQlJJRF9DT0xPUl9OVU0gOiBtZWNoQ29sb3I7XG4gICAgICBjb25zdCBpc0p1bXAgPVxuICAgICAgICB0aGlzLnNjZW5hcmlvLm1lY2hhbmlzbSA9PT0gJ2hpZXJhcmNoaWNhbCcgfHwgdGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdyZWxvY2F0aW9uJztcbiAgICAgIGNvbnN0IGFyY0xpZnQgPSBpc0p1bXAgPyAwLjIyIDogMC4wODtcblxuICAgICAgLy8gR2xvdyB1bmRlci1zdHJva2VcbiAgICAgIHRoaXMucm91dGVHcmFwaGljcy5saW5lU3R5bGUoaXNKdW1wID8gNiA6IDQuNSwgbGluZUNvbG9yLCAwLjI1KTtcbiAgICAgIHRoaXMuZHJhd0N1cnZlZFBhdGgoXG4gICAgICAgIHRoaXMucm91dGVHcmFwaGljcyxcbiAgICAgICAgeDEsXG4gICAgICAgIHkxLFxuICAgICAgICB4MixcbiAgICAgICAgeTIsXG4gICAgICAgIHNlZ1Byb2dyZXNzLFxuICAgICAgICB0aGlzLnNjZW5hcmlvLm1lY2hhbmlzbSA9PT0gJ3JlbG9jYXRpb24nLFxuICAgICAgICBhcmNMaWZ0XG4gICAgICApO1xuXG4gICAgICAvLyBDcmlzcCBtYWluIGx1bWlub3VzIHN0cm9rZVxuICAgICAgdGhpcy5yb3V0ZUdyYXBoaWNzLmxpbmVTdHlsZShpc0p1bXAgPyAyLjggOiAyLjIsIGxpbmVDb2xvciwgMC45Mik7XG4gICAgICB0aGlzLmRyYXdDdXJ2ZWRQYXRoKFxuICAgICAgICB0aGlzLnJvdXRlR3JhcGhpY3MsXG4gICAgICAgIHgxLFxuICAgICAgICB5MSxcbiAgICAgICAgeDIsXG4gICAgICAgIHkyLFxuICAgICAgICBzZWdQcm9ncmVzcyxcbiAgICAgICAgdGhpcy5zY2VuYXJpby5tZWNoYW5pc20gPT09ICdyZWxvY2F0aW9uJyxcbiAgICAgICAgYXJjTGlmdFxuICAgICAgKTtcblxuICAgICAgLy8gVHJhdmVsaW5nIHNwYXJrIGhlYWQgd2hpbGUgaW4gZmxpZ2h0XG4gICAgICBpZiAoc2VnUHJvZ3Jlc3MgPiAwLjAyICYmIHNlZ1Byb2dyZXNzIDwgMC45OSkge1xuICAgICAgICBjb25zdCBwdCA9IHRoaXMuc2FtcGxlUXVhZHJhdGljKHgxLCB5MSwgeDIsIHkyLCBzZWdQcm9ncmVzcywgYXJjTGlmdCk7XG4gICAgICAgIHRoaXMucm91dGVHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgICB0aGlzLnJvdXRlR3JhcGhpY3MuZmlsbENpcmNsZShwdC54LCBwdC55LCA0LjUpO1xuICAgICAgICB0aGlzLnJvdXRlR3JhcGhpY3MubGluZVN0eWxlKDIuMiwgbGluZUNvbG9yLCAwLjk1KTtcbiAgICAgICAgdGhpcy5yb3V0ZUdyYXBoaWNzLnN0cm9rZUNpcmNsZShwdC54LCBwdC55LCA3LjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEdlb2dyYXBoaWNhbCAvIEN1bHR1cmFsIEJhcnJpZXJzXG4gICAgZm9yIChjb25zdCBiYXJyaWVyIG9mIHRoaXMuc2NlbmFyaW8uYmFycmllcnMpIHtcbiAgICAgIHRoaXMuZHJhd0JhcnJpZXIoYmFycmllcik7XG4gICAgfVxuXG4gICAgLy8gNS4gTHVtaW5vdXMgRXhwYW5kaW5nIERpZmZ1c2lvbiBSaXBwbGVzXG4gICAgZm9yIChjb25zdCBwdWxzZSBvZiB0aGlzLnB1bHNlcykge1xuICAgICAgY29uc3QgdCA9IHB1bHNlLmFnZSAvIHB1bHNlLm1heEFnZTtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IFBoYXNlci5NYXRoLkxpbmVhcigxMCwgcHVsc2UubWF4UmFkaXVzLCAxIC0gTWF0aC5wb3coMSAtIHQsIDIuMikpO1xuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHQpICogMC44NTtcbiAgICAgIHRoaXMucmlwcGxlR3JhcGhpY3MubGluZVN0eWxlKDMuMiAqICgxIC0gdCAqIDAuNSksIHB1bHNlLmNvbG9yLCBhbHBoYSk7XG4gICAgICBpZiAocHVsc2UuaXNIeWJyaWQpIHtcbiAgICAgICAgdGhpcy5kcmF3RGlhbW9uZCh0aGlzLnJpcHBsZUdyYXBoaWNzLCBwdWxzZS54LCBwdWxzZS55LCByYWRpdXMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yaXBwbGVHcmFwaGljcy5zdHJva2VDaXJjbGUocHVsc2UueCwgcHVsc2UueSwgcmFkaXVzKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmlwcGxlR3JhcGhpY3MubGluZVN0eWxlKDEuNCwgMHhmZmZmZmYsIGFscGhhICogMC42KTtcbiAgICAgIHRoaXMucmlwcGxlR3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHB1bHNlLngsIHB1bHNlLnksIHJhZGl1cyAqIDAuNzIpO1xuICAgIH1cblxuICAgIC8vIDYuIENpdHkgLyBIZWFydGggLyBFbmNsYXZlIE5vZGVzICYgTGFiZWxzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc2NlbmFyaW8ubm9kZXMpIHtcbiAgICAgIGNvbnN0IHggPSBub2RlLnUgKiBNQVBfVztcbiAgICAgIGNvbnN0IHkgPSBub2RlLnYgKiBNQVBfSDtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMud2F2ZVRpbWUgPj0gbm9kZS5hcnJpdmVBdDtcbiAgICAgIGNvbnN0IGNvbG9yID0gbm9kZS5pc0h5YnJpZCA/IEhZQlJJRF9DT0xPUl9OVU0gOiBtZWNoQ29sb3I7XG4gICAgICBjb25zdCByYWRpdXMgPVxuICAgICAgICBub2RlLnRpZXIgPT09ICdoZWFydGgnID8gMTQgOiBub2RlLnRpZXIgPT09ICdodWInID8gMTAgOiBub2RlLnRpZXIgPT09ICdlbmNsYXZlJyA/IDkgOiA2LjU7XG5cbiAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgLy8gTHVtaW5vdXMgb3V0ZXIgaGFsb1xuICAgICAgICBjb25zdCBoYWxvUHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5hbWJpZW50Q2xvY2sgKiA0ICsgeCAqIDAuMDEpICogMC4xNDtcbiAgICAgICAgdGhpcy5ub2RlR3JhcGhpY3MuZmlsbFN0eWxlKGNvbG9yLCAwLjI0KTtcbiAgICAgICAgdGhpcy5ub2RlR3JhcGhpY3MuZmlsbENpcmNsZSh4LCB5LCByYWRpdXMgKiAyLjEgKiBoYWxvUHVsc2UpO1xuXG4gICAgICAgIGlmIChub2RlLmlzSHlicmlkKSB7XG4gICAgICAgICAgLy8gRGlzdGluY3QgZGlhbW9uZCBiYWRnZSBmb3IgU3RpbXVsdXMgSHlicmlkIGFkYXB0YXRpb25cbiAgICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5saW5lU3R5bGUoMi42LCBIWUJSSURfQ09MT1JfTlVNLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLmRyYXdEaWFtb25kKHRoaXMubm9kZUdyYXBoaWNzLCB4LCB5LCByYWRpdXMgKiAxLjY1KTtcbiAgICAgICAgfSBlbHNlIGlmIChub2RlLnRpZXIgPT09ICdodWInKSB7XG4gICAgICAgICAgLy8gRG91YmxlIHJpbmcgZm9yIG1ham9yIHVyYmFuIGh1YnNcbiAgICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5saW5lU3R5bGUoMi4yLCBjb2xvciwgMC45NSk7XG4gICAgICAgICAgdGhpcy5ub2RlR3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHgsIHksIHJhZGl1cyArIDQuNSk7XG4gICAgICAgIH0gZWxzZSBpZiAobm9kZS50aWVyID09PSAnZW5jbGF2ZScpIHtcbiAgICAgICAgICAvLyBBbmNob3Igc3F1YXJlIHJpbmcgZm9yIGRpc3RhbnQgcmVsb2NhdGlvbiBlbmNsYXZlc1xuICAgICAgICAgIHRoaXMubm9kZUdyYXBoaWNzLmxpbmVTdHlsZSgyLjIsIGNvbG9yLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5zdHJva2VSZWN0KHggLSByYWRpdXMgLSAzLCB5IC0gcmFkaXVzIC0gMywgKHJhZGl1cyArIDMpICogMiwgKHJhZGl1cyArIDMpICogMik7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5maWxsU3R5bGUoY29sb3IsIDEpO1xuICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5maWxsQ2lyY2xlKHgsIHksIHJhZGl1cyk7XG4gICAgICAgIHRoaXMubm9kZUdyYXBoaWNzLmxpbmVTdHlsZSgyLCAweGZmZjhlNywgMC45NSk7XG4gICAgICAgIHRoaXMubm9kZUdyYXBoaWNzLnN0cm9rZUNpcmNsZSh4LCB5LCByYWRpdXMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRG9ybWFudCBjYXJ0b2dyYXBoaWMgaW5rIG5vZGVcbiAgICAgICAgdGhpcy5ub2RlR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZjVlYmQ2LCAwLjkpO1xuICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5maWxsQ2lyY2xlKHgsIHksIHJhZGl1cyAqIDAuODUpO1xuICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5saW5lU3R5bGUoMiwgMHg0YTM2MjMsIDAuNzIpO1xuICAgICAgICB0aGlzLm5vZGVHcmFwaGljcy5zdHJva2VDaXJjbGUoeCwgeSwgcmFkaXVzICogMC44NSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGxhYmVsIGFscGhhIGJhc2VkIG9uIGFjdGl2YXRpb25cbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLmxhYmVsT2JqZWN0cykge1xuICAgICAgY29uc3QgaWQgPSBsYmwuZ2V0RGF0YSgnbm9kZUlkJykgYXMgc3RyaW5nO1xuICAgICAgY29uc3Qgbm9kZSA9IG5vZGVNYXAuZ2V0KGlkKTtcbiAgICAgIGlmICghbm9kZSkgY29udGludWU7XG4gICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLndhdmVUaW1lID49IG5vZGUuYXJyaXZlQXQ7XG4gICAgICBsYmwuc2V0QWxwaGEoYWN0aXZlID8gMC45OCA6IDAuNDUpO1xuICAgICAgaWYgKGFjdGl2ZSAmJiBub2RlLmlzSHlicmlkKSB7XG4gICAgICAgIGxibC5zZXRDb2xvcignI2E2MWU0ZCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbGJsLnNldENvbG9yKCcjMjYxYzEyJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3JnYW5pY0lua0Jsb3QoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBzZWVkOiBudW1iZXIsXG4gICAgY2xvY2s6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IDE4O1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gc3RlcHMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCB3b2JibGUgPVxuICAgICAgICAxICtcbiAgICAgICAgMC4xNiAqIE1hdGguc2luKGEgKiAzICsgc2VlZCArIGNsb2NrICogMC43KSArXG4gICAgICAgIDAuMTEgKiBNYXRoLmNvcyhhICogNSAtIHNlZWQgKiAxLjQpO1xuICAgICAgY29uc3QgcHggPSBjeCArIE1hdGguY29zKGEpICogcmFkaXVzICogd29iYmxlO1xuICAgICAgY29uc3QgcHkgPSBjeSArIE1hdGguc2luKGEpICogcmFkaXVzICogd29iYmxlICogMC44NDtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlUXVhZHJhdGljKFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgdDogbnVtYmVyLFxuICAgIGxpZnRGYWN0b3I6IG51bWJlclxuICApOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHgyIC0geDEsIHkyIC0geTEpO1xuICAgIGNvbnN0IG14ID0gKHgxICsgeDIpICogMC41O1xuICAgIGNvbnN0IG15ID0gKHkxICsgeTIpICogMC41IC0gZGlzdCAqIGxpZnRGYWN0b3I7XG4gICAgY29uc3QgaW52ID0gMSAtIHQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGludiAqIGludiAqIHgxICsgMiAqIGludiAqIHQgKiBteCArIHQgKiB0ICogeDIsXG4gICAgICB5OiBpbnYgKiBpbnYgKiB5MSArIDIgKiBpbnYgKiB0ICogbXkgKyB0ICogdCAqIHkyLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGRyYXdDdXJ2ZWRQYXRoKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIHByb2dyZXNzOiBudW1iZXIsXG4gICAgZGFzaGVkOiBib29sZWFuLFxuICAgIGxpZnRGYWN0b3I6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzZWdtZW50cyA9IDI0O1xuICAgIGNvbnN0IG1heFNlZyA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Ioc2VnbWVudHMgKiBwcm9ncmVzcykpO1xuICAgIGlmICghZGFzaGVkKSB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gbWF4U2VnOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IChpIC8gc2VnbWVudHMpO1xuICAgICAgICBjb25zdCBwdCA9IHRoaXMuc2FtcGxlUXVhZHJhdGljKHgxLCB5MSwgeDIsIHkyLCBNYXRoLm1pbih0LCBwcm9ncmVzcyksIGxpZnRGYWN0b3IpO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHQueCwgcHQueSk7XG4gICAgICB9XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEYXNoZWQgY3VydmVkIHBhdGggZm9yIGxvbmctZGlzdGFuY2UgUmVsb2NhdGlvbiByb3V0ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG1heFNlZzsgaSArPSAyKSB7XG4gICAgICBjb25zdCB0MCA9IGkgLyBzZWdtZW50cztcbiAgICAgIGNvbnN0IHQxID0gTWF0aC5taW4oKGkgKyAxLjIpIC8gc2VnbWVudHMsIHByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHAwID0gdGhpcy5zYW1wbGVRdWFkcmF0aWMoeDEsIHkxLCB4MiwgeTIsIHQwLCBsaWZ0RmFjdG9yKTtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5zYW1wbGVRdWFkcmF0aWMoeDEsIHkxLCB4MiwgeTIsIHQxLCBsaWZ0RmFjdG9yKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwMC54LCBwMC55KTtcbiAgICAgIGcubGluZVRvKHAxLngsIHAxLnkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGlhbW9uZChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsIGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIHI6IG51bWJlcik6IHZvaWQge1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3gsIGN5IC0gcik7XG4gICAgZy5saW5lVG8oY3ggKyByLCBjeSk7XG4gICAgZy5saW5lVG8oY3gsIGN5ICsgcik7XG4gICAgZy5saW5lVG8oY3ggLSByLCBjeSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhcnJpZXIoYmFycmllcjogTWFwQmFycmllcik6IHZvaWQge1xuICAgIGNvbnN0IHB0cyA9IGJhcnJpZXIucG9pbnRzLm1hcCgocCkgPT4gKHsgeDogcC51ICogTUFQX1csIHk6IHAudiAqIE1BUF9IIH0pKTtcbiAgICBpZiAocHRzLmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGNvbnN0IHRyaWdnZXJlZCA9IHRoaXMud2F2ZVRpbWUgPj0gYmFycmllci50cmlnZ2VyQXQ7XG4gICAgY29uc3QgbWV0YSA9IEJBUlJJRVJfTUVUQVtiYXJyaWVyLnR5cGVdO1xuICAgIGNvbnN0IGdsb3dBbHBoYSA9IHRyaWdnZXJlZCA/IDAuNSArIE1hdGguc2luKHRoaXMuYW1iaWVudENsb2NrICogNSkgKiAwLjIgOiAwLjIyO1xuXG4gICAgLy8gU29mdCBiYXJyaWVyIGhpZ2hsaWdodFxuICAgIHRoaXMuYmFycmllckdyYXBoaWNzLmxpbmVTdHlsZSgxMiwgdHJpZ2dlcmVkICYmIGJhcnJpZXIudHdpc3RzVG9IeWJyaWQgPyBIWUJSSURfQ09MT1JfTlVNIDogbWV0YS5jb2xvck51bSwgZ2xvd0FscGhhICogMC40NSk7XG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHRoaXMuYmFycmllckdyYXBoaWNzLmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIHRoaXMuYmFycmllckdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENvcmUgYmFycmllciBsaW5lXG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MubGluZVN0eWxlKDMuNCwgbWV0YS5jb2xvck51bSwgMC45Mik7XG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHRoaXMuYmFycmllckdyYXBoaWNzLmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIHRoaXMuYmFycmllckdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENhcnRvZ3JhcGhpYyBzeW1ib2wgb3JuYW1lbnRzIGFsb25nIHNlZ21lbnRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBwMCA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IHAxID0gcHRzW2kgKyAxXTtcbiAgICAgIGNvbnN0IHNlZ0xlbiA9IE1hdGguaHlwb3QocDEueCAtIHAwLngsIHAxLnkgLSBwMC55KTtcbiAgICAgIGNvbnN0IGNvdW50ID0gTWF0aC5tYXgoMiwgTWF0aC5mbG9vcihzZWdMZW4gLyAyMikpO1xuICAgICAgZm9yIChsZXQgayA9IDE7IGsgPCBjb3VudDsgaysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBrIC8gY291bnQ7XG4gICAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIocDAueCwgcDEueCwgdCk7XG4gICAgICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIocDAueSwgcDEueSwgdCk7XG5cbiAgICAgICAgaWYgKGJhcnJpZXIudHlwZSA9PT0gJ21vdW50YWluJykge1xuICAgICAgICAgIC8vIEhhbmQtaW5rZWQgbW91bnRhaW4gcGVhayBjaGV2cm9uXG4gICAgICAgICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZjVlYmQ2LCAwLjkyKTtcbiAgICAgICAgICB0aGlzLmJhcnJpZXJHcmFwaGljcy5maWxsVHJpYW5nbGUoeCAtIDcsIHkgKyA1LCB4LCB5IC0gOCwgeCArIDcsIHkgKyA1KTtcbiAgICAgICAgICB0aGlzLmJhcnJpZXJHcmFwaGljcy5saW5lU3R5bGUoMiwgMHg0YTM2MjMsIDAuOTUpO1xuICAgICAgICAgIHRoaXMuYmFycmllckdyYXBoaWNzLnN0cm9rZVRyaWFuZ2xlKHggLSA3LCB5ICsgNSwgeCwgeSAtIDgsIHggKyA3LCB5ICsgNSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYmFycmllci50eXBlID09PSAnbGFuZ3VhZ2UnKSB7XG4gICAgICAgICAgLy8gTGluZ3Vpc3RpYyBmcm9udGllciBjcm9zcy10aWNrc1xuICAgICAgICAgIHRoaXMuYmFycmllckdyYXBoaWNzLmxpbmVTdHlsZSgyLjIsIDB4YzkyYTJhLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLmJhcnJpZXJHcmFwaGljcy5zdHJva2VDaXJjbGUoeCwgeSwgMy41KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBQb2xpY3kgYm9yZGVyIGltcGVyaWFsIHNlYWwgZG90c1xuICAgICAgICAgIHRoaXMuYmFycmllckdyYXBoaWNzLmZpbGxTdHlsZSgweDg2MmU5YywgMC45NSk7XG4gICAgICAgICAgdGhpcy5iYXJyaWVyR3JhcGhpY3MuZmlsbFJlY3QoeCAtIDMuNSwgeSAtIDMuNSwgNywgNyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrSG92ZXJBdChzY3JlZW5YOiBudW1iZXIsIHNjcmVlblk6IG51bWJlciwgaXNUYXAgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcz8ubWFpbjtcbiAgICBpZiAoIWNhbSkgcmV0dXJuO1xuICAgIGNvbnN0IHdvcmxkUHQgPSBjYW0uZ2V0V29ybGRQb2ludChzY3JlZW5YLCBzY3JlZW5ZKTtcbiAgICBjb25zdCBoaXRSYWRpdXMgPSAyNiAvIE1hdGgubWF4KGNhbS56b29tLCAwLjgpO1xuXG4gICAgLy8gMS4gQ2hlY2sgbWFwIG5vZGVzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc2NlbmFyaW8ubm9kZXMpIHtcbiAgICAgIGNvbnN0IG54ID0gbm9kZS51ICogTUFQX1c7XG4gICAgICBjb25zdCBueSA9IG5vZGUudiAqIE1BUF9IO1xuICAgICAgaWYgKE1hdGguaHlwb3Qod29ybGRQdC54IC0gbngsIHdvcmxkUHQueSAtIG55KSA8PSBoaXRSYWRpdXMpIHtcbiAgICAgICAgY29uc3QgdGllckxhYmVsID1cbiAgICAgICAgICBub2RlLnRpZXIgPT09ICdoZWFydGgnXG4gICAgICAgICAgICA/ICdDdWx0dXJhbCBIZWFydGgnXG4gICAgICAgICAgICA6IG5vZGUudGllciA9PT0gJ2h1YidcbiAgICAgICAgICAgICAgPyAnTWFqb3IgVXJiYW4gSHViJ1xuICAgICAgICAgICAgICA6IG5vZGUudGllciA9PT0gJ2VuY2xhdmUnXG4gICAgICAgICAgICAgICAgPyAnRGlzdGFudCBFbmNsYXZlJ1xuICAgICAgICAgICAgICAgIDogJ1JlZ2lvbmFsIFRvd24nO1xuICAgICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLndhdmVUaW1lID49IG5vZGUuYXJyaXZlQXQ7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvb2x0aXAoe1xuICAgICAgICAgIGtpbmQ6IHRpZXJMYWJlbCxcbiAgICAgICAgICBuYW1lOiBub2RlLm5hbWUsXG4gICAgICAgICAgbm90ZTogbm9kZS5ub3RlLFxuICAgICAgICAgIGJhZGdlOiBhY3RpdmUgJiYgbm9kZS5pc0h5YnJpZCA/IG5vZGUuaHlicmlkTGFiZWwgPz8gJ0h5YnJpZCBWYXJpYW50JyA6IHVuZGVmaW5lZCxcbiAgICAgICAgICBzY3JlZW5YLFxuICAgICAgICAgIHNjcmVlblksXG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgYmFycmllcnNcbiAgICBmb3IgKGNvbnN0IGJhcnJpZXIgb2YgdGhpcy5zY2VuYXJpby5iYXJyaWVycykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiYXJyaWVyLnBvaW50cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IHsgeDogYmFycmllci5wb2ludHNbaV0udSAqIE1BUF9XLCB5OiBiYXJyaWVyLnBvaW50c1tpXS52ICogTUFQX0ggfTtcbiAgICAgICAgY29uc3QgYiA9IHsgeDogYmFycmllci5wb2ludHNbaSArIDFdLnUgKiBNQVBfVywgeTogYmFycmllci5wb2ludHNbaSArIDFdLnYgKiBNQVBfSCB9O1xuICAgICAgICBpZiAodGhpcy5wb2ludFRvU2VnbWVudERpc3Qod29ybGRQdC54LCB3b3JsZFB0LnksIGEueCwgYS55LCBiLngsIGIueSkgPD0gaGl0UmFkaXVzICogMC45KSB7XG4gICAgICAgICAgY29uc3QgbWV0YSA9IEJBUlJJRVJfTUVUQVtiYXJyaWVyLnR5cGVdO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvb2x0aXAoe1xuICAgICAgICAgICAga2luZDogYCR7bWV0YS5pY29ufSAke21ldGEubGFiZWx9YCxcbiAgICAgICAgICAgIG5hbWU6IGJhcnJpZXIubmFtZSxcbiAgICAgICAgICAgIG5vdGU6IGJhcnJpZXIubm90ZSxcbiAgICAgICAgICAgIGJhZGdlOiBiYXJyaWVyLnR3aXN0c1RvSHlicmlkID8gJ1R3aXN0cyBUcmVuZCBcdTIxOTIgSHlicmlkIFZhcmlhbnQnIDogdW5kZWZpbmVkLFxuICAgICAgICAgICAgc2NyZWVuWCxcbiAgICAgICAgICAgIHNjcmVlblksXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGlzVGFwIHx8IHRydWUpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvb2x0aXAobnVsbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2ludFRvU2VnbWVudERpc3QoXG4gICAgcHg6IG51bWJlcixcbiAgICBweTogbnVtYmVyLFxuICAgIGF4OiBudW1iZXIsXG4gICAgYXk6IG51bWJlcixcbiAgICBieDogbnVtYmVyLFxuICAgIGJ5OiBudW1iZXJcbiAgKTogbnVtYmVyIHtcbiAgICBjb25zdCBkeCA9IGJ4IC0gYXg7XG4gICAgY29uc3QgZHkgPSBieSAtIGF5O1xuICAgIGNvbnN0IGxlblNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgaWYgKGxlblNxID09PSAwKSByZXR1cm4gTWF0aC5oeXBvdChweCAtIGF4LCBweSAtIGF5KTtcbiAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguQ2xhbXAoKChweCAtIGF4KSAqIGR4ICsgKHB5IC0gYXkpICogZHkpIC8gbGVuU3EsIDAsIDEpO1xuICAgIHJldHVybiBNYXRoLmh5cG90KHB4IC0gKGF4ICsgdCAqIGR4KSwgcHkgLSAoYXkgKyB0ICogZHkpKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jYXJ0b2dyYXBoeS5tcDMnLFxuICByaXBwbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3JpcHBsZS53YXYnLFxuICBpbms6ICdhc3NldHMvYXVkaW8vc2Z4X2lua19ibGVlZC53YXYnLFxuICBqdW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9qdW1wLndhdicsXG4gIHR3aXN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9iYXJyaWVyX3R3aXN0LndhdicsXG4gIGNvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NvcnJlY3Qud2F2JyxcbiAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gIHVubG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfdW5sb2NrLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2hlYXJ0aF9yaXBwbGVfbXV0ZWRfdjEnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBhdWRpbyBjb2RlY3NcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMubG9hZGVkKSB7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA3MDAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA3MDAgfSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIHBsYXlSaXBwbGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3JpcHBsZScsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA5MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SW5rQmxlZWQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2luaycsIHsgdm9sdW1lOiAwLjYsIGppdHRlcjogMC4wNywgbWluR2FwTXM6IDE0MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SnVtcCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnanVtcCcsIHsgdm9sdW1lOiAwLjUyLCBqaXR0ZXI6IDAuMDYsIG1pbkdhcE1zOiA5MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QmFycmllclR3aXN0KCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd0d2lzdCcsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAyNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNvcnJlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC44LCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlXcm9uZygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnd3JvbmcnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1bmxvY2snLCB7IHZvbHVtZTogMC44LCBtaW5HYXBNczogMTUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgbWluR2FwTXM6IDQ1IH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IFNDRU5BUklPUyB9IGZyb20gJy4uL2RhdGEvc2NlbmFyaW9zJztcblxuY29uc3QgU0FWRV9LRVkgPSAnaGVhcnRoX3JpcHBsZV9wcm9ncmVzc192MSc7XG5jb25zdCBISUdIX1NDT1JFX0tFWSA9ICdoaWdoX3Njb3JlJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZVN0YXRlID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICByZXNlYXJjaFBvaW50czogMCxcbiAgaGlnaFNjb3JlOiAwLFxuICBzdHJlYWs6IDAsXG4gIGJlc3RTdHJlYWs6IDAsXG4gIHVubG9ja2VkSWRzOiBbJ2NvZmZlZWhvdXNlcycsICd3cml0aW5nX3NjcmlwdHMnXSxcbiAgc29sdmVkSWRzOiBbXSxcbiAgcmV2ZWFsZWRSb3V0ZUlkczogW10sXG4gIGFjdGl2ZVNjZW5hcmlvSWQ6ICdjb2ZmZWVob3VzZXMnLFxufTtcblxuY29uc3QgVkFMSURfU0NFTkFSSU9fSURTID0gbmV3IFNldChTQ0VOQVJJT1MubWFwKChzKSA9PiBzLmlkKSk7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlU3RhdGU+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZVN0YXRlPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHZhbGlkVW5sb2NrZWQgPSBBcnJheS5pc0FycmF5KHJhdz8udW5sb2NrZWRJZHMpXG4gICAgPyByYXcudW5sb2NrZWRJZHMuZmlsdGVyKChpZCk6IGlkIGlzIHN0cmluZyA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnICYmIFZBTElEX1NDRU5BUklPX0lEUy5oYXMoaWQpKVxuICAgIDogWy4uLkRFRkFVTFRfU0FWRS51bmxvY2tlZElkc107XG5cbiAgLy8gQWx3YXlzIGd1YXJhbnRlZSB0aGUgMiBzdGFydGVyIHNjZW5hcmlvcyByZW1haW4gdW5sb2NrZWRcbiAgZm9yIChjb25zdCBzdGFydGVyIG9mIERFRkFVTFRfU0FWRS51bmxvY2tlZElkcykge1xuICAgIGlmICghdmFsaWRVbmxvY2tlZC5pbmNsdWRlcyhzdGFydGVyKSkgdmFsaWRVbmxvY2tlZC5wdXNoKHN0YXJ0ZXIpO1xuICB9XG5cbiAgY29uc3QgdmFsaWRTb2x2ZWQgPSBBcnJheS5pc0FycmF5KHJhdz8uc29sdmVkSWRzKVxuICAgID8gcmF3LnNvbHZlZElkcy5maWx0ZXIoKGlkKTogaWQgaXMgc3RyaW5nID0+IHR5cGVvZiBpZCA9PT0gJ3N0cmluZycgJiYgVkFMSURfU0NFTkFSSU9fSURTLmhhcyhpZCkpXG4gICAgOiBbXTtcblxuICBjb25zdCB2YWxpZFJvdXRlcyA9IEFycmF5LmlzQXJyYXkocmF3Py5yZXZlYWxlZFJvdXRlSWRzKVxuICAgID8gcmF3LnJldmVhbGVkUm91dGVJZHMuZmlsdGVyKChpZCk6IGlkIGlzIHN0cmluZyA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnICYmIFZBTElEX1NDRU5BUklPX0lEUy5oYXMoaWQpKVxuICAgIDogW107XG5cbiAgY29uc3QgYWN0aXZlU2NlbmFyaW9JZCA9XG4gICAgdHlwZW9mIHJhdz8uYWN0aXZlU2NlbmFyaW9JZCA9PT0gJ3N0cmluZycgJiYgdmFsaWRVbmxvY2tlZC5pbmNsdWRlcyhyYXcuYWN0aXZlU2NlbmFyaW9JZClcbiAgICAgID8gcmF3LmFjdGl2ZVNjZW5hcmlvSWRcbiAgICAgIDogREVGQVVMVF9TQVZFLmFjdGl2ZVNjZW5hcmlvSWQ7XG5cbiAgY29uc3QgcnAgPSBOdW1iZXIuaXNGaW5pdGUocmF3Py5yZXNlYXJjaFBvaW50cykgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3IS5yZXNlYXJjaFBvaW50cykpIDogMDtcbiAgY29uc3QgaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdz8uaGlnaFNjb3JlKSA/IE1hdGgubWF4KHJwLCBOdW1iZXIocmF3IS5oaWdoU2NvcmUpKSA6IHJwO1xuICBjb25zdCBzdHJlYWsgPSBOdW1iZXIuaXNGaW5pdGUocmF3Py5zdHJlYWspID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdyEuc3RyZWFrKSkgOiAwO1xuICBjb25zdCBiZXN0U3RyZWFrID0gTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdFN0cmVhaykgPyBNYXRoLm1heChzdHJlYWssIE51bWJlcihyYXchLmJlc3RTdHJlYWspKSA6IHN0cmVhaztcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgcmVzZWFyY2hQb2ludHM6IHJwLFxuICAgIGhpZ2hTY29yZSxcbiAgICBzdHJlYWssXG4gICAgYmVzdFN0cmVhayxcbiAgICB1bmxvY2tlZElkczogdmFsaWRVbmxvY2tlZCxcbiAgICBzb2x2ZWRJZHM6IHZhbGlkU29sdmVkLFxuICAgIHJldmVhbGVkUm91dGVJZHM6IHZhbGlkUm91dGVzLFxuICAgIGFjdGl2ZVNjZW5hcmlvSWQsXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0UHJvZ3Jlc3Moc3RhdGU6IFNhdmVTdGF0ZSk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgc3RhdGUpO1xuICAgIGF3YWl0IHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgc3RhdGUuaGlnaFNjb3JlKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gTm9uLWZhdGFsIGZhbGxiYWNrIGhhbmRsZWQgaW50ZXJuYWxseSBieSB3ZWIta2l0XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZVN0YXRlKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSBnZXRTbmFwc2hvdCgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgW1NBVkVfS0VZXTogc25hcCxcbiAgICAgICAgW0hJR0hfU0NPUkVfS0VZXTogc25hcC5oaWdoU2NvcmUsXG4gICAgICB9O1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG59XG4iLCAiaW1wb3J0IHtcbiAgQmFycmllclR5cGUsXG4gIERpZmZ1c2lvblR5cGUsXG4gIFByZWRpY3Rpb25SZXN1bHQsXG4gIFNhdmVTdGF0ZSxcbiAgU2NlbmFyaW9Db25maWcsXG4gIFRvb2x0aXBEYXRhLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBCQVJSSUVSX01FVEEsIE1FQ0hBTklTTV9NRVRBLCBTQ0VOQVJJT1MsIGdldFNjZW5hcmlvQnlJZCB9IGZyb20gJy4uL2RhdGEvc2NlbmFyaW9zJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW8nO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZEFjdGlvbnMge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTY2VuYXJpbzogKGlkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uVW5sb2NrU2NlbmFyaW86IChpZDogc3RyaW5nKSA9PiBib29sZWFuO1xuICBvblN1Ym1pdFByZWRpY3Rpb246IChtZWNoYW5pc206IERpZmZ1c2lvblR5cGUsIGJhcnJpZXI6IEJhcnJpZXJUeXBlKSA9PiBQcmVkaWN0aW9uUmVzdWx0IHwgbnVsbDtcbiAgb25Ub2dnbGVQbGF5OiAoKSA9PiBib29sZWFuO1xuICBvblJlcGxheTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVTcGVlZDogKCkgPT4gMSB8IDI7XG4gIG9uWm9vbUluOiAoKSA9PiB2b2lkO1xuICBvblpvb21PdXQ6ICgpID0+IHZvaWQ7XG4gIG9uWm9vbVJlc2V0OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSBhY3Rpb25zOiBIdWRBY3Rpb25zO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRNZWNoYW5pc206IERpZmZ1c2lvblR5cGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZEJhcnJpZXI6IEJhcnJpZXJUeXBlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudFNhdmUhOiBTYXZlU3RhdGU7XG4gIHByaXZhdGUgY3VycmVudFNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyA9IFNDRU5BUklPU1swXTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNjZW5hcmlvcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2NlbmFyaW9zJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NlbmFyaW9OYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby1uYW1lJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjZW5hcmlvRXJhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby1lcmEnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUnAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJwJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGJ0blRvZ2dsZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b2dnbGUtcGFuZWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBkaWFnbm9zaXNQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWFnbm9zaXMtcGFuZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbG9zZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1wYW5lbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHBhbmVsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFuZWwtdGl0bGUnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgcGFuZWxIZWFydGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFuZWwtaGVhcnRoJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcGFuZWxCcmllZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1icmllZicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHN0ZXAxU3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAxLXN0YXR1cycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGVwMlN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwMi1zdGF0dXMnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VibWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdWJtaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blBsYXlQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGltZWxpbmVQaGFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lbGluZS1waGFzZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lbGluZVllYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZWxpbmUteWVhcicpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lbGluZUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZWxpbmUtZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuWm9vbU91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tem9vbS1vdXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5ab29tUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXpvb20tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5ab29tSW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXpvb20taW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvb2x0aXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXAtdG9vbHRpcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHR0S2luZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dC1raW5kJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdHROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R0LW5hbWUnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB0dE5vdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHQtbm90ZScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHR0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHQtYmFkZ2UnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgc2NlbmFyaW9Nb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1tb2RhbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHNjZW5hcmlvR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1ncmlkJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2xvc2VTY2VuYXJpb3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLXNjZW5hcmlvcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZmVlZGJhY2tNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1tb2RhbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGZiVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItdGl0bGUnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgZmJCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItYmFubmVyJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZmJWZXJkaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLXZlcmRpY3QnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgZmJQb2ludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItcG9pbnRzJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGZiQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1ib2R5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZmJSb3V0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1yb3V0ZScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsb3NlRmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWZlZWRiYWNrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRmJSZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZiLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkZiTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmItbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGF1ZGlvOiBHYW1lQXVkaW8sIGFjdGlvbnM6IEh1ZEFjdGlvbnMpIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdCZWdpbiBGaWVsZHdvcmsnO1xuICB9XG5cbiAgcHVibGljIGhpZGVUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICAgIHVpUm9vdD8uY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgIGlmICh3aW5kb3cuaW5uZXJIZWlnaHQgPD0gNDYwKSB7XG4gICAgICB0aGlzLmRpYWdub3Npc1BhbmVsLmNsYXNzTGlzdC5hZGQoJ2NvbGxhcHNlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUoc2F2ZTogU2F2ZVN0YXRlLCBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRTYXZlID0gc2F2ZTtcbiAgICB0aGlzLmN1cnJlbnRTY2VuYXJpbyA9IHNjZW5hcmlvO1xuXG4gICAgdGhpcy5odWRTY2VuYXJpb05hbWUudGV4dENvbnRlbnQgPSBzY2VuYXJpby50aXRsZTtcbiAgICB0aGlzLmh1ZFNjZW5hcmlvRXJhLnRleHRDb250ZW50ID0gc2NlbmFyaW8uZXJhO1xuICAgIHRoaXMuaHVkUnAudGV4dENvbnRlbnQgPSBTdHJpbmcoc2F2ZS5yZXNlYXJjaFBvaW50cyk7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtzYXZlLnN0cmVha31cdTAwRDdgO1xuXG4gICAgdGhpcy5wYW5lbFRpdGxlLnRleHRDb250ZW50ID0gc2NlbmFyaW8udGl0bGU7XG4gICAgdGhpcy5wYW5lbEhlYXJ0aC50ZXh0Q29udGVudCA9IGBIZWFydGg6ICR7c2NlbmFyaW8uaGVhcnRoTmFtZX1gO1xuICAgIHRoaXMucGFuZWxCcmllZi50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmJyaWVmO1xuXG4gICAgdGhpcy5jbGVhclNlbGVjdGlvbnMoKTtcbiAgICB0aGlzLnJlbmRlclNjZW5hcmlvTW9kYWwoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVXYXZlQmFyKHByb2dyZXNzOiBudW1iZXIsIHllYXI6IG51bWJlciwgcGhhc2VMYWJlbDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50aW1lbGluZUZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHByb2dyZXNzICogMTAwKX0lYDtcbiAgICB0aGlzLnRpbWVsaW5lUGhhc2UudGV4dENvbnRlbnQgPSBwaGFzZUxhYmVsO1xuICAgIHRoaXMudGltZWxpbmVZZWFyLnRleHRDb250ZW50ID0geWVhciA8IDAgPyBgJHtNYXRoLmFicyh5ZWFyKX0gQkNFYCA6IGBZZWFyICR7eWVhcn1gO1xuICB9XG5cbiAgcHVibGljIHNldFBsYXlCdXR0b25TdGF0ZShwbGF5aW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5QbGF5UGF1c2UudGV4dENvbnRlbnQgPSBwbGF5aW5nID8gJ1x1MjNGOCcgOiAnXHUyNUI2JztcbiAgfVxuXG4gIHB1YmxpYyBzZXRTcGVlZEJ1dHRvblN0YXRlKHNwZWVkOiAxIHwgMik6IHZvaWQge1xuICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSBgJHtzcGVlZH1cdTAwRDdgO1xuICAgIHRoaXMuYnRuU3BlZWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3BlZWQgPT09IDIpO1xuICB9XG5cbiAgcHVibGljIHNob3dUb29sdGlwKHRpcDogVG9vbHRpcERhdGEgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCF0aXApIHtcbiAgICAgIHRoaXMudG9vbHRpcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dEtpbmQudGV4dENvbnRlbnQgPSB0aXAua2luZDtcbiAgICB0aGlzLnR0TmFtZS50ZXh0Q29udGVudCA9IHRpcC5uYW1lO1xuICAgIHRoaXMudHROb3RlLnRleHRDb250ZW50ID0gdGlwLm5vdGU7XG4gICAgaWYgKHRpcC5iYWRnZSkge1xuICAgICAgdGhpcy50dEJhZGdlLnRleHRDb250ZW50ID0gdGlwLmJhZGdlO1xuICAgICAgdGhpcy50dEJhZGdlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWJsb2NrJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dEJhZGdlLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfVxuXG4gICAgdGhpcy50b29sdGlwRWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIGNvbnN0IHBhZCA9IDE2O1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnRvb2x0aXBFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBsZXQgeCA9IHRpcC5zY3JlZW5YICsgMTY7XG4gICAgbGV0IHkgPSB0aXAuc2NyZWVuWSAtIHJlY3QuaGVpZ2h0IC0gMTI7XG4gICAgaWYgKHggKyByZWN0LndpZHRoICsgcGFkID4gd2luZG93LmlubmVyV2lkdGgpIHtcbiAgICAgIHggPSBNYXRoLm1heChwYWQsIHRpcC5zY3JlZW5YIC0gcmVjdC53aWR0aCAtIDE2KTtcbiAgICB9XG4gICAgaWYgKHkgPCBwYWQpIHtcbiAgICAgIHkgPSBNYXRoLm1pbih3aW5kb3cuaW5uZXJIZWlnaHQgLSByZWN0LmhlaWdodCAtIHBhZCwgdGlwLnNjcmVlblkgKyAxOCk7XG4gICAgfVxuICAgIHRoaXMudG9vbHRpcEVsLnN0eWxlLmxlZnQgPSBgJHtNYXRoLnJvdW5kKHgpfXB4YDtcbiAgICB0aGlzLnRvb2x0aXBFbC5zdHlsZS50b3AgPSBgJHtNYXRoLnJvdW5kKHkpfXB4YDtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKTtcbiAgICB9LCAzMjAwKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU2NlbmFyaW9zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucmVuZGVyU2NlbmFyaW9Nb2RhbCgpO1xuICAgICAgdGhpcy5zY2VuYXJpb01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZVNjZW5hcmlvcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5hcmlvTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5hcmlvTW9kYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLnNjZW5hcmlvTW9kYWwpIHtcbiAgICAgICAgdGhpcy5zY2VuYXJpb01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ub2dnbGVQYW5lbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmRpYWdub3Npc1BhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2NvbGxhcHNlZCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZVBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZGlhZ25vc2lzUGFuZWwuY2xhc3NMaXN0LmFkZCgnY29sbGFwc2VkJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIC8vIE1lY2hhbmlzbSBjaG9pY2UgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcjbWVjaGFuaXNtLWNob2ljZXMgLmNob2ljZS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgY29uc3QgdmFsID0gYnRuLmRhdGFzZXQubWVjaGFuaXNtIGFzIERpZmZ1c2lvblR5cGU7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRNZWNoYW5pc20gPSB2YWw7XG4gICAgICAgIGRvY3VtZW50XG4gICAgICAgICAgLnF1ZXJ5U2VsZWN0b3JBbGwoJyNtZWNoYW5pc20tY2hvaWNlcyAuY2hvaWNlLWJ0bicpXG4gICAgICAgICAgLmZvckVhY2goKGIpID0+IGIuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBiID09PSBidG4pKTtcbiAgICAgICAgdGhpcy5zdGVwMVN0YXR1cy50ZXh0Q29udGVudCA9IE1FQ0hBTklTTV9NRVRBW3ZhbF0ubGFiZWwucmVwbGFjZSgnIERpZmZ1c2lvbicsICcnKTtcbiAgICAgICAgdGhpcy51cGRhdGVTdWJtaXRFbmFibGVkKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEJhcnJpZXIgY2hvaWNlIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI2JhcnJpZXItY2hvaWNlcyAuY2hvaWNlLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCB2YWwgPSBidG4uZGF0YXNldC5iYXJyaWVyIGFzIEJhcnJpZXJUeXBlO1xuICAgICAgICB0aGlzLnNlbGVjdGVkQmFycmllciA9IHZhbDtcbiAgICAgICAgZG9jdW1lbnRcbiAgICAgICAgICAucXVlcnlTZWxlY3RvckFsbCgnI2JhcnJpZXItY2hvaWNlcyAuY2hvaWNlLWJ0bicpXG4gICAgICAgICAgLmZvckVhY2goKGIpID0+IGIuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBiID09PSBidG4pKTtcbiAgICAgICAgdGhpcy5zdGVwMlN0YXR1cy50ZXh0Q29udGVudCA9IEJBUlJJRVJfTUVUQVt2YWxdLmxhYmVsO1xuICAgICAgICB0aGlzLnVwZGF0ZVN1Ym1pdEVuYWJsZWQoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdWJtaXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc2VsZWN0ZWRNZWNoYW5pc20gfHwgIXRoaXMuc2VsZWN0ZWRCYXJyaWVyKSByZXR1cm47XG4gICAgICBjb25zdCByZXN1bHQgPSB0aGlzLmFjdGlvbnMub25TdWJtaXRQcmVkaWN0aW9uKHRoaXMuc2VsZWN0ZWRNZWNoYW5pc20sIHRoaXMuc2VsZWN0ZWRCYXJyaWVyKTtcbiAgICAgIGlmIChyZXN1bHQpIHtcbiAgICAgICAgdGhpcy5zaG93RmVlZGJhY2tNb2RhbChyZXN1bHQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QbGF5UGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgY29uc3QgcGxheWluZyA9IHRoaXMuYWN0aW9ucy5vblRvZ2dsZVBsYXkoKTtcbiAgICAgIHRoaXMuc2V0UGxheUJ1dHRvblN0YXRlKHBsYXlpbmcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uUmVwbGF5KCk7XG4gICAgICB0aGlzLnNldFBsYXlCdXR0b25TdGF0ZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgY29uc3Qgc3BlZWQgPSB0aGlzLmFjdGlvbnMub25Ub2dnbGVTcGVlZCgpO1xuICAgICAgdGhpcy5zZXRTcGVlZEJ1dHRvblN0YXRlKHNwZWVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuWm9vbUluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblpvb21JbigpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuWm9vbU91dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25ab29tT3V0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5ab29tUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uWm9vbVJlc2V0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsb3NlRmVlZGJhY2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5mZWVkYmFja01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5GYlJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmZlZWRiYWNrTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25SZXBsYXkoKTtcbiAgICAgIHRoaXMuc2V0UGxheUJ1dHRvblN0YXRlKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5GYk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5mZWVkYmFja01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZW5kZXJTY2VuYXJpb01vZGFsKCk7XG4gICAgICB0aGlzLnNjZW5hcmlvTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiAhdGhpcy5idG5TdGFydC5kaXNhYmxlZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmJ0blN0YXJ0LmNsaWNrKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmJ0blBsYXlQYXVzZS5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHtcbiAgICAgICAgdGhpcy5idG5SZXBsYXkuY2xpY2soKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYnRuTXV0ZS5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5zY2VuYXJpb01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyU2VsZWN0aW9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkTWVjaGFuaXNtID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkQmFycmllciA9IG51bGw7XG4gICAgZG9jdW1lbnRcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcjbWVjaGFuaXNtLWNob2ljZXMgLmNob2ljZS1idG4sICNiYXJyaWVyLWNob2ljZXMgLmNob2ljZS1idG4nKVxuICAgICAgLmZvckVhY2goKGIpID0+IGIuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKSk7XG4gICAgdGhpcy5zdGVwMVN0YXR1cy50ZXh0Q29udGVudCA9ICdTZWxlY3Qgb25lJztcbiAgICB0aGlzLnN0ZXAyU3RhdHVzLnRleHRDb250ZW50ID0gJ1NlbGVjdCBvbmUnO1xuICAgIHRoaXMudXBkYXRlU3VibWl0RW5hYmxlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdWJtaXRFbmFibGVkKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3VibWl0LmRpc2FibGVkID0gISh0aGlzLnNlbGVjdGVkTWVjaGFuaXNtICYmIHRoaXMuc2VsZWN0ZWRCYXJyaWVyKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUljb24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgdGhpcy5idG5NdXRlLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKG11dGVkKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5hcmlvTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRTYXZlKSByZXR1cm47XG4gICAgdGhpcy5zY2VuYXJpb0dyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IHNjIG9mIFNDRU5BUklPUykge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLmN1cnJlbnRTYXZlLnVubG9ja2VkSWRzLmluY2x1ZGVzKHNjLmlkKTtcbiAgICAgIGNvbnN0IHNvbHZlZCA9IHRoaXMuY3VycmVudFNhdmUuc29sdmVkSWRzLmluY2x1ZGVzKHNjLmlkKTtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gc2MuaWQgPT09IHRoaXMuY3VycmVudFNjZW5hcmlvLmlkO1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBzY2VuYXJpby1jYXJkJHtpc0FjdGl2ZSA/ICcgYWN0aXZlJyA6ICcnfSR7dW5sb2NrZWQgPyAnJyA6ICcgbG9ja2VkJ31gO1xuXG4gICAgICBjb25zdCBzdGF0dXNDbGFzcyA9IHNvbHZlZCA/ICdzb2x2ZWQnIDogdW5sb2NrZWQgPyAnb3BlbicgOiAnbG9ja2VkJztcbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPSBzb2x2ZWQgPyAnXHUyNzEzIERpYWdub3NlZCcgOiB1bmxvY2tlZCA/ICdPcGVuJyA6IGAke3NjLnVubG9ja0Nvc3R9IFJQYDtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzYy10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNjLW5hbWVcIj4ke3NjLnRpdGxlfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNjLXN0YXR1cyAke3N0YXR1c0NsYXNzfVwiPiR7c3RhdHVzVGV4dH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2MtbWV0YVwiPjxzdHJvbmc+JHtzYy5lcmF9PC9zdHJvbmc+IFx1MDBCNyAke3NjLmhlYXJ0aE5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzYy1tZXRhXCI+JHtzYy50cmFpdENhdGVnb3J5fTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnNjZW5hcmlvTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uU2VsZWN0U2NlbmFyaW8oc2MuaWQpO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHRoaXMuY3VycmVudFNhdmUucmVzZWFyY2hQb2ludHMgPj0gc2MudW5sb2NrQ29zdDtcbiAgICAgICAgY29uc3QgdW5sb2NrQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIHVubG9ja0J0bi5jbGFzc05hbWUgPSAnc2MtdW5sb2NrLWJ0bic7XG4gICAgICAgIHVubG9ja0J0bi5kaXNhYmxlZCA9ICFjYW5BZmZvcmQ7XG4gICAgICAgIHVubG9ja0J0bi50ZXh0Q29udGVudCA9IGNhbkFmZm9yZFxuICAgICAgICAgID8gYFVubG9jayBTY2VuYXJpbyAoJHtzYy51bmxvY2tDb3N0fSBSUClgXG4gICAgICAgICAgOiBgTmVlZCAke3NjLnVubG9ja0Nvc3R9IFJQYDtcbiAgICAgICAgdW5sb2NrQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIGlmICh0aGlzLmFjdGlvbnMub25VbmxvY2tTY2VuYXJpbyhzYy5pZCkpIHtcbiAgICAgICAgICAgIHRoaXMuc2NlbmFyaW9Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICBjYXJkLmFwcGVuZENoaWxkKHVubG9ja0J0bik7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc2NlbmFyaW9HcmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrTW9kYWwocmVzdWx0OiBQcmVkaWN0aW9uUmVzdWx0KTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSBnZXRTY2VuYXJpb0J5SWQocmVzdWx0LnNjZW5hcmlvSWQpO1xuICAgIHRoaXMuZmJUaXRsZS50ZXh0Q29udGVudCA9IGBGaWVsZCBSZXBvcnQ6ICR7c2MudGl0bGV9YDtcblxuICAgIHRoaXMuZmJCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc3VjY2VzcycsICdwYXJ0aWFsJywgJ21pc3MnKTtcbiAgICBpZiAocmVzdWx0LmZ1bGx5Q29ycmVjdCkge1xuICAgICAgdGhpcy5mYkJhbm5lci5jbGFzc0xpc3QuYWRkKCdzdWNjZXNzJyk7XG4gICAgICB0aGlzLmZiVmVyZGljdC50ZXh0Q29udGVudCA9XG4gICAgICAgIHJlc3VsdC5zdHJlYWsgPiAxXG4gICAgICAgICAgPyBgU3BvdC1PbiBEaWFnbm9zaXMhICgke3Jlc3VsdC5zdHJlYWt9XHUwMEQ3IFN0cmVhaylgXG4gICAgICAgICAgOiAnU3BvdC1PbiBEaWFnbm9zaXMhJztcbiAgICAgIHRoaXMuZmJQb2ludHMudGV4dENvbnRlbnQgPSBgKyR7cmVzdWx0LnBvaW50c0F3YXJkZWR9IFJQYDtcbiAgICB9IGVsc2UgaWYgKHJlc3VsdC5tZWNoYW5pc21Db3JyZWN0IHx8IHJlc3VsdC5iYXJyaWVyQ29ycmVjdCkge1xuICAgICAgdGhpcy5mYkJhbm5lci5jbGFzc0xpc3QuYWRkKCdwYXJ0aWFsJyk7XG4gICAgICB0aGlzLmZiVmVyZGljdC50ZXh0Q29udGVudCA9IHJlc3VsdC5tZWNoYW5pc21Db3JyZWN0XG4gICAgICAgID8gJ01lY2hhbmlzbSBDb3JyZWN0IFx1MjAxNCBDaGVjayB0aGUgQmFycmllciEnXG4gICAgICAgIDogJ0JhcnJpZXIgQ29ycmVjdCBcdTIwMTQgQ2hlY2sgdGhlIE1lY2hhbmlzbSEnO1xuICAgICAgdGhpcy5mYlBvaW50cy50ZXh0Q29udGVudCA9IGArJHtyZXN1bHQucG9pbnRzQXdhcmRlZH0gUlBgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZiQmFubmVyLmNsYXNzTGlzdC5hZGQoJ21pc3MnKTtcbiAgICAgIHRoaXMuZmJWZXJkaWN0LnRleHRDb250ZW50ID0gJ1JlLUV4YW1pbmUgdGhlIFdhdmUgUGF0dGVybic7XG4gICAgICB0aGlzLmZiUG9pbnRzLnRleHRDb250ZW50ID0gJyswIFJQJztcbiAgICB9XG5cbiAgICBjb25zdCBib251c0xpbmUgPVxuICAgICAgcmVzdWx0LmZ1bGx5Q29ycmVjdCAmJiAocmVzdWx0LnNwZWVkQm9udXMgPiAwIHx8IHJlc3VsdC5zdHJlYWtNdWx0aXBsaWVyID4gMSlcbiAgICAgICAgPyBgPHAgc3R5bGU9XCJtYXJnaW46MCAwIDEwcHg7Y29sb3I6IzhkNTExNDtmb250LXdlaWdodDo3MDA7XCI+U3BlZWQgQm9udXM6ICske3Jlc3VsdC5zcGVlZEJvbnVzfSBSUCBcdTAwQjcgU3RyZWFrIE11bHRpcGxpZXI6ICR7cmVzdWx0LnN0cmVha011bHRpcGxpZXIudG9GaXhlZCgxKX1cdTAwRDc8L3A+YFxuICAgICAgICA6ICcnO1xuXG4gICAgdGhpcy5mYkJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgJHtib251c0xpbmV9XG4gICAgICA8cCBzdHlsZT1cIm1hcmdpbjowIDAgOHB4O1wiPjxzdHJvbmc+TWVjaGFuaXNtOjwvc3Ryb25nPiAke3NjLmV4cGxhbmF0aW9uLm1lY2hhbmlzbVRleHR9PC9wPlxuICAgICAgPHAgc3R5bGU9XCJtYXJnaW46MDtcIj48c3Ryb25nPkJhcnJpZXIgRWZmZWN0Ojwvc3Ryb25nPiAke3NjLmV4cGxhbmF0aW9uLmJhcnJpZXJUZXh0fTwvcD5cbiAgICBgO1xuXG4gICAgaWYgKHJlc3VsdC5yZXZlYWxlZFJvdXRlKSB7XG4gICAgICB0aGlzLmZiUm91dGUuc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICB0aGlzLmZiUm91dGUuaW5uZXJIVE1MID0gYDxzdHJvbmc+XHUyNzI2IEhpZGRlbiBIaXN0b3JpY2FsIFRyYWRlIFJvdXRlIFJldmVhbGVkOjwvc3Ryb25nPiAke3Jlc3VsdC5yZXZlYWxlZFJvdXRlLm5hbWV9IFx1MjAxNCAke3Jlc3VsdC5yZXZlYWxlZFJvdXRlLm5vdGV9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mYlJvdXRlLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfVxuXG4gICAgdGhpcy5idG5GYk5leHQudGV4dENvbnRlbnQgPVxuICAgICAgcmVzdWx0Lm5ld2x5QWZmb3JkYWJsZUlkcy5sZW5ndGggPiAwID8gJ1VubG9jayBOZXcgU2NlbmFyaW8gXHUyMTkyJyA6ICdTY2VuYXJpbyBBdGxhcyBcdTIxOTInO1xuXG4gICAgdGhpcy5mZWVkYmFja01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQ0VaLE1BQU0saUJBR1Q7QUFBQSxJQUNGLGNBQWM7QUFBQSxNQUNaLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsWUFBWTtBQUFBLE1BQ1YsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxJQUNiO0FBQUEsRUFDRjtBQUVPLE1BQU0sZUFHVDtBQUFBLElBQ0YsVUFBVTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsSUFDWjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLG1CQUFtQjtBQUd6QixNQUFNLFlBQThCO0FBQUEsSUFDekM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLEtBQUs7QUFBQSxNQUNMLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLE9BQ0U7QUFBQSxNQUNGLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLE9BQU8sRUFBRSxHQUFHLE1BQU0sR0FBRyxNQUFNLE1BQU0sS0FBSztBQUFBLE1BQ3RDLE9BQU87QUFBQSxRQUNMO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFVBQVU7QUFBQSxRQUNSO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixRQUFRO0FBQUEsWUFDTixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxZQUNyQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxZQUNyQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxVQUN2QjtBQUFBLFVBQ0EsV0FBVztBQUFBLFVBQ1gsTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhO0FBQUEsUUFDWCxNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTixRQUFRO0FBQUEsVUFDTixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxVQUNyQixFQUFFLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxVQUNwQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxVQUNyQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxVQUNyQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxVQUNyQixFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQSxRQUN0QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYLGVBQ0U7QUFBQSxRQUNGLGFBQ0U7QUFBQSxNQUNKO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLEtBQUs7QUFBQSxNQUNMLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLE9BQ0U7QUFBQSxNQUNGLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLE9BQU8sRUFBRSxHQUFHLE9BQU8sR0FBRyxPQUFPLE1BQU0sS0FBSztBQUFBLE1BQ3hDLE9BQU87QUFBQSxRQUNMO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sUUFBUTtBQUFBLFlBQ04sRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsWUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsWUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDdkI7QUFBQSxVQUNBLFdBQVc7QUFBQSxVQUNYLE1BQU07QUFBQSxRQUNSO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYTtBQUFBLFFBQ1gsTUFBTTtBQUFBLFFBQ04sTUFBTTtBQUFBLFFBQ04sUUFBUTtBQUFBLFVBQ04sRUFBRSxHQUFHLE9BQU8sR0FBRyxLQUFLO0FBQUEsVUFDcEIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsVUFDckIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhO0FBQUEsUUFDWCxlQUNFO0FBQUEsUUFDRixhQUNFO0FBQUEsTUFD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QUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsTUFDRjtBQUFBLE1BQ0EsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFFBQVE7QUFBQSxZQUNOLEVBQUUsR0FBRyxPQUFPLEdBQUcsS0FBSztBQUFBLFlBQ3BCLEVBQUUsR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLFlBQ3BCLEVBQUUsR0FBRyxPQUFPLEdBQUcsS0FBSztBQUFBLFVBQ3RCO0FBQUEsVUFDQSxXQUFXO0FBQUEsVUFDWCxNQUFNO0FBQUEsUUFDUjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYLE1BQU07QUFBQSxRQUNOLE1BQU07QUFBQSxRQUNOLFFBQVE7QUFBQSxVQUNOLEVBQUUsR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLFVBQ3BCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsSUFBSTtBQUFBLFFBQ3JCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYTtBQUFBLFFBQ1gsZUFDRTtBQUFBLFFBQ0YsYUFDRTtBQUFBLE1BQ0o7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsS0FBSztBQUFBLE1BQ0wsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsT0FDRTtBQUFBLE1BQ0YsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsT0FBTyxFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU0sTUFBTSxLQUFLO0FBQUEsTUFDdEMsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxRQUNSO0FBQUEsTUFDRjtBQUFBLE1BQ0EsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFFBQVE7QUFBQSxZQUNOLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFlBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFlBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3ZCO0FBQUEsVUFDQSxXQUFXO0FBQUEsVUFDWCxNQUFNO0FBQUEsUUFDUjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYLE1BQU07QUFBQSxRQUNOLE1BQU07QUFBQSxRQUNOLFFBQVE7QUFBQSxVQUNOLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLFVBQ3JCLEVBQUUsR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLFVBQ3BCLEVBQUUsR0FBRyxPQUFPLEdBQUcsS0FBSztBQUFBLFFBQ3RCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYTtBQUFBLFFBQ1gsZUFDRTtBQUFBLFFBQ0YsYUFDRTtBQUFBLE1BQ0o7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsS0FBSztBQUFBLE1BQ0wsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsT0FDRTtBQUFBLE1BQ0YsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsT0FBTyxFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU0sTUFBTSxLQUFLO0FBQUEsTUFDdEMsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsVUFDYixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLFFBQVE7QUFBQSxVQUNSLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsUUFBUTtBQUFBLFVBQ1IsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFVBQ2IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixRQUFRO0FBQUEsVUFDUixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsVUFDYixNQUFNO0FBQUEsUUFDUjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFVBQVU7QUFBQSxRQUNSO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFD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QU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQjtBQUVBLFVBQU0sYUFBYSxJQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR3pDLGVBQVcsUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUM5RCxTQUFHLGVBQWU7QUFBQSxJQUNwQixDQUFDO0FBR0QsaUJBQWEsT0FBTyxFQUFFLEdBQUcsS0FBSyxFQUFFO0FBR2hDLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTztBQUFBLFVBQ0w7QUFBQSxVQUNBLE9BQU8sS0FBSztBQUFBLFVBQ1osT0FBTztBQUFBLFVBQ1AsZ0JBQWdCLEtBQUs7QUFBQSxVQUNyQixRQUFRLEtBQUs7QUFBQSxVQUNiLFlBQVksZUFBZTtBQUFBLFVBQzNCLGNBQWMsT0FBTyxTQUFTLGdCQUFnQixFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDMUQsU0FBUyxTQUFTLFVBQVU7QUFBQSxVQUM1QixPQUFPLFNBQVMsU0FBUztBQUFBLFVBQ3pCLGFBQWEsS0FBSyxVQUFVO0FBQUEsVUFDNUIsZUFBZSxLQUFLLFlBQVk7QUFBQSxVQUNoQyxRQUFRLFNBQVMsa0JBQWtCO0FBQUEsUUFDckM7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sT0FBTyxJQUFJO0FBQ2pCLFlBQUksWUFBWSxLQUFLLElBQUksR0FBRyxPQUFPO0FBQ25DLGVBQU8sWUFBWSxHQUFHO0FBQ3BCLGdCQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUztBQUNuQyxtQkFBUyxTQUFTLEVBQUU7QUFDcEIsdUJBQWE7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGlCQUFTLFdBQVcsS0FBSztBQUN6QixZQUFJLG1CQUFtQixLQUFLO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFNBQVM7QUFDUCxpQkFBUyxXQUFXLElBQUk7QUFDeEIsWUFBSSxtQkFBbUIsSUFBSTtBQUFBLE1BQzdCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=

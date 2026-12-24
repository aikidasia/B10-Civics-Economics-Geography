import type { CountrySpec, LonLat } from '../types';

function ring(coords: Array<[number, number]>): LonLat[] {
  return coords.map(([lon, lat]) => ({ lon, lat }));
}

/**
 * Clean, recognizable world continent outlines for the 3D Earth texture and 2D drafting base map.
 */
export const WORLD_LANDMASSES: Array<{ name: string; rings: LonLat[][] }> = [
  {
    name: 'North America',
    rings: [
      ring([
        [-168, 66], [-162, 70], [-141, 70], [-125, 70], [-110, 68], [-95, 68],
        [-82, 64], [-78, 52], [-64, 60], [-55, 52], [-60, 46], [-70, 42],
        [-76, 35], [-81, 25], [-83, 30], [-90, 29], [-97, 26], [-96, 19],
        [-87, 21], [-83, 10], [-78, 8], [-85, 11], [-93, 15], [-105, 20],
        [-112, 28], [-117, 32], [-124, 42], [-126, 50], [-136, 58], [-150, 60],
        [-162, 55], [-166, 60], [-168, 66],
      ]),
    ],
  },
  {
    name: 'Greenland',
    rings: [
      ring([
        [-44, 60], [-36, 65], [-22, 70], [-18, 77], [-25, 81], [-45, 82],
        [-62, 79], [-68, 75], [-56, 70], [-52, 64], [-44, 60],
      ]),
    ],
  },
  {
    name: 'South America',
    rings: [
      ring([
        [-78, 9], [-71, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
        [-42, -23], [-53, -34], [-63, -41], [-68, -54], [-74, -52], [-73, -38],
        [-70, -18], [-81, -5], [-78, 2], [-78, 9],
      ]),
    ],
  },
  {
    name: 'Europe',
    rings: [
      ring([
        [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58],
        [5, 61], [15, 69], [28, 71], [40, 66], [58, 69], [60, 55], [48, 46],
        [38, 45], [28, 41], [23, 37], [16, 40], [12, 44], [5, 43], [-5, 36], [-9, 37],
      ]),
      // UK & Ireland simplified
      ring([[-6, 50], [2, 51], [1, 55], [-3, 58], [-6, 56], [-6, 50]]),
    ],
  },
  {
    name: 'Africa',
    rings: [
      ring([
        [-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [25, 32], [33, 31],
        [43, 12], [51, 12], [49, 4], [41, -2], [40, -15], [35, -24], [28, -33],
        [18, -34], [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5], [-16, 11], [-17, 15],
      ]),
      // Madagascar
      ring([[44, -25], [47, -25], [50, -15], [48, -12], [44, -18], [44, -25]]),
    ],
  },
  {
    name: 'Asia',
    rings: [
      ring([
        [27, 41], [36, 37], [35, 31], [43, 13], [54, 17], [59, 22], [56, 26],
        [67, 25], [73, 20], [77, 8], [81, 16], [89, 22], [97, 16], [101, 2],
        [104, 10], [109, 13], [108, 21], [121, 24], [122, 31], [120, 39],
        [129, 35], [131, 43], [141, 52], [160, 60], [176, 66], [170, 70],
        [135, 72], [104, 77], [75, 73], [60, 69], [58, 54], [48, 46], [38, 44], [27, 41],
      ]),
      // Japan
      ring([[130, 31], [136, 34], [141, 38], [145, 44], [141, 44], [137, 37], [131, 34], [130, 31]]),
      // Borneo / Indonesia highlights
      ring([[109, -3], [116, -3], [118, 5], [114, 5], [109, 1], [109, -3]]),
    ],
  },
  {
    name: 'Australia',
    rings: [
      ring([
        [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
        [153, -27], [150, -37], [141, -38], [135, -35], [128, -32], [115, -34], [114, -22],
      ]),
      // New Zealand
      ring([[167, -46], [173, -41], [178, -37], [174, -35], [170, -42], [167, -46]]),
    ],
  },
  {
    name: 'Antarctica',
    rings: [
      ring([
        [-180, -76], [-150, -75], [-110, -73], [-75, -72], [-60, -64], [-40, -72],
        [0, -70], [45, -68], [90, -67], [135, -67], [170, -72], [180, -76],
        [180, -80], [-180, -80], [-180, -76],
      ]),
    ],
  },
];

/**
 * Interactive draggable country silhouettes for Mode 2 (Drag & Compare Distortion Lab).
 * Each uses real-world areas (km²) and recognizable coordinates.
 */
export const INTERACTIVE_COUNTRIES: CountrySpec[] = [
  {
    id: 'greenland',
    name: 'Greenland',
    trueAreaKm2: 2_166_000,
    centroid: { lon: -42, lat: 72 },
    color: 'rgba(56, 217, 245, 0.45)',
    stroke: '#6cebff',
    fact: 'On Mercator, Greenland looks as big as Africa—but Africa is actually 14× larger!',
    polygons: [
      ring([
        [-44, 60], [-36, 65], [-22, 70], [-18, 77], [-25, 80], [-45, 81],
        [-62, 79], [-68, 75], [-56, 70], [-52, 64], [-44, 60],
      ]),
    ],
  },
  {
    id: 'africa',
    name: 'Africa',
    trueAreaKm2: 30_370_000,
    centroid: { lon: 18, lat: 2 },
    color: 'rgba(244, 196, 84, 0.36)',
    stroke: '#ffd573',
    fact: 'Sitting across the Equator, Africa is shown at 1× scale on Mercator—making it look deceptively modest compared to polar regions.',
    polygons: [
      ring([
        [-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [25, 32], [33, 31],
        [43, 12], [51, 12], [49, 4], [41, -2], [40, -15], [35, -24], [28, -33],
        [18, -34], [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5], [-16, 11], [-17, 15],
      ]),
    ],
  },
  {
    id: 'alaska',
    name: 'Alaska',
    trueAreaKm2: 1_723_000,
    centroid: { lon: -152, lat: 64 },
    color: 'rgba(130, 155, 255, 0.48)',
    stroke: '#a6baff',
    fact: 'Alaska looks huge near 64°N on Mercator, yet Mexico (1.96M km²) is actually larger in true area!',
    polygons: [
      ring([
        [-168, 66], [-162, 70], [-141, 70], [-141, 60], [-131, 56], [-136, 58],
        [-148, 60], [-158, 56], [-164, 55], [-162, 59], [-166, 61], [-168, 66],
      ]),
    ],
  },
  {
    id: 'mexico',
    name: 'Mexico',
    trueAreaKm2: 1_964_000,
    centroid: { lon: -102, lat: 23 },
    color: 'rgba(76, 232, 159, 0.42)',
    stroke: '#7effc0',
    fact: 'Mexico is ~14% larger than Alaska in true square kilometers—drag Alaska down onto Mexico to see!',
    polygons: [
      ring([
        [-117, 32], [-108, 31], [-103, 29], [-97, 26], [-96, 19], [-90, 21],
        [-87, 21], [-88, 18], [-92, 15], [-100, 17], [-105, 20], [-110, 25],
        [-114, 31], [-117, 32],
      ]),
    ],
  },
  {
    id: 'brazil',
    name: 'Brazil',
    trueAreaKm2: 8_516_000,
    centroid: { lon: -52, lat: -11 },
    color: 'rgba(84, 214, 140, 0.36)',
    stroke: '#70f2a8',
    fact: 'Brazil is nearly 4× larger than Greenland, even though Mercator makes Greenland look almost as big.',
    polygons: [
      ring([
        [-70, 2], [-60, 4], [-50, 1], [-35, -6], [-38, -14], [-42, -23],
        [-53, -33], [-58, -22], [-65, -11], [-73, -7], [-70, 2],
      ]),
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    trueAreaKm2: 7_692_000,
    centroid: { lon: 134, lat: -25 },
    color: 'rgba(255, 152, 102, 0.4)',
    stroke: '#ffba94',
    fact: 'Australia is 3.5× larger than Greenland! Try dragging Australia up to 70°N on Mercator to watch it balloon.',
    polygons: [
      ring([
        [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
        [153, -27], [150, -37], [141, -38], [135, -35], [128, -32], [115, -34], [114, -22],
      ]),
    ],
  },
];

import { StateSeed } from '../types';

// 50 US states in a clean 11x8 tile-map cartogram (col: 0..10, row: 0..7)
// House seats match the 435-seat apportionment exactly.
export const STATE_SEEDS: StateSeed[] = [
  // Row 0
  { code: 'AK', name: 'Alaska',         col: 0,  row: 0, houseSeats: 1,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 46 },
  { code: 'ME', name: 'Maine',          col: 10, row: 0, houseSeats: 2,  region: 'Northeast', urbanRural: 'rural', sizeBloc: 'small', baseSupport: 54 },

  // Row 1
  { code: 'VT', name: 'Vermont',        col: 9,  row: 1, houseSeats: 1,  region: 'Northeast', urbanRural: 'rural', sizeBloc: 'small', baseSupport: 55 },
  { code: 'NH', name: 'New Hampshire',  col: 10, row: 1, houseSeats: 2,  region: 'Northeast', urbanRural: 'rural', sizeBloc: 'small', baseSupport: 52 },

  // Row 2
  { code: 'WA', name: 'Washington',     col: 0,  row: 2, houseSeats: 10, region: 'West',      urbanRural: 'urban', sizeBloc: 'large', baseSupport: 55 },
  { code: 'ID', name: 'Idaho',          col: 1,  row: 2, houseSeats: 2,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 44 },
  { code: 'MT', name: 'Montana',        col: 2,  row: 2, houseSeats: 2,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 46 },
  { code: 'ND', name: 'North Dakota',   col: 3,  row: 2, houseSeats: 1,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'small', baseSupport: 43 },
  { code: 'MN', name: 'Minnesota',      col: 4,  row: 2, houseSeats: 8,  region: 'Midwest',   urbanRural: 'urban', sizeBloc: 'large', baseSupport: 54 },
  { code: 'WI', name: 'Wisconsin',      col: 5,  row: 2, houseSeats: 8,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'large', baseSupport: 51 },
  { code: 'MI', name: 'Michigan',       col: 6,  row: 2, houseSeats: 13, region: 'Midwest',   urbanRural: 'urban', sizeBloc: 'large', baseSupport: 53 },
  { code: 'NY', name: 'New York',       col: 8,  row: 2, houseSeats: 26, region: 'Northeast', urbanRural: 'urban', sizeBloc: 'large', baseSupport: 56 },
  { code: 'MA', name: 'Massachusetts',  col: 9,  row: 2, houseSeats: 9,  region: 'Northeast', urbanRural: 'urban', sizeBloc: 'large', baseSupport: 57 },
  { code: 'RI', name: 'Rhode Island',   col: 10, row: 2, houseSeats: 2,  region: 'Northeast', urbanRural: 'urban', sizeBloc: 'small', baseSupport: 55 },

  // Row 3
  { code: 'OR', name: 'Oregon',         col: 0,  row: 3, houseSeats: 6,  region: 'West',      urbanRural: 'urban', sizeBloc: 'small', baseSupport: 54 },
  { code: 'NV', name: 'Nevada',         col: 1,  row: 3, houseSeats: 4,  region: 'West',      urbanRural: 'urban', sizeBloc: 'small', baseSupport: 52 },
  { code: 'WY', name: 'Wyoming',        col: 2,  row: 3, houseSeats: 1,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 42 },
  { code: 'SD', name: 'South Dakota',   col: 3,  row: 3, houseSeats: 1,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'small', baseSupport: 44 },
  { code: 'IA', name: 'Iowa',           col: 4,  row: 3, houseSeats: 4,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'small', baseSupport: 49 },
  { code: 'IL', name: 'Illinois',       col: 5,  row: 3, houseSeats: 17, region: 'Midwest',   urbanRural: 'urban', sizeBloc: 'large', baseSupport: 55 },
  { code: 'IN', name: 'Indiana',        col: 6,  row: 3, houseSeats: 9,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'large', baseSupport: 47 },
  { code: 'OH', name: 'Ohio',           col: 7,  row: 3, houseSeats: 15, region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'large', baseSupport: 50 },
  { code: 'PA', name: 'Pennsylvania',   col: 8,  row: 3, houseSeats: 17, region: 'Northeast', urbanRural: 'urban', sizeBloc: 'large', baseSupport: 53 },
  { code: 'NJ', name: 'New Jersey',     col: 9,  row: 3, houseSeats: 12, region: 'Northeast', urbanRural: 'urban', sizeBloc: 'large', baseSupport: 56 },
  { code: 'CT', name: 'Connecticut',    col: 10, row: 3, houseSeats: 5,  region: 'Northeast', urbanRural: 'urban', sizeBloc: 'small', baseSupport: 55 },

  // Row 4
  { code: 'CA', name: 'California',     col: 0,  row: 4, houseSeats: 52, region: 'West',      urbanRural: 'urban', sizeBloc: 'large', baseSupport: 56 },
  { code: 'UT', name: 'Utah',           col: 1,  row: 4, houseSeats: 4,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 47 },
  { code: 'CO', name: 'Colorado',       col: 2,  row: 4, houseSeats: 8,  region: 'West',      urbanRural: 'urban', sizeBloc: 'large', baseSupport: 54 },
  { code: 'NE', name: 'Nebraska',       col: 3,  row: 4, houseSeats: 3,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'small', baseSupport: 46 },
  { code: 'MO', name: 'Missouri',       col: 4,  row: 4, houseSeats: 8,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'large', baseSupport: 47 },
  { code: 'KY', name: 'Kentucky',       col: 5,  row: 4, houseSeats: 6,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 45 },
  { code: 'WV', name: 'West Virginia',  col: 6,  row: 4, houseSeats: 2,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 44 },
  { code: 'VA', name: 'Virginia',       col: 7,  row: 4, houseSeats: 11, region: 'South',     urbanRural: 'urban', sizeBloc: 'large', baseSupport: 53 },
  { code: 'MD', name: 'Maryland',       col: 8,  row: 4, houseSeats: 8,  region: 'South',     urbanRural: 'urban', sizeBloc: 'large', baseSupport: 55 },
  { code: 'DE', name: 'Delaware',       col: 9,  row: 4, houseSeats: 1,  region: 'South',     urbanRural: 'urban', sizeBloc: 'small', baseSupport: 54 },

  // Row 5
  { code: 'AZ', name: 'Arizona',        col: 1,  row: 5, houseSeats: 9,  region: 'West',      urbanRural: 'urban', sizeBloc: 'large', baseSupport: 51 },
  { code: 'NM', name: 'New Mexico',     col: 2,  row: 5, houseSeats: 3,  region: 'West',      urbanRural: 'rural', sizeBloc: 'small', baseSupport: 52 },
  { code: 'KS', name: 'Kansas',         col: 3,  row: 5, houseSeats: 4,  region: 'Midwest',   urbanRural: 'rural', sizeBloc: 'small', baseSupport: 46 },
  { code: 'AR', name: 'Arkansas',       col: 4,  row: 5, houseSeats: 4,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 45 },
  { code: 'TN', name: 'Tennessee',      col: 5,  row: 5, houseSeats: 9,  region: 'South',     urbanRural: 'rural', sizeBloc: 'large', baseSupport: 47 },
  { code: 'NC', name: 'North Carolina', col: 6,  row: 5, houseSeats: 14, region: 'South',     urbanRural: 'rural', sizeBloc: 'large', baseSupport: 51 },
  { code: 'SC', name: 'South Carolina', col: 7,  row: 5, houseSeats: 7,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 47 },

  // Row 6
  { code: 'OK', name: 'Oklahoma',       col: 3,  row: 6, houseSeats: 5,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 44 },
  { code: 'LA', name: 'Louisiana',      col: 4,  row: 6, houseSeats: 6,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 46 },
  { code: 'MS', name: 'Mississippi',    col: 5,  row: 6, houseSeats: 4,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 44 },
  { code: 'AL', name: 'Alabama',        col: 6,  row: 6, houseSeats: 7,  region: 'South',     urbanRural: 'rural', sizeBloc: 'small', baseSupport: 45 },
  { code: 'GA', name: 'Georgia',        col: 7,  row: 6, houseSeats: 14, region: 'South',     urbanRural: 'urban', sizeBloc: 'large', baseSupport: 52 },

  // Row 7
  { code: 'HI', name: 'Hawaii',         col: 0,  row: 7, houseSeats: 2,  region: 'West',      urbanRural: 'urban', sizeBloc: 'small', baseSupport: 55 },
  { code: 'TX', name: 'Texas',          col: 3,  row: 7, houseSeats: 38, region: 'South',     urbanRural: 'rural', sizeBloc: 'large', baseSupport: 48 },
  { code: 'FL', name: 'Florida',        col: 8,  row: 7, houseSeats: 28, region: 'South',     urbanRural: 'urban', sizeBloc: 'large', baseSupport: 51 },
];

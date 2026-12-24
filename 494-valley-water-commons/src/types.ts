export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type WeatherType = 'wet' | 'normal' | 'dry' | 'drought';
export type IrrigationType = 'pivot' | 'drip';
export type EmergencyCapLevel = 0 | 15 | 30;
export type DrawerTab = 'calculator' | 'policy' | 'market' | 'help' | null;

export interface FarmPlot {
  id: string;
  name: string;
  cropName: string;
  irrigationType: IrrigationType;
  /** Radius in meters for circular center-pivot farms */
  radiusM?: number;
  /** Length & width in meters for rectangular drip farms */
  lengthM?: number;
  widthM?: number;
  /** Target seasonal water depth in meters (e.g., 0.45 m) */
  targetDepthM: number;
  /** Irrigation application efficiency (pivot: 0.78, drip: 0.94) */
  efficiency: number;
  /** Player-tuned allocation multiplier (0.55 to 1.15) */
  allocationPct: number;
  /** Whether the player verified the exact geometry/volume this year */
  verifiedThisYear: boolean;
  /** Seasonal water allowance (m³) before excess-tier pricing applies */
  quotaM3: number;
  /** Farm financial health (0-100) */
  viability: number;
  /** Last year's crop yield % */
  lastYieldPct: number;
  /** Last year's water extraction in m³ */
  lastExtractionM3: number;
  /** Whether retrofitted to drip */
  canRetrofitDrip: boolean;
}

export interface MarketOffer {
  id: string;
  sellerFarmId: string;
  buyerFarmId: string;
  volumeM3: number;
  pricePerM3: number;
  executed: boolean;
}

export interface PolicyState {
  /** Base price per m³ up to farm quota ($0.05 - $0.25) */
  basePrice: number;
  /** Excess price per m³ above farm quota ($0.20 - $1.00) */
  excessPrice: number;
  /** Emergency extraction cap percentage (0, 15, or 30) */
  emergencyCapPct: EmergencyCapLevel;
  /** Surface rainwater harvesting catchment level (1 to 3) */
  catchmentLevel: number;
  /** Current rainwater stored in surface catchment (m³) */
  catchmentStoredM3: number;
  /** Maximum surface catchment capacity (m³) */
  catchmentCapacityM3: number;
}

export interface AquiferState {
  /** Current groundwater volume in m³ */
  volumeM3: number;
  /** Maximum aquifer capacity in m³ */
  maxVolumeM3: number;
  /** Minimum aquifer floor in m³ */
  minVolumeM3: number;
  /** Computed depth to water table from surface in meters (10 m = full, 55 m = empty) */
  waterTableDepthM: number;
  /** Depth of Willow Creek shallow town wells (28 m) */
  townWellDepthM: number;
  /** Consecutive years the town wells have been dry */
  consecutiveDryYears: number;
  /** Town well status */
  townWellStatus: 'healthy' | 'low' | 'dry';
}

export interface YearReport {
  year: number;
  weather: WeatherType;
  rainfallRechargeM3: number;
  catchmentCapturedM3: number;
  catchmentUsedM3: number;
  farmExtractionM3: number;
  townExtractionM3: number;
  netAquiferChangeM3: number;
  revenueCredits: number;
  avgYieldPct: number;
  townShortage: boolean;
  summaryText: string;
}

export interface GameState {
  screen: ScreenState;
  year: number;
  maxYears: number;
  weather: WeatherType;
  expectedRechargeM3: number;
  score: number;
  bestScore: number;
  lives: number;
  valleyCredits: number;
  communityHealth: number;
  aquifer: AquiferState;
  policy: PolicyState;
  farms: FarmPlot[];
  marketOffers: MarketOffer[];
  selectedFarmId: string;
  activeDrawer: DrawerTab;
  isSimulatingYear: boolean;
  lastReport: YearReport | null;
  endReason: string;
  grade: string;
  verifiedCalculationsTotal: number;
  tradesCompletedTotal: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    year: number;
    aquiferVolumeM3: number;
    waterTableDepthM: number;
    townWellStatus: string;
    valleyCredits: number;
    communityHealth: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(): void;
  advanceYear(): void;
  openDrawer(tab: DrawerTab, farmId?: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

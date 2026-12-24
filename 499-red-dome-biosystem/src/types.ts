export type ScreenState = 'title' | 'playing' | 'gameover';

export type WeatherState = 'clear' | 'warning' | 'storm';

export interface SimControls {
  electrolysis: number; // 0..100 (%)
  sabatier: number;     // 0..100 (%)
  hydroponics: number;  // 0..100 (%)
  dormReroute: boolean; // cuts dorm power (-5.5 kW), plunges dorms into darkness, hurts morale
  speed: 0 | 1 | 2;     // 0 = paused, 1 = 1x, 2 = 2x
}

export interface CrisisChoice {
  id: string;
  label: string;
  tag: string;
  effectsText: string;
  apply: (state: HabitatState) => string;
}

export interface CrisisEvent {
  id: string;
  kind: 'charter' | 'sabotage';
  title: string;
  description: string;
  choices: CrisisChoice[];
}

export interface HabitatState {
  screen: ScreenState;
  victory: boolean;
  failReason: string;

  // Time
  sol: number;             // 1..30 (continuous float, floor = current sol)
  solProgress: number;     // 0..1 time of day within current sol
  targetSols: number;      // 30

  // Atmosphere & Chemistry
  o2Pct: number;           // Target 19.5 - 22.5% (fail < 14%)
  co2Ppm: number;          // Target 400 - 1200 ppm (warn > 1500, fail > 5000)
  h2Buffer: number;        // 0..100 internal H2 buffer linking Electrolysis -> Sabatier
  waterL: number;          // Liters (start 480, max 600, warn < 150)

  // Biology
  cropHealth: number;      // 0..100%
  foodRations: number;     // Rations (12 crew eat 12/sol; start 180)

  // Physics / Power
  weather: WeatherState;
  stormIntensity: number;  // 0..1
  solarOutputKw: number;   // Current instantaneous kW
  powerDemandKw: number;   // Current demand kW
  netPowerKw: number;      // solar - demand
  batteryKwh: number;      // Current stored kWh
  batteryMaxKwh: number;   // Starts 120 kWh, upgradeable up to 240 kWh
  batteryUpgrades: number; // 0..3
  brownout: boolean;

  // Crew & Civics
  crewAlive: number;       // Starts 12
  morale: number;          // 0..100%
  charterTrust: number;    // 0..100%
  crewSpeedFactor: number; // 0.35..1.0 (drops when O2 is low)
  rationFactor: number;    // 0.7..1.1 (affected by charter votes)
  sabotageActive: boolean; // Secret resource leak until resolved

  // Live deltas per Sol (for UI indicators)
  deltaO2: number;
  deltaCo2: number;
  deltaWater: number;

  // Warnings & Telemetry
  activeWarnings: string[];
  lastLog: string;
  pendingEvent: CrisisEvent | null;
  triggeredEventIds: string[];
  hypoxiaTimer: number;    // Seconds spent in critical O2/CO2
  score: number;

  controls: SimControls;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    sol: number;
    o2Pct: number;
    co2Ppm: number;
    waterL: number;
    batteryKwh: number;
    morale: number;
    weather: WeatherState;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(): void;
  restart(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

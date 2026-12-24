import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { initAudioAssets, toggleAudioMute } from './audio';
import { StorefrontScene } from './scenes/StorefrontScene';
import { EmpireState, MarketId } from './types';
import { DashboardController } from './ui/DashboardController';

const STORAGE_KEY = 'equilibrium_empire_save_v1';

function createDefaultState(): EmpireState {
  return {
    screen: 'title',
    activeMarket: 'farm',
    daysSimulated: 0,
    totalProfit: 0,
    mastery: {
      farm: false,
      cafe: false,
      airline: false,
      water: false,
    },
    farm: {
      price: 8.0,
      qty: 34,
      sawZeroSales: false,
    },
    cafe: {
      price: 11.5,
      brandUpgrade: false,
      surgePricing: false,
    },
    airline: {
      playerStrategy: 'high',
      rivalStrategy: 'high',
      rivalMode: 'rational',
      testedCells: ['high-high'],
    },
    water: {
      qty: 36,
      regulatorCap: false,
      testedUnconstrained: false,
      testedRegulated: false,
    },
  };
}

async function bootstrap(): Promise<void> {
  // Ensure custom offline fonts are ready before rendering Canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font promise fails
    }
  }

  // Kick off audio buffer preload in background
  void initAudioAssets();

  // Hydrate saved progress while always starting fresh on the title screen
  const defaults = createDefaultState();
  const saved = await loadState<Partial<EmpireState>>(STORAGE_KEY, {});
  const initialState: EmpireState = {
    ...defaults,
    totalProfit: typeof saved.totalProfit === 'number' ? saved.totalProfit : 0,
    daysSimulated: typeof saved.daysSimulated === 'number' ? saved.daysSimulated : 0,
    mastery: {
      farm: Boolean(saved.mastery?.farm),
      cafe: Boolean(saved.mastery?.cafe),
      airline: Boolean(saved.mastery?.airline),
      water: Boolean(saved.mastery?.water),
    },
  };

  const controller = new DashboardController(initialState, (st) => {
    void saveState(STORAGE_KEY, {
      totalProfit: st.totalProfit,
      daysSimulated: st.daysSimulated,
      mastery: st.mastery,
    });
  });

  const storefrontScene = new StorefrontScene(() => {
    controller.attachScene(storefrontScene);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0f172a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [storefrontScene],
  });

  // WebGL context loss resilience
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const st = controller.getState();
    if (st.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      controller.startGame();
      return;
    }
    if (st.screen !== 'playing') return;
    if (e.key === '1') controller.selectMarket('farm');
    else if (e.key === '2') controller.selectMarket('cafe');
    else if (e.key === '3') controller.selectMarket('airline');
    else if (e.key === '4') controller.selectMarket('water');
    else if (e.key === 'Enter') {
      e.preventDefault();
      controller.lockInDay();
    } else if (e.key.toLowerCase() === 'm') {
      toggleAudioMute();
    }
  });

  // Expose deterministic window.game handle for pf-inspect & pf-playtest
  window.game = {
    get state() {
      const st = controller.getState();
      return {
        screen: st.screen,
        score: st.totalProfit,
        lives: 4 - controller.getMasteryCount(),
        activeMarket: st.activeMarket,
        masteryCount: controller.getMasteryCount(),
        daysSimulated: st.daysSimulated,
        player: { x: 0, y: 0 },
        empire: st,
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        storefrontScene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('StorefrontScene');
    },
    resume() {
      game.scene.resume('StorefrontScene');
    },
    selectMarket(market: MarketId) {
      controller.selectMarket(market);
    },
    lockInDay() {
      controller.lockInDay();
    },
  };
}

void bootstrap();

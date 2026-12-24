import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CafeAudio } from './audio';
import { EconomyEngine } from './economy';
import { CafeScene } from './scenes/CafeScene';
import { CafeUI } from './ui';
import { GameHandle } from './types';

interface SavedRecord {
  bestMonthProfit: number;
}

const DEFAULT_RECORD: SavedRecord = {
  bestMonthProfit: 0,
};

async function bootstrap(): Promise<void> {
  // Wait for bundled offline fonts so Canvas & HUD typography render crisply
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if font loading fails in headless mode
    }
  }

  const economy = new EconomyEngine();
  const audio = new CafeAudio();
  void audio.preload();

  const saved = await loadState<SavedRecord>('bean_counter_record', DEFAULT_RECORD);
  let bestMonthProfit = Number.isFinite(saved?.bestMonthProfit) ? saved.bestMonthProfit : 0;

  const cafeScene = new CafeScene();

  const ui = new CafeUI(economy, audio, {
    onStartGame: () => {
      economy.startNewGame();
      cafeScene.refreshLayout();
    },
    onRestartGame: () => {
      economy.startNewGame();
      cafeScene.refreshLayout();
    },
    onContinueMonth: () => {
      economy.continueNextMonth();
      cafeScene.refreshLayout();
    },
  });

  cafeScene.bindSystems(economy, audio, (dt) => ui.renderGraph(dt));

  economy.on('monthEnded', () => {
    if (economy.state.monthProfit > bestMonthProfit) {
      bestMonthProfit = Math.round(economy.state.monthProfit);
      void saveState('bean_counter_record', { bestMonthProfit });
    }
  });

  registerAutoSave(
    () => ({
      bean_counter_record: {
        bestMonthProfit: Math.max(bestMonthProfit, Math.round(economy.state.monthProfit)),
      },
    }),
    { intervalMs: 15000 },
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#f7efe2',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [cafeScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  // Keyboard shortcuts (Space = Pause/Resume, 1/2/3 = Speed)
  window.addEventListener('keydown', (e) => {
    if (economy.state.screen !== 'playing') return;
    if (e.code === 'Space') {
      e.preventDefault();
      economy.setSpeed(economy.state.speed === 0 ? 1 : 0);
    } else if (e.key === '1') {
      economy.setSpeed(1);
    } else if (e.key === '2') {
      economy.setSpeed(2);
    } else if (e.key === '3') {
      economy.setSpeed(4);
    }
  });

  // Deterministic debug & playtest handle
  const handle: GameHandle = {
    get state() {
      const s = economy.state;
      const m = economy.getMetrics();
      return {
        screen: s.screen,
        score: Math.round(s.monthProfit),
        lives: s.bankrupt ? 0 : 1,
        day: s.day,
        month: s.month,
        cash: Math.round(s.cash),
        monthProfit: Math.round(s.monthProfit),
        todayCups: s.todayCups,
        breakEvenUnits: m.breakEvenUnits !== null ? Math.ceil(m.breakEvenUnits) : null,
        isUnderpricingTrap: m.isUnderpricingTrap,
        breakdownActive: s.breakdown.active,
        player: { x: 1280, y: 505 },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        cafeScene.stepSimulation(dt);
      }
      ui.syncAll();
    },
    pause() {
      economy.setSpeed(0);
    },
    resume() {
      economy.setSpeed(1);
    },
    setCoffeePrice(price: number) {
      economy.setCoffeePrice(price);
    },
    triggerBreakdown() {
      economy.triggerBreakdown();
    },
    repairMachine(fullOverhaul = false) {
      economy.repairMachine(fullOverhaul);
    },
  };

  window.game = handle;
}

void bootstrap();

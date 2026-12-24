import Phaser from 'phaser';
import { EconomySim } from './sim/economy';
import { SoundManager } from './audio/sound';
import { TownScene } from './scenes/TownScene';
import { HudController } from './ui/hud';
import { NodeId, ShockId } from './types';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts so canvas text uses LilitaOne & VarelaRound
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Proceed gracefully if font loading is unavailable
    }
  }

  const economy = new EconomySim();
  const soundMgr = new SoundManager();
  void soundMgr.preload();

  const townScene = new TownScene();
  townScene.bindSystems(economy, soundMgr);

  let screen: 'title' | 'playing' | 'gameover' = 'title';

  const startGameplay = (): void => {
    if (screen === 'playing') return;
    screen = 'playing';
    townScene.setPlaying(true);
    hud.showPlayingHud();
  };

  const hud = new HudController(economy, soundMgr, startGameplay);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#8ea96d',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [townScene],
  };

  const game = new Phaser.Game(config);

  // Guard WebGL context loss cleanly
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        townScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        townScene.setPaused(false);
      });
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      const snap = economy.getSnapshot();
      const activeShocks = (Object.keys(snap.shocks) as ShockId[]).filter(
        (k) => snap.shocks[k]
      );
      return {
        screen,
        score: snap.gdp,
        lives: snap.wiredCount,
        player: {
          wiredCount: snap.wiredCount,
          activeShocks,
        },
        economy: snap,
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        townScene.stepSimulation(dt);
      }
      hud.render(economy.getSnapshot());
    },
    pause() {
      townScene.setPaused(true);
    },
    resume() {
      townScene.setPaused(false);
    },
    start() {
      startGameplay();
    },
    triggerShock(shock: ShockId) {
      economy.toggleShock(shock);
      hud.render(economy.getSnapshot());
    },
    resetShocks() {
      economy.resetShocks();
      hud.render(economy.getSnapshot());
    },
    toggleLink(a: NodeId, b: NodeId) {
      const res = economy.toggleLinkByNodes(a, b);
      hud.render(economy.getSnapshot());
      return res.connected;
    },
  };
}

void bootstrap();

import Phaser from 'phaser';
import { AudioController } from './game/audio';
import { RadarScene } from './game/RadarScene';
import { FreightSimulation } from './game/simulation';
import { HudController } from './ui/HudController';

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before Phaser renders canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if font readiness rejects
    }
  }

  const sim = new FreightSimulation();
  const audio = new AudioController();
  void audio.preload();

  let hud!: HudController;
  let phaserGame: Phaser.Game | null = null;

  const getScene = (): RadarScene | null => {
    if (!phaserGame) return null;
    return (phaserGame.scene.getScene('RadarScene') as RadarScene) ?? null;
  };

  hud = new HudController(sim, audio, getScene);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#040b14',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [RadarScene],
  };

  phaserGame = new Phaser.Game(config);
  phaserGame.scene.start('RadarScene', {
    sim,
    onSelectChokepoint: (id: any) => hud.selectChokepoint(id),
    onClearSelection: () => hud.clearSelection(),
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for automated playtesting & inspection
  window.game = {
    get state() {
      const snap = sim.getSnapshot();
      return {
        screen: snap.screen,
        score: snap.score,
        lives: snap.reputation,
        day: Math.round(snap.day * 10) / 10,
        budgetK: snap.budgetK,
        onTimeRate: snap.onTimeRate,
        activeVessels: snap.vessels.length,
        pendingContracts: snap.contracts.length,
        player: {
          reputation: snap.reputation,
          phase: snap.phase,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt, true);
      }
    },
    pause() {
      sim.setSpeed(0);
    },
    resume() {
      sim.setSpeed(1);
    },
    start() {
      hud.startShift();
    },
    dispatchFirst() {
      return hud.dispatchFirstContract();
    },
  };
}

void bootstrap();

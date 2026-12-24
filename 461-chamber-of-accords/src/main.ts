import Phaser from 'phaser';
import { councilAudio } from './audio';
import { ChamberScene } from './scenes/ChamberScene';
import { DiplomacySimulation } from './simulation';
import { CouncilUI } from './ui';

async function boot(): Promise<void> {
  // Ensure offline OFL fonts are loaded before Phaser draws canvas labels
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if font loading rejects
    }
  }

  const sim = new DiplomacySimulation();
  new CouncilUI(sim);
  void councilAudio.init();

  const startBtn = document.getElementById('btn-start') as HTMLButtonElement | null;
  if (startBtn) startBtn.disabled = true;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0F2342',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [],
  });

  // Add and start ChamberScene with simulation instance
  game.scene.add('ChamberScene', ChamberScene, true, {
    sim,
    onReady: () => {
      if (startBtn) startBtn.disabled = false;
    },
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      sim.sim(seconds);
    },
    pause() {
      game.scene.pause('ChamberScene');
    },
    resume() {
      game.scene.resume('ChamberScene');
    },
    startSession() {
      sim.startSession();
    },
    restartSession() {
      sim.restartSession();
    },
  };
}

void boot();

import Phaser from 'phaser';
import { gameAudio } from './audio';
import { CorridorScene } from './scenes/CorridorScene';
import { CorridorSim } from './simulation';
import { GameHandle } from './types';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Fallback gracefully if font loading rejects
  }

  const sim = new CorridorSim();
  await sim.hydrateSave();

  const hud = new HudController(sim);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#e9dfc9',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [new CorridorScene(sim)],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Keyboard shortcuts for desktop accessibility & quick segment editing
  window.addEventListener('keydown', (e) => {
    if (sim.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      void gameAudio.initAndUnlock();
      sim.startGame();
      return;
    }
    if (sim.screen !== 'playing') return;

    if (e.key >= '1' && e.key <= '6') {
      sim.selectSegment(Number(e.key) - 1);
    } else if (e.key.toLowerCase() === 'b' && sim.selectedSegmentId !== null) {
      sim.assignSegmentVision(sim.selectedSegmentId, 'bikeway');
    } else if (e.key.toLowerCase() === 'h' && sim.selectedSegmentId !== null) {
      sim.assignSegmentVision(sim.selectedSegmentId, 'housing');
    } else if (e.key.toLowerCase() === 'p' && sim.selectedSegmentId !== null) {
      sim.assignSegmentVision(sim.selectedSegmentId, 'park');
    } else if (e.key.toLowerCase() === 'm') {
      gameAudio.toggleMute();
      hud.render();
    } else if (e.key === 'Escape') {
      sim.selectStakeholder(null);
    }
  });

  // Expose typed window.game handle for deterministic testing and state inspection
  const handle: GameHandle = {
    get state() {
      return {
        screen: sim.screen,
        phase: sim.phase,
        score: sim.outcome?.finalScore ?? sim.getConsensus() * 10,
        lives: Math.max(0, Math.round(100 - sim.recallRisk)),
        budget: sim.budget,
        petitionsVerified: sim.petitionsVerified,
        publicTrust: sim.publicTrust,
        recallRisk: sim.recallRisk,
        consensus: sim.getConsensus(),
        developerDecision: sim.developerDecision,
        player: {
          selectedSegmentId: sim.selectedSegmentId,
          selectedStakeholderId: sim.selectedStakeholderId,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.render();
    },
    pause() {
      sim.setPaused(true);
      phaserGame.scene.pause('CorridorScene');
    },
    resume() {
      sim.setPaused(false);
      phaserGame.scene.resume('CorridorScene');
    },
  };

  window.game = handle;
}

void boot();

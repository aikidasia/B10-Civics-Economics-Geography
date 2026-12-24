import Phaser from 'phaser';
import { GameAudio } from './audio';
import { MapScene } from './scenes/MapScene';
import { ColdChainSimulation } from './simulation';
import type { GameHandle } from './types';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed even if font readiness rejects
    }
  }

  const audio = new GameAudio();
  void audio.preload();

  const sim = new ColdChainSimulation();
  const hud = new HudController(sim, audio);
  const mapScene = new MapScene();
  mapScene.bindSimulation(sim, () => {
    hud.renderAll();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#07111f',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [mapScene],
  });

  // Periodic HUD refresh for smooth live thermal readouts & clock
  window.setInterval(() => {
    hud.tickHud();
  }, 120);

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return {
        screen: sim.screen,
        missionId: sim.scenario.id,
        score: sim.computeScore(),
        funds: sim.funds,
        globalImmunity: sim.getGlobalImmunity(),
        targetImmunity: sim.scenario.globalImmunityTarget,
        elapsedHours: Math.round(sim.elapsedHours * 100) / 100,
        paused: sim.paused,
        speed: sim.speed,
        activeShipments: sim.shipments.length,
        readyBatches: sim.getTotalReadyBatches(),
        deliveredDoses: sim.deliveredDoses,
        spoiledDoses: sim.spoiledDoses,
        victory: sim.victory,
        lives: Math.max(0, sim.getTotalReadyBatches() + sim.shipments.length),
        player: {
          selectedNodeId: sim.selectedNodeId,
          selectedShipmentId: sim.selectedShipmentId,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.renderAll();
    },
    pause() {
      sim.paused = true;
      hud.renderAll();
    },
    resume() {
      sim.paused = false;
      hud.renderAll();
    },
    startMission(missionId?: string) {
      hud.startMission(missionId);
    },
  };

  window.game = handle;
}

void boot();

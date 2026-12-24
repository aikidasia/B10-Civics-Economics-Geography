import Phaser from 'phaser';
import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ValleyAudio } from './audio';
import { ValleyScene } from './scenes/ValleyScene';
import { SavedValleyData, ValleySimulation } from './simulation';
import { ValleyUI } from './ui';

const SAVE_KEY = 'river_valley_steward_save_v1';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (n: string) => any } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading timeout
    }
  }

  const sim = new ValleySimulation();
  const audio = new ValleyAudio();
  audio.preload().catch(() => {});

  // Hydrate saved valley progress if present
  const saved = await loadState<SavedValleyData | null>(SAVE_KEY, null);
  if (saved && typeof saved === 'object' && saved.schemaVersion === 1) {
    sim.hydrate(saved);
  }

  let screenState: 'title' | 'playing' | 'gameover' = 'title';
  const scene = new ValleyScene();

  const ui = new ValleyUI(sim, audio, {
    onStart: () => {
      screenState = 'playing';
      sim.paused = false;
      ui.refreshHud();
    },
    onNewValley: () => {
      sim.resetNewValley();
      deleteState(SAVE_KEY).catch(() => {});
      ui.showToast('Started a fresh Surya-Mekha River Valley!');
    },
    onSaveCheckpoint: () => {
      saveState(SAVE_KEY, sim.serialize()).catch(() => {});
    },
  });

  // Pause simulation until player clicks Begin Stewardship
  sim.paused = true;

  scene.setCallbacks(
    sim,
    (col, row) => {
      if (screenState !== 'playing') return;
      audio.unlockAndStartBgm();
      const changed = sim.applyToolAt(col, row);
      if (changed) {
        saveState(SAVE_KEY, sim.serialize()).catch(() => {});
      }
      processSimEvents();
      ui.refreshHud();
    },
    () => {
      // Hover handled in ValleyScene
    }
  );

  function processSimEvents(): void {
    const events = sim.drainEvents();
    for (const ev of events) {
      if (ev.type === 'build') {
        audio.playSfx('build');
        if (ev.col !== undefined && ev.row !== undefined && ev.text) {
          scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
        }
      } else if (ev.type === 'demolish') {
        audio.playSfx('demolish');
        if (ev.col !== undefined && ev.row !== undefined && ev.text) {
          scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
        }
      } else if (ev.type === 'raft_launch') {
        audio.playSfx('splash');
        if (ev.col !== undefined && ev.row !== undefined && ev.text) {
          scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
        }
      } else if (ev.type === 'raft_deliver') {
        audio.playSfx('coin');
        if (ev.col !== undefined && ev.row !== undefined && ev.text) {
          scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
        }
      } else if (ev.type === 'monsoon_start') {
        audio.playSfx('monsoon');
        if (ev.text) ui.showToast(ev.text, Boolean(ev.alert));
      } else if (ev.type === 'monsoon_end' || ev.type === 'toast') {
        if (ev.text) ui.showToast(ev.text, Boolean(ev.alert));
      } else if (ev.type === 'era_unlock') {
        if (ev.text) ui.showToast(ev.text, false);
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#172722',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Step simulation deterministically inside Phaser's prestep loop
  let hudRefreshAccum = 0;
  game.events.on('step', (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.1);
    if (screenState === 'playing') {
      sim.step(dt);
      processSimEvents();
      hudRefreshAccum += dt;
      if (hudRefreshAccum >= 0.2) {
        hudRefreshAccum = 0;
        ui.refreshHud();
      }
    }
  });

  // Periodic & tab-close auto-save
  registerAutoSave(
    () => ({
      [SAVE_KEY]: sim.serialize(),
    }),
    { intervalMs: 12000 }
  );

  // Expose typed window.game handle for deterministic playtesting & inspection
  const syncWindowState = () => {
    const goal = sim.getEngineeringGoalStatus();
    return {
      screen: screenState,
      score: Math.round(sim.score),
      era: sim.era,
      coins: Math.floor(sim.coins),
      rice: Math.floor(sim.rice),
      population: Math.floor(sim.population),
      waterLevel: Math.round(sim.waterLevel),
      smogLevel: Math.round(sim.smogLevel),
      healthIndex: Math.round(sim.healthIndex),
      cleanGridPct: Math.round(sim.cleanGridPct),
      monsoonActive: sim.monsoonActive,
      engineeringGoalMet: goal.met,
      badgesEarned: sim.badges.filter((b) => b.earned).length,
      raftsDelivered: sim.raftsDelivered,
      selectedTool: sim.selectedTool,
      paused: sim.paused,
    };
  };

  window.game = {
    get state() {
      return syncWindowState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      const wasPaused = sim.paused;
      sim.paused = false;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      sim.paused = wasPaused;
      processSimEvents();
      ui.refreshHud();
    },
    pause() {
      sim.paused = true;
      ui.refreshHud();
    },
    resume() {
      sim.paused = false;
      ui.refreshHud();
    },
    startGame() {
      screenState = 'playing';
      sim.paused = false;
      ui.dismissTitle();
      ui.refreshHud();
    },
    openMasteryModal() {
      ui.openMasteryModal();
    },
    openBadgesModal() {
      ui.openBadgesModal();
    },
  };
}

bootstrap();

import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DeliberationScene } from './scenes/DeliberationScene';
import { CourtroomUI } from './ui/CourtroomUI';
import { CourtAudio } from './audio';
import { PersistentRecord } from './types';

const DEFAULT_RECORD: PersistentRecord = {
  bestReputation: 0,
  sessionsCompleted: 0,
  perfectCases: 0,
};

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if font readiness rejects.
    }
  }

  const bus = new EventEmitter();
  const audio = new CourtAudio();
  void audio.preload();

  const scene = new DeliberationScene();

  const savedRaw = await loadState<Partial<PersistentRecord>>('foreperson_record', DEFAULT_RECORD);
  const record: PersistentRecord = {
    bestReputation: Number.isFinite(savedRaw?.bestReputation)
      ? Number(savedRaw.bestReputation)
      : 0,
    sessionsCompleted: Number.isFinite(savedRaw?.sessionsCompleted)
      ? Number(savedRaw.sessionsCompleted)
      : 0,
    perfectCases: Number.isFinite(savedRaw?.perfectCases)
      ? Number(savedRaw.perfectCases)
      : 0,
  };

  const ui = new CourtroomUI(bus, scene, audio, (rep, perfectCount) => {
    record.sessionsCompleted += 1;
    record.bestReputation = Math.max(record.bestReputation, rep);
    record.perfectCases = Math.max(record.perfectCases, perfectCount);
    void saveState('foreperson_record', record);
    ui.showRecord(record);
  });
  ui.showRecord(record);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#1b1009',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [],
  });

  game.scene.add('DeliberationScene', scene, true, { bus, audio });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
  };
}

void bootstrap();

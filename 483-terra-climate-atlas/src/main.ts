import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AtlasAudio } from './audio';
import { AtlasScene } from './scenes/AtlasScene';
import { ClimateSimulation } from './simulation';
import { PersistedAtlasData, PresetId, ToolId } from './types';
import { AtlasUI } from './ui';

const DEFAULT_SAVE: PersistedAtlasData = {
  schemaVersion: 1,
  highScore: 0,
  completedGoalIds: [],
};

// Phaser 4 TileSprite hardware-repeat patch to prevent 1-2px mipmap UV seams
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions: { wrapFrame: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run: (ctx: unknown, go: { isCropped: boolean }, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS: number; wrapT: number } };
          u0: number;
          v0: number;
          u1: number;
          v1: number;
        };
        uvMatrix: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx, go, el) {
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
    await document.fonts.ready;
  }

  const audio = new AtlasAudio();
  void audio.preload();

  let ui: AtlasUI | null = null;
  let sim: ClimateSimulation;
  const scene = new AtlasScene();

  const buildSavePayload = (): PersistedAtlasData => ({
    schemaVersion: 1,
    highScore: Math.max(sim.stats.highScore, sim.stats.score),
    completedGoalIds: sim.goals.filter((g) => g.completed).map((g) => g.id),
  });

  const persistProgress = async (): Promise<void> => {
    if (!sim) return;
    await saveState('terra_atlas_records', buildSavePayload());
  };

  sim = new ClimateSimulation({
    onBiomeStabilized: (tile) => {
      if (!scene.isTitleScreen) {
        scene.spawnBiomeSparkle(tile);
        audio.play('chime', { volume: 0.35, minGapMs: 1800 });
      }
    },
    onGoalCompleted: () => {
      audio.play('goal', { volume: 0.6 });
      void persistProgress();
    },
    onVolcanoStarted: () => {
      audio.play('volcano', { volume: 0.65 });
      scene.markDirty();
      ui?.refreshHUD();
    },
    onVolcanoEnded: () => {
      scene.markDirty();
      ui?.refreshHUD();
    },
    onToast: (msg, kind) => {
      if (!scene.isTitleScreen) {
        ui?.showToast(msg, kind);
      }
    },
  });

  // Hydrate persisted high score & completed goals safely
  const saved = await loadState<PersistedAtlasData>('terra_atlas_records', DEFAULT_SAVE);
  if (saved && typeof saved === 'object') {
    if (Number.isFinite(saved.highScore)) {
      sim.stats.highScore = Math.max(sim.stats.highScore, saved.highScore);
    }
    if (Array.isArray(saved.completedGoalIds)) {
      for (const g of sim.goals) {
        if (saved.completedGoalIds.includes(g.id)) {
          g.completed = true;
        }
      }
    }
  }

  scene.bindDependencies(sim, audio, {
    onHoverTile: (tile) => ui?.updateInspector(tile),
    onToast: (msg, kind) => ui?.showToast(msg, kind),
    onStatsChanged: () => {
      ui?.refreshHUD();
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#071326',
    width: window.innerWidth,
    height: window.innerHeight,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (game) => {
        enableTileSpriteHardwareRepeat(game);
        const canvas = game.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [scene],
  };

  new Phaser.Game(config);

  ui = new AtlasUI(sim, scene, audio, () => {
    sim.goalsEnabled = true;
    registerAutoSave(() => ({ terra_atlas_records: buildSavePayload() }), { intervalMs: 12000 });
  });

  // Periodic lightweight HUD refresh (for volcano countdown & live climate stats)
  window.setInterval(() => {
    if (!scene.isTitleScreen) {
      ui?.refreshHUD();
    }
  }, 400);

  // Expose deterministic window.game handle for pf-playtest & pf-inspect
  window.game = {
    get state() {
      const screen: 'title' | 'playing' | 'gameover' = scene.isTitleScreen ? 'title' : 'playing';
      return {
        screen,
        score: sim.stats.score,
        highScore: sim.stats.highScore,
        lives: 3,
        paused: sim.paused,
        activeTool: scene.activeTool,
        activeBiomes: sim.stats.activeBiomes.length,
        thrivingAdaptations: sim.stats.thrivingCount,
        volcanoActive: sim.volcano.active,
        goalsCompleted: sim.goals.filter((g) => g.completed).length,
        player: { x: sim.volcano.col, y: sim.volcano.row },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      scene.markDirty();
      ui?.refreshHUD();
    },
    pause() {
      sim.paused = true;
      ui?.refreshHUD();
    },
    resume() {
      sim.paused = false;
      ui?.refreshHUD();
    },
    start() {
      ui?.dismissTitle();
    },
    triggerVolcano() {
      sim.triggerVolcano();
      scene.markDirty();
      ui?.refreshHUD();
    },
    selectTool(tool: ToolId) {
      ui?.selectTool(tool);
    },
    applyPreset(preset: PresetId) {
      ui?.applyPreset(preset);
    },
  };
}

void bootstrap();

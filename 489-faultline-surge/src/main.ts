import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { MapScene } from './scenes/MapScene';
import { AudioController } from './audio';
import { HudController } from './ui/hud';
import type { GameHandle, LayerState, MitigationType } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font readiness check rejects
    }
  }

  const bus = new EventEmitter();
  const audio = new AudioController();
  void audio.preload();

  const mapScene = new MapScene();
  new HudController(bus, mapScene, audio);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070d14',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'default',
    },
    scene: [mapScene],
  };

  const game = new Phaser.Game(config);

  // Pass shared bus & audio into MapScene once Phaser creates it
  game.scene.start('MapScene', { bus, audio });

  // Handle WebGL context loss gracefully
  game.canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
  });

  const handle: GameHandle = {
    get state() {
      return mapScene.getStateSnapshot();
    },
    sim(seconds: number) {
      mapScene.simDeterministic(seconds);
    },
    pause() {
      mapScene.setPaused(true);
    },
    resume() {
      mapScene.setPaused(false);
    },
    startGame() {
      mapScene.startGame();
    },
    selectSector(col: number, row: number) {
      mapScene.selectSector(col, row);
    },
    toggleLayer(layer: keyof LayerState) {
      mapScene.toggleLayer(layer);
    },
    toggleMitigation(type: MitigationType) {
      mapScene.toggleMitigation(type);
    },
    runSimulation() {
      mapScene.runSimulation();
    },
    loadScenario(index: number) {
      mapScene.loadScenario(index);
    },
  };

  window.game = handle;
}

void boot();

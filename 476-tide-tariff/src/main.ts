import Phaser from 'phaser';
import { GameAudio } from './audio';
import { BayScene } from './scenes/BayScene';
import {
  COOP_BROKER_COST,
  ECO_NET_COST,
  SCRUBBER_COST,
  advanceTurn,
  applyBanquetChoice,
  createInitialSimState,
  executePermitTrade,
  generatePermitTrades,
  recomputeWarnings,
} from './sim';
import { CapLevel, GameHandle, SimState } from './types';
import { UIController } from './ui';

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load errors in headless environments
    }
  }

  const audio = new GameAudio();
  void audio.preload();

  let simState: SimState = createInitialSimState('title');
  let bayScene: BayScene | null = null;

  const syncAll = () => {
    ui.render(simState);
    bayScene?.syncVisualsFromState();
    syncWindowGameState();
  };

  const handleStart = () => {
    audio.unlockAndStartBgm();
    audio.play('policy');
    simState.screen = 'playing';
    syncAll();
  };

  const handleSetTax = (tax: 0 | 15 | 30 | 45) => {
    if (simState.screen !== 'playing') return;
    audio.play('policy');
    simState.policy.pigouvianTax = tax;
    syncAll();
  };

  const handleSetCap = (level: CapLevel) => {
    if (simState.screen !== 'playing') return;
    audio.play('policy');
    const prev = simState.policy.capLevel;
    simState.policy.capLevel = level;
    if (level !== 'off' && prev !== level) {
      simState.permitTrades = generatePermitTrades(simState);
    } else if (level === 'off') {
      simState.permitTrades = [];
    }
    syncAll();
  };

  const handleToggleCoop = () => {
    if (simState.screen !== 'playing') return;
    if (!simState.policy.cooperativeQuota) {
      if (simState.treasury < COOP_BROKER_COST) return;
      simState.treasury -= COOP_BROKER_COST;
      simState.policy.cooperativeQuota = true;
      audio.play('policy');
      bayScene?.spawnPopup('boat_saltwind', 'Fleet Co-op Signed!', '#2ec4b6');
    } else {
      simState.policy.cooperativeQuota = false;
      audio.play('click');
    }
    syncAll();
  };

  const handleBuyEcoNet = (boatId?: string): boolean => {
    if (simState.screen !== 'playing' || simState.treasury < ECO_NET_COST) return false;
    const target = boatId
      ? simState.boats.find((b) => b.id === boatId && !b.hasEcoNets)
      : simState.boats.find((b) => !b.hasEcoNets);
    if (!target) return false;
    simState.treasury -= ECO_NET_COST;
    target.hasEcoNets = true;
    audio.play('upgrade');
    bayScene?.spawnPopup(target.id, 'Eco-Nets Installed!', '#56d884');
    syncAll();
    return true;
  };

  const handleBuyScrubber = (factoryId?: string): boolean => {
    if (simState.screen !== 'playing' || simState.treasury < SCRUBBER_COST) return false;
    const target = factoryId
      ? simState.factories.find((f) => f.id === factoryId && !f.hasScrubbers)
      : simState.factories.find((f) => !f.hasScrubbers);
    if (!target) return false;
    simState.treasury -= SCRUBBER_COST;
    target.hasScrubbers = true;
    audio.play('upgrade');
    bayScene?.spawnPopup(target.id, 'Scrubbers Installed!', '#56d884');
    syncAll();
    return true;
  };

  const handleExecuteTrade = (tradeId: string): boolean => {
    if (simState.screen !== 'playing') return false;
    const trade = executePermitTrade(simState, tradeId);
    if (!trade) return false;
    audio.play('trade');
    bayScene?.spawnPopup(trade.buyerId, `Permit +$${trade.efficiencyGain}`, '#2ec4b6');
    syncAll();
    return true;
  };

  const handleEndTurn = () => {
    if (simState.screen !== 'playing' || simState.activeBanquet !== null) return;
    const result = advanceTurn(simState);
    if (result.won) {
      audio.play('victory');
    } else if (result.collapsed) {
      audio.play('collapse');
    } else if (result.banquetTriggered) {
      audio.play('banquet');
    } else if (result.heatwaveStarted) {
      audio.play('heatwave');
    } else {
      audio.play('turn');
    }
    bayScene?.flashTurnFeedback();
    syncAll();
  };

  const handleBanquetChoice = (choiceId: string) => {
    if (applyBanquetChoice(simState, choiceId)) {
      audio.play('policy');
      syncAll();
    }
  };

  const handleRestart = () => {
    audio.play('policy');
    simState = createInitialSimState('playing');
    if (bayScene) {
      bayScene.scene.restart({
        simState,
        onSelectEntity: handleSelectEntity,
        onReady: () => {
          ui.markSceneReady();
          syncAll();
        },
      });
    } else {
      syncAll();
    }
  };

  const handleSelectEntity = (id: string) => {
    if (simState.screen !== 'playing') return;
    audio.play('click');
    simState.selectedEntityId = simState.selectedEntityId === id ? null : id;
    syncAll();
  };

  const ui = new UIController({
    onStart: handleStart,
    onSetTax: handleSetTax,
    onSetCap: handleSetCap,
    onToggleCoop: handleToggleCoop,
    onBuyEcoNet: handleBuyEcoNet,
    onBuyScrubber: handleBuyScrubber,
    onExecuteTrade: handleExecuteTrade,
    onEndTurn: handleEndTurn,
    onBanquetChoice: handleBanquetChoice,
    onPlayAgain: handleRestart,
    onToggleMute: () => audio.toggleMute(),
    onCloseInspector: () => {
      simState.selectedEntityId = null;
      syncAll();
    },
  });
  ui.setMutedIcon(audio.isMuted());

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#133c55',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [BayScene],
  });

  // Guard WebGL context loss
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Start BayScene with data
  game.scene.start('BayScene', {
    simState,
    onSelectEntity: handleSelectEntity,
    onReady: () => {
      bayScene = game.scene.getScene('BayScene') as BayScene;
      ui.markSceneReady();
      syncAll();
    },
  });

  // Keyboard shortcuts (Space/Enter to start or advance turn, M to mute)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      ui.setMutedIcon(audio.toggleMute());
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (simState.screen === 'title' && bayScene) {
        e.preventDefault();
        handleStart();
      } else if (simState.screen === 'gameover') {
        e.preventDefault();
        handleRestart();
      }
    }
  });

  // Expose typed window.game handle for deterministic testing & inspection
  const handle: GameHandle = {
    state: {
      screen: simState.screen,
      score: simState.score,
      lives: 1,
      turn: simState.turn,
      fishStock: simState.fishStock,
      airQuality: simState.airQuality,
      treasury: simState.treasury,
      cumulativeProfit: simState.cumulativeProfit,
      outcome: simState.outcome,
      player: { x: 0, y: 0 },
    },
    sim(seconds: number) {
      if (!bayScene) return;
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        bayScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('BayScene');
    },
    resume() {
      game.scene.resume('BayScene');
    },
    startGame: handleStart,
    endTurn: handleEndTurn,
    setTax: handleSetTax,
    setCap: handleSetCap,
    toggleCoop: handleToggleCoop,
    buyEcoNet: handleBuyEcoNet,
    buyScrubber: handleBuyScrubber,
    executeTrade: handleExecuteTrade,
    resolveBanquet: handleBanquetChoice,
    restartGame: handleRestart,
  };

  function syncWindowGameState(): void {
    recomputeWarnings(simState);
    handle.state.screen = simState.screen;
    handle.state.score = simState.score;
    handle.state.lives = simState.outcome === null || simState.outcome === 'victory' ? 1 : 0;
    handle.state.turn = simState.turn;
    handle.state.fishStock = simState.fishStock;
    handle.state.airQuality = simState.airQuality;
    handle.state.treasury = simState.treasury;
    handle.state.cumulativeProfit = simState.cumulativeProfit;
    handle.state.outcome = simState.outcome;
    handle.state.warnings = simState.warnings;
    handle.state.heatwaveTurnsLeft = simState.heatwaveTurnsLeft;
    handle.state.activeBanquet = simState.activeBanquet?.id ?? null;
    handle.state.tradesCount = simState.permitTrades.length;
  }

  window.game = handle;
}

void boot();

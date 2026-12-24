import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CivicAudio } from './engine/audio';
import { ArticleVSimulation } from './engine/simulation';
import { AtlasCanvas } from './ui/atlasCanvas';
import { HudController } from './ui/hud';
import { BlocTag } from './types';

interface SavedRecords {
  bestScore: number;
  ratificationsWon: number;
}

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts so Canvas text uses SpaceMono & Spectral cleanly
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Proceed even if font loading reports an error
  }

  const audio = new CivicAudio();
  void audio.init();

  const sim = new ArticleVSimulation();
  const canvasEl = document.getElementById('atlas-canvas') as HTMLCanvasElement;
  const atlas = new AtlasCanvas(canvasEl, sim);
  const hud = new HudController(sim, audio);

  let records = await loadState<SavedRecords>('article_v_records', {
    bestScore: 0,
    ratificationsWon: 0,
  });

  // Wire simulation events to audio & canvas juice
  sim.onEvent((ev) => {
    switch (ev.type) {
      case 'state-ratified':
        audio.play('flip', 0.96 + (sim.ratifiedCount % 8) * 0.03);
        if (ev.stateCode) atlas.spawnRatifyBurst(ev.stateCode);
        break;
      case 'congress-passed':
        audio.play('stamp');
        break;
      case 'lobby-spawned':
        audio.play('alert');
        break;
      case 'lobby-resolved':
        audio.play('chime', 1.15);
        break;
      case 'action-feedback':
        if (ev.stateCode && ev.message) {
          atlas.spawnStateToast(ev.stateCode, '+16 SUPPORT', '#6df0b8');
        }
        break;
      case 'victory':
        audio.play('victory');
        records = {
          bestScore: Math.max(records.bestScore, sim.score),
          ratificationsWon: records.ratificationsWon + 1,
        };
        void saveState('article_v_records', records);
        break;
      case 'archived':
        audio.play('archive');
        break;
    }
  });

  atlas.onSelectState = () => {
    audio.play('click');
    hud.sync();
  };

  hud.onStartGame = () => {
    sim.startGame();
    hud.sync();
  };

  // First-gesture audio unlock anywhere
  const unlockOnce = () => {
    audio.unlockAndStartBgm();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && sim.screen === 'playing') {
      e.preventDefault();
      sim.paused = !sim.paused;
      hud.sync();
    } else if (e.code === 'Enter' && sim.screen !== 'playing') {
      audio.unlockAndStartBgm();
      audio.play('stamp');
      sim.startGame();
      hud.sync();
    }
  });

  const onResize = () => atlas.resize();
  window.addEventListener('resize', onResize);

  // Expose deterministic window.game handle for playtesting & inspection
  const syncHandleState = () => ({
    screen: sim.screen,
    phase: sim.phase,
    score: sim.score,
    lives: Math.max(0, Math.ceil(sim.monthsRemaining)),
    houseVotes: sim.houseVotes,
    senateVotes: sim.senateVotes,
    ratifiedCount: sim.ratifiedCount,
    monthsRemaining: Number(sim.monthsRemaining.toFixed(2)),
    capital: Math.floor(sim.capital),
    outcome: sim.outcome,
    player: {
      selectedState: sim.selectedStateCode,
      activeLobby: sim.activeLobby?.id ?? null,
    },
  });

  window.game = {
    get state() {
      return syncHandleState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      atlas.render(0.016);
      hud.sync();
    },
    pause() {
      sim.paused = true;
      hud.sync();
    },
    resume() {
      sim.paused = false;
      hud.sync();
    },
    startGame() {
      sim.startGame();
      hud.sync();
    },
    selectClause(clauseId: string, optionIndex: 0 | 1) {
      sim.selectClause(clauseId, optionIndex);
      hud.sync();
    },
    lobbyBloc(bloc: BlocTag) {
      const ok = sim.lobbyBloc(bloc);
      hud.sync();
      return ok;
    },
    lobbyState(code: string) {
      const ok = sim.lobbyState(code);
      hud.sync();
      return ok;
    },
    counterCampaign() {
      const ok = sim.counterCampaign();
      hud.sync();
      return ok;
    },
    compromise() {
      const ok = sim.compromise();
      hud.sync();
      return ok;
    },
  };

  // Main animation loop
  let lastTime = performance.now();
  let hudAccum = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    sim.step(dt);
    atlas.render(dt);

    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      hud.sync();
    }

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void bootstrap();

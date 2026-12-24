import { loadState, saveState } from '@pillowfort/web-kit/platform';
import * as THREE from 'three';
import { LabAudio } from './core/audio';
import { DELIVERY_ROUTES, MATCH_MISSIONS, SAFARI_TARGETS } from './core/challenges';
import { Globe3DRenderer } from './core/globe3d';
import { type DraggableCountryState, Map2DRenderer } from './core/map2d';
import { getAreaDistortionAtLat, PROJECTION_META } from './core/projections';
import type { GameState, LabMode, ProjectionId } from './types';

interface SavedProgress {
  bestScore: number;
  completedStations: string[];
}

class ProjectionDistortionLab {
  private audio = new LabAudio();
  private globe: Globe3DRenderer;
  private map2d: Map2DRenderer;
  private timer = new THREE.Timer();
  private paused = false;

  private matchIdx = 0;
  private matchAnswered = false;
  private lastTickLat = 60;
  private lastUnwrapTick = 0;

  public state: GameState = {
    screen: 'title',
    mode: 'unwrap',
    projection: 'mercator',
    unwrap: 0,
    tissotVisible: true,
    scaleLat: 60,
    score: 0,
    bestScore: 0,
    lives: 3,
    completedStations: [],
    player: {
      selectedCountry: 'greenland',
      dragLat: 72,
      shipProgress: 0,
      challengeRound: 1,
    },
  };

  // DOM refs
  private globeCanvas = document.getElementById('globe-canvas') as HTMLCanvasElement;
  private mapCanvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  private titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private hud = document.getElementById('hud') as HTMLDivElement;
  private hudScore = document.getElementById('hud-score') as HTMLSpanElement;
  private tissotBtn = document.getElementById('tissot-btn') as HTMLButtonElement;
  private audioBtn = document.getElementById('audio-btn') as HTMLButtonElement;

  private unwrapWrap = document.getElementById('unwrap-slider-wrap') as HTMLDivElement;
  private unwrapSlider = document.getElementById('unwrap-slider') as HTMLInputElement;
  private unwrapVal = document.getElementById('unwrap-val') as HTMLSpanElement;
  private unwrapAnimBtn = document.getElementById('unwrap-anim-btn') as HTMLButtonElement;

  private scaleWrap = document.getElementById('scale-slider-wrap') as HTMLDivElement;
  private scaleSlider = document.getElementById('scale-slider') as HTMLInputElement;
  private scaleVal = document.getElementById('scale-val') as HTMLSpanElement;

  private cardKicker = document.getElementById('card-kicker') as HTMLDivElement;
  private cardTitle = document.getElementById('card-title') as HTMLHeadingElement;
  private cardBody = document.getElementById('card-body') as HTMLParagraphElement;
  private cardStats = document.getElementById('card-stats') as HTMLDivElement;
  private cardActions = document.getElementById('card-actions') as HTMLDivElement;
  private cardFeedback = document.getElementById('card-feedback') as HTMLDivElement;

  private noteBadges = document.getElementById('note-badges') as HTMLDivElement;
  private noteText = document.getElementById('note-text') as HTMLParagraphElement;

  constructor() {
    this.globe = new Globe3DRenderer(this.globeCanvas);
    this.map2d = new Map2DRenderer(this.mapCanvas, {
      onCountryChange: (entry) => this.updateCompareCard(entry),
      onPickup: () => this.audio.play('pickup'),
      onDrop: () => this.audio.play('drop'),
      onDeliveryComplete: (ok, msg, pts) => this.handleDeliveryComplete(ok, msg, pts),
      onSafariClick: (hit, msg, pts) => this.handleSafariResult(hit, msg, pts),
    });

    this.bindUI();
    this.hydrateSave();
    this.updateCartographerNote();
    this.refreshStationUI();
    this.registerWindowHandle();

    window.addEventListener('resize', () => {
      this.globe.resize();
      this.map2d.resize();
    });

    requestAnimationFrame((t) => this.loop(t));
  }

  private async hydrateSave(): Promise<void> {
    const saved = await loadState<SavedProgress>('progress', {
      bestScore: 0,
      completedStations: [],
    });
    this.state.bestScore = saved.bestScore || 0;
    this.state.completedStations = Array.isArray(saved.completedStations) ? saved.completedStations : [];
  }

  private persistSave(): void {
    if (this.state.score > this.state.bestScore) {
      this.state.bestScore = this.state.score;
    }
    void saveState<SavedProgress>('progress', {
      bestScore: this.state.bestScore,
      completedStations: this.state.completedStations,
    });
  }

  private bindUI(): void {
    // Title start button & click-anywhere fallback
    this.startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startGame();
    });
    this.titleOverlay.addEventListener('click', () => {
      this.startGame();
    });

    // Station tabs
    document.querySelectorAll<HTMLButtonElement>('.station-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as LabMode;
        if (mode) this.setMode(mode);
      });
    });

    // Projection buttons
    document.querySelectorAll<HTMLButtonElement>('.proj-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = btn.dataset.proj as ProjectionId;
        if (proj) this.setProjection(proj);
      });
    });

    // Tissot toggle
    this.tissotBtn.addEventListener('click', () => {
      this.toggleTissot();
    });

    // Audio mute toggle
    this.audioBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.audioBtn.textContent = muted ? '🔇' : '🔊';
    });

    // Unwrap slider
    this.unwrapSlider.addEventListener('input', () => {
      const val = Number(this.unwrapSlider.value) / 100;
      this.setUnwrap(val);
      const step = Math.round(val * 12);
      if (step !== this.lastUnwrapTick) {
        this.lastUnwrapTick = step;
        this.audio.play('tick', 0.9 + val * 0.35);
      }
    });

    this.unwrapAnimBtn.addEventListener('click', () => {
      const next = this.state.unwrap < 0.5 ? 1 : 0;
      this.audio.play('whoosh', next === 1 ? 1.0 : 0.85);
      this.setUnwrap(next);
    });

    // Global Scale slider
    this.scaleSlider.addEventListener('input', () => {
      const lat = Number(this.scaleSlider.value);
      this.state.scaleLat = lat;
      this.scaleVal.textContent = `${lat}°N`;
      this.map2d.setScaleLat(lat);
      if (Math.abs(lat - this.lastTickLat) >= 5) {
        this.lastTickLat = lat;
        this.audio.play('tick', 0.85 + (lat / 75) * 0.4);
      }
    });

    // Keyboard shortcuts (1-5 stations, M/R/G projections, T tissot, Space unwrap)
    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (e.key === '1') this.setMode('unwrap');
      else if (e.key === '2') this.setMode('compare');
      else if (e.key === '3') this.setMode('match');
      else if (e.key === '4') this.setMode('delivery');
      else if (e.key === '5') this.setMode('safari');
      else if (e.key.toLowerCase() === 't') this.toggleTissot();
      else if (e.key.toLowerCase() === 'm') this.setProjection('mercator');
      else if (e.key.toLowerCase() === 'r') this.setProjection('robinson');
      else if (e.key.toLowerCase() === 'g') this.setProjection('gall-peters');
      else if (e.code === 'Space' && this.state.mode === 'unwrap') {
        e.preventDefault();
        this.unwrapAnimBtn.click();
      }
    });
  }

  public startGame(): void {
    if (this.state.screen === 'playing') return;
    this.state.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hud.classList.remove('hidden');
    void this.audio.initAndUnlock();
    this.audio.play('whoosh', 1.05);
    this.globe.resize();
    this.map2d.resize();
    this.refreshStationUI();
  }

  public setMode(mode: LabMode): void {
    if (this.state.mode === mode && this.state.screen === 'playing') return;
    this.state.mode = mode;
    this.audio.play('click');

    document.querySelectorAll<HTMLButtonElement>('.station-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    const is3D = mode === 'unwrap';
    this.mapCanvas.classList.toggle('hidden-layer', is3D);
    this.globeCanvas.classList.toggle('dimmed-layer', !is3D);

    this.unwrapWrap.classList.toggle('hidden', !is3D);
    this.scaleWrap.classList.toggle('hidden', mode !== 'compare');

    this.map2d.setMode(mode);
    if (mode === 'safari') {
      const target = SAFARI_TARGETS[this.map2d.getSafariIndex()];
      this.setProjection(target.projection, true);
    }

    this.cardActions.dataset.owner = '';
    this.hideFeedback();
    this.refreshStationUI();
  }

  public setProjection(proj: ProjectionId, silent = false): void {
    this.state.projection = proj;
    if (!silent) this.audio.play('click', 1.08);

    document.querySelectorAll<HTMLButtonElement>('.proj-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.proj === proj);
    });

    this.globe.setProjection(proj);
    this.map2d.setProjection(proj);
    this.updateCartographerNote();

    if (this.state.mode === 'unwrap') {
      this.refreshUnwrapCard();
    } else if (this.state.mode === 'delivery') {
      this.refreshDeliveryCard();
    }
  }

  public setUnwrap(val: number): void {
    const clamped = Math.max(0, Math.min(1, val));
    this.state.unwrap = clamped;
    this.globe.setTargetUnwrap(clamped);
    this.unwrapSlider.value = String(Math.round(clamped * 100));
    this.unwrapVal.textContent = `${Math.round(clamped * 100)}%`;
    this.unwrapAnimBtn.textContent = clamped < 0.5 ? 'Peel Flat' : 'Fold Globe';
    if (this.state.mode === 'unwrap') {
      this.refreshUnwrapCard();
    }
  }

  public toggleTissot(force?: boolean): void {
    this.state.tissotVisible = force !== undefined ? force : !this.state.tissotVisible;
    this.globe.setTissotVisible(this.state.tissotVisible);
    this.map2d.setTissotVisible(this.state.tissotVisible);
    this.tissotBtn.textContent = this.state.tissotVisible ? '◎ Tissot: ON' : '◎ Tissot: OFF';
    this.tissotBtn.classList.toggle('active-toggle', this.state.tissotVisible);
    this.audio.play('click', this.state.tissotVisible ? 1.15 : 0.9);
  }

  private addScore(points: number, stationTag?: string): void {
    if (points <= 0) return;
    this.state.score += points;
    this.hudScore.textContent = String(this.state.score);
    if (stationTag && !this.state.completedStations.includes(stationTag)) {
      this.state.completedStations.push(stationTag);
    }
    this.persistSave();
  }

  private showFeedback(ok: boolean, message: string): void {
    this.cardFeedback.textContent = message;
    this.cardFeedback.className = `feedback-banner show ${ok ? 'ok' : 'bad'}`;
  }

  private hideFeedback(): void {
    this.cardFeedback.className = 'feedback-banner';
    this.cardFeedback.textContent = '';
  }

  private updateCartographerNote(): void {
    const meta = PROJECTION_META[this.state.projection];
    this.noteBadges.innerHTML = meta.badges
      .map((b) => `<span class="badge ${b.kind}">${b.label}</span>`)
      .join('');
    this.noteText.textContent = meta.note;
  }

  private refreshStationUI(): void {
    if (this.state.mode === 'unwrap') {
      this.refreshUnwrapCard();
    } else if (this.state.mode === 'compare') {
      this.updateCompareCard(this.map2d.getSelectedCountry());
    } else if (this.state.mode === 'match') {
      this.refreshMatchCard();
    } else if (this.state.mode === 'delivery') {
      this.refreshDeliveryCard();
    } else if (this.state.mode === 'safari') {
      this.refreshSafariCard();
    }
  }

  private refreshUnwrapCard(): void {
    const meta = PROJECTION_META[this.state.projection];
    const polarDist = getAreaDistortionAtLat(72, this.state.projection);
    this.cardKicker.textContent = 'STATION 1 • 3D GLOBE UNWRAP';
    this.cardTitle.textContent = `${meta.name} (${meta.year})`;
    this.cardBody.textContent =
      this.state.unwrap < 0.3
        ? 'Drag the 3D Earth to inspect the true sphere. Pull UNWRAP or click Peel Flat to flatten it onto the table.'
        : 'Watch Tissot’s circles morph! Switch projections below to compare how each flat map trades area vs. shape.';

    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Unwrap State</span><span class="v cyan">${Math.round(this.state.unwrap * 100)}%</span></div>
      <div class="stat-box"><span class="k">72°N Area Scale</span><span class="v ${polarDist > 2 ? 'coral' : 'mint'}">${polarDist.toFixed(1)}×</span></div>
    `;
    this.cardActions.innerHTML = '';
    const peelBtn = document.createElement('button');
    peelBtn.className = 'mini-btn gold';
    peelBtn.textContent = this.state.unwrap < 0.5 ? 'Peel Globe Flat' : 'Fold Back to 3D';
    peelBtn.onclick = () => this.unwrapAnimBtn.click();
    this.cardActions.appendChild(peelBtn);

    const nextBtn = document.createElement('button');
    nextBtn.className = 'mini-btn';
    nextBtn.textContent = 'Try Drag Lab →';
    nextBtn.onclick = () => this.setMode('compare');
    this.cardActions.appendChild(nextBtn);
  }

  private updateCompareCard(entry: DraggableCountryState): void {
    this.state.player.selectedCountry = entry.spec.id;
    this.state.player.dragLat = Math.round(entry.currentLat);

    if (this.state.mode !== 'compare') return;
    this.cardKicker.textContent = 'STATION 2 • TRUE-SIZE DRAG LAB';
    this.cardTitle.textContent = entry.spec.name;
    this.cardBody.textContent = entry.spec.fact;

    const trueM = (entry.spec.trueAreaKm2 / 1_000_000).toFixed(2);
    const appM = (entry.apparentAreaKm2 / 1_000_000).toFixed(2);
    const latStr = `${Math.round(Math.abs(entry.currentLat))}°${entry.currentLat >= 0 ? 'N' : 'S'}`;

    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">True Area</span><span class="v mint">${trueM}M km²</span></div>
      <div class="stat-box"><span class="k">Apparent Area</span><span class="v ${entry.inflationFactor > 2 ? 'coral' : 'gold'}">${appM}M km²</span></div>
      <div class="stat-box"><span class="k">Latitude</span><span class="v cyan">${latStr}</span></div>
      <div class="stat-box"><span class="k">Inflation</span><span class="v ${entry.inflationFactor > 2 ? 'coral' : 'mint'}">${entry.inflationFactor.toFixed(2)}×</span></div>
    `;

    if (this.cardActions.dataset.owner !== 'compare') {
      this.cardActions.innerHTML = '';
      this.cardActions.dataset.owner = 'compare';

      const b1 = document.createElement('button');
      b1.className = 'mini-btn gold';
      b1.textContent = 'Greenland → Africa';
      b1.onclick = () => {
        this.audio.play('whoosh', 1.15);
        this.map2d.applyComparePreset('greenland-africa');
      };

      const b2 = document.createElement('button');
      b2.className = 'mini-btn gold';
      b2.textContent = 'Alaska → Mexico';
      b2.onclick = () => {
        this.audio.play('whoosh', 1.15);
        this.map2d.applyComparePreset('alaska-mexico');
      };

      const b3 = document.createElement('button');
      b3.className = 'mini-btn';
      b3.textContent = 'Reset Map';
      b3.onclick = () => {
        this.audio.play('click');
        this.map2d.resetCountries();
      };

      this.cardActions.append(b1, b2, b3);
    }
  }

  private refreshMatchCard(): void {
    const mission = MATCH_MISSIONS[this.matchIdx];
    this.state.player.challengeRound = this.matchIdx + 1;
    this.cardKicker.textContent = `STATION 3 • PROJECTION MATCH (${this.matchIdx + 1}/${MATCH_MISSIONS.length})`;
    this.cardTitle.textContent = mission.title;
    this.cardBody.textContent = mission.brief;
    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Previewing</span><span class="v cyan">${PROJECTION_META[this.state.projection].name}</span></div>
      <div class="stat-box"><span class="k">Reward</span><span class="v">+${mission.points} pts</span></div>
    `;

    this.cardActions.innerHTML = '';
    if (!this.matchAnswered) {
      const lockBtn = document.createElement('button');
      lockBtn.className = 'mini-btn gold';
      lockBtn.textContent = `Lock In ${PROJECTION_META[this.state.projection].name}`;
      lockBtn.onclick = () => this.submitMatchAnswer();
      this.cardActions.appendChild(lockBtn);
    } else {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'mini-btn gold';
      nextBtn.textContent = this.matchIdx + 1 < MATCH_MISSIONS.length ? 'Next Mission →' : 'Replay Match';
      nextBtn.onclick = () => {
        this.matchIdx = (this.matchIdx + 1) % MATCH_MISSIONS.length;
        this.matchAnswered = false;
        this.hideFeedback();
        this.audio.play('click');
        this.refreshMatchCard();
      };
      this.cardActions.appendChild(nextBtn);
    }
  }

  private submitMatchAnswer(): void {
    const mission = MATCH_MISSIONS[this.matchIdx];
    if (this.state.projection === mission.answer) {
      this.matchAnswered = true;
      this.audio.play('success');
      this.addScore(mission.points, `match-${mission.id}`);
      this.showFeedback(true, `Correct! ${mission.explanation}`);
      this.refreshMatchCard();
    } else {
      this.audio.play('error');
      this.showFeedback(
        false,
        `Not ${PROJECTION_META[this.state.projection].name}. Check the Tissot circles & Cartographer's Note, then switch projections below!`
      );
    }
  }

  private refreshDeliveryCard(): void {
    const idx = this.map2d.getDeliveryIndex();
    const route = DELIVERY_ROUTES[idx];
    this.state.player.challengeRound = idx + 1;
    this.cardKicker.textContent = `STATION 4 • PRECISION DELIVERY (${idx + 1}/${DELIVERY_ROUTES.length})`;
    this.cardTitle.textContent = `${route.fromName} → ${route.toName}`;
    this.cardBody.textContent = route.hint;

    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Active Chart</span><span class="v ${this.state.projection === 'mercator' ? 'mint' : 'coral'}">${PROJECTION_META[this.state.projection].name}</span></div>
      <div class="stat-box"><span class="k">Course Type</span><span class="v cyan">${this.state.projection === 'mercator' ? 'True Rhumb' : 'Curved Drift'}</span></div>
    `;

    this.cardActions.innerHTML = '';
    const sailBtn = document.createElement('button');
    sailBtn.className = 'mini-btn gold';
    sailBtn.textContent = 'Set Sail!';
    sailBtn.onclick = () => {
      this.hideFeedback();
      this.audio.play('whoosh', 1.1);
      this.map2d.launchShip();
    };
    this.cardActions.appendChild(sailBtn);

    const nextBtn = document.createElement('button');
    nextBtn.className = 'mini-btn';
    nextBtn.textContent = 'Next Route';
    nextBtn.onclick = () => {
      this.hideFeedback();
      this.audio.play('click');
      this.map2d.setupDeliveryRoute(idx + 1);
      this.refreshDeliveryCard();
    };
    this.cardActions.appendChild(nextBtn);
  }

  private handleDeliveryComplete(ok: boolean, message: string, points: number): void {
    if (ok) {
      this.audio.play('success');
      this.addScore(points, `delivery-${this.map2d.getDeliveryIndex()}`);
      this.showFeedback(true, message);
    } else {
      this.audio.play('error');
      this.showFeedback(false, message);
    }
  }

  private refreshSafariCard(): void {
    const idx = this.map2d.getSafariIndex();
    const target = SAFARI_TARGETS[idx];
    this.state.player.challengeRound = idx + 1;
    this.cardKicker.textContent = `STATION 5 • DISTORTION SAFARI (${idx + 1}/${SAFARI_TARGETS.length})`;
    this.cardTitle.textContent = 'Spot the Stretch Trap';
    this.cardBody.textContent = target.prompt;

    this.cardStats.innerHTML = `
      <div class="stat-box"><span class="k">Map Mode</span><span class="v cyan">${PROJECTION_META[target.projection].name}</span></div>
      <div class="stat-box"><span class="k">Reward</span><span class="v">+${target.points} pts</span></div>
    `;

    this.cardActions.innerHTML = '';
    const nextBtn = document.createElement('button');
    nextBtn.className = 'mini-btn gold';
    nextBtn.textContent = 'Next Trap →';
    nextBtn.onclick = () => {
      const nextIdx = (idx + 1) % SAFARI_TARGETS.length;
      this.map2d.setSafariIndex(nextIdx);
      this.setProjection(SAFARI_TARGETS[nextIdx].projection, true);
      this.hideFeedback();
      this.audio.play('click');
      this.refreshSafariCard();
    };
    this.cardActions.appendChild(nextBtn);
  }

  private handleSafariResult(hit: boolean, message: string, points: number): void {
    if (hit) {
      this.audio.play('success');
      this.addScore(points, `safari-${this.map2d.getSafariIndex()}`);
      this.showFeedback(true, message);
    } else {
      this.audio.play('error');
      this.showFeedback(false, message);
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(0.05, Math.max(0, dt));
    const autoSpin = this.state.screen === 'title' || (this.state.mode === 'unwrap' && this.state.unwrap < 0.15);
    this.globe.update(clamped, autoSpin);
    if (this.state.mode !== 'unwrap') {
      this.map2d.update(clamped);
      this.state.player.shipProgress = Number(this.map2d.getShipProgress().toFixed(2));
    }
  }

  private loop(time: number): void {
    this.timer.update(time);
    const dt = this.timer.getDelta();

    if (!this.paused) {
      this.step(dt);
    }

    this.globe.render();
    if (this.state.mode !== 'unwrap') {
      this.map2d.render();
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.step(1 / 60);
        }
        this.globe.render();
        if (this.state.mode !== 'unwrap') {
          this.map2d.render();
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      setMode: (mode: LabMode) => this.setMode(mode),
      setProjection: (proj: ProjectionId) => this.setProjection(proj),
      setUnwrap: (val: number) => this.setUnwrap(val),
      toggleTissot: (on?: boolean) => this.toggleTissot(on),
      startGame: () => this.startGame(),
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }
  new ProjectionDistortionLab();
}

void boot();

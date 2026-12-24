import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { LevelConfig, SaveData, ViewMode, WeatherMode } from './types';
import { LEVELS, HALF_MAP, getLevelById } from './levels';
import { loadAllModels, TerrainManager, type LoadedModels } from './terrain';
import { TrailManager } from './trail';
import { HikerSimulation } from './simulation';
import { TrailAudio } from './audio';
import { TrailUI } from './ui';
import { warmupShaders } from './shaderWarmup';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  starsByLevel: {},
  bestScoreByLevel: {},
  highScore: 0,
  unlockedLevel: 1,
};

async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>('contour_trailblazer_save', DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  return {
    schemaVersion: 1,
    starsByLevel:
      raw.starsByLevel && typeof raw.starsByLevel === 'object' ? { ...raw.starsByLevel } : {},
    bestScoreByLevel:
      raw.bestScoreByLevel && typeof raw.bestScoreByLevel === 'object'
        ? { ...raw.bestScoreByLevel }
        : {},
    highScore: Number.isFinite(raw.highScore) ? (raw.highScore as number) : 0,
    unlockedLevel: Number.isFinite(raw.unlockedLevel) ? (raw.unlockedLevel as number) : 1,
  };
}

class ContourTrailblazerApp {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private models!: LoadedModels;
  private terrain!: TerrainManager;
  private trail!: TrailManager;
  private sim!: HikerSimulation;
  private audio = new TrailAudio();
  private ui!: TrailUI;

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private level: LevelConfig = LEVELS[0];
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private viewMode: ViewMode = '3d'; // Title showcases lush 3D diorama; gameplay starts in 2D!
  private weather: WeatherMode = 'clear';
  private paused = false;

  // Smooth camera + 2D-to-3D extrusion morph state
  private extrusionT = 1.0;
  private targetExtrusionT = 1.0;
  private camLerpActive = false;
  private camTargetPos = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();
  private titleOrbitAngle = 0.55;

  // Pointer & raycasting for 2D waypoint plotting
  private raycaster = new THREE.Raycaster();
  private mapPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pointerDownPos = { x: 0, y: 0 };
  private isDraggingTrail = false;
  private lastDragPt: { x: number; z: number } | null = null;
  private currentHoverElev = 100;

  private timer = new THREE.Timer();
  private rafId = 0;
  private totalScore = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd6e8f8);
    this.fog = new THREE.FogExp2(0xd6e8f8, 0.004);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 220);
    this.camera.position.set(28, 25, 32);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 78;
    this.controls.target.set(0, 2.5, 0);

    // Physical lighting rig (kept constant count for zero shader recompile)
    this.hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x6b5a42, 1.55);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff5e0, 2.65);
    this.dirLight.position.set(24, 38, 18);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 6;
    this.dirLight.shadow.camera.far = 96;
    const d = 26;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.ui = new TrailUI({
      onStart: () => this.startGame(),
      onSelectLevel: (id) => this.loadLevel(id),
      onUndo: () => this.handleUndo(),
      onClear: () => this.handleClear(),
      onToggleView: () => this.toggleViewMode(),
      onTestRoute: () => this.handleTestButton(),
      onCycleWeather: () => this.cycleWeather(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
      },
      onEditAfterResult: () => {
        this.ui.hideResult();
        this.sim.stop();
        this.setViewMode('2d');
        this.screen = 'playing';
      },
      onNextLevel: () => {
        this.ui.hideResult();
        const nextId = this.level.id < LEVELS.length ? this.level.id + 1 : 1;
        this.loadLevel(nextId);
      },
    });

    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    this.bindInput();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    await document.fonts.ready;
    const [save, models] = await Promise.all([hydrateSave(), loadAllModels()]);
    this.save = save;
    this.models = models;
    this.totalScore = save.highScore;

    this.terrain = new TerrainManager(this.models);
    this.scene.add(this.terrain.group);

    this.trail = new TrailManager(this.level, this.models);
    this.scene.add(this.trail.group);

    this.sim = new HikerSimulation(this.level, this.trail, this.models, {
      onStatusText: (text, tone) => this.ui.showStatus(text, tone),
      onStormTriggered: () => {
        this.setWeather('rain');
      },
      onFootstep: () => this.audio.play('footstep', { volume: 0.35, jitter: 0.14 }),
      onStumble: () => this.audio.play('stumble', { volume: 0.8 }),
      onBoulder: () => this.audio.play('boulder', { volume: 0.65 }),
      onComplete: (result) => {
        this.ui.setViewMode(this.viewMode, false);
        if (result.success) {
          this.audio.play('celebrate', { volume: 0.85 });
          const prevStars = this.save.starsByLevel[this.level.id] ?? 0;
          if (result.stars > prevStars) this.save.starsByLevel[this.level.id] = result.stars;
          const prevBest = this.save.bestScoreByLevel[this.level.id] ?? 0;
          if (result.score > prevBest) this.save.bestScoreByLevel[this.level.id] = result.score;
          this.totalScore = Object.values(this.save.bestScoreByLevel).reduce((a, b) => a + b, 0);
          this.save.highScore = Math.max(this.save.highScore, this.totalScore);
          this.save.unlockedLevel = Math.max(
            this.save.unlockedLevel,
            Math.min(LEVELS.length, this.level.id + 1),
          );
          void saveState('contour_trailblazer_save', this.save);
          this.ui.setLevel(this.level, this.save);
        } else {
          this.audio.play('warn', { volume: 0.8 });
        }
        this.ui.showResult(result);
      },
    });
    this.scene.add(this.sim.group);

    // Build Level 1 and showcase in 3D for the live Title screen
    this.terrain.buildLevel(this.level);
    this.terrain.setExtrusion(1.0);
    this.trail.setExtrusion(1.0);
    this.ui.setLevel(this.level, this.save);

    registerAutoSave(() => ({ contour_trailblazer_save: this.save }), { intervalMs: 12000 });

    await warmupShaders(this.renderer, this.scene, this.camera);
    this.ui.setReady();
    this.startLoop();
  }

  private startGame(): void {
    if (this.screen !== 'title') return;
    this.screen = 'playing';
    void this.audio.initAndUnlock();
    this.audio.play('morph2d', { volume: 0.7 });
    this.ui.showGameplay();
    this.setViewMode('2d');
    this.ui.showStatus(this.level.brief, 'info', 6000);
    this.refreshTelemetry();
  }

  private loadLevel(id: number): void {
    this.level = getLevelById(id);
    this.sim.stop();
    this.sim.setLevel(this.level);
    this.terrain.buildLevel(this.level);
    this.trail.resetForLevel(this.level);
    this.setWeather('clear');
    this.ui.setLevel(this.level, this.save);
    this.setViewMode('2d');
    this.terrain.setExtrusion(this.extrusionT);
    this.trail.setExtrusion(this.extrusionT);
    this.currentHoverElev = this.level.getElevation(this.level.trailhead.x, this.level.trailhead.z);
    this.refreshTelemetry();
    if (this.screen === 'playing') {
      this.ui.showStatus(this.level.brief, 'info', 5500);
    }
  }

  private setViewMode(mode: ViewMode): void {
    const prev = this.viewMode;
    this.viewMode = mode;
    this.targetExtrusionT = mode === '3d' ? 1.0 : 0.0;
    this.canvas.classList.toggle('mode-3d', mode === '3d');
    this.ui.setViewMode(mode, this.sim.active);

    if (mode === '2d') {
      this.sim.stop();
      this.controls.enableRotate = false;
      this.controls.enablePan = true;
      this.camTargetLook.set(0, 0, 0);
      // Fit full 40x40 quad sheet squarely with North straight up
      const aspect = Math.max(0.6, window.innerWidth / Math.max(1, window.innerHeight));
      const dist = aspect < 1.15 ? 58 / aspect : 55;
      this.camTargetPos.set(0, dist, 0.15);
      this.camera.position.set(0, dist, 0.15);
      this.controls.target.set(0, 0, 0);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
      this.camLerpActive = false;
      if (prev === '3d' && this.screen === 'playing') {
        this.audio.play('morph2d', { volume: 0.7 });
      }
    } else {
      this.trail.hidePreview();
      this.ui.updateCursorTooltip(null, 0, 0);
      this.controls.enableRotate = true;
      this.controls.enablePan = true;
      this.camTargetLook.set(0, 3.0, 0);
      this.camTargetPos.set(-22, 24, 30);
      this.camLerpActive = true;
      if (prev === '2d' && this.screen === 'playing') {
        this.audio.play('morph3d', { volume: 0.75 });
      }
    }
  }

  private toggleViewMode(): void {
    if (this.sim.active) {
      this.sim.stop();
      this.setViewMode('2d');
      return;
    }
    this.setViewMode(this.viewMode === '2d' ? '3d' : '2d');
  }

  private handleTestButton(): void {
    void this.audio.initAndUnlock();
    if (this.sim.active) {
      this.sim.stop();
      this.ui.setViewMode(this.viewMode, false);
      this.ui.showStatus('Simulation stopped — return to 2D Map to edit waypoints.', 'info');
      return;
    }

    if (this.trail.segments.length === 0) {
      this.audio.play('warn', { volume: 0.75 });
      this.ui.showStatus('Plot at least one trail segment from the Trailhead first!', 'warn');
      return;
    }

    this.ui.hideResult();
    if (this.viewMode !== '3d') {
      this.setViewMode('3d');
    }
    this.sim.start();
    this.ui.setViewMode('3d', true);
  }

  private handleUndo(): void {
    if (this.sim.active) return;
    if (this.trail.undo()) {
      this.audio.play('undo', { volume: 0.7 });
      this.refreshTelemetry();
    }
  }

  private handleClear(): void {
    if (this.sim.active) {
      this.sim.stop();
    }
    this.trail.clear();
    this.audio.play('undo', { volume: 0.8 });
    this.ui.setViewMode(this.viewMode, false);
    this.refreshTelemetry();
  }

  private cycleWeather(): void {
    const order: WeatherMode[] = ['clear', 'rain', 'fog'];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.setWeather(next);
  }

  private setWeather(weather: WeatherMode): void {
    this.weather = weather;
    this.ui.setWeather(weather);
    this.audio.setRainAmbience(weather === 'rain');

    if (weather === 'rain') {
      this.scene.background = new THREE.Color(0x6e8599);
      this.fog.color.setHex(0x6e8599);
      this.fog.density = 0.012;
      this.hemiLight.intensity = 1.25;
      this.dirLight.intensity = 1.55;
      if (this.screen === 'playing') {
        this.ui.showStatus(
          `Heavy Rain active — paths below ${this.level.floodElevation}m risk valley washout!`,
          'warn',
        );
      }
    } else if (weather === 'fog') {
      this.scene.background = new THREE.Color(0xd5dee0);
      this.fog.color.setHex(0xd5dee0);
      this.fog.density = 0.024;
      this.hemiLight.intensity = 1.65;
      this.dirLight.intensity = 1.35;
      if (this.screen === 'playing') {
        this.ui.showStatus('Dense Mountain Fog — visibility reduced across high ridges!', 'info');
      }
    } else {
      this.scene.background = new THREE.Color(0xc8dcf0);
      this.fog.color.setHex(0xc8dcf0);
      this.fog.density = 0.0045;
      this.hemiLight.intensity = 1.55;
      this.dirLight.intensity = 2.65;
    }
  }

  private refreshTelemetry(): void {
    const summary = this.trail.getSummary();
    this.ui.updateTelemetry(this.level, summary, this.currentHoverElev);
  }

  private screenToMapXZ(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.mapPlane, hit)) return null;
    if (Math.abs(hit.x) > HALF_MAP - 0.5 || Math.abs(hit.z) > HALF_MAP - 0.5) return null;
    return { x: hit.x, z: hit.z };
  }

  private bindInput(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.viewMode !== '2d' || this.sim.active) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      void this.audio.initAndUnlock();
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      const pt = this.screenToMapXZ(e.clientX, e.clientY);
      if (pt) {
        this.isDraggingTrail = true;
        this.lastDragPt = pt;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing' || this.viewMode !== '2d' || this.sim.active) {
        this.ui.updateCursorTooltip(null, 0, 0);
        return;
      }
      const pt = this.screenToMapXZ(e.clientX, e.clientY);
      if (!pt) {
        this.trail.hidePreview();
        this.ui.updateCursorTooltip(null, 0, 0);
        return;
      }
      this.currentHoverElev = this.level.getElevation(pt.x, pt.z);
      const preview = this.trail.updatePreview(pt.x, pt.z);
      this.ui.updateCursorTooltip(preview, e.clientX, e.clientY);
      this.refreshTelemetry();

      // Drag-to-plot waypoints smoothly every ~3.4 world units
      if (this.isDraggingTrail && this.lastDragPt) {
        const dist = Math.hypot(pt.x - this.lastDragPt.x, pt.z - this.lastDragPt.z);
        if (dist > 3.6) {
          this.placeWaypointAt(pt.x, pt.z);
          this.lastDragPt = pt;
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDraggingTrail) return;
      this.isDraggingTrail = false;
      this.lastDragPt = null;
      if (this.screen !== 'playing' || this.viewMode !== '2d' || this.sim.active) return;
      const moveDist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y,
      );
      if (moveDist < 12) {
        const pt = this.screenToMapXZ(e.clientX, e.clientY);
        if (pt) this.placeWaypointAt(pt.x, pt.z);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (e.code === 'KeyZ' || e.code === 'Backspace') {
        this.handleUndo();
      } else if (e.code === 'KeyR') {
        this.handleClear();
      } else if (e.code === 'Space' || e.code === 'Digit3') {
        e.preventDefault();
        this.toggleViewMode();
      } else if (e.code === 'KeyT') {
        this.handleTestButton();
      } else if (e.code === 'KeyW') {
        this.cycleWeather();
      } else if (e.code === 'KeyL') {
        this.ui.toggleLegend();
      }
    });
  }

  private placeWaypointAt(wx: number, wz: number): void {
    const seg = this.trail.addWaypoint(wx, wz);
    if (!seg) return;
    if (seg.status === 'cliff') {
      this.audio.play('warn', { volume: 0.75 });
      this.ui.showStatus(
        `Cliff-Grade Failure! ${seg.maxGrade.toFixed(0)}% exceeds ${this.level.maxGrade}% max — click Undo and switchback!`,
        'warn',
      );
    } else if (seg.status === 'hazard') {
      this.audio.play('warn', { volume: 0.75 });
      this.ui.showStatus(
        'Deep Stream Crossing! Undo and cross inside a dashed Ford / Bridge zone.',
        'warn',
      );
    } else if (seg.to.isHelipad) {
      this.audio.play('click', { volume: 0.85, rate: 1.25 });
      this.ui.showStatus(
        'Helipad connected! Click "Test Route (3D)" to extrude terrain and launch hikers!',
        'good',
      );
    } else {
      this.audio.play('click', { volume: 0.7, jitter: 0.08 });
      if (seg.hasBridge) {
        this.ui.showStatus('Timber footbridge sited across the Ford Zone!', 'good', 2600);
      }
    }
    this.refreshTelemetry();
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    if (this.viewMode === '3d') {
      const rx = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
      const ry = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
      if (rx !== 0 || ry !== 0) {
        this.camLerpActive = false;
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -rx * dt * 1.4);
        offset.y = Math.max(8, Math.min(48, offset.y + ry * dt * 14));
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }
  }

  private stepSimulation(dt: number): void {
    // Smooth 2D <-> 3D morph interpolation
    const diff = this.targetExtrusionT - this.extrusionT;
    if (Math.abs(diff) > 0.001) {
      this.extrusionT += diff * Math.min(1, dt * 4.8);
      if (Math.abs(this.targetExtrusionT - this.extrusionT) < 0.002) {
        this.extrusionT = this.targetExtrusionT;
      }
      this.terrain.setExtrusion(this.extrusionT);
      this.trail.setExtrusion(this.extrusionT);
    }

    // Gentle diorama orbit on Title screen
    if (this.screen === 'title') {
      this.titleOrbitAngle += dt * 0.16;
      this.camera.position.set(
        Math.cos(this.titleOrbitAngle) * 38,
        24,
        Math.sin(this.titleOrbitAngle) * 38,
      );
      this.camera.lookAt(0, 3.5, 0);
    } else if (this.camLerpActive) {
      const alpha = Math.min(1, dt * 5.2);
      this.camera.position.lerp(this.camTargetPos, alpha);
      this.controls.target.lerp(this.camTargetLook, alpha);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.25 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.25
      ) {
        this.camLerpActive = false;
      }
    }

    if (this.screen !== 'title') {
      this.pollGamepad(dt);
      this.controls.update();
    }

    this.terrain.updateWater(dt, this.weather);
    this.sim.update(dt, this.weather, this.extrusionT);
    this.syncWindowState();
  }

  private startLoop(): void {
    const tick = (time: number) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.paused) return;
      this.timer.update(time);
      const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.screen === 'playing' && this.viewMode === '2d') {
      const aspect = Math.max(0.6, w / h);
      const dist = aspect < 1.15 ? 58 / aspect : 56;
      this.camTargetPos.set(0, dist, 0.01);
      this.camLerpActive = true;
    }
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const summary = this.trail.getSummary();
    window.game.state = {
      screen: this.screen,
      mode: this.viewMode,
      weather: this.weather,
      levelId: this.level.id,
      score: this.totalScore,
      lives: 3,
      waypoints: this.trail.waypoints.length,
      reachesHelipad: summary.reachesHelipad,
      maxGrade: Number(summary.maxGrade.toFixed(1)),
      totalLength: Math.round(summary.totalLengthMeters),
      testing: this.sim.active,
      hikerProgress: Number(this.sim.progress.toFixed(2)),
      player: this.sim.getLeadPosition(),
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        mode: '3d',
        weather: 'clear',
        levelId: 1,
        score: 0,
        lives: 3,
        waypoints: 1,
        reachesHelipad: false,
        maxGrade: 0,
        totalLength: 0,
        testing: false,
        hikerProgress: 0,
        player: { x: 0, y: 0, z: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      loadLevel: (id: number) => this.loadLevel(id),
      setViewMode: (mode: ViewMode) => this.setViewMode(mode),
      setWeather: (w: WeatherMode) => this.setWeather(w),
      plotSampleRoute: () => {
        this.trail.plotSampleRoute();
        this.refreshTelemetry();
      },
      startTest: () => this.handleTestButton(),
    };
  }
}

const app = new ContourTrailblazerApp();
void app.init();

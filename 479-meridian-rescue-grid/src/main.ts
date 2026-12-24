import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  createMission,
  evaluateDispatch,
  findNearestHub,
  GLOBE_RADIUS,
  latLonToVec3,
  vec3ToLatLon,
} from './geo.js';
import { GlobeWorld } from './globe.js';
import { HudController } from './hud.js';
import { warmupShaders } from './shaderWarmup.js';
import type { GameStateSnapshot, LatLon, Mission, ScreenState } from './types.js';

// Enable BVH-accelerated raycasting for snappy globe picking
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const HIGH_SCORE_KEY = 'meridian_rescue_high_score';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

  // 1. Renderer setup
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040b16);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  // Start facing the Prime Meridian & Equator with full globe comfortably framed
  camera.position.set(14.8, 4.1, 2.2);

  // 3. Balanced Aviation-Atlas Lighting
  const hemiLight = new THREE.HemisphereLight(0xbbe8ff, 0x183854, 1.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.1);
  keyLight.position.set(14, 12, 10);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38d8f5, 0.95);
  rimLight.position.set(-14, -4, -12);
  scene.add(rimLight);

  // 4. OrbitControls (drag to spin globe, smooth damping, pinch/wheel zoom)
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.7;
  controls.minDistance = 8.4;
  controls.maxDistance = 19.0;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI - 0.18;

  // 5. Audio Manager
  const audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: 'meridian_rescue_muted',
  });

  // 6. Globe World & HUD
  const globe = new GlobeWorld();
  scene.add(globe.root);

  let screen: ScreenState = 'title';
  let paused = false;
  let score = 0;
  let highScore = await loadState<number>(HIGH_SCORE_KEY, 0);
  if (!Number.isFinite(highScore)) highScore = 0;

  let fuel = 100;
  let callNumber = 1;
  let rescues = 0;
  let attempts = 0;
  let streak = 0;
  let bestStreak = 0;
  let mission: Mission | null = null;
  let missionElapsed = 0;
  let driftUpdateAccum = 0;
  let pinnedCoord: LatLon | null = null;
  let hoverCoord: LatLon | null = null;
  let dispatching = false;

  const hud = new HudController({
    onStart: () => {
      audio.unlock();
      audio.playSfx('click');
      audio.playBgm('bgm', { loop: true, fadeMs: 600 });
      startShift();
    },
    onRestart: () => {
      audio.unlock();
      audio.playSfx('click');
      startShift();
    },
    onDispatch: () => {
      audio.unlock();
      triggerDispatch();
    },
    onToggleMute: () => {
      audio.unlock();
      const muted = audio.toggleMute();
      hud.setMuted(muted);
      if (!muted) audio.playSfx('click');
    },
  });
  hud.setMuted(audio.isMuted());

  // 7. Resize Handler
  function handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    // Slightly widen FOV on narrow portrait viewports so the globe stays comfortably framed
    camera.fov = w < h ? 52 : 42;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  handleResize();
  window.addEventListener('resize', handleResize);

  // 8. Load Assets + Audio + Fonts + Warmup Shaders
  const audioLoadPromise = audio.load({
    bgm: 'assets/audio/bgm_radar.mp3',
    ping: 'assets/audio/sfx_ping.wav',
    click: 'assets/audio/sfx_click.wav',
    pin: 'assets/audio/sfx_pin.wav',
    dispatch: 'assets/audio/sfx_dispatch.wav',
    stamp: 'assets/audio/sfx_stamp.wav',
    alert: 'assets/audio/sfx_alert.wav',
    fog: 'assets/audio/sfx_fog.wav',
  });

  await Promise.all([
    globe.loadAssets(),
    audioLoadPromise,
    document.fonts?.ready ?? Promise.resolve(),
  ]);

  await warmupShaders({
    renderer,
    scene,
    camera,
    textures: globe.texturesToWarmup,
  });

  hud.markReady();

  // 9. Game Flow Functions
  function syncState(): void {
    const activeCoord = pinnedCoord ?? hoverCoord;
    if (window.game) {
      window.game.state = {
        screen,
        score,
        highScore,
        lives: Math.max(0, Math.round(fuel)),
        fuel: Math.max(0, Math.round(fuel)),
        callNumber,
        rescues,
        attempts,
        streak,
        bestStreak,
        dispatching,
        pinned: pinnedCoord ? { ...pinnedCoord } : null,
        target: mission ? { lat: mission.lat, lon: mission.lon } : null,
        player: {
          lat: activeCoord ? Math.round(activeCoord.lat) : 0,
          lon: activeCoord ? Math.round(activeCoord.lon) : 0,
          pinned: pinnedCoord !== null,
        },
      };
    }
  }

  function startShift(): void {
    screen = 'playing';
    score = 0;
    fuel = 100;
    callNumber = 1;
    rescues = 0;
    attempts = 0;
    streak = 0;
    bestStreak = 0;
    dispatching = false;
    pinnedCoord = null;
    hoverCoord = null;

    hud.setScreen('playing');
    hud.clearFeedback();
    hud.setStamped(false);
    globe.setPin(null);
    globe.setAimHighlight(null, false);
    globe.clearFlightArc();
    globe.flight = null;

    // Frame camera gently toward Prime Meridian / Equator for Call 1
    camera.position.set(12.2, 3.6, -2.4);
    controls.update();

    loadNextMission(1);
    syncState();
  }

  function loadNextMission(num: number): void {
    callNumber = num;
    mission = createMission(num);
    missionElapsed = 0;
    driftUpdateAccum = 0;
    pinnedCoord = null;
    dispatching = false;

    globe.setPin(null);
    globe.setAimHighlight(null, false);
    globe.setupEnvironmentForMission(mission);

    hud.setStamped(false);
    hud.updateMission(mission, false);
    hud.updateStats({ callNumber, rescues, score, streak, fuel });
    hud.updateReadout(null, false, false);
    audio.playSfx('ping', { volume: 0.45, rate: 1.05 });
    syncState();
  }

  function pinCoordinate(lat: number, lon: number): void {
    if (screen !== 'playing' || dispatching) return;
    pinnedCoord = {
      lat: THREE.MathUtils.clamp(lat, -85, 85),
      lon: THREE.MathUtils.clamp(lon, -180, 180),
    };
    globe.setPin(pinnedCoord);
    globe.setAimHighlight(pinnedCoord, true);
    hud.updateReadout(pinnedCoord, true, true);
    audio.playSfx('pin');
    syncState();
  }

  function triggerDispatch(): void {
    if (screen !== 'playing' || dispatching || !pinnedCoord || !mission) return;

    dispatching = true;
    attempts += 1;
    hud.updateReadout(pinnedCoord, true, false);
    audio.playSfx('dispatch');

    const outcome = evaluateDispatch(pinnedCoord, mission, streak);
    const hub = findNearestHub(pinnedCoord);

    globe.launchRescueFlight(
      hub,
      pinnedCoord,
      outcome.success,
      outcome.swappedNS,
      outcome.swappedEW,
      () => {
        // On Aircraft Arrival at Pinned Coordinate
        if (outcome.success) {
          rescues += 1;
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
          score += outcome.pointsAwarded;
          fuel = Math.min(100, fuel + outcome.fuelDelta);
          if (score > highScore) {
            highScore = score;
            void saveState(HIGH_SCORE_KEY, highScore);
          }
          hud.setStamped(true);
          hud.updateStats({ callNumber, rescues, score, streak, fuel });
          hud.showFeedback(outcome.message, 'success', 2.8);
          audio.playSfx('ping', { volume: 0.7 });
          audio.playSfx('stamp', { volume: 0.85 });
          navigator.vibrate?.(20);
        } else {
          streak = 0;
          fuel = Math.max(0, fuel + outcome.fuelDelta);
          hud.updateStats({ callNumber, rescues, score, streak, fuel });
          hud.showFeedback(outcome.message, 'error', 3.6);
          audio.playSfx('alert', { volume: 0.85 });
          navigator.vibrate?.([30, 40, 30]);
        }
        syncState();
      },
      () => {
        // On Flight Complete
        dispatching = false;
        if (fuel <= 0) {
          endShift();
        } else if (outcome.success) {
          loadNextMission(callNumber + 1);
        } else {
          // Let player re-pin the same distress call cleanly
          pinnedCoord = null;
          globe.setPin(null);
          hud.updateReadout(hoverCoord, false, false);
          syncState();
        }
      }
    );
    syncState();
  }

  function endShift(): void {
    screen = 'gameover';
    dispatching = false;
    globe.clearEnvironment();
    globe.clearFlightArc();
    if (score > highScore) {
      highScore = score;
      void saveState(HIGH_SCORE_KEY, highScore);
    }
    hud.showSummary({ rescues, attempts, score, highScore });
    hud.setScreen('gameover');
    syncState();
  }

  // 10. Pointer / Raycast Picking (Distinguish Drag from Tap/Click)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let pointerDownActive = false;

  function raycastGlobe(clientX: number, clientY: number): LatLon | null {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(globe.globeMesh, false);
    if (hits.length === 0) return null;
    return vec3ToLatLon(hits[0].point);
  }

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    pointerDownActive = true;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (screen !== 'playing' || dispatching) return;
    const hit = raycastGlobe(e.clientX, e.clientY);
    hoverCoord = hit;
    if (hit) {
      if (globe.scanFogAt(hit)) {
        audio.playSfx('fog', { volume: 0.4, minGapMs: 260 });
      }
      if (!pinnedCoord) {
        globe.setAimHighlight(hit, false);
        hud.updateReadout(hit, false, false);
      }
    } else if (!pinnedCoord) {
      globe.setAimHighlight(null, false);
      hud.updateReadout(null, false, false);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerDownActive) return;
    pointerDownActive = false;
    if (screen !== 'playing' || dispatching) return;

    const dx = e.clientX - pointerDownX;
    const dy = e.clientY - pointerDownY;
    // Only treat as a pin tap/click if pointer barely moved (< 9px)
    if (dx * dx + dy * dy <= 81) {
      const hit = raycastGlobe(e.clientX, e.clientY);
      if (hit) {
        globe.scanFogAt(hit);
        pinCoordinate(hit.lat, hit.lon);
      }
    }
  });

  // 11. Keyboard & Hardware Gamepad Support
  const keysHeld = new Set<string>();
  window.addEventListener('keydown', (e) => {
    keysHeld.add(e.code);
    if (screen === 'playing' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      if (pinnedCoord && !dispatching) {
        audio.unlock();
        triggerDispatch();
      }
    } else if (screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      const btn = document.getElementById('btn-start') as HTMLButtonElement;
      if (!btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.code);
  });

  function applyOrbitInput(dt: number): void {
    if (screen !== 'playing') return;
    let rotYaw = 0;
    let rotPitch = 0;
    if (keysHeld.has('ArrowLeft') || keysHeld.has('KeyA')) rotYaw -= 1;
    if (keysHeld.has('ArrowRight') || keysHeld.has('KeyD')) rotYaw += 1;
    if (keysHeld.has('ArrowUp') || keysHeld.has('KeyW')) rotPitch -= 1;
    if (keysHeld.has('ArrowDown') || keysHeld.has('KeyS')) rotPitch += 1;

    // Hardware gamepad left stick
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      if (Math.abs(pad.axes[0] ?? 0) > 0.2) rotYaw += pad.axes[0];
      if (Math.abs(pad.axes[1] ?? 0) > 0.2) rotPitch += pad.axes[1];
      if (pad.buttons[0]?.pressed && pinnedCoord && !dispatching) {
        triggerDispatch();
      }
      break;
    }

    if (rotYaw !== 0 || rotPitch !== 0) {
      const spherical = new THREE.Spherical().setFromVector3(camera.position);
      spherical.theta -= rotYaw * dt * 1.45;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi + rotPitch * dt * 1.15, 0.22, Math.PI - 0.22);
      camera.position.setFromSpherical(spherical);
      camera.lookAt(0, 0, 0);
    }
  }

  // 12. Fixed-step simulation update (also drives window.game.sim)
  function stepSim(dt: number): void {
    if (paused) return;

    if (screen === 'title') {
      // Gentle cinematic globe orbit on title screen
      const spherical = new THREE.Spherical().setFromVector3(camera.position);
      spherical.theta += dt * 0.14;
      camera.position.setFromSpherical(spherical);
      camera.lookAt(0, 0, 0);
    } else if (screen === 'playing') {
      applyOrbitInput(dt);

      // Shifting ocean currents drift maritime target gently after 8s grace period
      if (mission && mission.hasCurrent && !dispatching) {
        missionElapsed += dt;
        if (missionElapsed > 8.0) {
          mission.lat = THREE.MathUtils.clamp(
            mission.lat + mission.driftLatPerSec * dt,
            -75,
            75
          );
          mission.lon += mission.driftLonPerSec * dt;
          if (mission.lon > 180) mission.lon -= 360;
          if (mission.lon < -180) mission.lon += 360;

          driftUpdateAccum += dt;
          if (driftUpdateAccum >= 1.2) {
            driftUpdateAccum = 0;
            hud.updateMission(mission, true);
            globe.rebuildCurrentVisuals(mission);
          }
        }
      }
    }

    globe.update(dt, screen === 'title');
    hud.tick(dt);
    syncState();
  }

  // 13. Expose deterministic window.game handle
  window.game = {
    state: {
      screen: 'title',
      score: 0,
      highScore,
      lives: 100,
      fuel: 100,
      callNumber: 1,
      rescues: 0,
      attempts: 0,
      streak: 0,
      bestStreak: 0,
      dispatching: false,
      pinned: null,
      target: null,
      player: { lat: 0, lon: 0, pinned: false },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepSim(dt);
      }
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startShift() {
      startShift();
    },
    pinCoordinate(lat: number, lon: number) {
      pinCoordinate(lat, lon);
    },
    dispatch() {
      triggerDispatch();
    },
  };
  syncState();

  // 14. Main Render Loop using THREE.Timer
  const timer = new THREE.Timer();
  function animate(time: number): void {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    controls.update();
    stepSim(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}

void bootstrap();

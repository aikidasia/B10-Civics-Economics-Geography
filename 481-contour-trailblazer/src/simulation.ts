import * as THREE from 'three';
import type { LevelConfig, LevelResult, WeatherMode } from './types';
import { elevationToWorldY } from './levels';
import type { LoadedModels } from './terrain';
import type { TrailManager } from './trail';

interface ActiveHiker {
  mesh: THREE.Object3D;
  offsetMeters: number;
  bobPhase: number;
  stumbled: boolean;
}

interface RollingBoulder {
  mesh: THREE.Object3D;
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

interface ConfettiParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export interface SimulationCallbacks {
  onStatusText: (text: string, tone: 'info' | 'warn' | 'good') => void;
  onStormTriggered: () => void;
  onFootstep: () => void;
  onStumble: () => void;
  onBoulder: () => void;
  onComplete: (result: LevelResult) => void;
}

export class HikerSimulation {
  public readonly group = new THREE.Group();
  public active = false;
  public progress = 0; // 0..1

  private readonly models: LoadedModels;
  private level: LevelConfig;
  private trail: TrailManager;
  private callbacks: SimulationCallbacks;

  private hikers: ActiveHiker[] = [];
  private pathPoints: Array<{
    x: number;
    z: number;
    elevation: number;
    segmentIndex: number;
    distMeters: number;
  }> = [];
  private totalMeters = 0;
  private leadDist = 0;
  private footstepTimer = 0;
  private stormTriggered = false;
  private failed = false;
  private failCooldown = 0;
  private pendingFailure: LevelResult | null = null;

  // Rain streaks & boulders & confetti
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private boulders: RollingBoulder[] = [];
  private boulderSpawnTimer = 0;
  private confetti: ConfettiParticle[] = [];

  constructor(
    level: LevelConfig,
    trail: TrailManager,
    models: LoadedModels,
    callbacks: SimulationCallbacks,
  ) {
    this.level = level;
    this.trail = trail;
    this.models = models;
    this.callbacks = callbacks;

    // Pre-allocate 320 rain streaks (kept in scene with visible toggle, no material recompile)
    const rainCount = 320;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 24 + 2;
      const rz = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 6] = rx;
      this.rainPositions[i * 6 + 1] = ry;
      this.rainPositions[i * 6 + 2] = rz;
      this.rainPositions[i * 6 + 3] = rx - 0.18;
      this.rainPositions[i * 6 + 4] = ry - 1.35;
      this.rainPositions[i * 6 + 5] = rz + 0.12;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe6ff,
      transparent: true,
      opacity: 0.52,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.group.add(this.rainLines);
  }

  setLevel(level: LevelConfig): void {
    this.stop();
    this.level = level;
  }

  start(): boolean {
    this.stop();
    this.pathPoints = this.trail.sampleTrailPoints(20);
    if (this.pathPoints.length < 2) return false;
    this.totalMeters = this.pathPoints[this.pathPoints.length - 1].distMeters;
    if (this.totalMeters < 5) return false;

    this.active = true;
    this.progress = 0;
    this.leadDist = 0;
    this.stormTriggered = false;
    this.failed = false;
    this.pendingFailure = null;
    this.failCooldown = 0;
    this.boulderSpawnTimer = 0.8;

    // Spawn 3 hikers spaced slightly apart
    const offsets = [0, -36, -72];
    for (let i = 0; i < offsets.length; i++) {
      const mesh = this.models.hiker.clone();
      mesh.scale.setScalar(i === 0 ? 1.05 : 0.94);
      this.group.add(mesh);
      this.hikers.push({
        mesh,
        offsetMeters: offsets[i],
        bobPhase: i * 1.9,
        stumbled: false,
      });
    }

    this.callbacks.onStatusText('Hikers departing Trailhead — monitoring slope grade…', 'info');
    return true;
  }

  stop(): void {
    this.active = false;
    this.progress = 0;
    for (const h of this.hikers) this.group.remove(h.mesh);
    this.hikers = [];
    for (const b of this.boulders) this.group.remove(b.mesh);
    this.boulders = [];
    for (const c of this.confetti) {
      this.group.remove(c.mesh);
      c.mesh.geometry.dispose();
      (c.mesh.material as THREE.Material).dispose();
    }
    this.confetti = [];
  }

  getLeadPosition(): { x: number; y: number; z: number } {
    if (this.hikers.length > 0) {
      const p = this.hikers[0].mesh.position;
      return { x: p.x, y: p.y, z: p.z };
    }
    return { x: this.level.trailhead.x, y: 0, z: this.level.trailhead.z };
  }

  update(dt: number, weather: WeatherMode, extrusionT: number): void {
    // Update rain streaks whenever rain weather is active
    this.rainLines.visible = weather === 'rain' && extrusionT > 0.25;
    if (this.rainLines.visible) {
      const pos = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i] -= dt * 3.5;
        this.rainPositions[i + 1] -= dt * 26.0;
        this.rainPositions[i + 2] += dt * 2.0;
        if (this.rainPositions[i + 1] < 0) {
          this.rainPositions[i] = (Math.random() - 0.5) * 44;
          this.rainPositions[i + 1] = 22 + Math.random() * 6;
          this.rainPositions[i + 2] = (Math.random() - 0.5) * 44;
        }
        this.rainPositions[i + 3] = this.rainPositions[i] - 0.18;
        this.rainPositions[i + 4] = this.rainPositions[i + 1] - 1.35;
        this.rainPositions[i + 5] = this.rainPositions[i + 2] + 0.12;
      }
      pos.needsUpdate = true;
    }

    // Update celebration confetti even after active finishes
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy -= 9.5 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += dt * 5;
      c.mesh.rotation.y += dt * 4;
      if (c.life <= 0) {
        this.group.remove(c.mesh);
        c.mesh.geometry.dispose();
        (c.mesh.material as THREE.Material).dispose();
        this.confetti.splice(i, 1);
      }
    }

    // Update rolling boulders
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const by =
        elevationToWorldY(this.level.getElevation(b.x, b.z), this.level.baseElevation) * extrusionT;
      b.mesh.position.set(b.x, by, b.z);
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.z += dt * 4;
      if (b.life <= 0) {
        this.group.remove(b.mesh);
        this.boulders.splice(i, 1);
      }
    }

    if (!this.active) return;

    // Wait briefly after a stumble so player sees the hiker react before modal
    if (this.failed) {
      this.failCooldown -= dt;
      for (const h of this.hikers) {
        if (h.stumbled) {
          h.mesh.rotation.z = Math.sin(this.failCooldown * 18) * 0.45;
        }
      }
      if (this.failCooldown <= 0 && this.pendingFailure) {
        const res = this.pendingFailure;
        this.pendingFailure = null;
        this.active = false;
        this.callbacks.onComplete(res);
      }
      return;
    }

    // Wait until terrain is mostly extruded before hikers start striding
    if (extrusionT < 0.72) {
      this.positionHikers(0, extrusionT);
      return;
    }

    // Check auto-storm trigger (Level 3)
    if (
      this.level.autoStormAtProgress &&
      !this.stormTriggered &&
      this.progress >= this.level.autoStormAtProgress
    ) {
      this.stormTriggered = true;
      this.callbacks.onStormTriggered();
      this.callbacks.onStatusText(
        'Storm Shift! Heavy rain is swelling the creek and loosening cliff scree!',
        'warn',
      );
    }

    // Current segment under lead hiker
    const leadSample = this.sampleAtDistance(this.leadDist);
    const seg = this.trail.segments[leadSample.segmentIndex];

    // Speed modulated by slope grade & weather
    const gradeFactor = seg ? Math.max(0.55, 1.05 - seg.avgGrade * 0.025) : 1.0;
    const weatherFactor = weather === 'rain' ? 0.88 : weather === 'fog' ? 0.92 : 1.0;
    const speedMetersPerSec = 148 * gradeFactor * weatherFactor;
    this.leadDist = Math.min(this.totalMeters, this.leadDist + speedMetersPerSec * dt);
    this.progress = this.totalMeters > 0 ? this.leadDist / this.totalMeters : 0;

    // Footstep audio
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.footstepTimer = 0.34;
      this.callbacks.onFootstep();
    }

    this.positionHikers(dt, extrusionT);

    // Occasional rolling boulder hazard near steep slopes during rain
    if (weather === 'rain' && seg && seg.maxGrade > this.level.maxGrade * 0.78) {
      this.boulderSpawnTimer -= dt;
      if (this.boulderSpawnTimer <= 0) {
        this.boulderSpawnTimer = 1.9;
        this.spawnRollingBoulder(leadSample.x, leadSample.z, extrusionT);
      }
    }

    // Evaluate real-time hazards at lead hiker's current segment
    if (seg) {
      if (seg.status === 'cliff') {
        this.triggerFailure(
          'Cliff-Grade Failure!',
          `Hikers stumbled on a ${seg.maxGrade.toFixed(1)}% slope (max allowed is ${this.level.maxGrade}%).`,
          'Tightly packed contour lines indicate a sheer cliff. Wind across contours in switchbacks instead of going straight up!',
        );
        return;
      }

      if (seg.status === 'hazard') {
        this.triggerFailure(
          'Swift Current Hazard!',
          'Hikers were blocked by a deep rushing stream without a footbridge.',
          'Look for V-shaped contours pointing upstream and route across a marked shallow Ford / Bridge zone.',
        );
        return;
      }

      if (weather === 'rain' && leadSample.elevation < this.level.floodElevation) {
        this.triggerFailure(
          'Valley Washout!',
          `Heavy rain flooded the trail at ${Math.round(leadSample.elevation)}m (below the ${this.level.floodElevation}m flood line).`,
          'Reroute higher above the valley floor contour lines so spring storms cannot wash out the path!',
        );
        return;
      }
    }

    // Check finish
    if (this.leadDist >= this.totalMeters - 0.5) {
      const summary = this.trail.getSummary();
      if (!summary.reachesHelipad) {
        this.triggerFailure(
          'Incomplete Route',
          'The trail ended before reaching the Emergency Helipad.',
          'Return to 2D Map mode and connect your final waypoint to the yellow Helipad (H).',
        );
        return;
      }
      this.triggerSuccess(weather);
    }
  }

  private sampleAtDistance(distM: number) {
    if (distM <= 0) return this.pathPoints[0];
    const last = this.pathPoints[this.pathPoints.length - 1];
    if (distM >= last.distMeters) return last;

    for (let i = 0; i < this.pathPoints.length - 1; i++) {
      const a = this.pathPoints[i];
      const b = this.pathPoints[i + 1];
      if (distM >= a.distMeters && distM <= b.distMeters) {
        const span = Math.max(0.001, b.distMeters - a.distMeters);
        const t = (distM - a.distMeters) / span;
        return {
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          elevation: a.elevation + (b.elevation - a.elevation) * t,
          segmentIndex: a.segmentIndex,
          distMeters: distM,
        };
      }
    }
    return last;
  }

  private positionHikers(dt: number, extrusionT: number): void {
    for (const h of this.hikers) {
      const d = Math.max(0, Math.min(this.totalMeters, this.leadDist + h.offsetMeters));
      const cur = this.sampleAtDistance(d);
      const ahead = this.sampleAtDistance(Math.min(this.totalMeters, d + 3.0));
      const y = elevationToWorldY(cur.elevation, this.level.baseElevation) * extrusionT;

      h.bobPhase += dt * 11.5;
      const bob = Math.abs(Math.sin(h.bobPhase)) * 0.14;
      h.mesh.position.set(cur.x, y + bob + 0.08, cur.z);

      const dx = ahead.x - cur.x;
      const dz = ahead.z - cur.z;
      if (Math.hypot(dx, dz) > 0.01) {
        h.mesh.rotation.y = Math.atan2(dx, dz);
      }
      h.mesh.rotation.z = Math.sin(h.bobPhase) * 0.06;
    }
  }

  private spawnRollingBoulder(nearX: number, nearZ: number, extrusionT: number): void {
    const mesh = this.models.boulder.clone();
    mesh.scale.setScalar(0.75);
    // Compute downhill gradient direction
    const gx = this.level.getElevation(nearX + 0.8, nearZ) - this.level.getElevation(nearX - 0.8, nearZ);
    const gz = this.level.getElevation(nearX, nearZ + 0.8) - this.level.getElevation(nearX, nearZ - 0.8);
    const len = Math.max(0.001, Math.hypot(gx, gz));
    const downX = -gx / len;
    const downZ = -gz / len;
    const sx = nearX - downX * 3.2 + (Math.random() - 0.5) * 2.0;
    const sz = nearZ - downZ * 3.2 + (Math.random() - 0.5) * 2.0;
    const sy = elevationToWorldY(this.level.getElevation(sx, sz), this.level.baseElevation) * extrusionT;
    mesh.position.set(sx, sy, sz);
    this.group.add(mesh);
    this.boulders.push({
      mesh,
      x: sx,
      z: sz,
      vx: downX * 4.2,
      vz: downZ * 4.2,
      life: 2.2,
    });
    this.callbacks.onBoulder();
  }

  private triggerFailure(title: string, reason: string, tip: string): void {
    this.failed = true;
    this.failCooldown = 0.95;
    if (this.hikers[0]) this.hikers[0].stumbled = true;
    this.callbacks.onStumble();
    this.callbacks.onStatusText(`${title} — ${reason}`, 'warn');

    const summary = this.trail.getSummary();
    this.pendingFailure = {
      success: false,
      stars: 0,
      score: 0,
      title,
      reason,
      tip,
      lengthMeters: Math.round(summary.totalLengthMeters),
      maxGrade: Number(summary.maxGrade.toFixed(1)),
      stormSurvived: false,
      scenicVisited: summary.visitedScenic,
    };
  }

  private triggerSuccess(weather: WeatherMode): void {
    this.active = false;
    const summary = this.trail.getSummary();
    const withinBudget = summary.totalLengthMeters <= this.level.budgetMeters;
    const gentleGrade = summary.maxGrade <= this.level.maxGrade * 0.82;
    const stormSurvived = weather === 'rain' || weather === 'fog' || this.stormTriggered;

    let stars = 1;
    if (withinBudget || gentleGrade) stars = 2;
    if (withinBudget && (gentleGrade || summary.visitedScenic || stormSurvived)) stars = 3;

    let score = 500;
    score += Math.max(0, Math.round((this.level.maxGrade - summary.maxGrade) * 28));
    if (withinBudget) score += 200;
    if (summary.visitedScenic) score += 150;
    if (stormSurvived) score += 150;

    this.spawnCelebrationConfetti();
    this.callbacks.onStatusText('Trail Certified! Hikers safely reached the Summit Helipad!', 'good');

    this.callbacks.onComplete({
      success: true,
      stars,
      score,
      title: 'Route Certified!',
      reason: `Hikers safely reached the ${this.level.name} Helipad at ${summary.maxGrade.toFixed(1)}% max grade.`,
      tip: summary.visitedScenic
        ? 'Bonus: Your route passed the Scenic Overlook!'
        : withinBudget
          ? 'Great switchback efficiency within the park trail budget!'
          : `Tip: Keep total length under ${this.level.budgetMeters}m to maximize efficiency stars.`,
      lengthMeters: Math.round(summary.totalLengthMeters),
      maxGrade: Number(summary.maxGrade.toFixed(1)),
      stormSurvived,
      scenicVisited: summary.visitedScenic,
    });
  }

  private spawnCelebrationConfetti(): void {
    const colors = [0xf2c329, 0x2d8a4e, 0xe85d04, 0x4cc9f0, 0xfaf4e6];
    const hy = elevationToWorldY(
      this.level.getElevation(this.level.helipad.x, this.level.helipad.z),
      this.level.baseElevation,
    );
    for (let i = 0; i < 36; i++) {
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.06);
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(this.level.helipad.x, hy + 1.2, this.level.helipad.z);
      this.group.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.confetti.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 5.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        life: 1.8 + Math.random() * 0.8,
      });
    }
  }
}

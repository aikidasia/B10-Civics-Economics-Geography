import * as THREE from 'three';
import type {
  GradeStatus,
  LevelConfig,
  RouteSummary,
  TrailSegment,
  Vec2,
  Waypoint,
} from './types';
import { METERS_PER_UNIT, distanceToStream, elevationToWorldY } from './levels';
import type { LoadedModels } from './terrain';

const STATUS_COLORS: Record<GradeStatus, number> = {
  accessible: 0x2d8a4e,
  steep: 0xd98218,
  cliff: 0xc92a2a,
  hazard: 0x1971c2,
};

export interface HoverPreview {
  valid: boolean;
  x: number;
  z: number;
  elevation: number;
  segmentLengthM: number;
  avgGrade: number;
  maxGrade: number;
  status: GradeStatus;
  label: string;
  willSnapHelipad: boolean;
}

export class TrailManager {
  public readonly group = new THREE.Group();
  public waypoints: Waypoint[] = [];
  public segments: TrailSegment[] = [];

  private level: LevelConfig;
  private readonly models: LoadedModels;
  private extrusionT = 0;

  private segmentMeshes: THREE.Object3D[] = [];
  private pinMeshes: THREE.Mesh[] = [];
  private bridgeMeshes: THREE.Object3D[] = [];
  private previewLine: THREE.Line;
  private previewMat: THREE.LineBasicMaterial;
  private previewDot: THREE.Mesh;

  private readonly pinGeo = new THREE.SphereGeometry(0.32, 12, 10);
  private readonly pinMat = new THREE.MeshStandardMaterial({
    color: 0xfaf4e6,
    emissive: 0x3b2814,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  constructor(level: LevelConfig, models: LoadedModels) {
    this.level = level;
    this.models = models;

    this.previewMat = new THREE.LineBasicMaterial({ color: 0x2d8a4e });
    const pGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    this.previewLine = new THREE.Line(pGeo, this.previewMat);
    this.previewLine.visible = false;
    this.group.add(this.previewLine);

    this.previewDot = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.52, 20),
      new THREE.MeshBasicMaterial({
        color: 0x2d8a4e,
        side: THREE.DoubleSide,
      }),
    );
    this.previewDot.rotation.x = -Math.PI / 2;
    this.previewDot.visible = false;
    this.group.add(this.previewDot);

    this.resetForLevel(level);
  }

  resetForLevel(level: LevelConfig): void {
    this.level = level;
    this.clearVisuals();
    const th = level.trailhead;
    this.waypoints = [
      {
        x: th.x,
        z: th.z,
        elevation: level.getElevation(th.x, th.z),
        isTrailhead: true,
      },
    ];
    this.segments = [];
    this.previewLine.visible = false;
    this.previewDot.visible = false;
    this.rebuildVisuals();
  }

  evaluateSegment(from: Waypoint, to: Waypoint): TrailSegment {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const distUnits = Math.hypot(dx, dz);
    const lengthMeters = distUnits * METERS_PER_UNIT;

    const samples = Math.max(8, Math.ceil(distUnits * 3.5));
    let maxLocalGrade = 0;
    let totalAbsElev = 0;
    let crossesStream = false;
    let hasBridge = false;
    let bridgePos: Vec2 | undefined;
    let lowWashoutRisk = false;

    let prevX = from.x;
    let prevZ = from.z;
    let prevE = from.elevation;

    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const sx = from.x + dx * t;
      const sz = from.z + dz * t;
      const se = this.level.getElevation(sx, sz);

      const stepM = Math.hypot(sx - prevX, sz - prevZ) * METERS_PER_UNIT;
      if (stepM > 0.25) {
        const g = (Math.abs(se - prevE) / stepM) * 100;
        if (g > maxLocalGrade) maxLocalGrade = g;
        totalAbsElev += Math.abs(se - prevE);
      }

      if (se < this.level.floodElevation) {
        lowWashoutRisk = true;
      }

      const st = distanceToStream(sx, sz, this.level.streamPath);
      if (st.dist < st.width * 0.72) {
        crossesStream = true;
        // Check if within a valid ford/bridge zone
        const inFord = this.level.fordZones.some(
          (f) => Math.hypot(sx - f.x, sz - f.z) <= f.radius + 0.65,
        );
        if (inFord || !st.deep) {
          hasBridge = true;
          if (!bridgePos) {
            bridgePos = { x: st.closestX, z: st.closestZ };
          }
        }
      }

      prevX = sx;
      prevZ = sz;
      prevE = se;
    }

    const avgGrade = lengthMeters > 0.5 ? (totalAbsElev / lengthMeters) * 100 : 0;
    const effectiveGrade = Math.max(avgGrade, maxLocalGrade * 0.92);

    let status: GradeStatus = 'accessible';
    let failureReason: string | undefined;

    if (effectiveGrade > this.level.maxGrade) {
      status = 'cliff';
      failureReason = `Cliff-Grade Failure (${effectiveGrade.toFixed(1)}% > ${this.level.maxGrade}% max)`;
    } else if (crossesStream && !hasBridge) {
      status = 'hazard';
      failureReason = 'Swift Deep Current — cross at a marked Ford/Bridge zone!';
    } else if (effectiveGrade > this.level.maxGrade * 0.74) {
      status = 'steep';
    }

    return {
      from,
      to,
      lengthMeters,
      avgGrade,
      maxGrade: effectiveGrade,
      status,
      crossesStream,
      hasBridge,
      bridgePos,
      lowWashoutRisk,
      failureReason,
    };
  }

  updatePreview(wx: number, wz: number): HoverPreview | null {
    if (this.waypoints.length === 0) return null;
    const last = this.waypoints[this.waypoints.length - 1];
    if (last.isHelipad) {
      this.hidePreview();
      return null;
    }

    let tx = wx;
    let tz = wz;
    let willSnapHelipad = false;
    const distHeli = Math.hypot(wx - this.level.helipad.x, wz - this.level.helipad.z);
    if (distHeli < 2.6) {
      tx = this.level.helipad.x;
      tz = this.level.helipad.z;
      willSnapHelipad = true;
    }

    const distLast = Math.hypot(tx - last.x, tz - last.z);
    if (distLast < 0.75) {
      this.hidePreview();
      return null;
    }

    const targetWp: Waypoint = {
      x: tx,
      z: tz,
      elevation: this.level.getElevation(tx, tz),
      isHelipad: willSnapHelipad,
    };
    const seg = this.evaluateSegment(last, targetWp);

    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = last.x + (tx - last.x) * t;
      const pz = last.z + (tz - last.z) * t;
      const py =
        elevationToWorldY(this.level.getElevation(px, pz), this.level.baseElevation) *
          this.extrusionT +
        0.16;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    this.previewLine.geometry.dispose();
    this.previewLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    this.previewMat.color.setHex(STATUS_COLORS[seg.status]);
    this.previewLine.visible = true;

    const endY =
      elevationToWorldY(targetWp.elevation, this.level.baseElevation) * this.extrusionT + 0.18;
    this.previewDot.position.set(tx, endY, tz);
    (this.previewDot.material as THREE.MeshBasicMaterial).color.setHex(STATUS_COLORS[seg.status]);
    this.previewDot.visible = true;

    let label = `Grade: ${seg.maxGrade.toFixed(0)}% — Accessible`;
    if (seg.status === 'cliff') {
      label = `Grade: ${seg.maxGrade.toFixed(0)}% — Cliff-Grade Failure!`;
    } else if (seg.status === 'hazard') {
      label = `Deep Current — Cross at Ford Zone!`;
    } else if (seg.status === 'steep') {
      label = `Grade: ${seg.maxGrade.toFixed(0)}% — Steep`;
    }
    if (willSnapHelipad && seg.status !== 'cliff' && seg.status !== 'hazard') {
      label += ' • Snap to Helipad';
    }

    return {
      valid: seg.status !== 'cliff' && seg.status !== 'hazard',
      x: tx,
      z: tz,
      elevation: targetWp.elevation,
      segmentLengthM: seg.lengthMeters,
      avgGrade: seg.avgGrade,
      maxGrade: seg.maxGrade,
      status: seg.status,
      label,
      willSnapHelipad,
    };
  }

  hidePreview(): void {
    this.previewLine.visible = false;
    this.previewDot.visible = false;
  }

  addWaypoint(wx: number, wz: number): TrailSegment | null {
    const last = this.waypoints[this.waypoints.length - 1];
    if (!last || last.isHelipad) return null;

    let tx = wx;
    let tz = wz;
    let isHelipad = false;
    if (Math.hypot(wx - this.level.helipad.x, wz - this.level.helipad.z) < 2.6) {
      tx = this.level.helipad.x;
      tz = this.level.helipad.z;
      isHelipad = true;
    }

    if (Math.hypot(tx - last.x, tz - last.z) < 0.75) return null;

    const wp: Waypoint = {
      x: tx,
      z: tz,
      elevation: this.level.getElevation(tx, tz),
      isHelipad,
    };
    const seg = this.evaluateSegment(last, wp);
    this.waypoints.push(wp);
    this.segments.push(seg);
    this.hidePreview();
    this.rebuildVisuals();
    return seg;
  }

  undo(): boolean {
    if (this.waypoints.length <= 1) return false;
    this.waypoints.pop();
    this.segments.pop();
    this.rebuildVisuals();
    return true;
  }

  clear(): void {
    this.resetForLevel(this.level);
  }

  getSummary(): RouteSummary {
    let totalLengthMeters = 0;
    let maxGrade = 0;
    let weightedGrade = 0;
    let hasCliffFailure = false;
    let hasStreamHazard = false;
    let hasWashoutRisk = false;
    let bridgeCount = 0;

    for (const seg of this.segments) {
      totalLengthMeters += seg.lengthMeters;
      if (seg.maxGrade > maxGrade) maxGrade = seg.maxGrade;
      weightedGrade += seg.avgGrade * seg.lengthMeters;
      if (seg.status === 'cliff') hasCliffFailure = true;
      if (seg.status === 'hazard') hasStreamHazard = true;
      if (seg.lowWashoutRisk) hasWashoutRisk = true;
      if (seg.hasBridge) bridgeCount++;
    }

    const reachesHelipad =
      this.waypoints.length > 1 && Boolean(this.waypoints[this.waypoints.length - 1].isHelipad);

    let visitedScenic = false;
    for (const spot of this.level.scenicSpots) {
      for (const wp of this.waypoints) {
        if (Math.hypot(wp.x - spot.x, wp.z - spot.z) <= spot.radius + 1.0) {
          visitedScenic = true;
          break;
        }
      }
    }

    const avgGrade = totalLengthMeters > 0 ? weightedGrade / totalLengthMeters : 0;

    return {
      totalLengthMeters,
      maxGrade,
      avgGrade,
      hasCliffFailure,
      hasStreamHazard,
      hasWashoutRisk,
      reachesHelipad,
      visitedScenic,
      bridgeCount,
      validForClear: reachesHelipad && !hasCliffFailure && !hasStreamHazard,
    };
  }

  setExtrusion(t: number): void {
    this.extrusionT = Math.max(0, Math.min(1, t));
    this.rebuildVisuals();
  }

  /** Returns a dense 3D polyline along the plotted trail for hiker movement */
  sampleTrailPoints(samplesPerSegment = 18): Array<{
    x: number;
    z: number;
    elevation: number;
    segmentIndex: number;
    distMeters: number;
  }> {
    const out: Array<{
      x: number;
      z: number;
      elevation: number;
      segmentIndex: number;
      distMeters: number;
    }> = [];
    let accum = 0;
    for (let s = 0; s < this.segments.length; s++) {
      const seg = this.segments[s];
      for (let i = 0; i < samplesPerSegment; i++) {
        const t = i / samplesPerSegment;
        const x = seg.from.x + (seg.to.x - seg.from.x) * t;
        const z = seg.from.z + (seg.to.z - seg.from.z) * t;
        out.push({
          x,
          z,
          elevation: this.level.getElevation(x, z),
          segmentIndex: s,
          distMeters: accum + seg.lengthMeters * t,
        });
      }
      accum += seg.lengthMeters;
    }
    if (this.waypoints.length > 0) {
      const last = this.waypoints[this.waypoints.length - 1];
      out.push({
        x: last.x,
        z: last.z,
        elevation: last.elevation,
        segmentIndex: Math.max(0, this.segments.length - 1),
        distMeters: accum,
      });
    }
    return out;
  }

  /** Plots a pre-engineered accessible switchback route for the active level (testing / demo helper) */
  plotSampleRoute(): void {
    this.clear();
    let pts: Vec2[] = [];
    if (this.level.id === 1) {
      pts = [
        { x: -16.0, z: 6.5 },
        { x: -12.5, z: 1.0 },
        { x: -15.5, z: -4.5 },
        { x: -10.0, z: -9.5 },
        { x: -3.5, z: -13.0 },
        this.level.helipad,
      ];
    } else if (this.level.id === 2) {
      pts = [
        { x: -13.0, z: 5.5 },
        { x: -12.0, z: -2.0 },
        { x: -7.5, z: -8.5 },
        { x: -1.5, z: -12.5 },
        { x: 5.5, z: -13.0 },
        this.level.helipad,
      ];
    } else {
      pts = [
        { x: -13.5, z: 0.5 },
        { x: -7.0, z: -2.0 },
        { x: 0.0, z: -3.5 },
        { x: 5.5, z: -7.5 },
        { x: 9.5, z: -11.0 },
        this.level.helipad,
      ];
    }
    for (const p of pts) {
      this.addWaypoint(p.x, p.z);
    }
  }

  private clearVisuals(): void {
    for (const obj of this.segmentMeshes) {
      this.group.remove(obj);
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    }
    for (const pin of this.pinMeshes) {
      this.group.remove(pin);
    }
    for (const br of this.bridgeMeshes) {
      this.group.remove(br);
    }
    this.segmentMeshes = [];
    this.pinMeshes = [];
    this.bridgeMeshes = [];
  }

  private rebuildVisuals(): void {
    this.clearVisuals();

    for (const seg of this.segments) {
      const steps = Math.max(8, Math.ceil((seg.lengthMeters / METERS_PER_UNIT) * 3));
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = seg.from.x + (seg.to.x - seg.from.x) * t;
        const z = seg.from.z + (seg.to.z - seg.from.z) * t;
        const y =
          elevationToWorldY(this.level.getElevation(x, z), this.level.baseElevation) *
            this.extrusionT +
          0.16;
        pts.push(new THREE.Vector3(x, y, z));
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(8, steps), 0.22, 6, false);
      const col = STATUS_COLORS[seg.status];
      const tubeMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.28,
        roughness: 0.55,
      });
      const mesh = new THREE.Mesh(tubeGeo, tubeMat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.segmentMeshes.push(mesh);

      // Timber bridge in 3D mode if segment crosses a stream at a valid ford
      if (seg.hasBridge && seg.bridgePos && this.extrusionT > 0.15) {
        const br = this.models.bridge.clone();
        const by =
          elevationToWorldY(
            this.level.getElevation(seg.bridgePos.x, seg.bridgePos.z),
            this.level.baseElevation,
          ) *
            this.extrusionT +
          0.15;
        br.position.set(seg.bridgePos.x, by, seg.bridgePos.z);
        const angle = Math.atan2(seg.to.x - seg.from.x, seg.to.z - seg.from.z);
        br.rotation.y = angle;
        const sc = Math.max(0.01, Math.min(1.15, ((this.extrusionT - 0.15) / 0.65) * 1.15));
        br.scale.setScalar(sc);
        this.group.add(br);
        this.bridgeMeshes.push(br);
      }
    }

    // Waypoint pins
    for (const wp of this.waypoints) {
      if (wp.isTrailhead || wp.isHelipad) continue;
      const pin = new THREE.Mesh(this.pinGeo, this.pinMat);
      const y =
        elevationToWorldY(wp.elevation, this.level.baseElevation) * this.extrusionT + 0.34;
      pin.position.set(wp.x, y, wp.z);
      this.group.add(pin);
      this.pinMeshes.push(pin);
    }
  }
}

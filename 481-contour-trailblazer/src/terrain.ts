import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { LevelConfig, WeatherMode } from './types';
import {
  MAP_SIZE,
  HALF_MAP,
  METERS_PER_UNIT,
  distanceToStream,
  elevationToWorldY,
} from './levels';

export interface LoadedModels {
  pine: THREE.Group;
  hiker: THREE.Group;
  helipad: THREE.Group;
  trailhead: THREE.Group;
  bridge: THREE.Group;
  boulder: THREE.Group;
}

function normalizeModel(scene: THREE.Group, targetHeight: number): THREE.Group {
  const wrapper = new THREE.Group();
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = size.y > 0.0001 ? targetHeight / size.y : 1;
  scene.scale.setScalar(scale);
  scene.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(scene);
  scene.position.y -= scaledBox.min.y;
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  wrapper.add(scene);
  return wrapper;
}

export async function loadAllModels(): Promise<LoadedModels> {
  const loader = new GLTFLoader();
  const load = (url: string) =>
    new Promise<THREE.Group>((resolve, reject) => {
      loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    });

  const [pine, hiker, helipad, trailhead, bridge, boulder] = await Promise.all([
    load('assets/models/pine_tree.glb'),
    load('assets/models/hiker.glb'),
    load('assets/models/helipad.glb'),
    load('assets/models/trailhead.glb'),
    load('assets/models/bridge.glb'),
    load('assets/models/boulder.glb'),
  ]);

  return {
    pine: normalizeModel(pine, 2.2),
    hiker: normalizeModel(hiker, 1.35),
    helipad: normalizeModel(helipad, 1.5),
    trailhead: normalizeModel(trailhead, 2.1),
    bridge: normalizeModel(bridge, 0.9),
    boulder: normalizeModel(boulder, 1.0),
  };
}

/**
 * Generates a high-resolution 2D USGS-style topographic quad sheet CanvasTexture
 * with Marching Squares contour lines, index contours, elevation numbers,
 * stream V-contours, cliff hachures, ford zones, and scenic spots.
 */
function buildTopoTexture(level: LevelConfig, mode: '2d' | '3d'): THREE.CanvasTexture {
  const size = mode === '2d' ? 2048 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Sample grid for hypsometric background + marching squares
  const gridN = 160;
  const elev = new Float32Array((gridN + 1) * (gridN + 1));
  const slope = new Float32Array((gridN + 1) * (gridN + 1));

  const idx = (ix: number, iz: number) => iz * (gridN + 1) + ix;
  const stepWorld = MAP_SIZE / gridN;
  const stepMeters = stepWorld * METERS_PER_UNIT;

  let minE = 9999;
  let maxE = -9999;
  for (let iz = 0; iz <= gridN; iz++) {
    const wz = -HALF_MAP + iz * stepWorld;
    for (let ix = 0; ix <= gridN; ix++) {
      const wx = -HALF_MAP + ix * stepWorld;
      const e = level.getElevation(wx, wz);
      elev[idx(ix, iz)] = e;
      if (e < minE) minE = e;
      if (e > maxE) maxE = e;
    }
  }

  for (let iz = 0; iz <= gridN; iz++) {
    for (let ix = 0; ix <= gridN; ix++) {
      const eL = elev[idx(Math.max(0, ix - 1), iz)];
      const eR = elev[idx(Math.min(gridN, ix + 1), iz)];
      const eU = elev[idx(ix, Math.max(0, iz - 1))];
      const eD = elev[idx(ix, Math.min(gridN, iz + 1))];
      const gx = (eR - eL) / (2 * stepMeters);
      const gz = (eD - eU) / (2 * stepMeters);
      slope[idx(ix, iz)] = Math.hypot(gx, gz) * 100; // percent grade
    }
  }

  // Paint base hypsometric raster
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let py = 0; py < size; py++) {
    const fz = (py / (size - 1)) * gridN;
    const iz0 = Math.min(gridN - 1, Math.floor(fz));
    const tz = fz - iz0;
    for (let px = 0; px < size; px++) {
      const fx = (px / (size - 1)) * gridN;
      const ix0 = Math.min(gridN - 1, Math.floor(fx));
      const tx = fx - ix0;

      const e00 = elev[idx(ix0, iz0)];
      const e10 = elev[idx(ix0 + 1, iz0)];
      const e01 = elev[idx(ix0, iz0 + 1)];
      const e11 = elev[idx(ix0 + 1, iz0 + 1)];
      const e =
        (e00 * (1 - tx) + e10 * tx) * (1 - tz) +
        (e01 * (1 - tx) + e11 * tx) * tz;

      const s00 = slope[idx(ix0, iz0)];
      const s10 = slope[idx(ix0 + 1, iz0)];
      const s01 = slope[idx(ix0, iz0 + 1)];
      const s11 = slope[idx(ix0 + 1, iz0 + 1)];
      const sl =
        (s00 * (1 - tx) + s10 * tx) * (1 - tz) +
        (s01 * (1 - tx) + s11 * tx) * tz;

      const hNorm = Math.max(0, Math.min(1, (e - level.baseElevation) / 220));
      let r: number;
      let g: number;
      let b: number;

      if (mode === '2d') {
        // Warm parchment topo quad sheet with subtle earthy hypsometric bands
        const band = Math.floor((e - level.baseElevation) / 30) * 0.04;
        r = 244 - hNorm * 18 - band * 8;
        g = 236 - hNorm * 24 - band * 6;
        b = 214 - hNorm * 32;

        // Subtle sage forest tint on moderate mid-elevations
        if (sl < 14 && e > level.floodElevation && e < 245) {
          r -= 12;
          g -= 2;
          b -= 12;
        }
        // Subtle warm scree/cliff shading on sheer slopes (>17%)
        if (sl > 16.5) {
          const cliffT = Math.min(1, (sl - 16.5) / 14);
          r = r * (1 - cliffT * 0.25) + 178 * (cliffT * 0.25);
          g = g * (1 - cliffT * 0.28) + 148 * (cliffT * 0.28);
          b = b * (1 - cliffT * 0.28) + 128 * (cliffT * 0.28);
        }
        // Subtle paper grain
        const grain = (((px * 37 + py * 17) ^ (px * 13)) & 7) - 3.5;
        r += grain * 0.7;
        g += grain * 0.7;
        b += grain * 0.6;
      } else {
        // Lush 3D national park terrain (meadow -> pine forest -> alpine granite -> summit snow/scree)
        if (hNorm < 0.35) {
          const t = hNorm / 0.35;
          r = 104 - t * 24;
          g = 148 - t * 18;
          b = 82 - t * 14;
        } else if (hNorm < 0.75) {
          const t = (hNorm - 0.35) / 0.4;
          r = 80 + t * 52;
          g = 130 - t * 16;
          b = 68 + t * 26;
        } else {
          const t = (hNorm - 0.75) / 0.25;
          r = 132 + t * 72;
          g = 114 + t * 82;
          b = 94 + t * 88;
        }
        // Exposed granite rock on steep slopes
        if (sl > 15.5) {
          const rockT = Math.min(1, (sl - 15.5) / 12);
          r = r * (1 - rockT) + 128 * rockT;
          g = g * (1 - rockT) + 118 * rockT;
          b = b * (1 - rockT) + 106 * rockT;
        }
      }

      const pIdx = (py * size + px) * 4;
      data[pIdx] = Math.max(0, Math.min(255, r));
      data[pIdx + 1] = Math.max(0, Math.min(255, g));
      data[pIdx + 2] = Math.max(0, Math.min(255, b));
      data[pIdx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const worldToPx = (wx: number, wz: number): [number, number] => [
    ((wx + HALF_MAP) / MAP_SIZE) * size,
    ((wz + HALF_MAP) / MAP_SIZE) * size,
  ];

  // Subtle UTM survey grid lines in 2D mode
  if (mode === '2d') {
    ctx.strokeStyle = 'rgba(115, 92, 66, 0.16)';
    ctx.lineWidth = 1.5;
    const gridCount = 8;
    for (let i = 1; i < gridCount; i++) {
      const pos = (i / gridCount) * size;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }
  }

  // Draw blue stream channel with soft valley banks
  if (level.streamPath.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer damp valley bank
    ctx.beginPath();
    level.streamPath.forEach((pt, i) => {
      const [px, py] = worldToPx(pt.x, pt.z);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = mode === '2d' ? 'rgba(92, 162, 206, 0.32)' : 'rgba(54, 118, 152, 0.45)';
    ctx.lineWidth = (size / 2048) * 78;
    ctx.stroke();

    // Inner stream water
    ctx.strokeStyle = mode === '2d' ? '#3a8ec4' : '#2f7eb3';
    ctx.lineWidth = (size / 2048) * 38;
    ctx.stroke();

    // Crisp highlight center thread
    ctx.strokeStyle = mode === '2d' ? 'rgba(218, 242, 255, 0.72)' : 'rgba(175, 224, 248, 0.55)';
    ctx.lineWidth = (size / 2048) * 8;
    ctx.stroke();
    ctx.restore();
  }

  // Marching Squares contour lines
  const startElev = Math.ceil(minE / level.contourInterval) * level.contourInterval;
  const endElev = Math.floor(maxE / level.contourInterval) * level.contourInterval;
  const scaleFactor = size / 2048;

  const labelCandidates: Array<{ x: number; y: number; angle: number; text: string }> = [];

  for (let levelE = startElev; levelE <= endElev; levelE += level.contourInterval) {
    const isIndex = Math.round(levelE) % (level.contourInterval * 5) === 0;
    const isFloodLine = Math.abs(levelE - level.floodElevation) < level.contourInterval * 0.6;

    ctx.beginPath();
    let segCount = 0;

    for (let iz = 0; iz < gridN; iz++) {
      for (let ix = 0; ix < gridN; ix++) {
        const v0 = elev[idx(ix, iz)];
        const v1 = elev[idx(ix + 1, iz)];
        const v2 = elev[idx(ix + 1, iz + 1)];
        const v3 = elev[idx(ix, iz + 1)];

        const b0 = v0 >= levelE ? 1 : 0;
        const b1 = v1 >= levelE ? 2 : 0;
        const b2 = v2 >= levelE ? 4 : 0;
        const b3 = v3 >= levelE ? 8 : 0;
        const code = b0 | b1 | b2 | b3;
        if (code === 0 || code === 15) continue;

        const interp = (a: number, b: number) => {
          const d = b - a;
          return Math.abs(d) < 1e-6 ? 0.5 : (levelE - a) / d;
        };

        const x0 = (ix / gridN) * size;
        const y0 = (iz / gridN) * size;
        const cell = size / gridN;

        const top: [number, number] = [x0 + interp(v0, v1) * cell, y0];
        const right: [number, number] = [x0 + cell, y0 + interp(v1, v2) * cell];
        const bottom: [number, number] = [x0 + interp(v3, v2) * cell, y0 + cell];
        const left: [number, number] = [x0, y0 + interp(v0, v3) * cell];

        const pairs: Array<[[number, number], [number, number]]> = [];
        switch (code) {
          case 1:
          case 14:
            pairs.push([left, top]);
            break;
          case 2:
          case 13:
            pairs.push([top, right]);
            break;
          case 3:
          case 12:
            pairs.push([left, right]);
            break;
          case 4:
          case 11:
            pairs.push([right, bottom]);
            break;
          case 5:
            pairs.push([left, top], [right, bottom]);
            break;
          case 6:
          case 9:
            pairs.push([top, bottom]);
            break;
          case 7:
          case 8:
            pairs.push([left, bottom]);
            break;
          case 10:
            pairs.push([top, right], [left, bottom]);
            break;
        }

        for (const [pA, pB] of pairs) {
          ctx.moveTo(pA[0], pA[1]);
          ctx.lineTo(pB[0], pB[1]);
          segCount++;

          if (mode === '2d' && isIndex && segCount % 52 === 22) {
            const mx = (pA[0] + pB[0]) * 0.5;
            const my = (pA[1] + pB[1]) * 0.5;
            // Keep labels away from outer border
            if (mx > size * 0.08 && mx < size * 0.92 && my > size * 0.08 && my < size * 0.92) {
              let ang = Math.atan2(pB[1] - pA[1], pB[0] - pA[0]);
              if (ang > Math.PI / 2) ang -= Math.PI;
              if (ang < -Math.PI / 2) ang += Math.PI;
              labelCandidates.push({ x: mx, y: my, angle: ang, text: `${Math.round(levelE)}m` });
            }
          }
        }
      }
    }

    if (mode === '2d') {
      if (isIndex) {
        ctx.strokeStyle = '#6f4222';
        ctx.lineWidth = 3.4 * scaleFactor;
      } else if (isFloodLine && level.id === 3) {
        ctx.strokeStyle = 'rgba(42, 118, 178, 0.72)';
        ctx.lineWidth = 2.4 * scaleFactor;
      } else {
        ctx.strokeStyle = 'rgba(138, 92, 52, 0.55)';
        ctx.lineWidth = 1.65 * scaleFactor;
      }
    } else {
      ctx.strokeStyle = isIndex ? 'rgba(246, 236, 208, 0.42)' : 'rgba(246, 236, 208, 0.16)';
      ctx.lineWidth = (isIndex ? 2.4 : 1.1) * scaleFactor;
    }
    ctx.stroke();
  }

  // Crisp elevation labels along index contours (2D mode)
  if (mode === '2d') {
    const placed: Array<{ x: number; y: number }> = [];
    ctx.font = `700 ${Math.round(26 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const c of labelCandidates) {
      let tooClose = false;
      for (const p of placed) {
        if (Math.hypot(p.x - c.x, p.y - c.y) < 175 * scaleFactor) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      placed.push({ x: c.x, y: c.y });

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      const w = ctx.measureText(c.text).width + 14 * scaleFactor;
      const h = 28 * scaleFactor;
      ctx.fillStyle = 'rgba(244, 235, 214, 0.92)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#5c3317';
      ctx.fillText(c.text, 0, 1);
      ctx.restore();
    }

    // Ford zone markers
    for (const ford of level.fordZones) {
      const [fx, fy] = worldToPx(ford.x, ford.z);
      const rPx = (ford.radius / MAP_SIZE) * size;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([12 * scaleFactor, 8 * scaleFactor]);
      ctx.arc(fx, fy, rPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(227, 179, 65, 0.24)';
      ctx.fill();
      ctx.lineWidth = 4 * scaleFactor;
      ctx.strokeStyle = '#9c5a14';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
      ctx.fillStyle = '#5c3310';
      ctx.textAlign = 'center';
      ctx.fillText('FORD / BRIDGE', fx, fy - rPx - 14 * scaleFactor);
      ctx.restore();
    }

    // Scenic Overlook markers
    for (const spot of level.scenicSpots) {
      const [sx, sy] = worldToPx(spot.x, spot.z);
      const rPx = (spot.radius / MAP_SIZE) * size;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8 * scaleFactor, 8 * scaleFactor]);
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(46, 138, 78, 0.16)';
      ctx.fill();
      ctx.lineWidth = 3 * scaleFactor;
      ctx.strokeStyle = '#2d7a47';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `700 ${Math.round(22 * scaleFactor)}px "SpaceMono", monospace`;
      ctx.fillStyle = '#1f5e36';
      ctx.textAlign = 'center';
      ctx.fillText(`★ ${spot.label.toUpperCase()}`, sx, sy - rPx - 12 * scaleFactor);
      ctx.restore();
    }

    // Map feature annotations (Peaks, Cliffs, Valleys, Saddles)
    for (const lbl of level.labels) {
      const [lx, ly] = worldToPx(lbl.x, lbl.z);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(28 * scaleFactor)}px "Spectral", Georgia, serif`;

      const textW = ctx.measureText(lbl.text).width + 26 * scaleFactor;
      const boxH = lbl.subtext ? 58 * scaleFactor : 38 * scaleFactor;
      ctx.fillStyle =
        lbl.kind === 'cliff'
          ? 'rgba(168, 42, 34, 0.88)'
          : lbl.kind === 'valley'
            ? 'rgba(34, 102, 148, 0.88)'
            : 'rgba(46, 58, 42, 0.86)';
      ctx.beginPath();
      ctx.roundRect(lx - textW / 2, ly - boxH / 2, textW, boxH, 8 * scaleFactor);
      ctx.fill();

      ctx.fillStyle = '#faf5e8';
      ctx.fillText(lbl.text, lx, lbl.subtext ? ly - 10 * scaleFactor : ly);
      if (lbl.subtext) {
        ctx.font = `700 ${Math.round(20 * scaleFactor)}px "SpaceMono", monospace`;
        ctx.fillStyle = '#f2dfb8';
        ctx.fillText(lbl.subtext, lx, ly + 15 * scaleFactor);
      }
      ctx.restore();
    }

    // Trailhead & Helipad 2D badges
    const [tx, ty] = worldToPx(level.trailhead.x, level.trailhead.z);
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx, ty, 34 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = '#2d7a47';
    ctx.fill();
    ctx.lineWidth = 6 * scaleFactor;
    ctx.strokeStyle = '#faf4e6';
    ctx.stroke();
    ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', tx, ty + 1);
    ctx.fillStyle = '#1f5e36';
    ctx.fillText('TRAILHEAD', tx, ty + 54 * scaleFactor);
    ctx.restore();

    const [hx, hy] = worldToPx(level.helipad.x, level.helipad.z);
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx, hy, 42 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = '#363a3d';
    ctx.fill();
    ctx.lineWidth = 7 * scaleFactor;
    ctx.strokeStyle = '#f2c329';
    ctx.stroke();
    ctx.font = `700 ${Math.round(44 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = '#f2c329';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hx, hy + 2);
    ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = '#3d2814';
    ctx.fillText('HELIPAD', hx, hy + 60 * scaleFactor);
    ctx.restore();

    // Quad-sheet double border & compass rose (bottom-left corner)
    ctx.strokeStyle = '#6f4b2a';
    ctx.lineWidth = 10 * scaleFactor;
    ctx.strokeRect(14 * scaleFactor, 14 * scaleFactor, size - 28 * scaleFactor, size - 28 * scaleFactor);
    ctx.lineWidth = 3 * scaleFactor;
    ctx.strokeRect(28 * scaleFactor, 28 * scaleFactor, size - 56 * scaleFactor, size - 56 * scaleFactor);

    // Compass rose in top-left map corner
    const cx = 115 * scaleFactor;
    const cy = 115 * scaleFactor;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(244, 235, 214, 0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, 56 * scaleFactor, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f4b2a';
    ctx.lineWidth = 3 * scaleFactor;
    ctx.stroke();
    // North arrow
    ctx.fillStyle = '#b03624';
    ctx.beginPath();
    ctx.moveTo(0, -40 * scaleFactor);
    ctx.lineTo(12 * scaleFactor, 0);
    ctx.lineTo(0, -10 * scaleFactor);
    ctx.lineTo(-12 * scaleFactor, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c3d22';
    ctx.beginPath();
    ctx.moveTo(0, 40 * scaleFactor);
    ctx.lineTo(12 * scaleFactor, 0);
    ctx.lineTo(0, 10 * scaleFactor);
    ctx.lineTo(-12 * scaleFactor, 0);
    ctx.closePath();
    ctx.fill();
    ctx.font = `700 ${Math.round(22 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = '#5c3317';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -44 * scaleFactor);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export class TerrainManager {
  public readonly group = new THREE.Group();
  public terrainMesh: THREE.Mesh | null = null;
  private terrainMat2D: THREE.MeshStandardMaterial | null = null;
  private terrainMat3D: THREE.MeshStandardMaterial | null = null;
  private terrain3DMesh: THREE.Mesh | null = null;
  private plinthMesh: THREE.Mesh | null = null;
  private streamMesh: THREE.Mesh | null = null;
  private streamGeo: THREE.BufferGeometry | null = null;
  private streamBaseY: Float32Array = new Float32Array(0);
  private streamMat: THREE.MeshStandardMaterial | null = null;

  private pineInstanced: THREE.InstancedMesh | null = null;
  private pineData: Array<{ x: number; z: number; elevY: number; scale: number; rotY: number }> = [];
  private boulderInstanced: THREE.InstancedMesh | null = null;
  private boulderData: Array<{ x: number; z: number; elevY: number; scale: number; rotY: number }> = [];

  private trailheadObj: THREE.Object3D | null = null;
  private helipadObj: THREE.Object3D | null = null;
  private level: LevelConfig | null = null;
  private extrusionT = 0;
  private waterTime = 0;

  private readonly models: LoadedModels;
  private readonly dummy = new THREE.Object3D();

  constructor(models: LoadedModels) {
    this.models = models;
  }

  buildLevel(level: LevelConfig): void {
    this.disposeLevel();
    this.level = level;

    const segs = 128;
    const geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const count = pos.count;

    // Build 3D extruded morph target positions & normals
    const targetPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const elevM = level.getElevation(x, z);
      const y3d = elevationToWorldY(elevM, level.baseElevation);
      targetPositions[i * 3] = x;
      targetPositions[i * 3 + 1] = y3d;
      targetPositions[i * 3 + 2] = z;
    }

    // Compute accurate 3D normals by copying targetPositions into a temp geometry
    const tmpGeo = geo.clone();
    tmpGeo.setAttribute('position', new THREE.BufferAttribute(targetPositions.slice(), 3));
    tmpGeo.computeVertexNormals();
    const targetNormals = (tmpGeo.attributes.normal.array as Float32Array).slice();
    tmpGeo.dispose();

    geo.morphAttributes.position = [new THREE.BufferAttribute(targetPositions, 3)];
    geo.morphAttributes.normal = [new THREE.BufferAttribute(targetNormals, 3)];
    geo.morphTargetsRelative = false;

    const tex2D = buildTopoTexture(level, '2d');
    const tex3D = buildTopoTexture(level, '3d');

    this.terrainMat2D = new THREE.MeshStandardMaterial({
      map: tex2D,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat2D);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.terrainMesh.morphTargetInfluences = [0];
    this.group.add(this.terrainMesh);

    // Overlaid 3D lush terrain layer that cross-fades cleanly in 3D mode (no shader recompile!)
    this.terrainMat3D = new THREE.MeshStandardMaterial({
      map: tex3D,
      roughness: 0.88,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.terrain3DMesh = new THREE.Mesh(geo, this.terrainMat3D);
    this.terrain3DMesh.receiveShadow = true;
    this.terrain3DMesh.morphTargetInfluences = [0];
    this.group.add(this.terrain3DMesh);

    // Warm wooden diorama map-table plinth underneath the quad sheet
    const plinthGeo = new THREE.BoxGeometry(MAP_SIZE + 1.2, 2.2, MAP_SIZE + 1.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x5c3e26,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    this.plinthMesh.position.y = -1.14;
    this.plinthMesh.receiveShadow = true;
    this.group.add(this.plinthMesh);

    // Build 3D flowing stream water ribbon
    this.buildStreamMesh(level);

    // Place Trailhead & Helipad 3D models
    this.trailheadObj = this.models.trailhead.clone();
    this.trailheadObj.position.set(level.trailhead.x, 0, level.trailhead.z);
    this.trailheadObj.rotation.y = Math.PI * 0.25;
    this.group.add(this.trailheadObj);

    this.helipadObj = this.models.helipad.clone();
    this.helipadObj.position.set(level.helipad.x, 0, level.helipad.z);
    this.group.add(this.helipadObj);

    // Scatter lush alpine pine trees & granite boulders (deterministic pseudo-random)
    this.buildProps(level);

    this.setExtrusion(this.extrusionT);
  }

  private buildStreamMesh(level: LevelConfig): void {
    if (level.streamPath.length < 2) return;
    const curvePts = level.streamPath.map((p) => new THREE.Vector3(p.x, 0, p.z));
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const samples = 56;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const baseY: number[] = [];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t).normalize();
      const perpX = -tan.z;
      const perpZ = tan.x;
      const st = distanceToStream(pt.x, pt.z, level.streamPath);
      const halfW = Math.max(0.55, st.width * 0.62);

      const e = level.getElevation(pt.x, pt.z);
      const y3d = elevationToWorldY(e, level.baseElevation) + 0.14;

      positions.push(pt.x - perpX * halfW, 0.05, pt.z - perpZ * halfW);
      positions.push(pt.x + perpX * halfW, 0.05, pt.z + perpZ * halfW);
      baseY.push(y3d, y3d);
      uvs.push(0, t * 8, 1, t * 8);

      if (i < samples) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    this.streamGeo = geo;
    this.streamBaseY = new Float32Array(baseY);
    this.streamMat = new THREE.MeshStandardMaterial({
      color: 0x2f94d1,
      emissive: 0x0e3959,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.12,
      transparent: true,
      opacity: 0.0,
    });
    this.streamMesh = new THREE.Mesh(geo, this.streamMat);
    this.streamMesh.receiveShadow = true;
    this.group.add(this.streamMesh);
  }

  private buildProps(level: LevelConfig): void {
    // Extract pine geometry/material from loaded GLB
    let pineGeo: THREE.BufferGeometry | null = null;
    let pineMat: THREE.Material | null = null;
    this.models.pine.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !pineGeo) {
        const g = obj.geometry.clone();
        g.scale(obj.scale.x, obj.scale.y, obj.scale.z);
        pineGeo = g;
        pineMat = obj.material as THREE.Material;
      }
    });

    let rockGeo: THREE.BufferGeometry | null = null;
    let rockMat: THREE.Material | null = null;
    this.models.boulder.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !rockGeo) {
        const g = obj.geometry.clone();
        g.scale(obj.scale.x, obj.scale.y, obj.scale.z);
        rockGeo = g;
        rockMat = obj.material as THREE.Material;
      }
    });

    this.pineData = [];
    this.boulderData = [];

    // Deterministic LCG
    let seed = level.id * 9301 + 49297;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 420; i++) {
      const x = (rand() - 0.5) * (MAP_SIZE - 2.6);
      const z = (rand() - 0.5) * (MAP_SIZE - 2.6);

      // Keep clear of trailhead, helipad, fords, and scenic overlooks
      if (Math.hypot(x - level.trailhead.x, z - level.trailhead.z) < 3.4) continue;
      if (Math.hypot(x - level.helipad.x, z - level.helipad.z) < 3.8) continue;
      if (level.fordZones.some((f) => Math.hypot(x - f.x, z - f.z) < f.radius + 1.0)) continue;
      if (level.scenicSpots.some((s) => Math.hypot(x - s.x, z - s.z) < s.radius + 0.6)) continue;

      const st = distanceToStream(x, z, level.streamPath);
      if (st.dist < st.width + 1.1) continue;

      const e = level.getElevation(x, z);
      const gx = (level.getElevation(x + 0.5, z) - level.getElevation(x - 0.5, z)) / (1.0 * METERS_PER_UNIT);
      const gz = (level.getElevation(x, z + 0.5) - level.getElevation(x, z - 0.5)) / (1.0 * METERS_PER_UNIT);
      const grade = Math.hypot(gx, gz) * 100;
      const elevY = elevationToWorldY(e, level.baseElevation);

      if (grade > 17.5) {
        if (this.boulderData.length < 48 && rand() < 0.45) {
          this.boulderData.push({
            x,
            z,
            elevY,
            scale: 0.65 + rand() * 0.65,
            rotY: rand() * Math.PI * 2,
          });
        }
      } else if (e < 268 && this.pineData.length < 210) {
        this.pineData.push({
          x,
          z,
          elevY,
          scale: 0.72 + rand() * 0.62,
          rotY: rand() * Math.PI * 2,
        });
      }
    }

    if (pineGeo && pineMat && this.pineData.length > 0) {
      this.pineInstanced = new THREE.InstancedMesh(pineGeo, pineMat, this.pineData.length);
      this.pineInstanced.castShadow = true;
      this.pineInstanced.receiveShadow = true;
      // Set subtle color variation before shader warmup
      const col = new THREE.Color();
      for (let i = 0; i < this.pineData.length; i++) {
        col.setHSL(0.32 + (rand() - 0.5) * 0.04, 0.34, 0.85 + (rand() - 0.5) * 0.16);
        this.pineInstanced.setColorAt(i, col);
      }
      if (this.pineInstanced.instanceColor) this.pineInstanced.instanceColor.needsUpdate = true;
      this.group.add(this.pineInstanced);
    }

    if (rockGeo && rockMat && this.boulderData.length > 0) {
      this.boulderInstanced = new THREE.InstancedMesh(rockGeo, rockMat, this.boulderData.length);
      this.boulderInstanced.castShadow = true;
      this.boulderInstanced.receiveShadow = true;
      this.group.add(this.boulderInstanced);
    }
  }

  getSurfaceY(x: number, z: number): number {
    if (!this.level) return 0;
    const e = this.level.getElevation(x, z);
    return elevationToWorldY(e, this.level.baseElevation) * this.extrusionT;
  }

  setExtrusion(t: number): void {
    this.extrusionT = Math.max(0, Math.min(1, t));
    if (this.terrainMesh && this.terrainMesh.morphTargetInfluences) {
      this.terrainMesh.morphTargetInfluences[0] = this.extrusionT;
    }
    if (this.terrain3DMesh && this.terrain3DMesh.morphTargetInfluences) {
      this.terrain3DMesh.morphTargetInfluences[0] = this.extrusionT;
    }
    if (this.terrainMat3D) {
      // Smoothly crossfade from warm parchment quad sheet (2D) to lush 3D alpine terrain (with contours!)
      this.terrainMat3D.opacity = Math.max(0, Math.min(0.88, (this.extrusionT - 0.08) / 0.72));
    }

    // Pop in 3D pines, rocks, trailhead, and helipad as extrusion rises
    const propScale = Math.max(0.001, Math.min(1, (this.extrusionT - 0.12) / 0.72));
    const showProps = this.extrusionT > 0.12;

    if (this.pineInstanced) {
      this.pineInstanced.visible = showProps;
      for (let i = 0; i < this.pineData.length; i++) {
        const p = this.pineData[i];
        this.dummy.position.set(p.x, p.elevY * this.extrusionT - 0.05, p.z);
        this.dummy.rotation.set(0, p.rotY, 0);
        this.dummy.scale.setScalar(p.scale * propScale);
        this.dummy.updateMatrix();
        this.pineInstanced.setMatrixAt(i, this.dummy.matrix);
      }
      this.pineInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.boulderInstanced) {
      this.boulderInstanced.visible = showProps;
      for (let i = 0; i < this.boulderData.length; i++) {
        const b = this.boulderData[i];
        this.dummy.position.set(b.x, b.elevY * this.extrusionT - 0.12, b.z);
        this.dummy.rotation.set(0, b.rotY, 0);
        this.dummy.scale.setScalar(b.scale * propScale);
        this.dummy.updateMatrix();
        this.boulderInstanced.setMatrixAt(i, this.dummy.matrix);
      }
      this.boulderInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.trailheadObj && this.level) {
      const ty = this.getSurfaceY(this.level.trailhead.x, this.level.trailhead.z);
      this.trailheadObj.position.y = ty;
      this.trailheadObj.scale.setScalar(propScale);
      this.trailheadObj.visible = showProps;
    }

    if (this.helipadObj && this.level) {
      const hy = this.getSurfaceY(this.level.helipad.x, this.level.helipad.z);
      this.helipadObj.position.y = hy;
      this.helipadObj.scale.setScalar(propScale);
      this.helipadObj.visible = showProps;
    }

    if (this.streamMesh && this.streamGeo && this.streamMat) {
      this.streamMat.opacity = Math.max(0, Math.min(0.84, (this.extrusionT - 0.15) / 0.65));
      this.streamMesh.visible = this.extrusionT > 0.15;
      const pos = this.streamGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.streamBaseY.length; i++) {
        pos.setY(i, this.streamBaseY[i] * this.extrusionT);
      }
      pos.needsUpdate = true;
    }
  }

  updateWater(dt: number, weather: WeatherMode): void {
    if (!this.streamGeo || !this.streamMat || !this.streamMesh?.visible) return;
    this.waterTime += dt * (weather === 'rain' ? 2.4 : 1.0);
    const floodLift = weather === 'rain' ? 0.34 * this.extrusionT : 0.0;
    const pos = this.streamGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.streamBaseY.length; i++) {
      const ripple = Math.sin(this.waterTime * 3.5 + i * 0.45) * 0.04;
      pos.setY(i, this.streamBaseY[i] * this.extrusionT + floodLift + ripple);
    }
    pos.needsUpdate = true;
    this.streamMat.color.setHex(weather === 'rain' ? 0x266b96 : 0x2f94d1);
  }

  getExtrusion(): number {
    return this.extrusionT;
  }

  disposeLevel(): void {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.terrainMat2D?.map?.dispose();
    this.terrainMat2D?.dispose();
    this.terrainMat3D?.map?.dispose();
    this.terrainMat3D?.dispose();
    this.terrainMesh?.geometry.dispose();
    this.plinthMesh?.geometry.dispose();
    (this.plinthMesh?.material as THREE.Material | undefined)?.dispose();
    this.streamGeo?.dispose();
    this.streamMat?.dispose();
    this.pineInstanced?.geometry.dispose();
    this.boulderInstanced?.geometry.dispose();

    this.terrainMesh = null;
    this.terrain3DMesh = null;
    this.terrainMat2D = null;
    this.terrainMat3D = null;
    this.plinthMesh = null;
    this.streamMesh = null;
    this.streamGeo = null;
    this.streamMat = null;
    this.pineInstanced = null;
    this.boulderInstanced = null;
    this.trailheadObj = null;
    this.helipadObj = null;
  }
}

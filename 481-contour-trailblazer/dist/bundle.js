// src/main.ts
import * as THREE5 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ../opt/pillowfort/web-kit/platform.ts
var HOST_STORAGE_TIMEOUT_MS = 2e3;
var timedOutStorages = /* @__PURE__ */ new WeakSet();
function getPillowfort() {
  return globalThis.pillowfort;
}
function callHostStorage(storage, fn) {
  if (timedOutStorages.has(storage)) {
    return Promise.reject(new Error("Host storage timed out"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      timedOutStorages.add(storage);
      console.warn(
        "[web-kit] host storage timed out; falling back to localStorage for this session."
      );
      reject(new Error("Host storage timed out"));
    }, HOST_STORAGE_TIMEOUT_MS);
    Promise.resolve().then(fn).then(
      (value) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    );
  });
}
function readLocalStorage(key, defaultValue) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === void 0) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (value === void 0) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const serialized = JSON.stringify(value);
    if (serialized !== void 0) {
      globalThis.localStorage?.setItem(key, serialized);
    }
  } catch {
  }
}
async function loadState(key, defaultValue) {
  const storage = getPillowfort()?.storage;
  if (storage?.get) {
    try {
      const value = await callHostStorage(
        storage,
        () => storage.get(key, defaultValue)
      );
      return value === null || value === void 0 ? defaultValue : value;
    } catch {
    }
  }
  return readLocalStorage(key, defaultValue);
}
async function saveState(key, value) {
  const storage = getPillowfort()?.storage;
  if (storage?.set) {
    try {
      return await callHostStorage(storage, () => storage.set(key, value));
    } catch {
    }
  }
  writeLocalStorage(key, value);
  return value;
}
function mirrorAutoSaveToLocalStorage(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    writeLocalStorage(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) {
      if (v !== void 0) writeLocalStorage(k, v);
    }
  }
}
async function persistAutoSaveResult(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    await saveState(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    await Promise.all(
      Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
    );
  }
}
function registerAutoSave(callback, options = {}) {
  const storage = getPillowfort()?.storage;
  if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
    return storage.onAutoSave(async (reason) => {
      const data = await callback(reason);
      if (timedOutStorages.has(storage)) {
        await persistAutoSaveResult(data, options);
        return void 0;
      }
      mirrorAutoSaveToLocalStorage(data, options);
      return data;
    }, options);
  }
  let disposed = false;
  const run = async (reason) => {
    if (disposed) return;
    try {
      const data = await callback(reason);
      await persistAutoSaveResult(data, options);
    } catch (error) {
      console.error("[web-kit] auto-save:", error);
    }
  };
  const abort = new AbortController();
  const listenerOpts = { signal: abort.signal };
  const doc = globalThis.document;
  const win = globalThis.window;
  doc?.addEventListener(
    "visibilitychange",
    () => {
      if (doc?.visibilityState === "hidden") void run("visibilitychange");
    },
    listenerOpts
  );
  win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
  const rawInterval = options.intervalMs ?? 1e4;
  let timer = null;
  if (Number.isFinite(rawInterval) && rawInterval > 0) {
    const clampedMs = Math.max(1e3, rawInterval);
    timer = setInterval(() => void run("interval"), clampedMs);
  }
  return () => {
    disposed = true;
    abort.abort();
    if (timer !== null) clearInterval(timer);
  };
}

// src/levels.ts
var MAP_SIZE = 40;
var HALF_MAP = MAP_SIZE / 2;
var METERS_PER_UNIT = 32;
var ELEV_SCALE_Y = 0.068;
function gauss(x, z, cx, cz, rx, rz, h) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return h * Math.exp(-(dx * dx + dz * dz));
}
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
function distanceToStream(x, z, streamPath) {
  if (streamPath.length < 2) {
    return { dist: 999, width: 0, deep: false, closestX: x, closestZ: z };
  }
  let bestDist = 999;
  let bestWidth = 0;
  let bestDeep = false;
  let bestX = x;
  let bestZ = z;
  for (let i = 0; i < streamPath.length - 1; i++) {
    const a = streamPath[i];
    const b = streamPath[i + 1];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const lenSq = vx * vx + vz * vz;
    let t = 0;
    if (lenSq > 1e-6) {
      t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / lenSq));
    }
    const px = a.x + vx * t;
    const pz = a.z + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestWidth = a.width + (b.width - a.width) * t;
      bestDeep = t < 0.5 ? a.deep : b.deep;
      bestX = px;
      bestZ = pz;
    }
  }
  return { dist: bestDist, width: bestWidth, deep: bestDeep, closestX: bestX, closestZ: bestZ };
}
var level1Stream = [
  { x: 16.5, z: -15, width: 0.7, deep: false },
  { x: 14, z: -6, width: 0.9, deep: false },
  { x: 12.2, z: 3.5, width: 1.1, deep: false },
  { x: 11, z: 12, width: 1.25, deep: false },
  { x: 13.5, z: 19.5, width: 1.4, deep: false }
];
var LEVEL_1 = {
  id: 1,
  name: "Pine Ridge Switchbacks",
  subtitle: "Sector 01 \u2022 Ridge & Escarpment",
  brief: "Plot an accessible trail (\u226415% grade) from the Trailhead to the Summit Helipad. Avoid the sheer central cliff!",
  hint: "Tightly packed contour lines mark a sheer cliff. Wind across contours in switchbacks to keep slope gentle.",
  maxGrade: 15,
  budgetMeters: 1550,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 112,
  trailhead: { x: -13.5, z: 12.5 },
  helipad: { x: 4.5, z: -10.5 },
  fordZones: [],
  scenicSpots: [
    { x: -10, z: -6, radius: 2.8, label: "West Overlook" }
  ],
  labels: [
    { x: 5, z: -14.8, text: "PINE SUMMIT", subtext: "252m", kind: "peak" },
    { x: -3.2, z: 1.5, text: "SHEER ESCARPMENT", subtext: "Tight Contours", kind: "cliff" },
    { x: 13.5, z: 6, text: "EAST CREEK", subtext: "V-Valley", kind: "valley" }
  ],
  streamPath: level1Stream,
  getElevation(x, z) {
    let h = 104;
    h += smoothstep(16, -15, z) * 28;
    h += gauss(x, z, 4.5, -11.5, 12.2, 10.2, 82);
    h += gauss(x, z, -10.5, -5.5, 10.5, 10.5, 24);
    const cliffAxis = (x + 2.5) * 0.65 - (z - 1.5) * 0.76;
    const cliffMask = Math.exp(-Math.pow((x + 2.5) / 7.2, 2) - Math.pow((z - 1.5) / 5.5, 2));
    h += smoothstep(-1.1, 1.1, cliffAxis) * 68 * cliffMask;
    const st = distanceToStream(x, z, level1Stream);
    h -= 24 * Math.exp(-(st.dist * st.dist) / 14);
    h += 2 * Math.sin(x * 0.24) * Math.cos(z * 0.22);
    return Math.max(96, h);
  }
};
var level2Stream = [
  { x: -16, z: -18.5, width: 0.9, deep: false },
  { x: -9.5, z: -11, width: 1.15, deep: false },
  { x: -3, z: -3, width: 1.4, deep: true },
  { x: 2.5, z: 4.5, width: 1.55, deep: true },
  { x: 7.5, z: 12, width: 1.7, deep: true },
  { x: 11.5, z: 19.5, width: 1.85, deep: true }
];
var LEVEL_2 = {
  id: 2,
  name: "Cedar Creek Gorge",
  subtitle: "Sector 02 \u2022 V-Valley & Bridge Crossing",
  brief: "Cross Cedar Creek at a marked shallow Ford Zone (auto-builds a timber bridge), then climb to the East Ridge Helipad.",
  hint: "Contour V-shapes point upstream! Cross the creek at a shallow Ford Zone to avoid swift deep currents.",
  maxGrade: 15,
  budgetMeters: 1750,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 118,
  trailhead: { x: -13.5, z: 13.5 },
  helipad: { x: 12.5, z: -11.5 },
  fordZones: [
    { x: -7.5, z: -8.5, radius: 2.8, label: "Upper Ford" },
    { x: 1, z: 2.4, radius: 2.6, label: "Lower Ford" }
  ],
  scenicSpots: [
    { x: -11.5, z: -2, radius: 2.7, label: "Canyon Overlook" }
  ],
  labels: [
    { x: 12.5, z: -15.5, text: "CEDAR PEAK", subtext: "278m", kind: "peak" },
    { x: 10.5, z: 1.5, text: "GORGE WALL", subtext: "Sheer Cliff", kind: "cliff" },
    { x: -2.5, z: -2.5, text: "CEDAR CREEK", subtext: "V Points Upstream", kind: "valley" }
  ],
  streamPath: level2Stream,
  getElevation(x, z) {
    let h = 112;
    h += smoothstep(18, -18, z) * 54;
    h += gauss(x, z, 12.5, -11.5, 10.8, 9.8, 94);
    h += gauss(x, z, -12.5, -4, 9.8, 11.2, 58);
    const cliffStep = smoothstep(5.5, 8.8, x) * Math.exp(-Math.pow((z - 1.5) / 6.5, 2));
    h += cliffStep * 68;
    const st = distanceToStream(x, z, level2Stream);
    const vNotch = 44 * Math.exp(-st.dist / 4.4);
    h -= vNotch;
    h += 2 * Math.cos(x * 0.22 + z * 0.18);
    return Math.max(95, h);
  }
};
var level3Stream = [
  { x: -19, z: 12.5, width: 1.2, deep: false },
  { x: -9, z: 10.5, width: 1.45, deep: true },
  { x: 0.5, z: 12, width: 1.65, deep: true },
  { x: 10.5, z: 13.5, width: 1.8, deep: true },
  { x: 19.5, z: 15, width: 1.9, deep: true }
];
var LEVEL_3 = {
  id: 3,
  name: "Twin Peaks Storm Pass",
  subtitle: "Sector 03 \u2022 Saddle Pass & Weather Shift",
  brief: "Thread the mountain saddle between Twin Peaks to the Summit Helipad. A spring storm will hit mid-hike\u2014stay above the 128m flood line!",
  hint: "Concentric loops mark Twin Peaks; the hourglass contour between them is a Saddle Pass. Avoid low valley floors (<128m) in rain!",
  maxGrade: 14,
  budgetMeters: 1950,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 128,
  autoStormAtProgress: 0.36,
  trailhead: { x: -14.5, z: 6 },
  helipad: { x: 13.5, z: -12 },
  fordZones: [
    { x: -10.5, z: 10.8, radius: 2.5, label: "Basin Bridge" }
  ],
  scenicSpots: [
    { x: 0, z: -3.5, radius: 3, label: "Saddle Lookout" }
  ],
  labels: [
    { x: -8.5, z: -12, text: "WEST PEAK", subtext: "318m", kind: "peak" },
    { x: 13.5, z: -15.5, text: "EAST SUMMIT", subtext: "304m", kind: "peak" },
    { x: 0, z: -4, text: "STORM SADDLE", subtext: "Pass ~215m", kind: "saddle" },
    { x: 2, z: 12.2, text: "FLOOD BASIN", subtext: "Washout <128m", kind: "valley" }
  ],
  streamPath: level3Stream,
  getElevation(x, z) {
    let h = 114;
    h += smoothstep(14, -14, z) * 52;
    h += gauss(x, z, -8.5, -11.5, 8.2, 7.6, 146);
    h += gauss(x, z, 13, -11.5, 9.2, 8.2, 132);
    h += gauss(x, z, 1.5, -5, 9, 6.5, 48);
    const seCliff = smoothstep(4.5, 8.5, x) * Math.exp(-Math.pow((z - 3.5) / 4.8, 2));
    h += seCliff * 56;
    const st = distanceToStream(x, z, level3Stream);
    h -= 32 * Math.exp(-st.dist / 3.8);
    h += 2 * Math.sin(x * 0.25) * Math.cos(z * 0.25);
    return Math.max(96, h);
  }
};
var LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3];
function getLevelById(id) {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
function elevationToWorldY(elevationMeters, baseElevation) {
  return Math.max(0, (elevationMeters - baseElevation) * ELEV_SCALE_Y);
}

// src/terrain.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
function normalizeModel(scene, targetHeight) {
  const wrapper = new THREE.Group();
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scale = size.y > 1e-4 ? targetHeight / size.y : 1;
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
async function loadAllModels() {
  const loader = new GLTFLoader();
  const load = (url) => new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), void 0, reject);
  });
  const [pine, hiker, helipad, trailhead, bridge, boulder] = await Promise.all([
    load("assets/models/pine_tree.glb"),
    load("assets/models/hiker.glb"),
    load("assets/models/helipad.glb"),
    load("assets/models/trailhead.glb"),
    load("assets/models/bridge.glb"),
    load("assets/models/boulder.glb")
  ]);
  return {
    pine: normalizeModel(pine, 2.2),
    hiker: normalizeModel(hiker, 1.35),
    helipad: normalizeModel(helipad, 1.5),
    trailhead: normalizeModel(trailhead, 2.1),
    bridge: normalizeModel(bridge, 0.9),
    boulder: normalizeModel(boulder, 1)
  };
}
function buildTopoTexture(level, mode) {
  const size = mode === "2d" ? 2048 : 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gridN = 160;
  const elev = new Float32Array((gridN + 1) * (gridN + 1));
  const slope = new Float32Array((gridN + 1) * (gridN + 1));
  const idx = (ix, iz) => iz * (gridN + 1) + ix;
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
      slope[idx(ix, iz)] = Math.hypot(gx, gz) * 100;
    }
  }
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  for (let py = 0; py < size; py++) {
    const fz = py / (size - 1) * gridN;
    const iz0 = Math.min(gridN - 1, Math.floor(fz));
    const tz = fz - iz0;
    for (let px = 0; px < size; px++) {
      const fx = px / (size - 1) * gridN;
      const ix0 = Math.min(gridN - 1, Math.floor(fx));
      const tx = fx - ix0;
      const e00 = elev[idx(ix0, iz0)];
      const e10 = elev[idx(ix0 + 1, iz0)];
      const e01 = elev[idx(ix0, iz0 + 1)];
      const e11 = elev[idx(ix0 + 1, iz0 + 1)];
      const e = (e00 * (1 - tx) + e10 * tx) * (1 - tz) + (e01 * (1 - tx) + e11 * tx) * tz;
      const s00 = slope[idx(ix0, iz0)];
      const s10 = slope[idx(ix0 + 1, iz0)];
      const s01 = slope[idx(ix0, iz0 + 1)];
      const s11 = slope[idx(ix0 + 1, iz0 + 1)];
      const sl = (s00 * (1 - tx) + s10 * tx) * (1 - tz) + (s01 * (1 - tx) + s11 * tx) * tz;
      const hNorm = Math.max(0, Math.min(1, (e - level.baseElevation) / 220));
      let r;
      let g;
      let b;
      if (mode === "2d") {
        const band = Math.floor((e - level.baseElevation) / 30) * 0.04;
        r = 244 - hNorm * 18 - band * 8;
        g = 236 - hNorm * 24 - band * 6;
        b = 214 - hNorm * 32;
        if (sl < 14 && e > level.floodElevation && e < 245) {
          r -= 12;
          g -= 2;
          b -= 12;
        }
        if (sl > 16.5) {
          const cliffT = Math.min(1, (sl - 16.5) / 14);
          r = r * (1 - cliffT * 0.25) + 178 * (cliffT * 0.25);
          g = g * (1 - cliffT * 0.28) + 148 * (cliffT * 0.28);
          b = b * (1 - cliffT * 0.28) + 128 * (cliffT * 0.28);
        }
        const grain = ((px * 37 + py * 17 ^ px * 13) & 7) - 3.5;
        r += grain * 0.7;
        g += grain * 0.7;
        b += grain * 0.6;
      } else {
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
  const worldToPx = (wx, wz) => [
    (wx + HALF_MAP) / MAP_SIZE * size,
    (wz + HALF_MAP) / MAP_SIZE * size
  ];
  if (mode === "2d") {
    ctx.strokeStyle = "rgba(115, 92, 66, 0.16)";
    ctx.lineWidth = 1.5;
    const gridCount = 8;
    for (let i = 1; i < gridCount; i++) {
      const pos = i / gridCount * size;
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
  if (level.streamPath.length >= 2) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    level.streamPath.forEach((pt, i) => {
      const [px, py] = worldToPx(pt.x, pt.z);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = mode === "2d" ? "rgba(92, 162, 206, 0.32)" : "rgba(54, 118, 152, 0.45)";
    ctx.lineWidth = size / 2048 * 78;
    ctx.stroke();
    ctx.strokeStyle = mode === "2d" ? "#3a8ec4" : "#2f7eb3";
    ctx.lineWidth = size / 2048 * 38;
    ctx.stroke();
    ctx.strokeStyle = mode === "2d" ? "rgba(218, 242, 255, 0.72)" : "rgba(175, 224, 248, 0.55)";
    ctx.lineWidth = size / 2048 * 8;
    ctx.stroke();
    ctx.restore();
  }
  const startElev = Math.ceil(minE / level.contourInterval) * level.contourInterval;
  const endElev = Math.floor(maxE / level.contourInterval) * level.contourInterval;
  const scaleFactor = size / 2048;
  const labelCandidates = [];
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
        const interp = (a, b) => {
          const d = b - a;
          return Math.abs(d) < 1e-6 ? 0.5 : (levelE - a) / d;
        };
        const x0 = ix / gridN * size;
        const y0 = iz / gridN * size;
        const cell = size / gridN;
        const top = [x0 + interp(v0, v1) * cell, y0];
        const right = [x0 + cell, y0 + interp(v1, v2) * cell];
        const bottom = [x0 + interp(v3, v2) * cell, y0 + cell];
        const left = [x0, y0 + interp(v0, v3) * cell];
        const pairs = [];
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
          if (mode === "2d" && isIndex && segCount % 52 === 22) {
            const mx = (pA[0] + pB[0]) * 0.5;
            const my = (pA[1] + pB[1]) * 0.5;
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
    if (mode === "2d") {
      if (isIndex) {
        ctx.strokeStyle = "#6f4222";
        ctx.lineWidth = 3.4 * scaleFactor;
      } else if (isFloodLine && level.id === 3) {
        ctx.strokeStyle = "rgba(42, 118, 178, 0.72)";
        ctx.lineWidth = 2.4 * scaleFactor;
      } else {
        ctx.strokeStyle = "rgba(138, 92, 52, 0.55)";
        ctx.lineWidth = 1.65 * scaleFactor;
      }
    } else {
      ctx.strokeStyle = isIndex ? "rgba(246, 236, 208, 0.42)" : "rgba(246, 236, 208, 0.16)";
      ctx.lineWidth = (isIndex ? 2.4 : 1.1) * scaleFactor;
    }
    ctx.stroke();
  }
  if (mode === "2d") {
    const placed = [];
    ctx.font = `700 ${Math.round(26 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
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
      ctx.fillStyle = "rgba(244, 235, 214, 0.92)";
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = "#5c3317";
      ctx.fillText(c.text, 0, 1);
      ctx.restore();
    }
    for (const ford of level.fordZones) {
      const [fx, fy] = worldToPx(ford.x, ford.z);
      const rPx = ford.radius / MAP_SIZE * size;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([12 * scaleFactor, 8 * scaleFactor]);
      ctx.arc(fx, fy, rPx, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(227, 179, 65, 0.24)";
      ctx.fill();
      ctx.lineWidth = 4 * scaleFactor;
      ctx.strokeStyle = "#9c5a14";
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
      ctx.fillStyle = "#5c3310";
      ctx.textAlign = "center";
      ctx.fillText("FORD / BRIDGE", fx, fy - rPx - 14 * scaleFactor);
      ctx.restore();
    }
    for (const spot of level.scenicSpots) {
      const [sx, sy] = worldToPx(spot.x, spot.z);
      const rPx = spot.radius / MAP_SIZE * size;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8 * scaleFactor, 8 * scaleFactor]);
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(46, 138, 78, 0.16)";
      ctx.fill();
      ctx.lineWidth = 3 * scaleFactor;
      ctx.strokeStyle = "#2d7a47";
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.round(22 * scaleFactor)}px "SpaceMono", monospace`;
      ctx.fillStyle = "#1f5e36";
      ctx.textAlign = "center";
      ctx.fillText(`\u2605 ${spot.label.toUpperCase()}`, sx, sy - rPx - 12 * scaleFactor);
      ctx.restore();
    }
    for (const lbl of level.labels) {
      const [lx, ly] = worldToPx(lbl.x, lbl.z);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${Math.round(28 * scaleFactor)}px "Spectral", Georgia, serif`;
      const textW = ctx.measureText(lbl.text).width + 26 * scaleFactor;
      const boxH = lbl.subtext ? 58 * scaleFactor : 38 * scaleFactor;
      ctx.fillStyle = lbl.kind === "cliff" ? "rgba(168, 42, 34, 0.88)" : lbl.kind === "valley" ? "rgba(34, 102, 148, 0.88)" : "rgba(46, 58, 42, 0.86)";
      ctx.beginPath();
      ctx.roundRect(lx - textW / 2, ly - boxH / 2, textW, boxH, 8 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = "#faf5e8";
      ctx.fillText(lbl.text, lx, lbl.subtext ? ly - 10 * scaleFactor : ly);
      if (lbl.subtext) {
        ctx.font = `700 ${Math.round(20 * scaleFactor)}px "SpaceMono", monospace`;
        ctx.fillStyle = "#f2dfb8";
        ctx.fillText(lbl.subtext, lx, ly + 15 * scaleFactor);
      }
      ctx.restore();
    }
    const [tx, ty] = worldToPx(level.trailhead.x, level.trailhead.z);
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx, ty, 34 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = "#2d7a47";
    ctx.fill();
    ctx.lineWidth = 6 * scaleFactor;
    ctx.strokeStyle = "#faf4e6";
    ctx.stroke();
    ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("T", tx, ty + 1);
    ctx.fillStyle = "#1f5e36";
    ctx.fillText("TRAILHEAD", tx, ty + 54 * scaleFactor);
    ctx.restore();
    const [hx, hy] = worldToPx(level.helipad.x, level.helipad.z);
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx, hy, 42 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = "#363a3d";
    ctx.fill();
    ctx.lineWidth = 7 * scaleFactor;
    ctx.strokeStyle = "#f2c329";
    ctx.stroke();
    ctx.font = `700 ${Math.round(44 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = "#f2c329";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("H", hx, hy + 2);
    ctx.font = `700 ${Math.round(24 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = "#3d2814";
    ctx.fillText("HELIPAD", hx, hy + 60 * scaleFactor);
    ctx.restore();
    ctx.strokeStyle = "#6f4b2a";
    ctx.lineWidth = 10 * scaleFactor;
    ctx.strokeRect(14 * scaleFactor, 14 * scaleFactor, size - 28 * scaleFactor, size - 28 * scaleFactor);
    ctx.lineWidth = 3 * scaleFactor;
    ctx.strokeRect(28 * scaleFactor, 28 * scaleFactor, size - 56 * scaleFactor, size - 56 * scaleFactor);
    const cx = 115 * scaleFactor;
    const cy = 115 * scaleFactor;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "rgba(244, 235, 214, 0.88)";
    ctx.beginPath();
    ctx.arc(0, 0, 56 * scaleFactor, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6f4b2a";
    ctx.lineWidth = 3 * scaleFactor;
    ctx.stroke();
    ctx.fillStyle = "#b03624";
    ctx.beginPath();
    ctx.moveTo(0, -40 * scaleFactor);
    ctx.lineTo(12 * scaleFactor, 0);
    ctx.lineTo(0, -10 * scaleFactor);
    ctx.lineTo(-12 * scaleFactor, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5c3d22";
    ctx.beginPath();
    ctx.moveTo(0, 40 * scaleFactor);
    ctx.lineTo(12 * scaleFactor, 0);
    ctx.lineTo(0, 10 * scaleFactor);
    ctx.lineTo(-12 * scaleFactor, 0);
    ctx.closePath();
    ctx.fill();
    ctx.font = `700 ${Math.round(22 * scaleFactor)}px "SpaceMono", monospace`;
    ctx.fillStyle = "#5c3317";
    ctx.textAlign = "center";
    ctx.fillText("N", 0, -44 * scaleFactor);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
var TerrainManager = class {
  group = new THREE.Group();
  terrainMesh = null;
  terrainMat2D = null;
  terrainMat3D = null;
  terrain3DMesh = null;
  plinthMesh = null;
  streamMesh = null;
  streamGeo = null;
  streamBaseY = new Float32Array(0);
  streamMat = null;
  pineInstanced = null;
  pineData = [];
  boulderInstanced = null;
  boulderData = [];
  trailheadObj = null;
  helipadObj = null;
  level = null;
  extrusionT = 0;
  waterTime = 0;
  models;
  dummy = new THREE.Object3D();
  constructor(models) {
    this.models = models;
  }
  buildLevel(level) {
    this.disposeLevel();
    this.level = level;
    const segs = 128;
    const geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const count = pos.count;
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
    const tmpGeo = geo.clone();
    tmpGeo.setAttribute("position", new THREE.BufferAttribute(targetPositions.slice(), 3));
    tmpGeo.computeVertexNormals();
    const targetNormals = tmpGeo.attributes.normal.array.slice();
    tmpGeo.dispose();
    geo.morphAttributes.position = [new THREE.BufferAttribute(targetPositions, 3)];
    geo.morphAttributes.normal = [new THREE.BufferAttribute(targetNormals, 3)];
    geo.morphTargetsRelative = false;
    const tex2D = buildTopoTexture(level, "2d");
    const tex3D = buildTopoTexture(level, "3d");
    this.terrainMat2D = new THREE.MeshStandardMaterial({
      map: tex2D,
      roughness: 0.92,
      metalness: 0
    });
    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat2D);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.terrainMesh.morphTargetInfluences = [0];
    this.group.add(this.terrainMesh);
    this.terrainMat3D = new THREE.MeshStandardMaterial({
      map: tex3D,
      roughness: 0.88,
      metalness: 0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    this.terrain3DMesh = new THREE.Mesh(geo, this.terrainMat3D);
    this.terrain3DMesh.receiveShadow = true;
    this.terrain3DMesh.morphTargetInfluences = [0];
    this.group.add(this.terrain3DMesh);
    const plinthGeo = new THREE.BoxGeometry(MAP_SIZE + 1.2, 2.2, MAP_SIZE + 1.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 6045222,
      roughness: 0.86,
      metalness: 0.04
    });
    this.plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    this.plinthMesh.position.y = -1.14;
    this.plinthMesh.receiveShadow = true;
    this.group.add(this.plinthMesh);
    this.buildStreamMesh(level);
    this.trailheadObj = this.models.trailhead.clone();
    this.trailheadObj.position.set(level.trailhead.x, 0, level.trailhead.z);
    this.trailheadObj.rotation.y = Math.PI * 0.25;
    this.group.add(this.trailheadObj);
    this.helipadObj = this.models.helipad.clone();
    this.helipadObj.position.set(level.helipad.x, 0, level.helipad.z);
    this.group.add(this.helipadObj);
    this.buildProps(level);
    this.setExtrusion(this.extrusionT);
  }
  buildStreamMesh(level) {
    if (level.streamPath.length < 2) return;
    const curvePts = level.streamPath.map((p) => new THREE.Vector3(p.x, 0, p.z));
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const samples = 56;
    const positions = [];
    const uvs = [];
    const indices = [];
    const baseY = [];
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
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.streamGeo = geo;
    this.streamBaseY = new Float32Array(baseY);
    this.streamMat = new THREE.MeshStandardMaterial({
      color: 3118289,
      emissive: 932185,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.12,
      transparent: true,
      opacity: 0
    });
    this.streamMesh = new THREE.Mesh(geo, this.streamMat);
    this.streamMesh.receiveShadow = true;
    this.group.add(this.streamMesh);
  }
  buildProps(level) {
    let pineGeo = null;
    let pineMat = null;
    this.models.pine.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !pineGeo) {
        const g = obj.geometry.clone();
        g.scale(obj.scale.x, obj.scale.y, obj.scale.z);
        pineGeo = g;
        pineMat = obj.material;
      }
    });
    let rockGeo = null;
    let rockMat = null;
    this.models.boulder.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !rockGeo) {
        const g = obj.geometry.clone();
        g.scale(obj.scale.x, obj.scale.y, obj.scale.z);
        rockGeo = g;
        rockMat = obj.material;
      }
    });
    this.pineData = [];
    this.boulderData = [];
    let seed = level.id * 9301 + 49297;
    const rand = () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 420; i++) {
      const x = (rand() - 0.5) * (MAP_SIZE - 2.6);
      const z = (rand() - 0.5) * (MAP_SIZE - 2.6);
      if (Math.hypot(x - level.trailhead.x, z - level.trailhead.z) < 3.4) continue;
      if (Math.hypot(x - level.helipad.x, z - level.helipad.z) < 3.8) continue;
      if (level.fordZones.some((f) => Math.hypot(x - f.x, z - f.z) < f.radius + 1)) continue;
      if (level.scenicSpots.some((s) => Math.hypot(x - s.x, z - s.z) < s.radius + 0.6)) continue;
      const st = distanceToStream(x, z, level.streamPath);
      if (st.dist < st.width + 1.1) continue;
      const e = level.getElevation(x, z);
      const gx = (level.getElevation(x + 0.5, z) - level.getElevation(x - 0.5, z)) / (1 * METERS_PER_UNIT);
      const gz = (level.getElevation(x, z + 0.5) - level.getElevation(x, z - 0.5)) / (1 * METERS_PER_UNIT);
      const grade = Math.hypot(gx, gz) * 100;
      const elevY = elevationToWorldY(e, level.baseElevation);
      if (grade > 17.5) {
        if (this.boulderData.length < 48 && rand() < 0.45) {
          this.boulderData.push({
            x,
            z,
            elevY,
            scale: 0.65 + rand() * 0.65,
            rotY: rand() * Math.PI * 2
          });
        }
      } else if (e < 268 && this.pineData.length < 210) {
        this.pineData.push({
          x,
          z,
          elevY,
          scale: 0.72 + rand() * 0.62,
          rotY: rand() * Math.PI * 2
        });
      }
    }
    if (pineGeo && pineMat && this.pineData.length > 0) {
      this.pineInstanced = new THREE.InstancedMesh(pineGeo, pineMat, this.pineData.length);
      this.pineInstanced.castShadow = true;
      this.pineInstanced.receiveShadow = true;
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
  getSurfaceY(x, z) {
    if (!this.level) return 0;
    const e = this.level.getElevation(x, z);
    return elevationToWorldY(e, this.level.baseElevation) * this.extrusionT;
  }
  setExtrusion(t) {
    this.extrusionT = Math.max(0, Math.min(1, t));
    if (this.terrainMesh && this.terrainMesh.morphTargetInfluences) {
      this.terrainMesh.morphTargetInfluences[0] = this.extrusionT;
    }
    if (this.terrain3DMesh && this.terrain3DMesh.morphTargetInfluences) {
      this.terrain3DMesh.morphTargetInfluences[0] = this.extrusionT;
    }
    if (this.terrainMat3D) {
      this.terrainMat3D.opacity = Math.max(0, Math.min(0.88, (this.extrusionT - 0.08) / 0.72));
    }
    const propScale = Math.max(1e-3, Math.min(1, (this.extrusionT - 0.12) / 0.72));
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
      const pos = this.streamGeo.attributes.position;
      for (let i = 0; i < this.streamBaseY.length; i++) {
        pos.setY(i, this.streamBaseY[i] * this.extrusionT);
      }
      pos.needsUpdate = true;
    }
  }
  updateWater(dt, weather) {
    if (!this.streamGeo || !this.streamMat || !this.streamMesh?.visible) return;
    this.waterTime += dt * (weather === "rain" ? 2.4 : 1);
    const floodLift = weather === "rain" ? 0.34 * this.extrusionT : 0;
    const pos = this.streamGeo.attributes.position;
    for (let i = 0; i < this.streamBaseY.length; i++) {
      const ripple = Math.sin(this.waterTime * 3.5 + i * 0.45) * 0.04;
      pos.setY(i, this.streamBaseY[i] * this.extrusionT + floodLift + ripple);
    }
    pos.needsUpdate = true;
    this.streamMat.color.setHex(weather === "rain" ? 2517910 : 3118289);
  }
  getExtrusion() {
    return this.extrusionT;
  }
  disposeLevel() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.terrainMat2D?.map?.dispose();
    this.terrainMat2D?.dispose();
    this.terrainMat3D?.map?.dispose();
    this.terrainMat3D?.dispose();
    this.terrainMesh?.geometry.dispose();
    this.plinthMesh?.geometry.dispose();
    this.plinthMesh?.material?.dispose();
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
};

// src/trail.ts
import * as THREE2 from "three";
var STATUS_COLORS = {
  accessible: 2984526,
  steep: 14254616,
  cliff: 13183530,
  hazard: 1667522
};
var TrailManager = class {
  group = new THREE2.Group();
  waypoints = [];
  segments = [];
  level;
  models;
  extrusionT = 0;
  segmentMeshes = [];
  pinMeshes = [];
  bridgeMeshes = [];
  previewLine;
  previewMat;
  previewDot;
  pinGeo = new THREE2.SphereGeometry(0.32, 12, 10);
  pinMat = new THREE2.MeshStandardMaterial({
    color: 16446694,
    emissive: 3876884,
    emissiveIntensity: 0.25,
    roughness: 0.4
  });
  constructor(level, models) {
    this.level = level;
    this.models = models;
    this.previewMat = new THREE2.LineBasicMaterial({ color: 2984526 });
    const pGeo = new THREE2.BufferGeometry().setFromPoints([
      new THREE2.Vector3(),
      new THREE2.Vector3()
    ]);
    this.previewLine = new THREE2.Line(pGeo, this.previewMat);
    this.previewLine.visible = false;
    this.group.add(this.previewLine);
    this.previewDot = new THREE2.Mesh(
      new THREE2.RingGeometry(0.28, 0.52, 20),
      new THREE2.MeshBasicMaterial({
        color: 2984526,
        side: THREE2.DoubleSide
      })
    );
    this.previewDot.rotation.x = -Math.PI / 2;
    this.previewDot.visible = false;
    this.group.add(this.previewDot);
    this.resetForLevel(level);
  }
  resetForLevel(level) {
    this.level = level;
    this.clearVisuals();
    const th = level.trailhead;
    this.waypoints = [
      {
        x: th.x,
        z: th.z,
        elevation: level.getElevation(th.x, th.z),
        isTrailhead: true
      }
    ];
    this.segments = [];
    this.previewLine.visible = false;
    this.previewDot.visible = false;
    this.rebuildVisuals();
  }
  evaluateSegment(from, to) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const distUnits = Math.hypot(dx, dz);
    const lengthMeters = distUnits * METERS_PER_UNIT;
    const samples = Math.max(8, Math.ceil(distUnits * 3.5));
    let maxLocalGrade = 0;
    let totalAbsElev = 0;
    let crossesStream = false;
    let hasBridge = false;
    let bridgePos;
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
        const g = Math.abs(se - prevE) / stepM * 100;
        if (g > maxLocalGrade) maxLocalGrade = g;
        totalAbsElev += Math.abs(se - prevE);
      }
      if (se < this.level.floodElevation) {
        lowWashoutRisk = true;
      }
      const st = distanceToStream(sx, sz, this.level.streamPath);
      if (st.dist < st.width * 0.72) {
        crossesStream = true;
        const inFord = this.level.fordZones.some(
          (f) => Math.hypot(sx - f.x, sz - f.z) <= f.radius + 0.65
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
    const avgGrade = lengthMeters > 0.5 ? totalAbsElev / lengthMeters * 100 : 0;
    const effectiveGrade = Math.max(avgGrade, maxLocalGrade * 0.92);
    let status = "accessible";
    let failureReason;
    if (effectiveGrade > this.level.maxGrade) {
      status = "cliff";
      failureReason = `Cliff-Grade Failure (${effectiveGrade.toFixed(1)}% > ${this.level.maxGrade}% max)`;
    } else if (crossesStream && !hasBridge) {
      status = "hazard";
      failureReason = "Swift Deep Current \u2014 cross at a marked Ford/Bridge zone!";
    } else if (effectiveGrade > this.level.maxGrade * 0.74) {
      status = "steep";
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
      failureReason
    };
  }
  updatePreview(wx, wz) {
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
    const targetWp = {
      x: tx,
      z: tz,
      elevation: this.level.getElevation(tx, tz),
      isHelipad: willSnapHelipad
    };
    const seg = this.evaluateSegment(last, targetWp);
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = last.x + (tx - last.x) * t;
      const pz = last.z + (tz - last.z) * t;
      const py = elevationToWorldY(this.level.getElevation(px, pz), this.level.baseElevation) * this.extrusionT + 0.16;
      pts.push(new THREE2.Vector3(px, py, pz));
    }
    this.previewLine.geometry.dispose();
    this.previewLine.geometry = new THREE2.BufferGeometry().setFromPoints(pts);
    this.previewMat.color.setHex(STATUS_COLORS[seg.status]);
    this.previewLine.visible = true;
    const endY = elevationToWorldY(targetWp.elevation, this.level.baseElevation) * this.extrusionT + 0.18;
    this.previewDot.position.set(tx, endY, tz);
    this.previewDot.material.color.setHex(STATUS_COLORS[seg.status]);
    this.previewDot.visible = true;
    let label = `Grade: ${seg.maxGrade.toFixed(0)}% \u2014 Accessible`;
    if (seg.status === "cliff") {
      label = `Grade: ${seg.maxGrade.toFixed(0)}% \u2014 Cliff-Grade Failure!`;
    } else if (seg.status === "hazard") {
      label = `Deep Current \u2014 Cross at Ford Zone!`;
    } else if (seg.status === "steep") {
      label = `Grade: ${seg.maxGrade.toFixed(0)}% \u2014 Steep`;
    }
    if (willSnapHelipad && seg.status !== "cliff" && seg.status !== "hazard") {
      label += " \u2022 Snap to Helipad";
    }
    return {
      valid: seg.status !== "cliff" && seg.status !== "hazard",
      x: tx,
      z: tz,
      elevation: targetWp.elevation,
      segmentLengthM: seg.lengthMeters,
      avgGrade: seg.avgGrade,
      maxGrade: seg.maxGrade,
      status: seg.status,
      label,
      willSnapHelipad
    };
  }
  hidePreview() {
    this.previewLine.visible = false;
    this.previewDot.visible = false;
  }
  addWaypoint(wx, wz) {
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
    const wp = {
      x: tx,
      z: tz,
      elevation: this.level.getElevation(tx, tz),
      isHelipad
    };
    const seg = this.evaluateSegment(last, wp);
    this.waypoints.push(wp);
    this.segments.push(seg);
    this.hidePreview();
    this.rebuildVisuals();
    return seg;
  }
  undo() {
    if (this.waypoints.length <= 1) return false;
    this.waypoints.pop();
    this.segments.pop();
    this.rebuildVisuals();
    return true;
  }
  clear() {
    this.resetForLevel(this.level);
  }
  getSummary() {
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
      if (seg.status === "cliff") hasCliffFailure = true;
      if (seg.status === "hazard") hasStreamHazard = true;
      if (seg.lowWashoutRisk) hasWashoutRisk = true;
      if (seg.hasBridge) bridgeCount++;
    }
    const reachesHelipad = this.waypoints.length > 1 && Boolean(this.waypoints[this.waypoints.length - 1].isHelipad);
    let visitedScenic = false;
    for (const spot of this.level.scenicSpots) {
      for (const wp of this.waypoints) {
        if (Math.hypot(wp.x - spot.x, wp.z - spot.z) <= spot.radius + 1) {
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
      validForClear: reachesHelipad && !hasCliffFailure && !hasStreamHazard
    };
  }
  setExtrusion(t) {
    this.extrusionT = Math.max(0, Math.min(1, t));
    this.rebuildVisuals();
  }
  /** Returns a dense 3D polyline along the plotted trail for hiker movement */
  sampleTrailPoints(samplesPerSegment = 18) {
    const out = [];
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
          distMeters: accum + seg.lengthMeters * t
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
        distMeters: accum
      });
    }
    return out;
  }
  /** Plots a pre-engineered accessible switchback route for the active level (testing / demo helper) */
  plotSampleRoute() {
    this.clear();
    let pts = [];
    if (this.level.id === 1) {
      pts = [
        { x: -16, z: 6.5 },
        { x: -12.5, z: 1 },
        { x: -15.5, z: -4.5 },
        { x: -10, z: -9.5 },
        { x: -3.5, z: -13 },
        this.level.helipad
      ];
    } else if (this.level.id === 2) {
      pts = [
        { x: -13, z: 5.5 },
        { x: -12, z: -2 },
        { x: -7.5, z: -8.5 },
        { x: -1.5, z: -12.5 },
        { x: 5.5, z: -13 },
        this.level.helipad
      ];
    } else {
      pts = [
        { x: -13.5, z: 0.5 },
        { x: -7, z: -2 },
        { x: 0, z: -3.5 },
        { x: 5.5, z: -7.5 },
        { x: 9.5, z: -11 },
        this.level.helipad
      ];
    }
    for (const p of pts) {
      this.addWaypoint(p.x, p.z);
    }
  }
  clearVisuals() {
    for (const obj of this.segmentMeshes) {
      this.group.remove(obj);
      if (obj instanceof THREE2.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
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
  rebuildVisuals() {
    this.clearVisuals();
    for (const seg of this.segments) {
      const steps = Math.max(8, Math.ceil(seg.lengthMeters / METERS_PER_UNIT * 3));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = seg.from.x + (seg.to.x - seg.from.x) * t;
        const z = seg.from.z + (seg.to.z - seg.from.z) * t;
        const y = elevationToWorldY(this.level.getElevation(x, z), this.level.baseElevation) * this.extrusionT + 0.16;
        pts.push(new THREE2.Vector3(x, y, z));
      }
      const curve = new THREE2.CatmullRomCurve3(pts);
      const tubeGeo = new THREE2.TubeGeometry(curve, Math.max(8, steps), 0.22, 6, false);
      const col = STATUS_COLORS[seg.status];
      const tubeMat = new THREE2.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.28,
        roughness: 0.55
      });
      const mesh = new THREE2.Mesh(tubeGeo, tubeMat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.segmentMeshes.push(mesh);
      if (seg.hasBridge && seg.bridgePos && this.extrusionT > 0.15) {
        const br = this.models.bridge.clone();
        const by = elevationToWorldY(
          this.level.getElevation(seg.bridgePos.x, seg.bridgePos.z),
          this.level.baseElevation
        ) * this.extrusionT + 0.15;
        br.position.set(seg.bridgePos.x, by, seg.bridgePos.z);
        const angle = Math.atan2(seg.to.x - seg.from.x, seg.to.z - seg.from.z);
        br.rotation.y = angle;
        const sc = Math.max(0.01, Math.min(1.15, (this.extrusionT - 0.15) / 0.65 * 1.15));
        br.scale.setScalar(sc);
        this.group.add(br);
        this.bridgeMeshes.push(br);
      }
    }
    for (const wp of this.waypoints) {
      if (wp.isTrailhead || wp.isHelipad) continue;
      const pin = new THREE2.Mesh(this.pinGeo, this.pinMat);
      const y = elevationToWorldY(wp.elevation, this.level.baseElevation) * this.extrusionT + 0.34;
      pin.position.set(wp.x, y, wp.z);
      this.group.add(pin);
      this.pinMeshes.push(pin);
    }
  }
};

// src/simulation.ts
import * as THREE3 from "three";
var HikerSimulation = class {
  group = new THREE3.Group();
  active = false;
  progress = 0;
  // 0..1
  models;
  level;
  trail;
  callbacks;
  hikers = [];
  pathPoints = [];
  totalMeters = 0;
  leadDist = 0;
  footstepTimer = 0;
  stormTriggered = false;
  failed = false;
  failCooldown = 0;
  pendingFailure = null;
  // Rain streaks & boulders & confetti
  rainLines;
  rainPositions;
  boulders = [];
  boulderSpawnTimer = 0;
  confetti = [];
  constructor(level, trail, models, callbacks) {
    this.level = level;
    this.trail = trail;
    this.models = models;
    this.callbacks = callbacks;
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
    const rainGeo = new THREE3.BufferGeometry();
    rainGeo.setAttribute("position", new THREE3.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE3.LineBasicMaterial({
      color: 13362943,
      transparent: true,
      opacity: 0.52
    });
    this.rainLines = new THREE3.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.group.add(this.rainLines);
  }
  setLevel(level) {
    this.stop();
    this.level = level;
  }
  start() {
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
    const offsets = [0, -36, -72];
    for (let i = 0; i < offsets.length; i++) {
      const mesh = this.models.hiker.clone();
      mesh.scale.setScalar(i === 0 ? 1.05 : 0.94);
      this.group.add(mesh);
      this.hikers.push({
        mesh,
        offsetMeters: offsets[i],
        bobPhase: i * 1.9,
        stumbled: false
      });
    }
    this.callbacks.onStatusText("Hikers departing Trailhead \u2014 monitoring slope grade\u2026", "info");
    return true;
  }
  stop() {
    this.active = false;
    this.progress = 0;
    for (const h of this.hikers) this.group.remove(h.mesh);
    this.hikers = [];
    for (const b of this.boulders) this.group.remove(b.mesh);
    this.boulders = [];
    for (const c of this.confetti) {
      this.group.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.mesh.material.dispose();
    }
    this.confetti = [];
  }
  getLeadPosition() {
    if (this.hikers.length > 0) {
      const p = this.hikers[0].mesh.position;
      return { x: p.x, y: p.y, z: p.z };
    }
    return { x: this.level.trailhead.x, y: 0, z: this.level.trailhead.z };
  }
  update(dt, weather, extrusionT) {
    this.rainLines.visible = weather === "rain" && extrusionT > 0.25;
    if (this.rainLines.visible) {
      const pos = this.rainLines.geometry.attributes.position;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i] -= dt * 3.5;
        this.rainPositions[i + 1] -= dt * 26;
        this.rainPositions[i + 2] += dt * 2;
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
        c.mesh.material.dispose();
        this.confetti.splice(i, 1);
      }
    }
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const by = elevationToWorldY(this.level.getElevation(b.x, b.z), this.level.baseElevation) * extrusionT;
      b.mesh.position.set(b.x, by, b.z);
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.z += dt * 4;
      if (b.life <= 0) {
        this.group.remove(b.mesh);
        this.boulders.splice(i, 1);
      }
    }
    if (!this.active) return;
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
    if (extrusionT < 0.72) {
      this.positionHikers(0, extrusionT);
      return;
    }
    if (this.level.autoStormAtProgress && !this.stormTriggered && this.progress >= this.level.autoStormAtProgress) {
      this.stormTriggered = true;
      this.callbacks.onStormTriggered();
      this.callbacks.onStatusText(
        "Storm Shift! Heavy rain is swelling the creek and loosening cliff scree!",
        "warn"
      );
    }
    const leadSample = this.sampleAtDistance(this.leadDist);
    const seg = this.trail.segments[leadSample.segmentIndex];
    const gradeFactor = seg ? Math.max(0.55, 1.05 - seg.avgGrade * 0.025) : 1;
    const weatherFactor = weather === "rain" ? 0.88 : weather === "fog" ? 0.92 : 1;
    const speedMetersPerSec = 148 * gradeFactor * weatherFactor;
    this.leadDist = Math.min(this.totalMeters, this.leadDist + speedMetersPerSec * dt);
    this.progress = this.totalMeters > 0 ? this.leadDist / this.totalMeters : 0;
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.footstepTimer = 0.34;
      this.callbacks.onFootstep();
    }
    this.positionHikers(dt, extrusionT);
    if (weather === "rain" && seg && seg.maxGrade > this.level.maxGrade * 0.78) {
      this.boulderSpawnTimer -= dt;
      if (this.boulderSpawnTimer <= 0) {
        this.boulderSpawnTimer = 1.9;
        this.spawnRollingBoulder(leadSample.x, leadSample.z, extrusionT);
      }
    }
    if (seg) {
      if (seg.status === "cliff") {
        this.triggerFailure(
          "Cliff-Grade Failure!",
          `Hikers stumbled on a ${seg.maxGrade.toFixed(1)}% slope (max allowed is ${this.level.maxGrade}%).`,
          "Tightly packed contour lines indicate a sheer cliff. Wind across contours in switchbacks instead of going straight up!"
        );
        return;
      }
      if (seg.status === "hazard") {
        this.triggerFailure(
          "Swift Current Hazard!",
          "Hikers were blocked by a deep rushing stream without a footbridge.",
          "Look for V-shaped contours pointing upstream and route across a marked shallow Ford / Bridge zone."
        );
        return;
      }
      if (weather === "rain" && leadSample.elevation < this.level.floodElevation) {
        this.triggerFailure(
          "Valley Washout!",
          `Heavy rain flooded the trail at ${Math.round(leadSample.elevation)}m (below the ${this.level.floodElevation}m flood line).`,
          "Reroute higher above the valley floor contour lines so spring storms cannot wash out the path!"
        );
        return;
      }
    }
    if (this.leadDist >= this.totalMeters - 0.5) {
      const summary = this.trail.getSummary();
      if (!summary.reachesHelipad) {
        this.triggerFailure(
          "Incomplete Route",
          "The trail ended before reaching the Emergency Helipad.",
          "Return to 2D Map mode and connect your final waypoint to the yellow Helipad (H)."
        );
        return;
      }
      this.triggerSuccess(weather);
    }
  }
  sampleAtDistance(distM) {
    if (distM <= 0) return this.pathPoints[0];
    const last = this.pathPoints[this.pathPoints.length - 1];
    if (distM >= last.distMeters) return last;
    for (let i = 0; i < this.pathPoints.length - 1; i++) {
      const a = this.pathPoints[i];
      const b = this.pathPoints[i + 1];
      if (distM >= a.distMeters && distM <= b.distMeters) {
        const span = Math.max(1e-3, b.distMeters - a.distMeters);
        const t = (distM - a.distMeters) / span;
        return {
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          elevation: a.elevation + (b.elevation - a.elevation) * t,
          segmentIndex: a.segmentIndex,
          distMeters: distM
        };
      }
    }
    return last;
  }
  positionHikers(dt, extrusionT) {
    for (const h of this.hikers) {
      const d = Math.max(0, Math.min(this.totalMeters, this.leadDist + h.offsetMeters));
      const cur = this.sampleAtDistance(d);
      const ahead = this.sampleAtDistance(Math.min(this.totalMeters, d + 3));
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
  spawnRollingBoulder(nearX, nearZ, extrusionT) {
    const mesh = this.models.boulder.clone();
    mesh.scale.setScalar(0.75);
    const gx = this.level.getElevation(nearX + 0.8, nearZ) - this.level.getElevation(nearX - 0.8, nearZ);
    const gz = this.level.getElevation(nearX, nearZ + 0.8) - this.level.getElevation(nearX, nearZ - 0.8);
    const len = Math.max(1e-3, Math.hypot(gx, gz));
    const downX = -gx / len;
    const downZ = -gz / len;
    const sx = nearX - downX * 3.2 + (Math.random() - 0.5) * 2;
    const sz = nearZ - downZ * 3.2 + (Math.random() - 0.5) * 2;
    const sy = elevationToWorldY(this.level.getElevation(sx, sz), this.level.baseElevation) * extrusionT;
    mesh.position.set(sx, sy, sz);
    this.group.add(mesh);
    this.boulders.push({
      mesh,
      x: sx,
      z: sz,
      vx: downX * 4.2,
      vz: downZ * 4.2,
      life: 2.2
    });
    this.callbacks.onBoulder();
  }
  triggerFailure(title, reason, tip) {
    this.failed = true;
    this.failCooldown = 0.95;
    if (this.hikers[0]) this.hikers[0].stumbled = true;
    this.callbacks.onStumble();
    this.callbacks.onStatusText(`${title} \u2014 ${reason}`, "warn");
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
      scenicVisited: summary.visitedScenic
    };
  }
  triggerSuccess(weather) {
    this.active = false;
    const summary = this.trail.getSummary();
    const withinBudget = summary.totalLengthMeters <= this.level.budgetMeters;
    const gentleGrade = summary.maxGrade <= this.level.maxGrade * 0.82;
    const stormSurvived = weather === "rain" || weather === "fog" || this.stormTriggered;
    let stars = 1;
    if (withinBudget || gentleGrade) stars = 2;
    if (withinBudget && (gentleGrade || summary.visitedScenic || stormSurvived)) stars = 3;
    let score = 500;
    score += Math.max(0, Math.round((this.level.maxGrade - summary.maxGrade) * 28));
    if (withinBudget) score += 200;
    if (summary.visitedScenic) score += 150;
    if (stormSurvived) score += 150;
    this.spawnCelebrationConfetti();
    this.callbacks.onStatusText("Trail Certified! Hikers safely reached the Summit Helipad!", "good");
    this.callbacks.onComplete({
      success: true,
      stars,
      score,
      title: "Route Certified!",
      reason: `Hikers safely reached the ${this.level.name} Helipad at ${summary.maxGrade.toFixed(1)}% max grade.`,
      tip: summary.visitedScenic ? "Bonus: Your route passed the Scenic Overlook!" : withinBudget ? "Great switchback efficiency within the park trail budget!" : `Tip: Keep total length under ${this.level.budgetMeters}m to maximize efficiency stars.`,
      lengthMeters: Math.round(summary.totalLengthMeters),
      maxGrade: Number(summary.maxGrade.toFixed(1)),
      stormSurvived,
      scenicVisited: summary.visitedScenic
    });
  }
  spawnCelebrationConfetti() {
    const colors = [15909673, 2984526, 15228164, 5032432, 16446694];
    const hy = elevationToWorldY(
      this.level.getElevation(this.level.helipad.x, this.level.helipad.z),
      this.level.baseElevation
    );
    for (let i = 0; i < 36; i++) {
      const geo = new THREE3.BoxGeometry(0.18, 0.18, 0.06);
      const mat = new THREE3.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE3.Mesh(geo, mat);
      mesh.position.set(this.level.helipad.x, hy + 1.2, this.level.helipad.z);
      this.group.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.confetti.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 5.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        life: 1.8 + Math.random() * 0.8
      });
    }
  }
};

// ../opt/pillowfort/web-kit/audio.ts
function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}
async function readSavedMute(key) {
  const val = await loadState(key, null);
  return typeof val === "boolean" ? val : null;
}
function writeSavedMute(key, muted) {
  void saveState(key, muted);
}
function createAudio(options = {}) {
  let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
  let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
  let muted = Boolean(options.muted ?? false);
  const muteStorageKey = options.muteStorageKey;
  const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
  const now = options.now ?? (() => performance.now());
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let disposed = false;
  let muteExplicitlySet = false;
  const rawBytes = /* @__PURE__ */ new Map();
  const decoded = /* @__PURE__ */ new Map();
  const pendingLoads = /* @__PURE__ */ new Map();
  const registeredKeys = /* @__PURE__ */ new Set();
  const pendingDecodes = /* @__PURE__ */ new Map();
  const lastSfxAt = /* @__PURE__ */ new Map();
  let currentBgm = null;
  let pendingBgm = null;
  let loadingBgmKey = null;
  let bgmGeneration = 0;
  if (muteStorageKey) {
    void readSavedMute(muteStorageKey).then((saved) => {
      if (!disposed && !muteExplicitlySet && saved !== null) {
        muted = saved;
        syncGains();
      }
    });
  }
  function syncGains() {
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    if (bgmGain) bgmGain.gain.value = bgmVolume;
    if (sfxGain) sfxGain.gain.value = sfxVolume;
  }
  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    const ctor = options.createContext ?? (() => {
      const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext unavailable");
      return new AudioCtx();
    });
    try {
      ctx = ctor();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }
  async function fetchBytes(url) {
    try {
      const res = await fetch(String(url));
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  async function resolveBuffer(keyOrUrl) {
    if (disposed) return null;
    const cached = decoded.get(keyOrUrl);
    if (cached) return cached;
    const inflight = pendingDecodes.get(keyOrUrl);
    if (inflight) return inflight;
    const task = (async () => {
      try {
        const pendingLoad = pendingLoads.get(keyOrUrl);
        if (pendingLoad) {
          await pendingLoad;
          if (disposed) return null;
          const afterLoad = decoded.get(keyOrUrl);
          if (afterLoad) return afterLoad;
        }
        const audioCtx = ensureContext();
        if (!audioCtx) return null;
        let bytes = rawBytes.get(keyOrUrl);
        if (!bytes) {
          if (registeredKeys.has(keyOrUrl)) return null;
          const fetched = await fetchBytes(keyOrUrl);
          if (!fetched || disposed) return null;
          bytes = fetched;
        }
        const buf = await audioCtx.decodeAudioData(bytes.slice(0));
        if (disposed) return null;
        rawBytes.delete(keyOrUrl);
        decoded.set(keyOrUrl, buf);
        return buf;
      } catch {
        rawBytes.delete(keyOrUrl);
        return null;
      } finally {
        pendingDecodes.delete(keyOrUrl);
      }
    })();
    pendingDecodes.set(keyOrUrl, task);
    return task;
  }
  function stopBgm(fadeMs = 0) {
    bgmGeneration++;
    pendingBgm = null;
    loadingBgmKey = null;
    if (!currentBgm) return;
    const active = currentBgm;
    currentBgm = null;
    try {
      if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        active.gain.gain.cancelScheduledValues?.(t);
        active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
        active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
        active.source.stop(t + fadeMs / 1e3);
      } else {
        active.source.stop();
      }
    } catch {
    }
  }
  function startBgmNow(key, opts, gen) {
    loadingBgmKey = key;
    void resolveBuffer(key).then((buffer) => {
      if (gen === bgmGeneration && loadingBgmKey === key) {
        loadingBgmKey = null;
      }
      if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
        return;
      }
      if (ctx.state === "suspended") {
        pendingBgm = { key, opts };
        return;
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const targetVol = clamp01(opts.volume ?? 1);
      source.buffer = buffer;
      source.loop = opts.loop ?? true;
      source.connect(gain);
      gain.connect(bgmGain);
      const fadeMs = Math.max(0, opts.fadeMs ?? 0);
      if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime?.(0, t);
        gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
      } else {
        gain.gain.value = targetVol;
      }
      source.onended = () => {
        if (currentBgm?.source === source) {
          currentBgm = null;
        }
      };
      source.start();
      currentBgm = { key, source, gain };
    });
  }
  function playBgm(keyOrUrl, opts = {}) {
    if (disposed) return;
    if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
    stopBgm(opts.fadeMs ?? 0);
    const gen = ++bgmGeneration;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === "suspended") {
      pendingBgm = { key: keyOrUrl, opts };
      return;
    }
    startBgmNow(keyOrUrl, opts, gen);
  }
  async function unlock() {
    if (disposed) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }
    if (audioCtx.state === "running") {
      abort.abort();
      if (pendingBgm && !disposed) {
        const { key, opts } = pendingBgm;
        pendingBgm = null;
        startBgmNow(key, opts, bgmGeneration);
      }
    }
  }
  const abort = new AbortController();
  const win = globalThis.window;
  if (win?.addEventListener) {
    const onGesture = () => {
      void unlock();
    };
    win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
    win.addEventListener("keydown", onGesture, { signal: abort.signal });
  }
  return {
    get context() {
      return ctx;
    },
    get bgmGain() {
      return bgmGain;
    },
    get sfxGain() {
      return sfxGain;
    },
    unlock,
    async load(tracks) {
      if (disposed) return { loaded: [], failed: Object.keys(tracks) };
      const loaded = [];
      const failed = [];
      await Promise.all(
        Object.entries(tracks).map(([key, url]) => {
          registeredKeys.add(key);
          const task = (async () => {
            const bytes = await fetchBytes(url);
            if (!bytes || disposed) {
              failed.push(key);
              return;
            }
            if (ctx) {
              try {
                const buf = await ctx.decodeAudioData(bytes.slice(0));
                if (disposed) {
                  failed.push(key);
                  return;
                }
                decoded.set(key, buf);
                loaded.push(key);
                return;
              } catch {
                failed.push(key);
                return;
              }
            }
            rawBytes.set(key, bytes);
            loaded.push(key);
          })();
          const tracked = task.finally(() => {
            if (pendingLoads.get(key) === tracked) {
              pendingLoads.delete(key);
            }
          });
          pendingLoads.set(key, tracked);
          return tracked;
        })
      );
      return { loaded, failed };
    },
    playBgm,
    stopBgm,
    playSfx(keyOrUrl, opts = {}) {
      if (disposed || muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
      const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
      const t = now();
      const prev = lastSfxAt.get(keyOrUrl);
      if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
      lastSfxAt.set(keyOrUrl, t);
      void resolveBuffer(keyOrUrl).then((buffer) => {
        if (disposed || muted || !buffer || !ctx || !sfxGain) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        const baseRate = opts.rate ?? 1;
        const jitter = opts.jitter ?? 0;
        if (source.playbackRate) {
          source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
        }
        gain.gain.value = clamp01(opts.volume ?? 1);
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
      });
    },
    setMuted(next) {
      muteExplicitlySet = true;
      muted = Boolean(next);
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
    },
    toggleMute() {
      muteExplicitlySet = true;
      muted = !muted;
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      return muted;
    },
    isMuted: () => muted,
    setBgmVolume(volume) {
      bgmVolume = clamp01(volume);
      syncGains();
    },
    setSfxVolume(volume) {
      sfxVolume = clamp01(volume);
      syncGains();
    },
    dispose() {
      disposed = true;
      stopBgm();
      abort.abort();
      const toClose = ctx;
      ctx = null;
      masterGain = null;
      bgmGain = null;
      sfxGain = null;
      void toClose?.close?.().catch(() => {
      });
    }
  };
}

// src/audio.ts
var TrailAudio = class {
  audio;
  loaded = false;
  bgmStarted = false;
  rainSource = null;
  rainGain = null;
  rainBuffer = null;
  rainActive = false;
  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: "contour_trailblazer_muted",
      defaultSfxMinGapMs: 55
    });
  }
  async initAndUnlock() {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_trail.mp3",
        click: "assets/audio/sfx_click.wav",
        undo: "assets/audio/sfx_undo.wav",
        warn: "assets/audio/sfx_grade_warn.wav",
        morph3d: "assets/audio/sfx_morph_3d.wav",
        morph2d: "assets/audio/sfx_morph_2d.wav",
        footstep: "assets/audio/sfx_footstep.wav",
        stumble: "assets/audio/sfx_stumble.wav",
        boulder: "assets/audio/sfx_boulder.wav",
        celebrate: "assets/audio/sfx_celebrate.wav",
        rain: "assets/audio/sfx_rain.wav"
      });
      this.preloadRainLoop();
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }
  async preloadRainLoop() {
    const ctx = this.audio.context;
    if (!ctx) return;
    try {
      const resp = await fetch("assets/audio/sfx_rain.wav");
      const buf = await resp.arrayBuffer();
      this.rainBuffer = await ctx.decodeAudioData(buf);
      if (this.rainActive) {
        this.startRainLoop();
      }
    } catch {
    }
  }
  setRainAmbience(active) {
    this.rainActive = active;
    if (active) {
      this.startRainLoop();
    } else {
      this.stopRainLoop();
    }
  }
  startRainLoop() {
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus || !this.rainBuffer || this.rainSource) return;
    const src = ctx.createBufferSource();
    src.buffer = this.rainBuffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1e-3, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.5);
    src.connect(gain);
    gain.connect(bus);
    src.start();
    this.rainSource = src;
    this.rainGain = gain;
  }
  stopRainLoop() {
    if (!this.rainSource || !this.rainGain) return;
    const ctx = this.audio.context;
    const src = this.rainSource;
    const gain = this.rainGain;
    this.rainSource = null;
    this.rainGain = null;
    if (ctx) {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1e-4, ctx.currentTime + 0.35);
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
        }
      }, 400);
    }
  }
  play(key, opts) {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }
  toggleMute() {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }
  isMuted() {
    return this.audio.isMuted();
  }
  dispose() {
    this.stopRainLoop();
    this.audio.dispose();
  }
};

// src/ui.ts
var TrailUI = class {
  titleOverlay = document.getElementById("title-overlay");
  btnStart = document.getElementById("btn-start");
  uiRoot = document.getElementById("ui-root");
  sectorTitle = document.getElementById("sector-title");
  levelTabs = document.getElementById("level-tabs");
  sectorMeta = document.getElementById("sector-meta");
  btnWeather = document.getElementById("btn-weather");
  btnLegend = document.getElementById("btn-legend");
  btnMute = document.getElementById("btn-mute");
  statusBanner = document.getElementById("status-banner");
  legendPanel = document.getElementById("legend-panel");
  legendHint = document.getElementById("legend-hint");
  statLength = document.getElementById("stat-length");
  statGrade = document.getElementById("stat-grade");
  statElev = document.getElementById("stat-elev");
  btnUndo = document.getElementById("btn-undo");
  btnClear = document.getElementById("btn-clear");
  btnToggleView = document.getElementById("btn-toggle-view");
  btnTest = document.getElementById("btn-test");
  cursorTooltip = document.getElementById("cursor-tooltip");
  resultModal = document.getElementById("result-modal");
  resultCard = document.getElementById("result-card");
  resultStars = document.getElementById("result-stars");
  resultTitle = document.getElementById("result-title");
  resultReason = document.getElementById("result-reason");
  resultTip = document.getElementById("result-tip");
  resLen = document.getElementById("res-len");
  resGrade = document.getElementById("res-grade");
  resScore = document.getElementById("res-score");
  btnEditRoute = document.getElementById("btn-edit-route");
  btnNextLevel = document.getElementById("btn-next-level");
  handlers;
  statusTimeout = null;
  activeLevelId = 1;
  constructor(handlers) {
    this.handlers = handlers;
    this.btnStart.addEventListener("click", () => {
      if (this.btnStart.dataset.gate === "loading") return;
      this.handlers.onStart();
    });
    this.btnUndo.addEventListener("click", () => this.handlers.onUndo());
    this.btnClear.addEventListener("click", () => this.handlers.onClear());
    this.btnToggleView.addEventListener("click", () => this.handlers.onToggleView());
    this.btnTest.addEventListener("click", () => this.handlers.onTestRoute());
    this.btnWeather.addEventListener("click", () => this.handlers.onCycleWeather());
    this.btnMute.addEventListener("click", () => this.handlers.onToggleMute());
    this.btnLegend.addEventListener("click", () => this.toggleLegend());
    this.btnEditRoute.addEventListener("click", () => this.handlers.onEditAfterResult());
    this.btnNextLevel.addEventListener("click", () => this.handlers.onNextLevel());
  }
  setReady() {
    this.btnStart.dataset.gate = "ready";
    this.btnStart.textContent = "Start Survey";
  }
  showGameplay() {
    this.titleOverlay.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
  }
  setLevel(level, save) {
    this.activeLevelId = level.id;
    this.sectorTitle.textContent = level.name;
    this.sectorMeta.innerHTML = `<span>${level.subtitle}</span><span>Max Grade: <strong>${level.maxGrade}%</strong></span><span>Contour: ${level.contourInterval}m</span>`;
    this.legendHint.textContent = level.hint;
    this.levelTabs.innerHTML = "";
    for (const lv of LEVELS) {
      const btn = document.createElement("button");
      btn.className = "level-tab" + (lv.id === level.id ? " active" : "");
      const stars = save.starsByLevel[lv.id] ?? 0;
      btn.textContent = stars > 0 ? `${lv.id}\u2605${stars}` : `${lv.id}`;
      btn.title = lv.name;
      btn.addEventListener("click", () => this.handlers.onSelectLevel(lv.id));
      this.levelTabs.appendChild(btn);
    }
    this.hideResult();
  }
  updateTelemetry(level, summary, currentElev) {
    const len = Math.round(summary.totalLengthMeters);
    this.statLength.textContent = `${len} / ${level.budgetMeters}m`;
    this.statLength.className = "stat-val " + (len > level.budgetMeters ? "warn" : len > 0 ? "ok" : "");
    this.statGrade.textContent = `${summary.maxGrade.toFixed(0)}% / ${level.maxGrade}%`;
    this.statGrade.className = "stat-val " + (summary.hasCliffFailure ? "bad" : summary.maxGrade > level.maxGrade * 0.74 ? "warn" : "ok");
    this.statElev.textContent = `${Math.round(currentElev)}m`;
    this.btnTest.classList.toggle("ready", summary.reachesHelipad && !summary.hasCliffFailure);
  }
  setViewMode(mode, testing) {
    if (testing) {
      this.btnToggleView.textContent = "2D Map";
      this.btnToggleView.classList.remove("active");
      this.btnTest.textContent = "Stop Test";
      this.btnTest.classList.add("stop");
      this.btnTest.classList.remove("ready");
    } else if (mode === "3d") {
      this.btnToggleView.textContent = "Edit 2D Map";
      this.btnToggleView.classList.add("active");
      this.btnTest.textContent = "Test Route (3D)";
      this.btnTest.classList.remove("stop");
    } else {
      this.btnToggleView.textContent = "3D View";
      this.btnToggleView.classList.remove("active");
      this.btnTest.textContent = "Test Route (3D)";
      this.btnTest.classList.remove("stop");
    }
  }
  setWeather(weather) {
    this.btnWeather.classList.remove("weather-rain", "weather-fog");
    if (weather === "rain") {
      this.btnWeather.textContent = "\u{1F327} Rain";
      this.btnWeather.classList.add("weather-rain");
    } else if (weather === "fog") {
      this.btnWeather.textContent = "\u{1F32B} Fog";
      this.btnWeather.classList.add("weather-fog");
    } else {
      this.btnWeather.textContent = "\u2600 Clear";
    }
  }
  setMuted(muted) {
    this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
  }
  toggleLegend(force) {
    const show = force !== void 0 ? force : this.legendPanel.classList.contains("hidden");
    this.legendPanel.classList.toggle("hidden", !show);
    this.btnLegend.classList.toggle("active", show);
  }
  showStatus(text, tone = "info", durationMs = 4200) {
    this.statusBanner.textContent = text;
    this.statusBanner.className = tone === "warn" ? "tone-warn" : tone === "good" ? "tone-good" : "";
    if (this.statusTimeout !== null) {
      window.clearTimeout(this.statusTimeout);
    }
    if (durationMs > 0) {
      this.statusTimeout = window.setTimeout(() => {
        this.statusBanner.classList.add("hidden");
        this.statusTimeout = null;
      }, durationMs);
    }
  }
  updateCursorTooltip(preview, clientX, clientY) {
    if (!preview) {
      this.cursorTooltip.classList.add("hidden");
      return;
    }
    this.cursorTooltip.className = `status-${preview.status}`;
    this.cursorTooltip.textContent = `${preview.label} \u2022 ${Math.round(preview.elevation)}m`;
    const clampedX = Math.min(window.innerWidth - 260, Math.max(12, clientX));
    const clampedY = Math.max(54, Math.min(window.innerHeight - 24, clientY));
    this.cursorTooltip.style.left = `${clampedX}px`;
    this.cursorTooltip.style.top = `${clampedY}px`;
  }
  showResult(result) {
    this.resultCard.classList.toggle("failed", !result.success);
    this.resultStars.textContent = result.success ? "\u2605".repeat(result.stars) + "\u2606".repeat(3 - result.stars) : "\u26A0";
    this.resultTitle.textContent = result.title;
    this.resultReason.textContent = result.reason;
    this.resultTip.textContent = result.tip;
    this.resLen.textContent = `${result.lengthMeters}m`;
    this.resGrade.textContent = `${result.maxGrade}%`;
    this.resScore.textContent = `${result.score}`;
    const hasNext = this.activeLevelId < LEVELS.length;
    this.btnNextLevel.classList.toggle("hidden", !result.success);
    this.btnNextLevel.textContent = hasNext ? "Next Sector \u2192" : "Replay Sector 1";
    this.resultModal.classList.remove("hidden");
  }
  hideResult() {
    this.resultModal.classList.add("hidden");
  }
};

// src/shaderWarmup.ts
import * as THREE4 from "three";
async function warmupShaders(renderer, scene, camera) {
  const saved = [];
  const liveLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE4.Light) liveLights.add(obj);
  });
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE4.Light) {
        if (obj.visible && !liveLights.has(obj)) {
          saved.push({ obj, visible: obj.visible, frustumCulled: obj.frustumCulled });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE4.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        saved.push({ obj, visible: obj.visible, frustumCulled: obj.frustumCulled });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    for (const entry of saved) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}

// src/main.ts
var DEFAULT_SAVE = {
  schemaVersion: 1,
  starsByLevel: {},
  bestScoreByLevel: {},
  highScore: 0,
  unlockedLevel: 1
};
async function hydrateSave() {
  const raw = await loadState("contour_trailblazer_save", DEFAULT_SAVE);
  if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
  return {
    schemaVersion: 1,
    starsByLevel: raw.starsByLevel && typeof raw.starsByLevel === "object" ? { ...raw.starsByLevel } : {},
    bestScoreByLevel: raw.bestScoreByLevel && typeof raw.bestScoreByLevel === "object" ? { ...raw.bestScoreByLevel } : {},
    highScore: Number.isFinite(raw.highScore) ? raw.highScore : 0,
    unlockedLevel: Number.isFinite(raw.unlockedLevel) ? raw.unlockedLevel : 1
  };
}
var ContourTrailblazerApp = class {
  canvas;
  renderer;
  scene;
  camera;
  controls;
  hemiLight;
  dirLight;
  fog;
  models;
  terrain;
  trail;
  sim;
  audio = new TrailAudio();
  ui;
  save = structuredClone(DEFAULT_SAVE);
  level = LEVELS[0];
  screen = "title";
  viewMode = "3d";
  // Title showcases lush 3D diorama; gameplay starts in 2D!
  weather = "clear";
  paused = false;
  // Smooth camera + 2D-to-3D extrusion morph state
  extrusionT = 1;
  targetExtrusionT = 1;
  camLerpActive = false;
  camTargetPos = new THREE5.Vector3();
  camTargetLook = new THREE5.Vector3();
  titleOrbitAngle = 0.55;
  // Pointer & raycasting for 2D waypoint plotting
  raycaster = new THREE5.Raycaster();
  mapPlane = new THREE5.Plane(new THREE5.Vector3(0, 1, 0), 0);
  pointerDownPos = { x: 0, y: 0 };
  isDraggingTrail = false;
  lastDragPt = null;
  currentHoverElev = 100;
  timer = new THREE5.Timer();
  rafId = 0;
  totalScore = 0;
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new THREE5.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE5.SRGBColorSpace;
    this.renderer.toneMapping = THREE5.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE5.PCFShadowMap;
    this.scene = new THREE5.Scene();
    this.scene.background = new THREE5.Color(14084344);
    this.fog = new THREE5.FogExp2(14084344, 4e-3);
    this.scene.fog = this.fog;
    this.camera = new THREE5.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 220);
    this.camera.position.set(28, 25, 32);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 78;
    this.controls.target.set(0, 2.5, 0);
    this.hemiLight = new THREE5.HemisphereLight(15660799, 7035458, 1.55);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE5.DirectionalLight(16774624, 2.65);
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
    this.dirLight.shadow.bias = -5e-4;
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
        this.setViewMode("2d");
        this.screen = "playing";
      },
      onNextLevel: () => {
        this.ui.hideResult();
        const nextId = this.level.id < LEVELS.length ? this.level.id + 1 : 1;
        this.loadLevel(nextId);
      }
    });
    this.handleResize();
    window.addEventListener("resize", () => this.handleResize());
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
    });
    this.bindInput();
    this.registerWindowHandle();
  }
  async init() {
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
        this.setWeather("rain");
      },
      onFootstep: () => this.audio.play("footstep", { volume: 0.35, jitter: 0.14 }),
      onStumble: () => this.audio.play("stumble", { volume: 0.8 }),
      onBoulder: () => this.audio.play("boulder", { volume: 0.65 }),
      onComplete: (result) => {
        this.ui.setViewMode(this.viewMode, false);
        if (result.success) {
          this.audio.play("celebrate", { volume: 0.85 });
          const prevStars = this.save.starsByLevel[this.level.id] ?? 0;
          if (result.stars > prevStars) this.save.starsByLevel[this.level.id] = result.stars;
          const prevBest = this.save.bestScoreByLevel[this.level.id] ?? 0;
          if (result.score > prevBest) this.save.bestScoreByLevel[this.level.id] = result.score;
          this.totalScore = Object.values(this.save.bestScoreByLevel).reduce((a, b) => a + b, 0);
          this.save.highScore = Math.max(this.save.highScore, this.totalScore);
          this.save.unlockedLevel = Math.max(
            this.save.unlockedLevel,
            Math.min(LEVELS.length, this.level.id + 1)
          );
          void saveState("contour_trailblazer_save", this.save);
          this.ui.setLevel(this.level, this.save);
        } else {
          this.audio.play("warn", { volume: 0.8 });
        }
        this.ui.showResult(result);
      }
    });
    this.scene.add(this.sim.group);
    this.terrain.buildLevel(this.level);
    this.terrain.setExtrusion(1);
    this.trail.setExtrusion(1);
    this.ui.setLevel(this.level, this.save);
    registerAutoSave(() => ({ contour_trailblazer_save: this.save }), { intervalMs: 12e3 });
    await warmupShaders(this.renderer, this.scene, this.camera);
    this.ui.setReady();
    this.startLoop();
  }
  startGame() {
    if (this.screen !== "title") return;
    this.screen = "playing";
    void this.audio.initAndUnlock();
    this.audio.play("morph2d", { volume: 0.7 });
    this.ui.showGameplay();
    this.setViewMode("2d");
    this.ui.showStatus(this.level.brief, "info", 6e3);
    this.refreshTelemetry();
  }
  loadLevel(id) {
    this.level = getLevelById(id);
    this.sim.stop();
    this.sim.setLevel(this.level);
    this.terrain.buildLevel(this.level);
    this.trail.resetForLevel(this.level);
    this.setWeather("clear");
    this.ui.setLevel(this.level, this.save);
    this.setViewMode("2d");
    this.terrain.setExtrusion(this.extrusionT);
    this.trail.setExtrusion(this.extrusionT);
    this.currentHoverElev = this.level.getElevation(this.level.trailhead.x, this.level.trailhead.z);
    this.refreshTelemetry();
    if (this.screen === "playing") {
      this.ui.showStatus(this.level.brief, "info", 5500);
    }
  }
  setViewMode(mode) {
    const prev = this.viewMode;
    this.viewMode = mode;
    this.targetExtrusionT = mode === "3d" ? 1 : 0;
    this.canvas.classList.toggle("mode-3d", mode === "3d");
    this.ui.setViewMode(mode, this.sim.active);
    if (mode === "2d") {
      this.sim.stop();
      this.controls.enableRotate = false;
      this.controls.enablePan = true;
      this.camTargetLook.set(0, 0, 0);
      const aspect = Math.max(0.6, window.innerWidth / Math.max(1, window.innerHeight));
      const dist = aspect < 1.15 ? 58 / aspect : 55;
      this.camTargetPos.set(0, dist, 0.15);
      this.camera.position.set(0, dist, 0.15);
      this.controls.target.set(0, 0, 0);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
      this.camLerpActive = false;
      if (prev === "3d" && this.screen === "playing") {
        this.audio.play("morph2d", { volume: 0.7 });
      }
    } else {
      this.trail.hidePreview();
      this.ui.updateCursorTooltip(null, 0, 0);
      this.controls.enableRotate = true;
      this.controls.enablePan = true;
      this.camTargetLook.set(0, 3, 0);
      this.camTargetPos.set(-22, 24, 30);
      this.camLerpActive = true;
      if (prev === "2d" && this.screen === "playing") {
        this.audio.play("morph3d", { volume: 0.75 });
      }
    }
  }
  toggleViewMode() {
    if (this.sim.active) {
      this.sim.stop();
      this.setViewMode("2d");
      return;
    }
    this.setViewMode(this.viewMode === "2d" ? "3d" : "2d");
  }
  handleTestButton() {
    void this.audio.initAndUnlock();
    if (this.sim.active) {
      this.sim.stop();
      this.ui.setViewMode(this.viewMode, false);
      this.ui.showStatus("Simulation stopped \u2014 return to 2D Map to edit waypoints.", "info");
      return;
    }
    if (this.trail.segments.length === 0) {
      this.audio.play("warn", { volume: 0.75 });
      this.ui.showStatus("Plot at least one trail segment from the Trailhead first!", "warn");
      return;
    }
    this.ui.hideResult();
    if (this.viewMode !== "3d") {
      this.setViewMode("3d");
    }
    this.sim.start();
    this.ui.setViewMode("3d", true);
  }
  handleUndo() {
    if (this.sim.active) return;
    if (this.trail.undo()) {
      this.audio.play("undo", { volume: 0.7 });
      this.refreshTelemetry();
    }
  }
  handleClear() {
    if (this.sim.active) {
      this.sim.stop();
    }
    this.trail.clear();
    this.audio.play("undo", { volume: 0.8 });
    this.ui.setViewMode(this.viewMode, false);
    this.refreshTelemetry();
  }
  cycleWeather() {
    const order = ["clear", "rain", "fog"];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.setWeather(next);
  }
  setWeather(weather) {
    this.weather = weather;
    this.ui.setWeather(weather);
    this.audio.setRainAmbience(weather === "rain");
    if (weather === "rain") {
      this.scene.background = new THREE5.Color(7243161);
      this.fog.color.setHex(7243161);
      this.fog.density = 0.012;
      this.hemiLight.intensity = 1.25;
      this.dirLight.intensity = 1.55;
      if (this.screen === "playing") {
        this.ui.showStatus(
          `Heavy Rain active \u2014 paths below ${this.level.floodElevation}m risk valley washout!`,
          "warn"
        );
      }
    } else if (weather === "fog") {
      this.scene.background = new THREE5.Color(14016224);
      this.fog.color.setHex(14016224);
      this.fog.density = 0.024;
      this.hemiLight.intensity = 1.65;
      this.dirLight.intensity = 1.35;
      if (this.screen === "playing") {
        this.ui.showStatus("Dense Mountain Fog \u2014 visibility reduced across high ridges!", "info");
      }
    } else {
      this.scene.background = new THREE5.Color(13163760);
      this.fog.color.setHex(13163760);
      this.fog.density = 45e-4;
      this.hemiLight.intensity = 1.55;
      this.dirLight.intensity = 2.65;
    }
  }
  refreshTelemetry() {
    const summary = this.trail.getSummary();
    this.ui.updateTelemetry(this.level, summary, this.currentHoverElev);
  }
  screenToMapXZ(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE5.Vector2(
      (clientX - rect.left) / rect.width * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE5.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.mapPlane, hit)) return null;
    if (Math.abs(hit.x) > HALF_MAP - 0.5 || Math.abs(hit.z) > HALF_MAP - 0.5) return null;
    return { x: hit.x, z: hit.z };
  }
  bindInput() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.screen !== "playing" || this.viewMode !== "2d" || this.sim.active) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      void this.audio.initAndUnlock();
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      const pt = this.screenToMapXZ(e.clientX, e.clientY);
      if (pt) {
        this.isDraggingTrail = true;
        this.lastDragPt = pt;
      }
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (this.screen !== "playing" || this.viewMode !== "2d" || this.sim.active) {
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
      if (this.isDraggingTrail && this.lastDragPt) {
        const dist = Math.hypot(pt.x - this.lastDragPt.x, pt.z - this.lastDragPt.z);
        if (dist > 3.6) {
          this.placeWaypointAt(pt.x, pt.z);
          this.lastDragPt = pt;
        }
      }
    });
    window.addEventListener("pointerup", (e) => {
      if (!this.isDraggingTrail) return;
      this.isDraggingTrail = false;
      this.lastDragPt = null;
      if (this.screen !== "playing" || this.viewMode !== "2d" || this.sim.active) return;
      const moveDist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (moveDist < 12) {
        const pt = this.screenToMapXZ(e.clientX, e.clientY);
        if (pt) this.placeWaypointAt(pt.x, pt.z);
      }
    });
    window.addEventListener("keydown", (e) => {
      if (this.screen === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (e.code === "KeyZ" || e.code === "Backspace") {
        this.handleUndo();
      } else if (e.code === "KeyR") {
        this.handleClear();
      } else if (e.code === "Space" || e.code === "Digit3") {
        e.preventDefault();
        this.toggleViewMode();
      } else if (e.code === "KeyT") {
        this.handleTestButton();
      } else if (e.code === "KeyW") {
        this.cycleWeather();
      } else if (e.code === "KeyL") {
        this.ui.toggleLegend();
      }
    });
  }
  placeWaypointAt(wx, wz) {
    const seg = this.trail.addWaypoint(wx, wz);
    if (!seg) return;
    if (seg.status === "cliff") {
      this.audio.play("warn", { volume: 0.75 });
      this.ui.showStatus(
        `Cliff-Grade Failure! ${seg.maxGrade.toFixed(0)}% exceeds ${this.level.maxGrade}% max \u2014 click Undo and switchback!`,
        "warn"
      );
    } else if (seg.status === "hazard") {
      this.audio.play("warn", { volume: 0.75 });
      this.ui.showStatus(
        "Deep Stream Crossing! Undo and cross inside a dashed Ford / Bridge zone.",
        "warn"
      );
    } else if (seg.to.isHelipad) {
      this.audio.play("click", { volume: 0.85, rate: 1.25 });
      this.ui.showStatus(
        'Helipad connected! Click "Test Route (3D)" to extrude terrain and launch hikers!',
        "good"
      );
    } else {
      this.audio.play("click", { volume: 0.7, jitter: 0.08 });
      if (seg.hasBridge) {
        this.ui.showStatus("Timber footbridge sited across the Ford Zone!", "good", 2600);
      }
    }
    this.refreshTelemetry();
  }
  pollGamepad(dt) {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    if (this.viewMode === "3d") {
      const rx = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
      const ry = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
      if (rx !== 0 || ry !== 0) {
        this.camLerpActive = false;
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE5.Vector3(0, 1, 0), -rx * dt * 1.4);
        offset.y = Math.max(8, Math.min(48, offset.y + ry * dt * 14));
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }
  }
  stepSimulation(dt) {
    const diff = this.targetExtrusionT - this.extrusionT;
    if (Math.abs(diff) > 1e-3) {
      this.extrusionT += diff * Math.min(1, dt * 4.8);
      if (Math.abs(this.targetExtrusionT - this.extrusionT) < 2e-3) {
        this.extrusionT = this.targetExtrusionT;
      }
      this.terrain.setExtrusion(this.extrusionT);
      this.trail.setExtrusion(this.extrusionT);
    }
    if (this.screen === "title") {
      this.titleOrbitAngle += dt * 0.16;
      this.camera.position.set(
        Math.cos(this.titleOrbitAngle) * 38,
        24,
        Math.sin(this.titleOrbitAngle) * 38
      );
      this.camera.lookAt(0, 3.5, 0);
    } else if (this.camLerpActive) {
      const alpha = Math.min(1, dt * 5.2);
      this.camera.position.lerp(this.camTargetPos, alpha);
      this.controls.target.lerp(this.camTargetLook, alpha);
      if (this.camera.position.distanceTo(this.camTargetPos) < 0.25 && this.controls.target.distanceTo(this.camTargetLook) < 0.25) {
        this.camLerpActive = false;
      }
    }
    if (this.screen !== "title") {
      this.pollGamepad(dt);
      this.controls.update();
    }
    this.terrain.updateWater(dt, this.weather);
    this.sim.update(dt, this.weather, this.extrusionT);
    this.syncWindowState();
  }
  startLoop() {
    const tick = (time) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.paused) return;
      this.timer.update(time);
      const dt = Math.min(0.05, Math.max(1e-3, this.timer.getDelta()));
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }
  handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.screen === "playing" && this.viewMode === "2d") {
      const aspect = Math.max(0.6, w / h);
      const dist = aspect < 1.15 ? 58 / aspect : 56;
      this.camTargetPos.set(0, dist, 0.01);
      this.camLerpActive = true;
    }
  }
  syncWindowState() {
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
      player: this.sim.getLeadPosition()
    };
  }
  registerWindowHandle() {
    window.game = {
      state: {
        screen: "title",
        mode: "3d",
        weather: "clear",
        levelId: 1,
        score: 0,
        lives: 3,
        waypoints: 1,
        reachesHelipad: false,
        maxGrade: 0,
        totalLength: 0,
        testing: false,
        hikerProgress: 0,
        player: { x: 0, y: 0, z: 0 }
      },
      sim: (seconds) => {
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
      loadLevel: (id) => this.loadLevel(id),
      setViewMode: (mode) => this.setViewMode(mode),
      setWeather: (w) => this.setWeather(w),
      plotSampleRoute: () => {
        this.trail.plotSampleRoute();
        this.refreshTelemetry();
      },
      startTest: () => this.handleTestButton()
    };
  }
};
var app = new ContourTrailblazerApp();
void app.init();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy90ZXJyYWluLnRzIiwgIi4uL3NyYy90cmFpbC50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL3NoYWRlcldhcm11cC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgT3JiaXRDb250cm9scyB9IGZyb20gJ3RocmVlL2FkZG9ucy9jb250cm9scy9PcmJpdENvbnRyb2xzLmpzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IExldmVsQ29uZmlnLCBTYXZlRGF0YSwgVmlld01vZGUsIFdlYXRoZXJNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMRVZFTFMsIEhBTEZfTUFQLCBnZXRMZXZlbEJ5SWQgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBsb2FkQWxsTW9kZWxzLCBUZXJyYWluTWFuYWdlciwgdHlwZSBMb2FkZWRNb2RlbHMgfSBmcm9tICcuL3RlcnJhaW4nO1xuaW1wb3J0IHsgVHJhaWxNYW5hZ2VyIH0gZnJvbSAnLi90cmFpbCc7XG5pbXBvcnQgeyBIaWtlclNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgVHJhaWxBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVHJhaWxVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgd2FybXVwU2hhZGVycyB9IGZyb20gJy4vc2hhZGVyV2FybXVwJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgc3RhcnNCeUxldmVsOiB7fSxcbiAgYmVzdFNjb3JlQnlMZXZlbDoge30sXG4gIGhpZ2hTY29yZTogMCxcbiAgdW5sb2NrZWRMZXZlbDogMSxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PignY29udG91cl90cmFpbGJsYXplcl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHN0YXJzQnlMZXZlbDpcbiAgICAgIHJhdy5zdGFyc0J5TGV2ZWwgJiYgdHlwZW9mIHJhdy5zdGFyc0J5TGV2ZWwgPT09ICdvYmplY3QnID8geyAuLi5yYXcuc3RhcnNCeUxldmVsIH0gOiB7fSxcbiAgICBiZXN0U2NvcmVCeUxldmVsOlxuICAgICAgcmF3LmJlc3RTY29yZUJ5TGV2ZWwgJiYgdHlwZW9mIHJhdy5iZXN0U2NvcmVCeUxldmVsID09PSAnb2JqZWN0J1xuICAgICAgICA/IHsgLi4ucmF3LmJlc3RTY29yZUJ5TGV2ZWwgfVxuICAgICAgICA6IHt9LFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gKHJhdy5oaWdoU2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gICAgdW5sb2NrZWRMZXZlbDogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKSA/IChyYXcudW5sb2NrZWRMZXZlbCBhcyBudW1iZXIpIDogMSxcbiAgfTtcbn1cblxuY2xhc3MgQ29udG91clRyYWlsYmxhemVyQXBwIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwcml2YXRlIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHJpdmF0ZSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICBwcml2YXRlIGNvbnRyb2xzOiBPcmJpdENvbnRyb2xzO1xuICBwcml2YXRlIGhlbWlMaWdodDogVEhSRUUuSGVtaXNwaGVyZUxpZ2h0O1xuICBwcml2YXRlIGRpckxpZ2h0OiBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0O1xuICBwcml2YXRlIGZvZzogVEhSRUUuRm9nRXhwMjtcblxuICBwcml2YXRlIG1vZGVscyE6IExvYWRlZE1vZGVscztcbiAgcHJpdmF0ZSB0ZXJyYWluITogVGVycmFpbk1hbmFnZXI7XG4gIHByaXZhdGUgdHJhaWwhOiBUcmFpbE1hbmFnZXI7XG4gIHByaXZhdGUgc2ltITogSGlrZXJTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IFRyYWlsQXVkaW8oKTtcbiAgcHJpdmF0ZSB1aSE6IFRyYWlsVUk7XG5cbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIGxldmVsOiBMZXZlbENvbmZpZyA9IExFVkVMU1swXTtcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSB2aWV3TW9kZTogVmlld01vZGUgPSAnM2QnOyAvLyBUaXRsZSBzaG93Y2FzZXMgbHVzaCAzRCBkaW9yYW1hOyBnYW1lcGxheSBzdGFydHMgaW4gMkQhXG4gIHByaXZhdGUgd2VhdGhlcjogV2VhdGhlck1vZGUgPSAnY2xlYXInO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFNtb290aCBjYW1lcmEgKyAyRC10by0zRCBleHRydXNpb24gbW9ycGggc3RhdGVcbiAgcHJpdmF0ZSBleHRydXNpb25UID0gMS4wO1xuICBwcml2YXRlIHRhcmdldEV4dHJ1c2lvblQgPSAxLjA7XG4gIHByaXZhdGUgY2FtTGVycEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGNhbVRhcmdldFBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgY2FtVGFyZ2V0TG9vayA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgdGl0bGVPcmJpdEFuZ2xlID0gMC41NTtcblxuICAvLyBQb2ludGVyICYgcmF5Y2FzdGluZyBmb3IgMkQgd2F5cG9pbnQgcGxvdHRpbmdcbiAgcHJpdmF0ZSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgbWFwUGxhbmUgPSBuZXcgVEhSRUUuUGxhbmUobmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCksIDApO1xuICBwcml2YXRlIHBvaW50ZXJEb3duUG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgaXNEcmFnZ2luZ1RyYWlsID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdERyYWdQdDogeyB4OiBudW1iZXI7IHo6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudEhvdmVyRWxldiA9IDEwMDtcblxuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIHRvdGFsU2NvcmUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgICAgY2FudmFzOiB0aGlzLmNhbnZhcyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0pO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjE4O1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4ZDZlOGY4KTtcbiAgICB0aGlzLmZvZyA9IG5ldyBUSFJFRS5Gb2dFeHAyKDB4ZDZlOGY4LCAwLjAwNCk7XG4gICAgdGhpcy5zY2VuZS5mb2cgPSB0aGlzLmZvZztcblxuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQyLCB3aW5kb3cuaW5uZXJXaWR0aCAvIHdpbmRvdy5pbm5lckhlaWdodCwgMC41LCAyMjApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldCgyOCwgMjUsIDMyKTtcblxuICAgIHRoaXMuY29udHJvbHMgPSBuZXcgT3JiaXRDb250cm9scyh0aGlzLmNhbWVyYSwgdGhpcy5jYW52YXMpO1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlRGFtcGluZyA9IHRydWU7XG4gICAgdGhpcy5jb250cm9scy5kYW1waW5nRmFjdG9yID0gMC4wODtcbiAgICB0aGlzLmNvbnRyb2xzLm1heFBvbGFyQW5nbGUgPSBNYXRoLlBJICogMC40NTtcbiAgICB0aGlzLmNvbnRyb2xzLm1pbkRpc3RhbmNlID0gMTY7XG4gICAgdGhpcy5jb250cm9scy5tYXhEaXN0YW5jZSA9IDc4O1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCAyLjUsIDApO1xuXG4gICAgLy8gUGh5c2ljYWwgbGlnaHRpbmcgcmlnIChrZXB0IGNvbnN0YW50IGNvdW50IGZvciB6ZXJvIHNoYWRlciByZWNvbXBpbGUpXG4gICAgdGhpcy5oZW1pTGlnaHQgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4ZWVmNmZmLCAweDZiNWE0MiwgMS41NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5oZW1pTGlnaHQpO1xuXG4gICAgdGhpcy5kaXJMaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZmZmNWUwLCAyLjY1KTtcbiAgICB0aGlzLmRpckxpZ2h0LnBvc2l0aW9uLnNldCgyNCwgMzgsIDE4KTtcbiAgICB0aGlzLmRpckxpZ2h0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuZGlyTGlnaHQuc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIHRoaXMuZGlyTGlnaHQuc2hhZG93LmNhbWVyYS5uZWFyID0gNjtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEuZmFyID0gOTY7XG4gICAgY29uc3QgZCA9IDI2O1xuICAgIHRoaXMuZGlyTGlnaHQuc2hhZG93LmNhbWVyYS5sZWZ0ID0gLWQ7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLnJpZ2h0ID0gZDtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEudG9wID0gZDtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEuYm90dG9tID0gLWQ7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuYmlhcyA9IC0wLjAwMDU7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5kaXJMaWdodCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IFRyYWlsVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uU2VsZWN0TGV2ZWw6IChpZCkgPT4gdGhpcy5sb2FkTGV2ZWwoaWQpLFxuICAgICAgb25VbmRvOiAoKSA9PiB0aGlzLmhhbmRsZVVuZG8oKSxcbiAgICAgIG9uQ2xlYXI6ICgpID0+IHRoaXMuaGFuZGxlQ2xlYXIoKSxcbiAgICAgIG9uVG9nZ2xlVmlldzogKCkgPT4gdGhpcy50b2dnbGVWaWV3TW9kZSgpLFxuICAgICAgb25UZXN0Um91dGU6ICgpID0+IHRoaXMuaGFuZGxlVGVzdEJ1dHRvbigpLFxuICAgICAgb25DeWNsZVdlYXRoZXI6ICgpID0+IHRoaXMuY3ljbGVXZWF0aGVyKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS5zZXRNdXRlZChtdXRlZCk7XG4gICAgICB9LFxuICAgICAgb25FZGl0QWZ0ZXJSZXN1bHQ6ICgpID0+IHtcbiAgICAgICAgdGhpcy51aS5oaWRlUmVzdWx0KCk7XG4gICAgICAgIHRoaXMuc2ltLnN0b3AoKTtcbiAgICAgICAgdGhpcy5zZXRWaWV3TW9kZSgnMmQnKTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB9LFxuICAgICAgb25OZXh0TGV2ZWw6ICgpID0+IHtcbiAgICAgICAgdGhpcy51aS5oaWRlUmVzdWx0KCk7XG4gICAgICAgIGNvbnN0IG5leHRJZCA9IHRoaXMubGV2ZWwuaWQgPCBMRVZFTFMubGVuZ3RoID8gdGhpcy5sZXZlbC5pZCArIDEgOiAxO1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChuZXh0SWQpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZElucHV0KCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICBjb25zdCBbc2F2ZSwgbW9kZWxzXSA9IGF3YWl0IFByb21pc2UuYWxsKFtoeWRyYXRlU2F2ZSgpLCBsb2FkQWxsTW9kZWxzKCldKTtcbiAgICB0aGlzLnNhdmUgPSBzYXZlO1xuICAgIHRoaXMubW9kZWxzID0gbW9kZWxzO1xuICAgIHRoaXMudG90YWxTY29yZSA9IHNhdmUuaGlnaFNjb3JlO1xuXG4gICAgdGhpcy50ZXJyYWluID0gbmV3IFRlcnJhaW5NYW5hZ2VyKHRoaXMubW9kZWxzKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnRlcnJhaW4uZ3JvdXApO1xuXG4gICAgdGhpcy50cmFpbCA9IG5ldyBUcmFpbE1hbmFnZXIodGhpcy5sZXZlbCwgdGhpcy5tb2RlbHMpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMudHJhaWwuZ3JvdXApO1xuXG4gICAgdGhpcy5zaW0gPSBuZXcgSGlrZXJTaW11bGF0aW9uKHRoaXMubGV2ZWwsIHRoaXMudHJhaWwsIHRoaXMubW9kZWxzLCB7XG4gICAgICBvblN0YXR1c1RleHQ6ICh0ZXh0LCB0b25lKSA9PiB0aGlzLnVpLnNob3dTdGF0dXModGV4dCwgdG9uZSksXG4gICAgICBvblN0b3JtVHJpZ2dlcmVkOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2V0V2VhdGhlcigncmFpbicpO1xuICAgICAgfSxcbiAgICAgIG9uRm9vdHN0ZXA6ICgpID0+IHRoaXMuYXVkaW8ucGxheSgnZm9vdHN0ZXAnLCB7IHZvbHVtZTogMC4zNSwgaml0dGVyOiAwLjE0IH0pLFxuICAgICAgb25TdHVtYmxlOiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXkoJ3N0dW1ibGUnLCB7IHZvbHVtZTogMC44IH0pLFxuICAgICAgb25Cb3VsZGVyOiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXkoJ2JvdWxkZXInLCB7IHZvbHVtZTogMC42NSB9KSxcbiAgICAgIG9uQ29tcGxldGU6IChyZXN1bHQpID0+IHtcbiAgICAgICAgdGhpcy51aS5zZXRWaWV3TW9kZSh0aGlzLnZpZXdNb2RlLCBmYWxzZSk7XG4gICAgICAgIGlmIChyZXN1bHQuc3VjY2Vzcykge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2VsZWJyYXRlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICAgICAgY29uc3QgcHJldlN0YXJzID0gdGhpcy5zYXZlLnN0YXJzQnlMZXZlbFt0aGlzLmxldmVsLmlkXSA/PyAwO1xuICAgICAgICAgIGlmIChyZXN1bHQuc3RhcnMgPiBwcmV2U3RhcnMpIHRoaXMuc2F2ZS5zdGFyc0J5TGV2ZWxbdGhpcy5sZXZlbC5pZF0gPSByZXN1bHQuc3RhcnM7XG4gICAgICAgICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmUuYmVzdFNjb3JlQnlMZXZlbFt0aGlzLmxldmVsLmlkXSA/PyAwO1xuICAgICAgICAgIGlmIChyZXN1bHQuc2NvcmUgPiBwcmV2QmVzdCkgdGhpcy5zYXZlLmJlc3RTY29yZUJ5TGV2ZWxbdGhpcy5sZXZlbC5pZF0gPSByZXN1bHQuc2NvcmU7XG4gICAgICAgICAgdGhpcy50b3RhbFNjb3JlID0gT2JqZWN0LnZhbHVlcyh0aGlzLnNhdmUuYmVzdFNjb3JlQnlMZXZlbCkucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG4gICAgICAgICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMudG90YWxTY29yZSk7XG4gICAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heChcbiAgICAgICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZExldmVsLFxuICAgICAgICAgICAgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCwgdGhpcy5sZXZlbC5pZCArIDEpLFxuICAgICAgICAgICk7XG4gICAgICAgICAgdm9pZCBzYXZlU3RhdGUoJ2NvbnRvdXJfdHJhaWxibGF6ZXJfc2F2ZScsIHRoaXMuc2F2ZSk7XG4gICAgICAgICAgdGhpcy51aS5zZXRMZXZlbCh0aGlzLmxldmVsLCB0aGlzLnNhdmUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2FybicsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51aS5zaG93UmVzdWx0KHJlc3VsdCk7XG4gICAgICB9LFxuICAgIH0pO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuc2ltLmdyb3VwKTtcblxuICAgIC8vIEJ1aWxkIExldmVsIDEgYW5kIHNob3djYXNlIGluIDNEIGZvciB0aGUgbGl2ZSBUaXRsZSBzY3JlZW5cbiAgICB0aGlzLnRlcnJhaW4uYnVpbGRMZXZlbCh0aGlzLmxldmVsKTtcbiAgICB0aGlzLnRlcnJhaW4uc2V0RXh0cnVzaW9uKDEuMCk7XG4gICAgdGhpcy50cmFpbC5zZXRFeHRydXNpb24oMS4wKTtcbiAgICB0aGlzLnVpLnNldExldmVsKHRoaXMubGV2ZWwsIHRoaXMuc2F2ZSk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IGNvbnRvdXJfdHJhaWxibGF6ZXJfc2F2ZTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuXG4gICAgYXdhaXQgd2FybXVwU2hhZGVycyh0aGlzLnJlbmRlcmVyLCB0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gICAgdGhpcy51aS5zZXRSZWFkeSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICd0aXRsZScpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnbW9ycGgyZCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgdGhpcy51aS5zaG93R2FtZXBsYXkoKTtcbiAgICB0aGlzLnNldFZpZXdNb2RlKCcyZCcpO1xuICAgIHRoaXMudWkuc2hvd1N0YXR1cyh0aGlzLmxldmVsLmJyaWVmLCAnaW5mbycsIDYwMDApO1xuICAgIHRoaXMucmVmcmVzaFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkTGV2ZWwoaWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGV2ZWwgPSBnZXRMZXZlbEJ5SWQoaWQpO1xuICAgIHRoaXMuc2ltLnN0b3AoKTtcbiAgICB0aGlzLnNpbS5zZXRMZXZlbCh0aGlzLmxldmVsKTtcbiAgICB0aGlzLnRlcnJhaW4uYnVpbGRMZXZlbCh0aGlzLmxldmVsKTtcbiAgICB0aGlzLnRyYWlsLnJlc2V0Rm9yTGV2ZWwodGhpcy5sZXZlbCk7XG4gICAgdGhpcy5zZXRXZWF0aGVyKCdjbGVhcicpO1xuICAgIHRoaXMudWkuc2V0TGV2ZWwodGhpcy5sZXZlbCwgdGhpcy5zYXZlKTtcbiAgICB0aGlzLnNldFZpZXdNb2RlKCcyZCcpO1xuICAgIHRoaXMudGVycmFpbi5zZXRFeHRydXNpb24odGhpcy5leHRydXNpb25UKTtcbiAgICB0aGlzLnRyYWlsLnNldEV4dHJ1c2lvbih0aGlzLmV4dHJ1c2lvblQpO1xuICAgIHRoaXMuY3VycmVudEhvdmVyRWxldiA9IHRoaXMubGV2ZWwuZ2V0RWxldmF0aW9uKHRoaXMubGV2ZWwudHJhaWxoZWFkLngsIHRoaXMubGV2ZWwudHJhaWxoZWFkLnopO1xuICAgIHRoaXMucmVmcmVzaFRlbGVtZXRyeSgpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnVpLnNob3dTdGF0dXModGhpcy5sZXZlbC5icmllZiwgJ2luZm8nLCA1NTAwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldFZpZXdNb2RlKG1vZGU6IFZpZXdNb2RlKTogdm9pZCB7XG4gICAgY29uc3QgcHJldiA9IHRoaXMudmlld01vZGU7XG4gICAgdGhpcy52aWV3TW9kZSA9IG1vZGU7XG4gICAgdGhpcy50YXJnZXRFeHRydXNpb25UID0gbW9kZSA9PT0gJzNkJyA/IDEuMCA6IDAuMDtcbiAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QudG9nZ2xlKCdtb2RlLTNkJywgbW9kZSA9PT0gJzNkJyk7XG4gICAgdGhpcy51aS5zZXRWaWV3TW9kZShtb2RlLCB0aGlzLnNpbS5hY3RpdmUpO1xuXG4gICAgaWYgKG1vZGUgPT09ICcyZCcpIHtcbiAgICAgIHRoaXMuc2ltLnN0b3AoKTtcbiAgICAgIHRoaXMuY29udHJvbHMuZW5hYmxlUm90YXRlID0gZmFsc2U7XG4gICAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZVBhbiA9IHRydWU7XG4gICAgICB0aGlzLmNhbVRhcmdldExvb2suc2V0KDAsIDAsIDApO1xuICAgICAgLy8gRml0IGZ1bGwgNDB4NDAgcXVhZCBzaGVldCBzcXVhcmVseSB3aXRoIE5vcnRoIHN0cmFpZ2h0IHVwXG4gICAgICBjb25zdCBhc3BlY3QgPSBNYXRoLm1heCgwLjYsIHdpbmRvdy5pbm5lcldpZHRoIC8gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KSk7XG4gICAgICBjb25zdCBkaXN0ID0gYXNwZWN0IDwgMS4xNSA/IDU4IC8gYXNwZWN0IDogNTU7XG4gICAgICB0aGlzLmNhbVRhcmdldFBvcy5zZXQoMCwgZGlzdCwgMC4xNSk7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMCwgZGlzdCwgMC4xNSk7XG4gICAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5zZXQoMCwgMCwgMCk7XG4gICAgICB0aGlzLmNhbWVyYS51cC5zZXQoMCwgMSwgMCk7XG4gICAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMCwgMCk7XG4gICAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICAgICAgdGhpcy5jYW1MZXJwQWN0aXZlID0gZmFsc2U7XG4gICAgICBpZiAocHJldiA9PT0gJzNkJyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnbW9ycGgyZCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJhaWwuaGlkZVByZXZpZXcoKTtcbiAgICAgIHRoaXMudWkudXBkYXRlQ3Vyc29yVG9vbHRpcChudWxsLCAwLCAwKTtcbiAgICAgIHRoaXMuY29udHJvbHMuZW5hYmxlUm90YXRlID0gdHJ1ZTtcbiAgICAgIHRoaXMuY29udHJvbHMuZW5hYmxlUGFuID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0TG9vay5zZXQoMCwgMy4wLCAwKTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0UG9zLnNldCgtMjIsIDI0LCAzMCk7XG4gICAgICB0aGlzLmNhbUxlcnBBY3RpdmUgPSB0cnVlO1xuICAgICAgaWYgKHByZXYgPT09ICcyZCcgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ21vcnBoM2QnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVZpZXdNb2RlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbS5hY3RpdmUpIHtcbiAgICAgIHRoaXMuc2ltLnN0b3AoKTtcbiAgICAgIHRoaXMuc2V0Vmlld01vZGUoJzJkJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2V0Vmlld01vZGUodGhpcy52aWV3TW9kZSA9PT0gJzJkJyA/ICczZCcgOiAnMmQnKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGVzdEJ1dHRvbigpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIGlmICh0aGlzLnNpbS5hY3RpdmUpIHtcbiAgICAgIHRoaXMuc2ltLnN0b3AoKTtcbiAgICAgIHRoaXMudWkuc2V0Vmlld01vZGUodGhpcy52aWV3TW9kZSwgZmFsc2UpO1xuICAgICAgdGhpcy51aS5zaG93U3RhdHVzKCdTaW11bGF0aW9uIHN0b3BwZWQgXHUyMDE0IHJldHVybiB0byAyRCBNYXAgdG8gZWRpdCB3YXlwb2ludHMuJywgJ2luZm8nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50cmFpbC5zZWdtZW50cy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2FybicsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgdGhpcy51aS5zaG93U3RhdHVzKCdQbG90IGF0IGxlYXN0IG9uZSB0cmFpbCBzZWdtZW50IGZyb20gdGhlIFRyYWlsaGVhZCBmaXJzdCEnLCAnd2FybicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudWkuaGlkZVJlc3VsdCgpO1xuICAgIGlmICh0aGlzLnZpZXdNb2RlICE9PSAnM2QnKSB7XG4gICAgICB0aGlzLnNldFZpZXdNb2RlKCczZCcpO1xuICAgIH1cbiAgICB0aGlzLnNpbS5zdGFydCgpO1xuICAgIHRoaXMudWkuc2V0Vmlld01vZGUoJzNkJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVVuZG8oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLmFjdGl2ZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnRyYWlsLnVuZG8oKSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1bmRvJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgIHRoaXMucmVmcmVzaFRlbGVtZXRyeSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2xlYXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLmFjdGl2ZSkge1xuICAgICAgdGhpcy5zaW0uc3RvcCgpO1xuICAgIH1cbiAgICB0aGlzLnRyYWlsLmNsZWFyKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd1bmRvJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICB0aGlzLnVpLnNldFZpZXdNb2RlKHRoaXMudmlld01vZGUsIGZhbHNlKTtcbiAgICB0aGlzLnJlZnJlc2hUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3ljbGVXZWF0aGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IG9yZGVyOiBXZWF0aGVyTW9kZVtdID0gWydjbGVhcicsICdyYWluJywgJ2ZvZyddO1xuICAgIGNvbnN0IG5leHQgPSBvcmRlclsob3JkZXIuaW5kZXhPZih0aGlzLndlYXRoZXIpICsgMSkgJSBvcmRlci5sZW5ndGhdO1xuICAgIHRoaXMuc2V0V2VhdGhlcihuZXh0KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0V2VhdGhlcih3ZWF0aGVyOiBXZWF0aGVyTW9kZSk6IHZvaWQge1xuICAgIHRoaXMud2VhdGhlciA9IHdlYXRoZXI7XG4gICAgdGhpcy51aS5zZXRXZWF0aGVyKHdlYXRoZXIpO1xuICAgIHRoaXMuYXVkaW8uc2V0UmFpbkFtYmllbmNlKHdlYXRoZXIgPT09ICdyYWluJyk7XG5cbiAgICBpZiAod2VhdGhlciA9PT0gJ3JhaW4nKSB7XG4gICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHg2ZTg1OTkpO1xuICAgICAgdGhpcy5mb2cuY29sb3Iuc2V0SGV4KDB4NmU4NTk5KTtcbiAgICAgIHRoaXMuZm9nLmRlbnNpdHkgPSAwLjAxMjtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuMjU7XG4gICAgICB0aGlzLmRpckxpZ2h0LmludGVuc2l0eSA9IDEuNTU7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnVpLnNob3dTdGF0dXMoXG4gICAgICAgICAgYEhlYXZ5IFJhaW4gYWN0aXZlIFx1MjAxNCBwYXRocyBiZWxvdyAke3RoaXMubGV2ZWwuZmxvb2RFbGV2YXRpb259bSByaXNrIHZhbGxleSB3YXNob3V0IWAsXG4gICAgICAgICAgJ3dhcm4nLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAod2VhdGhlciA9PT0gJ2ZvZycpIHtcbiAgICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcigweGQ1ZGVlMCk7XG4gICAgICB0aGlzLmZvZy5jb2xvci5zZXRIZXgoMHhkNWRlZTApO1xuICAgICAgdGhpcy5mb2cuZGVuc2l0eSA9IDAuMDI0O1xuICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS42NTtcbiAgICAgIHRoaXMuZGlyTGlnaHQuaW50ZW5zaXR5ID0gMS4zNTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMudWkuc2hvd1N0YXR1cygnRGVuc2UgTW91bnRhaW4gRm9nIFx1MjAxNCB2aXNpYmlsaXR5IHJlZHVjZWQgYWNyb3NzIGhpZ2ggcmlkZ2VzIScsICdpbmZvJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcigweGM4ZGNmMCk7XG4gICAgICB0aGlzLmZvZy5jb2xvci5zZXRIZXgoMHhjOGRjZjApO1xuICAgICAgdGhpcy5mb2cuZGVuc2l0eSA9IDAuMDA0NTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuNTU7XG4gICAgICB0aGlzLmRpckxpZ2h0LmludGVuc2l0eSA9IDIuNjU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoVGVsZW1ldHJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IHN1bW1hcnkgPSB0aGlzLnRyYWlsLmdldFN1bW1hcnkoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRlbGVtZXRyeSh0aGlzLmxldmVsLCBzdW1tYXJ5LCB0aGlzLmN1cnJlbnRIb3ZlckVsZXYpO1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub01hcFhaKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHo6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IG5kYyA9IG5ldyBUSFJFRS5WZWN0b3IyKFxuICAgICAgKChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpICogMiAtIDEsXG4gICAgICAtKChjbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDEsXG4gICAgKTtcbiAgICB0aGlzLnJheWNhc3Rlci5zZXRGcm9tQ2FtZXJhKG5kYywgdGhpcy5jYW1lcmEpO1xuICAgIGNvbnN0IGhpdCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgaWYgKCF0aGlzLnJheWNhc3Rlci5yYXkuaW50ZXJzZWN0UGxhbmUodGhpcy5tYXBQbGFuZSwgaGl0KSkgcmV0dXJuIG51bGw7XG4gICAgaWYgKE1hdGguYWJzKGhpdC54KSA+IEhBTEZfTUFQIC0gMC41IHx8IE1hdGguYWJzKGhpdC56KSA+IEhBTEZfTUFQIC0gMC41KSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyB4OiBoaXQueCwgejogaGl0LnogfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0KCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudmlld01vZGUgIT09ICcyZCcgfHwgdGhpcy5zaW0uYWN0aXZlKSByZXR1cm47XG4gICAgICBpZiAoZS5idXR0b24gIT09IDAgJiYgZS5wb2ludGVyVHlwZSA9PT0gJ21vdXNlJykgcmV0dXJuO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd25Qb3MgPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG4gICAgICBjb25zdCBwdCA9IHRoaXMuc2NyZWVuVG9NYXBYWihlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAocHQpIHtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nVHJhaWwgPSB0cnVlO1xuICAgICAgICB0aGlzLmxhc3REcmFnUHQgPSBwdDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudmlld01vZGUgIT09ICcyZCcgfHwgdGhpcy5zaW0uYWN0aXZlKSB7XG4gICAgICAgIHRoaXMudWkudXBkYXRlQ3Vyc29yVG9vbHRpcChudWxsLCAwLCAwKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgcHQgPSB0aGlzLnNjcmVlblRvTWFwWFooZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKCFwdCkge1xuICAgICAgICB0aGlzLnRyYWlsLmhpZGVQcmV2aWV3KCk7XG4gICAgICAgIHRoaXMudWkudXBkYXRlQ3Vyc29yVG9vbHRpcChudWxsLCAwLCAwKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5jdXJyZW50SG92ZXJFbGV2ID0gdGhpcy5sZXZlbC5nZXRFbGV2YXRpb24ocHQueCwgcHQueik7XG4gICAgICBjb25zdCBwcmV2aWV3ID0gdGhpcy50cmFpbC51cGRhdGVQcmV2aWV3KHB0LngsIHB0LnopO1xuICAgICAgdGhpcy51aS51cGRhdGVDdXJzb3JUb29sdGlwKHByZXZpZXcsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIHRoaXMucmVmcmVzaFRlbGVtZXRyeSgpO1xuXG4gICAgICAvLyBEcmFnLXRvLXBsb3Qgd2F5cG9pbnRzIHNtb290aGx5IGV2ZXJ5IH4zLjQgd29ybGQgdW5pdHNcbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdUcmFpbCAmJiB0aGlzLmxhc3REcmFnUHQpIHtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QocHQueCAtIHRoaXMubGFzdERyYWdQdC54LCBwdC56IC0gdGhpcy5sYXN0RHJhZ1B0LnopO1xuICAgICAgICBpZiAoZGlzdCA+IDMuNikge1xuICAgICAgICAgIHRoaXMucGxhY2VXYXlwb2ludEF0KHB0LngsIHB0LnopO1xuICAgICAgICAgIHRoaXMubGFzdERyYWdQdCA9IHB0O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nVHJhaWwpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1RyYWlsID0gZmFsc2U7XG4gICAgICB0aGlzLmxhc3REcmFnUHQgPSBudWxsO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy52aWV3TW9kZSAhPT0gJzJkJyB8fCB0aGlzLnNpbS5hY3RpdmUpIHJldHVybjtcbiAgICAgIGNvbnN0IG1vdmVEaXN0ID0gTWF0aC5oeXBvdChcbiAgICAgICAgZS5jbGllbnRYIC0gdGhpcy5wb2ludGVyRG93blBvcy54LFxuICAgICAgICBlLmNsaWVudFkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnksXG4gICAgICApO1xuICAgICAgaWYgKG1vdmVEaXN0IDwgMTIpIHtcbiAgICAgICAgY29uc3QgcHQgPSB0aGlzLnNjcmVlblRvTWFwWFooZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICBpZiAocHQpIHRoaXMucGxhY2VXYXlwb2ludEF0KHB0LngsIHB0LnopO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUuY29kZSA9PT0gJ0tleVonIHx8IGUuY29kZSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVVbmRvKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVInKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQ2xlYXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0RpZ2l0MycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZVZpZXdNb2RlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVQnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlVGVzdEJ1dHRvbigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlXJykge1xuICAgICAgICB0aGlzLmN5Y2xlV2VhdGhlcigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlMJykge1xuICAgICAgICB0aGlzLnVpLnRvZ2dsZUxlZ2VuZCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVdheXBvaW50QXQod3g6IG51bWJlciwgd3o6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNlZyA9IHRoaXMudHJhaWwuYWRkV2F5cG9pbnQod3gsIHd6KTtcbiAgICBpZiAoIXNlZykgcmV0dXJuO1xuICAgIGlmIChzZWcuc3RhdHVzID09PSAnY2xpZmYnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3dhcm4nLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgIHRoaXMudWkuc2hvd1N0YXR1cyhcbiAgICAgICAgYENsaWZmLUdyYWRlIEZhaWx1cmUhICR7c2VnLm1heEdyYWRlLnRvRml4ZWQoMCl9JSBleGNlZWRzICR7dGhpcy5sZXZlbC5tYXhHcmFkZX0lIG1heCBcdTIwMTQgY2xpY2sgVW5kbyBhbmQgc3dpdGNoYmFjayFgLFxuICAgICAgICAnd2FybicsXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoc2VnLnN0YXR1cyA9PT0gJ2hhemFyZCcpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnd2FybicsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgdGhpcy51aS5zaG93U3RhdHVzKFxuICAgICAgICAnRGVlcCBTdHJlYW0gQ3Jvc3NpbmchIFVuZG8gYW5kIGNyb3NzIGluc2lkZSBhIGRhc2hlZCBGb3JkIC8gQnJpZGdlIHpvbmUuJyxcbiAgICAgICAgJ3dhcm4nLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHNlZy50by5pc0hlbGlwYWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogMS4yNSB9KTtcbiAgICAgIHRoaXMudWkuc2hvd1N0YXR1cyhcbiAgICAgICAgJ0hlbGlwYWQgY29ubmVjdGVkISBDbGljayBcIlRlc3QgUm91dGUgKDNEKVwiIHRvIGV4dHJ1ZGUgdGVycmFpbiBhbmQgbGF1bmNoIGhpa2VycyEnLFxuICAgICAgICAnZ29vZCcsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNywgaml0dGVyOiAwLjA4IH0pO1xuICAgICAgaWYgKHNlZy5oYXNCcmlkZ2UpIHtcbiAgICAgICAgdGhpcy51aS5zaG93U3RhdHVzKCdUaW1iZXIgZm9vdGJyaWRnZSBzaXRlZCBhY3Jvc3MgdGhlIEZvcmQgWm9uZSEnLCAnZ29vZCcsIDI2MDApO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnJlZnJlc2hUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcbiAgICBpZiAodGhpcy52aWV3TW9kZSA9PT0gJzNkJykge1xuICAgICAgY29uc3QgcnggPSBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuMiA/IHBhZC5heGVzWzBdIDogMDtcbiAgICAgIGNvbnN0IHJ5ID0gTWF0aC5hYnMocGFkLmF4ZXNbMV0gPz8gMCkgPiAwLjIgPyBwYWQuYXhlc1sxXSA6IDA7XG4gICAgICBpZiAocnggIT09IDAgfHwgcnkgIT09IDApIHtcbiAgICAgICAgdGhpcy5jYW1MZXJwQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnN0IG9mZnNldCA9IHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNsb25lKCkuc3ViKHRoaXMuY29udHJvbHMudGFyZ2V0KTtcbiAgICAgICAgb2Zmc2V0LmFwcGx5QXhpc0FuZ2xlKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDEsIDApLCAtcnggKiBkdCAqIDEuNCk7XG4gICAgICAgIG9mZnNldC55ID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oNDgsIG9mZnNldC55ICsgcnkgKiBkdCAqIDE0KSk7XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5jb250cm9scy50YXJnZXQpLmFkZChvZmZzZXQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFNtb290aCAyRCA8LT4gM0QgbW9ycGggaW50ZXJwb2xhdGlvblxuICAgIGNvbnN0IGRpZmYgPSB0aGlzLnRhcmdldEV4dHJ1c2lvblQgLSB0aGlzLmV4dHJ1c2lvblQ7XG4gICAgaWYgKE1hdGguYWJzKGRpZmYpID4gMC4wMDEpIHtcbiAgICAgIHRoaXMuZXh0cnVzaW9uVCArPSBkaWZmICogTWF0aC5taW4oMSwgZHQgKiA0LjgpO1xuICAgICAgaWYgKE1hdGguYWJzKHRoaXMudGFyZ2V0RXh0cnVzaW9uVCAtIHRoaXMuZXh0cnVzaW9uVCkgPCAwLjAwMikge1xuICAgICAgICB0aGlzLmV4dHJ1c2lvblQgPSB0aGlzLnRhcmdldEV4dHJ1c2lvblQ7XG4gICAgICB9XG4gICAgICB0aGlzLnRlcnJhaW4uc2V0RXh0cnVzaW9uKHRoaXMuZXh0cnVzaW9uVCk7XG4gICAgICB0aGlzLnRyYWlsLnNldEV4dHJ1c2lvbih0aGlzLmV4dHJ1c2lvblQpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBkaW9yYW1hIG9yYml0IG9uIFRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU9yYml0QW5nbGUgKz0gZHQgKiAwLjE2O1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KFxuICAgICAgICBNYXRoLmNvcyh0aGlzLnRpdGxlT3JiaXRBbmdsZSkgKiAzOCxcbiAgICAgICAgMjQsXG4gICAgICAgIE1hdGguc2luKHRoaXMudGl0bGVPcmJpdEFuZ2xlKSAqIDM4LFxuICAgICAgKTtcbiAgICAgIHRoaXMuY2FtZXJhLmxvb2tBdCgwLCAzLjUsIDApO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jYW1MZXJwQWN0aXZlKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsIGR0ICogNS4yKTtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmxlcnAodGhpcy5jYW1UYXJnZXRQb3MsIGFscGhhKTtcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LmxlcnAodGhpcy5jYW1UYXJnZXRMb29rLCBhbHBoYSk7XG4gICAgICBpZiAoXG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmRpc3RhbmNlVG8odGhpcy5jYW1UYXJnZXRQb3MpIDwgMC4yNSAmJlxuICAgICAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5kaXN0YW5jZVRvKHRoaXMuY2FtVGFyZ2V0TG9vaykgPCAwLjI1XG4gICAgICApIHtcbiAgICAgICAgdGhpcy5jYW1MZXJwQWN0aXZlID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgICAgIHRoaXMuY29udHJvbHMudXBkYXRlKCk7XG4gICAgfVxuXG4gICAgdGhpcy50ZXJyYWluLnVwZGF0ZVdhdGVyKGR0LCB0aGlzLndlYXRoZXIpO1xuICAgIHRoaXMuc2ltLnVwZGF0ZShkdCwgdGhpcy53ZWF0aGVyLCB0aGlzLmV4dHJ1c2lvblQpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKHRpbWU6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy50aW1lci51cGRhdGUodGltZSk7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCB0aGlzLnRpbWVyLmdldERlbHRhKCkpKTtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3IC8gaDtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHcsIGgsIGZhbHNlKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnZpZXdNb2RlID09PSAnMmQnKSB7XG4gICAgICBjb25zdCBhc3BlY3QgPSBNYXRoLm1heCgwLjYsIHcgLyBoKTtcbiAgICAgIGNvbnN0IGRpc3QgPSBhc3BlY3QgPCAxLjE1ID8gNTggLyBhc3BlY3QgOiA1NjtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0UG9zLnNldCgwLCBkaXN0LCAwLjAxKTtcbiAgICAgIHRoaXMuY2FtTGVycEFjdGl2ZSA9IHRydWU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIGNvbnN0IHN1bW1hcnkgPSB0aGlzLnRyYWlsLmdldFN1bW1hcnkoKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtb2RlOiB0aGlzLnZpZXdNb2RlLFxuICAgICAgd2VhdGhlcjogdGhpcy53ZWF0aGVyLFxuICAgICAgbGV2ZWxJZDogdGhpcy5sZXZlbC5pZCxcbiAgICAgIHNjb3JlOiB0aGlzLnRvdGFsU2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHdheXBvaW50czogdGhpcy50cmFpbC53YXlwb2ludHMubGVuZ3RoLFxuICAgICAgcmVhY2hlc0hlbGlwYWQ6IHN1bW1hcnkucmVhY2hlc0hlbGlwYWQsXG4gICAgICBtYXhHcmFkZTogTnVtYmVyKHN1bW1hcnkubWF4R3JhZGUudG9GaXhlZCgxKSksXG4gICAgICB0b3RhbExlbmd0aDogTWF0aC5yb3VuZChzdW1tYXJ5LnRvdGFsTGVuZ3RoTWV0ZXJzKSxcbiAgICAgIHRlc3Rpbmc6IHRoaXMuc2ltLmFjdGl2ZSxcbiAgICAgIGhpa2VyUHJvZ3Jlc3M6IE51bWJlcih0aGlzLnNpbS5wcm9ncmVzcy50b0ZpeGVkKDIpKSxcbiAgICAgIHBsYXllcjogdGhpcy5zaW0uZ2V0TGVhZFBvc2l0aW9uKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgIG1vZGU6ICczZCcsXG4gICAgICAgIHdlYXRoZXI6ICdjbGVhcicsXG4gICAgICAgIGxldmVsSWQ6IDEsXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgd2F5cG9pbnRzOiAxLFxuICAgICAgICByZWFjaGVzSGVsaXBhZDogZmFsc2UsXG4gICAgICAgIG1heEdyYWRlOiAwLFxuICAgICAgICB0b3RhbExlbmd0aDogMCxcbiAgICAgICAgdGVzdGluZzogZmFsc2UsXG4gICAgICAgIGhpa2VyUHJvZ3Jlc3M6IDAsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwLCB6OiAwIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbigxIC8gNjApO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIGxvYWRMZXZlbDogKGlkOiBudW1iZXIpID0+IHRoaXMubG9hZExldmVsKGlkKSxcbiAgICAgIHNldFZpZXdNb2RlOiAobW9kZTogVmlld01vZGUpID0+IHRoaXMuc2V0Vmlld01vZGUobW9kZSksXG4gICAgICBzZXRXZWF0aGVyOiAodzogV2VhdGhlck1vZGUpID0+IHRoaXMuc2V0V2VhdGhlcih3KSxcbiAgICAgIHBsb3RTYW1wbGVSb3V0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnRyYWlsLnBsb3RTYW1wbGVSb3V0ZSgpO1xuICAgICAgICB0aGlzLnJlZnJlc2hUZWxlbWV0cnkoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydFRlc3Q6ICgpID0+IHRoaXMuaGFuZGxlVGVzdEJ1dHRvbigpLFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IENvbnRvdXJUcmFpbGJsYXplckFwcCgpO1xudm9pZCBhcHAuaW5pdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTGV2ZWxDb25maWcsIFN0cmVhbVBvaW50IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNQVBfU0laRSA9IDQwOyAvLyB3b3JsZCB1bml0cyAoLTIwIHRvICsyMClcbmV4cG9ydCBjb25zdCBIQUxGX01BUCA9IE1BUF9TSVpFIC8gMjtcbmV4cG9ydCBjb25zdCBNRVRFUlNfUEVSX1VOSVQgPSAzMi4wOyAvLyA0MCB1bml0cyA9IDEsMjgwbSBuYXRpb25hbCBwYXJrIHF1YWQgc2VjdG9yXG5leHBvcnQgY29uc3QgRUxFVl9TQ0FMRV9ZID0gMC4wNjg7IC8vIDEwMG0gcmlzZSA9IDYuOCB3b3JsZCB1bml0c1xuXG5mdW5jdGlvbiBnYXVzcyh4OiBudW1iZXIsIHo6IG51bWJlciwgY3g6IG51bWJlciwgY3o6IG51bWJlciwgcng6IG51bWJlciwgcno6IG51bWJlciwgaDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgZHggPSAoeCAtIGN4KSAvIHJ4O1xuICBjb25zdCBkeiA9ICh6IC0gY3opIC8gcno7XG4gIHJldHVybiBoICogTWF0aC5leHAoLShkeCAqIGR4ICsgZHogKiBkeikpO1xufVxuXG5mdW5jdGlvbiBzbW9vdGhzdGVwKGVkZ2UwOiBudW1iZXIsIGVkZ2UxOiBudW1iZXIsIHg6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoeCAtIGVkZ2UwKSAvIChlZGdlMSAtIGVkZ2UwKSkpO1xuICByZXR1cm4gdCAqIHQgKiAoMyAtIDIgKiB0KTtcbn1cblxuLyoqIERpc3RhbmNlIGZyb20gcG9pbnQgKHgsIHopIHRvIHBvbHlsaW5lIHN0cmVhbVBhdGggKi9cbmV4cG9ydCBmdW5jdGlvbiBkaXN0YW5jZVRvU3RyZWFtKFxuICB4OiBudW1iZXIsXG4gIHo6IG51bWJlcixcbiAgc3RyZWFtUGF0aDogU3RyZWFtUG9pbnRbXSxcbik6IHsgZGlzdDogbnVtYmVyOyB3aWR0aDogbnVtYmVyOyBkZWVwOiBib29sZWFuOyBjbG9zZXN0WDogbnVtYmVyOyBjbG9zZXN0WjogbnVtYmVyIH0ge1xuICBpZiAoc3RyZWFtUGF0aC5sZW5ndGggPCAyKSB7XG4gICAgcmV0dXJuIHsgZGlzdDogOTk5LCB3aWR0aDogMCwgZGVlcDogZmFsc2UsIGNsb3Nlc3RYOiB4LCBjbG9zZXN0WjogeiB9O1xuICB9XG4gIGxldCBiZXN0RGlzdCA9IDk5OTtcbiAgbGV0IGJlc3RXaWR0aCA9IDA7XG4gIGxldCBiZXN0RGVlcCA9IGZhbHNlO1xuICBsZXQgYmVzdFggPSB4O1xuICBsZXQgYmVzdFogPSB6O1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyZWFtUGF0aC5sZW5ndGggLSAxOyBpKyspIHtcbiAgICBjb25zdCBhID0gc3RyZWFtUGF0aFtpXTtcbiAgICBjb25zdCBiID0gc3RyZWFtUGF0aFtpICsgMV07XG4gICAgY29uc3QgdnggPSBiLnggLSBhLng7XG4gICAgY29uc3QgdnogPSBiLnogLSBhLno7XG4gICAgY29uc3QgbGVuU3EgPSB2eCAqIHZ4ICsgdnogKiB2ejtcbiAgICBsZXQgdCA9IDA7XG4gICAgaWYgKGxlblNxID4gMWUtNikge1xuICAgICAgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsICgoeCAtIGEueCkgKiB2eCArICh6IC0gYS56KSAqIHZ6KSAvIGxlblNxKSk7XG4gICAgfVxuICAgIGNvbnN0IHB4ID0gYS54ICsgdnggKiB0O1xuICAgIGNvbnN0IHB6ID0gYS56ICsgdnogKiB0O1xuICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHggLSBweCwgeiAtIHB6KTtcbiAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICBiZXN0V2lkdGggPSBhLndpZHRoICsgKGIud2lkdGggLSBhLndpZHRoKSAqIHQ7XG4gICAgICBiZXN0RGVlcCA9IHQgPCAwLjUgPyBhLmRlZXAgOiBiLmRlZXA7XG4gICAgICBiZXN0WCA9IHB4O1xuICAgICAgYmVzdFogPSBwejtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHsgZGlzdDogYmVzdERpc3QsIHdpZHRoOiBiZXN0V2lkdGgsIGRlZXA6IGJlc3REZWVwLCBjbG9zZXN0WDogYmVzdFgsIGNsb3Nlc3RaOiBiZXN0WiB9O1xufVxuXG4vLyBMZXZlbCAxOiBQaW5lIFJpZGdlIFN3aXRjaGJhY2tzXG4vLyBDbGVhciBjb25jZW50cmljIHBlYWsgaW4gTkUsIHN0ZWVwIGNlbnRyYWwgZXNjYXJwbWVudCBiZXR3ZWVuIFRyYWlsaGVhZCAoU1cpIGFuZCBIZWxpcGFkIChORSkuXG4vLyBHZW50bGUgd2VzdGVybiAmIHNvdXRoZXJuIHNob3VsZGVycyBhbGxvdyBjbGFzc2ljIHN3aXRjaGJhY2tzIDw9IDEyJSBncmFkZS5cbmNvbnN0IGxldmVsMVN0cmVhbTogU3RyZWFtUG9pbnRbXSA9IFtcbiAgeyB4OiAxNi41LCB6OiAtMTUuMCwgd2lkdGg6IDAuNywgZGVlcDogZmFsc2UgfSxcbiAgeyB4OiAxNC4wLCB6OiAtNi4wLCB3aWR0aDogMC45LCBkZWVwOiBmYWxzZSB9LFxuICB7IHg6IDEyLjIsIHo6IDMuNSwgd2lkdGg6IDEuMSwgZGVlcDogZmFsc2UgfSxcbiAgeyB4OiAxMS4wLCB6OiAxMi4wLCB3aWR0aDogMS4yNSwgZGVlcDogZmFsc2UgfSxcbiAgeyB4OiAxMy41LCB6OiAxOS41LCB3aWR0aDogMS40LCBkZWVwOiBmYWxzZSB9LFxuXTtcblxuY29uc3QgTEVWRUxfMTogTGV2ZWxDb25maWcgPSB7XG4gIGlkOiAxLFxuICBuYW1lOiAnUGluZSBSaWRnZSBTd2l0Y2hiYWNrcycsXG4gIHN1YnRpdGxlOiAnU2VjdG9yIDAxIFx1MjAyMiBSaWRnZSAmIEVzY2FycG1lbnQnLFxuICBicmllZjogJ1Bsb3QgYW4gYWNjZXNzaWJsZSB0cmFpbCAoXHUyMjY0MTUlIGdyYWRlKSBmcm9tIHRoZSBUcmFpbGhlYWQgdG8gdGhlIFN1bW1pdCBIZWxpcGFkLiBBdm9pZCB0aGUgc2hlZXIgY2VudHJhbCBjbGlmZiEnLFxuICBoaW50OiAnVGlnaHRseSBwYWNrZWQgY29udG91ciBsaW5lcyBtYXJrIGEgc2hlZXIgY2xpZmYuIFdpbmQgYWNyb3NzIGNvbnRvdXJzIGluIHN3aXRjaGJhY2tzIHRvIGtlZXAgc2xvcGUgZ2VudGxlLicsXG4gIG1heEdyYWRlOiAxNSxcbiAgYnVkZ2V0TWV0ZXJzOiAxNTUwLFxuICBiYXNlRWxldmF0aW9uOiAxMDAsXG4gIGNvbnRvdXJJbnRlcnZhbDogMTAsXG4gIGZsb29kRWxldmF0aW9uOiAxMTIsXG4gIHRyYWlsaGVhZDogeyB4OiAtMTMuNSwgejogMTIuNSB9LFxuICBoZWxpcGFkOiB7IHg6IDQuNSwgejogLTEwLjUgfSxcbiAgZm9yZFpvbmVzOiBbXSxcbiAgc2NlbmljU3BvdHM6IFtcbiAgICB7IHg6IC0xMC4wLCB6OiAtNi4wLCByYWRpdXM6IDIuOCwgbGFiZWw6ICdXZXN0IE92ZXJsb29rJyB9LFxuICBdLFxuICBsYWJlbHM6IFtcbiAgICB7IHg6IDUuMCwgejogLTE0LjgsIHRleHQ6ICdQSU5FIFNVTU1JVCcsIHN1YnRleHQ6ICcyNTJtJywga2luZDogJ3BlYWsnIH0sXG4gICAgeyB4OiAtMy4yLCB6OiAxLjUsIHRleHQ6ICdTSEVFUiBFU0NBUlBNRU5UJywgc3VidGV4dDogJ1RpZ2h0IENvbnRvdXJzJywga2luZDogJ2NsaWZmJyB9LFxuICAgIHsgeDogMTMuNSwgejogNi4wLCB0ZXh0OiAnRUFTVCBDUkVFSycsIHN1YnRleHQ6ICdWLVZhbGxleScsIGtpbmQ6ICd2YWxsZXknIH0sXG4gIF0sXG4gIHN0cmVhbVBhdGg6IGxldmVsMVN0cmVhbSxcbiAgZ2V0RWxldmF0aW9uKHg6IG51bWJlciwgejogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAvLyBCcm9hZCBzdW1taXQgcGxhdGVhdSBpbiB0aGUgbm9ydGgtZWFzdFxuICAgIGxldCBoID0gMTA0O1xuICAgIC8vIEdlbnRsZSBzb3V0aHdlc3QtdG8tbm9ydGhlYXN0IHJpc2VcbiAgICBoICs9IHNtb290aHN0ZXAoMTYsIC0xNSwgeikgKiAyODtcbiAgICAvLyBNYWluIFBpbmUgU3VtbWl0IGRvbWUgKGNvbmNlbnRyaWMgbG9vcHMgYXJvdW5kICg0LjUsIC0xMS41KSlcbiAgICBoICs9IGdhdXNzKHgsIHosIDQuNSwgLTExLjUsIDEyLjIsIDEwLjIsIDgyKTtcbiAgICAvLyBTZWNvbmRhcnkgd2VzdGVybiBzaG91bGRlciBmb3IgZ2VudGxlIHN3aXRjaGJhY2tzXG4gICAgaCArPSBnYXVzcyh4LCB6LCAtMTAuNSwgLTUuNSwgMTAuNSwgMTAuNSwgMjQpO1xuICAgIC8vIFN0ZWVwIGNlbnRyYWwgY2xpZmYgZXNjYXJwbWVudCBkaXJlY3RseSBibG9ja2luZyBzdHJhaWdodCBTVyAtPiBORSByb3V0ZSAoPjI2JSBncmFkZSEpXG4gICAgY29uc3QgY2xpZmZBeGlzID0gKHggKyAyLjUpICogMC42NSAtICh6IC0gMS41KSAqIDAuNzY7XG4gICAgY29uc3QgY2xpZmZNYXNrID0gTWF0aC5leHAoLU1hdGgucG93KCh4ICsgMi41KSAvIDcuMiwgMikgLSBNYXRoLnBvdygoeiAtIDEuNSkgLyA1LjUsIDIpKTtcbiAgICBoICs9IHNtb290aHN0ZXAoLTEuMSwgMS4xLCBjbGlmZkF4aXMpICogNjggKiBjbGlmZk1hc2s7XG4gICAgLy8gQ2FydmUgc3VidGxlIFYtc2hhcGVkIGVhc3Rlcm4gdmFsbGV5IGFyb3VuZCBzdHJlYW1cbiAgICBjb25zdCBzdCA9IGRpc3RhbmNlVG9TdHJlYW0oeCwgeiwgbGV2ZWwxU3RyZWFtKTtcbiAgICBoIC09IDI0ICogTWF0aC5leHAoLShzdC5kaXN0ICogc3QuZGlzdCkgLyAxNC4wKTtcbiAgICAvLyBHZW50bGUgb3JnYW5pYyB1bmR1bGF0aW9uXG4gICAgaCArPSAyLjAgKiBNYXRoLnNpbih4ICogMC4yNCkgKiBNYXRoLmNvcyh6ICogMC4yMik7XG4gICAgcmV0dXJuIE1hdGgubWF4KDk2LCBoKTtcbiAgfSxcbn07XG5cbi8vIExldmVsIDI6IENlZGFyIENyZWVrIEdvcmdlXG4vLyBQcm9taW5lbnQgVi1zaGFwZWQgdmFsbGV5IHN0cmVhbSBzcGxpdHRpbmcgdGhlIG1hcCB3aXRoIHVwc3RyZWFtLXBvaW50aW5nIFYtY29udG91cnMhXG4vLyBFYXN0IGNhbnlvbiB3YWxsIGlzIGEgc2hlZXIgY2xpZmY7IFdlc3Qgc2xvcGUgaXMgZ2VudGxlci4gVHdvIHRpbWJlciBmb3JkIHpvbmVzIGNyb3NzIHRoZSBjcmVlay5cbmNvbnN0IGxldmVsMlN0cmVhbTogU3RyZWFtUG9pbnRbXSA9IFtcbiAgeyB4OiAtMTYuMCwgejogLTE4LjUsIHdpZHRoOiAwLjksIGRlZXA6IGZhbHNlIH0sXG4gIHsgeDogLTkuNSwgejogLTExLjAsIHdpZHRoOiAxLjE1LCBkZWVwOiBmYWxzZSB9LFxuICB7IHg6IC0zLjAsIHo6IC0zLjAsIHdpZHRoOiAxLjQsIGRlZXA6IHRydWUgfSxcbiAgeyB4OiAyLjUsIHo6IDQuNSwgd2lkdGg6IDEuNTUsIGRlZXA6IHRydWUgfSxcbiAgeyB4OiA3LjUsIHo6IDEyLjAsIHdpZHRoOiAxLjcsIGRlZXA6IHRydWUgfSxcbiAgeyB4OiAxMS41LCB6OiAxOS41LCB3aWR0aDogMS44NSwgZGVlcDogdHJ1ZSB9LFxuXTtcblxuY29uc3QgTEVWRUxfMjogTGV2ZWxDb25maWcgPSB7XG4gIGlkOiAyLFxuICBuYW1lOiAnQ2VkYXIgQ3JlZWsgR29yZ2UnLFxuICBzdWJ0aXRsZTogJ1NlY3RvciAwMiBcdTIwMjIgVi1WYWxsZXkgJiBCcmlkZ2UgQ3Jvc3NpbmcnLFxuICBicmllZjogJ0Nyb3NzIENlZGFyIENyZWVrIGF0IGEgbWFya2VkIHNoYWxsb3cgRm9yZCBab25lIChhdXRvLWJ1aWxkcyBhIHRpbWJlciBicmlkZ2UpLCB0aGVuIGNsaW1iIHRvIHRoZSBFYXN0IFJpZGdlIEhlbGlwYWQuJyxcbiAgaGludDogJ0NvbnRvdXIgVi1zaGFwZXMgcG9pbnQgdXBzdHJlYW0hIENyb3NzIHRoZSBjcmVlayBhdCBhIHNoYWxsb3cgRm9yZCBab25lIHRvIGF2b2lkIHN3aWZ0IGRlZXAgY3VycmVudHMuJyxcbiAgbWF4R3JhZGU6IDE1LFxuICBidWRnZXRNZXRlcnM6IDE3NTAsXG4gIGJhc2VFbGV2YXRpb246IDEwMCxcbiAgY29udG91ckludGVydmFsOiAxMCxcbiAgZmxvb2RFbGV2YXRpb246IDExOCxcbiAgdHJhaWxoZWFkOiB7IHg6IC0xMy41LCB6OiAxMy41IH0sXG4gIGhlbGlwYWQ6IHsgeDogMTIuNSwgejogLTExLjUgfSxcbiAgZm9yZFpvbmVzOiBbXG4gICAgeyB4OiAtNy41LCB6OiAtOC41LCByYWRpdXM6IDIuOCwgbGFiZWw6ICdVcHBlciBGb3JkJyB9LFxuICAgIHsgeDogMS4wLCB6OiAyLjQsIHJhZGl1czogMi42LCBsYWJlbDogJ0xvd2VyIEZvcmQnIH0sXG4gIF0sXG4gIHNjZW5pY1Nwb3RzOiBbXG4gICAgeyB4OiAtMTEuNSwgejogLTIuMCwgcmFkaXVzOiAyLjcsIGxhYmVsOiAnQ2FueW9uIE92ZXJsb29rJyB9LFxuICBdLFxuICBsYWJlbHM6IFtcbiAgICB7IHg6IDEyLjUsIHo6IC0xNS41LCB0ZXh0OiAnQ0VEQVIgUEVBSycsIHN1YnRleHQ6ICcyNzhtJywga2luZDogJ3BlYWsnIH0sXG4gICAgeyB4OiAxMC41LCB6OiAxLjUsIHRleHQ6ICdHT1JHRSBXQUxMJywgc3VidGV4dDogJ1NoZWVyIENsaWZmJywga2luZDogJ2NsaWZmJyB9LFxuICAgIHsgeDogLTIuNSwgejogLTIuNSwgdGV4dDogJ0NFREFSIENSRUVLJywgc3VidGV4dDogJ1YgUG9pbnRzIFVwc3RyZWFtJywga2luZDogJ3ZhbGxleScgfSxcbiAgXSxcbiAgc3RyZWFtUGF0aDogbGV2ZWwyU3RyZWFtLFxuICBnZXRFbGV2YXRpb24oeDogbnVtYmVyLCB6OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGxldCBoID0gMTEyO1xuICAgIC8vIEdlbmVyYWwgc2xvcGUgcmlzaW5nIHRvd2FyZCBOb3J0aC1XZXN0IGFuZCBOb3J0aC1FYXN0XG4gICAgaCArPSBzbW9vdGhzdGVwKDE4LCAtMTgsIHopICogNTQ7XG4gICAgLy8gRWFzdCBDZWRhciBQZWFrXG4gICAgaCArPSBnYXVzcyh4LCB6LCAxMi41LCAtMTEuNSwgMTAuOCwgOS44LCA5NCk7XG4gICAgLy8gV2VzdCBmb3Jlc3RlZCBibHVmZlxuICAgIGggKz0gZ2F1c3MoeCwgeiwgLTEyLjUsIC00LjAsIDkuOCwgMTEuMiwgNTgpO1xuICAgIC8vIFN0ZWVwIGdvcmdlIGNsaWZmIGFsb25nIGVhc3Rlcm4gbWlkLXNsb3BlXG4gICAgY29uc3QgY2xpZmZTdGVwID0gc21vb3Roc3RlcCg1LjUsIDguOCwgeCkgKiBNYXRoLmV4cCgtTWF0aC5wb3coKHogLSAxLjUpIC8gNi41LCAyKSk7XG4gICAgaCArPSBjbGlmZlN0ZXAgKiA2ODtcbiAgICAvLyBEZWVwIFYtc2hhcGVkIHN0cmVhbSB2YWxsZXkgY2FydmVkIGFsb25nIENlZGFyIENyZWVrXG4gICAgY29uc3Qgc3QgPSBkaXN0YW5jZVRvU3RyZWFtKHgsIHosIGxldmVsMlN0cmVhbSk7XG4gICAgLy8gVi1zaGFwZWQgbm90Y2ggKGxpbmVhciBhYnMtbGlrZSB2YWxsZXkgcHJvZmlsZSBmb3IgY3Jpc3AgdXBzdHJlYW0gViBjb250b3VycyEpXG4gICAgY29uc3Qgdk5vdGNoID0gNDQgKiBNYXRoLmV4cCgtc3QuZGlzdCAvIDQuNCk7XG4gICAgaCAtPSB2Tm90Y2g7XG4gICAgaCArPSAyLjAgKiBNYXRoLmNvcyh4ICogMC4yMiArIHogKiAwLjE4KTtcbiAgICByZXR1cm4gTWF0aC5tYXgoOTUsIGgpO1xuICB9LFxufTtcblxuLy8gTGV2ZWwgMzogVHdpbiBQZWFrcyBTdG9ybSBQYXNzXG4vLyBUd28gY29uY2VudHJpYyBwZWFrcyBzZXBhcmF0ZWQgYnkgYSBoaWdoIHNhZGRsZSBwYXNzLCB3aXRoIGEgbG93IGZsb29kLXByb25lIGNyZWVrIGJhc2luLlxuLy8gTWlkLXRlc3QgSGVhdnkgUmFpbiBzaGlmdCB0ZXN0cyBsb3ctdmFsbGV5IHdhc2hvdXQgKDwxMjhtKSBhbmQgc3RlZXAgY2xpZmYgYm91bGRlciBoYXphcmRzIVxuY29uc3QgbGV2ZWwzU3RyZWFtOiBTdHJlYW1Qb2ludFtdID0gW1xuICB7IHg6IC0xOS4wLCB6OiAxMi41LCB3aWR0aDogMS4yLCBkZWVwOiBmYWxzZSB9LFxuICB7IHg6IC05LjAsIHo6IDEwLjUsIHdpZHRoOiAxLjQ1LCBkZWVwOiB0cnVlIH0sXG4gIHsgeDogMC41LCB6OiAxMi4wLCB3aWR0aDogMS42NSwgZGVlcDogdHJ1ZSB9LFxuICB7IHg6IDEwLjUsIHo6IDEzLjUsIHdpZHRoOiAxLjgsIGRlZXA6IHRydWUgfSxcbiAgeyB4OiAxOS41LCB6OiAxNS4wLCB3aWR0aDogMS45LCBkZWVwOiB0cnVlIH0sXG5dO1xuXG5jb25zdCBMRVZFTF8zOiBMZXZlbENvbmZpZyA9IHtcbiAgaWQ6IDMsXG4gIG5hbWU6ICdUd2luIFBlYWtzIFN0b3JtIFBhc3MnLFxuICBzdWJ0aXRsZTogJ1NlY3RvciAwMyBcdTIwMjIgU2FkZGxlIFBhc3MgJiBXZWF0aGVyIFNoaWZ0JyxcbiAgYnJpZWY6ICdUaHJlYWQgdGhlIG1vdW50YWluIHNhZGRsZSBiZXR3ZWVuIFR3aW4gUGVha3MgdG8gdGhlIFN1bW1pdCBIZWxpcGFkLiBBIHNwcmluZyBzdG9ybSB3aWxsIGhpdCBtaWQtaGlrZVx1MjAxNHN0YXkgYWJvdmUgdGhlIDEyOG0gZmxvb2QgbGluZSEnLFxuICBoaW50OiAnQ29uY2VudHJpYyBsb29wcyBtYXJrIFR3aW4gUGVha3M7IHRoZSBob3VyZ2xhc3MgY29udG91ciBiZXR3ZWVuIHRoZW0gaXMgYSBTYWRkbGUgUGFzcy4gQXZvaWQgbG93IHZhbGxleSBmbG9vcnMgKDwxMjhtKSBpbiByYWluIScsXG4gIG1heEdyYWRlOiAxNCxcbiAgYnVkZ2V0TWV0ZXJzOiAxOTUwLFxuICBiYXNlRWxldmF0aW9uOiAxMDAsXG4gIGNvbnRvdXJJbnRlcnZhbDogMTAsXG4gIGZsb29kRWxldmF0aW9uOiAxMjgsXG4gIGF1dG9TdG9ybUF0UHJvZ3Jlc3M6IDAuMzYsXG4gIHRyYWlsaGVhZDogeyB4OiAtMTQuNSwgejogNi4wIH0sXG4gIGhlbGlwYWQ6IHsgeDogMTMuNSwgejogLTEyLjAgfSxcbiAgZm9yZFpvbmVzOiBbXG4gICAgeyB4OiAtMTAuNSwgejogMTAuOCwgcmFkaXVzOiAyLjUsIGxhYmVsOiAnQmFzaW4gQnJpZGdlJyB9LFxuICBdLFxuICBzY2VuaWNTcG90czogW1xuICAgIHsgeDogMC4wLCB6OiAtMy41LCByYWRpdXM6IDMuMCwgbGFiZWw6ICdTYWRkbGUgTG9va291dCcgfSxcbiAgXSxcbiAgbGFiZWxzOiBbXG4gICAgeyB4OiAtOC41LCB6OiAtMTIuMCwgdGV4dDogJ1dFU1QgUEVBSycsIHN1YnRleHQ6ICczMThtJywga2luZDogJ3BlYWsnIH0sXG4gICAgeyB4OiAxMy41LCB6OiAtMTUuNSwgdGV4dDogJ0VBU1QgU1VNTUlUJywgc3VidGV4dDogJzMwNG0nLCBraW5kOiAncGVhaycgfSxcbiAgICB7IHg6IDAuMCwgejogLTQuMCwgdGV4dDogJ1NUT1JNIFNBRERMRScsIHN1YnRleHQ6ICdQYXNzIH4yMTVtJywga2luZDogJ3NhZGRsZScgfSxcbiAgICB7IHg6IDIuMCwgejogMTIuMiwgdGV4dDogJ0ZMT09EIEJBU0lOJywgc3VidGV4dDogJ1dhc2hvdXQgPDEyOG0nLCBraW5kOiAndmFsbGV5JyB9LFxuICBdLFxuICBzdHJlYW1QYXRoOiBsZXZlbDNTdHJlYW0sXG4gIGdldEVsZXZhdGlvbih4OiBudW1iZXIsIHo6IG51bWJlcik6IG51bWJlciB7XG4gICAgbGV0IGggPSAxMTQ7XG4gICAgLy8gQnJvYWQgbm9ydGhlcm4gYWxwaW5lIG1hc3NpZlxuICAgIGggKz0gc21vb3Roc3RlcCgxNCwgLTE0LCB6KSAqIDUyO1xuICAgIC8vIFdlc3QgUGVhayAodGFsbCBjb25jZW50cmljIGxvb3BzKVxuICAgIGggKz0gZ2F1c3MoeCwgeiwgLTguNSwgLTExLjUsIDguMiwgNy42LCAxNDYpO1xuICAgIC8vIEVhc3QgU3VtbWl0IFBlYWsgKGhlbGlwYWQgcGVhaylcbiAgICBoICs9IGdhdXNzKHgsIHosIDEzLjAsIC0xMS41LCA5LjIsIDguMiwgMTMyKTtcbiAgICAvLyBIaWdoIHNhZGRsZSByaWRnZSBjb25uZWN0aW5nIHRoZSB0d2luIHBlYWtzXG4gICAgaCArPSBnYXVzcyh4LCB6LCAxLjUsIC01LjAsIDkuMCwgNi41LCA0OCk7XG4gICAgLy8gU2hlZXIgc291dGgtZWFzdCByb2NrIGNsaWZmIGJlbG93IEVhc3QgU3VtbWl0XG4gICAgY29uc3Qgc2VDbGlmZiA9IHNtb290aHN0ZXAoNC41LCA4LjUsIHgpICogTWF0aC5leHAoLU1hdGgucG93KCh6IC0gMy41KSAvIDQuOCwgMikpO1xuICAgIGggKz0gc2VDbGlmZiAqIDU2O1xuICAgIC8vIExvdyBmbG9vZC1wcm9uZSB2YWxsZXkgYWxvbmcgdGhlIHNvdXRoZXJuIGNyZWVrXG4gICAgY29uc3Qgc3QgPSBkaXN0YW5jZVRvU3RyZWFtKHgsIHosIGxldmVsM1N0cmVhbSk7XG4gICAgaCAtPSAzMiAqIE1hdGguZXhwKC1zdC5kaXN0IC8gMy44KTtcbiAgICBoICs9IDIuMCAqIE1hdGguc2luKHggKiAwLjI1KSAqIE1hdGguY29zKHogKiAwLjI1KTtcbiAgICByZXR1cm4gTWF0aC5tYXgoOTYsIGgpO1xuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtMRVZFTF8xLCBMRVZFTF8yLCBMRVZFTF8zXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldExldmVsQnlJZChpZDogbnVtYmVyKTogTGV2ZWxDb25maWcge1xuICByZXR1cm4gTEVWRUxTLmZpbmQoKGwpID0+IGwuaWQgPT09IGlkKSA/PyBMRVZFTFNbMF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBlbGV2YXRpb25Ub1dvcmxkWShlbGV2YXRpb25NZXRlcnM6IG51bWJlciwgYmFzZUVsZXZhdGlvbjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KDAsIChlbGV2YXRpb25NZXRlcnMgLSBiYXNlRWxldmF0aW9uKSAqIEVMRVZfU0NBTEVfWSk7XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZywgV2VhdGhlck1vZGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7XG4gIE1BUF9TSVpFLFxuICBIQUxGX01BUCxcbiAgTUVURVJTX1BFUl9VTklULFxuICBkaXN0YW5jZVRvU3RyZWFtLFxuICBlbGV2YXRpb25Ub1dvcmxkWSxcbn0gZnJvbSAnLi9sZXZlbHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIExvYWRlZE1vZGVscyB7XG4gIHBpbmU6IFRIUkVFLkdyb3VwO1xuICBoaWtlcjogVEhSRUUuR3JvdXA7XG4gIGhlbGlwYWQ6IFRIUkVFLkdyb3VwO1xuICB0cmFpbGhlYWQ6IFRIUkVFLkdyb3VwO1xuICBicmlkZ2U6IFRIUkVFLkdyb3VwO1xuICBib3VsZGVyOiBUSFJFRS5Hcm91cDtcbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplTW9kZWwoc2NlbmU6IFRIUkVFLkdyb3VwLCB0YXJnZXRIZWlnaHQ6IG51bWJlcik6IFRIUkVFLkdyb3VwIHtcbiAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBjb25zdCBib3ggPSBuZXcgVEhSRUUuQm94MygpLnNldEZyb21PYmplY3Qoc2NlbmUpO1xuICBjb25zdCBzaXplID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgYm94LmdldFNpemUoc2l6ZSk7XG4gIGNvbnN0IHNjYWxlID0gc2l6ZS55ID4gMC4wMDAxID8gdGFyZ2V0SGVpZ2h0IC8gc2l6ZS55IDogMTtcbiAgc2NlbmUuc2NhbGUuc2V0U2NhbGFyKHNjYWxlKTtcbiAgc2NlbmUudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG4gIGNvbnN0IHNjYWxlZEJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChzY2VuZSk7XG4gIHNjZW5lLnBvc2l0aW9uLnkgLT0gc2NhbGVkQm94Lm1pbi55O1xuICBzY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgIG9iai5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB9XG4gIH0pO1xuICB3cmFwcGVyLmFkZChzY2VuZSk7XG4gIHJldHVybiB3cmFwcGVyO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEFsbE1vZGVscygpOiBQcm9taXNlPExvYWRlZE1vZGVscz4ge1xuICBjb25zdCBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICBjb25zdCBsb2FkID0gKHVybDogc3RyaW5nKSA9PlxuICAgIG5ldyBQcm9taXNlPFRIUkVFLkdyb3VwPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICBsb2FkZXIubG9hZCh1cmwsIChnbHRmKSA9PiByZXNvbHZlKGdsdGYuc2NlbmUpLCB1bmRlZmluZWQsIHJlamVjdCk7XG4gICAgfSk7XG5cbiAgY29uc3QgW3BpbmUsIGhpa2VyLCBoZWxpcGFkLCB0cmFpbGhlYWQsIGJyaWRnZSwgYm91bGRlcl0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgbG9hZCgnYXNzZXRzL21vZGVscy9waW5lX3RyZWUuZ2xiJyksXG4gICAgbG9hZCgnYXNzZXRzL21vZGVscy9oaWtlci5nbGInKSxcbiAgICBsb2FkKCdhc3NldHMvbW9kZWxzL2hlbGlwYWQuZ2xiJyksXG4gICAgbG9hZCgnYXNzZXRzL21vZGVscy90cmFpbGhlYWQuZ2xiJyksXG4gICAgbG9hZCgnYXNzZXRzL21vZGVscy9icmlkZ2UuZ2xiJyksXG4gICAgbG9hZCgnYXNzZXRzL21vZGVscy9ib3VsZGVyLmdsYicpLFxuICBdKTtcblxuICByZXR1cm4ge1xuICAgIHBpbmU6IG5vcm1hbGl6ZU1vZGVsKHBpbmUsIDIuMiksXG4gICAgaGlrZXI6IG5vcm1hbGl6ZU1vZGVsKGhpa2VyLCAxLjM1KSxcbiAgICBoZWxpcGFkOiBub3JtYWxpemVNb2RlbChoZWxpcGFkLCAxLjUpLFxuICAgIHRyYWlsaGVhZDogbm9ybWFsaXplTW9kZWwodHJhaWxoZWFkLCAyLjEpLFxuICAgIGJyaWRnZTogbm9ybWFsaXplTW9kZWwoYnJpZGdlLCAwLjkpLFxuICAgIGJvdWxkZXI6IG5vcm1hbGl6ZU1vZGVsKGJvdWxkZXIsIDEuMCksXG4gIH07XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIGEgaGlnaC1yZXNvbHV0aW9uIDJEIFVTR1Mtc3R5bGUgdG9wb2dyYXBoaWMgcXVhZCBzaGVldCBDYW52YXNUZXh0dXJlXG4gKiB3aXRoIE1hcmNoaW5nIFNxdWFyZXMgY29udG91ciBsaW5lcywgaW5kZXggY29udG91cnMsIGVsZXZhdGlvbiBudW1iZXJzLFxuICogc3RyZWFtIFYtY29udG91cnMsIGNsaWZmIGhhY2h1cmVzLCBmb3JkIHpvbmVzLCBhbmQgc2NlbmljIHNwb3RzLlxuICovXG5mdW5jdGlvbiBidWlsZFRvcG9UZXh0dXJlKGxldmVsOiBMZXZlbENvbmZpZywgbW9kZTogJzJkJyB8ICczZCcpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgY29uc3Qgc2l6ZSA9IG1vZGUgPT09ICcyZCcgPyAyMDQ4IDogMTAyNDtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IHNpemU7XG4gIGNhbnZhcy5oZWlnaHQgPSBzaXplO1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgLy8gU2FtcGxlIGdyaWQgZm9yIGh5cHNvbWV0cmljIGJhY2tncm91bmQgKyBtYXJjaGluZyBzcXVhcmVzXG4gIGNvbnN0IGdyaWROID0gMTYwO1xuICBjb25zdCBlbGV2ID0gbmV3IEZsb2F0MzJBcnJheSgoZ3JpZE4gKyAxKSAqIChncmlkTiArIDEpKTtcbiAgY29uc3Qgc2xvcGUgPSBuZXcgRmxvYXQzMkFycmF5KChncmlkTiArIDEpICogKGdyaWROICsgMSkpO1xuXG4gIGNvbnN0IGlkeCA9IChpeDogbnVtYmVyLCBpejogbnVtYmVyKSA9PiBpeiAqIChncmlkTiArIDEpICsgaXg7XG4gIGNvbnN0IHN0ZXBXb3JsZCA9IE1BUF9TSVpFIC8gZ3JpZE47XG4gIGNvbnN0IHN0ZXBNZXRlcnMgPSBzdGVwV29ybGQgKiBNRVRFUlNfUEVSX1VOSVQ7XG5cbiAgbGV0IG1pbkUgPSA5OTk5O1xuICBsZXQgbWF4RSA9IC05OTk5O1xuICBmb3IgKGxldCBpeiA9IDA7IGl6IDw9IGdyaWROOyBpeisrKSB7XG4gICAgY29uc3Qgd3ogPSAtSEFMRl9NQVAgKyBpeiAqIHN0ZXBXb3JsZDtcbiAgICBmb3IgKGxldCBpeCA9IDA7IGl4IDw9IGdyaWROOyBpeCsrKSB7XG4gICAgICBjb25zdCB3eCA9IC1IQUxGX01BUCArIGl4ICogc3RlcFdvcmxkO1xuICAgICAgY29uc3QgZSA9IGxldmVsLmdldEVsZXZhdGlvbih3eCwgd3opO1xuICAgICAgZWxldltpZHgoaXgsIGl6KV0gPSBlO1xuICAgICAgaWYgKGUgPCBtaW5FKSBtaW5FID0gZTtcbiAgICAgIGlmIChlID4gbWF4RSkgbWF4RSA9IGU7XG4gICAgfVxuICB9XG5cbiAgZm9yIChsZXQgaXogPSAwOyBpeiA8PSBncmlkTjsgaXorKykge1xuICAgIGZvciAobGV0IGl4ID0gMDsgaXggPD0gZ3JpZE47IGl4KyspIHtcbiAgICAgIGNvbnN0IGVMID0gZWxldltpZHgoTWF0aC5tYXgoMCwgaXggLSAxKSwgaXopXTtcbiAgICAgIGNvbnN0IGVSID0gZWxldltpZHgoTWF0aC5taW4oZ3JpZE4sIGl4ICsgMSksIGl6KV07XG4gICAgICBjb25zdCBlVSA9IGVsZXZbaWR4KGl4LCBNYXRoLm1heCgwLCBpeiAtIDEpKV07XG4gICAgICBjb25zdCBlRCA9IGVsZXZbaWR4KGl4LCBNYXRoLm1pbihncmlkTiwgaXogKyAxKSldO1xuICAgICAgY29uc3QgZ3ggPSAoZVIgLSBlTCkgLyAoMiAqIHN0ZXBNZXRlcnMpO1xuICAgICAgY29uc3QgZ3ogPSAoZUQgLSBlVSkgLyAoMiAqIHN0ZXBNZXRlcnMpO1xuICAgICAgc2xvcGVbaWR4KGl4LCBpeildID0gTWF0aC5oeXBvdChneCwgZ3opICogMTAwOyAvLyBwZXJjZW50IGdyYWRlXG4gICAgfVxuICB9XG5cbiAgLy8gUGFpbnQgYmFzZSBoeXBzb21ldHJpYyByYXN0ZXJcbiAgY29uc3QgaW1nRGF0YSA9IGN0eC5jcmVhdGVJbWFnZURhdGEoc2l6ZSwgc2l6ZSk7XG4gIGNvbnN0IGRhdGEgPSBpbWdEYXRhLmRhdGE7XG5cbiAgZm9yIChsZXQgcHkgPSAwOyBweSA8IHNpemU7IHB5KyspIHtcbiAgICBjb25zdCBmeiA9IChweSAvIChzaXplIC0gMSkpICogZ3JpZE47XG4gICAgY29uc3QgaXowID0gTWF0aC5taW4oZ3JpZE4gLSAxLCBNYXRoLmZsb29yKGZ6KSk7XG4gICAgY29uc3QgdHogPSBmeiAtIGl6MDtcbiAgICBmb3IgKGxldCBweCA9IDA7IHB4IDwgc2l6ZTsgcHgrKykge1xuICAgICAgY29uc3QgZnggPSAocHggLyAoc2l6ZSAtIDEpKSAqIGdyaWROO1xuICAgICAgY29uc3QgaXgwID0gTWF0aC5taW4oZ3JpZE4gLSAxLCBNYXRoLmZsb29yKGZ4KSk7XG4gICAgICBjb25zdCB0eCA9IGZ4IC0gaXgwO1xuXG4gICAgICBjb25zdCBlMDAgPSBlbGV2W2lkeChpeDAsIGl6MCldO1xuICAgICAgY29uc3QgZTEwID0gZWxldltpZHgoaXgwICsgMSwgaXowKV07XG4gICAgICBjb25zdCBlMDEgPSBlbGV2W2lkeChpeDAsIGl6MCArIDEpXTtcbiAgICAgIGNvbnN0IGUxMSA9IGVsZXZbaWR4KGl4MCArIDEsIGl6MCArIDEpXTtcbiAgICAgIGNvbnN0IGUgPVxuICAgICAgICAoZTAwICogKDEgLSB0eCkgKyBlMTAgKiB0eCkgKiAoMSAtIHR6KSArXG4gICAgICAgIChlMDEgKiAoMSAtIHR4KSArIGUxMSAqIHR4KSAqIHR6O1xuXG4gICAgICBjb25zdCBzMDAgPSBzbG9wZVtpZHgoaXgwLCBpejApXTtcbiAgICAgIGNvbnN0IHMxMCA9IHNsb3BlW2lkeChpeDAgKyAxLCBpejApXTtcbiAgICAgIGNvbnN0IHMwMSA9IHNsb3BlW2lkeChpeDAsIGl6MCArIDEpXTtcbiAgICAgIGNvbnN0IHMxMSA9IHNsb3BlW2lkeChpeDAgKyAxLCBpejAgKyAxKV07XG4gICAgICBjb25zdCBzbCA9XG4gICAgICAgIChzMDAgKiAoMSAtIHR4KSArIHMxMCAqIHR4KSAqICgxIC0gdHopICtcbiAgICAgICAgKHMwMSAqICgxIC0gdHgpICsgczExICogdHgpICogdHo7XG5cbiAgICAgIGNvbnN0IGhOb3JtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGUgLSBsZXZlbC5iYXNlRWxldmF0aW9uKSAvIDIyMCkpO1xuICAgICAgbGV0IHI6IG51bWJlcjtcbiAgICAgIGxldCBnOiBudW1iZXI7XG4gICAgICBsZXQgYjogbnVtYmVyO1xuXG4gICAgICBpZiAobW9kZSA9PT0gJzJkJykge1xuICAgICAgICAvLyBXYXJtIHBhcmNobWVudCB0b3BvIHF1YWQgc2hlZXQgd2l0aCBzdWJ0bGUgZWFydGh5IGh5cHNvbWV0cmljIGJhbmRzXG4gICAgICAgIGNvbnN0IGJhbmQgPSBNYXRoLmZsb29yKChlIC0gbGV2ZWwuYmFzZUVsZXZhdGlvbikgLyAzMCkgKiAwLjA0O1xuICAgICAgICByID0gMjQ0IC0gaE5vcm0gKiAxOCAtIGJhbmQgKiA4O1xuICAgICAgICBnID0gMjM2IC0gaE5vcm0gKiAyNCAtIGJhbmQgKiA2O1xuICAgICAgICBiID0gMjE0IC0gaE5vcm0gKiAzMjtcblxuICAgICAgICAvLyBTdWJ0bGUgc2FnZSBmb3Jlc3QgdGludCBvbiBtb2RlcmF0ZSBtaWQtZWxldmF0aW9uc1xuICAgICAgICBpZiAoc2wgPCAxNCAmJiBlID4gbGV2ZWwuZmxvb2RFbGV2YXRpb24gJiYgZSA8IDI0NSkge1xuICAgICAgICAgIHIgLT0gMTI7XG4gICAgICAgICAgZyAtPSAyO1xuICAgICAgICAgIGIgLT0gMTI7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU3VidGxlIHdhcm0gc2NyZWUvY2xpZmYgc2hhZGluZyBvbiBzaGVlciBzbG9wZXMgKD4xNyUpXG4gICAgICAgIGlmIChzbCA+IDE2LjUpIHtcbiAgICAgICAgICBjb25zdCBjbGlmZlQgPSBNYXRoLm1pbigxLCAoc2wgLSAxNi41KSAvIDE0KTtcbiAgICAgICAgICByID0gciAqICgxIC0gY2xpZmZUICogMC4yNSkgKyAxNzggKiAoY2xpZmZUICogMC4yNSk7XG4gICAgICAgICAgZyA9IGcgKiAoMSAtIGNsaWZmVCAqIDAuMjgpICsgMTQ4ICogKGNsaWZmVCAqIDAuMjgpO1xuICAgICAgICAgIGIgPSBiICogKDEgLSBjbGlmZlQgKiAwLjI4KSArIDEyOCAqIChjbGlmZlQgKiAwLjI4KTtcbiAgICAgICAgfVxuICAgICAgICAvLyBTdWJ0bGUgcGFwZXIgZ3JhaW5cbiAgICAgICAgY29uc3QgZ3JhaW4gPSAoKChweCAqIDM3ICsgcHkgKiAxNykgXiAocHggKiAxMykpICYgNykgLSAzLjU7XG4gICAgICAgIHIgKz0gZ3JhaW4gKiAwLjc7XG4gICAgICAgIGcgKz0gZ3JhaW4gKiAwLjc7XG4gICAgICAgIGIgKz0gZ3JhaW4gKiAwLjY7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBMdXNoIDNEIG5hdGlvbmFsIHBhcmsgdGVycmFpbiAobWVhZG93IC0+IHBpbmUgZm9yZXN0IC0+IGFscGluZSBncmFuaXRlIC0+IHN1bW1pdCBzbm93L3NjcmVlKVxuICAgICAgICBpZiAoaE5vcm0gPCAwLjM1KSB7XG4gICAgICAgICAgY29uc3QgdCA9IGhOb3JtIC8gMC4zNTtcbiAgICAgICAgICByID0gMTA0IC0gdCAqIDI0O1xuICAgICAgICAgIGcgPSAxNDggLSB0ICogMTg7XG4gICAgICAgICAgYiA9IDgyIC0gdCAqIDE0O1xuICAgICAgICB9IGVsc2UgaWYgKGhOb3JtIDwgMC43NSkge1xuICAgICAgICAgIGNvbnN0IHQgPSAoaE5vcm0gLSAwLjM1KSAvIDAuNDtcbiAgICAgICAgICByID0gODAgKyB0ICogNTI7XG4gICAgICAgICAgZyA9IDEzMCAtIHQgKiAxNjtcbiAgICAgICAgICBiID0gNjggKyB0ICogMjY7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgdCA9IChoTm9ybSAtIDAuNzUpIC8gMC4yNTtcbiAgICAgICAgICByID0gMTMyICsgdCAqIDcyO1xuICAgICAgICAgIGcgPSAxMTQgKyB0ICogODI7XG4gICAgICAgICAgYiA9IDk0ICsgdCAqIDg4O1xuICAgICAgICB9XG4gICAgICAgIC8vIEV4cG9zZWQgZ3Jhbml0ZSByb2NrIG9uIHN0ZWVwIHNsb3Blc1xuICAgICAgICBpZiAoc2wgPiAxNS41KSB7XG4gICAgICAgICAgY29uc3Qgcm9ja1QgPSBNYXRoLm1pbigxLCAoc2wgLSAxNS41KSAvIDEyKTtcbiAgICAgICAgICByID0gciAqICgxIC0gcm9ja1QpICsgMTI4ICogcm9ja1Q7XG4gICAgICAgICAgZyA9IGcgKiAoMSAtIHJvY2tUKSArIDExOCAqIHJvY2tUO1xuICAgICAgICAgIGIgPSBiICogKDEgLSByb2NrVCkgKyAxMDYgKiByb2NrVDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjb25zdCBwSWR4ID0gKHB5ICogc2l6ZSArIHB4KSAqIDQ7XG4gICAgICBkYXRhW3BJZHhdID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMjU1LCByKSk7XG4gICAgICBkYXRhW3BJZHggKyAxXSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDI1NSwgZykpO1xuICAgICAgZGF0YVtwSWR4ICsgMl0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigyNTUsIGIpKTtcbiAgICAgIGRhdGFbcElkeCArIDNdID0gMjU1O1xuICAgIH1cbiAgfVxuICBjdHgucHV0SW1hZ2VEYXRhKGltZ0RhdGEsIDAsIDApO1xuXG4gIGNvbnN0IHdvcmxkVG9QeCA9ICh3eDogbnVtYmVyLCB3ejogbnVtYmVyKTogW251bWJlciwgbnVtYmVyXSA9PiBbXG4gICAgKCh3eCArIEhBTEZfTUFQKSAvIE1BUF9TSVpFKSAqIHNpemUsXG4gICAgKCh3eiArIEhBTEZfTUFQKSAvIE1BUF9TSVpFKSAqIHNpemUsXG4gIF07XG5cbiAgLy8gU3VidGxlIFVUTSBzdXJ2ZXkgZ3JpZCBsaW5lcyBpbiAyRCBtb2RlXG4gIGlmIChtb2RlID09PSAnMmQnKSB7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTE1LCA5MiwgNjYsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGNvbnN0IGdyaWRDb3VudCA9IDg7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBncmlkQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcG9zID0gKGkgLyBncmlkQ291bnQpICogc2l6ZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocG9zLCAwKTtcbiAgICAgIGN0eC5saW5lVG8ocG9zLCBzaXplKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgcG9zKTtcbiAgICAgIGN0eC5saW5lVG8oc2l6ZSwgcG9zKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICAvLyBEcmF3IGJsdWUgc3RyZWFtIGNoYW5uZWwgd2l0aCBzb2Z0IHZhbGxleSBiYW5rc1xuICBpZiAobGV2ZWwuc3RyZWFtUGF0aC5sZW5ndGggPj0gMikge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG5cbiAgICAvLyBPdXRlciBkYW1wIHZhbGxleSBiYW5rXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGxldmVsLnN0cmVhbVBhdGguZm9yRWFjaCgocHQsIGkpID0+IHtcbiAgICAgIGNvbnN0IFtweCwgcHldID0gd29ybGRUb1B4KHB0LngsIHB0LnopO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IG1vZGUgPT09ICcyZCcgPyAncmdiYSg5MiwgMTYyLCAyMDYsIDAuMzIpJyA6ICdyZ2JhKDU0LCAxMTgsIDE1MiwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAoc2l6ZSAvIDIwNDgpICogNzg7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgc3RyZWFtIHdhdGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbW9kZSA9PT0gJzJkJyA/ICcjM2E4ZWM0JyA6ICcjMmY3ZWIzJztcbiAgICBjdHgubGluZVdpZHRoID0gKHNpemUgLyAyMDQ4KSAqIDM4O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGhpZ2hsaWdodCBjZW50ZXIgdGhyZWFkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbW9kZSA9PT0gJzJkJyA/ICdyZ2JhKDIxOCwgMjQyLCAyNTUsIDAuNzIpJyA6ICdyZ2JhKDE3NSwgMjI0LCAyNDgsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gKHNpemUgLyAyMDQ4KSAqIDg7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICAvLyBNYXJjaGluZyBTcXVhcmVzIGNvbnRvdXIgbGluZXNcbiAgY29uc3Qgc3RhcnRFbGV2ID0gTWF0aC5jZWlsKG1pbkUgLyBsZXZlbC5jb250b3VySW50ZXJ2YWwpICogbGV2ZWwuY29udG91ckludGVydmFsO1xuICBjb25zdCBlbmRFbGV2ID0gTWF0aC5mbG9vcihtYXhFIC8gbGV2ZWwuY29udG91ckludGVydmFsKSAqIGxldmVsLmNvbnRvdXJJbnRlcnZhbDtcbiAgY29uc3Qgc2NhbGVGYWN0b3IgPSBzaXplIC8gMjA0ODtcblxuICBjb25zdCBsYWJlbENhbmRpZGF0ZXM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGFuZ2xlOiBudW1iZXI7IHRleHQ6IHN0cmluZyB9PiA9IFtdO1xuXG4gIGZvciAobGV0IGxldmVsRSA9IHN0YXJ0RWxldjsgbGV2ZWxFIDw9IGVuZEVsZXY7IGxldmVsRSArPSBsZXZlbC5jb250b3VySW50ZXJ2YWwpIHtcbiAgICBjb25zdCBpc0luZGV4ID0gTWF0aC5yb3VuZChsZXZlbEUpICUgKGxldmVsLmNvbnRvdXJJbnRlcnZhbCAqIDUpID09PSAwO1xuICAgIGNvbnN0IGlzRmxvb2RMaW5lID0gTWF0aC5hYnMobGV2ZWxFIC0gbGV2ZWwuZmxvb2RFbGV2YXRpb24pIDwgbGV2ZWwuY29udG91ckludGVydmFsICogMC42O1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGxldCBzZWdDb3VudCA9IDA7XG5cbiAgICBmb3IgKGxldCBpeiA9IDA7IGl6IDwgZ3JpZE47IGl6KyspIHtcbiAgICAgIGZvciAobGV0IGl4ID0gMDsgaXggPCBncmlkTjsgaXgrKykge1xuICAgICAgICBjb25zdCB2MCA9IGVsZXZbaWR4KGl4LCBpeildO1xuICAgICAgICBjb25zdCB2MSA9IGVsZXZbaWR4KGl4ICsgMSwgaXopXTtcbiAgICAgICAgY29uc3QgdjIgPSBlbGV2W2lkeChpeCArIDEsIGl6ICsgMSldO1xuICAgICAgICBjb25zdCB2MyA9IGVsZXZbaWR4KGl4LCBpeiArIDEpXTtcblxuICAgICAgICBjb25zdCBiMCA9IHYwID49IGxldmVsRSA/IDEgOiAwO1xuICAgICAgICBjb25zdCBiMSA9IHYxID49IGxldmVsRSA/IDIgOiAwO1xuICAgICAgICBjb25zdCBiMiA9IHYyID49IGxldmVsRSA/IDQgOiAwO1xuICAgICAgICBjb25zdCBiMyA9IHYzID49IGxldmVsRSA/IDggOiAwO1xuICAgICAgICBjb25zdCBjb2RlID0gYjAgfCBiMSB8IGIyIHwgYjM7XG4gICAgICAgIGlmIChjb2RlID09PSAwIHx8IGNvZGUgPT09IDE1KSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBpbnRlcnAgPSAoYTogbnVtYmVyLCBiOiBudW1iZXIpID0+IHtcbiAgICAgICAgICBjb25zdCBkID0gYiAtIGE7XG4gICAgICAgICAgcmV0dXJuIE1hdGguYWJzKGQpIDwgMWUtNiA/IDAuNSA6IChsZXZlbEUgLSBhKSAvIGQ7XG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3QgeDAgPSAoaXggLyBncmlkTikgKiBzaXplO1xuICAgICAgICBjb25zdCB5MCA9IChpeiAvIGdyaWROKSAqIHNpemU7XG4gICAgICAgIGNvbnN0IGNlbGwgPSBzaXplIC8gZ3JpZE47XG5cbiAgICAgICAgY29uc3QgdG9wOiBbbnVtYmVyLCBudW1iZXJdID0gW3gwICsgaW50ZXJwKHYwLCB2MSkgKiBjZWxsLCB5MF07XG4gICAgICAgIGNvbnN0IHJpZ2h0OiBbbnVtYmVyLCBudW1iZXJdID0gW3gwICsgY2VsbCwgeTAgKyBpbnRlcnAodjEsIHYyKSAqIGNlbGxdO1xuICAgICAgICBjb25zdCBib3R0b206IFtudW1iZXIsIG51bWJlcl0gPSBbeDAgKyBpbnRlcnAodjMsIHYyKSAqIGNlbGwsIHkwICsgY2VsbF07XG4gICAgICAgIGNvbnN0IGxlZnQ6IFtudW1iZXIsIG51bWJlcl0gPSBbeDAsIHkwICsgaW50ZXJwKHYwLCB2MykgKiBjZWxsXTtcblxuICAgICAgICBjb25zdCBwYWlyczogQXJyYXk8W1tudW1iZXIsIG51bWJlcl0sIFtudW1iZXIsIG51bWJlcl1dPiA9IFtdO1xuICAgICAgICBzd2l0Y2ggKGNvZGUpIHtcbiAgICAgICAgICBjYXNlIDE6XG4gICAgICAgICAgY2FzZSAxNDpcbiAgICAgICAgICAgIHBhaXJzLnB1c2goW2xlZnQsIHRvcF0pO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgY2FzZSAyOlxuICAgICAgICAgIGNhc2UgMTM6XG4gICAgICAgICAgICBwYWlycy5wdXNoKFt0b3AsIHJpZ2h0XSk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICBjYXNlIDM6XG4gICAgICAgICAgY2FzZSAxMjpcbiAgICAgICAgICAgIHBhaXJzLnB1c2goW2xlZnQsIHJpZ2h0XSk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICBjYXNlIDQ6XG4gICAgICAgICAgY2FzZSAxMTpcbiAgICAgICAgICAgIHBhaXJzLnB1c2goW3JpZ2h0LCBib3R0b21dKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIGNhc2UgNTpcbiAgICAgICAgICAgIHBhaXJzLnB1c2goW2xlZnQsIHRvcF0sIFtyaWdodCwgYm90dG9tXSk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICBjYXNlIDY6XG4gICAgICAgICAgY2FzZSA5OlxuICAgICAgICAgICAgcGFpcnMucHVzaChbdG9wLCBib3R0b21dKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIGNhc2UgNzpcbiAgICAgICAgICBjYXNlIDg6XG4gICAgICAgICAgICBwYWlycy5wdXNoKFtsZWZ0LCBib3R0b21dKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIGNhc2UgMTA6XG4gICAgICAgICAgICBwYWlycy5wdXNoKFt0b3AsIHJpZ2h0XSwgW2xlZnQsIGJvdHRvbV0pO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKGNvbnN0IFtwQSwgcEJdIG9mIHBhaXJzKSB7XG4gICAgICAgICAgY3R4Lm1vdmVUbyhwQVswXSwgcEFbMV0pO1xuICAgICAgICAgIGN0eC5saW5lVG8ocEJbMF0sIHBCWzFdKTtcbiAgICAgICAgICBzZWdDb3VudCsrO1xuXG4gICAgICAgICAgaWYgKG1vZGUgPT09ICcyZCcgJiYgaXNJbmRleCAmJiBzZWdDb3VudCAlIDUyID09PSAyMikge1xuICAgICAgICAgICAgY29uc3QgbXggPSAocEFbMF0gKyBwQlswXSkgKiAwLjU7XG4gICAgICAgICAgICBjb25zdCBteSA9IChwQVsxXSArIHBCWzFdKSAqIDAuNTtcbiAgICAgICAgICAgIC8vIEtlZXAgbGFiZWxzIGF3YXkgZnJvbSBvdXRlciBib3JkZXJcbiAgICAgICAgICAgIGlmIChteCA+IHNpemUgKiAwLjA4ICYmIG14IDwgc2l6ZSAqIDAuOTIgJiYgbXkgPiBzaXplICogMC4wOCAmJiBteSA8IHNpemUgKiAwLjkyKSB7XG4gICAgICAgICAgICAgIGxldCBhbmcgPSBNYXRoLmF0YW4yKHBCWzFdIC0gcEFbMV0sIHBCWzBdIC0gcEFbMF0pO1xuICAgICAgICAgICAgICBpZiAoYW5nID4gTWF0aC5QSSAvIDIpIGFuZyAtPSBNYXRoLlBJO1xuICAgICAgICAgICAgICBpZiAoYW5nIDwgLU1hdGguUEkgLyAyKSBhbmcgKz0gTWF0aC5QSTtcbiAgICAgICAgICAgICAgbGFiZWxDYW5kaWRhdGVzLnB1c2goeyB4OiBteCwgeTogbXksIGFuZ2xlOiBhbmcsIHRleHQ6IGAke01hdGgucm91bmQobGV2ZWxFKX1tYCB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobW9kZSA9PT0gJzJkJykge1xuICAgICAgaWYgKGlzSW5kZXgpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2ZjQyMjInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMy40ICogc2NhbGVGYWN0b3I7XG4gICAgICB9IGVsc2UgaWYgKGlzRmxvb2RMaW5lICYmIGxldmVsLmlkID09PSAzKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQyLCAxMTgsIDE3OCwgMC43MiknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi40ICogc2NhbGVGYWN0b3I7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMzgsIDkyLCA1MiwgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42NSAqIHNjYWxlRmFjdG9yO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0luZGV4ID8gJ3JnYmEoMjQ2LCAyMzYsIDIwOCwgMC40MiknIDogJ3JnYmEoMjQ2LCAyMzYsIDIwOCwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IChpc0luZGV4ID8gMi40IDogMS4xKSAqIHNjYWxlRmFjdG9yO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICAvLyBDcmlzcCBlbGV2YXRpb24gbGFiZWxzIGFsb25nIGluZGV4IGNvbnRvdXJzICgyRCBtb2RlKVxuICBpZiAobW9kZSA9PT0gJzJkJykge1xuICAgIGNvbnN0IHBsYWNlZDogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoMjYgKiBzY2FsZUZhY3Rvcil9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIGxhYmVsQ2FuZGlkYXRlcykge1xuICAgICAgbGV0IHRvb0Nsb3NlID0gZmFsc2U7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgcGxhY2VkKSB7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KHAueCAtIGMueCwgcC55IC0gYy55KSA8IDE3NSAqIHNjYWxlRmFjdG9yKSB7XG4gICAgICAgICAgdG9vQ2xvc2UgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAodG9vQ2xvc2UpIGNvbnRpbnVlO1xuICAgICAgcGxhY2VkLnB1c2goeyB4OiBjLngsIHk6IGMueSB9KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoYy54LCBjLnkpO1xuICAgICAgY3R4LnJvdGF0ZShjLmFuZ2xlKTtcbiAgICAgIGNvbnN0IHcgPSBjdHgubWVhc3VyZVRleHQoYy50ZXh0KS53aWR0aCArIDE0ICogc2NhbGVGYWN0b3I7XG4gICAgICBjb25zdCBoID0gMjggKiBzY2FsZUZhY3RvcjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDQsIDIzNSwgMjE0LCAwLjkyKSc7XG4gICAgICBjdHguZmlsbFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNWMzMzE3JztcbiAgICAgIGN0eC5maWxsVGV4dChjLnRleHQsIDAsIDEpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBGb3JkIHpvbmUgbWFya2Vyc1xuICAgIGZvciAoY29uc3QgZm9yZCBvZiBsZXZlbC5mb3JkWm9uZXMpIHtcbiAgICAgIGNvbnN0IFtmeCwgZnldID0gd29ybGRUb1B4KGZvcmQueCwgZm9yZC56KTtcbiAgICAgIGNvbnN0IHJQeCA9IChmb3JkLnJhZGl1cyAvIE1BUF9TSVpFKSAqIHNpemU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFsxMiAqIHNjYWxlRmFjdG9yLCA4ICogc2NhbGVGYWN0b3JdKTtcbiAgICAgIGN0eC5hcmMoZngsIGZ5LCByUHgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMjcsIDE3OSwgNjUsIDAuMjQpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gNCAqIHNjYWxlRmFjdG9yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM5YzVhMTQnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgyNCAqIHNjYWxlRmFjdG9yKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNWMzMzEwJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnRk9SRCAvIEJSSURHRScsIGZ4LCBmeSAtIHJQeCAtIDE0ICogc2NhbGVGYWN0b3IpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTY2VuaWMgT3Zlcmxvb2sgbWFya2Vyc1xuICAgIGZvciAoY29uc3Qgc3BvdCBvZiBsZXZlbC5zY2VuaWNTcG90cykge1xuICAgICAgY29uc3QgW3N4LCBzeV0gPSB3b3JsZFRvUHgoc3BvdC54LCBzcG90LnopO1xuICAgICAgY29uc3QgclB4ID0gKHNwb3QucmFkaXVzIC8gTUFQX1NJWkUpICogc2l6ZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzggKiBzY2FsZUZhY3RvciwgOCAqIHNjYWxlRmFjdG9yXSk7XG4gICAgICBjdHguYXJjKHN4LCBzeSwgclB4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNDYsIDEzOCwgNzgsIDAuMTYpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMyAqIHNjYWxlRmFjdG9yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyZDdhNDcnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgyMiAqIHNjYWxlRmFjdG9yKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMWY1ZTM2JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dChgXHUyNjA1ICR7c3BvdC5sYWJlbC50b1VwcGVyQ2FzZSgpfWAsIHN4LCBzeSAtIHJQeCAtIDEyICogc2NhbGVGYWN0b3IpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBNYXAgZmVhdHVyZSBhbm5vdGF0aW9ucyAoUGVha3MsIENsaWZmcywgVmFsbGV5cywgU2FkZGxlcylcbiAgICBmb3IgKGNvbnN0IGxibCBvZiBsZXZlbC5sYWJlbHMpIHtcbiAgICAgIGNvbnN0IFtseCwgbHldID0gd29ybGRUb1B4KGxibC54LCBsYmwueik7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgyOCAqIHNjYWxlRmFjdG9yKX1weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcblxuICAgICAgY29uc3QgdGV4dFcgPSBjdHgubWVhc3VyZVRleHQobGJsLnRleHQpLndpZHRoICsgMjYgKiBzY2FsZUZhY3RvcjtcbiAgICAgIGNvbnN0IGJveEggPSBsYmwuc3VidGV4dCA/IDU4ICogc2NhbGVGYWN0b3IgOiAzOCAqIHNjYWxlRmFjdG9yO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgIGxibC5raW5kID09PSAnY2xpZmYnXG4gICAgICAgICAgPyAncmdiYSgxNjgsIDQyLCAzNCwgMC44OCknXG4gICAgICAgICAgOiBsYmwua2luZCA9PT0gJ3ZhbGxleSdcbiAgICAgICAgICAgID8gJ3JnYmEoMzQsIDEwMiwgMTQ4LCAwLjg4KSdcbiAgICAgICAgICAgIDogJ3JnYmEoNDYsIDU4LCA0MiwgMC44NiknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJvdW5kUmVjdChseCAtIHRleHRXIC8gMiwgbHkgLSBib3hIIC8gMiwgdGV4dFcsIGJveEgsIDggKiBzY2FsZUZhY3Rvcik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmYWY1ZTgnO1xuICAgICAgY3R4LmZpbGxUZXh0KGxibC50ZXh0LCBseCwgbGJsLnN1YnRleHQgPyBseSAtIDEwICogc2NhbGVGYWN0b3IgOiBseSk7XG4gICAgICBpZiAobGJsLnN1YnRleHQpIHtcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgyMCAqIHNjYWxlRmFjdG9yKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmMmRmYjgnO1xuICAgICAgICBjdHguZmlsbFRleHQobGJsLnN1YnRleHQsIGx4LCBseSArIDE1ICogc2NhbGVGYWN0b3IpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBUcmFpbGhlYWQgJiBIZWxpcGFkIDJEIGJhZGdlc1xuICAgIGNvbnN0IFt0eCwgdHldID0gd29ybGRUb1B4KGxldmVsLnRyYWlsaGVhZC54LCBsZXZlbC50cmFpbGhlYWQueik7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0eCwgdHksIDM0ICogc2NhbGVGYWN0b3IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMyZDdhNDcnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDYgKiBzY2FsZUZhY3RvcjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZhZjRlNic7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoMjQgKiBzY2FsZUZhY3Rvcil9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdUJywgdHgsIHR5ICsgMSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWY1ZTM2JztcbiAgICBjdHguZmlsbFRleHQoJ1RSQUlMSEVBRCcsIHR4LCB0eSArIDU0ICogc2NhbGVGYWN0b3IpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjb25zdCBbaHgsIGh5XSA9IHdvcmxkVG9QeChsZXZlbC5oZWxpcGFkLngsIGxldmVsLmhlbGlwYWQueik7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhoeCwgaHksIDQyICogc2NhbGVGYWN0b3IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNjNhM2QnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDcgKiBzY2FsZUZhY3RvcjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2YyYzMyOSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoNDQgKiBzY2FsZUZhY3Rvcil9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmMmMzMjknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdIJywgaHgsIGh5ICsgMik7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCgyNCAqIHNjYWxlRmFjdG9yKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzNkMjgxNCc7XG4gICAgY3R4LmZpbGxUZXh0KCdIRUxJUEFEJywgaHgsIGh5ICsgNjAgKiBzY2FsZUZhY3Rvcik7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFF1YWQtc2hlZXQgZG91YmxlIGJvcmRlciAmIGNvbXBhc3Mgcm9zZSAoYm90dG9tLWxlZnQgY29ybmVyKVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNmY0YjJhJztcbiAgICBjdHgubGluZVdpZHRoID0gMTAgKiBzY2FsZUZhY3RvcjtcbiAgICBjdHguc3Ryb2tlUmVjdCgxNCAqIHNjYWxlRmFjdG9yLCAxNCAqIHNjYWxlRmFjdG9yLCBzaXplIC0gMjggKiBzY2FsZUZhY3Rvciwgc2l6ZSAtIDI4ICogc2NhbGVGYWN0b3IpO1xuICAgIGN0eC5saW5lV2lkdGggPSAzICogc2NhbGVGYWN0b3I7XG4gICAgY3R4LnN0cm9rZVJlY3QoMjggKiBzY2FsZUZhY3RvciwgMjggKiBzY2FsZUZhY3Rvciwgc2l6ZSAtIDU2ICogc2NhbGVGYWN0b3IsIHNpemUgLSA1NiAqIHNjYWxlRmFjdG9yKTtcblxuICAgIC8vIENvbXBhc3Mgcm9zZSBpbiB0b3AtbGVmdCBtYXAgY29ybmVyXG4gICAgY29uc3QgY3ggPSAxMTUgKiBzY2FsZUZhY3RvcjtcbiAgICBjb25zdCBjeSA9IDExNSAqIHNjYWxlRmFjdG9yO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDQsIDIzNSwgMjE0LCAwLjg4KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgNTYgKiBzY2FsZUZhY3RvciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2ZjRiMmEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzICogc2NhbGVGYWN0b3I7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIC8vIE5vcnRoIGFycm93XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYjAzNjI0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtNDAgKiBzY2FsZUZhY3Rvcik7XG4gICAgY3R4LmxpbmVUbygxMiAqIHNjYWxlRmFjdG9yLCAwKTtcbiAgICBjdHgubGluZVRvKDAsIC0xMCAqIHNjYWxlRmFjdG9yKTtcbiAgICBjdHgubGluZVRvKC0xMiAqIHNjYWxlRmFjdG9yLCAwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM1YzNkMjInO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIDQwICogc2NhbGVGYWN0b3IpO1xuICAgIGN0eC5saW5lVG8oMTIgKiBzY2FsZUZhY3RvciwgMCk7XG4gICAgY3R4LmxpbmVUbygwLCAxMCAqIHNjYWxlRmFjdG9yKTtcbiAgICBjdHgubGluZVRvKC0xMiAqIHNjYWxlRmFjdG9yLCAwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKDIyICogc2NhbGVGYWN0b3IpfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNWMzMzE3JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdOJywgMCwgLTQ0ICogc2NhbGVGYWN0b3IpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICB0ZXguYW5pc290cm9weSA9IDg7XG4gIHRleC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIHJldHVybiB0ZXg7XG59XG5cbmV4cG9ydCBjbGFzcyBUZXJyYWluTWFuYWdlciB7XG4gIHB1YmxpYyByZWFkb25seSBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgdGVycmFpbk1lc2g6IFRIUkVFLk1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0ZXJyYWluTWF0MkQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGVycmFpbk1hdDNEOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRlcnJhaW4zRE1lc2g6IFRIUkVFLk1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwbGludGhNZXNoOiBUSFJFRS5NZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RyZWFtTWVzaDogVEhSRUUuTWVzaCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0cmVhbUdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdHJlYW1CYXNlWTogRmxvYXQzMkFycmF5ID0gbmV3IEZsb2F0MzJBcnJheSgwKTtcbiAgcHJpdmF0ZSBzdHJlYW1NYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBwaW5lSW5zdGFuY2VkOiBUSFJFRS5JbnN0YW5jZWRNZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGluZURhdGE6IEFycmF5PHsgeDogbnVtYmVyOyB6OiBudW1iZXI7IGVsZXZZOiBudW1iZXI7IHNjYWxlOiBudW1iZXI7IHJvdFk6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGJvdWxkZXJJbnN0YW5jZWQ6IFRIUkVFLkluc3RhbmNlZE1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBib3VsZGVyRGF0YTogQXJyYXk8eyB4OiBudW1iZXI7IHo6IG51bWJlcjsgZWxldlk6IG51bWJlcjsgc2NhbGU6IG51bWJlcjsgcm90WTogbnVtYmVyIH0+ID0gW107XG5cbiAgcHJpdmF0ZSB0cmFpbGhlYWRPYmo6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGVsaXBhZE9iajogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZXZlbDogTGV2ZWxDb25maWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBleHRydXNpb25UID0gMDtcbiAgcHJpdmF0ZSB3YXRlclRpbWUgPSAwO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgbW9kZWxzOiBMb2FkZWRNb2RlbHM7XG4gIHByaXZhdGUgcmVhZG9ubHkgZHVtbXkgPSBuZXcgVEhSRUUuT2JqZWN0M0QoKTtcblxuICBjb25zdHJ1Y3Rvcihtb2RlbHM6IExvYWRlZE1vZGVscykge1xuICAgIHRoaXMubW9kZWxzID0gbW9kZWxzO1xuICB9XG5cbiAgYnVpbGRMZXZlbChsZXZlbDogTGV2ZWxDb25maWcpOiB2b2lkIHtcbiAgICB0aGlzLmRpc3Bvc2VMZXZlbCgpO1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcblxuICAgIGNvbnN0IHNlZ3MgPSAxMjg7XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoTUFQX1NJWkUsIE1BUF9TSVpFLCBzZWdzLCBzZWdzKTtcbiAgICBnZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuXG4gICAgY29uc3QgcG9zID0gZ2VvLmF0dHJpYnV0ZXMucG9zaXRpb247XG4gICAgY29uc3QgY291bnQgPSBwb3MuY291bnQ7XG5cbiAgICAvLyBCdWlsZCAzRCBleHRydWRlZCBtb3JwaCB0YXJnZXQgcG9zaXRpb25zICYgbm9ybWFsc1xuICAgIGNvbnN0IHRhcmdldFBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkoY291bnQgKiAzKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSBwb3MuZ2V0WChpKTtcbiAgICAgIGNvbnN0IHogPSBwb3MuZ2V0WihpKTtcbiAgICAgIGNvbnN0IGVsZXZNID0gbGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHopO1xuICAgICAgY29uc3QgeTNkID0gZWxldmF0aW9uVG9Xb3JsZFkoZWxldk0sIGxldmVsLmJhc2VFbGV2YXRpb24pO1xuICAgICAgdGFyZ2V0UG9zaXRpb25zW2kgKiAzXSA9IHg7XG4gICAgICB0YXJnZXRQb3NpdGlvbnNbaSAqIDMgKyAxXSA9IHkzZDtcbiAgICAgIHRhcmdldFBvc2l0aW9uc1tpICogMyArIDJdID0gejtcbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIGFjY3VyYXRlIDNEIG5vcm1hbHMgYnkgY29weWluZyB0YXJnZXRQb3NpdGlvbnMgaW50byBhIHRlbXAgZ2VvbWV0cnlcbiAgICBjb25zdCB0bXBHZW8gPSBnZW8uY2xvbmUoKTtcbiAgICB0bXBHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUodGFyZ2V0UG9zaXRpb25zLnNsaWNlKCksIDMpKTtcbiAgICB0bXBHZW8uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcbiAgICBjb25zdCB0YXJnZXROb3JtYWxzID0gKHRtcEdlby5hdHRyaWJ1dGVzLm5vcm1hbC5hcnJheSBhcyBGbG9hdDMyQXJyYXkpLnNsaWNlKCk7XG4gICAgdG1wR2VvLmRpc3Bvc2UoKTtcblxuICAgIGdlby5tb3JwaEF0dHJpYnV0ZXMucG9zaXRpb24gPSBbbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZSh0YXJnZXRQb3NpdGlvbnMsIDMpXTtcbiAgICBnZW8ubW9ycGhBdHRyaWJ1dGVzLm5vcm1hbCA9IFtuZXcgVEhSRUUuQnVmZmVyQXR0cmlidXRlKHRhcmdldE5vcm1hbHMsIDMpXTtcbiAgICBnZW8ubW9ycGhUYXJnZXRzUmVsYXRpdmUgPSBmYWxzZTtcblxuICAgIGNvbnN0IHRleDJEID0gYnVpbGRUb3BvVGV4dHVyZShsZXZlbCwgJzJkJyk7XG4gICAgY29uc3QgdGV4M0QgPSBidWlsZFRvcG9UZXh0dXJlKGxldmVsLCAnM2QnKTtcblxuICAgIHRoaXMudGVycmFpbk1hdDJEID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGV4MkQsXG4gICAgICByb3VnaG5lc3M6IDAuOTIsXG4gICAgICBtZXRhbG5lc3M6IDAuMCxcbiAgICB9KTtcbiAgICB0aGlzLnRlcnJhaW5NZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCB0aGlzLnRlcnJhaW5NYXQyRCk7XG4gICAgdGhpcy50ZXJyYWluTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnRlcnJhaW5NZXNoLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICB0aGlzLnRlcnJhaW5NZXNoLm1vcnBoVGFyZ2V0SW5mbHVlbmNlcyA9IFswXTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnRlcnJhaW5NZXNoKTtcblxuICAgIC8vIE92ZXJsYWlkIDNEIGx1c2ggdGVycmFpbiBsYXllciB0aGF0IGNyb3NzLWZhZGVzIGNsZWFubHkgaW4gM0QgbW9kZSAobm8gc2hhZGVyIHJlY29tcGlsZSEpXG4gICAgdGhpcy50ZXJyYWluTWF0M0QgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0ZXgzRCxcbiAgICAgIHJvdWdobmVzczogMC44OCxcbiAgICAgIG1ldGFsbmVzczogMC4wLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjAsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHBvbHlnb25PZmZzZXQ6IHRydWUsXG4gICAgICBwb2x5Z29uT2Zmc2V0RmFjdG9yOiAtMSxcbiAgICAgIHBvbHlnb25PZmZzZXRVbml0czogLTEsXG4gICAgfSk7XG4gICAgdGhpcy50ZXJyYWluM0RNZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCB0aGlzLnRlcnJhaW5NYXQzRCk7XG4gICAgdGhpcy50ZXJyYWluM0RNZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMudGVycmFpbjNETWVzaC5tb3JwaFRhcmdldEluZmx1ZW5jZXMgPSBbMF07XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy50ZXJyYWluM0RNZXNoKTtcblxuICAgIC8vIFdhcm0gd29vZGVuIGRpb3JhbWEgbWFwLXRhYmxlIHBsaW50aCB1bmRlcm5lYXRoIHRoZSBxdWFkIHNoZWV0XG4gICAgY29uc3QgcGxpbnRoR2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KE1BUF9TSVpFICsgMS4yLCAyLjIsIE1BUF9TSVpFICsgMS4yKTtcbiAgICBjb25zdCBwbGludGhNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4NWMzZTI2LFxuICAgICAgcm91Z2huZXNzOiAwLjg2LFxuICAgICAgbWV0YWxuZXNzOiAwLjA0LFxuICAgIH0pO1xuICAgIHRoaXMucGxpbnRoTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHBsaW50aEdlbywgcGxpbnRoTWF0KTtcbiAgICB0aGlzLnBsaW50aE1lc2gucG9zaXRpb24ueSA9IC0xLjE0O1xuICAgIHRoaXMucGxpbnRoTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnBsaW50aE1lc2gpO1xuXG4gICAgLy8gQnVpbGQgM0QgZmxvd2luZyBzdHJlYW0gd2F0ZXIgcmliYm9uXG4gICAgdGhpcy5idWlsZFN0cmVhbU1lc2gobGV2ZWwpO1xuXG4gICAgLy8gUGxhY2UgVHJhaWxoZWFkICYgSGVsaXBhZCAzRCBtb2RlbHNcbiAgICB0aGlzLnRyYWlsaGVhZE9iaiA9IHRoaXMubW9kZWxzLnRyYWlsaGVhZC5jbG9uZSgpO1xuICAgIHRoaXMudHJhaWxoZWFkT2JqLnBvc2l0aW9uLnNldChsZXZlbC50cmFpbGhlYWQueCwgMCwgbGV2ZWwudHJhaWxoZWFkLnopO1xuICAgIHRoaXMudHJhaWxoZWFkT2JqLnJvdGF0aW9uLnkgPSBNYXRoLlBJICogMC4yNTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnRyYWlsaGVhZE9iaik7XG5cbiAgICB0aGlzLmhlbGlwYWRPYmogPSB0aGlzLm1vZGVscy5oZWxpcGFkLmNsb25lKCk7XG4gICAgdGhpcy5oZWxpcGFkT2JqLnBvc2l0aW9uLnNldChsZXZlbC5oZWxpcGFkLngsIDAsIGxldmVsLmhlbGlwYWQueik7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5oZWxpcGFkT2JqKTtcblxuICAgIC8vIFNjYXR0ZXIgbHVzaCBhbHBpbmUgcGluZSB0cmVlcyAmIGdyYW5pdGUgYm91bGRlcnMgKGRldGVybWluaXN0aWMgcHNldWRvLXJhbmRvbSlcbiAgICB0aGlzLmJ1aWxkUHJvcHMobGV2ZWwpO1xuXG4gICAgdGhpcy5zZXRFeHRydXNpb24odGhpcy5leHRydXNpb25UKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdHJlYW1NZXNoKGxldmVsOiBMZXZlbENvbmZpZyk6IHZvaWQge1xuICAgIGlmIChsZXZlbC5zdHJlYW1QYXRoLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICBjb25zdCBjdXJ2ZVB0cyA9IGxldmVsLnN0cmVhbVBhdGgubWFwKChwKSA9PiBuZXcgVEhSRUUuVmVjdG9yMyhwLngsIDAsIHAueikpO1xuICAgIGNvbnN0IGN1cnZlID0gbmV3IFRIUkVFLkNhdG11bGxSb21DdXJ2ZTMoY3VydmVQdHMpO1xuICAgIGNvbnN0IHNhbXBsZXMgPSA1NjtcbiAgICBjb25zdCBwb3NpdGlvbnM6IG51bWJlcltdID0gW107XG4gICAgY29uc3QgdXZzOiBudW1iZXJbXSA9IFtdO1xuICAgIGNvbnN0IGluZGljZXM6IG51bWJlcltdID0gW107XG4gICAgY29uc3QgYmFzZVk6IG51bWJlcltdID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc2FtcGxlcztcbiAgICAgIGNvbnN0IHB0ID0gY3VydmUuZ2V0UG9pbnQodCk7XG4gICAgICBjb25zdCB0YW4gPSBjdXJ2ZS5nZXRUYW5nZW50KHQpLm5vcm1hbGl6ZSgpO1xuICAgICAgY29uc3QgcGVycFggPSAtdGFuLno7XG4gICAgICBjb25zdCBwZXJwWiA9IHRhbi54O1xuICAgICAgY29uc3Qgc3QgPSBkaXN0YW5jZVRvU3RyZWFtKHB0LngsIHB0LnosIGxldmVsLnN0cmVhbVBhdGgpO1xuICAgICAgY29uc3QgaGFsZlcgPSBNYXRoLm1heCgwLjU1LCBzdC53aWR0aCAqIDAuNjIpO1xuXG4gICAgICBjb25zdCBlID0gbGV2ZWwuZ2V0RWxldmF0aW9uKHB0LngsIHB0LnopO1xuICAgICAgY29uc3QgeTNkID0gZWxldmF0aW9uVG9Xb3JsZFkoZSwgbGV2ZWwuYmFzZUVsZXZhdGlvbikgKyAwLjE0O1xuXG4gICAgICBwb3NpdGlvbnMucHVzaChwdC54IC0gcGVycFggKiBoYWxmVywgMC4wNSwgcHQueiAtIHBlcnBaICogaGFsZlcpO1xuICAgICAgcG9zaXRpb25zLnB1c2gocHQueCArIHBlcnBYICogaGFsZlcsIDAuMDUsIHB0LnogKyBwZXJwWiAqIGhhbGZXKTtcbiAgICAgIGJhc2VZLnB1c2goeTNkLCB5M2QpO1xuICAgICAgdXZzLnB1c2goMCwgdCAqIDgsIDEsIHQgKiA4KTtcblxuICAgICAgaWYgKGkgPCBzYW1wbGVzKSB7XG4gICAgICAgIGNvbnN0IGEgPSBpICogMjtcbiAgICAgICAgY29uc3QgYiA9IGEgKyAxO1xuICAgICAgICBjb25zdCBjID0gYSArIDI7XG4gICAgICAgIGNvbnN0IGQgPSBhICsgMztcbiAgICAgICAgaW5kaWNlcy5wdXNoKGEsIGMsIGIsIGIsIGMsIGQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkZsb2F0MzJCdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKSk7XG4gICAgZ2VvLnNldEF0dHJpYnV0ZSgndXYnLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZSh1dnMsIDIpKTtcbiAgICBnZW8uc2V0SW5kZXgoaW5kaWNlcyk7XG4gICAgZ2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG5cbiAgICB0aGlzLnN0cmVhbUdlbyA9IGdlbztcbiAgICB0aGlzLnN0cmVhbUJhc2VZID0gbmV3IEZsb2F0MzJBcnJheShiYXNlWSk7XG4gICAgdGhpcy5zdHJlYW1NYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4MmY5NGQxLFxuICAgICAgZW1pc3NpdmU6IDB4MGUzOTU5LFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuMjUsXG4gICAgICByb3VnaG5lc3M6IDAuMixcbiAgICAgIG1ldGFsbmVzczogMC4xMixcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4wLFxuICAgIH0pO1xuICAgIHRoaXMuc3RyZWFtTWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgdGhpcy5zdHJlYW1NYXQpO1xuICAgIHRoaXMuc3RyZWFtTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnN0cmVhbU1lc2gpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFByb3BzKGxldmVsOiBMZXZlbENvbmZpZyk6IHZvaWQge1xuICAgIC8vIEV4dHJhY3QgcGluZSBnZW9tZXRyeS9tYXRlcmlhbCBmcm9tIGxvYWRlZCBHTEJcbiAgICBsZXQgcGluZUdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnkgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgcGluZU1hdDogVEhSRUUuTWF0ZXJpYWwgfCBudWxsID0gbnVsbDtcbiAgICB0aGlzLm1vZGVscy5waW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5NZXNoICYmICFwaW5lR2VvKSB7XG4gICAgICAgIGNvbnN0IGcgPSBvYmouZ2VvbWV0cnkuY2xvbmUoKTtcbiAgICAgICAgZy5zY2FsZShvYmouc2NhbGUueCwgb2JqLnNjYWxlLnksIG9iai5zY2FsZS56KTtcbiAgICAgICAgcGluZUdlbyA9IGc7XG4gICAgICAgIHBpbmVNYXQgPSBvYmoubWF0ZXJpYWwgYXMgVEhSRUUuTWF0ZXJpYWw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBsZXQgcm9ja0dlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnkgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgcm9ja01hdDogVEhSRUUuTWF0ZXJpYWwgfCBudWxsID0gbnVsbDtcbiAgICB0aGlzLm1vZGVscy5ib3VsZGVyLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5NZXNoICYmICFyb2NrR2VvKSB7XG4gICAgICAgIGNvbnN0IGcgPSBvYmouZ2VvbWV0cnkuY2xvbmUoKTtcbiAgICAgICAgZy5zY2FsZShvYmouc2NhbGUueCwgb2JqLnNjYWxlLnksIG9iai5zY2FsZS56KTtcbiAgICAgICAgcm9ja0dlbyA9IGc7XG4gICAgICAgIHJvY2tNYXQgPSBvYmoubWF0ZXJpYWwgYXMgVEhSRUUuTWF0ZXJpYWw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnBpbmVEYXRhID0gW107XG4gICAgdGhpcy5ib3VsZGVyRGF0YSA9IFtdO1xuXG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBMQ0dcbiAgICBsZXQgc2VlZCA9IGxldmVsLmlkICogOTMwMSArIDQ5Mjk3O1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzZWVkID0gKHNlZWQgKiAxNjgwNykgJSAyMTQ3NDgzNjQ3O1xuICAgICAgcmV0dXJuIChzZWVkIC0gMSkgLyAyMTQ3NDgzNjQ2O1xuICAgIH07XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyMDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKHJhbmQoKSAtIDAuNSkgKiAoTUFQX1NJWkUgLSAyLjYpO1xuICAgICAgY29uc3QgeiA9IChyYW5kKCkgLSAwLjUpICogKE1BUF9TSVpFIC0gMi42KTtcblxuICAgICAgLy8gS2VlcCBjbGVhciBvZiB0cmFpbGhlYWQsIGhlbGlwYWQsIGZvcmRzLCBhbmQgc2NlbmljIG92ZXJsb29rc1xuICAgICAgaWYgKE1hdGguaHlwb3QoeCAtIGxldmVsLnRyYWlsaGVhZC54LCB6IC0gbGV2ZWwudHJhaWxoZWFkLnopIDwgMy40KSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmh5cG90KHggLSBsZXZlbC5oZWxpcGFkLngsIHogLSBsZXZlbC5oZWxpcGFkLnopIDwgMy44KSBjb250aW51ZTtcbiAgICAgIGlmIChsZXZlbC5mb3JkWm9uZXMuc29tZSgoZikgPT4gTWF0aC5oeXBvdCh4IC0gZi54LCB6IC0gZi56KSA8IGYucmFkaXVzICsgMS4wKSkgY29udGludWU7XG4gICAgICBpZiAobGV2ZWwuc2NlbmljU3BvdHMuc29tZSgocykgPT4gTWF0aC5oeXBvdCh4IC0gcy54LCB6IC0gcy56KSA8IHMucmFkaXVzICsgMC42KSkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHN0ID0gZGlzdGFuY2VUb1N0cmVhbSh4LCB6LCBsZXZlbC5zdHJlYW1QYXRoKTtcbiAgICAgIGlmIChzdC5kaXN0IDwgc3Qud2lkdGggKyAxLjEpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBlID0gbGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHopO1xuICAgICAgY29uc3QgZ3ggPSAobGV2ZWwuZ2V0RWxldmF0aW9uKHggKyAwLjUsIHopIC0gbGV2ZWwuZ2V0RWxldmF0aW9uKHggLSAwLjUsIHopKSAvICgxLjAgKiBNRVRFUlNfUEVSX1VOSVQpO1xuICAgICAgY29uc3QgZ3ogPSAobGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHogKyAwLjUpIC0gbGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHogLSAwLjUpKSAvICgxLjAgKiBNRVRFUlNfUEVSX1VOSVQpO1xuICAgICAgY29uc3QgZ3JhZGUgPSBNYXRoLmh5cG90KGd4LCBneikgKiAxMDA7XG4gICAgICBjb25zdCBlbGV2WSA9IGVsZXZhdGlvblRvV29ybGRZKGUsIGxldmVsLmJhc2VFbGV2YXRpb24pO1xuXG4gICAgICBpZiAoZ3JhZGUgPiAxNy41KSB7XG4gICAgICAgIGlmICh0aGlzLmJvdWxkZXJEYXRhLmxlbmd0aCA8IDQ4ICYmIHJhbmQoKSA8IDAuNDUpIHtcbiAgICAgICAgICB0aGlzLmJvdWxkZXJEYXRhLnB1c2goe1xuICAgICAgICAgICAgeCxcbiAgICAgICAgICAgIHosXG4gICAgICAgICAgICBlbGV2WSxcbiAgICAgICAgICAgIHNjYWxlOiAwLjY1ICsgcmFuZCgpICogMC42NSxcbiAgICAgICAgICAgIHJvdFk6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUgPCAyNjggJiYgdGhpcy5waW5lRGF0YS5sZW5ndGggPCAyMTApIHtcbiAgICAgICAgdGhpcy5waW5lRGF0YS5wdXNoKHtcbiAgICAgICAgICB4LFxuICAgICAgICAgIHosXG4gICAgICAgICAgZWxldlksXG4gICAgICAgICAgc2NhbGU6IDAuNzIgKyByYW5kKCkgKiAwLjYyLFxuICAgICAgICAgIHJvdFk6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocGluZUdlbyAmJiBwaW5lTWF0ICYmIHRoaXMucGluZURhdGEubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5waW5lSW5zdGFuY2VkID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2gocGluZUdlbywgcGluZU1hdCwgdGhpcy5waW5lRGF0YS5sZW5ndGgpO1xuICAgICAgdGhpcy5waW5lSW5zdGFuY2VkLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgdGhpcy5waW5lSW5zdGFuY2VkLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgLy8gU2V0IHN1YnRsZSBjb2xvciB2YXJpYXRpb24gYmVmb3JlIHNoYWRlciB3YXJtdXBcbiAgICAgIGNvbnN0IGNvbCA9IG5ldyBUSFJFRS5Db2xvcigpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBpbmVEYXRhLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbC5zZXRIU0woMC4zMiArIChyYW5kKCkgLSAwLjUpICogMC4wNCwgMC4zNCwgMC44NSArIChyYW5kKCkgLSAwLjUpICogMC4xNik7XG4gICAgICAgIHRoaXMucGluZUluc3RhbmNlZC5zZXRDb2xvckF0KGksIGNvbCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5waW5lSW5zdGFuY2VkLmluc3RhbmNlQ29sb3IpIHRoaXMucGluZUluc3RhbmNlZC5pbnN0YW5jZUNvbG9yLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMucGluZUluc3RhbmNlZCk7XG4gICAgfVxuXG4gICAgaWYgKHJvY2tHZW8gJiYgcm9ja01hdCAmJiB0aGlzLmJvdWxkZXJEYXRhLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuYm91bGRlckluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHJvY2tHZW8sIHJvY2tNYXQsIHRoaXMuYm91bGRlckRhdGEubGVuZ3RoKTtcbiAgICAgIHRoaXMuYm91bGRlckluc3RhbmNlZC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuYm91bGRlckluc3RhbmNlZC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuYm91bGRlckluc3RhbmNlZCk7XG4gICAgfVxuICB9XG5cbiAgZ2V0U3VyZmFjZVkoeDogbnVtYmVyLCB6OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGlmICghdGhpcy5sZXZlbCkgcmV0dXJuIDA7XG4gICAgY29uc3QgZSA9IHRoaXMubGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHopO1xuICAgIHJldHVybiBlbGV2YXRpb25Ub1dvcmxkWShlLCB0aGlzLmxldmVsLmJhc2VFbGV2YXRpb24pICogdGhpcy5leHRydXNpb25UO1xuICB9XG5cbiAgc2V0RXh0cnVzaW9uKHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZXh0cnVzaW9uVCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgICBpZiAodGhpcy50ZXJyYWluTWVzaCAmJiB0aGlzLnRlcnJhaW5NZXNoLm1vcnBoVGFyZ2V0SW5mbHVlbmNlcykge1xuICAgICAgdGhpcy50ZXJyYWluTWVzaC5tb3JwaFRhcmdldEluZmx1ZW5jZXNbMF0gPSB0aGlzLmV4dHJ1c2lvblQ7XG4gICAgfVxuICAgIGlmICh0aGlzLnRlcnJhaW4zRE1lc2ggJiYgdGhpcy50ZXJyYWluM0RNZXNoLm1vcnBoVGFyZ2V0SW5mbHVlbmNlcykge1xuICAgICAgdGhpcy50ZXJyYWluM0RNZXNoLm1vcnBoVGFyZ2V0SW5mbHVlbmNlc1swXSA9IHRoaXMuZXh0cnVzaW9uVDtcbiAgICB9XG4gICAgaWYgKHRoaXMudGVycmFpbk1hdDNEKSB7XG4gICAgICAvLyBTbW9vdGhseSBjcm9zc2ZhZGUgZnJvbSB3YXJtIHBhcmNobWVudCBxdWFkIHNoZWV0ICgyRCkgdG8gbHVzaCAzRCBhbHBpbmUgdGVycmFpbiAod2l0aCBjb250b3VycyEpXG4gICAgICB0aGlzLnRlcnJhaW5NYXQzRC5vcGFjaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC44OCwgKHRoaXMuZXh0cnVzaW9uVCAtIDAuMDgpIC8gMC43MikpO1xuICAgIH1cblxuICAgIC8vIFBvcCBpbiAzRCBwaW5lcywgcm9ja3MsIHRyYWlsaGVhZCwgYW5kIGhlbGlwYWQgYXMgZXh0cnVzaW9uIHJpc2VzXG4gICAgY29uc3QgcHJvcFNjYWxlID0gTWF0aC5tYXgoMC4wMDEsIE1hdGgubWluKDEsICh0aGlzLmV4dHJ1c2lvblQgLSAwLjEyKSAvIDAuNzIpKTtcbiAgICBjb25zdCBzaG93UHJvcHMgPSB0aGlzLmV4dHJ1c2lvblQgPiAwLjEyO1xuXG4gICAgaWYgKHRoaXMucGluZUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5waW5lSW5zdGFuY2VkLnZpc2libGUgPSBzaG93UHJvcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucGluZURhdGEubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMucGluZURhdGFbaV07XG4gICAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KHAueCwgcC5lbGV2WSAqIHRoaXMuZXh0cnVzaW9uVCAtIDAuMDUsIHAueik7XG4gICAgICAgIHRoaXMuZHVtbXkucm90YXRpb24uc2V0KDAsIHAucm90WSwgMCk7XG4gICAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0U2NhbGFyKHAuc2NhbGUgKiBwcm9wU2NhbGUpO1xuICAgICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICB0aGlzLnBpbmVJbnN0YW5jZWQuc2V0TWF0cml4QXQoaSwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgfVxuICAgICAgdGhpcy5waW5lSW5zdGFuY2VkLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5ib3VsZGVySW5zdGFuY2VkKSB7XG4gICAgICB0aGlzLmJvdWxkZXJJbnN0YW5jZWQudmlzaWJsZSA9IHNob3dQcm9wcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ib3VsZGVyRGF0YS5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ib3VsZGVyRGF0YVtpXTtcbiAgICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQoYi54LCBiLmVsZXZZICogdGhpcy5leHRydXNpb25UIC0gMC4xMiwgYi56KTtcbiAgICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQoMCwgYi5yb3RZLCAwKTtcbiAgICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXRTY2FsYXIoYi5zY2FsZSAqIHByb3BTY2FsZSk7XG4gICAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIHRoaXMuYm91bGRlckluc3RhbmNlZC5zZXRNYXRyaXhBdChpLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICB9XG4gICAgICB0aGlzLmJvdWxkZXJJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRyYWlsaGVhZE9iaiAmJiB0aGlzLmxldmVsKSB7XG4gICAgICBjb25zdCB0eSA9IHRoaXMuZ2V0U3VyZmFjZVkodGhpcy5sZXZlbC50cmFpbGhlYWQueCwgdGhpcy5sZXZlbC50cmFpbGhlYWQueik7XG4gICAgICB0aGlzLnRyYWlsaGVhZE9iai5wb3NpdGlvbi55ID0gdHk7XG4gICAgICB0aGlzLnRyYWlsaGVhZE9iai5zY2FsZS5zZXRTY2FsYXIocHJvcFNjYWxlKTtcbiAgICAgIHRoaXMudHJhaWxoZWFkT2JqLnZpc2libGUgPSBzaG93UHJvcHM7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaGVsaXBhZE9iaiAmJiB0aGlzLmxldmVsKSB7XG4gICAgICBjb25zdCBoeSA9IHRoaXMuZ2V0U3VyZmFjZVkodGhpcy5sZXZlbC5oZWxpcGFkLngsIHRoaXMubGV2ZWwuaGVsaXBhZC56KTtcbiAgICAgIHRoaXMuaGVsaXBhZE9iai5wb3NpdGlvbi55ID0gaHk7XG4gICAgICB0aGlzLmhlbGlwYWRPYmouc2NhbGUuc2V0U2NhbGFyKHByb3BTY2FsZSk7XG4gICAgICB0aGlzLmhlbGlwYWRPYmoudmlzaWJsZSA9IHNob3dQcm9wcztcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdHJlYW1NZXNoICYmIHRoaXMuc3RyZWFtR2VvICYmIHRoaXMuc3RyZWFtTWF0KSB7XG4gICAgICB0aGlzLnN0cmVhbU1hdC5vcGFjaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC44NCwgKHRoaXMuZXh0cnVzaW9uVCAtIDAuMTUpIC8gMC42NSkpO1xuICAgICAgdGhpcy5zdHJlYW1NZXNoLnZpc2libGUgPSB0aGlzLmV4dHJ1c2lvblQgPiAwLjE1O1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5zdHJlYW1HZW8uYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RyZWFtQmFzZVkubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgcG9zLnNldFkoaSwgdGhpcy5zdHJlYW1CYXNlWVtpXSAqIHRoaXMuZXh0cnVzaW9uVCk7XG4gICAgICB9XG4gICAgICBwb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVdhdGVyKGR0OiBudW1iZXIsIHdlYXRoZXI6IFdlYXRoZXJNb2RlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0cmVhbUdlbyB8fCAhdGhpcy5zdHJlYW1NYXQgfHwgIXRoaXMuc3RyZWFtTWVzaD8udmlzaWJsZSkgcmV0dXJuO1xuICAgIHRoaXMud2F0ZXJUaW1lICs9IGR0ICogKHdlYXRoZXIgPT09ICdyYWluJyA/IDIuNCA6IDEuMCk7XG4gICAgY29uc3QgZmxvb2RMaWZ0ID0gd2VhdGhlciA9PT0gJ3JhaW4nID8gMC4zNCAqIHRoaXMuZXh0cnVzaW9uVCA6IDAuMDtcbiAgICBjb25zdCBwb3MgPSB0aGlzLnN0cmVhbUdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RyZWFtQmFzZVkubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHJpcHBsZSA9IE1hdGguc2luKHRoaXMud2F0ZXJUaW1lICogMy41ICsgaSAqIDAuNDUpICogMC4wNDtcbiAgICAgIHBvcy5zZXRZKGksIHRoaXMuc3RyZWFtQmFzZVlbaV0gKiB0aGlzLmV4dHJ1c2lvblQgKyBmbG9vZExpZnQgKyByaXBwbGUpO1xuICAgIH1cbiAgICBwb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuc3RyZWFtTWF0LmNvbG9yLnNldEhleCh3ZWF0aGVyID09PSAncmFpbicgPyAweDI2NmI5NiA6IDB4MmY5NGQxKTtcbiAgfVxuXG4gIGdldEV4dHJ1c2lvbigpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmV4dHJ1c2lvblQ7XG4gIH1cblxuICBkaXNwb3NlTGV2ZWwoKTogdm9pZCB7XG4gICAgd2hpbGUgKHRoaXMuZ3JvdXAuY2hpbGRyZW4ubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5ncm91cC5yZW1vdmUodGhpcy5ncm91cC5jaGlsZHJlblswXSk7XG4gICAgfVxuICAgIHRoaXMudGVycmFpbk1hdDJEPy5tYXA/LmRpc3Bvc2UoKTtcbiAgICB0aGlzLnRlcnJhaW5NYXQyRD8uZGlzcG9zZSgpO1xuICAgIHRoaXMudGVycmFpbk1hdDNEPy5tYXA/LmRpc3Bvc2UoKTtcbiAgICB0aGlzLnRlcnJhaW5NYXQzRD8uZGlzcG9zZSgpO1xuICAgIHRoaXMudGVycmFpbk1lc2g/Lmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICB0aGlzLnBsaW50aE1lc2g/Lmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAodGhpcy5wbGludGhNZXNoPy5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCB8IHVuZGVmaW5lZCk/LmRpc3Bvc2UoKTtcbiAgICB0aGlzLnN0cmVhbUdlbz8uZGlzcG9zZSgpO1xuICAgIHRoaXMuc3RyZWFtTWF0Py5kaXNwb3NlKCk7XG4gICAgdGhpcy5waW5lSW5zdGFuY2VkPy5nZW9tZXRyeS5kaXNwb3NlKCk7XG4gICAgdGhpcy5ib3VsZGVySW5zdGFuY2VkPy5nZW9tZXRyeS5kaXNwb3NlKCk7XG5cbiAgICB0aGlzLnRlcnJhaW5NZXNoID0gbnVsbDtcbiAgICB0aGlzLnRlcnJhaW4zRE1lc2ggPSBudWxsO1xuICAgIHRoaXMudGVycmFpbk1hdDJEID0gbnVsbDtcbiAgICB0aGlzLnRlcnJhaW5NYXQzRCA9IG51bGw7XG4gICAgdGhpcy5wbGludGhNZXNoID0gbnVsbDtcbiAgICB0aGlzLnN0cmVhbU1lc2ggPSBudWxsO1xuICAgIHRoaXMuc3RyZWFtR2VvID0gbnVsbDtcbiAgICB0aGlzLnN0cmVhbU1hdCA9IG51bGw7XG4gICAgdGhpcy5waW5lSW5zdGFuY2VkID0gbnVsbDtcbiAgICB0aGlzLmJvdWxkZXJJbnN0YW5jZWQgPSBudWxsO1xuICAgIHRoaXMudHJhaWxoZWFkT2JqID0gbnVsbDtcbiAgICB0aGlzLmhlbGlwYWRPYmogPSBudWxsO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUge1xuICBHcmFkZVN0YXR1cyxcbiAgTGV2ZWxDb25maWcsXG4gIFJvdXRlU3VtbWFyeSxcbiAgVHJhaWxTZWdtZW50LFxuICBWZWMyLFxuICBXYXlwb2ludCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBNRVRFUlNfUEVSX1VOSVQsIGRpc3RhbmNlVG9TdHJlYW0sIGVsZXZhdGlvblRvV29ybGRZIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBMb2FkZWRNb2RlbHMgfSBmcm9tICcuL3RlcnJhaW4nO1xuXG5jb25zdCBTVEFUVVNfQ09MT1JTOiBSZWNvcmQ8R3JhZGVTdGF0dXMsIG51bWJlcj4gPSB7XG4gIGFjY2Vzc2libGU6IDB4MmQ4YTRlLFxuICBzdGVlcDogMHhkOTgyMTgsXG4gIGNsaWZmOiAweGM5MmEyYSxcbiAgaGF6YXJkOiAweDE5NzFjMixcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgSG92ZXJQcmV2aWV3IHtcbiAgdmFsaWQ6IGJvb2xlYW47XG4gIHg6IG51bWJlcjtcbiAgejogbnVtYmVyO1xuICBlbGV2YXRpb246IG51bWJlcjtcbiAgc2VnbWVudExlbmd0aE06IG51bWJlcjtcbiAgYXZnR3JhZGU6IG51bWJlcjtcbiAgbWF4R3JhZGU6IG51bWJlcjtcbiAgc3RhdHVzOiBHcmFkZVN0YXR1cztcbiAgbGFiZWw6IHN0cmluZztcbiAgd2lsbFNuYXBIZWxpcGFkOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgVHJhaWxNYW5hZ2VyIHtcbiAgcHVibGljIHJlYWRvbmx5IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyB3YXlwb2ludHM6IFdheXBvaW50W10gPSBbXTtcbiAgcHVibGljIHNlZ21lbnRzOiBUcmFpbFNlZ21lbnRbXSA9IFtdO1xuXG4gIHByaXZhdGUgbGV2ZWw6IExldmVsQ29uZmlnO1xuICBwcml2YXRlIHJlYWRvbmx5IG1vZGVsczogTG9hZGVkTW9kZWxzO1xuICBwcml2YXRlIGV4dHJ1c2lvblQgPSAwO1xuXG4gIHByaXZhdGUgc2VnbWVudE1lc2hlczogVEhSRUUuT2JqZWN0M0RbXSA9IFtdO1xuICBwcml2YXRlIHBpbk1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG4gIHByaXZhdGUgYnJpZGdlTWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gIHByaXZhdGUgcHJldmlld0xpbmU6IFRIUkVFLkxpbmU7XG4gIHByaXZhdGUgcHJldmlld01hdDogVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgcHJldmlld0RvdDogVEhSRUUuTWVzaDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHBpbkdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjMyLCAxMiwgMTApO1xuICBwcml2YXRlIHJlYWRvbmx5IHBpbk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgY29sb3I6IDB4ZmFmNGU2LFxuICAgIGVtaXNzaXZlOiAweDNiMjgxNCxcbiAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4yNSxcbiAgICByb3VnaG5lc3M6IDAuNCxcbiAgfSk7XG5cbiAgY29uc3RydWN0b3IobGV2ZWw6IExldmVsQ29uZmlnLCBtb2RlbHM6IExvYWRlZE1vZGVscykge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLm1vZGVscyA9IG1vZGVscztcblxuICAgIHRoaXMucHJldmlld01hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweDJkOGE0ZSB9KTtcbiAgICBjb25zdCBwR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCkuc2V0RnJvbVBvaW50cyhbXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMygpLFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoKSxcbiAgICBdKTtcbiAgICB0aGlzLnByZXZpZXdMaW5lID0gbmV3IFRIUkVFLkxpbmUocEdlbywgdGhpcy5wcmV2aWV3TWF0KTtcbiAgICB0aGlzLnByZXZpZXdMaW5lLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnByZXZpZXdMaW5lKTtcblxuICAgIHRoaXMucHJldmlld0RvdCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjI4LCAwLjUyLCAyMCksXG4gICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHgyZDhhNGUsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICB9KSxcbiAgICApO1xuICAgIHRoaXMucHJldmlld0RvdC5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIHRoaXMucHJldmlld0RvdC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5wcmV2aWV3RG90KTtcblxuICAgIHRoaXMucmVzZXRGb3JMZXZlbChsZXZlbCk7XG4gIH1cblxuICByZXNldEZvckxldmVsKGxldmVsOiBMZXZlbENvbmZpZyk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLmNsZWFyVmlzdWFscygpO1xuICAgIGNvbnN0IHRoID0gbGV2ZWwudHJhaWxoZWFkO1xuICAgIHRoaXMud2F5cG9pbnRzID0gW1xuICAgICAge1xuICAgICAgICB4OiB0aC54LFxuICAgICAgICB6OiB0aC56LFxuICAgICAgICBlbGV2YXRpb246IGxldmVsLmdldEVsZXZhdGlvbih0aC54LCB0aC56KSxcbiAgICAgICAgaXNUcmFpbGhlYWQ6IHRydWUsXG4gICAgICB9LFxuICAgIF07XG4gICAgdGhpcy5zZWdtZW50cyA9IFtdO1xuICAgIHRoaXMucHJldmlld0xpbmUudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMucHJldmlld0RvdC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5yZWJ1aWxkVmlzdWFscygpO1xuICB9XG5cbiAgZXZhbHVhdGVTZWdtZW50KGZyb206IFdheXBvaW50LCB0bzogV2F5cG9pbnQpOiBUcmFpbFNlZ21lbnQge1xuICAgIGNvbnN0IGR4ID0gdG8ueCAtIGZyb20ueDtcbiAgICBjb25zdCBkeiA9IHRvLnogLSBmcm9tLno7XG4gICAgY29uc3QgZGlzdFVuaXRzID0gTWF0aC5oeXBvdChkeCwgZHopO1xuICAgIGNvbnN0IGxlbmd0aE1ldGVycyA9IGRpc3RVbml0cyAqIE1FVEVSU19QRVJfVU5JVDtcblxuICAgIGNvbnN0IHNhbXBsZXMgPSBNYXRoLm1heCg4LCBNYXRoLmNlaWwoZGlzdFVuaXRzICogMy41KSk7XG4gICAgbGV0IG1heExvY2FsR3JhZGUgPSAwO1xuICAgIGxldCB0b3RhbEFic0VsZXYgPSAwO1xuICAgIGxldCBjcm9zc2VzU3RyZWFtID0gZmFsc2U7XG4gICAgbGV0IGhhc0JyaWRnZSA9IGZhbHNlO1xuICAgIGxldCBicmlkZ2VQb3M6IFZlYzIgfCB1bmRlZmluZWQ7XG4gICAgbGV0IGxvd1dhc2hvdXRSaXNrID0gZmFsc2U7XG5cbiAgICBsZXQgcHJldlggPSBmcm9tLng7XG4gICAgbGV0IHByZXZaID0gZnJvbS56O1xuICAgIGxldCBwcmV2RSA9IGZyb20uZWxldmF0aW9uO1xuXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCBzeCA9IGZyb20ueCArIGR4ICogdDtcbiAgICAgIGNvbnN0IHN6ID0gZnJvbS56ICsgZHogKiB0O1xuICAgICAgY29uc3Qgc2UgPSB0aGlzLmxldmVsLmdldEVsZXZhdGlvbihzeCwgc3opO1xuXG4gICAgICBjb25zdCBzdGVwTSA9IE1hdGguaHlwb3Qoc3ggLSBwcmV2WCwgc3ogLSBwcmV2WikgKiBNRVRFUlNfUEVSX1VOSVQ7XG4gICAgICBpZiAoc3RlcE0gPiAwLjI1KSB7XG4gICAgICAgIGNvbnN0IGcgPSAoTWF0aC5hYnMoc2UgLSBwcmV2RSkgLyBzdGVwTSkgKiAxMDA7XG4gICAgICAgIGlmIChnID4gbWF4TG9jYWxHcmFkZSkgbWF4TG9jYWxHcmFkZSA9IGc7XG4gICAgICAgIHRvdGFsQWJzRWxldiArPSBNYXRoLmFicyhzZSAtIHByZXZFKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHNlIDwgdGhpcy5sZXZlbC5mbG9vZEVsZXZhdGlvbikge1xuICAgICAgICBsb3dXYXNob3V0UmlzayA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHN0ID0gZGlzdGFuY2VUb1N0cmVhbShzeCwgc3osIHRoaXMubGV2ZWwuc3RyZWFtUGF0aCk7XG4gICAgICBpZiAoc3QuZGlzdCA8IHN0LndpZHRoICogMC43Mikge1xuICAgICAgICBjcm9zc2VzU3RyZWFtID0gdHJ1ZTtcbiAgICAgICAgLy8gQ2hlY2sgaWYgd2l0aGluIGEgdmFsaWQgZm9yZC9icmlkZ2Ugem9uZVxuICAgICAgICBjb25zdCBpbkZvcmQgPSB0aGlzLmxldmVsLmZvcmRab25lcy5zb21lKFxuICAgICAgICAgIChmKSA9PiBNYXRoLmh5cG90KHN4IC0gZi54LCBzeiAtIGYueikgPD0gZi5yYWRpdXMgKyAwLjY1LFxuICAgICAgICApO1xuICAgICAgICBpZiAoaW5Gb3JkIHx8ICFzdC5kZWVwKSB7XG4gICAgICAgICAgaGFzQnJpZGdlID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIWJyaWRnZVBvcykge1xuICAgICAgICAgICAgYnJpZGdlUG9zID0geyB4OiBzdC5jbG9zZXN0WCwgejogc3QuY2xvc2VzdFogfTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcHJldlggPSBzeDtcbiAgICAgIHByZXZaID0gc3o7XG4gICAgICBwcmV2RSA9IHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGF2Z0dyYWRlID0gbGVuZ3RoTWV0ZXJzID4gMC41ID8gKHRvdGFsQWJzRWxldiAvIGxlbmd0aE1ldGVycykgKiAxMDAgOiAwO1xuICAgIGNvbnN0IGVmZmVjdGl2ZUdyYWRlID0gTWF0aC5tYXgoYXZnR3JhZGUsIG1heExvY2FsR3JhZGUgKiAwLjkyKTtcblxuICAgIGxldCBzdGF0dXM6IEdyYWRlU3RhdHVzID0gJ2FjY2Vzc2libGUnO1xuICAgIGxldCBmYWlsdXJlUmVhc29uOiBzdHJpbmcgfCB1bmRlZmluZWQ7XG5cbiAgICBpZiAoZWZmZWN0aXZlR3JhZGUgPiB0aGlzLmxldmVsLm1heEdyYWRlKSB7XG4gICAgICBzdGF0dXMgPSAnY2xpZmYnO1xuICAgICAgZmFpbHVyZVJlYXNvbiA9IGBDbGlmZi1HcmFkZSBGYWlsdXJlICgke2VmZmVjdGl2ZUdyYWRlLnRvRml4ZWQoMSl9JSA+ICR7dGhpcy5sZXZlbC5tYXhHcmFkZX0lIG1heClgO1xuICAgIH0gZWxzZSBpZiAoY3Jvc3Nlc1N0cmVhbSAmJiAhaGFzQnJpZGdlKSB7XG4gICAgICBzdGF0dXMgPSAnaGF6YXJkJztcbiAgICAgIGZhaWx1cmVSZWFzb24gPSAnU3dpZnQgRGVlcCBDdXJyZW50IFx1MjAxNCBjcm9zcyBhdCBhIG1hcmtlZCBGb3JkL0JyaWRnZSB6b25lISc7XG4gICAgfSBlbHNlIGlmIChlZmZlY3RpdmVHcmFkZSA+IHRoaXMubGV2ZWwubWF4R3JhZGUgKiAwLjc0KSB7XG4gICAgICBzdGF0dXMgPSAnc3RlZXAnO1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBmcm9tLFxuICAgICAgdG8sXG4gICAgICBsZW5ndGhNZXRlcnMsXG4gICAgICBhdmdHcmFkZSxcbiAgICAgIG1heEdyYWRlOiBlZmZlY3RpdmVHcmFkZSxcbiAgICAgIHN0YXR1cyxcbiAgICAgIGNyb3NzZXNTdHJlYW0sXG4gICAgICBoYXNCcmlkZ2UsXG4gICAgICBicmlkZ2VQb3MsXG4gICAgICBsb3dXYXNob3V0UmlzayxcbiAgICAgIGZhaWx1cmVSZWFzb24sXG4gICAgfTtcbiAgfVxuXG4gIHVwZGF0ZVByZXZpZXcod3g6IG51bWJlciwgd3o6IG51bWJlcik6IEhvdmVyUHJldmlldyB8IG51bGwge1xuICAgIGlmICh0aGlzLndheXBvaW50cy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGxhc3QgPSB0aGlzLndheXBvaW50c1t0aGlzLndheXBvaW50cy5sZW5ndGggLSAxXTtcbiAgICBpZiAobGFzdC5pc0hlbGlwYWQpIHtcbiAgICAgIHRoaXMuaGlkZVByZXZpZXcoKTtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cblxuICAgIGxldCB0eCA9IHd4O1xuICAgIGxldCB0eiA9IHd6O1xuICAgIGxldCB3aWxsU25hcEhlbGlwYWQgPSBmYWxzZTtcbiAgICBjb25zdCBkaXN0SGVsaSA9IE1hdGguaHlwb3Qod3ggLSB0aGlzLmxldmVsLmhlbGlwYWQueCwgd3ogLSB0aGlzLmxldmVsLmhlbGlwYWQueik7XG4gICAgaWYgKGRpc3RIZWxpIDwgMi42KSB7XG4gICAgICB0eCA9IHRoaXMubGV2ZWwuaGVsaXBhZC54O1xuICAgICAgdHogPSB0aGlzLmxldmVsLmhlbGlwYWQuejtcbiAgICAgIHdpbGxTbmFwSGVsaXBhZCA9IHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgZGlzdExhc3QgPSBNYXRoLmh5cG90KHR4IC0gbGFzdC54LCB0eiAtIGxhc3Queik7XG4gICAgaWYgKGRpc3RMYXN0IDwgMC43NSkge1xuICAgICAgdGhpcy5oaWRlUHJldmlldygpO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgdGFyZ2V0V3A6IFdheXBvaW50ID0ge1xuICAgICAgeDogdHgsXG4gICAgICB6OiB0eixcbiAgICAgIGVsZXZhdGlvbjogdGhpcy5sZXZlbC5nZXRFbGV2YXRpb24odHgsIHR6KSxcbiAgICAgIGlzSGVsaXBhZDogd2lsbFNuYXBIZWxpcGFkLFxuICAgIH07XG4gICAgY29uc3Qgc2VnID0gdGhpcy5ldmFsdWF0ZVNlZ21lbnQobGFzdCwgdGFyZ2V0V3ApO1xuXG4gICAgY29uc3QgcHRzOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgICBjb25zdCBzdGVwcyA9IDE2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBweCA9IGxhc3QueCArICh0eCAtIGxhc3QueCkgKiB0O1xuICAgICAgY29uc3QgcHogPSBsYXN0LnogKyAodHogLSBsYXN0LnopICogdDtcbiAgICAgIGNvbnN0IHB5ID1cbiAgICAgICAgZWxldmF0aW9uVG9Xb3JsZFkodGhpcy5sZXZlbC5nZXRFbGV2YXRpb24ocHgsIHB6KSwgdGhpcy5sZXZlbC5iYXNlRWxldmF0aW9uKSAqXG4gICAgICAgICAgdGhpcy5leHRydXNpb25UICtcbiAgICAgICAgMC4xNjtcbiAgICAgIHB0cy5wdXNoKG5ldyBUSFJFRS5WZWN0b3IzKHB4LCBweSwgcHopKTtcbiAgICB9XG4gICAgdGhpcy5wcmV2aWV3TGluZS5nZW9tZXRyeS5kaXNwb3NlKCk7XG4gICAgdGhpcy5wcmV2aWV3TGluZS5nZW9tZXRyeSA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpLnNldEZyb21Qb2ludHMocHRzKTtcbiAgICB0aGlzLnByZXZpZXdNYXQuY29sb3Iuc2V0SGV4KFNUQVRVU19DT0xPUlNbc2VnLnN0YXR1c10pO1xuICAgIHRoaXMucHJldmlld0xpbmUudmlzaWJsZSA9IHRydWU7XG5cbiAgICBjb25zdCBlbmRZID1cbiAgICAgIGVsZXZhdGlvblRvV29ybGRZKHRhcmdldFdwLmVsZXZhdGlvbiwgdGhpcy5sZXZlbC5iYXNlRWxldmF0aW9uKSAqIHRoaXMuZXh0cnVzaW9uVCArIDAuMTg7XG4gICAgdGhpcy5wcmV2aWV3RG90LnBvc2l0aW9uLnNldCh0eCwgZW5kWSwgdHopO1xuICAgICh0aGlzLnByZXZpZXdEb3QubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwpLmNvbG9yLnNldEhleChTVEFUVVNfQ09MT1JTW3NlZy5zdGF0dXNdKTtcbiAgICB0aGlzLnByZXZpZXdEb3QudmlzaWJsZSA9IHRydWU7XG5cbiAgICBsZXQgbGFiZWwgPSBgR3JhZGU6ICR7c2VnLm1heEdyYWRlLnRvRml4ZWQoMCl9JSBcdTIwMTQgQWNjZXNzaWJsZWA7XG4gICAgaWYgKHNlZy5zdGF0dXMgPT09ICdjbGlmZicpIHtcbiAgICAgIGxhYmVsID0gYEdyYWRlOiAke3NlZy5tYXhHcmFkZS50b0ZpeGVkKDApfSUgXHUyMDE0IENsaWZmLUdyYWRlIEZhaWx1cmUhYDtcbiAgICB9IGVsc2UgaWYgKHNlZy5zdGF0dXMgPT09ICdoYXphcmQnKSB7XG4gICAgICBsYWJlbCA9IGBEZWVwIEN1cnJlbnQgXHUyMDE0IENyb3NzIGF0IEZvcmQgWm9uZSFgO1xuICAgIH0gZWxzZSBpZiAoc2VnLnN0YXR1cyA9PT0gJ3N0ZWVwJykge1xuICAgICAgbGFiZWwgPSBgR3JhZGU6ICR7c2VnLm1heEdyYWRlLnRvRml4ZWQoMCl9JSBcdTIwMTQgU3RlZXBgO1xuICAgIH1cbiAgICBpZiAod2lsbFNuYXBIZWxpcGFkICYmIHNlZy5zdGF0dXMgIT09ICdjbGlmZicgJiYgc2VnLnN0YXR1cyAhPT0gJ2hhemFyZCcpIHtcbiAgICAgIGxhYmVsICs9ICcgXHUyMDIyIFNuYXAgdG8gSGVsaXBhZCc7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBzZWcuc3RhdHVzICE9PSAnY2xpZmYnICYmIHNlZy5zdGF0dXMgIT09ICdoYXphcmQnLFxuICAgICAgeDogdHgsXG4gICAgICB6OiB0eixcbiAgICAgIGVsZXZhdGlvbjogdGFyZ2V0V3AuZWxldmF0aW9uLFxuICAgICAgc2VnbWVudExlbmd0aE06IHNlZy5sZW5ndGhNZXRlcnMsXG4gICAgICBhdmdHcmFkZTogc2VnLmF2Z0dyYWRlLFxuICAgICAgbWF4R3JhZGU6IHNlZy5tYXhHcmFkZSxcbiAgICAgIHN0YXR1czogc2VnLnN0YXR1cyxcbiAgICAgIGxhYmVsLFxuICAgICAgd2lsbFNuYXBIZWxpcGFkLFxuICAgIH07XG4gIH1cblxuICBoaWRlUHJldmlldygpOiB2b2lkIHtcbiAgICB0aGlzLnByZXZpZXdMaW5lLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnByZXZpZXdEb3QudmlzaWJsZSA9IGZhbHNlO1xuICB9XG5cbiAgYWRkV2F5cG9pbnQod3g6IG51bWJlciwgd3o6IG51bWJlcik6IFRyYWlsU2VnbWVudCB8IG51bGwge1xuICAgIGNvbnN0IGxhc3QgPSB0aGlzLndheXBvaW50c1t0aGlzLndheXBvaW50cy5sZW5ndGggLSAxXTtcbiAgICBpZiAoIWxhc3QgfHwgbGFzdC5pc0hlbGlwYWQpIHJldHVybiBudWxsO1xuXG4gICAgbGV0IHR4ID0gd3g7XG4gICAgbGV0IHR6ID0gd3o7XG4gICAgbGV0IGlzSGVsaXBhZCA9IGZhbHNlO1xuICAgIGlmIChNYXRoLmh5cG90KHd4IC0gdGhpcy5sZXZlbC5oZWxpcGFkLngsIHd6IC0gdGhpcy5sZXZlbC5oZWxpcGFkLnopIDwgMi42KSB7XG4gICAgICB0eCA9IHRoaXMubGV2ZWwuaGVsaXBhZC54O1xuICAgICAgdHogPSB0aGlzLmxldmVsLmhlbGlwYWQuejtcbiAgICAgIGlzSGVsaXBhZCA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKE1hdGguaHlwb3QodHggLSBsYXN0LngsIHR6IC0gbGFzdC56KSA8IDAuNzUpIHJldHVybiBudWxsO1xuXG4gICAgY29uc3Qgd3A6IFdheXBvaW50ID0ge1xuICAgICAgeDogdHgsXG4gICAgICB6OiB0eixcbiAgICAgIGVsZXZhdGlvbjogdGhpcy5sZXZlbC5nZXRFbGV2YXRpb24odHgsIHR6KSxcbiAgICAgIGlzSGVsaXBhZCxcbiAgICB9O1xuICAgIGNvbnN0IHNlZyA9IHRoaXMuZXZhbHVhdGVTZWdtZW50KGxhc3QsIHdwKTtcbiAgICB0aGlzLndheXBvaW50cy5wdXNoKHdwKTtcbiAgICB0aGlzLnNlZ21lbnRzLnB1c2goc2VnKTtcbiAgICB0aGlzLmhpZGVQcmV2aWV3KCk7XG4gICAgdGhpcy5yZWJ1aWxkVmlzdWFscygpO1xuICAgIHJldHVybiBzZWc7XG4gIH1cblxuICB1bmRvKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLndheXBvaW50cy5sZW5ndGggPD0gMSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMud2F5cG9pbnRzLnBvcCgpO1xuICAgIHRoaXMuc2VnbWVudHMucG9wKCk7XG4gICAgdGhpcy5yZWJ1aWxkVmlzdWFscygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgY2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldEZvckxldmVsKHRoaXMubGV2ZWwpO1xuICB9XG5cbiAgZ2V0U3VtbWFyeSgpOiBSb3V0ZVN1bW1hcnkge1xuICAgIGxldCB0b3RhbExlbmd0aE1ldGVycyA9IDA7XG4gICAgbGV0IG1heEdyYWRlID0gMDtcbiAgICBsZXQgd2VpZ2h0ZWRHcmFkZSA9IDA7XG4gICAgbGV0IGhhc0NsaWZmRmFpbHVyZSA9IGZhbHNlO1xuICAgIGxldCBoYXNTdHJlYW1IYXphcmQgPSBmYWxzZTtcbiAgICBsZXQgaGFzV2FzaG91dFJpc2sgPSBmYWxzZTtcbiAgICBsZXQgYnJpZGdlQ291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5zZWdtZW50cykge1xuICAgICAgdG90YWxMZW5ndGhNZXRlcnMgKz0gc2VnLmxlbmd0aE1ldGVycztcbiAgICAgIGlmIChzZWcubWF4R3JhZGUgPiBtYXhHcmFkZSkgbWF4R3JhZGUgPSBzZWcubWF4R3JhZGU7XG4gICAgICB3ZWlnaHRlZEdyYWRlICs9IHNlZy5hdmdHcmFkZSAqIHNlZy5sZW5ndGhNZXRlcnM7XG4gICAgICBpZiAoc2VnLnN0YXR1cyA9PT0gJ2NsaWZmJykgaGFzQ2xpZmZGYWlsdXJlID0gdHJ1ZTtcbiAgICAgIGlmIChzZWcuc3RhdHVzID09PSAnaGF6YXJkJykgaGFzU3RyZWFtSGF6YXJkID0gdHJ1ZTtcbiAgICAgIGlmIChzZWcubG93V2FzaG91dFJpc2spIGhhc1dhc2hvdXRSaXNrID0gdHJ1ZTtcbiAgICAgIGlmIChzZWcuaGFzQnJpZGdlKSBicmlkZ2VDb3VudCsrO1xuICAgIH1cblxuICAgIGNvbnN0IHJlYWNoZXNIZWxpcGFkID1cbiAgICAgIHRoaXMud2F5cG9pbnRzLmxlbmd0aCA+IDEgJiYgQm9vbGVhbih0aGlzLndheXBvaW50c1t0aGlzLndheXBvaW50cy5sZW5ndGggLSAxXS5pc0hlbGlwYWQpO1xuXG4gICAgbGV0IHZpc2l0ZWRTY2VuaWMgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IHNwb3Qgb2YgdGhpcy5sZXZlbC5zY2VuaWNTcG90cykge1xuICAgICAgZm9yIChjb25zdCB3cCBvZiB0aGlzLndheXBvaW50cykge1xuICAgICAgICBpZiAoTWF0aC5oeXBvdCh3cC54IC0gc3BvdC54LCB3cC56IC0gc3BvdC56KSA8PSBzcG90LnJhZGl1cyArIDEuMCkge1xuICAgICAgICAgIHZpc2l0ZWRTY2VuaWMgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgYXZnR3JhZGUgPSB0b3RhbExlbmd0aE1ldGVycyA+IDAgPyB3ZWlnaHRlZEdyYWRlIC8gdG90YWxMZW5ndGhNZXRlcnMgOiAwO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHRvdGFsTGVuZ3RoTWV0ZXJzLFxuICAgICAgbWF4R3JhZGUsXG4gICAgICBhdmdHcmFkZSxcbiAgICAgIGhhc0NsaWZmRmFpbHVyZSxcbiAgICAgIGhhc1N0cmVhbUhhemFyZCxcbiAgICAgIGhhc1dhc2hvdXRSaXNrLFxuICAgICAgcmVhY2hlc0hlbGlwYWQsXG4gICAgICB2aXNpdGVkU2NlbmljLFxuICAgICAgYnJpZGdlQ291bnQsXG4gICAgICB2YWxpZEZvckNsZWFyOiByZWFjaGVzSGVsaXBhZCAmJiAhaGFzQ2xpZmZGYWlsdXJlICYmICFoYXNTdHJlYW1IYXphcmQsXG4gICAgfTtcbiAgfVxuXG4gIHNldEV4dHJ1c2lvbih0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmV4dHJ1c2lvblQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gICAgdGhpcy5yZWJ1aWxkVmlzdWFscygpO1xuICB9XG5cbiAgLyoqIFJldHVybnMgYSBkZW5zZSAzRCBwb2x5bGluZSBhbG9uZyB0aGUgcGxvdHRlZCB0cmFpbCBmb3IgaGlrZXIgbW92ZW1lbnQgKi9cbiAgc2FtcGxlVHJhaWxQb2ludHMoc2FtcGxlc1BlclNlZ21lbnQgPSAxOCk6IEFycmF5PHtcbiAgICB4OiBudW1iZXI7XG4gICAgejogbnVtYmVyO1xuICAgIGVsZXZhdGlvbjogbnVtYmVyO1xuICAgIHNlZ21lbnRJbmRleDogbnVtYmVyO1xuICAgIGRpc3RNZXRlcnM6IG51bWJlcjtcbiAgfT4ge1xuICAgIGNvbnN0IG91dDogQXJyYXk8e1xuICAgICAgeDogbnVtYmVyO1xuICAgICAgejogbnVtYmVyO1xuICAgICAgZWxldmF0aW9uOiBudW1iZXI7XG4gICAgICBzZWdtZW50SW5kZXg6IG51bWJlcjtcbiAgICAgIGRpc3RNZXRlcnM6IG51bWJlcjtcbiAgICB9PiA9IFtdO1xuICAgIGxldCBhY2N1bSA9IDA7XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCB0aGlzLnNlZ21lbnRzLmxlbmd0aDsgcysrKSB7XG4gICAgICBjb25zdCBzZWcgPSB0aGlzLnNlZ21lbnRzW3NdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzYW1wbGVzUGVyU2VnbWVudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBpIC8gc2FtcGxlc1BlclNlZ21lbnQ7XG4gICAgICAgIGNvbnN0IHggPSBzZWcuZnJvbS54ICsgKHNlZy50by54IC0gc2VnLmZyb20ueCkgKiB0O1xuICAgICAgICBjb25zdCB6ID0gc2VnLmZyb20ueiArIChzZWcudG8ueiAtIHNlZy5mcm9tLnopICogdDtcbiAgICAgICAgb3V0LnB1c2goe1xuICAgICAgICAgIHgsXG4gICAgICAgICAgeixcbiAgICAgICAgICBlbGV2YXRpb246IHRoaXMubGV2ZWwuZ2V0RWxldmF0aW9uKHgsIHopLFxuICAgICAgICAgIHNlZ21lbnRJbmRleDogcyxcbiAgICAgICAgICBkaXN0TWV0ZXJzOiBhY2N1bSArIHNlZy5sZW5ndGhNZXRlcnMgKiB0LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGFjY3VtICs9IHNlZy5sZW5ndGhNZXRlcnM7XG4gICAgfVxuICAgIGlmICh0aGlzLndheXBvaW50cy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBsYXN0ID0gdGhpcy53YXlwb2ludHNbdGhpcy53YXlwb2ludHMubGVuZ3RoIC0gMV07XG4gICAgICBvdXQucHVzaCh7XG4gICAgICAgIHg6IGxhc3QueCxcbiAgICAgICAgejogbGFzdC56LFxuICAgICAgICBlbGV2YXRpb246IGxhc3QuZWxldmF0aW9uLFxuICAgICAgICBzZWdtZW50SW5kZXg6IE1hdGgubWF4KDAsIHRoaXMuc2VnbWVudHMubGVuZ3RoIC0gMSksXG4gICAgICAgIGRpc3RNZXRlcnM6IGFjY3VtLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICAvKiogUGxvdHMgYSBwcmUtZW5naW5lZXJlZCBhY2Nlc3NpYmxlIHN3aXRjaGJhY2sgcm91dGUgZm9yIHRoZSBhY3RpdmUgbGV2ZWwgKHRlc3RpbmcgLyBkZW1vIGhlbHBlcikgKi9cbiAgcGxvdFNhbXBsZVJvdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXIoKTtcbiAgICBsZXQgcHRzOiBWZWMyW10gPSBbXTtcbiAgICBpZiAodGhpcy5sZXZlbC5pZCA9PT0gMSkge1xuICAgICAgcHRzID0gW1xuICAgICAgICB7IHg6IC0xNi4wLCB6OiA2LjUgfSxcbiAgICAgICAgeyB4OiAtMTIuNSwgejogMS4wIH0sXG4gICAgICAgIHsgeDogLTE1LjUsIHo6IC00LjUgfSxcbiAgICAgICAgeyB4OiAtMTAuMCwgejogLTkuNSB9LFxuICAgICAgICB7IHg6IC0zLjUsIHo6IC0xMy4wIH0sXG4gICAgICAgIHRoaXMubGV2ZWwuaGVsaXBhZCxcbiAgICAgIF07XG4gICAgfSBlbHNlIGlmICh0aGlzLmxldmVsLmlkID09PSAyKSB7XG4gICAgICBwdHMgPSBbXG4gICAgICAgIHsgeDogLTEzLjAsIHo6IDUuNSB9LFxuICAgICAgICB7IHg6IC0xMi4wLCB6OiAtMi4wIH0sXG4gICAgICAgIHsgeDogLTcuNSwgejogLTguNSB9LFxuICAgICAgICB7IHg6IC0xLjUsIHo6IC0xMi41IH0sXG4gICAgICAgIHsgeDogNS41LCB6OiAtMTMuMCB9LFxuICAgICAgICB0aGlzLmxldmVsLmhlbGlwYWQsXG4gICAgICBdO1xuICAgIH0gZWxzZSB7XG4gICAgICBwdHMgPSBbXG4gICAgICAgIHsgeDogLTEzLjUsIHo6IDAuNSB9LFxuICAgICAgICB7IHg6IC03LjAsIHo6IC0yLjAgfSxcbiAgICAgICAgeyB4OiAwLjAsIHo6IC0zLjUgfSxcbiAgICAgICAgeyB4OiA1LjUsIHo6IC03LjUgfSxcbiAgICAgICAgeyB4OiA5LjUsIHo6IC0xMS4wIH0sXG4gICAgICAgIHRoaXMubGV2ZWwuaGVsaXBhZCxcbiAgICAgIF07XG4gICAgfVxuICAgIGZvciAoY29uc3QgcCBvZiBwdHMpIHtcbiAgICAgIHRoaXMuYWRkV2F5cG9pbnQocC54LCBwLnopO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJWaXN1YWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3Qgb2JqIG9mIHRoaXMuc2VnbWVudE1lc2hlcykge1xuICAgICAgdGhpcy5ncm91cC5yZW1vdmUob2JqKTtcbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSB7XG4gICAgICAgIG9iai5nZW9tZXRyeS5kaXNwb3NlKCk7XG4gICAgICAgIChvYmoubWF0ZXJpYWwgYXMgVEhSRUUuTWF0ZXJpYWwpLmRpc3Bvc2UoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBwaW4gb2YgdGhpcy5waW5NZXNoZXMpIHtcbiAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKHBpbik7XG4gICAgfVxuICAgIGZvciAoY29uc3QgYnIgb2YgdGhpcy5icmlkZ2VNZXNoZXMpIHtcbiAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKGJyKTtcbiAgICB9XG4gICAgdGhpcy5zZWdtZW50TWVzaGVzID0gW107XG4gICAgdGhpcy5waW5NZXNoZXMgPSBbXTtcbiAgICB0aGlzLmJyaWRnZU1lc2hlcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkVmlzdWFscygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyVmlzdWFscygpO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5zZWdtZW50cykge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCg4LCBNYXRoLmNlaWwoKHNlZy5sZW5ndGhNZXRlcnMgLyBNRVRFUlNfUEVSX1VOSVQpICogMykpO1xuICAgICAgY29uc3QgcHRzOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgeCA9IHNlZy5mcm9tLnggKyAoc2VnLnRvLnggLSBzZWcuZnJvbS54KSAqIHQ7XG4gICAgICAgIGNvbnN0IHogPSBzZWcuZnJvbS56ICsgKHNlZy50by56IC0gc2VnLmZyb20ueikgKiB0O1xuICAgICAgICBjb25zdCB5ID1cbiAgICAgICAgICBlbGV2YXRpb25Ub1dvcmxkWSh0aGlzLmxldmVsLmdldEVsZXZhdGlvbih4LCB6KSwgdGhpcy5sZXZlbC5iYXNlRWxldmF0aW9uKSAqXG4gICAgICAgICAgICB0aGlzLmV4dHJ1c2lvblQgK1xuICAgICAgICAgIDAuMTY7XG4gICAgICAgIHB0cy5wdXNoKG5ldyBUSFJFRS5WZWN0b3IzKHgsIHksIHopKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgY3VydmUgPSBuZXcgVEhSRUUuQ2F0bXVsbFJvbUN1cnZlMyhwdHMpO1xuICAgICAgY29uc3QgdHViZUdlbyA9IG5ldyBUSFJFRS5UdWJlR2VvbWV0cnkoY3VydmUsIE1hdGgubWF4KDgsIHN0ZXBzKSwgMC4yMiwgNiwgZmFsc2UpO1xuICAgICAgY29uc3QgY29sID0gU1RBVFVTX0NPTE9SU1tzZWcuc3RhdHVzXTtcbiAgICAgIGNvbnN0IHR1YmVNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogY29sLFxuICAgICAgICBlbWlzc2l2ZTogY29sLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4yOCxcbiAgICAgICAgcm91Z2huZXNzOiAwLjU1LFxuICAgICAgfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godHViZUdlbywgdHViZU1hdCk7XG4gICAgICBtZXNoLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcbiAgICAgIHRoaXMuc2VnbWVudE1lc2hlcy5wdXNoKG1lc2gpO1xuXG4gICAgICAvLyBUaW1iZXIgYnJpZGdlIGluIDNEIG1vZGUgaWYgc2VnbWVudCBjcm9zc2VzIGEgc3RyZWFtIGF0IGEgdmFsaWQgZm9yZFxuICAgICAgaWYgKHNlZy5oYXNCcmlkZ2UgJiYgc2VnLmJyaWRnZVBvcyAmJiB0aGlzLmV4dHJ1c2lvblQgPiAwLjE1KSB7XG4gICAgICAgIGNvbnN0IGJyID0gdGhpcy5tb2RlbHMuYnJpZGdlLmNsb25lKCk7XG4gICAgICAgIGNvbnN0IGJ5ID1cbiAgICAgICAgICBlbGV2YXRpb25Ub1dvcmxkWShcbiAgICAgICAgICAgIHRoaXMubGV2ZWwuZ2V0RWxldmF0aW9uKHNlZy5icmlkZ2VQb3MueCwgc2VnLmJyaWRnZVBvcy56KSxcbiAgICAgICAgICAgIHRoaXMubGV2ZWwuYmFzZUVsZXZhdGlvbixcbiAgICAgICAgICApICpcbiAgICAgICAgICAgIHRoaXMuZXh0cnVzaW9uVCArXG4gICAgICAgICAgMC4xNTtcbiAgICAgICAgYnIucG9zaXRpb24uc2V0KHNlZy5icmlkZ2VQb3MueCwgYnksIHNlZy5icmlkZ2VQb3Mueik7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihzZWcudG8ueCAtIHNlZy5mcm9tLngsIHNlZy50by56IC0gc2VnLmZyb20ueik7XG4gICAgICAgIGJyLnJvdGF0aW9uLnkgPSBhbmdsZTtcbiAgICAgICAgY29uc3Qgc2MgPSBNYXRoLm1heCgwLjAxLCBNYXRoLm1pbigxLjE1LCAoKHRoaXMuZXh0cnVzaW9uVCAtIDAuMTUpIC8gMC42NSkgKiAxLjE1KSk7XG4gICAgICAgIGJyLnNjYWxlLnNldFNjYWxhcihzYyk7XG4gICAgICAgIHRoaXMuZ3JvdXAuYWRkKGJyKTtcbiAgICAgICAgdGhpcy5icmlkZ2VNZXNoZXMucHVzaChicik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gV2F5cG9pbnQgcGluc1xuICAgIGZvciAoY29uc3Qgd3Agb2YgdGhpcy53YXlwb2ludHMpIHtcbiAgICAgIGlmICh3cC5pc1RyYWlsaGVhZCB8fCB3cC5pc0hlbGlwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGluID0gbmV3IFRIUkVFLk1lc2godGhpcy5waW5HZW8sIHRoaXMucGluTWF0KTtcbiAgICAgIGNvbnN0IHkgPVxuICAgICAgICBlbGV2YXRpb25Ub1dvcmxkWSh3cC5lbGV2YXRpb24sIHRoaXMubGV2ZWwuYmFzZUVsZXZhdGlvbikgKiB0aGlzLmV4dHJ1c2lvblQgKyAwLjM0O1xuICAgICAgcGluLnBvc2l0aW9uLnNldCh3cC54LCB5LCB3cC56KTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHBpbik7XG4gICAgICB0aGlzLnBpbk1lc2hlcy5wdXNoKHBpbik7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZywgTGV2ZWxSZXN1bHQsIFdlYXRoZXJNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBlbGV2YXRpb25Ub1dvcmxkWSB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgTG9hZGVkTW9kZWxzIH0gZnJvbSAnLi90ZXJyYWluJztcbmltcG9ydCB0eXBlIHsgVHJhaWxNYW5hZ2VyIH0gZnJvbSAnLi90cmFpbCc7XG5cbmludGVyZmFjZSBBY3RpdmVIaWtlciB7XG4gIG1lc2g6IFRIUkVFLk9iamVjdDNEO1xuICBvZmZzZXRNZXRlcnM6IG51bWJlcjtcbiAgYm9iUGhhc2U6IG51bWJlcjtcbiAgc3R1bWJsZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBSb2xsaW5nQm91bGRlciB7XG4gIG1lc2g6IFRIUkVFLk9iamVjdDNEO1xuICB4OiBudW1iZXI7XG4gIHo6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdno6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ29uZmV0dGlQYXJ0aWNsZSB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZ6OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTaW11bGF0aW9uQ2FsbGJhY2tzIHtcbiAgb25TdGF0dXNUZXh0OiAodGV4dDogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnZ29vZCcpID0+IHZvaWQ7XG4gIG9uU3Rvcm1UcmlnZ2VyZWQ6ICgpID0+IHZvaWQ7XG4gIG9uRm9vdHN0ZXA6ICgpID0+IHZvaWQ7XG4gIG9uU3R1bWJsZTogKCkgPT4gdm9pZDtcbiAgb25Cb3VsZGVyOiAoKSA9PiB2b2lkO1xuICBvbkNvbXBsZXRlOiAocmVzdWx0OiBMZXZlbFJlc3VsdCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEhpa2VyU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyByZWFkb25seSBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgYWN0aXZlID0gZmFsc2U7XG4gIHB1YmxpYyBwcm9ncmVzcyA9IDA7IC8vIDAuLjFcblxuICBwcml2YXRlIHJlYWRvbmx5IG1vZGVsczogTG9hZGVkTW9kZWxzO1xuICBwcml2YXRlIGxldmVsOiBMZXZlbENvbmZpZztcbiAgcHJpdmF0ZSB0cmFpbDogVHJhaWxNYW5hZ2VyO1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltdWxhdGlvbkNhbGxiYWNrcztcblxuICBwcml2YXRlIGhpa2VyczogQWN0aXZlSGlrZXJbXSA9IFtdO1xuICBwcml2YXRlIHBhdGhQb2ludHM6IEFycmF5PHtcbiAgICB4OiBudW1iZXI7XG4gICAgejogbnVtYmVyO1xuICAgIGVsZXZhdGlvbjogbnVtYmVyO1xuICAgIHNlZ21lbnRJbmRleDogbnVtYmVyO1xuICAgIGRpc3RNZXRlcnM6IG51bWJlcjtcbiAgfT4gPSBbXTtcbiAgcHJpdmF0ZSB0b3RhbE1ldGVycyA9IDA7XG4gIHByaXZhdGUgbGVhZERpc3QgPSAwO1xuICBwcml2YXRlIGZvb3RzdGVwVGltZXIgPSAwO1xuICBwcml2YXRlIHN0b3JtVHJpZ2dlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZmFpbGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZmFpbENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBwZW5kaW5nRmFpbHVyZTogTGV2ZWxSZXN1bHQgfCBudWxsID0gbnVsbDtcblxuICAvLyBSYWluIHN0cmVha3MgJiBib3VsZGVycyAmIGNvbmZldHRpXG4gIHByaXZhdGUgcmFpbkxpbmVzOiBUSFJFRS5MaW5lU2VnbWVudHM7XG4gIHByaXZhdGUgcmFpblBvc2l0aW9uczogRmxvYXQzMkFycmF5O1xuICBwcml2YXRlIGJvdWxkZXJzOiBSb2xsaW5nQm91bGRlcltdID0gW107XG4gIHByaXZhdGUgYm91bGRlclNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIGNvbmZldHRpOiBDb25mZXR0aVBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBsZXZlbDogTGV2ZWxDb25maWcsXG4gICAgdHJhaWw6IFRyYWlsTWFuYWdlcixcbiAgICBtb2RlbHM6IExvYWRlZE1vZGVscyxcbiAgICBjYWxsYmFja3M6IFNpbXVsYXRpb25DYWxsYmFja3MsXG4gICkge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLnRyYWlsID0gdHJhaWw7XG4gICAgdGhpcy5tb2RlbHMgPSBtb2RlbHM7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICAvLyBQcmUtYWxsb2NhdGUgMzIwIHJhaW4gc3RyZWFrcyAoa2VwdCBpbiBzY2VuZSB3aXRoIHZpc2libGUgdG9nZ2xlLCBubyBtYXRlcmlhbCByZWNvbXBpbGUpXG4gICAgY29uc3QgcmFpbkNvdW50ID0gMzIwO1xuICAgIHRoaXMucmFpblBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkocmFpbkNvdW50ICogNik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByYWluQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0NDtcbiAgICAgIGNvbnN0IHJ5ID0gTWF0aC5yYW5kb20oKSAqIDI0ICsgMjtcbiAgICAgIGNvbnN0IHJ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNDQ7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSAqIDZdID0gcng7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSAqIDYgKyAxXSA9IHJ5O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgMl0gPSByejtcbiAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICogNiArIDNdID0gcnggLSAwLjE4O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgNF0gPSByeSAtIDEuMzU7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSAqIDYgKyA1XSA9IHJ6ICsgMC4xMjtcbiAgICB9XG4gICAgY29uc3QgcmFpbkdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIHJhaW5HZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUodGhpcy5yYWluUG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgcmFpbk1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhjYmU2ZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNTIsXG4gICAgfSk7XG4gICAgdGhpcy5yYWluTGluZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKHJhaW5HZW8sIHJhaW5NYXQpO1xuICAgIHRoaXMucmFpbkxpbmVzLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnJhaW5MaW5lcyk7XG4gIH1cblxuICBzZXRMZXZlbChsZXZlbDogTGV2ZWxDb25maWcpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3AoKTtcbiAgICB0aGlzLmxldmVsID0gbGV2ZWw7XG4gIH1cblxuICBzdGFydCgpOiBib29sZWFuIHtcbiAgICB0aGlzLnN0b3AoKTtcbiAgICB0aGlzLnBhdGhQb2ludHMgPSB0aGlzLnRyYWlsLnNhbXBsZVRyYWlsUG9pbnRzKDIwKTtcbiAgICBpZiAodGhpcy5wYXRoUG9pbnRzLmxlbmd0aCA8IDIpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnRvdGFsTWV0ZXJzID0gdGhpcy5wYXRoUG9pbnRzW3RoaXMucGF0aFBvaW50cy5sZW5ndGggLSAxXS5kaXN0TWV0ZXJzO1xuICAgIGlmICh0aGlzLnRvdGFsTWV0ZXJzIDwgNSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5hY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMubGVhZERpc3QgPSAwO1xuICAgIHRoaXMuc3Rvcm1UcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZhaWxlZCA9IGZhbHNlO1xuICAgIHRoaXMucGVuZGluZ0ZhaWx1cmUgPSBudWxsO1xuICAgIHRoaXMuZmFpbENvb2xkb3duID0gMDtcbiAgICB0aGlzLmJvdWxkZXJTcGF3blRpbWVyID0gMC44O1xuXG4gICAgLy8gU3Bhd24gMyBoaWtlcnMgc3BhY2VkIHNsaWdodGx5IGFwYXJ0XG4gICAgY29uc3Qgb2Zmc2V0cyA9IFswLCAtMzYsIC03Ml07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBvZmZzZXRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBtZXNoID0gdGhpcy5tb2RlbHMuaGlrZXIuY2xvbmUoKTtcbiAgICAgIG1lc2guc2NhbGUuc2V0U2NhbGFyKGkgPT09IDAgPyAxLjA1IDogMC45NCk7XG4gICAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcbiAgICAgIHRoaXMuaGlrZXJzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICBvZmZzZXRNZXRlcnM6IG9mZnNldHNbaV0sXG4gICAgICAgIGJvYlBoYXNlOiBpICogMS45LFxuICAgICAgICBzdHVtYmxlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXR1c1RleHQoJ0hpa2VycyBkZXBhcnRpbmcgVHJhaWxoZWFkIFx1MjAxNCBtb25pdG9yaW5nIHNsb3BlIGdyYWRlXHUyMDI2JywgJ2luZm8nKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHN0b3AoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnByb2dyZXNzID0gMDtcbiAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5oaWtlcnMpIHRoaXMuZ3JvdXAucmVtb3ZlKGgubWVzaCk7XG4gICAgdGhpcy5oaWtlcnMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ib3VsZGVycykgdGhpcy5ncm91cC5yZW1vdmUoYi5tZXNoKTtcbiAgICB0aGlzLmJvdWxkZXJzID0gW107XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29uZmV0dGkpIHtcbiAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKGMubWVzaCk7XG4gICAgICBjLm1lc2guZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgKGMubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCkuZGlzcG9zZSgpO1xuICAgIH1cbiAgICB0aGlzLmNvbmZldHRpID0gW107XG4gIH1cblxuICBnZXRMZWFkUG9zaXRpb24oKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgejogbnVtYmVyIH0ge1xuICAgIGlmICh0aGlzLmhpa2Vycy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5oaWtlcnNbMF0ubWVzaC5wb3NpdGlvbjtcbiAgICAgIHJldHVybiB7IHg6IHAueCwgeTogcC55LCB6OiBwLnogfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgeDogdGhpcy5sZXZlbC50cmFpbGhlYWQueCwgeTogMCwgejogdGhpcy5sZXZlbC50cmFpbGhlYWQueiB9O1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIsIHdlYXRoZXI6IFdlYXRoZXJNb2RlLCBleHRydXNpb25UOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBVcGRhdGUgcmFpbiBzdHJlYWtzIHdoZW5ldmVyIHJhaW4gd2VhdGhlciBpcyBhY3RpdmVcbiAgICB0aGlzLnJhaW5MaW5lcy52aXNpYmxlID0gd2VhdGhlciA9PT0gJ3JhaW4nICYmIGV4dHJ1c2lvblQgPiAwLjI1O1xuICAgIGlmICh0aGlzLnJhaW5MaW5lcy52aXNpYmxlKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJhaW5MaW5lcy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5yYWluUG9zaXRpb25zLmxlbmd0aDsgaSArPSA2KSB7XG4gICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpXSAtPSBkdCAqIDMuNTtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKyAxXSAtPSBkdCAqIDI2LjA7XG4gICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICsgMl0gKz0gZHQgKiAyLjA7XG4gICAgICAgIGlmICh0aGlzLnJhaW5Qb3NpdGlvbnNbaSArIDFdIDwgMCkge1xuICAgICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpXSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ0O1xuICAgICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICsgMV0gPSAyMiArIE1hdGgucmFuZG9tKCkgKiA2O1xuICAgICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICsgMl0gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0NDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSArIDNdID0gdGhpcy5yYWluUG9zaXRpb25zW2ldIC0gMC4xODtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKyA0XSA9IHRoaXMucmFpblBvc2l0aW9uc1tpICsgMV0gLSAxLjM1O1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSArIDVdID0gdGhpcy5yYWluUG9zaXRpb25zW2kgKyAyXSArIDAuMTI7XG4gICAgICB9XG4gICAgICBwb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjZWxlYnJhdGlvbiBjb25mZXR0aSBldmVuIGFmdGVyIGFjdGl2ZSBmaW5pc2hlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvbmZldHRpLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jb25mZXR0aVtpXTtcbiAgICAgIGMubGlmZSAtPSBkdDtcbiAgICAgIGMudnkgLT0gOS41ICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueCArPSBjLnZ4ICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueiArPSBjLnZ6ICogZHQ7XG4gICAgICBjLm1lc2gucm90YXRpb24ueCArPSBkdCAqIDU7XG4gICAgICBjLm1lc2gucm90YXRpb24ueSArPSBkdCAqIDQ7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5ncm91cC5yZW1vdmUoYy5tZXNoKTtcbiAgICAgICAgYy5tZXNoLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgICAgKGMubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCkuZGlzcG9zZSgpO1xuICAgICAgICB0aGlzLmNvbmZldHRpLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcm9sbGluZyBib3VsZGVyc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJvdWxkZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5ib3VsZGVyc1tpXTtcbiAgICAgIGIubGlmZSAtPSBkdDtcbiAgICAgIGIueCArPSBiLnZ4ICogZHQ7XG4gICAgICBiLnogKz0gYi52eiAqIGR0O1xuICAgICAgY29uc3QgYnkgPVxuICAgICAgICBlbGV2YXRpb25Ub1dvcmxkWSh0aGlzLmxldmVsLmdldEVsZXZhdGlvbihiLngsIGIueiksIHRoaXMubGV2ZWwuYmFzZUVsZXZhdGlvbikgKiBleHRydXNpb25UO1xuICAgICAgYi5tZXNoLnBvc2l0aW9uLnNldChiLngsIGJ5LCBiLnopO1xuICAgICAgYi5tZXNoLnJvdGF0aW9uLnggKz0gZHQgKiA2O1xuICAgICAgYi5tZXNoLnJvdGF0aW9uLnogKz0gZHQgKiA0O1xuICAgICAgaWYgKGIubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKGIubWVzaCk7XG4gICAgICAgIHRoaXMuYm91bGRlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghdGhpcy5hY3RpdmUpIHJldHVybjtcblxuICAgIC8vIFdhaXQgYnJpZWZseSBhZnRlciBhIHN0dW1ibGUgc28gcGxheWVyIHNlZXMgdGhlIGhpa2VyIHJlYWN0IGJlZm9yZSBtb2RhbFxuICAgIGlmICh0aGlzLmZhaWxlZCkge1xuICAgICAgdGhpcy5mYWlsQ29vbGRvd24gLT0gZHQ7XG4gICAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5oaWtlcnMpIHtcbiAgICAgICAgaWYgKGguc3R1bWJsZWQpIHtcbiAgICAgICAgICBoLm1lc2gucm90YXRpb24ueiA9IE1hdGguc2luKHRoaXMuZmFpbENvb2xkb3duICogMTgpICogMC40NTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZmFpbENvb2xkb3duIDw9IDAgJiYgdGhpcy5wZW5kaW5nRmFpbHVyZSkge1xuICAgICAgICBjb25zdCByZXMgPSB0aGlzLnBlbmRpbmdGYWlsdXJlO1xuICAgICAgICB0aGlzLnBlbmRpbmdGYWlsdXJlID0gbnVsbDtcbiAgICAgICAgdGhpcy5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Db21wbGV0ZShyZXMpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFdhaXQgdW50aWwgdGVycmFpbiBpcyBtb3N0bHkgZXh0cnVkZWQgYmVmb3JlIGhpa2VycyBzdGFydCBzdHJpZGluZ1xuICAgIGlmIChleHRydXNpb25UIDwgMC43Mikge1xuICAgICAgdGhpcy5wb3NpdGlvbkhpa2VycygwLCBleHRydXNpb25UKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBhdXRvLXN0b3JtIHRyaWdnZXIgKExldmVsIDMpXG4gICAgaWYgKFxuICAgICAgdGhpcy5sZXZlbC5hdXRvU3Rvcm1BdFByb2dyZXNzICYmXG4gICAgICAhdGhpcy5zdG9ybVRyaWdnZXJlZCAmJlxuICAgICAgdGhpcy5wcm9ncmVzcyA+PSB0aGlzLmxldmVsLmF1dG9TdG9ybUF0UHJvZ3Jlc3NcbiAgICApIHtcbiAgICAgIHRoaXMuc3Rvcm1UcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdG9ybVRyaWdnZXJlZCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0dXNUZXh0KFxuICAgICAgICAnU3Rvcm0gU2hpZnQhIEhlYXZ5IHJhaW4gaXMgc3dlbGxpbmcgdGhlIGNyZWVrIGFuZCBsb29zZW5pbmcgY2xpZmYgc2NyZWUhJyxcbiAgICAgICAgJ3dhcm4nLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBDdXJyZW50IHNlZ21lbnQgdW5kZXIgbGVhZCBoaWtlclxuICAgIGNvbnN0IGxlYWRTYW1wbGUgPSB0aGlzLnNhbXBsZUF0RGlzdGFuY2UodGhpcy5sZWFkRGlzdCk7XG4gICAgY29uc3Qgc2VnID0gdGhpcy50cmFpbC5zZWdtZW50c1tsZWFkU2FtcGxlLnNlZ21lbnRJbmRleF07XG5cbiAgICAvLyBTcGVlZCBtb2R1bGF0ZWQgYnkgc2xvcGUgZ3JhZGUgJiB3ZWF0aGVyXG4gICAgY29uc3QgZ3JhZGVGYWN0b3IgPSBzZWcgPyBNYXRoLm1heCgwLjU1LCAxLjA1IC0gc2VnLmF2Z0dyYWRlICogMC4wMjUpIDogMS4wO1xuICAgIGNvbnN0IHdlYXRoZXJGYWN0b3IgPSB3ZWF0aGVyID09PSAncmFpbicgPyAwLjg4IDogd2VhdGhlciA9PT0gJ2ZvZycgPyAwLjkyIDogMS4wO1xuICAgIGNvbnN0IHNwZWVkTWV0ZXJzUGVyU2VjID0gMTQ4ICogZ3JhZGVGYWN0b3IgKiB3ZWF0aGVyRmFjdG9yO1xuICAgIHRoaXMubGVhZERpc3QgPSBNYXRoLm1pbih0aGlzLnRvdGFsTWV0ZXJzLCB0aGlzLmxlYWREaXN0ICsgc3BlZWRNZXRlcnNQZXJTZWMgKiBkdCk7XG4gICAgdGhpcy5wcm9ncmVzcyA9IHRoaXMudG90YWxNZXRlcnMgPiAwID8gdGhpcy5sZWFkRGlzdCAvIHRoaXMudG90YWxNZXRlcnMgOiAwO1xuXG4gICAgLy8gRm9vdHN0ZXAgYXVkaW9cbiAgICB0aGlzLmZvb3RzdGVwVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuZm9vdHN0ZXBUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLmZvb3RzdGVwVGltZXIgPSAwLjM0O1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Gb290c3RlcCgpO1xuICAgIH1cblxuICAgIHRoaXMucG9zaXRpb25IaWtlcnMoZHQsIGV4dHJ1c2lvblQpO1xuXG4gICAgLy8gT2NjYXNpb25hbCByb2xsaW5nIGJvdWxkZXIgaGF6YXJkIG5lYXIgc3RlZXAgc2xvcGVzIGR1cmluZyByYWluXG4gICAgaWYgKHdlYXRoZXIgPT09ICdyYWluJyAmJiBzZWcgJiYgc2VnLm1heEdyYWRlID4gdGhpcy5sZXZlbC5tYXhHcmFkZSAqIDAuNzgpIHtcbiAgICAgIHRoaXMuYm91bGRlclNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5ib3VsZGVyU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYm91bGRlclNwYXduVGltZXIgPSAxLjk7XG4gICAgICAgIHRoaXMuc3Bhd25Sb2xsaW5nQm91bGRlcihsZWFkU2FtcGxlLngsIGxlYWRTYW1wbGUueiwgZXh0cnVzaW9uVCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRXZhbHVhdGUgcmVhbC10aW1lIGhhemFyZHMgYXQgbGVhZCBoaWtlcidzIGN1cnJlbnQgc2VnbWVudFxuICAgIGlmIChzZWcpIHtcbiAgICAgIGlmIChzZWcuc3RhdHVzID09PSAnY2xpZmYnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUoXG4gICAgICAgICAgJ0NsaWZmLUdyYWRlIEZhaWx1cmUhJyxcbiAgICAgICAgICBgSGlrZXJzIHN0dW1ibGVkIG9uIGEgJHtzZWcubWF4R3JhZGUudG9GaXhlZCgxKX0lIHNsb3BlIChtYXggYWxsb3dlZCBpcyAke3RoaXMubGV2ZWwubWF4R3JhZGV9JSkuYCxcbiAgICAgICAgICAnVGlnaHRseSBwYWNrZWQgY29udG91ciBsaW5lcyBpbmRpY2F0ZSBhIHNoZWVyIGNsaWZmLiBXaW5kIGFjcm9zcyBjb250b3VycyBpbiBzd2l0Y2hiYWNrcyBpbnN0ZWFkIG9mIGdvaW5nIHN0cmFpZ2h0IHVwIScsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHNlZy5zdGF0dXMgPT09ICdoYXphcmQnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUoXG4gICAgICAgICAgJ1N3aWZ0IEN1cnJlbnQgSGF6YXJkIScsXG4gICAgICAgICAgJ0hpa2VycyB3ZXJlIGJsb2NrZWQgYnkgYSBkZWVwIHJ1c2hpbmcgc3RyZWFtIHdpdGhvdXQgYSBmb290YnJpZGdlLicsXG4gICAgICAgICAgJ0xvb2sgZm9yIFYtc2hhcGVkIGNvbnRvdXJzIHBvaW50aW5nIHVwc3RyZWFtIGFuZCByb3V0ZSBhY3Jvc3MgYSBtYXJrZWQgc2hhbGxvdyBGb3JkIC8gQnJpZGdlIHpvbmUuJyxcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAod2VhdGhlciA9PT0gJ3JhaW4nICYmIGxlYWRTYW1wbGUuZWxldmF0aW9uIDwgdGhpcy5sZXZlbC5mbG9vZEVsZXZhdGlvbikge1xuICAgICAgICB0aGlzLnRyaWdnZXJGYWlsdXJlKFxuICAgICAgICAgICdWYWxsZXkgV2FzaG91dCEnLFxuICAgICAgICAgIGBIZWF2eSByYWluIGZsb29kZWQgdGhlIHRyYWlsIGF0ICR7TWF0aC5yb3VuZChsZWFkU2FtcGxlLmVsZXZhdGlvbil9bSAoYmVsb3cgdGhlICR7dGhpcy5sZXZlbC5mbG9vZEVsZXZhdGlvbn1tIGZsb29kIGxpbmUpLmAsXG4gICAgICAgICAgJ1Jlcm91dGUgaGlnaGVyIGFib3ZlIHRoZSB2YWxsZXkgZmxvb3IgY29udG91ciBsaW5lcyBzbyBzcHJpbmcgc3Rvcm1zIGNhbm5vdCB3YXNoIG91dCB0aGUgcGF0aCEnLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZmluaXNoXG4gICAgaWYgKHRoaXMubGVhZERpc3QgPj0gdGhpcy50b3RhbE1ldGVycyAtIDAuNSkge1xuICAgICAgY29uc3Qgc3VtbWFyeSA9IHRoaXMudHJhaWwuZ2V0U3VtbWFyeSgpO1xuICAgICAgaWYgKCFzdW1tYXJ5LnJlYWNoZXNIZWxpcGFkKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUoXG4gICAgICAgICAgJ0luY29tcGxldGUgUm91dGUnLFxuICAgICAgICAgICdUaGUgdHJhaWwgZW5kZWQgYmVmb3JlIHJlYWNoaW5nIHRoZSBFbWVyZ2VuY3kgSGVsaXBhZC4nLFxuICAgICAgICAgICdSZXR1cm4gdG8gMkQgTWFwIG1vZGUgYW5kIGNvbm5lY3QgeW91ciBmaW5hbCB3YXlwb2ludCB0byB0aGUgeWVsbG93IEhlbGlwYWQgKEgpLicsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMudHJpZ2dlclN1Y2Nlc3Mod2VhdGhlcik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVBdERpc3RhbmNlKGRpc3RNOiBudW1iZXIpIHtcbiAgICBpZiAoZGlzdE0gPD0gMCkgcmV0dXJuIHRoaXMucGF0aFBvaW50c1swXTtcbiAgICBjb25zdCBsYXN0ID0gdGhpcy5wYXRoUG9pbnRzW3RoaXMucGF0aFBvaW50cy5sZW5ndGggLSAxXTtcbiAgICBpZiAoZGlzdE0gPj0gbGFzdC5kaXN0TWV0ZXJzKSByZXR1cm4gbGFzdDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5wYXRoUG9pbnRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHRoaXMucGF0aFBvaW50c1tpXTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnBhdGhQb2ludHNbaSArIDFdO1xuICAgICAgaWYgKGRpc3RNID49IGEuZGlzdE1ldGVycyAmJiBkaXN0TSA8PSBiLmRpc3RNZXRlcnMpIHtcbiAgICAgICAgY29uc3Qgc3BhbiA9IE1hdGgubWF4KDAuMDAxLCBiLmRpc3RNZXRlcnMgLSBhLmRpc3RNZXRlcnMpO1xuICAgICAgICBjb25zdCB0ID0gKGRpc3RNIC0gYS5kaXN0TWV0ZXJzKSAvIHNwYW47XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgeDogYS54ICsgKGIueCAtIGEueCkgKiB0LFxuICAgICAgICAgIHo6IGEueiArIChiLnogLSBhLnopICogdCxcbiAgICAgICAgICBlbGV2YXRpb246IGEuZWxldmF0aW9uICsgKGIuZWxldmF0aW9uIC0gYS5lbGV2YXRpb24pICogdCxcbiAgICAgICAgICBzZWdtZW50SW5kZXg6IGEuc2VnbWVudEluZGV4LFxuICAgICAgICAgIGRpc3RNZXRlcnM6IGRpc3RNLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbGFzdDtcbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25IaWtlcnMoZHQ6IG51bWJlciwgZXh0cnVzaW9uVDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBoIG9mIHRoaXMuaGlrZXJzKSB7XG4gICAgICBjb25zdCBkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4odGhpcy50b3RhbE1ldGVycywgdGhpcy5sZWFkRGlzdCArIGgub2Zmc2V0TWV0ZXJzKSk7XG4gICAgICBjb25zdCBjdXIgPSB0aGlzLnNhbXBsZUF0RGlzdGFuY2UoZCk7XG4gICAgICBjb25zdCBhaGVhZCA9IHRoaXMuc2FtcGxlQXREaXN0YW5jZShNYXRoLm1pbih0aGlzLnRvdGFsTWV0ZXJzLCBkICsgMy4wKSk7XG4gICAgICBjb25zdCB5ID0gZWxldmF0aW9uVG9Xb3JsZFkoY3VyLmVsZXZhdGlvbiwgdGhpcy5sZXZlbC5iYXNlRWxldmF0aW9uKSAqIGV4dHJ1c2lvblQ7XG5cbiAgICAgIGguYm9iUGhhc2UgKz0gZHQgKiAxMS41O1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5hYnMoTWF0aC5zaW4oaC5ib2JQaGFzZSkpICogMC4xNDtcbiAgICAgIGgubWVzaC5wb3NpdGlvbi5zZXQoY3VyLngsIHkgKyBib2IgKyAwLjA4LCBjdXIueik7XG5cbiAgICAgIGNvbnN0IGR4ID0gYWhlYWQueCAtIGN1ci54O1xuICAgICAgY29uc3QgZHogPSBhaGVhZC56IC0gY3VyLno7XG4gICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHopID4gMC4wMSkge1xuICAgICAgICBoLm1lc2gucm90YXRpb24ueSA9IE1hdGguYXRhbjIoZHgsIGR6KTtcbiAgICAgIH1cbiAgICAgIGgubWVzaC5yb3RhdGlvbi56ID0gTWF0aC5zaW4oaC5ib2JQaGFzZSkgKiAwLjA2O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Sb2xsaW5nQm91bGRlcihuZWFyWDogbnVtYmVyLCBuZWFyWjogbnVtYmVyLCBleHRydXNpb25UOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtZXNoID0gdGhpcy5tb2RlbHMuYm91bGRlci5jbG9uZSgpO1xuICAgIG1lc2guc2NhbGUuc2V0U2NhbGFyKDAuNzUpO1xuICAgIC8vIENvbXB1dGUgZG93bmhpbGwgZ3JhZGllbnQgZGlyZWN0aW9uXG4gICAgY29uc3QgZ3ggPSB0aGlzLmxldmVsLmdldEVsZXZhdGlvbihuZWFyWCArIDAuOCwgbmVhclopIC0gdGhpcy5sZXZlbC5nZXRFbGV2YXRpb24obmVhclggLSAwLjgsIG5lYXJaKTtcbiAgICBjb25zdCBneiA9IHRoaXMubGV2ZWwuZ2V0RWxldmF0aW9uKG5lYXJYLCBuZWFyWiArIDAuOCkgLSB0aGlzLmxldmVsLmdldEVsZXZhdGlvbihuZWFyWCwgbmVhclogLSAwLjgpO1xuICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KDAuMDAxLCBNYXRoLmh5cG90KGd4LCBneikpO1xuICAgIGNvbnN0IGRvd25YID0gLWd4IC8gbGVuO1xuICAgIGNvbnN0IGRvd25aID0gLWd6IC8gbGVuO1xuICAgIGNvbnN0IHN4ID0gbmVhclggLSBkb3duWCAqIDMuMiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIuMDtcbiAgICBjb25zdCBzeiA9IG5lYXJaIC0gZG93blogKiAzLjIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjA7XG4gICAgY29uc3Qgc3kgPSBlbGV2YXRpb25Ub1dvcmxkWSh0aGlzLmxldmVsLmdldEVsZXZhdGlvbihzeCwgc3opLCB0aGlzLmxldmVsLmJhc2VFbGV2YXRpb24pICogZXh0cnVzaW9uVDtcbiAgICBtZXNoLnBvc2l0aW9uLnNldChzeCwgc3ksIHN6KTtcbiAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcbiAgICB0aGlzLmJvdWxkZXJzLnB1c2goe1xuICAgICAgbWVzaCxcbiAgICAgIHg6IHN4LFxuICAgICAgejogc3osXG4gICAgICB2eDogZG93blggKiA0LjIsXG4gICAgICB2ejogZG93blogKiA0LjIsXG4gICAgICBsaWZlOiAyLjIsXG4gICAgfSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Cb3VsZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJGYWlsdXJlKHRpdGxlOiBzdHJpbmcsIHJlYXNvbjogc3RyaW5nLCB0aXA6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmFpbGVkID0gdHJ1ZTtcbiAgICB0aGlzLmZhaWxDb29sZG93biA9IDAuOTU7XG4gICAgaWYgKHRoaXMuaGlrZXJzWzBdKSB0aGlzLmhpa2Vyc1swXS5zdHVtYmxlZCA9IHRydWU7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdHVtYmxlKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0dXNUZXh0KGAke3RpdGxlfSBcdTIwMTQgJHtyZWFzb259YCwgJ3dhcm4nKTtcblxuICAgIGNvbnN0IHN1bW1hcnkgPSB0aGlzLnRyYWlsLmdldFN1bW1hcnkoKTtcbiAgICB0aGlzLnBlbmRpbmdGYWlsdXJlID0ge1xuICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICBzdGFyczogMCxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgdGl0bGUsXG4gICAgICByZWFzb24sXG4gICAgICB0aXAsXG4gICAgICBsZW5ndGhNZXRlcnM6IE1hdGgucm91bmQoc3VtbWFyeS50b3RhbExlbmd0aE1ldGVycyksXG4gICAgICBtYXhHcmFkZTogTnVtYmVyKHN1bW1hcnkubWF4R3JhZGUudG9GaXhlZCgxKSksXG4gICAgICBzdG9ybVN1cnZpdmVkOiBmYWxzZSxcbiAgICAgIHNjZW5pY1Zpc2l0ZWQ6IHN1bW1hcnkudmlzaXRlZFNjZW5pYyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3VjY2Vzcyh3ZWF0aGVyOiBXZWF0aGVyTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gZmFsc2U7XG4gICAgY29uc3Qgc3VtbWFyeSA9IHRoaXMudHJhaWwuZ2V0U3VtbWFyeSgpO1xuICAgIGNvbnN0IHdpdGhpbkJ1ZGdldCA9IHN1bW1hcnkudG90YWxMZW5ndGhNZXRlcnMgPD0gdGhpcy5sZXZlbC5idWRnZXRNZXRlcnM7XG4gICAgY29uc3QgZ2VudGxlR3JhZGUgPSBzdW1tYXJ5Lm1heEdyYWRlIDw9IHRoaXMubGV2ZWwubWF4R3JhZGUgKiAwLjgyO1xuICAgIGNvbnN0IHN0b3JtU3Vydml2ZWQgPSB3ZWF0aGVyID09PSAncmFpbicgfHwgd2VhdGhlciA9PT0gJ2ZvZycgfHwgdGhpcy5zdG9ybVRyaWdnZXJlZDtcblxuICAgIGxldCBzdGFycyA9IDE7XG4gICAgaWYgKHdpdGhpbkJ1ZGdldCB8fCBnZW50bGVHcmFkZSkgc3RhcnMgPSAyO1xuICAgIGlmICh3aXRoaW5CdWRnZXQgJiYgKGdlbnRsZUdyYWRlIHx8IHN1bW1hcnkudmlzaXRlZFNjZW5pYyB8fCBzdG9ybVN1cnZpdmVkKSkgc3RhcnMgPSAzO1xuXG4gICAgbGV0IHNjb3JlID0gNTAwO1xuICAgIHNjb3JlICs9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKHRoaXMubGV2ZWwubWF4R3JhZGUgLSBzdW1tYXJ5Lm1heEdyYWRlKSAqIDI4KSk7XG4gICAgaWYgKHdpdGhpbkJ1ZGdldCkgc2NvcmUgKz0gMjAwO1xuICAgIGlmIChzdW1tYXJ5LnZpc2l0ZWRTY2VuaWMpIHNjb3JlICs9IDE1MDtcbiAgICBpZiAoc3Rvcm1TdXJ2aXZlZCkgc2NvcmUgKz0gMTUwO1xuXG4gICAgdGhpcy5zcGF3bkNlbGVicmF0aW9uQ29uZmV0dGkoKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXR1c1RleHQoJ1RyYWlsIENlcnRpZmllZCEgSGlrZXJzIHNhZmVseSByZWFjaGVkIHRoZSBTdW1taXQgSGVsaXBhZCEnLCAnZ29vZCcpO1xuXG4gICAgdGhpcy5jYWxsYmFja3Mub25Db21wbGV0ZSh7XG4gICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgc3RhcnMsXG4gICAgICBzY29yZSxcbiAgICAgIHRpdGxlOiAnUm91dGUgQ2VydGlmaWVkIScsXG4gICAgICByZWFzb246IGBIaWtlcnMgc2FmZWx5IHJlYWNoZWQgdGhlICR7dGhpcy5sZXZlbC5uYW1lfSBIZWxpcGFkIGF0ICR7c3VtbWFyeS5tYXhHcmFkZS50b0ZpeGVkKDEpfSUgbWF4IGdyYWRlLmAsXG4gICAgICB0aXA6IHN1bW1hcnkudmlzaXRlZFNjZW5pY1xuICAgICAgICA/ICdCb251czogWW91ciByb3V0ZSBwYXNzZWQgdGhlIFNjZW5pYyBPdmVybG9vayEnXG4gICAgICAgIDogd2l0aGluQnVkZ2V0XG4gICAgICAgICAgPyAnR3JlYXQgc3dpdGNoYmFjayBlZmZpY2llbmN5IHdpdGhpbiB0aGUgcGFyayB0cmFpbCBidWRnZXQhJ1xuICAgICAgICAgIDogYFRpcDogS2VlcCB0b3RhbCBsZW5ndGggdW5kZXIgJHt0aGlzLmxldmVsLmJ1ZGdldE1ldGVyc31tIHRvIG1heGltaXplIGVmZmljaWVuY3kgc3RhcnMuYCxcbiAgICAgIGxlbmd0aE1ldGVyczogTWF0aC5yb3VuZChzdW1tYXJ5LnRvdGFsTGVuZ3RoTWV0ZXJzKSxcbiAgICAgIG1heEdyYWRlOiBOdW1iZXIoc3VtbWFyeS5tYXhHcmFkZS50b0ZpeGVkKDEpKSxcbiAgICAgIHN0b3JtU3Vydml2ZWQsXG4gICAgICBzY2VuaWNWaXNpdGVkOiBzdW1tYXJ5LnZpc2l0ZWRTY2VuaWMsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2VsZWJyYXRpb25Db25mZXR0aSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvcnMgPSBbMHhmMmMzMjksIDB4MmQ4YTRlLCAweGU4NWQwNCwgMHg0Y2M5ZjAsIDB4ZmFmNGU2XTtcbiAgICBjb25zdCBoeSA9IGVsZXZhdGlvblRvV29ybGRZKFxuICAgICAgdGhpcy5sZXZlbC5nZXRFbGV2YXRpb24odGhpcy5sZXZlbC5oZWxpcGFkLngsIHRoaXMubGV2ZWwuaGVsaXBhZC56KSxcbiAgICAgIHRoaXMubGV2ZWwuYmFzZUVsZXZhdGlvbixcbiAgICApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMTgsIDAuMTgsIDAuMDYpO1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0gfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5zZXQodGhpcy5sZXZlbC5oZWxpcGFkLngsIGh5ICsgMS4yLCB0aGlzLmxldmVsLmhlbGlwYWQueik7XG4gICAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDIuMiArIE1hdGgucmFuZG9tKCkgKiA0LjI7XG4gICAgICB0aGlzLmNvbmZldHRpLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IDUuNSArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIHZ6OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMC44LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgVHJhaWxBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFpblNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmFpbkdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmFpbkJ1ZmZlcjogQXVkaW9CdWZmZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByYWluQWN0aXZlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29udG91cl90cmFpbGJsYXplcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdEFuZFVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdHJhaWwubXAzJyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICAgIHVuZG86ICdhc3NldHMvYXVkaW8vc2Z4X3VuZG8ud2F2JyxcbiAgICAgICAgd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfZ3JhZGVfd2Fybi53YXYnLFxuICAgICAgICBtb3JwaDNkOiAnYXNzZXRzL2F1ZGlvL3NmeF9tb3JwaF8zZC53YXYnLFxuICAgICAgICBtb3JwaDJkOiAnYXNzZXRzL2F1ZGlvL3NmeF9tb3JwaF8yZC53YXYnLFxuICAgICAgICBmb290c3RlcDogJ2Fzc2V0cy9hdWRpby9zZnhfZm9vdHN0ZXAud2F2JyxcbiAgICAgICAgc3R1bWJsZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3R1bWJsZS53YXYnLFxuICAgICAgICBib3VsZGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9ib3VsZGVyLndhdicsXG4gICAgICAgIGNlbGVicmF0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2VsZWJyYXRlLndhdicsXG4gICAgICAgIHJhaW46ICdhc3NldHMvYXVkaW8vc2Z4X3JhaW4ud2F2JyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5wcmVsb2FkUmFpbkxvb3AoKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIHByZWxvYWRSYWluTG9vcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzcCA9IGF3YWl0IGZldGNoKCdhc3NldHMvYXVkaW8vc2Z4X3JhaW4ud2F2Jyk7XG4gICAgICBjb25zdCBidWYgPSBhd2FpdCByZXNwLmFycmF5QnVmZmVyKCk7XG4gICAgICB0aGlzLnJhaW5CdWZmZXIgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ1Zik7XG4gICAgICBpZiAodGhpcy5yYWluQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuc3RhcnRSYWluTG9vcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHJhaW4gZGVjb2RlIGZhaWx1cmUgaW4gaGVhZGxlc3MgYnJvd3NlcnNcbiAgICB9XG4gIH1cblxuICBzZXRSYWluQW1iaWVuY2UoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5yYWluQWN0aXZlID0gYWN0aXZlO1xuICAgIGlmIChhY3RpdmUpIHtcbiAgICAgIHRoaXMuc3RhcnRSYWluTG9vcCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0b3BSYWluTG9vcCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRSYWluTG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgYnVzID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgIXRoaXMucmFpbkJ1ZmZlciB8fCB0aGlzLnJhaW5Tb3VyY2UpIHJldHVybjtcbiAgICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgc3JjLmJ1ZmZlciA9IHRoaXMucmFpbkJ1ZmZlcjtcbiAgICBzcmMubG9vcCA9IHRydWU7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBjdHguY3VycmVudFRpbWUpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI4LCBjdHguY3VycmVudFRpbWUgKyAwLjUpO1xuICAgIHNyYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIHNyYy5zdGFydCgpO1xuICAgIHRoaXMucmFpblNvdXJjZSA9IHNyYztcbiAgICB0aGlzLnJhaW5HYWluID0gZ2FpbjtcbiAgfVxuXG4gIHByaXZhdGUgc3RvcFJhaW5Mb29wKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yYWluU291cmNlIHx8ICF0aGlzLnJhaW5HYWluKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNyYyA9IHRoaXMucmFpblNvdXJjZTtcbiAgICBjb25zdCBnYWluID0gdGhpcy5yYWluR2FpbjtcbiAgICB0aGlzLnJhaW5Tb3VyY2UgPSBudWxsO1xuICAgIHRoaXMucmFpbkdhaW4gPSBudWxsO1xuICAgIGlmIChjdHgpIHtcbiAgICAgIGdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIGN0eC5jdXJyZW50VGltZSArIDAuMzUpO1xuICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgc3JjLnN0b3AoKTtcbiAgICAgICAgICBzcmMuZGlzY29ubmVjdCgpO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBhbHJlYWR5IHN0b3BwZWRcbiAgICAgICAgfVxuICAgICAgfSwgNDAwKTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogJ2NsaWNrJyB8ICd1bmRvJyB8ICd3YXJuJyB8ICdtb3JwaDNkJyB8ICdtb3JwaDJkJyB8ICdmb290c3RlcCcgfCAnc3R1bWJsZScgfCAnYm91bGRlcicgfCAnY2VsZWJyYXRlJywgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RvcFJhaW5Mb29wKCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIExldmVsQ29uZmlnLFxuICBMZXZlbFJlc3VsdCxcbiAgUm91dGVTdW1tYXJ5LFxuICBTYXZlRGF0YSxcbiAgVmlld01vZGUsXG4gIFdlYXRoZXJNb2RlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgSG92ZXJQcmV2aWV3IH0gZnJvbSAnLi90cmFpbCc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TGV2ZWw6IChpZDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblVuZG86ICgpID0+IHZvaWQ7XG4gIG9uQ2xlYXI6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlVmlldzogKCkgPT4gdm9pZDtcbiAgb25UZXN0Um91dGU6ICgpID0+IHZvaWQ7XG4gIG9uQ3ljbGVXZWF0aGVyOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uRWRpdEFmdGVyUmVzdWx0OiAoKSA9PiB2b2lkO1xuICBvbk5leHRMZXZlbDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFRyYWlsVUkge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuICBwcml2YXRlIHNlY3RvclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlY3Rvci10aXRsZScpITtcbiAgcHJpdmF0ZSBsZXZlbFRhYnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWwtdGFicycpITtcbiAgcHJpdmF0ZSBzZWN0b3JNZXRhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlY3Rvci1tZXRhJykhO1xuICBwcml2YXRlIGJ0bldlYXRoZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdlYXRoZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5MZWdlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxlZ2VuZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0dXNCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBsZWdlbmRQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWdlbmQtcGFuZWwnKSE7XG4gIHByaXZhdGUgbGVnZW5kSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWdlbmQtaGludCcpITtcbiAgcHJpdmF0ZSBzdGF0TGVuZ3RoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtbGVuZ3RoJykhO1xuICBwcml2YXRlIHN0YXRHcmFkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWdyYWRlJykhO1xuICBwcml2YXRlIHN0YXRFbGV2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZWxldicpITtcbiAgcHJpdmF0ZSBidG5VbmRvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11bmRvJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2xlYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVG9nZ2xlVmlldyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9nZ2xlLXZpZXcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10ZXN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY3Vyc29yVG9vbHRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdXJzb3ItdG9vbHRpcCcpITtcbiAgcHJpdmF0ZSByZXN1bHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgcmVzdWx0Q2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtY2FyZCcpITtcbiAgcHJpdmF0ZSByZXN1bHRTdGFycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc3RhcnMnKSE7XG4gIHByaXZhdGUgcmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlc3VsdFJlYXNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtcmVhc29uJykhO1xuICBwcml2YXRlIHJlc3VsdFRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGlwJykhO1xuICBwcml2YXRlIHJlc0xlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtbGVuJykhO1xuICBwcml2YXRlIHJlc0dyYWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1ncmFkZScpITtcbiAgcHJpdmF0ZSByZXNTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtc2NvcmUnKSE7XG4gIHByaXZhdGUgYnRuRWRpdFJvdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lZGl0LXJvdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dExldmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWxldmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBoYW5kbGVyczogVUlIYW5kbGVycztcbiAgcHJpdmF0ZSBzdGF0dXNUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVMZXZlbElkID0gMTtcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMuaGFuZGxlcnMgPSBoYW5kbGVycztcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5idG5TdGFydC5kYXRhc2V0LmdhdGUgPT09ICdsb2FkaW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5VbmRvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblVuZG8oKSk7XG4gICAgdGhpcy5idG5DbGVhci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25DbGVhcigpKTtcbiAgICB0aGlzLmJ0blRvZ2dsZVZpZXcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlVmlldygpKTtcbiAgICB0aGlzLmJ0blRlc3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uVGVzdFJvdXRlKCkpO1xuICAgIHRoaXMuYnRuV2VhdGhlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25DeWNsZVdlYXRoZXIoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5idG5MZWdlbmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZUxlZ2VuZCgpKTtcbiAgICB0aGlzLmJ0bkVkaXRSb3V0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25FZGl0QWZ0ZXJSZXN1bHQoKSk7XG4gICAgdGhpcy5idG5OZXh0TGV2ZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uTmV4dExldmVsKCkpO1xuICB9XG5cbiAgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kYXRhc2V0LmdhdGUgPSAncmVhZHknO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgU3VydmV5JztcbiAgfVxuXG4gIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNldExldmVsKGxldmVsOiBMZXZlbENvbmZpZywgc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUxldmVsSWQgPSBsZXZlbC5pZDtcbiAgICB0aGlzLnNlY3RvclRpdGxlLnRleHRDb250ZW50ID0gbGV2ZWwubmFtZTtcbiAgICB0aGlzLnNlY3Rvck1ldGEuaW5uZXJIVE1MID0gYDxzcGFuPiR7bGV2ZWwuc3VidGl0bGV9PC9zcGFuPjxzcGFuPk1heCBHcmFkZTogPHN0cm9uZz4ke2xldmVsLm1heEdyYWRlfSU8L3N0cm9uZz48L3NwYW4+PHNwYW4+Q29udG91cjogJHtsZXZlbC5jb250b3VySW50ZXJ2YWx9bTwvc3Bhbj5gO1xuICAgIHRoaXMubGVnZW5kSGludC50ZXh0Q29udGVudCA9IGxldmVsLmhpbnQ7XG5cbiAgICB0aGlzLmxldmVsVGFicy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGx2IG9mIExFVkVMUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2xldmVsLXRhYicgKyAobHYuaWQgPT09IGxldmVsLmlkID8gJyBhY3RpdmUnIDogJycpO1xuICAgICAgY29uc3Qgc3RhcnMgPSBzYXZlLnN0YXJzQnlMZXZlbFtsdi5pZF0gPz8gMDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHN0YXJzID4gMCA/IGAke2x2LmlkfVx1MjYwNSR7c3RhcnN9YCA6IGAke2x2LmlkfWA7XG4gICAgICBidG4udGl0bGUgPSBsdi5uYW1lO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblNlbGVjdExldmVsKGx2LmlkKSk7XG4gICAgICB0aGlzLmxldmVsVGFicy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIHRoaXMuaGlkZVJlc3VsdCgpO1xuICB9XG5cbiAgdXBkYXRlVGVsZW1ldHJ5KGxldmVsOiBMZXZlbENvbmZpZywgc3VtbWFyeTogUm91dGVTdW1tYXJ5LCBjdXJyZW50RWxldjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbGVuID0gTWF0aC5yb3VuZChzdW1tYXJ5LnRvdGFsTGVuZ3RoTWV0ZXJzKTtcbiAgICB0aGlzLnN0YXRMZW5ndGgudGV4dENvbnRlbnQgPSBgJHtsZW59IC8gJHtsZXZlbC5idWRnZXRNZXRlcnN9bWA7XG4gICAgdGhpcy5zdGF0TGVuZ3RoLmNsYXNzTmFtZSA9XG4gICAgICAnc3RhdC12YWwgJyArIChsZW4gPiBsZXZlbC5idWRnZXRNZXRlcnMgPyAnd2FybicgOiBsZW4gPiAwID8gJ29rJyA6ICcnKTtcblxuICAgIHRoaXMuc3RhdEdyYWRlLnRleHRDb250ZW50ID0gYCR7c3VtbWFyeS5tYXhHcmFkZS50b0ZpeGVkKDApfSUgLyAke2xldmVsLm1heEdyYWRlfSVgO1xuICAgIHRoaXMuc3RhdEdyYWRlLmNsYXNzTmFtZSA9XG4gICAgICAnc3RhdC12YWwgJyArXG4gICAgICAoc3VtbWFyeS5oYXNDbGlmZkZhaWx1cmVcbiAgICAgICAgPyAnYmFkJ1xuICAgICAgICA6IHN1bW1hcnkubWF4R3JhZGUgPiBsZXZlbC5tYXhHcmFkZSAqIDAuNzRcbiAgICAgICAgICA/ICd3YXJuJ1xuICAgICAgICAgIDogJ29rJyk7XG5cbiAgICB0aGlzLnN0YXRFbGV2LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjdXJyZW50RWxldil9bWA7XG5cbiAgICB0aGlzLmJ0blRlc3QuY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHknLCBzdW1tYXJ5LnJlYWNoZXNIZWxpcGFkICYmICFzdW1tYXJ5Lmhhc0NsaWZmRmFpbHVyZSk7XG4gIH1cblxuICBzZXRWaWV3TW9kZShtb2RlOiBWaWV3TW9kZSwgdGVzdGluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0ZXN0aW5nKSB7XG4gICAgICB0aGlzLmJ0blRvZ2dsZVZpZXcudGV4dENvbnRlbnQgPSAnMkQgTWFwJztcbiAgICAgIHRoaXMuYnRuVG9nZ2xlVmlldy5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuYnRuVGVzdC50ZXh0Q29udGVudCA9ICdTdG9wIFRlc3QnO1xuICAgICAgdGhpcy5idG5UZXN0LmNsYXNzTGlzdC5hZGQoJ3N0b3AnKTtcbiAgICAgIHRoaXMuYnRuVGVzdC5jbGFzc0xpc3QucmVtb3ZlKCdyZWFkeScpO1xuICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJzNkJykge1xuICAgICAgdGhpcy5idG5Ub2dnbGVWaWV3LnRleHRDb250ZW50ID0gJ0VkaXQgMkQgTWFwJztcbiAgICAgIHRoaXMuYnRuVG9nZ2xlVmlldy5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuYnRuVGVzdC50ZXh0Q29udGVudCA9ICdUZXN0IFJvdXRlICgzRCknO1xuICAgICAgdGhpcy5idG5UZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ3N0b3AnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5Ub2dnbGVWaWV3LnRleHRDb250ZW50ID0gJzNEIFZpZXcnO1xuICAgICAgdGhpcy5idG5Ub2dnbGVWaWV3LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5idG5UZXN0LnRleHRDb250ZW50ID0gJ1Rlc3QgUm91dGUgKDNEKSc7XG4gICAgICB0aGlzLmJ0blRlc3QuY2xhc3NMaXN0LnJlbW92ZSgnc3RvcCcpO1xuICAgIH1cbiAgfVxuXG4gIHNldFdlYXRoZXIod2VhdGhlcjogV2VhdGhlck1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bldlYXRoZXIuY2xhc3NMaXN0LnJlbW92ZSgnd2VhdGhlci1yYWluJywgJ3dlYXRoZXItZm9nJyk7XG4gICAgaWYgKHdlYXRoZXIgPT09ICdyYWluJykge1xuICAgICAgdGhpcy5idG5XZWF0aGVyLnRleHRDb250ZW50ID0gJ1x1RDgzQ1x1REYyNyBSYWluJztcbiAgICAgIHRoaXMuYnRuV2VhdGhlci5jbGFzc0xpc3QuYWRkKCd3ZWF0aGVyLXJhaW4nKTtcbiAgICB9IGVsc2UgaWYgKHdlYXRoZXIgPT09ICdmb2cnKSB7XG4gICAgICB0aGlzLmJ0bldlYXRoZXIudGV4dENvbnRlbnQgPSAnXHVEODNDXHVERjJCIEZvZyc7XG4gICAgICB0aGlzLmJ0bldlYXRoZXIuY2xhc3NMaXN0LmFkZCgnd2VhdGhlci1mb2cnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5XZWF0aGVyLnRleHRDb250ZW50ID0gJ1x1MjYwMCBDbGVhcic7XG4gICAgfVxuICB9XG5cbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICB0b2dnbGVMZWdlbmQoZm9yY2U/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2hvdyA9IGZvcmNlICE9PSB1bmRlZmluZWQgPyBmb3JjZSA6IHRoaXMubGVnZW5kUGFuZWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxlZ2VuZFBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93KTtcbiAgICB0aGlzLmJ0bkxlZ2VuZC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaG93KTtcbiAgfVxuXG4gIHNob3dTdGF0dXModGV4dDogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnZ29vZCcgPSAnaW5mbycsIGR1cmF0aW9uTXMgPSA0MjAwKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTmFtZSA9XG4gICAgICB0b25lID09PSAnd2FybicgPyAndG9uZS13YXJuJyA6IHRvbmUgPT09ICdnb29kJyA/ICd0b25lLWdvb2QnIDogJyc7XG4gICAgaWYgKHRoaXMuc3RhdHVzVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnN0YXR1c1RpbWVvdXQpO1xuICAgIH1cbiAgICBpZiAoZHVyYXRpb25NcyA+IDApIHtcbiAgICAgIHRoaXMuc3RhdHVzVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc3RhdHVzVGltZW91dCA9IG51bGw7XG4gICAgICB9LCBkdXJhdGlvbk1zKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVDdXJzb3JUb29sdGlwKHByZXZpZXc6IEhvdmVyUHJldmlldyB8IG51bGwsIGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCFwcmV2aWV3KSB7XG4gICAgICB0aGlzLmN1cnNvclRvb2x0aXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY3Vyc29yVG9vbHRpcC5jbGFzc05hbWUgPSBgc3RhdHVzLSR7cHJldmlldy5zdGF0dXN9YDtcbiAgICB0aGlzLmN1cnNvclRvb2x0aXAudGV4dENvbnRlbnQgPSBgJHtwcmV2aWV3LmxhYmVsfSBcdTIwMjIgJHtNYXRoLnJvdW5kKHByZXZpZXcuZWxldmF0aW9uKX1tYDtcbiAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWluKHdpbmRvdy5pbm5lcldpZHRoIC0gMjYwLCBNYXRoLm1heCgxMiwgY2xpZW50WCkpO1xuICAgIGNvbnN0IGNsYW1wZWRZID0gTWF0aC5tYXgoNTQsIE1hdGgubWluKHdpbmRvdy5pbm5lckhlaWdodCAtIDI0LCBjbGllbnRZKSk7XG4gICAgdGhpcy5jdXJzb3JUb29sdGlwLnN0eWxlLmxlZnQgPSBgJHtjbGFtcGVkWH1weGA7XG4gICAgdGhpcy5jdXJzb3JUb29sdGlwLnN0eWxlLnRvcCA9IGAke2NsYW1wZWRZfXB4YDtcbiAgfVxuXG4gIHNob3dSZXN1bHQocmVzdWx0OiBMZXZlbFJlc3VsdCk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0Q2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdmYWlsZWQnLCAhcmVzdWx0LnN1Y2Nlc3MpO1xuICAgIHRoaXMucmVzdWx0U3RhcnMudGV4dENvbnRlbnQgPSByZXN1bHQuc3VjY2Vzc1xuICAgICAgPyAnXHUyNjA1Jy5yZXBlYXQocmVzdWx0LnN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gcmVzdWx0LnN0YXJzKVxuICAgICAgOiAnXHUyNkEwJztcbiAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gcmVzdWx0LnRpdGxlO1xuICAgIHRoaXMucmVzdWx0UmVhc29uLnRleHRDb250ZW50ID0gcmVzdWx0LnJlYXNvbjtcbiAgICB0aGlzLnJlc3VsdFRpcC50ZXh0Q29udGVudCA9IHJlc3VsdC50aXA7XG4gICAgdGhpcy5yZXNMZW4udGV4dENvbnRlbnQgPSBgJHtyZXN1bHQubGVuZ3RoTWV0ZXJzfW1gO1xuICAgIHRoaXMucmVzR3JhZGUudGV4dENvbnRlbnQgPSBgJHtyZXN1bHQubWF4R3JhZGV9JWA7XG4gICAgdGhpcy5yZXNTY29yZS50ZXh0Q29udGVudCA9IGAke3Jlc3VsdC5zY29yZX1gO1xuXG4gICAgY29uc3QgaGFzTmV4dCA9IHRoaXMuYWN0aXZlTGV2ZWxJZCA8IExFVkVMUy5sZW5ndGg7XG4gICAgdGhpcy5idG5OZXh0TGV2ZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXJlc3VsdC5zdWNjZXNzKTtcbiAgICB0aGlzLmJ0bk5leHRMZXZlbC50ZXh0Q29udGVudCA9IGhhc05leHQgPyAnTmV4dCBTZWN0b3IgXHUyMTkyJyA6ICdSZXBsYXkgU2VjdG9yIDEnO1xuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlUmVzdWx0KCk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB3YXJtdXBTaGFkZXJzKFxuICByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcixcbiAgc2NlbmU6IFRIUkVFLlNjZW5lLFxuICBjYW1lcmE6IFRIUkVFLkNhbWVyYSxcbik6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzYXZlZDogQXJyYXk8eyBvYmo6IFRIUkVFLk9iamVjdDNEOyB2aXNpYmxlOiBib29sZWFuOyBmcnVzdHVtQ3VsbGVkOiBib29sZWFuIH0+ID0gW107XG4gIGNvbnN0IGxpdmVMaWdodHMgPSBuZXcgU2V0PFRIUkVFLkxpZ2h0PigpO1xuICBzY2VuZS50cmF2ZXJzZVZpc2libGUoKG9iaikgPT4ge1xuICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5MaWdodCkgbGl2ZUxpZ2h0cy5hZGQob2JqKTtcbiAgfSk7XG5cbiAgdHJ5IHtcbiAgICBzY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIHtcbiAgICAgICAgaWYgKG9iai52aXNpYmxlICYmICFsaXZlTGlnaHRzLmhhcyhvYmopKSB7XG4gICAgICAgICAgc2F2ZWQucHVzaCh7IG9iaiwgdmlzaWJsZTogb2JqLnZpc2libGUsIGZydXN0dW1DdWxsZWQ6IG9iai5mcnVzdHVtQ3VsbGVkIH0pO1xuICAgICAgICAgIG9iai52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkNhbWVyYSkgcmV0dXJuO1xuICAgICAgaWYgKCFvYmoudmlzaWJsZSB8fCBvYmouZnJ1c3R1bUN1bGxlZCkge1xuICAgICAgICBzYXZlZC5wdXNoKHsgb2JqLCB2aXNpYmxlOiBvYmoudmlzaWJsZSwgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQgfSk7XG4gICAgICAgIG9iai52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgb2JqLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGF3YWl0IHJlbmRlcmVyLmNvbXBpbGVBc3luYyhzY2VuZSwgY2FtZXJhKTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG4gICAgYXdhaXQgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiByZXNvbHZlKCkpKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHNhdmVkKSB7XG4gICAgICBlbnRyeS5vYmoudmlzaWJsZSA9IGVudHJ5LnZpc2libGU7XG4gICAgICBlbnRyeS5vYmouZnJ1c3R1bUN1bGxlZCA9IGVudHJ5LmZydXN0dW1DdWxsZWQ7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAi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QUksRUFBRTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsT0FBTyxNQUFNO0FBQ1gsYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFFBQVEsTUFBTTtBQUNaLGFBQUssU0FBUztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxXQUFXLE1BQU0sS0FBSyxVQUFVO0FBQUEsTUFDaEMsV0FBVyxDQUFDLE9BQWUsS0FBSyxVQUFVLEVBQUU7QUFBQSxNQUM1QyxhQUFhLENBQUMsU0FBbUIsS0FBSyxZQUFZLElBQUk7QUFBQSxNQUN0RCxZQUFZLENBQUMsTUFBbUIsS0FBSyxXQUFXLENBQUM7QUFBQSxNQUNqRCxpQkFBaUIsTUFBTTtBQUNyQixhQUFLLE1BQU0sZ0JBQWdCO0FBQzNCLGFBQUssaUJBQWlCO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFdBQVcsTUFBTSxLQUFLLGlCQUFpQjtBQUFBLElBQ3pDO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxNQUFNLElBQUksc0JBQXNCO0FBQ3RDLEtBQUssSUFBSSxLQUFLOyIsCiAgIm5hbWVzIjogWyJUSFJFRSIsICJUSFJFRSIsICJUSFJFRSIsICJUSFJFRSJdCn0K

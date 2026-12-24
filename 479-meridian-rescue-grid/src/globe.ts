import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  GLOBE_RADIUS,
  greatCircleArcPoints,
  greatCircleDistanceDeg,
  latLonToVec3,
  RESCUE_HUBS,
} from './geo.js';
import type { LatLon, Mission, RescueHub } from './types.js';

const DEG2RAD = Math.PI / 180;

export interface FlightAnimation {
  active: boolean;
  from: LatLon;
  to: LatLon;
  points: THREE.Vector3[];
  elapsed: number;
  duration: number;
  success: boolean;
  arrived: boolean;
  lingerElapsed: number;
  onArrive?: () => void;
  onComplete?: () => void;
}

interface FogPatch {
  sprite: THREE.Sprite;
  lat: number;
  lon: number;
  baseOpacity: number;
  currentOpacity: number;
  scannedTimer: number;
}

export class GlobeWorld {
  readonly root = new THREE.Group();
  readonly globeMesh: THREE.Mesh;
  readonly texturesToWarmup: THREE.Texture[] = [];

  private readonly earthMat: THREE.MeshStandardMaterial;
  private readonly reticleGroup = new THREE.Group();
  private readonly pinGroup = new THREE.Group();
  private readonly activeLatRing: THREE.Mesh;
  private readonly activeLonArc: THREE.Mesh;
  private readonly equatorMesh: THREE.Mesh;
  private readonly primeMeridianMesh: THREE.Mesh;
  private readonly planeGroup = new THREE.Group();
  private planeProps: THREE.Object3D[] = [];
  private readonly flightArcGroup = new THREE.Group();
  private readonly pingGroup = new THREE.Group();
  private readonly pingRing: THREE.Mesh;
  private readonly wrongFlareGroup = new THREE.Group();
  private readonly fogGroup = new THREE.Group();
  private readonly currentGroup = new THREE.Group();
  private readonly bezelGroup = new THREE.Group();

  private fogPatches: FogPatch[] = [];
  private pingTimer = 0;
  private pingIsSuccess = true;
  private wrongFlareTimer = 0;
  private equatorPulse = 0;
  private primePulse = 0;
  private patrolAngle = 0;
  private time = 0;

  flight: FlightAnimation | null = null;

  constructor() {
    // 1. Earth Sphere
    const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 48);
    sphereGeo.computeBoundsTree();
    this.earthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.08,
    });
    this.globeMesh = new THREE.Mesh(sphereGeo, this.earthMat);
    this.globeMesh.name = 'EarthGlobe';
    this.root.add(this.globeMesh);

    // 2. Atmospheric Fresnel Rim Glow
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.045, 48, 32);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: {
        uColor: { value: new THREE.Color(0x28d6f5) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = 1.0 - max(0.0, dot(-vNormal, vViewDir));
          float glow = pow(rim, 3.2) * 0.72;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.root.add(atmoMesh);

    // 3. Starfield & Radar Compass Bezel
    this.buildBackdrop();

    // 4. Graticules (15° grid + Equator + Prime Meridian + Degree Labels)
    const { equator, prime } = this.buildGraticules();
    this.equatorMesh = equator;
    this.primeMeridianMesh = prime;

    // 5. Dynamic Active Aim Latitude Ring & Longitude Arc
    const activeLatGeo = new THREE.TorusGeometry(GLOBE_RADIUS + 0.032, 0.016, 8, 96);
    activeLatGeo.rotateX(Math.PI / 2);
    const activeLatMat = new THREE.MeshBasicMaterial({
      color: 0x38e2f5,
      transparent: true,
      opacity: 0.85,
    });
    this.activeLatRing = new THREE.Mesh(activeLatGeo, activeLatMat);
    this.activeLatRing.visible = false;
    this.root.add(this.activeLatRing);

    // Semicircle meridian arc from South Pole to North Pole along +X (lon = 0)
    const merPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const lat = -90 + (i / 48) * 180;
      merPts.push(latLonToVec3(lat, 0, GLOBE_RADIUS + 0.032));
    }
    const merCurve = new THREE.CatmullRomCurve3(merPts);
    const activeLonGeo = new THREE.TubeGeometry(merCurve, 48, 0.016, 6, false);
    const activeLonMat = new THREE.MeshBasicMaterial({
      color: 0x38e2f5,
      transparent: true,
      opacity: 0.85,
    });
    this.activeLonArc = new THREE.Mesh(activeLonGeo, activeLonMat);
    this.activeLonArc.visible = false;
    this.root.add(this.activeLonArc);

    // 6. Hover Reticle
    const retOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.21, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38e2f5,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    const retInner = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.06, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      })
    );
    this.reticleGroup.add(retOuter, retInner);
    this.reticleGroup.visible = false;
    this.root.add(this.reticleGroup);

    // 7. Target Pin Group (populated by GLB)
    this.pinGroup.visible = false;
    this.root.add(this.pinGroup);

    // 8. Rescue Aircraft Group (populated by GLB)
    this.root.add(this.planeGroup);

    // 9. Flight Arc, Radar Ping & Wrong-Ocean Flare
    this.root.add(this.flightArcGroup);

    const pingGeo = new THREE.RingGeometry(0.18, 0.27, 36);
    const pingMat = new THREE.MeshBasicMaterial({
      color: 0x26e68a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.pingRing = new THREE.Mesh(pingGeo, pingMat);
    this.pingGroup.add(this.pingRing);
    this.pingGroup.visible = false;
    this.root.add(this.pingGroup);

    this.buildWrongFlare();
    this.root.add(this.wrongFlareGroup);

    // 10. Environmental Challenges Groups
    this.root.add(this.fogGroup);
    this.root.add(this.currentGroup);
  }

  async loadAssets(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();

    const [albedo, roughness, planeGltf, hubGltf, pinGltf] = await Promise.all([
      texLoader.loadAsync('assets/textures/earth_albedo.png'),
      texLoader.loadAsync('assets/textures/earth_roughness.png'),
      gltfLoader.loadAsync('assets/models/rescue_plane.glb'),
      gltfLoader.loadAsync('assets/models/rescue_hub.glb'),
      gltfLoader.loadAsync('assets/models/distress_pin.glb'),
    ]);

    albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = 8;
    roughness.anisotropy = 4;
    this.earthMat.map = albedo;
    this.earthMat.roughnessMap = roughness;
    this.earthMat.needsUpdate = true;
    this.texturesToWarmup.push(albedo, roughness);

    // Setup Rescue Plane (rotate Y by PI so nose faces +Z for Three.js lookAt)
    const planeModel = planeGltf.scene;
    planeModel.scale.setScalar(0.26);
    planeModel.rotation.y = Math.PI;
    this.planeProps = [];
    planeModel.traverse((obj) => {
      if (obj.name === 'PropL' || obj.name === 'PropR') {
        this.planeProps.push(obj);
      }
    });
    this.planeGroup.add(planeModel);

    // Setup Target Pin
    const pinModel = pinGltf.scene;
    pinModel.scale.setScalar(0.42);
    // Align pin Y-up to surface normal Z-forward via wrapper
    pinModel.rotation.x = Math.PI / 2;
    this.pinGroup.add(pinModel);

    // Setup 6 Global Rescue Hubs
    const hubTemplate = hubGltf.scene;
    for (const hub of RESCUE_HUBS) {
      const hubClone = hubTemplate.clone(true);
      hubClone.scale.setScalar(0.24);
      hubClone.rotation.x = Math.PI / 2;

      const wrapper = new THREE.Group();
      const pos = latLonToVec3(hub.lat, hub.lon, GLOBE_RADIUS + 0.005);
      wrapper.position.copy(pos);
      wrapper.lookAt(pos.clone().multiplyScalar(2));
      wrapper.add(hubClone);
      this.root.add(wrapper);
    }
  }

  private buildBackdrop(): void {
    // Subtle deep-space starfield
    const starCount = 420;
    const positions = new Float32Array(starCount * 3);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 34 + rand() * 24;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x99d6f2,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    this.root.add(new THREE.Points(starGeo, starMat));

    // Faint holographic aviation bezel rings around the globe
    const bezel1 = new THREE.Mesh(
      new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.012, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x2688a8,
        transparent: true,
        opacity: 0.25,
      })
    );
    bezel1.rotation.x = Math.PI / 2;
    const bezel2 = new THREE.Mesh(
      new THREE.TorusGeometry(GLOBE_RADIUS * 1.32, 0.008, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x1d6a88,
        transparent: true,
        opacity: 0.18,
      })
    );
    bezel2.rotation.x = Math.PI / 2 + 0.28;
    bezel2.rotation.z = 0.22;
    this.bezelGroup.add(bezel1, bezel2);
    this.root.add(this.bezelGroup);
  }

  private buildGraticules(): { equator: THREE.Mesh; prime: THREE.Mesh } {
    const r = GLOBE_RADIUS + 0.014;
    const gridPositions: number[] = [];

    // Latitude parallels every 15 deg (-75 to +75, skipping 0 which is Equator)
    for (let lat = -75; lat <= 75; lat += 15) {
      if (lat === 0) continue;
      const segs = 96;
      for (let i = 0; i < segs; i++) {
        const lon0 = -180 + (i / segs) * 360;
        const lon1 = -180 + ((i + 1) / segs) * 360;
        const p0 = latLonToVec3(lat, lon0, r);
        const p1 = latLonToVec3(lat, lon1, r);
        gridPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
    }

    // Longitude meridians every 15 deg (-165 to +180, skipping 0 which is Prime Meridian)
    for (let lon = -165; lon <= 180; lon += 15) {
      if (lon === 0) continue;
      const segs = 64;
      for (let i = 0; i < segs; i++) {
        const lat0 = -85 + (i / segs) * 170;
        const lat1 = -85 + ((i + 1) / segs) * 170;
        const p0 = latLonToVec3(lat0, lon, r);
        const p1 = latLonToVec3(lat1, lon, r);
        gridPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
    }

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x3ad5eb,
      transparent: true,
      opacity: 0.34,
    });
    this.root.add(new THREE.LineSegments(gridGeo, gridMat));

    // Glowing Gold Equator (0° Latitude)
    const eqGeo = new THREE.TorusGeometry(GLOBE_RADIUS + 0.024, 0.022, 8, 128);
    eqGeo.rotateX(Math.PI / 2);
    const eqMat = new THREE.MeshBasicMaterial({
      color: 0xffb830,
      transparent: true,
      opacity: 0.92,
    });
    const equator = new THREE.Mesh(eqGeo, eqMat);
    this.root.add(equator);

    // Glowing Rose Prime Meridian (0° Longitude, South Pole to North Pole)
    const pmPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const lat = -90 + (i / 64) * 180;
      pmPts.push(latLonToVec3(lat, 0, GLOBE_RADIUS + 0.024));
    }
    const pmGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pmPts), 64, 0.022, 6, false);
    const pmMat = new THREE.MeshBasicMaterial({
      color: 0xff5a7e,
      transparent: true,
      opacity: 0.92,
    });
    const prime = new THREE.Mesh(pmGeo, pmMat);
    this.root.add(prime);

    // Crisp 3D Degree Labels along Equator & 4 Major Meridians
    const labelR = GLOBE_RADIUS + 0.095;
    for (let lon = -150; lon <= 180; lon += 30) {
      if (lon === 0) {
        this.addDegreeSprite('0° EQ', 2.5, 0, labelR + 0.04, '#ffda66', 'rgba(8,18,32,0.88)');
      } else {
        const txt = lon === 180 ? '180°' : lon > 0 ? `${lon}°E` : `${Math.abs(lon)}°W`;
        this.addDegreeSprite(txt, 0, lon, labelR, '#ffcb6b', 'rgba(6,16,30,0.78)');
      }
    }

    const latLabelMers = [0, 90, -90, 180];
    for (const lon of latLabelMers) {
      for (const lat of [-60, -30, 30, 60]) {
        const txt = lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`;
        const col = lon === 0 ? '#ff94ac' : '#7ae9f7';
        this.addDegreeSprite(txt, lat, lon, labelR, col, 'rgba(6,16,30,0.75)');
      }
    }

    return { equator, prime };
  }

  private addDegreeSprite(
    text: string,
    lat: number,
    lon: number,
    radius: number,
    color: string,
    bgColor: string
  ): void {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 56;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Rounded pill backing
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    const pad = 6;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 24px "Space Mono", monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(latLonToVec3(lat, lon, radius));
    sprite.scale.set(0.72, 0.22, 1);
    this.root.add(sprite);
  }

  private buildWrongFlare(): void {
    const barGeo = new THREE.BoxGeometry(0.44, 0.075, 0.04);
    const barMat = new THREE.MeshBasicMaterial({
      color: 0xff4757,
      transparent: true,
      opacity: 0.95,
    });
    const b1 = new THREE.Mesh(barGeo, barMat);
    b1.rotation.z = Math.PI / 4;
    const b2 = new THREE.Mesh(barGeo, barMat);
    b2.rotation.z = -Math.PI / 4;
    this.wrongFlareGroup.add(b1, b2);
    this.wrongFlareGroup.visible = false;
  }

  setAimHighlight(coord: LatLon | null, isPinned: boolean): void {
    if (!coord) {
      this.activeLatRing.visible = false;
      this.activeLonArc.visible = false;
      this.reticleGroup.visible = false;
      return;
    }

    const latRad = coord.lat * DEG2RAD;
    const rLat = Math.max(0.05, Math.cos(latRad));
    this.activeLatRing.visible = true;
    this.activeLatRing.position.y = Math.sin(latRad) * (GLOBE_RADIUS + 0.032);
    this.activeLatRing.scale.set(rLat, 1, rLat);

    this.activeLonArc.visible = true;
    this.activeLonArc.rotation.y = coord.lon * DEG2RAD;

    const col = isPinned ? 0xffc43d : 0x38e2f5;
    (this.activeLatRing.material as THREE.MeshBasicMaterial).color.setHex(col);
    (this.activeLonArc.material as THREE.MeshBasicMaterial).color.setHex(col);

    // Surface reticle
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.03);
    this.reticleGroup.visible = true;
    this.reticleGroup.position.copy(pos);
    this.reticleGroup.lookAt(pos.clone().multiplyScalar(2));
  }

  setPin(coord: LatLon | null): void {
    if (!coord) {
      this.pinGroup.visible = false;
      return;
    }
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.01);
    this.pinGroup.visible = true;
    this.pinGroup.position.copy(pos);
    this.pinGroup.lookAt(pos.clone().multiplyScalar(2));
  }

  setupEnvironmentForMission(mission: Mission): void {
    this.clearEnvironment();

    // Dense Fog Patches obscuring the target hemisphere region until scanned
    if (mission.hasFog) {
      const fogTex = this.createFogTexture();
      const offsets: Array<[number, number, number]> = [
        [0, 0, 2.3],
        [7, 9, 1.9],
        [-8, 7, 1.85],
        [6, -10, 2.0],
        [-7, -8, 1.95],
      ];
      for (const [dLat, dLon, scale] of offsets) {
        const lat = THREE.MathUtils.clamp(mission.lat + dLat, -80, 80);
        let lon = mission.lon + dLon;
        if (lon > 180) lon -= 360;
        if (lon < -180) lon += 360;

        const mat = new THREE.SpriteMaterial({
          map: fogTex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          color: 0xd0e8f5,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(latLonToVec3(lat, lon, GLOBE_RADIUS + 0.16));
        sprite.scale.set(scale, scale, 1);
        this.fogGroup.add(sprite);
        this.fogPatches.push({
          sprite,
          lat,
          lon,
          baseOpacity: 0.78,
          currentOpacity: 0.78,
          scannedTimer: 0,
        });
      }
    }

    // Shifting Ocean Current visual flow arcs
    if (mission.hasCurrent) {
      this.rebuildCurrentVisuals(mission);
    }
  }

  rebuildCurrentVisuals(mission: Mission): void {
    while (this.currentGroup.children.length > 0) {
      const child = this.currentGroup.children.pop()!;
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }
    if (!mission.hasCurrent) return;

    const dirLat = Math.sign(mission.driftLatPerSec || 1);
    const dirLon = Math.sign(mission.driftLonPerSec || 1);

    for (let i = -1; i <= 1; i++) {
      const startLat = THREE.MathUtils.clamp(mission.lat + i * 3.5 - dirLat * 5, -80, 80);
      const startLon = mission.lon - i * 3.0 - dirLon * 6;
      const endLat = THREE.MathUtils.clamp(startLat + dirLat * 10, -80, 80);
      const endLon = startLon + dirLon * 12;

      const pts = greatCircleArcPoints(
        { lat: startLat, lon: startLon },
        { lat: endLat, lon: endLon },
        16,
        GLOBE_RADIUS + 0.045,
        0.04
      );
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.022, 6, false),
        new THREE.MeshBasicMaterial({
          color: 0x38e2f5,
          transparent: true,
          opacity: 0.65,
        })
      );
      this.currentGroup.add(tube);
    }
  }

  clearEnvironment(): void {
    while (this.fogGroup.children.length > 0) {
      const c = this.fogGroup.children.pop()!;
      if (c instanceof THREE.Sprite) {
        (c.material as THREE.SpriteMaterial).dispose();
      }
    }
    this.fogPatches = [];

    while (this.currentGroup.children.length > 0) {
      const c = this.currentGroup.children.pop()!;
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose();
        (c.material as THREE.Material).dispose();
      }
    }
  }

  scanFogAt(coord: LatLon): boolean {
    let scannedAny = false;
    for (const patch of this.fogPatches) {
      const d = greatCircleDistanceDeg(coord, { lat: patch.lat, lon: patch.lon });
      if (d < 16) {
        if (patch.scannedTimer <= 0.1) scannedAny = true;
        patch.scannedTimer = 3.2;
      }
    }
    return scannedAny;
  }

  private createFogTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(220, 240, 255, 0.92)');
    grad.addColorStop(0.55, 'rgba(175, 212, 235, 0.58)');
    grad.addColorStop(1, 'rgba(150, 195, 225, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  launchRescueFlight(
    hub: RescueHub,
    destination: LatLon,
    success: boolean,
    swappedNS: boolean,
    swappedEW: boolean,
    onArrive: () => void,
    onComplete: () => void
  ): void {
    this.clearFlightArc();
    const dist = greatCircleDistanceDeg(hub, destination);
    const duration = THREE.MathUtils.clamp(0.95 + dist / 95, 1.0, 2.0);
    const points = greatCircleArcPoints(hub, destination, 48, GLOBE_RADIUS + 0.14, 1.05);

    const curve = new THREE.CatmullRomCurve3(points);
    const arcGeo = new THREE.TubeGeometry(curve, 48, 0.025, 6, false);
    const arcMat = new THREE.MeshBasicMaterial({
      color: success ? 0x26e68a : 0xff5a7e,
      transparent: true,
      opacity: 0.85,
    });
    this.flightArcGroup.add(new THREE.Mesh(arcGeo, arcMat));

    this.flight = {
      active: true,
      from: hub,
      to: destination,
      points,
      elapsed: 0,
      duration,
      success,
      arrived: false,
      lingerElapsed: 0,
      onArrive: () => {
        if (success) {
          this.triggerRadarPing(destination, true);
        } else {
          this.triggerWrongFlare(destination, swappedNS, swappedEW);
        }
        onArrive();
      },
      onComplete,
    };
  }

  clearFlightArc(): void {
    while (this.flightArcGroup.children.length > 0) {
      const c = this.flightArcGroup.children.pop()!;
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose();
        (c.material as THREE.Material).dispose();
      }
    }
  }

  private triggerRadarPing(coord: LatLon, isSuccess: boolean): void {
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.045);
    this.pingGroup.position.copy(pos);
    this.pingGroup.lookAt(pos.clone().multiplyScalar(2));
    this.pingGroup.visible = true;
    this.pingTimer = 1.4;
    this.pingIsSuccess = isSuccess;
    (this.pingRing.material as THREE.MeshBasicMaterial).color.setHex(
      isSuccess ? 0x26e68a : 0xff4757
    );
  }

  private triggerWrongFlare(coord: LatLon, swappedNS: boolean, swappedEW: boolean): void {
    const pos = latLonToVec3(coord.lat, coord.lon, GLOBE_RADIUS + 0.07);
    this.wrongFlareGroup.position.copy(pos);
    this.wrongFlareGroup.lookAt(pos.clone().multiplyScalar(2));
    this.wrongFlareGroup.visible = true;
    this.wrongFlareTimer = 2.0;
    this.triggerRadarPing(coord, false);
    if (swappedNS) this.equatorPulse = 2.4;
    if (swappedEW) this.primePulse = 2.4;
  }

  update(dt: number, isTitleScreen: boolean): void {
    this.time += dt;

    // Spin aircraft propellers continuously
    for (const prop of this.planeProps) {
      prop.rotation.z += dt * 36;
    }

    // Subtle holographic bezel drift
    this.bezelGroup.rotation.y += dt * 0.06;

    // Equator / Prime Meridian educational highlight pulse on hemisphere swaps
    if (this.equatorPulse > 0) {
      this.equatorPulse = Math.max(0, this.equatorPulse - dt);
      const pulse = 1 + Math.sin(this.time * 14) * 0.45 * (this.equatorPulse / 2.4);
      this.equatorMesh.scale.set(1, pulse * 1.4, 1);
    } else {
      this.equatorMesh.scale.set(1, 1, 1);
    }
    if (this.primePulse > 0) {
      this.primePulse = Math.max(0, this.primePulse - dt);
      const mat = this.primeMeridianMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.72 + Math.sin(this.time * 14) * 0.28;
    } else {
      (this.primeMeridianMesh.material as THREE.MeshBasicMaterial).opacity = 0.92;
    }

    // Fog dissipation & gradual return
    for (const patch of this.fogPatches) {
      if (patch.scannedTimer > 0) {
        patch.scannedTimer = Math.max(0, patch.scannedTimer - dt);
      }
      const targetOp = patch.scannedTimer > 0 ? 0.14 : patch.baseOpacity;
      patch.currentOpacity += (targetOp - patch.currentOpacity) * Math.min(1, dt * 5.5);
      (patch.sprite.material as THREE.SpriteMaterial).opacity = patch.currentOpacity;
    }

    // Radar ping ring expansion
    if (this.pingTimer > 0) {
      this.pingTimer = Math.max(0, this.pingTimer - dt);
      const progress = 1 - this.pingTimer / 1.4;
      const scale = 1 + progress * (this.pingIsSuccess ? 5.2 : 3.6);
      this.pingRing.scale.setScalar(scale);
      (this.pingRing.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.92;
      if (this.pingTimer === 0) this.pingGroup.visible = false;
    }

    // Wrong ocean X flare fade
    if (this.wrongFlareTimer > 0) {
      this.wrongFlareTimer = Math.max(0, this.wrongFlareTimer - dt);
      const pulse = 1 + Math.sin(this.time * 16) * 0.14;
      this.wrongFlareGroup.scale.setScalar(pulse);
      if (this.wrongFlareTimer === 0) this.wrongFlareGroup.visible = false;
    }

    // Active Rescue Flight Animation OR Ambient Patrol on Title / Idle
    if (this.flight && this.flight.active) {
      const f = this.flight;
      if (!f.arrived) {
        f.elapsed += dt;
        const t = Math.min(1, f.elapsed / f.duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const idxFloat = eased * (f.points.length - 1);
        const i0 = Math.min(f.points.length - 2, Math.floor(idxFloat));
        const frac = idxFloat - i0;
        const pos = f.points[i0].clone().lerp(f.points[i0 + 1], frac);
        const nextPos = f.points[Math.min(f.points.length - 1, i0 + 1)];
        const up = pos.clone().normalize();

        this.planeGroup.position.copy(pos);
        this.planeGroup.up.copy(up);
        this.planeGroup.lookAt(nextPos);

        if (t >= 1) {
          f.arrived = true;
          f.onArrive?.();
        }
      } else {
        // Brief victory / miss circle over destination
        f.lingerElapsed += dt;
        const center = latLonToVec3(f.to.lat, f.to.lon, GLOBE_RADIUS + 0.35);
        const normal = center.clone().normalize();
        const tangentA = new THREE.Vector3(0, 1, 0).cross(normal);
        if (tangentA.lengthSq() < 0.01) tangentA.set(1, 0, 0).cross(normal);
        tangentA.normalize();
        const tangentB = normal.clone().cross(tangentA).normalize();

        const ang = f.lingerElapsed * 4.2;
        const rOrbit = 0.34;
        const pos = center
          .clone()
          .addScaledVector(tangentA, Math.cos(ang) * rOrbit)
          .addScaledVector(tangentB, Math.sin(ang) * rOrbit);
        const ahead = center
          .clone()
          .addScaledVector(tangentA, Math.cos(ang + 0.25) * rOrbit)
          .addScaledVector(tangentB, Math.sin(ang + 0.25) * rOrbit);

        this.planeGroup.position.copy(pos);
        this.planeGroup.up.copy(normal);
        this.planeGroup.lookAt(ahead);

        const lingerDur = f.success ? 1.15 : 1.05;
        if (f.lingerElapsed >= lingerDur) {
          f.active = false;
          this.flight = null;
          this.clearFlightArc();
          f.onComplete?.();
        }
      }
    } else {
      // Gentle patrol flight around the globe (keeps title & idle globe alive)
      this.patrolAngle += dt * (isTitleScreen ? 0.35 : 0.25);
      const lat = Math.sin(this.patrolAngle * 0.7) * 32;
      const lon = ((this.patrolAngle * 42) % 360) - 180;
      const nextLat = Math.sin((this.patrolAngle + 0.04) * 0.7) * 32;
      const nextLon = (((this.patrolAngle + 0.04) * 42) % 360) - 180;
      const pos = latLonToVec3(lat, lon, GLOBE_RADIUS + 0.42);
      const ahead = latLonToVec3(nextLat, nextLon, GLOBE_RADIUS + 0.42);
      this.planeGroup.position.copy(pos);
      this.planeGroup.up.copy(pos.clone().normalize());
      this.planeGroup.lookAt(ahead);
    }
  }
}

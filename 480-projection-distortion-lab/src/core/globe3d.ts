import * as THREE from 'three';
import type { ProjectionId } from '../types';
import { WORLD_LANDMASSES } from './geoData';
import { computeTissot, lonLatToSphere3D, projectLonLat } from './projections';

const SEG_X = 112;
const SEG_Y = 56;
const SPHERE_RADIUS = 1.65;
const MAP_SCALE = 2.65;

/**
 * Generates a sleek 2048x1024 equirectangular blueprint-atlas Earth texture
 * with deep slate oceans, subtle bathymetry, crisp land fills, cyan coastlines, and gold/cyan graticules.
 */
function buildAtlasTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#132a47');
  grad.addColorStop(0.25, '#0d213a');
  grad.addColorStop(0.5, '#0a1c34');
  grad.addColorStop(0.75, '#0d213a');
  grad.addColorStop(1.0, '#132a47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle graticule lines every 15 deg
  ctx.lineWidth = 1.2;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * w;
    ctx.strokeStyle = lon === 0 ? 'rgba(244, 196, 84, 0.42)' : 'rgba(56, 217, 245, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * h;
    ctx.strokeStyle = lat === 0 ? 'rgba(244, 196, 84, 0.55)' : 'rgba(56, 217, 245, 0.16)';
    ctx.lineWidth = lat === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Draw landmasses with sleek atlas palette
  for (const land of WORLD_LANDMASSES) {
    for (const r of land.rings) {
      ctx.beginPath();
      r.forEach((pt, idx) => {
        const x = ((pt.lon + 180) / 360) * w;
        const y = ((90 - pt.lat) / 180) * h;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();

      // Subtle coastal glow
      ctx.save();
      ctx.shadowColor = 'rgba(56, 217, 245, 0.45)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = land.name === 'Antarctica' ? '#2c4866' : '#1b475c';
      ctx.fill();
      ctx.restore();

      // Subtle inner topographic tint
      ctx.fillStyle = land.name === 'Antarctica' ? 'rgba(180, 220, 255, 0.16)' : 'rgba(76, 232, 159, 0.14)';
      ctx.fill();

      // Crisp cyan coastline
      ctx.strokeStyle = '#5ee6ff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  // Equator & Prime Meridian dashed ticks
  ctx.strokeStyle = 'rgba(244, 196, 84, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

interface TissotMeshEntry {
  lon: number;
  lat: number;
  line: THREE.LineLoop;
  geo: THREE.BufferGeometry;
}

export class Globe3DRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private earthGroup: THREE.Group;
  private earthMesh: THREE.Mesh;
  private earthGeo: THREE.BufferGeometry;
  private earthMat: THREE.MeshStandardMaterial;
  private atmoMesh: THREE.Mesh;
  private ringGroup: THREE.Group;
  private seamLines: THREE.LineSegments;
  private tissotGroup: THREE.Group;
  private tissotEntries: TissotMeshEntry[] = [];

  // Precomputed vertex coordinates for smooth morphing
  private vertLonLat: Float32Array;
  private spherePos: Float32Array;
  private projPos: Record<ProjectionId, Float32Array>;

  // Live morph state
  private currentUnwrap = 0;
  private targetUnwrap = 0;
  private fromProj: ProjectionId = 'mercator';
  private toProj: ProjectionId = 'mercator';
  private projBlend = 1;
  private tissotVisible = true;

  // Interactive orbit rotation when folded
  private rotY = -0.35;
  private rotX = 0.22;
  private velY = 0;
  private velX = 0;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private elapsed = 0;
  private dirtyGeometry = true;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 0.15, 5.4);

    // Balanced museum drafting lighting
    const hemi = new THREE.HemisphereLight('#a8dcff', '#162740', 1.45);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.1);
    keyLight.position.set(4.5, 5.2, 6.0);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38d9f5', 0.95);
    rimLight.position.set(-5.0, -2.0, -4.0);
    this.scene.add(rimLight);

    // Subtle floating museum calibration dust
    this.addStarDust();

    // Brass/cyan astrolabe meridian rings behind the globe
    this.ringGroup = this.buildAstrolabeRings();
    this.scene.add(this.ringGroup);

    // Earth container
    this.earthGroup = new THREE.Group();
    this.scene.add(this.earthGroup);

    // Build custom morphable grid geometry
    const vertCount = (SEG_X + 1) * (SEG_Y + 1);
    this.vertLonLat = new Float32Array(vertCount * 2);
    this.spherePos = new Float32Array(vertCount * 3);
    this.projPos = {
      mercator: new Float32Array(vertCount * 3),
      robinson: new Float32Array(vertCount * 3),
      'gall-peters': new Float32Array(vertCount * 3),
    };

    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    let vIdx = 0;
    for (let iy = 0; iy <= SEG_Y; iy++) {
      const v = iy / SEG_Y; // 0 = South (-80°), 1 = North (+80°)
      const lat = -80 + v * 160;
      for (let ix = 0; ix <= SEG_X; ix++) {
        const u = ix / SEG_X; // 0 = -180°, 1 = +180°
        const lon = -180 + u * 360;

        this.vertLonLat[vIdx * 2] = lon;
        this.vertLonLat[vIdx * 2 + 1] = lat;

        const [sx, sy, sz] = lonLatToSphere3D(lon, lat, SPHERE_RADIUS);
        this.spherePos[vIdx * 3] = sx;
        this.spherePos[vIdx * 3 + 1] = sy;
        this.spherePos[vIdx * 3 + 2] = sz;

        positions[vIdx * 3] = sx;
        positions[vIdx * 3 + 1] = sy;
        positions[vIdx * 3 + 2] = sz;

        for (const pId of ['mercator', 'robinson', 'gall-peters'] as ProjectionId[]) {
          const pt = projectLonLat(lon, lat, pId);
          this.projPos[pId][vIdx * 3] = pt.x * MAP_SCALE;
          this.projPos[pId][vIdx * 3 + 1] = pt.y * MAP_SCALE;
          this.projPos[pId][vIdx * 3 + 2] = 0;
        }

        // Equirectangular UV matches buildAtlasTexture()
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = (lat + 90) / 180;
        vIdx++;
      }
    }

    for (let iy = 0; iy < SEG_Y; iy++) {
      for (let ix = 0; ix < SEG_X; ix++) {
        const a = iy * (SEG_X + 1) + ix;
        const b = a + 1;
        const c = a + (SEG_X + 1);
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    this.earthGeo = new THREE.BufferGeometry();
    this.earthGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.earthGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.earthGeo.setIndex(indices);
    this.earthGeo.computeVertexNormals();

    const atlasTex = buildAtlasTexture();
    this.earthMat = new THREE.MeshStandardMaterial({
      map: atlasTex,
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
      emissive: new THREE.Color('#0c2842'),
      emissiveIntensity: 0.32,
    });

    this.earthMesh = new THREE.Mesh(this.earthGeo, this.earthMat);
    this.earthGroup.add(this.earthMesh);

    // Subtle atmospheric Fresnel glow shell (fades out as globe unwraps)
    const atmoGeo = new THREE.SphereGeometry(SPHERE_RADIUS * 1.055, 48, 32);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0.72 },
        uColor: { value: new THREE.Color('#38d9f5') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(0.68 - dot(vNormal, vViewDir), 0.0, 1.0), 2.4);
          gl_FragColor = vec4(uColor, rim * uOpacity);
        }
      `,
    });
    this.atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.earthGroup.add(this.atmoMesh);

    // Glowing antimeridian / peel-gore seam lines
    const seamGeo = new THREE.BufferGeometry();
    const seamPos = new Float32Array((SEG_Y + 1) * 2 * 3);
    seamGeo.setAttribute('position', new THREE.BufferAttribute(seamPos, 3));
    const seamMat = new THREE.LineBasicMaterial({
      color: '#f4c454',
      transparent: true,
      opacity: 0.85,
    });
    this.seamLines = new THREE.LineSegments(seamGeo, seamMat);
    this.earthGroup.add(this.seamLines);

    // Tissot's Indicatrix 3D/2D rings
    this.tissotGroup = new THREE.Group();
    this.earthGroup.add(this.tissotGroup);
    this.buildTissotRings();

    // Pointer rotation on canvas
    this.bindPointerEvents();
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.updateMorphGeometry();
    this.resize();
  }

  private addStarDust(): void {
    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = -3 - Math.random() * 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#6cebff',
      size: 0.045,
      transparent: true,
      opacity: 0.42,
    });
    this.scene.add(new THREE.Points(geo, mat));
  }

  private buildAstrolabeRings(): THREE.Group {
    const group = new THREE.Group();
    const outerGeo = new THREE.TorusGeometry(SPHERE_RADIUS * 1.24, 0.012, 12, 96);
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f4c454',
      roughness: 0.35,
      metalness: 0.78,
      emissive: '#6e4e10',
      emissiveIntensity: 0.35,
    });
    const outerRing = new THREE.Mesh(outerGeo, goldMat);
    outerRing.rotation.x = Math.PI * 0.42;
    group.add(outerRing);

    const innerGeo = new THREE.TorusGeometry(SPHERE_RADIUS * 1.15, 0.008, 12, 96);
    const cyanMat = new THREE.MeshStandardMaterial({
      color: '#38d9f5',
      roughness: 0.3,
      metalness: 0.5,
      emissive: '#146d85',
      emissiveIntensity: 0.45,
    });
    const innerRing = new THREE.Mesh(innerGeo, cyanMat);
    innerRing.rotation.y = Math.PI * 0.25;
    innerRing.rotation.x = -Math.PI * 0.18;
    group.add(innerRing);

    return group;
  }

  private buildTissotRings(): void {
    const lats = [-60, -30, 0, 30, 60];
    const lons = [-150, -90, -30, 30, 90, 150];
    const segs = 28;

    for (const lat of lats) {
      for (const lon of lons) {
        const geo = new THREE.BufferGeometry();
        const pts = new Float32Array(segs * 3);
        geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        const mat = new THREE.LineBasicMaterial({
          color: Math.abs(lat) >= 60 ? '#ff7b7b' : '#f4c454',
          transparent: true,
          opacity: 0.92,
        });
        const line = new THREE.LineLoop(geo, mat);
        this.tissotGroup.add(line);
        this.tissotEntries.push({ lon, lat, line, geo });
      }
    }
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.currentUnwrap > 0.72) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.velX = 0;
      this.velY = 0;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.rotY += dx * 0.007;
      this.rotX = Math.max(-1.05, Math.min(1.05, this.rotX + dy * 0.006));
      this.velY = dx * 0.0005;
      this.velX = dy * 0.0004;
    });

    const endDrag = () => {
      this.isDragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  setTargetUnwrap(val: number): void {
    this.targetUnwrap = Math.max(0, Math.min(1, val));
  }

  setProjection(proj: ProjectionId): void {
    if (proj === this.toProj) return;
    this.fromProj = this.toProj;
    this.toProj = proj;
    this.projBlend = 0;
    this.dirtyGeometry = true;
  }

  setTissotVisible(visible: boolean): void {
    this.tissotVisible = visible;
    this.tissotGroup.visible = visible;
  }

  getUnwrap(): number {
    return this.currentUnwrap;
  }

  resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private updateMorphGeometry(): void {
    const posAttr = this.earthGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const u = this.currentUnwrap;
    // Smoothstep easing for tactile peel
    const t = u * u * (3 - 2 * u);
    const pb = this.projBlend * this.projBlend * (3 - 2 * this.projBlend);

    const pFrom = this.projPos[this.fromProj];
    const pTo = this.projPos[this.toProj];

    const vertCount = (SEG_X + 1) * (SEG_Y + 1);
    for (let i = 0; i < vertCount; i++) {
      const i3 = i * 3;
      const fx = pFrom[i3] + (pTo[i3] - pFrom[i3]) * pb;
      const fy = pFrom[i3 + 1] + (pTo[i3 + 1] - pFrom[i3 + 1]) * pb;

      // Add a subtle outward peel arc mid-transition so it feels like unwrapping a globe segment!
      const peelBulge = Math.sin(t * Math.PI) * 0.28 * (1 - Math.abs(fx / MAP_SCALE) * 0.5);

      arr[i3] = this.spherePos[i3] * (1 - t) + fx * t;
      arr[i3 + 1] = this.spherePos[i3 + 1] * (1 - t) + fy * t;
      arr[i3 + 2] = this.spherePos[i3 + 2] * (1 - t) + peelBulge;
    }

    posAttr.needsUpdate = true;
    this.earthGeo.computeVertexNormals();

    // Update glowing peel seam edges (left & right antimeridian edges)
    const seamAttr = this.seamLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const sArr = seamAttr.array as Float32Array;
    let si = 0;
    for (let iy = 0; iy < SEG_Y; iy++) {
      const leftA = (iy * (SEG_X + 1)) * 3;
      const leftB = ((iy + 1) * (SEG_X + 1)) * 3;
      sArr[si++] = arr[leftA];
      sArr[si++] = arr[leftA + 1];
      sArr[si++] = arr[leftA + 2] + 0.015;
      sArr[si++] = arr[leftB];
      sArr[si++] = arr[leftB + 1];
      sArr[si++] = arr[leftB + 2] + 0.015;
    }
    seamAttr.needsUpdate = true;
    (this.seamLines.material as THREE.LineBasicMaterial).opacity = 0.25 + 0.75 * Math.sin(t * Math.PI + 0.2);

    // Update Tissot's Indicatrix ellipses on the morphing surface
    this.updateTissotRings(t, pb);
    this.dirtyGeometry = false;
  }

  private updateTissotRings(t: number, pb: number): void {
    const segs = 28;
    const baseAngRad = 5.5 * (Math.PI / 180); // ~5.5° true angular radius on Earth

    for (const entry of this.tissotEntries) {
      const posAttr = entry.geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      const tFrom = computeTissot(entry.lon, entry.lat, this.fromProj);
      const tTo = computeTissot(entry.lon, entry.lat, this.toProj);

      // Sphere tangent frame at (lon, lat)
      const phi = entry.lat * (Math.PI / 180);
      const lam = entry.lon * (Math.PI / 180);
      const [cx, cy, cz] = lonLatToSphere3D(entry.lon, entry.lat, SPHERE_RADIUS + 0.025);
      // East unit tangent
      const ex = Math.cos(lam);
      const ey = 0;
      const ez = -Math.sin(lam);
      // North unit tangent
      const nx = -Math.sin(phi) * Math.sin(lam);
      const ny = Math.cos(phi);
      const nz = -Math.sin(phi) * Math.cos(lam);
      const sphereR = SPHERE_RADIUS * baseAngRad;

      // Flat ellipse parameters blended between fromProj and toProj
      const fx = tFrom.x + (tTo.x - tFrom.x) * pb;
      const fy = tFrom.y + (tTo.y - tFrom.y) * pb;
      const a = Math.min(3.4, tFrom.semiMajor + (tTo.semiMajor - tFrom.semiMajor) * pb);
      const b = Math.min(3.4, tFrom.semiMinor + (tTo.semiMinor - tFrom.semiMinor) * pb);
      const ang = tFrom.angleRad + (tTo.angleRad - tFrom.angleRad) * pb;
      const flatBase = (baseAngRad / Math.PI) * MAP_SCALE;

      // Color tint by area distortion when unwrapped
      const areaDist = tFrom.areaScale + (tTo.areaScale - tFrom.areaScale) * pb;
      const mat = entry.line.material as THREE.LineBasicMaterial;
      if (t > 0.25 && areaDist > 2.2) {
        mat.color.set('#ff6b6b');
      } else if (t > 0.25 && (a / Math.max(0.01, b)) > 1.6) {
        mat.color.set('#ffaa55');
      } else {
        mat.color.set('#f4c454');
      }

      for (let i = 0; i < segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);

        // 3D sphere circle point
        const sx = cx + (ex * ct + nx * st) * sphereR;
        const sy = cy + (ey * ct + ny * st) * sphereR;
        const sz = cz + (ez * ct + nz * st) * sphereR;

        // 2D projected ellipse point
        const lx = a * flatBase * ct;
        const ly = b * flatBase * st;
        const px = fx * MAP_SCALE + (lx * Math.cos(ang) - ly * Math.sin(ang));
        const py = fy * MAP_SCALE + (lx * Math.sin(ang) + ly * Math.cos(ang));
        const pz = 0.045;

        arr[i * 3] = sx * (1 - t) + px * t;
        arr[i * 3 + 1] = sy * (1 - t) + py * t;
        arr[i * 3 + 2] = sz * (1 - t) + pz * t;
      }

      posAttr.needsUpdate = true;
    }
  }

  update(dt: number, autoSpin: boolean): void {
    this.elapsed += dt;

    // Smooth unwrap interpolation
    const diffU = this.targetUnwrap - this.currentUnwrap;
    if (Math.abs(diffU) > 0.0005) {
      this.currentUnwrap += diffU * Math.min(1, dt * 6.5);
      this.dirtyGeometry = true;
    } else if (this.currentUnwrap !== this.targetUnwrap) {
      this.currentUnwrap = this.targetUnwrap;
      this.dirtyGeometry = true;
    }

    // Smooth projection morph
    if (this.projBlend < 1) {
      this.projBlend = Math.min(1, this.projBlend + dt * 3.4);
      this.dirtyGeometry = true;
    }

    if (this.dirtyGeometry) {
      this.updateMorphGeometry();
    }

    // Rotation: gentle spin when folded, smoothly aligns straight-on as it unwraps flat!
    const u = this.currentUnwrap;
    if (!this.isDragging) {
      if (autoSpin && u < 0.2) {
        this.rotY += dt * 0.24;
      } else {
        this.rotY += this.velY;
        this.rotX = Math.max(-1.05, Math.min(1.05, this.rotX + this.velX));
        this.velY *= Math.pow(0.08, dt);
        this.velX *= Math.pow(0.08, dt);
      }
    }

    // Wrap rotY into [-pi, pi] so flattening takes shortest path
    while (this.rotY > Math.PI) this.rotY -= Math.PI * 2;
    while (this.rotY < -Math.PI) this.rotY += Math.PI * 2;

    const flatBlend = Math.min(1, u * 1.4);
    this.earthGroup.rotation.y = this.rotY * (1 - flatBlend);
    this.earthGroup.rotation.x = this.rotX * (1 - flatBlend);

    // Atmosphere & astrolabe rings fade gracefully when flat
    const atmoMat = this.atmoMesh.material as THREE.ShaderMaterial;
    atmoMat.uniforms.uOpacity.value = 0.72 * Math.max(0, 1 - u * 1.7);
    this.atmoMesh.visible = u < 0.65;

    this.ringGroup.rotation.z = this.elapsed * 0.08;
    this.ringGroup.rotation.y = Math.sin(this.elapsed * 0.25) * 0.15;
    const ringScale = 1 + u * 0.42;
    this.ringGroup.scale.setScalar(ringScale);
    this.ringGroup.visible = u < 0.78;

    // Camera distance adapts to aspect ratio and unwrap width so flat map stays nicely framed
    const aspect = this.camera.aspect || 1.77;
    const narrowBoost = aspect < 1.35 ? (1.35 / Math.max(0.7, aspect)) * 0.85 : 0;
    const targetZ = 5.0 + u * 2.15 + narrowBoost;
    this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, dt * 6);
    this.camera.position.y = 0.12 * (1 - u);
    this.camera.lookAt(0, 0, 0);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.earthGeo.dispose();
    this.earthMat.map?.dispose();
    this.earthMat.dispose();
    this.renderer.dispose();
  }
}

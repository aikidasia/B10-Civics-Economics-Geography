import type { CountrySpec, LabMode, LonLat, Point2D, ProjectionId } from '../types';
import { DELIVERY_ROUTES, SAFARI_TARGETS } from './challenges';
import { INTERACTIVE_COUNTRIES, WORLD_LANDMASSES } from './geoData';
import {
  computeRhumbBearing,
  computeTissot,
  getAreaDistortionAtLat,
  projectLonLat,
  relocateRingOnSphere,
  sampleRhumbLine,
  sampleVisualStraightLine,
  unprojectXY,
} from './projections';

export interface DraggableCountryState {
  spec: CountrySpec;
  currentLon: number;
  currentLat: number;
  apparentAreaKm2: number;
  inflationFactor: number;
}

export interface Map2DCallbacks {
  onCountryChange: (entry: DraggableCountryState) => void;
  onPickup: () => void;
  onDrop: () => void;
  onDeliveryComplete: (success: boolean, message: string, points: number) => void;
  onSafariClick: (hit: boolean, message: string, points: number) => void;
}

interface MapViewport {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
}

export class Map2DRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: Map2DCallbacks;

  private mode: LabMode = 'compare';
  private projection: ProjectionId = 'mercator';
  private tissotVisible = true;
  private scaleLat = 60;
  private elapsed = 0;

  // Mode 2: Draggable countries
  private countries: DraggableCountryState[] = [];
  private selectedId = 'greenland';
  private draggingId: string | null = null;
  private dragOffsetLon = 0;
  private dragOffsetLat = 0;

  // Mode 4: Precision Delivery
  private deliveryIdx = 0;
  private shipSailing = false;
  private shipT = 0;
  private shipSuccess = false;
  private shipPath: LonLat[] = [];
  private shipBearingDeg = 270;

  // Mode 5: Distortion Safari
  private safariIdx = 0;
  private pointerScreen: Point2D | null = null;
  private safariFound = false;
  private safariPulse = 0;

  constructor(canvas: HTMLCanvasElement, cb: Map2DCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.cb = cb;

    this.resetCountries();
    this.setupDeliveryRoute(0);
    this.bindPointer();
    this.resize();
  }

  resetCountries(): void {
    this.countries = INTERACTIVE_COUNTRIES.map((spec) => {
      const inflation = getAreaDistortionAtLat(spec.centroid.lat, this.projection);
      return {
        spec,
        currentLon: spec.centroid.lon,
        currentLat: spec.centroid.lat,
        inflationFactor: inflation,
        apparentAreaKm2: Math.round(spec.trueAreaKm2 * inflation),
      };
    });
    this.selectedId = 'greenland';
    this.emitSelectedCountry();
  }

  applyComparePreset(preset: 'greenland-africa' | 'alaska-mexico'): void {
    this.resetCountries();
    if (preset === 'greenland-africa') {
      const gl = this.countries.find((c) => c.spec.id === 'greenland');
      if (gl) {
        gl.currentLon = 18;
        gl.currentLat = 2;
        this.selectedId = 'greenland';
      }
    } else {
      const ak = this.countries.find((c) => c.spec.id === 'alaska');
      if (ak) {
        ak.currentLon = -102;
        ak.currentLat = 23;
        this.selectedId = 'alaska';
      }
    }
    this.recomputeCountryMetrics();
    this.emitSelectedCountry();
  }

  private recomputeCountryMetrics(): void {
    for (const c of this.countries) {
      const inflation = getAreaDistortionAtLat(c.currentLat, this.projection);
      c.inflationFactor = inflation;
      c.apparentAreaKm2 = Math.round(c.spec.trueAreaKm2 * inflation);
    }
  }

  private emitSelectedCountry(): void {
    const found = this.countries.find((c) => c.spec.id === this.selectedId) || this.countries[0];
    if (found) this.cb.onCountryChange(found);
  }

  getSelectedCountry(): DraggableCountryState {
    return this.countries.find((c) => c.spec.id === this.selectedId) || this.countries[0];
  }

  setMode(mode: LabMode): void {
    this.mode = mode;
    this.draggingId = null;
    if (mode === 'compare') {
      this.recomputeCountryMetrics();
      this.emitSelectedCountry();
    } else if (mode === 'delivery') {
      this.setupDeliveryRoute(this.deliveryIdx);
    } else if (mode === 'safari') {
      this.safariFound = false;
    }
  }

  setProjection(proj: ProjectionId): void {
    this.projection = proj;
    this.recomputeCountryMetrics();
    if (this.mode === 'compare') {
      this.emitSelectedCountry();
    }
    if (this.mode === 'delivery' && !this.shipSailing) {
      this.shipT = 0;
    }
  }

  setTissotVisible(on: boolean): void {
    this.tissotVisible = on;
  }

  setScaleLat(lat: number): void {
    this.scaleLat = Math.max(0, Math.min(75, lat));
  }

  setupDeliveryRoute(idx: number): void {
    this.deliveryIdx = idx % DELIVERY_ROUTES.length;
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    this.shipBearingDeg = computeRhumbBearing(route.from, route.to);
    this.shipSailing = false;
    this.shipT = 0;
    this.shipSuccess = false;
    this.shipPath = [];
  }

  getDeliveryIndex(): number {
    return this.deliveryIdx;
  }

  getShipProgress(): number {
    return this.shipT;
  }

  launchShip(): void {
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    this.shipSailing = true;
    this.shipT = 0;
    if (this.projection === 'mercator') {
      // On Mercator, straight line = constant compass bearing -> arrives right at port!
      this.shipSuccess = true;
      this.shipPath = sampleRhumbLine(route.from, route.to, 48);
    } else {
      // On Gall-Peters or Robinson, following a visually straight ruler line drifts off true compass bearing!
      this.shipSuccess = false;
      const straight = sampleVisualStraightLine(route.from, route.to, this.projection, 48);
      // Exaggerate the navigational drift curve so the player clearly sees why non-Mercator straight lines veer off-port
      this.shipPath = straight.map((pt, i) => {
        const f = i / Math.max(1, straight.length - 1);
        const drift = Math.sin(f * Math.PI * 0.85) * (route.from.lat >= 0 ? -12 : 12);
        return {
          lon: pt.lon,
          lat: Math.max(-75, Math.min(75, pt.lat + drift * f)),
        };
      });
    }
  }

  setSafariIndex(idx: number): void {
    this.safariIdx = idx % SAFARI_TARGETS.length;
    this.safariFound = false;
    this.safariPulse = 0;
  }

  getSafariIndex(): number {
    return this.safariIdx;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private getViewport(): MapViewport {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;

    // Reserve safe space for HUD top bar, bottom dock, and left side card
    const leftPad = w >= 920 ? 334 : w >= 680 ? 260 : 18;
    const rightPad = w >= 920 ? 28 : 16;
    const topPad = h >= 500 ? 74 : 56;
    const bottomPad = h >= 500 ? 96 : 64;

    const availW = Math.max(220, w - leftPad - rightPad);
    const availH = Math.max(160, h - topPad - bottomPad);

    // Map normalized coords are x in [-1, 1] (width 2), y in [-0.66, 0.66] (height 1.32)
    const scale = Math.min(availW / 2.04, availH / 1.38);
    return {
      cx: leftPad + availW * 0.5,
      cy: topPad + availH * 0.5,
      halfW: scale,
      halfH: scale,
    };
  }

  private lonLatToScreen(lon: number, lat: number, vp: MapViewport): Point2D {
    const p = projectLonLat(lon, lat, this.projection);
    return {
      x: vp.cx + p.x * vp.halfW,
      y: vp.cy - p.y * vp.halfH,
    };
  }

  private screenToLonLat(sx: number, sy: number, vp: MapViewport): LonLat | null {
    const nx = (sx - vp.cx) / vp.halfW;
    const ny = (vp.cy - sy) / vp.halfH;
    return unprojectXY(nx, ny, this.projection);
  }

  private bindPointer(): void {
    const getPos = (e: PointerEvent): Point2D => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = getPos(e);
      this.pointerScreen = pos;
      const vp = this.getViewport();

      if (this.mode === 'compare') {
        const hit = this.hitTestCountry(pos, vp);
        if (hit) {
          this.draggingId = hit.spec.id;
          this.selectedId = hit.spec.id;
          // Bring dragged country to front
          const idx = this.countries.indexOf(hit);
          if (idx >= 0) {
            this.countries.splice(idx, 1);
            this.countries.push(hit);
          }
          const ll = this.screenToLonLat(pos.x, pos.y, vp);
          if (ll) {
            this.dragOffsetLon = hit.currentLon - ll.lon;
            this.dragOffsetLat = hit.currentLat - ll.lat;
          }
          this.canvas.setPointerCapture?.(e.pointerId);
          this.cb.onPickup();
          this.emitSelectedCountry();
        }
      } else if (this.mode === 'safari' && !this.safariFound) {
        const ll = this.screenToLonLat(pos.x, pos.y, vp);
        if (ll) this.evaluateSafariClick(ll);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pos = getPos(e);
      this.pointerScreen = pos;
      if (this.mode === 'compare' && this.draggingId) {
        const vp = this.getViewport();
        const ll = this.screenToLonLat(pos.x, pos.y, vp);
        const entry = this.countries.find((c) => c.spec.id === this.draggingId);
        if (ll && entry) {
          entry.currentLon = Math.max(-165, Math.min(165, ll.lon + this.dragOffsetLon));
          entry.currentLat = Math.max(-68, Math.min(75, ll.lat + this.dragOffsetLat));
          const inflation = getAreaDistortionAtLat(entry.currentLat, this.projection);
          entry.inflationFactor = inflation;
          entry.apparentAreaKm2 = Math.round(entry.spec.trueAreaKm2 * inflation);
          this.emitSelectedCountry();
        }
      }
    });

    const endDrag = () => {
      if (this.draggingId) {
        this.draggingId = null;
        this.cb.onDrop();
      }
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private hitTestCountry(pos: Point2D, vp: MapViewport): DraggableCountryState | null {
    // Check top-to-bottom (last drawn is on top)
    for (let i = this.countries.length - 1; i >= 0; i--) {
      const entry = this.countries[i];
      for (const poly of entry.spec.polygons) {
        const relocated = relocateRingOnSphere(
          poly,
          entry.spec.centroid.lon,
          entry.spec.centroid.lat,
          entry.currentLon,
          entry.currentLat
        );
        const pts = relocated.map((pt) => this.lonLatToScreen(pt.lon, pt.lat, vp));
        if (pointInPolygon(pos, pts)) return entry;
      }
      // Also generous centroid proximity radius for touch usability
      const cPt = this.lonLatToScreen(entry.currentLon, entry.currentLat, vp);
      if (Math.hypot(pos.x - cPt.x, pos.y - cPt.y) < 34) return entry;
    }
    return null;
  }

  private evaluateSafariClick(ll: LonLat): void {
    const target = SAFARI_TARGETS[this.safariIdx];
    const dLon = Math.abs(ll.lon - target.target.lon);
    const dLat = Math.abs(ll.lat - target.target.lat);
    const dist = Math.hypot(dLon * 0.75, dLat);

    if (dist <= target.radiusDeg) {
      this.safariFound = true;
      this.safariPulse = 1;
      this.cb.onSafariClick(true, target.revealNote, target.points);
    } else {
      const tissot = computeTissot(ll.lon, ll.lat, this.projection);
      this.cb.onSafariClick(
        false,
        `Not quite! At ${Math.round(Math.abs(ll.lat))}°${ll.lat >= 0 ? 'N' : 'S'}, area scale is ${tissot.areaScale.toFixed(1)}×. Keep scanning!`,
        0
      );
    }
  }

  update(dt: number): void {
    this.elapsed += dt;
    if (this.safariPulse > 0) {
      this.safariPulse = Math.max(0, this.safariPulse - dt * 1.4);
    }
    if (this.mode === 'delivery' && this.shipSailing) {
      this.shipT = Math.min(1, this.shipT + dt * 0.42);
      if (this.shipT >= 1) {
        this.shipSailing = false;
        const route = DELIVERY_ROUTES[this.deliveryIdx];
        if (this.shipSuccess) {
          this.cb.onDeliveryComplete(
            true,
            `Arrived in ${route.toName}! Mercator kept your ${Math.round(this.shipBearingDeg)}° compass bearing dead straight.`,
            route.points
          );
        } else {
          this.cb.onDeliveryComplete(
            false,
            `Ship drifted off-port! Straight lines on ${this.projection === 'robinson' ? 'Robinson' : 'Gall-Peters'} do NOT hold constant compass bearings. Try Mercator!`,
            0
          );
        }
      }
    }
  }

  render(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    const vp = this.getViewport();

    // 1. Draw projected ocean boundary & drafting table frame
    this.drawMapBoundary(ctx, vp);

    // 2. Graticule lines
    this.drawGraticule(ctx, vp);

    // 3. Base world continents
    this.drawBaseLandmasses(ctx, vp);

    // 4. Tissot's Indicatrix overlay
    if (this.tissotVisible) {
      this.drawTissotOverlay(ctx, vp);
    }

    // 5. Mode-specific overlays
    if (this.mode === 'compare') {
      this.drawScaleLatitudeGauge(ctx, vp);
      this.drawDraggableCountries(ctx, vp);
    } else if (this.mode === 'delivery') {
      this.drawDeliveryOverlay(ctx, vp);
    } else if (this.mode === 'safari') {
      this.drawSafariOverlay(ctx, vp);
    } else if (this.mode === 'match') {
      this.drawMatchHighlights(ctx, vp);
    }
  }

  private drawMapBoundary(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    ctx.save();
    ctx.beginPath();
    // Trace outer boundary of the projection (-180 -> +180 at top/bottom, and curved sides for Robinson)
    const maxLat = this.projection === 'mercator' ? 80 : 88;
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const lat = -maxLat + (i / steps) * (2 * maxLat);
      const p = this.lonLatToScreen(-180, lat, vp);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const lat = -maxLat + (i / steps) * (2 * maxLat);
      const p = this.lonLatToScreen(180, lat, vp);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();

    // Ocean fill
    const grad = ctx.createLinearGradient(vp.cx, vp.cy - vp.halfH * 0.7, vp.cx, vp.cy + vp.halfH * 0.7);
    grad.addColorStop(0, '#10243d');
    grad.addColorStop(0.5, '#0a192e');
    grad.addColorStop(1, '#10243d');
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp illuminated cyan/gold drafting frame
    ctx.strokeStyle = 'rgba(56, 217, 245, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawGraticule(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    const maxLat = this.projection === 'mercator' ? 80 : 85;
    ctx.save();

    // Meridians every 30°
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -maxLat; lat <= maxLat; lat += 5) {
        const p = this.lonLatToScreen(lon, lat, vp);
        if (lat === -maxLat) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = lon === 0 ? 'rgba(244, 196, 84, 0.36)' : 'rgba(56, 217, 245, 0.14)';
      ctx.lineWidth = lon === 0 ? 1.4 : 1;
      ctx.stroke();
    }

    // Parallels every 30°
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 10) {
        const p = this.lonLatToScreen(lon, lat, vp);
        if (lon === -180) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = lat === 0 ? 'rgba(244, 196, 84, 0.55)' : 'rgba(56, 217, 245, 0.16)';
      ctx.lineWidth = lat === 0 ? 1.8 : 1;
      if (lat === 0) ctx.setLineDash([8, 6]);
      else ctx.setLineDash([]);
      ctx.stroke();

      // Latitude tick label on right edge
      const edge = this.lonLatToScreen(180, lat, vp);
      ctx.fillStyle = lat === 0 ? '#f4c454' : 'rgba(152, 178, 204, 0.72)';
      ctx.font = '11px SpaceMono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(lat === 0 ? 'EQ 0°' : `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`, edge.x - 6, edge.y - 4);
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawBaseLandmasses(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    ctx.save();
    for (const land of WORLD_LANDMASSES) {
      for (const poly of land.rings) {
        ctx.beginPath();
        poly.forEach((pt, idx) => {
          const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
          if (idx === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        });
        ctx.closePath();
        ctx.fillStyle = this.mode === 'compare' ? 'rgba(26, 62, 86, 0.55)' : 'rgba(28, 76, 98, 0.78)';
        ctx.fill();
        ctx.strokeStyle = this.mode === 'compare' ? 'rgba(94, 230, 255, 0.35)' : 'rgba(94, 230, 255, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawTissotOverlay(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    const lats = [-60, -30, 0, 30, 60];
    const lons = [-150, -90, -30, 30, 90, 150];
    const basePx = vp.halfW * 0.032;

    ctx.save();
    for (const lat of lats) {
      for (const lon of lons) {
        const td = computeTissot(lon, lat, this.projection);
        const cx = vp.cx + td.x * vp.halfW;
        const cy = vp.cy - td.y * vp.halfH;
        const rx = Math.min(vp.halfW * 0.14, td.semiMajor * basePx);
        const ry = Math.min(vp.halfW * 0.14, td.semiMinor * basePx);

        const highArea = td.areaScale > 2.2;
        const highShear = td.shapeRatio > 1.55;
        const stroke = highArea ? '#ff6b6b' : highShear ? '#ffad5a' : '#f4c454';
        const fill = highArea
          ? 'rgba(255, 107, 107, 0.18)'
          : highShear
            ? 'rgba(255, 173, 90, 0.16)'
            : 'rgba(244, 196, 84, 0.14)';

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-td.angleRad);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Tiny center crosshair dot
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawScaleLatitudeGauge(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    const lat = this.scaleLat;
    const pLeft = this.lonLatToScreen(-180, lat, vp);
    const pRight = this.lonLatToScreen(180, lat, vp);
    const factor = getAreaDistortionAtLat(lat, this.projection);

    ctx.save();
    // Glowing latitude sweep bar
    ctx.strokeStyle = 'rgba(244, 196, 84, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Live scale bar badge showing how a 1000 km bar stretches at this latitude
    const barBasePx = vp.halfW * 0.075;
    const linearScale = Math.sqrt(factor);
    const barPx = Math.min(vp.halfW * 0.32, barBasePx * linearScale);
    const boxW = Math.max(158, barPx + 24);
    const bx = pRight.x - boxW - 46;
    const by = pLeft.y - 12;

    ctx.fillStyle = 'rgba(11, 21, 37, 0.9)';
    ctx.strokeStyle = 'rgba(244, 196, 84, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 22, boxW, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f4c454';
    ctx.font = 'bold 11px SpaceMono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`LAT ${lat}°N  AREA ${factor.toFixed(1)}×`, bx + 2, by - 8);

    // Visual 1,000 km bar
    ctx.fillStyle = '#38d9f5';
    ctx.fillRect(bx + 2, by, barPx, 5);
    ctx.restore();
  }

  private drawDraggableCountries(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    ctx.save();
    for (const entry of this.countries) {
      const isSelected = entry.spec.id === this.selectedId;
      const isDragging = entry.spec.id === this.draggingId;

      for (const poly of entry.spec.polygons) {
        const relocated = relocateRingOnSphere(
          poly,
          entry.spec.centroid.lon,
          entry.spec.centroid.lat,
          entry.currentLon,
          entry.currentLat
        );

        ctx.beginPath();
        relocated.forEach((pt, idx) => {
          const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
          if (idx === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        });
        ctx.closePath();

        if (isDragging || isSelected) {
          ctx.shadowColor = entry.spec.stroke;
          ctx.shadowBlur = isDragging ? 18 : 10;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.fillStyle = entry.spec.color;
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#ffffff' : entry.spec.stroke;
        ctx.lineWidth = isSelected ? 2.4 : 1.7;
        ctx.stroke();
      }

      // Crisp pill label at centroid
      ctx.shadowBlur = 0;
      const cPt = this.lonLatToScreen(entry.currentLon, entry.currentLat, vp);
      const label = `${entry.spec.name} (${entry.inflationFactor.toFixed(1)}×)`;
      ctx.font = 'bold 11.5px ChakraPetch, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = isSelected ? 'rgba(9, 19, 34, 0.92)' : 'rgba(9, 19, 34, 0.72)';
      ctx.strokeStyle = isSelected ? entry.spec.stroke : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cPt.x - tw * 0.5 - 7, cPt.y - 10, tw + 14, 20, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#eef6ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cPt.x, cPt.y);
    }
    ctx.restore();
  }

  private drawDeliveryOverlay(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    const route = DELIVERY_ROUTES[this.deliveryIdx];
    const pFrom = this.lonLatToScreen(route.from.lon, route.from.lat, vp);
    const pTo = this.lonLatToScreen(route.to.lon, route.to.lat, vp);

    ctx.save();
    // Draw true rhumb line (cyan dashed) vs straight ruler line on current projection (gold)
    const rhumbPts = sampleRhumbLine(route.from, route.to, 44);
    ctx.beginPath();
    rhumbPts.forEach((pt, idx) => {
      const s = this.lonLatToScreen(pt.lon, pt.lat, vp);
      if (idx === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.strokeStyle = 'rgba(56, 217, 245, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // If not Mercator, show the visually straight ruler line (coral) so player sees the divergence!
    if (this.projection !== 'mercator') {
      ctx.beginPath();
      ctx.moveTo(pFrom.x, pFrom.y);
      ctx.lineTo(pTo.x, pTo.y);
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Active ship trail & clipper ship icon
    if (this.shipPath.length > 1) {
      const idxF = this.shipT * (this.shipPath.length - 1);
      const maxIdx = Math.floor(idxF);
      ctx.beginPath();
      for (let i = 0; i <= maxIdx; i++) {
        const s = this.lonLatToScreen(this.shipPath[i].lon, this.shipPath[i].lat, vp);
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      }
      ctx.strokeStyle = this.shipSuccess ? '#4ce89f' : '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.stroke();

      const curPt = this.shipPath[Math.min(this.shipPath.length - 1, maxIdx)];
      const shipPos = this.lonLatToScreen(curPt.lon, curPt.lat, vp);
      this.drawShipMarker(ctx, shipPos.x, shipPos.y);
    } else {
      this.drawShipMarker(ctx, pFrom.x, pFrom.y);
    }

    // Port markers
    this.drawPortPin(ctx, pFrom.x, pFrom.y, route.fromName, '#38d9f5');
    this.drawPortPin(ctx, pTo.x, pTo.y, route.toName, '#f4c454');

    // Compass rose telemetry in bottom-right of map
    const rx = vp.cx + vp.halfW * 0.84;
    const ry = vp.cy + vp.halfH * 0.44;
    ctx.beginPath();
    ctx.arc(rx, ry, 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 21, 37, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 196, 84, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const rad = (this.shipBearingDeg - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(rad) * 22, ry + Math.sin(rad) * 22);
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f4c454';
    ctx.font = 'bold 10px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', rx, ry - 18);
    ctx.fillText(`${Math.round(this.shipBearingDeg)}°`, rx, ry + 40);
    ctx.restore();
  }

  private drawPortPin(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = 'bold 12px ChakraPetch, sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(9, 19, 34, 0.9)';
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5 - 6, y - 28, tw + 12, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#eef6ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 19);
    ctx.restore();
  }

  private drawShipMarker(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = '#f4c454';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#f4c454';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawSafariOverlay(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    const target = SAFARI_TARGETS[this.safariIdx];

    // If found, draw celebratory beacon at target
    if (this.safariFound) {
      const tp = this.lonLatToScreen(target.target.lon, target.target.lat, vp);
      const pulseR = 24 + Math.sin(this.elapsed * 5) * 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = '#4ce89f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(76, 232, 159, 0.22)';
      ctx.fill();
      ctx.restore();
    }

    // Live Tissot Scanner Lens under pointer
    if (this.pointerScreen) {
      const ll = this.screenToLonLat(this.pointerScreen.x, this.pointerScreen.y, vp);
      if (ll) {
        const td = computeTissot(ll.lon, ll.lat, this.projection);
        const basePx = vp.halfW * 0.04;
        const rx = Math.min(vp.halfW * 0.16, td.semiMajor * basePx);
        const ry = Math.min(vp.halfW * 0.16, td.semiMinor * basePx);

        ctx.save();
        ctx.translate(this.pointerScreen.x, this.pointerScreen.y);

        // Outer reticle
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 217, 245, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Live local Tissot ellipse inside lens
        ctx.save();
        ctx.rotate(-td.angleRad);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = td.areaScale > 2.2 ? 'rgba(255, 107, 107, 0.28)' : 'rgba(244, 196, 84, 0.24)';
        ctx.fill();
        ctx.strokeStyle = td.areaScale > 2.2 ? '#ff6b6b' : '#f4c454';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Scanner telemetry readout
        const read = `AREA ${td.areaScale.toFixed(1)}× | SHAPE ${td.shapeRatio.toFixed(1)}:1`;
        ctx.font = 'bold 11px SpaceMono, monospace';
        const tw = ctx.measureText(read).width;
        ctx.fillStyle = 'rgba(9, 19, 34, 0.92)';
        ctx.strokeStyle = 'rgba(56, 217, 245, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5 - 8, -56, tw + 16, 20, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38d9f5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(read, 0, -46);

        ctx.restore();
      }
    }
  }

  private drawMatchHighlights(ctx: CanvasRenderingContext2D, vp: MapViewport): void {
    // Subtle animated scanline highlighting the active projection's key trait
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.8);
    ctx.save();
    ctx.font = 'bold 13px ChakraPetch, sans-serif';
    ctx.textAlign = 'center';
    const caption =
      this.projection === 'mercator'
        ? 'PREVIEW: MERCATOR — Straight compass lines, inflated polar areas'
        : this.projection === 'gall-peters'
          ? 'PREVIEW: GALL-PETERS — Equal-area everywhere, stretched equatorial shapes'
          : 'PREVIEW: ROBINSON — Balanced compromise for general world atlases';
    const tw = ctx.measureText(caption).width;
    const bx = vp.cx;
    const by = vp.cy - vp.halfH * 0.68 - 14;
    ctx.fillStyle = `rgba(11, 21, 37, ${0.78 + pulse * 0.14})`;
    ctx.strokeStyle = 'rgba(244, 196, 84, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - tw * 0.5 - 12, by - 11, tw + 24, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4c454';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, bx, by);
    ctx.restore();
  }
}

function pointInPolygon(p: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

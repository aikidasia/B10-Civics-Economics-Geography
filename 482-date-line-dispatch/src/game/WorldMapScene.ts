import Phaser from 'phaser';
import type { GameController } from './GameController';
import type { ActiveFlight, AirportHub, FlightRequest } from '../types';
import {
  CONTINENT_POLYGONS,
  HUBS,
  ORDERED_ZONES,
  latToNormY,
  lonToNormX,
} from '../data/worldData';

interface MapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HubVisual {
  hub: AirportHub;
  beacon: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  dropScale: number;
  pulsePhase: number;
}

interface RippleEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
}

interface AmbientFlight {
  origin: AirportHub;
  dest: AirportHub;
  progress: number;
  speed: number;
  isVip: boolean;
}

export class WorldMapScene extends Phaser.Scene {
  private controller!: GameController;

  private bgImage!: Phaser.GameObjects.Image;
  private mapStaticGfx!: Phaser.GameObjects.Graphics;
  private terminatorGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private idlLabel!: Phaser.GameObjects.Text;

  private hubVisuals: Map<string, HubVisual> = new Map();
  private planeSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private ambientPlanes: Phaser.GameObjects.Image[] = [];
  private ambientFlights: AmbientFlight[] = [];
  private ripples: RippleEffect[] = [];

  private mapRect: MapRect = { x: 0, y: 0, w: 1280, h: 720 };
  private elapsed = 0;

  // Bound event callbacks for clean shutdown teardown
  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;
  private onFlightSpawnedBound!: (req: FlightRequest) => void;
  private onFlightDispatchedBound!: (f: ActiveFlight) => void;
  private onFlightLandedBound!: (f: ActiveFlight) => void;
  private onIdlPulseBound!: (f: ActiveFlight) => void;
  private onConnectionMissedBound!: (payload: { flight: FlightRequest }) => void;
  private onZoneHighlightBound!: () => void;

  constructor() {
    super({ key: 'WorldMapScene' });
  }

  setController(controller: GameController): void {
    this.controller = controller;
  }

  init(): void {
    this.hubVisuals.clear();
    this.planeSprites.clear();
    this.ambientPlanes = [];
    this.ripples = [];
    this.elapsed = 0;
  }

  preload(): void {
    this.load.image('radar_ocean', 'assets/backgrounds/radar_ocean.png');
    this.load.image('jet_standard', 'assets/sprites/jet_standard.png');
    this.load.image('jet_vip', 'assets/sprites/jet_vip.png');
    this.load.image('hub_beacon', 'assets/sprites/hub_beacon.png');
  }

  create(): void {
    this.bgImage = this.add.image(0, 0, 'radar_ocean').setOrigin(0.5, 0.5).setDepth(0);
    this.mapStaticGfx = this.add.graphics().setDepth(2);
    this.terminatorGfx = this.add.graphics().setDepth(3);
    this.dynamicGfx = this.add.graphics().setDepth(5);

    this.idlLabel = this.add.text(0, 0, '180° INTL DATE LINE', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: '#ff9ec9',
      backgroundColor: '#1b0b22',
      padding: { x: 6, y: 2 },
    }).setOrigin(0.5, 0.5).setDepth(6);

    // Create airport hub beacons & labels
    for (const hub of HUBS) {
      const beacon = this.add.image(0, 0, 'hub_beacon')
        .setOrigin(0.5, 0.5)
        .setDepth(7)
        .setInteractive({ useHandCursor: true });

      const label = this.add.text(0, 0, `${hub.code} · ${hub.city}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '11px',
        color: '#dff6ff',
        stroke: '#040b16',
        strokeThickness: 3,
      }).setOrigin(0.5, 0).setDepth(8);

      beacon.on('pointerdown', () => {
        if (!this.controller || this.controller.screen !== 'playing') return;
        const matching = this.controller.queue.find(
          (f) => f.origin.id === hub.id || f.dest.id === hub.id,
        );
        if (matching) {
          this.controller.selectFlight(matching.id);
        }
      });

      this.hubVisuals.set(hub.id, {
        hub,
        beacon,
        label,
        dropScale: 1,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // Seed ambient flights for lively title screen background
    this.ambientFlights = [
      { origin: HUBS[4], dest: HUBS[8], progress: 0.15, speed: 0.045, isVip: false }, // Tokyo -> SF
      { origin: HUBS[3], dest: HUBS[0], progress: 0.55, speed: 0.038, isVip: true },  // Yangon -> London
      { origin: HUBS[8], dest: HUBS[5], progress: 0.8, speed: 0.04, isVip: false },   // SF -> Sydney
    ];
    for (const af of this.ambientFlights) {
      const spr = this.add.image(0, 0, af.isVip ? 'jet_vip' : 'jet_standard')
        .setOrigin(0.5, 0.5)
        .setDepth(9);
      this.ambientPlanes.push(spr);
    }

    // Bind resize & controller events
    this.onResizeBound = () => this.layoutScene();
    this.scale.on('resize', this.onResizeBound);

    if (this.controller) {
      this.onFlightSpawnedBound = (req: FlightRequest) => {
        const origVis = this.hubVisuals.get(req.origin.id);
        const destVis = this.hubVisuals.get(req.dest.id);
        if (origVis) origVis.dropScale = 2.0;
        if (destVis) destVis.dropScale = 1.75;
        const p = this.hubToScreen(req.origin);
        this.ripples.push({
          x: p.x,
          y: p.y,
          radius: 8,
          maxRadius: 46,
          color: req.isVip ? 0xffd166 : 0x38f2ff,
          alpha: 0.9,
        });
      };

      this.onFlightDispatchedBound = (f: ActiveFlight) => {
        const p = this.hubToScreen(f.origin);
        this.ripples.push({
          x: p.x,
          y: p.y,
          radius: 6,
          maxRadius: 42,
          color: f.isVip ? 0xffd166 : 0x4ade80,
          alpha: 0.95,
        });
      };

      this.onFlightLandedBound = (f: ActiveFlight) => {
        const spr = this.planeSprites.get(f.id);
        if (spr) {
          spr.destroy();
          this.planeSprites.delete(f.id);
        }
        const p = this.hubToScreen(f.dest);
        this.ripples.push({
          x: p.x,
          y: p.y,
          radius: 6,
          maxRadius: 54,
          color: 0x4ade80,
          alpha: 0.95,
        });
      };

      this.onIdlPulseBound = (f: ActiveFlight) => {
        const idlX = this.mapRect.x + lonToNormX(180) * this.mapRect.w;
        const midY = (this.hubToScreen(f.origin).y + this.hubToScreen(f.dest).y) * 0.5;
        this.ripples.push({
          x: idlX,
          y: midY,
          radius: 8,
          maxRadius: 68,
          color: 0xff5ca8,
          alpha: 1,
        });
      };

      this.onConnectionMissedBound = ({ flight }) => {
        const p = this.hubToScreen(flight.dest);
        this.ripples.push({
          x: p.x,
          y: p.y,
          radius: 10,
          maxRadius: 72,
          color: 0xff4d6d,
          alpha: 1,
        });
      };

      this.onZoneHighlightBound = () => this.drawStaticMap();

      this.controller.on('flightSpawned', this.onFlightSpawnedBound);
      this.controller.on('flightDispatched', this.onFlightDispatchedBound);
      this.controller.on('flightLanded', this.onFlightLandedBound);
      this.controller.on('idlPulse', this.onIdlPulseBound);
      this.controller.on('connectionMissed', this.onConnectionMissedBound);
      this.controller.on('zoneHighlight', this.onZoneHighlightBound);
    }

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      if (this.controller) {
        this.controller.off('flightSpawned', this.onFlightSpawnedBound);
        this.controller.off('flightDispatched', this.onFlightDispatchedBound);
        this.controller.off('flightLanded', this.onFlightLandedBound);
        this.controller.off('idlPulse', this.onIdlPulseBound);
        this.controller.off('connectionMissed', this.onConnectionMissedBound);
        this.controller.off('zoneHighlight', this.onZoneHighlightBound);
      }
    });

    this.layoutScene();
    this.controller?.emit('sceneReady');
  }

  private layoutScene(): void {
    const W = this.scale.width;
    const H = this.scale.height;

    // Cover background cleanly
    const tex = this.textures.get('radar_ocean').getSourceImage();
    const scaleBg = Math.max(W / tex.width, H / tex.height);
    this.bgImage.setPosition(W * 0.5, H * 0.5).setScale(scaleBg);

    // Reserve clean visual margins for top bar (+ clocks) and bottom deck so the map sits unobstructed
    const isShort = H < 460;
    const isNarrow = W <= 900;
    const topPad = isShort ? 48 : isNarrow ? 56 : 94;
    const bottomPad = isShort ? 132 : isNarrow ? 168 : 186;
    const sidePad = Math.max(12, Math.round(W * 0.02));

    const availW = Math.max(240, W - sidePad * 2);
    const availH = Math.max(140, H - topPad - bottomPad);

    // Keep pleasing world map aspect (~2.15 : 1) while filling available stage cleanly
    let mapW = availW;
    let mapH = mapW / 2.25;
    if (mapH > availH) {
      mapH = availH;
      mapW = Math.min(availW, mapH * 2.45);
    }

    this.mapRect = {
      x: Math.round((W - mapW) * 0.5),
      y: Math.round(topPad + (availH - mapH) * 0.5),
      w: Math.round(mapW),
      h: Math.round(mapH),
    };

    const idlX = this.mapRect.x + lonToNormX(180) * this.mapRect.w;
    this.idlLabel.setPosition(idlX, this.mapRect.y + 12);

    // Reposition hubs
    const beaconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9800));
    for (const vis of this.hubVisuals.values()) {
      const p = this.hubToScreen(vis.hub);
      vis.beacon.setPosition(p.x, p.y).setScale(beaconScale);
      const labelDx = vis.hub.id === 'SYD' ? -18 : vis.hub.id === 'AKL' ? 20 : 0;
      vis.label.setPosition(p.x + labelDx, p.y + 12);
      vis.label.setFontSize(W < 900 ? '10px' : '11px');
    }

    this.drawStaticMap();
  }

  private hubToScreen(hub: AirportHub): { x: number; y: number } {
    return {
      x: this.mapRect.x + lonToNormX(hub.lon) * this.mapRect.w,
      y: this.mapRect.y + latToNormY(hub.lat) * this.mapRect.h,
    };
  }

  private drawStaticMap(): void {
    const g = this.mapStaticGfx;
    g.clear();
    const { x, y, w, h } = this.mapRect;

    // Map subtle backing plate
    g.fillStyle(0x061325, 0.52);
    g.fillRoundedRect(x, y, w, h, 8);

    // 24 vertical 15° longitude time-zone bands
    const colW = w / 24;
    const highlightOffset = this.controller?.highlightedZoneOffset ?? null;
    for (let i = 0; i < 24; i++) {
      const colX = x + i * colW;
      const zoneOffset = ORDERED_ZONES[i];

      if (highlightOffset !== null && zoneOffset === highlightOffset) {
        g.fillStyle(0x38f2ff, 0.16);
        g.fillRect(colX, y, colW, h);
      } else if (i % 2 === 0) {
        g.fillStyle(0x0c223c, 0.18);
        g.fillRect(colX, y, colW, h);
      }

      // Meridian line
      g.lineStyle(1, 0x38f2ff, 0.12);
      g.beginPath();
      g.moveTo(colX, y);
      g.lineTo(colX, y + h);
      g.strokePath();
    }

    // Equator & Tropics subtle latitude lines
    const eqY = y + latToNormY(0) * h;
    g.lineStyle(1, 0x38f2ff, 0.18);
    g.beginPath();
    g.moveTo(x, eqY);
    g.lineTo(x + w, eqY);
    g.strokePath();

    // Prime Meridian (0° London) subtle cyan highlight
    const pmX = x + lonToNormX(0) * w;
    g.lineStyle(1.5, 0x38f2ff, 0.35);
    g.beginPath();
    g.moveTo(pmX, y);
    g.lineTo(pmX, y + h);
    g.strokePath();

    // Draw vector continents
    for (const poly of CONTINENT_POLYGONS) {
      g.fillStyle(0x102944, 0.86);
      g.lineStyle(1.3, 0x38f2ff, 0.45);
      g.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const px = x + lonToNormX(poly[i][0]) * w;
        const py = y + latToNormY(poly[i][1]) * h;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    }

    // Highlighted 180° International Date Line across the Pacific!
    const idlX = x + lonToNormX(180) * w;
    g.lineStyle(6, 0xff5ca8, 0.18);
    g.beginPath();
    g.moveTo(idlX, y);
    g.lineTo(idlX, y + h);
    g.strokePath();

    g.lineStyle(2, 0xff5ca8, 0.88);
    const dashLen = 10;
    for (let dy = y + 24; dy < y + h - 8; dy += dashLen * 1.7) {
      g.beginPath();
      g.moveTo(idlX, dy);
      g.lineTo(idlX, Math.min(y + h - 4, dy + dashLen));
      g.strokePath();
    }

    // Outer frame
    g.lineStyle(1.2, 0x38f2ff, 0.34);
    g.strokeRoundedRect(x, y, w, h, 8);
  }

  private drawDayNightTerminator(): void {
    const g = this.terminatorGfx;
    g.clear();
    const { x, y, w, h } = this.mapRect;
    const utc = this.controller ? this.controller.utcHours : 12;

    // Subsolar longitude: sun is at 0° at 12:00 UTC, moves 15° West per hour
    const sunLon = (12 - utc) * 15;
    // Slight northern-spring axial tilt (~16°N in May) gives the classic curved terminator wave!
    const declRad = (16 * Math.PI) / 180;
    const tanDecl = Math.tan(declRad);

    const steps = 72;
    const nightPoints: Array<{ px: number; py: number }> = [];

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      let lon = -30 + u * 360;
      if (lon > 180) lon -= 360;
      const hourAngleRad = ((lon - sunLon) * Math.PI) / 180;
      // Terminator latitude: tan(lat) = -cos(H) / tan(decl)
      const termLatRad = Math.atan(-Math.cos(hourAngleRad) / tanDecl);
      const termLatDeg = (termLatRad * 180) / Math.PI;
      const px = x + u * w;
      const py = y + latToNormY(termLatDeg) * h;
      nightPoints.push({ px, py });
    }

    // Since sun is in Northern Hemisphere (+16°N), southern side of terminator curve is night
    g.fillStyle(0x030816, 0.44);
    g.beginPath();
    g.moveTo(x, y + h);
    for (const pt of nightPoints) {
      g.lineTo(pt.px, pt.py);
    }
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fillPath();

    // Soft twilight golden-cyan glow right along the terminator wave
    g.lineStyle(6, 0xffb74d, 0.14);
    g.beginPath();
    for (let i = 0; i < nightPoints.length; i++) {
      const pt = nightPoints[i];
      if (i === 0) g.moveTo(pt.px, pt.py);
      else g.lineTo(pt.px, pt.py);
    }
    g.strokePath();

    g.lineStyle(1.6, 0xffe082, 0.46);
    g.beginPath();
    for (let i = 0; i < nightPoints.length; i++) {
      const pt = nightPoints[i];
      if (i === 0) g.moveTo(pt.px, pt.py);
      else g.lineTo(pt.px, pt.py);
    }
    g.strokePath();
  }

  private getArcPoint(
    p0: { x: number; y: number },
    p2: { x: number; y: number },
    t: number,
  ): { x: number; y: number; angle: number } {
    const dx = p2.x - p0.x;
    const dy = p2.y - p0.y;
    const dist = Math.hypot(dx, dy);
    const lift = Math.min(72, dist * 0.22);
    const cx = (p0.x + p2.x) * 0.5;
    const cy = (p0.y + p2.y) * 0.5 - lift;

    const inv = 1 - t;
    const x = inv * inv * p0.x + 2 * inv * t * cx + t * t * p2.x;
    const y = inv * inv * p0.y + 2 * inv * t * cy + t * t * p2.y;

    const tx = 2 * inv * (cx - p0.x) + 2 * t * (p2.x - cx);
    const ty = 2 * inv * (cy - p0.y) + 2 * t * (p2.y - cy);
    return { x, y, angle: Math.atan2(ty, tx) };
  }

  private drawArc(
    g: Phaser.GameObjects.Graphics,
    origin: AirportHub,
    dest: AirportHub,
    color: number,
    alpha: number,
    lineWidth: number,
    dashed = false,
  ): void {
    const p0 = this.hubToScreen(origin);
    const p2 = this.hubToScreen(dest);
    const segs = 28;
    g.lineStyle(lineWidth, color, alpha);

    for (let i = 0; i < segs; i++) {
      if (dashed && i % 2 === 1) continue;
      const a = this.getArcPoint(p0, p2, i / segs);
      const b = this.getArcPoint(p0, p2, (i + 1) / segs);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.1, deltaMs / 1000);
    this.elapsed += dt;

    if (this.controller) {
      this.controller.step(dt);
    }

    this.drawDayNightTerminator();

    const g = this.dynamicGfx;
    g.clear();

    const selected = this.controller?.getSelectedFlight() ?? null;
    const baseBeaconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9800));
    const planeScale = Math.max(0.095, Math.min(0.15, this.mapRect.w / 8200));

    // Update hub beacons & highlight rings
    for (const vis of this.hubVisuals.values()) {
      vis.dropScale += (1 - vis.dropScale) * Math.min(1, dt * 8);
      const isOrig = selected?.origin.id === vis.hub.id;
      const isDest = selected?.dest.id === vis.hub.id;
      const hasRebook = this.controller?.rebookAlerts.some((r) => r.dest.id === vis.hub.id) ?? false;

      const p = this.hubToScreen(vis.hub);
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5 + vis.pulsePhase);

      if (hasRebook) {
        g.lineStyle(2.5, 0xff4d6d, 0.55 + pulse * 0.45);
        g.strokeCircle(p.x, p.y, 16 + pulse * 10);
      } else if (isOrig) {
        g.lineStyle(2.2, 0x38f2ff, 0.65 + pulse * 0.35);
        g.strokeCircle(p.x, p.y, 15 + pulse * 6);
      } else if (isDest) {
        g.lineStyle(2.2, 0xffd166, 0.65 + pulse * 0.35);
        g.strokeCircle(p.x, p.y, 15 + pulse * 6);
      }

      const boost = isOrig || isDest ? 1.25 : 1.0;
      vis.beacon.setScale(baseBeaconScale * vis.dropScale * boost);
      if (hasRebook) {
        vis.beacon.setTint(0xff6b81);
      } else if (isDest) {
        vis.beacon.setTint(0xffd166);
      } else {
        vis.beacon.clearTint();
      }
    }

    // Draw selected flight preview arc
    if (selected && this.controller?.screen === 'playing') {
      const arcColor = selected.idlCrossing !== 'none'
        ? 0xff5ca8
        : selected.isVip
          ? 0xffd166
          : 0x38f2ff;
      this.drawArc(g, selected.origin, selected.dest, arcColor, 0.25, 6, false);
      this.drawArc(g, selected.origin, selected.dest, arcColor, 0.92, 2.2, true);
    }

    // Draw active dispatched flights & move jet sprites
    const activeIds = new Set<string>();
    if (this.controller) {
      for (const f of this.controller.activeFlights) {
        activeIds.add(f.id);
        const arcColor = f.isVip ? 0xffd166 : f.idlCrossing !== 'none' ? 0xff9ec9 : 0x4ade80;
        this.drawArc(g, f.origin, f.dest, arcColor, 0.55, 1.8, false);

        let spr = this.planeSprites.get(f.id);
        if (!spr) {
          spr = this.add.image(0, 0, f.isVip ? 'jet_vip' : 'jet_standard')
            .setOrigin(0.5, 0.5)
            .setDepth(10);
          this.planeSprites.set(f.id, spr);
        }

        const p0 = this.hubToScreen(f.origin);
        const p2 = this.hubToScreen(f.dest);
        const pt = this.getArcPoint(p0, p2, Math.min(1, f.progress));
        spr.setPosition(pt.x, pt.y).setRotation(pt.angle).setScale(planeScale);
      }
    }
    // Cleanup any stale plane sprites
    for (const [id, spr] of this.planeSprites.entries()) {
      if (!activeIds.has(id)) {
        spr.destroy();
        this.planeSprites.delete(id);
      }
    }

    // Animate ambient background jets on title screen (subtle on gameplay)
    const showAmbient = !this.controller || this.controller.screen === 'title';
    for (let i = 0; i < this.ambientFlights.length; i++) {
      const af = this.ambientFlights[i];
      const spr = this.ambientPlanes[i];
      if (!spr) continue;
      spr.setVisible(showAmbient);
      if (!showAmbient) continue;

      af.progress = (af.progress + dt * af.speed) % 1;
      this.drawArc(g, af.origin, af.dest, af.isVip ? 0xffd166 : 0x38f2ff, 0.32, 1.4, true);
      const p0 = this.hubToScreen(af.origin);
      const p2 = this.hubToScreen(af.dest);
      const pt = this.getArcPoint(p0, p2, af.progress);
      spr.setPosition(pt.x, pt.y).setRotation(pt.angle).setScale(planeScale * 0.95);
    }

    // Update expanding radar ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += dt * 78;
      r.alpha -= dt * 1.4;
      if (r.alpha <= 0 || r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
        continue;
      }
      g.lineStyle(2.2, r.color, Math.max(0, r.alpha));
      g.strokeCircle(r.x, r.y, r.radius);
    }
  }
}

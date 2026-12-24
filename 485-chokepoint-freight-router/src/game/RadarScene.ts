import Phaser from 'phaser';
import { ChokepointId, PortId, RadarPingEvent, RouteDef } from '../types';
import { FreightSimulation } from './simulation';
import { CONTINENT_POLYGONS, getRoutesBetween, lonLatToNorm, PORTS, sampleRoutePosition } from './worldData';

interface LivePing {
  lon: number;
  lat: number;
  color: number;
  age: number;
  maxAge: number;
  label?: string;
}

interface AmbientDemoShip {
  route: RouteDef;
  progress: number;
  speed: number;
  texture: string;
}

const COLOR_MAP: Record<RadarPingEvent['color'], number> = {
  cyan: 0x22d3ee,
  amber: 0xf59e0b,
  red: 0xf43f5e,
  green: 0x34d399,
  magenta: 0xe879f9,
};

export class RadarScene extends Phaser.Scene {
  private sim!: FreightSimulation;
  private onSelectChokepoint?: (id: ChokepointId) => void;
  private onClearSelection?: () => void;

  private bgImage?: Phaser.GameObjects.Image;
  private mapGraphics!: Phaser.GameObjects.Graphics;
  private laneGraphics!: Phaser.GameObjects.Graphics;
  private dynamicGraphics!: Phaser.GameObjects.Graphics;

  private portLabels: Map<PortId, Phaser.GameObjects.Text> = new Map();
  private chokepointSprites: Map<ChokepointId, Phaser.GameObjects.Image> = new Map();
  private chokepointLabels: Map<ChokepointId, Phaser.GameObjects.Text> = new Map();
  private vesselSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private demoSprites: Phaser.GameObjects.Image[] = [];
  private demoShips: AmbientDemoShip[] = [];

  private previewRoutes: RouteDef[] = [];
  private highlightedRouteId: string | null = null;
  private selectedPortOrigin: PortId | null = null;
  private selectedPortDest: PortId | null = null;

  private pings: LivePing[] = [];
  private radarAngle = 0;
  private elapsedSec = 0;

  // Map viewport rect in canvas pixels
  private mapRect = { x: 0, y: 0, w: 1280, h: 720 };

  private resizeHandler?: () => void;
  private pingHandler?: (ev: RadarPingEvent) => void;

  constructor() {
    super({ key: 'RadarScene' });
  }

  init(data: {
    sim: FreightSimulation;
    onSelectChokepoint?: (id: ChokepointId) => void;
    onClearSelection?: () => void;
  }): void {
    this.sim = data.sim;
    this.onSelectChokepoint = data.onSelectChokepoint;
    this.onClearSelection = data.onClearSelection;
    this.pings = [];
    this.previewRoutes = [];
    this.highlightedRouteId = null;
    this.selectedPortOrigin = null;
    this.selectedPortDest = null;
  }

  preload(): void {
    this.load.image('ocean_radar', 'assets/backgrounds/ocean_radar.png');
    this.load.image('container_ship', 'assets/sprites/container_ship.png');
    this.load.image('grain_tanker', 'assets/sprites/grain_tanker.png');
    this.load.image('electronics_express', 'assets/sprites/electronics_express.png');
    this.load.image('canal_lock', 'assets/sprites/canal_lock.png');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#040b14');

    this.bgImage = this.add.image(0, 0, 'ocean_radar').setOrigin(0.5, 0.5).setAlpha(0.52).setDepth(0);
    this.mapGraphics = this.add.graphics().setDepth(1);
    this.laneGraphics = this.add.graphics().setDepth(2);
    this.dynamicGraphics = this.add.graphics().setDepth(3);

    // Port labels
    this.portLabels.clear();
    for (const port of Object.values(PORTS)) {
      const txt = this.add
        .text(0, 0, port.name.toUpperCase(), {
          fontFamily: "'Chakra Petch', sans-serif",
          fontSize: '12px',
          color: '#e2f1f8',
          stroke: '#040b14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0)
        .setDepth(6);
      this.portLabels.set(port.id, txt);
    }

    // Chokepoint lock sprites & labels
    this.chokepointSprites.clear();
    this.chokepointLabels.clear();
    for (const cp of Object.values(this.sim.chokepoints)) {
      const icon = this.add
        .image(0, 0, 'canal_lock')
        .setOrigin(0.5, 0.5)
        .setDepth(7)
        .setInteractive({ useHandCursor: true });

      icon.on('pointerdown', (_ptr: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.onSelectChokepoint?.(cp.id);
      });

      const lbl = this.add
        .text(0, 0, cp.name.replace('Strait of ', '').replace(' Canal', '').toUpperCase(), {
          fontFamily: "'Space Mono', monospace",
          fontSize: '10px',
          color: '#67e8f9',
          stroke: '#040b14',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(7);

      this.chokepointSprites.set(cp.id, icon);
      this.chokepointLabels.set(cp.id, lbl);
    }

    // Clicking empty ocean clears active route/chokepoint drawer
    this.input.on('pointerdown', () => {
      this.onClearSelection?.();
    });

    // Ambient demo ships for the animated Title screen
    this.demoSprites.forEach((s) => s.destroy());
    this.demoSprites = [];
    const demoSpecs: [PortId, PortId, string, number][] = [
      ['shanghai', 'rotterdam', 'container_ship', 0.15],
      ['los_angeles', 'rotterdam', 'grain_tanker', 0.45],
      ['shanghai', 'new_york', 'electronics_express', 0.72],
      ['santos', 'shanghai', 'grain_tanker', 0.3],
    ];
    this.demoShips = demoSpecs
      .map(([from, to, texture, progress]) => {
        const route = getRoutesBetween(from, to)[0];
        if (!route) return null;
        const spr = this.add.image(0, 0, texture).setOrigin(0.5, 0.5).setDepth(5).setAlpha(0.85);
        this.demoSprites.push(spr);
        return { route, progress, speed: 0.018, texture };
      })
      .filter((x): x is AmbientDemoShip => x !== null);

    // Subscribe to simulation radar pings
    this.pingHandler = (ev: RadarPingEvent) => {
      this.pings.push({
        lon: ev.lon,
        lat: ev.lat,
        color: COLOR_MAP[ev.color] ?? 0x22d3ee,
        age: 0,
        maxAge: ev.color === 'red' ? 2.4 : 1.7,
        label: ev.label,
      });
    };
    this.sim.on('radarPing', this.pingHandler);

    // Layout once and listen for responsive viewport resizes
    this.resizeHandler = () => this.layoutAndRedrawStatic();
    this.scale.on('resize', this.resizeHandler);
    this.layoutAndRedrawStatic();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
      if (this.pingHandler) this.sim.off('radarPing', this.pingHandler);
      this.vesselSprites.forEach((s) => s.destroy());
      this.vesselSprites.clear();
    });
  }

  setRoutePreview(
    routes: RouteDef[],
    highlightedRouteId: string | null,
    origin: PortId | null,
    dest: PortId | null
  ): void {
    this.previewRoutes = routes;
    this.highlightedRouteId = highlightedRouteId;
    this.selectedPortOrigin = origin;
    this.selectedPortDest = dest;
  }

  private project(lon: number, lat: number): { x: number; y: number } {
    const { nx, ny } = lonLatToNorm(lon, lat);
    return {
      x: this.mapRect.x + nx * this.mapRect.w,
      y: this.mapRect.y + ny * this.mapRect.h,
    };
  }

  private layoutAndRedrawStatic(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setScale(scale);
    }

    // Reserve clean safe margins for top bar and bottom ticker while keeping map spacious
    const padTop = Math.max(58, h * 0.09);
    const padBottom = Math.max(40, h * 0.065);
    const padX = Math.max(16, w * 0.02);
    const availW = Math.max(300, w - padX * 2);
    const availH = Math.max(200, h - padTop - padBottom);

    // Maintain natural 2.15:1 global map aspect ratio inside available space
    const targetAspect = 2.15;
    let mapW = availW;
    let mapH = mapW / targetAspect;
    if (mapH > availH) {
      mapH = availH;
      mapW = mapH * targetAspect;
    }

    this.mapRect = {
      x: (w - mapW) * 0.5,
      y: padTop + (availH - mapH) * 0.5,
      w: mapW,
      h: mapH,
    };

    this.drawStaticWorldMap();
    this.positionLabelsAndLocks();
  }

  private drawStaticWorldMap(): void {
    const g = this.mapGraphics;
    g.clear();

    // Subtle radar latitude/longitude graticule
    g.lineStyle(1, 0x12324c, 0.36);
    for (let lon = -150; lon <= 150; lon += 30) {
      const top = this.project(lon, 74);
      const bot = this.project(lon, -60);
      g.lineBetween(top.x, top.y, bot.x, bot.y);
    }
    for (let lat = -40; lat <= 60; lat += 20) {
      const left = this.project(-180, lat);
      const right = this.project(180, lat);
      g.lineBetween(left.x, left.y, right.x, right.y);
    }

    // Equator slightly brighter
    const eqL = this.project(-180, 0);
    const eqR = this.project(180, 0);
    g.lineStyle(1, 0x1d5f7a, 0.45);
    g.lineBetween(eqL.x, eqL.y, eqR.x, eqR.y);

    // Continents: crisp dark slate fill + luminous teal/cyan coastlines
    for (const poly of CONTINENT_POLYGONS) {
      const pts = poly.map(([lon, lat]) => this.project(lon, lat));
      g.fillStyle(0x10253b, 0.94);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.fillPath();

      g.lineStyle(1.6, 0x2ec4e6, 0.85);
      g.strokePath();
    }

    // Faint ambient maritime trunk network
    const lg = this.laneGraphics;
    lg.clear();
    const trunkPairs: [PortId, PortId][] = [
      ['shanghai', 'rotterdam'],
      ['shanghai', 'new_york'],
      ['los_angeles', 'rotterdam'],
      ['santos', 'shanghai'],
      ['jebel_ali', 'rotterdam'],
    ];
    for (const [a, b] of trunkPairs) {
      for (const route of getRoutesBetween(a, b)) {
        this.strokePolyline(lg, route.waypoints, 1.2, 0x1a6b85, 0.42);
      }
    }
  }

  private positionLabelsAndLocks(): void {
    const iconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9500));

    for (const port of Object.values(PORTS)) {
      const p = this.project(port.lon, port.lat);
      const lbl = this.portLabels.get(port.id);
      if (lbl) {
        const yOff = port.id === 'singapore' ? 12 : 9;
        lbl.setPosition(p.x, p.y + yOff);
      }
    }

    for (const cp of Object.values(this.sim.chokepoints)) {
      const p = this.project(cp.lon, cp.lat);
      const spr = this.chokepointSprites.get(cp.id);
      const lbl = this.chokepointLabels.get(cp.id);
      if (spr) {
        spr.setPosition(p.x, p.y).setScale(iconScale);
      }
      if (lbl) {
        lbl.setPosition(p.x, p.y - 16);
      }
    }
  }

  private strokePolyline(
    g: Phaser.GameObjects.Graphics,
    waypoints: [number, number][],
    width: number,
    color: number,
    alpha: number
  ): void {
    g.lineStyle(width, color, alpha);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const [lon1, lat1] = waypoints[i];
      const [lon2, lat2] = waypoints[i + 1];
      if (Math.abs(lon2 - lon1) > 180) continue; // antimeridian jump
      const a = this.project(lon1, lat1);
      const b = this.project(lon2, lat2);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.elapsedSec += dt;
    this.radarAngle = (this.radarAngle + dt * 0.42) % (Math.PI * 2);

    if (this.sim.screen === 'playing') {
      this.sim.step(dt);
    }

    this.drawDynamicRadarLayer(dt);
    this.syncVesselSprites(dt);
  }

  private drawDynamicRadarLayer(dt: number): void {
    const g = this.dynamicGraphics;
    g.clear();

    // 1. Subtle rotating radar sweep cone centered on the map
    const cx = this.mapRect.x + this.mapRect.w * 0.5;
    const cy = this.mapRect.y + this.mapRect.h * 0.5;
    const sweepR = Math.hypot(this.mapRect.w, this.mapRect.h) * 0.52;
    g.fillStyle(0x22d3ee, 0.032);
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, sweepR, this.radarAngle - 0.35, this.radarAngle, false);
    g.closePath();
    g.fillPath();
    g.lineStyle(1.2, 0x22d3ee, 0.14);
    g.lineBetween(cx, cy, cx + Math.cos(this.radarAngle) * sweepR, cy + Math.sin(this.radarAngle) * sweepR);

    // 2. Active Storm / Typhoon Radar Cells
    for (const st of Object.values(this.sim.storms)) {
      if (!st.active) continue;
      const center = this.project(st.lon, st.lat);
      const edge = this.project(st.lon + st.radiusDeg, st.lat);
      const rPx = Math.abs(edge.x - center.x);
      const pulse = 0.88 + Math.sin(this.elapsedSec * 4.5) * 0.12;

      g.fillStyle(0xf59e0b, 0.14);
      g.fillCircle(center.x, center.y, rPx * pulse);
      g.lineStyle(1.8, 0xf59e0b, 0.65);
      g.strokeCircle(center.x, center.y, rPx * pulse);
      g.lineStyle(1.2, 0xf43f5e, 0.45);
      g.strokeCircle(center.x, center.y, rPx * 0.58);
    }

    // 3. Active vessels' glowing corridor trails
    for (const v of this.sim.vessels) {
      const col =
        v.contract.cargoType === 'electronics'
          ? 0xe879f9
          : v.contract.cargoType === 'grain'
            ? 0xf59e0b
            : 0x22d3ee;
      this.strokePolyline(g, v.route.waypoints, 1.8, col, 0.34);
    }

    // 4. Route preview corridors when a contract is selected
    for (const r of this.previewRoutes) {
      const isSelected = r.id === this.highlightedRouteId;
      if (isSelected) {
        this.strokePolyline(g, r.waypoints, 5.5, 0x22d3ee, 0.22);
        this.strokePolyline(g, r.waypoints, 2.4, 0x67e8f9, 0.95);
      } else {
        this.strokePolyline(g, r.waypoints, 1.5, 0x38bdf8, 0.42);
      }
    }

    // 5. Port beacons
    for (const port of Object.values(PORTS)) {
      const p = this.project(port.lon, port.lat);
      const isOrigin = port.id === this.selectedPortOrigin;
      const isDest = port.id === this.selectedPortDest;
      if (isOrigin || isDest) {
        const ringR = 10 + Math.sin(this.elapsedSec * 6) * 3;
        g.lineStyle(2, isOrigin ? 0x22d3ee : 0x34d399, 0.9);
        g.strokeCircle(p.x, p.y, ringR);
      }
      g.fillStyle(0x22d3ee, 0.25);
      g.fillCircle(p.x, p.y, 7);
      g.fillStyle(0xe2f1f8, 0.98);
      g.fillCircle(p.x, p.y, 3.2);
    }

    // 6. Chokepoint pulsing status rings
    for (const cp of Object.values(this.sim.chokepoints)) {
      const p = this.project(cp.lon, cp.lat);
      const spr = this.chokepointSprites.get(cp.id);
      const lbl = this.chokepointLabels.get(cp.id);

      if (cp.status === 'CLOSED') {
        const pulse = (this.elapsedSec * 1.4) % 1;
        g.lineStyle(2.4, 0xf43f5e, 1 - pulse);
        g.strokeCircle(p.x, p.y, 12 + pulse * 26);
        g.lineStyle(2, 0xf43f5e, 0.9);
        g.strokeCircle(p.x, p.y, 15);
        spr?.setTint(0xff6b81);
        lbl?.setColor('#fda4af');
      } else if (cp.status !== 'NORMAL') {
        const pulse = (this.elapsedSec * 1.0) % 1;
        g.lineStyle(2, 0xf59e0b, 0.9 - pulse * 0.85);
        g.strokeCircle(p.x, p.y, 12 + pulse * 20);
        g.lineStyle(1.6, 0xf59e0b, 0.85);
        g.strokeCircle(p.x, p.y, 14);
        spr?.setTint(0xfbbf24);
        lbl?.setColor('#fde68a');
      } else {
        g.lineStyle(1.2, 0x22d3ee, 0.45);
        g.strokeCircle(p.x, p.y, 13);
        spr?.clearTint();
        lbl?.setColor('#67e8f9');
      }
    }

    // 7. Expanding Radar Pings
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const ping = this.pings[i];
      ping.age += dt;
      if (ping.age >= ping.maxAge) {
        this.pings.splice(i, 1);
        continue;
      }
      const t = ping.age / ping.maxAge;
      const pos = this.project(ping.lon, ping.lat);
      g.lineStyle(2.2, ping.color, (1 - t) * 0.95);
      g.strokeCircle(pos.x, pos.y, 8 + t * 44);
    }
  }

  private syncVesselSprites(dt: number): void {
    const shipScale = Math.max(0.11, Math.min(0.175, this.mapRect.w / 7200));

    // Title-screen ambient demo ships
    const showDemo = this.sim.screen === 'title';
    for (let i = 0; i < this.demoShips.length; i++) {
      const d = this.demoShips[i];
      const spr = this.demoSprites[i];
      spr.setVisible(showDemo);
      if (showDemo) {
        d.progress = (d.progress + dt * d.speed) % 1;
        const pos = sampleRoutePosition(d.route.waypoints, d.progress);
        const pt = this.project(pos.lon, pos.lat);
        spr.setPosition(pt.x, pt.y).setRotation(pos.headingRad).setScale(shipScale);
      }
    }

    // Active simulation vessels
    const activeIds = new Set<string>();
    for (const v of this.sim.vessels) {
      activeIds.add(v.id);
      let spr = this.vesselSprites.get(v.id);
      if (!spr) {
        const tex =
          v.contract.cargoType === 'electronics'
            ? 'electronics_express'
            : v.contract.cargoType === 'grain'
              ? 'grain_tanker'
              : 'container_ship';
        spr = this.add.image(0, 0, tex).setOrigin(0.5, 0.5).setDepth(8);
        this.vesselSprites.set(v.id, spr);
      }
      const pt = this.project(v.lon, v.lat);
      spr.setPosition(pt.x, pt.y).setRotation(v.headingRad).setScale(shipScale);
    }

    for (const [id, spr] of this.vesselSprites.entries()) {
      if (!activeIds.has(id)) {
        spr.destroy();
        this.vesselSprites.delete(id);
      }
    }
  }
}

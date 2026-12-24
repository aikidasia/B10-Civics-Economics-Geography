import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../scenarios';
import type { ColdChainSimulation } from '../simulation';
import type { NodeState, RouteMode, ShipmentState, SimEvent } from '../types';

interface NodeVisual {
  container: Phaser.GameObjects.Container;
  ringGfx: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  badgeBg: Phaser.GameObjects.Graphics;
  badgeText: Phaser.GameObjects.Text;
  labelText: Phaser.GameObjects.Text;
}

interface ShipmentVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  timerGfx: Phaser.GameObjects.Graphics;
  timerText: Phaser.GameObjects.Text;
  alertText: Phaser.GameObjects.Text;
}

interface DemoCraft {
  sprite: Phaser.GameObjects.Image;
  routeIdx: number;
  t: number;
  speed: number;
}

const ROUTE_COLORS: Record<RouteMode, number> = {
  air: 0x38f2ff,
  road: 0xf5b942,
  sea: 0x2ee6a6,
};

export class MapScene extends Phaser.Scene {
  private sim!: ColdChainSimulation;
  private onSceneReady?: () => void;

  private mapBg!: Phaser.GameObjects.Image;
  private routesGfx!: Phaser.GameObjects.Graphics;
  private routePulseGfx!: Phaser.GameObjects.Graphics;
  private stormGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private nodeVisuals: Map<string, NodeVisual> = new Map();
  private shipmentVisuals: Map<string, ShipmentVisual> = new Map();
  private demoCrafts: DemoCraft[] = [];

  private pulsePhase = 0;
  private lastScenarioId = '';
  private resizeBound = false;

  private ripples: Array<{ x: number; y: number; radius: number; maxRadius: number; color: number; alpha: number }> = [];

  constructor() {
    super('MapScene');
  }

  public bindSimulation(sim: ColdChainSimulation, onReady?: () => void): void {
    this.sim = sim;
    this.onSceneReady = onReady;
  }

  preload(): void {
    this.load.image('world_map', 'assets/backgrounds/world_map.png');
    this.load.image('cargo_plane', 'assets/sprites/cargo_plane.png');
    this.load.image('solar_truck', 'assets/sprites/solar_truck.png');
    this.load.image('cargo_ship', 'assets/sprites/cargo_ship.png');
    this.load.image('plant_icon', 'assets/sprites/plant_icon.png');
    this.load.image('hub_icon', 'assets/sprites/hub_icon.png');
    this.load.image('clinic_icon', 'assets/sprites/clinic_icon.png');
  }

  create(): void {
    this.nodeVisuals.clear();
    this.shipmentVisuals.clear();
    this.demoCrafts = [];
    this.ripples = [];
    this.lastScenarioId = '';

    // Background world map centered on 1600x800 world space
    this.mapBg = this.add.image(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 'world_map');
    this.mapBg.setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT);
    this.mapBg.setDepth(0);

    // Subtle dark vignette frame so cyan UI routes pop cleanly
    this.routesGfx = this.add.graphics().setDepth(2);
    this.routePulseGfx = this.add.graphics().setDepth(3);
    this.stormGfx = this.add.graphics().setDepth(8);
    this.fxGfx = this.add.graphics().setDepth(14);

    // Clicking empty map deselects
    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (currentlyOver.length === 0 && this.sim.screen === 'playing') {
        this.sim.selectNode(null);
      }
    });

    const handleSimEvent = (ev: SimEvent) => this.onSimEvent(ev);
    this.sim.on('event', handleSimEvent);

    const handleResize = () => this.updateCameraFraming();
    if (!this.resizeBound) {
      this.scale.on('resize', handleResize);
      this.resizeBound = true;
    }

    this.events.once('shutdown', () => {
      this.sim.off('event', handleSimEvent);
      this.scale.off('resize', handleResize);
      this.resizeBound = false;
    });

    this.rebuildScenarioVisuals();
    this.createTitleDemoCrafts();
    this.updateCameraFraming();

    if (this.onSceneReady) {
      this.onSceneReady();
    }
  }

  private updateCameraFraming(): void {
    if (!this.cameras?.main) return;
    const vw = this.scale.width;
    const vh = this.scale.height;
    if (vw <= 0 || vh <= 0) return;

    // Fit the 1600x800 world cleanly inside the viewport with slight zoom so map fills nicely
    const scaleX = vw / WORLD_WIDTH;
    const scaleY = vh / WORLD_HEIGHT;
    const zoom = Math.max(scaleX, scaleY) * 0.96;
    const fitZoom = Math.min(scaleX, scaleY);
    // Use fitZoom on narrow/tall screens so no island clinics clip off-screen
    const finalZoom = vw / vh < 1.55 ? fitZoom : Math.min(zoom, fitZoom * 1.12);

    this.cameras.main.setZoom(finalZoom);
    this.cameras.main.centerOn(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
  }

  private rebuildScenarioVisuals(): void {
    for (const nv of this.nodeVisuals.values()) {
      nv.container.destroy();
    }
    this.nodeVisuals.clear();

    for (const sv of this.shipmentVisuals.values()) {
      sv.container.destroy();
    }
    this.shipmentVisuals.clear();

    this.lastScenarioId = this.sim.scenario.id;

    for (const node of this.sim.nodes.values()) {
      const pos = this.sim.getNodeWorldPos(node.id);
      const container = this.add.container(pos.x, pos.y).setDepth(5);
      const ringGfx = this.add.graphics();

      const texKey =
        node.type === 'plant' ? 'plant_icon' : node.type === 'hub' ? 'hub_icon' : 'clinic_icon';
      const sprite = this.add.image(0, 0, texKey);
      const targetSize = node.type === 'plant' ? 62 : node.type === 'hub' ? 54 : 52;
      sprite.setDisplaySize(targetSize, targetSize);

      const badgeBg = this.add.graphics();
      const badgeText = this.add
        .text(22, -22, '', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#041322',
        })
        .setOrigin(0.5);

      const labelText = this.add
        .text(0, 38, node.name, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#edf7ff',
          backgroundColor: 'rgba(7, 17, 31, 0.82)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 0);

      container.add([ringGfx, sprite, badgeBg, badgeText, labelText]);

      // Generous interactive hit area for desktop & mobile touch
      const hitZone = this.add
        .zone(0, 0, 84, 84)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', () => this.onNodeClicked(node.id));
      container.add(hitZone);

      this.nodeVisuals.set(node.id, {
        container,
        ringGfx,
        sprite,
        badgeBg,
        badgeText,
        labelText,
      });
    }
  }

  private createTitleDemoCrafts(): void {
    for (const d of this.demoCrafts) {
      d.sprite.destroy();
    }
    this.demoCrafts = [];

    const routes = Array.from(this.sim.routes.values());
    const sampleCount = Math.min(4, routes.length);
    for (let i = 0; i < sampleCount; i++) {
      const r = routes[(i * 2) % routes.length];
      const tex = r.mode === 'air' ? 'cargo_plane' : r.mode === 'sea' ? 'cargo_ship' : 'solar_truck';
      const spr = this.add.image(0, 0, tex).setDepth(6);
      spr.setDisplaySize(r.mode === 'air' ? 38 : 34, r.mode === 'air' ? 38 : 19);
      this.demoCrafts.push({
        sprite: spr,
        routeIdx: (i * 2) % routes.length,
        t: i * 0.25,
        speed: r.mode === 'air' ? 0.14 : 0.08,
      });
    }
  }

  private onNodeClicked(nodeId: string): void {
    if (this.sim.screen !== 'playing') return;

    // Direct 2-click dispatch: if a source node with batches is already selected and this node is directly connected, dispatch!
    if (this.sim.selectedNodeId && this.sim.selectedNodeId !== nodeId) {
      const origin = this.sim.nodes.get(this.sim.selectedNodeId);
      if (origin && origin.batches > 0) {
        const outbound = this.sim.getOutboundRoutes(origin.id).find((o) => o.dest.id === nodeId);
        if (outbound) {
          const ok = this.sim.dispatch(origin.id, outbound.route.id);
          if (ok) return;
        }
      }
    }

    this.sim.selectNode(nodeId);
  }

  private onSimEvent(ev: SimEvent): void {
    if (ev.x !== undefined && ev.y !== undefined) {
      const color =
        ev.type === 'spoil' || ev.type === 'thermal_warning'
          ? 0xff5470
          : ev.type === 'storm_spawn' || ev.type === 'storm_ground'
            ? 0xf5b942
            : ev.type === 'region_protected' || ev.type === 'arrive_clinic'
              ? 0x2ee6a6
              : 0x38f2ff;

      this.ripples.push({
        x: ev.x,
        y: ev.y,
        radius: 10,
        maxRadius: ev.type === 'region_protected' ? 95 : 58,
        color,
        alpha: 0.9,
      });

      this.spawnFloatingCallout(ev.x, ev.y - 38, ev.message, color);
    }
  }

  private spawnFloatingCallout(x: number, y: number, message: string, colorHex: number): void {
    const cssColor = '#' + colorHex.toString(16).padStart(6, '0');
    const txt = this.add
      .text(x, y, message, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: cssColor,
        backgroundColor: 'rgba(6, 15, 28, 0.88)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 1850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(0.1, delta / 1000);
    this.pulsePhase = (this.pulsePhase + dtSec * 0.9) % 1;

    if (this.sim.scenario.id !== this.lastScenarioId) {
      this.rebuildScenarioVisuals();
      this.createTitleDemoCrafts();
    }

    if (this.sim.screen === 'playing') {
      this.sim.step(dtSec);
    }

    this.drawRoutes();
    this.updateNodes();
    this.updateShipments();
    this.updateDemoCrafts(dtSec);
    this.drawStorms(dtSec);
    this.drawRipples(dtSec);
  }

  private updateDemoCrafts(dtSec: number): void {
    const showDemo = this.sim.screen === 'title';
    const routes = Array.from(this.sim.routes.values());
    for (const d of this.demoCrafts) {
      d.sprite.setVisible(showDemo);
      if (!showDemo || routes.length === 0) continue;
      d.t = (d.t + dtSec * d.speed) % 1;
      const r = routes[d.routeIdx % routes.length];
      const pt = this.sim.sampleRoute(r, d.t, false);
      d.sprite.setPosition(pt.x, pt.y);
      d.sprite.setRotation(pt.angle);
    }
  }

  private drawRoutes(): void {
    this.routesGfx.clear();
    this.routePulseGfx.clear();

    const selectedNode = this.sim.selectedNodeId ? this.sim.nodes.get(this.sim.selectedNodeId) : null;
    const canDispatchFromSelected = Boolean(selectedNode && selectedNode.batches > 0);

    for (const r of this.sim.routes.values()) {
      const isHighlighted =
        canDispatchFromSelected && (r.from === this.sim.selectedNodeId || r.to === this.sim.selectedNodeId);
      const isStormed = this.sim.isRouteStormed(r.id);
      const baseColor = isStormed ? 0xf5b942 : ROUTE_COLORS[r.mode];
      const alpha = isHighlighted ? 0.95 : 0.36;
      const lineWidth = isHighlighted ? 4.2 : 2.4;

      const steps = 28;
      this.routesGfx.lineStyle(lineWidth, baseColor, alpha);

      for (let i = 0; i < steps; i++) {
        // Dashed style for Air, dotted for Sea, solid for Road
        if (r.mode === 'air' && i % 2 === 1) continue;
        if (r.mode === 'sea' && i % 3 === 2) continue;

        const p0 = this.sim.sampleRoute(r, i / steps, false);
        const p1 = this.sim.sampleRoute(r, (i + 1) / steps, false);
        this.routesGfx.beginPath();
        this.routesGfx.moveTo(p0.x, p0.y);
        this.routesGfx.lineTo(p1.x, p1.y);
        this.routesGfx.strokePath();
      }

      // Customs checkpoint diamond marker at route midpoint
      if (r.hasCustoms) {
        const mid = this.sim.sampleRoute(r, 0.5, false);
        this.routesGfx.fillStyle(0x091628, 0.95);
        this.routesGfx.lineStyle(2, 0x38f2ff, 0.9);
        this.routesGfx.beginPath();
        this.routesGfx.moveTo(mid.x, mid.y - 9);
        this.routesGfx.lineTo(mid.x + 9, mid.y);
        this.routesGfx.lineTo(mid.x, mid.y + 9);
        this.routesGfx.lineTo(mid.x - 9, mid.y);
        this.routesGfx.closePath();
        this.routesGfx.fillPath();
        this.routesGfx.strokePath();
      }

      // Animated directional pulse dots along highlighted dispatch routes
      if (isHighlighted) {
        const reverse = r.to === this.sim.selectedNodeId;
        for (let k = 0; k < 3; k++) {
          const t = (this.pulsePhase + k / 3) % 1;
          const pt = this.sim.sampleRoute(r, t, reverse);
          this.routePulseGfx.fillStyle(baseColor, 0.95);
          this.routePulseGfx.fillCircle(pt.x, pt.y, 4.5);
        }
      }
    }
  }

  private updateNodes(): void {
    for (const node of this.sim.nodes.values()) {
      const nv = this.nodeVisuals.get(node.id);
      if (!nv) continue;

      const isSelected = this.sim.selectedNodeId === node.id;
      nv.ringGfx.clear();
      nv.badgeBg.clear();

      // Selection glow halo
      if (isSelected) {
        const pulse = 36 + Math.sin(this.pulsePhase * Math.PI * 2) * 3.5;
        nv.ringGfx.lineStyle(3.5, 0x38f2ff, 0.92);
        nv.ringGfx.strokeCircle(0, 0, pulse);
        nv.ringGfx.fillStyle(0x38f2ff, 0.14);
        nv.ringGfx.fillCircle(0, 0, pulse);
      }

      // Clinic immunity circular meter
      if (node.type === 'clinic') {
        const radius = 33;
        nv.ringGfx.lineStyle(5, 0x0b1c30, 0.9);
        nv.ringGfx.strokeCircle(0, 0, radius);

        const pct = Math.max(0, Math.min(1, node.immunity / 100));
        const meterColor = node.immunity >= node.targetImmunity ? 0x2ee6a6 : 0x38f2ff;
        if (pct > 0) {
          nv.ringGfx.lineStyle(5, meterColor, 1);
          nv.ringGfx.beginPath();
          nv.ringGfx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
          nv.ringGfx.strokePath();
        }

        // Target tick mark
        const targetAngle = -Math.PI / 2 + Math.PI * 2 * (node.targetImmunity / 100);
        nv.ringGfx.lineStyle(2.5, 0xffffff, 0.95);
        nv.ringGfx.beginPath();
        nv.ringGfx.moveTo(Math.cos(targetAngle) * (radius - 4), Math.sin(targetAngle) * (radius - 4));
        nv.ringGfx.lineTo(Math.cos(targetAngle) * (radius + 5), Math.sin(targetAngle) * (radius + 5));
        nv.ringGfx.strokePath();

        // Percentage pill
        nv.badgeBg.fillStyle(node.immunity >= node.targetImmunity ? 0x2ee6a6 : 0x38f2ff, 1);
        nv.badgeBg.fillRoundedRect(4, -33, 40, 20, 6);
        nv.badgeText.setPosition(24, -23).setText(`${node.immunity}%`);
      } else {
        // Plant / Hub ready batch count badge
        const hasBatches = node.batches > 0;
        nv.badgeBg.fillStyle(hasBatches ? 0x38f2ff : 0x2a4058, 1);
        nv.badgeBg.fillRoundedRect(10, -33, 28, 22, 7);
        nv.badgeText
          .setPosition(24, -22)
          .setColor(hasBatches ? '#041322' : '#93b3cc')
          .setText(`${node.batches}`);
      }
    }
  }

  private updateShipments(): void {
    const activeIds = new Set(this.sim.shipments.map((s) => s.id));
    for (const [id, vis] of this.shipmentVisuals.entries()) {
      if (!activeIds.has(id)) {
        vis.container.destroy();
        this.shipmentVisuals.delete(id);
      }
    }

    for (const s of this.sim.shipments) {
      let vis = this.shipmentVisuals.get(s.id);
      if (!vis) {
        vis = this.createShipmentVisual(s);
        this.shipmentVisuals.set(s.id, vis);
      }

      const pt = this.sim.getShipmentPosition(s);
      vis.container.setPosition(pt.x, pt.y);

      const desiredTex =
        s.mode === 'air' ? 'cargo_plane' : s.mode === 'sea' ? 'cargo_ship' : 'solar_truck';
      if (vis.sprite.texture.key !== desiredTex) {
        vis.sprite.setTexture(desiredTex);
      }
      vis.sprite.setDisplaySize(s.mode === 'air' ? 40 : 36, s.mode === 'air' ? 40 : 19);
      vis.sprite.setRotation(pt.angle);

      // Glowing sub-zero thermal timer bar & countdown
      const ratio = Math.max(0, Math.min(1, s.thermalHoursLeft / s.thermalMaxHours));
      const thermalColor = ratio > 0.45 ? 0x38f2ff : ratio > 0.24 ? 0xf5b942 : 0xff5470;
      const isSelected = this.sim.selectedShipmentId === s.id;

      vis.timerGfx.clear();
      if (isSelected) {
        vis.timerGfx.lineStyle(2.5, 0x38f2ff, 0.95);
        vis.timerGfx.strokeCircle(0, 0, 26);
      }

      // Timer backing bar
      vis.timerGfx.fillStyle(0x061120, 0.92);
      vis.timerGfx.fillRoundedRect(-26, -34, 52, 16, 4);
      vis.timerGfx.lineStyle(1.4, thermalColor, 0.9);
      vis.timerGfx.strokeRoundedRect(-26, -34, 52, 16, 4);

      // Inner thermal bar
      vis.timerGfx.fillStyle(thermalColor, 0.95);
      vis.timerGfx.fillRoundedRect(-23, -23, Math.max(2, 46 * ratio), 3, 1.5);

      const cssColor = '#' + thermalColor.toString(16).padStart(6, '0');
      vis.timerText.setColor(cssColor).setText(`${s.thermalHoursLeft.toFixed(1)}h`);

      // Status alert badge (Storm / Customs)
      if (s.status === 'grounded_storm') {
        vis.alertText.setVisible(true).setText('STORM!').setBackgroundColor('#9e6409');
      } else if (s.status === 'held_customs') {
        vis.alertText.setVisible(true).setText('CUSTOMS').setBackgroundColor('#0c5c75');
      } else {
        vis.alertText.setVisible(false);
      }
    }
  }

  private createShipmentVisual(s: ShipmentState): ShipmentVisual {
    const container = this.add.container(0, 0).setDepth(10);
    const tex = s.mode === 'air' ? 'cargo_plane' : s.mode === 'sea' ? 'cargo_ship' : 'solar_truck';
    const sprite = this.add.image(0, 0, tex);
    const timerGfx = this.add.graphics();
    const timerText = this.add
      .text(0, -30, '', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38f2ff',
      })
      .setOrigin(0.5);

    const alertText = this.add
      .text(0, 22, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#9e6409',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    const hitZone = this.add
      .zone(0, 0, 64, 64)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    hitZone.on('pointerdown', () => {
      this.sim.selectShipment(s.id);
    });

    container.add([sprite, timerGfx, timerText, alertText, hitZone]);
    return { container, sprite, timerGfx, timerText, alertText };
  }

  private drawStorms(dtSec: number): void {
    this.stormGfx.clear();
    const rot = this.pulsePhase * Math.PI * 2;
    for (const st of this.sim.storms) {
      const alpha = Math.min(0.85, st.remainingHours / 2);
      this.stormGfx.fillStyle(0xf5b942, 0.14 * alpha);
      this.stormGfx.fillCircle(st.x, st.y, 44);
      this.stormGfx.lineStyle(2.5, 0xf5b942, 0.72 * alpha);
      for (let arm = 0; arm < 3; arm++) {
        const startA = rot + (arm * Math.PI * 2) / 3;
        this.stormGfx.beginPath();
        this.stormGfx.arc(st.x, st.y, 28, startA, startA + 1.15, false);
        this.stormGfx.strokePath();
      }
      this.stormGfx.lineStyle(2, 0x38f2ff, 0.65 * alpha);
      this.stormGfx.strokeCircle(st.x, st.y, 16 + Math.sin(rot * 2) * 3);
    }
    void dtSec;
  }

  private drawRipples(dtSec: number): void {
    this.fxGfx.clear();
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += dtSec * 85;
      rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);
      if (rp.alpha <= 0.02) {
        this.ripples.splice(i, 1);
        continue;
      }
      this.fxGfx.lineStyle(3, rp.color, rp.alpha);
      this.fxGfx.strokeCircle(rp.x, rp.y, rp.radius);
    }
  }
}

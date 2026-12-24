import Phaser from 'phaser';
import {
  MapBarrier,
  MapNode,
  ScenarioConfig,
  TooltipData,
} from '../types';
import {
  BARRIER_META,
  HYBRID_COLOR_NUM,
  MECHANISM_META,
  SCENARIOS,
  getScenarioById,
} from '../data/scenarios';
import { GameAudio } from '../systems/audio';

export const MAP_W = 2048;
export const MAP_H = 1024;

export interface MapSceneCallbacks {
  onReady: () => void;
  onWaveUpdate: (progress: number, year: number, phaseLabel: string) => void;
  onTooltip: (tip: TooltipData | null) => void;
  onBarrierTwist?: (announcement: string) => void;
}

interface RipplePulse {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRadius: number;
  color: number;
  isHybrid: boolean;
}

export class MapScene extends Phaser.Scene {
  private audio!: GameAudio;
  private callbacks!: MapSceneCallbacks;

  private scenario: ScenarioConfig = SCENARIOS[0];
  private revealedRouteIds: Set<string> = new Set();

  private mapImage!: Phaser.GameObjects.Image;
  private compassSprite!: Phaser.GameObjects.Image;
  private hearthSprite!: Phaser.GameObjects.Image;

  private inkGraphics!: Phaser.GameObjects.Graphics;
  private hiddenRouteGraphics!: Phaser.GameObjects.Graphics;
  private routeGraphics!: Phaser.GameObjects.Graphics;
  private barrierGraphics!: Phaser.GameObjects.Graphics;
  private rippleGraphics!: Phaser.GameObjects.Graphics;
  private nodeGraphics!: Phaser.GameObjects.Graphics;
  private labelObjects: Phaser.GameObjects.Text[] = [];
  private twistCallout: Phaser.GameObjects.Text | null = null;

  private waveTime = 0;
  private wavePlaying = true;
  private waveSpeed: 1 | 2 = 1;
  private ambientTitleMode = true;
  private ambientClock = 0;

  private activatedNodeIds: Set<string> = new Set();
  private triggeredBarrierIds: Set<string> = new Set();
  private pulses: RipplePulse[] = [];

  // Camera drag & zoom state
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private minZoom = 0.65;
  private maxZoom = 3.2;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'MapScene' });
  }

  public configure(audio: GameAudio, callbacks: MapSceneCallbacks): void {
    this.audio = audio;
    this.callbacks = callbacks;
  }

  public preload(): void {
    if (!this.textures.exists('world_map')) {
      this.load.image('world_map', 'assets/backgrounds/world_map_parchment.png');
    }
    if (!this.textures.exists('compass_rose')) {
      this.load.image('compass_rose', 'assets/sprites/compass_rose.png');
    }
    if (!this.textures.exists('hearth_emblem')) {
      this.load.image('hearth_emblem', 'assets/sprites/hearth_emblem.png');
    }
  }

  public create(): void {
    this.activatedNodeIds.clear();
    this.triggeredBarrierIds.clear();
    this.pulses = [];
    this.isDragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.camStartScrollX = 0;
    this.camStartScrollY = 0;
    this.waveTime = 0;
    this.wavePlaying = false;

    // 1. Parchment World Map
    this.mapImage = this.add.image(0, 0, 'world_map').setOrigin(0, 0).setDepth(0);

    // 2. Layered Graphics (back to front)
    this.inkGraphics = this.add.graphics().setDepth(2);
    this.hiddenRouteGraphics = this.add.graphics().setDepth(4);
    this.routeGraphics = this.add.graphics().setDepth(5);
    this.barrierGraphics = this.add.graphics().setDepth(7);
    this.rippleGraphics = this.add.graphics().setDepth(8);
    this.nodeGraphics = this.add.graphics().setDepth(10);

    // 3. Ornate Compass Rose Watermark in the Pacific corner
    this.compassSprite = this.add
      .image(MAP_W * 0.095, MAP_H * 0.78, 'compass_rose')
      .setScale(0.55)
      .setAlpha(0.72)
      .setDepth(3);

    // 4. Radiant Hearth Emblem Sprite (positioned on active scenario's hearth)
    this.hearthSprite = this.add
      .image(MAP_W * 0.5, MAP_H * 0.5, 'hearth_emblem')
      .setScale(0.18)
      .setDepth(12);

    // 5. Camera setup
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W, MAP_H);
    this.updateMinZoom();
    cam.setZoom(Math.max(this.minZoom, 1.05));
    cam.centerOn(MAP_W * 0.52, MAP_H * 0.44);

    // 6. Pointer pan / zoom / hover / tap handlers
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartScrollX = cam.scrollX;
      this.camStartScrollY = cam.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging && pointer.isDown) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          this.dragMoved = true;
          this.callbacks?.onTooltip(null);
        }
        cam.scrollX = this.camStartScrollX - dx / cam.zoom;
        cam.scrollY = this.camStartScrollY - dy / cam.zoom;
        return;
      }

      if (!this.ambientTitleMode) {
        this.checkHoverAt(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const wasClick = !this.dragMoved;
      this.isDragging = false;
      if (wasClick && !this.ambientTitleMode) {
        this.checkHoverAt(pointer.x, pointer.y, true);
      }
    });

    this.input.on(
      'wheel',
      (
        _pointer: Phaser.Input.Pointer,
        _gameObjects: Phaser.GameObjects.GameObject[],
        _dx: number,
        dy: number
      ) => {
        if (this.ambientTitleMode) return;
        const factor = dy > 0 ? 0.9 : 1.11;
        this.setZoomSmooth(cam.zoom * factor);
      }
    );

    // 7. Resize listener
    this.onResizeBound = () => {
      this.updateMinZoom();
      if (cam.zoom < this.minZoom) {
        cam.setZoom(this.minZoom);
      }
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      this.clearLabels();
    });

    // Load default scenario visuals in background
    this.loadScenario(this.scenario.id, false);
    this.callbacks?.onReady();
  }

  private updateMinZoom(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    this.minZoom = Math.max(w / MAP_W, h / MAP_H);
  }

  public setTitleMode(isTitle: boolean): void {
    this.ambientTitleMode = isTitle;
    if (!isTitle) {
      this.replayWave();
      this.focusScenarioCamera(true);
    }
  }

  public setRevealedRoutes(ids: string[]): void {
    this.revealedRouteIds = new Set(ids);
  }

  public loadScenario(scenarioId: string, animateCamera = true): void {
    this.scenario = getScenarioById(scenarioId);
    this.waveTime = 0;
    this.wavePlaying = true;
    this.activatedNodeIds.clear();
    this.triggeredBarrierIds.clear();
    this.pulses = [];
    this.destroyTwistCallout();
    this.rebuildLabels();

    const hearth = this.scenario.nodes.find((n) => n.tier === 'hearth') ?? this.scenario.nodes[0];
    if (this.hearthSprite && hearth) {
      this.hearthSprite.setPosition(hearth.u * MAP_W, hearth.v * MAP_H);
    }

    if (!this.ambientTitleMode) {
      this.focusScenarioCamera(animateCamera);
    }
    this.redrawFrame();
    this.emitWaveProgress();
  }

  public focusScenarioCamera(smooth = true): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    this.updateMinZoom();
    // Account for right-side diagnosis panel on wider viewports by shifting focus slightly right
    const viewW = this.scale.width || 1280;
    const offsetU = viewW > 760 ? 0.045 : 0;
    const targetX = Phaser.Math.Clamp((this.scenario.focus.u + offsetU) * MAP_W, 0, MAP_W);
    const targetY = Phaser.Math.Clamp(this.scenario.focus.v * MAP_H, 0, MAP_H);
    const targetZoom = Phaser.Math.Clamp(this.scenario.focus.zoom * (viewW / 1280), this.minZoom, this.maxZoom);

    if (smooth) {
      cam.pan(targetX, targetY, 520, 'Sine.easeInOut', true);
      cam.zoomTo(targetZoom, 520, 'Sine.easeInOut', true);
    } else {
      cam.setZoom(targetZoom);
      cam.centerOn(targetX, targetY);
    }
  }

  public setZoomSmooth(zoom: number): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    const clamped = Phaser.Math.Clamp(zoom, this.minZoom, this.maxZoom);
    cam.setZoom(clamped);
  }

  public zoomBy(factor: number): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    this.setZoomSmooth(cam.zoom * factor);
  }

  public setPlaying(playing: boolean): void {
    this.wavePlaying = playing;
  }

  public isPlaying(): boolean {
    return this.wavePlaying;
  }

  public setSpeed(speed: 1 | 2): void {
    this.waveSpeed = speed;
  }

  public getSpeed(): 1 | 2 {
    return this.waveSpeed;
  }

  public replayWave(): void {
    this.waveTime = 0;
    this.wavePlaying = true;
    this.activatedNodeIds.clear();
    this.triggeredBarrierIds.clear();
    this.pulses = [];
    this.destroyTwistCallout();
    this.redrawFrame();
    this.emitWaveProgress();
  }

  public getWaveProgress(): number {
    return Phaser.Math.Clamp(this.waveTime / this.scenario.duration, 0, 1);
  }

  public getCameraSnapshot(): { x: number; y: number; zoom: number } {
    const cam = this.cameras?.main;
    if (!cam) return { x: 0, y: 0, zoom: 1 };
    return {
      x: Math.round(cam.midPoint.x),
      y: Math.round(cam.midPoint.y),
      zoom: Number(cam.zoom.toFixed(2)),
    };
  }

  public stepWave(dtSeconds: number): void {
    if (!this.scene?.isActive()) return;
    const dt = Math.min(Math.max(dtSeconds, 0), 0.25);

    this.ambientClock += dt;
    if (this.compassSprite) {
      this.compassSprite.rotation = Math.sin(this.ambientClock * 0.45) * 0.06;
    }

    // Pulse hearth emblem gently
    if (this.hearthSprite) {
      const s = 0.175 + Math.sin(this.ambientClock * 3.2) * 0.014;
      this.hearthSprite.setScale(s);
    }

    // Update expanding ripples
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].age += dt;
      if (this.pulses[i].age >= this.pulses[i].maxAge) {
        this.pulses.splice(i, 1);
      }
    }

    // Ambient title demo loop
    if (this.ambientTitleMode) {
      if (Math.floor((this.ambientClock - dt) * 1.1) < Math.floor(this.ambientClock * 1.1)) {
        const demoNode = this.scenario.nodes[Math.floor(this.ambientClock * 1.1) % this.scenario.nodes.length];
        if (demoNode) {
          this.pulses.push({
            x: demoNode.u * MAP_W,
            y: demoNode.v * MAP_H,
            age: 0,
            maxAge: 2.2,
            maxRadius: 95,
            color: MECHANISM_META[this.scenario.mechanism].colorNum,
            isHybrid: false,
          });
        }
      }
      this.waveTime = (this.waveTime + dt * 0.85) % (this.scenario.duration + 1.5);
      this.redrawFrame();
      return;
    }

    if (this.wavePlaying) {
      this.waveTime += dt * this.waveSpeed;
      if (this.waveTime > this.scenario.duration) {
        this.waveTime = this.scenario.duration;
        this.wavePlaying = false;
      }

      // Trigger node arrivals
      for (const node of this.scenario.nodes) {
        if (this.waveTime >= node.arriveAt && !this.activatedNodeIds.has(node.id)) {
          this.activatedNodeIds.add(node.id);
          const color = node.isHybrid
            ? HYBRID_COLOR_NUM
            : MECHANISM_META[this.scenario.mechanism].colorNum;
          this.pulses.push({
            x: node.u * MAP_W,
            y: node.v * MAP_H,
            age: 0,
            maxAge: node.tier === 'hearth' ? 2.4 : 1.7,
            maxRadius: node.tier === 'hearth' ? 110 : node.tier === 'hub' ? 78 : 56,
            color,
            isHybrid: Boolean(node.isHybrid),
          });

          // Distinct SFX per diffusion type
          if (this.scenario.mechanism === 'contagious') {
            this.audio?.playInkBleed();
          } else if (this.scenario.mechanism === 'hierarchical' && node.tier === 'hub') {
            this.audio?.playJump();
          } else {
            this.audio?.playRipple();
          }
        }
      }

      // Trigger barrier interactions
      for (const barrier of this.scenario.barriers) {
        if (this.waveTime >= barrier.triggerAt && !this.triggeredBarrierIds.has(barrier.id)) {
          this.triggeredBarrierIds.add(barrier.id);
          const mid = barrier.points[Math.floor(barrier.points.length / 2)];
          if (barrier.twistsToHybrid && mid) {
            this.audio?.playBarrierTwist();
            this.pulses.push({
              x: mid.u * MAP_W,
              y: mid.v * MAP_H,
              age: 0,
              maxAge: 2.2,
              maxRadius: 135,
              color: HYBRID_COLOR_NUM,
              isHybrid: true,
            });
            this.spawnTwistCallout(
              mid.u * MAP_W,
              mid.v * MAP_H - 26,
              barrier.hybridAnnouncement ?? 'BARRIER TWIST → HYBRID ADAPTATION!'
            );
            this.callbacks?.onBarrierTwist?.(
              barrier.hybridAnnouncement ?? 'Barrier Twist: Hybrid Variant Emerged!'
            );
          }
        }
      }

      this.emitWaveProgress();
    }

    this.redrawFrame();
  }

  public update(_time: number, delta: number): void {
    this.stepWave(delta / 1000);
  }

  private emitWaveProgress(): void {
    const progress = this.getWaveProgress();
    const year = Math.round(
      Phaser.Math.Linear(this.scenario.startYear, this.scenario.endYear, progress)
    );
    let phaseLabel = 'Hearth Igniting…';
    if (progress > 0.88) {
      phaseLabel = 'Wave Complete — Ready to Diagnose';
    } else if (this.scenario.mechanism === 'stimulus' && this.triggeredBarrierIds.size > 0) {
      phaseLabel = 'Barrier Twist: Hybrid Variant Spreading';
    } else if (this.scenario.mechanism === 'contagious' && progress > 0.15) {
      phaseLabel = 'Ink Bleeding Across Borders…';
    } else if (this.scenario.mechanism === 'hierarchical' && progress > 0.65) {
      phaseLabel = 'Trickling to Regional Towns…';
    } else if (this.scenario.mechanism === 'hierarchical' && progress > 0.12) {
      phaseLabel = 'Leaping Between Major Hubs…';
    } else if (this.scenario.mechanism === 'relocation' && progress > 0.15) {
      phaseLabel = 'Migrating to Distant Enclaves…';
    }
    this.callbacks?.onWaveUpdate(progress, year, phaseLabel);
  }

  private clearLabels(): void {
    for (const lbl of this.labelObjects) {
      lbl.destroy();
    }
    this.labelObjects = [];
  }

  private rebuildLabels(): void {
    this.clearLabels();
    for (const node of this.scenario.nodes) {
      const x = node.u * MAP_W;
      const y = node.v * MAP_H;
      const isMajor = node.tier === 'hearth' || node.tier === 'hub' || node.tier === 'enclave';
      const pad = isMajor ? 18 : 13;
      let lx = x;
      let ly = y + pad;
      let ox = 0.5;
      let oy = 0;
      if (node.labelPos === 'above') {
        ly = y - pad;
        oy = 1;
      } else if (node.labelPos === 'left') {
        lx = x - pad;
        ly = y;
        ox = 1;
        oy = 0.5;
      } else if (node.labelPos === 'right') {
        lx = x + pad;
        ly = y;
        ox = 0;
        oy = 0.5;
      }
      const txt = this.add
        .text(lx, ly, node.name.replace(' (Hearth)', ''), {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: isMajor ? '15px' : '12px',
          fontStyle: isMajor ? 'bold' : 'normal',
          color: '#261c12',
          backgroundColor: 'rgba(248, 240, 222, 0.88)',
          padding: { left: 5, right: 5, top: 2, bottom: 2 },
        })
        .setOrigin(ox, oy)
        .setDepth(13)
        .setAlpha(0.4);
      txt.setData('nodeId', node.id);
      this.labelObjects.push(txt);
    }
  }

  private destroyTwistCallout(): void {
    if (this.twistCallout) {
      this.twistCallout.destroy();
      this.twistCallout = null;
    }
  }

  private spawnTwistCallout(x: number, y: number, message: string): void {
    this.destroyTwistCallout();
    const txt = this.add
      .text(x, y, message, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff5f8',
        backgroundColor: '#a61e4d',
        padding: { left: 8, right: 8, top: 4, bottom: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(16);
    this.twistCallout = txt;
    this.tweens.add({
      targets: txt,
      y: y - 16,
      duration: 500,
      ease: 'Back.easeOut',
    });
  }

  private redrawFrame(): void {
    this.inkGraphics.clear();
    this.hiddenRouteGraphics.clear();
    this.routeGraphics.clear();
    this.barrierGraphics.clear();
    this.rippleGraphics.clear();
    this.nodeGraphics.clear();

    const mechColor = MECHANISM_META[this.scenario.mechanism].colorNum;
    const nodeMap = new Map<string, MapNode>(this.scenario.nodes.map((n) => [n.id, n]));

    // 1. Draw Revealed Hidden Historical Trade Routes across the world atlas (golden filigree)
    for (const sc of SCENARIOS) {
      if (!this.revealedRouteIds.has(sc.id)) continue;
      const pts = sc.hiddenRoute.points;
      if (pts.length < 2) continue;
      const isCurrent = sc.id === this.scenario.id;
      this.hiddenRouteGraphics.lineStyle(isCurrent ? 4.5 : 2.5, 0xd99b26, isCurrent ? 0.85 : 0.42);
      this.hiddenRouteGraphics.beginPath();
      this.hiddenRouteGraphics.moveTo(pts[0].u * MAP_W, pts[0].v * MAP_H);
      for (let i = 1; i < pts.length; i++) {
        this.hiddenRouteGraphics.lineTo(pts[i].u * MAP_W, pts[i].v * MAP_H);
      }
      this.hiddenRouteGraphics.strokePath();

      // Shimmering gold dust beads along current revealed route
      if (isCurrent) {
        for (let i = 0; i < pts.length - 1; i++) {
          const t = (this.ambientClock * 0.45 + i * 0.27) % 1;
          const gx = Phaser.Math.Linear(pts[i].u * MAP_W, pts[i + 1].u * MAP_W, t);
          const gy = Phaser.Math.Linear(pts[i].v * MAP_H, pts[i + 1].v * MAP_H, t);
          this.hiddenRouteGraphics.fillStyle(0xffec99, 0.92);
          this.hiddenRouteGraphics.fillCircle(gx, gy, 3.8);
        }
      }
    }

    // 2. Contagious Diffusion: Animated Ink Bleeding across regional borders
    if (this.scenario.mechanism === 'contagious') {
      for (let idx = 0; idx < this.scenario.nodes.length; idx++) {
        const node = this.scenario.nodes[idx];
        const elapsed = this.waveTime - node.arriveAt;
        if (elapsed <= 0) continue;
        const grow = Phaser.Math.Clamp(elapsed / 2.6, 0, 1);
        const eased = 1 - Math.pow(1 - grow, 3);
        const cx = node.u * MAP_W;
        const cy = node.v * MAP_H;
        const baseR = (node.tier === 'hearth' ? 84 : node.tier === 'hub' ? 68 : 54) * eased;

        // Outer translucent parchment ink wash (multi-lobed organic bleed)
        this.inkGraphics.fillStyle(mechColor, 0.16);
        this.drawOrganicInkBlot(this.inkGraphics, cx, cy, baseR * 1.24, idx * 1.7, this.ambientClock);

        // Mid pigment layer
        this.inkGraphics.fillStyle(mechColor, 0.24);
        this.drawOrganicInkBlot(this.inkGraphics, cx, cy, baseR * 0.86, idx * 2.3 + 0.9, this.ambientClock);

        // Capillary ink tendrils bleeding toward parent/neighbor border
        if (node.fromId) {
          const parent = nodeMap.get(node.fromId);
          if (parent) {
            const px = parent.u * MAP_W;
            const py = parent.v * MAP_H;
            this.inkGraphics.lineStyle(18 * eased, mechColor, 0.15);
            this.inkGraphics.beginPath();
            this.inkGraphics.moveTo(px, py);
            this.inkGraphics.lineTo(cx, cy);
            this.inkGraphics.strokePath();
          }
        }
      }
    }

    // 3. Diffusion Network Routes & Traveling Wave Sparks
    for (const node of this.scenario.nodes) {
      if (!node.fromId) continue;
      const parent = nodeMap.get(node.fromId);
      if (!parent) continue;

      const x1 = parent.u * MAP_W;
      const y1 = parent.v * MAP_H;
      const x2 = node.u * MAP_W;
      const y2 = node.v * MAP_H;

      // Subtle cartographic faint guide line before wave arrives
      this.routeGraphics.lineStyle(1.4, 0x5c4a38, 0.2);
      this.drawCurvedPath(this.routeGraphics, x1, y1, x2, y2, 1, this.scenario.mechanism === 'relocation', 0.2);

      const startT = Math.max(0, parent.arriveAt);
      const endT = Math.max(startT + 0.4, node.arriveAt);
      const segProgress = Phaser.Math.Clamp((this.waveTime - startT) / (endT - startT), 0, 1);
      if (segProgress <= 0) continue;

      const isHybridArc = Boolean(node.isHybrid);
      const lineColor = isHybridArc ? HYBRID_COLOR_NUM : mechColor;
      const isJump =
        this.scenario.mechanism === 'hierarchical' || this.scenario.mechanism === 'relocation';
      const arcLift = isJump ? 0.22 : 0.08;

      // Glow under-stroke
      this.routeGraphics.lineStyle(isJump ? 6 : 4.5, lineColor, 0.25);
      this.drawCurvedPath(
        this.routeGraphics,
        x1,
        y1,
        x2,
        y2,
        segProgress,
        this.scenario.mechanism === 'relocation',
        arcLift
      );

      // Crisp main luminous stroke
      this.routeGraphics.lineStyle(isJump ? 2.8 : 2.2, lineColor, 0.92);
      this.drawCurvedPath(
        this.routeGraphics,
        x1,
        y1,
        x2,
        y2,
        segProgress,
        this.scenario.mechanism === 'relocation',
        arcLift
      );

      // Traveling spark head while in flight
      if (segProgress > 0.02 && segProgress < 0.99) {
        const pt = this.sampleQuadratic(x1, y1, x2, y2, segProgress, arcLift);
        this.routeGraphics.fillStyle(0xffffff, 0.95);
        this.routeGraphics.fillCircle(pt.x, pt.y, 4.5);
        this.routeGraphics.lineStyle(2.2, lineColor, 0.95);
        this.routeGraphics.strokeCircle(pt.x, pt.y, 7.5);
      }
    }

    // 4. Geographical / Cultural Barriers
    for (const barrier of this.scenario.barriers) {
      this.drawBarrier(barrier);
    }

    // 5. Luminous Expanding Diffusion Ripples
    for (const pulse of this.pulses) {
      const t = pulse.age / pulse.maxAge;
      const radius = Phaser.Math.Linear(10, pulse.maxRadius, 1 - Math.pow(1 - t, 2.2));
      const alpha = (1 - t) * 0.85;
      this.rippleGraphics.lineStyle(3.2 * (1 - t * 0.5), pulse.color, alpha);
      if (pulse.isHybrid) {
        this.drawDiamond(this.rippleGraphics, pulse.x, pulse.y, radius);
      } else {
        this.rippleGraphics.strokeCircle(pulse.x, pulse.y, radius);
      }
      this.rippleGraphics.lineStyle(1.4, 0xffffff, alpha * 0.6);
      this.rippleGraphics.strokeCircle(pulse.x, pulse.y, radius * 0.72);
    }

    // 6. City / Hearth / Enclave Nodes & Labels
    for (const node of this.scenario.nodes) {
      const x = node.u * MAP_W;
      const y = node.v * MAP_H;
      const active = this.waveTime >= node.arriveAt;
      const color = node.isHybrid ? HYBRID_COLOR_NUM : mechColor;
      const radius =
        node.tier === 'hearth' ? 14 : node.tier === 'hub' ? 10 : node.tier === 'enclave' ? 9 : 6.5;

      if (active) {
        // Luminous outer halo
        const haloPulse = 1 + Math.sin(this.ambientClock * 4 + x * 0.01) * 0.14;
        this.nodeGraphics.fillStyle(color, 0.24);
        this.nodeGraphics.fillCircle(x, y, radius * 2.1 * haloPulse);

        if (node.isHybrid) {
          // Distinct diamond badge for Stimulus Hybrid adaptation
          this.nodeGraphics.lineStyle(2.6, HYBRID_COLOR_NUM, 0.95);
          this.drawDiamond(this.nodeGraphics, x, y, radius * 1.65);
        } else if (node.tier === 'hub') {
          // Double ring for major urban hubs
          this.nodeGraphics.lineStyle(2.2, color, 0.95);
          this.nodeGraphics.strokeCircle(x, y, radius + 4.5);
        } else if (node.tier === 'enclave') {
          // Anchor square ring for distant relocation enclaves
          this.nodeGraphics.lineStyle(2.2, color, 0.95);
          this.nodeGraphics.strokeRect(x - radius - 3, y - radius - 3, (radius + 3) * 2, (radius + 3) * 2);
        }

        this.nodeGraphics.fillStyle(color, 1);
        this.nodeGraphics.fillCircle(x, y, radius);
        this.nodeGraphics.lineStyle(2, 0xfff8e7, 0.95);
        this.nodeGraphics.strokeCircle(x, y, radius);
      } else {
        // Dormant cartographic ink node
        this.nodeGraphics.fillStyle(0xf5ebd6, 0.9);
        this.nodeGraphics.fillCircle(x, y, radius * 0.85);
        this.nodeGraphics.lineStyle(2, 0x4a3623, 0.72);
        this.nodeGraphics.strokeCircle(x, y, radius * 0.85);
      }
    }

    // Update label alpha based on activation
    for (const lbl of this.labelObjects) {
      const id = lbl.getData('nodeId') as string;
      const node = nodeMap.get(id);
      if (!node) continue;
      const active = this.waveTime >= node.arriveAt;
      lbl.setAlpha(active ? 0.98 : 0.45);
      if (active && node.isHybrid) {
        lbl.setColor('#a61e4d');
      } else {
        lbl.setColor('#261c12');
      }
    }
  }

  private drawOrganicInkBlot(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    seed: number,
    clock: number
  ): void {
    const steps = 18;
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        0.16 * Math.sin(a * 3 + seed + clock * 0.7) +
        0.11 * Math.cos(a * 5 - seed * 1.4);
      const px = cx + Math.cos(a) * radius * wobble;
      const py = cy + Math.sin(a) * radius * wobble * 0.84;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillPath();
  }

  private sampleQuadratic(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    t: number,
    liftFactor: number
  ): { x: number; y: number } {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 - dist * liftFactor;
    const inv = 1 - t;
    return {
      x: inv * inv * x1 + 2 * inv * t * mx + t * t * x2,
      y: inv * inv * y1 + 2 * inv * t * my + t * t * y2,
    };
  }

  private drawCurvedPath(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    progress: number,
    dashed: boolean,
    liftFactor: number
  ): void {
    const segments = 24;
    const maxSeg = Math.max(1, Math.floor(segments * progress));
    if (!dashed) {
      g.beginPath();
      for (let i = 0; i <= maxSeg; i++) {
        const t = (i / segments);
        const pt = this.sampleQuadratic(x1, y1, x2, y2, Math.min(t, progress), liftFactor);
        if (i === 0) g.moveTo(pt.x, pt.y);
        else g.lineTo(pt.x, pt.y);
      }
      g.strokePath();
      return;
    }

    // Dashed curved path for long-distance Relocation routes
    for (let i = 0; i < maxSeg; i += 2) {
      const t0 = i / segments;
      const t1 = Math.min((i + 1.2) / segments, progress);
      const p0 = this.sampleQuadratic(x1, y1, x2, y2, t0, liftFactor);
      const p1 = this.sampleQuadratic(x1, y1, x2, y2, t1, liftFactor);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.strokePath();
    }
  }

  private drawDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number): void {
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r, cy);
    g.closePath();
    g.strokePath();
  }

  private drawBarrier(barrier: MapBarrier): void {
    const pts = barrier.points.map((p) => ({ x: p.u * MAP_W, y: p.v * MAP_H }));
    if (pts.length < 2) return;

    const triggered = this.waveTime >= barrier.triggerAt;
    const meta = BARRIER_META[barrier.type];
    const glowAlpha = triggered ? 0.5 + Math.sin(this.ambientClock * 5) * 0.2 : 0.22;

    // Soft barrier highlight
    this.barrierGraphics.lineStyle(12, triggered && barrier.twistsToHybrid ? HYBRID_COLOR_NUM : meta.colorNum, glowAlpha * 0.45);
    this.barrierGraphics.beginPath();
    this.barrierGraphics.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) this.barrierGraphics.lineTo(pts[i].x, pts[i].y);
    this.barrierGraphics.strokePath();

    // Core barrier line
    this.barrierGraphics.lineStyle(3.4, meta.colorNum, 0.92);
    this.barrierGraphics.beginPath();
    this.barrierGraphics.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) this.barrierGraphics.lineTo(pts[i].x, pts[i].y);
    this.barrierGraphics.strokePath();

    // Cartographic symbol ornaments along segments
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const count = Math.max(2, Math.floor(segLen / 22));
      for (let k = 1; k < count; k++) {
        const t = k / count;
        const x = Phaser.Math.Linear(p0.x, p1.x, t);
        const y = Phaser.Math.Linear(p0.y, p1.y, t);

        if (barrier.type === 'mountain') {
          // Hand-inked mountain peak chevron
          this.barrierGraphics.fillStyle(0xf5ebd6, 0.92);
          this.barrierGraphics.fillTriangle(x - 7, y + 5, x, y - 8, x + 7, y + 5);
          this.barrierGraphics.lineStyle(2, 0x4a3623, 0.95);
          this.barrierGraphics.strokeTriangle(x - 7, y + 5, x, y - 8, x + 7, y + 5);
        } else if (barrier.type === 'language') {
          // Linguistic frontier cross-ticks
          this.barrierGraphics.lineStyle(2.2, 0xc92a2a, 0.95);
          this.barrierGraphics.strokeCircle(x, y, 3.5);
        } else {
          // Policy border imperial seal dots
          this.barrierGraphics.fillStyle(0x862e9c, 0.95);
          this.barrierGraphics.fillRect(x - 3.5, y - 3.5, 7, 7);
        }
      }
    }
  }

  private checkHoverAt(screenX: number, screenY: number, isTap = false): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    const worldPt = cam.getWorldPoint(screenX, screenY);
    const hitRadius = 26 / Math.max(cam.zoom, 0.8);

    // 1. Check map nodes
    for (const node of this.scenario.nodes) {
      const nx = node.u * MAP_W;
      const ny = node.v * MAP_H;
      if (Math.hypot(worldPt.x - nx, worldPt.y - ny) <= hitRadius) {
        const tierLabel =
          node.tier === 'hearth'
            ? 'Cultural Hearth'
            : node.tier === 'hub'
              ? 'Major Urban Hub'
              : node.tier === 'enclave'
                ? 'Distant Enclave'
                : 'Regional Town';
        const active = this.waveTime >= node.arriveAt;
        this.callbacks?.onTooltip({
          kind: tierLabel,
          name: node.name,
          note: node.note,
          badge: active && node.isHybrid ? node.hybridLabel ?? 'Hybrid Variant' : undefined,
          screenX,
          screenY,
        });
        return;
      }
    }

    // 2. Check barriers
    for (const barrier of this.scenario.barriers) {
      for (let i = 0; i < barrier.points.length - 1; i++) {
        const a = { x: barrier.points[i].u * MAP_W, y: barrier.points[i].v * MAP_H };
        const b = { x: barrier.points[i + 1].u * MAP_W, y: barrier.points[i + 1].v * MAP_H };
        if (this.pointToSegmentDist(worldPt.x, worldPt.y, a.x, a.y, b.x, b.y) <= hitRadius * 0.9) {
          const meta = BARRIER_META[barrier.type];
          this.callbacks?.onTooltip({
            kind: `${meta.icon} ${meta.label}`,
            name: barrier.name,
            note: barrier.note,
            badge: barrier.twistsToHybrid ? 'Twists Trend → Hybrid Variant' : undefined,
            screenX,
            screenY,
          });
          return;
        }
      }
    }

    if (isTap || true) {
      this.callbacks?.onTooltip(null);
    }
  }

  private pointToSegmentDist(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): number {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Phaser.Math.Clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
}

import Phaser from 'phaser';
import {
  AirlineMetrics,
  CafeMetrics,
  FarmMetrics,
  MarketId,
  WaterMetrics,
} from '../types';

interface TrafficAgent {
  sprite: Phaser.GameObjects.Image;
  ring?: Phaser.GameObjects.Arc;
  kind: 'truck' | 'patron' | 'plane' | 'droplet';
  progress: number;
  speed: number;
  lane: number;
  variant: 'player' | 'rival' | 'loyal' | 'casual';
  turnsIn: boolean;
}

interface FloatingTag {
  text: Phaser.GameObjects.Text;
  life: number;
  maxLife: number;
  vy: number;
}

export interface SceneVisualState {
  market: MarketId;
  farm: FarmMetrics;
  cafe: CafeMetrics;
  airline: AirlineMetrics;
  water: WaterMetrics;
}

export class StorefrontScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private dwlOverlay?: Phaser.GameObjects.Rectangle;
  private dwlLabel?: Phaser.GameObjects.Text;
  private surgeGlow?: Phaser.GameObjects.Rectangle;
  private agents: TrafficAgent[] = [];
  private tags: FloatingTag[] = [];
  private spawnTimer = 0;
  private activeMarket: MarketId = 'farm';
  private visualState?: SceneVisualState;
  private stageRect = { x: 0, y: 0, w: 800, h: 600 };
  private isTitle = true;
  private onResizeBound?: () => void;
  private onReady?: () => void;

  constructor(onReady?: () => void) {
    super({ key: 'StorefrontScene' });
    this.onReady = onReady;
  }

  preload(): void {
    if (!this.textures.exists('bg_farm')) this.load.image('bg_farm', 'assets/bg_farm.png');
    if (!this.textures.exists('bg_cafe')) this.load.image('bg_cafe', 'assets/bg_cafe.png');
    if (!this.textures.exists('bg_airport')) this.load.image('bg_airport', 'assets/bg_airport.png');
    if (!this.textures.exists('bg_water')) this.load.image('bg_water', 'assets/bg_water.png');
    if (!this.textures.exists('sprite_truck')) this.load.image('sprite_truck', 'assets/sprite_truck.png');
    if (!this.textures.exists('sprite_patron')) this.load.image('sprite_patron', 'assets/sprite_patron.png');
    if (!this.textures.exists('sprite_plane')) this.load.image('sprite_plane', 'assets/sprite_plane.png');
    if (!this.textures.exists('sprite_droplet')) this.load.image('sprite_droplet', 'assets/sprite_droplet.png');
  }

  create(): void {
    this.agents = [];
    this.tags = [];
    this.spawnTimer = 0;

    this.bgImage = this.add.image(0, 0, this.getBgKey(this.activeMarket)).setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm overlay for Cafe Surge Pricing
    this.surgeGlow = this.add
      .rectangle(0, 0, 100, 100, 0xf59e0b, 0.14)
      .setDepth(2)
      .setVisible(false);

    // Deadweight Loss dry-district shading for Water Grid Monopoly
    this.dwlOverlay = this.add
      .rectangle(0, 0, 100, 100, 0xf43f5e, 0.28)
      .setOrigin(1, 0.5)
      .setDepth(3)
      .setVisible(false);

    this.dwlLabel = this.add
      .text(0, 0, 'UNSERVED\nDEADWEIGHT LOSS', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#ffe4e6',
        backgroundColor: 'rgba(136, 19, 55, 0.84)',
        padding: { x: 8, y: 5 },
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(4)
      .setVisible(false);

    this.layoutStage();
    this.seedInitialTraffic();

    this.onResizeBound = () => this.layoutStage();
    this.scale.on('resize', this.onResizeBound);
    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      this.clearAgents();
    });

    this.onReady?.();
  }

  public setTitleMode(isTitle: boolean): void {
    this.isTitle = isTitle;
    this.layoutStage();
  }

  public syncVisualState(state: SceneVisualState): void {
    const marketChanged = state.market !== this.activeMarket;
    this.visualState = state;
    if (marketChanged) {
      this.activeMarket = state.market;
      if (this.bgImage) {
        this.bgImage.setTexture(this.getBgKey(this.activeMarket));
      }
      this.clearAgents();
      this.seedInitialTraffic();
    }
    this.updateOverlays();
    this.layoutStage();
  }

  public triggerDayCelebration(label: string, colorHex: string): void {
    const cx = this.stageRect.x + this.stageRect.w * 0.5;
    const cy = this.stageRect.y + this.stageRect.h * 0.45;
    this.spawnFloatingTag(cx, cy, label, colorHex, 20, 1.45);
    // Spawn a quick burst of 3 extra agents to visualize day lock-in activity
    for (let i = 0; i < 3; i++) {
      this.spawnAgent(0.12 + i * 0.18);
    }
  }

  public stepSim(dtSeconds: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSeconds));
    this.spawnTimer += dt;

    const spawnInterval = this.getSpawnInterval();
    if (this.spawnTimer >= spawnInterval && this.agents.length < 18) {
      this.spawnTimer = 0;
      this.spawnAgent(0);
    }

    for (let i = this.agents.length - 1; i >= 0; i--) {
      const a = this.agents[i];
      a.progress += a.speed * dt;
      if (a.progress >= 1) {
        this.onAgentComplete(a);
        a.sprite.destroy();
        a.ring?.destroy();
        this.agents.splice(i, 1);
      } else {
        this.positionAgent(a);
      }
    }

    for (let i = this.tags.length - 1; i >= 0; i--) {
      const tag = this.tags[i];
      tag.life += dt;
      tag.text.y += tag.vy * dt;
      tag.text.setAlpha(Math.max(0, 1 - tag.life / tag.maxLife));
      if (tag.life >= tag.maxLife) {
        tag.text.destroy();
        this.tags.splice(i, 1);
      }
    }
  }

  update(_time: number, delta: number): void {
    this.stepSim(delta / 1000);
  }

  private getBgKey(market: MarketId): string {
    switch (market) {
      case 'farm':
        return 'bg_farm';
      case 'cafe':
        return 'bg_cafe';
      case 'airline':
        return 'bg_airport';
      case 'water':
        return 'bg_water';
    }
  }

  private layoutStage(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    if (this.isTitle) {
      this.stageRect = { x: 0, y: 0, w, h };
    } else {
      // Reserve right side for the dashboard panel so the diorama is centered in the left visible area
      const topH = h <= 500 ? 44 : 58;
      const panelW = w <= 960 ? Math.min(410, w * 0.56) : Math.min(480, w * 0.42);
      this.stageRect = {
        x: 0,
        y: topH,
        w: Math.max(240, w - panelW),
        h: Math.max(200, h - topH),
      };
    }

    if (this.bgImage) {
      const cx = this.stageRect.x + this.stageRect.w * 0.5;
      const cy = this.stageRect.y + this.stageRect.h * 0.5;
      this.bgImage.setPosition(cx, cy);
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(this.stageRect.w / texW, this.stageRect.h / texH);
      this.bgImage.setScale(scale);
    }

    this.updateOverlays();
    for (const a of this.agents) {
      this.positionAgent(a);
    }
  }

  private updateOverlays(): void {
    if (!this.dwlOverlay || !this.dwlLabel || !this.surgeGlow) return;

    const { x, y, w, h } = this.stageRect;

    // Cafe surge lighting
    if (this.activeMarket === 'cafe' && this.visualState?.cafe.price && this.visualState.cafe.intercept >= 16) {
      this.surgeGlow.setPosition(x + w * 0.5, y + h * 0.5).setSize(w, h).setVisible(true);
    } else {
      this.surgeGlow.setVisible(false);
    }

    // Water grid Deadweight Loss dry-city overlay
    if (this.activeMarket === 'water' && this.visualState) {
      const cov = this.visualState.water.coverageRatio;
      const unservedFrac = Math.max(0, 1 - cov);
      if (unservedFrac > 0.04) {
        const dryW = Math.max(56, w * 0.52 * unservedFrac);
        this.dwlOverlay
          .setPosition(x + w, y + h * 0.5)
          .setSize(dryW, h)
          .setVisible(true);
        this.dwlLabel
          .setPosition(x + w - dryW * 0.5, y + h * 0.52)
          .setVisible(dryW > 78);
      } else {
        this.dwlOverlay.setVisible(false);
        this.dwlLabel.setVisible(false);
      }
    } else {
      this.dwlOverlay.setVisible(false);
      this.dwlLabel.setVisible(false);
    }
  }

  private clearAgents(): void {
    for (const a of this.agents) {
      a.sprite.destroy();
      a.ring?.destroy();
    }
    this.agents = [];
    for (const t of this.tags) {
      t.text.destroy();
    }
    this.tags = [];
  }

  private seedInitialTraffic(): void {
    for (let i = 0; i < 6; i++) {
      this.spawnAgent(0.1 + i * 0.14);
    }
  }

  private getSpawnInterval(): number {
    if (!this.visualState) return 0.9;
    switch (this.activeMarket) {
      case 'farm': {
        const q = this.visualState.farm.qty;
        return Math.max(0.45, 1.35 - (q / 80) * 0.75);
      }
      case 'cafe': {
        const q = this.visualState.cafe.qty;
        return Math.max(0.42, 1.3 - (q / 90) * 0.75);
      }
      case 'airline':
        return 0.85;
      case 'water': {
        const cov = this.visualState.water.coverageRatio;
        return Math.max(0.28, 1.05 - cov * 0.65);
      }
    }
  }

  private spawnAgent(initialProgress: number): void {
    const lane = Math.floor(Math.random() * 3);
    if (this.activeMarket === 'farm') {
      const zero = this.visualState?.farm.zeroSales ?? false;
      const sprite = this.add.image(0, 0, 'sprite_truck').setDepth(5).setScale(0.26);
      const agent: TrafficAgent = {
        sprite,
        kind: 'truck',
        progress: initialProgress,
        speed: 0.16 + Math.random() * 0.05,
        lane,
        variant: zero ? 'rival' : 'player',
        turnsIn: !zero,
      };
      this.agents.push(agent);
      this.positionAgent(agent);
    } else if (this.activeMarket === 'cafe') {
      const cafe = this.visualState?.cafe;
      const total = Math.max(1, (cafe?.loyalQty ?? 15) + (cafe?.casualQty ?? 20));
      const loyalProb = (cafe?.loyalQty ?? 15) / (total + 12);
      const isLoyal = Math.random() < Math.max(0.25, loyalProb);
      const turnsIn = isLoyal
        ? (cafe?.loyalQty ?? 15) > 2
        : Math.random() < Math.min(0.92, (cafe?.casualQty ?? 20) / 45);

      const ringColor = isLoyal ? 0xf59e0b : 0x38bdf8;
      const ring = this.add.circle(0, 0, 15, ringColor, 0.28).setStrokeStyle(2, ringColor, 0.9).setDepth(4);
      const sprite = this.add.image(0, 0, 'sprite_patron').setDepth(5).setScale(0.15);
      const agent: TrafficAgent = {
        sprite,
        ring,
        kind: 'patron',
        progress: initialProgress,
        speed: 0.15 + Math.random() * 0.06,
        lane,
        variant: isLoyal ? 'loyal' : 'casual',
        turnsIn,
      };
      this.agents.push(agent);
      this.positionAgent(agent);
    } else if (this.activeMarket === 'airline') {
      const share = this.visualState?.airline.playerShare ?? 0.5;
      const isPlayer = Math.random() < share;
      const sprite = this.add.image(0, 0, 'sprite_plane').setDepth(5).setScale(0.22);
      if (!isPlayer) {
        sprite.setTint(0xff9270);
      }
      const agent: TrafficAgent = {
        sprite,
        kind: 'plane',
        progress: initialProgress,
        speed: 0.2 + Math.random() * 0.06,
        lane,
        variant: isPlayer ? 'player' : 'rival',
        turnsIn: true,
      };
      this.agents.push(agent);
      this.positionAgent(agent);
    } else {
      const sprite = this.add.image(0, 0, 'sprite_droplet').setDepth(5).setScale(0.13);
      const agent: TrafficAgent = {
        sprite,
        kind: 'droplet',
        progress: initialProgress,
        speed: 0.24 + Math.random() * 0.06,
        lane,
        variant: 'player',
        turnsIn: true,
      };
      this.agents.push(agent);
      this.positionAgent(agent);
    }
  }

  private positionAgent(a: TrafficAgent): void {
    const { x, y, w, h } = this.stageRect;
    const p = a.progress;
    const baseScale = Math.max(0.68, Math.min(1.15, w / 760));

    if (a.kind === 'truck') {
      a.sprite.setScale(0.26 * baseScale);
      const roadY = y + h * 0.5;
      if (a.turnsIn) {
        // Drive along road then turn UP toward player barn at (0.64, 0.28)
        if (p < 0.52) {
          const t = p / 0.52;
          a.sprite.setPosition(x + w * (0.04 + t * 0.54), roadY);
          a.sprite.setRotation(0);
        } else {
          const t = (p - 0.52) / 0.48;
          a.sprite.setPosition(x + w * (0.58 + t * 0.06), roadY - t * h * 0.22);
          a.sprite.setRotation(-0.42);
        }
      } else {
        // Price too high! Swerve DOWN to rival stalls at bottom-right
        if (p < 0.44) {
          const t = p / 0.44;
          a.sprite.setPosition(x + w * (0.04 + t * 0.44), roadY);
          a.sprite.setRotation(0);
        } else {
          const t = (p - 0.44) / 0.56;
          const targetX = a.lane % 2 === 0 ? 0.56 : 0.82;
          a.sprite.setPosition(x + w * (0.48 + t * (targetX - 0.48)), roadY + t * h * 0.30);
          a.sprite.setRotation(0.45);
        }
      }
    } else if (a.kind === 'patron') {
      a.sprite.setScale(0.15 * baseScale);
      const walkY = y + h * (0.83 + (a.lane - 1) * 0.03);
      if (a.turnsIn) {
        if (p < 0.45) {
          const t = p / 0.45;
          a.sprite.setPosition(x + w * (0.05 + t * 0.45), walkY);
          a.sprite.setFlipX(false);
        } else {
          const t = (p - 0.45) / 0.55;
          const seatOffset = (a.lane - 1) * 0.12;
          a.sprite.setPosition(x + w * (0.5 + t * seatOffset), walkY - t * h * 0.42);
        }
      } else {
        // Walk straight past the cafe
        a.sprite.setPosition(x + w * (0.04 + p * 0.92), walkY);
        a.sprite.setFlipX(false);
      }
      a.ring?.setPosition(a.sprite.x, a.sprite.y + 4).setScale(baseScale);
    } else if (a.kind === 'plane') {
      a.sprite.setScale(0.22 * baseScale);
      if (a.variant === 'player') {
        // Taxi out from left teal terminal (0.14) to left runway (0.40) then fly upward
        if (p < 0.38) {
          const t = p / 0.38;
          const gateY = y + h * (0.34 + a.lane * 0.16);
          a.sprite.setPosition(x + w * (0.14 + t * 0.25), gateY);
          a.sprite.setRotation(0);
        } else {
          const t = (p - 0.38) / 0.62;
          const startY = y + h * (0.34 + a.lane * 0.16);
          a.sprite.setPosition(x + w * 0.39, startY - t * h * 0.95);
          a.sprite.setRotation(-Math.PI / 2);
        }
      } else {
        // Taxi out from right coral terminal (0.86) to right runway (0.60) then fly downward
        if (p < 0.38) {
          const t = p / 0.38;
          const gateY = y + h * (0.32 + a.lane * 0.16);
          a.sprite.setPosition(x + w * (0.86 - t * 0.25), gateY);
          a.sprite.setRotation(Math.PI);
        } else {
          const t = (p - 0.38) / 0.62;
          const startY = y + h * (0.32 + a.lane * 0.16);
          a.sprite.setPosition(x + w * 0.61, startY + t * h * 0.95);
          a.sprite.setRotation(Math.PI / 2);
        }
      }
    } else if (a.kind === 'droplet') {
      a.sprite.setScale(0.13 * baseScale);
      const cov = this.visualState?.water.coverageRatio ?? 0.6;
      const maxReachX = 0.44 + cov * 0.50;
      const pipeY = y + h * 0.52;
      if (p < 0.5) {
        const t = p / 0.5;
        a.sprite.setPosition(x + w * (0.28 + t * (maxReachX - 0.28)), pipeY);
      } else {
        const t = (p - 0.5) / 0.5;
        const branchDir = a.lane === 0 ? -1 : a.lane === 1 ? 1 : 0;
        const px = x + w * (0.50 + (maxReachX - 0.50) * (0.3 + a.lane * 0.3));
        a.sprite.setPosition(px, pipeY + branchDir * t * h * 0.34);
      }
    }
  }

  private onAgentComplete(a: TrafficAgent): void {
    if (this.isTitle) return;
    if (a.kind === 'truck') {
      if (a.turnsIn) {
        this.spawnFloatingTag(a.sprite.x, a.sprite.y - 12, '+$', '#34d399', 14, 0.8);
      } else {
        this.spawnFloatingTag(a.sprite.x, a.sprite.y - 12, 'RIVAL!', '#fb7185', 13, 0.85);
      }
    } else if (a.kind === 'patron' && a.turnsIn) {
      const col = a.variant === 'loyal' ? '#fbbf24' : '#38bdf8';
      this.spawnFloatingTag(a.sprite.x, a.sprite.y - 10, a.variant === 'loyal' ? 'LOYAL +$' : '+$', col, 12, 0.75);
    }
  }

  private spawnFloatingTag(
    x: number,
    y: number,
    msg: string,
    color: string,
    fontSize: number,
    maxLife: number
  ): void {
    const text = this.add
      .text(x, y, msg, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: `${fontSize}px`,
        color,
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10);
    this.tags.push({ text, life: 0, maxLife, vy: -34 });
  }
}

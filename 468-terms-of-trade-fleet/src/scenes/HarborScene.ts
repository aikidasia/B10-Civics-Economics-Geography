import Phaser from 'phaser';
import { GoodType, NationId } from '../types';

interface ActiveShip {
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  startX: number;
  endX: number;
  baseY: number;
  progress: number;
  duration: number;
  direction: 1 | -1; // 1 = left->right, -1 = right->left
  wakeTimer: number;
  cargoText: string;
}

interface FloatingPopup {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface WakeParticle {
  sprite: Phaser.GameObjects.Image;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
}

interface CoinParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  gravity: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
}

export class HarborScene extends Phaser.Scene {
  private ocean!: Phaser.GameObjects.TileSprite;
  private routeGraphics!: Phaser.GameObjects.Graphics;
  private portAurelia!: Phaser.GameObjects.Image;
  private portBorealis!: Phaser.GameObjects.Image;
  private labelAurelia!: Phaser.GameObjects.Text;
  private labelBorealis!: Phaser.GameObjects.Text;
  private beaconAurelia!: Phaser.GameObjects.Arc;
  private beaconBorealis!: Phaser.GameObjects.Arc;

  private activeShips: ActiveShip[] = [];
  private ambientShips: ActiveShip[] = [];
  private wakes: WakeParticle[] = [];
  private coins: CoinParticle[] = [];
  private popups: FloatingPopup[] = [];

  private elapsed = 0;
  private isTitleMode = true;
  private onVoyageCompleteCb: (() => void) | null = null;
  private voyagePendingArrival = false;
  private voyageRewards: { aurWealth: number; borWealth: number } | null = null;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('HarborScene');
  }

  public preload(): void {
    this.load.image('ocean_water', 'assets/backgrounds/ocean_water.png');
    this.load.image('port_aurelia', 'assets/sprites/port_aurelia.png');
    this.load.image('port_borealis', 'assets/sprites/port_borealis.png');
    this.load.image('ship_chips', 'assets/sprites/ship_chips.png');
    this.load.image('ship_rice', 'assets/sprites/ship_rice.png');
    this.load.image('gold_coin', 'assets/sprites/gold_coin.png');
  }

  public create(): void {
    // Reset per-run state cleanly
    this.activeShips = [];
    this.ambientShips = [];
    this.wakes = [];
    this.coins = [];
    this.popups = [];
    this.elapsed = 0;
    this.voyagePendingArrival = false;
    this.voyageRewards = null;

    // Generate soft wake foam dot texture once
    if (!this.textures.exists('wake_dot')) {
      const tex = this.textures.createCanvas('wake_dot', 32, 32);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
        grad.addColorStop(0, 'rgba(220, 248, 255, 0.85)');
        grad.addColorStop(0.6, 'rgba(130, 220, 240, 0.35)');
        grad.addColorStop(1, 'rgba(130, 220, 240, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        tex.refresh();
      }
    }

    const { width, height } = this.scale;

    // Seamless ocean background
    this.ocean = this.add.tileSprite(width / 2, height / 2, width, height, 'ocean_water');
    this.ocean.setTint(0x9ec9dc);
    this.ocean.setDepth(0);

    // Subtle nautical route lanes
    this.routeGraphics = this.add.graphics();
    this.routeGraphics.setDepth(2);

    // Twin Ports
    this.portAurelia = this.add.image(0, 0, 'port_aurelia').setDepth(4);
    this.portBorealis = this.add.image(0, 0, 'port_borealis').setDepth(4);

    // Glowing port beacons
    this.beaconAurelia = this.add.circle(0, 0, 8, 0xf4c152, 0.9).setDepth(6);
    this.beaconBorealis = this.add.circle(0, 0, 8, 0x34d1bf, 0.9).setDepth(6);

    // Port nameplates
    this.labelAurelia = this.add.text(0, 0, 'AURELIA PORT', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffe08a',
      backgroundColor: 'rgba(7, 20, 34, 0.82)',
      padding: { x: 8, y: 3 },
    }).setOrigin(0.5).setDepth(12);

    this.labelBorealis = this.add.text(0, 0, 'BOREALIS PORT', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#7ef2e4',
      backgroundColor: 'rgba(7, 20, 34, 0.82)',
      padding: { x: 8, y: 3 },
    }).setOrigin(0.5).setDepth(12);

    this.layoutScene(width, height);
    this.spawnAmbientFleet();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });
  }

  private getChannelY(height: number): number {
    // Keep the maritime channel framed in the upper-middle open sea window above the ledger dock
    if (height < 500) return height * 0.27;
    return height * 0.30;
  }

  private layoutScene(width: number, height: number): void {
    if (!this.ocean) return;
    this.ocean.setPosition(width / 2, height / 2);
    this.ocean.setSize(width, height);

    const seaY = this.getChannelY(height);
    const compact = width < 920 || height < 500;
    const portScaleAur = compact ? 0.36 : 0.52;
    const portScaleBor = compact ? 0.30 : 0.42;

    const leftX = Math.max(82, width * 0.13);
    const rightX = Math.min(width - 82, width * 0.87);

    this.portAurelia.setPosition(leftX, seaY).setScale(portScaleAur);
    this.portBorealis.setPosition(rightX, seaY).setScale(portScaleBor);

    this.beaconAurelia.setPosition(leftX + (compact ? 42 : 66), seaY - (compact ? 22 : 34));
    this.beaconBorealis.setPosition(rightX - (compact ? 42 : 66), seaY - (compact ? 22 : 34));

    const labelOffset = compact ? 52 : 76;
    this.labelAurelia.setPosition(leftX, seaY + labelOffset);
    this.labelBorealis.setPosition(rightX, seaY + labelOffset);

    this.drawShippingLanes(leftX, rightX, seaY, compact);
  }

  private drawShippingLanes(leftX: number, rightX: number, seaY: number, compact: boolean): void {
    this.routeGraphics.clear();
    const startX = leftX + (compact ? 68 : 108);
    const endX = rightX - (compact ? 68 : 108);
    if (endX <= startX + 20) return;

    const laneOffset = compact ? 18 : 26;
    const dashLen = 14;
    const gapLen = 12;

    // Upper lane (Eastbound: Aurelia -> Borealis)
    this.routeGraphics.lineStyle(2, 0xf4c152, 0.32);
    for (let x = startX; x < endX; x += dashLen + gapLen) {
      this.routeGraphics.lineBetween(x, seaY - laneOffset, Math.min(x + dashLen, endX), seaY - laneOffset);
    }

    // Lower lane (Westbound: Borealis -> Aurelia)
    this.routeGraphics.lineStyle(2, 0x34d1bf, 0.32);
    for (let x = startX; x < endX; x += dashLen + gapLen) {
      this.routeGraphics.lineBetween(x, seaY + laneOffset, Math.min(x + dashLen, endX), seaY + laneOffset);
    }
  }

  public setTitleMode(enabled: boolean): void {
    this.isTitleMode = enabled;
    if (!enabled) {
      // Clear ambient ships gently when entering active play
      for (const s of this.ambientShips) {
        s.sprite.destroy();
        s.label.destroy();
      }
      this.ambientShips = [];
    } else if (this.ambientShips.length === 0 && this.scene.isActive()) {
      this.spawnAmbientFleet();
    }
  }

  private spawnAmbientFleet(): void {
    const { width, height } = this.scale;
    const seaY = this.getChannelY(height);
    const compact = width < 920;
    const shipScale = compact ? 0.24 : 0.32;

    const createAmbient = (key: string, dir: 1 | -1, yOff: number, initialProg: number): ActiveShip => {
      const startX = dir === 1 ? width * 0.20 : width * 0.80;
      const endX = dir === 1 ? width * 0.80 : width * 0.20;
      const sprite = this.add.image(startX, seaY + yOff, key).setScale(shipScale).setDepth(7);
      if (dir === -1) sprite.setFlipX(true);
      const label = this.add.text(startX, seaY + yOff - 22, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#ffffff',
      }).setOrigin(0.5).setDepth(8).setVisible(false);

      return {
        sprite,
        label,
        startX,
        endX,
        baseY: seaY + yOff,
        progress: initialProg,
        duration: 9.0,
        direction: dir,
        wakeTimer: 0,
        cargoText: '',
      };
    };

    this.ambientShips.push(createAmbient('ship_chips', 1, -24, 0.15));
    this.ambientShips.push(createAmbient('ship_rice', -1, 24, 0.35));
  }

  /**
   * Launches twin container ships across the maritime strait for a sealed trade deal.
   */
  public launchTradeVoyage(params: {
    aureliaExportGood: GoodType;
    aureliaExportQty: number;
    borealisExportGood: GoodType;
    borealisExportQty: number;
    aurWealthGain: number;
    borWealthGain: number;
    onComplete: () => void;
  }): void {
    // Clear any previous trade ships
    for (const s of this.activeShips) {
      s.sprite.destroy();
      s.label.destroy();
    }
    this.activeShips = [];

    const { width, height } = this.scale;
    const seaY = this.getChannelY(height);
    const compact = width < 920 || height < 500;
    const shipScale = compact ? 0.26 : 0.36;
    const laneOffset = compact ? 18 : 26;

    const leftStart = Math.max(130, width * 0.20);
    const rightStart = Math.min(width - 130, width * 0.80);

    const aurKey = params.aureliaExportGood === 'chips' ? 'ship_chips' : 'ship_rice';
    const borKey = params.borealisExportGood === 'chips' ? 'ship_chips' : 'ship_rice';

    const aurCargo = `${params.aureliaExportQty} ${params.aureliaExportGood === 'chips' ? 'Chips' : 'Rice'}`;
    const borCargo = `${params.borealisExportQty} ${params.borealisExportGood === 'chips' ? 'Chips' : 'Rice'}`;

    // Ship 1: Aurelia -> Borealis (top lane, facing right)
    const s1 = this.add.image(leftStart, seaY - laneOffset, aurKey).setScale(shipScale).setDepth(8);
    const l1 = this.add.text(leftStart, seaY - laneOffset - 22, aurCargo, {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: params.aureliaExportGood === 'chips' ? '#bae6fd' : '#fde68a',
      backgroundColor: 'rgba(7, 20, 34, 0.85)',
      padding: { x: 5, y: 2 },
    }).setOrigin(0.5).setDepth(9);

    // Ship 2: Borealis -> Aurelia (bottom lane, facing left)
    const s2 = this.add.image(rightStart, seaY + laneOffset, borKey).setScale(shipScale).setFlipX(true).setDepth(8);
    const l2 = this.add.text(rightStart, seaY + laneOffset + 22, borCargo, {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: params.borealisExportGood === 'chips' ? '#bae6fd' : '#fde68a',
      backgroundColor: 'rgba(7, 20, 34, 0.85)',
      padding: { x: 5, y: 2 },
    }).setOrigin(0.5).setDepth(9);

    this.activeShips.push(
      {
        sprite: s1,
        label: l1,
        startX: leftStart,
        endX: rightStart,
        baseY: seaY - laneOffset,
        progress: 0,
        duration: 2.3,
        direction: 1,
        wakeTimer: 0,
        cargoText: aurCargo,
      },
      {
        sprite: s2,
        label: l2,
        startX: rightStart,
        endX: leftStart,
        baseY: seaY + laneOffset,
        progress: 0,
        duration: 2.3,
        direction: -1,
        wakeTimer: 0,
        cargoText: borCargo,
      },
    );

    this.voyagePendingArrival = true;
    this.voyageRewards = {
      aurWealth: params.aurWealthGain,
      borWealth: params.borWealthGain,
    };
    this.onVoyageCompleteCb = params.onComplete;
  }

  /**
   * Triggers a brief red beacon flash on the rejecting port.
   */
  public flashRejection(nation: NationId): void {
    const beacon = nation === 'aurelia' ? this.beaconAurelia : this.beaconBorealis;
    const origColor = nation === 'aurelia' ? 0xf4c152 : 0x34d1bf;
    beacon.setFillStyle(0xf45b69, 1);
    beacon.setScale(1.8);
    this.tweens.add({
      targets: beacon,
      scale: 1,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => beacon.setFillStyle(origColor, 0.9),
    });
  }

  /**
   * Erupts sparkling golden currency bursts over both twin ports!
   */
  public triggerGoldBursts(aurWealth: number, borWealth: number): void {
    const spawnBurst = (x: number, y: number, labelText: string) => {
      const ring = this.add.circle(x, y - 6, 18, 0xffe08a, 0.0)
        .setStrokeStyle(4, 0xffe08a, 0.95)
        .setDepth(14);
      this.tweens.add({
        targets: ring,
        scale: 3.4,
        alpha: 0,
        duration: 720,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });

      for (let i = 0; i < 22; i++) {
        const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = 115 + Math.random() * 170;
        const coin = this.add.image(x, y - 12, 'gold_coin')
          .setScale(0.10 + Math.random() * 0.06)
          .setDepth(15);
        this.coins.push({
          sprite: coin,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          gravity: 340,
          rotSpeed: (Math.random() - 0.5) * 9,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.35,
        });
      }

      const popup = this.add.text(x, y - 48, labelText, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffe08a',
        stroke: '#071422',
        strokeThickness: 5,
      }).setOrigin(0.5).setDepth(16);

      this.popups.push({
        text: popup,
        vy: -38,
        life: 0,
        maxLife: 1.9,
      });
    };

    spawnBurst(this.portAurelia.x, this.portAurelia.y, `+$${aurWealth} Wealth`);
    spawnBurst(this.portBorealis.x, this.portBorealis.y, `+$${borWealth} Wealth`);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  /**
   * Deterministic simulation step (called by update() and window.game.sim()).
   */
  public stepSimulation(dt: number): void {
    if (!this.ocean) return;
    this.elapsed += dt;

    // Gentle ocean drift
    this.ocean.tilePositionX += dt * 14;
    this.ocean.tilePositionY += Math.sin(this.elapsed * 0.6) * dt * 4;

    // Beacon pulse
    const pulse = 0.85 + Math.sin(this.elapsed * 3.2) * 0.2;
    this.beaconAurelia.setScale(pulse);
    this.beaconBorealis.setScale(pulse);

    // Update ambient title ships
    if (this.isTitleMode) {
      for (const s of this.ambientShips) {
        s.progress = (s.progress + dt / s.duration) % 1;
        const x = Phaser.Math.Linear(s.startX, s.endX, s.progress);
        const bob = Math.sin(this.elapsed * 3.5 + s.direction) * 2.5;
        s.sprite.setPosition(x, s.baseY + bob);
        this.emitWake(s, dt);
      }
    }

    // Update active trade voyage ships
    let allArrived = this.activeShips.length > 0;
    for (const s of this.activeShips) {
      s.progress = Math.min(1, s.progress + dt / s.duration);
      // Smooth ease-in-out cubic
      const t = s.progress;
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = Phaser.Math.Linear(s.startX, s.endX, eased);
      const bob = Math.sin(this.elapsed * 5 + s.direction) * 2.2;
      s.sprite.setPosition(x, s.baseY + bob);
      s.label.setPosition(x, s.baseY + (s.direction === 1 ? -24 : 24) + bob);
      if (s.progress < 0.96) {
        this.emitWake(s, dt);
        allArrived = false;
      }
    }

    if (this.voyagePendingArrival && allArrived) {
      this.voyagePendingArrival = false;
      if (this.voyageRewards) {
        this.triggerGoldBursts(this.voyageRewards.aurWealth, this.voyageRewards.borWealth);
      }
      const cb = this.onVoyageCompleteCb;
      this.onVoyageCompleteCb = null;
      if (cb) cb();
    }

    // Update wake foam particles
    for (let i = this.wakes.length - 1; i >= 0; i--) {
      const w = this.wakes[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        w.sprite.destroy();
        this.wakes.splice(i, 1);
      } else {
        const k = w.life / w.maxLife;
        w.sprite.x += w.vx * dt;
        w.sprite.y += w.vy * dt;
        w.sprite.setAlpha((1 - k) * 0.55);
        w.sprite.setScale(0.35 + k * 0.65);
      }
    }

    // Update golden currency burst particles
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.sprite.destroy();
        this.coins.splice(i, 1);
      } else {
        c.vy += c.gravity * dt;
        c.sprite.x += c.vx * dt;
        c.sprite.y += c.vy * dt;
        c.sprite.rotation += c.rotSpeed * dt;
        const fade = c.life > c.maxLife * 0.7 ? 1 - (c.life - c.maxLife * 0.7) / (c.maxLife * 0.3) : 1;
        c.sprite.setAlpha(fade);
      }
    }

    // Update floating wealth popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.text.destroy();
        this.popups.splice(i, 1);
      } else {
        p.text.y += p.vy * dt;
        const fade = p.life > p.maxLife * 0.65 ? 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35) : 1;
        p.text.setAlpha(fade);
      }
    }
  }

  private emitWake(ship: ActiveShip, dt: number): void {
    ship.wakeTimer += dt;
    if (ship.wakeTimer < 0.085) return;
    ship.wakeTimer = 0;

    const sternOffset = ship.direction === 1 ? -58 : 58;
    const sprite = this.add.image(
      ship.sprite.x + sternOffset,
      ship.sprite.y + (Math.random() - 0.5) * 6,
      'wake_dot',
    ).setScale(0.35).setAlpha(0.55).setDepth(5);

    this.wakes.push({
      sprite,
      life: 0,
      maxLife: 0.8,
      vx: -ship.direction * 14,
      vy: (Math.random() - 0.5) * 6,
    });
  }
}

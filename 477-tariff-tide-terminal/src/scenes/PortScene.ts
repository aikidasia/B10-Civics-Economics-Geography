import Phaser from 'phaser';
import { NATION_ORDER, NATIONS } from '../econ/config';
import type { CrashEventPayload, RoutedEventPayload, TradeSimulation } from '../econ/simulation';
import type { NationId } from '../types';

interface BerthVisual {
  nationId: NationId;
  ship: Phaser.GameObjects.Image;
  crane: Phaser.GameObjects.Image;
  beacon: Phaser.GameObjects.Arc;
  berthLabel: Phaser.GameObjects.Text;
  rateLabel: Phaser.GameObjects.Text;
  baseShipX: number;
  baseShipY: number;
  baseCraneX: number;
  baseCraneY: number;
  craneBusy: boolean;
  bobPhase: number;
}

export class PortScene extends Phaser.Scene {
  private sim!: TradeSimulation;
  private onBerthClick?: (nationId: NationId) => void;

  private waterTile!: Phaser.GameObjects.TileSprite;
  private quayDeck!: Phaser.GameObjects.TileSprite;
  private crashOverlay!: Phaser.GameObjects.Rectangle;
  private berths: Record<NationId, BerthVisual> = {} as Record<NationId, BerthVisual>;
  private decorContainers: Phaser.GameObjects.Image[] = [];
  private wakeLines: Phaser.GameObjects.Rectangle[] = [];

  private elapsed = 0;
  private boundResize?: () => void;
  private boundRouted?: (payload: RoutedEventPayload) => void;
  private boundCrash?: (payload: CrashEventPayload) => void;
  private boundConcession?: (nationId: NationId, bonus: number) => void;

  constructor() {
    super({ key: 'PortScene' });
  }

  public setDependencies(sim: TradeSimulation, onBerthClick: (nationId: NationId) => void): void {
    this.sim = sim;
    this.onBerthClick = onBerthClick;
  }

  public preload(): void {
    this.load.image('harbor_water', 'assets/backgrounds/harbor_water.png');
    this.load.image('port_dock_deck', 'assets/backgrounds/port_dock_deck.png');
    this.load.image('ship_aurelia', 'assets/sprites/ship_aurelia.png');
    this.load.image('ship_veridia', 'assets/sprites/ship_veridia.png');
    this.load.image('ship_solaria', 'assets/sprites/ship_solaria.png');
    this.load.image('gantry_crane', 'assets/sprites/gantry_crane.png');
    this.load.image('container_elec', 'assets/sprites/container_elec.png');
    this.load.image('container_agri', 'assets/sprites/container_agri.png');
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Seamless ocean water backdrop
    this.waterTile = this.add.tileSprite(w * 0.5, h * 0.5, w, h, 'harbor_water').setDepth(0);

    // Subtle animated water wake ripples
    this.wakeLines = [];
    for (let i = 0; i < 12; i++) {
      const wake = this.add
        .rectangle(
          Phaser.Math.Between(0, Math.max(100, w)),
          Phaser.Math.Between(Math.round(h * 0.44), Math.round(h * 0.92)),
          Phaser.Math.Between(36, 90),
          2,
          0x7ae2ff,
          0.14
        )
        .setDepth(1);
      this.wakeLines.push(wake);
    }

    // Concrete container terminal quay deck along upper port apron
    this.quayDeck = this.add
      .tileSprite(w * 0.5, h * 0.24, w, Math.max(180, h * 0.44), 'port_dock_deck')
      .setDepth(2);

    // Decorative staged containers on the quay yard
    this.decorContainers = [];
    for (let i = 0; i < 6; i++) {
      const tex = i % 2 === 0 ? 'container_elec' : 'container_agri';
      const c = this.add.image(0, 0, tex).setDepth(3).setAlpha(0.92);
      this.decorContainers.push(c);
    }

    // 3 Partner Nation Berths (Ship + Gantry Crane + Glowing Beacon + In-World Tag)
    this.berths = {} as Record<NationId, BerthVisual>;
    NATION_ORDER.forEach((nationId, idx) => {
      const cfg = NATIONS[nationId];
      const ship = this.add
        .image(0, 0, cfg.shipTexture)
        .setDepth(4)
        .setInteractive({ useHandCursor: true });

      ship.on('pointerdown', () => {
        this.onBerthClick?.(nationId);
      });

      const crane = this.add.image(0, 0, 'gantry_crane').setDepth(6);
      const beacon = this.add.circle(0, 0, 7, cfg.colorInt, 0.95).setDepth(7);

      const berthLabel = this.add
        .text(0, 0, `BERTH ${idx + 1} • ${nationId}`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          color: '#ffffff',
          backgroundColor: 'rgba(7, 17, 28, 0.78)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(8);

      const rateLabel = this.add
        .text(0, 0, `${cfg.baseRate.toFixed(2)} ${nationId}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: cfg.colorHex,
          backgroundColor: 'rgba(7, 17, 28, 0.75)',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(8);

      this.berths[nationId] = {
        nationId,
        ship,
        crane,
        beacon,
        berthLabel,
        rateLabel,
        baseShipX: 0,
        baseShipY: 0,
        baseCraneX: 0,
        baseCraneY: 0,
        craneBusy: false,
        bobPhase: idx * 2.1,
      };
    });

    // Red flash overlay for currency crashes
    this.crashOverlay = this.add
      .rectangle(w * 0.5, h * 0.5, w, h, 0xff3347, 0)
      .setDepth(20);

    // Initial responsive layout
    this.layoutPort(w, h);

    // Subscribe to resize & simulation events cleanly
    this.boundResize = () => {
      this.layoutPort(this.scale.width, this.scale.height);
    };
    this.scale.on('resize', this.boundResize);

    if (this.sim) {
      this.boundRouted = (payload) => this.animateCargoTransfer(payload);
      this.boundCrash = (payload) => this.animateCurrencyCrash(payload);
      this.boundConcession = (nationId, bonus) => this.animateConcession(nationId, bonus);
      this.sim.on('routed', this.boundRouted);
      this.sim.on('crash', this.boundCrash);
      this.sim.on('concession', this.boundConcession);
    }

    this.events.once('shutdown', () => {
      if (this.boundResize) this.scale.off('resize', this.boundResize);
      if (this.sim) {
        if (this.boundRouted) this.sim.off('routed', this.boundRouted);
        if (this.boundCrash) this.sim.off('crash', this.boundCrash);
        if (this.boundConcession) this.sim.off('concession', this.boundConcession);
      }
    });
  }

  private layoutPort(w: number, h: number): void {
    if (!this.waterTile || !this.quayDeck) return;

    this.waterTile.setPosition(w * 0.5, h * 0.5).setSize(w, h);

    const compact = h < 500 || w < 860;
    const quayBottomY = compact ? h * 0.44 : h * 0.45;
    const quayHeight = Math.max(150, quayBottomY + 24);
    this.quayDeck.setPosition(w * 0.5, quayBottomY - quayHeight * 0.5).setSize(w, quayHeight);
    const deckTileScale = quayHeight / 1024;
    this.quayDeck.setTileScale(deckTileScale, deckTileScale);

    this.crashOverlay.setPosition(w * 0.5, h * 0.5).setSize(w, h);

    // Compute 3 evenly spaced berth columns
    const colXs = [w * 0.2, w * 0.5, w * 0.8];
    const shipScale = Phaser.Math.Clamp((w / 3) / 560, 0.34, compact ? 0.52 : 0.68);
    const craneScale = Phaser.Math.Clamp(h / 1950, 0.22, compact ? 0.32 : 0.44);
    const shipY = quayBottomY + (compact ? 42 : 56);
    const craneY = quayBottomY - (compact ? 18 : 26);

    NATION_ORDER.forEach((id, idx) => {
      const b = this.berths[id];
      if (!b) return;
      b.baseShipX = colXs[idx];
      b.baseShipY = shipY;
      b.baseCraneX = colXs[idx];
      b.baseCraneY = craneY;

      b.ship.setPosition(b.baseShipX, b.baseShipY).setScale(shipScale);
      if (!b.craneBusy) {
        b.crane.setPosition(b.baseCraneX, b.baseCraneY);
      }
      b.crane.setScale(craneScale);
      b.beacon.setPosition(b.baseShipX - b.ship.displayWidth * 0.42, quayBottomY - 12);
      b.berthLabel.setPosition(b.baseShipX, quayBottomY - (compact ? 64 : 84));
      b.rateLabel.setPosition(b.baseShipX, shipY + (compact ? 30 : 40));
    });

    // Place staged cargo containers neatly on the quay apron between cranes
    const contScale = Phaser.Math.Clamp(w / 7200, 0.09, 0.16);
    const yardY = quayBottomY - (compact ? 48 : 66);
    const containerXs = [w * 0.08, w * 0.34, w * 0.37, w * 0.63, w * 0.66, w * 0.92];
    this.decorContainers.forEach((c, i) => {
      c.setPosition(containerXs[i] ?? w * 0.5, yardY + (i % 2) * 18).setScale(contScale);
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    // Gentle ocean water drift
    if (this.waterTile) {
      this.waterTile.tilePositionX += 11 * dt;
      this.waterTile.tilePositionY += 3 * dt;
    }

    // Drift subtle wake highlights
    const w = this.scale.width;
    for (const wake of this.wakeLines) {
      wake.x += 18 * dt;
      if (wake.x - wake.width > w) {
        wake.x = -wake.width;
      }
    }

    // Update ships bobbing & live rate labels
    const snap = this.sim?.getSnapshot();
    for (const id of NATION_ORDER) {
      const b = this.berths[id];
      if (!b) continue;
      const bobY = Math.sin(this.elapsed * 1.8 + b.bobPhase) * 2.5;
      const bobAngle = Math.sin(this.elapsed * 1.1 + b.bobPhase) * 0.6;
      b.ship.y = b.baseShipY + bobY;
      b.ship.angle = bobAngle;

      // Subtle idle crane patrol when not transferring
      if (!b.craneBusy) {
        b.crane.x = b.baseCraneX + Math.sin(this.elapsed * 0.55 + b.bobPhase) * 14;
      }

      if (snap) {
        const ns = snap.nations[id];
        const diff = ((ns.rate - ns.baseRate) / ns.baseRate) * 100;
        const sign = diff >= 0 ? '+' : '';
        b.rateLabel.setText(`${ns.rate.toFixed(2)} ${id} (${sign}${diff.toFixed(0)}%)`);
        const pulse = ns.crashFlashTimer > 0 ? 0.4 + Math.abs(Math.sin(this.elapsed * 12)) * 0.6 : 0.9;
        b.beacon.setAlpha(pulse);
      }
    }
  }

  private animateCargoTransfer(payload: RoutedEventPayload): void {
    const { invoice, valuation } = payload;
    const b = this.berths[invoice.nationId];
    if (!b) return;

    b.craneBusy = true;
    const tex = invoice.cargo === 'ELECTRONICS' ? 'container_elec' : 'container_agri';
    const isExport = invoice.direction === 'EXPORT';

    const startY = isExport ? b.baseCraneY - 34 : b.baseShipY;
    const endY = isExport ? b.baseShipY : b.baseCraneY - 34;

    const cargoSprite = this.add
      .image(b.baseCraneX, startY, tex)
      .setDepth(9)
      .setScale(Phaser.Math.Clamp(this.scale.width / 6200, 0.11, 0.18));

    // Slide crane smoothly over ship & transfer container
    this.tweens.add({
      targets: b.crane,
      x: b.baseShipX,
      duration: 240,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: cargoSprite,
          y: endY,
          scaleX: cargoSprite.scaleX * 1.14,
          scaleY: cargoSprite.scaleY * 1.14,
          duration: 380,
          ease: 'Cubic.easeInOut',
          onComplete: () => {
            cargoSprite.destroy();
            b.craneBusy = false;
          },
        });
      },
    });

    // Subtle ship settle bounce
    this.tweens.add({
      targets: b.ship,
      scaleX: b.ship.scaleX * 1.03,
      scaleY: b.ship.scaleY * 1.03,
      yoyo: true,
      duration: 180,
      ease: 'Quad.easeOut',
    });

    // Floating HBD profit/loss popup over berth
    const sign = valuation.netHbd >= 0 ? '+' : '';
    const color = valuation.netHbd >= 0 ? '#2dd4a8' : '#ff6b6b';
    const popup = this.add
      .text(b.baseShipX, b.baseShipY - 26, `${sign}${valuation.netHbd} HBD`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        color,
        stroke: '#040c14',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15);

    this.tweens.add({
      targets: popup,
      y: popup.y - 46,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });
  }

  private animateCurrencyCrash(payload: CrashEventPayload): void {
    // Subtle screen shake + brief crimson alert vignette
    this.cameras.main.shake(320, 0.0055);
    this.crashOverlay.setAlpha(0.24);
    this.tweens.add({
      targets: this.crashOverlay,
      alpha: 0,
      duration: 480,
      ease: 'Quad.easeOut',
    });

    const b = this.berths[payload.nationId];
    if (b) {
      const sign = payload.deltaPct >= 0 ? '+' : '';
      const alertTxt = this.add
        .text(b.baseShipX, b.baseShipY - 12, `FX SHOCK ${sign}${payload.deltaPct}%`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '16px',
          color: '#ff5e6c',
          stroke: '#040c14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);

      this.tweens.add({
        targets: alertTxt,
        y: alertTxt.y - 42,
        alpha: 0,
        duration: 1200,
        ease: 'Sine.easeOut',
        onComplete: () => alertTxt.destroy(),
      });
    }
  }

  private animateConcession(nationId: NationId, bonus: number): void {
    const b = this.berths[nationId];
    if (!b) return;

    const txt = this.add
      .text(b.baseShipX, b.baseShipY - 20, `CONCESSION +${bonus} HBD!`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '17px',
        color: '#4ef5c0',
        stroke: '#040c14',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(16);

    this.tweens.add({
      targets: txt,
      y: txt.y - 48,
      alpha: 0,
      duration: 1300,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}

import Phaser from 'phaser';
import { EconomySim, findLinkId } from '../sim/economy';
import { SoundManager } from '../audio/sound';
import { EconomySnapshot, LinkId, NodeId } from '../types';

interface Vec2 {
  x: number;
  y: number;
}

interface NodeConfig {
  id: NodeId;
  label: string;
  texture: string;
  x: number;
  y: number;
  scale: number;
  accentColor: number;
}

interface FlowToken {
  sprite: Phaser.GameObjects.Image;
  t: number; // 0..1 progress along path
  baseScale: number;
  phase: number;
}

interface BranchCoin {
  sprite: Phaser.GameObjects.Image;
  linkId: LinkId;
  t: number;
  dir: 1 | -1;
  baseScale: number;
}

const WORLD_W = 1280;
const WORLD_H = 720;

const NODE_CONFIGS: NodeConfig[] = [
  {
    id: 'households',
    label: 'HOUSEHOLDS',
    texture: 'node_households',
    x: 240,
    y: 365,
    scale: 0.43,
    accentColor: 0xe05a47,
  },
  {
    id: 'businesses',
    label: 'BUSINESSES',
    texture: 'node_businesses',
    x: 1040,
    y: 365,
    scale: 0.43,
    accentColor: 0x0ea5e9,
  },
  {
    id: 'government',
    label: 'LOCAL GOV',
    texture: 'node_government',
    x: 525,
    y: 315,
    scale: 0.37,
    accentColor: 0x6366f1,
  },
  {
    id: 'banks',
    label: 'BANKS',
    texture: 'node_banks',
    x: 755,
    y: 412,
    scale: 0.37,
    accentColor: 0xf59e0b,
  },
];

function evalQuad(p0: Vec2, p1: Vec2, p2: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function evalQuadTangent(p0: Vec2, p1: Vec2, p2: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
    y: 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y),
  };
}

export class TownScene extends Phaser.Scene {
  private economy!: EconomySim;
  private soundMgr!: SoundManager;

  private bgImage!: Phaser.GameObjects.Image;
  private pipeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private dragGfx!: Phaser.GameObjects.Graphics;

  private nodeSprites: Record<NodeId, Phaser.GameObjects.Image> = {} as Record<
    NodeId,
    Phaser.GameObjects.Image
  >;
  private nodeBaseScales: Record<NodeId, number> = {} as Record<NodeId, number>;
  private nodeValueTexts: Record<NodeId, Phaser.GameObjects.Text> = {} as Record<
    NodeId,
    Phaser.GameObjects.Text
  >;

  private bankCoinStack: Phaser.GameObjects.Image[] = [];
  private vans: FlowToken[] = [];
  private mainCoins: FlowToken[] = [];
  private branchCoins: BranchCoin[] = [];

  private wirePromptBadge!: Phaser.GameObjects.Container;
  private hoverTooltip!: Phaser.GameObjects.Text;

  // Wiring interaction state
  private dragSource: NodeId | null = null;
  private selectedNode: NodeId | null = null;
  private hoverNode: NodeId | null = null;
  private dragWorldPos: Vec2 = { x: 640, y: 360 };
  private isDraggingWire = false;
  private dragStartPos: Vec2 = { x: 0, y: 0 };

  private simTime = 0;
  private paused = false;
  private playing = false;
  private snapshot!: EconomySnapshot;

  // Curved path definitions for outer (physical) and inner (money) loops
  private outerPath!: Phaser.Curves.Path;
  private innerPath!: Phaser.Curves.Path;

  private boundOnResize?: (gameSize: Phaser.Structs.Size) => void;
  private boundOnEconUpdate?: (snap: EconomySnapshot) => void;
  private boundOnLinkChanged?: (ev: { linkId: LinkId; connected: boolean }) => void;
  private boundOnShockChanged?: (ev: { shock: string; active: boolean }) => void;

  constructor() {
    super({ key: 'TownScene' });
  }

  public bindSystems(economy: EconomySim, soundMgr: SoundManager): void {
    this.economy = economy;
    this.soundMgr = soundMgr;
  }

  public setPlaying(active: boolean): void {
    this.playing = active;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public preload(): void {
    this.load.image('town_meadow', 'assets/backgrounds/town_meadow.png');
    this.load.image('node_households', 'assets/sprites/node_households.png');
    this.load.image('node_businesses', 'assets/sprites/node_businesses.png');
    this.load.image('node_banks', 'assets/sprites/node_banks.png');
    this.load.image('node_government', 'assets/sprites/node_government.png');
    this.load.image('market_product', 'assets/sprites/market_product.png');
    this.load.image('market_factor', 'assets/sprites/market_factor.png');
    this.load.image('van_delivery', 'assets/sprites/van_delivery.png');
    this.load.image('coin_gold', 'assets/sprites/coin_gold.png');
  }

  public create(): void {
    // Reset per-run state safely
    this.simTime = 0;
    this.dragSource = null;
    this.selectedNode = null;
    this.hoverNode = null;
    this.isDraggingWire = false;
    this.bankCoinStack = [];
    this.vans = [];
    this.mainCoins = [];
    this.branchCoins = [];
    this.snapshot = this.economy.getSnapshot();

    // 1. Background meadow
    this.bgImage = this.add.image(WORLD_W / 2, WORLD_H / 2, 'town_meadow').setDepth(0);
    // Cover virtual world generously so any aspect ratio sees meadow
    const bgScale = Math.max((WORLD_W * 1.45) / this.bgImage.width, (WORLD_H * 1.45) / this.bgImage.height);
    this.bgImage.setScale(bgScale);

    // 2. Build twin circular flow paths
    this.buildLoopPaths();

    // 3. Graphics layers
    this.pipeGfx = this.add.graphics().setDepth(10);
    this.fxGfx = this.add.graphics().setDepth(14);
    this.dragGfx = this.add.graphics().setDepth(45);

    // 4. Market Junction Kiosks (Top = Factor Market, Bottom = Product Market)
    this.createMarketKiosk(640, 162, 'market_factor', 'FACTOR MARKET', 'Labor ↻  •  Wages ↺', 0x0284c7);
    this.createMarketKiosk(640, 566, 'market_product', 'PRODUCT MARKET', 'Goods ↻  •  Spending ↺', 0xd97706);

    // 5. Four Wireable Town Nodes
    for (const cfg of NODE_CONFIGS) {
      this.createTownNode(cfg);
    }

    // 6. Bank Reserve Pooling Gold Coin Stack (visualizes savings leakage!)
    this.createBankReserveVisual();

    // 7. Animated Delivery Vans (CLOCKWISE on outer loop)
    const vanCount = 5;
    for (let i = 0; i < vanCount; i++) {
      const sprite = this.add
        .image(640, 360, 'van_delivery')
        .setScale(0.21)
        .setDepth(24);
      this.vans.push({
        sprite,
        t: i / vanCount,
        baseScale: 0.21,
        phase: i * 1.3,
      });
    }

    // 8. Animated Gold Coin Pulses (COUNTER-CLOCKWISE on inner loop)
    const coinCount = 8;
    for (let i = 0; i < coinCount; i++) {
      const sprite = this.add
        .image(640, 360, 'coin_gold')
        .setScale(0.115)
        .setDepth(23);
      this.mainCoins.push({
        sprite,
        t: i / coinCount,
        baseScale: 0.115,
        phase: i * 0.9,
      });
    }

    // 9. Branch Conduit Gold Coins (Taxes, Transfers, Savings, Investment Loans)
    const branchIds: LinkId[] = [
      'households-government',
      'businesses-government',
      'households-banks',
      'banks-businesses',
    ];
    for (const linkId of branchIds) {
      for (let k = 0; k < 2; k++) {
        const sprite = this.add
          .image(640, 360, 'coin_gold')
          .setScale(0.095)
          .setDepth(22);
        this.branchCoins.push({
          sprite,
          linkId,
          t: k * 0.5,
          dir: k === 0 ? 1 : -1,
          baseScale: 0.095,
        });
      }
    }

    // 10. Floating "Drag to Wire!" prompt over the initially unwired Banks -> Businesses link
    this.createWirePromptBadge();

    // 11. Hover / Drag Action Tooltip
    this.hoverTooltip = this.add
      .text(640, 360, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '14px',
        color: '#fff9eb',
        backgroundColor: 'rgba(59, 38, 24, 0.92)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5, 1.3)
      .setDepth(60)
      .setVisible(false);

    // 12. Pointer listeners for click-and-drag wiring
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.dragWorldPos = { x: worldPt.x, y: worldPt.y };

      if (this.dragSource && !this.isDraggingWire) {
        const dist = Phaser.Math.Distance.Between(
          this.dragStartPos.x,
          this.dragStartPos.y,
          worldPt.x,
          worldPt.y
        );
        if (dist > 14) {
          this.isDraggingWire = true;
        }
      }

      this.hoverNode = this.findNodeAt(worldPt.x, worldPt.y);
      this.updateHoverTooltip();
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragSource) return;
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const target = this.findNodeAt(worldPt.x, worldPt.y);

      if (this.isDraggingWire) {
        if (target && target !== this.dragSource) {
          this.completeWireAction(this.dragSource, target);
        }
        this.selectedNode = null;
      } else {
        // Tap-to-select fallback (great for touch / mobile)
        if (this.selectedNode && target && target !== this.selectedNode) {
          this.completeWireAction(this.selectedNode, target);
          this.selectedNode = null;
        } else if (target) {
          this.selectedNode = this.selectedNode === target ? null : target;
          if (this.selectedNode) {
            this.soundMgr.playSfx('wireStart', { volume: 0.45 });
          }
        } else {
          this.selectedNode = null;
        }
      }

      this.dragSource = null;
      this.isDraggingWire = false;
      this.updateHoverTooltip();
    });

    // 13. Subscribe to EconomySim events
    this.boundOnEconUpdate = (snap: EconomySnapshot) => {
      this.snapshot = snap;
      this.refreshNodeReadouts();
    };
    this.boundOnLinkChanged = ({ linkId, connected }) => {
      this.spawnLinkBurst(linkId, connected);
    };
    this.boundOnShockChanged = ({ shock, active }) => {
      this.spawnShockPulse(shock, active);
    };

    this.economy.on('update', this.boundOnEconUpdate);
    this.economy.on('linkChanged', this.boundOnLinkChanged);
    this.economy.on('shockChanged', this.boundOnShockChanged);

    // 14. Responsive viewport layout (call immediately + on resize)
    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.updateCameraLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundOnResize);
    this.updateCameraLayout(this.scale.width, this.scale.height);

    // Cleanup on scene shutdown
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.boundOnResize) this.scale.off('resize', this.boundOnResize);
      if (this.boundOnEconUpdate) this.economy.off('update', this.boundOnEconUpdate);
      if (this.boundOnLinkChanged) this.economy.off('linkChanged', this.boundOnLinkChanged);
      if (this.boundOnShockChanged) this.economy.off('shockChanged', this.boundOnShockChanged);
    });

    this.refreshNodeReadouts();
  }

  private buildLoopPaths(): void {
    // Outer loop: Physical Resources (CLOCKWISE: Left -> Top -> Right -> Bottom -> Left)
    this.outerPath = new Phaser.Curves.Path(215, 365);
    this.outerPath.cubicBezierTo(640, 142, 215, 190, 420, 142);
    this.outerPath.cubicBezierTo(1065, 365, 860, 142, 1065, 190);
    this.outerPath.cubicBezierTo(640, 588, 1065, 540, 860, 588);
    this.outerPath.cubicBezierTo(215, 365, 420, 588, 215, 540);

    // Inner loop: Money Pipeline (COUNTER-CLOCKWISE when traversed 1 -> 0, or defined CCW directly)
    // Define directly COUNTER-CLOCKWISE: Left -> Bottom -> Right -> Top -> Left
    this.innerPath = new Phaser.Curves.Path(265, 365);
    this.innerPath.cubicBezierTo(640, 542, 265, 505, 445, 542);
    this.innerPath.cubicBezierTo(1015, 365, 835, 542, 1015, 505);
    this.innerPath.cubicBezierTo(640, 188, 1015, 225, 835, 188);
    this.innerPath.cubicBezierTo(265, 365, 445, 188, 265, 225);
  }

  private createMarketKiosk(
    x: number,
    y: number,
    texture: string,
    title: string,
    subtitle: string,
    badgeColor: number
  ): void {
    const sprite = this.add.image(x, y, texture).setScale(0.37).setDepth(26);
    // Subtle idle float shadow
    const shadow = this.add
      .ellipse(x, y + 36, 86, 30, 0x2c1b0e, 0.22)
      .setDepth(18);
    void shadow;
    void sprite;

    const pillY = y < 360 ? y - 46 : y + 48;
    const container = this.add.container(x, pillY).setDepth(32);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff9eb, 0.94);
    bg.lineStyle(2.2, 0x3b2618, 1);
    bg.fillRoundedRect(-96, -20, 192, 40, 11);
    bg.strokeRoundedRect(-96, -20, 192, 40, 11);
    bg.fillStyle(badgeColor, 1);
    bg.fillCircle(-82, -7, 4.5);

    const t1 = this.add
      .text(4, -8, title, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '13.5px',
        color: '#3b2618',
      })
      .setOrigin(0.5, 0.5);

    const t2 = this.add
      .text(0, 9, subtitle, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '11px',
        color: '#6e4e37',
      })
      .setOrigin(0.5, 0.5);

    container.add([bg, t1, t2]);
  }

  private createTownNode(cfg: NodeConfig): void {
    // Ground contact shadow
    this.add.ellipse(cfg.x, cfg.y + 46, 150, 56, 0x2a1a0d, 0.22).setDepth(18);

    const sprite = this.add
      .image(cfg.x, cfg.y, cfg.texture)
      .setScale(cfg.scale)
      .setDepth(28)
      .setInteractive({ useHandCursor: true });

    this.nodeSprites[cfg.id] = sprite;
    this.nodeBaseScales[cfg.id] = cfg.scale;

    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.playing) return;
      this.soundMgr.unlockAndStartBgm();
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.dragSource = cfg.id;
      this.dragStartPos = { x: worldPt.x, y: worldPt.y };
      this.dragWorldPos = { x: worldPt.x, y: worldPt.y };
      this.isDraggingWire = false;
      this.soundMgr.playSfx('wireStart', { volume: 0.45 });

      // Tactile bounce
      this.tweens.add({
        targets: sprite,
        scale: cfg.scale * 1.09,
        duration: 90,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    });

    // Diegetic wooden-framed nameplate below building
    const labelY = cfg.y + 74;
    const plate = this.add.container(cfg.x, labelY).setDepth(35);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff9eb, 0.96);
    bg.lineStyle(2.4, 0x3b2618, 1);
    bg.fillRoundedRect(-74, -20, 148, 40, 12);
    bg.strokeRoundedRect(-74, -20, 148, 40, 12);
    bg.fillStyle(cfg.accentColor, 1);
    bg.fillRoundedRect(-74, -20, 8, 40, { tl: 10, bl: 10, tr: 0, br: 0 });

    const nameTxt = this.add
      .text(4, -8, cfg.label, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '13.5px',
        color: '#3b2618',
      })
      .setOrigin(0.5, 0.5);

    const valTxt = this.add
      .text(4, 9, '$0', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12.5px',
        color: '#5a3d27',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5);

    this.nodeValueTexts[cfg.id] = valTxt;
    plate.add([bg, nameTxt, valTxt]);
  }

  private createBankReserveVisual(): void {
    const bankCfg = this.getNodeConfig('banks');
    // Up to 10 gleaming stacked coins beside the Bank that scale in as savings pool!
    const offsets: Vec2[] = [
      { x: 54, y: 24 },
      { x: 54, y: 14 },
      { x: 54, y: 4 },
      { x: 54, y: -6 },
      { x: 70, y: 28 },
      { x: 70, y: 18 },
      { x: 70, y: 8 },
      { x: 70, y: -2 },
      { x: 62, y: 34 },
      { x: 62, y: 24 },
    ];
    for (let i = 0; i < offsets.length; i++) {
      const coin = this.add
        .image(bankCfg.x + offsets[i].x, bankCfg.y + offsets[i].y, 'coin_gold')
        .setScale(0.085)
        .setDepth(30 + i * 0.1)
        .setVisible(false);
      this.bankCoinStack.push(coin);
    }
  }

  private createWirePromptBadge(): void {
    const banks = this.getNodeConfig('banks');
    const biz = this.getNodeConfig('businesses');
    const mx = (banks.x + biz.x) * 0.5;
    const my = (banks.y + biz.y) * 0.5 + 34;

    const container = this.add.container(mx, my).setDepth(36);
    const bg = this.add.graphics();
    bg.fillStyle(0x3b2618, 0.92);
    bg.lineStyle(2, 0xfbbf24, 1);
    bg.fillRoundedRect(-78, -15, 156, 30, 15);
    bg.strokeRoundedRect(-78, -15, 156, 30, 15);

    const txt = this.add
      .text(0, 0, '⚡ Drag to Wire Loans', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12px',
        color: '#fef3c7',
      })
      .setOrigin(0.5, 0.5);

    container.add([bg, txt]);
    this.wirePromptBadge = container;
  }

  private getNodeConfig(id: NodeId): NodeConfig {
    return NODE_CONFIGS.find((c) => c.id === id)!;
  }

  private findNodeAt(x: number, y: number): NodeId | null {
    for (const cfg of NODE_CONFIGS) {
      const dist = Phaser.Math.Distance.Between(x, y, cfg.x, cfg.y);
      if (dist <= 92) return cfg.id;
    }
    return null;
  }

  private completeWireAction(from: NodeId, to: NodeId): void {
    const res = this.economy.toggleLinkByNodes(from, to);
    if (!res.changed) return;

    if (res.connected) {
      this.soundMgr.playSfx('wireConnect', { volume: 0.72 });
    } else {
      this.soundMgr.playSfx('wireDisconnect', { volume: 0.6 });
    }

    // Bounce both connected buildings
    for (const id of [from, to]) {
      const sp = this.nodeSprites[id];
      const base = this.nodeBaseScales[id];
      this.tweens.add({
        targets: sp,
        scale: base * 1.12,
        duration: 130,
        yoyo: true,
        ease: 'Back.easeOut',
      });
    }
  }

  private spawnLinkBurst(linkId: LinkId, connected: boolean): void {
    const pts = this.getBranchControlPoints(linkId);
    const mid = pts ? evalQuad(pts.p0, pts.cp, pts.p2, 0.5) : { x: 640, y: 360 };
    const color = connected ? '#34d399' : '#f59e0b';
    const label = connected ? '⚡ WIRED!' : '✖ UNWIRED';

    const txt = this.add
      .text(mid.x, mid.y - 10, label, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '18px',
        color,
        stroke: '#3b2618',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(55);

    this.tweens.add({
      targets: txt,
      y: mid.y - 54,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private spawnShockPulse(shock: string, active: boolean): void {
    if (!active) return;
    let targetNode: NodeId = 'households';
    let label = '+SPENDING!';
    let color = '#34d399';

    if (shock === 'taxCut') {
      targetNode = 'households';
      label = 'TAX CUT! +SPENDING';
      color = '#34d399';
    } else if (shock === 'highSavings') {
      targetNode = 'banks';
      label = 'SAVINGS POOLING!';
      color = '#fbbf24';
    } else if (shock === 'investment') {
      targetNode = 'businesses';
      label = '+CAPITAL INVESTED!';
      color = '#34d399';
    } else if (shock === 'govSpending') {
      targetNode = 'government';
      label = '+PUBLIC TRANSFERS!';
      color = '#60a5fa';
    }

    const cfg = this.getNodeConfig(targetNode);
    const txt = this.add
      .text(cfg.x, cfg.y - 68, label, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '19px',
        color,
        stroke: '#3b2618',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(58);

    this.tweens.add({
      targets: txt,
      y: cfg.y - 122,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private updateHoverTooltip(): void {
    const activeSource = this.isDraggingWire ? this.dragSource : this.selectedNode;
    if (activeSource && this.hoverNode && this.hoverNode !== activeSource) {
      const linkId = findLinkId(activeSource, this.hoverNode);
      if (linkId) {
        const connected = this.economy.isLinked(linkId);
        const targetCfg = this.getNodeConfig(this.hoverNode);
        this.hoverTooltip
          .setPosition(targetCfg.x, targetCfg.y - 60)
          .setText(connected ? 'Release to Disconnect Pipe' : 'Release to Wire Pipe!')
          .setVisible(true);
        return;
      }
    }
    this.hoverTooltip.setVisible(false);
  }

  private refreshNodeReadouts(): void {
    if (!this.nodeValueTexts.households) return;
    this.nodeValueTexts.households.setText(`$${this.snapshot.householdIncome.toLocaleString()}/yr`);
    this.nodeValueTexts.businesses.setText(`$${this.snapshot.businessRevenue.toLocaleString()}/yr`);
    this.nodeValueTexts.banks.setText(`$${this.snapshot.bankReserves.toLocaleString()} vault`);
    const gb = this.snapshot.govBudget;
    this.nodeValueTexts.government.setText(`${gb >= 0 ? '+' : '-'}$${Math.abs(gb)}`);
  }

  private getBranchControlPoints(
    linkId: LinkId
  ): { p0: Vec2; cp: Vec2; p2: Vec2 } | null {
    const hh = this.getNodeConfig('households');
    const biz = this.getNodeConfig('businesses');
    const gov = this.getNodeConfig('government');
    const bank = this.getNodeConfig('banks');

    switch (linkId) {
      case 'households-government':
        return {
          p0: { x: hh.x + 48, y: hh.y - 24 },
          cp: { x: 375, y: 292 },
          p2: { x: gov.x - 44, y: gov.y + 4 },
        };
      case 'businesses-government':
        return {
          p0: { x: gov.x + 48, y: gov.y - 6 },
          cp: { x: 785, y: 276 },
          p2: { x: biz.x - 48, y: biz.y - 24 },
        };
      case 'households-banks':
        return {
          p0: { x: hh.x + 48, y: hh.y + 24 },
          cp: { x: 495, y: 452 },
          p2: { x: bank.x - 48, y: bank.y + 8 },
        };
      case 'banks-businesses':
        return {
          p0: { x: bank.x + 48, y: bank.y - 4 },
          cp: { x: 910, y: 432 },
          p2: { x: biz.x - 48, y: biz.y + 24 },
        };
      default:
        return null;
    }
  }

  private updateCameraLayout(width: number, height: number): void {
    const cam = this.cameras.main;
    if (!cam) return;

    // Fit the 1280x720 virtual town nicely inside any viewport (desktop, editor pane, landscape phone)
    // Reserve modest vertical breathing room for top/bottom HTML HUD bars
    const scaleX = width / WORLD_W;
    const scaleY = height / WORLD_H;
    const isShortMobile = height < 460;
    const zoom = Math.min(scaleX, scaleY) * (isShortMobile ? 0.76 : 0.81);

    cam.setZoom(Math.max(0.32, zoom));
    cam.centerOn(WORLD_W / 2, WORLD_H / 2 + (isShortMobile ? -14 : 4));
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;
    this.economy.step(dt);
    this.snapshot = this.economy.getSnapshot();
    this.simTime += dt;
    this.animateTown(dt);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  private animateTown(dt: number): void {
    const snap = this.snapshot;
    const vel = snap.moneyVelocity;
    const coreWired = snap.links['households-businesses'];
    const isExpanding =
      snap.gdpTrend === 'expanding' ||
      snap.shocks.taxCut ||
      snap.shocks.investment;
    const isStagnating = snap.shocks.highSavings && !isExpanding;

    // 1. Draw pipelines & glowing pulses
    this.drawPipelines(snap, isExpanding, isStagnating);

    // 2. Animate Delivery Vans (CLOCKWISE along outerPath)
    const vanSpeed = coreWired ? 0.085 * vel : 0.012;
    const pt = new Phaser.Math.Vector2();
    const tan = new Phaser.Math.Vector2();
    for (const v of this.vans) {
      v.t = (v.t + vanSpeed * dt) % 1;
      this.outerPath.getPoint(v.t, pt);
      this.outerPath.getTangent(v.t, tan);

      const bob = Math.sin(this.simTime * 11 + v.phase) * 1.8;
      v.sprite.setPosition(pt.x, pt.y + bob);
      v.sprite.setFlipX(tan.x < 0);
      v.sprite.setAlpha(coreWired ? 1 : 0.35);
      v.sprite.setVisible(true);
    }

    // 3. Animate Gold Coin Pulses (COUNTER-CLOCKWISE along innerPath)
    const coinSpeed = coreWired ? 0.115 * vel : 0.014;
    for (const c of this.mainCoins) {
      c.t = (c.t + coinSpeed * dt) % 1;
      this.innerPath.getPoint(c.t, pt);
      const pulse = 1 + Math.sin(this.simTime * 7 + c.phase) * 0.12;
      c.sprite.setPosition(pt.x, pt.y);
      c.sprite.setScale(c.baseScale * pulse * (isExpanding ? 1.15 : 1));
      c.sprite.setAlpha(coreWired ? (isStagnating ? 0.65 : 1) : 0.25);
    }

    // 4. Animate Branch Conduit Coins
    for (const bc of this.branchCoins) {
      const active = snap.links[bc.linkId];
      bc.sprite.setVisible(active);
      if (!active) continue;

      const pts = this.getBranchControlPoints(bc.linkId);
      if (!pts) continue;

      let speed = 0.26 * vel;
      if (bc.linkId === 'households-banks' && snap.shocks.highSavings) {
        speed = 0.48; // Heavy savings rushing into Bank!
      } else if (bc.linkId === 'banks-businesses' && snap.shocks.investment) {
        speed = 0.52; // Capital surging into Businesses!
      }

      bc.t = (bc.t + speed * dt) % 1;
      const u = bc.dir === 1 ? bc.t : 1 - bc.t;
      const pos = evalQuad(pts.p0, pts.cp, pts.p2, u);
      bc.sprite.setPosition(pos.x, pos.y);
      const scaleBoost =
        (bc.linkId === 'households-banks' && snap.shocks.highSavings) ||
        (bc.linkId === 'banks-businesses' && snap.shocks.investment)
          ? 1.25
          : 1.0;
      bc.sprite.setScale(bc.baseScale * scaleBoost);
    }

    // 5. Update Bank Reserve Gold Coin Pooling Visual
    const visibleCoins = Math.min(
      this.bankCoinStack.length,
      Math.max(1, Math.floor((snap.bankReserves - 70) / 36))
    );
    for (let i = 0; i < this.bankCoinStack.length; i++) {
      const coin = this.bankCoinStack[i];
      coin.setVisible(i < visibleCoins);
      if (i < visibleCoins && snap.shocks.highSavings) {
        const shimmer = 1 + Math.sin(this.simTime * 6 + i) * 0.08;
        coin.setScale(0.09 * shimmer);
      } else {
        coin.setScale(0.085);
      }
    }

    // 6. Floating "Drag to Wire Loans" prompt visibility & gentle bob
    const showPrompt = !snap.links['banks-businesses'] && this.playing;
    this.wirePromptBadge.setVisible(showPrompt);
    if (showPrompt) {
      this.wirePromptBadge.y = 422 + Math.sin(this.simTime * 4) * 5;
    }

    // 7. Gentle hover highlight on nodes
    for (const cfg of NODE_CONFIGS) {
      const sp = this.nodeSprites[cfg.id];
      const isFocused =
        this.hoverNode === cfg.id ||
        this.selectedNode === cfg.id ||
        this.dragSource === cfg.id;
      const targetScale = cfg.scale * (isFocused ? 1.06 : 1.0);
      sp.setScale(Phaser.Math.Linear(sp.scale, targetScale, 0.18));
    }

    // 8. Draw live drag-wire preview & socket rings
    this.drawWiringOverlay();
  }

  private drawPipelines(
    snap: EconomySnapshot,
    isExpanding: boolean,
    isStagnating: boolean
  ): void {
    const g = this.pipeGfx;
    const fx = this.fxGfx;
    g.clear();
    fx.clear();

    const coreWired = snap.links['households-businesses'];
    const pulseAlpha = 0.24 + 0.16 * Math.sin(this.simTime * (isExpanding ? 7.5 : 3.5));

    // Pipeline colors react visibly to economic state!
    const resourceCore = !coreWired
      ? 0x7c7870
      : isExpanding
        ? 0x34d399
        : isStagnating
          ? 0x6495a8
          : 0x38bdf8;
    const moneyCore = !coreWired
      ? 0x7c7870
      : isExpanding
        ? 0x22c55e
        : isStagnating
          ? 0xb88940
          : 0xfbbf24;

    // --- OUTER PHYSICAL RESOURCES LOOP (CLOCKWISE) ---
    const outerPts = this.outerPath.getPoints(72);
    this.strokePolyline(g, outerPts, 0x3b2618, 17, coreWired ? 0.55 : 0.28);
    if (coreWired) {
      this.strokePolyline(g, outerPts, resourceCore, isExpanding ? 26 : 21, pulseAlpha);
    }
    this.strokePolyline(g, outerPts, resourceCore, 11, coreWired ? 0.92 : 0.35);
    if (coreWired) {
      this.strokePolyline(g, outerPts, 0xffffff, 3.2, 0.45);
      this.drawLoopChevrons(fx, this.outerPath, 16, 1, 0xe0f2fe, this.simTime * 0.08 * snap.moneyVelocity);
    }

    // --- INNER MONEY LOOP (COUNTER-CLOCKWISE) ---
    const innerPts = this.innerPath.getPoints(68);
    this.strokePolyline(g, innerPts, 0x3b2618, 15, coreWired ? 0.55 : 0.28);
    if (coreWired) {
      this.strokePolyline(g, innerPts, moneyCore, isExpanding ? 25 : 20, pulseAlpha + 0.06);
    }
    this.strokePolyline(g, innerPts, moneyCore, 9.5, coreWired ? 0.94 : 0.35);
    if (coreWired) {
      this.strokePolyline(g, innerPts, 0xfffbeb, 2.8, 0.55);
      this.drawLoopChevrons(fx, this.innerPath, 14, 1, 0xfffbeb, this.simTime * 0.1 * snap.moneyVelocity);
    }

    // --- BRANCH CONDUITS ---
    const branchIds: LinkId[] = [
      'households-government',
      'businesses-government',
      'households-banks',
      'banks-businesses',
    ];
    for (const id of branchIds) {
      const pts = this.getBranchControlPoints(id);
      if (!pts) continue;
      const connected = snap.links[id];

      if (connected) {
        let color = isExpanding ? 0x34d399 : 0xfbbf24;
        if (id === 'households-banks' && snap.shocks.highSavings) {
          color = 0xf59e0b; // Intense gold leakage into Banks
        } else if (id === 'banks-businesses' && snap.shocks.investment) {
          color = 0x10b981; // Bright green investment injection
        } else if (
          (id === 'households-government' || id === 'businesses-government') &&
          snap.shocks.govSpending
        ) {
          color = 0x60a5fa; // Bright civic blue spending pulse
        }

        const sampled = this.sampleQuad(pts.p0, pts.cp, pts.p2, 24);
        this.strokePolyline(g, sampled, 0x3b2618, 12, 0.52);
        this.strokePolyline(g, sampled, color, 17, pulseAlpha + 0.05);
        this.strokePolyline(g, sampled, color, 7, 0.94);
        this.strokePolyline(g, sampled, 0xfffbeb, 2.2, 0.45);
      } else {
        // Unwired dashed glowing guide so players immediately see what can be wired
        this.drawDashedQuad(g, pts.p0, pts.cp, pts.p2, 0xfbbf24, 0.72);
      }
    }

    // --- BANK RESERVE GOLDEN AURA when savings pool ---
    if (snap.bankReserves > 200 || snap.shocks.highSavings) {
      const bank = this.getNodeConfig('banks');
      const intensity = Phaser.Math.Clamp((snap.bankReserves - 160) / 260, 0.18, 0.65);
      const r = 74 + Math.sin(this.simTime * 4.5) * 6;
      fx.fillStyle(0xfbbf24, intensity * 0.42);
      fx.fillEllipse(bank.x, bank.y + 34, r * 2.2, r * 0.95);
      fx.lineStyle(3, 0xf59e0b, intensity);
      fx.strokeEllipse(bank.x, bank.y + 34, r * 2.2, r * 0.95);
    }
  }

  private drawWiringOverlay(): void {
    const g = this.dragGfx;
    g.clear();

    const activeSource = this.isDraggingWire ? this.dragSource : this.selectedNode;
    if (!activeSource) return;

    const srcCfg = this.getNodeConfig(activeSource);

    // Highlight source node socket
    g.lineStyle(4, 0x34d399, 0.95);
    g.strokeEllipse(srcCfg.x, srcCfg.y + 40, 146, 56);

    // Highlight valid partner nodes with pulsing brass rings
    const pulse = 0.65 + 0.35 * Math.sin(this.simTime * 8);
    for (const cfg of NODE_CONFIGS) {
      if (cfg.id === activeSource) continue;
      const linkId = findLinkId(activeSource, cfg.id);
      if (!linkId) continue;
      const isHovered = this.hoverNode === cfg.id;
      const connected = this.economy.isLinked(linkId);
      const ringColor = isHovered ? (connected ? 0xf59e0b : 0x34d399) : 0xfef08a;
      g.lineStyle(isHovered ? 5 : 3.2, ringColor, isHovered ? 1 : pulse);
      g.strokeEllipse(cfg.x, cfg.y + 40, isHovered ? 162 : 148, isHovered ? 64 : 56);
    }

    // Draw live dragged conduit beam
    if (this.isDraggingWire) {
      const target = this.hoverNode && this.hoverNode !== activeSource
        ? this.getNodeConfig(this.hoverNode)
        : this.dragWorldPos;

      const midX = (srcCfg.x + target.x) * 0.5;
      const midY = (srcCfg.y + target.y) * 0.5 - 32;
      const pts = this.sampleQuad(
        { x: srcCfg.x, y: srcCfg.y },
        { x: midX, y: midY },
        { x: target.x, y: target.y },
        22
      );
      this.strokePolyline(g, pts, 0x3b2618, 12, 0.6);
      this.strokePolyline(g, pts, 0x34d399, 7, 0.95);
      this.strokePolyline(g, pts, 0xffffff, 2.5, 0.7);

      g.fillStyle(0x34d399, 1);
      g.fillCircle(target.x, target.y, 9);
      g.lineStyle(2.5, 0x3b2618, 1);
      g.strokeCircle(target.x, target.y, 9);
    }
  }

  private strokePolyline(
    g: Phaser.GameObjects.Graphics,
    pts: Vec2[],
    color: number,
    width: number,
    alpha: number
  ): void {
    if (pts.length < 2) return;
    g.lineStyle(width, color, alpha);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i].x, pts[i].y);
    }
    g.strokePath();
  }

  private sampleQuad(p0: Vec2, cp: Vec2, p2: Vec2, steps: number): Vec2[] {
    const out: Vec2[] = [];
    for (let i = 0; i <= steps; i++) {
      out.push(evalQuad(p0, cp, p2, i / steps));
    }
    return out;
  }

  private drawDashedQuad(
    g: Phaser.GameObjects.Graphics,
    p0: Vec2,
    cp: Vec2,
    p2: Vec2,
    color: number,
    alpha: number
  ): void {
    const dashes = 10;
    const offset = (this.simTime * 0.35) % (1 / dashes);
    g.lineStyle(5, color, alpha);
    for (let i = 0; i < dashes; i++) {
      const t0 = Math.min(1, i / dashes + offset);
      const t1 = Math.min(1, t0 + 0.048);
      if (t1 <= t0) continue;
      const a = evalQuad(p0, cp, p2, t0);
      const b = evalQuad(p0, cp, p2, t1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();
    }
    // Subtle tangent check unused suppressor
    void evalQuadTangent;
  }

  private drawLoopChevrons(
    g: Phaser.GameObjects.Graphics,
    path: Phaser.Curves.Path,
    count: number,
    dir: 1 | -1,
    color: number,
    phaseOffset: number
  ): void {
    const pt = new Phaser.Math.Vector2();
    const tan = new Phaser.Math.Vector2();
    g.lineStyle(2.4, color, 0.85);
    for (let i = 0; i < count; i++) {
      const u = ((i / count + phaseOffset * dir) % 1 + 1) % 1;
      path.getPoint(u, pt);
      path.getTangent(u, tan);
      const angle = Math.atan2(tan.y * dir, tan.x * dir);
      const size = 5.5;
      const x1 = pt.x - Math.cos(angle - 0.65) * size;
      const y1 = pt.y - Math.sin(angle - 0.65) * size;
      const x2 = pt.x - Math.cos(angle + 0.65) * size;
      const y2 = pt.y - Math.sin(angle + 0.65) * size;

      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(pt.x, pt.y);
      g.lineTo(x2, y2);
      g.strokePath();
    }
  }
}

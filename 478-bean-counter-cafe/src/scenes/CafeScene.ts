import Phaser from 'phaser';
import { CafeAudio } from '../audio';
import { EconomyEngine } from '../economy';
import { STAFF_LEVELS, SaleEvent } from '../types';

type CustomerType = 'reader' | 'commuter' | 'student';
type PatronState = 'entering' | 'browsing' | 'queuing' | 'seated' | 'leaving';

interface AnimMeta {
  origin: [number, number];
  cycleSeconds?: number;
  strideHeights?: number;
  frameHeight?: number;
}

interface Patron {
  sprite: Phaser.GameObjects.Sprite;
  kind: CustomerType;
  state: PatronState;
  targetX: number;
  targetY: number;
  timer: number;
  speed: number;
  seatIndex: number;
  currentAnim: string;
}

const WORLD_W = 2048;
const WORLD_H = 1024;

// Key isometric coordinates in 2048x1024 cafe_room space
const DOOR_POS = { x: 255, y: 715 };
const COUNTER_POS = { x: 1185, y: 555 };
const BARISTA_1_POS = { x: 1280, y: 505 };
const BARISTA_2_POS = { x: 1110, y: 440 };
const BROWSE_SPOTS = [
  { x: 545, y: 525 },
  { x: 760, y: 410 },
  { x: 965, y: 345 },
];
const QUEUE_SPOTS = [
  { x: 1035, y: 635 },
  { x: 960, y: 675 },
  { x: 890, y: 715 },
];
const TABLE_SPOTS = [
  { x: 645, y: 615, seatX: 590, seatY: 612 },
  { x: 840, y: 745, seatX: 785, seatY: 742 },
  { x: 1125, y: 805, seatX: 1070, seatY: 802 },
  { x: 845, y: 525, seatX: 790, seatY: 522 },
];

export class CafeScene extends Phaser.Scene {
  private economy!: EconomyEngine;
  private audio!: CafeAudio;
  private uiGraphTick!: (dt: number) => void;

  private sceneReady = false;
  private espressoCounter!: Phaser.GameObjects.Sprite;
  private barista1!: Phaser.GameObjects.Sprite;
  private barista2!: Phaser.GameObjects.Sprite;
  private brokenHint!: Phaser.GameObjects.Text;
  private patrons: Patron[] = [];
  private seatOccupied: boolean[] = [false, false, false, false];
  private animMeta: Record<string, AnimMeta> = {};
  private hasPackAnim: Record<string, boolean> = {};

  private steamTimer = 0;
  private smokeTimer = 0;
  private patronSpawnTimer = 0;
  private resizeHandler?: () => void;

  constructor() {
    super('CafeScene');
  }

  public bindSystems(economy: EconomyEngine, audio: CafeAudio, uiGraphTick: (dt: number) => void): void {
    this.economy = economy;
    this.audio = audio;
    this.uiGraphTick = uiGraphTick;
  }

  public preload(): void {
    this.load.image('cafe_room', 'assets/backgrounds/cafe_room.png');
    this.load.spritesheet('espresso_counter', 'assets/sprites/espresso_counter_2x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.image('bookshelf', 'assets/sprites/bookshelf.png');
    this.load.image('cafe_table', 'assets/sprites/cafe_table.png');

    // Static fallback sprites
    this.load.image('barista_static', 'assets/barista_idle.png');
    this.load.image('reader_static', 'assets/reader_idle.png');
    this.load.image('commuter_static', 'assets/commuter_idle.png');
    this.load.image('student_static', 'assets/student_idle.png');

    // Load animated frame packs (each pack.json registers frames + animation.json)
    const animNames = [
      'barista_idle',
      'barista_serve',
      'reader_idle',
      'reader_walk',
      'commuter_idle',
      'commuter_walk',
      'student_idle',
      'student_walk',
    ];
    for (const anim of animNames) {
      this.load.pack(`${anim}_pack`, `assets/${anim}/pack.json`);
    }
  }

  public create(): void {
    this.sceneReady = false;
    this.patrons = [];
    this.seatOccupied = TABLE_SPOTS.map(() => false);
    this.steamTimer = 0;
    this.smokeTimer = 0;
    this.patronSpawnTimer = 0;

    this.parseAnimationMeta();
    this.createParticleTextures();

    // Background cafe room
    const room = this.add.image(WORLD_W / 2, WORLD_H / 2, 'cafe_room');
    room.setDepth(0);

    // Cozy bistro cafe tables arranged across the sunlit hardwood floor
    for (const t of TABLE_SPOTS) {
      const tbl = this.add.image(t.x, t.y, 'cafe_table');
      tbl.setOrigin(0.5, 0.82);
      tbl.setScale(0.64);
      tbl.setDepth(t.y);
    }

    // Interactive Espresso Counter (Frame 0 = working, Frame 1 = broken)
    this.espressoCounter = this.add.sprite(COUNTER_POS.x, COUNTER_POS.y, 'espresso_counter', 0);
    this.espressoCounter.setOrigin(0.5, 0.78);
    this.espressoCounter.setScale(0.76);
    this.espressoCounter.setDepth(COUNTER_POS.y + 8);
    this.espressoCounter.setInteractive({ useHandCursor: true });
    this.espressoCounter.on('pointerdown', () => {
      if (this.economy?.state.breakdown.active) {
        this.audio?.playSfx('click');
        const banner = document.getElementById('breakdown-banner');
        banner?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    // Floating "OUT OF ORDER" tap prompt above machine when broken
    this.brokenHint = this.add.text(COUNTER_POS.x, COUNTER_POS.y - 155, '⚠ BROKEN — REPAIR!', {
      fontFamily: 'VarelaRound, sans-serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#c43c35',
      padding: { x: 12, y: 6 },
    });
    this.brokenHint.setOrigin(0.5, 0.5);
    this.brokenHint.setDepth(2000);
    this.brokenHint.setVisible(false);

    // Baristas behind the counter
    this.barista1 = this.createCharSprite(BARISTA_1_POS.x, BARISTA_1_POS.y, 'barista_idle', 'barista_static');
    this.barista1.setDepth(BARISTA_1_POS.y);

    this.barista2 = this.createCharSprite(BARISTA_2_POS.x, BARISTA_2_POS.y, 'barista_idle', 'barista_static');
    this.barista2.setDepth(BARISTA_2_POS.y);
    this.barista2.setVisible(false);

    // Seed 3 lively patrons so the title screen & opening moment feel warm and alive immediately
    this.spawnPatron('reader', 0);
    this.spawnPatron('student', 1);
    this.spawnPatron('commuter', -1);

    // Bind economy visual/audio hooks
    this.bindEconomyEvents();
    this.sceneReady = true;

    // Responsive camera framing
    this.updateCameraLayout();
    this.resizeHandler = () => this.updateCameraLayout();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.sceneReady = false;
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
    });
  }

  private parseAnimationMeta(): void {
    const animNames = [
      'barista_idle',
      'barista_serve',
      'reader_idle',
      'reader_walk',
      'commuter_idle',
      'commuter_walk',
      'student_idle',
      'student_walk',
    ];
    for (const name of animNames) {
      const exists = this.anims.exists(name) && this.textures.exists(`${name}__f000`);
      this.hasPackAnim[name] = exists;
      const json = this.cache.json.get(`${name}__anims`) as Record<string, unknown> | undefined;
      const origin = Array.isArray(json?.origin) && json.origin.length === 2
        ? [Number(json.origin[0]), Number(json.origin[1])] as [number, number]
        : [0.5, 0.96] as [number, number];
      const texSize = Array.isArray(json?.textureSize) ? json.textureSize : undefined;
      this.animMeta[name] = {
        origin,
        cycleSeconds: typeof json?.cycleSeconds === 'number' ? json.cycleSeconds : undefined,
        strideHeights: typeof json?.strideHeights === 'number' ? json.strideHeights : undefined,
        frameHeight: texSize && typeof texSize[1] === 'number' ? Number(texSize[1]) : 116,
      };
    }
  }

  private createCharSprite(x: number, y: number, animName: string, fallbackKey: string): Phaser.GameObjects.Sprite {
    const usePack = this.hasPackAnim[animName];
    const texKey = usePack ? `${animName}__f000` : fallbackKey;
    const sprite = this.add.sprite(x, y, texKey);
    const meta = this.animMeta[animName];
    // Our 2048x1024 isometric cafe room uses ~1.45x world scale for characters so they match tables/bookshelves
    sprite.setScale(1.45);
    if (usePack && meta) {
      sprite.setOrigin(meta.origin[0], meta.origin[1]);
      sprite.play(animName);
    } else {
      sprite.setOrigin(0.5, 0.96);
    }
    return sprite;
  }

  private playCharAnim(sprite: Phaser.GameObjects.Sprite, animName: string, moveSpeed = 0): void {
    if (!this.hasPackAnim[animName]) return;
    if (sprite.anims.currentAnim?.key !== animName) {
      const meta = this.animMeta[animName];
      if (meta) sprite.setOrigin(meta.origin[0], meta.origin[1]);
      sprite.play(animName);
    }
    // Sync gait timeScale if walking
    const meta = this.animMeta[animName];
    if (moveSpeed > 0 && meta?.cycleSeconds) {
      const stride = meta.strideHeights ?? 0.9;
      const onScreenH = 116 * sprite.scaleY;
      const rate = (moveSpeed * meta.cycleSeconds) / (stride * onScreenH);
      sprite.anims.timeScale = Math.max(0.6, Math.min(2.0, rate));
    } else {
      sprite.anims.timeScale = 1;
    }
  }

  private createParticleTextures(): void {
    if (!this.textures.exists('soft_puff')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(16, 16, 14);
      g.generateTexture('soft_puff', 32, 32);
      g.destroy();
    }
  }

  private bindEconomyEvents(): void {
    if (!this.economy) return;

    this.economy.on('sale', (sale: SaleEvent) => {
      if (!this.sceneReady) return;
      if (this.audio) {
        this.audio.playSfx('cash', 0.42);
        if (Math.random() < 0.45) this.audio.playSfx('pour', 0.32);
      }
      this.spawnSalePopup(sale);
      // Briefly animate barista serving
      if (this.hasPackAnim['barista_serve']) {
        this.playCharAnim(this.barista1, 'barista_serve');
        this.time.delayedCall(650, () => {
          if (this.barista1?.active) this.playCharAnim(this.barista1, 'barista_idle');
        });
      }
    });

    this.economy.on('customerTurnedAway', (reason) => {
      if (!this.sceneReady) return;
      if (reason === 'broken') {
        this.spawnFloatingText(COUNTER_POS.x - 165, COUNTER_POS.y - 35, 'No coffee! :(', '#c43c35');
      }
    });

    this.economy.on('breakdownStarted', () => {
      this.audio?.playSfx('breakdown', 0.65);
      this.cameras.main.shake(220, 0.004);
    });

    this.economy.on('breakdownRepaired', (cost: number) => {
      this.audio?.playSfx('repair', 0.65);
      this.spawnFloatingText(COUNTER_POS.x, COUNTER_POS.y - 120, `Repaired! -$${cost}`, '#2d7a4f');
    });

    this.economy.on('dayEnded', () => {
      this.audio?.playSfx('day', 0.5);
    });
  }

  private spawnSalePopup(sale: SaleEvent): void {
    const jitterX = (Math.random() - 0.5) * 90;
    const x = COUNTER_POS.x - 20 + jitterX;
    const y = COUNTER_POS.y - 115;

    if (sale.unitMargin < 0) {
      // Visually highlight underpricing trap right in the cafe!
      this.spawnFloatingText(x, y, `-$${Math.abs(sale.unitMargin).toFixed(2)} LOSS!`, '#c43c35');
    } else if (sale.isBundle) {
      this.spawnFloatingText(x, y, `📚☕ +$${sale.revenue.toFixed(2)}`, '#1e6e43');
    } else {
      this.spawnFloatingText(x, y, `☕ +$${sale.revenue.toFixed(2)}`, '#2d7a4f');
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add.text(x, y, msg, {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color,
      stroke: '#fffaf1',
      strokeThickness: 6,
    });
    txt.setOrigin(0.5, 0.5);
    txt.setDepth(2100);

    this.tweens.add({
      targets: txt,
      y: y - 62,
      alpha: 0,
      duration: 1150,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private spawnPatron(forcedKind?: CustomerType, forcedSeat = -1): void {
    if (this.patrons.length >= 7) return;
    const kinds: CustomerType[] = ['reader', 'commuter', 'student'];
    const kind = forcedKind ?? kinds[Math.floor(Math.random() * kinds.length)];
    const startX = forcedSeat >= 0 ? TABLE_SPOTS[forcedSeat].seatX : DOOR_POS.x + (Math.random() - 0.5) * 40;
    const startY = forcedSeat >= 0 ? TABLE_SPOTS[forcedSeat].seatY : DOOR_POS.y + (Math.random() - 0.5) * 30;

    const animIdle = `${kind}_idle`;
    const sprite = this.createCharSprite(startX, startY, animIdle, `${kind}_static`);
    sprite.setDepth(startY);

    let state: PatronState = 'entering';
    let targetX = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)].x;
    let targetY = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)].y;
    let seatIndex = -1;
    let timer = 2.0;

    if (forcedSeat >= 0 && !this.seatOccupied[forcedSeat]) {
      this.seatOccupied[forcedSeat] = true;
      seatIndex = forcedSeat;
      state = 'seated';
      targetX = startX;
      targetY = startY;
      timer = 4.5 + Math.random() * 4;
    }

    this.patrons.push({
      sprite,
      kind,
      state,
      targetX,
      targetY,
      timer,
      speed: 125 + Math.random() * 25,
      seatIndex,
      currentAnim: animIdle,
    });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.economy) {
      this.economy.step(dt);
      if (this.sceneReady) {
        const s = this.economy.state;
        const stf = STAFF_LEVELS[s.settings.staff];

        // Update Espresso Counter frame (working vs broken)
        const broken = s.breakdown.active;
        this.espressoCounter.setFrame(broken ? 1 : 0);
        this.brokenHint.setVisible(broken);
        if (broken) {
          this.brokenHint.y = COUNTER_POS.y - 155 + Math.sin(this.time.now * 0.008) * 6;
        }

        // Show second barista when staffed with 1 or 2 baristas
        this.barista2.setVisible(stf.baristaCount >= 2);

        // Visual speed factor for patron movement
        const visualMult = s.screen === 'playing' ? Math.max(0.5, s.speed === 0 ? 0 : s.speed * 0.75) : 0.75;
        this.updatePatrons(dt * visualMult, broken);
        this.updateAmbience(dt, broken);
      }
    }

    if (this.uiGraphTick) {
      this.uiGraphTick(dt);
    }
  }

  private updatePatrons(dt: number, broken: boolean): void {
    if (dt <= 0) return;

    // Spawn patrons proportional to expected demand
    const demand = this.economy ? this.economy.getMetrics().expectedDailyDemand : 55;
    const desiredCount = Math.max(3, Math.min(7, Math.round(demand / 14)));
    this.patronSpawnTimer += dt;
    if (this.patrons.length < desiredCount && this.patronSpawnTimer > 1.4) {
      this.patronSpawnTimer = 0;
      this.spawnPatron();
    }

    for (let i = this.patrons.length - 1; i >= 0; i--) {
      const p = this.patrons[i];
      const dx = p.targetX - p.sprite.x;
      const dy = p.targetY - p.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 8) {
        const step = Math.min(dist, p.speed * dt);
        p.sprite.x += (dx / dist) * step;
        p.sprite.y += (dy / dist) * step;
        p.sprite.setFlipX(dx < -4);
        this.playCharAnim(p.sprite, `${p.kind}_walk`, p.speed);
      } else {
        this.playCharAnim(p.sprite, `${p.kind}_idle`, 0);
        p.timer -= dt;
        if (p.timer <= 0) {
          this.advancePatronState(p, broken);
        }
      }

      p.sprite.setDepth(p.sprite.y);

      if (p.state === 'leaving' && dist <= 12) {
        p.sprite.destroy();
        this.patrons.splice(i, 1);
      }
    }
  }

  private advancePatronState(p: Patron, broken: boolean): void {
    if (p.state === 'entering') {
      // Go browse a bookshelf or head straight to counter queue
      if (Math.random() < 0.55) {
        p.state = 'browsing';
        const spot = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)];
        p.targetX = spot.x + (Math.random() - 0.5) * 45;
        p.targetY = spot.y + (Math.random() - 0.5) * 25;
        p.timer = 1.8 + Math.random() * 1.5;
      } else {
        this.sendToQueue(p);
      }
    } else if (p.state === 'browsing') {
      this.sendToQueue(p);
    } else if (p.state === 'queuing') {
      if (broken) {
        // Machine broken: patron leaves disappointed
        p.state = 'leaving';
        p.targetX = DOOR_POS.x;
        p.targetY = DOOR_POS.y;
        p.timer = 0.2;
      } else {
        // Find an open table seat, or leave with coffee to-go
        const freeSeat = this.seatOccupied.findIndex((occ) => !occ);
        if (freeSeat >= 0 && Math.random() < 0.7) {
          this.seatOccupied[freeSeat] = true;
          p.seatIndex = freeSeat;
          p.state = 'seated';
          p.targetX = TABLE_SPOTS[freeSeat].seatX;
          p.targetY = TABLE_SPOTS[freeSeat].seatY;
          p.timer = 4.2 + Math.random() * 3.0;
        } else {
          p.state = 'leaving';
          p.targetX = DOOR_POS.x;
          p.targetY = DOOR_POS.y;
          p.timer = 0.2;
        }
      }
    } else if (p.state === 'seated') {
      if (p.seatIndex >= 0) {
        this.seatOccupied[p.seatIndex] = false;
        p.seatIndex = -1;
      }
      p.state = 'leaving';
      p.targetX = DOOR_POS.x;
      p.targetY = DOOR_POS.y;
      p.timer = 0.2;
    }
  }

  private sendToQueue(p: Patron): void {
    p.state = 'queuing';
    const qSpot = QUEUE_SPOTS[Math.floor(Math.random() * QUEUE_SPOTS.length)];
    p.targetX = qSpot.x + (Math.random() - 0.5) * 32;
    p.targetY = qSpot.y + (Math.random() - 0.5) * 20;
    p.timer = 1.3 + Math.random() * 1.1;
  }

  private updateAmbience(dt: number, broken: boolean): void {
    if (broken) {
      this.smokeTimer += dt;
      if (this.smokeTimer >= 0.22) {
        this.smokeTimer = 0;
        this.spawnPuff(COUNTER_POS.x - 10 + (Math.random() - 0.5) * 40, COUNTER_POS.y - 78, 0x4a433d, 0.55, 1.1);
      }
    } else {
      this.steamTimer += dt;
      if (this.steamTimer >= 0.55) {
        this.steamTimer = 0;
        this.spawnPuff(COUNTER_POS.x - 24 + (Math.random() - 0.5) * 26, COUNTER_POS.y - 84, 0xfff8ee, 0.42, 0.65);
      }
    }
  }

  private spawnPuff(x: number, y: number, tint: number, alpha: number, scale: number): void {
    const puff = this.add.image(x, y, 'soft_puff');
    puff.setTint(tint);
    puff.setAlpha(alpha);
    puff.setScale(scale * 0.45);
    puff.setDepth(1900);
    this.tweens.add({
      targets: puff,
      y: y - 55,
      x: x + (Math.random() - 0.5) * 28,
      scale: scale * 1.25,
      alpha: 0,
      duration: 1200,
      ease: 'Sine.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  private updateCameraLayout(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const vw = this.scale.width;
    const vh = this.scale.height;

    // Reserve right panel width when playing so the isometric cafe centers cleanly in the left visible area
    const isPlaying = this.economy?.state.screen === 'playing';
    const panelW = isPlaying ? (vw <= 960 ? 335 : 408) : 0;
    const availW = Math.max(320, vw - panelW);

    // Fit the cozy cafe room generously inside available area
    const zoomX = availW / (WORLD_W * 0.92);
    const zoomY = vh / (WORLD_H * 0.96);
    const zoom = Math.max(0.28, Math.min(zoomX, zoomY));

    cam.setZoom(zoom);
    // Offset scrollX slightly right so the cafe sits centered in the left visible viewport
    const offsetWorldX = (panelW / 2) / zoom;
    cam.centerOn(WORLD_W * 0.48 + offsetWorldX, WORLD_H * 0.52);
  }

  public refreshLayout(): void {
    this.updateCameraLayout();
  }
}

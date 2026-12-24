import Phaser from 'phaser';
import { MarketType, RoundPhase, ScreenState } from '../types';

interface ShopperActor {
  sprite: Phaser.GameObjects.Sprite;
  bubbleBg: Phaser.GameObjects.Graphics;
  bubbleText: Phaser.GameObjects.Text;
  frameIndex: number;
  baseX: number;
  baseY: number;
  targetX: number;
  targetY: number;
  phaseOffset: number;
  state: 'stroll' | 'queue' | 'leave';
  bubbleTimer: number;
  bubbleMsg: string;
}

interface ConfettiPiece {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  vr: number;
  life: number;
}

export interface MarketVisualState {
  screen: ScreenState;
  market: MarketType;
  phase: RoundPhase;
  status: 'surplus' | 'shortage' | 'equilibrium';
  excess: number; // >0 surplus, <0 shortage
}

const SHORTAGE_QUIPS_COFFEE = ['Sold out!', 'Need coffee!', 'Long line!', 'Out of beans?'];
const SHORTAGE_QUIPS_BIKE = ['Sold out!', 'Need a bike!', 'Huge wait!', 'No bikes left!'];
const SURPLUS_QUIPS = ['Too pricey!', 'Maybe later...', 'Too high!'];

export class MarketScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private spotlight!: Phaser.GameObjects.Graphics;
  private coffeeStall!: Phaser.GameObjects.Image;
  private bikeStall!: Phaser.GameObjects.Image;
  private analyst!: Phaser.GameObjects.Sprite;
  private stallTagBg!: Phaser.GameObjects.Graphics;
  private stallTagText!: Phaser.GameObjects.Text;

  private crates: Phaser.GameObjects.Image[] = [];
  private shoppers: ShopperActor[] = [];
  private confetti: ConfettiPiece[] = [];
  private popTexts: { obj: Phaser.GameObjects.Text; vy: number; life: number }[] = [];

  private visualState: MarketVisualState = {
    screen: 'title',
    market: 'coffee',
    phase: 'diagnose',
    status: 'equilibrium',
    excess: 0,
  };

  private stageCenterX = 400;
  private groundY = 500;
  private stageScale = 1;
  private elapsed = 0;
  private lastCrateCount = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private onCrateThud?: () => void;
  private onQueueAlert?: () => void;

  constructor() {
    super({ key: 'MarketScene' });
  }

  setAudioCallbacks(onCrateThud: () => void, onQueueAlert: () => void): void {
    this.onCrateThud = onCrateThud;
    this.onQueueAlert = onQueueAlert;
  }

  preload(): void {
    this.load.image('market_plaza', 'assets/backgrounds/market_plaza.png');
    this.load.image('coffee_stall', 'assets/sprites/coffee_stall.png');
    this.load.image('bike_stall', 'assets/sprites/bike_stall.png');
    this.load.image('coffee_crate', 'assets/sprites/coffee_crate.png');
    this.load.image('bike_crate', 'assets/sprites/bike_crate.png');
    this.load.spritesheet('market_people', 'assets/sprites/market_people_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    this.crates = [];
    this.shoppers = [];
    this.confetti = [];
    this.popTexts = [];
    this.lastCrateCount = 0;
    this.elapsed = 0;

    // Full-bleed background
    this.bg = this.add.image(0, 0, 'market_plaza').setOrigin(0.5, 0.5).setDepth(0);

    // Warm golden spotlight under the active stall
    this.spotlight = this.add.graphics().setDepth(2);

    // Both regional stalls visible in the bustling plaza
    this.coffeeStall = this.add.image(0, 0, 'coffee_stall').setOrigin(0.5, 0.96).setDepth(4);
    this.bikeStall = this.add.image(0, 0, 'bike_stall').setOrigin(0.5, 0.96).setDepth(4);

    // Active market banner tag above active stall
    this.stallTagBg = this.add.graphics().setDepth(12);
    this.stallTagText = this.add
      .text(0, 0, 'ACTIVE: COFFEE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '18px',
        color: '#fff7e8',
        stroke: '#2b1d14',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Regional Market Analyst (frame 3)
    this.analyst = this.add
      .sprite(0, 0, 'market_people', 3)
      .setOrigin(0.5, 0.96)
      .setDepth(11);

    // Spawn 10 reusable shopper actors (frames 0, 1, 2)
    for (let i = 0; i < 10; i++) {
      const frameIndex = i % 3;
      const sprite = this.add
        .sprite(0, 0, 'market_people', frameIndex)
        .setOrigin(0.5, 0.96)
        .setDepth(7 + (i % 3));
      const bubbleBg = this.add.graphics().setDepth(15).setVisible(false);
      const bubbleText = this.add
        .text(0, 0, '', {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '12px',
          color: '#2b1d14',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(16)
        .setVisible(false);

      this.shoppers.push({
        sprite,
        bubbleBg,
        bubbleText,
        frameIndex,
        baseX: 0,
        baseY: 0,
        targetX: 0,
        targetY: 0,
        phaseOffset: i * 1.17,
        state: 'stroll',
        bubbleTimer: 0,
        bubbleMsg: '',
      });
    }

    // Initial layout + resize listener
    this.layoutMarket(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutMarket(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  setVisualState(next: MarketVisualState): void {
    const marketChanged = next.market !== this.visualState.market;
    const screenChanged = next.screen !== this.visualState.screen;
    const prevStatus = this.visualState.status;
    this.visualState = { ...next };

    if (!this.scene.isActive()) return;

    if (screenChanged || marketChanged) {
      this.layoutMarket(this.scale.width, this.scale.height);
    }

    this.syncCrates();
    this.syncShopperTargets(prevStatus !== next.status && next.status === 'shortage');
  }

  triggerEquilibriumCelebration(): void {
    if (!this.scene.isActive()) return;

    // Clear surplus crates smoothly
    this.clearAllCrates();

    // Analyst cheers!
    this.tweens.add({
      targets: this.analyst,
      y: this.analyst.y - 26 * this.stageScale,
      duration: 200,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeOut',
    });

    // Golden confetti burst across the market plaza
    const colors = [0xffd166, 0xf2a93b, 0x34d1c6, 0xff7357, 0x42e894, 0xfff7e8];
    const originX = this.getActiveStall().x;
    const originY = this.getActiveStall().y - 120 * this.stageScale;

    for (let i = 0; i < 42; i++) {
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.92, -Math.PI * 0.08);
      const speed = Phaser.Math.FloatBetween(140, 390) * this.stageScale;
      const rect = this.add
        .rectangle(
          originX + Phaser.Math.FloatBetween(-25, 25),
          originY,
          Phaser.Math.Between(7, 12),
          Phaser.Math.Between(5, 9),
          colors[i % colors.length]
        )
        .setDepth(25);
      this.confetti.push({
        rect,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        vr: Phaser.Math.FloatBetween(-7, 7),
        life: Phaser.Math.FloatBetween(1.1, 2.0),
      });
    }

    // Floating celebratory callout
    this.spawnFloatingText(originX, originY - 24 * this.stageScale, 'EQUILIBRIUM CLEARED!', '#42e894');
  }

  triggerToolSparkle(label: string): void {
    if (!this.scene.isActive()) return;
    this.spawnFloatingText(
      this.analyst.x,
      this.analyst.y - 115 * this.stageScale,
      label,
      '#4ee3d7'
    );
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const obj = this.add
      .text(x, y, text, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: `${Math.round(22 * Math.max(0.75, this.stageScale))}px`,
        color,
        stroke: '#2b1d14',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.popTexts.push({ obj, vy: -58, life: 1.5 });
  }

  private getActiveStall(): Phaser.GameObjects.Image {
    return this.visualState.market === 'coffee' ? this.coffeeStall : this.bikeStall;
  }

  private layoutMarket(w: number, h: number): void {
    if (!this.bg) return;

    // Cover full viewport with sunlit plaza background
    const bgScale = Math.max(w / this.bg.width, h / this.bg.height);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // During gameplay on landscape/desktop, center the market plaza in the left 56%
    const isPortrait = h > w && w < 760;
    if (this.visualState.screen === 'playing' && !isPortrait) {
      const panelEst = Math.min(470, Math.max(330, w * 0.41));
      const freeW = Math.max(260, w - panelEst - 20);
      this.stageCenterX = freeW * 0.5;
      this.groundY = h * 0.78;
      this.stageScale = Math.min(freeW / 660, h / 640);
    } else if (this.visualState.screen === 'playing' && isPortrait) {
      this.stageCenterX = w * 0.5;
      this.groundY = h * 0.34;
      this.stageScale = Math.min(w / 520, h / 820);
    } else {
      // Title / Summary: full scenic framing
      this.stageCenterX = w * 0.5;
      this.groundY = h * 0.78;
      this.stageScale = Math.min(w / 1000, h / 640);
    }
    this.stageScale = Phaser.Math.Clamp(this.stageScale, 0.45, 1.15);

    const stallGap = 158 * this.stageScale;
    const stallY = this.groundY - 46 * this.stageScale;
    const baseStallScale = 0.56 * this.stageScale;

    const coffeeActive = this.visualState.market === 'coffee';
    const isPlaying = this.visualState.screen === 'playing';

    this.coffeeStall
      .setPosition(this.stageCenterX - stallGap, stallY)
      .setScale(baseStallScale * (isPlaying ? (coffeeActive ? 1.08 : 0.9) : 1.0))
      .setAlpha(isPlaying && !coffeeActive ? 0.65 : 1);

    this.bikeStall
      .setPosition(this.stageCenterX + stallGap, stallY)
      .setScale(baseStallScale * (isPlaying ? (!coffeeActive ? 1.08 : 0.9) : 1.0))
      .setAlpha(isPlaying && coffeeActive ? 0.65 : 1);

    // Analyst stands at bottom edge of plaza
    const analystScale = 0.48 * this.stageScale;
    this.analyst
      .setPosition(this.stageCenterX, this.groundY + 72 * this.stageScale)
      .setScale(analystScale);

    // Active stall spotlight & banner
    this.spotlight.clear();
    if (isPlaying) {
      const activeStall = this.getActiveStall();
      this.spotlight.fillStyle(0xffd166, 0.28);
      this.spotlight.fillEllipse(
        activeStall.x,
        activeStall.y - 10 * this.stageScale,
        240 * this.stageScale,
        62 * this.stageScale
      );
      this.spotlight.lineStyle(3, 0xffd166, 0.85);
      this.spotlight.strokeEllipse(
        activeStall.x,
        activeStall.y - 10 * this.stageScale,
        240 * this.stageScale,
        62 * this.stageScale
      );

      const tagY = activeStall.y - 215 * this.stageScale;
      const label = coffeeActive ? 'COFFEE STALL' : 'BICYCLE STALL';
      this.stallTagText
        .setText(label)
        .setFontSize(`${Math.round(16 * Math.max(0.75, this.stageScale))}px`)
        .setPosition(activeStall.x, tagY)
        .setVisible(true);

      const tw = this.stallTagText.width + 20;
      const th = this.stallTagText.height + 10;
      this.stallTagBg.clear();
      this.stallTagBg.fillStyle(coffeeActive ? 0x1d8a84 : 0xe55b42, 0.95);
      this.stallTagBg.fillRoundedRect(activeStall.x - tw / 2, tagY - th / 2, tw, th, 10);
      this.stallTagBg.lineStyle(2, 0xffd166, 1);
      this.stallTagBg.strokeRoundedRect(activeStall.x - tw / 2, tagY - th / 2, tw, th, 10);
      this.stallTagBg.setVisible(true);
    } else {
      this.stallTagBg.setVisible(false);
      this.stallTagText.setVisible(false);
    }

    // Re-anchor shoppers & crates to updated coordinates
    this.syncCrates();
    this.syncShopperTargets(false);
  }

  private clearAllCrates(): void {
    for (const c of this.crates) {
      c.destroy();
    }
    this.crates = [];
    this.lastCrateCount = 0;
  }

  private syncCrates(): void {
    const showCrates =
      this.visualState.screen === 'playing' &&
      this.visualState.phase !== 'diagnose' &&
      this.visualState.status === 'surplus';

    const targetCount = showCrates
      ? Phaser.Math.Clamp(Math.ceil(this.visualState.excess / 4.5), 1, 15)
      : 0;

    const crateKey = this.visualState.market === 'coffee' ? 'coffee_crate' : 'bike_crate';
    const activeStall = this.getActiveStall();
    const sideDir = this.visualState.market === 'coffee' ? -1 : 1;
    const crateScale = 0.23 * this.stageScale;
    const colSpacing = 42 * this.stageScale;
    const rowSpacing = 33 * this.stageScale;
    const rawBaseX = activeStall.x + sideDir * 98 * this.stageScale;
    const baseCrateX =
      sideDir < 0
        ? Math.max(colSpacing * 2.2 + 24, rawBaseX)
        : rawBaseX;
    const baseCrateY = activeStall.y + 8 * this.stageScale;

    // If texture changed, rebuild
    if (this.crates.length > 0 && this.crates[0].texture.key !== crateKey) {
      this.clearAllCrates();
    }

    // Add missing crates with juicy drop-in bounce
    while (this.crates.length < targetCount) {
      const idx = this.crates.length;
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = baseCrateX + sideDir * (col * colSpacing - colSpacing * 0.4);
      const cy = baseCrateY - row * rowSpacing;

      const crate = this.add
        .image(cx, cy - 45 * this.stageScale, crateKey)
        .setOrigin(0.5, 0.92)
        .setScale(crateScale)
        .setDepth(6 + row);

      this.tweens.add({
        targets: crate,
        y: cy,
        duration: 210,
        ease: 'Bounce.easeOut',
      });
      this.crates.push(crate);
    }

    // Remove excess crates cleanly
    while (this.crates.length > targetCount) {
      const popped = this.crates.pop();
      popped?.destroy();
    }

    // Reposition existing crates cleanly on resize
    for (let i = 0; i < this.crates.length; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = baseCrateX + sideDir * (col * colSpacing - colSpacing * 0.4);
      const cy = baseCrateY - row * rowSpacing;
      this.crates[i].setPosition(cx, cy).setScale(crateScale).setDepth(6 + row);
    }

    if (targetCount > this.lastCrateCount && this.onCrateThud) {
      this.onCrateThud();
    }
    this.lastCrateCount = targetCount;
  }

  private syncShopperTargets(enteredShortage: boolean): void {
    const activeStall = this.getActiveStall();
    const isPlaying = this.visualState.screen === 'playing';
    const isShortage =
      isPlaying && this.visualState.phase !== 'diagnose' && this.visualState.status === 'shortage';
    const isSurplus =
      isPlaying && this.visualState.phase !== 'diagnose' && this.visualState.status === 'surplus';

    const queueCount = isShortage
      ? Phaser.Math.Clamp(Math.ceil(Math.abs(this.visualState.excess) / 5.5) + 2, 3, 9)
      : 0;

    if (enteredShortage && this.onQueueAlert) {
      this.onQueueAlert();
    }

    const shopperScale = 0.44 * this.stageScale;
    const quips =
      this.visualState.market === 'coffee' ? SHORTAGE_QUIPS_COFFEE : SHORTAGE_QUIPS_BIKE;

    this.shoppers.forEach((actor, idx) => {
      actor.sprite.setScale(shopperScale);

      if (isShortage && idx < queueCount) {
        actor.state = 'queue';
        const row = Math.floor(idx / 5);
        const pos = idx % 5;
        const dir = this.visualState.market === 'coffee' ? 1 : -1;
        actor.targetX = activeStall.x + dir * (pos * 44 - 60) * this.stageScale;
        actor.targetY = activeStall.y + (55 + row * 38) * this.stageScale;
        if (idx < 3) {
          actor.bubbleMsg = quips[idx % quips.length];
          actor.bubbleTimer = 3.5;
        } else {
          actor.bubbleTimer = 0;
        }
      } else if (isSurplus && idx < 3) {
        actor.state = 'leave';
        actor.targetX = this.stageCenterX + (idx - 1) * 140 * this.stageScale;
        actor.targetY = this.groundY + 62 * this.stageScale;
        if (idx === 0) {
          actor.bubbleMsg = SURPLUS_QUIPS[Math.floor(this.elapsed) % SURPLUS_QUIPS.length];
          actor.bubbleTimer = 2.8;
        } else {
          actor.bubbleTimer = 0;
        }
      } else {
        actor.state = 'stroll';
        const spread = 240 * this.stageScale;
        actor.baseX = this.stageCenterX + Phaser.Math.FloatBetween(-spread, spread);
        actor.baseY = this.groundY + Phaser.Math.FloatBetween(12, 74) * this.stageScale;
        actor.targetX = actor.baseX;
        actor.targetY = actor.baseY;
        actor.bubbleTimer = 0;
      }

      if (actor.sprite.x === 0 && actor.sprite.y === 0) {
        actor.sprite.setPosition(actor.targetX, actor.targetY);
      }
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    // Gentle idle breathing on analyst
    if (this.analyst) {
      const baseScale = 0.48 * this.stageScale;
      this.analyst.setScale(baseScale, baseScale * (1 + 0.015 * Math.sin(this.elapsed * 3.2)));
    }

    // Update shoppers smoothly
    const isShortage =
      this.visualState.screen === 'playing' &&
      this.visualState.phase !== 'diagnose' &&
      this.visualState.status === 'shortage';

    for (let i = 0; i < this.shoppers.length; i++) {
      const a = this.shoppers[i];
      if (a.state === 'stroll') {
        const patrolX =
          this.stageCenterX + Math.sin(this.elapsed * 0.48 + a.phaseOffset) * 210 * this.stageScale;
        const patrolY =
          this.groundY + (22 + ((i * 19) % 52)) * this.stageScale;
        a.targetX = patrolX;
        a.targetY = patrolY;
      }

      const dx = a.targetX - a.sprite.x;
      const dy = a.targetY - a.sprite.y;
      const moveSpeed = a.state === 'queue' ? 5.2 : 2.6;
      a.sprite.x += dx * Math.min(1, dt * moveSpeed);
      a.sprite.y += dy * Math.min(1, dt * moveSpeed);

      if (Math.abs(dx) > 4) {
        a.sprite.setFlipX(dx < 0);
      }

      // Walk bob or impatient hop in shortage queue
      const bobAmp = a.state === 'queue' && isShortage ? 7.5 : 3.2;
      const bobFreq = a.state === 'queue' && isShortage ? 9.5 : 5.2;
      const bob = Math.abs(Math.sin(this.elapsed * bobFreq + a.phaseOffset)) * bobAmp * this.stageScale;
      a.sprite.setOrigin(0.5, 0.96 + bob / 480);

      // Speech bubble rendering
      if (a.bubbleTimer > 0 && a.bubbleMsg) {
        a.bubbleTimer = Math.max(0, a.bubbleTimer - dt);
        const bx = a.sprite.x;
        const by = a.sprite.y - 118 * this.stageScale;
        a.bubbleText.setText(a.bubbleMsg).setPosition(bx, by).setVisible(true);
        const bw = a.bubbleText.width + 14;
        const bh = a.bubbleText.height + 8;
        a.bubbleBg.clear();
        a.bubbleBg.fillStyle(0xfff7e8, 0.96);
        a.bubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
        a.bubbleBg.lineStyle(2, isShortage ? 0xe55b42 : 0xf2a93b, 1);
        a.bubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
        a.bubbleBg.setVisible(true);
      } else {
        a.bubbleBg.setVisible(false);
        a.bubbleText.setVisible(false);
      }
    }

    // Update golden confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy += 420 * dt;
      c.rect.x += c.vx * dt;
      c.rect.y += c.vy * dt;
      c.rect.rotation += c.vr * dt;
      c.rect.setAlpha(Phaser.Math.Clamp(c.life, 0, 1));
      if (c.life <= 0) {
        c.rect.destroy();
        this.confetti.splice(i, 1);
      }
    }

    // Update floating callout texts
    for (let i = this.popTexts.length - 1; i >= 0; i--) {
      const p = this.popTexts[i];
      p.life -= dt;
      p.obj.y += p.vy * dt;
      p.obj.setAlpha(Phaser.Math.Clamp(p.life * 1.2, 0, 1));
      if (p.life <= 0) {
        p.obj.destroy();
        this.popTexts.splice(i, 1);
      }
    }
  }
}

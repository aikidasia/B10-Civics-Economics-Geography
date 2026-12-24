import Phaser from 'phaser';
import type { GameState } from './types';
import { estimateFarmGrossExtractionM3 } from './simulation';

export interface SceneCallbacks {
  onReady: () => void;
  onSelectFarm: (farmId: string) => void;
  onSelectCatchment: () => void;
  onSelectTown: () => void;
}

interface LandmarkSprite {
  id: string;
  sprite: Phaser.GameObjects.Image;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  normX: number;
  baseScale: number;
}

export class CutawayScene extends Phaser.Scene {
  private gameState!: GameState;
  private callbacks!: SceneCallbacks;

  private skyImage!: Phaser.GameObjects.Image;
  private weatherTint!: Phaser.GameObjects.Rectangle;
  private cutawayGfx!: Phaser.GameObjects.Graphics;
  private waterGfx!: Phaser.GameObjects.Graphics;
  private flowGfx!: Phaser.GameObjects.Graphics;
  private rainGfx!: Phaser.GameObjects.Graphics;

  private landmarks: LandmarkSprite[] = [];
  private depthLabels: Phaser.GameObjects.Text[] = [];
  private townThresholdLabel!: Phaser.GameObjects.Text;
  private aquiferBannerText!: Phaser.GameObjects.Text;

  private displayDepthM = 25.6;
  private simTime = 0;
  private yearAnimTimer = 0;
  private rainDrops: Array<{ x: number; y: number; speed: number; len: number }> = [];
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'CutawayScene' });
  }

  setContext(state: GameState, callbacks: SceneCallbacks): void {
    this.gameState = state;
    this.callbacks = callbacks;
    this.displayDepthM = state.aquifer.waterTableDepthM;
  }

  preload(): void {
    this.load.image('valley_sky', 'assets/backgrounds/valley_sky.png');
    this.load.image('town_cluster', 'assets/sprites/town_cluster.png');
    this.load.image('farm_pivot', 'assets/sprites/farm_pivot.png');
    this.load.image('farm_drip', 'assets/sprites/farm_drip.png');
    this.load.image('catchment_basin', 'assets/sprites/catchment_basin.png');
  }

  create(): void {
    this.landmarks = [];
    this.depthLabels = [];
    this.simTime = 0;
    this.yearAnimTimer = 0;

    // 1. Sky backdrop
    this.skyImage = this.add.image(0, 0, 'valley_sky').setOrigin(0.5, 0.62).setDepth(0);
    this.weatherTint = this.add.rectangle(0, 0, 100, 100, 0x000000, 0).setOrigin(0, 0).setDepth(1);

    // 2. Layered geological cutaway + water table graphics
    this.cutawayGfx = this.add.graphics().setDepth(3);
    this.waterGfx = this.add.graphics().setDepth(4);
    this.flowGfx = this.add.graphics().setDepth(6);
    this.rainGfx = this.add.graphics().setDepth(12);

    // 3. Surface Landmarks (Town, 3 Farms, Catchment Basin)
    const configs: Array<{
      id: string;
      tex: string;
      normX: number;
      title: string;
      sub: string;
      onClick: () => void;
    }> = [
      {
        id: 'town',
        tex: 'town_cluster',
        normX: 0.12,
        title: 'Willow Creek',
        sub: 'Wells: 28m',
        onClick: () => this.callbacks?.onSelectTown(),
      },
      {
        id: 'north_pivot',
        tex: 'farm_pivot',
        normX: 0.32,
        title: 'North Pivot',
        sub: 'Circle r=120m',
        onClick: () => this.callbacks?.onSelectFarm('north_pivot'),
      },
      {
        id: 'meadow_drip',
        tex: 'farm_drip',
        normX: 0.52,
        title: 'Meadow Drip',
        sub: 'Rect 180×110m',
        onClick: () => this.callbacks?.onSelectFarm('meadow_drip'),
      },
      {
        id: 'sunridge_pivot',
        tex: 'farm_pivot',
        normX: 0.72,
        title: 'Sunridge Pivot',
        sub: 'Circle r=140m',
        onClick: () => this.callbacks?.onSelectFarm('sunridge_pivot'),
      },
      {
        id: 'catchment',
        tex: 'catchment_basin',
        normX: 0.89,
        title: 'Catchment',
        sub: 'Rain Storage',
        onClick: () => this.callbacks?.onSelectCatchment(),
      },
    ];

    for (const cfg of configs) {
      const sprite = this.add
        .image(0, 0, cfg.tex)
        .setOrigin(0.5, 0.95)
        .setDepth(5)
        .setInteractive({ useHandCursor: true });

      if (cfg.id === 'sunridge_pivot') {
        sprite.setTint(0xf6ecd8);
      }

      const labelBg = this.add.graphics().setDepth(8);
      const labelText = this.add
        .text(0, 0, cfg.title, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(9);

      const subText = this.add
        .text(0, 0, cfg.sub, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '10px',
          color: '#bfe8ff',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(9);

      sprite.on('pointerdown', () => {
        if (this.gameState.screen === 'playing') {
          cfg.onClick();
        }
      });

      sprite.on('pointerover', () => {
        if (this.gameState.screen === 'playing') {
          sprite.setScale(this.getLandmarkScale(cfg.id) * 1.05);
        }
      });
      sprite.on('pointerout', () => {
        sprite.setScale(this.getLandmarkScale(cfg.id));
      });

      this.landmarks.push({
        id: cfg.id,
        sprite,
        labelBg,
        labelText,
        subText,
        normX: cfg.normX,
        baseScale: 1,
      });
    }

    // 4. Underground depth ticks & threshold labels
    for (let i = 0; i < 4; i++) {
      const t = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#f5efe2',
          backgroundColor: 'rgba(20, 34, 44, 0.62)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0, 0.5)
        .setDepth(9);
      this.depthLabels.push(t);
    }

    this.townThresholdLabel = this.add
      .text(0, 0, 'SHALLOW TOWN WELL DEPTH (28.0 m)', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#ffe4df',
        backgroundColor: 'rgba(182, 38, 30, 0.85)',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(1, 0.5)
      .setDepth(10);

    this.aquiferBannerText = this.add
      .text(0, 0, 'SHARED UNDERGROUND AQUIFER', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#dff6ff',
        backgroundColor: 'rgba(12, 58, 92, 0.65)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    // 5. Initialize raindrop pool
    this.rainDrops = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.45 + Math.random() * 0.4,
      len: 10 + Math.random() * 12,
    }));

    this.layoutScene(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.callbacks?.onReady();
  }

  triggerYearAnimation(): void {
    this.yearAnimTimer = 1.65;
  }

  private getGroundY(h: number): number {
    return Math.round(h * 0.45);
  }

  private depthToScreenY(depthM: number, h: number): number {
    const groundY = this.getGroundY(h);
    const bottomY = h - 18;
    const clamped = Math.max(0, Math.min(58, depthM));
    return groundY + (clamped / 58) * (bottomY - groundY);
  }

  private getLandmarkScale(id: string): number {
    const lm = this.landmarks.find((l) => l.id === id);
    return lm ? lm.baseScale : 0.4;
  }

  private layoutScene(w: number, h: number): void {
    const groundY = this.getGroundY(h);

    // Fit sky image cleanly above ground line
    const skyScaleX = w / 2048;
    const skyScaleY = (groundY * 1.45) / 1024;
    const skyScale = Math.max(skyScaleX, skyScaleY);
    this.skyImage.setPosition(w * 0.5, groundY + 12).setScale(skyScale);
    this.weatherTint.setSize(w, groundY + 12);

    // Scale surface sprites proportionally to viewport width
    const unitW = Math.min(200, Math.max(110, w * 0.165));
    for (const lm of this.landmarks) {
      const texW = lm.sprite.width || 512;
      const factor =
        lm.id === 'catchment'
          ? 1.05
          : lm.id === 'town'
            ? 1.06
            : lm.id === 'meadow_drip'
              ? 0.96
              : 1.24;
      lm.baseScale = (unitW * factor) / texW;
      lm.sprite.setScale(lm.baseScale);
      const x = w * lm.normX;
      const yOffset = lm.id === 'catchment' ? 14 : 6;
      lm.sprite.setPosition(x, groundY + yOffset);
    }

    // Position depth labels on left margin
    const tickDepths = [12, 28, 40, 52];
    for (let i = 0; i < this.depthLabels.length; i++) {
      const d = tickDepths[i];
      this.depthLabels[i].setText(`${d} m`);
      this.depthLabels[i].setPosition(10, this.depthToScreenY(d, h));
    }

    const wellY = this.depthToScreenY(this.gameState?.aquifer.townWellDepthM ?? 28, h);
    this.townThresholdLabel.setPosition(w - 14, wellY - 12);
    this.aquiferBannerText.setPosition(w * 0.5, h - 88);
  }

  stepVisuals(dtSeconds: number): void {
    this.simTime += dtSeconds;
    if (this.yearAnimTimer > 0) {
      this.yearAnimTimer = Math.max(0, this.yearAnimTimer - dtSeconds);
    }

    if (!this.gameState) return;

    // Smoothly interpolate displayed water table depth toward actual depth
    const targetDepth = this.gameState.aquifer.waterTableDepthM;
    this.displayDepthM += (targetDepth - this.displayDepthM) * Math.min(1, dtSeconds * 3.8);

    // Swap farm texture if retrofitted to drip
    for (const lm of this.landmarks) {
      const farm = this.gameState.farms.find((f) => f.id === lm.id);
      if (farm) {
        const expectedTex = farm.irrigationType === 'drip' ? 'farm_drip' : 'farm_pivot';
        if (lm.sprite.texture.key !== expectedTex) {
          lm.sprite.setTexture(expectedTex);
          this.layoutScene(this.scale.width, this.scale.height);
        }
        // Subtle visual feedback if farm viability is low
        if (farm.viability <= 0) {
          lm.sprite.setTint(0x887766);
        } else if (farm.id === 'sunridge_pivot' && farm.irrigationType === 'pivot') {
          lm.sprite.setTint(0xf6ecd8);
        } else {
          lm.sprite.clearTint();
        }
      }
    }

    this.drawWeatherTint();
    this.drawCutawayAndAquifer();
    this.drawLandmarkBadges();
    this.drawFlowsAndRain(dtSeconds);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepVisuals(dt);
  }

  private drawWeatherTint(): void {
    const w = this.gameState.weather;
    if (w === 'wet') {
      this.weatherTint.setFillStyle(0x285878, 0.14);
    } else if (w === 'dry') {
      this.weatherTint.setFillStyle(0xe69b38, 0.10);
    } else if (w === 'drought') {
      this.weatherTint.setFillStyle(0xd96b27, 0.20);
    } else {
      this.weatherTint.setFillStyle(0x000000, 0);
    }
  }

  private drawCutawayAndAquifer(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const groundY = this.getGroundY(h);

    this.cutawayGfx.clear();
    this.waterGfx.clear();

    // 1. Surface lush grass verge
    this.cutawayGfx.fillStyle(0x5fa243, 1);
    this.cutawayGfx.fillRect(0, groundY - 6, w, 14);
    this.cutawayGfx.fillStyle(0x417a2c, 1);
    this.cutawayGfx.fillRect(0, groundY + 6, w, 6);

    // 2. Geological soil strata layers
    const yRoot = this.depthToScreenY(7, h);
    const ySand = this.depthToScreenY(18, h);
    const yBedrock = this.depthToScreenY(54, h);

    // Layer A: Dark rich topsoil (0 - 7m)
    this.cutawayGfx.fillStyle(0x6e4a2e, 1);
    this.cutawayGfx.fillRect(0, groundY + 10, w, yRoot - (groundY + 10));

    // Layer B: Permeable ochre sand & gravel (7 - 18m)
    this.cutawayGfx.fillStyle(0xb9804b, 1);
    this.cutawayGfx.fillRect(0, yRoot, w, ySand - yRoot);

    // Layer C: Porous limestone aquifer rock (18 - 54m)
    this.cutawayGfx.fillStyle(0xc9b896, 1);
    this.cutawayGfx.fillRect(0, ySand, w, yBedrock - ySand);

    // Subtle limestone strata lines
    this.cutawayGfx.lineStyle(1, 0xa89675, 0.45);
    for (let d = 22; d < 54; d += 6) {
      const ly = this.depthToScreenY(d, h);
      this.cutawayGfx.beginPath();
      this.cutawayGfx.moveTo(0, ly);
      this.cutawayGfx.lineTo(w, ly);
      this.cutawayGfx.strokePath();
    }

    // Layer D: Impermeable confining clay bedrock (54m+)
    this.cutawayGfx.fillStyle(0x4a3f3a, 1);
    this.cutawayGfx.fillRect(0, yBedrock, w, h - yBedrock);

    // Crisp ground horizon outline
    this.cutawayGfx.lineStyle(2, 0x2a4520, 0.8);
    this.cutawayGfx.beginPath();
    this.cutawayGfx.moveTo(0, groundY - 6);
    this.cutawayGfx.lineTo(w, groundY - 6);
    this.cutawayGfx.strokePath();

    // 3. Live fluctuating blue underground water table!
    const waterY = this.depthToScreenY(this.displayDepthM, h);
    const isShortage = this.gameState.aquifer.townWellStatus === 'dry';

    // Saturated aquifer polygon with animated surface ripple
    this.waterGfx.fillStyle(isShortage ? 0x1674a8 : 0x1e90cc, 0.78);
    this.waterGfx.beginPath();
    this.waterGfx.moveTo(0, yBedrock);
    this.waterGfx.lineTo(0, waterY);
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const px = (i / segs) * w;
      const wave = Math.sin(this.simTime * 2.4 + i * 0.55) * 2.6 + Math.cos(this.simTime * 1.4 - i * 0.3) * 1.4;
      this.waterGfx.lineTo(px, waterY + wave);
    }
    this.waterGfx.lineTo(w, yBedrock);
    this.waterGfx.closePath();
    this.waterGfx.fillPath();

    // Deeper cerulean gradient band in lower aquifer
    const deepY = Math.min(yBedrock, waterY + (yBedrock - waterY) * 0.45);
    this.waterGfx.fillStyle(0x0f5f94, 0.45);
    this.waterGfx.fillRect(0, deepY, w, Math.max(0, yBedrock - deepY));

    // Bright water-table crest highlight line
    this.waterGfx.lineStyle(3, 0x8be2ff, 0.95);
    this.waterGfx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const px = (i / segs) * w;
      const wave = Math.sin(this.simTime * 2.4 + i * 0.55) * 2.6 + Math.cos(this.simTime * 1.4 - i * 0.3) * 1.4;
      if (i === 0) this.waterGfx.moveTo(px, waterY + wave);
      else this.waterGfx.lineTo(px, waterY + wave);
    }
    this.waterGfx.strokePath();

    // 4. Shallow Town Well Depth Threshold Line (28 m)
    const wellY = this.depthToScreenY(this.gameState.aquifer.townWellDepthM, h);
    const dashColor = isShortage ? 0xff4b3e : 0xf2b138;
    const pulseAlpha = isShortage ? 0.65 + 0.35 * Math.sin(this.simTime * 7) : 0.85;
    this.waterGfx.lineStyle(2.5, dashColor, pulseAlpha);
    const dashLen = 12;
    const gapLen = 8;
    for (let x = 58; x < w - 12; x += dashLen + gapLen) {
      this.waterGfx.beginPath();
      this.waterGfx.moveTo(x, wellY);
      this.waterGfx.lineTo(Math.min(w - 12, x + dashLen), wellY);
      this.waterGfx.strokePath();
    }

    // Update aquifer banner label
    const pct = Math.round(
      ((this.gameState.aquifer.volumeM3 - this.gameState.aquifer.minVolumeM3) /
        (this.gameState.aquifer.maxVolumeM3 - this.gameState.aquifer.minVolumeM3)) *
        100,
    );
    this.aquiferBannerText.setText(
      `AQUIFER: ${this.gameState.aquifer.volumeM3.toLocaleString()} m³ (${pct}% capacity · ${this.displayDepthM.toFixed(1)} m depth)`,
    );
    this.aquiferBannerText.setPosition(w * 0.5, Math.min(yBedrock - 18, Math.max(waterY + 24, h - 92)));
  }

  private drawLandmarkBadges(): void {
    const h = this.scale.height;
    const groundY = this.getGroundY(h);
    const showBadges = this.gameState.screen === 'playing';

    for (const lm of this.landmarks) {
      lm.labelBg.clear();
      lm.labelText.setVisible(showBadges);
      lm.subText.setVisible(showBadges);
      if (!showBadges) continue;

      const x = lm.sprite.x;
      const topY = lm.sprite.y - lm.sprite.displayHeight - 18;
      const badgeY = Math.max(76, Math.min(groundY - 54, topY));

      let subStr = '';
      let borderCol = 0x7cd4f8;
      let bgCol = 0x132633;

      if (lm.id === 'town') {
        const st = this.gameState.aquifer.townWellStatus;
        subStr = st === 'dry' ? 'WELLS DRY!' : st === 'low' ? 'WELLS LOW' : 'Wells OK';
        borderCol = st === 'dry' ? 0xff5a4f : st === 'low' ? 0xf5b342 : 0x54d987;
        bgCol = st === 'dry' ? 0x6e1812 : 0x132633;
      } else if (lm.id === 'catchment') {
        subStr = `Lv.${this.gameState.policy.catchmentLevel} · ${Math.round(this.gameState.policy.catchmentStoredM3 / 1000)}k m³`;
        borderCol = 0x4cc4f0;
      } else {
        const farm = this.gameState.farms.find((f) => f.id === lm.id);
        if (farm) {
          const check = farm.verifiedThisYear ? '✓ ' : '';
          const typeLabel = farm.irrigationType === 'pivot' ? `r=${farm.radiusM}m` : `${farm.lengthM}×${farm.widthM}`;
          subStr = `${check}${typeLabel}`;
          const isSelected =
            this.gameState.activeDrawer === 'calculator' && this.gameState.selectedFarmId === farm.id;
          borderCol = isSelected ? 0xffd166 : farm.verifiedThisYear ? 0x54d987 : 0x7cd4f8;
        }
      }

      lm.subText.setText(subStr);
      const boxW = Math.max(lm.labelText.width, lm.subText.width) + 18;
      const boxH = 34;

      lm.labelBg.fillStyle(bgCol, 0.86);
      lm.labelBg.fillRoundedRect(x - boxW / 2, badgeY - boxH / 2, boxW, boxH, 8);
      lm.labelBg.lineStyle(1.5, borderCol, 0.95);
      lm.labelBg.strokeRoundedRect(x - boxW / 2, badgeY - boxH / 2, boxW, boxH, 8);

      lm.labelText.setPosition(x, badgeY - 7);
      lm.subText.setPosition(x, badgeY + 8);
    }
  }

  private drawFlowsAndRain(dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const groundY = this.getGroundY(h);
    const waterY = this.depthToScreenY(this.displayDepthM, h);
    const townWellY = this.depthToScreenY(this.gameState.aquifer.townWellDepthM, h);
    const farmWellY = this.depthToScreenY(48, h);

    this.flowGfx.clear();
    this.rainGfx.clear();

    // 1. Town Shallow Well Borehole Pipe (down to 28m)
    const townLm = this.landmarks.find((l) => l.id === 'town');
    if (townLm) {
      const tx = townLm.sprite.x + 14;
      const isDry = this.gameState.aquifer.townWellStatus === 'dry';
      // Pipe casing
      this.flowGfx.lineStyle(6, 0x3b4d59, 1);
      this.flowGfx.beginPath();
      this.flowGfx.moveTo(tx, groundY);
      this.flowGfx.lineTo(tx, townWellY);
      this.flowGfx.strokePath();

      // Well screen at 28m
      this.flowGfx.fillStyle(isDry ? 0xe6392e : 0x4cc4f0, 1);
      this.flowGfx.fillRoundedRect(tx - 6, townWellY - 10, 12, 14, 3);

      // Animated rising water droplets inside town pipe if submerged
      if (!isDry) {
        for (let i = 0; i < 4; i++) {
          const prog = (this.simTime * 0.55 + i * 0.25) % 1;
          const py = townWellY - prog * (townWellY - groundY);
          this.flowGfx.fillStyle(0xa8ecff, 0.95);
          this.flowGfx.fillCircle(tx, py, 2.5);
        }
      } else {
        // Pulsing red warning ring at exposed well intake
        const rad = 10 + Math.sin(this.simTime * 7) * 4;
        this.flowGfx.lineStyle(2.5, 0xff4b3e, 0.9);
        this.flowGfx.strokeCircle(tx, townWellY - 2, rad);
      }
    }

    // 2. Deep Farm Irrigation Boreholes (down to 48m) + pumping flow dots
    for (const farm of this.gameState.farms) {
      const lm = this.landmarks.find((l) => l.id === farm.id);
      if (!lm) continue;
      const fx = lm.sprite.x;
      const estExt = estimateFarmGrossExtractionM3(farm, this.gameState.policy);

      // Deep borehole casing
      this.flowGfx.lineStyle(5, 0x4d5a63, 0.95);
      this.flowGfx.beginPath();
      this.flowGfx.moveTo(fx, groundY + 2);
      this.flowGfx.lineTo(fx, farmWellY);
      this.flowGfx.strokePath();

      // Pump intake screen
      this.flowGfx.fillStyle(0x2898d4, 1);
      this.flowGfx.fillRoundedRect(fx - 5, farmWellY - 12, 10, 14, 2);

      // Pumping speed proportional to extraction (faster during Year Simulation)
      if (farm.viability > 0 && estExt > 0) {
        const boost = this.yearAnimTimer > 0 ? 2.4 : 1.0;
        const speed = (0.3 + (estExt / 40000) * 0.55) * boost;
        const dots = estExt > 25000 ? 6 : 4;
        for (let i = 0; i < dots; i++) {
          const prog = (this.simTime * speed + i / dots) % 1;
          const py = farmWellY - prog * (farmWellY - groundY);
          this.flowGfx.fillStyle(0x7ee0ff, 0.92);
          this.flowGfx.fillCircle(fx, py, 2.4);
        }

        // Subtle surface sprinkler/drip mist animation
        const mistAlpha = this.yearAnimTimer > 0 ? 0.85 : 0.4;
        this.flowGfx.fillStyle(0x9be6ff, mistAlpha);
        for (let m = -2; m <= 2; m++) {
          const mx = fx + m * 14 + Math.sin(this.simTime * 5 + m) * 2;
          const my = groundY - 12 - Math.abs(Math.sin(this.simTime * 4 + m)) * (farm.irrigationType === 'pivot' ? 14 : 5);
          this.flowGfx.fillCircle(mx, my, 2);
        }
      }
    }

    // 3. Seasonal rainfall & soil infiltration streaks (Wet / Normal or during Year Anim)
    const showRain =
      this.gameState.weather === 'wet' ||
      (this.yearAnimTimer > 0 && this.gameState.weather !== 'drought');
    if (showRain) {
      const intensity = this.gameState.weather === 'wet' ? 1.0 : 0.55;
      const count = Math.floor(this.rainDrops.length * intensity);
      this.rainGfx.lineStyle(1.6, 0xc7eeff, 0.62);
      for (let i = 0; i < count; i++) {
        const d = this.rainDrops[i];
        d.y = (d.y + d.speed * dt) % 1;
        const rx = d.x * w;
        const ry = d.y * (groundY + 4);
        this.rainGfx.beginPath();
        this.rainGfx.moveTo(rx, ry);
        this.rainGfx.lineTo(rx - 3, ry + d.len);
        this.rainGfx.strokePath();
      }

      // Downward percolation droplets in unsaturated soil above water table
      if (waterY > groundY + 18) {
        this.flowGfx.fillStyle(0x52c4f5, 0.65);
        for (let i = 0; i < 12; i++) {
          const px = ((i + 0.5) / 12) * w;
          const prog = (this.simTime * 0.4 + i * 0.19) % 1;
          const py = groundY + 12 + prog * (waterY - groundY - 14);
          this.flowGfx.fillCircle(px, py, 2.2);
        }
      }
    }
  }
}

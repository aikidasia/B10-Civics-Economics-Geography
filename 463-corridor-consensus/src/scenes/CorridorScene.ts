import Phaser from 'phaser';
import { CORRIDOR_SEGMENTS, STAKEHOLDERS } from '../data';
import { CorridorSim } from '../simulation';
import { StakeholderId, VisionType } from '../types';

interface SegmentVisual {
  id: number;
  container: Phaser.GameObjects.Container;
  frameGfx: Phaser.GameObjects.Graphics;
  stampImg: Phaser.GameObjects.Image;
  labelBg: Phaser.GameObjects.Rectangle;
  labelText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface StakeholderPinVisual {
  id: StakeholderId;
  container: Phaser.GameObjects.Container;
  ringGfx: Phaser.GameObjects.Graphics;
  pulseRing: Phaser.GameObjects.Arc;
  portrait: Phaser.GameObjects.Image;
  badgeText: Phaser.GameObjects.Text;
  badgeBg: Phaser.GameObjects.Graphics;
  opposedTag: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface PetitionVisual {
  id: string;
  container: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Arc;
  icon: Phaser.GameObjects.Image;
  baseY: number;
}

const STAMP_KEYS: Record<VisionType, string | null> = {
  empty: null,
  bikeway: 'stamp_bikeway',
  housing: 'stamp_housing',
  park: 'stamp_park',
  compromise: 'stamp_compromise',
  corporate: 'stamp_housing',
};

export class CorridorScene extends Phaser.Scene {
  private sim!: CorridorSim;
  private mapSprite!: Phaser.GameObjects.Image;
  private mapBounds = { x: 0, y: 0, w: 1280, h: 720 };

  private segmentVisuals: SegmentVisual[] = [];
  private stakeholderPins: StakeholderPinVisual[] = [];
  private petitionVisuals: Map<string, PetitionVisual> = new Map();
  private pulseClock = 0;

  private boundOnStateChanged?: () => void;
  private boundOnSegmentUpdated?: (id: number, vision: VisionType) => void;
  private boundOnPetitionCollected?: (marker: { nx: number; ny: number; grantValue: number }) => void;
  private boundOnResize?: (gameSize: Phaser.Structs.Size) => void;

  constructor(sim: CorridorSim) {
    super({ key: 'CorridorScene' });
    this.sim = sim;
  }

  init(data?: { sim?: CorridorSim }): void {
    if (data?.sim) {
      this.sim = data.sim;
    }
    this.segmentVisuals = [];
    this.stakeholderPins = [];
    this.petitionVisuals.clear();
    this.pulseClock = 0;
  }

  preload(): void {
    this.load.image('corridor_map', 'assets/backgrounds/corridor_map.png');
    this.load.image('portrait_commuters', 'assets/sprites/portrait_commuters.png');
    this.load.image('portrait_shops', 'assets/sprites/portrait_shops.png');
    this.load.image('portrait_homeowners', 'assets/sprites/portrait_homeowners.png');
    this.load.image('portrait_youth', 'assets/sprites/portrait_youth.png');
    this.load.image('pin_petition', 'assets/sprites/pin_petition.png');
    this.load.image('stamp_bikeway', 'assets/sprites/stamp_bikeway.png');
    this.load.image('stamp_housing', 'assets/sprites/stamp_housing.png');
    this.load.image('stamp_park', 'assets/sprites/stamp_park.png');
    this.load.image('stamp_compromise', 'assets/sprites/stamp_compromise.png');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#e9dfc9');

    // Full-bleed neighborhood corridor map
    this.mapSprite = this.add.image(0, 0, 'corridor_map').setOrigin(0.5, 0.5).setDepth(0);

    this.buildSegmentVisuals();
    this.buildStakeholderPins();

    this.layoutAll(this.scale.width, this.scale.height);
    this.syncFromSim();

    this.boundOnStateChanged = () => this.syncFromSim();
    this.boundOnSegmentUpdated = (id: number) => this.animateSegmentPop(id);
    this.boundOnPetitionCollected = (marker) => this.playPetitionBurst(marker);
    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutAll(gameSize.width, gameSize.height);
      this.syncFromSim();
    };

    this.sim.on('state-changed', this.boundOnStateChanged);
    this.sim.on('segment-updated', this.boundOnSegmentUpdated);
    this.sim.on('petition-collected', this.boundOnPetitionCollected);
    this.scale.on('resize', this.boundOnResize);

    this.events.once('shutdown', () => {
      if (this.boundOnStateChanged) this.sim.off('state-changed', this.boundOnStateChanged);
      if (this.boundOnSegmentUpdated) this.sim.off('segment-updated', this.boundOnSegmentUpdated);
      if (this.boundOnPetitionCollected) {
        this.sim.off('petition-collected', this.boundOnPetitionCollected);
      }
      if (this.boundOnResize) this.scale.off('resize', this.boundOnResize);
    });
  }

  private mapToWorld(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.mapBounds.x + nx * this.mapBounds.w,
      y: this.mapBounds.y + ny * this.mapBounds.h,
    };
  }

  private layoutAll(viewW: number, viewH: number): void {
    const tex = this.textures.get('corridor_map').getSourceImage();
    const imgW = tex ? tex.width : 2048;
    const imgH = tex ? tex.height : 1024;

    // Cover viewport gently while keeping all 6 segments and 4 pins safely inside the visible frame
    const scaleCover = Math.max(viewW / imgW, viewH / imgH);
    const scaleFit = Math.min(viewW / imgW, viewH / imgH);
    // Blend toward fit on ultra-tall or ultra-wide viewports so all pins stay on-screen
    const useScale = viewW / viewH > 1.45 ? Math.max(scaleFit, scaleCover * 0.92) : scaleFit * 1.06;

    const dispW = imgW * useScale;
    const dispH = imgH * useScale;

    this.mapSprite.setPosition(viewW / 2, viewH / 2);
    this.mapSprite.setDisplaySize(dispW, dispH);

    this.mapBounds = {
      x: viewW / 2 - dispW / 2,
      y: viewH / 2 - dispH / 2,
      w: dispW,
      h: dispH,
    };

    const segW = dispW * 0.142;
    const segH = dispH * 0.145;

    for (const vis of this.segmentVisuals) {
      const cfg = CORRIDOR_SEGMENTS[vis.id];
      const pos = this.mapToWorld(cfg.nx, cfg.ny);
      vis.container.setPosition(pos.x, pos.y);
      vis.hitZone.setSize(segW, segH);
      vis.labelBg.setPosition(0, segH * 0.56);
      vis.labelText.setPosition(0, segH * 0.56);
      this.redrawSegmentVisual(vis, segW, segH);
    }

    const pinScale = Phaser.Math.Clamp(Math.min(viewW, viewH) / 700, 0.62, 1.08);
    for (const pin of this.stakeholderPins) {
      const cfg = STAKEHOLDERS.find((s) => s.id === pin.id)!;
      const pos = this.mapToWorld(cfg.nx, cfg.ny);
      // Clamp pins inside HUD safe zones
      const clampedX = Phaser.Math.Clamp(pos.x, 76, viewW - 76);
      const clampedY = Phaser.Math.Clamp(pos.y, 96, viewH - 120);
      pin.container.setPosition(clampedX, clampedY);
      pin.container.setScale(pinScale);
    }

    for (const pv of this.petitionVisuals.values()) {
      const marker = this.sim.petitions.find((p) => p.id === pv.id);
      if (marker) {
        const pos = this.mapToWorld(marker.nx, marker.ny);
        pv.baseY = Phaser.Math.Clamp(pos.y, 92, viewH - 124);
        pv.container.setPosition(Phaser.Math.Clamp(pos.x, 58, viewW - 58), pv.baseY);
        pv.container.setScale(pinScale);
      }
    }
  }

  private buildSegmentVisuals(): void {
    for (const cfg of CORRIDOR_SEGMENTS) {
      const container = this.add.container(0, 0).setDepth(5);
      const frameGfx = this.add.graphics();
      const stampImg = this.add.image(0, 0, 'stamp_bikeway').setVisible(false);

      const labelBg = this.add
        .rectangle(0, 44, 108, 22, 0xf6f0e2, 0.92)
        .setStrokeStyle(1.5, 0x3b4d50, 0.55);

      const labelText = this.add
        .text(0, 44, cfg.name, {
          fontFamily: 'VarelaUI, sans-serif',
          fontSize: '12px',
          color: '#273437',
          align: 'center',
        })
        .setOrigin(0.5);

      const hitZone = this.add
        .zone(0, 0, 140, 96)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerdown', () => {
        if (this.sim.screen !== 'playing') return;
        this.sim.selectSegment(cfg.id);
      });

      container.add([frameGfx, stampImg, labelBg, labelText, hitZone]);

      this.segmentVisuals.push({
        id: cfg.id,
        container,
        frameGfx,
        stampImg,
        labelBg,
        labelText,
        hitZone,
      });
    }
  }

  private redrawSegmentVisual(vis: SegmentVisual, segW: number, segH: number): void {
    const segState = this.sim.segments[vis.id];
    const isSelected = this.sim.selectedSegmentId === vis.id;

    vis.frameGfx.clear();

    // Base dashed/architectural outline over the abandoned tracks
    const strokeColor = isSelected ? 0xc85c44 : segState.vision === 'empty' ? 0x3b4d50 : 0x2f6c4a;
    const strokeAlpha = isSelected ? 0.98 : segState.vision === 'empty' ? 0.55 : 0.72;
    const fillAlpha = segState.vision === 'empty' ? (isSelected ? 0.24 : 0.12) : 0.08;
    const fillColor = isSelected ? 0xfff8e6 : 0xf6f0e2;

    vis.frameGfx.fillStyle(fillColor, fillAlpha);
    vis.frameGfx.fillRoundedRect(-segW / 2, -segH / 2, segW, segH, 10);

    vis.frameGfx.lineStyle(isSelected ? 3.5 : 2, strokeColor, strokeAlpha);
    vis.frameGfx.strokeRoundedRect(-segW / 2, -segH / 2, segW, segH, 10);

    const stampKey = STAMP_KEYS[segState.vision];
    if (stampKey) {
      if (segState.vision === 'bikeway') {
        vis.frameGfx.fillStyle(0xd8e6d2, 0.92);
        vis.frameGfx.fillRoundedRect(-segW / 2 + 2, -segH / 2 + 2, segW - 4, segH - 4, 8);
      }
      vis.stampImg.setTexture(stampKey).setVisible(true);
      // Preserve stamp proportions nicely inside the corridor strip
      if (segState.vision === 'bikeway') {
        vis.stampImg.setDisplaySize(segW * 0.96, segH * 0.76);
      } else {
        vis.stampImg.setDisplaySize(segW * 0.94, segH * 0.92);
      }
      if (segState.vision === 'corporate') {
        vis.stampImg.setTint(0x9ca5ab);
      } else {
        vis.stampImg.clearTint();
      }
    } else {
      vis.stampImg.setVisible(false);
    }

    vis.labelBg.setSize(Math.max(94, segW * 0.78), 21);
    vis.labelBg.setFillStyle(isSelected ? 0x273437 : 0xf6f0e2, 0.94);
    vis.labelText.setColor(isSelected ? '#fdf8ec' : '#273437');
  }

  private animateSegmentPop(segmentId: number): void {
    const vis = this.segmentVisuals[segmentId];
    if (!vis) return;
    this.tweens.add({
      targets: vis.stampImg,
      scaleX: { from: vis.stampImg.scaleX * 0.8, to: vis.stampImg.scaleX },
      scaleY: { from: vis.stampImg.scaleY * 0.8, to: vis.stampImg.scaleY },
      duration: 210,
      ease: 'Back.easeOut',
    });
  }

  private buildStakeholderPins(): void {
    for (const cfg of STAKEHOLDERS) {
      const container = this.add.container(0, 0).setDepth(15);

      const pulseRing = this.add.circle(0, 0, 42, 0x3f7d58, 0.22);
      const ringGfx = this.add.graphics();

      const portrait = this.add
        .image(0, -2, cfg.portraitKey)
        .setDisplaySize(56, 56);

      // Circular mask feel via crisp parchment ring drawn over edges
      const badgeBg = this.add.graphics();
      const badgeText = this.add
        .text(0, 42, `${cfg.groupName} · 40%`, {
          fontFamily: 'VarelaUI, sans-serif',
          fontSize: '12px',
          color: '#273437',
          align: 'center',
        })
        .setOrigin(0.5);

      const opposedTag = this.add
        .text(0, -45, 'OPPOSED!', {
          fontFamily: 'SpectralDisplay, Georgia, serif',
          fontSize: '12px',
          color: '#ffffff',
          backgroundColor: '#c0392b',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setVisible(false);

      const hitZone = this.add
        .zone(0, 0, 92, 96)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerdown', () => {
        if (this.sim.screen !== 'playing') return;
        this.sim.selectStakeholder(cfg.id);
      });

      container.add([pulseRing, ringGfx, portrait, badgeBg, badgeText, opposedTag, hitZone]);

      this.stakeholderPins.push({
        id: cfg.id,
        container,
        ringGfx,
        pulseRing,
        portrait,
        badgeText,
        badgeBg,
        opposedTag,
        hitZone,
      });
    }
  }

  private syncStakeholderPins(): void {
    for (const pin of this.stakeholderPins) {
      const cfg = STAKEHOLDERS.find((s) => s.id === pin.id)!;
      const rt = this.sim.stakeholders[pin.id];
      const isSelected = this.sim.selectedStakeholderId === pin.id;

      // Color based on active proposal approval
      let ringColor = 0x3f7d58; // green
      if (rt.approval < 45 || rt.organizedOpposition) {
        ringColor = 0xc0392b; // red
      } else if (rt.approval < 60) {
        ringColor = 0xd6962c; // amber
      }

      pin.pulseRing.setFillStyle(ringColor, rt.approval < 45 ? 0.34 : 0.2);

      pin.ringGfx.clear();
      // Warm parchment disc backing
      pin.ringGfx.fillStyle(0xf6f0e2, 0.96);
      pin.ringGfx.fillCircle(0, 0, 33);

      // Outer glowing approval ring track
      pin.ringGfx.lineStyle(6, 0x273437, 0.14);
      pin.ringGfx.strokeCircle(0, 0, 35);

      // Active approval arc
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + (Math.PI * 2 * rt.approval) / 100;
      pin.ringGfx.lineStyle(6, ringColor, 1);
      pin.ringGfx.beginPath();
      pin.ringGfx.arc(0, 0, 35, startAngle, endAngle, false);
      pin.ringGfx.strokePath();

      if (isSelected) {
        pin.ringGfx.lineStyle(2.5, 0x273437, 0.9);
        pin.ringGfx.strokeCircle(0, 0, 41);
      }

      // Pill plate for name + percentage
      const shortName =
        cfg.id === 'homeowners'
          ? 'Homeowners'
          : cfg.id === 'youth'
            ? 'Youth'
            : cfg.groupName;
      pin.badgeText.setText(`${shortName} ${rt.approval}%`);
      const tw = Math.max(98, pin.badgeText.width + 16);
      pin.badgeBg.clear();
      pin.badgeBg.fillStyle(0xf6f0e2, 0.95);
      pin.badgeBg.lineStyle(1.8, ringColor, 0.95);
      pin.badgeBg.fillRoundedRect(-tw / 2, 31, tw, 22, 11);
      pin.badgeBg.strokeRoundedRect(-tw / 2, 31, tw, 22, 11);

      pin.opposedTag.setVisible(rt.organizedOpposition);
    }
  }

  private syncPetitions(): void {
    const activeIds = new Set<string>();
    const viewW = this.scale.width;
    const viewH = this.scale.height;
    const pinScale = Phaser.Math.Clamp(Math.min(viewW, viewH) / 700, 0.62, 1.08);

    for (const marker of this.sim.petitions) {
      if (marker.collected) continue;
      activeIds.add(marker.id);

      if (!this.petitionVisuals.has(marker.id)) {
        const pos = this.mapToWorld(marker.nx, marker.ny);
        const clampedX = Phaser.Math.Clamp(pos.x, 58, viewW - 58);
        const clampedY = Phaser.Math.Clamp(pos.y, 92, viewH - 124);

        const container = this.add.container(clampedX, clampedY).setDepth(18).setScale(pinScale);
        const halo = this.add.circle(0, 0, 28, 0xe8b84b, 0.34);
        const icon = this.add
          .image(0, 0, 'pin_petition')
          .setDisplaySize(44, 44)
          .setInteractive({ useHandCursor: true });

        icon.on('pointerdown', () => {
          this.sim.collectPetition(marker.id);
        });

        container.add([halo, icon]);
        this.petitionVisuals.set(marker.id, {
          id: marker.id,
          container,
          halo,
          icon,
          baseY: clampedY,
        });
      }
    }

    // Remove collected petitions
    for (const [id, pv] of this.petitionVisuals.entries()) {
      if (!activeIds.has(id)) {
        pv.container.destroy();
        this.petitionVisuals.delete(id);
      }
    }
  }

  private playPetitionBurst(marker: { nx: number; ny: number; grantValue: number }): void {
    const pos = this.mapToWorld(marker.nx, marker.ny);
    const x = Phaser.Math.Clamp(pos.x, 60, this.scale.width - 60);
    const y = Phaser.Math.Clamp(pos.y, 92, this.scale.height - 124);

    const floatText = this.add
      .text(x, y - 10, `+1 Verified · +$${marker.grantValue.toFixed(1)}M`, {
        fontFamily: 'SpectralDisplay, Georgia, serif',
        fontSize: '16px',
        color: '#255a3b',
        backgroundColor: '#f6f0e2',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: floatText,
      y: y - 58,
      alpha: 0,
      duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => floatText.destroy(),
    });
  }

  private syncFromSim(): void {
    if (!this.mapBounds.w) return;
    const segW = this.mapBounds.w * 0.142;
    const segH = this.mapBounds.h * 0.145;
    for (const vis of this.segmentVisuals) {
      this.redrawSegmentVisual(vis, segW, segH);
    }
    this.syncStakeholderPins();
    this.syncPetitions();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.pulseClock += dt;
    this.sim.step(dt);

    // Gentle living pulse on stakeholder approval rings
    for (let i = 0; i < this.stakeholderPins.length; i++) {
      const pin = this.stakeholderPins[i];
      const rt = this.sim.stakeholders[pin.id];
      const speed = rt.approval < 45 ? 5.2 : 2.3;
      const amp = rt.approval < 45 ? 0.14 : 0.06;
      const s = 1 + Math.sin(this.pulseClock * speed + i * 1.4) * amp;
      pin.pulseRing.setScale(s);
    }

    // Gentle bobbing on uncollected resident petition clipboards
    let idx = 0;
    for (const pv of this.petitionVisuals.values()) {
      idx += 1;
      pv.container.y = pv.baseY + Math.sin(this.pulseClock * 3.1 + idx * 1.7) * 5;
      pv.halo.setScale(1 + Math.sin(this.pulseClock * 3.8 + idx) * 0.14);
    }
  }
}

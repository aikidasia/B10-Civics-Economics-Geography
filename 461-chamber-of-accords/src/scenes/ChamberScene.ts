import Phaser from 'phaser';
import { P5_VETO_THRESHOLD } from '../gameData';
import { DiplomacySimulation } from '../simulation';
import { AirliftEventPayload, GameStateSnapshot, VoteResultPayload } from '../types';

interface P5Visual {
  id: string;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  badgeBg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  statusText: Phaser.GameObjects.Text;
  optOutCross: Phaser.GameObjects.Graphics;
}

interface BlocVisual {
  id: string;
  seatContainer: Phaser.GameObjects.Container;
  seatSprite: Phaser.GameObjects.Image;
  seatLabel: Phaser.GameObjects.Text;
  seatBarFill: Phaser.GameObjects.Rectangle;
  mapPin: Phaser.GameObjects.Container;
  mapCircle: Phaser.GameObjects.Arc;
  mapPulse: Phaser.GameObjects.Arc;
  mapLabel: Phaser.GameObjects.Text;
}

export class ChamberScene extends Phaser.Scene {
  private sim!: DiplomacySimulation;
  private onReadyCallback?: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private treatyLinesGraphics!: Phaser.GameObjects.Graphics;
  private envoyContainer!: Phaser.GameObjects.Container;
  private envoySprite!: Phaser.GameObjects.Image;
  private envoyHalo!: Phaser.GameObjects.Arc;
  private p5Visuals: P5Visual[] = [];
  private blocVisuals: BlocVisual[] = [];
  private stampContainer!: Phaser.GameObjects.Container;
  private gavelSprite!: Phaser.GameObjects.Image;
  private stampText!: Phaser.GameObjects.Text;

  // Layout metrics updated on resize
  private mapCenterX = 640;
  private mapCenterY = 340;
  private mapRadius = 180;
  private chamberScale = 1;
  private pulseTime = 0;

  private boundStateHandler?: (s: GameStateSnapshot) => void;
  private boundAirliftHandler?: (p: AirliftEventPayload) => void;
  private boundVoteHandler?: (v: VoteResultPayload) => void;
  private boundBlocPulseHandler?: (id: string) => void;

  constructor() {
    super({ key: 'ChamberScene' });
  }

  public init(data: { sim: DiplomacySimulation; onReady?: () => void }): void {
    this.sim = data.sim;
    this.onReadyCallback = data.onReady;
    this.p5Visuals = [];
    this.blocVisuals = [];
    this.pulseTime = 0;
  }

  public preload(): void {
    this.load.image('chamber_bg', 'assets/backgrounds/chamber_bg.png');
    this.load.image('envoy', 'assets/sprites/envoy.png');
    this.load.image('delegate_p5', 'assets/sprites/delegate_p5.png');
    this.load.image('delegate_bloc', 'assets/sprites/delegate_bloc.png');
    this.load.image('airlift_plane', 'assets/sprites/airlift_plane.png');
    this.load.image('gavel', 'assets/sprites/gavel.png');
  }

  public create(): void {
    // Background chamber floor & UN-blue world map
    this.bgImage = this.add.image(0, 0, 'chamber_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Glowing treaty clause arcs & connection lines
    this.treatyLinesGraphics = this.add.graphics().setDepth(5);

    const snap = this.sim.getSnapshot();

    // Create 5 Permanent Council Member visuals
    for (const p5 of snap.p5Members) {
      const container = this.add.container(0, 0).setDepth(15);
      const sprite = this.add.image(0, 0, 'delegate_p5').setOrigin(0.5, 0.5);

      const badgeBg = this.add.graphics();
      badgeBg.fillStyle(0x0f2342, 0.92);
      badgeBg.lineStyle(1.5, 0xc69c49, 1);
      badgeBg.fillRoundedRect(-44, 24, 88, 34, 5);
      badgeBg.strokeRoundedRect(-44, 24, 88, 34, 5);

      const nameText = this.add
        .text(0, 31, `${p5.shortCode} ${p5.approval}%`, {
          fontFamily: 'SpaceMonoUI, monospace',
          fontSize: '11px',
          color: '#F5F0E6',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0.5);

      const barBg = this.add.rectangle(0, 43, 72, 6, 0x263f63).setOrigin(0.5, 0.5);
      const barFill = this.add.rectangle(-36, 43, 40, 6, 0x009edb).setOrigin(0, 0.5);

      const statusText = this.add
        .text(0, 52, 'ABSTAIN', {
          fontFamily: 'SpaceMonoUI, monospace',
          fontSize: '9px',
          color: '#FFE082',
        })
        .setOrigin(0.5, 0.5);

      const optOutCross = this.add.graphics();
      optOutCross.lineStyle(4, 0xc93b34, 0.95);
      optOutCross.lineBetween(-26, -26, 26, 26);
      optOutCross.lineBetween(26, -26, -26, 26);
      optOutCross.setVisible(false);

      container.add([sprite, optOutCross, badgeBg, nameText, barBg, barFill, statusText]);
      this.p5Visuals.push({
        id: p5.id,
        container,
        sprite,
        badgeBg,
        nameText,
        barBg,
        barFill,
        statusText,
        optOutCross,
      });
    }

    // Create 4 Regional Voting Bloc visuals (wing seats + map pins)
    for (const bloc of snap.blocs) {
      const seatContainer = this.add.container(0, 0).setDepth(14);
      const seatSprite = this.add.image(0, 0, 'delegate_bloc').setOrigin(0.5, 0.5);

      const plate = this.add.graphics();
      plate.fillStyle(0x1a365d, 0.92);
      plate.lineStyle(1.5, 0x009edb, 1);
      plate.fillRoundedRect(-48, 24, 96, 30, 5);
      plate.strokeRoundedRect(-48, 24, 96, 30, 5);

      const seatLabel = this.add
        .text(0, 33, `${bloc.shortName} ${bloc.support}%`, {
          fontFamily: 'SpaceMonoUI, monospace',
          fontSize: '10px',
          color: '#F5F0E6',
        })
        .setOrigin(0.5, 0.5);

      const seatBarBg = this.add.rectangle(0, 45, 78, 5, 0x263f63).setOrigin(0.5, 0.5);
      const seatBarFill = this.add.rectangle(-39, 45, 42, 5, 0x238b5f).setOrigin(0, 0.5);

      seatContainer.add([seatSprite, plate, seatLabel, seatBarBg, seatBarFill]);
      seatContainer.setInteractive(
        new Phaser.Geom.Rectangle(-52, -36, 104, 92),
        Phaser.Geom.Rectangle.Contains
      );
      seatContainer.on('pointerdown', () => this.handleBlocInteraction(bloc.id));

      // World map hotspot pin
      const mapPin = this.add.container(0, 0).setDepth(16);
      const mapPulse = this.add.circle(0, 0, 18, 0x009edb, 0.25);
      const mapCircle = this.add.circle(0, 0, 11, 0x009edb, 0.92).setStrokeStyle(2, 0xf5f0e6);
      const mapLabel = this.add
        .text(0, 18, bloc.shortName.toUpperCase(), {
          fontFamily: 'SpaceMonoUI, monospace',
          fontSize: '9px',
          color: '#FFFFFF',
          backgroundColor: 'rgba(15,35,66,0.82)',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5, 0.5);

      mapPin.add([mapPulse, mapCircle, mapLabel]);
      mapPin.setInteractive(
        new Phaser.Geom.Circle(0, 0, 26),
        Phaser.Geom.Circle.Contains
      );
      mapPin.on('pointerdown', () => this.handleBlocInteraction(bloc.id));

      this.blocVisuals.push({
        id: bloc.id,
        seatContainer,
        seatSprite,
        seatLabel,
        seatBarFill,
        mapPin,
        mapCircle,
        mapPulse,
        mapLabel,
      });
    }

    // Player Envoy at bottom focal point of the semicircular table
    this.envoyContainer = this.add.container(0, 0).setDepth(18);
    this.envoyHalo = this.add.circle(0, 0, 38, 0x009edb, 0.18).setStrokeStyle(2, 0xc69c49, 0.9);
    this.envoySprite = this.add.image(0, 0, 'envoy').setOrigin(0.5, 0.5);
    const envoyTagBg = this.add.graphics();
    envoyTagBg.fillStyle(0x0f2342, 0.94);
    envoyTagBg.lineStyle(1.5, 0xc69c49, 1);
    envoyTagBg.fillRoundedRect(-52, 26, 104, 20, 4);
    envoyTagBg.strokeRoundedRect(-52, 26, 104, 20, 4);
    const envoyTag = this.add
      .text(0, 36, 'YOUR ENVOY', {
        fontFamily: 'SpaceMonoUI, monospace',
        fontSize: '10px',
        color: '#FFE082',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5);
    this.envoyContainer.add([this.envoyHalo, this.envoySprite, envoyTagBg, envoyTag]);

    // Dramatic Gavel & Stamp overlay for Vetoes / Ratifications
    this.stampContainer = this.add.container(0, 0).setDepth(40).setVisible(false);
    this.gavelSprite = this.add.image(0, -18, 'gavel').setOrigin(0.5, 0.5).setScale(0.55);
    this.stampText = this.add
      .text(0, 56, 'VETOED', {
        fontFamily: 'SpectralTitle, serif',
        fontSize: '42px',
        color: '#FFD2CF',
        stroke: '#5C110D',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5);
    this.stampContainer.add([this.gavelSprite, this.stampText]);

    // Subscribe to simulation events
    this.boundStateHandler = (s) => this.syncVisuals(s);
    this.boundAirliftHandler = (p) => this.playAirliftAnimation(p);
    this.boundVoteHandler = (v) => this.playVoteAnimation(v);
    this.boundBlocPulseHandler = (id) => this.playBlocPulse(id);

    this.sim.on('stateChanged', this.boundStateHandler);
    this.sim.on('airlift', this.boundAirliftHandler);
    this.sim.on('voteResult', this.boundVoteHandler);
    this.sim.on('blocPulse', this.boundBlocPulseHandler);

    // Responsive layout
    this.layout(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      if (this.boundStateHandler) this.sim.off('stateChanged', this.boundStateHandler);
      if (this.boundAirliftHandler) this.sim.off('airlift', this.boundAirliftHandler);
      if (this.boundVoteHandler) this.sim.off('voteResult', this.boundVoteHandler);
      if (this.boundBlocPulseHandler) this.sim.off('blocPulse', this.boundBlocPulseHandler);
    });

    this.syncVisuals(snap);
    this.onReadyCallback?.();
  }

  public update(_time: number, delta: number): void {
    this.pulseTime += delta * 0.003;
    const pulse = 1 + Math.sin(this.pulseTime * 2.2) * 0.14;
    if (this.envoyHalo) {
      this.envoyHalo.setScale(0.95 + Math.sin(this.pulseTime * 1.4) * 0.05);
    }

    const snap = this.sim.getSnapshot();
    for (const bv of this.blocVisuals) {
      const data = snap.blocs.find((b) => b.id === bv.id);
      if (!data) continue;
      if (data.crisisSeverity > 0 || snap.targetMode !== 'none') {
        bv.mapPulse.setScale(pulse * 1.35);
        bv.mapPulse.setAlpha(0.25 + Math.abs(Math.sin(this.pulseTime * 2.5)) * 0.35);
      } else {
        bv.mapPulse.setScale(1.0);
        bv.mapPulse.setAlpha(0.18);
      }
    }
  }

  private handleBlocInteraction(blocId: string): void {
    const snap = this.sim.getSnapshot();
    if (snap.screen !== 'playing') return;
    if (snap.targetMode === 'airlift') {
      this.sim.dispatchAirlift(blocId);
    } else {
      // Direct tap on a bloc or map hotspot defaults to Lobbying (or Airlift if in airlift mode)
      this.sim.lobbyBloc(blocId);
    }
  }

  private layout(width: number, height: number): void {
    const topSafe = height < 480 ? 44 : 68;
    const bottomSafe = height < 480 ? 104 : 174;
    const availH = Math.max(210, height - topSafe - bottomSafe);
    const centerX = width * 0.5;
    const centerY = topSafe + availH * 0.48;

    this.mapCenterX = centerX;
    this.mapCenterY = centerY;

    // Cover background cleanly while keeping central globe centered in the playable chamber window
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(centerX, centerY).setScale(bgScale);

    // Globe radius fits cleanly within the available middle band
    this.mapRadius = Math.min(availH * 0.34, width * 0.21);
    this.chamberScale = Phaser.Math.Clamp(this.mapRadius / 155, 0.5, 1.02);

    // Position 5 P5 members along the upper horseshoe arc (-152 deg to -28 deg)
    const arcRadius = this.mapRadius * 1.42;
    const p5AnglesDeg = [-152, -121, -90, -59, -28];
    this.p5Visuals.forEach((pv, idx) => {
      const rad = Phaser.Math.DegToRad(p5AnglesDeg[idx]);
      const px = centerX + Math.cos(rad) * arcRadius;
      const py = centerY + Math.sin(rad) * arcRadius * 0.86;
      pv.container.setPosition(px, py).setScale(this.chamberScale);
      pv.sprite.setScale(0.28);
      // Slight inward angle while keeping badges upright
      pv.sprite.setRotation(rad + Math.PI * 0.5);
    });

    // Position 4 Regional Bloc seats on left & right wings
    const wingXOffset = Math.min(width * 0.39, this.mapRadius * 2.18);
    const wingYOffsets = [-this.mapRadius * 0.2, this.mapRadius * 0.44];
    const snap = this.sim.getSnapshot();
    this.blocVisuals.forEach((bv) => {
      const data = snap.blocs.find((b) => b.id === bv.id);
      if (!data) return;
      const dir = data.seatSide === 'left' ? -1 : 1;
      const sx = centerX + dir * wingXOffset;
      const sy = centerY + wingYOffsets[data.seatSlot];
      bv.seatContainer.setPosition(sx, sy).setScale(this.chamberScale);
      bv.seatSprite.setScale(0.26);
      bv.seatSprite.setRotation(dir < 0 ? -Math.PI * 0.35 : Math.PI * 0.35);

      // Map hotspot pin inside the central UN-blue globe
      const mx = centerX + data.mapOffsetX * this.mapRadius;
      const my = centerY + data.mapOffsetY * this.mapRadius;
      bv.mapPin.setPosition(mx, my).setScale(Math.max(0.72, this.chamberScale));
    });

    // Player Envoy at bottom focal podium with full clearance above bottom console
    const envoyY = Math.min(height - bottomSafe - 46 * this.chamberScale, centerY + this.mapRadius * 1.04);
    this.envoyContainer
      .setPosition(centerX, envoyY)
      .setScale(this.chamberScale);
    this.envoySprite.setScale(0.28);

    this.stampContainer.setPosition(centerX, centerY);

    this.drawTreatyLines(snap);
  }

  private syncVisuals(snap: GameStateSnapshot): void {
    // Update P5 seats
    for (const pv of this.p5Visuals) {
      const m = snap.p5Members.find((x) => x.id === pv.id);
      if (!m) continue;
      pv.nameText.setText(`${m.shortCode} ${m.approval}%`);
      pv.barFill.setDisplaySize(Math.max(2, (m.approval / 100) * 72), 6);

      if (m.optedOut) {
        pv.barFill.setFillStyle(0xc93b34);
        pv.statusText.setText('OPTED OUT').setColor('#FF8A80');
        pv.sprite.setAlpha(0.55);
        pv.optOutCross.setVisible(true);
      } else if (m.approval < P5_VETO_THRESHOLD) {
        pv.barFill.setFillStyle(0xc93b34);
        pv.statusText.setText('VETO RISK').setColor('#FF8A80');
        pv.sprite.setAlpha(1);
        pv.optOutCross.setVisible(false);
      } else if (m.approval < 65) {
        pv.barFill.setFillStyle(0xd9822b);
        pv.statusText.setText('ABSTAIN').setColor('#FFE082');
        pv.sprite.setAlpha(1);
        pv.optOutCross.setVisible(false);
      } else {
        pv.barFill.setFillStyle(0x238b5f);
        pv.statusText.setText('SUPPORT').setColor('#8CF0C2');
        pv.sprite.setAlpha(1);
        pv.optOutCross.setVisible(false);
      }
    }

    // Update Regional Blocs & Map Pins
    for (const bv of this.blocVisuals) {
      const b = snap.blocs.find((x) => x.id === bv.id);
      if (!b) continue;
      bv.seatLabel.setText(`${b.shortName} ${b.support}%`);
      bv.seatBarFill.setDisplaySize(Math.max(2, (b.support / 100) * 78), 5);
      const fillColor = b.crisisSeverity > 0 ? 0xc93b34 : b.support >= 65 ? 0x238b5f : 0x009edb;
      bv.seatBarFill.setFillStyle(fillColor);
      bv.mapCircle.setFillStyle(fillColor, 0.95);
      bv.mapPulse.setFillStyle(b.crisisSeverity > 0 ? 0xc93b34 : 0x009edb, 0.35);
      bv.mapLabel.setText(b.crisisSeverity > 0 ? `! ${b.shortName.toUpperCase()}` : b.shortName.toUpperCase());
    }

    this.drawTreatyLines(snap);
  }

  private drawTreatyLines(snap: GameStateSnapshot): void {
    if (!this.treatyLinesGraphics) return;
    this.treatyLinesGraphics.clear();

    const activeAccord = snap.accords[snap.activeAccordId];
    const lineColor = activeAccord.ratified
      ? 0x238b5f
      : activeAccord.sovereignSafeguard
      ? 0x009edb
      : 0xd9822b;

    // Subtle glowing ring around central globe
    this.treatyLinesGraphics.lineStyle(2.5, lineColor, 0.55);
    this.treatyLinesGraphics.strokeCircle(this.mapCenterX, this.mapCenterY, this.mapRadius * 1.03);

    // Draw diplomatic connection beams from envoy to supporting P5 seats
    const ex = this.envoyContainer.x;
    const ey = this.envoyContainer.y - 12;

    for (const pv of this.p5Visuals) {
      const m = snap.p5Members.find((x) => x.id === pv.id);
      if (!m || m.optedOut) continue;
      const alpha = m.approval >= P5_VETO_THRESHOLD ? 0.35 : 0.14;
      const color = m.approval >= P5_VETO_THRESHOLD ? 0x009edb : 0xc93b34;
      this.treatyLinesGraphics.lineStyle(2, color, alpha);
      this.treatyLinesGraphics.lineBetween(ex, ey, pv.container.x, pv.container.y);
    }
  }

  private playBlocPulse(blocId: string): void {
    const bv = this.blocVisuals.find((b) => b.id === blocId);
    if (!bv) return;
    const ring = this.add
      .circle(bv.mapPin.x, bv.mapPin.y, 14, 0x009edb, 0)
      .setStrokeStyle(3, 0x8cf0c2, 1)
      .setDepth(25);
    this.tweens.add({
      targets: ring,
      scale: 2.8,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private playAirliftAnimation(payload: AirliftEventPayload): void {
    const startX = this.envoyContainer.x;
    const startY = this.envoyContainer.y - 20;
    const endX = this.mapCenterX + payload.toOffsetX * this.mapRadius;
    const endY = this.mapCenterY + payload.toOffsetY * this.mapRadius;
    const ctrlX = (startX + endX) * 0.5 + (endX > startX ? -45 : 45);
    const ctrlY = Math.min(startY, endY) - 65;

    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(startX, startY),
      new Phaser.Math.Vector2(ctrlX, ctrlY),
      new Phaser.Math.Vector2(endX, endY)
    );

    const pathGfx = this.add.graphics().setDepth(24);
    pathGfx.lineStyle(2.5, 0x8cf0c2, 0.85);
    curve.draw(pathGfx, 28);

    const plane = this.add
      .image(startX, startY, 'airlift_plane')
      .setDepth(28)
      .setScale(0.22 * this.chamberScale);

    const progress = { t: 0 };
    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 1150,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const pt = curve.getPoint(progress.t);
        const tangent = curve.getTangent(progress.t);
        plane.setPosition(pt.x, pt.y);
        // Sprite nose points left in source PNG -> add Math.PI
        plane.setRotation(Math.atan2(tangent.y, tangent.x) + Math.PI);
      },
      onComplete: () => {
        plane.destroy();
        // Cargo drop ripple + agency tag
        const ripple = this.add
          .circle(endX, endY, 12, 0x009edb, 0.25)
          .setStrokeStyle(3, 0x8cf0c2, 1)
          .setDepth(27);
        const dropLabel = this.add
          .text(endX, endY - 16, `${payload.agency} AID DELIVERED`, {
            fontFamily: 'SpaceMonoUI, monospace',
            fontSize: '11px',
            color: '#C7F9E3',
            backgroundColor: 'rgba(15,35,66,0.9)',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(29);

        this.tweens.add({
          targets: ripple,
          scale: 3.2,
          alpha: 0,
          duration: 650,
          onComplete: () => ripple.destroy(),
        });
        this.tweens.add({
          targets: [dropLabel, pathGfx],
          alpha: 0,
          y: '-=18',
          duration: 1100,
          delay: 350,
          onComplete: () => {
            dropLabel.destroy();
            pathGfx.destroy();
          },
        });
      },
    });
  }

  private playVoteAnimation(result: VoteResultPayload): void {
    if (result.outcome === 'tabled') return;

    this.stampContainer.setVisible(true).setAlpha(1).setScale(1.45);
    if (result.outcome === 'vetoed') {
      this.stampText
        .setText(`VETOED · ${result.vetoMember?.shortCode ?? 'P5'}`)
        .setColor('#FFD2CF')
        .setStroke('#6B130E', 6);
      this.cameras.main.shake(260, 0.011);
    } else {
      this.stampText
        .setText('ACCORD RATIFIED')
        .setColor('#C7F9E3')
        .setStroke('#134E36', 6);
      this.cameras.main.flash(220, 220, 248, 255, false);
    }

    this.gavelSprite.setAngle(-32);
    this.tweens.add({
      targets: this.gavelSprite,
      angle: 14,
      duration: 140,
      ease: 'Back.easeIn',
      yoyo: false,
    });
    this.tweens.add({
      targets: this.stampContainer,
      scale: 1.0,
      duration: 180,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.stampContainer,
          alpha: 0,
          duration: 420,
          delay: 950,
          onComplete: () => {
            this.stampContainer.setVisible(false);
          },
        });
      },
    });
  }
}

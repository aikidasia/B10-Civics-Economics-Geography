import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { CASES } from '../data/cases';
import { CourtAudio } from '../audio';
import {
  BurdenStandard,
  CaseData,
  CaseResult,
  ExhibitData,
  ExhibitPlacement,
  GameStateSnapshot,
  JurorData,
  VerdictChoice,
} from '../types';

interface FolderVisual {
  exhibit: ExhibitData;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  idText: Phaser.GameObjects.Text;
  titleText: Phaser.GameObjects.Text;
  stampBadge: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  baseRotation: number;
  placement: ExhibitPlacement;
}

interface JurorVisual {
  data: JurorData;
  container: Phaser.GameObjects.Container;
  portrait: Phaser.GameObjects.Sprite;
  ring: Phaser.GameObjects.Arc;
  nameText: Phaser.GameObjects.Text;
  votePillBg: Phaser.GameObjects.Rectangle;
  votePillText: Phaser.GameObjects.Text;
  holdoutBadge: Phaser.GameObjects.Text;
  currentVote: 'affirm' | 'acquit' | 'undecided';
}

export class DeliberationScene extends Phaser.Scene {
  public bus!: EventEmitter;
  public audio!: CourtAudio;

  // Game progression state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private caseIndex = 0;
  private reputation = 100;
  private results: CaseResult[] = [];
  private selectedExhibitId: string | null = null;
  private placements: Map<string, ExhibitPlacement> = new Map();
  private hearsayWarnedIds: Set<string> = new Set();
  private proofPercent = 20;
  private targetScaleAngle = 0;
  private currentScaleAngle = 0;
  private elapsedTime = 0;
  private paused = false;

  // Display objects
  private bgTable!: Phaser.GameObjects.Image;
  private lampGlow!: Phaser.GameObjects.Arc;
  private scaleContainer!: Phaser.GameObjects.Container;
  private scaleSprite!: Phaser.GameObjects.Image;
  private scaleDropRing!: Phaser.GameObjects.Arc;
  private scaleLabel!: Phaser.GameObjects.Text;
  private scaleCountText!: Phaser.GameObjects.Text;

  private trayContainer!: Phaser.GameObjects.Container;
  private traySprite!: Phaser.GameObjects.Image;
  private trayDropRing!: Phaser.GameObjects.Rectangle;
  private trayLabel!: Phaser.GameObjects.Text;
  private trayCountText!: Phaser.GameObjects.Text;

  private gavelContainer!: Phaser.GameObjects.Container;
  private gavelSprite!: Phaser.GameObjects.Image;
  private gavelLabel!: Phaser.GameObjects.Text;

  private folders: FolderVisual[] = [];
  private jurors: JurorVisual[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DeliberationScene' });
  }

  public init(data: { bus?: EventEmitter; audio?: CourtAudio }): void {
    if (data?.bus) this.bus = data.bus;
    if (data?.audio) this.audio = data.audio;
    this.screen = 'title';
    this.caseIndex = 0;
    this.reputation = 100;
    this.results = [];
    this.selectedExhibitId = null;
    this.placements.clear();
    this.hearsayWarnedIds.clear();
    this.proofPercent = 20;
    this.elapsedTime = 0;
    this.paused = false;
  }

  public preload(): void {
    this.load.image('oak_table', 'assets/backgrounds/oak_table.png');
    this.load.image('folder_manila', 'assets/sprites/folder_manila.png');
    this.load.image('brass_scale', 'assets/sprites/brass_scale.png');
    this.load.image('reject_tray', 'assets/sprites/reject_tray.png');
    this.load.image('gavel', 'assets/sprites/gavel.png');
    this.load.spritesheet('juror_portraits', 'assets/sprites/juror_portraits_4x2.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  public create(): void {
    this.folders = [];
    this.jurors = [];

    // 1. Background oak deliberation table
    this.bgTable = this.add.image(0, 0, 'oak_table').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm overhead banker's lamp spotlight
    this.lampGlow = this.add
      .circle(0, 0, 320, 0xffd78a, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    // 2. Calibrated Brass Scale centerpiece
    this.scaleContainer = this.add.container(0, 0).setDepth(10);
    this.scaleDropRing = this.add
      .circle(0, 0, 92, 0xd4a44a, 0.08)
      .setStrokeStyle(2.5, 0xf0cc7c, 0.55);
    this.scaleSprite = this.add.image(0, -6, 'brass_scale').setOrigin(0.5, 0.5);
    this.scaleLabel = this.add
      .text(0, 82, 'PROOF SCALE', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#f6eedc',
        backgroundColor: '#23140ccc',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);
    this.scaleCountText = this.add
      .text(0, 102, '0 Exhibits Weighed', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '12px',
        color: '#f0cc7c',
        stroke: '#1b1009',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.scaleContainer.add([
      this.scaleDropRing,
      this.scaleSprite,
      this.scaleLabel,
      this.scaleCountText,
    ]);

    // 3. Inadmissible Reject Tray
    this.trayContainer = this.add.container(0, 0).setDepth(10);
    this.trayDropRing = this.add
      .rectangle(0, 0, 146, 126, 0x9e2420, 0.08)
      .setStrokeStyle(2, 0xd95b52, 0.55);
    this.traySprite = this.add.image(0, 0, 'reject_tray').setOrigin(0.5, 0.5);
    this.trayLabel = this.add
      .text(0, 56, 'INADMISSIBLE', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#ffd9d4',
        backgroundColor: '#7a1916dd',
        padding: { x: 7, y: 2 },
      })
      .setOrigin(0.5);
    this.trayCountText = this.add
      .text(0, 74, '0 Excluded', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '12px',
        color: '#f5d5cf',
        stroke: '#1b1009',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.trayContainer.add([
      this.trayDropRing,
      this.traySprite,
      this.trayLabel,
      this.trayCountText,
    ]);

    // 4. Courtroom Gavel (interactive shortcut to open Verdict Form)
    this.gavelContainer = this.add.container(0, 0).setDepth(12);
    this.gavelSprite = this.add
      .image(0, 0, 'gavel')
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.gavelLabel = this.add
      .text(0, 56, 'VERDICT GAVEL', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#f6eedc',
        backgroundColor: '#3e2415dd',
        padding: { x: 7, y: 2 },
      })
      .setOrigin(0.5);
    this.gavelContainer.add([this.gavelSprite, this.gavelLabel]);

    this.gavelSprite.on('pointerdown', () => {
      if (this.screen !== 'playing') return;
      this.audio?.playSfx('click');
      this.bus?.emit('request-verdict-modal');
    });
    this.gavelSprite.on('pointerover', () => {
      if (this.screen !== 'playing') return;
      this.tweens.add({ targets: this.gavelContainer, scale: 1.07, duration: 120 });
    });
    this.gavelSprite.on('pointerout', () => {
      this.tweens.add({ targets: this.gavelContainer, scale: 1.0, duration: 120 });
    });

    // Global drag handlers
    this.input.on(
      'dragstart',
      (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Container) => {
        if (this.screen !== 'playing') return;
        const exId = gameObject.getData('exhibitId') as string | undefined;
        if (!exId) return;
        this.selectExhibit(exId);
        gameObject.setDepth(50);
        this.tweens.add({ targets: gameObject, scale: 1.12, angle: 0, duration: 100 });
        this.audio?.playSfx('paper', { volume: 0.65 });
      }
    );

    this.input.on(
      'drag',
      (
        _pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.Container,
        dragX: number,
        dragY: number
      ) => {
        if (this.screen !== 'playing') return;
        gameObject.setPosition(dragX, dragY);
        const overScale = this.isOverScale(dragX, dragY);
        const overTray = this.isOverTray(dragX, dragY);
        this.scaleDropRing.setFillStyle(0xd4a44a, overScale ? 0.28 : 0.08);
        this.trayDropRing.setFillStyle(0x9e2420, overTray ? 0.34 : 0.08);
      }
    );

    this.input.on(
      'dragend',
      (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Container) => {
        if (this.screen !== 'playing') return;
        this.scaleDropRing.setFillStyle(0xd4a44a, 0.08);
        this.trayDropRing.setFillStyle(0x9e2420, 0.08);
        const exId = gameObject.getData('exhibitId') as string | undefined;
        if (!exId) return;
        const folder = this.folders.find((f) => f.exhibit.id === exId);
        if (!folder) return;

        if (this.isOverTray(gameObject.x, gameObject.y)) {
          this.placeExhibit(exId, 'rejected');
        } else if (this.isOverScale(gameObject.x, gameObject.y)) {
          // Default drop on scale uses exhibit's natural side (or prosecution if inadmissible so warning triggers)
          const side: ExhibitPlacement =
            folder.exhibit.side === 'defense' ? 'defense' : 'prosecution';
          this.placeExhibit(exId, side);
        } else {
          // Snap back smoothly to current slot
          this.snapFolderToSlot(folder);
        }
      }
    );

    // Load Case 1 visually behind the title screen so the live table is immediately rich
    this.buildCaseVisuals(CASES[0]);
    this.layoutAll(this.scale.width, this.scale.height);

    // Responsive resize handling
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutAll(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.bus?.emit('scene-ready');
  }

  public update(_time: number, delta: number): void {
    if (this.paused) return;
    this.stepSimulation(delta / 1000);
  }

  public stepSimulation(dtSeconds: number): void {
    const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
    this.elapsedTime += dt;

    // Gentle lamp breathing
    if (this.lampGlow) {
      this.lampGlow.setAlpha(0.065 + Math.sin(this.elapsedTime * 1.3) * 0.02);
    }

    // Smooth spring tilt on the brass scale based on proof percentage
    const neutralOffset = (this.proofPercent - 50) / 50; // -1 to +1
    const ambientSway = Math.sin(this.elapsedTime * 1.6) * 0.015;
    this.targetScaleAngle = Phaser.Math.Clamp(neutralOffset * 0.16, -0.18, 0.18) + ambientSway;
    this.currentScaleAngle += (this.targetScaleAngle - this.currentScaleAngle) * Math.min(1, dt * 6);
    if (this.scaleSprite) {
      this.scaleSprite.setRotation(this.currentScaleAngle);
    }
  }

  public startNewSession(): void {
    this.screen = 'playing';
    this.caseIndex = 0;
    this.reputation = 100;
    this.results = [];
    this.loadCase(0);
    this.audio?.unlockAndStartBgm();
    this.audio?.playSfx('gavel', { volume: 0.75 });
  }

  public loadCase(index: number): void {
    this.caseIndex = index;
    const c = this.getCurrentCase();
    this.selectedExhibitId = null;
    this.placements.clear();
    this.hearsayWarnedIds.clear();
    this.proofPercent = c.baselineProof;

    this.buildCaseVisuals(c);
    this.layoutAll(this.scale.width, this.scale.height);
    this.recomputeProofAndJurors(false);

    // Auto-select first exhibit for smooth onboarding
    if (c.exhibits.length > 0) {
      this.selectExhibit(c.exhibits[0].id, true);
    }

    this.bus?.emit('case-loaded', {
      caseData: c,
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
      reputation: this.reputation,
    });
    this.emitFullState();
  }

  public getCurrentCase(): CaseData {
    return CASES[Phaser.Math.Clamp(this.caseIndex, 0, CASES.length - 1)];
  }

  public getSelectedExhibit(): ExhibitData | null {
    if (!this.selectedExhibitId) return null;
    return this.getCurrentCase().exhibits.find((e) => e.id === this.selectedExhibitId) ?? null;
  }

  public getPlacement(exhibitId: string): ExhibitPlacement {
    return this.placements.get(exhibitId) ?? 'table';
  }

  public selectExhibit(exhibitId: string, silent = false): void {
    this.selectedExhibitId = exhibitId;
    for (const f of this.folders) {
      const selected = f.exhibit.id === exhibitId;
      f.sprite.setTint(selected ? 0xfff3c4 : 0xffffff);
      f.container.setDepth(selected ? 28 : f.placement === 'table' ? 18 : 14);
    }
    if (!silent) {
      this.audio?.playSfx('paper', { volume: 0.55 });
    }
    const ex = this.getSelectedExhibit();
    this.bus?.emit('exhibit-selected', {
      exhibit: ex,
      placement: ex ? this.getPlacement(ex.id) : 'table',
    });
  }

  public placeExhibit(exhibitId: string, placement: ExhibitPlacement): void {
    const c = this.getCurrentCase();
    const ex = c.exhibits.find((e) => e.id === exhibitId);
    const folder = this.folders.find((f) => f.exhibit.id === exhibitId);
    if (!ex || !folder) return;

    this.placements.set(exhibitId, placement);
    folder.placement = placement;

    // Check inadmissible hearsay error if placed on scale
    if (ex.inadmissible && (placement === 'prosecution' || placement === 'defense')) {
      this.audio?.playSfx('warning');
      if (!this.hearsayWarnedIds.has(ex.id)) {
        this.hearsayWarnedIds.add(ex.id);
        this.reputation = Math.max(0, this.reputation - 8);
      }
      this.bus?.emit('judicial-notice', {
        text: `Judicial Warning (-8 Rep): "${ex.title}" is ${ex.rulingNote} Stamp it INADMISSIBLE instead!`,
        isWarning: true,
      });
      this.cameras.main.shake(180, 0.004);
    } else if (placement === 'rejected') {
      this.audio?.playSfx('reject');
      this.spawnStampBurst(this.trayContainer.x, this.trayContainer.y, 0xc9332b);
      if (ex.inadmissible) {
        this.bus?.emit('judicial-notice', {
          text: `Properly Excluded: "${ex.title}" stamped INADMISSIBLE and removed from deliberation.`,
          isWarning: false,
        });
      } else {
        this.bus?.emit('judicial-notice', {
          text: `Note: "${ex.title}" is actually admissible evidence. You can return it to the table if needed.`,
          isWarning: true,
        });
      }
    } else if (placement === 'prosecution') {
      this.audio?.playSfx('scale_up');
      this.spawnStampBurst(this.scaleContainer.x, this.scaleContainer.y, 0xd4a44a);
      this.bus?.emit('judicial-notice', {
        text: `Weighed for ${c.courtType === 'criminal' ? 'Prosecution' : 'Plaintiff'}: "${ex.title}".`,
        isWarning: false,
      });
    } else if (placement === 'defense') {
      this.audio?.playSfx('scale_down');
      this.spawnStampBurst(this.scaleContainer.x, this.scaleContainer.y, 0x4f7ea8);
      this.bus?.emit('judicial-notice', {
        text: `Weighed for Defense: "${ex.title}".`,
        isWarning: false,
      });
    } else {
      this.audio?.playSfx('paper');
    }

    this.updateFolderBadge(folder);
    this.snapFolderToSlot(folder);
    this.recomputeProofAndJurors(true);
    this.selectExhibit(exhibitId, true);
    this.emitFullState();
  }

  public submitVerdict(chosenVerdict: VerdictChoice, chosenStandard: BurdenStandard): CaseResult {
    const c = this.getCurrentCase();

    // Animate gavel strike!
    this.playGavelStrike();

    const hearsayExhibits = c.exhibits.filter((e) => e.inadmissible);
    const hearsayCaught = hearsayExhibits.filter(
      (e) => this.placements.get(e.id) === 'rejected'
    ).length;
    const hearsayOnScale = hearsayExhibits.filter((e) => {
      const p = this.placements.get(e.id);
      return p === 'prosecution' || p === 'defense';
    }).length;

    const wrongStandard = chosenStandard !== c.requiredStandard;
    const isHung = chosenVerdict === 'hung_jury';
    const isCorrectVerdict = chosenVerdict === c.correctVerdict && !wrongStandard;

    const affirming = this.getAffirmingJurorCount();
    const criminalUnanimityError =
      c.courtType === 'criminal' && chosenVerdict === 'guilty' && affirming < 6;
    const criminalThresholdError =
      c.courtType === 'criminal' && chosenVerdict === 'guilty' && this.proofPercent < c.thresholdPercent;

    const mistrial =
      wrongStandard || isHung || criminalUnanimityError || criminalThresholdError || hearsayOnScale > 0;

    let repDelta = 0;
    if (isCorrectVerdict && !mistrial) {
      repDelta = 10 + (hearsayCaught === hearsayExhibits.length ? 5 : 0);
    } else if (wrongStandard) {
      repDelta = -25;
    } else if (isHung) {
      repDelta = -18;
    } else {
      repDelta = -20;
    }

    this.reputation = Phaser.Math.Clamp(this.reputation + repDelta, 0, 100);

    const result: CaseResult = {
      caseId: c.id,
      caseTitle: c.title,
      courtType: c.courtType,
      chosenVerdict,
      chosenStandard,
      correct: isCorrectVerdict && !mistrial,
      mistrial,
      reputationDelta: repDelta,
      hearsayCaught,
      hearsayTotal: hearsayExhibits.length,
      finalProof: Math.round(this.proofPercent),
    };

    this.results.push(result);
    this.emitFullState();
    return result;
  }

  public advanceAfterRuling(): void {
    if (this.reputation <= 0 || this.caseIndex + 1 >= CASES.length) {
      this.screen = 'gameover';
      this.bus?.emit('session-complete', {
        results: this.results,
        reputation: this.reputation,
      });
      this.emitFullState();
      return;
    }
    this.loadCase(this.caseIndex + 1);
  }

  public getAffirmingJurorCount(): number {
    return this.jurors.filter((j) => j.currentVote === 'affirm').length;
  }

  public getSnapshot(): GameStateSnapshot {
    const c = this.getCurrentCase();
    return {
      screen: this.screen,
      score: this.reputation,
      lives: Math.max(0, Math.ceil(this.reputation / 25)),
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
      courtType: c.courtType,
      proofPercent: Math.round(this.proofPercent),
      thresholdPercent: c.thresholdPercent,
      jurorsAffirming: this.getAffirmingJurorCount(),
      reputation: this.reputation,
      selectedExhibitId: this.selectedExhibitId,
      player: {
        reputation: this.reputation,
        casesCleared: this.results.filter((r) => r.correct).length,
      },
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  // ---------- INTERNAL HELPERS ----------

  private buildCaseVisuals(c: CaseData): void {
    // Clear previous folders & jurors
    for (const f of this.folders) f.container.destroy();
    for (const j of this.jurors) j.container.destroy();
    this.folders = [];
    this.jurors = [];

    // Build 6 juror portraits
    for (const jd of c.jurors) {
      const container = this.add.container(0, 0).setDepth(15);
      const ring = this.add.circle(0, 0, 34, 0x2b1d14, 0.85).setStrokeStyle(3.5, 0xd4a44a, 0.9);
      // Each portrait medallion is bottom-center anchored inside its 512x512 cell
      const portrait = this.add
        .sprite(0, -28, 'juror_portraits', jd.portraitFrame)
        .setDisplaySize(142, 142)
        .setInteractive({
          hitArea: new Phaser.Geom.Circle(256, 355, 130),
          hitAreaCallback: Phaser.Geom.Circle.Contains,
          useHandCursor: true,
        });

      const nameText = this.add
        .text(0, 42, jd.name, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f6eedc',
          stroke: '#1b1009',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const votePillBg = this.add
        .rectangle(0, 58, 72, 16, 0x3b2a1e, 0.95)
        .setStrokeStyle(1, 0xd4a44a, 0.65);
      const votePillText = this.add
        .text(0, 58, 'UNDECIDED', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '9px',
          color: '#f6eedc',
        })
        .setOrigin(0.5);

      const holdoutBadge = this.add
        .text(26, -24, '!', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#fff',
          backgroundColor: '#b83227',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5)
        .setVisible(Boolean(jd.keyExhibitId));

      container.add([ring, portrait, nameText, votePillBg, votePillText, holdoutBadge]);

      const jv: JurorVisual = {
        data: jd,
        container,
        portrait,
        ring,
        nameText,
        votePillBg,
        votePillText,
        holdoutBadge,
        currentVote: jd.initialLean,
      };

      portrait.on('pointerdown', () => {
        if (this.screen !== 'playing') return;
        this.audio?.playSfx('click');
        const quote =
          jv.currentVote === 'affirm'
            ? jd.convincedQuote
            : jd.keyExhibitId && !this.isWeighed(jd.keyExhibitId)
              ? jd.concernQuote
              : jd.skepticalQuote;
        this.bus?.emit('juror-clicked', {
          juror: jd,
          vote: jv.currentVote,
          quote,
        });
        this.tweens.add({
          targets: container,
          scale: { from: container.scale, to: container.scale * 1.09 },
          duration: 110,
          yoyo: true,
        });
      });

      this.jurors.push(jv);
    }

    // Build evidence folders (folder_manila.png is 512x256 with opaque body ~271x245)
    c.exhibits.forEach((ex, idx) => {
      const container = this.add.container(0, 0).setDepth(18);
      const sprite = this.add.image(0, 0, 'folder_manila').setOrigin(0.5, 0.5);
      sprite.setDisplaySize(188, 94);

      const idText = this.add
        .text(-42, -30, ex.label, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '10px',
          color: '#532518',
        })
        .setOrigin(0, 0.5);

      const titleText = this.add
        .text(0, 4, ex.title, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '11.5px',
          fontStyle: 'bold',
          color: '#221912',
          align: 'center',
          wordWrap: { width: 88 },
        })
        .setOrigin(0.5);

      const stampBadge = this.add
        .text(0, 32, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '9px',
          color: '#ffffff',
          backgroundColor: '#1f4d35',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5)
        .setVisible(false);

      container.add([sprite, idText, titleText, stampBadge]);
      container.setSize(102, 92);
      container.setData('exhibitId', ex.id);
      container.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(container);

      const baseRot = ((idx % 3) - 1) * 2.2;
      container.setAngle(baseRot);

      container.on('pointerdown', () => {
        if (this.screen !== 'playing') return;
        this.selectExhibit(ex.id);
      });

      this.folders.push({
        exhibit: ex,
        container,
        sprite,
        idText,
        titleText,
        stampBadge,
        homeX: 0,
        homeY: 0,
        baseRotation: baseRot,
        placement: 'table',
      });
    });
  }

  private layoutAll(width: number, height: number): void {
    const W = Math.max(width, 320);
    const H = Math.max(height, 300);
    const compact = H < 520 || W < 860;

    // Cover background proportionally
    if (this.bgTable) {
      this.bgTable.setPosition(W / 2, H / 2);
      const scaleX = W / this.bgTable.width;
      const scaleY = H / this.bgTable.height;
      this.bgTable.setScale(Math.max(scaleX, scaleY));
    }

    if (this.lampGlow) {
      this.lampGlow.setPosition(W * 0.5, H * 0.44);
      this.lampGlow.setRadius(Math.min(W, H) * 0.48);
    }

    // Reserve safe bands for Top HUD (+ hint strip) and Bottom Dossier
    const topBand = compact ? 106 : 152;
    const bottomBand = compact ? 114 : 154;
    const playTop = topBand;
    const playH = Math.max(130, H - topBand - bottomBand);

    // 1. Juror portraits along top arc of the oak table, cleanly below the hint banner
    const jurorY = playTop + Math.min(40, playH * 0.12);
    const jurorScale = compact ? 0.68 : Math.min(0.98, W / 1140);
    const jurorSpan = Math.min(W * 0.84, 860);
    const jurorStartX = (W - jurorSpan) / 2 + jurorSpan / (this.jurors.length * 2);
    const jurorStep = jurorSpan / Math.max(1, this.jurors.length);

    this.jurors.forEach((jv, i) => {
      jv.container.setPosition(jurorStartX + i * jurorStep, jurorY);
      jv.container.setScale(jurorScale);
    });

    // 2. Centerpiece row (Folders on Left, Brass Scale in Center, Reject Tray & Gavel on Right)
    const midY = playTop + playH * 0.62;
    const propScale = compact ? 0.64 : Math.min(1.0, Math.min(W / 1200, playH / 390));

    // Brass Scale (center of green baize blotter; 512x512 padded sprite)
    const scaleX = W * 0.57;
    const scaleY = midY;
    this.scaleContainer.setPosition(scaleX, scaleY);
    this.scaleContainer.setScale(propScale);
    this.scaleSprite.setDisplaySize(235, 235);

    // Reject Tray (upper-right; 512x256 sprite with ~280x240 opaque interior)
    const trayX = W * 0.82;
    const trayY = playTop + playH * 0.46;
    this.trayContainer.setPosition(trayX, trayY);
    this.trayContainer.setScale(propScale * 0.92);
    this.traySprite.setDisplaySize(216, 108);

    // Gavel (lower-right; 512x512 sprite with ~245x245 opaque body)
    const gavelX = W * 0.82;
    const gavelY = playTop + playH * 0.80;
    this.gavelContainer.setPosition(gavelX, gavelY);
    this.gavelContainer.setScale(propScale * 0.88);
    this.gavelSprite.setDisplaySize(156, 156);

    // 3. Evidence Folders grid on the Left side of the oak table
    const cols = this.folders.length > 6 ? 4 : 3;
    const rows = Math.ceil(this.folders.length / cols);
    const deckLeft = W * 0.06;
    const deckWidth = W * 0.37;
    const cellW = deckWidth / cols;
    const cellH = Math.min(108, (playH * 0.62) / Math.max(1, rows));
    const deckTop = playTop + playH * 0.44;
    const folderScale = compact ? 0.68 : Math.min(1.0, cellW / 112);

    this.folders.forEach((f, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      f.homeX = deckLeft + col * cellW + cellW * 0.5;
      f.homeY = deckTop + row * cellH + cellH * 0.42;
      f.container.setScale(folderScale);
      this.snapFolderToSlot(f, true);
    });
  }

  private snapFolderToSlot(folder: FolderVisual, immediate = false): void {
    let tx = folder.homeX;
    let ty = folder.homeY;
    let rot = folder.baseRotation;
    let alpha = 1;

    if (folder.placement === 'prosecution') {
      const idx = this.folders
        .filter((f) => f.placement === 'prosecution')
        .indexOf(folder);
      tx = this.scaleContainer.x - 42 + (idx % 2) * 14;
      ty = this.scaleContainer.y - 16 + idx * 10;
      rot = -5 + idx * 3;
    } else if (folder.placement === 'defense') {
      const idx = this.folders
        .filter((f) => f.placement === 'defense')
        .indexOf(folder);
      tx = this.scaleContainer.x + 42 - (idx % 2) * 14;
      ty = this.scaleContainer.y - 14 + idx * 10;
      rot = 5 - idx * 3;
    } else if (folder.placement === 'rejected') {
      const idx = this.folders
        .filter((f) => f.placement === 'rejected')
        .indexOf(folder);
      tx = this.trayContainer.x + (idx % 2 === 0 ? -6 : 6);
      ty = this.trayContainer.y - 4 + idx * 5;
      rot = -8 + idx * 6;
      alpha = 0.88;
    }

    const baseScale = this.scale.height < 520 || this.scale.width < 860 ? 0.68 : 0.92;
    const targetScale = folder.placement === 'table' ? baseScale : baseScale * 0.72;

    if (immediate) {
      folder.container.setPosition(tx, ty).setAngle(rot).setAlpha(alpha).setScale(targetScale);
    } else {
      this.tweens.add({
        targets: folder.container,
        x: tx,
        y: ty,
        angle: rot,
        alpha,
        scale: targetScale,
        duration: 240,
        ease: 'Back.easeOut',
      });
    }
  }

  private updateFolderBadge(folder: FolderVisual): void {
    const c = this.getCurrentCase();
    if (folder.placement === 'table') {
      folder.stampBadge.setVisible(false);
    } else if (folder.placement === 'rejected') {
      folder.stampBadge
        .setText('INADMISSIBLE')
        .setBackgroundColor('#9e2420')
        .setVisible(true);
    } else if (folder.placement === 'prosecution') {
      folder.stampBadge
        .setText(c.courtType === 'criminal' ? 'PROSECUTION' : 'PLAINTIFF')
        .setBackgroundColor('#1f4d35')
        .setVisible(true);
    } else if (folder.placement === 'defense') {
      folder.stampBadge
        .setText('DEFENSE')
        .setBackgroundColor('#1f3c5c')
        .setVisible(true);
    }
  }

  private isWeighed(exhibitId: string): boolean {
    const p = this.placements.get(exhibitId);
    return p === 'prosecution' || p === 'defense';
  }

  private recomputeProofAndJurors(playFlipAudio: boolean): void {
    const c = this.getCurrentCase();
    let proof = c.baselineProof;
    let weighedCount = 0;
    let rejectedCount = 0;

    for (const ex of c.exhibits) {
      const p = this.placements.get(ex.id) ?? 'table';
      if (p === 'prosecution') {
        weighedCount++;
        if (!ex.inadmissible) {
          proof += ex.side === 'defense' ? ex.weight * 0.5 : ex.weight;
        }
      } else if (p === 'defense') {
        weighedCount++;
        if (!ex.inadmissible) {
          proof += ex.side === 'defense' ? ex.weight : -Math.round(ex.weight * 0.35);
        }
      } else if (p === 'rejected') {
        rejectedCount++;
      }
    }

    this.proofPercent = Phaser.Math.Clamp(proof, 5, 99);
    this.scaleCountText?.setText(`${weighedCount} Exhibit${weighedCount === 1 ? '' : 's'} Weighed`);
    this.trayCountText?.setText(`${rejectedCount} Excluded`);

    // Update each juror's live opinion
    let anyFlipped = false;
    const affirmLabel = c.courtType === 'criminal' ? 'GUILTY' : 'LIABLE';
    const acquitLabel = c.courtType === 'criminal' ? 'NOT GUILTY' : 'NOT LIABLE';

    for (const jv of this.jurors) {
      const jd = jv.data;
      const prevVote = jv.currentVote;
      const keyMet = !jd.keyExhibitId || this.isWeighed(jd.keyExhibitId);

      if (keyMet && this.proofPercent >= jd.affirmThreshold) {
        jv.currentVote = 'affirm';
      } else if (weighedCount >= 2 && this.proofPercent < jd.affirmThreshold - 10) {
        jv.currentVote = 'acquit';
      } else if (weighedCount === 0) {
        jv.currentVote = jd.initialLean;
      } else {
        jv.currentVote = 'undecided';
      }

      if (prevVote !== 'affirm' && jv.currentVote === 'affirm') {
        anyFlipped = true;
        this.tweens.add({
          targets: jv.container,
          scale: { from: jv.container.scale * 1.15, to: jv.container.scale },
          duration: 240,
        });
      }

      // Update visual ring & pill
      jv.holdoutBadge.setVisible(Boolean(jd.keyExhibitId && !keyMet));
      if (jv.currentVote === 'affirm') {
        jv.ring.setStrokeStyle(3.5, 0x3aa36b, 1);
        jv.votePillBg.setFillStyle(0x1f4d35, 0.96);
        jv.votePillText.setText(affirmLabel);
      } else if (jv.currentVote === 'acquit') {
        jv.ring.setStrokeStyle(3.5, 0x5c8ab8, 1);
        jv.votePillBg.setFillStyle(0x1f3c5c, 0.96);
        jv.votePillText.setText(acquitLabel);
      } else {
        jv.ring.setStrokeStyle(3, 0xd4a44a, 0.85);
        jv.votePillBg.setFillStyle(0x3b2a1e, 0.94);
        jv.votePillText.setText('UNDECIDED');
      }
    }

    if (playFlipAudio && anyFlipped) {
      this.audio?.playSfx('juror_flip', { volume: 0.7 });
    }
  }

  private isOverScale(x: number, y: number): boolean {
    const dist = Phaser.Math.Distance.Between(x, y, this.scaleContainer.x, this.scaleContainer.y);
    return dist < 110;
  }

  private isOverTray(x: number, y: number): boolean {
    return (
      Math.abs(x - this.trayContainer.x) < 92 &&
      Math.abs(y - this.trayContainer.y) < 80
    );
  }

  private spawnStampBurst(x: number, y: number, color: number): void {
    const ring = this.add.circle(x, y, 16, color, 0.25).setStrokeStyle(3, color, 0.9).setDepth(40);
    this.tweens.add({
      targets: ring,
      radius: 72,
      alpha: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private playGavelStrike(): void {
    this.audio?.playSfx('stamp', { volume: 0.8 });
    this.time.delayedCall(120, () => {
      this.audio?.playSfx('gavel', { volume: 0.9 });
      this.cameras.main.shake(160, 0.005);
      this.spawnStampBurst(this.gavelContainer.x, this.gavelContainer.y, 0xf0cc7c);
    });
    this.tweens.add({
      targets: this.gavelSprite,
      angle: { from: -24, to: 12 },
      scale: { from: 1.18, to: 0.96 },
      duration: 130,
      yoyo: true,
      ease: 'Cubic.easeIn',
    });
  }

  private emitFullState(): void {
    const c = this.getCurrentCase();
    const affirming = this.getAffirmingJurorCount();
    const acquitting = this.jurors.filter((j) => j.currentVote === 'acquit').length;
    this.bus?.emit('state-updated', {
      snapshot: this.getSnapshot(),
      caseData: c,
      affirming,
      acquitting,
      undecided: this.jurors.length - affirming - acquitting,
      processedCount: Array.from(this.placements.values()).filter((p) => p !== 'table').length,
      totalExhibits: c.exhibits.length,
    });
  }
}

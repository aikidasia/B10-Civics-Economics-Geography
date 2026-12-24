import Phaser from 'phaser';
import { HabitatSim } from '../sim/HabitatSim';

interface CrewAgent {
  sprite: Phaser.GameObjects.Sprite;
  bay: 'greenhouse' | 'reactor' | 'dorm_low' | 'dorm_high';
  normX: number; // 0..1 within bay walkway
  dir: 1 | -1;
  baseSpeed: number;
  phase: number;
}

interface FlowParticle {
  x: number; // normalized 0..1 in dome local space
  y: number;
  vx: number;
  vy: number;
  kind: 'o2' | 'h2o' | 'co2' | 'dust';
  size: number;
  alpha: number;
}

export class HabitatScene extends Phaser.Scene {
  private sim!: HabitatSim;

  private bg!: Phaser.GameObjects.Image;
  private skyTint!: Phaser.GameObjects.Rectangle;
  private dome!: Phaser.GameObjects.Image;
  private solarLeft!: Phaser.GameObjects.Image;
  private solarLeft2!: Phaser.GameObjects.Image;
  private batteries: Phaser.GameObjects.Image[] = [];

  private fxGraphics!: Phaser.GameObjects.Graphics;
  private dustGraphics!: Phaser.GameObjects.Graphics;
  private bayLabels: Phaser.GameObjects.Text[] = [];

  private crewAgents: CrewAgent[] = [];
  private particles: FlowParticle[] = [];
  private dustParticles: FlowParticle[] = [];

  private domeBounds = { x: 640, y: 360, w: 640, h: 320, scale: 0.625 };
  private hasWalkAnim = false;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'HabitatScene' });
  }

  public attachSim(sim: HabitatSim): void {
    this.sim = sim;
  }

  public preload(): void {
    this.load.image('mars_horizon', 'assets/backgrounds/mars_horizon.png');
    this.load.image('habitat_dome', 'assets/sprites/habitat_dome.png');
    this.load.image('solar_array', 'assets/sprites/solar_array.png');
    this.load.image('battery_bank', 'assets/sprites/battery_bank.png');
    this.load.image('astronaut_crew', 'assets/sprites/astronaut_crew.png');

    // Load generated 14-frame looping crew walk animation pack
    this.load.pack('crew_walk_pack', 'assets/crew_walk/pack.json');
    this.load.animation('crew_walk_anim', 'assets/crew_walk/animation.json');
  }

  public create(): void {
    // Reset arrays on scene restart
    this.batteries = [];
    this.bayLabels = [];
    this.crewAgents = [];
    this.particles = [];
    this.dustParticles = [];
    this.hasWalkAnim = this.anims.exists('crew_walk');

    // 1. Mars Horizon Backdrop
    this.bg = this.add.image(0, 0, 'mars_horizon').setOrigin(0.5, 0.5).setDepth(0);
    this.skyTint = this.add
      .rectangle(0, 0, 1280, 720, 0x0b1022, 0.0)
      .setOrigin(0.5, 0.5)
      .setDepth(1);

    // 2. Exterior Solar Arrays (left) & Battery Banks (right)
    this.solarLeft2 = this.add.image(0, 0, 'solar_array').setOrigin(0.5, 1).setDepth(3);
    this.solarLeft = this.add.image(0, 0, 'solar_array').setOrigin(0.5, 1).setDepth(4);

    for (let i = 0; i < 4; i++) {
      const b = this.add
        .image(0, 0, 'battery_bank')
        .setOrigin(0.5, 1)
        .setDepth(4 - i * 0.1)
        .setVisible(i === 0);
      this.batteries.push(b);
    }

    // 3. Centerpiece Habitat Cutaway Dome
    this.dome = this.add.image(0, 0, 'habitat_dome').setOrigin(0.5, 0.5).setDepth(5);

    // 4. Live Bay Lighting, Pipes & Gauge Graphics (drawn over dome)
    this.fxGraphics = this.add.graphics().setDepth(6);

    // 5. 12 Animated Mini-Astronauts inside the Cutaway Bays
    this.spawnCrew();

    // 6. Diegetic Bay Callout Labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: '11px',
      color: '#e2e8f0',
      backgroundColor: '#0b1320cc',
      padding: { x: 5, y: 2 },
    };
    const names = ['BIO-DOME', 'SABATIER / H₂O', 'CREW DORMS', 'SOLAR ARRAY', 'BATTERY BANK'];
    for (const n of names) {
      const txt = this.add.text(0, 0, n, labelStyle).setOrigin(0.5, 0.5).setDepth(8);
      this.bayLabels.push(txt);
    }

    // 7. Swirling Dust Storm Particle Layer
    this.dustGraphics = this.add.graphics().setDepth(9);
    this.initParticles();

    // 8. Responsive Layout & Resize Cleanup
    this.layoutScene(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      if (!this.sys || !this.sys.isActive()) return;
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

  private spawnCrew(): void {
    const bays: CrewAgent['bay'][] = [
      'greenhouse',
      'greenhouse',
      'greenhouse',
      'reactor',
      'reactor',
      'reactor',
      'dorm_low',
      'dorm_low',
      'dorm_low',
      'dorm_high',
      'dorm_high',
      'dorm_high',
    ];

    const startKey = this.hasWalkAnim ? 'crew_walk__f000' : 'astronaut_crew';
    const originY = this.hasWalkAnim ? 0.9922 : 1.0;

    for (let i = 0; i < 12; i++) {
      const sprite = this.add.sprite(0, 0, startKey).setOrigin(0.5, originY).setDepth(7);
      if (this.hasWalkAnim) {
        sprite.play({ key: 'crew_walk', startFrame: i % 14 });
      }
      this.crewAgents.push({
        sprite,
        bay: bays[i],
        normX: 0.15 + ((i * 0.27) % 0.72),
        dir: i % 2 === 0 ? 1 : -1,
        baseSpeed: 0.11 + (i % 4) * 0.025,
        phase: i * 1.15,
      });
    }
  }

  private initParticles(): void {
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.05,
        vy: -0.08 - Math.random() * 0.12,
        kind: i < 14 ? 'o2' : 'h2o',
        size: 2.2 + Math.random() * 2.4,
        alpha: 0.5 + Math.random() * 0.45,
      });
    }
    for (let i = 0; i < 65; i++) {
      this.dustParticles.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.35 + Math.random() * 0.55,
        vy: 0.03 + Math.random() * 0.08,
        kind: 'dust',
        size: 2 + Math.random() * 4.5,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
  }

  private layoutScene(w: number, h: number): void {
    // Cover-scale background
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
    this.skyTint.setPosition(w * 0.5, h * 0.5).setSize(w, h);

    // Reserve top bar (~78px) and bottom control deck (~152px on desktop, ~120px compact)
    const topSafe = h < 460 ? 52 : 84;
    const botSafe = h < 460 ? 108 : w < 960 ? 185 : 148;
    const usableH = Math.max(160, h - topSafe - botSafe);
    const centerY = topSafe + usableH * 0.54;

    // Fit dome cleanly with space on sides for solar arrays & battery banks
    const maxDomeW = w * 0.66;
    const maxDomeH = usableH * 0.92;
    const domeScale = Math.min(maxDomeW / 1024, maxDomeH / 512, 0.95);
    const domeW = 1024 * domeScale;
    const domeH = 512 * domeScale;

    this.domeBounds = {
      x: w * 0.5,
      y: centerY,
      w: domeW,
      h: domeH,
      scale: domeScale,
    };

    this.dome.setPosition(w * 0.5, centerY).setScale(domeScale);

    // Ground line aligns with habitat foundation bottom (y0=445+63=508 in 512px texture)
    const groundY = centerY + domeH * 0.48;

    // Solar arrays on left plateau
    const solarScale = domeScale * 0.78;
    const solarX = w * 0.5 - domeW * 0.5 - 115 * solarScale;
    this.solarLeft.setPosition(Math.max(46, solarX), groundY).setScale(solarScale);
    this.solarLeft2
      .setPosition(Math.max(24, solarX - 95 * solarScale), groundY - 8 * solarScale)
      .setScale(solarScale * 0.82);

    // Battery banks on right plateau (up to 4 racks as player upgrades)
    const battScale = domeScale * 0.62;
    const battBaseX = w * 0.5 + domeW * 0.5 + 88 * battScale;
    for (let i = 0; i < this.batteries.length; i++) {
      const bx = Math.min(w - 36, battBaseX + i * 74 * battScale);
      const by = groundY - (i % 2) * 4 * battScale;
      this.batteries[i].setPosition(bx, by).setScale(battScale * (i === 0 ? 1 : 0.92));
    }

    // Position diegetic bay labels neatly anchored near each subsystem
    const leftX = w * 0.5 - domeW * 0.25;
    const midX = w * 0.5;
    const rightX = w * 0.5 + domeW * 0.26;
    const labelY = centerY - domeH * 0.34;
    const showLabels = h >= 440;
    const labelPositions = [
      { x: leftX, y: labelY },
      { x: midX, y: centerY + domeH * 0.43 },
      { x: rightX, y: labelY },
      { x: this.solarLeft.x, y: groundY + 10 },
      { x: this.batteries[0].x, y: groundY + 10 },
    ];
    for (let i = 0; i < this.bayLabels.length; i++) {
      this.bayLabels[i]
        .setPosition(labelPositions[i].x, labelPositions[i].y)
        .setVisible(showLabels);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    if (!this.sim) return;

    // Advance closed-loop simulation
    this.sim.step(dt);

    const s = this.sim.state;
    const animDt = s.controls.speed === 0 && s.screen === 'playing' ? dt * 0.15 : dt * Math.max(1, s.controls.speed);

    // 1. Update battery rack visibility based on upgrades
    for (let i = 0; i < this.batteries.length; i++) {
      this.batteries[i].setVisible(i <= s.batteryUpgrades);
    }

    // 2. Dynamic Martian Day/Night + Dust Storm Sky Tint
    const daylight = Math.sin(s.solProgress * Math.PI); // 0 at midnight, 1 at noon
    if (s.stormIntensity > 0.2) {
      this.skyTint.setFillStyle(0xb45309, 0.16 + s.stormIntensity * 0.36);
    } else {
      const nightAlpha = Math.max(0, (0.55 - daylight) * 0.62);
      this.skyTint.setFillStyle(0x0b1024, nightAlpha);
    }

    // 3. Draw Cutaway Bay Reactive Visuals
    this.drawBayVisuals(animDt);

    // 4. Update 12 Mini-Astronauts
    this.updateCrew(animDt);

    // 5. Update Swirling Dust Storm Particles
    this.drawDustStorm(dt);
  }

  private drawBayVisuals(dt: number): void {
    const g = this.fxGraphics;
    g.clear();

    const s = this.sim.state;
    const { x: cx, y: cy, w: dw, h: dh, scale } = this.domeBounds;
    const leftEdge = cx - dw * 0.5;
    const topEdge = cy - dh * 0.5;

    // Helper: convert habitat_dome.png source pixels (1024x512) -> screen coords
    const sx = (px: number) => leftEdge + px * scale;
    const sy = (py: number) => topEdge + py * scale;

    // A) Greenhouse Hydroponic Glow (parts.greenhouse: x0=121, y0=175, w=317, h=270)
    const hydroActive = (s.controls.hydroponics / 100) * (s.brownout ? 0.25 : 1);
    const cropHealthy = s.cropHealth / 100;
    const greenColor = cropHealthy > 0.55 ? 0x10b981 : 0xd97706;
    g.fillStyle(greenColor, 0.06 + hydroActive * 0.22);
    g.fillRoundedRect(sx(138), sy(188), 255 * scale, 240 * scale, 18 * scale);

    // B) Reactor Chamber Glow & Animated Pipes (parts.reactor: x0=335, y0=258, w=354, h=187)
    const chemActivity = ((s.controls.electrolysis + s.controls.sabatier) / 200) * (s.brownout ? 0.2 : 1);
    g.fillStyle(0x38bdf8, 0.04 + chemActivity * 0.2);
    g.fillRoundedRect(sx(368), sy(272), 286 * scale, 160 * scale, 14 * scale);

    // Flowing bubbles inside Greenhouse (O2 rising) & Reactor (H2O/H2)
    for (const p of this.particles) {
      if (p.kind === 'o2') {
        const rate = 0.2 + hydroActive * 1.3;
        p.y += p.vy * dt * rate;
        if (p.y < 0) {
          p.y = 1;
          p.x = Math.random();
        }
        if (hydroActive > 0.08) {
          const px = sx(160 + p.x * 205);
          const py = sy(210 + p.y * 200);
          g.fillStyle(cropHealthy > 0.55 ? 0x6ee7b7 : 0xfcd34d, p.alpha * hydroActive);
          g.fillCircle(px, py, p.size * scale * 1.1);
        }
      } else {
        const rate = 0.2 + chemActivity * 1.5;
        p.y += p.vy * dt * rate;
        if (p.y < 0) {
          p.y = 1;
          p.x = Math.random();
        }
        if (chemActivity > 0.08) {
          const px = sx(395 + p.x * 230);
          const py = sy(292 + p.y * 125);
          const col = p.x > 0.5 ? 0x38bdf8 : 0x818cf8;
          g.fillStyle(col, p.alpha * chemActivity);
          g.fillCircle(px, py, p.size * scale * 1.05);
        }
      }
    }

    // C) Living Quarters / Dorms Lighting vs. Darkness Reroute (parts.living_quarters: x0=586, y0=175, w=317, h=270)
    if (s.controls.dormReroute || s.brownout) {
      // Plunge dorms into cold dark blue-black shadows
      g.fillStyle(0x020617, 0.72);
      g.fillRoundedRect(sx(605), sy(182), 275 * scale, 250 * scale, 24 * scale);
      // Pulsing emergency red beacon in dark dorm
      const pulse = 0.45 + 0.45 * Math.sin(this.time.now * 0.008);
      g.fillStyle(0xef4444, pulse);
      g.fillCircle(sx(735), sy(214), 5.5 * scale);
    } else {
      // Warm cozy amber dorm glow
      g.fillStyle(0xfbbf24, 0.08);
      g.fillRoundedRect(sx(610), sy(195), 260 * scale, 230 * scale, 20 * scale);
    }

    // D) Live Battery Bank LED Charge Meter on Exterior Battery Sprite
    const batt0 = this.batteries[0];
    if (batt0 && batt0.visible) {
      const pct = Math.max(0, Math.min(1, s.batteryKwh / Math.max(1, s.batteryMaxKwh)));
      const bw = 64 * scale;
      const bh = 9 * scale;
      const bx = batt0.x - bw * 0.5;
      const by = batt0.y - batt0.displayHeight - 14 * scale;
      g.fillStyle(0x0f172a, 0.85);
      g.fillRoundedRect(bx - 2, by - 2, bw + 4, bh + 4, 4);
      const col = pct > 0.4 ? 0x34d399 : pct > 0.18 ? 0xfbbf24 : 0xef4444;
      g.fillStyle(col, 0.95);
      g.fillRoundedRect(bx, by, bw * pct, bh, 3);
    }

    // E) Solar Array Sunlight Sheen Indicator
    if (s.solarOutputKw > 9 && s.stormIntensity < 0.4) {
      const sheen = Math.min(0.45, (s.solarOutputKw - 8) / 38);
      g.fillStyle(0xfde68a, sheen);
      g.fillCircle(this.solarLeft.x, this.solarLeft.y - this.solarLeft.displayHeight * 0.65, 22 * scale);
    }
  }

  private updateCrew(dt: number): void {
    const s = this.sim.state;
    const { x: cx, y: cy, w: dw, h: dh, scale } = this.domeBounds;
    const leftEdge = cx - dw * 0.5;
    const topEdge = cy - dh * 0.5;
    const sx = (px: number) => leftEdge + px * scale;
    const sy = (py: number) => topEdge + py * scale;

    // Walkways mapped accurately inside habitat_dome.png chambers
    const walkways: Record<CrewAgent['bay'], { x0: number; x1: number; floorY: number }> = {
      greenhouse: { x0: 165, x1: 365, floorY: 432 },
      reactor: { x0: 385, x1: 630, floorY: 432 },
      dorm_low: { x0: 660, x1: 845, floorY: 432 },
      dorm_high: { x0: 645, x1: 825, floorY: 318 },
    };

    // Astronaut sprite height scaled cleanly to cutaway chamber height (~46 source px tall)
    const astroScale = (54 / 256) * scale;
    const fatigueFactor = s.crewSpeedFactor;

    for (const agent of this.crewAgents) {
      agent.normX += agent.dir * agent.baseSpeed * fatigueFactor * dt;
      if (agent.normX >= 1) {
        agent.normX = 1;
        agent.dir = -1;
      } else if (agent.normX <= 0) {
        agent.normX = 0;
        agent.dir = 1;
      }

      const w = walkways[agent.bay];
      const worldX = sx(w.x0 + (w.x1 - w.x0) * agent.normX);
      const bob = this.hasWalkAnim
        ? 0
        : Math.abs(Math.sin(this.time.now * 0.008 * fatigueFactor + agent.phase)) * 3.5 * scale;
      const worldY = sy(w.floorY) - bob;

      agent.sprite.setPosition(worldX, worldY);
      agent.sprite.setScale(astroScale);
      agent.sprite.setFlipX(agent.dir < 0);

      if (this.hasWalkAnim && agent.sprite.anims.isPlaying) {
        agent.sprite.anims.timeScale = fatigueFactor;
      }

      // Dim astronauts slightly if inside dark dorms
      const inDarkDorm =
        (agent.bay === 'dorm_low' || agent.bay === 'dorm_high') &&
        (s.controls.dormReroute || s.brownout);
      if (inDarkDorm) {
        agent.sprite.setTint(0x64748b);
      } else if (s.o2Pct < 18.5) {
        agent.sprite.setTint(0xfca5a5); // Hypoxia tint cue
      } else {
        agent.sprite.clearTint();
      }
    }
  }

  private drawDustStorm(dt: number): void {
    const g = this.dustGraphics;
    g.clear();
    const intensity = this.sim.state.stormIntensity;
    if (intensity <= 0.04) return;

    const w = this.scale.width;
    const h = this.scale.height;

    for (const p of this.dustParticles) {
      p.x += p.vx * (0.5 + intensity * 1.4) * dt;
      p.y += p.vy * dt;
      if (p.x > 1.05) {
        p.x = -0.05;
        p.y = Math.random();
      }
      if (p.y > 1.05) p.y = 0;

      const px = p.x * w;
      const py = p.y * h;
      // Elongated wind-streaked Martian dust gusts
      g.fillStyle(0xd97706, p.alpha * intensity * 0.72);
      g.fillRoundedRect(px, py, p.size * (6 + intensity * 12), p.size * 0.9, 2);
    }
  }
}

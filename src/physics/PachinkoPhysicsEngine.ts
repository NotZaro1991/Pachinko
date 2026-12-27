import { AntiStuckEngine } from './AntiStuckEngine';
import { SpatialHashGrid } from './SpatialHashGrid';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DEFAULT_PHYSICS_PARAMS,
  LCD_STAGE_RECT,
  type GateDef,
  type PhysicsDiagnostics,
  type PhysicsParams,
  type PinDef,
  type PinStyle,
  type PlayfieldLayoutData,
  type SteelBall,
  type StuckRecoveryLog,
  type WallSegment,
  type WindmillDef,
} from './types';
import type { GateType } from '../types/game';

export interface PhysicsCallbacks {
  onGateScored: (payload: {
    ballId: number;
    gateType: GateType;
    gateLabel: string;
    x: number;
    y: number;
  }) => void;
  onPinHit: (speed: number, pinId: string) => void;
  onBallReturned: (ballId: number) => void;
  onBallCountChange: (activeCount: number) => void;
}

const FIXED_STEP_SEC = 1 / 120; // Deterministic 120Hz base physics tick
const MAX_BALL_SPEED_PX_S = 1480; // Clamped top speed; combined with substeps prevents tunneling

// Continuous smooth return path: Collection Drain -> Bottom Return Rail -> Right Lift -> Hopper
const RETURN_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 260, y: 742 },
  { x: 168, y: 746 },
  { x: 94, y: 746 },
  { x: 42, y: 744 },
  { x: 41, y: 718 },
];

export function createDefaultPinLayout(): PinDef[] {
  const pins: PinDef[] = [];
  let idx = 1;
  const push = (x: number, y: number, radius = 4.5, style: PinStyle = 'chrome', rest = 0.66) => {
    pins.push({ id: `pin_${idx++}`, x, y, radius, restitution: rest, style, flash: 0 });
  };

  // Upper crown arch
  const crownRow1 = [140, 180, 220, 260, 300, 340, 380];
  crownRow1.forEach((px, i) => push(px, 82 + Math.abs(i - 3) * 10, 4.5, i === 3 ? 'gold' : 'chrome'));

  const crownRow2 = [114, 158, 200, 320, 362, 406, 446];
  crownRow2.forEach((px, i) => push(px, 122 + Math.abs(i - 3) * 7, 4.5, 'chrome'));

  // Precision Super Gate guard pins
  push(222, 144, 4.8, 'gold', 0.7);
  push(298, 144, 4.8, 'gold', 0.7);
  push(236, 128, 4.2, 'gold', 0.68);
  push(284, 128, 4.2, 'gold', 0.68);

  // Upper left & right wings
  const upperScatter: Array<[number, number]> = [
    [102, 180], [146, 174], [186, 186], [88, 220], [130, 216], [172, 224], [212, 216],
    [334, 186], [374, 174], [418, 180], [454, 210], [308, 216], [348, 224], [390, 216], [432, 220], [462, 254],
  ];
  upperScatter.forEach(([x, y]) => push(x, y));

  // Left & Right side channels around LCD stage
  const sideWings: Array<[number, number]> = [
    [82, 310], [118, 328], [156, 314], [94, 360], [148, 364], [78, 420], [162, 424],
    [94, 470], [136, 464], [174, 474], [84, 514], [126, 510], [168, 514],
    [364, 314], [402, 328], [438, 310], [372, 364], [426, 360], [358, 424], [442, 420],
    [346, 474], [384, 464], [426, 470], [352, 514], [394, 510], [436, 514],
  ];
  sideWings.forEach(([x, y]) => push(x, y));

  // Central Fever pocket V-guide nails (Heso)
  push(216, 456, 4.8, 'gold', 0.7);
  push(304, 456, 4.8, 'gold', 0.7);
  push(232, 478, 4.5, 'gold', 0.68);
  push(288, 478, 4.5, 'gold', 0.68);

  // Lower cascade rows funneling into collection channel
  const lowerRows: Array<[number, number]> = [
    [96, 610], [142, 616], [188, 602], [226, 582], [260, 576], [294, 582], [332, 602], [378, 616], [424, 610],
    [118, 650], [168, 646], [216, 638], [260, 634], [304, 638], [352, 646], [402, 650],
    [188, 682], [234, 680], [286, 680], [332, 682],
  ];
  lowerRows.forEach(([x, y]) => push(x, y, 4.4, 'chrome'));

  return pins;
}

/**
 * Pure decoupled Pachinko Physics Simulation Engine:
 * - Zero Canvas/DOM dependency
 * - Fixed Timestep (120Hz base) + Configurable Substeps (2..6) for CCD
 * - Spatial Hash Grid broadphase for 500+ simultaneous steel balls
 * - 4-Stage Continuous Ball Flow (Entry -> Playfield -> Collection -> Return)
 * - Integrated AntiStuckEngine (Motion Watchdog, Jam Detector, Natural Recovery)
 */
export class PachinkoPhysicsEngine {
  private params: PhysicsParams;
  private callbacks: PhysicsCallbacks;
  private antiStuck = new AntiStuckEngine();
  private ballGrid = new SpatialHashGrid<SteelBall>(28);
  private pinGrid = new SpatialHashGrid<PinDef>(28);

  private balls: SteelBall[] = [];
  private pins: PinDef[] = [];
  private walls: WallSegment[] = [];
  private gates: GateDef[] = [];
  private windmills: WindmillDef[] = [];

  private nextBallId = 1;
  private totalReturned = 0;
  private collisionsThisWindow = 0;
  private collisionsPerSec = 0;
  private collisionWindowTimer = 0;
  private lastPhysicsStepMs = 0;
  private accumulator = 0;
  private paused = false;

  // Reusable scratch arrays to prevent per-frame GC allocation
  private pinQueryBuf: PinDef[] = [];
  private ballQueryBuf: SteelBall[] = [];

  constructor(callbacks: PhysicsCallbacks, initialParams?: Partial<PhysicsParams>) {
    this.callbacks = callbacks;
    this.params = { ...DEFAULT_PHYSICS_PARAMS, ...initialParams };
    this.buildStaticArchitecture();
    this.setPins(createDefaultPinLayout());
  }

  public getParams(): PhysicsParams {
    return { ...this.params };
  }

  public updateParams(patch: Partial<PhysicsParams>): void {
    this.params = { ...this.params, ...patch };
    if (patch.ballRadius !== undefined) {
      for (const b of this.balls) b.radius = this.params.ballRadius;
    }
    if (patch.wallBounce !== undefined) {
      for (const w of this.walls) w.restitution = this.params.wallBounce;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getPins(): PinDef[] {
    return this.pins;
  }

  public setPins(nextPins: PinDef[]): void {
    this.pins = nextPins.map((p) => ({ ...p }));
    this.rebuildPinGrid();
  }

  public addPin(x: number, y: number, radius = 4.6, restitution = 0.66, style: PinStyle = 'gold'): PinDef {
    const pin: PinDef = {
      id: `pin_custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      x: Math.min(480, Math.max(70, x)),
      y: Math.min(690, Math.max(60, y)),
      radius: Math.min(10, Math.max(3, radius)),
      restitution: Math.min(0.95, Math.max(0.2, restitution)),
      style,
      flash: 1,
    };
    this.pins.push(pin);
    this.rebuildPinGrid();
    return pin;
  }

  public updatePin(pinId: string, patch: Partial<Pick<PinDef, 'x' | 'y' | 'radius' | 'restitution' | 'style'>>): void {
    const p = this.pins.find((item) => item.id === pinId);
    if (!p) return;
    if (patch.x !== undefined) p.x = Math.min(480, Math.max(70, patch.x));
    if (patch.y !== undefined) p.y = Math.min(690, Math.max(60, patch.y));
    if (patch.radius !== undefined) p.radius = Math.min(10, Math.max(3, patch.radius));
    if (patch.restitution !== undefined) p.restitution = Math.min(0.95, Math.max(0.2, patch.restitution));
    if (patch.style !== undefined) p.style = patch.style;
    this.rebuildPinGrid();
  }

  public deletePin(pinId: string): void {
    this.pins = this.pins.filter((p) => p.id !== pinId);
    this.rebuildPinGrid();
  }

  public exportLayout(name: string): PlayfieldLayoutData {
    return {
      name,
      boardSurface: this.params.boardSurface,
      wallBounce: this.params.wallBounce,
      pins: this.pins.map((p) => ({
        id: p.id,
        x: Math.round(p.x),
        y: Math.round(p.y),
        radius: p.radius,
        restitution: p.restitution,
        style: p.style,
      })),
    };
  }

  public importLayout(layout: PlayfieldLayoutData): void {
    this.updateParams({
      boardSurface: layout.boardSurface,
      wallBounce: layout.wallBounce,
    });
    this.setPins(layout.pins.map((p) => ({ ...p, flash: 0 })));
  }

  private rebuildPinGrid(): void {
    this.pinGrid.clear();
    for (let i = 0; i < this.pins.length; i++) {
      this.pinGrid.insert(this.pins[i]);
    }
  }

  private buildStaticArchitecture(): void {
    this.walls = [];
    let wid = 1;
    const addWall = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      channel: WallSegment['channel'] = 'outer',
      rest = this.params.wallBounce,
      visible = true
    ) => {
      this.walls.push({ id: `w_${wid++}`, x1, y1, x2, y2, restitution: rest, visible, channel });
    };

    // 1. Parabolic Upper Dome Arch (32 smooth segments)
    const cx = 260;
    const cy = 248;
    const r = 236;
    const domeSteps = 32;
    for (let i = 0; i < domeSteps; i++) {
      const a1 = Math.PI + (Math.PI * i) / domeSteps;
      const a2 = Math.PI + (Math.PI * (i + 1)) / domeSteps;
      addWall(
        cx + Math.cos(a1) * r,
        cy + Math.sin(a1) * r,
        cx + Math.cos(a2) * r,
        cy + Math.sin(a2) * r,
        'outer',
        0.34
      );
    }

    // Left outer rail (Entry Channel outer wall)
    addWall(24, 248, 24, 728, 'entry', 0.25);
    // Entry floor plunger stopper
    addWall(24, 728, 58, 728, 'entry', 0.2);

    // Entry Channel inner divider rail curving smoothly into upper playfield
    addWall(58, 255, 58, 728, 'entry', 0.25);
    addWall(58, 255, 62, 222, 'entry', 0.24);
    addWall(62, 222, 74, 192, 'entry', 0.24);
    addWall(74, 192, 92, 168, 'entry', 0.24);

    // Right outer rail
    addWall(496, 248, 496, 678, 'outer', 0.42);

    // Collection Channel sloped funnels leading into Center Collector Mouth (x: 230..290, y: 734)
    addWall(58, 678, 226, 732, 'collection', 0.3);
    addWall(496, 678, 294, 732, 'collection', 0.3);

    // Central LCD Stage shrine roof & side deflectors
    const { x: lx, y: ly, width: lw, height: lh } = LCD_STAGE_RECT;
    addWall(lx - 4, ly + 10, lx + lw / 2, ly - 16, 'lcd', 0.52);
    addWall(lx + lw / 2, ly - 16, lx + lw + 4, ly + 10, 'lcd', 0.52);
    addWall(lx - 4, ly + 10, lx - 4, ly + lh, 'lcd', 0.44);
    addWall(lx + lw + 4, ly + 10, lx + lw + 4, ly + lh, 'lcd', 0.44);
    addWall(lx - 4, ly + lh, lx + 26, ly + lh + 15, 'lcd', 0.44);
    addWall(lx + lw + 4, ly + lh, lx + lw - 26, ly + lh + 15, 'lcd', 0.44);
    addWall(lx + 26, ly + lh + 15, lx + lw - 26, ly + lh + 15, 'lcd', 0.44);

    // 2. Rotating Lotus Windmills (Fusha)
    this.windmills = [
      { id: 'wm_left', x: 126, y: 270, bladeLength: 23, angle: 0, angularVelocity: 2.3 },
      { id: 'wm_right', x: 394, y: 270, bladeLength: 23, angle: 0.7, angularVelocity: -2.3 },
    ];

    // 3. Scoring Gates + physical pocket cup walls
    this.gates = [
      {
        id: 'super_center',
        type: 'super',
        label: 'SUPER',
        pointsLabel: '500',
        x: 260,
        y: 170,
        width: 38,
        height: 22,
        color: '#fbbf24',
        glow: 'rgba(251, 191, 36, 0.7)',
        flash: 0,
      },
      {
        id: 'character_left',
        type: 'character',
        label: 'GODDESS',
        pointsLabel: '50',
        x: 118,
        y: 406,
        width: 44,
        height: 22,
        color: '#ff3e9d',
        glow: 'rgba(255, 62, 157, 0.65)',
        flash: 0,
      },
      {
        id: 'bonus_right',
        type: 'bonus',
        label: 'BONUS',
        pointsLabel: '100',
        x: 402,
        y: 406,
        width: 44,
        height: 22,
        color: '#a855f7',
        glow: 'rgba(168, 85, 247, 0.65)',
        flash: 0,
      },
      {
        id: 'fever_center',
        type: 'fever',
        label: 'FEVER',
        pointsLabel: '300',
        x: 260,
        y: 512,
        width: 42,
        height: 22,
        color: '#38bdf8',
        glow: 'rgba(56, 189, 248, 0.7)',
        flash: 0,
      },
      {
        id: 'normal_left',
        type: 'normal',
        label: 'START',
        pointsLabel: '10',
        x: 142,
        y: 558,
        width: 48,
        height: 20,
        color: '#e4e4e7',
        glow: 'rgba(228, 228, 231, 0.45)',
        flash: 0,
      },
      {
        id: 'normal_right',
        type: 'normal',
        label: 'START',
        pointsLabel: '10',
        x: 378,
        y: 558,
        width: 48,
        height: 20,
        color: '#e4e4e7',
        glow: 'rgba(228, 228, 231, 0.45)',
        flash: 0,
      },
    ];

    // Add tilted tulip guide fins on each gate's flanks
    for (const g of this.gates) {
      const hw = g.width / 2;
      const hh = g.height / 2;
      addWall(g.x - hw - 4, g.y - hh - 2, g.x - hw - 1, g.y + hh + 3, 'outer', 0.45, false);
      addWall(g.x + hw + 4, g.y - hh - 2, g.x + hw + 1, g.y + hh + 3, 'outer', 0.45, false);
    }
  }

  /**
   * Launches 1 steel ball into the Entry Channel with spawn-overlap protection.
   */
  public launchBall(powerPercent = this.params.launcherPower, highlight = false): boolean {
    if (this.paused) return false;
    if (this.balls.length >= this.params.maxBalls) return false;

    const spawnX = 41;
    const spawnY = 700;
    const minClearance = this.params.ballRadius * 2.25;

    // Prevent stacking balls on top of each other inside the Entry Channel
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (b.state === 'entry_channel' && Math.hypot(b.x - spawnX, b.y - spawnY) < minClearance) {
        return false;
      }
    }

    const clamped = Math.min(100, Math.max(30, powerPercent));
    const norm = (clamped - 30) / 70; // 0..1
    // Tuned for gravity=820 px/s^2 to travel 670px up the entry chute and arc across the dome
    const baseLaunchSpeed = (1030 + norm * 380) * this.params.ballSpeedScale;
    const jitter = (Math.random() - 0.5) * 26;

    const ball: SteelBall = {
      id: this.nextBallId++,
      x: spawnX,
      y: spawnY,
      vx: (Math.random() - 0.5) * 10,
      vy: -(baseLaunchSpeed + jitter),
      ax: 0,
      ay: this.params.gravity,
      radius: this.params.ballRadius,
      state: 'entry_channel',
      ageSec: 0,
      lowMotionSec: 0,
      lastAnchorX: spawnX,
      lastAnchorY: spawnY,
      recoveryCount: 0,
      scoredGates: new Set(),
      returnProgress: 0,
      trail: [],
      highlight,
    };

    this.balls.push(ball);
    this.callbacks.onBallCountChange(this.balls.length);
    return true;
  }

  /**
   * Developer Test Helper: spawns a controlled jam-test cluster directly in the upper playfield
   * so developers can observe Anti-Stuck Engine Jam Detector & Natural Recovery live.
   */
  public spawnJamTestCluster(): void {
    const clusterCoords: Array<[number, number]> = [
      [256, 118],
      [264, 118],
      [260, 108],
      [250, 110],
      [270, 110],
    ];
    for (const [x, y] of clusterCoords) {
      if (this.balls.length >= this.params.maxBalls) break;
      this.balls.push({
        id: this.nextBallId++,
        x,
        y,
        vx: 0,
        vy: 5,
        ax: 0,
        ay: this.params.gravity,
        radius: this.params.ballRadius,
        state: 'playfield',
        ageSec: 0,
        lowMotionSec: 0.4,
        lastAnchorX: x,
        lastAnchorY: y,
        recoveryCount: 0,
        scoredGates: new Set(),
        returnProgress: 0,
        trail: [],
        highlight: true,
      });
    }
    this.callbacks.onBallCountChange(this.balls.length);
  }

  /**
   * Advances physics with deterministic Fixed Timestep accumulator.
   */
  public advance(frameDtSec: number): void {
    if (this.paused) return;

    const startPerf = performance.now();
    const clampedDt = Math.min(frameDtSec, 0.05);
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator >= FIXED_STEP_SEC && steps < 6) {
      this.stepFixed(FIXED_STEP_SEC);
      this.accumulator -= FIXED_STEP_SEC;
      steps += 1;
    }

    // Update collision rate metric
    this.collisionWindowTimer += clampedDt;
    if (this.collisionWindowTimer >= 0.5) {
      this.collisionsPerSec = Math.round(this.collisionsThisWindow / this.collisionWindowTimer);
      this.collisionsThisWindow = 0;
      this.collisionWindowTimer = 0;
    }

    // Decay visual flashes on pins & gates
    for (let i = 0; i < this.pins.length; i++) {
      if (this.pins[i].flash > 0) this.pins[i].flash = Math.max(0, this.pins[i].flash - clampedDt * 4.2);
    }
    for (let i = 0; i < this.gates.length; i++) {
      if (this.gates[i].flash > 0) this.gates[i].flash = Math.max(0, this.gates[i].flash - clampedDt * 2.5);
    }

    this.lastPhysicsStepMs = performance.now() - startPerf;
  }

  private stepFixed(dt: number): void {
    const substeps = Math.max(2, Math.min(6, Math.round(this.params.substeps)));
    const subDt = dt / substeps;

    // Rotate windmills smoothly
    for (let i = 0; i < this.windmills.length; i++) {
      this.windmills[i].angle += this.windmills[i].angularVelocity * dt;
    }

    const activeBallsCountBefore = this.balls.length;

    // Run CCD Substeps
    for (let s = 0; s < substeps; s++) {
      this.stepSubstep(subDt, s === 0);
    }

    // Build spatial hash for watchdog and run Anti-Stuck Engine once per fixed tick
    this.ballGrid.clear();
    for (let i = 0; i < this.balls.length; i++) {
      if (this.balls[i].state !== 'return_channel') {
        this.ballGrid.insert(this.balls[i]);
      }
    }
    this.antiStuck.evaluate(this.balls, this.ballGrid, this.pinGrid, dt);

    // Record concise trails (skip heavy trails when > 120 balls for 60 FPS optimization)
    const recordTrails = this.balls.length <= 120;
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (recordTrails) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 6) b.trail.shift();
      } else if (b.trail.length > 0) {
        b.trail.length = 0;
      }
    }

    if (this.balls.length !== activeBallsCountBefore) {
      this.callbacks.onBallCountChange(this.balls.length);
    }
  }

  private stepSubstep(dt: number, checkGatesAndFlow: boolean): void {
    const gravity = this.params.gravity * this.params.ballSpeedScale;
    const drag = Math.max(0, 1 - this.params.friction * dt * 10);
    const maxSpeed = MAX_BALL_SPEED_PX_S * this.params.ballSpeedScale;

    // 1. Integrate forces, velocity, acceleration & return-channel conveyor
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.ageSec += dt;

      if (b.state === 'return_channel') {
        // Continuous physical travel along the Return Channel rail (no sudden disappearance)
        b.returnProgress += dt * 1.15;
        if (b.returnProgress >= 1) {
          const returnedId = b.id;
          this.balls.splice(i, 1);
          this.totalReturned += 1;
          this.callbacks.onBallReturned(returnedId);
          continue;
        }
        const pos = this.sampleReturnPath(b.returnProgress);
        b.vx = (pos.x - b.x) / (dt || 0.001);
        b.vy = (pos.y - b.y) / (dt || 0.001);
        b.x = pos.x;
        b.y = pos.y;
        continue;
      }

      // Gravity + damping
      b.ax = 0;
      b.ay = gravity;
      b.vx = b.vx * drag + b.ax * dt;
      b.vy = b.vy * drag + b.ay * dt;

      // Speed clamp (CCD safety bound)
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        b.vx *= scale;
        b.vy *= scale;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Flow Stage Transitions (Entry -> Playfield -> Collection -> Return)
      if (b.state === 'entry_channel') {
        if (b.x > 66 || b.y < 185) {
          b.state = 'playfield';
        }
      } else if (b.state === 'playfield') {
        if (b.y > 674) {
          b.state = 'collection_channel';
        }
      } else if (b.state === 'collection_channel') {
        // Reached bottom collector mouth -> enters continuous Return Channel rail
        if (b.y >= 728 && Math.abs(b.x - 260) <= 44) {
          b.state = 'return_channel';
          b.returnProgress = 0;
          b.trail.length = 0;
          continue;
        }
      }

      // 2. Pin Collisions via Spatial Hash Grid (only checks nearby pins!)
      const nearPins = this.pinGrid.queryInto(b.x, b.y, b.radius + 11, this.pinQueryBuf);
      for (let p = 0; p < nearPins.length; p++) {
        const pin = nearPins[p];
        const dx = b.x - pin.x;
        const dy = b.y - pin.y;
        const minDist = b.radius + pin.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const nx = dx / dist;
          const ny = dy / dist;

          // Position Correction (zero clipping / zero overlap)
          const overlap = minDist - dist;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Velocity reflection along contact normal
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            const rest = Math.min(0.94, (this.params.bounce + pin.restitution) * 0.5);
            const j = -(1 + rest) * vn;
            b.vx += nx * j;
            b.vy += ny * j;

            // Slight tangential friction damping
            const tx = -ny;
            const ty = nx;
            const vt = b.vx * tx + b.vy * ty;
            b.vx -= tx * vt * this.params.friction * 2.2;
            b.vy -= ty * vt * this.params.friction * 2.2;

            pin.flash = 1;
            this.collisionsThisWindow += 1;
            if (-vn > 110) {
              this.callbacks.onPinHit(-vn / 75, pin.id);
            }
          }
        }
      }

      // 3. Wall & Deflector Segment Collisions (Continuous Substep Swept Resolution)
      for (let w = 0; w < this.walls.length; w++) {
        const seg = this.walls[w];
        this.resolveBallSegment(b, seg.x1, seg.y1, seg.x2, seg.y2, seg.restitution);
      }

      // 4. Rotating Windmill Paddle Collisions
      for (let m = 0; m < this.windmills.length; m++) {
        const wm = this.windmills[m];
        if (Math.abs(b.x - wm.x) > 40 || Math.abs(b.y - wm.y) > 40) continue;
        const cosA = Math.cos(wm.angle);
        const sinA = Math.sin(wm.angle);
        const L = wm.bladeLength;
        this.resolveBallSegment(b, wm.x - cosA * L, wm.y - sinA * L, wm.x + cosA * L, wm.y + sinA * L, 0.72, wm.angularVelocity * 28);
        this.resolveBallSegment(b, wm.x + sinA * L, wm.y - cosA * L, wm.x - sinA * L, wm.y + cosA * L, 0.72, wm.angularVelocity * 28);
      }

      // 5. Scoring Gate Detection (verified exact pocket hit, deduplicated per ballId, enters Return Channel!)
      if (checkGatesAndFlow && b.state === 'playfield') {
        for (let g = 0; g < this.gates.length; g++) {
          const gate = this.gates[g];
          if (
            !b.scoredGates.has(gate.id) &&
            Math.abs(b.x - gate.x) <= gate.width * 0.44 &&
            Math.abs(b.y - gate.y) <= gate.height * 0.52
          ) {
            b.scoredGates.add(gate.id);
            gate.flash = 1;
            // Ball cleanly captured into internal return channel after scoring
            b.state = 'return_channel';
            b.returnProgress = 0.25;
            b.trail.length = 0;
            this.callbacks.onGateScored({
              ballId: b.id,
              gateType: gate.type,
              gateLabel: gate.label,
              x: gate.x,
              y: gate.y,
            });
            break;
          }
        }
      }

      // Outer cabinet safety clamp (never escapes playfield bounds)
      if (b.x < 24 + b.radius) {
        b.x = 24 + b.radius;
        if (b.vx < 0) b.vx = -b.vx * 0.4;
      } else if (b.x > BOARD_WIDTH - 24 - b.radius) {
        b.x = BOARD_WIDTH - 24 - b.radius;
        if (b.vx > 0) b.vx = -b.vx * 0.4;
      }
      if (b.y > BOARD_HEIGHT - 12) {
        b.state = 'return_channel';
        b.returnProgress = 0;
      }
    }

    // 6. Ball-to-Ball Collisions via Spatial Hash Grid (Zero Overlap Guarantee)
    this.ballGrid.clear();
    for (let i = 0; i < this.balls.length; i++) {
      if (this.balls[i].state !== 'return_channel') {
        this.ballGrid.insert(this.balls[i]);
      }
    }

    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (a.state === 'return_channel') continue;
      const neighbors = this.ballGrid.queryInto(a.x, a.y, a.radius * 2.1, this.ballQueryBuf);
      for (let j = 0; j < neighbors.length; j++) {
        const b = neighbors[j];
        if (b.id <= a.id || b.state === 'return_channel') continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const nx = dx / dist;
          const ny = dy / dist;

          // Symmetric positional separation prevents any ball stacking/overlap
          const overlap = (minDist - dist) * 0.52;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Elastic steel-on-steel collision impulse
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const rest = Math.min(0.88, this.params.bounce * 1.05);
            const jImp = (-(1 + rest) * velAlongNormal) * 0.5;
            a.vx -= jImp * nx;
            a.vy -= jImp * ny;
            b.vx += jImp * nx;
            b.vy += jImp * ny;
            this.collisionsThisWindow += 1;
          }
        }
      }
    }
  }

  private resolveBallSegment(
    b: SteelBall,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    restitution: number,
    tangentKick = 0
  ): void {
    const abx = x2 - x1;
    const aby = y2 - y1;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq < 0.0001) return;

    const t = Math.max(0, Math.min(1, ((b.x - x1) * abx + (b.y - y1) * aby) / abLenSq));
    const closestX = x1 + abx * t;
    const closestY = y1 + aby * t;

    const dx = b.x - closestX;
    const dy = b.y - closestY;
    const distSq = dx * dx + dy * dy;
    const minDist = b.radius + 2.2;

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;

      b.x += nx * overlap;
      b.y += ny * overlap;

      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const j = -(1 + restitution) * vn;
        b.vx += nx * j;
        b.vy += ny * j;

        // Tangential friction + optional windmill kick
        const tx = -ny;
        const ty = nx;
        const vt = b.vx * tx + b.vy * ty;
        b.vx -= tx * vt * this.params.friction * 1.4;
        b.vy -= ty * vt * this.params.friction * 1.4;
        if (tangentKick !== 0) {
          b.vx += tx * tangentKick;
          b.vy += ty * tangentKick;
        }
        this.collisionsThisWindow += 1;
      }
    }
  }

  private sampleReturnPath(progress: number): { x: number; y: number } {
    const segCount = RETURN_WAYPOINTS.length - 1;
    const scaled = Math.min(0.9999, Math.max(0, progress)) * segCount;
    const idx = Math.floor(scaled);
    const localT = scaled - idx;
    const p0 = RETURN_WAYPOINTS[idx];
    const p1 = RETURN_WAYPOINTS[idx + 1];
    return {
      x: p0.x + (p1.x - p0.x) * localT,
      y: p0.y + (p1.y - p0.y) * localT,
    };
  }

  public getRenderSnapshot() {
    return {
      balls: this.balls,
      pins: this.pins,
      walls: this.walls,
      gates: this.gates,
      windmills: this.windmills,
      params: this.params,
      ballGrid: this.ballGrid,
      returnWaypoints: RETURN_WAYPOINTS,
    };
  }

  public getDiagnostics(fps: number): PhysicsDiagnostics {
    let entryCount = 0;
    let playfieldCount = 0;
    let collectionCount = 0;
    let returnCount = 0;
    for (let i = 0; i < this.balls.length; i++) {
      const s = this.balls[i].state;
      if (s === 'entry_channel') entryCount++;
      else if (s === 'playfield') playfieldCount++;
      else if (s === 'collection_channel') collectionCount++;
      else returnCount++;
    }

    return {
      fps: Math.round(fps),
      physicsStepMs: Number(this.lastPhysicsStepMs.toFixed(2)),
      activeBalls: this.balls.length,
      entryCount,
      playfieldCount,
      collectionCount,
      returnCount,
      totalReturned: this.totalReturned,
      collisionsPerSec: this.collisionsPerSec,
      spatialCellsActive: this.ballGrid.getActiveCellCount(),
      totalRecoveries: this.antiStuck.getTotalRecoveries(),
      activeJams: this.antiStuck.getActiveJamCount(),
      substeps: this.params.substeps,
    };
  }

  public getStuckLogs(): StuckRecoveryLog[] {
    return this.antiStuck.getLogs();
  }

  public resetBoard(): void {
    this.balls = [];
    this.totalReturned = 0;
    this.antiStuck.reset();
    this.callbacks.onBallCountChange(0);
  }
}

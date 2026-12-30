import Matter from 'matter-js';
import type { CabinetSkillId } from '../data/cabinetCustomization';
import type { GateType, GoddessCharacter, QualityPreset } from '../types/game';
import { CABINET_CONFIG_MAP } from './cabinets/cabinetConfigs';
import { MechanicalMovementEngine } from './cabinets/MechanicalMovementEngine';
import type {
  BallJourneyRecord,
  BallJourneyState,
  BonusSystemSnapshot,
  CabinetConfiguration,
  CabinetId,
  FinalCollectionChannelConfig,
  RoundLedgerSnapshot,
} from './cabinets/types';
import { BonusSystem, type BonusRewardEvent } from './systems/bonusSystem';
import { ObstacleSystem, type ObstacleCollisionEvent } from './systems/obstacleSystem';
import { SpinnerSystem } from './systems/spinnerSystem';

export const BOARD_WIDTH = 520;
export const BOARD_HEIGHT = 760;

interface BallMeta {
  ballId: number;
  body: Matter.Body;
  prevX: number;
  prevY: number;
  radius: number;
  isGolden: boolean;
  isSplitBonus: boolean;
  inLaunchChute: boolean;
  playfieldCollisionReady: boolean;
  journeyState: BallJourneyState;
  createdAt: number;
  anchorTime: number;
  anchorX: number;
  anchorY: number;
  zoneAnchorTime: number;
  zoneAnchorX: number;
  zoneAnchorY: number;
  nudgeCount: number;
  consumed: boolean;
  scoredGates: Set<string>;
  trail: Array<{ x: number; y: number }>;
}

interface PinVisual {
  body: Matter.Body;
  x: number;
  y: number;
  radius: number;
  flash: number;
  gold?: boolean;
}

interface GateDefinition {
  id: string;
  type: GateType;
  label: string;
  pointsLabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  glow: string;
  flash: number;
  sensor: Matter.Body;
}

interface CollectionChannelRuntime {
  config: FinalCollectionChannelConfig;
  sensor: Matter.Body;
  flash: number;
  hitCount: number;
}

interface Particle {
  active: boolean;
  kind: 'element' | 'spark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  shape: GoddessCharacter['particleShape'];
}

interface ElectricArc {
  active: boolean;
  points: Array<{ x: number; y: number }>;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onGateScored: (payload: {
    ballId: number;
    gateType: GateType;
    gateLabel: string;
    x: number;
    y: number;
  }) => void;
  onPinCollision: (speed: number) => void;
  onWindmillCollision?: (speed: number) => void;
  onMechanicalCollision?: (payload: {
    mechanismId: string;
    kind: string;
    isSpringOrKicker: boolean;
    intensity: number;
  }) => void;
  onElectricArc?: (intensity: number) => void;
  onBallCollected: (payload?: {
    ballId: number;
    channelId: string;
    channelLabel: string;
    points: number;
  }) => void;
  onActiveBallCountChange: (count: number) => void;
  onLedgerUpdated?: (snapshot: RoundLedgerSnapshot) => void;
  onObstacleScored?: (event: ObstacleCollisionEvent & { awardedPoints: number }) => void;
  onSpinnerScored?: (payload: { label: string; points: number; intensity: number }) => void;
  onBonusEvent?: (event: BonusRewardEvent) => void;
  onBonusSnapshotUpdated?: (snapshot: BonusSystemSnapshot) => void;
  onFlipperSwing?: (side: 'left' | 'right') => void;
}

interface WindmillDef {
  body: Matter.Body;
  x: number;
  y: number;
  radius: number;
  angle: number;
  prevAngle: number;
  speed: number;
  flash: number;
  color: string;
}

const FIXED_DT = 1000 / 120; // 120Hz sub-stepping prevents tunneling/clipping
const MAX_ACTIVE_BALLS = 85;
// Ball radius tuned so EVERY gap across pins, chute, windmills, and gates guarantees smooth passage
const BALL_RADIUS = 7.4;
const GOLDEN_GIANT_RADIUS = 8.6;
const MAX_BALL_SPEED = 18.8;

// Collision bitmasks: balls climbing the narrow 1-way launch chute never wedge against each other,
// then enable full ball-to-ball physics immediately upon exiting into the open playfield.
const CAT_STATIC = 0x0001;
const CAT_CHUTE_BALL = 0x0002;
const CAT_PLAYFIELD_BALL = 0x0004;

// 7-Style Super Fever Neon Ball Palettes (module-level constant to avoid per-frame allocation)
const SUPER_FEVER_NEON_BALLS = [
  // 0: นีออนชมพูฟูเชีย — วงแหวนพลาสมา
  { core: '#fff0f8', mid: '#ff5eb8', edge: '#ff1684', deep: '#7a063f', trailRgb: '255, 45, 149', glow: 'rgba(255, 45, 149, 0.9)', pattern: 'ring' as const },
  // 1: นีออนฟ้าไซแอน — วงซ้อนไฟฟ้า
  { core: '#ecfeff', mid: '#38f6ff', edge: '#00d9ff', deep: '#064e63', trailRgb: '0, 245, 255', glow: 'rgba(0, 245, 255, 0.9)', pattern: 'double_ring' as const },
  // 2: นีออนทองสุริยัน — ประกายดาว 4 แฉก
  { core: '#fffbeb', mid: '#fde047', edge: '#f59e0b', deep: '#78350f', trailRgb: '255, 215, 0', glow: 'rgba(255, 215, 0, 0.92)', pattern: 'star' as const },
  // 3: นีออนม่วงอัลตรา — วงโคจรเฉียง
  { core: '#faf5ff', mid: '#d870ff', edge: '#a820ff', deep: '#4c0b7a', trailRgb: '192, 38, 255', glow: 'rgba(192, 38, 255, 0.9)', pattern: 'orbit' as const },
  // 4: นีออนเขียวมรกต — แกนเลเซอร์
  { core: '#ecfdf5', mid: '#4dffb2', edge: '#00e676', deep: '#065f36', trailRgb: '0, 255, 136', glow: 'rgba(0, 255, 136, 0.9)', pattern: 'core_dot' as const },
  // 5: นีออนส้มเพลิง — กากบาทไฟนีออน
  { core: '#fff7ed', mid: '#ff9a3c', edge: '#ff5500', deep: '#7c2d12', trailRgb: '255, 106, 0', glow: 'rgba(255, 106, 0, 0.9)', pattern: 'cross' as const },
  // 6: นีออนแดงทับทิม — มงกุฎทับทิมเรืองแสง
  { core: '#fff1f2', mid: '#ff5c82', edge: '#ff0f4b', deep: '#7f0a27', trailRgb: '255, 30, 86', glow: 'rgba(255, 30, 86, 0.9)', pattern: 'diamond' as const },
] as const;

export class PachinkoEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: Matter.Engine;
  private world: Matter.World;
  private callbacks: EngineCallbacks;

  private activeCharacter: GoddessCharacter;
  private activeSkill: CabinetSkillId = 'magnet_pull';
  private launchCount = 0;
  private lightingIntensity = 1;
  private feverLevel: 'normal' | 'character' | 'fever' | 'super_fever' = 'normal';
  private paused = false;
  private hasRenderedPausedFrame = false;
  private destroyed = false;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private accumulator = 0;
  private currentFps = 60;
  private readonly fpsRing = new Float32Array(24);
  private fpsRingIdx = 0;
  private fpsRingCount = 0;
  private fpsRingSum = 0;

  private nextBallId = 1;
  private balls: Map<number, BallMeta> = new Map();
  private bodyIdToBallId: Map<number, number> = new Map();
  private ballLedger: Map<number, BallJourneyRecord> = new Map();
  private pendingScoreEvents = 0;
  private acceptingLaunches = true;
  private simTimeMs = 0;
  private fastSettleMode = false;

  private cabinetConfig: CabinetConfiguration = CABINET_CONFIG_MAP[1];
  private mechanicalEngine: MechanicalMovementEngine;
  private spinnerSystem: SpinnerSystem;
  private obstacleSystem: ObstacleSystem;
  private bonusSystem: BonusSystem;
  private cabinetRailBodies: Matter.Body[] = [];
  private collectionChannels: CollectionChannelRuntime[] = [];
  private collectionSensorMap: Map<number, CollectionChannelRuntime> = new Map();
  private collectionDividerBodies: Matter.Body[] = [];

  private pinBodyMap: Map<number, PinVisual> = new Map();
  private pins: PinVisual[] = [];
  private gates: GateDefinition[] = [];
  private gateBodyMap: Map<number, GateDefinition> = new Map();
  private windmills: WindmillDef[] = [];
  private windmillBodyMap: Map<number, WindmillDef> = new Map();
  private windmillSpeedMultiplier = 0;
  private wallsForRender: Array<Array<{ x: number; y: number }>> = [];
  private qualityPreset: QualityPreset = 'auto';
  private qualityTier: 'high' | 'medium' | 'low' = 'high';
  private isMobileViewport = false;
  private qualityEvalTimer = 0;
  private readonly activeBallBodiesScratch: Matter.Body[] = [];

  private particles: Particle[] = [];
  private particleCursor = 0;
  private electricArcs: ElectricArc[] = [];
  private arcCursor = 0;
  private shockwaves: ShockwaveRing[] = [];
  private shockwaveCursor = 0;
  private impactFlashAlpha = 0;
  private impactFlashColor = '#ffffff';
  private shakeMag = 0;
  private reducedMotion = false;
  private floatingScores: FloatingScore[] = [];
  private collectedTrayVisual = 0;
  private timeElapsed = 0;
  private collisionHandler: ((event: Matter.IEventCollision<Matter.Engine>) => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    character: GoddessCharacter,
    callbacks: EngineCallbacks,
    initialCabinetId: CabinetId = 1
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to initialize 2D Canvas context for Pachinko board.');
    }
    this.ctx = context;
    this.activeCharacter = character;
    this.callbacks = callbacks;

    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 0.94, scale: 0.001 },
      positionIterations: 10,
      velocityIterations: 8,
    });
    this.world = this.engine.world;
    this.mechanicalEngine = new MechanicalMovementEngine(this.world);
    this.spinnerSystem = new SpinnerSystem(this.world);
    this.obstacleSystem = new ObstacleSystem(this.world);
    this.bonusSystem = new BonusSystem(
      (CABINET_CONFIG_MAP[initialCabinetId] ?? CABINET_CONFIG_MAP[1]).bonusConfig
    );

    this.initAdaptiveQualityTier();
    this.initVfxPools();
    this.buildFixedChassisGeometry();
    this.loadCabinet(initialCabinetId);
    this.attachCollisionHandlers();
    this.resizeCanvas();
  }

  private initAdaptiveQualityTier(): void {
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 6 : 6;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    this.isMobileViewport = width < 768;
    const isNarrowMobile = width < 640;
    if (cores <= 2) {
      this.qualityTier = 'low';
    } else if (cores <= 4 || isNarrowMobile) {
      this.qualityTier = 'medium';
    } else {
      this.qualityTier = 'high';
    }
  }

  public setQualityPreset(preset: QualityPreset): void {
    this.qualityPreset = preset;
    if (preset === 'auto') {
      this.initAdaptiveQualityTier();
    } else {
      this.qualityTier = preset;
    }
    this.qualityEvalTimer = 0;
    this.resizeCanvas();
  }

  private evaluateAdaptiveQuality(dtSec: number): void {
    if (this.qualityPreset !== 'auto') return;
    this.qualityEvalTimer += dtSec;
    if (this.qualityEvalTimer < 1.5 || this.fpsRingCount < 16) return;
    this.qualityEvalTimer = 0;

    const prevTier = this.qualityTier;
    if (this.currentFps < 44) {
      this.qualityTier = this.qualityTier === 'high' ? 'medium' : 'low';
    } else if (this.currentFps > 57 && this.balls.size < 32) {
      if (this.qualityTier === 'low') {
        this.qualityTier = 'medium';
      } else if (this.qualityTier === 'medium' && typeof window !== 'undefined' && window.innerWidth >= 640) {
        this.qualityTier = 'high';
      }
    }
    if (prevTier !== this.qualityTier) {
      this.resizeCanvas();
    }
  }

  private initVfxPools(): void {
    const PARTICLE_POOL_SIZE = 240;
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      kind: 'element',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      alpha: 0,
      color: '#ffffff',
      life: 0,
      maxLife: 0.5,
      rotation: 0,
      vRot: 0,
      shape: 'ember',
    }));

    const ARC_POOL_SIZE = 18;
    this.electricArcs = Array.from({ length: ARC_POOL_SIZE }, () => ({
      active: false,
      points: [],
      color: '#38bdf8',
      life: 0,
      maxLife: 0.22,
      width: 2,
    }));

    const SHOCKWAVE_POOL_SIZE = 24;
    this.shockwaves = Array.from({ length: SHOCKWAVE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 4,
      maxRadius: 48,
      color: '#ffffff',
      life: 0,
      maxLife: 0.42,
      lineWidth: 2.5,
    }));
  }

  public setCharacter(character: GoddessCharacter): void {
    this.activeCharacter = character;
    this.hasRenderedPausedFrame = false;
  }

  public setCabinetSkill(skillId: CabinetSkillId): void {
    this.activeSkill = skillId;
    // Update gravity immediately for Moon Float skill
    this.engine.gravity.y = skillId === 'moon_float' ? 0.56 : 0.94;
    // Update pin restitution immediately for Hyper Bounce skill
    const pinRestitution = skillId === 'hyper_bounce' ? 0.92 : 0.62;
    for (const pin of this.pins) {
      pin.body.restitution = pinRestitution;
    }
  }

  public setFeverLevel(level: 'normal' | 'character' | 'fever' | 'super_fever'): void {
    this.feverLevel = level;
    this.hasRenderedPausedFrame = false;
  }

  public setLightingIntensity(intensity: number): void {
    this.lightingIntensity = Math.min(1.5, Math.max(0.25, intensity));
    this.hasRenderedPausedFrame = false;
  }

  public setWindmillSpeedMultiplier(mult: number): void {
    const safeMult = Math.min(2.6, Math.max(0, mult));
    this.windmillSpeedMultiplier = safeMult;
    const mechScale = safeMult <= 0 ? 0.9 : Math.max(0.75, safeMult * 0.72);
    this.mechanicalEngine.setSpeedScale(mechScale);
    this.spinnerSystem.setSpeedScale(safeMult <= 0 ? 1 : Math.max(0.85, safeMult * 0.85));
    this.hasRenderedPausedFrame = false;
  }

  public setFlipper(side: 'left' | 'right', pressed: boolean): void {
    const changed = this.obstacleSystem.setFlipperPressed(side, pressed);
    if (changed && pressed) {
      this.callbacks.onFlipperSwing?.(side);
    }
  }

  public spawnMultiballBonus(_count: number): number {
    // Disabled: steel balls must only enter the board from explicit player launches
    return 0;
  }

  public getBonusSnapshot(): BonusSystemSnapshot {
    const dt = this.obstacleSystem.getDropTargetCounts();
    return this.bonusSystem.getSnapshot(dt.remaining, dt.total);
  }

  private emitBonusSnapshot(): void {
    this.callbacks.onBonusSnapshotUpdated?.(this.getBonusSnapshot());
  }

  private handleBonusReward(event: BonusRewardEvent | null): void {
    if (!event) return;
    this.spawnFloatingPopup(260, 152, event.title, event.accentColor);
    this.callbacks.onBonusEvent?.(event);
    this.emitBonusSnapshot();
  }

  public setAcceptingLaunches(accepting: boolean): void {
    this.acceptingLaunches = accepting;
  }

  public setSafeParkingMode(park: boolean): void {
    this.mechanicalEngine.setSafeParkingMode(park);
    this.emitLedgerSnapshot();
  }

  public setFastSettleMode(enabled: boolean): void {
    this.fastSettleMode = enabled;
  }

  /**
   * Returns true when there are active balls on the board and EVERY active ball
   * has effectively stopped moving (or is stalled in place).
   */
  public areAllActiveBallsStopped(): boolean {
    if (this.balls.size === 0) return false;
    if (this.paused) return true;
    for (const meta of this.balls.values()) {
      if (meta.consumed) continue;
      const speed = Math.hypot(meta.body.velocity.x, meta.body.velocity.y);
      const stalledMs = this.simTimeMs - meta.anchorTime;
      if (speed >= 0.55 && stalledMs < 750) {
        return false;
      }
    }
    return true;
  }

  /**
   * Immediately settles every remaining active ball into its matching Final Collection Channel
   * (awarding full channel points & ledger settlement) and reconciles any orphan ledger rows,
   * guaranteeing activeBallCount === 0 and allBallsSettled === true with zero lost score.
   */
  public forceSettleAllActiveBalls(reason = 'auto_stalled_settle'): number {
    let settledNow = 0;
    const activeIds = Array.from(this.balls.keys());

    for (const ballId of activeIds) {
      const meta = this.balls.get(ballId);
      if (!meta) continue;
      this.obstacleSystem.releaseBallIfCaptured(ballId);
      if (!meta.consumed) {
        const rec = this.ballLedger.get(ballId);
        if (rec) {
          rec.recoveryCount += 1;
          rec.recoveryEvents.push({
            timestamp: Date.now(),
            reason,
            fromX: Math.round(meta.body.position.x),
            fromY: Math.round(meta.body.position.y),
            action: 'guided_release',
          });
        }
        const ch = this.getChannelForX(meta.body.position.x);
        if (ch) {
          this.settleBallInChannel(meta, ch);
        } else {
          meta.consumed = true;
          if (rec && rec.state !== 'SETTLED') {
            rec.state = 'SETTLED';
            rec.settledAt = Date.now();
          }
        }
        settledNow += 1;
      }
      Matter.Composite.remove(this.world, meta.body);
      this.bodyIdToBallId.delete(meta.body.id);
      this.balls.delete(ballId);
    }

    // Reconcile any orphan ledger records whose ball body was already removed so round exit never deadlocks
    const fallbackCh = this.collectionChannels[Math.floor(this.collectionChannels.length / 2)] ?? null;
    for (const rec of this.ballLedger.values()) {
      if (rec.state !== 'SETTLED') {
        rec.state = 'SETTLED';
        rec.settledAt = Date.now();
        if (!rec.destinationId && fallbackCh) {
          rec.destinationId = fallbackCh.config.id;
          rec.destinationLabel = fallbackCh.config.label;
          rec.destinationType = 'collection_channel';
          rec.pointsEarned = fallbackCh.config.points;
        }
      }
    }

    this.pendingScoreEvents = 0;
    this.callbacks.onActiveBallCountChange(0);
    this.emitLedgerSnapshot();
    return settledNow;
  }

  public getCabinetConfig(): CabinetConfiguration {
    return this.cabinetConfig;
  }

  public getRoundLedgerSnapshot(): RoundLedgerSnapshot {
    let settledBallCount = 0;
    let totalRecoveryEvents = 0;
    let ledgerCollectionScore = 0;
    const channelCounts: Record<
      string,
      { label: string; count: number; points: number; color: string }
    > = {};

    for (const ch of this.collectionChannels) {
      channelCounts[ch.config.id] = {
        label: ch.config.label,
        count: ch.hitCount,
        points: ch.config.points,
        color: ch.config.color,
      };
    }

    const ballRecords: BallJourneyRecord[] = [];
    for (const rec of this.ballLedger.values()) {
      ballRecords.push(rec);
      if (rec.state === 'SETTLED') {
        settledBallCount += 1;
      }
      totalRecoveryEvents += rec.recoveryCount;
      if (rec.destinationType === 'collection_channel') {
        ledgerCollectionScore += rec.pointsEarned;
      }
    }

    const launchedCount = this.ballLedger.size;
    const activeBallCount = this.balls.size;
    const allBallsSettled =
      activeBallCount === 0 &&
      this.pendingScoreEvents === 0 &&
      settledBallCount === launchedCount;

    return {
      cabinetId: this.cabinetConfig.id,
      cabinetCode: this.cabinetConfig.code,
      cabinetName: this.cabinetConfig.thaiName,
      launchedCount,
      activeBallCount,
      settledBallCount,
      pendingScoreEvents: this.pendingScoreEvents,
      allBallsSettled,
      mechanismsSafe: this.mechanicalEngine.areMechanismsSafe(),
      totalRecoveryEvents,
      ledgerCollectionScore,
      channelCounts,
      ballRecords,
    };
  }

  private emitLedgerSnapshot(): void {
    this.callbacks.onLedgerUpdated?.(this.getRoundLedgerSnapshot());
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.shakeMag = 0;
    }
  }

  public triggerJackpotBurst(): void {
    const cx = 260;
    const cy = 240;
    this.spawnShockwave(cx, cy, 130, '#fbbf24', 4);
    this.spawnShockwave(cx, cy, 96, '#ff2e97', 3);
    this.spawnParticleBurst(cx, cy, 26, '#fbbf24');
    this.spawnMetalSparks(cx, cy, 0, -2, 18, '#fef08a');
    for (let i = 0; i < 4; i++) {
      const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.4;
      this.spawnElectricArc(
        cx,
        cy,
        cx + Math.cos(angle) * 115,
        cy + Math.sin(angle) * 115,
        i % 2 === 0 ? '#fbbf24' : '#38bdf8',
        2.6
      );
    }
    this.triggerImpactFlash('#fbbf24', 0.3);
    this.triggerScreenShake(7.5);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.hasRenderedPausedFrame = false;
    if (!paused) {
      this.accumulator = 0;
      this.lastFrameTime = performance.now();
    }
  }

  public getFps(): number {
    return Math.round(this.currentFps);
  }

  public getActiveBallCount(): number {
    return this.balls.size;
  }

  public spawnFloatingPopup(x: number, y: number, text: string, color: string): void {
    this.floatingScores.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.05,
    });
  }

  public resizeCanvas(): void {
    if (typeof window !== 'undefined') {
      this.isMobileViewport = window.innerWidth < 768;
    }
    const maxDpr =
      this.qualityTier === 'low'
        ? 1
        : this.isMobileViewport
          ? 1.4
          : this.qualityTier === 'medium'
            ? 1.5
            : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(BOARD_WIDTH * dpr);
    this.canvas.height = Math.round(BOARD_HEIGHT * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.hasRenderedPausedFrame = false;
  }

  private addWallSegment(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thickness = 14,
    restitution = 0.45,
    render = true
  ): Matter.Body {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const length = Math.hypot(x2 - x1, y2 - y1) + 2.5;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const body = Matter.Bodies.rectangle(cx, cy, length, thickness, {
      isStatic: true,
      angle,
      restitution,
      friction: 0.01,
      frictionStatic: 0.015,
      label: 'wall',
    });
    Matter.Composite.add(this.world, body);
    if (render) {
      this.wallsForRender.push([
        { x: x1, y: y1 },
        { x: x2, y: y2 },
      ]);
    }
    return body;
  }

  private pointToSegmentDistance(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /**
   * Automatic spatial clearance guard:
   * Ensures EVERY gap between pins, walls, windmills, moving mechanisms,
   * static cabinet rails, collection channels, and gates is >= 21.5px clear
   * so both normal (14.8px) and golden giant (17.2px) steel balls always pass freely!
   */
  private hasGuaranteedBallClearance(x: number, y: number, pinRadius: number): boolean {
    const minPinCenterDist = 31.5; // edge-to-edge gap >= 22.3px (safe for 14.8px normal & 17.2px golden giant balls)
    for (const existing of this.pins) {
      if (Math.hypot(x - existing.x, y - existing.y) < minPinCenterDist) {
        return false;
      }
    }

    // Keep >= 21.5px clear of left chute divider (inner face = 62), right outer wall (inner face = 491), & collection dividers
    if (x < 88 || x > 464 || y > 684) return false;

    // Keep >= 24px clear of upper dome inner arc (inner radius 230 -> keep center <= 201)
    if (y < 248) {
      const distFromDomeCenter = Math.hypot(x - 260, y - 248);
      if (distFromDomeCenter > 201) return false;
    }

    // Keep clear of all 6 windmill sweep circles
    for (const wm of this.windmills) {
      if (Math.hypot(x - wm.x, y - wm.y) < wm.radius + pinRadius + 24) {
        return false;
      }
    }

    // Keep clear of all 6 scoring gate mouths & cups
    for (const gate of this.gates) {
      const dx = Math.abs(x - gate.x);
      const dy = Math.abs(y - gate.y);
      if (dx < gate.width / 2 + 22 && dy < gate.height / 2 + 22) {
        return false;
      }
    }

    // Keep clear of every dynamic cabinet mechanism's full sweep envelope
    if (this.mechanicalEngine.overlapsSweepEnvelope(x, y, pinRadius + 18)) {
      return false;
    }

    // Keep clear of all cabinet spinners & mechanical obstacles (bumpers, targets, ramps, saucers, jackpot hole)
    if (this.spinnerSystem.overlapsEnvelope(x, y, pinRadius + 12)) {
      return false;
    }
    if (this.obstacleSystem.overlapsEnvelope(x, y, pinRadius + 12)) {
      return false;
    }

    // Keep clear of cabinet static deflection rails
    for (const rail of this.cabinetConfig.staticRails) {
      const dist = this.pointToSegmentDistance(x, y, rail.x1, rail.y1, rail.x2, rail.y2);
      if (dist < (rail.thickness ?? 8) / 2 + pinRadius + 23) {
        return false;
      }
    }

    return true;
  }

  private addPin(x: number, y: number, radius = 4.4, gold = false): void {
    if (!this.hasGuaranteedBallClearance(x, y, radius)) {
      return;
    }
    const pinBody = Matter.Bodies.circle(x, y, radius, {
      isStatic: true,
      restitution: this.activeSkill === 'hyper_bounce' ? 0.92 : 0.62,
      friction: 0.012,
      label: 'pin',
    });
    Matter.Composite.add(this.world, pinBody);
    const visual: PinVisual = { body: pinBody, x, y, radius, flash: 0, gold };
    this.pins.push(visual);
    this.pinBodyMap.set(pinBody.id, visual);
  }

  private addGate(config: {
    id: string;
    type: GateType;
    label: string;
    pointsLabel: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    glow: string;
  }): void {
    const { x, y, width, height } = config;
    const sensor = Matter.Bodies.rectangle(x, y + 3, width - 6, height - 2, {
      isStatic: true,
      isSensor: true,
      label: `gate:${config.id}`,
    });

    // Wide tulip guide walls splayed smoothly outward with ultra-low friction so balls never perch on the rim
    const halfW = width / 2;
    const leftWall = Matter.Bodies.rectangle(x - halfW - 3, y + 1, 4.5, height + 8, {
      isStatic: true,
      angle: -0.22,
      restitution: 0.48,
      friction: 0.005,
      label: 'gate_cup',
    });
    const rightWall = Matter.Bodies.rectangle(x + halfW + 3, y + 1, 4.5, height + 8, {
      isStatic: true,
      angle: 0.22,
      restitution: 0.48,
      friction: 0.005,
      label: 'gate_cup',
    });
    const floor = Matter.Bodies.rectangle(x, y + height / 2 + 5, width + 6, 6, {
      isStatic: true,
      restitution: 0.25,
      friction: 0.005,
      label: 'gate_cup',
    });

    Matter.Composite.add(this.world, [sensor, leftWall, rightWall, floor]);

    const def: GateDefinition = {
      ...config,
      flash: 0,
      sensor,
    };
    this.gates.push(def);
    this.gateBodyMap.set(sensor.id, def);
  }

  private buildFixedChassisGeometry(): void {
    // 1. Outer Japanese Pachinko Parabolic Dome & Closed Side/Floor Chassis (zero escape!)
    const cx = 260;
    const cy = 248;
    const r = 238;
    const domeSteps = 28;
    for (let i = 0; i < domeSteps; i++) {
      const a1 = Math.PI + (Math.PI * i) / domeSteps;
      const a2 = Math.PI + (Math.PI * (i + 1)) / domeSteps;
      this.addWallSegment(
        cx + Math.cos(a1) * r,
        cy + Math.sin(a1) * r,
        cx + Math.cos(a2) * r,
        cy + Math.sin(a2) * r,
        16,
        0.35
      );
    }

    // Left outer wall (x = 22, thickness = 14 -> inner right edge = 29)
    this.addWallSegment(22, 248, 22, 744, 14, 0.35);
    // Right outer wall (x = 498, thickness = 14 -> inner left edge = 491) — sealed all the way to floor
    this.addWallSegment(498, 248, 498, 744, 14, 0.42);
    // Closed airtight bottom chassis floor across the Final Collection Channels (x = 58..498)
    this.addWallSegment(58, 744, 498, 744, 14, 0.2, false);

    // 2. Inner Launch Lane Divider Rail (x = 58, thickness = 8 -> inner left edge = 54 -> 25px clear lane!)
    this.addWallSegment(58, 255, 58, 744, 8, 0.25);
    // Smooth inner curve at chute exit with generous 27px+ clearance from the outer dome
    const innerCurvePts: Array<[number, number]> = [
      [58, 255],
      [63, 222],
      [75, 194],
      [94, 170],
    ];
    for (let i = 0; i < innerCurvePts.length - 1; i++) {
      this.addWallSegment(
        innerCurvePts[i][0],
        innerCurvePts[i][1],
        innerCurvePts[i + 1][0],
        innerCurvePts[i + 1][1],
        8,
        0.22
      );
    }
    // Launch plunger base
    this.addWallSegment(22, 724, 58, 724, 12, 0.2, false);

    // 3. Open Center Playfield (central box removed for full ball & pin flow)

    // 4. Motorized Ball-Hitting Windmills (6 Blades — start stopped until player turns ON)
    const windmillPositions: Array<{
      x: number;
      y: number;
      radius: number;
      speed: number;
      color: string;
    }> = [
      { x: 124, y: 264, radius: 22, speed: 0.12, color: '#38bdf8' },
      { x: 396, y: 264, radius: 22, speed: -0.12, color: '#38bdf8' },
      { x: 118, y: 344, radius: 20, speed: -0.14, color: '#ff3e9d' },
      { x: 402, y: 344, radius: 20, speed: 0.14, color: '#c084fc' },
      { x: 168, y: 482, radius: 19, speed: 0.132, color: '#fbbf24' },
      { x: 352, y: 482, radius: 19, speed: -0.132, color: '#fbbf24' },
    ];
    for (const wm of windmillPositions) {
      const span = wm.radius * 2;
      const blade1 = Matter.Bodies.rectangle(wm.x, wm.y, span, 6.5, {
        restitution: 0.92,
        friction: 0.01,
        label: 'windmill',
      });
      const blade2 = Matter.Bodies.rectangle(wm.x, wm.y, 6.5, span, {
        restitution: 0.92,
        friction: 0.01,
        label: 'windmill',
      });
      const compound = Matter.Body.create({
        parts: [blade1, blade2],
        isStatic: true,
        label: 'windmill',
      });
      Matter.Composite.add(this.world, compound);
      const initialAngle = Math.PI / 4;
      Matter.Body.setAngle(compound, initialAngle);
      const def: WindmillDef = {
        body: compound,
        x: wm.x,
        y: wm.y,
        radius: wm.radius,
        angle: initialAngle,
        prevAngle: initialAngle,
        speed: wm.speed,
        flash: 0,
        color: wm.color,
      };
      this.windmills.push(def);
      this.windmillBodyMap.set(compound.id, def);
      this.windmillBodyMap.set(blade1.id, def);
      this.windmillBodyMap.set(blade2.id, def);
    }

    // 5. Scoring Gates (6 Classic Illuminated Pachinko Tulips)
    this.addGate({
      id: 'super_center',
      type: 'super',
      label: 'ซูเปอร์',
      pointsLabel: '500',
      x: 260,
      y: 174,
      width: 50,
      height: 22,
      color: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.72)',
    });

    this.addGate({
      id: 'character_left',
      type: 'character',
      label: 'เทพธิดา',
      pointsLabel: '50',
      x: 118,
      y: 414,
      width: 52,
      height: 22,
      color: '#ff3e9d',
      glow: 'rgba(255, 62, 157, 0.68)',
    });

    this.addGate({
      id: 'bonus_right',
      type: 'bonus',
      label: 'โบนัส',
      pointsLabel: '100',
      x: 402,
      y: 414,
      width: 52,
      height: 22,
      color: '#a855f7',
      glow: 'rgba(168, 85, 247, 0.68)',
    });

    this.addGate({
      id: 'fever_center',
      type: 'fever',
      label: 'ฟีเวอร์',
      pointsLabel: '300',
      x: 260,
      y: 524,
      width: 52,
      height: 22,
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.72)',
    });

    this.addGate({
      id: 'normal_left',
      type: 'normal',
      label: 'เริ่มต้น',
      pointsLabel: '10',
      x: 142,
      y: 568,
      width: 56,
      height: 20,
      color: '#e4e4e7',
      glow: 'rgba(228, 228, 231, 0.48)',
    });

    this.addGate({
      id: 'normal_right',
      type: 'normal',
      label: 'เริ่มต้น',
      pointsLabel: '10',
      x: 378,
      y: 568,
      width: 56,
      height: 20,
      color: '#e4e4e7',
      glow: 'rgba(228, 228, 231, 0.48)',
    });
  }

  private clearDynamicCabinetGeometry(): void {
    // Remove previous cabinet static rails
    for (const body of this.cabinetRailBodies) {
      Matter.Composite.remove(this.world, body);
    }
    this.cabinetRailBodies = [];

    // Remove previous pins
    for (const pin of this.pins) {
      Matter.Composite.remove(this.world, pin.body);
    }
    this.pins = [];
    this.pinBodyMap.clear();

    // Remove previous bottom collection channels & divider fins
    for (const ch of this.collectionChannels) {
      Matter.Composite.remove(this.world, ch.sensor);
    }
    this.collectionChannels = [];
    this.collectionSensorMap.clear();

    for (const div of this.collectionDividerBodies) {
      Matter.Composite.remove(this.world, div);
    }
    this.collectionDividerBodies = [];

    // Remove previous kinematic mechanisms, spinners, obstacles & magnetic loops
    this.mechanicalEngine.clear();
    this.spinnerSystem.clear();
    this.obstacleSystem.clear();
  }

  /**
   * Loads one of the 10 unique mechanical cabinet configurations and locks it for the round.
   * Only called at game initialization or when starting a brand new round after settlement.
   */
  public loadCabinet(cabinetId: CabinetId): void {
    this.resetBoard();
    this.clearDynamicCabinetGeometry();

    const cfg = CABINET_CONFIG_MAP[cabinetId] ?? CABINET_CONFIG_MAP[1];
    this.cabinetConfig = cfg;

    // 1. Build Cabinet-Specific Static Cyber Rails
    for (const rail of cfg.staticRails) {
      const cx = (rail.x1 + rail.x2) / 2;
      const cy = (rail.y1 + rail.y2) / 2;
      const length = Math.hypot(rail.x2 - rail.x1, rail.y2 - rail.y1) + 2;
      const angle = Math.atan2(rail.y2 - rail.y1, rail.x2 - rail.x1);
      const body = Matter.Bodies.rectangle(cx, cy, length, rail.thickness ?? 8, {
        isStatic: true,
        angle,
        restitution: rail.restitution ?? 0.56,
        friction: 0.012,
        frictionStatic: 0.015,
        label: `cabinet_rail:${rail.id}`,
      });
      Matter.Composite.add(this.world, body);
      this.cabinetRailBodies.push(body);
    }

    // 2. Load Dynamic 120Hz Mechanical Objects, Spinners, Obstacles & Magnetic Loop Fields
    this.mechanicalEngine.load(cfg.mechanisms, cfg.magneticFields);
    this.mechanicalEngine.setSpeedScale(
      this.windmillSpeedMultiplier <= 0 ? 0.9 : Math.max(0.75, this.windmillSpeedMultiplier * 0.72)
    );
    this.spinnerSystem.load(cfg.spinners);
    this.spinnerSystem.setSpeedScale(
      this.windmillSpeedMultiplier <= 0 ? 1 : Math.max(0.85, this.windmillSpeedMultiplier * 0.85)
    );
    this.obstacleSystem.load({
      popBumpers: cfg.popBumpers,
      slingshots: cfg.slingshots,
      dropTargets: cfg.dropTargets,
      standUpTargets: cfg.standUpTargets,
      movingTargets: cfg.movingTargets,
      ramps: cfg.ramps,
      saucers: cfg.saucers,
      jackpotHole: cfg.jackpotHole,
      flippers: [],
    });
    this.bonusSystem.reset(cfg.bonusConfig);

    // 3. Build Bottom Final Collection Channels (Closed Multi-Bay Floor spanning x = 64..492)
    this.buildCollectionChannels(cfg.collectionChannels);

    // 4. Populate Cabinet Custom Pins + Clearance-Verified Playfield Pin Forest
    this.populatePlayfieldPins(cfg);

    this.emitLedgerSnapshot();
    this.emitBonusSnapshot();
  }

  private buildCollectionChannels(channels: FinalCollectionChannelConfig[]): void {
    for (let i = 0; i < channels.length; i++) {
      const ch = channels[i];
      const width = Math.max(20, ch.x2 - ch.x1);
      const cx = (ch.x1 + ch.x2) / 2;
      const sensor = Matter.Bodies.rectangle(cx, ch.y, width - 2, 24, {
        isStatic: true,
        isSensor: true,
        label: `collection:${ch.id}`,
      });
      Matter.Composite.add(this.world, sensor);
      const runtime: CollectionChannelRuntime = {
        config: ch,
        sensor,
        flash: 0,
        hitCount: 0,
      };
      this.collectionChannels.push(runtime);
      this.collectionSensorMap.set(sensor.id, runtime);

      // Add sleek physical divider fin between adjacent collection bays (rounded top prevents ball balance)
      if (i > 0) {
        const divX = ch.x1;
        const finBody = Matter.Bodies.rectangle(divX, ch.y + 4, 5, 30, {
          isStatic: true,
          restitution: 0.45,
          friction: 0.01,
          label: 'collection_divider',
        });
        const finCap = Matter.Bodies.circle(divX, ch.y - 11, 3.2, {
          isStatic: true,
          restitution: 0.55,
          friction: 0.005,
          label: 'collection_divider',
        });
        Matter.Composite.add(this.world, [finBody, finCap]);
        this.collectionDividerBodies.push(finBody, finCap);
      }
    }
  }

  private getChannelForX(preferredX: number): CollectionChannelRuntime | null {
    if (this.collectionChannels.length === 0) return null;
    const clampedX = preferredX < 64 || preferredX > 492 ? 260 : preferredX;
    for (const runtime of this.collectionChannels) {
      if (clampedX >= runtime.config.x1 && clampedX <= runtime.config.x2) {
        return runtime;
      }
    }
    let best = this.collectionChannels[0];
    let bestDist = Infinity;
    for (const runtime of this.collectionChannels) {
      const cx = (runtime.config.x1 + runtime.config.x2) / 2;
      const d = Math.abs(cx - clampedX);
      if (d < bestDist) {
        bestDist = d;
        best = runtime;
      }
    }
    return best;
  }

  private settleBallInChannel(meta: BallMeta, channel: CollectionChannelRuntime): void {
    if (meta.consumed) return;
    meta.consumed = true;
    meta.journeyState = 'COLLECTED';
    this.pendingScoreEvents += 1;
    channel.flash = 1;
    channel.hitCount += 1;
    this.collectedTrayVisual = Math.min(24, this.collectedTrayVisual + 1);

    const chX = (channel.config.x1 + channel.config.x2) / 2;
    const chY = channel.config.y - 6;
    this.spawnParticleBurst(chX, chY, channel.config.points >= 40 ? 12 : 6, channel.config.color);
    this.spawnShockwave(chX, chY, channel.config.points >= 40 ? 38 : 24, channel.config.color, 2);
    this.spawnFloatingPopup(
      chX,
      chY - 10,
      channel.config.points > 0
        ? `${channel.config.label} +${channel.config.points}`
        : channel.config.label,
      channel.config.color
    );

    const ledgerRec = this.ballLedger.get(meta.ballId);
    if (ledgerRec) {
      ledgerRec.state = 'SETTLED';
      ledgerRec.settledAt = Date.now();
      ledgerRec.destinationId = channel.config.id;
      ledgerRec.destinationLabel = channel.config.label;
      ledgerRec.destinationType = 'collection_channel';
      ledgerRec.pointsEarned = channel.config.points;
    }

    this.callbacks.onBallCollected({
      ballId: meta.ballId,
      channelId: channel.config.id,
      channelLabel: channel.config.label,
      points: channel.config.points,
    });

    this.pendingScoreEvents = Math.max(0, this.pendingScoreEvents - 1);
  }

  /**
   * Returns a guaranteed obstacle-free drop point centered directly above the
   * nearest Final Collection Channel bay (never on a divider fin or pin).
   */
  private getSafeCollectionDropTarget(preferredX: number): { x: number; y: number } {
    const best = this.getChannelForX(preferredX);
    if (!best) {
      return {
        x: Math.max(92, Math.min(460, preferredX < 76 ? 260 : preferredX)),
        y: 696,
      };
    }
    const centerX = (best.config.x1 + best.config.x2) / 2;
    const safeDropY = Math.min(best.config.y - 18, 704);
    return { x: centerX, y: safeDropY };
  }

  private populatePlayfieldPins(cfg: CabinetConfiguration): void {
    // Cabinet-specific signature pins first
    for (const [px, py, isGold] of cfg.customPins) {
      this.addPin(px, py, isGold ? 4.6 : 4.3, Boolean(isGold));
    }

    // Standard Pachinko crown & cascade pins — automatically pruned if overlapping moving mechanisms or rails!
    const crownRow1 = [138, 180, 220, 260, 300, 340, 382];
    crownRow1.forEach((px, idx) => {
      const arcY = 82 + Math.abs(idx - 3) * 10;
      this.addPin(px, arcY, 4.4, idx === 3);
    });

    const crownRow2 = [114, 158, 200, 320, 362, 406, 446];
    crownRow2.forEach((px, idx) => {
      const arcY = 122 + Math.abs(idx - 3) * 7;
      this.addPin(px, arcY, 4.4, false);
    });

    this.addPin(216, 140, 4.6, true);
    this.addPin(304, 140, 4.6, true);

    const upperPins: Array<[number, number]> = [
      [104, 178],
      [148, 176],
      [188, 188],
      [94, 218],
      [138, 216],
      [184, 226],
      [332, 188],
      [372, 176],
      [416, 178],
      [452, 214],
      [336, 226],
      [382, 216],
      [426, 218],
      [458, 256],
    ];
    upperPins.forEach(([x, y]) => this.addPin(x, y));

    const wingPins: Array<[number, number]> = [
      [90, 304],
      [158, 306],
      [90, 466],
      [126, 472],
      [90, 520],
      [130, 522],
      [362, 306],
      [430, 304],
      [394, 472],
      [430, 466],
      [390, 522],
      [430, 520],
      [214, 474],
      [306, 474],
    ];
    wingPins.forEach(([x, y]) => this.addPin(x, y));

    // Opened Center Playfield Diamond Pin Forest (replaces former center LCD stage box)
    const centerDiamondPins: Array<[number, number, boolean]> = [
      // Row 1 (y = 236)
      [220, 236, false],
      [260, 232, true],
      [300, 236, false],
      // Row 2 (y = 272)
      [182, 272, false],
      [222, 274, false],
      [260, 272, false],
      [298, 274, false],
      [338, 272, false],
      // Row 3 (y = 310)
      [198, 310, true],
      [238, 312, false],
      [282, 312, false],
      [322, 310, true],
      // Row 4 (y = 348)
      [176, 348, false],
      [218, 350, false],
      [260, 348, true],
      [302, 350, false],
      [344, 348, false],
      // Row 5 (y = 386)
      [196, 386, false],
      [238, 388, false],
      [282, 388, false],
      [324, 386, false],
      // Row 6 (y = 424)
      [178, 424, false],
      [218, 426, true],
      [260, 424, false],
      [302, 426, true],
      [342, 424, false],
      // Row 7 (y = 460 — funnels toward Fever center & side tulips)
      [240, 460, false],
      [280, 460, false],
    ];
    centerDiamondPins.forEach(([x, y, isGold]) =>
      this.addPin(x, y, isGold ? 4.6 : 4.3, isGold)
    );

    // Extra Protective Guard / Deflector Pins (หมุดกันลูกเหล็ก: side walls, dome shoulders, gate flanks & funnels)
    const guardPins: Array<[number, number, boolean]> = [
      // Upper dome shoulders & anti-wall-hug guards
      [96, 152, false],
      [424, 152, false],
      [88, 260, false],
      [456, 296, false],
      [456, 340, false],
      [456, 386, false],
      [456, 434, false],
      [456, 488, false],
      [456, 542, false],
      [88, 388, false],
      [88, 566, false],
      // Gate protective approach deflectors
      [196, 524, true],
      [324, 524, true],
      [184, 566, false],
      [336, 566, false],
      // Lower collection bay approach guards
      [96, 668, false],
      [446, 666, false],
      [260, 682, true],
    ];
    guardPins.forEach(([x, y, isGold]) =>
      this.addPin(x, y, isGold ? 4.5 : 4.2, isGold)
    );

    const lowerRows: Array<[number, number]> = [
      [98, 622],
      [144, 624],
      [190, 612],
      [234, 594],
      [286, 594],
      [330, 612],
      [376, 624],
      [422, 622],
      [122, 664],
      [170, 658],
      [216, 648],
      [260, 642],
      [304, 648],
      [350, 658],
      [398, 664],
    ];
    lowerRows.forEach(([x, y]) => this.addPin(x, y, 4.2, false));

    // =========================================================================
    // DENSE JAPANESE PACHINKO NAIL FOREST (หมุดกีดขวางเพิ่มความตื่นเต้นทั่วทั้งตู้)
    // Automatically validated by hasGuaranteedBallClearance so steel balls
    // bounce dramatically without ever jamming or blocking gates/spinners.
    // =========================================================================

    // 1. Classic Tenkugi / Gate Chevron Deflectors (หมุดนำร่องเหนือช่องรางวัล)
    const chevronPins: Array<[number, number, boolean]> = [
      // Above Super Gate (x = 260, y = 174)
      [234, 114, true],
      [286, 114, true],
      [260, 102, true],
      [204, 152, false],
      [316, 152, false],
      // Left & Right Wing Chevron Clusters
      [114, 376, false],
      [152, 378, true],
      [406, 376, false],
      [368, 378, true],
      // Mid-Lower Hakama Funnel (above Fever Gate y = 524)
      [226, 492, true],
      [294, 492, true],
      [260, 484, false],
      [168, 540, false],
      [352, 540, false],
    ];
    chevronPins.forEach(([x, y, isGold]) =>
      this.addPin(x, y, isGold ? 4.4 : 4.0, isGold)
    );

    // 2. Full Staggered Hexagonal Nail Matrix spanning upper dome -> lower bays
    const hexRows = [
      { y: 78, xStart: 158, xEnd: 362, step: 30 },
      { y: 106, xStart: 126, xEnd: 394, step: 30 },
      { y: 136, xStart: 108, xEnd: 412, step: 30 },
      { y: 164, xStart: 94, xEnd: 426, step: 30 },
      { y: 196, xStart: 86, xEnd: 446, step: 30 },
      { y: 224, xStart: 82, xEnd: 460, step: 30 },
      { y: 254, xStart: 80, xEnd: 466, step: 30 },
      { y: 290, xStart: 82, xEnd: 466, step: 30 },
      { y: 326, xStart: 82, xEnd: 466, step: 30 },
      { y: 364, xStart: 82, xEnd: 466, step: 30 },
      { y: 404, xStart: 82, xEnd: 466, step: 30 },
      { y: 444, xStart: 82, xEnd: 466, step: 30 },
      { y: 484, xStart: 82, xEnd: 466, step: 30 },
      { y: 520, xStart: 82, xEnd: 466, step: 30 },
      { y: 554, xStart: 82, xEnd: 466, step: 30 },
      { y: 586, xStart: 82, xEnd: 466, step: 30 },
      { y: 618, xStart: 84, xEnd: 466, step: 30 },
      { y: 650, xStart: 84, xEnd: 466, step: 30 },
      { y: 682, xStart: 88, xEnd: 462, step: 30 },
    ];

    hexRows.forEach((row, rowIdx) => {
      const offset = rowIdx % 2 === 0 ? 0 : Math.round(row.step / 2);
      for (let x = row.xStart + offset; x <= row.xEnd; x += row.step) {
        const isGoldAccent = (rowIdx + Math.round(x / row.step)) % 7 === 0;
        this.addPin(x, row.y, isGoldAccent ? 4.3 : 3.9, isGoldAccent);
      }
    });
  }

  private attachCollisionHandlers(): void {
    this.collisionHandler = (event: Matter.IEventCollision<Matter.Engine>) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        const ballIdA = this.bodyIdToBallId.get(bodyA.id);
        const ballIdB = this.bodyIdToBallId.get(bodyB.id);

        if (ballIdA === undefined && ballIdB === undefined) continue;
        const ballId = ballIdA !== undefined ? ballIdA : (ballIdB as number);
        const other = ballIdA !== undefined ? bodyB : bodyA;
        const meta = this.balls.get(ballId);
        if (!meta || meta.consumed) continue;
        const ledgerRec = this.ballLedger.get(ballId);

        // 1. Dynamic Cabinet Mechanical Components (Sliding Rails, Rotating Gates, Spring Bumpers, Kickers, Platforms, Bridges)
        const mechObj = this.mechanicalEngine.getMechanismByBody(other);
        if (mechObj) {
          const hit = this.mechanicalEngine.handleBallCollision(mechObj, meta.body);
          meta.journeyState =
            mechObj.config.kind === 'moving_platform' || mechObj.config.kind === 'moving_bridge'
              ? 'TRANSFERRING'
              : 'COLLIDING';
          if (ledgerRec && ledgerRec.state !== 'SETTLED') {
            ledgerRec.state = meta.journeyState;
          }

          Matter.Body.setVelocity(meta.body, {
            x: meta.body.velocity.x * 0.42 + hit.impulseX,
            y: meta.body.velocity.y * 0.42 + hit.impulseY,
          });

          const bx = meta.body.position.x;
          const by = meta.body.position.y;
          this.spawnMetalSparks(
            bx,
            by,
            hit.impulseX * 0.55,
            hit.impulseY * 0.55,
            hit.isSpringOrKicker ? 10 : 5,
            hit.sparkColor
          );
          if (hit.isSpringOrKicker) {
            this.spawnShockwave(bx, by, 38, hit.sparkColor, 2.4);
            this.spawnParticleBurst(bx, by, 8, hit.sparkColor);
            this.spawnElectricArc(mechObj.x, mechObj.y, bx, by, hit.sparkColor, 2.1);
            this.triggerScreenShake(2.1);
          } else if (hit.energyIntensity > 0.72) {
            this.spawnShockwave(bx, by, 26, hit.sparkColor, 1.8);
          }
          this.callbacks.onMechanicalCollision?.({
            mechanismId: mechObj.config.id,
            kind: mechObj.config.kind,
            isSpringOrKicker: hit.isSpringOrKicker,
            intensity: hit.energyIntensity,
          });
          continue;
        }

        // 1.5 Cabinet-Specific Spinners (Single, Double, Triple, Counter-Rotating, Variable, Impact-Activated)
        const spinnerObj = this.spinnerSystem.getSpinnerByBody(other);
        if (spinnerObj) {
          const hit = this.spinnerSystem.handleBallCollision(spinnerObj, meta.body);
          meta.journeyState = 'COLLIDING';
          if (ledgerRec && ledgerRec.state !== 'SETTLED') ledgerRec.state = 'COLLIDING';
          Matter.Body.setVelocity(meta.body, {
            x: meta.body.velocity.x * 0.38 + hit.impulseX,
            y: meta.body.velocity.y * 0.38 + hit.impulseY,
          });
          const bx = meta.body.position.x;
          const by = meta.body.position.y;
          const awarded = Math.round(hit.points * this.bonusSystem.getBonusMultiplier());
          this.spawnMetalSparks(bx, by, hit.impulseX * 0.5, hit.impulseY * 0.5, 8, hit.color);
          this.spawnShockwave(bx, by, 32, hit.color, 2.2);
          this.spawnElectricArc(spinnerObj.config.x, spinnerObj.config.y, bx, by, hit.color, 2.0);
          this.spawnFloatingPopup(bx, by - 12, `+${awarded}`, hit.color);
          this.callbacks.onSpinnerScored?.({
            label: spinnerObj.config.label,
            points: awarded,
            intensity: hit.intensity,
          });
          const missionEvt = this.bonusSystem.recordMissionEvent('spinner');
          if (missionEvt) {
            this.handleBonusReward(missionEvt);
          } else {
            this.emitBonusSnapshot();
          }
          continue;
        }

        // 1.6 Cabinet Obstacles (Pop Bumpers, Slingshots, Drop Targets, Stand-up/Moving Targets, Ramps, Saucers, Jackpot Hole, Flippers)
        const obsEvent = this.obstacleSystem.handleCollision(other, meta.body, ballId, this.simTimeMs);
        if (obsEvent) {
          meta.journeyState = obsEvent.kind === 'saucer' || obsEvent.kind === 'ramp' ? 'TRANSFERRING' : 'COLLIDING';
          if (ledgerRec && ledgerRec.state !== 'SETTLED') ledgerRec.state = meta.journeyState;
          const awardedPoints =
            obsEvent.points > 0
              ? Math.round(obsEvent.points * this.bonusSystem.getBonusMultiplier())
              : 0;

          if (obsEvent.kind === 'bumper' || obsEvent.kind === 'slingshot') {
            this.spawnMetalSparks(obsEvent.x, obsEvent.y, 0, -2.5, 9, obsEvent.color);
            this.spawnShockwave(obsEvent.x, obsEvent.y, 38, obsEvent.color, 2.5);
            this.triggerScreenShake(obsEvent.kind === 'bumper' ? 2.2 : 1.5);
          } else if (obsEvent.kind === 'drop_bank_clear' || obsEvent.kind === 'jackpot_hole') {
            this.spawnParticleBurst(obsEvent.x, obsEvent.y, 20, obsEvent.color);
            this.spawnShockwave(obsEvent.x, obsEvent.y, 76, obsEvent.color, 3.2);
            this.triggerImpactFlash(obsEvent.color, 0.24);
            this.triggerScreenShake(4.8);
          } else if (obsEvent.kind === 'saucer') {
            this.spawnParticleBurst(obsEvent.x, obsEvent.y, 14, obsEvent.color);
            this.spawnShockwave(obsEvent.x, obsEvent.y, 48, obsEvent.color, 2.4);
          } else if (obsEvent.kind !== 'flipper') {
            this.spawnMetalSparks(obsEvent.x, obsEvent.y, 0, -1.5, 6, obsEvent.color);
            this.spawnShockwave(obsEvent.x, obsEvent.y, 26, obsEvent.color, 1.8);
          }

          if (awardedPoints > 0) {
            this.spawnFloatingPopup(
              obsEvent.x,
              obsEvent.y - 12,
              obsEvent.kind === 'drop_bank_clear' || obsEvent.kind === 'jackpot_hole'
                ? `${obsEvent.label} +${awardedPoints}`
                : `+${awardedPoints}`,
              obsEvent.color
            );
          }

          this.callbacks.onObstacleScored?.({ ...obsEvent, awardedPoints });

          if (obsEvent.triggersMultiball) {
            this.handleBonusReward(this.bonusSystem.triggerMultiball());
          }
          if (obsEvent.triggersJackpot) {
            this.handleBonusReward(this.bonusSystem.triggerJackpotMode());
          }

          const missionKind =
            obsEvent.kind === 'bumper' || obsEvent.kind === 'slingshot'
              ? 'bumper'
              : obsEvent.kind === 'drop_target' || obsEvent.kind === 'drop_bank_clear'
                ? 'drop_target'
                : obsEvent.kind === 'stand_up_target' || obsEvent.kind === 'moving_target'
                  ? 'target'
                  : obsEvent.kind === 'saucer'
                    ? 'saucer'
                    : obsEvent.kind === 'jackpot_hole'
                      ? 'jackpot'
                      : null;
          if (missionKind) {
            const missionEvt = this.bonusSystem.recordMissionEvent(missionKind);
            if (missionEvt) {
              this.handleBonusReward(missionEvt);
            } else {
              this.emitBonusSnapshot();
            }
          } else if (obsEvent.kind === 'drop_target' || obsEvent.kind === 'drop_bank_clear') {
            this.emitBonusSnapshot();
          }
          continue;
        }

        // 2. Windmill blade strike (passive metallic bounce when stopped, tangential kinetic whip when spinning)
        const wmDef =
          this.windmillBodyMap.get(other.id) ??
          (other.parent ? this.windmillBodyMap.get(other.parent.id) : undefined);
        if (wmDef) {
          wmDef.flash = this.windmillSpeedMultiplier > 0 ? 1 : 0.45;
          meta.journeyState = 'COLLIDING';
          if (ledgerRec && ledgerRec.state !== 'SETTLED') ledgerRec.state = 'COLLIDING';

          if (this.windmillSpeedMultiplier <= 0) {
            const speed = Math.hypot(meta.body.velocity.x, meta.body.velocity.y);
            if (speed > 1.2) {
              this.callbacks.onPinCollision(speed);
            }
            if (speed > 4.5) {
              this.spawnMetalSparks(
                meta.body.position.x,
                meta.body.position.y,
                -meta.body.velocity.x * 0.35,
                -meta.body.velocity.y * 0.35,
                3,
                wmDef.color
              );
            }
            continue;
          }

          const dx = meta.body.position.x - wmDef.x;
          const dy = meta.body.position.y - wmDef.y;
          const dist = Math.max(6, Math.hypot(dx, dy));
          const nx = dx / dist;
          const ny = dy / dist;
          const dir = wmDef.speed >= 0 ? 1 : -1;
          const tx = -ny * dir;
          const ty = nx * dir;
          const skillBoost = this.activeSkill === 'lightning_spinners' ? 1.45 : 1;
          const effectiveSpin = Math.abs(wmDef.speed) * this.windmillSpeedMultiplier * skillBoost;
          const whipMag = Math.min(
            13.5,
            (3.2 + effectiveSpin * 28) * (skillBoost > 1 ? 1.15 : 1)
          );
          Matter.Body.setVelocity(meta.body, {
            x: meta.body.velocity.x * 0.35 + tx * whipMag + nx * 2.4,
            y: meta.body.velocity.y * 0.35 + ty * whipMag + ny * 2.0 - 1.4,
          });
          const arcColor = this.activeSkill === 'lightning_spinners' ? '#facc15' : wmDef.color;
          this.spawnParticleBurst(
            meta.body.position.x,
            meta.body.position.y,
            this.activeSkill === 'lightning_spinners' ? 11 : 7,
            arcColor
          );
          this.spawnMetalSparks(
            meta.body.position.x,
            meta.body.position.y,
            tx * 4.5,
            ty * 4.5,
            this.activeSkill === 'lightning_spinners' ? 10 : 6,
            arcColor
          );
          this.spawnElectricArc(
            wmDef.x,
            wmDef.y,
            meta.body.position.x,
            meta.body.position.y,
            arcColor,
            this.activeSkill === 'lightning_spinners' ? 2.6 : 1.9
          );
          this.spawnShockwave(meta.body.position.x, meta.body.position.y, 26, arcColor, 1.8);
          this.triggerScreenShake(this.activeSkill === 'lightning_spinners' ? 2.4 : 1.2);
          this.callbacks.onWindmillCollision?.(whipMag);
          this.callbacks.onElectricArc?.(Math.min(1, whipMag / 12));
          continue;
        }

        // 3. Pin hit visual flash, directional metallic sparks & sound
        const pinVis = this.pinBodyMap.get(other.id);
        if (pinVis) {
          pinVis.flash = 1;
          meta.journeyState = 'COLLIDING';
          if (ledgerRec && ledgerRec.state !== 'SETTLED') ledgerRec.state = 'COLLIDING';
          const speed = Math.hypot(meta.body.velocity.x, meta.body.velocity.y);
          if (speed > 1.2) {
            this.callbacks.onPinCollision(speed);
          }
          if (speed > 4.2) {
            const sparkColor =
              this.activeSkill === 'hyper_bounce'
                ? '#34d399'
                : pinVis.gold || meta.isGolden
                  ? '#fde047'
                  : '#e0f2fe';
            this.spawnMetalSparks(
              pinVis.x,
              pinVis.y,
              -meta.body.velocity.x * 0.45,
              -meta.body.velocity.y * 0.45,
              speed > 8 ? 6 : 3,
              sparkColor
            );
          }
          if (this.activeSkill === 'hyper_bounce' && speed > 2) {
            this.spawnParticleBurst(pinVis.x, pinVis.y, 4, '#34d399');
          }
          continue;
        }

        // 4. Scoring gate sensor hit (strictly once per ball! COLLECTED -> SETTLED)
        const gateDef = this.gateBodyMap.get(other.id);
        if (gateDef) {
          if (meta.scoredGates.has(gateDef.id) || meta.consumed) continue;
          meta.scoredGates.add(gateDef.id);
          meta.consumed = true;
          meta.journeyState = 'COLLECTED';
          this.pendingScoreEvents += 1;
          gateDef.flash = 1;

          const burstColor =
            gateDef.type === 'character' ? this.activeCharacter.primaryColor : gateDef.color;
          this.spawnParticleBurst(
            gateDef.x,
            gateDef.y,
            gateDef.type === 'super' ? 28 : gateDef.type === 'fever' ? 22 : 14,
            burstColor
          );
          this.spawnMetalSparks(
            gateDef.x,
            gateDef.y,
            0,
            -2.5,
            gateDef.type === 'super' ? 16 : gateDef.type === 'fever' ? 12 : 7,
            burstColor
          );
          this.spawnShockwave(
            gateDef.x,
            gateDef.y,
            gateDef.type === 'super' ? 88 : gateDef.type === 'fever' ? 72 : 44,
            burstColor,
            gateDef.type === 'super' || gateDef.type === 'fever' ? 3.2 : 2.2
          );

          if (gateDef.type === 'super' || gateDef.type === 'fever' || gateDef.type === 'bonus') {
            this.spawnShockwave(gateDef.x, gateDef.y, 48, '#ffffff', 2);
            const arcCount = gateDef.type === 'super' ? 4 : gateDef.type === 'fever' ? 3 : 2;
            for (let a = 0; a < arcCount; a++) {
              const ang = (Math.PI * 2 * a) / arcCount + Math.random() * 0.5;
              const len = gateDef.type === 'super' ? 68 : 48;
              this.spawnElectricArc(
                gateDef.x,
                gateDef.y,
                gateDef.x + Math.cos(ang) * len,
                gateDef.y + Math.sin(ang) * len,
                burstColor,
                2.4
              );
            }
            this.triggerImpactFlash(
              burstColor,
              gateDef.type === 'super' ? 0.3 : gateDef.type === 'fever' ? 0.24 : 0.14
            );
            this.triggerScreenShake(
              gateDef.type === 'super' ? 6.5 : gateDef.type === 'fever' ? 4.8 : 2.8
            );
            this.callbacks.onElectricArc?.(gateDef.type === 'super' ? 1 : 0.75);
          } else {
            this.triggerScreenShake(gateDef.type === 'character' ? 1.8 : 1.0);
          }

          if (ledgerRec) {
            ledgerRec.state = 'SETTLED';
            ledgerRec.settledAt = Date.now();
            ledgerRec.destinationId = gateDef.id;
            ledgerRec.destinationLabel = gateDef.label;
            ledgerRec.destinationType = 'gate';
          }

          this.callbacks.onGateScored({
            ballId: meta.ballId,
            gateType: gateDef.type,
            gateLabel: gateDef.label,
            x: gateDef.x,
            y: gateDef.y,
          });
          this.pendingScoreEvents = Math.max(0, this.pendingScoreEvents - 1);
          continue;
        }

        // 5. Bottom Final Collection Channel bay (Closed Playfield: COLLECTED -> SETTLED)
        const channel = this.collectionSensorMap.get(other.id);
        if (channel) {
          this.settleBallInChannel(meta, channel);
        }
      }
    };
    Matter.Events.on(this.engine, 'collisionStart', this.collisionHandler);
  }

  private spawnBallAt(
    x: number,
    y: number,
    vx: number,
    vy: number,
    isSplitBonus = false,
    inLaunchChute = false
  ): void {
    const isGolden = this.activeSkill === 'golden_giant';
    const radius = isGolden ? GOLDEN_GIANT_RADIUS : BALL_RADIUS;

    const ball = Matter.Bodies.circle(x, y, radius, {
      restitution: this.activeSkill === 'hyper_bounce' ? 0.68 : 0.56,
      friction: 0.007,
      frictionAir: this.activeSkill === 'moon_float' ? 0.0022 : 0.0015,
      density: isGolden ? 0.0052 : 0.0045,
      slop: 0.01,
      label: 'steel_ball',
      collisionFilter: inLaunchChute
        ? { category: CAT_CHUTE_BALL, mask: CAT_STATIC }
        : { category: CAT_PLAYFIELD_BALL, mask: CAT_STATIC | CAT_PLAYFIELD_BALL },
    });

    const ballId = this.nextBallId++;
    const now = this.simTimeMs;
    Matter.Composite.add(this.world, ball);
    Matter.Body.setVelocity(ball, { x: vx, y: vy });

    this.balls.set(ballId, {
      ballId,
      body: ball,
      prevX: ball.position.x,
      prevY: ball.position.y,
      radius,
      isGolden,
      isSplitBonus,
      inLaunchChute,
      playfieldCollisionReady: !inLaunchChute,
      journeyState: 'LAUNCHED',
      createdAt: now,
      anchorTime: now,
      anchorX: ball.position.x,
      anchorY: ball.position.y,
      zoneAnchorTime: now,
      zoneAnchorX: ball.position.x,
      zoneAnchorY: ball.position.y,
      nudgeCount: 0,
      consumed: false,
      scoredGates: new Set(),
      trail: [],
    });
    this.ballLedger.set(ballId, {
      ballId,
      state: 'LAUNCHED',
      launchedAt: Date.now(),
      settledAt: null,
      destinationId: null,
      destinationLabel: null,
      destinationType: null,
      pointsEarned: 0,
      recoveryCount: 0,
      recoveryEvents: [],
    });
    this.bodyIdToBallId.set(ball.id, ballId);
    this.callbacks.onActiveBallCountChange(this.balls.size);
    this.emitLedgerSnapshot();
  }

  public launchBall(powerPercent: number): boolean {
    if (this.paused || this.destroyed || !this.acceptingLaunches) return false;
    if (this.balls.size >= MAX_ACTIVE_BALLS) return false;

    const spawnX = 41.5;
    const spawnY = 692;
    const activeRadius = this.activeSkill === 'golden_giant' ? GOLDEN_GIANT_RADIUS : BALL_RADIUS;

    // Keep clean visual spacing right at the plunger mouth during rapid 15+ ball volleys
    for (const meta of this.balls.values()) {
      if (!meta.inLaunchChute || meta.body.position.y < 630) continue;
      const dy = Math.abs(meta.body.position.y - spawnY);
      if (dy < activeRadius * 2.55) {
        return false;
      }
    }

    const clampedPower = Math.min(100, Math.max(30, powerPercent));
    const norm = (clampedPower - 30) / 70; // 0..1

    // Adjust launch speed smoothly for Moon Float low gravity so balls always clear the chute cleanly
    const gravityScale = this.activeSkill === 'moon_float' ? 0.84 : 1;
    const launchSpeed = (11.2 + norm * 3.9 + (Math.random() - 0.5) * 0.2) * gravityScale;

    this.spawnBallAt(spawnX, spawnY, (Math.random() - 0.5) * 0.04, -launchSpeed, false, true);
    this.launchCount += 1;
    if (this.launchCount === 1) {
      this.bonusSystem.onFirstBallLaunched();
      this.emitBonusSnapshot();
    }

    // Skill #7: Echo Score Burst — visual flair every 3rd launch (never spawns extra steel balls)
    if (this.activeSkill === 'split_shot' && this.launchCount % 3 === 0) {
      this.spawnParticleBurst(spawnX, 680, 8, '#f472b6');
      this.spawnFloatingPopup(spawnX + 34, 650, '×1.35 แต้ม!', '#f472b6');
    }

    // Subtle spark at launch plunger
    this.spawnParticleBurst(spawnX, 702, 5, this.activeCharacter.primaryColor);
    return true;
  }

  private triggerScreenShake(amount: number): void {
    if (this.reducedMotion) return;
    this.shakeMag = Math.min(8.5, Math.max(this.shakeMag, amount));
  }

  private triggerImpactFlash(color: string, alpha: number): void {
    if (this.reducedMotion) return;
    this.impactFlashColor = color;
    this.impactFlashAlpha = Math.min(0.36, Math.max(this.impactFlashAlpha, alpha));
  }

  private acquireParticle(): Particle {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.particles.length;
    return p;
  }

  private getQualityScale(): number {
    if (this.qualityTier === 'low') return 0.35;
    if (this.qualityTier === 'medium') return 0.65;
    return 1;
  }

  private spawnParticleBurst(x: number, y: number, count: number, color: string): void {
    const scaledCount = Math.max(1, Math.round(count * this.getQualityScale()));
    for (let i = 0; i < scaledCount; i++) {
      const p = this.acquireParticle();
      const angle = (Math.PI * 2 * i) / scaledCount + Math.random() * 0.5;
      const speed = 1.4 + Math.random() * 3.8;
      p.active = true;
      p.kind = 'element';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 1.1;
      p.size = 3 + Math.random() * 4;
      p.alpha = 1;
      p.color = color;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.45;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 0.22;
      p.shape = this.activeCharacter.particleShape;
    }
  }

  private spawnMetalSparks(
    x: number,
    y: number,
    baseVx: number,
    baseVy: number,
    count: number,
    color: string
  ): void {
    const scaledCount = Math.max(1, Math.round(count * this.getQualityScale()));
    for (let i = 0; i < scaledCount; i++) {
      const p = this.acquireParticle();
      const spread = (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 2.6 + Math.random() * 4.8;
      p.active = true;
      p.kind = 'spark';
      p.x = x;
      p.y = y;
      p.vx = baseVx * 0.5 + Math.cos(spread) * speed;
      p.vy = baseVy * 0.5 + Math.sin(spread) * speed - 0.8;
      p.size = 1.6 + Math.random() * 1.8;
      p.alpha = 1;
      p.color = color;
      p.life = 0;
      p.maxLife = 0.18 + Math.random() * 0.18;
      p.rotation = 0;
      p.vRot = 0;
      p.shape = 'ember';
    }
  }

  private spawnElectricArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width = 2
  ): void {
    const arc = this.electricArcs[this.arcCursor];
    this.arcCursor = (this.arcCursor + 1) % this.electricArcs.length;
    const segments = 6;
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.max(8, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (Math.random() - 0.5) * Math.min(18, dist * 0.34);
      pts.push({
        x: x1 + dx * t + nx * jitter,
        y: y1 + dy * t + ny * jitter,
      });
    }
    pts.push({ x: x2, y: y2 });
    arc.active = true;
    arc.points = pts;
    arc.color = color;
    arc.life = 0;
    arc.maxLife = 0.18 + Math.random() * 0.1;
    arc.width = width;
  }

  private spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth = 2.4
  ): void {
    const ring = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % this.shockwaves.length;
    ring.active = true;
    ring.x = x;
    ring.y = y;
    ring.radius = 6;
    ring.maxRadius = maxRadius;
    ring.color = color;
    ring.life = 0;
    ring.maxLife = 0.38;
    ring.lineWidth = lineWidth;
  }

  private stepPhysics(_frameNow: number): void {
    this.simTimeMs += FIXED_DT;
    const now = this.simTimeMs;
    // Capture previous positions/angles for 60-120Hz render interpolation
    for (const meta of this.balls.values()) {
      meta.prevX = meta.body.position.x;
      meta.prevY = meta.body.position.y;
    }

    // Rotate motorized windmills ONLY when enabled (windmillSpeedMultiplier > 0)
    const modeBoost =
      this.feverLevel === 'super_fever' ? 1.38 : this.feverLevel === 'fever' ? 1.2 : 1;
    const skillWindmillBoost = this.activeSkill === 'lightning_spinners' ? 1.75 : 1;
    const speedFactor = this.windmillSpeedMultiplier * modeBoost * skillWindmillBoost;
    for (const wm of this.windmills) {
      wm.prevAngle = wm.angle;
      if (speedFactor > 0) {
        wm.angle += wm.speed * speedFactor;
        Matter.Body.setAngle(wm.body, wm.angle);
      }
    }

    // Apply magnetic / lucky-gate field forces BEFORE physics update
    if (this.activeSkill === 'magnet_pull' || this.activeSkill === 'lucky_gates') {
      const pullRadius = this.activeSkill === 'magnet_pull' ? 105 : 64;
      const pullStrength = this.activeSkill === 'magnet_pull' ? 0.00018 : 0.00026;
      for (const meta of this.balls.values()) {
        if (meta.consumed) continue;
        const bx = meta.body.position.x;
        const by = meta.body.position.y;
        // Never pull balls inside the left launch chute
        if (meta.inLaunchChute || bx < 72) continue;

        let nearestGate: GateDefinition | null = null;
        let minDist = pullRadius;
        for (const gate of this.gates) {
          const d = Math.hypot(gate.x - bx, gate.y - by);
          if (d < minDist && d > 8) {
            minDist = d;
            nearestGate = gate;
          }
        }
        if (nearestGate) {
          const dx = nearestGate.x - bx;
          const dy = nearestGate.y - by;
          const falloff = 1 - minDist / pullRadius;
          Matter.Body.applyForce(meta.body, meta.body.position, {
            x: (dx / minDist) * pullStrength * (0.45 + falloff),
            y: (dy / minDist) * pullStrength * (0.35 + falloff * 0.65),
          });
        }
      }
    }

    // Step synchronized 120Hz kinematic mechanical components, spinners, obstacles, bonus timers & magnetic loop fields
    this.activeBallBodiesScratch.length = 0;
    for (const meta of this.balls.values()) {
      if (!meta.consumed) {
        this.activeBallBodiesScratch.push(meta.body);
      }
    }
    const dtSec = FIXED_DT / 1000;
    this.mechanicalEngine.step(dtSec, this.activeBallBodiesScratch);
    this.spinnerSystem.step(dtSec, modeBoost);
    this.obstacleSystem.step(dtSec, now, this.activeBallBodiesScratch);
    if (this.bonusSystem.step(dtSec)) {
      this.emitBonusSnapshot();
    }

    Matter.Engine.update(this.engine, FIXED_DT);

    const toRemove: number[] = [];
    const slowPlayfieldBalls: BallMeta[] = [];

    for (const [ballId, meta] of this.balls.entries()) {
      if (meta.consumed) {
        toRemove.push(ballId);
        continue;
      }

      const b = meta.body;
      let vx = b.velocity.x;
      let vy = b.velocity.y;
      const speed = Math.hypot(vx, vy);

      // Velocity clamp to prevent clipping/tunneling
      if (speed > MAX_BALL_SPEED) {
        const scale = MAX_BALL_SPEED / speed;
        vx *= scale;
        vy *= scale;
        Matter.Body.setVelocity(b, { x: vx, y: vy });
      }

      // 1. Launch Chute Flow & Exit Controller (prevents 15+ rapid balls from ever jamming in the rail)
      if (meta.inLaunchChute) {
        const exitedChute = b.position.x >= 98 || (b.position.x >= 78 && b.position.y <= 176);
        if (exitedChute) {
          meta.inLaunchChute = false;
          meta.journeyState = 'IN_MOTION';
          const rec = this.ballLedger.get(ballId);
          if (rec && rec.state === 'LAUNCHED') {
            rec.state = 'IN_MOTION';
          }
        } else if (now - meta.createdAt > 1150) {
          // Hard anti-jam guard: cleanly eject any stalled chute ball out onto the upper playfield
          meta.inLaunchChute = false;
          meta.journeyState = 'IN_MOTION';
          Matter.Body.setPosition(b, { x: 102, y: 150 });
          Matter.Body.setVelocity(b, { x: 5.4, y: -2.0 });
          meta.prevX = 102;
          meta.prevY = 150;
          meta.anchorTime = now;
          meta.anchorX = 102;
          meta.anchorY = 150;
          meta.zoneAnchorTime = now;
          meta.zoneAnchorX = 102;
          meta.zoneAnchorY = 150;
        } else if (b.position.y > 238) {
          // Inside straight vertical chute: keep ball centered and moving steadily upward
          if (vy > -5.2) {
            const centerGuideX = (41.5 - b.position.x) * 0.16;
            Matter.Body.setVelocity(b, { x: centerGuideX, y: -12.4 });
          }
        } else {
          // Inside upper curved chute exit: prevent low-power stall on the bend
          if ((vx < 2.6 && vy > -2.8) || now - meta.createdAt > 780) {
            Matter.Body.setVelocity(b, {
              x: Math.max(vx, 5.2),
              y: Math.min(vy, -3.4),
            });
          }
        }
      } else {
        // 2. Enable full ball-to-ball playfield collisions cleanly once clear of any neighbor at chute exit
        if (!meta.playfieldCollisionReady) {
          let overlappingNeighbor = false;
          for (const other of this.balls.values()) {
            if (other.ballId === ballId || !other.playfieldCollisionReady || other.consumed) continue;
            const minClear = meta.radius + other.radius + 1.4;
            const dx = b.position.x - other.body.position.x;
            const dy = b.position.y - other.body.position.y;
            if (dx * dx + dy * dy < minClear * minClear) {
              overlappingNeighbor = true;
              break;
            }
          }
          if (!overlappingNeighbor || now - meta.createdAt > 1250) {
            b.collisionFilter.category = CAT_PLAYFIELD_BALL;
            b.collisionFilter.mask = CAT_STATIC | CAT_PLAYFIELD_BALL;
            meta.playfieldCollisionReady = true;
          }
        }

        // 3. One-way chute return flap (real Pachinko faaru-boshi): playfield balls never fall back into launch lane
        const enteringChuteMouth = b.position.x < 78 && b.position.y >= 148 && b.position.y <= 215;
        const slippedInsideChute = b.position.x < 57 && b.position.y > 215;
        if (enteringChuteMouth) {
          if (vx < 1.8) {
            Matter.Body.setVelocity(b, {
              x: Math.max(3.4, Math.abs(vx) * 0.8 + 2.2),
              y: Math.min(vy, 0.8),
            });
          }
        } else if (slippedInsideChute) {
          // Re-enter chute mode cleanly so the ball immediately shoots back out instead of trapping in the rail
          meta.inLaunchChute = true;
          meta.playfieldCollisionReady = false;
          b.collisionFilter.category = CAT_CHUTE_BALL;
          b.collisionFilter.mask = CAT_STATIC;
          Matter.Body.setVelocity(b, { x: 0.1, y: -12.4 });
        }

        // 3b. Stopped Windmill V-Pocket Deflector:
        // When windmills are OFF, their 45° X-blades can cradle a slow ball in the top V-notch.
        // Smoothly roll any slow ball off the stopped blade outward so it NEVER nests there!
        if (this.windmillSpeedMultiplier <= 0 && speed < 2.2) {
          for (const wm of this.windmills) {
            const dx = b.position.x - wm.x;
            const dy = b.position.y - wm.y;
            const dist = Math.hypot(dx, dy);
            if (dist < wm.radius + meta.radius + 5) {
              const dirX = Math.abs(dx) < 2 ? (wm.x < 260 ? 1 : -1) : Math.sign(dx);
              Matter.Body.setVelocity(b, {
                x: dirX * (3.6 + Math.random() * 1.2),
                y: dy <= 4 ? -(2.6 + Math.random() * 0.9) : Math.max(vy, 1.8),
              });
              break;
            }
          }
        }
      }

      // 3c. Deterministic Positional Collection Floor Sweep:
      // Guarantees NO ball can ever sit uncollected in the bottom collection bays even during 30+ ball pileups!
      if (
        !meta.inLaunchChute &&
        ((b.position.y >= 712 && b.position.x >= 58 && b.position.x <= 498) || b.position.y >= 732)
      ) {
        const ch = this.getChannelForX(b.position.x);
        if (ch) {
          this.settleBallInChannel(meta, ch);
          toRemove.push(ballId);
          continue;
        }
      }

      // 4. Zero-Disappearance Boundary Containment: NEVER silently delete an escaped ball — immediately settle into collection bay!
      if (
        b.position.y > BOARD_HEIGHT - 6 ||
        b.position.y < -20 ||
        b.position.x < 12 ||
        b.position.x > BOARD_WIDTH - 12
      ) {
        const rec = this.ballLedger.get(ballId);
        if (rec) {
          rec.recoveryCount += 1;
          rec.recoveryEvents.push({
            timestamp: Date.now(),
            reason: 'boundary_containment',
            fromX: Math.round(b.position.x),
            fromY: Math.round(b.position.y),
            action: 'guided_release',
          });
        }
        const ch = this.getChannelForX(b.position.x);
        if (ch) {
          this.settleBallInChannel(meta, ch);
          toRemove.push(ballId);
          continue;
        }
        const dropTarget = this.getSafeCollectionDropTarget(b.position.x);
        meta.inLaunchChute = false;
        meta.journeyState = 'TRANSFERRING';
        Matter.Body.setPosition(b, { x: dropTarget.x, y: dropTarget.y });
        Matter.Body.setVelocity(b, { x: 0, y: 5.4 });
        meta.prevX = dropTarget.x;
        meta.prevY = dropTarget.y;
        meta.trail.length = 0;
        meta.createdAt = now;
        meta.anchorTime = now;
        meta.anchorX = dropTarget.x;
        meta.anchorY = dropTarget.y;
        meta.zoneAnchorTime = now;
        meta.zoneAnchorX = dropTarget.x;
        meta.zoneAnchorY = dropTarget.y;
        continue;
      }

      // 5. Displacement, Trap-Zone & Max-Lifetime Safe Ball Recovery (skip while intentionally held inside a Saucer!)
      if (this.obstacleSystem.isBallCaptured(ballId)) {
        meta.anchorTime = now;
        meta.anchorX = b.position.x;
        meta.anchorY = b.position.y;
        meta.zoneAnchorTime = now;
        meta.zoneAnchorX = b.position.x;
        meta.zoneAnchorY = b.position.y;
        continue;
      }

      const distFromAnchor = Math.hypot(b.position.x - meta.anchorX, b.position.y - meta.anchorY);
      const distFromZone = Math.hypot(b.position.x - meta.zoneAnchorX, b.position.y - meta.zoneAnchorY);

      if (distFromAnchor > 7.5) {
        meta.anchorTime = now;
        meta.anchorX = b.position.x;
        meta.anchorY = b.position.y;
      }
      if (distFromZone > 26) {
        meta.zoneAnchorTime = now;
        meta.zoneAnchorX = b.position.x;
        meta.zoneAnchorY = b.position.y;
      }

      const stuckMs = now - meta.anchorTime;
      const zoneStuckMs = now - meta.zoneAnchorTime;
      const totalLifeMs = now - meta.createdAt;
      const rec = this.ballLedger.get(ballId);

      // Faster thresholds when ending round or waiting on exit modal so stopped balls settle cleanly & count immediately
      const maxLifeLimit = this.fastSettleMode ? 4500 : 14000;
      const zoneLimit = this.fastSettleMode ? 1200 : 2500;
      const stuckLimit = this.fastSettleMode ? 650 : 1550;

      // Direct settlement into matching Final Collection Channel (eliminates infinite hover/teleport loop!)
      const needsDirectSettle =
        totalLifeMs > maxLifeLimit ||
        zoneStuckMs > zoneLimit ||
        (stuckMs > (this.fastSettleMode ? 550 : 1200) && meta.nudgeCount >= 2) ||
        stuckMs > stuckLimit;

      if (needsDirectSettle) {
        const fromX = Math.round(b.position.x);
        const fromY = Math.round(b.position.y);
        if (rec) {
          rec.recoveryCount += 1;
          rec.recoveryEvents.push({
            timestamp: Date.now(),
            reason:
              totalLifeMs > maxLifeLimit
                ? 'max_travel_time_release'
                : zoneStuckMs > zoneLimit
                  ? 'oscillating_trap_release'
                  : 'trapped_guided_release',
            fromX,
            fromY,
            action: 'guided_release',
          });
        }
        const ch = this.getChannelForX(b.position.x);
        if (ch) {
          this.settleBallInChannel(meta, ch);
          toRemove.push(ballId);
          continue;
        }
        // Fallback if no channels configured
        meta.consumed = true;
        toRemove.push(ballId);
        continue;
      }

      // Fast directional escape kick for stationary wedges OR oscillating micro-traps
      if ((stuckMs > 480 && meta.nudgeCount < 2) || (zoneStuckMs > 1450 && meta.nudgeCount < 2)) {
        meta.nudgeCount += 1;
        meta.anchorTime = now;
        const dirX =
          b.position.x < 120 ? 1 : b.position.x > 400 ? -1 : Math.random() > 0.5 ? 1 : -1;
        // Break static wedge contact cleanly when nearly motionless
        if (speed < 0.35) {
          Matter.Body.setPosition(b, {
            x: Math.max(76, Math.min(474, b.position.x + dirX * 2.2)),
            y: Math.max(48, b.position.y - 2.2),
          });
        }
        Matter.Body.setVelocity(b, {
          x: dirX * (3.8 + Math.random() * 1.6),
          y: -(3.8 + Math.random() * 1.5),
        });
        if (rec) {
          rec.recoveryCount += 1;
          rec.recoveryEvents.push({
            timestamp: Date.now(),
            reason: zoneStuckMs > 1450 ? 'oscillating_ball_nudge' : 'stalled_ball_nudge',
            fromX: Math.round(b.position.x),
            fromY: Math.round(b.position.y),
            action: 'nudge',
          });
        }
      }

      if (!meta.inLaunchChute && meta.playfieldCollisionReady && speed < 1.45) {
        slowPlayfieldBalls.push(meta);
      }

      // Record motion trail (length adapts to device quality tier)
      const maxTrailLen = this.qualityTier === 'low' ? 3 : this.qualityTier === 'medium' ? 5 : 7;
      meta.trail.push({ x: b.position.x, y: b.position.y });
      while (meta.trail.length > maxTrailLen) {
        meta.trail.shift();
      }
    }

    // 6. Anti-bridge separation for slow playfield ball pairs so 15+ balls never wedge across pins/gates
    for (let i = 0; i < slowPlayfieldBalls.length; i++) {
      const a = slowPlayfieldBalls[i];
      for (let j = i + 1; j < slowPlayfieldBalls.length; j++) {
        const c = slowPlayfieldBalls[j];
        const dx = c.body.position.x - a.body.position.x;
        const dy = c.body.position.y - a.body.position.y;
        const dist = Math.hypot(dx, dy);
        const touchDist = a.radius + c.radius + 2.8;
        if (dist < touchDist) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : -0.35;
          Matter.Body.setVelocity(a.body, {
            x: a.body.velocity.x - nx * 0.85,
            y: a.body.velocity.y - ny * 0.45 - 0.55,
          });
          Matter.Body.setVelocity(c.body, {
            x: c.body.velocity.x + nx * 0.85,
            y: c.body.velocity.y + ny * 0.45 - 0.25,
          });
        }
      }
    }

    if (toRemove.length > 0) {
      for (const id of toRemove) {
        this.obstacleSystem.releaseBallIfCaptured(id);
        const meta = this.balls.get(id);
        if (meta) {
          Matter.Composite.remove(this.world, meta.body);
          this.bodyIdToBallId.delete(meta.body.id);
          this.balls.delete(id);
        }
      }
      this.callbacks.onActiveBallCountChange(this.balls.size);
      this.emitLedgerSnapshot();
    }
  }

  private updateEffects(dtSec: number): void {
    if (dtSec <= 0) return;
    this.timeElapsed += dtSec;

    if (this.shakeMag > 0) {
      this.shakeMag = Math.max(0, this.shakeMag - dtSec * 24);
    }
    if (this.impactFlashAlpha > 0) {
      this.impactFlashAlpha = Math.max(0, this.impactFlashAlpha - dtSec * 1.45);
    }

    for (const pin of this.pins) {
      if (pin.flash > 0) pin.flash = Math.max(0, pin.flash - dtSec * 3.8);
    }
    for (const wm of this.windmills) {
      if (wm.flash > 0) wm.flash = Math.max(0, wm.flash - dtSec * 4.5);
    }
    for (const gate of this.gates) {
      if (gate.flash > 0) gate.flash = Math.max(0, gate.flash - dtSec * 2.2);
    }
    for (const ch of this.collectionChannels) {
      if (ch.flash > 0) ch.flash = Math.max(0, ch.flash - dtSec * 2.8);
    }

    // Object-pooled particles & metallic sparks (zero per-frame GC allocation!)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') {
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.14;
      } else {
        p.vy += 0.07;
        p.rotation += p.vRot;
      }
      p.alpha = 1 - p.life / p.maxLife;
    }

    // Object-pooled electric arcs
    for (let i = 0; i < this.electricArcs.length; i++) {
      const arc = this.electricArcs[i];
      if (!arc.active) continue;
      arc.life += dtSec;
      if (arc.life >= arc.maxLife) {
        arc.active = false;
      }
    }

    // Object-pooled energy shockwave rings
    for (let i = 0; i < this.shockwaves.length; i++) {
      const ring = this.shockwaves[i];
      if (!ring.active) continue;
      ring.life += dtSec;
      if (ring.life >= ring.maxLife) {
        ring.active = false;
        continue;
      }
      const t = Math.max(0, Math.min(1, ring.life / Math.max(0.001, ring.maxLife)));
      const eased = 1 - (1 - t) * (1 - t);
      ring.radius = Math.max(0.5, 6 + (ring.maxRadius - 6) * eased);
    }

    for (let i = this.floatingScores.length - 1; i >= 0; i--) {
      const f = this.floatingScores[i];
      f.life += dtSec;
      f.y -= 28 * dtSec;
      if (f.life >= f.maxLife) {
        this.floatingScores.splice(i, 1);
      }
    }
  }

  private render(interpAlpha = 1): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    const useShadowGlow =
      !this.isMobileViewport && this.qualityTier !== 'low' && this.lightingIntensity > 0.15;
    const useBallGlow = useShadowGlow && this.balls.size <= 24;

    // Apply subtle impact screen shake (auto-disabled when reducedMotion is active)
    const shakeX =
      !this.reducedMotion && this.shakeMag > 0.08 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY =
      !this.reducedMotion && this.shakeMag > 0.08 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    ctx.save();
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.translate(shakeX, shakeY);
    }

    // 1. 100% Crystal-Clear Transparent Playfield Canvas (Zero shadow, vignette, or ghost overlay over the main character)
    // All pins, steel balls, spinners, gates, and channels render crisply directly above the selected character portrait.

    // 2. Launch Lane Metallic Track Highlight (tinted with Cabinet Accent or Rapid Storm boost chevrons)
    ctx.save();
    ctx.fillStyle =
      this.activeSkill === 'rapid_storm'
        ? 'rgba(244, 63, 94, 0.085)'
        : 'rgba(255, 255, 255, 0.035)';
    ctx.fillRect(29, 255, 25, 470);
    ctx.strokeStyle =
      this.activeSkill === 'rapid_storm'
        ? 'rgba(244, 114, 182, 0.45)'
        : `${this.cabinetConfig.accentColor}44`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(41.5, 710);
    ctx.lineTo(41.5, 248);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rapid Storm Skill: ascending boost chevrons along the launch lane
    if (this.activeSkill === 'rapid_storm') {
      const shift = (this.timeElapsed * 90) % 44;
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.8;
      for (let cy = 670 - shift; cy >= 280; cy -= 44) {
        const fade = Math.max(0.2, Math.min(0.85, (cy - 260) / 380));
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.moveTo(35, cy + 5);
        ctx.lineTo(41.5, cy - 2);
        ctx.lineTo(48, cy + 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Split Shot Skill: 3-shot charge gauge right beside the launch lane exit
    if (this.activeSkill === 'split_shot') {
      const mod = this.launchCount % 3; // 0 -> 1st shot, 1 -> 2nd shot, 2 -> NEXT SHOT SPLITS!
      const isReady = mod === 2;
      ctx.fillStyle = 'rgba(10, 6, 20, 0.85)';
      ctx.strokeStyle = isReady ? '#f472b6' : 'rgba(244, 114, 182, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(57, 244, 34, 42, 7);
      ctx.fill();
      ctx.stroke();

      for (let d = 0; d < 3; d++) {
        const filled = d <= mod;
        ctx.beginPath();
        ctx.arc(66 + d * 8, 257, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = filled ? (isReady ? '#fde047' : '#f472b6') : 'rgba(255,255,255,0.2)';
        ctx.fill();
      }
      ctx.fillStyle = isReady ? '#fde047' : '#fbcfe8';
      ctx.font = '700 8.5px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isReady ? '×1.35' : `${mod + 1}/3`, 74, 276);
    }
    ctx.restore();

    // 3. Cabinet-Signature Playfield Dome Rim (Unique Cabinet Color in Normal Mode; RGB in Fever)
    ctx.save();
    const hueShift =
      this.feverLevel === 'super_fever'
        ? (this.timeElapsed * 180) % 360
        : this.feverLevel === 'fever'
          ? (this.timeElapsed * 95) % 360
          : 330;
    const rimColor =
      this.feverLevel === 'fever' || this.feverLevel === 'super_fever'
        ? `hsl(${hueShift}, 95%, 64%)`
        : this.activeSkill === 'moon_float'
          ? '#c084fc'
          : this.cabinetConfig.accentColor;

    // Lightweight outer glow stroke when shadowBlur is off on mobile
    if (!useShadowGlow) {
      ctx.strokeStyle = rimColor;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(260, 248, 238, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3.5;
    if (useShadowGlow) {
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = 14 * this.lightingIntensity;
    }
    ctx.beginPath();
    ctx.arc(260, 248, 238, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Secondary inner cabinet accent arc (reinforces 10-cabinet visual distinction)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = this.cabinetConfig.secondaryColor;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(260, 248, 231, Math.PI + 0.12, Math.PI * 2 - 0.12);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle Glass Arch Cabinet Signature Watermark (ตู้ XX · ENGLISH NAME)
    const cabBadgeText = `ตู้ ${String(this.cabinetConfig.id).padStart(2, '0')} · ${this.cabinetConfig.englishName}`;
    ctx.font = '700 10px "JetBrains Mono", "Noto Sans Thai", sans-serif';
    const badgeW = Math.min(228, ctx.measureText(cabBadgeText).width + 20);
    ctx.fillStyle = 'rgba(10, 6, 20, 0.8)';
    ctx.strokeStyle = `${this.cabinetConfig.accentColor}99`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(260 - badgeW / 2, 16, badgeW, 19, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.cabinetConfig.accentColor;
    ctx.textAlign = 'center';
    ctx.fillText(cabBadgeText, 260, 29);

    // Brushed metallic structural guide rails
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const seg of this.wallsForRender) {
      ctx.beginPath();
      ctx.moveTo(seg[0].x, seg[0].y);
      ctx.lineTo(seg[1].x, seg[1].y);
      ctx.stroke();
    }

    // Cabinet-Specific Neon Static Cyber Rails (Unique per Cabinet 01–10)
    for (const rail of this.cabinetConfig.staticRails) {
      const railColor = rail.color ?? this.cabinetConfig.accentColor;
      ctx.save();
      ctx.lineCap = 'round';
      if (!useShadowGlow) {
        ctx.strokeStyle = railColor;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = (rail.thickness ?? 8) * 1.35;
        ctx.beginPath();
        ctx.moveTo(rail.x1, rail.y1);
        ctx.lineTo(rail.x2, rail.y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = railColor;
      ctx.lineWidth = (rail.thickness ?? 8) * 0.78;
      if (useShadowGlow) {
        ctx.shadowColor = railColor;
        ctx.shadowBlur = 10 * this.lightingIntensity;
      }
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();

      // Inner metallic sheen line
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 3.5 Dynamic Cabinet Mechanical Components, Spinners, Obstacles & Magnetic Fields (120Hz Synchronized)
    this.mechanicalEngine.render(ctx, this.lightingIntensity, useShadowGlow);
    this.spinnerSystem.render(ctx, interpAlpha, this.lightingIntensity, useShadowGlow);
    this.obstacleSystem.render(ctx, interpAlpha, this.lightingIntensity, useShadowGlow);

    // 4. Motorized Ball-Hitting Windmills (6 Spinners — idle when windmillSpeedMultiplier === 0)
    const isLightningSkill = this.activeSkill === 'lightning_spinners';
    const windmillsSpinning = this.windmillSpeedMultiplier > 0;
    for (const wm of this.windmills) {
      const r = wm.radius;
      const dir = wm.speed >= 0 ? 1 : -1;
      const wmAngle = wm.prevAngle + (wm.angle - wm.prevAngle) * interpAlpha;
      const bladeColor = isLightningSkill ? '#facc15' : wm.color;
      ctx.save();
      ctx.translate(wm.x, wm.y);

      // Motion blur sweep arcs ONLY while spinning
      if (windmillsSpinning) {
        ctx.strokeStyle = bladeColor;
        ctx.lineWidth = isLightningSkill ? 4.5 : 3.5;
        ctx.globalAlpha = 0.26 + wm.flash * 0.45;
        for (let k = 0; k < 4; k++) {
          const a0 = wmAngle + (Math.PI / 2) * k;
          ctx.beginPath();
          ctx.arc(0, 0, r - 2, a0 - dir * (isLightningSkill ? 0.72 : 0.48), a0, dir < 0);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (wm.flash > 0.05) {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r + 8 * wm.flash), 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = wm.flash * 0.85;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.rotate(wmAngle);
      const bladeGrad = ctx.createLinearGradient(-r, 0, r, 0);
      bladeGrad.addColorStop(0, windmillsSpinning ? bladeColor : '#94a3b8');
      bladeGrad.addColorStop(0.5, '#ffffff');
      bladeGrad.addColorStop(
        1,
        windmillsSpinning
          ? isLightningSkill
            ? '#38bdf8'
            : this.activeCharacter.primaryColor
          : '#64748b'
      );
      ctx.fillStyle = bladeGrad;
      if (useShadowGlow) {
        ctx.shadowColor = windmillsSpinning ? bladeColor : 'rgba(148,163,184,0.4)';
        ctx.shadowBlur =
          (windmillsSpinning ? 9 + wm.flash * 12 : 4 + wm.flash * 8) * this.lightingIntensity;
      }
      ctx.beginPath();
      ctx.roundRect(-r, -3.2, r * 2, 6.4, 3);
      ctx.roundRect(-3.2, -r, 6.4, r * 2, 3);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = windmillsSpinning ? '#fbbf24' : '#cbd5e1';
      ctx.fill();
      ctx.strokeStyle = '#09090f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Scoring Gates (Illuminated Pachinko Tulips with Wide Mouths + Skill Visual Cues)
    const showFieldHalo =
      this.activeSkill === 'magnet_pull' || this.activeSkill === 'lucky_gates';
    const isScoreBoostSkill =
      this.activeSkill === 'divine_score' || this.activeSkill === 'golden_giant';
    const isFeverSurgeSkill = this.activeSkill === 'fever_surge';
    for (const gate of this.gates) {
      const gateColor =
        gate.type === 'character' ? this.activeCharacter.primaryColor : gate.color;
      const pulse = 0.65 + 0.35 * Math.sin(this.timeElapsed * 4.2 + gate.x * 0.02);
      ctx.save();
      ctx.translate(gate.x, gate.y);

      // Subtle glowing capture field ring when Magnet Pull or Lucky Gates skill is active
      if (showFieldHalo) {
        const ringR = (this.activeSkill === 'magnet_pull' ? 42 : 34) + pulse * 6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = this.activeSkill === 'magnet_pull' ? '#38bdf8' : '#2dd4bf';
        ctx.globalAlpha = 0.24 * pulse;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else if (isFeverSurgeSkill && (gate.type === 'fever' || gate.type === 'super')) {
        // Fever Surge Skill: luminous rose-gold halo around Fever & Super gates
        ctx.beginPath();
        ctx.arc(0, 0, 32 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.globalAlpha = 0.32 * pulse;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Pocket cup backdrop
      ctx.fillStyle = 'rgba(10, 10, 18, 0.92)';
      ctx.beginPath();
      ctx.roundRect(-gate.width / 2 - 4, -gate.height / 2 - 2, gate.width + 8, gate.height + 10, 6);
      ctx.fill();

      // Lightweight outer neon glow when shadowBlur is off on mobile
      if (!useShadowGlow) {
        ctx.strokeStyle = gateColor;
        ctx.globalAlpha = 0.26 + gate.flash * 0.35;
        ctx.lineWidth = 5.5 + gate.flash * 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Glowing rim
      ctx.strokeStyle = isScoreBoostSkill && gate.type !== 'normal' ? '#fde047' : gateColor;
      ctx.lineWidth = 2.2 + gate.flash * 2.5;
      if (useShadowGlow) {
        ctx.shadowColor = gateColor;
        ctx.shadowBlur = (10 + gate.flash * 20) * pulse * this.lightingIntensity;
      }
      ctx.stroke();

      // Inner neon entrance slit
      ctx.fillStyle = gateColor;
      ctx.globalAlpha = 0.24 + gate.flash * 0.55;
      ctx.fillRect(-gate.width / 2 + 2, -gate.height / 2 + 2, gate.width - 4, gate.height - 2);
      ctx.globalAlpha = 1;

      // Thai Gate label & point badge
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gate.label, 0, 3);
      ctx.fillStyle = isScoreBoostSkill && gate.type !== 'normal' ? '#fde047' : gateColor;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      const boostTag =
        this.activeSkill === 'divine_score' && gate.type !== 'normal'
          ? ' +50%'
          : this.activeSkill === 'golden_giant' && gate.type !== 'normal'
            ? ' +25%'
            : '';
      ctx.fillText(`+${gate.pointsLabel}${boostTag}`, 0, 25);
      ctx.restore();
    }

    // 7. Brass & Chrome Pins (Kugi) with Impact Glow
    for (const pin of this.pins) {
      ctx.save();
      if (pin.flash > 0.05) {
        ctx.beginPath();
        ctx.arc(
          pin.x,
          pin.y,
          pin.radius + (this.activeSkill === 'hyper_bounce' ? 11 : 7) * pin.flash,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle =
          this.activeSkill === 'hyper_bounce'
            ? '#34d399'
            : pin.gold
              ? '#fbbf24'
              : this.activeCharacter.primaryColor;
        ctx.globalAlpha = pin.flash * 0.88;
        ctx.lineWidth = this.activeSkill === 'hyper_bounce' ? 2.5 : 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const grad = ctx.createRadialGradient(
        pin.x - 1.5,
        pin.y - 1.5,
        0.5,
        pin.x,
        pin.y,
        pin.radius
      );
      if (pin.gold) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.55, '#eab308');
        grad.addColorStop(1, '#854d0e');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.5, '#cbd5e1');
        grad.addColorStop(1, '#475569');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, pin.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Illuminated Multi-Bay Final Collection Channels (Closed Floor x = 64..492)
    ctx.save();
    for (let i = 0; i < this.collectionChannels.length; i++) {
      const ch = this.collectionChannels[i];
      const cfg = ch.config;
      const w = cfg.x2 - cfg.x1;
      const cx = (cfg.x1 + cfg.x2) / 2;
      const topY = cfg.y - 12;
      const h = 30;

      // Channel bay dark metallic housing
      ctx.fillStyle = 'rgba(9, 11, 20, 0.92)';
      ctx.beginPath();
      ctx.roundRect(cfg.x1 + 2, topY, w - 4, h, 5);
      ctx.fill();

      // Glowing neon energy fill reactive to hits
      ctx.fillStyle = cfg.color;
      ctx.globalAlpha = 0.14 + ch.flash * 0.56;
      ctx.beginPath();
      ctx.roundRect(cfg.x1 + 3, topY + 1, w - 6, h - 2, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Neon rim border
      ctx.strokeStyle = cfg.color;
      ctx.lineWidth = 1.6 + ch.flash * 2.2;
      if (useShadowGlow) {
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = (6 + ch.flash * 16) * this.lightingIntensity;
      }
      ctx.beginPath();
      ctx.roundRect(cfg.x1 + 2, topY, w - 4, h, 5);
      ctx.stroke();

      // Channel label & point badge
      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px "Noto Sans Thai", sans-serif';
      ctx.fillText(cfg.label, cx, topY + 12);
      ctx.fillStyle = cfg.color;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillText(cfg.points > 0 ? `+${cfg.points}` : 'รับลูก', cx, topY + 24);

      // Divider fin metallic post
      if (i > 0) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cfg.x1 - 2, topY - 2, 4, h + 4);
        ctx.beginPath();
        ctx.arc(cfg.x1, topY - 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = this.cabinetConfig.accentColor;
        ctx.fill();
      }
    }
    ctx.restore();

    // 9. Active Steel Balls (Interpolated 60-120Hz positions; Chrome, Golden Giant, Split-Shot, or 7-Style Super Fever Neon)

    for (const meta of this.balls.values()) {
      const x = meta.prevX + (meta.body.position.x - meta.prevX) * interpAlpha;
      const y = meta.prevY + (meta.body.position.y - meta.prevY) * interpAlpha;
      const r = meta.radius;
      const isSuperFeverNeon = this.feverLevel === 'super_fever';
      const superNeon = isSuperFeverNeon
        ? SUPER_FEVER_NEON_BALLS[meta.ballId % SUPER_FEVER_NEON_BALLS.length]
        : null;
      const isGoldLook = !isSuperFeverNeon && meta.isGolden;

      // Neon Motion Trail Ribbon (lightweight on mobile when many balls are active)
      const renderTrails = !this.isMobileViewport || this.balls.size <= 22;
      if (renderTrails && meta.trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        const trailRgb = superNeon
          ? superNeon.trailRgb
          : meta.isSplitBonus
            ? '244, 114, 182'
            : isGoldLook
              ? '251, 191, 36'
              : this.feverLevel === 'fever'
                ? '56, 189, 248'
                : this.activeSkill === 'hyper_bounce'
                  ? '52, 211, 153'
                  : '226, 232, 240';
        const startIdx = this.isMobileViewport ? Math.max(1, meta.trail.length - 3) : 1;
        for (let i = startIdx; i < meta.trail.length; i++) {
          const p0 = meta.trail[i - 1];
          const p1 = meta.trail[i];
          const ratio = i / meta.trail.length;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = r * ratio * (isSuperFeverNeon ? 1.32 : 1.15);
          ctx.strokeStyle = `rgba(${trailRgb}, ${ratio * (isSuperFeverNeon ? 0.56 : this.feverLevel !== 'normal' ? 0.44 : 0.3)})`;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Polished metallic / 7-Style Super Fever Neon sphere
      ctx.save();
      const sphereGrad = ctx.createRadialGradient(x - 2.6, y - 2.6, 1.0, x, y, r);
      if (superNeon) {
        sphereGrad.addColorStop(0, superNeon.core);
        sphereGrad.addColorStop(0.32, superNeon.mid);
        sphereGrad.addColorStop(0.74, superNeon.edge);
        sphereGrad.addColorStop(1, superNeon.deep);
      } else if (meta.isSplitBonus) {
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.35, '#fbcfe8');
        sphereGrad.addColorStop(0.75, '#ec4899');
        sphereGrad.addColorStop(1, '#831843');
      } else if (isGoldLook) {
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.35, '#fef08a');
        sphereGrad.addColorStop(0.75, '#f59e0b');
        sphereGrad.addColorStop(1, '#78350f');
      } else {
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.35, '#e2e8f0');
        sphereGrad.addColorStop(0.75, '#94a3b8');
        sphereGrad.addColorStop(1, '#334155');
      }
      ctx.fillStyle = sphereGrad;
      if (useBallGlow) {
        ctx.shadowColor = superNeon
          ? superNeon.glow
          : meta.isSplitBonus
            ? 'rgba(244, 114, 182, 0.72)'
            : isGoldLook
              ? 'rgba(251, 191, 36, 0.68)'
              : 'rgba(255, 255, 255, 0.3)';
        ctx.shadowBlur = superNeon ? 11 : 6;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Distinct 7-style neon markings during Super Fever
      if (superNeon) {
        if (useBallGlow) {
          ctx.shadowBlur = 4;
          ctx.shadowColor = superNeon.core;
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.lineWidth = 1.15;

        if (superNeon.pattern === 'ring') {
          ctx.beginPath();
          ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
          ctx.stroke();
        } else if (superNeon.pattern === 'double_ring') {
          ctx.beginPath();
          ctx.arc(x, y, r * 0.76, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
          ctx.stroke();
        } else if (superNeon.pattern === 'star') {
          ctx.beginPath();
          const s = r * 0.66;
          const inner = r * 0.22;
          for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4;
            const rad = k % 2 === 0 ? s : inner;
            const px = x + Math.cos(ang) * rad;
            const py = y + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else if (superNeon.pattern === 'orbit') {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(this.timeElapsed * 4.5 + meta.ballId);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.86, r * 0.36, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (superNeon.pattern === 'core_dot') {
          ctx.beginPath();
          ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else if (superNeon.pattern === 'cross') {
          const d = r * 0.56;
          ctx.beginPath();
          ctx.moveTo(x - d, y);
          ctx.lineTo(x + d, y);
          ctx.moveTo(x, y - d);
          ctx.lineTo(x, y + d);
          ctx.stroke();
        } else if (superNeon.pattern === 'diamond') {
          const d = r * 0.58;
          ctx.beginPath();
          ctx.moveTo(x, y - d);
          ctx.lineTo(x + d, y);
          ctx.lineTo(x, y + d);
          ctx.lineTo(x - d, y);
          ctx.closePath();
          ctx.stroke();
        }
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(x - 2.3, y - 2.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Object-Pooled Energy Shockwave Rings
    for (let i = 0; i < this.shockwaves.length; i++) {
      const ring = this.shockwaves[i];
      if (!ring.active || ring.radius <= 0) continue;
      const alpha = Math.max(0, Math.min(1, 1 - ring.life / Math.max(0.001, ring.maxLife)));
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(0.8, ring.lineWidth * alpha);
      if (useShadowGlow) {
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 12 * this.lightingIntensity;
      }
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, Math.max(0.5, ring.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Object-Pooled Electric Arcs (Windmill Strikes & Fever/Super Gates)
    for (let i = 0; i < this.electricArcs.length; i++) {
      const arc = this.electricArcs[i];
      if (!arc.active || arc.points.length < 2) continue;
      const alpha = Math.max(0, 1 - arc.life / arc.maxLife);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;

      // Outer glowing plasma stroke
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = arc.width * 2.1;
      if (useShadowGlow) {
        ctx.shadowColor = arc.color;
        ctx.shadowBlur = 14 * this.lightingIntensity;
      }
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let k = 1; k < arc.points.length; k++) {
        ctx.lineTo(arc.points[k].x, arc.points[k].y);
      }
      ctx.stroke();

      // White-hot inner bolt core
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(0.9, arc.width * 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Object-Pooled Elemental Particles & Directional Metal Sparks
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        if (useShadowGlow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 5;
        }
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.3, p.y - p.vy * 2.3);
        ctx.stroke();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            Math.max(0.5, p.size * 1.1),
            Math.max(0.5, p.size * 0.55),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else if (p.shape === 'crystal') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.65, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.5, p.size * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 13. Impact Flash Overlay on Bonus / Fever / Super Gate Hits
    if (this.impactFlashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.impactFlashAlpha;
      const flashGrad = ctx.createRadialGradient(260, 290, 20, 260, 340, 380);
      flashGrad.addColorStop(0, '#ffffff');
      flashGrad.addColorStop(0.4, this.impactFlashColor);
      flashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
      ctx.restore();
    }

    // 14. Floating Canvas Score Popups
    for (const f of this.floatingScores) {
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 14px "Noto Sans Thai", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#050508';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const loop = (now: number) => {
      if (this.destroyed) return;
      const rawDt = now - this.lastFrameTime;
      this.lastFrameTime = now;

      const tabHidden = typeof document !== 'undefined' && document.hidden;
      if (!this.paused && !tabHidden) {
        if (rawDt > 0 && rawDt < 250) {
          const sample = 1000 / rawDt;
          if (this.fpsRingCount < this.fpsRing.length) {
            this.fpsRing[this.fpsRingIdx] = sample;
            this.fpsRingSum += sample;
            this.fpsRingCount += 1;
          } else {
            this.fpsRingSum -= this.fpsRing[this.fpsRingIdx];
            this.fpsRing[this.fpsRingIdx] = sample;
            this.fpsRingSum += sample;
          }
          this.fpsRingIdx = (this.fpsRingIdx + 1) % this.fpsRing.length;
          this.currentFps = this.fpsRingSum / this.fpsRingCount;
        }

        const clampedDt = Math.max(0, Math.min(rawDt, 48));
        this.accumulator += clampedDt;
        let subSteps = 0;
        while (this.accumulator >= FIXED_DT && subSteps < 6) {
          this.stepPhysics(now);
          this.accumulator -= FIXED_DT;
          subSteps += 1;
        }
        // Clamp residual accumulator if device fell behind so interpolation stays bounded
        if (this.accumulator > FIXED_DT) {
          this.accumulator = FIXED_DT;
        }
        const dtSec = clampedDt / 1000;
        this.updateEffects(dtSec);
        this.evaluateAdaptiveQuality(dtSec);
        const interpAlpha = Math.max(0, Math.min(1, this.accumulator / FIXED_DT));
        this.render(interpAlpha);
        this.hasRenderedPausedFrame = false;
      } else if (!this.hasRenderedPausedFrame) {
        this.render(1);
        this.hasRenderedPausedFrame = true;
      }

      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public resetBoard(): void {
    for (const meta of this.balls.values()) {
      Matter.Composite.remove(this.world, meta.body);
    }
    this.balls.clear();
    this.bodyIdToBallId.clear();
    this.ballLedger.clear();
    this.pendingScoreEvents = 0;
    this.acceptingLaunches = true;
    this.fastSettleMode = false;
    this.hasRenderedPausedFrame = false;
    this.mechanicalEngine.setSafeParkingMode(false);
    for (const ch of this.collectionChannels) {
      ch.flash = 0;
      ch.hitCount = 0;
    }
    for (const p of this.particles) p.active = false;
    for (const arc of this.electricArcs) arc.active = false;
    for (const ring of this.shockwaves) ring.active = false;
    this.shakeMag = 0;
    this.impactFlashAlpha = 0;
    this.floatingScores = [];
    this.collectedTrayVisual = 0;
    this.launchCount = 0;
    this.bonusSystem.reset(this.cabinetConfig.bonusConfig);
    this.callbacks.onActiveBallCountChange(0);
    this.emitLedgerSnapshot();
    this.emitBonusSnapshot();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.collisionHandler) {
      Matter.Events.off(this.engine, 'collisionStart', this.collisionHandler);
      this.collisionHandler = null;
    }
    Matter.World.clear(this.world, false);
    Matter.Engine.clear(this.engine);
  }
}

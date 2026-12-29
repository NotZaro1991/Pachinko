import Matter from 'matter-js';
import type {
  DropTargetConfig,
  FlipperConfig,
  JackpotHoleConfig,
  MovingTargetConfig,
  PopBumperConfig,
  RampConfig,
  SaucerConfig,
  SlingshotConfig,
  StandUpTargetConfig,
} from '../cabinets/types';

export type ObstacleEventKind =
  | 'bumper'
  | 'slingshot'
  | 'drop_target'
  | 'drop_bank_clear'
  | 'stand_up_target'
  | 'moving_target'
  | 'ramp'
  | 'saucer'
  | 'jackpot_hole'
  | 'flipper';

export interface ObstacleCollisionEvent {
  kind: ObstacleEventKind;
  id: string;
  label: string;
  x: number;
  y: number;
  points: number;
  color: string;
  triggersMultiball?: boolean;
  triggersJackpot?: boolean;
}

interface PopBumperRuntime {
  config: PopBumperConfig;
  body: Matter.Body;
  flash: number;
  compression: number;
}

interface SlingshotRuntime {
  config: SlingshotConfig;
  body: Matter.Body;
  flash: number;
}

interface DropTargetRuntime {
  config: DropTargetConfig;
  body: Matter.Body;
  dropped: boolean;
  flash: number;
}

interface StandUpTargetRuntime {
  config: StandUpTargetConfig;
  body: Matter.Body;
  flash: number;
}

interface MovingTargetRuntime {
  config: MovingTargetConfig;
  body: Matter.Body;
  x: number;
  y: number;
  flash: number;
}

interface RampRuntime {
  config: RampConfig;
  railBody: Matter.Body;
  sensorBody: Matter.Body;
  dirX: number;
  dirY: number;
  flash: number;
}

interface SaucerRuntime {
  config: SaucerConfig;
  sensorBody: Matter.Body;
  flash: number;
  capturedBall: Matter.Body | null;
  capturedBallId: number | null;
  releaseAtMs: number;
  cooldownByBall: Map<number, number>;
}

interface JackpotHoleRuntime {
  config: JackpotHoleConfig;
  sensorBody: Matter.Body;
  flash: number;
  cooldownByBall: Map<number, number>;
}

interface FlipperRuntime {
  config: FlipperConfig;
  body: Matter.Body;
  angle: number;
  prevAngle: number;
  angularVelocity: number;
  pressed: boolean;
  flash: number;
}

const CAT_STATIC = 0x0001;
const CAT_PLAYFIELD_BALL = 0x0004;

export class ObstacleSystem {
  private world: Matter.World;
  private popBumpers: PopBumperRuntime[] = [];
  private slingshots: SlingshotRuntime[] = [];
  private dropTargets: DropTargetRuntime[] = [];
  private standUpTargets: StandUpTargetRuntime[] = [];
  private movingTargets: MovingTargetRuntime[] = [];
  private ramps: RampRuntime[] = [];
  private saucers: SaucerRuntime[] = [];
  private jackpotHole: JackpotHoleRuntime | null = null;
  private flippers: FlipperRuntime[] = [];

  private bodyLookup: Map<
    number,
    | { kind: 'bumper'; ref: PopBumperRuntime }
    | { kind: 'slingshot'; ref: SlingshotRuntime }
    | { kind: 'drop_target'; ref: DropTargetRuntime }
    | { kind: 'stand_up_target'; ref: StandUpTargetRuntime }
    | { kind: 'moving_target'; ref: MovingTargetRuntime }
    | { kind: 'ramp_sensor'; ref: RampRuntime }
    | { kind: 'saucer'; ref: SaucerRuntime }
    | { kind: 'jackpot_hole'; ref: JackpotHoleRuntime }
    | { kind: 'flipper'; ref: FlipperRuntime }
  > = new Map();

  private elapsedSec = 0;
  private dropBankResetTimer = 0;
  private rampCooldownByBall: Map<number, number> = new Map();

  constructor(world: Matter.World) {
    this.world = world;
  }

  public clear(): void {
    const allBodies: Matter.Body[] = [
      ...this.popBumpers.map((b) => b.body),
      ...this.slingshots.map((s) => s.body),
      ...this.dropTargets.map((d) => d.body),
      ...this.standUpTargets.map((t) => t.body),
      ...this.movingTargets.map((m) => m.body),
      ...this.ramps.flatMap((r) => [r.railBody, r.sensorBody]),
      ...this.saucers.map((s) => s.sensorBody),
      ...(this.jackpotHole ? [this.jackpotHole.sensorBody] : []),
      ...this.flippers.map((f) => f.body),
    ];
    for (const b of allBodies) {
      Matter.Composite.remove(this.world, b);
    }

    this.popBumpers = [];
    this.slingshots = [];
    this.dropTargets = [];
    this.standUpTargets = [];
    this.movingTargets = [];
    this.ramps = [];
    this.saucers = [];
    this.jackpotHole = null;
    this.flippers = [];
    this.bodyLookup.clear();
    this.elapsedSec = 0;
    this.dropBankResetTimer = 0;
    this.rampCooldownByBall.clear();
  }

  public load(params: {
    popBumpers: PopBumperConfig[];
    slingshots: SlingshotConfig[];
    dropTargets: DropTargetConfig[];
    standUpTargets: StandUpTargetConfig[];
    movingTargets: MovingTargetConfig[];
    ramps: RampConfig[];
    saucers: SaucerConfig[];
    jackpotHole: JackpotHoleConfig;
    flippers: FlipperConfig[];
  }): void {
    this.clear();

    // 1. Pop Bumpers
    for (const cfg of params.popBumpers) {
      const body = Matter.Bodies.circle(cfg.x, cfg.y, cfg.radius, {
        isStatic: true,
        restitution: 1.08,
        friction: 0.01,
        label: `obs_bumper:${cfg.id}`,
      });
      Matter.Composite.add(this.world, body);
      const rt: PopBumperRuntime = { config: cfg, body, flash: 0, compression: 0 };
      this.popBumpers.push(rt);
      this.bodyLookup.set(body.id, { kind: 'bumper', ref: rt });
    }

    // 2. Slingshots
    for (const cfg of params.slingshots) {
      const body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
        isStatic: true,
        angle: cfg.angle,
        restitution: 1.05,
        friction: 0.01,
        label: `obs_slingshot:${cfg.id}`,
      });
      Matter.Composite.add(this.world, body);
      const rt: SlingshotRuntime = { config: cfg, body, flash: 0 };
      this.slingshots.push(rt);
      this.bodyLookup.set(body.id, { kind: 'slingshot', ref: rt });
    }

    // 3. Drop Targets
    for (const cfg of params.dropTargets) {
      const body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
        isStatic: true,
        angle: cfg.angle,
        restitution: 0.72,
        friction: 0.012,
        label: `obs_drop:${cfg.id}`,
        collisionFilter: { category: CAT_STATIC, mask: 0xffff },
      });
      Matter.Composite.add(this.world, body);
      const rt: DropTargetRuntime = { config: cfg, body, dropped: false, flash: 0 };
      this.dropTargets.push(rt);
      this.bodyLookup.set(body.id, { kind: 'drop_target', ref: rt });
    }

    // 4. Stand-up Targets
    for (const cfg of params.standUpTargets) {
      const body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
        isStatic: true,
        angle: cfg.angle,
        restitution: 0.82,
        friction: 0.012,
        label: `obs_standup:${cfg.id}`,
      });
      Matter.Composite.add(this.world, body);
      const rt: StandUpTargetRuntime = { config: cfg, body, flash: 0 };
      this.standUpTargets.push(rt);
      this.bodyLookup.set(body.id, { kind: 'stand_up_target', ref: rt });
    }

    // 5. Moving Targets
    for (const cfg of params.movingTargets) {
      const body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
        isStatic: true,
        restitution: 0.85,
        friction: 0.012,
        label: `obs_moving:${cfg.id}`,
      });
      Matter.Composite.add(this.world, body);
      const rt: MovingTargetRuntime = { config: cfg, body, x: cfg.x, y: cfg.y, flash: 0 };
      this.movingTargets.push(rt);
      this.bodyLookup.set(body.id, { kind: 'moving_target', ref: rt });
    }

    // 6. Ramps (guide rail + directional boost sensor right above it)
    for (const cfg of params.ramps) {
      const dx = cfg.x2 - cfg.x1;
      const dy = cfg.y2 - cfg.y1;
      const len = Math.max(16, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      const cx = (cfg.x1 + cfg.x2) / 2;
      const cy = (cfg.y1 + cfg.y2) / 2;

      const railBody = Matter.Bodies.rectangle(cx, cy + 5, len, 6, {
        isStatic: true,
        angle,
        restitution: 0.45,
        friction: 0.005,
        label: `obs_ramp_rail:${cfg.id}`,
      });
      const sensorBody = Matter.Bodies.rectangle(cx, cy - 3, len * 0.88, 12, {
        isStatic: true,
        isSensor: true,
        angle,
        label: `obs_ramp_sensor:${cfg.id}`,
      });
      Matter.Composite.add(this.world, [railBody, sensorBody]);
      const rt: RampRuntime = {
        config: cfg,
        railBody,
        sensorBody,
        dirX: dx / len,
        dirY: dy / len,
        flash: 0,
      };
      this.ramps.push(rt);
      this.bodyLookup.set(sensorBody.id, { kind: 'ramp_sensor', ref: rt });
    }

    // 7. Saucers
    for (const cfg of params.saucers) {
      const sensorBody = Matter.Bodies.circle(cfg.x, cfg.y, cfg.radius, {
        isStatic: true,
        isSensor: true,
        label: `obs_saucer:${cfg.id}`,
      });
      Matter.Composite.add(this.world, sensorBody);
      const rt: SaucerRuntime = {
        config: cfg,
        sensorBody,
        flash: 0,
        capturedBall: null,
        capturedBallId: null,
        releaseAtMs: 0,
        cooldownByBall: new Map(),
      };
      this.saucers.push(rt);
      this.bodyLookup.set(sensorBody.id, { kind: 'saucer', ref: rt });
    }

    // 8. Jackpot Hole
    if (params.jackpotHole) {
      const jp = params.jackpotHole;
      const sensorBody = Matter.Bodies.circle(jp.x, jp.y, jp.radius, {
        isStatic: true,
        isSensor: true,
        label: `obs_jackpot:${jp.id}`,
      });
      Matter.Composite.add(this.world, sensorBody);
      const rt: JackpotHoleRuntime = {
        config: jp,
        sensorBody,
        flash: 0,
        cooldownByBall: new Map(),
      };
      this.jackpotHole = rt;
      this.bodyLookup.set(sensorBody.id, { kind: 'jackpot_hole', ref: rt });
    }

    // 9. Interactive Lower Flippers (pivoted around cfg.x, cfg.y)
    for (const cfg of params.flippers) {
      const dir = cfg.side === 'left' ? 1 : -1;
      const halfLen = cfg.length / 2;
      const cx = cfg.x + Math.cos(cfg.restAngle) * halfLen * dir;
      const cy = cfg.y + Math.sin(cfg.restAngle) * halfLen * dir;
      const body = Matter.Bodies.rectangle(cx, cy, cfg.length, cfg.thickness, {
        isStatic: true,
        angle: cfg.restAngle,
        restitution: 0.72,
        friction: 0.012,
        label: `obs_flipper:${cfg.id}`,
      });
      Matter.Composite.add(this.world, body);
      const rt: FlipperRuntime = {
        config: cfg,
        body,
        angle: cfg.restAngle,
        prevAngle: cfg.restAngle,
        angularVelocity: 0,
        pressed: false,
        flash: 0,
      };
      this.flippers.push(rt);
      this.bodyLookup.set(body.id, { kind: 'flipper', ref: rt });
    }
  }

  public setFlipperPressed(side: 'left' | 'right', pressed: boolean): boolean {
    let changed = false;
    for (const fl of this.flippers) {
      if (fl.config.side === side && fl.pressed !== pressed) {
        fl.pressed = pressed;
        if (pressed) fl.flash = 1;
        changed = true;
      }
    }
    return changed;
  }

  public getDropTargetCounts(): { remaining: number; total: number } {
    const total = this.dropTargets.length;
    const remaining = this.dropTargets.filter((d) => !d.dropped).length;
    return { remaining, total };
  }

  public releaseBallIfCaptured(ballId: number): void {
    for (const sc of this.saucers) {
      if (sc.capturedBallId === ballId) {
        sc.capturedBall = null;
        sc.capturedBallId = null;
      }
    }
  }

  public isBallCaptured(ballId: number): boolean {
    for (const sc of this.saucers) {
      if (sc.capturedBallId === ballId) return true;
    }
    return false;
  }

  /**
   * Pin placement clearance guard so pins NEVER spawn overlapping any obstacle or flipper sweep.
   */
  public overlapsEnvelope(x: number, y: number, padding: number): boolean {
    for (const pb of this.popBumpers) {
      if (Math.hypot(x - pb.config.x, y - pb.config.y) < pb.config.radius + padding + 14) {
        return true;
      }
    }
    for (const sl of this.slingshots) {
      if (Math.hypot(x - sl.config.x, y - sl.config.y) < sl.config.width / 2 + padding + 12) {
        return true;
      }
    }
    for (const dt of this.dropTargets) {
      if (Math.hypot(x - dt.config.x, y - dt.config.y) < Math.max(dt.config.width, dt.config.height) / 2 + padding + 12) {
        return true;
      }
    }
    for (const st of this.standUpTargets) {
      if (Math.hypot(x - st.config.x, y - st.config.y) < Math.max(st.config.width, st.config.height) / 2 + padding + 12) {
        return true;
      }
    }
    for (const mt of this.movingTargets) {
      const halfW = mt.config.width / 2 + (mt.config.axis === 'x' ? mt.config.range : 0) + padding + 10;
      const halfH = mt.config.height / 2 + (mt.config.axis === 'y' ? mt.config.range : 0) + padding + 10;
      if (Math.abs(x - mt.config.x) < halfW && Math.abs(y - mt.config.y) < halfH) {
        return true;
      }
    }
    for (const r of this.ramps) {
      const dx = r.config.x2 - r.config.x1;
      const dy = r.config.y2 - r.config.y1;
      const lenSq = dx * dx + dy * dy;
      const t = lenSq > 0.001 ? Math.max(0, Math.min(1, ((x - r.config.x1) * dx + (y - r.config.y1) * dy) / lenSq)) : 0;
      const d = Math.hypot(x - (r.config.x1 + t * dx), y - (r.config.y1 + t * dy));
      if (d < padding + 20) return true;
    }
    for (const sc of this.saucers) {
      if (Math.hypot(x - sc.config.x, y - sc.config.y) < sc.config.radius + padding + 16) {
        return true;
      }
    }
    if (this.jackpotHole) {
      const jp = this.jackpotHole.config;
      if (Math.hypot(x - jp.x, y - jp.y) < jp.radius + padding + 16) return true;
    }
    for (const fl of this.flippers) {
      if (Math.hypot(x - fl.config.x, y - fl.config.y) < fl.config.length + padding + 12) {
        return true;
      }
    }
    return false;
  }

  public handleCollision(
    otherBody: Matter.Body,
    ballBody: Matter.Body,
    ballId: number,
    nowMs: number
  ): ObstacleCollisionEvent | null {
    const entry = this.bodyLookup.get(otherBody.id);
    if (!entry) return null;

    if (entry.kind === 'bumper') {
      const pb = entry.ref;
      pb.flash = 1;
      pb.compression = 1;
      const dx = ballBody.position.x - pb.config.x;
      const dy = ballBody.position.y - pb.config.y;
      const dist = Math.max(5, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;
      Matter.Body.setVelocity(ballBody, {
        x: ballBody.velocity.x * 0.28 + nx * pb.config.kickForce,
        y: ballBody.velocity.y * 0.28 + ny * pb.config.kickForce - 1.5,
      });
      return {
        kind: 'bumper',
        id: pb.config.id,
        label: pb.config.label,
        x: pb.config.x,
        y: pb.config.y,
        points: pb.config.points,
        color: pb.config.color,
      };
    }

    if (entry.kind === 'slingshot') {
      const sl = entry.ref;
      sl.flash = 1;
      const normalX = Math.sin(sl.config.angle);
      const normalY = -Math.cos(sl.config.angle);
      const sign = normalY <= 0 ? 1 : -1;
      Matter.Body.setVelocity(ballBody, {
        x: ballBody.velocity.x * 0.35 + normalX * sign * sl.config.kickForce,
        y: Math.min(-4.2, normalY * sign * sl.config.kickForce),
      });
      return {
        kind: 'slingshot',
        id: sl.config.id,
        label: sl.config.label,
        x: sl.config.x,
        y: sl.config.y,
        points: sl.config.points,
        color: sl.config.color,
      };
    }

    if (entry.kind === 'drop_target') {
      const dt = entry.ref;
      if (dt.dropped) return null;
      dt.dropped = true;
      dt.flash = 1;
      dt.body.collisionFilter.mask = 0; // Collapse target cleanly so balls pass right through!

      const allDropped = this.dropTargets.length > 0 && this.dropTargets.every((t) => t.dropped);
      if (allDropped) {
        this.dropBankResetTimer = 1.25;
        return {
          kind: 'drop_bank_clear',
          id: dt.config.id,
          label: 'เคลียร์เป้ายุบตัวครบชุด!',
          x: dt.config.x,
          y: dt.config.y,
          points: dt.config.points + 250,
          color: '#fbbf24',
          triggersMultiball: true,
          triggersJackpot: true,
        };
      }
      return {
        kind: 'drop_target',
        id: dt.config.id,
        label: dt.config.label,
        x: dt.config.x,
        y: dt.config.y,
        points: dt.config.points,
        color: dt.config.color,
      };
    }

    if (entry.kind === 'stand_up_target') {
      const st = entry.ref;
      st.flash = 1;
      return {
        kind: 'stand_up_target',
        id: st.config.id,
        label: st.config.label,
        x: st.config.x,
        y: st.config.y,
        points: st.config.points,
        color: st.config.color,
      };
    }

    if (entry.kind === 'moving_target') {
      const mt = entry.ref;
      mt.flash = 1;
      return {
        kind: 'moving_target',
        id: mt.config.id,
        label: mt.config.label,
        x: mt.x,
        y: mt.y,
        points: mt.config.points,
        color: mt.config.color,
      };
    }

    if (entry.kind === 'ramp_sensor') {
      const r = entry.ref;
      const lastBoost = this.rampCooldownByBall.get(ballId) ?? 0;
      if (nowMs - lastBoost < 420) return null;
      this.rampCooldownByBall.set(ballId, nowMs);
      r.flash = 1;
      Matter.Body.setVelocity(ballBody, {
        x: ballBody.velocity.x * 0.45 + r.dirX * r.config.boostForce,
        y: ballBody.velocity.y * 0.45 + r.dirY * r.config.boostForce - 1.2,
      });
      return {
        kind: 'ramp',
        id: r.config.id,
        label: r.config.label,
        x: (r.config.x1 + r.config.x2) / 2,
        y: (r.config.y1 + r.config.y2) / 2,
        points: 20,
        color: r.config.color,
      };
    }

    if (entry.kind === 'saucer') {
      const sc = entry.ref;
      const cd = sc.cooldownByBall.get(ballId) ?? 0;
      if (nowMs < cd || sc.capturedBall !== null) return null;
      sc.flash = 1;
      sc.capturedBall = ballBody;
      sc.capturedBallId = ballId;
      sc.releaseAtMs = nowMs + sc.config.holdMs;
      sc.cooldownByBall.set(ballId, nowMs + sc.config.holdMs + 950);
      Matter.Body.setPosition(ballBody, { x: sc.config.x, y: sc.config.y });
      Matter.Body.setVelocity(ballBody, { x: 0, y: 0 });
      return {
        kind: 'saucer',
        id: sc.config.id,
        label: sc.config.label,
        x: sc.config.x,
        y: sc.config.y,
        points: sc.config.points,
        color: sc.config.color,
        triggersMultiball: sc.config.triggersMultiball,
      };
    }

    if (entry.kind === 'jackpot_hole') {
      const jp = entry.ref;
      const cd = jp.cooldownByBall.get(ballId) ?? 0;
      if (nowMs < cd) return null;
      jp.flash = 1;
      jp.cooldownByBall.set(ballId, nowMs + 1150);
      const kickX = (Math.random() - 0.5) * 6.5;
      Matter.Body.setVelocity(ballBody, { x: kickX, y: -9.6 });
      return {
        kind: 'jackpot_hole',
        id: jp.config.id,
        label: jp.config.label,
        x: jp.config.x,
        y: jp.config.y,
        points: jp.config.points,
        color: jp.config.color,
        triggersJackpot: true,
      };
    }

    if (entry.kind === 'flipper') {
      const fl = entry.ref;
      fl.flash = 0.8;
      // Apply real energetic upward flip impulse when flipper is swinging upward or pressed!
      if (fl.pressed || Math.abs(fl.angularVelocity) > 0.03) {
        const dir = fl.config.side === 'left' ? 1 : -1;
        const leverArm = Math.max(
          0.35,
          Math.min(1.1, Math.hypot(ballBody.position.x - fl.config.x, ballBody.position.y - fl.config.y) / fl.config.length)
        );
        Matter.Body.setVelocity(ballBody, {
          x: ballBody.velocity.x * 0.35 + dir * (3.2 + leverArm * 4.4),
          y: -(10.8 + leverArm * 4.6),
        });
      }
      return {
        kind: 'flipper',
        id: fl.config.id,
        label: fl.config.side === 'left' ? 'ฟลิปเปอร์ซ้าย' : 'ฟลิปเปอร์ขวา',
        x: ballBody.position.x,
        y: ballBody.position.y,
        points: 0,
        color: fl.config.color,
      };
    }

    return null;
  }

  public step(dtSec: number, nowMs: number, activeBallBodies: Matter.Body[]): void {
    this.elapsedSec += dtSec;

    // 1. Decay visual flashes & compression
    for (const pb of this.popBumpers) {
      if (pb.flash > 0) pb.flash = Math.max(0, pb.flash - dtSec * 4.2);
      if (pb.compression > 0) pb.compression = Math.max(0, pb.compression - dtSec * 5.8);
    }
    for (const sl of this.slingshots) {
      if (sl.flash > 0) sl.flash = Math.max(0, sl.flash - dtSec * 4.5);
    }
    for (const dt of this.dropTargets) {
      if (dt.flash > 0) dt.flash = Math.max(0, dt.flash - dtSec * 3.8);
    }
    for (const st of this.standUpTargets) {
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dtSec * 4.2);
    }
    for (const r of this.ramps) {
      if (r.flash > 0) r.flash = Math.max(0, r.flash - dtSec * 3.4);
    }
    if (this.jackpotHole && this.jackpotHole.flash > 0) {
      this.jackpotHole.flash = Math.max(0, this.jackpotHole.flash - dtSec * 2.4);
    }

    // 2. Drop Target Bank Auto-Reset after full bank clear
    if (this.dropBankResetTimer > 0) {
      this.dropBankResetTimer -= dtSec;
      if (this.dropBankResetTimer <= 0) {
        this.dropBankResetTimer = 0;
        for (const dt of this.dropTargets) {
          dt.dropped = false;
          dt.flash = 0.85;
          dt.body.collisionFilter.mask = CAT_STATIC | CAT_PLAYFIELD_BALL | 0xffff;
        }
      }
    }

    // 3. Moving Targets kinematic update
    for (const mt of this.movingTargets) {
      if (mt.flash > 0) mt.flash = Math.max(0, mt.flash - dtSec * 4.0);
      const offset = Math.sin(this.elapsedSec * mt.config.speed + mt.config.phase) * mt.config.range;
      mt.x = mt.config.axis === 'x' ? mt.config.x + offset : mt.config.x;
      mt.y = mt.config.axis === 'y' ? mt.config.y + offset : mt.config.y;
      Matter.Body.setPosition(mt.body, { x: mt.x, y: mt.y });
    }

    // 4. Saucer hold-and-eject controller (guaranteed clean release — zero stuck balls)
    for (const sc of this.saucers) {
      if (sc.flash > 0) sc.flash = Math.max(0, sc.flash - dtSec * 2.5);
      if (sc.capturedBall) {
        if (!activeBallBodies.includes(sc.capturedBall)) {
          sc.capturedBall = null;
          sc.capturedBallId = null;
          continue;
        }
        if (nowMs < sc.releaseAtMs) {
          Matter.Body.setPosition(sc.capturedBall, { x: sc.config.x, y: sc.config.y });
          Matter.Body.setVelocity(sc.capturedBall, { x: 0, y: 0 });
        } else {
          const jitterX = (Math.random() - 0.5) * 2.4;
          let ejectVx = sc.config.ejectVx + jitterX;
          let ejectVy = sc.config.ejectVy;
          const ejectMag = Math.hypot(ejectVx, ejectVy);
          if (ejectMag < 6.5) {
            const scale = 6.5 / Math.max(0.1, ejectMag);
            ejectVx *= scale;
            ejectVy = ejectMag < 0.1 ? -6.5 : ejectVy * scale;
          }
          const dirLen = Math.max(1, Math.hypot(ejectVx, ejectVy));
          Matter.Body.setPosition(sc.capturedBall, {
            x: sc.config.x + (ejectVx / dirLen) * (sc.config.radius * 0.45),
            y: sc.config.y + (ejectVy / dirLen) * (sc.config.radius * 0.45),
          });
          Matter.Body.setVelocity(sc.capturedBall, {
            x: ejectVx,
            y: ejectVy,
          });
          sc.flash = 1;
          sc.capturedBall = null;
          sc.capturedBallId = null;
        }
      }
    }

    // 5. Interactive Flippers kinematic swing + active ball launch sweep
    for (const fl of this.flippers) {
      fl.prevAngle = fl.angle;
      if (fl.flash > 0) fl.flash = Math.max(0, fl.flash - dtSec * 4.2);

      const target = fl.pressed ? fl.config.activeAngle : fl.config.restAngle;
      const diff = target - fl.angle;
      const maxStep = (fl.pressed ? 16.5 : 10.5) * dtSec;
      const stepAngle = Math.abs(diff) <= maxStep ? diff : Math.sign(diff) * maxStep;
      fl.angle += stepAngle;
      fl.angularVelocity = stepAngle;

      const dir = fl.config.side === 'left' ? 1 : -1;
      const halfLen = fl.config.length / 2;
      const cx = fl.config.x + Math.cos(fl.angle) * halfLen * dir;
      const cy = fl.config.y + Math.sin(fl.angle) * halfLen * dir;
      Matter.Body.setPosition(fl.body, { x: cx, y: cy });
      Matter.Body.setAngle(fl.body, fl.angle);

      // Swept flipper kick for balls resting on or right above the paddle while swinging upward
      if (fl.pressed && Math.abs(stepAngle) > 0.015) {
        for (const ball of activeBallBodies) {
          const bx = ball.position.x;
          const by = ball.position.y;
          const distToCenter = Math.hypot(bx - cx, by - cy);
          if (distToCenter < halfLen + 14 && Math.abs(by - cy) < 20) {
            const lever = Math.max(0.45, Math.min(1.15, Math.hypot(bx - fl.config.x, by - fl.config.y) / fl.config.length));
            Matter.Body.setVelocity(ball, {
              x: ball.velocity.x * 0.35 + dir * (3.0 + lever * 4.2),
              y: -(11.2 + lever * 4.5),
            });
          }
        }
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    interpAlpha: number,
    lightingIntensity: number,
    useShadowGlow = true
  ): void {
    // 1. Ramps (angled neon accelerator tracks with directional chevrons)
    for (const r of this.ramps) {
      const c = r.config;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 5.5;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (8 + r.flash * 14) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1 + 5);
      ctx.lineTo(c.x2, c.y2 + 5);
      ctx.stroke();

      // Speed boost chevrons along ramp
      ctx.shadowBlur = 0;
      const angle = Math.atan2(c.y2 - c.y1, c.x2 - c.x1);
      const steps = 3;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        const px = c.x1 + (c.x2 - c.x1) * t;
        const py = c.y1 + (c.y2 - c.y1) * t - 2;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.strokeStyle = r.flash > 0.1 ? '#ffffff' : c.color;
        ctx.globalAlpha = 0.55 + r.flash * 0.45;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -3.5);
        ctx.lineTo(2, 0);
        ctx.lineTo(-4, 3.5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. Saucers (luminous catch-and-eject energy cups)
    for (const sc of this.saucers) {
      const c = sc.config;
      const r = Math.max(4, c.radius);
      const pulse = 0.72 + 0.28 * Math.sin(this.elapsedSec * 5.2 + c.x * 0.05);
      ctx.save();
      ctx.translate(c.x, c.y);

      ctx.fillStyle = 'rgba(8, 5, 20, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = c.color;
      ctx.lineWidth = sc.capturedBall ? 3.2 : 2.1;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (10 + sc.flash * 16) * pulse * lightingIntensity;
      }
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.rotate(this.elapsedSec * (sc.capturedBall ? 8 : 2.2));
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, r * 0.6), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      if (c.triggersMultiball) {
        ctx.rotate(-this.elapsedSec * (sc.capturedBall ? 8 : 2.2));
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MB', 0, 3);
      }
      ctx.restore();
    }

    // 3. Jackpot Hole
    if (this.jackpotHole) {
      const jp = this.jackpotHole;
      const c = jp.config;
      const r = Math.max(4, c.radius);
      const pulse = 0.7 + 0.3 * Math.sin(this.elapsedSec * 6.0);
      ctx.save();
      ctx.translate(c.x, c.y);

      // Outer radiant ring
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, r + 4 + pulse * 2.5), 0, Math.PI * 2);
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = 0.42 + jp.flash * 0.5;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      grad.addColorStop(0, '#090414');
      grad.addColorStop(0.65, `${c.color}66`);
      grad.addColorStop(1, c.color);
      ctx.fillStyle = grad;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (12 + jp.flash * 18) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('JP', 0, 3);
      ctx.restore();
    }

    // 4. Pop Bumpers
    for (const pb of this.popBumpers) {
      const c = pb.config;
      const scale = 1 - pb.compression * 0.14 + pb.flash * 0.14;
      const r = Math.max(3, c.radius * scale);
      ctx.save();
      ctx.translate(c.x, c.y);

      if (pb.flash > 0.04) {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3, c.radius + 9 * pb.flash), 0, Math.PI * 2);
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = pb.flash * 0.85;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1.5, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, c.color);
      grad.addColorStop(1, '#120826');
      ctx.fillStyle = grad;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (9 + pb.flash * 16) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.5, r * 0.56), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#090514';
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${c.points}`, 0, 3);
      ctx.restore();
    }

    // 5. Slingshots
    for (const sl of this.slingshots) {
      const c = sl.config;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = sl.flash > 0.1 ? '#ffffff' : c.color;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (8 + sl.flash * 14) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Drop Targets (glow bright when upright; flat slot recess when dropped!)
    for (const dt of this.dropTargets) {
      const c = dt.config;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);

      if (dt.dropped) {
        ctx.fillStyle = 'rgba(15, 10, 28, 0.72)';
        ctx.strokeStyle = `${c.color}44`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 3);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = dt.flash > 0.1 ? '#ffffff' : c.color;
        if (useShadowGlow) {
          ctx.shadowColor = c.color;
          ctx.shadowBlur = (7 + dt.flash * 12) * lightingIntensity;
        }
        ctx.beginPath();
        ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 3);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-c.width / 2 + 3, -1, Math.max(4, c.width - 6), 2);
      }
      ctx.restore();
    }

    // 7. Stand-Up Targets
    for (const st of this.standUpTargets) {
      const c = st.config;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = st.flash > 0.1 ? '#ffffff' : c.color;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (7 + st.flash * 12) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 3);
      ctx.fill();
      ctx.restore();
    }

    // 8. Moving Targets
    for (const mt of this.movingTargets) {
      const c = mt.config;
      ctx.save();
      ctx.strokeStyle = `${c.color}38`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (c.axis === 'x') {
        ctx.moveTo(c.x - c.range, c.y);
        ctx.lineTo(c.x + c.range, c.y);
      } else {
        ctx.moveTo(c.x, c.y - c.range);
        ctx.lineTo(c.x, c.y + c.range);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(mt.x, mt.y);
      ctx.fillStyle = mt.flash > 0.1 ? '#ffffff' : c.color;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (9 + mt.flash * 12) * lightingIntensity;
      }
      ctx.beginPath();
      ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 4.5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#090514';
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`+${c.points}`, 0, 3);
      ctx.restore();
    }

    // 9. Interactive Flippers (classic tapered arcade pinball paddles)
    for (const fl of this.flippers) {
      const c = fl.config;
      const drawAngle = fl.prevAngle + (fl.angle - fl.prevAngle) * interpAlpha;
      const dir = c.side === 'left' ? 1 : -1;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(drawAngle);

      const grad = ctx.createLinearGradient(0, -6, c.length * dir, 6);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, c.color);
      grad.addColorStop(1, '#f8fafc');
      ctx.fillStyle = grad;
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (8 + fl.flash * 14) * lightingIntensity;
      }

      ctx.beginPath();
      ctx.roundRect(
        dir > 0 ? -4 : -c.length,
        -c.thickness / 2,
        c.length + 4,
        c.thickness,
        c.thickness / 2
      );
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pivot bolt cap
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0819';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }
  }
}

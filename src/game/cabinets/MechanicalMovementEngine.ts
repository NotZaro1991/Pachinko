import Matter from 'matter-js';
import type {
  MagneticFieldConfig,
  MechanicalObjectConfig,
} from './types';

export type MechanicalRuntimeState =
  | 'IDLE'
  | 'MOVING'
  | 'OPEN'
  | 'CLOSED'
  | 'COMPRESSED'
  | 'RELEASING'
  | 'SAFE_PARKED';

export interface MechanicalRuntimeObject {
  config: MechanicalObjectConfig;
  body: Matter.Body;
  partIds: number[];
  x: number;
  y: number;
  rotation: number;
  vx: number;
  vy: number;
  angularVelocity: number;
  state: MechanicalRuntimeState;
  compression: number; // 0..1 spring compression amount
  flash: number; // 0..1 collision flash
  openRatio: number; // 0..1 for gate_toggle / timed_gate / impact_gate
  impactOpenTimer: number; // seconds remaining open for impact_gate
  trail: Array<{ x: number; y: number }>;
}

export interface MechanicalHitResult {
  mechanism: MechanicalRuntimeObject;
  impulseX: number;
  impulseY: number;
  sparkColor: string;
  energyIntensity: number;
  isSpringOrKicker: boolean;
}

const MAX_SUBSTEP_DISPLACEMENT = 2.1; // Guarantees zero teleportation into 14.8px steel balls at 120Hz

export class MechanicalMovementEngine {
  private world: Matter.World;
  private objects: MechanicalRuntimeObject[] = [];
  private bodyIdToMech: Map<number, MechanicalRuntimeObject> = new Map();
  private magneticFields: MagneticFieldConfig[] = [];
  private elapsedSec = 0;
  private safeParking = false;
  private speedScale = 1;

  constructor(world: Matter.World) {
    this.world = world;
  }

  public clear(): void {
    for (const obj of this.objects) {
      Matter.Composite.remove(this.world, obj.body);
    }
    this.objects = [];
    this.bodyIdToMech.clear();
    this.magneticFields = [];
    this.elapsedSec = 0;
    this.safeParking = false;
  }

  public load(
    mechanisms: MechanicalObjectConfig[],
    magneticFields: MagneticFieldConfig[]
  ): void {
    this.clear();
    this.magneticFields = [...magneticFields];

    for (const cfg of mechanisms) {
      let body: Matter.Body;
      const partIds: number[] = [];

      if (cfg.shape === 'circle') {
        const r = cfg.radius ?? cfg.width / 2;
        body = Matter.Bodies.circle(cfg.x, cfg.y, r, {
          isStatic: true,
          restitution: cfg.restitution,
          friction: 0.012,
          label: `mech:${cfg.id}`,
        });
        partIds.push(body.id);
      } else if (cfg.shape === 'cross') {
        const span = (cfg.radius ?? cfg.width / 2) * 2;
        const thickness = cfg.height;
        const b1 = Matter.Bodies.rectangle(cfg.x, cfg.y, span, thickness, {
          restitution: cfg.restitution,
          friction: 0.01,
          label: `mech:${cfg.id}`,
        });
        const b2 = Matter.Bodies.rectangle(cfg.x, cfg.y, thickness, span, {
          restitution: cfg.restitution,
          friction: 0.01,
          label: `mech:${cfg.id}`,
        });
        body = Matter.Body.create({
          parts: [b1, b2],
          isStatic: true,
          label: `mech:${cfg.id}`,
        });
        Matter.Body.setAngle(body, cfg.baseAngle);
        partIds.push(body.id, b1.id, b2.id);
      } else {
        body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
          isStatic: true,
          angle: cfg.baseAngle,
          restitution: cfg.restitution,
          friction: 0.015,
          label: `mech:${cfg.id}`,
        });
        partIds.push(body.id);
      }

      Matter.Composite.add(this.world, body);
      const runtime: MechanicalRuntimeObject = {
        config: cfg,
        body,
        partIds,
        x: cfg.x,
        y: cfg.y,
        rotation: cfg.baseAngle,
        vx: 0,
        vy: 0,
        angularVelocity: 0,
        state: cfg.activationCondition === 'on_hit' ? 'IDLE' : 'MOVING',
        compression: 0,
        flash: 0,
        openRatio: 0,
        impactOpenTimer: 0,
        trail: [],
      };
      this.objects.push(runtime);
      for (const pid of partIds) {
        this.bodyIdToMech.set(pid, runtime);
      }
    }
  }

  public setSpeedScale(scale: number): void {
    this.speedScale = Math.max(0.45, Math.min(2.2, scale));
  }

  public setSafeParkingMode(park: boolean): void {
    this.safeParking = park;
  }

  public areMechanismsSafe(): boolean {
    if (!this.safeParking) return true;
    for (const obj of this.objects) {
      if (obj.compression > 0.08) return false;
    }
    return true;
  }

  public getObjects(): readonly MechanicalRuntimeObject[] {
    return this.objects;
  }

  public getMagneticFields(): readonly MagneticFieldConfig[] {
    return this.magneticFields;
  }

  /**
   * Used by PachinkoEngine's spatial pin-clearance guard so static pins are NEVER placed
   * inside any moving mechanism's full travel envelope (prevents ball trapping/pinching!).
   */
  public overlapsSweepEnvelope(x: number, y: number, clearancePadding: number): boolean {
    for (const obj of this.objects) {
      const c = obj.config;
      if (
        c.kind === 'horizontal_slide' ||
        c.kind === 'moving_bridge' ||
        c.kind === 'moving_divider' ||
        c.kind === 'gate_toggle' ||
        c.kind === 'timed_gate' ||
        c.kind === 'impact_gate'
      ) {
        const halfW = c.width / 2 + c.movementLimit + clearancePadding;
        const halfH = c.height / 2 + clearancePadding + 10;
        if (Math.abs(x - c.x) < halfW && Math.abs(y - c.y) < halfH) {
          return true;
        }
      } else if (c.kind === 'vertical_slide' || c.kind === 'moving_platform') {
        const halfW = c.width / 2 + clearancePadding + 10;
        const halfH = c.height / 2 + c.movementLimit + clearancePadding;
        if (Math.abs(x - c.x) < halfW && Math.abs(y - c.y) < halfH) {
          return true;
        }
      } else {
        const sweepR =
          (c.radius ?? Math.max(c.width, c.height) / 2) + clearancePadding + 10;
        if (Math.hypot(x - c.x, y - c.y) < sweepR) {
          return true;
        }
      }
    }
    return false;
  }

  public getMechanismByBody(body: Matter.Body): MechanicalRuntimeObject | undefined {
    return (
      this.bodyIdToMech.get(body.id) ??
      (body.parent ? this.bodyIdToMech.get(body.parent.id) : undefined)
    );
  }

  /**
   * Called directly from Matter.js collisionStart when a steel ball strikes a mechanical component.
   * Computes authentic spring release / kicker / rotational energy transfer.
   */
  public handleBallCollision(
    mech: MechanicalRuntimeObject,
    ballBody: Matter.Body
  ): MechanicalHitResult {
    const c = mech.config;
    mech.flash = 1;

    const dx = ballBody.position.x - mech.x;
    const dy = ballBody.position.y - mech.y;
    const dist = Math.max(6, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;

    let impulseX = 0;
    let impulseY = 0;
    let energyIntensity = 0.65;
    let isSpringOrKicker = false;

    if (c.kind === 'spring_bumper') {
      isSpringOrKicker = true;
      mech.compression = 1;
      mech.state = 'COMPRESSED';
      const power = c.kickImpulse ?? 10.2;
      impulseX = nx * power;
      impulseY = ny * power - 1.6;
      energyIntensity = 1;
    } else if (c.kind === 'kicker') {
      isSpringOrKicker = true;
      mech.compression = 1;
      mech.state = 'COMPRESSED';
      const power = c.kickImpulse ?? 9.8;
      // Kick outward along perpendicular normal of angled kicker face (always upward & inward!)
      const kickNx = Math.sin(mech.rotation);
      const kickNy = -Math.cos(mech.rotation);
      const sign = kickNy <= 0 ? 1 : -1;
      impulseX = kickNx * sign * power * 0.9 + nx * 2.2;
      impulseY = Math.min(-3.5, kickNy * sign * power);
      energyIntensity = 0.95;
    } else if (c.kind === 'rotation') {
      const dir = c.speed >= 0 ? 1 : -1;
      const tx = -ny * dir;
      const ty = nx * dir;
      const whip = c.kickImpulse ?? 6.2;
      impulseX = tx * whip + nx * 2.4;
      impulseY = ty * whip + ny * 1.8 - 1.2;
      energyIntensity = 0.82;
    } else if (c.kind === 'impact_gate') {
      mech.impactOpenTimer = 1.9;
      mech.state = 'OPEN';
      const power = c.kickImpulse ?? 5.5;
      impulseX = nx * power + mech.vx * 0.8;
      impulseY = ny * power - 1.4;
      energyIntensity = 0.82;
    } else {
      // Sliding rails, moving platforms, bridges, dividers, pivots, timed gates transfer real kinematic velocity
      impulseX = mech.vx * 1.35 + nx * 1.6;
      impulseY = mech.vy * 1.35 + ny * 1.2 - 0.8;
      energyIntensity = 0.55;
    }

    return {
      mechanism: mech,
      impulseX,
      impulseY,
      sparkColor: c.color,
      energyIntensity,
      isSpringOrKicker,
    };
  }

  /**
   * Synchronized 120Hz kinematic substep update.
   * Updates body positions, rotations, velocities, magnetic field forces, and anti-pinch protection.
   */
  public step(dtSec: number, activeBallBodies: Matter.Body[]): void {
    const effectiveScale = this.safeParking ? 0.25 : this.speedScale;
    this.elapsedSec += dtSec * effectiveScale;

    for (const obj of this.objects) {
      const c = obj.config;
      const prevX = obj.x;
      const prevY = obj.y;
      const prevRot = obj.rotation;

      // Decay flash & spring compression cleanly
      if (obj.flash > 0) {
        obj.flash = Math.max(0, obj.flash - dtSec * 3.6);
      }
      if (obj.compression > 0) {
        obj.compression = Math.max(0, obj.compression - dtSec * 5.2);
        if (obj.compression <= 0.02) {
          obj.compression = 0;
          obj.state = c.activationCondition === 'on_hit' ? 'IDLE' : 'MOVING';
        } else if (obj.compression < 0.65) {
          obj.state = 'RELEASING';
        }
      }

      let targetX = c.x;
      let targetY = c.y;
      let targetRot = c.baseAngle;

      if (
        c.kind === 'horizontal_slide' ||
        c.kind === 'moving_bridge' ||
        c.kind === 'moving_divider'
      ) {
        const offset = Math.sin(this.elapsedSec * c.speed + c.phase) * c.movementLimit;
        targetX = c.x + offset;
        obj.state = this.safeParking ? 'SAFE_PARKED' : 'MOVING';
      } else if (c.kind === 'vertical_slide' || c.kind === 'moving_platform') {
        const offset = Math.sin(this.elapsedSec * c.speed + c.phase) * c.movementLimit;
        targetY = c.y + offset;
        obj.state = this.safeParking ? 'SAFE_PARKED' : 'MOVING';
      } else if (c.kind === 'gate_toggle' || c.kind === 'timed_gate') {
        // Timed smooth open/close cycle (0 = closed, 1 = open shifted outward)
        const wave = 0.5 + 0.5 * Math.sin(this.elapsedSec * c.speed + c.phase);
        const eased = wave * wave * (3 - 2 * wave);
        obj.openRatio = eased;
        const dir = c.x < 260 ? -1 : c.x > 260 ? 1 : 1;
        targetX = c.x + dir * eased * c.movementLimit;
        obj.state = this.safeParking ? 'SAFE_PARKED' : eased > 0.55 ? 'OPEN' : 'CLOSED';
      } else if (c.kind === 'impact_gate') {
        if (obj.impactOpenTimer > 0) {
          obj.impactOpenTimer = Math.max(0, obj.impactOpenTimer - dtSec);
          obj.openRatio = Math.min(1, obj.openRatio + dtSec * 5.2);
        } else {
          obj.openRatio = Math.max(0, obj.openRatio - dtSec * 2.2);
        }
        const dir = c.x < 260 ? -1 : 1;
        targetX = c.x + dir * obj.openRatio * c.movementLimit;
        obj.state = this.safeParking ? 'SAFE_PARKED' : obj.openRatio > 0.45 ? 'OPEN' : 'CLOSED';
      } else if (c.kind === 'rotation') {
        targetRot = c.baseAngle + this.elapsedSec * c.speed + c.phase;
        obj.state = this.safeParking ? 'SAFE_PARKED' : 'MOVING';
      } else if (c.kind === 'pivot') {
        targetRot = c.baseAngle + Math.sin(this.elapsedSec * c.speed + c.phase) * c.movementLimit;
        obj.state = this.safeParking ? 'SAFE_PARKED' : 'MOVING';
      } else if (c.kind === 'kicker' || c.kind === 'spring_bumper') {
        // Spring recoil displacement on hit along normal / radial compression
        if (c.kind === 'kicker' && obj.compression > 0) {
          const recoil = Math.sin(obj.compression * Math.PI) * c.movementLimit * 0.65;
          targetX = c.x - Math.sin(c.baseAngle) * recoil;
          targetY = c.y + Math.cos(c.baseAngle) * recoil;
        }
      }

      // Anti-teleport substep clamp so moving rails/gates never tunnel through steel balls
      const rawDx = targetX - prevX;
      const rawDy = targetY - prevY;
      const stepDist = Math.hypot(rawDx, rawDy);
      if (stepDist > MAX_SUBSTEP_DISPLACEMENT) {
        const ratio = MAX_SUBSTEP_DISPLACEMENT / stepDist;
        targetX = prevX + rawDx * ratio;
        targetY = prevY + rawDy * ratio;
      }

      const dx = targetX - prevX;
      const dy = targetY - prevY;
      const dRot = targetRot - prevRot;

      obj.x = targetX;
      obj.y = targetY;
      obj.rotation = targetRot;
      obj.vx = dx / Math.max(dtSec, 0.001) / 60;
      obj.vy = dy / Math.max(dtSec, 0.001) / 60;
      obj.angularVelocity = dRot;

      Matter.Body.setPosition(obj.body, { x: obj.x, y: obj.y });
      Matter.Body.setAngle(obj.body, obj.rotation);
      Matter.Body.setVelocity(obj.body, { x: obj.vx, y: obj.vy });

      // Anti-pinch protection: if a ball sits directly in the swept path of a sliding mechanism,
      // gently push it clear with realistic surface contact velocity rather than trapping it!
      if (stepDist > 0.05) {
        const padX = c.width / 2 + 12;
        const padY = c.height / 2 + 12;
        for (const ball of activeBallBodies) {
          const bx = ball.position.x;
          const by = ball.position.y;
          if (Math.abs(bx - obj.x) < padX && Math.abs(by - obj.y) < padY) {
            const pushX = bx >= obj.x ? 1.8 : -1.8;
            const pushY = by <= obj.y ? -2.2 : 1.4;
            Matter.Body.setVelocity(ball, {
              x: ball.velocity.x * 0.6 + pushX + obj.vx * 0.6,
              y: ball.velocity.y * 0.6 + pushY + obj.vy * 0.6,
            });
          }
        }
      }

      // Record sliding rail light trail
      if (
        c.kind === 'horizontal_slide' ||
        c.kind === 'vertical_slide' ||
        c.kind === 'moving_bridge' ||
        c.kind === 'moving_platform' ||
        c.kind === 'gate_toggle'
      ) {
        if (Math.hypot(dx, dy) > 0.08) {
          obj.trail.push({ x: obj.x, y: obj.y });
          if (obj.trail.length > 9) {
            obj.trail.shift();
          }
        }
      }
    }

    // Apply real simulated magnetic loop orbital forces (Cabinets 05, 07, 10)
    if (this.magneticFields.length > 0 && activeBallBodies.length > 0) {
      for (const field of this.magneticFields) {
        for (const ball of activeBallBodies) {
          const bx = ball.position.x;
          const by = ball.position.y;
          // Never pull balls inside the left launch chute
          if (bx < 72) continue;
          const dx = field.x - bx;
          const dy = field.y - by;
          const dist = Math.hypot(dx, dy);
          if (dist < field.radius && dist > 12) {
            const nx = dx / dist;
            const ny = dy / dist;
            // Tangential orbital swirl vector
            const tx = -ny * field.direction;
            const ty = nx * field.direction;
            const falloff = 1 - dist / field.radius;
            Matter.Body.applyForce(ball, ball.position, {
              x: (nx * field.pullStrength + tx * field.swirlStrength) * (0.45 + falloff),
              y: (ny * field.pullStrength + ty * field.swirlStrength) * (0.45 + falloff),
            });
          }
        }
      }
    }
  }

  /**
   * Renders magnetic energy rings and all kinematic mechanical components with
   * sliding light trails, rotating energy halos, spring compression glow, and metallic sheen.
   */
  public render(
    ctx: CanvasRenderingContext2D,
    lightingIntensity: number,
    useShadowGlow = true
  ): void {
    // 1. Magnetic Loop Energy Rings (rendered beneath balls & rails)
    for (const field of this.magneticFields) {
      const pulse = 0.72 + 0.28 * Math.sin(this.elapsedSec * 4.5);
      ctx.save();
      ctx.translate(field.x, field.y);

      const fieldGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, field.radius);
      fieldGrad.addColorStop(0, `${field.color}28`);
      fieldGrad.addColorStop(0.65, `${field.color}14`);
      fieldGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fieldGrad;
      ctx.beginPath();
      ctx.arc(0, 0, field.radius, 0, Math.PI * 2);
      ctx.fill();

      // Rotating segmented plasma orbit rings
      ctx.rotate(this.elapsedSec * 1.4 * field.direction);
      ctx.strokeStyle = field.color;
      ctx.globalAlpha = 0.55 * pulse * lightingIntensity;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, field.radius * 0.82, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-this.elapsedSec * 2.6 * field.direction);
      ctx.globalAlpha = 0.4 * pulse * lightingIntensity;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, field.radius * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Kinematic Mechanical Objects
    for (const obj of this.objects) {
      const c = obj.config;

      // Guide track rail slot for sliding mechanisms
      if (
        c.kind === 'horizontal_slide' ||
        c.kind === 'moving_bridge' ||
        c.kind === 'moving_divider' ||
        c.kind === 'gate_toggle' ||
        c.kind === 'timed_gate' ||
        c.kind === 'impact_gate'
      ) {
        ctx.save();
        const isGate =
          c.kind === 'gate_toggle' || c.kind === 'timed_gate' || c.kind === 'impact_gate';
        const spanLeft = isGate
          ? c.x < 260
            ? c.x - c.movementLimit
            : c.x
          : c.x - c.movementLimit;
        const spanRight = isGate
          ? c.x < 260
            ? c.x
            : c.x + c.movementLimit
          : c.x + c.movementLimit;
        ctx.strokeStyle = `${c.color}42`;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(spanLeft, c.y);
        ctx.lineTo(spanRight, c.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (c.kind === 'vertical_slide' || c.kind === 'moving_platform') {
        ctx.save();
        ctx.strokeStyle = `${c.color}42`;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - c.movementLimit);
        ctx.lineTo(c.x, c.y + c.movementLimit);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Sliding rail neon light trails (skip on low-glow mobile to save fill-rate)
      if (useShadowGlow && obj.trail.length > 2) {
        ctx.save();
        for (let i = 0; i < obj.trail.length - 1; i++) {
          const pt = obj.trail[i];
          const ratio = (i + 1) / obj.trail.length;
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(obj.rotation);
          ctx.globalAlpha = ratio * 0.22 * lightingIntensity;
          ctx.fillStyle = c.color;
          ctx.beginPath();
          ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 4);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(obj.x, obj.y);

      if (c.shape === 'circle') {
        // Spring Bumper with real compression ring & luminous recoil halo
        const baseR = c.radius ?? c.width / 2;
        const scale = 1 - obj.compression * 0.16 + obj.flash * 0.12;
        const r = Math.max(2, baseR * scale);

        // Expanding spring compression glow ring
        if (obj.flash > 0.04 || obj.compression > 0.04) {
          ctx.beginPath();
          ctx.arc(
            0,
            0,
            Math.max(2, baseR + 10 * (1 - obj.compression * 0.5) + obj.flash * 8),
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = Math.max(obj.flash, obj.compression) * 0.85;
          ctx.lineWidth = 2.6;
          if (useShadowGlow) {
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 14 * lightingIntensity;
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Outer metallic bumper body
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.42, c.color);
        grad.addColorStop(1, '#120826');
        ctx.fillStyle = grad;
        if (useShadowGlow) {
          ctx.shadowColor = c.color;
          ctx.shadowBlur = (10 + obj.flash * 16) * lightingIntensity;
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp neon rim when shadowBlur is off
        if (!useShadowGlow) {
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Inner spring coil ring
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r * 0.54), 0, Math.PI * 2);
        ctx.stroke();
      } else if (c.shape === 'cross') {
        // Rotating Mechanical Gate with Energy Ring
        const r = Math.max(4, c.radius ?? c.width / 2);
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = (0.36 + obj.flash * 0.55) * lightingIntensity;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.rotate(obj.rotation);
        const barGrad = ctx.createLinearGradient(-r, 0, r, 0);
        barGrad.addColorStop(0, c.color);
        barGrad.addColorStop(0.5, '#f8fafc');
        barGrad.addColorStop(1, c.color);
        ctx.fillStyle = barGrad;
        if (useShadowGlow) {
          ctx.shadowColor = c.color;
          ctx.shadowBlur = (10 + obj.flash * 14) * lightingIntensity;
        }
        ctx.beginPath();
        ctx.roundRect(-r, -c.height / 2, r * 2, c.height, 4);
        ctx.roundRect(-c.height / 2, -r, c.height, r * 2, 4);
        ctx.fill();

        // Center energy hub
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#09090f';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Rectangular Sliding Rail, Moving Bridge, Moving Platform, Gate, Pivot, or Kicker
        ctx.rotate(obj.rotation);

        // Energy halo for rotating rectangular gate or spring-kicker flash
        if (obj.flash > 0.04 || c.kind === 'kicker') {
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = (c.kind === 'kicker' ? 0.42 : 0) + obj.flash * 0.58;
          ctx.lineWidth = 2.2;
          if (useShadowGlow) {
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 12 * lightingIntensity;
          }
          ctx.beginPath();
          ctx.roundRect(
            -c.width / 2 - 2,
            -c.height / 2 - 2,
            c.width + 4,
            c.height + 4,
            5
          );
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        const railGrad = ctx.createLinearGradient(-c.width / 2, -c.height / 2, c.width / 2, c.height / 2);
        railGrad.addColorStop(0, '#f8fafc');
        railGrad.addColorStop(0.25, c.color);
        railGrad.addColorStop(0.75, '#1e1b4b');
        railGrad.addColorStop(1, c.color);

        ctx.fillStyle = railGrad;
        if (useShadowGlow) {
          ctx.shadowColor = c.color;
          ctx.shadowBlur = (8 + obj.flash * 12) * lightingIntensity;
        }
        ctx.beginPath();
        ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 4.5);
        ctx.fill();

        if (!useShadowGlow) {
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Metallic specular reflection highlight along top edge
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(-c.width / 2 + 4, -c.height / 2 + 1.5, Math.max(4, c.width - 8), 2);

        // Pivot / Gate hinge rivet indicator
        if (c.kind === 'pivot' || c.kind === 'rotation') {
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
        } else if (
          c.kind === 'gate_toggle' ||
          c.kind === 'timed_gate' ||
          c.kind === 'impact_gate'
        ) {
          // Open / Closed LED indicator dot
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = obj.state === 'OPEN' ? '#34d399' : '#f43f5e';
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }
}

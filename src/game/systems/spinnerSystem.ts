import Matter from 'matter-js';
import type { SpinnerConfig } from '../cabinets/types';

export interface SpinnerRuntime {
  config: SpinnerConfig;
  body: Matter.Body;
  partIds: number[];
  angle: number;
  prevAngle: number;
  currentAngularSpeed: number;
  impactBoost: number;
  flash: number;
  active: boolean;
}

export interface SpinnerHitResult {
  spinner: SpinnerRuntime;
  impulseX: number;
  impulseY: number;
  points: number;
  color: string;
  intensity: number;
}

export class SpinnerSystem {
  private world: Matter.World;
  private spinners: SpinnerRuntime[] = [];
  private bodyIdMap: Map<number, SpinnerRuntime> = new Map();
  private elapsedSec = 0;
  private speedScale = 1;

  constructor(world: Matter.World) {
    this.world = world;
  }

  public clear(): void {
    for (const sp of this.spinners) {
      Matter.Composite.remove(this.world, sp.body);
    }
    this.spinners = [];
    this.bodyIdMap.clear();
    this.elapsedSec = 0;
  }

  public load(configs: SpinnerConfig[]): void {
    this.clear();

    for (const cfg of configs) {
      const parts: Matter.Body[] = [];
      const partIds: number[] = [];
      const bladeThickness = 6.5;

      if (cfg.bladeCount === 2) {
        const b = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.radius * 2, bladeThickness, {
          restitution: 0.88,
          friction: 0.01,
          label: `spinner:${cfg.id}`,
        });
        parts.push(b);
      } else if (cfg.bladeCount === 3) {
        for (let i = 0; i < 3; i++) {
          const ang = (Math.PI * 2 * i) / 3;
          const halfLen = cfg.radius * 0.52;
          const b = Matter.Bodies.rectangle(
            cfg.x + Math.cos(ang) * halfLen,
            cfg.y + Math.sin(ang) * halfLen,
            cfg.radius * 1.02,
            bladeThickness,
            {
              angle: ang,
              restitution: 0.88,
              friction: 0.01,
              label: `spinner:${cfg.id}`,
            }
          );
          parts.push(b);
        }
      } else {
        const b1 = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.radius * 2, bladeThickness, {
          restitution: 0.88,
          friction: 0.01,
          label: `spinner:${cfg.id}`,
        });
        const b2 = Matter.Bodies.rectangle(cfg.x, cfg.y, bladeThickness, cfg.radius * 2, {
          restitution: 0.88,
          friction: 0.01,
          label: `spinner:${cfg.id}`,
        });
        parts.push(b1, b2);
      }

      const compound = Matter.Body.create({
        parts,
        isStatic: true,
        label: `spinner:${cfg.id}`,
      });
      Matter.Body.setPosition(compound, { x: cfg.x, y: cfg.y });
      Matter.Composite.add(this.world, compound);

      partIds.push(compound.id);
      for (const p of parts) {
        partIds.push(p.id);
      }

      const runtime: SpinnerRuntime = {
        config: cfg,
        body: compound,
        partIds,
        angle: 0,
        prevAngle: 0,
        currentAngularSpeed: cfg.angularSpeed * cfg.direction,
        impactBoost: 0,
        flash: 0,
        active: true,
      };
      this.spinners.push(runtime);
      for (const pid of partIds) {
        this.bodyIdMap.set(pid, runtime);
      }
    }
  }

  public setSpeedScale(scale: number): void {
    this.speedScale = Math.max(0.5, Math.min(2.2, scale));
  }

  public getSpinners(): readonly SpinnerRuntime[] {
    return this.spinners;
  }

  public getSpinnerByBody(body: Matter.Body): SpinnerRuntime | undefined {
    return (
      this.bodyIdMap.get(body.id) ??
      (body.parent ? this.bodyIdMap.get(body.parent.id) : undefined)
    );
  }

  public overlapsEnvelope(x: number, y: number, padding: number): boolean {
    for (const sp of this.spinners) {
      if (Math.hypot(x - sp.config.x, y - sp.config.y) < sp.config.radius + padding + 14) {
        return true;
      }
    }
    return false;
  }

  public handleBallCollision(spinner: SpinnerRuntime, ballBody: Matter.Body): SpinnerHitResult {
    const c = spinner.config;
    spinner.flash = 1;

    if (c.type === 'impact_activated') {
      spinner.impactBoost = 3.2;
    } else {
      spinner.impactBoost = Math.min(1.8, spinner.impactBoost + 0.6);
    }

    const dx = ballBody.position.x - c.x;
    const dy = ballBody.position.y - c.y;
    const dist = Math.max(6, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const dir = spinner.currentAngularSpeed >= 0 ? 1 : -1;
    const tx = -ny * dir;
    const ty = nx * dir;

    const whip = Math.min(12.2, c.impactForce * (1 + spinner.impactBoost * 0.14));
    const impulseX = tx * whip + nx * 2.4;
    const impulseY = ty * whip + ny * 1.8 - 1.4;

    return {
      spinner,
      impulseX,
      impulseY,
      points: 15,
      color: c.color,
      intensity: Math.min(1, whip / 10),
    };
  }

  public step(dtSec: number, feverBoost = 1): void {
    this.elapsedSec += dtSec;

    for (const sp of this.spinners) {
      sp.prevAngle = sp.angle;
      if (sp.flash > 0) {
        sp.flash = Math.max(0, sp.flash - dtSec * 3.8);
      }
      if (sp.impactBoost > 0) {
        sp.impactBoost = Math.max(0, sp.impactBoost - dtSec * 1.35);
      }

      const c = sp.config;
      let speedMult = this.speedScale * feverBoost;
      if (c.type === 'variable_speed') {
        speedMult *= 0.65 + 0.95 * (0.5 + 0.5 * Math.sin(this.elapsedSec * 1.5 + c.x * 0.02));
      } else if (c.type === 'impact_activated') {
        speedMult *= 0.28 + sp.impactBoost;
      } else {
        speedMult *= 1 + sp.impactBoost * 0.25;
      }

      sp.currentAngularSpeed = c.angularSpeed * c.direction * speedMult;
      sp.angle += sp.currentAngularSpeed * dtSec;
      Matter.Body.setAngle(sp.body, sp.angle);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    interpAlpha: number,
    lightingIntensity: number,
    useShadowGlow = true
  ): void {
    for (const sp of this.spinners) {
      const c = sp.config;
      const r = Math.max(8, c.radius);
      const drawAngle = sp.prevAngle + (sp.angle - sp.prevAngle) * interpAlpha;
      const dir = sp.currentAngularSpeed >= 0 ? 1 : -1;

      ctx.save();
      ctx.translate(c.x, c.y);

      // Outer orbit track ring
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = (0.28 + sp.flash * 0.55) * lightingIntensity;
      ctx.lineWidth = c.type === 'impact_activated' && sp.impactBoost > 0.4 ? 2.6 : 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Sweeping motion trail arcs
      if (Math.abs(sp.currentAngularSpeed) > 0.6) {
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.24 + sp.flash * 0.4;
        for (let i = 0; i < c.bladeCount; i++) {
          const a0 = drawAngle + ((Math.PI * 2) / c.bladeCount) * i;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, r - 2), a0 - dir * 0.55, a0, dir < 0);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Impact shock halo
      if (sp.flash > 0.05) {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, r + 9 * sp.flash), 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = sp.flash * 0.85;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Draw blades
      ctx.rotate(drawAngle);
      if (useShadowGlow) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = (9 + sp.flash * 14) * lightingIntensity;
      }

      for (let i = 0; i < c.bladeCount; i++) {
        ctx.save();
        ctx.rotate(((Math.PI * 2) / c.bladeCount) * i);
        const grad = ctx.createLinearGradient(0, 0, r, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, c.color);
        grad.addColorStop(1, '#f8fafc');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(0, -3.4, r, 6.8, 3.2);
        ctx.fill();
        ctx.restore();
      }

      // Center mechanical gear hub
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0819';
      ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = sp.flash > 0.1 || sp.impactBoost > 0.5 ? '#ffffff' : '#fbbf24';
      ctx.fill();

      ctx.restore();
    }
  }
}

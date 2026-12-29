import { useEffect, useRef } from 'react';
import type { GoddessParticleKind, SuperFeverStageId } from './superFeverConfig';

interface SuperFeverVfxCanvasProps {
  stage: SuperFeverStageId;
  activeKinds: GoddessParticleKind[];
  burstSignal: number;
  burstColor: string;
  reducedMotion?: boolean;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  alpha: number;
  twinklePhase: number;
  kind: GoddessParticleKind;
  color: string;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ShockwaveRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const KIND_PALETTE: Record<GoddessParticleKind, string[]> = {
  petal: ['#ff4da6', '#f9a8d4', '#fbcfe8'],
  droplet: ['#38bdf8', '#7dd3fc', '#bae6fd'],
  flame: ['#ff7a18', '#fbbf24', '#fde047'],
  heart: ['#f43f5e', '#fb7185', '#fda4af'],
  star: ['#a855f7', '#d8b4fe', '#fde047'],
};

export function SuperFeverVfxCanvas({
  stage,
  activeKinds,
  burstSignal,
  burstColor,
  reducedMotion = false,
}: SuperFeverVfxCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<SuperFeverStageId>(stage);
  const kindsRef = useRef<GoddessParticleKind[]>(activeKinds);
  const sparksRef = useRef<BurstSpark[]>([]);
  const ringsRef = useRef<ShockwaveRing[]>([]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    kindsRef.current = activeKinds.length > 0 ? activeKinds : ['petal', 'star'];
  }, [activeKinds]);

  // Trigger radial light burst when burstSignal increments
  useEffect(() => {
    if (reducedMotion || burstSignal <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.45;
    const isOverdrive = stageRef.current === 'overdrive';
    const sparkCount = isOverdrive ? 44 : 20;
    const colors = isOverdrive
      ? ['#fde047', '#ff4da6', '#38bdf8', '#ff7a18', '#f43f5e', '#a855f7']
      : [burstColor, '#fde047', '#ffffff'];

    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.25;
      const spd = (isOverdrive ? 3.2 : 1.9) + Math.random() * (isOverdrive ? 5.6 : 3.2);
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * (isOverdrive ? 4.2 : 2.6),
        life: 0,
        maxLife: 34 + Math.random() * 28,
        color: colors[i % colors.length],
      });
    }
    if (sparksRef.current.length > 96) {
      sparksRef.current.splice(0, sparksRef.current.length - 96);
    }

    ringsRef.current.push({
      radius: 24,
      maxRadius: Math.max(220, Math.min(rect.width, rect.height) * (isOverdrive ? 0.72 : 0.44)),
      alpha: isOverdrive ? 0.92 : 0.65,
      color: isOverdrive ? '#fde047' : burstColor,
    });
    if (isOverdrive) {
      ringsRef.current.push({
        radius: 10,
        maxRadius: Math.max(260, Math.min(rect.width, rect.height) * 0.88),
        alpha: 0.78,
        color: '#ff4da6',
      });
    }
  }, [burstSignal, burstColor, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let particles: FloatingParticle[] = [];

    const spawnParticle = (initial = false): FloatingParticle => {
      const pool = kindsRef.current.length > 0 ? kindsRef.current : (['petal', 'star'] as GoddessParticleKind[]);
      const kind = pool[Math.floor(Math.random() * pool.length)];
      const colors = KIND_PALETTE[kind];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const isRising = kind === 'flame' || kind === 'heart';
      return {
        x: Math.random() * Math.max(100, width),
        y: initial
          ? Math.random() * Math.max(100, height)
          : isRising
            ? height + 16
            : -16,
        vx: (Math.random() - 0.5) * (kind === 'petal' ? 0.85 : 0.45),
        vy: isRising
          ? -(0.45 + Math.random() * 0.85)
          : kind === 'star'
            ? (Math.random() - 0.5) * 0.32
            : 0.42 + Math.random() * 0.8,
        size: kind === 'petal' ? 4.8 + Math.random() * 4.2 : 2.6 + Math.random() * 3.4,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 0.035,
        alpha: 0.35 + Math.random() * 0.55,
        twinklePhase: Math.random() * Math.PI * 2,
        kind,
        color,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 24 : 46;
      if (particles.length < targetCount) {
        while (particles.length < targetCount) {
          particles.push(spawnParticle(true));
        }
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawParticle = (p: FloatingParticle, time: number) => {
      const boost = stageRef.current === 'overdrive' ? 1.25 : stageRef.current === 'super_fever' ? 1.05 : 0.85;
      const alpha = Math.min(1, p.alpha * (0.62 + 0.38 * Math.sin(time * 0.003 + p.twinklePhase)) * boost);
      const sz = Math.max(1, p.size);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.max(0.05, alpha);
      ctx.fillStyle = p.color;

      if (p.kind === 'petal') {
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.9, -sz * 0.2, 0, sz);
        ctx.quadraticCurveTo(-sz * 0.9, -sz * 0.2, 0, -sz);
        ctx.fill();
      } else if (p.kind === 'heart') {
        const s = sz * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.9, -s * 1.6, 0, -s * 0.5);
        ctx.bezierCurveTo(s * 0.9, -s * 1.6, s * 1.6, -s * 0.2, 0, s);
        ctx.fill();
      } else if (p.kind === 'droplet') {
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.8, sz * 0.25, 0, sz * 0.85);
        ctx.quadraticCurveTo(-sz * 0.8, sz * 0.25, 0, -sz);
        ctx.fill();
      } else if (p.kind === 'flame') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.8, sz * 0.65), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 4-point star sparkle
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.2);
        ctx.lineTo(sz * 0.28, -sz * 0.28);
        ctx.lineTo(sz * 1.2, 0);
        ctx.lineTo(sz * 0.28, sz * 0.28);
        ctx.lineTo(0, sz * 1.2);
        ctx.lineTo(-sz * 0.28, sz * 0.28);
        ctx.lineTo(-sz * 1.2, 0);
        ctx.lineTo(-sz * 0.28, -sz * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const speedMul = stageRef.current === 'overdrive' ? 1.55 : stageRef.current === 'super_fever' ? 1.15 : 0.9;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * speedMul + (p.kind === 'petal' ? Math.sin(now * 0.0018 + p.twinklePhase) * 0.35 : 0);
        p.y += p.vy * speedMul;
        p.angle += p.vAngle;

        if (p.y > height + 24 || p.y < -24 || p.x < -24 || p.x > width + 24) {
          particles[i] = spawnParticle(false);
        }
        drawParticle(particles[i], now);
      }

      // Draw expanding shockwave rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.1 + 5;
        ring.alpha *= 0.92;
        if (ring.alpha < 0.03 || ring.radius >= ring.maxRadius) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ring.alpha;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.45, Math.max(0.5, ring.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw burst sparks
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const s = sparksRef.current[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.95;
        s.vy *= 0.95;
        s.life += 1;
        if (s.life >= s.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        const ratio = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0.05, ratio);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.5, s.size * ratio), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

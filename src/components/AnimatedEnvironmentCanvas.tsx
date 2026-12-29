import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CharacterId,
  EnvironmentWorldId,
  GoddessCharacter,
  QualityPreset,
} from '../types/game';

interface AnimatedEnvironmentCanvasProps {
  world: EnvironmentWorldId;
  character?: GoddessCharacter;
  qualityPreset?: QualityPreset;
  intensity: number;
  reducedMotion: boolean;
  celebrationSignal: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rot: number;
  vrot: number;
  phase: number;
  color: string;
}

type ResolvedTier = 'high' | 'medium' | 'low';

function resolveQualityTier(preset: QualityPreset, reducedMotion: boolean): ResolvedTier {
  if (reducedMotion || preset === 'low') return 'low';
  if (preset === 'high' || preset === 'medium') return preset;
  if (typeof window === 'undefined') return 'medium';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const isSmallScreen = window.innerWidth < 768;
  if (cores <= 2) return 'low';
  if (isSmallScreen || cores <= 4) return 'medium';
  return 'high';
}

function getCharacterParticlePalette(id: CharacterId): string[] {
  switch (id) {
    case 'sakura':
      return ['#f9a8d4', '#f472b6', '#fbcfe8', '#fde68a'];
    case 'mizuki':
      return ['#67e8f9', '#38bdf8', '#bae6fd', '#e0f2fe'];
    case 'akari':
      return ['#fb923c', '#f97316', '#facc15', '#fca5a5'];
    case 'reina':
      return ['#fb7185', '#f43f5e', '#fda4af', '#fbbf24'];
    case 'kaori':
      return ['#d8b4fe', '#c084fc', '#e9d5ff', '#f8fafc'];
    case 'yuki':
      return ['#bae6fd', '#e0f2fe', '#c4b5fd', '#ffffff'];
    case 'mirai':
      return ['#22d3ee', '#e879f9', '#818cf8', '#67e8f9'];
    case 'hinata':
      return ['#fde047', '#fef08a', '#fbbf24', '#ffffff'];
    case 'sora':
      return ['#2dd4bf', '#38bdf8', '#a5f3fc', '#f9a8d4'];
    case 'ayame':
      return ['#fbbf24', '#fde68a', '#f59e0b', '#f472b6'];
  }
}

/**
 * Character-Bound Sanctuary Background + 10-Element GPU-Friendly Canvas Particle System.
 * - Automatically displays each of the 10 characters' unique generated Sanctuary WebP background
 *   with smooth crossfade and dark framing scrim for crisp UI legibility.
 * - Renders matching elemental particle effects (Sakura petals, Crystal water bubbles, Fire embers,
 *   Crimson rose petals, Moonlight motes, Ice crystals, Neon plasma sparks, Divine light motes,
 *   Bioluminescent ocean pearls, Golden night dust).
 * - Respects Auto Quality (HIGH / MEDIUM / LOW), reducedMotion, and tab visibility (`document.hidden`).
 */
export function AnimatedEnvironmentCanvas({
  character,
  qualityPreset = 'auto',
  intensity,
  reducedMotion,
  celebrationSignal,
}: AnimatedEnvironmentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const celebrationBoostRef = useRef(0);

  const charId: CharacterId = character?.id ?? 'sakura';
  const bgPath = character?.backgroundPath ?? '/assets/backgrounds/bg_sakura.webp';
  const fallbackGradient =
    character?.backgroundFallbackGradient ??
    'radial-gradient(circle at 30% 25%, #3b1348 0%, #140824 55%, #07030f 100%)';

  const resolvedTier = useMemo(
    () => resolveQualityTier(qualityPreset, reducedMotion),
    [qualityPreset, reducedMotion]
  );

  // Reset fallback flag when switching character background
  useEffect(() => {
    setImgFailed(false);
  }, [bgPath]);

  // Brief elemental surge whenever celebrationSignal increments
  useEffect(() => {
    if (celebrationSignal > 0) {
      celebrationBoostRef.current = 1.0;
    }
  }, [celebrationSignal]);

  // Lightweight Character-Specific Elemental Particle Overlay (0 RAF cost on LOW quality!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || resolvedTier === 'low') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, resolvedTier === 'high' ? 1.5 : 1.15);
    const particleCount = resolvedTier === 'high' ? 42 : 22;
    const palette = getCharacterParticlePalette(charId);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isRising = charId === 'akari' || charId === 'mizuki' || charId === 'sora' || charId === 'hinata';
    const isOrbital = charId === 'mirai' || charId === 'ayame';

    const makeParticle = (randomY: boolean): AmbientParticle => {
      const sizeBase =
        charId === 'sakura' || charId === 'reina'
          ? 4.5 + Math.random() * 5.5
          : charId === 'yuki'
            ? 3.5 + Math.random() * 4.5
            : 2.2 + Math.random() * 3.8;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : isRising ? height + 16 : -16,
        vx: (Math.random() - 0.5) * (isOrbital ? 28 : 18),
        vy: isRising
          ? -(16 + Math.random() * 26)
          : isOrbital
            ? (Math.random() - 0.5) * 18
            : 14 + Math.random() * 24,
        size: sizeBase,
        alpha: 0.24 + Math.random() * 0.48,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    };

    const particles: AmbientParticle[] = Array.from({ length: particleCount }, () =>
      makeParticle(true)
    );

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (celebrationBoostRef.current > 0) {
        celebrationBoostRef.current = Math.max(0, celebrationBoostRef.current - dt * 0.45);
      }
      const speedMult = 1 + celebrationBoostRef.current * 1.35;
      const alphaScale = Math.min(1, Math.max(0.35, intensity)) * (1 + celebrationBoostRef.current * 0.35);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += dt * 1.6;
        p.rot += p.vrot * dt * speedMult;
        p.x += (p.vx + Math.sin(p.phase) * 12) * dt * speedMult;
        p.y += p.vy * dt * speedMult;

        if (p.x < -24) p.x = width + 24;
        if (p.x > width + 24) p.x = -24;
        if (isRising && p.y < -24) {
          p.y = height + 20;
          p.x = Math.random() * width;
        } else if (!isRising && !isOrbital && p.y > height + 24) {
          p.y = -20;
          p.x = Math.random() * width;
        } else if (isOrbital) {
          if (p.y < -24) p.y = height + 20;
          if (p.y > height + 24) p.y = -20;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(p.phase * 1.8);
        ctx.save();
        ctx.globalAlpha = Math.min(0.88, p.alpha * twinkle * alphaScale);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (charId === 'sakura' || charId === 'reina') {
          // Drifting Sakura / Crimson Rose Petals
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (charId === 'yuki' || charId === 'mirai') {
          // Faceted Ice Crystal / Neon Plasma Diamond
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.68, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.68, 0);
          ctx.closePath();
          ctx.fill();
        } else if (charId === 'mizuki' || charId === 'sora') {
          // Translucent Aquatic Bubble / Bioluminescent Pearl
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha *= 0.35;
          ctx.fill();
        } else if (charId === 'hinata' || charId === 'ayame' || charId === 'kaori') {
          // 4-Point Celestial / Moonlight / Golden Night Sparkle
          const r = p.size * 1.15;
          const inner = r * 0.28;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(inner, -inner);
          ctx.lineTo(r, 0);
          ctx.lineTo(inner, inner);
          ctx.lineTo(0, r);
          ctx.lineTo(-inner, inner);
          ctx.lineTo(-r, 0);
          ctx.lineTo(-inner, -inner);
          ctx.closePath();
          ctx.fill();
        } else {
          // Rising Eternal Flame Embers (Akari)
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [charId, resolvedTier, intensity]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ background: fallbackGradient }}
    >
      {/* Unique Character Sanctuary Background Image (Lazy loaded, smooth crossfade) */}
      {!imgFailed && (
        <img
          key={bgPath}
          src={bgPath}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-opacity duration-700"
          style={{
            opacity: resolvedTier === 'low' ? 0.52 : Math.min(0.84, 0.56 + intensity * 0.26),
          }}
        />
      )}

      {/* Atmospheric Dark Gradient Scrim for Crisp Foreground UI Legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(7, 4, 16, 0.42) 0%, rgba(5, 3, 12, 0.72) 100%)',
        }}
      />

      {/* Character-Matched Elemental Particle Canvas (Skipped cleanly on LOW quality) */}
      {resolvedTier !== 'low' && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}

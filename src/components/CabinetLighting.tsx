import React from 'react';
import type { NeonPaletteDef } from '../data/cabinetCustomization';
import { AnimatedEnvironmentCanvas } from './AnimatedEnvironmentCanvas';
import type { EnvironmentWorldId, GoddessCharacter, LightingMode } from '../types/game';

interface CabinetLightingProps {
  mode: LightingMode;
  world: EnvironmentWorldId;
  character: GoddessCharacter;
  neonPalette: NeonPaletteDef;
  intensity: number;
  reducedMotion: boolean;
  celebrationSignal: number;
  children: React.ReactNode;
}

export function CabinetLighting({
  mode,
  world,
  character,
  neonPalette,
  intensity,
  reducedMotion,
  celebrationSignal,
  children,
}: CabinetLightingProps) {
  const getHorizontalGradient = (): string => {
    switch (mode) {
      case 'idle':
      case 'normal':
        return neonPalette.horizontalGradient;
      case 'character':
        return `linear-gradient(90deg, ${character.primaryColor}, ${neonPalette.secondary}, ${character.secondaryColor}, #ffffff, ${character.primaryColor})`;
      case 'bonus':
        return 'linear-gradient(90deg, #f59e0b, #fef08a, #ff2e97, #fbbf24, #f59e0b)';
      case 'fever':
        return `linear-gradient(90deg, ${neonPalette.primary}, #ffffff, ${neonPalette.secondary}, #38bdf8, ${neonPalette.primary})`;
      case 'super_fever':
        return 'linear-gradient(90deg, #fbbf24, #ff2e97, #c084fc, #00f0ff, #34d399, #fbbf24)';
      case 'error':
        return 'linear-gradient(90deg, #dc2626, #f59e0b, #ef4444, #b91c1c)';
    }
  };

  const getVerticalGradient = (): string => {
    switch (mode) {
      case 'idle':
      case 'normal':
        return neonPalette.verticalGradient;
      case 'character':
        return `linear-gradient(180deg, ${character.primaryColor}, ${neonPalette.secondary}, ${character.secondaryColor}, ${character.primaryColor})`;
      case 'bonus':
        return 'linear-gradient(180deg, #f59e0b, #fef08a, #ff2e97, #f59e0b)';
      case 'fever':
        return `linear-gradient(180deg, ${neonPalette.primary}, #ffffff, ${neonPalette.secondary}, ${neonPalette.tertiary})`;
      case 'super_fever':
        return 'linear-gradient(180deg, #fbbf24, #ff2e97, #c084fc, #00f0ff, #fbbf24)';
      case 'error':
        return 'linear-gradient(180deg, #dc2626, #f59e0b, #dc2626)';
    }
  };

  const isFast =
    mode === 'bonus' || mode === 'fever' || mode === 'super_fever' || mode === 'error';
  // Static on mobile (<768px via @media query in index.css); animated on tablet & desktop (md+)
  const hAnimClass = reducedMotion
    ? ''
    : isFast
      ? 'animate-rgb-flow-fast'
      : 'animate-rgb-flow';
  const vAnimClass = reducedMotion
    ? ''
    : isFast
      ? 'animate-rgb-vertical-fast'
      : 'animate-rgb-vertical';

  const opacity = Math.min(1, Math.max(0.28, intensity * (mode === 'idle' ? 0.82 : 1)));

  const glowColor =
    mode === 'bonus' || mode === 'super_fever'
      ? 'rgba(251,191,36,0.92)'
      : mode === 'fever'
        ? neonPalette.glowRgba
        : mode === 'error'
          ? 'rgba(239,68,68,0.8)'
          : neonPalette.glowRgba;

  const secondaryGlow =
    mode === 'super_fever'
      ? 'rgba(0, 240, 255, 0.88)'
      : mode === 'bonus'
        ? 'rgba(255, 46, 151, 0.85)'
        : neonPalette.secondaryGlowRgba;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#04060d]">
      {/* Real-time 2.5D / 3D Animated Environment Canvas (5 Living Worlds) */}
      <AnimatedEnvironmentCanvas
        world={world}
        intensity={intensity}
        reducedMotion={reducedMotion}
        celebrationSignal={celebrationSignal}
      />

      {/* Atmospheric Dual-Tone Neon Corner Stage Spotlights (Desktop GPU only — skipped on mobile for 60fps) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -left-24 -top-24 z-[3] hidden h-[420px] w-[420px] rounded-full blur-[110px] md:block ${
          reducedMotion ? '' : 'animate-neon-breathe'
        }`}
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 72%)`,
          opacity: Math.min(0.42, 0.22 * intensity),
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -right-24 top-12 z-[3] hidden h-[440px] w-[440px] rounded-full blur-[115px] md:block ${
          reducedMotion ? '' : 'animate-neon-breathe'
        }`}
        style={{
          background: `radial-gradient(circle, ${secondaryGlow} 0%, transparent 72%)`,
          opacity: Math.min(0.4, 0.2 * intensity),
          animationDelay: '1.6s',
        }}
      />

      {/* Zone 1: Top Marquee Dual-Core Neon Tube Strip (Static on mobile, animated on md+) */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-0 z-40 h-[5px] ${hAnimClass} ${
          mode === 'bonus' && !reducedMotion ? 'animate-fever-pulse' : ''
        }`}
        style={{
          backgroundImage: getHorizontalGradient(),
          opacity,
          boxShadow: `0 0 ${14 * intensity}px #ffffff, 0 0 ${26 * intensity}px ${glowColor}, 0 0 ${44 * intensity}px ${secondaryGlow}`,
        }}
      />

      {/* Zone 2: Left Cabinet Border Neon Glass Pillar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-y-0 left-0 z-30 hidden w-[6px] md:block ${vAnimClass}`}
        style={{
          backgroundImage: getVerticalGradient(),
          opacity: opacity * 0.96,
          boxShadow: `0 0 ${12 * intensity}px rgba(255,255,255,0.65), 0 0 ${26 * intensity}px ${glowColor}, 0 0 ${48 * intensity}px ${secondaryGlow}`,
        }}
      />

      {/* Zone 3: Right Cabinet Border Neon Glass Pillar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-y-0 right-0 z-30 hidden w-[6px] md:block ${vAnimClass}`}
        style={{
          backgroundImage: getVerticalGradient(),
          opacity: opacity * 0.96,
          boxShadow: `0 0 ${12 * intensity}px rgba(255,255,255,0.65), 0 0 ${26 * intensity}px ${secondaryGlow}, 0 0 ${48 * intensity}px ${glowColor}`,
        }}
      />

      {/* Zone 4: Subtle Vignette Contrast Scrim (preserves legibility while showcasing the 3D animated world) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2]"
        style={{
          background:
            world === 'aquarium'
              ? 'radial-gradient(circle at 50% 42%, rgba(4,12,28,0.06) 0%, rgba(3,8,22,0.34) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(5,6,12,0.18) 0%, rgba(4,6,13,0.48) 100%)',
        }}
      />

      {/* Main Cabinet Content */}
      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>

      {/* Zone 5: Bottom Cabinet Neon Tube Trim */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[5px] ${hAnimClass}`}
        style={{
          backgroundImage: getHorizontalGradient(),
          opacity: opacity * 0.96,
          boxShadow: `0 0 ${12 * intensity}px rgba(255,255,255,0.55), 0 0 ${24 * intensity}px ${glowColor}, 0 0 ${40 * intensity}px ${secondaryGlow}`,
        }}
      />
    </div>
  );
}

import React from 'react';
import type { NeonPaletteDef } from '../data/cabinetCustomization';
import { AnimatedEnvironmentCanvas } from './AnimatedEnvironmentCanvas';
import type { PerformanceSnapshot } from '../backgrounds/types';
import type { EnvironmentWorldId, GoddessCharacter, LightingMode, QualityPreset } from '../types/game';

interface CabinetLightingProps {
  mode: LightingMode;
  world: EnvironmentWorldId;
  previewWorld?: EnvironmentWorldId | null;
  character: GoddessCharacter;
  qualityPreset?: QualityPreset;
  neonPalette: NeonPaletteDef;
  intensity: number;
  reducedMotion: boolean;
  celebrationSignal: number;
  onBackgroundPerformanceUpdate?: (snapshot: PerformanceSnapshot) => void;
  children: React.ReactNode;
}

/**
 * Refined, Eye-Friendly Cabinet Lighting Frame:
 * Uses velvet-toned soft neon glow with controlled opacity and no harsh pure-white glare
 * so players can enjoy extended sessions comfortably.
 */
export function CabinetLighting({
  mode,
  world,
  previewWorld = null,
  character,
  qualityPreset = 'auto',
  neonPalette,
  intensity,
  reducedMotion,
  celebrationSignal,
  onBackgroundPerformanceUpdate,
  children,
}: CabinetLightingProps) {
  const effectiveWorld = previewWorld ?? world;
  const getHorizontalGradient = (): string => {
    switch (mode) {
      case 'idle':
      case 'normal':
        return neonPalette.horizontalGradient;
      case 'character':
        return `linear-gradient(90deg, ${character.primaryColor}, ${neonPalette.secondary}, ${character.secondaryColor}, ${character.primaryColor})`;
      case 'bonus':
        return 'linear-gradient(90deg, #d99b38, #edd88a, #d85a98, #d99b38)';
      case 'fever':
        return `linear-gradient(90deg, ${neonPalette.primary}, ${neonPalette.secondary}, #4aaed8, ${neonPalette.primary})`;
      case 'super_fever':
        return 'linear-gradient(90deg, #e0ac42, #d85a98, #a874dc, #46b6d8, #42b890, #e0ac42)';
      case 'error':
        return 'linear-gradient(90deg, #b91c1c, #d97706, #dc2626, #991b1b)';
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
        return 'linear-gradient(180deg, #d99b38, #edd88a, #d85a98, #d99b38)';
      case 'fever':
        return `linear-gradient(180deg, ${neonPalette.primary}, ${neonPalette.secondary}, ${neonPalette.tertiary})`;
      case 'super_fever':
        return 'linear-gradient(180deg, #e0ac42, #d85a98, #a874dc, #46b6d8, #e0ac42)';
      case 'error':
        return 'linear-gradient(180deg, #b91c1c, #d97706, #b91c1c)';
    }
  };

  // Controlled soft brightness (prevents eye strain)
  const softIntensity = Math.min(0.85, Math.max(0.25, intensity * 0.72));
  const opacity = Math.min(0.76, Math.max(0.25, softIntensity * (mode === 'idle' ? 0.75 : 0.9)));

  const glowColor =
    mode === 'bonus' || mode === 'super_fever'
      ? 'rgba(229, 178, 72, 0.44)'
      : mode === 'fever'
        ? neonPalette.glowRgba
        : mode === 'error'
          ? 'rgba(220, 38, 38, 0.45)'
          : neonPalette.glowRgba;

  const secondaryGlow =
    mode === 'super_fever'
      ? 'rgba(70, 182, 216, 0.42)'
      : mode === 'bonus'
        ? 'rgba(216, 90, 152, 0.42)'
        : neonPalette.secondaryGlowRgba;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#05060e]">
      {/* Living 3D Environment Background System */}
      <AnimatedEnvironmentCanvas
        world={effectiveWorld}
        character={character}
        qualityPreset={qualityPreset}
        intensity={softIntensity}
        reducedMotion={reducedMotion}
        celebrationSignal={celebrationSignal}
        onPerformanceUpdate={onBackgroundPerformanceUpdate}
      />

      {/* Soft Atmospheric Corner Stage Spotlights (Low Glare) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-24 -top-24 z-[3] hidden h-[380px] w-[380px] rounded-full blur-[120px] md:block"
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 72%)`,
          opacity: Math.min(0.24, 0.14 * softIntensity),
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-24 top-12 z-[3] hidden h-[400px] w-[400px] rounded-full blur-[125px] md:block"
        style={{
          background: `radial-gradient(circle, ${secondaryGlow} 0%, transparent 72%)`,
          opacity: Math.min(0.22, 0.13 * softIntensity),
        }}
      />

      {/* Zone 1: Top Soft-Neon Tube Strip */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-40 h-[4px]"
        style={{
          backgroundImage: getHorizontalGradient(),
          opacity,
          boxShadow: `0 0 ${10 * softIntensity}px ${glowColor}, 0 0 ${18 * softIntensity}px ${secondaryGlow}`,
        }}
      />

      {/* Zone 2: Left Soft Cabinet Border Neon Pillar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-30 hidden w-[4px] md:block"
        style={{
          backgroundImage: getVerticalGradient(),
          opacity: opacity * 0.85,
          boxShadow: `0 0 ${10 * softIntensity}px ${glowColor}, 0 0 ${18 * softIntensity}px ${secondaryGlow}`,
        }}
      />

      {/* Zone 3: Right Soft Cabinet Border Neon Pillar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-0 z-30 hidden w-[4px] md:block"
        style={{
          backgroundImage: getVerticalGradient(),
          opacity: opacity * 0.85,
          boxShadow: `0 0 ${10 * softIntensity}px ${secondaryGlow}, 0 0 ${18 * softIntensity}px ${glowColor}`,
        }}
      />

      {/* Zone 4: Subtle Static Vignette Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2]"
        style={{
          background:
            world === 'aquarium'
              ? 'radial-gradient(circle at 50% 42%, rgba(4,12,28,0.12) 0%, rgba(3,8,22,0.42) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(5,6,12,0.22) 0%, rgba(4,6,13,0.54) 100%)',
        }}
      />

      {/* Main Cabinet Content */}
      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>

      {/* Zone 5: Bottom Soft Cabinet Neon Tube Trim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[4px]"
        style={{
          backgroundImage: getHorizontalGradient(),
          opacity: opacity * 0.85,
          boxShadow: `0 0 ${10 * softIntensity}px ${glowColor}, 0 0 ${16 * softIntensity}px ${secondaryGlow}`,
        }}
      />
    </div>
  );
}

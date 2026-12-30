import { useEffect, useRef } from 'react';
import { BackgroundManager } from '../backgrounds/BackgroundManager';
import {
  LIVING_BACKGROUND_MAP,
  type PerformanceSnapshot,
} from '../backgrounds/types';
import type {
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
  onPerformanceUpdate?: (snapshot: PerformanceSnapshot) => void;
}

/**
 * Premium 3D Living Background Host:
 * - Mounts a single shared BackgroundManager (Three.js WebGL on HIGH/MEDIUM, lightweight 2D Canvas on LOW)
 * - Lazily loads only the active scene (Aquarium, Sakura, Ocean, Crystal, Golden Lantern)
 * - Smoothly crossfades via Fade-Out -> Dispose -> Build -> Fade-In without refreshing or stalling gameplay
 * - Preserves exact external props interface for zero breaking changes across existing screens
 */
export function AnimatedEnvironmentCanvas({
  world,
  qualityPreset = 'auto',
  intensity,
  reducedMotion,
  celebrationSignal,
  onPerformanceUpdate,
}: AnimatedEnvironmentCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<BackgroundManager | null>(null);
  const statsCallbackRef = useRef(onPerformanceUpdate);
  statsCallbackRef.current = onPerformanceUpdate;

  const initialWorldRef = useRef(world);
  const initialQualityRef = useRef(qualityPreset);
  const initialReducedRef = useRef(reducedMotion);
  const initialIntensityRef = useRef(intensity);
  const lastCelebrationRef = useRef(celebrationSignal);

  const bgDef = LIVING_BACKGROUND_MAP[world] ?? LIVING_BACKGROUND_MAP.aquarium;

  const mapIntensity = (val: number): 'calm' | 'lively' | 'fever' => {
    if (val >= 0.8) return 'fever';
    if (val >= 0.55) return 'lively';
    return 'calm';
  };

  // Mount single BackgroundManager once (guarantees 1 animation loop & clean unmount disposal)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new BackgroundManager({
      container,
      initialSceneId: initialWorldRef.current,
      qualityPreset: initialQualityRef.current,
      reducedMotion: initialReducedRef.current,
      intensity: mapIntensity(initialIntensityRef.current),
      onStatsChange: (snap) => {
        statsCallbackRef.current?.(snap);
      },
    });
    managerRef.current = manager;

    return () => {
      manager.destroy();
      managerRef.current = null;
    };
  }, []);

  // Switch active living 3D background smoothly with Fade-Out / Fade-In & GPU disposal
  useEffect(() => {
    managerRef.current?.setScene(world, false);
  }, [world]);

  // Apply adaptive quality tier or reducedMotion preference without recreating the manager
  useEffect(() => {
    managerRef.current?.setQuality(qualityPreset, reducedMotion);
  }, [qualityPreset, reducedMotion]);

  // Adjust gentle scene lighting scale smoothly
  useEffect(() => {
    managerRef.current?.setIntensity(mapIntensity(intensity));
  }, [intensity]);

  // Subtle celebratory energy lift on jackpots / fever events
  useEffect(() => {
    if (celebrationSignal > lastCelebrationRef.current) {
      managerRef.current?.triggerCelebration();
    }
    lastCelebrationRef.current = celebrationSignal;
  }, [celebrationSignal]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500"
      style={{ background: bgDef.bgGradient }}
    >
      {/* Dedicated WebGL / LOW-Tier 2D Canvas Mount Container */}
      <div ref={mountRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Subtle Edge Contrast Vignette so Cabinet & HUD Stay Crisp Without Glare */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(6, 5, 16, 0.14) 0%, rgba(4, 3, 12, 0.44) 100%)',
        }}
      />
    </div>
  );
}

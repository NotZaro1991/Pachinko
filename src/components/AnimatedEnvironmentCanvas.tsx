import { useEffect, useRef, useState } from 'react';
import { NeonAquarium3D } from '../aquarium/NeonAquarium3D';
import { EnvironmentRenderer } from '../game/EnvironmentRenderer';
import type { EnvironmentWorldId } from '../types/game';

interface AnimatedEnvironmentCanvasProps {
  world: EnvironmentWorldId;
  intensity: number;
  reducedMotion: boolean;
  celebrationSignal: number;
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function getInitialMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function AnimatedEnvironmentCanvas({
  world,
  intensity,
  reducedMotion,
  celebrationSignal,
}: AnimatedEnvironmentCanvasProps) {
  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const threeEngineRef = useRef<NeonAquarium3D | null>(null);

  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const renderer2dRef = useRef<EnvironmentRenderer | null>(null);

  const [webglFallback, setWebglFallback] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(getInitialMobileViewport);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setIsMobileViewport(mql.matches);
    update();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', update);
      return () => mql.removeEventListener('change', update);
    }
    mql.addListener(update);
    return () => mql.removeListener(update);
  }, []);

  // Desktop & Tablet (>= 768px): Full live 3D Aquarium or 2D animated canvas
  // Mobile (< 768px): Strictly static 1-frame crisp backdrop (zero rAF loop, zero WebGL overhead)
  const use3dAquarium = world === 'aquarium' && !webglFallback && !isMobileViewport;

  // Mount Three.js WebGL Neon Aquarium 3D on Desktop/Tablet when Aquarium world is active
  useEffect(() => {
    if (!use3dAquarium) return;
    const container = threeContainerRef.current;
    if (!container) return;

    let engine: NeonAquarium3D | null = null;
    try {
      engine = new NeonAquarium3D(container);
      threeEngineRef.current = engine;
      engine.setOptions(intensity, reducedMotion);
      engine.start();
    } catch {
      // Graceful automatic fallback to 2D Canvas if WebGL is unavailable
      setWebglFallback(true);
      return;
    }

    const handleResize = () => engine?.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      engine?.destroy();
      threeEngineRef.current = null;
    };
    // Mount/unmount strictly when switching between 3D Aquarium and 2D/Static Worlds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3dAquarium]);

  // Mount 2D Canvas EnvironmentRenderer:
  // - On Mobile: renders ONE static still frame per world/intensity/resize (never starts rAF loop!)
  // - On Desktop/Tablet: starts full animated background loop
  useEffect(() => {
    if (use3dAquarium) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;

    const renderer = new EnvironmentRenderer(canvas, world);
    renderer2dRef.current = renderer;
    renderer.setOptions(intensity, isMobileViewport ? true : reducedMotion);

    if (isMobileViewport) {
      renderer.resize(true);
      renderer.renderStaticFrame();
    } else {
      renderer.start();
    }

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (isMobileViewport) {
        if (resizeTimer !== null) window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          renderer.resize(true);
          renderer.renderStaticFrame();
        }, 120);
      } else {
        renderer.resize(false);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      renderer.destroy();
      renderer2dRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3dAquarium, isMobileViewport]);

  useEffect(() => {
    if (!use3dAquarium) {
      const r = renderer2dRef.current;
      if (!r) return;
      r.setWorld(world);
      if (isMobileViewport) {
        r.renderStaticFrame();
      }
    }
  }, [world, use3dAquarium, isMobileViewport]);

  useEffect(() => {
    threeEngineRef.current?.setOptions(intensity, reducedMotion);
    const r = renderer2dRef.current;
    if (r) {
      r.setOptions(intensity, isMobileViewport ? true : reducedMotion);
      if (isMobileViewport) {
        r.renderStaticFrame();
      }
    }
  }, [intensity, reducedMotion, isMobileViewport]);

  useEffect(() => {
    // Keep mobile background completely still even during celebrations
    if (celebrationSignal > 0 && !isMobileViewport) {
      threeEngineRef.current?.triggerCelebration(1);
      renderer2dRef.current?.triggerCelebration(1);
    }
  }, [celebrationSignal, isMobileViewport]);

  if (use3dAquarium) {
    return (
      <div
        ref={threeContainerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden"
      />
    );
  }

  return (
    <canvas
      ref={canvas2dRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

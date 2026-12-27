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
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const checkViewport = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const use3dAquarium = world === 'aquarium' && !webglFallback && !isMobileViewport;

  // Mount Three.js WebGL Neon Aquarium 3D when Aquarium world is active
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
    // Mount/unmount strictly when switching between 3D Aquarium and 2D Worlds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3dAquarium]);

  // Mount 2D Canvas EnvironmentRenderer for Sakura, Ocean, Crystal, Festival (or WebGL fallback)
  useEffect(() => {
    if (use3dAquarium) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;

    const renderer = new EnvironmentRenderer(canvas, world);
    renderer2dRef.current = renderer;
    renderer.setOptions(intensity, reducedMotion);
    renderer.start();

    const handleResize = () => renderer.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.destroy();
      renderer2dRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3dAquarium]);

  useEffect(() => {
    if (!use3dAquarium) {
      renderer2dRef.current?.setWorld(world);
    }
  }, [world, use3dAquarium]);

  useEffect(() => {
    threeEngineRef.current?.setOptions(intensity, reducedMotion);
    renderer2dRef.current?.setOptions(intensity, reducedMotion);
  }, [intensity, reducedMotion]);

  useEffect(() => {
    if (celebrationSignal > 0) {
      threeEngineRef.current?.triggerCelebration(1);
      renderer2dRef.current?.triggerCelebration(1);
    }
  }, [celebrationSignal]);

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

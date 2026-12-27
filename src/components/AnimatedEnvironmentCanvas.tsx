import { useEffect, useRef } from 'react';
import { EnvironmentRenderer } from '../game/EnvironmentRenderer';
import type { EnvironmentWorldId } from '../types/game';

interface AnimatedEnvironmentCanvasProps {
  world: EnvironmentWorldId;
  intensity: number;
  reducedMotion: boolean;
  celebrationSignal: number;
}

/**
 * 100% Static Still-Scene Backdrop across Mobile, Tablet, and PC.
 * Renders a single crisp static frame for the selected world (zero rAF loop, zero WebGL overhead).
 */
export function AnimatedEnvironmentCanvas({
  world,
  intensity,
}: AnimatedEnvironmentCanvasProps) {
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const renderer2dRef = useRef<EnvironmentRenderer | null>(null);

  useEffect(() => {
    const canvas = canvas2dRef.current;
    if (!canvas) return;

    const renderer = new EnvironmentRenderer(canvas, world);
    renderer2dRef.current = renderer;
    renderer.setOptions(intensity, true);
    renderer.resize(true);
    renderer.renderStaticFrame();

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        renderer.resize(true);
        renderer.renderStaticFrame();
      }, 120);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      renderer.destroy();
      renderer2dRef.current = null;
    };
    // Mount once and update static frame via dedicated effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const r = renderer2dRef.current;
    if (!r) return;
    r.setWorld(world);
    r.renderStaticFrame();
  }, [world]);

  useEffect(() => {
    const r = renderer2dRef.current;
    if (!r) return;
    r.setOptions(intensity, true);
    r.renderStaticFrame();
  }, [intensity]);

  return (
    <canvas
      ref={canvas2dRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

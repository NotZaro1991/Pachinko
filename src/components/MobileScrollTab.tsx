import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
} from 'lucide-react';
import type { NeonPaletteDef } from '../data/cabinetCustomization';

interface MobileScrollTabProps {
  neonPalette: NeonPaletteDef;
  reducedMotion?: boolean;
  hidden?: boolean;
  routeKey?: string;
}

/**
 * Mobile-Only Special Floating Scroll Tab (md:hidden)
 * - Docked ergonomically along the right thumb edge with safe-area awareness
 * - Collapsible pull-tab handle so players can tuck it aside anytime
 * - Supports quick jump (บนสุด / ล่างสุด), single-tap step scroll (ขึ้น / ลง),
 *   and press-and-hold smooth continuous gliding (up / down) without touching the game board
 */
export function MobileScrollTab({
  neonPalette,
  reducedMotion = false,
  hidden = false,
  routeKey,
}: MobileScrollTabProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [scrollState, setScrollState] = useState({
    atTop: true,
    atBottom: false,
    progressPct: 0,
    canScroll: false,
  });
  const [holdingDir, setHoldingDir] = useState<'up' | 'down' | null>(null);

  const holdPointerIdRef = useRef<number | null>(null);
  const holdStartTimeRef = useRef<number>(0);
  const holdRafRef = useRef<number | null>(null);
  const holdLastTsRef = useRef<number>(0);
  const didContinuousScrollRef = useRef<boolean>(false);

  const syncScrollState = useCallback(() => {
    if (typeof window === 'undefined') return;
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    const y = Math.max(0, window.scrollY || doc.scrollTop || 0);
    const canScroll = maxScroll > 48;
    const progressPct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((y / maxScroll) * 100))) : 0;
    setScrollState((prev) => {
      const atTop = y <= 16;
      const atBottom = maxScroll - y <= 16;
      if (
        prev.atTop === atTop &&
        prev.atBottom === atBottom &&
        prev.progressPct === progressPct &&
        prev.canScroll === canScroll
      ) {
        return prev;
      }
      return { atTop, atBottom, progressPct, canScroll };
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncScrollState();
      });
    };

    syncScrollState();
    const initTimer = window.setTimeout(syncScrollState, 350);
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [syncScrollState, routeKey]);

  const stopContinuousHold = useCallback(() => {
    holdPointerIdRef.current = null;
    setHoldingDir(null);
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
  }, []);

  // Press-and-hold continuous smooth scroll loop
  useEffect(() => {
    if (!holdingDir) {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
        holdRafRef.current = null;
      }
      return;
    }

    holdLastTsRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - holdLastTsRef.current) / 1000));
      holdLastTsRef.current = now;
      const heldMs = now - holdStartTimeRef.current;

      // After 180ms hold, engage smooth continuous glide
      if (heldMs >= 180) {
        didContinuousScrollRef.current = true;
        // Ramp speed smoothly from 620px/s up to 1150px/s for effortless traversal
        const ramp = Math.min(1, (heldMs - 180) / 700);
        const pxPerSec = 620 + ramp * 530;
        const delta = (holdingDir === 'down' ? 1 : -1) * pxPerSec * dt;
        window.scrollBy({ top: delta, behavior: 'auto' });
      }

      holdRafRef.current = window.requestAnimationFrame(tick);
    };

    holdRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
        holdRafRef.current = null;
      }
    };
  }, [holdingDir]);

  useEffect(() => {
    window.addEventListener('blur', stopContinuousHold);
    return () => window.removeEventListener('blur', stopContinuousHold);
  }, [stopContinuousHold]);

  if (hidden) return null;

  const smoothBehavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: smoothBehavior });
  };

  const scrollToBottom = () => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: maxY, behavior: smoothBehavior });
  };

  const stepScroll = (dir: 'up' | 'down') => {
    const stepPx = Math.max(260, Math.round(window.innerHeight * 0.62));
    window.scrollBy({
      top: dir === 'down' ? stepPx : -stepPx,
      behavior: smoothBehavior,
    });
  };

  const handleHoldPointerDown = (
    dir: 'up' | 'down',
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (holdPointerIdRef.current !== null) return;
    e.preventDefault();
    holdPointerIdRef.current = e.pointerId;
    holdStartTimeRef.current = performance.now();
    didContinuousScrollRef.current = false;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointers
    }
    setHoldingDir(dir);
  };

  const handleHoldPointerEnd = (
    dir: 'up' | 'down',
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (holdPointerIdRef.current !== e.pointerId) return;
    const shouldStep = !didContinuousScrollRef.current;
    stopContinuousHold();
    if (shouldStep) {
      stepScroll(dir);
    }
  };

  return (
    <aside
      aria-label="แท็บเลื่อนหน้าจอขึ้นลงสำหรับมือถือ"
      className="pointer-events-none fixed right-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex items-center md:hidden"
    >
      {/* Collapsed Handle: Compact Neon Pull-Tab Flush on Right Edge */}
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="เปิดแท็บเลื่อนขึ้นลง"
          className="pointer-events-auto flex min-h-[56px] w-10 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-l-2xl border-y-2 border-l-2 bg-[#120824]/95 px-1 text-cyan-200 shadow-2xl transition-transform active:scale-95"
          style={{
            borderColor: `${neonPalette.primary}99`,
            boxShadow: `0 6px 20px rgba(0,0,0,0.75), -2px 0 14px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.28)')}`,
          }}
        >
          <ChevronLeft className="h-4 w-4 text-cyan-300" />
          <span className="text-[9px] font-extrabold leading-none text-zinc-100">เลื่อน</span>
        </button>
      ) : (
        <div
          className="pointer-events-auto relative flex items-stretch overflow-hidden rounded-l-2xl border-y-2 border-l-2 bg-[#110722]/95 shadow-2xl"
          style={{
            borderColor: `${neonPalette.primary}88`,
            boxShadow: `0 10px 26px rgba(0,0,0,0.82), -3px 0 16px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.25)')}`,
            paddingRight: 'env(safe-area-inset-right)',
          }}
        >
          {/* Thin Live Vertical Scroll Progress Track along Inner Left Edge */}
          <div
            aria-hidden="true"
            className="relative w-1 shrink-0 bg-white/10"
          >
            <div
              className="absolute inset-x-0 top-0 rounded-full transition-[height] duration-150"
              style={{
                height: `${Math.max(10, scrollState.progressPct)}%`,
                background: `linear-gradient(180deg, ${neonPalette.primary}, #22d3ee)`,
              }}
            />
          </div>

          <div className="flex flex-col items-center gap-1 p-1.5">
            {/* Collapse Tab Button */}
            <button
              type="button"
              onClick={() => {
                stopContinuousHold();
                setCollapsed(true);
              }}
              aria-label="พับเก็บแท็บเลื่อน"
              className="flex h-7 w-11 cursor-pointer touch-manipulation items-center justify-center gap-0.5 rounded-lg border border-white/10 bg-white/6 text-[10px] font-bold text-zinc-300 transition-transform active:scale-95"
            >
              <span>ซ่อน</span>
              <ChevronRight className="h-3 w-3 text-cyan-300" />
            </button>

            {/* Jump To Top */}
            <button
              type="button"
              onClick={scrollToTop}
              disabled={scrollState.atTop}
              aria-label="เลื่อนไปบนสุด"
              className="flex min-h-[44px] w-11 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/35 bg-[#1b0e36] text-zinc-100 transition-transform active:scale-95 disabled:opacity-35"
            >
              <ChevronsUp className="h-4 w-4 text-amber-300" />
              <span className="text-[9px] font-extrabold leading-none">บนสุด</span>
            </button>

            {/* Step / Hold Scroll UP */}
            <button
              type="button"
              disabled={scrollState.atTop}
              onPointerDown={(e) => handleHoldPointerDown('up', e)}
              onPointerUp={(e) => handleHoldPointerEnd('up', e)}
              onPointerCancel={stopContinuousHold}
              onLostPointerCapture={stopContinuousHold}
              aria-label="แตะหรือกดค้างเพื่อเลื่อนขึ้น"
              className={`flex min-h-[48px] w-11 cursor-pointer touch-none select-none flex-col items-center justify-center rounded-xl border-2 text-white transition-transform disabled:opacity-35 ${
                holdingDir === 'up'
                  ? 'scale-95 border-cyan-200 bg-cyan-500/45'
                  : 'border-cyan-400/55 bg-gradient-to-b from-cyan-500/30 to-purple-700/40 active:scale-95'
              }`}
            >
              <ChevronUp className="h-5 w-5 text-cyan-200" />
              <span className="text-[10px] font-black leading-none">ขึ้น</span>
            </button>

            {/* Step / Hold Scroll DOWN */}
            <button
              type="button"
              disabled={scrollState.atBottom}
              onPointerDown={(e) => handleHoldPointerDown('down', e)}
              onPointerUp={(e) => handleHoldPointerEnd('down', e)}
              onPointerCancel={stopContinuousHold}
              onLostPointerCapture={stopContinuousHold}
              aria-label="แตะหรือกดค้างเพื่อเลื่อนลง"
              className={`flex min-h-[48px] w-11 cursor-pointer touch-none select-none flex-col items-center justify-center rounded-xl border-2 text-white transition-transform disabled:opacity-35 ${
                holdingDir === 'down'
                  ? 'scale-95 border-pink-200 bg-pink-500/45'
                  : 'border-fuchsia-400/55 bg-gradient-to-b from-purple-700/40 to-fuchsia-600/35 active:scale-95'
              }`}
            >
              <span className="text-[10px] font-black leading-none">ลง</span>
              <ChevronDown className="h-5 w-5 text-pink-200" />
            </button>

            {/* Jump To Bottom */}
            <button
              type="button"
              onClick={scrollToBottom}
              disabled={scrollState.atBottom}
              aria-label="เลื่อนไปล่างสุด"
              className="flex min-h-[44px] w-11 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/35 bg-[#1b0e36] text-zinc-100 transition-transform active:scale-95 disabled:opacity-35"
            >
              <span className="text-[9px] font-extrabold leading-none">ล่างสุด</span>
              <ChevronsDown className="h-4 w-4 text-amber-300" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

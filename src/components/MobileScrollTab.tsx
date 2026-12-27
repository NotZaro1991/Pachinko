import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Flame,
  Layers,
  Square,
} from 'lucide-react';
import type { NeonPaletteDef } from '../data/cabinetCustomization';

export interface MobileGameplayFireControls {
  remainingBalls: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  activeReleaseMode: 'scheduled' | 'single_round' | null;
  disabled: boolean;
  onCycleReleaseCount: () => void;
  onFireScheduledSet: () => void;
  onFireSingleRoundSet: () => void;
}

interface MobileScrollTabProps {
  neonPalette: NeonPaletteDef;
  reducedMotion?: boolean;
  hidden?: boolean;
  routeKey?: string;
  gameplayFireControls?: MobileGameplayFireControls;
}

/**
 * Mobile-Only Special Floating Scroll Tab + 2 Quick Burst Fire Buttons (md:hidden)
 * - Docked ergonomically along the right thumb edge with safe-area awareness
 * - Collapsible pull-tab handle so players can tuck it aside anytime
 * - On Gameplay screen, places 2 quick-fire buttons right beside the Up/Down scroll controls:
 *   1) ยิงชุดตามกำหนด (Scheduled / Configured Set Batch) with quick count switcher
 *   2) ยิงรอบเดียวเป็นชุด (Single-Round Full Turbo Burst)
 * - Scroll column supports quick jump (บนสุด / ล่างสุด), single-tap step scroll (ขึ้น / ลง),
 *   and press-and-hold smooth continuous gliding (up / down) without touching the game board
 */
export function MobileScrollTab({
  neonPalette,
  reducedMotion = false,
  hidden = false,
  routeKey,
  gameplayFireControls,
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

  const fire = gameplayFireControls;
  const isScheduledRunning = fire?.activeReleaseMode === 'scheduled';
  const isSingleRoundRunning = fire?.activeReleaseMode === 'single_round';
  const isAnyBurstRunning = Boolean(fire && fire.queuedReleaseBalls > 0);
  const scheduledTargetCount = fire
    ? Math.min(fire.releaseCount, Math.max(0, fire.remainingBalls))
    : 0;
  const singleRoundTargetCount = fire
    ? Math.min(200, Math.max(0, fire.remainingBalls))
    : 0;

  return (
    <aside
      aria-label="แท็บเลื่อนหน้าจอและปุ่มยิงชุดด้านข้าง"
      className="pointer-events-none fixed right-0 bottom-[calc(3rem+env(safe-area-inset-bottom))] z-40 flex items-center md:bottom-auto md:top-1/2 md:-translate-y-1/2"
    >
      {/* Collapsed Handle: Compact Neon Pull-Tab Flush on Right Edge */}
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="เปิดแท็บเลื่อนขึ้นลงและปุ่มยิงชุด"
          title="เปิดแท็บปุ่มด้านข้าง"
          className="pointer-events-auto relative flex min-h-[60px] w-10 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-l-2xl border-y-2 border-l-2 bg-[#120824]/95 px-1 text-cyan-200 shadow-2xl transition-all hover:brightness-115 active:scale-95 md:w-11"
          style={{
            borderColor: `${neonPalette.primary}99`,
            boxShadow: `0 6px 20px rgba(0,0,0,0.75), -2px 0 14px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.28)')}`,
          }}
        >
          {isAnyBurstRunning && (
            <span
              aria-hidden="true"
              className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fde047]"
            />
          )}
          <ChevronLeft className="h-4 w-4 text-cyan-300" />
          <span className="text-[9px] font-extrabold leading-none text-zinc-100">
            {fire ? 'แท็บ' : 'เลื่อน'}
          </span>
        </button>
      ) : (
        <div
          className="pointer-events-auto relative flex max-h-[calc(100dvh-7.5rem)] items-stretch overflow-hidden rounded-l-2xl border-y-2 border-l-2 bg-[#110722]/95 shadow-2xl"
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

          {/* Single Unified Vertical Column: Scroll Up/Down + 2 Burst-Fire Buttons (Mobile & PC) */}
          <div className="flex flex-col items-center gap-1 overflow-y-auto p-1.5 md:gap-1.5 md:p-2">
            {/* Collapse Tab Button */}
            <button
              type="button"
              onClick={() => {
                stopContinuousHold();
                setCollapsed(true);
              }}
              aria-label="พับเก็บแท็บด้านข้าง"
              title="พับเก็บแท็บด้านข้าง"
              className="flex h-6 w-[52px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-0.5 rounded-lg border border-white/10 bg-white/6 text-[10px] font-bold text-zinc-300 transition-all hover:bg-white/15 active:scale-95 md:h-7 md:w-[58px]"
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
              title="เลื่อนไปบนสุด"
              className="flex min-h-[34px] w-[52px] shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/35 bg-[#1b0e36] text-zinc-100 transition-all hover:border-amber-300/60 hover:bg-[#26144a] active:scale-95 disabled:opacity-35 md:min-h-[38px] md:w-[58px]"
            >
              <ChevronsUp className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-[9px] font-extrabold leading-none md:text-[10px]">บนสุด</span>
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
              title="คลิกหรือกดค้างเพื่อเลื่อนขึ้น"
              className={`flex min-h-[44px] w-[52px] shrink-0 cursor-pointer touch-none select-none flex-col items-center justify-center rounded-xl border-2 text-white transition-all hover:brightness-115 disabled:opacity-35 md:min-h-[46px] md:w-[58px] ${
                holdingDir === 'up'
                  ? 'scale-95 border-cyan-200 bg-cyan-500/45'
                  : 'border-cyan-400/55 bg-gradient-to-b from-cyan-500/30 to-purple-700/40 active:scale-95'
              }`}
            >
              <ChevronUp className="h-4 w-4 text-cyan-200" />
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
              title="คลิกหรือกดค้างเพื่อเลื่อนลง"
              className={`flex min-h-[44px] w-[52px] shrink-0 cursor-pointer touch-none select-none flex-col items-center justify-center rounded-xl border-2 text-white transition-all hover:brightness-115 disabled:opacity-35 md:min-h-[46px] md:w-[58px] ${
                holdingDir === 'down'
                  ? 'scale-95 border-pink-200 bg-pink-500/45'
                  : 'border-fuchsia-400/55 bg-gradient-to-b from-purple-700/40 to-fuchsia-600/35 active:scale-95'
              }`}
            >
              <span className="text-[10px] font-black leading-none">ลง</span>
              <ChevronDown className="h-4 w-4 text-pink-200" />
            </button>

            {/* Jump To Bottom */}
            <button
              type="button"
              onClick={scrollToBottom}
              disabled={scrollState.atBottom}
              aria-label="เลื่อนไปล่างสุด"
              title="เลื่อนไปล่างสุด"
              className="flex min-h-[34px] w-[52px] shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/35 bg-[#1b0e36] text-zinc-100 transition-all hover:border-amber-300/60 hover:bg-[#26144a] active:scale-95 disabled:opacity-35 md:min-h-[38px] md:w-[58px]"
            >
              <span className="text-[9px] font-extrabold leading-none md:text-[10px]">ล่างสุด</span>
              <ChevronsDown className="h-3.5 w-3.5 text-amber-300" />
            </button>

            {/* 2 Quick Burst-Fire Buttons Stacked in the Exact Same Column (Gameplay Only) */}
            {fire && (
              <>
                <div aria-hidden="true" className="my-0.5 h-px w-full shrink-0 bg-white/15" />

                {/* Quick Configured Set Count Switcher */}
                <button
                  type="button"
                  disabled={fire.disabled}
                  onClick={fire.onCycleReleaseCount}
                  aria-label={`เปลี่ยนจำนวนยิงชุดตามกำหนด ปัจจุบัน ${fire.releaseCount} ลูก`}
                  title="คลิกเพื่อเปลี่ยนจำนวนลูกเหล็กต่อชุด (5 / 10 / 15 / 25 / 50)"
                  className="flex h-6 w-[52px] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-amber-300/45 bg-amber-500/15 px-1 text-[9px] font-black text-amber-200 transition-all hover:bg-amber-500/28 active:scale-95 disabled:opacity-40 md:h-7 md:w-[58px] md:text-[10px]"
                >
                  ชุด {fire.releaseCount}
                </button>

                {/* Button 1: ยิงเป็นชุดตามกำหนด */}
                <button
                  type="button"
                  disabled={fire.disabled || (!isScheduledRunning && fire.remainingBalls <= 0)}
                  onClick={fire.onFireScheduledSet}
                  aria-label={
                    isScheduledRunning
                      ? `หยุดยิงเป็นชุดตามกำหนด เหลือ ${fire.queuedReleaseBalls} ลูก`
                      : `ยิงเป็นชุดตามกำหนด ${scheduledTargetCount} ลูก`
                  }
                  title="ยิงลูกเหล็กเป็นชุดตามจำนวนที่กำหนด (กดซ้ำเพื่อหยุด)"
                  className={`flex min-h-[48px] w-[52px] shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-0.5 py-1 text-center transition-all hover:brightness-115 active:scale-95 disabled:opacity-35 md:min-h-[52px] md:w-[58px] ${
                    isScheduledRunning
                      ? 'border-rose-300 bg-rose-500/35 text-rose-50 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                      : 'border-amber-300/75 bg-gradient-to-b from-amber-400/30 to-orange-600/35 text-amber-50'
                  }`}
                >
                  {isScheduledRunning ? (
                    <Square className="h-3.5 w-3.5 fill-current text-rose-200" />
                  ) : (
                    <Layers className="h-3.5 w-3.5 text-amber-200" />
                  )}
                  <span className="text-[9px] font-black leading-none md:text-[10px]">
                    {isScheduledRunning ? 'หยุดชุด' : 'ตามกำหนด'}
                  </span>
                  <span className="font-mono-num text-[9px] font-extrabold leading-none text-amber-200 md:text-[10px]">
                    {isScheduledRunning ? `${fire.queuedReleaseBalls}` : `${scheduledTargetCount} ลูก`}
                  </span>
                </button>

                {/* Button 2: ยิงรอบเดียวเป็นชุด */}
                <button
                  type="button"
                  disabled={fire.disabled || (!isSingleRoundRunning && fire.remainingBalls <= 0)}
                  onClick={fire.onFireSingleRoundSet}
                  aria-label={
                    isSingleRoundRunning
                      ? `หยุดยิงรอบเดียวเป็นชุด เหลือ ${fire.queuedReleaseBalls} ลูก`
                      : `ยิงรอบเดียวเป็นชุด รัว ${singleRoundTargetCount} ลูก`
                  }
                  title="ยิงลูกเหล็กทั้งหมดในถาดรวดเดียวเป็นชุดความเร็วสูง (กดซ้ำเพื่อหยุด)"
                  className={`flex min-h-[48px] w-[52px] shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-0.5 py-1 text-center transition-all hover:brightness-115 active:scale-95 disabled:opacity-35 md:min-h-[52px] md:w-[58px] ${
                    isSingleRoundRunning
                      ? 'border-rose-300 bg-rose-500/35 text-rose-50 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                      : 'border-fuchsia-300/75 bg-gradient-to-b from-fuchsia-500/35 to-pink-600/40 text-pink-50'
                  }`}
                >
                  {isSingleRoundRunning ? (
                    <Square className="h-3.5 w-3.5 fill-current text-rose-200" />
                  ) : (
                    <Flame className="h-3.5 w-3.5 text-pink-200" />
                  )}
                  <span className="text-[9px] font-black leading-none md:text-[10px]">
                    {isSingleRoundRunning ? 'หยุดรัว' : 'รอบเดียว'}
                  </span>
                  <span className="font-mono-num text-[9px] font-extrabold leading-none text-pink-200 md:text-[10px]">
                    {isSingleRoundRunning
                      ? `${fire.queuedReleaseBalls}`
                      : `รัว ${singleRoundTargetCount}`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

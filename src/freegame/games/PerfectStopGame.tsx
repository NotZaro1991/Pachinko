import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Play, Square } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

function evaluateStopPosition(posPercent: number): {
  points: number;
  tier: FreeGameTier;
  zoneLabel: string;
  accuracyPct: number;
} {
  const distanceFromCenter = Math.abs(posPercent - 50);
  const accuracyPct = Math.max(0, Math.min(100, Number((100 - distanceFromCenter * 2).toFixed(1))));

  if (distanceFromCenter <= 5.5) {
    return { points: 800, tier: 'jackpot', zoneLabel: 'เข้าเป้ากลางสมบูรณ์แบบ!', accuracyPct };
  }
  if (distanceFromCenter <= 14.5) {
    return { points: 450, tier: 'great', zoneLabel: 'จังหวะยอดเยี่ยม!', accuracyPct };
  }
  if (distanceFromCenter <= 27) {
    return { points: 220, tier: 'good', zoneLabel: 'หยุดได้ดีมาก!', accuracyPct };
  }
  return { points: 90, tier: 'normal', zoneLabel: 'หยุดปลอดภัย', accuracyPct };
}

export function PerfectStopGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const [phase, setPhase] = useState<'ready' | 'running' | 'stopped'>('ready');
  const [cursorPct, setCursorPct] = useState(12);
  const [feedback, setFeedback] = useState('กด "เริ่มจับจังหวะ" แล้วกด "หยุด!" ให้ตรงโซนทองตรงกลาง');

  const phaseRef = useRef<'ready' | 'running' | 'stopped'>('ready');
  const cursorRef = useRef(12);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lockedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    stopLoop();
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    phaseRef.current = 'ready';
    cursorRef.current = 12;
    lockedRef.current = false;
    setPhase('ready');
    setCursorPct(12);
    setFeedback('กด "เริ่มจับจังหวะ" แล้วกด "หยุด!" ให้ตรงโซนทองตรงกลาง');

    return () => {
      stopLoop();
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [roundId, stopLoop]);

  const handleStart = useCallback(() => {
    if (disabled || phaseRef.current !== 'ready' || lockedRef.current) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    phaseRef.current = 'running';
    setPhase('running');
    setFeedback('เล็งให้ตรงโซนทอง 50% แล้วกดปุ่มหยุดหรือแป้นเว้นวรรค!');
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      if (phaseRef.current !== 'running') return;
      const elapsedSec = (now - startTimeRef.current) / 1000;
      // Smooth oscillating arcade speed (slightly challenging yet crisp and fair)
      const freq = 2.45;
      const pos = 50 + Math.sin(elapsedSec * freq * Math.PI * 0.52 - Math.PI / 2) * 46;
      cursorRef.current = pos;
      setCursorPct(pos);
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [disabled]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const handleStop = useCallback(() => {
    if (disabled || phaseRef.current !== 'running' || lockedRef.current) return;
    lockedRef.current = true;
    phaseRef.current = 'stopped';
    stopLoop();
    setPhase('stopped');

    const finalPos = cursorRef.current;
    const evalRes = evaluateStopPosition(finalPos);
    setFeedback(`${evalRes.zoneLabel} · ความแม่นยำ ${evalRes.accuracyPct}% (+${evalRes.points} แต้ม)`);

    soundEngine.ensureContext();
    if (evalRes.tier === 'jackpot') {
      soundEngine.playSuperFeverActivate();
    } else if (evalRes.tier === 'great') {
      soundEngine.playBonusActivate();
    } else {
      soundEngine.playGateHit('normal');
    }

    finishTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'perfect_stop',
        gameTitle: 'เกมจับจังหวะหยุดเป๊ะ',
        points: evalRes.points,
        tier: evalRes.tier,
        summary: `${evalRes.zoneLabel} (แม่นยำ ${evalRes.accuracyPct}%)`,
        detail: `ตำแหน่งหยุด ${finalPos.toFixed(1)}% จากเป้ากลาง 50.0%`,
        createdAtMs: Date.now(),
      });
    }, 550);
  }, [disabled, roundId, stopLoop]);

  // Keyboard Spacebar shortcut for crisp arcade feel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled || e.code !== 'Space' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      if (phaseRef.current === 'ready') {
        handleStart();
      } else if (phaseRef.current === 'running') {
        handleStop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, handleStart, handleStop]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-5 text-center">
        <div className="text-xs font-bold tracking-wider text-amber-300">
          เกมจับจังหวะหยุดความแม่นยำสูง
        </div>
        <p className="mt-1 text-sm text-zinc-200">{feedback}</p>
      </div>

      {/* 2.5D Solid Neon Timing Gauge */}
      <div className="w-full max-w-xl rounded-2xl border-2 border-cyan-400/45 bg-[#0c071e] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.82)]">
        <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
          <span className="text-blue-300">ปกติ +90</span>
          <span className="text-purple-300">ดี +220</span>
          <span className="text-cyan-300">ยอดเยี่ยม +450</span>
          <span className="text-amber-300">สมบูรณ์แบบ +800</span>
        </div>

        {/* Multi-Zone Precision Track */}
        <div className="relative h-14 w-full overflow-hidden rounded-xl border-2 border-white/20 bg-[#08102b] shadow-inner">
          {/* GOOD Zone (23%..77%) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-[23%] right-[23%] bg-purple-600/45"
          />
          {/* GREAT Zone (35.5%..64.5%) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-[35.5%] right-[35.5%] bg-cyan-500/55"
          />
          {/* PERFECT Gold Bullseye Zone (44.5%..55.5%) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-[44.5%] right-[44.5%] border-x border-amber-200/80 bg-amber-400/85"
          />
          {/* Exact 50% Center Hairline */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white"
          />

          {/* Moving Neon Laser Cursor */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-10 w-2.5 -translate-x-1/2 rounded-full border border-white bg-white shadow-[0_0_16px_#ffffff,0_0_24px_#22d3ee]"
            style={{
              left: `${cursorPct}%`,
            }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400">
          <span className="flex items-center gap-1">
            <Crosshair className="h-3.5 w-3.5 text-amber-300" />
            เป้ากลาง: 50.0%
          </span>
          <span className="font-mono-num font-bold text-white">
            ตำแหน่งปัจจุบัน: {cursorPct.toFixed(1)}%
          </span>
        </div>

        <div className="mt-5 flex justify-center">
          {phase === 'ready' ? (
            <button
              type="button"
              disabled={disabled}
              onClick={handleStart}
              className="inline-flex min-h-[48px] min-w-[210px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-cyan-200/75 bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-black text-zinc-950 shadow-[0_8px_22px_rgba(34,211,238,0.35)] transition-transform hover:brightness-110 active:scale-95 disabled:opacity-45"
            >
              <Play className="h-4 w-4 fill-current" />
              เริ่มจับจังหวะ
            </button>
          ) : phase === 'running' ? (
            <button
              type="button"
              disabled={disabled}
              onPointerDown={(e) => {
                e.preventDefault();
                handleStop();
              }}
              onClick={handleStop}
              className="inline-flex min-h-[50px] min-w-[220px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-amber-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 px-8 py-2.5 text-base font-black text-zinc-950 shadow-[0_8px_26px_rgba(251,191,36,0.5)] transition-transform active:scale-95"
            >
              <Square className="h-4 w-4 fill-current" />
              หยุดเลย!
            </button>
          ) : (
            <div className="rounded-xl border border-amber-300/40 bg-amber-500/15 px-5 py-2.5 text-xs font-bold text-amber-200">
              ล็อกตำแหน่งแล้ว · กำลังสรุปผลคะแนน...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

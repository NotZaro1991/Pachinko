import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Play, Sparkles, Square, Star } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

type StopGrade = 'PERFECT' | 'EXCELLENT' | 'GREAT' | 'GOOD' | 'MISS';

// Exact Tiers per Specification:
// PERFECT +800 | EXCELLENT +500 | GREAT +300 | GOOD +150 | MISS +0
function evaluateStopPosition(posPercent: number): {
  grade: StopGrade;
  points: number;
  tier: FreeGameTier;
  sfxTier: 'jackpot' | 'great' | 'good' | 'normal' | 'miss';
  zoneLabel: string;
  accent: string;
  accuracyPct: number;
} {
  const distanceFromCenter = Math.abs(posPercent - 50);
  const accuracyPct = Math.max(
    0,
    Math.min(100, Number((100 - distanceFromCenter * 2).toFixed(1)))
  );

  if (distanceFromCenter <= 4.5) {
    return {
      grade: 'PERFECT',
      points: 800,
      tier: 'jackpot',
      sfxTier: 'jackpot',
      zoneLabel: 'PERFECT · ตรงดาวทองเป๊ะ!',
      accent: '#fde047',
      accuracyPct,
    };
  }
  if (distanceFromCenter <= 12) {
    return {
      grade: 'EXCELLENT',
      points: 500,
      tier: 'great',
      sfxTier: 'great',
      zoneLabel: 'EXCELLENT · เฉียบคมยอดเยี่ยม!',
      accent: '#22d3ee',
      accuracyPct,
    };
  }
  if (distanceFromCenter <= 22) {
    return {
      grade: 'GREAT',
      points: 300,
      tier: 'good',
      sfxTier: 'good',
      zoneLabel: 'GREAT · จังหวะแม่นยำ!',
      accent: '#f472b6',
      accuracyPct,
    };
  }
  if (distanceFromCenter <= 34) {
    return {
      grade: 'GOOD',
      points: 150,
      tier: 'normal',
      sfxTier: 'normal',
      zoneLabel: 'GOOD · หยุดได้ดี!',
      accent: '#a855f7',
      accuracyPct,
    };
  }
  return {
    grade: 'MISS',
    points: 0,
    tier: 'normal',
    sfxTier: 'miss',
    zoneLabel: 'MISS · พลาดเป้ากลาง',
    accent: '#94a3b8',
    accuracyPct,
  };
}

export function PerfectStopGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const [phase, setPhase] = useState<'ready' | 'running' | 'stopped'>('ready');
  const [cursorPct, setCursorPct] = useState(10);
  const [stoppedGrade, setStoppedGrade] = useState<{
    grade: StopGrade;
    points: number;
    accuracyPct: number;
    accent: string;
  } | null>(null);
  const [feedback, setFeedback] = useState(
    'กด "เริ่มจับจังหวะ" แล้วกดปุ่ม STOP (หรือแป้นเว้นวรรค) ให้ตรงดาวทองกลางจอ!'
  );

  const phaseRef = useRef<'ready' | 'running' | 'stopped'>('ready');
  const cursorRef = useRef(10);
  const lastCrossSideRef = useRef<-1 | 1>(-1);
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
    cursorRef.current = 10;
    lastCrossSideRef.current = -1;
    lockedRef.current = false;
    setPhase('ready');
    setCursorPct(10);
    setStoppedGrade(null);
    setFeedback('กด "เริ่มจับจังหวะ" แล้วกดปุ่ม STOP (หรือแป้นเว้นวรรค) ให้ตรงดาวทองกลางจอ!');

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
    setStoppedGrade(null);
    setFeedback('เล็งแถบแสงให้ตรงดาวทอง 50% แล้วกด STOP หรือแป้นเว้นวรรคทันที!');
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      if (phaseRef.current !== 'running') return;
      const elapsedSec = (now - startTimeRef.current) / 1000;
      const freq = 2.55;
      const pos = 50 + Math.sin(elapsedSec * freq * Math.PI * 0.52 - Math.PI / 2) * 46;
      const side: -1 | 1 = pos >= 50 ? 1 : -1;
      if (side !== lastCrossSideRef.current) {
        lastCrossSideRef.current = side;
        soundEngine.playPerfectBeat(true);
      }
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
    setStoppedGrade({
      grade: evalRes.grade,
      points: evalRes.points,
      accuracyPct: evalRes.accuracyPct,
      accent: evalRes.accent,
    });
    setFeedback(
      `${evalRes.zoneLabel} · ความแม่นยำ ${evalRes.accuracyPct}% (+${evalRes.points} แต้ม)`
    );

    soundEngine.ensureContext();
    soundEngine.playPerfectStop(evalRes.sfxTier);

    finishTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'perfect_stop',
        gameTitle: 'จับจังหวะหยุดเป๊ะ',
        points: evalRes.points,
        tier: evalRes.tier,
        summary: `${evalRes.grade} · แม่นยำ ${evalRes.accuracyPct}%`,
        detail: `ตำแหน่งหยุด ${finalPos.toFixed(1)}% จากเป้าดาวทอง 50.0% (+${evalRes.points} แต้ม)`,
        createdAtMs: Date.now(),
      });
    }, 850);
  }, [disabled, roundId, stopLoop]);

  // Keyboard Spacebar support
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

  const isPerfectHit = stoppedGrade?.grade === 'PERFECT';

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>จับจังหวะหยุดเป๊ะ · กด STOP หรือ Spacebar ให้ตรงดาวทองกลางจอ</span>
        </div>
        <p className="mt-2 text-sm font-medium text-zinc-200">{feedback}</p>
      </div>

      {/* 2.5D Electric Neon Timing Bar Stage */}
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-cyan-400/70 bg-gradient-to-b from-[#130a30] via-[#0c0721] to-[#070416] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_28px_rgba(34,211,238,0.22)] sm:p-6">
        {/* Golden Light Explosion Overlay on PERFECT */}
        {isPerfectHit && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-pulse"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(253,224,71,0.48) 0%, rgba(251,191,36,0.18) 38%, transparent 72%)',
            }}
          />
        )}

        {/* Exact 5-Tier Paytable Header */}
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-black">
          <span className="rounded-md border border-slate-500/40 bg-slate-900/70 px-2 py-0.5 text-slate-300">
            MISS +0
          </span>
          <span className="rounded-md border border-purple-400/40 bg-purple-950/60 px-2 py-0.5 text-purple-200">
            GOOD +150
          </span>
          <span className="rounded-md border border-pink-400/45 bg-pink-950/60 px-2 py-0.5 text-pink-200">
            GREAT +300
          </span>
          <span className="rounded-md border border-cyan-400/50 bg-cyan-950/60 px-2 py-0.5 text-cyan-200">
            EXCELLENT +500
          </span>
          <span className="rounded-md border border-amber-300/75 bg-amber-950/70 px-2.5 py-0.5 text-amber-300">
            PERFECT +800
          </span>
        </div>

        {/* Glowing Double-Tube Neon Horizontal Timing Bar with Center Golden Star */}
        <div className="relative my-5 rounded-full border-2 border-cyan-300/80 bg-[#06091e] p-2 shadow-[0_0_22px_rgba(34,211,238,0.35),inset_0_4px_14px_rgba(0,0,0,0.9)]">
          <div className="relative h-14 w-full overflow-hidden rounded-full bg-[#090d24]">
            {/* GOOD Zone (16%..84%) */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-[16%] right-[16%] bg-purple-600/40"
            />
            {/* GREAT Zone (28%..72%) */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-[28%] right-[28%] bg-pink-500/50"
            />
            {/* EXCELLENT Zone (38%..62%) */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-[38%] right-[38%] bg-cyan-400/65"
            />
            {/* PERFECT Gold Bullseye Zone (45.5%..54.5%) */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-[45.5%] right-[45.5%] border-x-2 border-amber-100 bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 shadow-[0_0_24px_rgba(251,191,36,0.9)]"
            />

            {/* Exact 50% Center Hairline */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white"
            />

            {/* Sweeping Neon Laser Beam with Afterglow */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-3 -translate-x-1/2 rounded-full border-2 border-white bg-white shadow-[0_0_18px_#ffffff,0_0_32px_#22d3ee,0_0_46px_#fde047]"
              style={{
                left: `${cursorPct}%`,
              }}
            />
          </div>

          {/* Center Golden Star Bullseye Emblem */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-100 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 shadow-[0_0_24px_rgba(251,191,36,0.95)] transition-transform duration-300 ${
              isPerfectHit ? 'scale-125' : 'scale-100'
            }`}
          >
            <Star className="h-6 w-6 fill-white text-white drop-shadow" />
          </div>
        </div>

        {/* Live Position & Accuracy Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
          <span className="flex items-center gap-1.5 font-bold">
            <Crosshair className="h-4 w-4 text-amber-300" />
            เป้าดาวทองกลางจอ: 50.0%
          </span>
          <span className="font-mono-num font-black text-white">
            {stoppedGrade
              ? `ความแม่นยำ ${stoppedGrade.accuracyPct}% · ${stoppedGrade.grade}`
              : `ตำแหน่งแถบแสง: ${cursorPct.toFixed(1)}%`}
          </span>
        </div>

        {/* Action Button */}
        <div className="mt-5 flex justify-center">
          {phase === 'ready' ? (
            <button
              type="button"
              disabled={disabled}
              onClick={handleStart}
              className="inline-flex min-h-[52px] min-w-[230px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-cyan-200 bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 px-8 py-2.5 text-base font-black text-zinc-950 shadow-[0_5px_0_#1e3a8a,0_0_24px_rgba(34,211,238,0.45)] transition-transform hover:brightness-110 active:translate-y-0.5 active:scale-95 disabled:opacity-45"
            >
              <Play className="h-5 w-5 fill-current" />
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
              className="inline-flex min-h-[54px] min-w-[250px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-amber-100 bg-gradient-to-b from-[#ff3b9a] via-[#e11d74] to-[#9d174d] px-9 py-2.5 text-lg font-black tracking-wider text-white shadow-[0_6px_0_#500724,0_0_30px_rgba(236,72,153,0.65)] transition-transform active:translate-y-0.5 active:scale-95"
            >
              <Square className="h-5 w-5 fill-current text-amber-200" />
              STOP · หยุดเลย!
            </button>
          ) : (
            <div
              className="rounded-xl border-2 px-6 py-2.5 text-sm font-black"
              style={{
                borderColor: stoppedGrade?.accent || '#fbbf24',
                backgroundColor: 'rgba(15, 8, 36, 0.9)',
                color: stoppedGrade?.accent || '#fde047',
              }}
            >
              {stoppedGrade
                ? `${stoppedGrade.grade}! +${stoppedGrade.points} แต้ม (แม่นยำ ${stoppedGrade.accuracyPct}%)`
                : 'ล็อกตำแหน่งแล้ว · กำลังสรุปคะแนน...'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

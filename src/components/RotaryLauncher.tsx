import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Fan, Flag, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import type { RoundState } from '../game/cabinets/types';
import type { GoddessCharacter } from '../types/game';
import { DigitalLedReadout } from './DigitalScoreBoard';

export const BALLS_PER_COIN = 10;

interface RotaryLauncherProps {
  character: GoddessCharacter;
  cabinetView?: 'front' | 'side';
  power: number;
  onPowerChange: (power: number) => void;
  onLaunch: () => void;
  remainingBalls: number;
  ballsLaunched: number;
  activeBalls: number;
  coinsInserted: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  windmillSpeed: number;
  rapidFireActive?: boolean;
  roundState: RoundState;
  disabled: boolean;
  onInsertCoins: (coinCount: number) => void;
  onReleaseCountChange: (count: number) => void;
  onReleaseBatch: (count: number) => void;
  onStopReleaseBatch: () => void;
  onWindmillSpeedChange: (speed: number) => void;
  onFinishSession: () => void;
}

const MIN_POWER = 30;
const MAX_POWER = 100;
const QUICK_COIN_PRESETS = [1, 3, 5, 10] as const;
const RELEASE_PRESETS = [1, 5, 10, 25, 50];

export function RotaryLauncher({
  character,
  cabinetView = 'front',
  power,
  onPowerChange,
  onLaunch,
  remainingBalls,
  ballsLaunched,
  activeBalls,
  coinsInserted,
  releaseCount,
  queuedReleaseBalls,
  windmillSpeed,
  rapidFireActive = false,
  roundState,
  disabled,
  onInsertCoins,
  onReleaseCountChange,
  onReleaseBatch,
  onStopReleaseBatch,
  onWindmillSpeedChange,
  onFinishSession,
}: RotaryLauncherProps) {
  const isSettlingRound = roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING';
  const launchDisabled = disabled || isSettlingRound;
  const dialRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [holdingLaunch, setHoldingLaunch] = useState(false);
  const [coinAnimating, setCoinAnimating] = useState(false);
  const [coinAnimKey, setCoinAnimKey] = useState(0);
  const [creditPopText, setCreditPopText] = useState<string | null>(null);
  const [chuteDispensing, setChuteDispensing] = useState(false);
  const coinLockUntilRef = useRef<number>(0);
  const coinTimerRef = useRef<number | null>(null);
  const creditPopTimerRef = useRef<number | null>(null);
  const chuteTimerRef = useRef<number | null>(null);
  const launchIntervalRef = useRef<number | null>(null);
  const activeLaunchPointerIdRef = useRef<number | null>(null);
  const activeDialPointerIdRef = useRef<number | null>(null);
  const onLaunchRef = useRef(onLaunch);
  const remainingBallsRef = useRef(remainingBalls);
  const lastActiveWindmillSpeedRef = useRef<number>(1.05);

  useEffect(() => {
    if (windmillSpeed > 0) {
      lastActiveWindmillSpeedRef.current = windmillSpeed;
    }
  }, [windmillSpeed]);

  useEffect(() => {
    onLaunchRef.current = onLaunch;
  }, [onLaunch]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
    if (remainingBalls <= 0 && holdingLaunch) {
      setHoldingLaunch(false);
    }
  }, [remainingBalls, holdingLaunch]);

  useEffect(() => {
    return () => {
      if (coinTimerRef.current !== null) window.clearTimeout(coinTimerRef.current);
      if (creditPopTimerRef.current !== null) window.clearTimeout(creditPopTimerRef.current);
      if (chuteTimerRef.current !== null) window.clearTimeout(chuteTimerRef.current);
    };
  }, []);

  // Stable continuous firing while holding Launch button or Spacebar
  useEffect(() => {
    if (!holdingLaunch || launchDisabled || remainingBallsRef.current <= 0) {
      if (launchIntervalRef.current !== null) {
        window.clearInterval(launchIntervalRef.current);
        launchIntervalRef.current = null;
      }
      return;
    }

    onLaunchRef.current();
    const cadenceMs = rapidFireActive ? 115 : 225;
    launchIntervalRef.current = window.setInterval(() => {
      if (remainingBallsRef.current <= 0) {
        setHoldingLaunch(false);
        return;
      }
      onLaunchRef.current();
    }, cadenceMs);

    return () => {
      if (launchIntervalRef.current !== null) {
        window.clearInterval(launchIntervalRef.current);
        launchIntervalRef.current = null;
      }
    };
  }, [holdingLaunch, launchDisabled, rapidFireActive]);

  // Keyboard support: Spacebar to launch, ArrowLeft/ArrowRight to adjust rotary power
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (launchDisabled) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setHoldingLaunch(true);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        onPowerChange(Math.min(MAX_POWER, power + 4));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        onPowerChange(Math.max(MIN_POWER, power - 4));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setHoldingLaunch(false);
      }
    };

    const onBlur = () => {
      setHoldingLaunch(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [launchDisabled, power, onPowerChange]);

  const updatePowerFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dialRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(clientY - cy, clientX - cx);
      let deg = (rad * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      const clampedDeg = Math.max(-120, Math.min(120, deg));
      const norm = (clampedDeg + 120) / 240;
      const nextPower = Math.round(MIN_POWER + norm * (MAX_POWER - MIN_POWER));
      onPowerChange(nextPower);
    },
    [onPowerChange]
  );

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || activeDialPointerIdRef.current !== null) return;
    e.preventDefault();
    activeDialPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    setDragging(true);
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || activeDialPointerIdRef.current !== e.pointerId) return;
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeDialPointerIdRef.current !== e.pointerId) return;
    activeDialPointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragging(false);
  };

  const triggerInsertCoins = (coinCount: number) => {
    if (launchDisabled) return;
    const now = performance.now();
    // Realistic coin acceptor mechanical debounce (260ms)
    if (now < coinLockUntilRef.current) return;
    coinLockUntilRef.current = now + 260;

    onInsertCoins(coinCount);
    setCoinAnimKey((k) => k + 1);
    setCoinAnimating(true);
    setChuteDispensing(true);
    setCreditPopText(`+${coinCount} เหรียญ`);

    if (coinTimerRef.current !== null) window.clearTimeout(coinTimerRef.current);
    if (creditPopTimerRef.current !== null) window.clearTimeout(creditPopTimerRef.current);
    if (chuteTimerRef.current !== null) window.clearTimeout(chuteTimerRef.current);

    coinTimerRef.current = window.setTimeout(() => setCoinAnimating(false), 480);
    chuteTimerRef.current = window.setTimeout(() => setChuteDispensing(false), 680);
    creditPopTimerRef.current = window.setTimeout(() => setCreditPopText(null), 1050);
  };

  const powerNorm = (power - MIN_POWER) / (MAX_POWER - MIN_POWER);
  const rotationDeg = -120 + powerNorm * 240;

  const trajectoryHint =
    power < 52
      ? 'ปีกซ้าย · ช่องเทพธิดา'
      : power <= 76
        ? 'ยอดกลาง · ซูเปอร์ & ฟีเวอร์'
        : 'ปีกขวา · ช่องโบนัส';

  const isReleasingBatch = queuedReleaseBalls > 0;
  const upperTrayVisualBalls = Math.min(20, Math.max(0, Math.ceil(remainingBalls / 2)));
  const lowerHopperVisualBalls = Math.min(24, Math.max(6, Math.min(24, ballsLaunched + 6)));

  return (
    <div className="relative mx-auto -mt-[4px] w-full max-w-[680px] select-none xl:max-w-[720px]">
      {/* 2.5D Lower Console Side-Housing Continuation */}
      <div
        aria-hidden="true"
        className={`pachinko-side-housing pointer-events-none absolute top-0 -right-[22px] bottom-[22px] hidden w-[26px] rounded-br-[24px] border-b-2 border-r-2 border-purple-200/40 transition-all duration-500 sm:block ${
          cabinetView === 'side' ? 'translate-x-0 opacity-100' : '-translate-x-5 opacity-0'
        }`}
      />

      {/* Sculpted Solid Obsidian-Purple Lower Cabinet Console Deck */}
      <div className="ng-cabinet-solid-shell overflow-hidden rounded-t-none rounded-b-[26px] border-t-0 p-[5px] sm:rounded-b-[36px] sm:p-[7px]">
        <div className="space-y-3 rounded-b-[21px] bg-gradient-to-b from-[#140a26] via-[#0e081b] to-[#080511] p-2.5 sm:rounded-b-[30px] sm:p-4">
          {/* UPPER CHROME CONSOLE DECK: Digital Steel Ball Tray + CHANCE Button + Chrome Rotary Handle */}
          <div className="grid grid-cols-1 items-center gap-3.5 sm:grid-cols-12">
            {/* LEFT: Upper Chrome Steel Ball Tray with Digital LED Counter */}
            <div className="flex flex-col gap-2 sm:col-span-4">
              <div className="pachinko-chrome-bezel rounded-2xl p-[2px]">
                <div className="rounded-[13px] bg-gradient-to-b from-[#090b12] via-[#121622] to-[#07090f] p-2.5 shadow-inner">
                  <DigitalLedReadout
                    value={remainingBalls}
                    label="ถาดลูกเหล็กบน"
                    sublabel="ลูก"
                    color={remainingBalls > 0 ? 'cyan' : 'rose'}
                    size="md"
                    minDigits={4}
                  />

                  {/* Visual Gleaming Chrome Steel Balls sitting inside Upper Tray */}
                  <div
                    aria-hidden="true"
                    className={`mt-2 flex min-h-[28px] flex-wrap content-center items-center gap-1 rounded-lg border bg-black/75 px-2 py-1.5 shadow-inner transition-colors duration-200 ${
                      chuteDispensing ? 'border-amber-300/70 bg-amber-950/25' : 'border-white/10'
                    }`}
                  >
                    {upperTrayVisualBalls > 0 ? (
                      Array.from({ length: upperTrayVisualBalls }).map((_, i) => (
                        <span
                          key={i}
                          className="pachinko-steel-ball h-2.5 w-2.5 rounded-full"
                        />
                      ))
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-300/95">
                        ถาดว่าง — กรุณาหยอดเหรียญ
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>
                      ยิงแล้ว <strong className="font-mono-num text-zinc-200">{ballsLaunched}</strong>
                    </span>
                    <span>
                      ในตู้ <strong className="font-mono-num text-cyan-300">{activeBalls}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="hidden h-2 w-full rounded-full sm:block"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(56,189,248,0.2), #38bdf8, #e0f2fe, #818cf8, rgba(129,140,248,0.15))',
                  boxShadow:
                    '0 0 12px rgba(56,189,248,0.72), 0 0 20px rgba(129,140,248,0.4)',
                }}
              />
            </div>

            {/* CENTER: Big Illuminated CHANCE Push Button (Thumb-Friendly Touch) */}
            <div className="flex flex-col items-center justify-center gap-2 sm:col-span-4">
              <div className="pachinko-chrome-bezel rounded-full p-[6px] shadow-[0_10px_24px_rgba(0,0,0,0.85)]">
                {remainingBalls > 0 ? (
                  <button
                    type="button"
                    disabled={launchDisabled}
                    onPointerDown={(e) => {
                      if (launchDisabled || activeLaunchPointerIdRef.current !== null) return;
                      e.preventDefault();
                      activeLaunchPointerIdRef.current = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore synthetic events
                      }
                      setHoldingLaunch(true);
                    }}
                    onPointerUp={(e) => {
                      if (activeLaunchPointerIdRef.current !== e.pointerId) return;
                      activeLaunchPointerIdRef.current = null;
                      setHoldingLaunch(false);
                    }}
                    onPointerCancel={(e) => {
                      if (activeLaunchPointerIdRef.current !== e.pointerId) return;
                      activeLaunchPointerIdRef.current = null;
                      setHoldingLaunch(false);
                    }}
                    onLostPointerCapture={() => {
                      activeLaunchPointerIdRef.current = null;
                      setHoldingLaunch(false);
                    }}
                    aria-label="ปุ่มยิงต่อเนื่อง กดค้างเพื่อยิงลูกเหล็ก"
                    className={`animate-chance-dome relative flex h-26 w-26 cursor-pointer touch-none flex-col items-center justify-center rounded-full border-2 border-white/80 transition-transform duration-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-45 sm:h-26 sm:w-26 ${
                      holdingLaunch ? 'scale-95 brightness-125' : 'hover:scale-[1.03]'
                    }`}
                    style={{
                      background: holdingLaunch
                        ? 'radial-gradient(circle at 38% 30%, #ffffff 0%, #f5d0fe 28%, #ec4899 68%, #6d28d9 100%)'
                        : 'radial-gradient(circle at 38% 28%, #ffffff 0%, #e9d5ff 32%, #a855f7 72%, #3b0764 100%)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1.5 h-6 w-14 rounded-full bg-white/55 blur-[2px]"
                    />
                    <span
                      className="font-plaque relative z-10 text-lg font-normal tracking-wide text-indigo-950 sm:text-xl"
                      style={{ textShadow: '0 1px 0 rgba(255,255,255,0.85)' }}
                    >
                      ยิงเลย
                    </span>
                    <span className="relative z-10 mt-0.5 text-[10px] font-extrabold text-indigo-950/90">
                      {holdingLaunch
                        ? rapidFireActive
                          ? 'ยิงรัว ×2!'
                          : 'กำลังยิง...'
                        : 'กดค้างเพื่อยิง'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={launchDisabled}
                    onClick={() => triggerInsertCoins(1)}
                    className="animate-chance-dome flex h-26 w-26 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 text-zinc-950 shadow-xl transition-transform active:scale-95 disabled:opacity-45"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span className="text-xs font-black">หยอดเหรียญ</span>
                  </button>
                )}
              </div>

              <div className="text-center text-[11px] text-zinc-400">
                กดปุ่ม <strong className="text-pink-200">ยิงเลย</strong> ค้างเพื่อยิงต่อเนื่อง
              </div>
            </div>

            {/* RIGHT: Authentic Brushed-Chrome Circular Pachinko Rotary Handle */}
            <div className="flex flex-col items-center gap-2 sm:col-span-4">
              <div className="flex items-center gap-3">
                <div
                  ref={dialRef}
                  onPointerDown={handleDialPointerDown}
                  onPointerMove={handleDialPointerMove}
                  onPointerUp={handleDialPointerUp}
                  onPointerCancel={handleDialPointerUp}
                  role="slider"
                  aria-label="คันโยกโครเมียมหมุนปรับแรงยิงลูกเหล็ก"
                  aria-valuemin={MIN_POWER}
                  aria-valuemax={MAX_POWER}
                  aria-valuenow={power}
                  tabIndex={0}
                  className="pachinko-chrome-bezel relative flex h-24 w-24 cursor-grab touch-none items-center justify-center rounded-full p-[5px] shadow-2xl active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 sm:h-26 sm:w-26"
                  style={{
                    boxShadow: dragging
                      ? `0 0 24px ${character.accentGlow}, 0 8px 20px rgba(0,0,0,0.85)`
                      : '0 8px 20px rgba(0,0,0,0.85)',
                  }}
                >
                  <div className="relative flex h-full w-full items-center justify-center rounded-full bg-zinc-950/90">
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                      viewBox="0 0 100 100"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="none"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="4.5"
                        strokeDasharray="184 276"
                        strokeDashoffset="-46"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="none"
                        stroke={character.primaryColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={`${powerNorm * 184} 276`}
                        strokeDashoffset="-46"
                      />
                    </svg>

                    <div
                      className="pachinko-chrome-handle relative flex h-[68px] w-[68px] items-center justify-center rounded-full border border-white/60 sm:h-[74px] sm:w-[74px]"
                      style={{
                        transform: `rotate(${rotationDeg}deg)`,
                        transition: dragging
                          ? 'none'
                          : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <div
                        className="absolute top-1.5 h-3.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: character.primaryColor,
                          boxShadow: `0 0 8px ${character.primaryColor}`,
                        }}
                      />
                      <div className="h-7 w-7 rounded-full border border-white/60 bg-gradient-to-br from-white via-zinc-300 to-zinc-600 shadow-inner" />
                    </div>
                  </div>
                </div>

                <div className="min-w-[92px] text-left">
                  <div className="font-mono-num text-sm font-extrabold text-white">
                    แรงยิง {power}%
                  </div>
                  <div className="mt-0.5 text-[11px] leading-tight text-pink-200/90">
                    {trajectoryHint}
                  </div>
                  <input
                    type="range"
                    min={MIN_POWER}
                    max={MAX_POWER}
                    value={power}
                    onChange={(e) => onPowerChange(Number(e.target.value))}
                    aria-label="ปรับระดับแรงยิงละเอียด"
                    className="mt-2 h-2.5 w-24 cursor-pointer touch-none accent-pink-500"
                  />
                </div>
              </div>

              <div
                aria-hidden="true"
                className="hidden h-2 w-full rounded-full sm:block"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(244,114,182,0.18), #ff2e97, #fbcfe8, #ec4899, rgba(236,72,153,0.18))',
                  boxShadow:
                    '0 0 12px rgba(255,46,151,0.75), 0 0 22px rgba(236,72,153,0.45)',
                }}
              />
            </div>
          </div>

          {/* ================================================================
              REALISTIC JAPANESE COIN ACCEPTOR (1 เหรียญ = 10 ลูกเหล็ก) + RELEASE CONTROLS
             ================================================================ */}
          <div className="grid grid-cols-1 gap-3 border-t border-white/12 pt-3 md:grid-cols-12">
            {/* AUTHENTIC PHYSICAL COIN SLOT HARDWARE (Strictly 1 Coin = 10 Steel Balls) */}
            <div className="relative flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-amber-400/45 bg-gradient-to-b from-[#1e1233] via-[#130b24] to-[#0a0616] p-3 shadow-inner md:col-span-6">
              {/* Floating Credit Pop Notification */}
              {creditPopText && (
                <div
                  key={`pop-${coinAnimKey}`}
                  aria-live="polite"
                  className="animate-credit-float pointer-events-none absolute right-3 -top-3 z-20 rounded-lg border border-amber-200 bg-amber-400 px-2.5 py-1 font-mono-num text-xs font-black text-zinc-950 shadow-[0_0_18px_rgba(251,191,36,0.85)]"
                >
                  {creditPopText}
                </div>
              )}

              {/* Header + Realistic Brushed-Steel Coin Acceptor Plate */}
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
                    <span>ช่องหยอดเหรียญตู้เกม</span>
                    {remainingBalls <= 0 && (
                      <span className="text-[10px] font-black text-rose-300">· กรุณาหยอดเหรียญ</span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-300">
                    <span>
                      หยอดแล้ว{' '}
                      <strong className="font-mono-num text-amber-300">{coinsInserted}</strong>{' '}
                      เหรียญ
                    </span>
                  </div>
                </div>

                {/* Tactile Physical Coin Slot Button */}
                <button
                  type="button"
                  disabled={launchDisabled}
                  onClick={() => triggerInsertCoins(1)}
                  className={`coin-acceptor-plate group relative flex min-h-[58px] cursor-pointer touch-manipulation items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition-transform active:scale-95 disabled:opacity-45 shrink-0 ${
                    remainingBalls <= 0
                      ? 'border-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.6)]'
                      : 'border-amber-300/75 hover:brightness-110'
                  }`}
                >
                  {/* Vertical Recessed Metal Coin Entry Slit + Animated Gold Coin Drop */}
                  <span
                    aria-hidden="true"
                    className="relative flex h-10 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-400/80 bg-zinc-950 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]"
                  >
                    <span
                      className={`block h-6 w-[3.5px] rounded-full transition-all duration-150 ${
                        coinAnimating
                          ? 'bg-amber-300 shadow-[0_0_12px_#fde047]'
                          : 'bg-amber-500/80'
                      }`}
                    />
                    {coinAnimating && (
                      <span
                        key={`coin-${coinAnimKey}`}
                        className="animate-coin-spin-drop pointer-events-none absolute left-1/2 top-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-amber-100 bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-700 text-[9px] font-black text-amber-950 shadow-[0_0_14px_rgba(251,191,36,0.95)]"
                      >
                        ทอง
                      </span>
                    )}
                  </span>

                  <div className="flex flex-col leading-tight">
                    <span className="flex items-center gap-1 text-xs font-black text-zinc-950">
                      <Coins className="h-3.5 w-3.5 shrink-0" />
                      หยอดเหรียญ
                    </span>
                    <span className="mt-0.5 text-[11px] font-extrabold text-amber-950">
                      เติมลูกเหล็ก
                    </span>
                  </div>
                </button>
              </div>

              {/* Quick Multi-Coin Buttons (>=44px touch height) */}
              <div className="grid grid-cols-4 gap-2 pt-0.5">
                {QUICK_COIN_PRESETS.map((coins) => (
                  <button
                    key={coins}
                    type="button"
                    disabled={launchDisabled}
                    onClick={() => triggerInsertCoins(coins)}
                    className="flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-amber-400/35 bg-[#1b1130] px-1.5 py-1 transition-transform hover:border-amber-300 hover:bg-amber-500/20 active:scale-95 disabled:opacity-45"
                  >
                    <span className="font-mono-num text-xs font-extrabold text-amber-200">
                      +{coins}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Batch Steel Ball Release + Windmill Speed + Finish Session */}
            <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-cyan-400/25 bg-[#140c24] p-3 md:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-cyan-200">
                    ปล่อยลูกเหล็กอัตโนมัติ & ใบพัด
                  </div>
                  <div className="text-xs text-zinc-300/85">
                    เลือกจำนวนยิงชุดหรือควบคุมใบพัด 6 ตัว
                  </div>
                </div>

                {isReleasingBatch ? (
                  <button
                    type="button"
                    onClick={onStopReleaseBatch}
                    className="flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-500/25 px-3.5 py-2 text-xs font-bold text-rose-100 transition-transform hover:bg-rose-500/35 active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    หยุดปล่อย ({queuedReleaseBalls})
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={launchDisabled || remainingBalls <= 0}
                    onClick={() => onReleaseBatch(releaseCount)}
                    className="flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-md transition-transform active:scale-95 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    ปล่อย {Math.min(releaseCount, Math.max(1, remainingBalls))} ลูก
                  </button>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {RELEASE_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onReleaseCountChange(n)}
                    className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl px-2 py-1 font-mono-num text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                      releaseCount === n
                        ? 'bg-cyan-400 text-zinc-950 shadow-sm'
                        : 'bg-white/10 text-zinc-200 hover:bg-white/18'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2.5 border-t border-white/10 pt-2.5">
                {/* Windmill Explicit Controls: เปิด / ปิด / ช้า / ปานกลาง / เร็ว */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 pr-1 text-xs font-bold text-zinc-200">
                    <Fan
                      className={`h-4 w-4 shrink-0 ${
                        windmillSpeed > 0 ? 'animate-spin text-cyan-300' : 'text-zinc-500'
                      }`}
                    />
                    ใบพัด:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (windmillSpeed <= 0) {
                        onWindmillSpeedChange(lastActiveWindmillSpeedRef.current || 1.05);
                      }
                    }}
                    className={`min-h-[44px] flex-1 cursor-pointer touch-manipulation rounded-xl px-2.5 py-1.5 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                      windmillSpeed > 0
                        ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                        : 'bg-white/10 text-zinc-200 hover:bg-white/16'
                    }`}
                  >
                    เปิด
                  </button>
                  <button
                    type="button"
                    onClick={() => onWindmillSpeedChange(0)}
                    className={`min-h-[44px] flex-1 cursor-pointer touch-manipulation rounded-xl px-2.5 py-1.5 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                      windmillSpeed === 0
                        ? 'border border-rose-400/60 bg-rose-500/25 text-rose-100'
                        : 'bg-white/10 text-zinc-200 hover:bg-white/16'
                    }`}
                  >
                    ปิด
                  </button>
                  {[
                    { label: 'ช้า', val: 0.55 },
                    { label: 'ปานกลาง', val: 1.05 },
                    { label: 'เร็ว', val: 1.8 },
                  ].map((opt) => {
                    const isSelected = Math.abs(windmillSpeed - opt.val) < 0.05;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onWindmillSpeedChange(opt.val)}
                        className={`min-h-[44px] flex-1 cursor-pointer touch-manipulation rounded-xl px-2.5 py-1.5 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                          isSelected
                            ? 'bg-purple-500 text-white shadow-sm'
                            : 'bg-white/10 text-zinc-200 hover:bg-white/16'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onFinishSession}
                  disabled={ballsLaunched === 0 || isSettlingRound}
                  className={`flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-50 whitespace-nowrap ${
                    isSettlingRound
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-amber-300/35 bg-white/10 text-zinc-100 hover:bg-white/16'
                  }`}
                >
                  {isSettlingRound ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
                      {roundState === 'SCORING'
                        ? 'กำลังคำนวณคะแนนสุทธิ...'
                        : `รอลูกเหล็กเข้าช่องรับ (${activeBalls})`}
                    </>
                  ) : (
                    <>
                      <Flag className="h-4 w-4 text-amber-300" />
                      จบเกมและสรุปผล
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* COMPACT LOWER HOPPER BAR (Hidden on tiny mobile screens to keep controls compact) */}
          <div className="hidden grid-cols-12 items-center gap-2.5 pt-0.5 sm:grid">
            <div className="pachinko-chrome-bezel col-span-3 rounded-2xl p-[2px]">
              <div className="pachinko-speaker-mesh h-10 rounded-[14px]" />
            </div>
            <div className="pachinko-chrome-bezel col-span-9 rounded-2xl p-[2px]">
              <div className="relative overflow-hidden rounded-[13px] bg-gradient-to-b from-[#07080d] to-[#111521] px-3 py-1.5 shadow-inner">
                <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-400">
                  <span>ถาดเก็บลูกเหล็กล่าง</span>
                  <span className="font-mono-num text-zinc-300">สะสม {ballsLaunched} ลูก</span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1 flex flex-wrap items-center justify-center gap-1"
                >
                  {Array.from({ length: lowerHopperVisualBalls }).map((_, idx) => (
                    <span
                      key={idx}
                      className="pachinko-steel-ball h-2 w-2 rounded-full opacity-90"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

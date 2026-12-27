import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Fan, Flag, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import type { RoundState } from '../game/cabinets/types';
import type { GoddessCharacter } from '../types/game';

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
  ballsPerCoin: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  windmillSpeed: number;
  rapidFireActive?: boolean;
  roundState: RoundState;
  disabled: boolean;
  onInsertCoin: () => void;
  onBallsPerCoinChange: (count: number) => void;
  onReleaseCountChange: (count: number) => void;
  onReleaseBatch: (count: number) => void;
  onStopReleaseBatch: () => void;
  onWindmillSpeedChange: (speed: number) => void;
  onRefillTray: () => void;
  onFinishSession: () => void;
}

const MIN_POWER = 30;
const MAX_POWER = 100;
const COIN_BALL_PRESETS = [10, 25, 50, 100, 200];
const RELEASE_PRESETS = [1, 5, 10, 25, 50, 100];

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
  ballsPerCoin,
  releaseCount,
  queuedReleaseBalls,
  windmillSpeed,
  rapidFireActive = false,
  roundState,
  disabled,
  onInsertCoin,
  onBallsPerCoinChange,
  onReleaseCountChange,
  onReleaseBatch,
  onStopReleaseBatch,
  onWindmillSpeedChange,
  onRefillTray,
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
  const coinLockUntilRef = useRef<number>(0);
  const coinTimerRef = useRef<number | null>(null);
  const creditPopTimerRef = useRef<number | null>(null);
  const launchIntervalRef = useRef<number | null>(null);
  const onLaunchRef = useRef(onLaunch);
  const remainingBallsRef = useRef(remainingBalls);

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
      if (coinTimerRef.current !== null) {
        window.clearTimeout(coinTimerRef.current);
      }
      if (creditPopTimerRef.current !== null) {
        window.clearTimeout(creditPopTimerRef.current);
      }
    };
  }, []);

  // Stable continuous firing while holding Launch button or Spacebar (Bug Fix: zero interval churn!)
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

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
    }
  };

  const handleCoinSlotClick = () => {
    if (launchDisabled) return;
    const now = performance.now();
    // Anti-duplicate-credit debounce lock (320ms) prevents accidental double-click crediting
    if (now < coinLockUntilRef.current) return;
    coinLockUntilRef.current = now + 320;

    onInsertCoin();
    setCoinAnimKey((k) => k + 1);
    setCoinAnimating(true);
    setCreditPopText(`+${ballsPerCoin} ลูก`);

    if (coinTimerRef.current !== null) {
      window.clearTimeout(coinTimerRef.current);
    }
    if (creditPopTimerRef.current !== null) {
      window.clearTimeout(creditPopTimerRef.current);
    }
    coinTimerRef.current = window.setTimeout(() => {
      setCoinAnimating(false);
    }, 480);
    creditPopTimerRef.current = window.setTimeout(() => {
      setCreditPopText(null);
    }, 900);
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
  const upperTrayVisualBalls = Math.min(18, Math.max(0, Math.ceil(remainingBalls / 3)));
  const lowerHopperVisualBalls = Math.min(28, Math.max(6, Math.min(28, ballsLaunched + 8)));

  return (
    <div className="relative mx-auto -mt-[4px] w-full max-w-[680px] select-none xl:max-w-[720px]">
      {/* 2.5D Lower Console Side-Housing Continuation (Matches Upper Cabinet Side Depth) */}
      <div
        aria-hidden="true"
        className={`pachinko-side-housing pointer-events-none absolute top-0 -right-[22px] bottom-[22px] hidden w-[26px] rounded-br-[24px] border-b-2 border-r-2 border-purple-200/40 transition-all duration-500 sm:block ${
          cabinetView === 'side' ? 'translate-x-0 opacity-100' : '-translate-x-5 opacity-0'
        }`}
      />

      {/* Sculpted Solid Obsidian-Purple Lower Cabinet Console Deck (Seamlessly Fused to Playfield) */}
      <div className="ng-cabinet-solid-shell overflow-hidden rounded-t-none rounded-b-[30px] border-t-0 p-[6px] sm:rounded-b-[36px] sm:p-[7px]">
        <div className="space-y-3 rounded-b-[24px] bg-gradient-to-b from-[#140a26] via-[#0e081b] to-[#080511] p-3 sm:rounded-b-[30px] sm:p-4">
          {/* UPPER CHROME CONSOLE DECK: Steel Ball Tray (Left) + Glowing CHANCE Button (Center) + Chrome Rotary Handle (Right) */}
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            {/* LEFT: Upper Chrome Steel Ball Tray (上皿) with Realistic Visible Steel Balls */}
            <div className="flex flex-col gap-2 sm:col-span-4">
              <div className="pachinko-chrome-bezel rounded-2xl p-[2.5px]">
                <div className="rounded-[13px] bg-gradient-to-b from-[#090b12] via-[#121622] to-[#07090f] p-2.5 shadow-inner">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-semibold text-zinc-300">ถาดลูกเหล็กบน</span>
                    <span className="font-mono-num text-xl font-extrabold text-white">
                      {remainingBalls}
                    </span>
                  </div>
                  {/* Visual Gleaming Chrome Steel Balls sitting inside Upper Tray */}
                  <div
                    aria-hidden="true"
                    className="mt-2 flex min-h-[30px] flex-wrap content-center items-center gap-1 rounded-lg border border-white/10 bg-black/75 px-2 py-1.5 shadow-inner"
                  >
                    {upperTrayVisualBalls > 0 ? (
                      Array.from({ length: upperTrayVisualBalls }).map((_, i) => (
                        <span
                          key={i}
                          className="pachinko-steel-ball h-2.5 w-2.5 rounded-full"
                        />
                      ))
                    ) : (
                      <span className="text-[10px] text-amber-300/90">ถาดว่าง — หยอดเหรียญหรือเติมลูก</span>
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

              {/* Dual-Zone Electric Blue/Cyan Accent LED Strip (Matches Reference Photo Left Deck) */}
              <div
                aria-hidden="true"
                className="h-2 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(56,189,248,0.2), #38bdf8, #e0f2fe, #818cf8, rgba(129,140,248,0.15))',
                  boxShadow: '0 0 14px rgba(56,189,248,0.85), 0 0 26px rgba(129,140,248,0.55)',
                }}
              />
            </div>

            {/* CENTER: Iconic Big Illuminated Translucent CHANCE Push Button (チャンスボタン) */}
            <div className="flex flex-col items-center justify-center gap-2 sm:col-span-4">
              <div className="pachinko-chrome-bezel rounded-full p-[6px] shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
                {remainingBalls > 0 ? (
                  <button
                    type="button"
                    disabled={launchDisabled}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setHoldingLaunch(true);
                    }}
                    onPointerUp={() => setHoldingLaunch(false)}
                    onPointerLeave={() => setHoldingLaunch(false)}
                    onPointerCancel={() => setHoldingLaunch(false)}
                    aria-label="ปุ่ม CHANCE กดค้างเพื่อยิงลูกเหล็ก"
                    className={`animate-chance-dome relative flex h-24 w-24 cursor-pointer touch-none flex-col items-center justify-center rounded-full border-2 border-white/80 transition-transform duration-100 active:scale-95 disabled:opacity-45 sm:h-26 sm:w-26 ${
                      holdingLaunch ? 'scale-95 brightness-125' : 'hover:scale-[1.03]'
                    }`}
                    style={{
                      background: holdingLaunch
                        ? 'radial-gradient(circle at 38% 30%, #ffffff 0%, #f5d0fe 28%, #ec4899 68%, #6d28d9 100%)'
                        : 'radial-gradient(circle at 38% 28%, #ffffff 0%, #e9d5ff 32%, #a855f7 72%, #3b0764 100%)',
                    }}
                  >
                    {/* Inner Crystal Dome Highlight */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1.5 h-6 w-14 rounded-full bg-white/55 blur-[2px]"
                    />
                    <span
                      className="relative z-10 text-base font-black tracking-wider text-indigo-950 sm:text-lg"
                      style={{ textShadow: '0 1px 0 rgba(255,255,255,0.85)' }}
                    >
                      CHANCE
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
                    onClick={onRefillTray}
                    className="animate-chance-dome flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 text-zinc-950 shadow-xl transition-transform active:scale-95 disabled:opacity-45 sm:h-26 sm:w-26"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span className="text-xs font-black">เติมลูกเหล็ก</span>
                  </button>
                )}
              </div>

              <div className="text-center text-[11px] text-zinc-400">
                กดปุ่ม <strong className="text-pink-200">CHANCE</strong> ค้าง หรือกด{' '}
                <strong className="text-zinc-200">Spacebar</strong>
              </div>
            </div>

            {/* RIGHT: Authentic Brushed-Chrome Circular Pachinko Rotary Handle (ハンドル) */}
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
                      ? `0 0 28px ${character.accentGlow}, 0 8px 24px rgba(0,0,0,0.85)`
                      : '0 8px 24px rgba(0,0,0,0.85)',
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

                    {/* Brushed Mirror-Chrome Pachinko Handle Cap */}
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
                          boxShadow: `0 0 10px ${character.primaryColor}`,
                        }}
                      />
                      <div className="h-7 w-7 rounded-full border border-white/60 bg-gradient-to-br from-white via-zinc-300 to-zinc-600 shadow-inner" />
                    </div>
                  </div>
                </div>

                <div className="min-w-[84px] text-left">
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
                    className="mt-2 h-2 w-24 cursor-pointer touch-none accent-pink-500"
                  />
                </div>
              </div>

              {/* Dual-Zone Hot Pink/Magenta Accent LED Strip (Matches Reference Photo Right Deck) */}
              <div
                aria-hidden="true"
                className="h-2 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(244,114,182,0.18), #ff2e97, #fbcfe8, #ec4899, rgba(236,72,153,0.18))',
                  boxShadow: '0 0 14px rgba(255,46,151,0.88), 0 0 26px rgba(236,72,153,0.55)',
                }}
              />
            </div>
          </div>

          {/* LOWER CHROME HOPPER DECK: Speaker Grille + Gleaming Lower Ball Bin + Finish Action */}
          <div className="grid grid-cols-12 items-center gap-2.5 pt-1">
            <div className="pachinko-chrome-bezel col-span-3 hidden rounded-2xl p-[2px] sm:block">
              <div className="pachinko-speaker-mesh h-12 rounded-[14px]" />
            </div>

            <div className="pachinko-chrome-bezel col-span-12 rounded-2xl p-[2.5px] sm:col-span-6">
              <div className="relative overflow-hidden rounded-[13px] bg-gradient-to-b from-[#07080d] to-[#111521] px-3 py-2 shadow-inner">
                <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-400">
                  <span>ถาดเก็บลูกเหล็กล่าง (下皿)</span>
                  <span className="font-mono-num text-zinc-300">
                    สะสม {ballsLaunched} ลูก
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 flex flex-wrap items-center justify-center gap-1"
                >
                  {Array.from({ length: lowerHopperVisualBalls }).map((_, idx) => (
                    <span
                      key={idx}
                      className="pachinko-steel-ball h-2.5 w-2.5 rounded-full opacity-90"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-12 flex items-center justify-end sm:col-span-3">
              <button
                type="button"
                onClick={onFinishSession}
                disabled={ballsLaunched === 0 || isSettlingRound}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors disabled:opacity-70 whitespace-nowrap ${
                  isSettlingRound
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                    : 'border-white/20 bg-white/8 text-zinc-100 hover:bg-white/15 disabled:opacity-40'
                }`}
              >
                {isSettlingRound ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                    {roundState === 'SCORING'
                      ? 'กำลังคำนวณคะแนน...'
                      : `รอลูกจบ (${activeBalls})`}
                  </>
                ) : (
                  <>
                    <Flag className="h-3.5 w-3.5 text-amber-300" />
                    จบเกมและสรุปผล
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SERVICE DRAWER: Virtual Arcade Coin Slot + Configurable Steel Ball Release + 6 Fast Windmills */}
          <div className="grid grid-cols-1 gap-3 border-t border-white/12 pt-3 md:grid-cols-12">
            {/* ช่องหยอดเหรียญเสมือน (Digital Coin Acceptor พร้อมเหรียญทองหมุน 3 มิติ) */}
            <div className="relative flex flex-col justify-between gap-2.5 rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#1a0f2b]/95 to-[#120a1f]/95 p-3 shadow-inner md:col-span-5">
              {creditPopText && (
                <div
                  key={`pop-${coinAnimKey}`}
                  aria-live="polite"
                  className="animate-credit-float pointer-events-none absolute right-4 -top-2 z-20 rounded-md border border-amber-300/70 bg-amber-400/95 px-2 py-0.5 font-mono-num text-xs font-black text-zinc-950 shadow-[0_0_18px_rgba(251,191,36,0.9)]"
                >
                  {creditPopText}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                    <span>ช่องหยอดเหรียญจำลอง</span>
                    {remainingBalls <= 0 && (
                      <span className="text-[10px] font-extrabold text-rose-300">
                        · เติมเพื่อเล่นต่อ
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-300">
                    เครดิตที่หยอด{' '}
                    <strong className="font-mono-num text-amber-300">{coinsInserted}</strong> เหรียญ
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num text-emerald-300">+{ballsPerCoin} ลูก/เหรียญ</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={launchDisabled}
                  onClick={handleCoinSlotClick}
                  className={`group relative flex min-h-[46px] cursor-pointer items-center gap-2.5 overflow-visible rounded-xl border px-3.5 py-2 text-xs font-black text-zinc-950 shadow-lg transition-all active:scale-95 disabled:opacity-40 whitespace-nowrap shrink-0 ${
                    remainingBalls <= 0
                      ? 'border-amber-200 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 shadow-[0_0_22px_rgba(251,191,36,0.72)]'
                      : 'border-amber-300/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:brightness-110'
                  }`}
                >
                  {/* Illuminated Metallic Digital Coin Slot Bezel + Spinning Gold Coin */}
                  <span
                    aria-hidden="true"
                    className="relative flex h-8 w-4 items-center justify-center rounded-[5px] border border-amber-200/70 bg-zinc-950 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]"
                  >
                    <span
                      className={`block h-5 w-[3px] rounded-full transition-colors duration-200 ${
                        coinAnimating
                          ? 'bg-amber-300 shadow-[0_0_10px_#fde047]'
                          : 'bg-amber-500/75'
                      }`}
                    />
                    {coinAnimating && (
                      <span
                        key={`coin-${coinAnimKey}`}
                        className="animate-coin-spin-drop pointer-events-none absolute left-1/2 top-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-amber-100 bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-700 text-[9px] font-black text-amber-950 shadow-[0_0_14px_rgba(251,191,36,0.95)]"
                      >
                        ¥
                      </span>
                    )}
                  </span>
                  <div className="flex flex-col items-start leading-tight">
                    <span className="flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5 shrink-0" />
                      หยอดเหรียญ
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-amber-950/85">
                      +{ballsPerCoin} ลูกเหล็ก
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] text-zinc-400">ลูก/เหรียญ:</span>
                {COIN_BALL_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onBallsPerCoinChange(n)}
                    className={`min-h-[26px] cursor-pointer rounded-md px-2 py-0.5 font-mono-num text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      ballsPerCoin === n
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-white/8 text-zinc-300 hover:bg-white/15'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={ballsPerCoin}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(500, Number(e.target.value) || 1));
                    onBallsPerCoinChange(v);
                  }}
                  aria-label="กำหนดจำนวนลูกเหล็กต่อเหรียญเอง"
                  className="font-mono-num h-7 w-14 rounded-md border border-white/15 bg-zinc-950 px-1.5 text-center text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {/* กำหนดจำนวนปล่อยลูกเหล็กในตู้ + ความเร็วใบพัด 6 ตัว */}
            <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-cyan-400/25 bg-[#150c24]/85 p-3 md:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-cyan-200">
                    กำหนดจำนวนปล่อยลูกเหล็กในตู้
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    ปล่อยต่อเนื่องอัตโนมัติ หรือปรับความเร็วใบพัดตีลูกเหล็ก 6 ตัว
                  </div>
                </div>

                {isReleasingBatch ? (
                  <button
                    type="button"
                    onClick={onStopReleaseBatch}
                    className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-500/25 px-3 py-2 text-xs font-bold text-rose-100 transition-colors hover:bg-rose-500/35 whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    หยุดปล่อย ({queuedReleaseBalls})
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={launchDisabled || remainingBalls <= 0}
                    onClick={() => onReleaseBatch(releaseCount)}
                    className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3 py-2 text-xs font-bold text-zinc-950 shadow-md transition-transform active:scale-95 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    ปล่อย {Math.min(releaseCount, Math.max(1, remainingBalls))} ลูก
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {RELEASE_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onReleaseCountChange(n)}
                      className={`min-h-[26px] cursor-pointer rounded-md px-2 py-0.5 font-mono-num text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        releaseCount === n
                          ? 'bg-cyan-400 text-zinc-950'
                          : 'bg-white/8 text-zinc-300 hover:bg-white/15'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={releaseCount}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(200, Number(e.target.value) || 1));
                      onReleaseCountChange(v);
                    }}
                    aria-label="กำหนดจำนวนลูกเหล็กที่ต้องการปล่อยเอง"
                    className="font-mono-num h-7 w-14 rounded-md border border-white/15 bg-zinc-950 px-1.5 text-center text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 text-[11px]">
                  <Fan className="h-3.5 w-3.5 text-pink-300" />
                  <span className="text-zinc-400">ใบพัด:</span>
                  {[
                    { label: 'เร็ว', val: 1 },
                    { label: 'เทอร์โบ', val: 1.5 },
                    { label: 'ไฮเปอร์', val: 2.1 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onWindmillSpeedChange(opt.val)}
                      className={`min-h-[26px] cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        windmillSpeed === opt.val
                          ? 'bg-pink-500 text-white'
                          : 'bg-white/8 text-zinc-300 hover:bg-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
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

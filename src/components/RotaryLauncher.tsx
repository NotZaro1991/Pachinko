import { useEffect, useRef, useState } from 'react';
import { Coins } from 'lucide-react';
import type { RoundState } from '../game/cabinets/types';

export const BALLS_PER_COIN = 10;

interface RotaryLauncherProps {
  remainingBalls: number;
  coinsInserted: number;
  roundState: RoundState;
  disabled: boolean;
  onInsertCoins: (coinCount: number) => void;
}

const QUICK_COIN_PRESETS = [1, 3, 5, 10] as const;

/**
 * Bottom Cabinet Console — Dedicated Simulated Arcade Coin Slot ONLY.
 * All shooting, rotary power, batch release, windmill, and session-end controls
 * live exclusively in the unified Right Control Panel (zero duplicates).
 */
export function RotaryLauncher({
  remainingBalls,
  coinsInserted,
  roundState,
  disabled,
  onInsertCoins,
}: RotaryLauncherProps) {
  const isSettlingRound = roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING';
  const coinDisabled = disabled || isSettlingRound;

  const [coinAnimating, setCoinAnimating] = useState(false);
  const [coinAnimKey, setCoinAnimKey] = useState(0);
  const [creditPopText, setCreditPopText] = useState<string | null>(null);
  const coinLockUntilRef = useRef<number>(0);
  const coinTimerRef = useRef<number | null>(null);
  const creditPopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (coinTimerRef.current !== null) window.clearTimeout(coinTimerRef.current);
      if (creditPopTimerRef.current !== null) window.clearTimeout(creditPopTimerRef.current);
    };
  }, []);

  const triggerInsertCoins = (coinCount: number) => {
    if (coinDisabled) return;
    const now = performance.now();
    if (now < coinLockUntilRef.current) return;
    coinLockUntilRef.current = now + 240;

    onInsertCoins(coinCount);
    setCoinAnimKey((k) => k + 1);
    setCoinAnimating(true);
    setCreditPopText(`+${coinCount} เหรียญ (+${coinCount * BALLS_PER_COIN} ลูก)`);

    if (coinTimerRef.current !== null) window.clearTimeout(coinTimerRef.current);
    if (creditPopTimerRef.current !== null) window.clearTimeout(creditPopTimerRef.current);

    coinTimerRef.current = window.setTimeout(() => setCoinAnimating(false), 460);
    creditPopTimerRef.current = window.setTimeout(() => setCreditPopText(null), 1100);
  };

  return (
    <div className="font-kanit relative mx-auto mt-2 w-full max-w-[820px] select-none xl:max-w-[980px] 2xl:max-w-[1060px]">
      {/* Sleek Dark Arcade Coin Console Base directly below Cabinet Skin */}
      <div className="overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#130a29] via-[#0c071e] to-[#070514] shadow-[0_14px_34px_rgba(0,0,0,0.85)]">
        <div className="relative px-3 py-3 sm:px-4 sm:py-3.5">
          {/* Floating Credit Pop Notification */}
          {creditPopText && (
            <div
              key={`pop-${coinAnimKey}`}
              aria-live="polite"
              className="animate-credit-float pointer-events-none absolute right-4 -top-2 z-20 rounded-lg border border-amber-200 bg-amber-400 px-2.5 py-1 font-mono-num text-xs font-extrabold text-zinc-950 shadow-[0_0_18px_rgba(251,191,36,0.85)]"
            >
              {creditPopText}
            </div>
          )}

          <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-[#190f32] via-[#100824] to-[#0b071b] p-3 shadow-inner sm:flex-row sm:items-center sm:justify-between">
            {/* Left: Arcade Physical Coin Slot + Inserted Coin Readout */}
            <div className="flex items-center gap-3">
              {/* Authentic Arcade Recessed Metallic Coin Entry Plate */}
              <button
                type="button"
                disabled={coinDisabled}
                onClick={() => triggerInsertCoins(1)}
                aria-label="ช่องหยอดเหรียญตู้เกมจำลอง เติม 1 เหรียญ"
                className="cyber-3d-chrome-ring group relative flex h-14 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl p-[2.5px] transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="relative flex h-full w-full items-center justify-center rounded-[9px] bg-gradient-to-b from-slate-900 via-zinc-950 to-slate-900 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]">
                  <span
                    className={`block h-8 w-[4px] rounded-full transition-all duration-150 ${
                      coinAnimating
                        ? 'bg-amber-300 shadow-[0_0_12px_#fde047]'
                        : remainingBalls <= 0
                          ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                          : 'bg-amber-500/80 group-hover:bg-amber-300'
                    }`}
                  />
                  {coinAnimating && (
                    <span
                      key={`coin-${coinAnimKey}`}
                      className="animate-coin-spin-drop pointer-events-none absolute left-1/2 top-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-amber-100 bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-700 text-[8px] font-black text-amber-950 shadow-[0_0_14px_rgba(251,191,36,0.95)]"
                    >
                      เหรียญ
                    </span>
                  )}
                </span>
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-amber-200">
                  <span>ช่องหยอดเหรียญเกมจำลอง</span>
                  {remainingBalls <= 0 && (
                    <span className="text-xs font-bold text-rose-300">· ลูกเหล็กหมดแล้ว</span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                  <span>
                    หยอดแล้ว{' '}
                    <strong className="font-mono-num text-amber-300">
                      {coinsInserted.toLocaleString()}
                    </strong>{' '}
                    เหรียญ
                  </span>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span className="text-zinc-400">1 เหรียญ = {BALLS_PER_COIN} ลูกเหล็ก</span>
                </div>
              </div>
            </div>

            {/* Right: Main Insert Coin Button + Quick Presets (+1 / +3 / +5 / +10) */}
            <div className="flex flex-col gap-2 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={coinDisabled}
                  onClick={() => triggerInsertCoins(1)}
                  className={`coin-acceptor-plate flex min-h-[42px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-amber-200/80 px-4 py-1.5 text-xs font-extrabold text-zinc-950 transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap sm:flex-initial ${
                    remainingBalls <= 0 ? 'shadow-[0_0_20px_rgba(251,191,36,0.65)]' : ''
                  }`}
                >
                  <Coins className="h-4 w-4 shrink-0" />
                  <span>หยอดเหรียญเติมลูกเหล็ก</span>
                </button>

                <div className="grid grid-cols-4 gap-1.5">
                  {QUICK_COIN_PRESETS.map((coins) => (
                    <button
                      key={coins}
                      type="button"
                      disabled={coinDisabled}
                      onClick={() => triggerInsertCoins(coins)}
                      className="flex min-h-[42px] min-w-[44px] cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-purple-400/45 bg-[#170d30] px-2 font-mono-num text-xs font-bold text-amber-200 transition-all hover:border-amber-300 hover:bg-amber-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      +{coins}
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

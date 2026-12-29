import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

export type SlotSymbolId = 'seven' | 'durian' | 'coconut' | 'apple' | 'orange' | 'banana';

interface SlotSymbol {
  id: SlotSymbolId;
  label: string;
  shortLabel: string;
  color: string;
  glow: string;
  triplePoints: number;
  weight: number; // Sums to 100
}

// Exact Paytable per Specification:
// 777 x3 = +1,200 | ทุเรียน x3 = +800 | มะพร้าว x3 = +600
// แอปเปิล x3 = +400 | ส้ม x3 = +250 | กล้วย x3 = +150
// Any 2 matching = +50 | No match = 0
const SLOT_SYMBOLS: SlotSymbol[] = [
  {
    id: 'seven',
    label: '777',
    shortLabel: '777',
    color: '#fbbf24',
    glow: 'rgba(251,191,36,0.8)',
    triplePoints: 1200,
    weight: 8,
  },
  {
    id: 'durian',
    label: 'ทุเรียน',
    shortLabel: 'ทุเรียน',
    color: '#a3e635',
    glow: 'rgba(163,230,53,0.75)',
    triplePoints: 800,
    weight: 12,
  },
  {
    id: 'coconut',
    label: 'มะพร้าว',
    shortLabel: 'มะพร้าว',
    color: '#22d3ee',
    glow: 'rgba(34,211,238,0.75)',
    triplePoints: 600,
    weight: 16,
  },
  {
    id: 'apple',
    label: 'แอปเปิล',
    shortLabel: 'แอปเปิล',
    color: '#ff2e63',
    glow: 'rgba(255,46,99,0.75)',
    triplePoints: 400,
    weight: 19,
  },
  {
    id: 'orange',
    label: 'ส้ม',
    shortLabel: 'ส้ม',
    color: '#fb923c',
    glow: 'rgba(251,146,60,0.75)',
    triplePoints: 250,
    weight: 22,
  },
  {
    id: 'banana',
    label: 'กล้วย',
    shortLabel: 'กล้วย',
    color: '#fde047',
    glow: 'rgba(253,224,71,0.75)',
    triplePoints: 150,
    weight: 23,
  },
];

const TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((sum, s) => sum + s.weight, 0);

export function NeonSlotIcon({
  id,
  className = 'h-14 w-14 sm:h-16 sm:w-16',
}: {
  id: SlotSymbolId;
  className?: string;
}) {
  switch (id) {
    case 'seven':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="neon777Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7cc" />
              <stop offset="48%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ff2e63" />
            </linearGradient>
          </defs>
          <rect
            x="4"
            y="10"
            width="56"
            height="44"
            rx="11"
            fill="rgba(251,191,36,0.16)"
            stroke="#fbbf24"
            strokeWidth="2.6"
          />
          <text
            x="32"
            y="41"
            textAnchor="middle"
            fill="url(#neon777Grad)"
            stroke="#fef08a"
            strokeWidth="1"
            fontSize="24"
            fontWeight="900"
            fontFamily="Orbitron, sans-serif"
          >
            777
          </text>
        </svg>
      );

    case 'banana':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 44C23 49 39 45 48 31C52 24 52 17 49 12C46 19 42 26 35 32C28 38 19 39 13 38C11 40 12 43 14 44Z"
            fill="rgba(253,224,71,0.34)"
            stroke="#fde047"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M48 12L51 9" stroke="#a3e635" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M22 41C31 40 39 35 45 25" stroke="#fef9c3" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'orange':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="35"
            r="18"
            fill="rgba(251,146,60,0.34)"
            stroke="#fb923c"
            strokeWidth="2.8"
          />
          <circle cx="32" cy="35" r="12" stroke="#fdba74" strokeWidth="1.6" strokeDasharray="3 3" />
          <path d="M32 17V11" stroke="#a3e635" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M32 14C37 9 44 10 46 15C41 18 36 18 32 14Z"
            fill="rgba(74,222,128,0.38)"
            stroke="#4ade80"
            strokeWidth="2.2"
          />
          <path d="M23 28C24 25 27 23 30 23" stroke="#fff7ed" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 21C27 16 17 18 15 29C13 40 21 53 28 53C30 53 31 51.5 32 51.5C33 51.5 34 53 36 53C43 53 51 40 49 29C47 18 37 16 32 21Z"
            fill="rgba(255,46,99,0.34)"
            stroke="#ff2e63"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M32 21C32 16 34 12 37 10" stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M33 15C38 11 45 12 46 17C41 20 36 19 33 15Z"
            fill="rgba(52,211,153,0.36)"
            stroke="#34d399"
            strokeWidth="2.1"
          />
          <path d="M22 28C21 32 22 36 24 39" stroke="#ffe4e6" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'durian':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 12L36 17L42 15L43 21L49 23L47 29L52 34L47 39L49 45L43 47L41 53L35 51L32 56L29 51L23 53L21 47L15 45L17 39L12 34L17 29L15 23L21 21L22 15L28 17L32 12Z"
            fill="rgba(163,230,53,0.3)"
            stroke="#a3e635"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M32 12V7" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M26 27C29 24 35 24 38 27C41 31 40 40 32 45C24 40 23 31 26 27Z"
            fill="rgba(250,204,21,0.48)"
            stroke="#fde047"
            strokeWidth="2"
          />
        </svg>
      );

    case 'coconut':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="35"
            r="18"
            fill="rgba(34,211,238,0.26)"
            stroke="#22d3ee"
            strokeWidth="2.8"
          />
          <ellipse
            cx="32"
            cy="35"
            rx="12.5"
            ry="12.5"
            fill="rgba(236,254,255,0.32)"
            stroke="#ecfeff"
            strokeWidth="2.2"
          />
          <path d="M36 27L46 11L52 13" stroke="#f472b6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 37C27 40 37 40 40 37" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

function pickWeightedSymbol(): SlotSymbol {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const sym of SLOT_SYMBOLS) {
    r -= sym.weight;
    if (r <= 0) return sym;
  }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
}

function getNeighborSymbol(sym: SlotSymbol, delta: -1 | 1): SlotSymbol {
  const idx = SLOT_SYMBOLS.findIndex((s) => s.id === sym.id);
  const nextIdx = (idx + delta + SLOT_SYMBOLS.length) % SLOT_SYMBOLS.length;
  return SLOT_SYMBOLS[nextIdx];
}

function evaluateReels(reels: [SlotSymbol, SlotSymbol, SlotSymbol]): {
  points: number;
  tier: FreeGameTier;
  summary: string;
  matchedIndices: number[];
} {
  const [a, b, c] = reels;
  if (a.id === b.id && b.id === c.id) {
    const tier: FreeGameTier = a.id === 'seven' || a.id === 'durian' ? 'jackpot' : 'great';
    return {
      points: a.triplePoints,
      tier,
      summary: `เรียงครบ 3 ช่อง! ${a.label} ×3`,
      matchedIndices: [0, 1, 2],
    };
  }
  if (a.id === b.id) {
    return {
      points: 50,
      tier: 'good',
      summary: `เหมือน 2 ช่อง (${a.label} ×2)`,
      matchedIndices: [0, 1],
    };
  }
  if (b.id === c.id) {
    return {
      points: 50,
      tier: 'good',
      summary: `เหมือน 2 ช่อง (${b.label} ×2)`,
      matchedIndices: [1, 2],
    };
  }
  if (a.id === c.id) {
    return {
      points: 50,
      tier: 'good',
      summary: `เหมือน 2 ช่อง (${a.label} ×2)`,
      matchedIndices: [0, 2],
    };
  }
  return {
    points: 0,
    tier: 'normal',
    summary: 'ไม่ตรงกันในรอบนี้ (+0 แต้ม)',
    matchedIndices: [],
  };
}

export function MiniSlotGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>([
    SLOT_SYMBOLS[0],
    SLOT_SYMBOLS[0],
    SLOT_SYMBOLS[0],
  ]);
  const [spinningFlags, setSpinningFlags] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [hasSpun, setHasSpun] = useState(false);
  const [bulbPhase, setBulbPhase] = useState(0);
  const [statusLabel, setStatusLabel] = useState(
    'กดปุ่ม SPIN เพื่อหมุนสล็อตผลไม้นีออน 3 วงล้อ ลุ้น 777 สูงสุด +1,200 แต้ม!'
  );

  const lockedRef = useRef(false);
  const intervalsRef = useRef<number[]>([]);
  const timeoutsRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Chasing arcade frame marquee bulbs
  useEffect(() => {
    const iv = window.setInterval(
      () => setBulbPhase((p) => (p + 1) % 2),
      spinningFlags.some(Boolean) ? 140 : 420
    );
    return () => window.clearInterval(iv);
  }, [spinningFlags]);

  const cleanupTimers = () => {
    intervalsRef.current.forEach((id) => window.clearInterval(id));
    intervalsRef.current = [];
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  };

  useEffect(() => {
    cleanupTimers();
    lockedRef.current = false;
    setHasSpun(false);
    setMatchedIndices([]);
    setSpinningFlags([false, false, false]);
    setStatusLabel('กดปุ่ม SPIN เพื่อหมุนสล็อตผลไม้นีออน 3 วงล้อ ลุ้น 777 สูงสุด +1,200 แต้ม!');
    return cleanupTimers;
  }, [roundId]);

  const handleSpin = () => {
    if (disabled || lockedRef.current || hasSpun) return;
    lockedRef.current = true;
    setHasSpun(true);
    setMatchedIndices([]);
    setSpinningFlags([true, true, true]);
    setStatusLabel('วงล้อทั้ง 3 กำลังหมุน... ลุ้นเรียงสัญลักษณ์เหมือนกัน!');
    soundEngine.ensureContext();
    soundEngine.playLaunch(0.75);

    const target: [SlotSymbol, SlotSymbol, SlotSymbol] = [
      pickWeightedSymbol(),
      pickWeightedSymbol(),
      pickWeightedSymbol(),
    ];

    const reelIntervals: [number, number, number] = [0, 0, 0];
    for (let r = 0; r < 3; r++) {
      const iv = window.setInterval(() => {
        const randSym = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
        setReels((prev) => {
          const next = [...prev] as [SlotSymbol, SlotSymbol, SlotSymbol];
          next[r] = randSym;
          return next;
        });
        if (r === 0) {
          soundEngine.playSlotSpinTick();
        }
      }, 70 + r * 12);
      reelIntervals[r] = iv;
      intervalsRef.current.push(iv);
    }

    const stopDelays = [900, 1500, 2150];
    stopDelays.forEach((delay, idx) => {
      const t = window.setTimeout(() => {
        window.clearInterval(reelIntervals[idx]);
        setReels((prev) => {
          const next = [...prev] as [SlotSymbol, SlotSymbol, SlotSymbol];
          next[idx] = target[idx];
          return next;
        });
        setSpinningFlags((prev) => {
          const next = [...prev] as [boolean, boolean, boolean];
          next[idx] = false;
          return next;
        });
        soundEngine.playSlotReelStop(idx);

        if (idx === 1 && target[0].id === target[1].id) {
          setStatusLabel(`ลุ้นระทึก! ${target[0].label} ตรงกัน 2 วงล้อแล้ว — ลุ้นวงล้อที่ 3!`);
        }

        if (idx === 2) {
          const evaluation = evaluateReels(target);
          setMatchedIndices(evaluation.matchedIndices);
          setStatusLabel(
            evaluation.points > 0
              ? `${evaluation.summary} · รับ +${evaluation.points.toLocaleString()} แต้ม!`
              : 'ไม่ตรงกันในรอบนี้ (+0 แต้ม)'
          );
          if (evaluation.tier === 'jackpot') {
            soundEngine.playSuperFeverActivate();
          } else if (evaluation.tier === 'great') {
            soundEngine.playBonusActivate();
          } else if (evaluation.points > 0) {
            soundEngine.playGateHit('normal');
          } else {
            soundEngine.playPerfectStop('miss');
          }

          const finishTimeout = window.setTimeout(() => {
            onCompleteRef.current({
              roundId,
              gameId: 'mini_slot',
              gameTitle: 'สล็อตผลไม้นีออน 3 วงล้อ',
              points: evaluation.points,
              tier: evaluation.tier,
              summary: evaluation.summary,
              detail: `${target[0].label} | ${target[1].label} | ${target[2].label}`,
              createdAtMs: Date.now(),
            });
          }, 820);
          timeoutsRef.current.push(finishTimeout);
        }
      }, delay);
      timeoutsRef.current.push(t);
    });
  };

  const isAnySpinning = spinningFlags.some(Boolean);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>สล็อตผลไม้นีออน 3 วงล้อ · กล้วย · ส้ม · แอปเปิล · มะพร้าว · ทุเรียน · 777</span>
        </div>
        <p className="mt-2 text-sm font-medium text-zinc-200">{statusLabel}</p>
      </div>

      {/* 2.5D Glossy Neon Arcade Slot Cabinet with Chasing Perimeter LED Bulbs */}
      <div className="w-full max-w-2xl rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#250e42] via-[#130829] to-[#0a0418] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_28px_rgba(251,191,36,0.22)] sm:p-5">
        {/* Top Chasing Bulbs Row */}
        <div className="mb-2.5 flex items-center justify-between px-2">
          {Array.from({ length: 13 }).map((_, i) => {
            const lit = (i + bulbPhase) % 2 === 0;
            return (
              <span
                key={i}
                className="h-2 w-2 rounded-full transition-opacity duration-150 sm:h-2.5 sm:w-2.5"
                style={{
                  backgroundColor: lit ? '#fde047' : '#78350f',
                  boxShadow: lit ? '0 0 8px #fde047, 0 0 14px #f59e0b' : 'none',
                }}
              />
            );
          })}
        </div>

        {/* 3-Reel Illuminated Window + Center Payline */}
        <div className="relative rounded-xl border-2 border-amber-300/65 bg-[#060311] p-2.5 shadow-[inset_0_8px_24px_rgba(0,0,0,0.92)] sm:p-3.5">
          {/* Center Golden Payline Indicator Arrows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 items-center justify-between px-0.5"
          >
            <div className="h-0 w-0 border-y-[7px] border-l-[10px] border-y-transparent border-l-amber-300 drop-shadow-[0_0_6px_#fbbf24]" />
            <div className="h-[2px] flex-1 bg-gradient-to-r from-amber-300/45 via-pink-400/30 to-amber-300/45" />
            <div className="h-0 w-0 border-y-[7px] border-r-[10px] border-y-transparent border-r-amber-300 drop-shadow-[0_0_6px_#fbbf24]" />
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            {reels.map((sym, idx) => {
              const isSpinning = spinningFlags[idx];
              const isMatched = matchedIndices.includes(idx);
              const prevSym = getNeighborSymbol(sym, -1);
              const nextSym = getNeighborSymbol(sym, 1);

              return (
                <div
                  key={idx}
                  className={`relative flex flex-col items-center justify-between overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#1a0d38] via-[#100826] to-[#1a0d38] px-1.5 py-2 transition-all duration-150 ${
                    isSpinning
                      ? 'border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                      : isMatched
                        ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
                        : 'border-purple-400/45'
                  }`}
                >
                  {/* Top Faded Reel Peek */}
                  <div className="pointer-events-none scale-75 opacity-25">
                    <NeonSlotIcon id={prevSym.id} className="h-8 w-8" />
                  </div>

                  {/* Active Center Symbol on Payline */}
                  <div
                    className={`relative z-10 my-1 flex flex-col items-center transition-transform duration-150 ${
                      isSpinning ? 'scale-90 blur-[1px]' : isMatched ? 'scale-110' : 'scale-100'
                    }`}
                    style={{ filter: `drop-shadow(0 0 12px ${sym.glow})` }}
                  >
                    <NeonSlotIcon id={sym.id} className="h-14 w-14 sm:h-16 sm:w-16" />
                    <span
                      className="mt-1 text-center text-xs font-black leading-tight sm:text-sm"
                      style={{ color: sym.color }}
                    >
                      {sym.label}
                    </span>
                  </div>

                  {/* Bottom Faded Reel Peek */}
                  <div className="pointer-events-none scale-75 opacity-25">
                    <NeonSlotIcon id={nextSym.id} className="h-8 w-8" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Chasing Bulbs Row */}
        <div className="mt-2.5 flex items-center justify-between px-2">
          {Array.from({ length: 13 }).map((_, i) => {
            const lit = (i + bulbPhase + 1) % 2 === 0;
            return (
              <span
                key={i}
                className="h-2 w-2 rounded-full transition-opacity duration-150 sm:h-2.5 sm:w-2.5"
                style={{
                  backgroundColor: lit ? '#f472b6' : '#581c87',
                  boxShadow: lit ? '0 0 8px #f472b6, 0 0 14px #ec4899' : 'none',
                }}
              />
            );
          })}
        </div>

        {/* Glossy 3D SPIN CTA Button */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            disabled={disabled || hasSpun}
            onClick={handleSpin}
            className="inline-flex min-h-[52px] min-w-[230px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-amber-200 bg-gradient-to-b from-[#ff3b9a] via-[#e11d74] to-[#9d174d] px-8 py-2.5 text-base font-black tracking-wide text-white shadow-[0_5px_0_#500724,0_0_24px_rgba(236,72,153,0.55)] transition-transform hover:brightness-110 active:translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5 text-amber-200" />
            {isAnySpinning ? 'กำลังหมุนวงล้อ...' : hasSpun ? 'สรุปผลรางวัล...' : 'SPIN · หมุนสล็อตเลย!'}
          </button>
        </div>

        {/* Exact Transparent Paytable (Visible Before Spinning) */}
        <div className="mt-4 rounded-xl border border-purple-400/30 bg-[#080417] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
            <span className="text-amber-300">ตารางอัตราจ่ายรางวัลสล็อตผลไม้นีออน</span>
            <span className="text-pink-300">เหมือน 2 ช่อง = +50 · ไม่ตรง = +0</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SLOT_SYMBOLS.map((sym) => (
              <div
                key={sym.id}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#130a2b] px-2.5 py-1.5"
              >
                <div className="shrink-0" style={{ filter: `drop-shadow(0 0 6px ${sym.glow})` }}>
                  <NeonSlotIcon id={sym.id} className="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="truncate text-xs font-black leading-tight"
                    style={{ color: sym.color }}
                  >
                    {sym.label} ×3
                  </div>
                  <div className="font-mono-num text-xs font-black text-amber-300">
                    +{sym.triplePoints.toLocaleString()} แต้ม
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

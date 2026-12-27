import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

type SlotSymbolId = 'seven' | 'durian' | 'coconut' | 'apple' | 'orange' | 'banana';

interface SlotSymbol {
  id: SlotSymbolId;
  label: string;
  rarityLabel: string;
  color: string;
  glow: string;
  triplePoints: number;
  pairPoints: number;
  weight: number; // Sums to 100 for exact % per reel
}

const SLOT_SYMBOLS: SlotSymbol[] = [
  {
    id: 'seven',
    label: 'เซเว่นทอง 777',
    rarityLabel: 'ตำนาน',
    color: '#fbbf24',
    glow: 'rgba(251,191,36,0.75)',
    triplePoints: 1200,
    pairPoints: 300,
    weight: 6,
  },
  {
    id: 'durian',
    label: 'ทุเรียนนีออน',
    rarityLabel: 'หายากมาก',
    color: '#a3e635',
    glow: 'rgba(163,230,53,0.72)',
    triplePoints: 820,
    pairPoints: 230,
    weight: 10,
  },
  {
    id: 'coconut',
    label: 'มะพร้าวนีออน',
    rarityLabel: 'หายาก',
    color: '#22d3ee',
    glow: 'rgba(34,211,238,0.72)',
    triplePoints: 620,
    pairPoints: 190,
    weight: 15,
  },
  {
    id: 'apple',
    label: 'แอปเปิลนีออน',
    rarityLabel: 'พิเศษ',
    color: '#ff2e63',
    glow: 'rgba(255,46,99,0.72)',
    triplePoints: 480,
    pairPoints: 160,
    weight: 20,
  },
  {
    id: 'orange',
    label: 'ส้มนีออน',
    rarityLabel: 'นำโชค',
    color: '#fb923c',
    glow: 'rgba(251,146,60,0.72)',
    triplePoints: 380,
    pairPoints: 140,
    weight: 24,
  },
  {
    id: 'banana',
    label: 'กล้วยนีออน',
    rarityLabel: 'ทั่วไป',
    color: '#fde047',
    glow: 'rgba(253,224,71,0.72)',
    triplePoints: 300,
    pairPoints: 120,
    weight: 25,
  },
];

const TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((sum, s) => sum + s.weight, 0);

function NeonSlotIcon({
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
            <linearGradient id="neon777" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7cc" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ff4d94" />
            </linearGradient>
          </defs>
          <rect
            x="4"
            y="10"
            width="56"
            height="44"
            rx="10"
            fill="rgba(251,191,36,0.12)"
            stroke="#fbbf24"
            strokeWidth="2.4"
          />
          <text
            x="32"
            y="41"
            textAnchor="middle"
            fill="url(#neon777)"
            stroke="#fef08a"
            strokeWidth="0.9"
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
            d="M15 44C23 48 39 44 47 31C51 24 51 17 48 13C46 19 42 26 35 32C28 38 20 39 14 38C12 40 13 43 15 44Z"
            fill="rgba(253,224,71,0.22)"
            stroke="#fde047"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M47 13L50 10"
            stroke="#a3e635"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M23 41C31 40 39 35 44 26"
            stroke="#fef9c3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'orange':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="35"
            r="18"
            fill="rgba(251,146,60,0.22)"
            stroke="#fb923c"
            strokeWidth="2.8"
          />
          <circle cx="32" cy="35" r="12" stroke="#fdba74" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M32 17V11" stroke="#a3e635" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M32 14C37 9 44 10 46 15C41 18 36 18 32 14Z"
            fill="rgba(74,222,128,0.28)"
            stroke="#4ade80"
            strokeWidth="2.2"
          />
          <path d="M23 28C24 25 27 23 30 23" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 21C27 16 17 18 15 29C13 40 21 53 28 53C30 53 31 51.5 32 51.5C33 51.5 34 53 36 53C43 53 51 40 49 29C47 18 37 16 32 21Z"
            fill="rgba(255,46,99,0.24)"
            stroke="#ff2e63"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M32 21C32 16 34 12 37 10" stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M33 15C38 11 45 12 46 17C41 20 36 19 33 15Z"
            fill="rgba(52,211,153,0.25)"
            stroke="#34d399"
            strokeWidth="2.1"
          />
          <path d="M22 28C21 32 22 36 24 39" stroke="#ffe4e6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'durian':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 12L36 17L42 15L43 21L49 23L47 29L52 34L47 39L49 45L43 47L41 53L35 51L32 56L29 51L23 53L21 47L15 45L17 39L12 34L17 29L15 23L21 21L22 15L28 17L32 12Z"
            fill="rgba(163,230,53,0.22)"
            stroke="#a3e635"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M32 12V7" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M26 27C29 24 35 24 38 27C41 31 40 40 32 45C24 40 23 31 26 27Z"
            fill="rgba(250,204,21,0.34)"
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
            fill="rgba(34,211,238,0.2)"
            stroke="#22d3ee"
            strokeWidth="2.8"
          />
          <ellipse
            cx="32"
            cy="35"
            rx="12.5"
            ry="12.5"
            fill="rgba(236,254,255,0.22)"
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

function evaluateReels(reels: [SlotSymbol, SlotSymbol, SlotSymbol]): {
  points: number;
  tier: FreeGameTier;
  summary: string;
} {
  const [a, b, c] = reels;
  if (a.id === b.id && b.id === c.id) {
    const tier: FreeGameTier = a.id === 'seven' || a.id === 'durian' ? 'jackpot' : 'great';
    return {
      points: a.triplePoints,
      tier,
      summary: `เรียงครบ 3 ช่อง! ${a.label} ×3`,
    };
  }
  if (a.id === b.id || b.id === c.id || a.id === c.id) {
    const matched = a.id === b.id ? a : b.id === c.id ? b : a;
    return {
      points: matched.pairPoints,
      tier: 'good',
      summary: `คู่เหมือน ${matched.label} ×2`,
    };
  }
  return {
    points: 80,
    tier: 'normal',
    summary: 'โบนัสปลอบใจสล็อตผลไม้นีออน',
  };
}

export function MiniSlotGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>([
    SLOT_SYMBOLS[0],
    SLOT_SYMBOLS[1],
    SLOT_SYMBOLS[3],
  ]);
  const [spinningFlags, setSpinningFlags] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [hasSpun, setHasSpun] = useState(false);
  const [statusLabel, setStatusLabel] = useState('กดปุ่มหมุนสล็อตผลไม้นีออนเพื่อลุ้น 3 วงล้อ');

  const lockedRef = useRef(false);
  const intervalsRef = useRef<number[]>([]);
  const timeoutsRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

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
    setSpinningFlags([false, false, false]);
    setStatusLabel('กดปุ่มหมุนสล็อตผลไม้นีออนเพื่อลุ้น 3 วงล้อ');
    return cleanupTimers;
  }, [roundId]);

  const handleSpin = () => {
    if (disabled || lockedRef.current || hasSpun) return;
    lockedRef.current = true;
    setHasSpun(true);
    setSpinningFlags([true, true, true]);
    setStatusLabel('กำลังหมุนวงล้อผลไม้นีออน... ลุ้นเรียง 3 ช่อง!');
    soundEngine.ensureContext();
    soundEngine.playLaunch(0.7);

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
      }, 75 + r * 10);
      reelIntervals[r] = iv;
      intervalsRef.current.push(iv);
    }

    const stopDelays = [780, 1280, 1820];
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
        soundEngine.playPinHit(4.2 + idx * 1.2);

        if (idx === 1 && target[0].id === target[1].id) {
          setStatusLabel(`ลุ้นสุดขีด! ${target[0].label} ตรงกัน 2 ช่องแล้ว!`);
        }

        if (idx === 2) {
          const evaluation = evaluateReels(target);
          setStatusLabel(`${evaluation.summary} · +${evaluation.points.toLocaleString()} แต้ม!`);
          if (evaluation.tier === 'jackpot') {
            soundEngine.playSuperFeverActivate();
          } else if (evaluation.tier === 'great') {
            soundEngine.playBonusActivate();
          } else {
            soundEngine.playGateHit('normal');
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
          }, 560);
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
        <div className="text-xs font-bold tracking-wider text-amber-300">
          สล็อตผลไม้นีออน 3 วงล้อ · กล้วย · ส้ม · แอปเปิล · มะพร้าว · ทุเรียน · 777
        </div>
        <p className="mt-1 text-sm text-zinc-200">{statusLabel}</p>
      </div>

      {/* 2.5D Solid Arcade Slot Housing */}
      <div className="w-full max-w-xl rounded-2xl border-2 border-amber-400/50 bg-[#0d0820] p-4 shadow-[0_16px_38px_rgba(0,0,0,0.82)]">
        {/* 3 Spinning Neon Reels */}
        <div className="grid grid-cols-3 gap-3 rounded-xl border border-purple-400/35 bg-[#070412] p-3 shadow-inner">
          {reels.map((sym, idx) => (
            <div
              key={idx}
              className={`relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#1a1038] via-[#110a26] to-[#0b071a] p-2 transition-all duration-150 ${
                spinningFlags[idx]
                  ? 'border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.32)]'
                  : 'border-amber-300/45'
              }`}
              style={{
                boxShadow: spinningFlags[idx] ? undefined : `inset 0 0 22px ${sym.glow.replace('0.72', '0.18').replace('0.75', '0.2')}`,
              }}
            >
              <div
                className={`transition-transform ${
                  spinningFlags[idx] ? 'scale-90 blur-[0.8px]' : 'scale-100'
                }`}
                style={{ filter: `drop-shadow(0 0 10px ${sym.glow})` }}
              >
                <NeonSlotIcon id={sym.id} />
              </div>
              <span
                className="mt-1.5 text-center text-[11px] font-extrabold leading-tight"
                style={{ color: sym.color }}
              >
                {sym.label}
              </span>
              <span className="font-mono-num text-[9px] font-semibold text-zinc-400">
                โอกาส {sym.weight}%
              </span>
            </div>
          ))}
        </div>

        {/* Spin Button */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            disabled={disabled || hasSpun}
            onClick={handleSpin}
            className="inline-flex min-h-[48px] min-w-[210px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-amber-200/80 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-6 py-2.5 text-sm font-black text-zinc-950 shadow-[0_8px_22px_rgba(251,191,36,0.35)] transition-transform hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {isAnySpinning ? 'กำลังหมุนวงล้อ...' : hasSpun ? 'สรุปผลรางวัล...' : 'หมุนสล็อตเลย!'}
          </button>
        </div>

        {/* Explicit Odds & Payout Ratio Table */}
        <div className="mt-4 rounded-xl border border-white/10 bg-[#080516] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
            <span className="text-amber-300">ตารางอัตราส่วนโอกาสออกและรางวัล</span>
            <span className="text-zinc-400">โอกาสต่อวงล้อ (รวม 100%)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SLOT_SYMBOLS.map((sym) => {
              const pct = Math.round((sym.weight / TOTAL_WEIGHT) * 100);
              return (
                <div
                  key={sym.id}
                  className="flex items-center gap-2 rounded-lg border border-white/8 bg-[#120b2a] px-2 py-1.5"
                >
                  <div
                    className="shrink-0"
                    style={{ filter: `drop-shadow(0 0 6px ${sym.glow})` }}
                  >
                    <NeonSlotIcon id={sym.id} className="h-8 w-8" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="truncate text-[10px] font-extrabold"
                        style={{ color: sym.color }}
                      >
                        {sym.label}
                      </span>
                      <span className="font-mono-num shrink-0 rounded bg-white/8 px-1 py-0.5 text-[9px] font-bold text-zinc-200">
                        {pct}%
                      </span>
                    </div>
                    <div className="font-mono-num mt-0.5 text-[9px] text-zinc-300">
                      ×3 = +{sym.triplePoints.toLocaleString()} · ×2 = +{sym.pairPoints}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

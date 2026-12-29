import { useEffect, useRef, useState } from 'react';
import { RotateCw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface WheelSegment {
  label: string;
  sublabel?: string;
  points: number;
  tier: FreeGameTier;
  color: string;
  accent: string;
  textColor: string;
  weight: number;
}

// Exact 8 Slices per Specification:
// +50, +100, +150, +200, +300, +500, +750, JACKPOT +1,000
const WHEEL_SEGMENTS: WheelSegment[] = [
  {
    label: '1,000',
    sublabel: 'JACKPOT',
    points: 1000,
    tier: 'jackpot',
    color: '#f59e0b',
    accent: '#fef08a',
    textColor: '#140a24',
    weight: 6,
  },
  {
    label: '+50',
    points: 50,
    tier: 'normal',
    color: '#1e1b4b',
    accent: '#818cf8',
    textColor: '#e2e8f0',
    weight: 16,
  },
  {
    label: '+300',
    points: 300,
    tier: 'great',
    color: '#0284c7',
    accent: '#7dd3fc',
    textColor: '#ffffff',
    weight: 13,
  },
  {
    label: '+100',
    points: 100,
    tier: 'normal',
    color: '#3b0764',
    accent: '#d8b4fe',
    textColor: '#f3e8ff',
    weight: 16,
  },
  {
    label: '+750',
    points: 750,
    tier: 'jackpot',
    color: '#db2777',
    accent: '#fbcfe8',
    textColor: '#ffffff',
    weight: 8,
  },
  {
    label: '+150',
    points: 150,
    tier: 'good',
    color: '#1d4ed8',
    accent: '#93c5fd',
    textColor: '#ffffff',
    weight: 15,
  },
  {
    label: '+500',
    points: 500,
    tier: 'great',
    color: '#059669',
    accent: '#6ee7b7',
    textColor: '#ffffff',
    weight: 11,
  },
  {
    label: '+200',
    points: 200,
    tier: 'good',
    color: '#7e22ce',
    accent: '#e9d5ff',
    textColor: '#ffffff',
    weight: 15,
  },
];

const SEGMENT_COUNT = WHEEL_SEGMENTS.length;
const SLICE_DEG = 360 / SEGMENT_COUNT;
const SPIN_DURATION_MS = 3800;

function pickWeightedIndex(): number {
  const total = WHEEL_SEGMENTS.reduce((acc, seg) => acc + seg.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    r -= WHEEL_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return 1;
}

function describeWedge(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number
): string {
  const rad1 = ((startDeg - 90) * Math.PI) / 180;
  const rad2 = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(rad1);
  const y1 = cy + radius * Math.sin(rad1);
  const x2 = cx + radius * Math.cos(rad2);
  const y2 = cy + radius * Math.sin(rad2);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
}

export function LuckyWheelGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [hasSpun, setHasSpun] = useState(false);
  const [pointerKick, setPointerKick] = useState(false);
  const [bulbStep, setBulbStep] = useState(0);
  const [winSegmentIdx, setWinSegmentIdx] = useState<number | null>(null);
  const [resultText, setResultText] = useState(
    'กดปุ่ม SPIN เพื่อหมุนวงล้อโบนัสนีออน 8 ช่อง ลุ้น JACKPOT +1,000 แต้ม!'
  );

  const lockedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const kickTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Chasing LED bulbs around the outer golden bezel
  useEffect(() => {
    const iv = window.setInterval(() => setBulbStep((s) => (s + 1) % 2), spinning ? 130 : 380);
    return () => window.clearInterval(iv);
  }, [spinning]);

  const cleanupAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (kickTimerRef.current !== null) {
      window.clearTimeout(kickTimerRef.current);
      kickTimerRef.current = null;
    }
  };

  useEffect(() => {
    cleanupAnimation();
    lockedRef.current = false;
    setRotationDeg(0);
    setSpinning(false);
    setHasSpun(false);
    setPointerKick(false);
    setWinSegmentIdx(null);
    setResultText('กดปุ่ม SPIN เพื่อหมุนวงล้อโบนัสนีออน 8 ช่อง ลุ้น JACKPOT +1,000 แต้ม!');
    return cleanupAnimation;
  }, [roundId]);

  const handleSpinWheel = () => {
    if (disabled || lockedRef.current || hasSpun) return;
    lockedRef.current = true;
    setHasSpun(true);
    setSpinning(true);
    setWinSegmentIdx(null);
    setResultText('วงล้อโบนัสนีออนกำลังหมุนแรง... ลุ้นหยุดตรงช่องรางวัลใหญ่!');
    soundEngine.ensureContext();
    soundEngine.playLaunch(0.85);

    const winIndex = pickWeightedIndex();
    const segment = WHEEL_SEGMENTS[winIndex];
    // Wedge i spans [i * 45, (i+1) * 45] clockwise from 12 o'clock.
    // Rotating clockwise by (360 - wedgeCenterDeg) places wedge i directly under the 12 o'clock pointer!
    const wedgeCenterDeg = winIndex * SLICE_DEG + SLICE_DEG / 2;
    const safeOffset = (Math.random() - 0.5) * 16;
    const targetAngle = 6 * 360 + (360 - wedgeCenterDeg) + safeOffset;

    const startTime = performance.now();
    let lastPegSlot = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      // Smooth realistic friction deceleration curve
      const eased = 1 - Math.pow(1 - progress, 4);
      const currentDeg = targetAngle * eased;
      setRotationDeg(currentDeg);

      const currentPegSlot = Math.floor(currentDeg / SLICE_DEG);
      if (currentPegSlot > lastPegSlot) {
        lastPegSlot = currentPegSlot;
        soundEngine.playWheelTick(1 - progress);
        setPointerKick(true);
        if (kickTimerRef.current !== null) window.clearTimeout(kickTimerRef.current);
        kickTimerRef.current = window.setTimeout(() => setPointerKick(false), 65);
      }

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setSpinning(false);
        setWinSegmentIdx(winIndex);
        setResultText(
          segment.points === 1000
            ? 'JACKPOT! วงล้อหยุดตรงช่อง +1,000 แต้ม!'
            : `วงล้อหยุดตรงช่อง +${segment.points.toLocaleString()} แต้ม!`
        );
        if (segment.tier === 'jackpot') {
          soundEngine.playSuperFeverActivate();
        } else if (segment.tier === 'great') {
          soundEngine.playBonusActivate();
        } else {
          soundEngine.playGateHit('normal');
        }

        finishTimerRef.current = window.setTimeout(() => {
          onCompleteRef.current({
            roundId,
            gameId: 'lucky_wheel',
            gameTitle: 'วงล้อโบนัสนีออน',
            points: segment.points,
            tier: segment.tier,
            summary:
              segment.points === 1000
                ? 'JACKPOT วงล้อทองคำ +1,000 แต้ม!'
                : `วงล้อหยุดที่ช่อง +${segment.points.toLocaleString()} แต้ม`,
            detail: segment.sublabel ? `ช่อง ${segment.sublabel} ทองคำ` : `ช่องรางวัล ${segment.label}`,
            createdAtMs: Date.now(),
          });
        }, 820);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/50 bg-purple-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-purple-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>วงล้อโบนัสนีออน 8 ช่อง · +50 ถึง JACKPOT +1,000</span>
        </div>
        <p className="mt-2 text-sm font-medium text-zinc-200">{resultText}</p>
      </div>

      {/* 2.5D Neon Prize Wheel Stage with Chasing Golden Rim Bulbs & Animated Pointer */}
      <div className="relative flex items-center justify-center py-3">
        {/* Top Golden Pointer Arrow (kicks on peg crossing) */}
        <div
          aria-hidden="true"
          className="absolute -top-0.5 left-1/2 z-30 origin-top -translate-x-1/2 transition-transform duration-75"
          style={{
            transform: `translateX(-50%) rotate(${pointerKick ? -16 : 0}deg)`,
            filter: 'drop-shadow(0 4px 12px rgba(251,191,36,0.9))',
          }}
        >
          <div className="h-0 w-0 border-x-[14px] border-t-[26px] border-x-transparent border-t-amber-300" />
          <div className="mx-auto -mt-[26px] h-0 w-0 border-x-[7px] border-t-[14px] border-x-transparent border-t-white" />
        </div>

        {/* Outer Glossy Metallic Golden Rim with 24 Chasing LED Bulbs */}
        <div className="relative rounded-full border-4 border-amber-300 bg-gradient-to-b from-[#4a1d96] via-[#1c0b3d] to-[#0b051d] p-4 shadow-[0_18px_44px_rgba(0,0,0,0.88),0_0_32px_rgba(251,191,36,0.35)]">
          {/* 24 Perimeter LED Bulbs */}
          {Array.from({ length: 24 }).map((_, i) => {
            const angleRad = (i * 15 * Math.PI) / 180;
            const pctX = 50 + 47.6 * Math.cos(angleRad);
            const pctY = 50 + 47.6 * Math.sin(angleRad);
            const lit = (i + bulbStep) % 2 === 0;
            return (
              <span
                key={i}
                aria-hidden="true"
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${pctX}%`,
                  top: `${pctY}%`,
                  backgroundColor: lit ? '#fef08a' : '#f472b6',
                  boxShadow: lit ? '0 0 10px #fde047' : '0 0 6px #ec4899',
                }}
              />
            );
          })}

          <svg
            viewBox="0 0 280 280"
            className="h-64 w-64 sm:h-72 sm:w-72"
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              willChange: 'transform',
            }}
            aria-label="วงล้อโบนัสนีออน 8 ช่อง"
          >
            {WHEEL_SEGMENTS.map((seg, i) => {
              const startDeg = i * SLICE_DEG;
              const endDeg = (i + 1) * SLICE_DEG;
              const midDeg = startDeg + SLICE_DEG / 2;
              const textRad = ((midDeg - 90) * Math.PI) / 180;
              const tx = 140 + 88 * Math.cos(textRad);
              const ty = 140 + 88 * Math.sin(textRad);
              const subX = 140 + 62 * Math.cos(textRad);
              const subY = 140 + 62 * Math.sin(textRad);
              const pegRad = ((startDeg - 90) * Math.PI) / 180;
              const px = 140 + 126 * Math.cos(pegRad);
              const py = 140 + 126 * Math.sin(pegRad);
              const isWinner = winSegmentIdx === i;

              return (
                <g key={i}>
                  <path
                    d={describeWedge(140, 140, 130, startDeg, endDeg)}
                    fill={seg.color}
                    stroke={isWinner ? '#ffffff' : '#fef08a'}
                    strokeWidth={isWinner ? '4' : '1.8'}
                    strokeOpacity={isWinner ? '1' : '0.65'}
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill={seg.textColor}
                    fontSize={seg.points === 1000 ? '16' : '15'}
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg}, ${tx}, ${ty})`}
                  >
                    {seg.label}
                  </text>
                  {seg.sublabel && (
                    <text
                      x={subX}
                      y={subY}
                      fill="#78350f"
                      fontSize="8.5"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midDeg}, ${subX}, ${subY})`}
                    >
                      {seg.sublabel}
                    </text>
                  )}
                  {/* Metallic Divider Peg */}
                  <circle cx={px} cy={py} r="4" fill="#fef08a" stroke="#78350f" strokeWidth="1.2" />
                </g>
              );
            })}

            {/* Center Golden Crown Hub */}
            <circle cx="140" cy="140" r="28" fill="#180a33" stroke="#fbbf24" strokeWidth="4.5" />
            <circle cx="140" cy="140" r="21" fill="#f59e0b" />
            <text
              x="140"
              y="141"
              fill="#140a24"
              fontSize="11"
              fontWeight="900"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              SPIN
            </text>
          </svg>
        </div>
      </div>

      {/* Glossy 3D SPIN CTA */}
      <div className="mt-4">
        <button
          type="button"
          disabled={disabled || hasSpun}
          onClick={handleSpinWheel}
          className="inline-flex min-h-[52px] min-w-[230px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-amber-200 bg-gradient-to-b from-[#ff3b9a] via-[#e11d74] to-[#9d174d] px-8 py-2.5 text-base font-black tracking-wide text-white shadow-[0_5px_0_#500724,0_0_24px_rgba(236,72,153,0.55)] transition-transform hover:brightness-110 active:translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCw className={`h-5 w-5 text-amber-200 ${spinning ? 'animate-spin' : ''}`} />
          {spinning ? 'กำลังหมุนวงล้อ...' : hasSpun ? 'สรุปผลรางวัล...' : 'SPIN · หมุนวงล้อโบนัส!'}
        </button>
      </div>
    </div>
  );
}

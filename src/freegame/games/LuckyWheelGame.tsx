import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface WheelSegment {
  label: string;
  points: number;
  tier: FreeGameTier;
  color: string;
  textColor: string;
  weight: number;
}

const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: '1,000', points: 1000, tier: 'jackpot', color: '#f59e0b', textColor: '#18181b', weight: 6 },
  { label: '100', points: 100, tier: 'normal', color: '#1e1b4b', textColor: '#e2e8f0', weight: 18 },
  { label: '400', points: 400, tier: 'great', color: '#0284c7', textColor: '#ffffff', weight: 12 },
  { label: '150', points: 150, tier: 'good', color: '#3b0764', textColor: '#e9d5ff', weight: 18 },
  { label: '600', points: 600, tier: 'jackpot', color: '#7e22ce', textColor: '#fef08a', weight: 9 },
  { label: '80', points: 80, tier: 'normal', color: '#0f172a', textColor: '#cbd5e1', weight: 15 },
  { label: '300', points: 300, tier: 'great', color: '#0891b2', textColor: '#ffffff', weight: 12 },
  { label: '200', points: 200, tier: 'good', color: '#312e81', textColor: '#bae6fd', weight: 14 },
];

const SEGMENT_COUNT = WHEEL_SEGMENTS.length;
const SLICE_DEG = 360 / SEGMENT_COUNT;
const SPIN_DURATION_MS = 3400;

function pickWeightedIndex(): number {
  const total = WHEEL_SEGMENTS.reduce((acc, seg) => acc + seg.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    r -= WHEEL_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return 1;
}

function describeWedge(cx: number, cy: number, radius: number, startDeg: number, endDeg: number): string {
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
  const [resultText, setResultText] = useState('กดปุ่มหมุนวงล้อโบนัส ลุ้นสูงสุด +1,000 แต้ม!');
  const lockedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const cleanupAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  };

  useEffect(() => {
    cleanupAnimation();
    lockedRef.current = false;
    setRotationDeg(0);
    setSpinning(false);
    setHasSpun(false);
    setResultText('กดปุ่มหมุนวงล้อโบนัส ลุ้นสูงสุด +1,000 แต้ม!');
    return cleanupAnimation;
  }, [roundId]);

  const handleSpinWheel = () => {
    if (disabled || lockedRef.current || hasSpun) return;
    lockedRef.current = true;
    setHasSpun(true);
    setSpinning(true);
    setResultText('วงล้อกำลังหมุน... ลุ้นรางวัลใหญ่!');
    soundEngine.ensureContext();
    soundEngine.playLaunch(0.8);

    const winIndex = pickWeightedIndex();
    const segment = WHEEL_SEGMENTS[winIndex];
    // Wedge i spans [i * 45, (i+1) * 45] clockwise from 12 o'clock.
    // Rotating wheel clockwise by (360 - centerDeg) aligns that exact wedge under the 12 o'clock pointer!
    const wedgeCenterDeg = winIndex * SLICE_DEG + SLICE_DEG / 2;
    const safeOffset = (Math.random() - 0.5) * 14;
    const targetAngle = 5 * 360 + (360 - wedgeCenterDeg) + safeOffset;

    const startTime = performance.now();
    let lastPegSlot = 0;

    // 60fps requestAnimationFrame ease-out spin: immune to CSS transition batching bugs
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 4);
      const currentDeg = targetAngle * eased;
      setRotationDeg(currentDeg);

      const currentPegSlot = Math.floor(currentDeg / SLICE_DEG);
      if (currentPegSlot > lastPegSlot) {
        lastPegSlot = currentPegSlot;
        soundEngine.playPinHit(2.2 + (1 - progress) * 2.5);
      }

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setSpinning(false);
        setResultText(`หยุดตรงช่อง +${segment.points.toLocaleString()} แต้ม!`);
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
            gameTitle: 'Lucky Wheel · วงล้อโบนัสนีออน',
            points: segment.points,
            tier: segment.tier,
            summary: `วงล้อหยุดที่ +${segment.points.toLocaleString()} แต้ม`,
            detail: segment.tier === 'jackpot' ? 'ช่องแจ็กพอตทองคำ' : `ช่องโบนัส ${segment.label}`,
            createdAtMs: Date.now(),
          });
        }, 520);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 text-center">
        <div className="text-xs font-bold tracking-wider text-purple-300">
          วงล้อโบนัสนำโชค 8 ช่อง
        </div>
        <p className="mt-1 text-sm text-zinc-200">{resultText}</p>
      </div>

      {/* 2.5D Neon Wheel Container with Golden 12-o'clock Pointer */}
      <div className="relative flex items-center justify-center py-2">
        {/* Top Golden Pointer Arrow */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(251,191,36,0.75)]"
        >
          <div className="h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-amber-300" />
        </div>

        {/* Outer Solid Metallic Rim */}
        <div className="rounded-full border-4 border-purple-400/60 bg-[#0d071d] p-2 shadow-[0_14px_38px_rgba(0,0,0,0.85),0_0_24px_rgba(168,85,247,0.28)]">
          <svg
            viewBox="0 0 260 260"
            className="h-60 w-60 sm:h-68 sm:w-68"
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              willChange: 'transform',
            }}
            aria-label="วงล้อโบนัส 8 ช่อง"
          >
            {WHEEL_SEGMENTS.map((seg, i) => {
              const startDeg = i * SLICE_DEG;
              const endDeg = (i + 1) * SLICE_DEG;
              const midDeg = startDeg + SLICE_DEG / 2;
              const textRad = ((midDeg - 90) * Math.PI) / 180;
              const tx = 130 + 82 * Math.cos(textRad);
              const ty = 130 + 82 * Math.sin(textRad);

              return (
                <g key={i}>
                  <path
                    d={describeWedge(130, 130, 122, startDeg, endDeg)}
                    fill={seg.color}
                    stroke="#cbd5e1"
                    strokeWidth="1.5"
                    strokeOpacity="0.4"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill={seg.textColor}
                    fontSize="15"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg}, ${tx}, ${ty})`}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
            {/* Center Metallic Hub */}
            <circle cx="130" cy="130" r="24" fill="#140929" stroke="#fbbf24" strokeWidth="3.5" />
            <text
              x="130"
              y="131"
              fill="#fbbf24"
              fontSize="11"
              fontWeight="900"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              ฟีเวอร์
            </text>
          </svg>
        </div>
      </div>

      <div className="mt-4">
        <button
          type="button"
          disabled={disabled || hasSpun}
          onClick={handleSpinWheel}
          className="inline-flex min-h-[48px] min-w-[210px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-purple-200/75 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-black text-white shadow-[0_8px_24px_rgba(168,85,247,0.4)] transition-transform hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
          {spinning ? 'กำลังหมุนวงล้อ...' : hasSpun ? 'สรุปผลรางวัล...' : 'หมุนวงล้อโบนัส'}
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { GoddessCharacter } from '../types/game';

interface BonusChallengeModalProps {
  character: GoddessCharacter;
  onComplete: (awardedPoints: number, feverBoost: number, label: string) => void;
}

export function BonusChallengeModal({ character, onComplete }: BonusChallengeModalProps) {
  const [cursorPos, setCursorPos] = useState(10);
  const [stopped, setStopped] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const dirRef = useRef(1);
  const posRef = useRef(10);
  const rafRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);
  const lastRef = useRef<number>(performance.now());

  useEffect(() => {
    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (stopped) return;
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;
      posRef.current += dirRef.current * 145 * dt;
      if (posRef.current >= 96) {
        posRef.current = 96;
        dirRef.current = -1;
      } else if (posRef.current <= 4) {
        posRef.current = 4;
        dirRef.current = 1;
      }
      setCursorPos(posRef.current);
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [stopped]);

  const handleStrike = () => {
    if (stopped) return;
    setStopped(true);
    const dist = Math.abs(posRef.current - 50);
    let pts = 150;
    let fever = 18;
    let label = 'โบนัสพรศักดิ์สิทธิ์ · +150 แต้ม';
    if (dist <= 7) {
      pts = 400;
      fever = 35;
      label = 'ตีผนึกทองคำสมบูรณ์แบบ · +400 แต้ม';
    } else if (dist <= 17) {
      pts = 250;
      fever = 25;
      label = 'ตีผนึกศาลเจ้ายอดเยี่ยม · +250 แต้ม';
    }
    setResultText(label);
    completeTimerRef.current = window.setTimeout(() => {
      completeTimerRef.current = null;
      onComplete(pts, fever, label);
    }, 950);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="มินิเกมโบนัสโคมไฟศักดิ์สิทธิ์"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-pink-400/35 bg-[#0e071a] p-6 shadow-2xl"
        style={{
          boxShadow: `0 0 46px ${character.accentGlow}`,
        }}
      >
        <div className="flex items-center gap-4">
          <img
            src={character.imagePath}
            alt={character.name}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-xl border border-pink-400/35 object-cover object-top"
          />
          <div>
            <div className="text-xs font-medium text-amber-300">ภารกิจพิเศษช่องโบนัส</div>
            <h2 className="font-display text-xl font-bold text-white">ตีผนึกโคมไฟศักดิ์สิทธิ์</h2>
          </div>
        </div>

        <p className="mt-4 text-sm text-zinc-300">
          {character.dialogues.bonus} กดหยุดลูกแก้วแสงให้ตรงโซนทองคำตรงกลางเพื่อรับสูงสุด{' '}
          <strong className="font-mono-num text-amber-300">+400 แต้ม</strong> และเร่งเกจฟีเวอร์!
        </p>

        {/* Timing Bar */}
        <div className="mt-6">
          <div className="relative h-12 w-full overflow-hidden rounded-xl border border-pink-400/25 bg-[#160b28]">
            {/* Great zone */}
            <div
              className="absolute inset-y-0 bg-purple-500/30"
              style={{ left: '33%', width: '34%' }}
            />
            {/* Perfect golden center zone */}
            <div
              className="absolute inset-y-0 border-x border-amber-300/75 bg-amber-400/35"
              style={{ left: '43%', width: '14%' }}
            />
            {/* Moving Spirit Orb */}
            <div
              className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg"
              style={{
                left: `${cursorPos}%`,
                background: `radial-gradient(circle, #ffffff, ${character.primaryColor})`,
                boxShadow: `0 0 18px ${character.primaryColor}`,
              }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-zinc-400">
            <span>+150 แต้ม</span>
            <span className="font-semibold text-amber-300">โซนกลาง +400 แต้ม</span>
            <span>+150 แต้ม</span>
          </div>
        </div>

        {resultText ? (
          <div className="mt-6 rounded-xl border border-amber-400/40 bg-amber-500/15 py-3 text-center font-mono-num text-sm font-bold text-amber-200">
            {resultText}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStrike}
            className="mt-6 w-full cursor-pointer rounded-xl py-3.5 text-sm font-bold text-zinc-950 transition-transform active:scale-95"
            style={{
              background: `linear-gradient(135deg, ${character.primaryColor}, #fbbf24)`,
            }}
          >
            กดตีผนึกโคมไฟทันที!
          </button>
        )}
      </div>
    </div>
  );
}

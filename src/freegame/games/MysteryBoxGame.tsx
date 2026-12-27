import { useEffect, useMemo, useRef, useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface MysteryChest {
  boxName: string;
  accent: string;
  points: number;
  tier: FreeGameTier;
  rewardName: string;
}

const BOX_SHELLS = [
  { boxName: 'หีบมังกรทอง', accent: '#fbbf24' },
  { boxName: 'หีบซากุระ', accent: '#c084fc' },
  { boxName: 'หีบคริสตัลฟ้า', accent: '#22d3ee' },
  { boxName: 'หีบจันทรา', accent: '#60a5fa' },
];

function buildMysteryBoxes(): MysteryChest[] {
  const rewards: Array<{ points: number; tier: FreeGameTier; rewardName: string }> = [
    { points: 750, tier: 'jackpot', rewardName: 'ขุมทรัพย์ทองคำแจ็กพอต' },
    { points: 400, tier: 'great', rewardName: 'อัญมณีแห่งโชคลาภ' },
    { points: 220, tier: 'good', rewardName: 'ถุงเหรียญอาร์เคด' },
    { points: 100, tier: 'normal', rewardName: 'เครื่องรางนำโชค' },
  ];

  for (let i = rewards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rewards[i];
    rewards[i] = rewards[j];
    rewards[j] = tmp;
  }

  return BOX_SHELLS.map((shell, idx) => ({
    ...shell,
    ...rewards[idx],
  }));
}

export function MysteryBoxGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const chests = useMemo(() => buildMysteryBoxes(), [roundId]);
  const [openedIdx, setOpenedIdx] = useState<number | null>(null);
  const [revealAll, setRevealAll] = useState(false);
  const lockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setOpenedIdx(null);
    setRevealAll(false);
    lockedRef.current = false;
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [roundId]);

  const handleOpenBox = (idx: number) => {
    if (disabled || lockedRef.current || openedIdx !== null) return;
    lockedRef.current = true;
    setOpenedIdx(idx);
    soundEngine.ensureContext();
    soundEngine.playUiClick();

    const chosen = chests[idx];

    const t1 = window.setTimeout(() => {
      setRevealAll(true);
      if (chosen.tier === 'jackpot') {
        soundEngine.playSuperFeverActivate();
      } else if (chosen.tier === 'great') {
        soundEngine.playBonusActivate();
      } else {
        soundEngine.playGateHit('normal');
      }
    }, 380);

    const t2 = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'mystery_box',
        gameTitle: 'กล่องสมบัติปริศนา',
        points: chosen.points,
        tier: chosen.tier,
        summary: `${chosen.rewardName}`,
        detail: `เปิด${chosen.boxName}`,
        createdAtMs: Date.now(),
      });
    }, 1020);

    timersRef.current.push(t1, t2);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-5 text-center">
        <div className="text-xs font-bold tracking-wider text-sky-300">
          กล่องสมบัติปริศนา · เลือกเปิดกล่องปริศนา 1 ใน 4 ใบ
        </div>
        <p className="mt-1 text-sm text-zinc-200">
          {openedIdx === null
            ? 'เลือกหีบสมบัติ 1 กล่อง เพื่อเปิดรับคะแนนโบนัสสูงสุด +750 แต้ม'
            : 'เปิดกล่องสมบัติเรียบร้อยแล้ว กำลังแสดงรางวัลทุกกล่อง...'}
        </p>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-2 gap-3.5 sm:grid-cols-4">
        {chests.map((chest, idx) => {
          const isPicked = openedIdx === idx;
          const isRevealed = isPicked || revealAll;
          return (
            <button
              key={`${roundId}-${idx}`}
              type="button"
              disabled={disabled || openedIdx !== null}
              onClick={() => handleOpenBox(idx)}
              className={`group relative flex min-h-[178px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#1a1038] via-[#120b29] to-[#0a071a] p-3.5 text-center shadow-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-default ${
                openedIdx === null
                  ? 'border-purple-400/40 hover:-translate-y-1.5 hover:border-cyan-300/80 active:scale-95'
                  : isPicked
                    ? 'scale-105'
                    : 'border-white/15 opacity-75'
              }`}
              style={{
                borderColor: isPicked ? chest.accent : undefined,
                boxShadow: isPicked ? `0 0 24px ${chest.accent}55` : undefined,
              }}
            >
              <div className="text-[11px] font-extrabold text-zinc-200">{chest.boxName}</div>

              {!isRevealed ? (
                <div className="my-2 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300/50 bg-[#23144d] shadow-inner transition-transform duration-200 group-hover:scale-110">
                  <Gift className="h-8 w-8" style={{ color: chest.accent }} />
                </div>
              ) : (
                <div className="my-2 flex flex-col items-center">
                  <Sparkles className="h-6 w-6" style={{ color: chest.accent }} />
                  <div
                    className="font-mono-num mt-1 text-2xl font-black"
                    style={{ color: chest.accent }}
                  >
                    +{chest.points}
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold text-zinc-200">
                    {chest.rewardName}
                  </div>
                </div>
              )}

              <div className="text-[10px] font-bold text-cyan-200/90">
                {isPicked ? 'กล่องที่คุณเลือก' : isRevealed ? 'รางวัลในกล่อง' : 'กดเปิดกล่อง'}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

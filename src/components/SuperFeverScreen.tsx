import { useState } from 'react';
import { FIVE_GODDESSES } from '../data/characters';
import type { CharacterId } from '../types/game';

interface SuperFeverScreenProps {
  bonusBalls: number;
  durationSec: number;
  onCompleteHarmony: (awardedBonus: number) => void;
}

export function SuperFeverScreen({
  bonusBalls,
  durationSec,
  onCompleteHarmony,
}: SuperFeverScreenProps) {
  const [activatedIds, setActivatedIds] = useState<CharacterId[]>([]);
  const [completed, setCompleted] = useState(false);

  const harmonyGoddesses = FIVE_GODDESSES.slice(0, 5);
  const nextExpected = harmonyGoddesses[activatedIds.length];

  const handleTapGoddess = (id: CharacterId) => {
    if (completed) return;
    if (nextExpected && id === nextExpected.id) {
      const nextList = [...activatedIds, id];
      setActivatedIds(nextList);
      if (nextList.length === harmonyGoddesses.length) {
        setCompleted(true);
      }
    }
  };

  const bonusPoints = completed ? 1000 : activatedIds.length * 150;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6">
      <div className="w-full overflow-hidden rounded-3xl border border-amber-400/40 bg-[#0e071a]/95 p-6 shadow-[0_0_65px_rgba(244,114,182,0.28)] md:p-8">
        <div className="text-center">
          <div className="text-xs font-semibold tracking-widest text-amber-300">
            ซูเปอร์ฟีเวอร์ · มหาพิธีรวมพลังห้าเทพธิดา
          </div>
          <h1 className="font-display mt-2 text-3xl font-bold text-white md:text-4xl">
            ประสานพลังห้าเทพธิดา โอเวอร์ไดรฟ์
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-300">
            {completed
              ? 'เทพธิดาทั้งห้าประสานพลังสมบูรณ์แบบ! รับโบนัสซูเปอร์ฮาร์โมนี +1,000 แต้ม และเข้าสู่โหมดซูเปอร์ฟีเวอร์คูณ 3 เท่า'
              : `ปลุกพลังโบนัสห้าเทพธิดา: แตะตราประทับเทพธิดาที่เรืองแสงตามลำดับ (${
                  nextExpected ? `องค์ถัดไป: ${nextExpected.name}` : ''
                })`}
          </p>
        </div>

        {/* Five Featured Goddesses Animated Formation */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {harmonyGoddesses.map((g, idx) => {
            const isActivated = activatedIds.includes(g.id);
            const isTarget = !completed && nextExpected?.id === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleTapGoddess(g.id)}
                className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                  isActivated
                    ? 'border-amber-300 shadow-lg'
                    : isTarget
                      ? 'animate-fever-pulse border-pink-400 ring-2 ring-pink-400/60'
                      : 'border-white/10 opacity-70 hover:opacity-95'
                }`}
                style={{
                  boxShadow: isActivated
                    ? `0 0 28px ${g.accentGlow}`
                    : isTarget
                      ? `0 0 24px ${g.accentGlow}`
                      : undefined,
                }}
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                  <img
                    src={g.imagePath}
                    alt={`${g.name} ซูเปอร์ฟีเวอร์`}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-top transition-transform duration-300 ${
                      isActivated ? 'scale-105' : 'group-hover:scale-103'
                    }`}
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-3 pt-8">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span>0{idx + 1}</span>
                    <span>{isActivated ? 'ตื่นพลังแล้ว' : isTarget ? 'แตะปลุกพลัง' : 'รอคิว'}</span>
                  </div>
                  <div className="font-display mt-0.5 text-base font-bold text-white">
                    {g.name}{' '}
                    <span className="text-xs font-normal text-zinc-300">{g.japaneseName}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Rewards Bar & Action */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
            <span>
              ตัวคูณ <strong className="font-mono-num text-amber-300">3.0×</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              ลูกเหล็กโบนัส <strong className="font-mono-num text-emerald-300">+{bonusBalls}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              ระยะเวลา <strong className="font-mono-num text-sky-300">{durationSec} วิ</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              โบนัสประสานพลัง{' '}
              <strong className="font-mono-num text-pink-300">+{bonusPoints} แต้ม</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onCompleteHarmony(bonusPoints)}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-amber-400 via-pink-400 to-sky-400 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0"
          >
            {completed ? 'เริ่มซูเปอร์ฟีเวอร์ 3× ทันที' : 'ข้ามตราประทับและเข้าซูเปอร์ฟีเวอร์'}
          </button>
        </div>
      </div>
    </div>
  );
}

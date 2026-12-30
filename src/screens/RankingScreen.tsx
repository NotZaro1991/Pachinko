import { useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { FIVE_GODDESSES, GODDESS_MAP } from '../data/characters';
import type { CharacterId, LeaderboardEntry, PlayerProfile } from '../types/game';

interface RankingScreenProps {
  entries: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  profile: PlayerProfile;
  onRefresh: () => void;
}

export function RankingScreen({
  entries,
  loading,
  error,
  profile,
  onRefresh,
}: RankingScreenProps) {
  const [filterChar, setFilterChar] = useState<'all' | CharacterId>('all');

  const filtered =
    filterChar === 'all' ? entries : entries.filter((e) => e.characterId === filterChar);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-widest uppercase text-amber-300">
            หอเกียรติยศที่ตรวจสอบโดยเซิร์ฟเวอร์
          </div>
          <h1 className="font-display mt-1 text-3xl sm:text-4xl font-extrabold text-color-gold">
            กระดานอันดับโลก
          </h1>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-pink-400/25 bg-pink-500/10 px-4 text-xs font-semibold text-pink-100 transition-transform hover:bg-pink-500/20 active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          รีเฟรชอันดับ
        </button>
      </div>

      {/* Character Filter Bar */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-pink-400/20 bg-[#0d0718] p-1.5 sm:flex-wrap">
        <button
          type="button"
          onClick={() => setFilterChar('all')}
          className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
            filterChar === 'all'
              ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          เทพธิดาทั้งหมด
        </button>
        {FIVE_GODDESSES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setFilterChar(g.id)}
            className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              filterChar === g.id
                ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5 shadow-xl sm:p-6">
        {error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            ไม่สามารถโหลดกระดานอันดับได้: {error}
          </div>
        ) : loading ? (
          <p className="py-10 text-center text-sm text-zinc-400">
            กำลังโหลดอันดับผู้เล่นที่ยืนยันแล้ว...
          </p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-zinc-300">ยังไม่มีสถิติที่บันทึกไว้สำหรับตัวกรองนี้</p>
            <p className="mt-1 text-xs text-zinc-500">
              เล่นปาจิงโกะให้จบรอบเพื่อบันทึกคะแนนและครองอันดับที่ #1 ได้ทันที
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-zinc-400">
                  <th className="pb-3 font-medium">อันดับ</th>
                  <th className="pb-3 font-medium">ผู้เล่น</th>
                  <th className="pb-3 font-medium">เทพธิดา</th>
                  <th className="pb-3 font-medium">คะแนนที่ยืนยัน</th>
                  <th className="pb-3 font-medium">คอมโบ</th>
                  <th className="pb-3 font-medium">ลูกเหล็ก</th>
                  <th className="pb-3 text-right font-medium">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((entry, idx) => {
                  const g = GODDESS_MAP[entry.characterId];
                  const isMe = entry.userId === profile.uid;
                  return (
                    <tr
                      key={entry.id}
                      className={isMe ? 'bg-pink-500/15 text-white' : 'text-zinc-200'}
                    >
                      <td className="font-mono-num py-3.5 font-bold">
                        <span
                          className={
                            idx === 0
                              ? 'text-amber-300'
                              : idx === 1
                                ? 'text-zinc-200'
                                : idx === 2
                                  ? 'text-orange-300'
                                  : 'text-zinc-500'
                          }
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="py-3.5 font-semibold">
                        {entry.displayName}
                        {isMe && <span className="ml-2 text-xs text-pink-300">(คุณ)</span>}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={g.imagePath}
                            alt={g.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-7 w-7 rounded-md object-cover object-top"
                          />
                          <span className="text-xs text-zinc-300">{g.name}</span>
                        </div>
                      </td>
                      <td className="font-mono-num py-3.5 text-base font-extrabold text-color-gold">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="font-mono-num py-3.5 text-pink-300">{entry.maxCombo}×</td>
                      <td className="font-mono-num py-3.5 text-zinc-400">{entry.ballsLaunched}</td>
                      <td className="py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ยืนยันแล้ว
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

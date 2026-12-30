import { CheckCircle2, Cog, Home, RotateCcw, Trophy } from 'lucide-react';
import { DigitalLedReadout } from '../components/DigitalScoreBoard';
import { COLLECTIBLES, GODDESS_MAP } from '../data/characters';
import { CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import type { RoundLedgerSnapshot } from '../game/cabinets/types';
import type { ScreenId, SessionResult } from '../types/game';

interface ResultsScreenProps {
  result: SessionResult | null;
  roundLedger?: RoundLedgerSnapshot | null;
  onPlayAgain: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export function ResultsScreen({ result, roundLedger, onPlayAgain, onNavigate }: ResultsScreenProps) {
  if (!result) {
    return (
      <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-color-prism">
          ยังไม่มีบันทึกผลการเล่น
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          ยิงลูกเหล็กบนกระดานปาจิงโกะแล้วกดจบเกมเพื่อดูสรุปคะแนนที่ตรวจสอบแล้ว
        </p>
        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 cursor-pointer rounded-xl bg-pink-500 px-6 py-3 text-sm font-semibold text-white hover:bg-pink-400"
        >
          เริ่มเล่นเลย
        </button>
      </div>
    );
  }

  const goddess = GODDESS_MAP[result.characterId];
  const playedCabinet = roundLedger
    ? CABINET_CONFIG_MAP[roundLedger.cabinetId]
    : null;
  const unlockedColItems = COLLECTIBLES.filter((c) =>
    result.newlyUnlockedCollectibles.includes(c.id)
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6">
      <div
        className="overflow-hidden rounded-3xl border border-pink-400/25 bg-[#0d0719]/92 shadow-2xl"
        style={{
          boxShadow: `0 0 44px ${goddess.accentGlow.replace(/0\.\d+\)/, '0.28)')}`,
        }}
      >
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          {/* Victory Goddess Portrait */}
          <div className="relative min-h-[300px] overflow-hidden md:col-span-5">
            <img
              src={goddess.imagePath}
              alt={`ชัยชนะของ ${goddess.name}`}
              referrerPolicy="no-referrer"
              className="animate-goddess-victory h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0719] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#0d0719]" />
          </div>

          {/* Session Summary */}
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
                <span className="font-bold text-color-sakura">สรุปผลการเล่น · {goddess.name}</span>
                {result.serverVerified && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    ยืนยันจากเซิร์ฟเวอร์แล้ว
                  </span>
                )}
              </div>

              <div className="mt-3">
                <DigitalLedReadout
                  value={result.score}
                  label="คะแนนสุทธิรอบนี้"
                  sublabel="แต้ม"
                  color="gold"
                  size="xl"
                  minDigits={6}
                  align="left"
                />
              </div>

              <p className="mt-3 text-sm italic font-medium text-pink-200">
                “{goddess.dialogues.victory}”
              </p>

              {/* Core Stats */}
              <div className="mt-6 grid grid-cols-3 gap-4 border-y border-white/10 py-4">
                <div>
                  <div className="text-xs text-zinc-400">ลูกเหล็กที่ยิง</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
                    {result.ballsLaunched}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">คอมโบสูงสุด</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-pink-300">
                    {result.maxCombo}×
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">จำนวนฟีเวอร์</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-amber-300">
                    {result.feverCount + result.superFeverCount}
                  </div>
                </div>
              </div>

              {/* Gate Breakdown */}
              <div className="mt-4 grid grid-cols-5 gap-2 text-center">
                {[
                  ['เริ่มต้น', result.hits.normal],
                  ['เทพธิดา', result.hits.character],
                  ['โบนัส', result.hits.bonus],
                  ['ฟีเวอร์', result.hits.fever],
                  ['ซูเปอร์', result.hits.super],
                ].map(([label, count]) => (
                  <div key={String(label)} className="rounded-lg bg-white/5 py-2">
                    <div className="text-[10px] text-zinc-400">{label}</div>
                    <div className="font-mono-num mt-0.5 text-sm font-bold text-zinc-100">
                      {count}
                    </div>
                  </div>
                ))}
              </div>

              {/* Locked Mechanical Cabinet & 100% Ball Journey Verification */}
              {roundLedger && playedCabinet && (
                <div className="mt-4 rounded-xl border border-cyan-400/25 bg-cyan-500/8 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: playedCabinet.accentColor }}>
                      <Cog className="h-3.5 w-3.5" />
                      ตู้กลไกหมายเลข {playedCabinet.id} · {playedCabinet.thaiName}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-300">
                      ยืนยันลูกเหล็กครบ {roundLedger.settledBallCount}/{roundLedger.launchedCount} ลูก
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    {Object.entries(roundLedger.channelCounts).map(([cid, info]) => (
                      <div
                        key={cid}
                        className="rounded-md border border-white/10 bg-black/40 px-2 py-1 text-zinc-200"
                      >
                        <span style={{ color: info.color }}>{info.label}</span>:{' '}
                        <strong className="font-mono-num">{info.count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Newly Unlocked Characters / Collectibles */}
              {(result.newlyUnlockedCharacters.length > 0 || unlockedColItems.length > 0) && (
                <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
                  <div className="text-xs font-semibold text-amber-300">รางวัลที่ปลดล็อกใหม่</div>
                  <div className="mt-2 space-y-1 text-xs text-zinc-200">
                    {result.newlyUnlockedCharacters.map((cid) => (
                      <div key={cid}>
                        ปลดล็อกเทพธิดา: <strong>{GODDESS_MAP[cid].name}</strong> (
                        {GODDESS_MAP[cid].title})
                      </div>
                    ))}
                    {unlockedColItems.map((col) => (
                      <div key={col.id}>
                        ของสะสมใหม่: <strong>{col.title}</strong> (ระดับ{' '}
                        {col.rarity === 'SSR'
                          ? 'ตำนาน'
                          : col.rarity === 'SR'
                            ? 'หายากมาก'
                            : col.rarity === 'Rare'
                              ? 'หายาก'
                              : 'ทั่วไป'}
                        )
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-zinc-950 transition-transform active:scale-95 whitespace-nowrap shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${goddess.primaryColor}, ${goddess.secondaryColor})`,
                }}
              >
                <RotateCcw className="h-4 w-4" />
                เริ่มรอบใหม่ (สุ่มตู้ 1–10)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ranking')}
                className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-zinc-100 transition-transform hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                ดูตารางอันดับ
              </button>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-zinc-100 transition-transform hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
              >
                <Home className="h-4 w-4" />
                กลับหน้าหลัก
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

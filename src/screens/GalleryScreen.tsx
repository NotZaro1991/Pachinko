import { useEffect, useState } from 'react';
import { Images, Lock, Volume2 } from 'lucide-react';
import { GoddessAlbumModal } from '../components/GoddessAlbumModal';
import {
  COLLECTIBLES,
  countUnlockedPoses,
  FIVE_GODDESSES,
  GODDESS_MAP,
  GODDESS_POSE_CATALOG,
  isCharacterEffectivelyUnlocked,
} from '../data/characters';
import type { GoddessCharacter, PlayerProfile } from '../types/game';

interface GalleryScreenProps {
  profile: PlayerProfile;
  onPlayVoice: (character: GoddessCharacter, line: string) => void;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
}

export function GalleryScreen({
  profile,
  onPlayVoice,
  onRegisterBackInterceptor,
}: GalleryScreenProps) {
  const [tab, setTab] = useState<'goddesses' | 'collectibles'>('goddesses');
  const [albumCharacter, setAlbumCharacter] = useState<GoddessCharacter | null>(null);

  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (albumCharacter !== null) {
      onRegisterBackInterceptor(() => {
        setAlbumCharacter(null);
        return true;
      });
    } else {
      onRegisterBackInterceptor(null);
    }
    return () => onRegisterBackInterceptor(null);
  }, [albumCharacter, onRegisterBackInterceptor]);

  const unlockedCharCount = FIVE_GODDESSES.filter((g) =>
    isCharacterEffectivelyUnlocked(g.id, profile)
  ).length;
  const totalPosesCount = FIVE_GODDESSES.length * GODDESS_POSE_CATALOG.length;
  const unlockedPosesCount = FIVE_GODDESSES.reduce(
    (sum, g) => sum + countUnlockedPoses(g.id, profile),
    0
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-wider text-pink-300">
            หอจดหมายเหตุศาลเจ้า · อัลบั้มภาพลับ {unlockedPosesCount}/{totalPosesCount} มุม
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-white">แกลเลอรีสะสม</h1>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0d0719] p-1">
          <button
            type="button"
            onClick={() => setTab('goddesses')}
            className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-4 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              tab === 'goddesses'
                ? 'bg-white text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            10 เทพธิดา ({unlockedCharCount}/{FIVE_GODDESSES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('collectibles')}
            className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-4 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              tab === 'collectibles'
                ? 'bg-white text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            ของสะสม ({profile.unlockedCollectibles.length}/{COLLECTIBLES.length})
          </button>
        </div>
      </div>

      {tab === 'goddesses' ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FIVE_GODDESSES.map((g) => {
            const unlocked = isCharacterEffectivelyUnlocked(g.id, profile);
            const poseCount = countUnlockedPoses(g.id, profile);
            return (
              <div
                key={g.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-pink-400/20 bg-[#0d0719]/90"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                  <img
                    src={g.imagePath}
                    alt={`ภาพแกลเลอรีของ ${g.name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-top ${
                      !unlocked ? 'grayscale brightness-50' : ''
                    }`}
                  />
                  <div className="absolute right-3 top-3 rounded-lg border border-pink-400/40 bg-black/75 px-2.5 py-1 text-[11px] font-bold text-pink-200 backdrop-blur-sm">
                    ภาพ {poseCount}/{GODDESS_POSE_CATALOG.length} มุม
                  </div>
                  {!unlocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 p-4 text-center">
                      <Lock className="h-6 w-6 text-amber-300" />
                      <div className="mt-2 text-xs font-semibold text-white">
                        ปลดล็อกที่ {g.unlockPoints.toLocaleString()} คะแนน
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-plaque text-lg font-normal text-white">
                        {g.name}
                      </h2>
                      <span className="text-xs font-medium" style={{ color: g.primaryColor }}>
                        {g.element}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">{g.lore}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAlbumCharacter(g)}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-zinc-950 transition-transform active:scale-95 whitespace-nowrap"
                      style={{
                        background: `linear-gradient(135deg, ${g.primaryColor}, ${g.secondaryColor})`,
                      }}
                    >
                      <Images className="h-3.5 w-3.5" />
                      เปิดอัลบั้ม 7 มุม
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayVoice(g, g.dialogues.fever)}
                      className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-transform hover:bg-white/10 active:scale-95 whitespace-nowrap"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      เสียง
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLLECTIBLES.map((item) => {
            const owned = profile.unlockedCollectibles.includes(item.id);
            const char = item.characterId === 'all' ? null : GODDESS_MAP[item.characterId];
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  owned
                    ? 'border-amber-400/35 bg-[#0d0719]/92'
                    : 'border-white/8 bg-[#0d0719]/55 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>ตราเกียรติยศ</span>
                    <span
                      className={
                        item.rarity === 'SSR'
                          ? 'font-semibold text-amber-300'
                          : item.rarity === 'SR'
                            ? 'font-semibold text-pink-300'
                            : 'text-zinc-300'
                      }
                    >
                      {item.rarity === 'SSR'
                        ? 'ระดับตำนาน'
                        : item.rarity === 'SR'
                          ? 'หายากมาก'
                          : item.rarity === 'Rare'
                            ? 'หายาก'
                            : 'ทั่วไป'}
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.description}</p>
                </div>

                <div className="mt-4 border-t border-white/10 pt-3 text-xs">
                  {owned ? (
                    <span className="font-semibold text-emerald-300">
                      ปลดล็อกแล้ว · {char ? char.name : 'ครบพลังเทพธิดา'}
                    </span>
                  ) : (
                    <span className="text-zinc-500">เงื่อนไข: {item.requirementText}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {albumCharacter && (
        <GoddessAlbumModal
          character={albumCharacter}
          characterUnlocked={isCharacterEffectivelyUnlocked(albumCharacter.id, profile)}
          profile={profile}
          onPlayVoice={onPlayVoice}
          onClose={() => setAlbumCharacter(null)}
        />
      )}
    </div>
  );
}

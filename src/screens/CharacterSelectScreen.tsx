import { useEffect, useState } from 'react';
import { Check, Images, Lock, Play, Sparkles, Volume2 } from 'lucide-react';
import { GoddessAlbumModal } from '../components/GoddessAlbumModal';
import {
  countUnlockedPoses,
  evaluatePoseUnlock,
  FIVE_GODDESSES,
  GODDESS_POSE_CATALOG,
  isCharacterEffectivelyUnlocked,
} from '../data/characters';
import type { CharacterId, GameConfig, GoddessCharacter, PlayerProfile } from '../types/game';

interface CharacterSelectScreenProps {
  profile: PlayerProfile;
  config: GameConfig;
  onSelectCharacter: (id: CharacterId) => void;
  onPlayWithCharacter: (id: CharacterId) => void;
  onPreviewVoice: (character: GoddessCharacter, line: string) => void;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
}

export function CharacterSelectScreen({
  profile,
  config,
  onSelectCharacter,
  onPlayWithCharacter,
  onPreviewVoice,
  onRegisterBackInterceptor,
}: CharacterSelectScreenProps) {
  const [focusedId, setFocusedId] = useState<CharacterId>(profile.selectedCharacterId);
  const [animKey, setAnimKey] = useState(0);
  const [albumOpen, setAlbumOpen] = useState(false);

  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (albumOpen) {
      onRegisterBackInterceptor(() => {
        setAlbumOpen(false);
        return true;
      });
    } else {
      onRegisterBackInterceptor(null);
    }
    return () => onRegisterBackInterceptor(null);
  }, [albumOpen, onRegisterBackInterceptor]);

  const focused = FIVE_GODDESSES.find((g) => g.id === focusedId) || FIVE_GODDESSES[0];

  const getUnlockRequirement = (g: GoddessCharacter): number => {
    if (g.id === 'yuki') return config.characterUnlockOverrides.yuki ?? g.unlockPoints;
    if (g.id === 'hinata') return config.characterUnlockOverrides.hinata ?? g.unlockPoints;
    return g.unlockPoints;
  };

  const isUnlocked = (g: GoddessCharacter): boolean =>
    isCharacterEffectivelyUnlocked(g.id, profile, getUnlockRequirement(g));

  const focusedUnlocked = isUnlocked(focused);
  const reqPoints = getUnlockRequirement(focused);
  const unlockPct =
    reqPoints > 0 ? Math.min(100, Math.round((profile.totalPoints / reqPoints) * 100)) : 100;
  const focusedPoseCount = countUnlockedPoses(focused.id, profile, reqPoints);

  const handleFocus = (g: GoddessCharacter) => {
    setFocusedId(g.id);
    setAnimKey((k) => k + 1);
    onPreviewVoice(g, g.dialogues.select);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-wider text-pink-300">
            ทำเนียบ 10 เทพธิดาประจำตู้ · อัลบั้มภาพ 7 มุมใบหน้าเดิม
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-white">
            เลือกเทพธิดาปาจิงโกะของคุณ
          </h1>
        </div>
        <div className="text-xs text-zinc-300">
          คะแนนสะสมของคุณ:{' '}
          <strong className="font-mono-num text-sm text-amber-300">
            {profile.totalPoints.toLocaleString()}
          </strong>
        </div>
      </div>

      {/* 10 Portrait Selector Grid (2 rows × 5 columns on desktop) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {FIVE_GODDESSES.map((g) => {
          const req = getUnlockRequirement(g);
          const unlocked = isUnlocked(g);
          const poseCount = countUnlockedPoses(g.id, profile, req);
          const active = g.id === focused.id;
          const equipped = g.id === profile.selectedCharacterId;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => handleFocus(g)}
              className={`relative flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${
                active
                  ? 'border-pink-400/80 bg-[#1b0e30]'
                  : 'border-white/10 bg-[#0d0719]/85 hover:border-pink-400/40'
              }`}
              style={{
                boxShadow: active ? `0 0 22px ${g.accentGlow}` : undefined,
              }}
            >
              <img
                src={g.imagePath}
                alt={g.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className={`h-14 w-12 shrink-0 rounded-lg object-cover object-top ${
                  !unlocked ? 'grayscale brightness-75' : ''
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display truncate text-sm font-bold text-white">
                    {g.name}
                  </span>
                  {equipped && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                </div>
                <div className="truncate text-[11px] text-zinc-400">{g.element}</div>
                <div className="mt-0.5 flex items-center justify-between text-[10px]">
                  <span className="truncate text-zinc-400">{g.personality.split(' ')[0]}</span>
                  <span className="font-mono-num text-pink-300">
                    ภาพ {poseCount}/{GODDESS_POSE_CATALOG.length}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Full-Body Animated Showcase */}
      <div
        key={animKey}
        className="animate-goddess-select mt-6 grid grid-cols-1 items-stretch overflow-hidden rounded-3xl border border-pink-400/25 bg-[#0d0719]/92 lg:grid-cols-12"
        style={{
          boxShadow: `0 0 46px ${focused.accentGlow.replace(/0\.\d+\)/, '0.26)')}`,
        }}
      >
        {/* Full Artwork */}
        <div className="relative min-h-[420px] overflow-hidden bg-zinc-900 lg:col-span-5">
          <img
            src={focused.imagePath}
            alt={`ภาพเต็มของเทพธิดา ${focused.name}`}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-top ${
              focusedUnlocked ? 'animate-goddess-idle' : 'grayscale-[55%] brightness-75'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0719] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0d0719]" />
          <button
            type="button"
            onClick={() => setAlbumOpen(true)}
            className="absolute bottom-4 left-4 inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-pink-300/45 bg-black/75 px-3.5 py-2 text-xs font-bold text-pink-100 backdrop-blur-md transition-all hover:bg-pink-500/30 active:scale-95"
          >
            <Images className="h-4 w-4 text-pink-300" />
            อัลบั้มภาพ 7 มุม ({focusedPoseCount}/{GODDESS_POSE_CATALOG.length})
          </button>
        </div>

        {/* Details, 7-Pose Album Teaser & Dialogue Preview */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span style={{ color: focused.primaryColor }} className="font-semibold">
                {focused.element}
              </span>
              <span aria-hidden="true">·</span>
              <span>{focused.personality}</span>
              {focused.isSpecialTeamMember && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-300">สมาชิกพิเศษระดับตำนาน</span>
                </>
              )}
            </div>

            <h2 className="font-plaque mt-2 text-3xl font-normal text-white sm:text-4xl">
              {focused.name}
            </h2>
            <div className="mt-1 text-sm text-zinc-300">{focused.title}</div>

            <p className="mt-4 text-sm leading-relaxed text-zinc-300">{focused.lore}</p>

            {/* 7-Pose Unlock Status Strip */}
            <div className="mt-5 rounded-2xl border border-pink-400/20 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-pink-200">
                  <Sparkles className="h-4 w-4 text-pink-400" />
                  อัลบั้มภาพมุมต่างๆ & เซ็กซี่/อีโรติกแฟนตาซี (ใบหน้าเดิม)
                </div>
                <button
                  type="button"
                  onClick={() => setAlbumOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-amber-300 underline decoration-amber-300/50 underline-offset-4 hover:text-amber-200"
                >
                  เปิดสตูดิโอ 7 มุม ({focusedPoseCount}/7)
                </button>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1.5">
                {GODDESS_POSE_CATALOG.map((pose) => {
                  const st = evaluatePoseUnlock(pose, focusedUnlocked, profile);
                  return (
                    <button
                      key={pose.id}
                      type="button"
                      onClick={() => setAlbumOpen(true)}
                      title={`${pose.title} (${st.statusText})`}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border py-2 text-center transition-colors ${
                        st.unlocked
                          ? 'border-pink-400/45 bg-pink-500/15 text-white hover:bg-pink-500/25'
                          : 'border-white/10 bg-black/35 text-zinc-500 hover:border-white/25'
                      }`}
                    >
                      <span className="font-mono-num text-[10px] font-bold">0{pose.order}</span>
                      <span className="mt-0.5 text-[9px] leading-tight">
                        {st.unlocked ? pose.tag.slice(0, 6) : 'ล็อก'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice Line Preview Buttons */}
            <div className="mt-5 border-t border-white/10 pt-5">
              <div className="text-xs font-medium text-zinc-400">ตัวอย่างเสียงพากย์และบทพูด</div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    ['คำทักทาย', focused.dialogues.greeting],
                    ['เมื่อเข้าช่องเทพธิดา', focused.dialogues.characterGate],
                    ['เมื่อเปิดโหมดฟีเวอร์', focused.dialogues.fever],
                    ['คำยินดีหลังจบเกม', focused.dialogues.victory],
                  ] as const
                ).map(([label, line]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onPreviewVoice(focused, line)}
                    className="flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-left text-xs text-zinc-200 transition-all hover:bg-white/10 active:scale-[0.98]"
                  >
                    <span className="truncate font-medium">{label}</span>
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs italic text-zinc-400">“{focused.dialogues.select}”</p>
            </div>
          </div>

          {/* Unlock Progress or Action CTA */}
          <div className="mt-7 border-t border-white/10 pt-5">
            {focusedUnlocked ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayWithCharacter(focused.id)}
                  className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${focused.primaryColor}, ${focused.secondaryColor})`,
                  }}
                >
                  <Play className="h-4 w-4 fill-current" />
                  เข้าเล่นคู่กับ {focused.name}
                </button>
                <button
                  type="button"
                  onClick={() => setAlbumOpen(true)}
                  className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-pink-400/40 bg-pink-500/15 px-4 py-3 text-sm font-semibold text-pink-100 transition-transform hover:bg-pink-500/25 active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Images className="h-4 w-4" />
                  อัลบั้ม 7 มุม ({focusedPoseCount}/7)
                </button>
                {profile.selectedCharacterId !== focused.id && (
                  <button
                    type="button"
                    onClick={() => onSelectCharacter(focused.id)}
                    className="min-h-[48px] cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-zinc-100 transition-transform hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
                  >
                    ตั้งประจำตู้
                  </button>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <span className="font-semibold text-amber-300">
                    ปลดล็อกเมื่อสะสมครบ {reqPoints.toLocaleString()} คะแนน
                  </span>
                  <span className="font-mono-num">{unlockPct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${unlockPct}%`,
                      background: `linear-gradient(90deg, ${focused.primaryColor}, ${focused.secondaryColor})`,
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  สะสมเพิ่มอีก {Math.max(0, reqPoints - profile.totalPoints).toLocaleString()} คะแนนจากการเล่นตู้ปาจิงโกะเพื่อปลดล็อก {focused.name} และอัลบั้มภาพ 7 มุมของเธอ
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {albumOpen && (
        <GoddessAlbumModal
          character={focused}
          characterUnlocked={focusedUnlocked}
          profile={profile}
          onPlayVoice={onPreviewVoice}
          onClose={() => setAlbumOpen(false)}
        />
      )}
    </div>
  );
}

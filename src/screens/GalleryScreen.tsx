import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  GitBranch,
  Image as ImageIcon,
  Lock,
  Sparkles,
  Trophy,
  User,
  Volume2,
} from 'lucide-react';
import { GoddessAlbumModal, type GoddessDossierTab } from '../components/GoddessAlbumModal';
import { GoddessRelationshipGraph } from '../components/GoddessRelationshipGraph';
import {
  claimCharacterAchievement,
  getAllCharactersAchievementSummary,
  getCharacterAchievements,
  loadAchievementStore,
  type AchievementTier,
  type CharacterAchievementInteractionStore,
} from '../data/characterAchievements';
import {
  COLLECTIBLES,
  FIVE_GODDESSES,
  GODDESS_MAP,
  isCharacterEffectivelyUnlocked,
} from '../data/characters';
import {
  countTotalUnlockedGallery130,
  countUnlockedGallery13,
  getCore10CharacterProfiles,
} from '../data/goddessGallery13';
import type { CharacterId, GoddessCharacter, PlayerProfile } from '../types/game';

interface GalleryScreenProps {
  profile: PlayerProfile;
  onPlayVoice: (goddess: GoddessCharacter, line: string) => void;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
}

type GalleryTopTab = 'goddesses' | 'graph' | 'achievements' | 'collectibles';

const TIER_TEXT_COLOR: Record<AchievementTier, string> = {
  Bronze: 'text-amber-300',
  Silver: 'text-sky-200',
  Gold: 'text-yellow-300',
  Platinum: 'text-cyan-200',
  Mythic: 'text-fuchsia-200',
};

export function GalleryScreen({
  profile,
  onPlayVoice,
  onRegisterBackInterceptor,
}: GalleryScreenProps) {
  const [topTab, setTopTab] = useState<GalleryTopTab>('goddesses');
  const [modalState, setModalState] = useState<{
    goddessId: CharacterId;
    initialTab: GoddessDossierTab;
  } | null>(null);
  const [selectedAchCharId, setSelectedAchCharId] = useState<CharacterId>('sakura');
  const [achStore, setAchStore] = useState<CharacterAchievementInteractionStore>(() =>
    loadAchievementStore()
  );

  const core10 = useMemo(() => getCore10CharacterProfiles(), []);
  const totalGallery130 = useMemo(() => countTotalUnlockedGallery130(profile), [profile]);
  const achSummary = useMemo(
    () => getAllCharactersAchievementSummary(profile, achStore),
    [profile, achStore]
  );

  const selectedCharAchievements = useMemo(
    () => getCharacterAchievements(selectedAchCharId, profile, achStore),
    [selectedAchCharId, profile, achStore]
  );

  // Register Back interceptor so closing modal happens cleanly before navigating back
  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (!modalState) {
      onRegisterBackInterceptor(null);
      return;
    }
    onRegisterBackInterceptor(() => {
      setModalState(null);
      return true;
    });
    return () => onRegisterBackInterceptor(null);
  }, [modalState, onRegisterBackInterceptor]);

  // Refresh achievement store when modal closes
  const handleCloseModal = () => {
    setModalState(null);
    setAchStore(loadAchievementStore());
  };

  const openDossier = (goddessId: CharacterId, initialTab: GoddessDossierTab) => {
    setModalState({ goddessId, initialTab });
  };

  const activeModalGoddess = modalState ? GODDESS_MAP[modalState.goddessId] : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <header className="relative overflow-hidden rounded-3xl border border-fuchsia-400/25 bg-[#0e071c]/90 p-5 sm:p-7 shadow-[0_22px_60px_rgba(4,2,12,0.78)] mb-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-pink-400/70 to-transparent"
        />
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-bold tracking-[0.2em] uppercase text-pink-300">
              GODDESS GALLERY · 130 UPDATED ARTWORKS · 150 ACHIEVEMENTS
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-color-prism leading-tight">
              คลังภาพเทพธิดา · ประวัติส่วนตัว · กราฟความสัมพันธ์
            </h1>
            <p className="text-sm sm:text-base text-ink-body leading-relaxed">
              สำรวจแกลเลอรีอัปเดตล่าสุดครบ 13 ภาพต่อองค์ อ่านประวัติส่วนตัวเชิงลึก ดูแผนผังกราฟความสัมพันธ์เชื่อมโยงทั้ง 10 เทพธิดา และพิชิตความสำเร็จ 15 อย่างประจำตัวทุกองค์
            </p>
          </div>

          {/* Unboxed Clean Live Metrics */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-num text-xs sm:text-sm">
            <div>
              <div className="text-ink-soft">ภาพอัปเดตทั้งหมด</div>
              <div className="text-lg font-extrabold text-color-sakura">
                {totalGallery130.unlocked} / {totalGallery130.total} ภาพ
              </div>
            </div>
            <div className="h-8 w-px bg-white/10 hidden sm:block" />
            <div>
              <div className="text-ink-soft">ความสำเร็จ 10 องค์</div>
              <div className="text-lg font-extrabold text-color-gold">
                {achSummary.unlockedTotal} / {achSummary.grandTotal} อย่าง
              </div>
            </div>
            <div className="h-8 w-px bg-white/10 hidden sm:block" />
            <div>
              <div className="text-ink-soft">ตราเกียรติยศ</div>
              <div className="text-lg font-extrabold text-color-ocean">
                {profile.unlockedCollectibles.length} / {COLLECTIBLES.length}
              </div>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <nav className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
          {[
            { id: 'goddesses' as const, label: 'คลังเทพธิดา 10 องค์ (13 ภาพ/คน)', icon: ImageIcon },
            { id: 'graph' as const, label: 'กราฟความสัมพันธ์ทั้ง 10 องค์', icon: GitBranch },
            {
              id: 'achievements' as const,
              label: `ความสำเร็จตัวละคร (${achSummary.unlockedTotal}/150)`,
              icon: Trophy,
            },
            {
              id: 'collectibles' as const,
              label: `ตราเกียรติยศ (${profile.unlockedCollectibles.length}/${COLLECTIBLES.length})`,
              icon: Award,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = topTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTopTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white shadow-[0_0_22px_rgba(236,72,153,0.38)]'
                    : 'bg-white/6 text-ink-soft hover:bg-white/12 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* TAB 1: 10 GODDESSES SHOWCASE CARDS */}
      {topTab === 'goddesses' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {FIVE_GODDESSES.map((g) => {
            const unlocked = isCharacterEffectivelyUnlocked(g.id, profile);
            const bio = core10[g.id];
            const unlockedImages = countUnlockedGallery13(g.id, profile);
            const charAch = achSummary.perCharacter[g.id] || { unlocked: 0, total: 15, claimed: 0 };

            return (
              <article
                key={g.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-purple-400/22 bg-[#0f081d]/92 shadow-[0_14px_38px_rgba(4,2,12,0.72)] transition-all duration-300 hover:-translate-y-1 hover:border-pink-400/60"
              >
                {/* Portrait Trigger */}
                <button
                  type="button"
                  onClick={() => openDossier(g.id, 'gallery')}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-[#080412] text-left cursor-pointer"
                >
                  <img
                    src={bio?.character_image || g.imagePath}
                    alt={`${g.name} · ${bio?.name_en || g.japaneseName}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0f081d] via-[#0f081d]/20 to-transparent" />
                  <div
                    className="absolute inset-x-0 top-0 h-0.5"
                    style={{ backgroundColor: g.primaryColor }}
                  />

                  {/* Bottom Identity Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-lg font-extrabold text-white truncate">
                        {g.name}
                      </h2>
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider shrink-0"
                        style={{ color: g.primaryColor }}
                      >
                        {bio?.name_en || g.japaneseName}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-200/90 font-medium truncate">
                      {bio ? `อายุ ${bio.age} ปี · ${bio.occupation}` : g.title}
                    </p>
                  </div>
                </button>

                {/* Card Body */}
                <div className="flex flex-1 flex-col gap-3 p-3.5 pt-2">
                  <p className="text-xs text-ink-body line-clamp-2 leading-relaxed min-h-[2.4rem]">
                    {bio?.archetype_tagline || g.lore}
                  </p>

                  {/* 13 Images + 15 Achievements Progress Bars */}
                  <div className="space-y-2 border-t border-white/10 pt-2.5 text-[11px] font-mono-num">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-pink-200">แกลเลอรี 13 ภาพ</span>
                        <span className="font-bold text-white">{unlockedImages}/13</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.round((unlockedImages / 13) * 100)}%`,
                            background: `linear-gradient(90deg, ${g.primaryColor}, #c084fc)`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-amber-200">ความสำเร็จ 15 อย่าง</span>
                        <span className="font-bold text-emerald-300">
                          {charAch.unlocked}/{charAch.total}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                          style={{
                            width: `${Math.round((charAch.unlocked / charAch.total) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 4 Quick Dossier Action Buttons */}
                  <div className="mt-auto grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openDossier(g.id, 'gallery')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-pink-500/85 to-purple-600/85 hover:brightness-110 px-2 py-2 text-[11px] font-bold text-white cursor-pointer"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      13 ภาพ
                    </button>
                    <button
                      type="button"
                      onClick={() => openDossier(g.id, 'biography')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 px-2 py-2 text-[11px] font-semibold text-sky-200 cursor-pointer"
                    >
                      <User className="h-3.5 w-3.5" />
                      ประวัติ
                    </button>
                    <button
                      type="button"
                      onClick={() => openDossier(g.id, 'relationships')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 px-2 py-2 text-[11px] font-semibold text-violet-200 cursor-pointer"
                    >
                      <GitBranch className="h-3.5 w-3.5" />
                      กราฟ
                    </button>
                    <button
                      type="button"
                      onClick={() => openDossier(g.id, 'achievements')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 px-2 py-2 text-[11px] font-semibold text-amber-200 cursor-pointer"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      15 ภารกิจ
                    </button>
                  </div>

                  {/* Voice Preview Footer */}
                  <div className="flex items-center justify-between pt-1 text-[11px] text-ink-soft">
                    <span>{unlocked ? 'ปลดล็อกใช้งานตู้แล้ว' : `ปลดล็อกตู้ ${g.unlockPoints.toLocaleString()} แต้ม`}</span>
                    <button
                      type="button"
                      onClick={() => onPlayVoice(g, g.dialogues.greeting)}
                      title="ฟังเสียงทักทาย"
                      className="inline-flex items-center gap-1 text-pink-300 hover:text-pink-200 font-semibold cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      เสียง
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 2: FULL INTERACTIVE 10-GODDESS RELATIONSHIP GRAPH */}
      {topTab === 'graph' && (
        <GoddessRelationshipGraph
          initialFocusId="ALL"
          onSelectGoddess={(charId) => openDossier(charId, 'biography')}
        />
      )}

      {/* TAB 3: 150 CHARACTER ACHIEVEMENTS (15 PER GODDESS) */}
      {topTab === 'achievements' && (
        <section className="space-y-5">
          {/* Goddess Selector Strip */}
          <div className="rounded-2xl border border-amber-400/25 bg-[#10091e]/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-color-gold">
                  ความสำเร็จประจำตัวเทพธิดา · 15 อย่างต่อ 1 องค์ (รวม 150 อย่าง)
                </h2>
                <p className="text-xs sm:text-sm text-ink-body mt-0.5">
                  เลือกเทพธิดาด้านล่างเพื่อตรวจสอบความคืบหน้าและกดรับตราความสำเร็จทั้ง 15 ระดับ
                </p>
              </div>
              <div className="font-mono-num text-sm font-bold text-emerald-300">
                ปลดล็อกแล้ว {achSummary.unlockedTotal} / {achSummary.grandTotal}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
              {FIVE_GODDESSES.map((g) => {
                const active = selectedAchCharId === g.id;
                const stat = achSummary.perCharacter[g.id] || { unlocked: 0, total: 15 };
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedAchCharId(g.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all cursor-pointer ${
                      active
                        ? 'border-amber-300/80 bg-amber-500/18 text-white shadow-md'
                        : 'border-white/10 bg-white/5 text-ink-soft hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <img
                      src={core10[g.id]?.character_image || g.imagePath}
                      alt={g.name}
                      className="h-11 w-11 rounded-full object-cover object-top border border-white/20"
                    />
                    <span className="text-xs font-bold truncate max-w-full">{g.name}</span>
                    <span className="font-mono-num text-[11px] font-semibold text-amber-300">
                      {stat.unlocked}/15
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 15 Achievement Cards for Selected Goddess */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedCharAchievements.map((ach) => {
              const g = GODDESS_MAP[ach.characterId];
              return (
                <article
                  key={ach.id}
                  className={`rounded-2xl border p-4 flex flex-col gap-3 transition-all ${
                    ach.unlocked
                      ? 'border-emerald-400/40 bg-gradient-to-br from-emerald-500/12 via-[#120a24] to-[#120a24]'
                      : 'border-white/12 bg-[#0f081d]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono-num text-xs font-black ${
                          ach.unlocked
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                            : 'bg-white/8 text-ink-soft border border-white/12'
                        }`}
                      >
                        {ach.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] text-ink-soft truncate">
                          {ach.category} ·{' '}
                          <span className={`font-bold ${TIER_TEXT_COLOR[ach.tier]}`}>
                            {ach.tier}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-bold text-ink-bright leading-snug">
                          {ach.title}
                        </h3>
                      </div>
                    </div>
                    {ach.unlocked ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />
                    ) : (
                      <Lock className="h-4 w-4 text-zinc-500 shrink-0" />
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                    {ach.description}
                  </p>

                  <div className="mt-auto space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-ink-soft">
                        {ach.current.toLocaleString()} / {ach.target.toLocaleString()}
                      </span>
                      <span className={ach.unlocked ? 'text-emerald-300 font-bold' : 'text-pink-300'}>
                        {ach.progressPercent}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${ach.progressPercent}%`,
                          background: ach.unlocked
                            ? 'linear-gradient(90deg, #34d399, #38bdf8)'
                            : `linear-gradient(90deg, ${g.primaryColor}, #a855f7)`,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-amber-200 truncate">
                        ฉายา: {ach.rewardBadgeTitle}
                      </span>
                      {ach.unlocked && !ach.claimed ? (
                        <button
                          type="button"
                          onClick={() => setAchStore(claimCharacterAchievement(ach.id))}
                          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-1 text-xs font-bold text-zinc-950 cursor-pointer shrink-0 hover:brightness-110"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          รับตรา
                        </button>
                      ) : ach.claimed ? (
                        <span className="text-emerald-300 font-bold shrink-0">รับแล้ว ✓</span>
                      ) : (
                        <span className="font-mono-num text-ink-soft shrink-0">
                          +{ach.bonusPoints.toLocaleString()} แต้ม
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: COLLECTIBLE BADGES */}
      {topTab === 'collectibles' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLLECTIBLES.map((item) => {
            const owned = profile.unlockedCollectibles.includes(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 transition-all ${
                  owned
                    ? 'border-pink-400/40 bg-[#140b26]/92 shadow-lg'
                    : 'border-white/10 bg-[#0d0719]/75 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-extrabold tracking-wider text-amber-300">
                    ระดับ {item.rarity}
                  </span>
                  {owned ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      ครอบครองแล้ว
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
                      <Lock className="h-3.5 w-3.5" />
                      ยังไม่ปลดล็อก
                    </span>
                  )}
                </div>
                <h3 className="font-display mt-3 text-base font-bold text-color-sakura">
                  {item.title}
                </h3>
                <div className="text-[11px] text-sky-300 font-medium">{item.japaneseTitle}</div>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-body leading-relaxed">
                  {item.description}
                </p>
                <p className="mt-2 text-[11px] text-amber-200/85">
                  เงื่อนไข: {item.requirementText}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* 4-Tab Goddess Dossier Modal */}
      {activeModalGoddess && modalState && (
        <GoddessAlbumModal
          character={activeModalGoddess}
          profile={profile}
          initialTab={modalState.initialTab}
          onClose={handleCloseModal}
          onPlayVoice={onPlayVoice}
          onSwitchGoddess={(nextId) =>
            setModalState((prev) =>
              prev ? { goddessId: nextId, initialTab: prev.initialTab } : null
            )
          }
        />
      )}
    </div>
  );
}

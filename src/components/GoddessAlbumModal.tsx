import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GitBranch,
  Heart,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Sparkles,
  Trophy,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  claimCharacterAchievement,
  getCharacterAchievements,
  loadAchievementStore,
  recordCharacterBioViewed,
  recordCharacterGraphViewed,
  recordGallerySlotViewed,
  type AchievementTier,
  type CharacterAchievementInteractionStore,
} from '../data/characterAchievements';
import { getCore10CharacterProfiles, getGoddessGallery13 } from '../data/goddessGallery13';
import { GoddessRelationshipGraph } from './GoddessRelationshipGraph';
import type { CharacterId, GoddessCharacter, PlayerProfile } from '../types/game';

export type GoddessDossierTab = 'gallery' | 'biography' | 'relationships' | 'achievements';

interface GoddessAlbumModalProps {
  character: GoddessCharacter;
  profile: PlayerProfile;
  initialTab?: GoddessDossierTab;
  onClose: () => void;
  onPlayVoice?: (goddess: GoddessCharacter, line: string) => void;
  onSwitchGoddess?: (characterId: CharacterId) => void;
}

type StudioLighting = 'original' | 'neon' | 'sakura' | 'fever';

const LIGHTING_PRESETS: Array<{ id: StudioLighting; label: string; filter: string }> = [
  { id: 'original', label: 'ต้นฉบับคมชัด', filter: 'none' },
  { id: 'neon', label: 'แสงนีออนราตรี', filter: 'contrast(1.06) saturate(1.12)' },
  { id: 'sakura', label: 'อบอุ่นซากุระ', filter: 'brightness(1.04) saturate(1.1) sepia(0.08)' },
  { id: 'fever', label: 'ประกายฟีเวอร์', filter: 'contrast(1.08) brightness(1.06) saturate(1.2)' },
];

const TIER_STYLES: Record<AchievementTier, { text: string; border: string; bg: string }> = {
  Bronze: {
    text: 'text-amber-300',
    border: 'border-amber-400/35',
    bg: 'bg-amber-500/12',
  },
  Silver: {
    text: 'text-sky-200',
    border: 'border-sky-300/35',
    bg: 'bg-sky-500/12',
  },
  Gold: {
    text: 'text-yellow-300',
    border: 'border-yellow-400/45',
    bg: 'bg-yellow-500/15',
  },
  Platinum: {
    text: 'text-cyan-200',
    border: 'border-cyan-300/45',
    bg: 'bg-cyan-500/15',
  },
  Mythic: {
    text: 'text-fuchsia-200',
    border: 'border-fuchsia-400/55',
    bg: 'bg-fuchsia-500/18',
  },
};

export function GoddessAlbumModal({
  character,
  profile,
  initialTab = 'gallery',
  onClose,
  onPlayVoice,
  onSwitchGoddess,
}: GoddessAlbumModalProps) {
  const [activeTab, setActiveTab] = useState<GoddessDossierTab>(initialTab);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lighting, setLighting] = useState<StudioLighting>('original');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [achStore, setAchStore] = useState<CharacterAchievementInteractionStore>(() =>
    loadAchievementStore()
  );

  const core10 = useMemo(() => getCore10CharacterProfiles(), []);
  const bioProfile = core10[character.id];

  const gallery13 = useMemo(
    () =>
      getGoddessGallery13(character.id, profile, {
        viewedBio: achStore.viewedBioIds.includes(character.id),
      }),
    [character.id, profile, achStore.viewedBioIds]
  );

  const achievements15 = useMemo(
    () => getCharacterAchievements(character.id, profile, achStore),
    [character.id, profile, achStore]
  );

  const unlockedImageCount = gallery13.filter((item) => item.unlocked).length;
  const unlockedAchCount = achievements15.filter((a) => a.unlocked).length;
  const currentItem = gallery13[selectedIndex] || gallery13[0];
  const currentLight =
    LIGHTING_PRESETS.find((l) => l.id === lighting) || LIGHTING_PRESETS[0];

  // Reset image index when switching goddess
  useEffect(() => {
    setSelectedIndex(0);
    setFullscreenOpen(false);
  }, [character.id]);

  // Track viewing bio / graph / gallery image to progress achievements automatically
  useEffect(() => {
    if (activeTab === 'biography') {
      setAchStore(recordCharacterBioViewed(character.id));
    } else if (activeTab === 'relationships') {
      setAchStore(recordCharacterGraphViewed(character.id));
    } else if (activeTab === 'gallery' && currentItem) {
      setAchStore(recordGallerySlotViewed(character.id, currentItem.slotIndex));
    }
  }, [activeTab, character.id, currentItem?.slotIndex]);

  // Keyboard navigation in gallery & lightbox
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (fullscreenOpen) {
          setFullscreenOpen(false);
        } else {
          onClose();
        }
      } else if (activeTab === 'gallery' && e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev + 1) % gallery13.length);
      } else if (activeTab === 'gallery' && e.key === 'ArrowLeft') {
        setSelectedIndex((prev) => (prev - 1 + gallery13.length) % gallery13.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, fullscreenOpen, gallery13.length, onClose]);

  const handleDownloadCurrent = () => {
    if (!currentItem) return;
    const link = document.createElement('a');
    link.href = currentItem.imageUrl;
    link.download = `${character.id}_gallery_${currentItem.code}.webp`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`แฟ้มเทพธิดา ${character.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-2 sm:p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-fuchsia-400/35 bg-[#0b0616] shadow-[0_28px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Luminous Accent Line */}
        <div
          aria-hidden="true"
          className="h-1 w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${character.primaryColor}, #c084fc, ${character.secondaryColor})`,
          }}
        />

        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#120922]/90 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={character.imagePath}
              alt={character.name}
              className="h-12 w-12 rounded-xl border border-pink-400/45 object-cover object-top shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-lg sm:text-2xl font-extrabold text-color-sakura truncate">
                  {character.name} · {bioProfile?.name_en || character.japaneseName}
                </h2>
                <span className="text-xs font-semibold text-amber-300">
                  {character.title}
                </span>
              </div>
              <div className="text-xs text-ink-soft font-mono-num flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span>แกลเลอรี {unlockedImageCount}/13 ภาพอัปเดต</span>
                <span className="text-fuchsia-400/60">·</span>
                <span className="text-emerald-300">ความสำเร็จ {unlockedAchCount}/15 อย่าง</span>
                {bioProfile && (
                  <>
                    <span className="text-fuchsia-400/60">·</span>
                    <span>อายุ {bioProfile.age} ปี · {bioProfile.occupation}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onPlayVoice && (
              <button
                type="button"
                onClick={() => onPlayVoice(character, character.dialogues.greeting)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/35 bg-pink-500/15 px-3 py-2 text-xs font-semibold text-pink-100 hover:bg-pink-500/25 cursor-pointer"
              >
                <Volume2 className="h-4 w-4 text-pink-300" />
                <span className="hidden sm:inline">ฟังเสียงพากย์</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white hover:bg-white/15 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* 4-Tab Navigation Bar */}
        <nav className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#0d0719] px-4 py-2.5 sm:px-6 shrink-0">
          {[
            {
              id: 'gallery' as const,
              label: `แกลเลอรี 13 ภาพ (${unlockedImageCount}/13)`,
              icon: ImageIcon,
            },
            {
              id: 'biography' as const,
              label: 'ประวัติส่วนตัวเชิงลึก',
              icon: User,
            },
            {
              id: 'relationships' as const,
              label: 'กราฟความสัมพันธ์',
              icon: GitBranch,
            },
            {
              id: 'achievements' as const,
              label: `ความสำเร็จ 15 อย่าง (${unlockedAchCount}/15)`,
              icon: Trophy,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_20px_rgba(236,72,153,0.35)]'
                    : 'bg-white/5 text-ink-soft hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Content Stage */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* TAB 1: 13 UPDATED IMAGES GALLERY */}
          {activeTab === 'gallery' && currentItem && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Main Full-Frame HD Artwork Showcase */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="relative overflow-hidden rounded-2xl border border-fuchsia-400/25 bg-[#07040e]">
                  <div className="relative flex min-h-[340px] sm:min-h-[480px] w-full items-center justify-center bg-gradient-to-b from-[#170c2b] to-[#080412] p-2">
                    <img
                      src={currentItem.imageUrl}
                      alt={currentItem.title}
                      onClick={() => setFullscreenOpen(true)}
                      className="max-h-[62vh] w-full rounded-xl object-contain cursor-zoom-in transition-all duration-300"
                      style={{ filter: currentLight.filter }}
                    />

                    {/* Prev / Next Overlay Arrows */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex(
                          (prev) => (prev - 1 + gallery13.length) % gallery13.length
                        )
                      }
                      aria-label="ภาพก่อนหน้า"
                      className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 hover:bg-pink-500/80 border border-white/15 text-white backdrop-blur-md cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIndex((prev) => (prev + 1) % gallery13.length)}
                      aria-label="ภาพถัดไป"
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 hover:bg-pink-500/80 border border-white/15 text-white backdrop-blur-md cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    {/* Top Right Quick Actions */}
                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFullscreenOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-black/70 hover:bg-black/90 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5 text-pink-300" />
                        ขยายเต็มจอ
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadCurrent}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-black/70 hover:bg-black/90 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-sky-300" />
                        บันทึกภาพ
                      </button>
                    </div>
                  </div>

                  {/* Artwork Info Below Image (Unobstructed Artwork) */}
                  <div className="border-t border-white/10 bg-[#110922] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-mono-num font-semibold text-pink-300">
                        ภาพที่ {currentItem.code}/13 · {currentItem.category} · ระดับ {currentItem.rarity}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          currentItem.unlocked ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {currentItem.unlocked ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            ปลดล็อกสมบูรณ์
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            เงื่อนไข: {currentItem.unlockRequirementText}
                          </>
                        )}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-color-aurora">
                      {currentItem.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-body">{currentItem.subtitle}</p>

                    {/* Studio Lighting Toggles */}
                    <div className="pt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-ink-soft mr-1">โทนแสงภาพ:</span>
                      {LIGHTING_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setLighting(preset.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            lighting === preset.id
                              ? 'bg-pink-500/80 text-white'
                              : 'bg-white/6 text-ink-soft hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 13 Updated Thumbnails Grid */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm sm:text-base font-bold text-color-gold">
                    อัลบั้มอัปเดตล่าสุด 13 ภาพ
                  </h3>
                  <span className="text-xs font-mono-num text-ink-soft">
                    ปลดล็อก {unlockedImageCount}/13
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2.5">
                  {gallery13.map((item, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-pink-400 ring-2 ring-pink-400/50 scale-[1.02]'
                            : 'border-white/12 hover:border-pink-300/60'
                        }`}
                      >
                        <div className="aspect-[3/4] w-full bg-[#090512] overflow-hidden">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2 py-1.5 flex items-center justify-between">
                          <span className="font-mono-num text-[11px] font-bold text-white">
                            #{item.code}
                          </span>
                          {item.unlocked ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          ) : (
                            <Lock className="h-3 w-3 text-amber-300" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERSONAL BIOGRAPHY & DEEP PROFILE */}
          {activeTab === 'biography' && bioProfile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Full Portrait & Core Identity */}
              <div className="lg:col-span-4 space-y-4">
                <div className="overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-[#100820]">
                  <img
                    src={bioProfile.character_image}
                    alt={bioProfile.name_th}
                    className="w-full h-auto object-cover object-top"
                  />
                  <div className="p-4 space-y-2 border-t border-white/10">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-bold text-color-sakura">
                        {bioProfile.name_th}
                      </h3>
                      <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                        {bioProfile.name_en}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-sky-300">
                      {bioProfile.archetype_tagline}
                    </p>
                    <p className="text-xs text-ink-soft">
                      อายุ {bioProfile.age} ปี · อาชีพ: {bioProfile.occupation}
                    </p>
                    <p className="pt-2 border-t border-white/10 text-sm italic font-novel text-pink-200 leading-relaxed">
                      “{bioProfile.signature_quote}”
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Deep Dossier */}
              <div className="lg:col-span-8 space-y-5 font-novel">
                <section className="rounded-2xl border border-purple-400/20 bg-[#120922]/90 p-5 space-y-2.5">
                  <h4 className="font-display text-base font-bold text-color-gold">
                    ประวัติส่วนตัวและที่มา
                  </h4>
                  <p className="prose-comfort text-sm sm:text-base">{bioProfile.biography}</p>
                  <p className="text-xs sm:text-sm text-sky-200/90">
                    <span className="font-semibold text-sky-300">สไตล์การพูด: </span>
                    {bioProfile.speech_style}
                  </p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="rounded-2xl border border-pink-400/20 bg-[#120922]/90 p-4 space-y-2">
                    <h4 className="font-display text-sm font-bold text-color-sakura">
                      บุคลิกภายนอก vs โลกภายใน
                    </h4>
                    <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                      <span className="text-pink-300 font-semibold">ภายนอก: </span>
                      {bioProfile.outer_personality}
                    </p>
                    <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                      <span className="text-violet-300 font-semibold">ภายใน: </span>
                      {bioProfile.inner_personality}
                    </p>
                  </section>

                  <section className="rounded-2xl border border-sky-400/20 bg-[#120922]/90 p-4 space-y-2">
                    <h4 className="font-display text-sm font-bold text-color-ocean">
                      ความปรารถนาและความกลัว
                    </h4>
                    <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                      <span className="text-emerald-300 font-semibold">ความปรารถนา: </span>
                      {bioProfile.desires}
                    </p>
                    <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                      <span className="text-amber-300 font-semibold">ความกลัวลึกๆ: </span>
                      {bioProfile.fears}
                    </p>
                  </section>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="rounded-2xl border border-emerald-400/20 bg-[#120922]/90 p-4 space-y-2">
                    <h4 className="font-display text-sm font-bold text-color-emerald">
                      จุดเด่นประจำตัว
                    </h4>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-ink-body list-disc pl-5">
                      {bioProfile.strengths.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ul>
                  </section>

                  <section className="rounded-2xl border border-rose-400/20 bg-[#120922]/90 p-4 space-y-2">
                    <h4 className="font-display text-sm font-bold text-color-ember">
                      มุมเปราะบางและจุดอ่อน
                    </h4>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-ink-body list-disc pl-5">
                      {bioProfile.weaknesses.map((wk, idx) => (
                        <li key={idx}>{wk}</li>
                      ))}
                    </ul>
                  </section>
                </div>

                <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-[#190b2e] to-[#0f071c] p-5 space-y-3">
                  <h4 className="font-display text-sm sm:text-base font-bold text-color-prism flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-400" />
                    ความลับส่วนตัว · แรงจูงใจ · เส้นทางพัฒนาการ
                  </h4>
                  <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                    <span className="text-fuchsia-300 font-semibold">ความลับส่วนตัว: </span>
                    {bioProfile.personal_secret}
                  </p>
                  <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                    <span className="text-amber-300 font-semibold">ประวัติความรักและความสัมพันธ์: </span>
                    {bioProfile.relationship_history}
                  </p>
                  <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                    <span className="text-sky-300 font-semibold">แรงจูงใจหลัก: </span>
                    {bioProfile.story_motivation}
                  </p>
                  <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                    <span className="text-emerald-300 font-semibold">เส้นเรื่องพัฒนาการ (Act 1→3): </span>
                    {bioProfile.character_arc}
                  </p>
                </section>
              </div>
            </div>
          )}

          {/* TAB 3: INTERACTIVE RELATIONSHIP GRAPH */}
          {activeTab === 'relationships' && (
            <GoddessRelationshipGraph
              initialFocusId={character.id}
              compact
              onSelectGoddess={
                onSwitchGoddess
                  ? (nextId) => {
                      onSwitchGoddess(nextId);
                    }
                  : undefined
              }
            />
          )}

          {/* TAB 4: 15 UNLOCKABLE ACHIEVEMENTS FOR THIS GODDESS */}
          {activeTab === 'achievements' && (
            <div className="space-y-5">
              {/* Summary Bar */}
              <div className="rounded-2xl border border-amber-400/25 bg-[#120a24] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    CHARACTER ACHIEVEMENTS · 15 MILESTONES
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl font-bold text-color-gold mt-0.5">
                    ความสำเร็จประจำตัวของ {character.name} ({unlockedAchCount}/15)
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
                    ปลดล็อกได้จากการเล่นปาจิงโกะ สะสมภาพแกลเลอรีทั้ง 13 ภาพ อ่านประวัติส่วนตัว และติดตามนิยายครบ 13 ฉาก
                  </p>
                </div>
                <div className="w-full sm:w-56 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="text-ink-soft">ความคืบหน้ารวม</span>
                    <span className="font-bold text-emerald-300">
                      {Math.round((unlockedAchCount / 15) * 100)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-400 to-fuchsia-400 transition-all duration-500"
                      style={{ width: `${Math.round((unlockedAchCount / 15) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 15 Achievements Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {achievements15.map((ach) => {
                  const tierStyle = TIER_STYLES[ach.tier];
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-2xl border p-4 flex flex-col gap-2.5 transition-all ${
                        ach.unlocked
                          ? `${tierStyle.border} ${tierStyle.bg}`
                          : 'border-white/10 bg-[#10091e]/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-black ${
                              ach.unlocked
                                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                                : 'bg-white/8 text-ink-soft border border-white/10'
                            }`}
                          >
                            {ach.code}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-ink-soft truncate">
                              {ach.category} ·{' '}
                              <span className={`font-bold ${tierStyle.text}`}>{ach.tier}</span>
                            </div>
                          </div>
                        </div>
                        {ach.unlocked ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />
                        ) : (
                          <Lock className="h-4 w-4 text-zinc-500 shrink-0" />
                        )}
                      </div>

                      <div>
                        <h4 className="font-display text-sm font-bold text-ink-bright leading-snug">
                          {ach.title}
                        </h4>
                        <p className="mt-1 text-xs text-ink-body leading-relaxed">
                          {ach.description}
                        </p>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-auto space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-mono-num">
                          <span className="text-ink-soft">
                            {ach.current.toLocaleString()} / {ach.target.toLocaleString()}
                          </span>
                          <span className={ach.unlocked ? 'text-emerald-300 font-bold' : 'text-pink-300'}>
                            {ach.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${ach.progressPercent}%`,
                              background: ach.unlocked
                                ? 'linear-gradient(90deg, #34d399, #38bdf8)'
                                : `linear-gradient(90deg, ${character.primaryColor}, #a855f7)`,
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-amber-200 truncate">
                            <Award className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                            ฉายา: {ach.rewardBadgeTitle}
                          </span>
                          {ach.unlocked && !ach.claimed ? (
                            <button
                              type="button"
                              onClick={() => setAchStore(claimCharacterAchievement(ach.id))}
                              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950 cursor-pointer shrink-0 hover:brightness-110"
                            >
                              <Sparkles className="h-3 w-3" />
                              รับตรา
                            </button>
                          ) : ach.claimed ? (
                            <span className="text-emerald-300 font-semibold shrink-0">
                              รับแล้ว ✓
                            </span>
                          ) : (
                            <span className="font-mono-num text-ink-soft shrink-0">
                              +{ach.bonusPoints.toLocaleString()} แต้ม
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {fullscreenOpen && currentItem && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setFullscreenOpen(false);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenOpen(false);
            }}
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={currentItem.imageUrl}
            alt={currentItem.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-w-full rounded-2xl object-contain shadow-2xl"
            style={{ filter: currentLight.filter }}
          />
        </div>
      )}
    </div>
  );
}

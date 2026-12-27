import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Heart,
  MapPin,
  Settings2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { NovelReaderView } from '../components/novel/NovelReaderView';
import { NovelStudioView } from '../components/novel/NovelStudioView';
import { INITIAL_NOVEL_CHARACTERS } from '../novel/characterProfiles';
import {
  generateNovelChapterWithAI,
  giveCharacterHeart,
  loadNovelDatabase,
  markArticleAsRead,
  resetNovelDatabaseToDefault,
  saveReadingScrollPosition,
  updateNovelArticle,
  updateNovelCharacterProfile,
} from '../novel/novelStore';
import type {
  NovelArticleRecord,
  NovelCharacterProfile,
  NovelDatabaseState,
} from '../novel/types';
import { runStoryUniquenessAudit } from '../novel/uniquenessEngine';
import type { CharacterId } from '../types/game';

type NovelViewMode = 'hub' | 'character' | 'reader' | 'studio';

interface NovelSystemScreenProps {
  initialCharacterId?: CharacterId;
}

export function NovelSystemScreen({ initialCharacterId = 'sakura' }: NovelSystemScreenProps) {
  const [db, setDb] = useState<NovelDatabaseState>(() => loadNovelDatabase());
  const [viewMode, setViewMode] = useState<NovelViewMode>('hub');
  const [selectedCharId, setSelectedCharId] = useState<CharacterId>(initialCharacterId);
  const [activeArticleId, setActiveArticleId] = useState<string>(`${initialCharacterId}_ch1`);
  const [studioTargetArticleId, setStudioTargetArticleId] = useState<string | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);

  const auditSummary = useMemo(() => runStoryUniquenessAudit(db.articles), [db.articles]);

  const totalReadChapters = useMemo(() => {
    return Object.values(db.relationships).reduce(
      (sum, rel) => sum + rel.read_article_ids.length,
      0
    );
  }, [db.relationships]);

  const selectedCharacter = db.characters[selectedCharId];
  const selectedRelationship = db.relationships[selectedCharId];

  const selectedCharacterChapters = useMemo(() => {
    return Object.values(db.articles)
      .filter((a) => a.character_id === selectedCharId && a.published)
      .sort((a, b) => a.article_number - b.article_number);
  }, [db.articles, selectedCharId]);

  const handleOpenCharacter = (charId: CharacterId) => {
    setSelectedCharId(charId);
    setProfileExpanded(false);
    setViewMode('character');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReader = (charId: CharacterId, articleId: string) => {
    setSelectedCharId(charId);
    setActiveArticleId(articleId);
    setViewMode('reader');
  };

  const handleMarkRead = (articleId: string) => {
    setDb((prev) => markArticleAsRead(prev, selectedCharId, articleId));
  };

  const handleSaveScroll = (articleId: string, pct: number) => {
    setDb((prev) => saveReadingScrollPosition(prev, selectedCharId, articleId, pct));
  };

  const handleGiveHeart = (charId: CharacterId) => {
    setDb((prev) => giveCharacterHeart(prev, charId));
  };

  const handleGenerateAIForArticle = async (
    article: NovelArticleRecord
  ): Promise<string | null> => {
    const res = await generateNovelChapterWithAI({
      db,
      characterId: article.character_id,
      articleNumber: article.article_number,
    });
    if (!res.ok) {
      return res.error;
    }
    setDb((prev) =>
      updateNovelArticle(prev, article.article_id, {
        title: res.title,
        location: res.location,
        summary: res.summary,
        content: res.content,
        ai_generated: true,
      })
    );
    return null;
  };

  const handleUpdateCharacter = (
    characterId: CharacterId,
    patch: Partial<Omit<NovelCharacterProfile, 'character_id' | 'images'>>
  ) => {
    setDb((prev) => updateNovelCharacterProfile(prev, characterId, patch));
  };

  const handleUpdateArticle = (
    articleId: string,
    patch: Partial<
      Pick<
        NovelArticleRecord,
        'title' | 'location' | 'summary' | 'content' | 'published' | 'image_slot_index' | 'ai_generated'
      >
    >
  ) => {
    setDb((prev) => updateNovelArticle(prev, articleId, patch));
  };

  // VIEW 1: READER
  if (viewMode === 'reader') {
    const article =
      db.articles[activeArticleId] ?? selectedCharacterChapters[0] ?? db.articles[`${selectedCharId}_ch1`];
    return (
      <NovelReaderView
        character={selectedCharacter}
        article={article}
        relationship={selectedRelationship}
        chapters={selectedCharacterChapters}
        onBackToCharacter={() => {
          setViewMode('character');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectChapter={(nextId) => setActiveArticleId(nextId)}
        onMarkRead={handleMarkRead}
        onSaveScrollPosition={handleSaveScroll}
        onGiveHeart={() => handleGiveHeart(selectedCharId)}
        onGenerateAI={handleGenerateAIForArticle}
        onOpenStudioForArticle={(art) => {
          setSelectedCharId(art.character_id);
          setStudioTargetArticleId(art.article_id);
          setViewMode('studio');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  // VIEW 2: STUDIO (CHARACTERS / 70 ARTICLES / UNIQUENESS AUDIT)
  if (viewMode === 'studio') {
    return (
      <NovelStudioView
        db={db}
        initialCharacterId={selectedCharId}
        initialArticleId={studioTargetArticleId}
        onBack={() => {
          setViewMode('hub');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onUpdateCharacter={handleUpdateCharacter}
        onUpdateArticle={handleUpdateArticle}
        onGenerateAI={handleGenerateAIForArticle}
        onResetDefaults={() => setDb(resetNovelDatabaseToDefault())}
        onOpenReader={handleOpenReader}
      />
    );
  }

  // VIEW 3: CHARACTER DETAIL & 7 CHAPTERS
  if (viewMode === 'character') {
    const lastArticleId = selectedRelationship.last_read_article_id;
    const resumeArticle =
      (lastArticleId && db.articles[lastArticleId]) || selectedCharacterChapters[0];

    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setViewMode('hub');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/12"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>กลับหน้ารวมตัวละครทั้ง 10 คน</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStudioTargetArticleId(`${selectedCharId}_ch1`);
              setViewMode('studio');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <Settings2 className="h-4 w-4" />
            <span>แก้ไขเรื่องราวของ {selectedCharacter.name}</span>
          </button>
        </div>

        {/* Hero Character Profile Banner */}
        <section className="mb-8 overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#160b28] via-[#120820] to-[#1e0d2a] shadow-2xl">
          <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12 md:p-7">
            <div className="md:col-span-4">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 shadow-xl">
                <img
                  src={selectedCharacter.images[0].imageUrl}
                  alt={selectedCharacter.name}
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-4">
                  <span
                    className="inline-block rounded-md px-2.5 py-1 text-[11px] font-bold text-white"
                    style={{ backgroundColor: selectedCharacter.accent_color }}
                  >
                    อายุ {selectedCharacter.age} ปี · {selectedCharacter.occupation}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-5 md:col-span-8">
              <div>
                <p className="text-xs font-bold tracking-wide text-pink-300">
                  {selectedCharacter.tagline}
                </p>
                <h1 className="font-plaque mt-1 text-3xl text-white sm:text-4xl">
                  {selectedCharacter.name}
                </h1>
                <p className="font-novel mt-3 text-sm leading-relaxed text-zinc-200 sm:text-base">
                  {selectedCharacter.short_intro}
                </p>
                <p className="mt-3 rounded-xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs italic text-amber-200">
                  “{selectedCharacter.catchphrase}”
                </p>
              </div>

              {/* Relationship Meter & Actions */}
              <div className="rounded-2xl border border-pink-400/20 bg-black/35 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-pink-200">
                    สถานะความสัมพันธ์: {selectedRelationship.relationship_stage}
                  </span>
                  <span className="font-bold text-amber-300">
                    ระดับความใกล้ชิด {selectedRelationship.affection_level}% · อ่านแล้ว{' '}
                    {selectedRelationship.story_progress}/7 บท
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${selectedRelationship.affection_level}%`,
                      background: `linear-gradient(90deg, ${selectedCharacter.accent_color}, ${selectedCharacter.secondary_color})`,
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {resumeArticle && (
                    <button
                      type="button"
                      onClick={() => handleOpenReader(selectedCharId, resumeArticle.article_id)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg transition-transform active:scale-95"
                      style={{
                        background: `linear-gradient(135deg, ${selectedCharacter.accent_color}, ${selectedCharacter.secondary_color})`,
                      }}
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>
                        {lastArticleId ? `อ่านต่อบทที่ ${resumeArticle.article_number}` : 'เริ่มอ่านบทที่ 1'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleGiveHeart(selectedCharId)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-pink-400/40 bg-pink-500/18 px-4 py-2.5 text-xs font-bold text-pink-200 transition-colors hover:bg-pink-500/28"
                  >
                    <Heart className="h-4 w-4 fill-current" />
                    <span>ส่งหัวใจ (+5% · รวม {selectedRelationship.hearts_given})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileExpanded((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/12"
                  >
                    <span>โปรไฟล์ลึกทั้ง 12 มิติ</span>
                    {profileExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Expandable 12-Dimension Character Architecture */}
          {profileExpanded && (
            <div className="grid grid-cols-1 gap-3 border-t border-white/10 bg-black/30 p-5 sm:grid-cols-2 lg:grid-cols-3 md:p-7">
              {(
                [
                  ['1. ประวัติและพื้นหลัง', selectedCharacter.background],
                  ['2. รูปลักษณ์และการแต่งกาย', selectedCharacter.appearance],
                  ['3. บุคลิกภายนอก', selectedCharacter.outer_personality],
                  ['4. บุคลิกภายใน', selectedCharacter.inner_personality],
                  ['5. นิสัยเฉพาะตัว', selectedCharacter.unique_habits],
                  ['6. สิ่งที่ชอบและไม่ชอบ', selectedCharacter.likes_dislikes],
                  ['7. วิธีพูดและน้ำเสียง', selectedCharacter.speech_style],
                  ['8. ความสนใจพิเศษ', selectedCharacter.interests],
                  ['9. จุดอ่อนทางอารมณ์', selectedCharacter.emotional_vulnerability],
                  ['10. วิธีแสดงความรัก', selectedCharacter.love_expression],
                  ['11. การตอบสนองเมื่อถูกจีบ', selectedCharacter.flirt_response],
                  ['12. พัฒนาการความสัมพันธ์', selectedCharacter.relationship_arc],
                ] as const
              ).map(([title, value]) => (
                <div
                  key={title}
                  className="rounded-xl border border-white/8 bg-[#160b28]/90 p-3.5"
                >
                  <p className="text-[11px] font-bold text-pink-300">{title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7 Chapters List with Mapped Character Illustrations */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-plaque text-2xl text-white">
              เรื่องราวทั้ง 7 บทของ {selectedCharacter.name}
            </h2>
            <span className="text-xs font-semibold text-zinc-400">
              บันทึกตำแหน่งการอ่านอัตโนมัติทุกบท
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {selectedCharacterChapters.map((art) => {
              const isRead = selectedRelationship.read_article_ids.includes(art.article_id);
              const savedPct = selectedRelationship.reading_positions[art.article_id] ?? 0;

              return (
                <article
                  key={art.article_id}
                  onClick={() => handleOpenReader(selectedCharId, art.article_id)}
                  className="group flex cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-[#140a24] transition-all hover:border-pink-400/50 hover:bg-[#1a0d2e]"
                >
                  <div className="relative w-28 shrink-0 overflow-hidden sm:w-36">
                    <img
                      src={art.cover_image}
                      alt={`${selectedCharacter.name} บทที่ ${art.article_number}`}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                      บทที่ {art.article_number}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-bold text-pink-300">
                          {art.category}
                        </span>
                        {isRead ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>อ่านแล้ว</span>
                          </span>
                        ) : savedPct > 5 ? (
                          <span className="text-[11px] font-bold text-amber-300">
                            ค้างไว้ {savedPct}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">ยังไม่อ่าน</span>
                        )}
                      </div>

                      <h3 className="font-plaque text-base leading-snug text-white group-hover:text-pink-200 sm:text-lg">
                        {art.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-300">
                        {art.summary}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5 text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-pink-400" />
                        <span className="truncate">{art.location}</span>
                      </span>
                      <span className="shrink-0 font-bold text-pink-300">
                        {savedPct > 5 && !isRead ? 'อ่านต่อ →' : 'เริ่มอ่าน →'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // VIEW 4: MAIN NOVEL HUB (10 ADULT CHARACTERS)
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      {/* Header Banner */}
      <section className="mb-8 rounded-3xl border border-pink-400/25 bg-gradient-to-br from-[#190a2b] via-[#12071f] to-[#230b27] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-amber-300">
              ห้องสมุดโรแมนติกผู้ใหญ่ 20+ · ภาษาไทยล้วน
            </p>
            <h1 className="font-plaque mt-1.5 bg-gradient-to-r from-pink-200 via-amber-200 to-fuchsia-200 bg-clip-text text-3xl text-transparent sm:text-4xl">
              คลังนิยายอนิเมะโรแมนติก 10 เทพธิดา
            </h1>
            <p className="font-novel mt-2.5 text-sm leading-relaxed text-zinc-300">
              ดื่มด่ำกับเรื่องราวความรักอันละเมียดละไมและชวนหวั่นไหวของหญิงสาววัยผู้ใหญ่ทั้ง 10 คน
              ครบ 70 บทที่เขียนโครงเรื่อง สถานที่ และบทสนทนาแยกขาดจากกันอย่างสิ้นเชิง พร้อมระบบขยายบทด้วยปัญญาประดิษฐ์
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setStudioTargetArticleId(null);
                setViewMode('studio');
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/18 px-4 py-3 text-xs font-extrabold text-amber-200 transition-colors hover:bg-amber-500/28"
            >
              <Settings2 className="h-4 w-4" />
              <span>สตูดิโอจัดการและตรวจความซ้ำ</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4">
          <div className="rounded-xl bg-black/35 px-4 py-3">
            <p className="text-[11px] text-zinc-400">ตัวละครวัย 20+</p>
            <p className="font-plaque mt-0.5 text-xl text-white">10 ตัวละคร</p>
          </div>
          <div className="rounded-xl bg-black/35 px-4 py-3">
            <p className="text-[11px] text-zinc-400">คลังบทนิยายทั้งหมด</p>
            <p className="font-plaque mt-0.5 text-xl text-pink-300">70 บทสมบูรณ์</p>
          </div>
          <div className="rounded-xl bg-black/35 px-4 py-3">
            <p className="text-[11px] text-zinc-400">ความคืบหน้าของคุณ</p>
            <p className="font-plaque mt-0.5 text-xl text-amber-300">
              อ่านแล้ว {totalReadChapters}/70
            </p>
          </div>
          <div className="rounded-xl bg-black/35 px-4 py-3">
            <p className="text-[11px] text-zinc-400">คะแนนความไม่ซ้ำ</p>
            <p className="font-plaque mt-0.5 inline-flex items-center gap-1.5 text-xl text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <span>{auditSummary.overallScore}%</span>
            </p>
          </div>
        </div>
      </section>

      {/* 10-Character Editorial Grid */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {INITIAL_NOVEL_CHARACTERS.map((ch) => {
          const profile = db.characters[ch.character_id];
          const rel = db.relationships[ch.character_id];
          return (
            <div
              key={ch.character_id}
              onClick={() => handleOpenCharacter(ch.character_id)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#140a24] shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-pink-400/55 hover:shadow-pink-500/15"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src={profile.images[0].imageUrl}
                  alt={profile.name}
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#140a24] via-[#140a24]/50 to-transparent px-3.5 pb-3 pt-12">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="font-plaque text-xl text-white">{profile.name}</p>
                      <p className="text-[11px] text-zinc-300">
                        อายุ {profile.age} ปี · {profile.occupation}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: profile.accent_color }}
                    >
                      {rel.story_progress}/7 บท
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <p className="text-[11px] font-semibold text-pink-300">{profile.tagline}</p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-300">
                    {profile.short_intro}
                  </p>
                </div>

                <div className="mt-3.5 space-y-2 border-t border-white/8 pt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">{rel.relationship_stage}</span>
                    <span className="font-bold text-amber-300">{rel.affection_level}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${rel.affection_level}%`,
                        background: `linear-gradient(90deg, ${profile.accent_color}, ${profile.secondary_color})`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs font-bold text-pink-200 group-hover:text-white">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      <span>อ่านเรื่องราว</span>
                    </span>
                    <span>→</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

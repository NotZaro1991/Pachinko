import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GitBranch,
  Search,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import {
  getStoryReadingProgress,
  countScenesForStory,
} from '../../novel/library/libraryStore';
import type {
  NovelGenre,
  NovelLibraryState,
  NovelStoryEntity,
} from '../../novel/library/types';

interface NovelLibraryHubProps {
  library: NovelLibraryState;
  userId: string;
  userPoints: number;
  highlightCharacterId?: string;
  onOpenStory: (characterId: string, storyId: string) => void;
  onOpenRelationships: () => void;
}

const GENRE_FILTERS: Array<{ value: 'ALL' | NovelGenre; label: string }> = [
  { value: 'ALL', label: 'ทุกแนวเรื่อง' },
  { value: 'Romantic Erotica', label: 'Romantic Erotica' },
  { value: 'Mature Romance', label: 'Mature Romance' },
  { value: 'Sensual Drama', label: 'Sensual Drama' },
  { value: 'Japanese Fantasy Romance', label: 'Japanese Fantasy' },
  { value: 'Emotional Relationship', label: 'Emotional' },
  { value: 'Romantic Mystery', label: 'Romantic Mystery' },
];

export const NovelLibraryHub: React.FC<NovelLibraryHubProps> = ({
  library,
  userId,
  userPoints,
  highlightCharacterId,
  onOpenStory,
  onOpenRelationships,
}) => {
  const [selectedGenre, setSelectedGenre] = useState<'ALL' | NovelGenre>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const visibleEntries = useMemo(() => {
    const storiesByChar: Record<string, NovelStoryEntity> = {};
    for (const story of Object.values(library.stories)) {
      if (story.status !== 'published') continue;
      const existing = storiesByChar[story.character_id];
      if (!existing || story.updated_at > existing.updated_at) {
        storiesByChar[story.character_id] = story;
      }
    }

    const q = searchQuery.trim().toLowerCase();

    return library.characterOrder
      .map((charId) => {
        const character = library.characters[charId];
        const story = storiesByChar[charId];
        if (!character || character.status !== 'active' || !story) return null;
        const totalScenes = countScenesForStory(library.scenes, story.id);
        const progress = getStoryReadingProgress(library, userId, story.id);
        const readCount = progress.completed_scenes.filter((n) => n >= 1 && n <= totalScenes).length;
        const unreadCount = Math.max(0, totalScenes - readCount);
        const percent = totalScenes > 0 ? Math.round((readCount / totalScenes) * 100) : 0;
        return {
          character,
          story,
          totalScenes,
          readCount,
          unreadCount,
          percent,
          lastScene: progress.last_scene,
        };
      })
      .filter((item): item is NonNullable<typeof item> => {
        if (!item) return false;
        if (
          selectedGenre !== 'ALL' &&
          item.story.genre !== selectedGenre &&
          !item.story.secondary_genres.includes(selectedGenre)
        ) {
          return false;
        }
        if (q) {
          const hay = `${item.character.name_th} ${item.character.name_en} ${item.story.title} ${item.story.genre} ${item.character.archetype_tagline}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }, [library, userId, selectedGenre, searchQuery]);

  const totalStats = useMemo(() => {
    const allPublished = library.characterOrder
      .map((cid) =>
        Object.values(library.stories).find(
          (s) => s.character_id === cid && s.status === 'published'
        )
      )
      .filter((s): s is NovelStoryEntity => Boolean(s));

    let totalScenesAll = 0;
    let totalReadAll = 0;
    for (const st of allPublished) {
      const count = countScenesForStory(library.scenes, st.id);
      totalScenesAll += count;
      const prog = getStoryReadingProgress(library, userId, st.id);
      totalReadAll += prog.completed_scenes.filter((n) => n >= 1 && n <= count).length;
    }
    return {
      storyCount: allPublished.length,
      totalScenesAll,
      totalReadAll,
      overallPercent:
        totalScenesAll > 0 ? Math.round((totalReadAll / totalScenesAll) * 100) : 0,
    };
  }, [library, userId]);

  return (
    <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28">
      {/* Top Editorial Hero Band */}
      <header className="relative rounded-3xl border border-fuchsia-400/25 bg-[#10091c]/85 backdrop-blur-xl px-5 py-6 sm:px-8 sm:py-7 shadow-[0_24px_60px_rgba(4,2,12,0.75)] overflow-hidden mb-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-pink-400/65 to-transparent"
        />

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-pink-300">
              ANIME VISUAL NOVEL LIBRARY · 10 GODDESSES · 130 CONNECTED SCENES
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-color-prism tracking-wide leading-tight">
              คลังนิยายโรแมนติกแห่งสิบเทพธิดา
            </h1>
            <p className="font-novel text-sm sm:text-base text-ink-body leading-relaxed">
              ดื่มด่ำเรื่องราวต่อเนื่องครบ 3 องก์ 13 ฉากของทั้ง 10 ตัวละคร พร้อมภาพประกอบเต็มขนาดคมชัดตามด้วยบทความอ่านสบายตา
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs sm:text-sm font-mono-num">
              <span className="text-sky-200 font-semibold">{totalStats.storyCount} เรื่องหลัก</span>
              <span className="text-fuchsia-400/50">·</span>
              <span className="text-violet-200 font-semibold">{totalStats.totalScenesAll} ฉากทั้งหมด</span>
              <span className="text-fuchsia-400/50">·</span>
              <span className="text-pink-300 font-bold">
                อ่านแล้ว {totalStats.totalReadAll}/{totalStats.totalScenesAll} ฉาก ({totalStats.overallPercent}%)
              </span>
              <span className="text-fuchsia-400/50">·</span>
              <span className="text-amber-300 font-bold">
                คะแนนสะสม {userPoints.toLocaleString()} แต้ม
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenRelationships}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500/25 to-pink-500/25 hover:from-purple-500/35 hover:to-pink-500/35 border border-pink-400/40 text-pink-100 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
            >
              <GitBranch className="w-4 h-4 text-pink-300" />
              <span>กราฟเครือข่ายความสัมพันธ์</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {GENRE_FILTERS.map((item) => {
              const active = selectedGenre === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSelectedGenre(item.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-pink-500/90 to-purple-600/90 text-white shadow-[0_0_20px_rgba(236,72,153,0.35)]'
                      : 'text-ink-soft hover:text-white hover:bg-white/6'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-purple-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อตัวละครหรือชื่อเรื่อง..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-purple-400/25 focus:border-pink-400/60 focus:outline-none text-xs sm:text-sm text-white placeholder:text-purple-300/50"
            />
          </div>
        </div>
      </header>

      {/* 10-Character Anime Visual Novel Grid */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#10091c]/75 backdrop-blur-lg p-12 text-center">
          <p className="text-ink-body text-sm">
            ไม่พบเรื่องนิยายที่ตรงกับเงื่อนไขการค้นหา
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedGenre('ALL');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/40 text-pink-200 text-xs font-semibold cursor-pointer"
          >
            แสดงทั้ง 10 ตัวละคร
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {visibleEntries.map(
            ({ character, story, totalScenes, readCount, unreadCount, percent, lastScene }) => {
              const isHighlighted = highlightCharacterId === character.id;
              const isCompleted = totalScenes > 0 && readCount >= totalScenes;
              const ctaLabel = isCompleted
                ? 'อ่านซ้ำอีกครั้ง'
                : readCount > 0
                  ? `อ่านนิยายต่อ (ฉาก ${lastScene})`
                  : 'เริ่มอ่าน';

              return (
                <article
                  key={character.id}
                  className={`group relative flex flex-col rounded-2xl overflow-hidden bg-[#0e0819]/90 backdrop-blur-xl border transition-all duration-300 hover:-translate-y-1.5 ${
                    isHighlighted
                      ? 'border-pink-400/70 shadow-[0_14px_40px_rgba(236,72,153,0.28)]'
                      : 'border-purple-400/22 hover:border-pink-400/55 shadow-[0_12px_32px_rgba(5,2,14,0.65)]'
                  }`}
                >
                  {/* Full Natural Aspect Portrait Frame */}
                  <button
                    type="button"
                    onClick={() => onOpenStory(character.id, story.id)}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-[#090510] text-left cursor-pointer"
                  >
                    <img
                      src={character.character_image}
                      alt={`${character.name_th} (${character.name_en})`}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0e0819] via-[#0e0819]/15 to-transparent" />
                    <div
                      className="absolute inset-x-0 top-0 h-0.5 opacity-85"
                      style={{ backgroundColor: character.accent_color }}
                    />

                    {isCompleted && (
                      <span
                        title="อ่านครบทุกฉากแล้ว"
                        className="absolute top-3 right-3 inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/90 text-white shadow-lg"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    )}

                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-lg font-extrabold text-white tracking-tight">
                          {character.name_th}
                        </h2>
                        <span
                          className="text-xs font-bold tracking-wider uppercase"
                          style={{ color: character.accent_color }}
                        >
                          {character.name_en}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-200/90 line-clamp-1 mt-0.5 font-medium">
                        {character.archetype_tagline}
                      </p>
                    </div>
                  </button>

                  {/* Card Details & Progress */}
                  <div className="flex flex-col flex-1 p-4 pt-2.5 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold tracking-wide text-sky-300 truncate">
                        {story.genre}
                      </p>
                      <h3 className="font-novel text-sm font-bold text-ink-bright line-clamp-2 leading-snug min-h-[2.5rem]">
                        {story.title}
                      </h3>
                    </div>

                    <div className="mt-auto space-y-2 pt-2 border-t border-white/10">
                      <div className="grid grid-cols-3 gap-1 text-[11px] font-mono-num">
                        <div>
                          <div className="text-ink-soft">ทั้งหมด</div>
                          <div className="text-white font-bold">{totalScenes} ฉาก</div>
                        </div>
                        <div>
                          <div className="text-ink-soft">อ่านแล้ว</div>
                          <div className="text-pink-300 font-bold">{readCount} ฉาก</div>
                        </div>
                        <div>
                          <div className="text-ink-soft">ยังไม่อ่าน</div>
                          <div className="text-sky-200 font-bold">{unreadCount} ฉาก</div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono-num text-ink-soft">
                          <span>ความคืบหน้าการอ่าน</span>
                          <span className="font-bold text-emerald-300">{percent}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${percent}%`,
                              background: `linear-gradient(90deg, ${character.accent_color}, #c084fc)`,
                            }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenStory(character.id, story.id)}
                        className="w-full mt-1.5 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-white transition-all cursor-pointer shadow-md hover:brightness-110"
                        style={{
                          background: `linear-gradient(135deg, ${character.accent_color}, #7c3aed)`,
                        }}
                      >
                        {readCount > 0 ? (
                          <BookOpen className="w-3.5 h-3.5" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span className="truncate">{ctaLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            }
          )}
        </div>
      )}
    </div>
  );
};

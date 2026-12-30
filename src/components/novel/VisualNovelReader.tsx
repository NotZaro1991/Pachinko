import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitBranch,
  Heart,
  List,
  MapPin,
  Maximize2,
  Sparkles,
  Type,
  User,
  X,
} from 'lucide-react';
import { getSortedScenesForStory } from '../../novel/library/continuityEngine';
import { getRelationshipsForCharacter } from '../../novel/library/relationshipNetwork';
import {
  NOVEL_ACT_DEFINITIONS,
  type NovelCharacterEntity,
  type NovelLibraryState,
  type NovelReadingProgressEntity,
  type NovelStoryEntity,
} from '../../novel/library/types';

interface VisualNovelReaderProps {
  library: NovelLibraryState;
  character: NovelCharacterEntity;
  story: NovelStoryEntity;
  progress: NovelReadingProgressEntity;
  onBackToLibrary: () => void;
  onJumpToCharacter: (characterId: string) => void;
  onUpdateProgress: (updates: {
    lastScene?: number;
    markSceneCompleted?: number;
    scrollPosition?: { sceneNumber: number; percent: number };
  }) => void;
}

type FontSizePreset = 'sm' | 'md' | 'lg';

const FONT_SIZE_CLASS: Record<FontSizePreset, string> = {
  sm: 'text-[16px] leading-[1.95]',
  md: 'text-[18px] leading-[2.05]',
  lg: 'text-[20px] leading-[2.1]',
};

export const VisualNovelReader: React.FC<VisualNovelReaderProps> = ({
  library,
  character,
  story,
  progress,
  onBackToLibrary,
  onJumpToCharacter,
  onUpdateProgress,
}) => {
  const scenes = useMemo(
    () => getSortedScenesForStory(story.id, library.scenes),
    [story.id, library.scenes]
  );

  const initialScene = Math.min(
    Math.max(1, progress.last_scene || 1),
    Math.max(1, scenes.length)
  );
  const [activeSceneNumber, setActiveSceneNumber] = useState<number>(initialScene);
  const [fontSize, setFontSize] = useState<FontSizePreset>('md');
  const [showProfilePanel, setShowProfilePanel] = useState<boolean>(false);
  const [showTocDrawer, setShowTocDrawer] = useState<boolean>(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const articleTopRef = useRef<HTMLDivElement | null>(null);
  const scrollSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const safeNum = Math.min(
      Math.max(1, progress.last_scene || 1),
      Math.max(1, scenes.length)
    );
    setActiveSceneNumber(safeNum);
    setShowProfilePanel(false);
    setShowTocDrawer(false);
  }, [story.id]);

  const currentScene = useMemo(
    () => scenes.find((s) => s.scene_number === activeSceneNumber) || scenes[0],
    [scenes, activeSceneNumber]
  );

  const completedSet = useMemo(
    () => new Set<number>(progress.completed_scenes),
    [progress.completed_scenes]
  );

  const connectedRelationships = useMemo(
    () => getRelationshipsForCharacter(character.id, Object.values(library.relationships)),
    [character.id, library.relationships]
  );

  useEffect(() => {
    if (!currentScene) return;
    onUpdateProgress({
      lastScene: currentScene.scene_number,
      markSceneCompleted: currentScene.scene_number,
    });
  }, [currentScene?.id]);

  useEffect(() => {
    if (!currentScene) return;
    if (articleTopRef.current) {
      articleTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentScene?.id]);

  useEffect(() => {
    if (!currentScene) return;
    const handleScroll = () => {
      if (scrollSaveTimerRef.current) {
        window.clearTimeout(scrollSaveTimerRef.current);
      }
      scrollSaveTimerRef.current = window.setTimeout(() => {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.round((window.scrollY / maxScroll) * 100);
        onUpdateProgress({
          scrollPosition: { sceneNumber: currentScene.scene_number, percent: pct },
        });
      }, 450);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollSaveTimerRef.current) window.clearTimeout(scrollSaveTimerRef.current);
    };
  }, [currentScene?.scene_number]);

  const currentIdx = scenes.findIndex((s) => s.scene_number === currentScene?.scene_number);
  const prevScene = currentIdx > 0 ? scenes[currentIdx - 1] : null;
  const nextScene =
    currentIdx >= 0 && currentIdx < scenes.length - 1 ? scenes[currentIdx + 1] : null;

  const currentActDef = useMemo(
    () =>
      NOVEL_ACT_DEFINITIONS.find((a) => a.act === (currentScene?.act_number || 1)) ||
      NOVEL_ACT_DEFINITIONS[0],
    [currentScene?.act_number]
  );

  const paragraphs = useMemo(() => {
    if (!currentScene) return [];
    return currentScene.scene_content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [currentScene]);

  const readCount = progress.completed_scenes.filter((n) => n >= 1 && n <= scenes.length).length;
  const progressPercent = scenes.length > 0 ? Math.round((readCount / scenes.length) * 100) : 0;

  if (!currentScene) {
    return (
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-ink-body">ยังไม่มีฉากในเรื่องนี้</p>
        <button
          type="button"
          onClick={onBackToLibrary}
          className="mt-4 px-5 py-2.5 rounded-xl bg-pink-500/80 text-white text-sm font-semibold cursor-pointer"
        >
          กลับคลังนิยาย
        </button>
      </div>
    );
  }

  return (
    <div ref={articleTopRef} className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-28">
      {/* Top Sticky Reader Bar */}
      <div className="sticky top-2 z-30 rounded-2xl border border-fuchsia-400/25 bg-[#0d0718]/92 backdrop-blur-xl px-3.5 py-2.5 sm:px-5 shadow-[0_12px_36px_rgba(3,1,10,0.75)] mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToLibrary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-ink-bright text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-pink-300" />
              <span>กลับคลังนิยาย</span>
            </button>
            <div className="min-w-0 hidden sm:block">
              <div className="flex items-center gap-2 text-xs text-ink-soft truncate">
                <span className="font-bold text-color-sakura">{character.name_th}</span>
                <span className="text-fuchsia-400/50">·</span>
                <span className="truncate text-ink-body">{story.title}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono-num text-amber-300 font-bold px-2">
              ฉาก {currentScene.scene_number}/{scenes.length}
            </span>

            {/* Font size selector */}
            <div className="inline-flex items-center rounded-xl bg-black/45 border border-white/12 p-0.5">
              <Type className="w-3.5 h-3.5 text-sky-300 mx-1.5 hidden sm:block" />
              {(['sm', 'md', 'lg'] as FontSizePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFontSize(preset)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    fontSize === preset
                      ? 'bg-pink-500/85 text-white'
                      : 'text-ink-soft hover:text-white'
                  }`}
                >
                  {preset === 'sm' ? 'เล็ก' : preset === 'md' ? 'กลาง' : 'ใหญ่'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowProfilePanel((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                showProfilePanel
                  ? 'bg-pink-500/25 border-pink-400/55 text-pink-100'
                  : 'bg-white/6 border-white/12 text-ink-bright hover:bg-white/12'
              }`}
            >
              <User className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden sm:inline">โปรไฟล์ตัวละคร</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTocDrawer((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer lg:hidden ${
                showTocDrawer
                  ? 'bg-purple-500/30 border-purple-400/55 text-white'
                  : 'bg-white/6 border-white/12 text-ink-bright hover:bg-white/12'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>13 ฉาก</span>
            </button>
          </div>
        </div>

        {/* Hairline reading progress indicator */}
        <div className="mt-2 h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPercent}%`,
              background: `linear-gradient(90deg, ${character.accent_color}, #c084fc)`,
            }}
          />
        </div>
      </div>

      {/* Character Hero & Story Overview Header */}
      <section className="rounded-2xl border border-purple-400/25 bg-[#10091c]/85 backdrop-blur-xl p-5 sm:p-6 mb-6 shadow-[0_18px_45px_rgba(4,2,12,0.65)]">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <button
            type="button"
            onClick={() => setLightboxUrl(character.character_image)}
            className="relative w-24 h-32 sm:w-28 sm:h-36 rounded-xl overflow-hidden shrink-0 border border-white/15 group cursor-pointer"
          >
            <img
              src={character.character_image}
              alt={character.name_th}
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          </button>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-xl sm:text-3xl font-extrabold text-color-prism">
                {character.name_th}
              </h1>
              <span
                className="text-xs sm:text-sm font-bold tracking-widest uppercase"
                style={{ color: character.accent_color }}
              >
                {character.name_en}
              </span>
              <span className="text-xs text-amber-200 font-medium">
                อายุ {character.age} ปี · {character.occupation}
              </span>
            </div>
            <h2 className="font-novel text-base sm:text-xl font-bold text-color-sakura">
              {story.title}
            </h2>
            <p className="font-novel text-xs sm:text-sm text-ink-body leading-relaxed">
              {story.synopsis}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft pt-0.5">
              <span className="text-sky-300 font-semibold">{story.genre}</span>
              <span className="text-fuchsia-400/50">·</span>
              <span className="font-mono-num text-emerald-300 font-semibold">
                อ่านแล้ว {readCount}/{scenes.length} ฉาก
              </span>
              <span className="text-fuchsia-400/50">·</span>
              <span className="italic text-pink-200">“{character.signature_quote}”</span>
            </div>
          </div>
        </div>

        {showProfilePanel && (
          <div className="mt-5 pt-5 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm font-novel">
            <div className="space-y-2.5 text-ink-body leading-relaxed">
              <h3 className="font-display text-sm font-bold text-color-gold tracking-wide">
                ข้อมูลเชิงลึกและจิตวิทยาตัวละคร
              </h3>
              <p>
                <span className="text-pink-300 font-semibold">เบื้องหลัง: </span>
                {character.biography}
              </p>
              <p>
                <span className="text-sky-300 font-semibold">บุคลิกภายนอก: </span>
                {character.outer_personality}
              </p>
              <p>
                <span className="text-violet-300 font-semibold">บุคลิกภายใน: </span>
                {character.inner_personality}
              </p>
              <p>
                <span className="text-emerald-300 font-semibold">ความปรารถนา: </span>
                {character.desires}
              </p>
              <p>
                <span className="text-amber-300 font-semibold">ความกลัว: </span>
                {character.fears}
              </p>
              <p>
                <span className="text-fuchsia-300 font-semibold">เส้นเรื่องพัฒนาการ (Act 1→3): </span>
                {character.character_arc}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-color-ocean tracking-wide flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-sky-300" />
                <span>ความสัมพันธ์กับตัวละครอื่น ({connectedRelationships.length})</span>
              </h3>
              <div className="space-y-2.5">
                {connectedRelationships.map((rel) => {
                  const otherId =
                    rel.character_a === character.id ? rel.character_b : rel.character_a;
                  const otherChar = library.characters[otherId];
                  if (!otherChar) return null;
                  return (
                    <div
                      key={rel.id}
                      className="rounded-xl bg-black/35 border border-white/10 p-3 flex items-start gap-3"
                    >
                      <img
                        src={otherChar.character_image}
                        alt={otherChar.name_th}
                        className="w-10 h-12 rounded-lg object-cover object-top shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-color-sakura">
                            {otherChar.name_th} ({otherChar.name_en})
                          </span>
                          <button
                            type="button"
                            onClick={() => onJumpToCharacter(otherChar.id)}
                            className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline cursor-pointer"
                          >
                            อ่านเรื่องของเธอ
                          </button>
                        </div>
                        <p className="text-[11px] text-amber-200/90 mt-0.5">
                          {rel.relationship_type} · สนิท {rel.closeness_level}% · ไว้ใจ{' '}
                          {rel.trust_level}%
                        </p>
                        <p className="text-xs text-ink-body mt-1">
                          {rel.feelings_toward_each_other}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Two-Column Visual Novel Stage + 13-Scene TOC */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
        {/* Reading Stage: FULL-WIDTH FULL-FRAME IMAGE FIRST, FOLLOWED CLEANLY BY THE ARTICLE */}
        <article className="rounded-3xl border border-purple-400/25 bg-[#0d0818]/92 backdrop-blur-xl overflow-hidden shadow-[0_24px_60px_rgba(3,1,12,0.82)]">
          {/* 1. FULL UNOBSTRUCTED SCENE ILLUSTRATION (Full width, complete height, zero cropped heads or text overlap) */}
          <figure className="relative w-full bg-[#07040e] border-b border-white/10">
            <img
              src={currentScene.illustration}
              alt={currentScene.scene_title}
              onClick={() => setLightboxUrl(currentScene.illustration)}
              className="block w-full h-auto cursor-zoom-in select-none"
            />
            <button
              type="button"
              onClick={() => setLightboxUrl(currentScene.illustration)}
              title="ขยายภาพประกอบเต็มจอ"
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/65 hover:bg-black/85 border border-white/20 text-xs font-semibold text-white backdrop-blur-md cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-pink-300" />
              <span>ขยายเต็มจอ</span>
            </button>
          </figure>

          {/* 2. SCENE HEADING & METADATA CLEANLY BELOW THE IMAGE */}
          <header className="px-5 sm:px-9 pt-6 pb-5 border-b border-white/10 bg-[#110920]/70">
            <div className="text-xs font-bold tracking-[0.16em] uppercase text-amber-300">
              {currentActDef.titleTh} · ฉากที่ {String(currentScene.scene_number).padStart(2, '0')}{' '}
              — {currentScene.scene_role_th}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-color-aurora mt-2 leading-snug">
              {currentScene.scene_title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs sm:text-sm text-ink-soft">
              <span className="inline-flex items-center gap-1.5 text-pink-200">
                <MapPin className="w-3.5 h-3.5 text-pink-400" />
                {currentScene.location}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sky-200">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                {currentScene.time_of_day}
              </span>
              <span className="font-mono-num text-emerald-300/90">
                ~{currentScene.word_count.toLocaleString()} คำ
              </span>
            </div>

            {currentScene.featured_character_ids.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                <span className="text-violet-300 font-semibold">ตัวละครร่วมฉาก:</span>
                {currentScene.featured_character_ids.map((cid) => {
                  const guest = library.characters[cid];
                  if (!guest) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onJumpToCharacter(guest.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/6 hover:bg-pink-500/20 border border-white/12 text-pink-200 font-medium transition-colors cursor-pointer"
                    >
                      <img
                        src={guest.character_image}
                        alt={guest.name_th}
                        className="w-4 h-4 rounded-full object-cover object-top"
                      />
                      <span>{guest.name_th}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </header>

          {/* 3. COMFORTABLE THAI LITERARY ARTICLE PROSE */}
          <div className="px-5 sm:px-9 py-7 sm:py-9">
            <div className={`max-w-[68ch] mx-auto space-y-6 prose-comfort ${FONT_SIZE_CLASS[fontSize]}`}>
              {paragraphs.map((para, idx) => {
                const isDialogue = para.startsWith('“') || para.startsWith('"');
                if (isDialogue) {
                  return (
                    <blockquote
                      key={idx}
                      className="rounded-2xl bg-gradient-to-r from-pink-500/10 via-purple-500/8 to-transparent border border-pink-400/25 px-4 sm:px-5 py-3.5 text-pink-100 font-medium italic"
                    >
                      {para}
                    </blockquote>
                  );
                }
                return (
                  <p key={idx} className="text-ink-bright/95">
                    {para}
                  </p>
                );
              })}
            </div>

            {/* Continuity Bridge Box */}
            <div className="max-w-[68ch] mx-auto mt-9 pt-6 border-t border-white/10">
              <div className="rounded-2xl bg-purple-950/45 border border-purple-400/25 p-4 sm:p-5">
                <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-color-gold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>สรุปความต่อเนื่องของฉากที่ {currentScene.scene_number}</span>
                </div>
                <p className="font-novel text-xs sm:text-sm text-ink-body mt-2 leading-relaxed">
                  {currentScene.continuity_summary}
                </p>
              </div>

              {/* Scene 13 Finale Celebration */}
              {currentScene.scene_number === scenes.length && scenes.length >= 13 && (
                <div className="mt-5 rounded-2xl border border-pink-400/40 bg-gradient-to-br from-pink-500/18 via-purple-600/15 to-indigo-950/45 p-5 text-center space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-color-sakura text-sm font-bold tracking-wide uppercase">
                    <Heart className="w-4 h-4 text-pink-400" />
                    <span>จบบริบูรณ์ · {character.name_th} ({character.name_en})</span>
                  </div>
                  <p className="font-novel text-sm text-ink-body">
                    คุณได้อ่านเรื่องราวทั้ง {scenes.length} ฉากของ {character.name_th} ครบสมบูรณ์แล้ว ลองติดตามเส้นเรื่องของเพื่อนสนิทและพันธมิตรในเครือข่ายความสัมพันธ์ต่อได้เลย
                  </p>
                  {connectedRelationships.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                      {connectedRelationships.slice(0, 3).map((rel) => {
                        const peerId =
                          rel.character_a === character.id ? rel.character_b : rel.character_a;
                        const peer = library.characters[peerId];
                        if (!peer) return null;
                        return (
                          <button
                            key={peer.id}
                            type="button"
                            onClick={() => onJumpToCharacter(peer.id)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-pink-500/30 border border-white/15 text-xs text-white font-semibold transition-all cursor-pointer"
                          >
                            <img
                              src={peer.character_image}
                              alt={peer.name_th}
                              className="w-5 h-5 rounded-full object-cover object-top"
                            />
                            <span>อ่านเรื่องของ {peer.name_th}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Scene Navigation */}
            <nav className="max-w-[68ch] mx-auto mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!prevScene}
                onClick={() => prevScene && setActiveSceneNumber(prevScene.scene_number)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed border border-white/12 text-xs sm:text-sm text-ink-bright font-semibold transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>ฉากก่อนหน้า</span>
              </button>

              <button
                type="button"
                onClick={onBackToLibrary}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-xs sm:text-sm text-sky-200 font-semibold transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>กลับคลังนิยาย</span>
              </button>

              <button
                type="button"
                disabled={!nextScene}
                onClick={() => nextScene && setActiveSceneNumber(nextScene.scene_number)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer shadow-lg hover:brightness-110"
                style={{
                  background: nextScene
                    ? `linear-gradient(135deg, ${character.accent_color}, #7c3aed)`
                    : 'rgba(255,255,255,0.08)',
                }}
              >
                <span>
                  {nextScene ? `ฉากถัดไป (ฉาก ${nextScene.scene_number})` : 'ครบทุกฉากแล้ว'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          </div>
        </article>

        {/* Right Sidebar: 13-Scene TOC Grouped by ACT 1 / ACT 2 / ACT 3 */}
        <aside
          className={`${
            showTocDrawer ? 'block' : 'hidden'
          } lg:block lg:sticky lg:top-24 rounded-2xl border border-purple-400/25 bg-[#10091c]/88 backdrop-blur-xl p-4 shadow-[0_18px_45px_rgba(4,2,12,0.7)] max-h-[82vh] overflow-y-auto`}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
            <div>
              <h3 className="font-display text-sm font-bold text-color-gold">
                สารบัญ {scenes.length} ฉาก
              </h3>
              <p className="text-[11px] text-emerald-300 font-mono-num font-semibold">
                อ่านแล้ว {readCount}/{scenes.length} ฉาก ({progressPercent}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTocDrawer(false)}
              className="lg:hidden p-1.5 rounded-lg text-purple-200 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {NOVEL_ACT_DEFINITIONS.map((actDef) => {
              const actScenes = scenes.filter((s) => s.act_number === actDef.act);
              if (actScenes.length === 0) return null;
              return (
                <div key={actDef.act} className="space-y-1.5">
                  <div className="px-1">
                    <div className="text-[11px] font-bold tracking-wider uppercase text-pink-300">
                      {actDef.titleTh}
                    </div>
                    <div className="text-[10px] text-ink-soft">{actDef.subtitleTh}</div>
                  </div>

                  <div className="space-y-1">
                    {actScenes.map((sc) => {
                      const isActive = sc.scene_number === currentScene.scene_number;
                      const isRead = completedSet.has(sc.scene_number);
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setActiveSceneNumber(sc.scene_number);
                            setShowTocDrawer(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-pink-500/25 to-purple-600/25 border-pink-400/55 text-white'
                              : 'bg-white/[0.03] hover:bg-white/[0.07] border-transparent text-ink-body'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono-num font-bold shrink-0 ${
                              isActive
                                ? 'bg-pink-500 text-white'
                                : isRead
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                  : 'bg-white/10 text-ink-soft'
                            }`}
                          >
                            {isRead && !isActive ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              String(sc.scene_number).padStart(2, '0')
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold line-clamp-1">
                              {sc.scene_title}
                            </div>
                            <div className="text-[10px] text-ink-soft truncate">
                              {sc.scene_role_th}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Illustration Zoom Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/12 hover:bg-white/22 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt={currentScene.scene_title}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
};

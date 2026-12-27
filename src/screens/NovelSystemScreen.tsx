import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Heart,
  Image as ImageIcon,
  Lock,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NovelReaderView } from '../components/novel/NovelReaderView';
import { INITIAL_NOVEL_CHARACTERS } from '../novel/characterProfiles';
import {
  countUnlockedNovelChapters,
  countUnlockedNovelImages,
  evaluateNovelChapterUnlock,
  evaluateNovelImageUnlock,
  getCharacterUnlockRequirement,
  giveCharacterHeart,
  isNovelCharacterUnlocked,
  loadNovelDatabase,
  markArticleAsRead,
  saveReadingScrollPosition,
} from '../novel/novelStore';
import type { NovelDatabaseState } from '../novel/types';
import type { CharacterId, GameConfig, PlayerProfile } from '../types/game';

type NovelViewMode = 'hub' | 'character' | 'reader';

interface NovelSystemScreenProps {
  initialCharacterId?: CharacterId;
  profile: PlayerProfile;
  config: GameConfig;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
}

export function NovelSystemScreen({
  initialCharacterId = 'sakura',
  profile,
  config,
  onRegisterBackInterceptor,
}: NovelSystemScreenProps) {
  const [db, setDb] = useState<NovelDatabaseState>(() => loadNovelDatabase());
  const [viewMode, setViewMode] = useState<NovelViewMode>('hub');
  const [selectedCharId, setSelectedCharId] = useState<CharacterId>(initialCharacterId);
  const [activeArticleId, setActiveArticleId] = useState<string>(`${initialCharacterId}_ch1`);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (lightboxImage !== null || viewMode !== 'hub') {
      onRegisterBackInterceptor(() => {
        if (lightboxImage !== null) {
          setLightboxImage(null);
          return true;
        }
        if (viewMode === 'reader') {
          setViewMode('character');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return true;
        }
        if (viewMode === 'character') {
          setViewMode('hub');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return true;
        }
        return false;
      });
    } else {
      onRegisterBackInterceptor(null);
    }
    return () => onRegisterBackInterceptor(null);
  }, [lightboxImage, viewMode, onRegisterBackInterceptor]);

  const selectedCharacter = db.characters[selectedCharId];
  const selectedRelationship = db.relationships[selectedCharId];

  const selectedCharacterChapters = useMemo(() => {
    return Object.values(db.articles)
      .filter((a) => a.character_id === selectedCharId && a.published)
      .sort((a, b) => a.article_number - b.article_number);
  }, [db.articles, selectedCharId]);

  const handleOpenCharacter = (charId: CharacterId) => {
    const unlocked = isNovelCharacterUnlocked(charId, profile, config);
    if (!unlocked) {
      const reqPts = getCharacterUnlockRequirement(charId, config);
      const targetName = db.characters[charId]?.name ?? 'ตัวละครนี้';
      setLockedNotice(
        `${targetName} ยังล็อกอยู่ · สะสมคะแนนครบ ${reqPts.toLocaleString()} แต้มเพื่อปลดล็อกภาพและบทความ`
      );
      return;
    }
    setLockedNotice(null);
    setSelectedCharId(charId);
    setViewMode('character');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReader = (charId: CharacterId, articleId: string, articleNumber: number) => {
    const status = evaluateNovelChapterUnlock(charId, articleNumber, profile, config);
    if (!status.unlocked) return;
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

  // VIEW 1: READER
  if (viewMode === 'reader') {
    const article =
      db.articles[activeArticleId] ??
      selectedCharacterChapters[0] ??
      db.articles[`${selectedCharId}_ch1`];
    const chapterStatus = evaluateNovelChapterUnlock(
      selectedCharId,
      article.article_number,
      profile,
      config
    );
    if (!chapterStatus.unlocked) {
      setViewMode('character');
      return null;
    }

    return (
      <NovelReaderView
        character={selectedCharacter}
        article={article}
        relationship={selectedRelationship}
        chapters={selectedCharacterChapters}
        getChapterUnlockStatus={(num) =>
          evaluateNovelChapterUnlock(selectedCharId, num, profile, config)
        }
        onBackToCharacter={() => {
          setViewMode('character');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectChapter={(nextId) => {
          const nextArt = db.articles[nextId];
          if (!nextArt) return;
          const nextStatus = evaluateNovelChapterUnlock(
            selectedCharId,
            nextArt.article_number,
            profile,
            config
          );
          if (!nextStatus.unlocked) return;
          setActiveArticleId(nextId);
        }}
        onMarkRead={handleMarkRead}
        onSaveScrollPosition={handleSaveScroll}
        onGiveHeart={() => handleGiveHeart(selectedCharId)}
      />
    );
  }

  // VIEW 2: CHARACTER DETAIL (CONDITIONAL 7 IMAGES + 7 CHAPTERS)
  if (viewMode === 'character') {
    const unlockedImgCount = countUnlockedNovelImages(selectedCharId, profile, config);
    const unlockedChCount = countUnlockedNovelChapters(selectedCharId, profile, config);
    const firstUnlockedChapter = selectedCharacterChapters.find(
      (ch) => evaluateNovelChapterUnlock(selectedCharId, ch.article_number, profile, config).unlocked
    );
    const lastArticleId = selectedRelationship.last_read_article_id;
    const lastReadArticle = lastArticleId ? db.articles[lastArticleId] : null;
    const resumeArticle =
      lastReadArticle &&
      evaluateNovelChapterUnlock(selectedCharId, lastReadArticle.article_number, profile, config)
        .unlocked
        ? lastReadArticle
        : firstUnlockedChapter;

    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setViewMode('hub');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-all hover:bg-white/12 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 text-cyan-300" />
            <span>กลับหน้ารวมตัวละคร</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <span className="rounded-lg border border-white/12 bg-white/6 px-3 py-1.5">
              ภาพปลดล็อก {unlockedImgCount}/7
            </span>
            <span className="rounded-lg border border-white/12 bg-white/6 px-3 py-1.5">
              บทความปลดล็อก {unlockedChCount}/7
            </span>
          </div>
        </div>

        {/* Clean Compact Character Header */}
        <section className="mb-8 overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#160b28] via-[#120820] to-[#1e0d2a] p-5 shadow-2xl sm:p-6">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-xl sm:h-40 sm:w-32">
              <img
                src={selectedCharacter.images[0].imageUrl}
                alt={selectedCharacter.name}
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="font-plaque text-3xl text-white sm:text-4xl">
                {selectedCharacter.name}
              </h1>

              {/* Relationship Meter */}
              <div className="mt-3 max-w-md">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-pink-200">
                    {selectedRelationship.relationship_stage}
                  </span>
                  <span className="font-bold text-amber-300">
                    {selectedRelationship.affection_level}% · อ่านแล้ว{' '}
                    {selectedRelationship.story_progress}/7
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${selectedRelationship.affection_level}%`,
                      background: `linear-gradient(90deg, ${selectedCharacter.accent_color}, ${selectedCharacter.secondary_color})`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                {resumeArticle && (
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenReader(
                        selectedCharId,
                        resumeArticle.article_id,
                        resumeArticle.article_number
                      )
                    }
                    className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg transition-transform active:scale-95"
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
                  className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-pink-400/40 bg-pink-500/18 px-4 py-2.5 text-xs font-bold text-pink-200 transition-all hover:bg-pink-500/28 active:scale-95"
                >
                  <Heart className="h-4 w-4 fill-current" />
                  <span>ส่งหัวใจ ({selectedRelationship.hearts_given})</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 7 Character Images (Conditional Unlock Grid) */}
        <section className="mb-9">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-plaque flex items-center gap-2 text-2xl text-white">
              <ImageIcon className="h-5 w-5 text-pink-300" />
              <span>ภาพสะสมของ {selectedCharacter.name}</span>
            </h2>
            <span className="text-xs font-semibold text-zinc-400">
              ปลดล็อกแล้ว {unlockedImgCount}/7 ภาพ
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {selectedCharacter.images.map((img, idx) => {
              const slotNum = idx + 1;
              const unlock = evaluateNovelImageUnlock(selectedCharId, slotNum, profile, config);

              return (
                <button
                  key={`${selectedCharId}-${img.poseKey}`}
                  type="button"
                  disabled={!unlock.unlocked}
                  onClick={() =>
                    unlock.unlocked &&
                    setLightboxImage({
                      url: img.imageUrl,
                      title: `${selectedCharacter.name} · ภาพที่ ${slotNum}`,
                    })
                  }
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                    unlock.unlocked
                      ? 'cursor-pointer border-white/15 bg-[#140a24] hover:-translate-y-0.5 hover:border-pink-400/60'
                      : 'cursor-not-allowed border-white/8 bg-[#10081c] opacity-85'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    <img
                      src={img.imageUrl}
                      alt={`${selectedCharacter.name} ภาพที่ ${slotNum}`}
                      className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                        unlock.unlocked
                          ? 'group-hover:scale-105'
                          : 'scale-105 blur-[7px] brightness-40 grayscale'
                      }`}
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                      ภาพ {slotNum}
                    </span>

                    {!unlock.unlocked && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 p-2.5 text-center">
                        <Lock className="mb-1.5 h-5 w-5 text-amber-300" />
                        <p className="text-[10px] font-bold leading-snug text-amber-200">
                          {unlock.requirementText}
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${unlock.progressPct}%` }}
                          />
                        </div>
                        <span className="mt-1 text-[9px] text-zinc-300">{unlock.statusText}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7 Chapters List (Conditional Unlock Grid) */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-plaque flex items-center gap-2 text-2xl text-white">
              <BookOpen className="h-5 w-5 text-amber-300" />
              <span>บทความของ {selectedCharacter.name}</span>
            </h2>
            <span className="text-xs font-semibold text-zinc-400">
              ปลดล็อกแล้ว {unlockedChCount}/7 บท
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {selectedCharacterChapters.map((art) => {
              const unlock = evaluateNovelChapterUnlock(
                selectedCharId,
                art.article_number,
                profile,
                config
              );
              const isRead = selectedRelationship.read_article_ids.includes(art.article_id);
              const savedPct = selectedRelationship.reading_positions[art.article_id] ?? 0;

              return (
                <article
                  key={art.article_id}
                  onClick={() => {
                    if (unlock.unlocked) {
                      handleOpenReader(selectedCharId, art.article_id, art.article_number);
                    }
                  }}
                  className={`group flex overflow-hidden rounded-2xl border transition-all ${
                    unlock.unlocked
                      ? 'cursor-pointer border-white/10 bg-[#140a24] hover:border-pink-400/50 hover:bg-[#1a0d2e]'
                      : 'cursor-not-allowed border-white/8 bg-[#10081c] opacity-80'
                  }`}
                >
                  <div className="relative w-24 shrink-0 overflow-hidden sm:w-32">
                    <img
                      src={art.cover_image}
                      alt={`${selectedCharacter.name} บทที่ ${art.article_number}`}
                      className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                        unlock.unlocked
                          ? 'group-hover:scale-105'
                          : 'blur-[6px] brightness-40 grayscale'
                      }`}
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                      บทที่ {art.article_number}
                    </span>
                    {!unlock.unlocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <Lock className="h-5 w-5 text-amber-300" />
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-pink-300">
                          บทที่ {art.article_number}
                        </span>
                        {!unlock.unlocked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                            <Lock className="h-3 w-3" />
                            <span>ล็อก</span>
                          </span>
                        ) : isRead ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>อ่านแล้ว</span>
                          </span>
                        ) : savedPct > 5 ? (
                          <span className="text-[11px] font-bold text-amber-300">
                            ค้างไว้ {savedPct}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">พร้อมอ่าน</span>
                        )}
                      </div>

                      <h3
                        className={`font-plaque text-base leading-snug sm:text-lg ${
                          unlock.unlocked ? 'text-white group-hover:text-pink-200' : 'text-zinc-400'
                        }`}
                      >
                        {art.title}
                      </h3>
                    </div>

                    {unlock.unlocked ? (
                      <div className="mt-3 flex items-center justify-end border-t border-white/8 pt-2.5 text-[11px]">
                        <span className="font-bold text-pink-300">
                          {savedPct > 5 && !isRead ? 'อ่านต่อ →' : 'เปิดอ่าน →'}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3 border-t border-white/8 pt-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="truncate font-semibold text-amber-200">
                            {unlock.requirementText}
                          </span>
                          <span className="shrink-0 text-zinc-400">{unlock.statusText}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${unlock.progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Unlocked Full Image Lightbox */}
        {lightboxImage && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-enter relative max-h-[90vh] max-w-lg overflow-hidden rounded-2xl border border-white/20 bg-[#120824] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="ปิดภาพ"
                className="absolute right-3 top-3 z-10 flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-black/75 text-white transition-transform hover:bg-black active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[80vh] w-full object-contain"
              />
              <div className="border-t border-white/10 px-4 py-2.5 text-center text-xs font-bold text-pink-200">
                {lightboxImage.title}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VIEW 3: MAIN NOVEL HUB (CLEAN CHARACTER GRID WITH CONDITIONAL UNLOCKS)
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-plaque bg-gradient-to-r from-pink-200 via-amber-200 to-fuchsia-200 bg-clip-text text-3xl text-transparent sm:text-4xl">
          คลังนิยาย
        </h1>
        <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-200">
          คะแนนสะสมของคุณ:{' '}
          <span className="font-mono-num font-bold text-amber-300">
            {profile.totalPoints.toLocaleString()}
          </span>{' '}
          แต้ม
        </div>
      </div>

      {lockedNotice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-xs font-semibold text-amber-200">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{lockedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockedNotice(null)}
            className="cursor-pointer rounded-md p-1 text-amber-200 hover:bg-white/10"
            aria-label="ปิดข้อความ"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 10-Character Conditional Unlock Grid */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {INITIAL_NOVEL_CHARACTERS.map((ch) => {
          const charProfile = db.characters[ch.character_id];
          const isUnlocked = isNovelCharacterUnlocked(ch.character_id, profile, config);
          const reqPts = getCharacterUnlockRequirement(ch.character_id, config);
          const unlockedImgs = countUnlockedNovelImages(ch.character_id, profile, config);
          const unlockedChs = countUnlockedNovelChapters(ch.character_id, profile, config);
          const charProgressPct =
            reqPts > 0 ? Math.min(100, Math.round((profile.totalPoints / reqPts) * 100)) : 100;

          return (
            <div
              key={ch.character_id}
              onClick={() => handleOpenCharacter(ch.character_id)}
              className={`group flex flex-col overflow-hidden rounded-2xl border shadow-lg transition-all duration-300 ${
                isUnlocked
                  ? 'cursor-pointer border-white/12 bg-[#140a24] hover:-translate-y-1 hover:border-pink-400/55 hover:shadow-pink-500/15'
                  : 'cursor-pointer border-white/8 bg-[#10081c] opacity-85 hover:border-amber-400/40'
              }`}
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src={charProfile.images[0].imageUrl}
                  alt={charProfile.name}
                  className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                    isUnlocked ? 'group-hover:scale-105' : 'brightness-45 grayscale'
                  }`}
                />

                {!isUnlocked && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-3 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/60 bg-black/75 text-amber-300 shadow-lg">
                      <Lock className="h-5 w-5" />
                    </div>
                    <span className="mt-2 rounded-md bg-black/80 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                      ปลดล็อกที่ {reqPts.toLocaleString()} แต้ม
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#140a24] via-[#140a24]/60 to-transparent px-3.5 pb-3 pt-12">
                  <p className="font-plaque text-xl text-white">{charProfile.name}</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                {isUnlocked ? (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-zinc-300">
                      <span>ภาพ {unlockedImgs}/7</span>
                      <span>บทความ {unlockedChs}/7</span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2 text-xs font-bold text-pink-200 group-hover:text-white">
                      <span>เปิดคลังตัวละคร</span>
                      <span>→</span>
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-amber-200">
                      <span>ความคืบหน้าปลดล็อก</span>
                      <span>{charProgressPct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${charProgressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

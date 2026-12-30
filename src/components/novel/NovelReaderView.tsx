import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Feather,
  Heart,
  Lock,
  Type,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NovelUnlockStatus } from '../../novel/novelStore';
import type {
  NovelArticleRecord,
  NovelCharacterProfile,
  NovelRelationshipRecord,
} from '../../novel/types';

type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';

const FONT_SIZE_OPTIONS: Array<{ id: ReaderFontSize; label: string; className: string }> = [
  { id: 'sm', label: 'เล็ก', className: 'text-[15px] leading-[1.95]' },
  { id: 'md', label: 'กลาง', className: 'text-[17px] leading-[2.05]' },
  { id: 'lg', label: 'ใหญ่', className: 'text-[19px] leading-[2.12]' },
  { id: 'xl', label: 'ใหญ่มาก', className: 'text-[22px] leading-[2.15]' },
];

interface NovelReaderViewProps {
  character: NovelCharacterProfile;
  article: NovelArticleRecord;
  relationship: NovelRelationshipRecord;
  chapters: NovelArticleRecord[];
  getChapterUnlockStatus: (articleNumber: number) => NovelUnlockStatus;
  onBackToCharacter: () => void;
  onSelectChapter: (articleId: string) => void;
  onMarkRead: (articleId: string) => void;
  onSaveScrollPosition: (articleId: string, pct: number) => void;
  onGiveHeart: () => void;
  nextContinuousChapterNumber?: number;
  hasExistingContinuousChapter?: boolean;
  onOpenOrWriteContinuous?: () => void;
}

export function NovelReaderView({
  character,
  article,
  relationship,
  chapters,
  getChapterUnlockStatus,
  onBackToCharacter,
  onSelectChapter,
  onMarkRead,
  onSaveScrollPosition,
  onGiveHeart,
  nextContinuousChapterNumber = 8,
  hasExistingContinuousChapter = false,
  onOpenOrWriteContinuous,
}: NovelReaderViewProps) {
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [scrollPct, setScrollPct] = useState<number>(
    relationship.reading_positions[article.article_id] ?? 0
  );
  const [heartPop, setHeartPop] = useState(false);

  const articleBodyRef = useRef<HTMLDivElement | null>(null);
  const heartPopTimerRef = useRef<number | null>(null);
  const lastSavedPctRef = useRef<number>(relationship.reading_positions[article.article_id] ?? 0);
  const hasAutoMarkedReadRef = useRef<boolean>(
    relationship.read_article_ids.includes(article.article_id)
  );

  useEffect(() => {
    return () => {
      if (heartPopTimerRef.current !== null) {
        window.clearTimeout(heartPopTimerRef.current);
      }
    };
  }, []);

  const isRead = relationship.read_article_ids.includes(article.article_id);
  const currentIdx = chapters.findIndex((c) => c.article_id === article.article_id);
  const prevChapter = currentIdx > 0 ? chapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < chapters.length - 1 ? chapters[currentIdx + 1] : null;
  const prevUnlock = prevChapter ? getChapterUnlockStatus(prevChapter.article_number) : null;
  const nextUnlock = nextChapter ? getChapterUnlockStatus(nextChapter.article_number) : null;

  const fontConfig =
    FONT_SIZE_OPTIONS.find((opt) => opt.id === fontSize) ?? FONT_SIZE_OPTIONS[1];

  const paragraphs = article.content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Restore saved reading position when opening a chapter
  useEffect(() => {
    hasAutoMarkedReadRef.current = relationship.read_article_ids.includes(article.article_id);
    const savedPct = relationship.reading_positions[article.article_id] ?? 0;
    lastSavedPctRef.current = savedPct;
    setScrollPct(savedPct);

    const timer = window.setTimeout(() => {
      const el = articleBodyRef.current;
      if (!el) return;
      if (savedPct > 6 && savedPct < 96) {
        const rect = el.getBoundingClientRect();
        const absoluteTop = window.scrollY + rect.top;
        const targetY = absoluteTop + (el.scrollHeight * savedPct) / 100 - 120;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 80);

    return () => window.clearTimeout(timer);
    // Intentionally reset on chapter change only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article.article_id]);

  // Track and auto-save scroll progress & mark read at >= 88%
  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = articleBodyRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const totalTrack = Math.max(1, el.scrollHeight - window.innerHeight * 0.55);
        const passed = Math.max(0, -rect.top + window.innerHeight * 0.35);
        const pct = Math.max(0, Math.min(100, Math.round((passed / totalTrack) * 100)));
        setScrollPct(pct);

        if (Math.abs(pct - lastSavedPctRef.current) >= 5 || pct === 100) {
          lastSavedPctRef.current = pct;
          onSaveScrollPosition(article.article_id, pct);
        }

        if (pct >= 88 && !hasAutoMarkedReadRef.current) {
          hasAutoMarkedReadRef.current = true;
          onMarkRead(article.article_id);
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [article.article_id, onMarkRead, onSaveScrollPosition]);

  const handleSendHeart = () => {
    setHeartPop(true);
    onGiveHeart();
    if (heartPopTimerRef.current !== null) {
      window.clearTimeout(heartPopTimerRef.current);
    }
    heartPopTimerRef.current = window.setTimeout(() => {
      heartPopTimerRef.current = null;
      setHeartPop(false);
    }, 550);
  };

  return (
    <div className="min-h-screen bg-[#0b0614] text-zinc-100">
      {/* Top Sticky Reading Progress & Font Controls */}
      <div className="sticky top-[108px] z-20 border-b border-white/10 bg-[#0d0718]/96 text-zinc-100 backdrop-blur-md md:top-[64px]">
        <div
          className="h-[3px] transition-all duration-200"
          style={{
            width: `${scrollPct}%`,
            background: `linear-gradient(90deg, ${character.accent_color}, ${character.secondary_color})`,
          }}
        />
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <button
            type="button"
            onClick={onBackToCharacter}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl bg-white/8 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-all hover:bg-white/15 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 text-cyan-300" />
            <span>กลับหน้าของ {character.name}</span>
          </button>

          {/* Font size selector */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            <Type className="ml-1.5 h-3.5 w-3.5 opacity-60" />
            {FONT_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontSize(opt.id)}
                className={`min-h-[38px] cursor-pointer touch-manipulation rounded-lg px-2.5 py-1 text-xs font-semibold transition-all active:scale-95 ${
                  fontSize === opt.id
                    ? 'bg-pink-600 text-white'
                    : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Article Container */}
      <article className="mx-auto max-w-3xl px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-8 sm:px-6">
        {/* Clean Minimal Chapter Header */}
        <header className="mb-7 text-center">
          <span
            className="inline-block rounded-md px-3 py-1 text-xs font-bold text-white"
            style={{
              background: `linear-gradient(135deg, ${character.accent_color}, ${character.secondary_color})`,
            }}
          >
            {character.name} · บทที่ {article.article_number}
          </span>

          <h1 className="font-plaque mt-3 text-2xl font-normal leading-snug tracking-wide text-white sm:text-4xl">
            {article.title}
          </h1>
        </header>

        {/* Clean Character Illustration */}
        <figure className="mb-8 overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-2xl">
          <div className="relative mx-auto aspect-[3/4] max-h-[540px] w-full overflow-hidden">
            <img
              src={article.cover_image}
              alt={`${character.name} — ${article.title}`}
              className="h-full w-full object-cover object-top"
            />
          </div>
        </figure>

        {/* Prose Body (Sarabun Thai literary typography) */}
        <div
          ref={articleBodyRef}
          className={`font-novel space-y-6 rounded-2xl border border-white/10 bg-[#130b20]/90 p-6 text-[#f1eaf7] shadow-2xl sm:p-10 ${fontConfig.className}`}
        >
          {paragraphs.map((para, idx) => (
            <p key={idx} className="indent-7 tracking-[0.01em] whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>

        {/* End-of-Chapter Read Confirmation & Heart */}
        <div className="mt-8 rounded-2xl border border-pink-400/20 bg-[#160c26] p-5 sm:p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-white">
                {character.name} · {relationship.relationship_stage} ({relationship.affection_level}%)
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                อ่านแล้ว {relationship.story_progress}/7 บท · หัวใจ{' '}
                {relationship.hearts_given.toLocaleString()} ดวง
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isRead ? (
                <button
                  type="button"
                  onClick={() => onMarkRead(article.article_id)}
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-bold text-emerald-200 transition-all hover:bg-emerald-500/30 active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>บันทึกว่าอ่านแล้ว</span>
                </button>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>อ่านจบบทนี้แล้ว</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleSendHeart}
                className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-md transition-transform active:scale-95 ${
                  heartPop ? 'scale-110' : ''
                }`}
                style={{
                  background: `linear-gradient(135deg, #ec4899, ${character.accent_color})`,
                }}
              >
                <Heart className="h-4 w-4 fill-current" />
                <span>ส่งหัวใจ (+5%)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Prev / Next Chapter Navigation (Locked chapters stay locked) */}
        <nav aria-label="เปลี่ยนบทนิยาย" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {prevChapter && prevUnlock?.unlocked ? (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.article_id)}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-5 w-5 shrink-0 text-pink-400" />
              <div className="min-w-0">
                <p className="text-[11px] opacity-70">บทก่อนหน้า (บทที่ {prevChapter.article_number})</p>
                <p className="truncate text-sm font-bold">{prevChapter.title}</p>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextChapter ? (
            nextUnlock?.unlocked ? (
              <button
                type="button"
                onClick={() => {
                  if (!isRead) onMarkRead(article.article_id);
                  onSelectChapter(nextChapter.article_id);
                }}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-pink-400/25 bg-pink-500/10 p-4 text-right transition-colors hover:bg-pink-500/18"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] opacity-70">
                    บทถัดไป (บทที่ {nextChapter.article_number})
                  </p>
                  <p className="truncate text-sm font-bold">{nextChapter.title}</p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-pink-400" />
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/4 p-4 text-right opacity-80">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-amber-300">
                    บทที่ {nextChapter.article_number} ยังล็อกอยู่
                  </p>
                  <p className="truncate text-xs font-semibold text-zinc-300">
                    {nextUnlock?.requirementText}
                  </p>
                </div>
                <Lock className="h-5 w-5 shrink-0 text-amber-300" />
              </div>
            )
          ) : onOpenOrWriteContinuous ? (
            <button
              type="button"
              onClick={() => {
                if (!isRead) onMarkRead(article.article_id);
                onOpenOrWriteContinuous();
              }}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/15 p-4 text-right text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-amber-300/90">สานต่อเรื่องราวจากบทที่ 7</p>
                <p className="truncate text-sm font-bold text-white">
                  {hasExistingContinuousChapter
                    ? 'อ่านต่อบทที่ 8 (นิยายต่อเนื่อง)'
                    : `เขียนตอนต่อไป (บทที่ ${nextContinuousChapterNumber})`}
                </p>
              </div>
              <Feather className="h-5 w-5 shrink-0 text-amber-300" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!isRead) onMarkRead(article.article_id);
                onBackToCharacter();
              }}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 p-4 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>กลับหน้ารวมบทของ {character.name}</span>
            </button>
          )}
        </nav>
      </article>
    </div>
  );
}

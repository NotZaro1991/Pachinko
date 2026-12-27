import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Heart,
  Loader2,
  MapPin,
  Moon,
  PenLine,
  Sparkles,
  Sun,
  Type,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  NovelArticleRecord,
  NovelCharacterProfile,
  NovelRelationshipRecord,
} from '../../novel/types';

type ReaderTheme = 'night' | 'cream';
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
  onBackToCharacter: () => void;
  onSelectChapter: (articleId: string) => void;
  onMarkRead: (articleId: string) => void;
  onSaveScrollPosition: (articleId: string, pct: number) => void;
  onGiveHeart: () => void;
  onGenerateAI: (article: NovelArticleRecord) => Promise<string | null>;
  onOpenStudioForArticle: (article: NovelArticleRecord) => void;
}

export function NovelReaderView({
  character,
  article,
  relationship,
  chapters,
  onBackToCharacter,
  onSelectChapter,
  onMarkRead,
  onSaveScrollPosition,
  onGiveHeart,
  onGenerateAI,
  onOpenStudioForArticle,
}: NovelReaderViewProps) {
  const [theme, setTheme] = useState<ReaderTheme>('night');
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [scrollPct, setScrollPct] = useState<number>(
    relationship.reading_positions[article.article_id] ?? 0
  );
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);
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

  const fontConfig =
    FONT_SIZE_OPTIONS.find((opt) => opt.id === fontSize) ?? FONT_SIZE_OPTIONS[1];

  const paragraphs = article.content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Restore saved reading position when opening a chapter
  useEffect(() => {
    setAiError(null);
    setAiSuccess(null);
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

  const handleRunAI = async () => {
    if (generatingAI) return;
    setGeneratingAI(true);
    setAiError(null);
    setAiSuccess(null);
    const err = await onGenerateAI(article);
    setGeneratingAI(false);
    if (err) {
      setAiError(err);
    } else {
      setAiSuccess('สร้างและขยายเนื้อหาฉบับสมบูรณ์ด้วยปัญญาประดิษฐ์เรียบร้อยแล้ว');
    }
  };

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

  const isCream = theme === 'cream';

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isCream ? 'bg-[#f6efe4] text-[#2a1d24]' : 'bg-[#0b0614] text-zinc-100'
      }`}
    >
      {/* Top Sticky Reading Progress & Controls */}
      <div
        className={`sticky top-[54px] z-20 border-b backdrop-blur-md transition-colors md:top-[61px] ${
          isCream
            ? 'border-[#d7c6b3] bg-[#f6efe4]/95 text-[#2a1d24]'
            : 'border-white/10 bg-[#0d0718]/95 text-zinc-100'
        }`}
      >
        <div
          className="h-[3px] transition-all duration-200"
          style={{
            width: `${scrollPct}%`,
            background: `linear-gradient(90deg, ${character.accent_color}, ${character.secondary_color})`,
          }}
        />
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            onClick={onBackToCharacter}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isCream
                ? 'bg-[#e7dac9] text-[#35212b] hover:bg-[#ddccb7]'
                : 'bg-white/8 text-zinc-200 hover:bg-white/15'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับหน้าของ {character.name}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Font size selector */}
            <div
              className={`inline-flex items-center gap-1 rounded-lg border p-0.5 ${
                isCream ? 'border-[#d7c6b3] bg-[#efe5d7]' : 'border-white/10 bg-white/5'
              }`}
            >
              <Type className="ml-1.5 h-3.5 w-3.5 opacity-60" />
              {FONT_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFontSize(opt.id)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    fontSize === opt.id
                      ? 'bg-pink-600 text-white'
                      : isCream
                        ? 'text-[#5b4450] hover:bg-[#e5d6c3]'
                        : 'text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Theme switcher */}
            <button
              type="button"
              onClick={() => setTheme(isCream ? 'night' : 'cream')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isCream
                  ? 'border-[#c8b29b] bg-[#2a1d24] text-[#f6efe4]'
                  : 'border-amber-300/30 bg-amber-400/12 text-amber-200 hover:bg-amber-400/20'
              }`}
            >
              {isCream ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>โหมดกลางคืน</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>โหมดถนอมสายตา</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenStudioForArticle(article)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isCream
                  ? 'border-[#ccb8a3] bg-[#efe5d7] text-[#3c2732] hover:bg-[#e5d6c3]'
                  : 'border-white/12 bg-white/6 text-zinc-200 hover:bg-white/12'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>แก้ไขบทนี้</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Article Container */}
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6">
        {/* Chapter Header */}
        <header className="mb-8 text-center">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            <span
              className="rounded-md px-2.5 py-1 text-white"
              style={{
                background: `linear-gradient(135deg, ${character.accent_color}, ${character.secondary_color})`,
              }}
            >
              บทที่ {article.article_number} จาก 7 · {article.category}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 ${
                isCream
                  ? 'border-[#d3c1ae] bg-[#efe5d7] text-[#4c3541]'
                  : 'border-white/12 bg-white/6 text-zinc-300'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-pink-400" />
              <span>{article.location}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 ${
                isCream
                  ? 'border-[#d3c1ae] bg-[#efe5d7] text-[#4c3541]'
                  : 'border-white/12 bg-white/6 text-zinc-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              <span>ประมาณ {article.word_count.toLocaleString()} คำ</span>
            </span>
          </div>

          <h1
            className={`font-plaque mb-3 text-2xl font-normal leading-snug tracking-wide sm:text-4xl ${
              isCream ? 'text-[#24131c]' : 'text-white'
            }`}
          >
            {article.title}
          </h1>

          <p className={`text-sm ${isCream ? 'text-[#6a4e5c]' : 'text-zinc-400'}`}>
            เรื่องราวของ{' '}
            <span className="font-semibold" style={{ color: character.accent_color }}>
              {character.name}
            </span>{' '}
            (อายุ {character.age} ปี · {character.occupation}) · ความคืบหน้าการอ่าน {scrollPct}%
          </p>
        </header>

        {/* Strict Character-Locked High-Res Chapter Illustration */}
        <figure className="mb-8 overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-2xl">
          <div className="relative mx-auto aspect-[3/4] max-h-[560px] w-full overflow-hidden">
            <img
              src={article.cover_image}
              alt={`${character.name} — ${article.title}`}
              className="h-full w-full object-cover object-top"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent px-5 pb-4 pt-14">
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-200">
                <span>
                  ภาพประจำบทที่ {article.image_slot_index} ของ {character.name}
                </span>
                {article.ai_generated && (
                  <span className="rounded bg-fuchsia-500/30 px-2 py-0.5 text-[11px] font-semibold text-fuchsia-200">
                    ฉบับขยายด้วยปัญญาประดิษฐ์
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">{article.summary}</p>
            </div>
          </div>
        </figure>

        {/* AI Chapter Expansion Action Strip */}
        <div
          className={`mb-8 rounded-2xl border p-4 ${
            isCream
              ? 'border-[#d6c2ae] bg-[#efe5d7]'
              : 'border-fuchsia-400/25 bg-gradient-to-r from-[#1a0d2a] via-[#170c24] to-[#230e27]'
          }`}
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p
                className={`text-sm font-bold ${
                  isCream ? 'text-[#2b1721]' : 'text-fuchsia-200'
                }`}
              >
                ขยายบทนิยายฉบับยาวพิเศษ (1,200–1,800 คำ)
              </p>
              <p className={`text-xs ${isCream ? 'text-[#644a56]' : 'text-zinc-400'}`}>
                เขียนใหม่และขยายฉากอารมณ์ บทสนทนา และบรรยากาศเฉพาะของ {character.name} โดยไม่ซ้ำกับบทอื่นทั้ง 70 บท
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRunAI()}
              disabled={generatingAI}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background: `linear-gradient(135deg, ${character.accent_color}, ${character.secondary_color})`,
              }}
            >
              {generatingAI ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังประพันธ์เนื้อหา...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>สร้างฉบับขยายด้วยปัญญาประดิษฐ์</span>
                </>
              )}
            </button>
          </div>
          {aiError && (
            <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
              {aiError}
            </p>
          )}
          {aiSuccess && (
            <p className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
              {aiSuccess}
            </p>
          )}
        </div>

        {/* Prose Body (Sarabun Thai literary typography) */}
        <div
          ref={articleBodyRef}
          className={`font-novel space-y-6 rounded-2xl border p-6 sm:p-10 ${fontConfig.className} ${
            isCream
              ? 'border-[#ded0bf] bg-[#fbf7f0] text-[#281b22] shadow-sm'
              : 'border-white/10 bg-[#130b20]/90 text-[#f1eaf7] shadow-2xl'
          }`}
        >
          {paragraphs.map((para, idx) => (
            <p key={idx} className="indent-7 tracking-[0.01em] whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>

        {/* End-of-Chapter Relationship Interaction & Read Confirmation */}
        <div
          className={`mt-8 rounded-2xl border p-5 sm:p-6 ${
            isCream
              ? 'border-[#d6c2ae] bg-[#efe5d7]'
              : 'border-pink-400/20 bg-[#160c26]'
          }`}
        >
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className={`text-sm font-bold ${isCream ? 'text-[#2a1721]' : 'text-white'}`}>
                ความสัมพันธ์กับ {character.name}: {relationship.relationship_stage} (ระดับความใกล้ชิด{' '}
                {relationship.affection_level}%)
              </p>
              <p className={`mt-1 text-xs ${isCream ? 'text-[#664b58]' : 'text-zinc-400'}`}>
                อ่านแล้ว {relationship.story_progress} จาก 7 บท · ส่งหัวใจแล้ว{' '}
                {relationship.hearts_given.toLocaleString()} ดวง
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isRead ? (
                <button
                  type="button"
                  onClick={() => onMarkRead(article.article_id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500/30"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>บันทึกว่าอ่านจบบทนี้แล้ว</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>อ่านจบบทนี้แล้ว</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleSendHeart}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-md transition-transform active:scale-95 ${
                  heartPop ? 'scale-110' : ''
                }`}
                style={{
                  background: `linear-gradient(135deg, #ec4899, ${character.accent_color})`,
                }}
              >
                <Heart className="h-4 w-4 fill-current" />
                <span>ส่งหัวใจให้ {character.name} (+5%)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Prev / Next Chapter Navigation */}
        <nav
          aria-label="เปลี่ยนบทนิยาย"
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.article_id)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                isCream
                  ? 'border-[#d6c2ae] bg-[#fbf7f0] hover:bg-[#efe5d7]'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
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
            <button
              type="button"
              onClick={() => {
                if (!isRead) onMarkRead(article.article_id);
                onSelectChapter(nextChapter.article_id);
              }}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-right transition-colors ${
                isCream
                  ? 'border-[#d6c2ae] bg-[#fbf7f0] hover:bg-[#efe5d7]'
                  : 'border-pink-400/25 bg-pink-500/10 hover:bg-pink-500/18'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] opacity-70">บทถัดไป (บทที่ {nextChapter.article_number})</p>
                <p className="truncate text-sm font-bold">{nextChapter.title}</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-pink-400" />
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
              <span>จบบริบูรณ์ครบ 7 บท · กลับหน้ารวมตัวละคร</span>
            </button>
          )}
        </nav>
      </article>
    </div>
  );
}

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Feather,
  Heart,
  ShieldCheck,
  Type,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  ChapterIllustrationBinding,
  CharacterMemory,
  ContinuousChapterRecord,
} from '../../novel/continuous/types';
import type { NovelCharacterProfile, NovelRelationshipRecord } from '../../novel/types';

type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';

const FONT_SIZE_OPTIONS: Array<{ id: ReaderFontSize; label: string; className: string }> = [
  { id: 'sm', label: 'เล็ก', className: 'text-[15px] leading-[1.95]' },
  { id: 'md', label: 'กลาง', className: 'text-[17px] leading-[2.05]' },
  { id: 'lg', label: 'ใหญ่', className: 'text-[19px] leading-[2.12]' },
  { id: 'xl', label: 'ใหญ่มาก', className: 'text-[22px] leading-[2.16]' },
];

interface ContinuousChapterReaderProps {
  character: NovelCharacterProfile;
  chapter: ContinuousChapterRecord;
  memory: CharacterMemory;
  relationship: NovelRelationshipRecord;
  allContinuousChapters: ContinuousChapterRecord[];
  isGeneratingNext: boolean;
  onBackToCharacter: () => void;
  onSelectContinuousChapter: (chapterId: string) => void;
  onOpenBaseChapter7: () => void;
  onWriteNextChapter: () => void;
  onGiveHeart: () => void;
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function SceneIllustrationFigure({
  item,
  characterName,
  onZoom,
}: {
  item: ChapterIllustrationBinding;
  characterName: string;
  onZoom: (item: ChapterIllustrationBinding) => void;
}) {
  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-white/12 bg-[#0e071a]">
      <button
        type="button"
        onClick={() => onZoom(item)}
        className="group relative block w-full cursor-pointer overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-pink-400"
      >
        <div className="relative mx-auto aspect-[3/4] max-h-[540px] w-full overflow-hidden bg-[#140a24]">
          <img
            src={item.imageUrl}
            alt={`${characterName} — ${item.caption}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-5 pb-4 pt-16">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-pink-200">{item.roleLabelTh}</p>
                <p className="mt-0.5 text-sm font-medium text-white">{item.caption}</p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/60 text-white/90">
                <ZoomIn className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      </button>
    </figure>
  );
}

export function ContinuousChapterReader({
  character,
  chapter,
  memory,
  relationship,
  allContinuousChapters,
  isGeneratingNext,
  onBackToCharacter,
  onSelectContinuousChapter,
  onOpenBaseChapter7,
  onWriteNextChapter,
  onGiveHeart,
}: ContinuousChapterReaderProps) {
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [showAuditDetails, setShowAuditDetails] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<ChapterIllustrationBinding | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [chapter.chapterId]);

  const fontConfig =
    FONT_SIZE_OPTIONS.find((opt) => opt.id === fontSize) ?? FONT_SIZE_OPTIONS[1];

  const currentIdx = allContinuousChapters.findIndex((c) => c.chapterId === chapter.chapterId);
  const prevContinuous = currentIdx > 0 ? allContinuousChapters[currentIdx - 1] : null;
  const nextContinuous =
    currentIdx >= 0 && currentIdx < allContinuousChapters.length - 1
      ? allContinuousChapters[currentIdx + 1]
      : null;

  const imgByRole = (role: ChapterIllustrationBinding['role']) =>
    chapter.illustrations.find((img) => img.role === role);

  const imgOpening = imgByRole('opening');
  const imgDialogue = imgByRole('dialogue');
  const imgFlirting = imgByRole('flirting');
  const imgRomantic = imgByRole('romantic');
  const imgEmotional = imgByRole('emotional');
  const imgClosing = imgByRole('closing');

  return (
    <div className="min-h-screen bg-[#0b0614] text-zinc-100">
      {/* Sticky Reader Toolbar */}
      <div className="sticky top-[108px] z-20 border-b border-white/10 bg-[#0d0718]/96 backdrop-blur-md md:top-[64px]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            onClick={onBackToCharacter}
            className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl bg-white/8 px-3.5 py-2 text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4 text-cyan-300" />
            <span>กลับหน้าของ {character.name}</span>
          </button>

          <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            <Type className="ml-1.5 h-3.5 w-3.5 opacity-60" />
            {FONT_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontSize(opt.id)}
                className={`min-h-[36px] cursor-pointer touch-manipulation rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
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

      {/* Main Continuous Chapter Manuscript */}
      <article className="mx-auto max-w-3xl px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-8 sm:px-6">
        <header className="mb-8 text-center">
          <p className="text-xs font-medium text-pink-300 tabular-nums">
            {character.name} ({memory.englishName}) · นิยายต่อเนื่อง บทที่ {chapter.chapterNumber} · {chapter.wordCount.toLocaleString()} คำ (~{chapter.estimatedA4Pages} หน้า A4)
          </p>

          <h1 className="font-plaque mx-auto mt-2.5 max-w-2xl text-2xl font-normal leading-snug tracking-wide text-white [text-wrap:balance] sm:text-4xl">
            {chapter.title}
          </h1>

          <p className="mt-3 text-xs text-zinc-400">
            สถานที่: {chapter.location} · ช่วงเวลา: {chapter.timeOfDay}
          </p>
        </header>

        {/* Continuity Bridge Context Note */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-[#140b25] px-5 py-4 text-xs text-zinc-300">
          <p className="font-semibold text-pink-200">
            ต่อเนื่องจากบทที่ {chapter.previousChapterRef.chapterNumber}: {chapter.previousChapterRef.title}
          </p>
          <p className="mt-1 leading-relaxed text-zinc-400">
            ประโยคเชื่อมเดิม: “{chapter.previousChapterRef.closingSentence}”
          </p>
        </div>

        {/* 9-Section Continuous Prose Interleaved with 6 Character-Specific Illustrations */}
        <div
          className={`font-novel rounded-2xl border border-white/10 bg-[#130b20]/92 p-6 text-[#f1eaf7] shadow-2xl sm:p-10 ${fontConfig.className}`}
        >
          {/* Section 2: Opening Bridge */}
          <section className="space-y-5">
            <h2 className="font-plaque text-lg text-pink-200 sm:text-xl">
              01. สานต่อห้วงเวลาจากตอนก่อนหน้า
            </h2>
            {splitParagraphs(chapter.sections.openingBridge).map((p, idx) => (
              <p key={`s2-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 1: Opening & Atmosphere */}
          {imgOpening && (
            <SceneIllustrationFigure
              item={imgOpening}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}

          {/* Section 3: Continuous Unfolding Events */}
          <section className="mt-8 space-y-5">
            <h2 className="font-plaque text-lg text-pink-200 sm:text-xl">
              02. เหตุการณ์ที่ดำเนินต่อเนื่อง
            </h2>
            {splitParagraphs(chapter.sections.continuousEvents).map((p, idx) => (
              <p key={`s3-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Section 4: Dialogue Scene */}
          <section className="mt-8 space-y-5">
            <h2 className="font-plaque text-lg text-pink-200 sm:text-xl">
              03. บทสนทนาและการพบกัน
            </h2>
            {splitParagraphs(chapter.sections.dialogueScene).map((p, idx) => (
              <p key={`s4-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 2: Dialogue & Meeting */}
          {imgDialogue && (
            <SceneIllustrationFigure
              item={imgDialogue}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}

          {/* Section 5: Relationship Progression */}
          <section className="mt-8 space-y-5">
            <h2 className="font-plaque text-lg text-pink-200 sm:text-xl">
              04. พัฒนาการความสัมพันธ์และแรงดึงดูด
            </h2>
            {splitParagraphs(chapter.sections.relationshipProgression).map((p, idx) => (
              <p key={`s5-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 3: Flirting & Closeness */}
          {imgFlirting && (
            <SceneIllustrationFigure
              item={imgFlirting}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}

          {/* Section 6: Mature Tasteful Romantic Scene */}
          <section className="mt-8 space-y-5">
            <h2 className="font-plaque text-lg text-amber-200 sm:text-xl">
              05. ห้วงเวลาแสนหวานและความใกล้ชิดของสองหัวใจ
            </h2>
            {splitParagraphs(chapter.sections.romanticAdultScene).map((p, idx) => (
              <p key={`s6-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 4: Romantic Couple Moment */}
          {imgRomantic && (
            <SceneIllustrationFigure
              item={imgRomantic}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}

          {/* Section 7 & 8: Turning Point & Emotional Impact */}
          <section className="mt-8 space-y-5">
            <h2 className="font-plaque text-lg text-pink-200 sm:text-xl">
              06. จุดเปลี่ยนของเรื่องและแรงสั่นไหวในหัวใจ
            </h2>
            {splitParagraphs(chapter.sections.turningPoint).map((p, idx) => (
              <p key={`s7-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
            {splitParagraphs(chapter.sections.emotionalImpact).map((p, idx) => (
              <p key={`s8-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 5: Key Emotional Scene */}
          {imgEmotional && (
            <SceneIllustrationFigure
              item={imgEmotional}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}

          {/* Section 9: Closing Cliffhanger / Hook */}
          <section className="mt-8 space-y-5 border-t border-white/10 pt-8">
            <h2 className="font-plaque text-lg text-amber-200 sm:text-xl">
              07. บทส่งท้ายสู่เรื่องราวตอนถัดไป
            </h2>
            {splitParagraphs(chapter.sections.closingCliffhanger).map((p, idx) => (
              <p key={`s9-${idx}`} className="indent-7 tracking-[0.01em]">
                {p}
              </p>
            ))}
          </section>

          {/* Image 6: Closing Bridge to Next Chapter */}
          {imgClosing && (
            <SceneIllustrationFigure
              item={imgClosing}
              characterName={character.name}
              onZoom={setZoomedImage}
            />
          )}
        </div>

        {/* Pre-Publish Continuity Verification Report */}
        <section className="mt-6 rounded-2xl border border-emerald-400/20 bg-[#111521] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold text-white">
                  ผ่านการตรวจสอบความต่อเนื่องก่อนเผยแพร่ ({chapter.validation.score}%)
                </p>
                <p className="text-xs text-zinc-400 tabular-nums">
                  ตรวจสอบครบ {chapter.validation.checks.length} ข้อ · ยืนยันภาพประกอบ 6 ภาพตรงตาม Face Reference ของ {character.name}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAuditDetails((prev) => !prev)}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 whitespace-nowrap shrink-0 hover:bg-white/10"
            >
              <span>{showAuditDetails ? 'ซ่อนรายการตรวจสอบ' : 'ดูผลตรวจ 7 ข้อ'}</span>
              {showAuditDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {showAuditDetails && (
            <ul className="mt-4 space-y-2 border-t border-white/8 pt-4 text-xs">
              {chapter.validation.checks.map((item) => (
                <li key={item.code} className="flex items-start gap-2">
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      item.passed ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  <div>
                    <span className="font-semibold text-zinc-100">{item.label}</span>
                    <span className="text-zinc-400"> — {item.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Next Chapter Hook & Action Panel */}
        <section className="mt-6 rounded-2xl border border-pink-400/20 bg-[#160c26] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-200">ปมสำหรับตอนถัดไป (บทที่ {chapter.chapterNumber + 1})</p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-100">{chapter.nextChapterHook}</p>
              <p className="mt-2 text-xs text-zinc-400 tabular-nums">
                {character.name} · {memory.relationshipStage} ({memory.intimacyScore}%) · หัวใจ {relationship.hearts_given.toLocaleString()} ดวง
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onGiveHeart}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-pink-400/35 bg-pink-500/18 px-4 py-2 text-xs font-semibold text-pink-100 whitespace-nowrap shrink-0 transition-colors hover:bg-pink-500/28"
              >
                <Heart className="h-4 w-4 fill-current" />
                <span>ส่งหัวใจ</span>
              </button>

              {!nextContinuous && (
                <button
                  type="button"
                  disabled={isGeneratingNext}
                  onClick={onWriteNextChapter}
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-lg whitespace-nowrap shrink-0 transition-transform active:scale-95 disabled:opacity-60"
                  style={{
                    background: `linear-gradient(135deg, ${character.accent_color}, ${character.secondary_color})`,
                  }}
                >
                  <Feather className="h-4 w-4" />
                  <span>
                    {isGeneratingNext
                      ? 'กำลังเขียนตอนต่อไป...'
                      : `เขียนตอนต่อไป (บทที่ ${chapter.chapterNumber + 1})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Prev / Next Chapter Navigation */}
        <nav aria-label="เปลี่ยนบทนิยายต่อเนื่อง" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {prevContinuous ? (
            <button
              type="button"
              onClick={() => onSelectContinuousChapter(prevContinuous.chapterId)}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-5 w-5 shrink-0 text-pink-400" />
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-400">บทก่อนหน้า (บทที่ {prevContinuous.chapterNumber})</p>
                <p className="truncate text-sm font-semibold text-white">{prevContinuous.title}</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenBaseChapter7}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-5 w-5 shrink-0 text-pink-400" />
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-400">ย้อนอ่านบทก่อนหน้า (บทที่ 7)</p>
                <p className="truncate text-sm font-semibold text-white">บทสรุปภาคแรกของ {character.name}</p>
              </div>
            </button>
          )}

          {nextContinuous ? (
            <button
              type="button"
              onClick={() => onSelectContinuousChapter(nextContinuous.chapterId)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-pink-400/25 bg-pink-500/10 p-4 text-right transition-colors hover:bg-pink-500/18"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-zinc-300">บทถัดไป (บทที่ {nextContinuous.chapterNumber})</p>
                <p className="truncate text-sm font-semibold text-white">{nextContinuous.title}</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-pink-400" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isGeneratingNext}
              onClick={onWriteNextChapter}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/15 p-4 text-right transition-colors hover:bg-amber-500/25 disabled:opacity-60"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-amber-200">สานต่อเรื่องราวทันที</p>
                <p className="truncate text-sm font-semibold text-white">
                  เขียนบทที่ {chapter.chapterNumber + 1} ต่อจากตอนนี้
                </p>
              </div>
              <Feather className="h-5 w-5 shrink-0 text-amber-300" />
            </button>
          )}
        </nav>
      </article>

      {/* Lightbox Modal for Scene Illustration */}
      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] max-w-lg overflow-hidden rounded-2xl border border-white/20 bg-[#120824] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              aria-label="ปิดภาพขยาย"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomedImage.imageUrl}
              alt={`${character.name} — ${zoomedImage.caption}`}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-full object-contain"
            />
            <div className="border-t border-white/10 px-4 py-3 text-center">
              <p className="text-[11px] font-semibold text-pink-300">{zoomedImage.roleLabelTh}</p>
              <p className="mt-0.5 text-xs text-zinc-100">{zoomedImage.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileEdit,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_NOVEL_CHARACTERS } from '../../novel/characterProfiles';
import { countThaiWords } from '../../novel/storySeedBuilder';
import type {
  NovelArticleRecord,
  NovelCharacterProfile,
  NovelDatabaseState,
  UniquenessReport,
} from '../../novel/types';
import { runStoryUniquenessAudit } from '../../novel/uniquenessEngine';
import type { CharacterId } from '../../types/game';

type StudioTab = 'characters' | 'articles' | 'uniqueness';

interface NovelStudioViewProps {
  db: NovelDatabaseState;
  initialCharacterId: CharacterId;
  initialArticleId?: string | null;
  onBack: () => void;
  onUpdateCharacter: (
    characterId: CharacterId,
    patch: Partial<Omit<NovelCharacterProfile, 'character_id' | 'images'>>
  ) => void;
  onUpdateArticle: (
    articleId: string,
    patch: Partial<
      Pick<
        NovelArticleRecord,
        'title' | 'location' | 'summary' | 'content' | 'published' | 'image_slot_index' | 'ai_generated'
      >
    >
  ) => void;
  onGenerateAI: (article: NovelArticleRecord) => Promise<string | null>;
  onResetDefaults: () => void;
  onOpenReader: (characterId: CharacterId, articleId: string) => void;
}

export function NovelStudioView({
  db,
  initialCharacterId,
  initialArticleId,
  onBack,
  onUpdateCharacter,
  onUpdateArticle,
  onGenerateAI,
  onResetDefaults,
  onOpenReader,
}: NovelStudioViewProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(
    initialArticleId ? 'articles' : 'articles'
  );
  const [selectedCharId, setSelectedCharId] = useState<CharacterId>(initialCharacterId);
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    initialArticleId || `${initialCharacterId}_ch1`
  );

  // Character form state
  const currentChar = db.characters[selectedCharId];
  const [charDraft, setCharDraft] = useState({
    name: currentChar.name,
    age: currentChar.age,
    tagline: currentChar.tagline,
    occupation: currentChar.occupation,
    short_intro: currentChar.short_intro,
    background: currentChar.background,
    appearance: currentChar.appearance,
    outer_personality: currentChar.outer_personality,
    inner_personality: currentChar.inner_personality,
    unique_habits: currentChar.unique_habits,
    likes_dislikes: currentChar.likes_dislikes,
    speech_style: currentChar.speech_style,
    catchphrase: currentChar.catchphrase,
    interests: currentChar.interests,
    emotional_vulnerability: currentChar.emotional_vulnerability,
    love_expression: currentChar.love_expression,
    flirt_response: currentChar.flirt_response,
    relationship_arc: currentChar.relationship_arc,
  });

  // Article form state
  const currentArticle = db.articles[selectedArticleId] ?? db.articles[`${selectedCharId}_ch1`];
  const [artDraft, setArtDraft] = useState({
    title: currentArticle.title,
    location: currentArticle.location,
    summary: currentArticle.summary,
    content: currentArticle.content,
    published: currentArticle.published,
    image_slot_index: currentArticle.image_slot_index,
  });

  const [savedToast, setSavedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Sync character draft when selected character changes
  useEffect(() => {
    const ch = db.characters[selectedCharId];
    if (!ch) return;
    setCharDraft({
      name: ch.name,
      age: ch.age,
      tagline: ch.tagline,
      occupation: ch.occupation,
      short_intro: ch.short_intro,
      background: ch.background,
      appearance: ch.appearance,
      outer_personality: ch.outer_personality,
      inner_personality: ch.inner_personality,
      unique_habits: ch.unique_habits,
      likes_dislikes: ch.likes_dislikes,
      speech_style: ch.speech_style,
      catchphrase: ch.catchphrase,
      interests: ch.interests,
      emotional_vulnerability: ch.emotional_vulnerability,
      love_expression: ch.love_expression,
      flirt_response: ch.flirt_response,
      relationship_arc: ch.relationship_arc,
    });
  }, [selectedCharId, db.characters]);

  // Sync article draft when selected article changes or AI updates content
  useEffect(() => {
    const art = db.articles[selectedArticleId];
    if (!art) return;
    setArtDraft({
      title: art.title,
      location: art.location,
      summary: art.summary,
      content: art.content,
      published: art.published,
      image_slot_index: art.image_slot_index,
    });
    setAiError(null);
  }, [selectedArticleId, db.articles]);

  const charArticles = useMemo(() => {
    return Object.values(db.articles)
      .filter((a) => a.character_id === selectedCharId)
      .sort((a, b) => a.article_number - b.article_number);
  }, [db.articles, selectedCharId]);

  const auditReport: UniquenessReport = useMemo(
    () => runStoryUniquenessAudit(db.articles),
    [db.articles]
  );

  const showToast = (msg: string) => {
    setSavedToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setSavedToast(null);
    }, 2600);
  };

  const handleSaveCharacter = () => {
    onUpdateCharacter(selectedCharId, {
      ...charDraft,
      age: Math.max(20, Number(charDraft.age) || 20),
    });
    showToast(`บันทึกโปรไฟล์ทั้ง 12 มิติของ ${charDraft.name} เรียบร้อยแล้ว`);
  };

  const handleSaveArticle = () => {
    onUpdateArticle(currentArticle.article_id, {
      title: artDraft.title.trim() || currentArticle.title,
      location: artDraft.location.trim() || currentArticle.location,
      summary: artDraft.summary.trim() || currentArticle.summary,
      content: artDraft.content,
      published: artDraft.published,
      image_slot_index: artDraft.image_slot_index,
    });
    showToast(`บันทึกบทที่ ${currentArticle.article_number} และภาพประกอบเรียบร้อยแล้ว`);
  };

  const handleGenerateAI = async () => {
    if (generatingAI) return;
    setGeneratingAI(true);
    setAiError(null);
    const err = await onGenerateAI(currentArticle);
    setGeneratingAI(false);
    if (err) {
      setAiError(err);
    } else {
      showToast(`สร้างฉบับขยายด้วยปัญญาประดิษฐ์สำหรับบทที่ ${currentArticle.article_number} สำเร็จ`);
    }
  };

  const liveWordCount = useMemo(() => countThaiWords(artDraft.content), [artDraft.content]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      {/* Studio Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-[#120920]/95 p-5 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-pink-300 hover:text-pink-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับสู่คลังนิยายหลัก</span>
          </button>
          <h1 className="font-plaque text-2xl text-white sm:text-3xl">
            สตูดิโอจัดการคลังนิยายและระบบตรวจความซ้ำ
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            จัดการโปรไฟล์ตัวละครหญิงวัย 20+ ทั้ง 10 คน แก้ไขและสร้างบทนิยายทั้ง 70 บท พร้อมจับคู่ภาพประจำตัวแต่ละคนอย่างเคร่งครัด
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>คืนค่าต้นฉบับ 70 บท</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs">
              <span className="font-semibold text-rose-200">ยืนยันล้างค่ากลับต้นฉบับ?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  showToast('คืนค่าฐานข้อมูลคลังนิยาย 70 บทกลับเป็นต้นฉบับแล้ว');
                }}
                className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white"
              >
                ยืนยัน
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-zinc-200"
              >
                ยกเลิก
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Save Feedback Toast */}
      {savedToast && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* 3 Studio Tabs */}
      <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveTab('articles')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-all ${
            activeTab === 'articles'
              ? 'border-pink-400/60 bg-pink-500/20 text-white shadow-lg'
              : 'border-white/10 bg-[#120920]/80 text-zinc-400 hover:text-white'
          }`}
        >
          <FileEdit className="h-4 w-4 text-pink-400" />
          <span>จัดการบทความและภาพประกอบ (70)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('characters')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-all ${
            activeTab === 'characters'
              ? 'border-amber-400/60 bg-amber-500/20 text-white shadow-lg'
              : 'border-white/10 bg-[#120920]/80 text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4 text-amber-400" />
          <span>จัดการตัวละครทั้ง 12 มิติ (10)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('uniqueness')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-all ${
            activeTab === 'uniqueness'
              ? 'border-emerald-400/60 bg-emerald-500/20 text-white shadow-lg'
              : 'border-white/10 bg-[#120920]/80 text-zinc-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>ตรวจความซ้ำทั้ง 70 บท ({auditReport.overallScore}%)</span>
        </button>
      </div>

      {/* TAB 1: ARTICLES & STRICT 7-IMAGE SLOT MAPPER */}
      {activeTab === 'articles' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Character + 7 Chapters List */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-[#130a22] p-4">
              <p className="mb-2.5 text-xs font-bold text-zinc-300">เลือกตัวละครเจ้าของเรื่องราว</p>
              <div className="grid grid-cols-2 gap-2">
                {INITIAL_NOVEL_CHARACTERS.map((ch) => {
                  const profile = db.characters[ch.character_id];
                  const active = selectedCharId === ch.character_id;
                  return (
                    <button
                      key={ch.character_id}
                      type="button"
                      onClick={() => {
                        setSelectedCharId(ch.character_id);
                        setSelectedArticleId(`${ch.character_id}_ch1`);
                      }}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                        active
                          ? 'border-pink-400/60 bg-pink-500/18 text-white'
                          : 'border-white/8 bg-white/4 text-zinc-300 hover:bg-white/8'
                      }`}
                    >
                      <img
                        src={profile.images[0].imageUrl}
                        alt={profile.name}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover object-top"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{profile.name}</p>
                        <p className="text-[10px] text-zinc-400">อายุ {profile.age} ปี</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#130a22] p-4">
              <p className="mb-2.5 text-xs font-bold text-zinc-300">
                บทนิยายทั้ง 7 บทของ {currentChar.name}
              </p>
              <div className="space-y-2">
                {charArticles.map((art) => {
                  const active = art.article_id === currentArticle.article_id;
                  return (
                    <button
                      key={art.article_id}
                      type="button"
                      onClick={() => setSelectedArticleId(art.article_id)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? 'border-fuchsia-400/60 bg-fuchsia-500/18 text-white'
                          : 'border-white/8 bg-white/4 text-zinc-300 hover:bg-white/8'
                      }`}
                    >
                      <img
                        src={art.cover_image}
                        alt={art.title}
                        className="h-12 w-10 shrink-0 rounded-lg object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-pink-300">
                          บทที่ {art.article_number} · {art.category}
                        </p>
                        <p className="truncate text-xs font-bold">{art.title}</p>
                        <p className="text-[10px] text-zinc-400">
                          {art.word_count.toLocaleString()} คำ ·{' '}
                          {art.published ? 'เผยแพร่แล้ว' : 'ซ่อนฉบับร่าง'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Article Editor + Strictly Locked 7 Images of Selected Character */}
          <div className="space-y-5 rounded-2xl border border-white/10 bg-[#130a22] p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-semibold text-pink-300">
                  {currentChar.name} · บทที่ {currentArticle.article_number} ({currentArticle.category})
                </p>
                <h2 className="font-plaque text-xl text-white">{artDraft.title}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenReader(selectedCharId, currentArticle.article_id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-white/15"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>เปิดหน้าอ่าน</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateAI()}
                  disabled={generatingAI}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 px-3.5 py-2 text-xs font-bold text-white shadow-md transition-transform active:scale-95 disabled:opacity-60"
                >
                  {generatingAI ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>กำลังประพันธ์ 1,200–1,800 คำ...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>สร้างฉบับขยายด้วยปัญญาประดิษฐ์</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {aiError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">ชื่อตอน (ต้องไม่ซ้ำทั้ง 70 บท)</span>
                <input
                  type="text"
                  value={artDraft.title}
                  onChange={(e) => setArtDraft((d) => ({ ...d, title: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-pink-400"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">สถานที่เกิดเหตุในบทนี้</span>
                <input
                  type="text"
                  value={artDraft.location}
                  onChange={(e) => setArtDraft((d) => ({ ...d, location: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-pink-400"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-zinc-300">คำโปรยสรุปบท</span>
              <input
                type="text"
                value={artDraft.summary}
                onChange={(e) => setArtDraft((d) => ({ ...d, summary: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-pink-400"
              />
            </label>

            {/* Locked 7-Image Picker for THIS Character ONLY */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                  <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    เลือกภาพประกอบประจำบท (ล็อกเฉพาะภาพแท้ทั้ง 7 ภาพของ {currentChar.name} เท่านั้น)
                  </span>
                </span>
                <span className="text-[11px] text-zinc-400">
                  ภาพที่เลือก: ช่องที่ {artDraft.image_slot_index}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {currentChar.images.map((slot) => {
                  const chosen = artDraft.image_slot_index === slot.slotIndex;
                  return (
                    <button
                      key={slot.slotIndex}
                      type="button"
                      onClick={() =>
                        setArtDraft((d) => ({ ...d, image_slot_index: slot.slotIndex }))
                      }
                      className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                        chosen
                          ? 'border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <img
                          src={slot.imageUrl}
                          alt={`${currentChar.name} ภาพที่ ${slot.slotIndex}`}
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <span
                        className={`block py-1 text-center text-[10px] font-bold ${
                          chosen ? 'bg-amber-500 text-zinc-950' : 'bg-black/75 text-zinc-300'
                        }`}
                      >
                        ภาพที่ {slot.slotIndex}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Story Body Textarea */}
            <label className="block">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300">เนื้อหานิยายภาษาไทย</span>
                <span className="text-zinc-400">จำนวนคำโดยประมาณ: {liveWordCount.toLocaleString()} คำ</span>
              </div>
              <textarea
                rows={13}
                value={artDraft.content}
                onChange={(e) => setArtDraft((d) => ({ ...d, content: e.target.value }))}
                className="font-novel w-full rounded-xl border border-white/15 bg-black/45 p-4 text-sm leading-relaxed text-zinc-100 outline-none focus:border-pink-400"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-200">
                <input
                  type="checkbox"
                  checked={artDraft.published}
                  onChange={(e) => setArtDraft((d) => ({ ...d, published: e.target.checked }))}
                  className="h-4 w-4 accent-pink-500"
                />
                <span>เผยแพร่บทนี้ในคลังนิยาย</span>
              </label>

              <button
                type="button"
                onClick={handleSaveArticle}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg transition-transform active:scale-95"
              >
                <Save className="h-4 w-4" />
                <span>บันทึกบทนิยาย</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 12-DIMENSION CHARACTER PROFILE EDITOR */}
      {activeTab === 'characters' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-white/10 bg-[#130a22] p-4 lg:col-span-4">
            <p className="mb-3 text-xs font-bold text-zinc-300">
              ตัวละครหญิงผู้ใหญ่ทั้ง 10 คน (อายุ 20 ปีขึ้นไป)
            </p>
            <div className="space-y-2">
              {INITIAL_NOVEL_CHARACTERS.map((ch) => {
                const profile = db.characters[ch.character_id];
                const active = selectedCharId === ch.character_id;
                return (
                  <button
                    key={ch.character_id}
                    type="button"
                    onClick={() => setSelectedCharId(ch.character_id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                      active
                        ? 'border-amber-400/60 bg-amber-500/15 text-white'
                        : 'border-white/8 bg-white/4 text-zinc-300 hover:bg-white/8'
                    }`}
                  >
                    <img
                      src={profile.images[0].imageUrl}
                      alt={profile.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{profile.name}</p>
                      <p className="truncate text-[11px] text-zinc-400">
                        อายุ {profile.age} ปี · {profile.occupation}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#130a22] p-5 lg:col-span-8">
            <div className="flex items-center gap-4 border-b border-white/10 pb-4">
              <img
                src={currentChar.images[0].imageUrl}
                alt={currentChar.name}
                className="h-16 w-16 rounded-2xl object-cover object-top ring-2 ring-amber-400/50"
              />
              <div>
                <h2 className="font-plaque text-xl text-white">
                  แก้ไขโครงสร้างตัวละคร 12 มิติ · {currentChar.name}
                </h2>
                <p className="text-xs text-zinc-400">
                  ภาพตัวละครทั้ง 7 ภาพถูกล็อกคงเดิม 100% เพื่อรักษาใบหน้าและเอกลักษณ์ของ {currentChar.name}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">ชื่อตัวละคร</span>
                <input
                  type="text"
                  value={charDraft.name}
                  onChange={(e) => setCharDraft((d) => ({ ...d, name: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">อายุ (ขั้นต่ำ 20 ปี)</span>
                <input
                  type="number"
                  min={20}
                  max={45}
                  value={charDraft.age}
                  onChange={(e) =>
                    setCharDraft((d) => ({ ...d, age: Math.max(20, Number(e.target.value) || 20) }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">อาชีพ</span>
                <input
                  type="text"
                  value={charDraft.occupation}
                  onChange={(e) => setCharDraft((d) => ({ ...d, occupation: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">ฉายาประจำตัว</span>
                <input
                  type="text"
                  value={charDraft.tagline}
                  onChange={(e) => setCharDraft((d) => ({ ...d, tagline: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">คำพูดติดปาก</span>
                <input
                  type="text"
                  value={charDraft.catchphrase}
                  onChange={(e) => setCharDraft((d) => ({ ...d, catchphrase: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
            </div>

            {(
              [
                ['background', '1. ประวัติและพื้นหลังชีวิต'],
                ['appearance', '2. รูปลักษณ์และการแต่งกาย'],
                ['outer_personality', '3. บุคลิกภายนอก'],
                ['inner_personality', '4. บุคลิกภายในและโลกส่วนตัว'],
                ['unique_habits', '5. นิสัยและท่าทางเฉพาะตัว'],
                ['likes_dislikes', '6. สิ่งที่ชอบและไม่ชอบ'],
                ['speech_style', '7. ลักษณะการพูดและจังหวะเสียง'],
                ['interests', '8. ความสนใจและงานอดิเรก'],
                ['emotional_vulnerability', '9. จุดอ่อนทางอารมณ์'],
                ['love_expression', '10. วิธีแสดงความรัก'],
                ['flirt_response', '11. วิธีตอบสนองเมื่อถูกจีบ'],
                ['relationship_arc', '12. เส้นทางพัฒนาการความสัมพันธ์'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-300">{label}</span>
                <textarea
                  rows={2}
                  value={charDraft[field]}
                  onChange={(e) => setCharDraft((d) => ({ ...d, [field]: e.target.value }))}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs leading-relaxed text-zinc-100 outline-none focus:border-amber-400"
                />
              </label>
            ))}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveCharacter}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 px-5 py-2.5 text-sm font-extrabold text-zinc-950 shadow-lg transition-transform active:scale-95"
              >
                <Save className="h-4 w-4" />
                <span>บันทึกโปรไฟล์ตัวละคร</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE 70-CHAPTER STORY UNIQUENESS ENGINE */}
      {activeTab === 'uniqueness' && (
        <div className="space-y-6">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-400/30 bg-[#120a20] p-5">
              <p className="text-xs font-semibold text-zinc-400">คะแนนความไม่ซ้ำรวม</p>
              <p className="font-plaque mt-2 text-3xl text-emerald-300">
                {auditReport.overallScore}%
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">
                {auditReport.passedAllChecks ? 'ผ่านเกณฑ์เอกลักษณ์ครบทุกมิติ' : 'พบจุดที่ควรปรับปรุง'}
              </p>
            </div>

            <div className="rounded-2xl border border-pink-400/25 bg-[#120a20] p-5">
              <p className="text-xs font-semibold text-zinc-400">ชื่อตอนไม่ซ้ำกัน</p>
              <p className="font-plaque mt-2 text-3xl text-pink-300">
                {auditReport.uniqueTitlesCount}/{auditReport.totalArticles}
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">ตรวจชื่อตอนครบทุกบท</p>
            </div>

            <div className="rounded-2xl border border-amber-400/25 bg-[#120a20] p-5">
              <p className="text-xs font-semibold text-zinc-400">สถานที่หลากหลาย</p>
              <p className="font-plaque mt-2 text-3xl text-amber-300">
                {auditReport.uniqueLocationsCount}/{auditReport.totalArticles}
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">ฉากและบรรยากาศเฉพาะตอน</p>
            </div>

            <div className="rounded-2xl border border-sky-400/25 bg-[#120a20] p-5">
              <p className="text-xs font-semibold text-zinc-400">ความสดใหม่ของสำนวนคู่เทียบ</p>
              <p className="font-plaque mt-2 text-3xl text-sky-300">
                {auditReport.averagePairwiseNovelty}%
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">เทียบโครงเรื่อง บทสนทนา และฉากจบ</p>
            </div>
          </div>

          {/* Per-Character Uniqueness Bars */}
          <div className="rounded-2xl border border-white/10 bg-[#130a22] p-5">
            <h2 className="font-plaque mb-4 text-lg text-white">
              คะแนนความเป็นเอกลักษณ์รายตัวละคร (10 ตัวละคร · 70 บท)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INITIAL_NOVEL_CHARACTERS.map((ch) => {
                const profile = db.characters[ch.character_id];
                const score = auditReport.perCharacterScores[ch.character_id] ?? 100;
                return (
                  <div
                    key={ch.character_id}
                    className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/4 p-3"
                  >
                    <img
                      src={profile.images[0].imageUrl}
                      alt={profile.name}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-bold text-white">{profile.name}</span>
                        <span className="font-bold text-emerald-300">{score}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${score}%`,
                            background: `linear-gradient(90deg, ${profile.accent_color}, #34d399)`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Issues List or Clean Pass Banner */}
          <div className="rounded-2xl border border-white/10 bg-[#130a22] p-5">
            <h3 className="mb-3 text-sm font-bold text-white">
              รายการตรวจสอบความซ้ำซ้อน ({auditReport.issues.length} รายการ)
            </h3>
            {auditReport.issues.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-4 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                <span>
                  ยอดเยี่ยม! นิยายทั้ง 70 บทมีชื่อตอน สถานที่ โครงเรื่อง บทสนทนา และฉากจบที่ไม่ซ้ำกันเลย 100%
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {auditReport.issues.map((issue, idx) => {
                  const char = db.characters[issue.character_id];
                  return (
                    <div
                      key={`${issue.article_id}_${idx}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/12 px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5 text-xs text-amber-100">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                        <span>
                          <strong>
                            {char.name} บทที่ {issue.article_number}:
                          </strong>{' '}
                          {issue.message}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCharId(issue.character_id);
                          setSelectedArticleId(issue.article_id);
                          setActiveTab('articles');
                        }}
                        className="cursor-pointer rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-zinc-950"
                      >
                        ไปแก้ไขบทนี้
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

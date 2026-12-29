import { useState } from 'react';
import { Check, Cog, Lock, Search, Sparkles, X, Zap } from 'lucide-react';
import {
  CABINET_SKILL_MAP,
  NEON_CABINET_TITLES,
  NEON_TITLE_CATEGORIES,
  countUnlockedTitles,
  evaluateTitleUnlock,
  type CabinetSkillId,
  type NeonTitleCategory,
  type NeonTitleDef,
  type TitleUnlockStats,
} from '../data/cabinetCustomization';
import { CABINET_CONFIGURATIONS } from '../game/cabinets/cabinetConfigs';
import type { CabinetId } from '../game/cabinets/types';

interface CabinetCustomizationModalProps {
  initialTab: 'titles' | 'skills';
  activeTitleId: string;
  activeSkillId: CabinetSkillId;
  lockedCabinetId: CabinetId;
  unlockStats: TitleUnlockStats;
  onSelectTitle: (titleId: string) => void;
  onClose: () => void;
}

export function CabinetCustomizationModal({
  initialTab,
  activeTitleId,
  activeSkillId,
  lockedCabinetId,
  unlockStats,
  onSelectTitle,
  onClose,
}: CabinetCustomizationModalProps) {
  const [tab, setTab] = useState<'titles' | 'skills'>(initialTab);
  const [category, setCategory] = useState<'ทั้งหมด' | NeonTitleCategory>('ทั้งหมด');
  const [query, setQuery] = useState('');

  const activeTitle: NeonTitleDef =
    NEON_CABINET_TITLES.find((t) => t.id === activeTitleId) ?? NEON_CABINET_TITLES[0];
  const unlockedTitleCount = countUnlockedTitles(unlockStats);

  const filteredTitles = NEON_CABINET_TITLES.filter((t) => {
    const matchesCat = category === 'ทั้งหมด' || t.category === category;
    const q = query.trim();
    const matchesQuery =
      q === '' ||
      t.title.includes(q) ||
      t.motto.includes(q) ||
      t.category.includes(q) ||
      String(t.index) === q;
    return matchesCat && matchesQuery;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="ป้ายฉายาและสกิลประจำตู้ทั้ง 10 แบบ"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#090912] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              ป้ายฉายา ({unlockedTitleCount}/30) และสกิลฝังประจำตู้ทั้ง 10 แบบ
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              ปลดล็อกฉายาหายากจากผลงานจริง (ฟอนต์เฉพาะฉายาไม่ซ้ำสไตล์) · สกิลทั้ง 10 แบบฝังตายตัวในแต่ละตู้ เปลี่ยนระหว่างเล่นไม่ได้
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-200 transition-all hover:bg-white/15 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 border-b border-white/10 bg-zinc-950/70 px-5 py-3">
          <button
            type="button"
            onClick={() => setTab('titles')}
            className={`flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              tab === 'titles'
                ? 'bg-pink-500/90 text-white'
                : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            ป้ายฉายา ({unlockedTitleCount}/30)
          </button>
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              tab === 'skills'
                ? 'bg-cyan-400/90 text-zinc-950'
                : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Zap className="h-4 w-4" />
            สกิลประจำตู้ทั้ง 10 แบบ (ล็อกตามตู้)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'titles' ? (
            <div className="space-y-4">
              {/* Soft-Neon Live Preview (ONLY Title + Motto) */}
              <div
                className="rounded-2xl border bg-[#080712] px-4 py-4 text-center"
                style={{
                  borderColor: `${activeTitle.primaryColor}88`,
                  boxShadow: `0 0 14px ${activeTitle.glowColor}, inset 0 0 10px ${activeTitle.glowColor.replace(/0\.\d+\)/, '0.14)')}`,
                }}
              >
                <div className="text-[11px] font-medium text-zinc-400">
                  ตัวอย่างป้ายที่แสดงระหว่างเล่น (#{activeTitle.index} · เฉพาะชื่อฉายาและคำคมฉายา)
                </div>
                <div
                  className="mt-1.5 text-xl sm:text-2xl"
                  style={{
                    fontFamily: activeTitle.fontFamily,
                    fontWeight: activeTitle.fontWeight ?? 700,
                    fontStyle: activeTitle.fontStyle ?? 'normal',
                    letterSpacing: activeTitle.letterSpacing ?? '0.03em',
                    color: '#f8fafc',
                    textShadow: `0 0 8px ${activeTitle.glowColor}`,
                  }}
                >
                  {activeTitle.title}
                </div>
                <div className="mt-1 text-xs text-zinc-300">“{activeTitle.motto}”</div>
              </div>

              {/* Filter & Search Row */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {NEON_TITLE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`min-h-[40px] cursor-pointer touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                        category === cat
                          ? 'bg-white text-zinc-950'
                          : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ค้นหาฉายาหรือเลข 1-30..."
                    className="h-11 w-full rounded-lg border border-white/15 bg-zinc-900 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-pink-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* 30 Titles Grid (Strict Progressive Unlock + Unique Font per Title) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTitles.map((item) => {
                  const evalRes = evaluateTitleUnlock(item, unlockStats);
                  const selected = item.id === activeTitleId && evalRes.unlocked;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!evalRes.unlocked}
                      onClick={() => {
                        if (evalRes.unlocked) onSelectTitle(item.id);
                      }}
                      className={`group relative flex flex-col items-start rounded-xl border bg-[#090814] p-3.5 text-left transition-transform ${
                        evalRes.unlocked
                          ? 'cursor-pointer active:scale-[0.98]'
                          : 'cursor-not-allowed opacity-70'
                      }`}
                      style={{
                        borderColor: selected
                          ? `${item.primaryColor}bb`
                          : evalRes.unlocked
                            ? 'rgba(255,255,255,0.14)'
                            : 'rgba(255,255,255,0.08)',
                        boxShadow: selected ? `0 0 12px ${item.glowColor}` : 'none',
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-[10px] text-zinc-400">
                        <span className="font-mono-num font-bold">
                          #{item.index} · {item.category}
                        </span>
                        {selected ? (
                          <span
                            className="flex items-center gap-0.5 font-bold"
                            style={{ color: item.primaryColor }}
                          >
                            <Check className="h-3.5 w-3.5" />
                            ใช้งานอยู่
                          </span>
                        ) : evalRes.unlocked ? (
                          <span className="font-bold text-emerald-300">ปลดล็อกแล้ว</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                            <Lock className="h-3 w-3" />
                            ล็อก ({evalRes.progressPct}%)
                          </span>
                        )}
                      </div>

                      <div
                        className="mt-2 text-base leading-snug"
                        style={{
                          fontFamily: item.fontFamily,
                          fontWeight: item.fontWeight ?? 700,
                          fontStyle: item.fontStyle ?? 'normal',
                          letterSpacing: item.letterSpacing ?? '0.03em',
                          color: evalRes.unlocked ? '#f8fafc' : '#a1a1aa',
                          textShadow: evalRes.unlocked ? `0 0 6px ${item.glowColor}` : 'none',
                        }}
                      >
                        {item.title}
                      </div>

                      <div className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                        “{item.motto}”
                      </div>

                      {/* Unlock Progress / Requirement Box */}
                      <div className="mt-2.5 w-full border-t border-white/8 pt-2">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className={evalRes.unlocked ? 'text-emerald-300/90' : 'text-amber-200/90'}>
                            {evalRes.requirementText}
                          </span>
                        </div>
                        {!evalRes.unlocked && (
                          <>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${evalRes.progressPct}%`,
                                  background: `linear-gradient(90deg, ${item.primaryColor}, ${item.secondaryColor})`,
                                }}
                              />
                            </div>
                            {evalRes.missingReasons.length > 0 && (
                              <div className="mt-1 text-[9.5px] text-zinc-400">
                                ขาด: {evalRes.missingReasons.slice(0, 2).join(' · ')}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
                <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  สกิลทั้ง 10 แบบถูกติดตั้งถาวรประจำตู้กลไกทั้ง 10 แบบ <strong>ไม่สามารถสลับเปลี่ยนระหว่างเล่นได้</strong> — ระบบจะสุ่มตู้ใหม่พร้อมสกิลประจำตู้เมื่อเริ่มรอบถัดไป
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CABINET_CONFIGURATIONS.map((cab) => {
                  const skill = CABINET_SKILL_MAP[cab.boundSkillId];
                  const isActiveCabinet = cab.id === lockedCabinetId && skill.id === activeSkillId;
                  return (
                    <div
                      key={cab.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left ${
                        isActiveCabinet ? 'bg-[#120b24]' : 'bg-zinc-950/85 opacity-80'
                      }`}
                      style={{
                        borderColor: isActiveCabinet
                          ? `${skill.accentColor}99`
                          : 'rgba(255,255,255,0.10)',
                        boxShadow: isActiveCabinet
                          ? `0 0 12px ${skill.accentColor}26`
                          : 'none',
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold text-zinc-950"
                              style={{
                                background: `linear-gradient(135deg, ${skill.accentColor}, ${skill.secondaryColor})`,
                              }}
                            >
                              {String(cab.id).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-black" style={{ color: cab.accentColor }}>
                                ตู้ {String(cab.id).padStart(2, '0')} · {cab.englishName} ({cab.thaiName})
                              </div>
                              <div className="truncate text-sm font-bold text-white">
                                {skill.name}
                              </div>
                            </div>
                          </div>

                          {isActiveCabinet ? (
                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap"
                              style={{
                                borderColor: `${skill.accentColor}77`,
                                backgroundColor: `${skill.accentColor}1c`,
                                color: skill.accentColor,
                              }}
                            >
                              <Cog className="h-3 w-3" />
                              ตู้รอบนี้
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-zinc-500 whitespace-nowrap">
                              <Lock className="h-3 w-3" />
                              ฝังประจำตู้
                            </span>
                          )}
                        </div>

                        <div
                          className="mt-2 text-xs font-semibold"
                          style={{ color: skill.accentColor }}
                        >
                          {skill.effectSummary}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                          {skill.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-zinc-950/80 px-5 py-3">
          <div className="text-xs text-zinc-400">
            ป้ายฉายาที่ปลดล็อกแล้วสามารถเปลี่ยนได้ทุกเมื่อ · สกิลตู้ล็อกตายตัวตามตู้ที่สุ่มได้
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl bg-white px-5 py-2 text-xs font-bold text-zinc-950 transition-transform hover:bg-zinc-200 active:scale-95 whitespace-nowrap shrink-0"
          >
            เสร็จสิ้น
          </button>
        </div>
      </div>
    </div>
  );
}

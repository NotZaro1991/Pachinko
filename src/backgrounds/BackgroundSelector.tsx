import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Sparkles, X, Cpu } from 'lucide-react';
import type { QualityPreset } from '../types/game';
import {
  LIVING_BACKGROUNDS,
  LIVING_BACKGROUND_MAP,
  type LivingBackgroundDefinition,
  type LivingBackgroundId,
  type ResolvedQualityTier,
} from './types';

interface BackgroundSelectorProps {
  open: boolean;
  currentSceneId: LivingBackgroundId;
  previewSceneId: LivingBackgroundId | null;
  qualityPreset: QualityPreset;
  resolvedQualityTier?: ResolvedQualityTier;
  onPreviewChange: (id: LivingBackgroundId | null) => void;
  onConfirm: (id: LivingBackgroundId) => void;
  onCancel: () => void;
  onQualityChange: (preset: QualityPreset) => void;
}

const QUALITY_OPTIONS: Array<{ id: QualityPreset; label: string; hint: string }> = [
  { id: 'auto', label: 'AUTO', hint: 'ปรับตามเฟรมเรตอัตโนมัติ' },
  { id: 'high', label: 'HIGH', hint: '3D เต็มรูปแบบ · 60 FPS' },
  { id: 'medium', label: 'MEDIUM', hint: '3D สมดุล · 30–60 FPS' },
  { id: 'low', label: 'LOW', hint: 'โหมดเบาพิเศษ · ประหยัดพลังงาน' },
];

/**
 * Miniature stylized vector preview for each of the 5 Living 3D Backgrounds
 * (zero external image requests, instant load, crisp on HiDPI & mobile).
 */
const SceneThumbnailArtwork: React.FC<{ bg: LivingBackgroundDefinition }> = ({ bg }) => {
  return (
    <div
      className="relative h-28 w-full overflow-hidden rounded-xl border border-white/15 sm:h-32"
      style={{ background: bg.bgGradient }}
    >
      {bg.id === 'aquarium' && (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="aq-ray" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="45,0 92,0 64,120 12,120" fill="url(#aq-ray)" />
          <polygon points="135,0 185,0 165,120 105,120" fill="url(#aq-ray)" />
          {/* Glowing jellyfish */}
          <path d="M58 44 C58 26, 86 26, 86 44 Z" fill="#38bdf8" fillOpacity="0.7" />
          <path d="M64 44 Q60 62 65 76 M72 44 Q74 64 70 80 M80 44 Q84 62 79 74" stroke="#67e8f9" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.75" />
          {/* Neon fish school */}
          <ellipse cx="152" cy="48" rx="9" ry="4" fill="#22d3ee" opacity="0.88" />
          <polygon points="142,48 135,43 135,53" fill="#22d3ee" opacity="0.8" />
          <ellipse cx="176" cy="58" rx="7" ry="3.2" fill="#818cf8" opacity="0.85" />
          <polygon points="168,58 162,54 162,62" fill="#818cf8" opacity="0.75" />
          <ellipse cx="164" cy="36" rx="6" ry="2.8" fill="#7dd3fc" opacity="0.85" />
          {/* Coral reef silhouette */}
          <path d="M0 120 L0 94 Q22 84 36 100 Q54 88 74 106 L74 120 Z" fill="#0c4a6e" />
          <path d="M168 120 L168 100 Q192 80 214 96 Q228 84 240 94 L240 120 Z" fill="#134e4a" />
          <circle cx="48" cy="78" r="2.5" fill="#bae6fd" opacity="0.7" />
          <circle cx="192" cy="68" r="2" fill="#67e8f9" opacity="0.65" />
          <circle cx="122" cy="30" r="3" fill="#e0f2fe" opacity="0.55" />
        </svg>
      )}

      {bg.id === 'sakura' && (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <circle cx="182" cy="34" r="24" fill="#f9a8d4" opacity="0.18" />
          <circle cx="182" cy="34" r="14" fill="#fff7ed" opacity="0.92" />
          {/* Vermilion Torii silhouette */}
          <rect x="44" y="54" width="66" height="5" rx="2" fill="#dc2626" />
          <rect x="50" y="64" width="54" height="4" rx="1.5" fill="#b91c1c" />
          <rect x="56" y="58" width="6" height="52" fill="#b91c1c" />
          <rect x="92" y="58" width="6" height="52" fill="#b91c1c" />
          <rect x="41" y="51" width="72" height="3.5" rx="1" fill="#1e1b2e" />
          {/* Hill & stone lantern */}
          <path d="M0 120 Q80 96 158 108 Q205 112 240 100 L240 120 Z" fill="#231238" />
          <rect x="166" y="84" width="10" height="8" rx="1.5" fill="#fde68a" opacity="0.92" />
          <polygon points="161,84 181,84 171,76" fill="#64748b" />
          <rect x="169" y="92" width="4" height="16" fill="#475569" />
          {/* Falling sakura petals */}
          <ellipse cx="32" cy="28" rx="4.5" ry="2.5" transform="rotate(-24 32 28)" fill="#f9a8d4" />
          <ellipse cx="122" cy="34" rx="4" ry="2.2" transform="rotate(28 122 34)" fill="#fbcfe8" />
          <ellipse cx="144" cy="64" rx="4.2" ry="2.4" transform="rotate(-15 144 64)" fill="#f472b6" />
          <ellipse cx="212" cy="62" rx="3.8" ry="2.1" transform="rotate(35 212 62)" fill="#fbcfe8" />
          <ellipse cx="92" cy="22" rx="3.5" ry="2" transform="rotate(14 92 22)" fill="#fce7f3" />
        </svg>
      )}

      {bg.id === 'ocean' && (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="oc-ray" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="20,0 76,0 112,120 50,120" fill="url(#oc-ray)" />
          <polygon points="118,0 176,0 202,120 144,120" fill="url(#oc-ray)" />
          {/* Graceful Manta Ray */}
          <path d="M98 46 Q126 30 156 42 Q132 54 126 62 Q112 52 98 46 Z" fill="#155e75" stroke="#5eead4" strokeWidth="1.2" />
          <line x1="126" y1="62" x2="118" y2="82" stroke="#5eead4" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          {/* Sandy caustic seabed */}
          <path d="M0 120 L0 98 Q62 88 122 98 Q182 108 240 94 L240 120 Z" fill="#0d4f69" />
          <path d="M18 106 Q44 100 72 106 M136 108 Q166 101 198 106" stroke="#5eead4" strokeWidth="1.6" fill="none" opacity="0.45" />
          <circle cx="52" cy="64" r="2.6" fill="#ccfbf1" opacity="0.7" />
          <circle cx="188" cy="48" r="2.2" fill="#99f6e4" opacity="0.7" />
          <circle cx="196" cy="62" r="1.8" fill="#bae6fd" opacity="0.6" />
        </svg>
      )}

      {bg.id === 'crystal' && (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          {/* Sacred geometric halo ring */}
          <circle cx="120" cy="58" r="36" fill="none" stroke="#a78bfa" strokeWidth="1.3" opacity="0.52" />
          <circle cx="120" cy="58" r="26" fill="none" stroke="#38bdf8" strokeWidth="1" opacity="0.48" />
          {/* Floating crystal clusters */}
          <polygon points="56,34 66,46 62,88 50,88 46,46" fill="#8b5cf6" opacity="0.88" />
          <polygon points="56,34 66,46 56,88" fill="#c4b5fd" opacity="0.42" />
          <polygon points="184,26 196,42 191,86 177,86 172,42" fill="#38bdf8" opacity="0.86" />
          <polygon points="184,26 196,42 184,86" fill="#e0f2fe" opacity="0.4" />
          <polygon points="120,44 128,56 125,84 115,84 112,56" fill="#a855f7" opacity="0.9" />
          {/* Star prism motes */}
          <circle cx="88" cy="30" r="2" fill="#f0abfc" />
          <circle cx="152" cy="24" r="2.2" fill="#7dd3fc" />
          <circle cx="98" cy="88" r="1.8" fill="#c4b5fd" />
          <circle cx="148" cy="82" r="2" fill="#5eead4" />
        </svg>
      )}

      {bg.id === 'festival' && (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          {/* Warm rising paper lanterns */}
          {[
            { x: 46, y: 42, s: 1.0, c: '#fbbf24' },
            { x: 96, y: 28, s: 0.78, c: '#fb923c' },
            { x: 146, y: 48, s: 1.08, c: '#fde047' },
            { x: 194, y: 34, s: 0.88, c: '#fb7185' },
            { x: 72, y: 74, s: 0.72, c: '#f59e0b' },
            { x: 174, y: 78, s: 0.68, c: '#fbbf24' },
          ].map((l, idx) => (
            <g key={idx} transform={`translate(${l.x} ${l.y}) scale(${l.s})`}>
              <circle cx="0" cy="0" r="16" fill={l.c} opacity="0.18" />
              <ellipse cx="0" cy="0" rx="8" ry="10.5" fill={l.c} opacity="0.95" />
              <rect x="-4.5" y="-11.5" width="9" height="2.4" rx="1" fill="#3f1d14" />
              <rect x="-4.5" y="9.2" width="9" height="2.4" rx="1" fill="#3f1d14" />
            </g>
          ))}
          {/* Distant curved Japanese bridge silhouette */}
          <path d="M18 112 Q120 84 222 112" fill="none" stroke="#2c1219" strokeWidth="7" />
          <path d="M24 106 Q120 79 216 106" fill="none" stroke="#7f1d1d" strokeWidth="2.5" />
          <rect x="0" y="108" width="240" height="12" fill="#180a12" />
        </svg>
      )}

      {/* Code watermark corner */}
      <span className="pointer-events-none absolute top-2 left-2.5 font-mono text-[10px] font-bold tracking-widest text-white/75">
        {bg.code}
      </span>
    </div>
  );
};

export const BackgroundSelector: React.FC<BackgroundSelectorProps> = ({
  open,
  currentSceneId,
  previewSceneId,
  qualityPreset,
  resolvedQualityTier,
  onPreviewChange,
  onConfirm,
  onCancel,
  onQualityChange,
}) => {
  const [peekFullScene, setPeekFullScene] = useState(false);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeSelectionId = previewSceneId ?? currentSceneId;
  const activeDef = LIVING_BACKGROUND_MAP[activeSelectionId];
  const hasPendingChange = previewSceneId !== null && previewSceneId !== currentSceneId;

  // Reset peek mode whenever modal opens/closes
  useEffect(() => {
    if (!open) {
      setPeekFullScene(false);
    }
  }, [open]);

  // Full keyboard support: Arrows to browse & live preview, Enter to confirm, Escape to cancel/revert
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (peekFullScene) {
          setPeekFullScene(false);
        } else {
          onCancel();
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm(activeSelectionId);
        return;
      }

      const idx = LIVING_BACKGROUNDS.findIndex((b) => b.id === activeSelectionId);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = LIVING_BACKGROUNDS[(idx + 1) % LIVING_BACKGROUNDS.length];
        onPreviewChange(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev =
          LIVING_BACKGROUNDS[(idx - 1 + LIVING_BACKGROUNDS.length) % LIVING_BACKGROUNDS.length];
        onPreviewChange(prev.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, activeSelectionId, peekFullScene, onCancel, onConfirm, onPreviewChange]);

  if (!open) return null;

  // Full-scene live preview peek bar so players can inspect the entire 3D background unobstructed
  if (peekFullScene) {
    return (
      <div
        className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-3"
        role="dialog"
        aria-label="พรีวิวฉากหลัง 3 มิติเต็มหน้าจอ"
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-[#090716]/90 px-4 py-3 text-white shadow-2xl">
          <div className="pr-2 text-left">
            <div className="text-[11px] font-semibold tracking-wider text-sky-300">
              LIVE PREVIEW · {activeDef.code}
            </div>
            <div className="text-sm font-bold text-white">{activeDef.nameTh}</div>
          </div>

          <button
            type="button"
            onClick={() => setPeekFullScene(false)}
            className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              แสดงรายการฉาก
            </span>
          </button>

          <button
            type="button"
            onClick={() => onConfirm(activeSelectionId)}
            className="min-h-[44px] rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" />
              ยืนยันใช้ฉากนี้
            </span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/25"
          >
            กลับ / ยกเลิก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060510]/65 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="living-bg-selector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0b0918]/94 text-white shadow-[0_24px_80px_rgba(0,0,0,0.72)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-sky-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Living Background System · 5 Premium 3D Environments</span>
            </div>
            <h2
              id="living-bg-selector-title"
              className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl"
            >
              เลือกฉากหลังมีชีวิต 3 มิติ
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              แตะเพื่อพรีวิวฉากจริงทันทีโดยไม่รีเฟรชเกม · กดยืนยันเพื่อบันทึก หรือกดกลับเพื่อยกเลิก
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPeekFullScene(true)}
              className="min-h-[44px] rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/25"
              title="ซ่อนแผงชั่วคราวเพื่อดูฉากหลัง 3 มิติแบบเต็มจอ"
            >
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="h-4 w-4" />
                ดูฉากเต็มจอ
              </span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              aria-label="ปิดหน้าต่างเลือกฉากหลัง"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable 5-Scene Visual Grid */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {LIVING_BACKGROUNDS.map((bg) => {
              const isConfirmed = bg.id === currentSceneId;
              const isFocused = bg.id === activeSelectionId;

              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onPreviewChange(bg.id)}
                  aria-pressed={isFocused}
                  className={`group flex flex-col rounded-2xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isFocused
                      ? 'border-sky-400/80 bg-[#15122b] shadow-[0_0_24px_rgba(56,189,248,0.22)]'
                      : 'border-white/10 bg-[#110e22]/90 hover:border-white/25 hover:bg-[#171330]'
                  }`}
                >
                  <SceneThumbnailArtwork bg={bg} />

                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{bg.nameTh}</div>
                      <div className="truncate text-[11px] font-medium text-slate-400">
                        {bg.nameEn}
                      </div>
                    </div>

                    {isConfirmed ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2 py-1 text-[11px] font-bold text-emerald-200">
                        <Check className="h-3 w-3" />
                        Selected
                      </span>
                    ) : isFocused ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-200">
                        <Eye className="h-3 w-3" />
                        Preview
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                    {bg.subtitle}
                  </p>

                  <div className="mt-2.5 text-[11px] font-medium text-slate-400">
                    {bg.ambientHighlights.join(' · ')}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Adaptive Quality 3-Tier Bar */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#100d20] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Cpu className="h-4 w-4 text-sky-300" />
                <span>ระดับคุณภาพกราฟิกฉากหลัง (Adaptive Quality)</span>
              </div>
              {resolvedQualityTier && (
                <span className="text-[11px] font-semibold text-slate-400">
                  ระดับที่ทำงานอยู่: {resolvedQualityTier.toUpperCase()}
                </span>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUALITY_OPTIONS.map((opt) => {
                const selected = qualityPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onQualityChange(opt.id)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-sky-400/75 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-extrabold tracking-wide">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-300/85">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#090714] px-4 py-3.5 sm:px-6">
          <div className="text-xs text-slate-300">
            <span className="text-slate-400">ฉากที่เลือก: </span>
            <span className="font-bold text-white">{activeDef.nameTh}</span>
            {hasPendingChange && (
              <span className="ml-2 text-sky-300">· กำลังพรีวิว (ยังไม่บันทึก)</span>
            )}
          </div>

          <div className="flex w-full items-center justify-end gap-2.5 sm:w-auto">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/15 sm:flex-none"
            >
              กลับ / ยกเลิก
            </button>
            <button
              ref={confirmButtonRef}
              type="button"
              onClick={() => onConfirm(activeSelectionId)}
              className="min-h-[44px] flex-1 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 sm:flex-none"
            >
              <span className="inline-flex items-center justify-center gap-1.5">
                <Check className="h-4 w-4" />
                {hasPendingChange ? 'ยืนยันเปลี่ยนฉากหลัง' : 'ใช้ฉากนี้'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

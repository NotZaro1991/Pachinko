import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cog,
  Eye,
  Lock,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { CabinetSkillDef } from '../data/cabinetCustomization';
import {
  CABINET_SKINS,
  CABINET_SKIN_MAP,
  CABINET_SKIN_NATIVE_HEIGHT,
  CABINET_SKIN_NATIVE_WIDTH,
  type CabinetSkinDef,
  type CabinetSkinId,
} from '../data/cabinetSkins';
import type { CabinetConfiguration } from '../game/cabinets/types';
import type { GoddessCharacter } from '../types/game';

interface CabinetSkinGalleryModalProps {
  activeSkinId: CabinetSkinId;
  character: GoddessCharacter;
  lockedCabinet: CabinetConfiguration;
  activeSkill: CabinetSkillDef;
  onSelectSkin: (skinId: CabinetSkinId) => void;
  onClose: () => void;
}

/**
 * Renders an authentic 3:4 cabinet skin preview with the active Goddess live inside
 * the skin's exact measured cutout viewport (no white hole, no distortion).
 */
function CabinetSkinMiniature({
  skin,
  character,
  large = false,
}: {
  skin: CabinetSkinDef;
  character: GoddessCharacter;
  large?: boolean;
}) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-xl bg-[#070512]"
      style={{
        aspectRatio: `${CABINET_SKIN_NATIVE_WIDTH} / ${CABINET_SKIN_NATIVE_HEIGHT}`,
      }}
    >
      {/* Live Playfield Viewport Mock inside the exact cutout rect */}
      <div
        className="absolute z-10 overflow-hidden rounded-[4px] bg-[#0b0616]"
        style={{
          left: `${skin.viewport.left}%`,
          top: `${skin.viewport.top}%`,
          width: `${skin.viewport.width}%`,
          height: `${skin.viewport.height}%`,
          boxShadow: 'inset 0 0 12px rgba(0, 0, 0, 0.85)',
        }}
      >
        <img
          src={character.imagePath}
          alt={character.name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,4,18,0.28) 0%, rgba(8,4,18,0.08) 38%, rgba(6,3,14,0.72) 100%)',
          }}
        />
        {/* Subtle decorative pachinko pin matrix & glow inside preview cutout */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 145"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
        >
          {[22, 38, 54, 70, 86, 102, 118].map((cy, rowIdx) =>
            [18, 34, 50, 66, 82].map((cx, colIdx) => {
              const offset = rowIdx % 2 === 0 ? 0 : 6;
              const px = Math.min(88, Math.max(12, cx + offset));
              return (
                <circle
                  key={`${rowIdx}-${colIdx}`}
                  cx={px}
                  cy={cy}
                  r={large ? 1.8 : 1.5}
                  fill={rowIdx % 3 === 0 ? skin.accentColor : '#fde68a'}
                  opacity="0.78"
                />
              );
            })
          )}
          <rect
            x="16"
            y="128"
            width="68"
            height="9"
            rx="3"
            fill="rgba(12, 7, 26, 0.85)"
            stroke={skin.accentColor}
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Original Uploaded Cabinet Skin Artwork (Zero Redrawing, Zero Stretching) */}
      <img
        src={skin.imagePath}
        alt={`${skin.code} - ${skin.name}`}
        loading="eager"
        decoding="async"
        className="pointer-events-none relative z-0 block h-full w-full select-none object-fill"
      />
    </div>
  );
}

export function CabinetSkinGalleryModal({
  activeSkinId,
  character,
  lockedCabinet,
  activeSkill,
  onSelectSkin,
  onClose,
}: CabinetSkinGalleryModalProps) {
  const [focusedSkinId, setFocusedSkinId] = useState<CabinetSkinId>(activeSkinId);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    setFocusedSkinId(activeSkinId);
  }, [activeSkinId]);

  const focusedSkin = CABINET_SKIN_MAP[focusedSkinId] ?? CABINET_SKINS[0];
  const activeSkin = CABINET_SKIN_MAP[activeSkinId] ?? CABINET_SKINS[0];
  const isFocusedAlreadySelected = focusedSkin.id === activeSkinId;

  const handleApplySkin = (skinId: CabinetSkinId) => {
    onSelectSkin(skinId);
    setFocusedSkinId(skinId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cabinet Gallery - เลือกสกินตู้ปาจิงโกะ"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040309]/92 p-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative flex max-h-[94vh] w-full max-w-[1260px] flex-col overflow-hidden rounded-3xl border border-cyan-400/35 bg-[#070511] text-zinc-100 shadow-[0_24px_80px_rgba(0,0,0,0.92),0_0_40px_rgba(34,211,238,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top & Bottom LED Neon Accent Strips */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full shrink-0"
          style={{
            background: 'linear-gradient(90deg, #22d3ee, #d946ef, #fbbf24, #22d3ee)',
          }}
        />

        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b071a] px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 text-[11px] font-black tracking-wider text-amber-200">
                <Sparkles className="h-3 w-3" />
                CABINET GALLERY
              </span>
              <span className="text-xs font-bold text-cyan-300">
                10 PREMIUM CABINET SKINS
              </span>
            </div>
            <h2 className="font-display mt-1 text-lg font-extrabold tracking-wide text-white sm:text-xl">
              เลือกสกินตู้ปาจิงโกะ (Skin 01 – Skin 10)
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-zinc-300">
              <span>
                กำลังใช้งาน:{' '}
                <strong className="text-amber-300">
                  {activeSkin.code} · {activeSkin.name}
                </strong>
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="inline-flex items-center gap-1 text-cyan-200">
                <Cog className="h-3 w-3" />
                เข้ากันได้กับตู้กลไกทั้ง 10 แบบ (ปัจจุบัน: ตู้ {String(lockedCabinet.id).padStart(2, '0')} {lockedCabinet.englishName})
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-purple-400/45 bg-[#170e30] px-3.5 text-xs font-extrabold tracking-wide text-zinc-100 transition-all hover:border-cyan-300 hover:bg-[#221545] active:scale-95 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4 text-cyan-300" />
              <span>BACK TO GAME</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างเลือกสกินตู้"
              className="flex h-[42px] w-[42px] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 transition-colors hover:bg-white/15 active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Content: Either Full 10-Skin Gallery Grid OR Enlarged Live Preview Mode */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {previewMode ? (
            /* ==================== LIVE CABINET PREVIEW VIEW ==================== */
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Enlarged Exact 3:4 Cabinet Frame Preview */}
              <div className="mx-auto w-full max-w-[380px] lg:col-span-5">
                <div
                  className="rounded-2xl border-2 p-2 transition-all duration-300"
                  style={{
                    borderColor: isFocusedAlreadySelected ? '#fbbf24' : focusedSkin.accentColor,
                    boxShadow: isFocusedAlreadySelected
                      ? '0 0 32px rgba(251, 191, 36, 0.35)'
                      : `0 0 32px ${focusedSkin.glowRgba}`,
                    backgroundColor: '#0c071b',
                  }}
                >
                  <CabinetSkinMiniature skin={focusedSkin} character={character} large />
                </div>
              </div>

              {/* Right: Preview Details + Compatibility + Instant Select */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="rounded-2xl border border-white/12 bg-[#0d081d] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-lg border px-2.5 py-1 font-mono-num text-xs font-black tracking-wider"
                      style={{
                        borderColor: `${focusedSkin.accentColor}80`,
                        backgroundColor: `${focusedSkin.accentColor}1c`,
                        color: focusedSkin.accentColor,
                      }}
                    >
                      {focusedSkin.code}
                    </span>
                    {isFocusedAlreadySelected && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-400/20 px-2.5 py-1 text-xs font-black tracking-wider text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]">
                        <Check className="h-3.5 w-3.5" />
                        SELECTED
                      </span>
                    )}
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-extrabold text-white">
                    {focusedSkin.name}
                  </h3>
                  <div className="mt-0.5 text-sm font-bold text-pink-200">
                    {focusedSkin.thaiName} · <span className="text-zinc-400">{focusedSkin.subtitle}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                        <Cog className="h-3.5 w-3.5" />
                        ตู้กลไกที่เล่นอยู่ (ไม่เปลี่ยนสนาม)
                      </div>
                      <div className="mt-1 text-xs font-extrabold text-white">
                        ตู้ {String(lockedCabinet.id).padStart(2, '0')} · {lockedCabinet.englishName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        ใช้สกินนี้ได้ทันทีกับตู้กลไกทั้ง 10 แบบโดยไม่รีเซ็ตคะแนนหรือลูกเหล็ก
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                        <Lock className="h-3.5 w-3.5" />
                        สกิลประจำตู้ (ล็อกระหว่างเล่น)
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs font-extrabold" style={{ color: activeSkill.accentColor }}>
                        <Zap className="h-3.5 w-3.5 shrink-0" />
                        <span>{activeSkill.name}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        {activeSkill.effectSummary}
                      </div>
                    </div>
                  </div>

                  {/* Quick Thumbnail Switcher inside Preview */}
                  <div className="mt-4">
                    <div className="mb-2 text-[11px] font-bold text-zinc-400">
                      สลับดูสกินอื่นอย่างรวดเร็ว (Skin 01 – 10)
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                      {CABINET_SKINS.map((s) => {
                        const isFocus = s.id === focusedSkin.id;
                        const isSel = s.id === activeSkinId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setFocusedSkinId(s.id)}
                            className={`relative cursor-pointer overflow-hidden rounded-lg border-2 p-0.5 transition-all active:scale-95 ${
                              isSel
                                ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                                : isFocus
                                  ? 'border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                                  : 'border-white/15 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={s.imagePath}
                              alt={s.code}
                              className="aspect-[3/4] w-full rounded-[5px] object-cover"
                            />
                            <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center font-mono-num text-[9px] font-bold text-white">
                              {s.code.replace('Skin ', '')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Preview Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreviewMode(false)}
                    className="inline-flex min-h-[46px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-4 text-xs font-extrabold text-zinc-100 transition-colors hover:bg-white/15 active:scale-95"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    กลับหน้ารวม 10 สกิน
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApplySkin(focusedSkin.id)}
                    className={`inline-flex min-h-[46px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border px-5 text-sm font-extrabold tracking-wide transition-all active:scale-95 ${
                      isFocusedAlreadySelected
                        ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                        : 'border-amber-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-zinc-950 shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-110'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {isFocusedAlreadySelected
                        ? `SELECTED · ${focusedSkin.code}`
                        : `SELECT SKIN · ${focusedSkin.code}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[46px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 text-xs font-extrabold text-cyan-100 transition-colors hover:bg-cyan-500/25 active:scale-95"
                  >
                    BACK TO GAME
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ==================== 10-SKIN GALLERY GRID (Desktop 5x2 / Mobile 2-col) ==================== */
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {CABINET_SKINS.map((skin) => {
                const isSelected = skin.id === activeSkinId;
                const isFocused = skin.id === focusedSkinId;

                return (
                  <article
                    key={skin.id}
                    onClick={() => setFocusedSkinId(skin.id)}
                    className={`group relative flex cursor-pointer flex-col rounded-2xl border-2 p-2 transition-all duration-200 hover:scale-[1.03] ${
                      isSelected
                        ? 'border-amber-300 bg-[#181028] shadow-[0_0_24px_rgba(251,191,36,0.42)]'
                        : isFocused
                          ? 'border-cyan-300/80 bg-[#130b24] shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                          : 'border-white/12 bg-[#0d081c] hover:border-fuchsia-400/60 hover:shadow-[0_0_20px_rgba(217,70,239,0.25)]'
                    }`}
                  >
                    {/* Top Code + SELECTED Gold Badge */}
                    <div className="mb-1.5 flex items-center justify-between gap-1">
                      <span
                        className="font-mono-num rounded-md border px-1.5 py-0.5 text-[10px] font-black tracking-wider"
                        style={{
                          borderColor: `${skin.accentColor}65`,
                          backgroundColor: `${skin.accentColor}1c`,
                          color: skin.accentColor,
                        }}
                      >
                        {skin.code}
                      </span>

                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 rounded-md border border-amber-200 bg-amber-400 px-1.5 py-0.5 text-[9.5px] font-black tracking-wider text-zinc-950 shadow-[0_0_10px_rgba(251,191,36,0.65)]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                          SELECTED
                        </span>
                      )}
                    </div>

                    {/* Exact 3:4 Cabinet Skin Thumbnail with Live Goddess Preview */}
                    <CabinetSkinMiniature skin={skin} character={character} />

                    {/* Skin Title */}
                    <div className="mt-2 min-w-0 flex-1">
                      <h3 className="truncate text-xs font-extrabold text-white">
                        {skin.name}
                      </h3>
                      <p className="truncate text-[10.5px] text-zinc-400">
                        {skin.thaiName}
                      </p>
                    </div>

                    {/* Card Buttons: PREVIEW + SELECT SKIN */}
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFocusedSkinId(skin.id);
                          setPreviewMode(true);
                        }}
                        className="inline-flex min-h-[34px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-1.5 text-[10px] font-extrabold tracking-wide text-cyan-100 transition-colors hover:border-cyan-300 hover:bg-cyan-500/25 active:scale-95 whitespace-nowrap"
                      >
                        <Eye className="h-3 w-3 shrink-0" />
                        <span>PREVIEW</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplySkin(skin.id);
                        }}
                        className={`inline-flex min-h-[34px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-lg border px-1.5 text-[10px] font-extrabold tracking-wide transition-all active:scale-95 whitespace-nowrap ${
                          isSelected
                            ? 'border-amber-300/80 bg-amber-400/20 text-amber-200'
                            : 'border-fuchsia-400/60 bg-gradient-to-r from-fuchsia-600/80 to-purple-600/85 text-white hover:brightness-110'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3 w-3 shrink-0" />
                            <span>ACTIVE</span>
                          </>
                        ) : (
                          <span>SELECT SKIN</span>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer Bar: Focused Skin Summary + PREVIEW / SELECT SKIN / BACK TO GAME */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#0b071a] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={focusedSkin.imagePath}
              alt={focusedSkin.code}
              className="h-11 w-8 shrink-0 rounded-md border border-white/20 object-cover"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <span style={{ color: focusedSkin.accentColor }}>{focusedSkin.code}</span>
                <span className="truncate">{focusedSkin.name}</span>
              </div>
              <div className="truncate text-[11px] text-zinc-400">
                เปลี่ยนทันทีแบบไร้รอยต่อ · คะแนน ลูกเหล็ก และสกิลตู้ไม่ถูกรีเซ็ต
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 text-xs font-extrabold tracking-wide text-cyan-100 transition-colors hover:bg-cyan-500/25 active:scale-95 whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewMode ? 'ALL SKINS' : 'PREVIEW'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplySkin(focusedSkin.id)}
              className={`inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-extrabold tracking-wide transition-all active:scale-95 whitespace-nowrap ${
                isFocusedAlreadySelected
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                  : 'border-amber-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-zinc-950 shadow-[0_0_18px_rgba(251,191,36,0.45)] hover:brightness-110'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isFocusedAlreadySelected ? 'SELECTED' : 'SELECT SKIN'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-purple-400/45 bg-[#190f34] px-4 text-xs font-extrabold tracking-wide text-white transition-colors hover:border-pink-300 hover:bg-[#241648] active:scale-95 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-pink-300" />
              <span>BACK TO GAME</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Check,
  Crown,
  FastForward,
  Lock,
  Pause,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FIVE_GODDESSES, GODDESS_MAP } from '../../data/characters';
import type { CharacterId, GoddessPoseId } from '../../types/game';
import { FiveLayerEnergyRings } from './FiveLayerEnergyRings';
import {
  GODDESS_ELEMENT_CONFIGS,
  GODDESS_ELEMENT_ORDER,
  type FeverMachineSnapshot,
  type GoddessElementId,
} from '../../game/fever/types';

interface FiveGoddessFeverOverlayProps {
  visible: boolean;
  snapshot: FeverMachineSnapshot;
  muted?: boolean;
  reducedMotion?: boolean;
  onToggleSelectGoddess: (elementId: GoddessElementId) => void;
  onConfirmSelection: () => void;
  onSkipAnimation: () => void;
  onTogglePause: () => void;
  onToggleMute?: () => void;
}

const FEVER_ROSTER_SETS: CharacterId[][] = [
  ['reina', 'mizuki', 'akari', 'sakura', 'kaori'],
  ['yuki', 'mirai', 'hinata', 'sora', 'ayame'],
];

const FEVER_POSE_CYCLE: GoddessPoseId[] = [
  'signature_front',
  'dramatic_spotlight',
  'secret_fever_halo',
];

/**
 * Five Goddess Fever Overlay:
 * - Displays 5 rotating goddess character portraits (cycles across the 5-character sets
 *   and smoothly rotates poses while open).
 * - Zero automatic countdown timer during selection — player confirms at their own pace.
 */
export function FiveGoddessFeverOverlay({
  visible,
  snapshot,
  muted = false,
  reducedMotion = false,
  onToggleSelectGoddess,
  onConfirmSelection,
  onSkipAnimation,
  onTogglePause,
  onToggleMute,
}: FiveGoddessFeverOverlayProps) {
  const [poseCycleTick, setPoseCycleTick] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Smoothly cycle through the 5 Fever character portraits/poses while modal is visible
  useEffect(() => {
    if (!visible || reducedMotion || snapshot.paused) return;
    const timer = window.setInterval(() => {
      setPoseCycleTick((t) => (t + 1) % 15);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [visible, reducedMotion, snapshot.paused]);

  if (!visible) return null;

  const isSelecting = snapshot.awaitingSelection;
  const isJackpot = snapshot.state === 'JACKPOT';
  if (!isSelecting && !isJackpot) return null;

  const tier = snapshot.tier;
  const unlockedElements = GODDESS_ELEMENT_ORDER.filter((id) => snapshot.goddesses[id].unlocked);
  const maxSelectable = snapshot.maxSelectableGoddesses;
  const selectedCount = snapshot.selectedGoddesses.length;
  const isSelectionFull = maxSelectable > 0 && selectedCount >= maxSelectable;

  const accentColor =
    tier === 3 ? '#facc15' : tier === 2 ? '#f472b6' : '#22d3ee';

  const headline = isJackpot
    ? snapshot.activeJackpot?.kind === 'GODDESS_JACKPOT'
      ? 'GODDESS JACKPOT'
      : 'SUPER JACKPOT'
    : tier === 3
      ? 'GODDESS OVERDRIVE · ×5.0'
      : tier === 2
        ? 'SUPER FEVER · ×3.0'
        : 'FEVER · ×2.0';

  // Rotate which 5 goddesses headline the 5 cards across Fever cycles
  const activeRosterSet =
    FEVER_ROSTER_SETS[(snapshot.cycleCount + Math.max(0, tier - 1)) % FEVER_ROSTER_SETS.length];
  const activePoseKey = FEVER_POSE_CYCLE[poseCycleTick % FEVER_POSE_CYCLE.length];
  const spotlightSlotIdx = poseCycleTick % 5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headline}
      className="font-kanit fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060212]/90 p-3 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:p-5"
    >
      {!reducedMotion && (
        <FiveLayerEnergyRings
          tier={tier}
          unlockedElements={unlockedElements}
          showBeams={tier >= 2 || isJackpot}
        />
      )}

      <div
        className="animate-modal-enter relative z-10 my-auto w-full max-w-4xl overflow-hidden rounded-[24px] border-2 bg-[#0e0720]/96 p-4 shadow-2xl sm:p-5"
        style={{
          borderColor: `${accentColor}aa`,
          boxShadow: `0 24px 64px rgba(0,0,0,0.85), 0 0 32px ${accentColor}28`,
        }}
      >
        {/* Compact Top Bar (NO automatic countdown timer) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2"
              style={{
                borderColor: accentColor,
                backgroundColor: `${accentColor}20`,
                color: accentColor,
              }}
            >
              {isJackpot ? <Trophy className="h-5 w-5" /> : <Crown className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="font-display text-lg font-black text-white sm:text-xl">{headline}</h2>
              {isSelecting && (
                <div className="text-xs font-medium text-zinc-300">
                  เลือกเทพธิดาเสริมพลัง{' '}
                  <span className="font-mono-num font-bold text-cyan-300">
                    {selectedCount}/{maxSelectable}
                  </span>{' '}
                  · กดยืนยันเมื่อพร้อม
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={snapshot.paused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
              className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-semibold text-zinc-100 hover:bg-white/15"
            >
              {snapshot.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 hover:bg-white/15"
              >
                {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
              </button>
            )}

            <button
              type="button"
              onClick={onSkipAnimation}
              className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-zinc-100 hover:bg-white/20"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>ข้าม</span>
            </button>
          </div>
        </div>

        {/* Essential Jackpot Payout Display (Manual confirmation, no countdown) */}
        {isJackpot && snapshot.activeJackpot && (
          <div className="mt-4 rounded-2xl border-2 border-amber-300/80 bg-gradient-to-b from-amber-500/20 via-[#1b0c2e] to-[#120720] px-4 py-6 text-center shadow-lg">
            <div className="font-mono-num text-4xl font-black text-amber-200 sm:text-5xl">
              +{snapshot.activeJackpot.points.toLocaleString()} แต้ม
            </div>
            <div className="mt-2 text-xs font-semibold text-amber-200/90">
              ตัวคูณพลังฟีเวอร์ ×{snapshot.multiplier.toFixed(1)}
            </div>
            <button
              type="button"
              onClick={onSkipAnimation}
              className="mt-4 inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-zinc-950 shadow-lg transition-transform hover:bg-amber-300 active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              รับรางวัลและกลับสู่ตู้
            </button>
          </div>
        )}

        {/* 5 Rotating Goddess Character Cards */}
        {isSelecting && (
          <>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {GODDESS_ELEMENT_ORDER.map((el, idx) => {
                const cfg = GODDESS_ELEMENT_CONFIGS[el];
                const isSelected = snapshot.selectedGoddesses.includes(el);
                const isUnlocked = snapshot.goddesses[el].unlocked;
                const blockedByLimit = maxSelectable > 1 && isSelectionFull && !isSelected;

                const rotatedCharId = activeRosterSet[idx] ?? cfg.characterId;
                const goddessObj = GODDESS_MAP[rotatedCharId] ?? FIVE_GODDESSES[idx % FIVE_GODDESSES.length];
                const portraitSrc =
                  goddessObj?.poseImages?.[activePoseKey] ??
                  goddessObj?.imagePath ??
                  cfg.portraitPath;
                const imgKey = `${el}-${portraitSrc}`;
                const hasImgError = failedImages[imgKey];
                const isSpotlight = !reducedMotion && spotlightSlotIdx === idx && !blockedByLimit;

                return (
                  <button
                    key={el}
                    type="button"
                    disabled={blockedByLimit}
                    onClick={() => onToggleSelectGoddess(el)}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-[#0a0416] text-left transition-all ${
                      blockedByLimit
                        ? 'cursor-not-allowed opacity-45'
                        : 'cursor-pointer hover:-translate-y-0.5 hover:bg-[#150b2b]'
                    }`}
                    style={{
                      borderColor: isSelected
                        ? cfg.primaryColor
                        : isSpotlight
                          ? `${cfg.primaryColor}99`
                          : 'rgba(255,255,255,0.14)',
                      boxShadow: isSelected
                        ? `0 0 22px ${cfg.glowRgba}`
                        : isSpotlight
                          ? `0 0 14px ${cfg.primaryColor}35`
                          : undefined,
                    }}
                  >
                    {/* Top Portrait Frame (5 Rotating Goddess Portraits) */}
                    <div className="relative h-36 w-full overflow-hidden bg-[#120826] sm:h-40">
                      {!hasImgError ? (
                        <img
                          src={portraitSrc}
                          alt={`${goddessObj.name} — ${cfg.elementThai}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                            isSelected || isSpotlight ? 'scale-[1.04]' : 'group-hover:scale-[1.03]'
                          }`}
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center text-3xl font-black"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${cfg.primaryColor}45, rgba(8,4,18,0.95))`,
                            color: cfg.secondaryColor,
                          }}
                        >
                          {cfg.kanjiCrest}
                        </div>
                      )}

                      {/* Measured Scrim for Crisp Bottom Readability */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0416] via-[#0a0416]/25 to-transparent"
                      />

                      {/* Top-Left Kanji Crest Stamp */}
                      <span
                        className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-black backdrop-blur-sm"
                        style={{
                          borderColor: `${cfg.primaryColor}aa`,
                          backgroundColor: 'rgba(8, 4, 20, 0.78)',
                          color: cfg.secondaryColor,
                        }}
                      >
                        {cfg.kanjiCrest}
                      </span>

                      {/* Top-Right Selection Status Marker */}
                      <span
                        className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border text-xs font-black shadow-md ${
                          isSelected
                            ? 'border-emerald-300 bg-emerald-400 text-zinc-950'
                            : blockedByLimit
                              ? 'border-white/20 bg-black/75 text-zinc-500'
                              : 'border-white/40 bg-black/70 text-zinc-100'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : blockedByLimit ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          '+'
                        )}
                      </span>

                      {/* Bottom-Left Goddess Name on Scrim */}
                      <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold text-white drop-shadow">
                          {goddessObj.name}
                        </span>
                        {isUnlocked && (
                          <span className="shrink-0 rounded bg-amber-400 px-1 py-0.5 text-[9px] font-black text-zinc-950">
                            MAX
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <div>
                        <div className="text-[11px] font-bold text-zinc-100">{cfg.elementThai}</div>
                        <div
                          className="mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            borderColor: `${cfg.primaryColor}66`,
                            backgroundColor: `${cfg.primaryColor}1a`,
                            color: cfg.secondaryColor,
                          }}
                        >
                          {cfg.specialty.perkBadge}
                        </div>
                        <p className="mt-1.5 text-[10px] leading-snug text-zinc-300">
                          {cfg.specialty.perkDescription}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col items-stretch justify-between gap-2.5 border-t border-white/10 pt-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  ตัวคูณรอบนี้:{' '}
                  <strong className="font-mono-num text-amber-300">
                    ×{snapshot.multiplier.toFixed(1)}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={onConfirmSelection}
                className="flex min-h-[46px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-zinc-950 shadow-lg transition-transform hover:brightness-110 active:scale-95"
                style={{ backgroundColor: accentColor }}
              >
                <Sparkles className="h-4 w-4" />
                <span>ยืนยันและลุยต่อ ({selectedCount}/{maxSelectable})</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

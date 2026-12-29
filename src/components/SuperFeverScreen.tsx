import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import { soundEngine } from '../game/SoundEngine';
import type { CharacterId } from '../types/game';
import { GoddessCeremonyCard } from './superfever/GoddessCeremonyCard';
import { GrandOverdriveMagicCircle } from './superfever/MagicRingSvg';
import { SuperFeverVfxCanvas } from './superfever/SuperFeverVfxCanvas';
import {
  CEREMONY_FIVE_GODDESSES,
  CEREMONY_STAGES,
  type SuperFeverStageId,
} from './superfever/superFeverConfig';

interface SuperFeverScreenProps {
  bonusBalls: number;
  durationSec: number;
  onCompleteHarmony: (awardedBonus: number) => void;
  /** 'screen' = full triggered Super Fever event, 'modal' = non-blocking open/close ceremony panel */
  mode?: 'screen' | 'modal';
  onClose?: () => void;
  reducedMotion?: boolean;
  liveScore?: number;
}

function CornerFiligree({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`pointer-events-none h-9 w-9 text-amber-300/85 sm:h-11 sm:w-11 ${className}`}
    >
      <path
        d="M3 45V13C3 7.5 7.5 3 13 3H45"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M9 36V15C9 11.7 11.7 9 15 9H36"
        fill="none"
        stroke="#f472b6"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="13" cy="13" r="3" fill="#fde047" />
    </svg>
  );
}

export function SuperFeverScreen({
  bonusBalls,
  durationSec,
  onCompleteHarmony,
  mode = 'screen',
  onClose,
  reducedMotion = false,
  liveScore,
}: SuperFeverScreenProps) {
  const [stage, setStage] = useState<SuperFeverStageId>('super_fever');
  const [awakenedIds, setAwakenedIds] = useState<CharacterId[]>([]);
  const [spotlightId, setSpotlightId] = useState<CharacterId>('sakura');
  const [burstSignal, setBurstSignal] = useState(0);
  const [burstColor, setBurstColor] = useState('#fde047');
  const [flashKey, setFlashKey] = useState(0);
  const cascadeTimersRef = useRef<number[]>([]);

  const clearCascadeTimers = () => {
    cascadeTimersRef.current.forEach((id) => window.clearTimeout(id));
    cascadeTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearCascadeTimers();
    };
  }, []);

  // Support Escape key to close cleanly in modal mode
  useEffect(() => {
    if (mode !== 'modal' || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  const isOverdrive = stage === 'overdrive';
  const energyPercent = isOverdrive
    ? 100
    : stage === 'fever'
      ? Math.max(20, awakenedIds.length * 20)
      : awakenedIds.length * 20;

  const totalCombinedPower = useMemo(() => {
    return CEREMONY_FIVE_GODDESSES.reduce((sum, g) => {
      if (isOverdrive) return sum + g.overdrivePower;
      if (awakenedIds.includes(g.characterId) || (stage === 'fever' && spotlightId === g.characterId)) {
        return sum + g.awakenedPower;
      }
      return sum + g.basePower;
    }, 0);
  }, [awakenedIds, isOverdrive, stage, spotlightId]);

  const activeParticleKinds = useMemo(() => {
    if (isOverdrive) {
      return CEREMONY_FIVE_GODDESSES.map((g) => g.particleKind);
    }
    if (stage === 'fever') {
      const focused = CEREMONY_FIVE_GODDESSES.find((g) => g.characterId === spotlightId);
      return focused ? [focused.particleKind, 'star' as const] : ['petal' as const, 'star' as const];
    }
    const lit = CEREMONY_FIVE_GODDESSES.filter((g) => awakenedIds.includes(g.characterId)).map(
      (g) => g.particleKind
    );
    return lit.length > 0 ? [...lit, 'petal' as const, 'star' as const] : ['petal' as const, 'star' as const];
  }, [awakenedIds, isOverdrive, stage, spotlightId]);

  const nextUnawakened = CEREMONY_FIVE_GODDESSES.find((g) => !awakenedIds.includes(g.characterId));
  const spotlightGoddess =
    CEREMONY_FIVE_GODDESSES.find((g) => g.characterId === spotlightId) ?? CEREMONY_FIVE_GODDESSES[0];

  const triggerOverdriveClimax = () => {
    clearCascadeTimers();
    setAwakenedIds(CEREMONY_FIVE_GODDESSES.map((g) => g.characterId));
    setStage('overdrive');
    setBurstColor('#fde047');
    setBurstSignal((s) => s + 1);
    setFlashKey((k) => k + 1);
    soundEngine.ensureContext();
    soundEngine.playSuperFeverMaxCelebration();
  };

  const handleSelectStageTab = (nextStage: SuperFeverStageId) => {
    clearCascadeTimers();
    soundEngine.ensureContext();
    if (nextStage === 'overdrive') {
      triggerOverdriveClimax();
      return;
    }
    soundEngine.playUiClick();
    setStage(nextStage);
    if (nextStage === 'fever') {
      setAwakenedIds([spotlightId]);
      setBurstColor(spotlightGoddess.primaryColor);
      setBurstSignal((s) => s + 1);
    } else if (awakenedIds.length === CEREMONY_FIVE_GODDESSES.length) {
      setAwakenedIds(['sakura', 'mizuki', 'akari']);
    }
  };

  const handleTapGoddess = (id: CharacterId) => {
    clearCascadeTimers();
    const g = CEREMONY_FIVE_GODDESSES.find((item) => item.characterId === id);
    if (!g) return;
    soundEngine.ensureContext();
    setSpotlightId(id);
    setBurstColor(g.primaryColor);
    setBurstSignal((s) => s + 1);

    if (stage === 'fever') {
      soundEngine.playCharacterSelect();
      if (!awakenedIds.includes(id)) {
        setAwakenedIds((prev) => [...prev, id]);
      }
      return;
    }

    if (isOverdrive) {
      soundEngine.playCharacterSelect();
      return;
    }

    if (!awakenedIds.includes(id)) {
      const nextList = [...awakenedIds, id];
      setAwakenedIds(nextList);
      if (nextList.length >= CEREMONY_FIVE_GODDESSES.length) {
        triggerOverdriveClimax();
      } else {
        soundEngine.playBonusActivate();
      }
    } else {
      soundEngine.playUiClick();
    }
  };

  const handleHarmonizeButton = () => {
    soundEngine.ensureContext();
    if (isOverdrive) {
      if (mode === 'modal' && onClose) {
        soundEngine.playUiClick();
        onClose();
      } else {
        onCompleteHarmony(1000);
      }
      return;
    }

    // Cascade-awaken any remaining goddesses smoothly into GODDESS OVERDRIVE
    clearCascadeTimers();
    setStage('super_fever');
    const remaining = CEREMONY_FIVE_GODDESSES.filter((g) => !awakenedIds.includes(g.characterId));
    if (remaining.length === 0) {
      triggerOverdriveClimax();
      return;
    }

    soundEngine.playFeverActivate();
    remaining.forEach((g, idx) => {
      const timerId = window.setTimeout(() => {
        setSpotlightId(g.characterId);
        setAwakenedIds((prev) => (prev.includes(g.characterId) ? prev : [...prev, g.characterId]));
        setBurstColor(g.primaryColor);
        setBurstSignal((s) => s + 1);
        if (idx === remaining.length - 1) {
          const climaxId = window.setTimeout(() => {
            triggerOverdriveClimax();
          }, 180);
          cascadeTimersRef.current.push(climaxId);
        }
      }, idx * 145);
      cascadeTimersRef.current.push(timerId);
    });
  };

  const handleResetCeremony = () => {
    clearCascadeTimers();
    soundEngine.playUiClick();
    setAwakenedIds([]);
    setSpotlightId('sakura');
    setStage('super_fever');
  };

  const bonusPoints = isOverdrive ? 1000 : awakenedIds.length * 180;
  const activeStageMeta = CEREMONY_STAGES.find((s) => s.id === stage) ?? CEREMONY_STAGES[1];

  const outerWrapperClass =
    mode === 'modal'
      ? 'fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#05020d]/82 p-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:p-5'
      : 'mx-auto flex w-full max-w-[1260px] flex-1 flex-col items-center justify-center px-3 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4 sm:px-5';

  return (
    <div
      className={`${outerWrapperClass} ${reducedMotion ? 'reduce-motion' : ''}`}
      role={mode === 'modal' ? 'dialog' : undefined}
      aria-modal={mode === 'modal' ? true : undefined}
      aria-labelledby="super-fever-ceremony-title"
      onClick={mode === 'modal' && onClose ? () => onClose() : undefined}
    >
      {/* Ornate Luxury Pachinko Ceremony Window */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative my-auto w-full max-w-[1220px] overflow-hidden rounded-[26px] border-2 bg-[#0b0419]/96 transition-shadow duration-500 ${
          isOverdrive
            ? 'border-amber-300/95'
            : stage === 'super_fever'
              ? 'border-fuchsia-400/80'
              : 'border-purple-400/60'
        }`}
        style={{
          boxShadow: isOverdrive
            ? '0 0 0 1px rgba(253,224,71,0.5), 0 0 60px rgba(255,77,166,0.42), 0 0 95px rgba(250,204,21,0.28)'
            : '0 0 0 1px rgba(244,114,182,0.28), 0 18px 65px rgba(0,0,0,0.78), 0 0 48px rgba(168,85,247,0.34)',
        }}
      >
        {/* Background Layer 1: Mystical Deep Gradient + Rotating Giant Magic Circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isOverdrive
              ? 'radial-gradient(ellipse at 50% 18%, rgba(251,191,36,0.2) 0%, rgba(255,77,166,0.16) 34%, rgba(168,85,247,0.12) 60%, rgba(11,4,25,0.96) 100%)'
              : 'radial-gradient(ellipse at 50% 15%, rgba(244,114,182,0.18) 0%, rgba(168,85,247,0.14) 42%, rgba(11,4,25,0.96) 100%)',
          }}
        />
        <GrandOverdriveMagicCircle stage={stage} energyPercent={energyPercent} />

        {/* Background Layer 2: Lightweight Canvas VFX (Petals, Stars, Droplets, Flames, Hearts & Light Bursts) */}
        <SuperFeverVfxCanvas
          stage={stage}
          activeKinds={activeParticleKinds}
          burstSignal={burstSignal}
          burstColor={burstColor}
          reducedMotion={reducedMotion}
        />

        {/* Overdrive Light Flash Veil */}
        {flashKey > 0 && isOverdrive && (
          <div
            key={flashKey}
            aria-hidden="true"
            className="animate-sf-flash pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.88) 0%, rgba(253,224,71,0.5) 35%, rgba(255,77,166,0.25) 68%, transparent 100%)',
            }}
          />
        )}

        {/* Ornate Gold Corner Filigree Brackets */}
        <CornerFiligree className="absolute left-2 top-2 z-10" />
        <CornerFiligree className="absolute right-2 top-2 z-10 rotate-90" />
        <CornerFiligree className="absolute bottom-2 right-2 z-10 rotate-180" />
        <CornerFiligree className="absolute bottom-2 left-2 z-10 -rotate-90" />

        {/* Foreground Content */}
        <div className="relative z-10 p-4 sm:p-6 lg:p-7">
          {/* TOP CEREMONY HEADER */}
          <div className="relative flex flex-col items-center text-center">
            {/* Close Button (Modal Mode — Non-Blocking Open/Close) */}
            {mode === 'modal' && onClose && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onClose();
                }}
                aria-label="ปิดหน้าต่าง SUPER FEVER"
                className="absolute right-0 top-0 inline-flex h-10 cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-amber-300/45 bg-[#190933]/90 px-3 text-xs font-bold text-amber-100 shadow-lg transition-colors hover:border-amber-200 hover:bg-purple-900/80 active:scale-95"
              >
                <X className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">ปิดหน้าต่าง</span>
              </button>
            )}

            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/55 bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-purple-500/20 px-4 py-1 text-[11px] font-black tracking-[0.18em] text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.26)] sm:text-xs">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              <span>SUPER FEVER · มหาพิธีรวมพลังห้าเทพธิดา</span>
              <Crown className="h-3.5 w-3.5 text-amber-300" />
            </div>

            <h1
              id="super-fever-ceremony-title"
              className="font-plaque neon-text-flow mt-2.5 text-2xl font-normal leading-tight tracking-wide sm:text-4xl"
              style={{
                backgroundImage: isOverdrive
                  ? 'linear-gradient(90deg, #fef08a, #fbbf24, #ff4da6, #c084fc, #fef08a)'
                  : 'linear-gradient(90deg, #fde68a, #f9a8d4, #d8b4fe, #fde68a)',
                filter: isOverdrive
                  ? 'drop-shadow(0 0 20px rgba(251,191,36,0.72))'
                  : 'drop-shadow(0 0 14px rgba(244,114,182,0.52))',
              }}
            >
              ประสานพลังห้าเทพธิดา โอเวอร์ไดรฟ์!
            </h1>

            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-200 sm:text-sm">
              {isOverdrive
                ? 'เทพธิดาทั้งห้ารวมพลังสมบูรณ์แบบ! พลังแห่งโชคลาภเปล่งประกายสูงสุดทั่ววิหารปาจิงโกะ'
                : stage === 'fever'
                  ? `${spotlightGoddess.ceremonyName} (${spotlightGoddess.elementTitle}): “${spotlightGoddess.chant}”`
                  : nextUnawakened
                    ? `แตะปลุกพลังเทพธิดาแต่ละองค์เพื่อชาร์จแถบพลังงานรวม (แนะนำองค์ถัดไป: ${nextUnawakened.ceremonyName})`
                    : 'กดปุ่มประสานพลังเพื่อปลดปล่อยมหาพลังโอเวอร์ไดรฟ์!'}
            </p>

            {/* 3-STAGE CEREMONY SELECTOR BAR */}
            <div
              role="tablist"
              aria-label="ระดับกิจกรรม SUPER FEVER"
              className="mt-4 grid w-full max-w-2xl grid-cols-3 gap-1.5 rounded-2xl border border-purple-300/30 bg-[#120726]/90 p-1.5"
            >
              {CEREMONY_STAGES.map((item) => {
                const selected = stage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleSelectStageTab(item.id)}
                    className={`min-h-[42px] cursor-pointer touch-manipulation rounded-xl px-2 py-1.5 text-center transition-all active:scale-95 ${
                      selected
                        ? 'border border-amber-200/85 text-zinc-950 shadow-lg'
                        : 'border border-transparent text-zinc-300 hover:bg-white/8 hover:text-white'
                    }`}
                    style={
                      selected
                        ? {
                            background:
                              item.id === 'overdrive'
                                ? 'linear-gradient(135deg, #fde047, #ff4da6, #a855f7)'
                                : item.id === 'super_fever'
                                  ? 'linear-gradient(135deg, #fbbf24, #f472b6)'
                                  : 'linear-gradient(135deg, #f472b6, #c084fc)',
                            boxShadow: `0 0 18px ${item.accentColor}66`,
                          }
                        : undefined
                    }
                  >
                    <div className="truncate text-[11px] font-black sm:text-xs">
                      {item.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STAGE 3 CLIMAX ANNOUNCEMENT BANNER */}
          {isOverdrive && (
            <div className="animate-sf-overdrive-banner mt-4 overflow-hidden rounded-2xl border-2 border-amber-300/90 bg-gradient-to-r from-[#2c093d]/95 via-[#430f4c]/95 to-[#2c093d]/95 px-4 py-3 text-center shadow-[0_0_38px_rgba(251,191,36,0.45)]">
              <div className="text-[11px] font-black tracking-[0.32em] text-amber-300 sm:text-xs">
                FIVE GODDESSES
              </div>
              <div
                className="font-display mt-0.5 text-xl font-black tracking-wider sm:text-3xl"
                style={{
                  background: 'linear-gradient(90deg, #fef08a, #ffffff, #f9a8d4, #fef08a)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 12px rgba(251,191,36,0.7))',
                }}
              >
                ULTIMATE OVERDRIVE!
              </div>
              <div className="mt-0.5 text-xs font-semibold text-pink-100">
                ซากุระ · มิซึกิ · อากาเนะ · เบนิฮิเมะ · โยรุ รวมพลังเป็นหนึ่งเดียว 100%
              </div>
            </div>
          )}

          {/* FIVE GODDESSES CEREMONY FORMATION (5 Columns Desktop / Responsive Mobile) */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
            {CEREMONY_FIVE_GODDESSES.map((g) => {
              const awakened = awakenedIds.includes(g.characterId);
              const spotlighted = stage === 'fever' && spotlightId === g.characterId;
              const isNextTarget =
                stage === 'super_fever' &&
                !isOverdrive &&
                nextUnawakened?.characterId === g.characterId;

              return (
                <GoddessCeremonyCard
                  key={g.characterId}
                  goddess={g}
                  stage={stage}
                  awakened={awakened}
                  spotlighted={spotlighted}
                  isNextTarget={isNextTarget}
                  onSelect={() => handleTapGoddess(g.characterId)}
                />
              );
            })}
          </div>

          {/* COMBINED ENERGY GAUGE BAR */}
          <div className="mt-4 rounded-2xl border border-purple-300/30 bg-[#120626]/90 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-extrabold text-zinc-100">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>แถบพลังงานรวมห้าเทพธิดา</span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-pink-200">
                  {activeStageMeta.multiplierText}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-300">
                  พลังรวม{' '}
                  <strong className="font-mono-num text-amber-300">
                    {totalCombinedPower.toLocaleString()}
                  </strong>
                </span>
                <span className="font-mono-num text-sm font-black text-amber-200 sm:text-base">
                  {energyPercent}%
                </span>
              </div>
            </div>

            <div className="relative mt-2.5 h-4 w-full overflow-hidden rounded-full border border-amber-300/40 bg-[#070211] p-0.5 shadow-inner">
              <div
                className="relative h-full overflow-hidden rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, energyPercent)}%`,
                  background:
                    'linear-gradient(90deg, #ff4da6 0%, #38bdf8 26%, #ff7a18 52%, #f43f5e 76%, #fde047 100%)',
                  boxShadow:
                    energyPercent >= 100
                      ? '0 0 22px rgba(253,224,71,0.85)'
                      : '0 0 14px rgba(244,114,182,0.65)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="animate-sf-btn-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                />
              </div>

              {/* 5 Goddess Segment Markers */}
              {[20, 40, 60, 80].map((mark) => (
                <div
                  key={mark}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-black/55"
                  style={{ left: `${mark}%` }}
                />
              ))}
            </div>
          </div>

          {/* BOTTOM ACTION & BONUS REWARDS BAR */}
          <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-t border-white/12 pt-4 lg:flex-row lg:items-center">
            {/* Prominent Bonus Rewards */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
              <div className="rounded-xl border border-amber-300/35 bg-[#16082c]/90 px-3 py-2 text-center">
                <div className="text-[10px] font-semibold text-zinc-400">ตัวคูณพลัง</div>
                <div className="font-mono-num text-base font-black text-amber-300">
                  {activeStageMeta.multiplierText}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-400/30 bg-[#16082c]/90 px-3 py-2 text-center">
                <div className="text-[10px] font-semibold text-zinc-400">ลูกเหล็กโบนัส</div>
                <div className="font-mono-num text-base font-black text-emerald-300">
                  +{bonusBalls}
                </div>
              </div>
              <div className="rounded-xl border border-sky-400/30 bg-[#16082c]/90 px-3 py-2 text-center">
                <div className="text-[10px] font-semibold text-zinc-400">ระยะเวลาฟีเวอร์</div>
                <div className="font-mono-num text-base font-black text-sky-300">
                  {durationSec} วิ
                </div>
              </div>
              <div className="rounded-xl border border-pink-400/35 bg-[#16082c]/90 px-3 py-2 text-center">
                <div className="text-[10px] font-semibold text-zinc-400">
                  {mode === 'modal' && liveScore !== undefined ? 'คะแนนรอบปัจจุบัน' : 'โบนัสประสานพลัง'}
                </div>
                <div className="font-mono-num text-base font-black text-pink-300">
                  {mode === 'modal' && liveScore !== undefined
                    ? liveScore.toLocaleString()
                    : `+${bonusPoints.toLocaleString()}`}
                </div>
              </div>
            </div>

            {/* Prominent Glowing Harmonize CTA + Secondary Control */}
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {mode === 'modal' && isOverdrive && (
                <button
                  type="button"
                  onClick={handleResetCeremony}
                  className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-purple-300/40 bg-white/8 px-4 text-xs font-bold text-purple-100 transition-colors hover:bg-white/14 active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>เล่นพิธีอีกครั้ง</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleHarmonizeButton}
                className="relative inline-flex min-h-[52px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-amber-200 px-6 py-3 text-sm font-black tracking-wide text-zinc-950 shadow-[0_0_28px_rgba(255,77,166,0.58)] transition-transform hover:brightness-110 active:scale-95 sm:flex-none sm:text-base"
                style={{
                  background: isOverdrive
                    ? 'linear-gradient(135deg, #fef08a 0%, #fbbf24 45%, #ff4da6 100%)'
                    : 'linear-gradient(135deg, #fde047 0%, #ff4da6 55%, #a855f7 100%)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="animate-sf-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                />
                <Zap className="relative z-10 h-5 w-5 fill-current" />
                <span className="relative z-10 whitespace-nowrap">
                  {isOverdrive
                    ? mode === 'modal'
                      ? 'กลับไปยิงลูกเหล็กต่อ'
                      : 'เริ่ม SUPER FEVER 3× ทันที'
                    : 'ประสานพลัง'}
                </span>
              </button>

              {mode === 'screen' && !isOverdrive && (
                <button
                  type="button"
                  onClick={() => onCompleteHarmony(bonusPoints)}
                  className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-white/6 px-4 text-xs font-bold text-zinc-200 transition-colors hover:bg-white/12 active:scale-95"
                >
                  ข้ามและเริ่ม 3×
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

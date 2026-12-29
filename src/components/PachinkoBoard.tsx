import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Cog, Lock, Zap } from 'lucide-react';
import type {
  CabinetSkillDef,
  CabinetSkillId,
  NeonPaletteDef,
  NeonTitleDef,
} from '../data/cabinetCustomization';
import { CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import type {
  BonusSystemSnapshot,
  CabinetId,
  RoundLedgerSnapshot,
  RoundState,
} from '../game/cabinets/types';
import type { BonusRewardEvent } from '../game/systems/bonusSystem';
import type { ObstacleCollisionEvent } from '../game/systems/obstacleSystem';
import { CabinetTitlePlaque } from './CabinetTitlePlaque';
import { NeonAnnouncementBar } from './NeonAnnouncementBar';
import {
  CABINET_SKIN_NATIVE_HEIGHT,
  CABINET_SKIN_NATIVE_WIDTH,
  type CabinetSkinDef,
} from '../data/cabinetSkins';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  PachinkoEngine,
} from '../game/PachinkoEngine';
import { GODDESS_MAP } from '../data/characters';
import type { CharacterId, GameMode, GateType, GoddessCharacter, QualityPreset } from '../types/game';

const BOARD_FEVER_ROSTER_SETS: CharacterId[][] = [
  ['reina', 'mizuki', 'akari', 'sakura', 'kaori'],
  ['yuki', 'mirai', 'hinata', 'sora', 'ayame'],
];

export interface PachinkoBoardHandle {
  launchBall: (powerPercent: number) => boolean;
  resetBoard: () => void;
  loadCabinet: (cabinetId: CabinetId) => void;
  setAcceptingLaunches: (accepting: boolean) => void;
  setSafeParkingMode: (park: boolean) => void;
  setFlipper: (side: 'left' | 'right', pressed: boolean) => void;
  spawnMultiballBonus: (count: number) => number;
  getRoundLedgerSnapshot: () => RoundLedgerSnapshot | null;
  spawnScorePopup: (x: number, y: number, text: string, color: string) => void;
  triggerJackpotBurst: () => void;
  getFps: () => number;
}

interface PachinkoBoardProps {
  cabinetId: CabinetId;
  discoveredCabinetCount?: number;
  roundState: RoundState;
  ledgerSnapshot: RoundLedgerSnapshot | null;
  character: GoddessCharacter;
  activeSkillId: CabinetSkillId;
  activeSkill?: CabinetSkillDef;
  activeNeonTitle: NeonTitleDef;
  neonPalette: NeonPaletteDef;
  activeSkin: CabinetSkinDef;
  pendingFeverMinigame?: boolean;
  onOpenTitlePicker?: () => void;
  onOpenCabinetInfo?: () => void;
  onOpenSkillPicker?: () => void;
  gameMode: GameMode;
  activeMultiplier: 1 | 2 | 3 | 4;
  multiplierPulseKey: number;
  distanceMeters: number;
  targetDistanceMeters: number;
  distanceProgressPct: number;
  bonusActive: boolean;
  bonusExpired: boolean;
  bonusTimeFormatted: string;
  bonusCharges: number;
  reducedMotion?: boolean;
  qualityPreset?: QualityPreset;
  reactionTick?: number;
  lastHitGateType?: GateType | null;
  combo: number;
  feverGauge: number;
  feverTier?: number;
  feverCycleCount?: number;
  paused: boolean;
  lightingIntensity: number;
  windmillSpeed?: number;
  stageDialogue: string;
  onGateScored: (payload: {
    ballId: number;
    gateType: GateType;
    gateLabel: string;
    x: number;
    y: number;
  }) => void;
  onPinCollision: (speed: number) => void;
  onWindmillCollision?: (speed: number) => void;
  onMechanicalCollision?: (payload: {
    mechanismId: string;
    kind: string;
    isSpringOrKicker: boolean;
    intensity: number;
  }) => void;
  onElectricArc?: (intensity: number) => void;
  onBallCollected: (payload?: {
    ballId: number;
    channelId: string;
    channelLabel: string;
    points: number;
  }) => void;
  onActiveBallCountChange: (count: number) => void;
  onLedgerUpdated?: (snapshot: RoundLedgerSnapshot) => void;
  roundNumber?: number;
  roundSeed?: string;
  bonusSnapshot?: BonusSystemSnapshot | null;
  announcements?: string[];
  onObstacleScored?: (event: ObstacleCollisionEvent & { awardedPoints: number }) => void;
  onSpinnerScored?: (payload: { label: string; points: number; intensity: number }) => void;
  onBonusEvent?: (event: BonusRewardEvent) => void;
  onBonusSnapshotUpdated?: (snapshot: BonusSystemSnapshot) => void;
}

function SakuraIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.2c1.4 0 2.6 1.7 2.8 4.1 2.2-1.1 4.2-.8 4.8.6.6 1.3-.4 3.2-2.5 4.4 2.1 1.1 3.1 2.9 2.5 4.3-.6 1.4-2.6 1.7-4.8.6-.2 2.4-1.4 4.1-2.8 4.1s-2.6-1.7-2.8-4.1c-2.2 1.1-4.2.8-4.8-.6-.6-1.4.4-3.2 2.5-4.3-2.1-1.2-3.1-3.1-2.5-4.4.6-1.4 2.6-1.7 4.8-.6.2-2.4 1.4-4.1 2.8-4.1zm0 7.6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z" />
    </svg>
  );
}

export const PachinkoBoard = forwardRef<PachinkoBoardHandle, PachinkoBoardProps>(
  function PachinkoBoard(
    {
      cabinetId,
      discoveredCabinetCount = 1,
      roundState,
      ledgerSnapshot,
      character,
      activeSkillId,
      activeSkill,
      activeNeonTitle,
      neonPalette,
      activeSkin,
      pendingFeverMinigame = false,
      onOpenTitlePicker,
      onOpenCabinetInfo,
      onOpenSkillPicker,
      gameMode,
      activeMultiplier,
      multiplierPulseKey,
      distanceMeters,
      targetDistanceMeters,
      distanceProgressPct,
      bonusActive,
      bonusExpired,
      bonusTimeFormatted,
      bonusCharges,
      reducedMotion = false,
      qualityPreset = 'auto',
      reactionTick = 0,
      lastHitGateType = null,
      combo,
      feverGauge,
      feverTier = 0,
      feverCycleCount = 0,
      paused,
      lightingIntensity,
      windmillSpeed = 0,
      onGateScored,
      onPinCollision,
      onWindmillCollision,
      onMechanicalCollision,
      onElectricArc,
      onBallCollected,
      onActiveBallCountChange,
      onLedgerUpdated,
      roundNumber = 1,
      roundSeed = '',
      bonusSnapshot = null,
      announcements = [],
      onObstacleScored,
      onSpinnerScored,
      onBonusEvent,
      onBonusSnapshotUpdated,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<PachinkoEngine | null>(null);
    const mountedCabinetIdRef = useRef<CabinetId>(cabinetId);
    const pausedRef = useRef(paused);
    const callbacksRef = useRef({
      onGateScored,
      onPinCollision,
      onWindmillCollision,
      onMechanicalCollision,
      onElectricArc,
      onBallCollected,
      onActiveBallCountChange,
      onLedgerUpdated,
      onObstacleScored,
      onSpinnerScored,
      onBonusEvent,
      onBonusSnapshotUpdated,
    });
    const [imgError, setImgError] = useState(false);
    const [reacting, setReacting] = useState(false);
    const [shakeKind, setShakeKind] = useState<'none' | 'light' | 'heavy'>('none');
    const [feverPortraitIdx, setFeverPortraitIdx] = useState(0);
    const [displayedSkin, setDisplayedSkin] = useState<CabinetSkinDef>(activeSkin);
    const [outgoingSkin, setOutgoingSkin] = useState<CabinetSkinDef | null>(null);
    const [skinFadeIn, setSkinFadeIn] = useState(true);

    // 300ms smooth fade transition when switching cabinet skins (zero physics/score reset)
    useEffect(() => {
      if (activeSkin.id === displayedSkin.id) return;
      setOutgoingSkin(displayedSkin);
      setDisplayedSkin(activeSkin);
      if (reducedMotion) {
        setSkinFadeIn(true);
        setOutgoingSkin(null);
        return;
      }
      setSkinFadeIn(false);
      let rafId = 0;
      rafId = window.requestAnimationFrame(() => {
        setSkinFadeIn(true);
      });
      const cleanupTimer = window.setTimeout(() => {
        setOutgoingSkin(null);
      }, 320);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(cleanupTimer);
      };
    }, [activeSkin, displayedSkin, reducedMotion]);

    const isFeverModeActive =
      feverTier > 0 || gameMode === 'fever' || gameMode === 'super_fever';

    useEffect(() => {
      if (!isFeverModeActive) {
        setFeverPortraitIdx(0);
        return;
      }
      if (paused) return;
      const timer = window.setInterval(() => {
        setFeverPortraitIdx((idx) => (idx + 1) % 5);
      }, 4200);
      return () => window.clearInterval(timer);
    }, [isFeverModeActive, paused]);

    useEffect(() => {
      pausedRef.current = paused;
      engineRef.current?.setPaused(paused || document.hidden);
    }, [paused]);

    useEffect(() => {
      callbacksRef.current = {
        onGateScored,
        onPinCollision,
        onWindmillCollision,
        onMechanicalCollision,
        onElectricArc,
        onBallCollected,
        onActiveBallCountChange,
        onLedgerUpdated,
        onObstacleScored,
        onSpinnerScored,
        onBonusEvent,
        onBonusSnapshotUpdated,
      };
    }, [
      onGateScored,
      onPinCollision,
      onWindmillCollision,
      onMechanicalCollision,
      onElectricArc,
      onBallCollected,
      onActiveBallCountChange,
      onLedgerUpdated,
      onObstacleScored,
      onSpinnerScored,
      onBonusEvent,
      onBonusSnapshotUpdated,
    ]);

    useEffect(() => {
      setImgError(false);
    }, [character.id]);

    useEffect(() => {
      if (reactionTick <= 0) return;
      setReacting(true);
      const isHeavyHit =
        lastHitGateType === 'super' || lastHitGateType === 'fever' || lastHitGateType === 'bonus';
      if (!reducedMotion) {
        setShakeKind(isHeavyHit ? 'heavy' : 'light');
      }
      const reactTimer = window.setTimeout(() => setReacting(false), 480);
      const shakeTimer = window.setTimeout(() => setShakeKind('none'), isHeavyHit ? 400 : 260);
      return () => {
        window.clearTimeout(reactTimer);
        window.clearTimeout(shakeTimer);
      };
    }, [reactionTick, lastHitGateType, reducedMotion]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      mountedCabinetIdRef.current = cabinetId;
      const engine = new PachinkoEngine(
        canvas,
        character,
        {
          onGateScored: (p) => callbacksRef.current.onGateScored(p),
          onPinCollision: (s) => callbacksRef.current.onPinCollision(s),
          onWindmillCollision: (s) => callbacksRef.current.onWindmillCollision?.(s),
          onMechanicalCollision: (p) => callbacksRef.current.onMechanicalCollision?.(p),
          onElectricArc: (i) => callbacksRef.current.onElectricArc?.(i),
          onBallCollected: (p) => callbacksRef.current.onBallCollected(p),
          onActiveBallCountChange: (c) => callbacksRef.current.onActiveBallCountChange(c),
          onLedgerUpdated: (snap) => callbacksRef.current.onLedgerUpdated?.(snap),
          onObstacleScored: (ev) => callbacksRef.current.onObstacleScored?.(ev),
          onSpinnerScored: (p) => callbacksRef.current.onSpinnerScored?.(p),
          onBonusEvent: (ev) => callbacksRef.current.onBonusEvent?.(ev),
          onBonusSnapshotUpdated: (snap) => callbacksRef.current.onBonusSnapshotUpdated?.(snap),
        },
        cabinetId
      );
      engine.setCabinetSkill(activeSkillId);
      engine.setWindmillSpeedMultiplier(windmillSpeed);
      engine.setLightingIntensity(lightingIntensity);
      engine.setReducedMotion(reducedMotion);
      engine.setQualityPreset(qualityPreset);
      engineRef.current = engine;
      engine.start();

      const handleVisibility = () => {
        engine.setPaused(document.hidden || pausedRef.current);
      };
      document.addEventListener('visibilitychange', handleVisibility);

      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        engine.destroy();
        engineRef.current = null;
      };
      // Mount physics engine once
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      if (mountedCabinetIdRef.current !== cabinetId) {
        mountedCabinetIdRef.current = cabinetId;
        engineRef.current?.loadCabinet(cabinetId);
      }
    }, [cabinetId]);

    useEffect(() => {
      engineRef.current?.setCharacter(character);
    }, [character]);

    useEffect(() => {
      engineRef.current?.setCabinetSkill(activeSkillId);
    }, [activeSkillId]);

    useEffect(() => {
      const level =
        gameMode === 'super_fever'
          ? 'super_fever'
          : gameMode === 'fever' || bonusActive
            ? 'fever'
            : gameMode === 'character_chance'
              ? 'character'
              : 'normal';
      engineRef.current?.setFeverLevel(level);
    }, [gameMode, bonusActive]);

    useEffect(() => {
      engineRef.current?.setLightingIntensity(lightingIntensity);
    }, [lightingIntensity]);

    useEffect(() => {
      engineRef.current?.setWindmillSpeedMultiplier(windmillSpeed);
    }, [windmillSpeed]);

    useEffect(() => {
      engineRef.current?.setReducedMotion(reducedMotion);
    }, [reducedMotion]);

    useEffect(() => {
      engineRef.current?.setQualityPreset(qualityPreset);
    }, [qualityPreset]);

    useImperativeHandle(ref, () => ({
      launchBall: (powerPercent: number) => engineRef.current?.launchBall(powerPercent) ?? false,
      resetBoard: () => engineRef.current?.resetBoard(),
      loadCabinet: (id: CabinetId) => {
        mountedCabinetIdRef.current = id;
        engineRef.current?.loadCabinet(id);
      },
      setAcceptingLaunches: (accepting: boolean) =>
        engineRef.current?.setAcceptingLaunches(accepting),
      setSafeParkingMode: (park: boolean) => engineRef.current?.setSafeParkingMode(park),
      setFlipper: (side: 'left' | 'right', pressed: boolean) =>
        engineRef.current?.setFlipper(side, pressed),
      spawnMultiballBonus: (count: number) => engineRef.current?.spawnMultiballBonus(count) ?? 0,
      getRoundLedgerSnapshot: () => engineRef.current?.getRoundLedgerSnapshot() ?? null,
      spawnScorePopup: (x: number, y: number, text: string, color: string) =>
        engineRef.current?.spawnFloatingPopup(x, y, text, color),
      triggerJackpotBurst: () => engineRef.current?.triggerJackpotBurst(),
      getFps: () => engineRef.current?.getFps() ?? 60,
    }));

    const cabinetCfg = CABINET_CONFIG_MAP[cabinetId] ?? CABINET_CONFIG_MAP[1];
    const activeInPlayfield = ledgerSnapshot?.activeBallCount ?? 0;

    // Normal play: strictly 1 selected character; Fever mode: smoothly rotate 5 Fever goddess portraits
    const feverRoster =
      BOARD_FEVER_ROSTER_SETS[(feverCycleCount + Math.max(0, feverTier - 1)) % BOARD_FEVER_ROSTER_SETS.length];
    const activeFeverGoddess = isFeverModeActive
      ? GODDESS_MAP[feverRoster[feverPortraitIdx % 5]] ?? character
      : character;
    const internalGoddessSrc = isFeverModeActive
      ? activeFeverGoddess.poseImages?.secret_fever_halo ?? activeFeverGoddess.imagePath
      : character.imagePath;
    const goddessAnimClass = reacting && !reducedMotion ? 'animate-goddess-reaction' : '';

    const shakeClass =
      shakeKind === 'heavy'
        ? 'animate-cabinet-shake-heavy'
        : shakeKind === 'light'
          ? 'animate-cabinet-shake-light'
          : '';

    const remainingToNextTarget = Math.max(0, targetDistanceMeters - distanceMeters);

    // Compute exact aspect-ratio fit of 520x760 board canvas inside this skin's measured cutout rect
    const boardNativeAr = BOARD_WIDTH / BOARD_HEIGHT;
    const cutoutPixelAr =
      (activeSkin.viewport.width * CABINET_SKIN_NATIVE_WIDTH) /
      Math.max(1, activeSkin.viewport.height * CABINET_SKIN_NATIVE_HEIGHT);
    const fitCanvasByHeight = cutoutPixelAr >= boardNativeAr;

    return (
      <div className={`relative mx-auto flex w-full max-w-[680px] flex-col gap-2 select-none xl:max-w-[720px] ${shakeClass}`}>
        {/* ==================== OVERHEAD ARCADE DATA STRIP (Above Cabinet Skin, Zero Overlap) ==================== */}
        <div className="rounded-2xl border border-white/12 bg-[#0c0719]/95 p-2 shadow-lg sm:p-2.5">
          {/* TOP IN-GAME NEON SCROLLING ANNOUNCEMENT BAR */}
          <div className="mb-1.5 overflow-hidden rounded-xl border border-white/10">
            <NeonAnnouncementBar
              position="top"
              messages={announcements}
              accentColor={cabinetCfg.accentColor}
              secondaryColor={cabinetCfg.secondaryColor}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* TOP CABINET ORNAMENTAL TITLE PLAQUE (เฉพาะ ชื่อฉายา + คำคมฉายา) */}
          <CabinetTitlePlaque
            titleDef={activeNeonTitle}
            neonPalette={neonPalette}
            onClick={onOpenTitlePicker}
          />

          {/* CABINET IDENTITY (ชื่อตู้ + คำคมประจำตู้ที่ได้) & LOCKED CABINET SKILL (ไม่สามารถเปลี่ยนระหว่างเล่น) */}
          <div className="mb-1.5 flex flex-col gap-1.5 sm:flex-row sm:items-stretch">
            {/* Current Locked Cabinet Name + Motto */}
            <button
              type="button"
              onClick={onOpenCabinetInfo}
              aria-label={`ดูข้อมูลตู้กลไกหมายเลข ${cabinetCfg.id} ${cabinetCfg.englishName}`}
              className="flex min-h-[46px] min-w-0 flex-1 cursor-pointer touch-manipulation items-center gap-2 rounded-xl border bg-[#090514] px-2.5 py-1.5 text-left transition-colors hover:bg-[#130a28] active:scale-[0.99]"
              style={{ borderColor: `${cabinetCfg.accentColor}55` }}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-black"
                style={{
                  borderColor: `${cabinetCfg.accentColor}70`,
                  backgroundColor: `${cabinetCfg.accentColor}1c`,
                  color: cabinetCfg.accentColor,
                }}
              >
                <Cog className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="truncate text-[11px] font-black sm:text-xs"
                    style={{ color: cabinetCfg.accentColor }}
                  >
                    ตู้ {String(cabinetCfg.id).padStart(2, '0')} · {cabinetCfg.englishName} ({cabinetCfg.thaiName})
                  </span>
                  <span className="shrink-0 text-[9.5px] font-bold text-zinc-400">
                    รอบ {roundNumber} · {discoveredCabinetCount}/10
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[10.5px] italic text-amber-100/90">
                  “{cabinetCfg.cabinetMotto}”
                </div>
              </div>
            </button>

            {/* Locked Bound Cabinet Skill Badge (Read-only during gameplay) */}
            {activeSkill && (
              <button
                type="button"
                onClick={onOpenSkillPicker}
                aria-label={`สกิลประจำตู้ ${cabinetCfg.englishName}: ${activeSkill.name} (ล็อกตามตู้ เปลี่ยนระหว่างเล่นไม่ได้)`}
                title={`สกิลประจำตู้ (ล็อกตามตู้ เปลี่ยนระหว่างเล่นไม่ได้): ${activeSkill.name} — ${activeSkill.effectSummary}`}
                className="flex min-h-[46px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border bg-[#090514] px-2.5 py-1.5 text-left transition-colors hover:bg-white/6 sm:max-w-[205px]"
                style={{ borderColor: `${activeSkill.accentColor}52` }}
              >
                <Zap
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: activeSkill.accentColor }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span
                      className="truncate text-[11px] font-black leading-tight"
                      style={{ color: activeSkill.accentColor }}
                    >
                      {activeSkill.shortName}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-white/8 px-1 py-0.5 text-[8.5px] font-bold text-zinc-300">
                      <Lock className="h-2.5 w-2.5" />
                      ล็อกตู้
                    </span>
                  </div>
                  <div className="truncate text-[9.5px] leading-tight text-zinc-300">
                    {activeSkill.effectSummary}
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* UPPER INTERNAL MINI-SCREEN: Automatic Multiplier (×2 / ×3 / ×4) + Distance (Meters) */}
          <div className="ng-mini-screen grid grid-cols-12 items-center gap-2 rounded-xl px-2.5 py-1.5 sm:px-3">
            {/* Left Half: ตัวคูณอัตโนมัติ ×2 / ×3 / ×4 */}
            <div className="col-span-6 flex items-center gap-1.5 border-r border-white/10 pr-2">
              <span className="text-[10px] font-bold text-zinc-300 whitespace-nowrap sm:text-[11px]">
                คูณอัตโนมัติ
              </span>
              <div
                key={`top-mult-${multiplierPulseKey}`}
                className="animate-multiplier-smooth flex items-center gap-1"
              >
                {([2, 3, 4] as const).map((m) => {
                  const isActive = activeMultiplier === m;
                  const activeColors =
                    m === 2
                      ? 'border-sky-300 bg-sky-500/30 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                      : m === 3
                        ? 'border-fuchsia-300 bg-fuchsia-500/30 text-fuchsia-100 shadow-[0_0_12px_rgba(217,70,239,0.45)]'
                        : 'border-amber-300 bg-amber-500/35 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.55)]';
                  return (
                    <span
                      key={m}
                      className={`font-mono-num rounded-md border px-1.5 py-0.5 text-xs font-black transition-all duration-300 sm:px-2 sm:text-sm ${
                        isActive
                          ? `${activeColors} scale-105`
                          : 'border-white/10 bg-white/5 text-zinc-500'
                      }`}
                    >
                      ×{m}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Right Half: ระยะ: XXX เมตร + Compact Progress Bar */}
            <div className="col-span-6 flex flex-col justify-center pl-0.5">
              <div className="flex items-baseline justify-between gap-1 text-[11px] sm:text-xs">
                <span className="font-semibold text-zinc-300">ระยะ:</span>
                <span className="font-mono-num font-black text-white">
                  {distanceMeters.toLocaleString()}{' '}
                  <span className="text-[10px] font-bold text-pink-200">เมตร</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${distanceProgressPct}%`,
                    background: 'linear-gradient(90deg, #38bdf8, #d946ef, #fbbf24)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ==================== AUTHENTIC 3:4 CABINET SKIN FRAME + EXACT GAME VIEWPORT MASK ==================== */}
        <div
          className="relative mx-auto w-full overflow-hidden rounded-[18px] bg-[#080512] transition-shadow duration-300 sm:rounded-[22px]"
          style={{
            aspectRatio: `${CABINET_SKIN_NATIVE_WIDTH} / ${CABINET_SKIN_NATIVE_HEIGHT}`,
            boxShadow:
              bonusActive || gameMode === 'super_fever'
                ? '0 18px 50px rgba(0,0,0,0.92), 0 0 28px rgba(251,191,36,0.34), 0 0 42px rgba(217,70,239,0.26)'
                : `0 18px 50px rgba(0,0,0,0.92), 0 0 28px ${activeSkin.glowRgba}`,
          }}
        >
          {/* Outgoing Skin Layer (underneath during 300ms smooth crossfade) */}
          {outgoingSkin && (
            <img
              src={outgoingSkin.imagePath}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-fill"
            />
          )}

          {/* Active Original Uploaded Cabinet Skin Artwork (Native 864x1152 — Zero Redraw, Zero Stretch) */}
          <img
            src={displayedSkin.imagePath}
            alt={`ตู้ปาจิงโกะ ${displayedSkin.code} · ${displayedSkin.name}`}
            decoding="async"
            className={`pointer-events-none absolute inset-0 z-[1] h-full w-full select-none object-fill transition-opacity duration-300 ease-out ${
              skinFadeIn ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* EXACT MEASURED GAME VIEWPORT / PLAYFIELD MASK (Live Goddess + Matter.js Physics Canvas) */}
          <div
            className="absolute z-10 flex items-center justify-center overflow-hidden rounded-[6px] bg-[#0b0616] transition-[left,top,width,height] duration-300 ease-out"
            style={{
              left: `${activeSkin.viewport.left}%`,
              top: `${activeSkin.viewport.top}%`,
              width: `${activeSkin.viewport.width}%`,
              height: `${activeSkin.viewport.height}%`,
              boxShadow: 'inset 0 0 18px rgba(0, 0, 0, 0.88)',
            }}
          >
            {/* FULL-BLEED INTERNAL GODDESS BACKDROP (Fills 100% of Cutout — Zero White Borders) */}
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0e071c]">
              {!imgError ? (
                <img
                  src={internalGoddessSrc}
                  alt={`ภาพพื้นหลังภายในตู้ ${character.name}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className={`h-full w-full object-cover object-top transition-transform duration-500 ${goddessAnimClass}`}
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: `radial-gradient(circle at top, ${character.primaryColor}40, #0d0719)`,
                  }}
                />
              )}
              {/* Measured Dark Vignette ONLY along outer edges & bottom channels so face stays bright & clear */}
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(8,4,18,0.34) 0%, rgba(8,4,18,0.08) 28%, rgba(8,4,18,0.12) 55%, rgba(6,3,14,0.58) 84%, rgba(5,3,12,0.82) 100%)',
                }}
              />
            </div>

            {/* ASPECT-RATIO-LOCKED 520x760 MATTER.JS PHYSICS CANVAS (Zero Stretch, Never Unmounted on Skin Switch) */}
            <div
              className="relative z-10 shrink-0"
              style={
                fitCanvasByHeight
                  ? {
                      height: '100%',
                      aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}`,
                      maxWidth: '100%',
                    }
                  : {
                      width: '100%',
                      aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}`,
                      maxHeight: '100%',
                    }
              }
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full touch-none"
                aria-label="กระดานปาจิงโกะญี่ปุ่น สิบเทพธิดา"
              />
            </div>

            {/* Subtle Top Status Ribbon ONLY during Round Settlement */}
            {(roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING') && (
              <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-2">
                <div className="rounded-lg border border-amber-300/60 bg-[#0c0618]/92 px-3 py-1 text-center text-[11px] font-bold text-amber-200 shadow-lg">
                  {roundState === 'SCORING'
                    ? 'กำลังตรวจสอบลูกเหล็กและคำนวณคะแนนสุทธิ...'
                    : `รอลูกเหล็กเข้าช่องรับสุดท้าย · เหลือ ${activeInPlayfield} ลูก`}
                </div>
              </div>
            )}

            {/* Curved Glass Subtle Specular Highlight & Recessed Bezel Inner Rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 rounded-[6px] ring-1 ring-inset ring-black/75"
              style={{
                background:
                  'linear-gradient(128deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 30%, rgba(255,255,255,0) 76%, rgba(217,70,239,0.05) 100%)',
              }}
            />
          </div>
        </div>

        {/* ==================== LOWER CABINET TELEMETRY STRIP (Mission, Fever Gauge, Bottom Ticker) ==================== */}
        <div className="space-y-2 rounded-2xl border border-white/12 bg-[#0c0719]/95 p-2 shadow-lg sm:p-2.5">
          {/* LIVE CABINET MISSION & ACTIVE BONUS STATUS STRIP */}
          <div className="flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-white/12 bg-[#090514] px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
              <span className="truncate font-bold text-amber-200">
                ภารกิจ: {bonusSnapshot?.missionTitle ?? cabinetCfg.bonusConfig.mission.title}
              </span>
              <span className="font-mono-num shrink-0 font-black text-cyan-300">
                {bonusSnapshot?.missionProgress ?? 0}/{bonusSnapshot?.missionTarget ?? cabinetCfg.bonusConfig.mission.requiredHits}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((bonusSnapshot?.missionProgress ?? 0) /
                        Math.max(1, bonusSnapshot?.missionTarget ?? cabinetCfg.bonusConfig.mission.requiredHits)) *
                        100
                    )
                  )}%`,
                  background: `linear-gradient(90deg, ${cabinetCfg.accentColor}, ${cabinetCfg.secondaryColor})`,
                }}
              />
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-bold">
              <div className="flex flex-wrap items-center gap-1.5">
                {bonusSnapshot?.ballSaveActive && (
                  <span className="text-emerald-300">
                    BALL SAVE {bonusSnapshot.ballSaveRemainingSec}s
                  </span>
                )}
                {bonusSnapshot?.multiballActive && (
                  <span className="text-cyan-300">
                    MULTIBALL {bonusSnapshot.multiballRemainingSec}s
                  </span>
                )}
                {bonusSnapshot?.jackpotActive && (
                  <span className="text-amber-300">
                    JACKPOT ×1.5 ({bonusSnapshot.jackpotRemainingSec}s)
                  </span>
                )}
                {!bonusSnapshot?.ballSaveActive &&
                  !bonusSnapshot?.multiballActive &&
                  !bonusSnapshot?.jackpotActive && (
                    <span className="text-zinc-400">
                      เป้ายุบเหลือ {bonusSnapshot?.dropTargetsRemaining ?? cabinetCfg.dropTargets.length}/{bonusSnapshot?.dropTargetsTotal ?? cabinetCfg.dropTargets.length}
                    </span>
                  )}
              </div>
              <span className="font-mono-num text-amber-300">
                รางวัล +{(bonusSnapshot?.missionRewardPoints ?? cabinetCfg.bonusConfig.mission.rewardPoints).toLocaleString()}
              </span>
            </div>
          </div>

          {/* LOWER INTERNAL MINI-SCREEN: Fever Gauge (1% -> 100%) + Automatic Bonus Countdown */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-fuchsia-400/25 bg-[#090513] px-3 py-2 shadow-inner">
            <SakuraIcon className="h-5 w-5 shrink-0 text-pink-400/80" />

            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="text-[11px] font-bold text-amber-200/90">
                {bonusActive
                  ? `โบนัสอัตโนมัติกำลังทำงาน · คูณ ×${activeMultiplier}`
                  : bonusExpired
                    ? 'หมดเวลาโบนัสแล้ว · สะสมระยะต่อเพื่อรับรอบถัดไป'
                    : `เกจเข้าสู่โหมดฟีเวอร์ (${Math.round(feverGauge)}% / 100%)`}
              </div>
              {bonusActive ? (
                <div
                  className="font-digital text-2xl font-black tracking-wider text-amber-300 sm:text-3xl"
                  style={{
                    textShadow: '0 0 10px rgba(251,191,36,0.52)',
                  }}
                >
                  {bonusTimeFormatted}
                </div>
              ) : (
                <div className="mt-1.5 flex w-full max-w-[260px] items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10 ring-1 ring-pink-400/35">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(1, Math.min(100, feverGauge))}%`,
                        background: 'linear-gradient(90deg, #f472b6, #a855f7, #fbbf24)',
                      }}
                    />
                  </div>
                  <span className="font-digital text-xs font-black text-cyan-200">
                    {Math.round(feverGauge)}%
                  </span>
                </div>
              )}
              <div className="mt-1 text-[11px] leading-snug text-zinc-300/90">
                {pendingFeverMinigame
                  ? 'เกจครบ 100% แล้ว · กำลังรอรอบฟีเวอร์ปัจจุบันจบเพื่อเข้ามินิเกมตามลำดับ'
                  : bonusActive
                    ? 'ตัวคูณคะแนนปรับอัตโนมัติตามระดับคอมโบและโหมดพิเศษ'
                    : `ครบ 100% หยุดลูกเหล็กชั่วคราวเข้าเล่นมินิเกมฟีเวอร์ · อีก ${remainingToNextTarget} เมตรรับตัวคูณอัตโนมัติ`}
              </div>
            </div>

            <SakuraIcon className="h-5 w-5 shrink-0 text-pink-400/80" />
          </div>

          {/* BOTTOM IN-GAME NEON SCROLLING ANNOUNCEMENT BAR */}
          <div className="overflow-hidden rounded-xl border border-white/10">
            <NeonAnnouncementBar
              position="bottom"
              messages={announcements}
              accentColor={cabinetCfg.accentColor}
              secondaryColor={cabinetCfg.secondaryColor}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </div>
    );
  }
);

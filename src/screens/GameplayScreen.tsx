import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  BarChart3,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cog,
  Coins,
  Crown,
  Gift,
  Home,
  Lock,
  Minus,
  Palette,
  Plus,
  Settings,
  Sparkles,
  Square,
  Star,
  Target,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { DigitalLedReadout } from '../components/DigitalScoreBoard';
import {
  PachinkoBoard,
  type CabinetViewMode,
  type PachinkoBoardHandle,
} from '../components/PachinkoBoard';
import { RotaryLauncher } from '../components/RotaryLauncher';
import type {
  CabinetSkillDef,
  CabinetSkillId,
  NeonPaletteDef,
  NeonTitleDef,
} from '../data/cabinetCustomization';
import { FIVE_GODDESSES } from '../data/characters';
import { CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import type { CabinetId, RoundLedgerSnapshot, RoundState } from '../game/cabinets/types';
import { WORLD_METADATA, WORLD_ORDER } from '../game/EnvironmentRenderer';
import {
  AUTO_SPEED_CONFIG,
  type ArcadeSystemsController,
  type AutoShootSpeed,
} from '../hooks/useArcadeSystems';
import type {
  AudioSettings,
  CharacterId,
  EnvironmentWorldId,
  GameConfig,
  GameMode,
  GateType,
  GoddessCharacter,
  PhysicsGateEvent,
  ScreenId,
} from '../types/game';
import { preloadRosterPortraits } from '../utils/imagePreloader';

interface GameplayScreenProps {
  boardRef: RefObject<PachinkoBoardHandle | null>;
  arcade: ArcadeSystemsController;
  lockedCabinetId: CabinetId;
  roundState: RoundState;
  ledgerSnapshot: RoundLedgerSnapshot | null;
  character: GoddessCharacter;
  activeWorld: EnvironmentWorldId;
  activeSkill: CabinetSkillDef;
  activeNeonTitle: NeonTitleDef;
  activeNeonPalette: NeonPaletteDef;
  config: GameConfig;
  gameMode: GameMode;
  liveSessionScore: number;
  bestScore: number;
  totalPoints: number;
  combo: number;
  maxCombo: number;
  feverGauge: number;
  remainingBalls: number;
  ballsLaunched: number;
  activeBalls: number;
  coinsInserted: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  windmillSpeed: number;
  launchPower: number;
  stageDialogue: string;
  recentEvents: PhysicsGateEvent[];
  superFeverRunScore: number;
  superFeverMaxTarget: number;
  superFeverMaxAchieved: boolean;
  paused: boolean;
  controlsLocked?: boolean;
  onRegisterBackInterceptor?: (fn: (() => boolean) | null) => void;
  muted: boolean;
  audioSettings: AudioSettings;
  unlockedCharacterIds: CharacterId[];
  reactionTick: number;
  lastHitGateType: GateType | null;
  lightingIntensity: number;
  onSelectWorld: (world: EnvironmentWorldId) => void;
  onQuickSelectCharacter: (id: CharacterId) => void;
  onUpdateAudioSettings: (next: AudioSettings) => void;
  onOpenTitlePicker: () => void;
  onOpenSkillPicker: () => void;
  onQuickCycleSkill: () => void;
  onCycleNeonPalette: () => void;
  onPowerChange: (power: number) => void;
  onLaunch: () => void;
  onInsertCoins: (coinCount: number) => void;
  onReleaseCountChange: (count: number) => void;
  onReleaseBatch: (count: number) => void;
  onStopReleaseBatch: () => void;
  onWindmillSpeedChange: (speed: number) => void;
  onGateScored: (payload: {
    ballId: number;
    gateType: GateType;
    gateLabel: string;
    x: number;
    y: number;
  }) => void;
  onPinCollision: (speed: number) => void;
  onWindmillCollision: (speed: number) => void;
  onMechanicalCollision: (payload: {
    mechanismId: string;
    kind: string;
    isSpringOrKicker: boolean;
    intensity: number;
  }) => void;
  onElectricArc: (intensity: number) => void;
  onBallCollected: (payload?: {
    ballId: number;
    channelId: string;
    channelLabel: string;
    points: number;
  }) => void;
  onActiveBallCountChange: (count: number) => void;
  onLedgerUpdated: (snapshot: RoundLedgerSnapshot) => void;
  onFinishSession: () => void;
  onToggleMute: () => void;
  onNavigate: (screen: ScreenId) => void;
}

type DockModalType = 'stats' | 'rewards' | 'settings' | null;

function SakuraMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.2c1.4 0 2.6 1.7 2.8 4.1 2.2-1.1 4.2-.8 4.8.6.6 1.3-.4 3.2-2.5 4.4 2.1 1.1 3.1 2.9 2.5 4.3-.6 1.4-2.6 1.7-4.8.6-.2 2.4-1.4 4.1-2.8 4.1s-2.6-1.7-2.8-4.1c-2.2 1.1-4.2.8-4.8-.6-.6-1.4.4-3.2 2.5-4.3-2.1-1.2-3.1-3.1-2.5-4.4.6-1.4 2.6-1.7 4.8-.6.2-2.4 1.4-4.1 2.8-4.1zm0 7.6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z" />
    </svg>
  );
}

const SPEED_ORDER: AutoShootSpeed[] = ['slow', 'normal', 'fast', 'turbo'];

export function GameplayScreen({
  boardRef,
  arcade,
  lockedCabinetId,
  roundState,
  ledgerSnapshot,
  character,
  activeWorld,
  activeSkill,
  activeNeonTitle,
  activeNeonPalette,
  config,
  gameMode,
  liveSessionScore,
  bestScore,
  totalPoints,
  combo,
  maxCombo,
  feverGauge,
  remainingBalls,
  ballsLaunched,
  activeBalls,
  coinsInserted,
  releaseCount,
  queuedReleaseBalls,
  windmillSpeed,
  launchPower,
  stageDialogue,
  recentEvents,
  superFeverRunScore,
  superFeverMaxTarget,
  superFeverMaxAchieved,
  paused,
  controlsLocked = false,
  onRegisterBackInterceptor,
  muted,
  audioSettings,
  unlockedCharacterIds,
  reactionTick,
  lastHitGateType,
  lightingIntensity,
  onSelectWorld,
  onQuickSelectCharacter,
  onUpdateAudioSettings,
  onOpenTitlePicker,
  onOpenSkillPicker,
  onQuickCycleSkill,
  onCycleNeonPalette,
  onPowerChange,
  onLaunch,
  onInsertCoins,
  onReleaseCountChange,
  onReleaseBatch,
  onStopReleaseBatch,
  onWindmillSpeedChange,
  onGateScored,
  onPinCollision,
  onWindmillCollision,
  onMechanicalCollision,
  onElectricArc,
  onBallCollected,
  onActiveBallCountChange,
  onLedgerUpdated,
  onFinishSession,
  onToggleMute,
  onNavigate,
}: GameplayScreenProps) {
  const lockedCabinet = CABINET_CONFIG_MAP[lockedCabinetId] ?? CABINET_CONFIG_MAP[1];
  const [cabinetView, setCabinetView] = useState<CabinetViewMode>('front');
  const [dockModal, setDockModal] = useState<DockModalType>(null);
  const [holdingMainShoot, setHoldingMainShoot] = useState(false);
  const activeShootPointerIdRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const onLaunchRef = useRef(onLaunch);
  const remainingBallsRef = useRef(remainingBalls);

  useEffect(() => {
    onLaunchRef.current = onLaunch;
  }, [onLaunch]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
  }, [remainingBalls]);

  // Release held shoot state cleanly if browser window loses focus
  useEffect(() => {
    const handleBlur = () => {
      activeShootPointerIdRef.current = null;
      setHoldingMainShoot(false);
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, []);

  // Preload all 10 goddess portraits for instant zero-flicker switching
  useEffect(() => {
    preloadRosterPortraits(FIVE_GODDESSES);
  }, []);

  // Intercept global Back / Escape to close inline dock modal cleanly before leaving gameplay
  useEffect(() => {
    if (!onRegisterBackInterceptor) return;
    if (dockModal !== null) {
      onRegisterBackInterceptor(() => {
        setDockModal(null);
        return true;
      });
    } else {
      onRegisterBackInterceptor(null);
    }
    return () => onRegisterBackInterceptor(null);
  }, [dockModal, onRegisterBackInterceptor]);

  const isSettlingRound =
    roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING' || roundState === 'RESULT';
  const effectivePaused = paused || dockModal !== null;
  const shootDisabled = effectivePaused || controlsLocked || isSettlingRound;

  // Press-and-hold firing on the giant circular SHOOT button (stable cadence via remainingBallsRef)
  useEffect(() => {
    if (!holdingMainShoot || shootDisabled || remainingBallsRef.current <= 0) {
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      return;
    }

    onLaunchRef.current();
    const delayMs = activeSkill.id === 'rapid_storm' ? 120 : 220;
    holdTimerRef.current = window.setInterval(() => {
      if (remainingBallsRef.current <= 0) {
        setHoldingMainShoot(false);
        return;
      }
      onLaunchRef.current();
    }, delayMs);

    return () => {
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, [holdingMainShoot, shootDisabled, activeSkill.id]);

  // Unlocked goddesses for < / > arrow navigation
  const unlockedGoddesses = FIVE_GODDESSES.filter((g) => {
    const req = config.characterUnlockOverrides[g.id] ?? g.unlockPoints;
    return req === 0 || unlockedCharacterIds.includes(g.id) || totalPoints >= req;
  });

  const handleCycleCharacter = (direction: -1 | 1) => {
    if (unlockedGoddesses.length <= 1) return;
    const idx = unlockedGoddesses.findIndex((g) => g.id === character.id);
    const nextIdx =
      (idx + direction + unlockedGoddesses.length) % unlockedGoddesses.length;
    onQuickSelectCharacter(unlockedGoddesses[nextIdx].id);
  };

  const displayTotalScore = totalPoints + liveSessionScore;
  const anySpecialRunning = arcade.activeShootMode !== null;

  const statusColorClass =
    arcade.systemStatus === 'Bonus Active'
      ? 'text-amber-300'
      : arcade.systemStatus === 'Running'
        ? 'text-emerald-300'
        : arcade.systemStatus === 'Bonus Expired'
          ? 'text-rose-300'
          : arcade.systemStatus === 'Completed'
            ? 'text-sky-300'
            : arcade.systemStatus === 'Paused'
              ? 'text-zinc-400'
              : 'text-pink-200';

  const statusThaiLabel: Record<typeof arcade.systemStatus, string> = {
    Ready: 'พร้อมยิง',
    Running: 'กำลังยิง',
    Paused: 'หยุดชั่วคราว',
    Completed: 'ครบจำนวนแล้ว',
    'Bonus Active': 'ตัวคูณอัตโนมัติทำงาน',
    'Bonus Expired': 'สิ้นสุดช่วงตัวคูณ',
  };

  return (
    <div
      className={`mx-auto flex w-full max-w-[1620px] flex-1 flex-col overscroll-y-contain px-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-5 lg:px-6 ${
        audioSettings.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* ====================================================================
          TOP ARCADE BANNER — 100% Thai Display Typography
         ================================================================== */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-400/30 bg-[#120824] px-3.5 py-2.5 shadow-xl sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <SakuraMark className="h-7 w-7 shrink-0 text-pink-400" />
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-wide text-cyan-300">
              ตู้ปาจิงโกะเทพธิดาญี่ปุ่น
            </div>
            <h1
              className="font-plaque neon-text-flow truncate text-lg font-normal leading-tight tracking-wide sm:text-2xl"
              style={{
                backgroundImage: 'linear-gradient(90deg, #fde68a, #f9a8d4, #67e8f9, #fde68a)',
                filter: 'drop-shadow(0 0 8px rgba(244,114,182,0.4))',
              }}
            >
              ห้าเทพธิดา ปาจิงโกะ
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
          <div className="text-left sm:text-right">
            <div className="text-xs font-bold text-zinc-100 sm:text-sm">
              ยิงสนุก ตัวคูณปรับอัตโนมัติสูงสุด{' '}
              <span className="font-plaque text-base font-normal text-amber-300 sm:text-lg">
                ×4
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-300 sm:justify-end sm:gap-2">
              <span className="font-semibold" style={{ color: lockedCabinet.accentColor }}>
                ตู้หมายเลข {lockedCabinet.id} · {lockedCabinet.thaiName}
              </span>
              <span aria-hidden="true" className="text-zinc-500">·</span>
              <span className="font-bold text-amber-300">เกจฟีเวอร์ {Math.max(1, feverGauge)}%</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCabinetView((v) => (v === 'front' ? 'side' : 'front'))}
              className={`inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                cabinetView === 'side'
                  ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-white/8 text-zinc-100 hover:bg-white/14'
              }`}
            >
              <Box className="h-4 w-4 text-cyan-300" />
              {cabinetView === 'side' ? 'มุมเอียง 3 มิติ' : 'หน้าตรง'}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 transition-transform hover:bg-white/14 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {muted ? <VolumeX className="h-5 w-5 text-rose-400" /> : <Volume2 className="h-5 w-5 text-cyan-300" />}
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================================
          RESPONSIVE ARCADE GRID:
          - Mobile (360-767px): 1-col (Cabinet first -> Controls below)
          - Tablet (768-1279px): Centered Cabinet full width + Balanced 2-col Panels
          - Desktop (1280px+): Balanced 3-col (Left 3 · Center Cabinet 6 · Right 3)
         ================================================================== */}
      <div className="grid flex-1 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* ======================== LEFT COLUMN ======================== */}
        <aside className="order-2 flex min-w-0 flex-col gap-3.5 md:col-span-1 xl:order-1 xl:col-span-3">
          {/* 1. เลือกตัวละคร (Character Selector Card with < > & 10 Thumbnails) */}
          <section className="ng-arcade-panel overflow-hidden rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-100">
                <Crown className="h-4 w-4 text-amber-300" />
                เลือกตัวละคร
              </h2>
              <span className="truncate text-xs font-bold text-cyan-300">
                {character.name} · {character.element}
              </span>
            </div>

            {/* Large Selected Portrait with < / > Navigation Arrows */}
            <div className="relative aspect-[4/4.3] max-h-[250px] w-full overflow-hidden rounded-xl border border-purple-300/35 bg-[#0a0515]">
              <img
                src={character.imagePath}
                alt={character.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top transition-transform duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/88 via-black/45 to-transparent"
              />

              <button
                type="button"
                onClick={() => handleCycleCharacter(-1)}
                aria-label="ตัวละครก่อนหน้า"
                className="absolute bottom-2.5 left-2.5 z-10 flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-purple-300/60 bg-[#1a0b33]/92 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleCycleCharacter(1)}
                aria-label="ตัวละครถัดไป"
                className="absolute bottom-2.5 right-2.5 z-10 flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-purple-300/60 bg-[#1a0b33]/92 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="pointer-events-none absolute inset-x-14 bottom-2.5 text-center">
                <div className="truncate text-sm font-extrabold text-white">{character.name}</div>
                <div className="truncate text-xs text-cyan-200">{character.element}</div>
              </div>
            </div>

            {/* 10 Goddess Thumbnail Selector Strip (2 rows x 5 columns) */}
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {FIVE_GODDESSES.map((g) => {
                const isSelected = g.id === character.id;
                const req = config.characterUnlockOverrides[g.id] ?? g.unlockPoints;
                const isUnlocked =
                  req === 0 || unlockedCharacterIds.includes(g.id) || totalPoints >= req;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={!isUnlocked}
                    title={
                      isUnlocked
                        ? `${g.name} · ${g.title}`
                        : `${g.name} · ปลดล็อกที่ ${req.toLocaleString()} แต้ม`
                    }
                    onClick={() => onQuickSelectCharacter(g.id)}
                    className={`group relative aspect-[3/3.6] overflow-hidden rounded-lg border-2 transition-all ${
                      isSelected
                        ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                        : isUnlocked
                          ? 'cursor-pointer border-white/15 hover:border-pink-300/70'
                          : 'cursor-not-allowed border-white/10 opacity-45'
                    }`}
                  >
                    <img
                      src={g.imagePath}
                      alt={g.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                    {!isUnlocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-amber-200">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {isSelected && (
                      <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-300 text-zinc-950">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. โหมดการยิงพิเศษ (4 Special Shooting Modes — Custom, Interval, Auto, Bonus) */}
          <section className="ng-arcade-panel rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-100">
                <Target className="h-4 w-4 text-amber-300" />
                โหมดการยิงพิเศษ
              </h2>
              {anySpecialRunning && (
                <button
                  type="button"
                  onClick={() => arcade.stopAllShooting('หยุดโหมดการยิงพิเศษแล้ว')}
                  className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-rose-400/60 bg-rose-500/25 px-3 py-1 text-xs font-bold text-rose-100 hover:bg-rose-500/40 active:scale-95 whitespace-nowrap"
                >
                  <Square className="h-3 w-3 fill-current" />
                  หยุด
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {/* MODE A: CUSTOM SHOOT (1–10 shots, default 3) */}
              <div
                className={`rounded-xl border p-2.5 transition-colors ${
                  arcade.activeShootMode === 'custom'
                    ? 'border-amber-300 bg-amber-500/18'
                    : 'border-amber-400/35 bg-gradient-to-r from-amber-500/12 via-amber-500/6 to-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={shootDisabled}
                    onClick={() =>
                      arcade.activeShootMode === 'custom'
                        ? arcade.stopAllShooting('หยุดยิงกำหนดจำนวนแล้ว')
                        : arcade.startCustomShoot()
                    }
                    className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer touch-manipulation items-center gap-2 text-left active:scale-[0.98] disabled:opacity-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-300/50 bg-amber-400/20 text-amber-200">
                      <Target className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-amber-100">
                        ยิงทีละ {arcade.customShotCount} กำหนดได้
                      </div>
                      <div className="text-[11px] text-amber-200/85">
                        {arcade.activeShootMode === 'custom'
                          ? `กำลังยิง ${arcade.customShotsFired}/${arcade.customShotsTarget} ครั้ง`
                          : '1-10 ครั้ง · กดเพื่อยิง'}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label="ลดจำนวนยิง"
                      onClick={() => arcade.setCustomShotCount(arcade.customShotCount - 1)}
                      className="flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-amber-300/35 bg-black/45 text-amber-200 hover:bg-amber-400/20 active:scale-95"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="font-mono-num w-6 text-center text-sm font-black text-white">
                      {arcade.customShotCount}
                    </span>
                    <button
                      type="button"
                      aria-label="เพิ่มจำนวนยิง"
                      onClick={() => arcade.setCustomShotCount(arcade.customShotCount + 1)}
                      className="flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-amber-300/35 bg-black/45 text-amber-200 hover:bg-amber-400/20 active:scale-95"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* MODE B: INTERVAL SHOOT (1–10s default 3s, 1–10 rounds default 3) */}
              <div
                className={`rounded-xl border p-2.5 transition-colors ${
                  arcade.activeShootMode === 'interval'
                    ? 'border-cyan-300 bg-cyan-500/18'
                    : 'border-cyan-400/35 bg-gradient-to-r from-cyan-500/12 via-cyan-500/6 to-transparent'
                }`}
              >
                <button
                  type="button"
                  disabled={shootDisabled}
                  onClick={() =>
                    arcade.activeShootMode === 'interval'
                      ? arcade.stopAllShooting('หยุดยิงตามช่วงเวลาแล้ว')
                      : arcade.startIntervalShoot()
                  }
                  className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 text-left active:scale-[0.98] disabled:opacity-50"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-300/50 bg-cyan-400/20 text-cyan-200">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-cyan-100">
                        ยิงทุก {arcade.intervalSeconds} วินาที ({arcade.intervalRounds} ครั้ง)
                      </div>
                      <div className="text-[11px] text-cyan-200/85">
                        {arcade.activeShootMode === 'interval'
                          ? `รอบ ${arcade.intervalCurrentRound}/${arcade.intervalRounds} · ถัดไป ${arcade.intervalCountdownSec} วิ`
                          : 'ตั้งค่า 1-10 วิ / 1-10 รอบ'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-cyan-300" />
                </button>

                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-black/35 px-2 py-1">
                    <span className="text-[11px] text-zinc-300">ทุก(วิ)</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="ลดวินาที"
                        onClick={() => arcade.setIntervalSeconds(arcade.intervalSeconds - 1)}
                        className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-white/10 text-sm font-bold text-cyan-200 hover:bg-white/20 active:scale-95"
                      >
                        -
                      </button>
                      <span className="font-mono-num w-5 text-center font-bold text-white">
                        {arcade.intervalSeconds}
                      </span>
                      <button
                        type="button"
                        aria-label="เพิ่มวินาที"
                        onClick={() => arcade.setIntervalSeconds(arcade.intervalSeconds + 1)}
                        className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-white/10 text-sm font-bold text-cyan-200 hover:bg-white/20 active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-black/35 px-2 py-1">
                    <span className="text-[11px] text-zinc-300">รอบ</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="ลดจำนวนรอบ"
                        onClick={() => arcade.setIntervalRounds(arcade.intervalRounds - 1)}
                        className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-white/10 text-sm font-bold text-cyan-200 hover:bg-white/20 active:scale-95"
                      >
                        -
                      </button>
                      <span className="font-mono-num w-5 text-center font-bold text-white">
                        {arcade.intervalRounds}
                      </span>
                      <button
                        type="button"
                        aria-label="เพิ่มจำนวนรอบ"
                        onClick={() => arcade.setIntervalRounds(arcade.intervalRounds + 1)}
                        className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-white/10 text-sm font-bold text-cyan-200 hover:bg-white/20 active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* MODE C: AUTO SHOOT (Continuous with selectable speed + START/STOP) */}
              <div
                className={`rounded-xl border p-2.5 transition-colors ${
                  arcade.activeShootMode === 'auto'
                    ? 'border-emerald-300 bg-emerald-500/20'
                    : 'border-emerald-400/35 bg-gradient-to-r from-emerald-500/12 via-emerald-500/6 to-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={shootDisabled}
                    onClick={arcade.toggleAutoShoot}
                    className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer touch-manipulation items-center gap-2 text-left active:scale-[0.98] disabled:opacity-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-300/50 bg-emerald-400/20 text-emerald-200">
                      <Zap className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-emerald-100">
                        ยิงต่อเนื่องอัตโนมัติ
                      </div>
                      <div className="text-[11px] text-emerald-200/85">
                        {arcade.activeShootMode === 'auto'
                          ? `กำลังทำงาน · ${AUTO_SPEED_CONFIG[arcade.autoSpeed].label}`
                          : 'เลือกความเร็วได้ · เริ่ม/หยุด'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={shootDisabled}
                    onClick={arcade.toggleAutoShoot}
                    className={`min-h-[44px] min-w-[56px] cursor-pointer touch-manipulation rounded-xl px-3 py-1.5 text-xs font-black transition-transform active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-45 ${
                      arcade.activeShootMode === 'auto'
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
                    }`}
                  >
                    {arcade.activeShootMode === 'auto' ? 'หยุด' : 'เริ่ม'}
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-4 gap-1.5 border-t border-white/10 pt-2">
                  {SPEED_ORDER.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => arcade.setAutoSpeed(spd)}
                      className={`min-h-[40px] cursor-pointer touch-manipulation rounded-lg text-[11px] font-bold transition-transform active:scale-95 ${
                        arcade.autoSpeed === spd
                          ? 'bg-emerald-400 text-zinc-950'
                          : 'bg-black/40 text-zinc-200 hover:bg-white/12'
                      }`}
                    >
                      {AUTO_SPEED_CONFIG[spd].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. ตัวคูณโบนัสอัตโนมัติ (×2 / ×3 / ×4 ปรับอัตโนมัติเท่านั้น) */}
          <section className="ng-arcade-panel rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                <Crown className="h-4 w-4 text-amber-300" />
                ตัวคูณอัตโนมัติ
              </h2>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                ปรับอัตโนมัติ: ×{arcade.activeMultiplier}
              </span>
            </div>

            <div
              key={`left-mult-${arcade.multiplierPulseKey}`}
              className="animate-multiplier-smooth grid grid-cols-3 gap-2"
            >
              {([
                {
                  val: 2 as const,
                  activeClass:
                    'border-amber-300 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.35)]',
                  idleClass: 'border-amber-400/25 bg-amber-500/8 text-amber-300/65',
                },
                {
                  val: 3 as const,
                  activeClass:
                    'border-sky-300 bg-sky-500/25 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.38)]',
                  idleClass: 'border-sky-400/25 bg-sky-500/8 text-sky-300/65',
                },
                {
                  val: 4 as const,
                  activeClass:
                    'border-fuchsia-300 bg-fuchsia-500/30 text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,0.42)]',
                  idleClass: 'border-fuchsia-400/25 bg-fuchsia-500/8 text-fuchsia-300/65',
                },
              ]).map((item) => {
                const isActive = arcade.activeMultiplier === item.val;
                return (
                  <div
                    key={item.val}
                    className={`flex flex-col items-center justify-center rounded-xl border-2 py-2.5 transition-all duration-300 ${
                      isActive ? `${item.activeClass} scale-[1.03]` : item.idleClass
                    }`}
                  >
                    <span className="font-plaque text-2xl font-normal leading-none">
                      ×{item.val}
                    </span>
                    <span className="mt-1 text-[10px] font-bold">
                      {isActive ? 'ทำงานอยู่' : item.val === 2 ? 'คอมโบ/พร' : item.val === 3 ? 'ฟีเวอร์' : 'สูงสุด'}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-center text-[10px] text-zinc-400">
              ตัวคูณจะเพิ่มและลดเองอัตโนมัติตามคอมโบ ระยะทาง และโหมดฟีเวอร์
            </p>
          </section>
        </aside>

        {/* ======================== CENTER COLUMN (SOLID 3D CABINET) ======================== */}
        <main className="order-1 flex min-w-0 flex-col md:col-span-2 xl:order-2 xl:col-span-6">
          {/* Mobile / Tablet Compact Digital LED Scoreboard & Quick +1 Coin Strip */}
          <div className="mb-2.5 rounded-2xl border border-amber-400/35 bg-[#0c0618] p-2.5 shadow-lg xl:hidden">
            <div className="grid grid-cols-3 gap-2">
              <DigitalLedReadout
                value={displayTotalScore}
                label="คะแนนรวม"
                color="gold"
                size="sm"
                minDigits={6}
              />
              <DigitalLedReadout
                value={liveSessionScore}
                label="รอบนี้"
                color="pink"
                size="sm"
                minDigits={5}
              />
              <DigitalLedReadout
                value={remainingBalls}
                label="ลูกเหล็ก"
                color={remainingBalls > 0 ? 'cyan' : 'rose'}
                size="sm"
                minDigits={3}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-200">
                <span className="font-mono-num text-amber-300">
                  {coinsInserted} เหรียญ
                </span>
                <span className="text-zinc-600">·</span>
                <span className="text-cyan-300">คูณ ×{arcade.activeMultiplier}</span>
                {arcade.bonusActive && (
                  <>
                    <span className="text-zinc-600">·</span>
                    <span className="font-mono-num text-amber-300">
                      {arcade.bonusTimeFormatted}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={effectivePaused || isSettlingRound}
                onClick={() => onInsertCoins(1)}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-amber-300/75 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-3.5 py-2 text-xs font-black text-zinc-950 shadow-md transition-transform active:scale-95 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Coins className="h-4 w-4" />
                +1 เหรียญ
              </button>
            </div>
          </div>

          <div className="pachinko-stage-perspective">
            <div
              className={`pachinko-cabinet-3d flex flex-col ${
                cabinetView === 'side' ? 'pachinko-cabinet-3d-side' : 'pachinko-cabinet-3d-front'
              }`}
            >
              <PachinkoBoard
                ref={boardRef}
                cabinetId={lockedCabinetId}
                roundState={roundState}
                ledgerSnapshot={ledgerSnapshot}
                character={character}
                activeSkillId={activeSkill.id as CabinetSkillId}
                activeNeonTitle={activeNeonTitle}
                neonPalette={activeNeonPalette}
                gameMode={gameMode}
                activeMultiplier={arcade.activeMultiplier}
                multiplierPulseKey={arcade.multiplierPulseKey}
                distanceMeters={arcade.distanceMeters}
                targetDistanceMeters={arcade.targetDistanceMeters}
                distanceProgressPct={arcade.distanceProgressPct}
                bonusActive={arcade.bonusActive}
                bonusExpired={arcade.bonusExpired}
                bonusTimeFormatted={arcade.bonusTimeFormatted}
                bonusCharges={arcade.bonusCharges}
                cabinetView={cabinetView}
                reducedMotion={audioSettings.reducedMotion}
                reactionTick={reactionTick}
                lastHitGateType={lastHitGateType}
                combo={combo}
                feverGauge={feverGauge}
                paused={effectivePaused}
                lightingIntensity={lightingIntensity}
                windmillSpeed={windmillSpeed}
                stageDialogue={stageDialogue}
                onOpenTitlePicker={onOpenTitlePicker}
                onGateScored={onGateScored}
                onPinCollision={onPinCollision}
                onWindmillCollision={onWindmillCollision}
                onMechanicalCollision={onMechanicalCollision}
                onElectricArc={onElectricArc}
                onBallCollected={onBallCollected}
                onActiveBallCountChange={onActiveBallCountChange}
                onLedgerUpdated={onLedgerUpdated}
              />

              <RotaryLauncher
                character={character}
                cabinetView={cabinetView}
                power={launchPower}
                onPowerChange={onPowerChange}
                onLaunch={onLaunch}
                remainingBalls={remainingBalls}
                ballsLaunched={ballsLaunched}
                activeBalls={activeBalls}
                coinsInserted={coinsInserted}
                releaseCount={releaseCount}
                queuedReleaseBalls={queuedReleaseBalls}
                windmillSpeed={windmillSpeed}
                rapidFireActive={activeSkill.id === 'rapid_storm'}
                roundState={roundState}
                disabled={effectivePaused || controlsLocked}
                onInsertCoins={onInsertCoins}
                onReleaseCountChange={onReleaseCountChange}
                onReleaseBatch={onReleaseBatch}
                onStopReleaseBatch={onStopReleaseBatch}
                onWindmillSpeedChange={onWindmillSpeedChange}
                onFinishSession={onFinishSession}
              />
            </div>
          </div>
        </main>

        {/* ======================== RIGHT COLUMN ======================== */}
        <aside className="order-3 flex min-w-0 flex-col gap-3.5 md:col-span-1 xl:col-span-3">
          {/* 1. Japanese Hall Digital LED Scoreboard & Telemetry Card */}
          <section className="ng-arcade-panel-gold rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-amber-200">
                <Trophy className="h-4 w-4 text-amber-300" />
                แผงคะแนนดิจิตอล
              </div>
            </div>

            {/* Hero Total Score LED Counter */}
            <DigitalLedReadout
              value={displayTotalScore}
              label="คะแนนรวมสะสมทั้งหมด"
              sublabel="แต้ม"
              color="gold"
              size="xl"
              minDigits={7}
              align="center"
            />

            {/* Sub-LED Grid: Session Score & Coins Inserted */}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <DigitalLedReadout
                value={liveSessionScore}
                label="คะแนนรอบนี้"
                color="pink"
                size="md"
                minDigits={5}
              />
              <DigitalLedReadout
                value={coinsInserted}
                label="เหรียญที่ใช้"
                sublabel="เหรียญ"
                color="gold"
                size="md"
                minDigits={3}
              />
            </div>

            {/* Clock & Bonus Countdown LED Grid */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <DigitalLedReadout
                value={arcade.playElapsedFormatted}
                label="เวลาที่เล่น"
                color="cyan"
                size="sm"
                instant
              />
              <DigitalLedReadout
                value={
                  arcade.bonusActive
                    ? `${arcade.bonusTimeFormatted} ×${arcade.activeMultiplier}`
                    : arcade.bonusExpired
                      ? 'หมดเวลา'
                      : '00:00'
                }
                label="เวลาตัวคูณอัตโนมัติ"
                color={
                  arcade.bonusActive
                    ? 'gold'
                    : arcade.bonusExpired
                      ? 'rose'
                      : 'emerald'
                }
                size="sm"
                instant
              />
            </div>

            {/* Distance Progress Meter */}
            <div className="mt-3 border-t border-white/10 pt-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1 text-zinc-300">
                  <Timer className="h-3.5 w-3.5 text-fuchsia-300" />
                  ระยะความคืบหน้า
                </span>
                <span className="font-mono-num font-bold text-pink-200">
                  {arcade.distanceMeters} / {arcade.targetDistanceMeters} ม.
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${arcade.distanceProgressPct}%`,
                    background: 'linear-gradient(90deg, #38bdf8, #d946ef, #fbbf24)',
                  }}
                />
              </div>
            </div>

            {/* Super Fever Max Target Milestone Meter (Visible during Super Fever) */}
            {gameMode === 'super_fever' && (
              <div className="mt-2.5 border-t border-amber-400/25 pt-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-extrabold text-amber-300">
                    <Crown className="h-3.5 w-3.5 text-amber-300" />
                    เป้าสูงสุด ซูเปอร์ฟีเวอร์
                  </span>
                  <span className="font-mono-num font-black text-amber-200">
                    {superFeverMaxAchieved
                      ? 'ทะลุเป้าแล้ว!'
                      : `${superFeverRunScore.toLocaleString()} / ${superFeverMaxTarget.toLocaleString()}`}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#090513] ring-1 ring-amber-400/40">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((superFeverRunScore / Math.max(1, superFeverMaxTarget)) * 100))}%`,
                      background: superFeverMaxAchieved
                        ? 'linear-gradient(90deg, #fde047, #f472b6, #22d3ee)'
                        : 'linear-gradient(90deg, #f59e0b, #fde047)',
                    }}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 2. แจ้งเตือน (Live Notification & System State Card) */}
          <section className="ng-arcade-panel rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                <Volume2 className="h-4 w-4 text-fuchsia-300" />
                แจ้งเตือน
              </div>
              <span className={`text-[11px] font-bold ${statusColorClass}`}>
                {statusThaiLabel[arcade.systemStatus]}
              </span>
            </div>
            <p className="mt-2 min-h-[36px] text-xs leading-relaxed text-zinc-200">
              {arcade.notificationText}
            </p>
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-zinc-400">
              <span>
                คอมโบ: <strong className="font-mono-num text-pink-200">{combo}×</strong>
              </span>
              <span>
                ลูกคงเหลือ: <strong className="font-mono-num text-white">{remainingBalls}</strong>
              </span>
            </div>
          </section>

          {/* 3. GIANT CIRCULAR GLOWING PRIMARY SHOOT BUTTON ("ยิง") */}
          <div className="flex flex-col items-center justify-center py-1">
            {remainingBalls > 0 ? (
              <button
                type="button"
                disabled={shootDisabled}
                onPointerDown={(e) => {
                  if (shootDisabled || activeShootPointerIdRef.current !== null) return;
                  e.preventDefault();
                  activeShootPointerIdRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore if synthetic pointer
                  }
                  setHoldingMainShoot(true);
                }}
                onPointerUp={(e) => {
                  if (activeShootPointerIdRef.current !== e.pointerId) return;
                  activeShootPointerIdRef.current = null;
                  setHoldingMainShoot(false);
                }}
                onPointerCancel={(e) => {
                  if (activeShootPointerIdRef.current !== e.pointerId) return;
                  activeShootPointerIdRef.current = null;
                  setHoldingMainShoot(false);
                }}
                onLostPointerCapture={() => {
                  activeShootPointerIdRef.current = null;
                  setHoldingMainShoot(false);
                }}
                aria-label="ปุ่มยิงลูกเหล็ก กดหรือกดค้างเพื่อยิง"
                className={`ng-shoot-orb relative flex h-32 w-32 cursor-pointer touch-none flex-col items-center justify-center rounded-full border-4 border-pink-200/80 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-45 sm:h-36 sm:w-36 ${
                  holdingMainShoot ? 'ng-shoot-orb-pressed' : ''
                }`}
              >
                <span className="font-plaque text-4xl font-normal tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
                  ยิง
                </span>
                <span className="mt-0.5 text-[11px] font-bold tracking-wide text-pink-100">
                  {holdingMainShoot ? 'กำลังยิงต่อเนื่อง' : 'กดค้างเพื่อยิงรัว'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={shootDisabled}
                onClick={() => onInsertCoins(1)}
                className="flex h-32 w-32 cursor-pointer touch-manipulation flex-col items-center justify-center gap-1 rounded-full border-4 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-zinc-950 shadow-xl transition-transform active:scale-95 disabled:opacity-45 sm:h-36 sm:w-36"
              >
                <Coins className="h-7 w-7" />
                <span className="text-sm font-black">หยอดเหรียญ</span>
              </button>
            )}
          </div>

          {/* 4. ปุ่มพิเศษ (Quick Action Grid + Sound & Motion Toggles) */}
          <section className="ng-arcade-panel rounded-2xl p-3.5">
            <h2 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-zinc-100">
              <Star className="h-4 w-4 text-amber-300" />
              ปุ่มพิเศษ
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={shootDisabled}
                onClick={() => arcade.startCustomShoot(arcade.customShotCount)}
                className="flex min-h-[54px] cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/50 bg-gradient-to-b from-purple-600/40 to-fuchsia-900/50 px-2 py-2 text-center text-white transition-transform active:scale-95 hover:brightness-110 disabled:opacity-45"
              >
                <Zap className="mb-0.5 h-4 w-4 text-pink-200" />
                <span className="text-xs font-extrabold leading-tight">
                  ยิง {arcade.customShotCount} ครั้งทันที
                </span>
              </button>

              <button
                type="button"
                disabled={shootDisabled}
                onClick={() => arcade.startIntervalShoot(arcade.intervalSeconds, arcade.intervalRounds)}
                className="flex min-h-[54px] cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-emerald-400/50 bg-gradient-to-b from-emerald-600/40 to-teal-900/50 px-2 py-2 text-center text-white transition-transform active:scale-95 hover:brightness-110 disabled:opacity-45"
              >
                <Clock className="mb-0.5 h-4 w-4 text-emerald-200" />
                <span className="text-xs font-extrabold leading-tight">
                  ยิงทุก {arcade.intervalSeconds} วิ {arcade.intervalRounds} ครั้ง
                </span>
              </button>

              <button
                type="button"
                disabled={shootDisabled}
                onClick={() =>
                  anySpecialRunning
                    ? arcade.stopAllShooting('หยุดโหมดยิงพิเศษแล้ว')
                    : arcade.startAutoShoot()
                }
                className={`col-span-2 flex min-h-[48px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-45 ${
                  anySpecialRunning
                    ? 'border-rose-400/70 bg-rose-500/30 text-rose-100 hover:bg-rose-500/45'
                    : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
                }`}
              >
                {anySpecialRunning ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    หยุดยิงอัตโนมัติ
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" />
                    เปิดยิงต่อเนื่องอัตโนมัติ
                  </>
                )}
              </button>
            </div>

            {/* Clean Interactive Toggles (Sound, Reduce Motion) */}
            <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 text-xs">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/8 active:bg-white/12"
              >
                <span className="flex items-center gap-2 text-zinc-100">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      !muted
                        ? 'border-cyan-300 bg-cyan-500/30 text-cyan-100'
                        : 'border-white/25 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  เอฟเฟกต์เสียง
                </span>
                <span className={`text-xs font-bold ${muted ? 'text-rose-300' : 'text-cyan-300'}`}>
                  {muted ? 'ปิด' : 'เปิด'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateAudioSettings({
                    ...audioSettings,
                    reducedMotion: !audioSettings.reducedMotion,
                  })
                }
                className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/8 active:bg-white/12"
              >
                <span className="flex items-center gap-2 text-zinc-100">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      audioSettings.reducedMotion
                        ? 'border-cyan-300 bg-cyan-500/30 text-cyan-100'
                        : 'border-white/25 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  ลดการเคลื่อนไหวและสั่นไหว
                </span>
                <span className="text-xs font-bold text-cyan-300">
                  {audioSettings.reducedMotion ? 'เปิด' : 'ปิด'}
                </span>
              </button>
            </div>

            {/* Compact Theme / Skill / Neon Sign Row (>=44px touch targets) */}
            <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5">
              <button
                type="button"
                onClick={onCycleNeonPalette}
                className="flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2 text-xs font-bold text-zinc-100 hover:bg-white/14 active:scale-95 whitespace-nowrap"
              >
                <Palette className="h-3.5 w-3.5 text-pink-300" />
                ธีม
              </button>
              <button
                type="button"
                onClick={onOpenSkillPicker}
                className="flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2 text-xs font-bold text-cyan-200 hover:bg-white/14 active:scale-95 whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5 text-cyan-300" />
                สกิล (10)
              </button>
              <button
                type="button"
                onClick={onOpenTitlePicker}
                className="flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2 text-xs font-bold text-purple-200 hover:bg-white/14 active:scale-95 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                ป้าย (30)
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* ====================================================================
          BOTTOM ARCADE DOCK BAR (Mobile Vertical Icon+Label -> Desktop Inline)
         ================================================================== */}
      <nav
        aria-label="แถบเครื่องมือตู้ปาจิงโกะ"
        className="mt-4 grid grid-cols-5 overflow-hidden rounded-2xl border border-purple-400/30 bg-[#120824] shadow-xl"
      >
        {[
          {
            id: 'stats',
            label: 'สถิติ',
            icon: BarChart3,
            active: dockModal === 'stats',
            onClick: () => setDockModal('stats'),
          },
          {
            id: 'rewards',
            label: 'รางวัล',
            icon: Gift,
            active: dockModal === 'rewards',
            onClick: () => setDockModal('rewards'),
          },
          {
            id: 'ranking',
            label: 'อันดับ',
            icon: Trophy,
            active: false,
            onClick: () => onNavigate('ranking'),
          },
          {
            id: 'settings',
            label: 'ตั้งค่า',
            icon: Settings,
            active: dockModal === 'settings',
            onClick: () => setDockModal('settings'),
          },
          {
            id: 'home',
            label: 'หน้าหลัก',
            icon: Home,
            active: false,
            onClick: () => onNavigate('menu'),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex min-h-[54px] cursor-pointer touch-manipulation flex-col items-center justify-center gap-1 border-r border-white/10 px-1.5 py-2 text-[11px] font-bold transition-colors last:border-r-0 active:bg-white/12 sm:flex-row sm:gap-2 sm:px-2 sm:text-sm whitespace-nowrap ${
                item.active
                  ? 'bg-purple-500/25 text-white'
                  : 'text-zinc-200 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ====================================================================
          INLINE ARCADE MODALS (STATISTICS / REWARD PAYTABLE / SETTINGS)
         ================================================================== */}
      {dockModal !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
          onClick={() => setDockModal(null)}
        >
          <div
            className="animate-modal-enter max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-purple-400/35 bg-[#120824] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h2 className="font-display text-base font-extrabold text-zinc-100 sm:text-lg">
                {dockModal === 'stats'
                  ? 'สถิติการเล่น & ข้อมูลตู้กลไกประจำรอบ'
                  : dockModal === 'rewards'
                    ? 'ตารางรางวัล ตัวคูณโบนัส & ช่องรับท้ายตู้'
                    : 'ตั้งค่าระบบเสียง แสง และฉากหลัง 3 มิติ'}
              </h2>
              <button
                type="button"
                onClick={() => setDockModal(null)}
                aria-label="ปิดหน้าต่าง"
                className="flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 hover:bg-white/15 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {dockModal === 'stats' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'ยิงทั้งหมด', value: `${ballsLaunched} ลูก`, color: 'text-white' },
                    {
                      label: 'เข้าช่องครบ',
                      value: `${ledgerSnapshot?.settledBallCount ?? 0} ลูก`,
                      color: 'text-sky-300',
                    },
                    { label: 'คอมโบสูงสุด', value: `${maxCombo}×`, color: 'text-amber-300' },
                    {
                      label: 'ระยะสะสม',
                      value: `${arcade.distanceMeters} ม.`,
                      color: 'text-pink-300',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-white/10 bg-black/40 p-3 text-center"
                    >
                      <div className="text-[11px] text-zinc-400">{stat.label}</div>
                      <div className={`font-mono-num mt-1 text-lg font-black ${stat.color}`}>
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Locked Random Cabinet Details */}
                <div className="rounded-xl border border-white/12 bg-black/35 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold" style={{ color: lockedCabinet.accentColor }}>
                      <Cog className="h-4 w-4" />
                      ตู้กลไกหมายเลข {lockedCabinet.id} · {lockedCabinet.thaiName}
                    </span>
                    <span className="text-zinc-400">
                      สถิติสูงสุด: {bestScore.toLocaleString()} แต้ม
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-300">
                    {lockedCabinet.subtitle} (กลไก{' '}
                    {lockedCabinet.mechanisms.length} ชิ้น · ราง {lockedCabinet.staticRails.length} เส้น ·
                    กู้คืนลูกค้างปลอดภัย {ledgerSnapshot?.totalRecoveryEvents ?? 0} ครั้ง)
                  </p>
                  <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-xs text-zinc-300">
                    <span>สกิลตู้ที่ใช้งาน: #{activeSkill.index} {activeSkill.name}</span>
                    <button
                      type="button"
                      onClick={onQuickCycleSkill}
                      className="cursor-pointer rounded-md border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-white/15"
                    >
                      สลับสกิลถัดไป
                    </button>
                  </div>
                </div>

                {/* Recent Verified Gate Hits */}
                <div>
                  <h3 className="text-xs font-bold text-zinc-300">
                    ประวัติการเข้าช่องรางวัลล่าสุด ({recentEvents.length} ครั้ง)
                  </h3>
                  {recentEvents.length === 0 ? (
                    <p className="mt-2 text-xs text-zinc-400">
                      ยังไม่มีประวัติการเข้าช่องรางวัลในรอบนี้
                    </p>
                  ) : (
                    <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {recentEvents.slice(0, 12).map((ev) => (
                        <div
                          key={`${ev.ballId}-${ev.timestamp}`}
                          className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-1.5 text-xs"
                        >
                          <span className="text-zinc-200">
                            {ev.gateLabel} <span className="text-zinc-500">· ลูก #{ev.ballId}</span>
                          </span>
                          <span className="font-mono-num font-bold text-amber-300">
                            +{ev.awardedPoints.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {dockModal === 'rewards' && (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-white/10 bg-black/35 p-4">
                  <h3 className="text-xs font-bold text-pink-200">ตารางคะแนนช่องรางวัลหลัก</h3>
                  <div className="mt-2.5 space-y-2 text-xs">
                    {[
                      { label: 'ช่องซูเปอร์ (โทริอิบน)', pts: config.scores.super, color: '#fbbf24' },
                      { label: 'ช่องฟีเวอร์ (กลางตู้)', pts: config.scores.fever, color: '#38bdf8' },
                      { label: 'ช่องโบนัส (ปีกขวา)', pts: config.scores.bonus, color: '#d946ef' },
                      {
                        label: `ช่องเทพธิดา ${character.name} (ปีกซ้าย)`,
                        pts: config.scores.character,
                        color: character.primaryColor,
                      },
                      { label: 'ช่องเริ่มต้น (ซ้าย/ขวา)', pts: config.scores.normal, color: '#e4e4e7' },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between border-b border-white/6 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <span className="text-zinc-200">{row.label}</span>
                        <span className="font-mono-num font-bold" style={{ color: row.color }}>
                          +{row.pts.toLocaleString()} แต้ม
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/35 p-4">
                  <h3 className="text-xs font-bold text-sky-200">
                    ช่องรับลูกเหล็กสุดท้ายของตู้หมายเลข {lockedCabinet.id} ({lockedCabinet.thaiName})
                  </h3>
                  <div className="mt-2.5 space-y-2 text-xs">
                    {lockedCabinet.collectionChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between border-b border-white/6 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <span className="text-zinc-200">{ch.label}</span>
                        <span className="font-mono-num font-bold" style={{ color: ch.color }}>
                          {ch.points > 0 ? `+${ch.points} แต้ม` : 'เก็บลูกเหล็ก'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 p-3.5 text-xs text-zinc-200">
                  <div className="font-bold text-amber-200">ระบบตัวคูณอัตโนมัติ ×2 / ×3 / ×4 และเกจฟีเวอร์ 100%</div>
                  <p className="mt-1 leading-relaxed text-zinc-300">
                    เกมจำลองเพื่อความบันเทิง 100% · ตัวคูณจะปรับขึ้นอัตโนมัติตามคอมโบ ระยะทาง และโหมดฟีเวอร์
                    เมื่อเกจฟีเวอร์สะสมจาก 1% จนเต็ม 100% จะเปิดมินิเกมฟีเวอร์ให้เล่น 1 ครั้งโดยหยุดลูกเหล็กบนกระดานชั่วคราวแล้วกลับมานับเกจใหม่ที่ 1%
                  </p>
                </div>
              </div>
            )}

            {dockModal === 'settings' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { key: 'musicVolume' as const, label: 'ดนตรีประกอบ' },
                    { key: 'sfxVolume' as const, label: 'เสียงลูกเหล็กและกลไก' },
                    { key: 'voiceVolume' as const, label: 'เสียงพากย์เทพธิดา' },
                    { key: 'ambientVolume' as const, label: 'บรรยากาศฉากหลัง' },
                  ].map((slider) => (
                    <label
                      key={slider.key}
                      className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-black/35 p-3 text-xs text-zinc-200"
                    >
                      <div className="flex items-center justify-between">
                        <span>{slider.label}</span>
                        <span className="font-mono-num font-bold text-pink-200">
                          {Math.round(audioSettings[slider.key] * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={audioSettings[slider.key]}
                        onChange={(e) =>
                          onUpdateAudioSettings({
                            ...audioSettings,
                            [slider.key]: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-pink-500"
                      />
                    </label>
                  ))}
                </div>

                <div className="rounded-xl border border-white/10 bg-black/35 p-3.5">
                  <div className="mb-2 text-xs font-bold text-zinc-200">ฉากหลังมีชีวิต 3 มิติ</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {WORLD_ORDER.map((wid) => {
                      const meta = WORLD_METADATA[wid];
                      const selected = activeWorld === wid;
                      return (
                        <button
                          key={wid}
                          type="button"
                          onClick={() => onSelectWorld(wid)}
                          className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            selected
                              ? 'border-pink-300 bg-pink-500/25 text-white'
                              : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {meta.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDockModal(null);
                      onNavigate('settings');
                    }}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/8 px-4 py-2 text-xs font-bold text-zinc-100 hover:bg-white/15"
                  >
                    เปิดหน้าตั้งค่าเต็มรูปแบบ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockModal(null)}
                    className="cursor-pointer rounded-xl bg-fuchsia-500 px-4 py-2 text-xs font-bold text-white hover:bg-fuchsia-400"
                  >
                    เสร็จสิ้น
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

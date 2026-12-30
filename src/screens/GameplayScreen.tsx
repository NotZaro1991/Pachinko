import { useEffect, useState, type RefObject } from 'react';
import {
  BarChart3,
  Cog,
  Crown,
  Gift,
  Home,
  Layers,
  Lock,
  Settings,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CharacterQuoteCard } from '../components/CharacterQuoteCard';
import { DigitalLedReadout } from '../components/DigitalScoreBoard';
import { FiveGoddessHudStrip } from '../components/fever/FiveGoddessHudStrip';
import {
  PachinkoBoard,
  type PachinkoBoardHandle,
} from '../components/PachinkoBoard';
import { RightControlPanel } from '../components/RightControlPanel';
import { RotaryLauncher } from '../components/RotaryLauncher';
import type { FeverMachineSnapshot } from '../game/fever/types';
import type { NovelArchiveLine } from '../data/novelArchive';
import {
  CABINET_SKILL_MAP,
  type CabinetSkillDef,
  type CabinetSkillId,
  type NeonPaletteDef,
  type NeonTitleDef,
} from '../data/cabinetCustomization';
import type { CabinetSkinDef } from '../data/cabinetSkins';
import { CABINET_CONFIGURATIONS, CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import { getCabinetMechanicSummary } from '../game/cabinets/cabinetManager';
import type {
  BonusSystemSnapshot,
  CabinetId,
  RoundLedgerSnapshot,
  RoundSessionRecord,
  RoundState,
} from '../game/cabinets/types';
import type { BonusRewardEvent } from '../game/systems/bonusSystem';
import type { ObstacleCollisionEvent } from '../game/systems/obstacleSystem';
import { WORLD_METADATA, WORLD_ORDER } from '../game/EnvironmentRenderer';
import { soundEngine } from '../game/SoundEngine';
import type { ArcadeSystemsController } from '../hooks/useArcadeSystems';
import type {
  AudioSettings,
  EnvironmentWorldId,
  GameConfig,
  GameMode,
  GateType,
  GoddessCharacter,
  PhysicsGateEvent,
  QualityPreset,
  ScreenId,
} from '../types/game';

interface GameplayScreenProps {
  boardRef: RefObject<PachinkoBoardHandle | null>;
  arcade: ArcadeSystemsController;
  lockedCabinetId: CabinetId;
  discoveredCabinets: CabinetId[];
  roundState: RoundState;
  ledgerSnapshot: RoundLedgerSnapshot | null;
  character: GoddessCharacter;
  activeWorld: EnvironmentWorldId;
  activeSkill: CabinetSkillDef;
  activeNeonTitle: NeonTitleDef;
  activeNeonPalette: NeonPaletteDef;
  activeSkin: CabinetSkinDef;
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
  reactionTick: number;
  lastHitGateType: GateType | null;
  lightingIntensity: number;
  onSelectWorld: (world: EnvironmentWorldId) => void;
  onOpenBackgroundSelector?: () => void;
  onUpdateAudioSettings: (next: AudioSettings) => void;
  onOpenTitlePicker: () => void;
  onOpenSkillPicker: () => void;
  onOpenSkinGallery: () => void;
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
  roundSession: RoundSessionRecord;
  bonusSnapshot: BonusSystemSnapshot | null;
  announcements: string[];
  onNovelLineChanged?: (line: NovelArchiveLine) => void;
  onObstacleScored: (event: ObstacleCollisionEvent & { awardedPoints: number }) => void;
  onSpinnerScored: (payload: { label: string; points: number; intensity: number }) => void;
  onBonusEvent: (event: BonusRewardEvent) => void;
  onBonusSnapshotUpdated: (snapshot: BonusSystemSnapshot) => void;
  onFinishSession: () => void;
  fiveGoddessFeverSnapshot: FeverMachineSnapshot;
  pendingFeverMinigame?: boolean;
  onToggleMute: () => void;
  onNavigate: (screen: ScreenId) => void;
}

type DockModalType = 'stats' | 'rewards' | 'settings' | 'cabinets' | null;

function SakuraMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.2c1.4 0 2.6 1.7 2.8 4.1 2.2-1.1 4.2-.8 4.8.6.6 1.3-.4 3.2-2.5 4.4 2.1 1.1 3.1 2.9 2.5 4.3-.6 1.4-2.6 1.7-4.8.6-.2 2.4-1.4 4.1-2.8 4.1s-2.6-1.7-2.8-4.1c-2.2 1.1-4.2.8-4.8-.6-.6-1.4.4-3.2 2.5-4.3-2.1-1.2-3.1-3.1-2.5-4.4.6-1.4 2.6-1.7 4.8-.6.2-2.4 1.4-4.1 2.8-4.1zm0 7.6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z" />
    </svg>
  );
}

export function GameplayScreen({
  boardRef,
  arcade,
  lockedCabinetId,
  discoveredCabinets,
  roundState,
  ledgerSnapshot,
  character,
  activeWorld,
  activeSkill,
  activeNeonTitle,
  activeNeonPalette,
  activeSkin,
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
  reactionTick,
  lastHitGateType,
  lightingIntensity,
  onSelectWorld,
  onOpenBackgroundSelector,
  onUpdateAudioSettings,
  onOpenTitlePicker,
  onOpenSkillPicker,
  onOpenSkinGallery,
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
  roundSession,
  bonusSnapshot,
  announcements,
  onNovelLineChanged,
  onObstacleScored,
  onSpinnerScored,
  onBonusEvent,
  onBonusSnapshotUpdated,
  onFinishSession,
  fiveGoddessFeverSnapshot,
  pendingFeverMinigame = false,
  onToggleMute,
  onNavigate,
}: GameplayScreenProps) {
  const lockedCabinet = CABINET_CONFIG_MAP[lockedCabinetId] ?? CABINET_CONFIG_MAP[1];
  const [dockModal, setDockModal] = useState<DockModalType>(null);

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

  const effectivePaused = paused || dockModal !== null;

  const displayTotalScore = totalPoints + liveSessionScore;

  const isBeatingBestLive = bestScore > 0 && liveSessionScore > bestScore;
  const bestScoreProgressPct =
    bestScore > 0 ? Math.min(100, Math.round((liveSessionScore / bestScore) * 100)) : 0;

  return (
    <div
      className={`mx-auto flex w-full max-w-[1760px] flex-1 flex-col overscroll-y-contain px-2.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 lg:px-5 ${
        audioSettings.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* ====================================================================
          TOP ARCADE BANNER — Compact on Mobile so Cabinet sits higher above the fold
         ================================================================== */}
      <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl border border-purple-400/30 bg-[#120824] px-3 py-1.5 shadow-xl sm:mb-3 sm:flex-wrap sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <SakuraMark className="h-6 w-6 shrink-0 text-pink-400 sm:h-7 sm:w-7" />
          <div className="min-w-0">
            <div className="hidden text-xs font-bold tracking-wide text-cyan-300 sm:block">
              ตู้ปาจิงโกะเทพธิดาญี่ปุ่น
            </div>
            <h1
              className="font-plaque neon-text-flow truncate text-base font-normal leading-tight tracking-wide sm:text-2xl"
              style={{
                backgroundImage: 'linear-gradient(90deg, #fde68a, #f9a8d4, #67e8f9, #fde68a)',
                filter: 'drop-shadow(0 0 8px rgba(244,114,182,0.4))',
              }}
            >
              ห้าเทพธิดา ปาจิงโกะ
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-xs font-bold text-zinc-100 sm:text-sm">
              ยิงสนุก ตัวคูณปรับอัตโนมัติสูงสุด{' '}
              <span className="font-plaque text-base font-normal text-amber-300 sm:text-lg">
                ×4
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-zinc-300">
              <span className="font-semibold" style={{ color: lockedCabinet.accentColor }}>
                รอบที่ {roundSession.roundNumber} · ตู้ {String(lockedCabinet.id).padStart(2, '0')} · {lockedCabinet.englishName}
              </span>
              <span aria-hidden="true" className="text-zinc-500">·</span>
              <span className="font-bold text-amber-300">เกจฟีเวอร์ {Math.max(1, feverGauge)}%</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenSkinGallery}
              aria-label="เปลี่ยนสกินตู้ปาจิงโกะ"
              className="inline-flex h-10 cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-amber-300/60 bg-gradient-to-r from-amber-500/20 via-fuchsia-500/18 to-cyan-500/20 px-2.5 text-[11px] font-extrabold tracking-wide text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.2)] transition-all hover:border-amber-200 hover:brightness-110 active:scale-95 whitespace-nowrap sm:h-11 sm:px-3.5 sm:text-xs"
            >
              <Layers className="h-4 w-4 shrink-0 text-amber-300" />
              <span>CHANGE SKIN</span>
              <span className="hidden font-mono-num text-[10.5px] text-cyan-200 sm:inline">
                · {activeSkin.code}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 transition-transform hover:bg-white/14 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:h-11 sm:w-11"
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
          - Desktop (1280px+): Wide Center Cabinet + Balanced Side Panels
         ================================================================== */}
      <div className="grid flex-1 grid-cols-1 items-start gap-3.5 md:grid-cols-2 xl:grid-cols-[260px_minmax(0,1fr)_310px] 2xl:grid-cols-[280px_minmax(0,1fr)_330px]">
        {/* ======================== LEFT COLUMN ======================== */}
        <aside className="order-3 flex min-w-0 flex-col gap-3.5 md:col-span-1 xl:order-1">
          {/* 1. ภาพเทพธิดาที่เลือก (ล็อกระหว่างเล่น) + ชื่อ + คำหยอกล้อแบบสุ่มจากทุกหมวด */}
          <CharacterQuoteCard
            character={character}
            advanceSignal={roundSession.roundNumber + fiveGoddessFeverSnapshot.unlockedCount}
            paused={effectivePaused}
            onSpeakLine={(g, text) => {
              soundEngine.ensureContext();
              soundEngine.speakCharacterLine(g, text);
            }}
            onLineChanged={onNovelLineChanged}
          />

          {/* 2. FIVE GODDESS ENERGY · หลอดพลังงาน 5 เทพธิดา */}
          <FiveGoddessHudStrip snapshot={fiveGoddessFeverSnapshot} />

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

        {/* ======================== CENTER COLUMN (ENLARGED FLUSH CABINET) ======================== */}
        <main className="order-1 flex min-w-0 flex-col md:col-span-2 xl:order-2 xl:col-span-1">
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
            <div className="mt-2 flex items-center justify-between gap-2 text-xs font-semibold text-zinc-200">
              <div className="flex flex-wrap items-center gap-2">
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
              <span className="font-mono-num text-[11px] text-zinc-400">
                คอมโบ {combo}×
              </span>
            </div>

            {/* Slim Live Personal Best / Cabinet Discovery Goal Strip */}
            <button
              type="button"
              onClick={() => setDockModal('rewards')}
              className="mt-2 block w-full cursor-pointer touch-manipulation rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-left transition-colors hover:border-amber-300/40"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="flex min-w-0 items-center gap-1 font-bold text-amber-200">
                  <Trophy className="h-3 w-3 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {isBeatingBestLive
                      ? 'ทำลายสถิติสูงสุดใหม่แล้ว!'
                      : bestScore > 0
                        ? `สถิติสูงสุด ${bestScore.toLocaleString()} แต้ม`
                        : 'สะสมแต้มและค้นพบตู้กลไกทั้ง 10 แบบ'}
                  </span>
                </span>
                <span className="font-mono-num shrink-0 font-bold text-cyan-300">
                  ตู้ {discoveredCabinets.length}/10
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      bestScore > 0
                        ? bestScoreProgressPct
                        : Math.round((discoveredCabinets.length / 10) * 100)
                    }%`,
                    background: 'linear-gradient(90deg, #fbbf24, #22d3ee)',
                  }}
                />
              </div>
            </button>
          </div>

          <div className="flex flex-col">
            <PachinkoBoard
              ref={boardRef}
              cabinetId={lockedCabinetId}
              discoveredCabinetCount={discoveredCabinets.length}
              roundState={roundState}
              ledgerSnapshot={ledgerSnapshot}
              character={character}
              activeSkillId={activeSkill.id as CabinetSkillId}
              activeSkill={activeSkill}
              activeNeonTitle={activeNeonTitle}
              neonPalette={activeNeonPalette}
              activeSkin={activeSkin}
              pendingFeverMinigame={pendingFeverMinigame}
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
              reducedMotion={audioSettings.reducedMotion}
              qualityPreset={audioSettings.qualityPreset ?? 'auto'}
              reactionTick={reactionTick}
              lastHitGateType={lastHitGateType}
              combo={combo}
              feverGauge={feverGauge}
              feverTier={fiveGoddessFeverSnapshot.tier}
              feverCycleCount={fiveGoddessFeverSnapshot.cycleCount}
              paused={effectivePaused}
              lightingIntensity={lightingIntensity}
              windmillSpeed={windmillSpeed}
              stageDialogue={stageDialogue}
              onOpenTitlePicker={onOpenTitlePicker}
              onOpenCabinetInfo={() => setDockModal('cabinets')}
              onOpenSkillPicker={onOpenSkillPicker}
              onGateScored={onGateScored}
              onPinCollision={onPinCollision}
              onWindmillCollision={onWindmillCollision}
              onMechanicalCollision={onMechanicalCollision}
              onElectricArc={onElectricArc}
              onBallCollected={onBallCollected}
              onActiveBallCountChange={onActiveBallCountChange}
              onLedgerUpdated={onLedgerUpdated}
              roundNumber={roundSession.roundNumber}
              roundSeed={roundSession.seed}
              bonusSnapshot={bonusSnapshot}
              announcements={announcements}
              onObstacleScored={onObstacleScored}
              onSpinnerScored={onSpinnerScored}
              onBonusEvent={onBonusEvent}
              onBonusSnapshotUpdated={onBonusSnapshotUpdated}
            />

            {/* Bottom Cabinet: Dedicated Simulated Arcade Coin Slot ONLY */}
            <RotaryLauncher
              remainingBalls={remainingBalls}
              coinsInserted={coinsInserted}
              roundState={roundState}
              disabled={effectivePaused || controlsLocked}
              onInsertCoins={onInsertCoins}
            />
          </div>
        </main>

        {/* ======================== RIGHT COLUMN ======================== */}
        <aside className="order-2 flex min-w-0 flex-col gap-3.5 md:col-span-1 xl:order-3">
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

            {/* Live Personal Best & Cabinet Progress Bar (Desktop Scoreboard) */}
            <button
              type="button"
              onClick={() => setDockModal('rewards')}
              className="mt-2.5 block w-full cursor-pointer rounded-xl border border-white/10 bg-black/35 px-2.5 py-2 text-left transition-colors hover:border-amber-300/45"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex min-w-0 items-center gap-1 font-bold text-amber-200">
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {isBeatingBestLive
                      ? 'ทำลายสถิติสูงสุดใหม่แล้ว!'
                      : `สถิติสูงสุด ${bestScore.toLocaleString()} แต้ม`}
                  </span>
                </span>
                <span className="font-mono-num shrink-0 font-bold text-cyan-300">
                  ตู้ {discoveredCabinets.length}/10
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      bestScore > 0
                        ? bestScoreProgressPct
                        : Math.round((discoveredCabinets.length / 10) * 100)
                    }%`,
                    background: 'linear-gradient(90deg, #fbbf24, #22d3ee)',
                  }}
                />
              </div>
            </button>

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

          {/* 2. Unified Neon Cyber Arcade Right Control Panel (All Shooting, Power, Batch, Windmill, Special, Toggles & End-Round Controls) */}
          <RightControlPanel
            arcade={arcade}
            power={launchPower}
            onPowerChange={onPowerChange}
            onLaunch={onLaunch}
            remainingBalls={remainingBalls}
            ballsLaunched={ballsLaunched}
            activeBalls={activeBalls}
            releaseCount={releaseCount}
            queuedReleaseBalls={queuedReleaseBalls}
            windmillSpeed={windmillSpeed}
            rapidFireActive={activeSkill.id === 'rapid_storm'}
            roundState={roundState}
            disabled={effectivePaused || controlsLocked}
            muted={muted}
            reducedMotion={audioSettings.reducedMotion}
            onReleaseCountChange={onReleaseCountChange}
            onReleaseBatch={onReleaseBatch}
            onStopReleaseBatch={onStopReleaseBatch}
            onWindmillSpeedChange={onWindmillSpeedChange}
            onToggleMute={onToggleMute}
            onToggleReducedMotion={() =>
              onUpdateAudioSettings({
                ...audioSettings,
                reducedMotion: !audioSettings.reducedMotion,
              })
            }
            activeSkin={activeSkin}
            onOpenSkinGallery={onOpenSkinGallery}
            onCycleNeonPalette={onCycleNeonPalette}
            onOpenSkillPicker={onOpenSkillPicker}
            onOpenTitlePicker={onOpenTitlePicker}
            onFinishSession={onFinishSession}
          />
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
                    ? 'รางวัล ความคืบหน้าปลดล็อก & ช่องรับท้ายตู้'
                    : dockModal === 'cabinets'
                      ? `ตู้กลไก 10 แบบ (ค้นพบแล้ว ${discoveredCabinets.length}/10 ตู้)`
                      : 'ตั้งค่าระบบเสียง แสง และฉากหลัง'}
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
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-xs text-zinc-300">
                    <span>
                      สกิลประจำตู้: <strong style={{ color: activeSkill.accentColor }}>{activeSkill.name}</strong> ({activeSkill.effectSummary})
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/6 px-2 py-0.5 text-[10.5px] font-bold text-zinc-300">
                      <Lock className="h-3 w-3 text-amber-300" />
                      ล็อกตามตู้ (เปลี่ยนระหว่างเล่นไม่ได้)
                    </span>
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

            {dockModal === 'cabinets' && (
              <div className="mt-4 space-y-4">
                {/* Active Locked Cabinet Spotlight */}
                <div
                  className="rounded-xl border-2 bg-black/45 p-4"
                  style={{ borderColor: `${lockedCabinet.accentColor}75` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-black"
                        style={{
                          borderColor: lockedCabinet.accentColor,
                          backgroundColor: `${lockedCabinet.accentColor}20`,
                          color: lockedCabinet.accentColor,
                        }}
                      >
                        {String(lockedCabinet.id).padStart(2, '0')}
                      </span>
                      <div>
                        <div
                          className="text-sm font-black"
                          style={{ color: lockedCabinet.accentColor }}
                        >
                          ตู้ {String(lockedCabinet.id).padStart(2, '0')} · {lockedCabinet.englishName} ({lockedCabinet.thaiName})
                        </div>
                        <div className="text-[11px] text-zinc-300">
                          {lockedCabinet.subtitle} · รอบที่ {roundSession.roundNumber} (#{roundSession.seed})
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                      <Lock className="h-3 w-3" />
                      ตู้และสกิลประจำรอบนี้
                    </span>
                  </div>

                  {/* Cabinet Motto & Origin Lore */}
                  <div className="mt-3 space-y-1.5 rounded-xl border border-white/10 bg-[#100820] p-3">
                    <div className="text-xs font-bold italic text-amber-200">
                      “{lockedCabinet.cabinetMotto}”
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-zinc-200">
                      <strong className="text-cyan-300">ที่มาของตู้:</strong> {lockedCabinet.originStory}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/8 px-2 py-0.5 font-bold" style={{ color: activeSkill.accentColor }}>
                        <Zap className="h-3 w-3" />
                        สกิลฝังตู้: {activeSkill.name}
                      </span>
                      <span className="text-zinc-300">{activeSkill.effectSummary}</span>
                    </div>
                  </div>

                  <div className="mt-2.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-100">
                    {(() => {
                      const spec = getCabinetMechanicSummary(lockedCabinet.id);
                      return (
                        <>
                          <strong className="text-amber-300">ภารกิจประจำตู้:</strong>{' '}
                          {lockedCabinet.bonusConfig.mission.title} (รางวัล +{lockedCabinet.bonusConfig.mission.rewardPoints.toLocaleString()} แต้ม) · ใบพัด {spec.spinners} · กลไก {spec.slidingMechanisms} · กันชน {spec.bumpers} · เป้า {spec.targets} · ราง {spec.ramps} · ฟลิปเปอร์ {spec.flippers}
                        </>
                      );
                    })()}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {lockedCabinet.spinners.map((sp) => (
                      <span
                        key={sp.id}
                        className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-100"
                      >
                        🌀 {sp.label}
                      </span>
                    ))}
                    {lockedCabinet.mechanisms.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-lg border border-white/12 bg-white/6 px-2 py-1 text-[11px] font-semibold text-zinc-200"
                      >
                        ⚙️ {m.label}
                      </span>
                    ))}
                    {lockedCabinet.magneticFields.length > 0 && (
                      <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2 py-1 text-[11px] font-bold text-cyan-200">
                        สนามแม่เหล็ก {lockedCabinet.magneticFields.length} จุด
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2.5 sm:grid-cols-3">
                    {lockedCabinet.collectionChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between rounded-lg bg-black/45 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate text-zinc-200">{ch.label}</span>
                        <span className="font-mono-num font-black" style={{ color: ch.color }}>
                          {ch.points > 0 ? `+${ch.points}` : 'รับลูก'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 10-Cabinet Discovery Collection Grid with Origin Stories, Mottos, and Locked Bound Skills */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-zinc-100">
                      ตู้กลไก 10 แบบ (ค้นพบแล้ว {discoveredCabinets.length}/10 ตู้)
                    </span>
                    <span className="font-mono-num font-black text-amber-300">
                      {discoveredCabinets.length} / 10 ตู้
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {CABINET_CONFIGURATIONS.map((cab) => {
                      const discovered = discoveredCabinets.includes(cab.id);
                      const isCurrent = cab.id === lockedCabinet.id;
                      const boundSkill = CABINET_SKILL_MAP[cab.boundSkillId];
                      const spec = getCabinetMechanicSummary(cab.id);
                      return (
                        <div
                          key={cab.id}
                          className={`rounded-xl border p-3 transition-colors ${
                            isCurrent
                              ? 'bg-white/10'
                              : discovered
                                ? 'border-white/15 bg-black/45'
                                : 'border-white/8 bg-black/25 opacity-75'
                          }`}
                          style={isCurrent ? { borderColor: cab.accentColor } : undefined}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="truncate text-xs font-extrabold"
                              style={{ color: discovered ? cab.accentColor : '#d4d4d8' }}
                            >
                              {String(cab.id).padStart(2, '0')} · {cab.englishName} ({cab.thaiName})
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                isCurrent
                                  ? 'bg-emerald-500/20 text-emerald-200'
                                  : discovered
                                    ? 'bg-white/10 text-zinc-200'
                                    : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {isCurrent ? 'กำลังเล่น' : discovered ? 'ค้นพบแล้ว' : 'ยังไม่พบ'}
                            </span>
                          </div>

                          <div className="mt-1 text-[11px] italic text-amber-200/90">
                            “{cab.cabinetMotto}”
                          </div>

                          <p className="mt-1 text-[10.5px] leading-relaxed text-zinc-300">
                            <strong className="text-zinc-200">ที่มา:</strong> {cab.originStory}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-1.5 text-[10px]">
                            <span
                              className="inline-flex items-center gap-1 font-bold"
                              style={{ color: boundSkill.accentColor }}
                            >
                              <Zap className="h-3 w-3 shrink-0" />
                              สกิลฝังตู้: {boundSkill.name}
                            </span>
                            <span className="text-zinc-400">
                              ใบพัด {spec.spinners} · กลไก {spec.slidingMechanisms} · กันชน {spec.bumpers} · เป้า {spec.targets}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {dockModal === 'rewards' && (
              <div className="mt-4 space-y-4">
                {/* Active Selected Character Summary (NO other characters shown during gameplay) */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-black/40 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={character.imagePath}
                      alt={character.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover object-top"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-amber-200">
                        เทพธิดาประจำรอบนี้: {character.name}
                      </div>
                      <div className="truncate text-[11px] text-zinc-300">
                        {character.sanctuaryName} · ตู้ที่ค้นพบ {discoveredCabinets.length}/10
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDockModal('cabinets')}
                    className="shrink-0 cursor-pointer rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    ดูคอลเลกชันตู้ {discoveredCabinets.length}/10
                  </button>
                </div>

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
                  <div className="mb-2 text-xs font-bold text-zinc-200">
                    คุณภาพกราฟิกและเฟรมเรต (Auto Quality)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([
                      { id: 'auto', label: 'AUTO' },
                      { id: 'high', label: 'HIGH' },
                      { id: 'medium', label: 'MED' },
                      { id: 'low', label: 'LOW' },
                    ] as Array<{ id: QualityPreset; label: string }>).map((opt) => {
                      const active = (audioSettings.qualityPreset ?? 'auto') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateAudioSettings({ ...audioSettings, qualityPreset: opt.id })
                          }
                          className={`min-h-[38px] cursor-pointer touch-manipulation rounded-lg border px-2 py-1.5 text-xs font-extrabold transition-colors active:scale-95 ${
                            active
                              ? 'border-cyan-300 bg-cyan-500/25 text-white'
                              : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/35 p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-zinc-200">ฉากหลังมีชีวิต 3 มิติ</div>
                    {onOpenBackgroundSelector && (
                      <button
                        type="button"
                        onClick={() => {
                          setDockModal(null);
                          onOpenBackgroundSelector();
                        }}
                        className="cursor-pointer rounded-lg border border-sky-400/45 bg-sky-500/20 px-2.5 py-1 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/30"
                      >
                        พรีวิวฉาก 3 มิติเต็มจอ
                      </button>
                    )}
                  </div>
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

                <div className="flex flex-wrap justify-end gap-2">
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

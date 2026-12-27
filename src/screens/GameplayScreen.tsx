import { useEffect, useState, type RefObject } from 'react';
import {
  Box,
  Check,
  Cog,
  Lock,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CabinetNeonSign } from '../components/CabinetNeonSign';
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
import type {
  AudioSettings,
  CharacterId,
  EnvironmentWorldId,
  GameConfig,
  GameMode,
  GateType,
  GoddessCharacter,
  PhysicsGateEvent,
} from '../types/game';
import { preloadRosterPortraits } from '../utils/imagePreloader';

interface GameplayScreenProps {
  boardRef: RefObject<PachinkoBoardHandle | null>;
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
  modeTimeLeft: number;
  bestScore: number;
  totalPoints: number;
  combo: number;
  maxCombo: number;
  feverGauge: number;
  remainingBalls: number;
  ballsLaunched: number;
  activeBalls: number;
  coinsInserted: number;
  ballsPerCoin: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  windmillSpeed: number;
  launchPower: number;
  stageDialogue: string;
  recentEvents: PhysicsGateEvent[];
  paused: boolean;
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
  onInsertCoin: () => void;
  onBallsPerCoinChange: (count: number) => void;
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
  onRefillTray: () => void;
  onFinishSession: () => void;
  onToggleMute: () => void;
}

export function GameplayScreen({
  boardRef,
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
  modeTimeLeft,
  bestScore,
  totalPoints,
  combo,
  maxCombo,
  feverGauge,
  remainingBalls,
  ballsLaunched,
  activeBalls,
  coinsInserted,
  ballsPerCoin,
  releaseCount,
  queuedReleaseBalls,
  windmillSpeed,
  launchPower,
  stageDialogue,
  recentEvents,
  paused,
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
  onInsertCoin,
  onBallsPerCoinChange,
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
  onRefillTray,
  onFinishSession,
  onToggleMute,
}: GameplayScreenProps) {
  const lockedCabinet = CABINET_CONFIG_MAP[lockedCabinetId] ?? CABINET_CONFIG_MAP[1];
  const settledBalls = ledgerSnapshot?.settledBallCount ?? 0;
  const launchedLedgerBalls = ledgerSnapshot?.launchedCount ?? ballsLaunched;
  const activeLedgerBalls = ledgerSnapshot?.activeBallCount ?? activeBalls;
  const [cabinetView, setCabinetView] = useState<CabinetViewMode>('front');
  const [characterDrawerOpen, setCharacterDrawerOpen] = useState(false);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [portraitReacting, setPortraitReacting] = useState(false);

  // Warm all 10 goddess portraits for instant quick-switcher open
  useEffect(() => {
    preloadRosterPortraits(FIVE_GODDESSES);
  }, []);

  useEffect(() => {
    if (reactionTick <= 0) return;
    setPortraitReacting(true);
    const t = window.setTimeout(() => setPortraitReacting(false), 480);
    return () => window.clearTimeout(t);
  }, [reactionTick]);

  const portraitImageSrc =
    gameMode === 'super_fever'
      ? character.poseImages?.secret_fever_halo || character.imagePath
      : gameMode === 'fever'
        ? character.poseImages?.midnight_erotic_aura || character.imagePath
        : gameMode === 'bonus_challenge'
          ? character.poseImages?.silk_glamour_zoom || character.imagePath
          : gameMode === 'character_chance'
            ? character.poseImages?.closeup_gaze || character.imagePath
            : character.imagePath;

  const portraitAnimClass = portraitReacting
    ? 'animate-goddess-reaction'
    : gameMode === 'super_fever'
      ? 'animate-goddess-ultimate'
      : gameMode === 'fever' || gameMode === 'bonus_challenge' || gameMode === 'character_chance'
        ? 'animate-goddess-special'
        : 'animate-goddess-idle';

  const modeLabel =
    gameMode === 'super_fever'
      ? `ซูเปอร์ฟีเวอร์ · ×3 (${modeTimeLeft} วิ)`
      : gameMode === 'fever'
        ? `โหมดฟีเวอร์ · ×2 (${modeTimeLeft} วิ)`
        : gameMode === 'bonus_challenge'
          ? 'โหมดโบนัสโคมทอง'
          : gameMode === 'character_chance'
            ? `โอกาสเทพธิดา · ×1.5 (${modeTimeLeft} วิ)`
            : 'โหมดปกติ';

  return (
    <div className="mx-auto w-full max-w-[1640px] overscroll-y-contain px-2.5 pb-10 pt-3 sm:px-5 lg:px-6">
      {/* Illuminated Multi-Color Neon Japanese Arcade Marquee Header */}
      <div
        className="relative mb-3 overflow-hidden rounded-2xl border bg-[#0c0618]/90 shadow-xl backdrop-blur-md"
        style={{
          borderColor: `${activeNeonPalette.primary}55`,
          boxShadow: `0 8px 34px rgba(0,0,0,0.65), 0 0 26px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.24)')}, inset 0 1px 0 rgba(255,255,255,0.16)`,
        }}
      >
        <div
          aria-hidden="true"
          className="animate-neon-sheen pointer-events-none absolute inset-y-0 left-0 w-36"
          style={{
            background: `linear-gradient(90deg, transparent, ${activeNeonPalette.primary}2c, rgba(255,255,255,0.2), transparent)`,
          }}
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#1a092c]/90 via-[#2a0c3d]/75 to-[#120822]/90 px-4 py-2">
          <div className="flex items-center gap-3">
            <span
              className="font-display neon-text-flow text-xs font-extrabold tracking-wider sm:text-sm"
              style={{
                backgroundImage: activeNeonPalette.textGradient,
                filter: `drop-shadow(0 0 10px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.65)')})`,
              }}
            >
              ห้าเทพธิดา ปาจิงโกะญี่ปุ่น — ตู้นีออนเรืองแสง
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
            <button
              type="button"
              onClick={() =>
                setCabinetView((v) => (v === 'front' ? 'side' : 'front'))
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                cabinetView === 'side'
                  ? 'border-cyan-300/80 bg-cyan-500/25 text-cyan-100 shadow-[0_0_14px_rgba(56,189,248,0.4)]'
                  : 'border-white/20 bg-white/8 text-zinc-100 hover:bg-white/15'
              }`}
            >
              <Box className="h-3.5 w-3.5 text-cyan-300" />
              {cabinetView === 'side' ? 'มุมมอง 2.5D ด้านข้าง' : 'มุมมองหน้าตรง'}
            </button>
            <button
              type="button"
              onClick={() => setCharacterDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-pink-400/50 bg-pink-500/20 px-2.5 py-1 text-[11px] font-semibold text-pink-100 transition-transform active:scale-95 hover:bg-pink-500/30 whitespace-nowrap shrink-0"
            >
              <Users className="h-3.5 w-3.5 text-pink-300" />
              เปลี่ยนเทพธิดา
            </button>
            <button
              type="button"
              onClick={onCycleNeonPalette}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold text-white transition-transform active:scale-95 whitespace-nowrap shrink-0"
              style={{
                borderColor: `${activeNeonPalette.primary}88`,
                background: `linear-gradient(135deg, ${activeNeonPalette.primary}30, ${activeNeonPalette.secondary}28)`,
                boxShadow: `0 0 12px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.32)')}`,
              }}
            >
              <Palette className="h-3.5 w-3.5" style={{ color: activeNeonPalette.primary }} />
              สีไฟ: {activeNeonPalette.name}
            </button>
            <div className="hidden lg:block">
              ฉากหลัง:{' '}
              <strong
                style={{
                  color: WORLD_METADATA[activeWorld].accentColor,
                  textShadow: `0 0 10px ${WORLD_METADATA[activeWorld].accentColor}88`,
                }}
              >
                {WORLD_METADATA[activeWorld].name}
              </strong>
            </div>
          </div>
        </div>

        {/* Live Arcade Telemetry Row (Locked Random Cabinet + Ball Journey Status — Zero Early Final Score) */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs sm:gap-5">
            <div className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: lockedCabinet.accentColor }} />
              <span className="text-zinc-400">ตู้สุ่มล็อกประจำรอบ:</span>
              <strong
                className="font-mono-num text-sm font-extrabold"
                style={{ color: lockedCabinet.accentColor }}
              >
                {lockedCabinet.code}
              </strong>
              <span className="hidden font-semibold text-white sm:inline">
                · {lockedCabinet.thaiName}
              </span>
            </div>
            <span aria-hidden="true" className="hidden text-zinc-700 sm:inline">
              |
            </span>
            <div>
              <span className="text-zinc-400">สถานะลูกเหล็ก</span>{' '}
              <strong className="font-mono-num ml-1 text-sm font-bold text-cyan-200">
                เข้าช่อง {settledBalls}/{launchedLedgerBalls}
              </strong>
              {activeLedgerBalls > 0 && (
                <span className="ml-1.5 text-[11px] font-semibold text-amber-300">
                  (เคลื่อนที่ {activeLedgerBalls})
                </span>
              )}
            </div>
            <span aria-hidden="true" className="hidden text-zinc-700 md:inline">
              |
            </span>
            <div className="hidden md:block">
              <span className="text-zinc-400">คะแนนรอบนี้</span>{' '}
              <strong className="ml-1 text-xs font-bold text-pink-200">
                {roundState === 'WAITING_FOR_BALLS'
                  ? 'รอลูกสุดท้ายเข้าช่องครบ...'
                  : roundState === 'SCORING'
                    ? 'กำลังสรุปคะแนนสุทธิ...'
                    : 'สรุปเมื่อจบลูกสุดท้าย'}
              </strong>
            </div>
            <span aria-hidden="true" className="hidden text-zinc-700 lg:inline">
              |
            </span>
            <div className="hidden lg:block">
              <span className="text-zinc-400">สถิติสูงสุด</span>{' '}
              <strong className="font-mono-num neon-glow-gold ml-1 text-sm font-bold text-amber-300">
                {bestScore.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="relative flex items-center gap-2">
            <span
              className="font-mono-num text-xs font-extrabold tracking-wide"
              style={{
                color:
                  gameMode === 'super_fever'
                    ? '#fbbf24'
                    : gameMode === 'fever'
                      ? '#00f0ff'
                      : gameMode === 'character_chance'
                        ? character.primaryColor
                        : activeNeonPalette.primary,
                textShadow: `0 0 12px ${
                  gameMode === 'super_fever'
                    ? 'rgba(251,191,36,0.9)'
                    : gameMode === 'fever'
                      ? 'rgba(0,240,255,0.9)'
                      : activeNeonPalette.glowRgba
                }`,
              }}
            >
              {modeLabel}
            </span>
            <button
              type="button"
              onClick={() => setAudioPopoverOpen((v) => !v)}
              aria-label="ปรับระดับเสียงด่วน"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                audioPopoverOpen
                  ? 'border-pink-400/70 bg-pink-500/25 text-pink-100'
                  : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Inline Quick Audio Mixer Strip (Expandable right inside header without leaving gameplay) */}
        {audioPopoverOpen && (
          <div className="relative z-20 border-t border-white/10 bg-[#0a0516]/95 px-4 py-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { key: 'musicVolume' as const, label: 'ดนตรีประกอบ' },
                { key: 'sfxVolume' as const, label: 'เอฟเฟกต์ลูกเหล็ก' },
                { key: 'voiceVolume' as const, label: 'เสียงพากย์เทพธิดา' },
                { key: 'ambientVolume' as const, label: 'บรรยากาศฉาก' },
              ].map((slider) => (
                <label key={slider.key} className="flex flex-col gap-1 text-[11px] text-zinc-300">
                  <div className="flex items-center justify-between">
                    <span>{slider.label}</span>
                    <span className="font-mono-num text-pink-200">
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
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px]">
                <span className="text-zinc-300">ลดการสั่นและแสงวาบ</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAudioSettings({
                      ...audioSettings,
                      reducedMotion: !audioSettings.reducedMotion,
                    })
                  }
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    audioSettings.reducedMotion
                      ? 'bg-emerald-400 text-zinc-950'
                      : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                  }`}
                >
                  {audioSettings.reducedMotion ? 'เปิดอยู่' : 'ปิด'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Responsive 3-Column Arcade Cabinet Layout (Full Chrome Japanese Pachinko Centerpiece) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        {/* Left Cabinet Wing: Active Goddess Portrait, Dialogue, Fever Gauge & Combo */}
        <aside className="order-2 flex flex-col gap-4 xl:order-1 xl:col-span-3">
          <div className="overflow-hidden rounded-2xl border border-pink-400/20 bg-[#0d0719]/88 backdrop-blur-md">
            <div className="relative aspect-[3/4] max-h-[320px] w-full overflow-hidden bg-zinc-900">
              <img
                src={portraitImageSrc}
                alt={character.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-top transition-transform duration-300 ${portraitAnimClass}`}
              />
              <button
                type="button"
                onClick={() => setCharacterDrawerOpen(true)}
                className="absolute right-2.5 top-2.5 z-10 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/25 bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md transition-colors hover:bg-pink-500/80"
              >
                <Users className="h-3 w-3" />
                เปลี่ยนตัว
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-4 pt-12">
                <div className="text-xs text-pink-200/90">
                  {character.element} · {character.japaneseName}
                </div>
                <div className="font-display text-xl font-bold text-white">{character.name}</div>
              </div>
            </div>
            <div className="p-4">
              <p className="text-xs leading-relaxed text-zinc-200">“{stageDialogue}”</p>
            </div>
          </div>

          {/* Fever Gauge & Combo Panel */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0719]/88 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">เกจพลังฟีเวอร์</span>
              <span className="font-mono-num font-bold text-pink-300">
                {Math.min(100, Math.round(feverGauge))}%
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, feverGauge)}%`,
                  background:
                    gameMode === 'super_fever'
                      ? 'linear-gradient(90deg, #fbbf24, #ff2e97, #38bdf8)'
                      : `linear-gradient(90deg, ${character.primaryColor}, #c084fc, ${character.secondaryColor})`,
                }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
              สะสมครบ 100% หรือยิงเข้าช่องฟีเวอร์ตรงกลางเพื่อเปิดโหมดฟีเวอร์ ×2 และยิงเข้าช่องซูเปอร์ระหว่างฟีเวอร์เพื่อเปิดซูเปอร์ฟีเวอร์ ×3!
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <div className="text-[11px] text-zinc-400">คอมโบปัจจุบัน</div>
                <div className="font-mono-num neon-glow-pink text-xl font-extrabold text-white">
                  {combo}×
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">คอมโบสูงสุด</div>
                <div className="font-mono-num neon-glow-gold text-xl font-extrabold text-amber-300">
                  {maxCombo}×
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Center: Glowing Neon Title Sign + Unified Chrome Japanese Pachinko Cabinet */}
        <main className="order-1 flex flex-col gap-3 xl:order-2 xl:col-span-6">
          <CabinetNeonSign
            neonTitle={activeNeonTitle}
            activeSkill={activeSkill}
            neonPalette={activeNeonPalette}
            onOpenTitlePicker={onOpenTitlePicker}
            onOpenSkillPicker={onOpenSkillPicker}
            onCycleNeonPalette={onCycleNeonPalette}
          />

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
                neonPalette={activeNeonPalette}
                gameMode={gameMode}
                cabinetView={cabinetView}
                reducedMotion={audioSettings.reducedMotion}
                reactionTick={reactionTick}
                lastHitGateType={lastHitGateType}
                combo={combo}
                feverGauge={feverGauge}
                paused={paused || characterDrawerOpen}
                lightingIntensity={lightingIntensity}
                windmillSpeed={windmillSpeed}
                stageDialogue={stageDialogue}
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
                ballsPerCoin={ballsPerCoin}
                releaseCount={releaseCount}
                queuedReleaseBalls={queuedReleaseBalls}
                windmillSpeed={windmillSpeed}
                rapidFireActive={activeSkill.id === 'rapid_storm'}
                roundState={roundState}
                disabled={paused || characterDrawerOpen}
                onInsertCoin={onInsertCoin}
                onBallsPerCoinChange={onBallsPerCoinChange}
                onReleaseCountChange={onReleaseCountChange}
                onReleaseBatch={onReleaseBatch}
                onStopReleaseBatch={onStopReleaseBatch}
                onWindmillSpeedChange={onWindmillSpeedChange}
                onRefillTray={onRefillTray}
                onFinishSession={onFinishSession}
              />
            </div>
          </div>
        </main>

        {/* Right Cabinet Wing: Locked Mechanical Cabinet Info, Skills, World Switcher, Paytables & Hit Log */}
        <aside className="order-3 flex flex-col gap-4 xl:col-span-3">
          {/* Locked Random Mechanical Cabinet Specification Card (Strictly Read-Only — Zero Manual Switching) */}
          <div
            className="rounded-2xl border bg-[#0d0719]/90 p-4 backdrop-blur-md"
            style={{
              borderColor: `${lockedCabinet.accentColor}55`,
              boxShadow: `0 0 22px ${lockedCabinet.accentColor}22`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: lockedCabinet.accentColor }}>
                <Cog className="h-3.5 w-3.5 animate-spin [animation-duration:8s]" />
                <span>{lockedCabinet.code} · ล็อกตลอดรอบ</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                <Lock className="h-3 w-3 text-amber-300" />
                สุ่มอัตโนมัติ 1–10
              </span>
            </div>
            <div className="mt-1.5 font-display text-base font-bold text-white">
              {lockedCabinet.thaiName}
            </div>
            <div className="text-[11px] font-medium text-zinc-300">
              {lockedCabinet.englishName} — {lockedCabinet.subtitle}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-black/45 p-2.5 text-center">
              <div>
                <div className="text-[10px] text-zinc-400">กลไกเคลื่อนที่</div>
                <div className="font-mono-num text-sm font-bold text-white">
                  {lockedCabinet.mechanisms.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-400">รางนำวิถี</div>
                <div className="font-mono-num text-sm font-bold text-cyan-300">
                  {lockedCabinet.staticRails.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-400">ช่องรับท้ายตู้</div>
                <div className="font-mono-num text-sm font-bold text-amber-300">
                  {lockedCabinet.collectionChannels.length}
                </div>
              </div>
            </div>

            {/* Bottom Final Collection Channels Paytable for this Locked Cabinet */}
            <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
              <div className="text-[11px] font-semibold text-zinc-300">
                ช่องรับลูกเหล็กสุดท้าย (คำนวณตอนจบรอบ)
              </div>
              {lockedCabinet.collectionChannels.map((ch) => {
                const count = ledgerSnapshot?.channelCounts[ch.id]?.count ?? 0;
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-zinc-300">
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: ch.color }}
                      />
                      {ch.label}
                    </span>
                    <span className="font-mono-num font-bold" style={{ color: ch.color }}>
                      {ch.points > 0 ? `+${ch.points}` : 'เก็บลูก'}
                      {count > 0 ? ` (${count})` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Cabinet Skill (10) & Neon Sign (30) Quick Control Card */}
          <div className="rounded-2xl border border-pink-400/25 bg-[#0d0719]/88 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold tracking-wider text-pink-200">
                สกิลตู้ (10 แบบ) & ป้ายนีออน (30 แบบ)
              </h2>
              <button
                type="button"
                onClick={onQuickCycleSkill}
                className="cursor-pointer rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-white/15 whitespace-nowrap shrink-0"
              >
                สลับสกิลถัดไป
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/45 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: activeSkill.accentColor }}>
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>#{activeSkill.index} {activeSkill.name}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                {activeSkill.effectSummary}
              </p>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenSkillPicker}
                className="flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5" />
                เลือกสกิล (10)
              </button>
              <button
                type="button"
                onClick={onOpenTitlePicker}
                className="flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-pink-400/35 bg-pink-500/15 px-3 py-1.5 text-xs font-bold text-pink-200 hover:bg-pink-500/25 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                ป้ายนีออน (30)
              </button>
            </div>
          </div>

          {/* Live World Stage Switcher */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0719]/88 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300">
                ฉากหลังมีชีวิต 3 มิติ
              </h2>
              <span
                className="text-[11px] font-medium"
                style={{ color: WORLD_METADATA[activeWorld].accentColor }}
              >
                {WORLD_METADATA[activeWorld].japaneseName}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
              {WORLD_ORDER.map((wid) => {
                const meta = WORLD_METADATA[wid];
                const isSelected = activeWorld === wid;
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => onSelectWorld(wid)}
                    className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors whitespace-nowrap truncate ${
                      isSelected
                        ? 'border-white/50 bg-white text-zinc-950 font-semibold'
                        : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {meta.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gate Paytable */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0719]/88 p-4 backdrop-blur-md">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300">
              ตารางคะแนนช่องรางวัล
            </h2>
            <div className="mt-3 space-y-2.5 text-sm">
              {[
                { label: 'ช่องซูเปอร์ (โทริอิบน)', pts: config.scores.super, color: '#fbbf24' },
                { label: 'ช่องฟีเวอร์ (กลางตู้)', pts: config.scores.fever, color: '#38bdf8' },
                { label: 'ช่องโบนัส (ปีกขวา)', pts: config.scores.bonus, color: '#c084fc' },
                {
                  label: 'ช่องเทพธิดา (ปีกซ้าย)',
                  pts: config.scores.character,
                  color: character.primaryColor,
                },
                { label: 'ช่องเริ่มต้น (ซ้าย/ขวา)', pts: config.scores.normal, color: '#e4e4e7' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-white/6 pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="text-xs text-zinc-300">{row.label}</span>
                  <span className="font-mono-num text-sm font-bold" style={{ color: row.color }}>
                    +{row.pts}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Gate Hits Log (Records events only — final total computed exclusively on round completion) */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0719]/88 p-4 backdrop-blur-md">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300">
              บันทึกการเข้าช่องรางวัล (รอสรุปท้ายรอบ)
            </h2>
            {recentEvents.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-400">
                หมุนคันโยกปรับแรงยิง แล้วกดค้างเพื่อยิง หรือกดปุ่มปล่อยลูกเหล็กต่อเนื่องลงสู่กระดาน
              </p>
            ) : (
              <div className="mt-3 max-h-[240px] space-y-2 overflow-y-auto pr-1">
                {recentEvents.slice(0, 10).map((ev) => (
                  <div
                    key={`${ev.ballId}-${ev.timestamp}`}
                    className="flex items-center justify-between border-b border-white/5 pb-1.5 text-xs"
                  >
                    <div className="truncate text-zinc-300">
                      <span className="font-semibold text-white">{ev.gateLabel}</span>{' '}
                      <span className="text-zinc-500">· ลูกที่ #{ev.ballId}</span>
                    </div>
                    <span className="font-mono-num text-[11px] font-semibold text-cyan-300">
                      บันทึกแล้ว
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Quick In-Game Character Switcher Modal (All 10 Goddesses, Zero Session Reset) */}
      {characterDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เลือกเปลี่ยนเทพธิดาประจำตู้"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setCharacterDrawerOpen(false)}
        >
          <div
            className="max-h-[86vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-pink-400/35 bg-[#0c0618]/98 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  เปลี่ยนเทพธิดาประจำตู้ (10 องค์)
                </h2>
                <p className="text-xs text-zinc-400">
                  สลับเทพธิดา ภาพบนจอ LCD แสงสี และเสียงพากย์ได้ทันทีโดยไม่รีเซ็ตคะแนนรอบนี้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCharacterDrawerOpen(false)}
                aria-label="ปิดหน้าต่างเปลี่ยนเทพธิดา"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {FIVE_GODDESSES.map((g) => {
                const isSelected = g.id === character.id;
                const requiredPoints = config.characterUnlockOverrides[g.id] ?? g.unlockPoints;
                const isUnlocked =
                  requiredPoints === 0 ||
                  unlockedCharacterIds.includes(g.id) ||
                  totalPoints >= requiredPoints;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      onQuickSelectCharacter(g.id);
                      setCharacterDrawerOpen(false);
                    }}
                    className={`group relative overflow-hidden rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-pink-400 ring-2 ring-pink-400/60'
                        : isUnlocked
                          ? 'cursor-pointer border-white/12 hover:border-white/40 hover:-translate-y-0.5'
                          : 'cursor-not-allowed border-white/8 opacity-50'
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                      <img
                        src={g.imagePath}
                        alt={g.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-2.5 pt-8">
                        <div className="text-[10px] font-semibold" style={{ color: g.primaryColor }}>
                          {g.element}
                        </div>
                        <div className="truncate text-sm font-bold text-white">{g.name}</div>
                        <div className="truncate text-[10px] text-zinc-300">{g.japaneseName}</div>
                      </div>
                      {isSelected && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-pink-500 text-white shadow-lg">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {!isUnlocked && (
                        <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 p-2 text-center text-[11px] font-bold text-amber-200">
                          <Lock className="mb-1 h-4 w-4" />
                          ปลดล็อกที่ {requiredPoints.toLocaleString()} แต้ม
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

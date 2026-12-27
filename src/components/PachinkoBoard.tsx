import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CabinetSkillId, NeonPaletteDef, NeonTitleDef } from '../data/cabinetCustomization';
import { CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import type { CabinetId, RoundLedgerSnapshot, RoundState } from '../game/cabinets/types';
import { CabinetTitlePlaque } from './CabinetTitlePlaque';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  PachinkoEngine,
} from '../game/PachinkoEngine';
import type { GameMode, GateType, GoddessCharacter } from '../types/game';
import { preloadCharacterArtworks } from '../utils/imagePreloader';

export type CabinetViewMode = 'front' | 'side';

export interface PachinkoBoardHandle {
  launchBall: (powerPercent: number) => boolean;
  resetBoard: () => void;
  loadCabinet: (cabinetId: CabinetId) => void;
  setAcceptingLaunches: (accepting: boolean) => void;
  setSafeParkingMode: (park: boolean) => void;
  getRoundLedgerSnapshot: () => RoundLedgerSnapshot | null;
  spawnScorePopup: (x: number, y: number, text: string, color: string) => void;
  triggerJackpotBurst: () => void;
  getFps: () => number;
}

interface PachinkoBoardProps {
  cabinetId: CabinetId;
  roundState: RoundState;
  ledgerSnapshot: RoundLedgerSnapshot | null;
  character: GoddessCharacter;
  activeSkillId: CabinetSkillId;
  activeNeonTitle: NeonTitleDef;
  neonPalette: NeonPaletteDef;
  onOpenTitlePicker?: () => void;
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
  cabinetView?: CabinetViewMode;
  reducedMotion?: boolean;
  reactionTick?: number;
  lastHitGateType?: GateType | null;
  combo: number;
  feverGauge: number;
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
      roundState,
      ledgerSnapshot,
      character,
      activeSkillId,
      activeNeonTitle,
      neonPalette,
      onOpenTitlePicker,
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
      cabinetView = 'front',
      reducedMotion = false,
      reactionTick = 0,
      lastHitGateType = null,
      combo,
      feverGauge,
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
    });
    const [imgError, setImgError] = useState(false);
    const [reacting, setReacting] = useState(false);
    const [shakeKind, setShakeKind] = useState<'none' | 'light' | 'heavy'>('none');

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
    ]);

    useEffect(() => {
      setImgError(false);
      void preloadCharacterArtworks(character);
    }, [character]);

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
        },
        cabinetId
      );
      engine.setCabinetSkill(activeSkillId);
      engine.setWindmillSpeedMultiplier(windmillSpeed);
      engine.setLightingIntensity(lightingIntensity);
      engine.setReducedMotion(reducedMotion);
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
      getRoundLedgerSnapshot: () => engineRef.current?.getRoundLedgerSnapshot() ?? null,
      spawnScorePopup: (x: number, y: number, text: string, color: string) =>
        engineRef.current?.spawnFloatingPopup(x, y, text, color),
      triggerJackpotBurst: () => engineRef.current?.triggerJackpotBurst(),
      getFps: () => engineRef.current?.getFps() ?? 60,
    }));

    const cabinetCfg = CABINET_CONFIG_MAP[cabinetId] ?? CABINET_CONFIG_MAP[1];
    const activeInPlayfield = ledgerSnapshot?.activeBallCount ?? 0;

    const internalGoddessSrc =
      gameMode === 'super_fever'
        ? character.poseImages?.secret_fever_halo || character.imagePath
        : gameMode === 'fever' || bonusActive
          ? character.poseImages?.midnight_erotic_aura || character.imagePath
          : gameMode === 'bonus_challenge'
            ? character.poseImages?.silk_glamour_zoom || character.imagePath
            : gameMode === 'character_chance'
              ? character.poseImages?.closeup_gaze || character.imagePath
              : character.imagePath;

    const goddessAnimClass = reacting
      ? 'animate-goddess-reaction'
      : gameMode === 'super_fever'
        ? 'animate-goddess-ultimate'
        : gameMode === 'fever' || bonusActive
          ? 'animate-goddess-special'
          : '';

    const shakeClass =
      shakeKind === 'heavy'
        ? 'animate-cabinet-shake-heavy'
        : shakeKind === 'light'
          ? 'animate-cabinet-shake-light'
          : '';

    const remainingToNextTarget = Math.max(0, targetDistanceMeters - distanceMeters);

    return (
      <div className={`relative mx-auto w-full max-w-[680px] select-none xl:max-w-[720px] ${shakeClass}`}>
        {/* 2.5D Molded Metallic Side-Housing Panel (Solid Opaque, revealed in Side-Angle View) */}
        <div
          aria-hidden="true"
          className={`pachinko-side-housing pointer-events-none absolute top-[24px] -right-[22px] bottom-0 hidden w-[26px] rounded-tr-[24px] border-y-2 border-r-2 border-purple-200/40 transition-all duration-500 sm:block ${
            cabinetView === 'side' ? 'translate-x-0 opacity-100' : '-translate-x-5 opacity-0'
          }`}
        >
          <div
            className="absolute inset-y-8 left-1/2 w-[4px] -translate-x-1/2 rounded-full"
            style={{
              backgroundImage: neonPalette.verticalGradient,
              boxShadow: `0 0 8px ${neonPalette.primary}`,
            }}
          />
        </div>

        {/* 100% SOLID OPAQUE 3D GLOSSY OBSIDIAN & DEEP-PURPLE PACHINKO CABINET HOUSING */}
        <div
          className="ng-cabinet-solid-shell relative overflow-hidden rounded-t-[26px] rounded-b-none p-[5px] sm:rounded-t-[34px] sm:p-[7px]"
          style={{
            boxShadow:
              bonusActive || gameMode === 'super_fever'
                ? '0 16px 46px rgba(0,0,0,0.9), 0 0 22px rgba(251,191,36,0.22), 0 0 32px rgba(217,70,239,0.18)'
                : `0 18px 48px rgba(0,0,0,0.9), 0 0 20px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.18)')}`,
          }}
        >
          {/* Solid Inner Deep-Purple & Obsidian Metallic Chassis */}
          <div className="relative overflow-hidden rounded-t-[21px] bg-[#0d0718] p-2 sm:rounded-t-[28px] sm:p-2.5">
            {/* Soft-Glow Left & Right Vertical Cabinet Edge LEDs (Gentle, Non-Glaring) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-8 left-0.5 w-[3px] rounded-full opacity-75"
              style={{
                background: 'linear-gradient(180deg, #f472b6, #a855f7, #38bdf8, #f472b6)',
                boxShadow: '0 0 8px rgba(217,70,239,0.42)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-8 right-0.5 w-[3px] rounded-full opacity-75"
              style={{
                background: 'linear-gradient(180deg, #38bdf8, #d946ef, #f472b6, #38bdf8)',
                boxShadow: '0 0 8px rgba(56,189,248,0.4)',
              }}
            />

            {/* TOP CABINET ORNAMENTAL TITLE PLAQUE (ป้ายฉายาพิเศษด้านบนตู้) */}
            <CabinetTitlePlaque
              titleDef={activeNeonTitle}
              neonPalette={neonPalette}
              characterName={character.name}
              cabinetName={cabinetCfg.thaiName}
              onClick={onOpenTitlePicker}
            />

            {/* UPPER INTERNAL MINI-SCREEN: Automatic Multiplier (×2 / ×3 / ×4) + Distance (Meters) */}
            <div className="ng-mini-screen mb-2 grid grid-cols-12 items-center gap-2 rounded-xl px-2.5 py-2 sm:px-3">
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

            {/* MAIN CABINET BODY: Left Slim Goddess Strip + Solid Full-Art Playfield + Right Slim Goddess Strip */}
            <div className="relative flex items-stretch gap-1.5 sm:gap-2">
              {/* LEFT SOLID SIDE-ART STRIP */}
              <div className="relative hidden w-[46px] shrink-0 overflow-hidden rounded-xl border border-fuchsia-400/35 bg-[#120822] sm:block md:w-[56px]">
                {!imgError && (
                  <img
                    src={character.poseImages?.dramatic_spotlight || character.imagePath}
                    alt={`ภาพข้างตู้ซ้าย ${character.name}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45"
                />
              </div>

              {/* CENTER SOLID-BACKED GLASS PLAYFIELD (Full-Frame Selected Goddess + Real Matter.js Physics) */}
              <div className="relative min-w-0 flex-1">
                <div className="ng-cabinet-metallic-rim rounded-[22px] p-[3px] shadow-2xl">
                  <div
                    className="relative overflow-hidden rounded-[19px] bg-[#0b0616]"
                    style={{
                      aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}`,
                    }}
                  >
                    {/* SOLID INTERNAL CABINET BACKDROP — Crisp Full-Frame Selected Anime Goddess */}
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

                    {/* REAL MATTER.JS HTML5 CANVAS (Steel Balls, Pins, 6 Windmills, 10 Mechanical Cabinets, Gates, Channels) */}
                    <canvas
                      ref={canvasRef}
                      className="relative z-10 block h-full w-full touch-none"
                      aria-label="กระดานปาจิงโกะญี่ปุ่น สิบเทพธิดา"
                    />

                    {/* Subtle Top Status Ribbon ONLY during Round Settlement */}
                    {(roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING') && (
                      <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center">
                        <div className="rounded-lg border border-amber-300/60 bg-[#0c0618]/92 px-3 py-1 text-xs font-bold text-amber-200 shadow-lg">
                          {roundState === 'SCORING'
                            ? 'กำลังตรวจสอบลูกเหล็กและคำนวณคะแนนสุทธิ...'
                            : `รอลูกเหล็กเข้าช่องรับสุดท้าย · เหลือ ${activeInPlayfield} ลูก`}
                        </div>
                      </div>
                    )}

                    {/* Curved Glass Subtle Specular Highlight */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20"
                      style={{
                        background:
                          'linear-gradient(128deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 32%, rgba(255,255,255,0) 75%, rgba(217,70,239,0.05) 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT SOLID SIDE-ART STRIP */}
              <div className="relative hidden w-[46px] shrink-0 overflow-hidden rounded-xl border border-sky-400/35 bg-[#120822] sm:block md:w-[56px]">
                {!imgError && (
                  <img
                    src={character.poseImages?.midnight_erotic_aura || character.imagePath}
                    alt={`ภาพข้างตู้ขวา ${character.name}`}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-top ${
                      character.poseImages?.midnight_erotic_aura ? '' : '-scale-x-100'
                    }`}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45"
                />
              </div>
            </div>

            {/* LOWER INTERNAL MINI-SCREEN: Fever Gauge (1% -> 100%) + Automatic Bonus Countdown */}
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-fuchsia-400/25 bg-[#090513] px-3 py-2 shadow-inner">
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
                  {bonusActive
                    ? 'ตัวคูณคะแนนปรับอัตโนมัติตามระดับคอมโบและโหมดพิเศษ'
                    : `ครบ 100% หยุดลูกเหล็กชั่วคราวเข้าเล่นมินิเกมฟีเวอร์ · อีก ${remainingToNextTarget} เมตรรับตัวคูณอัตโนมัติ`}
                </div>
              </div>

              <SakuraIcon className="h-5 w-5 shrink-0 text-pink-400/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }
);

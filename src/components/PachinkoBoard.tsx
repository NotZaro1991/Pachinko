import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CabinetSkillId, NeonPaletteDef } from '../data/cabinetCustomization';
import { CABINET_CONFIG_MAP } from '../game/cabinets/cabinetConfigs';
import type { CabinetId, RoundLedgerSnapshot, RoundState } from '../game/cabinets/types';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  LCD_STAGE_RECT,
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
  neonPalette: NeonPaletteDef;
  gameMode: GameMode;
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

export const PachinkoBoard = forwardRef<PachinkoBoardHandle, PachinkoBoardProps>(
  function PachinkoBoard(
    {
      cabinetId,
      roundState,
      ledgerSnapshot,
      character,
      activeSkillId,
      neonPalette,
      gameMode,
      cabinetView = 'front',
      reducedMotion = false,
      reactionTick = 0,
      lastHitGateType = null,
      combo,
      feverGauge,
      paused,
      lightingIntensity,
      windmillSpeed = 1.5,
      stageDialogue,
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

    // Preload and cache all 7 HD pose artworks whenever active goddess changes (zero flicker!)
    useEffect(() => {
      setImgError(false);
      void preloadCharacterArtworks(character);
    }, [character]);

    // Trigger Character Reaction animation & subtle cabinet shake on real scoring hits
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

    // Load a new locked cabinet ONLY when cabinetId changes on a brand new round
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
          : gameMode === 'fever'
            ? 'fever'
            : gameMode === 'character_chance'
              ? 'character'
              : 'normal';
      engineRef.current?.setFeverLevel(level);
    }, [gameMode]);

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
    const settledBalls = ledgerSnapshot?.settledBallCount ?? 0;
    const launchedBalls = ledgerSnapshot?.launchedCount ?? 0;
    const activeInPlayfield = ledgerSnapshot?.activeBallCount ?? 0;

    // Compute exact percentage position for the live Center LCD Stage inside the Canvas frame
    const lcdLeftPct = (LCD_STAGE_RECT.x / BOARD_WIDTH) * 100;
    const lcdTopPct = (LCD_STAGE_RECT.y / BOARD_HEIGHT) * 100;
    const lcdWidthPct = (LCD_STAGE_RECT.width / BOARD_WIDTH) * 100;
    const lcdHeightPct = (LCD_STAGE_RECT.height / BOARD_HEIGHT) * 100;

    const isHighExcitement =
      gameMode === 'fever' || gameMode === 'super_fever' || combo >= 3;

    // 4-State Character Animation Class: Reaction > Ultimate > Special > Idle
    const goddessAnimClass = reacting
      ? 'animate-goddess-reaction'
      : gameMode === 'super_fever'
        ? 'animate-goddess-ultimate'
        : gameMode === 'fever' || gameMode === 'bonus_challenge' || gameMode === 'character_chance'
          ? 'animate-goddess-special'
          : 'animate-goddess-idle';

    const shakeClass =
      shakeKind === 'heavy'
        ? 'animate-cabinet-shake-heavy'
        : shakeKind === 'light'
          ? 'animate-cabinet-shake-light'
          : '';

    const modeBadgeText =
      gameMode === 'super_fever'
        ? 'ซูเปอร์ฟีเวอร์ ×3'
        : gameMode === 'fever'
          ? 'โหมดฟีเวอร์ ×2'
          : gameMode === 'character_chance'
            ? `พร${character.name} ×1.5`
            : `${character.name} · ${character.japaneseName}`;

    const topCrestText =
      roundState === 'WAITING_FOR_BALLS'
        ? `รอลูกเหล็กเข้าช่องรับสุดท้าย · เหลือ ${activeInPlayfield} ลูก`
        : roundState === 'SCORING'
          ? 'กำลังตรวจสอบลูกเหล็กและคำนวณคะแนน...'
          : gameMode === 'super_fever'
            ? '超激アツ · แจ็กพอตสูงสุด!'
            : gameMode === 'fever'
              ? '超激アツ · ฟีเวอร์ร้อนแรง!'
              : combo >= 3
                ? `超激アツ · คอมโบ ${combo}×`
                : `${cabinetCfg.code} · ${cabinetCfg.thaiName}`;

    return (
      <div className={`relative mx-auto w-full max-w-[700px] select-none xl:max-w-[760px] ${shakeClass}`}>
        {/* 2.5D Molded Metallic Chrome Side-Housing Panel (Revealed cleanly in Side-Angle View) */}
        <div
          aria-hidden="true"
          className={`pachinko-side-housing pointer-events-none absolute top-[28px] -right-[22px] bottom-0 hidden w-[26px] rounded-tr-[24px] border-y-2 border-r-2 border-slate-200/70 transition-all duration-500 sm:block ${
            cabinetView === 'side' ? 'translate-x-0 opacity-100' : '-translate-x-5 opacity-0'
          }`}
        >
          {/* Side Cabinet Vertical Neon Light Pipe */}
          <div
            className={`absolute inset-y-8 left-1/2 w-[5px] -translate-x-1/2 rounded-full ${
              isHighExcitement ? 'animate-rgb-vertical-fast' : 'animate-rgb-vertical'
            }`}
            style={{
              backgroundImage: neonPalette.verticalGradient,
              boxShadow: `0 0 12px ${neonPalette.primary}, 0 0 24px ${neonPalette.secondary}`,
            }}
          />
          {/* Side Cabinet Chrome Cooling Vents */}
          <div className="absolute inset-x-1 bottom-8 flex flex-col gap-1.5 opacity-75">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span key={idx} className="block h-[3px] rounded-full bg-slate-950/90 shadow-inner" />
            ))}
          </div>
        </div>

        {/* Authentic Liquid-Chrome Sculpted Japanese Pachinko Upper & Main Cabinet Shell */}
        <div
          className="pachinko-chrome-shell relative overflow-hidden rounded-t-[42px] rounded-b-none p-[5px] sm:rounded-t-[54px] sm:p-[6px]"
          style={{
            boxShadow:
              gameMode === 'super_fever'
                ? '0 0 68px rgba(251, 191, 36, 0.65), 0 0 110px rgba(255, 46, 151, 0.48)'
                : gameMode === 'fever'
                  ? `0 0 60px ${neonPalette.glowRgba}, 0 0 96px ${neonPalette.secondaryGlowRgba}`
                  : `0 20px 60px rgba(0, 0, 0, 0.85), 0 0 42px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.36)')}`,
          }}
        >
          {/* Inner Metallic Dark Gunmetal Housing */}
          <div className="relative overflow-hidden rounded-t-[37px] bg-gradient-to-b from-[#171126] via-[#0e0a1a] to-[#130d21] p-2 sm:rounded-t-[48px] sm:p-2.5">
            {/* TOP CURVED CROWN: Crystal Prism Shoulder Wings + Oval Speakers + Backlit Anime Marquee */}
            <div className="relative mb-2 grid grid-cols-12 items-stretch gap-1.5 sm:gap-2">
              {/* Left Shoulder: Faceted Magenta-Violet Crystal Prism + Speaker Grille */}
              <div className="col-span-3 flex flex-col justify-between gap-1.5">
                <div
                  className={`pachinko-crystal-prism relative h-11 overflow-hidden rounded-tl-[28px] rounded-br-xl border border-pink-200/75 sm:h-14 ${
                    isHighExcitement ? 'animate-fever-pulse' : ''
                  }`}
                  style={{
                    boxShadow: `inset 0 0 16px rgba(255,255,255,0.6), 0 0 22px ${neonPalette.glowRgba}`,
                  }}
                >
                  <div
                    className="absolute inset-0 opacity-65"
                    style={{
                      background: `linear-gradient(135deg, ${neonPalette.primary}, ${neonPalette.secondary})`,
                      mixBlendMode: 'color',
                    }}
                  />
                </div>
                <div className="pachinko-chrome-bezel rounded-2xl p-[2.5px]">
                  <div className="pachinko-speaker-mesh h-8 rounded-[13px] border border-white/10 sm:h-10" />
                </div>
              </div>

              {/* Center Curved Trapezoid Backlit Anime Goddess Marquee */}
              <div className="col-span-6">
                <div
                  className="pachinko-chrome-bezel h-full rounded-t-[20px] rounded-b-[14px] p-[3px]"
                  style={{
                    boxShadow: `0 0 26px ${character.accentGlow.replace(/0\.\d+\)/, '0.5)')}`,
                  }}
                >
                  <div className="relative h-full min-h-[84px] overflow-hidden rounded-t-[17px] rounded-b-[11px] bg-[#120726] sm:min-h-[104px]">
                    {/* Radiant Starburst Backdrop */}
                    <div
                      aria-hidden="true"
                      className="animate-starburst-slow pointer-events-none absolute -inset-12 opacity-65"
                      style={{
                        background: `repeating-conic-gradient(from 0deg, ${neonPalette.primary}45 0deg 10deg, transparent 10deg 20deg, ${neonPalette.secondary}45 20deg 30deg, transparent 30deg 40deg)`,
                      }}
                    />
                    {!imgError && (
                      <img
                        src={character.imagePath}
                        alt={`ป้ายไฟหัวตู้ ${character.name}`}
                        referrerPolicy="no-referrer"
                        className="relative z-[1] h-full w-full object-cover object-[50%_18%] brightness-105 contrast-110"
                      />
                    )}
                    {/* Electric Neon Top Rim & Gloss Reflection */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-[2]"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 32%, rgba(12,4,26,0.18) 68%, rgba(8,3,18,0.82) 100%)',
                      }}
                    />
                    <div className="pointer-events-none absolute inset-x-2 bottom-1.5 z-[3] flex items-center justify-between text-[10px] font-extrabold sm:text-xs">
                      <span
                        className="truncate text-white"
                        style={{
                          textShadow: `0 0 8px ${character.primaryColor}, 0 1px 3px #000`,
                        }}
                      >
                        ★ {character.name} ({character.japaneseName})
                      </span>
                      <span
                        className="font-mono-num shrink-0 text-amber-300"
                        style={{ textShadow: '0 0 8px rgba(251,191,36,0.9), 0 1px 3px #000' }}
                      >
                        P-FEVER
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Shoulder: Faceted Crystal Prism + Speaker Grille */}
              <div className="col-span-3 flex flex-col justify-between gap-1.5">
                <div
                  className={`pachinko-crystal-prism relative h-11 overflow-hidden rounded-tr-[28px] rounded-bl-xl border border-pink-200/75 sm:h-14 ${
                    isHighExcitement ? 'animate-fever-pulse' : ''
                  }`}
                  style={{
                    boxShadow: `inset 0 0 16px rgba(255,255,255,0.6), 0 0 22px ${neonPalette.secondaryGlowRgba}`,
                  }}
                >
                  <div
                    className="absolute inset-0 opacity-65"
                    style={{
                      background: `linear-gradient(225deg, ${neonPalette.secondary}, ${neonPalette.primary})`,
                      mixBlendMode: 'color',
                    }}
                  />
                </div>
                <div className="pachinko-chrome-bezel rounded-2xl p-[2.5px]">
                  <div className="pachinko-speaker-mesh h-8 rounded-[13px] border border-white/10 sm:h-10" />
                </div>
              </div>
            </div>

            {/* MAIN MID-CABINET: Symmetrical Illuminated Anime Side Towers + Circular Chrome Playfield */}
            <div className="relative flex items-stretch gap-1.5 sm:gap-2">
              {/* LEFT TALL ILLUMINATED ANIME SIDE-ART LIGHT TOWER (Tablet/Desktop) */}
              <div
                className="relative hidden w-[62px] shrink-0 overflow-hidden rounded-l-[24px] rounded-r-[10px] border-2 p-[2px] sm:flex md:w-[74px] xl:w-[82px]"
                style={{
                  borderColor: `${neonPalette.primary}cc`,
                  background: `linear-gradient(180deg, ${neonPalette.primary}, #ffffff, ${neonPalette.secondary}, ${neonPalette.primary})`,
                  boxShadow: `0 0 24px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.58)')}, inset 0 0 14px rgba(255,255,255,0.75)`,
                }}
              >
                <div className="relative h-full w-full overflow-hidden rounded-l-[20px] rounded-r-[7px] bg-[#16082d]">
                  {!imgError && (
                    <img
                      src={character.poseImages?.dramatic_spotlight || character.imagePath}
                      alt={`แผงไฟด้านซ้าย ${character.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top brightness-110 saturate-125"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(90deg, ${neonPalette.primary}75 0%, transparent 28%, transparent 78%, rgba(10,4,22,0.55) 100%)`,
                    }}
                  />
                  {/* Edge-Lit Crystal Vertical LED Rail */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-2 left-1 w-[4px] rounded-full ${
                      isHighExcitement ? 'animate-rgb-vertical-fast' : 'animate-rgb-vertical'
                    }`}
                    style={{
                      backgroundImage: neonPalette.verticalGradient,
                      boxShadow: `0 0 10px #ffffff, 0 0 18px ${neonPalette.primary}`,
                    }}
                  />
                </div>
              </div>

              {/* CENTER CIRCULAR CHROME-BEZELED GLASS PLAYFIELD */}
              <div className="relative min-w-0 flex-1">
                <div
                  className="pachinko-chrome-bezel rounded-t-[168px] rounded-b-[28px] p-[4px] sm:rounded-t-[196px] sm:p-[5px]"
                  style={{
                    boxShadow: `inset 0 2px 6px rgba(255,255,255,0.75), 0 0 32px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.42)')}`,
                  }}
                >
                  {/* Glowing Inner Neon Rim directly around Glass Playfield */}
                  <div
                    className={`rounded-t-[164px] rounded-b-[24px] p-[2.5px] sm:rounded-t-[191px] ${
                      isHighExcitement ? 'animate-rgb-flow-fast' : 'animate-rgb-flow'
                    }`}
                    style={{
                      backgroundImage: neonPalette.borderGradient,
                    }}
                  >
                    <div
                      className="relative overflow-hidden rounded-t-[161px] rounded-b-[21px] bg-[#0a0516]/65 sm:rounded-t-[188px]"
                      style={{
                        aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}`,
                      }}
                    >
                      {/* Real Matter.js HTML5 Canvas (100% original geometry & clearances preserved) */}
                      <canvas
                        ref={canvasRef}
                        className="block h-full w-full touch-none"
                        aria-label="กระดานปาจิงโกะญี่ปุ่น สิบเทพธิดา"
                      />

                      {/* Top Inner Mechanical Star Crest (Non-blocking above top arch) */}
                      <div className="pointer-events-none absolute inset-x-0 top-[1.4%] z-10 flex justify-center">
                        <div
                          className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black tracking-wide shadow-lg sm:text-[11px] ${
                            isHighExcitement ? 'animate-fever-pulse' : ''
                          }`}
                          style={{
                            borderColor: isHighExcitement ? '#fde047' : 'rgba(255,255,255,0.45)',
                            background: isHighExcitement
                              ? 'linear-gradient(135deg, rgba(234,88,12,0.92), rgba(225,29,72,0.92), rgba(147,51,234,0.92))'
                              : 'linear-gradient(135deg, rgba(22,12,44,0.88), rgba(45,16,74,0.88))',
                            color: '#fef08a',
                            textShadow: '0 0 8px rgba(251,191,36,0.95), 0 1px 2px #000',
                            boxShadow: isHighExcitement
                              ? '0 0 18px rgba(251,191,36,0.85)'
                              : `0 0 12px ${neonPalette.glowRgba}`,
                          }}
                        >
                          <span aria-hidden="true" className="text-amber-300">
                            ★★
                          </span>
                          <span>{topCrestText}</span>
                        </div>
                      </div>

                      {/* Center Widescreen CR/P-Spec Anime Goddess LCD Stage Window */}
                      <div
                        className="pointer-events-none absolute overflow-visible"
                        style={{
                          left: `${lcdLeftPct}%`,
                          top: `${lcdTopPct}%`,
                          width: `${lcdWidthPct}%`,
                          height: `${lcdHeightPct}%`,
                        }}
                      >
                        {/* Metallic Crystal Wing Ornaments flanking the Center LCD */}
                        <div
                          aria-hidden="true"
                          className="pachinko-crystal-prism absolute -left-[9px] top-[14%] h-[72%] w-[9px] rounded-l-full border border-pink-200/75"
                          style={{
                            boxShadow: `0 0 12px ${neonPalette.primary}`,
                          }}
                        />
                        <div
                          aria-hidden="true"
                          className="pachinko-crystal-prism absolute -right-[9px] top-[14%] h-[72%] w-[9px] rounded-r-full border border-cyan-200/75"
                          style={{
                            boxShadow: `0 0 12px ${neonPalette.secondary}`,
                          }}
                        />

                        {/* Inner Chrome & Gold Framed LCD Screen */}
                        <div
                          className="relative h-full w-full overflow-hidden rounded-xl border-2 bg-[#090512]"
                          style={{
                            borderColor: isHighExcitement ? '#fde047' : '#f472b6',
                            boxShadow: isHighExcitement
                              ? 'inset 0 0 24px rgba(251,191,36,0.7), 0 0 24px rgba(251,191,36,0.75)'
                              : `inset 0 0 22px ${character.accentGlow}, 0 0 20px rgba(236, 72, 153, 0.45)`,
                          }}
                        >
                          {/* Golden-Magenta Starburst Aura inside LCD */}
                          <div
                            aria-hidden="true"
                            className="animate-starburst-slow absolute -inset-10 opacity-45"
                            style={{
                              background:
                                'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.55) 0deg 12deg, transparent 12deg 24deg, rgba(255,46,151,0.5) 24deg 36deg, transparent 36deg 48deg)',
                            }}
                          />

                          {!imgError ? (
                            <img
                              src={
                                gameMode === 'super_fever'
                                  ? character.poseImages?.secret_fever_halo || character.imagePath
                                  : gameMode === 'fever'
                                    ? character.poseImages?.midnight_erotic_aura || character.imagePath
                                    : gameMode === 'bonus_challenge'
                                      ? character.poseImages?.silk_glamour_zoom || character.imagePath
                                      : gameMode === 'character_chance'
                                        ? character.poseImages?.closeup_gaze || character.imagePath
                                        : reacting
                                          ? character.poseImages?.dramatic_spotlight || character.imagePath
                                          : character.imagePath
                              }
                              alt={`เวที LCD สดของ${character.name}`}
                              referrerPolicy="no-referrer"
                              onError={() => setImgError(true)}
                              className={`relative z-[1] h-full w-full object-cover object-top transition-transform duration-300 ${goddessAnimClass}`}
                            />
                          ) : (
                            <div
                              className="relative z-[1] flex h-full w-full flex-col items-center justify-center p-2 text-center"
                              style={{
                                background: `radial-gradient(circle at top, ${character.primaryColor}44, #090512)`,
                              }}
                            >
                              <span className="font-display text-sm font-bold text-white">
                                {character.name}
                              </span>
                              <span className="text-xs text-zinc-300">{character.japaneseName}</span>
                            </div>
                          )}

                          {/* Top Live Cabinet & Ball Settlement Ticker inside LCD (Zero Early Final Score!) */}
                          <div className="absolute inset-x-0 top-0 z-[2] flex items-center justify-between bg-gradient-to-b from-black/90 via-black/55 to-transparent px-2 py-1 text-[9px] font-bold">
                            <span className="tracking-wider" style={{ color: cabinetCfg.accentColor }}>
                              {cabinetCfg.code}
                            </span>
                            <span className="font-mono-num neon-glow-gold text-amber-300">
                              เข้าช่อง {settledBalls}/{launchedBalls}
                            </span>
                          </div>

                          {/* Bold Slanted Gold FEVER! Stamp on High Excitement */}
                          {(gameMode === 'fever' || gameMode === 'super_fever') && (
                            <div
                              aria-hidden="true"
                              className="animate-fever-pulse absolute right-1 bottom-[34%] z-[3] -rotate-6 text-right leading-none"
                            >
                              <div
                                className="text-[11px] font-black italic tracking-tight text-amber-300 sm:text-sm"
                                style={{
                                  textShadow:
                                    '0 2px 0 #7c2d12, 0 0 12px rgba(251,191,36,0.95), 0 0 22px rgba(236,72,153,0.9)',
                                }}
                              >
                                {gameMode === 'super_fever' ? 'SUPER FEVER!' : 'FEVER!'}
                              </div>
                            </div>
                          )}

                          {/* Measured contrast scrim at bottom of LCD stage */}
                          <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/95 via-black/75 to-transparent px-2 pb-1.5 pt-5 text-center">
                            <div
                              className="truncate text-[10px] font-extrabold tracking-wide"
                              style={{
                                color:
                                  gameMode === 'super_fever'
                                    ? '#fbbf24'
                                    : gameMode === 'fever'
                                      ? '#00f0ff'
                                      : neonPalette.primary,
                                textShadow: `0 0 10px ${
                                  gameMode === 'super_fever'
                                    ? 'rgba(251,191,36,0.9)'
                                    : neonPalette.glowRgba
                                }`,
                              }}
                            >
                              {modeBadgeText}
                            </div>
                            <div className="mt-0.5 line-clamp-1 text-[9px] text-zinc-200/90">
                              {combo >= 2 ? `คอมโบต่อเนื่อง ${combo}×` : stageDialogue}
                            </div>
                            {/* Mini Fever Gauge strip inside LCD bezel */}
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                              <div
                                className="h-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, feverGauge)}%`,
                                  background:
                                    gameMode === 'super_fever'
                                      ? 'linear-gradient(90deg, #fbbf24, #ff3e9d, #38bdf8)'
                                      : `linear-gradient(90deg, ${character.primaryColor}, ${character.secondaryColor})`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Curved Glass Cabinet Specular Glare Overlay */}
                      <div
                        className="pointer-events-none absolute inset-0 z-20"
                        style={{
                          background:
                            'linear-gradient(125deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.02) 26%, rgba(255,255,255,0) 48%, rgba(255,255,255,0) 76%, rgba(236,72,153,0.06) 100%)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT TALL ILLUMINATED ANIME SIDE-ART LIGHT TOWER (Symmetrical Mirror) */}
              <div
                className="relative hidden w-[62px] shrink-0 overflow-hidden rounded-l-[10px] rounded-r-[24px] border-2 p-[2px] sm:flex md:w-[74px] xl:w-[82px]"
                style={{
                  borderColor: `${neonPalette.secondary}cc`,
                  background: `linear-gradient(180deg, ${neonPalette.secondary}, #ffffff, ${neonPalette.primary}, ${neonPalette.secondary})`,
                  boxShadow: `0 0 24px ${neonPalette.secondaryGlowRgba.replace(/0\.\d+\)/, '0.58)')}, inset 0 0 14px rgba(255,255,255,0.75)`,
                }}
              >
                <div className="relative h-full w-full overflow-hidden rounded-l-[7px] rounded-r-[20px] bg-[#16082d]">
                  {!imgError && (
                    <img
                      src={character.poseImages?.midnight_erotic_aura || character.imagePath}
                      alt={`แผงไฟด้านขวา ${character.name}`}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover object-top brightness-110 saturate-125 ${
                        character.poseImages?.midnight_erotic_aura ? '' : '-scale-x-100'
                      }`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(270deg, ${neonPalette.secondary}75 0%, transparent 28%, transparent 78%, rgba(10,4,22,0.55) 100%)`,
                    }}
                  />
                  {/* Edge-Lit Crystal Vertical LED Rail */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-2 right-1 w-[4px] rounded-full ${
                      isHighExcitement ? 'animate-rgb-vertical-fast' : 'animate-rgb-vertical'
                    }`}
                    style={{
                      backgroundImage: neonPalette.verticalGradient,
                      boxShadow: `0 0 10px #ffffff, 0 0 18px ${neonPalette.secondary}`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

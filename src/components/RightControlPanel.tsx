import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Crosshair,
  Fan,
  Flag,
  Layers,
  Loader2,
  Palette,
  Play,
  Sparkles,
  Square,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { CabinetSkinDef } from '../data/cabinetSkins';
import type { RoundState } from '../game/cabinets/types';
import {
  AUTO_SPEED_CONFIG,
  type ArcadeSystemsController,
  type AutoShootSpeed,
} from '../hooks/useArcadeSystems';

interface RightControlPanelProps {
  arcade: ArcadeSystemsController;
  power: number;
  onPowerChange: (power: number) => void;
  onLaunch: () => void;
  remainingBalls: number;
  ballsLaunched: number;
  activeBalls: number;
  releaseCount: number;
  queuedReleaseBalls: number;
  windmillSpeed: number;
  rapidFireActive?: boolean;
  roundState: RoundState;
  disabled: boolean;
  muted: boolean;
  reducedMotion: boolean;
  onReleaseCountChange: (count: number) => void;
  onReleaseBatch: (count: number) => void;
  onStopReleaseBatch: () => void;
  onWindmillSpeedChange: (speed: number) => void;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
  activeSkin: CabinetSkinDef;
  onOpenSkinGallery: () => void;
  onCycleNeonPalette: () => void;
  onOpenSkillPicker: () => void;
  onOpenTitlePicker: () => void;
  onFinishSession: () => void;
}

const MIN_POWER = 30;
const MAX_POWER = 100;
const RELEASE_PRESETS = [1, 5, 10, 25, 50] as const;
const WINDMILL_SPEED_PRESETS = [
  { label: 'ช้า', val: 0.55 },
  { label: 'ปานกลาง', val: 1.05 },
  { label: 'เร็ว', val: 1.8 },
] as const;
const AUTO_SPEED_ORDER: AutoShootSpeed[] = ['slow', 'normal', 'fast', 'turbo'];

export function RightControlPanel({
  arcade,
  power,
  onPowerChange,
  onLaunch,
  remainingBalls,
  ballsLaunched,
  activeBalls,
  releaseCount,
  queuedReleaseBalls,
  windmillSpeed,
  rapidFireActive = false,
  roundState,
  disabled,
  muted,
  reducedMotion,
  onReleaseCountChange,
  onReleaseBatch,
  onStopReleaseBatch,
  onWindmillSpeedChange,
  onToggleMute,
  onToggleReducedMotion,
  activeSkin,
  onOpenSkinGallery,
  onCycleNeonPalette,
  onOpenSkillPicker,
  onOpenTitlePicker,
  onFinishSession,
}: RightControlPanelProps) {
  const isSettlingRound =
    roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING' || roundState === 'RESULT';
  const shootDisabled = disabled || isSettlingRound;

  const dialRef = useRef<HTMLDivElement | null>(null);
  const [draggingDial, setDraggingDial] = useState(false);
  const [holdingShoot, setHoldingShoot] = useState(false);

  const activeShootPointerIdRef = useRef<number | null>(null);
  const activeDialPointerIdRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const onLaunchRef = useRef(onLaunch);
  const remainingBallsRef = useRef(remainingBalls);
  const lastWindmillSpeedRef = useRef<number>(1.05);

  useEffect(() => {
    onLaunchRef.current = onLaunch;
  }, [onLaunch]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
    if (remainingBalls <= 0 && holdingShoot) {
      setHoldingShoot(false);
    }
  }, [remainingBalls, holdingShoot]);

  useEffect(() => {
    if (windmillSpeed > 0) {
      lastWindmillSpeedRef.current = windmillSpeed;
    }
  }, [windmillSpeed]);

  // Press-and-hold continuous firing (pointer hold or Spacebar)
  useEffect(() => {
    if (!holdingShoot || shootDisabled || remainingBallsRef.current <= 0) {
      if (holdIntervalRef.current !== null) {
        window.clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
      return;
    }

    onLaunchRef.current();
    const cadenceMs = rapidFireActive ? 115 : 220;
    holdIntervalRef.current = window.setInterval(() => {
      if (remainingBallsRef.current <= 0) {
        setHoldingShoot(false);
        return;
      }
      onLaunchRef.current();
    }, cadenceMs);

    return () => {
      if (holdIntervalRef.current !== null) {
        window.clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
    };
  }, [holdingShoot, shootDisabled, rapidFireActive]);

  // Keyboard shortcuts: Spacebar to hold-fire, Left/Right arrows to adjust launch power
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shootDisabled) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (remainingBallsRef.current > 0) {
          setHoldingShoot(true);
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        onPowerChange(Math.min(MAX_POWER, power + 4));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        onPowerChange(Math.max(MIN_POWER, power - 4));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setHoldingShoot(false);
      }
    };

    const onBlur = () => {
      activeShootPointerIdRef.current = null;
      setHoldingShoot(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [shootDisabled, power, onPowerChange]);

  const updatePowerFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dialRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(clientY - cy, clientX - cx);
      let deg = (rad * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      const clampedDeg = Math.max(-125, Math.min(125, deg));
      const norm = (clampedDeg + 125) / 250;
      const nextPower = Math.round(MIN_POWER + norm * (MAX_POWER - MIN_POWER));
      onPowerChange(nextPower);
    },
    [onPowerChange]
  );

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || activeDialPointerIdRef.current !== null) return;
    e.preventDefault();
    activeDialPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    setDraggingDial(true);
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingDial || activeDialPointerIdRef.current !== e.pointerId) return;
    updatePowerFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeDialPointerIdRef.current !== e.pointerId) return;
    activeDialPointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDraggingDial(false);
  };

  const powerNorm = Math.max(0, Math.min(1, (power - MIN_POWER) / (MAX_POWER - MIN_POWER)));
  const rotationDeg = -125 + powerNorm * 250;
  const arcCircumference = 2 * Math.PI * 42;
  const arcSweep = arcCircumference * (250 / 360);
  const arcActiveLength = powerNorm * arcSweep;

  const isReleasingBatch = queuedReleaseBalls > 0;
  const isCustomActive = arcade.activeShootMode === 'custom';
  const isIntervalActive = arcade.activeShootMode === 'interval';
  const isAutoActive = arcade.activeShootMode === 'auto';
  const trayVisualBalls = Math.min(11, Math.max(3, Math.min(11, Math.ceil((ballsLaunched + 3) / 12))));

  return (
    <section
      aria-label="แผงควบคุมการยิงปาจิงโกะ"
      className="font-kanit cyber-panel-frame select-none rounded-[22px] p-[1.5px]"
    >
      <div className="cyber-panel-surface flex flex-col gap-3 rounded-[20.5px] p-3.5 text-zinc-100">
        {/* 1. HEADER: ควบคุมการยิง + ลูกเหล็กพร้อมยิง */}
        <div className="border-b border-purple-400/20 pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold tracking-wide text-white whitespace-nowrap">
              <Crosshair className="h-4 w-4 shrink-0 text-pink-400" />
              <span>ควบคุมการยิง</span>
            </h2>

            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="pachinko-steel-ball h-3.5 w-3.5 shrink-0 rounded-full"
              />
              <span className="text-[11px] font-medium text-zinc-300">ลูกเหล็กพร้อมยิง</span>
              <span
                className={`font-mono-num text-base font-extrabold leading-none ${
                  remainingBalls > 0 ? 'text-cyan-300' : 'text-rose-400'
                }`}
              >
                {remainingBalls.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-1 flex items-center justify-center gap-2 text-[11px] font-medium text-zinc-400">
            <span>
              ยิงแล้ว <strong className="font-mono-num text-pink-300">{ballsLaunched.toLocaleString()}</strong>
            </span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>
              ในตู้ <strong className="font-mono-num text-cyan-300">{activeBalls}</strong>
            </span>
            {remainingBalls <= 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="font-semibold text-amber-300">หยอดเหรียญใต้ตู้</span>
              </>
            )}
          </div>
        </div>

        {/* 2. COMPACT 3D METALLIC SHOOT ORB + 3D ROTARY POWER DIAL & SLIDER */}
        <div className="grid grid-cols-12 items-center gap-2.5 rounded-2xl border border-purple-400/25 bg-[#09061a]/90 p-2.5 shadow-inner">
          {/* Left: Compact Circular 3D Metallic Shoot Button (Press & Hold) */}
          <div className="col-span-5 flex flex-col items-center justify-center border-r border-white/10 pr-2">
            <div className="cyber-3d-chrome-ring rounded-full p-[4px]">
              <button
                type="button"
                disabled={shootDisabled || remainingBalls <= 0}
                onPointerDown={(e) => {
                  if (shootDisabled || remainingBalls <= 0 || activeShootPointerIdRef.current !== null) {
                    return;
                  }
                  e.preventDefault();
                  activeShootPointerIdRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore synthetic pointer
                  }
                  setHoldingShoot(true);
                }}
                onPointerUp={(e) => {
                  if (activeShootPointerIdRef.current !== e.pointerId) return;
                  activeShootPointerIdRef.current = null;
                  setHoldingShoot(false);
                }}
                onPointerCancel={(e) => {
                  if (activeShootPointerIdRef.current !== e.pointerId) return;
                  activeShootPointerIdRef.current = null;
                  setHoldingShoot(false);
                }}
                onLostPointerCapture={() => {
                  activeShootPointerIdRef.current = null;
                  setHoldingShoot(false);
                }}
                aria-label="ปุ่มยิงลูกเหล็ก กดหรือกดค้างเพื่อยิงต่อเนื่อง"
                className={`cyber-3d-shoot-dome relative flex h-[78px] w-[78px] cursor-pointer touch-none flex-col items-center justify-center rounded-full border border-pink-100/75 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40 sm:h-[82px] sm:w-[82px] ${
                  holdingShoot ? 'cyber-3d-shoot-dome-pressed' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 h-4 w-10 rounded-full bg-white/45 blur-[2px]"
                />
                <span className="relative z-10 text-2xl font-extrabold leading-none tracking-wide drop-shadow-[0_2px_4px_rgba(40,6,64,0.85)]">
                  ยิง
                </span>
              </button>
            </div>
            <span className="mt-1.5 text-center text-[10px] font-medium leading-tight text-zinc-300">
              {holdingShoot
                ? rapidFireActive
                  ? 'กำลังยิงรัว ×2'
                  : 'กำลังยิงต่อเนื่อง'
                : 'กดค้างเพื่อยิงต่อเนื่อง'}
            </span>
          </div>

          {/* Right: 3D Metallic Rotary Power Knob + Percentage + Neon Slider */}
          <div className="col-span-7 flex flex-col gap-2 pl-0.5">
            <div className="flex items-center justify-between gap-2">
              <div
                ref={dialRef}
                onPointerDown={handleDialPointerDown}
                onPointerMove={handleDialPointerMove}
                onPointerUp={handleDialPointerUp}
                onPointerCancel={handleDialPointerUp}
                role="slider"
                aria-label="หน้าปัดหมุนปรับแรงยิง"
                aria-valuemin={MIN_POWER}
                aria-valuemax={MAX_POWER}
                aria-valuenow={power}
                tabIndex={0}
                className="relative flex h-[68px] w-[68px] shrink-0 cursor-grab touch-none items-center justify-center rounded-full active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="cyberPowerArc" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22d3ee" />
                      <stop offset="55%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#f472b6" />
                    </linearGradient>
                  </defs>
                  {/* Base Track */}
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="rgba(148,163,184,0.22)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${arcSweep} ${arcCircumference}`}
                    transform="rotate(145 50 50)"
                  />
                  {/* Active Neon Arc */}
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="url(#cyberPowerArc)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${arcActiveLength} ${arcCircumference}`}
                    transform="rotate(145 50 50)"
                  />
                </svg>

                {/* 3D Brushed Metallic Knob Cap */}
                <div className="cyber-3d-chrome-ring flex h-[48px] w-[48px] items-center justify-center rounded-full p-[2.5px]">
                  <div
                    className="cyber-3d-knob-core relative flex h-full w-full items-center justify-center rounded-full"
                    style={{
                      transform: `rotate(${rotationDeg}deg)`,
                      transition: draggingDial
                        ? 'none'
                        : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-1 h-2.5 w-[3px] rounded-full bg-pink-400 shadow-[0_0_8px_#f472b6]"
                    />
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 rounded-full border border-white/50 bg-gradient-to-br from-white via-slate-300 to-slate-600 shadow-inner"
                    />
                  </div>
                </div>
              </div>

              <div className="min-w-0 flex-1 text-right">
                <div className="text-[11px] font-medium text-zinc-300">แรงยิง</div>
                <div className="font-mono-num text-xl font-extrabold leading-tight text-pink-300">
                  {power}%
                </div>
              </div>
            </div>

            {/* Neon Power Slider */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-zinc-400">เบา</span>
              <input
                type="range"
                min={MIN_POWER}
                max={MAX_POWER}
                value={power}
                disabled={disabled}
                onChange={(e) => onPowerChange(Number(e.target.value))}
                aria-label="แถบเลื่อนปรับแรงยิง"
                className="cyber-power-slider w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  background: `linear-gradient(90deg, #ec4899 0%, #f472b6 ${Math.round(
                    powerNorm * 100
                  )}%, rgba(148,163,184,0.28) ${Math.round(powerNorm * 100)}%, rgba(148,163,184,0.28) 100%)`,
                }}
              />
              <span className="text-[10px] font-medium text-zinc-400">แรง</span>
            </div>
          </div>
        </div>

        {/* 3. BATCH BALL RELEASE (1 / 5 / 10 / 25 / 50 + ปล่อย X ลูก) */}
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
              <Play className="h-3.5 w-3.5 fill-fuchsia-400 text-fuchsia-400" />
              ปล่อยลูกเหล็ก
            </span>
            {isReleasingBatch ? (
              <button
                type="button"
                onClick={onStopReleaseBatch}
                className="inline-flex min-h-[34px] cursor-pointer touch-manipulation items-center gap-1 rounded-xl border border-rose-400/70 bg-rose-500/25 px-3 text-xs font-bold text-rose-100 transition-all hover:bg-rose-500/40 active:scale-95 whitespace-nowrap"
              >
                <Square className="h-3 w-3 fill-current" />
                หยุด ({queuedReleaseBalls})
              </button>
            ) : (
              <button
                type="button"
                disabled={shootDisabled || remainingBalls <= 0}
                onClick={() => onReleaseBatch(releaseCount)}
                className="inline-flex min-h-[34px] cursor-pointer touch-manipulation items-center gap-1 rounded-xl border border-cyan-300/75 bg-gradient-to-r from-cyan-400 to-sky-400 px-3 text-xs font-extrabold text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.42)] transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                <Play className="h-3 w-3 fill-current" />
                ปล่อย {Math.min(releaseCount, Math.max(1, remainingBalls))} ลูก
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {RELEASE_PRESETS.map((n) => {
              const selected = releaseCount === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onReleaseCountChange(n)}
                  className={`min-h-[36px] cursor-pointer touch-manipulation rounded-xl border font-mono-num text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
                    selected
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                      : 'border-purple-400/30 bg-[#150c2b] text-zinc-200 hover:border-cyan-300/60 hover:bg-[#1e123b]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. WINDMILL CONTROLS (เปิด / ปิด + ช้า / ปานกลาง / เร็ว) */}
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-zinc-100">
              <Fan
                className={`h-3.5 w-3.5 ${
                  windmillSpeed > 0 ? 'animate-spin text-cyan-300' : 'text-zinc-500'
                }`}
              />
              ใบพัด
            </span>
            <span className="text-[10.5px] font-medium text-zinc-400">ความเร็วใบพัด</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* เปิด / ปิด Segmented Toggle */}
            <div className="grid grid-cols-2 rounded-xl border border-purple-400/30 bg-[#120a26] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (windmillSpeed <= 0) {
                    onWindmillSpeedChange(lastWindmillSpeedRef.current || 1.05);
                  }
                }}
                className={`min-h-[32px] cursor-pointer touch-manipulation rounded-[9px] px-2.5 text-[11px] font-bold transition-all whitespace-nowrap ${
                  windmillSpeed > 0
                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.45)]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                เปิด
              </button>
              <button
                type="button"
                onClick={() => onWindmillSpeedChange(0)}
                className={`min-h-[32px] cursor-pointer touch-manipulation rounded-[9px] px-2.5 text-[11px] font-bold transition-all whitespace-nowrap ${
                  windmillSpeed === 0
                    ? 'bg-rose-500/80 text-white shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                ปิด
              </button>
            </div>

            {/* ช้า / ปานกลาง / เร็ว */}
            <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
              {WINDMILL_SPEED_PRESETS.map((opt) => {
                const selected = windmillSpeed > 0 && Math.abs(windmillSpeed - opt.val) < 0.05;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onWindmillSpeedChange(opt.val)}
                    className={`min-h-[36px] cursor-pointer touch-manipulation rounded-xl border px-1 text-[11px] font-bold transition-all active:scale-95 whitespace-nowrap ${
                      selected
                        ? 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-500 to-purple-600 text-white shadow-[0_0_12px_rgba(217,70,239,0.5)]'
                        : 'border-purple-400/25 bg-[#150c2b] text-zinc-300 hover:border-purple-300/60 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5. SPECIAL SHOOT (ยิง 3 ครั้งทันที / ยิงทุก 3 วินาที / ยิงต่อเนื่องอัตโนมัติ) */}
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
              <Star className="h-3.5 w-3.5 text-amber-300" />
              ยิงพิเศษ
            </span>
            {arcade.activeShootMode !== null && (
              <button
                type="button"
                onClick={() => arcade.stopAllShooting('หยุดยิงพิเศษแล้ว')}
                className="cursor-pointer text-[11px] font-bold text-rose-300 underline-offset-2 hover:underline"
              >
                หยุดทั้งหมด
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={shootDisabled || (remainingBalls <= 0 && !isCustomActive)}
              onClick={() =>
                isCustomActive
                  ? arcade.stopAllShooting('หยุดยิง 3 ครั้งแล้ว')
                  : arcade.startCustomShoot(3)
              }
              className={`flex min-h-[40px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap ${
                isCustomActive
                  ? 'border-fuchsia-300 bg-fuchsia-600/70 text-white shadow-[0_0_14px_rgba(217,70,239,0.5)]'
                  : 'border-purple-400/60 bg-gradient-to-b from-purple-700/60 to-purple-950/80 text-purple-50 hover:border-fuchsia-300 hover:brightness-110'
              }`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0 text-pink-200" />
              <span>
                {isCustomActive
                  ? `ยิง ${arcade.customShotsFired}/${arcade.customShotsTarget}`
                  : 'ยิง 3 ครั้งทันที'}
              </span>
            </button>

            <button
              type="button"
              disabled={shootDisabled || (remainingBalls <= 0 && !isIntervalActive)}
              onClick={() =>
                isIntervalActive
                  ? arcade.stopAllShooting('หยุดยิงทุก 3 วินาทีแล้ว')
                  : arcade.startIntervalShoot(3, arcade.intervalRounds)
              }
              className={`flex min-h-[40px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap ${
                isIntervalActive
                  ? 'border-cyan-300 bg-teal-600/75 text-white shadow-[0_0_14px_rgba(34,211,238,0.48)]'
                  : 'border-cyan-400/55 bg-gradient-to-b from-teal-700/55 to-slate-950/85 text-cyan-50 hover:border-cyan-300 hover:brightness-110'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-200" />
              <span>
                {isIntervalActive
                  ? `อีก ${arcade.intervalCountdownSec} วิ (${arcade.intervalCurrentRound}/${arcade.intervalRounds})`
                  : 'ยิงทุก 3 วินาที'}
              </span>
            </button>
          </div>

          {/* Continuous Auto Shoot Toggle Row */}
          <div className="space-y-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={isAutoActive}
              disabled={shootDisabled || (remainingBalls <= 0 && !isAutoActive)}
              onClick={arcade.toggleAutoShoot}
              className={`flex min-h-[42px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 ${
                isAutoActive
                  ? 'border-cyan-300 bg-gradient-to-r from-sky-700/60 via-cyan-700/45 to-sky-900/60 text-white shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'border-sky-400/45 bg-gradient-to-r from-sky-950/80 to-indigo-950/80 text-sky-100 hover:border-cyan-300/75'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-bold whitespace-nowrap">
                <Zap className="h-4 w-4 shrink-0 text-cyan-300" />
                <span>ยิงต่อเนื่องอัตโนมัติ</span>
              </span>

              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  isAutoActive
                    ? 'border-cyan-200 bg-cyan-400'
                    : 'border-white/25 bg-slate-900/90'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    isAutoActive ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            {isAutoActive && (
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-cyan-400/25 bg-[#0a071c] p-1">
                {AUTO_SPEED_ORDER.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => arcade.setAutoSpeed(spd)}
                    className={`min-h-[30px] cursor-pointer rounded-lg text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                      arcade.autoSpeed === spd
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {AUTO_SPEED_CONFIG[spd].label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 6. AUDIO & REDUCED MOTION TOGGLE SWITCHES */}
        <div className="space-y-1.5 border-t border-white/10 pt-2">
          <button
            type="button"
            role="switch"
            aria-checked={!muted}
            onClick={onToggleMute}
            className="flex min-h-[38px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-white/6"
          >
            <span className="flex items-center gap-2 text-xs font-medium text-zinc-100">
              {muted ? (
                <VolumeX className="h-4 w-4 shrink-0 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0 text-cyan-300" />
              )}
              <span>เอฟเฟกต์เสียง</span>
            </span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors ${
                !muted
                  ? 'border-cyan-200/80 bg-cyan-400'
                  : 'border-purple-400/40 bg-[#1a1033]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                  !muted ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            onClick={onToggleReducedMotion}
            className="flex min-h-[38px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-white/6"
          >
            <span className="flex items-center gap-2 text-xs font-medium text-zinc-100">
              <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>ลดการเคลื่อนไหวและสั่นไหว</span>
            </span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors ${
                reducedMotion
                  ? 'border-cyan-200/80 bg-cyan-400'
                  : 'border-purple-400/40 bg-[#1a1033]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                  reducedMotion ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>

        {/* 7. CHANGE CABINET SKIN BUTTON + THEME / CABINET SKILL / TITLE PLAQUE */}
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <button
            type="button"
            onClick={onOpenSkinGallery}
            className="flex min-h-[42px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl border border-amber-300/65 bg-gradient-to-r from-[#241345] via-[#190e36] to-[#26123c] px-3 text-xs font-extrabold tracking-wide text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.18)] transition-all hover:border-amber-200 hover:brightness-110 active:scale-[0.98]"
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Layers className="h-4 w-4 shrink-0 text-amber-300" />
              <span>CHANGE SKIN</span>
            </span>
            <span
              className="font-mono-num truncate rounded-md border px-2 py-0.5 text-[10.5px] font-black"
              style={{
                borderColor: `${activeSkin.accentColor}75`,
                backgroundColor: `${activeSkin.accentColor}1c`,
                color: activeSkin.accentColor,
              }}
            >
              {activeSkin.code}
            </span>
          </button>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onCycleNeonPalette}
              className="flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-purple-400/40 bg-[#150c2b] px-1.5 text-[11px] font-bold text-zinc-100 transition-all hover:border-pink-300 hover:bg-[#201242] active:scale-95 whitespace-nowrap"
            >
              <Palette className="h-3.5 w-3.5 shrink-0 text-pink-300" />
              <span>ธีม</span>
            </button>
            <button
              type="button"
              onClick={onOpenSkillPicker}
              className="flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-purple-400/40 bg-[#150c2b] px-1.5 text-[11px] font-bold text-cyan-100 transition-all hover:border-cyan-300 hover:bg-[#201242] active:scale-95 whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span className="truncate">สกิลประจำตู้</span>
            </button>
            <button
              type="button"
              onClick={onOpenTitlePicker}
              className="flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-xl border border-purple-400/40 bg-[#150c2b] px-1.5 text-[11px] font-bold text-purple-100 transition-all hover:border-fuchsia-300 hover:bg-[#201242] active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-fuchsia-300" />
              <span>ป้าย (30)</span>
            </button>
          </div>
        </div>

        {/* 8. FINISH SESSION & SUMMARY BUTTON */}
        <button
          type="button"
          onClick={onFinishSession}
          disabled={ballsLaunched === 0 || isSettlingRound}
          className={`flex min-h-[42px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap ${
            isSettlingRound
              ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
              : 'border-amber-300/65 bg-gradient-to-r from-amber-500/18 via-amber-400/12 to-amber-500/18 text-amber-200 hover:border-amber-200 hover:bg-amber-400/25'
          }`}
        >
          {isSettlingRound ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
              <span>
                {roundState === 'SCORING'
                  ? 'กำลังคำนวณคะแนนสุทธิ...'
                  : `รอลูกเหล็กเข้าช่องรับ (${activeBalls})`}
              </span>
            </>
          ) : (
            <>
              <Flag className="h-4 w-4 text-amber-300" />
              <span>จบเกมและสรุปผล</span>
            </>
          )}
        </button>

        {/* 9. COMPACT STEEL BALL COLLECTION BAR */}
        <div className="flex items-center justify-between gap-2 rounded-full border border-cyan-400/35 bg-[#060612] px-2.5 py-1.5 shadow-inner">
          <div aria-hidden="true" className="flex items-center gap-1 overflow-hidden">
            {Array.from({ length: trayVisualBalls }).map((_, idx) => (
              <span
                key={idx}
                className="pachinko-steel-ball h-3.5 w-3.5 shrink-0 rounded-full"
              />
            ))}
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-zinc-300 whitespace-nowrap">
            สะสม{' '}
            <strong className="font-mono-num text-pink-300">
              {ballsLaunched.toLocaleString()}
            </strong>{' '}
            ลูก
          </span>
        </div>
      </div>
    </section>
  );
}

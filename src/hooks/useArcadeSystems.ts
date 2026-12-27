import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameMode } from '../types/game';

export type ShootingModeType = 'custom' | 'interval' | 'auto' | null;
export type AutoShootSpeed = 'slow' | 'normal' | 'fast' | 'turbo';
export type ArcadeSystemStatus =
  | 'Ready'
  | 'Running'
  | 'Paused'
  | 'Completed'
  | 'Bonus Active'
  | 'Bonus Expired';

export const AUTO_SPEED_CONFIG: Record<
  AutoShootSpeed,
  { label: string; delayMs: number }
> = {
  slow: { label: 'ช้า', delayMs: 680 },
  normal: { label: 'ปกติ', delayMs: 360 },
  fast: { label: 'เร็ว', delayMs: 195 },
  turbo: { label: 'เทอร์โบ', delayMs: 115 },
};

const DISTANCE_MILESTONES = [100, 250, 500, 800, 1200, 1700, 2300];

export function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getTargetForMilestoneIndex(idx: number): number {
  if (idx < DISTANCE_MILESTONES.length) {
    return DISTANCE_MILESTONES[idx];
  }
  const extra = idx - (DISTANCE_MILESTONES.length - 1);
  return DISTANCE_MILESTONES[DISTANCE_MILESTONES.length - 1] + extra * 600;
}

interface UseArcadeSystemsParams {
  isGameplayActive: boolean;
  isPaused: boolean;
  canLaunch: boolean;
  remainingBalls: number;
  gameMode: GameMode;
  combo: number;
  onFireBall: () => boolean;
  onBonusTriggeredSound?: () => void;
  onBonusExpiredSound?: () => void;
}

export interface ArcadeSystemsController {
  // Shooting modes state
  activeShootMode: ShootingModeType;
  systemStatus: ArcadeSystemStatus;
  notificationText: string;

  // MODE A: Custom Shoot (1-10 shots, default 3)
  customShotCount: number;
  customShotsFired: number;
  customShotsTarget: number;
  setCustomShotCount: (count: number) => void;
  startCustomShoot: (overrideCount?: number) => void;

  // MODE B: Interval Shoot (1-10s default 3s, 1-10 rounds default 3)
  intervalSeconds: number;
  intervalRounds: number;
  intervalCurrentRound: number;
  intervalCountdownSec: number;
  setIntervalSeconds: (sec: number) => void;
  setIntervalRounds: (rounds: number) => void;
  startIntervalShoot: (overrideSec?: number, overrideRounds?: number) => void;

  // MODE C: Auto Shoot (selectable speed + START/STOP)
  autoSpeed: AutoShootSpeed;
  setAutoSpeed: (speed: AutoShootSpeed) => void;
  startAutoShoot: () => void;
  toggleAutoShoot: () => void;
  stopAllShooting: (reason?: string) => void;

  // MODE D: Bonus Mode & Countdown
  bonusActive: boolean;
  bonusExpired: boolean;
  bonusTimeLeftSec: number;
  bonusTimeFormatted: string;
  bonusMultiplier: 2 | 3 | 4;
  bonusCharges: number;
  activateBonusMode: (durationSec: number, multiplier: 2 | 3 | 4, reason: string) => void;
  triggerEarnedBonus: () => boolean;

  // Active Effective Multiplier (x1 / x2 / x3 / x4)
  activeMultiplier: 1 | 2 | 3 | 4;
  multiplierPulseKey: number;

  // Distance & Progress (Meters)
  distanceMeters: number;
  targetDistanceMeters: number;
  prevMilestoneMeters: number;
  distanceProgressPct: number;
  milestoneCount: number;
  advanceDistance: (deltaMeters: number) => void;

  // Live Play Session Clock
  playElapsedSec: number;
  playElapsedFormatted: string;

  // Utility
  pushNotification: (message: string) => void;
  resetArcadeSystems: () => void;
}

export function useArcadeSystems({
  isGameplayActive,
  isPaused,
  canLaunch,
  remainingBalls,
  gameMode,
  combo,
  onFireBall,
  onBonusTriggeredSound,
  onBonusExpiredSound,
}: UseArcadeSystemsParams): ArcadeSystemsController {
  // Mode A: Custom Shoot
  const [customShotCount, setCustomShotCountState] = useState<number>(3);
  const [customShotsFired, setCustomShotsFired] = useState<number>(0);
  const [customShotsTarget, setCustomShotsTarget] = useState<number>(3);

  // Mode B: Interval Shoot
  const [intervalSeconds, setIntervalSecondsState] = useState<number>(3);
  const [intervalRounds, setIntervalRoundsState] = useState<number>(3);
  const [intervalCurrentRound, setIntervalCurrentRound] = useState<number>(0);
  const [intervalCountdownSec, setIntervalCountdownSec] = useState<number>(0);

  // Mode C: Auto Shoot
  const [autoSpeed, setAutoSpeedState] = useState<AutoShootSpeed>('normal');

  // Active Mode & Status
  const [activeShootMode, setActiveShootMode] = useState<ShootingModeType>(null);
  const [shootStatus, setShootStatus] = useState<
    'Ready' | 'Running' | 'Paused' | 'Completed'
  >('Ready');
  const [notificationText, setNotificationText] = useState<string>(
    'ยินดีต้อนรับสู่ตู้ปาจิงโกะสิบเทพธิดา · พร้อมยิงลูกเหล็กแล้ว'
  );

  // Mode D: Bonus Countdown
  const [bonusActive, setBonusActive] = useState<boolean>(false);
  const [bonusExpired, setBonusExpired] = useState<boolean>(false);
  const [bonusTimeLeftSec, setBonusTimeLeftSec] = useState<number>(0);
  const [bonusMultiplier, setBonusMultiplier] = useState<2 | 3 | 4>(2);
  const [bonusCharges, setBonusCharges] = useState<number>(0);

  // Distance System
  const [distanceMeters, setDistanceMeters] = useState<number>(0);
  const [milestoneIndex, setMilestoneIndex] = useState<number>(0);

  // Session Play Timer
  const [playElapsedSec, setPlayElapsedSec] = useState<number>(0);

  // Multiplier smooth transition key
  const [multiplierPulseKey, setMultiplierPulseKey] = useState<number>(0);
  const prevMultiplierRef = useRef<1 | 2 | 3 | 4>(1);

  // Single-timer refs (guaranteed zero stacking / zero duplicates)
  const shootTimerRef = useRef<number | null>(null);
  const bonusTimerRef = useRef<number | null>(null);
  const activeShootModeRef = useRef<ShootingModeType>(null);
  const canLaunchRef = useRef<boolean>(canLaunch);
  const remainingBallsRef = useRef<number>(remainingBalls);
  const isPausedRef = useRef<boolean>(isPaused);
  const onFireBallRef = useRef(onFireBall);
  const onBonusTriggeredSoundRef = useRef(onBonusTriggeredSound);
  const onBonusExpiredSoundRef = useRef(onBonusExpiredSound);
  const distanceRef = useRef<number>(0);
  const milestoneIndexRef = useRef<number>(0);
  const autoSpeedRef = useRef<AutoShootSpeed>(autoSpeed);
  const bonusActiveRef = useRef<boolean>(false);
  const bonusTimeLeftRef = useRef<number>(0);

  useEffect(() => {
    canLaunchRef.current = canLaunch;
  }, [canLaunch]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
  }, [remainingBalls]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    onFireBallRef.current = onFireBall;
  }, [onFireBall]);

  useEffect(() => {
    onBonusTriggeredSoundRef.current = onBonusTriggeredSound;
  }, [onBonusTriggeredSound]);

  useEffect(() => {
    onBonusExpiredSoundRef.current = onBonusExpiredSound;
  }, [onBonusExpiredSound]);

  useEffect(() => {
    autoSpeedRef.current = autoSpeed;
  }, [autoSpeed]);

  const clearShootTimer = useCallback(() => {
    if (shootTimerRef.current !== null) {
      window.clearInterval(shootTimerRef.current);
      shootTimerRef.current = null;
    }
  }, []);

  const clearBonusTimer = useCallback(() => {
    if (bonusTimerRef.current !== null) {
      window.clearInterval(bonusTimerRef.current);
      bonusTimerRef.current = null;
    }
  }, []);

  const pushNotification = useCallback((message: string) => {
    setNotificationText(message);
  }, []);

  const stopAllShooting = useCallback(
    (reason?: string) => {
      clearShootTimer();
      activeShootModeRef.current = null;
      setActiveShootMode(null);
      setIntervalCountdownSec(0);
      setShootStatus('Ready');
      if (reason) {
        setNotificationText(reason);
      }
    },
    [clearShootTimer]
  );

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      clearShootTimer();
      clearBonusTimer();
    };
  }, [clearShootTimer, clearBonusTimer]);

  // Stop active shooting automatically if gameplay leaves screen or becomes non-launchable
  useEffect(() => {
    if (!isGameplayActive || !canLaunch) {
      if (activeShootModeRef.current !== null) {
        clearShootTimer();
        activeShootModeRef.current = null;
        setActiveShootMode(null);
        setIntervalCountdownSec(0);
        setShootStatus(isPaused ? 'Paused' : 'Ready');
      }
    }
  }, [isGameplayActive, canLaunch, isPaused, clearShootTimer]);

  // Live Play Time Clock (HH:MM:SS) — single interval while actively playing
  useEffect(() => {
    if (!isGameplayActive || isPaused) return;
    const id = window.setInterval(() => {
      setPlayElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isGameplayActive, isPaused]);

  // MODE D: Activate Bonus Mode with single-timer guard (zero side-effects inside state updaters)
  const activateBonusMode = useCallback(
    (durationSec: number, multiplier: 2 | 3 | 4, reason: string) => {
      const safeDuration = Math.max(5, Math.min(180, Math.round(durationSec)));
      clearBonusTimer();
      const wasActive = bonusActiveRef.current;
      bonusActiveRef.current = true;
      bonusTimeLeftRef.current = safeDuration;
      setBonusActive(true);
      setBonusExpired(false);
      setBonusMultiplier((prev) => (wasActive ? (Math.max(prev, multiplier) as 2 | 3 | 4) : multiplier));
      setBonusTimeLeftSec(safeDuration);
      setNotificationText(`โบนัสทำงาน! ตัวคูณ ×${multiplier} (${formatMMSS(safeDuration)}) · ${reason}`);
      onBonusTriggeredSoundRef.current?.();

      bonusTimerRef.current = window.setInterval(() => {
        if (isPausedRef.current) return;
        const nextSec = bonusTimeLeftRef.current - 1;
        if (nextSec <= 0) {
          clearBonusTimer();
          bonusActiveRef.current = false;
          bonusTimeLeftRef.current = 0;
          setBonusTimeLeftSec(0);
          setBonusActive(false);
          setBonusExpired(true);
          setNotificationText('โบนัสหมดเวลาแล้ว · กลับสู่โหมดปกติ');
          onBonusExpiredSoundRef.current?.();
          return;
        }
        bonusTimeLeftRef.current = nextSec;
        setBonusTimeLeftSec(nextSec);
      }, 1000);
    },
    [clearBonusTimer]
  );

  // Trigger earned Bonus Charge manually via BONUS button
  const triggerEarnedBonus = useCallback((): boolean => {
    if (bonusActive) {
      setNotificationText(
        `โหมดโบนัส ×${bonusMultiplier} กำลังทำงานอยู่ (เหลือ ${formatMMSS(bonusTimeLeftSec)})`
      );
      return false;
    }
    if (bonusCharges <= 0) {
      const target = getTargetForMilestoneIndex(milestoneIndexRef.current);
      const remainingM = Math.max(1, target - Math.floor(distanceRef.current));
      setNotificationText(
        `สะสมระยะอีก ${remainingM} เมตร หรือยิงเข้าช่องพิเศษเพื่อปลดล็อกสิทธิ์โบนัส`
      );
      return false;
    }
    const nextMult: 2 | 3 | 4 =
      milestoneIndexRef.current >= 3 ? 4 : milestoneIndexRef.current >= 2 ? 3 : 2;
    setBonusCharges((c) => Math.max(0, c - 1));
    activateBonusMode(20, nextMult, 'เปิดใช้งานสิทธิ์โบนัสสะสม');
    return true;
  }, [bonusActive, bonusCharges, bonusMultiplier, bonusTimeLeftSec, activateBonusMode]);

  // Real Distance Advancement & Automatic Milestone Bonus Activation
  const advanceDistance = useCallback(
    (deltaMeters: number) => {
      if (deltaMeters <= 0) return;
      const nextDist = distanceRef.current + deltaMeters;
      distanceRef.current = nextDist;
      setDistanceMeters(Math.floor(nextDist));

      const currentTarget = getTargetForMilestoneIndex(milestoneIndexRef.current);
      if (nextDist >= currentTarget) {
        const nextIdx = milestoneIndexRef.current + 1;
        milestoneIndexRef.current = nextIdx;
        setMilestoneIndex(nextIdx);
        setBonusCharges((c) => Math.min(5, c + 1));

        const rewardMult: 2 | 3 | 4 = nextIdx >= 3 ? 4 : nextIdx >= 2 ? 3 : 2;
        const rewardDuration = nextIdx >= 3 ? 25 : 20;
        activateBonusMode(
          rewardDuration,
          rewardMult,
          `พิชิตเป้าหมายระยะ ${currentTarget} เมตร!`
        );
      }
    },
    [activateBonusMode]
  );

  // MODE A: CUSTOM SHOOT (1–10 shots, default 3)
  const setCustomShotCount = useCallback((count: number) => {
    const clamped = Math.max(1, Math.min(10, Math.round(count)));
    setCustomShotCountState(clamped);
  }, []);

  const startCustomShoot = useCallback(
    (overrideCount?: number) => {
      try {
        if (!canLaunchRef.current || isPausedRef.current) {
          setNotificationText('ตู้ยังไม่พร้อมยิงในขณะนี้');
          return;
        }
        if (remainingBallsRef.current <= 0) {
          setNotificationText('ลูกเหล็กหมดถาด · กรุณาหยอดเหรียญจำลองเพื่อเติมลูกเหล็ก');
          return;
        }
        const target = Math.max(
          1,
          Math.min(10, Math.round(overrideCount ?? customShotCount))
        );
        clearShootTimer();
        activeShootModeRef.current = 'custom';
        setActiveShootMode('custom');
        setCustomShotsTarget(target);
        setCustomShotsFired(0);
        setShootStatus('Running');
        setNotificationText(`โหมดยิงกำหนดจำนวน · กำลังยิง ${target} ครั้ง`);

        let fired = 0;
        const attemptShot = () => {
          try {
            if (!canLaunchRef.current || isPausedRef.current || remainingBallsRef.current <= 0) {
              clearShootTimer();
              activeShootModeRef.current = null;
              setActiveShootMode(null);
              setShootStatus(remainingBallsRef.current <= 0 ? 'Paused' : 'Ready');
              setNotificationText(
                remainingBallsRef.current <= 0
                  ? `หยุดชั่วคราว (ยิงแล้ว ${fired}/${target} ครั้ง) · ลูกเหล็กหมดถาด`
                  : `หยุดยิงกำหนดจำนวน (${fired}/${target} ครั้ง)`
              );
              return;
            }
            const ok = onFireBallRef.current();
            if (ok) {
              fired += 1;
              setCustomShotsFired(fired);
              if (fired >= target) {
                clearShootTimer();
                activeShootModeRef.current = null;
                setActiveShootMode(null);
                setShootStatus('Completed');
                setNotificationText(`ยิงกำหนดจำนวนครบ ${fired}/${target} ครั้งแล้ว`);
              }
            }
          } catch {
            clearShootTimer();
            activeShootModeRef.current = null;
            setActiveShootMode(null);
            setShootStatus('Ready');
          }
        };

        // Fire first shot immediately for crisp responsiveness
        attemptShot();
        if (fired < target && activeShootModeRef.current === 'custom') {
          shootTimerRef.current = window.setInterval(attemptShot, 195);
        }
      } catch {
        stopAllShooting('เกิดข้อผิดพลาดในโหมดยิงกำหนดจำนวน · รีเซ็ตสถานะแล้ว');
      }
    },
    [customShotCount, clearShootTimer, stopAllShooting]
  );

  // MODE B: INTERVAL SHOOT (default every 3s, 3 rounds, configurable 1-10)
  const setIntervalSeconds = useCallback((sec: number) => {
    setIntervalSecondsState(Math.max(1, Math.min(10, Math.round(sec))));
  }, []);

  const setIntervalRounds = useCallback((rounds: number) => {
    setIntervalRoundsState(Math.max(1, Math.min(10, Math.round(rounds))));
  }, []);

  const startIntervalShoot = useCallback(
    (overrideSec?: number, overrideRounds?: number) => {
      try {
        if (!canLaunchRef.current || isPausedRef.current) {
          setNotificationText('ตู้ยังไม่พร้อมยิงในขณะนี้');
          return;
        }
        if (remainingBallsRef.current <= 0) {
          setNotificationText('ลูกเหล็กหมดถาด · กรุณาหยอดเหรียญจำลองเพื่อเติมลูกเหล็ก');
          return;
        }
        const sec = Math.max(1, Math.min(10, Math.round(overrideSec ?? intervalSeconds)));
        const rounds = Math.max(1, Math.min(10, Math.round(overrideRounds ?? intervalRounds)));

        clearShootTimer();
        activeShootModeRef.current = 'interval';
        setActiveShootMode('interval');
        setShootStatus('Running');
        setIntervalCurrentRound(0);

        let completedRounds = 0;
        let countdown = sec;

        const fireRound = (): boolean => {
          if (!canLaunchRef.current || isPausedRef.current || remainingBallsRef.current <= 0) {
            clearShootTimer();
            activeShootModeRef.current = null;
            setActiveShootMode(null);
            setIntervalCountdownSec(0);
            setShootStatus(remainingBallsRef.current <= 0 ? 'Paused' : 'Ready');
            setNotificationText(
              remainingBallsRef.current <= 0
                ? `หยุดยิงตามช่วงเวลา (${completedRounds}/${rounds} รอบ) · ลูกเหล็กหมดถาด`
                : `หยุดยิงตามช่วงเวลา (${completedRounds}/${rounds} รอบ)`
            );
            return false;
          }
          const ok = onFireBallRef.current();
          if (ok) {
            completedRounds += 1;
            setIntervalCurrentRound(completedRounds);
            if (completedRounds >= rounds) {
              clearShootTimer();
              activeShootModeRef.current = null;
              setActiveShootMode(null);
              setIntervalCountdownSec(0);
              setShootStatus('Completed');
              setNotificationText(`ยิงตามช่วงเวลาครบ ${completedRounds}/${rounds} รอบแล้ว`);
              return false;
            }
            countdown = sec;
            setIntervalCountdownSec(countdown);
            setNotificationText(
              `ยิงรอบที่ ${completedRounds}/${rounds} แล้ว · นัดถัดไปใน ${countdown} วินาที`
            );
          }
          return true;
        };

        // Fire Round 1 right away, then tick every 1s with live countdown
        const keepGoing = fireRound();
        if (keepGoing && activeShootModeRef.current === 'interval') {
          shootTimerRef.current = window.setInterval(() => {
            try {
              if (!canLaunchRef.current || isPausedRef.current) return;
              countdown -= 1;
              if (countdown <= 0) {
                fireRound();
              } else {
                setIntervalCountdownSec(countdown);
                setNotificationText(
                  `โหมดยิงทุก ${sec} วิ (${completedRounds}/${rounds}) · นัดถัดไปใน ${countdown} วิ`
                );
              }
            } catch {
              stopAllShooting('รีเซ็ตตัวจับเวลายิงตามช่วงเวลา');
            }
          }, 1000);
        }
      } catch {
        stopAllShooting('เกิดข้อผิดพลาดในโหมดยิงตามช่วงเวลา · รีเซ็ตสถานะแล้ว');
      }
    },
    [intervalSeconds, intervalRounds, clearShootTimer, stopAllShooting]
  );

  // MODE C: AUTO SHOOT (continuous firing, selectable speed, immediate STOP, zero duplicate timers)
  const startAutoShoot = useCallback(() => {
    try {
      // Strictly prevent duplicate interval if already running in Auto mode
      if (activeShootModeRef.current === 'auto' && shootTimerRef.current !== null) {
        return;
      }
      if (!canLaunchRef.current || isPausedRef.current) {
        setNotificationText('ตู้ยังไม่พร้อมยิงในขณะนี้');
        return;
      }
      if (remainingBallsRef.current <= 0) {
        setNotificationText('ลูกเหล็กหมดถาด · กรุณาหยอดเหรียญจำลองเพื่อเติมลูกเหล็ก');
        return;
      }

      clearShootTimer();
      activeShootModeRef.current = 'auto';
      setActiveShootMode('auto');
      setShootStatus('Running');
      const cfg = AUTO_SPEED_CONFIG[autoSpeedRef.current];
      setNotificationText(`โหมดยิงอัตโนมัติกำลังทำงาน · ความเร็ว: ${cfg.label}`);

      const tick = () => {
        try {
          if (!canLaunchRef.current || isPausedRef.current) {
            return;
          }
          if (remainingBallsRef.current <= 0) {
            clearShootTimer();
            activeShootModeRef.current = null;
            setActiveShootMode(null);
            setShootStatus('Paused');
            setNotificationText('หยุดยิงอัตโนมัติชั่วคราว · ลูกเหล็กหมดถาด');
            return;
          }
          onFireBallRef.current();
        } catch {
          stopAllShooting('รีเซ็ตโหมดยิงอัตโนมัติ');
        }
      };

      tick();
      if (activeShootModeRef.current === 'auto') {
        shootTimerRef.current = window.setInterval(tick, cfg.delayMs);
      }
    } catch {
      stopAllShooting('เกิดข้อผิดพลาดในโหมดยิงอัตโนมัติ · หยุดการทำงานแล้ว');
    }
  }, [clearShootTimer, stopAllShooting]);

  const setAutoSpeed = useCallback(
    (speed: AutoShootSpeed) => {
      autoSpeedRef.current = speed;
      setAutoSpeedState(speed);
      // If Auto Shoot is currently running, cleanly swap the single interval to new cadence
      if (activeShootModeRef.current === 'auto') {
        clearShootTimer();
        const cfg = AUTO_SPEED_CONFIG[speed];
        setNotificationText(`ปรับความเร็วยิงอัตโนมัติเป็น "${cfg.label}"`);
        shootTimerRef.current = window.setInterval(() => {
          if (!canLaunchRef.current || isPausedRef.current) return;
          if (remainingBallsRef.current <= 0) {
            clearShootTimer();
            activeShootModeRef.current = null;
            setActiveShootMode(null);
            setShootStatus('Paused');
            setNotificationText('หยุดยิงอัตโนมัติชั่วคราว · ลูกเหล็กหมดถาด');
            return;
          }
          onFireBallRef.current();
        }, cfg.delayMs);
      }
    },
    [clearShootTimer]
  );

  const toggleAutoShoot = useCallback(() => {
    if (activeShootModeRef.current === 'auto') {
      stopAllShooting('หยุดโหมดยิงอัตโนมัติแล้ว');
    } else {
      startAutoShoot();
    }
  }, [startAutoShoot, stopAllShooting]);

  // Compute Effective Active Multiplier (x1 / x2 / x3 / x4) driven by real game & bonus state
  const activeMultiplier: 1 | 2 | 3 | 4 = (() => {
    let mult: 1 | 2 | 3 | 4 = 1;
    if (gameMode === 'super_fever') mult = 4;
    else if (gameMode === 'fever') mult = 3;
    else if (gameMode === 'character_chance' || combo >= 3) mult = 2;

    if (bonusActive) {
      mult = Math.max(mult, bonusMultiplier) as 1 | 2 | 3 | 4;
    }
    return mult;
  })();

  // Trigger smooth non-blinking pulse key only when activeMultiplier changes
  useEffect(() => {
    if (prevMultiplierRef.current !== activeMultiplier) {
      prevMultiplierRef.current = activeMultiplier;
      setMultiplierPulseKey((k) => k + 1);
    }
  }, [activeMultiplier]);

  // Unified system status priority: Bonus Active > Running > Paused > Bonus Expired > Completed > Ready
  const systemStatus: ArcadeSystemStatus = isPaused
    ? 'Paused'
    : activeShootMode !== null
      ? 'Running'
      : bonusActive
        ? 'Bonus Active'
        : bonusExpired
          ? 'Bonus Expired'
          : shootStatus;

  const targetDistanceMeters = getTargetForMilestoneIndex(milestoneIndex);
  const prevMilestoneMeters =
    milestoneIndex === 0 ? 0 : getTargetForMilestoneIndex(milestoneIndex - 1);
  const span = Math.max(1, targetDistanceMeters - prevMilestoneMeters);
  const distanceProgressPct = Math.max(
    0,
    Math.min(100, ((distanceMeters - prevMilestoneMeters) / span) * 100)
  );

  const resetArcadeSystems = useCallback(() => {
    clearShootTimer();
    clearBonusTimer();
    activeShootModeRef.current = null;
    bonusActiveRef.current = false;
    bonusTimeLeftRef.current = 0;
    distanceRef.current = 0;
    milestoneIndexRef.current = 0;
    setActiveShootMode(null);
    setShootStatus('Ready');
    setCustomShotsFired(0);
    setIntervalCurrentRound(0);
    setIntervalCountdownSec(0);
    setBonusActive(false);
    setBonusExpired(false);
    setBonusTimeLeftSec(0);
    setBonusMultiplier(2);
    setBonusCharges(0);
    setDistanceMeters(0);
    setMilestoneIndex(0);
    setPlayElapsedSec(0);
    setNotificationText('เริ่มรอบใหม่ · ระบบตู้กลไกสุ่มล็อกพร้อมยิงแล้ว');
  }, [clearShootTimer, clearBonusTimer]);

  return {
    activeShootMode,
    systemStatus,
    notificationText,

    customShotCount,
    customShotsFired,
    customShotsTarget,
    setCustomShotCount,
    startCustomShoot,

    intervalSeconds,
    intervalRounds,
    intervalCurrentRound,
    intervalCountdownSec,
    setIntervalSeconds,
    setIntervalRounds,
    startIntervalShoot,

    autoSpeed,
    setAutoSpeed,
    startAutoShoot,
    toggleAutoShoot,
    stopAllShooting,

    bonusActive,
    bonusExpired,
    bonusTimeLeftSec,
    bonusTimeFormatted: formatMMSS(bonusTimeLeftSec),
    bonusMultiplier,
    bonusCharges,
    activateBonusMode,
    triggerEarnedBonus,

    activeMultiplier,
    multiplierPulseKey,

    distanceMeters,
    targetDistanceMeters,
    prevMilestoneMeters,
    distanceProgressPct,
    milestoneCount: milestoneIndex,
    advanceDistance,

    playElapsedSec,
    playElapsedFormatted: formatHHMMSS(playElapsedSec),

    pushNotification,
    resetArcadeSystems,
  };
}

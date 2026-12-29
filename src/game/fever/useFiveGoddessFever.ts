import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../SoundEngine';
import { FiveGoddessFeverMachine } from './FiveGoddessFeverMachine';
import {
  type FeverGameplayEvent,
  type FeverJackpotRecord,
  type FeverMachineSnapshot,
  type FeverTier,
  type GoddessElementId,
} from './types';

interface UseFiveGoddessFeverOptions {
  active: boolean;
  externalPaused: boolean;
  onBonusPointsAwarded?: (points: number, label: string, tier: FeverTier) => void;
  onBonusBallsAwarded?: (balls: number, label: string) => void;
  onJackpotTriggered?: (jackpot: FeverJackpotRecord) => void;
  onGoddessUnlocked?: (elementId: GoddessElementId, unlockedCount: number) => void;
  onStateChanged?: (snapshot: FeverMachineSnapshot) => void;
}

export interface FiveGoddessFeverController {
  snapshot: FeverMachineSnapshot;
  recordEvent: (event: FeverGameplayEvent) => { accepted: boolean; bonusPoints: number };
  toggleSelectGoddess: (elementId: GoddessElementId) => { ok: boolean; reason: string };
  confirmGoddessSelection: () => void;
  skipAnimation: () => void;
  togglePause: () => void;
  resetForNewRound: (seed?: number) => void;
  isOverlayVisible: boolean;
}

export function useFiveGoddessFever({
  active,
  externalPaused,
  onBonusPointsAwarded,
  onBonusBallsAwarded,
  onJackpotTriggered,
  onGoddessUnlocked,
  onStateChanged,
}: UseFiveGoddessFeverOptions): FiveGoddessFeverController {
  const machineRef = useRef<FiveGoddessFeverMachine | null>(null);
  if (!machineRef.current) {
    machineRef.current = new FiveGoddessFeverMachine({ persist: true });
  }

  const [snapshot, setSnapshot] = useState<FeverMachineSnapshot>(() =>
    machineRef.current!.getSnapshot()
  );

  const callbacksRef = useRef({
    onBonusPointsAwarded,
    onBonusBallsAwarded,
    onJackpotTriggered,
    onGoddessUnlocked,
    onStateChanged,
  });

  useEffect(() => {
    callbacksRef.current = {
      onBonusPointsAwarded,
      onBonusBallsAwarded,
      onJackpotTriggered,
      onGoddessUnlocked,
      onStateChanged,
    };
  }, [
    onBonusPointsAwarded,
    onBonusBallsAwarded,
    onJackpotTriggered,
    onGoddessUnlocked,
    onStateChanged,
  ]);

  useEffect(() => {
    const machine = machineRef.current!;
    return machine.subscribe((evt) => {
      if (evt.type === 'state_changed') {
        setSnapshot(evt.snapshot);
        callbacksRef.current.onStateChanged?.(evt.snapshot);

        if (evt.to === 'FEVER_START') {
          soundEngine.playFeverActivate();
        } else if (evt.to === 'SUPER_FEVER_START') {
          soundEngine.playSuperFeverActivate();
        } else if (evt.to === 'OVERDRIVE_START') {
          soundEngine.playGoddessOverdriveFanfare();
        } else if (evt.to === 'JACKPOT') {
          soundEngine.playSuperFeverMaxCelebration();
        }
      } else if (evt.type === 'goddess_unlocked') {
        setSnapshot(evt.snapshot);
        soundEngine.playGoddessElementUnlock(evt.elementId);
        callbacksRef.current.onGoddessUnlocked?.(evt.elementId, evt.unlockedCount);
      } else if (evt.type === 'selection_changed') {
        setSnapshot(evt.snapshot);
      } else if (evt.type === 'bonus_balls_awarded') {
        setSnapshot(evt.snapshot);
        soundEngine.playBallDispense(evt.balls);
        callbacksRef.current.onBonusBallsAwarded?.(evt.balls, evt.label);
      } else if (evt.type === 'bonus_awarded') {
        setSnapshot(evt.snapshot);
        callbacksRef.current.onBonusPointsAwarded?.(evt.points, evt.label, evt.tier);
      } else if (evt.type === 'jackpot_triggered') {
        setSnapshot(evt.snapshot);
        callbacksRef.current.onJackpotTriggered?.(evt.jackpot);
      } else if (evt.type === 'energy_changed') {
        setSnapshot(evt.snapshot);
      }
    });
  }, []);

  const needsTimerLoop =
    active && !externalPaused && !snapshot.paused && snapshot.state !== 'IDLE';

  useEffect(() => {
    const machine = machineRef.current!;
    if (!needsTimerLoop) return;

    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const frame = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;
      machine.tick(dt);
      uiSyncAccum += dt;

      if (uiSyncAccum >= 120) {
        uiSyncAccum = 0;
        setSnapshot(machine.getSnapshot());
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [needsTimerLoop]);

  const recordEvent = useCallback((event: FeverGameplayEvent) => {
    return machineRef.current!.recordGameplayEvent(event);
  }, []);

  const toggleSelectGoddess = useCallback((elementId: GoddessElementId) => {
    const machine = machineRef.current!;
    soundEngine.ensureContext();
    const res = machine.toggleSelectGoddess(elementId);
    if (res.ok) {
      soundEngine.playCharacterSelect();
    } else {
      soundEngine.playUiClick();
    }
    setSnapshot(machine.getSnapshot());
    return { ok: res.ok, reason: res.reason };
  }, []);

  const confirmGoddessSelection = useCallback(() => {
    const machine = machineRef.current!;
    soundEngine.ensureContext();
    soundEngine.playBonusActivate();
    if (machine.confirmGoddessSelection()) {
      setSnapshot(machine.getSnapshot());
    }
  }, []);

  const skipAnimation = useCallback(() => {
    const machine = machineRef.current!;
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    if (machine.skipAnimation()) {
      setSnapshot(machine.getSnapshot());
    }
  }, []);

  const togglePause = useCallback(() => {
    const machine = machineRef.current!;
    soundEngine.playUiClick();
    const snap = machine.getSnapshot();
    if (snap.paused) {
      machine.resume();
    } else {
      machine.pause();
    }
    setSnapshot(machine.getSnapshot());
  }, []);

  const resetForNewRound = useCallback((seed?: number) => {
    const machine = machineRef.current!;
    machine.resetForNewRound(seed);
    setSnapshot(machine.getSnapshot());
  }, []);

  const isOverlayVisible =
    snapshot.state === 'FEVER_START' ||
    snapshot.state === 'SUPER_FEVER_START' ||
    snapshot.state === 'OVERDRIVE_START' ||
    snapshot.state === 'JACKPOT';

  return {
    snapshot,
    recordEvent,
    toggleSelectGoddess,
    confirmGoddessSelection,
    skipAnimation,
    togglePause,
    resetForNewRound,
    isOverlayVisible,
  };
}

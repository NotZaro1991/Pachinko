import { useCallback, useRef, useState } from 'react';
import {
  createFreeGameRoundId,
  FREE_GAME_MAP,
  FREE_GAME_MAX_REWARD_MAP,
  type FreeGameHistoryRecord,
  type FreeGameId,
  type FreeGameOutcome,
  type FreeGameScoreInterface,
} from './types';

export type FreeGameZonePhase = 'lobby' | 'playing' | 'result';

interface UseFreeGameZoneParams {
  initialHistory: FreeGameHistoryRecord[];
  scoreInterface: FreeGameScoreInterface;
  welcomeMessage?: string;
  onPlaySuccessSfx?: (tier: FreeGameOutcome['tier']) => void;
}

export interface FreeGameZoneState {
  phase: FreeGameZonePhase;
  selectedGameId: FreeGameId | null;
  currentRoundId: string;
  latestOutcome: FreeGameOutcome | null;
  scoreBeforeRound: number | null;
  scoreAfterRound: number | null;
  sessionPointsEarned: number;
  sessionRoundsPlayed: number;
  history: FreeGameHistoryRecord[];
  submitting: boolean;
  errorMessage: string | null;
  assistantMessage: string;
  selectGame: (gameId: FreeGameId) => void;
  playAgain: () => void;
  returnToLobby: () => void;
  completeRound: (outcome: FreeGameOutcome) => Promise<void>;
  setHistory: (records: FreeGameHistoryRecord[]) => void;
  clearError: () => void;
}

export function useFreeGameZone({
  initialHistory,
  scoreInterface,
  welcomeMessage,
  onPlaySuccessSfx,
}: UseFreeGameZoneParams): FreeGameZoneState {
  const [phase, setPhase] = useState<FreeGameZonePhase>('lobby');
  const [selectedGameId, setSelectedGameId] = useState<FreeGameId | null>(null);
  const [currentRoundId, setCurrentRoundId] = useState<string>('');
  const [latestOutcome, setLatestOutcome] = useState<FreeGameOutcome | null>(null);
  const [scoreBeforeRound, setScoreBeforeRound] = useState<number | null>(null);
  const [scoreAfterRound, setScoreAfterRound] = useState<number | null>(null);
  const [sessionPointsEarned, setSessionPointsEarned] = useState<number>(0);
  const [sessionRoundsPlayed, setSessionRoundsPlayed] = useState<number>(0);
  const [history, setHistory] = useState<FreeGameHistoryRecord[]>(initialHistory);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [assistantMessage, setAssistantMessage] = useState<string>(
    welcomeMessage ||
      'ยินดีต้อนรับสู่โซนมินิเกมนีออนทั้ง 6 แบบ! เล่นจบรับแต้มเข้ากระเป๋าแล้วกลับไปยิงลูกเหล็กต่อได้ทันทีค่ะ'
  );

  // Strict single-claim idempotency guard: prevents double clicks & duplicate score awards
  const claimedRoundIdsRef = useRef<Set<string>>(new Set());
  const submittingLockRef = useRef<boolean>(false);

  const selectGame = useCallback((gameId: FreeGameId) => {
    const def = FREE_GAME_MAP[gameId];
    setSelectedGameId(gameId);
    setCurrentRoundId(createFreeGameRoundId(gameId));
    setLatestOutcome(null);
    setScoreBeforeRound(null);
    setScoreAfterRound(null);
    setErrorMessage(null);
    setPhase('playing');
    setAssistantMessage(`${def.thaiName}: ${def.howToPlay}`);
  }, []);

  const playAgain = useCallback(() => {
    if (!selectedGameId || submittingLockRef.current) return;
    const def = FREE_GAME_MAP[selectedGameId];
    setCurrentRoundId(createFreeGameRoundId(selectedGameId));
    setLatestOutcome(null);
    setScoreBeforeRound(null);
    setScoreAfterRound(null);
    setErrorMessage(null);
    setPhase('playing');
    setAssistantMessage(`เริ่มรอบใหม่ของ ${def.thaiName} แล้ว ขอให้โชคดีนะคะ!`);
  }, [selectedGameId]);

  const returnToLobby = useCallback(() => {
    if (submittingLockRef.current) return;
    setPhase('lobby');
    setSelectedGameId(null);
    setLatestOutcome(null);
    setScoreBeforeRound(null);
    setScoreAfterRound(null);
    setErrorMessage(null);
    setAssistantMessage('เลือกมินิเกมนีออนที่ชอบทั้ง 6 แบบ หรือกลับไปยิงลูกเหล็กต่อที่ตู้ปาจิงโกะได้เลยค่ะ');
  }, []);

  const completeRound = useCallback(
    async (rawOutcome: FreeGameOutcome) => {
      // Idempotency guard: reject duplicate submission for the same roundId
      if (
        !rawOutcome.roundId ||
        claimedRoundIdsRef.current.has(rawOutcome.roundId) ||
        submittingLockRef.current
      ) {
        return;
      }

      claimedRoundIdsRef.current.add(rawOutcome.roundId);
      submittingLockRef.current = true;
      setSubmitting(true);
      setErrorMessage(null);

      const perGameMax = FREE_GAME_MAX_REWARD_MAP[rawOutcome.gameId] ?? 800;
      const safePoints = Math.max(0, Math.min(perGameMax, Math.round(rawOutcome.points)));
      const outcome: FreeGameOutcome = {
        ...rawOutcome,
        points: safePoints,
      };

      try {
        const res = await scoreInterface.awardMiniGamePoints(outcome);
        setLatestOutcome(outcome);
        setScoreBeforeRound(res.previousTotalPoints);
        setScoreAfterRound(res.updatedTotalPoints);
        setPhase('result');

        if (!res.duplicate) {
          setSessionPointsEarned((prev) => prev + outcome.points);
          setSessionRoundsPlayed((prev) => prev + 1);
          const newEntry: FreeGameHistoryRecord = {
            id: outcome.roundId,
            roundId: outcome.roundId,
            userId: 'current',
            gameId: outcome.gameId,
            gameTitle: outcome.gameTitle,
            points: outcome.points,
            tier: outcome.tier,
            summary: outcome.summary,
            createdAtMs: outcome.createdAtMs,
          };
          setHistory((prev) => {
            if (prev.some((h) => h.roundId === outcome.roundId)) return prev;
            return [newEntry, ...prev].slice(0, 30);
          });
        }

        onPlaySuccessSfx?.(outcome.tier);

        if (res.error) {
          setErrorMessage(res.error);
        }

        if (outcome.tier === 'jackpot') {
          setAssistantMessage(
            `สุดยอดแจ็กพอต! รับไปเลย +${outcome.points.toLocaleString()} แต้ม เข้ากระเป๋าคะแนนเรียบร้อยค่ะ!`
          );
        } else if (outcome.tier === 'great') {
          setAssistantMessage(
            `ยอดเยี่ยมมาก! คุณได้รับ +${outcome.points.toLocaleString()} แต้มจาก ${outcome.gameTitle} ค่ะ`
          );
        } else if (outcome.points > 0) {
          setAssistantMessage(
            `จบเกมเรียบร้อย! รับ +${outcome.points.toLocaleString()} แต้ม ลองเล่นอีกครั้งหรือกลับไปยิงลูกเหล็กต่อได้เลยค่ะ`
          );
        } else {
          setAssistantMessage(
            `รอบนี้พลาดเป้านิดเดียวค่ะ (+0 แต้ม) กดเล่นอีกครั้งเพื่อแก้มือได้เลยนะคะ!`
          );
        }
      } catch (err) {
        setLatestOutcome(outcome);
        setPhase('result');
        setErrorMessage(
          err instanceof Error
            ? `เกิดข้อผิดพลาดขณะบันทึกคะแนน: ${err.message}`
            : 'ไม่สามารถบันทึกคะแนนลงฐานข้อมูลได้ในขณะนี้'
        );
      } finally {
        submittingLockRef.current = false;
        setSubmitting(false);
      }
    },
    [scoreInterface, onPlaySuccessSfx]
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  return {
    phase,
    selectedGameId,
    currentRoundId,
    latestOutcome,
    scoreBeforeRound,
    scoreAfterRound,
    sessionPointsEarned,
    sessionRoundsPlayed,
    history,
    submitting,
    errorMessage,
    assistantMessage,
    selectGame,
    playAgain,
    returnToLobby,
    completeRound,
    setHistory,
    clearError,
  };
}

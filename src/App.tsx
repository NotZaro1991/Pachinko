import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BonusChallengeModal } from './components/BonusChallengeModal';
import { CabinetCustomizationModal } from './components/CabinetCustomizationModal';
import { CabinetLighting } from './components/CabinetLighting';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeverStageScreen } from './components/FeverStageScreen';
import type { PachinkoBoardHandle } from './components/PachinkoBoard';
import { SuperFeverScreen } from './components/SuperFeverScreen';
import {
  CABINET_SKILLS,
  CABINET_SKILL_MAP,
  NEON_CABINET_TITLES,
  NEON_PALETTES,
  NEON_PALETTE_MAP,
  NEON_TITLE_MAP,
  loadCabinetCustomization,
  saveCabinetCustomization,
  type CabinetSkillId,
  type NeonPaletteId,
} from './data/cabinetCustomization';
import { DEFAULT_GAME_CONFIG, GODDESS_MAP } from './data/characters';
import { auth } from './firebase';
import { selectRandomCabinetId } from './game/cabinets/cabinetConfigs';
import type { CabinetId, RoundLedgerSnapshot, RoundState } from './game/cabinets/types';
import { soundEngine } from './game/SoundEngine';
import { useArcadeSystems } from './hooks/useArcadeSystems';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import { CharacterSelectScreen } from './screens/CharacterSelectScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { RankingScreen } from './screens/RankingScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  fetchLeaderboard,
  fetchPlayerSessions,
  isBootstrappedAdmin,
  loadAudioSettings,
  loadGameConfig,
  loadGuestHistory,
  loadGuestProfile,
  loadOrCreatePlayerProfile,
  saveAudioSettings,
  saveGuestProfile,
  signInWithGoogle,
  signOutAccount,
  updatePlayerDisplayName,
  updateSelectedCharacter,
  validateAndRecordSession,
} from './services/gameStore';
import type {
  AudioSettings,
  BonusChallengeRecord,
  CharacterId,
  EnvironmentWorldId,
  GameConfig,
  GameMode,
  GateType,
  GoddessCharacter,
  LeaderboardEntry,
  LightingMode,
  PhysicsGateEvent,
  PlayerProfile,
  ScreenId,
  SessionResult,
} from './types/game';

function PachinkoArcadeApp() {
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadGuestProfile());
  const [config, setConfig] = useState<GameConfig>(DEFAULT_GAME_CONFIG);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [activeWorld, setActiveWorld] = useState<EnvironmentWorldId>('aquarium');
  const [celebrationSignal, setCelebrationSignal] = useState(0);
  const [lightingErrorFlash, setLightingErrorFlash] = useState(false);
  const [lowLightMode, setLowLightMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pachinko_low_light_mode') === '1';
    } catch {
      return false;
    }
  });

  // 10 Switchable Cabinet Skills + 30 Neon Sign Cabinet Titles + 5 Neon Lighting Palettes
  const initialCustom = loadCabinetCustomization();
  const [activeSkillId, setActiveSkillId] = useState<CabinetSkillId>(initialCustom.skillId);
  const [activeNeonTitleId, setActiveNeonTitleId] = useState<string>(initialCustom.neonTitleId);
  const [activeNeonPaletteId, setActiveNeonPaletteId] = useState<NeonPaletteId>(
    initialCustom.neonPaletteId
  );
  const [customModalTab, setCustomModalTab] = useState<'titles' | 'skills' | null>(null);

  // Leaderboard & History state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [history, setHistory] = useState<SessionResult[]>(() => loadGuestHistory());
  const [historyLoading, setHistoryLoading] = useState(false);

  // Gameplay & Physics Session State (Locked Random Cabinet 1..10 + Strict End-of-Round Scoring)
  const boardRef = useRef<PachinkoBoardHandle | null>(null);
  const [lockedCabinetId, setLockedCabinetId] = useState<CabinetId>(() => selectRandomCabinetId());
  const [roundState, setRoundState] = useState<RoundState>('LOCKED_READY');
  const [ledgerSnapshot, setLedgerSnapshot] = useState<RoundLedgerSnapshot | null>(null);
  const [finalRoundLedger, setFinalRoundLedger] = useState<RoundLedgerSnapshot | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('normal');
  const [modeTimeLeft, setModeTimeLeft] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [liveSessionScore, setLiveSessionScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [feverGauge, setFeverGauge] = useState(0);
  const [remainingBalls, setRemainingBalls] = useState(DEFAULT_GAME_CONFIG.startingBalls);
  const [ballsLaunched, setBallsLaunched] = useState(0);
  const [activeBalls, setActiveBalls] = useState(0);
  const [coinsInserted, setCoinsInserted] = useState(0);
  const [ballsPerCoin, setBallsPerCoin] = useState(50);
  const [releaseCount, setReleaseCount] = useState(15);
  const [queuedReleaseBalls, setQueuedReleaseBalls] = useState(0);
  const [windmillSpeed, setWindmillSpeed] = useState(1.5);
  const [launchPower, setLaunchPower] = useState(64);
  const [stageDialogue, setStageDialogue] = useState('');
  const [recentEvents, setRecentEvents] = useState<PhysicsGateEvent[]>([]);
  const [bonusModalOpen, setBonusModalOpen] = useState(false);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [submittingSession, setSubmittingSession] = useState(false);
  const [reactionTick, setReactionTick] = useState(0);
  const [lastHitGateType, setLastHitGateType] = useState<GateType | null>(null);

  // Authoritative session refs for physics callbacks & single-execution end-of-round scoring lock
  const gateEventsRef = useRef<PhysicsGateEvent[]>([]);
  const collectionEventsRef = useRef<Array<{ ballId: number; channelId: string; points: number }>>(
    []
  );
  const bonusRecordsRef = useRef<BonusChallengeRecord[]>([]);
  const roundScoringLockRef = useRef<boolean>(false);
  const roundStateRef = useRef<RoundState>('LOCKED_READY');
  const lastHitTimeRef = useRef<number>(0);
  const lastCoinInsertAtRef = useRef<number>(0);
  const feverCountRef = useRef<number>(0);
  const superFeverCountRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const gameModeRef = useRef<GameMode>('normal');
  const sessionScoreRef = useRef<number>(0);
  const ballsLaunchedRef = useRef<number>(0);
  const feverGaugeRef = useRef<number>(0);
  const remainingBallsRef = useRef<number>(remainingBalls);
  const activeSkillIdRef = useRef<CabinetSkillId>(activeSkillId);
  const lastCollisionDistanceAtRef = useRef<number>(0);
  const arcadeDistanceRef = useRef<(m: number) => void>(() => {});
  const arcadeBonusRef = useRef<(d: number, m: 2 | 3 | 4, r: string) => void>(() => {});
  const arcadeNotifyRef = useRef<(msg: string) => void>(() => {});
  const arcadeResetRef = useRef<() => void>(() => {});
  const arcadeStopRef = useRef<(reason?: string) => void>(() => {});

  const activeGoddess = GODDESS_MAP[profile.selectedCharacterId] || GODDESS_MAP.sakura;
  const activeSkill = CABINET_SKILL_MAP[activeSkillId] || CABINET_SKILLS[0];
  const activeNeonTitle = NEON_TITLE_MAP[activeNeonTitleId] || NEON_CABINET_TITLES[0];
  const activeNeonPalette = NEON_PALETTE_MAP[activeNeonPaletteId] || NEON_PALETTES[0];
  const isAdmin = profile.role === 'admin' || isBootstrappedAdmin(firebaseUser);

  // Persist Cabinet Skill, Neon Title & Neon Palette whenever changed
  useEffect(() => {
    activeSkillIdRef.current = activeSkillId;
    saveCabinetCustomization({
      skillId: activeSkillId,
      neonTitleId: activeNeonTitleId,
      neonPaletteId: activeNeonPaletteId,
    });
  }, [activeSkillId, activeNeonTitleId, activeNeonPaletteId]);

  // Keep refs synchronized
  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  useEffect(() => {
    sessionScoreRef.current = sessionScore;
  }, [sessionScore]);

  useEffect(() => {
    ballsLaunchedRef.current = ballsLaunched;
  }, [ballsLaunched]);

  useEffect(() => {
    feverGaugeRef.current = feverGauge;
  }, [feverGauge]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
  }, [remainingBalls]);

  useEffect(() => {
    roundStateRef.current = roundState;
  }, [roundState]);

  // Apply sound settings
  useEffect(() => {
    soundEngine.updateSettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Persist Low-Light eye-comfort mode preference
  useEffect(() => {
    try {
      window.localStorage.setItem('pachinko_low_light_mode', lowLightMode ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }, [lowLightMode]);

  // Load live game config from Firestore
  useEffect(() => {
    void loadGameConfig().then((cfg) => {
      setConfig(cfg);
      setRemainingBalls((prev) => (ballsLaunchedRef.current === 0 ? cfg.startingBalls : prev));
    });
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const cloudProfile = await loadOrCreatePlayerProfile(user);
          setProfile(cloudProfile);
        } catch {
          setLightingErrorFlash(true);
          window.setTimeout(() => setLightingErrorFlash(false), 1800);
        }
      } else {
        setProfile(loadGuestProfile());
        setHistory(loadGuestHistory());
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Initialize stage dialogue when character changes
  useEffect(() => {
    setStageDialogue(activeGoddess.dialogues.greeting);
  }, [activeGoddess.id, activeGoddess.dialogues.greeting]);

  // Sync ambient world soundscape
  useEffect(() => {
    soundEngine.startAmbientWorld(activeWorld);
    return () => {
      soundEngine.stopAmbientWorld();
    };
  }, [activeWorld]);

  useEffect(() => {
    if (screen === 'gameplay') {
      if (gameMode === 'super_fever') soundEngine.startBgm('super_fever');
      else if (gameMode === 'fever') soundEngine.startBgm('fever');
      else soundEngine.startBgm('normal');
    } else if (screen === 'fever') {
      soundEngine.startBgm('fever');
    } else if (screen === 'super_fever') {
      soundEngine.startBgm('super_fever');
    } else {
      soundEngine.stopBgm();
    }
  }, [screen, gameMode]);

  // Timed mode countdown (Character Chance, Fever, Super Fever)
  useEffect(() => {
    if (screen !== 'gameplay' || bonusModalOpen || customModalTab !== null) return;
    if (gameMode !== 'character_chance' && gameMode !== 'fever' && gameMode !== 'super_fever') {
      return;
    }
    if (modeTimeLeft <= 0) {
      setGameMode('normal');
      setStageDialogue(activeGoddess.dialogues.greeting);
      return;
    }
    const timer = window.setInterval(() => {
      setModeTimeLeft((t) => {
        if (t <= 1) {
          setGameMode('normal');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, bonusModalOpen, customModalTab, gameMode, modeTimeLeft, activeGoddess.dialogues.greeting]);

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    try {
      const data = await fetchLeaderboard();
      setLeaderboard(data);
    } catch (err) {
      setLeaderboardError(err instanceof Error ? err.message : 'ไม่สามารถโหลดตารางอันดับได้');
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    if (!firebaseUser || profile.isGuest) {
      setHistory(loadGuestHistory());
      return;
    }
    setHistoryLoading(true);
    try {
      const list = await fetchPlayerSessions(firebaseUser.uid);
      setHistory(list);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [firebaseUser, profile.isGuest]);

  useEffect(() => {
    if (screen === 'ranking' && authReady) {
      void refreshLeaderboard();
    } else if (screen === 'profile' && authReady) {
      void refreshHistory();
    }
  }, [screen, authReady, refreshLeaderboard, refreshHistory]);

  const resetSession = useCallback(
    (randomizeCabinet: boolean) => {
      roundScoringLockRef.current = false;
      gateEventsRef.current = [];
      collectionEventsRef.current = [];
      bonusRecordsRef.current = [];
      lastHitTimeRef.current = 0;
      feverCountRef.current = 0;
      superFeverCountRef.current = 0;
      comboRef.current = 0;
      setGameMode('normal');
      setModeTimeLeft(0);
      setSessionScore(0);
      setLiveSessionScore(0);
      setCombo(0);
      setMaxCombo(0);
      setFeverGauge(0);
      setRemainingBalls(config.startingBalls);
      setBallsLaunched(0);
      setActiveBalls(0);
      setQueuedReleaseBalls(0);
      setRecentEvents([]);
      setBonusModalOpen(false);
      setLedgerSnapshot(null);
      setRoundState('LOCKED_READY');
      setStageDialogue(activeGoddess.dialogues.select);
      arcadeResetRef.current();

      if (randomizeCabinet) {
        // Strictly select a new random cabinet (1..10) ONLY when starting a new round after completion
        setLockedCabinetId((prev) => selectRandomCabinetId(prev));
      } else {
        boardRef.current?.resetBoard();
      }
      boardRef.current?.setAcceptingLaunches(true);
      boardRef.current?.setSafeParkingMode(false);
    },
    [config.startingBalls, activeGoddess.dialogues.select]
  );

  const handleStartPlay = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    if (roundStateRef.current === 'RESULT') {
      resetSession(true);
    } else if (ballsLaunchedRef.current === 0 && sessionScoreRef.current === 0) {
      setRemainingBalls(config.startingBalls);
    }
    setScreen('gameplay');
  }, [config.startingBalls, resetSession]);

  const handlePlayAgain = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    // Previous round is fully complete -> randomly lock a brand-new mechanical cabinet (1..10)
    resetSession(true);
    setScreen('gameplay');
  }, [resetSession]);

  const handleSelectCharacter = useCallback(
    async (id: CharacterId) => {
      soundEngine.ensureContext();
      soundEngine.playCharacterSelect();
      const nextProfile = { ...profile, selectedCharacterId: id };
      setProfile(nextProfile);
      const targetGoddess = GODDESS_MAP[id];
      if (targetGoddess) {
        setActiveWorld(targetGoddess.worldId);
      }
      if (profile.isGuest || !firebaseUser) {
        saveGuestProfile(nextProfile);
      } else {
        await updateSelectedCharacter(firebaseUser.uid, id);
      }
    },
    [profile, firebaseUser]
  );

  const handlePlayWithCharacter = useCallback(
    async (id: CharacterId) => {
      await handleSelectCharacter(id);
      // Never re-randomize cabinet mid-round; only randomize if previous round reached RESULT
      if (roundStateRef.current === 'RESULT') {
        resetSession(true);
      }
      setScreen('gameplay');
    },
    [handleSelectCharacter, resetSession]
  );

  const handleLaunchBall = useCallback((): boolean => {
    soundEngine.ensureContext();
    if (
      roundStateRef.current === 'WAITING_FOR_BALLS' ||
      roundStateRef.current === 'SCORING' ||
      roundStateRef.current === 'RESULT'
    ) {
      return false;
    }
    if (remainingBallsRef.current <= 0) return false;
    const launched = boardRef.current?.launchBall(launchPower) ?? false;
    if (launched) {
      if (roundStateRef.current === 'LOCKED_READY' || roundStateRef.current === 'IDLE') {
        setRoundState('ACTIVE_PLAY');
      }
      remainingBallsRef.current = Math.max(0, remainingBallsRef.current - 1);
      setRemainingBalls(remainingBallsRef.current);
      setBallsLaunched((b) => b + 1);
      soundEngine.playLaunch((launchPower - 30) / 70);
      arcadeDistanceRef.current(2);
    }
    return launched;
  }, [launchPower]);

  const handleLaunchBallRef = useRef(handleLaunchBall);
  useEffect(() => {
    handleLaunchBallRef.current = handleLaunchBall;
  }, [handleLaunchBall]);

  // Special Shooting Modes (Custom / Interval / Auto / Bonus), Multiplier x2-x4, Distance & Bonus Countdown
  const arcade = useArcadeSystems({
    isGameplayActive: screen === 'gameplay',
    isPaused: bonusModalOpen || submittingSession || customModalTab !== null,
    canLaunch:
      roundState !== 'WAITING_FOR_BALLS' &&
      roundState !== 'SCORING' &&
      roundState !== 'RESULT',
    remainingBalls,
    gameMode,
    combo,
    onFireBall: () => handleLaunchBallRef.current(),
    onBonusTriggeredSound: () => soundEngine.playBonusActivate(),
    onBonusExpiredSound: () => soundEngine.playUiClick(),
  });

  useEffect(() => {
    arcadeDistanceRef.current = arcade.advanceDistance;
    arcadeBonusRef.current = arcade.activateBonusMode;
    arcadeNotifyRef.current = arcade.pushNotification;
    arcadeResetRef.current = arcade.resetArcadeSystems;
    arcadeStopRef.current = arcade.stopAllShooting;
  }, [
    arcade.advanceDistance,
    arcade.activateBonusMode,
    arcade.pushNotification,
    arcade.resetArcadeSystems,
    arcade.stopAllShooting,
  ]);

  const handleInsertCoin = useCallback(() => {
    const now = performance.now();
    // Authoritative anti-duplicate-credit guard (260ms minimum interval)
    if (now - lastCoinInsertAtRef.current < 260) return;
    lastCoinInsertAtRef.current = now;

    soundEngine.ensureContext();
    soundEngine.playCoinInsert();
    soundEngine.playBallDispense(ballsPerCoin);
    setCoinsInserted((c) => c + 1);
    setRemainingBalls((r) => r + ballsPerCoin);
  }, [ballsPerCoin]);

  const handleStartBallRelease = useCallback((count: number) => {
    soundEngine.ensureContext();
    if (
      roundStateRef.current === 'WAITING_FOR_BALLS' ||
      roundStateRef.current === 'SCORING' ||
      roundStateRef.current === 'RESULT'
    ) {
      return;
    }
    if (remainingBallsRef.current <= 0) return;
    const toRelease = Math.max(1, Math.min(200, Math.min(count, remainingBallsRef.current)));
    setQueuedReleaseBalls(toRelease);
  }, []);

  const isBatchActive = queuedReleaseBalls > 0;

  // Bug Fix: Stable controlled batch release loop with zero per-ball interval teardown + Rapid Storm 2× boost!
  useEffect(() => {
    if (
      screen !== 'gameplay' ||
      bonusModalOpen ||
      submittingSession ||
      customModalTab !== null ||
      roundState === 'WAITING_FOR_BALLS' ||
      roundState === 'SCORING' ||
      roundState === 'RESULT'
    ) {
      return;
    }
    if (!isBatchActive) return;

    const intervalMs = activeSkillId === 'rapid_storm' ? 82 : 128;
    const timer = window.setInterval(() => {
      if (remainingBallsRef.current <= 0) {
        setQueuedReleaseBalls(0);
        return;
      }
      const fired = handleLaunchBallRef.current();
      if (fired) {
        setQueuedReleaseBalls((q) => Math.max(0, q - 1));
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    screen,
    bonusModalOpen,
    submittingSession,
    customModalTab,
    roundState,
    isBatchActive,
    activeSkillId,
  ]);

  const handleQuickCycleSkill = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    const idx = CABINET_SKILLS.findIndex((s) => s.id === activeSkillId);
    const next = CABINET_SKILLS[(idx + 1) % CABINET_SKILLS.length];
    setActiveSkillId(next.id);
  }, [activeSkillId]);

  const handleCycleNeonPalette = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    const idx = NEON_PALETTES.findIndex((p) => p.id === activeNeonPaletteId);
    const next = NEON_PALETTES[(idx + 1) % NEON_PALETTES.length];
    setActiveNeonPaletteId(next.id);
  }, [activeNeonPaletteId]);

  const handleGateScored = useCallback(
    (payload: { ballId: number; gateType: GateType; gateLabel: string; x: number; y: number }) => {
      const now = Date.now();
      const delta = lastHitTimeRef.current === 0 ? 0 : now - lastHitTimeRef.current;
      lastHitTimeRef.current = now;

      const nextCombo = delta <= 6000 ? comboRef.current + 1 : 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));

      const currentMode = gameModeRef.current;
      const modeAtHit: PhysicsGateEvent['modeAtHit'] =
        currentMode === 'super_fever'
          ? 'super_fever'
          : currentMode === 'fever'
            ? 'fever'
            : currentMode === 'character_chance'
              ? 'character_chance'
              : 'normal';

      const basePoints = config.scores[payload.gateType];
      const modeMult =
        modeAtHit === 'super_fever'
          ? 3
          : modeAtHit === 'fever'
            ? 2
            : modeAtHit === 'character_chance'
              ? 1.5
              : 1;

      // Apply Cabinet Skill score bonuses
      const skillScoreMult =
        activeSkillIdRef.current === 'divine_score'
          ? 1.5
          : activeSkillIdRef.current === 'golden_giant'
            ? 1.25
            : 1;

      const comboBonus = Math.min(nextCombo - 1, 10) * 5;
      const awardedPoints = Math.round(basePoints * modeMult * skillScoreMult) + comboBonus;

      const eventRecord: PhysicsGateEvent = {
        ballId: payload.ballId,
        gateType: payload.gateType,
        gateLabel: payload.gateLabel,
        basePoints,
        awardedPoints,
        modeAtHit,
        comboAtHit: nextCombo,
        timestamp: now,
        x: payload.x,
        y: payload.y,
      };

      gateEventsRef.current = [...gateEventsRef.current, eventRecord];
      setLiveSessionScore((s) => s + awardedPoints);
      setRecentEvents((prev) => [eventRecord, ...prev].slice(0, 20));
      setLastHitGateType(payload.gateType);
      setReactionTick((t) => t + 1);
      soundEngine.playGateHit(payload.gateType);

      const gateDistGain =
        payload.gateType === 'super'
          ? 30
          : payload.gateType === 'fever'
            ? 22
            : payload.gateType === 'bonus'
              ? 15
              : payload.gateType === 'character'
                ? 12
                : 8;
      arcadeDistanceRef.current(gateDistGain);
      arcadeNotifyRef.current(
        `เข้า${payload.gateLabel} +${awardedPoints.toLocaleString()} แต้ม (+${gateDistGain} ม.)`
      );

      const popupColor =
        payload.gateType === 'super'
          ? '#fbbf24'
          : payload.gateType === 'fever'
            ? '#38bdf8'
            : payload.gateType === 'bonus'
              ? '#c084fc'
              : payload.gateType === 'character'
                ? activeGoddess.primaryColor
                : '#ffffff';
      boardRef.current?.spawnScorePopup(
        payload.x,
        payload.y - 12,
        `+${awardedPoints}${nextCombo >= 3 ? ` (${nextCombo}×)` : ''}`,
        popupColor
      );

      // Fever Gauge progression (doubled when Fever Surge skill is active!)
      const baseGaugeGain =
        payload.gateType === 'super'
          ? 50
          : payload.gateType === 'fever'
            ? 100
            : payload.gateType === 'bonus'
              ? 28
              : payload.gateType === 'character'
                ? 22
                : 12;
      const gaugeGain =
        activeSkillIdRef.current === 'fever_surge' ? baseGaugeGain * 2 : baseGaugeGain;
      const nextGauge = Math.min(100, feverGaugeRef.current + gaugeGain);
      setFeverGauge(nextGauge);

      // Mode Transitions driven by verified physics gate hits!
      if (
        payload.gateType === 'super' &&
        (currentMode === 'fever' || currentMode === 'super_fever' || nextGauge >= 100)
      ) {
        superFeverCountRef.current += 1;
        setCelebrationSignal((c) => c + 1);
        boardRef.current?.triggerJackpotBurst();
        setGameMode('super_fever');
        setModeTimeLeft(config.superFeverDurationSec);
        arcadeBonusRef.current(config.superFeverDurationSec, 4, 'ซูเปอร์ฟีเวอร์ x4!');
        setRemainingBalls((b) => b + config.superFeverBonusBalls);
        setStageDialogue(activeGoddess.dialogues.superFever);
        soundEngine.playSuperFeverActivate();
        soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.superFever);
        setScreen('super_fever');
        return;
      }

      if (payload.gateType === 'fever' || (nextGauge >= 100 && currentMode === 'normal')) {
        feverCountRef.current += 1;
        setCelebrationSignal((c) => c + 1);
        boardRef.current?.triggerJackpotBurst();
        setFeverGauge(100);
        setGameMode('fever');
        setModeTimeLeft(config.feverDurationSec);
        arcadeBonusRef.current(config.feverDurationSec, 3, 'โหมดฟีเวอร์ x3!');
        setRemainingBalls((b) => b + config.feverBonusBalls);
        setStageDialogue(activeGoddess.dialogues.fever);
        soundEngine.playFeverActivate();
        soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.fever);
        setScreen('fever');
        return;
      }

      if (payload.gateType === 'bonus' && !bonusModalOpen) {
        setCelebrationSignal((c) => c + 1);
        setGameMode('bonus_challenge');
        setStageDialogue(activeGoddess.dialogues.bonus);
        soundEngine.playBonusActivate();
        setBonusModalOpen(true);
        return;
      }

      if (payload.gateType === 'super') {
        setCelebrationSignal((c) => c + 1);
      }

      if (payload.gateType === 'character' && currentMode === 'normal') {
        setGameMode('character_chance');
        setModeTimeLeft(config.characterChanceDurationSec);
        setStageDialogue(activeGoddess.dialogues.characterGate);
        soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.characterGate);
      }
    },
    [activeGoddess, config, bonusModalOpen]
  );

  const handleBonusComplete = useCallback(
    (awardedPoints: number, feverBoost: number, label: string) => {
      setBonusModalOpen(false);
      bonusRecordsRef.current = [
        ...bonusRecordsRef.current,
        { type: 'bonus_lantern', awardedPoints, timestamp: Date.now() },
      ];
      setLiveSessionScore((s) => s + awardedPoints);
      const nextGauge = Math.min(100, feverGaugeRef.current + feverBoost);
      setFeverGauge(nextGauge);
      setStageDialogue(label);
      soundEngine.playGateHit('bonus');
      arcadeBonusRef.current(20, 2, `โบนัสโคมทอง +${awardedPoints.toLocaleString()} แต้ม`);

      if (nextGauge >= 100) {
        feverCountRef.current += 1;
        setGameMode('fever');
        setModeTimeLeft(config.feverDurationSec);
        setRemainingBalls((b) => b + config.feverBonusBalls);
        soundEngine.playFeverActivate();
        setScreen('fever');
      } else {
        setGameMode('normal');
      }
    },
    [config.feverBonusBalls, config.feverDurationSec]
  );

  const handleSuperHarmonyComplete = useCallback((awardedBonus: number) => {
    if (awardedBonus > 0) {
      bonusRecordsRef.current = [
        ...bonusRecordsRef.current,
        { type: 'super_harmony', awardedPoints: awardedBonus, timestamp: Date.now() },
      ];
      setLiveSessionScore((s) => s + awardedBonus);
    }
    soundEngine.playUiClick();
    setScreen('gameplay');
  }, []);

  const handleBallCollected = useCallback(
    (payload?: { ballId: number; channelId: string; channelLabel: string; points: number }) => {
      if (!payload) return;
      collectionEventsRef.current = [
        ...collectionEventsRef.current,
        { ballId: payload.ballId, channelId: payload.channelId, points: payload.points },
      ];
      if (payload.points > 0) {
        setLiveSessionScore((s) => s + payload.points);
        arcadeNotifyRef.current(`ช่องรับท้ายตู้: ${payload.channelLabel} +${payload.points} แต้ม`);
      }
      arcadeDistanceRef.current(payload.points > 0 ? 10 : 4);
      soundEngine.playCollectionChannel(payload.points);
    },
    []
  );

  // Step 1 of End-of-Round: Stop new launches immediately & wait until EVERY ball settles in a final channel/gate!
  const handleFinishSession = useCallback(() => {
    if (
      submittingSession ||
      ballsLaunchedRef.current === 0 ||
      roundStateRef.current === 'WAITING_FOR_BALLS' ||
      roundStateRef.current === 'SCORING' ||
      roundStateRef.current === 'RESULT'
    ) {
      return;
    }
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    setQueuedReleaseBalls(0);
    arcadeStopRef.current('กำลังรอลูกเหล็กสุดท้ายเข้าช่องรับเพื่อสรุปผล...');
    boardRef.current?.setAcceptingLaunches(false);
    setRoundState('WAITING_FOR_BALLS');
  }, [submittingSession]);

  // Step 2 of End-of-Round: Strictly execute final scoring ONCE and ONLY when allBallsSettled && activeBallCount === 0 && pendingScoreEvents === 0 && mechanismsSafe
  useEffect(() => {
    if (roundState !== 'WAITING_FOR_BALLS') return;

    const tryFinalizeRound = async () => {
      if (roundScoringLockRef.current) return;
      const snap = boardRef.current?.getRoundLedgerSnapshot() ?? ledgerSnapshot;
      if (!snap) return;

      if (snap.activeBallCount === 0 && snap.pendingScoreEvents === 0 && snap.allBallsSettled) {
        if (!snap.mechanismsSafe) {
          boardRef.current?.setSafeParkingMode(true);
          return;
        }
        // Single-execution lock prevents duplicate scoring
        roundScoringLockRef.current = true;
        setRoundState('SCORING');
        setSubmittingSession(true);

        try {
          // Compute authoritative final round score ONLY now that every ball has settled
          const gateTotal = gateEventsRef.current.reduce((sum, ev) => sum + ev.awardedPoints, 0);
          const channelTotal = collectionEventsRef.current.reduce((sum, ev) => sum + ev.points, 0);
          const bonusTotal = bonusRecordsRef.current.reduce((sum, b) => sum + b.awardedPoints, 0);
          const finalClientScore = gateTotal + channelTotal + bonusTotal;
          setSessionScore(finalClientScore);

          const { result, updatedProfile } = await validateAndRecordSession({
            profile,
            characterId: activeGoddess.id,
            ballsLaunched: Math.min(500, Math.max(1, ballsLaunchedRef.current)),
            rawClientScore: finalClientScore,
            gateEvents: gateEventsRef.current.slice(-500),
            collectionChannelEvents: collectionEventsRef.current.slice(-500),
            bonusChallenges: bonusRecordsRef.current,
            feverCount: feverCountRef.current,
            superFeverCount: superFeverCountRef.current,
            config,
          });
          setFinalRoundLedger(snap);
          setProfile(updatedProfile);
          setLastResult(result);
          setRoundState('RESULT');
          soundEngine.playVictory();
          soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.victory);
          setScreen('results');
        } catch {
          roundScoringLockRef.current = false;
          setRoundState('ACTIVE_PLAY');
          boardRef.current?.setAcceptingLaunches(true);
          boardRef.current?.setSafeParkingMode(false);
          setLightingErrorFlash(true);
          window.setTimeout(() => setLightingErrorFlash(false), 1800);
        } finally {
          setSubmittingSession(false);
        }
      }
    };

    void tryFinalizeRound();
    const poll = window.setInterval(() => {
      void tryFinalizeRound();
    }, 180);
    return () => window.clearInterval(poll);
  }, [roundState, ledgerSnapshot, activeBalls, profile, activeGoddess, config]);

  const lightingMode: LightingMode = lightingErrorFlash
    ? 'error'
    : screen === 'super_fever' || gameMode === 'super_fever'
      ? 'super_fever'
      : screen === 'fever' || gameMode === 'fever'
        ? 'fever'
        : bonusModalOpen || gameMode === 'bonus_challenge'
          ? 'bonus'
          : screen === 'characters' || gameMode === 'character_chance'
            ? 'character'
            : screen === 'gameplay'
              ? 'normal'
              : 'idle';

  const baseLightIntensity =
    config.lightingPreset === 'minimal'
      ? audioSettings.lightingIntensity * 0.45
      : config.lightingPreset === 'soft_luxury'
        ? audioSettings.lightingIntensity * 0.72
        : audioSettings.lightingIntensity;
  const effectiveLightIntensity = lowLightMode
    ? Math.min(0.4, baseLightIntensity * 0.52)
    : baseLightIntensity;

  const navItems: Array<{ id: ScreenId; label: string }> = [
    { id: 'gameplay', label: 'เล่นตู้' },
    { id: 'characters', label: 'เทพธิดา' },
    { id: 'gallery', label: 'แกลเลอรี' },
    { id: 'ranking', label: 'อันดับโลก' },
    { id: 'profile', label: 'โปรไฟล์' },
  ];

  return (
    <CabinetLighting
      mode={lightingMode}
      world={activeWorld}
      character={activeGoddess}
      neonPalette={activeNeonPalette}
      intensity={effectiveLightIntensity}
      reducedMotion={audioSettings.reducedMotion}
      celebrationSignal={celebrationSignal}
    >
      {/* Strict 3-Zone Top Bar Contract (Thai) */}
      <header
        className="sticky top-[5px] z-30 border-b bg-[#080412]/92 backdrop-blur-md"
        style={{
          borderColor: `${activeNeonPalette.primary}40`,
          boxShadow: `0 4px 24px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.16)')}`,
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Single-line Glowing Neon Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setScreen('menu');
            }}
            className="font-display neon-text-flow cursor-pointer text-base font-extrabold tracking-wide whitespace-nowrap shrink-0 sm:text-lg"
            style={{
              backgroundImage: activeNeonPalette.textGradient,
              filter: `drop-shadow(0 0 10px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.62)')})`,
            }}
          >
            ห้าเทพธิดา ปาจิงโกะ
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav
            aria-label="เมนูนำทางหลัก"
            className="hidden items-center gap-6 text-sm font-medium text-zinc-400 md:flex"
          >
            {navItems.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.ensureContext();
                    soundEngine.playUiClick();
                    setScreen(item.id);
                  }}
                  className={`cursor-pointer border-b-2 py-1 transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'font-semibold text-white'
                      : 'border-transparent hover:border-white/30 hover:text-zinc-100'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: activeNeonPalette.primary,
                          textShadow: `0 0 12px ${activeNeonPalette.glowRgba}`,
                        }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.ensureContext();
                soundEngine.playUiClick();
                if (screen === 'gameplay') {
                  setScreen('settings');
                } else {
                  handleStartPlay();
                }
              }}
              className="min-h-[38px] cursor-pointer rounded-lg px-4 py-2 text-xs font-extrabold text-zinc-950 transition-transform active:scale-95 whitespace-nowrap shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeNeonPalette.primary}, ${activeNeonPalette.secondary})`,
                boxShadow: `0 0 18px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.5)')}`,
              }}
            >
              {screen === 'gameplay' ? 'ตั้งค่าตู้' : 'เข้าเล่นตู้'}
            </button>
          </div>
        </div>

        {/* Mobile Compact Horizontal Nav Strip */}
        <div className="flex items-center justify-around border-t border-white/5 px-2 py-1.5 text-xs md:hidden">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.ensureContext();
                soundEngine.playUiClick();
                setScreen(item.id);
              }}
              className={`min-h-[36px] cursor-pointer px-2 font-medium whitespace-nowrap shrink-0 ${
                screen === item.id ? 'text-pink-300' : 'text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Screen Router */}
      <div className="flex flex-1 flex-col">
        {!authReady ? (
          <div className="flex flex-1 items-center justify-center p-10 text-sm text-zinc-300">
            กำลังเปิดระบบตู้ปาจิงโกะห้าเทพธิดา...
          </div>
        ) : screen === 'menu' ? (
          <MainMenuScreen
            profile={profile}
            config={config}
            activeWorld={activeWorld}
            activeNeonPalette={activeNeonPalette}
            isAdmin={isAdmin}
            onNavigate={(s) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setScreen(s);
            }}
            onQuickSelectGoddess={(id) => void handleSelectCharacter(id)}
            onSelectWorld={(w) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setActiveWorld(w);
            }}
            onSelectNeonPalette={(palId) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setActiveNeonPaletteId(palId);
            }}
            onStartPlay={handleStartPlay}
          />
        ) : screen === 'characters' ? (
          <CharacterSelectScreen
            profile={profile}
            config={config}
            onSelectCharacter={(id) => void handleSelectCharacter(id)}
            onPlayWithCharacter={(id) => void handlePlayWithCharacter(id)}
            onPreviewVoice={(g: GoddessCharacter, line: string) => {
              soundEngine.ensureContext();
              soundEngine.speakCharacterLine(g, line);
            }}
          />
        ) : screen === 'gameplay' ? (
          <GameplayScreen
            boardRef={boardRef}
            arcade={arcade}
            lockedCabinetId={lockedCabinetId}
            roundState={roundState}
            ledgerSnapshot={ledgerSnapshot}
            character={activeGoddess}
            activeWorld={activeWorld}
            activeSkill={activeSkill}
            activeNeonTitle={activeNeonTitle}
            activeNeonPalette={activeNeonPalette}
            config={config}
            gameMode={gameMode}
            liveSessionScore={liveSessionScore}
            bestScore={profile.bestScore}
            totalPoints={profile.totalPoints}
            combo={combo}
            maxCombo={maxCombo}
            feverGauge={feverGauge}
            remainingBalls={remainingBalls}
            ballsLaunched={ballsLaunched}
            activeBalls={activeBalls}
            coinsInserted={coinsInserted}
            ballsPerCoin={ballsPerCoin}
            releaseCount={releaseCount}
            queuedReleaseBalls={queuedReleaseBalls}
            windmillSpeed={windmillSpeed}
            launchPower={launchPower}
            stageDialogue={stageDialogue}
            recentEvents={recentEvents}
            paused={bonusModalOpen || submittingSession || customModalTab !== null}
            muted={audioSettings.muted}
            lowLightMode={lowLightMode}
            audioSettings={audioSettings}
            unlockedCharacterIds={profile.unlockedCharacters}
            reactionTick={reactionTick}
            lastHitGateType={lastHitGateType}
            lightingIntensity={effectiveLightIntensity}
            onToggleLowLightMode={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setLowLightMode((v) => !v);
            }}
            onSelectWorld={(w) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setActiveWorld(w);
            }}
            onQuickSelectCharacter={(id) => {
              void handleSelectCharacter(id);
            }}
            onUpdateAudioSettings={setAudioSettings}
            onOpenTitlePicker={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setCustomModalTab('titles');
            }}
            onOpenSkillPicker={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setCustomModalTab('skills');
            }}
            onQuickCycleSkill={handleQuickCycleSkill}
            onCycleNeonPalette={handleCycleNeonPalette}
            onPowerChange={setLaunchPower}
            onLaunch={() => {
              handleLaunchBall();
            }}
            onInsertCoin={handleInsertCoin}
            onBallsPerCoinChange={setBallsPerCoin}
            onReleaseCountChange={setReleaseCount}
            onReleaseBatch={handleStartBallRelease}
            onStopReleaseBatch={() => setQueuedReleaseBalls(0)}
            onWindmillSpeedChange={(spd) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setWindmillSpeed(spd);
            }}
            onGateScored={handleGateScored}
            onPinCollision={(speed) => {
              soundEngine.playPinHit(speed);
              const now = performance.now();
              if (now - lastCollisionDistanceAtRef.current >= 450) {
                lastCollisionDistanceAtRef.current = now;
                arcadeDistanceRef.current(1);
              }
            }}
            onWindmillCollision={(speed) => {
              soundEngine.playWindmillHit(speed);
              const now = performance.now();
              if (now - lastCollisionDistanceAtRef.current >= 400) {
                lastCollisionDistanceAtRef.current = now;
                arcadeDistanceRef.current(2);
              }
            }}
            onMechanicalCollision={({ isSpringOrKicker, intensity }) => {
              soundEngine.playMechanicalHit(isSpringOrKicker, intensity);
              const now = performance.now();
              if (now - lastCollisionDistanceAtRef.current >= 380) {
                lastCollisionDistanceAtRef.current = now;
                arcadeDistanceRef.current(isSpringOrKicker ? 3 : 1);
              }
            }}
            onElectricArc={(intensity) => soundEngine.playElectricArc(intensity)}
            onBallCollected={handleBallCollected}
            onActiveBallCountChange={setActiveBalls}
            onLedgerUpdated={setLedgerSnapshot}
            onRefillTray={() => {
              handleInsertCoin();
            }}
            onFinishSession={handleFinishSession}
            onToggleMute={() =>
              setAudioSettings((s) => ({ ...s, muted: !s.muted }))
            }
            onNavigate={(nextScreen) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setScreen(nextScreen);
            }}
          />
        ) : screen === 'fever' ? (
          <FeverStageScreen
            character={activeGoddess}
            bonusBalls={config.feverBonusBalls}
            durationSec={config.feverDurationSec}
            sessionScore={sessionScore}
            onContinue={() => {
              soundEngine.playUiClick();
              setScreen('gameplay');
            }}
          />
        ) : screen === 'super_fever' ? (
          <SuperFeverScreen
            bonusBalls={config.superFeverBonusBalls}
            durationSec={config.superFeverDurationSec}
            onCompleteHarmony={handleSuperHarmonyComplete}
          />
        ) : screen === 'results' ? (
          <ResultsScreen
            result={lastResult}
            roundLedger={finalRoundLedger}
            onPlayAgain={handlePlayAgain}
            onNavigate={(s) => setScreen(s)}
          />
        ) : screen === 'gallery' ? (
          <GalleryScreen
            profile={profile}
            onPlayVoice={(g, line) => {
              soundEngine.ensureContext();
              soundEngine.speakCharacterLine(g, line);
            }}
          />
        ) : screen === 'profile' ? (
          <ProfileScreen
            profile={profile}
            authEmail={firebaseUser?.email || null}
            history={history}
            loadingHistory={historyLoading}
            isAdmin={isAdmin}
            onSignInGoogle={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutAccount();
            }}
            onUpdateDisplayName={async (name) => {
              if (profile.isGuest || !firebaseUser) {
                const updated = {
                  ...profile,
                  displayName: name.trim().slice(0, 40) || 'ผู้เล่นอาร์เคด',
                };
                setProfile(updated);
                saveGuestProfile(updated);
              } else {
                const safe = await updatePlayerDisplayName(firebaseUser.uid, name);
                setProfile((p) => ({ ...p, displayName: safe }));
              }
            }}
            onNavigate={(s) => setScreen(s)}
          />
        ) : screen === 'ranking' ? (
          <RankingScreen
            entries={leaderboard}
            loading={leaderboardLoading}
            error={leaderboardError}
            profile={profile}
            onRefresh={() => void refreshLeaderboard()}
          />
        ) : screen === 'settings' ? (
          <SettingsScreen
            settings={audioSettings}
            character={activeGoddess}
            activeWorld={activeWorld}
            onChange={setAudioSettings}
            onSelectWorld={(w) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setActiveWorld(w);
            }}
            onTestSfx={() => {
              soundEngine.ensureContext();
              soundEngine.playGateHit('super');
            }}
            onTestFeverAudio={() => {
              soundEngine.ensureContext();
              soundEngine.playFeverActivate();
            }}
            onTestVoice={() => {
              soundEngine.ensureContext();
              soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.greeting);
            }}
          />
        ) : (
          <AdminDashboardScreen
            isAdmin={isAdmin}
            config={config}
            physicsFps={boardRef.current?.getFps() ?? 60}
            onConfigUpdated={(next) => setConfig(next)}
          />
        )}
      </div>

      {/* Interactive Bonus Challenge Modal */}
      {bonusModalOpen && (
        <BonusChallengeModal
          character={activeGoddess}
          onComplete={handleBonusComplete}
        />
      )}

      {/* 30 Neon Sign Titles & 10 Cabinet Skills Picker Modal */}
      {customModalTab !== null && (
        <CabinetCustomizationModal
          initialTab={customModalTab}
          activeTitleId={activeNeonTitleId}
          activeSkillId={activeSkillId}
          onSelectTitle={(titleId) => {
            soundEngine.ensureContext();
            soundEngine.playUiClick();
            setActiveNeonTitleId(titleId);
          }}
          onSelectSkill={(skillId) => {
            soundEngine.ensureContext();
            soundEngine.playCharacterSelect();
            setActiveSkillId(skillId);
          }}
          onClose={() => {
            soundEngine.playUiClick();
            setCustomModalTab(null);
          }}
        />
      )}
    </CabinetLighting>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PachinkoArcadeApp />
    </ErrorBoundary>
  );
}

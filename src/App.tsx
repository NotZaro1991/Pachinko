import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Flag, Pause, Play, SkipForward } from 'lucide-react';
import { BackgroundSelector } from './backgrounds/BackgroundSelector';
import {
  loadSavedLivingBackgroundId,
  saveLivingBackgroundId,
  type ResolvedQualityTier,
} from './backgrounds/types';
import { CabinetCustomizationModal } from './components/CabinetCustomizationModal';
import { CabinetLighting } from './components/CabinetLighting';
import { CabinetSkinGalleryModal } from './components/CabinetSkinGalleryModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FiveGoddessFeverOverlay } from './components/fever/FiveGoddessFeverOverlay';
import { FeverStageScreen } from './components/FeverStageScreen';
import { MobileScrollTab } from './components/MobileScrollTab';
import type { PachinkoBoardHandle } from './components/PachinkoBoard';
import { BALLS_PER_COIN } from './components/RotaryLauncher';
import {
  CABINET_SKILLS,
  CABINET_SKILL_MAP,
  NEON_CABINET_TITLES,
  NEON_PALETTES,
  NEON_PALETTE_MAP,
  NEON_TITLE_MAP,
  evaluateTitleUnlock,
  loadCabinetCustomization,
  saveCabinetCustomization,
  type CabinetSkillId,
  type NeonPaletteId,
  type TitleUnlockStats,
} from './data/cabinetCustomization';
import {
  getCabinetSkinById,
  loadSavedCabinetSkinId,
  pickNextRandomCabinetSkinId,
  preloadCabinetSkins,
  saveCabinetSkinId,
  type CabinetSkinId,
} from './data/cabinetSkins';
import { DEFAULT_GAME_CONFIG, GODDESS_MAP } from './data/characters';
import type {
  FreeGameHistoryRecord,
  FreeGameOutcome,
  FreeGameScoreInterface,
} from './freegame/types';
import {
  appendQueuedAnnouncement,
  loadAnnouncements,
} from './data/announcementStore';
import {
  CABINET_CONFIG_MAP,
  loadActiveRoundSession,
  loadDiscoveredCabinets,
  recordDiscoveredCabinet,
  startNewRandomRoundSession,
} from './game/cabinets/cabinetConfigs';
import type {
  BonusSystemSnapshot,
  CabinetId,
  RoundLedgerSnapshot,
  RoundSessionRecord,
  RoundState,
} from './game/cabinets/types';
import type { BonusRewardEvent } from './game/systems/bonusSystem';
import type { ObstacleCollisionEvent } from './game/systems/obstacleSystem';
import { useFiveGoddessFever } from './game/fever/useFiveGoddessFever';
import { soundEngine, type BgmPlayerState } from './game/SoundEngine';
import { useArcadeSystems } from './hooks/useArcadeSystems';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import { CharacterSelectScreen } from './screens/CharacterSelectScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { NovelSystemScreen } from './screens/NovelSystemScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { RankingScreen } from './screens/RankingScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  fetchLeaderboard,
  loadAudioSettings,
  loadGameConfig,
  loadGuestFreeGameHistory,
  loadGuestHistory,
  loadGuestProfile,
  recordFreeGameReward,
  sanitizeDisplayName,
  saveAudioSettings,
  saveGuestProfile,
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
  const [exitConfirmModal, setExitConfirmModal] = useState<{
    targetScreen: ScreenId;
    isBackAction: boolean;
  } | null>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadGuestProfile());
  const [bgmState, setBgmState] = useState<BgmPlayerState>(() => soundEngine.getBgmState());
  const [config, setConfig] = useState<GameConfig>(DEFAULT_GAME_CONFIG);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [activeWorld, setActiveWorld] = useState<EnvironmentWorldId>(() =>
    loadSavedLivingBackgroundId()
  );
  const [previewWorld, setPreviewWorld] = useState<EnvironmentWorldId | null>(null);
  const [backgroundSelectorOpen, setBackgroundSelectorOpen] = useState(false);
  const [resolvedBgQualityTier, setResolvedBgQualityTier] =
    useState<ResolvedQualityTier>('high');
  const [celebrationSignal, setCelebrationSignal] = useState(0);
  const [lightingErrorFlash, setLightingErrorFlash] = useState(false);

  // 30 Unlockable Titles + 5 Soft Neon Palettes (10 Cabinet Skills are permanently bound 1:1 to Cabinets 1..10)
  const initialCustom = loadCabinetCustomization();
  const [activeNeonTitleId, setActiveNeonTitleId] = useState<string>(initialCustom.neonTitleId);
  const [activeNeonPaletteId, setActiveNeonPaletteId] = useState<NeonPaletteId>(
    initialCustom.neonPaletteId
  );
  const [customModalTab, setCustomModalTab] = useState<'titles' | 'skills' | null>(null);
  const [activeSkinId, setActiveSkinId] = useState<CabinetSkinId>(() => loadSavedCabinetSkinId());
  const [skinGalleryOpen, setSkinGalleryOpen] = useState(false);

  // Leaderboard & History state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [history, setHistory] = useState<SessionResult[]>(() => loadGuestHistory());
  const [freeGameHistory, setFreeGameHistory] = useState<FreeGameHistoryRecord[]>(() =>
    loadGuestFreeGameHistory()
  );
  const profileRef = useRef<PlayerProfile>(profile);
  const configRef = useRef<GameConfig>(config);

  // Gameplay & Physics Session State (Persistent Random Cabinet 1..10 + Seed + Strict End-of-Round Scoring)
  const boardRef = useRef<PachinkoBoardHandle | null>(null);
  const [roundSession, setRoundSession] = useState<RoundSessionRecord>(() =>
    loadActiveRoundSession()
  );
  const lockedCabinetId: CabinetId = roundSession.cabinetId;
  const [bonusSnapshot, setBonusSnapshot] = useState<BonusSystemSnapshot | null>(null);
  const [announcements, setAnnouncements] = useState<string[]>(() => loadAnnouncements());
  const [discoveredCabinets, setDiscoveredCabinets] = useState<CabinetId[]>(() =>
    loadDiscoveredCabinets()
  );
  const [roundState, setRoundState] = useState<RoundState>('LOCKED_READY');
  const [ledgerSnapshot, setLedgerSnapshot] = useState<RoundLedgerSnapshot | null>(null);
  const [finalRoundLedger, setFinalRoundLedger] = useState<RoundLedgerSnapshot | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('normal');
  const [modeTimeLeft, setModeTimeLeft] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [liveSessionScore, setLiveSessionScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [feverGauge, setFeverGauge] = useState(1);
  const [feverOverlayOpen, setFeverOverlayOpen] = useState(false);
  const [pendingFeverMinigame, setPendingFeverMinigame] = useState(false);
  const [feverCycleCount, setFeverCycleCount] = useState(0);
  const [remainingBalls, setRemainingBalls] = useState(DEFAULT_GAME_CONFIG.startingBalls);
  const [ballsLaunched, setBallsLaunched] = useState(0);
  const [activeBalls, setActiveBalls] = useState(0);
  const [coinsInserted, setCoinsInserted] = useState(0);
  const [releaseCount, setReleaseCount] = useState(10);
  const [queuedReleaseBalls, setQueuedReleaseBalls] = useState(0);
  const [releaseMode, setReleaseMode] = useState<'scheduled' | 'single_round'>('scheduled');
  const [windmillSpeed, setWindmillSpeed] = useState(0);
  const [launchPower, setLaunchPower] = useState(64);
  const [stageDialogue, setStageDialogue] = useState('');
  const [recentEvents, setRecentEvents] = useState<PhysicsGateEvent[]>([]);
  const [superFeverRunScore, setSuperFeverRunScore] = useState(0);
  const [superFeverMaxAchieved, setSuperFeverMaxAchieved] = useState(false);
  const [superFeverCelebration, setSuperFeverCelebration] = useState<{
    open: boolean;
    achievedScore: number;
    targetScore: number;
    bonusAwarded: number;
  } | null>(null);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [submittingSession, setSubmittingSession] = useState(false);
  const [reactionTick, setReactionTick] = useState(0);
  const [lastHitGateType, setLastHitGateType] = useState<GateType | null>(null);

  // Authoritative session refs for physics callbacks & single-execution end-of-round scoring lock
  const superFeverRunScoreRef = useRef<number>(0);
  const superFeverMaxTriggeredRef = useRef<boolean>(false);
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
  const feverCycleCountRef = useRef<number>(0);
  const superFeverCountRef = useRef<number>(0);
  const screenRef = useRef<ScreenId>('menu');
  const screenHistoryRef = useRef<ScreenId[]>([]);
  const backInterceptorRef = useRef<(() => boolean) | null>(null);
  const activeBallsRef = useRef<number>(0);
  const liveSessionScoreRef = useRef<number>(0);
  const exitConfirmOpenRef = useRef<boolean>(false);
  const customModalOpenRef = useRef<boolean>(false);
  const skinGalleryOpenRef = useRef<boolean>(false);
  const backgroundSelectorOpenRef = useRef<boolean>(false);
  const superFeverCelebrationOpenRef = useRef<boolean>(false);

  const registerBackInterceptor = useCallback((fn: (() => boolean) | null) => {
    backInterceptorRef.current = fn;
  }, []);
  const comboRef = useRef<number>(0);
  const gameModeRef = useRef<GameMode>('normal');
  const sessionScoreRef = useRef<number>(0);
  const ballsLaunchedRef = useRef<number>(0);
  const feverGaugeRef = useRef<number>(1);
  const feverOverlayOpenRef = useRef<boolean>(false);
  const pendingFeverMinigameRef = useRef<boolean>(false);
  const fiveGoddessFeverStateRef = useRef<string>('IDLE');
  const fiveGoddessOverlayOpenRef = useRef<boolean>(false);
  const remainingBallsRef = useRef<number>(remainingBalls);
  const lockedCabinetConfig = CABINET_CONFIG_MAP[lockedCabinetId] ?? CABINET_CONFIG_MAP[1];
  const activeSkillId: CabinetSkillId = lockedCabinetConfig.boundSkillId;
  const activeSkillIdRef = useRef<CabinetSkillId>(activeSkillId);
  const lastCollisionDistanceAtRef = useRef<number>(0);
  const lastFeverPinChargeAtRef = useRef<number>(0);
  const lastFeverMechChargeAtRef = useRef<number>(0);
  const feverEventSeqRef = useRef<number>(1);
  const arcadeDistanceRef = useRef<(m: number) => void>(() => {});
  const arcadeBonusRef = useRef<(d: number, m: 2 | 3 | 4, r: string) => void>(() => {});
  const arcadeNotifyRef = useRef<(msg: string) => void>(() => {});
  const arcadeResetRef = useRef<() => void>(() => {});
  const arcadeStopRef = useRef<(reason?: string) => void>(() => {});

  const titleUnlockStats = useMemo<TitleUnlockStats>(
    () => ({
      totalPoints: profile.totalPoints + liveSessionScore,
      bestScore: Math.max(profile.bestScore, liveSessionScore),
      gamesPlayed: profile.sessionsPlayed,
      discoveredCabinetCount: discoveredCabinets.length,
      unlockedGoddessCount: profile.unlockedCharacters.length,
    }),
    [
      profile.totalPoints,
      profile.bestScore,
      profile.sessionsPlayed,
      profile.unlockedCharacters.length,
      liveSessionScore,
      discoveredCabinets.length,
    ]
  );

  const activeGoddess = GODDESS_MAP[profile.selectedCharacterId] || GODDESS_MAP.sakura;
  const activeSkill = CABINET_SKILL_MAP[activeSkillId] || CABINET_SKILLS[0];
  const requestedNeonTitle = NEON_TITLE_MAP[activeNeonTitleId] || NEON_CABINET_TITLES[0];
  const activeNeonTitle = evaluateTitleUnlock(requestedNeonTitle, titleUnlockStats).unlocked
    ? requestedNeonTitle
    : NEON_CABINET_TITLES[0];
  const activeNeonPalette = NEON_PALETTE_MAP[activeNeonPaletteId] || NEON_PALETTES[0];
  const activeSkin = getCabinetSkinById(activeSkinId);
  const isAdmin = false;
  const superFeverMaxTarget = Math.max(2500, config.scores.super * 5);
  const superFeverCelebrationOpen = superFeverCelebration?.open === true;

  // Preload all 10 cabinet skin WebP assets once so mid-game skin switches have zero flash/stutter
  useEffect(() => {
    preloadCabinetSkins();
  }, []);

  // Persist active Cabinet Skin to localStorage without touching score, balls, or physics state
  useEffect(() => {
    saveCabinetSkinId(activeSkinId);
  }, [activeSkinId]);

  // Persist Neon Title & Neon Palette whenever changed; keep activeSkillIdRef locked to cabinet skill
  useEffect(() => {
    activeSkillIdRef.current = activeSkillId;
    saveCabinetCustomization({
      skillId: activeSkillId,
      neonTitleId: activeNeonTitle.id,
      neonPaletteId: activeNeonPaletteId,
    });
  }, [activeSkillId, activeNeonTitle.id, activeNeonPaletteId]);

  // Record each of the 10 unique mechanical cabinets in localStorage & sync Cabinet Sound Theme
  useEffect(() => {
    const cfg = CABINET_CONFIG_MAP[lockedCabinetId] ?? CABINET_CONFIG_MAP[1];
    soundEngine.setCabinetSoundTheme(cfg.soundTheme);
    const res = recordDiscoveredCabinet(lockedCabinetId);
    setDiscoveredCabinets(res.list);
    if (res.isNew && screenRef.current === 'gameplay') {
      arcadeNotifyRef.current(
        `ค้นพบตู้กลไกใหม่! ตู้ ${String(cfg.id).padStart(2, '0')} · ${cfg.englishName} (${res.list.length}/10)`
      );
    }
  }, [lockedCabinetId]);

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
    feverOverlayOpenRef.current = feverOverlayOpen;
  }, [feverOverlayOpen]);

  useEffect(() => {
    pendingFeverMinigameRef.current = pendingFeverMinigame;
  }, [pendingFeverMinigame]);

  useEffect(() => {
    feverCycleCountRef.current = feverCycleCount;
  }, [feverCycleCount]);

  useEffect(() => {
    remainingBallsRef.current = remainingBalls;
  }, [remainingBalls]);

  useEffect(() => {
    roundStateRef.current = roundState;
  }, [roundState]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    activeBallsRef.current = activeBalls;
  }, [activeBalls]);

  useEffect(() => {
    liveSessionScoreRef.current = liveSessionScore;
  }, [liveSessionScore]);

  useEffect(() => {
    exitConfirmOpenRef.current = exitConfirmModal !== null;
  }, [exitConfirmModal]);

  useEffect(() => {
    customModalOpenRef.current = customModalTab !== null;
  }, [customModalTab]);

  useEffect(() => {
    skinGalleryOpenRef.current = skinGalleryOpen;
  }, [skinGalleryOpen]);

  useEffect(() => {
    backgroundSelectorOpenRef.current = backgroundSelectorOpen;
  }, [backgroundSelectorOpen]);

  useEffect(() => {
    superFeverCelebrationOpenRef.current = superFeverCelebrationOpen;
  }, [superFeverCelebrationOpen]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const commitScreenChange = useCallback(
    (
      nextScreen: ScreenId,
      options?: { pushHistory?: boolean; pushBrowser?: boolean; clearHistory?: boolean }
    ) => {
      if (nextScreen === 'fever' || nextScreen === 'freegame' || nextScreen === 'super_fever') {
        return;
      }
      const current = screenRef.current;
      if (nextScreen === current) return;

      if (current === 'gameplay' && nextScreen !== 'gameplay') {
        arcadeStopRef.current();
        setQueuedReleaseBalls(0);
      }

      if (options?.clearHistory) {
        screenHistoryRef.current = [];
      } else if (options?.pushHistory !== false) {
        const stack = screenHistoryRef.current;
        if (stack[stack.length - 1] !== current) {
          stack.push(current);
          if (stack.length > 24) stack.shift();
        }
      }

      screenRef.current = nextScreen;
      setScreen(nextScreen);
      setExitConfirmModal(null);

      if (options?.pushBrowser !== false && typeof window !== 'undefined') {
        try {
          window.history.pushState(
            { pachinkoScreen: nextScreen, depth: screenHistoryRef.current.length },
            ''
          );
        } catch {
          // Safe fallback in restricted iframe contexts
        }
      }
    },
    []
  );

  const requestNavigate = useCallback(
    (nextScreen: ScreenId, isBackAction = false) => {
      if (nextScreen === 'fever' || nextScreen === 'freegame' || nextScreen === 'super_fever') {
        return;
      }
      const current = screenRef.current;
      if (nextScreen === current) return;

      if (current === 'gameplay' && nextScreen !== 'gameplay') {
        if (feverOverlayOpenRef.current || fiveGoddessOverlayOpenRef.current) return;
        const ballsMoving = activeBallsRef.current > 0;
        const isSettling =
          roundStateRef.current === 'WAITING_FOR_BALLS' || roundStateRef.current === 'SCORING';
        const hasActiveProgress =
          ballsLaunchedRef.current > 0 || liveSessionScoreRef.current > 0;

        if (ballsMoving || isSettling || hasActiveProgress) {
          arcadeStopRef.current();
          setQueuedReleaseBalls(0);
          setExitConfirmModal({ targetScreen: nextScreen, isBackAction });
          return;
        }
      }

      commitScreenChange(nextScreen, {
        pushHistory: !isBackAction,
        pushBrowser: true,
      });
    },
    [commitScreenChange]
  );

  const requestNavigateBack = useCallback(
    (fromPopstate = false) => {
      if (exitConfirmOpenRef.current) {
        setExitConfirmModal(null);
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (customModalOpenRef.current) {
        setCustomModalTab(null);
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (backgroundSelectorOpenRef.current) {
        setPreviewWorld(null);
        setBackgroundSelectorOpen(false);
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (skinGalleryOpenRef.current) {
        setSkinGalleryOpen(false);
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (superFeverCelebrationOpenRef.current) {
        setSuperFeverCelebration(null);
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (feverOverlayOpenRef.current || fiveGoddessOverlayOpenRef.current) {
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: 'gameplay', guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      // Let active child screen modals or nested sub-views (e.g. album, reader, dock modal) handle Back first
      if (backInterceptorRef.current && backInterceptorRef.current()) {
        if (fromPopstate && typeof window !== 'undefined') {
          try {
            window.history.pushState({ pachinkoScreen: screenRef.current, guard: true }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      const current = screenRef.current;
      if (current === 'menu') return;

      const stack = screenHistoryRef.current;
      let targetScreen: ScreenId = 'menu';
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i] !== current) {
          targetScreen = stack[i];
          break;
        }
      }

      if (current === 'gameplay') {
        const ballsMoving = activeBallsRef.current > 0;
        const isSettling =
          roundStateRef.current === 'WAITING_FOR_BALLS' || roundStateRef.current === 'SCORING';
        const hasActiveProgress =
          ballsLaunchedRef.current > 0 || liveSessionScoreRef.current > 0;

        if (ballsMoving || isSettling || hasActiveProgress) {
          if (fromPopstate && typeof window !== 'undefined') {
            try {
              window.history.pushState({ pachinkoScreen: 'gameplay', guard: true }, '');
            } catch {
              // ignore
            }
          }
          arcadeStopRef.current();
          setQueuedReleaseBalls(0);
          setExitConfirmModal({ targetScreen, isBackAction: true });
          return;
        }
      }

      while (stack.length > 0) {
        const popped = stack.pop();
        if (popped && popped !== current) {
          targetScreen = popped;
          break;
        }
      }

      commitScreenChange(targetScreen, {
        pushHistory: false,
        pushBrowser: !fromPopstate,
      });
    },
    [commitScreenChange]
  );

  const handleConfirmExitGameplay = useCallback(() => {
    if (!exitConfirmModal) return;
    const isSettling =
      roundStateRef.current === 'WAITING_FOR_BALLS' || roundStateRef.current === 'SCORING';
    if (activeBallsRef.current > 0 || isSettling) {
      return;
    }
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    const { targetScreen, isBackAction } = exitConfirmModal;
    if (isBackAction) {
      const stack = screenHistoryRef.current;
      while (stack.length > 0 && stack[stack.length - 1] === 'gameplay') {
        stack.pop();
      }
      if (stack.length > 0 && stack[stack.length - 1] === targetScreen) {
        stack.pop();
      }
    }
    commitScreenChange(targetScreen, {
      pushHistory: !isBackAction,
      pushBrowser: true,
    });
  }, [exitConfirmModal, commitScreenChange]);

  // Integrate Browser / Android Back button & Desktop Escape key smoothly without double-exit bugs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.history.replaceState({ pachinkoScreen: 'menu', depth: 0 }, '');
    } catch {
      // ignore in sandboxed iframes
    }
    const handlePopState = () => {
      requestNavigateBack(true);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (backgroundSelectorOpenRef.current) return;
      if (
        exitConfirmOpenRef.current ||
        customModalOpenRef.current ||
        skinGalleryOpenRef.current ||
        superFeverCelebrationOpenRef.current ||
        backInterceptorRef.current !== null ||
        screenRef.current !== 'menu'
      ) {
        e.preventDefault();
        soundEngine.ensureContext();
        soundEngine.playUiClick();
        requestNavigateBack(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [requestNavigateBack]);

  // Apply sound settings
  useEffect(() => {
    soundEngine.updateSettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Continuous 10-track shuffled BGM across the entire game + clean autoplay unlock on first gesture
  useEffect(() => {
    const unsubscribe = soundEngine.subscribeBgmState(setBgmState);
    soundEngine.initContinuousRandomBgm();

    const handleFirstGesture = () => {
      soundEngine.unlockBgmOnGesture();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { passive: true });

    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };
  }, []);

  // Load live game config from Firestore (gracefully falls back to defaults)
  useEffect(() => {
    void loadGameConfig().then((cfg) => {
      setConfig(cfg);
      setRemainingBalls((prev) => (ballsLaunchedRef.current === 0 ? cfg.startingBalls : prev));
    });
  }, []);

  // Initialize stage dialogue when character changes
  useEffect(() => {
    setStageDialogue(activeGoddess.dialogues.greeting);
  }, [activeGoddess.id, activeGoddess.dialogues.greeting]);

  // Persist Living Background choice & sync ambient world soundscape
  useEffect(() => {
    saveLivingBackgroundId(activeWorld);
    soundEngine.startAmbientWorld(activeWorld);
    return () => {
      soundEngine.stopAmbientWorld();
    };
  }, [activeWorld]);

  // Classic Event-Driven FIVE GODDESS FEVER System (5 Individual Bars -> Tier 1 FEVER ×2 -> Tier 2 SUPER FEVER ×3 -> Tier 3 OVERDRIVE ×5)
  const fiveGoddessFever = useFiveGoddessFever({
    active: screen === 'gameplay',
    externalPaused:
      submittingSession ||
      feverOverlayOpen ||
      customModalTab !== null ||
      skinGalleryOpen ||
      backgroundSelectorOpen,
    onBonusPointsAwarded: (points, _label, tier) => {
      if (points <= 0) return;
      bonusRecordsRef.current = [
        ...bonusRecordsRef.current,
        {
          type: tier >= 2 ? 'super_harmony' : 'bonus_lantern',
          awardedPoints: points,
          timestamp: Date.now(),
        },
      ];
      setLiveSessionScore((s) => s + points);
    },
    onBonusBallsAwarded: () => {
      // Disabled: steel balls are only added when the player explicitly presses the refill button
    },
    onJackpotTriggered: () => {
      setCelebrationSignal((c) => c + 1);
      boardRef.current?.triggerJackpotBurst();
    },
    onStateChanged: (snap) => {
      if (snap.state === 'FEVER_ACTIVE') {
        arcadeBonusRef.current(22, 2, `FEVER · ×${snap.multiplier.toFixed(1)}`);
      } else if (snap.state === 'SUPER_FEVER_ACTIVE') {
        arcadeBonusRef.current(26, 3, `SUPER FEVER · ×${snap.multiplier.toFixed(1)}`);
      } else if (snap.state === 'OVERDRIVE_ACTIVE') {
        arcadeBonusRef.current(30, 4, `GODDESS OVERDRIVE · ×${snap.multiplier.toFixed(1)}`);
      }
    },
  });

  useEffect(() => {
    fiveGoddessFeverStateRef.current = fiveGoddessFever.snapshot.state;
    fiveGoddessOverlayOpenRef.current = fiveGoddessFever.isOverlayVisible;
  }, [fiveGoddessFever.snapshot.state, fiveGoddessFever.isOverlayVisible]);

  // Step-by-step sequencer: if 100% Mini-Game was queued while Five Goddess Fever was active,
  // launch the Mini-Game cleanly ONLY AFTER Five Goddess Fever finishes and returns to IDLE.
  useEffect(() => {
    if (
      screen !== 'gameplay' ||
      !pendingFeverMinigame ||
      feverOverlayOpen ||
      fiveGoddessFever.snapshot.state !== 'IDLE' ||
      fiveGoddessFever.isOverlayVisible ||
      submittingSession ||
      customModalTab !== null ||
      skinGalleryOpen ||
      backgroundSelectorOpen ||
      exitConfirmModal !== null
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (
        screenRef.current !== 'gameplay' ||
        feverOverlayOpenRef.current ||
        fiveGoddessFeverStateRef.current !== 'IDLE'
      ) {
        return;
      }
      pendingFeverMinigameRef.current = false;
      setPendingFeverMinigame(false);
      feverCountRef.current += 1;
      feverOverlayOpenRef.current = true;
      setCelebrationSignal((c) => c + 1);
      boardRef.current?.triggerJackpotBurst();
      setFeverGauge(100);
      setStageDialogue(activeGoddess.dialogues.fever);
      soundEngine.playFeverActivate();
      arcadeStopRef.current();
      setQueuedReleaseBalls(0);
      setFeverOverlayOpen(true);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [
    screen,
    pendingFeverMinigame,
    feverOverlayOpen,
    fiveGoddessFever.snapshot.state,
    fiveGoddessFever.isOverlayVisible,
    submittingSession,
    customModalTab,
    skinGalleryOpen,
    backgroundSelectorOpen,
    exitConfirmModal,
    activeGoddess.dialogues.fever,
  ]);

  useEffect(() => {
    if (feverOverlayOpen) {
      soundEngine.startBgm('fever');
    } else if (screen === 'gameplay') {
      if (gameMode === 'super_fever' || fiveGoddessFever.snapshot.tier >= 2) {
        soundEngine.startBgm('super_fever');
      } else if (gameMode === 'fever' || fiveGoddessFever.snapshot.tier === 1) {
        soundEngine.startBgm('fever');
      } else {
        soundEngine.startBgm('normal');
      }
    } else if (screen === 'super_fever') {
      soundEngine.startBgm('super_fever');
    } else {
      soundEngine.startBgm('idle');
    }
  }, [screen, gameMode, feverOverlayOpen, fiveGoddessFever.snapshot.tier]);

  // Timed mode countdown (Character Chance, Fever, Super Fever)
  useEffect(() => {
    if (
      screen !== 'gameplay' ||
      customModalTab !== null ||
      skinGalleryOpen ||
      superFeverCelebrationOpen ||
      feverOverlayOpen
    ) {
      return;
    }
    if (gameMode !== 'character_chance' && gameMode !== 'fever' && gameMode !== 'super_fever') {
      return;
    }
    if (modeTimeLeft <= 0) {
      setGameMode('normal');
      superFeverRunScoreRef.current = 0;
      superFeverMaxTriggeredRef.current = false;
      setSuperFeverRunScore(0);
      setSuperFeverMaxAchieved(false);
      setStageDialogue(activeGoddess.dialogues.greeting);
      return;
    }
    const timer = window.setInterval(() => {
      setModeTimeLeft((t) => {
        if (t <= 1) {
          setGameMode('normal');
          superFeverRunScoreRef.current = 0;
          superFeverMaxTriggeredRef.current = false;
          setSuperFeverRunScore(0);
          setSuperFeverMaxAchieved(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    screen,
    customModalTab,
    skinGalleryOpen,
    superFeverCelebrationOpen,
    feverOverlayOpen,
    gameMode,
    modeTimeLeft,
    activeGoddess.dialogues.greeting,
  ]);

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

  const refreshHistory = useCallback(() => {
    setHistory(loadGuestHistory());
  }, []);

  const refreshFreeGameHistory = useCallback(() => {
    setFreeGameHistory(loadGuestFreeGameHistory());
  }, []);

  const freeGameScoreInterface = useMemo<FreeGameScoreInterface>(
    () => ({
      awardMiniGamePoints: async (outcome: FreeGameOutcome) => {
        const res = await recordFreeGameReward({
          profile: profileRef.current,
          outcome,
          config: configRef.current,
        });
        if (!res.duplicate) {
          profileRef.current = res.updatedProfile;
          setProfile(res.updatedProfile);
          setFreeGameHistory((prev) => {
            if (prev.some((h) => h.roundId === res.record.roundId)) return prev;
            return [res.record, ...prev].slice(0, 30);
          });
        }
        return {
          saved: !res.cloudError,
          duplicate: res.duplicate,
          previousTotalPoints: res.previousTotalPoints,
          updatedTotalPoints: res.updatedProfile.totalPoints,
          error: res.cloudError,
        };
      },
    }),
    []
  );

  useEffect(() => {
    if (screen === 'ranking') {
      void refreshLeaderboard();
    } else if (screen === 'profile') {
      refreshHistory();
    }
  }, [screen, refreshLeaderboard, refreshHistory]);

  useEffect(() => {
    if (feverOverlayOpen) {
      refreshFreeGameHistory();
    }
  }, [feverOverlayOpen, refreshFreeGameHistory]);

  const resetSession = useCallback(
    (randomizeCabinet: boolean) => {
      roundScoringLockRef.current = false;
      gateEventsRef.current = [];
      collectionEventsRef.current = [];
      bonusRecordsRef.current = [];
      lastHitTimeRef.current = 0;
      feverCountRef.current = 0;
      feverCycleCountRef.current = 0;
      superFeverCountRef.current = 0;
      comboRef.current = 0;
      feverGaugeRef.current = 1;
      feverOverlayOpenRef.current = false;
      pendingFeverMinigameRef.current = false;
      setGameMode('normal');
      setModeTimeLeft(0);
      setSessionScore(0);
      setLiveSessionScore(0);
      setCombo(0);
      setMaxCombo(0);
      setFeverGauge(1);
      setFeverCycleCount(0);
      setFeverOverlayOpen(false);
      setPendingFeverMinigame(false);
      setRemainingBalls(config.startingBalls);
      setBallsLaunched(0);
      setActiveBalls(0);
      setQueuedReleaseBalls(0);
      setRecentEvents([]);
      superFeverRunScoreRef.current = 0;
      superFeverMaxTriggeredRef.current = false;
      setSuperFeverRunScore(0);
      setSuperFeverMaxAchieved(false);
      setSuperFeverCelebration(null);
      setLedgerSnapshot(null);
      setRoundState('LOCKED_READY');
      setStageDialogue(activeGoddess.dialogues.select);
      arcadeResetRef.current();
      fiveGoddessFever.resetForNewRound(Date.now() & 0xffffffff);

      if (randomizeCabinet) {
        // Uniform random cabinet 1..10 (repeats allowed across rounds) + new round seed saved to localStorage
        setRoundSession((prev) => startNewRandomRoundSession(prev));
        // Rotate to a new, different cabinet frame skin every new game
        setActiveSkinId((prev) => pickNextRandomCabinetSkinId(prev));
      } else {
        boardRef.current?.resetBoard();
      }
      boardRef.current?.setAcceptingLaunches(true);
      boardRef.current?.setSafeParkingMode(false);
      boardRef.current?.setFastSettleMode(false);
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
      // Fresh new game from Menu/Title -> switch to a new cabinet frame skin
      setActiveSkinId((prev) => pickNextRandomCabinetSkinId(prev));
    }
    commitScreenChange('gameplay');
  }, [config.startingBalls, resetSession, commitScreenChange]);

  const handlePlayAgain = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    // Previous round is fully complete -> randomly lock a brand-new mechanical cabinet (1..10) & new frame skin
    resetSession(true);
    commitScreenChange('gameplay');
  }, [resetSession, commitScreenChange]);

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
      saveGuestProfile(nextProfile);
    },
    [profile]
  );

  const handlePlayWithCharacter = useCallback(
    async (id: CharacterId) => {
      await handleSelectCharacter(id);
      // Never re-randomize cabinet mid-round; only randomize if previous round reached RESULT
      if (roundStateRef.current === 'RESULT') {
        resetSession(true);
      } else if (ballsLaunchedRef.current === 0 && sessionScoreRef.current === 0) {
        // Fresh new game from Character Select -> switch to a new cabinet frame skin
        setActiveSkinId((prev) => pickNextRandomCabinetSkinId(prev));
      }
      commitScreenChange('gameplay');
    },
    [handleSelectCharacter, resetSession, commitScreenChange]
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
    isPaused:
      submittingSession ||
      customModalTab !== null ||
      skinGalleryOpen ||
      superFeverCelebrationOpen ||
      feverOverlayOpen ||
      fiveGoddessFever.isOverlayVisible,
    canLaunch:
      !skinGalleryOpen &&
      !feverOverlayOpen &&
      !fiveGoddessFever.isOverlayVisible &&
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

  const handleInsertCoins = useCallback((coinCount = 1) => {
    const now = performance.now();
    // Authoritative anti-duplicate-credit guard (220ms minimum interval)
    if (now - lastCoinInsertAtRef.current < 220) return;
    lastCoinInsertAtRef.current = now;

    const safeCoins = Math.max(1, Math.min(20, Math.round(coinCount)));
    const ballsAdded = safeCoins * BALLS_PER_COIN;

    soundEngine.ensureContext();
    soundEngine.playCoinInsert(safeCoins);
    soundEngine.playBallDispense(ballsAdded);
    setCoinsInserted((c) => c + safeCoins);
    remainingBallsRef.current += ballsAdded;
    setRemainingBalls(remainingBallsRef.current);
    arcadeNotifyRef.current(`เติมลูกเหล็ก +${ballsAdded} ลูกเรียบร้อย`);
  }, []);

  const handleStartBallRelease = useCallback(
    (count: number, mode: 'scheduled' | 'single_round' = 'scheduled') => {
      soundEngine.ensureContext();
      if (
        roundStateRef.current === 'WAITING_FOR_BALLS' ||
        roundStateRef.current === 'SCORING' ||
        roundStateRef.current === 'RESULT'
      ) {
        return;
      }
      if (remainingBallsRef.current <= 0) {
        arcadeNotifyRef.current('ลูกเหล็กหมดถาด · กรุณาหยอดเหรียญเพื่อเติมลูกเหล็ก');
        return;
      }
      arcadeStopRef.current();
      const toRelease = Math.max(1, Math.min(200, Math.min(count, remainingBallsRef.current)));
      setReleaseMode(mode);
      setQueuedReleaseBalls(toRelease);
      arcadeNotifyRef.current(
        mode === 'single_round'
          ? `ยิงรอบเดียวเป็นชุด! ปล่อยลูกเหล็กรวดเดียว ${toRelease} ลูก`
          : `ยิงเป็นชุดตามกำหนด · กำลังปล่อย ${toRelease} ลูก`
      );
    },
    []
  );

  const handleStartSingleRoundBurst = useCallback(() => {
    const burstCount = Math.min(200, Math.max(0, remainingBallsRef.current));
    if (burstCount <= 0) {
      soundEngine.ensureContext();
      arcadeNotifyRef.current('ลูกเหล็กหมดถาด · กรุณาหยอดเหรียญเพื่อเติมลูกเหล็ก');
      return;
    }
    handleStartBallRelease(burstCount, 'single_round');
  }, [handleStartBallRelease]);

  const handleStopBallRelease = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    setQueuedReleaseBalls(0);
    setReleaseMode('scheduled');
    arcadeNotifyRef.current('หยุดการยิงเป็นชุดแล้ว');
  }, []);

  const isBatchActive = queuedReleaseBalls > 0;

  // Stable controlled batch release loop (supports scheduled set & ultra-fast single-round burst)
  useEffect(() => {
    if (
      screen !== 'gameplay' ||
      submittingSession ||
      customModalTab !== null ||
      skinGalleryOpen ||
      exitConfirmModal !== null ||
      superFeverCelebrationOpen ||
      feverOverlayOpen ||
      fiveGoddessFever.isOverlayVisible ||
      roundState === 'WAITING_FOR_BALLS' ||
      roundState === 'SCORING' ||
      roundState === 'RESULT'
    ) {
      return;
    }
    if (!isBatchActive) return;

    const intervalMs =
      releaseMode === 'single_round'
        ? 62
        : activeSkillId === 'rapid_storm'
          ? 82
          : 128;

    const timer = window.setInterval(() => {
      if (remainingBallsRef.current <= 0) {
        setQueuedReleaseBalls(0);
        setReleaseMode('scheduled');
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
    submittingSession,
    customModalTab,
    skinGalleryOpen,
    exitConfirmModal,
    superFeverCelebrationOpen,
    feverOverlayOpen,
    fiveGoddessFever.isOverlayVisible,
    roundState,
    isBatchActive,
    releaseMode,
    activeSkillId,
  ]);

  useEffect(() => {
    if (queuedReleaseBalls === 0 && releaseMode !== 'scheduled') {
      setReleaseMode('scheduled');
    }
  }, [queuedReleaseBalls, releaseMode]);

  const handleCycleNeonPalette = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    const idx = NEON_PALETTES.findIndex((p) => p.id === activeNeonPaletteId);
    const next = NEON_PALETTES[(idx + 1) % NEON_PALETTES.length];
    setActiveNeonPaletteId(next.id);
  }, [activeNeonPaletteId]);

  const triggerSuperFeverGrandCelebration = useCallback(
    (achievedScore: number, awardMilestoneBonus: boolean) => {
      const milestoneBonus = awardMilestoneBonus ? 1000 : 0;
      if (milestoneBonus > 0) {
        bonusRecordsRef.current = [
          ...bonusRecordsRef.current,
          { type: 'super_harmony', awardedPoints: milestoneBonus, timestamp: Date.now() },
        ];
        setLiveSessionScore((s) => s + milestoneBonus);
      }

      setCelebrationSignal((c) => c + 1);
      setStageDialogue(activeGoddess.dialogues.victory);
      soundEngine.ensureContext();
      soundEngine.playBonusActivate();
      setSuperFeverCelebration(null);
    },
    [activeGoddess]
  );

  const trackSuperFeverScoreGain = useCallback(
    (deltaPoints: number) => {
      if (gameModeRef.current !== 'super_fever' || deltaPoints <= 0) return;
      const nextRunScore = superFeverRunScoreRef.current + deltaPoints;
      superFeverRunScoreRef.current = nextRunScore;
      setSuperFeverRunScore(nextRunScore);

      if (!superFeverMaxTriggeredRef.current && nextRunScore >= superFeverMaxTarget) {
        superFeverMaxTriggeredRef.current = true;
        setSuperFeverMaxAchieved(true);
        triggerSuperFeverGrandCelebration(nextRunScore, true);
      }
    },
    [superFeverMaxTarget, triggerSuperFeverGrandCelebration]
  );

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
          : activeSkillIdRef.current === 'split_shot'
            ? 1.35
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

      // Feed real gate hit into Five Goddess Fever State Machine (skipped while Mini-Game overlay is open)
      if (!feverOverlayOpenRef.current) {
        fiveGoddessFever.recordEvent({
          eventId: `gate_${payload.ballId}_${now}_${feverEventSeqRef.current++}`,
          kind: 'gate_hit',
          gateType: payload.gateType,
          basePoints: awardedPoints,
        });
      }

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

      // Harder progressive Fever Gauge starting at 1%, scaling tougher with each completed Fever cycle
      const rawGaugeGain =
        payload.gateType === 'super'
          ? 8
          : payload.gateType === 'fever'
            ? 5
            : payload.gateType === 'bonus'
              ? 3
              : payload.gateType === 'character'
                ? 2
                : 1;
      const skillBoostedGain =
        activeSkillIdRef.current === 'fever_surge' ? rawGaugeGain * 1.4 : rawGaugeGain;
      const cycleDivisor = 1 + feverCycleCountRef.current * 0.25;
      const gaugeGain = Math.max(1, Math.round(skillBoostedGain / cycleDivisor));
      const nextGauge = Math.min(100, Math.max(1, feverGaugeRef.current + gaugeGain));
      feverGaugeRef.current = nextGauge;
      setFeverGauge(nextGauge);

      // Mode Transitions driven by verified physics gate hits (NEVER leave gameplay screen!)
      if (
        payload.gateType === 'super' &&
        (currentMode === 'fever' || currentMode === 'super_fever')
      ) {
        const alreadyInSuperFever = currentMode === 'super_fever';
        superFeverCountRef.current += 1;
        setCelebrationSignal((c) => c + 1);
        boardRef.current?.triggerJackpotBurst();
        setGameMode('super_fever');
        setModeTimeLeft(config.superFeverDurationSec);
        arcadeBonusRef.current(config.superFeverDurationSec, 4, 'ซูเปอร์ฟีเวอร์ ×4!');
        setStageDialogue(activeGoddess.dialogues.superFever);
        soundEngine.playSuperFeverActivate();
        soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.superFever);
        if (!alreadyInSuperFever) {
          superFeverRunScoreRef.current = 0;
          superFeverMaxTriggeredRef.current = false;
          setSuperFeverRunScore(0);
          setSuperFeverMaxAchieved(false);
        } else {
          trackSuperFeverScoreGain(awardedPoints);
        }
        return;
      }

      if (currentMode === 'super_fever') {
        trackSuperFeverScoreGain(awardedPoints);
      }

      // Fever 100% Mini-Game Sequencer: NEVER overlap with Five Goddess Fever!
      // Step 1: If Five Goddess Fever is active, queue Mini-Game to trigger cleanly right after Fever returns to IDLE.
      // Step 2: Otherwise pause board & open Mini-Game immediately.
      if (nextGauge >= 100 && !feverOverlayOpenRef.current && !pendingFeverMinigameRef.current) {
        if (fiveGoddessFeverStateRef.current !== 'IDLE' || fiveGoddessOverlayOpenRef.current) {
          pendingFeverMinigameRef.current = true;
          setPendingFeverMinigame(true);
          setFeverGauge(100);
          return;
        }
        feverCountRef.current += 1;
        feverOverlayOpenRef.current = true;
        setCelebrationSignal((c) => c + 1);
        boardRef.current?.triggerJackpotBurst();
        setFeverGauge(100);
        setStageDialogue(activeGoddess.dialogues.fever);
        soundEngine.playFeverActivate();
        arcadeStopRef.current();
        setQueuedReleaseBalls(0);
        setFeverOverlayOpen(true);
        return;
      }

      if (payload.gateType === 'bonus') {
        setCelebrationSignal((c) => c + 1);
        setStageDialogue(activeGoddess.dialogues.bonus);
        soundEngine.playBonusActivate();
        arcadeBonusRef.current(18, 2, 'โบนัสอัตโนมัติ ×2!');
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
    [activeGoddess, config, trackSuperFeverScoreGain]
  );

  const handleExitFeverOverlay = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    feverOverlayOpenRef.current = false;
    setFeverOverlayOpen(false);
    // Reset Fever gauge strictly back to 1% and increase difficulty for the next cycle
    feverGaugeRef.current = 1;
    setFeverGauge(1);
    const nextCycle = feverCycleCountRef.current + 1;
    feverCycleCountRef.current = nextCycle;
    setFeverCycleCount(nextCycle);
    // Resume frozen steel balls with automatic Fever ×3 board boost (no popup notification box)
    setGameMode('fever');
    setModeTimeLeft(config.feverDurationSec);
    arcadeBonusRef.current(config.feverDurationSec, 3, 'โหมดฟีเวอร์ ×3!');
  }, [config.feverDurationSec]);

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
        trackSuperFeverScoreGain(payload.points);
      }
      arcadeDistanceRef.current(payload.points > 0 ? 10 : 4);
      soundEngine.playCollectionChannel(payload.points);
      fiveGoddessFever.recordEvent({
        eventId: `collect_${payload.ballId}_${payload.channelId}_${feverEventSeqRef.current++}`,
        kind: 'ball_collected',
        basePoints: payload.points,
      });
    },
    [trackSuperFeverScoreGain, fiveGoddessFever.recordEvent]
  );

  const handleObstacleScored = useCallback(
    (event: ObstacleCollisionEvent & { awardedPoints: number }) => {
      if (event.kind === 'bumper') {
        soundEngine.playBumperHit(0.9);
      } else if (event.kind === 'slingshot') {
        soundEngine.playSlingshotHit();
      } else if (event.kind === 'drop_target') {
        soundEngine.playDropTargetHit(false);
      } else if (event.kind === 'drop_bank_clear') {
        soundEngine.playDropTargetHit(true);
      } else if (event.kind === 'saucer') {
        soundEngine.playSaucerCapture();
      } else if (event.kind === 'jackpot_hole') {
        soundEngine.playJackpotHole();
      } else if (event.kind === 'stand_up_target' || event.kind === 'moving_target') {
        soundEngine.playDropTargetHit(false);
      } else if (event.kind === 'ramp') {
        soundEngine.playMechanicalHit(false, 0.75);
      }

      if (event.awardedPoints > 0) {
        bonusRecordsRef.current = [
          ...bonusRecordsRef.current,
          { type: 'bonus_lantern', awardedPoints: event.awardedPoints, timestamp: Date.now() },
        ];
        setLiveSessionScore((s) => s + event.awardedPoints);
        trackSuperFeverScoreGain(event.awardedPoints);
        if (
          event.kind === 'drop_bank_clear' ||
          event.kind === 'jackpot_hole' ||
          event.kind === 'saucer'
        ) {
          arcadeNotifyRef.current(`${event.label} +${event.awardedPoints.toLocaleString()} แต้ม!`);
        }
      }

      const now = performance.now();
      if (now - lastCollisionDistanceAtRef.current >= 280) {
        lastCollisionDistanceAtRef.current = now;
        arcadeDistanceRef.current(event.kind === 'jackpot_hole' || event.kind === 'drop_bank_clear' ? 12 : 3);
      }
      fiveGoddessFever.recordEvent({
        eventId: `obs_${event.kind}_${Math.round(now)}_${feverEventSeqRef.current++}`,
        kind: 'obstacle_hit',
        basePoints: event.awardedPoints,
        intensity: event.kind === 'jackpot_hole' || event.kind === 'drop_bank_clear' ? 1.8 : 1,
      });
    },
    [trackSuperFeverScoreGain, fiveGoddessFever.recordEvent]
  );

  const handleSpinnerScored = useCallback(
    (payload: { label: string; points: number; intensity: number }) => {
      soundEngine.playWindmillHit(Math.max(5, payload.intensity * 11));
      if (payload.points > 0) {
        bonusRecordsRef.current = [
          ...bonusRecordsRef.current,
          { type: 'bonus_lantern', awardedPoints: payload.points, timestamp: Date.now() },
        ];
        setLiveSessionScore((s) => s + payload.points);
        trackSuperFeverScoreGain(payload.points);
      }
      const now = performance.now();
      if (now - lastCollisionDistanceAtRef.current >= 320) {
        lastCollisionDistanceAtRef.current = now;
        arcadeDistanceRef.current(2);
      }
      fiveGoddessFever.recordEvent({
        eventId: `spin_${Math.round(now)}_${feverEventSeqRef.current++}`,
        kind: 'spinner_hit',
        basePoints: payload.points,
        intensity: payload.intensity,
      });
    },
    [trackSuperFeverScoreGain, fiveGoddessFever.recordEvent]
  );

  const handleBonusEvent = useCallback(
    (event: BonusRewardEvent) => {
      if (event.type === 'multiball_start') {
        soundEngine.playMultiballStart();
      } else if (event.type === 'jackpot_start' || event.type === 'mission_complete') {
        soundEngine.playJackpotHole();
      } else if (event.type === 'ball_save_triggered') {
        soundEngine.playBallSave();
      }

      if (event.rewardPoints > 0) {
        bonusRecordsRef.current = [
          ...bonusRecordsRef.current,
          { type: 'super_harmony', awardedPoints: event.rewardPoints, timestamp: Date.now() },
        ];
        setLiveSessionScore((s) => s + event.rewardPoints);
        trackSuperFeverScoreGain(event.rewardPoints);
      }
      arcadeNotifyRef.current(`${event.title} · ${event.subtitle}`);
      fiveGoddessFever.recordEvent({
        eventId: `bonus_${event.type}_${Date.now()}_${feverEventSeqRef.current++}`,
        kind: 'bonus_hit',
        basePoints: event.rewardPoints,
      });
    },
    [trackSuperFeverScoreGain, fiveGoddessFever.recordEvent]
  );

  const handleNovelLineChanged = useCallback(() => {
    setAnnouncements((prev) =>
      appendQueuedAnnouncement(prev, '✦ คลังนิยายมีข้อความใหม่')
    );
  }, []);

  // Step 1 of End-of-Round: Stop new launches immediately & wait until EVERY ball settles in a final channel/gate!
  const handleFinishSession = useCallback(() => {
    if (
      submittingSession ||
      (ballsLaunchedRef.current === 0 && activeBallsRef.current === 0) ||
      roundStateRef.current === 'WAITING_FOR_BALLS' ||
      roundStateRef.current === 'SCORING' ||
      roundStateRef.current === 'RESULT'
    ) {
      return;
    }
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    setExitConfirmModal(null);
    setSkinGalleryOpen(false);
    setCustomModalTab(null);
    setQueuedReleaseBalls(0);
    arcadeStopRef.current('กำลังรอลูกเหล็กสุดท้ายเข้าช่องรับเพื่อสรุปผล...');
    boardRef.current?.setAcceptingLaunches(false);
    boardRef.current?.setFastSettleMode(true);
    setRoundState('WAITING_FOR_BALLS');
  }, [submittingSession]);

  // Auto-recovery watchdog for Exit Confirmation Modal:
  // If steel balls stop moving or fail to drain while waiting to exit, automatically settle & count all scores and exit the round!
  useEffect(() => {
    if (!exitConfirmModal) return;
    if (activeBallsRef.current <= 0 && roundStateRef.current !== 'WAITING_FOR_BALLS') return;

    boardRef.current?.setFastSettleMode(true);
    const openedAt = performance.now();
    let lastCount = activeBallsRef.current;
    let lastProgressAt = openedAt;
    let stoppedSince: number | null = null;
    let autoTriggered = false;

    const timer = window.setInterval(() => {
      if (autoTriggered) return;
      const now = performance.now();
      const currentCount = activeBallsRef.current;

      if (currentCount !== lastCount) {
        lastCount = currentCount;
        lastProgressAt = now;
      }

      if (currentCount > 0) {
        const allStopped = boardRef.current?.areAllActiveBallsStopped() ?? false;
        if (allStopped) {
          stoppedSince ??= now;
        } else {
          stoppedSince = null;
        }

        const stalledStopped = stoppedSince !== null && now - stoppedSince >= 950;
        const stalledNoProgress = now - lastProgressAt >= 2400;
        const exceededMaxWait = now - openedAt >= 4200;

        if (stalledStopped || stalledNoProgress || exceededMaxWait) {
          autoTriggered = true;
          boardRef.current?.forceSettleAllActiveBalls('exit_modal_stalled_auto_settle');
          setExitConfirmModal(null);
          if (ballsLaunchedRef.current > 0) {
            handleFinishSession();
          } else {
            commitScreenChange(exitConfirmModal.targetScreen, {
              pushHistory: !exitConfirmModal.isBackAction,
              pushBrowser: true,
            });
          }
        }
      }
    }, 220);

    return () => {
      window.clearInterval(timer);
      if (roundStateRef.current !== 'WAITING_FOR_BALLS') {
        boardRef.current?.setFastSettleMode(false);
      }
    };
  }, [exitConfirmModal, handleFinishSession, commitScreenChange]);

  // Step 2 of End-of-Round: Strictly execute final scoring ONCE — with automatic stalled-ball settlement so exit NEVER hangs!
  useEffect(() => {
    if (roundState !== 'WAITING_FOR_BALLS') return;

    boardRef.current?.setFastSettleMode(true);
    const waitStartedAt = performance.now();
    let lastBallCount = activeBallsRef.current;
    let lastProgressAt = waitStartedAt;
    let stoppedSince: number | null = null;

    const tryFinalizeRound = async () => {
      if (roundScoringLockRef.current) return;
      const now = performance.now();
      let snap = boardRef.current?.getRoundLedgerSnapshot() ?? null;
      if (!snap) return;

      if (snap.activeBallCount !== lastBallCount) {
        lastBallCount = snap.activeBallCount;
        lastProgressAt = now;
      }

      // If any balls remain in the cabinet and have stopped moving (or stalled), force-settle & score them automatically!
      if (snap.activeBallCount > 0) {
        const allStopped = boardRef.current?.areAllActiveBallsStopped() ?? false;
        if (allStopped) {
          stoppedSince ??= now;
        } else {
          stoppedSince = null;
        }

        const stoppedTooLong = stoppedSince !== null && now - stoppedSince >= 900;
        const noDrainProgress = now - lastProgressAt >= 2200;
        const exceededCap = now - waitStartedAt >= 4200;

        if (stoppedTooLong || noDrainProgress || exceededCap) {
          boardRef.current?.forceSettleAllActiveBalls('round_end_stalled_auto_settle');
          snap = boardRef.current?.getRoundLedgerSnapshot() ?? snap;
        }
      } else if (!snap.allBallsSettled || snap.pendingScoreEvents > 0) {
        // Reconcile any orphan ledger records when zero balls remain physically on the board
        boardRef.current?.forceSettleAllActiveBalls('round_end_ledger_reconcile');
        snap = boardRef.current?.getRoundLedgerSnapshot() ?? snap;
      }

      if (snap.activeBallCount === 0 && snap.pendingScoreEvents === 0 && snap.allBallsSettled) {
        if (!snap.mechanismsSafe && now - waitStartedAt < 1200) {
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
            profile: profileRef.current,
            characterId: activeGoddess.id,
            activeSkillId: activeSkillIdRef.current,
            ballsLaunched: Math.min(500, Math.max(1, ballsLaunchedRef.current)),
            rawClientScore: finalClientScore,
            gateEvents: gateEventsRef.current.slice(-500),
            collectionChannelEvents: collectionEventsRef.current.slice(-500),
            bonusChallenges: bonusRecordsRef.current,
            feverCount: feverCountRef.current,
            superFeverCount: superFeverCountRef.current,
            config: configRef.current,
          });
          setFinalRoundLedger(snap);
          setProfile(updatedProfile);
          setLastResult(result);
          setRoundState('RESULT');
          boardRef.current?.setFastSettleMode(false);
          soundEngine.playVictory();
          soundEngine.speakCharacterLine(activeGoddess, activeGoddess.dialogues.victory);
          commitScreenChange('results');
        } catch {
          roundScoringLockRef.current = false;
          setRoundState('ACTIVE_PLAY');
          boardRef.current?.setAcceptingLaunches(true);
          boardRef.current?.setSafeParkingMode(false);
          boardRef.current?.setFastSettleMode(false);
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
  }, [roundState, activeGoddess, commitScreenChange]);

  const lightingMode: LightingMode = lightingErrorFlash
    ? 'error'
    : screen === 'super_fever' || gameMode === 'super_fever'
      ? 'super_fever'
      : feverOverlayOpen || gameMode === 'fever'
        ? 'fever'
        : screen === 'characters' || gameMode === 'character_chance'
          ? 'character'
            : screen === 'gameplay'
              ? 'normal'
              : 'idle';

  const effectiveLightIntensity =
    config.lightingPreset === 'minimal'
      ? audioSettings.lightingIntensity * 0.45
      : config.lightingPreset === 'soft_luxury'
        ? audioSettings.lightingIntensity * 0.72
        : audioSettings.lightingIntensity;

  const navItems: Array<{ id: ScreenId; label: string }> = [
    { id: 'gameplay', label: 'เล่นตู้' },
    { id: 'novel', label: 'คลังนิยาย' },
    { id: 'characters', label: 'เทพธิดา' },
    { id: 'gallery', label: 'แกลเลอรี' },
    { id: 'ranking', label: 'อันดับโลก' },
    { id: 'profile', label: 'โปรไฟล์' },
  ];

  return (
    <CabinetLighting
      mode={lightingMode}
      world={activeWorld}
      previewWorld={previewWorld}
      character={activeGoddess}
      neonPalette={activeNeonPalette}
      intensity={effectiveLightIntensity}
      reducedMotion={audioSettings.reducedMotion}
      qualityPreset={audioSettings.qualityPreset ?? 'auto'}
      celebrationSignal={celebrationSignal}
      onBackgroundPerformanceUpdate={(snap) => setResolvedBgQualityTier(snap.tier)}
    >
      {/* Strict 3-Zone Top Bar Contract (Thai) with Top-Left Back Button & Safe Area Support */}
      <header
        className="sticky top-[5px] z-30 border-b bg-[#080412] pt-[env(safe-area-inset-top)] md:bg-[#080412]/94 md:backdrop-blur-md"
        style={{
          borderColor: `${activeNeonPalette.primary}40`,
          boxShadow: `0 4px 18px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.14)')}`,
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-5 md:gap-6 md:px-6 md:py-2.5">
          {/* Zone 1: Prominent Top-Left Back Button (when not on Menu) + Single-line Neon Brand Wordmark */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {screen !== 'menu' && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.ensureContext();
                  soundEngine.playUiClick();
                  requestNavigateBack(false);
                }}
                aria-label="กลับหน้าก่อนหน้า"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-purple-300/40 bg-[#1a0e32] px-3 text-xs font-bold text-zinc-100 shadow-md transition-transform hover:border-cyan-300/60 hover:bg-[#241344] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:px-3.5 sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-cyan-300" />
                <span>กลับ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.ensureContext();
                soundEngine.playUiClick();
                requestNavigate('menu');
              }}
              className="font-display neon-text-flow min-h-[44px] cursor-pointer touch-manipulation truncate text-left text-sm font-extrabold tracking-wide whitespace-nowrap sm:text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              style={{
                backgroundImage: activeNeonPalette.textGradient,
                filter: `drop-shadow(0 0 8px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.45)')})`,
              }}
            >
              ห้าเทพธิดา ปาจิงโกะ
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="เมนูนำทางหลัก"
            className="hidden items-center gap-5 text-sm font-medium text-zinc-300 md:flex lg:gap-6"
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
                    requestNavigate(item.id);
                  }}
                  className={`min-h-[44px] cursor-pointer touch-manipulation border-b-2 px-1 py-1 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    active
                      ? 'font-bold text-white'
                      : 'border-transparent text-zinc-300 hover:border-white/30 hover:text-white'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: activeNeonPalette.primary,
                          textShadow: `0 0 10px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.55)')}`,
                        }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact Shuffled BGM Controls + 1 Primary Action Button */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              className="flex items-center rounded-xl border border-pink-400/25 bg-[#150a28]/90 px-1 py-0.5 shadow-inner"
              title={
                bgmState.currentTrack
                  ? `เพลงสุ่มต่อเนื่อง (${bgmState.currentTrack.index}/${bgmState.totalTracks}): ${bgmState.currentTrack.title}`
                  : 'เพลงประกอบเกมแบบสุ่มต่อเนื่อง (10 เพลง)'
              }
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.ensureContext();
                  if (audioSettings.muted) {
                    setAudioSettings((prev) => ({ ...prev, muted: false }));
                    soundEngine.unlockBgmOnGesture();
                  } else {
                    soundEngine.toggleBgmPlayPause();
                  }
                }}
                aria-label={bgmState.isPlaying ? 'หยุดเพลงชั่วคราว' : 'เล่นเพลงแบบสุ่ม'}
                className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold text-pink-200 transition hover:bg-pink-500/20 active:scale-95"
              >
                {bgmState.isPlaying ? (
                  <Pause className="h-3.5 w-3.5 shrink-0 text-pink-300" />
                ) : (
                  <Play className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                )}
                <span className="hidden max-w-[116px] truncate xl:inline">
                  {bgmState.currentTrack
                    ? bgmState.currentTrack.title
                    : 'เพลงสุ่ม 10 เพลง'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.ensureContext();
                  if (audioSettings.muted) {
                    setAudioSettings((prev) => ({ ...prev, muted: false }));
                  }
                  soundEngine.playNextRandomTrack();
                }}
                aria-label="สุ่มเพลงถัดไป"
                title="สุ่มเพลงถัดไป"
                className="inline-flex min-h-[40px] min-w-[36px] cursor-pointer touch-manipulation items-center justify-center rounded-lg text-cyan-200 transition hover:bg-cyan-500/20 active:scale-95"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.ensureContext();
                soundEngine.playUiClick();
                if (screen === 'gameplay') {
                  requestNavigate('settings');
                } else {
                  handleStartPlay();
                }
              }}
              className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl px-3.5 py-2 text-xs font-extrabold text-zinc-950 transition-transform active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:px-4 sm:text-sm"
              style={{
                background: `linear-gradient(135deg, ${activeNeonPalette.primary}, ${activeNeonPalette.secondary})`,
                boxShadow: `0 0 14px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.38)')}`,
              }}
            >
              {screen === 'gameplay' ? 'ตั้งค่าตู้' : 'เข้าเล่นตู้'}
            </button>
          </div>
        </div>

        {/* Mobile Compact Horizontal Nav Strip (>=44px touch height, thumb-friendly) */}
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto border-t border-white/8 px-2.5 py-1.5 text-xs md:hidden">
          {navItems.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.ensureContext();
                  soundEngine.playUiClick();
                  requestNavigate(item.id);
                }}
                className={`min-h-[44px] flex-1 cursor-pointer touch-manipulation rounded-xl px-2.5 font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  active
                    ? 'border border-purple-400/50 bg-purple-500/25 text-white'
                    : 'text-zinc-300 active:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Screen Router (Compositor-Only Smooth Entrance Transition) */}
      <div key={screen} className="animate-screen-enter flex flex-1 flex-col">
        {screen === 'menu' ? (
          <MainMenuScreen
            profile={profile}
            config={config}
            activeWorld={activeWorld}
            activeNeonPalette={activeNeonPalette}
            isAdmin={isAdmin}
            onNavigate={(s) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              requestNavigate(s);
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
            onOpenBackgroundSelector={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setPreviewWorld(null);
              setBackgroundSelectorOpen(true);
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
            onRegisterBackInterceptor={registerBackInterceptor}
          />
        ) : screen === 'gameplay' ? (
          <GameplayScreen
            boardRef={boardRef}
            arcade={arcade}
            lockedCabinetId={lockedCabinetId}
            discoveredCabinets={discoveredCabinets}
            roundState={roundState}
            ledgerSnapshot={ledgerSnapshot}
            character={activeGoddess}
            activeWorld={activeWorld}
            activeSkill={activeSkill}
            activeNeonTitle={activeNeonTitle}
            activeNeonPalette={activeNeonPalette}
            activeSkin={activeSkin}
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
            releaseCount={releaseCount}
            queuedReleaseBalls={queuedReleaseBalls}
            windmillSpeed={windmillSpeed}
            launchPower={launchPower}
            stageDialogue={stageDialogue}
            recentEvents={recentEvents}
            superFeverRunScore={superFeverRunScore}
            superFeverMaxTarget={superFeverMaxTarget}
            superFeverMaxAchieved={superFeverMaxAchieved}
            paused={
              roundState !== 'WAITING_FOR_BALLS' &&
              exitConfirmModal === null &&
              (submittingSession ||
                customModalTab !== null ||
                skinGalleryOpen ||
                backgroundSelectorOpen ||
                superFeverCelebrationOpen ||
                feverOverlayOpen ||
                fiveGoddessFever.isOverlayVisible)
            }
            controlsLocked={
              exitConfirmModal !== null || skinGalleryOpen || backgroundSelectorOpen
            }
            onRegisterBackInterceptor={registerBackInterceptor}
            muted={audioSettings.muted}
            audioSettings={audioSettings}
            reactionTick={reactionTick}
            lastHitGateType={lastHitGateType}
            lightingIntensity={effectiveLightIntensity}
            onSelectWorld={(w) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setActiveWorld(w);
            }}
            onOpenBackgroundSelector={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setPreviewWorld(null);
              setBackgroundSelectorOpen(true);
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
            onOpenSkinGallery={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setSkinGalleryOpen(true);
            }}
            onCycleNeonPalette={handleCycleNeonPalette}
            onPowerChange={setLaunchPower}
            onLaunch={() => {
              handleLaunchBall();
            }}
            onInsertCoins={handleInsertCoins}
            onReleaseCountChange={setReleaseCount}
            onReleaseBatch={handleStartBallRelease}
            onStopReleaseBatch={handleStopBallRelease}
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
              if (now - lastFeverPinChargeAtRef.current >= 180) {
                lastFeverPinChargeAtRef.current = now;
                fiveGoddessFever.recordEvent({
                  eventId: `pin_${Math.round(now)}_${feverEventSeqRef.current++}`,
                  kind: 'pin_hit',
                  intensity: Math.min(1.5, Math.max(0.6, speed / 8)),
                });
              }
            }}
            onWindmillCollision={(speed) => {
              soundEngine.playWindmillHit(speed);
              const now = performance.now();
              if (now - lastCollisionDistanceAtRef.current >= 400) {
                lastCollisionDistanceAtRef.current = now;
                arcadeDistanceRef.current(2);
              }
              if (now - lastFeverMechChargeAtRef.current >= 180) {
                lastFeverMechChargeAtRef.current = now;
                fiveGoddessFever.recordEvent({
                  eventId: `wm_${Math.round(now)}_${feverEventSeqRef.current++}`,
                  kind: 'windmill_hit',
                  intensity: Math.min(1.5, Math.max(0.7, speed / 7)),
                });
              }
            }}
            onMechanicalCollision={({ isSpringOrKicker, intensity }) => {
              soundEngine.playMechanicalHit(isSpringOrKicker, intensity);
              const now = performance.now();
              if (now - lastCollisionDistanceAtRef.current >= 380) {
                lastCollisionDistanceAtRef.current = now;
                arcadeDistanceRef.current(isSpringOrKicker ? 3 : 1);
              }
              if (now - lastFeverMechChargeAtRef.current >= 160) {
                lastFeverMechChargeAtRef.current = now;
                fiveGoddessFever.recordEvent({
                  eventId: `mech_${Math.round(now)}_${feverEventSeqRef.current++}`,
                  kind: 'mechanical_hit',
                  intensity: isSpringOrKicker ? Math.max(1.2, intensity) : intensity,
                });
              }
            }}
            onElectricArc={(intensity) => soundEngine.playElectricArc(intensity)}
            onBallCollected={handleBallCollected}
            onActiveBallCountChange={setActiveBalls}
            onLedgerUpdated={setLedgerSnapshot}
            roundSession={roundSession}
            bonusSnapshot={bonusSnapshot}
            announcements={announcements}
            onNovelLineChanged={handleNovelLineChanged}
            onObstacleScored={handleObstacleScored}
            onSpinnerScored={handleSpinnerScored}
            onBonusEvent={handleBonusEvent}
            onBonusSnapshotUpdated={setBonusSnapshot}
            onFinishSession={handleFinishSession}
            fiveGoddessFeverSnapshot={fiveGoddessFever.snapshot}
            pendingFeverMinigame={pendingFeverMinigame}
            onToggleMute={() =>
              setAudioSettings((s) => ({ ...s, muted: !s.muted }))
            }
            onNavigate={(nextScreen) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              requestNavigate(nextScreen);
            }}
          />
        ) : screen === 'novel' ? (
          <NovelSystemScreen
            initialCharacterId={activeGoddess.id}
            profile={profile}
            config={config}
            onRegisterBackInterceptor={registerBackInterceptor}
          />
        ) : screen === 'fever' || screen === 'freegame' ? (
          <MainMenuScreen
            profile={profile}
            config={config}
            activeWorld={activeWorld}
            activeNeonPalette={activeNeonPalette}
            isAdmin={isAdmin}
            onNavigate={(s) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              requestNavigate(s);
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
        ) : screen === 'super_fever' ? (
          <MainMenuScreen
            profile={profile}
            config={config}
            activeWorld={activeWorld}
            activeNeonPalette={activeNeonPalette}
            isAdmin={isAdmin}
            onNavigate={(s) => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              requestNavigate(s);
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
        ) : screen === 'results' ? (
          <ResultsScreen
            result={lastResult}
            roundLedger={finalRoundLedger}
            onPlayAgain={handlePlayAgain}
            onNavigate={(s) => requestNavigate(s)}
          />
        ) : screen === 'gallery' ? (
          <GalleryScreen
            profile={profile}
            onPlayVoice={(g, line) => {
              soundEngine.ensureContext();
              soundEngine.speakCharacterLine(g, line);
            }}
            onRegisterBackInterceptor={registerBackInterceptor}
          />
        ) : screen === 'profile' ? (
          <ProfileScreen
            profile={profile}
            history={history}
            loadingHistory={false}
            onUpdateDisplayName={async (name) => {
              const safe = sanitizeDisplayName(name);
              const updated = {
                ...profile,
                displayName: safe,
              };
              setProfile(updated);
              saveGuestProfile(updated);
            }}
            onNavigate={(s) => requestNavigate(s)}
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
            onOpenBackgroundSelector={() => {
              soundEngine.ensureContext();
              soundEngine.playUiClick();
              setPreviewWorld(null);
              setBackgroundSelectorOpen(true);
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
            onTestSuperFeverCelebration={() => {
              triggerSuperFeverGrandCelebration(superFeverMaxTarget + 1250, false);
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

      {/* Fever 100%-Only Full-Screen Overlay (6 Mini-Games Exclusively Here — Single Play Only When Gauge Hits 100%) */}
      {feverOverlayOpen && screen === 'gameplay' && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#06030f]">
          <FeverStageScreen
            profile={profile}
            character={activeGoddess}
            bonusBalls={config.feverBonusBalls}
            durationSec={config.feverDurationSec}
            sessionScore={liveSessionScore}
            isFeverTriggered={true}
            singlePlayMode={true}
            initialHistory={freeGameHistory}
            historyLoading={false}
            scoreInterface={freeGameScoreInterface}
            audioSettings={audioSettings}
            onToggleMute={() => setAudioSettings((s) => ({ ...s, muted: !s.muted }))}
            onUpdateAudioSettings={setAudioSettings}
            onContinueToBoard={handleExitFeverOverlay}
            onBackToMenu={handleExitFeverOverlay}
          />
        </div>
      )}

      {/* Active Gameplay Exit Protection Modal (Blocks exit while balls move & preserves score/balls) */}
      {exitConfirmModal !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-gameplay-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
          onClick={() => setExitConfirmModal(null)}
        >
          <div
            className="animate-modal-enter w-full max-w-md rounded-2xl border border-purple-400/40 bg-[#120824] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  activeBalls > 0 || roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING'
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                    : 'border-amber-400/50 bg-amber-500/18 text-amber-300'
                }`}
              >
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="exit-gameplay-title"
                  className="font-display text-lg font-extrabold text-zinc-100"
                >
                  {activeBalls > 0 || roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING'
                    ? 'ลูกเหล็กกำลังเคลื่อนที่บนกระดาน'
                    : 'ต้องการออกจากหน้าตู้ชั่วคราวหรือไม่?'}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                  {activeBalls > 0 || roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING'
                    ? `ยังมีลูกเหล็กกำลังวิ่งอยู่ในตู้ ${activeBalls} ลูก กรุณารอสักครู่ให้ลูกเหล็กตกเข้าช่องรับทั้งหมดก่อน (หากลูกเหล็กหยุดนิ่ง ระบบจะนับคะแนนและออกจากเกมให้อัตโนมัติ)`
                    : 'คะแนนรอบนี้และลูกเหล็กคงเหลือทั้งหมดจะถูกเก็บรักษาไว้ ไม่ถูกรีเซ็ต คุณสามารถกลับมาเล่นต่อได้ทันที'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-black/40 p-3 text-center">
              <div>
                <div className="text-xs text-zinc-400">คะแนนรอบนี้</div>
                <div className="font-mono-num mt-0.5 text-base font-black text-amber-300">
                  {liveSessionScore.toLocaleString()} แต้ม
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">ลูกเหล็กคงเหลือ / ในตู้</div>
                <div className="font-mono-num mt-0.5 text-base font-black text-cyan-300">
                  {remainingBalls} / {activeBalls} ลูก
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setExitConfirmModal(null);
                }}
                className="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-500 px-4 text-sm font-extrabold text-white shadow-lg transition-transform active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                เล่นต่อในตู้
              </button>

              <button
                type="button"
                disabled={
                  activeBalls > 0 || roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING'
                }
                onClick={handleConfirmExitGameplay}
                className="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-4 text-sm font-bold text-cyan-100 transition-transform hover:bg-cyan-500/25 active:scale-95 disabled:cursor-not-allowed disabled:border-rose-400/35 disabled:bg-rose-500/12 disabled:text-rose-200/80"
              >
                <ArrowLeft className="h-4 w-4" />
                {activeBalls > 0 || roundState === 'WAITING_FOR_BALLS' || roundState === 'SCORING'
                  ? `กำลังนับลูกเหล็กอัตโนมัติ (${activeBalls} ลูก)...`
                  : 'กลับหน้าก่อนหน้า (เก็บคะแนนไว้)'}
              </button>

              {(ballsLaunched > 0 || activeBalls > 0) &&
                roundState !== 'WAITING_FOR_BALLS' &&
                roundState !== 'SCORING' && (
                  <button
                    type="button"
                    onClick={() => {
                      boardRef.current?.forceSettleAllActiveBalls('user_instant_finish_settle');
                      setExitConfirmModal(null);
                      handleFinishSession();
                    }}
                    className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/12 px-4 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/22 active:scale-95"
                  >
                    <Flag className="h-4 w-4" />
                    จบเกมรอบนี้และบันทึกคะแนนทันที
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* 30 Unlockable Titles & 10 Locked Cabinet Skills Modal */}
      {customModalTab !== null && (
        <CabinetCustomizationModal
          initialTab={customModalTab}
          activeTitleId={activeNeonTitle.id}
          activeSkillId={activeSkillId}
          lockedCabinetId={lockedCabinetId}
          unlockStats={titleUnlockStats}
          onSelectTitle={(titleId) => {
            const candidate = NEON_TITLE_MAP[titleId];
            if (!candidate || !evaluateTitleUnlock(candidate, titleUnlockStats).unlocked) return;
            soundEngine.ensureContext();
            soundEngine.playUiClick();
            setActiveNeonTitleId(titleId);
          }}
          onClose={() => {
            soundEngine.playUiClick();
            setCustomModalTab(null);
          }}
        />
      )}

      {/* 10 Official Cabinet Skin Gallery Modal (Instant Switch Without Resetting Gameplay) */}
      {skinGalleryOpen && (
        <CabinetSkinGalleryModal
          activeSkinId={activeSkinId}
          character={activeGoddess}
          lockedCabinet={lockedCabinetConfig}
          activeSkill={activeSkill}
          onSelectSkin={(skinId) => {
            soundEngine.ensureContext();
            soundEngine.playUiClick();
            setActiveSkinId(skinId);
          }}
          onClose={() => {
            soundEngine.ensureContext();
            soundEngine.playUiClick();
            setSkinGalleryOpen(false);
          }}
        />
      )}

      {/* Classic Five Goddess Fever Overlay (Tier 1 FEVER ×2 -> Tier 2 SUPER FEVER ×3 -> Tier 3 OVERDRIVE ×5) */}
      <FiveGoddessFeverOverlay
        visible={screen === 'gameplay' && !feverOverlayOpen && fiveGoddessFever.isOverlayVisible}
        snapshot={fiveGoddessFever.snapshot}
        muted={audioSettings.muted}
        reducedMotion={audioSettings.reducedMotion}
        onToggleSelectGoddess={(elementId) => {
          fiveGoddessFever.toggleSelectGoddess(elementId);
        }}
        onConfirmSelection={fiveGoddessFever.confirmGoddessSelection}
        onSkipAnimation={fiveGoddessFever.skipAnimation}
        onTogglePause={fiveGoddessFever.togglePause}
        onToggleMute={() => setAudioSettings((s) => ({ ...s, muted: !s.muted }))}
      />

      {/* Premium 3D Living Background Selector Modal (Live Preview + Confirm / Cancel Revert) */}
      <BackgroundSelector
        open={backgroundSelectorOpen}
        currentSceneId={activeWorld}
        previewSceneId={previewWorld}
        qualityPreset={audioSettings.qualityPreset ?? 'auto'}
        resolvedQualityTier={resolvedBgQualityTier}
        onPreviewChange={(nextId) => {
          soundEngine.ensureContext();
          soundEngine.playUiClick();
          setPreviewWorld(nextId);
        }}
        onConfirm={(selectedId) => {
          soundEngine.ensureContext();
          soundEngine.playUiClick();
          setActiveWorld(selectedId);
          setPreviewWorld(null);
          setBackgroundSelectorOpen(false);
        }}
        onCancel={() => {
          soundEngine.ensureContext();
          soundEngine.playUiClick();
          setPreviewWorld(null);
          setBackgroundSelectorOpen(false);
        }}
        onQualityChange={(preset) => {
          soundEngine.ensureContext();
          soundEngine.playUiClick();
          setAudioSettings((prev) => ({ ...prev, qualityPreset: preset }));
        }}
      />

      {/* Mobile & PC Right-Edge Scroll Tab + 2 Quick Burst Fire Buttons */}
      <MobileScrollTab
        neonPalette={activeNeonPalette}
        reducedMotion={audioSettings.reducedMotion}
        routeKey={screen}
        hidden={
          feverOverlayOpen ||
          fiveGoddessFever.isOverlayVisible ||
          exitConfirmModal !== null ||
          customModalTab !== null ||
          skinGalleryOpen ||
          backgroundSelectorOpen ||
          superFeverCelebrationOpen
        }
        gameplayFireControls={
          screen === 'gameplay'
            ? {
                remainingBalls,
                releaseCount,
                queuedReleaseBalls,
                activeReleaseMode: queuedReleaseBalls > 0 ? releaseMode : null,
                disabled:
                  submittingSession ||
                  roundState === 'WAITING_FOR_BALLS' ||
                  roundState === 'SCORING' ||
                  roundState === 'RESULT',
                onCycleReleaseCount: () => {
                  soundEngine.ensureContext();
                  soundEngine.playUiClick();
                  const presets = [5, 10, 15, 25, 50];
                  const idx = presets.indexOf(releaseCount);
                  const next = presets[(idx + 1) % presets.length];
                  setReleaseCount(next);
                },
                onFireScheduledSet: () => {
                  if (queuedReleaseBalls > 0 && releaseMode === 'scheduled') {
                    handleStopBallRelease();
                  } else {
                    handleStartBallRelease(releaseCount, 'scheduled');
                  }
                },
                onFireSingleRoundSet: () => {
                  if (queuedReleaseBalls > 0 && releaseMode === 'single_round') {
                    handleStopBallRelease();
                  } else {
                    handleStartSingleRoundBurst();
                  }
                },
              }
            : undefined
        }
      />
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

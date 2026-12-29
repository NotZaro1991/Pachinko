import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_GAME_CONFIG, FIVE_GODDESSES } from '../data/characters';
import {
  FREE_GAME_MAX_REWARD_MAP,
  type FreeGameHistoryRecord,
  type FreeGameId,
  type FreeGameOutcome,
} from '../freegame/types';
import type {
  AudioSettings,
  BonusChallengeRecord,
  CharacterId,
  GameConfig,
  GateType,
  LeaderboardEntry,
  PhysicsGateEvent,
  PlayerProfile,
  SessionResult,
} from '../types/game';

const GUEST_PROFILE_KEY = 'five_goddess_guest_profile_v1';
const GUEST_HISTORY_KEY = 'five_goddess_guest_history_v1';
const FREE_GAME_HISTORY_KEY = 'five_goddess_free_game_history_v1';
const AUDIO_SETTINGS_KEY = 'five_goddess_audio_settings_v1';

const VALID_FREE_GAME_IDS: FreeGameId[] = [
  'lucky_card',
  'mini_slot',
  'mystery_box',
  'lucky_fishing',
  'lucky_wheel',
  'perfect_stop',
];

const processedFreeGameRoundIds = new Set<string>();

const VALID_CHAR_IDS: CharacterId[] = [
  'sakura',
  'mizuki',
  'akari',
  'yuki',
  'hinata',
  'reina',
  'kaori',
  'mirai',
  'sora',
  'ayame',
];

const STARTER_CHAR_IDS: CharacterId[] = ['sakura', 'mizuki', 'akari', 'reina'];

export function sanitizeDisplayName(name: string): string {
  const cleaned = name.replace(/\s+/g, ' ').trim().slice(0, 40);
  return cleaned.length > 0 ? cleaned : 'ผู้เล่นอาร์เคด';
}

export function createDefaultGuestProfile(): PlayerProfile {
  return {
    uid: 'guest_local',
    displayName: 'ผู้เล่นอาร์เคด',
    selectedCharacterId: 'sakura',
    unlockedCharacters: [...STARTER_CHAR_IDS],
    unlockedCollectibles: [],
    totalPoints: 0,
    bestScore: 0,
    sessionsPlayed: 0,
    totalBallsLaunched: 0,
    feverCount: 0,
    superFeverCount: 0,
    role: 'player',
    isGuest: true,
  };
}

export function loadGuestProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_KEY);
    if (!raw) return createDefaultGuestProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const mergedUnlocked = Array.from(
      new Set<CharacterId>([
        ...STARTER_CHAR_IDS,
        ...(Array.isArray(parsed.unlockedCharacters)
          ? (parsed.unlockedCharacters.filter((id) =>
              VALID_CHAR_IDS.includes(id as CharacterId)
            ) as CharacterId[])
          : []),
      ])
    );
    const normalizedName =
      parsed.displayName && parsed.displayName !== 'Arcade Guest'
        ? sanitizeDisplayName(parsed.displayName)
        : 'ผู้เล่นอาร์เคด';
    return {
      ...createDefaultGuestProfile(),
      ...parsed,
      displayName: normalizedName,
      unlockedCharacters: mergedUnlocked,
      uid: 'guest_local',
      isGuest: true,
      role: 'player',
    };
  } catch {
    return createDefaultGuestProfile();
  }
}

export function saveGuestProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify({ ...profile, isGuest: true }));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadGuestHistory(): SessionResult[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SessionResult[]).slice(0, 25) : [];
  } catch {
    return [];
  }
}

export function saveGuestHistory(history: SessionResult[]): void {
  try {
    localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(history.slice(0, 25)));
  } catch {
    // Ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) {
      return {
        musicVolume: DEFAULT_GAME_CONFIG.defaultMusicVolume,
        sfxVolume: DEFAULT_GAME_CONFIG.defaultSfxVolume,
        voiceVolume: DEFAULT_GAME_CONFIG.defaultVoiceVolume,
        ambientVolume: 0.5,
        muted: false,
        lightingIntensity: 1,
        reducedMotion: false,
        qualityPreset: 'auto',
      };
    }
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    const validQuality =
      parsed.qualityPreset === 'high' ||
      parsed.qualityPreset === 'medium' ||
      parsed.qualityPreset === 'low' ||
      parsed.qualityPreset === 'auto'
        ? parsed.qualityPreset
        : 'auto';
    return {
      musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : 0.45,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.75,
      voiceVolume: typeof parsed.voiceVolume === 'number' ? parsed.voiceVolume : 0.7,
      ambientVolume: typeof parsed.ambientVolume === 'number' ? parsed.ambientVolume : 0.5,
      muted: Boolean(parsed.muted),
      lightingIntensity:
        typeof parsed.lightingIntensity === 'number' ? parsed.lightingIntensity : 1,
      reducedMotion: Boolean(parsed.reducedMotion),
      qualityPreset: validQuality,
    };
  } catch {
    return {
      musicVolume: 0.45,
      sfxVolume: 0.75,
      voiceVolume: 0.7,
      ambientVolume: 0.5,
      muted: false,
      lightingIntensity: 1,
      reducedMotion: false,
      qualityPreset: 'auto',
    };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export async function verifyAdminWithServer(): Promise<boolean> {
  return false;
}

export async function loadGameConfig(): Promise<GameConfig> {
  try {
    const snap = await getDoc(doc(db, 'config', 'game'));
    if (!snap.exists()) return DEFAULT_GAME_CONFIG;
    const d = snap.data();
    return {
      scores: {
        normal: Number(d.normalScore ?? DEFAULT_GAME_CONFIG.scores.normal),
        character: Number(d.characterScore ?? DEFAULT_GAME_CONFIG.scores.character),
        bonus: Number(d.bonusScore ?? DEFAULT_GAME_CONFIG.scores.bonus),
        fever: Number(d.feverScore ?? DEFAULT_GAME_CONFIG.scores.fever),
        super: Number(d.superScore ?? DEFAULT_GAME_CONFIG.scores.super),
      },
      startingBalls: Number(d.startingBalls ?? DEFAULT_GAME_CONFIG.startingBalls),
      feverBonusBalls: Number(d.feverBonusBalls ?? DEFAULT_GAME_CONFIG.feverBonusBalls),
      superFeverBonusBalls: Number(
        d.superFeverBonusBalls ?? DEFAULT_GAME_CONFIG.superFeverBonusBalls
      ),
      feverDurationSec: Number(d.feverDurationSec ?? DEFAULT_GAME_CONFIG.feverDurationSec),
      superFeverDurationSec: Number(
        d.superFeverDurationSec ?? DEFAULT_GAME_CONFIG.superFeverDurationSec
      ),
      characterChanceDurationSec: Number(
        d.characterChanceDurationSec ?? DEFAULT_GAME_CONFIG.characterChanceDurationSec
      ),
      lightingPreset:
        d.lightingPreset === 'soft_luxury' || d.lightingPreset === 'minimal'
          ? d.lightingPreset
          : 'arcade_full',
      defaultMusicVolume: Number(d.defaultMusicVolume ?? DEFAULT_GAME_CONFIG.defaultMusicVolume),
      defaultSfxVolume: Number(d.defaultSfxVolume ?? DEFAULT_GAME_CONFIG.defaultSfxVolume),
      defaultVoiceVolume: Number(d.defaultVoiceVolume ?? DEFAULT_GAME_CONFIG.defaultVoiceVolume),
      characterUnlockOverrides: {
        yuki: Number(d.yukiUnlockPoints ?? 800),
        hinata: Number(d.hinataUnlockPoints ?? 2000),
      },
      characterDialogueOverrides: d.sakuraWelcome
        ? { sakura: String(d.sakuraWelcome).slice(0, 160) }
        : {},
      isPublic: true,
    };
  } catch {
    return DEFAULT_GAME_CONFIG;
  }
}

export async function saveAdminGameConfig(config: GameConfig): Promise<void> {
  const path = 'config/game';
  try {
    await setDoc(doc(db, 'config', 'game'), {
      normalScore: Math.round(Math.min(500, Math.max(5, config.scores.normal))),
      characterScore: Math.round(Math.min(1000, Math.max(10, config.scores.character))),
      bonusScore: Math.round(Math.min(1500, Math.max(20, config.scores.bonus))),
      feverScore: Math.round(Math.min(2000, Math.max(50, config.scores.fever))),
      superScore: Math.round(Math.min(2000, Math.max(100, config.scores.super))),
      startingBalls: Math.round(Math.min(200, Math.max(20, config.startingBalls))),
      feverBonusBalls: Math.round(Math.min(60, Math.max(5, config.feverBonusBalls))),
      superFeverBonusBalls: Math.round(Math.min(80, Math.max(10, config.superFeverBonusBalls))),
      feverDurationSec: Math.round(Math.min(60, Math.max(8, config.feverDurationSec))),
      superFeverDurationSec: Math.round(Math.min(60, Math.max(10, config.superFeverDurationSec))),
      characterChanceDurationSec: Math.round(
        Math.min(30, Math.max(5, config.characterChanceDurationSec))
      ),
      lightingPreset: config.lightingPreset,
      defaultMusicVolume: Number(Math.min(1, Math.max(0, config.defaultMusicVolume)).toFixed(2)),
      defaultSfxVolume: Number(Math.min(1, Math.max(0, config.defaultSfxVolume)).toFixed(2)),
      defaultVoiceVolume: Number(Math.min(1, Math.max(0, config.defaultVoiceVolume)).toFixed(2)),
      yukiUnlockPoints: Math.round(
        Math.min(50000, Math.max(0, config.characterUnlockOverrides.yuki ?? 800))
      ),
      hinataUnlockPoints: Math.round(
        Math.min(100000, Math.max(0, config.characterUnlockOverrides.hinata ?? 2000))
      ),
      sakuraWelcome: (
        config.characterDialogueOverrides.sakura || FIVE_GODDESSES[0].dialogues.greeting
      )
        .trim()
        .slice(0, 160),
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function validateAndRecordSession(params: {
  profile: PlayerProfile;
  characterId: CharacterId;
  activeSkillId?: string;
  ballsLaunched: number;
  rawClientScore: number;
  gateEvents: PhysicsGateEvent[];
  collectionChannelEvents?: Array<{ ballId: number; channelId: string; points: number }>;
  bonusChallenges: BonusChallengeRecord[];
  feverCount: number;
  superFeverCount: number;
  config: GameConfig;
}): Promise<{ result: SessionResult; updatedProfile: PlayerProfile }> {
  const {
    profile,
    characterId,
    activeSkillId,
    ballsLaunched,
    rawClientScore,
    gateEvents,
    collectionChannelEvents = [],
    bonusChallenges,
    feverCount,
    superFeverCount,
    config,
  } = params;

  let validatedScore = Math.max(0, Math.min(500000, Math.round(rawClientScore)));
  let serverVerified = false;
  let validationHash = '0000000000000000';
  let maxCombo = gateEvents.reduce((m, e) => Math.max(m, e.comboAtHit), 0);
  const hits: Record<GateType, number> = {
    normal: 0,
    character: 0,
    bonus: 0,
    fever: 0,
    super: 0,
  };
  for (const ev of gateEvents) {
    hits[ev.gateType] += 1;
  }

  // Run server-side score validation against physics ledger when available
  try {
    const res = await fetch('/api/score/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        characterId,
        activeSkillId,
        ballsLaunched,
        scoreConfig: config.scores,
        gateEvents: gateEvents.map((e) => ({
          ballId: e.ballId,
          gateType: e.gateType,
          timestamp: e.timestamp,
          modeAtHit: e.modeAtHit,
        })),
        collectionChannelEvents,
        bonusChallenges,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        valid: boolean;
        serverVerified: boolean;
        validatedScore: number;
        validatedHits: Record<GateType, number>;
        maxCombo: number;
        validationHash: string;
      };
      if (data.valid) {
        validatedScore = data.validatedScore;
        serverVerified = data.serverVerified;
        validationHash = data.validationHash;
        maxCombo = data.maxCombo;
        hits.normal = data.validatedHits.normal;
        hits.character = data.validatedHits.character;
        hits.bonus = data.validatedHits.bonus;
        hits.fever = data.validatedHits.fever;
        hits.super = data.validatedHits.super;
      }
    }
  } catch {
    // Offline/local fallback keeps session smoothly playable
  }

  // Compute newly unlocked characters & collectibles
  const nextTotalPoints = Math.min(100000000, profile.totalPoints + validatedScore);
  const nextBestScore = Math.max(profile.bestScore, validatedScore);

  const unlockedChars = new Set<CharacterId>([...STARTER_CHAR_IDS, ...profile.unlockedCharacters]);
  const newlyUnlockedCharacters: CharacterId[] = [];
  for (const goddess of FIVE_GODDESSES) {
    const req = config.characterUnlockOverrides[goddess.id] ?? goddess.unlockPoints;
    if (nextTotalPoints >= req && !unlockedChars.has(goddess.id)) {
      unlockedChars.add(goddess.id);
      newlyUnlockedCharacters.push(goddess.id);
    }
  }

  const unlockedCols = new Set<string>(profile.unlockedCollectibles);
  const newlyUnlockedCollectibles: string[] = [];
  const grantCol = (id: string) => {
    if (!unlockedCols.has(id) && unlockedCols.size < 20) {
      unlockedCols.add(id);
      newlyUnlockedCollectibles.push(id);
    }
  };

  grantCol('first_launch');
  if (maxCombo >= 5) grantCol('combo_master');
  if (hits.character > 0) grantCol('character_blessing');
  if (feverCount > 0) grantCol('fever_awakened');
  if (unlockedChars.has('yuki')) grantCol('frost_oracle');
  if (hits.super > 0) grantCol('super_gate_sniper');
  if (superFeverCount > 0) grantCol('super_fever_legend');
  if (unlockedChars.has('hinata')) grantCol('light_goddess_bond');

  const updatedProfile: PlayerProfile = {
    ...profile,
    totalPoints: nextTotalPoints,
    bestScore: nextBestScore,
    sessionsPlayed: profile.sessionsPlayed + 1,
    totalBallsLaunched: profile.totalBallsLaunched + ballsLaunched,
    feverCount: profile.feverCount + feverCount,
    superFeverCount: profile.superFeverCount + superFeverCount,
    unlockedCharacters: Array.from(unlockedChars).slice(0, 10),
    unlockedCollectibles: Array.from(unlockedCols).slice(0, 20),
    isGuest: true,
  };

  const createdAtMs = Date.now();
  const result: SessionResult = {
    id: `local_${createdAtMs}`,
    userId: profile.uid,
    displayName: profile.displayName,
    characterId,
    score: validatedScore,
    rawClientScore,
    ballsLaunched,
    maxCombo,
    hits,
    feverTriggered: feverCount > 0,
    superFeverTriggered: superFeverCount > 0,
    feverCount,
    superFeverCount,
    serverVerified,
    validationHash,
    newlyUnlockedCharacters,
    newlyUnlockedCollectibles,
    createdAtMs,
  };

  saveGuestProfile(updatedProfile);
  const prevHist = loadGuestHistory();
  saveGuestHistory([result, ...prevHist]);
  return { result, updatedProfile };
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const localHistory = loadGuestHistory();
  const localEntries: LeaderboardEntry[] = localHistory
    .filter((h) => h.score > 0)
    .map((h, i) => ({
      id: h.id || `local_lb_${h.createdAtMs}_${i}`,
      userId: h.userId || 'guest_local',
      displayName: sanitizeDisplayName(h.displayName),
      characterId: VALID_CHAR_IDS.includes(h.characterId) ? h.characterId : 'sakura',
      score: h.score,
      maxCombo: h.maxCombo,
      ballsLaunched: h.ballsLaunched,
      feverCount: h.feverCount,
      superFeverCount: h.superFeverCount,
      serverVerified: h.serverVerified,
      validationHash: h.validationHash,
      isPublic: true,
      createdAtMs: h.createdAtMs,
    }));

  try {
    const q = query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    const cloudItems: LeaderboardEntry[] = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId || ''),
        displayName: String(v.displayName || 'Player'),
        characterId: VALID_CHAR_IDS.includes(v.characterId) ? (v.characterId as CharacterId) : 'sakura',
        score: Number(v.score || 0),
        maxCombo: Number(v.maxCombo || 0),
        ballsLaunched: Number(v.ballsLaunched || 0),
        feverCount: Number(v.feverCount || 0),
        superFeverCount: Number(v.superFeverCount || 0),
        serverVerified: Boolean(v.serverVerified),
        validationHash: String(v.validationHash || ''),
        isPublic: Boolean(v.isPublic),
        createdAtMs: Number(v.createdAtMs || 0),
      };
    });
    return [...localEntries, ...cloudItems].sort((a, b) => b.score - a.score).slice(0, 50);
  } catch {
    return localEntries.sort((a, b) => b.score - a.score).slice(0, 50);
  }
}

export async function fetchAdminOverview(): Promise<{
  players: PlayerProfile[];
  recentSessions: SessionResult[];
}> {
  return {
    players: [loadGuestProfile()],
    recentSessions: loadGuestHistory(),
  };
}

export async function adminUnlockAllForPlayer(uid: string): Promise<void> {
  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      unlockedCharacters: [...VALID_CHAR_IDS],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function loadGuestFreeGameHistory(): FreeGameHistoryRecord[] {
  try {
    const raw = localStorage.getItem(FREE_GAME_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as FreeGameHistoryRecord[])
      .filter(
        (item) =>
          item &&
          typeof item.roundId === 'string' &&
          VALID_FREE_GAME_IDS.includes(item.gameId)
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function saveGuestFreeGameHistory(history: FreeGameHistoryRecord[]): void {
  try {
    localStorage.setItem(FREE_GAME_HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
  } catch {
    // Ignore storage quota issues
  }
}

export async function recordFreeGameReward(params: {
  profile: PlayerProfile;
  outcome: FreeGameOutcome;
  config: GameConfig;
}): Promise<{
  updatedProfile: PlayerProfile;
  previousTotalPoints: number;
  record: FreeGameHistoryRecord;
  duplicate: boolean;
  cloudError?: string;
}> {
  const { profile, outcome, config } = params;
  const previousTotalPoints = profile.totalPoints;
  const safeRoundId = outcome.roundId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
  const perGameCap = FREE_GAME_MAX_REWARD_MAP[outcome.gameId] ?? 800;
  const safePoints = Math.max(0, Math.min(perGameCap, Math.round(outcome.points)));
  const createdAtMs = outcome.createdAtMs > 0 ? outcome.createdAtMs : Date.now();
  const safeTitle = outcome.gameTitle.trim().slice(0, 80) || 'Neon Mini-Game';
  const safeSummary = outcome.summary.trim().slice(0, 140) || 'รับแต้มโบนัสสำเร็จ';

  const record: FreeGameHistoryRecord = {
    id: safeRoundId,
    roundId: safeRoundId,
    userId: profile.uid,
    gameId: outcome.gameId,
    gameTitle: safeTitle,
    points: safePoints,
    tier: outcome.tier,
    summary: safeSummary,
    createdAtMs,
  };

  // Strict single-claim deduplication guard
  const existingGuestHistory = loadGuestFreeGameHistory();
  if (
    !safeRoundId ||
    processedFreeGameRoundIds.has(safeRoundId) ||
    existingGuestHistory.some((h) => h.roundId === safeRoundId)
  ) {
    return { updatedProfile: profile, previousTotalPoints, record, duplicate: true };
  }
  processedFreeGameRoundIds.add(safeRoundId);

  const nextTotalPoints = Math.min(100000000, profile.totalPoints + safePoints);
  const unlockedChars = new Set<CharacterId>([...STARTER_CHAR_IDS, ...profile.unlockedCharacters]);
  for (const goddess of FIVE_GODDESSES) {
    const req = config.characterUnlockOverrides[goddess.id] ?? goddess.unlockPoints;
    if (nextTotalPoints >= req && !unlockedChars.has(goddess.id)) {
      unlockedChars.add(goddess.id);
    }
  }

  const updatedProfile: PlayerProfile = {
    ...profile,
    totalPoints: nextTotalPoints,
    unlockedCharacters: Array.from(unlockedChars).slice(0, 10),
    isGuest: true,
  };

  saveGuestProfile(updatedProfile);
  saveGuestFreeGameHistory([record, ...existingGuestHistory]);
  return { updatedProfile, previousTotalPoints, record, duplicate: false };
}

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
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { DEFAULT_GAME_CONFIG, FIVE_GODDESSES } from '../data/characters';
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
const AUDIO_SETTINGS_KEY = 'five_goddess_audio_settings_v1';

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
  return cleaned.length > 0 ? cleaned : 'Arcade Guest';
}

export function createDefaultGuestProfile(): PlayerProfile {
  return {
    uid: 'guest_local',
    displayName: 'Arcade Guest',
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
    return {
      ...createDefaultGuestProfile(),
      ...parsed,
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
      };
    }
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : 0.45,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.75,
      voiceVolume: typeof parsed.voiceVolume === 'number' ? parsed.voiceVolume : 0.7,
      ambientVolume: typeof parsed.ambientVolume === 'number' ? parsed.ambientVolume : 0.5,
      muted: Boolean(parsed.muted),
      lightingIntensity:
        typeof parsed.lightingIntensity === 'number' ? parsed.lightingIntensity : 1,
      reducedMotion: Boolean(parsed.reducedMotion),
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

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function isBootstrappedAdmin(user: User | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
}

export async function verifyAdminWithServer(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { authorized?: boolean };
    return data.authorized === true;
  } catch {
    return isBootstrappedAdmin(user);
  }
}

export async function loadOrCreatePlayerProfile(user: User): Promise<PlayerProfile> {
  const path = `players/${user.uid}`;
  try {
    const ref = doc(db, 'players', user.uid);
    const snap = await getDoc(ref);
    const adminCandidate = isBootstrappedAdmin(user);

    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: sanitizeDisplayName(String(data.displayName || user.displayName || 'Player')),
        selectedCharacterId: VALID_CHAR_IDS.includes(data.selectedCharacterId)
          ? (data.selectedCharacterId as CharacterId)
          : 'sakura',
        unlockedCharacters: Array.isArray(data.unlockedCharacters)
          ? Array.from(
              new Set<CharacterId>([
                ...STARTER_CHAR_IDS,
                ...(data.unlockedCharacters.filter((id: unknown) =>
                  VALID_CHAR_IDS.includes(id as CharacterId)
                ) as CharacterId[]),
              ])
            )
          : [...STARTER_CHAR_IDS],
        unlockedCollectibles: Array.isArray(data.unlockedCollectibles)
          ? (data.unlockedCollectibles.slice(0, 20) as string[])
          : [],
        totalPoints: Number(data.totalPoints || 0),
        bestScore: Number(data.bestScore || 0),
        sessionsPlayed: Number(data.sessionsPlayed || 0),
        totalBallsLaunched: Number(data.totalBallsLaunched || 0),
        feverCount: Number(data.feverCount || 0),
        superFeverCount: Number(data.superFeverCount || 0),
        role: adminCandidate || data.role === 'admin' ? 'admin' : 'player',
        isGuest: false,
      };
    }

    const displayName = sanitizeDisplayName(user.displayName || 'Shrine Player');
    const newProfilePayload = {
      uid: user.uid,
      displayName,
      selectedCharacterId: 'sakura' as CharacterId,
      unlockedCharacters: [...STARTER_CHAR_IDS] as CharacterId[],
      unlockedCollectibles: [] as string[],
      totalPoints: 0,
      bestScore: 0,
      sessionsPlayed: 0,
      totalBallsLaunched: 0,
      feverCount: 0,
      superFeverCount: 0,
      role: 'player' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfilePayload);
    return {
      ...newProfilePayload,
      role: adminCandidate ? 'admin' : 'player',
      isGuest: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updatePlayerDisplayName(
  uid: string,
  displayName: string
): Promise<string> {
  const safeName = sanitizeDisplayName(displayName);
  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
    return safeName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSelectedCharacter(
  uid: string,
  characterId: CharacterId
): Promise<void> {
  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      selectedCharacterId: characterId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadGameConfig(): Promise<GameConfig> {
  const path = 'config/game';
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
    ballsLaunched,
    rawClientScore,
    gateEvents,
    collectionChannelEvents = [],
    bonusChallenges,
    feverCount,
    superFeverCount,
    config,
  } = params;

  const user = auth.currentUser;
  let token: string | null = null;
  if (user && !profile.isGuest) {
    try {
      token = await user.getIdToken();
    } catch {
      token = null;
    }
  }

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

  // Always run authoritative server-side score validation against physics ledger
  try {
    const res = await fetch('/api/score/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        characterId,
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
    // Fallback keeps session playable offline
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
  };

  const createdAtMs = Date.now();
  const result: SessionResult = {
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

  if (profile.isGuest || !user) {
    saveGuestProfile(updatedProfile);
    const prevHist = loadGuestHistory();
    saveGuestHistory([{ ...result, id: `local_${createdAtMs}` }, ...prevHist]);
    return { result, updatedProfile };
  }

  // Persist verified progression, session log, and public leaderboard entry to Firestore
  const sessionId = `s_${user.uid.slice(0, 12)}_${createdAtMs}`;
  try {
    await updateDoc(doc(db, 'players', user.uid), {
      totalPoints: updatedProfile.totalPoints,
      bestScore: updatedProfile.bestScore,
      sessionsPlayed: updatedProfile.sessionsPlayed,
      totalBallsLaunched: updatedProfile.totalBallsLaunched,
      feverCount: updatedProfile.feverCount,
      superFeverCount: updatedProfile.superFeverCount,
      unlockedCharacters: updatedProfile.unlockedCharacters,
      unlockedCollectibles: updatedProfile.unlockedCollectibles,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `players/${user.uid}`);
  }

  try {
    await setDoc(doc(db, 'sessions', sessionId), {
      userId: user.uid,
      displayName: sanitizeDisplayName(updatedProfile.displayName),
      characterId,
      score: validatedScore,
      ballsLaunched,
      maxCombo,
      normalHits: hits.normal,
      characterHits: hits.character,
      bonusHits: hits.bonus,
      feverHits: hits.fever,
      superHits: hits.super,
      feverTriggered: feverCount > 0,
      superFeverTriggered: superFeverCount > 0,
      serverVerified,
      validationHash,
      createdAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sessions/${sessionId}`);
  }

  // Publish to global verified leaderboard if score > 0 and server validated
  if (serverVerified && validatedScore > 0) {
    const entryId = `lb_${user.uid.slice(0, 12)}_${createdAtMs}`;
    try {
      await setDoc(doc(db, 'leaderboard', entryId), {
        userId: user.uid,
        displayName: sanitizeDisplayName(updatedProfile.displayName),
        characterId,
        score: validatedScore,
        maxCombo,
        ballsLaunched,
        feverCount,
        superFeverCount,
        serverVerified: true,
        validationHash,
        isPublic: true,
        createdAtMs,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `leaderboard/${entryId}`);
    }
  }

  return { result: { ...result, id: sessionId }, updatedProfile };
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
    const snap = await getDocs(q);
    const items: LeaderboardEntry[] = snap.docs.map((d) => {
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
    return items.sort((a, b) => b.score - a.score).slice(0, 50);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPlayerSessions(uid: string): Promise<SessionResult[]> {
  const path = 'sessions';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    const items: SessionResult[] = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId || ''),
        displayName: String(v.displayName || 'Player'),
        characterId: VALID_CHAR_IDS.includes(v.characterId) ? (v.characterId as CharacterId) : 'sakura',
        score: Number(v.score || 0),
        rawClientScore: Number(v.score || 0),
        ballsLaunched: Number(v.ballsLaunched || 0),
        maxCombo: Number(v.maxCombo || 0),
        hits: {
          normal: Number(v.normalHits || 0),
          character: Number(v.characterHits || 0),
          bonus: Number(v.bonusHits || 0),
          fever: Number(v.feverHits || 0),
          super: Number(v.superHits || 0),
        },
        feverTriggered: Boolean(v.feverTriggered),
        superFeverTriggered: Boolean(v.superFeverTriggered),
        feverCount: v.feverTriggered ? 1 : 0,
        superFeverCount: v.superFeverTriggered ? 1 : 0,
        serverVerified: Boolean(v.serverVerified),
        validationHash: String(v.validationHash || ''),
        newlyUnlockedCharacters: [],
        newlyUnlockedCollectibles: [],
        createdAtMs: Number(v.createdAtMs || 0),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminOverview(): Promise<{
  players: PlayerProfile[];
  recentSessions: SessionResult[];
}> {
  try {
    const [playersSnap, sessionsSnap] = await Promise.all([
      getDocs(query(collection(db, 'players'), limit(50))),
      getDocs(query(collection(db, 'sessions'), limit(50))),
    ]);

    const players: PlayerProfile[] = playersSnap.docs.map((d) => {
      const v = d.data();
      return {
        uid: d.id,
        displayName: String(v.displayName || 'Player'),
        selectedCharacterId: VALID_CHAR_IDS.includes(v.selectedCharacterId)
          ? (v.selectedCharacterId as CharacterId)
          : 'sakura',
        unlockedCharacters: Array.isArray(v.unlockedCharacters)
          ? (v.unlockedCharacters as CharacterId[])
          : ['sakura'],
        unlockedCollectibles: Array.isArray(v.unlockedCollectibles)
          ? (v.unlockedCollectibles as string[])
          : [],
        totalPoints: Number(v.totalPoints || 0),
        bestScore: Number(v.bestScore || 0),
        sessionsPlayed: Number(v.sessionsPlayed || 0),
        totalBallsLaunched: Number(v.totalBallsLaunched || 0),
        feverCount: Number(v.feverCount || 0),
        superFeverCount: Number(v.superFeverCount || 0),
        role: v.role === 'admin' ? 'admin' : 'player',
      };
    });

    const recentSessions: SessionResult[] = sessionsSnap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId || ''),
        displayName: String(v.displayName || 'Player'),
        characterId: VALID_CHAR_IDS.includes(v.characterId) ? (v.characterId as CharacterId) : 'sakura',
        score: Number(v.score || 0),
        rawClientScore: Number(v.score || 0),
        ballsLaunched: Number(v.ballsLaunched || 0),
        maxCombo: Number(v.maxCombo || 0),
        hits: {
          normal: Number(v.normalHits || 0),
          character: Number(v.characterHits || 0),
          bonus: Number(v.bonusHits || 0),
          fever: Number(v.feverHits || 0),
          super: Number(v.superHits || 0),
        },
        feverTriggered: Boolean(v.feverTriggered),
        superFeverTriggered: Boolean(v.superFeverTriggered),
        feverCount: v.feverTriggered ? 1 : 0,
        superFeverCount: v.superFeverTriggered ? 1 : 0,
        serverVerified: Boolean(v.serverVerified),
        validationHash: String(v.validationHash || ''),
        newlyUnlockedCharacters: [],
        newlyUnlockedCollectibles: [],
        createdAtMs: Number(v.createdAtMs || 0),
      };
    });

    return {
      players: players.sort((a, b) => b.totalPoints - a.totalPoints),
      recentSessions: recentSessions.sort((a, b) => b.createdAtMs - a.createdAtMs),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'players');
  }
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

export type CharacterId =
  | 'sakura'
  | 'mizuki'
  | 'akari'
  | 'yuki'
  | 'hinata'
  | 'reina'
  | 'kaori'
  | 'mirai'
  | 'sora'
  | 'ayame';

export type GoddessPoseId =
  | 'signature_front'
  | 'closeup_gaze'
  | 'neon_angle_left'
  | 'dramatic_spotlight'
  | 'silk_glamour_zoom'
  | 'midnight_erotic_aura'
  | 'secret_fever_halo';

export type GoddessPoseTag =
  | 'ปกติ'
  | 'เสน่ห์'
  | 'นีออน'
  | 'เซ็กซี่'
  | 'อีโรติกแฟนตาซี'
  | 'ภาพลับ SSR';

export interface GoddessPoseDef {
  id: GoddessPoseId;
  order: number;
  title: string;
  subtitle: string;
  angleLabel: string;
  tag: GoddessPoseTag;
  rarity: 'Common' | 'Rare' | 'SR' | 'SSR';
  description: string;
  requirementText: string;
  unlockPoints?: number;
  unlockSessions?: number;
  unlockBalls?: number;
  unlockFevers?: number;
  unlockSuperFevers?: number;
}

export interface PoseUnlockStatus {
  unlocked: boolean;
  progressPct: number;
  statusText: string;
}

export type ScreenId =
  | 'menu'
  | 'characters'
  | 'gameplay'
  | 'novel'
  | 'freegame'
  | 'fever'
  | 'super_fever'
  | 'results'
  | 'gallery'
  | 'profile'
  | 'ranking'
  | 'settings'
  | 'admin';

export type GameMode =
  | 'normal'
  | 'character_chance'
  | 'bonus_challenge'
  | 'fever'
  | 'super_fever'
  | 'result';

export type LightingMode =
  | 'idle'
  | 'normal'
  | 'character'
  | 'bonus'
  | 'fever'
  | 'super_fever'
  | 'error';

export type EnvironmentWorldId = 'aquarium' | 'sakura' | 'ocean' | 'crystal' | 'festival';

export type GateType = 'normal' | 'character' | 'bonus' | 'fever' | 'super';

export interface GoddessCharacter {
  id: CharacterId;
  name: string;
  japaneseName: string;
  title: string;
  element: string;
  personality: string;
  lore: string;
  imagePath: string;
  sanctuaryName: string;
  backgroundPath: string;
  backgroundFallbackGradient: string;
  poseImages?: Partial<Record<GoddessPoseId, string>>;
  worldId: EnvironmentWorldId;
  primaryColor: string;
  secondaryColor: string;
  accentGlow: string;
  particleShape: 'petal' | 'droplet' | 'ember' | 'crystal' | 'sunmote';
  unlockPoints: number;
  isSpecialTeamMember?: boolean;
  voicePitch: number;
  voiceRate: number;
  dialogues: {
    greeting: string;
    select: string;
    characterGate: string;
    bonus: string;
    fever: string;
    superFever: string;
    victory: string;
  };
}

export interface PhysicsGateEvent {
  ballId: number;
  gateType: GateType;
  gateLabel: string;
  basePoints: number;
  awardedPoints: number;
  modeAtHit: 'normal' | 'character_chance' | 'fever' | 'super_fever';
  comboAtHit: number;
  timestamp: number;
  x: number;
  y: number;
}

export interface BonusChallengeRecord {
  type: 'bonus_lantern' | 'super_harmony';
  awardedPoints: number;
  timestamp: number;
}

export interface ScoreConfig {
  normal: number;
  character: number;
  bonus: number;
  fever: number;
  super: number;
}

export interface GameConfig {
  scores: ScoreConfig;
  startingBalls: number;
  feverBonusBalls: number;
  superFeverBonusBalls: number;
  feverDurationSec: number;
  superFeverDurationSec: number;
  characterChanceDurationSec: number;
  lightingPreset: 'arcade_full' | 'soft_luxury' | 'minimal';
  defaultMusicVolume: number;
  defaultSfxVolume: number;
  defaultVoiceVolume: number;
  characterUnlockOverrides: Partial<Record<CharacterId, number>>;
  characterDialogueOverrides: Partial<Record<CharacterId, string>>;
  isPublic: boolean;
}

export type QualityPreset = 'auto' | 'high' | 'medium' | 'low';

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  ambientVolume: number;
  muted: boolean;
  lightingIntensity: number;
  reducedMotion: boolean;
  qualityPreset?: QualityPreset;
}

export interface CollectibleItem {
  id: string;
  title: string;
  japaneseTitle: string;
  description: string;
  requirementText: string;
  characterId: CharacterId | 'all';
  rarity: 'Common' | 'Rare' | 'SR' | 'SSR';
}

export interface PlayerProfile {
  uid: string;
  displayName: string;
  selectedCharacterId: CharacterId;
  unlockedCharacters: CharacterId[];
  unlockedCollectibles: string[];
  totalPoints: number;
  bestScore: number;
  sessionsPlayed: number;
  totalBallsLaunched: number;
  feverCount: number;
  superFeverCount: number;
  role: 'player' | 'admin';
  isGuest?: boolean;
}

export interface SessionResult {
  id?: string;
  userId: string;
  displayName: string;
  characterId: CharacterId;
  score: number;
  rawClientScore: number;
  ballsLaunched: number;
  maxCombo: number;
  hits: Record<GateType, number>;
  feverTriggered: boolean;
  superFeverTriggered: boolean;
  feverCount: number;
  superFeverCount: number;
  serverVerified: boolean;
  validationHash: string;
  newlyUnlockedCharacters: CharacterId[];
  newlyUnlockedCollectibles: string[];
  createdAtMs: number;
}

export interface LeaderboardEntry {
  id: string;
  userId: string;
  displayName: string;
  characterId: CharacterId;
  score: number;
  maxCombo: number;
  ballsLaunched: number;
  feverCount: number;
  superFeverCount: number;
  serverVerified: boolean;
  validationHash: string;
  isPublic: boolean;
  createdAtMs: number;
}

import type { CharacterId } from '../../types/game';

export type NovelStatus = 'draft' | 'published' | 'hidden';
export type NovelCharacterStatus = 'active' | 'draft' | 'hidden';

export type NovelGenre =
  | 'Romantic Erotica'
  | 'Mature Romance'
  | 'Sensual Drama'
  | 'Japanese Fantasy Romance'
  | 'Emotional Relationship'
  | 'Romantic Mystery';

export type NovelActNumber = 1 | 2 | 3;

export interface NovelActDefinition {
  act: NovelActNumber;
  titleTh: string;
  subtitleTh: string;
  sceneRange: [number, number];
}

export const NOVEL_ACT_DEFINITIONS: NovelActDefinition[] = [
  {
    act: 1,
    titleTh: 'ACT 1: จุดเริ่มต้น',
    subtitleTh: 'บทนำ เบื้องหลัง การพบพาน และการเริ่มต้นของความรู้สึก',
    sceneRange: [1, 5],
  },
  {
    act: 2,
    titleTh: 'ACT 2: ความสัมพันธ์และแรงดึงดูด',
    subtitleTh: 'ความใกล้ชิด ความลับที่เปิดเผย แรงปรารถนา และการตัดสินใจ',
    sceneRange: [6, 10],
  },
  {
    act: 3,
    titleTh: 'ACT 3: จุดสูงสุดและบทสรุป',
    subtitleTh: 'เหตุการณ์สำคัญที่สุด การเผชิญหน้าความจริง และบทสรุปแห่งอนาคต',
    sceneRange: [11, 13],
  },
];

export interface CanonicalSceneRole {
  sceneNumber: number;
  act: NovelActNumber;
  canonicalRoleTh: string;
}

export const CANONICAL_13_SCENE_ROLES: CanonicalSceneRole[] = [
  { sceneNumber: 1, act: 1, canonicalRoleTh: 'บทนำและแนะนำตัวละคร' },
  { sceneNumber: 2, act: 1, canonicalRoleTh: 'ชีวิตและเบื้องหลัง' },
  { sceneNumber: 3, act: 1, canonicalRoleTh: 'การพบกับตัวละครสำคัญ' },
  { sceneNumber: 4, act: 1, canonicalRoleTh: 'เริ่มต้นความสัมพันธ์' },
  { sceneNumber: 5, act: 1, canonicalRoleTh: 'ความรู้สึกที่เริ่มเปลี่ยนแปลง' },
  { sceneNumber: 6, act: 2, canonicalRoleTh: 'ความใกล้ชิดและความไว้วางใจ' },
  { sceneNumber: 7, act: 2, canonicalRoleTh: 'ความลับที่ถูกเปิดเผย' },
  { sceneNumber: 8, act: 2, canonicalRoleTh: 'ความปรารถนาและความขัดแย้ง' },
  { sceneNumber: 9, act: 2, canonicalRoleTh: 'จุดเปลี่ยนสำคัญของความสัมพันธ์' },
  { sceneNumber: 10, act: 2, canonicalRoleTh: 'การตัดสินใจครั้งสำคัญ' },
  { sceneNumber: 11, act: 3, canonicalRoleTh: 'เหตุการณ์สำคัญที่สุดของเรื่อง' },
  { sceneNumber: 12, act: 3, canonicalRoleTh: 'การเผชิญหน้ากับความจริง' },
  { sceneNumber: 13, act: 3, canonicalRoleTh: 'บทสรุปและอนาคตของตัวละคร' },
];

export function getActForSceneNumber(sceneNumber: number): NovelActNumber {
  if (sceneNumber <= 5) return 1;
  if (sceneNumber <= 10) return 2;
  return 3;
}

// --- Part 9 Database Entities ---

export interface NovelCharacterEntity {
  id: string; // matches CharacterId for the 10 core characters, or custom slug for admin-added characters
  name_th: string;
  name_en: string;
  age: number; // Strictly >= 20
  status: NovelCharacterStatus;
  character_image: string; // Primary Face Reference portrait
  scene_illustrations: string[]; // Verified image pool strictly belonging to this character
  accent_color: string;
  secondary_color: string;
  archetype_tagline: string;
  occupation: string;
  biography: string;
  personality: string; // Combined summary for compact display & DB schema
  outer_personality: string;
  inner_personality: string;
  strengths: string[];
  weaknesses: string[];
  desires: string;
  fears: string;
  personal_secret: string;
  relationship_history: string;
  story_motivation: string;
  character_arc: string;
  speech_style: string;
  signature_quote: string;
  is_core_character: boolean;
  created_at: number;
  updated_at: number;
}

export interface NovelStoryEntity {
  id: string; // e.g., story_sakura
  character_id: string; // FK -> NovelCharacterEntity.id
  title: string;
  synopsis: string;
  genre: NovelGenre;
  secondary_genres: NovelGenre[];
  total_scenes: number; // Target 13 scenes
  status: NovelStatus; // draft | published | hidden (forced 'draft' if scenes < 13)
  created_at: number;
  updated_at: number;
}

export interface NovelSceneEntity {
  id: string; // e.g., story_sakura_scene_01
  story_id: string; // FK -> NovelStoryEntity.id
  scene_number: number; // 1..13
  act_number: NovelActNumber;
  scene_role_th: string;
  scene_title: string;
  location: string;
  time_of_day: string;
  scene_content: string; // Full multi-paragraph Thai literary prose
  illustration: string; // Character-verified image URL
  continuity_summary: string; // Explicit summary bridging to next scene
  featured_character_ids: string[]; // Cross-character cameos grounded in Relationship Network
  word_count: number;
  created_at: number;
  updated_at: number;
}

export interface CharacterRelationshipEntity {
  id: string; // e.g., rel_sakura_mizuki
  character_a: string; // FK -> NovelCharacterEntity.id
  character_b: string; // FK -> NovelCharacterEntity.id
  relationship_type: string;
  closeness_level: number; // 0..100
  trust_level: number; // 0..100
  feelings_toward_each_other: string;
  shared_events: string[];
  conflict_history: string;
  relationship_status: string;
  relationship_history: string;
}

export interface NovelReadingProgressEntity {
  id: string; // `${user_id}__${story_id}`
  user_id: string;
  story_id: string; // FK -> NovelStoryEntity.id
  last_scene: number; // 1..13
  completed_scenes: number[]; // Unique scene numbers read
  scroll_positions: Record<number, number>; // sceneNumber -> 0..100
  updated_at: number;
}

export interface NovelEditHistoryEntry {
  id: string;
  entity_type: 'character' | 'story' | 'scene' | 'relationship';
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'reorder' | 'publish' | 'hide' | 'draft' | 'ai_generate';
  summary: string;
  editor: string;
  timestamp: number;
}

export interface NovelLibraryState {
  version: number;
  characters: Record<string, NovelCharacterEntity>;
  characterOrder: string[];
  stories: Record<string, NovelStoryEntity>;
  scenes: Record<string, NovelSceneEntity>; // keyed by scene.id
  relationships: Record<string, CharacterRelationshipEntity>;
  readingProgress: Record<string, NovelReadingProgressEntity>; // keyed by `${user_id}__${story_id}`
  editHistory: NovelEditHistoryEntry[];
}

export interface ContinuityAuditIssue {
  severity: 'error' | 'warning';
  code: string;
  sceneNumber?: number;
  message: string;
}

export interface ContinuityAuditReport {
  storyId: string;
  characterId: string;
  passed: boolean;
  score: number; // 0..100
  sceneCount: number;
  hasAll13Scenes: boolean;
  duplicatePairs: Array<{ sceneA: number; sceneB: number; similarity: number }>;
  crossCharacterCollisions: Array<{ sceneNumber: number; otherStoryId: string; similarity: number }>;
  relationshipChecksPassed: boolean;
  issues: ContinuityAuditIssue[];
  checkedAt: number;
}

export type CoreCharacterId = CharacterId;

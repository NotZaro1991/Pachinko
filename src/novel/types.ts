import type { CharacterId, GoddessPoseId } from '../types/game';

export type NovelCategory =
  | 'พบพานครั้งแรก'
  | 'ทำความรู้จักหัวใจ'
  | 'หยอกล้อและแรงดึงดูด'
  | 'ความสัมพันธ์แสนหวาน'
  | 'ห้วงเวลาแห่งความใกล้ชิด'
  | 'รอยร้าวและบททดสอบรัก'
  | 'บทสรุปแห่งหัวใจ';

export const NOVEL_CHAPTER_CATEGORIES: Record<number, NovelCategory> = {
  1: 'พบพานครั้งแรก',
  2: 'ทำความรู้จักหัวใจ',
  3: 'หยอกล้อและแรงดึงดูด',
  4: 'ความสัมพันธ์แสนหวาน',
  5: 'ห้วงเวลาแห่งความใกล้ชิด',
  6: 'รอยร้าวและบททดสอบรัก',
  7: 'บทสรุปแห่งหัวใจ',
};

export const NOVEL_IMAGE_SLOT_KEYS: GoddessPoseId[] = [
  'signature_front',
  'closeup_gaze',
  'neon_angle_left',
  'dramatic_spotlight',
  'silk_glamour_zoom',
  'midnight_erotic_aura',
  'secret_fever_halo',
];

export interface NovelCharacterImageSlot {
  slotIndex: number; // 1..7
  poseKey: GoddessPoseId;
  imageUrl: string;
  caption: string;
}

export interface NovelCharacterProfile {
  character_id: CharacterId;
  name: string;
  age: number; // Strictly 20+
  tagline: string;
  short_intro: string;
  occupation: string;
  accent_color: string;
  secondary_color: string;
  // 12-Dimension Adult Character Architecture (100% Thai)
  background: string; // 1. อายุและประวัติ
  appearance: string; // 2. รูปลักษณ์และการแต่งกาย
  outer_personality: string; // 3. บุคลิกภายนอก
  inner_personality: string; // 4. บุคลิกภายใน
  unique_habits: string; // 5. นิสัยเฉพาะตัว
  likes_dislikes: string; // 6. สิ่งที่ชอบและไม่ชอบ
  speech_style: string; // 7. วิธีพูดและคำพูดติดปาก
  catchphrase: string;
  interests: string; // 8. ความสนใจ
  emotional_vulnerability: string; // 9. จุดอ่อนทางอารมณ์
  love_expression: string; // 10. วิธีแสดงความรัก
  flirt_response: string; // 11. วิธีตอบสนองต่อการจีบ
  relationship_arc: string; // 12. พัฒนาการทางความสัมพันธ์
  images: NovelCharacterImageSlot[]; // Strictly locked to this character's 7 uploaded images
}

export interface NovelArticleRecord {
  article_id: string;
  character_id: CharacterId;
  article_number: number; // 1..7
  title: string;
  category: NovelCategory;
  location: string;
  summary: string;
  content: string;
  cover_image: string; // Must belong to character's own 7 images
  image_slot_index: number; // 1..7
  word_count: number;
  published: boolean;
  ai_generated: boolean;
  created_at: number;
  updated_at: number;
}

export type RelationshipStageLabel =
  | 'แรกพบสบตา'
  | 'คนรู้ใจคนใหม่'
  | 'หวั่นไหวใกล้ชิด'
  | 'คู่รักแสนหวาน'
  | 'ผูกพันลึกซึ้ง'
  | 'คู่แท้แห่งหัวใจ';

export interface NovelRelationshipRecord {
  character_id: CharacterId;
  relationship_stage: RelationshipStageLabel;
  affection_level: number; // 0..100
  story_progress: number; // 0..7
  read_article_ids: string[];
  reading_positions: Record<string, number>; // article_id -> scroll percentage 0..100
  last_read_article_id: string | null;
  hearts_given: number;
  updated_at: number;
}

export interface NovelDatabaseState {
  version: number;
  characters: Record<CharacterId, NovelCharacterProfile>;
  articles: Record<string, NovelArticleRecord>;
  relationships: Record<CharacterId, NovelRelationshipRecord>;
}

export interface UniquenessIssue {
  severity: 'ok' | 'warning';
  article_id: string;
  character_id: CharacterId;
  article_number: number;
  code: 'title' | 'location' | 'plot' | 'dialogue' | 'ending';
  message: string;
}

export interface UniquenessReport {
  checkedAt: number;
  totalArticles: number;
  uniqueTitlesCount: number;
  uniqueLocationsCount: number;
  overallScore: number; // 0..100
  averagePairwiseNovelty: number; // 0..100
  passedAllChecks: boolean;
  issues: UniquenessIssue[];
  perCharacterScores: Record<CharacterId, number>;
}

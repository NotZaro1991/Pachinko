import type { CharacterId } from '../../types/game';
import type { RelationshipStageLabel } from '../types';

export type IllustrationRole =
  | 'opening'
  | 'dialogue'
  | 'flirting'
  | 'romantic'
  | 'emotional'
  | 'closing';

export interface CharacterIllustrationAsset {
  role: IllustrationRole;
  slotOrder: 1 | 2 | 3 | 4 | 5 | 6;
  roleLabelTh: string;
  imageUrl: string;
  sceneHint: string;
}

export interface ChapterIllustrationBinding {
  role: IllustrationRole;
  slotOrder: 1 | 2 | 3 | 4 | 5 | 6;
  roleLabelTh: string;
  imageUrl: string;
  caption: string;
  characterId: CharacterId;
  faceReferenceVerified: boolean;
}

export interface StoryTimelineEvent {
  chapterNumber: number;
  title: string;
  location: string;
  emotion: string;
  summary: string;
  relationshipStage: RelationshipStageLabel;
  timestamp: number;
}

export interface CharacterMemory {
  characterId: CharacterId;
  characterName: string;
  englishName: string;
  age: number; // Strictly 20+
  faceReference: string;
  personality: string;
  biography: string;
  speechStyle: string;
  uniqueHabits: string;
  emotionalVulnerability: string;
  loveExpression: string;
  relationshipHistory: string[];
  relationshipStage: RelationshipStageLabel;
  intimacyScore: number; // 0..100
  previousEvents: string[];
  keyDialogues: string[];
  revealedSecrets: string[];
  lastChapter: number;
  lastChapterTitle: string;
  lastClosingSentence: string;
  currentLocation: string;
  currentEmotion: string;
  unresolvedConflicts: string[];
  nextChapterHook: string;
  storyTimeline: StoryTimelineEvent[];
  usedArcKeys: string[];
  updatedAt: number;
}

export interface ContinuousChapterSections {
  chapterTitle: string; // 1. ชื่อตอน
  openingBridge: string; // 2. เปิดเรื่องต่อจากตอนก่อนหน้าอย่างแนบเนียน
  continuousEvents: string; // 3. เหตุการณ์ที่ดำเนินต่อเนื่อง
  dialogueScene: string; // 4. บทสนทนา
  relationshipProgression: string; // 5. พัฒนาการความสัมพันธ์
  romanticAdultScene: string; // 6. ฉากโรแมนติกและฉากผู้ใหญ่ที่ละเมียดละไม
  turningPoint: string; // 7. จุดเปลี่ยนของเรื่อง
  emotionalImpact: string; // 8. ผลกระทบต่ออารมณ์
  closingCliffhanger: string; // 9. จบตอนแบบทิ้งปมเพื่อเชื่อมต่อไปตอนต่อไป
}

export interface ContinuityCheckItem {
  code:
    | 'continues_previous'
    | 'character_name_match'
    | 'personality_consistent'
    | 'location_time_coherent'
    | 'relationship_logical'
    | 'images_verified'
    | 'no_duplicate_content';
  label: string;
  passed: boolean;
  detail: string;
}

export interface ContinuityValidationResult {
  passed: boolean;
  score: number; // 0..100
  checkedAt: number;
  autoRepaired: boolean;
  checks: ContinuityCheckItem[];
}

export interface ContinuousChapterRecord {
  chapterId: string;
  characterId: CharacterId;
  chapterNumber: number; // 8, 9, 10, ... continuing seamlessly after base chapters 1..7
  title: string;
  location: string;
  timeOfDay: string;
  emotionAtStart: string;
  emotionAtEnd: string;
  relationshipStage: RelationshipStageLabel;
  previousChapterRef: {
    chapterNumber: number;
    title: string;
    closingSentence: string;
  };
  sections: ContinuousChapterSections;
  fullText: string;
  closingSentence: string;
  nextChapterHook: string;
  resolvedConflict: string | null;
  newConflict: string;
  revealedSecret: string;
  keyDialogueHighlight: string;
  illustrations: ChapterIllustrationBinding[]; // Strictly 6 role-matched images of this character only
  wordCount: number;
  estimatedA4Pages: number;
  arcKey: string;
  validation: ContinuityValidationResult;
  createdAt: number;
}

export interface GenerationStepStatus {
  stepNumber: number; // 1..10
  label: string;
  status: 'pending' | 'active' | 'done';
}

export interface ContinuousStoryStoreState {
  version: number;
  memories: Record<CharacterId, CharacterMemory>;
  chaptersByCharacter: Record<CharacterId, ContinuousChapterRecord[]>;
}

import { getDirectRelationship } from './relationshipNetwork';
import type {
  CharacterRelationshipEntity,
  ContinuityAuditIssue,
  ContinuityAuditReport,
  NovelCharacterEntity,
  NovelLibraryState,
  NovelSceneEntity,
  NovelStoryEntity,
} from './types';

function extractThaiBigrams(text: string): Set<string> {
  const normalized = text
    .replace(/[\s“”"'.,!?:;—–\-()\[\]0-9]/g, '')
    .toLowerCase();
  const grams = new Set<string>();
  if (normalized.length < 3) return grams;
  for (let i = 0; i < normalized.length - 2; i++) {
    grams.add(normalized.slice(i, i + 3));
  }
  return grams;
}

export function computeTextSimilarity(textA: string, textB: string): number {
  const a = extractThaiBigrams(textA);
  const b = extractThaiBigrams(textB);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const gram of a) {
    if (b.has(gram)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function getSortedScenesForStory(
  storyId: string,
  allScenes: Record<string, NovelSceneEntity>
): NovelSceneEntity[] {
  return Object.values(allScenes)
    .filter((s) => s.story_id === storyId)
    .sort((a, b) => a.scene_number - b.scene_number);
}

export function auditStoryContinuity(
  story: NovelStoryEntity,
  state: NovelLibraryState
): ContinuityAuditReport {
  const issues: ContinuityAuditIssue[] = [];
  const character: NovelCharacterEntity | undefined = state.characters[story.character_id];
  const storyScenes = getSortedScenesForStory(story.id, state.scenes);
  const allRelationships: CharacterRelationshipEntity[] = Object.values(state.relationships);

  const hasAll13Scenes = storyScenes.length === 13;
  if (!hasAll13Scenes) {
    issues.push({
      severity: 'error',
      code: 'INCOMPLETE_13_SCENES',
      message: `เรื่องนี้มี ${storyScenes.length}/13 ฉาก — ระบบจะบังคับสถานะเป็นฉบับร่าง (draft) จนกว่าจะครบ 13 ฉาก`,
    });
  }

  // Check scene numbering 1..N without gaps
  storyScenes.forEach((sc, idx) => {
    const expected = idx + 1;
    if (sc.scene_number !== expected) {
      issues.push({
        severity: 'error',
        code: 'NON_SEQUENTIAL_NUMBERING',
        sceneNumber: sc.scene_number,
        message: `ลำดับฉากไม่ต่อเนื่อง (คาดหวังฉากที่ ${expected} แต่พบ ${sc.scene_number})`,
      });
    }
    if (!sc.scene_content || sc.scene_content.trim().length < 180) {
      issues.push({
        severity: 'warning',
        code: 'SHORT_SCENE_CONTENT',
        sceneNumber: sc.scene_number,
        message: `ฉากที่ ${sc.scene_number} มีเนื้อหาค่อนข้างสั้น ควรขยายบทบรรยายและบทสนทนาให้สมบูรณ์`,
      });
    }
    if (!sc.continuity_summary || sc.continuity_summary.trim().length < 15) {
      issues.push({
        severity: 'warning',
        code: 'MISSING_CONTINUITY_SUMMARY',
        sceneNumber: sc.scene_number,
        message: `ฉากที่ ${sc.scene_number} ขาดสรุปความต่อเนื่อง (continuity_summary)`,
      });
    }
    if (
      character &&
      character.scene_illustrations.length > 0 &&
      !character.scene_illustrations.includes(sc.illustration) &&
      sc.illustration !== character.character_image
    ) {
      issues.push({
        severity: 'warning',
        code: 'UNVERIFIED_ILLUSTRATION',
        sceneNumber: sc.scene_number,
        message: `ฉากที่ ${sc.scene_number} ใช้ภาพที่ไม่ได้อยู่ในชุดภาพหลักของ ${character.name_th}`,
      });
    }
  });

  // Check within-story scene duplication
  const duplicatePairs: Array<{ sceneA: number; sceneB: number; similarity: number }> = [];
  for (let i = 0; i < storyScenes.length; i++) {
    for (let j = i + 1; j < storyScenes.length; j++) {
      const sim = computeTextSimilarity(
        storyScenes[i].scene_content,
        storyScenes[j].scene_content
      );
      if (sim >= 0.42) {
        duplicatePairs.push({
          sceneA: storyScenes[i].scene_number,
          sceneB: storyScenes[j].scene_number,
          similarity: Number(sim.toFixed(3)),
        });
        issues.push({
          severity: 'error',
          code: 'DUPLICATE_WITHIN_STORY',
          sceneNumber: storyScenes[j].scene_number,
          message: `ฉากที่ ${storyScenes[i].scene_number} และ ${storyScenes[j].scene_number} มีข้อความซ้ำซ้อนสูง (${Math.round(sim * 100)}%)`,
        });
      }
    }
  }

  // Check cross-character duplication against other stories
  const crossCharacterCollisions: Array<{
    sceneNumber: number;
    otherStoryId: string;
    similarity: number;
  }> = [];
  const otherScenes = Object.values(state.scenes).filter((s) => s.story_id !== story.id);
  for (const sc of storyScenes) {
    for (const other of otherScenes) {
      if (other.scene_number !== sc.scene_number) continue;
      const sim = computeTextSimilarity(sc.scene_content, other.scene_content);
      if (sim >= 0.35) {
        crossCharacterCollisions.push({
          sceneNumber: sc.scene_number,
          otherStoryId: other.story_id,
          similarity: Number(sim.toFixed(3)),
        });
        issues.push({
          severity: 'error',
          code: 'CROSS_CHARACTER_DUPLICATION',
          sceneNumber: sc.scene_number,
          message: `ฉากที่ ${sc.scene_number} คล้ายคลึงกับเรื่อง ${other.story_id} มากเกินไป (${Math.round(sim * 100)}%)`,
        });
      }
    }
  }

  // Check featured cameos against Relationship Network
  let relationshipChecksPassed = true;
  for (const sc of storyScenes) {
    for (const guestId of sc.featured_character_ids) {
      const rel = getDirectRelationship(story.character_id, guestId, allRelationships);
      if (!rel) {
        relationshipChecksPassed = false;
        issues.push({
          severity: 'warning',
          code: 'UNLINKED_CAMEO_RELATIONSHIP',
          sceneNumber: sc.scene_number,
          message: `ฉากที่ ${sc.scene_number} มีตัวละครรับเชิญ (${guestId}) ที่ยังไม่มีความสัมพันธ์เชื่อมโยงในเครือข่าย`,
        });
      }
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 18 - warningCount * 5));

  return {
    storyId: story.id,
    characterId: story.character_id,
    passed: errorCount === 0 && hasAll13Scenes,
    score,
    sceneCount: storyScenes.length,
    hasAll13Scenes,
    duplicatePairs,
    crossCharacterCollisions,
    relationshipChecksPassed,
    issues,
    checkedAt: Date.now(),
  };
}

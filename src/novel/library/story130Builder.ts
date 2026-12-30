import { STORIES_GROUP_A, type CharacterStorySpec13, type SceneBlueprint13 } from './storiesA';
import { STORIES_GROUP_B } from './storiesB';
import { STORIES_GROUP_C } from './storiesC';
import { STORIES_GROUP_D } from './storiesD';
import { STORIES_GROUP_E } from './storiesE';
import {
  CANONICAL_13_SCENE_ROLES,
  getActForSceneNumber,
  type NovelCharacterEntity,
  type NovelSceneEntity,
  type NovelStoryEntity,
} from './types';

export const ALL_STORY_SPECS_10: CharacterStorySpec13[] = [
  ...STORIES_GROUP_A,
  ...STORIES_GROUP_B,
  ...STORIES_GROUP_C,
  ...STORIES_GROUP_D,
  ...STORIES_GROUP_E,
];

export function estimateThaiWordCount(text: string): number {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  // Approximate Thai lexical units (~4.5 Thai chars per word) + space-delimited English/numbers
  const thaiChars = (cleaned.match(/[\u0E00-\u0E7F]/g) || []).length;
  const nonThaiTokens = cleaned
    .replace(/[\u0E00-\u0E7F]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(thaiChars / 4.5) + nonThaiTokens);
}

function composeSceneProse(scene: SceneBlueprint13): string {
  // Weave bespoke scene sections directly into immersive multi-paragraph Thai prose
  // with zero generic boilerplate so every scene across all 10 characters stays 100% unique.
  const paragraphs = [
    `${scene.openingAtmospheric} ${scene.narrativeBody}`,
    scene.dialogue1,
    scene.emotionalTurn,
    scene.dialogue2,
    `${scene.sensualOrDramaticCore} ${scene.closingBridge}`,
  ]
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs.join('\n\n');
}

export function buildSceneId(storyId: string, sceneNumber: number): string {
  const padded = String(sceneNumber).padStart(2, '0');
  return `${storyId}_scene_${padded}`;
}

export function buildInitial10StoriesAnd130Scenes(
  characters: Record<string, NovelCharacterEntity>
): {
  stories: Record<string, NovelStoryEntity>;
  scenes: Record<string, NovelSceneEntity>;
} {
  const now = Date.now() - 1000 * 60 * 60 * 24 * 7;
  const stories: Record<string, NovelStoryEntity> = {};
  const scenes: Record<string, NovelSceneEntity> = {};

  for (const spec of ALL_STORY_SPECS_10) {
    const character = characters[spec.characterId];
    if (!character) continue;

    const pool =
      character.scene_illustrations.length > 0
        ? character.scene_illustrations
        : [character.character_image];

    const sceneCount = spec.scenes.length;
    const isComplete13 = sceneCount >= 13;

    stories[spec.storyId] = {
      id: spec.storyId,
      character_id: spec.characterId,
      title: spec.title,
      synopsis: spec.synopsis,
      genre: spec.genre,
      secondary_genres: spec.secondaryGenres,
      total_scenes: sceneCount,
      status: isComplete13 ? 'published' : 'draft',
      created_at: now,
      updated_at: now,
    };

    for (const bp of spec.scenes) {
      const roleMeta =
        CANONICAL_13_SCENE_ROLES.find((r) => r.sceneNumber === bp.sceneNumber) ||
        CANONICAL_13_SCENE_ROLES[Math.min(Math.max(0, bp.sceneNumber - 1), 12)];
      const content = composeSceneProse(bp);
      const illustration = pool[(bp.sceneNumber - 1) % pool.length];
      const sceneId = buildSceneId(spec.storyId, bp.sceneNumber);

      scenes[sceneId] = {
        id: sceneId,
        story_id: spec.storyId,
        scene_number: bp.sceneNumber,
        act_number: getActForSceneNumber(bp.sceneNumber),
        scene_role_th: roleMeta.canonicalRoleTh,
        scene_title: bp.title,
        location: bp.location,
        time_of_day: bp.timeOfDay,
        scene_content: content,
        illustration,
        continuity_summary: bp.continuitySummary,
        featured_character_ids: bp.featuredCharacterIds.filter(
          (id) => id !== spec.characterId && Boolean(characters[id])
        ),
        word_count: estimateThaiWordCount(content),
        created_at: now + bp.sceneNumber * 1000,
        updated_at: now + bp.sceneNumber * 1000,
      };
    }
  }

  return { stories, scenes };
}

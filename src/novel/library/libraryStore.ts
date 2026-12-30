import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { buildCore10Characters, CORE_CHARACTER_ORDER } from './characterProfiles10';
import { INITIAL_CHARACTER_RELATIONSHIPS } from './relationshipNetwork';
import {
  buildInitial10StoriesAnd130Scenes,
  buildSceneId,
  estimateThaiWordCount,
} from './story130Builder';
import {
  CANONICAL_13_SCENE_ROLES,
  getActForSceneNumber,
  type CharacterRelationshipEntity,
  type NovelCharacterEntity,
  type NovelEditHistoryEntry,
  type NovelLibraryState,
  type NovelReadingProgressEntity,
  type NovelSceneEntity,
  type NovelStatus,
  type NovelStoryEntity,
} from './types';

const STORAGE_KEY = 'jbp_novel_library_v3';
const LIBRARY_SCHEMA_VERSION = 3;

export function buildSeededNovelLibraryState(): NovelLibraryState {
  const characters = buildCore10Characters();
  const { stories, scenes } = buildInitial10StoriesAnd130Scenes(characters);
  const relationships: Record<string, CharacterRelationshipEntity> = {};
  for (const rel of INITIAL_CHARACTER_RELATIONSHIPS) {
    relationships[rel.id] = { ...rel };
  }

  return {
    version: LIBRARY_SCHEMA_VERSION,
    characters,
    characterOrder: [...CORE_CHARACTER_ORDER],
    stories,
    scenes,
    relationships,
    readingProgress: {},
    editHistory: [
      {
        id: 'init_seed_v3',
        entity_type: 'story',
        entity_id: 'all_10_stories',
        action: 'create',
        summary: 'สร้างคลังนิยายฉบับสมบูรณ์ 10 ตัวละคร × 13 ฉาก (รวม 130 ฉากเชื่อมต่อ)',
        editor: 'system',
        timestamp: Date.now() - 1000 * 60 * 60 * 24,
      },
    ],
  };
}

export function loadNovelLibraryState(): NovelLibraryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeededNovelLibraryState();
      saveNovelLibraryState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<NovelLibraryState>;
    if (
      !parsed ||
      parsed.version !== LIBRARY_SCHEMA_VERSION ||
      !parsed.characters ||
      !parsed.stories ||
      !parsed.scenes
    ) {
      const seeded = buildSeededNovelLibraryState();
      // Preserve any reading progress if present
      if (parsed && parsed.readingProgress && typeof parsed.readingProgress === 'object') {
        seeded.readingProgress = parsed.readingProgress;
      }
      saveNovelLibraryState(seeded);
      return seeded;
    }

    // Ensure all 10 core characters exist (never lose original characters)
    const seeded = buildSeededNovelLibraryState();
    const mergedCharacters: Record<string, NovelCharacterEntity> = {
      ...seeded.characters,
      ...parsed.characters,
    };
    const mergedOrder = Array.from(
      new Set([...(parsed.characterOrder || []), ...CORE_CHARACTER_ORDER])
    ).filter((id) => Boolean(mergedCharacters[id]));

    return {
      version: LIBRARY_SCHEMA_VERSION,
      characters: mergedCharacters,
      characterOrder: mergedOrder,
      stories: parsed.stories,
      scenes: parsed.scenes,
      relationships: parsed.relationships || seeded.relationships,
      readingProgress: parsed.readingProgress || {},
      editHistory: Array.isArray(parsed.editHistory) ? parsed.editHistory : [],
    };
  } catch {
    return buildSeededNovelLibraryState();
  }
}

export function saveNovelLibraryState(state: NovelLibraryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[NovelLibrary] Failed to persist local state:', err);
  }
}

export function resetNovelLibraryToSeed(preserveReadingProgress = true): NovelLibraryState {
  const current = loadNovelLibraryState();
  const seeded = buildSeededNovelLibraryState();
  if (preserveReadingProgress) {
    seeded.readingProgress = current.readingProgress;
  }
  saveNovelLibraryState(seeded);
  return seeded;
}

// --- Reading Progress Helpers ---

export function getProgressKey(userId: string, storyId: string): string {
  return `${userId || 'guest_local'}__${storyId}`;
}

export function getStoryReadingProgress(
  state: NovelLibraryState,
  userId: string,
  storyId: string
): NovelReadingProgressEntity {
  const key = getProgressKey(userId, storyId);
  const existing = state.readingProgress[key];
  if (existing) return existing;
  return {
    id: key,
    user_id: userId || 'guest_local',
    story_id: storyId,
    last_scene: 1,
    completed_scenes: [],
    scroll_positions: {},
    updated_at: 0,
  };
}

export function updateReadingProgressState(
  state: NovelLibraryState,
  userId: string,
  storyId: string,
  updates: {
    lastScene?: number;
    markSceneCompleted?: number;
    scrollPosition?: { sceneNumber: number; percent: number };
  }
): NovelLibraryState {
  const key = getProgressKey(userId, storyId);
  const current = getStoryReadingProgress(state, userId, storyId);
  const completedSet = new Set<number>(current.completed_scenes);
  if (typeof updates.markSceneCompleted === 'number') {
    completedSet.add(updates.markSceneCompleted);
  }
  const scrollPositions = { ...current.scroll_positions };
  if (updates.scrollPosition) {
    scrollPositions[updates.scrollPosition.sceneNumber] = Math.max(
      0,
      Math.min(100, Math.round(updates.scrollPosition.percent))
    );
  }
  const nextProgress: NovelReadingProgressEntity = {
    ...current,
    last_scene: updates.lastScene ?? current.last_scene,
    completed_scenes: Array.from(completedSet).sort((a, b) => a - b),
    scroll_positions: scrollPositions,
    updated_at: Date.now(),
  };

  const nextState: NovelLibraryState = {
    ...state,
    readingProgress: {
      ...state.readingProgress,
      [key]: nextProgress,
    },
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

// --- History Audit Helper ---

function appendHistory(
  history: NovelEditHistoryEntry[],
  entry: Omit<NovelEditHistoryEntry, 'id' | 'timestamp'>
): NovelEditHistoryEntry[] {
  const next: NovelEditHistoryEntry = {
    ...entry,
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  return [next, ...history].slice(0, 120);
}

// --- Admin Relational Mutations (Strict Enforcement of Part 9 & Part 10) ---

export function countScenesForStory(
  scenes: Record<string, NovelSceneEntity>,
  storyId: string
): number {
  return Object.values(scenes).filter((s) => s.story_id === storyId).length;
}

export function enforceStoryPublishRule(
  requestedStatus: NovelStatus,
  sceneCount: number
): NovelStatus {
  // Part 8 & Part 10: Incomplete stories (<13 scenes) MUST remain 'draft'
  if (requestedStatus === 'published' && sceneCount < 13) {
    return 'draft';
  }
  return requestedStatus;
}

export function upsertCharacterInState(
  state: NovelLibraryState,
  character: NovelCharacterEntity,
  editor: string
): NovelLibraryState {
  const isNew = !state.characters[character.id];
  const safeChar: NovelCharacterEntity = {
    ...character,
    age: Math.max(20, Math.round(Number(character.age) || 20)),
    updated_at: Date.now(),
    created_at: isNew ? Date.now() : character.created_at,
  };
  const nextOrder = state.characterOrder.includes(safeChar.id)
    ? state.characterOrder
    : [...state.characterOrder, safeChar.id];

  const nextState: NovelLibraryState = {
    ...state,
    characters: {
      ...state.characters,
      [safeChar.id]: safeChar,
    },
    characterOrder: nextOrder,
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'character',
      entity_id: safeChar.id,
      action: isNew ? 'create' : 'update',
      summary: `${isNew ? 'เพิ่มตัวละครใหม่' : 'อัปเดตข้อมูลตัวละคร'}: ${safeChar.name_th} (${safeChar.name_en})`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function deleteCharacterFromState(
  state: NovelLibraryState,
  characterId: string,
  editor: string
): NovelLibraryState {
  const target = state.characters[characterId];
  if (!target) return state;

  const nextCharacters = { ...state.characters };
  delete nextCharacters[characterId];

  const nextOrder = state.characterOrder.filter((id) => id !== characterId);

  const nextStories = { ...state.stories };
  const removedStoryIds = new Set<string>();
  for (const st of Object.values(nextStories)) {
    if (st.character_id === characterId) {
      removedStoryIds.add(st.id);
      delete nextStories[st.id];
    }
  }

  const nextScenes = { ...state.scenes };
  for (const sc of Object.values(nextScenes)) {
    if (removedStoryIds.has(sc.story_id)) {
      delete nextScenes[sc.id];
    }
  }

  const nextRelationships = { ...state.relationships };
  for (const rel of Object.values(nextRelationships)) {
    if (rel.character_a === characterId || rel.character_b === characterId) {
      delete nextRelationships[rel.id];
    }
  }

  const nextState: NovelLibraryState = {
    ...state,
    characters: nextCharacters,
    characterOrder: nextOrder,
    stories: nextStories,
    scenes: nextScenes,
    relationships: nextRelationships,
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'character',
      entity_id: characterId,
      action: 'delete',
      summary: `ลบตัวละคร ${target.name_th} พร้อมนิยายและความสัมพันธ์ที่เกี่ยวข้อง`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function upsertStoryInState(
  state: NovelLibraryState,
  story: NovelStoryEntity,
  editor: string
): NovelLibraryState {
  const isNew = !state.stories[story.id];
  const sceneCount = countScenesForStory(state.scenes, story.id);
  const enforcedStatus = enforceStoryPublishRule(story.status, sceneCount);

  const safeStory: NovelStoryEntity = {
    ...story,
    total_scenes: sceneCount,
    status: enforcedStatus,
    created_at: isNew ? Date.now() : story.created_at,
    updated_at: Date.now(),
  };

  const action = isNew
    ? 'create'
    : enforcedStatus !== state.stories[story.id]?.status
      ? enforcedStatus === 'published'
        ? 'publish'
        : enforcedStatus === 'hidden'
          ? 'hide'
          : 'draft'
      : 'update';

  const nextState: NovelLibraryState = {
    ...state,
    stories: {
      ...state.stories,
      [safeStory.id]: safeStory,
    },
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'story',
      entity_id: safeStory.id,
      action,
      summary: `${isNew ? 'สร้างเรื่องใหม่' : 'อัปเดตเรื่อง'}: ${safeStory.title} [${enforcedStatus}]`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function upsertSceneInState(
  state: NovelLibraryState,
  scene: NovelSceneEntity,
  editor: string,
  actionType: 'update' | 'create' | 'ai_generate' = 'update'
): NovelLibraryState {
  const story = state.stories[scene.story_id];
  if (!story) return state;

  const safeScene: NovelSceneEntity = {
    ...scene,
    act_number: getActForSceneNumber(scene.scene_number),
    word_count: estimateThaiWordCount(scene.scene_content),
    updated_at: Date.now(),
  };

  const nextScenes = {
    ...state.scenes,
    [safeScene.id]: safeScene,
  };
  const nextCount = countScenesForStory(nextScenes, story.id);
  const nextStatus = enforceStoryPublishRule(story.status, nextCount);

  const nextState: NovelLibraryState = {
    ...state,
    scenes: nextScenes,
    stories: {
      ...state.stories,
      [story.id]: {
        ...story,
        total_scenes: nextCount,
        status: nextStatus,
        updated_at: Date.now(),
      },
    },
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'scene',
      entity_id: safeScene.id,
      action: actionType,
      summary: `${actionType === 'ai_generate' ? 'สร้างด้วย AI' : 'แก้ไข'} ฉากที่ ${safeScene.scene_number}: ${safeScene.scene_title}`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function reorderStoryScenesInState(
  state: NovelLibraryState,
  storyId: string,
  orderedSceneIds: string[],
  editor: string
): NovelLibraryState {
  const story = state.stories[storyId];
  if (!story) return state;

  const nextScenes = { ...state.scenes };
  const now = Date.now();
  orderedSceneIds.forEach((sceneId, idx) => {
    const existing = nextScenes[sceneId];
    if (!existing || existing.story_id !== storyId) return;
    const newNumber = idx + 1;
    const roleMeta =
      CANONICAL_13_SCENE_ROLES[Math.min(idx, CANONICAL_13_SCENE_ROLES.length - 1)];
    nextScenes[sceneId] = {
      ...existing,
      scene_number: newNumber,
      act_number: getActForSceneNumber(newNumber),
      scene_role_th: roleMeta.canonicalRoleTh,
      updated_at: now,
    };
  });

  const nextState: NovelLibraryState = {
    ...state,
    scenes: nextScenes,
    stories: {
      ...state.stories,
      [storyId]: {
        ...story,
        updated_at: now,
      },
    },
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'scene',
      entity_id: storyId,
      action: 'reorder',
      summary: `จัดลำดับฉากใหม่สำหรับเรื่อง ${story.title}`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function replaceAllStoryScenesFromAI(
  state: NovelLibraryState,
  storyId: string,
  generatedScenes: Array<{
    scene_number: number;
    scene_title: string;
    location: string;
    time_of_day: string;
    scene_content: string;
    continuity_summary: string;
    featured_character_ids?: string[];
  }>,
  editor: string
): NovelLibraryState {
  const story = state.stories[storyId];
  if (!story) return state;
  const character = state.characters[story.character_id];
  const pool =
    character && character.scene_illustrations.length > 0
      ? character.scene_illustrations
      : character
        ? [character.character_image]
        : ['/assets/aistudio/sakura_1.webp'];

  const nextScenes = { ...state.scenes };
  // Clear existing scenes for this story only
  for (const sc of Object.values(nextScenes)) {
    if (sc.story_id === storyId) {
      delete nextScenes[sc.id];
    }
  }

  const now = Date.now();
  const sorted = [...generatedScenes].sort((a, b) => a.scene_number - b.scene_number);
  sorted.forEach((raw, idx) => {
    const num = idx + 1;
    const roleMeta =
      CANONICAL_13_SCENE_ROLES[Math.min(idx, CANONICAL_13_SCENE_ROLES.length - 1)];
    const id = buildSceneId(storyId, num);
    nextScenes[id] = {
      id,
      story_id: storyId,
      scene_number: num,
      act_number: getActForSceneNumber(num),
      scene_role_th: roleMeta.canonicalRoleTh,
      scene_title: raw.scene_title.trim() || `ฉากที่ ${num}`,
      location: raw.location.trim() || 'ญี่ปุ่น',
      time_of_day: raw.time_of_day.trim() || 'ยามค่ำคืน',
      scene_content: raw.scene_content.trim(),
      illustration: pool[(num - 1) % pool.length],
      continuity_summary: raw.continuity_summary.trim(),
      featured_character_ids: (raw.featured_character_ids || []).filter(
        (cid) => cid !== story.character_id && Boolean(state.characters[cid])
      ),
      word_count: estimateThaiWordCount(raw.scene_content),
      created_at: now + num * 100,
      updated_at: now + num * 100,
    };
  });

  const totalCount = sorted.length;
  // Part 8 rule: If incomplete (<13 scenes), MUST save as draft; even full AI drafts default to draft until admin publishes
  const nextStatus: NovelStatus = totalCount < 13 ? 'draft' : 'draft';

  const nextState: NovelLibraryState = {
    ...state,
    scenes: nextScenes,
    stories: {
      ...state.stories,
      [storyId]: {
        ...story,
        total_scenes: totalCount,
        status: nextStatus,
        updated_at: now,
      },
    },
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'story',
      entity_id: storyId,
      action: 'ai_generate',
      summary: `สร้างเนื้อหาด้วย AI (${totalCount} ฉาก) — บันทึกเป็นฉบับร่าง (draft) รอตรวจก่อนเผยแพร่`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function upsertRelationshipInState(
  state: NovelLibraryState,
  relationship: CharacterRelationshipEntity,
  editor: string
): NovelLibraryState {
  const isNew = !state.relationships[relationship.id];
  const nextState: NovelLibraryState = {
    ...state,
    relationships: {
      ...state.relationships,
      [relationship.id]: {
        ...relationship,
        closeness_level: Math.max(0, Math.min(100, Math.round(relationship.closeness_level))),
        trust_level: Math.max(0, Math.min(100, Math.round(relationship.trust_level))),
      },
    },
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'relationship',
      entity_id: relationship.id,
      action: isNew ? 'create' : 'update',
      summary: `${isNew ? 'เพิ่ม' : 'อัปเดต'}ความสัมพันธ์ ${relationship.character_a} ↔ ${relationship.character_b}`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

export function deleteRelationshipFromState(
  state: NovelLibraryState,
  relationshipId: string,
  editor: string
): NovelLibraryState {
  const existing = state.relationships[relationshipId];
  if (!existing) return state;
  const nextRel = { ...state.relationships };
  delete nextRel[relationshipId];
  const nextState: NovelLibraryState = {
    ...state,
    relationships: nextRel,
    editHistory: appendHistory(state.editHistory, {
      entity_type: 'relationship',
      entity_id: relationshipId,
      action: 'delete',
      summary: `ลบความสัมพันธ์ ${existing.character_a} ↔ ${existing.character_b}`,
      editor,
    }),
  };
  saveNovelLibraryState(nextState);
  return nextState;
}

// --- Additive Firestore Sync Helpers (Non-breaking, strictly scoped to novel_* collections) ---

export async function syncReadingProgressToFirestore(
  userId: string,
  progress: NovelReadingProgressEntity
): Promise<void> {
  if (!userId || userId === 'guest_local') return;
  try {
    await setDoc(doc(db, 'novel_reading_progress', progress.id), {
      user_id: progress.user_id,
      story_id: progress.story_id,
      last_scene: progress.last_scene,
      completed_scenes: progress.completed_scenes,
      scroll_positions: progress.scroll_positions,
      updated_at: progress.updated_at,
    });
  } catch {
    // Gracefully stay synced in localStorage when unauthenticated in Firebase
  }
}

export async function syncAdminCatalogToFirestore(
  state: NovelLibraryState
): Promise<{ synced: boolean; message: string }> {
  try {
    const batch = writeBatch(db);
    for (const ch of Object.values(state.characters)) {
      batch.set(doc(db, 'novel_characters', ch.id), ch);
    }
    for (const st of Object.values(state.stories)) {
      batch.set(doc(db, 'novel_stories', st.id), st);
    }
    for (const rel of Object.values(state.relationships)) {
      batch.set(doc(db, 'character_relationships', rel.id), rel);
    }
    await batch.commit();

    // Commit scenes in batches of 40 (Firestore batch limit safety)
    const allScenes = Object.values(state.scenes);
    for (let i = 0; i < allScenes.length; i += 40) {
      const slice = allScenes.slice(i, i + 40);
      const sceneBatch = writeBatch(db);
      for (const sc of slice) {
        sceneBatch.set(doc(db, 'novel_scenes', sc.id), sc);
      }
      await sceneBatch.commit();
    }
    return { synced: true, message: 'ซิงค์คลังนิยายขึ้นฐานข้อมูล Firestore เรียบร้อยแล้ว' };
  } catch (err) {
    return {
      synced: false,
      message:
        err instanceof Error
          ? `บันทึกในเครื่องแล้ว (Firestore ต้องการสิทธิ์ Firebase Admin: ${err.message})`
          : 'บันทึกในเครื่องแล้ว (ยังไม่ได้เชื่อมต่อสิทธิ์ Firebase Admin)',
    };
  }
}

export async function deleteEntityFromFirestore(
  collectionName: 'novel_characters' | 'novel_stories' | 'novel_scenes' | 'character_relationships',
  docId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch {
    // Ignore when operating in local passcode admin mode
  }
}

export async function hydratePublishedLibraryFromFirestore(
  current: NovelLibraryState
): Promise<NovelLibraryState> {
  try {
    const [charSnap, storySnap, sceneSnap, relSnap] = await Promise.all([
      getDocs(collection(db, 'novel_characters')),
      getDocs(collection(db, 'novel_stories')),
      getDocs(collection(db, 'novel_scenes')),
      getDocs(collection(db, 'character_relationships')),
    ]);

    if (storySnap.empty || sceneSnap.empty) {
      return current;
    }

    const nextCharacters = { ...current.characters };
    charSnap.forEach((d) => {
      const data = d.data() as NovelCharacterEntity;
      if (data && data.id) nextCharacters[data.id] = data;
    });

    const nextStories = { ...current.stories };
    storySnap.forEach((d) => {
      const data = d.data() as NovelStoryEntity;
      if (data && data.id) nextStories[data.id] = data;
    });

    const nextScenes = { ...current.scenes };
    sceneSnap.forEach((d) => {
      const data = d.data() as NovelSceneEntity;
      if (data && data.id) nextScenes[data.id] = data;
    });

    const nextRelationships = { ...current.relationships };
    relSnap.forEach((d) => {
      const data = d.data() as CharacterRelationshipEntity;
      if (data && data.id) nextRelationships[data.id] = data;
    });

    const merged: NovelLibraryState = {
      ...current,
      characters: nextCharacters,
      characterOrder: Array.from(
        new Set([...current.characterOrder, ...Object.keys(nextCharacters)])
      ),
      stories: nextStories,
      scenes: nextScenes,
      relationships: nextRelationships,
    };
    saveNovelLibraryState(merged);
    return merged;
  } catch {
    return current;
  }
}

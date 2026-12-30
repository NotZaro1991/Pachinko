import { ALL_CHARACTER_IDS } from '../../data/characters';
import type { CharacterId } from '../../types/game';
import { buildInitialCharacterMemories } from './characterMemorySeeds';
import {
  bindSixCharacterIllustrations,
  CHARACTER_VISUAL_REGISTRY,
  getAllowedImageWhitelist,
} from './illustrationRegistry';
import type {
  CharacterMemory,
  ContinuousChapterRecord,
  ContinuousStoryStoreState,
} from './types';

const CONTINUOUS_STORY_STORAGE_KEY = 'pachinko_continuous_story_engine_v1';
const CONTINUOUS_STORE_VERSION = 1;

function buildEmptyChaptersMap(): Record<CharacterId, ContinuousChapterRecord[]> {
  return ALL_CHARACTER_IDS.reduce(
    (acc, id) => {
      acc[id] = [];
      return acc;
    },
    {} as Record<CharacterId, ContinuousChapterRecord[]>
  );
}

export function buildDefaultContinuousStoryStore(): ContinuousStoryStoreState {
  return {
    version: CONTINUOUS_STORE_VERSION,
    memories: buildInitialCharacterMemories(),
    chaptersByCharacter: buildEmptyChaptersMap(),
  };
}

function sanitizeChapterRecord(
  characterId: CharacterId,
  raw: ContinuousChapterRecord
): ContinuousChapterRecord {
  const allowed = getAllowedImageWhitelist(characterId);
  const visual = CHARACTER_VISUAL_REGISTRY[characterId];
  const needsImageRepair =
    !Array.isArray(raw.illustrations) ||
    raw.illustrations.length !== 6 ||
    raw.illustrations.some(
      (img) => img.characterId !== characterId || !allowed.has(img.imageUrl)
    );

  if (!needsImageRepair) return raw;

  const fallbackCaptions = visual.storyIllustrations.map(
    (slot, idx) => raw.illustrations?.[idx]?.caption || slot.sceneHint
  ) as [string, string, string, string, string, string];

  return {
    ...raw,
    characterId,
    illustrations: bindSixCharacterIllustrations(characterId, fallbackCaptions),
  };
}

export function loadContinuousStoryStore(): ContinuousStoryStoreState {
  const fallback = buildDefaultContinuousStoryStore();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(CONTINUOUS_STORY_STORAGE_KEY);
    if (!raw) {
      saveContinuousStoryStore(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<ContinuousStoryStoreState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const mergedMemories = { ...fallback.memories };
    const mergedChapters = buildEmptyChaptersMap();

    for (const charId of ALL_CHARACTER_IDS) {
      const savedMem = parsed.memories?.[charId];
      if (savedMem && savedMem.characterId === charId) {
        mergedMemories[charId] = {
          ...fallback.memories[charId],
          ...savedMem,
          characterId: charId,
          // Always lock faceReference to verified original character portrait
          faceReference: CHARACTER_VISUAL_REGISTRY[charId].faceReference,
          age: Math.max(20, Number(savedMem.age) || fallback.memories[charId].age),
        };
      }

      const savedList = parsed.chaptersByCharacter?.[charId];
      if (Array.isArray(savedList)) {
        mergedChapters[charId] = savedList
          .filter((ch) => ch && ch.characterId === charId && typeof ch.chapterNumber === 'number')
          .map((ch) => sanitizeChapterRecord(charId, ch))
          .sort((a, b) => a.chapterNumber - b.chapterNumber);
      }
    }

    return {
      version: CONTINUOUS_STORE_VERSION,
      memories: mergedMemories,
      chaptersByCharacter: mergedChapters,
    };
  } catch {
    return fallback;
  }
}

export function saveContinuousStoryStore(state: ContinuousStoryStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTINUOUS_STORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

/**
 * Append-only persistence helper: NEVER deletes or overwrites previous chapters.
 */
export function appendContinuousChapterToStore(
  state: ContinuousStoryStoreState,
  characterId: CharacterId,
  newChapter: ContinuousChapterRecord,
  updatedMemory: CharacterMemory
): ContinuousStoryStoreState {
  const existing = state.chaptersByCharacter[characterId] ?? [];
  const alreadyExists = existing.some((ch) => ch.chapterId === newChapter.chapterId);
  const nextList = alreadyExists ? existing : [...existing, newChapter];

  const nextState: ContinuousStoryStoreState = {
    ...state,
    memories: {
      ...state.memories,
      [characterId]: updatedMemory,
    },
    chaptersByCharacter: {
      ...state.chaptersByCharacter,
      [characterId]: nextList,
    },
  };

  saveContinuousStoryStore(nextState);
  return nextState;
}

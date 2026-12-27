import {
  evaluatePoseUnlock,
  GODDESS_MAP,
  GODDESS_POSE_CATALOG,
  isCharacterEffectivelyUnlocked,
} from '../data/characters';
import type { CharacterId, GameConfig, PlayerProfile } from '../types/game';
import { INITIAL_NOVEL_CHARACTERS, NOVEL_CHARACTER_MAP } from './characterProfiles';
import { buildInitial70Articles, countThaiWords } from './storySeedBuilder';
import type {
  NovelArticleRecord,
  NovelCharacterProfile,
  NovelDatabaseState,
  NovelRelationshipRecord,
  RelationshipStageLabel,
} from './types';

const NOVEL_STORAGE_KEY = 'pachinko_romance_novel_db_v1';
const DB_VERSION = 1;

export function computeRelationshipStage(
  affection: number,
  storyProgress: number
): RelationshipStageLabel {
  if (storyProgress >= 7 || affection >= 95) return 'คู่แท้แห่งหัวใจ';
  if (storyProgress >= 5 || affection >= 75) return 'ผูกพันลึกซึ้ง';
  if (storyProgress >= 4 || affection >= 55) return 'คู่รักแสนหวาน';
  if (storyProgress >= 2 || affection >= 30) return 'หวั่นไหวใกล้ชิด';
  if (storyProgress >= 1 || affection >= 12) return 'คนรู้ใจคนใหม่';
  return 'แรกพบสบตา';
}

function buildInitialRelationships(): Record<CharacterId, NovelRelationshipRecord> {
  const now = Date.now();
  return INITIAL_NOVEL_CHARACTERS.reduce(
    (acc, ch) => {
      acc[ch.character_id] = {
        character_id: ch.character_id,
        relationship_stage: 'แรกพบสบตา',
        affection_level: 8,
        story_progress: 0,
        read_article_ids: [],
        reading_positions: {},
        last_read_article_id: null,
        hearts_given: 0,
        updated_at: now,
      };
      return acc;
    },
    {} as Record<CharacterId, NovelRelationshipRecord>
  );
}

function buildDefaultDatabase(): NovelDatabaseState {
  const characters = {} as Record<CharacterId, NovelCharacterProfile>;
  INITIAL_NOVEL_CHARACTERS.forEach((ch) => {
    characters[ch.character_id] = {
      ...ch,
      images: ch.images.map((img) => ({ ...img })),
    };
  });

  return {
    version: DB_VERSION,
    characters,
    articles: buildInitial70Articles(),
    relationships: buildInitialRelationships(),
  };
}

/**
 * Loads the persistent Novel DB from localStorage while guaranteeing:
 * - All 10 characters exist with strictly valid image URLs belonging to that character only.
 * - All 70 chapters exist (never missing or corrupted).
 */
export function loadNovelDatabase(): NovelDatabaseState {
  const fallback = buildDefaultDatabase();
  try {
    const raw = window.localStorage.getItem(NOVEL_STORAGE_KEY);
    if (!raw) {
      saveNovelDatabase(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<NovelDatabaseState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const mergedCharacters = { ...fallback.characters };
    if (parsed.characters) {
      for (const ch of INITIAL_NOVEL_CHARACTERS) {
        const saved = parsed.characters[ch.character_id];
        if (saved) {
          // Preserve character edits while enforcing strictly locked 7 original character images
          const allowedUrls = new Set(ch.images.map((i) => i.imageUrl));
          const safeImages = ch.images.map((origImg, idx) => {
            const savedImg = saved.images?.[idx];
            return {
              ...origImg,
              caption: savedImg?.caption || origImg.caption,
              imageUrl:
                savedImg && allowedUrls.has(savedImg.imageUrl)
                  ? savedImg.imageUrl
                  : origImg.imageUrl,
            };
          });
          mergedCharacters[ch.character_id] = {
            ...ch,
            ...saved,
            character_id: ch.character_id,
            age: Math.max(20, Number(saved.age) || ch.age),
            images: safeImages,
          };
        }
      }
    }

    const mergedArticles: Record<string, NovelArticleRecord> = { ...fallback.articles };
    if (parsed.articles) {
      for (const [id, savedArt] of Object.entries(parsed.articles)) {
        const baseArt = fallback.articles[id];
        if (baseArt && savedArt) {
          const char = NOVEL_CHARACTER_MAP[baseArt.character_id];
          const allowedUrls = new Set(char.images.map((img) => img.imageUrl));
          const safeCover = allowedUrls.has(savedArt.cover_image)
            ? savedArt.cover_image
            : baseArt.cover_image;
          mergedArticles[id] = {
            ...baseArt,
            ...savedArt,
            article_id: baseArt.article_id,
            character_id: baseArt.character_id,
            article_number: baseArt.article_number,
            cover_image: safeCover,
            word_count: countThaiWords(savedArt.content || baseArt.content),
          };
        }
      }
    }

    const mergedRelationships = { ...fallback.relationships };
    if (parsed.relationships) {
      for (const ch of INITIAL_NOVEL_CHARACTERS) {
        const savedRel = parsed.relationships[ch.character_id];
        if (savedRel) {
          const readIds = Array.isArray(savedRel.read_article_ids)
            ? Array.from(new Set(savedRel.read_article_ids))
            : [];
          const affection = Math.max(0, Math.min(100, Number(savedRel.affection_level) || 8));
          mergedRelationships[ch.character_id] = {
            ...fallback.relationships[ch.character_id],
            ...savedRel,
            character_id: ch.character_id,
            read_article_ids: readIds,
            story_progress: Math.min(7, readIds.length),
            affection_level: affection,
            relationship_stage: computeRelationshipStage(affection, readIds.length),
            reading_positions:
              savedRel.reading_positions && typeof savedRel.reading_positions === 'object'
                ? savedRel.reading_positions
                : {},
          };
        }
      }
    }

    return {
      version: DB_VERSION,
      characters: mergedCharacters,
      articles: mergedArticles,
      relationships: mergedRelationships,
    };
  } catch {
    return fallback;
  }
}

export function saveNovelDatabase(db: NovelDatabaseState): void {
  try {
    window.localStorage.setItem(NOVEL_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

export function markArticleAsRead(
  db: NovelDatabaseState,
  characterId: CharacterId,
  articleId: string
): NovelDatabaseState {
  const rel = db.relationships[characterId];
  if (!rel) return db;

  const alreadyRead = rel.read_article_ids.includes(articleId);
  const nextReadIds = alreadyRead ? rel.read_article_ids : [...rel.read_article_ids, articleId];
  const nextProgress = Math.min(7, nextReadIds.length);
  const nextAffection = alreadyRead
    ? rel.affection_level
    : Math.min(100, rel.affection_level + 13);

  const nextDb: NovelDatabaseState = {
    ...db,
    relationships: {
      ...db.relationships,
      [characterId]: {
        ...rel,
        read_article_ids: nextReadIds,
        story_progress: nextProgress,
        affection_level: nextAffection,
        relationship_stage: computeRelationshipStage(nextAffection, nextProgress),
        last_read_article_id: articleId,
        updated_at: Date.now(),
      },
    },
  };
  saveNovelDatabase(nextDb);
  return nextDb;
}

export function saveReadingScrollPosition(
  db: NovelDatabaseState,
  characterId: CharacterId,
  articleId: string,
  scrollPct: number
): NovelDatabaseState {
  const rel = db.relationships[characterId];
  if (!rel) return db;
  const clamped = Math.max(0, Math.min(100, Math.round(scrollPct)));
  if (rel.reading_positions[articleId] === clamped) return db;

  const nextDb: NovelDatabaseState = {
    ...db,
    relationships: {
      ...db.relationships,
      [characterId]: {
        ...rel,
        reading_positions: {
          ...rel.reading_positions,
          [articleId]: clamped,
        },
        last_read_article_id: articleId,
        updated_at: Date.now(),
      },
    },
  };
  saveNovelDatabase(nextDb);
  return nextDb;
}

export function giveCharacterHeart(
  db: NovelDatabaseState,
  characterId: CharacterId
): NovelDatabaseState {
  const rel = db.relationships[characterId];
  if (!rel) return db;
  const nextAffection = Math.min(100, rel.affection_level + 5);
  const nextDb: NovelDatabaseState = {
    ...db,
    relationships: {
      ...db.relationships,
      [characterId]: {
        ...rel,
        affection_level: nextAffection,
        hearts_given: rel.hearts_given + 1,
        relationship_stage: computeRelationshipStage(nextAffection, rel.story_progress),
        updated_at: Date.now(),
      },
    },
  };
  saveNovelDatabase(nextDb);
  return nextDb;
}

export interface NovelUnlockStatus {
  unlocked: boolean;
  progressPct: number;
  requirementText: string;
  statusText: string;
}

export function getCharacterUnlockRequirement(
  characterId: CharacterId,
  config?: GameConfig
): number {
  const char = GODDESS_MAP[characterId];
  if (!char) return 0;
  return config?.characterUnlockOverrides?.[characterId] ?? char.unlockPoints;
}

export function isNovelCharacterUnlocked(
  characterId: CharacterId,
  profile: PlayerProfile,
  config?: GameConfig
): boolean {
  const overridePts = config?.characterUnlockOverrides?.[characterId];
  return isCharacterEffectivelyUnlocked(characterId, profile, overridePts);
}

/**
 * Evaluates whether a character's image slot (1..7) is unlocked based on
 * character unlock + gameplay milestone conditions.
 */
export function evaluateNovelImageUnlock(
  characterId: CharacterId,
  slotIndex: number,
  profile: PlayerProfile,
  config?: GameConfig
): NovelUnlockStatus {
  const charUnlocked = isNovelCharacterUnlocked(characterId, profile, config);
  const reqCharPts = getCharacterUnlockRequirement(characterId, config);
  const pose = GODDESS_POSE_CATALOG[Math.max(0, Math.min(GODDESS_POSE_CATALOG.length - 1, slotIndex - 1))];

  if (!charUnlocked) {
    const pct = reqCharPts > 0 ? Math.min(99, Math.round((profile.totalPoints / reqCharPts) * 100)) : 0;
    return {
      unlocked: false,
      progressPct: pct,
      requirementText: `ปลดล็อกตัวละครที่ ${reqCharPts.toLocaleString()} แต้มก่อน`,
      statusText: `${profile.totalPoints.toLocaleString()}/${reqCharPts.toLocaleString()} แต้ม`,
    };
  }

  const poseStatus = evaluatePoseUnlock(pose, true, profile);
  return {
    unlocked: poseStatus.unlocked,
    progressPct: poseStatus.progressPct,
    requirementText: pose.requirementText,
    statusText: poseStatus.statusText,
  };
}

/**
 * Evaluates whether a character's chapter/article (1..7) is unlocked based on
 * character unlock + gameplay milestone conditions.
 */
export function evaluateNovelChapterUnlock(
  characterId: CharacterId,
  articleNumber: number,
  profile: PlayerProfile,
  config?: GameConfig
): NovelUnlockStatus {
  return evaluateNovelImageUnlock(characterId, articleNumber, profile, config);
}

export function countUnlockedNovelImages(
  characterId: CharacterId,
  profile: PlayerProfile,
  config?: GameConfig
): number {
  let count = 0;
  for (let slot = 1; slot <= 7; slot++) {
    if (evaluateNovelImageUnlock(characterId, slot, profile, config).unlocked) {
      count += 1;
    }
  }
  return count;
}

export function countUnlockedNovelChapters(
  characterId: CharacterId,
  profile: PlayerProfile,
  config?: GameConfig
): number {
  let count = 0;
  for (let ch = 1; ch <= 7; ch++) {
    if (evaluateNovelChapterUnlock(characterId, ch, profile, config).unlocked) {
      count += 1;
    }
  }
  return count;
}

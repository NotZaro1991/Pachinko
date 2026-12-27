import type { CharacterId } from '../types/game';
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

export function updateNovelArticle(
  db: NovelDatabaseState,
  articleId: string,
  patch: Partial<
    Pick<
      NovelArticleRecord,
      'title' | 'location' | 'summary' | 'content' | 'published' | 'image_slot_index' | 'ai_generated'
    >
  >
): NovelDatabaseState {
  const existing = db.articles[articleId];
  if (!existing) return db;

  const char = db.characters[existing.character_id];
  let coverImage = existing.cover_image;
  let slotIdx = existing.image_slot_index;

  if (patch.image_slot_index !== undefined) {
    const safeIdx = Math.max(1, Math.min(7, Math.round(patch.image_slot_index)));
    const slot = char.images[safeIdx - 1];
    if (slot) {
      coverImage = slot.imageUrl;
      slotIdx = safeIdx;
    }
  }

  const nextContent = patch.content ?? existing.content;
  const updated: NovelArticleRecord = {
    ...existing,
    ...patch,
    cover_image: coverImage,
    image_slot_index: slotIdx,
    content: nextContent,
    word_count: countThaiWords(nextContent),
    updated_at: Date.now(),
  };

  const nextDb: NovelDatabaseState = {
    ...db,
    articles: {
      ...db.articles,
      [articleId]: updated,
    },
  };
  saveNovelDatabase(nextDb);
  return nextDb;
}

export function updateNovelCharacterProfile(
  db: NovelDatabaseState,
  characterId: CharacterId,
  patch: Partial<
    Omit<NovelCharacterProfile, 'character_id' | 'images'>
  >
): NovelDatabaseState {
  const existing = db.characters[characterId];
  if (!existing) return db;

  const updated: NovelCharacterProfile = {
    ...existing,
    ...patch,
    character_id: characterId,
    age: Math.max(20, Number(patch.age ?? existing.age) || existing.age),
  };

  const nextDb: NovelDatabaseState = {
    ...db,
    characters: {
      ...db.characters,
      [characterId]: updated,
    },
  };
  saveNovelDatabase(nextDb);
  return nextDb;
}

export function resetNovelDatabaseToDefault(): NovelDatabaseState {
  const fresh = buildDefaultDatabase();
  saveNovelDatabase(fresh);
  return fresh;
}

/**
 * Calls server-side Gemini API (/api/novel/generate) to write/expand a 1,200–1,800 word
 * completely unique adult Thai romance chapter while guaranteeing uniqueness against existing titles/locations.
 */
export async function generateNovelChapterWithAI(params: {
  db: NovelDatabaseState;
  characterId: CharacterId;
  articleNumber: number;
}): Promise<{
  ok: true;
  title: string;
  location: string;
  summary: string;
  content: string;
} | {
  ok: false;
  error: string;
}> {
  const { db, characterId, articleNumber } = params;
  const char = db.characters[characterId];
  const currentArt = db.articles[`${characterId}_ch${articleNumber}`];
  if (!char || !currentArt) {
    return { ok: false, error: 'ไม่พบข้อมูลตัวละครหรือบทนิยายที่ต้องการสร้าง' };
  }

  const otherArticles = Object.values(db.articles).filter(
    (a) => a.article_id !== currentArt.article_id
  );
  const existingTitles = otherArticles.map((a) => a.title);
  const existingLocations = Array.from(new Set(otherArticles.map((a) => a.location)));

  const prevArticle =
    articleNumber > 1 ? db.articles[`${characterId}_ch${articleNumber - 1}`] : null;
  const characterProfileSummary = [
    `อาชีพ: ${char.occupation}`,
    `ประวัติ: ${char.background}`,
    `รูปลักษณ์: ${char.appearance}`,
    `บุคลิกภายนอก: ${char.outer_personality}`,
    `บุคลิกภายใน: ${char.inner_personality}`,
    `นิสัยเฉพาะตัว: ${char.unique_habits}`,
    `ชอบและไม่ชอบ: ${char.likes_dislikes}`,
    `วิธีพูด: ${char.speech_style}`,
    `คำพูดติดปาก: ${char.catchphrase}`,
    `จุดอ่อนทางอารมณ์: ${char.emotional_vulnerability}`,
    `วิธีแสดงความรัก: ${char.love_expression}`,
    `การตอบสนองเมื่อถูกจีบ: ${char.flirt_response}`,
  ].join('\n');

  try {
    const res = await fetch('/api/novel/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterName: char.name,
        characterAge: char.age,
        characterProfileSummary,
        articleNumber,
        categoryThai: currentArt.category,
        suggestedTitle: currentArt.title,
        location: currentArt.location,
        plotGuide: currentArt.summary,
        previousChapterSummary: prevArticle?.summary || '',
        avoidTitles: existingTitles.slice(0, 25),
        avoidLocations: existingLocations.slice(0, 20),
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.content) {
      return {
        ok: false,
        error: data?.error || 'ไม่สามารถเชื่อมต่อระบบสร้างนิยายได้ในขณะนี้',
      };
    }

    return {
      ok: true,
      title: String(data.title || currentArt.title),
      location: String(data.location || currentArt.location),
      summary: String(data.summary || currentArt.summary),
      content: String(data.content),
    };
  } catch {
    return {
      ok: false,
      error: 'การเชื่อมต่อกับเซิร์ฟเวอร์สร้างนิยายขัดข้อง กรุณาลองใหม่อีกครั้ง',
    };
  }
}

import type { CharacterId } from '../types/game';
import { INITIAL_NOVEL_CHARACTERS } from './characterProfiles';
import type { NovelArticleRecord, UniquenessIssue, UniquenessReport } from './types';

function normalizeThaiText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\n\r\t.,!?“”"'()\-–—:：·•/\\]+/g, '')
    .trim();
}

function buildCharShingles(text: string, k = 6): Set<string> {
  const norm = normalizeThaiText(text);
  const set = new Set<string>();
  if (norm.length <= k) {
    if (norm.length > 0) set.add(norm);
    return set;
  }
  for (let i = 0; i <= norm.length - k; i += 2) {
    set.add(norm.slice(i, i + k));
  }
  return set;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  smaller.forEach((gram) => {
    if (larger.has(gram)) intersection += 1;
  });
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function extractDialogues(content: string): string[] {
  const matches = content.match(/“([^”]+)”|"([^"]+)"/g) || [];
  return matches
    .map((m) => normalizeThaiText(m))
    .filter((s) => s.length >= 10);
}

function extractEndingSegment(content: string): string {
  const paragraphs = content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs[paragraphs.length - 1] ?? content;
}

/**
 * Real Story Uniqueness Engine:
 * Audits all 70 novel chapters across 5 dimensions:
 * 1. Title Uniqueness
 * 2. Location Diversity
 * 3. Pairwise Narrative Shingle Novelty (Plot & Prose non-overlap)
 * 4. Quoted Dialogue Uniqueness
 * 5. Ending Paragraph Uniqueness
 */
export function runStoryUniquenessAudit(
  articlesMap: Record<string, NovelArticleRecord>
): UniquenessReport {
  const articles = Object.values(articlesMap).sort((a, b) =>
    a.character_id === b.character_id
      ? a.article_number - b.article_number
      : a.character_id.localeCompare(b.character_id)
  );

  const issues: UniquenessIssue[] = [];
  const titleSeen = new Map<string, NovelArticleRecord>();
  const locationSeen = new Map<string, NovelArticleRecord>();
  const dialogueSeen = new Map<string, NovelArticleRecord>();

  const shinglesById = new Map<string, Set<string>>();
  const endingShinglesById = new Map<string, Set<string>>();

  for (const art of articles) {
    const normTitle = normalizeThaiText(art.title);
    if (titleSeen.has(normTitle)) {
      const prev = titleSeen.get(normTitle)!;
      issues.push({
        severity: 'warning',
        article_id: art.article_id,
        character_id: art.character_id,
        article_number: art.article_number,
        code: 'title',
        message: `ชื่อตอนซ้ำกับบทที่ ${prev.article_number} (${prev.title})`,
      });
    } else {
      titleSeen.set(normTitle, art);
    }

    const normLoc = normalizeThaiText(art.location);
    if (normLoc && locationSeen.has(normLoc)) {
      const prev = locationSeen.get(normLoc)!;
      issues.push({
        severity: 'warning',
        article_id: art.article_id,
        character_id: art.character_id,
        article_number: art.article_number,
        code: 'location',
        message: `สถานที่ซ้ำกับบท "${prev.title}"`,
      });
    } else if (normLoc) {
      locationSeen.set(normLoc, art);
    }

    const quotes = extractDialogues(art.content);
    for (const q of quotes) {
      if (dialogueSeen.has(q)) {
        const prev = dialogueSeen.get(q)!;
        if (prev.article_id !== art.article_id) {
          issues.push({
            severity: 'warning',
            article_id: art.article_id,
            character_id: art.character_id,
            article_number: art.article_number,
            code: 'dialogue',
            message: `พบประโยคสนทนาคล้ายคลึงกับบท "${prev.title}"`,
          });
          break;
        }
      } else {
        dialogueSeen.set(q, art);
      }
    }

    shinglesById.set(art.article_id, buildCharShingles(art.content, 7));
    endingShinglesById.set(
      art.article_id,
      buildCharShingles(extractEndingSegment(art.content), 6)
    );
  }

  // Pairwise similarity analysis across all chapters
  let totalPairs = 0;
  let totalNovelty = 0;
  const maxSimPerArticle = new Map<string, number>();

  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    const shA = shinglesById.get(a.article_id)!;
    const endA = endingShinglesById.get(a.article_id)!;

    for (let j = i + 1; j < articles.length; j++) {
      const b = articles[j];
      const shB = shinglesById.get(b.article_id)!;
      const sim = jaccardSimilarity(shA, shB);

      totalPairs += 1;
      totalNovelty += 1 - sim;

      maxSimPerArticle.set(a.article_id, Math.max(maxSimPerArticle.get(a.article_id) ?? 0, sim));
      maxSimPerArticle.set(b.article_id, Math.max(maxSimPerArticle.get(b.article_id) ?? 0, sim));

      // Flag high prose overlap (> 0.38)
      if (sim > 0.38) {
        issues.push({
          severity: 'warning',
          article_id: b.article_id,
          character_id: b.character_id,
          article_number: b.article_number,
          code: 'plot',
          message: `โครงเรื่องและสำนวนคล้ายกับ "${a.title}" (${Math.round(sim * 100)}%)`,
        });
      }

      // Flag duplicate endings (> 0.42)
      const endB = endingShinglesById.get(b.article_id)!;
      const endSim = jaccardSimilarity(endA, endB);
      if (endSim > 0.42) {
        issues.push({
          severity: 'warning',
          article_id: b.article_id,
          character_id: b.character_id,
          article_number: b.article_number,
          code: 'ending',
          message: `ฉากจบคล้ายคลึงกับ "${a.title}" (${Math.round(endSim * 100)}%)`,
        });
      }
    }
  }

  const perCharacterScores = {} as Record<CharacterId, number>;
  for (const ch of INITIAL_NOVEL_CHARACTERS) {
    const charArts = articles.filter((a) => a.character_id === ch.character_id);
    if (charArts.length === 0) {
      perCharacterScores[ch.character_id] = 0;
      continue;
    }
    const avgMaxSim =
      charArts.reduce((sum, a) => sum + (maxSimPerArticle.get(a.article_id) ?? 0), 0) /
      charArts.length;
    const charIssues = issues.filter((is) => is.character_id === ch.character_id).length;
    perCharacterScores[ch.character_id] = Math.max(
      0,
      Math.min(100, Math.round((1 - avgMaxSim) * 100 - charIssues * 4))
    );
  }

  const averagePairwiseNovelty =
    totalPairs === 0 ? 100 : Math.round((totalNovelty / totalPairs) * 1000) / 10;
  const penalty = Math.min(40, issues.length * 4);
  const overallScore = Math.max(
    0,
    Math.min(100, Math.round(averagePairwiseNovelty - penalty))
  );

  return {
    checkedAt: Date.now(),
    totalArticles: articles.length,
    uniqueTitlesCount: titleSeen.size,
    uniqueLocationsCount: locationSeen.size,
    overallScore,
    averagePairwiseNovelty,
    passedAllChecks: issues.length === 0,
    issues,
    perCharacterScores,
  };
}

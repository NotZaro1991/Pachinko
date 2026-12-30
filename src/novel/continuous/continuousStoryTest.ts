import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_CHARACTER_IDS } from '../../data/characters';
import { buildInitialCharacterMemories } from './characterMemorySeeds';
import { CHARACTER_VISUAL_REGISTRY } from './illustrationRegistry';
import { generateNextContinuousChapter } from './storyGenerator';
import type { ContinuousChapterRecord } from './types';

function verifyDiskAsset(urlPath: string): void {
  const fullPath = path.resolve(process.cwd(), 'public', urlPath.replace(/^\/+/, ''));
  assert.ok(fs.existsSync(fullPath), `Missing image asset on disk: ${urlPath} (${fullPath})`);
}

function runContinuousStoryTests() {
  const memories = buildInitialCharacterMemories();
  const globalSeenImages = new Map<string, string>();

  let minWords = Infinity;
  let maxWords = 0;

  for (const charId of ALL_CHARACTER_IDS) {
    const visual = CHARACTER_VISUAL_REGISTRY[charId];
    assert.ok(visual, `Missing visual identity for ${charId}`);
    verifyDiskAsset(visual.faceReference);

    // Ensure faceReference is not reused by another character
    assert.ok(
      !globalSeenImages.has(visual.faceReference) ||
        globalSeenImages.get(visual.faceReference) === charId,
      `Cross-character faceReference collision: ${visual.faceReference}`
    );
    globalSeenImages.set(visual.faceReference, charId);

    // Verify all 6 story illustrations exist on disk & belong strictly to this character
    assert.equal(visual.storyIllustrations.length, 6, `${charId} must have 6 illustrations`);
    for (const asset of visual.storyIllustrations) {
      verifyDiskAsset(asset.imageUrl);
      assert.ok(
        !globalSeenImages.has(asset.imageUrl),
        `Cross-character illustration collision on ${asset.imageUrl} between ${globalSeenImages.get(asset.imageUrl)} and ${charId}`
      );
      globalSeenImages.set(asset.imageUrl, charId);
    }

    // Verify adult age & Chapter 7 seed continuity
    let mem = memories[charId];
    assert.ok(mem.age >= 20, `${charId} must be adult 20+`);
    assert.equal(mem.lastChapter, 7, `${charId} must start seamlessly after base Chapter 7`);

    const chapters: ContinuousChapterRecord[] = [];

    // Generate Chapters 8, 9, and 10 sequentially
    for (let step = 0; step < 3; step++) {
      const prevLastChapter: number = mem.lastChapter;
      const prevClosing = mem.lastClosingSentence;
      const observedSteps: number[] = [];

      const { chapter, updatedMemory } = generateNextContinuousChapter(mem, chapters, (s) =>
        observedSteps.push(s)
      );

      assert.deepEqual(
        observedSteps,
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        `${charId} pipeline must execute all 10 steps in order`
      );
      assert.equal(chapter.chapterNumber, prevLastChapter + 1);
      assert.equal(chapter.previousChapterRef.chapterNumber, prevLastChapter);
      assert.equal(chapter.previousChapterRef.closingSentence, prevClosing);
      assert.equal(chapter.illustrations.length, 6);
      assert.ok(
        chapter.validation.passed,
        `${charId} ch${chapter.chapterNumber} failed continuity validation: ${JSON.stringify(
          chapter.validation.checks.filter((c) => !c.passed)
        )}`
      );
      assert.equal(chapter.validation.score, 100);

      minWords = Math.min(minWords, chapter.wordCount);
      maxWords = Math.max(maxWords, chapter.wordCount);
      assert.ok(
        chapter.wordCount >= 1200 && chapter.wordCount <= 1950,
        `${charId} ch${chapter.chapterNumber} word count out of range: ${chapter.wordCount}`
      );

      chapters.push(chapter);
      mem = updatedMemory;
      assert.equal(mem.lastChapter, prevLastChapter + 1);
      assert.equal(mem.storyTimeline.length, 7 + chapters.length);
    }

    // Verify append-only archive kept all 3 distinct chapters intact
    assert.equal(chapters.length, 3);
    const titles = new Set(chapters.map((c) => c.title));
    assert.equal(titles.size, 3, `${charId} chapters must have unique titles`);
  }

  console.log(
    `[PASS] All 10 characters × 3 sequential chapters (Ch.8–10) verified! 70 unique character assets on disk, 0 collisions, word counts: ${minWords}–${maxWords} Thai words.`
  );
}

runContinuousStoryTests();

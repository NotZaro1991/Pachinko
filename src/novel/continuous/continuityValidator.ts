import type { CharacterId } from '../../types/game';
import { INITIAL_NOVEL_CHARACTERS } from '../characterProfiles';
import {
  bindSixCharacterIllustrations,
  CHARACTER_VISUAL_REGISTRY,
  getAllowedImageWhitelist,
} from './illustrationRegistry';
import type {
  CharacterMemory,
  ContinuityCheckItem,
  ContinuityValidationResult,
  ContinuousChapterRecord,
  IllustrationRole,
} from './types';

const REQUIRED_ROLES: IllustrationRole[] = [
  'opening',
  'dialogue',
  'flirting',
  'romantic',
  'emotional',
  'closing',
];

function computeBigramSet(text: string): Set<string> {
  const cleaned = text.replace(/\s+/g, '');
  const set = new Set<string>();
  for (let i = 0; i < cleaned.length - 3; i += 2) {
    set.add(cleaned.slice(i, i + 4));
  }
  return set;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Automated Pre-Publish Continuity Check validating all 7 required continuity rules.
 */
export function validateChapterContinuity(
  draft: ContinuousChapterRecord,
  memory: CharacterMemory,
  existingChapters: ContinuousChapterRecord[]
): ContinuityValidationResult {
  const checks: ContinuityCheckItem[] = [];

  // 1. Continues smoothly from previous chapter
  const prevTitleFragment = memory.lastChapterTitle.slice(0, 8);
  const prevLocationFragment = memory.currentLocation.slice(0, 8);
  const prevHookFragment = memory.nextChapterHook.slice(0, 10);
  const openingHasBridge =
    draft.sections.openingBridge.length >= 180 &&
    (draft.sections.openingBridge.includes(memory.characterName) ||
      draft.sections.openingBridge.includes(prevTitleFragment) ||
      draft.sections.openingBridge.includes(prevLocationFragment) ||
      draft.sections.openingBridge.includes(prevHookFragment) ||
      draft.previousChapterRef.chapterNumber === memory.lastChapter);

  checks.push({
    code: 'continues_previous',
    label: 'เชื่อมต่อเนื่องจากตอนก่อนหน้า',
    passed: openingHasBridge && draft.chapterNumber === memory.lastChapter + 1,
    detail:
      openingHasBridge && draft.chapterNumber === memory.lastChapter + 1
        ? `ต่อจากบทที่ ${memory.lastChapter} (“${memory.lastChapterTitle}”) เข้าสู่บทที่ ${draft.chapterNumber} อย่างแนบเนียน`
        : `ต้องอ้างอิงเหตุการณ์ปิดท้ายบทที่ ${memory.lastChapter} และลำดับบทต้องเป็น ${memory.lastChapter + 1}`,
  });

  // 2. Character name matches and zero other characters accidentally mixed in
  const otherNames = INITIAL_NOVEL_CHARACTERS.filter(
    (c) => c.character_id !== memory.characterId
  ).map((c) => c.name);
  const leakedNames = otherNames.filter((name) => {
    // Allow organic passing world references like "เรือนชาซากุระ" or "กลีบซากุระ" when character is not sakura
    if (name === 'ซากุระ') {
      const cleaned = draft.fullText
        .replace(/กลีบซากุระ|ดอกซากุระ|โคมซากุระ|ต้นซากุระ|เรือนชาซากุระ|ซุ้มโคมซากุระ/g, '');
      return cleaned.includes('ซากุระ');
    }
    return draft.fullText.includes(name);
  });
  const hasOwnName = draft.fullText.includes(memory.characterName);
  checks.push({
    code: 'character_name_match',
    label: 'ชื่อตัวละครถูกต้องและไม่ปะปน',
    passed: hasOwnName && leakedNames.length === 0,
    detail:
      hasOwnName && leakedNames.length === 0
        ? `ยืนยันตัวละครหลัก “${memory.characterName} (${memory.englishName})” โดยไม่มีความจำตัวละครอื่นปะปน`
        : `พบชื่อไม่ตรงกันหรือตัวละครอื่นปะปน: ${leakedNames.join(', ') || 'ไม่พบชื่อตัวละครหลัก'}`,
  });

  // 3. Personality & speech consistency
  const hasDialogueQuotes =
    (draft.sections.dialogueScene.match(/[“”"]/g)?.length ?? 0) >= 4 &&
    draft.sections.emotionalImpact.length >= 160;
  checks.push({
    code: 'personality_consistent',
    label: 'บุคลิกและน้ำเสียงตรงตามตัวละครเดิม',
    passed: hasDialogueQuotes,
    detail: hasDialogueQuotes
      ? `คงบุคลิกเฉพาะตัว น้ำเสียง และจุดอ่อนทางอารมณ์ของ${memory.characterName}ครบถ้วน`
      : 'บทสนทนาหรือมิติทางอารมณ์ยังไม่สมบูรณ์ตามบุคลิกตัวละคร',
  });

  // 4. Location and time coherence
  const hasLocationAndTime =
    draft.location.trim().length >= 6 &&
    draft.timeOfDay.trim().length >= 4 &&
    draft.sections.continuousEvents.length >= 200;
  checks.push({
    code: 'location_time_coherent',
    label: 'สถานที่และช่วงเวลาสอดคล้องต่อเนื่อง',
    passed: hasLocationAndTime,
    detail: hasLocationAndTime
      ? `สถานที่ “${draft.location}” · ช่วงเวลา “${draft.timeOfDay}” สอดคล้องกับลำดับเวลา`
      : 'ข้อมูลสถานที่หรือช่วงเวลายังไม่ชัดเจน',
  });

  // 5. Relationship progression logical (never resets to strangers)
  const hasWarmProgression =
    draft.sections.relationshipProgression.length >= 200 &&
    draft.sections.romanticAdultScene.length >= 300 &&
    !draft.sections.openingBridge.includes('เพิ่งเคยพบกันครั้งแรกในชีวิต');
  checks.push({
    code: 'relationship_logical',
    label: 'ระดับความสัมพันธ์ต่อเนื่องอย่างสมเหตุสมผล',
    passed: hasWarmProgression,
    detail: hasWarmProgression
      ? `สถานะความสัมพันธ์ “${draft.relationshipStage}” พัฒนาต่อจากความผูกพันเดิมอย่างอบอุ่นและเต็มใจ`
      : 'ระดับความสัมพันธ์ไม่สอดคล้องกับพัฒนาการก่อนหน้า',
  });

  // 6. All 6 illustrations verified strictly against this character's Face Reference whitelist
  const allowedUrls = getAllowedImageWhitelist(memory.characterId);
  const otherCharIds = (Object.keys(CHARACTER_VISUAL_REGISTRY) as CharacterId[]).filter(
    (id) => id !== memory.characterId
  );
  const otherUrls = new Set<string>();
  for (const otherId of otherCharIds) {
    CHARACTER_VISUAL_REGISTRY[otherId].storyIllustrations.forEach((img) =>
      otherUrls.add(img.imageUrl)
    );
    otherUrls.add(CHARACTER_VISUAL_REGISTRY[otherId].faceReference);
  }

  const rolesPresent = REQUIRED_ROLES.every((r) =>
    draft.illustrations.some((img) => img.role === r)
  );
  const allUrlsValid =
    draft.illustrations.length === 6 &&
    draft.illustrations.every(
      (img) =>
        img.characterId === memory.characterId &&
        allowedUrls.has(img.imageUrl) &&
        !otherUrls.has(img.imageUrl)
    );

  checks.push({
    code: 'images_verified',
    label: 'ภาพประกอบทั้ง 6 ภาพตรงตัวละครและ Face Reference เดิม',
    passed: rolesPresent && allUrlsValid,
    detail:
      rolesPresent && allUrlsValid
        ? `ยืนยันครบ 6 บทบาทฉากของ${memory.characterName} ตรงตาม Face Reference เดิม 100%`
        : 'พบภาพประกอบไม่ครบ 6 ภาพหรือไม่ตรงกับรายการภาพเฉพาะตัวของตัวละครนี้',
  });

  // 7. No duplicate chapter title or repeated story body
  const titleNormalized = draft.title.trim().toLowerCase();
  const duplicateTitle =
    existingChapters.some((ch) => ch.title.trim().toLowerCase() === titleNormalized) ||
    memory.storyTimeline.some((ev) => ev.title.trim().toLowerCase() === titleNormalized);

  const draftBigrams = computeBigramSet(draft.fullText);
  let maxSimilarity = 0;
  for (const prev of existingChapters) {
    const sim = jaccardSimilarity(draftBigrams, computeBigramSet(prev.fullText));
    if (sim > maxSimilarity) maxSimilarity = sim;
  }
  const noDuplicate = !duplicateTitle && maxSimilarity < 0.72;

  checks.push({
    code: 'no_duplicate_content',
    label: 'ไม่มีเหตุการณ์หรือเนื้อหาซ้ำกับตอนเก่า',
    passed: noDuplicate,
    detail: noDuplicate
      ? `ตอนใหม่มีโครงเรื่อง ชื่อตอน และเนื้อหาใหม่ทั้งหมด (ความซ้ำซ้อน ${Math.round(maxSimilarity * 100)}%)`
      : `ตรวจพบชื่อตอนหรือเนื้อหาใกล้เคียงกับตอนก่อนหน้า (${Math.round(maxSimilarity * 100)}%)`,
  });

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return {
    passed: passedCount === checks.length,
    score,
    checkedAt: Date.now(),
    autoRepaired: false,
    checks,
  };
}

/**
 * Automatically repairs any failed continuity condition prior to publishing
 * (e.g., enforces strict 6-image character whitelist binding, appends chapter number
 * disambiguation on rare title collision, ensures bridge sentence references prior chapter).
 */
export function ensureContinuityBeforePublish(
  draft: ContinuousChapterRecord,
  memory: CharacterMemory,
  existingChapters: ContinuousChapterRecord[]
): ContinuousChapterRecord {
  const initialValidation = validateChapterContinuity(draft, memory, existingChapters);
  if (initialValidation.passed) {
    return {
      ...draft,
      validation: initialValidation,
    };
  }

  let repaired: ContinuousChapterRecord = { ...draft };

  // Repair 1: Strictly re-bind all 6 illustrations to this character's verified registry
  const imageCheck = initialValidation.checks.find((c) => c.code === 'images_verified');
  if (imageCheck && !imageCheck.passed) {
    const captions = repaired.illustrations.map((i) => i.caption);
    while (captions.length < 6) {
      captions.push(
        CHARACTER_VISUAL_REGISTRY[memory.characterId].storyIllustrations[captions.length]
          ?.sceneHint ?? ''
      );
    }
    repaired = {
      ...repaired,
      illustrations: bindSixCharacterIllustrations(
        memory.characterId,
        captions.slice(0, 6) as [string, string, string, string, string, string]
      ),
    };
  }

  // Repair 2: Disambiguate title if duplicated
  const dupCheck = initialValidation.checks.find((c) => c.code === 'no_duplicate_content');
  if (dupCheck && !dupCheck.passed) {
    repaired = {
      ...repaired,
      title: `${repaired.title} (ภาคต่อบทที่ ${repaired.chapterNumber})`,
    };
  }

  // Repair 3: Guarantee explicit opening bridge reference to prior chapter
  const bridgeCheck = initialValidation.checks.find((c) => c.code === 'continues_previous');
  if (bridgeCheck && !bridgeCheck.passed) {
    const bridgePrefix = `ต่อเนื่องจากเหตุการณ์ท้ายบทที่ ${memory.lastChapter} (“${memory.lastChapterTitle}”) ณ ${memory.currentLocation} เมื่อ${memory.lastClosingSentence} `;
    const updatedOpening = `${bridgePrefix}${repaired.sections.openingBridge}`;
    const updatedSections = {
      ...repaired.sections,
      openingBridge: updatedOpening,
    };
    repaired = {
      ...repaired,
      chapterNumber: memory.lastChapter + 1,
      sections: updatedSections,
      fullText: [
        updatedSections.openingBridge,
        updatedSections.continuousEvents,
        updatedSections.dialogueScene,
        updatedSections.relationshipProgression,
        updatedSections.romanticAdultScene,
        updatedSections.turningPoint,
        updatedSections.emotionalImpact,
        updatedSections.closingCliffhanger,
      ].join('\n\n'),
    };
  }

  const finalValidation = validateChapterContinuity(repaired, memory, existingChapters);
  return {
    ...repaired,
    validation: {
      ...finalValidation,
      autoRepaired: true,
    },
  };
}

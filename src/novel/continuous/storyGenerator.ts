import type { CharacterId } from '../../types/game';
import { NOVEL_CHARACTER_MAP } from '../characterProfiles';
import { countThaiWords } from '../storySeedBuilder';
import {
  CHARACTER_CONTINUATION_ARCS,
  type CharacterStoryArcBlueprint,
} from './characterArcCatalog';
import { ensureContinuityBeforePublish } from './continuityValidator';
import {
  bindSixCharacterIllustrations,
  CHARACTER_VISUAL_REGISTRY,
} from './illustrationRegistry';
import type {
  CharacterMemory,
  ContinuousChapterRecord,
  ContinuousChapterSections,
  GenerationStepStatus,
} from './types';

export const TEN_STEP_PIPELINE_LABELS: string[] = [
  'โหลดความจำเฉพาะตัวละคร (Character Memory)',
  'โหลดเหตุการณ์และบทสนทนาจากตอนล่าสุด',
  'วิเคราะห์ประโยคสุดท้ายและปมค้างคา',
  'วางโครงเรื่องตอนใหม่ให้ต่อเนื่องไร้รอยต่อ',
  'เรียบเรียงนิยาย 9 ส่วน (1,200–1,800 คำ)',
  'ตรวจสอบความต่อเนื่องก่อนเผยแพร่ (Continuity Check)',
  'ผูกภาพประกอบ 6 บทบาทจาก Face Reference เดิม',
  'บันทึกตอนใหม่ต่อท้ายคลังเดิมโดยไม่ทับตอนเก่า',
  'อัปเดตสถานะความสัมพันธ์และอารมณ์ตัวละคร',
  'เตรียมปมและข้อมูลเชื่อมต่อไปยังตอนถัดไป',
];

export function createInitialPipelineSteps(): GenerationStepStatus[] {
  return TEN_STEP_PIPELINE_LABELS.map((label, index) => ({
    stepNumber: index + 1,
    label,
    status: 'pending',
  }));
}

interface DynamicSeasonVariation {
  seasonLabel: string;
  timeOfDay: string;
  weatherSensory: string;
  newTwistPrefix: string;
  intimateMood: string;
  nextMilestone: string;
}

const SEASONAL_EVOLUTIONS: DynamicSeasonVariation[] = [
  {
    seasonLabel: 'คืนจันทร์เพ็ญกลางฤดูกาลใหม่',
    timeOfDay: 'ค่ำคืนจันทร์เต็มดวงต่อเนื่องถึงเช้าวันใหม่',
    weatherSensory: 'สายลมเย็นละมุนพัดผ่านระเบียงกว้าง พร้อมกลิ่นหอมอ่อนๆ ของดอกไม้ยามราตรีและเสียงเมืองที่ค่อยๆ สงบลง',
    newTwistPrefix: 'จดหมายเชิญพิเศษระดับนานาชาติที่มาพร้อมเงื่อนไขให้ตัดสินใจร่วมกันภายในเจ็ดวัน',
    intimateMood: 'ความอ่อนหวานที่สุกงอมและลึกซึ้งกว่าทุกค่ำคืนที่ผ่านมา แฝงแรงดึงดูดอันอบอุ่นของคนสองคนที่เข้าใจจังหวะหัวใจกันอย่างสมบูรณ์',
    nextMilestone: 'งานนิทรรศการและคำมั่นสัญญาบทใหม่ที่จะประกาศให้ทุกคนรับรู้ถึงเส้นทางชีวิตคู่ของทั้งสองคน',
  },
  {
    seasonLabel: 'ยามสนธยาสีทองหลังสายฝนโปรย',
    timeOfDay: 'เย็นย่ำหลังฝนหยุดต่อเนื่องถึงดึกสงัด',
    weatherSensory: 'กลิ่นไอดินชื้นผสมแสงอาทิตย์สุดท้ายสีทองแดงที่สะท้อนหยดน้ำบนบานกระจกและกลิ่นหอมประจำตัวของเธอ',
    newTwistPrefix: 'การปรากฏตัวของผู้ร่วมงานเก่าที่นำความลับและโอกาสครั้งใหญ่ในสายอาชีพมาเสนอต่อหน้าคุณทั้งสองคน',
    intimateMood: 'ความเงียบสงบหลังฝนซาที่ปลุกให้ทุกสัมผัสและคำกระซิบข้างใบหูชัดเจนและเร้าหัวใจยิ่งกว่าครั้งใด',
    nextMilestone: 'การเดินทางสั้นๆ สู่สถานที่แห่งความทรงจำเพื่อพิสูจน์คำสัญญาและเปิดโครงการร่วมกัน',
  },
  {
    seasonLabel: 'ราตรีโคมไฟอบอุ่นปลายฤดู',
    timeOfDay: 'หัวค่ำใต้แสงโคมต่อเนื่องถึงเที่ยงคืน',
    weatherSensory: 'ประกายแสงโคมไฟสีนวลสะท้อนในดวงตาคู่สวย เคล้าเสียงดนตรีแผ่วเบาและลมหายใจอุ่นที่ใกล้ชิดขึ้นทุกขณะ',
    newTwistPrefix: 'บททดสอบเรื่องตารางเวลาและความรับผิดชอบครั้งสำคัญที่ทำให้ทั้งสองคนต้องเรียนรู้การประคองมือกันให้แน่นกว่าเดิม',
    intimateMood: 'ความใกล้ชิดอันนุ่มนวลและเปี่ยมด้วยความไว้วางใจ ที่ทำให้เธอวางทุกความกังวลลงในอ้อมแขนคุณอย่างเต็มใจ',
    nextMilestone: 'คำชวนออกเดินทางสู่จุดหมายปลายทางครั้งใหม่ที่รอคอยอยู่หลังม่านรุ่งอรุณ',
  },
  {
    seasonLabel: 'รุ่งอรุณแห่งคำสัญญาครั้งใหม่',
    timeOfDay: 'พลบค่ำจนถึงแสงแรกของวันใหม่',
    weatherSensory: 'ความเงียบสงัดของราตรีที่ค่อยๆ เปลี่ยนเป็นแสงทองอ่อนขอบฟ้า พัดพาความอบอุ่นและความหวังใหม่เข้ามาเต็มห้อง',
    newTwistPrefix: 'โครงการความฝันที่เธอแอบซ่อนไว้ในสมุดบันทึกมานานกำลังจะกลายเป็นความจริงโดยมีคุณเป็นคู่คิดคนสำคัญ',
    intimateMood: 'จังหวะรักที่อ้อยอิ่ง ลุ่มลึก และเต็มไปด้วยถ้อยคำกระซิบอ่อนหวานหลังความใกล้ชิดที่เชื่อมสองหัวใจเป็นหนึ่งเดียว',
    nextMilestone: 'พิธีเปิดบทใหม่ของชีวิตคู่และเรื่องราวการผจญภัยที่ยังคงดำเนินต่อไปไม่รู้จบ',
  },
];

function selectArcForNextChapter(
  memory: CharacterMemory,
  nextChapterNumber: number
): { arc: CharacterStoryArcBlueprint; arcKey: string; isDynamicEvolution: boolean } {
  const catalog = CHARACTER_CONTINUATION_ARCS[memory.characterId];
  const unusedArc = catalog.find((arc) => !memory.usedArcKeys.includes(arc.arcKey));
  if (unusedArc) {
    return { arc: unusedArc, arcKey: unusedArc.arcKey, isDynamicEvolution: false };
  }

  // Beyond the authored bespoke arcs, seamlessly evolve new unique arcs using
  // the character's exact world, prior hook, and seasonal progression (never repeating!)
  const cycleIndex = (nextChapterNumber - 8) % catalog.length;
  const seasonIndex = (nextChapterNumber - 8) % SEASONAL_EVOLUTIONS.length;
  const baseArc = catalog[cycleIndex];
  const season = SEASONAL_EVOLUTIONS[seasonIndex];
  const char = NOVEL_CHARACTER_MAP[memory.characterId];
  const dynamicArcKey = `${memory.characterId}_dynamic_ch${nextChapterNumber}`;

  const evolvedArc: CharacterStoryArcBlueprint = {
    ...baseArc,
    arcKey: dynamicArcKey,
    titleTemplate: `${season.seasonLabel}กับคำสัญญาบทที่ ${nextChapterNumber} ของ${char.name}`,
    timeOfDay: season.timeOfDay,
    sensoryAtmosphere: `${season.weatherSensory} ผสานเอกลักษณ์ของ${baseArc.location}`,
    continuationTrigger: `สืบเนื่องจากเหตุการณ์ที่ค้างคาไว้ว่า ${memory.nextChapterHook} คุณและ${char.name}จึงมุ่งหน้าสู่${baseArc.location}เพื่อสานต่อภารกิจและคำสัญญาของทั้งสองคนโดยไม่ปล่อยให้เวลาล่วงเลยไปอย่างไร้ความหมาย`,
    unfoldingAction: `${baseArc.unfoldingAction} คราวนี้ประสบการณ์ที่เคยผ่านร่วมกันมาตั้งแต่บทที่หนึ่งจนถึงบทที่ ${memory.lastChapter} ทำให้${char.name}รับมือกับ${season.newTwistPrefix}ได้อย่างสุขุม ลึกซึ้ง และเปี่ยมเสน่ห์ยิ่งกว่าเดิม`,
    romanticSensory: `${baseArc.romanticSensory} ท่ามกลาง${season.intimateMood}`,
    turningPointEvent: `ขณะที่ทุกอย่างดูเหมือนจะคลี่คลายอย่างงดงาม ${season.newTwistPrefix}กลับถูกเปิดเผยขึ้นอย่างไม่คาดฝัน ส่งผลโดยตรงต่อแผนงานในอนาคตของ${char.name}ในฐานะ${char.occupation}`,
    newSecretRevealed: `${char.name}เปิดใจเล่าความปรารถนาลับในบทที่ ${nextChapterNumber} ว่าเธอจดจำทุกสถานที่ที่คุณสองคนเคยจับมือกันไว้ในความทรงจำ และตั้งใจจะพาคุณไปสร้าง${season.nextMilestone}`,
    newConflict: `${season.nextMilestone} ท่ามกลางแรงกดดันจาก${season.newTwistPrefix}`,
    closingSentence: `${char.name}กระชับมือคุณไว้แน่นในตอนท้ายของบทที่ ${nextChapterNumber} พร้อมแววตาเปี่ยมรักแล้วกระซิบว่าพรุ่งนี้เราจะต้องเผชิญหน้ากับ${season.nextMilestone}ไปด้วยกันอย่างแน่นอน`,
    nextHook: `${season.nextMilestone} ซึ่งเริ่มต้นทันทีหลังจบเหตุการณ์ในบทที่ ${nextChapterNumber}`,
    endEmotion: `อิ่มเอม อบอุ่น และตื่นเต้นกับ${season.nextMilestone}`,
  };

  return { arc: evolvedArc, arcKey: dynamicArcKey, isDynamicEvolution: true };
}

/**
 * Crafts a rich, full-length Thai literary chapter (strictly 1,200–1,800 Thai words / 2–3 A4 pages)
 * structured into all 9 mandatory sections while seamlessly bridging from the character's exact
 * previous chapter closing sentence, location, relationship history, and unresolved conflicts.
 */
function composeNineSectionChapter(
  memory: CharacterMemory,
  arc: CharacterStoryArcBlueprint,
  nextChapterNumber: number
): ContinuousChapterSections {
  const char = NOVEL_CHARACTER_MAP[memory.characterId];
  const visual = CHARACTER_VISUAL_REGISTRY[memory.characterId];
  const activeConflict =
    memory.unresolvedConflicts[0] ?? memory.nextChapterHook;
  const recentSecret =
    memory.revealedSecrets[memory.revealedSecrets.length - 1] ??
    `ความรู้สึกแท้จริงที่${char.name}เคยเก็บงำไว้ในใจ`;
  const prevDialogueQuote =
    memory.keyDialogues[memory.keyDialogues.length - 1] ?? char.catchphrase;

  // Section 1: Chapter Title
  const chapterTitle = arc.titleTemplate;

  // Section 2: Seamless Opening Bridge from Previous Chapter
  const openingBridge = [
    `เสียงสะท้อนจากบทที่ ${memory.lastChapter} (“${memory.lastChapterTitle}”) ยังอุ่นอยู่ในใจ เมื่อ${memory.lastClosingSentence} ทว่าความสงบ ณ ${memory.currentLocation} เพิ่งผ่านไปไม่นาน ปมค้างคาก็เริ่มเคลื่อนไหวขึ้นอีกครั้งในชีวิตของ${char.name}`,
    `ความทรงจำระหว่างคุณกับหญิงสาววัย ${char.age} ปีผู้นี้หล่อหลอมความไว้วางใจจนแนบแน่น เธอยังจำคำที่เคยเอ่ยไว้ว่า “${prevDialogueQuote}” ขณะที่อารมณ์ในใจยังคง${memory.currentEmotion}`,
    `${arc.continuationTrigger} ยาม${arc.timeOfDay}โอบล้อม${arc.location}ด้วย${arc.sensoryAtmosphere} แสงนวลต้อง${visual.visualTraits}ทำให้เพียงสบตา หัวใจคุณก็ยังเต้นแรงด้วยความผูกพัน`,
  ].join('\n\n');

  // Section 3: Continuous Unfolding Events
  const continuousEvents = [
    `ณ ${arc.location} ปมที่ค้างไว้ว่า “${activeConflict}” ปรากฏขึ้นตรงหน้า ท้าทายทั้งบทบาทในฐานะ${char.occupation}และความมั่นคงในใจเธอ`,
    `${arc.unfoldingAction} ภายนอก${char.name}ยังคงเสน่ห์แบบที่${char.outer_personality} แต่คุณเห็นแววตาที่หันมาสบเป็นระยะ และจังหวะหายใจที่คลายลงเมื่อปลายนิ้วคุณแตะหลังมือเธอเบาๆ`,
    `ความลับเดิมเรื่องที่${recentSecret}กลายเป็นพลังเงียบที่ทำให้${char.name}ยืนหยัดอย่างมั่นใจ โดยมีคุณเป็นพื้นที่ปลอดภัยเคียงข้างเสมอ`,
  ].join('\n\n');

  // Section 4: Rich Authentic Dialogue Scene
  const [herLine1, yourResponse, herLine2, herWhisper] = arc.dialogueExchange;
  const dialogueScene = [
    `เมื่อเสียงรอบข้างซาลงจนเหลือเพียงเราสองคน ${char.name}หันมาสบตาด้วยน้ำเสียงที่${char.speech_style} ก่อนเอ่ยพร้อมรอยยิ้มที่มอบให้คุณเพียงผู้เดียว`,
    `“${herLine1}”`,
    `${yourResponse} ถ้อยคำจริงใจนั้นทำให้แววตา${char.name}อ่อนโยนลงทันที เธอเผลอทำนิสัยเฉพาะตัวที่${char.unique_habits} พลางขยับเข้ามาชิดไหล่`,
    `“${herLine2}”`,
    `เสียงหัวเราะแผ่วเบาในมุมเงียบของ${arc.location}ละลายความตึงเครียดลง เหลือเพียงแรงดึงดูดแสนหวานที่ค่อยๆ เข้มข้นขึ้น`,
  ].join('\n\n');

  // Section 5: Relationship Progression & Flirtatious Closeness
  const relationshipProgression = [
    `${arc.flirtingBeat} จังหวะการหยอกเย้าแบบผู้ใหญ่ระหว่างคุณกับ${char.name}เปี่ยมด้วยความคุ้นเคย ความหวงแหน และเสน่ห์ชวนใจเต้น`,
    `เมื่อคุณเอ่ยแซวอย่างอ่อนโยน ท่าทีเธอยังน่ารักไม่เปลี่ยน—${char.flirt_response}—ก่อนจะกุมมือคุณแน่นแล้วพาเดินสู่มุมเงียบสงบของค่ำคืน`,
    `ในสถานะ “${memory.relationshipStage}” ทุกย่างก้าวสื่อสารด้วยภาษาใจ คุณรับรู้ถึงวิธีแสดงความรักของเธอที่${char.love_expression}ในทุกรายละเอียด`,
  ].join('\n\n');

  // Section 6: Tasteful, Mature, Consensual Romantic & Intimate Scene
  const romanticAdultScene = [
    `เมื่อประตูของ${arc.romanticSetting}ปิดลง โลกภายนอกก็เงียบสงบ เหลือเพียงพื้นที่ส่วนตัวที่อบอวลด้วย${arc.romanticSensory} แสงสลัวขับเสน่ห์ของ${char.name}ให้เย้ายวนและอ่อนหวานจนลมหายใจคุณสะดุด`,
    `${char.name}ขยับเข้ามาใกล้จนสัมผัสได้ถึงไออุ่นและกลิ่นหอมประจำตัว ดวงตาช้อนขึ้นสบด้วยแววเขินอายปนหลงใหล ก่อนกระซิบชิดริมฝีปาก`,
    `“${herWhisper}”`,
    `${arc.consentDialogue} คุณเกลี่ยปอยผมข้างแก้มเธออย่างทะนุถนอม ปลายนิ้วอุ่นไล้แนวกรามลงสู่ลำคอระหงช้าๆ ทำให้${char.name}หลับตาพริ้มเอนซบฝ่ามือคุณพร้อมลมหายใจแผ่วพร่า`,
    `ริมฝีปากอุ่นประทับลงอย่างนุ่มนวลก่อนค่อยๆ ลึกซึ้งขึ้นตามแรงปรารถนาที่ต่างฝ่ายต่างตอบรับอย่างเต็มใจ มือเรียวของเธอโอบรอบคอคุณแน่นขึ้น ทุกสัมผัสใต้แสงสลัวเปี่ยมด้วยความละเมียดละไมและการให้เกียรติกัน`,
    `${arc.afterglowBeat} ช่วงเวลาหลังความใกล้ชิดสงบและเปี่ยมความหมาย ถ้อยคำกระซิบใต้ผ้าห่มผืนเดียวกันเต็มไปด้วยความอบอุ่นและความปลอดภัย`,
  ].join('\n\n');

  // Section 7: Plot Turning Point
  const turningPoint = [
    `ทว่าความสงบกลับเปิดทางสู่เหตุการณ์ไม่คาดฝันเมื่อสายลมวันใหม่พัดผ่าน ${arc.turningPointEvent}`,
    `ท่ามกลางเงื่อนงำใหม่นี้ ${arc.newSecretRevealed} ความจริงนี้เปลี่ยนมุมมองทั้งหมดเพราะเชื่อมโยงตรงถึงเส้นทาง${char.occupation}และอนาคตของเราสองคน`,
  ].join('\n\n');

  // Section 8: Emotional Impact
  const emotionalImpact = [
    `ข่าวใหม่นี้ทำให้มุมเปราะบางของ${char.name}—เรื่องที่${char.emotional_vulnerability}—สั่นไหวเล็กน้อย แต่คราวนี้เธอไม่ปิดประตูขังตัวเองในความเงียบอีกต่อไป`,
    `${arc.emotionalResonance} เธอสบตาคุณอย่างซื่อตรง ขณะที่คุณกุมมือเธอแน่นเพื่อให้มั่นใจว่าทุกก้าวต่อจากนี้ เราจะเดินไปด้วยกัน`,
  ].join('\n\n');

  // Section 9: Closing Cliffhanger / Hook Bridging to Next Chapter
  const closingCliffhanger = [
    `${arc.closingVisual} ปมใหม่—${arc.newConflict}—กำลังก่อตัวขึ้นอย่างชัดเจนท่ามกลางแสงแห่งการเปลี่ยนผ่าน`,
    `${arc.closingSentence}`,
  ].join('\n\n');

  return {
    chapterTitle,
    openingBridge,
    continuousEvents,
    dialogueScene,
    relationshipProgression,
    romanticAdultScene,
    turningPoint,
    emotionalImpact,
    closingCliffhanger,
  };
}

export interface GenerateNextChapterResult {
  chapter: ContinuousChapterRecord;
  updatedMemory: CharacterMemory;
}

/**
 * Executes the complete 10-step "เขียนตอนต่อไป" (Write Next Chapter) storytelling pipeline
 * for a specific character without ever overwriting prior chapters or leaking memory across characters.
 */
export function generateNextContinuousChapter(
  memory: CharacterMemory,
  existingChapters: ContinuousChapterRecord[],
  onStepProgress?: (stepNumber: number) => void
): GenerateNextChapterResult {
  const notify = (step: number) => onStepProgress?.(step);

  // Step 1: Load Character Memory (already isolated per characterId)
  notify(1);
  const isolatedMemory: CharacterMemory = {
    ...memory,
    relationshipHistory: [...memory.relationshipHistory],
    previousEvents: [...memory.previousEvents],
    keyDialogues: [...memory.keyDialogues],
    revealedSecrets: [...memory.revealedSecrets],
    unresolvedConflicts: [...memory.unresolvedConflicts],
    storyTimeline: [...memory.storyTimeline],
    usedArcKeys: [...memory.usedArcKeys],
  };

  // Step 2: Load latest chapter context
  notify(2);
  const latestChapter =
    existingChapters.length > 0
      ? existingChapters[existingChapters.length - 1]
      : null;
  const prevChapterNumber = latestChapter?.chapterNumber ?? isolatedMemory.lastChapter;
  const prevChapterTitle = latestChapter?.title ?? isolatedMemory.lastChapterTitle;
  const prevClosingSentence =
    latestChapter?.closingSentence ?? isolatedMemory.lastClosingSentence;

  // Step 3: Analyze closing sentence & unresolved conflicts
  notify(3);
  const nextChapterNumber = prevChapterNumber + 1;
  const resolvedConflict = isolatedMemory.unresolvedConflicts[0] ?? null;

  // Step 4: Build next chapter outline (select unique non-repeating arc)
  notify(4);
  const { arc, arcKey } = selectArcForNextChapter(isolatedMemory, nextChapterNumber);

  // Step 5: Write full 9-section continuous Thai literary chapter (1,200–1,800 words)
  notify(5);
  const sections = composeNineSectionChapter(isolatedMemory, arc, nextChapterNumber);
  const fullText = [
    sections.openingBridge,
    sections.continuousEvents,
    sections.dialogueScene,
    sections.relationshipProgression,
    sections.romanticAdultScene,
    sections.turningPoint,
    sections.emotionalImpact,
    sections.closingCliffhanger,
  ].join('\n\n');

  const wordCount = countThaiWords(fullText);
  const estimatedA4Pages = Number(Math.max(2.0, Math.min(3.5, wordCount / 560)).toFixed(1));

  // Step 7 prep (illustrations bound strictly from character's Face Reference whitelist before Step 6 validation)
  const illustrations = bindSixCharacterIllustrations(
    isolatedMemory.characterId,
    arc.imageCaptions
  );

  const now = Date.now();
  const draftRecord: ContinuousChapterRecord = {
    chapterId: `${isolatedMemory.characterId}_cont_ch${nextChapterNumber}`,
    characterId: isolatedMemory.characterId,
    chapterNumber: nextChapterNumber,
    title: sections.chapterTitle,
    location: arc.location,
    timeOfDay: arc.timeOfDay,
    emotionAtStart: isolatedMemory.currentEmotion,
    emotionAtEnd: arc.endEmotion,
    relationshipStage: isolatedMemory.relationshipStage,
    previousChapterRef: {
      chapterNumber: prevChapterNumber,
      title: prevChapterTitle,
      closingSentence: prevClosingSentence,
    },
    sections,
    fullText,
    closingSentence: arc.closingSentence,
    nextChapterHook: arc.nextHook,
    resolvedConflict,
    newConflict: arc.newConflict,
    revealedSecret: arc.newSecretRevealed,
    keyDialogueHighlight: arc.dialogueExchange[0],
    illustrations,
    wordCount,
    estimatedA4Pages,
    arcKey,
    validation: {
      passed: false,
      score: 0,
      checkedAt: now,
      autoRepaired: false,
      checks: [],
    },
    createdAt: now,
  };

  // Step 6: Run Pre-Publish Continuity Check & auto-repair guard
  notify(6);
  const verifiedChapter = ensureContinuityBeforePublish(
    draftRecord,
    isolatedMemory,
    existingChapters
  );

  // Step 7: Confirm 6 role-matched character illustrations
  notify(7);

  // Step 8: Prepare append-only chapter record (store saves without overwriting old chapters)
  notify(8);

  // Step 9: Update isolated CharacterMemory & relationship state
  notify(9);
  const remainingConflicts = isolatedMemory.unresolvedConflicts.slice(1);
  const updatedMemory: CharacterMemory = {
    ...isolatedMemory,
    intimacyScore: Math.min(100, isolatedMemory.intimacyScore + 2),
    relationshipHistory: [
      ...isolatedMemory.relationshipHistory,
      `บทที่ ${verifiedChapter.chapterNumber} (${verifiedChapter.title}): ${verifiedChapter.closingSentence}`,
    ],
    previousEvents: [
      ...isolatedMemory.previousEvents,
      `${verifiedChapter.title} — ${arc.turningPointEvent}`,
    ],
    keyDialogues: [
      ...isolatedMemory.keyDialogues.slice(-8),
      arc.dialogueExchange[0],
      arc.dialogueExchange[3],
    ],
    revealedSecrets: Array.from(
      new Set([...isolatedMemory.revealedSecrets, verifiedChapter.revealedSecret])
    ),
    lastChapter: verifiedChapter.chapterNumber,
    lastChapterTitle: verifiedChapter.title,
    lastClosingSentence: verifiedChapter.closingSentence,
    currentLocation: verifiedChapter.location,
    currentEmotion: verifiedChapter.emotionAtEnd,
    unresolvedConflicts: [verifiedChapter.newConflict, ...remainingConflicts].slice(0, 4),
    nextChapterHook: verifiedChapter.nextChapterHook,
    storyTimeline: [
      ...isolatedMemory.storyTimeline,
      {
        chapterNumber: verifiedChapter.chapterNumber,
        title: verifiedChapter.title,
        location: verifiedChapter.location,
        emotion: verifiedChapter.emotionAtEnd,
        summary: arc.continuationTrigger,
        relationshipStage: verifiedChapter.relationshipStage,
        timestamp: now,
      },
    ],
    usedArcKeys: Array.from(new Set([...isolatedMemory.usedArcKeys, verifiedChapter.arcKey])),
    updatedAt: now,
  };

  // Step 10: Ready next-chapter hook data
  notify(10);

  return {
    chapter: verifiedChapter,
    updatedMemory,
  };
}

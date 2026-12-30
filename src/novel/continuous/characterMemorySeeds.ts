import type { CharacterId } from '../../types/game';
import { INITIAL_NOVEL_CHARACTERS } from '../characterProfiles';
import { ALL_70_BLUEPRINTS } from '../storySeedBuilder';
import { CHARACTER_VISUAL_REGISTRY } from './illustrationRegistry';
import type { CharacterMemory, StoryTimelineEvent } from './types';

interface InitialPostArcSeed {
  currentEmotion: string;
  revealedSecrets: string[];
  unresolvedConflicts: string[];
  nextChapterHook: string;
}

/**
 * Post-Chapter-7 narrative handoff seeds derived directly from each character's
 * existing Chapters 1–7 without altering any prior biography or relationship fact.
 */
const INITIAL_POST_CH7_SEEDS: Record<CharacterId, InitialPostArcSeed> = {
  sakura: {
    currentEmotion: 'อบอุ่นเปี่ยมสุข แต่แอบตื่นเต้นกับบทบาทใหม่ในฐานะเจ้าของเรือนชาศิลปะเต็มตัว',
    revealedSecrets: [
      'ซากุระเคยกลัวว่าหากหยุดยิ้มและเผยความเหนื่อยล้า ผู้คนจะเดินจากไปเหมือนฤดูใบไม้ผลิ',
      'เธอแอบเก็บกลีบกระดาษพับและถ้วยชาคู่ใบแรกจากตรอกฮิกาชิยามะไว้เป็นของล้ำค่าที่สุด',
    ],
    unresolvedConflicts: [
      'การ์ดเชิญงานกาล่าศิลปะการจัดดอกไม้ระดับประเทศที่เกียวโตระบุชื่อผู้ร่วมจัดงานปริศนาจากตระกูลเก่าที่เคยคิดขายที่ดินเรือนชา',
    ],
    nextChapterHook:
      'ซองจดหมายประทับครั่งสีแดงทองถูกส่งมาวางบนระเบียงไม้ศาลเจ้าพร้อมคำเชิญงานราตรีริมสระที่กำลังจะทดสอบอนาคตของเรือนชาซากุระอีกครั้ง',
  },
  mizuki: {
    currentEmotion: 'สงบงาม ลุ่มลึก และกล้าเปิดหัวใจอย่างเต็มที่โดยไม่สวมหน้ากากน้ำแข็งอีกต่อไป',
    revealedSecrets: [
      'มิซึกิเคยถูกอดีตคู่หมั้นทรยศความเชื่อใจจนสร้างกำแพงความเยือกเย็นรอบหัวใจมาหลายปี',
      'เธอถอดแหวนเงินแห่งความระแวงออกและสวมแหวนลายคลื่นแสงจันทร์ที่คุณสวมให้แทน',
    ],
    unresolvedConflicts: [
      'นิทรรศการอิสระชุดใหม่ได้รับเชิญไปเปิดแสดงพิเศษบนเวทีวารีแห่งเทศกาลใหญ่ แต่ผู้สนับสนุนรายเก่ากลับแอบยื่นข้อเสนอท้าทายด้านลิขสิทธิ์การออกแบบแสง',
    ],
    nextChapterHook:
      'เสียงแจ้งเตือนจากผู้จัดงานเทศกาลแสงวารีดังขึ้นกลางอุโมงค์กระจก พร้อมบัตรเชิญเวทีใหญ่และเงาปริศนาจากคณะกรรมการเก่าที่รอเธออยู่',
  },
  akari: {
    currentEmotion: 'เร่าร้อน เปี่ยมพลังฝัน และอุ่นใจที่มีคุณยืนอยู่แถวหน้าเสมอ',
    revealedSecrets: [
      'อาการิเคยกลัวจับใจว่าหากบาดเจ็บจนเต้นไม่ได้อีก จะสูญเสียทั้งเวทีและความรักของคุณไปพร้อมกัน',
      'เธอเก็บผ้าประคบและคำสัญญาคืนห้องซ้อมไว้เป็นแรงผลักดันในการหวนคืนเวทีอย่างสมดุล',
    ],
    unresolvedConflicts: [
      'ผู้จัดงาน Fire Racing Festival ยื่นข้อเสนอให้เธอขึ้นนำโชว์ไฟระดับประเทศคู่กับทีมออกแบบเวทีหน้าใหม่ที่ตั้งใจท้าชิงตำแหน่งนักแสดงหลักของเธอ',
    ],
    nextChapterHook:
      'เสียงเครื่องยนต์และแสงโคมเทศกาลไฟแห่งฤดูกาลใหม่กำลังเรียกร้องให้เธอก้าวขึ้นสู่เวทีที่ใหญ่กว่าเดิม พร้อมคำท้าที่ทำให้สายตาของอาการิลุกโชนขึ้นทันที',
  },
  reina: {
    currentEmotion: 'มั่นใจ เย้ายวน อิ่มเอมในอิสรภาพ และเปี่ยมความรักลึกซึ้งต่อคุณ',
    revealedSecrets: [
      'เรนะเคยถูกตระกูลเดิมปฏิเสธจนไม่เชื่อว่าจะมีใครรักเธอโดยไม่หวังผลประโยชน์ตลอดสิบปี',
      'เธอตั้งชื่อค็อกเทลซิกเนเจอร์สูตรไร้รสขมตามเรื่องราวความรักของคุณสองคนและวางแหวนคู่ไว้เคียงกัน',
    ],
    unresolvedConflicts: [
      'งานกาล่าสังคมชั้นสูงเชิญเลานจ์กุหลาบกำมะหยี่ไปจัดป๊อปอัปบาร์บนเรือยอชต์และโรงแรมหรู แต่ทายาทคู่แข่งทางธุรกิจกำลังวางหมากแอบซื้อหุ้นตึกเลานจ์กินซ่าอย่างลับๆ',
    ],
    nextChapterHook:
      'ซองเชิญสีดำขลิบทองของงานกาล่าหรูมาถึงหน้าเคาน์เตอร์บาร์ พร้อมชื่อของผู้ที่กำลังแอบเจรจาซื้อสัญญาเช่าตึกเลานจ์กุหลาบกำมะหยี่',
  },
  kaori: {
    currentEmotion: 'ละมุนชวนฝัน อบอุ่นปลอดภัย และเปี่ยมแรงบันดาลใจหลังประสาทรับกลิ่นหวนคืน',
    revealedSecrets: [
      'คาโอริเคยสูญเสียการรับกลิ่นจากความเครียดจนหวาดกลัวว่าความพิเศษของตัวเองจะหายไปตลอดกาล',
      'เธอปรุงน้ำหอมสูตรนิรันดร์ที่มีกลิ่นวิสทีเรีย ไม้สน และไออุ่นของคุณไว้เป็นความทรงจำร่วมกัน',
    ],
    unresolvedConflicts: [
      'หอศิลป์น้ำหอมนานาชาติเชิญเธอไปเปิดตัวกลิ่นสูตรลับในงานราตรีจันทร์เพ็ญ แต่มีนักสะสมลึกลับเสนอราคาสูงลิ่วเพื่อขอซื้อลิขสิทธิ์กลิ่นที่เป็นความลับของคุณสองคน',
    ],
    nextChapterHook:
      'จดหมายหอมกลิ่นกฤษณาจากงานราตรีจันทร์เพ็ญขอให้คาโอริเปิดตัวสูตรน้ำหอมที่เธอตั้งใจเก็บไว้ให้คุณเพียงคนเดียว',
  },
  yuki: {
    currentEmotion: 'สงบเยือกเย็นแต่เปี่ยมความอบอุ่นอ่อนหวานที่ไม่เคยรู้จักมาก่อน',
    revealedSecrets: [
      'ยูกิเคยแบกรับคำวิจารณ์และเสียงปรบมืออันโดดเดี่ยวจนกลัวว่าความรักจะทำให้ฝีมือไวโอลินสั่นคลอน',
      'บทเพลงเหมันต์ที่เธอแต่งขึ้นใหม่ในชื่อของคุณกลายเป็นชัยชนะที่อบอุ่นที่สุดในชีวิตศิลปินของเธอ',
    ],
    unresolvedConflicts: [
      'วงซิมโฟนีระดับโลกจากยุโรปส่งคำเชิญทัวร์ฤดูหนาวระยะยาวและขอให้เธอบันทึกอัลบั้มเดี่ยวพร้อมเงื่อนไขที่อาจทำให้เธอต้องตัดสินใจครั้งใหญ่เรื่องเวลาและชีวิตคู่',
    ],
    nextChapterHook:
      'หิมะแรกของฤดูกาลใหม่โปรยลงบนซองเชิญจากวาทยกรระดับตำนานนอกประตูหอคอนเสิร์ตซัปโปโร เปิดฉากบททดสอบใหม่ของหัวใจและเสียงไวโอลิน',
  },
  mirai: {
    currentEmotion: 'สดใส ขี้เล่น มั่นใจในตัวตนจริงหลังผ่านพายุข่าวลือออนไลน์มาด้วยกัน',
    revealedSecrets: [
      'มิไรเคยกลัวความเงียบหลังปิดหน้าจอโฮโลแกรมและกลัวว่าข่าวลือออนไลน์จะทำลายชีวิตสงบสุขของคุณ',
      'เธอแต่งเพลงรักลับๆ ด้วยเสียงจริงไร้ฟิลเตอร์ไว้ให้คุณเป็นผู้ฟังเพียงคนเดียวในโลก',
    ],
    unresolvedConflicts: [
      'ค่ายเทคโนโลยีโฮโลแกรมระดับโลกชวนเธอเปิดตัวเวที PR Promo Showcase แห่งอนาคต แต่กลับมีสัญญาที่แอบใส่เงื่อนไขควบคุมภาพลักษณ์และห้ามเปิดเผยคนรู้ใจต่อสื่อ',
    ],
    nextChapterHook:
      'หน้าจอแท็บเล็ตโฮโลแกรมข้างเวทีโอไดบะสว่างวาบขึ้นด้วยข้อเสนอโชว์เคสระดับโลกที่มาพร้อมเงื่อนไขลับที่มิไรต้องตัดสินใจร่วมกับคุณ',
  },
  hinata: {
    currentEmotion: 'เปี่ยมรัศมีอบอุ่น ผ่อนคลาย และซาบซึ้งกับการมีบ้านแห่งความฝันร่วมกับคุณ',
    revealedSecrets: [
      'ฮินาตะเคยชินกับการเสียสละและแบกรับปัญหาไว้คนเดียวเพราะกลัวจะเป็นภาระของคนรัก',
      'บ้านเรือนกระจกริมอ่าวคามาคุระคือพื้นที่ที่เธอออกแบบทุกลำแสงไว้เพื่อตื่นขึ้นมาพบหน้าคุณทุกเช้า',
    ],
    unresolvedConflicts: [
      'เทศกาลสถาปัตยกรรมแสงและโคมซากุระเชิญเธอออกแบบศาลาแสงริมน้ำชิ้นเอก แต่กลุ่มนายทุนอสังหาริมทรัพย์พยายามปรับแบบเพื่อตัดพื้นที่สวนธรรมชาติริมอ่าวทิ้ง',
    ],
    nextChapterHook:
      'แบบแปลนศาลาแสงริมน้ำฉบับแก้ไขถูกส่งมาวางข้างแก้วชาร้อนบนระเบียงไม้ซีดาร์ พร้อมคำเชิญเจรจารอบค่ำที่เธอจะไม่ยอมยืนสู้เพียงลำพังอีกต่อไป',
  },
  sora: {
    currentEmotion: 'สดใส อิสระ เคลิบเคลิ้มในรักแท้ และไร้ความกลัวการจากลาอีกต่อไป',
    revealedSecrets: [
      'โซระเคยซ่อนความเหงาไว้ใต้รอยยิ้มเพราะชินกับการเฝ้ามองนักท่องเที่ยวบินจากเกาะไปเมื่อหมดฤดูร้อน',
      'สร้อยข้อมือไข่มุกคู่และการตัดสินใจอยู่เคียงข้างของคุณเปลี่ยนฝันฤดูร้อนให้กลายเป็นบ้านตลอดไป',
    ],
    unresolvedConflicts: [
      'กลุ่มรีสอร์ตหรูระดับนานาชาติส่งตัวแทนมาขอร่วมทุนขยายบังกะโลกลางน้ำรอบลากูนไข่มุก พร้อมเงื่อนไขที่อาจกระทบแนวปะการังและหาดแพลงก์ตอนเรืองแสงที่เธอหวงแหน',
    ],
    nextChapterHook:
      'แสงจันทร์สะท้อนบัตรเชิญจากเลานจ์ริมทะเลฝั่งตะวันตกที่นัดเจรจาอนาคตของลากูนไข่มุกในค่ำคืนพรุ่งนี้',
  },
  ayame: {
    currentEmotion: 'สง่างาม ทรงพลัง แต่แสนอ่อนหวานและไว้วางใจคุณในฐานะคู่ชีวิตหนึ่งเดียว',
    revealedSecrets: [
      'อายาเมะเคยโดดเดี่ยวบนบัลลังก์เพราะถูกญาติสนิทหักหลังและไม่เคยอนุญาตให้ใครขึ้นห้องส่วนตัวชั้นบนสุดมาก่อน',
      'เธอปลดปิ่นกล้วยไม้ทองคำมอบให้คุณช่วยปักด้วยมือตัวเองเพื่อประกาศการครองคู่อย่างเป็นทางการ',
    ],
    unresolvedConflicts: [
      'ในค่ำคืนเปิดตัวมูลนิธิหอศิลป์ มีจดหมายลับระบุเบาะแสภาพเขียนชิ้นสำคัญของมารดาผู้ล่วงลับที่ถูกซ่อนอยู่ในงานเลี้ยงประมูลริมน้ำของคู่แข่งเก่า',
    ],
    nextChapterHook:
      'ซองเอกสารโบราณประทับตรากล้วยไม้สีทองถูกวางไว้บนโต๊ะศาลาชมจันทร์ เผยเบาะแสสมบัติชิ้นสุดท้ายของมารดาอายาเมะที่หายสาบสูญไปนานนับสิบปี',
  },
};

export function buildInitialCharacterMemories(): Record<CharacterId, CharacterMemory> {
  const now = Date.now();
  const memories = {} as Record<CharacterId, CharacterMemory>;

  for (const profile of INITIAL_NOVEL_CHARACTERS) {
    const charId = profile.character_id;
    const visual = CHARACTER_VISUAL_REGISTRY[charId];
    const seed = INITIAL_POST_CH7_SEEDS[charId];

    const charBlueprints = ALL_70_BLUEPRINTS.filter((bp) => bp.character_id === charId).sort(
      (a, b) => a.article_number - b.article_number
    );

    const lastBp = charBlueprints[charBlueprints.length - 1];

    const storyTimeline: StoryTimelineEvent[] = charBlueprints.map((bp, idx) => ({
      chapterNumber: bp.article_number,
      title: bp.title,
      location: bp.location,
      emotion:
        bp.article_number === 1
          ? 'แรกพบประทับใจ'
          : bp.article_number === 2
            ? 'เริ่มเปิดใจและไว้วางใจ'
            : bp.article_number === 3
              ? 'หวั่นไหวและหยอกเย้าใกล้ชิด'
              : bp.article_number === 4
                ? 'อบอุ่นหวานซึ้ง'
                : bp.article_number === 5
                  ? 'หลงใหลและผูกพันลึกซึ้ง'
                  : bp.article_number === 6
                    ? 'ฝ่าฟันบททดสอบและยืนหยัดเคียงข้าง'
                    : 'อิ่มเอมในคำมั่นสัญญาคู่แท้',
      summary: bp.openingHook,
      relationshipStage:
        bp.article_number <= 1
          ? 'แรกพบสบตา'
          : bp.article_number === 2
            ? 'คนรู้ใจคนใหม่'
            : bp.article_number === 3
              ? 'หวั่นไหวใกล้ชิด'
              : bp.article_number === 4
                ? 'คู่รักแสนหวาน'
                : bp.article_number <= 6
                  ? 'ผูกพันลึกซึ้ง'
                  : 'คู่แท้แห่งหัวใจ',
      timestamp: now - (charBlueprints.length - idx) * 86_400_000,
    }));

    memories[charId] = {
      characterId: charId,
      characterName: profile.name,
      englishName: visual.englishName,
      age: Math.max(20, profile.age),
      faceReference: visual.faceReference,
      personality: `${profile.outer_personality} ภายใน: ${profile.inner_personality}`,
      biography: `${profile.background} อาชีพ: ${profile.occupation} · รูปลักษณ์: ${profile.appearance}`,
      speechStyle: profile.speech_style,
      uniqueHabits: profile.unique_habits,
      emotionalVulnerability: profile.emotional_vulnerability,
      loveExpression: profile.love_expression,
      relationshipHistory: charBlueprints.map(
        (bp) => `บทที่ ${bp.article_number} (${bp.title}): ${bp.endingScene}`
      ),
      relationshipStage: 'คู่แท้แห่งหัวใจ',
      intimacyScore: 92,
      previousEvents: charBlueprints.map((bp) => `${bp.title} — ${bp.turningPoint}`),
      keyDialogues: charBlueprints.flatMap((bp) => [bp.dialogue1, bp.dialogue2]).slice(-6),
      revealedSecrets: [...seed.revealedSecrets],
      lastChapter: lastBp?.article_number ?? 7,
      lastChapterTitle: lastBp?.title ?? 'บทสรุปแห่งหัวใจ',
      lastClosingSentence: lastBp?.endingScene ?? '',
      currentLocation: lastBp?.location ?? profile.occupation,
      currentEmotion: seed.currentEmotion,
      unresolvedConflicts: [...seed.unresolvedConflicts],
      nextChapterHook: seed.nextChapterHook,
      storyTimeline,
      usedArcKeys: [],
      updatedAt: now,
    };
  }

  return memories;
}

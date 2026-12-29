export type NovelCategoryId = 'cool' | 'sweet' | 'spicy';
export type NovelCategoryFilter = 'all' | NovelCategoryId;

export interface NovelArchiveLine {
  id: string;
  category: NovelCategoryId;
  text: string;
  tag: string;
}

export interface NovelCategoryMeta {
  id: NovelCategoryId;
  code: 'A' | 'B' | 'C';
  label: string;
  shortLabel: string;
  accentColor: string;
  borderColor: string;
  bgColor: string;
  description: string;
}

export const NOVEL_CATEGORIES: Record<NovelCategoryId, NovelCategoryMeta> = {
  cool: {
    id: 'cool',
    code: 'A',
    label: 'หมวด A · คำเท่',
    shortLabel: 'คำเท่',
    accentColor: '#22d3ee',
    borderColor: 'rgba(34, 211, 238, 0.42)',
    bgColor: 'rgba(34, 211, 238, 0.12)',
    description: 'ลึกลับ ทรงพลัง นีออนไซเบอร์ ท้าทายโชคชะตา',
  },
  sweet: {
    id: 'sweet',
    code: 'B',
    label: 'หมวด B · คำหวาน',
    shortLabel: 'คำหวาน',
    accentColor: '#f472b6',
    borderColor: 'rgba(244, 114, 182, 0.42)',
    bgColor: 'rgba(244, 114, 182, 0.12)',
    description: 'โรแมนติก นุ่มนวล ชวนฝัน หยอกล้อน่ารัก',
  },
  spicy: {
    id: 'spicy',
    code: 'C',
    label: 'หมวด C · 18+ หยอกล้อ',
    shortLabel: '18+ หยอกล้อ',
    accentColor: '#facc15',
    borderColor: 'rgba(250, 204, 21, 0.42)',
    bgColor: 'rgba(250, 204, 21, 0.12)',
    description: 'หยอกล้อสายผู้ใหญ่ สองแง่สองง่ามชวนเขินแบบมีระดับ',
  },
};

export const NOVEL_CATEGORY_ORDER: NovelCategoryId[] = ['cool', 'sweet', 'spicy'];

/**
 * Structured JSON-ready Novel Archive database (3 distinct categories).
 * Read-only during gameplay: no editing, adding, or deleting UI.
 */
export const NOVEL_ARCHIVE_LINES: readonly NovelArchiveLine[] = [
  // ======================== หมวด A: คำเท่ ========================
  {
    id: 'cool_01',
    category: 'cool',
    tag: 'NEON CYBER',
    text: 'ท่ามกลางแสงนีออนที่ไม่เคยหลับใหล มีเพียงผู้กล้าควบคุมจังหวะเท่านั้นที่สั่งโชคชะตาได้',
  },
  {
    id: 'cool_02',
    category: 'cool',
    tag: 'NEON CYBER',
    text: 'ลูกเหล็กไม่ได้ตกตามความบังเอิญ แต่มันกำลังเดินทางตามแรงอธิษฐานของคนที่กล้ายิง',
  },
  {
    id: 'cool_03',
    category: 'cool',
    tag: 'DESTINY',
    text: 'เสียงกระทบหมุดทุกครั้งคือรหัสลับแห่งชัยชนะ คืนนี้ทั้งตู้ต้องสั่นสะเทือนด้วยชื่อของคุณ',
  },
  {
    id: 'cool_04',
    category: 'cool',
    tag: 'CYBER PULSE',
    text: 'อย่ากลัวเส้นทางที่คดเคี้ยว เพราะกลไกที่ซับซ้อนที่สุดมักซ่อนรางวัลที่ยิ่งใหญ่ที่สุดไว้เสมอ',
  },
  {
    id: 'cool_05',
    category: 'cool',
    tag: 'STARLIGHT',
    text: 'เมื่อพลังงานทั้งห้าเทพธิดาหลอมรวมเป็นหนึ่ง ไม่มีกำแพงใดขวางเส้นทางแจ็คพอตได้',
  },
  {
    id: 'cool_06',
    category: 'cool',
    tag: 'CHALLENGE',
    text: 'ความนิ่งคือคมดาบ ความแม่นคือคำพิพากษา กดยิงต่อไปแล้วปล่อยให้คะแนนเป็นคนพูดแทน',
  },
  {
    id: 'cool_07',
    category: 'cool',
    tag: 'SHADOW',
    text: 'ใต้ท้องฟ้าสีม่วงเข้มแห่งไซเบอร์ มีเพียงสายตาที่เฉียบคมเท่านั้นที่มองเห็นจังหวะทอง',
  },
  {
    id: 'cool_08',
    category: 'cool',
    tag: 'OVERDRIVE',
    text: 'ทุกนัดที่พลาดคือการคำนวณ ทุกนัดที่เข้าเป้าคือศิลปะแห่งการพิชิตตู้กลไก',
  },
  {
    id: 'cool_09',
    category: 'cool',
    tag: 'NEON CYBER',
    text: 'ระบบพร้อม แรงยิงนิ่ง หัวใจเต้นเป็นจังหวะเดียวกันกับไฟนีออน — ถึงเวลาครองบัลลังก์คืนนี้',
  },
  {
    id: 'cool_10',
    category: 'cool',
    tag: 'DESTINY',
    text: 'ผู้เล่นธรรมดารอให้โชคหล่นลงมา แต่ตำนานจะดีดฟลิปเปอร์เปลี่ยนชะตาด้วยมือตัวเอง',
  },
  {
    id: 'cool_11',
    category: 'cool',
    tag: 'MYSTIC',
    text: 'คลื่นพลังงานสีฟ้าและทองกำลังตอบสนองต่อคุณ ก้าวข้ามขีดจำกัดแล้วขึ้นสู่ขั้นถัดไป',
  },
  {
    id: 'cool_12',
    category: 'cool',
    tag: 'CHALLENGE',
    text: 'ประตูฟีเวอร์ไม่ได้เปิดรับทุกคน มันเปิดเฉพาะคนที่กล้ายืนหยัดจนแสงสุดท้ายสว่างขึ้น',
  },

  // ======================== หมวด B: คำหวาน ========================
  {
    id: 'sweet_01',
    category: 'sweet',
    tag: 'ROMANTIC',
    text: 'ต่อให้ไฟนีออนทั้งเมืองจะสว่างแค่ไหน ก็ยังไม่เท่าประกายตาของคุณตอนกำลังตั้งใจเล่นเลยนะ',
  },
  {
    id: 'sweet_02',
    category: 'sweet',
    tag: 'DREAMY',
    text: 'ถ้าลูกเหล็กยังหาทางลงหลุมโบนัสได้ แล้วเมื่อไหร่ใจคุณจะหล่นมาอยู่ในมือฉันบ้างล่ะ',
  },
  {
    id: 'sweet_03',
    category: 'sweet',
    tag: 'GENTLE',
    text: 'ไม่ต้องรีบหรอกนะ ฉันจะอยู่คอยเชียร์ข้างหน้าตู้ตรงนี้ทุกนัด จนกว่าคุณจะยิ้มออกมา',
  },
  {
    id: 'sweet_04',
    category: 'sweet',
    tag: 'PLAYFUL',
    text: 'แต้มในตู้สะสมไว้ปลดล็อกรางวัล ส่วนรอยยิ้มของคุณสะสมไว้ปลดล็อกหัวใจฉันนะ',
  },
  {
    id: 'sweet_05',
    category: 'sweet',
    tag: 'ROMANTIC',
    text: 'คืนนี้ลมอาจจะเย็นไปหน่อย แต่อยู่หน้าตู้กับฉันตรงนี้รับรองว่าอุ่นกว่าที่คิดแน่นอน',
  },
  {
    id: 'sweet_06',
    category: 'sweet',
    tag: 'SWEET',
    text: 'เสียงลูกเหล็กเด้งยังเพราะไม่เท่าเสียงหัวใจฉันที่เต้นแรงทุกครั้งที่คุณหันมามองเลย',
  },
  {
    id: 'sweet_07',
    category: 'sweet',
    tag: 'DREAMY',
    text: 'ขออธิษฐานให้ทุกลูกที่ยิงออกไปพาโชคดีกลับมาหาคุณ ส่วนความห่วงใยฉันส่งให้ฟรีไม่มีหมด',
  },
  {
    id: 'sweet_08',
    category: 'sweet',
    tag: 'PLAYFUL',
    text: 'เก่งจังเลยนะ ยิงแม่นขนาดนี้ระวังเผลอยิงเข้ามาโดนกลางใจฉันแบบไม่รู้ตัวล่ะ',
  },
  {
    id: 'sweet_09',
    category: 'sweet',
    tag: 'GENTLE',
    text: 'พักสายตาสักวินาทีแล้วค่อยยิงต่อก็ได้นะ คนเก่งของฉันไม่จำเป็นต้องรีบแข่งกับเวลาหรอก',
  },
  {
    id: 'sweet_10',
    category: 'sweet',
    tag: 'ROMANTIC',
    text: 'ในโลกที่มีตั้งหลายเส้นทาง ขอบคุณนะที่คืนนี้เลือกมานั่งอยู่ตรงหน้าฉันแบบนี้',
  },
  {
    id: 'sweet_11',
    category: 'sweet',
    tag: 'SWEET',
    text: 'คะแนนสูงสุดอาจจะเปลี่ยนได้ทุกวัน แต่ตำแหน่งคนโปรดในใจฉันไม่เคยเปลี่ยนคนเลยนะ',
  },
  {
    id: 'sweet_12',
    category: 'sweet',
    tag: 'PLAYFUL',
    text: 'ถ้าได้แจ็คพอตรอบนี้ อย่าลืมแบ่งรอยยิ้มหวานๆ เป็นรางวัลให้คนยืนเชียร์ด้วยนะ',
  },

  // ======================== หมวด C: คำลามก / 18+ (หยอกล้อสายผู้ใหญ่ ไม่ลามกโจ่งแจ้ง) ========================
  {
    id: 'spicy_01',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'มือคุณนิ่งแถมคุมจังหวะเก่งขนาดนี้... ตอนกดค้างนานๆ ระวังฉันจะใจสั่นตามไปด้วยนะ',
  },
  {
    id: 'spicy_02',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'ปรับแรงยิงเบาไปเดี๋ยวไม่ถึงใจ แรงไปเดี๋ยวสั่นทั้งตู้... ลองหาจังหวะที่ทำให้ฉันร้องว้าวดูสิ',
  },
  {
    id: 'spicy_03',
    category: 'spicy',
    tag: '18+ CHEEKY',
    text: 'จ้องหน้าตู้ใกล้ขนาดนี้ ตั้งใจเล็งช่องโบนัส หรือแอบมองอย่างอื่นอยู่กันแน่คะคุณผู้เล่น',
  },
  {
    id: 'spicy_04',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'ยิ่งดึกไฟนีออนยิ่งสลัว ยิ่งเล่นนานจังหวะยิ่งเร่าร้อน... คืนนี้อย่ารีบกลับก่อนหมดแรงนะ',
  },
  {
    id: 'spicy_05',
    category: 'spicy',
    tag: '18+ CHEEKY',
    text: 'เข้าเป้าแม่นๆ รัวๆ แบบนี้ ถ้าเป็นเรื่องอื่นคุณจะคุมจังหวะได้เร้าใจเท่านี้ไหมนะ',
  },
  {
    id: 'spicy_06',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'อย่าเพิ่งรีบกดหยุดสิคะ กำลังเข้าด้ายเข้าเข็มเลย... พลังรวมกำลังจะแตะจุดพีคแล้วนะ',
  },
  {
    id: 'spicy_07',
    category: 'spicy',
    tag: '18+ CHEEKY',
    text: 'นิ้วไว แรงดี แถมยิงต่อเนื่องไม่มีตกแบบนี้ ฉันชักอยากรู้แล้วสิว่าคุณอึดได้กี่รอบ',
  },
  {
    id: 'spicy_08',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'เกจพลังงานใกล้เต็มร้อยแล้วนะ... ถ้าล้นขึ้นมาเมื่อไหร่ คืนนี้ฉันไม่ปล่อยให้คุณนอนง่ายๆ แน่',
  },
  {
    id: 'spicy_09',
    category: 'spicy',
    tag: '18+ CHEEKY',
    text: 'ดีดซ้ายที ดีดขวาที ทำเอาข้างในตู้ร้อนผ่าวไปหมดแล้ว เบาๆ มือหน่อยสิเดี๋ยวฉันละลาย',
  },
  {
    id: 'spicy_10',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'บอกไว้ก่อนนะว่าโหมดพิเศษคืนนี้เข้าแล้วออกยาก เพราะยิ่งเล่นลึกยิ่งหยุดไม่ได้เลยล่ะ',
  },
  {
    id: 'spicy_11',
    category: 'spicy',
    tag: '18+ CHEEKY',
    text: 'สายตาแบบนั้นมันฟ้องหมดแล้วนะ ว่ากำลังคิดเรื่องซุกซนมากกว่าคะแนนในตู้อยู่ใช่ไหม',
  },
  {
    id: 'spicy_12',
    category: 'spicy',
    tag: '18+ TEASE',
    text: 'ถ้าคุณทำให้โบนัสแตกได้รอบนี้ ฉันจะกระซิบคำชมใกล้ๆ หูแบบที่คนอื่นไม่ได้ยินเลยดีไหม',
  },
];

export function getNovelLinesByFilter(filter: NovelCategoryFilter): NovelArchiveLine[] {
  if (filter === 'all') {
    return [...NOVEL_ARCHIVE_LINES];
  }
  return NOVEL_ARCHIVE_LINES.filter((item) => item.category === filter);
}

/**
 * Picks a random line from the selected category filter,
 * strictly guaranteeing that the same line ID is NEVER returned consecutively.
 */
export function pickNextNovelLine(
  filter: NovelCategoryFilter,
  lastLineId: string | null,
  rng: () => number = Math.random
): NovelArchiveLine {
  const pool = getNovelLinesByFilter(filter);
  if (pool.length === 0) {
    return NOVEL_ARCHIVE_LINES[0];
  }
  if (pool.length === 1) {
    return pool[0];
  }
  const candidates = lastLineId ? pool.filter((item) => item.id !== lastLineId) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * source.length);
  return source[idx];
}

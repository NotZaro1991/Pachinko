export type CabinetSkillId =
  | 'magnet_pull'
  | 'lightning_spinners'
  | 'golden_giant'
  | 'rapid_storm'
  | 'moon_float'
  | 'hyper_bounce'
  | 'split_shot'
  | 'fever_surge'
  | 'divine_score'
  | 'lucky_gates';

export interface CabinetSkillDef {
  id: CabinetSkillId;
  index: number;
  name: string;
  shortName: string;
  effectSummary: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
}

export type NeonAnimationStyle = 'steady' | 'flicker' | 'pulse' | 'rainbow' | 'marquee';

export type NeonTitleCategory =
  | 'ระดับตำนาน'
  | 'เทพธิดา'
  | 'ฟีเวอร์'
  | 'มหาสมุทรนีออน'
  | 'นักยิงมือทอง';

export interface NeonTitleDef {
  id: string;
  index: number;
  title: string;
  subtext: string;
  category: NeonTitleCategory;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  animationStyle: NeonAnimationStyle;
}

export const CABINET_SKILLS: CabinetSkillDef[] = [
  {
    id: 'magnet_pull',
    index: 1,
    name: 'พายุแม่เหล็กเทพธิดา',
    shortName: 'แม่เหล็กดูดช่อง',
    effectSummary: 'ดึงดูดลูกเหล็กเข้าหาช่องรางวัล',
    description: 'สร้างสนามแม่เหล็กอ่อนรอบช่องรางวัลทั้ง 6 ช่อง ช่วยดึงวิถีลูกเหล็กที่เฉียดใกล้ให้ไหลเข้าช่องง่ายขึ้น',
    accentColor: '#38bdf8',
    secondaryColor: '#c084fc',
  },
  {
    id: 'lightning_spinners',
    index: 2,
    name: 'ใบพัดสายฟ้าเทอร์โบ',
    shortName: 'ใบพัดสายฟ้า ×1.8',
    effectSummary: 'ใบพัด 6 ตัวหมุนเร็ว ×1.8 + ตีแรงพิเศษ',
    description: 'เร่งความเร็วใบพัดตีลูกเหล็กทั้ง 6 ตัวให้หมุนไวระดับสายฟ้า พร้อมแรงเหวี่ยงไฟฟ้ากระแทกลูกเหล็กพุ่งแรงขึ้น',
    accentColor: '#facc15',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'golden_giant',
    index: 3,
    name: 'ลูกเหล็กยักษ์ทองคำ',
    shortName: 'ลูกทองคำ +25%',
    effectSummary: 'ลูกเหล็กสีทองใหญ่ขึ้น + คะแนน +25%',
    description: 'เปลี่ยนลูกเหล็กทุกนัดเป็นลูกเหล็กทองคำขนาดใหญ่ขึ้นอย่างสมดุล ทรงพลัง และเพิ่มคะแนนพิเศษอีก +25% ทุกช่อง',
    accentColor: '#fbbf24',
    secondaryColor: '#f97316',
  },
  {
    id: 'rapid_storm',
    index: 4,
    name: 'ยิงรัวพายุลูกเหล็ก',
    shortName: 'ยิงรัว ×2',
    effectSummary: 'ยิงต่อเนื่องและปล่อยชุดเร็วขึ้น 2 เท่า',
    description: 'ลดหน่วงเวลาการยิงทั้งแบบกดค้างและแบบปล่อยชุดอัตโนมัติลงครึ่งหนึ่ง ยิงสาดลูกเหล็กเต็มกระดานได้ทันใจ',
    accentColor: '#ff3e9d',
    secondaryColor: '#fb7185',
  },
  {
    id: 'moon_float',
    index: 5,
    name: 'แรงโน้มถ่วงดวงจันทร์',
    shortName: 'ลอยนุ่ม 0.6G',
    effectSummary: 'แรงโน้มถ่วง 0.6 เท่า ลอยนุ่มเด้งเข้าช่องง่าย',
    description: 'ปรับแรงโน้มถ่วงในตู้ปาจิงโกะให้นุ่มนวลคล้ายดวงจันทร์ ลูกเหล็กลอยตัวนานและเปลี่ยนทิศลงช่องรางวัลได้แม่นยำขึ้น',
    accentColor: '#a78bfa',
    secondaryColor: '#e0e7ff',
  },
  {
    id: 'hyper_bounce',
    index: 6,
    name: 'หมุดซูเปอร์กระเด้ง',
    shortName: 'หมุดเด้งแรง',
    effectSummary: 'หมุดทุกตัวกระเด้งแรงพิเศษ + แหวนนีออน',
    description: 'เพิ่มค่าความยืดหยุ่นของหมุดเหล็กทั้งกระดาน ทำให้ลูกเหล็กกระเด้งสะท้อนเป็นจังหวะเร้าใจและเปิดโอกาสเข้าช่องบนมากขึ้น',
    accentColor: '#34d399',
    secondaryColor: '#22d3ee',
  },
  {
    id: 'split_shot',
    index: 7,
    name: 'กระสุนลูกเหล็กแยกเงา',
    shortName: 'แตกตัวฟรีทุก 3 นัด',
    effectSummary: 'ยิงครบ 3 นัด แตกตัวลูกเหล็กฟรี +1 ลูก',
    description: 'ทุกครั้งที่ยิงครบ 3 นัด ตู้จะเสกลูกเหล็กโบนัสแยกเงาเพิ่มกลางยอดโดมฟรีทันทีโดยไม่เสียลูกเหล็กในถาด',
    accentColor: '#f472b6',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'fever_surge',
    index: 8,
    name: 'เกจฟีเวอร์พุ่งทะยาน',
    shortName: 'ชาร์จฟีเวอร์ ×2',
    effectSummary: 'สะสมเกจฟีเวอร์เร็วขึ้น 2 เท่าทุกช่อง',
    description: 'เพิ่มพลังชาร์จเกจฟีเวอร์เป็น 2 เท่าทุกครั้งที่ลูกเหล็กเข้าช่องรางวัล เข้าสู่โหมดฟีเวอร์และซูเปอร์ฟีเวอร์ได้ไวกว่าเดิม',
    accentColor: '#fb7185',
    secondaryColor: '#fbbf24',
  },
  {
    id: 'divine_score',
    index: 9,
    name: 'พรเทพธิดาคูณคะแนน',
    shortName: 'คะแนน ×1.5',
    effectSummary: 'เพิ่มคะแนนพิเศษ +50% ทุกลูกที่เข้าช่อง',
    description: 'รับพรศักดิ์สิทธิ์จากห้าเทพธิดา คูณคะแนนทุกลูกที่เข้าช่องรางวัลเพิ่มอีก +50% และซ้อนทับกับโหมดฟีเวอร์ได้',
    accentColor: '#e879f9',
    secondaryColor: '#fde047',
  },
  {
    id: 'lucky_gates',
    index: 10,
    name: 'ช่องรางวัลดูดโชค',
    shortName: 'ปากช่องนำโชค',
    effectSummary: 'ขยายรัศมีรับลูกและแรงดูดปากช่องทั้ง 6 ช่อง',
    description: 'เปิดรัศมีแสงนำโชครอบปากช่องรางวัลทั้ง 6 ช่อง ช่วยประคองลูกเหล็กที่กลิ้งผ่านขอบปากช่องให้ตกลงรับรางวัลได้ง่ายขึ้น',
    accentColor: '#2dd4bf',
    secondaryColor: '#fbbf24',
  },
];

export const CABINET_SKILL_MAP: Record<CabinetSkillId, CabinetSkillDef> = CABINET_SKILLS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<CabinetSkillId, CabinetSkillDef>
);

export const NEON_CABINET_TITLES: NeonTitleDef[] = [
  // ระดับตำนาน (1-6)
  {
    id: 'neon_01',
    index: 1,
    title: 'ราชันย์ปาจิงโกะนีออน',
    subtext: 'ตำนานแห่งแสงไฟโตเกียว',
    category: 'ระดับตำนาน',
    primaryColor: '#ff3e9d',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(255, 62, 157, 0.78)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_02',
    index: 2,
    title: 'จักรพรรดิลูกเหล็กทองคำ',
    subtext: 'ประกายทองคำไร้พ่าย',
    category: 'ระดับตำนาน',
    primaryColor: '#fbbf24',
    secondaryColor: '#fef08a',
    glowColor: 'rgba(251, 191, 36, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_03',
    index: 3,
    title: 'เทพเจ้าแห่งอาร์เคดโตเกียว',
    subtext: 'อากิฮาบาระ พรีเมียม',
    category: 'ระดับตำนาน',
    primaryColor: '#a855f7',
    secondaryColor: '#ff3e9d',
    glowColor: 'rgba(168, 85, 247, 0.8)',
    animationStyle: 'flicker',
  },
  {
    id: 'neon_04',
    index: 4,
    title: 'ราชินีแห่งโชคชะตา',
    subtext: 'ดวงดาวและชัยชนะ',
    category: 'ระดับตำนาน',
    primaryColor: '#f472b6',
    secondaryColor: '#fde047',
    glowColor: 'rgba(244, 114, 182, 0.8)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_05',
    index: 5,
    title: 'ตำนานห้าเทพธิดา',
    subtext: 'พลังประสานครบทั้งห้า',
    category: 'ระดับตำนาน',
    primaryColor: '#fbbf24',
    secondaryColor: '#ec4899',
    glowColor: 'rgba(251, 191, 36, 0.85)',
    animationStyle: 'rainbow',
  },
  {
    id: 'neon_06',
    index: 6,
    title: 'เจ้าแห่งตู้ปาจิงโกะ',
    subtext: 'ครองบัลลังก์คะแนนสูงสุด',
    category: 'ระดับตำนาน',
    primaryColor: '#22d3ee',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(34, 211, 238, 0.78)',
    animationStyle: 'marquee',
  },

  // เทพธิดา (7-12)
  {
    id: 'neon_07',
    index: 7,
    title: 'กลีบซากุระเรืองแสง',
    subtext: 'พรแห่งเทพธิดาซากุระ',
    category: 'เทพธิดา',
    primaryColor: '#ff66b2',
    secondaryColor: '#fbcfe8',
    glowColor: 'rgba(255, 102, 178, 0.82)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_08',
    index: 8,
    title: 'คลื่นวารีแห่งมิซึกิ',
    subtext: 'สายน้ำคริสตัลสงบงาม',
    category: 'เทพธิดา',
    primaryColor: '#38bdf8',
    secondaryColor: '#7dd3fc',
    glowColor: 'rgba(56, 189, 248, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_09',
    index: 9,
    title: 'เปลวเพลิงแห่งอาการิ',
    subtext: 'ไฟศักดิ์สิทธิ์ร้อนแรง',
    category: 'เทพธิดา',
    primaryColor: '#ff4d4d',
    secondaryColor: '#fb923c',
    glowColor: 'rgba(255, 77, 77, 0.84)',
    animationStyle: 'flicker',
  },
  {
    id: 'neon_10',
    index: 10,
    title: 'ผลึกเหมันต์แห่งยูกิ',
    subtext: 'แสงจันทร์และเกล็ดหิมะ',
    category: 'เทพธิดา',
    primaryColor: '#c4b5fd',
    secondaryColor: '#e0f2fe',
    glowColor: 'rgba(196, 181, 253, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_11',
    index: 11,
    title: 'สุริยันทองคำแห่งฮินาตะ',
    subtext: 'แสงอรุณและมรกตเรืองรอง',
    category: 'เทพธิดา',
    primaryColor: '#34d399',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(52, 211, 153, 0.8)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_12',
    index: 12,
    title: 'ผู้พิทักษ์ศาลเจ้าศักดิ์สิทธิ์',
    subtext: 'ประตูโทริอิแห่งแสงสว่าง',
    category: 'เทพธิดา',
    primaryColor: '#fb7185',
    secondaryColor: '#fde68a',
    glowColor: 'rgba(251, 113, 133, 0.8)',
    animationStyle: 'marquee',
  },

  // ฟีเวอร์ (13-18)
  {
    id: 'neon_13',
    index: 13,
    title: 'พายุฟีเวอร์ไร้ขีดจำกัด',
    subtext: 'โหมดฟีเวอร์ ×2 เดือดทะลุพิกัด',
    category: 'ฟีเวอร์',
    primaryColor: '#ec4899',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(236, 72, 153, 0.85)',
    animationStyle: 'marquee',
  },
  {
    id: 'neon_14',
    index: 14,
    title: 'ซูเปอร์ฟีเวอร์ทะลุฟ้า',
    subtext: 'คูณคะแนน ×3 แสงสีรุ้ง',
    category: 'ฟีเวอร์',
    primaryColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 191, 36, 0.88)',
    animationStyle: 'rainbow',
  },
  {
    id: 'neon_15',
    index: 15,
    title: 'คอมโบสายฟ้าฟาด',
    subtext: 'ต่อเนื่องไม่หยุดยั้ง',
    category: 'ฟีเวอร์',
    primaryColor: '#facc15',
    secondaryColor: '#60a5fa',
    glowColor: 'rgba(250, 204, 21, 0.84)',
    animationStyle: 'flicker',
  },
  {
    id: 'neon_16',
    index: 16,
    title: 'ราชาแจ็กพอตโทริอิ',
    subtext: 'พิชิตประตูซูเปอร์ 500 คะแนน',
    category: 'ฟีเวอร์',
    primaryColor: '#f59e0b',
    secondaryColor: '#fef08a',
    glowColor: 'rgba(245, 158, 11, 0.85)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_17',
    index: 17,
    title: 'ไฟนีออนชินจูกุ',
    subtext: 'ราตรีสว่างไสวไม่เคยหลับ',
    category: 'ฟีเวอร์',
    primaryColor: '#d946ef',
    secondaryColor: '#22d3ee',
    glowColor: 'rgba(217, 70, 239, 0.84)',
    animationStyle: 'flicker',
  },
  {
    id: 'neon_18',
    index: 18,
    title: 'ระเบิดพลังแสงสีรุ้ง',
    subtext: 'สเปกตรัมเต็มตู้ปาจิงโกะ',
    category: 'ฟีเวอร์',
    primaryColor: '#38bdf8',
    secondaryColor: '#ff3e9d',
    glowColor: 'rgba(56, 189, 248, 0.85)',
    animationStyle: 'rainbow',
  },

  // มหาสมุทรนีออน (19-24)
  {
    id: 'neon_19',
    index: 19,
    title: 'จ้าวสมุทรตู้ปลานีออน',
    subtext: 'อควาเรียม 3 มิติเรืองแสง',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#06b6d4',
    secondaryColor: '#34d399',
    glowColor: 'rgba(6, 182, 212, 0.85)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_20',
    index: 20,
    title: 'ฝูงปลามังกรทองคำ',
    subtext: 'สิริมงคลแห่งท้องทะเลลึก',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 191, 36, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_21',
    index: 21,
    title: 'แมงกะพรุนแสงจันทร์',
    subtext: 'เรืองแสงพริ้วไหวใต้ผิวน้ำ',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#c084fc',
    secondaryColor: '#67e8f9',
    glowColor: 'rgba(192, 132, 252, 0.82)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_22',
    index: 22,
    title: 'ปะการังคริสตัลสีรุ้ง',
    subtext: 'แนวปะการังอัญมณีแห่งแสง',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#2dd4bf',
    secondaryColor: '#f472b6',
    glowColor: 'rgba(45, 212, 191, 0.82)',
    animationStyle: 'rainbow',
  },
  {
    id: 'neon_23',
    index: 23,
    title: 'ไข่มุกแห่งทะเลลึก',
    subtext: 'ความงามล้ำค่าใต้มหาสมุทร',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#93c5fd',
    secondaryColor: '#f8fafc',
    glowColor: 'rgba(147, 197, 253, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_24',
    index: 24,
    title: 'คลื่นแสงไซเบอร์มารีน',
    subtext: 'ใต้สมุทรยุคดิจิทัลนีออน',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#00f0ff',
    secondaryColor: '#a855f7',
    glowColor: 'rgba(0, 240, 255, 0.84)',
    animationStyle: 'marquee',
  },

  // นักยิงมือทอง (25-30)
  {
    id: 'neon_25',
    index: 25,
    title: 'มือหมุนระดับปรมาจารย์',
    subtext: 'ควบคุมแรงยิงแม่นยำทุกระยะ',
    category: 'นักยิงมือทอง',
    primaryColor: '#34d399',
    secondaryColor: '#a7f3d0',
    glowColor: 'rgba(52, 211, 153, 0.82)',
    animationStyle: 'steady',
  },
  {
    id: 'neon_26',
    index: 26,
    title: 'นักล่าช่องโบนัส',
    subtext: 'โคมทองคำเปิดทางรับรางวัล',
    category: 'นักยิงมือทอง',
    primaryColor: '#c084fc',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(192, 132, 252, 0.82)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_27',
    index: 27,
    title: 'เซียนใบพัดเทอร์โบ',
    subtext: 'ปั่นลูกเหล็กพุ่งชนทุกช่อง',
    category: 'นักยิงมือทอง',
    primaryColor: '#fb923c',
    secondaryColor: '#facc15',
    glowColor: 'rgba(251, 146, 60, 0.84)',
    animationStyle: 'flicker',
  },
  {
    id: 'neon_28',
    index: 28,
    title: 'ฝนลูกเหล็กไม่รู้จบ',
    subtext: 'สาดลูกเหล็กเต็มกระดานสุดมันส์',
    category: 'นักยิงมือทอง',
    primaryColor: '#60a5fa',
    secondaryColor: '#e2e8f0',
    glowColor: 'rgba(96, 165, 250, 0.82)',
    animationStyle: 'marquee',
  },
  {
    id: 'neon_29',
    index: 29,
    title: 'ดาวรุ่งอาร์เคดญี่ปุ่น',
    subtext: 'จังหวะเป๊ะ สไตล์หรูหรา',
    category: 'นักยิงมือทอง',
    primaryColor: '#fb7185',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 113, 133, 0.82)',
    animationStyle: 'pulse',
  },
  {
    id: 'neon_30',
    index: 30,
    title: 'มหาเศรษฐีเหรียญทอง',
    subtext: 'หยอดเหรียญไม่ยั้ง สะสมแต้มระดับเทพ',
    category: 'นักยิงมือทอง',
    primaryColor: '#fde047',
    secondaryColor: '#f59e0b',
    glowColor: 'rgba(253, 224, 71, 0.88)',
    animationStyle: 'rainbow',
  },
];

export const NEON_TITLE_MAP: Record<string, NeonTitleDef> = NEON_CABINET_TITLES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<string, NeonTitleDef>
);

export const NEON_TITLE_CATEGORIES: Array<'ทั้งหมด' | NeonTitleCategory> = [
  'ทั้งหมด',
  'ระดับตำนาน',
  'เทพธิดา',
  'ฟีเวอร์',
  'มหาสมุทรนีออน',
  'นักยิงมือทอง',
];

export type NeonPaletteId =
  | 'erotic_pink'
  | 'cyber_aqua'
  | 'royal_gold'
  | 'prism_rainbow'
  | 'sakura_violet';

export interface NeonPaletteDef {
  id: NeonPaletteId;
  name: string;
  primary: string;
  secondary: string;
  tertiary: string;
  glowRgba: string;
  secondaryGlowRgba: string;
  horizontalGradient: string;
  verticalGradient: string;
  textGradient: string;
  borderGradient: string;
}

export const NEON_PALETTES: NeonPaletteDef[] = [
  {
    id: 'erotic_pink',
    name: 'ชมพู-ม่วงนีออน',
    primary: '#ff2e97',
    secondary: '#c084fc',
    tertiary: '#fbbf24',
    glowRgba: 'rgba(255, 46, 151, 0.85)',
    secondaryGlowRgba: 'rgba(168, 85, 247, 0.8)',
    horizontalGradient: 'linear-gradient(90deg, #ff2e97, #c084fc, #38bdf8, #fbbf24, #ff2e97)',
    verticalGradient: 'linear-gradient(180deg, #ff2e97, #a855f7, #ec4899, #fbbf24)',
    textGradient: 'linear-gradient(90deg, #ff85c8, #ffffff, #e879f9, #fbbf24, #ff4da6)',
    borderGradient: 'linear-gradient(135deg, #ff2e97, #a855f7, #38bdf8, #fbbf24, #ff2e97)',
  },
  {
    id: 'cyber_aqua',
    name: 'ไซเบอร์ฟ้า-ชมพู',
    primary: '#00f0ff',
    secondary: '#ff3ea5',
    tertiary: '#818cf8',
    glowRgba: 'rgba(0, 240, 255, 0.85)',
    secondaryGlowRgba: 'rgba(255, 62, 165, 0.82)',
    horizontalGradient: 'linear-gradient(90deg, #00f0ff, #38bdf8, #818cf8, #ff3ea5, #00f0ff)',
    verticalGradient: 'linear-gradient(180deg, #00f0ff, #6366f1, #ff3ea5, #00f0ff)',
    textGradient: 'linear-gradient(90deg, #67e8f9, #ffffff, #38bdf8, #f472b6, #67e8f9)',
    borderGradient: 'linear-gradient(135deg, #00f0ff, #6366f1, #ff3ea5, #00f0ff)',
  },
  {
    id: 'royal_gold',
    name: 'ทองอำพัน-กุหลาบ',
    primary: '#fbbf24',
    secondary: '#fb7185',
    tertiary: '#fef08a',
    glowRgba: 'rgba(251, 191, 36, 0.88)',
    secondaryGlowRgba: 'rgba(244, 63, 94, 0.82)',
    horizontalGradient: 'linear-gradient(90deg, #f59e0b, #fef08a, #fb7185, #ec4899, #f59e0b)',
    verticalGradient: 'linear-gradient(180deg, #fbbf24, #fef08a, #f43f5e, #fbbf24)',
    textGradient: 'linear-gradient(90deg, #fde047, #ffffff, #fbbf24, #fb7185, #fde047)',
    borderGradient: 'linear-gradient(135deg, #fbbf24, #fef08a, #f43f5e, #a855f7, #fbbf24)',
  },
  {
    id: 'prism_rainbow',
    name: 'เรนโบว์ปริซึม',
    primary: '#f472b6',
    secondary: '#38bdf8',
    tertiary: '#34d399',
    glowRgba: 'rgba(236, 72, 153, 0.88)',
    secondaryGlowRgba: 'rgba(56, 189, 248, 0.85)',
    horizontalGradient:
      'linear-gradient(90deg, #ff2e97, #fbbf24, #34d399, #38bdf8, #c084fc, #ff2e97)',
    verticalGradient:
      'linear-gradient(180deg, #ff2e97, #fbbf24, #34d399, #38bdf8, #c084fc)',
    textGradient:
      'linear-gradient(90deg, #ff66b2, #fde047, #6ee7b7, #7dd3fc, #e879f9, #ff66b2)',
    borderGradient:
      'linear-gradient(135deg, #ff2e97, #fbbf24, #34d399, #38bdf8, #c084fc, #ff2e97)',
  },
  {
    id: 'sakura_violet',
    name: 'ซากุระ-ลาเวนเดอร์',
    primary: '#ff66b2',
    secondary: '#d8b4fe',
    tertiary: '#7dd3fc',
    glowRgba: 'rgba(255, 102, 178, 0.85)',
    secondaryGlowRgba: 'rgba(192, 132, 252, 0.82)',
    horizontalGradient: 'linear-gradient(90deg, #ff66b2, #f9a8d4, #c084fc, #7dd3fc, #ff66b2)',
    verticalGradient: 'linear-gradient(180deg, #ff66b2, #c084fc, #7dd3fc, #ff66b2)',
    textGradient: 'linear-gradient(90deg, #fbcfe8, #ffffff, #f472b6, #d8b4fe, #bae6fd)',
    borderGradient: 'linear-gradient(135deg, #ff66b2, #f9a8d4, #c084fc, #7dd3fc, #ff66b2)',
  },
];

export const NEON_PALETTE_MAP: Record<NeonPaletteId, NeonPaletteDef> = NEON_PALETTES.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<NeonPaletteId, NeonPaletteDef>
);

const CUSTOMIZATION_STORAGE_KEY = 'five_goddess_cabinet_custom_v1';

export interface CabinetCustomizationState {
  skillId: CabinetSkillId;
  neonTitleId: string;
  neonPaletteId: NeonPaletteId;
}

export function loadCabinetCustomization(): CabinetCustomizationState {
  try {
    const raw = localStorage.getItem(CUSTOMIZATION_STORAGE_KEY);
    if (!raw) {
      return { skillId: 'magnet_pull', neonTitleId: 'neon_01', neonPaletteId: 'erotic_pink' };
    }
    const parsed = JSON.parse(raw) as Partial<CabinetCustomizationState>;
    const skillId: CabinetSkillId =
      parsed.skillId && CABINET_SKILL_MAP[parsed.skillId] ? parsed.skillId : 'magnet_pull';
    const neonTitleId =
      parsed.neonTitleId && NEON_TITLE_MAP[parsed.neonTitleId] ? parsed.neonTitleId : 'neon_01';
    const neonPaletteId: NeonPaletteId =
      parsed.neonPaletteId && NEON_PALETTE_MAP[parsed.neonPaletteId]
        ? parsed.neonPaletteId
        : 'erotic_pink';
    return { skillId, neonTitleId, neonPaletteId };
  } catch {
    return { skillId: 'magnet_pull', neonTitleId: 'neon_01', neonPaletteId: 'erotic_pink' };
  }
}

export function saveCabinetCustomization(state: CabinetCustomizationState): void {
  try {
    localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

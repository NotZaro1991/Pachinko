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

export interface TitleUnlockRequirement {
  minTotalPoints: number;
  minBestScore?: number;
  minGamesPlayed?: number;
  minDiscoveredCabinets?: number;
  minUnlockedGoddesses?: number;
  label: string;
}

export interface TitleUnlockStats {
  totalPoints: number;
  bestScore: number;
  gamesPlayed: number;
  discoveredCabinetCount: number;
  unlockedGoddessCount: number;
}

export interface TitleUnlockEvaluation {
  unlocked: boolean;
  progressPct: number;
  requirementText: string;
  missingReasons: string[];
}

export interface NeonTitleDef {
  id: string;
  index: number;
  title: string;
  motto: string;
  subtext: string;
  category: NeonTitleCategory;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  animationStyle: NeonAnimationStyle;
  /** Unique decorative display font exclusively for this title */
  fontFamily: string;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  letterSpacing?: string;
  unlockRequirement: TitleUnlockRequirement;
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
    accentColor: '#f472b6',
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
    name: 'พลังสะท้อนเงาแต้มพุ่ง',
    shortName: 'โบนัสคะแนน ×1.35',
    effectSummary: 'เพิ่มตัวคูณคะแนนพิเศษ +35% ทุกช่องรางวัล',
    description: 'เสริมพลังสะท้อนเงาคูณคะแนนทุกช่องรางวัลเพิ่ม +35% ทุกครั้งที่ลูกเหล็กเข้าช่อง โดยไม่เพิ่มหรือเสกลูกเหล็กเกินจำนวนในถาด',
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
    motto: 'แสงไฟราตรีส่องนำทาง ผู้กล้าย่อมพิชิตทุกวิถีลูกเหล็ก',
    subtext: 'แสงไฟราตรีส่องนำทาง ผู้กล้าย่อมพิชิตทุกวิถีลูกเหล็ก',
    category: 'ระดับตำนาน',
    primaryColor: '#f472b6',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(244, 114, 182, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Chonburi', serif",
    fontWeight: 400,
    letterSpacing: '0.03em',
    unlockRequirement: {
      minTotalPoints: 0,
      label: 'ฉายาเริ่มต้น (ปลดล็อกทันที)',
    },
  },
  {
    id: 'neon_02',
    index: 2,
    title: 'จักรพรรดิลูกเหล็กทองคำ',
    motto: 'ประกายทองคำไม่เคยดับ ผู้คุมจังหวะคือผู้ครองบัลลังก์',
    subtext: 'ประกายทองคำไม่เคยดับ ผู้คุมจังหวะคือผู้ครองบัลลังก์',
    category: 'ระดับตำนาน',
    primaryColor: '#f59e0b',
    secondaryColor: '#fde68a',
    glowColor: 'rgba(245, 158, 11, 0.38)',
    animationStyle: 'steady',
    fontFamily: "'Charmonman', cursive",
    fontWeight: 700,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 8000,
      minBestScore: 2200,
      label: 'สะสม 8,000 แต้ม · สถิติสูงสุด 2,200+',
    },
  },
  {
    id: 'neon_03',
    index: 3,
    title: 'เทพเจ้าแห่งอาร์เคดโตเกียว',
    motto: 'ท่ามกลางเสียงลูกเหล็กนับพัน มีเพียงผู้แน่วแน่ที่ยืนหนึ่ง',
    subtext: 'ท่ามกลางเสียงลูกเหล็กนับพัน มีเพียงผู้แน่วแน่ที่ยืนหนึ่ง',
    category: 'ระดับตำนาน',
    primaryColor: '#a855f7',
    secondaryColor: '#f472b6',
    glowColor: 'rgba(168, 85, 247, 0.38)',
    animationStyle: 'flicker',
    fontFamily: "'Chakra Petch', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.06em',
    unlockRequirement: {
      minTotalPoints: 18000,
      minBestScore: 3500,
      minGamesPlayed: 5,
      label: 'สะสม 18,000 แต้ม · สถิติ 3,500+ · เล่น 5 รอบ',
    },
  },
  {
    id: 'neon_04',
    index: 4,
    title: 'ราชินีแห่งโชคชะตา',
    motto: 'ดวงดาวเรียงรายเพื่อผู้ที่ไม่เคยยอมแพ้ต่อโชคชะตา',
    subtext: 'ดวงดาวเรียงรายเพื่อผู้ที่ไม่เคยยอมแพ้ต่อโชคชะตา',
    category: 'ระดับตำนาน',
    primaryColor: '#f472b6',
    secondaryColor: '#fcd34d',
    glowColor: 'rgba(244, 114, 182, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Charm', cursive",
    fontWeight: 700,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 32000,
      minBestScore: 5000,
      minDiscoveredCabinets: 4,
      label: 'สะสม 32,000 แต้ม · สถิติ 5,000+ · พบ 4/10 ตู้',
    },
  },
  {
    id: 'neon_05',
    index: 5,
    title: 'ตำนานห้าเทพธิดา',
    motto: 'เมื่อห้าดวงดาวประสานใจ ชัยชนะอันยิ่งใหญ่ย่อมบังเกิด',
    subtext: 'เมื่อห้าดวงดาวประสานใจ ชัยชนะอันยิ่งใหญ่ย่อมบังเกิด',
    category: 'ระดับตำนาน',
    primaryColor: '#fbbf24',
    secondaryColor: '#ec4899',
    glowColor: 'rgba(251, 191, 36, 0.4)',
    animationStyle: 'rainbow',
    fontFamily: "'Pattaya', sans-serif",
    fontWeight: 400,
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 180000,
      minBestScore: 14000,
      minDiscoveredCabinets: 9,
      minUnlockedGoddesses: 7,
      label: 'สะสม 180,000 แต้ม · สถิติ 14,000+ · พบ 9 ตู้ · 7 เทพธิดา',
    },
  },
  {
    id: 'neon_06',
    index: 6,
    title: 'เจ้าแห่งตู้ปาจิงโกะ',
    motto: 'ไม่ว่าตู้ใดกลไกใด ล้วนสยบให้มือยิงระดับปรมาจารย์',
    subtext: 'ไม่ว่าตู้ใดกลไกใด ล้วนสยบให้มือยิงระดับปรมาจารย์',
    category: 'ระดับตำนาน',
    primaryColor: '#22d3ee',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(34, 211, 238, 0.36)',
    animationStyle: 'marquee',
    fontFamily: "'K2D', sans-serif",
    fontWeight: 800,
    fontStyle: 'italic',
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 320000,
      minBestScore: 22000,
      minDiscoveredCabinets: 10,
      minGamesPlayed: 25,
      label: 'สะสม 320,000 แต้ม · สถิติ 22,000+ · ครบ 10/10 ตู้ · 25 รอบ',
    },
  },

  // เทพธิดา (7-12)
  {
    id: 'neon_07',
    index: 7,
    title: 'กลีบซากุระเรืองแสง',
    motto: 'กลีบดอกไม้ร่วงโรยอย่างอ่อนโยน แต่นำพารางวัลอันยิ่งใหญ่',
    subtext: 'กลีบดอกไม้ร่วงโรยอย่างอ่อนโยน แต่นำพารางวัลอันยิ่งใหญ่',
    category: 'เทพธิดา',
    primaryColor: '#f472b6',
    secondaryColor: '#fbcfe8',
    glowColor: 'rgba(244, 114, 182, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Sriracha', cursive",
    fontWeight: 400,
    letterSpacing: '0.03em',
    unlockRequirement: {
      minTotalPoints: 12000,
      minGamesPlayed: 3,
      label: 'สะสม 12,000 แต้ม · เล่นครบ 3 รอบ',
    },
  },
  {
    id: 'neon_08',
    index: 8,
    title: 'คลื่นวารีแห่งมิซึกิ',
    motto: 'นิ่งสงบดั่งผิวน้ำจันทรา แต่ทรงพลังดั่งเกลียวคลื่นมหาสมุทร',
    subtext: 'นิ่งสงบดั่งผิวน้ำจันทรา แต่ทรงพลังดั่งเกลียวคลื่นมหาสมุทร',
    category: 'เทพธิดา',
    primaryColor: '#38bdf8',
    secondaryColor: '#7dd3fc',
    glowColor: 'rgba(56, 189, 248, 0.38)',
    animationStyle: 'steady',
    fontFamily: "'Taviraj', serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 24000,
      minBestScore: 4200,
      minUnlockedGoddesses: 2,
      label: 'สะสม 24,000 แต้ม · สถิติ 4,200+ · ปลดล็อก 2 เทพธิดา',
    },
  },
  {
    id: 'neon_09',
    index: 9,
    title: 'เปลวเพลิงแห่งอากาเนะ',
    motto: 'เปลวไฟในใจที่ลุกโชน ย่อมเผาผลาญทุกขีดจำกัดให้มอดไหม้',
    subtext: 'เปลวไฟในใจที่ลุกโชน ย่อมเผาผลาญทุกขีดจำกัดให้มอดไหม้',
    category: 'เทพธิดา',
    primaryColor: '#fb7185',
    secondaryColor: '#fb923c',
    glowColor: 'rgba(251, 113, 133, 0.38)',
    animationStyle: 'flicker',
    fontFamily: "'Kanit', sans-serif",
    fontWeight: 800,
    fontStyle: 'italic',
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 42000,
      minBestScore: 6000,
      minUnlockedGoddesses: 3,
      label: 'สะสม 42,000 แต้ม · สถิติ 6,000+ · ปลดล็อก 3 เทพธิดา',
    },
  },
  {
    id: 'neon_10',
    index: 10,
    title: 'ผลึกเหมันต์แห่งยูกิ',
    motto: 'เยือกเย็นและเฉียบคม ทุกนัดที่ปล่อยคือความสมบูรณ์แบบ',
    subtext: 'เยือกเย็นและเฉียบคม ทุกนัดที่ปล่อยคือความสมบูรณ์แบบ',
    category: 'เทพธิดา',
    primaryColor: '#c4b5fd',
    secondaryColor: '#bae6fd',
    glowColor: 'rgba(196, 181, 253, 0.38)',
    animationStyle: 'steady',
    fontFamily: "'Pridi', serif",
    fontWeight: 700,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 65000,
      minBestScore: 7800,
      minUnlockedGoddesses: 4,
      label: 'สะสม 65,000 แต้ม · สถิติ 7,800+ · ปลดล็อก 4 เทพธิดา',
    },
  },
  {
    id: 'neon_11',
    index: 11,
    title: 'สุริยันทองคำแห่งฮินาตะ',
    motto: 'แสงอรุณแรกแห่งวันใหม่ ย่อมส่องประกายให้ผู้ไม่หยุดพยายาม',
    subtext: 'แสงอรุณแรกแห่งวันใหม่ ย่อมส่องประกายให้ผู้ไม่หยุดพยายาม',
    category: 'เทพธิดา',
    primaryColor: '#34d399',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(52, 211, 153, 0.36)',
    animationStyle: 'pulse',
    fontFamily: "'Mitr', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 95000,
      minBestScore: 9800,
      minUnlockedGoddesses: 5,
      label: 'สะสม 95,000 แต้ม · สถิติ 9,800+ · ปลดล็อก 5 เทพธิดา',
    },
  },
  {
    id: 'neon_12',
    index: 12,
    title: 'ผู้พิทักษ์ศาลเจ้าศักดิ์สิทธิ์',
    motto: 'เฝ้าประตูโทริอิด้วยศรัทธา คุ้มครองโชคลาภชั่วนิรันดร์',
    subtext: 'เฝ้าประตูโทริอิด้วยศรัทธา คุ้มครองโชคลาภชั่วนิรันดร์',
    category: 'เทพธิดา',
    primaryColor: '#fb7185',
    secondaryColor: '#fde68a',
    glowColor: 'rgba(251, 113, 133, 0.38)',
    animationStyle: 'marquee',
    fontFamily: "'Niramit', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 140000,
      minBestScore: 12000,
      minDiscoveredCabinets: 8,
      minUnlockedGoddesses: 6,
      label: 'สะสม 140,000 แต้ม · สถิติ 12,000+ · พบ 8 ตู้ · 6 เทพธิดา',
    },
  },

  // ฟีเวอร์ (13-18)
  {
    id: 'neon_13',
    index: 13,
    title: 'พายุฟีเวอร์ไร้ขีดจำกัด',
    motto: 'เมื่อจังหวะฟีเวอร์เริ่มต้น ไม่มีสิ่งใดหยุดคะแนนนี้ได้',
    subtext: 'เมื่อจังหวะฟีเวอร์เริ่มต้น ไม่มีสิ่งใดหยุดคะแนนนี้ได้',
    category: 'ฟีเวอร์',
    primaryColor: '#ec4899',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(236, 72, 153, 0.38)',
    animationStyle: 'marquee',
    fontFamily: "'Bai Jamjuree', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 28000,
      minBestScore: 4500,
      label: 'สะสม 28,000 แต้ม · สถิติสูงสุด 4,500+',
    },
  },
  {
    id: 'neon_14',
    index: 14,
    title: 'ซูเปอร์ฟีเวอร์ทะลุฟ้า',
    motto: 'พุ่งทะยานเหนือเมฆา เปลี่ยนทุกเสียงกระทบเป็นแจ็กพอต',
    subtext: 'พุ่งทะยานเหนือเมฆา เปลี่ยนทุกเสียงกระทบเป็นแจ็กพอต',
    category: 'ฟีเวอร์',
    primaryColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 191, 36, 0.4)',
    animationStyle: 'rainbow',
    fontFamily: "'Kodchasan', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 72000,
      minBestScore: 8500,
      minGamesPlayed: 10,
      label: 'สะสม 72,000 แต้ม · สถิติ 8,500+ · เล่น 10 รอบ',
    },
  },
  {
    id: 'neon_15',
    index: 15,
    title: 'คอมโบสายฟ้าฟาด',
    motto: 'เร็วกว่าสายตา แรงกว่าอัสนี ต่อเนื่องไม่มีคำว่าสะดุด',
    subtext: 'เร็วกว่าสายตา แรงกว่าอัสนี ต่อเนื่องไม่มีคำว่าสะดุด',
    category: 'ฟีเวอร์',
    primaryColor: '#eab308',
    secondaryColor: '#60a5fa',
    glowColor: 'rgba(234, 179, 8, 0.38)',
    animationStyle: 'flicker',
    fontFamily: "'Chakra Petch', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.08em',
    unlockRequirement: {
      minTotalPoints: 50000,
      minBestScore: 6800,
      minDiscoveredCabinets: 5,
      label: 'สะสม 50,000 แต้ม · สถิติ 6,800+ · พบ 5/10 ตู้',
    },
  },
  {
    id: 'neon_16',
    index: 16,
    title: 'ราชาแจ็กพอตโทริอิ',
    motto: 'ลอดซุ้มประตูสีชาดเมื่อใด ขุมทรัพย์ทองคำย่อมรออยู่เบื้องหน้า',
    subtext: 'ลอดซุ้มประตูสีชาดเมื่อใด ขุมทรัพย์ทองคำย่อมรออยู่เบื้องหน้า',
    category: 'ฟีเวอร์',
    primaryColor: '#f59e0b',
    secondaryColor: '#fde68a',
    glowColor: 'rgba(245, 158, 11, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Athiti', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.06em',
    unlockRequirement: {
      minTotalPoints: 120000,
      minBestScore: 11500,
      minDiscoveredCabinets: 7,
      label: 'สะสม 120,000 แต้ม · สถิติ 11,500+ · พบ 7/10 ตู้',
    },
  },
  {
    id: 'neon_17',
    index: 17,
    title: 'ไฟนีออนชินจูกุ',
    motto: 'ราตรีแห่งชินจูกุไม่เคยหลับ เช่นเดียวกับหัวใจของนักล่าแต้ม',
    subtext: 'ราตรีแห่งชินจูกุไม่เคยหลับ เช่นเดียวกับหัวใจของนักล่าแต้ม',
    category: 'ฟีเวอร์',
    primaryColor: '#d946ef',
    secondaryColor: '#22d3ee',
    glowColor: 'rgba(217, 70, 239, 0.38)',
    animationStyle: 'flicker',
    fontFamily: "'Krub', sans-serif",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 88000,
      minBestScore: 9000,
      minGamesPlayed: 12,
      label: 'สะสม 88,000 แต้ม · สถิติ 9,000+ · เล่น 12 รอบ',
    },
  },
  {
    id: 'neon_18',
    index: 18,
    title: 'ระเบิดพลังแสงสีรุ้ง',
    motto: 'เจ็ดสีเจิดจ้าประสานเป็นหนึ่ง ปลุกความตื่นเต้นให้เต็มตู้',
    subtext: 'เจ็ดสีเจิดจ้าประสานเป็นหนึ่ง ปลุกความตื่นเต้นให้เต็มตู้',
    category: 'ฟีเวอร์',
    primaryColor: '#38bdf8',
    secondaryColor: '#f472b6',
    glowColor: 'rgba(56, 189, 248, 0.38)',
    animationStyle: 'rainbow',
    fontFamily: "'Mali', cursive",
    fontWeight: 700,
    fontStyle: 'italic',
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 210000,
      minBestScore: 16500,
      minDiscoveredCabinets: 9,
      label: 'สะสม 210,000 แต้ม · สถิติ 16,500+ · พบ 9/10 ตู้',
    },
  },

  // มหาสมุทรนีออน (19-24)
  {
    id: 'neon_19',
    index: 19,
    title: 'จ้าวสมุทรตู้ปลานีออน',
    motto: 'ลึกสุดมหาสมุทรคือขุมทรัพย์ที่รอผู้กล้าลงมาค้นพบ',
    subtext: 'ลึกสุดมหาสมุทรคือขุมทรัพย์ที่รอผู้กล้าลงมาค้นพบ',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#06b6d4',
    secondaryColor: '#34d399',
    glowColor: 'rgba(6, 182, 212, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Itim', cursive",
    fontWeight: 400,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 15000,
      minDiscoveredCabinets: 3,
      label: 'สะสม 15,000 แต้ม · ค้นพบ 3/10 ตู้',
    },
  },
  {
    id: 'neon_20',
    index: 20,
    title: 'ฝูงปลามังกรทองคำ',
    motto: 'แหวกว่ายทวนกระแสน้ำตก เพื่อทะยานเป็นมังกรทองเหนือฟ้า',
    subtext: 'แหวกว่ายทวนกระแสน้ำตก เพื่อทะยานเป็นมังกรทองเหนือฟ้า',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 191, 36, 0.36)',
    animationStyle: 'steady',
    fontFamily: "'Chonburi', serif",
    fontWeight: 400,
    fontStyle: 'italic',
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 38000,
      minBestScore: 5500,
      minDiscoveredCabinets: 5,
      label: 'สะสม 38,000 แต้ม · สถิติ 5,500+ · พบ 5/10 ตู้',
    },
  },
  {
    id: 'neon_21',
    index: 21,
    title: 'แมงกะพรุนแสงจันทร์',
    motto: 'ล่องลอยพริ้วไหวกลางรัตติกาล งดงามและไม่อาจคาดเดา',
    subtext: 'ล่องลอยพริ้วไหวกลางรัตติกาล งดงามและไม่อาจคาดเดา',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#c084fc',
    secondaryColor: '#67e8f9',
    glowColor: 'rgba(192, 132, 252, 0.38)',
    animationStyle: 'pulse',
    fontFamily: "'Charm', cursive",
    fontWeight: 700,
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 58000,
      minGamesPlayed: 8,
      minDiscoveredCabinets: 6,
      label: 'สะสม 58,000 แต้ม · เล่น 8 รอบ · พบ 6/10 ตู้',
    },
  },
  {
    id: 'neon_22',
    index: 22,
    title: 'ปะการังคริสตัลสีรุ้ง',
    motto: 'กาลเวลาเจียระไนความอดทนให้กลายเป็นอัญมณีล้ำค่า',
    subtext: 'กาลเวลาเจียระไนความอดทนให้กลายเป็นอัญมณีล้ำค่า',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#2dd4bf',
    secondaryColor: '#f472b6',
    glowColor: 'rgba(45, 212, 191, 0.38)',
    animationStyle: 'rainbow',
    fontFamily: "'Mali', cursive",
    fontWeight: 700,
    letterSpacing: '0.03em',
    unlockRequirement: {
      minTotalPoints: 105000,
      minBestScore: 10500,
      minDiscoveredCabinets: 7,
      label: 'สะสม 105,000 แต้ม · สถิติ 10,500+ · พบ 7/10 ตู้',
    },
  },
  {
    id: 'neon_23',
    index: 23,
    title: 'ไข่มุกแห่งทะเลลึก',
    motto: 'ความงามอันประณีตซ่อนอยู่ในความสงบที่ลึกที่สุดของใจ',
    subtext: 'ความงามอันประณีตซ่อนอยู่ในความสงบที่ลึกที่สุดของใจ',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#93c5fd',
    secondaryColor: '#e2e8f0',
    glowColor: 'rgba(147, 197, 253, 0.36)',
    animationStyle: 'steady',
    fontFamily: "'Taviraj', serif",
    fontWeight: 700,
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 155000,
      minBestScore: 13000,
      minDiscoveredCabinets: 8,
      label: 'สะสม 155,000 แต้ม · สถิติ 13,000+ · พบ 8/10 ตู้',
    },
  },
  {
    id: 'neon_24',
    index: 24,
    title: 'คลื่นแสงไซเบอร์มารีน',
    motto: 'ผสานเทคโนโลยีแห่งอนาคตเข้ากับกระแสคลื่นแห่งโชคชะตา',
    subtext: 'ผสานเทคโนโลยีแห่งอนาคตเข้ากับกระแสคลื่นแห่งโชคชะตา',
    category: 'มหาสมุทรนีออน',
    primaryColor: '#22d3ee',
    secondaryColor: '#a855f7',
    glowColor: 'rgba(34, 211, 238, 0.38)',
    animationStyle: 'marquee',
    fontFamily: "'K2D', sans-serif",
    fontWeight: 800,
    letterSpacing: '0.07em',
    unlockRequirement: {
      minTotalPoints: 240000,
      minBestScore: 18000,
      minDiscoveredCabinets: 10,
      label: 'สะสม 240,000 แต้ม · สถิติ 18,000+ · ครบ 10/10 ตู้',
    },
  },

  // นักยิงมือทอง (25-30)
  {
    id: 'neon_25',
    index: 25,
    title: 'มือหมุนระดับปรมาจารย์',
    motto: 'เพียงปลายนิ้วปรับองศา วิถีลูกเหล็กก็เชื่อฟังดั่งใจนึก',
    subtext: 'เพียงปลายนิ้วปรับองศา วิถีลูกเหล็กก็เชื่อฟังดั่งใจนึก',
    category: 'นักยิงมือทอง',
    primaryColor: '#34d399',
    secondaryColor: '#a7f3d0',
    glowColor: 'rgba(52, 211, 153, 0.36)',
    animationStyle: 'steady',
    fontFamily: "'Pridi', serif",
    fontWeight: 600,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 5000,
      minGamesPlayed: 2,
      label: 'สะสม 5,000 แต้ม · เล่นครบ 2 รอบ',
    },
  },
  {
    id: 'neon_26',
    index: 26,
    title: 'นักล่าช่องโบนัส',
    motto: 'สายตาจับจ้องเพียงเป้าหมายเดียว ไม่มีช่องรางวัลใดรอดพ้น',
    subtext: 'สายตาจับจ้องเพียงเป้าหมายเดียว ไม่มีช่องรางวัลใดรอดพ้น',
    category: 'นักยิงมือทอง',
    primaryColor: '#c084fc',
    secondaryColor: '#fbbf24',
    glowColor: 'rgba(192, 132, 252, 0.36)',
    animationStyle: 'pulse',
    fontFamily: "'Kodchasan', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 22000,
      minBestScore: 3800,
      minGamesPlayed: 6,
      label: 'สะสม 22,000 แต้ม · สถิติ 3,800+ · เล่น 6 รอบ',
    },
  },
  {
    id: 'neon_27',
    index: 27,
    title: 'เซียนใบพัดเทอร์โบ',
    motto: 'อ่านจังหวะใบพัดให้ขาด แล้วปล่อยให้แรงเหวี่ยงพาเข้าเป้า',
    subtext: 'อ่านจังหวะใบพัดให้ขาด แล้วปล่อยให้แรงเหวี่ยงพาเข้าเป้า',
    category: 'นักยิงมือทอง',
    primaryColor: '#fb923c',
    secondaryColor: '#facc15',
    glowColor: 'rgba(251, 146, 60, 0.38)',
    animationStyle: 'flicker',
    fontFamily: "'Kanit', sans-serif",
    fontWeight: 800,
    letterSpacing: '0.05em',
    unlockRequirement: {
      minTotalPoints: 48000,
      minBestScore: 6500,
      minGamesPlayed: 9,
      label: 'สะสม 48,000 แต้ม · สถิติ 6,500+ · เล่น 9 รอบ',
    },
  },
  {
    id: 'neon_28',
    index: 28,
    title: 'ฝนลูกเหล็กไม่รู้จบ',
    motto: 'สายฝนแห่งลูกเหล็กโปรยปราย เปลี่ยนทุกวินาทีให้เป็นโชคลาภ',
    subtext: 'สายฝนแห่งลูกเหล็กโปรยปราย เปลี่ยนทุกวินาทีให้เป็นโชคลาภ',
    category: 'นักยิงมือทอง',
    primaryColor: '#60a5fa',
    secondaryColor: '#e2e8f0',
    glowColor: 'rgba(96, 165, 250, 0.36)',
    animationStyle: 'marquee',
    fontFamily: "'Bai Jamjuree', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.06em',
    unlockRequirement: {
      minTotalPoints: 130000,
      minBestScore: 11800,
      minGamesPlayed: 15,
      label: 'สะสม 130,000 แต้ม · สถิติ 11,800+ · เล่น 15 รอบ',
    },
  },
  {
    id: 'neon_29',
    index: 29,
    title: 'ดาวรุ่งอาร์เคดญี่ปุ่น',
    motto: 'ทุกก้าวคือสถิติใหม่ สง่างามและแม่นยำในแบบฉบับของตัวเอง',
    subtext: 'ทุกก้าวคือสถิติใหม่ สง่างามและแม่นยำในแบบฉบับของตัวเอง',
    category: 'นักยิงมือทอง',
    primaryColor: '#fb7185',
    secondaryColor: '#38bdf8',
    glowColor: 'rgba(251, 113, 133, 0.36)',
    animationStyle: 'pulse',
    fontFamily: "'Pattaya', sans-serif",
    fontWeight: 400,
    letterSpacing: '0.04em',
    unlockRequirement: {
      minTotalPoints: 280000,
      minBestScore: 20000,
      minDiscoveredCabinets: 10,
      minUnlockedGoddesses: 8,
      label: 'สะสม 280,000 แต้ม · สถิติ 20,000+ · 10 ตู้ · 8 เทพธิดา',
    },
  },
  {
    id: 'neon_30',
    index: 30,
    title: 'มหาเศรษฐีเหรียญทอง',
    motto: 'ผู้พิชิตทุกขุมทรัพย์แห่งวิหาร เกียรติยศสูงสุดไร้ผู้เทียมทาน',
    subtext: 'ผู้พิชิตทุกขุมทรัพย์แห่งวิหาร เกียรติยศสูงสุดไร้ผู้เทียมทาน',
    category: 'นักยิงมือทอง',
    primaryColor: '#fde047',
    secondaryColor: '#f59e0b',
    glowColor: 'rgba(253, 224, 71, 0.42)',
    animationStyle: 'rainbow',
    fontFamily: "'Charmonman', cursive",
    fontWeight: 700,
    letterSpacing: '0.06em',
    unlockRequirement: {
      minTotalPoints: 450000,
      minBestScore: 28000,
      minGamesPlayed: 30,
      minDiscoveredCabinets: 10,
      minUnlockedGoddesses: 10,
      label: 'สะสม 450,000 แต้ม · สถิติ 28,000+ · 30 รอบ · 10 ตู้ · 10 เทพธิดา',
    },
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

/**
 * Evaluate strict progressive unlock conditions for a cabinet title.
 * Only starter #1 is free; higher titles require real score milestones, best-round records,
 * cabinet discoveries, goddess unlocks, and play count.
 */
export function evaluateTitleUnlock(
  title: NeonTitleDef,
  stats: TitleUnlockStats
): TitleUnlockEvaluation {
  const req = title.unlockRequirement;
  const checks: Array<{ ratio: number; missing: string | null }> = [];

  if (req.minTotalPoints > 0) {
    const ratio = Math.min(1, Math.max(0, stats.totalPoints / req.minTotalPoints));
    checks.push({
      ratio,
      missing:
        stats.totalPoints < req.minTotalPoints
          ? `แต้มสะสม ${stats.totalPoints.toLocaleString()}/${req.minTotalPoints.toLocaleString()}`
          : null,
    });
  }
  if (req.minBestScore && req.minBestScore > 0) {
    const ratio = Math.min(1, Math.max(0, stats.bestScore / req.minBestScore));
    checks.push({
      ratio,
      missing:
        stats.bestScore < req.minBestScore
          ? `สถิติรอบเดียว ${stats.bestScore.toLocaleString()}/${req.minBestScore.toLocaleString()}`
          : null,
    });
  }
  if (req.minGamesPlayed && req.minGamesPlayed > 0) {
    const ratio = Math.min(1, Math.max(0, stats.gamesPlayed / req.minGamesPlayed));
    checks.push({
      ratio,
      missing:
        stats.gamesPlayed < req.minGamesPlayed
          ? `เล่นแล้ว ${stats.gamesPlayed}/${req.minGamesPlayed} รอบ`
          : null,
    });
  }
  if (req.minDiscoveredCabinets && req.minDiscoveredCabinets > 0) {
    const ratio = Math.min(
      1,
      Math.max(0, stats.discoveredCabinetCount / req.minDiscoveredCabinets)
    );
    checks.push({
      ratio,
      missing:
        stats.discoveredCabinetCount < req.minDiscoveredCabinets
          ? `พบตู้ ${stats.discoveredCabinetCount}/${req.minDiscoveredCabinets} แบบ`
          : null,
    });
  }
  if (req.minUnlockedGoddesses && req.minUnlockedGoddesses > 0) {
    const ratio = Math.min(1, Math.max(0, stats.unlockedGoddessCount / req.minUnlockedGoddesses));
    checks.push({
      ratio,
      missing:
        stats.unlockedGoddessCount < req.minUnlockedGoddesses
          ? `เทพธิดา ${stats.unlockedGoddessCount}/${req.minUnlockedGoddesses} องค์`
          : null,
    });
  }

  if (checks.length === 0) {
    return {
      unlocked: true,
      progressPct: 100,
      requirementText: req.label,
      missingReasons: [],
    };
  }

  const missingReasons = checks.map((c) => c.missing).filter((m): m is string => m !== null);
  const avgRatio = checks.reduce((sum, c) => sum + c.ratio, 0) / checks.length;
  return {
    unlocked: missingReasons.length === 0,
    progressPct: Math.round(avgRatio * 100),
    requirementText: req.label,
    missingReasons,
  };
}

export function countUnlockedTitles(stats: TitleUnlockStats): number {
  return NEON_CABINET_TITLES.filter((t) => evaluateTitleUnlock(t, stats).unlocked).length;
}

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

/**
 * Refined, eye-friendly ambient neon palettes (softer alpha & velvet tone to eliminate harsh white glare).
 */
export const NEON_PALETTES: NeonPaletteDef[] = [
  {
    id: 'erotic_pink',
    name: 'ชมพู-ม่วงนีออนนุ่มตา',
    primary: '#e85da8',
    secondary: '#b284e8',
    tertiary: '#e8b95c',
    glowRgba: 'rgba(232, 93, 168, 0.44)',
    secondaryGlowRgba: 'rgba(168, 85, 247, 0.40)',
    horizontalGradient: 'linear-gradient(90deg, #d94b97, #a86ce8, #4ba8d8, #dca94c, #d94b97)',
    verticalGradient: 'linear-gradient(180deg, #d94b97, #9b64d8, #cc5696, #dca94c)',
    textGradient: 'linear-gradient(90deg, #f59bcc, #f4eef8, #dca4f2, #f2cc78, #ec7cb8)',
    borderGradient: 'linear-gradient(135deg, #d94b97, #9b64d8, #4ba8d8, #dca94c, #d94b97)',
  },
  {
    id: 'cyber_aqua',
    name: 'ไซเบอร์ฟ้า-ชมพูนุ่มตา',
    primary: '#38bfd8',
    secondary: '#e064a6',
    tertiary: '#818cf8',
    glowRgba: 'rgba(56, 191, 216, 0.44)',
    secondaryGlowRgba: 'rgba(224, 100, 166, 0.40)',
    horizontalGradient: 'linear-gradient(90deg, #2cb6d0, #4ea3dc, #7c84dc, #d95a9c, #2cb6d0)',
    verticalGradient: 'linear-gradient(180deg, #2cb6d0, #6872d8, #d95a9c, #2cb6d0)',
    textGradient: 'linear-gradient(90deg, #88dce8, #eef7fb, #72c4eb, #ea92c0, #88dce8)',
    borderGradient: 'linear-gradient(135deg, #2cb6d0, #6872d8, #d95a9c, #2cb6d0)',
  },
  {
    id: 'royal_gold',
    name: 'ทองอำพัน-กุหลาบละมุน',
    primary: '#e5b248',
    secondary: '#e2748b',
    tertiary: '#f3df96',
    glowRgba: 'rgba(229, 178, 72, 0.44)',
    secondaryGlowRgba: 'rgba(226, 116, 139, 0.40)',
    horizontalGradient: 'linear-gradient(90deg, #d4962c, #ebd688, #df6e86, #c95894, #d4962c)',
    verticalGradient: 'linear-gradient(180deg, #e0ac42, #ebd688, #d85a74, #e0ac42)',
    textGradient: 'linear-gradient(90deg, #f3d678, #faf4e6, #e8b85a, #ea8fa2, #f3d678)',
    borderGradient: 'linear-gradient(135deg, #e0ac42, #ebd688, #d85a74, #9b64d8, #e0ac42)',
  },
  {
    id: 'prism_rainbow',
    name: 'เรนโบว์พาสเทลนีออน',
    primary: '#e47bb2',
    secondary: '#52b5e2',
    tertiary: '#4cc49c',
    glowRgba: 'rgba(228, 123, 178, 0.44)',
    secondaryGlowRgba: 'rgba(82, 181, 226, 0.42)',
    horizontalGradient:
      'linear-gradient(90deg, #d9589d, #deb04a, #42b890, #4caad8, #a874dc, #d9589d)',
    verticalGradient:
      'linear-gradient(180deg, #d9589d, #deb04a, #42b890, #4caad8, #a874dc)',
    textGradient:
      'linear-gradient(90deg, #ef8fc2, #f1d67a, #7dd8b8, #88cef0, #d49ef0, #ef8fc2)',
    borderGradient:
      'linear-gradient(135deg, #d9589d, #deb04a, #42b890, #4caad8, #a874dc, #d9589d)',
  },
  {
    id: 'sakura_violet',
    name: 'ซากุระ-ลาเวนเดอร์นุ่มตา',
    primary: '#e678b2',
    secondary: '#c4a2e8',
    tertiary: '#7cc4e8',
    glowRgba: 'rgba(230, 120, 178, 0.44)',
    secondaryGlowRgba: 'rgba(196, 162, 232, 0.40)',
    horizontalGradient: 'linear-gradient(90deg, #df72ab, #e8a4c8, #b282dc, #74bce0, #df72ab)',
    verticalGradient: 'linear-gradient(180deg, #df72ab, #b282dc, #74bce0, #df72ab)',
    textGradient: 'linear-gradient(90deg, #f3c4dc, #f8f4fb, #eb8ec0, #d4b6f0, #b8e0f4)',
    borderGradient: 'linear-gradient(135deg, #df72ab, #e8a4c8, #b282dc, #74bce0, #df72ab)',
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

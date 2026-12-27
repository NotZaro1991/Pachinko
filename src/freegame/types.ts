export type FreeGameId =
  | 'lucky_card'
  | 'mini_slot'
  | 'mystery_box'
  | 'lucky_fishing'
  | 'lucky_wheel'
  | 'perfect_stop';

export type FreeGameTier = 'normal' | 'good' | 'great' | 'jackpot';

export interface FreeGameDefinition {
  id: FreeGameId;
  code: string;
  englishName: string;
  thaiName: string;
  shortRule: string;
  howToPlay: string;
  maxReward: number;
  accentColor: string;
  secondaryColor: string;
}

export interface FreeGameOutcome {
  roundId: string;
  gameId: FreeGameId;
  gameTitle: string;
  points: number;
  tier: FreeGameTier;
  summary: string;
  detail: string;
  createdAtMs: number;
}

export interface FreeGameHistoryRecord {
  id: string;
  roundId: string;
  userId: string;
  gameId: FreeGameId;
  gameTitle: string;
  points: number;
  tier: FreeGameTier;
  summary: string;
  createdAtMs: number;
}

export interface FreeGameScoreAwardResult {
  saved: boolean;
  duplicate?: boolean;
  updatedTotalPoints: number;
  error?: string;
}

export interface FreeGameScoreInterface {
  awardMiniGamePoints: (outcome: FreeGameOutcome) => Promise<FreeGameScoreAwardResult>;
}

export interface MiniGameModuleProps {
  roundId: string;
  disabled: boolean;
  onComplete: (outcome: FreeGameOutcome) => void;
}

export const FREE_GAME_MAX_POINTS_PER_ROUND = 1500;

export const FREE_GAMES_CATALOG: FreeGameDefinition[] = [
  {
    id: 'lucky_card',
    code: 'มินิเกม 01',
    englishName: 'ไพ่นำโชคเทพธิดา',
    thaiName: 'ไพ่นำโชค 3 ใบ',
    shortRule: 'เลือกไพ่ภาพสาวอนิเมะแบบสุ่ม 1 ใบจาก 3 ใบ ลุ้นรับแต้มพิเศษทันที',
    howToPlay: 'ภาพสาวอนิเมะบนไพ่ 3 ใบจะสุ่มเปลี่ยนไปเรื่อยๆ แตะเลือก 1 ใบเพื่อลุ้นไพ่ทองคำสูงสุด +800 แต้ม',
    maxReward: 800,
    accentColor: '#c084fc',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'mini_slot',
    code: 'มินิเกม 02',
    englishName: 'สล็อตผลไม้นีออน',
    thaiName: 'สล็อตผลไม้นีออน 3 วงล้อ',
    shortRule: 'หมุนสล็อตไอคอนผลไม้นีออน กล้วย ส้ม แอปเปิล มะพร้าว ทุเรียน และ 777 พร้อมตารางอัตราส่วน',
    howToPlay: 'กดปุ่มหมุนสล็อต 3 วงล้อ สัญลักษณ์แต่ละชนิดมีโอกาสออกต่างกัน เรียง 777 รับสูงสุด +1,200 แต้ม',
    maxReward: 1200,
    accentColor: '#fbbf24',
    secondaryColor: '#a855f7',
  },
  {
    id: 'mystery_box',
    code: 'มินิเกม 03',
    englishName: 'กล่องสมบัติปริศนา',
    thaiName: 'กล่องสมบัติปริศนา',
    shortRule: 'เปิดกล่องปริศนา 1 ใน 4 ใบ ลุ้นขุมทรัพย์ทองคำ',
    howToPlay: 'เลือกเปิดหีบสมบัติ 1 กล่องจาก 4 กล่อง ระบบจะเปิดเผยรางวัลของทุกกล่องให้ดูอย่างโปร่งใส',
    maxReward: 750,
    accentColor: '#38bdf8',
    secondaryColor: '#fbbf24',
  },
  {
    id: 'lucky_fishing',
    code: 'มินิเกม 04',
    englishName: 'ตกปลาคาร์ปนีออน',
    thaiName: 'ตกปลาคาร์ปนีออน',
    shortRule: 'เล็งจังหวะเหวี่ยงเบ็ด 5 ครั้ง ตกปลาทองและปลามังกร',
    howToPlay: 'กดปุ่มเหวี่ยงเบ็ดหรือคลิกบนบ่อเพื่อปล่อยเบ็ดจับปลาที่ว่ายผ่าน ปลาทองให้คะแนนสูงสุด (+250/ตัว)',
    maxReward: 1200,
    accentColor: '#22d3ee',
    secondaryColor: '#3b82f6',
  },
  {
    id: 'lucky_wheel',
    code: 'มินิเกม 05',
    englishName: 'วงล้อโบนัสนีออน',
    thaiName: 'วงล้อโบนัสนีออน',
    shortRule: 'หมุนวงล้อโบนัส 8 ช่อง ลุ้นแจ็กพอต +1,000 แต้ม',
    howToPlay: 'กดปุ่มหมุนวงล้อ วงล้อจะหมุนและชะลอหยุดตรงช่องรางวัลจริงตามเข็มชี้ด้านบน',
    maxReward: 1000,
    accentColor: '#a855f7',
    secondaryColor: '#fbbf24',
  },
  {
    id: 'perfect_stop',
    code: 'มินิเกม 06',
    englishName: 'จับจังหวะหยุดเป๊ะ',
    thaiName: 'จับจังหวะหยุดเป๊ะ',
    shortRule: 'กดหยุดแถบแสงให้ตรงเป้าทองกลางจอ',
    howToPlay: 'กดเริ่มเพื่อให้แถบแสงวิ่ง จากนั้นกดหยุดให้ใกล้โซนทองตรงกลางมากที่สุด',
    maxReward: 800,
    accentColor: '#fbbf24',
    secondaryColor: '#22d3ee',
  },
];

export const FREE_GAME_MAP: Record<FreeGameId, FreeGameDefinition> = FREE_GAMES_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FreeGameId, FreeGameDefinition>
);

export function createFreeGameRoundId(gameId: FreeGameId): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `fg_${gameId}_${Date.now()}_${rand}`;
}

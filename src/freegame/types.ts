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
  previousTotalPoints: number;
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

export const FREE_GAME_MAX_REWARD_MAP: Record<FreeGameId, number> = {
  lucky_card: 800,
  mini_slot: 1200,
  mystery_box: 750,
  lucky_fishing: 1200,
  lucky_wheel: 1000,
  perfect_stop: 800,
};

export const FREE_GAME_MAX_POINTS_PER_ROUND = 1200;

export const FREE_GAMES_CATALOG: FreeGameDefinition[] = [
  {
    id: 'lucky_card',
    code: 'มินิเกมที่ 1',
    englishName: 'LUCKY 3 CARDS',
    thaiName: 'ไพ่นำโชค 3 ใบ',
    shortRule: 'เลือกไพ่ภาพสาวอนิเมะแบบสุ่ม 1 ใบจาก 3 ใบ ลุ้นรับแต้มพิเศษทันที',
    howToPlay: 'เลือกเปิดไพ่คว่ำหน้า 1 ใบจาก 3 ใบ ลุ้นการ์ดเทพธิดาอนิเมะระดับ JACKPOT สูงสุด +800 แต้ม',
    maxReward: 800,
    accentColor: '#f472b6',
    secondaryColor: '#a855f7',
  },
  {
    id: 'mini_slot',
    code: 'มินิเกมที่ 2',
    englishName: 'NEON FRUIT SLOT',
    thaiName: 'สล็อตผลไม้นีออน 3 วงล้อ',
    shortRule: 'หมุนสล็อตไอคอนผลไม้นีออน กล้วย ส้ม แอปเปิล มะพร้าว ทุเรียน และ 777 พร้อมตารางอัตราส่วน',
    howToPlay: 'กด SPIN หมุนสล็อต 3 วงล้อ เรียง 777 ครบ 3 ช่องรับทันที +1,200 แต้ม',
    maxReward: 1200,
    accentColor: '#fbbf24',
    secondaryColor: '#ec4899',
  },
  {
    id: 'mystery_box',
    code: 'มินิเกมที่ 3',
    englishName: 'MYSTERY TREASURE BOX',
    thaiName: 'กล่องสมบัติปริศนา',
    shortRule: 'เปิดกล่องปริศนา 1 ใน 4 ใบ ลุ้นขุมทรัพย์ทองคำ',
    howToPlay: 'เลือกเปิดหีบสมบัติ 1 กล่องจาก 4 สี (ทอง น้ำเงิน ม่วง เขียว) ลุ้นกล่องเพชรสูงสุด +750 แต้ม',
    maxReward: 750,
    accentColor: '#38bdf8',
    secondaryColor: '#a855f7',
  },
  {
    id: 'lucky_fishing',
    code: 'มินิเกมที่ 4',
    englishName: 'NEON KOI FISHING',
    thaiName: 'ตกปลาคาร์ปนีออน',
    shortRule: 'เล็งจังหวะเหวี่ยงเบ็ด 5 ครั้ง ตกปลาทองและปลามังกร',
    howToPlay: 'เหวี่ยงเบ็ด 5 ครั้งต่อรอบ ลุ้นตกปลาคาร์ปหายาก (+200) และปลามังกร (+400) รวมสูงสุด +1,200 แต้ม',
    maxReward: 1200,
    accentColor: '#22d3ee',
    secondaryColor: '#3b82f6',
  },
  {
    id: 'lucky_wheel',
    code: 'มินิเกมที่ 5',
    englishName: 'NEON BONUS WHEEL',
    thaiName: 'วงล้อโบนัสนีออน',
    shortRule: 'หมุนวงล้อโบนัส 8 ช่อง ลุ้นแจ็กพอต +1,000 แต้ม',
    howToPlay: 'กด SPIN หมุนวงล้อ 8 ช่อง ชะลอหยุดตรงช่องจริงตามเข็มชี้ ลุ้น JACKPOT +1,000 แต้ม',
    maxReward: 1000,
    accentColor: '#c084fc',
    secondaryColor: '#fbbf24',
  },
  {
    id: 'perfect_stop',
    code: 'มินิเกมที่ 6',
    englishName: 'PERFECT TIMING STOP',
    thaiName: 'จับจังหวะหยุดเป๊ะ',
    shortRule: 'กดหยุดแถบแสงให้ตรงเป้าทองกลางจอ',
    howToPlay: 'กด STOP หรือแป้นเว้นวรรค หยุดแถบแสงให้ตรงดาวทองกลางจอระดับ PERFECT รับ +800 แต้ม',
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

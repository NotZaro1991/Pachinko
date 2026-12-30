import type { EnvironmentWorldId, QualityPreset } from '../types/game';

export type LivingBackgroundId = EnvironmentWorldId;
export type ResolvedQualityTier = 'high' | 'medium' | 'low';

export interface QualityProfile {
  tier: ResolvedQualityTier;
  label: string;
  targetFps: number;
  maxPixelRatio: number;
  particleMultiplier: number;
  creatureMultiplier: number;
  useWebGL: boolean;
  useEnvMap: boolean;
  useLightShafts: boolean;
  antialias: boolean;
}

export interface LivingBackgroundDefinition {
  id: LivingBackgroundId;
  code: string;
  nameEn: string;
  nameTh: string;
  subtitle: string;
  moodTags: string[];
  accentColor: string;
  secondaryColor: string;
  bgGradient: string;
  fogHex: number;
  ambientHighlights: string[];
}

export interface PerformanceSnapshot {
  fps: number;
  avgFrameMs: number;
  tier: ResolvedQualityTier;
  preset: QualityPreset;
  isSoftwareGl: boolean;
  activeSceneId: LivingBackgroundId;
  drawCalls: number;
  triangles: number;
}

export const LIVING_BACKGROUND_STORAGE_KEY = 'goddess_pachinko_living_bg_v1';
export const DEFAULT_LIVING_BACKGROUND_ID: LivingBackgroundId = 'aquarium';

export const QUALITY_PROFILES: Record<ResolvedQualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    label: 'HIGH',
    targetFps: 60,
    maxPixelRatio: 1.75,
    particleMultiplier: 1.0,
    creatureMultiplier: 1.0,
    useWebGL: true,
    useEnvMap: true,
    useLightShafts: true,
    antialias: true,
  },
  medium: {
    tier: 'medium',
    label: 'MEDIUM',
    targetFps: 45,
    maxPixelRatio: 1.25,
    particleMultiplier: 0.55,
    creatureMultiplier: 0.65,
    useWebGL: true,
    useEnvMap: true,
    useLightShafts: false,
    antialias: false,
  },
  low: {
    tier: 'low',
    label: 'LOW',
    targetFps: 30,
    maxPixelRatio: 1.0,
    particleMultiplier: 0.3,
    creatureMultiplier: 0.35,
    useWebGL: false,
    useEnvMap: false,
    useLightShafts: false,
    antialias: false,
  },
};

export const LIVING_BACKGROUNDS: LivingBackgroundDefinition[] = [
  {
    id: 'aquarium',
    code: '01',
    nameEn: 'Neon Deep Aquarium',
    nameTh: 'อะควาเรียมทะเลลึกนีออน',
    subtitle: 'ฝูงปลานีออน แมงกะพรุนเรืองแสง แนวปะการังลึก และฟองอากาศลอยช้าๆ ใต้ลำแสงผิวน้ำ',
    moodTags: ['ทะเลลึก', 'เรืองแสงนุ่มนวล', 'ฟองอากาศ'],
    accentColor: '#38bdf8',
    secondaryColor: '#22d3ee',
    bgGradient:
      'radial-gradient(ellipse at 50% 18%, #0c3b5e 0%, #061c36 46%, #030b1a 100%)',
    fogHex: 0x05152b,
    ambientHighlights: ['ฝูงปลาแหวกว่าย 3 มิติ', 'แมงกะพรุนโปร่งแสง', 'ลำแสงผิวน้ำนุ่มนวล'],
  },
  {
    id: 'sakura',
    code: '02',
    nameEn: 'Sakura Moonlight Shrine',
    nameTh: 'ศาลเจ้าซากุระใต้แสงจันทร์',
    subtitle: 'ซุ้มประตูโทริอิ โคมหินศาลเจ้า จันทร์เพ็ญส่องนวล และกลีบซากุระโปรยปรายอย่างสงบ',
    moodTags: ['ซากุระยามค่ำ', 'แสงจันทร์', 'ศาลเจ้าญี่ปุ่น'],
    accentColor: '#f472b6',
    secondaryColor: '#c084fc',
    bgGradient:
      'radial-gradient(ellipse at 52% 20%, #3d1847 0%, #1c0c2b 48%, #090512 100%)',
    fogHex: 0x160b24,
    ambientHighlights: ['ซุ้มโทริอิและโคมหิน', 'กลีบซากุระล่องลอย', 'หมอกแสงจันทร์นุ่มตา'],
  },
  {
    id: 'ocean',
    code: '03',
    nameEn: 'Azure Ocean Paradise',
    nameTh: 'มหาสมุทรสีครามสวรรค์',
    subtitle: 'น้ำทะเลสีครามใส พื้นทรายลายคลื่นแสง กระเบนราหูและฝูงปลาแนวปะการังว่ายผ่านช้าๆ',
    moodTags: ['ครามใส', 'กระเบนราหู', 'คลื่นแสงใต้น้ำ'],
    accentColor: '#2dd4bf',
    secondaryColor: '#38bdf8',
    bgGradient:
      'radial-gradient(ellipse at 48% 14%, #0f4f64 0%, #072c42 48%, #031220 100%)',
    fogHex: 0x062336,
    ambientHighlights: ['กระเบนราหูร่อนช้าๆ', 'คลื่นแสงสะท้อนผืนน้ำ', 'ฟองคลื่นทะเลคราม'],
  },
  {
    id: 'crystal',
    code: '04',
    nameEn: 'Mystic Crystal Realm',
    nameTh: 'ดินแดนคริสตัลเร้นลับ',
    subtitle: 'เสาผลึกอเมทิสต์และไพลินลอยกลางเวหา วงแหวนรูนหมุนช้า และละอองแสงออโรร่า',
    moodTags: ['ผลึกคริสตัล', 'วงแหวนเวท', 'ออโรร่า'],
    accentColor: '#a78bfa',
    secondaryColor: '#38bdf8',
    bgGradient:
      'radial-gradient(ellipse at 50% 24%, #2c1657 0%, #140b30 50%, #060414 100%)',
    fogHex: 0x100826,
    ambientHighlights: ['แท่งคริสตัลลอย 3 มิติ', 'วงแหวนเรขาคณิตศักดิ์สิทธิ์', 'ละอองแสงปริซึม'],
  },
  {
    id: 'festival',
    code: '05',
    nameEn: 'Golden Lantern Festival',
    nameTh: 'เทศกาลโคมทองคำ',
    subtitle: 'โคมลอยญี่ปุ่นสีทองอร่ามลอยขึ้นฟ้าอย่างนุ่มนวลเหนือเงาสะพานและประกายไฟอุ่นตา',
    moodTags: ['โคมลอยทองคำ', 'ค่ำคืนเทศกาล', 'อบอุ่นสบายตา'],
    accentColor: '#fbbf24',
    secondaryColor: '#fb7185',
    bgGradient:
      'radial-gradient(ellipse at 50% 24%, #422214 0%, #1e0e18 50%, #0a050c 100%)',
    fogHex: 0x180c12,
    ambientHighlights: ['โคมกระดาษทองคำลอยช้าๆ', 'ประกายไฟอุ่นล่องลอย', 'ท้องฟ้ายามค่ำคืนญี่ปุ่น'],
  },
];

export const LIVING_BACKGROUND_MAP: Record<LivingBackgroundId, LivingBackgroundDefinition> =
  LIVING_BACKGROUNDS.reduce(
    (acc, bg) => {
      acc[bg.id] = bg;
      return acc;
    },
    {} as Record<LivingBackgroundId, LivingBackgroundDefinition>
  );

export function isLivingBackgroundId(value: unknown): value is LivingBackgroundId {
  return typeof value === 'string' && value in LIVING_BACKGROUND_MAP;
}

export function loadSavedLivingBackgroundId(): LivingBackgroundId {
  if (typeof window === 'undefined') return DEFAULT_LIVING_BACKGROUND_ID;
  try {
    const saved = window.localStorage.getItem(LIVING_BACKGROUND_STORAGE_KEY);
    if (isLivingBackgroundId(saved)) {
      return saved;
    }
  } catch {
    // ignore storage restrictions
  }
  return DEFAULT_LIVING_BACKGROUND_ID;
}

export function saveLivingBackgroundId(id: LivingBackgroundId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVING_BACKGROUND_STORAGE_KEY, id);
  } catch {
    // ignore storage restrictions
  }
}

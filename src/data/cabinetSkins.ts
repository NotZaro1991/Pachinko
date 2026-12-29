export type CabinetSkinId =
  | 'skin_01'
  | 'skin_02'
  | 'skin_03'
  | 'skin_04'
  | 'skin_05'
  | 'skin_06'
  | 'skin_07'
  | 'skin_08'
  | 'skin_09'
  | 'skin_10';

export interface CabinetSkinViewport {
  /** Percentage from left edge of the 864x1152 cabinet frame */
  left: number;
  /** Percentage from top edge of the 864x1152 cabinet frame */
  top: number;
  /** Width percentage of the live playfield cutout */
  width: number;
  /** Height percentage of the live playfield cutout */
  height: number;
}

export interface CabinetSkinDef {
  id: CabinetSkinId;
  code: string;
  name: string;
  thaiName: string;
  subtitle: string;
  imagePath: string;
  accentColor: string;
  secondaryColor: string;
  glowRgba: string;
  /** Exact measured playfield cutout rect inside the 864x1152 (3:4) skin image */
  viewport: CabinetSkinViewport;
}

export const CABINET_SKIN_NATIVE_WIDTH = 864;
export const CABINET_SKIN_NATIVE_HEIGHT = 1152;
export const CABINET_SKIN_STORAGE_KEY = 'pachinko_cabinet_skin_v1';
export const DEFAULT_CABINET_SKIN_ID: CabinetSkinId = 'skin_01';

/**
 * 10 Official Pachinko Cabinet Skins (Skin 01 – Skin 10).
 * Viewport coordinates were measured pixel-by-pixel from each original 864x1152 WebP asset
 * with a ~0.22% (~1.9px) inner-edge bleed to eliminate antialiased white fringes cleanly.
 */
export const CABINET_SKINS: CabinetSkinDef[] = [
  {
    id: 'skin_01',
    code: 'Skin 01',
    name: 'Summer Bikini Festival',
    thaiName: 'เทศกาลซัมเมอร์บีช',
    subtitle: 'Summer Beach Edition',
    imagePath: '/assets/aistudio/1_77acfe0c.webp',
    accentColor: '#38bdf8',
    secondaryColor: '#fbbf24',
    glowRgba: 'rgba(56, 189, 248, 0.36)',
    viewport: { left: 26.17, top: 26.95, width: 47.66, height: 54.78 },
  },
  {
    id: 'skin_02',
    code: 'Skin 02',
    name: 'Matsuri Festival',
    thaiName: 'เทศกาลมัตสึริยามค่ำคืน',
    subtitle: 'Matsuri Nights Edition',
    imagePath: '/assets/aistudio/2_7df01bde.webp',
    accentColor: '#fb7185',
    secondaryColor: '#fbbf24',
    glowRgba: 'rgba(251, 113, 133, 0.36)',
    viewport: { left: 27.21, top: 28.43, width: 45.58, height: 53.22 },
  },
  {
    id: 'skin_03',
    code: 'Skin 03',
    name: 'Golden Qipao',
    thaiName: 'กี่เพ้าทองคำมหามงคล',
    subtitle: 'Spring Festival Edition',
    imagePath: '/assets/aistudio/3_a1a451f2.webp',
    accentColor: '#f59e0b',
    secondaryColor: '#ef4444',
    glowRgba: 'rgba(245, 158, 11, 0.38)',
    viewport: { left: 26.98, top: 27.38, width: 46.04, height: 56.43 },
  },
  {
    id: 'skin_04',
    code: 'Skin 04',
    name: 'Halloween Night',
    thaiName: 'ค่ำคืนฮาโลวีนต้องมนต์',
    subtitle: 'Spooky Night Edition',
    imagePath: '/assets/aistudio/4_5c326b68.webp',
    accentColor: '#a855f7',
    secondaryColor: '#f97316',
    glowRgba: 'rgba(168, 85, 247, 0.38)',
    viewport: { left: 23.16, top: 22.52, width: 53.68, height: 61.64 },
  },
  {
    id: 'skin_05',
    code: 'Skin 05',
    name: 'Christmas Holiday',
    thaiName: 'คริสต์มาสซานต้าฮอลิเดย์',
    subtitle: 'Santa Bikini Edition',
    imagePath: '/assets/aistudio/5_8f9d601e.webp',
    accentColor: '#ef4444',
    secondaryColor: '#fde047',
    glowRgba: 'rgba(239, 68, 68, 0.36)',
    viewport: { left: 24.43, top: 25.56, width: 51.02, height: 57.64 },
  },
  {
    id: 'skin_06',
    code: 'Skin 06',
    name: 'Sakura Festival',
    thaiName: 'เทศกาลซากุระผลิบาน',
    subtitle: 'Sakura Bloom Edition',
    imagePath: '/assets/aistudio/6_78e7ef70.webp',
    accentColor: '#f472b6',
    secondaryColor: '#fbcfe8',
    glowRgba: 'rgba(244, 114, 182, 0.38)',
    viewport: { left: 23.04, top: 25.56, width: 54.84, height: 57.64 },
  },
  {
    id: 'skin_07',
    code: 'Skin 07',
    name: 'Valentine Bunny',
    thaiName: 'วาเลนไทน์บันนี่สุดหวาน',
    subtitle: 'Be My Valentine Edition',
    imagePath: '/assets/aistudio/7_d2acdc01.webp',
    accentColor: '#ec4899',
    secondaryColor: '#fb7185',
    glowRgba: 'rgba(236, 72, 153, 0.38)',
    viewport: { left: 22.35, top: 25.04, width: 55.3, height: 57.56 },
  },
  {
    id: 'skin_08',
    code: 'Skin 08',
    name: 'Cyberpunk Beach',
    thaiName: 'ไซเบอร์พังก์นีออนบีช',
    subtitle: 'Neon Pachinko Edition',
    imagePath: '/assets/aistudio/8_2fa9fe17.webp',
    accentColor: '#22d3ee',
    secondaryColor: '#e879f9',
    glowRgba: 'rgba(34, 211, 238, 0.4)',
    viewport: { left: 24.55, top: 25.04, width: 50.9, height: 59.12 },
  },
  {
    id: 'skin_09',
    code: 'Skin 09',
    name: 'Autumn Onsen',
    thaiName: 'ออนเซ็นฤดูใบไม้ร่วง',
    subtitle: 'Autumn Warmth Edition',
    imagePath: '/assets/aistudio/9_fa4d2511.webp',
    accentColor: '#f97316',
    secondaryColor: '#fbbf24',
    glowRgba: 'rgba(249, 115, 22, 0.36)',
    viewport: { left: 25.59, top: 25.39, width: 48.82, height: 56.6 },
  },
  {
    id: 'skin_10',
    code: 'Skin 10',
    name: 'Pool Party',
    thaiName: 'พูลปาร์ตี้ทรอปิคอล',
    subtitle: 'Tropical Splash Edition',
    imagePath: '/assets/aistudio/10_04fbcedd.webp',
    accentColor: '#06b6d4',
    secondaryColor: '#f472b6',
    glowRgba: 'rgba(6, 182, 212, 0.38)',
    viewport: { left: 24.32, top: 27.73, width: 51.37, height: 53.48 },
  },
];

export const CABINET_SKIN_MAP: Record<CabinetSkinId, CabinetSkinDef> = CABINET_SKINS.reduce(
  (acc, skin) => {
    acc[skin.id] = skin;
    return acc;
  },
  {} as Record<CabinetSkinId, CabinetSkinDef>
);

export function getCabinetSkinById(id: string | null | undefined): CabinetSkinDef {
  if (id && id in CABINET_SKIN_MAP) {
    return CABINET_SKIN_MAP[id as CabinetSkinId];
  }
  return CABINET_SKIN_MAP[DEFAULT_CABINET_SKIN_ID];
}

export function loadSavedCabinetSkinId(): CabinetSkinId {
  if (typeof window === 'undefined') return DEFAULT_CABINET_SKIN_ID;
  try {
    const raw = window.localStorage.getItem(CABINET_SKIN_STORAGE_KEY);
    if (raw && raw in CABINET_SKIN_MAP) {
      return raw as CabinetSkinId;
    }
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_CABINET_SKIN_ID;
}

export function saveCabinetSkinId(id: CabinetSkinId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CABINET_SKIN_STORAGE_KEY, id);
  } catch {
    // ignore storage access issues
  }
}

let preloaded = false;
const preloadedImages: HTMLImageElement[] = [];

/**
 * Preloads all 10 cabinet skin WebP assets once so switching skins mid-game
 * transitions smoothly over 300ms with zero network stutter or blank flash.
 */
export function preloadCabinetSkins(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  for (const skin of CABINET_SKINS) {
    const img = new Image();
    img.decoding = 'async';
    img.src = skin.imagePath;
    preloadedImages.push(img);
  }
}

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
  /** Percentage from left edge of the flush-cropped cabinet frame */
  left: number;
  /** Percentage from top edge of the flush-cropped cabinet frame */
  top: number;
  /** Width percentage of the live playfield cutout */
  width: number;
  /** Height percentage of the live playfield cutout */
  height: number;
}

export interface CabinetSkinCrop {
  /** CSS left offset (%) to align artwork edge flush to frame left */
  left: number;
  /** CSS top offset (%) to align artwork edge flush to frame top */
  top: number;
  /** CSS width (%) of original 864px image inside flush-cropped container */
  width: number;
  /** CSS height (%) of original 1152px image inside flush-cropped container */
  height: number;
  /** Exact cropped pixel width for distortion-free aspect ratio */
  aspectW: number;
  /** Exact cropped pixel height for distortion-free aspect ratio */
  aspectH: number;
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
  /** Exact outer-margin crop so every skin sits 100% flush to all 4 corners of the frame */
  imageCrop: CabinetSkinCrop;
  /** Expanded playfield viewport rect inside the flush-cropped skin container */
  viewport: CabinetSkinViewport;
}

export const CABINET_SKIN_NATIVE_WIDTH = 864;
export const CABINET_SKIN_NATIVE_HEIGHT = 1152;
export const CABINET_SKIN_STORAGE_KEY = 'pachinko_cabinet_skin_v1';
export const DEFAULT_CABINET_SKIN_ID: CabinetSkinId = 'skin_01';

/**
 * 10 Official Pachinko Cabinet Skins (Skin 01 – Skin 10).
 * Each skin defines exact outer-border flush crop (`imageCrop`) so artwork sits flush
 * to all 4 frame corners with zero dark outer padding, plus an enlarged symmetric
 * playfield viewport (`viewport`) maximizing the inner board area cleanly.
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
    imageCrop: { left: -4.96, top: -3.56, width: 109.92, height: 105.3, aspectW: 786, aspectH: 1094 },
    viewport: { left: 22.01, top: 23.77, width: 55.98, height: 59.78 },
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
    imageCrop: { left: -1.55, top: -0.7, width: 103.1, height: 100.7, aspectW: 838, aspectH: 1144 },
    viewport: { left: 24.82, top: 26.92, width: 50.36, height: 55.59 },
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
    imageCrop: { left: 0, top: 0, width: 100, height: 100, aspectW: 864, aspectH: 1152 },
    viewport: { left: 25.35, top: 26.39, width: 49.31, height: 58.42 },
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
    imageCrop: { left: -2.81, top: -1.79, width: 105.62, height: 102.86, aspectW: 818, aspectH: 1120 },
    viewport: { left: 19.68, top: 20.36, width: 60.64, height: 65.45 },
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
    imageCrop: { left: -2.55, top: -2.4, width: 105.11, height: 102.4, aspectW: 822, aspectH: 1125 },
    viewport: { left: 21.41, top: 22.76, width: 57.06, height: 61.07 },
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
    imageCrop: { left: -2.18, top: 0, width: 104.47, height: 100, aspectW: 827, aspectH: 1152 },
    viewport: { left: 20.19, top: 24.57, width: 60.7, height: 59.64 },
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
    imageCrop: { left: -1.8, top: -1.24, width: 103.47, height: 102.31, aspectW: 835, aspectH: 1126 },
    viewport: { left: 19.64, top: 23.36, width: 60.6, height: 60.92 },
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
    imageCrop: { left: -3.73, top: -3.41, width: 107.46, height: 103.41, aspectW: 804, aspectH: 1114 },
    viewport: { left: 20.9, top: 21.45, width: 58.21, height: 63.2 },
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
    imageCrop: { left: -1.43, top: 0, width: 102.86, height: 101.68, aspectW: 840, aspectH: 1133 },
    viewport: { left: 23.21, top: 24.8, width: 53.57, height: 59.58 },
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
    imageCrop: { left: -4.01, top: -1.86, width: 108.14, height: 101.86, aspectW: 799, aspectH: 1131 },
    viewport: { left: 20.53, top: 25.38, width: 59.07, height: 56.5 },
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

/**
 * Picks a random cabinet skin guaranteed to be different from the current skin
 * so every new game displays a fresh cabinet frame around the playfield.
 */
export function pickNextRandomCabinetSkinId(currentId: CabinetSkinId): CabinetSkinId {
  const candidates = CABINET_SKINS.filter((skin) => skin.id !== currentId);
  if (candidates.length === 0) return currentId;
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index].id;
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

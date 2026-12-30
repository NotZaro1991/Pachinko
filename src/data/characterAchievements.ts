import { FIVE_GODDESSES, GODDESS_MAP } from './characters';
import {
  countUnlockedGallery13,
  getReadSceneCountForCharacter,
} from './goddessGallery13';
import type { CharacterId, PlayerProfile } from '../types/game';

export type AchievementTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Mythic';

export type AchievementCategory =
  | 'ปาจิงโกะและคะแนน'
  | 'ลูกเหล็กและคอมโบ'
  | 'ฟีเวอร์และอภิสิทธิ์'
  | 'คลังภาพ 13 มุม'
  | 'นิยายและความผูกพัน';

export interface CharacterAchievementItem {
  id: string;
  characterId: CharacterId;
  order: number; // 1..15
  code: string; // '01'..'15'
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  rewardBadgeTitle: string;
  bonusPoints: number;
  current: number;
  target: number;
  progressPercent: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface CharacterAchievementInteractionStore {
  viewedBioIds: CharacterId[];
  viewedGraphIds: CharacterId[];
  viewedGallerySlots: Record<string, number[]>; // characterId -> slot indices viewed
  claimedAchievementIds: string[];
  manualUnlockedIds: string[];
}

const STORAGE_KEY = 'jbp_char_achievements_v1';

function defaultInteractionStore(): CharacterAchievementInteractionStore {
  return {
    viewedBioIds: [],
    viewedGraphIds: [],
    viewedGallerySlots: {},
    claimedAchievementIds: [],
    manualUnlockedIds: [],
  };
}

export function loadAchievementStore(): CharacterAchievementInteractionStore {
  if (typeof window === 'undefined') return defaultInteractionStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultInteractionStore();
    const parsed = JSON.parse(raw) as Partial<CharacterAchievementInteractionStore>;
    return {
      viewedBioIds: Array.isArray(parsed.viewedBioIds) ? parsed.viewedBioIds : [],
      viewedGraphIds: Array.isArray(parsed.viewedGraphIds) ? parsed.viewedGraphIds : [],
      viewedGallerySlots:
        parsed.viewedGallerySlots && typeof parsed.viewedGallerySlots === 'object'
          ? parsed.viewedGallerySlots
          : {},
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
        ? parsed.claimedAchievementIds
        : [],
      manualUnlockedIds: Array.isArray(parsed.manualUnlockedIds) ? parsed.manualUnlockedIds : [],
    };
  } catch {
    return defaultInteractionStore();
  }
}

export function saveAchievementStore(store: CharacterAchievementInteractionStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function recordCharacterBioViewed(characterId: CharacterId): CharacterAchievementInteractionStore {
  const store = loadAchievementStore();
  if (!store.viewedBioIds.includes(characterId)) {
    store.viewedBioIds = [...store.viewedBioIds, characterId];
    saveAchievementStore(store);
  }
  return store;
}

export function recordCharacterGraphViewed(characterId: CharacterId): CharacterAchievementInteractionStore {
  const store = loadAchievementStore();
  if (!store.viewedGraphIds.includes(characterId)) {
    store.viewedGraphIds = [...store.viewedGraphIds, characterId];
    saveAchievementStore(store);
  }
  return store;
}

export function recordGallerySlotViewed(
  characterId: CharacterId,
  slotIndex: number
): CharacterAchievementInteractionStore {
  const store = loadAchievementStore();
  const prev = store.viewedGallerySlots[characterId] ?? [];
  if (!prev.includes(slotIndex)) {
    store.viewedGallerySlots = {
      ...store.viewedGallerySlots,
      [characterId]: [...prev, slotIndex],
    };
    saveAchievementStore(store);
  }
  return store;
}

export function claimCharacterAchievement(
  achievementId: string
): CharacterAchievementInteractionStore {
  const store = loadAchievementStore();
  if (!store.claimedAchievementIds.includes(achievementId)) {
    store.claimedAchievementIds = [...store.claimedAchievementIds, achievementId];
    saveAchievementStore(store);
  }
  return store;
}

export function getCharacterAchievements(
  characterId: CharacterId,
  profile: PlayerProfile,
  storeOverride?: CharacterAchievementInteractionStore
): CharacterAchievementItem[] {
  const goddess = GODDESS_MAP[characterId] || FIVE_GODDESSES[0];
  const store = storeOverride ?? loadAchievementStore();
  const readScenes = getReadSceneCountForCharacter(characterId, profile.uid);
  const unlockedImages = countUnlockedGallery13(characterId, profile);
  const viewedImages = (store.viewedGallerySlots[characterId] ?? []).length;
  const viewedBio = store.viewedBioIds.includes(characterId);
  const viewedGraph = store.viewedGraphIds.includes(characterId);
  const isSelected = profile.selectedCharacterId === characterId;

  const makeItem = (
    order: number,
    title: string,
    description: string,
    category: AchievementCategory,
    tier: AchievementTier,
    rewardBadgeTitle: string,
    bonusPoints: number,
    current: number,
    target: number,
    forceUnlocked = false
  ): CharacterAchievementItem => {
    const id = `ach_${characterId}_${String(order).padStart(2, '0')}`;
    const safeCurrent = Math.max(0, current);
    const unlocked =
      forceUnlocked || safeCurrent >= target || store.manualUnlockedIds.includes(id);
    const progressPercent = unlocked
      ? 100
      : Math.min(99, Math.round((safeCurrent / Math.max(1, target)) * 100));
    const claimed = store.claimedAchievementIds.includes(id);

    return {
      id,
      characterId,
      order,
      code: String(order).padStart(2, '0'),
      title,
      description,
      category,
      tier,
      rewardBadgeTitle,
      bonusPoints,
      current: Math.min(safeCurrent, target),
      target,
      progressPercent,
      unlocked,
      claimed,
    };
  };

  return [
    // 1..3: ปาจิงโกะและคะแนน (Gameplay & Score)
    makeItem(
      1,
      `คำทักทายแรกจาก${goddess.name}`,
      `เลือก${goddess.name}เป็นเทพธิดาประจำตู้ หรือเล่นเกมครบ 1 รอบ`,
      'ปาจิงโกะและคะแนน',
      'Bronze',
      `ผู้ติดตามแห่ง${goddess.name}`,
      250,
      isSelected || profile.sessionsPlayed >= 1 ? 1 : 0,
      1
    ),
    makeItem(
      2,
      `ผู้เชี่ยวชาญตู้แห่ง${goddess.element}`,
      `สะสมคะแนนรวมครบ 5,000 แต้ม หรือทำสถิติรอบเดียว 1,500 แต้ม`,
      'ปาจิงโกะและคะแนน',
      'Silver',
      `ผู้พิชิต${goddess.element}`,
      600,
      Math.max(profile.totalPoints, profile.bestScore >= 1500 ? 5000 : 0),
      5000
    ),
    makeItem(
      3,
      `มหาตำนานโชคลาภของ${goddess.name}`,
      `สะสมคะแนนรวมครบ 25,000 แต้ม เพื่อครองมงกุฎแห่ง${goddess.title}`,
      'ปาจิงโกะและคะแนน',
      'Gold',
      `ราชันย์โชคลาภ · ${goddess.name}`,
      1500,
      profile.totalPoints,
      25000
    ),

    // 4..6: ลูกเหล็กและคอมโบ (Balls & Volume)
    makeItem(
      4,
      `เสียงหมุดแรกของ${goddess.name}`,
      `ยิงลูกเหล็กสะสมครบ 25 ลูกเพื่อปลุกจังหวะแห่งโชคชะตา`,
      'ลูกเหล็กและคอมโบ',
      'Bronze',
      'นักยิงมือใหม่',
      200,
      profile.totalBallsLaunched,
      25
    ),
    makeItem(
      5,
      `พายุลูกเหล็กสาย${goddess.element}`,
      `ยิงลูกเหล็กสะสมครบ 150 ลูกอย่างต่อเนื่อง`,
      'ลูกเหล็กและคอมโบ',
      'Silver',
      'พายุลูกเหล็ก',
      750,
      profile.totalBallsLaunched,
      150
    ),
    makeItem(
      6,
      `จ้าวลูกเหล็กนิรันดร์แห่ง${goddess.name}`,
      `ยิงลูกเหล็กสะสมครบ 500 ลูก พร้อมบันทึกสถิติระดับปรมาจารย์`,
      'ลูกเหล็กและคอมโบ',
      'Platinum',
      'ปรมาจารย์ปาจิงโกะ',
      2000,
      profile.totalBallsLaunched,
      500
    ),

    // 7..9: ฟีเวอร์และอภิสิทธิ์ (Fever & Super Fever)
    makeItem(
      7,
      `ปลุกออร่าฟีเวอร์ของ${goddess.name}`,
      `เข้าสู่โหมด FEVER สำเร็จอย่างน้อย 1 ครั้ง`,
      'ฟีเวอร์และอภิสิทธิ์',
      'Silver',
      'ผู้จุดประกายฟีเวอร์',
      500,
      profile.feverCount,
      1
    ),
    makeItem(
      8,
      `คลื่นฟีเวอร์สะท้านวิหาร`,
      `เข้าสู่โหมด FEVER สะสมครบ 5 ครั้ง`,
      'ฟีเวอร์และอภิสิทธิ์',
      'Gold',
      'ผู้ครองคลื่นฟีเวอร์',
      1200,
      profile.feverCount,
      5
    ),
    makeItem(
      9,
      `อภิสิทธิ์ซูเปอร์ฟีเวอร์ · ${goddess.name}`,
      `ก้าวเข้าสู่โหมด SUPER FEVER อย่างน้อย 1 ครั้ง`,
      'ฟีเวอร์และอภิสิทธิ์',
      'Platinum',
      `คู่บุญซูเปอร์ฟีเวอร์`,
      2500,
      profile.superFeverCount,
      1
    ),

    // 10..12: คลังภาพ 13 มุม (13-Image Gallery Mastery)
    makeItem(
      10,
      `อัลบั้มแรกแห่ง${goddess.name}`,
      `ปลดล็อกหรือเปิดชมภาพในแกลเลอรีของ${goddess.name} ครบ 5 จาก 13 ภาพ`,
      'คลังภาพ 13 มุม',
      'Bronze',
      'นักสะสมภาพเทพธิดา',
      300,
      Math.max(unlockedImages, viewedImages),
      5
    ),
    makeItem(
      11,
      `แฟ้มภาพส่วนตัว 9 มุมมอง`,
      `ปลดล็อกภาพอัปเดตของ${goddess.name} ครบ 9 จาก 13 ภาพ`,
      'คลังภาพ 13 มุม',
      'Gold',
      'ภัณฑารักษ์ส่วนตัว',
      1000,
      unlockedImages,
      9
    ),
    makeItem(
      12,
      `มหาสมบัติครบ 13 ภาพสมบูรณ์`,
      `ปลดล็อกภาพอัปเดตครบทั้งหมด 13/13 ภาพของ${goddess.name}`,
      'คลังภาพ 13 มุม',
      'Mythic',
      `ผู้ครอบครอง 13 ภาพ · ${goddess.name}`,
      3000,
      unlockedImages,
      13
    ),

    // 13..15: นิยายและความผูกพัน (Biography, Relationship Graph & 13-Scene Novel)
    makeItem(
      13,
      `ผู้รู้จักตัวตนแท้จริงของ${goddess.name}`,
      `เปิดอ่านประวัติส่วนตัวหรือดูกราฟความสัมพันธ์ของ${goddess.name}`,
      'นิยายและความผูกพัน',
      'Bronze',
      `คนรู้ใจของ${goddess.name}`,
      350,
      viewedBio || viewedGraph || readScenes >= 1 ? 1 : 0,
      1
    ),
    makeItem(
      14,
      `ผู้ล่วงรู้ความลับกลางเรื่อง`,
      `อ่านนิยายต่อเนื่องของ${goddess.name} ครบ 7 จาก 13 ฉาก`,
      'นิยายและความผูกพัน',
      'Gold',
      'ผู้เก็บรักษาความลับ',
      1400,
      readScenes,
      7
    ),
    makeItem(
      15,
      `บทสรุปนิรันดร์เคียงคู่${goddess.name}`,
      `อ่านนิยายต่อเนื่องครบทั้ง 13/13 ฉากจนถึงบทสรุปอันสมบูรณ์`,
      'นิยายและความผูกพัน',
      'Mythic',
      `คู่แท้แห่งตำนาน · ${goddess.name}`,
      5000,
      readScenes,
      13
    ),
  ];
}

export function getAllCharactersAchievementSummary(
  profile: PlayerProfile,
  storeOverride?: CharacterAchievementInteractionStore
): {
  unlockedTotal: number;
  grandTotal: number;
  perCharacter: Record<CharacterId, { unlocked: number; total: number; claimed: number }>;
} {
  const store = storeOverride ?? loadAchievementStore();
  let unlockedTotal = 0;
  const perCharacter = {} as Record<
    CharacterId,
    { unlocked: number; total: number; claimed: number }
  >;

  for (const g of FIVE_GODDESSES) {
    const list = getCharacterAchievements(g.id, profile, store);
    const unlocked = list.filter((a) => a.unlocked).length;
    const claimed = list.filter((a) => a.claimed).length;
    unlockedTotal += unlocked;
    perCharacter[g.id] = { unlocked, total: list.length, claimed };
  }

  return {
    unlockedTotal,
    grandTotal: FIVE_GODDESSES.length * 15,
    perCharacter,
  };
}

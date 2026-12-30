import { buildCore10Characters } from '../novel/library/characterProfiles10';
import { CHARACTER_VISUAL_REGISTRY } from '../novel/continuous/illustrationRegistry';
import { getStoryReadingProgress, loadNovelLibraryState } from '../novel/library/libraryStore';
import type { CharacterId, PlayerProfile } from '../types/game';

export type Gallery13Rarity = 'Common' | 'Rare' | 'SR' | 'SSR' | 'UR';

export interface GoddessGallery13Item {
  slotIndex: number; // 1..13
  code: string; // '01'..'13'
  title: string;
  subtitle: string;
  category: 'ภาพประจำองค์' | 'สตูดิโอพิเศษ' | 'นิยายต่อเนื่อง';
  rarity: Gallery13Rarity;
  imageUrl: string;
  aspectHint: string;
  unlockRequirementText: string;
  unlocked: boolean;
  progressText: string;
  progressPercent: number;
}

interface SlotTemplate {
  slotIndex: number;
  title: string;
  subtitle: string;
  category: 'ภาพประจำองค์' | 'สตูดิโอพิเศษ' | 'นิยายต่อเนื่อง';
  rarity: Gallery13Rarity;
  aspectHint: string;
  unlockRequirementText: string;
  evaluate: (ctx: {
    profile: PlayerProfile;
    readScenes: number;
    viewedBio: boolean;
    goddessSelected: boolean;
  }) => { unlocked: boolean; progressText: string; progressPercent: number };
}

const SLOT_TEMPLATES: SlotTemplate[] = [
  {
    slotIndex: 1,
    title: 'ภาพประจำองค์หลัก · Official Portrait',
    subtitle: 'พอร์ตเทรตต้นฉบับความละเอียดสูงประจำเทพธิดา',
    category: 'ภาพประจำองค์',
    rarity: 'Common',
    aspectHint: 'Portrait 3:4',
    unlockRequirementText: 'ปลดล็อกเริ่มต้นทันที',
    evaluate: () => ({ unlocked: true, progressText: 'ปลดล็อกแล้ว', progressPercent: 100 }),
  },
  {
    slotIndex: 2,
    title: 'มุมมองสตูดิโอ I · Soft Smile',
    subtitle: 'รอยยิ้มอบอุ่นภายใต้แสงนีออนและกลีบดอกไม้',
    category: 'สตูดิโอพิเศษ',
    rarity: 'Common',
    aspectHint: 'Studio HD',
    unlockRequirementText: 'ปลดล็อกเริ่มต้นทันที',
    evaluate: () => ({ unlocked: true, progressText: 'ปลดล็อกแล้ว', progressPercent: 100 }),
  },
  {
    slotIndex: 3,
    title: 'มุมมองสตูดิโอ II · Graceful Aura',
    subtitle: 'ท่วงท่าสง่างามสะท้อนบุคลิกประจำธาตุ',
    category: 'สตูดิโอพิเศษ',
    rarity: 'Rare',
    aspectHint: 'Studio HD',
    unlockRequirementText: 'ปลดล็อกเริ่มต้นทันที',
    evaluate: () => ({ unlocked: true, progressText: 'ปลดล็อกแล้ว', progressPercent: 100 }),
  },
  {
    slotIndex: 4,
    title: 'มุมมองสตูดิโอ III · Luminous Night',
    subtitle: 'แสงไฟราตรีญี่ปุ่นและเงาประกายอาร์เคด',
    category: 'สตูดิโอพิเศษ',
    rarity: 'Rare',
    aspectHint: 'Studio HD',
    unlockRequirementText: 'ปลดล็อกเริ่มต้นทันที',
    evaluate: () => ({ unlocked: true, progressText: 'ปลดล็อกแล้ว', progressPercent: 100 }),
  },
  {
    slotIndex: 5,
    title: 'มุมมองสตูดิโอ IV · Velvet Moment',
    subtitle: 'ชั่วขณะใกล้ชิดในห้องรับรองส่วนตัว',
    category: 'สตูดิโอพิเศษ',
    rarity: 'Rare',
    aspectHint: 'Studio HD',
    unlockRequirementText: 'ปลดล็อกเริ่มต้นทันที',
    evaluate: () => ({ unlocked: true, progressText: 'ปลดล็อกแล้ว', progressPercent: 100 }),
  },
  {
    slotIndex: 6,
    title: 'มุมมองสตูดิโอ V · Fever Radiance',
    subtitle: 'ประกายออร่าเต็มกำลังเมื่อเกจฟีเวอร์เปล่งแสง',
    category: 'สตูดิโอพิเศษ',
    rarity: 'SR',
    aspectHint: 'Fever Art',
    unlockRequirementText: 'สะสม 500 แต้ม หรืออ่านนิยาย 1 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.totalPoints >= 500 || readScenes >= 1 || profile.sessionsPlayed >= 1;
      const pct = unlocked ? 100 : Math.min(99, Math.round((profile.totalPoints / 500) * 100));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `${profile.totalPoints.toLocaleString()}/500 แต้ม`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 7,
    title: 'มุมมองสตูดิโอ VI · Royal Finale',
    subtitle: 'ชุดเกียรติยศประจำวิหารแห่งโชคชะตา',
    category: 'สตูดิโอพิเศษ',
    rarity: 'SR',
    aspectHint: 'Studio HD',
    unlockRequirementText: 'สะสม 1,500 แต้ม หรืออ่านนิยาย 2 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.totalPoints >= 1500 || readScenes >= 2;
      const pct = unlocked ? 100 : Math.min(99, Math.round((profile.totalPoints / 1500) * 100));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `${profile.totalPoints.toLocaleString()}/1,500 แต้ม`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 8,
    title: 'ภาพอัปเดต VIII · บทนำแห่งการพบพาน',
    subtitle: 'ภาพประกอบชุดใหม่จากเรื่องราวต่อเนื่ององก์ที่ 1',
    category: 'นิยายต่อเนื่อง',
    rarity: 'SR',
    aspectHint: 'Story Art 08',
    unlockRequirementText: 'ยิงลูกเหล็ก 30 ลูก หรืออ่านนิยาย 3 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.totalBallsLaunched >= 30 || readScenes >= 3;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(Math.round((profile.totalBallsLaunched / 30) * 100), Math.round((readScenes / 3) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `ลูกเหล็ก ${profile.totalBallsLaunched}/30 · อ่าน ${readScenes}/3`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 9,
    title: 'ภาพอัปเดต IX · ความลับใต้แสงโคม',
    subtitle: 'ภาพประกอบชุดใหม่สะท้อนสายสัมพันธ์ในค่ำคืนพิเศษ',
    category: 'นิยายต่อเนื่อง',
    rarity: 'SSR',
    aspectHint: 'Story Art 09',
    unlockRequirementText: 'สะสม 3,000 แต้ม หรืออ่านนิยาย 5 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.totalPoints >= 3000 || readScenes >= 5;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(Math.round((profile.totalPoints / 3000) * 100), Math.round((readScenes / 5) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `${profile.totalPoints.toLocaleString()}/3,000 แต้ม · อ่าน ${readScenes}/5`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 10,
    title: 'ภาพอัปเดต X · จุดเปลี่ยนแห่งหัวใจ',
    subtitle: 'ภาพประกอบชุดใหม่จากบทคลี่คลายองก์ที่ 2',
    category: 'นิยายต่อเนื่อง',
    rarity: 'SSR',
    aspectHint: 'Story Art 10',
    unlockRequirementText: 'เข้าโหมด Fever 1 ครั้ง หรืออ่านนิยาย 7 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.feverCount >= 1 || readScenes >= 7;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(profile.feverCount * 100, Math.round((readScenes / 7) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `Fever ${profile.feverCount}/1 · อ่าน ${readScenes}/7`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 11,
    title: 'ภาพอัปเดต XI · ค่ำคืนแห่งคำมั่นสัญญา',
    subtitle: 'ภาพประกอบชุดใหม่ช่วงเวลาอันลึกซึ้งและอ่อนโยน',
    category: 'นิยายต่อเนื่อง',
    rarity: 'SSR',
    aspectHint: 'Story Art 11',
    unlockRequirementText: 'สะสม 8,000 แต้ม หรืออ่านนิยาย 9 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.totalPoints >= 8000 || readScenes >= 9;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(Math.round((profile.totalPoints / 8000) * 100), Math.round((readScenes / 9) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `${profile.totalPoints.toLocaleString()}/8,000 แต้ม · อ่าน ${readScenes}/9`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 12,
    title: 'ภาพอัปเดต XII · จุดสูงสุดแห่งแรงปรารถนา',
    subtitle: 'ภาพประกอบชุดใหม่ช่วงไคลแมกซ์แห่งองก์ที่ 3',
    category: 'นิยายต่อเนื่อง',
    rarity: 'UR',
    aspectHint: 'Story Art 12',
    unlockRequirementText: 'สถิติรอบเดียว 3,000 แต้ม หรืออ่านนิยาย 11 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.bestScore >= 3000 || readScenes >= 11;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(Math.round((profile.bestScore / 3000) * 100), Math.round((readScenes / 11) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `สถิติ ${profile.bestScore.toLocaleString()}/3,000 · อ่าน ${readScenes}/11`,
        progressPercent: pct,
      };
    },
  },
  {
    slotIndex: 13,
    title: 'ภาพอัปเดต XIII · ตำนานนิรันดร์ฉบับสมบูรณ์',
    subtitle: 'ภาพเกียรติยศลำดับที่ 13 แห่งบทสรุปอันงดงาม',
    category: 'นิยายต่อเนื่อง',
    rarity: 'UR',
    aspectHint: 'Grand Finale 13',
    unlockRequirementText: 'เข้า Super Fever 1 ครั้ง หรืออ่านนิยายครบ 13 ฉาก',
    evaluate: ({ profile, readScenes }) => {
      const unlocked = profile.superFeverCount >= 1 || readScenes >= 13 || profile.totalPoints >= 20000;
      const pct = unlocked
        ? 100
        : Math.min(99, Math.max(Math.round((readScenes / 13) * 100), Math.round((profile.totalPoints / 20000) * 100)));
      return {
        unlocked,
        progressText: unlocked ? 'ปลดล็อกแล้ว' : `Super Fever ${profile.superFeverCount}/1 · อ่าน ${readScenes}/13`,
        progressPercent: pct,
      };
    },
  },
];

let cachedCore10: ReturnType<typeof buildCore10Characters> | null = null;

export function getCore10CharacterProfiles() {
  if (!cachedCore10) {
    cachedCore10 = buildCore10Characters();
  }
  return cachedCore10;
}

export function getReadSceneCountForCharacter(characterId: CharacterId, userId?: string): number {
  try {
    const library = loadNovelLibraryState();
    const uid = userId || 'guest_local';
    const story = Object.values(library.stories).find(
      (s) => s.character_id === characterId && s.status === 'published'
    );
    if (!story) return 0;
    const progress = getStoryReadingProgress(library, uid, story.id);
    return progress.completed_scenes.filter((n) => n >= 1 && n <= 13).length;
  } catch {
    return 0;
  }
}

/**
 * Returns the exact 13 verified updated images for a given goddess (10 × 13 = 130 total).
 */
export function getGoddessGallery13(
  characterId: CharacterId,
  profile: PlayerProfile,
  options?: { viewedBio?: boolean; readScenesOverride?: number }
): GoddessGallery13Item[] {
  const core10 = getCore10CharacterProfiles();
  const entity = core10[characterId];
  const visual = CHARACTER_VISUAL_REGISTRY[characterId];
  const pool = entity?.scene_illustrations ?? [];
  const readScenes =
    options?.readScenesOverride ?? getReadSceneCountForCharacter(characterId, profile.uid);
  const viewedBio = Boolean(options?.viewedBio);
  const goddessSelected = profile.selectedCharacterId === characterId;

  return SLOT_TEMPLATES.map((tpl, idx) => {
    const imageUrl = pool[idx] || pool[idx % Math.max(1, pool.length)] || visual?.faceReference || '';
    const storyArtIndex = idx - 7;
    const storyArtMeta =
      storyArtIndex >= 0 && visual?.storyIllustrations[storyArtIndex]
        ? visual.storyIllustrations[storyArtIndex]
        : null;

    const evalResult = tpl.evaluate({
      profile,
      readScenes,
      viewedBio,
      goddessSelected,
    });

    return {
      slotIndex: tpl.slotIndex,
      code: String(tpl.slotIndex).padStart(2, '0'),
      title: storyArtMeta
        ? `ภาพที่ ${String(tpl.slotIndex).padStart(2, '0')} · ${storyArtMeta.roleLabelTh}`
        : tpl.title,
      subtitle: storyArtMeta ? `${storyArtMeta.sceneHint} · ${tpl.subtitle}` : tpl.subtitle,
      category: tpl.category,
      rarity: tpl.rarity,
      imageUrl,
      aspectHint: tpl.aspectHint,
      unlockRequirementText: tpl.unlockRequirementText,
      unlocked: evalResult.unlocked,
      progressText: evalResult.progressText,
      progressPercent: evalResult.progressPercent,
    };
  });
}

export function countUnlockedGallery13(
  characterId: CharacterId,
  profile: PlayerProfile
): number {
  return getGoddessGallery13(characterId, profile).filter((item) => item.unlocked).length;
}

export function countTotalUnlockedGallery130(profile: PlayerProfile): {
  unlocked: number;
  total: number;
} {
  const core10 = getCore10CharacterProfiles();
  const ids = Object.keys(core10) as CharacterId[];
  let unlocked = 0;
  for (const id of ids) {
    unlocked += countUnlockedGallery13(id, profile);
  }
  return { unlocked, total: ids.length * 13 };
}

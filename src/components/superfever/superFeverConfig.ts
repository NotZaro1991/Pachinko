import { GODDESS_MAP } from '../../data/characters';
import type { CharacterId } from '../../types/game';

export type SuperFeverStageId = 'fever' | 'super_fever' | 'overdrive';

export type GoddessParticleKind = 'petal' | 'droplet' | 'flame' | 'heart' | 'star';

export interface CeremonyGoddessProfile {
  order: number;
  characterId: CharacterId;
  ceremonyName: string;
  englishName: string;
  kanjiCrest: string;
  elementTitle: string;
  magicRingLabel: string;
  vfxLabel: string;
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  cardGradient: string;
  particleKind: GoddessParticleKind;
  basePower: number;
  awakenedPower: number;
  overdrivePower: number;
  portraitPath: string;
  overdrivePortraitPath: string;
  chant: string;
}

export interface CeremonyStageMeta {
  id: SuperFeverStageId;
  levelNumber: 1 | 2 | 3;
  shortLabel: string;
  title: string;
  subtitle: string;
  multiplierText: string;
  accentColor: string;
}

export const CEREMONY_STAGES: CeremonyStageMeta[] = [
  {
    id: 'fever',
    levelNumber: 1,
    shortLabel: 'ระดับ 1 · FEVER',
    title: 'FEVER · ปลุกแสงแห่งเทพธิดา',
    subtitle: 'โฟกัสพลังประจำธาตุของเทพธิดาทีละองค์ พร้อมวงแหวนเวทมนตร์เฉพาะตัว',
    multiplierText: '2.0×',
    accentColor: '#f472b6',
  },
  {
    id: 'super_fever',
    levelNumber: 2,
    shortLabel: 'ระดับ 2 · SUPER FEVER',
    title: 'SUPER FEVER · ผนึกพลังห้าเทพธิดา',
    subtitle: 'กรอบมหาพิธีเรืองแสงเต็มพิกัด แตะปลุกเทพธิดาเพื่อเติมแถบพลังงานรวมสู่ 100%',
    multiplierText: '3.0×',
    accentColor: '#fbbf24',
  },
  {
    id: 'overdrive',
    levelNumber: 3,
    shortLabel: 'ระดับ 3 · GODDESS OVERDRIVE',
    title: 'GODDESS OVERDRIVE · มหาพลังรวมห้าเทพธิดา',
    subtitle: 'เทพธิดาทั้ง 5 ประสานพลังพร้อมกัน วงแหวนเวทมนตร์ยักษ์หมุนผสานระเบิดแสงทอง',
    multiplierText: '3.0× MAX',
    accentColor: '#c084fc',
  },
];

function resolvePortrait(id: CharacterId, useHalo: boolean): string {
  const g = GODDESS_MAP[id] ?? GODDESS_MAP.sakura;
  if (useHalo) {
    return g.poseImages?.secret_fever_halo || g.poseImages?.dramatic_spotlight || g.imagePath;
  }
  return g.imagePath;
}

export const CEREMONY_FIVE_GODDESSES: CeremonyGoddessProfile[] = [
  {
    order: 1,
    characterId: 'sakura',
    ceremonyName: 'ซากุระ',
    englishName: 'SAKURA',
    kanjiCrest: '桜',
    elementTitle: 'พลังดอกซากุระ',
    magicRingLabel: 'วงแหวนเวทมนตร์สีชมพู',
    vfxLabel: 'กลีบดอกซากุระเรืองแสง',
    primaryColor: '#ff4da6',
    secondaryColor: '#f9a8d4',
    glowRgba: 'rgba(255, 77, 166, 0.62)',
    cardGradient: 'linear-gradient(160deg, rgba(255,77,166,0.28) 0%, rgba(28,10,44,0.92) 65%)',
    particleKind: 'petal',
    basePower: 420,
    awakenedPower: 1850,
    overdrivePower: 3200,
    portraitPath: resolvePortrait('sakura', false),
    overdrivePortraitPath: resolvePortrait('sakura', true),
    chant: 'กลีบซากุระศักดิ์สิทธิ์เอ๋ย จงเบ่งบานนำพาโชคลาภ!',
  },
  {
    order: 2,
    characterId: 'mizuki',
    ceremonyName: 'มิซึกิ',
    englishName: 'MIZUKI',
    kanjiCrest: '水',
    elementTitle: 'พลังสายน้ำและจันทรา',
    magicRingLabel: 'วงแหวนพลังน้ำ',
    vfxLabel: 'ละอองน้ำและแสงจันทร์',
    primaryColor: '#38bdf8',
    secondaryColor: '#7dd3fc',
    glowRgba: 'rgba(56, 189, 248, 0.62)',
    cardGradient: 'linear-gradient(160deg, rgba(56,189,248,0.28) 0%, rgba(12,20,52,0.92) 65%)',
    particleKind: 'droplet',
    basePower: 450,
    awakenedPower: 1920,
    overdrivePower: 3350,
    portraitPath: resolvePortrait('mizuki', false),
    overdrivePortraitPath: resolvePortrait('mizuki', true),
    chant: 'สายน้ำใต้แสงจันทร์ จงสะท้อนพลังอันบริสุทธิ์!',
  },
  {
    order: 3,
    characterId: 'akari',
    ceremonyName: 'อากาเนะ',
    englishName: 'AKANE',
    kanjiCrest: '焔',
    elementTitle: 'พลังเพลิงสุริยัน',
    magicRingLabel: 'วงแหวนเพลิงสุริยัน',
    vfxLabel: 'เปลวไฟและประกายทอง',
    primaryColor: '#ff7a18',
    secondaryColor: '#fbbf24',
    glowRgba: 'rgba(255, 138, 36, 0.65)',
    cardGradient: 'linear-gradient(160deg, rgba(255,122,24,0.3) 0%, rgba(40,14,18,0.92) 65%)',
    particleKind: 'flame',
    basePower: 480,
    awakenedPower: 2050,
    overdrivePower: 3500,
    portraitPath: resolvePortrait('akari', false),
    overdrivePortraitPath: resolvePortrait('akari', true),
    chant: 'เปลวเพลิงสุริยัน จงเผาผลาญขีดจำกัดสู่ชัยชนะ!',
  },
  {
    order: 4,
    characterId: 'reina',
    ceremonyName: 'เบนิฮิเมะ',
    englishName: 'BENIHIME',
    kanjiCrest: '紅',
    elementTitle: 'พลังหัวใจแห่งโชคลาภ',
    magicRingLabel: 'วงแหวนพลังสีแดง',
    vfxLabel: 'หัวใจและแสงสีแดง',
    primaryColor: '#f43f5e',
    secondaryColor: '#fda4af',
    glowRgba: 'rgba(244, 63, 94, 0.62)',
    cardGradient: 'linear-gradient(160deg, rgba(244,63,94,0.28) 0%, rgba(44,10,28,0.92) 65%)',
    particleKind: 'heart',
    basePower: 460,
    awakenedPower: 1980,
    overdrivePower: 3420,
    portraitPath: resolvePortrait('reina', false),
    overdrivePortraitPath: resolvePortrait('reina', true),
    chant: 'หัวใจสีชาดแห่งโชคลาภ จงปลุกจังหวะแห่งปาฏิหาริย์!',
  },
  {
    order: 5,
    characterId: 'kaori',
    ceremonyName: 'โยรุ',
    englishName: 'YORU',
    kanjiCrest: '星',
    elementTitle: 'พลังจันทราและดวงดาว',
    magicRingLabel: 'วงแหวนพลังสีม่วง',
    vfxLabel: 'ดวงดาวและออร่าสีม่วง',
    primaryColor: '#a855f7',
    secondaryColor: '#d8b4fe',
    glowRgba: 'rgba(168, 85, 247, 0.65)',
    cardGradient: 'linear-gradient(160deg, rgba(168,85,247,0.3) 0%, rgba(24,10,48,0.92) 65%)',
    particleKind: 'star',
    basePower: 500,
    awakenedPower: 2150,
    overdrivePower: 3680,
    portraitPath: resolvePortrait('kaori', false),
    overdrivePortraitPath: resolvePortrait('kaori', true),
    chant: 'แสงดาวแห่งราตรีกาล จงเปิดประตูสู่มหาพลังโอเวอร์ไดรฟ์!',
  },
];

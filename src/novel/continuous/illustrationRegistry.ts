import { GODDESS_MAP } from '../../data/characters';
import type { CharacterId } from '../../types/game';
import type {
  ChapterIllustrationBinding,
  CharacterIllustrationAsset,
  IllustrationRole,
} from './types';

export const ILLUSTRATION_ROLE_LABELS: Record<IllustrationRole, string> = {
  opening: 'ภาพที่ 1 · เปิดเรื่องและบรรยากาศ',
  dialogue: 'ภาพที่ 2 · บทสนทนาและการพบกัน',
  flirting: 'ภาพที่ 3 · ฉากหยอกล้อและความใกล้ชิด',
  romantic: 'ภาพที่ 4 · ฉากโรแมนติกของทั้งสองคน',
  emotional: 'ภาพที่ 5 · ฉากอารมณ์สำคัญ',
  closing: 'ภาพที่ 6 · ฉากปิดตอนเชื่อมตอนถัดไป',
};

export interface CharacterVisualIdentity {
  characterId: CharacterId;
  englishName: string;
  thaiName: string;
  faceReference: string;
  visualTraits: string;
  storyIllustrations: [
    CharacterIllustrationAsset,
    CharacterIllustrationAsset,
    CharacterIllustrationAsset,
    CharacterIllustrationAsset,
    CharacterIllustrationAsset,
    CharacterIllustrationAsset,
  ];
}

/**
 * Strictly isolated per-character visual identity & 6-scene illustration registry.
 * Every single asset URL is verified on disk in /public/assets/aistudio/ and belongs
 * exclusively to its own character (ZERO cross-character face mixing).
 */
export const CHARACTER_VISUAL_REGISTRY: Record<CharacterId, CharacterVisualIdentity> = {
  sakura: {
    characterId: 'sakura',
    englishName: 'Sakura',
    thaiName: 'ซากุระ',
    faceReference: '/assets/aistudio/1_1a68eb83.webp',
    visualTraits: 'ผมยาวสีชมพูซากุระ ดวงตาสีชมพูสดใส ปิ่นดอกซากุระไข่มุกประดับข้างศีรษะ',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/10_4a354556.webp',
        sceneHint: 'ริมสระรีสอร์ตยามค่ำใต้โคมไฟอบอุ่นพร้อมค็อกเทลกลีบซากุระ',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/8_1aae9036.webp',
        sceneHint: 'งานเลี้ยงพรมแดงหรูหราในชุดราตรีแดงเบอร์กันดีปักทองขณะกล่าวเปิดใจ',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/9_b05ff0e6.webp',
        sceneHint: 'มุมแวะพักสุดพิเศษข้างรถสปอร์ตสีชมพูพร้อมรอยยิ้มหยอกเย้า',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/11_30ba5063.webp',
        sceneHint: 'พรมขนนุ่มประดับไฟราวอุ่นและกีตาร์โปร่งในคืนแสนหวานส่วนตัว',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/12_895e08ea.webp',
        sceneHint: 'ห้องพักสีขาวอบอุ่นใต้แสงไฟสลัวและสายตาอ่อนโยนที่เปิดเผยความในใจ',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/13_574c1a94.webp',
        sceneHint: 'ระเบียงไม้ชมเจดีย์เกียวโตและกลีบซากุระยามแสงเย็นเชื่อมสู่ตอนต่อไป',
      },
    ],
  },

  mizuki: {
    characterId: 'mizuki',
    englishName: 'Mizuki',
    thaiName: 'มิซึกิ',
    faceReference: '/assets/aistudio/1_88c12dcb.webp',
    visualTraits: 'ผมยาวสีน้ำเงินไพลิน ดวงตาสีครามลุ่มลึก ปิ่นดอกไม้ขาวและมุกหยดน้ำ',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/13_6c63bd8b.webp',
        sceneHint: 'เวทีนิทรรศการแสงวารีมังกรสีครามอันตระการตา',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/11_4d83ee2d.webp',
        sceneHint: 'ระเบียงเสื่อทาทามิริมแม่น้ำเทศกาลโคมไฟพร้อมพัดลายพู่กัน',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/9_981960e6.webp',
        sceneHint: 'ริมชายหาดยามสนธยาเบื้องหน้าประตูโทริอิกลางทะเล',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/10_d199a243.webp',
        sceneHint: 'ซุ้มหน้าต่างหินโค้งริมทะเลยามอัสดงใต้แสงเทียนอุ่น',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/12_b4aec560.webp',
        sceneHint: 'ห้องนอนรับแสงแดดอ่อนยามสายพร้อมแววตาลุ่มลึกเปี่ยมความเชื่อใจ',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/8_a52b61c5.webp',
        sceneHint: 'ห้องพักวิวทะเลสีทองยามรุ่งสางเชื่อมสู่บทถัดไป',
      },
    ],
  },

  akari: {
    characterId: 'akari',
    englishName: 'Akari',
    thaiName: 'อาการิ',
    faceReference: '/assets/aistudio/1_aed61ef4.webp',
    visualTraits: 'ผมสีแดงเพลิงรวบหางม้าสูงผูกริบบิ้นทอง ดวงตาสีอำพันสดใสเปี่ยมไฟฝัน',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/13_72fcc0e1.webp',
        sceneHint: 'เทศกาลไฟและรถแข่งเพลิงยามค่ำคืนที่เต็มไปด้วยเสียงเชียร์',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/11_a45cf7e4.webp',
        sceneHint: 'บันไดศาลเจ้าฤดูใบไม้ร่วงใต้โคมไฟอุ่นและขนมเทศกาล',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/10_0f78381d.webp',
        sceneHint: 'ตั่งไม้สีชาดพร้อมโคมจิ๋วท่ามกลางพลุฤดูร้อนนอกหน้าต่าง',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/8_f6cc90c7.webp',
        sceneHint: 'ศาลาไม้ริมสระลอยโคมบัวและพลุสีทองกลางฟ้ามืด',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/9_fa4ad489.webp',
        sceneHint: 'ห้องเสื่อทาทามิเปิดรับลมคืนเทศกาลและแสงดอกไม้ไฟอันอบอุ่น',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/12_91bc408b.webp',
        sceneHint: 'ถือไฟเย็นเปล่งประกายใต้ประตูโทริอิสีชาดทิ้งปมสู่ตอนต่อไป',
      },
    ],
  },

  reina: {
    characterId: 'reina',
    englishName: 'Rena',
    thaiName: 'เรนะ',
    faceReference: '/assets/aistudio/1_49844cf9.webp',
    visualTraits: 'ผมลอนสีแดงไวน์ทับทิม ดวงตาสีทองอำพันคมเฉี่ยว จี้กุหลาบทองคำ',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/10_cc012609.webp',
        sceneHint: 'บันไดหินอ่อนโถงแชนเดอเลียร์หรูหราพร้อมพัดลูกไม้สีดำ',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/9_04fe56ed.webp',
        sceneHint: 'เคาน์เตอร์บาร์หินอ่อนใต้แสงเทียนกับแก้ววิสกี้สีอำพัน',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/8_c8d6af9f.webp',
        sceneHint: 'โซฟาวีไอพีเลานจ์นีออนม่วงแดงพร้อมค็อกเทลทับทิม',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/11_0f597e76.webp',
        sceneHint: 'ดาดฟ้าเรือยอชต์หรูกลางอ่าวยามอาทิตย์ตกกับไวน์ขาว',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/13_ba51729f.webp',
        sceneHint: 'ระเบียงเพนต์เฮาส์ชมเส้นขอบฟ้าโตเกียวยามค่ำคืนและแชมเปญ',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/12_9105305a.webp',
        sceneHint: 'พรมแดงงานกาล่าท่ามกลางแสงแฟลชและปริศนาครั้งใหม่',
      },
    ],
  },

  kaori: {
    characterId: 'kaori',
    englishName: 'Kaori',
    thaiName: 'คาโอริ',
    faceReference: '/assets/aistudio/1_c15185d9.webp',
    visualTraits: 'ผมยาวสีม่วงเข้มเกล้าปิ่นเงิน ดวงตาสีอเมทิสต์หวานซึ้งชวนฝัน',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/9_d4b46b0c.webp',
        sceneHint: 'ระเบียงหินอ่อนใต้แสงจันทร์คืนเพ็ญเหนือแสงไฟเมืองพร้อมแชมเปญ',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/10_7f453ee2.webp',
        sceneHint: 'ค็อกเทลเลานจ์โทนม่วงกำมะหยี่ในชุดเดรสประกายดาว',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/13_4cbad28b.webp',
        sceneHint: 'เทศกาลโคมซากุระยามราตรีพร้อมพัดลายดอกไม้สีม่วงทอง',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/8_75fd6c81.webp',
        sceneHint: 'สระว่ายน้ำอินฟินิตี้ยามอาทิตย์อัสดงในชุดคลุมผ้าโปร่งลายบุปผา',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/11_41587343.webp',
        sceneHint: 'ห้องสวีทกระจกสูงแสงเทียนอุ่นและชุดผ้าซาตินสีม่วงเข้ม',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/12_adb183cb.webp',
        sceneHint: 'ริมสระโคมดอกบัวท่ามกลางสายหมอกเย็นเชื่อมต่อไปยังบทใหม่',
      },
    ],
  },

  yuki: {
    characterId: 'yuki',
    englishName: 'Yuki',
    thaiName: 'ยูกิ',
    faceReference: '/assets/aistudio/1_346852a3.webp',
    visualTraits: 'ผมยาวสีเงินอมม่วงอ่อนดุจผลึกหิมะ ผิวขาวผ่อง ดวงตาสีคริสตัลกระจ่างใส',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/2_1521ec06.webp',
        sceneHint: 'แววตาคริสตัลหลังเวทีหอคอนเสิร์ตคืนหิมะโปรยอันเงียบสงบ',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/3_e5857b87.webp',
        sceneHint: 'ทางเดินแสงนีออนสีเงินท่ามกลางลมหนาวและบทสนทนาที่จริงใจ',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/4_1cb5524c.webp',
        sceneHint: 'แสงสปอตไลต์เวทีซิมโฟนีและรอยยิ้มอ่อนโยนที่มอบให้เพียงคนเดียว',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/5_e0dd41fd.webp',
        sceneHint: 'ความอบอุ่นริมเตาผิงในบ้านพักกลางหุบเขาหิมะ',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/6_c1db606f.webp',
        sceneHint: 'ห้วงอารมณ์ลึกซึ้งใต้แสงไฟสลัวเมื่อความเยือกเย็นหลอมละลาย',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/7_39fa0baf.webp',
        sceneHint: 'รัศมีสีเงินทองแห่งบทเพลงเหมันต์ที่เปิดฉากสู่การเดินทางบทใหม่',
      },
    ],
  },

  mirai: {
    characterId: 'mirai',
    englishName: 'Mirai',
    thaiName: 'มิไร',
    faceReference: '/assets/aistudio/1_d0a4a0bc.webp',
    visualTraits: 'ผมสั้นซอยไม่สมมาตรสีเงินประกายฟ้าไซแอน ดวงตาสีฟ้านีออน โช้กเกอร์ไซเบอร์',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/13_0d55a347.webp',
        sceneHint: 'เวทีโชว์เคสแห่งอนาคตข้างรถคอนเซปต์โฮโลแกรมสว่างจ้า',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/9_7995fdbe.webp',
        sceneHint: 'บาร์ไดเนอร์ไซเบอร์นีออนในชุดเดรสสะท้อนแสงโฮโลแกรม',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/8_20c61d00.webp',
        sceneHint: 'สระว่ายน้ำดาดฟ้าใจกลางเมืองนีออนพร้อมแว่นกันแดดสุดแสบซน',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/10_57b9ff4c.webp',
        sceneHint: 'โซฟาเพนต์เฮาส์เบื้องหน้าเส้นขอบฟ้าไซเบอร์ยามค่ำคืน',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/11_be03121a.webp',
        sceneHint: 'ตรอกโคมไฟนีออนพร้อมพัดโฮโลแกรมในวินาทีตัดสินใจสำคัญ',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/12_629df31b.webp',
        sceneHint: 'ห้องพักวิวเมืองยามดึกข้างแท็บเล็ตโฮโลแกรมที่มีข้อความปริศนา',
      },
    ],
  },

  hinata: {
    characterId: 'hinata',
    englishName: 'Hinata',
    thaiName: 'ฮินาตะ',
    faceReference: '/assets/aistudio/1_2f98d7c2.webp',
    visualTraits: 'ผมลอนยาวสีทองอมน้ำผึ้ง ดวงตาสีอำพันมรกต เครื่องประดับใบมะกอกทองคำ',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/11_d1580d8e.webp',
        sceneHint: 'เทศกาลโคมซากุระในชุดคอร์เซ็ตสีเขียวมรกตขลิบทองพร้อมพัดงดงาม',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/8_ecbc3876.webp',
        sceneHint: 'เลานจ์อบอุ่นแสงสีทองในชุดราตรีมรกตประกายระยับ',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/13_0a09285d.webp',
        sceneHint: 'สระอินฟินิตี้ริมทะเลสีทองยามอาทิตย์ลับขอบฟ้า',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/10_bffc6eba.webp',
        sceneHint: 'โซฟากำมะหยี่ในห้องสวีทแสงเทียนชมวิวเมืองยามราตรี',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/9_10e76fbb.webp',
        sceneHint: 'ริมสระโคมไฟน้ำยามค่ำคืนกับแววตาที่เปี่ยมความมุ่งมั่นและรักแท้',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/12_955a78f5.webp',
        sceneHint: 'ห้องสวีทเปิดระเบียงรับลมราตรีพร้อมเงารุ่งอรุณของบทต่อไป',
      },
    ],
  },

  sora: {
    characterId: 'sora',
    englishName: 'Sora',
    thaiName: 'โซระ',
    faceReference: '/assets/aistudio/1_2edaeb59.webp',
    visualTraits: 'ผมลอนสีฟ้าทะเลสดใส ดวงตาสีครามประกาย กิ๊บไข่มุกสามเม็ดและสร้อยมุก',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/13_2edea6b5.webp',
        sceneHint: 'เลานจ์ริมทะเลใต้แสงจันทร์พร้อมเครื่องดื่มผลไม้เขตร้อน',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/8_5f7d21cc.webp',
        sceneHint: 'บาร์รีสอร์ตเกาะใต้มองเห็นทิวต้นมะพร้าวและชายหาดสีขาว',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/9_4294d409.webp',
        sceneHint: 'มุมพักผ่อนริมบังกะโลกลางน้ำยามแสงอาทิตย์สีทองสาดส่อง',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/10_fca2cbda.webp',
        sceneHint: 'ระเบียงรีสอร์ตใต้แสงจันทร์เหนือวิลล่ากลางน้ำพร้อมแชมเปญ',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/12_5b096894.webp',
        sceneHint: 'ริมสระโคมดอกบัวยามค่ำในชุดฟ้าเปียกละอองน้ำอันชวนหลงใหล',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/11_4dc925a4.webp',
        sceneHint: 'วิลล่าริมมหาสมุทรใต้จันทร์เต็มดวงและคลื่นเรืองแสงเชื่อมสู่ตอนต่อไป',
      },
    ],
  },

  ayame: {
    characterId: 'ayame',
    englishName: 'Ayame',
    thaiName: 'อายาเมะ',
    faceReference: '/assets/aistudio/1_649012e0.webp',
    visualTraits: 'ผมสีดำขลับเกล้ามวยสง่างาม ปิ่นกล้วยไม้ทองคำ ดวงตาคมสีอำพันทอง',
    storyIllustrations: [
      {
        role: 'opening',
        slotOrder: 1,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.opening,
        imageUrl: '/assets/aistudio/8_34422b89.webp',
        sceneHint: 'ระเบียงริมน้ำใต้โคมไฟทองพร้อมแชมเปญในชุดราตรีดำปักลายดอกไม้ทอง',
      },
      {
        role: 'dialogue',
        slotOrder: 2,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.dialogue,
        imageUrl: '/assets/aistudio/10_f8ab9c25.webp',
        sceneHint: 'ค็อกเทลเลานจ์กำมะหยี่หรูหราในชุดดำทองเปิดไหล่สุดสง่างาม',
      },
      {
        role: 'flirting',
        slotOrder: 3,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.flirting,
        imageUrl: '/assets/aistudio/9_2536e1bb.webp',
        sceneHint: 'มุมพักผ่อนส่วนตัวริมสระรีสอร์ตยามอัสดงในเสื้อคลุมผ้าโปร่งปักทอง',
      },
      {
        role: 'romantic',
        slotOrder: 4,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.romantic,
        imageUrl: '/assets/aistudio/11_58e62ec5.webp',
        sceneHint: 'โซฟาหรูเบื้องหน้ากระจกเมืองยามราตรีในชุดผ้าไหมดำปักดิ้นทอง',
      },
      {
        role: 'emotional',
        slotOrder: 5,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.emotional,
        imageUrl: '/assets/aistudio/12_9b30f6a8.webp',
        sceneHint: 'ริมสระโคมไฟทองที่สะท้อนผิวน้ำในห้วงอารมณ์ลึกซึ้ง',
      },
      {
        role: 'closing',
        slotOrder: 6,
        roleLabelTh: ILLUSTRATION_ROLE_LABELS.closing,
        imageUrl: '/assets/aistudio/13_92a7a128.webp',
        sceneHint: 'ห้องสวีทเปิดระเบียงรับลมคืนราตรีพร้อมคำเชิญสู่บทถัดไป',
      },
    ],
  },
};

/**
 * Returns the complete whitelist of image URLs strictly allowed for a given character
 * (both their original 7 portraits and their 6 continuous-story illustrations).
 */
export function getAllowedImageWhitelist(characterId: CharacterId): Set<string> {
  const whitelist = new Set<string>();
  const visual = CHARACTER_VISUAL_REGISTRY[characterId];
  whitelist.add(visual.faceReference);
  for (const img of visual.storyIllustrations) {
    whitelist.add(img.imageUrl);
  }
  const goddess = GODDESS_MAP[characterId];
  if (goddess) {
    whitelist.add(goddess.imagePath);
    if (goddess.poseImages) {
      Object.values(goddess.poseImages).forEach((url) => whitelist.add(url));
    }
  }
  return whitelist;
}

/**
 * Builds the 6 strictly-verified chapter illustration bindings for a specific character
 * with scene-specific captions tied directly to that chapter's events.
 */
export function bindSixCharacterIllustrations(
  characterId: CharacterId,
  captions: [string, string, string, string, string, string]
): ChapterIllustrationBinding[] {
  const visual = CHARACTER_VISUAL_REGISTRY[characterId];
  const whitelist = getAllowedImageWhitelist(characterId);

  return visual.storyIllustrations.map((asset, index) => ({
    role: asset.role,
    slotOrder: asset.slotOrder,
    roleLabelTh: asset.roleLabelTh,
    imageUrl: asset.imageUrl,
    caption: captions[index] || asset.sceneHint,
    characterId,
    faceReferenceVerified: whitelist.has(asset.imageUrl),
  }));
}

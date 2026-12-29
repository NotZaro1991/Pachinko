import type {
  CharacterId,
  CollectibleItem,
  GameConfig,
  GoddessCharacter,
  GoddessPoseDef,
  PlayerProfile,
  PoseUnlockStatus,
} from '../types/game';

export const FIVE_GODDESSES: GoddessCharacter[] = [
  {
    id: 'sakura',
    name: 'ซากุระ',
    japaneseName: '桜',
    title: 'ผู้นำแห่งกลีบซากุระ',
    element: 'กลีบซากุระ',
    personality: 'สดใส เปี่ยมพลังผู้นำ',
    lore: 'ผู้พิทักษ์ศาลเจ้าซากุระยามราตรี พลังอันเปล่งประกายของเธอนำพาลูกเหล็กให้ล่องผ่านกลีบดอกไม้นำโชค และประสานพลังเทพธิดาให้เป็นหนึ่งเดียว',
    imagePath: '/assets/aistudio/1_1a68eb83.webp',
    sanctuaryName: 'Sakura Blossom Shrine · ศาลเจ้าซากุระ',
    backgroundPath: '/assets/backgrounds/bg_sakura.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 25% 22%, #4a154b 0%, #1d092b 48%, #090412 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_1a68eb83.webp',
      closeup_gaze: '/assets/aistudio/2_d45bab14.webp',
      neon_angle_left: '/assets/aistudio/3_32752b2a.webp',
      dramatic_spotlight: '/assets/aistudio/4_e325b76c.webp',
      silk_glamour_zoom: '/assets/aistudio/5_19b61b1b.webp',
      midnight_erotic_aura: '/assets/aistudio/6_d650f687.webp',
      secret_fever_halo: '/assets/aistudio/7_0abd920c.webp',
    },
    worldId: 'sakura',
    primaryColor: '#ff3e9d',
    secondaryColor: '#ffd166',
    accentGlow: 'rgba(255, 62, 157, 0.58)',
    particleShape: 'petal',
    unlockPoints: 0,
    voicePitch: 1.22,
    voiceRate: 1.02,
    dialogues: {
      greeting: 'ยินดีต้อนรับสู่ศาลเจ้าเทพธิดา! มาปล่อยให้กลีบซากุระเริงระบำบนกระดานกันเถอะ!',
      select: 'ซากุระพร้อมแล้วค่ะ! มาเล็งเข้าสู่โหมดฟีเวอร์ไปด้วยกันเลย!',
      characterGate: 'โอกาสแห่งซากุระ! ให้สายลมฤดูใบไม้ผลินำทางลูกเหล็กทุกนัด!',
      bonus: 'โคมซากุระศักดิ์สิทธิ์ปรากฏแล้ว! จับจังหวะให้แม่นเพื่อรับคะแนนพิเศษ!',
      fever: 'ฟีเวอร์ซากุระบานสะพรั่ง! หมุดทุกตัวเปล่งแสงสีชมพูนีออนเพื่อคุณ!',
      superFever: 'เทพธิดารวมพลัง! สัมผัสฉากอลังการแห่งซากุระนิรันดร์!',
      victory: 'ยอดเยี่ยมมากค่ะ! กลีบดอกไม้กำลังเฉลิมฉลองคะแนนอันงดงามของคุณ!',
    },
  },
  {
    id: 'mizuki',
    name: 'มิซึกิ',
    japaneseName: '水月',
    title: 'เทพธิดาวารีแสงจันทร์',
    element: 'สายน้ำ',
    personality: 'สง่างาม สุขุม มีเสน่ห์',
    lore: 'ผู้เฝ้าธารน้ำจันทร์เสี้ยวแห่งท้องทะเลนีออน มิซึกิอ่านจังหวะแรงโน้มถ่วงได้อย่างเฉียบคม และเปลี่ยนการยิงที่นิ่งสงบให้กลายเป็นกระแสคลื่นแห่งรางวัล',
    imagePath: '/assets/aistudio/1_88c12dcb.webp',
    sanctuaryName: 'Crystal Water Palace · วังวารีคริสตัล',
    backgroundPath: '/assets/backgrounds/bg_mizuki.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 28% 20%, #0e3a5f 0%, #081833 52%, #050814 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_88c12dcb.webp',
      closeup_gaze: '/assets/aistudio/2_adaa08df.webp',
      neon_angle_left: '/assets/aistudio/3_7dc8d4cc.webp',
      dramatic_spotlight: '/assets/aistudio/4_2115ddbd.webp',
      silk_glamour_zoom: '/assets/aistudio/5_67c6d0bc.webp',
      midnight_erotic_aura: '/assets/aistudio/6_f0dc9b93.webp',
      secret_fever_halo: '/assets/aistudio/7_236e2efb.webp',
    },
    worldId: 'aquarium',
    primaryColor: '#38bdf8',
    secondaryColor: '#a5f3fc',
    accentGlow: 'rgba(56, 189, 248, 0.58)',
    particleShape: 'droplet',
    unlockPoints: 0,
    voicePitch: 1.06,
    voiceRate: 0.94,
    dialogues: {
      greeting: 'หายใจเบาๆ แล้วปล่อยให้กระแสลูกเหล็กไหลลื่นไปกับสายน้ำนะคะ',
      select: 'มิซึกิรับคำเรียกขานแล้วค่ะ ความนิ่งสงบจะนำพาคลื่นรางวัลอันยิ่งใหญ่',
      characterGate: 'กระแสน้ำแสงจันทร์! ชมระลอกคลื่นที่ช่วยทวีคูณคะแนนของคุณสิคะ',
      bonus: 'กระจกวารีเปิดออกแล้ว เลือกจังหวะแสงสะท้อนอย่างเยือกเย็นนะคะ',
      fever: 'ฟีเวอร์วารีสีครามตื่นขึ้นแล้ว! ให้คลื่นแสงนีออนโอบล้อมทั่วทั้งตู้!',
      superFever: 'กระแสพลังทั้งห้าหลอมรวมใต้ประตูโทริอิทองคำ!',
      victory: 'งดงามและสมบูรณ์แบบ ช่างเป็นรอบการเล่นที่นุ่มนวลไร้ที่ติค่ะ',
    },
  },
  {
    id: 'akari',
    name: 'อาการิ',
    japaneseName: '朱里',
    title: 'นักเต้นเปลวเพลิงเทศกาล',
    element: 'เปลวเพลิง',
    personality: 'เร่าร้อน กล้าหาญ ร่าเริง',
    lore: 'จิตวิญญาณแห่งเทศกาลโคมไฟฤดูร้อน อาการิหลงใหลคอมโบต่อเนื่องและการยิงลูกเหล็กความเร็วสูงที่จุดไฟนีออนทั่วทั้งตู้ให้ลุกโชนด้วยสีทองและชมพู',
    imagePath: '/assets/aistudio/1_aed61ef4.webp',
    sanctuaryName: 'Eternal Flame Sanctuary · วิหารเพลิงนิรันดร์',
    backgroundPath: '/assets/backgrounds/bg_akari.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 50% 24%, #5c1912 0%, #240a16 52%, #09040e 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_aed61ef4.webp',
      closeup_gaze: '/assets/aistudio/2_43c457b5.webp',
      neon_angle_left: '/assets/aistudio/3_9a6e69f0.webp',
      dramatic_spotlight: '/assets/aistudio/4_ce4c05b1.webp',
      silk_glamour_zoom: '/assets/aistudio/5_52d0a478.webp',
      midnight_erotic_aura: '/assets/aistudio/6_3fbfd654.webp',
      secret_fever_halo: '/assets/aistudio/7_5c3292a1.webp',
    },
    worldId: 'festival',
    primaryColor: '#ff5c39',
    secondaryColor: '#facc15',
    accentGlow: 'rgba(255, 92, 57, 0.58)',
    particleShape: 'ember',
    unlockPoints: 0,
    voicePitch: 1.18,
    voiceRate: 1.1,
    dialogues: {
      greeting: 'บิดคันโยกให้สุดเลย! เทศกาลคืนนี้เพิ่งจะเริ่มร้อนแรงเท่านั้น!',
      select: 'อาการิมาแล้ว! มาสร้างสถิติคะแนนใหม่ให้ไฟลุกกันไปเลย!',
      characterGate: 'โอกาสเปลวเพลิง! รักษาจังหวะคอมโบให้ร้อนแรงต่อไปนะ!',
      bonus: 'โบนัสเทศกาล! กดตีโคมไฟเปลวเพลิงให้ตรงจังหวะเป๊ะๆ เลย!',
      fever: 'ฟีเวอร์เพลิงสวรรค์! แสงนีออนทั้งร้านอาร์เคดกำลังสว่างไสวเพื่อคุณ!',
      superFever: 'เทพธิดาขึ้นเวทีพร้อมกันแล้ว! จุดพลุเฉลิมฉลองให้สนั่นฟ้า!',
      victory: 'พลังไร้ขีดจำกัด! รอบนี้คุณจุดไฟให้ท้องฟ้ายามค่ำคืนสว่างจ้าเลย!',
    },
  },
  {
    id: 'reina',
    name: 'เรนะ',
    japaneseName: '玲奈',
    title: 'ราชินีกุหลาบราตรีกำมะหยี่',
    element: 'กุหลาบคริมสัน',
    personality: 'เย้ายวน มั่นใจ ทรงเสน่ห์',
    lore: 'โฉมงามแห่งเลานจ์นีออนโตเกียวในชุดราตรีกำมะหยี่สีแดงเข้ม เรนะหลงใหลเสียงลูกเหล็กกระทบหมุดในยามค่ำคืน และพร้อมมอบโชคลาภอันร้อนแรงให้ผู้กล้าที่สบตาเธอ',
    imagePath: '/assets/aistudio/1_49844cf9.webp',
    sanctuaryName: 'Crimson Rose Palace · วังกุหลาบสีชาด',
    backgroundPath: '/assets/backgrounds/bg_reina.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 42% 24%, #4c0d24 0%, #1e0717 54%, #09030b 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_49844cf9.webp',
      closeup_gaze: '/assets/aistudio/2_f3e6aba8.webp',
      neon_angle_left: '/assets/aistudio/3_f345987f.webp',
      dramatic_spotlight: '/assets/aistudio/4_9b33465d.webp',
      silk_glamour_zoom: '/assets/aistudio/5_9cc53d1d.webp',
      midnight_erotic_aura: '/assets/aistudio/6_0780b4e9.webp',
      secret_fever_halo: '/assets/aistudio/7_3f81aefe.webp',
    },
    worldId: 'festival',
    primaryColor: '#f43f5e',
    secondaryColor: '#fbbf24',
    accentGlow: 'rgba(244, 63, 94, 0.62)',
    particleShape: 'petal',
    unlockPoints: 0,
    voicePitch: 1.0,
    voiceRate: 0.94,
    dialogues: {
      greeting: 'คืนนี้แสงนีออนช่างเร่าร้อนนะคะ มาเริ่มเกมที่ทำให้หัวใจเต้นแรงด้วยกันสิ',
      select: 'เลือกเรนะแล้วเหรอคะ? เตรียมรับมนต์เสน่ห์แห่งกุหลาบสีแดงได้เลย',
      characterGate: 'โอกาสแห่งกุหลาบราตรี! จับจังหวะให้ดีแล้วรางวัลใหญ่จะเป็นของคุณ',
      bonus: 'ช่วงเวลาพิเศษสำหรับคุณคนเดียวค่ะ คว้าโบนัสกุหลาบทองไปเลย!',
      fever: 'ฟีเวอร์กุหลาบเพลิง! แสงสีชมพูแดงกำลังโอบกอดทั่วทั้งตู้เพื่อคุณ!',
      superFever: 'ค่ำคืนนี้เป็นของเราสองคน! ปลดปล่อยแจ็กพอตสุดหรูหราให้สุดขีด!',
      victory: 'น่าประทับใจมากค่ะ รอบหน้าอย่าลืมกลับมาพบเรนะอีกนะคะ',
    },
  },
  {
    id: 'kaori',
    name: 'คาโอริ',
    japaneseName: '香織',
    title: 'โฉมงามกิโมโนจันทราสีม่วง',
    element: 'กลิ่นบุปผาจันทรา',
    personality: 'อ่อนช้อย น่าค้นหา ชวนฝัน',
    lore: 'เทพธิดาผู้สวมกิโมโนไหมลาเวนเดอร์เปิดไหล่ใต้แสงจันทร์สีม่วง คาโอริเปี่ยมด้วยเสน่ห์ละมุนชวนหลงใหลและนำทางลูกเหล็กด้วยแรงดึงดูดอันลึกลับ',
    imagePath: '/assets/aistudio/1_c15185d9.webp',
    sanctuaryName: 'Moonlight Blossom Garden · สวนบุปผาแสงจันทร์',
    backgroundPath: '/assets/backgrounds/bg_kaori.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 50% 18%, #34195e 0%, #150b2e 54%, #070412 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_c15185d9.webp',
      closeup_gaze: '/assets/aistudio/2_66687d00.webp',
      neon_angle_left: '/assets/aistudio/3_62cec4c5.webp',
      dramatic_spotlight: '/assets/aistudio/4_75b18d3c.webp',
      silk_glamour_zoom: '/assets/aistudio/5_cb99275e.webp',
      midnight_erotic_aura: '/assets/aistudio/6_17efda3b.webp',
      secret_fever_halo: '/assets/aistudio/7_047c8b8a.webp',
    },
    worldId: 'sakura',
    primaryColor: '#a855f7',
    secondaryColor: '#e879f9',
    accentGlow: 'rgba(168, 85, 247, 0.6)',
    particleShape: 'petal',
    unlockPoints: 500,
    voicePitch: 1.04,
    voiceRate: 0.92,
    dialogues: {
      greeting: 'สายลมราตรีพัดพากลิ่นดอกไม้มาแล้วค่ะ ค่อยๆ บิดคันโยกอย่างนุ่มนวลนะคะ',
      select: 'คาโอริจะคอยเคียงข้างคุณใต้แสงจันทร์สีม่วงคืนนี้ค่ะ',
      characterGate: 'มนต์จันทราเปิดออกแล้ว ช่องรางวัลกำลังส่องแสงเชื้อเชิญคุณอยู่ค่ะ',
      bonus: 'โคมวิสทีเรียเปล่งประกายแล้ว จับจังหวะละมุนนี้ไว้ให้มั่นนะคะ',
      fever: 'ฟีเวอร์ราตรีสีม่วง! ปล่อยใจให้ล่องลอยไปกับคลื่นคะแนนอันเย้ายวนค่ะ!',
      superFever: 'แสงจันทร์และดอกไม้รวมเป็นหนึ่งเดียว มอบพรแจ็กพอตนิรันดร์แด่คุณ!',
      victory: 'ช่างเป็นค่ำคืนที่แสนหวานและงดงามเหลือเกินค่ะ',
    },
  },
  {
    id: 'yuki',
    name: 'ยูกิ',
    japaneseName: '雪',
    title: 'ผู้พยากรณ์ผลึกน้ำแข็งเงิน',
    element: 'ผลึกน้ำแข็ง',
    personality: 'ลึกลับ เยือกเย็น ชวนหลงใหล',
    lore: 'ผู้พิทักษ์ยอดเขาหิมะอันเงียบสงัด ดวงตาคริสตัลของยูกิมองเห็นเส้นทางลึกลับสู่ช่องซูเปอร์ด้านบนได้อย่างแม่นยำท่ามกลางพายุหมุดเหล็ก',
    imagePath: '/assets/aistudio/1_346852a3.webp',
    sanctuaryName: 'Frozen Crystal Kingdom · อาณาจักรผลึกเหมันต์',
    backgroundPath: '/assets/backgrounds/bg_yuki.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 60% 22%, #173766 0%, #0c1733 52%, #050814 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_346852a3.webp',
      closeup_gaze: '/assets/aistudio/2_1521ec06.webp',
      neon_angle_left: '/assets/aistudio/3_e5857b87.webp',
      dramatic_spotlight: '/assets/aistudio/4_1cb5524c.webp',
      silk_glamour_zoom: '/assets/aistudio/5_e0dd41fd.webp',
      midnight_erotic_aura: '/assets/aistudio/6_c1db606f.webp',
      secret_fever_halo: '/assets/aistudio/7_39fa0baf.webp',
    },
    worldId: 'crystal',
    primaryColor: '#a78bfa',
    secondaryColor: '#e2e8f0',
    accentGlow: 'rgba(167, 139, 250, 0.58)',
    particleShape: 'crystal',
    unlockPoints: 800,
    voicePitch: 0.96,
    voiceRate: 0.9,
    dialogues: {
      greeting: 'ความเงียบปกคลุมหน้ากระจก เหลือเพียงโชคชะตาและลูกเหล็กสีเงิน',
      select: 'คุณอัญเชิญยูกิแล้ว ให้ผลึกน้ำแข็งหล่อหลอมโชคลาภของคุณเถอะ',
      characterGate: 'โอกาสเหมันต์สีเงิน เวลากำลังโค้งงอตามจังหวะการยิงของคุณ',
      bonus: 'ลางบอกเหตุแห่งน้ำแข็งปรากฏแล้ว ทำลายผนึกให้ตรงแสงประกาย',
      fever: 'ฟีเวอร์หิมะเพชร! จงชมพายุคริสตัลสีเงินอันบริสุทธิ์!',
      superFever: 'พลังเทพธิดาสั่นพ้องพร้อมกัน ผลึกน้ำแข็งและแสงสว่างหลอมรวมเป็นหนึ่ง!',
      victory: 'เจิดจรัสหาได้ยาก ชื่อของคุณคู่ควรจะจารึกท่ามกลางหมู่ดาวฤดูหนาว',
    },
  },
  {
    id: 'mirai',
    name: 'มิไร',
    japaneseName: '未来',
    title: 'ดีว่าไซเบอร์พลาสม่านีออน',
    element: 'พลาสม่านีออน',
    personality: 'ล้ำสมัย เซ็กซี่ ขี้เล่น',
    lore: 'ไอดอลไซเบอร์สาวผมเงินประกายฟ้าแห่งอนาคตโตเกียว มิไรควบคุมจังหวะไฟ LED และโฮโลแกรมรอบตู้ปาจิงโกะ เปลี่ยนทุกการชิ่งของลูกเหล็กให้เป็นการแสดงคอนเสิร์ตสุดเร้าใจ',
    imagePath: '/assets/aistudio/1_d0a4a0bc.webp',
    sanctuaryName: 'Neon Plasma Dimension · มิติพลาสม่านีออน',
    backgroundPath: '/assets/backgrounds/bg_mirai.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 50% 26%, #2a115c 0%, #0d1a3b 52%, #060412 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_d0a4a0bc.webp',
      closeup_gaze: '/assets/aistudio/2_7c2c387e.webp',
      neon_angle_left: '/assets/aistudio/3_d369ec67.webp',
      dramatic_spotlight: '/assets/aistudio/4_39f047bf.webp',
      silk_glamour_zoom: '/assets/aistudio/5_93f3b16a.webp',
      midnight_erotic_aura: '/assets/aistudio/6_402603a4.webp',
      secret_fever_halo: '/assets/aistudio/7_b244a2d6.webp',
    },
    worldId: 'crystal',
    primaryColor: '#00f0ff',
    secondaryColor: '#ff3ea5',
    accentGlow: 'rgba(0, 240, 255, 0.62)',
    particleShape: 'crystal',
    unlockPoints: 1200,
    voicePitch: 1.15,
    voiceRate: 1.06,
    dialogues: {
      greeting: 'เชื่อมต่อระบบนีออนเรียบร้อย! คืนนี้มิไรจะพาคุณพุ่งทะยานสู่แจ็กพอตแห่งอนาคต!',
      select: 'ซิงโครไนซ์กับมิไร 100%! พร้อมเปิดโชว์แสงสีสุดเซ็กซี่แล้วหรือยัง?',
      characterGate: 'โอเวอร์คล็อกโอกาสเทพธิดา! ล็อกเป้าไปที่ช่องรางวัลกลางเลย!',
      bonus: 'โฮโลแกรมโบนัสทำงานแล้ว! กดจังหวะให้ตรงบีตดนตรีเลยนะ!',
      fever: 'ไซเบอร์ฟีเวอร์เต็มพิกัด! แสงสีฟ้าและชมพูนีออนกระหน่ำทั่วทั้งตู้!',
      superFever: 'อัลติเมตโอเวอร์ไดรฟ์! มิไรเปิดระบบแจ็กพอตสูงสุดให้คุณแล้ว!',
      victory: 'เพอร์เฟกต์สกอร์! สถิติของคุณสว่างจ้ากว่าป้ายไฟชินจูกุอีกนะ!',
    },
  },
  {
    id: 'hinata',
    name: 'ฮินาตะ',
    japaneseName: '日向',
    title: 'เทพธิดาแสงสุริยันศักดิ์สิทธิ์',
    element: 'แสงศักดิ์สิทธิ์',
    personality: 'สมาชิกพิเศษผู้เจิดจรัส',
    lore: 'เทพธิดาลับแห่งรุ่งอรุณมรกตและทองคำ ฮินาตะหลอมรวมธาตุศักดิ์สิทธิ์ มอบพรซูเปอร์ฟีเวอร์และแจ็กพอตอันเปล่งประกายแก่ผู้เล่นระดับตำนาน',
    imagePath: '/assets/aistudio/1_2f98d7c2.webp',
    sanctuaryName: 'Divine Light Sanctuary · วิหารแสงศักดิ์สิทธิ์',
    backgroundPath: '/assets/backgrounds/bg_hinata.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 50% 18%, #4b3214 0%, #1c1330 52%, #080614 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_2f98d7c2.webp',
      closeup_gaze: '/assets/aistudio/2_0b3769e8.webp',
      neon_angle_left: '/assets/aistudio/3_f0863c72.webp',
      dramatic_spotlight: '/assets/aistudio/4_e75cb095.webp',
      silk_glamour_zoom: '/assets/aistudio/5_ce88c5f8.webp',
      midnight_erotic_aura: '/assets/aistudio/6_3ea800d4.webp',
      secret_fever_halo: '/assets/aistudio/7_3e08147b.webp',
    },
    worldId: 'ocean',
    primaryColor: '#10b981',
    secondaryColor: '#fbbf24',
    accentGlow: 'rgba(251, 191, 36, 0.62)',
    particleShape: 'sunmote',
    unlockPoints: 2000,
    isSpecialTeamMember: true,
    voicePitch: 1.12,
    voiceRate: 0.98,
    dialogues: {
      greeting: 'แสงอรุณสีทองอวยพรถาดลูกเหล็กของคุณ ขอให้โชคดีนำทางทุกนัดค่ะ',
      select: 'ฮินาตะจุติแล้วค่ะ! เรามาปลุกประตูโทริอิแห่งสวรรค์ด้วยกันนะคะ',
      characterGate: 'โอกาสแสงสุริยัน! สีมรกตและทองคำส่องสว่างทุกช่องรางวัลแล้ว!',
      bonus: 'พรศักดิ์สิทธิ์ปรากฏขึ้นแล้ว! คว้าโบนัสลำแสงทองคำไปครองเลยค่ะ!',
      fever: 'ฟีเวอร์แห่งสรวงสวรรค์! ลูกเหล็กทุกลูกเปล่งประกายแห่งชัยชนะ!',
      superFever: 'พลังเทพธิดารวมใจเป็นหนึ่งเดียว! คว้ามงกุฎแห่งรุ่งอรุณไปเลย!',
      victory: 'เปล่งประกายอย่างแท้จริง! ตำนานของคุณส่องสว่างทั่วทั้งศาลเจ้าค่ะ!',
    },
  },
  {
    id: 'sora',
    name: 'โซระ',
    japaneseName: '空',
    title: 'นางเงือกลากูนไข่มุกเรืองแสง',
    element: 'คลื่นเรืองแสง',
    personality: 'สดใส เซ็กซี่ ชวนเคลิบเคลิ้ม',
    lore: 'เทพธิดาแห่งลากูนทะเลใต้แสงสนธยาในชุดรีสอร์ทประดับไข่มุก โซระแหวกว่ายท่ามกลางตู้ปลานีออน 3 มิติ พร้อมเรียกฝูงปลามงคลและฟองอากาศนำโชคเข้าสู่กระดานของคุณ',
    imagePath: '/assets/aistudio/1_2edaeb59.webp',
    sanctuaryName: 'Luminous Ocean Sky · ท้องทะเลเรืองแสง',
    backgroundPath: '/assets/backgrounds/bg_sora.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 50% 35%, #0c3d59 0%, #071e30 55%, #040b16 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_2edaeb59.webp',
      closeup_gaze: '/assets/aistudio/2_165e78fc.webp',
      neon_angle_left: '/assets/aistudio/3_4677404a.webp',
      dramatic_spotlight: '/assets/aistudio/4_58cd52aa.webp',
      silk_glamour_zoom: '/assets/aistudio/5_9017aa30.webp',
      midnight_erotic_aura: '/assets/aistudio/6_f834b9df.webp',
      secret_fever_halo: '/assets/aistudio/7_f532a07e.webp',
    },
    worldId: 'aquarium',
    primaryColor: '#06b6d4',
    secondaryColor: '#f472b6',
    accentGlow: 'rgba(6, 182, 212, 0.62)',
    particleShape: 'droplet',
    unlockPoints: 2500,
    voicePitch: 1.16,
    voiceRate: 1.0,
    dialogues: {
      greeting: 'น้ำทะเลคืนนี้อุ่นและเปล่งประกายมากเลยค่ะ มาดำดิ่งสู่คลื่นรางวัลกับโซระนะคะ',
      select: 'โซระพร้อมเปล่งประกายในลากูนแล้วค่ะ! จับตาดูคลื่นไข่มุกให้ดีนะ!',
      characterGate: 'กระแสน้ำเรืองแสง! ฝูงปลานีออนกำลังพาลูกเหล็กเข้าช่องพิเศษแล้วค่ะ!',
      bonus: 'ไข่มุกราตรีเปิดออกแล้ว! จับจังหวะให้ทันเพื่อรับคะแนนโบนัสสุดฉ่ำ!',
      fever: 'อควาเรียมฟีเวอร์! ท้องทะเลสีฟ้าชมพูกำลังเต้นระบำเพื่อคุณ!',
      superFever: 'คลื่นยักษ์แห่งมหาสมุทรไข่มุก! กวาดคะแนนซูเปอร์ฟีเวอร์ให้เต็มถาดเลย!',
      victory: 'สดชื่นและเร้าใจสุดๆ! โซระดีใจที่ได้ฉลองชัยชนะริมลากูนกับคุณค่ะ!',
    },
  },
  {
    id: 'ayame',
    name: 'อายาเมะ',
    japaneseName: '菖蒲',
    title: 'จักรพรรดินีบุปผาทองคำราตรี',
    element: 'รัศมีทองคำราตรี',
    personality: 'ลึกลับ หรูหรา เย้ายวนระดับตำนาน',
    lore: 'ราชินีลับองค์สูงสุดแห่งห้องวีไอพีกำมะหยี่ดำและทอง อายาเมะเปี่ยมด้วยรัศมีสง่างามและเสน่ห์อันร้อนแรง มีเพียงผู้เล่นระดับตำนานเท่านั้นที่จะปลดล็อกเธอและอัลบั้มลับทั้งหมดได้',
    imagePath: '/assets/aistudio/1_649012e0.webp',
    sanctuaryName: 'Golden Night Dimension · มิติราตรีทองคำ',
    backgroundPath: '/assets/backgrounds/bg_ayame.webp',
    backgroundFallbackGradient:
      'radial-gradient(circle at 38% 22%, #3f2b0d 0%, #170f1f 54%, #06040c 100%)',
    poseImages: {
      signature_front: '/assets/aistudio/1_649012e0.webp',
      closeup_gaze: '/assets/aistudio/2_858259ae.webp',
      neon_angle_left: '/assets/aistudio/3_c3840bac.webp',
      dramatic_spotlight: '/assets/aistudio/4_5d3b2779.webp',
      silk_glamour_zoom: '/assets/aistudio/5_2d1cd2d6.webp',
      midnight_erotic_aura: '/assets/aistudio/6_33cd5680.webp',
      secret_fever_halo: '/assets/aistudio/7_ce277fe4.webp',
    },
    worldId: 'ocean',
    primaryColor: '#fbbf24',
    secondaryColor: '#ec4899',
    accentGlow: 'rgba(251, 191, 36, 0.66)',
    particleShape: 'sunmote',
    unlockPoints: 4000,
    isSpecialTeamMember: true,
    voicePitch: 0.94,
    voiceRate: 0.9,
    dialogues: {
      greeting: 'ยินดีต้อนรับสู่ห้องรับรองสีทองค่ะ มีเพียงผู้คู่ควรเท่านั้นที่ได้ยืนเคียงข้างอายาเมะ',
      select: 'อายาเมะยอมรับคุณแล้วค่ะ คืนนี้ฉันจะมอบรางวัลระดับจักรพรรดินีให้เอง',
      characterGate: 'รัศมีบุปผาทองคำ! ทุกหมุดบนกระดานจะน้อมรับชัยชนะของคุณ',
      bonus: 'โบนัสห้องวีไอพีเปิดม่านแล้วค่ะ แสดงฝีมือให้ฉันประทับใจสิคะ',
      fever: 'ฟีเวอร์จักรพรรดินีทองคำ! แสงสีทองและชมพูนีออนจะตราตรึงไม่รู้ลืม!',
      superFever: 'บัลลังก์แห่งสิบเทพธิดาเปิดออกแล้ว! จงครอบครองแจ็กพอตสูงสุด!',
      victory: 'สมบูรณ์แบบไร้ที่ติ คุณคือผู้พิชิตตัวจริงของอายาเมะค่ะ',
    },
  },
];

export const ALL_GODDESSES: GoddessCharacter[] = FIVE_GODDESSES;

export const ALL_CHARACTER_IDS: CharacterId[] = FIVE_GODDESSES.map((c) => c.id);

export const GODDESS_MAP: Record<CharacterId, GoddessCharacter> = FIVE_GODDESSES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CharacterId, GoddessCharacter>
);

export const GODDESS_POSE_CATALOG: GoddessPoseDef[] = [
  {
    id: 'signature_front',
    order: 1,
    title: 'มุมเปิดตัวอาร์เคด (หน้าตรง)',
    subtitle: 'Arcade Signature Portrait',
    angleLabel: 'มุมหน้าตรง · เฟรมหลัก',
    tag: 'ปกติ',
    rarity: 'Common',
    description: 'ภาพประจำตัวใบหน้าต้นฉบับในกรอบไฟนีออนอาร์เคดญี่ปุ่นระดับพรีเมียม',
    requirementText: 'ปลดล็อกทันทีเมื่อครอบครองตัวละครนี้',
  },
  {
    id: 'closeup_gaze',
    order: 2,
    title: 'มุมโคลสอัพสบตาใกล้ชิด',
    subtitle: 'Intimate Close-Up Gaze',
    angleLabel: 'มุมโคลสอัพ · สบตาใกล้',
    tag: 'เสน่ห์',
    rarity: 'Common',
    description: 'ซูมระยะใกล้เน้นแววตาและรอยยิ้มอันมีเสน่ห์ด้วยใบหน้าเดิมพร้อมโบเก้ละมุน',
    requirementText: 'เล่นจบครบ 1 รอบ หรือสะสมคะแนนรวม 300 แต้ม',
    unlockSessions: 1,
    unlockPoints: 300,
  },
  {
    id: 'neon_angle_left',
    order: 3,
    title: 'มุมเอียงข้างแสงนีออนโตเกียว',
    subtitle: 'Tokyo Neon Side Tilt',
    angleLabel: 'มุมเอียง 3/4 · ริมไลต์นีออน',
    tag: 'นีออน',
    rarity: 'Rare',
    description: 'มุมกล้องเอียงสไตล์นิตยสารแฟชั่นโตเกียว สาดแสงริมไลต์ชมพู-ไซแอนตัดขอบใบหน้าเดิม',
    requirementText: 'สะสมคะแนนรวม 600 แต้ม หรือยิงลูกเหล็กครบ 40 ลูก',
    unlockPoints: 600,
    unlockBalls: 40,
  },
  {
    id: 'dramatic_spotlight',
    order: 4,
    title: 'มุมเงยสปอตไลต์ดีว่าหรูหรา',
    subtitle: 'Glamour Low-Angle Spotlight',
    angleLabel: 'มุมเงย · สปอตไลต์เวที',
    tag: 'เซ็กซี่',
    rarity: 'Rare',
    description: 'จัดแสงสปอตไลต์เฉียงลงบนไหล่และกรอบหน้าอย่างเย้ายวน ขับลุคเซ็กซี่หรูหราระดับเวที',
    requirementText: 'เข้าโหมดฟีเวอร์ 1 ครั้ง หรือสะสมคะแนนรวม 1,200 แต้ม',
    unlockFevers: 1,
    unlockPoints: 1200,
  },
  {
    id: 'silk_glamour_zoom',
    order: 5,
    title: 'มุมละมุนเซ็กซี่ผ้าไหมราตรี',
    subtitle: 'Velvet Silk Glamour',
    angleLabel: 'มุมสะท้อนข้าง · แสงกำมะหยี่',
    tag: 'เซ็กซี่',
    rarity: 'SR',
    description: 'มุมกล้องสะท้อนแสงโทนกุหลาบกำมะหยี่อุ่นๆ ละมุนชวนหลงใหล คงเค้าโครงใบหน้าเดิมครบถ้วน',
    requirementText: 'สะสมคะแนนรวม 2,000 แต้ม หรือยิงลูกเหล็กครบ 100 ลูก',
    unlockPoints: 2000,
    unlockBalls: 100,
  },
  {
    id: 'midnight_erotic_aura',
    order: 6,
    title: 'มุมอีโรติกแฟนตาซีแสงกุหลาบ',
    subtitle: 'Midnight Rose Fantasy Allure',
    angleLabel: 'มุมโคลสอัพเอียง · ออร่ากุหลาบราตรี',
    tag: 'อีโรติกแฟนตาซี',
    rarity: 'SR',
    description: 'บรรยากาศอีโรติกแฟนตาซียามเที่ยงคืน โทนชมพูม่วงเร่าร้อน ประกายกลีบกุหลาบและแววตาเย้ายวน',
    requirementText: 'เข้าโหมดฟีเวอร์ 3 ครั้ง หรือสะสมคะแนนรวม 3,200 แต้ม',
    unlockFevers: 3,
    unlockPoints: 3200,
  },
  {
    id: 'secret_fever_halo',
    order: 7,
    title: 'ภาพลับราชินีซูเปอร์ฟีเวอร์',
    subtitle: 'Secret Golden Halo Edition',
    angleLabel: 'มุมพิเศษ SSR · รัศมีทองคำ',
    tag: 'ภาพลับ SSR',
    rarity: 'SSR',
    description: 'การ์ดสะสมระดับลับสุดยอดพร้อมวงแหวนแสงทองคำและกรอบนิตยสารหรูหรา คงใบหน้าเดิมสุดคมชัด',
    requirementText: 'เข้าโหมดซูเปอร์ฟีเวอร์ 1 ครั้ง หรือสะสมคะแนนรวม 5,000 แต้ม',
    unlockSuperFevers: 1,
    unlockPoints: 5000,
  },
];

export function isCharacterEffectivelyUnlocked(
  characterId: CharacterId,
  profile: PlayerProfile,
  overridePoints?: number
): boolean {
  const char = GODDESS_MAP[characterId];
  if (!char) return false;
  const req = overridePoints ?? char.unlockPoints;
  if (req <= 0) return true;
  return profile.unlockedCharacters.includes(characterId) || profile.totalPoints >= req;
}

export function evaluatePoseUnlock(
  pose: GoddessPoseDef,
  characterUnlocked: boolean,
  profile: PlayerProfile
): PoseUnlockStatus {
  if (!characterUnlocked) {
    return {
      unlocked: false,
      progressPct: 0,
      statusText: 'ปลดล็อกตัวละครนี้ก่อน',
    };
  }

  if (
    !pose.unlockPoints &&
    !pose.unlockSessions &&
    !pose.unlockBalls &&
    !pose.unlockFevers &&
    !pose.unlockSuperFevers
  ) {
    return {
      unlocked: true,
      progressPct: 100,
      statusText: 'ปลดล็อกแล้ว',
    };
  }

  const checks: Array<{ met: boolean; ratio: number; label: string }> = [];

  if (pose.unlockPoints) {
    checks.push({
      met: profile.totalPoints >= pose.unlockPoints,
      ratio: Math.min(1, profile.totalPoints / pose.unlockPoints),
      label: `${profile.totalPoints.toLocaleString()}/${pose.unlockPoints.toLocaleString()} แต้ม`,
    });
  }
  if (pose.unlockSessions) {
    checks.push({
      met: profile.sessionsPlayed >= pose.unlockSessions,
      ratio: Math.min(1, profile.sessionsPlayed / pose.unlockSessions),
      label: `${profile.sessionsPlayed}/${pose.unlockSessions} รอบ`,
    });
  }
  if (pose.unlockBalls) {
    checks.push({
      met: profile.totalBallsLaunched >= pose.unlockBalls,
      ratio: Math.min(1, profile.totalBallsLaunched / pose.unlockBalls),
      label: `${profile.totalBallsLaunched}/${pose.unlockBalls} ลูก`,
    });
  }
  if (pose.unlockFevers) {
    checks.push({
      met: profile.feverCount >= pose.unlockFevers,
      ratio: Math.min(1, profile.feverCount / pose.unlockFevers),
      label: `ฟีเวอร์ ${profile.feverCount}/${pose.unlockFevers}`,
    });
  }
  if (pose.unlockSuperFevers) {
    checks.push({
      met: profile.superFeverCount >= pose.unlockSuperFevers,
      ratio: Math.min(1, profile.superFeverCount / pose.unlockSuperFevers),
      label: `ซูเปอร์ฟีเวอร์ ${profile.superFeverCount}/${pose.unlockSuperFevers}`,
    });
  }

  const unlocked = checks.some((c) => c.met);
  const bestCheck = checks.reduce((best, cur) => (cur.ratio > best.ratio ? cur : best), checks[0]);

  return {
    unlocked,
    progressPct: unlocked ? 100 : Math.round((bestCheck?.ratio ?? 0) * 100),
    statusText: unlocked ? 'ปลดล็อกแล้ว' : bestCheck?.label ?? pose.requirementText,
  };
}

export function countUnlockedPoses(
  characterId: CharacterId,
  profile: PlayerProfile,
  overridePoints?: number
): number {
  const charUnlocked = isCharacterEffectivelyUnlocked(characterId, profile, overridePoints);
  return GODDESS_POSE_CATALOG.filter(
    (pose) => evaluatePoseUnlock(pose, charUnlocked, profile).unlocked
  ).length;
}

export const COLLECTIBLES: CollectibleItem[] = [
  {
    id: 'first_launch',
    title: 'ลูกเหล็กสีเงินนัดแรก',
    japaneseTitle: '初玉',
    description: 'จบการเล่นรอบแรกที่ตู้ปาจิงโกะห้าเทพธิดาได้สำเร็จ',
    requirementText: 'เล่นจบ 1 รอบและบันทึกผล',
    characterId: 'sakura',
    rarity: 'Common',
  },
  {
    id: 'combo_master',
    title: 'จังหวะซากุระคอมโบ ×5',
    japaneseTitle: '五連舞',
    description: 'ทำคอมโบเข้าช่องรางวัลต่อเนื่องครบ 5 ครั้งในรอบเดียว',
    requirementText: 'ทำคอมโบถึง 5× ในหนึ่งรอบ',
    characterId: 'akari',
    rarity: 'Rare',
  },
  {
    id: 'character_blessing',
    title: 'พรแห่งเทพธิดา',
    japaneseTitle: '女神の祝福',
    description: 'ยิงลูกเหล็กเข้าช่องเทพธิดาและเปิดโหมดโอกาสเทพธิดาได้สำเร็จ',
    requirementText: 'เข้าช่องเทพธิดา (+50 คะแนน)',
    characterId: 'mizuki',
    rarity: 'Rare',
  },
  {
    id: 'fever_awakened',
    title: 'มงกุฎนีออนฟีเวอร์',
    japaneseTitle: 'フィーバー覚醒',
    description: 'ปลุกโหมดฟีเวอร์แสง RGB เต็มรูปแบบบนกระดานปาจิงโกะ',
    requirementText: 'เปิดใช้งานโหมดฟีเวอร์',
    characterId: 'sakura',
    rarity: 'SR',
  },
  {
    id: 'frost_oracle',
    title: 'ตราประทับเหมันต์สีเงิน',
    japaneseTitle: '氷雪の印',
    description: 'ปลดล็อก ยูกิ เทพธิดาแห่งผลึกน้ำแข็งผู้ลึกลับ',
    requirementText: 'สะสมคะแนนรวมครบ 800 คะแนน',
    characterId: 'yuki',
    rarity: 'SR',
  },
  {
    id: 'super_gate_sniper',
    title: 'พิชิตประตูโทริอิแจ็กพอต',
    japaneseTitle: '天照大当り',
    description: 'ยิงลูกเหล็กเข้าช่องซูเปอร์ 500 คะแนนด้านบนได้อย่างแม่นยำ',
    requirementText: 'เข้าช่องซูเปอร์ (+500 คะแนน)',
    characterId: 'hinata',
    rarity: 'SSR',
  },
  {
    id: 'super_fever_legend',
    title: 'ประสานพลังห้าเทพธิดา',
    japaneseTitle: '五神降臨',
    description: 'เปิดใช้งานโหมดซูเปอร์ฟีเวอร์และรวมพลังครบทั้งห้าเทพธิดา',
    requirementText: 'เปิดใช้งานโหมดซูเปอร์ฟีเวอร์',
    characterId: 'all',
    rarity: 'SSR',
  },
  {
    id: 'light_goddess_bond',
    title: 'รุ่งอรุณแห่งฮินาตะ',
    japaneseTitle: '日向の奇跡',
    description: 'ปลดล็อก ฮินาตะ เทพธิดาแสงสุริยันศักดิ์สิทธิ์',
    requirementText: 'สะสมคะแนนรวมครบ 2,000 คะแนน',
    characterId: 'hinata',
    rarity: 'SSR',
  },
];

export const DEFAULT_GAME_CONFIG: GameConfig = {
  scores: {
    normal: 10,
    character: 50,
    bonus: 100,
    fever: 300,
    super: 500,
  },
  startingBalls: 60,
  feverBonusBalls: 15,
  superFeverBonusBalls: 25,
  feverDurationSec: 18,
  superFeverDurationSec: 22,
  characterChanceDurationSec: 10,
  lightingPreset: 'arcade_full',
  defaultMusicVolume: 0.45,
  defaultSfxVolume: 0.75,
  defaultVoiceVolume: 0.7,
  characterUnlockOverrides: {},
  characterDialogueOverrides: {},
  isPublic: true,
};

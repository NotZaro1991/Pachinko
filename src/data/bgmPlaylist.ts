export interface BgmTrack {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  url: string;
}

export const BGM_PLAYLIST: readonly BgmTrack[] = [
  {
    id: 'track-01',
    index: 1,
    title: 'ซากุระ แสงนีออน',
    subtitle: 'Sakura Neon Theme',
    url: '/assets/aistudio/1_32edc328.mp3',
  },
  {
    id: 'track-02',
    index: 2,
    title: 'ยูกิ หิมะในใจ',
    subtitle: 'Yuki Winter Melody',
    url: '/assets/aistudio/2_38bb901e.mp3',
  },
  {
    id: 'track-03',
    index: 3,
    title: 'เดิมพันหัวใจ',
    subtitle: 'Crimson Heart Bet',
    url: '/assets/aistudio/3_2537610e.mp3',
  },
  {
    id: 'track-04',
    index: 4,
    title: 'แสงแห่งโชคชะตา',
    subtitle: 'Akari Light of Fate',
    url: '/assets/aistudio/4_ce2de413.mp3',
  },
  {
    id: 'track-05',
    index: 5,
    title: 'เสียงเพลงแห่งมหาสมุทร',
    subtitle: 'Mizuki Ocean Song',
    url: '/assets/aistudio/5_1bcad8b5.mp3',
  },
  {
    id: 'track-06',
    index: 6,
    title: 'ใต้แสงไฟสีคราม',
    subtitle: 'Midnight Indigo Glow',
    url: '/assets/aistudio/6_9e5392bf.mp3',
  },
  {
    id: 'track-07',
    index: 7,
    title: 'หัวใจไอดอล',
    subtitle: 'Idol Starlight Beat',
    url: '/assets/aistudio/7_502177c5.mp3',
  },
  {
    id: 'track-08',
    index: 8,
    title: 'จิ้งจอกแห่งโชคลาภ',
    subtitle: 'Nine-Tailed Kitsune',
    url: '/assets/aistudio/8_c6b98219.mp3',
  },
  {
    id: 'track-09',
    index: 9,
    title: 'ความฝันเหนือกาลเวลา',
    subtitle: 'Timeless Dream',
    url: '/assets/aistudio/9_cdf44607.mp3',
  },
  {
    id: 'track-10',
    index: 10,
    title: 'มายา ราชินีแห่งปาจิงโกะ',
    subtitle: 'Queen of Pachinko',
    url: '/assets/aistudio/10_741a50b0.mp3',
  },
] as const;

/**
 * Fisher-Yates shuffle that avoids placing `avoidFirstId` at index 0
 * so consecutive shuffle cycles never repeat the same track back-to-back.
 */
export function createShuffledBgmQueue(avoidFirstId?: string | null): BgmTrack[] {
  const pool: BgmTrack[] = [...BGM_PLAYLIST];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  if (avoidFirstId && pool.length > 1 && pool[0].id === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
    const tmp = pool[0];
    pool[0] = pool[swapIdx];
    pool[swapIdx] = tmp;
  }

  return pool;
}

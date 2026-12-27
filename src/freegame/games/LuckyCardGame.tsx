import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Shuffle, Sparkles, Star } from 'lucide-react';
import { GODDESS_MAP } from '../../data/characters';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface AnimeCardPortrait {
  characterName: string;
  imageUrl: string;
  accentColor: string;
}

interface CardSlot {
  slotIndex: number;
  label: string;
  subtitle: string;
  points: number;
  tier: FreeGameTier;
  accent: string;
}

// Pool of all real uploaded anime goddess portraits across all 10 characters (70 images)
const ALL_ANIME_PORTRAITS: AnimeCardPortrait[] = Object.values(GODDESS_MAP).flatMap((g) => {
  const poseUrls = g.poseImages ? Object.values(g.poseImages).filter(Boolean) : [];
  const urls = poseUrls.length > 0 ? poseUrls : [g.imagePath];
  return urls.map((url) => ({
    characterName: g.name,
    imageUrl: url as string,
    accentColor: g.primaryColor,
  }));
});

function pickRandomThreePortraits(prevUrls: string[] = []): [AnimeCardPortrait, AnimeCardPortrait, AnimeCardPortrait] {
  const pool = [...ALL_ANIME_PORTRAITS];
  // Shuffle pool
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const chosen: AnimeCardPortrait[] = [];
  const usedNames = new Set<string>();

  // Prefer 3 different characters and images different from previous cycle
  for (const item of pool) {
    if (chosen.length >= 3) break;
    if (!usedNames.has(item.characterName) && !prevUrls.includes(item.imageUrl)) {
      chosen.push(item);
      usedNames.add(item.characterName);
    }
  }
  for (const item of pool) {
    if (chosen.length >= 3) break;
    if (!chosen.some((c) => c.imageUrl === item.imageUrl)) {
      chosen.push(item);
    }
  }

  return [chosen[0], chosen[1], chosen[2]];
}

function buildShuffledDeck(): CardSlot[] {
  const jackpotPts = [650, 720, 800][Math.floor(Math.random() * 3)];
  const greatPts = [260, 320, 380][Math.floor(Math.random() * 3)];
  const normalPts = [100, 120, 160][Math.floor(Math.random() * 3)];

  const raw: Omit<CardSlot, 'slotIndex'>[] = [
    {
      label: 'ไพ่ทองคำระดับตำนาน',
      subtitle: 'มหาโชค · รางวัลสูงสุด',
      points: jackpotPts,
      tier: 'jackpot',
      accent: '#fbbf24',
    },
    {
      label: 'ไพ่คริสตัลหายาก',
      subtitle: 'โชคใหญ่ · โบนัสสูง',
      points: greatPts,
      tier: 'great',
      accent: '#22d3ee',
    },
    {
      label: 'ไพ่นำโชค',
      subtitle: 'โชคดี · โบนัสพิเศษ',
      points: normalPts,
      tier: 'good',
      accent: '#c084fc',
    },
  ];

  // Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }

  return raw.map((card, idx) => ({ ...card, slotIndex: idx }));
}

export function LuckyCardGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const deck = useMemo(() => buildShuffledDeck(), [roundId]);
  const [portraits, setPortraits] = useState<
    [AnimeCardPortrait, AnimeCardPortrait, AnimeCardPortrait]
  >(() => pickRandomThreePortraits());
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [revealAll, setRevealAll] = useState(false);
  const lockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setSelectedIndex(null);
    setRevealAll(false);
    lockedRef.current = false;
    setPortraits(pickRandomThreePortraits());
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [roundId]);

  // Continuously cycle 3 random anime girl portraits while the player has not picked yet
  useEffect(() => {
    if (disabled || selectedIndex !== null) return;
    const interval = window.setInterval(() => {
      setPortraits((prev) => pickRandomThreePortraits(prev.map((p) => p.imageUrl)));
    }, 2400);
    return () => window.clearInterval(interval);
  }, [disabled, selectedIndex]);

  const handlePickCard = (idx: number) => {
    if (disabled || lockedRef.current || selectedIndex !== null) return;
    lockedRef.current = true;
    setSelectedIndex(idx);
    soundEngine.ensureContext();
    soundEngine.playUiClick();

    const chosen = deck[idx];
    const chosenPortrait = portraits[idx];

    const t1 = window.setTimeout(() => {
      setRevealAll(true);
      if (chosen.tier === 'jackpot') {
        soundEngine.playSuperFeverActivate();
      } else if (chosen.tier === 'great') {
        soundEngine.playBonusActivate();
      } else {
        soundEngine.playGateHit('normal');
      }
    }, 420);

    const t2 = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'lucky_card',
        gameTitle: 'ไพ่นำโชค 3 ใบ',
        points: chosen.points,
        tier: chosen.tier,
        summary: `เปิดได้ ${chosen.label} (${chosenPortrait.characterName})`,
        detail: `เลือกไพ่ใบที่ ${idx + 1} · ภาพเทพธิดา ${chosenPortrait.characterName}`,
        createdAtMs: Date.now(),
      });
    }, 1050);

    timersRef.current.push(t1, t2);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-cyan-300">
          <Shuffle className="h-3.5 w-3.5 text-pink-300" />
          <span>ไพ่นำโชคเทพธิดาอนิเมะ · สุ่มเปลี่ยนภาพสาวอนิเมะ 3 ใบอัตโนมัติ</span>
        </div>
        <p className="mt-1 text-sm text-zinc-200">
          {selectedIndex === null
            ? 'แตะเลือกไพ่เทพธิดา 1 ใบจาก 3 ใบ เพื่อลุ้นไพ่ทองคำระดับตำนานสูงสุด +800 แต้ม'
            : 'กำลังเปิดเผยผลรางวัลไพ่ทั้งหมด...'}
        </p>
      </div>

      <div className="grid w-full max-w-xl grid-cols-3 gap-3 sm:gap-5">
        {deck.map((card, idx) => {
          const isChosen = selectedIndex === idx;
          const isFlipped = isChosen || revealAll;
          const portrait = portraits[idx];

          return (
            <button
              key={`${roundId}-${idx}`}
              type="button"
              disabled={disabled || selectedIndex !== null}
              onClick={() => handlePickCard(idx)}
              aria-label={`เลือกไพ่เทพธิดาใบที่ ${idx + 1}`}
              className={`group relative aspect-[3/4.4] w-full cursor-pointer transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-default ${
                selectedIndex === null
                  ? 'hover:-translate-y-2 hover:scale-[1.03] active:scale-95'
                  : isChosen
                    ? 'scale-105'
                    : 'opacity-80'
              }`}
              style={{ perspective: '1000px' }}
            >
              <div
                className="relative h-full w-full transition-transform duration-500"
                style={{
                  transformStyle: 'preserve-3d',
                  WebkitTransformStyle: 'preserve-3d',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Card Face Before Pick (Randomly Cycling Anime Goddess Portrait) */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-pink-400/70 bg-[#160b33] shadow-[0_14px_28px_rgba(0,0,0,0.78)] transition-colors group-hover:border-cyan-300"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(0deg) translateZ(1px)',
                    boxShadow: `0 12px 26px rgba(0,0,0,0.78), 0 0 18px ${portrait.accentColor}33`,
                  }}
                >
                  <img
                    key={portrait.imageUrl}
                    src={portrait.imageUrl}
                    alt={`ไพ่เทพธิดา ${portrait.characterName}`}
                    className="h-full w-full object-cover object-top transition-opacity duration-500"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d051c]/95 via-transparent to-[#0d051c]/65" />

                  <div className="absolute inset-x-0 top-0 flex items-center justify-between px-2.5 py-2 text-[10px] font-bold text-white">
                    <span className="rounded bg-black/65 px-1.5 py-0.5 text-amber-200">
                      ใบที่ {idx + 1}
                    </span>
                    <Sparkles className="h-3.5 w-3.5 text-amber-300 drop-shadow" />
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-2 text-center">
                    <div className="font-plaque text-xs text-white drop-shadow sm:text-sm">
                      {portrait.characterName}
                    </div>
                    <div className="mt-1 rounded-md border border-cyan-300/40 bg-[#170b33]/90 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                      กดเปิดลุ้นรางวัล
                    </div>
                  </div>
                </div>

                {/* Card Back / Revealed Reward (Shows Portrait Backdrop + Reward) */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-2xl border-2 bg-[#120b2a] p-2.5 shadow-2xl"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(1px)',
                    borderColor: isChosen ? card.accent : '#475569',
                    boxShadow: isChosen ? `0 0 24px ${card.accent}66` : undefined,
                  }}
                >
                  <img
                    src={portrait.imageUrl}
                    alt={portrait.characterName}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-25"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0519]/85 via-[#0f0724]/75 to-[#0b0519]/92" />

                  <div
                    className="relative z-10 text-[10px] font-extrabold tracking-wide"
                    style={{ color: card.accent }}
                  >
                    {isChosen ? 'ไพ่ที่คุณเลือก' : 'ไพ่ที่เหลือ'}
                  </div>

                  <div className="relative z-10 flex flex-col items-center text-center">
                    {card.tier === 'jackpot' ? (
                      <Crown className="h-8 w-8 text-amber-300 sm:h-9 sm:w-9" />
                    ) : (
                      <Star
                        className="h-7 w-7 sm:h-8 sm:w-8"
                        style={{ color: card.accent }}
                      />
                    )}
                    <div
                      className="font-mono-num mt-1.5 text-2xl font-black sm:text-3xl"
                      style={{ color: card.accent }}
                    >
                      +{card.points}
                    </div>
                    <div className="mt-1 text-[11px] font-bold text-white">{card.label}</div>
                    <div className="text-[10px] text-zinc-200">{card.subtitle}</div>
                  </div>

                  <div className="relative z-10 text-[10px] font-semibold text-amber-200">
                    {portrait.characterName} ·{' '}
                    {card.tier === 'jackpot'
                      ? 'รางวัลสูงสุด'
                      : card.tier === 'great'
                        ? 'รางวัลยอดเยี่ยม'
                        : 'รางวัลดีมาก'}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

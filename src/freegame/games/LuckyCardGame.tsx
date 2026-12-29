import { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Sparkles, Star } from 'lucide-react';
import { GODDESS_MAP } from '../../data/characters';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface AnimeCardPortrait {
  characterName: string;
  characterTitle: string;
  imageUrl: string;
  accentColor: string;
}

interface CardSlot {
  slotIndex: number;
  rarityBadge: 'ธรรมดา' | 'หายาก' | 'SUPER RARE' | 'JACKPOT';
  label: string;
  points: number;
  tier: FreeGameTier;
  accent: string;
  portrait: AnimeCardPortrait;
}

const ALL_ANIME_PORTRAITS: AnimeCardPortrait[] = Object.values(GODDESS_MAP).map((g) => ({
  characterName: g.name,
  characterTitle: g.title,
  imageUrl: g.imagePath,
  accentColor: g.primaryColor,
}));

function pickThreeDistinctPortraits(): [AnimeCardPortrait, AnimeCardPortrait, AnimeCardPortrait] {
  const pool = [...ALL_ANIME_PORTRAITS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return [pool[0], pool[1], pool[2]];
}

function buildShuffledDeck(): CardSlot[] {
  const portraits = pickThreeDistinctPortraits();

  // Top card is either JACKPOT (+800) or SUPER RARE (+550/+650) for authentic arcade excitement,
  // paired with Rare (+300/+350) and Common (+120/+180)
  const topIsJackpot = Math.random() < 0.65;
  const raw: Array<Omit<CardSlot, 'slotIndex' | 'portrait'>> = [
    topIsJackpot
      ? {
          rarityBadge: 'JACKPOT',
          label: 'การ์ดเทพธิดาทองคำตำนาน',
          points: 800,
          tier: 'jackpot',
          accent: '#fbbf24',
        }
      : {
          rarityBadge: 'SUPER RARE',
          label: 'การ์ดเทพธิดาระดับซูเปอร์แรร์',
          points: 600,
          tier: 'great',
          accent: '#f472b6',
        },
    {
      rarityBadge: 'หายาก',
      label: 'การ์ดเทพธิดาคริสตัลหายาก',
      points: [280, 320, 380][Math.floor(Math.random() * 3)],
      tier: 'great',
      accent: '#22d3ee',
    },
    {
      rarityBadge: 'ธรรมดา',
      label: 'การ์ดเทพธิดานำโชค',
      points: [120, 150, 180][Math.floor(Math.random() * 3)],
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

  return raw.map((card, idx) => ({
    ...card,
    slotIndex: idx,
    portrait: portraits[idx],
  }));
}

const BURST_PARTICLES = [
  { x: '-58%', y: '-55%', delay: '0ms', color: '#fde047' },
  { x: '62%', y: '-52%', delay: '40ms', color: '#f472b6' },
  { x: '-72%', y: '-8%', delay: '70ms', color: '#22d3ee' },
  { x: '74%', y: '-10%', delay: '100ms', color: '#fde047' },
  { x: '-45%', y: '56%', delay: '60ms', color: '#c084fc' },
  { x: '48%', y: '58%', delay: '90ms', color: '#fbbf24' },
  { x: '0%', y: '-72%', delay: '20ms', color: '#ffffff' },
  { x: '0%', y: '68%', delay: '110ms', color: '#f472b6' },
];

export function LuckyCardGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const deck = useMemo(() => buildShuffledDeck(), [roundId]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [revealAll, setRevealAll] = useState(false);
  const [burstActive, setBurstActive] = useState(false);

  const lockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setSelectedIndex(null);
    setRevealAll(false);
    setBurstActive(false);
    lockedRef.current = false;
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [roundId]);

  const handlePickCard = (idx: number) => {
    if (disabled || lockedRef.current || selectedIndex !== null) return;
    lockedRef.current = true;
    setSelectedIndex(idx);
    soundEngine.ensureContext();
    soundEngine.playCardFlip();

    const chosen = deck[idx];

    const t0 = window.setTimeout(() => {
      setBurstActive(true);
      if (chosen.tier === 'jackpot') {
        soundEngine.playSuperFeverActivate();
      } else if (chosen.tier === 'great') {
        soundEngine.playBonusActivate();
      } else {
        soundEngine.playGateHit('normal');
      }
    }, 280);

    const t1 = window.setTimeout(() => {
      setRevealAll(true);
      soundEngine.playCardFlip();
    }, 620);

    const t2 = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'lucky_card',
        gameTitle: 'ไพ่นำโชค 3 ใบ',
        points: chosen.points,
        tier: chosen.tier,
        summary: `ระดับ ${chosen.rarityBadge} · เทพธิดา ${chosen.portrait.characterName}`,
        detail: `เลือกไพ่ใบที่ ${idx + 1} · ${chosen.label} (+${chosen.points} แต้ม)`,
        createdAtMs: Date.now(),
      });
    }, 1550);

    timersRef.current.push(t0, t1, t2);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-5 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/45 bg-pink-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-pink-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>ไพ่นำโชค 3 ใบ · การ์ดสาวอนิเมะญี่ปุ่น 3 ตัวละคร</span>
        </div>
        <p className="mt-2 text-sm font-medium text-zinc-200">
          {selectedIndex === null
            ? 'แตะเลือกไพ่คว่ำหน้าเพียง 1 ใบ ลุ้นเปิดการ์ดเทพธิดาระดับ JACKPOT สูงสุด +800 แต้ม!'
            : 'กำลังพลิกไพ่ 3 มิติ และเปิดเผยการ์ดทั้ง 3 ใบ...'}
        </p>
      </div>

      {/* 3 Face-Down Neon Sakura Cards -> 3D Flip Reveal */}
      <div className="grid w-full max-w-2xl grid-cols-3 gap-3 sm:gap-5">
        {deck.map((card, idx) => {
          const isChosen = selectedIndex === idx;
          const isFlipped = isChosen || revealAll;

          return (
            <button
              key={`${roundId}-${idx}`}
              type="button"
              disabled={disabled || selectedIndex !== null}
              onClick={() => handlePickCard(idx)}
              aria-label={`เลือกไพ่นำโชคใบที่ ${idx + 1}`}
              className={`group relative aspect-[3/4.5] w-full cursor-pointer touch-manipulation transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 disabled:cursor-default ${
                selectedIndex === null
                  ? 'hover:-translate-y-2.5 hover:scale-[1.03] active:scale-95'
                  : isChosen
                    ? 'z-10 scale-[1.06]'
                    : 'scale-[0.97] opacity-80'
              }`}
              style={{ perspective: '1200px' }}
            >
              {/* Star & Gold Coin Particle Burst on Chosen Card */}
              {isChosen && burstActive && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                  {BURST_PARTICLES.map((pt, pIdx) => (
                    <span
                      key={pIdx}
                      className="absolute h-2.5 w-2.5 animate-ping rounded-full"
                      style={{
                        backgroundColor: pt.color,
                        boxShadow: `0 0 12px ${pt.color}`,
                        transform: `translate(${pt.x}, ${pt.y})`,
                        animationDelay: pt.delay,
                      }}
                    />
                  ))}
                </div>
              )}

              <div
                className="relative h-full w-full transition-transform duration-700"
                style={{
                  transformStyle: 'preserve-3d',
                  WebkitTransformStyle: 'preserve-3d',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* FRONT SIDE (Face-Down Ornate Japanese Sakura Neon Card Back) */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-2xl border-2 border-pink-400/80 bg-gradient-to-b from-[#2a0c4e] via-[#170933] to-[#0c0521] p-3 shadow-[0_14px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(244,114,182,0.28)] transition-all group-hover:border-amber-300 group-hover:shadow-[0_16px_34px_rgba(0,0,0,0.85),0_0_28px_rgba(251,191,36,0.45)]"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(0deg) translateZ(1px)',
                  }}
                >
                  {/* Decorative Inner Ornate Gold Frame */}
                  <div className="pointer-events-none absolute inset-2 rounded-xl border border-amber-300/35" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 22% 18%, #f472b6 0%, transparent 32%), radial-gradient(circle at 80% 82%, #38bdf8 0%, transparent 35%)',
                    }}
                  />

                  <div className="relative z-10 flex w-full items-center justify-between text-[10px] font-black text-amber-200">
                    <span className="rounded bg-black/55 px-1.5 py-0.5">ใบที่ {idx + 1}</span>
                    <Sparkles className="h-3.5 w-3.5 text-pink-300" />
                  </div>

                  {/* Glowing Center Emblem */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-300/80 bg-gradient-to-br from-pink-500/30 via-purple-600/40 to-amber-400/25 shadow-[0_0_24px_rgba(251,191,36,0.45)] transition-transform duration-300 group-hover:scale-110 sm:h-16 sm:w-16"
                    >
                      <span className="font-display text-3xl font-black text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]">
                        ?
                      </span>
                    </div>
                    <div className="mt-2.5 text-[11px] font-extrabold tracking-wide text-pink-200">
                      ไพ่เทพธิดานีออน
                    </div>
                  </div>

                  <div className="relative z-10 w-full rounded-lg border border-pink-300/40 bg-gradient-to-r from-pink-600/80 via-fuchsia-600/80 to-purple-600/80 py-1.5 text-center text-[10px] font-black text-white shadow-md sm:text-xs">
                    แตะเลือกใบนี้
                  </div>
                </div>

                {/* REVEALED SIDE (Full Japanese Anime Goddess Portrait + Rarity + Points) */}
                <div
                  className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-[#120826] shadow-2xl"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(1px)',
                    borderColor: isChosen ? card.accent : '#64748b',
                    boxShadow: isChosen
                      ? `0 0 32px ${card.accent}88, inset 0 0 18px ${card.accent}44`
                      : '0 10px 24px rgba(0,0,0,0.75)',
                  }}
                >
                  {/* Full Vibrant Anime Goddess Portrait */}
                  <img
                    src={card.portrait.imageUrl}
                    alt={card.portrait.characterName}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090418]/80 via-transparent via-45% to-[#090418]/96" />

                  {/* Top Rarity & Chosen Ribbon */}
                  <div className="relative z-10 flex items-center justify-between gap-1 px-2 pt-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow sm:text-[10px]"
                      style={{
                        backgroundColor: card.accent,
                        color: card.tier === 'jackpot' || card.tier === 'great' ? '#090714' : '#ffffff',
                      }}
                    >
                      {card.rarityBadge}
                    </span>
                    {isChosen && (
                      <span className="rounded-md border border-white/60 bg-black/75 px-1.5 py-0.5 text-[9px] font-black text-amber-200">
                        ใบที่คุณเลือก
                      </span>
                    )}
                  </div>

                  {/* Bottom Goddess Name + Points Reveal */}
                  <div className="relative z-10 px-2 pb-2.5 pt-6 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {card.tier === 'jackpot' ? (
                        <Crown className="h-4 w-4 text-amber-300 drop-shadow" />
                      ) : (
                        <Star className="h-3.5 w-3.5" style={{ color: card.accent }} />
                      )}
                      <span className="font-plaque truncate text-xs text-white drop-shadow sm:text-sm">
                        {card.portrait.characterName}
                      </span>
                    </div>

                    <div
                      className="font-mono-num mt-0.5 text-xl font-black leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-3xl"
                      style={{ color: card.accent }}
                    >
                      +{card.points}
                    </div>
                    <div className="mt-1 truncate text-[10px] font-semibold text-zinc-200">
                      {card.label}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Rarity Tier Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
        <span className="rounded-lg border border-purple-400/35 bg-[#160b30] px-2.5 py-1 text-purple-200">
          ธรรมดา +120~180
        </span>
        <span className="rounded-lg border border-cyan-400/35 bg-[#0c1a36] px-2.5 py-1 text-cyan-200">
          หายาก +280~380
        </span>
        <span className="rounded-lg border border-pink-400/45 bg-[#290b2e] px-2.5 py-1 text-pink-200">
          SUPER RARE +600
        </span>
        <span className="rounded-lg border border-amber-400/60 bg-[#2b1a08] px-2.5 py-1 text-amber-300">
          JACKPOT +800
        </span>
      </div>
    </div>
  );
}

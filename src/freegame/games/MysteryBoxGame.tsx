import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface ChestVisualTheme {
  boxName: string;
  bodyTop: string;
  bodyBottom: string;
  trimColor: string;
  glowColor: string;
}

interface MysteryChest extends ChestVisualTheme {
  points: number;
  tier: FreeGameTier;
  rewardName: string;
  tierLabel: string;
}

// 4 Distinct Colored Glowing Chests: Gold, Sapphire Blue, Amethyst Purple, Emerald Green
const BOX_THEMES: ChestVisualTheme[] = [
  {
    boxName: 'กล่องสีทอง',
    bodyTop: '#f59e0b',
    bodyBottom: '#92400e',
    trimColor: '#fef08a',
    glowColor: '#fbbf24',
  },
  {
    boxName: 'กล่องสีน้ำเงิน',
    bodyTop: '#0ea5e9',
    bodyBottom: '#1d4ed8',
    trimColor: '#bae6fd',
    glowColor: '#38bdf8',
  },
  {
    boxName: 'กล่องสีม่วง',
    bodyTop: '#a855f7',
    bodyBottom: '#581c87',
    trimColor: '#e9d5ff',
    glowColor: '#c084fc',
  },
  {
    boxName: 'กล่องสีเขียว',
    bodyTop: '#10b981',
    bodyBottom: '#065f46',
    trimColor: '#a7f3d0',
    glowColor: '#34d399',
  },
];

// Exact 4 Reward Tiers per Specification:
// กล่องธรรมดา +50 | กล่องเงิน +150 | กล่องทอง +350 | กล่องเพชร +750
function buildMysteryBoxes(): MysteryChest[] {
  const rewards: Array<{
    points: number;
    tier: FreeGameTier;
    rewardName: string;
    tierLabel: string;
  }> = [
    { points: 750, tier: 'jackpot', rewardName: 'กล่องเพชร', tierLabel: 'DIAMOND JACKPOT' },
    { points: 350, tier: 'great', rewardName: 'กล่องทอง', tierLabel: 'GOLD TREASURE' },
    { points: 150, tier: 'good', rewardName: 'กล่องเงิน', tierLabel: 'SILVER BONUS' },
    { points: 50, tier: 'normal', rewardName: 'กล่องธรรมดา', tierLabel: 'CLASSIC REWARD' },
  ];

  for (let i = rewards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rewards[i];
    rewards[i] = rewards[j];
    rewards[j] = tmp;
  }

  return BOX_THEMES.map((theme, idx) => ({
    ...theme,
    ...rewards[idx],
  }));
}

export function TreasureChestSvg({
  theme,
  opened,
  className = 'h-24 w-24',
}: {
  theme: ChestVisualTheme;
  opened: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 110 100" className={className} aria-hidden="true">
      {/* Golden Light Burst Rays When Opened */}
      {opened && (
        <g>
          <polygon points="55,46 18,4 42,4" fill="#fde047" fillOpacity="0.6" />
          <polygon points="55,46 68,4 92,4" fill="#fde047" fillOpacity="0.6" />
          <polygon points="55,46 44,2 66,2" fill="#ffffff" fillOpacity="0.75" />
          <circle cx="55" cy="44" r="18" fill="#fef08a" fillOpacity="0.65" />
        </g>
      )}

      {/* Chest Lid (Tilts Open in 2.5D) */}
      <g
        style={{
          transformOrigin: '55px 46px',
          transform: opened ? 'translateY(-14px) rotate(-18deg)' : 'translateY(0px) rotate(0deg)',
          transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <path
          d="M16 44 C16 24, 94 24, 94 44 Z"
          fill={theme.bodyTop}
          stroke={theme.trimColor}
          strokeWidth="3.5"
        />
        <rect x="26" y="29" width="8" height="15" rx="2" fill={theme.trimColor} opacity="0.85" />
        <rect x="76" y="29" width="8" height="15" rx="2" fill={theme.trimColor} opacity="0.85" />
        <rect x="14" y="42" width="82" height="7" rx="3" fill={theme.trimColor} />
      </g>

      {/* Chest Base Body */}
      <rect
        x="17"
        y="48"
        width="76"
        height="40"
        rx="8"
        fill={theme.bodyBottom}
        stroke={theme.trimColor}
        strokeWidth="3.5"
      />
      {/* Metallic Vertical Straps */}
      <rect x="27" y="49" width="7" height="38" fill={theme.trimColor} opacity="0.85" />
      <rect x="76" y="49" width="7" height="38" fill={theme.trimColor} opacity="0.85" />

      {/* Center Emblem: Golden '?' When Closed, Sparkling Gem When Opened */}
      {!opened ? (
        <g>
          <circle cx="55" cy="68" r="14" fill="#180a33" stroke="#fde047" strokeWidth="2.8" />
          <text
            x="55"
            y="75"
            textAnchor="middle"
            fill="#fde047"
            fontSize="21"
            fontWeight="900"
            fontFamily="Orbitron, sans-serif"
          >
            ?
          </text>
        </g>
      ) : (
        <g>
          <polygon
            points="55,53 67,65 55,80 43,65"
            fill="#fde047"
            stroke="#ffffff"
            strokeWidth="2.2"
          />
          <circle cx="38" cy="40" r="3.5" fill="#fde047" />
          <circle cx="72" cy="37" r="3" fill="#ffffff" />
          <circle cx="55" cy="27" r="4" fill="#fef08a" />
        </g>
      )}
    </svg>
  );
}

export function MysteryBoxGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const chests = useMemo(() => buildMysteryBoxes(), [roundId]);
  const [openedIdx, setOpenedIdx] = useState<number | null>(null);
  const [revealAll, setRevealAll] = useState(false);

  const lockedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setOpenedIdx(null);
    setRevealAll(false);
    lockedRef.current = false;
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [roundId]);

  const handleOpenBox = (idx: number) => {
    if (disabled || lockedRef.current || openedIdx !== null) return;
    lockedRef.current = true;
    setOpenedIdx(idx);
    soundEngine.ensureContext();
    const chosen = chests[idx];
    soundEngine.playChestOpen(chosen.tier === 'jackpot' || chosen.tier === 'great');

    const t1 = window.setTimeout(() => {
      setRevealAll(true);
      if (chosen.tier === 'jackpot') {
        soundEngine.playSuperFeverActivate();
      } else if (chosen.tier === 'great') {
        soundEngine.playBonusActivate();
      }
    }, 520);

    const t2 = window.setTimeout(() => {
      onCompleteRef.current({
        roundId,
        gameId: 'mystery_box',
        gameTitle: 'กล่องสมบัติปริศนา',
        points: chosen.points,
        tier: chosen.tier,
        summary: `เปิดได้ ${chosen.rewardName} (+${chosen.points} แต้ม)`,
        detail: `เลือกเปิด${chosen.boxName} · ${chosen.tierLabel}`,
        createdAtMs: Date.now(),
      });
    }, 1480);

    timersRef.current.push(t1, t2);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-sky-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>ห้องสมบัติแฟนตาซี · กล่องปริศนา 4 สี (ทอง · น้ำเงิน · ม่วง · เขียว)</span>
        </div>
        <p className="mt-2 text-sm font-medium text-zinc-200">
          {openedIdx === null
            ? 'เลือกเปิดหีบสมบัติ 1 ใน 4 กล่อง ลุ้นเปิดเจอ "กล่องเพชร" สูงสุด +750 แต้ม!'
            : 'ฝาหีบกำลังเปิดออกพร้อมแสงทอง... แสดงสมบัติในทุกกล่องอย่างโปร่งใส!'}
        </p>
      </div>

      {/* Fantasy Treasure Vault Stage Backdrop */}
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-sky-400/45 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.82)] sm:p-6"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(56,189,248,0.28) 0%, rgba(49,16,96,0.92) 48%, #09051a 100%)',
        }}
      >
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {chests.map((chest, idx) => {
            const isPicked = openedIdx === idx;
            const isRevealed = isPicked || revealAll;

            return (
              <button
                key={`${roundId}-${idx}`}
                type="button"
                disabled={disabled || openedIdx !== null}
                onClick={() => handleOpenBox(idx)}
                aria-label={`เปิด${chest.boxName}`}
                className={`group relative flex min-h-[205px] cursor-pointer touch-manipulation flex-col items-center justify-between overflow-hidden rounded-2xl border-2 bg-[#100926]/90 p-3 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-default ${
                  openedIdx === null
                    ? 'hover:-translate-y-2 hover:scale-[1.03] active:scale-95'
                    : isPicked
                      ? 'z-10 scale-105'
                      : 'opacity-75'
                }`}
                style={{
                  borderColor: isPicked ? '#fde047' : `${chest.glowColor}88`,
                  boxShadow: isPicked
                    ? `0 0 32px ${chest.glowColor}99, inset 0 0 20px rgba(253,224,71,0.25)`
                    : `0 10px 24px rgba(0,0,0,0.68), 0 0 14px ${chest.glowColor}26`,
                }}
              >
                <div className="text-xs font-extrabold text-white">{chest.boxName}</div>

                <div
                  className="my-1 transition-transform duration-200 group-hover:scale-105"
                  style={{ filter: `drop-shadow(0 0 12px ${chest.glowColor}77)` }}
                >
                  <TreasureChestSvg theme={chest} opened={isRevealed} className="h-24 w-24" />
                </div>

                {isRevealed ? (
                  <div className="w-full rounded-xl border border-white/15 bg-black/55 px-2 py-1.5">
                    <div
                      className="font-mono-num text-xl font-black leading-none"
                      style={{ color: chest.tier === 'jackpot' ? '#fde047' : chest.glowColor }}
                    >
                      +{chest.points}
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-white">
                      {chest.rewardName}
                    </div>
                  </div>
                ) : (
                  <div
                    className="w-full rounded-lg border px-2 py-1.5 text-[11px] font-black text-white"
                    style={{
                      borderColor: `${chest.trimColor}88`,
                      backgroundColor: `${chest.bodyBottom}cc`,
                    }}
                  >
                    กดเปิดหีบ
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Exact Reward Tiers Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
          <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1 text-zinc-200">
            กล่องธรรมดา +50
          </span>
          <span className="rounded-lg border border-sky-400/40 bg-sky-950/50 px-2.5 py-1 text-sky-200">
            กล่องเงิน +150
          </span>
          <span className="rounded-lg border border-amber-400/50 bg-amber-950/50 px-2.5 py-1 text-amber-200">
            กล่องทอง +350
          </span>
          <span className="rounded-lg border border-pink-400/60 bg-fuchsia-950/60 px-2.5 py-1 text-yellow-200">
            กล่องเพชร +750
          </span>
        </div>
      </div>
    </div>
  );
}

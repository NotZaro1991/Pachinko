import { GODDESS_MAP } from '../data/characters';
import { NeonSlotIcon } from './games/MiniSlotGame';
import { TreasureChestSvg } from './games/MysteryBoxGame';
import type { FreeGameId } from './types';

const CHEST_PREVIEW_THEMES = [
  {
    boxName: 'ทอง',
    bodyTop: '#f59e0b',
    bodyBottom: '#92400e',
    trimColor: '#fef08a',
    glowColor: '#fbbf24',
  },
  {
    boxName: 'น้ำเงิน',
    bodyTop: '#0ea5e9',
    bodyBottom: '#1d4ed8',
    trimColor: '#bae6fd',
    glowColor: '#38bdf8',
  },
  {
    boxName: 'ม่วง',
    bodyTop: '#a855f7',
    bodyBottom: '#581c87',
    trimColor: '#e9d5ff',
    glowColor: '#c084fc',
  },
  {
    boxName: 'เขียว',
    bodyTop: '#10b981',
    bodyBottom: '#065f46',
    trimColor: '#a7f3d0',
    glowColor: '#34d399',
  },
];

const WHEEL_PREVIEW_COLORS = [
  '#f59e0b',
  '#db2777',
  '#7e22ce',
  '#0284c7',
  '#059669',
  '#eab308',
  '#ec4899',
  '#2563eb',
];

function previewWedge(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad1 = ((startDeg - 90) * Math.PI) / 180;
  const rad2 = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  const x2 = cx + r * Math.cos(rad2);
  const y2 = cy + r * Math.sin(rad2);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
}

export function MiniGameCardArt({ gameId }: { gameId: FreeGameId }) {
  switch (gameId) {
    case 'lucky_card': {
      const leftG = GODDESS_MAP.hinata || GODDESS_MAP.sakura;
      const centerG = GODDESS_MAP.sakura;
      const rightG = GODDESS_MAP.mizuki || GODDESS_MAP.yuki;
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-pink-400/35"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(236,72,153,0.34) 0%, rgba(45,14,88,0.92) 56%, #0c051e 100%)',
          }}
        >
          {/* Floating Sakura Sparkles */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-4 h-2.5 w-2.5 rounded-full bg-pink-300/75 blur-[1px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-5 right-5 h-2 w-2 rounded-full bg-amber-300/80 blur-[0.5px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-6 h-2 w-2 rounded-full bg-cyan-300/70"
          />

          {/* 3 Fanned Glossy Anime Goddess Cards */}
          <div className="relative flex items-center justify-center">
            <div className="relative -mr-3 h-[92px] w-[66px] -rotate-10 overflow-hidden rounded-lg border-2 border-pink-300 bg-[#1a0a36] shadow-[0_6px_16px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:-translate-x-1 group-hover:-rotate-12">
              <img
                src={leftG.imagePath}
                alt={leftG.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="relative z-20 h-[106px] w-[76px] overflow-hidden rounded-xl border-2 border-amber-300 bg-[#1a0a36] shadow-[0_8px_22px_rgba(251,191,36,0.45)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
              <img
                src={centerG.imagePath}
                alt={centerG.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent py-0.5 text-center text-[9px] font-black text-amber-200">
                JACKPOT
              </div>
            </div>

            <div className="relative -ml-3 h-[92px] w-[66px] rotate-10 overflow-hidden rounded-lg border-2 border-cyan-300 bg-[#1a0a36] shadow-[0_6px_16px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:translate-x-1 group-hover:rotate-12">
              <img
                src={rightG.imagePath}
                alt={rightG.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      );
    }

    case 'mini_slot':
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-amber-400/45 p-2.5"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.24) 0%, rgba(49,14,79,0.92) 60%, #0b051b 100%)',
          }}
        >
          {/* Illuminated Gold Arcade Slot Window Preview */}
          <div className="w-full max-w-[240px] rounded-xl border-2 border-amber-300 bg-[#140729] p-1.5 shadow-[0_0_20px_rgba(251,191,36,0.35)]">
            <div className="grid grid-cols-3 gap-1.5">
              <div className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-purple-400/40 bg-[#0b061a] py-1">
                <NeonSlotIcon id="banana" className="h-8 w-8" />
                <NeonSlotIcon id="coconut" className="h-7 w-7 opacity-85" />
              </div>
              <div className="flex flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-amber-300/80 bg-[#1a0b34] py-1 shadow-[0_0_12px_rgba(251,191,36,0.4)]">
                <NeonSlotIcon id="orange" className="h-7 w-7 opacity-90" />
                <NeonSlotIcon id="seven" className="h-9 w-9" />
              </div>
              <div className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-purple-400/40 bg-[#0b061a] py-1">
                <NeonSlotIcon id="apple" className="h-8 w-8" />
                <NeonSlotIcon id="durian" className="h-7 w-7 opacity-90" />
              </div>
            </div>
          </div>
        </div>
      );

    case 'mystery_box':
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-sky-400/45 px-2"
          style={{
            background:
              'radial-gradient(circle at 50% 28%, rgba(56,189,248,0.42) 0%, rgba(27,16,74,0.95) 56%, #08051a 100%)',
          }}
        >
          <div className="grid w-full max-w-[250px] grid-cols-4 gap-1">
            {CHEST_PREVIEW_THEMES.map((theme, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1"
                style={{ filter: `drop-shadow(0 0 8px ${theme.glowColor}88)` }}
              >
                <TreasureChestSvg theme={theme} opened={false} className="h-16 w-16" />
              </div>
            ))}
          </div>
        </div>
      );

    case 'lucky_fishing':
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-cyan-400/45"
          style={{
            background:
              'linear-gradient(180deg, #161042 0%, #0b2663 48%, #061233 100%)',
          }}
        >
          <svg viewBox="0 0 260 120" className="h-full w-full" aria-hidden="true">
            {/* Glowing Sapphire Ripples */}
            <ellipse cx="130" cy="96" rx="95" ry="15" fill="none" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.45" />
            <ellipse cx="130" cy="96" rx="58" ry="9" fill="none" stroke="#67e8f9" strokeWidth="1.5" strokeOpacity="0.65" />

            {/* Golden Fishing Line & Hook */}
            <line x1="128" y1="0" x2="128" y2="72" stroke="#e0f2fe" strokeWidth="1.8" />
            <path
              d="M128 72 L128 84 C128 92 117 92 117 84 C117 80 120 78 122 79"
              fill="none"
              stroke="#fde047"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Left Neon Koi Fish */}
            <g transform="translate(66,64) rotate(-22)">
              <polygon points="-24,0 -40,-13 -35,0 -40,13" fill="#fde047" />
              <ellipse cx="0" cy="0" rx="25" ry="12" fill="#fb923c" stroke="#fef08a" strokeWidth="1.5" />
              <ellipse cx="-4" cy="-2" rx="9" ry="5" fill="#ffffff" opacity="0.85" />
              <circle cx="14" cy="-3" r="2.5" fill="#0f172a" />
            </g>

            {/* Right Golden Dragon Fish */}
            <g transform="translate(192,58) scale(-1,1) rotate(-18)">
              <polygon points="-28,0 -46,-15 -39,0 -46,15" fill="#fef08a" />
              <ellipse cx="0" cy="0" rx="29" ry="12" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" />
              <ellipse cx="-3" cy="-2" rx="11" ry="5" fill="#ef4444" opacity="0.8" />
              <path d="M22,2 Q32,10 38,4" fill="none" stroke="#fde047" strokeWidth="2" />
              <circle cx="16" cy="-3" r="2.6" fill="#0f172a" />
            </g>

            {/* Water Sparkle Dots */}
            <circle cx="105" cy="90" r="2.5" fill="#bae6fd" />
            <circle cx="152" cy="88" r="3" fill="#fde047" />
            <circle cx="136" cy="52" r="2" fill="#67e8f9" />
          </svg>
        </div>
      );

    case 'lucky_wheel':
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-purple-400/45"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(192,132,252,0.34) 0%, rgba(36,12,72,0.94) 58%, #0a051d 100%)',
          }}
        >
          <svg
            viewBox="0 0 130 130"
            className="h-[114px] w-[114px] transition-transform duration-500 group-hover:rotate-12"
            aria-hidden="true"
          >
            {/* Outer Gold Rim */}
            <circle cx="65" cy="65" r="56" fill="#1b0a3a" stroke="#fbbf24" strokeWidth="5" />
            {WHEEL_PREVIEW_COLORS.map((color, i) => (
              <path
                key={i}
                d={previewWedge(65, 65, 50, i * 45, (i + 1) * 45)}
                fill={color}
                stroke="#fef08a"
                strokeWidth="1.4"
              />
            ))}
            {/* Rim Bulbs */}
            {Array.from({ length: 16 }).map((_, i) => {
              const rad = (i * 22.5 * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={65 + 53.5 * Math.cos(rad)}
                  cy={65 + 53.5 * Math.sin(rad)}
                  r="2.2"
                  fill={i % 2 === 0 ? '#fef08a' : '#f472b6'}
                />
              );
            })}
            {/* Center Gold Crown Hub */}
            <circle cx="65" cy="65" r="15" fill="#f59e0b" stroke="#fef08a" strokeWidth="2.5" />
            <polygon points="58,69 60,60 65,65 70,60 72,69" fill="#fef08a" />
            {/* Top Pointer */}
            <polygon points="65,16 58,4 72,4" fill="#fde047" stroke="#78350f" strokeWidth="1" />
          </svg>
        </div>
      );

    case 'perfect_stop':
      return (
        <div
          className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-xl border border-amber-400/45 px-3"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.3) 0%, rgba(26,12,68,0.94) 58%, #09051c 100%)',
          }}
        >
          {/* Neon Timing Bar + Center Golden Star */}
          <div className="relative w-full max-w-[235px]">
            <div className="h-9 w-full rounded-full border-2 border-cyan-300 bg-[#070b22] p-1 shadow-[0_0_20px_rgba(34,211,238,0.5)]">
              <div
                className="h-full w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #ec4899 0%, #fbbf24 38%, #fef08a 50%, #fbbf24 62%, #22d3ee 100%)',
                }}
              />
            </div>

            {/* Golden Star Bullseye */}
            <div className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-yellow-100 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 shadow-[0_0_24px_rgba(251,191,36,0.95)] transition-transform duration-300 group-hover:scale-110">
              <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white" aria-hidden="true">
                <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5-4.8-4.6 6.6-.9L12 2.5z" />
              </svg>
            </div>
          </div>
        </div>
      );
  }
}

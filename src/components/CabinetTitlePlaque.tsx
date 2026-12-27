import { Crown, Sparkles } from 'lucide-react';
import type { NeonPaletteDef, NeonTitleDef } from '../data/cabinetCustomization';

interface CabinetTitlePlaqueProps {
  titleDef: NeonTitleDef;
  neonPalette: NeonPaletteDef;
  characterName: string;
  cabinetName: string;
  lowLightMode?: boolean;
  onClick?: () => void;
}

export function CabinetTitlePlaque({
  titleDef,
  neonPalette,
  characterName,
  cabinetName,
  lowLightMode = false,
  onClick,
}: CabinetTitlePlaqueProps) {
  const animClass = lowLightMode
    ? ''
    : titleDef.animationStyle === 'flicker'
      ? 'animate-neon-flicker'
      : titleDef.animationStyle === 'pulse'
        ? 'animate-neon-pulse'
        : titleDef.animationStyle === 'rainbow'
          ? 'animate-neon-rainbow'
          : titleDef.animationStyle === 'marquee'
            ? 'animate-neon-marquee'
            : '';

  return (
    <div className="relative mb-2.5 px-1">
      {/* Decorative Metallic Side Brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-0 z-10 h-6 w-2.5 -translate-y-1/2 rounded-l-md border border-amber-300/60 bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-md"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-0 z-10 h-6 w-2.5 -translate-y-1/2 rounded-r-md border border-amber-300/60 bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-md"
      />

      <button
        type="button"
        onClick={onClick}
        title="คลิกเพื่อเปลี่ยนป้ายฉายาทั้ง 30 แบบ"
        className="group block w-full cursor-pointer transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99]"
        style={{
          filter: lowLightMode
            ? 'drop-shadow(0 4px 10px rgba(0,0,0,0.75))'
            : `drop-shadow(0 0 14px ${titleDef.glowColor.replace(/0\.\d+\)/, '0.45)')}) drop-shadow(0 6px 14px rgba(0,0,0,0.85))`,
        }}
      >
        {/* Outer Chamfered Royal-Gold & Neon Frame */}
        <div
          className="cabinet-crest-outer"
          style={{
            background: `linear-gradient(125deg, #fef08a 0%, ${titleDef.primaryColor} 28%, ${titleDef.secondaryColor} 58%, #fbbf24 84%, ${neonPalette.primary} 100%)`,
          }}
        >
          {/* Inner Recessed Velvet Crest Surface */}
          <div className="cabinet-crest-plaque overflow-hidden px-5 py-2.5 sm:px-8 sm:py-3">
            {/* Subtle Moving Light Sheen */}
            {!lowLightMode && (
              <div
                aria-hidden="true"
                className="animate-neon-sheen pointer-events-none absolute inset-y-0 left-0 w-24 opacity-40"
                style={{
                  background: `linear-gradient(90deg, transparent, ${titleDef.primaryColor}66, rgba(255,255,255,0.45), transparent)`,
                }}
              />
            )}

            {/* Ornate Corner Filigree SVG Accents */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 18"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-8 top-0.5 h-2 w-[calc(100%-4rem)] opacity-75"
            >
              <path
                d="M0 9 H38 L44 2 H56 L62 9 H100"
                fill="none"
                stroke="#fde047"
                strokeWidth="1.4"
              />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 100 18"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-8 bottom-0.5 h-2 w-[calc(100%-4rem)] opacity-75"
            >
              <path
                d="M0 9 H38 L44 16 H56 L62 9 H100"
                fill="none"
                stroke={titleDef.secondaryColor}
                strokeWidth="1.4"
              />
            </svg>

            {/* Top Meta Line (100% Thai) */}
            <div className="relative z-10 flex items-center justify-center gap-2 text-[10px] font-bold tracking-wide text-amber-200/90 sm:text-[11px]">
              <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">
                ฉายาประจำตู้ · {titleDef.category} · {cabinetName}
              </span>
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-pink-300" />
            </div>

            {/* Hero Stylish Thai Plaque Font */}
            <div
              className={`font-plaque relative z-10 mt-0.5 truncate text-center text-lg font-normal leading-snug tracking-wide sm:text-2xl ${animClass}`}
              style={{
                backgroundImage: `linear-gradient(90deg, #ffffff 0%, ${titleDef.primaryColor} 32%, #fef08a 58%, ${titleDef.secondaryColor} 88%, #ffffff 100%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: lowLightMode
                  ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.95))'
                  : `drop-shadow(0 0 10px ${titleDef.glowColor}) drop-shadow(0 2px 3px rgba(0,0,0,0.95))`,
              }}
            >
              {titleDef.title}
            </div>

            {/* Bottom Subtext + Active Goddess Name */}
            <div className="relative z-10 mt-0.5 flex items-center justify-center gap-2 text-[10px] font-semibold text-zinc-200/90 sm:text-[11px]">
              <span className="truncate">{titleDef.subtext}</span>
              <span aria-hidden="true" className="text-amber-300">
                ·
              </span>
              <span className="shrink-0 font-bold text-pink-200">เทพธิดา{characterName}</span>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}

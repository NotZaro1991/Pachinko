import type { NeonPaletteDef, NeonTitleDef } from '../data/cabinetCustomization';

interface CabinetTitlePlaqueProps {
  titleDef: NeonTitleDef;
  neonPalette: NeonPaletteDef;
  onClick?: () => void;
}

/**
 * In-Game Cabinet Title Plaque:
 * Displays ONLY `ชื่อฉายา` followed by `คำคมฉายา` using each title's unique cool display font,
 * styled with soft, eye-friendly ambient neon glow (zero harsh glare).
 */
export function CabinetTitlePlaque({
  titleDef,
  neonPalette,
  onClick,
}: CabinetTitlePlaqueProps) {
  const animClass =
    titleDef.animationStyle === 'pulse'
      ? 'animate-neon-pulse'
      : titleDef.animationStyle === 'rainbow'
        ? 'animate-neon-rainbow'
        : '';

  return (
    <div className="relative mb-2 px-1">
      {/* Decorative Subtle Metallic Side Brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-0 z-10 h-5 w-2 -translate-y-1/2 rounded-l-md border border-amber-300/35 bg-gradient-to-b from-amber-300/70 via-amber-600/80 to-amber-950 shadow-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-0 z-10 h-5 w-2 -translate-y-1/2 rounded-r-md border border-amber-300/35 bg-gradient-to-b from-amber-300/70 via-amber-600/80 to-amber-950 shadow-sm"
      />

      <button
        type="button"
        onClick={onClick}
        title="คลิกเพื่อเลือกป้ายฉายา (30 แบบ)"
        className="group block w-full cursor-pointer transition-transform duration-200 hover:scale-[1.008] active:scale-[0.992]"
        style={{
          filter: `drop-shadow(0 0 8px ${titleDef.glowColor}) drop-shadow(0 4px 10px rgba(0,0,0,0.72))`,
        }}
      >
        {/* Outer Chamfered Soft-Neon Crest Frame */}
        <div
          className="cabinet-crest-outer"
          style={{
            background: `linear-gradient(125deg, ${titleDef.primaryColor}cc 0%, ${titleDef.secondaryColor}aa 52%, ${neonPalette.primary}bb 100%)`,
          }}
        >
          {/* Inner Recessed Velvet Crest Surface */}
          <div className="cabinet-crest-plaque overflow-hidden px-5 py-2.5 sm:px-8 sm:py-3">
            {/* Subtle Soft Sheen */}
            <div
              aria-hidden="true"
              className="animate-neon-sheen pointer-events-none absolute inset-y-0 left-0 w-20 opacity-20"
              style={{
                background: `linear-gradient(90deg, transparent, ${titleDef.primaryColor}55, transparent)`,
              }}
            />

            {/* ONLY ชื่อฉายา (Unique Cool Font per Title + Soft Eye-Friendly Glow) */}
            <div
              className={`relative z-10 truncate text-center text-lg leading-snug sm:text-2xl ${animClass}`}
              style={{
                fontFamily: titleDef.fontFamily,
                fontWeight: titleDef.fontWeight ?? 700,
                fontStyle: titleDef.fontStyle ?? 'normal',
                letterSpacing: titleDef.letterSpacing ?? '0.03em',
                backgroundImage: `linear-gradient(90deg, #f8fafc 0%, ${titleDef.primaryColor} 38%, #fde68a 68%, ${titleDef.secondaryColor} 100%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: `drop-shadow(0 0 6px ${titleDef.glowColor}) drop-shadow(0 1px 2px rgba(0,0,0,0.88))`,
              }}
            >
              {titleDef.title}
            </div>

            {/* ONLY คำคมฉายา */}
            <div className="relative z-10 mt-0.5 truncate text-center text-[11px] font-medium text-zinc-200/90 sm:text-xs">
              “{titleDef.motto}”
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}

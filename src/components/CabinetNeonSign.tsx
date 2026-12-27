import { Palette, Sparkles, Zap } from 'lucide-react';
import type {
  CabinetSkillDef,
  NeonPaletteDef,
  NeonTitleDef,
} from '../data/cabinetCustomization';

interface CabinetNeonSignProps {
  neonTitle: NeonTitleDef;
  activeSkill: CabinetSkillDef;
  neonPalette: NeonPaletteDef;
  onOpenTitlePicker: () => void;
  onOpenSkillPicker: () => void;
  onCycleNeonPalette: () => void;
}

export function CabinetNeonSign({
  neonTitle,
  activeSkill,
  neonPalette,
  onOpenTitlePicker,
  onOpenSkillPicker,
  onCycleNeonPalette,
}: CabinetNeonSignProps) {
  const animClass =
    neonTitle.animationStyle === 'flicker'
      ? 'animate-neon-flicker'
      : neonTitle.animationStyle === 'pulse'
        ? 'animate-neon-pulse'
        : neonTitle.animationStyle === 'rainbow'
          ? 'animate-neon-rainbow'
          : neonTitle.animationStyle === 'marquee'
            ? 'animate-neon-marquee'
            : '';

  return (
    <div className="mx-auto w-full max-w-[700px] xl:max-w-[760px]">
      {/* Illuminated Top-of-Cabinet Chrome-Edged Neon Tube Marquee Plaque */}
      <div
        className="relative overflow-hidden rounded-2xl border-2 bg-[#0a0516]/95 px-4 py-3 shadow-2xl"
        style={{
          borderColor: neonTitle.primaryColor,
          boxShadow: `0 0 10px rgba(255,255,255,0.28), 0 0 32px ${neonTitle.glowColor}, 0 0 54px ${neonPalette.secondaryGlowRgba.replace(/0\.\d+\)/, '0.34)')}, inset 0 0 24px ${neonTitle.glowColor.replace(/0\.\d+\)/, '0.32)')}`,
        }}
      >
        {/* Top Glowing Neon Tube Bar */}
        <div
          aria-hidden="true"
          className="animate-rgb-flow pointer-events-none absolute inset-x-6 top-0 h-[3px] rounded-b-full"
          style={{
            backgroundImage: `linear-gradient(90deg, transparent, ${neonTitle.primaryColor}, #ffffff, ${neonTitle.secondaryColor}, transparent)`,
            boxShadow: `0 0 14px ${neonTitle.primaryColor}`,
          }}
        />

        {/* Travelling Glossy Neon Light Sweep */}
        <div
          aria-hidden="true"
          className="animate-neon-sheen pointer-events-none absolute inset-y-0 left-0 w-28"
          style={{
            background: `linear-gradient(90deg, transparent, ${neonTitle.primaryColor}40, rgba(255,255,255,0.34), ${neonTitle.secondaryColor}35, transparent)`,
          }}
        />

        {/* Chrome Mounting Bolts (4 Corners) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2 top-2 h-2 w-2 rounded-full border border-white/50 bg-zinc-700"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full border border-white/50 bg-zinc-700"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full border border-white/50 bg-zinc-700"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full border border-white/50 bg-zinc-700"
        />

        {/* Dual Neon Ambient Backlight Bloom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-32"
          style={{
            background: `radial-gradient(ellipse at 30% 35%, ${neonTitle.primaryColor}, transparent 62%), radial-gradient(ellipse at 72% 40%, ${neonTitle.secondaryColor}, transparent 62%)`,
          }}
        />

        {/* Main Glowing Neon Tube Title Text */}
        <div className="relative z-10 text-center">
          <div className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-widest text-zinc-200/85">
            <span>ป้ายไฟนีออน #{neonTitle.index}/30</span>
            <span aria-hidden="true">·</span>
            <span
              style={{
                color: neonTitle.secondaryColor,
                textShadow: `0 0 10px ${neonTitle.secondaryColor}`,
              }}
            >
              {neonTitle.category}
            </span>
            <span aria-hidden="true">·</span>
            <span style={{ color: neonPalette.primary }}>{neonPalette.name}</span>
          </div>

          <div
            className={`mt-1 text-xl font-extrabold tracking-wide sm:text-2xl ${animClass}`}
            style={{
              color: '#ffffff',
              textShadow: `0 0 4px #ffffff, 0 0 10px #ffffff, 0 0 20px ${neonTitle.primaryColor}, 0 0 36px ${neonTitle.primaryColor}, 0 0 56px ${neonTitle.secondaryColor}`,
            }}
          >
            {neonTitle.title}
          </div>

          <div
            className="neon-text-flow mt-0.5 text-xs font-bold tracking-wide"
            style={{
              backgroundImage: `linear-gradient(90deg, ${neonTitle.secondaryColor}, #ffffff, ${neonTitle.primaryColor}, ${neonPalette.tertiary}, ${neonTitle.secondaryColor})`,
            }}
          >
            {neonTitle.subtext}
          </div>
        </div>

        {/* Bottom Control Strip: Active Skill + Quick Switch Buttons */}
        <div className="relative z-10 mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5">
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <Zap
              className="h-3.5 w-3.5 shrink-0"
              style={{
                color: activeSkill.accentColor,
                filter: `drop-shadow(0 0 6px ${activeSkill.accentColor})`,
              }}
            />
            <span className="truncate text-zinc-200">
              สกิล:{' '}
              <strong
                style={{
                  color: activeSkill.accentColor,
                  textShadow: `0 0 10px ${activeSkill.accentColor}99`,
                }}
              >
                {activeSkill.name}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleNeonPalette}
              className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold text-white transition-transform active:scale-95 whitespace-nowrap shrink-0"
              style={{
                borderColor: `${neonPalette.primary}99`,
                background: `linear-gradient(135deg, ${neonPalette.primary}38, ${neonPalette.secondary}30)`,
                boxShadow: `0 0 12px ${neonPalette.glowRgba.replace(/0\.\d+\)/, '0.35)')}`,
              }}
            >
              <Palette className="h-3 w-3" style={{ color: neonPalette.primary }} />
              สีไฟนีออน
            </button>
            <button
              type="button"
              onClick={onOpenTitlePicker}
              className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3 w-3 text-amber-300" />
              เปลี่ยนฉายา
            </button>
            <button
              type="button"
              onClick={onOpenSkillPicker}
              className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold text-zinc-950 transition-transform active:scale-95 whitespace-nowrap shrink-0"
              style={{
                borderColor: activeSkill.accentColor,
                background: `linear-gradient(135deg, ${activeSkill.accentColor}, ${activeSkill.secondaryColor})`,
                boxShadow: `0 0 14px ${activeSkill.accentColor}66`,
              }}
            >
              <Zap className="h-3 w-3" />
              เปลี่ยนสกิล
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Check, Droplets, Flame, Flower2, Heart, Sparkles } from 'lucide-react';
import { GoddessMagicRing } from './MagicRingSvg';
import type { CeremonyGoddessProfile, SuperFeverStageId } from './superFeverConfig';

interface GoddessCeremonyCardProps {
  goddess: CeremonyGoddessProfile;
  stage: SuperFeverStageId;
  awakened: boolean;
  spotlighted: boolean;
  isNextTarget: boolean;
  onSelect: () => void;
}

function ElementIcon({
  kind,
  color,
}: {
  kind: CeremonyGoddessProfile['particleKind'];
  color: string;
}) {
  const props = { className: 'h-3.5 w-3.5 shrink-0', style: { color } };
  if (kind === 'petal') return <Flower2 {...props} />;
  if (kind === 'droplet') return <Droplets {...props} />;
  if (kind === 'flame') return <Flame {...props} />;
  if (kind === 'heart') return <Heart {...props} />;
  return <Sparkles {...props} />;
}

export function GoddessCeremonyCard({
  goddess,
  stage,
  awakened,
  spotlighted,
  isNextTarget,
  onSelect,
}: GoddessCeremonyCardProps) {
  const isOverdrive = stage === 'overdrive';
  const isLit = isOverdrive || awakened || spotlighted;
  const displayPower = isOverdrive
    ? goddess.overdrivePower
    : awakened || spotlighted
      ? goddess.awakenedPower
      : goddess.basePower;

  const portraitSrc = isLit ? goddess.overdrivePortraitPath : goddess.portraitPath;

  const statusText = isOverdrive
    ? 'OVERDRIVE MAX'
    : awakened
      ? 'ตื่นพลังแล้ว'
      : stage === 'fever' && spotlighted
        ? 'โฟกัสพลัง'
        : isNextTarget
          ? 'แตะปลุกพลัง'
          : 'พร้อมปลุกพลัง';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isLit}
      className={`group relative flex cursor-pointer touch-manipulation flex-col overflow-hidden rounded-2xl border-2 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        isOverdrive
          ? 'scale-[1.01] border-amber-300/95'
          : isLit
            ? 'border-amber-200/90'
            : isNextTarget
              ? 'animate-fever-pulse border-pink-400/95'
              : 'border-white/15 opacity-85 hover:opacity-100'
      }`}
      style={{
        background: goddess.cardGradient,
        borderColor: isOverdrive ? '#fde047' : isLit || isNextTarget ? goddess.primaryColor : undefined,
        boxShadow: isOverdrive
          ? `0 0 28px ${goddess.glowRgba}, inset 0 0 18px ${goddess.primaryColor}44`
          : isLit
            ? `0 0 22px ${goddess.glowRgba}, inset 0 0 12px ${goddess.primaryColor}33`
            : isNextTarget
              ? `0 0 18px ${goddess.glowRgba}`
              : '0 8px 20px rgba(0,0,0,0.45)',
      }}
    >
      {/* Top Signature Color Accent Strip */}
      <div
        aria-hidden="true"
        className="h-1 w-full shrink-0"
        style={{
          background: isOverdrive
            ? `linear-gradient(90deg, #fde047, ${goddess.primaryColor}, #fde047)`
            : `linear-gradient(90deg, transparent, ${goddess.primaryColor}, ${goddess.secondaryColor}, transparent)`,
        }}
      />

      {/* Portrait Stage with Signature Rotating Magic Ring Behind & Aura Vignette */}
      <div className="relative aspect-[3/3.75] w-full overflow-hidden bg-[#0a0416]">
        {/* Radial Element Aura Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isOverdrive ? 0.95 : isLit ? 0.72 : 0.25,
            background: `radial-gradient(circle at 50% 38%, ${goddess.primaryColor}66 0%, transparent 68%)`,
          }}
        />

        {/* Rotating Goddess Signature Magic Ring */}
        <GoddessMagicRing
          primaryColor={goddess.primaryColor}
          secondaryColor={isOverdrive ? '#fde047' : goddess.secondaryColor}
          particleKind={goddess.particleKind}
          active={isLit || isNextTarget}
          overdrive={isOverdrive}
          className="absolute left-1/2 top-[38%] z-[1] h-[116%] w-[116%] -translate-x-1/2 -translate-y-1/2"
        />

        {/* High-Resolution Anime Goddess Portrait */}
        <img
          src={portraitSrc}
          alt={`${goddess.ceremonyName} · ${goddess.elementTitle}`}
          referrerPolicy="no-referrer"
          className={`relative z-[2] h-full w-full object-cover object-top transition-transform duration-500 ${
            isOverdrive
              ? 'scale-[1.06] brightness-110'
              : isLit
                ? 'scale-[1.04] brightness-105'
                : 'brightness-90 group-hover:scale-[1.03] group-hover:brightness-100'
          }`}
        />

        {/* Top-Left Order + Kanji Crest */}
        <div className="absolute left-2 top-2 z-[4] flex items-center gap-1.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-black text-white shadow-md backdrop-blur-sm"
            style={{
              borderColor: `${goddess.primaryColor}cc`,
              background: 'rgba(10, 4, 24, 0.82)',
              boxShadow: isLit ? `0 0 10px ${goddess.glowRgba}` : undefined,
            }}
          >
            {goddess.kanjiCrest}
          </span>
        </div>

        {/* Top-Right Awakening Status Mark */}
        <div className="absolute right-2 top-2 z-[4]">
          <span
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold tracking-wide backdrop-blur-sm"
            style={{
              borderColor: isOverdrive
                ? 'rgba(253,224,71,0.9)'
                : isLit
                  ? `${goddess.primaryColor}dd`
                  : 'rgba(255,255,255,0.2)',
              background: isOverdrive
                ? 'rgba(234,179,8,0.28)'
                : isLit
                  ? `${goddess.primaryColor}33`
                  : 'rgba(10,4,24,0.78)',
              color: isOverdrive ? '#fef08a' : isLit ? '#ffffff' : '#d4d4d8',
            }}
          >
            {isLit && <Check className="h-3 w-3" />}
            <span>{statusText}</span>
          </span>
        </div>

        {/* Bottom Scrim + Goddess Name & Power */}
        <div className="absolute inset-x-0 bottom-0 z-[3] bg-gradient-to-t from-[#080314] via-[#080314]/88 to-transparent px-2.5 pb-2.5 pt-10">
          <div className="flex items-center justify-between gap-1">
            <span
              className="font-mono-num text-[10px] font-bold tracking-widest uppercase"
              style={{ color: goddess.secondaryColor }}
            >
              0{goddess.order} · {goddess.englishName}
            </span>
            <ElementIcon kind={goddess.particleKind} color={goddess.primaryColor} />
          </div>

          <div className="font-plaque mt-0.5 truncate text-lg font-normal leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {goddess.ceremonyName}
          </div>

          <div className="mt-0.5 truncate text-[11px] font-medium text-zinc-200">
            {goddess.elementTitle}
          </div>
        </div>
      </div>

      {/* Footer Power Meter & Magic Ring Label */}
      <div className="relative z-[3] border-t border-white/10 bg-[#0b0419]/95 px-2.5 py-2">
        <div className="flex items-center justify-between gap-1 text-[11px]">
          <span className="truncate text-zinc-400">{goddess.magicRingLabel}</span>
          <span
            className="font-mono-num shrink-0 font-black"
            style={{ color: isOverdrive ? '#fde047' : goddess.secondaryColor }}
          >
            {displayPower.toLocaleString()}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: isOverdrive ? '100%' : isLit ? '74%' : '28%',
              background: isOverdrive
                ? `linear-gradient(90deg, ${goddess.primaryColor}, #fde047)`
                : `linear-gradient(90deg, ${goddess.primaryColor}, ${goddess.secondaryColor})`,
              boxShadow: isLit ? `0 0 8px ${goddess.primaryColor}` : undefined,
            }}
          />
        </div>
      </div>
    </button>
  );
}

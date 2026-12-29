import type { GoddessParticleKind } from './superFeverConfig';

interface GoddessMagicRingProps {
  primaryColor: string;
  secondaryColor: string;
  particleKind: GoddessParticleKind;
  active: boolean;
  overdrive: boolean;
  className?: string;
}

export function GoddessMagicRing({
  primaryColor,
  secondaryColor,
  particleKind,
  active,
  overdrive,
  className = '',
}: GoddessMagicRingProps) {
  const spinClass = overdrive
    ? 'animate-sf-ring-fast'
    : active
      ? 'animate-sf-ring-slow'
      : '';

  const polygonPoints =
    particleKind === 'petal'
      ? '100,18 178,75 148,166 52,166 22,75' // 5-point Sakura pentagon
      : particleKind === 'droplet'
        ? '100,14 174,57 174,143 100,186 26,143 26,57' // Hexagonal water crystal
        : particleKind === 'flame'
          ? '100,12 126,70 188,100 126,130 100,188 74,130 12,100 74,70' // Solar 4-ray star
          : particleKind === 'heart'
            ? '100,18 170,100 100,182 30,100' // Diamond crimson crest
            : '100,14 124,74 186,74 136,112 154,174 100,138 46,174 64,112 14,74 76,74'; // 5-point astral star

  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={`pointer-events-none select-none ${spinClass} ${className}`}
      style={{
        opacity: overdrive ? 0.96 : active ? 0.82 : 0.34,
        filter: active || overdrive ? `drop-shadow(0 0 10px ${primaryColor})` : undefined,
      }}
    >
      {/* Outer dashed ceremonial ring */}
      <circle
        cx="100"
        cy="100"
        r="94"
        fill="none"
        stroke={primaryColor}
        strokeWidth="2.2"
        strokeDasharray="10 5 2 5"
        opacity="0.92"
      />
      <circle
        cx="100"
        cy="100"
        r="86"
        fill="none"
        stroke={secondaryColor}
        strokeWidth="1.2"
        opacity="0.72"
      />

      {/* Sacred geometric polygon */}
      <polygon
        points={polygonPoints}
        fill="none"
        stroke={secondaryColor}
        strokeWidth="1.6"
        opacity="0.82"
      />

      {/* Inner arcane ring + cardinal nodes */}
      <circle
        cx="100"
        cy="100"
        r="58"
        fill="none"
        stroke={primaryColor}
        strokeWidth="1.4"
        strokeDasharray="4 4"
        opacity="0.75"
      />

      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = 100 + Math.cos(rad) * 90;
        const y = 100 + Math.sin(rad) * 90;
        return (
          <circle
            key={deg}
            cx={x}
            cy={y}
            r={deg % 90 === 0 ? 3.5 : 2}
            fill={deg % 90 === 0 ? '#fef08a' : secondaryColor}
          />
        );
      })}
    </svg>
  );
}

interface GrandOverdriveMagicCircleProps {
  stage: 'fever' | 'super_fever' | 'overdrive';
  energyPercent: number;
}

const FIVE_NODE_COLORS = ['#ff4da6', '#38bdf8', '#ff7a18', '#f43f5e', '#a855f7'];

export function GrandOverdriveMagicCircle({
  stage,
  energyPercent,
}: GrandOverdriveMagicCircleProps) {
  const isOverdrive = stage === 'overdrive';
  const isSuper = stage === 'super_fever';
  const baseOpacity = isOverdrive ? 0.56 : isSuper ? 0.32 : 0.18;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Radiant central glow core */}
      <div
        className="absolute h-[560px] w-[560px] rounded-full transition-opacity duration-500 sm:h-[760px] sm:w-[760px]"
        style={{
          opacity: isOverdrive ? 0.62 : 0.24 + (energyPercent / 100) * 0.2,
          background: isOverdrive
            ? 'radial-gradient(circle, rgba(254,240,138,0.42) 0%, rgba(244,114,182,0.28) 32%, rgba(168,85,247,0.16) 58%, transparent 74%)'
            : 'radial-gradient(circle, rgba(244,114,182,0.22) 0%, rgba(168,85,247,0.14) 45%, transparent 72%)',
        }}
      />

      {/* Outer Clockwise Giant Magic Circle */}
      <svg
        viewBox="0 0 600 600"
        className={`h-[520px] w-[520px] shrink-0 transition-opacity duration-500 sm:h-[740px] sm:w-[740px] ${
          isOverdrive ? 'animate-sf-ring-fast' : 'animate-sf-ring-slow'
        }`}
        style={{ opacity: baseOpacity }}
      >
        <defs>
          <linearGradient id="sfGoldNeonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="38%" stopColor="#ff4da6" />
            <stop offset="72%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        <circle
          cx="300"
          cy="300"
          r="288"
          fill="none"
          stroke="url(#sfGoldNeonGrad)"
          strokeWidth="3"
          strokeDasharray="18 8 4 8"
        />
        <circle
          cx="300"
          cy="300"
          r="272"
          fill="none"
          stroke="#fde68a"
          strokeWidth="1.5"
          opacity="0.78"
        />
        <circle
          cx="300"
          cy="300"
          r="242"
          fill="none"
          stroke="#f472b6"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.7"
        />

        {/* 24 Ceremonial Ticks */}
        {Array.from({ length: 24 }).map((_, idx) => {
          const rad = ((idx * 15) * Math.PI) / 180;
          const x1 = 300 + Math.cos(rad) * 246;
          const y1 = 300 + Math.sin(rad) * 246;
          const x2 = 300 + Math.cos(rad) * 270;
          const y2 = 300 + Math.sin(rad) * 270;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={idx % 3 === 0 ? '#fde047' : '#e879f9'}
              strokeWidth={idx % 3 === 0 ? 2.4 : 1.1}
              opacity={idx % 3 === 0 ? 0.9 : 0.55}
            />
          );
        })}

        {/* Five-Goddess Pentagram Star */}
        <polygon
          points="300,32 458,516 45,217 555,217 142,516"
          fill="none"
          stroke="url(#sfGoldNeonGrad)"
          strokeWidth="2.4"
          opacity="0.88"
        />

        {/* 5 Signature Goddess Energy Orbs on Pentagram Vertices */}
        {FIVE_NODE_COLORS.map((color, idx) => {
          const rad = ((-90 + idx * 72) * Math.PI) / 180;
          const cx = 300 + Math.cos(rad) * 268;
          const cy = 300 + Math.sin(rad) * 268;
          return (
            <g key={color}>
              <circle cx={cx} cy={cy} r="14" fill={color} opacity="0.24" />
              <circle cx={cx} cy={cy} r="6.5" fill={color} stroke="#fef08a" strokeWidth="1.8" />
            </g>
          );
        })}
      </svg>

      {/* Inner Counter-Rotating Arcane Mandala */}
      <svg
        viewBox="0 0 420 420"
        className="animate-sf-ring-reverse absolute h-[340px] w-[340px] shrink-0 transition-opacity duration-500 sm:h-[490px] sm:w-[490px]"
        style={{ opacity: isOverdrive ? 0.65 : baseOpacity * 0.85 }}
      >
        <circle
          cx="210"
          cy="210"
          r="192"
          fill="none"
          stroke="#fde047"
          strokeWidth="2"
          strokeDasharray="12 6"
        />
        <polygon
          points="210,24 372,117 372,303 210,396 48,303 48,117"
          fill="none"
          stroke="#f9a8d4"
          strokeWidth="1.8"
          opacity="0.78"
        />
        <polygon
          points="210,48 350,290 70,290"
          fill="none"
          stroke="#c084fc"
          strokeWidth="1.6"
          opacity="0.75"
        />
        <polygon
          points="210,372 350,130 70,130"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.6"
          opacity="0.75"
        />
        <circle cx="210" cy="210" r="88" fill="none" stroke="#fde047" strokeWidth="2" opacity="0.85" />
      </svg>
    </div>
  );
}

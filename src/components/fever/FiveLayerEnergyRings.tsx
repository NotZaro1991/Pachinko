import type { FeverTier, GoddessElementId } from '../../game/fever/types';
import { GODDESS_ELEMENT_CONFIGS, GODDESS_ELEMENT_ORDER } from '../../game/fever/types';

interface FiveLayerEnergyRingsProps {
  tier: FeverTier;
  unlockedElements: GoddessElementId[];
  showBeams: boolean;
}

/**
 * 5-Layer Concentric Energy Rings + Radial Goddess Energy Beams.
 * Uses GPU compositor-only CSS transforms (rotate) for silky 60fps mobile & desktop animation.
 */
export function FiveLayerEnergyRings({
  tier,
  unlockedElements,
  showBeams,
}: FiveLayerEnergyRingsProps) {
  const isOverdrive = tier >= 3;
  const activeLayers = isOverdrive ? 5 : tier === 2 ? 3 : 1;

  // 5 concentric rings mapped to LUCK (outer) -> WATER -> FIRE -> NATURE -> LIGHT (inner core)
  const layers: Array<{
    element: GoddessElementId;
    radius: number;
    spinClass: string;
    dash: string;
    layerIdx: number;
  }> = [
    { element: 'LUCK', radius: 284, spinClass: 'animate-sf-ring-slow', dash: '18 8 4 8', layerIdx: 1 },
    { element: 'WATER', radius: 240, spinClass: 'animate-sf-ring-reverse', dash: '14 6', layerIdx: 2 },
    { element: 'FIRE', radius: 196, spinClass: 'animate-sf-ring-fast', dash: '10 6 3 6', layerIdx: 3 },
    { element: 'NATURE', radius: 150, spinClass: 'animate-sf-ring-reverse', dash: '8 5', layerIdx: 4 },
    { element: 'LIGHT', radius: 102, spinClass: 'animate-sf-ring-fast', dash: '6 4', layerIdx: 5 },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Radiant Core Halo */}
      <div
        className="absolute h-[520px] w-[520px] rounded-full transition-opacity duration-500 sm:h-[740px] sm:w-[740px]"
        style={{
          opacity: isOverdrive ? 0.72 : tier === 2 ? 0.45 : 0.28,
          background: isOverdrive
            ? 'radial-gradient(circle, rgba(254,240,138,0.52) 0%, rgba(255,77,166,0.3) 34%, rgba(168,85,247,0.18) 58%, transparent 74%)'
            : 'radial-gradient(circle, rgba(244,114,182,0.3) 0%, rgba(56,189,248,0.16) 44%, transparent 72%)',
        }}
      />

      {/* Energy Beams connecting 5 Goddess Positions to the Core */}
      {showBeams && (
        <svg
          viewBox="0 0 600 600"
          className="absolute h-[520px] w-[520px] shrink-0 sm:h-[720px] sm:w-[720px]"
        >
          {GODDESS_ELEMENT_ORDER.map((el, idx) => {
            const cfg = GODDESS_ELEMENT_CONFIGS[el];
            const lit = isOverdrive || unlockedElements.includes(el);
            const deg = -90 + idx * 72;
            const rad = (deg * Math.PI) / 180;
            const x2 = 300 + Math.cos(rad) * 288;
            const y2 = 300 + Math.sin(rad) * 288;
            return (
              <g key={el} opacity={lit ? 0.85 : 0.18}>
                <line
                  x1="300"
                  y1="300"
                  x2={x2}
                  y2={y2}
                  stroke={cfg.primaryColor}
                  strokeWidth={lit ? (isOverdrive ? 5 : 3) : 1.2}
                  strokeLinecap="round"
                />
                <line
                  x1="300"
                  y1="300"
                  x2={x2}
                  y2={y2}
                  stroke="#fef08a"
                  strokeWidth={lit ? 1.5 : 0}
                  strokeLinecap="round"
                />
                <circle
                  cx={x2}
                  cy={y2}
                  r={lit ? 10 : 5}
                  fill={cfg.primaryColor}
                  stroke="#fef08a"
                  strokeWidth="1.8"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* 5 Concentric Independently Rotating Energy Rings */}
      {layers.map((layer) => {
        const cfg = GODDESS_ELEMENT_CONFIGS[layer.element];
        const unlocked = unlockedElements.includes(layer.element);
        const visible = isOverdrive || unlocked || layer.layerIdx <= activeLayers;
        if (!visible) return null;

        return (
          <svg
            key={layer.element}
            viewBox="0 0 600 600"
            className={`absolute h-[500px] w-[500px] shrink-0 transition-opacity duration-500 sm:h-[700px] sm:w-[700px] ${layer.spinClass}`}
            style={{
              opacity: isOverdrive ? 0.72 : unlocked ? 0.54 : 0.3,
              filter: isOverdrive ? `drop-shadow(0 0 10px ${cfg.primaryColor})` : undefined,
            }}
          >
            <circle
              cx="300"
              cy="300"
              r={layer.radius}
              fill="none"
              stroke={cfg.primaryColor}
              strokeWidth={isOverdrive ? 3 : 2.2}
              strokeDasharray={layer.dash}
            />
            <circle
              cx="300"
              cy="300"
              r={layer.radius - 10}
              fill="none"
              stroke={cfg.secondaryColor}
              strokeWidth="1.2"
              opacity="0.72"
            />

            {/* Layer Geometric Crest */}
            {layer.layerIdx === 1 && (
              <polygon
                points="300,24 462,524 38,215 562,215 138,524"
                fill="none"
                stroke="#fde047"
                strokeWidth="1.8"
                opacity="0.65"
              />
            )}
            {layer.layerIdx === 3 && (
              <polygon
                points="300,108 466,396 134,396"
                fill="none"
                stroke={cfg.secondaryColor}
                strokeWidth="1.6"
                opacity="0.72"
              />
            )}
            {layer.layerIdx === 5 && (
              <polygon
                points="300,202 385,348 215,348"
                fill="none"
                stroke="#fef08a"
                strokeWidth="2"
                opacity="0.9"
              />
            )}
          </svg>
        );
      })}
    </div>
  );
}

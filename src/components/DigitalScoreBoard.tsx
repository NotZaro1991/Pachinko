import { useEffect, useRef, useState } from 'react';

export type DigitalLedColor = 'gold' | 'pink' | 'cyan' | 'emerald' | 'rose';

const LED_PALETTES: Record<
  DigitalLedColor,
  {
    text: string;
    glow: string;
    ghost: string;
    border: string;
    label: string;
  }
> = {
  gold: {
    text: '#fde047',
    glow: '0 0 8px rgba(251, 191, 36, 0.72), 0 0 18px rgba(245, 158, 11, 0.36)',
    ghost: 'rgba(251, 191, 36, 0.085)',
    border: 'rgba(251, 191, 36, 0.42)',
    label: '#fef08a',
  },
  pink: {
    text: '#f472b6',
    glow: '0 0 8px rgba(244, 114, 182, 0.72), 0 0 18px rgba(217, 70, 239, 0.36)',
    ghost: 'rgba(244, 114, 182, 0.085)',
    border: 'rgba(244, 114, 182, 0.4)',
    label: '#fbcfe8',
  },
  cyan: {
    text: '#22d3ee',
    glow: '0 0 8px rgba(34, 211, 238, 0.72), 0 0 18px rgba(56, 189, 248, 0.34)',
    ghost: 'rgba(34, 211, 238, 0.085)',
    border: 'rgba(56, 189, 248, 0.4)',
    label: '#bae6fd',
  },
  emerald: {
    text: '#34d399',
    glow: '0 0 8px rgba(52, 211, 153, 0.7), 0 0 16px rgba(16, 185, 129, 0.32)',
    ghost: 'rgba(52, 211, 153, 0.085)',
    border: 'rgba(52, 211, 153, 0.4)',
    label: '#a7f3d0',
  },
  rose: {
    text: '#fb7185',
    glow: '0 0 8px rgba(251, 113, 133, 0.7), 0 0 16px rgba(244, 63, 94, 0.32)',
    ghost: 'rgba(251, 113, 133, 0.085)',
    border: 'rgba(251, 113, 133, 0.42)',
    label: '#fecdd3',
  },
};

function useRollingNumber(target: number, instant = false): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (instant || Math.abs(target - currentRef.current) < 2) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const startVal = currentRef.current;
    const delta = target - startVal;
    const duration = Math.min(420, Math.max(140, Math.abs(delta) * 0.45));
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + delta * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, instant]);

  return display;
}

function buildGhostMask(formatted: string, minDigits: number): string {
  const cleanDigits = formatted.replace(/[^0-9]/g, '').length;
  const totalDigits = Math.max(minDigits, cleanDigits);
  const raw = '8'.repeat(totalDigits);
  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

interface DigitalLedReadoutProps {
  value: number | string;
  label?: string;
  sublabel?: string;
  color?: DigitalLedColor;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  minDigits?: number;
  align?: 'left' | 'center' | 'right';
  lowLightMode?: boolean;
  instant?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<DigitalLedReadoutProps['size']>, string> = {
  xs: 'text-sm sm:text-base',
  sm: 'text-base sm:text-lg',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-3xl',
  xl: 'text-3xl sm:text-[38px]',
};

export function DigitalLedReadout({
  value,
  label,
  sublabel,
  color = 'gold',
  size = 'md',
  minDigits = 5,
  align = 'right',
  lowLightMode = false,
  instant = false,
  className = '',
}: DigitalLedReadoutProps) {
  const numeric = typeof value === 'number';
  const rolled = useRollingNumber(numeric ? value : 0, instant || !numeric);
  const formatted = numeric ? rolled.toLocaleString() : value;
  const ghostText = numeric
    ? buildGhostMask(formatted, minDigits)
    : formatted.replace(/[0-9]/g, '8');

  const pal = LED_PALETTES[color];
  const alignClass =
    align === 'center' ? 'text-center justify-center' : align === 'left' ? 'text-left justify-start' : 'text-right justify-end';

  return (
    <div
      className={`digital-led-bezel relative overflow-hidden rounded-xl border px-2.5 py-2 ${className}`}
      style={{
        borderColor: lowLightMode ? 'rgba(148, 163, 184, 0.25)' : pal.border,
      }}
    >
      {/* Recessed Digital Glass Scanline Overlay */}
      <div aria-hidden="true" className="digital-led-scanlines pointer-events-none absolute inset-0" />

      {(label || sublabel) && (
        <div className="relative z-10 mb-1 flex items-center justify-between gap-2">
          {label && (
            <span
              className="truncate text-[10px] font-bold tracking-wider"
              style={{ color: lowLightMode ? '#cbd5e1' : pal.label }}
            >
              {label}
            </span>
          )}
          {sublabel && (
            <span className="font-mono-num shrink-0 text-[10px] font-semibold text-zinc-400">
              {sublabel}
            </span>
          )}
        </div>
      )}

      {/* Ghost 888,888 Unlit LED Segments + Active Glowing Digital Numerals */}
      <div className={`relative z-10 flex items-baseline ${alignClass}`}>
        <div className="relative inline-grid">
          <span
            aria-hidden="true"
            className={`font-digital col-start-1 row-start-1 select-none font-bold leading-none tracking-[0.06em] ${SIZE_CLASS[size]}`}
            style={{ color: pal.ghost }}
          >
            {ghostText}
          </span>
          <span
            className={`font-digital col-start-1 row-start-1 font-bold leading-none tracking-[0.06em] ${SIZE_CLASS[size]}`}
            style={{
              color: pal.text,
              textShadow: lowLightMode ? 'none' : pal.glow,
            }}
          >
            {formatted}
          </span>
        </div>
      </div>
    </div>
  );
}

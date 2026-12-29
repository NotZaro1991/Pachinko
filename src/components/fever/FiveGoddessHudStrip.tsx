import { Crown, Flame, Sparkles, Timer } from 'lucide-react';
import {
  GODDESS_ELEMENT_CONFIGS,
  GODDESS_ELEMENT_ORDER,
  type FeverMachineSnapshot,
} from '../../game/fever/types';

interface FiveGoddessHudStripProps {
  snapshot: FeverMachineSnapshot;
}

/**
 * Classic FIVE GODDESS FEVER HUD Strip (Left Column):
 * Displays all 5 individual goddess elemental energy gauges (LUCK, WATER, FIRE, NATURE, LIGHT),
 * unlocked counter (X/5), automatic tier progress (1 -> FEVER, 3 -> SUPER FEVER, 5 -> OVERDRIVE),
 * and live multiplier + countdown timer when a Fever tier is active.
 */
export function FiveGoddessHudStrip({ snapshot }: FiveGoddessHudStripProps) {
  const isActiveFever = snapshot.state !== 'IDLE';
  const tierLabel =
    snapshot.tier === 3
      ? 'GODDESS OVERDRIVE'
      : snapshot.tier === 2
        ? 'SUPER FEVER'
        : snapshot.tier === 1
          ? 'FEVER'
          : 'สะสมพลัง 5 เทพธิดา';

  const tierAccent =
    snapshot.tier === 3
      ? '#facc15'
      : snapshot.tier === 2
        ? '#f472b6'
        : snapshot.tier === 1
          ? '#22d3ee'
          : '#c084fc';

  const timerPct =
    snapshot.stateDurationMs > 0
      ? Math.max(0, Math.min(100, Math.round((snapshot.remainingMs / snapshot.stateDurationMs) * 100)))
      : 0;

  return (
    <section
      aria-label="หลอดพลังงาน 5 เทพธิดา และระดับฟีเวอร์อัตโนมัติ"
      className="ng-arcade-panel rounded-2xl p-3.5 transition-colors"
      style={{
        borderColor: isActiveFever ? `${tierAccent}99` : 'rgba(192, 132, 252, 0.3)',
        boxShadow: isActiveFever
          ? `0 12px 30px rgba(4, 2, 12, 0.78), 0 0 20px ${tierAccent}28`
          : undefined,
      }}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
            style={{
              borderColor: `${tierAccent}70`,
              backgroundColor: `${tierAccent}1a`,
              color: tierAccent,
            }}
          >
            {isActiveFever ? <Crown className="h-4 w-4" /> : <Flame className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-black tracking-wide text-white">
              FIVE GODDESS FEVER
            </h2>
            <p className="truncate text-[10.5px] font-semibold" style={{ color: tierAccent }}>
              {tierLabel}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-mono-num rounded-lg border border-white/15 bg-black/45 px-2 py-0.5 text-[11px] font-black text-amber-300">
            {snapshot.unlockedCount}/5 องค์
          </span>
          {snapshot.tier > 0 && (
            <span
              className="font-mono-num rounded-lg px-2 py-0.5 text-[11px] font-black text-zinc-950"
              style={{ backgroundColor: tierAccent }}
            >
              ×{snapshot.multiplier.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      {/* 5 Individual Goddess Elemental Energy Bars */}
      <div className="mt-3 space-y-2">
        {GODDESS_ELEMENT_ORDER.map((el) => {
          const cfg = GODDESS_ELEMENT_CONFIGS[el];
          const status = snapshot.goddesses[el];
          const pct = Math.min(100, Math.round(status.energy));
          const isSelected = snapshot.selectedGoddesses.includes(el);

          return (
            <div
              key={el}
              className="rounded-xl border bg-black/40 px-2.5 py-1.5 transition-colors"
              style={{
                borderColor: isSelected
                  ? '#facc15'
                  : status.unlocked
                    ? `${cfg.primaryColor}88`
                    : 'rgba(255,255,255,0.09)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-black"
                    style={{
                      backgroundColor: `${cfg.primaryColor}24`,
                      color: cfg.primaryColor,
                    }}
                  >
                    {cfg.kanjiCrest}
                  </span>
                  <span className="truncate font-extrabold text-zinc-100">{cfg.thaiName}</span>
                  <span className="text-[10px] font-bold text-zinc-400">({cfg.englishName})</span>
                  {isSelected && (
                    <span className="rounded bg-amber-400/20 px-1 py-0.2 text-[9px] font-black text-amber-200">
                      เสริมพลัง
                    </span>
                  )}
                </div>
                <span
                  className="font-mono-num shrink-0 font-black"
                  style={{ color: status.unlocked ? '#fef08a' : cfg.secondaryColor }}
                >
                  {status.unlocked ? 'MAX' : `${pct}%`}
                </span>
              </div>

              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${cfg.primaryColor}, ${cfg.secondaryColor})`,
                    boxShadow: status.unlocked ? `0 0 10px ${cfg.primaryColor}` : undefined,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tier Thresholds Footer or Live Countdown */}
      {isActiveFever && snapshot.stateDurationMs > 0 ? (
        <div className="mt-2.5 rounded-xl border border-white/12 bg-black/45 px-2.5 py-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-zinc-200">
              <Timer className="h-3.5 w-3.5 text-amber-300" />
              เวลาโหมด {tierLabel}
            </span>
            <span className="font-mono-num font-black text-amber-300">
              {(snapshot.remainingMs / 1000).toFixed(1)} วิ
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{ width: `${timerPct}%`, backgroundColor: tierAccent }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 text-[10px] font-bold text-zinc-300">
          <span className="inline-flex items-center gap-1 text-cyan-300">
            <Sparkles className="h-3 w-3" /> 1 องค์: ×2
          </span>
          <span className="text-zinc-600">·</span>
          <span className="text-pink-300">3 องค์: ×3</span>
          <span className="text-zinc-600">·</span>
          <span className="text-amber-300">5 องค์: ×5</span>
        </div>
      )}
    </section>
  );
}

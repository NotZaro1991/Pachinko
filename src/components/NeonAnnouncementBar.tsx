import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';

interface NeonAnnouncementBarProps {
  position: 'top' | 'bottom';
  messages: string[];
  accentColor: string;
  secondaryColor?: string;
  reducedMotion?: boolean;
}

/**
 * GPU-Composited Continuous Scrolling Live Announcement Bar (ประกาศสด).
 * - Uses CSS `transform: translate3d(...)` dual-track marquee so it NEVER stalls or gets
 *   truncated by sub-pixel `scrollLeft` integer clamping on any screen/DPR.
 * - Explicit PAUSE (หยุด) / RESUME (เล่นต่อ) buttons freeze and resume at the exact frame position
 *   via `animation-play-state`.
 * - Automatically pauses when browser tab is hidden to save CPU/battery.
 */
export const NeonAnnouncementBar: React.FC<NeonAnnouncementBarProps> = ({
  position,
  messages,
  accentColor,
  secondaryColor = '#22d3ee',
  reducedMotion = false,
}) => {
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const safeMessages = useMemo(
    () =>
      messages.length > 0
        ? messages
        : [
            '✦ ยินดีต้อนรับสู่ห้าเทพธิดา ปาจิงโกะ',
            '✦ สะสมพลังครบ 5 เทพธิดาเพื่อเปิด GODDESS OVERDRIVE ×5.0',
            '✦ ขอให้โชคชะตาและความมั่งคั่งอยู่ข้างคุณ',
          ],
    [messages]
  );

  const ordered = useMemo(() => {
    if (position === 'bottom' && safeMessages.length > 2) {
      const split = Math.floor(safeMessages.length / 2);
      return [...safeMessages.slice(split), ...safeMessages.slice(0, split)];
    }
    return safeMessages;
  }, [position, safeMessages]);

  // Compute smooth, legible duration proportional to total text length (~65-80 px/sec visual feel)
  const durationSec = useMemo(() => {
    const totalChars = ordered.reduce((sum, m) => sum + m.length + 6, 0);
    const baseSec = Math.max(18, Math.min(68, Math.round(totalChars * 0.22)));
    return reducedMotion ? Math.round(baseSec * 1.45) : baseSec;
  }, [ordered, reducedMotion]);

  const badgeColor = position === 'top' ? '#22d3ee' : '#f472b6';
  const isStopped = paused || tabHidden;

  return (
    <div
      className={`relative z-20 flex w-full items-center gap-2 overflow-hidden px-2.5 py-1.5 text-xs ${
        position === 'top'
          ? 'border-b border-cyan-400/25 bg-[#070312]/95'
          : 'border-t border-fuchsia-400/25 bg-[#070312]/95'
      }`}
    >
      {/* Live Badge */}
      <span
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-black tracking-wider"
        style={{
          borderColor: `${badgeColor}70`,
          backgroundColor: `${badgeColor}1a`,
          color: badgeColor,
        }}
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: isStopped ? '#fbbf24' : badgeColor,
            boxShadow: isStopped ? undefined : `0 0 6px ${badgeColor}`,
          }}
        />
        {position === 'top' ? 'ประกาศสด' : 'NEON LIVE'}
      </span>

      {/* GPU-Accelerated Seamless Dual-Track Marquee Viewport */}
      <div
        className="relative flex-1 overflow-hidden select-none"
        style={{
          maskImage:
            'linear-gradient(90deg, transparent 0%, #000 3%, #000 97%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, #000 3%, #000 97%, transparent 100%)',
        }}
      >
        <div
          className="live-marquee-track flex w-max items-center whitespace-nowrap text-[11.5px] font-semibold tracking-wide text-zinc-100"
          style={{
            animationDuration: `${durationSec}s`,
            animationPlayState: isStopped ? 'paused' : 'running',
            animationDirection: position === 'bottom' ? 'normal' : 'normal',
          }}
        >
          {[0, 1].map((loopIdx) => (
            <div
              key={loopIdx}
              aria-hidden={loopIdx === 1}
              className="flex shrink-0 items-center gap-8 pr-8"
            >
              {ordered.map((msg, idx) => (
                <span key={`${loopIdx}-${idx}`} className="inline-flex items-center gap-3">
                  <span>{msg}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full opacity-75"
                    style={{
                      backgroundColor: idx % 2 === 0 ? accentColor : secondaryColor,
                    }}
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Explicit PAUSE (หยุด) / RESUME (เล่นต่อ) Controls — Exact Position Lock */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setPaused(true)}
          disabled={paused}
          aria-label="หยุดแถบข้อความประกาศ"
          title="หยุดที่ตำแหน่งปัจจุบัน (PAUSE)"
          className={`inline-flex min-h-[28px] cursor-pointer touch-manipulation items-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition-colors ${
            paused
              ? 'border-amber-300/70 bg-amber-400/20 text-amber-200'
              : 'border-white/15 bg-black/50 text-zinc-200 hover:border-cyan-300/55 hover:text-white'
          }`}
        >
          <Pause className="h-3 w-3" />
          <span>หยุด</span>
        </button>

        <button
          type="button"
          onClick={() => setPaused(false)}
          disabled={!paused}
          aria-label="เล่นต่อแถบข้อความประกาศ"
          title="เลื่อนต่อจากตำแหน่งเดิม (RESUME)"
          className={`inline-flex min-h-[28px] cursor-pointer touch-manipulation items-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition-colors ${
            !paused
              ? 'border-cyan-300/65 bg-cyan-500/20 text-cyan-200'
              : 'border-white/15 bg-black/50 text-zinc-200 hover:border-emerald-300/60 hover:text-emerald-200'
          }`}
        >
          <Play className="h-3 w-3" />
          <span>เล่นต่อ</span>
        </button>
      </div>
    </div>
  );
};

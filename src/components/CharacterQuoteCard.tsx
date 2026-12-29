import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { pickNextNovelLine, type NovelArchiveLine } from '../data/novelArchive';
import type { GoddessCharacter } from '../types/game';

interface CharacterQuoteCardProps {
  character: GoddessCharacter;
  advanceSignal: number;
  paused?: boolean;
  onSpeakLine?: (character: GoddessCharacter, text: string) => void;
  onLineChanged?: (line: NovelArchiveLine) => void;
}

/**
 * Locked Single-Character Showcase & Category-less Random Teasing Quote Card:
 * - Shows ONLY the single character selected BEFORE entering gameplay (no character switching, no other characters).
 * - Randomly pulls teasing quotes across ALL pools combined with ZERO category tabs or labels.
 */
export function CharacterQuoteCard({
  character,
  advanceSignal,
  paused = false,
  onSpeakLine,
  onLineChanged,
}: CharacterQuoteCardProps) {
  const [currentLine, setCurrentLine] = useState<NovelArchiveLine>(() =>
    pickNextNovelLine('all', null)
  );

  const rollRandomLine = useCallback(() => {
    setCurrentLine((prev) => {
      const next = pickNextNovelLine('all', prev.id);
      onLineChanged?.(next);
      return next;
    });
  }, [onLineChanged]);

  // Roll a fresh quote when round advances
  useEffect(() => {
    if (advanceSignal <= 0) return;
    rollRandomLine();
  }, [advanceSignal, rollRandomLine]);

  // Gentle non-repeating auto-rotation while actively playing
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      rollRandomLine();
    }, 13500);
    return () => window.clearInterval(timer);
  }, [paused, rollRandomLine]);

  return (
    <section
      aria-label="เทพธิดาที่เลือกและคำหยอกล้อแบบสุ่ม"
      className="ng-glass-card relative overflow-hidden rounded-2xl p-3.5"
      style={{
        borderColor: `${character.primaryColor}58`,
        boxShadow: `0 14px 34px rgba(4, 2, 14, 0.8), 0 0 22px ${character.primaryColor}22`,
      }}
    >
      {/* Subtle Top Character Aura Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-25 blur-2xl"
        style={{ background: character.primaryColor }}
      />

      {/* Locked Selected Character Portrait Only */}
      <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#090416]">
        <div className="relative aspect-[4/4.2] w-full overflow-hidden">
          <img
            src={character.imagePath}
            alt={character.name}
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090416] via-[#090416]/75 to-transparent" />

          {/* Bottom Portrait Name Overlay */}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3 pb-2.5">
            <div className="min-w-0">
              <div
                className="truncate text-[10.5px] font-bold tracking-wide"
                style={{ color: character.secondaryColor }}
              >
                {character.sanctuaryName}
              </div>
              <h2 className="font-display truncate text-base font-black leading-tight text-white">
                {character.name}
              </h2>
            </div>

            {onSpeakLine && (
              <button
                type="button"
                onClick={() => onSpeakLine(character, currentLine.text)}
                aria-label="ฟังเสียงคำพูดเทพธิดา"
                title="ฟังเสียงเทพธิดา"
                className="flex h-9 w-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-black/65 text-pink-200 backdrop-blur-sm transition-colors hover:border-pink-300/70 hover:text-white active:scale-95"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category-less Random Teasing Quote Box (ZERO category labels or tabs) */}
      <div
        className="mt-3 rounded-xl border bg-[#080314]/90 p-3"
        style={{ borderColor: `${character.primaryColor}45` }}
      >
        <p className="font-novel min-h-[58px] text-[13px] font-medium leading-relaxed text-zinc-100">
          “{currentLine.text}”
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
          <span
            className="inline-flex min-w-0 items-center gap-1 truncate text-[10.5px] font-semibold"
            style={{ color: character.secondaryColor }}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{character.title}</span>
          </span>

          <button
            type="button"
            onClick={rollRandomLine}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-pink-300/45 bg-pink-500/18 px-2.5 py-1 text-[11px] font-extrabold text-pink-100 transition-colors hover:bg-pink-500/30 active:scale-95"
          >
            <RefreshCw className="h-3 w-3" />
            <span>สุ่มคำใหม่</span>
          </button>
        </div>
      </div>
    </section>
  );
}

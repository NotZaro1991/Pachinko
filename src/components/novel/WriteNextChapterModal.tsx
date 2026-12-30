import { CheckCircle2, Feather, Loader2 } from 'lucide-react';
import type { GenerationStepStatus } from '../../novel/continuous/types';

interface WriteNextChapterModalProps {
  characterName: string;
  targetChapterNumber: number;
  steps: GenerationStepStatus[];
  accentColor: string;
}

export function WriteNextChapterModal({
  characterName,
  targetChapterNumber,
  steps,
  accentColor,
}: WriteNextChapterModalProps) {
  const completedCount = steps.filter((s) => s.status === 'done').length;
  const pct = Math.round((completedCount / Math.max(1, steps.length)) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`กำลังเขียนนิยายต่อเนื่องบทที่ ${targetChapterNumber}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#120824] p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-950"
            style={{ backgroundColor: accentColor }}
          >
            <Feather className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-plaque text-xl text-white">
              กำลังเขียนบทที่ {targetChapterNumber} ของ {characterName}
            </h2>
            <p className="text-xs text-zinc-400 tabular-nums">
              ระบบนิยายต่อเนื่อง 10 ขั้นตอน · คืบหน้า {completedCount}/{steps.length} ({pct}%)
            </p>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{ width: `${pct}%`, backgroundColor: accentColor }}
          />
        </div>

        <ol className="mt-5 space-y-2.5 text-xs">
          {steps.map((step) => (
            <li
              key={step.stepNumber}
              className={`flex items-center gap-2.5 transition-opacity ${
                step.status === 'pending' ? 'text-zinc-500' : 'text-zinc-100'
              }`}
            >
              {step.status === 'done' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : step.status === 'active' ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-pink-300" />
              ) : (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center text-[10px] font-semibold text-zinc-500 tabular-nums">
                  {step.stepNumber}
                </span>
              )}
              <span className={step.status === 'active' ? 'font-semibold text-white' : ''}>
                {step.stepNumber}. {step.label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

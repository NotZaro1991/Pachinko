import { BookMarked, ChevronDown, ChevronUp, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CHARACTER_VISUAL_REGISTRY } from '../../novel/continuous/illustrationRegistry';
import type { CharacterMemory } from '../../novel/continuous/types';

interface CharacterMemoryPanelProps {
  memory: CharacterMemory;
  accentColor: string;
}

export function CharacterMemoryPanel({ memory, accentColor }: CharacterMemoryPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const visual = CHARACTER_VISUAL_REGISTRY[memory.characterId];

  return (
    <section className="mb-8 rounded-2xl border border-white/10 bg-[#120922] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black/40">
            <img
              src={memory.faceReference}
              alt={`Face Reference ของ ${memory.characterName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div>
            <h2 className="font-plaque text-lg text-white sm:text-xl">
              บันทึกความจำต่อเนื่องของ {memory.characterName} ({memory.englishName})
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
              อายุ {memory.age} ปี · บทล่าสุด: บทที่ {memory.lastChapter} · {memory.relationshipStage} ({memory.intimacyScore}%) · ความจำแยกเฉพาะตัวละคร
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
        >
          <BookMarked className="h-4 w-4" style={{ color: accentColor }} />
          <span>{expanded ? 'ซ่อนรายละเอียดความจำ' : 'ดูความจำและไทม์ไลน์เรื่อง'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Concise Always-Visible Continuity Snapshot */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-white/8 pt-4 text-xs text-zinc-300 md:grid-cols-3">
        <div>
          <p className="font-semibold text-zinc-400">สถานที่และอารมณ์ล่าสุด</p>
          <p className="mt-1 leading-relaxed text-zinc-100">
            <MapPin className="mr-1 inline h-3.5 w-3.5 text-pink-300" />
            {memory.currentLocation}
          </p>
          <p className="mt-1 text-zinc-400">อารมณ์: {memory.currentEmotion}</p>
        </div>

        <div>
          <p className="font-semibold text-zinc-400">ประโยคปิดท้ายบทที่ {memory.lastChapter}</p>
          <p className="mt-1 leading-relaxed text-zinc-200">
            “{memory.lastClosingSentence}”
          </p>
        </div>

        <div>
          <p className="font-semibold text-zinc-400">ปมค้างคาและจุดเชื่อมตอนถัดไป</p>
          <p className="mt-1 leading-relaxed text-amber-200/95">
            <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
            {memory.nextChapterHook}
          </p>
        </div>
      </div>

      {/* Expanded Full Character Memory Record */}
      {expanded && (
        <div className="mt-5 space-y-5 border-t border-white/8 pt-5 text-xs text-zinc-300">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-white">บุคลิก ประวัติ และเอกลักษณ์ใบหน้า</h3>
              <p className="mt-2 leading-relaxed text-zinc-300">{memory.biography}</p>
              <p className="mt-2 leading-relaxed text-zinc-300">
                <span className="font-semibold text-zinc-200">บุคลิกภาพ:</span> {memory.personality}
              </p>
              <p className="mt-2 leading-relaxed text-zinc-300">
                <span className="font-semibold text-zinc-200">ลักษณะอ้างอิงใบหน้า:</span> {visual.visualTraits}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">ความลับที่เปิดเผยและปมค้างคา</h3>
              <ul className="mt-2 space-y-1.5 text-zinc-300">
                {memory.revealedSecrets.map((secret, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {idx + 1}. {secret}
                  </li>
                ))}
              </ul>
              {memory.unresolvedConflicts.length > 0 && (
                <div className="mt-3 border-t border-white/8 pt-3">
                  <p className="font-semibold text-amber-200">ปมที่กำลังดำเนินต่อ:</p>
                  <ul className="mt-1.5 space-y-1 text-zinc-300">
                    {memory.unresolvedConflicts.map((conflict, idx) => (
                      <li key={idx} className="leading-relaxed">
                        · {conflict}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Story Timeline */}
          <div className="border-t border-white/8 pt-4">
            <h3 className="text-sm font-semibold text-white">
              ไทม์ไลน์เรื่องราวต่อเนื่อง ({memory.storyTimeline.length} บท)
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {memory.storyTimeline.map((event) => (
                <div
                  key={`${memory.characterId}-tl-${event.chapterNumber}`}
                  className="rounded-xl border border-white/8 bg-white/[0.03] p-3"
                >
                  <p className="text-[11px] font-semibold text-pink-300 tabular-nums">
                    บทที่ {event.chapterNumber} · {event.relationshipStage}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white">{event.title}</p>
                  <p className="mt-1 text-[11px] text-zinc-400">{event.location}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

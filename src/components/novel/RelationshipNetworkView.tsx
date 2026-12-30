import React from 'react';
import { ArrowLeft, GitBranch } from 'lucide-react';
import { GoddessRelationshipGraph } from '../GoddessRelationshipGraph';
import type { NovelLibraryState } from '../../novel/library/types';

interface RelationshipNetworkViewProps {
  library: NovelLibraryState;
  onBackToLibrary: () => void;
  onOpenCharacterStory: (characterId: string) => void;
}

export const RelationshipNetworkView: React.FC<RelationshipNetworkViewProps> = ({
  library,
  onBackToLibrary,
  onOpenCharacterStory,
}) => {
  const activeCount = library.characterOrder.filter(
    (id) => library.characters[id]?.status === 'active'
  ).length;
  const relCount = Object.values(library.relationships).length;

  return (
    <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28">
      <header className="rounded-3xl border border-fuchsia-400/25 bg-[#10091c]/88 backdrop-blur-xl p-5 sm:p-7 mb-6 shadow-[0_20px_50px_rgba(4,2,12,0.75)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onBackToLibrary}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-300 hover:text-pink-200 mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับหน้าคลังนิยาย</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-color-prism flex items-center gap-2.5">
              <GitBranch className="w-6 h-6 text-pink-400 shrink-0" />
              <span>กราฟเครือข่ายความสัมพันธ์ทั้ง 10 ตัวละคร</span>
            </h1>
            <p className="font-novel text-xs sm:text-sm text-ink-body mt-1.5 leading-relaxed">
              คลิกที่รูปเทพธิดาหรือเส้นเชื่อมบนแผนผังเพื่อสำรวจสายสัมพันธ์ เหตุการณ์ที่ผ่านร่วมกัน และกดเข้าอ่านนิยายของแต่ละองค์ได้ทันที
            </p>
          </div>
          <div className="text-right font-mono-num text-xs sm:text-sm">
            <div className="text-sky-200 font-bold">{activeCount} ตัวละครหลัก</div>
            <div className="text-pink-300 font-bold">{relCount} เส้นความสัมพันธ์ที่เชื่อมโยง</div>
          </div>
        </div>
      </header>

      <GoddessRelationshipGraph
        initialFocusId="ALL"
        onOpenStory={(charId) => onOpenCharacterStory(charId)}
      />
    </div>
  );
};

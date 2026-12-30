import React, { useMemo, useState } from 'react';
import { BookOpen, GitBranch, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { CORE_CHARACTER_ORDER, buildCore10Characters } from '../novel/library/characterProfiles10';
import { INITIAL_CHARACTER_RELATIONSHIPS } from '../novel/library/relationshipNetwork';
import type { CharacterRelationshipEntity } from '../novel/library/types';
import type { CharacterId } from '../types/game';

interface GoddessRelationshipGraphProps {
  initialFocusId?: CharacterId | 'ALL';
  onSelectGoddess?: (characterId: CharacterId) => void;
  onOpenStory?: (characterId: CharacterId) => void;
  compact?: boolean;
}

const CX = 380;
const CY = 275;
const RING_RX = 258;
const RING_RY = 205;

function getEdgeStyle(rel: CharacterRelationshipEntity) {
  if (rel.closeness_level >= 85) {
    return {
      stroke: '#f472b6',
      label: 'ผูกพันแน่นแฟ้น',
      textClass: 'text-pink-300',
    };
  }
  if (rel.closeness_level >= 72) {
    return {
      stroke: '#38bdf8',
      label: 'พันธมิตรใกล้ชิด',
      textClass: 'text-sky-300',
    };
  }
  return {
    stroke: '#fbbf24',
    label: 'สัมพันธ์เชิงลึกและชั้นเชิง',
    textClass: 'text-amber-300',
  };
}

export const GoddessRelationshipGraph: React.FC<GoddessRelationshipGraphProps> = ({
  initialFocusId = 'ALL',
  onSelectGoddess,
  onOpenStory,
  compact = false,
}) => {
  const core10 = useMemo(() => buildCore10Characters(), []);
  const [focusId, setFocusId] = useState<CharacterId | 'ALL'>(initialFocusId);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const nodes = useMemo(() => {
    return CORE_CHARACTER_ORDER.map((id, idx) => {
      const angle = -Math.PI / 2 + (idx / CORE_CHARACTER_ORDER.length) * Math.PI * 2;
      const x = CX + Math.cos(angle) * RING_RX;
      const y = CY + Math.sin(angle) * RING_RY;
      return {
        id,
        char: core10[id],
        x,
        y,
        labelX: CX + Math.cos(angle) * (RING_RX + 46),
        labelY: CY + Math.sin(angle) * (RING_RY + 36),
      };
    });
  }, [core10]);

  const nodeMap = useMemo(() => {
    const map: Record<string, (typeof nodes)[number]> = {};
    for (const n of nodes) map[n.id] = n;
    return map;
  }, [nodes]);

  const focusedRelationships = useMemo(() => {
    if (selectedEdgeId) {
      const found = INITIAL_CHARACTER_RELATIONSHIPS.find((r) => r.id === selectedEdgeId);
      if (found) return [found];
    }
    if (focusId === 'ALL') return INITIAL_CHARACTER_RELATIONSHIPS;
    return INITIAL_CHARACTER_RELATIONSHIPS.filter(
      (r) => r.character_a === focusId || r.character_b === focusId
    );
  }, [focusId, selectedEdgeId]);

  const activeFocusChar = focusId !== 'ALL' ? core10[focusId] : null;

  return (
    <div className="space-y-5">
      {/* Interactive SVG Relationship Constellation */}
      <div className="rounded-2xl border border-fuchsia-400/25 bg-[#0b0616]/92 p-4 sm:p-5 shadow-[0_20px_50px_rgba(3,1,12,0.75)]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-pink-300">
              <GitBranch className="w-4 h-4" />
              <span>แผนผังกราฟความสัมพันธ์สิบเทพธิดา</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-color-aurora mt-0.5">
              {activeFocusChar
                ? `เครือข่ายสายสัมพันธ์ของ ${activeFocusChar.name_th} (${activeFocusChar.name_en})`
                : 'เครือข่ายสายสัมพันธ์ทั้งหมด 10 ตัวละคร · 17 เส้นเรื่องเชื่อมโยง'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-pink-300">
              <span className="w-3 h-0.5 rounded-full bg-pink-400" />
              สนิท 85%+
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="w-3 h-0.5 rounded-full bg-sky-400" />
              พันธมิตร 72–84%
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="w-3 h-0.5 rounded-full bg-amber-400" />
              คู่ปรับ/ชั้นเชิง
            </span>
            {(focusId !== 'ALL' || selectedEdgeId) && (
              <button
                type="button"
                onClick={() => {
                  setFocusId('ALL');
                  setSelectedEdgeId(null);
                }}
                className="px-3 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-semibold text-purple-100 cursor-pointer"
              >
                แสดงครบทั้ง 10 องค์
              </button>
            )}
          </div>
        </div>

        {/* SVG Graph Canvas */}
        <div className="relative mt-3 w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#110824] via-[#090514] to-[#0d061c] border border-white/8">
          <svg
            viewBox="0 0 760 550"
            role="img"
            aria-label="กราฟความสัมพันธ์ของเทพธิดาทั้ง 10 องค์"
            className={`w-full h-auto ${compact ? 'max-h-[380px]' : 'max-h-[480px]'} select-none`}
          >
            <defs>
              <radialGradient id="relCenterGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ec4899" stopOpacity="0.22" />
                <stop offset="60%" stopColor="#7c3aed" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#090514" stopOpacity="0" />
              </radialGradient>
              {nodes.map((n) => (
                <clipPath key={`clip-${n.id}`} id={`avatar-clip-${n.id}`}>
                  <circle cx={n.x} cy={n.y} r="24" />
                </clipPath>
              ))}
            </defs>

            {/* Ambient Constellation Rings */}
            <ellipse cx={CX} cy={CY} rx={RING_RX + 14} ry={RING_RY + 14} fill="url(#relCenterGlow)" />
            <ellipse
              cx={CX}
              cy={CY}
              rx={RING_RX}
              ry={RING_RY}
              fill="none"
              stroke="rgba(216,180,254,0.16)"
              strokeDasharray="4 6"
              strokeWidth="1.2"
            />
            <circle
              cx={CX}
              cy={CY}
              r="52"
              fill="rgba(16,9,28,0.75)"
              stroke="rgba(244,114,182,0.32)"
              strokeWidth="1.2"
            />
            <text
              x={CX}
              y={CY - 5}
              textAnchor="middle"
              fill="#f9a8d4"
              fontSize="11"
              fontWeight="700"
            >
              {activeFocusChar ? activeFocusChar.name_th : '10 เทพธิดา'}
            </text>
            <text
              x={CX}
              y={CY + 13}
              textAnchor="middle"
              fill="#c4b5fd"
              fontSize="10"
              fontWeight="600"
            >
              {focusedRelationships.length} สายสัมพันธ์
            </text>

            {/* Relationship Curved Edges */}
            {INITIAL_CHARACTER_RELATIONSHIPS.map((rel) => {
              const a = nodeMap[rel.character_a];
              const b = nodeMap[rel.character_b];
              if (!a || !b) return null;
              const style = getEdgeStyle(rel);
              const isEdgeHighlighted =
                selectedEdgeId === rel.id ||
                (!selectedEdgeId &&
                  (focusId === 'ALL' || rel.character_a === focusId || rel.character_b === focusId));

              // Pull control point softly toward center for graceful arcs
              const midX = (a.x + b.x) / 2;
              const midY = (a.y + b.y) / 2;
              const ctrlX = midX * 0.62 + CX * 0.38;
              const ctrlY = midY * 0.62 + CY * 0.38;
              const strokeWidth = isEdgeHighlighted
                ? rel.closeness_level >= 85
                  ? 3.1
                  : 2.2
                : 1;

              return (
                <g
                  key={rel.id}
                  onClick={() => setSelectedEdgeId((prev) => (prev === rel.id ? null : rel.id))}
                  className="cursor-pointer"
                >
                  {/* Wider invisible hit target for easy click */}
                  <path
                    d={`M ${a.x} ${a.y} Q ${ctrlX} ${ctrlY} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="12"
                  />
                  <path
                    d={`M ${a.x} ${a.y} Q ${ctrlX} ${ctrlY} ${b.x} ${b.y}`}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={strokeWidth}
                    strokeOpacity={isEdgeHighlighted ? 0.88 : 0.14}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* 10 Goddess Portrait Nodes */}
            {nodes.map((n) => {
              const isFocused = focusId === n.id;
              const isConnectedToFocus =
                focusId === 'ALL' ||
                isFocused ||
                INITIAL_CHARACTER_RELATIONSHIPS.some(
                  (r) =>
                    (r.character_a === focusId && r.character_b === n.id) ||
                    (r.character_b === focusId && r.character_a === n.id)
                );

              return (
                <g
                  key={n.id}
                  onClick={() => {
                    setSelectedEdgeId(null);
                    setFocusId((prev) => (prev === n.id ? 'ALL' : n.id));
                  }}
                  className="cursor-pointer"
                  opacity={isConnectedToFocus ? 1 : 0.38}
                >
                  {/* Outer halo ring */}
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={isFocused ? 30 : 26}
                    fill={isFocused ? `${n.char.accent_color}33` : 'rgba(13,8,24,0.85)'}
                    stroke={isFocused ? '#fde047' : n.char.accent_color}
                    strokeWidth={isFocused ? 3 : 2}
                  />
                  <image
                    href={n.char.character_image}
                    x={n.x - 24}
                    y={n.y - 24}
                    width="48"
                    height="48"
                    preserveAspectRatio="xMidYMin slice"
                    clipPath={`url(#avatar-clip-${n.id})`}
                  />
                  <text
                    x={n.x}
                    y={n.y + 40}
                    textAnchor="middle"
                    fill={isFocused ? '#fef08a' : '#f8f7fc'}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {n.char.name_th}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Quick Character Focus Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {nodes.map((n) => {
            const active = focusId === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setSelectedEdgeId(null);
                  setFocusId((prev) => (prev === n.id ? 'ALL' : n.id));
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                  active
                    ? 'bg-pink-500/25 border-pink-300/70 text-white'
                    : 'bg-white/5 border-white/10 text-ink-soft hover:text-white hover:bg-white/10'
                }`}
              >
                <img
                  src={n.char.character_image}
                  alt={n.char.name_th}
                  className="w-4 h-4 rounded-full object-cover object-top"
                />
                <span>{n.char.name_th}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bilateral Relationship Cards for Focused Node or Edge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {focusedRelationships.map((rel) => {
          const charA = core10[rel.character_a];
          const charB = core10[rel.character_b];
          if (!charA || !charB) return null;
          const style = getEdgeStyle(rel);

          return (
            <article
              key={rel.id}
              className="rounded-2xl border border-purple-400/20 bg-[#10091e]/90 p-4 sm:p-5 flex flex-col gap-3 shadow-lg"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex -space-x-2 shrink-0">
                    <img
                      src={charA.character_image}
                      alt={charA.name_th}
                      className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#10091e]"
                    />
                    <img
                      src={charB.character_image}
                      alt={charB.name_th}
                      className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#10091e]"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-bold text-color-sakura truncate">
                      {charA.name_th} ↔ {charB.name_th}
                    </h4>
                    <p className={`text-xs font-medium truncate ${style.textClass}`}>
                      {rel.relationship_type}
                    </p>
                  </div>
                </div>
              </div>

              {/* Closeness & Trust Meters */}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono-num">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-pink-400" /> ความสนิท
                    </span>
                    <span className="text-pink-300 font-bold">{rel.closeness_level}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-400"
                      style={{ width: `${rel.closeness_level}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-400" /> ความไว้ใจ
                    </span>
                    <span className="text-sky-300 font-bold">{rel.trust_level}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400"
                      style={{ width: `${rel.trust_level}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs sm:text-sm font-novel text-ink-body leading-relaxed">
                <p>
                  <span className="text-amber-300 font-semibold">สถานะ: </span>
                  {rel.relationship_status}
                </p>
                <p>
                  <span className="text-pink-300 font-semibold">ความรู้สึกต่อกัน: </span>
                  {rel.feelings_toward_each_other}
                </p>
                {rel.shared_events.length > 0 && (
                  <p>
                    <span className="text-sky-300 font-semibold">เหตุการณ์ร่วมกัน: </span>
                    {rel.shared_events.join(' · ')}
                  </p>
                )}
              </div>

              {(onSelectGoddess || onOpenStory) && (
                <div className="mt-auto pt-2.5 border-t border-white/10 flex flex-wrap gap-2">
                  {onSelectGoddess && (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectGoddess(charA.id as CharacterId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-pink-500/20 border border-white/10 text-xs font-medium text-pink-200 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        แฟ้มข้อมูล {charA.name_th}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectGoddess(charB.id as CharacterId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-violet-500/20 border border-white/10 text-xs font-medium text-violet-200 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        แฟ้มข้อมูล {charB.name_th}
                      </button>
                    </>
                  )}
                  {onOpenStory && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenStory(charA.id as CharacterId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-xs font-medium text-pink-100 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        นิยาย {charA.name_th}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStory(charB.id as CharacterId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-xs font-medium text-purple-100 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        นิยาย {charB.name_th}
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

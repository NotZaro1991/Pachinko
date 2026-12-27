import { useEffect, useState } from 'react';
import {
  Download,
  Lock,
  Maximize2,
  RefreshCw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  evaluatePoseUnlock,
  GODDESS_POSE_CATALOG,
} from '../data/characters';
import type {
  GoddessCharacter,
  GoddessPoseDef,
  GoddessPoseId,
  PlayerProfile,
} from '../types/game';
import { renderStudioPoseDataUrl } from '../utils/poseStudioRenderer';

interface GoddessAlbumModalProps {
  character: GoddessCharacter;
  characterUnlocked: boolean;
  profile: PlayerProfile;
  onPlayVoice?: (character: GoddessCharacter, line: string) => void;
  onClose: () => void;
}

const TAG_STYLE_MAP: Record<GoddessPoseDef['tag'], string> = {
  ปกติ: 'text-zinc-200 border-white/20 bg-white/10',
  เสน่ห์: 'text-pink-200 border-pink-400/40 bg-pink-500/20',
  นีออน: 'text-cyan-200 border-cyan-400/40 bg-cyan-500/20',
  เซ็กซี่: 'text-rose-200 border-rose-400/45 bg-rose-500/25',
  อีโรติกแฟนตาซี: 'text-fuchsia-200 border-fuchsia-400/50 bg-fuchsia-500/25',
  'ภาพลับ SSR': 'text-amber-200 border-amber-400/55 bg-amber-500/25',
};

export function GoddessAlbumModal({
  character,
  characterUnlocked,
  profile,
  onPlayVoice,
  onClose,
}: GoddessAlbumModalProps) {
  const [selectedPoseId, setSelectedPoseId] = useState<GoddessPoseId>('signature_front');
  const [seeds, setSeeds] = useState<Partial<Record<GoddessPoseId, number>>>({});
  const [thumbUrls, setThumbUrls] = useState<Partial<Record<GoddessPoseId, string>>>({});
  const [hdUrl, setHdUrl] = useState<string | null>(null);
  const [renderingHd, setRenderingHd] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const selectedPose =
    GODDESS_POSE_CATALOG.find((p) => p.id === selectedPoseId) || GODDESS_POSE_CATALOG[0];
  const selectedStatus = evaluatePoseUnlock(selectedPose, characterUnlocked, profile);
  const activeSeed = seeds[selectedPose.id] ?? 0;

  const unlockedCount = GODDESS_POSE_CATALOG.filter(
    (pose) => evaluatePoseUnlock(pose, characterUnlocked, profile).unlocked
  ).length;

  // Render thumbnails for all 7 poses cleanly (use crisp original artwork directly when custom pose image exists at seed 0)
  useEffect(() => {
    let cancelled = false;
    setThumbUrls({});

    const run = async () => {
      for (const pose of GODDESS_POSE_CATALOG) {
        const seed = seeds[pose.id] ?? 0;
        const customImg = character.poseImages?.[pose.id];
        if (customImg && seed === 0) {
          if (!cancelled) {
            setThumbUrls((prev) => ({ ...prev, [pose.id]: customImg }));
          }
          continue;
        }
        try {
          const url = await renderStudioPoseDataUrl(character, pose, seed, 'thumb');
          if (!cancelled) {
            setThumbUrls((prev) => ({ ...prev, [pose.id]: url }));
          }
        } catch {
          if (!cancelled && customImg) {
            setThumbUrls((prev) => ({ ...prev, [pose.id]: customImg }));
          }
        }
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [character, seeds]);

  // Render crisp HD image for the currently selected unlocked pose
  useEffect(() => {
    if (!selectedStatus.unlocked) {
      setHdUrl(null);
      setRenderingHd(false);
      return;
    }

    const customImg = character.poseImages?.[selectedPose.id];
    if (customImg && activeSeed === 0) {
      setHdUrl(customImg);
      setRenderingHd(false);
      return;
    }

    let cancelled = false;
    setRenderingHd(true);
    void renderStudioPoseDataUrl(character, selectedPose, activeSeed, 'hd')
      .then((url) => {
        if (!cancelled) {
          setHdUrl(url);
          setRenderingHd(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHdUrl(customImg || character.imagePath);
          setRenderingHd(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [character, selectedPose, activeSeed, selectedStatus.unlocked]);

  const handleRegenerateVariation = () => {
    if (!selectedStatus.unlocked) return;
    setSeeds((prev) => ({
      ...prev,
      [selectedPose.id]: (prev[selectedPose.id] ?? 0) + 1,
    }));
  };

  const handleDownloadHd = async () => {
    if (!selectedStatus.unlocked) return;
    const customImg = character.poseImages?.[selectedPose.id];
    const url =
      hdUrl ||
      (customImg && activeSeed === 0
        ? customImg
        : await renderStudioPoseDataUrl(character, selectedPose, activeSeed, 'hd'));
    const link = document.createElement('a');
    link.href = url;
    const ext = customImg && activeSeed === 0 ? 'webp' : 'png';
    link.download = `${character.id}_${selectedPose.id}_v${activeSeed + 1}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`อัลบั้มภาพ 7 มุมของ ${character.name}`}
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border bg-[#0c0618]/96 shadow-2xl"
        style={{
          borderColor: `${character.primaryColor}66`,
          boxShadow: `0 0 60px ${character.accentGlow.replace(/0\.\d+\)/, '0.35)')}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span style={{ color: character.primaryColor }}>
                สตูดิโออัลบั้มภาพ 7 มุม · ใบหน้าเดิมทุกภาพ
              </span>
              <span className="text-zinc-500">·</span>
              <span className="font-mono-num text-amber-300">
                ปลดล็อกแล้ว {unlockedCount}/{GODDESS_POSE_CATALOG.length} ภาพ
              </span>
            </div>
            <h2 className="font-plaque mt-0.5 truncate text-xl font-normal text-white sm:text-2xl">
              {character.name}
              <span className="ml-2 font-sans text-xs font-normal text-zinc-400">— {character.title}</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดอัลบั้มภาพ"
            className="flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-200 transition-all hover:bg-white/15 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12 sm:p-6">
          {/* Left: High-Res Active Pose Stage */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div
              className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border bg-[#080312]"
              style={{
                borderColor: selectedStatus.unlocked
                  ? `${character.primaryColor}70`
                  : 'rgba(255,255,255,0.12)',
              }}
            >
              <img
                src={
                  selectedStatus.unlocked
                    ? hdUrl ||
                      thumbUrls[selectedPose.id] ||
                      character.poseImages?.[selectedPose.id] ||
                      character.imagePath
                    : thumbUrls[selectedPose.id] ||
                      character.poseImages?.[selectedPose.id] ||
                      character.imagePath
                }
                alt={`${character.name} — ${selectedPose.title}`}
                className={`h-full w-full object-cover object-top transition-all duration-300 ${
                  selectedStatus.unlocked
                    ? renderingHd
                      ? 'scale-[1.01] opacity-85'
                      : 'opacity-100'
                    : 'scale-105 blur-xl brightness-40 grayscale-[45%]'
                }`}
              />

              {selectedStatus.unlocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-black/65 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/85"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    ขยายเต็มจอ
                  </button>
                  {renderingHd && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <RefreshCw className="h-7 w-7 animate-spin text-pink-300" />
                    </div>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 p-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-500/15 text-amber-300">
                    <Lock className="h-7 w-7" />
                  </div>
                  <div className="mt-3 text-sm font-bold text-white">{selectedPose.title}</div>
                  <div className="mt-1 text-xs text-pink-200">{selectedPose.angleLabel}</div>
                  <div className="mt-3 rounded-xl border border-white/15 bg-black/70 px-3.5 py-2 text-xs text-amber-200">
                    เงื่อนไขปลดล็อก: {selectedPose.requirementText}
                  </div>
                  <div className="mt-3 w-full max-w-[230px]">
                    <div className="flex justify-between text-[11px] text-zinc-300">
                      <span>{selectedStatus.statusText}</span>
                      <span className="font-mono-num">{selectedStatus.progressPct}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${selectedStatus.progressPct}%`,
                          background: `linear-gradient(90deg, ${character.primaryColor}, ${character.secondaryColor})`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Active Pose Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!selectedStatus.unlocked}
                onClick={handleRegenerateVariation}
                className="inline-flex min-h-[44px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-zinc-950 transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                style={{
                  background: `linear-gradient(135deg, ${character.primaryColor}, ${character.secondaryColor})`,
                }}
              >
                <Sparkles className="h-4 w-4" />
                เจนมุมแสงใหม่ (ใบหน้าเดิม)
              </button>

              <button
                type="button"
                disabled={!selectedStatus.unlocked}
                onClick={handleDownloadHd}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-transform hover:bg-white/12 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                ดาวน์โหลด HD
              </button>

              {onPlayVoice && (
                <button
                  type="button"
                  onClick={() => onPlayVoice(character, character.dialogues.fever)}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-200 transition-transform hover:bg-white/12 active:scale-95"
                  title="ฟังเสียงตัวละคร"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Selected Pose Info + 7-Pose Grid */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-zinc-400">
                    #0{selectedPose.order}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${TAG_STYLE_MAP[selectedPose.tag]}`}
                  >
                    {selectedPose.tag}
                  </span>
                  <span className="text-xs font-semibold text-amber-300">{selectedPose.rarity}</span>
                </div>
                <span className="text-xs text-zinc-400">{selectedPose.angleLabel}</span>
              </div>

              <h3 className="font-display mt-2 text-lg font-bold text-white">
                {selectedPose.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                {selectedPose.description}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                <span className="text-zinc-400">
                  เงื่อนไข: <strong className="text-zinc-200">{selectedPose.requirementText}</strong>
                </span>
                <span
                  className={
                    selectedStatus.unlocked
                      ? 'font-bold text-emerald-300'
                      : 'font-semibold text-amber-300'
                  }
                >
                  {selectedStatus.statusText}
                </span>
              </div>
            </div>

            {/* 7 Multi-Angle Pose Selector Grid */}
            <div>
              <div className="mb-2.5 flex items-center justify-between text-xs text-zinc-400">
                <span>เลือกชมทั้ง 7 มุม (แตะเพื่อสลับและเจนแสงใหม่ได้ทันที)</span>
                <span>เวอร์ชันมุมแสง: #{activeSeed + 1}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {GODDESS_POSE_CATALOG.map((pose) => {
                  const status = evaluatePoseUnlock(pose, characterUnlocked, profile);
                  const isSelected = pose.id === selectedPose.id;
                  return (
                    <button
                      key={pose.id}
                      type="button"
                      onClick={() => setSelectedPoseId(pose.id)}
                      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-pink-400 bg-pink-500/15 ring-1 ring-pink-400/60'
                          : 'border-white/10 bg-[#120922] hover:border-pink-400/40'
                      }`}
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-950">
                        <img
                          src={
                            thumbUrls[pose.id] ||
                            character.poseImages?.[pose.id] ||
                            character.imagePath
                          }
                          alt={pose.title}
                          className={`h-full w-full object-cover object-top transition-transform duration-300 ${
                            status.unlocked
                              ? 'group-hover:scale-105'
                              : 'scale-105 blur-md brightness-45 grayscale-[50%]'
                          }`}
                        />
                        {!status.unlocked && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-2 text-center">
                            <Lock className="h-4 w-4 text-amber-300" />
                            <span className="font-mono-num mt-1 text-[10px] font-bold text-amber-200">
                              {status.progressPct}%
                            </span>
                          </div>
                        )}
                        <div className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          0{pose.order}
                        </div>
                        <div
                          className={`absolute right-1.5 top-1.5 rounded border px-1.5 py-0.5 text-[9px] font-bold ${TAG_STYLE_MAP[pose.tag]}`}
                        >
                          {pose.tag}
                        </div>
                      </div>
                      <div className="p-2">
                        <div className="truncate text-[11px] font-bold text-white">{pose.title}</div>
                        <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                          {status.unlocked ? 'ปลดล็อกแล้ว' : status.statusText}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && selectedStatus.unlocked && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative flex max-h-[94vh] max-w-2xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={
                hdUrl ||
                thumbUrls[selectedPose.id] ||
                character.poseImages?.[selectedPose.id] ||
                character.imagePath
              }
              alt={`${character.name} — ${selectedPose.title}`}
              className="max-h-[84vh] w-auto rounded-2xl border border-pink-400/50 object-contain shadow-[0_0_55px_rgba(255,62,157,0.45)]"
            />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleRegenerateVariation}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition-transform active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                เจนมุมแสงใหม่
              </button>
              <button
                type="button"
                onClick={handleDownloadHd}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-transform hover:bg-white/20 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                บันทึกภาพ HD
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-zinc-200 transition-transform hover:bg-white/20 active:scale-95"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

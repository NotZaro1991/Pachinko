import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Crown,
  Dices,
  Fish,
  Flame,
  Gamepad2,
  Gift,
  History,
  LayoutGrid,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MiniGameCardArt } from '../freegame/MiniGameCardArt';
import { LuckyCardGame } from '../freegame/games/LuckyCardGame';
import { LuckyFishingGame } from '../freegame/games/LuckyFishingGame';
import { LuckyWheelGame } from '../freegame/games/LuckyWheelGame';
import { MiniSlotGame } from '../freegame/games/MiniSlotGame';
import { MysteryBoxGame } from '../freegame/games/MysteryBoxGame';
import { PerfectStopGame } from '../freegame/games/PerfectStopGame';
import {
  FREE_GAME_MAP,
  FREE_GAMES_CATALOG,
  type FreeGameHistoryRecord,
  type FreeGameId,
  type FreeGameScoreInterface,
  type FreeGameTier,
} from '../freegame/types';
import { useFreeGameZone } from '../freegame/useFreeGameZone';
import { DigitalLedReadout } from './DigitalScoreBoard';
import { soundEngine } from '../game/SoundEngine';
import type { AudioSettings, GoddessCharacter, PlayerProfile } from '../types/game';

interface FeverStageScreenProps {
  profile: PlayerProfile;
  character: GoddessCharacter;
  bonusBalls: number;
  durationSec: number;
  sessionScore: number;
  isFeverTriggered: boolean;
  singlePlayMode?: boolean;
  initialHistory: FreeGameHistoryRecord[];
  historyLoading: boolean;
  scoreInterface: FreeGameScoreInterface;
  audioSettings?: AudioSettings;
  onToggleMute?: () => void;
  onUpdateAudioSettings?: (next: AudioSettings) => void;
  onContinueToBoard: () => void;
  onBackToMenu: () => void;
}

function renderGameIcon(id: FreeGameId, className = 'h-5 w-5') {
  switch (id) {
    case 'lucky_card':
      return <Sparkles className={className} />;
    case 'mini_slot':
      return <Dices className={className} />;
    case 'mystery_box':
      return <Gift className={className} />;
    case 'lucky_fishing':
      return <Fish className={className} />;
    case 'lucky_wheel':
      return <Compass className={className} />;
    case 'perfect_stop':
      return <Target className={className} />;
  }
}

function getTierMeta(
  tier: FreeGameTier,
  points: number
): {
  headline: string;
  title: string;
  tierThai: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  scoreColor: string;
} {
  if (points <= 0) {
    return {
      headline: 'TRY AGAIN!',
      title: 'พลาดเป้านิดเดียว ลองแก้มือได้เลย!',
      tierThai: 'ลองใหม่',
      borderColor: '#64748b',
      badgeBg: '#334155',
      badgeText: '#f1f5f9',
      scoreColor: '#cbd5e1',
    };
  }

  switch (tier) {
    case 'jackpot':
      return {
        headline: 'CONGRATULATIONS!',
        title: 'JACKPOT! รางวัลใหญ่ระดับตำนาน!',
        tierThai: 'JACKPOT',
        borderColor: '#fbbf24',
        badgeBg: '#fbbf24',
        badgeText: '#140a24',
        scoreColor: '#fde047',
      };
    case 'great':
      return {
        headline: 'CONGRATULATIONS!',
        title: 'ยอดเยี่ยมมาก! รับรางวัลโบนัสใหญ่!',
        tierThai: 'ยอดเยี่ยม',
        borderColor: '#22d3ee',
        badgeBg: '#22d3ee',
        badgeText: '#081226',
        scoreColor: '#67e8f9',
      };
    case 'good':
      return {
        headline: 'CONGRATULATIONS!',
        title: 'รับแต้มโบนัสมินิเกมสำเร็จ!',
        tierThai: 'โบนัสดี',
        borderColor: '#f472b6',
        badgeBg: '#ec4899',
        badgeText: '#ffffff',
        scoreColor: '#f9a8d4',
      };
    default:
      return {
        headline: 'CONGRATULATIONS!',
        title: 'สะสมแต้มพิเศษเข้ากระเป๋าเรียบร้อย!',
        tierThai: 'นำโชค',
        borderColor: '#38bdf8',
        badgeBg: '#1e3a8a',
        badgeText: '#e0f2fe',
        scoreColor: '#7dd3fc',
      };
  }
}

function formatHistoryTime(ms: number): string {
  if (!ms) return '';
  try {
    return new Intl.DateTimeFormat('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function FeverStageScreen({
  profile,
  character,
  bonusBalls,
  durationSec,
  sessionScore,
  isFeverTriggered,
  singlePlayMode = true,
  initialHistory,
  historyLoading,
  scoreInterface,
  audioSettings,
  onToggleMute,
  onUpdateAudioSettings,
  onContinueToBoard,
  onBackToMenu,
}: FeverStageScreenProps) {
  const zone = useFreeGameZone({
    initialHistory,
    scoreInterface,
    welcomeMessage: singlePlayMode
      ? 'เกจฟีเวอร์เต็ม 100% แล้วค่ะ! ลูกเหล็กบนกระดานถูกหยุดไว้ชั่วคราว เลือกเล่นมินิเกมที่ชอบได้ 1 ครั้ง จากนั้นกลับไปยิงต่อทันทีค่ะ'
      : 'ยินดีต้อนรับสู่โซนมินิเกมนีออนทั้ง 6 รูปแบบ! เล่นจบรับแต้มเข้ากระเป๋าแล้วกลับไปยิงลูกเหล็กต่อได้ทันทีโดยไม่รีเซ็ตคะแนนค่ะ',
    onPlaySuccessSfx: (tier) => {
      soundEngine.ensureContext();
      if (tier === 'jackpot') {
        soundEngine.playSuperFeverActivate();
        soundEngine.speakCharacterLine(character, character.dialogues.victory);
      } else if (tier === 'great') {
        soundEngine.playVictory();
      } else {
        soundEngine.playBonusActivate();
      }
    },
  });

  // Sync persisted history when records update
  useEffect(() => {
    if (initialHistory.length > 0) {
      zone.setHistory(initialHistory);
    }
  }, [initialHistory, zone.setHistory]);

  const activeGameDef = zone.selectedGameId ? FREE_GAME_MAP[zone.selectedGameId] : null;
  const celebrationPose =
    zone.phase === 'result' &&
    zone.latestOutcome &&
    (zone.latestOutcome.tier === 'jackpot' || zone.latestOutcome.tier === 'great');

  // Keep strictly the selected character's main portrait during gameplay/minigame
  const hostessPortrait = character.imagePath;

  const [rollingRandom, setRollingRandom] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const rollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) {
        window.clearTimeout(rollTimerRef.current);
      }
    };
  }, []);

  const handleSelectGame = (gameId: FreeGameId) => {
    if (rollingRandom) return;
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    zone.selectGame(gameId);
  };

  const handleRandomRollMiniGame = () => {
    if (rollingRandom || zone.phase !== 'lobby') return;
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    setRollingRandom(true);

    const targetIdx = Math.floor(Math.random() * FREE_GAMES_CATALOG.length);
    const totalSteps = 12 + targetIdx;
    let step = 0;

    const advance = () => {
      const idx = step % FREE_GAMES_CATALOG.length;
      setHighlightedIdx(idx);
      soundEngine.playPinHit(4 + (step % 4));
      step += 1;
      if (step <= totalSteps) {
        const delay = 65 + Math.round((step / totalSteps) * 145);
        rollTimerRef.current = window.setTimeout(advance, delay);
      } else {
        rollTimerRef.current = window.setTimeout(() => {
          setRollingRandom(false);
          setHighlightedIdx(null);
          soundEngine.playBonusActivate();
          zone.selectGame(FREE_GAMES_CATALOG[targetIdx].id);
        }, 280);
      }
    };

    advance();
  };

  const handlePlayAgain = () => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    zone.playAgain();
  };

  const handleReturnToLobby = () => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    zone.returnToLobby();
  };

  const renderActiveMiniGame = () => {
    if (!zone.selectedGameId || !zone.currentRoundId) return null;
    const commonProps = {
      roundId: zone.currentRoundId,
      disabled: zone.submitting,
      onComplete: (outcome: Parameters<typeof zone.completeRound>[0]) => {
        void zone.completeRound(outcome);
      },
    };

    switch (zone.selectedGameId) {
      case 'lucky_card':
        return <LuckyCardGame key={zone.currentRoundId} {...commonProps} />;
      case 'mini_slot':
        return <MiniSlotGame key={zone.currentRoundId} {...commonProps} />;
      case 'mystery_box':
        return <MysteryBoxGame key={zone.currentRoundId} {...commonProps} />;
      case 'lucky_fishing':
        return <LuckyFishingGame key={zone.currentRoundId} {...commonProps} />;
      case 'lucky_wheel':
        return <LuckyWheelGame key={zone.currentRoundId} {...commonProps} />;
      case 'perfect_stop':
        return <PerfectStopGame key={zone.currentRoundId} {...commonProps} />;
    }
  };

  const muted = audioSettings?.muted ?? false;
  const sfxVolPct = Math.round((audioSettings?.sfxVolume ?? 0.75) * 100);

  return (
    <div
      className="min-h-screen w-full"
      style={{
        background:
          'radial-gradient(circle at 18% 8%, rgba(236,72,153,0.22) 0%, rgba(18,8,38,0.98) 38%, #070312 100%)',
      }}
    >
      <div className="mx-auto w-full max-w-[1460px] px-3 pb-[calc(3.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] sm:px-6 lg:px-8">
        {/* ================================================================
            PREMIUM JAPANESE NEON ARCADE HERO HEADER
           ================================================================ */}
        <header
          className="relative mb-5 overflow-hidden rounded-2xl border-2 px-4 py-4 sm:px-6"
          style={{
            background:
              'linear-gradient(135deg, #210a44 0%, #13072b 52%, #0c1236 100%)',
            borderColor: isFeverTriggered ? '#f472b6' : '#c084fc',
            boxShadow:
              '0 8px 0 #060212, 0 14px 36px rgba(9, 13, 34, 0.9), 0 0 28px rgba(236, 72, 153, 0.28)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Anime Hostess Avatar + Neon Title */}
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#1e0b3a] shadow-[0_0_18px_rgba(251,191,36,0.45)] sm:h-16 sm:w-16">
                <img
                  src={hostessPortrait}
                  alt={character.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-pink-400/60 bg-pink-500/20 px-2 py-0.5 text-[10px] font-black tracking-wide text-pink-200">
                    {isFeverTriggered ? (
                      <>
                        <Flame className="h-3 w-3 text-amber-300" />
                        FEVER 100% · สิทธิ์โบนัสพิเศษ 1 ครั้ง
                      </>
                    ) : (
                      <>
                        <Gamepad2 className="h-3 w-3 text-cyan-300" />
                        NEON MINI GAMES COLLECTION
                      </>
                    )}
                  </span>
                </div>
                <h1
                  className="font-plaque mt-1 text-xl font-normal tracking-wide sm:text-3xl"
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #fffbeb 0%, #fde047 52%, #f59e0b 100%)',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    filter: 'drop-shadow(0 2px 10px rgba(251,191,36,0.4))',
                  }}
                >
                  เลือกมินิเกมที่ต้องการเล่น (6 รูปแบบ)
                </h1>
                <div className="mt-1 inline-flex items-center gap-2 rounded-full border border-purple-400/50 bg-[#0b061d]/90 px-3 py-1 text-xs font-bold text-zinc-100">
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-white via-zinc-300 to-zinc-600 shadow-[inset_-1px_-1px_3px_rgba(0,0,0,0.6)]"
                  />
                  <span>เล่นจบแล้วรับแต้มและกลับไปยิงลูกเหล็กต่อทันที</span>
                </div>
              </div>
            </div>

            {/* Right: Wallet LED + Volume/Mute + Return to Pachinko Board */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <DigitalLedReadout
                value={profile.totalPoints}
                label="กระเป๋าคะแนนสะสม"
                color="gold"
                size="md"
                minDigits={7}
                className="min-w-[185px]"
              />

              {/* Direct Sound Mute + Volume Controls inside Mini-Game Hub */}
              {onToggleMute && (
                <div className="flex items-center gap-2 rounded-xl border border-purple-400/40 bg-[#0b061c] px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                    className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 active:scale-95"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-cyan-300" />
                    )}
                  </button>
                  {audioSettings && onUpdateAudioSettings && (
                    <div className="hidden items-center gap-1.5 sm:flex">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={muted ? 0 : sfxVolPct}
                        aria-label="ระดับเสียงเอฟเฟกต์มินิเกม"
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          onUpdateAudioSettings({
                            ...audioSettings,
                            muted: v <= 0,
                            sfxVolume: v,
                            musicVolume: Math.min(audioSettings.musicVolume, Math.max(0.2, v * 0.7)),
                          });
                        }}
                        className="h-1.5 w-20 cursor-pointer accent-pink-400"
                      />
                      <span className="font-mono-num w-8 text-[10px] font-bold text-zinc-300">
                        {muted ? 'ปิด' : `${sfxVolPct}%`}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Return Button (always available in Hub mode, enabled on Result in Fever 100% mode) */}
              {(!singlePlayMode || zone.phase === 'result') && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.ensureContext();
                    soundEngine.playUiClick();
                    onContinueToBoard();
                  }}
                  className="inline-flex min-h-[46px] shrink-0 cursor-pointer touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl border-2 border-amber-100 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 px-4 py-2.5 text-xs font-black text-zinc-950 shadow-[0_4px_0_#92400e,0_0_18px_rgba(251,191,36,0.4)] transition-transform hover:brightness-105 active:translate-y-0.5 sm:text-sm"
                >
                  <Play className="h-4 w-4 fill-current" />
                  กลับไปยิงลูกเหล็กต่อ
                </button>
              )}
            </div>
          </div>

          {/* Fever 100% Active Strip (shown when opened via 100% Fever Gauge) */}
          {isFeverTriggered && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-pink-400/45 bg-[#090d22]/90 p-3 sm:grid-cols-4">
              <div>
                <div className="text-[10px] font-semibold text-zinc-400">ตัวคูณกระดานฟีเวอร์</div>
                <div className="font-mono-num mt-0.5 text-lg font-black text-pink-300">2.0×</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-zinc-400">ลูกเหล็กโบนัสฟีเวอร์</div>
                <div className="font-mono-num mt-0.5 text-lg font-black text-amber-300">
                  +{bonusBalls} ลูก
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-zinc-400">ระยะเวลาโหมดฟีเวอร์</div>
                <div className="font-mono-num mt-0.5 text-lg font-black text-cyan-300">
                  {durationSec} วินาที
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-zinc-400">คะแนนรอบปาจิงโกะล่าสุด</div>
                <div className="font-mono-num mt-0.5 text-lg font-black text-white">
                  {sessionScore.toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </header>

        {/* ================================================================
            MAIN RESPONSIVE 2-COLUMN ARCADE FLOOR
            LEFT: Goddess Hostess + Mini-Game History
            RIGHT: 6-Mini-Game Neon Hub / Active Game Stage / Full Reward Result
           ================================================================ */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* ================= LEFT SIDEBAR: HOSTESS & HISTORY ================= */}
          <aside className="order-2 flex flex-col gap-5 lg:order-1 lg:col-span-4 xl:col-span-3">
            {/* Solid 2.5D Goddess Hostess Card */}
            <section
              className="overflow-hidden rounded-2xl border-2 p-4"
              style={{
                backgroundColor: '#120826',
                borderColor: '#f472b6',
                boxShadow: '0 7px 0 #070312, 0 0 22px rgba(244, 114, 182, 0.2)',
              }}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-pink-200">
                  <Crown className="h-4 w-4 text-amber-300" />
                  เทพธิดาผู้ช่วยมินิเกม
                </div>
                <span className="text-[11px] font-bold text-amber-300">{character.name}</span>
              </div>

              <div
                className="relative aspect-[4/4.4] w-full overflow-hidden rounded-xl border-2"
                style={{
                  backgroundColor: '#090d22',
                  borderColor: celebrationPose ? '#fbbf24' : '#f472b6',
                }}
              >
                <img
                  src={hostessPortrait}
                  alt={character.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-all duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 border-t border-purple-700/70 bg-[#0c061c]/95 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display truncate text-sm font-extrabold text-white">
                      {character.name}
                    </div>
                    <div className="text-[11px] font-bold text-amber-300">
                      {celebrationPose ? 'ยินดีด้วย!' : 'พร้อมลุย!'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-xl border-2 border-pink-500/70 bg-[#090d22] p-3">
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-pink-300">
                  ข้อความจาก {character.name}
                </div>
                <p className="min-h-[44px] text-xs leading-relaxed text-zinc-100">
                  “{zone.assistantMessage}”
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-purple-700/80 bg-[#190c33] p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-purple-200">แต้มที่ได้ในรอบนี้</div>
                  <div className="font-mono-num mt-0.5 text-base font-black text-amber-300">
                    +{zone.sessionPointsEarned.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-700/80 bg-[#0d1533] p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-sky-200">เล่นจบแล้ว</div>
                  <div className="font-mono-num mt-0.5 text-base font-black text-cyan-300">
                    {zone.sessionRoundsPlayed} รอบ
                  </div>
                </div>
              </div>
            </section>

            {/* Recent Mini-Game Rewards History */}
            <section
              className="rounded-2xl border-2 p-4"
              style={{
                backgroundColor: '#090d22',
                borderColor: '#3b82f6',
                boxShadow: '0 7px 0 #050712',
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <History className="h-4 w-4 text-cyan-300" />
                  ประวัติรางวัลมินิเกม
                </h2>
                <span className="font-mono-num text-[11px] font-bold text-cyan-300">
                  {zone.history.length} รายการ
                </span>
              </div>

              {historyLoading ? (
                <div className="rounded-xl border border-indigo-900 bg-[#120826] p-4 text-center text-xs text-zinc-300">
                  กำลังโหลดประวัติการเล่น...
                </div>
              ) : zone.history.length === 0 ? (
                <div className="rounded-xl border border-indigo-900 bg-[#120826] p-4 text-center text-xs leading-relaxed text-zinc-300">
                  ยังไม่มีประวัติมินิเกม เลือกเล่นเกมใดก็ได้ทั้ง 6 แบบเพื่อรับแต้มเข้ากระเป๋าทันที!
                </div>
              ) : (
                <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                  {zone.history.slice(0, 12).map((item) => {
                    const tierInfo = getTierMeta(item.tier, item.points);
                    return (
                      <div
                        key={item.roundId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-purple-900/70 bg-[#140b2c] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold text-white">
                            {item.gameTitle}
                          </div>
                          <div className="truncate text-[10px] text-zinc-400">{item.summary}</div>
                          {item.createdAtMs > 0 && (
                            <div className="text-[10px] text-zinc-500">
                              {formatHistoryTime(item.createdAtMs)}
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <div
                            className="font-mono-num text-sm font-black"
                            style={{ color: tierInfo.scoreColor }}
                          >
                            +{item.points.toLocaleString()}
                          </div>
                          <div
                            className="mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold"
                            style={{
                              backgroundColor: tierInfo.badgeBg,
                              color: tierInfo.badgeText,
                            }}
                          >
                            {tierInfo.tierThai}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {!singlePlayMode && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.ensureContext();
                    soundEngine.playUiClick();
                    onBackToMenu();
                  }}
                  className="mt-3 flex min-h-[42px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border border-purple-700/80 bg-[#120826] text-xs font-bold text-zinc-200 transition-colors hover:bg-[#1e0f3d] hover:text-white"
                >
                  กลับหน้าหลักเกม
                </button>
              )}
            </section>
          </aside>

          {/* ================= RIGHT MAIN STAGE: HUB / GAME / RESULT ================= */}
          <main className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9">
            {/* Error Banner */}
            {zone.errorMessage && (
              <div
                role="alert"
                className="mb-4 flex items-center justify-between gap-3 rounded-xl border-2 border-rose-500 bg-[#3b0a1c] px-4 py-3 text-xs font-semibold text-rose-100"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>{zone.errorMessage}</span>
                </div>
                <button
                  type="button"
                  aria-label="ปิดการแจ้งเตือน"
                  onClick={zone.clearError}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-400 text-rose-200 hover:bg-rose-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* STEP-BY-STEP SEQUENTIAL PROGRESS INDICATOR (ไม่ทับซ้อนกับ Fever) */}
            <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-purple-400/35 bg-[#100624]/92 p-2.5 text-center text-[11px] font-bold">
              {[
                { step: 1, label: 'ขั้นตอน 1 · สุ่ม/เลือกมินิเกม', active: zone.phase === 'lobby', done: zone.phase !== 'lobby' },
                { step: 2, label: 'ขั้นตอน 2 · เล่นมินิเกม (1 ครั้ง)', active: zone.phase === 'playing', done: zone.phase === 'result' },
                { step: 3, label: 'ขั้นตอน 3 · รับแต้มและกลับสู่ตู้', active: zone.phase === 'result', done: false },
              ].map((s) => (
                <div
                  key={s.step}
                  className={`rounded-xl border px-2 py-2 transition-colors ${
                    s.active
                      ? 'border-amber-300 bg-amber-400/18 text-amber-200'
                      : s.done
                        ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-200'
                        : 'border-white/10 bg-black/35 text-zinc-400'
                  }`}
                >
                  {s.label}
                </div>
              ))}
            </div>

            {/* ===================== PHASE 1: 6-CARD NEON ARCADE HUB ===================== */}
            {zone.phase === 'lobby' && (
              <section
                className="rounded-2xl border-2 border-purple-500/70 bg-[#100624]/95 p-4 sm:p-6"
                style={{
                  boxShadow: '0 8px 0 #060212, 0 0 32px rgba(168, 85, 247, 0.22)',
                }}
              >
                {/* Automatic 1-of-6 Random Mini-Game Roller Button */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/45 bg-gradient-to-r from-amber-500/15 via-pink-500/12 to-purple-500/15 px-3.5 py-3">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-200 sm:text-sm">
                      สุ่มมินิเกม 1 ใน 6 อัตโนมัติ หรือกดเลือกเกมด้านล่างได้เลย
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      ระบบจะดำเนินการทีละขั้นตอนจนจบแล้วค่อยกลับไปยิงลูกเหล็กต่อ ไม่ทับซ้อนกับโหมดฟีเวอร์
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={rollingRandom}
                    onClick={handleRandomRollMiniGame}
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer touch-manipulation items-center gap-2 rounded-full border-2 border-amber-100 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 text-xs font-black text-zinc-950 shadow-[0_4px_0_#92400e] transition-transform hover:brightness-110 active:scale-95 disabled:opacity-70 sm:text-sm"
                  >
                    <Dices className={`h-4 w-4 ${rollingRandom ? 'animate-spin' : ''}`} />
                    <span>{rollingRandom ? 'กำลังสุ่มมินิเกม...' : 'สุ่มมินิเกมทันที'}</span>
                  </button>
                </div>

                {/* 3x2 Desktop / 2-col Tablet / 1-col Mobile Neon Card Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {FREE_GAMES_CATALOG.map((game, idx) => {
                    const isRolledHighlight = highlightedIdx === idx;
                    return (
                    <article
                      key={game.id}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#230c47] via-[#13082e] to-[#0b0720] p-3.5 transition-all duration-150 hover:-translate-y-1.5 ${
                        isRolledHighlight ? 'scale-[1.03] ring-4 ring-amber-300' : ''
                      }`}
                      style={{
                        borderColor: isRolledHighlight ? '#fde047' : game.accentColor,
                        boxShadow: isRolledHighlight
                          ? '0 0 32px rgba(250, 204, 21, 0.75)'
                          : `0 7px 0 #060214, 0 0 22px ${game.accentColor}38`,
                      }}
                    >
                      {/* Top-Left Pink Angled Badge (มินิเกมที่ 1..6) */}
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center rounded-lg border border-pink-200/80 bg-gradient-to-r from-[#ff2e93] to-[#db2777] px-2.5 py-0.5 text-[11px] font-black text-white shadow-[0_0_12px_rgba(236,72,153,0.6)]"
                        >
                          มินิเกมที่ {idx + 1}
                        </span>
                        <span
                          className="font-mono-num text-base font-black tracking-tight text-yellow-300"
                          style={{
                            textShadow: '0 2px 8px rgba(251,191,36,0.55)',
                          }}
                        >
                          สูงสุด +{game.maxReward.toLocaleString()}
                        </span>
                      </div>

                      {/* Bespoke 2.5D Per-Game Visual Artwork */}
                      <MiniGameCardArt gameId={game.id} />

                      {/* Bold Neon Thai Title & Concise Rule */}
                      <div className="mt-3 text-center">
                        <h3
                          className="font-plaque text-lg font-normal leading-snug text-yellow-300 sm:text-xl"
                          style={{
                            textShadow: `0 2px 10px ${game.accentColor}80`,
                          }}
                        >
                          {game.thaiName}
                        </h3>
                        <p className="mt-1.5 min-h-[38px] text-xs leading-relaxed text-zinc-200">
                          {game.shortRule}
                        </p>
                      </div>

                      {/* Glossy 3D Gold-Bordered Hot-Pink CTA Button (เข้าเล่นเลย ▶) */}
                      <button
                        type="button"
                        onClick={() => handleSelectGame(game.id)}
                        className="mt-3.5 flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-amber-200 bg-gradient-to-b from-[#ff3b9a] via-[#e11d74] to-[#9d174d] px-4 py-2 text-sm font-black tracking-wide text-white shadow-[0_4px_0_#500724,0_0_18px_rgba(236,72,153,0.48)] transition-all hover:brightness-110 active:translate-y-0.5 active:scale-95"
                      >
                        <span>เข้าเล่นเลย</span>
                        <Play className="h-3.5 w-3.5 fill-current text-amber-200" />
                      </button>
                    </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ===================== PHASE 2: ACTIVE PLAYABLE MINI-GAME STAGE ===================== */}
            {zone.phase === 'playing' && activeGameDef && (
              <section
                className="rounded-2xl border-2 bg-[#120826] p-4 sm:p-6"
                style={{
                  borderColor: activeGameDef.accentColor,
                  boxShadow: `0 8px 0 #070312, 0 0 30px ${activeGameDef.accentColor}33`,
                }}
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2d1659] pb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 bg-[#090d22]"
                      style={{
                        borderColor: activeGameDef.accentColor,
                        color: activeGameDef.accentColor,
                      }}
                    >
                      {renderGameIcon(activeGameDef.id, 'h-5 w-5')}
                    </div>
                    <div>
                      <div
                        className="text-[11px] font-extrabold tracking-wide"
                        style={{ color: activeGameDef.accentColor }}
                      >
                        {activeGameDef.code} · สูงสุด +{activeGameDef.maxReward.toLocaleString()} แต้ม
                      </div>
                      <h2 className="font-display text-xl font-black text-white">
                        {activeGameDef.thaiName}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={zone.submitting}
                    onClick={handleReturnToLobby}
                    className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border-2 border-cyan-400 bg-[#090d22] px-3.5 py-2 text-xs font-extrabold text-cyan-100 shadow-[0_3px_0_#050714] transition-all hover:text-white active:scale-95 disabled:opacity-50"
                  >
                    <LayoutGrid className="h-4 w-4 text-cyan-300" />
                    เปลี่ยนมินิเกม
                  </button>
                </div>

                <div className="rounded-2xl border-2 border-[#2c1c5c] bg-[#08051a] p-4 sm:p-6">
                  {renderActiveMiniGame()}
                </div>
              </section>
            )}

            {/* ===================== PHASE 3: FULL-SCREEN REWARD RESULT STAGE ===================== */}
            {zone.phase === 'result' && zone.latestOutcome && (
              <section
                className="relative overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#210b42] via-[#120729] to-[#0a041a] p-5 sm:p-8"
                style={{
                  borderColor: getTierMeta(zone.latestOutcome.tier, zone.latestOutcome.points)
                    .borderColor,
                  boxShadow: `0 8px 0 #070312, 0 0 38px ${
                    getTierMeta(zone.latestOutcome.tier, zone.latestOutcome.points).borderColor
                  }40`,
                }}
              >
                {(() => {
                  const outcome = zone.latestOutcome;
                  const meta = getTierMeta(outcome.tier, outcome.points);
                  const beforePts =
                    zone.scoreBeforeRound !== null
                      ? zone.scoreBeforeRound
                      : Math.max(0, profile.totalPoints - outcome.points);
                  const afterPts =
                    zone.scoreAfterRound !== null ? zone.scoreAfterRound : profile.totalPoints;

                  return (
                    <div className="relative z-10 mx-auto max-w-2xl text-center">
                      {/* Celebratory Headline Badge */}
                      <div
                        className="mx-auto inline-flex items-center gap-2 rounded-full border-2 border-white px-5 py-1.5 text-sm font-black uppercase tracking-widest shadow-[0_4px_0_#070312]"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                        }}
                      >
                        <Trophy className="h-4 w-4" />
                        {meta.headline}
                      </div>

                      <h2 className="font-display mt-4 text-2xl font-black text-white sm:text-3xl">
                        {outcome.gameTitle}
                      </h2>
                      <p className="mt-1 text-sm font-bold text-pink-200">{meta.title}</p>

                      {/* Giant Reward Showcase Box */}
                      <div
                        className="mx-auto mt-5 rounded-2xl border-2 bg-[#08051a] px-5 py-6 shadow-[inset_0_2px_0_rgba(255,255,255,0.08),0_6px_0_#050714]"
                        style={{ borderColor: meta.borderColor }}
                      >
                        <div className="text-xs font-extrabold uppercase tracking-wider text-amber-200">
                          คุณได้รับ
                        </div>
                        <div
                          className="font-digital mt-1 text-4xl font-black tracking-tight sm:text-6xl"
                          style={{
                            color: meta.scoreColor,
                            textShadow: `0 0 24px ${meta.borderColor}88`,
                          }}
                        >
                          +{outcome.points.toLocaleString()} POINTS
                        </div>

                        <div className="mt-2.5 text-sm font-extrabold text-white">
                          {outcome.summary}
                        </div>
                        <div className="mt-1 text-xs text-zinc-300">{outcome.detail}</div>

                        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-200">
                          <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                          คะแนนถูกเพิ่มเข้าสู่กระเป๋าคะแนนของคุณแล้ว
                        </div>

                        {/* Score Before Play -> Score After Play Wallet Comparison */}
                        <div className="mt-5 grid grid-cols-1 items-center gap-2 rounded-xl border border-purple-500/35 bg-[#120929] p-3.5 sm:grid-cols-3">
                          <div className="text-center">
                            <div className="text-[11px] font-semibold text-zinc-400">
                              คะแนนก่อนเล่น
                            </div>
                            <div className="font-mono-num mt-0.5 text-lg font-black text-zinc-200">
                              {beforePts.toLocaleString()}
                            </div>
                          </div>

                          <div className="flex items-center justify-center gap-1.5 text-xs font-black text-amber-300">
                            <ArrowRight className="h-4 w-4" />
                            <span>+{outcome.points.toLocaleString()}</span>
                            <ArrowRight className="h-4 w-4" />
                          </div>

                          <div className="text-center">
                            <div className="text-[11px] font-semibold text-amber-200">
                              คะแนนหลังเล่น (ปัจจุบัน)
                            </div>
                            <div className="font-mono-num mt-0.5 text-xl font-black text-amber-300">
                              {afterPts.toLocaleString()}
                            </div>
                          </div>
                        </div>

                        {singlePlayMode && (
                          <div className="mt-3 text-xs font-bold text-cyan-300">
                            ใช้สิทธิ์โหมดฟีเวอร์ครบ 1 ครั้งแล้ว · เกจจะเริ่มนับใหม่ที่ 1% เมื่อกลับสู่ตู้
                          </div>
                        )}
                      </div>

                      {/* Primary Result Actions: PLAY AGAIN + Switch Game + Return to Pachinko Board */}
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        {!singlePlayMode && (
                          <>
                            <button
                              type="button"
                              disabled={zone.submitting}
                              onClick={handlePlayAgain}
                              className="inline-flex min-h-[50px] cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-cyan-100 bg-gradient-to-b from-cyan-300 to-sky-500 px-6 py-3 text-sm font-black text-zinc-950 shadow-[0_5px_0_#155e75] transition-transform hover:brightness-110 active:translate-y-0.5 disabled:opacity-50"
                            >
                              <RotateCcw className="h-4 w-4" />
                              PLAY AGAIN · เล่นอีกครั้ง
                            </button>

                            <button
                              type="button"
                              disabled={zone.submitting}
                              onClick={handleReturnToLobby}
                              className="inline-flex min-h-[50px] cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-purple-400 bg-[#24124a] px-5 py-3 text-sm font-extrabold text-white shadow-[0_5px_0_#0d061f] transition-transform hover:bg-[#311863] active:translate-y-0.5 disabled:opacity-50"
                            >
                              <LayoutGrid className="h-4 w-4 text-purple-300" />
                              เลือกมินิเกมอื่น
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.ensureContext();
                            soundEngine.playUiClick();
                            onContinueToBoard();
                          }}
                          className="inline-flex min-h-[52px] cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-amber-100 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 px-7 py-3 text-sm font-black text-zinc-950 shadow-[0_5px_0_#92400e,0_0_24px_rgba(251,191,36,0.45)] transition-transform hover:brightness-105 active:translate-y-0.5"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          กลับไปยิงลูกเหล็กต่อ
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

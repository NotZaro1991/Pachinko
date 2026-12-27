import { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Compass,
  Crown,
  Dices,
  Fish,
  Flame,
  Gift,
  History,
  LayoutGrid,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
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
import type { GoddessCharacter, PlayerProfile } from '../types/game';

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
  onContinueToBoard: () => void;
  onBackToMenu: () => void;
}

function renderGameIcon(id: FreeGameId, className = 'h-6 w-6') {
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

function getTierMeta(tier: FreeGameTier): {
  title: string;
  subtitle: string;
  tierThai: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  scoreColor: string;
} {
  switch (tier) {
    case 'jackpot':
      return {
        title: 'แจ็กพอตโหมดฟีเวอร์!',
        subtitle: 'รางวัลใหญ่ระดับตำนานแห่งโหมดฟีเวอร์!',
        tierThai: 'แจ็กพอต',
        borderColor: '#fbbf24',
        badgeBg: '#fbbf24',
        badgeText: '#140a24',
        scoreColor: '#fde047',
      };
    case 'great':
      return {
        title: 'รางวัลใหญ่โหมดฟีเวอร์!',
        subtitle: 'ทำผลงานในโหมดฟีเวอร์ได้ยอดเยี่ยมมาก!',
        tierThai: 'ยอดเยี่ยม',
        borderColor: '#22d3ee',
        badgeBg: '#22d3ee',
        badgeText: '#081226',
        scoreColor: '#67e8f9',
      };
    case 'good':
      return {
        title: 'โบนัสโหมดฟีเวอร์!',
        subtitle: 'รับแต้มโบนัสโหมดฟีเวอร์สำเร็จ!',
        tierThai: 'โบนัสดี',
        borderColor: '#ec4899',
        badgeBg: '#ec4899',
        badgeText: '#ffffff',
        scoreColor: '#f9a8d4',
      };
    default:
      return {
        title: 'โชคดีโหมดฟีเวอร์',
        subtitle: 'สะสมแต้มพิเศษโหมดฟีเวอร์เรียบร้อย!',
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
  onContinueToBoard,
  onBackToMenu,
}: FeverStageScreenProps) {
  const zone = useFreeGameZone({
    initialHistory,
    scoreInterface,
    welcomeMessage:
      'เกจฟีเวอร์เต็ม 100% แล้วค่ะ! ลูกเหล็กบนกระดานถูกหยุดไว้ชั่วคราว เลือกเล่นมินิเกมที่ชอบได้ 1 ครั้ง จากนั้นกลับไปยิงต่อพร้อมรีเซ็ตเกจเป็น 1% ค่ะ',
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

  // Sync persisted history when cloud/guest records arrive asynchronously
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

  const hostessPortrait = celebrationPose
    ? character.poseImages?.dramatic_spotlight ||
      character.poseImages?.secret_fever_halo ||
      character.imagePath
    : isFeverTriggered
      ? character.poseImages?.secret_fever_halo || character.imagePath
      : character.imagePath;

  const handleSelectGame = (gameId: FreeGameId) => {
    soundEngine.ensureContext();
    soundEngine.playUiClick();
    zone.selectGame(gameId);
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

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 pb-[calc(3.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] sm:px-6 lg:px-8">
      {/* ================================================================
          SOLID 2.5D FEVER MODE TOP ARCADE HEADER BANNER
         ================================================================ */}
      <header
        className="mb-5 rounded-2xl border-2 px-4 py-4 sm:px-6"
        style={{
          backgroundColor: '#120826',
          borderColor: isFeverTriggered ? '#f472b6' : '#a855f7',
          boxShadow: isFeverTriggered
            ? '0 8px 0 #070312, 0 12px 32px rgba(9, 13, 34, 0.9), 0 0 28px rgba(244, 114, 182, 0.28)'
            : '0 8px 0 #070312, 0 12px 32px rgba(9, 13, 34, 0.85), 0 0 22px rgba(168, 85, 247, 0.22)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2"
              style={{
                backgroundColor: '#250c3d',
                borderColor: '#f472b6',
                boxShadow: '0 4px 0 #090d22, 0 0 16px rgba(244, 114, 182, 0.38)',
              }}
            >
              <Flame className="h-6 w-6 text-pink-300" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wide text-pink-300">
                เกจฟีเวอร์ครบ 100% · หยุดลูกเหล็กชั่วคราว · เล่นได้ 1 ครั้งต่อ 1 รอบฟีเวอร์
              </div>
              <h1 className="font-display text-xl font-black tracking-wide text-white sm:text-2xl">
                โหมดฟีเวอร์พิเศษ · เลือกมินิเกมโบนัส 1 เกม
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Total Accumulated Points (Digital LED Counter) */}
            <DigitalLedReadout
              value={profile.totalPoints}
              label="คะแนนสะสมทั้งหมด"
              color="gold"
              size="md"
              minDigits={7}
              className="min-w-[195px]"
            />

            {/* Primary CTA only enabled after playing 1 game in singlePlayMode */}
            {(!singlePlayMode || zone.phase === 'result') && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.ensureContext();
                  soundEngine.playUiClick();
                  onContinueToBoard();
                }}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 px-5 py-2.5 text-xs font-black text-zinc-950 transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:text-sm whitespace-nowrap shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${character.primaryColor}, #fde047)`,
                  borderColor: '#fef08a',
                  boxShadow: '0 4px 0 #92400e, 0 0 18px rgba(251, 191, 36, 0.35)',
                }}
              >
                <Play className="h-4 w-4 fill-current" />
                กลับสู่กระดานปาจิงโกะ (เริ่มเกจใหม่ 1%)
              </button>
            )}
          </div>
        </div>

        {/* Active Fever Bonus Status Strip (always clear, highlighted when Fever is triggered) */}
        <div
          className="mt-4 grid grid-cols-2 gap-3 rounded-xl border p-3 sm:grid-cols-4"
          style={{
            backgroundColor: '#090d22',
            borderColor: isFeverTriggered ? '#ec4899' : '#312e81',
          }}
        >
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
      </header>

      {/* ================================================================
          MAIN RESPONSIVE 2-COLUMN FEVER ARCADE FLOOR
          LEFT: Fever Goddess Hostess + Mini-Game Play History
          RIGHT: 6-Mini-Game Lobby / Active Playable Mini-Game / Result Stage
         ================================================================ */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* ================= LEFT SIDEBAR: FEVER HOSTESS & HISTORY ================= */}
        <aside className="order-2 flex flex-col gap-5 lg:order-1 lg:col-span-4 xl:col-span-3">
          {/* Solid 2.5D Fever Goddess Hostess Card */}
          <section
            className="overflow-hidden rounded-2xl border-2 p-4"
            style={{
              backgroundColor: '#120826',
              borderColor: isFeverTriggered ? '#f472b6' : '#a855f7',
              boxShadow: '0 7px 0 #070312, 0 0 20px rgba(244, 114, 182, 0.2)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-pink-200">
                <Crown className="h-4 w-4 text-amber-300" />
                เทพธิดาผู้ช่วยโหมดฟีเวอร์
              </div>
              <span className="text-[11px] font-bold text-amber-300">{character.name}</span>
            </div>

            {/* Hostess Portrait Frame */}
            <div
              className="relative aspect-[4/4.6] w-full overflow-hidden rounded-xl border-2"
              style={{
                backgroundColor: '#090d22',
                borderColor: celebrationPose ? '#fbbf24' : '#f472b6',
                boxShadow: celebrationPose
                  ? '0 0 18px rgba(251, 191, 36, 0.35)'
                  : '0 0 14px rgba(244, 114, 182, 0.22)',
              }}
            >
              <img
                src={hostessPortrait}
                alt={`${character.name} — เทพธิดาประจำโหมดฟีเวอร์`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top transition-all duration-300"
              />
              <div
                className="absolute inset-x-0 bottom-0 border-t px-3 py-2"
                style={{
                  backgroundColor: '#0c061c',
                  borderColor: '#6b21a8',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display truncate text-sm font-extrabold text-white">
                    {character.name}
                  </div>
                  <div className="text-[11px] font-bold text-amber-300">
                    {celebrationPose
                      ? 'ยินดีด้วย!'
                      : isFeverTriggered
                        ? 'ฟีเวอร์ทำงาน!'
                        : 'ผู้ช่วยโหมดฟีเวอร์'}
                  </div>
                </div>
              </div>
            </div>

            {/* Solid Dialogue Speech Panel */}
            <div
              className="mt-3 rounded-xl border-2 p-3"
              style={{
                backgroundColor: '#090d22',
                borderColor: '#ec4899',
              }}
            >
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-pink-300">
                ข้อความจาก {character.name}
              </div>
              <p className="min-h-[48px] text-xs leading-relaxed text-zinc-100">
                “{zone.assistantMessage}”
              </p>
            </div>

            {/* Session Fever Mini-Game Summary */}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div
                className="rounded-xl border p-2.5 text-center"
                style={{ backgroundColor: '#190c33', borderColor: '#6b21a8' }}
              >
                <div className="text-[10px] font-semibold text-purple-200">แต้มมินิเกมรอบนี้</div>
                <div className="font-mono-num mt-0.5 text-base font-black text-amber-300">
                  +{zone.sessionPointsEarned.toLocaleString()}
                </div>
              </div>
              <div
                className="rounded-xl border p-2.5 text-center"
                style={{ backgroundColor: '#0d1533', borderColor: '#1d4ed8' }}
              >
                <div className="text-[10px] font-semibold text-sky-200">เล่นไปแล้ว</div>
                <div className="font-mono-num mt-0.5 text-base font-black text-cyan-300">
                  {zone.sessionRoundsPlayed} รอบ
                </div>
              </div>
            </div>
          </section>

          {/* Solid 2.5D Fever Mini-Game Play History Card */}
          <section
            className="rounded-2xl border-2 p-4"
            style={{
              backgroundColor: '#090d22',
              borderColor: '#1d4ed8',
              boxShadow: '0 7px 0 #050712',
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <History className="h-4 w-4 text-cyan-300" />
                ประวัติมินิเกมโหมดฟีเวอร์
              </h2>
              <span className="font-mono-num text-[11px] font-bold text-cyan-300">
                {zone.history.length} รายการ
              </span>
            </div>

            {historyLoading ? (
              <div
                className="rounded-xl border p-4 text-center text-xs text-zinc-300"
                style={{ backgroundColor: '#120826', borderColor: '#312e81' }}
              >
                กำลังโหลดประวัติการเล่น...
              </div>
            ) : zone.history.length === 0 ? (
              <div
                className="rounded-xl border p-4 text-center text-xs leading-relaxed text-zinc-300"
                style={{ backgroundColor: '#120826', borderColor: '#312e81' }}
              >
                ยังไม่มีประวัติการเล่นมินิเกม เลือกเล่นเกมด้านขวาเพื่อเริ่มสะสมแต้มโหมดฟีเวอร์ได้เลย!
              </div>
            ) : (
              <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                {zone.history.slice(0, 12).map((item) => {
                  const tierInfo = getTierMeta(item.tier);
                  return (
                    <div
                      key={item.roundId}
                      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                      style={{
                        backgroundColor: '#140b2c',
                        borderColor: '#3b2170',
                      }}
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
                className="mt-3 flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-bold text-zinc-200 transition-colors hover:text-white"
                style={{ backgroundColor: '#120826', borderColor: '#4c1d95' }}
              >
                กลับหน้าหลักเกม
              </button>
            )}
          </section>
        </aside>

        {/* ================= RIGHT MAIN STAGE: LOBBY / GAME / RESULT ================= */}
        <main className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9">
          {/* Error Banner (dismissible, solid opaque) */}
          {zone.errorMessage && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-xs font-semibold text-rose-100"
              style={{
                backgroundColor: '#3b0a1c',
                borderColor: '#f43f5e',
              }}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>{zone.errorMessage}</span>
              </div>
              <button
                type="button"
                aria-label="ปิดการแจ้งเตือน"
                onClick={zone.clearError}
                className="flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-rose-400 text-rose-200 hover:bg-rose-900 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ===================== PHASE 1: 6-MINI-GAME FEVER LOBBY ===================== */}
          {zone.phase === 'lobby' && (
            <section
              className="rounded-2xl border-2 p-4 sm:p-6"
              style={{
                backgroundColor: '#120826',
                borderColor: '#7e22ce',
                boxShadow: '0 8px 0 #070312, 0 0 26px rgba(126, 34, 206, 0.22)',
              }}
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2d1659] pb-4">
                <div>
                  <div className="text-xs font-bold tracking-wide text-pink-300">
                    สิทธิ์โหมดฟีเวอร์ 100% · เล่นมินิเกมโบนัสได้ 1 ครั้งต่อรอบฟีเวอร์
                  </div>
                  <h2 className="font-display mt-1 text-xl font-black text-white sm:text-2xl">
                    เลือกมินิเกมที่ต้องการเล่น (6 รูปแบบ)
                  </h2>
                </div>
                <div
                  className="rounded-xl border px-3.5 py-2 text-xs font-bold text-amber-200"
                  style={{ backgroundColor: '#090d22', borderColor: '#f59e0b' }}
                >
                  เล่นจบแล้วรับแต้มและกลับไปยิงลูกเหล็กต่อทันที
                </div>
              </div>

              {/* 6-Card Solid 2.5D Arcade Selector Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {FREE_GAMES_CATALOG.map((game, idx) => (
                  <article
                    key={game.id}
                    className="group flex flex-col justify-between rounded-2xl border-2 p-4 transition-transform duration-200 hover:-translate-y-1"
                    style={{
                      backgroundColor: '#0b1029',
                      borderColor: game.accentColor,
                      boxShadow: `0 6px 0 #050714, 0 0 18px ${game.accentColor}26`,
                    }}
                  >
                    <div>
                      {/* Game Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 text-white"
                          style={{
                            backgroundColor: '#181038',
                            borderColor: game.accentColor,
                            color: game.accentColor,
                            boxShadow: '0 4px 0 #070312',
                          }}
                        >
                          {renderGameIcon(game.id, 'h-6 w-6')}
                        </div>
                        <div className="text-right">
                          <div className="font-mono-num text-[10px] font-bold text-zinc-400">
                            มินิเกมที่ {idx + 1}
                          </div>
                          <div
                            className="font-mono-num mt-0.5 rounded-md px-2 py-0.5 text-[11px] font-black"
                            style={{
                              backgroundColor: '#1f123d',
                              color: '#fde047',
                              border: '1px solid #f59e0b',
                            }}
                          >
                            สูงสุด +{game.maxReward.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Titles & Rule */}
                      <div className="mt-4">
                        <h3 className="font-display text-lg font-black text-white">
                          {game.thaiName}
                        </h3>
                        <p className="mt-2 min-h-[40px] text-xs leading-relaxed text-zinc-300">
                          {game.shortRule}
                        </p>
                      </div>
                    </div>

                    {/* Solid 2.5D Play Button */}
                    <button
                      type="button"
                      onClick={() => handleSelectGame(game.id)}
                      className="mt-4 flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-black text-zinc-950 transition-transform active:translate-y-0.5 active:scale-95"
                      style={{
                        background: `linear-gradient(180deg, ${game.accentColor} 0%, ${game.secondaryColor} 100%)`,
                        borderColor: '#ffffff',
                        boxShadow: '0 4px 0 #070312',
                      }}
                    >
                      เข้าเล่นเลย
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* ===================== PHASE 2: ACTIVE MINI-GAME STAGE ===================== */}
          {zone.phase === 'playing' && activeGameDef && (
            <section
              className="rounded-2xl border-2 p-4 sm:p-6"
              style={{
                backgroundColor: '#120826',
                borderColor: activeGameDef.accentColor,
                boxShadow: `0 8px 0 #070312, 0 0 28px ${activeGameDef.accentColor}2b`,
              }}
            >
              {/* Stage Header Bar */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2d1659] pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2"
                    style={{
                      backgroundColor: '#090d22',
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
                      โหมดฟีเวอร์ · สิทธิ์เล่นพิเศษ 1 ครั้ง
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
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold text-cyan-100 transition-all hover:text-white active:scale-95 disabled:opacity-50"
                  style={{
                    backgroundColor: '#090d22',
                    borderColor: '#38bdf8',
                    boxShadow: '0 3px 0 #050714',
                  }}
                >
                  <LayoutGrid className="h-4 w-4 text-cyan-300" />
                  เปลี่ยนมินิเกม
                </button>
              </div>

              {/* Active Playable Mini-Game Container */}
              <div
                className="rounded-2xl border-2 p-4 sm:p-6"
                style={{
                  backgroundColor: '#090d22',
                  borderColor: '#2c1c5c',
                }}
              >
                {renderActiveMiniGame()}
              </div>
            </section>
          )}

          {/* ===================== PHASE 3: INSTANT RESULT & ACTION CARD ===================== */}
          {zone.phase === 'result' && zone.latestOutcome && (
            <section
              className="rounded-2xl border-2 p-5 sm:p-8"
              style={{
                backgroundColor: '#120826',
                borderColor: getTierMeta(zone.latestOutcome.tier).borderColor,
                boxShadow: `0 8px 0 #070312, 0 0 32px ${getTierMeta(zone.latestOutcome.tier).borderColor}35`,
              }}
            >
              {(() => {
                const meta = getTierMeta(zone.latestOutcome.tier);
                return (
                  <div className="mx-auto max-w-2xl text-center">
                    <div
                      className="mx-auto inline-flex items-center gap-2 rounded-xl border-2 px-4 py-1.5 text-xs font-black uppercase tracking-widest"
                      style={{
                        backgroundColor: meta.badgeBg,
                        color: meta.badgeText,
                        borderColor: '#ffffff',
                        boxShadow: '0 4px 0 #070312',
                      }}
                    >
                      <Trophy className="h-4 w-4" />
                      {meta.title}
                    </div>

                    <h2 className="font-display mt-4 text-2xl font-black text-white sm:text-3xl">
                      {zone.latestOutcome.gameTitle}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-purple-200">{meta.subtitle}</p>

                    {/* Big Solid 2.5D Score Showcase */}
                    <div
                      className="mx-auto mt-6 rounded-2xl border-2 px-6 py-6"
                      style={{
                        backgroundColor: '#090d22',
                        borderColor: meta.borderColor,
                        boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.08), 0 6px 0 #050714',
                      }}
                    >
                      <div className="mx-auto max-w-md">
                        <DigitalLedReadout
                          value={zone.latestOutcome.points}
                          label="คะแนนโบนัสโหมดฟีเวอร์ที่ได้รับทันที"
                          sublabel="แต้ม"
                          color={
                            zone.latestOutcome.tier === 'jackpot'
                              ? 'gold'
                              : zone.latestOutcome.tier === 'great'
                                ? 'cyan'
                                : 'pink'
                          }
                          size="xl"
                          minDigits={5}
                          align="center"
                        />
                      </div>
                      <div className="mt-4 text-sm font-bold text-white">
                        {zone.latestOutcome.summary}
                      </div>
                      <div className="mt-1 text-xs text-zinc-300">{zone.latestOutcome.detail}</div>

                      <div
                        className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t pt-4 text-xs"
                        style={{ borderColor: '#251a4d' }}
                      >
                        <div className="text-zinc-300">
                          คะแนนสะสมปัจจุบัน:{' '}
                          <strong className="font-digital text-base font-black text-amber-300">
                            {profile.totalPoints.toLocaleString()}
                          </strong>
                        </div>
                        <div className="font-bold text-cyan-300">
                          ใช้สิทธิ์โหมดฟีเวอร์ครบ 1 ครั้งแล้ว · เกจจะเริ่มนับใหม่ที่ 1%
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons: Strictly 1 play per Fever in singlePlayMode */}
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      {!singlePlayMode && (
                        <>
                          <button
                            type="button"
                            disabled={zone.submitting}
                            onClick={handlePlayAgain}
                            className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-6 py-3 text-sm font-black text-zinc-950 transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 whitespace-nowrap"
                            style={{
                              background: 'linear-gradient(180deg, #67e8f9 0%, #22d3ee 100%)',
                              borderColor: '#ecfeff',
                              boxShadow: '0 5px 0 #155e75',
                            }}
                          >
                            <RotateCcw className="h-4 w-4" />
                            เล่นอีกครั้ง
                          </button>

                          <button
                            type="button"
                            disabled={zone.submitting}
                            onClick={handleReturnToLobby}
                            className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 text-sm font-extrabold text-white transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 whitespace-nowrap"
                            style={{
                              backgroundColor: '#24124a',
                              borderColor: '#a855f7',
                              boxShadow: '0 5px 0 #0d061f',
                            }}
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
                        className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-7 py-3 text-sm font-black text-zinc-950 transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap"
                        style={{
                          background: 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
                          borderColor: '#fef9c3',
                          boxShadow: '0 5px 0 #92400e, 0 0 24px rgba(251, 191, 36, 0.35)',
                        }}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        รับรางวัลและกลับไปยิงลูกเหล็กต่อ (นับเกจใหม่ที่ 1%)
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
  );
}

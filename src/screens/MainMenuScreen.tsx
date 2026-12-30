import { useState } from 'react';
import {
  Lock,
  Megaphone,
  Palette,
  Pause,
  Play,
  Shield,
  SlidersHorizontal,
  Trophy,
  User,
} from 'lucide-react';
import { DigitalLedReadout } from '../components/DigitalScoreBoard';
import {
  NEON_PALETTES,
  type NeonPaletteDef,
  type NeonPaletteId,
} from '../data/cabinetCustomization';
import { FIVE_GODDESSES, isCharacterEffectivelyUnlocked } from '../data/characters';
import { WORLD_METADATA, WORLD_ORDER } from '../game/EnvironmentRenderer';
import type {
  CharacterId,
  EnvironmentWorldId,
  GameConfig,
  PlayerProfile,
  ScreenId,
} from '../types/game';

const NEON_ANNOUNCEMENTS: string[] = [
  '🌸 ยินดีต้อนรับสู่ ห้าเทพธิดา ปาจิงโกะ ดินแดนแห่งเทพธิดาทั้งห้า ที่ซึ่งทุกการหมุนเต็มไปด้วยมนต์เสน่ห์แห่งญี่ปุ่น!',
  '👑 พบกับ 5 เทพธิดาผู้พิทักษ์โชคชะตา ซากุระ มิซึกิ ฮิโนะ สึกิโยะ และคินกะ พร้อมเปิดตำนานบทใหม่ไปกับคุณ!',
  '🎰 สัมผัสประสบการณ์ปาจิงโกะแบบญี่ปุ่น ควบคุมการยิงลูกเหล็กด้วยตัวเอง เพลิดเพลินกับแสง สี เสียง และเอฟเฟกต์สุดตระการตา!',
  '✨ สะสมคะแนนจากการเล่น ปลดล็อกความสำเร็จ และค้นพบความลับที่ซ่อนอยู่ในวิหารเทพธิดาทั้งห้า!',
  '🔥 ฮิโนะ เทพธิดาแห่งเปลวเพลิง กำลังรอให้คุณปลุกพลังแห่งไฟ เตรียมพบกับแอนิเมชันสุดอลังการ!',
  '🌙 เมื่อแสงจันทร์ปรากฏ สึกิโยะจะเปิดประตูสู่ดินแดนลึกลับ พบกับฉากพิเศษที่รอให้คุณค้นพบ!',
  '💎 สะสมการ์ดตัวละคร ปลดล็อกชุดแฟชั่น และรวบรวมคอลเลกชันเทพธิดาให้ครบทั้งห้า!',
  '🏆 พิชิตภารกิจประจำวัน เพิ่มคะแนนสะสม และก้าวขึ้นสู่ตำแหน่งผู้พิชิตวิหารแห่งเทพธิดา!',
  '🐠 เพลิดเพลินกับฉากใต้น้ำ ปลาคาร์ปญี่ปุ่น ดอกซากุระ และเอฟเฟกต์แสงนีออนที่เคลื่อนไหวอย่างมีชีวิตชีวา!',
  '🎊 การผจญภัยครั้งใหม่เริ่มต้นแล้ว! เข้าสู่วิหารแห่งโชคชะตา แล้วค้นพบเรื่องราวที่ซ่อนอยู่ของ FIVE GODDESSES!',
];

interface MainMenuScreenProps {
  profile: PlayerProfile;
  config: GameConfig;
  activeWorld: EnvironmentWorldId;
  activeNeonPalette: NeonPaletteDef;
  isAdmin: boolean;
  onNavigate: (screen: ScreenId) => void;
  onQuickSelectGoddess: (id: CharacterId) => void;
  onSelectWorld: (world: EnvironmentWorldId) => void;
  onSelectNeonPalette: (id: NeonPaletteId) => void;
  onOpenBackgroundSelector?: () => void;
  onStartPlay: () => void;
}

export function MainMenuScreen({
  profile,
  config,
  activeWorld,
  activeNeonPalette,
  isAdmin,
  onNavigate,
  onQuickSelectGoddess,
  onSelectWorld,
  onSelectNeonPalette,
  onOpenBackgroundSelector,
  onStartPlay,
}: MainMenuScreenProps) {
  const [tickerPaused, setTickerPaused] = useState(false);

  const activeGoddess =
    FIVE_GODDESSES.find((g) => g.id === profile.selectedCharacterId) || FIVE_GODDESSES[0];

  const welcomeLine =
    (activeGoddess.id === 'sakura' && config.characterDialogueOverrides.sakura) ||
    activeGoddess.dialogues.greeting;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8">
      {/* Neon Scrolling Announcement Ticker Bar */}
      <section
        aria-label="แถบประกาศข้อความนีออน"
        className="mb-5 flex items-center gap-2 overflow-hidden rounded-2xl border-2 bg-[#0c0519]/95 px-2.5 py-2 shadow-xl sm:gap-3 sm:px-3.5"
        style={{
          borderColor: `${activeNeonPalette.primary}88`,
          boxShadow: `0 6px 24px rgba(0,0,0,0.65), 0 0 18px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.28)')}`,
        }}
      >
        <div
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-black tracking-wide text-zinc-950 sm:text-xs"
          style={{
            borderColor: `${activeNeonPalette.secondary}cc`,
            background: `linear-gradient(135deg, ${activeNeonPalette.primary}, ${activeNeonPalette.secondary})`,
            boxShadow: `0 0 12px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.45)')}`,
          }}
        >
          <Megaphone className="h-3.5 w-3.5 shrink-0" />
          <span>ประกาศ</span>
        </div>

        <div
          className="relative min-w-0 flex-1 overflow-hidden"
          style={{
            maskImage:
              'linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%)',
          }}
        >
          <div
            className="animate-neon-ticker flex items-center"
            style={{
              animationPlayState: tickerPaused ? 'paused' : 'running',
            }}
          >
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex shrink-0 items-center gap-8 pr-8"
              >
                {NEON_ANNOUNCEMENTS.map((msg, idx) => (
                  <span
                    key={`${dupIdx}-${idx}`}
                    className="inline-flex items-center gap-8 whitespace-nowrap text-xs font-bold tracking-wide text-zinc-100 sm:text-sm"
                    style={{
                      textShadow: `0 0 10px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.52)')}`,
                    }}
                  >
                    <span>{msg}</span>
                    <span
                      aria-hidden="true"
                      className="text-xs font-black"
                      style={{ color: activeNeonPalette.secondary }}
                    >
                      ✦
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTickerPaused((p) => !p)}
          aria-label={tickerPaused ? 'เล่นแถบประกาศต่อ' : 'หยุดแถบประกาศชั่วคราว'}
          title={tickerPaused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
          className="flex h-9 w-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/8 text-zinc-100 transition-colors hover:bg-white/15 active:scale-95"
        >
          {tickerPaused ? (
            <Play className="h-3.5 w-3.5 fill-current text-cyan-300" />
          ) : (
            <Pause className="h-3.5 w-3.5 text-pink-300" />
          )}
        </button>
      </section>

      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Title, Active Goddess Greeting, Primary Launch CTA */}
        <div
          className="relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#0d0719]/88 p-6 backdrop-blur-md sm:p-8 lg:col-span-6"
          style={{
            borderColor: `${activeNeonPalette.primary}55`,
            boxShadow: `0 12px 40px rgba(0,0,0,0.6), 0 0 28px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.18)')}`,
          }}
        >
          <div
            aria-hidden="true"
            className="animate-neon-sheen pointer-events-none absolute inset-y-0 left-0 w-32"
            style={{
              background: `linear-gradient(90deg, transparent, ${activeNeonPalette.primary}26, rgba(255,255,255,0.18), transparent)`,
            }}
          />
          <div className="relative z-10">
            <div
              className="text-xs font-bold tracking-wider"
              style={{
                color: activeNeonPalette.primary,
                textShadow: `0 0 12px ${activeNeonPalette.glowRgba}`,
              }}
            >
              ปาจิงโกะญี่ปุ่นระดับพรีเมียม · ระบบคะแนนจำลองเพื่อความบันเทิงเท่านั้น
            </div>
            <h1
              className="font-plaque neon-text-flow mt-3 text-balance text-3xl font-normal leading-tight sm:text-5xl"
              style={{
                backgroundImage: activeNeonPalette.textGradient,
                filter: `drop-shadow(0 0 18px ${activeNeonPalette.glowRgba.replace(/0\.\d+\)/, '0.62)')})`,
              }}
            >
              ห้าเทพธิดา ปาจิงโกะ
            </h1>
            <div className="mt-4 max-w-xl space-y-2.5 text-sm leading-relaxed text-ink-body sm:text-base">
              <p>
                ในอดีตกาล ณ ดินแดนศักดิ์สิทธิ์แห่งญี่ปุ่น มีตำนานเล่าขานถึง{' '}
                <span className="font-bold text-color-sakura">เทพธิดาทั้งสิบ</span>{' '}
                ผู้ได้รับพลังจากดวงดาวเพื่อปกป้องสมดุลแห่งโชคลาภ ความมั่งคั่ง และโชคชะตาของมนุษย์
              </p>
              <p>
                เหล่าเทพธิดาได้สร้างวิหารศักดิ์สิทธิ์ขึ้น และซ่อนพลังแห่งโชคลาภไว้ภายใน{' '}
                <span className="font-semibold text-sky-200">ลูกเหล็กวิเศษนับพันลูก</span>{' '}
                ทุกลูกต่างมีพลังลึกลับที่รอวันถูกปลดปล่อย
              </p>
              <p className="font-semibold text-color-aurora">
                แต่พลังเหล่านั้นจะตื่นขึ้นได้ก็ต่อเมื่อมีผู้กล้าก้าวเข้าสู่วิหารแห่งปาจิงโกะ และพิสูจน์โชคชะตาของตนเอง!
              </p>
              <p className="italic font-medium text-color-gold">
                เมื่อแสงไฟเริ่มส่องสว่าง เสียงลูกเหล็กกระทบหมุดดังขึ้น วงล้อแห่งโชคชะตาก็เริ่มหมุน...
              </p>
            </div>

            {/* Active Goddess Quote */}
            <div className="mt-6 flex items-center gap-4 border-y border-white/10 py-4">
              <img
                src={activeGoddess.imagePath}
                alt={activeGoddess.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl border border-pink-400/35 object-cover object-top"
              />
              <div className="min-w-0">
                <div className="text-xs text-zinc-400">
                  เทพธิดาประจำตู้ ·{' '}
                  <span style={{ color: activeGoddess.primaryColor }} className="font-bold">
                    {activeGoddess.name} · {activeGoddess.title}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-zinc-100">“{welcomeLine}”</p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartPlay}
              className="inline-flex min-h-[52px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-7 py-3.5 text-base font-black text-zinc-950 shadow-lg transition-transform hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 whitespace-nowrap shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeGoddess.primaryColor}, ${activeGoddess.secondaryColor})`,
                boxShadow: `0 8px 26px ${activeGoddess.accentGlow.replace(/0\.\d+\)/, '0.45)')}`,
              }}
            >
              <Play className="h-4 w-4 fill-current" />
              เริ่มเล่นตู้ปาจิงโกะ
            </button>
          </div>
        </div>

        {/* Right: Interactive 10 Goddess Formation Showcase (2 rows × 5 columns) */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-pink-400/25 bg-[#0d0719]/88 p-3 backdrop-blur-md sm:grid-cols-5 lg:col-span-6">
          {FIVE_GODDESSES.map((g) => {
            const unlocked = isCharacterEffectivelyUnlocked(g.id, profile);
            const selected = profile.selectedCharacterId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() =>
                  unlocked ? onQuickSelectGoddess(g.id) : onNavigate('characters')
                }
                className={`group relative flex min-h-[155px] cursor-pointer flex-col justify-end overflow-hidden rounded-xl border text-left transition-all duration-200 sm:min-h-[176px] ${
                  selected
                    ? 'border-pink-400/90 shadow-lg'
                    : 'border-white/10 opacity-85 hover:opacity-100'
                }`}
                style={{
                  boxShadow: selected ? `0 0 24px ${g.accentGlow}` : undefined,
                }}
              >
                <img
                  src={g.imagePath}
                  alt={`${g.name} — ${g.title}`}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 ${
                    selected ? 'scale-105' : 'group-hover:scale-105'
                  } ${!unlocked ? 'grayscale-[60%] brightness-75' : ''}`}
                />
                <div className="relative z-10 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-2 pt-8">
                  {!unlocked && (
                    <Lock className="mb-0.5 h-3 w-3 text-amber-300" aria-label="ยังไม่ปลดล็อก" />
                  )}
                  <div className="font-display truncate text-xs font-bold text-white">
                    {g.name}
                  </div>
                  <div className="truncate text-[10px] text-pink-200/85">{g.element}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live 3D / 2.5D Animated Stage & Neon Lighting Color Selector */}
      <section className="mt-6 space-y-4 rounded-2xl border border-pink-400/25 bg-[#0d0719]/84 p-4 backdrop-blur-md">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <div className="text-xs font-semibold text-zinc-200">
              ฉากหลังมีชีวิต ·{' '}
              <span
                style={{
                  color: WORLD_METADATA[activeWorld].accentColor,
                  textShadow: `0 0 10px ${WORLD_METADATA[activeWorld].accentColor}99`,
                }}
              >
                {WORLD_METADATA[activeWorld].name}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-zinc-400">
              {WORLD_METADATA[activeWorld].subtitle}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-black/50 p-1.5">
            {WORLD_ORDER.map((wid) => {
              const meta = WORLD_METADATA[wid];
              const isSelected = activeWorld === wid;
              return (
                <button
                  key={wid}
                  type="button"
                  onClick={() => onSelectWorld(wid)}
                  className={`min-h-[44px] cursor-pointer touch-manipulation rounded-lg px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                    isSelected ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {meta.name}
                </button>
              );
            })}
            {onOpenBackgroundSelector && (
              <button
                type="button"
                onClick={onOpenBackgroundSelector}
                className="min-h-[44px] cursor-pointer touch-manipulation rounded-lg border border-sky-400/50 bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-sky-100 transition-all hover:bg-sky-500/30 active:scale-95 whitespace-nowrap shrink-0"
              >
                แกลเลอรีฉาก 3 มิติ · พรีวิว
              </button>
            )}
          </div>
        </div>

        {/* Live Neon Color & Lighting Theme Bar */}
        <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-3.5 md:flex-row md:items-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
            <Palette className="h-4 w-4 shrink-0" style={{ color: activeNeonPalette.primary }} />
            <span>
              โทนสีไฟนีออนทั้งตู้ ·{' '}
              <strong
                style={{
                  color: activeNeonPalette.primary,
                  textShadow: `0 0 12px ${activeNeonPalette.glowRgba}`,
                }}
              >
                {activeNeonPalette.name}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {NEON_PALETTES.map((pal) => {
              const isSelected = pal.id === activeNeonPalette.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => onSelectNeonPalette(pal.id)}
                  className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0"
                  style={{
                    borderColor: isSelected ? pal.primary : 'rgba(255,255,255,0.14)',
                    background: isSelected
                      ? `linear-gradient(135deg, ${pal.primary}38, ${pal.secondary}30)`
                      : 'rgba(255,255,255,0.04)',
                    color: isSelected ? '#ffffff' : '#d4d4d8',
                    boxShadow: isSelected
                      ? `0 0 16px ${pal.glowRgba.replace(/0\.\d+\)/, '0.45)')}`
                      : undefined,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${pal.primary}, ${pal.secondary})`,
                      boxShadow: `0 0 8px ${pal.primary}`,
                    }}
                  />
                  {pal.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Player Metrics Strip (Digital Total Score Panel) */}
      <section className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-pink-400/25 bg-[#0d0719]/86 p-5 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-black/35 px-4 py-3">
          <div className="text-xs text-zinc-400">ชื่อผู้เล่น</div>
          <div className="font-display mt-1 truncate text-lg font-bold text-white">
            {profile.displayName === 'Arcade Guest' ? 'ผู้เล่นทั่วไป' : profile.displayName}
          </div>
          <div className="mt-0.5 text-xs text-emerald-300/90">
            บันทึกอัตโนมัติในเครื่อง
          </div>
        </div>
        <DigitalLedReadout
          value={profile.totalPoints}
          label="คะแนนสะสมทั้งหมด"
          sublabel="แต้ม"
          color="gold"
          size="lg"
          minDigits={7}
        />
        <DigitalLedReadout
          value={profile.bestScore}
          label="สถิติสูงสุดต่อรอบ"
          sublabel="แต้ม"
          color="pink"
          size="lg"
          minDigits={6}
        />
        <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-black/35 px-4 py-3">
          <div className="text-xs text-zinc-400">ความคืบหน้าปลดล็อก</div>
          <div className="font-mono-num neon-glow-cyan mt-1 text-2xl font-bold text-sky-300">
            {FIVE_GODDESSES.filter((g) => isCharacterEffectivelyUnlocked(g.id, profile)).length}/
            {FIVE_GODDESSES.length} · {profile.unlockedCollectibles.length}/8
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-400">เทพธิดาและตราเกียรติยศ</div>
        </div>
      </section>

      {/* Direct Arcade Directory */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('ranking')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="font-display text-sm font-bold text-color-gold">ตารางอันดับโลก</div>
            <div className="mt-1 text-xs text-ink-soft">อันดับคะแนนที่ยืนยันจากเซิร์ฟเวอร์</div>
          </div>
          <Trophy className="h-5 w-5 text-amber-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="font-display text-sm font-bold text-color-ocean">โปรไฟล์ผู้เล่น</div>
            <div className="mt-1 text-xs text-ink-soft">ชื่อผู้เล่น สถิติ และประวัติการเล่น</div>
          </div>
          <User className="h-5 w-5 text-sky-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="font-display text-sm font-bold text-color-sakura">ตั้งค่าตู้ปาจิงโกะ</div>
            <div className="mt-1 text-xs text-ink-soft">เสียงเพลง เอฟเฟกต์ เสียงพากย์ และไฟหลากสี</div>
          </div>
          <SlidersHorizontal className="h-5 w-5 text-pink-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate(isAdmin ? 'admin' : 'gallery')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="font-display text-sm font-bold text-color-emerald">
              {isAdmin ? 'แผงควบคุมผู้ดูแลระบบ' : 'คลังภาพเทพธิดา 13 มุม'}
            </div>
            <div className="mt-1 text-xs text-ink-soft">
              {isAdmin ? 'จัดการคะแนนช่องรางวัล ไฟตู้ และผู้เล่น' : '13 ภาพอัปเดต · ประวัติ · กราฟ · 15 ความสำเร็จ'}
            </div>
          </div>
          <Shield className="h-5 w-5 text-emerald-300 shrink-0" />
        </button>
      </section>
    </div>
  );
}

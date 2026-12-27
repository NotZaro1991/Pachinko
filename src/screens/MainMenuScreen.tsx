import { BookHeart, Lock, Palette, Play, Shield, SlidersHorizontal, Trophy, User } from 'lucide-react';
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
  onStartPlay,
}: MainMenuScreenProps) {
  const activeGoddess =
    FIVE_GODDESSES.find((g) => g.id === profile.selectedCharacterId) || FIVE_GODDESSES[0];

  const welcomeLine =
    (activeGoddess.id === 'sakura' && config.characterDialogueOverrides.sakura) ||
    activeGoddess.dialogues.greeting;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8">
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
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">
              สัมผัสฟิสิกส์ลูกเหล็กสมจริง 10 เทพธิดาพร้อมอัลบั้มภาพ 7 มุมใบหน้าเดิม คันโยกหมุนปรับแรงยิง
              ใบพัดปรับระดับความเร็ว สกิลตู้ 10 แบบ ป้ายฉายาประดับยอดตู้ 30 แบบ และโหมดฟีเวอร์ลับเมื่อสะสมเกจครบ 100%
            </p>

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
              className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 whitespace-nowrap shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeGoddess.primaryColor}, ${activeGoddess.secondaryColor})`,
                boxShadow: `0 8px 26px ${activeGoddess.accentGlow.replace(/0\.\d+\)/, '0.45)')}`,
              }}
            >
              <Play className="h-4 w-4 fill-current" />
              เริ่มเล่นตู้ปาจิงโกะ
            </button>
            <button
              type="button"
              onClick={() => onNavigate('novel')}
              className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border-2 border-fuchsia-400 bg-gradient-to-r from-[#280b3c] to-[#1a0a2e] px-5 py-3 text-sm font-extrabold text-fuchsia-100 transition-transform hover:-translate-y-0.5 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
              style={{
                boxShadow: '0 4px 0 #070312, 0 0 20px rgba(232, 121, 249, 0.34)',
              }}
            >
              <BookHeart className="h-4 w-4 text-pink-300" />
              คลังนิยาย
            </button>
            <button
              type="button"
              onClick={() => onNavigate('characters')}
              className="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-pink-400/30 bg-white/5 px-5 py-3 text-sm font-semibold text-zinc-100 transition-all hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
            >
              เลือกเทพธิดา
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
            <div className="text-sm font-semibold text-white">ตารางอันดับโลก</div>
            <div className="mt-1 text-xs text-zinc-400">อันดับคะแนนที่ยืนยันจากเซิร์ฟเวอร์</div>
          </div>
          <Trophy className="h-5 w-5 text-amber-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="text-sm font-semibold text-white">โปรไฟล์ผู้เล่น</div>
            <div className="mt-1 text-xs text-zinc-400">ชื่อผู้เล่น สถิติ และประวัติการเล่น</div>
          </div>
          <User className="h-5 w-5 text-sky-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="text-sm font-semibold text-white">ตั้งค่าตู้ปาจิงโกะ</div>
            <div className="mt-1 text-xs text-zinc-400">เสียงเพลง เอฟเฟกต์ เสียงพากย์ และไฟหลากสี</div>
          </div>
          <SlidersHorizontal className="h-5 w-5 text-pink-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate(isAdmin ? 'admin' : 'gallery')}
          className="flex cursor-pointer items-center justify-between rounded-2xl border border-pink-400/20 bg-[#0d0719]/85 p-5 text-left transition-colors hover:border-pink-400/45 hover:bg-[#170c2b]/90"
        >
          <div>
            <div className="text-sm font-semibold text-white">
              {isAdmin ? 'แผงควบคุมผู้ดูแลระบบ' : 'แกลเลอรีสะสม'}
            </div>
            <div className="mt-1 text-xs text-zinc-400">
              {isAdmin ? 'จัดการคะแนนช่องรางวัล ไฟตู้ และผู้เล่น' : 'ภาพเทพธิดา เสียงพากย์ และของสะสม'}
            </div>
          </div>
          <Shield className="h-5 w-5 text-emerald-300 shrink-0" />
        </button>
      </section>
    </div>
  );
}

import { Volume2, VolumeX } from 'lucide-react';
import { WORLD_METADATA, WORLD_ORDER } from '../game/EnvironmentRenderer';
import type { AudioSettings, EnvironmentWorldId, GoddessCharacter, QualityPreset } from '../types/game';

interface SettingsScreenProps {
  settings: AudioSettings;
  character: GoddessCharacter;
  activeWorld: EnvironmentWorldId;
  onChange: (next: AudioSettings) => void;
  onSelectWorld: (world: EnvironmentWorldId) => void;
  onTestSfx: () => void;
  onTestVoice: () => void;
  onTestFeverAudio: () => void;
  onTestSuperFeverCelebration: () => void;
}

export function SettingsScreen({
  settings,
  character,
  activeWorld,
  onChange,
  onSelectWorld,
  onTestSfx,
  onTestVoice,
  onTestFeverAudio,
  onTestSuperFeverCelebration,
}: SettingsScreenProps) {
  const update = (patch: Partial<AudioSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-6">
      <div>
        <div className="text-xs font-medium tracking-widest text-pink-300/80">
          การปรับแต่งระบบตู้ปาจิงโกะ
        </div>
        <h1 className="font-display mt-1 text-3xl font-bold text-white">ตั้งค่าตู้เกม</h1>
      </div>

      {/* Audio Mixer */}
      <section className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">มิกเซอร์เสียงและเสียงพากย์</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              ปรับระดับเสียงดนตรีอาร์เคด เสียงลูกเหล็กกระทบหมุด เสียงพากย์เทพธิดา และเสียงบรรยากาศได้อิสระ
            </p>
          </div>
          <button
            type="button"
            onClick={() => update({ muted: !settings.muted })}
            className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center gap-2 rounded-xl border border-pink-400/25 bg-pink-500/10 px-4 text-xs font-semibold text-pink-100 transition-transform hover:bg-pink-500/20 active:scale-95 whitespace-nowrap shrink-0"
          >
            {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {settings.muted ? 'เปิดเสียงทั้งหมด' : 'ปิดเสียงทั้งหมด'}
          </button>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="musicVol" className="font-medium text-zinc-200">
                ระดับเสียงดนตรีอาร์เคด
              </label>
              <span className="font-mono-num text-zinc-400">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              id="musicVol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => update({ musicVolume: Number(e.target.value) / 100 })}
              className="mt-2 h-2 w-full cursor-pointer accent-pink-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="sfxVol" className="font-medium text-zinc-200">
                เสียงเอฟเฟกต์ (ยิงลูกเหล็ก, หมุด &amp; ช่องคะแนน)
              </label>
              <span className="font-mono-num text-zinc-400">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="sfxVol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => update({ sfxVolume: Number(e.target.value) / 100 })}
              className="mt-2 h-2 w-full cursor-pointer accent-sky-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="voiceVol" className="font-medium text-zinc-200">
                ระดับเสียงพากย์ตัวละคร
              </label>
              <span className="font-mono-num text-zinc-400">
                {Math.round(settings.voiceVolume * 100)}%
              </span>
            </div>
            <input
              id="voiceVol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.voiceVolume * 100)}
              onChange={(e) => update({ voiceVolume: Number(e.target.value) / 100 })}
              className="mt-2 h-2 w-full cursor-pointer accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="ambientVol" className="font-medium text-zinc-200">
                เสียงบรรยากาศฉาก (สายน้ำ ฟองอากาศ สายลม &amp; ดอกไม้ไฟ)
              </label>
              <span className="font-mono-num text-zinc-400">
                {Math.round(settings.ambientVolume * 100)}%
              </span>
            </div>
            <input
              id="ambientVol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.ambientVolume * 100)}
              onChange={(e) => update({ ambientVolume: Number(e.target.value) / 100 })}
              className="mt-2 h-2 w-full cursor-pointer accent-emerald-400"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={onTestSfx}
            className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 transition-transform hover:bg-white/10 active:scale-95"
          >
            ทดสอบเสียงเข้าช่องคะแนน
          </button>
          <button
            type="button"
            onClick={onTestFeverAudio}
            className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 transition-transform hover:bg-white/10 active:scale-95"
          >
            ทดสอบแตรโหมดฟีเวอร์
          </button>
          <button
            type="button"
            onClick={onTestVoice}
            className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 transition-transform hover:bg-white/10 active:scale-95"
          >
            ทดสอบเสียง {character.name}
          </button>
          <button
            type="button"
            onClick={onTestSuperFeverCelebration}
            className="min-h-[44px] cursor-pointer touch-manipulation rounded-xl border border-amber-300/70 bg-amber-400/20 px-4 text-xs font-extrabold text-amber-200 transition-transform hover:bg-amber-400/30 active:scale-95 whitespace-nowrap"
          >
            ทดสอบฉลองซูเปอร์ฟีเวอร์สูงสุด
          </button>
        </div>
      </section>

      {/* Visual Lighting & Accessibility */}
      <section className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6 shadow-xl">
        <h2 className="text-base font-semibold text-white">แสงไฟนีออนหลากสีและแอนิเมชัน</h2>

        <div className="mt-5 space-y-5">
          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="lightIntensity" className="font-medium text-zinc-200">
                ความสว่างแสงนีออนหลากสีรอบตู้
              </label>
              <span className="font-mono-num text-zinc-400">
                {Math.round(settings.lightingIntensity * 100)}%
              </span>
            </div>
            <input
              id="lightIntensity"
              type="range"
              min={25}
              max={135}
              value={Math.round(settings.lightingIntensity * 100)}
              onChange={(e) => update({ lightingIntensity: Number(e.target.value) / 100 })}
              className="mt-2 h-2 w-full cursor-pointer accent-purple-400"
            />
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-sm font-medium text-zinc-200">ฉากพื้นหลังแอนิเมชัน 3 มิติ / 2.5 มิติ</div>
            <div className="mt-0.5 text-xs text-zinc-400">
              สลับโลกบรรยากาศได้ทุกเวลา หรือเลือกเทพธิดาเพื่อจับคู่โลกประจำตัวโดยอัตโนมัติ
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {WORLD_ORDER.map((wid) => (
                <button
                  key={wid}
                  type="button"
                  onClick={() => onSelectWorld(wid)}
                  className={`min-h-[44px] cursor-pointer touch-manipulation rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                    activeWorld === wid
                      ? 'border-pink-400 bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                      : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  {WORLD_METADATA[wid].name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-sm font-medium text-zinc-200">
              คุณภาพกราฟิกและเฟรมเรต (Auto Quality)
            </div>
            <div className="mt-0.5 text-xs text-zinc-400">
              ปรับความละเอียดอนุภาคธาตุและพื้นหลังอัตโนมัติให้ลื่นไหล 60 FPS บนทุกอุปกรณ์
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([
                { id: 'auto', label: 'อัตโนมัติ (AUTO)', sub: 'ปรับตามเครื่อง' },
                { id: 'high', label: 'สูง (HIGH)', sub: 'เอฟเฟกต์ครบ' },
                { id: 'medium', label: 'กลาง (MED)', sub: 'สมดุลลื่นไหล' },
                { id: 'low', label: 'ประหยัด (LOW)', sub: 'ลดภาระเครื่อง' },
              ] as Array<{ id: QualityPreset; label: string; sub: string }>).map((opt) => {
                const active = (settings.qualityPreset ?? 'auto') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update({ qualityPreset: opt.id })}
                    className={`flex min-h-[48px] cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-center transition-all active:scale-95 ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/20 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                        : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{opt.label}</span>
                    <span className="text-[10px] text-zinc-300">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <div className="text-sm font-medium text-zinc-200">โหมดลดการเคลื่อนไหว</div>
              <div className="text-xs text-zinc-400">
                ปิดเอฟเฟกต์แสงวิ่งต่อเนื่องและการลอยของภาพตัวละครเพื่อความสบายตา
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              aria-label="สลับโหมดลดการเคลื่อนไหว"
              onClick={() => update({ reducedMotion: !settings.reducedMotion })}
              className="flex min-h-[44px] min-w-[52px] shrink-0 cursor-pointer touch-manipulation items-center justify-center"
            >
              <span
                className={`flex h-7 w-12 items-center rounded-full transition-colors ${
                  settings.reducedMotion ? 'bg-pink-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                    settings.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

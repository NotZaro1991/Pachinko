import type { GoddessCharacter } from '../types/game';

interface FeverStageScreenProps {
  character: GoddessCharacter;
  bonusBalls: number;
  durationSec: number;
  sessionScore: number;
  onContinue: () => void;
}

export function FeverStageScreen({
  character,
  bonusBalls,
  durationSec,
  sessionScore,
  onContinue,
}: FeverStageScreenProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-8">
      <div
        className="relative w-full overflow-hidden rounded-3xl border border-pink-400/35 bg-[#0e071a]/95 shadow-2xl"
        style={{
          boxShadow: `0 0 65px ${character.accentGlow}`,
        }}
      >
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          {/* Goddess Full Artwork Showcase */}
          <div className="relative min-h-[340px] overflow-hidden md:col-span-5">
            <img
              src={character.imagePath}
              alt={`${character.name} โหมดฟีเวอร์`}
              referrerPolicy="no-referrer"
              className="animate-goddess-victory h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e071a] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#0e071a]" />
          </div>

          {/* Fever Activation Details */}
          <div className="flex flex-col justify-center p-6 md:col-span-7 md:p-10">
            <div className="text-xs font-semibold tracking-widest text-pink-300">
              เปิดใช้งานโหมดฟีเวอร์ · {character.japaneseName}
            </div>
            <h1 className="font-display mt-2 text-3xl font-bold text-white md:text-4xl">
              ฟีเวอร์เจิดจรัสแห่ง {character.name}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-zinc-200">
              “{character.dialogues.fever}”
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-y border-white/10 py-4">
              <div>
                <div className="text-xs text-zinc-400">ตัวคูณคะแนน</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-pink-300">2.0×</div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">ลูกเหล็กโบนัส</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-amber-300">
                  +{bonusBalls}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">ระยะเวลา</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-sky-300">
                  {durationSec} วิ
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-zinc-300">
                ระบบคะแนน:{' '}
                <strong className="text-pink-200">
                  คำนวณสุทธิเมื่อลูกเหล็กเข้าช่องครบทุกลูก
                </strong>
              </div>
              <button
                type="button"
                onClick={onContinue}
                className="cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${character.primaryColor}, ${character.secondaryColor})`,
                }}
              >
                เข้าสู่กระดานโหมดฟีเวอร์
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

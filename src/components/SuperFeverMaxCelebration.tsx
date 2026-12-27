import { useEffect, useRef, useState } from 'react';
import { Crown, Sparkles, Trophy, X } from 'lucide-react';
import { FIVE_GODDESSES } from '../data/characters';
import type { GoddessCharacter } from '../types/game';

interface SuperFeverMaxCelebrationProps {
  open: boolean;
  character: GoddessCharacter;
  achievedScore: number;
  targetScore: number;
  bonusAwarded?: number;
  lowLightMode: boolean;
  reducedMotion: boolean;
  onClose: () => void;
}

interface FireworkSpark {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
}

interface GoldCoin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  spinSpeed: number;
  tilt: number;
}

interface SakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  color: string;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

const FIREWORK_PALETTES = [
  ['#fde047', '#fbbf24', '#ffffff', '#f59e0b'],
  ['#f472b6', '#e879f9', '#fdf2f8', '#c084fc'],
  ['#22d3ee', '#38bdf8', '#e0f2fe', '#818cf8'],
  ['#fde047', '#f472b6', '#22d3ee', '#ffffff'],
];

const CELEBRATION_DURATION_MS = 6200;

export function SuperFeverMaxCelebration({
  open,
  character,
  achievedScore,
  targetScore,
  bonusAwarded = 0,
  lowLightMode,
  reducedMotion,
  onClose,
}: SuperFeverMaxCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [displayedScore, setDisplayedScore] = useState(achievedScore);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Auto-dismiss timer & Escape keyboard shortcut
  useEffect(() => {
    if (!open) return;

    const autoTimer = window.setTimeout(() => {
      onCloseRef.current();
    }, CELEBRATION_DURATION_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Smooth rolling number counter up to achievedScore
  useEffect(() => {
    if (!open) return;
    if (reducedMotion) {
      setDisplayedScore(achievedScore);
      return;
    }

    const startVal = Math.max(0, Math.round(achievedScore * 0.45));
    const diff = achievedScore - startVal;
    const duration = 1150;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedScore(Math.round(startVal + diff * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, achievedScore, reducedMotion]);

  // Full-viewport 60fps Hanabi Fireworks, Gold Coins, Sakura Petals & Shockwaves Canvas
  useEffect(() => {
    if (!open || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: FireworkSpark[] = [];
    const coins: GoldCoin[] = [];
    const petals: SakuraPetal[] = [];
    const rings: ShockwaveRing[] = [];
    const alphaScale = lowLightMode ? 0.62 : 1;

    const spawnFirework = (cx: number, cy: number, count: number, paletteIdx: number) => {
      const palette = FIREWORK_PALETTES[paletteIdx % FIREWORK_PALETTES.length];
      rings.push({
        x: cx,
        y: cy,
        radius: 10,
        maxRadius: Math.min(width, height) * 0.28,
        alpha: 0.78 * alphaScale,
        color: palette[0],
        lineWidth: 3.5,
      });

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 2.6 + Math.random() * 7.8;
        const color = palette[i % palette.length];
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          size: 1.8 + Math.random() * 2.6,
          alpha: 1,
          decay: 0.01 + Math.random() * 0.011,
        });
      }
    };

    // Initial center imperial shockwave + dual corner firework volleys
    rings.push({
      x: width * 0.5,
      y: height * 0.5,
      radius: 24,
      maxRadius: Math.max(width, height) * 0.62,
      alpha: 0.9 * alphaScale,
      color: '#fde047',
      lineWidth: 5,
    });
    spawnFirework(width * 0.22, height * 0.26, 56, 0);
    spawnFirework(width * 0.78, height * 0.26, 56, 1);

    // Shower of 44 spinning metallic gold coins
    for (let i = 0; i < 44; i++) {
      coins.push({
        x: Math.random() * width,
        y: -30 - Math.random() * height * 0.75,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 3.2 + Math.random() * 4.4,
        radius: 7 + Math.random() * 5,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: 0.09 + Math.random() * 0.11,
        tilt: (Math.random() - 0.5) * 0.5,
      });
    }

    // 36 luminous sakura petals
    const petalColors = ['#fbcfe8', '#f472b6', '#fde047', '#e879f9'];
    for (let i = 0; i < 36; i++) {
      petals.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.6 - height * 0.35,
        vx: 0.9 + Math.random() * 1.4,
        vy: 1.4 + Math.random() * 2.1,
        size: 6 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.06,
        swayPhase: Math.random() * Math.PI * 2,
        color: petalColors[i % petalColors.length],
      });
    }

    // Scheduled staggered Hanabi firework waves
    const waveTimers: number[] = [
      window.setTimeout(() => {
        spawnFirework(width * 0.5, height * 0.18, 68, 3);
      }, 520),
      window.setTimeout(() => {
        spawnFirework(width * 0.16, height * 0.56, 52, 2);
        spawnFirework(width * 0.84, height * 0.54, 52, 0);
      }, 1250),
      window.setTimeout(() => {
        spawnFirework(width * 0.34, height * 0.22, 58, 1);
        spawnFirework(width * 0.66, height * 0.22, 58, 2);
      }, 2150),
      window.setTimeout(() => {
        spawnFirework(width * 0.5, height * 0.26, 72, 0);
        rings.push({
          x: width * 0.5,
          y: height * 0.5,
          radius: 18,
          maxRadius: Math.max(width, height) * 0.55,
          alpha: 0.72 * alphaScale,
          color: '#22d3ee',
          lineWidth: 4,
        });
      }, 3250),
      window.setTimeout(() => {
        spawnFirework(width * 0.24, height * 0.32, 48, 3);
        spawnFirework(width * 0.76, height * 0.32, 48, 1);
      }, 4350),
    ];

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(2, (now - lastTime) / 16.67);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Shockwave Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.radius += (r.maxRadius - r.radius) * 0.08 * dt + 2.2 * dt;
        r.alpha -= 0.017 * dt;
        if (r.alpha <= 0.01 || r.radius >= r.maxRadius) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = r.lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Hanabi Firework Sparks with Glowing Comet Trails
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.px = s.x;
        s.py = s.y;
        s.vx *= Math.pow(0.968, dt);
        s.vy = s.vy * Math.pow(0.968, dt) + 0.11 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.alpha * alphaScale);
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, s.alpha * 0.85 * alphaScale);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Spinning 3D Metallic Gold Coins
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 0.045 * dt;
        c.spin += c.spinSpeed * dt;

        if (c.y > height + 40) {
          c.y = -24;
          c.x = Math.random() * width;
          c.vy = 2.8 + Math.random() * 3.4;
        }

        const scaleX = Math.max(0.18, Math.abs(Math.cos(c.spin)));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.tilt);
        ctx.scale(scaleX, 1);
        ctx.globalAlpha = 0.92 * alphaScale;

        // Coin outer metallic rim
        ctx.beginPath();
        ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();

        // Inner bright gold face
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 0.76, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();

        // Specular vertical glint
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.65 * alphaScale;
        ctx.fillRect(-c.radius * 0.2, -c.radius * 0.52, c.radius * 0.24, c.radius * 1.04);
        ctx.restore();
      }

      // 4. Drifting Sakura Petals
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += 0.045 * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * 0.9) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;

        if (p.y > height + 30 || p.x > width + 40) {
          p.y = -20;
          p.x = Math.random() * width * 0.9;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = 0.85 * alphaScale;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      waveTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', resize);
    };
  }, [open, lowLightMode, reducedMotion]);

  if (!open) return null;

  const featuredPortrait =
    character.poseImages?.secret_fever_halo ||
    character.poseImages?.dramatic_spotlight ||
    character.poseImages?.closeup_gaze ||
    character.imagePath;

  const companions = FIVE_GODDESSES.filter((g) => g.id !== character.id).slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sf-max-celebration-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{
        backgroundColor: lowLightMode ? 'rgba(6, 4, 14, 0.84)' : 'rgba(7, 3, 18, 0.78)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Initial Golden Impact Flash Wave (non-glaring, smooth fade) */}
      {!lowLightMode && !reducedMotion && (
        <div
          aria-hidden="true"
          className="animate-sf-flash pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(253, 224, 71, 0.65) 0%, rgba(232, 121, 249, 0.35) 45%, transparent 78%)',
          }}
        />
      )}

      {/* Full-Viewport 60fps Hanabi Fireworks, Gold Coins & Sakura Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
        />
      )}

      {/* Rotating Divine Imperial Sunburst Aura Behind Centerpiece */}
      <div
        aria-hidden="true"
        className="animate-sf-beam-spin pointer-events-none fixed left-1/2 top-1/2 z-0 h-[780px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          opacity: lowLightMode ? 0.16 : 0.32,
          background:
            'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.45) 0deg 8deg, transparent 8deg 20deg, rgba(34,211,238,0.28) 20deg 26deg, transparent 26deg 40deg)',
          maskImage: 'radial-gradient(circle, black 18%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(circle, black 18%, transparent 70%)',
        }}
      />

      {/* SOLID 2.5D IMPERIAL CELEBRATION CREST PANEL */}
      <div
        className="animate-sf-crest-enter relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border-2 p-5 sm:p-7"
        style={{
          backgroundColor: '#120826',
          borderColor: '#fbbf24',
          boxShadow: lowLightMode
            ? '0 14px 40px rgba(0, 0, 0, 0.92)'
            : '0 10px 0 #070312, 0 24px 68px rgba(0, 0, 0, 0.9), 0 0 42px rgba(251, 191, 36, 0.36), 0 0 80px rgba(217, 70, 239, 0.25)',
        }}
      >
        {/* Top Close Action */}
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างเฉลิมฉลอง"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-amber-300/60 bg-[#090d22] text-amber-200 transition-colors hover:bg-[#1e1142] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Imperial Header Kicker & Grand Headline */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wider text-amber-300">
            <Crown className="h-4 w-4 text-amber-300" />
            <span>ซูเปอร์ฟีเวอร์ · พิชิตเป้าหมายสูงสุดสำเร็จ</span>
            <Crown className="h-4 w-4 text-amber-300" />
          </div>

          <h2
            id="sf-max-celebration-title"
            className="font-plaque mt-2 text-balance text-2xl font-normal tracking-wide text-white sm:text-4xl"
            style={{
              textShadow: lowLightMode
                ? '0 2px 4px #000'
                : '0 0 18px rgba(251, 191, 36, 0.65), 0 2px 4px #000',
            }}
          >
            ทะลุเป้าหมายสูงสุด ซูเปอร์ฟีเวอร์!
          </h2>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-cyan-200 sm:text-sm">
            <span>เทพธิดาประจำตู้: {character.name}</span>
            <span aria-hidden="true">·</span>
            <span>เป้าหมาย {targetScore.toLocaleString()} แต้ม</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">พลังคูณสูงสุด ×4 ทำงานเต็มพิกัด</span>
          </div>
        </div>

        {/* Royal Goddesses Formation & Center Ultimate Portrait */}
        <div className="mt-5 flex items-end justify-center gap-2 sm:gap-3">
          {companions.slice(0, 2).map((g) => (
            <div
              key={g.id}
              className="hidden h-28 w-20 overflow-hidden rounded-xl border-2 sm:block"
              style={{
                backgroundColor: '#090d22',
                borderColor: '#a855f7',
                boxShadow: '0 5px 0 #070312',
              }}
            >
              <img
                src={g.imagePath}
                alt={g.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
          ))}

          {/* Dominant Center Active Goddess Ultimate Frame */}
          <div
            className="animate-sf-halo-pulse relative h-40 w-32 shrink-0 overflow-hidden rounded-2xl border-[3px] sm:h-48 sm:w-36"
            style={{
              backgroundColor: '#090d22',
              borderColor: '#fde047',
              boxShadow: lowLightMode
                ? '0 8px 20px rgba(0,0,0,0.85)'
                : '0 8px 0 #070312, 0 0 28px rgba(251, 191, 36, 0.55)',
            }}
          >
            <img
              src={featuredPortrait}
              alt={`${character.name} ฉลองทะลุเป้าหมายสูงสุด Super Fever`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
            <div
              className="absolute inset-x-0 bottom-0 border-t px-2 py-1.5 text-center"
              style={{
                backgroundColor: '#0b0618',
                borderColor: '#fbbf24',
              }}
            >
              <div className="truncate text-xs font-black text-amber-300">{character.name}</div>
            </div>
          </div>

          {companions.slice(2, 4).map((g) => (
            <div
              key={g.id}
              className="hidden h-28 w-20 overflow-hidden rounded-xl border-2 sm:block"
              style={{
                backgroundColor: '#090d22',
                borderColor: '#22d3ee',
                boxShadow: '0 5px 0 #070312',
              }}
            >
              <img
                src={g.imagePath}
                alt={g.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
          ))}
        </div>

        {/* Rolling Golden Score Showcase Box (Solid Opaque) */}
        <div
          className="mt-5 rounded-2xl border-2 px-5 py-4 text-center"
          style={{
            backgroundColor: '#090d22',
            borderColor: '#f59e0b',
            boxShadow: 'inset 0 2px 0 rgba(254, 240, 138, 0.14), 0 6px 0 #050712',
          }}
        >
          <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-wider text-amber-200">
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>คะแนนสะสมช่วงซูเปอร์ฟีเวอร์</span>
          </div>
          <div
            className="font-mono-num mt-1 text-4xl font-black tracking-tight text-amber-300 sm:text-5xl"
            style={{
              textShadow: lowLightMode
                ? '0 2px 3px #000'
                : '0 0 20px rgba(251, 191, 36, 0.72)',
            }}
          >
            {displayedScore.toLocaleString()}
          </div>
          {bonusAwarded > 0 && (
            <div className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-extrabold text-cyan-300 sm:text-sm">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              <span>โบนัสพิเศษทะลุเป้าหมายสูงสุด +{bonusAwarded.toLocaleString()} แต้ม!</span>
            </div>
          )}
          <p className="mt-2 text-xs text-zinc-200">
            “{character.dialogues.victory}”
          </p>
        </div>

        {/* Action Button & Auto-Dismiss Countdown Track */}
        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-7 py-2.5 text-sm font-black text-zinc-950 transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap"
            style={{
              background: 'linear-gradient(180deg, #fef08a 0%, #fbbf24 55%, #f59e0b 100%)',
              borderColor: '#ffffff',
              boxShadow: '0 5px 0 #92400e',
            }}
          >
            ลุยต่อในโหมดซูเปอร์ฟีเวอร์!
          </button>

          {/* Smooth Auto-Close Indicator Bar */}
          <div
            aria-hidden="true"
            className="h-1.5 w-full max-w-xs overflow-hidden rounded-full"
            style={{ backgroundColor: '#1f123d' }}
          >
            <div
              className="animate-sf-countdown h-full w-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #22d3ee, #e879f9, #fde047)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

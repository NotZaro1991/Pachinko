import React, { useEffect, useRef, useState } from 'react';
import { Anchor, Sparkles } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

type FishKind = 'dragon' | 'rare_koi' | 'goldfish' | 'normal';

interface FishEntity {
  id: number;
  kind: FishKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  radiusX: number;
  radiusY: number;
  points: number;
  bodyColor: string;
  finColor: string;
  stripeColor: string;
  caught: boolean;
  phase: number;
}

interface RippleFx {
  x: number;
  y: number;
  r: number;
  alpha: number;
  color: string;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
}

interface FloatingTag {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

const POND_W = 580;
const POND_H = 280;
const SURFACE_Y = 64;
const MAX_CASTS = 5;
const MAX_FISHING_POINTS = 1200;

// Exact Fish Values per Specification:
// ปลาธรรมดา +50 | ปลาทอง +100 | ปลาคาร์ปหายาก +200 | ปลามังกร +400
function spawnFishRoster(): FishEntity[] {
  const templates: Array<{
    kind: FishKind;
    name: string;
    y: number;
    speed: number;
    rx: number;
    ry: number;
    points: number;
    bodyColor: string;
    finColor: string;
    stripeColor: string;
  }> = [
    {
      kind: 'dragon',
      name: 'ปลามังกรทอง',
      y: 120,
      speed: 2.35,
      rx: 28,
      ry: 12,
      points: 400,
      bodyColor: '#f59e0b',
      finColor: '#fef08a',
      stripeColor: '#ef4444',
    },
    {
      kind: 'rare_koi',
      name: 'ปลาคาร์ปหายาก',
      y: 162,
      speed: 1.9,
      rx: 23,
      ry: 11,
      points: 200,
      bodyColor: '#ec4899',
      finColor: '#fbcfe8',
      stripeColor: '#ffffff',
    },
    {
      kind: 'rare_koi',
      name: 'ปลาคาร์ปหายาก',
      y: 212,
      speed: 1.8,
      rx: 22,
      ry: 10.5,
      points: 200,
      bodyColor: '#22d3ee',
      finColor: '#cffafe',
      stripeColor: '#fbbf24',
    },
    {
      kind: 'goldfish',
      name: 'ปลาทอง',
      y: 140,
      speed: 1.5,
      rx: 19,
      ry: 10,
      points: 100,
      bodyColor: '#fb923c',
      finColor: '#fed7aa',
      stripeColor: '#fde047',
    },
    {
      kind: 'goldfish',
      name: 'ปลาทอง',
      y: 188,
      speed: 1.4,
      rx: 18,
      ry: 9.5,
      points: 100,
      bodyColor: '#facc15',
      finColor: '#fef9c3',
      stripeColor: '#fb923c',
    },
    {
      kind: 'normal',
      name: 'ปลาธรรมดา',
      y: 238,
      speed: 1.2,
      rx: 16,
      ry: 8.5,
      points: 50,
      bodyColor: '#60a5fa',
      finColor: '#bfdbfe',
      stripeColor: '#e0f2fe',
    },
    {
      kind: 'normal',
      name: 'ปลาธรรมดา',
      y: 102,
      speed: 1.15,
      rx: 15.5,
      ry: 8,
      points: 50,
      bodyColor: '#818cf8',
      finColor: '#c7d2fe',
      stripeColor: '#eef2ff',
    },
  ];

  return templates.map((t, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    return {
      id: idx + 1,
      kind: t.kind,
      name: t.name,
      x: 55 + idx * 78,
      y: t.y,
      vx: t.speed * dir,
      radiusX: t.rx,
      radiusY: t.ry,
      points: t.points,
      bodyColor: t.bodyColor,
      finColor: t.finColor,
      stripeColor: t.stripeColor,
      caught: false,
      phase: idx * 1.25,
    };
  });
}

export function LuckyFishingGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [castsLeft, setCastsLeft] = useState(MAX_CASTS);
  const [caughtScore, setCaughtScore] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [hookPhaseLabel, setHookPhaseLabel] = useState<'idle' | 'casting' | 'bite'>('idle');
  const [statusMsg, setStatusMsg] = useState(
    'เลื่อนเล็งแนวเบ็ดแล้วแตะบนบ่อหรือกดปุ่มเหวี่ยงเบ็ด (5 ครั้งต่อรอบ)'
  );

  const stateRef = useRef({
    fishes: spawnFishRoster(),
    ripples: [] as RippleFx[],
    splashes: [] as SplashDrop[],
    tags: [] as FloatingTag[],
    hookState: 'idle' as 'idle' | 'dropping' | 'bite_pause' | 'reeling',
    biteTimer: 0,
    hookX: POND_W / 2,
    hookY: 26,
    snaggedFish: null as FishEntity | null,
    castsLeft: MAX_CASTS,
    score: 0,
    caughtCount: 0,
    finished: false,
    time: 0,
  });

  const onCompleteRef = useRef(onComplete);
  const finishTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }

    stateRef.current = {
      fishes: spawnFishRoster(),
      ripples: [],
      splashes: [],
      tags: [],
      hookState: 'idle',
      biteTimer: 0,
      hookX: POND_W / 2,
      hookY: 26,
      snaggedFish: null,
      castsLeft: MAX_CASTS,
      score: 0,
      caughtCount: 0,
      finished: false,
      time: 0,
    };
    setCastsLeft(MAX_CASTS);
    setCaughtScore(0);
    setCaughtCount(0);
    setHookPhaseLabel('idle');
    setStatusMsg('เลื่อนเล็งแนวเบ็ดแล้วแตะบนบ่อหรือกดปุ่มเหวี่ยงเบ็ด (5 ครั้งต่อรอบ)');

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = POND_W * dpr;
    canvas.height = POND_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spawnSplashBurst = (x: number, y: number, color: string, count = 10) => {
      const st = stateRef.current;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 1.6 + Math.random() * 2.8;
        st.splashes.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          r: 2 + Math.random() * 2.2,
          alpha: 0.95,
          color,
        });
      }
    };

    const triggerFinish = (finalRawScore: number, totalFish: number) => {
      if (stateRef.current.finished) return;
      stateRef.current.finished = true;
      const awarded = Math.min(MAX_FISHING_POINTS, Math.max(0, Math.round(finalRawScore)));
      const tier: FreeGameTier =
        awarded >= 800 ? 'jackpot' : awarded >= 400 ? 'great' : awarded >= 150 ? 'good' : 'normal';
      const summary =
        totalFish > 0
          ? `ตกปลาสำเร็จ ${totalFish} ตัว รวม +${awarded.toLocaleString()} แต้ม`
          : 'รอบนี้ยังไม่ได้ปลา (+0 แต้ม)';

      finishTimerRef.current = window.setTimeout(() => {
        onCompleteRef.current({
          roundId,
          gameId: 'lucky_fishing',
          gameTitle: 'ตกปลาคาร์ปนีออน',
          points: awarded,
          tier,
          summary,
          detail: `เหวี่ยงเบ็ดครบ ${MAX_CASTS} ครั้ง · ตกได้ ${totalFish} ตัว (เพดาน +1,200)`,
          createdAtMs: Date.now(),
        });
      }, 620);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(2, Math.max(0.25, (now - lastTs) / 16.67));
      lastTs = now;

      const st = stateRef.current;
      st.time += 0.045 * dt;

      // Update swimming fishes
      for (const f of st.fishes) {
        if (f.caught) continue;
        f.x += f.vx * dt;
        if (f.x > POND_W + 42 && f.vx > 0) f.x = -42;
        if (f.x < -42 && f.vx < 0) f.x = POND_W + 42;
      }

      // Hook state machine: dropping -> bite_pause (hook snag flash!) -> reeling
      if (st.hookState === 'dropping') {
        const prevY = st.hookY;
        st.hookY += 7.0 * dt;
        if (prevY < SURFACE_Y && st.hookY >= SURFACE_Y) {
          st.ripples.push({ x: st.hookX, y: SURFACE_Y, r: 5, alpha: 0.85, color: '#38bdf8' });
          spawnSplashBurst(st.hookX, SURFACE_Y, '#7dd3fc', 8);
          soundEngine.playFishingSplash();
        }
        for (const f of st.fishes) {
          if (f.caught) continue;
          const dx = st.hookX - f.x;
          const dy = st.hookY - f.y;
          if (Math.abs(dx) <= f.radiusX + 13 && Math.abs(dy) <= f.radiusY + 13) {
            f.caught = true;
            st.snaggedFish = f;
            st.hookState = 'bite_pause';
            st.biteTimer = 14;
            setHookPhaseLabel('bite');
            setStatusMsg(`ติดเบ็ดแล้ว! กำลังดึง ${f.name} (+${f.points}) ขึ้นจากบ่อ!`);
            st.ripples.push({ x: f.x, y: f.y, r: 8, alpha: 0.95, color: f.bodyColor });
            spawnSplashBurst(f.x, f.y, f.finColor, 12);
            soundEngine.playFishBite();
            break;
          }
        }
        if (st.hookState === 'dropping' && st.hookY >= POND_H - 16) {
          st.hookState = 'reeling';
          st.ripples.push({ x: st.hookX, y: POND_H - 16, r: 6, alpha: 0.65, color: '#38bdf8' });
        }
      } else if (st.hookState === 'bite_pause') {
        st.biteTimer -= dt;
        if (st.snaggedFish) {
          st.snaggedFish.x = st.hookX + Math.sin(st.time * 18) * 3.5;
          st.snaggedFish.y = st.hookY + 10;
        }
        if (st.biteTimer <= 0) {
          st.hookState = 'reeling';
        }
      } else if (st.hookState === 'reeling') {
        st.hookY -= 8.5 * dt;
        if (st.snaggedFish) {
          st.snaggedFish.x = st.hookX + Math.sin(st.time * 14) * 2.5;
          st.snaggedFish.y = st.hookY + 10;
        }
        if (st.hookY <= 26) {
          st.hookY = 26;
          st.hookState = 'idle';
          setHookPhaseLabel('idle');

          if (st.snaggedFish) {
            const caught = st.snaggedFish;
            const added = Math.min(MAX_FISHING_POINTS - st.score, caught.points);
            st.score = Math.min(MAX_FISHING_POINTS, st.score + caught.points);
            st.caughtCount += 1;
            setCaughtScore(st.score);
            setCaughtCount(st.caughtCount);
            setStatusMsg(
              st.score >= MAX_FISHING_POINTS
                ? `สุดยอด! สะสมแต้มครบเพดานสูงสุด +1,200 แต้มแล้ว!`
                : `ตกได้ ${caught.name}! +${added} แต้ม`
            );
            soundEngine.playFishCatch(caught.points >= 200);
            spawnSplashBurst(st.hookX, SURFACE_Y, caught.bodyColor, 14);
            st.tags.push({
              x: st.hookX,
              y: 54,
              text: `+${caught.points}`,
              color: caught.finColor,
              alpha: 1,
            });
            caught.caught = false;
            caught.x = caught.vx > 0 ? -44 : POND_W + 44;
            caught.y = 104 + Math.random() * 134;
            st.snaggedFish = null;
          } else {
            setStatusMsg(
              st.castsLeft > 0
                ? 'พลาดนิดเดียว! เล็งจังหวะแล้วเหวี่ยงเบ็ดใหม่อีกครั้ง'
                : 'ครบ 5 ครั้งแล้ว! กำลังสรุปผลคะแนน...'
            );
          }

          if ((st.castsLeft <= 0 || st.score >= MAX_FISHING_POINTS) && !st.finished) {
            triggerFinish(st.score, st.caughtCount);
          }
        }
      }

      // === RENDER NIGHTTIME JAPANESE NEON KOI POND ===
      // Sky + deep moonlit water gradient
      const bg = ctx.createLinearGradient(0, 0, 0, POND_H);
      bg.addColorStop(0, '#12082e');
      bg.addColorStop(0.22, '#1b1147');
      bg.addColorStop(0.24, '#0c1f52');
      bg.addColorStop(0.65, '#08153b');
      bg.addColorStop(1, '#04081c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, POND_W, POND_H);

      // Moon glow + reflection shimmer on water
      const moonGrad = ctx.createRadialGradient(POND_W - 76, 30, 4, POND_W - 76, 30, 56);
      moonGrad.addColorStop(0, 'rgba(254,240,138,0.92)');
      moonGrad.addColorStop(0.35, 'rgba(192,132,252,0.32)');
      moonGrad.addColorStop(1, 'rgba(192,132,252,0)');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(POND_W - 76, 30, 56, 0, Math.PI * 2);
      ctx.fill();

      // Subtle underwater neon moonlight shafts
      for (let i = 0; i < 4; i++) {
        const shaftX = 90 + i * 140 + Math.sin(st.time * 0.4 + i) * 16;
        const shaft = ctx.createLinearGradient(shaftX, SURFACE_Y, shaftX + 20, POND_H);
        shaft.addColorStop(0, i % 2 === 0 ? 'rgba(56,189,248,0.14)' : 'rgba(192,132,252,0.12)');
        shaft.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(shaftX - 24, SURFACE_Y);
        ctx.lineTo(shaftX + 24, SURFACE_Y);
        ctx.lineTo(shaftX + 54, POND_H);
        ctx.lineTo(shaftX - 10, POND_H);
        ctx.closePath();
        ctx.fill();
      }

      // Glowing undulating water surface line
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, SURFACE_Y);
      for (let x = 0; x <= POND_W; x += 20) {
        ctx.lineTo(x, SURFACE_Y + Math.sin(st.time * 1.6 + x * 0.045) * 2.8);
      }
      ctx.stroke();

      // Floating sakura petals on surface
      for (let p = 0; p < 5; p++) {
        const px = ((p * 125 + st.time * 8) % (POND_W + 30)) - 15;
        const py = SURFACE_Y + Math.sin(st.time * 1.4 + p) * 2.2;
        ctx.fillStyle = 'rgba(249, 168, 212, 0.72)';
        ctx.beginPath();
        ctx.ellipse(px, py, 5, 2.2, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw ripples (guarded radius > 0.5)
      for (let i = st.ripples.length - 1; i >= 0; i--) {
        const rp = st.ripples[i];
        rp.r += 1.9 * dt;
        rp.alpha -= 0.03 * dt;
        if (rp.alpha <= 0) {
          st.ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, Math.max(1, rp.r), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw swimming & hooked fishes
      for (const f of st.fishes) {
        const facingRight = f.vx >= 0;
        const tailWag = Math.sin(st.time * (f.caught ? 12 : 4.8) + f.phase) * 5;
        ctx.save();
        ctx.translate(f.x, f.y);
        if (!facingRight) ctx.scale(-1, 1);

        // Glow aura for Dragon Fish & Rare Koi
        if (f.kind === 'dragon' || f.kind === 'rare_koi') {
          ctx.shadowColor = f.bodyColor;
          ctx.shadowBlur = f.kind === 'dragon' ? 16 : 10;
        }

        // Flowing tail fin
        ctx.fillStyle = f.finColor;
        ctx.beginPath();
        ctx.moveTo(-f.radiusX + 3, 0);
        ctx.lineTo(-f.radiusX - 13, -f.radiusY * 0.85 + tailWag * 0.6);
        ctx.lineTo(-f.radiusX - 8, tailWag * 0.2);
        ctx.lineTo(-f.radiusX - 13, f.radiusY * 0.85 + tailWag * 0.6);
        ctx.closePath();
        ctx.fill();

        // Body
        ctx.fillStyle = f.bodyColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2, f.radiusX), Math.max(2, f.radiusY), 0, 0, Math.PI * 2);
        ctx.fill();

        // Ornamental Koi / Dragon markings
        ctx.fillStyle = f.stripeColor;
        ctx.beginPath();
        ctx.ellipse(-2, -1, Math.max(1, f.radiusX * 0.35), Math.max(1, f.radiusY * 0.45), 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Dragon golden whiskers & crest
        if (f.kind === 'dragon') {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(f.radiusX * 0.75, 2);
          ctx.quadraticCurveTo(f.radiusX + 7, 8 + tailWag * 0.3, f.radiusX + 12, 3);
          ctx.stroke();
        }

        // Gloss highlight & eye
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(4, -3.5, Math.max(1, f.radiusX * 0.4), Math.max(1, f.radiusY * 0.24), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090714';
        ctx.beginPath();
        ctx.arc(f.radiusX * 0.58, -2, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Points tag above fish
        ctx.save();
        ctx.font = f.kind === 'dragon' ? 'bold 11px monospace' : 'bold 10px monospace';
        ctx.fillStyle = f.kind === 'dragon' ? '#fde047' : f.finColor;
        ctx.textAlign = 'center';
        ctx.fillText(`+${f.points}`, f.x, f.y - f.radiusY - 6);
        ctx.restore();
      }

      // Splash droplets
      for (let i = st.splashes.length - 1; i >= 0; i--) {
        const sp = st.splashes[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 0.16 * dt;
        sp.alpha -= 0.032 * dt;
        if (sp.alpha <= 0) {
          st.splashes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(0.8, sp.r), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Fishing line & glowing golden hook
      ctx.save();
      ctx.strokeStyle = st.hookState === 'bite_pause' ? '#fde047' : 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = st.hookState === 'bite_pause' ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(st.hookX, 0);
      ctx.lineTo(st.hookX, st.hookY);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(st.hookX, st.hookY + 5, 6.5, 0, Math.PI * 1.38);
      ctx.stroke();

      if (st.hookState === 'bite_pause') {
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('ติดเบ็ด!', st.hookX, Math.max(22, st.hookY - 14));
      } else if (st.hookState === 'idle' && !st.finished) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(st.hookX, st.hookY + 13);
        ctx.lineTo(st.hookX, POND_H - 12);
        ctx.stroke();
      }
      ctx.restore();

      // Floating score tags
      for (let i = st.tags.length - 1; i >= 0; i--) {
        const tg = st.tags[i];
        tg.y -= 0.95 * dt;
        tg.alpha -= 0.02 * dt;
        if (tg.alpha <= 0) {
          st.tags.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, tg.alpha);
        ctx.font = 'bold 18px monospace';
        ctx.fillStyle = tg.color;
        ctx.textAlign = 'center';
        ctx.fillText(tg.text, tg.x, tg.y);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, [roundId]);

  const castAtX = (targetX?: number) => {
    const st = stateRef.current;
    if (disabled || st.finished || st.hookState !== 'idle' || st.castsLeft <= 0) return;
    if (typeof targetX === 'number') {
      st.hookX = Math.max(36, Math.min(POND_W - 36, targetX));
    }
    st.castsLeft -= 1;
    st.hookState = 'dropping';
    setCastsLeft(st.castsLeft);
    setHookPhaseLabel('casting');
    soundEngine.ensureContext();
    soundEngine.playFishingCast();
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.hookState !== 'idle' || st.finished) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * POND_W;
    st.hookX = Math.max(36, Math.min(POND_W - 36, x));
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * POND_W;
    castAtX(x);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Live HUD: Casts Remaining & Running Score */}
      <div className="mb-3 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/35 bg-[#0c1433] px-3.5 py-2.5 text-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-extrabold tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>ตกปลาคาร์ปนีออน · สระน้ำญี่ปุ่นยามค่ำคืน</span>
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-200">{statusMsg}</div>
        </div>
        <div className="flex items-center gap-3 font-mono-num">
          <div className="rounded-lg border border-sky-400/40 bg-[#070d24] px-2.5 py-1 text-sky-200">
            เบ็ดเหลือ: <strong className="text-white">{castsLeft}/{MAX_CASTS}</strong>
          </div>
          <div className="rounded-lg border border-amber-400/45 bg-[#1b1208] px-2.5 py-1 text-amber-300">
            แต้มสะสม: <strong>+{caughtScore.toLocaleString()}</strong> ({caughtCount} ตัว)
          </div>
        </div>
      </div>

      {/* Interactive Night Koi Pond Canvas */}
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-[#04081c] shadow-[0_16px_38px_rgba(0,0,0,0.85),0_0_24px_rgba(34,211,238,0.22)]">
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          className="block aspect-[580/280] w-full cursor-crosshair touch-none"
          aria-label="บ่อตกปลาคาร์ปนีออนยามค่ำคืน"
        />
      </div>

      {/* Fish Value Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
        <span className="rounded-lg border border-blue-400/35 bg-[#0d1638] px-2.5 py-1 text-blue-200">
          ปลาธรรมดา +50
        </span>
        <span className="rounded-lg border border-orange-400/40 bg-[#26140b] px-2.5 py-1 text-orange-200">
          ปลาทอง +100
        </span>
        <span className="rounded-lg border border-pink-400/45 bg-[#260b29] px-2.5 py-1 text-pink-200">
          ปลาคาร์ปหายาก +200
        </span>
        <span className="rounded-lg border border-amber-400/60 bg-[#2b1a07] px-2.5 py-1 text-amber-300">
          ปลามังกร +400 (สูงสุด +1,200/รอบ)
        </span>
      </div>

      {/* Glossy 3D Cast Button */}
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={disabled || hookPhaseLabel !== 'idle' || castsLeft <= 0}
          onClick={() => castAtX()}
          className="inline-flex min-h-[50px] min-w-[230px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border-2 border-cyan-200 bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 px-7 py-2.5 text-sm font-black text-zinc-950 shadow-[0_5px_0_#1e3a8a,0_0_22px_rgba(34,211,238,0.42)] transition-transform hover:brightness-110 active:translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Anchor className="h-4 w-4" />
          {castsLeft <= 0
            ? 'กำลังสรุปคะแนน...'
            : hookPhaseLabel === 'bite'
              ? 'กำลังดึงปลาขึ้นเบ็ด!'
              : hookPhaseLabel === 'casting'
                ? 'กำลังปล่อยเบ็ด...'
                : `เหวี่ยงเบ็ดจับปลา (เหลือ ${castsLeft})`}
        </button>
      </div>
    </div>
  );
}

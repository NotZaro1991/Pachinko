import React, { useEffect, useRef, useState } from 'react';
import { Anchor } from 'lucide-react';
import { soundEngine } from '../../game/SoundEngine';
import type { FreeGameTier, MiniGameModuleProps } from '../types';

interface FishEntity {
  id: number;
  name: string;
  x: number;
  y: number;
  vx: number;
  radiusX: number;
  radiusY: number;
  points: number;
  bodyColor: string;
  finColor: string;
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

interface FloatingTag {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

const POND_W = 560;
const POND_H = 260;
const MAX_CASTS = 5;
const MAX_FISHING_POINTS = 1200;

function spawnFishRoster(): FishEntity[] {
  const templates = [
    { name: 'ปลาคาร์ปทองคำ', y: 118, speed: 2.2, rx: 24, ry: 12, points: 250, bodyColor: '#fbbf24', finColor: '#fef08a' },
    { name: 'ปลามังกรนีออน', y: 162, speed: 1.9, rx: 22, ry: 11, points: 180, bodyColor: '#22d3ee', finColor: '#a5f3fc' },
    { name: 'ปลาคริสตัลม่วง', y: 204, speed: 1.65, rx: 20, ry: 10, points: 130, bodyColor: '#c084fc', finColor: '#f5d0fe' },
    { name: 'ปลาซากุระ', y: 138, speed: 1.45, rx: 18, ry: 9.5, points: 100, bodyColor: '#f472b6', finColor: '#fbcfe8' },
    { name: 'ปลาครามอาร์เคด', y: 184, speed: 1.35, rx: 17, ry: 9, points: 80, bodyColor: '#38bdf8', finColor: '#bae6fd' },
    { name: 'ปลาเงินนำโชค', y: 226, speed: 1.2, rx: 16, ry: 8.5, points: 60, bodyColor: '#93c5fd', finColor: '#e0f2fe' },
  ];

  return templates.map((t, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    return {
      id: idx + 1,
      name: t.name,
      x: 60 + idx * 82,
      y: t.y,
      vx: t.speed * dir,
      radiusX: t.rx,
      radiusY: t.ry,
      points: t.points,
      bodyColor: t.bodyColor,
      finColor: t.finColor,
      caught: false,
      phase: idx * 1.1,
    };
  });
}

export function LuckyFishingGame({ roundId, disabled, onComplete }: MiniGameModuleProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [castsLeft, setCastsLeft] = useState(MAX_CASTS);
  const [caughtScore, setCaughtScore] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [hookBusy, setHookBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    'คลิกหรือแตะบนบ่อเพื่อเหวี่ยงเบ็ดจับปลาคาร์ปนีออน (5 ครั้ง)'
  );

  const stateRef = useRef({
    fishes: spawnFishRoster(),
    ripples: [] as RippleFx[],
    tags: [] as FloatingTag[],
    hookState: 'idle' as 'idle' | 'dropping' | 'reeling',
    hookX: POND_W / 2,
    hookY: 28,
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
      tags: [],
      hookState: 'idle',
      hookX: POND_W / 2,
      hookY: 28,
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
    setHookBusy(false);
    setStatusMsg('คลิกหรือแตะบนบ่อเพื่อเหวี่ยงเบ็ดจับปลาคาร์ปนีออน (5 ครั้ง)');

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = POND_W * dpr;
    canvas.height = POND_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const triggerFinish = (finalRawScore: number, totalFish: number) => {
      if (stateRef.current.finished) return;
      stateRef.current.finished = true;
      const awarded = Math.min(MAX_FISHING_POINTS, Math.max(60, finalRawScore));
      const tier: FreeGameTier =
        awarded >= 650 ? 'jackpot' : awarded >= 360 ? 'great' : awarded >= 180 ? 'good' : 'normal';
      const summary =
        totalFish > 0
          ? `ตกปลาสำเร็จ ${totalFish} ตัว รวม +${awarded} แต้ม`
          : 'โบนัสปลอบใจนักตกปลา (+60 แต้ม)';

      finishTimerRef.current = window.setTimeout(() => {
        onCompleteRef.current({
          roundId,
          gameId: 'lucky_fishing',
          gameTitle: 'Lucky Fishing · ตกปลาคาร์ปนีออน',
          points: awarded,
          tier,
          summary,
          detail: `ใช้เบ็ดครบ ${MAX_CASTS} ครั้ง · จับได้ ${totalFish} ตัว`,
          createdAtMs: Date.now(),
        });
      }, 450);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(2, Math.max(0.25, (now - lastTs) / 16.67));
      lastTs = now;

      const st = stateRef.current;
      st.time += 0.04 * dt;

      // Update fishes (delta-time normalized for 60Hz/120Hz/144Hz monitors)
      for (const f of st.fishes) {
        if (f.caught) continue;
        f.x += f.vx * dt;
        if (f.x > POND_W + 34 && f.vx > 0) f.x = -34;
        if (f.x < -34 && f.vx < 0) f.x = POND_W + 34;
      }

      // Update hook movement
      if (st.hookState === 'dropping') {
        st.hookY += 7.2 * dt;
        for (const f of st.fishes) {
          if (f.caught) continue;
          const dx = st.hookX - f.x;
          const dy = st.hookY - f.y;
          if (Math.abs(dx) <= f.radiusX + 12 && Math.abs(dy) <= f.radiusY + 12) {
            f.caught = true;
            st.snaggedFish = f;
            st.hookState = 'reeling';
            st.ripples.push({ x: f.x, y: f.y, r: 8, alpha: 0.9, color: f.bodyColor });
            soundEngine.playGateHit(f.points >= 180 ? 'super' : 'normal');
            break;
          }
        }
        if (st.hookState === 'dropping' && st.hookY >= POND_H - 18) {
          st.hookState = 'reeling';
          st.ripples.push({ x: st.hookX, y: POND_H - 18, r: 6, alpha: 0.6, color: '#38bdf8' });
        }
      } else if (st.hookState === 'reeling') {
        st.hookY -= 8.4 * dt;
        if (st.snaggedFish) {
          st.snaggedFish.x = st.hookX;
          st.snaggedFish.y = st.hookY + 10;
        }
        if (st.hookY <= 28) {
          st.hookY = 28;
          st.hookState = 'idle';
          setHookBusy(false);

          if (st.snaggedFish) {
            const caught = st.snaggedFish;
            st.score = Math.min(MAX_FISHING_POINTS, st.score + caught.points);
            st.caughtCount += 1;
            setCaughtScore(st.score);
            setCaughtCount(st.caughtCount);
            setStatusMsg(`ตกได้ ${caught.name}! +${caught.points} แต้ม`);
            st.tags.push({
              x: st.hookX,
              y: 56,
              text: `+${caught.points}`,
              color: caught.bodyColor,
              alpha: 1,
            });
            caught.caught = false;
            caught.x = caught.vx > 0 ? -36 : POND_W + 36;
            caught.y = 112 + Math.random() * 116;
            st.snaggedFish = null;
          } else {
            setStatusMsg(
              st.castsLeft > 0 ? 'พลาดนิดเดียว! เล็งจังหวะเหวี่ยงเบ็ดใหม่อีกครั้ง' : 'ครบ 5 ครั้งแล้ว!'
            );
          }

          if (st.castsLeft <= 0 && !st.finished) {
            triggerFinish(st.score, st.caughtCount);
          }
        }
      }

      // Draw Solid Opaque Japanese Neon Koi Pond
      const bg = ctx.createLinearGradient(0, 0, 0, POND_H);
      bg.addColorStop(0, '#0c1535');
      bg.addColorStop(0.28, '#0b1e46');
      bg.addColorStop(1, '#070c22');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, POND_W, POND_H);

      // Subtle glowing water surface line
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 62);
      for (let x = 0; x <= POND_W; x += 28) {
        ctx.lineTo(x, 62 + Math.sin(st.time * 1.4 + x * 0.04) * 2.5);
      }
      ctx.stroke();

      // Draw ripples
      for (let i = st.ripples.length - 1; i >= 0; i--) {
        const rp = st.ripples[i];
        rp.r += 1.8 * dt;
        rp.alpha -= 0.032 * dt;
        if (rp.alpha <= 0) {
          st.ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw swimming & snagged fishes
      for (const f of st.fishes) {
        const facingRight = f.vx >= 0;
        const tailWag = Math.sin(st.time * 4.5 + f.phase) * 4.5;
        ctx.save();
        ctx.translate(f.x, f.y);
        if (!facingRight) ctx.scale(-1, 1);

        ctx.fillStyle = f.finColor;
        ctx.beginPath();
        ctx.moveTo(-f.radiusX + 2, 0);
        ctx.lineTo(-f.radiusX - 11, -f.radiusY * 0.75 + tailWag * 0.6);
        ctx.lineTo(-f.radiusX - 11, f.radiusY * 0.75 + tailWag * 0.6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = f.bodyColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, f.radiusX, f.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.ellipse(3, -3, f.radiusX * 0.45, f.radiusY * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090714';
        ctx.beginPath();
        ctx.arc(f.radiusX * 0.55, -2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = f.finColor;
        ctx.textAlign = 'center';
        ctx.fillText(`+${f.points}`, f.x, f.y - f.radiusY - 5);
        ctx.restore();
      }

      // Draw fishing line & glowing golden hook
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(st.hookX, 0);
      ctx.lineTo(st.hookX, st.hookY);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(st.hookX, st.hookY + 5, 6, 0, Math.PI * 1.35);
      ctx.stroke();

      if (st.hookState === 'idle' && !st.finished) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(st.hookX, st.hookY + 12);
        ctx.lineTo(st.hookX, POND_H - 12);
        ctx.stroke();
      }
      ctx.restore();

      // Floating score tags
      for (let i = st.tags.length - 1; i >= 0; i--) {
        const tg = st.tags[i];
        tg.y -= 0.9 * dt;
        tg.alpha -= 0.022 * dt;
        if (tg.alpha <= 0) {
          st.tags.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = tg.alpha;
        ctx.font = 'bold 16px monospace';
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
    setHookBusy(true);
    soundEngine.ensureContext();
    soundEngine.playLaunch(0.5);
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
      <div className="mb-3 flex w-full max-w-xl flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-bold tracking-wider text-cyan-300">
            ตกปลาคาร์ปนีออนนำโชค
          </span>
          <div className="text-[11px] text-zinc-300">{statusMsg}</div>
        </div>
        <div className="flex items-center gap-3 font-mono-num">
          <span className="text-sky-200">
            เบ็ดเหลือ: <strong>{castsLeft}/{MAX_CASTS}</strong>
          </span>
          <span className="text-amber-300">
            สะสม: <strong>+{caughtScore}</strong> ({caughtCount} ตัว)
          </span>
        </div>
      </div>

      <div className="w-full max-w-xl overflow-hidden rounded-2xl border-2 border-cyan-400/45 bg-[#070c22] shadow-[0_14px_34px_rgba(0,0,0,0.82)]">
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          className="block aspect-[560/260] w-full cursor-crosshair touch-none"
          aria-label="บ่อตกปลาคาร์ปนีออน"
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={disabled || hookBusy || castsLeft <= 0}
          onClick={() => castAtX()}
          className="inline-flex min-h-[46px] min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-cyan-200/75 bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-black text-zinc-950 shadow-[0_8px_20px_rgba(34,211,238,0.35)] transition-transform hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Anchor className="h-4 w-4" />
          {castsLeft <= 0
            ? 'กำลังสรุปคะแนน...'
            : hookBusy
              ? 'กำลังดึงเบ็ด...'
              : `เหวี่ยงเบ็ดจับปลา (เหลือ ${castsLeft})`}
        </button>
      </div>
    </div>
  );
}

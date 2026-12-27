import type { EnvironmentWorldId } from '../types/game';

interface AquariumFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number; // 0.35 (far) to 1.0 (near)
  bodyColor: string;
  finColor: string;
  stripeColor: string;
  phase: number;
  turnTimer: number;
  kind: 'koi' | 'tropical' | 'angelfish';
}

interface SchoolFish {
  offsetX: number;
  offsetY: number;
  size: number;
  phase: number;
}

interface FishSchool {
  x: number;
  y: number;
  vx: number;
  baseY: number;
  color: string;
  depth: number;
  members: SchoolFish[];
}

interface GiantSilhouette {
  x: number;
  y: number;
  vx: number;
  scale: number;
  phase: number;
  kind: 'giant_koi' | 'manta' | 'turtle';
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobblePhase: number;
  wobbleAmp: number;
  depth: number;
}

interface KelpStrand {
  xFrac: number;
  height: number;
  segments: number;
  phase: number;
  hue: string;
  depth: number;
}

interface SakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  depth: number;
  color: string;
}

interface FloatingCrystal {
  xFrac: number;
  yFrac: number;
  size: number;
  depth: number;
  bobPhase: number;
  rot: number;
  vRot: number;
  hue: string;
}

interface EnergyOrb {
  angle: number;
  radiusFrac: number;
  speed: number;
  size: number;
  color: string;
}

interface FestivalLantern {
  xFrac: number;
  yFrac: number;
  scale: number;
  swayPhase: number;
  depth: number;
  color: string;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface GoldCoinParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  spin: number;
  size: number;
  alpha: number;
}

interface TwinkleStar {
  xFrac: number;
  yFrac: number;
  r: number;
  phase: number;
}

export interface WorldMetadata {
  id: EnvironmentWorldId;
  name: string;
  japaneseName: string;
  subtitle: string;
  accentColor: string;
}

export const WORLD_METADATA: Record<EnvironmentWorldId, WorldMetadata> = {
  aquarium: {
    id: 'aquarium',
    name: 'ตู้ปลานีออน 3 มิติ',
    japaneseName: 'ネオン水槽 3D',
    subtitle: 'โลกใต้น้ำ 3 มิติ ปลาหลากสายพันธุ์ 8 ชนิด แมงกะพรุนเรืองแสง ปะการังนีออน และฟองอากาศ',
    accentColor: '#38bdf8',
  },
  sakura: {
    id: 'sakura',
    name: 'ศาลเจ้าซากุระ',
    japaneseName: '夜桜の社',
    subtitle: 'กลีบดอกซากุระปลิวไสวใต้แสงจันทร์และโคมไฟศาลเจ้าญี่ปุ่น',
    accentColor: '#ff3e9d',
  },
  ocean: {
    id: 'ocean',
    name: 'มหาสมุทรสีคราม',
    japaneseName: '蒼海の世界',
    subtitle: 'กระแสน้ำทะเลใส ฝูงปลาแนวปะการัง กระเบนราหู และเต่าทะเลแหวกว่าย',
    accentColor: '#10b981',
  },
  crystal: {
    id: 'crystal',
    name: 'ดินแดนคริสตัล',
    japaneseName: '幻想結晶界',
    subtitle: 'ผลึกคริสตัลลอยกลางอากาศ วงแหวนพลังงานเวทมนตร์ และละอองแสงระยิบระยับ',
    accentColor: '#a78bfa',
  },
  festival: {
    id: 'festival',
    name: 'เทศกาลโคมทอง',
    japaneseName: '黄金夏祭',
    subtitle: 'โคมไฟเทศกาลญี่ปุ่นแกว่งไกว ดอกไม้ไฟเฉลิมฉลอง และประกายทองคำ',
    accentColor: '#fbbf24',
  },
};

export const WORLD_ORDER: EnvironmentWorldId[] = [
  'aquarium',
  'sakura',
  'ocean',
  'crystal',
  'festival',
];

export class EnvironmentRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 800;
  private world: EnvironmentWorldId = 'aquarium';
  private intensity = 1;
  private reducedMotion = false;
  private celebrationBoost = 0;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private destroyed = false;

  // Aquarium & Ocean state
  private fish: AquariumFish[] = [];
  private schools: FishSchool[] = [];
  private giants: GiantSilhouette[] = [];
  private bubbles: Bubble[] = [];
  private kelp: KelpStrand[] = [];

  // Sakura state
  private petals: SakuraPetal[] = [];
  private stars: TwinkleStar[] = [];

  // Crystal state
  private crystals: FloatingCrystal[] = [];
  private orbs: EnergyOrb[] = [];

  // Festival state
  private lanterns: FestivalLantern[] = [];
  private fireworks: FireworkSpark[] = [];
  private fireworkTimer = 0;
  private coins: GoldCoinParticle[] = [];

  constructor(canvas: HTMLCanvasElement, initialWorld: EnvironmentWorldId) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context for EnvironmentRenderer');
    }
    this.ctx = context;
    this.world = initialWorld;
    this.resize();
    this.seedAllWorlds();
  }

  public setWorld(next: EnvironmentWorldId): void {
    this.world = next;
  }

  public setOptions(intensity: number, reducedMotion: boolean): void {
    this.intensity = Math.min(1.4, Math.max(0.25, intensity));
    this.reducedMotion = reducedMotion;
  }

  public triggerCelebration(strength = 1): void {
    this.celebrationBoost = Math.min(2.2, this.celebrationBoost + strength);
    // Burst extra fireworks & golden sparkles immediately
    const burstCount = this.world === 'festival' ? 3 : 2;
    for (let i = 0; i < burstCount; i++) {
      this.spawnFireworkBurst(
        this.width * (0.14 + Math.random() * 0.72),
        this.height * (0.14 + Math.random() * 0.4)
      );
    }
    // Emit celebratory bubble / sparkle rush
    for (let i = 0; i < 10; i++) {
      this.bubbles.push({
        x: Math.random() * this.width,
        y: this.height + Math.random() * 40,
        r: 2.5 + Math.random() * 5,
        vy: 55 + Math.random() * 75,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 12 + Math.random() * 14,
        depth: 0.5 + Math.random() * 0.5,
      });
    }
    if (this.bubbles.length > 90) {
      this.bubbles.splice(0, this.bubbles.length - 90);
    }
  }

  public resize(isStaticMobile = false): void {
    const isMobile = window.innerWidth < 768;
    // Static mobile backdrop only draws once on mount/world-change/resize, so use crisp DPR up to 1.5
    const dpr = isStaticMobile
      ? Math.min(window.devicePixelRatio || 1, 1.5)
      : isMobile
        ? 1
        : Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(480, window.innerHeight);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private seedAllWorlds(): void {
    const w = this.width;
    const h = this.height;

    // 1. Aquarium multi-directional colorful fish
    const fishPalettes = [
      { body: '#ff6b9d', fin: '#ffd166', stripe: '#fff1f2', kind: 'koi' as const },
      { body: '#38bdf8', fin: '#a5f3fc', stripe: '#0284c7', kind: 'tropical' as const },
      { body: '#fb923c', fin: '#fef08a', stripe: '#ffffff', kind: 'koi' as const },
      { body: '#c084fc', fin: '#f0abfc', stripe: '#e0e7ff', kind: 'angelfish' as const },
      { body: '#34d399', fin: '#fef08a', stripe: '#065f46', kind: 'tropical' as const },
      { body: '#f43f5e', fin: '#fda4af', stripe: '#fbbf24', kind: 'koi' as const },
    ];

    this.fish = Array.from({ length: 18 }, (_, i) => {
      const p = fishPalettes[i % fishPalettes.length];
      const depth = 0.42 + (i % 5) * 0.14;
      const dir = i % 2 === 0 ? 1 : -1;
      return {
        x: Math.random() * w,
        y: h * (0.12 + Math.random() * 0.74),
        vx: dir * (24 + Math.random() * 38) * depth,
        vy: (Math.random() - 0.5) * 14,
        size: (11 + Math.random() * 11) * depth,
        depth,
        bodyColor: p.body,
        finColor: p.fin,
        stripeColor: p.stripe,
        phase: Math.random() * Math.PI * 2,
        turnTimer: 2 + Math.random() * 5,
        kind: p.kind,
      };
    });

    // Periodic synchronized fish schools
    this.schools = [
      this.createSchool(-120, h * 0.24, 58, '#7dd3fc', 0.65, 11),
      this.createSchool(w + 180, h * 0.58, -46, '#fda4af', 0.55, 9),
      this.createSchool(-260, h * 0.76, 66, '#fde047', 0.72, 10),
    ];

    // Deep background giant fish / manta ray / sea turtle silhouettes
    this.giants = [
      { x: -180, y: h * 0.34, vx: 22, scale: 1.25, phase: 0, kind: 'giant_koi' },
      { x: w + 220, y: h * 0.62, vx: -18, scale: 1.0, phase: 2.1, kind: 'giant_koi' },
      { x: -240, y: h * 0.28, vx: 28, scale: 1.15, phase: 0.7, kind: 'manta' },
      { x: w + 180, y: h * 0.52, vx: -20, scale: 0.9, phase: 1.4, kind: 'turtle' },
      { x: -140, y: h * 0.72, vx: 16, scale: 0.78, phase: 3.2, kind: 'turtle' },
    ];

    // Rising translucent air bubbles
    this.bubbles = Array.from({ length: 52 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.6 + Math.random() * 5.2,
      vy: 22 + Math.random() * 44,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleAmp: 6 + Math.random() * 14,
      depth: 0.4 + Math.random() * 0.6,
    }));

    // Swaying aquatic kelp & coral silhouettes across bottom corners
    this.kelp = Array.from({ length: 24 }, (_, i) => ({
      xFrac: (i + 0.3 + Math.random() * 0.4) / 24,
      height: 75 + Math.random() * 135,
      segments: 7,
      phase: Math.random() * Math.PI * 2,
      hue: i % 3 === 0 ? '#0d9488' : i % 3 === 1 ? '#0369a1' : '#be185d',
      depth: 0.45 + (i % 3) * 0.25,
    }));

    // 2. Sakura World parallax petals & stars
    const petalColors = ['#fbcfe8', '#f9a8d4', '#ff6bb5', '#fce7f3', '#fde68a'];
    this.petals = Array.from({ length: 64 }, (_, i) => {
      const depth = 0.35 + (i % 4) * 0.2;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (16 + Math.random() * 28) * depth,
        vy: (18 + Math.random() * 26) * depth,
        size: (4.5 + Math.random() * 6.5) * depth,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.2,
        swayPhase: Math.random() * Math.PI * 2,
        depth,
        color: petalColors[i % petalColors.length],
      };
    });

    this.stars = Array.from({ length: 68 }, () => ({
      xFrac: Math.random(),
      yFrac: Math.random() * 0.62,
      r: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));

    // 3. Magic Crystal World floating shards & arcane orbiters
    const crystalHues = ['#a78bfa', '#38bdf8', '#c084fc', '#60a5fa', '#e879f9'];
    this.crystals = Array.from({ length: 16 }, (_, i) => ({
      xFrac: i < 8 ? 0.04 + (i % 4) * 0.075 : 0.72 + (i % 4) * 0.075,
      yFrac: 0.14 + Math.random() * 0.72,
      size: 16 + Math.random() * 26,
      depth: 0.45 + (i % 3) * 0.25,
      bobPhase: Math.random() * Math.PI * 2,
      rot: (Math.random() - 0.5) * 0.5,
      vRot: (Math.random() - 0.5) * 0.22,
      hue: crystalHues[i % crystalHues.length],
    }));

    this.orbs = Array.from({ length: 34 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 34,
      radiusFrac: 0.16 + Math.random() * 0.34,
      speed: (i % 2 === 0 ? 1 : -1) * (0.14 + Math.random() * 0.24),
      size: 1.8 + Math.random() * 3.5,
      color: i % 2 === 0 ? '#c084fc' : '#38bdf8',
    }));

    // 4. Golden Festival swaying Japanese lanterns & celebratory coins
    const lanternColors = ['#ef4444', '#f59e0b', '#fb7185', '#fbbf24'];
    this.lanterns = Array.from({ length: 14 }, (_, i) => ({
      xFrac: i < 7 ? 0.04 + i * 0.042 : 0.68 + (i - 7) * 0.045,
      yFrac: 0.1 + (i % 3) * 0.12,
      scale: 0.7 + (i % 3) * 0.22,
      swayPhase: Math.random() * Math.PI * 2,
      depth: 0.5 + (i % 3) * 0.25,
      color: lanternColors[i % lanternColors.length],
    }));

    this.coins = Array.from({ length: 28 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vy: 20 + Math.random() * 34,
      vx: (Math.random() - 0.5) * 14,
      spin: Math.random() * Math.PI * 2,
      size: 4 + Math.random() * 4.5,
      alpha: 0.35 + Math.random() * 0.45,
    }));
  }

  private createSchool(
    x: number,
    y: number,
    vx: number,
    color: string,
    depth: number,
    count: number
  ): FishSchool {
    const members: SchoolFish[] = Array.from({ length: count }, (_, i) => ({
      offsetX: (Math.random() - 0.5) * 95 - i * (vx > 0 ? 9 : -9),
      offsetY: (Math.random() - 0.5) * 44,
      size: (5 + Math.random() * 3.2) * depth,
      phase: Math.random() * Math.PI * 2,
    }));
    return { x, y, vx, baseY: y, color, depth, members };
  }

  private spawnFireworkBurst(x: number, y: number): void {
    const palettes = ['#fbbf24', '#ff3e9d', '#38bdf8', '#a78bfa', '#34d399', '#fb7185'];
    const color = palettes[Math.floor(Math.random() * palettes.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const speed = 55 + Math.random() * 115;
      this.fireworks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.65,
        color,
        size: 1.8 + Math.random() * 2.2,
      });
    }
    if (this.fireworks.length > 220) {
      this.fireworks.splice(0, this.fireworks.length - 220);
    }
  }

  private update(dt: number): void {
    const speedScale = this.reducedMotion ? 0.12 : 1 + this.celebrationBoost * 0.45;
    const step = dt * speedScale;
    this.elapsed += step;
    if (this.celebrationBoost > 0) {
      this.celebrationBoost = Math.max(0, this.celebrationBoost - dt * 0.65);
    }

    const w = this.width;
    const h = this.height;

    if (this.world === 'aquarium' || this.world === 'ocean') {
      // Multi-directional fish AI with independent turning & vertical bobbing
      for (const f of this.fish) {
        f.phase += step * (5.2 + f.depth * 2.5);
        f.turnTimer -= step;
        if (f.turnTimer <= 0) {
          f.turnTimer = 2.5 + Math.random() * 4.5;
          f.vy = (Math.random() - 0.5) * 26;
          if (Math.random() < 0.24) {
            f.vx = -f.vx;
          }
        }
        f.x += f.vx * step;
        f.y += (f.vy + Math.sin(f.phase * 0.45) * 10) * step;

        if (f.x > w + 70) f.x = -70;
        if (f.x < -70) f.x = w + 70;
        if (f.y < h * 0.1) f.vy = Math.abs(f.vy) + 8;
        if (f.y > h * 0.86) f.vy = -Math.abs(f.vy) - 8;
      }

      // Synchronized passing schools
      for (const sc of this.schools) {
        sc.x += sc.vx * step;
        sc.y = sc.baseY + Math.sin(this.elapsed * 1.1 + sc.baseY) * 24;
        if (sc.vx > 0 && sc.x > w + 260) {
          sc.x = -260;
          sc.baseY = h * (0.16 + Math.random() * 0.65);
        } else if (sc.vx < 0 && sc.x < -260) {
          sc.x = w + 260;
          sc.baseY = h * (0.16 + Math.random() * 0.65);
        }
      }

      // Large deep-layer sea creatures (Giant Koi in Aquarium, Manta & Sea Turtles in Ocean)
      for (const g of this.giants) {
        g.phase += step * 2.4;
        g.x += g.vx * step;
        g.y += Math.sin(g.phase * 0.6) * 8 * step;
        if (g.vx > 0 && g.x > w + 280) g.x = -280;
        if (g.vx < 0 && g.x < -280) g.x = w + 280;
      }

      // Rising air bubbles
      for (const b of this.bubbles) {
        b.y -= b.vy * step;
        b.wobblePhase += step * 2.2;
        if (b.y < -20) {
          b.y = h + 15 + Math.random() * 50;
          b.x = Math.random() * w;
        }
      }
    } else if (this.world === 'sakura') {
      for (const p of this.petals) {
        p.swayPhase += step * 2.1;
        p.x += (p.vx + Math.sin(p.swayPhase) * 20) * step;
        p.y += p.vy * step;
        p.rot += p.vRot * step;
        if (p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        if (p.x > w + 25) p.x = -25;
      }
    } else if (this.world === 'crystal') {
      for (const c of this.crystals) {
        c.bobPhase += step * 1.3;
        c.rot += c.vRot * step;
      }
      for (const orb of this.orbs) {
        orb.angle += orb.speed * step;
      }
    } else if (this.world === 'festival') {
      this.fireworkTimer -= step;
      if (this.fireworkTimer <= 0 && !this.reducedMotion) {
        this.fireworkTimer = this.celebrationBoost > 0.2 ? 0.55 : 1.45 + Math.random() * 1.2;
        const side = Math.random() < 0.5 ? 0.08 + Math.random() * 0.24 : 0.68 + Math.random() * 0.24;
        this.spawnFireworkBurst(w * side, h * (0.14 + Math.random() * 0.38));
      }
      for (const c of this.coins) {
        c.y += c.vy * step;
        c.x += c.vx * step;
        c.spin += step * 4.5;
        if (c.y > h + 15) {
          c.y = -15;
          c.x = Math.random() * w;
        }
      }
    }

    // Update celebration fireworks in all worlds (visible on big wins too!)
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life += dt;
      if (fw.life >= fw.maxLife) {
        this.fireworks.splice(i, 1);
        continue;
      }
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.vy += 88 * dt;
      fw.vx *= 0.985;
    }
  }

  private drawAquariumOrOcean(isOcean: boolean): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep Ocean / Aquarium Water Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isOcean) {
      grad.addColorStop(0, '#042f3e');
      grad.addColorStop(0.38, '#041d2e');
      grad.addColorStop(0.75, '#03111f');
      grad.addColorStop(1, '#020710');
    } else {
      grad.addColorStop(0, '#07223a');
      grad.addColorStop(0.4, '#061529');
      grad.addColorStop(0.78, '#060c1a');
      grad.addColorStop(1, '#04060d');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Volumetric Sunbeams / Underwater Caustics Rays
    ctx.save();
    const rayCount = isOcean ? 8 : 6;
    for (let i = 0; i < rayCount; i++) {
      const baseX = (w / (rayCount - 1)) * i + Math.sin(this.elapsed * 0.45 + i * 1.4) * 55;
      const spread = 68 + Math.sin(this.elapsed * 0.8 + i) * 20;
      const rayGrad = ctx.createLinearGradient(baseX, 0, baseX + 80, h * 0.82);
      const alpha = (isOcean ? 0.13 : 0.1) * this.intensity;
      rayGrad.addColorStop(0, isOcean ? `rgba(125, 249, 255, ${alpha})` : `rgba(56, 189, 248, ${alpha})`);
      rayGrad.addColorStop(0.55, isOcean ? `rgba(52, 211, 153, ${alpha * 0.45})` : `rgba(14, 165, 233, ${alpha * 0.4})`);
      rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - spread * 0.35, 0);
      ctx.lineTo(baseX + spread * 0.35, 0);
      ctx.lineTo(baseX + spread * 1.65, h * 0.88);
      ctx.lineTo(baseX - spread * 0.45, h * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Animated Top Water Surface Ripple Wave
    ctx.save();
    ctx.strokeStyle = isOcean
      ? `rgba(167, 243, 208, ${0.26 * this.intensity})`
      : `rgba(125, 211, 252, ${0.22 * this.intensity})`;
    ctx.lineWidth = 2;
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 28) {
        const y =
          22 +
          layer * 14 +
          Math.sin(x * 0.011 + this.elapsed * (1.5 + layer * 0.4) + layer) * (7 + layer * 3);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 4. Deep Background Silhouettes (Giant Koi in Aquarium; Manta Rays & Sea Turtles in Ocean)
    for (const g of this.giants) {
      if (!isOcean && g.kind !== 'giant_koi') continue;
      if (isOcean && g.kind === 'giant_koi') continue;

      ctx.save();
      ctx.translate(g.x, g.y);
      const facing = g.vx >= 0 ? 1 : -1;
      ctx.scale(facing * g.scale, g.scale);

      if (g.kind === 'giant_koi') {
        const tailWag = Math.sin(g.phase) * 14;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.14 * this.intensity})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 74, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        // Flowing tail
        ctx.beginPath();
        ctx.moveTo(-62, 0);
        ctx.quadraticCurveTo(-92, -26 + tailWag, -112, -22 + tailWag);
        ctx.quadraticCurveTo(-94, 0 + tailWag * 0.5, -112, 24 + tailWag);
        ctx.quadraticCurveTo(-92, 26 + tailWag, -62, 0);
        ctx.fill();
        // Subtle glowing dorsal shimmer
        ctx.fillStyle = `rgba(253, 224, 71, ${0.09 * this.intensity})`;
        ctx.beginPath();
        ctx.ellipse(14, -4, 30, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (g.kind === 'manta') {
        const flap = Math.sin(g.phase * 1.1) * 22;
        ctx.fillStyle = `rgba(52, 211, 153, ${0.18 * this.intensity})`;
        ctx.beginPath();
        ctx.moveTo(58, 0);
        ctx.quadraticCurveTo(10, -56 - flap, -22, -46 - flap);
        ctx.quadraticCurveTo(-34, -10, -45, 0);
        ctx.quadraticCurveTo(-34, 10, -22, 46 + flap);
        ctx.quadraticCurveTo(10, 56 + flap, 58, 0);
        ctx.fill();
        // Long whip tail
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.18 * this.intensity})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-42, 0);
        ctx.quadraticCurveTo(-86, flap * 0.3, -125, -flap * 0.25);
        ctx.stroke();
      } else {
        // Swimming Sea Turtle
        const stroke = Math.sin(g.phase * 1.3) * 14;
        ctx.fillStyle = `rgba(110, 231, 183, ${0.2 * this.intensity})`;
        // Shell
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.ellipse(38, 0, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Flippers
        ctx.beginPath();
        ctx.ellipse(10, -22 - stroke * 0.4, 16, 6, -0.55, 0, Math.PI * 2);
        ctx.ellipse(10, 22 + stroke * 0.4, 16, 6, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Swaying Aquatic Plants, Kelp & Coral Reef Silhouette at Bottom
    ctx.save();
    for (const k of this.kelp) {
      const baseX = k.xFrac * w;
      const sway = Math.sin(this.elapsed * 1.25 + k.phase) * 18 * k.depth;
      ctx.strokeStyle = k.hue;
      ctx.globalAlpha = 0.26 * k.depth * this.intensity;
      ctx.lineWidth = 5 * k.depth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, h + 10);
      ctx.quadraticCurveTo(
        baseX + sway * 0.6,
        h - k.height * 0.55,
        baseX + sway,
        h - k.height
      );
      ctx.stroke();

      // Coral bulb tips for aquarium richness
      if (!isOcean && k.hue === '#be185d') {
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(baseX + sway, h - k.height, 4.5 * k.depth, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 6. Synchronized Passing Fish Schools
    for (const sc of this.schools) {
      const dir = sc.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.fillStyle = sc.color;
      ctx.globalAlpha = 0.45 * sc.depth * this.intensity;
      for (const m of sc.members) {
        const fx = sc.x + m.offsetX;
        const fy = sc.y + m.offsetY + Math.sin(this.elapsed * 4 + m.phase) * 3;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * 1.35, m.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-m.size * 1.1, 0);
        ctx.lineTo(-m.size * 1.9, -m.size * 0.6);
        ctx.lineTo(-m.size * 1.9, m.size * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 7. Hero Multi-Directional Colorful Aquarium / Reef Fish
    for (const f of this.fish) {
      const dir = f.vx >= 0 ? 1 : -1;
      const tailFlick = Math.sin(f.phase) * f.size * 0.34;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(dir, 1);
      ctx.globalAlpha = (0.52 + f.depth * 0.36) * Math.min(1, this.intensity);

      // Tail fin
      ctx.fillStyle = f.finColor;
      ctx.beginPath();
      ctx.moveTo(-f.size * 0.8, 0);
      ctx.lineTo(-f.size * 1.75, -f.size * 0.65 + tailFlick);
      ctx.lineTo(-f.size * 1.5, tailFlick * 0.3);
      ctx.lineTo(-f.size * 1.75, f.size * 0.65 + tailFlick);
      ctx.closePath();
      ctx.fill();

      // Body
      ctx.fillStyle = f.bodyColor;
      ctx.beginPath();
      if (f.kind === 'angelfish') {
        ctx.moveTo(f.size * 1.15, 0);
        ctx.lineTo(-f.size * 0.2, -f.size * 1.05);
        ctx.lineTo(-f.size * 0.95, 0);
        ctx.lineTo(-f.size * 0.2, f.size * 1.05);
        ctx.closePath();
      } else {
        ctx.ellipse(0, 0, f.size * 1.15, f.size * 0.55, 0, 0, Math.PI * 2);
      }
      ctx.fill();

      // Decorative stripe & shimmering eye
      ctx.fillStyle = f.stripeColor;
      ctx.globalAlpha *= 0.65;
      ctx.fillRect(-f.size * 0.15, -f.size * 0.45, f.size * 0.28, f.size * 0.9);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#050508';
      ctx.beginPath();
      ctx.arc(f.size * 0.58, -f.size * 0.1, Math.max(1.3, f.size * 0.12), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Rising Translucent Air Bubbles with Specular Glint
    ctx.save();
    for (const b of this.bubbles) {
      const bx = b.x + Math.sin(b.wobblePhase) * b.wobbleAmp;
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.42 * b.depth * this.intensity})`;
      ctx.fillStyle = `rgba(186, 230, 253, ${0.1 * b.depth * this.intensity})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${0.65 * b.depth * this.intensity})`;
      ctx.beginPath();
      ctx.arc(bx - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.7, b.r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSakuraWorld(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Deep Japanese moonlit night sky
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#13071d');
    grad.addColorStop(0.5, '#1e0b2b');
    grad.addColorStop(1, '#090510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = (0.35 + 0.55 * Math.abs(Math.sin(this.elapsed * 1.4 + s.phase))) * this.intensity;
      ctx.fillStyle = `rgba(255, 241, 242, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.xFrac * w, s.yFrac * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luminous full moon on upper right
    const moonX = w * 0.84;
    const moonY = h * 0.18;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 130);
    moonHalo.addColorStop(0, `rgba(255, 228, 230, ${0.42 * this.intensity})`);
    moonHalo.addColorStop(0.4, `rgba(244, 114, 182, ${0.18 * this.intensity})`);
    moonHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 245, 247, 0.85)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Swaying Sakura Tree Boughs framing left & right edges
    const breeze = Math.sin(this.elapsed * 1.2) * 14;
    const drawBough = (originX: number, dir: number) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(42, 18, 40, 0.9)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(originX, h * 0.25);
      ctx.quadraticCurveTo(originX + dir * 120, h * 0.2 + breeze * 0.4, originX + dir * 240, h * 0.3 + breeze);
      ctx.stroke();

      // Blossom canopy clusters swaying in the wind
      const clusters = [
        [dir * 60, h * 0.2, 54],
        [dir * 135, h * 0.22 + breeze * 0.5, 62],
        [dir * 210, h * 0.28 + breeze, 48],
        [dir * 100, h * 0.13 + breeze * 0.3, 46],
      ];
      for (const [ox, cy, r] of clusters) {
        const g = ctx.createRadialGradient(originX + ox, cy, 4, originX + ox, cy, r);
        g.addColorStop(0, `rgba(255, 130, 195, ${0.38 * this.intensity})`);
        g.addColorStop(0.65, `rgba(219, 39, 119, ${0.16 * this.intensity})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(originX + ox, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    drawBough(-10, 1);
    drawBough(w + 10, -1);

    // Multi-depth drifting Sakura Petals
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = (0.45 + p.depth * 0.45) * Math.min(1, this.intensity);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.4, p.size * 0.7, p.size * 0.8, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.8, -p.size * 0.9, -p.size * 0.4, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCrystalWorld(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    grad.addColorStop(0, '#1e113a');
    grad.addColorStop(0.5, '#0f0a24');
    grad.addColorStop(1, '#05040d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Rotating sacred energy rings centered behind cabinet
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const ringRadii = [Math.min(w, h) * 0.28, Math.min(w, h) * 0.4, Math.min(w, h) * 0.52];
    ringRadii.forEach((rad, idx) => {
      ctx.save();
      ctx.rotate(this.elapsed * (idx % 2 === 0 ? 0.24 : -0.18) + idx);
      ctx.strokeStyle =
        idx % 2 === 0
          ? `rgba(167, 139, 250, ${0.22 * this.intensity})`
          : `rgba(56, 189, 248, ${0.2 * this.intensity})`;
      ctx.lineWidth = idx === 1 ? 2 : 1.3;
      ctx.setLineDash(idx === 1 ? [18, 12] : [6, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Orbiting magic particles
    for (const orb of this.orbs) {
      const r = Math.min(w, h) * orb.radiusFrac;
      const ox = Math.cos(orb.angle) * r * 1.25;
      const oy = Math.sin(orb.angle) * r;
      ctx.fillStyle = orb.color;
      ctx.globalAlpha = 0.55 * this.intensity;
      ctx.beginPath();
      ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Levitating faceted crystals on left & right wings
    for (const c of this.crystals) {
      const cx = c.xFrac * w;
      const cy = c.yFrac * h + Math.sin(c.bobPhase) * 14 * c.depth;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(c.rot);
      ctx.globalAlpha = (0.35 + c.depth * 0.35) * Math.min(1, this.intensity);
      ctx.fillStyle = c.hue;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -c.size);
      ctx.lineTo(c.size * 0.46, -c.size * 0.15);
      ctx.lineTo(c.size * 0.32, c.size * 0.85);
      ctx.lineTo(0, c.size);
      ctx.lineTo(-c.size * 0.32, c.size * 0.85);
      ctx.lineTo(-c.size * 0.46, -c.size * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawFestivalWorld(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Warm obsidian-crimson-gold night festival sky
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1b0912');
    grad.addColorStop(0.5, '#1a0c0a');
    grad.addColorStop(1, '#090608');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm golden ambient glow
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.25, 30, w * 0.5, h * 0.35, w * 0.55);
    glow.addColorStop(0, `rgba(251, 191, 36, ${0.18 * this.intensity})`);
    glow.addColorStop(0.55, `rgba(239, 68, 68, ${0.09 * this.intensity})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Swaying Japanese Chochin Lanterns
    for (const l of this.lanterns) {
      const lx = l.xFrac * w;
      const ly = l.yFrac * h;
      const sway = Math.sin(this.elapsed * 1.4 + l.swayPhase) * 0.1;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(sway);
      ctx.scale(l.scale, l.scale);

      // Soft lantern aura
      const aura = ctx.createRadialGradient(0, 26, 4, 0, 26, 46);
      aura.addColorStop(0, `rgba(251, 191, 36, ${0.42 * l.depth * this.intensity})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 26, 46, 0, Math.PI * 2);
      ctx.fill();

      // String
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 8);
      ctx.stroke();

      // Lantern body
      ctx.fillStyle = l.color;
      ctx.globalAlpha = 0.72 * l.depth;
      ctx.beginPath();
      ctx.ellipse(0, 26, 15, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gold caps
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-7, 6, 14, 3);
      ctx.fillRect(-7, 44, 14, 3);
      ctx.restore();
    }

    // Drifting golden festival sparkles & decorative coins
    for (const c of this.coins) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(Math.cos(c.spin), 1);
      ctx.fillStyle = `rgba(251, 191, 36, ${c.alpha * this.intensity})`;
      ctx.beginPath();
      ctx.arc(0, 0, c.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFireworks(): void {
    if (this.fireworks.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    for (const fw of this.fireworks) {
      const alpha = Math.max(0, 1 - fw.life / fw.maxLife) * Math.min(1, this.intensity);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fw.color;
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, fw.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private render(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
    if (this.world === 'aquarium') {
      this.drawAquariumOrOcean(false);
    } else if (this.world === 'ocean') {
      this.drawAquariumOrOcean(true);
    } else if (this.world === 'sakura') {
      this.drawSakuraWorld();
    } else if (this.world === 'crystal') {
      this.drawCrystalWorld();
    } else {
      this.drawFestivalWorld();
    }
    this.drawFireworks();
  }

  /**
   * Renders a single crisp static frame with zero animation loop (used on Mobile-only still backdrop).
   */
  public renderStaticFrame(): void {
    if (this.destroyed) return;
    this.elapsed = 1.6;
    this.celebrationBoost = 0;
    this.fireworks = [];
    this.render();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    let lastDrawTime = 0;
    const tick = (now: number) => {
      if (this.destroyed) return;
      const minFrameMs = this.width < 768 ? 33 : 0;
      if (now - lastDrawTime >= minFrameMs) {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        lastDrawTime = now;
        if (!document.hidden) {
          this.update(dt);
          this.render();
        }
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

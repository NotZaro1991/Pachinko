import * as THREE from 'three';

export type CachedTextureKey =
  | 'soft_glow'
  | 'bubble_ring'
  | 'sakura_petal'
  | 'caustic_pattern'
  | 'lantern_paper'
  | 'crystal_facet'
  | 'star_mote';

/**
 * Procedural Texture Cache:
 * Generates crisp, zero-404 CanvasTextures on demand and reuses them across scenes.
 * Explicitly sets SRGBColorSpace for albedo/emissive maps and cleans up on disposeAll().
 */
export class TextureCache {
  private readonly cache = new Map<CachedTextureKey, THREE.CanvasTexture>();
  private readonly sharedSet = new Set<THREE.Texture>();
  private maxAnisotropy = 4;

  public setMaxAnisotropy(anisotropy: number): void {
    this.maxAnisotropy = Math.max(1, Math.min(8, anisotropy));
  }

  public getSharedTextureSet(): Set<THREE.Texture> {
    return this.sharedSet;
  }

  public get(key: CachedTextureKey): THREE.CanvasTexture {
    const existing = this.cache.get(key);
    if (existing) return existing;

    const tex = this.createTexture(key);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.cache.set(key, tex);
    this.sharedSet.add(tex);
    return tex;
  }

  private createTexture(key: CachedTextureKey): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    const size = key === 'caustic_pattern' || key === 'lantern_paper' ? 256 : 128;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const half = size / 2;

    if (key === 'soft_glow') {
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
      grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.18)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    } else if (key === 'bubble_ring') {
      ctx.clearRect(0, 0, size, size);
      const grad = ctx.createRadialGradient(half, half, half * 0.25, half, half, half * 0.92);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
      grad.addColorStop(0.68, 'rgba(180, 240, 255, 0.22)');
      grad.addColorStop(0.88, 'rgba(255, 255, 255, 0.86)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.92, 0, Math.PI * 2);
      ctx.fill();
      // Specular crescent highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(half * 0.68, half * 0.62, size * 0.11, size * 0.06, -0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (key === 'sakura_petal') {
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(half, half);
      const grad = ctx.createLinearGradient(0, -half * 0.75, 0, half * 0.75);
      grad.addColorStop(0, '#fff5f9');
      grad.addColorStop(0.45, '#f9a8d4');
      grad.addColorStop(1, '#ec4899');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, half * 0.72);
      ctx.bezierCurveTo(half * 0.68, half * 0.35, half * 0.66, -half * 0.48, half * 0.18, -half * 0.74);
      ctx.lineTo(0, -half * 0.5);
      ctx.lineTo(-half * 0.18, -half * 0.74);
      ctx.bezierCurveTo(-half * 0.66, -half * 0.48, -half * 0.68, half * 0.35, 0, half * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (key === 'caustic_pattern') {
      ctx.fillStyle = '#07223a';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(120, 232, 255, 0.34)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 14; i++) {
        const cx = ((i * 53) % size);
        const cy = ((i * 89) % size);
        const r = 24 + (i % 5) * 14;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    } else if (key === 'lantern_paper') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#c2410c');
      grad.addColorStop(0.22, '#f59e0b');
      grad.addColorStop(0.5, '#fef08a');
      grad.addColorStop(0.78, '#f59e0b');
      grad.addColorStop(1, '#9a3412');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      // Subtle horizontal bamboo ribs
      ctx.strokeStyle = 'rgba(92, 28, 8, 0.28)';
      ctx.lineWidth = 2;
      for (let y = 18; y < size; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      return tex;
    } else if (key === 'crystal_facet') {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#e0e7ff');
      grad.addColorStop(0.4, '#8b5cf6');
      grad.addColorStop(0.75, '#38bdf8');
      grad.addColorStop(1, '#312e81');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 26, 0);
        ctx.lineTo(size - i * 18, size);
        ctx.stroke();
      }
    } else {
      // star_mote
      ctx.clearRect(0, 0, size, size);
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half * 0.9);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.78)');
      grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(half - 2, half * 0.15, 4, size * 0.7);
      ctx.fillRect(half * 0.15, half - 2, size * 0.7, 4);
    }

    return new THREE.CanvasTexture(canvas);
  }

  public disposeAll(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
    this.sharedSet.clear();
  }
}

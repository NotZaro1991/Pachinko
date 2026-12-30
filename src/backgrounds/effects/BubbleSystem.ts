import * as THREE from 'three';
import { SCRATCH_COLOR, SCRATCH_OBJECT } from './AmbientAnimation';

interface PooledBubble {
  x: number;
  y: number;
  z: number;
  speed: number;
  radius: number;
  phase: number;
  wobbleAmp: number;
}

export interface BubbleSystemConfig {
  maxCount: number;
  boundsX: [number, number];
  boundsY: [number, number];
  boundsZ: [number, number];
  tintColors: number[];
  opacity?: number;
}

/**
 * Pooled InstancedMesh Rising Bubble System (1 draw call for all aquatic bubbles):
 * - Smooth sinusoidal buoyancy drift with gentle horizontal wobble
 * - Automatically recycles bubbles at surface back to seabed emitters
 */
export class BubbleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly pool: PooledBubble[] = [];
  private readonly config: BubbleSystemConfig;
  private activeCount: number;

  constructor(config: BubbleSystemConfig) {
    this.config = config;
    this.activeCount = config.maxCount;

    const geo = new THREE.SphereGeometry(1, 12, 10);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xdff8ff,
      emissive: 0x164e63,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: config.opacity ?? 0.36,
      depthWrite: false,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, config.maxCount);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const [minX, maxX] = config.boundsX;
    const [minY, maxY] = config.boundsY;
    const [minZ, maxZ] = config.boundsZ;

    for (let i = 0; i < config.maxCount; i++) {
      const b: PooledBubble = {
        x: THREE.MathUtils.lerp(minX, maxX, Math.random()),
        y: THREE.MathUtils.lerp(minY, maxY, Math.random()),
        z: THREE.MathUtils.lerp(minZ, maxZ, Math.random()),
        speed: 0.65 + Math.random() * 1.15,
        radius: 0.08 + Math.random() * 0.2,
        phase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.22 + Math.random() * 0.35,
      };
      this.pool.push(b);

      SCRATCH_COLOR.setHex(config.tintColors[i % config.tintColors.length]);
      this.mesh.setColorAt(i, SCRATCH_COLOR);

      SCRATCH_OBJECT.position.set(b.x, b.y, b.z);
      SCRATCH_OBJECT.rotation.set(0, 0, 0);
      SCRATCH_OBJECT.scale.setScalar(b.radius);
      SCRATCH_OBJECT.updateMatrix();
      this.mesh.setMatrixAt(i, SCRATCH_OBJECT.matrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public setQualityMultiplier(multiplier: number): void {
    this.activeCount = Math.max(
      10,
      Math.min(this.config.maxCount, Math.round(this.config.maxCount * multiplier))
    );
    this.mesh.count = this.activeCount;
  }

  public update(dtSec: number, elapsed: number, speedMultiplier = 1): void {
    const [minX, maxX] = this.config.boundsX;
    const [minY, maxY] = this.config.boundsY;
    const step = dtSec * speedMultiplier;

    for (let i = 0; i < this.activeCount; i++) {
      const b = this.pool[i];
      b.y += b.speed * step;
      if (b.y > maxY) {
        b.y = minY;
        b.x = THREE.MathUtils.lerp(minX, maxX, Math.random());
      }
      const wobbleX = Math.sin(elapsed * 1.35 + b.phase) * b.wobbleAmp;
      const pulseScale = b.radius * (1 + Math.sin(elapsed * 2.1 + b.phase) * 0.08);
      SCRATCH_OBJECT.position.set(b.x + wobbleX, b.y, b.z);
      SCRATCH_OBJECT.rotation.set(0, 0, 0);
      SCRATCH_OBJECT.scale.set(pulseScale, pulseScale * 1.06, pulseScale);
      SCRATCH_OBJECT.updateMatrix();
      this.mesh.setMatrixAt(i, SCRATCH_OBJECT.matrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    if (Array.isArray(this.mesh.material)) {
      this.mesh.material.forEach((m) => m.dispose());
    } else {
      this.mesh.material.dispose();
    }
  }
}

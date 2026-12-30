import * as THREE from 'three';
import { SCRATCH_COLOR, SCRATCH_OBJECT } from './AmbientAnimation';

export type ParticleMotionMode = 'fall_sway' | 'rise_drift' | 'float_orbit';

export interface ParticleSystemConfig {
  maxCount: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  colors: number[];
  boundsX: [number, number];
  boundsY: [number, number];
  boundsZ: [number, number];
  speedRange: [number, number];
  scaleRange: [number, number];
  swayAmplitude: number;
  mode: ParticleMotionMode;
}

interface PooledParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  scale: number;
  phase: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  vRotZ: number;
}

/**
 * Pooled InstancedMesh Particle System (1 draw call for all particles!):
 * - Pre-allocates pool once at construction (zero runtime GC)
 * - Dynamically adjusts active instance count via `setQualityMultiplier()`
 * - Uses delta time for consistent gentle ambient motion at any framerate
 */
export class ParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly pool: PooledParticle[] = [];
  private readonly config: ParticleSystemConfig;
  private activeCount: number;

  constructor(config: ParticleSystemConfig) {
    this.config = config;
    this.activeCount = config.maxCount;
    this.mesh = new THREE.InstancedMesh(config.geometry, config.material, config.maxCount);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const [minX, maxX] = config.boundsX;
    const [minY, maxY] = config.boundsY;
    const [minZ, maxZ] = config.boundsZ;
    const [minS, maxS] = config.speedRange;
    const [minSc, maxSc] = config.scaleRange;

    for (let i = 0; i < config.maxCount; i++) {
      const p: PooledParticle = {
        x: THREE.MathUtils.lerp(minX, maxX, Math.random()),
        y: THREE.MathUtils.lerp(minY, maxY, Math.random()),
        z: THREE.MathUtils.lerp(minZ, maxZ, Math.random()),
        speed: THREE.MathUtils.lerp(minS, maxS, Math.random()),
        scale: THREE.MathUtils.lerp(minSc, maxSc, Math.random()),
        phase: Math.random() * Math.PI * 2,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        vRotX: (Math.random() - 0.5) * 0.9,
        vRotY: (Math.random() - 0.5) * 1.1,
        vRotZ: (Math.random() - 0.5) * 0.8,
      };
      this.pool.push(p);

      const hex = config.colors[i % config.colors.length];
      SCRATCH_COLOR.setHex(hex);
      this.mesh.setColorAt(i, SCRATCH_COLOR);

      SCRATCH_OBJECT.position.set(p.x, p.y, p.z);
      SCRATCH_OBJECT.rotation.set(p.rotX, p.rotY, p.rotZ);
      SCRATCH_OBJECT.scale.setScalar(p.scale);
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
      8,
      Math.min(this.config.maxCount, Math.round(this.config.maxCount * multiplier))
    );
    this.mesh.count = this.activeCount;
  }

  public update(dtSec: number, elapsed: number, speedMultiplier = 1): void {
    const [minX, maxX] = this.config.boundsX;
    const [minY, maxY] = this.config.boundsY;
    const { mode, swayAmplitude } = this.config;
    const stepScale = dtSec * speedMultiplier;

    for (let i = 0; i < this.activeCount; i++) {
      const p = this.pool[i];
      p.rotX += p.vRotX * stepScale;
      p.rotY += p.vRotY * stepScale;
      p.rotZ += p.vRotZ * stepScale;

      const sway = Math.sin(elapsed * 0.8 + p.phase) * swayAmplitude;

      if (mode === 'fall_sway') {
        p.y -= p.speed * stepScale;
        p.x += (sway * 0.45 + 0.35) * stepScale;
        if (p.y < minY) {
          p.y = maxY;
          p.x = THREE.MathUtils.lerp(minX, maxX, Math.random());
        }
        if (p.x > maxX) p.x = minX;
        if (p.x < minX) p.x = maxX;
      } else if (mode === 'rise_drift') {
        p.y += p.speed * stepScale;
        p.x += sway * 0.35 * stepScale;
        if (p.y > maxY) {
          p.y = minY;
          p.x = THREE.MathUtils.lerp(minX, maxX, Math.random());
        }
      } else {
        // float_orbit
        p.y += Math.sin(elapsed * 0.55 + p.phase) * p.speed * 0.32 * stepScale;
        p.x += Math.cos(elapsed * 0.38 + p.phase) * p.speed * 0.25 * stepScale;
      }

      SCRATCH_OBJECT.position.set(p.x + sway * 0.2, p.y, p.z);
      SCRATCH_OBJECT.rotation.set(p.rotX, p.rotY, p.rotZ);
      SCRATCH_OBJECT.scale.setScalar(p.scale);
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

import * as THREE from 'three';

/**
 * Reusable zero-GC math scratch objects & smooth delta-time ambient motion helpers.
 */
export const SCRATCH_OBJECT = new THREE.Object3D();
export const SCRATCH_VEC3_A = new THREE.Vector3();
export const SCRATCH_VEC3_B = new THREE.Vector3();
export const SCRATCH_COLOR = new THREE.Color();
export const SCRATCH_QUAT = new THREE.Quaternion();
export const SCRATCH_EULER = new THREE.Euler();

export function clampDelta(rawDtSec: number): number {
  if (!Number.isFinite(rawDtSec) || rawDtSec <= 0) return 0.016;
  return Math.min(0.05, rawDtSec);
}

export function damp(current: number, target: number, lambda: number, dtSec: number): number {
  return THREE.MathUtils.damp(current, target, lambda, dtSec);
}

export function gentleSway(elapsed: number, speed: number, phase: number, amplitude: number): number {
  return Math.sin(elapsed * speed + phase) * amplitude;
}

export function figureEightOffset(
  elapsed: number,
  speed: number,
  phase: number,
  radiusX: number,
  radiusY: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const t = elapsed * speed + phase;
  out.set(Math.sin(t) * radiusX, Math.sin(t * 2) * radiusY * 0.5, Math.cos(t) * radiusX * 0.45);
  return out;
}

/**
 * Recursively disposes every Geometry and Material inside a Three.js Object3D subtree,
 * while skipping shared cached textures owned by TextureCache.
 */
export function disposeObjectSubtree(
  root: THREE.Object3D,
  sharedTextures?: Set<THREE.Texture>
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const materials = Array.isArray(mat) ? mat : [mat];
      for (const m of materials) {
        const std = m as unknown as Record<string, unknown>;
        for (const key of ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'normalMap']) {
          const tex = std[key];
          if (tex instanceof THREE.Texture && (!sharedTextures || !sharedTextures.has(tex))) {
            tex.dispose();
          }
        }
        if (typeof m.dispose === 'function') {
          m.dispose();
        }
      }
    }
  });
}

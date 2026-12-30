import * as THREE from 'three';
import type { TextureCache } from '../assets/textures/TextureCache';
import type { LivingBackgroundId, QualityProfile } from '../types';

export interface SceneBuildContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  textures: TextureCache;
  quality: QualityProfile;
  isSoftwareGl: boolean;
}

/**
 * Contract for every lazy-loaded Living 3D Background Scene:
 * - Self-contained build(), delta-time update(), adaptive applyQuality(), and strict dispose()
 */
export interface LivingSceneInstance {
  readonly id: LivingBackgroundId;
  build(ctx: SceneBuildContext): void;
  update(dtSec: number, elapsedSec: number, celebrationBoost: number): void;
  applyQuality(quality: QualityProfile): void;
  setLightingScale(scale: number): void;
  dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void;
}

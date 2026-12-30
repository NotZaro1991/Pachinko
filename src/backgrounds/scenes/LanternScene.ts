import * as THREE from 'three';
import type { LivingSceneInstance, SceneBuildContext } from './BaseScene';
import type { QualityProfile } from '../types';
import { LightingSystem } from '../effects/LightingSystem';
import { ParticleSystem } from '../effects/ParticleSystem';
import { disposeObjectSubtree, gentleSway } from '../effects/AmbientAnimation';
import { createPaperLantern } from '../assets/models/ProceduralModels';

interface FloatingLanternActor {
  group: THREE.Group;
  baseX: number;
  y: number;
  z: number;
  riseSpeed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  spinSpeed: number;
}

const MAX_LANTERNS = 18;
const MAX_EMBERS = 76;

export class LanternScene implements LivingSceneInstance {
  public readonly id = 'festival' as const;
  private readonly root = new THREE.Group();
  private lighting: LightingSystem | null = null;
  private embers: ParticleSystem | null = null;
  private lanterns: FloatingLanternActor[] = [];
  private waterGlow: THREE.Mesh | null = null;
  private cameraRef: THREE.PerspectiveCamera | null = null;

  public build(ctx: SceneBuildContext): void {
    this.cameraRef = ctx.camera;
    ctx.camera.position.set(0, 1.5, 16.0);
    ctx.camera.lookAt(0, 1.2, -2);

    this.lighting = new LightingSystem(ctx.scene, {
      skyColor: 0xf59e0b,
      groundColor: 0x1a0b12,
      hemiIntensity: 1.0,
      keyColor: 0xfde68a,
      keyIntensity: 1.5,
      keyPos: [6, 12, 8],
      rimColor: 0xfb7185,
      rimIntensity: 0.85,
      rimPos: [-10, 5, -9],
      fogColor: 0x180c12,
      fogDensity: 0.027,
      accentColor: 0xf59e0b,
      accentIntensity: 1.55,
      accentPos: [0, 1.5, -4],
    });

    // Calm dark river plane reflecting warm lantern sky
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x1e101c,
      roughness: 0.2,
      metalness: 0.68,
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, -5.6, -6);
    this.root.add(river);

    // Soft warm glow sheen on water surface
    const glowTex = ctx.textures.get('soft_glow');
    const waterGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.waterGlow = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), waterGlowMat);
    this.waterGlow.rotation.x = -Math.PI / 2;
    this.waterGlow.position.set(0, -5.52, -7.5);
    this.root.add(this.waterGlow);

    // Distant curved Japanese festival wooden bridge silhouette
    this.root.add(this.createDistantBridge());

    // 18 Rising Japanese festival paper lanterns in warm gold, amber, and coral hues
    const paperTex = ctx.textures.get('lantern_paper');
    const tintPalette = [0xfbbf24, 0xf59e0b, 0xfb923c, 0xfde047, 0xfb7185];

    this.lanterns = [];
    for (let i = 0; i < MAX_LANTERNS; i++) {
      // Distribute nicely across left, right, and mid-depth so both sides stay rich
      const sideBias = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
      const baseX =
        sideBias !== 0
          ? sideBias * (5.2 + Math.random() * 8.2)
          : THREE.MathUtils.lerp(-11.5, 11.5, Math.random());
      const y = THREE.MathUtils.lerp(-4.8, 9.8, i / MAX_LANTERNS);
      const z = THREE.MathUtils.lerp(-12.5, -1.8, Math.random());
      const scale = 0.56 + Math.random() * 0.46;

      const group = createPaperLantern(paperTex, tintPalette[i % tintPalette.length]);
      group.position.set(baseX, y, z);
      group.scale.setScalar(scale);
      this.root.add(group);

      this.lanterns.push({
        group,
        baseX,
        y,
        z,
        riseSpeed: 0.34 + Math.random() * 0.36,
        swayAmp: 0.42 + Math.random() * 0.55,
        swayFreq: 0.42 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.32,
      });
    }

    // Pooled rising warm golden sparks & lantern embers (1 draw call)
    const emberGeo = new THREE.PlaneGeometry(0.28, 0.28);
    const emberMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.embers = new ParticleSystem({
      maxCount: MAX_EMBERS,
      geometry: emberGeo,
      material: emberMat,
      colors: [0xfde68a, 0xfbbf24, 0xfb923c, 0xfda4af],
      boundsX: [-15, 15],
      boundsY: [-5.5, 10.2],
      boundsZ: [-12, 3],
      speedRange: [0.55, 1.15],
      scaleRange: [0.45, 1.15],
      swayAmplitude: 1.2,
      mode: 'rise_drift',
    });
    this.root.add(this.embers.mesh);

    ctx.scene.add(this.root);
    this.applyQuality(ctx.quality);
  }

  private createDistantBridge(): THREE.Group {
    const group = new THREE.Group();
    group.position.set(0, -5.4, -12.5);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x2a141b,
      roughness: 0.85,
      metalness: 0.08,
    });
    const redRailMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.55,
      metalness: 0.12,
    });

    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, 0.2, 0),
      new THREE.Vector3(-5, 1.45, 0),
      new THREE.Vector3(0, 1.9, 0),
      new THREE.Vector3(5, 1.45, 0),
      new THREE.Vector3(12, 0.2, 0),
    ]);
    const deck = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.22, 6, false), woodMat);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.08, 6, false), redRailMat);
    rail.position.y = 0.75;
    group.add(deck, rail);

    // Bridge posts
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.9, 6);
    for (let i = -4; i <= 4; i++) {
      const t = (i + 4) / 8;
      const pt = archCurve.getPoint(t);
      const post = new THREE.Mesh(postGeo, redRailMat);
      post.position.set(pt.x, pt.y + 0.42, 0);
      group.add(post);
    }

    return group;
  }

  public applyQuality(quality: QualityProfile): void {
    this.embers?.setQualityMultiplier(quality.particleMultiplier);
    const visibleLanterns = Math.max(
      8,
      Math.min(MAX_LANTERNS, Math.round(MAX_LANTERNS * quality.creatureMultiplier))
    );
    this.lanterns.forEach((l, idx) => {
      l.group.visible = idx < visibleLanterns;
    });
  }

  public setLightingScale(scale: number): void {
    this.lighting?.setIntensityScale(scale);
  }

  public update(dtSec: number, elapsedSec: number, celebrationBoost: number): void {
    const speedScale = 1 + celebrationBoost * 0.35;

    if (this.cameraRef) {
      this.cameraRef.position.x = gentleSway(elapsedSec, 0.16, 0.2, 0.52);
      this.cameraRef.position.y = 1.5 + gentleSway(elapsedSec, 0.2, 0.9, 0.25);
      this.cameraRef.lookAt(0, 1.2, -2);
    }

    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      if (!l.group.visible) continue;
      l.y += l.riseSpeed * dtSec * speedScale;
      if (l.y > 10.2) {
        l.y = -5.0;
      }
      const swayX = Math.sin(elapsedSec * l.swayFreq + l.phase) * l.swayAmp;
      const tiltZ = Math.cos(elapsedSec * l.swayFreq + l.phase) * 0.065;
      l.group.position.set(l.baseX + swayX, l.y, l.z);
      l.group.rotation.z = tiltZ;
      l.group.rotation.y += l.spinSpeed * dtSec;
    }

    if (this.waterGlow) {
      const pulse = 1 + Math.sin(elapsedSec * 0.75) * 0.06;
      this.waterGlow.scale.set(pulse, pulse, 1);
    }

    this.embers?.update(dtSec, elapsedSec, speedScale);
    this.lighting?.pulseAccent(elapsedSec, 0.85, 0.13);
  }

  public dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void {
    scene.remove(this.root);
    disposeObjectSubtree(this.root, sharedTextures);
    this.root.clear();
    this.lighting?.dispose(scene);
    this.lighting = null;
    this.embers = null;
    this.lanterns = [];
    this.waterGlow = null;
    this.cameraRef = null;
  }
}

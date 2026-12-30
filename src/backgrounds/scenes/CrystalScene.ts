import * as THREE from 'three';
import type { LivingSceneInstance, SceneBuildContext } from './BaseScene';
import type { QualityProfile } from '../types';
import { LightingSystem } from '../effects/LightingSystem';
import { ParticleSystem } from '../effects/ParticleSystem';
import { disposeObjectSubtree, gentleSway } from '../effects/AmbientAnimation';
import { createCrystalCluster } from '../assets/models/ProceduralModels';
import { createAuroraRibbonMaterial } from '../assets/shaders/AmbientShaders';

interface FloatingCrystal {
  group: THREE.Group;
  runeRing: THREE.Object3D | null;
  basePos: THREE.Vector3;
  phase: number;
  floatSpeed: number;
  rotSpeed: number;
}

const MAX_MOTE_COUNT = 82;

export class CrystalScene implements LivingSceneInstance {
  public readonly id = 'crystal' as const;
  private readonly root = new THREE.Group();
  private lighting: LightingSystem | null = null;
  private motes: ParticleSystem | null = null;
  private crystals: FloatingCrystal[] = [];
  private sacredRings: THREE.Mesh[] = [];
  private auroraMaterials: THREE.ShaderMaterial[] = [];
  private auroraGroup = new THREE.Group();
  private cameraRef: THREE.PerspectiveCamera | null = null;

  public build(ctx: SceneBuildContext): void {
    this.cameraRef = ctx.camera;
    ctx.camera.position.set(0, 1.2, 16.0);
    ctx.camera.lookAt(0, 0.8, -3);

    this.lighting = new LightingSystem(ctx.scene, {
      skyColor: 0xa78bfa,
      groundColor: 0x0b0520,
      hemiIntensity: 1.05,
      keyColor: 0xc4b5fd,
      keyIntensity: 1.6,
      keyPos: [7, 13, 7],
      rimColor: 0x38bdf8,
      rimIntensity: 1.0,
      rimPos: [-11, 5, -9],
      fogColor: 0x100826,
      fogDensity: 0.029,
      accentColor: 0x8b5cf6,
      accentIntensity: 1.65,
      accentPos: [0, 3.5, -6],
    });

    // Dark obsidian reflective sanctuary floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x140b2e,
      roughness: 0.22,
      metalness: 0.65,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 32), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -6.2, -5);
    this.root.add(floor);

    // 5 Floating multi-shard crystal clusters with orbiting metallic rune collars
    const crystalTex = ctx.textures.get('crystal_facet');
    const crystalConfigs: Array<{
      pos: [number, number, number];
      scale: number;
      primary: number;
      accent: number;
      phase: number;
      rotSpeed: number;
    }> = [
      { pos: [-9.8, -0.4, -3.2], scale: 1.22, primary: 0x8b5cf6, accent: 0x38bdf8, phase: 0.2, rotSpeed: 0.22 },
      { pos: [9.8, 0.2, -3.8], scale: 1.18, primary: 0x38bdf8, accent: 0xc084fc, phase: 1.8, rotSpeed: -0.2 },
      { pos: [-6.4, 3.8, -8.5], scale: 0.92, primary: 0xa855f7, accent: 0xf472b6, phase: 3.1, rotSpeed: 0.16 },
      { pos: [6.8, 3.5, -8.8], scale: 0.96, primary: 0x6366f1, accent: 0x67e8f9, phase: 4.5, rotSpeed: -0.18 },
      { pos: [0.0, -3.6, -11.0], scale: 1.35, primary: 0x7c3aed, accent: 0x38bdf8, phase: 2.6, rotSpeed: 0.14 },
    ];

    for (const c of crystalConfigs) {
      const group = createCrystalCluster(crystalTex, c.primary, c.accent, ctx.isSoftwareGl);
      group.position.set(...c.pos);
      group.scale.setScalar(c.scale);
      this.root.add(group);
      this.crystals.push({
        group,
        runeRing: group.getObjectByName('runeRing') ?? null,
        basePos: new THREE.Vector3(...c.pos),
        phase: c.phase,
        floatSpeed: 0.55 + (c.phase % 0.3),
        rotSpeed: c.rotSpeed,
      });
    }

    // Background sacred geometric halo rings slowly counter-rotating
    const ringMatA = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0.55,
    });
    const ringMatB = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0.45,
    });

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.055, 8, 64), ringMatA);
    outerRing.position.set(0, 1.4, -14.5);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.04, 8, 56), ringMatB);
    innerRing.position.set(0, 1.4, -14.2);
    this.sacredRings = [outerRing, innerRing];
    this.root.add(outerRing, innerRing);

    // Subtle aurora ribbons high in the crystal realm (HIGH tier)
    const ribbonSpecs = [
      { y: 6.4, z: -13.5, cA: 0x8b5cf6, cB: 0x38bdf8, op: 0.16 },
      { y: 4.8, z: -15.5, cA: 0xc084fc, cB: 0x2dd4bf, op: 0.12 },
    ];
    for (const r of ribbonSpecs) {
      const mat = createAuroraRibbonMaterial(r.cA, r.cB, r.op);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.8, 28, 4), mat);
      mesh.position.set(0, r.y, r.z);
      mesh.rotation.x = 0.2;
      this.auroraGroup.add(mesh);
      this.auroraMaterials.push(mat);
    }
    this.root.add(this.auroraGroup);

    // Pooled orbiting prism star motes (1 draw call)
    const starTex = ctx.textures.get('star_mote');
    const moteGeo = new THREE.PlaneGeometry(0.36, 0.36);
    const moteMat = new THREE.MeshBasicMaterial({
      map: starTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.motes = new ParticleSystem({
      maxCount: MAX_MOTE_COUNT,
      geometry: moteGeo,
      material: moteMat,
      colors: [0xc4b5fd, 0x7dd3fc, 0xf0abfc, 0xe0e7ff, 0x5eead4],
      boundsX: [-14.5, 14.5],
      boundsY: [-5.2, 8.2],
      boundsZ: [-12.5, 3.0],
      speedRange: [0.45, 0.95],
      scaleRange: [0.45, 1.15],
      swayAmplitude: 1.0,
      mode: 'float_orbit',
    });
    this.root.add(this.motes.mesh);

    ctx.scene.add(this.root);
    this.applyQuality(ctx.quality);
  }

  public applyQuality(quality: QualityProfile): void {
    this.motes?.setQualityMultiplier(quality.particleMultiplier);
    this.auroraGroup.visible = quality.useLightShafts;
    this.crystals.forEach((c, idx) => {
      c.group.visible = idx < 4 || quality.tier === 'high';
    });
  }

  public setLightingScale(scale: number): void {
    this.lighting?.setIntensityScale(scale);
  }

  public update(dtSec: number, elapsedSec: number, celebrationBoost: number): void {
    const speedScale = 1 + celebrationBoost * 0.4;

    if (this.cameraRef) {
      this.cameraRef.position.x = gentleSway(elapsedSec, 0.15, 0.7, 0.55);
      this.cameraRef.position.y = 1.2 + gentleSway(elapsedSec, 0.21, 0, 0.28);
      this.cameraRef.lookAt(0, 0.8, -3);
    }

    // Floating crystal levitation + slow rune ring orbits
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      if (!c.group.visible) continue;
      c.group.position.y = c.basePos.y + Math.sin(elapsedSec * c.floatSpeed + c.phase) * 0.55;
      c.group.rotation.y += c.rotSpeed * dtSec * speedScale;
      if (c.runeRing) {
        c.runeRing.rotation.z += 0.42 * dtSec * speedScale * (i % 2 === 0 ? 1 : -1);
      }
    }

    // Counter-rotating sacred geometric rings
    if (this.sacredRings.length === 2) {
      this.sacredRings[0].rotation.z += 0.08 * dtSec * speedScale;
      this.sacredRings[0].rotation.y = Math.sin(elapsedSec * 0.18) * 0.22;
      this.sacredRings[1].rotation.z -= 0.12 * dtSec * speedScale;
      this.sacredRings[1].rotation.x = Math.cos(elapsedSec * 0.22) * 0.2;
    }

    if (this.auroraGroup.visible) {
      for (let i = 0; i < this.auroraMaterials.length; i++) {
        this.auroraMaterials[i].uniforms.uTime.value = elapsedSec;
      }
    }

    this.motes?.update(dtSec, elapsedSec, speedScale);
    this.lighting?.pulseAccent(elapsedSec, 0.65, 0.14);
  }

  public dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void {
    scene.remove(this.root);
    disposeObjectSubtree(this.root, sharedTextures);
    this.root.clear();
    this.lighting?.dispose(scene);
    this.lighting = null;
    this.motes = null;
    this.crystals = [];
    this.sacredRings = [];
    this.auroraMaterials = [];
    this.auroraGroup.clear();
    this.cameraRef = null;
  }
}

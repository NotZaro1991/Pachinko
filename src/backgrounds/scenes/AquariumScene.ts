import * as THREE from 'three';
import type { LivingSceneInstance, SceneBuildContext } from './BaseScene';
import type { QualityProfile } from '../types';
import { LightingSystem } from '../effects/LightingSystem';
import { BubbleSystem } from '../effects/BubbleSystem';
import {
  SCRATCH_COLOR,
  SCRATCH_OBJECT,
  disposeObjectSubtree,
  gentleSway,
} from '../effects/AmbientAnimation';
import { createCoralCluster, createJellyfish } from '../assets/models/ProceduralModels';
import { createLightShaftMaterial } from '../assets/shaders/AmbientShaders';

interface FishAgent {
  angle: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  bobAmp: number;
  bobFreq: number;
  phase: number;
  scale: number;
  direction: 1 | -1;
}

interface JellyfishActor {
  group: THREE.Group;
  bell: THREE.Object3D | null;
  tentacles: THREE.Object3D | null;
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
}

const MAX_FISH_COUNT = 42;

export class AquariumScene implements LivingSceneInstance {
  public readonly id = 'aquarium' as const;
  private readonly root = new THREE.Group();
  private lighting: LightingSystem | null = null;
  private bubbles: BubbleSystem | null = null;
  private fishMesh: THREE.InstancedMesh | null = null;
  private fishAgents: FishAgent[] = [];
  private activeFishCount = MAX_FISH_COUNT;
  private jellies: JellyfishActor[] = [];
  private shaftMaterials: THREE.ShaderMaterial[] = [];
  private shaftGroup = new THREE.Group();
  private causticTex: THREE.CanvasTexture | null = null;
  private cameraRef: THREE.PerspectiveCamera | null = null;

  public build(ctx: SceneBuildContext): void {
    this.cameraRef = ctx.camera;
    ctx.camera.position.set(0, 1.4, 15.5);
    ctx.camera.lookAt(0, 0.4, 0);

    this.lighting = new LightingSystem(ctx.scene, {
      skyColor: 0x38bdf8,
      groundColor: 0x05182d,
      hemiIntensity: 1.05,
      keyColor: 0x7dd3fc,
      keyIntensity: 1.65,
      keyPos: [6, 14, 8],
      rimColor: 0x22d3ee,
      rimIntensity: 0.9,
      rimPos: [-10, 6, -12],
      fogColor: 0x05152b,
      fogDensity: 0.032,
      accentColor: 0x06b6d4,
      accentIntensity: 1.6,
      accentPos: [0, 6, -4],
    });

    // Deep seabed plane with animated caustic pattern
    const caustic = ctx.textures.get('caustic_pattern');
    caustic.repeat.set(5, 4);
    this.causticTex = caustic;

    const seabedGeo = new THREE.PlaneGeometry(54, 34, 18, 14);
    const posAttr = seabedGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const wave = Math.sin(x * 0.22) * 0.45 + Math.cos(y * 0.28) * 0.35;
      posAttr.setZ(i, wave);
    }
    seabedGeo.computeVertexNormals();

    const seabedMat = new THREE.MeshStandardMaterial({
      color: 0x0c3454,
      map: caustic,
      emissive: 0x072b45,
      emissiveMap: caustic,
      emissiveIntensity: 0.42,
      roughness: 0.88,
      metalness: 0.04,
    });
    const seabed = new THREE.Mesh(seabedGeo, seabedMat);
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.set(0, -6.2, -4);
    this.root.add(seabed);

    // 5 Grounded coral reef clusters framed across left/right/mid-depth
    const coralPlacements: Array<{
      pos: [number, number, number];
      scale: number;
      rotY: number;
      primary: number;
      tip: number;
    }> = [
      { pos: [-11.2, -6.0, -3.5], scale: 1.45, rotY: 0.4, primary: 0x0e7490, tip: 0x38bdf8 },
      { pos: [-7.0, -6.1, -7.8], scale: 1.2, rotY: 1.8, primary: 0x6d28d9, tip: 0xc084fc },
      { pos: [11.5, -5.9, -4.0], scale: 1.5, rotY: 2.6, primary: 0x0f766e, tip: 0x2dd4bf },
      { pos: [7.4, -6.1, -8.5], scale: 1.25, rotY: 0.9, primary: 0xbe185d, tip: 0xf472b6 },
      { pos: [0.5, -6.2, -11.5], scale: 1.35, rotY: 3.7, primary: 0x1d4ed8, tip: 0x60a5fa },
    ];
    for (const cfg of coralPlacements) {
      const coral = createCoralCluster(cfg.primary, cfg.tip);
      coral.position.set(...cfg.pos);
      coral.scale.setScalar(cfg.scale);
      coral.rotation.y = cfg.rotY;
      this.root.add(coral);
    }

    // 3 Bioluminescent jellyfish gently drifting along the sides & upper depth
    const jellySpecs: Array<{
      pos: [number, number, number];
      scale: number;
      primary: number;
      glow: number;
      phase: number;
      speed: number;
    }> = [
      { pos: [-9.2, 2.6, -2.5], scale: 1.15, primary: 0x38bdf8, glow: 0x67e8f9, phase: 0.3, speed: 0.55 },
      { pos: [9.6, 1.8, -3.8], scale: 1.05, primary: 0xa78bfa, glow: 0x38bdf8, phase: 2.1, speed: 0.48 },
      { pos: [-3.8, 4.8, -9.2], scale: 0.85, primary: 0x2dd4bf, glow: 0x99f6e4, phase: 4.2, speed: 0.42 },
    ];
    for (const j of jellySpecs) {
      const group = createJellyfish(j.primary, j.glow);
      group.position.set(...j.pos);
      group.scale.setScalar(j.scale);
      this.root.add(group);
      this.jellies.push({
        group,
        bell: group.getObjectByName('bell') ?? null,
        tentacles: group.getObjectByName('tentacles') ?? null,
        basePos: new THREE.Vector3(...j.pos),
        phase: j.phase,
        speed: j.speed,
      });
    }

    // Pooled InstancedMesh neon fish school (single draw call)
    const fishShape = new THREE.Shape();
    fishShape.moveTo(0.45, 0);
    fishShape.quadraticCurveTo(0.1, 0.24, -0.32, 0.06);
    fishShape.lineTo(-0.56, 0.22);
    fishShape.lineTo(-0.46, 0);
    fishShape.lineTo(-0.56, -0.22);
    fishShape.lineTo(-0.32, -0.06);
    fishShape.quadraticCurveTo(0.1, -0.24, 0.45, 0);

    const fishGeo = new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    fishGeo.center();

    const fishMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x0e7490,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.25,
    });

    const fishPalette = [0x38bdf8, 0x22d3ee, 0x2dd4bf, 0x818cf8, 0x7dd3fc];
    this.fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, MAX_FISH_COUNT);
    this.fishMesh.frustumCulled = false;
    this.fishMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.fishAgents = [];
    for (let i = 0; i < MAX_FISH_COUNT; i++) {
      const dir: 1 | -1 = i % 3 === 0 ? -1 : 1;
      this.fishAgents.push({
        angle: (i / MAX_FISH_COUNT) * Math.PI * 2 + Math.random() * 0.6,
        speed: 0.14 + Math.random() * 0.14,
        radiusX: 7.5 + Math.random() * 7.5,
        radiusZ: 3.0 + Math.random() * 5.0,
        baseY: -3.2 + Math.random() * 7.8,
        bobAmp: 0.28 + Math.random() * 0.42,
        bobFreq: 0.7 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        scale: 0.46 + Math.random() * 0.42,
        direction: dir,
      });
      SCRATCH_COLOR.setHex(fishPalette[i % fishPalette.length]);
      this.fishMesh.setColorAt(i, SCRATCH_COLOR);
    }
    if (this.fishMesh.instanceColor) {
      this.fishMesh.instanceColor.needsUpdate = true;
    }
    this.root.add(this.fishMesh);

    // Rising pooled bubbles (single draw call)
    this.bubbles = new BubbleSystem({
      maxCount: 58,
      boundsX: [-14.5, 14.5],
      boundsY: [-6.0, 9.5],
      boundsZ: [-10.0, 2.5],
      tintColors: [0xbae6fd, 0x67e8f9, 0xe0f2fe, 0x99f6e4],
      opacity: 0.34,
    });
    this.root.add(this.bubbles.mesh);

    // Soft underwater volumetric light shafts (toggled on HIGH tier)
    const shaftConfigs: Array<{ x: number; z: number; rotZ: number; w: number; h: number }> = [
      { x: -8.5, z: -6.5, rotZ: -0.18, w: 7.5, h: 19 },
      { x: 0.5, z: -9.5, rotZ: -0.06, w: 9.0, h: 20 },
      { x: 8.8, z: -6.2, rotZ: 0.14, w: 7.2, h: 19 },
    ];
    for (const sc of shaftConfigs) {
      const mat = createLightShaftMaterial(0x38bdf8, 0.11);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.h), mat);
      plane.position.set(sc.x, 3.2, sc.z);
      plane.rotation.z = sc.rotZ;
      this.shaftGroup.add(plane);
      this.shaftMaterials.push(mat);
    }
    this.root.add(this.shaftGroup);

    ctx.scene.add(this.root);
    this.applyQuality(ctx.quality);
  }

  public applyQuality(quality: QualityProfile): void {
    this.bubbles?.setQualityMultiplier(quality.particleMultiplier);
    this.activeFishCount = Math.max(
      14,
      Math.min(MAX_FISH_COUNT, Math.round(MAX_FISH_COUNT * quality.creatureMultiplier))
    );
    if (this.fishMesh) {
      this.fishMesh.count = this.activeFishCount;
    }
    this.shaftGroup.visible = quality.useLightShafts;
    this.jellies.forEach((j, idx) => {
      j.group.visible = idx < 2 || quality.tier === 'high';
    });
  }

  public setLightingScale(scale: number): void {
    this.lighting?.setIntensityScale(scale);
  }

  public update(dtSec: number, elapsedSec: number, celebrationBoost: number): void {
    const speedScale = 1 + celebrationBoost * 0.35;

    // Gentle camera breathing
    if (this.cameraRef) {
      this.cameraRef.position.x = gentleSway(elapsedSec, 0.18, 0, 0.55);
      this.cameraRef.position.y = 1.4 + gentleSway(elapsedSec, 0.24, 1.1, 0.28);
      this.cameraRef.lookAt(0, 0.4, 0);
    }

    // Subtle caustic scroll
    if (this.causticTex) {
      this.causticTex.offset.x = (elapsedSec * 0.018) % 1;
      this.causticTex.offset.y = (elapsedSec * 0.012) % 1;
    }

    // Update volumetric light shafts
    if (this.shaftGroup.visible) {
      for (let i = 0; i < this.shaftMaterials.length; i++) {
        this.shaftMaterials[i].uniforms.uTime.value = elapsedSec;
      }
    }

    // Animate jellyfish gentle propulsion pulse
    for (let i = 0; i < this.jellies.length; i++) {
      const j = this.jellies[i];
      if (!j.group.visible) continue;
      const t = elapsedSec * j.speed + j.phase;
      j.group.position.x = j.basePos.x + Math.sin(t * 0.65) * 0.85;
      j.group.position.y = j.basePos.y + Math.sin(t * 1.1) * 0.72;
      j.group.rotation.z = Math.sin(t * 0.7) * 0.12;
      j.group.rotation.y = Math.cos(t * 0.45) * 0.25;
      if (j.bell) {
        const pulse = 1 + Math.sin(t * 2.1) * 0.08;
        j.bell.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
      }
      if (j.tentacles) {
        j.tentacles.rotation.y = Math.sin(t * 0.9) * 0.22;
      }
    }

    // Update pooled fish school
    if (this.fishMesh) {
      for (let i = 0; i < this.activeFishCount; i++) {
        const f = this.fishAgents[i];
        f.angle += f.speed * f.direction * dtSec * speedScale;
        const x = Math.cos(f.angle) * f.radiusX;
        const z = -5.5 + Math.sin(f.angle) * f.radiusZ;
        const y = f.baseY + Math.sin(elapsedSec * f.bobFreq + f.phase) * f.bobAmp;

        // Tangent heading so fish swim nose-first along smooth elliptical loop
        const vx = -Math.sin(f.angle) * f.radiusX * f.direction;
        const vz = Math.cos(f.angle) * f.radiusZ * f.direction;
        const yaw = Math.atan2(-vz, vx);
        const tailWag = Math.sin(elapsedSec * 6.5 + f.phase) * 0.11;

        SCRATCH_OBJECT.position.set(x, y, z);
        SCRATCH_OBJECT.rotation.set(0, yaw + tailWag, Math.sin(elapsedSec * 1.2 + f.phase) * 0.06);
        SCRATCH_OBJECT.scale.setScalar(f.scale);
        SCRATCH_OBJECT.updateMatrix();
        this.fishMesh.setMatrixAt(i, SCRATCH_OBJECT.matrix);
      }
      this.fishMesh.instanceMatrix.needsUpdate = true;
    }

    this.bubbles?.update(dtSec, elapsedSec, speedScale);
    this.lighting?.pulseAccent(elapsedSec, 0.55, 0.12);
  }

  public dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void {
    scene.remove(this.root);
    disposeObjectSubtree(this.root, sharedTextures);
    this.root.clear();
    this.lighting?.dispose(scene);
    this.lighting = null;
    this.bubbles = null;
    this.fishMesh = null;
    this.fishAgents = [];
    this.jellies = [];
    this.shaftMaterials = [];
    this.shaftGroup.clear();
    this.causticTex = null;
    this.cameraRef = null;
  }
}

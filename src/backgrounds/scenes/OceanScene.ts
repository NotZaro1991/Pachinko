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
import { createCoralCluster, createMantaRay } from '../assets/models/ProceduralModels';
import { createLightShaftMaterial } from '../assets/shaders/AmbientShaders';

interface MantaActor {
  group: THREE.Group;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  orbitAngle: number;
  orbitSpeed: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  phase: number;
}

interface ReefFish {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
  dir: 1 | -1;
}

const MAX_REEF_FISH = 36;

export class OceanScene implements LivingSceneInstance {
  public readonly id = 'ocean' as const;
  private readonly root = new THREE.Group();
  private lighting: LightingSystem | null = null;
  private bubbles: BubbleSystem | null = null;
  private mantas: MantaActor[] = [];
  private fishMesh: THREE.InstancedMesh | null = null;
  private fishPool: ReefFish[] = [];
  private activeFishCount = MAX_REEF_FISH;
  private causticTex: THREE.CanvasTexture | null = null;
  private shaftGroup = new THREE.Group();
  private shaftMaterials: THREE.ShaderMaterial[] = [];
  private cameraRef: THREE.PerspectiveCamera | null = null;

  public build(ctx: SceneBuildContext): void {
    this.cameraRef = ctx.camera;
    ctx.camera.position.set(0, 1.8, 15.8);
    ctx.camera.lookAt(0, 0.5, -2);

    this.lighting = new LightingSystem(ctx.scene, {
      skyColor: 0x5eead4,
      groundColor: 0x06293d,
      hemiIntensity: 1.15,
      keyColor: 0x99f6e4,
      keyIntensity: 1.75,
      keyPos: [-4, 15, 7],
      rimColor: 0x38bdf8,
      rimIntensity: 0.95,
      rimPos: [10, 6, -11],
      fogColor: 0x062336,
      fogDensity: 0.029,
      accentColor: 0x2dd4bf,
      accentIntensity: 1.35,
      accentPos: [0, 8, -3],
    });

    // Sunlit azure sandy seabed with scrolling caustic pattern
    const caustic = ctx.textures.get('caustic_pattern');
    caustic.repeat.set(6, 4);
    this.causticTex = caustic;

    const floorGeo = new THREE.PlaneGeometry(58, 36, 20, 14);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, Math.sin(x * 0.25 + y * 0.12) * 0.42 + Math.cos(y * 0.3) * 0.28);
    }
    floorGeo.computeVertexNormals();

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0d4f69,
      map: caustic,
      emissive: 0x0a3e54,
      emissiveMap: caustic,
      emissiveIntensity: 0.52,
      roughness: 0.82,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -6.0, -4.5);
    this.root.add(floor);

    // Coastal turquoise coral formations
    const reefSpecs: Array<{ pos: [number, number, number]; scale: number; c1: number; c2: number }> = [
      { pos: [-11.4, -5.9, -3.6], scale: 1.4, c1: 0x0d9488, c2: 0x5eead4 },
      { pos: [11.2, -5.8, -4.5], scale: 1.45, c1: 0x0284c7, c2: 0x7dd3fc },
      { pos: [-5.8, -6.0, -9.8], scale: 1.15, c1: 0x0f766e, c2: 0x99f6e4 },
      { pos: [6.4, -6.0, -10.4], scale: 1.25, c1: 0x0369a1, c2: 0x38bdf8 },
    ];
    for (const r of reefSpecs) {
      const cluster = createCoralCluster(r.c1, r.c2);
      cluster.position.set(...r.pos);
      cluster.scale.setScalar(r.scale);
      this.root.add(cluster);
    }

    // 2 Graceful gliding Manta Rays with smooth pectoral wing flaps
    const mantaSpecs = [
      { radiusX: 11.2, radiusZ: 4.5, baseY: 3.2, speed: 0.14, angle: 0.4, scale: 1.05, body: 0x155e75, belly: 0x99f6e4 },
      { radiusX: 9.2, radiusZ: 5.4, baseY: -0.6, speed: 0.11, angle: 3.6, scale: 0.82, body: 0x0e7490, belly: 0xbae6fd },
    ];
    for (const ms of mantaSpecs) {
      const group = createMantaRay(ms.body, ms.belly);
      group.scale.setScalar(ms.scale);
      this.root.add(group);
      this.mantas.push({
        group,
        leftWing: group.getObjectByName('leftWing') ?? null,
        rightWing: group.getObjectByName('rightWing') ?? null,
        orbitAngle: ms.angle,
        orbitSpeed: ms.speed,
        radiusX: ms.radiusX,
        radiusZ: ms.radiusZ,
        baseY: ms.baseY,
        phase: ms.angle * 2,
      });
    }

    // Pooled tropical reef fish shoal (single draw call)
    const fishGeo = new THREE.ConeGeometry(0.18, 0.72, 6);
    fishGeo.rotateZ(-Math.PI / 2);
    const fishMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x0d9488,
      emissiveIntensity: 0.36,
      roughness: 0.32,
      metalness: 0.18,
    });
    const palette = [0x5eead4, 0x38bdf8, 0xfde047, 0x7dd3fc, 0x2dd4bf];
    this.fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, MAX_REEF_FISH);
    this.fishMesh.frustumCulled = false;
    this.fishMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.fishPool = [];
    for (let i = 0; i < MAX_REEF_FISH; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      this.fishPool.push({
        x: THREE.MathUtils.lerp(-16, 16, Math.random()),
        y: THREE.MathUtils.lerp(-3.5, 5.2, Math.random()),
        z: THREE.MathUtils.lerp(-11, -1.5, Math.random()),
        speed: 0.75 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.48,
        dir,
      });
      SCRATCH_COLOR.setHex(palette[i % palette.length]);
      this.fishMesh.setColorAt(i, SCRATCH_COLOR);
    }
    if (this.fishMesh.instanceColor) {
      this.fishMesh.instanceColor.needsUpdate = true;
    }
    this.root.add(this.fishMesh);

    // Rising ocean bubbles
    this.bubbles = new BubbleSystem({
      maxCount: 54,
      boundsX: [-14.5, 14.5],
      boundsY: [-5.8, 9.5],
      boundsZ: [-10.0, 2.5],
      tintColors: [0xccfbf1, 0x99f6e4, 0xbae6fd],
      opacity: 0.36,
    });
    this.root.add(this.bubbles.mesh);

    // Overhead sunbeam shafts slicing diagonally through clear water
    const shafts = [
      { x: -7.6, z: -6.0, rotZ: -0.22, w: 8.2, h: 20 },
      { x: 1.5, z: -8.8, rotZ: -0.14, w: 9.2, h: 21 },
      { x: 9.2, z: -5.8, rotZ: -0.08, w: 7.4, h: 19.5 },
    ];
    for (const s of shafts) {
      const mat = createLightShaftMaterial(0x5eead4, 0.13);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
      mesh.position.set(s.x, 3.6, s.z);
      mesh.rotation.z = s.rotZ;
      this.shaftGroup.add(mesh);
      this.shaftMaterials.push(mat);
    }
    this.root.add(this.shaftGroup);

    ctx.scene.add(this.root);
    this.applyQuality(ctx.quality);
  }

  public applyQuality(quality: QualityProfile): void {
    this.bubbles?.setQualityMultiplier(quality.particleMultiplier);
    this.activeFishCount = Math.max(
      12,
      Math.min(MAX_REEF_FISH, Math.round(MAX_REEF_FISH * quality.creatureMultiplier))
    );
    if (this.fishMesh) {
      this.fishMesh.count = this.activeFishCount;
    }
    this.shaftGroup.visible = quality.useLightShafts;
    this.mantas.forEach((m, idx) => {
      m.group.visible = idx === 0 || quality.tier === 'high';
    });
  }

  public setLightingScale(scale: number): void {
    this.lighting?.setIntensityScale(scale);
  }

  public update(dtSec: number, elapsedSec: number, celebrationBoost: number): void {
    const speedScale = 1 + celebrationBoost * 0.35;

    if (this.cameraRef) {
      this.cameraRef.position.x = gentleSway(elapsedSec, 0.17, 0.5, 0.58);
      this.cameraRef.position.y = 1.8 + gentleSway(elapsedSec, 0.23, 0, 0.3);
      this.cameraRef.lookAt(0, 0.5, -2);
    }

    if (this.causticTex) {
      this.causticTex.offset.x = (elapsedSec * 0.024) % 1;
      this.causticTex.offset.y = -(elapsedSec * 0.015) % 1;
    }

    if (this.shaftGroup.visible) {
      for (let i = 0; i < this.shaftMaterials.length; i++) {
        this.shaftMaterials[i].uniforms.uTime.value = elapsedSec;
      }
    }

    // Manta ray graceful circular glide + wing undulation
    for (let i = 0; i < this.mantas.length; i++) {
      const m = this.mantas[i];
      if (!m.group.visible) continue;
      m.orbitAngle += m.orbitSpeed * dtSec * speedScale;
      const x = Math.cos(m.orbitAngle) * m.radiusX;
      const z = -6.2 + Math.sin(m.orbitAngle) * m.radiusZ;
      const y = m.baseY + Math.sin(elapsedSec * 0.65 + m.phase) * 0.68;

      const vx = -Math.sin(m.orbitAngle) * m.radiusX;
      const vz = Math.cos(m.orbitAngle) * m.radiusZ;
      m.group.position.set(x, y, z);
      m.group.rotation.y = Math.atan2(vx, vz);
      m.group.rotation.z = Math.sin(elapsedSec * 0.65 + m.phase) * 0.12;
      m.group.rotation.x = Math.cos(elapsedSec * 0.65 + m.phase) * 0.06;

      const flap = Math.sin(elapsedSec * 1.85 + m.phase) * 0.26;
      if (m.rightWing) m.rightWing.rotation.z = flap;
      if (m.leftWing) m.leftWing.rotation.z = -flap;
    }

    // Reef fish shoal smooth horizontal gliding
    if (this.fishMesh) {
      for (let i = 0; i < this.activeFishCount; i++) {
        const f = this.fishPool[i];
        f.x += f.speed * f.dir * dtSec * speedScale;
        if (f.x > 16.5) f.x = -16.5;
        if (f.x < -16.5) f.x = 16.5;
        const bob = Math.sin(elapsedSec * 1.4 + f.phase) * 0.35;
        const wag = Math.sin(elapsedSec * 6.0 + f.phase) * 0.12;

        SCRATCH_OBJECT.position.set(f.x, f.y + bob, f.z);
        SCRATCH_OBJECT.rotation.set(0, (f.dir === 1 ? 0 : Math.PI) + wag, 0);
        SCRATCH_OBJECT.scale.setScalar(f.scale);
        SCRATCH_OBJECT.updateMatrix();
        this.fishMesh.setMatrixAt(i, SCRATCH_OBJECT.matrix);
      }
      this.fishMesh.instanceMatrix.needsUpdate = true;
    }

    this.bubbles?.update(dtSec, elapsedSec, speedScale);
    this.lighting?.pulseAccent(elapsedSec, 0.5, 0.1);
  }

  public dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void {
    scene.remove(this.root);
    disposeObjectSubtree(this.root, sharedTextures);
    this.root.clear();
    this.lighting?.dispose(scene);
    this.lighting = null;
    this.bubbles = null;
    this.mantas = [];
    this.fishMesh = null;
    this.fishPool = [];
    this.causticTex = null;
    this.shaftMaterials = [];
    this.shaftGroup.clear();
    this.cameraRef = null;
  }
}

import * as THREE from 'three';
import type { LivingSceneInstance, SceneBuildContext } from './BaseScene';
import type { QualityProfile } from '../types';
import { LightingSystem } from '../effects/LightingSystem';
import { ParticleSystem } from '../effects/ParticleSystem';
import { disposeObjectSubtree, gentleSway } from '../effects/AmbientAnimation';
import { createStoneLantern, createToriiGate } from '../assets/models/ProceduralModels';

const MAX_PETAL_COUNT = 88;

export class SakuraScene implements LivingSceneInstance {
  public readonly id = 'sakura' as const;
  private readonly root = new THREE.Group();
  private lighting: LightingSystem | null = null;
  private petals: ParticleSystem | null = null;
  private fireflies: ParticleSystem | null = null;
  private branchGroups: THREE.Group[] = [];
  private moonHalo: THREE.Mesh | null = null;
  private cameraRef: THREE.PerspectiveCamera | null = null;

  public build(ctx: SceneBuildContext): void {
    this.cameraRef = ctx.camera;
    ctx.camera.position.set(0, 2.2, 16.2);
    ctx.camera.lookAt(0, 1.4, -2);

    this.lighting = new LightingSystem(ctx.scene, {
      skyColor: 0xc084fc,
      groundColor: 0x160a24,
      hemiIntensity: 1.0,
      keyColor: 0xf5d0fe,
      keyIntensity: 1.45,
      keyPos: [8, 13, 6],
      rimColor: 0xf472b6,
      rimIntensity: 0.85,
      rimPos: [-10, 7, -10],
      fogColor: 0x160b24,
      fogDensity: 0.028,
      accentColor: 0xfbbf24,
      accentIntensity: 1.45,
      accentPos: [-6.8, -1.6, -3.5],
    });

    // Moonlit shrine hillside ground
    const hillGeo = new THREE.PlaneGeometry(58, 36, 18, 12);
    const posAttr = hillGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const slope = Math.sin(x * 0.14) * 0.55 + Math.cos(y * 0.18) * 0.35;
      posAttr.setZ(i, slope);
    }
    hillGeo.computeVertexNormals();
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x1f1135,
      roughness: 0.9,
      metalness: 0.04,
    });
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.rotation.x = -Math.PI / 2;
    hill.position.set(0, -5.2, -6);
    this.root.add(hill);

    // Distant stone shrine pathway
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c4e,
      roughness: 0.84,
      metalness: 0.06,
    });
    for (let i = 0; i < 6; i++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6 - i * 0.12, 0.14, 1.3), pathMat);
      slab.position.set(0, -5.05 + i * 0.05, -2.5 - i * 2.1);
      this.root.add(slab);
    }

    // Vermilion Torii Gate grounded in mid-distance
    const torii = createToriiGate();
    torii.position.set(-7.2, -5.1, -6.5);
    torii.rotation.y = 0.32;
    torii.scale.setScalar(1.08);
    this.root.add(torii);

    // Pair of warm stone shrine lanterns framing left and right edges
    const leftLantern = createStoneLantern(0xfde68a);
    leftLantern.position.set(-9.6, -5.1, -2.0);
    leftLantern.scale.setScalar(1.15);

    const rightLantern = createStoneLantern(0xfca5a5);
    rightLantern.position.set(9.4, -5.1, -3.2);
    rightLantern.scale.setScalar(1.15);

    const farLantern = createStoneLantern(0xfde68a);
    farLantern.position.set(5.4, -4.9, -9.2);
    farLantern.scale.setScalar(0.92);

    this.root.add(leftLantern, rightLantern, farLantern);

    // Luminous full moon + soft atmospheric halo in upper-right sky
    const moonMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      fog: false,
    });
    const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), moonMat);
    moon.position.set(8.8, 6.2, -18);
    this.root.add(moon);

    const glowTex = ctx.textures.get('soft_glow');
    const haloMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xf9a8d4,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), haloMat);
    this.moonHalo.position.set(8.8, 6.2, -18.2);
    this.root.add(this.moonHalo);

    // Stylized overhanging sakura branches on upper left and upper right
    this.branchGroups = [
      this.createSakuraBranch(-14.2, 6.4, -3.5, 1),
      this.createSakuraBranch(14.0, 5.6, -4.2, -1),
    ];
    this.branchGroups.forEach((b) => this.root.add(b));

    // Pooled falling sakura petals (1 draw call)
    const petalTex = ctx.textures.get('sakura_petal');
    const petalGeo = new THREE.PlaneGeometry(0.46, 0.56);
    const petalMat = new THREE.MeshStandardMaterial({
      map: petalTex,
      color: 0xffffff,
      emissive: 0xbe185d,
      emissiveIntensity: 0.25,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.58,
    });

    this.petals = new ParticleSystem({
      maxCount: MAX_PETAL_COUNT,
      geometry: petalGeo,
      material: petalMat,
      colors: [0xffd6e7, 0xf9a8d4, 0xfbcfe8, 0xf472b6, 0xfff1f2],
      boundsX: [-16, 16],
      boundsY: [-6.5, 10.5],
      boundsZ: [-10, 4],
      speedRange: [0.65, 1.35],
      scaleRange: [0.55, 1.15],
      swayAmplitude: 1.5,
      mode: 'fall_sway',
    });
    this.root.add(this.petals.mesh);

    // Soft floating moonlight dust motes (1 draw call)
    const moteGeo = new THREE.PlaneGeometry(0.32, 0.32);
    const moteMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fireflies = new ParticleSystem({
      maxCount: 36,
      geometry: moteGeo,
      material: moteMat,
      colors: [0xfef08a, 0xf9a8d4, 0xe9d5ff],
      boundsX: [-13, 13],
      boundsY: [-4.5, 6.5],
      boundsZ: [-10, 2],
      speedRange: [0.35, 0.75],
      scaleRange: [0.5, 1.2],
      swayAmplitude: 0.9,
      mode: 'float_orbit',
    });
    this.root.add(this.fireflies.mesh);

    ctx.scene.add(this.root);
    this.applyQuality(ctx.quality);
  }

  private createSakuraBranch(x: number, y: number, z: number, dir: 1 | -1): THREE.Group {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x2c162b,
      roughness: 0.85,
      metalness: 0.05,
    });
    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0x9d174d,
      emissiveIntensity: 0.32,
      roughness: 0.65,
      metalness: 0.02,
    });
    const blossomLightMat = new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: 0xdb2777,
      emissiveIntensity: 0.28,
      roughness: 0.6,
    });

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(dir * 2.8, -0.35, 0.4),
      new THREE.Vector3(dir * 5.8, -0.85, 0.2),
      new THREE.Vector3(dir * 8.4, -1.65, -0.3),
    ]);
    const mainLimb = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.19, 7, false), woodMat);
    group.add(mainLimb);

    const clusterPositions: Array<[number, number, number, number]> = [
      [dir * 2.4, -0.1, 0.4, 0.95],
      [dir * 4.2, -0.5, 0.6, 1.15],
      [dir * 5.8, -0.9, 0.1, 1.05],
      [dir * 7.2, -1.2, 0.2, 0.85],
      [dir * 8.3, -1.65, -0.2, 0.72],
    ];
    clusterPositions.forEach(([cx, cy, cz, radius], idx) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(radius, 1),
        idx % 2 === 0 ? blossomMat : blossomLightMat
      );
      puff.scale.set(1.25, 0.78, 0.92);
      puff.position.set(cx, cy, cz);
      group.add(puff);
    });

    return group;
  }

  public applyQuality(quality: QualityProfile): void {
    this.petals?.setQualityMultiplier(quality.particleMultiplier);
    this.fireflies?.setQualityMultiplier(quality.particleMultiplier);
  }

  public setLightingScale(scale: number): void {
    this.lighting?.setIntensityScale(scale);
  }

  public update(dtSec: number, elapsedSec: number, celebrationBoost: number): void {
    const speedScale = 1 + celebrationBoost * 0.4;

    if (this.cameraRef) {
      this.cameraRef.position.x = gentleSway(elapsedSec, 0.16, 0.4, 0.5);
      this.cameraRef.position.y = 2.2 + gentleSway(elapsedSec, 0.22, 0, 0.22);
      this.cameraRef.lookAt(0, 1.4, -2);
    }

    // Gentle wind sway on overhanging sakura branches
    for (let i = 0; i < this.branchGroups.length; i++) {
      this.branchGroups[i].rotation.z = gentleSway(elapsedSec, 0.45, i * 1.7, 0.032);
    }

    if (this.moonHalo) {
      const s = 1 + Math.sin(elapsedSec * 0.55) * 0.04;
      this.moonHalo.scale.setScalar(s);
    }

    this.petals?.update(dtSec, elapsedSec, speedScale);
    this.fireflies?.update(dtSec, elapsedSec, speedScale);
    this.lighting?.pulseAccent(elapsedSec, 0.9, 0.12);
  }

  public dispose(scene: THREE.Scene, sharedTextures: Set<THREE.Texture>): void {
    scene.remove(this.root);
    disposeObjectSubtree(this.root, sharedTextures);
    this.root.clear();
    this.lighting?.dispose(scene);
    this.lighting = null;
    this.petals = null;
    this.fireflies = null;
    this.branchGroups = [];
    this.moonHalo = null;
    this.cameraRef = null;
  }
}

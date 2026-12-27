import * as THREE from 'three';
import type { AquariumTexturePack } from './aquariumAssets';

export interface PulsingCoralEntry {
  material: THREE.MeshStandardMaterial;
  baseIntensity: number;
  amp: number;
  speed: number;
  phase: number;
}

export interface SwayingPlantEntry {
  mesh: THREE.Group;
  baseRotZ: number;
  baseRotX: number;
  phase: number;
  speed: number;
  amp: number;
}

export interface JellyfishEntity {
  group: THREE.Group;
  bell: THREE.Mesh;
  core: THREE.Mesh;
  tentacles: THREE.Mesh[];
  baseX: number;
  baseY: number;
  baseZ: number;
  bobAmp: number;
  bobSpeed: number;
  driftSpeed: number;
  phase: number;
  scale: number;
}

interface BubbleParticle {
  x: number;
  y: number;
  z: number;
  radius: number;
  speedY: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  spawnX: number;
  spawnZ: number;
}

export interface LightShaftEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  baseX: number;
  baseRotZ: number;
  phase: number;
  speed: number;
  baseOpacity: number;
}

export interface AquariumEnvironmentRig {
  group: THREE.Group;
  update: (dt: number, elapsed: number, intensity: number, celebrationBoost: number) => void;
  spawnCelebrationBubbles: (count?: number) => void;
  dispose: () => void;
}

/**
 * Deterministic seabed elevation function so every rock, coral, and sea plant
 * sits flush on the ocean floor with zero floating.
 */
export function groundHeightAt(x: number, z: number): number {
  const ridgeSide = Math.min(1, Math.pow(Math.abs(x) / 14, 1.8)) * 2.1;
  const backSlope = Math.max(0, (-z - 3) * 0.22);
  const ripples =
    Math.sin(x * 0.28 + z * 0.22) * 0.48 +
    Math.cos(x * 0.55 - z * 0.4) * 0.22;
  return -7.2 + ridgeSide + backSlope + ripples;
}

function createDisplacedRockGeo(radius: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n =
      1 +
      0.2 * Math.sin(vx * 2.1 + seed) * Math.cos(vy * 1.9 - seed * 0.7) +
      0.12 * Math.cos(vz * 2.6 + seed * 1.3);
    // Slightly flatten bottom so rocks anchor firmly into sand
    const yScale = vy < 0 ? 0.68 : 0.92;
    pos.setXYZ(i, vx * n * 1.25, vy * n * yScale, vz * n * 1.05);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildAquariumEnvironment(
  scene: THREE.Scene,
  textures: AquariumTexturePack
): AquariumEnvironmentRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const pulsingCorals: PulsingCoralEntry[] = [];
  const swayingPlants: SwayingPlantEntry[] = [];
  const jellyfishList: JellyfishEntity[] = [];
  const lightShafts: LightShaftEntry[] = [];

  // Reusable scratch objects (zero per-frame GC)
  const dummy = new THREE.Object3D();

  // =========================================================
  // 1. UNDERWATER LIGHTING RIG (Bright, Deep, Luminous Neon)
  // =========================================================
  const hemiLight = new THREE.HemisphereLight(0x5eeaff, 0x261447, 1.35);
  hemiLight.position.set(0, 18, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xa5f3fc, 1.8);
  sunLight.position.set(4, 16, 10);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xc084fc, 0.95);
  rimLight.position.set(-12, 5, -8);
  scene.add(rimLight);

  // Moving underwater neon reef glow lights (Cyan, Magenta, Electric Blue)
  const cyanReefLight = new THREE.PointLight(0x00f0ff, 26, 32, 1.6);
  cyanReefLight.position.set(-10, -2.5, -2);
  scene.add(cyanReefLight);

  const magentaReefLight = new THREE.PointLight(0xff3ec9, 24, 32, 1.6);
  magentaReefLight.position.set(10, -2.2, -3);
  scene.add(magentaReefLight);

  const centerCausticLight = new THREE.PointLight(0x38bdf8, 18, 28, 1.6);
  centerCausticLight.position.set(0, 7.5, 2);
  scene.add(centerCausticLight);

  // =========================================================
  // 2. DEEP OCEAN BACKDROP GRADIENT DOME + SCULPTED SEABED
  // =========================================================
  const backdropGeo = new THREE.PlaneGeometry(76, 44);
  const backdropCanvas = document.createElement('canvas');
  backdropCanvas.width = 64;
  backdropCanvas.height = 256;
  const bCtx = backdropCanvas.getContext('2d')!;
  const bGrad = bCtx.createLinearGradient(0, 0, 0, 256);
  bGrad.addColorStop(0.0, '#0a4d7c'); // Bright sunlit surface blue-cyan
  bGrad.addColorStop(0.24, '#08325e'); // Electric deep ocean blue
  bGrad.addColorStop(0.58, '#0a1c44'); // Deep sapphire-indigo
  bGrad.addColorStop(0.84, '#151038'); // Purple-magenta underwater reef depth
  bGrad.addColorStop(1.0, '#090920'); // Abyss floor
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 64, 256);
  const backdropTex = new THREE.CanvasTexture(backdropCanvas);
  backdropTex.colorSpace = THREE.SRGBColorSpace;
  const backdropMat = new THREE.MeshBasicMaterial({
    map: backdropTex,
    depthWrite: false,
    fog: false,
  });
  const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
  backdropMesh.position.set(0, 1, -24);
  backdropMesh.renderOrder = -10;
  group.add(backdropMesh);
  geometries.push(backdropGeo);
  materials.push(backdropMat);

  // Sculpted 3D ocean floor
  const floorGeo = new THREE.PlaneGeometry(52, 28, 48, 28);
  floorGeo.rotateX(-Math.PI / 2);
  const floorPos = floorGeo.attributes.position;
  for (let i = 0; i < floorPos.count; i++) {
    const x = floorPos.getX(i);
    const z = floorPos.getZ(i) - 5;
    floorPos.setY(i, groundHeightAt(x, z));
  }
  floorGeo.computeVertexNormals();
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.seabed,
    color: 0x154c79,
    emissive: 0x091d3b,
    emissiveIntensity: 0.45,
    roughness: 0.86,
    metalness: 0.08,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, -5);
  group.add(floorMesh);
  geometries.push(floorGeo);
  materials.push(floorMat);

  // Drifting glowing caustic mesh slightly above seabed (polygonOffset avoids z-fighting)
  const causticFloorGeo = floorGeo.clone();
  const causticFloorMat = new THREE.MeshBasicMaterial({
    map: textures.caustics,
    color: 0x38f9ff,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const causticFloorMesh = new THREE.Mesh(causticFloorGeo, causticFloorMat);
  causticFloorMesh.position.set(0, 0.08, -5);
  group.add(causticFloorMesh);
  geometries.push(causticFloorGeo);
  materials.push(causticFloorMat);

  // Animated shimmering top water surface plane
  const surfaceGeo = new THREE.PlaneGeometry(56, 26, 36, 18);
  surfaceGeo.rotateX(Math.PI / 2);
  const surfaceBaseY = new Float32Array(surfaceGeo.attributes.position.count);
  for (let i = 0; i < surfaceBaseY.length; i++) {
    surfaceBaseY[i] = surfaceGeo.attributes.position.getY(i);
  }
  const surfaceMat = new THREE.MeshStandardMaterial({
    map: textures.caustics,
    color: 0x38e8ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceMesh.position.set(0, 9.6, -4);
  group.add(surfaceMesh);
  geometries.push(surfaceGeo);
  materials.push(surfaceMat);

  // =========================================================
  // 3. 3D ROCKS & CORAL REEF FORMATIONS (Left, Right, Back)
  // =========================================================
  const rockMatA = new THREE.MeshStandardMaterial({
    color: 0x162b4d,
    emissive: 0x0b1530,
    emissiveIntensity: 0.35,
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });
  const rockMatB = new THREE.MeshStandardMaterial({
    color: 0x221b48,
    emissive: 0x130b2c,
    emissiveIntensity: 0.38,
    roughness: 0.82,
    metalness: 0.12,
    flatShading: true,
  });
  materials.push(rockMatA, rockMatB);

  const rockSpecs: Array<[number, number, number, number]> = [
    // Left reef shelf
    [-13.5, -2.5, 2.8, 1.1],
    [-11.2, -5.0, 2.3, 2.4],
    [-8.6, -7.2, 2.1, 3.7],
    [-15.2, -7.6, 3.4, 4.9],
    [-6.2, -9.8, 1.9, 5.2],
    // Right reef shelf
    [13.4, -2.8, 2.9, 6.1],
    [11.0, -5.4, 2.4, 7.3],
    [8.4, -7.8, 2.1, 8.5],
    [15.4, -8.2, 3.5, 9.4],
    [6.1, -10.0, 1.8, 10.6],
    // Rear deep ridge
    [-2.8, -13.2, 2.7, 11.2],
    [2.6, -13.6, 2.8, 12.8],
    [0.0, -14.8, 2.4, 14.1],
  ];

  rockSpecs.forEach(([rx, rz, radius, seed], idx) => {
    const rGeo = createDisplacedRockGeo(radius, seed);
    geometries.push(rGeo);
    const rock = new THREE.Mesh(rGeo, idx % 2 === 0 ? rockMatA : rockMatB);
    const gy = groundHeightAt(rx, rz);
    rock.position.set(rx, gy + radius * 0.25, rz);
    rock.rotation.y = seed * 0.9;
    group.add(rock);
  });

  // =========================================================
  // 4. GLOWING NEON CORALS (Pulsing Cyan, Blue, Purple, Magenta)
  // =========================================================
  const coralPalettes = [
    { color: 0x22d3ee, emissive: 0x00f5ff, tip: 0xa5f3fc }, // Neon Cyan
    { color: 0x3b82f6, emissive: 0x0ea5e9, tip: 0x93c5fd }, // Electric Blue
    { color: 0xd946ef, emissive: 0xf028ff, tip: 0xf5d0fe }, // Neon Magenta
    { color: 0xa855f7, emissive: 0x8b5cf6, tip: 0xddd6fe }, // Vivid Purple
    { color: 0xff4fa3, emissive: 0xff2e93, tip: 0xfbcfe8 }, // Neon Coral Pink
  ];

  const polypGeo = new THREE.SphereGeometry(0.16, 10, 10);
  geometries.push(polypGeo);

  const coralLocations: Array<[number, number, number, number]> = [
    // [x, z, scale, paletteIndex]
    [-12.6, -1.6, 1.15, 0],
    [-10.4, -3.8, 1.25, 2],
    [-8.9, -2.4, 0.95, 4],
    [-14.2, -5.2, 1.35, 3],
    [-7.2, -6.2, 1.05, 1],
    [-4.8, -8.5, 0.9, 0],
    [12.5, -1.8, 1.2, 2],
    [10.2, -3.9, 1.28, 0],
    [8.7, -2.2, 0.92, 3],
    [14.4, -5.6, 1.38, 4],
    [7.1, -6.5, 1.08, 1],
    [4.6, -8.8, 0.92, 2],
    [-1.8, -11.4, 1.12, 3],
    [2.1, -11.8, 1.15, 0],
  ];

  coralLocations.forEach(([cx, cz, scale, palIdx], idx) => {
    const pal = coralPalettes[palIdx % coralPalettes.length];
    const coralGroup = new THREE.Group();
    const gy = groundHeightAt(cx, cz);
    coralGroup.position.set(cx, gy - 0.15, cz);

    const stemMat = new THREE.MeshStandardMaterial({
      color: pal.color,
      emissive: pal.emissive,
      emissiveIntensity: 0.95,
      roughness: 0.32,
      metalness: 0.12,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: pal.tip,
      emissive: pal.emissive,
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.1,
    });
    materials.push(stemMat, tipMat);

    pulsingCorals.push({
      material: stemMat,
      baseIntensity: 0.85,
      amp: 0.55,
      speed: 1.1 + (idx % 4) * 0.28,
      phase: idx * 0.9,
    });
    pulsingCorals.push({
      material: tipMat,
      baseIntensity: 1.45,
      amp: 0.8,
      speed: 1.1 + (idx % 4) * 0.28,
      phase: idx * 0.9 + 0.35,
    });

    const branchCount = 4 + (idx % 3);
    for (let b = 0; b < branchCount; b++) {
      const ang = (Math.PI * 2 * b) / branchCount + idx * 0.4;
      const spread = (0.55 + (b % 3) * 0.32) * scale;
      const h = (1.5 + (b % 3) * 0.58) * scale;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(ang) * spread * 0.45, h * 0.48, Math.sin(ang) * spread * 0.45),
        new THREE.Vector3(Math.cos(ang) * spread, h, Math.sin(ang) * spread),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.12 * scale, 7, false);
      geometries.push(tubeGeo);
      const branchMesh = new THREE.Mesh(tubeGeo, stemMat);
      coralGroup.add(branchMesh);

      const tipPos = curve.getPoint(1);
      const tip = new THREE.Mesh(polypGeo, tipMat);
      tip.position.copy(tipPos);
      tip.scale.setScalar(scale * 0.95);
      coralGroup.add(tip);
    }

    group.add(coralGroup);
  });

  // =========================================================
  // 5. SWAYING UNDERWATER SEA PLANTS / KELP
  // =========================================================
  const plantPalette = [0x06b6d4, 0x10b981, 0x3b82f6, 0xa855f7, 0x2dd4bf];
  const plantMats = plantPalette.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.42,
      roughness: 0.48,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    materials.push(m);
    return m;
  });

  for (let i = 0; i < 28; i++) {
    const isLeft = i < 12;
    const isRight = i >= 12 && i < 24;
    const px = isLeft
      ? -15.5 + (i % 12) * 0.95 + (Math.random() - 0.5) * 0.6
      : isRight
        ? 5.0 + ((i - 12) % 12) * 0.95 + (Math.random() - 0.5) * 0.6
        : -4.2 + (i - 24) * 2.8;
    const pz = isLeft || isRight
      ? -1.2 - Math.random() * 8.5
      : -10.5 - Math.random() * 4.5;
    const gy = groundHeightAt(px, pz);
    const height = 2.6 + Math.random() * 3.4;

    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(px, gy - 0.1, pz);

    const mat = plantMats[i % plantMats.length];
    const bladesInClump = 2 + (i % 2);
    for (let k = 0; k < bladesInClump; k++) {
      const w = 0.24 + Math.random() * 0.12;
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-w * 0.5, 0);
      bladeShape.quadraticCurveTo(w * 0.8, height * 0.35, -w * 0.4, height * 0.72);
      bladeShape.quadraticCurveTo(w * 0.2, height * 0.9, 0, height);
      bladeShape.quadraticCurveTo(-w * 0.55, height * 0.75, -w * 0.9, height * 0.38);
      bladeShape.quadraticCurveTo(-w * 0.35, height * 0.18, -w * 0.5, 0);

      const bladeGeo = new THREE.ShapeGeometry(bladeShape, 8);
      geometries.push(bladeGeo);
      const bladeMesh = new THREE.Mesh(bladeGeo, mat);
      bladeMesh.rotation.y = (k * Math.PI) / bladesInClump + i * 0.4;
      bladeGroup.add(bladeMesh);
    }

    group.add(bladeGroup);
    swayingPlants.push({
      mesh: bladeGroup,
      baseRotZ: (Math.random() - 0.5) * 0.14,
      baseRotX: (Math.random() - 0.5) * 0.1,
      phase: Math.random() * Math.PI * 2,
      speed: 1.05 + Math.random() * 0.75,
      amp: 0.12 + Math.random() * 0.12,
    });
  }

  // =========================================================
  // 6. GLOWING 3D JELLYFISH SYSTEM (Cyan, Purple, Pink)
  // =========================================================
  const jellyProfile = [
    new THREE.Vector2(0.01, 0.72),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.62, 0.5),
    new THREE.Vector2(0.76, 0.22),
    new THREE.Vector2(0.8, 0.02),
    new THREE.Vector2(0.7, -0.05),
    new THREE.Vector2(0.55, 0.05),
  ];
  const jellyBellGeo = new THREE.LatheGeometry(jellyProfile, 22);
  const jellyCoreGeo = new THREE.SphereGeometry(0.32, 14, 12);
  geometries.push(jellyBellGeo, jellyCoreGeo);

  const jellySpecs: Array<{ x: number; y: number; z: number; color: number; emissive: number; scale: number }> = [
    { x: -11.5, y: 2.8, z: -3.2, color: 0x38f9ff, emissive: 0x00e5ff, scale: 0.92 }, // Cyan
    { x: 11.4, y: 3.4, z: -4.2, color: 0xe879f9, emissive: 0xc026d3, scale: 0.98 }, // Purple
    { x: -7.8, y: 5.2, z: -8.6, color: 0xff5ec4, emissive: 0xff2e93, scale: 0.78 }, // Pink
    { x: 8.2, y: 0.4, z: -5.8, color: 0x67e8f9, emissive: 0x06b6d4, scale: 0.82 }, // Cyan
    { x: -13.6, y: -0.5, z: -6.8, color: 0xc084fc, emissive: 0x9333ea, scale: 0.86 }, // Purple
    { x: 13.8, y: 5.6, z: -7.6, color: 0xf472b6, emissive: 0xec4899, scale: 0.74 }, // Pink
  ];

  jellySpecs.forEach((spec, idx) => {
    const jGroup = new THREE.Group();
    jGroup.position.set(spec.x, spec.y, spec.z);
    jGroup.scale.setScalar(spec.scale);

    const bellMat = new THREE.MeshPhysicalMaterial({
      color: spec.color,
      emissive: spec.emissive,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: spec.emissive,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    const tentacleMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      emissive: spec.emissive,
      emissiveIntensity: 1.1,
      roughness: 0.3,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    materials.push(bellMat, coreMat, tentacleMat);

    const bell = new THREE.Mesh(jellyBellGeo, bellMat);
    jGroup.add(bell);

    const core = new THREE.Mesh(jellyCoreGeo, coreMat);
    core.position.set(0, 0.26, 0);
    core.scale.set(1, 0.8, 1);
    jGroup.add(core);

    const tentacles: THREE.Mesh[] = [];
    const tCount = 6;
    for (let t = 0; t < tCount; t++) {
      const angle = (Math.PI * 2 * t) / tCount;
      const r = t % 2 === 0 ? 0.44 : 0.22;
      const len = t % 2 === 0 ? 2.15 : 1.65;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(angle) * 0.14, -len * 0.35, Math.sin(angle) * 0.14),
        new THREE.Vector3(-Math.cos(angle) * 0.12, -len * 0.7, -Math.sin(angle) * 0.12),
        new THREE.Vector3(Math.cos(angle) * 0.08, -len, Math.sin(angle) * 0.08),
      ]);
      const tGeo = new THREE.TubeGeometry(tCurve, 12, 0.028, 5, false);
      geometries.push(tGeo);
      const tMesh = new THREE.Mesh(tGeo, tentacleMat);
      tMesh.position.set(Math.cos(angle) * r, 0.04, Math.sin(angle) * r);
      jGroup.add(tMesh);
      tentacles.push(tMesh);
    }

    group.add(jGroup);
    jellyfishList.push({
      group: jGroup,
      bell,
      core,
      tentacles,
      baseX: spec.x,
      baseY: spec.y,
      baseZ: spec.z,
      bobAmp: 1.05 + (idx % 3) * 0.35,
      bobSpeed: 0.55 + (idx % 4) * 0.14,
      driftSpeed: 0.28 + (idx % 3) * 0.1,
      phase: idx * 1.45,
      scale: spec.scale,
    });
  });

  // =========================================================
  // 7. RISING 3D BUBBLE SYSTEM (InstancedMesh — 120 bubbles)
  // =========================================================
  const BUBBLE_COUNT = 120;
  const bubbleGeo = new THREE.SphereGeometry(1, 12, 10);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff9ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.38,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  geometries.push(bubbleGeo);
  materials.push(bubbleMat);

  const bubbleMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  bubbleMesh.frustumCulled = false;
  group.add(bubbleMesh);

  const bubbles: BubbleParticle[] = Array.from({ length: BUBBLE_COUNT }, (_, i) => {
    const sx = (Math.random() - 0.5) * 32;
    const sz = -1.5 - Math.random() * 11;
    const gy = groundHeightAt(sx, sz);
    return {
      x: sx,
      y: gy + Math.random() * 17,
      z: sz,
      radius: 0.05 + Math.random() * 0.19,
      speedY: 0.85 + Math.random() * 1.85,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 1.8 + Math.random() * 2.2,
      wobbleAmp: 0.18 + Math.random() * 0.38,
      spawnX: sx,
      spawnZ: sz + (i % 2) * 0.01,
    };
  });

  // =========================================================
  // 8. VOLUMETRIC UNDERWATER LIGHT SHAFTS (Sunbeams / God-Rays)
  // =========================================================
  const shaftGeo = new THREE.PlaneGeometry(5.6, 22);
  geometries.push(shaftGeo);

  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const bx = -14.5 + t * 29;
    const bz = -5.5 - (i % 3) * 3.4;
    const isCyan = i % 3 !== 2;
    const shaftMat = new THREE.MeshBasicMaterial({
      map: textures.lightRay,
      color: isCyan ? 0x67e8f9 : 0xc084fc,
      transparent: true,
      opacity: isCyan ? 0.24 : 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(shaftMat);

    const mesh = new THREE.Mesh(shaftGeo, shaftMat);
    mesh.position.set(bx, 1.5, bz);
    const baseRotZ = -0.18 + (i % 3) * 0.06;
    mesh.rotation.z = baseRotZ;
    group.add(mesh);

    lightShafts.push({
      mesh,
      material: shaftMat,
      baseX: bx,
      baseRotZ,
      phase: i * 0.85,
      speed: 0.42 + (i % 4) * 0.12,
      baseOpacity: isCyan ? 0.24 : 0.16,
    });
  }

  // =========================================================
  // 9. FLOATING UNDERWATER BIOLUMINESCENT LIGHT PARTICLES
  // =========================================================
  const PARTICLE_COUNT = 220;
  const pGeo = new THREE.BufferGeometry();
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const pSpeeds = new Float32Array(PARTICLE_COUNT);
  const pPhases = new Float32Array(PARTICLE_COUNT);
  const particlePalette = [
    new THREE.Color(0x67e8f9),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xe879f9),
    new THREE.Color(0xc084fc),
    new THREE.Color(0xfef08a),
  ];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 34;
    pPositions[i * 3 + 1] = -6.5 + Math.random() * 16;
    pPositions[i * 3 + 2] = -1 - Math.random() * 13;
    const c = particlePalette[i % particlePalette.length];
    pColors[i * 3] = c.r;
    pColors[i * 3 + 1] = c.g;
    pColors[i * 3 + 2] = c.b;
    pSpeeds[i] = 0.22 + Math.random() * 0.45;
    pPhases[i] = Math.random() * Math.PI * 2;
  }

  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    size: 0.36,
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const particleCloud = new THREE.Points(pGeo, pMat);
  group.add(particleCloud);
  geometries.push(pGeo);
  materials.push(pMat);

  scene.add(group);

  const spawnCelebrationBubbles = (count = 24) => {
    for (let i = 0; i < Math.min(count, bubbles.length); i++) {
      const b = bubbles[Math.floor(Math.random() * bubbles.length)];
      const sx = (Math.random() - 0.5) * 26;
      const sz = -2 - Math.random() * 7;
      b.spawnX = sx;
      b.spawnZ = sz;
      b.x = sx;
      b.z = sz;
      b.y = groundHeightAt(sx, sz) + 0.2 + Math.random() * 2.5;
      b.speedY = 2.6 + Math.random() * 2.0;
    }
  };

  const update = (dt: number, elapsed: number, intensity: number, celebrationBoost: number) => {
    const lum = Math.min(1.45, Math.max(0.4, intensity)) * (1 + celebrationBoost * 0.32);

    // 1. Animate dynamic underwater caustics & surface waves
    textures.caustics.offset.x = (elapsed * 0.045) % 1;
    textures.caustics.offset.y = Math.sin(elapsed * 0.35) * 0.14;
    causticFloorMat.opacity = (0.2 + Math.sin(elapsed * 1.4) * 0.06) * lum;

    const sPos = surfaceGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vz = sPos.getZ(i);
      const wave =
        Math.sin(vx * 0.26 + elapsed * 1.4) * 0.28 +
        Math.cos(vz * 0.32 + elapsed * 1.1) * 0.22;
      sPos.setY(i, surfaceBaseY[i] + wave);
    }
    sPos.needsUpdate = true;

    // 2. Dynamic underwater reef lights drifting & breathing
    cyanReefLight.intensity = (24 + Math.sin(elapsed * 1.3) * 6) * lum;
    cyanReefLight.position.x = -10 + Math.sin(elapsed * 0.55) * 2.4;
    magentaReefLight.intensity = (22 + Math.cos(elapsed * 1.15) * 6) * lum;
    magentaReefLight.position.x = 10 + Math.cos(elapsed * 0.48) * 2.4;
    centerCausticLight.position.x = Math.sin(elapsed * 0.7) * 5.2;
    centerCausticLight.intensity = (17 + Math.sin(elapsed * 2.1) * 4) * lum;

    // 3. Pulsing Neon Corals
    for (const c of pulsingCorals) {
      c.material.emissiveIntensity =
        (c.baseIntensity + Math.sin(elapsed * c.speed + c.phase) * c.amp) * lum;
    }

    // 4. Swaying underwater kelp & sea plants
    for (const p of swayingPlants) {
      p.mesh.rotation.z = p.baseRotZ + Math.sin(elapsed * p.speed + p.phase) * p.amp;
      p.mesh.rotation.x = p.baseRotX + Math.cos(elapsed * p.speed * 0.7 + p.phase) * (p.amp * 0.5);
    }

    // 5. Floating Glowing Jellyfish with rhythmic bell pulse & undulating tentacles
    for (const j of jellyfishList) {
      const pulsePhase = elapsed * j.bobSpeed * 2.6 + j.phase;
      const contraction = Math.sin(pulsePhase);
      j.group.position.y = j.baseY + Math.sin(elapsed * j.bobSpeed + j.phase) * j.bobAmp;
      j.group.position.x = j.baseX + Math.cos(elapsed * j.driftSpeed + j.phase) * 0.85;
      j.group.rotation.z = Math.sin(elapsed * j.driftSpeed + j.phase) * 0.14;

      // Bell squeeze animation
      const radialExpand = 1 + contraction * 0.13;
      const verticalSquash = 1 - contraction * 0.11;
      j.bell.scale.set(radialExpand, verticalSquash, radialExpand);
      j.core.scale.set(
        1 + contraction * 0.08,
        0.8 - contraction * 0.08,
        1 + contraction * 0.08
      );

      // Gentle tentacle wave
      for (let t = 0; t < j.tentacles.length; t++) {
        const tent = j.tentacles[t];
        tent.rotation.z = Math.sin(elapsed * 2.1 + j.phase + t * 0.85) * 0.22;
        tent.rotation.x = Math.cos(elapsed * 1.7 + j.phase + t * 0.65) * 0.16;
      }
    }

    // 6. Rising Multi-Size Bubbles (fade/shrink near water surface & respawn at reef bottom)
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      b.y += b.speedY * dt;
      b.wobblePhase += b.wobbleSpeed * dt;

      if (b.y > 9.4) {
        const sx = (Math.random() - 0.5) * 32;
        const sz = -1.5 - Math.random() * 11;
        b.spawnX = sx;
        b.spawnZ = sz;
        b.y = groundHeightAt(sx, sz) + 0.15;
        b.speedY = 0.85 + Math.random() * 1.85;
      }

      // Smooth fade-out taper as bubble approaches the top water surface (y > 6.8)
      const topFade = b.y > 6.8 ? Math.max(0.01, 1 - (b.y - 6.8) / 2.6) : 1;
      const bx = b.spawnX + Math.sin(b.wobblePhase) * b.wobbleAmp;
      const bz = b.spawnZ + Math.cos(b.wobblePhase * 0.8) * (b.wobbleAmp * 0.6);

      dummy.position.set(bx, b.y, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(b.radius * topFade);
      dummy.updateMatrix();
      bubbleMesh.setMatrixAt(i, dummy.matrix);
    }
    bubbleMesh.instanceMatrix.needsUpdate = true;

    // 7. Swaying volumetric sunbeams / god-rays
    for (const s of lightShafts) {
      s.mesh.position.x = s.baseX + Math.sin(elapsed * s.speed + s.phase) * 1.4;
      s.mesh.rotation.z = s.baseRotZ + Math.sin(elapsed * s.speed * 0.8 + s.phase) * 0.06;
      s.material.opacity =
        (s.baseOpacity + Math.sin(elapsed * s.speed * 1.7 + s.phase) * 0.06) * lum;
    }

    // 8. Drifting bioluminescent underwater light particles
    const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let py = posAttr.getY(i) + pSpeeds[i] * dt;
      let px = posAttr.getX(i) + Math.sin(elapsed * 0.9 + pPhases[i]) * 0.28 * dt;
      if (py > 9.4) {
        py = -6.8;
        px = (Math.random() - 0.5) * 34;
      }
      posAttr.setXY(i, px, py);
    }
    posAttr.needsUpdate = true;
    pMat.opacity = Math.min(0.95, 0.72 * lum);
  };

  const dispose = () => {
    scene.remove(group);
    scene.remove(hemiLight, sunLight, rimLight, cyanReefLight, magentaReefLight, centerCausticLight);
    backdropTex.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    group,
    update,
    spawnCelebrationBubbles,
    dispose,
  };
}

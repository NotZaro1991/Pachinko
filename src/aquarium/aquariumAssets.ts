import * as THREE from 'three';

export type FishSpecies =
  | 'neon_blue'
  | 'clown'
  | 'neon_yellow'
  | 'purple_fantasy'
  | 'golden'
  | 'rainbow'
  | 'legendary';

export interface ProceduralFishRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  tailPivot: THREE.Group;
  pectoralLeft: THREE.Mesh;
  pectoralRight: THREE.Mesh;
  dorsalFin: THREE.Mesh;
  auraMesh?: THREE.Mesh;
  haloMesh?: THREE.Mesh;
}

export interface AquariumTexturePack {
  glowSprite: THREE.CanvasTexture;
  lightRay: THREE.CanvasTexture;
  seabed: THREE.CanvasTexture;
  caustics: THREE.CanvasTexture;
  clownSkin: THREE.CanvasTexture;
  rainbowSkin: THREE.CanvasTexture;
  goldenSkin: THREE.CanvasTexture;
  legendarySkin: THREE.CanvasTexture;
  neonBlueSkin: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  wrapRepeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (wrapRepeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createAquariumTextures(maxAnisotropy: number): AquariumTexturePack {
  // 1. Soft radial glow sprite for particles & bioluminescent auras
  const [glowC, glowCtx] = makeCanvas(128, 128);
  const gGrad = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gGrad.addColorStop(0, 'rgba(255,255,255,1)');
  gGrad.addColorStop(0.28, 'rgba(180,245,255,0.85)');
  gGrad.addColorStop(0.6, 'rgba(90,190,255,0.28)');
  gGrad.addColorStop(1, 'rgba(0,0,0,0)');
  glowCtx.fillStyle = gGrad;
  glowCtx.fillRect(0, 0, 128, 128);
  const glowSprite = finalizeColorTexture(glowC, maxAnisotropy);

  // 2. Volumetric sunbeam / underwater god-ray shaft texture
  const [rayC, rayCtx] = makeCanvas(128, 256);
  const rayVert = rayCtx.createLinearGradient(0, 0, 0, 256);
  rayVert.addColorStop(0, 'rgba(165, 243, 252, 0.72)');
  rayVert.addColorStop(0.35, 'rgba(56, 189, 248, 0.34)');
  rayVert.addColorStop(0.75, 'rgba(139, 92, 246, 0.12)');
  rayVert.addColorStop(1, 'rgba(0, 0, 0, 0)');
  rayCtx.fillStyle = rayVert;
  rayCtx.fillRect(0, 0, 128, 256);
  // Feather horizontal edges smoothly
  rayCtx.globalCompositeOperation = 'destination-in';
  const rayHoriz = rayCtx.createLinearGradient(0, 0, 128, 0);
  rayHoriz.addColorStop(0, 'rgba(0,0,0,0)');
  rayHoriz.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  rayHoriz.addColorStop(0.5, 'rgba(255,255,255,1)');
  rayHoriz.addColorStop(0.75, 'rgba(255,255,255,0.55)');
  rayHoriz.addColorStop(1, 'rgba(0,0,0,0)');
  rayCtx.fillStyle = rayHoriz;
  rayCtx.fillRect(0, 0, 128, 256);
  const lightRay = finalizeColorTexture(rayC, maxAnisotropy);

  // 3. Seabed rippled sand texture
  const [sandC, sandCtx] = makeCanvas(256, 256);
  sandCtx.fillStyle = '#08203e';
  sandCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    const wave = Math.sin((y / 256) * Math.PI * 10) * 14;
    sandCtx.strokeStyle = y % 16 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(168, 85, 247, 0.12)';
    sandCtx.lineWidth = 4;
    sandCtx.beginPath();
    sandCtx.moveTo(0, y);
    sandCtx.bezierCurveTo(85, y + wave, 170, y - wave, 256, y);
    sandCtx.stroke();
  }
  const seabed = finalizeColorTexture(sandC, maxAnisotropy, true);
  seabed.repeat.set(5, 3);

  // 4. Underwater caustic net pattern
  const [caustC, caustCtx] = makeCanvas(256, 256);
  caustCtx.clearRect(0, 0, 256, 256);
  caustCtx.strokeStyle = 'rgba(125, 249, 255, 0.65)';
  caustCtx.lineWidth = 2.4;
  for (let i = 0; i < 18; i++) {
    const cx = ((i * 67) % 256);
    const cy = ((i * 113) % 256);
    const r = 24 + (i % 5) * 12;
    caustCtx.beginPath();
    caustCtx.ellipse(cx, cy, r * 1.35, r * 0.72, (i % 6) * 0.5, 0, Math.PI * 2);
    caustCtx.stroke();
  }
  const caustics = finalizeColorTexture(caustC, maxAnisotropy, true);
  caustics.repeat.set(3, 2);

  // 5. Clown fish orange & crisp white banded skin
  const [clownC, clownCtx] = makeCanvas(256, 128);
  const cGrad = clownCtx.createLinearGradient(0, 0, 0, 128);
  cGrad.addColorStop(0, '#ff5514');
  cGrad.addColorStop(0.5, '#ff7b1c');
  cGrad.addColorStop(1, '#e84118');
  clownCtx.fillStyle = cGrad;
  clownCtx.fillRect(0, 0, 256, 128);
  const drawClownBand = (x: number, w: number) => {
    clownCtx.fillStyle = '#140c14';
    clownCtx.fillRect(x - 4, 0, w + 8, 128);
    clownCtx.fillStyle = '#ffffff';
    clownCtx.fillRect(x, 0, w, 128);
  };
  drawClownBand(54, 24);
  drawClownBand(132, 28);
  drawClownBand(206, 16);
  const clownSkin = finalizeColorTexture(clownC, maxAnisotropy);

  // 6. Rainbow iridescent tropical fish texture
  const [rbC, rbCtx] = makeCanvas(256, 128);
  const rbGrad = rbCtx.createLinearGradient(0, 0, 256, 128);
  rbGrad.addColorStop(0, '#00f5ff');
  rbGrad.addColorStop(0.24, '#38bdf8');
  rbGrad.addColorStop(0.48, '#c084fc');
  rbGrad.addColorStop(0.7, '#ff3e9d');
  rbGrad.addColorStop(0.88, '#fbbf24');
  rbGrad.addColorStop(1, '#34d399');
  rbCtx.fillStyle = rbGrad;
  rbCtx.fillRect(0, 0, 256, 128);
  // Subtle shimmering scale arcs
  rbCtx.strokeStyle = 'rgba(255,255,255,0.28)';
  rbCtx.lineWidth = 1.6;
  for (let x = 16; x < 248; x += 18) {
    for (let y = 12; y < 120; y += 16) {
      rbCtx.beginPath();
      rbCtx.arc(x + ((y / 16) % 2) * 9, y, 7, -Math.PI * 0.4, Math.PI * 0.4);
      rbCtx.stroke();
    }
  }
  const rainbowSkin = finalizeColorTexture(rbC, maxAnisotropy);

  // 7. Golden imperial koi fish skin
  const [goldC, goldCtx] = makeCanvas(256, 128);
  const gdGrad = goldCtx.createLinearGradient(0, 0, 0, 128);
  gdGrad.addColorStop(0, '#fff4b8');
  gdGrad.addColorStop(0.42, '#fbbf24');
  gdGrad.addColorStop(0.82, '#f59e0b');
  gdGrad.addColorStop(1, '#b45309');
  goldCtx.fillStyle = gdGrad;
  goldCtx.fillRect(0, 0, 256, 128);
  goldCtx.fillStyle = 'rgba(255, 251, 235, 0.35)';
  for (let x = 20; x < 240; x += 22) {
    goldCtx.beginPath();
    goldCtx.ellipse(x, 42, 8, 16, 0.3, 0, Math.PI * 2);
    goldCtx.fill();
  }
  const goldenSkin = finalizeColorTexture(goldC, maxAnisotropy);

  // 8. Rare Legendary Celestial Dragon-Koi skin
  const [legC, legCtx] = makeCanvas(256, 128);
  const lgGrad = legCtx.createLinearGradient(0, 0, 256, 0);
  lgGrad.addColorStop(0, '#e0faff');
  lgGrad.addColorStop(0.3, '#38f9ff');
  lgGrad.addColorStop(0.6, '#c084fc');
  lgGrad.addColorStop(0.85, '#ff47b8');
  lgGrad.addColorStop(1, '#fde047');
  legCtx.fillStyle = lgGrad;
  legCtx.fillRect(0, 0, 256, 128);
  // Luminous royal gold markings
  legCtx.strokeStyle = 'rgba(255, 245, 175, 0.85)';
  legCtx.lineWidth = 4;
  legCtx.beginPath();
  legCtx.moveTo(20, 64);
  legCtx.bezierCurveTo(90, 22, 165, 104, 240, 58);
  legCtx.stroke();
  const legendarySkin = finalizeColorTexture(legC, maxAnisotropy);

  // 9. Neon Blue electric stripe skin
  const [nbC, nbCtx] = makeCanvas(256, 128);
  const nbGrad = nbCtx.createLinearGradient(0, 0, 0, 128);
  nbGrad.addColorStop(0, '#0284c7');
  nbGrad.addColorStop(0.38, '#0ea5e9');
  nbGrad.addColorStop(0.52, '#67e8f9');
  nbGrad.addColorStop(0.68, '#1d4ed8');
  nbGrad.addColorStop(1, '#1e1b4b');
  nbCtx.fillStyle = nbGrad;
  nbCtx.fillRect(0, 0, 256, 128);
  nbCtx.fillStyle = '#a5f3fc';
  nbCtx.fillRect(0, 56, 256, 14);
  const neonBlueSkin = finalizeColorTexture(nbC, maxAnisotropy);

  return {
    glowSprite,
    lightRay,
    seabed,
    caustics,
    clownSkin,
    rainbowSkin,
    goldenSkin,
    legendarySkin,
    neonBlueSkin,
    dispose: () => {
      glowSprite.dispose();
      lightRay.dispose();
      seabed.dispose();
      caustics.dispose();
      clownSkin.dispose();
      rainbowSkin.dispose();
      goldenSkin.dispose();
      legendarySkin.dispose();
      neonBlueSkin.dispose();
    },
  };
}

/**
 * Shared procedural geometries so multiple fish share GPU buffers cleanly.
 */
export interface SharedFishGeometries {
  sleekBody: THREE.BufferGeometry;
  plumpBody: THREE.BufferGeometry;
  discBody: THREE.BufferGeometry;
  forkedTail: THREE.BufferGeometry;
  roundedTail: THREE.BufferGeometry;
  veilTail: THREE.BufferGeometry;
  dorsalSleek: THREE.BufferGeometry;
  dorsalFlow: THREE.BufferGeometry;
  pectoralFin: THREE.BufferGeometry;
  eyeSphere: THREE.BufferGeometry;
  pupilSphere: THREE.BufferGeometry;
  schoolFishMerged: THREE.BufferGeometry;
  dispose: () => void;
}

function createLatheFishBody(
  profile: Array<[number, number]>,
  scaleX: number,
  scaleY: number,
  scaleZ: number
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 18);
  // Rotate so nose points along +X and tail along -X
  geo.rotateZ(-Math.PI / 2);
  geo.scale(scaleX, scaleY, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedFin(
  points: Array<[number, number]>,
  depth = 0.03
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.4,
    bevelSize: depth * 0.35,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export function createSharedFishGeometries(): SharedFishGeometries {
  // Streamlined fish body (nose at +X, tail peduncle at -X)
  const sleekProfile: Array<[number, number]> = [
    [0.01, -0.95],
    [0.12, -0.78],
    [0.24, -0.45],
    [0.34, -0.05],
    [0.36, 0.25],
    [0.28, 0.58],
    [0.14, 0.84],
    [0.01, 0.98],
  ];
  const sleekBody = createLatheFishBody(sleekProfile, 1.0, 0.92, 0.54);

  const plumpProfile: Array<[number, number]> = [
    [0.01, -0.82],
    [0.16, -0.62],
    [0.34, -0.25],
    [0.44, 0.12],
    [0.39, 0.48],
    [0.22, 0.76],
    [0.01, 0.92],
  ];
  const plumpBody = createLatheFishBody(plumpProfile, 0.92, 1.02, 0.62);

  const discProfile: Array<[number, number]> = [
    [0.01, -0.76],
    [0.18, -0.58],
    [0.48, -0.18],
    [0.58, 0.12],
    [0.42, 0.5],
    [0.16, 0.78],
    [0.01, 0.92],
  ];
  const discBody = createLatheFishBody(discProfile, 0.88, 1.18, 0.36);

  // Forked tail fin anchored at origin (x = 0) extending backward (-X)
  const forkedTail = createExtrudedFin(
    [
      [0.0, 0.08],
      [-0.62, 0.48],
      [-0.44, 0.0],
      [-0.62, -0.48],
      [0.0, -0.08],
    ],
    0.028
  );

  // Rounded playful tail (clown / golden)
  const roundedTail = createExtrudedFin(
    [
      [0.0, 0.11],
      [-0.25, 0.32],
      [-0.5, 0.36],
      [-0.58, 0.12],
      [-0.58, -0.12],
      [-0.5, -0.36],
      [-0.25, -0.32],
      [0.0, -0.11],
    ],
    0.028
  );

  // Long flowing veil tail (purple fantasy / legendary)
  const veilTail = createExtrudedFin(
    [
      [0.0, 0.1],
      [-0.45, 0.56],
      [-1.08, 0.64],
      [-0.78, 0.14],
      [-1.12, -0.12],
      [-0.96, -0.62],
      [-0.36, -0.48],
      [0.0, -0.1],
    ],
    0.022
  );

  // Sleek dorsal fin
  const dorsalSleek = createExtrudedFin(
    [
      [0.24, 0.0],
      [0.06, 0.42],
      [-0.44, 0.34],
      [-0.52, 0.0],
    ],
    0.024
  );

  // Flowing dorsal ribbon fin
  const dorsalFlow = createExtrudedFin(
    [
      [0.34, 0.0],
      [0.12, 0.62],
      [-0.56, 0.68],
      [-0.86, 0.36],
      [-0.58, 0.0],
    ],
    0.02
  );

  // Pectoral side fin
  const pectoralFin = createExtrudedFin(
    [
      [0.0, 0.04],
      [-0.32, 0.14],
      [-0.42, -0.14],
      [-0.1, -0.12],
    ],
    0.018
  );

  const eyeSphere = new THREE.SphereGeometry(0.085, 10, 10);
  const pupilSphere = new THREE.SphereGeometry(0.048, 8, 8);

  // Compact stylized 3D silhouette for instanced small school fish
  const schoolShape = new THREE.Shape();
  schoolShape.moveTo(0.42, 0.0);
  schoolShape.quadraticCurveTo(0.18, 0.18, -0.18, 0.12);
  schoolShape.lineTo(-0.46, 0.22);
  schoolShape.lineTo(-0.34, 0.0);
  schoolShape.lineTo(-0.46, -0.22);
  schoolShape.lineTo(-0.18, -0.12);
  schoolShape.quadraticCurveTo(0.18, -0.18, 0.42, 0.0);
  const schoolFishMerged = new THREE.ExtrudeGeometry(schoolShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  schoolFishMerged.translate(0, 0, -0.04);
  schoolFishMerged.computeVertexNormals();

  return {
    sleekBody,
    plumpBody,
    discBody,
    forkedTail,
    roundedTail,
    veilTail,
    dorsalSleek,
    dorsalFlow,
    pectoralFin,
    eyeSphere,
    pupilSphere,
    schoolFishMerged,
    dispose: () => {
      sleekBody.dispose();
      plumpBody.dispose();
      discBody.dispose();
      forkedTail.dispose();
      roundedTail.dispose();
      veilTail.dispose();
      dorsalSleek.dispose();
      dorsalFlow.dispose();
      pectoralFin.dispose();
      eyeSphere.dispose();
      pupilSphere.dispose();
      schoolFishMerged.dispose();
    },
  };
}

/**
 * Builds a composite multi-part 3D fish rig (7–10 distinct meshes per fish)
 * tailored to each of the 7 hero/legendary species.
 */
export function buildProceduralFish(
  species: FishSpecies,
  geos: SharedFishGeometries,
  textures: AquariumTexturePack,
  materialBin: THREE.Material[]
): ProceduralFishRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  let bodyGeo = geos.sleekBody;
  let tailGeo = geos.forkedTail;
  let dorsalGeo = geos.dorsalSleek;
  let tailX = -0.78;
  let dorsalY = 0.28;
  let eyePos: [number, number, number] = [0.58, 0.1, 0.14];

  let bodyMat: THREE.Material;
  let finMat: THREE.Material;
  let accentStripeColor: number | null = null;

  switch (species) {
    case 'neon_blue': {
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: textures.neonBlueSkin,
        color: 0x38e8ff,
        emissive: 0x00a8ff,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.9,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      });
      accentStripeColor = 0x7df9ff;
      break;
    }
    case 'clown': {
      bodyGeo = geos.plumpBody;
      tailGeo = geos.roundedTail;
      tailX = -0.7;
      dorsalY = 0.36;
      eyePos = [0.52, 0.12, 0.19];
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: textures.clownSkin,
        color: 0xffffff,
        emissive: 0xff4d00,
        emissiveIntensity: 0.28,
        roughness: 0.26,
        metalness: 0.12,
        clearcoat: 0.7,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0xff7b1c,
        emissive: 0xff5a1f,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.08,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      break;
    }
    case 'neon_yellow': {
      bodyGeo = geos.discBody;
      tailGeo = geos.forkedTail;
      tailX = -0.66;
      dorsalY = 0.44;
      eyePos = [0.46, 0.14, 0.14];
      bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0xffe600,
        emissive: 0xfacc15,
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.32,
        clearcoat: 0.85,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x00e5ff,
        emissiveIntensity: 0.75,
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      });
      accentStripeColor = 0xfef08a;
      break;
    }
    case 'purple_fantasy': {
      bodyGeo = geos.sleekBody;
      tailGeo = geos.veilTail;
      dorsalGeo = geos.dorsalFlow;
      tailX = -0.76;
      dorsalY = 0.25;
      bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.78,
        roughness: 0.22,
        metalness: 0.38,
        clearcoat: 1.0,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xe879f9,
        emissiveIntensity: 0.92,
        roughness: 0.25,
        metalness: 0.18,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
      });
      accentStripeColor = 0xf0abfc;
      break;
    }
    case 'golden': {
      bodyGeo = geos.plumpBody;
      tailGeo = geos.veilTail;
      dorsalGeo = geos.dorsalFlow;
      tailX = -0.7;
      dorsalY = 0.34;
      eyePos = [0.54, 0.12, 0.18];
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: textures.goldenSkin,
        color: 0xffd740,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.16,
        metalness: 0.88,
        clearcoat: 1.0,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.72,
        roughness: 0.24,
        metalness: 0.45,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      });
      break;
    }
    case 'rainbow': {
      bodyGeo = geos.discBody;
      tailGeo = geos.forkedTail;
      dorsalGeo = geos.dorsalFlow;
      tailX = -0.66;
      dorsalY = 0.44;
      eyePos = [0.46, 0.14, 0.14];
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: textures.rainbowSkin,
        color: 0xffffff,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.42,
        iridescence: 1.0,
        iridescenceIOR: 1.35,
        clearcoat: 1.0,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0xff6bd6,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.78,
        roughness: 0.26,
        metalness: 0.25,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      });
      break;
    }
    case 'legendary': {
      bodyGeo = geos.sleekBody;
      tailGeo = geos.veilTail;
      dorsalGeo = geos.dorsalFlow;
      tailX = -0.82;
      dorsalY = 0.27;
      eyePos = [0.6, 0.12, 0.15];
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: textures.legendarySkin,
        color: 0xffffff,
        emissive: 0x38f9ff,
        emissiveIntensity: 0.85,
        roughness: 0.14,
        metalness: 0.75,
        iridescence: 1.0,
        clearcoat: 1.0,
      });
      finMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xff47b8,
        emissiveIntensity: 1.05,
        roughness: 0.2,
        metalness: 0.35,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      });
      accentStripeColor = 0xfef08a;
      break;
    }
  }

  materialBin.push(bodyMat, finMat);

  // 1. Primary sculpted body
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyGroup.add(bodyMesh);

  // 2. Articulated tail pivot + caudal fin
  const tailPivot = new THREE.Group();
  tailPivot.position.set(tailX, 0, 0);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);
  bodyGroup.add(tailPivot);

  // 3. Dorsal fin & ventral fin
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.position.set(0.02, dorsalY, 0);
  bodyGroup.add(dorsalFin);

  const ventralFin = new THREE.Mesh(geos.pectoralFin, finMat);
  ventralFin.position.set(-0.14, -dorsalY * 0.82, 0);
  ventralFin.rotation.z = 0.45;
  ventralFin.scale.set(0.95, -0.85, 1);
  bodyGroup.add(ventralFin);

  // 4. Pair of flapping pectoral fins
  const pectoralLeft = new THREE.Mesh(geos.pectoralFin, finMat);
  pectoralLeft.position.set(0.18, -0.08, 0.18);
  pectoralLeft.rotation.y = -0.45;
  bodyGroup.add(pectoralLeft);

  const pectoralRight = new THREE.Mesh(geos.pectoralFin, finMat);
  pectoralRight.position.set(0.18, -0.08, -0.18);
  pectoralRight.rotation.y = 0.45;
  bodyGroup.add(pectoralRight);

  // 5. Eyes (sclera + dark glossy pupil on both sides)
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbfdbfe,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x04060d,
    roughness: 0.08,
    metalness: 0.5,
  });
  materialBin.push(eyeWhiteMat, pupilMat);

  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(geos.eyeSphere, eyeWhiteMat);
    eye.position.set(eyePos[0], eyePos[1], eyePos[2] * side);
    bodyGroup.add(eye);

    const pupil = new THREE.Mesh(geos.pupilSphere, pupilMat);
    pupil.position.set(eyePos[0] + 0.04, eyePos[1], (eyePos[2] + 0.055) * side);
    bodyGroup.add(pupil);
  }

  // 6. Optional glowing neon lateral trim bar
  if (accentStripeColor !== null) {
    const stripeMat = new THREE.MeshStandardMaterial({
      color: accentStripeColor,
      emissive: accentStripeColor,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    materialBin.push(stripeMat);
    const stripeGeo = new THREE.CapsuleGeometry(0.025, 0.72, 4, 8);
    stripeGeo.rotateZ(Math.PI / 2);
    for (const side of [1, -1]) {
      const sMesh = new THREE.Mesh(stripeGeo, stripeMat);
      sMesh.position.set(0.04, 0.02, 0.185 * side);
      bodyGroup.add(sMesh);
    }
    // Dispose stripe geo via userData reference when root is cleaned up
    bodyGroup.userData.extraGeos = [stripeGeo];
  }

  // 7. Rare Legendary Fish luminous celestial halo + bioluminescent aura sprite + whiskers
  let auraMesh: THREE.Mesh | undefined;
  let haloMesh: THREE.Mesh | undefined;
  if (species === 'legendary') {
    const haloGeo = new THREE.TorusGeometry(0.54, 0.024, 8, 32);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.8,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.85,
    });
    haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0.2, 0.02, 0);
    haloMesh.rotation.y = Math.PI / 2;
    bodyGroup.add(haloMesh);

    const auraGeo = new THREE.PlaneGeometry(3.8, 2.3);
    const auraMat = new THREE.MeshBasicMaterial({
      map: textures.glowSprite,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.set(-0.2, 0, 0);
    bodyGroup.add(auraMesh);

    materialBin.push(haloMat, auraMat);
    const extra = (bodyGroup.userData.extraGeos as THREE.BufferGeometry[] | undefined) ?? [];
    extra.push(haloGeo, auraGeo);
    bodyGroup.userData.extraGeos = extra;
  }

  return {
    root,
    bodyGroup,
    tailPivot,
    pectoralLeft,
    pectoralRight,
    dorsalFin,
    auraMesh,
    haloMesh,
  };
}

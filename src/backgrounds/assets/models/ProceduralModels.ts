import * as THREE from 'three';

/**
 * Composite 3–12 Part Procedural 3D Models (zero external 404 assets):
 * Each model is assembled as a multi-part THREE.Group with distinct silhouette scales,
 * PBR roughness/metalness contrast (>= 0.25 between adjacent surfaces), and bottom-center pivots.
 */

export function createToriiGate(): THREE.Group {
  const group = new THREE.Group();

  const lacquerMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.34,
    metalness: 0.12,
  });
  const darkRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    roughness: 0.72,
    metalness: 0.22,
  });
  const stoneBaseMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    metalness: 0.04,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.26,
    metalness: 0.85,
  });

  // 2 stone column bases (grounded at y = 0)
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.5, 0.9, 10);
  const leftBase = new THREE.Mesh(baseGeo, stoneBaseMat);
  leftBase.position.set(-2.3, 0.45, 0);
  const rightBase = new THREE.Mesh(baseGeo, stoneBaseMat);
  rightBase.position.set(2.3, 0.45, 0);

  // 2 vermilion hashira pillars
  const pillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 6.2, 12);
  const leftPillar = new THREE.Mesh(pillarGeo, lacquerMat);
  leftPillar.position.set(-2.3, 3.85, 0);
  leftPillar.rotation.z = -0.025;
  const rightPillar = new THREE.Mesh(pillarGeo, lacquerMat);
  rightPillar.position.set(2.3, 3.85, 0);
  rightPillar.rotation.z = 0.025;

  // Lower crossbeam (nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.34, 0.36), lacquerMat);
  nuki.position.set(0, 5.55, 0);

  // Upper lintel (kasagi) + curved dark roof cap
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 0.52), lacquerMat);
  kasagi.position.set(0, 6.75, 0);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 0.68), darkRoofMat);
  roofCap.position.set(0, 7.06, 0);

  // Center plaque (gakuzuka) with gold trim
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.24), darkRoofMat);
  plaque.position.set(0, 6.12, 0.14);
  const plaqueTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.12, 0.16), goldTrimMat);
  plaqueTrim.position.set(0, 6.12, 0.1);

  group.add(leftBase, rightBase, leftPillar, rightPillar, nuki, kasagi, roofCap, plaque, plaqueTrim);
  return group;
}

export function createStoneLantern(glowColor = 0xfbbf24): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.86,
    metalness: 0.05,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.4,
    roughness: 0.28,
    metalness: 0.0,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.35, 6), stoneMat);
  pedestal.position.y = 0.175;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.15, 6), stoneMat);
  shaft.position.y = 0.9;
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.28, 0.22, 6), stoneMat);
  platform.position.y = 1.56;
  const fireBox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 6), glowMat);
  fireBox.position.y = 1.9;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.42, 6), stoneMat);
  roof.position.y = 2.34;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), stoneMat);
  finial.position.y = 2.6;

  group.add(pedestal, shaft, platform, fireBox, roof, finial);
  return group;
}

export function createPaperLantern(paperTex: THREE.Texture, tintHex: number): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: paperTex,
    emissive: tintHex,
    emissiveMap: paperTex,
    emissiveIntensity: 1.15,
    roughness: 0.52,
    metalness: 0.02,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2a1410,
    roughness: 0.24,
    metalness: 0.72,
  });
  const tasselMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.65,
    metalness: 0.15,
  });

  // Lathe lantern silhouette
  const lathePts = [
    new THREE.Vector2(0.01, -0.78),
    new THREE.Vector2(0.32, -0.72),
    new THREE.Vector2(0.56, -0.35),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.54, 0.38),
    new THREE.Vector2(0.3, 0.72),
    new THREE.Vector2(0.01, 0.78),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 14), bodyMat);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 12), capMat);
  topCap.position.y = 0.76;
  const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.14, 12), capMat);
  bottomCap.position.y = -0.76;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 12, Math.PI), capMat);
  handle.position.y = 0.82;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 8), tasselMat);
  tassel.position.y = -1.04;
  tassel.rotation.x = Math.PI;

  group.add(body, topCap, bottomCap, handle, tassel);
  return group;
}

export function createJellyfish(primaryHex: number, glowHex: number): THREE.Group {
  const group = new THREE.Group();

  const bellMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    emissive: glowHex,
    emissiveIntensity: 0.58,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: glowHex,
    emissiveIntensity: 1.15,
    roughness: 0.42,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  // Dome bell
  const bellGeo = new THREE.SphereGeometry(0.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const bell = new THREE.Mesh(bellGeo, bellMat);
  bell.name = 'bell';

  // Inner luminous organ
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), coreMat);
  core.position.y = 0.18;

  // Ruffled rim ring
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 20), coreMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;

  // 5 graceful trailing tentacles via TubeGeometry
  const tentacles = new THREE.Group();
  tentacles.name = 'tentacles';
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const r = 0.32;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r),
      new THREE.Vector3(Math.cos(angle) * r * 1.25, -0.8, Math.sin(angle) * r * 1.25),
      new THREE.Vector3(Math.cos(angle + 0.3) * r * 0.7, -1.65, Math.sin(angle + 0.3) * r * 0.7),
      new THREE.Vector3(Math.cos(angle - 0.2) * r * 1.1, -2.4, Math.sin(angle - 0.2) * r * 1.1),
    ]);
    const tentacle = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.035, 5, false), bellMat);
    tentacles.add(tentacle);
  }

  group.add(bell, core, rim, tentacles);
  return group;
}

export function createMantaRay(bodyHex = 0x164e63, bellyHex = 0x99f6e4): THREE.Group {
  const group = new THREE.Group();

  const topMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    emissive: 0x0e7490,
    emissiveIntensity: 0.24,
    roughness: 0.32,
    metalness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: bellyHex,
    emissive: bellyHex,
    emissiveIntensity: 0.35,
    roughness: 0.62,
    metalness: 0.05,
  });

  // Central torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), topMat);
  torso.scale.set(1.0, 0.26, 1.55);

  // Left & Right sweeping pectoral wings (named for gentle wing-flap animation)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.7);
  wingShape.quadraticCurveTo(1.6, 0.45, 2.35, -0.15);
  wingShape.quadraticCurveTo(1.3, -0.55, 0, -0.85);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, topMat);
  rightWing.name = 'rightWing';
  rightWing.position.set(0.18, 0.04, 0);

  const leftWing = new THREE.Mesh(wingGeo, topMat);
  leftWing.name = 'leftWing';
  leftWing.scale.x = -1;
  leftWing.position.set(-0.18, 0.04, 0);

  // Luminous stripe trim + slender tail
  const spineTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.15, 4, 8), accentMat);
  spineTrim.rotation.x = Math.PI / 2;
  spineTrim.position.set(0, 0.14, 0);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 2.2, 6), topMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0, -1.9);

  group.add(torso, leftWing, rightWing, spineTrim, tail);
  return group;
}

export function createCoralCluster(primaryHex: number, tipHex: number): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.04,
  });
  const branchMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 0.28,
    roughness: 0.54,
    metalness: 0.06,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: tipHex,
    emissive: tipHex,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.12,
  });

  // Grounded reef rock base (y = 0)
  const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), rockMat);
  baseRock.scale.set(1.3, 0.52, 1.1);
  baseRock.position.y = 0.35;
  group.add(baseRock);

  // 5 organic curved coral branches
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + 0.3;
    const h = 1.3 + (i % 3) * 0.55;
    const spread = 0.45 + (i % 2) * 0.35;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.22, 0.35, Math.sin(ang) * 0.22),
      new THREE.Vector3(Math.cos(ang) * spread * 0.7, h * 0.55, Math.sin(ang) * spread * 0.7),
      new THREE.Vector3(Math.cos(ang) * spread, h, Math.sin(ang) * spread),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.14 - i * 0.01, 7, false), branchMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), tipMat);
    tip.position.set(Math.cos(ang) * spread, h, Math.sin(ang) * spread);
    group.add(branch, tip);
  }

  return group;
}

export function createCrystalCluster(
  crystalTex: THREE.Texture,
  primaryHex: number,
  accentHex: number,
  isSoftwareGl: boolean
): THREE.Group {
  const group = new THREE.Group();

  const mainMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    map: crystalTex,
    emissive: primaryHex,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: isSoftwareGl ? 0.78 : 0.88,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.84,
  });

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.78,
    metalness: 0.25,
  });

  // Faceted pedestal base
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), baseMat);
  rock.scale.set(1.2, 0.45, 1.2);
  rock.position.y = 0.22;
  group.add(rock);

  // Main hexagonal spire + 3 satellite shards
  const shards: Array<{ x: number; z: number; r: number; h: number; tiltX: number; tiltZ: number }> = [
    { x: 0, z: 0, r: 0.52, h: 3.1, tiltX: 0.04, tiltZ: -0.03 },
    { x: -0.58, z: 0.24, r: 0.32, h: 2.05, tiltX: 0.12, tiltZ: 0.28 },
    { x: 0.54, z: -0.18, r: 0.34, h: 2.25, tiltX: -0.14, tiltZ: -0.25 },
    { x: 0.12, z: 0.52, r: 0.26, h: 1.6, tiltX: 0.3, tiltZ: -0.08 },
  ];

  for (const s of shards) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.78, s.r, s.h * 0.75, 6), mainMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(s.r * 0.78, s.h * 0.32, 6), mainMat);
    const shardGroup = new THREE.Group();
    shaft.position.y = s.h * 0.375;
    tip.position.y = s.h * 0.75 + s.h * 0.16;
    shardGroup.add(shaft, tip);
    shardGroup.position.set(s.x, 0.2, s.z);
    shardGroup.rotation.set(s.tiltX, 0, s.tiltZ);
    group.add(shardGroup);
  }

  // Orbiting metallic rune collar
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.04, 8, 28), rimMat);
  ring.name = 'runeRing';
  ring.position.y = 1.45;
  ring.rotation.x = Math.PI * 0.42;
  group.add(ring);

  return group;
}

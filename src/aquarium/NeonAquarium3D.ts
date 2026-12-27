import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildProceduralFish,
  createAquariumTextures,
  createSharedFishGeometries,
  type AquariumTexturePack,
  type FishSpecies,
  type ProceduralFishRig,
  type SharedFishGeometries,
} from './aquariumAssets';
import {
  buildAquariumEnvironment,
  type AquariumEnvironmentRig,
} from './aquariumEnvironment';

type SwimmingPattern =
  | 'dart_glide'
  | 'reef_bounce'
  | 'wide_arc'
  | 'serene_veil'
  | 'regal_cruise'
  | 'iridescent_bank'
  | 'legendary_wave';

interface HeroFishAgent {
  species: FishSpecies;
  pattern: SwimmingPattern;
  rig: ProceduralFishRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetDir: 1 | -1;
  currentYaw: number;
  baseSpeed: number;
  scale: number;
  phase: number;
  tailFreq: number;
  bobAmp: number;
  bobFreq: number;
  turnTimer: number;
  burstTimer: number;
  laneYMin: number;
  laneYMax: number;
  laneZMin: number;
  laneZMax: number;
}

interface SchoolMember {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  size: number;
  phase: number;
  wiggleSpeed: number;
}

interface FishSchoolFlock {
  x: number;
  y: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  baseY: number;
  baseZ: number;
  waveFreq: number;
  waveAmpY: number;
  waveAmpZ: number;
  phase: number;
  turnTimer: number;
  currentYaw: number;
  members: SchoolMember[];
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class NeonAquarium3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private envMapTex: THREE.Texture | null = null;

  private textures: AquariumTexturePack;
  private fishGeos: SharedFishGeometries;
  private envRig: AquariumEnvironmentRig;
  private fishMaterials: THREE.Material[] = [];
  private heroFish: HeroFishAgent[] = [];

  // Instanced Small School Fish (Species #7)
  private schoolInstancedMesh: THREE.InstancedMesh;
  private schools: FishSchoolFlock[] = [];
  private totalSchoolFish = 0;

  // Pre-allocated scratch helpers (zero per-frame GC)
  private readonly _dummy = new THREE.Object3D();

  // Loop & reactive parameters
  private frameId = 0;
  private destroyed = false;
  private contextLost = false;
  private lastTime = 0;
  private elapsed = 0;
  private intensity = 1;
  private reducedMotion = false;
  private celebrationBoost = 0;

  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    this.renderer.shadowMap.enabled = false;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    this.container.appendChild(canvas);

    // Scene with luminous deep ocean blue background + depth-matched atmospheric fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x051b38);
    this.scene.fog = new THREE.FogExp2(0x07244a, 0.028);

    const width = Math.max(320, window.innerWidth);
    const height = Math.max(480, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    this.camera.position.set(0, 0.7, 17.5);
    this.camera.lookAt(0, 0.3, -4);
    this.renderer.setSize(width, height, false);

    // Procedural Studio Environment Map for metallic Golden Fish, Rainbow iridescence & glass bubbles
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMapTex;
    pmremGenerator.dispose();

    // Create procedural textures & shared geometries
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createAquariumTextures(maxAniso);
    this.fishGeos = createSharedFishGeometries();

    // Build 3D underwater reef, glowing neon corals, kelp, jellyfish, bubbles & volumetric lighting
    this.envRig = buildAquariumEnvironment(this.scene, this.textures);

    // Build all 7 hero/legendary composite 3D fish species
    this.spawnHeroFish();

    // Build Species #7: Small School Fish (4 flocks of 18 fish = 72 instanced 3D schooling fish)
    this.schoolInstancedMesh = this.buildSmallFishSchools();
    this.scene.add(this.schoolInstancedMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);
  }

  private spawnHeroFish(): void {
    const roster: Array<{
      species: FishSpecies;
      count: number;
      pattern: SwimmingPattern;
      speedRange: [number, number];
      scaleRange: [number, number];
      yRange: [number, number];
      zRange: [number, number];
      tailFreq: number;
    }> = [
      // 1. Neon Blue Fish (brisk darting reef runners)
      {
        species: 'neon_blue',
        count: 5,
        pattern: 'dart_glide',
        speedRange: [2.6, 4.1],
        scaleRange: [0.68, 0.96],
        yRange: [-2.4, 5.8],
        zRange: [-8.5, 2.2],
        tailFreq: 9.2,
      },
      // 2. Tropical Clown Fish (playful bouncy reef dwellers near neon corals)
      {
        species: 'clown',
        count: 4,
        pattern: 'reef_bounce',
        speedRange: [1.45, 2.45],
        scaleRange: [0.62, 0.88],
        yRange: [-4.4, 1.4],
        zRange: [-6.5, 2.5],
        tailFreq: 8.6,
      },
      // 3. Neon Yellow Fish (graceful mid-water arcs)
      {
        species: 'neon_yellow',
        count: 4,
        pattern: 'wide_arc',
        speedRange: [2.0, 3.1],
        scaleRange: [0.72, 1.0],
        yRange: [-1.5, 6.2],
        zRange: [-9.0, 1.8],
        tailFreq: 7.4,
      },
      // 4. Purple Fantasy Fish (serene slow veil-tail swimmers)
      {
        species: 'purple_fantasy',
        count: 4,
        pattern: 'serene_veil',
        speedRange: [1.15, 1.95],
        scaleRange: [0.85, 1.18],
        yRange: [-2.0, 5.6],
        zRange: [-9.5, 1.6],
        tailFreq: 5.2,
      },
      // 5. Golden Fish (imperial luminous koi cruising gracefully)
      {
        species: 'golden',
        count: 4,
        pattern: 'regal_cruise',
        speedRange: [1.55, 2.4],
        scaleRange: [0.86, 1.16],
        yRange: [-2.8, 4.8],
        zRange: [-8.0, 2.4],
        tailFreq: 6.2,
      },
      // 6. Rainbow Fish (agile banking iridescent reef swimmers)
      {
        species: 'rainbow',
        count: 3,
        pattern: 'iridescent_bank',
        speedRange: [2.1, 3.25],
        scaleRange: [0.76, 1.04],
        yRange: [-1.8, 5.5],
        zRange: [-7.5, 2.0],
        tailFreq: 7.9,
      },
      // 8. Rare Legendary Fish (celestial dragon-koi with halo & radiant aura)
      {
        species: 'legendary',
        count: 2,
        pattern: 'legendary_wave',
        speedRange: [1.35, 1.85],
        scaleRange: [1.32, 1.55],
        yRange: [0.5, 5.4],
        zRange: [-7.0, 1.2],
        tailFreq: 4.8,
      },
    ];

    for (const cfg of roster) {
      for (let i = 0; i < cfg.count; i++) {
        const rig = buildProceduralFish(
          cfg.species,
          this.fishGeos,
          this.textures,
          this.fishMaterials
        );

        const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
        const scale =
          cfg.scaleRange[0] + Math.random() * (cfg.scaleRange[1] - cfg.scaleRange[0]);
        const speed =
          cfg.speedRange[0] + Math.random() * (cfg.speedRange[1] - cfg.speedRange[0]);
        const x = (Math.random() - 0.5) * 32;
        const y = cfg.yRange[0] + Math.random() * (cfg.yRange[1] - cfg.yRange[0]);
        const z = cfg.zRange[0] + Math.random() * (cfg.zRange[1] - cfg.zRange[0]);

        rig.root.position.set(x, y, z);
        rig.root.scale.setScalar(scale);
        const startYaw = dir === 1 ? 0 : Math.PI;
        rig.root.rotation.y = startYaw;
        this.scene.add(rig.root);

        this.heroFish.push({
          species: cfg.species,
          pattern: cfg.pattern,
          rig,
          x,
          y,
          z,
          vx: dir * speed,
          vy: (Math.random() - 0.5) * 0.45,
          vz: (Math.random() - 0.5) * 0.35,
          targetDir: dir,
          currentYaw: startYaw,
          baseSpeed: speed,
          scale,
          phase: Math.random() * Math.PI * 2,
          tailFreq: cfg.tailFreq * (0.85 + Math.random() * 0.3),
          bobAmp:
            cfg.pattern === 'reef_bounce'
              ? 0.9
              : cfg.pattern === 'legendary_wave'
                ? 0.72
                : 0.35 + Math.random() * 0.4,
          bobFreq: 0.9 + Math.random() * 1.1,
          turnTimer:
            cfg.pattern === 'reef_bounce'
              ? 2.2 + Math.random() * 3.5
              : 4.5 + Math.random() * 7.0,
          burstTimer: 1.5 + Math.random() * 3.0,
          laneYMin: cfg.yRange[0],
          laneYMax: cfg.yRange[1],
          laneZMin: cfg.zRange[0],
          laneZMax: cfg.zRange[1],
        });
      }
    }
  }

  private buildSmallFishSchools(): THREE.InstancedMesh {
    const flockSpecs = [
      { count: 20, x: -16, y: 4.2, z: -5.5, dir: 1 as const, speed: 3.1, color: 0x38f9ff },
      { count: 18, x: 15, y: 0.8, z: -8.2, dir: -1 as const, speed: 2.65, color: 0xf472b6 },
      { count: 18, x: -9, y: -1.8, z: -4.2, dir: 1 as const, speed: 2.9, color: 0xfef08a },
      { count: 16, x: 11, y: 5.4, z: -10.5, dir: -1 as const, speed: 2.35, color: 0xc084fc },
    ];

    this.totalSchoolFish = flockSpecs.reduce((acc, f) => acc + f.count, 0);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.38,
    });
    this.fishMaterials.push(mat);

    const instMesh = new THREE.InstancedMesh(
      this.fishGeos.schoolFishMerged,
      mat,
      this.totalSchoolFish
    );
    instMesh.frustumCulled = false;

    const colorTmp = new THREE.Color();
    let instanceIdx = 0;

    for (const spec of flockSpecs) {
      const members: SchoolMember[] = [];
      for (let i = 0; i < spec.count; i++) {
        // Organic teardrop school formation
        const row = Math.floor(i / 4);
        const col = (i % 4) - 1.5;
        members.push({
          offsetX: -row * 0.72 + (Math.random() - 0.5) * 0.65,
          offsetY: col * 0.45 + (Math.random() - 0.5) * 0.45,
          offsetZ: (Math.random() - 0.5) * 1.9,
          size: 0.52 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          wiggleSpeed: 7.5 + Math.random() * 3.5,
        });

        colorTmp.setHex(spec.color);
        colorTmp.offsetHSL((Math.random() - 0.5) * 0.06, 0, (Math.random() - 0.5) * 0.08);
        instMesh.setColorAt(instanceIdx, colorTmp);
        instanceIdx++;
      }

      this.schools.push({
        x: spec.x,
        y: spec.y,
        z: spec.z,
        dir: spec.dir,
        speed: spec.speed,
        baseY: spec.y,
        baseZ: spec.z,
        waveFreq: 0.65 + Math.random() * 0.45,
        waveAmpY: 0.9 + Math.random() * 0.85,
        waveAmpZ: 1.0 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        turnTimer: 7 + Math.random() * 8,
        currentYaw: spec.dir === 1 ? 0 : Math.PI,
        members,
      });
    }

    if (instMesh.instanceColor) {
      instMesh.instanceColor.needsUpdate = true;
    }
    return instMesh;
  }

  public setOptions(intensity: number, reducedMotion: boolean): void {
    this.intensity = Math.min(1.4, Math.max(0.35, intensity));
    this.reducedMotion = reducedMotion;
  }

  public triggerCelebration(strength = 1): void {
    this.celebrationBoost = Math.min(2.2, this.celebrationBoost + strength);
    this.envRig.spawnCelebrationBubbles(28);
  }

  public resize(): void {
    if (this.destroyed) return;
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(480, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
  }

  private updateHeroFish(dt: number, elapsed: number): void {
    const boundaryX = 19.5;

    for (const f of this.heroFish) {
      f.phase += dt * f.tailFreq;
      f.turnTimer -= dt;
      f.burstTimer -= dt;

      // Species-specific motion modulation
      let speedMult = 1;
      let verticalWave = Math.sin(elapsed * f.bobFreq + f.phase * 0.2) * f.bobAmp;

      if (f.pattern === 'dart_glide') {
        // Neon Blue: energetic bursts interspersed with smooth glides
        speedMult = f.burstTimer < 0.7 ? 1.55 : 0.82;
        if (f.burstTimer <= 0) {
          f.burstTimer = 2.0 + Math.random() * 2.8;
        }
      } else if (f.pattern === 'reef_bounce') {
        // Clown Fish: playful bouncing vertical hops near corals
        verticalWave = Math.sin(elapsed * 2.6 + f.phase * 0.35) * 1.1;
      } else if (f.pattern === 'wide_arc') {
        // Neon Yellow: wide graceful figure-8 arcs
        verticalWave = Math.sin(elapsed * 0.95 + f.x * 0.14) * 1.05;
      } else if (f.pattern === 'serene_veil') {
        // Purple Fantasy: calm undulating glides
        speedMult = 0.9 + Math.sin(elapsed * 0.7 + f.phase * 0.1) * 0.2;
      } else if (f.pattern === 'legendary_wave') {
        // Rare Legendary Fish: grand celestial sweep + celebration speed/glow surge
        speedMult = 1 + this.celebrationBoost * 0.35;
        verticalWave = Math.sin(elapsed * 0.75 + f.x * 0.1) * 1.25;
      }

      // Autonomous direction turns & soft boundary reversals
      if (f.turnTimer <= 0) {
        f.turnTimer =
          f.pattern === 'reef_bounce'
            ? 2.4 + Math.random() * 3.8
            : 5.0 + Math.random() * 8.0;
        if (Math.random() < 0.38) {
          f.targetDir = f.targetDir === 1 ? -1 : 1;
        }
        f.vy = (Math.random() - 0.5) * 0.8;
        f.vz = (Math.random() - 0.5) * 0.65;
      }

      if (f.x > boundaryX) {
        if (f.pattern === 'legendary_wave' || Math.random() < 0.45) {
          f.x = -boundaryX;
        } else {
          f.targetDir = -1;
        }
      } else if (f.x < -boundaryX) {
        if (f.pattern === 'legendary_wave' || Math.random() < 0.45) {
          f.x = boundaryX;
        } else {
          f.targetDir = 1;
        }
      }

      // Soft vertical & depth lane bounds
      if (f.y < f.laneYMin) f.vy = Math.abs(f.vy) + 0.45;
      if (f.y > f.laneYMax) f.vy = -Math.abs(f.vy) - 0.45;
      if (f.z < f.laneZMin) f.vz = Math.abs(f.vz) + 0.3;
      if (f.z > f.laneZMax) f.vz = -Math.abs(f.vz) - 0.3;

      const targetVx = f.targetDir * f.baseSpeed * speedMult;
      f.vx = THREE.MathUtils.damp(f.vx, targetVx, 2.6, dt);

      f.x += f.vx * dt;
      f.y += (f.vy + verticalWave * 0.55) * dt;
      f.z += f.vz * dt;

      // Smooth 3D yaw turnaround (facing +X when yaw = 0, facing -X when yaw = PI)
      const desiredYaw = f.targetDir === 1 ? 0 : Math.PI;
      f.currentYaw = THREE.MathUtils.damp(f.currentYaw, desiredYaw, 3.8, dt);

      const { root, bodyGroup, tailPivot, pectoralLeft, pectoralRight, dorsalFin, auraMesh, haloMesh } =
        f.rig;

      root.position.set(f.x, f.y, f.z);
      root.rotation.y = f.currentYaw + Math.sin(f.phase * 0.5) * 0.05;

      // Subtle pitch matching vertical climb/dive
      const climbAngle = THREE.MathUtils.clamp((f.vy + verticalWave * 0.4) * 0.14, -0.32, 0.32);
      bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, climbAngle, 5, dt);

      // Banking roll (especially visible on Rainbow & Legendary Fish)
      const bankAmp =
        f.pattern === 'iridescent_bank'
          ? 0.28
          : f.pattern === 'legendary_wave'
            ? 0.18
            : 0.09;
      bodyGroup.rotation.x = Math.sin(elapsed * 1.6 + f.phase * 0.25) * bankAmp;

      // Articulated tail wag & pectoral fin fluttering
      const tailSwingAmp = f.pattern === 'serene_veil' || f.pattern === 'legendary_wave' ? 0.44 : 0.34;
      tailPivot.rotation.y = Math.sin(f.phase) * tailSwingAmp;

      const finFlap = Math.sin(f.phase * 0.85 + 0.6) * 0.38;
      pectoralLeft.rotation.y = -0.45 + finFlap;
      pectoralRight.rotation.y = 0.45 - finFlap;
      dorsalFin.rotation.x = Math.sin(f.phase * 0.9) * 0.14;

      // Legendary celestial halo rotation & shimmering aura pulse
      if (haloMesh) {
        haloMesh.rotation.x = elapsed * 1.4;
        haloMesh.rotation.z = Math.sin(elapsed * 1.8) * 0.25;
      }
      if (auraMesh) {
        const pulse = 1 + Math.sin(elapsed * 2.6 + f.phase * 0.2) * 0.14 + this.celebrationBoost * 0.28;
        auraMesh.scale.set(pulse, pulse, 1);
      }
    }
  }

  private updateSmallFishSchools(dt: number, elapsed: number): void {
    const boundaryX = 21;
    let instanceIdx = 0;

    for (const sc of this.schools) {
      sc.turnTimer -= dt;
      if (sc.turnTimer <= 0) {
        sc.turnTimer = 8 + Math.random() * 9;
        if (Math.random() < 0.35) {
          sc.dir = sc.dir === 1 ? -1 : 1;
        }
      }

      sc.x += sc.dir * sc.speed * dt;
      sc.y = sc.baseY + Math.sin(elapsed * sc.waveFreq + sc.phase) * sc.waveAmpY;
      sc.z = sc.baseZ + Math.cos(elapsed * sc.waveFreq * 0.7 + sc.phase) * sc.waveAmpZ;

      if (sc.dir === 1 && sc.x > boundaryX) {
        sc.x = -boundaryX;
        sc.baseY = -2.2 + Math.random() * 7.2;
      } else if (sc.dir === -1 && sc.x < -boundaryX) {
        sc.x = boundaryX;
        sc.baseY = -2.2 + Math.random() * 7.2;
      }

      const desiredYaw = sc.dir === 1 ? 0 : Math.PI;
      sc.currentYaw = THREE.MathUtils.damp(sc.currentYaw, desiredYaw, 3.2, dt);
      const climbPitch =
        Math.cos(elapsed * sc.waveFreq + sc.phase) * sc.waveAmpY * sc.waveFreq * 0.12;

      for (const m of sc.members) {
        const wiggle = Math.sin(elapsed * m.wiggleSpeed + m.phase);
        const fx = sc.x + m.offsetX * sc.dir;
        const fy = sc.y + m.offsetY + Math.sin(elapsed * 2.2 + m.phase) * 0.18;
        const fz = sc.z + m.offsetZ + Math.cos(elapsed * 1.8 + m.phase) * 0.22;

        this._dummy.position.set(fx, fy, fz);
        this._dummy.rotation.set(0, sc.currentYaw + wiggle * 0.22, climbPitch);
        this._dummy.scale.setScalar(m.size);
        this._dummy.updateMatrix();
        this.schoolInstancedMesh.setMatrixAt(instanceIdx, this._dummy.matrix);
        instanceIdx++;
      }
    }

    this.schoolInstancedMesh.instanceMatrix.needsUpdate = true;
  }

  private stepAndRender(now: number): void {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!document.hidden && !this.contextLost) {
      const motionScale = this.reducedMotion ? 0.12 : 1 + this.celebrationBoost * 0.35;
      const dt = rawDt * motionScale;
      this.elapsed += dt;
      if (this.celebrationBoost > 0) {
        this.celebrationBoost = Math.max(0, this.celebrationBoost - rawDt * 0.55);
      }

      // Gentle underwater camera parallax breathing for rich 3D depth perception
      this.camera.position.x = Math.sin(this.elapsed * 0.16) * 0.85;
      this.camera.position.y = 0.7 + Math.cos(this.elapsed * 0.22) * 0.38;
      this.camera.lookAt(0, 0.3, -4);

      this.envRig.update(dt, this.elapsed, this.intensity, this.celebrationBoost);
      this.updateHeroFish(dt, this.elapsed);
      this.updateSmallFishSchools(dt, this.elapsed);

      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public start(): void {
    if (this.frameId !== 0) return;
    this.lastTime = performance.now();

    const tick = (now = performance.now()) => {
      if (this.destroyed) return;
      this.stepAndRender(now);
      if (this.isSoftwareGl) {
        this.afterDraw(() => tick(performance.now()));
      } else {
        this.frameId = window.requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      tick(performance.now());
    } else {
      this.frameId = window.requestAnimationFrame(tick);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.frameId = 0;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    for (const f of this.heroFish) {
      const extra = f.rig.bodyGroup.userData.extraGeos as THREE.BufferGeometry[] | undefined;
      if (extra) {
        extra.forEach((g) => g.dispose());
      }
      this.scene.remove(f.rig.root);
    }
    this.heroFish = [];

    this.scene.remove(this.schoolInstancedMesh);
    this.schoolInstancedMesh.dispose();
    this.fishMaterials.forEach((m) => m.dispose());
    this.fishMaterials = [];

    this.envRig.dispose();
    this.fishGeos.dispose();
    this.textures.dispose();
    if (this.envMapTex) {
      this.envMapTex.dispose();
      this.envMapTex = null;
    }

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

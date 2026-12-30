import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { QualityPreset } from '../types/game';
import {
  DEFAULT_LIVING_BACKGROUND_ID,
  LIVING_BACKGROUND_MAP,
  type LivingBackgroundId,
  type PerformanceSnapshot,
  type QualityProfile,
} from './types';
import type { LivingSceneInstance } from './scenes/BaseScene';
import { TextureCache } from './assets/textures/TextureCache';
import { PerformanceMonitor } from './PerformanceMonitor';
import { QualityController } from './QualityController';
import { BackgroundTransition } from './BackgroundTransition';
import { clampDelta } from './effects/AmbientAnimation';

export interface BackgroundManagerOptions {
  container: HTMLElement;
  initialSceneId: LivingBackgroundId;
  qualityPreset?: QualityPreset;
  reducedMotion?: boolean;
  intensity?: 'calm' | 'lively' | 'fever';
  onStatsChange?: (snapshot: PerformanceSnapshot) => void;
}

interface LowTierParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  color: string;
}

/**
 * Lazy-loading modular scene factory map:
 * Only the active scene chunk is imported and built into GPU memory.
 */
async function loadSceneModule(id: LivingBackgroundId): Promise<LivingSceneInstance> {
  switch (id) {
    case 'aquarium': {
      const mod = await import('./scenes/AquariumScene');
      return new mod.AquariumScene();
    }
    case 'sakura': {
      const mod = await import('./scenes/SakuraScene');
      return new mod.SakuraScene();
    }
    case 'ocean': {
      const mod = await import('./scenes/OceanScene');
      return new mod.OceanScene();
    }
    case 'crystal': {
      const mod = await import('./scenes/CrystalScene');
      return new mod.CrystalScene();
    }
    case 'festival': {
      const mod = await import('./scenes/LanternScene');
      return new mod.LanternScene();
    }
    default: {
      const mod = await import('./scenes/AquariumScene');
      return new mod.AquariumScene();
    }
  }
}

/**
 * Living Background Manager:
 * - Coordinates lazy-loaded 3D Three.js scenes (HIGH/MEDIUM) and lightweight 2D Canvas fallback (LOW)
 * - Enforces single animation loop, strict GPU resource disposal on scene swap,
 *   delta-time smooth Fade-Out/Fade-In transitions, document.hidden pause,
 *   software-WebGL fenceSync pacing, and adaptive 3-tier quality management.
 */
export class BackgroundManager {
  private readonly container: HTMLElement;
  private readonly perf = new PerformanceMonitor();
  private readonly qualityController: QualityController;
  private readonly transition = new BackgroundTransition();
  private readonly textures = new TextureCache();
  private readonly onStatsChange?: (snapshot: PerformanceSnapshot) => void;

  private activeSceneId: LivingBackgroundId;
  private targetSceneId: LivingBackgroundId;
  private activeScene: LivingSceneInstance | null = null;
  private loadToken = 0;

  // WebGL resources (created on HIGH/MEDIUM, torn down cleanly on LOW or destroy)
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private contextLost = false;

  // Lightweight 2D fallback canvas (used strictly on LOW tier or no-WebGL devices)
  private fallbackCanvas: HTMLCanvasElement | null = null;
  private fallbackCtx: CanvasRenderingContext2D | null = null;
  private lowParticles: LowTierParticle[] = [];

  // Visual state & timing
  private destroyed = false;
  private isHidden = false;
  private reducedMotion = false;
  private intensity: 'calm' | 'lively' | 'fever' = 'calm';
  private celebrationBoost = 0;
  private elapsedSec = 0;
  private lastTimestamp = 0;
  private statsEmitTimer = 0;
  private lowFrameAccumulator = 0;

  // Loop & event handles (strict single loop)
  private rafId: number | null = null;
  private paceTimerId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private width = 1280;
  private height = 720;

  private readonly handleVisibilityChange = (): void => {
    this.isHidden = typeof document !== 'undefined' && document.hidden;
    if (!this.isHidden) {
      this.lastTimestamp = performance.now();
      this.ensureLoopRunning();
    } else {
      this.cancelScheduledFrame();
    }
  };

  private readonly handleWindowResize = (): void => {
    this.resize();
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.cancelScheduledFrame();
  };

  private readonly handleContextRestored = (): void => {
    this.contextLost = false;
    this.lastTimestamp = performance.now();
    this.ensureLoopRunning();
  };

  constructor(options: BackgroundManagerOptions) {
    this.container = options.container;
    this.activeSceneId = options.initialSceneId ?? DEFAULT_LIVING_BACKGROUND_ID;
    this.targetSceneId = this.activeSceneId;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.intensity = options.intensity ?? 'calm';
    this.onStatsChange = options.onStatsChange;

    this.qualityController = new QualityController(
      this.perf,
      options.qualityPreset ?? 'auto',
      this.reducedMotion
    );

    this.isHidden = typeof document !== 'undefined' && document.hidden;
    this.measureContainer();
    this.syncRendererMode();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.handleWindowResize, { passive: true });
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }

    void this.loadAndActivateScene(this.activeSceneId, true);
    this.lastTimestamp = performance.now();
    this.ensureLoopRunning();
  }

  public setScene(nextId: LivingBackgroundId, immediate = false): void {
    if (this.destroyed) return;
    if (nextId === this.targetSceneId && (this.activeScene?.id === nextId || !this.getQualityProfile().useWebGL)) {
      return;
    }
    this.targetSceneId = nextId;
    void this.loadAndActivateScene(nextId, immediate);
  }

  public setQuality(preset: QualityPreset, reducedMotion: boolean): void {
    if (this.destroyed) return;
    this.reducedMotion = reducedMotion;
    const prevUseWebGL = this.renderer !== null;
    this.qualityController.setConfiguration(preset, reducedMotion);
    const profile = this.getQualityProfile();

    if (profile.useWebGL !== prevUseWebGL) {
      this.syncRendererMode();
      if (profile.useWebGL) {
        void this.loadAndActivateScene(this.targetSceneId, true);
      } else {
        this.rebuildLowTierParticles(this.targetSceneId);
      }
    } else if (profile.useWebGL && this.renderer) {
      this.applyWebGLProfile(profile);
      this.activeScene?.applyQuality(profile);
    } else {
      this.rebuildLowTierParticles(this.targetSceneId);
    }
    this.emitStats();
  }

  public setIntensity(intensity: 'calm' | 'lively' | 'fever'): void {
    this.intensity = intensity;
    const scale = intensity === 'fever' ? 1.12 : intensity === 'lively' ? 1.0 : 0.92;
    this.activeScene?.setLightingScale(scale);
  }

  public triggerCelebration(): void {
    this.celebrationBoost = Math.min(1, this.celebrationBoost + 0.85);
  }

  public getPerformanceSnapshot(): PerformanceSnapshot {
    const info = this.renderer?.info.render;
    return {
      fps: this.perf.getFps(),
      avgFrameMs: Number(this.perf.getAverageFrameMs().toFixed(1)),
      tier: this.qualityController.getTier(),
      preset: this.qualityController.getPreset(),
      isSoftwareGl: this.qualityController.isSoftwareWebGL(),
      activeSceneId: this.activeSceneId,
      drawCalls: info ? info.calls : 1,
      triangles: info ? info.triangles : 0,
    };
  }

  private getQualityProfile(): QualityProfile {
    return this.qualityController.getProfile();
  }

  private measureContainer(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
  }

  private resize(): void {
    if (this.destroyed) return;
    this.measureContainer();

    if (this.renderer && this.camera) {
      const profile = this.getQualityProfile();
      const dpr = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(this.width, this.height, false);
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
    }

    if (this.fallbackCanvas) {
      this.fallbackCanvas.width = this.width;
      this.fallbackCanvas.height = this.height;
      this.rebuildLowTierParticles(this.activeSceneId);
    }
  }

  private syncRendererMode(): void {
    const profile = this.getQualityProfile();
    if (profile.useWebGL) {
      this.teardownFallbackCanvas();
      if (!this.renderer) {
        this.initWebGLRenderer(profile);
      } else {
        this.applyWebGLProfile(profile);
      }
    } else {
      this.teardownWebGLRenderer();
      this.initFallbackCanvas();
    }
  }

  private initWebGLRenderer(profile: QualityProfile): void {
    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: profile.antialias,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.shadowMap.enabled = false;

      const dpr = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
      renderer.setPixelRatio(dpr);
      renderer.setSize(this.width, this.height, false);

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.pointerEvents = 'none';
      canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
      canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

      this.container.appendChild(canvas);
      this.renderer = renderer;
      this.textures.setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.2, 85);
      this.camera.position.set(0, 1.5, 16);

      if (profile.useEnvMap) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        this.envRenderTarget = pmrem.fromScene(envScene, 0.04);
        this.scene.environment = this.envRenderTarget.texture;
        envScene.dispose();
        pmrem.dispose();
      }
    } catch {
      // Graceful automatic fallback to lightweight 2D Canvas if WebGL fails
      this.teardownWebGLRenderer();
      this.initFallbackCanvas();
    }
  }

  private applyWebGLProfile(profile: QualityProfile): void {
    if (!this.renderer) return;
    const dpr = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
  }

  private teardownWebGLRenderer(): void {
    if (this.activeScene && this.scene) {
      this.activeScene.dispose(this.scene, this.textures.getSharedTextureSet());
      this.activeScene = null;
    }
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    if (this.scene) {
      this.scene.environment = null;
      this.scene.clear();
      this.scene = null;
    }
    this.camera = null;

    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.renderer.dispose();
      if (canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
      this.renderer = null;
    }
  }

  private initFallbackCanvas(): void {
    if (this.fallbackCanvas) return;
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.pointerEvents = 'none';
    this.container.appendChild(canvas);
    this.fallbackCanvas = canvas;
    this.fallbackCtx = canvas.getContext('2d');
    this.rebuildLowTierParticles(this.activeSceneId);
  }

  private teardownFallbackCanvas(): void {
    if (this.fallbackCanvas && this.fallbackCanvas.parentElement === this.container) {
      this.container.removeChild(this.fallbackCanvas);
    }
    this.fallbackCanvas = null;
    this.fallbackCtx = null;
    this.lowParticles = [];
  }

  private rebuildLowTierParticles(sceneId: LivingBackgroundId): void {
    const def = LIVING_BACKGROUND_MAP[sceneId];
    const count = this.reducedMotion ? 10 : 24;
    const palette = [def.accentColor, def.secondaryColor, '#ffffff'];
    this.lowParticles = Array.from({ length: count }, (_, i) => {
      const rising = sceneId === 'aquarium' || sceneId === 'ocean' || sceneId === 'festival';
      const falling = sceneId === 'sakura';
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 2 + Math.random() * 5.5,
        vx: (Math.random() - 0.5) * 14,
        vy: rising ? -(10 + Math.random() * 18) : falling ? 12 + Math.random() * 16 : (Math.random() - 0.5) * 10,
        alpha: 0.16 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      };
    });
  }

  private async loadAndActivateScene(nextId: LivingBackgroundId, immediate: boolean): Promise<void> {
    const token = ++this.loadToken;
    const profile = this.getQualityProfile();

    // LOW tier fallback path (zero WebGL allocations)
    if (!profile.useWebGL || !this.renderer || !this.scene || !this.camera) {
      if (immediate) {
        this.activeSceneId = nextId;
        this.rebuildLowTierParticles(nextId);
        this.transition.snapToVisible();
        this.applyCanvasOpacity(1);
        this.emitStats();
      } else {
        this.transition.start(() => {
          if (this.destroyed || token !== this.loadToken) return;
          this.activeSceneId = nextId;
          this.rebuildLowTierParticles(nextId);
          this.emitStats();
        });
      }
      return;
    }

    // Lazy-import the requested 3D scene module before fading out current scene
    let nextScene: LivingSceneInstance;
    try {
      nextScene = await loadSceneModule(nextId);
    } catch {
      return;
    }

    if (this.destroyed || token !== this.loadToken) return;

    const commitSwap = (): void => {
      if (this.destroyed || !this.scene || !this.camera) return;
      if (this.activeScene) {
        this.activeScene.dispose(this.scene, this.textures.getSharedTextureSet());
        this.activeScene = null;
      }
      const currentProfile = this.getQualityProfile();
      nextScene.build({
        scene: this.scene,
        camera: this.camera,
        textures: this.textures,
        quality: currentProfile,
        isSoftwareGl: this.qualityController.isSoftwareWebGL(),
      });
      this.activeScene = nextScene;
      this.activeSceneId = nextId;
      this.setIntensity(this.intensity);
      this.emitStats();
    };

    if (immediate || !this.activeScene) {
      commitSwap();
      this.transition.snapToVisible();
      this.applyCanvasOpacity(1);
    } else {
      this.transition.start(commitSwap, 0.22, 0.34);
    }
  }

  private applyCanvasOpacity(opacity: number): void {
    const clamped = Math.max(0, Math.min(1, opacity)).toFixed(3);
    if (this.renderer) {
      this.renderer.domElement.style.opacity = clamped;
    }
    if (this.fallbackCanvas) {
      this.fallbackCanvas.style.opacity = clamped;
    }
  }

  private ensureLoopRunning(): void {
    if (this.destroyed || this.isHidden || this.contextLost) return;
    if (this.rafId !== null || this.paceTimerId !== null) return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private cancelScheduledFrame(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.paceTimerId !== null) {
      window.clearTimeout(this.paceTimerId);
      this.paceTimerId = null;
    }
  }

  /**
   * Software-WebGL GPU completion pacing via fenceSync (never floods SwiftShader queue).
   */
  private scheduleNextFrame(): void {
    if (this.destroyed || this.isHidden || this.contextLost) return;

    if (this.renderer && this.qualityController.isSoftwareWebGL()) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const poll = (): void => {
            if (this.destroyed || this.isHidden || this.contextLost) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              this.paceTimerId = null;
              this.rafId = window.requestAnimationFrame(this.tick);
            } else {
              this.paceTimerId = window.setTimeout(poll, 16);
            }
          };
          this.paceTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.rafId = null;
    if (this.destroyed || this.isHidden || this.contextLost) return;

    const rawDeltaMs = this.lastTimestamp > 0 ? now - this.lastTimestamp : 16.67;
    this.lastTimestamp = now;
    const dtSec = clampDelta(rawDeltaMs / 1000);
    this.elapsedSec += dtSec;
    this.perf.recordFrame(rawDeltaMs);

    // Decay celebration boost smoothly back to calm baseline
    if (this.celebrationBoost > 0.001) {
      this.celebrationBoost = Math.max(0, this.celebrationBoost - dtSec * 0.45);
    } else {
      this.celebrationBoost = 0;
    }

    // Step smooth fade-out / fade-in transition
    if (this.transition.isActive()) {
      const opacity = this.transition.step(dtSec);
      this.applyCanvasOpacity(opacity);
    }

    // Adaptive quality check in AUTO mode
    if (this.qualityController.evaluate(dtSec)) {
      const newProfile = this.getQualityProfile();
      const wasWebGL = this.renderer !== null;
      if (newProfile.useWebGL !== wasWebGL) {
        this.syncRendererMode();
        if (newProfile.useWebGL) {
          void this.loadAndActivateScene(this.targetSceneId, true);
        }
      } else if (newProfile.useWebGL) {
        this.applyWebGLProfile(newProfile);
        this.activeScene?.applyQuality(newProfile);
      }
      this.emitStats();
    }

    // Render either WebGL 3D scene or Lightweight LOW-tier 2D Canvas
    if (this.renderer && this.scene && this.camera) {
      if (this.activeScene) {
        this.activeScene.update(dtSec, this.elapsedSec, this.celebrationBoost);
      }
      this.renderer.render(this.scene, this.camera);
    } else if (this.fallbackCtx) {
      this.lowFrameAccumulator += dtSec;
      // Cap LOW tier 2D redraws to ~30 FPS for maximum battery & CPU efficiency
      if (this.lowFrameAccumulator >= 1 / 30 || this.transition.isActive()) {
        const stepDt = this.lowFrameAccumulator;
        this.lowFrameAccumulator = 0;
        this.renderLowTier2D(stepDt);
      }
    }

    this.statsEmitTimer += dtSec;
    if (this.statsEmitTimer >= 1.5) {
      this.statsEmitTimer = 0;
      this.emitStats();
    }

    this.scheduleNextFrame();
  };

  private renderLowTier2D(dtSec: number): void {
    const ctx = this.fallbackCtx;
    if (!ctx) return;

    const def = LIVING_BACKGROUND_MAP[this.activeSceneId];
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Subtle soft ambient radial glow matching active theme
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.25, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
    grad.addColorStop(0, `${def.accentColor}26`);
    grad.addColorStop(0.48, `${def.secondaryColor}12`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gentle low-cost ambient particles
    const speedMult = this.reducedMotion ? 0.15 : 1 + this.celebrationBoost * 0.35;
    for (let i = 0; i < this.lowParticles.length; i++) {
      const p = this.lowParticles[i];
      p.x += (p.vx + Math.sin(this.elapsedSec * 0.8 + p.phase) * 9) * dtSec * speedMult;
      p.y += p.vy * dtSec * speedMult;

      if (p.y < -14) p.y = h + 14;
      if (p.y > h + 14) p.y = -14;
      if (p.x < -14) p.x = w + 14;
      if (p.x > w + 14) p.x = -14;

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private emitStats(): void {
    if (this.onStatsChange) {
      this.onStatsChange(this.getPerformanceSnapshot());
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.loadToken += 1;
    this.cancelScheduledFrame();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleWindowResize);
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.teardownWebGLRenderer();
    this.teardownFallbackCanvas();
    this.textures.disposeAll();
  }
}

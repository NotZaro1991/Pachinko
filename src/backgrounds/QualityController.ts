import type { QualityPreset } from '../types/game';
import { PerformanceMonitor } from './PerformanceMonitor';
import {
  QUALITY_PROFILES,
  type QualityProfile,
  type ResolvedQualityTier,
} from './types';

/**
 * Adaptive 3-Tier Quality Controller (HIGH / MEDIUM / LOW):
 * - Profiles device capability (CPU cores, screen size, WebGL support, reducedMotion)
 * - In 'auto' mode, smoothly steps down when FPS drops below target and recovers
 *   with hysteresis so quality never oscillates rapidly.
 */
export class QualityController {
  private preset: QualityPreset = 'auto';
  private reducedMotion = false;
  private currentTier: ResolvedQualityTier = 'high';
  private lowFpsDurationSec = 0;
  private highFpsDurationSec = 0;
  private readonly perf: PerformanceMonitor;
  private readonly webglSupported: boolean;
  private readonly softwareGl: boolean;

  constructor(perf: PerformanceMonitor, initialPreset: QualityPreset = 'auto', reducedMotion = false) {
    this.perf = perf;
    this.webglSupported = perf.supportsWebGL();
    this.softwareGl = perf.detectSoftwareWebGL();
    this.preset = initialPreset;
    this.reducedMotion = reducedMotion;
    this.currentTier = this.computeInitialTier();
  }

  public isSoftwareWebGL(): boolean {
    return this.softwareGl;
  }

  public isWebGLSupported(): boolean {
    return this.webglSupported;
  }

  public getPreset(): QualityPreset {
    return this.preset;
  }

  public getTier(): ResolvedQualityTier {
    return this.currentTier;
  }

  public getProfile(): QualityProfile {
    const base = QUALITY_PROFILES[this.currentTier];
    if (!this.webglSupported) {
      return QUALITY_PROFILES.low;
    }
    if (this.softwareGl && base.useWebGL) {
      return {
        ...base,
        maxPixelRatio: 1.0,
        antialias: false,
      };
    }
    return base;
  }

  public setConfiguration(preset: QualityPreset, reducedMotion: boolean): boolean {
    const prevTier = this.currentTier;
    this.preset = preset;
    this.reducedMotion = reducedMotion;
    this.lowFpsDurationSec = 0;
    this.highFpsDurationSec = 0;
    this.currentTier = this.computeInitialTier();
    return this.currentTier !== prevTier;
  }

  private computeInitialTier(): ResolvedQualityTier {
    if (!this.webglSupported || this.reducedMotion) return 'low';
    if (this.preset === 'high' || this.preset === 'medium' || this.preset === 'low') {
      return this.preset;
    }
    if (typeof window === 'undefined') return 'medium';

    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const minDim = Math.min(window.innerWidth, window.innerHeight);
    const isSmallMobile = minDim < 520;

    if (cores <= 2) return 'low';
    if (isSmallMobile || cores <= 4) return 'medium';
    return 'high';
  }

  /**
   * Called once per animation tick in 'auto' mode.
   * Returns true if the resolved quality tier changed.
   */
  public evaluate(dtSec: number): boolean {
    if (this.preset !== 'auto' || this.reducedMotion || !this.webglSupported) {
      return false;
    }
    // Software WebGL is intentionally paced via afterDraw, so do not auto-downgrade based on paced FPS
    if (this.softwareGl) {
      return false;
    }
    if (!this.perf.hasEnoughSamples()) {
      return false;
    }

    const fps = this.perf.getFps();

    if (this.currentTier === 'high') {
      if (fps < 42) {
        this.lowFpsDurationSec += dtSec;
        this.highFpsDurationSec = 0;
        if (this.lowFpsDurationSec >= 3.2) {
          this.currentTier = 'medium';
          this.lowFpsDurationSec = 0;
          this.perf.reset();
          return true;
        }
      } else {
        this.lowFpsDurationSec = Math.max(0, this.lowFpsDurationSec - dtSec * 0.6);
      }
    } else if (this.currentTier === 'medium') {
      if (fps < 26) {
        this.lowFpsDurationSec += dtSec;
        this.highFpsDurationSec = 0;
        if (this.lowFpsDurationSec >= 3.5) {
          this.currentTier = 'low';
          this.lowFpsDurationSec = 0;
          this.perf.reset();
          return true;
        }
      } else if (fps >= 56) {
        this.highFpsDurationSec += dtSec;
        this.lowFpsDurationSec = 0;
        if (this.highFpsDurationSec >= 8.0) {
          this.currentTier = 'high';
          this.highFpsDurationSec = 0;
          this.perf.reset();
          return true;
        }
      } else {
        this.lowFpsDurationSec = Math.max(0, this.lowFpsDurationSec - dtSec * 0.5);
        this.highFpsDurationSec = Math.max(0, this.highFpsDurationSec - dtSec * 0.5);
      }
    }

    return false;
  }
}

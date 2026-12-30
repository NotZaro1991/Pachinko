/**
 * Smooth Fade-Out -> Scene Swap -> Fade-In transition controller.
 * Uses smoothstep easing over delta time so transitions never snap or flicker.
 */
export type TransitionPhase = 'idle' | 'fading_out' | 'fading_in';

export class BackgroundTransition {
  private phase: TransitionPhase = 'idle';
  private progress = 1;
  private fadeOutDurationSec = 0.24;
  private fadeInDurationSec = 0.36;
  private pendingSwap: (() => void) | null = null;

  public start(onSwapAtBlack: () => void, fadeOutSec = 0.22, fadeInSec = 0.36): void {
    this.fadeOutDurationSec = Math.max(0.08, fadeOutSec);
    this.fadeInDurationSec = Math.max(0.12, fadeInSec);
    this.pendingSwap = onSwapAtBlack;

    if (this.phase === 'fading_out') {
      // Already fading out: replace pending swap target seamlessly
      return;
    }
    this.phase = 'fading_out';
    this.progress = Math.min(1, this.progress);
  }

  public snapToVisible(): void {
    this.phase = 'idle';
    this.progress = 1;
    this.pendingSwap = null;
  }

  public step(dtSec: number): number {
    if (this.phase === 'idle') return 1;

    if (this.phase === 'fading_out') {
      this.progress = Math.max(0, this.progress - dtSec / this.fadeOutDurationSec);
      if (this.progress <= 0) {
        const swap = this.pendingSwap;
        this.pendingSwap = null;
        swap?.();
        this.phase = 'fading_in';
      }
    } else if (this.phase === 'fading_in') {
      this.progress = Math.min(1, this.progress + dtSec / this.fadeInDurationSec);
      if (this.progress >= 1) {
        this.phase = 'idle';
      }
    }

    // Smoothstep easing curve for comfortable visual transitions
    const t = Math.max(0, Math.min(1, this.progress));
    return t * t * (3 - 2 * t);
  }

  public getOpacity(): number {
    const t = Math.max(0, Math.min(1, this.progress));
    return t * t * (3 - 2 * t);
  }

  public isActive(): boolean {
    return this.phase !== 'idle';
  }
}

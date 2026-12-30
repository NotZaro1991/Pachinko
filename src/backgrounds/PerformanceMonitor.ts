/**
 * Lightweight rolling FPS & frame-time monitor with software WebGL detection.
 * Zero per-frame heap allocations (uses fixed Float32Array ring buffer).
 */
export class PerformanceMonitor {
  private readonly samples = new Float32Array(30);
  private cursor = 0;
  private count = 0;
  private sumMs = 0;
  private cachedSoftwareGl: boolean | null = null;

  public reset(): void {
    this.cursor = 0;
    this.count = 0;
    this.sumMs = 0;
  }

  public recordFrame(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > 500) return;
    if (this.count < this.samples.length) {
      this.samples[this.cursor] = deltaMs;
      this.sumMs += deltaMs;
      this.count += 1;
    } else {
      this.sumMs -= this.samples[this.cursor];
      this.samples[this.cursor] = deltaMs;
      this.sumMs += deltaMs;
    }
    this.cursor = (this.cursor + 1) % this.samples.length;
  }

  public getAverageFrameMs(): number {
    if (this.count === 0) return 16.67;
    return this.sumMs / this.count;
  }

  public getFps(): number {
    const avg = this.getAverageFrameMs();
    if (avg <= 0.1) return 60;
    return Math.min(120, Math.round(1000 / avg));
  }

  public hasEnoughSamples(): boolean {
    return this.count >= 20;
  }

  /**
   * Detects software WebGL (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
   * Result is cached and the probe context is immediately released.
   */
  public detectSoftwareWebGL(): boolean {
    if (this.cachedSoftwareGl !== null) return this.cachedSoftwareGl;
    if (typeof document === 'undefined') {
      this.cachedSoftwareGl = true;
      return true;
    }
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
        (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
      if (!gl) {
        this.cachedSoftwareGl = true;
        return true;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.cachedSoftwareGl = true;
    }
    return this.cachedSoftwareGl;
  }

  public supportsWebGL(): boolean {
    if (typeof document === 'undefined') return false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {
      return false;
    }
  }
}

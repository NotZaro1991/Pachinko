import * as THREE from 'three';

export interface SceneLightingConfig {
  skyColor: number;
  groundColor: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  fogColor: number;
  fogDensity: number;
  accentColor?: number;
  accentIntensity?: number;
  accentPos?: [number, number, number];
}

/**
 * Balanced Warm/Cool Studio Lighting Rig for Living 3D Backgrounds:
 * - Zero real-time shadow maps by default for high FPS across PC/Tablet/Mobile
 * - Pairs HemisphereLight fill + Directional Key + Rim Light + Horizon-matched FogExp2
 */
export class LightingSystem {
  public readonly group = new THREE.Group();
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private accentLight: THREE.PointLight | null = null;
  private baseKeyIntensity: number;
  private baseRimIntensity: number;
  private baseHemiIntensity: number;
  private baseAccentIntensity: number;

  constructor(scene: THREE.Scene, config: SceneLightingConfig) {
    this.baseHemiIntensity = config.hemiIntensity;
    this.baseKeyIntensity = config.keyIntensity;
    this.baseRimIntensity = config.rimIntensity;
    this.baseAccentIntensity = config.accentIntensity ?? 0;

    scene.fog = new THREE.FogExp2(config.fogColor, config.fogDensity);
    scene.background = new THREE.Color(config.fogColor);

    this.hemiLight = new THREE.HemisphereLight(
      config.skyColor,
      config.groundColor,
      config.hemiIntensity
    );
    this.group.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(config.keyColor, config.keyIntensity);
    this.keyLight.position.set(...config.keyPos);
    this.group.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(config.rimColor, config.rimIntensity);
    this.rimLight.position.set(...config.rimPos);
    this.group.add(this.rimLight);

    if (config.accentColor !== undefined && config.accentPos) {
      this.accentLight = new THREE.PointLight(
        config.accentColor,
        config.accentIntensity ?? 1.4,
        36,
        1.6
      );
      this.accentLight.position.set(...config.accentPos);
      this.group.add(this.accentLight);
    }

    scene.add(this.group);
  }

  public setIntensityScale(scale: number): void {
    const safe = Math.max(0.45, Math.min(1.25, scale));
    this.hemiLight.intensity = this.baseHemiIntensity * safe;
    this.keyLight.intensity = this.baseKeyIntensity * safe;
    this.rimLight.intensity = this.baseRimIntensity * safe;
    if (this.accentLight) {
      this.accentLight.intensity = this.baseAccentIntensity * safe;
    }
  }

  public pulseAccent(elapsed: number, speed = 0.7, range = 0.14): void {
    if (!this.accentLight) return;
    const wave = 1 + Math.sin(elapsed * speed) * range;
    this.accentLight.intensity = this.baseAccentIntensity * wave;
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.group.clear();
  }
}

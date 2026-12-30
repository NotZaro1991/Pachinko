import {
  BGM_PLAYLIST,
  createShuffledBgmQueue,
  type BgmTrack,
} from '../data/bgmPlaylist';
import type { AudioSettings, EnvironmentWorldId, GateType, GoddessCharacter } from '../types/game';
import type { CabinetSoundTheme } from './cabinets/types';

export interface BgmPlayerState {
  currentTrack: BgmTrack | null;
  isPlaying: boolean;
  isPaused: boolean;
  awaitingGesture: boolean;
  shuffleActive: boolean;
  totalTracks: number;
}

class PachinkoSoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private settings: AudioSettings = {
    musicVolume: 0.45,
    sfxVolume: 0.75,
    voiceVolume: 0.7,
    ambientVolume: 0.5,
    muted: false,
    lightingIntensity: 1,
    reducedMotion: false,
  };

  private bgmMode: 'idle' | 'normal' | 'fever' | 'super_fever' = 'idle';
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmQueue: BgmTrack[] = [];
  private bgmCurrentTrack: BgmTrack | null = null;
  private bgmIsPlaying = false;
  private bgmUserPaused = false;
  private bgmAwaitingGesture = false;
  private bgmStarted = false;
  private bgmConsecutiveErrors = 0;
  private bgmErrorRetryTimer: number | null = null;
  private bgmListeners = new Set<(state: BgmPlayerState) => void>();

  private ambientTimer: number | null = null;
  private ambientWorld: EnvironmentWorldId | null = null;

  private lastPinSoundTime = 0;
  private lastWindmillSoundTime = 0;
  private lastElectricArcSoundTime = 0;
  private lastMechanicalSoundTime = 0;
  private lastCollectionSoundTime = 0;
  private lastBumperSoundTime = 0;
  private lastTargetSoundTime = 0;
  private lastFlipperSoundTime = 0;
  private lastSaucerSoundTime = 0;
  private cabinetSoundTheme: CabinetSoundTheme = 'dragon';
  private initialized = false;
  private duckActive = false;
  private duckReleaseTimer: number | null = null;
  private lastSpokenKey = '';
  private lastSpokenAt = 0;

  public setCabinetSoundTheme(theme: CabinetSoundTheme): void {
    this.cabinetSoundTheme = theme;
  }

  private getThemePitch(): number {
    switch (this.cabinetSoundTheme) {
      case 'dragon':
        return 0.94;
      case 'ocean':
        return 1.05;
      case 'cyber':
        return 1.18;
      case 'temple':
        return 0.88;
      case 'gear':
        return 0.92;
      case 'phoenix':
        return 1.12;
      case 'ice':
        return 1.24;
      case 'storm':
        return 1.08;
      case 'sakura':
        return 1.15;
      case 'emperor':
      default:
        return 1.0;
    }
  }

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(20, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.initialized = true;
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmStarted && this.bgmAwaitingGesture && !this.bgmUserPaused) {
      this.unlockBgmOnGesture();
    }
    return this.ctx;
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.settings.muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      this.releaseDuck();
    }
    this.applyVolumes();
    this.emitBgmState();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  private duckAudio(durationMs = 2600): void {
    this.duckActive = true;
    this.applyVolumes();
    if (typeof window !== 'undefined') {
      if (this.duckReleaseTimer !== null) {
        window.clearTimeout(this.duckReleaseTimer);
      }
      this.duckReleaseTimer = window.setTimeout(() => {
        this.releaseDuck();
      }, Math.max(800, Math.min(8000, durationMs)));
    }
  }

  private releaseDuck(): void {
    if (this.duckReleaseTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.duckReleaseTimer);
      this.duckReleaseTimer = null;
    }
    if (!this.duckActive) return;
    this.duckActive = false;
    this.applyVolumes();
  }

  private syncBgmAudioVolume(): void {
    if (!this.bgmAudio) return;
    const duckFactor = this.duckActive ? 0.34 : 1;
    const modeBoost =
      this.bgmMode === 'super_fever' ? 1.08 : this.bgmMode === 'fever' ? 1.04 : 0.92;
    const targetVolume = this.settings.muted
      ? 0
      : Math.min(1, Math.max(0, this.settings.musicVolume * 0.72 * modeBoost * duckFactor));
    this.bgmAudio.muted = this.settings.muted;
    this.bgmAudio.volume = targetVolume;
  }

  private applyVolumes(): void {
    this.syncBgmAudioVolume();
    if (
      !this.initialized ||
      !this.ctx ||
      !this.masterGain ||
      !this.musicGain ||
      !this.sfxGain ||
      !this.voiceGain ||
      !this.ambientGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const masterVal = this.settings.muted ? 0 : 1;
    const musicDuck = this.duckActive ? 0.34 : 1;
    const ambientDuck = this.duckActive ? 0.4 : 1;
    this.masterGain.gain.setTargetAtTime(masterVal, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.32 * musicDuck, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.02);
    this.voiceGain.gain.setTargetAtTime(this.settings.voiceVolume * 0.6, now, 0.02);
    this.ambientGain.gain.setTargetAtTime(
      this.settings.ambientVolume * 0.35 * ambientDuck,
      now,
      0.06
    );
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    channel: 'music' | 'sfx' | 'voice' | 'ambient',
    gainPeak = 0.25,
    delay = 0,
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || this.settings.muted) return;
    const dest =
      channel === 'music'
        ? this.musicGain
        : channel === 'voice'
          ? this.voiceGain
          : channel === 'ambient'
            ? this.ambientGain
            : this.sfxGain;
    if (!dest) return;

    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private playFilteredNoise(duration: number, cutoffFreq: number, gainPeak: number): void {
    const ctx = this.ensureContext();
    if (!ctx || this.settings.muted || !this.ambientGain) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.5;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffFreq, ctx.currentTime);

    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + duration * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambientGain);
    src.start(t0);
    src.stop(t0 + duration + 0.05);
  }

  public startAmbientWorld(world: EnvironmentWorldId): void {
    if (this.ambientWorld === world && this.ambientTimer !== null) return;
    this.ambientWorld = world;
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }

    const tickMs =
      world === 'aquarium'
        ? 1100
        : world === 'ocean'
          ? 2400
          : world === 'sakura'
            ? 2100
            : world === 'crystal'
              ? 1800
              : 1700;

    this.ambientTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (this.settings.muted || this.settings.ambientVolume <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;

      if (world === 'aquarium') {
        // Gentle rising underwater bubbles + soft aquatic current
        const bubbleStart = 320 + Math.random() * 260;
        this.playTone(bubbleStart, 0.14, 'sine', 'ambient', 0.18, 0, bubbleStart * 1.85);
        if (Math.random() < 0.55) {
          const b2 = 420 + Math.random() * 300;
          this.playTone(b2, 0.11, 'sine', 'ambient', 0.12, 0.18, b2 * 1.9);
        }
        if (Math.random() < 0.35) {
          this.playFilteredNoise(1.4, 340, 0.18);
        }
      } else if (world === 'ocean') {
        // Slow rolling ocean wave surf + subtle reef sparkle
        this.playFilteredNoise(2.2, 420, 0.28);
        const bubble = 260 + Math.random() * 190;
        this.playTone(bubble, 0.16, 'sine', 'ambient', 0.12, 0.4, bubble * 1.65);
      } else if (world === 'sakura') {
        // Delicate Japanese wind chime (furin) in night breeze
        const chimes = [1046.5, 1174.66, 1318.5, 1567.98, 1760];
        const note = chimes[Math.floor(Math.random() * chimes.length)];
        this.playTone(note, 0.65, 'sine', 'ambient', 0.11, 0);
        if (Math.random() < 0.45) {
          this.playFilteredNoise(1.6, 520, 0.12);
        }
      } else if (world === 'crystal') {
        // Shimmering arcane crystal resonance harmonics
        const tones = [392.0, 523.25, 587.33, 783.99];
        const f = tones[Math.floor(Math.random() * tones.length)];
        this.playTone(f, 1.35, 'triangle', 'ambient', 0.09, 0);
        this.playTone(f * 1.5, 1.1, 'sine', 'ambient', 0.06, 0.15);
      } else {
        // Golden Festival subtle distant firework crackle & lantern warmth
        this.playFilteredNoise(0.28, 860, 0.14);
        this.playTone(130 + Math.random() * 40, 0.22, 'sine', 'ambient', 0.14, 0, 62);
      }
    }, tickMs);
  }

  public stopAmbientWorld(): void {
    this.ambientWorld = null;
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  public playLaunch(powerNorm: number): void {
    const baseFreq = 165 + powerNorm * 160;
    this.playTone(baseFreq, 0.085, 'triangle', 'sfx', 0.28, 0, baseFreq * 1.9);
    this.playTone(95, 0.055, 'sine', 'sfx', 0.22, 0, 58);
  }

  public playCoinInsert(coinCount = 1): void {
    // Realistic multi-stage metallic coin acceptor clink -> optical sensor chime
    const drops = Math.min(5, Math.max(1, coinCount));
    for (let i = 0; i < drops; i++) {
      const offset = i * 0.085;
      const pitchShift = 1 + i * 0.025;
      // Brass/nickel coin hitting steel slot rim
      this.playTone(2520 * pitchShift, 0.055, 'sine', 'sfx', 0.22, offset, 2860 * pitchShift);
      // Coin tumbling through metal chute
      this.playTone(3620 * pitchShift, 0.065, 'triangle', 'sfx', 0.16, offset + 0.032, 3240 * pitchShift);
      this.playTone(1840 * pitchShift, 0.08, 'sine', 'sfx', 0.13, offset + 0.068, 2050 * pitchShift);
    }
    const chimeStart = (drops - 1) * 0.085 + 0.11;
    this.playTone(1318.5, 0.11, 'triangle', 'sfx', 0.18, chimeStart);
    this.playTone(2637.0, 0.19, 'sine', 'sfx', 0.2, chimeStart + 0.045);
  }

  public playBallDispense(ballCount: number): void {
    // Authentic steel Pachinko ball cascade clattering into the upper chrome tray (10 balls/coin)
    const clinks = Math.min(10, Math.max(4, Math.ceil(ballCount / 3)));
    for (let i = 0; i < clinks; i++) {
      const pitch = 1920 + Math.random() * 560;
      this.playTone(pitch, 0.04, 'triangle', 'sfx', 0.12, 0.14 + i * 0.034, pitch * 1.07);
    }
  }

  public playWindmillHit(impactSpeed: number): void {
    const now = performance.now();
    if (now - this.lastWindmillSoundTime < 68) return;
    this.lastWindmillSoundTime = now;

    const clamped = Math.min(1, Math.max(0.25, impactSpeed / 12));
    const base = 920 + Math.random() * 260;
    this.playTone(base, 0.075, 'sawtooth', 'sfx', 0.12 * clamped, 0, base * 1.75);
    this.playTone(base * 2.1, 0.05, 'sine', 'sfx', 0.11 * clamped, 0.01);
  }

  public playElectricArc(intensity = 0.7): void {
    const now = performance.now();
    if (now - this.lastElectricArcSoundTime < 110) return;
    this.lastElectricArcSoundTime = now;

    const clamped = Math.min(1, Math.max(0.2, intensity));
    const startFreq = 1600 + Math.random() * 900;
    this.playTone(startFreq, 0.055, 'sawtooth', 'sfx', 0.09 * clamped, 0, startFreq * 0.42);
    this.playTone(startFreq * 1.65, 0.04, 'square', 'sfx', 0.05 * clamped, 0.018, startFreq * 2.2);
  }

  public playPinHit(impactSpeed: number): void {
    const now = performance.now();
    if (now - this.lastPinSoundTime < 46) return;
    this.lastPinSoundTime = now;

    const clamped = Math.min(1, Math.max(0.15, impactSpeed / 12));
    const pitch = 1950 + Math.random() * 680;
    this.playTone(pitch, 0.045, 'sine', 'sfx', 0.13 * clamped, 0, pitch * 1.05);
    this.playTone(pitch * 1.49, 0.03, 'triangle', 'sfx', 0.06 * clamped, 0);
  }

  public playMechanicalHit(isSpringOrKicker: boolean, intensity = 0.7): void {
    const now = performance.now();
    if (now - this.lastMechanicalSoundTime < 62) return;
    this.lastMechanicalSoundTime = now;

    const clamped = Math.min(1, Math.max(0.25, intensity));
    if (isSpringOrKicker) {
      // Energetic pneumatic spring bumper / kicker rebound thump + metallic neon ping
      this.playTone(185, 0.11, 'triangle', 'sfx', 0.24 * clamped, 0, 440);
      this.playTone(760 + Math.random() * 180, 0.08, 'sawtooth', 'sfx', 0.11 * clamped, 0.01, 1380);
    } else {
      // Crisp metallic rail / rotating gate clack
      const pitch = 540 + Math.random() * 240;
      this.playTone(pitch, 0.06, 'triangle', 'sfx', 0.14 * clamped, 0, pitch * 1.28);
    }
  }

  public playCollectionChannel(points: number): void {
    const now = performance.now();
    if (now - this.lastCollectionSoundTime < 70) return;
    this.lastCollectionSoundTime = now;

    const p = this.getThemePitch();
    if (points >= 40) {
      this.playTone(659.25 * p, 0.12, 'triangle', 'sfx', 0.2, 0);
      this.playTone(987.77 * p, 0.16, 'sine', 'sfx', 0.2, 0.045);
    } else if (points > 0) {
      this.playTone(523.25 * p, 0.09, 'triangle', 'sfx', 0.15, 0, 659.25 * p);
    } else {
      this.playTone(340 * p, 0.07, 'sine', 'sfx', 0.11, 0, 260 * p);
    }
  }

  public playBumperHit(intensity = 0.85): void {
    const now = performance.now();
    if (now - this.lastBumperSoundTime < 55) return;
    this.lastBumperSoundTime = now;

    const p = this.getThemePitch();
    const clamped = Math.min(1, Math.max(0.3, intensity));
    const wave: OscillatorType =
      this.cabinetSoundTheme === 'cyber' || this.cabinetSoundTheme === 'storm'
        ? 'sawtooth'
        : this.cabinetSoundTheme === 'ice' || this.cabinetSoundTheme === 'sakura'
          ? 'sine'
          : 'triangle';
    this.playTone(210 * p, 0.095, 'triangle', 'sfx', 0.25 * clamped, 0, 520 * p);
    this.playTone(880 * p + Math.random() * 140, 0.075, wave, 'sfx', 0.13 * clamped, 0.01, 1480 * p);
  }

  public playSlingshotHit(): void {
    const now = performance.now();
    if (now - this.lastBumperSoundTime < 50) return;
    this.lastBumperSoundTime = now;

    const p = this.getThemePitch();
    this.playTone(280 * p, 0.08, 'sawtooth', 'sfx', 0.17, 0, 640 * p);
    this.playTone(940 * p, 0.06, 'triangle', 'sfx', 0.14, 0.015, 1320 * p);
  }

  public playDropTargetHit(bankCleared = false): void {
    const now = performance.now();
    if (!bankCleared && now - this.lastTargetSoundTime < 48) return;
    this.lastTargetSoundTime = now;

    const p = this.getThemePitch();
    if (bankCleared) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => {
        this.playTone(n * p, 0.24, 'triangle', 'sfx', 0.22, i * 0.048);
      });
    } else {
      this.playTone(680 * p, 0.075, 'square', 'sfx', 0.13, 0, 420 * p);
      this.playTone(1180 * p, 0.08, 'triangle', 'sfx', 0.15, 0.015, 1520 * p);
    }
  }

  public playSaucerCapture(): void {
    const now = performance.now();
    if (now - this.lastSaucerSoundTime < 140) return;
    this.lastSaucerSoundTime = now;

    const p = this.getThemePitch();
    this.playTone(360 * p, 0.14, 'sine', 'sfx', 0.22, 0, 960 * p);
    this.playTone(720 * p, 0.18, 'triangle', 'sfx', 0.17, 0.07, 1380 * p);
  }

  public playFlipperSwing(): void {
    const now = performance.now();
    if (now - this.lastFlipperSoundTime < 55) return;
    this.lastFlipperSoundTime = now;

    this.playTone(145, 0.06, 'triangle', 'sfx', 0.22, 0, 290);
    this.playTone(460, 0.035, 'sine', 'sfx', 0.11, 0, 220);
  }

  public playJackpotHole(): void {
    const p = this.getThemePitch();
    const fanfare = [587.33, 739.99, 880, 1174.66, 1567.98, 2093];
    fanfare.forEach((n, i) => {
      this.playTone(n * p, 0.34, 'triangle', 'sfx', 0.23, i * 0.05);
      this.playTone(n * 0.5 * p, 0.3, 'sine', 'sfx', 0.13, i * 0.05);
    });
  }

  public playMultiballStart(): void {
    const p = this.getThemePitch();
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n * p, 0.26, 'sawtooth', 'sfx', 0.13, i * 0.045);
      this.playTone(n * 1.5 * p, 0.18, 'sine', 'sfx', 0.12, i * 0.045 + 0.02);
    });
  }

  public playBallSave(): void {
    const p = this.getThemePitch();
    this.playTone(523.25 * p, 0.12, 'sine', 'sfx', 0.2, 0, 783.99 * p);
    this.playTone(1046.5 * p, 0.18, 'triangle', 'sfx', 0.2, 0.06, 1318.5 * p);
  }

  public playGateHit(gateType: GateType): void {
    if (gateType === 'normal') {
      this.playTone(587.33, 0.12, 'triangle', 'sfx', 0.24, 0);
      this.playTone(880, 0.16, 'sine', 'sfx', 0.22, 0.05);
    } else if (gateType === 'character') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this.playTone(n, 0.22, 'triangle', 'sfx', 0.24, idx * 0.055));
    } else if (gateType === 'bonus') {
      const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
      notes.forEach((n, idx) => this.playTone(n, 0.26, 'sawtooth', 'sfx', 0.16, idx * 0.055));
    } else if (gateType === 'fever') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.34, 'triangle', 'sfx', 0.25, idx * 0.06);
        this.playTone(n * 0.5, 0.34, 'sine', 'sfx', 0.14, idx * 0.06);
      });
    } else {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.42, 'triangle', 'sfx', 0.26, idx * 0.05);
        this.playTone(n * 1.5, 0.24, 'sine', 'sfx', 0.1, idx * 0.05 + 0.02);
      });
    }
  }

  public playCharacterSelect(): void {
    const koto = [440, 523.25, 659.25, 880, 1046.5];
    koto.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 'sfx', 0.2, i * 0.045));
  }

  public playBonusActivate(): void {
    const fanfare = [587.33, 659.25, 880, 1174.66];
    fanfare.forEach((n, i) => this.playTone(n, 0.3, 'sawtooth', 'sfx', 0.15, i * 0.07));
  }

  public playFeverActivate(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, i) => {
      this.playTone(n, 0.55, 'sawtooth', 'sfx', 0.14, i * 0.065);
      this.playTone(n * 2, 0.35, 'sine', 'sfx', 0.12, i * 0.065 + 0.03);
    });
  }

  public playSuperFeverActivate(): void {
    const anthem = [523.25, 587.33, 783.99, 880, 1046.5, 1318.5, 1567.98, 2093];
    anthem.forEach((n, i) => {
      this.playTone(n, 0.65, 'triangle', 'sfx', 0.26, i * 0.06);
      this.playTone(n * 0.5, 0.6, 'sawtooth', 'sfx', 0.12, i * 0.06);
    });
  }

  public playSuperFeverMaxCelebration(): void {
    // Stage 1: Deep Taiko impact + imperial sub-bass boom
    this.playTone(110, 0.42, 'sine', 'sfx', 0.34, 0, 48);
    this.playTone(164.81, 0.35, 'triangle', 'sfx', 0.26, 0.04, 72);

    // Stage 2: Rapid golden Japanese koto pentatonic cascade
    const kotoRun = [523.25, 587.33, 659.25, 783.99, 1046.5, 1174.66, 1318.51, 1567.98, 2093.0];
    kotoRun.forEach((freq, idx) => {
      this.playTone(freq, 0.45, 'triangle', 'sfx', 0.22, 0.08 + idx * 0.045);
      this.playTone(freq * 2, 0.22, 'sine', 'sfx', 0.09, 0.1 + idx * 0.045);
    });

    // Stage 3: Grand arcade brass fanfare chord climax
    const brassChord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    brassChord.forEach((freq) => {
      this.playTone(freq, 0.95, 'sawtooth', 'sfx', 0.11, 0.55);
      this.playTone(freq, 1.05, 'triangle', 'sfx', 0.18, 0.55);
    });

    // Stage 4: Firework shimmer bursts & crystalline coin chimes
    const sparkles = [1760, 2093, 2349.32, 2637.02, 3135.96, 2637.02, 3520];
    sparkles.forEach((freq, idx) => {
      this.playTone(freq, 0.24, 'sine', 'sfx', 0.14, 0.72 + idx * 0.095, freq * 1.04);
    });

    // Stage 5: Second imperial chord swell
    const finalChord = [587.33, 739.99, 880, 1174.66, 1567.98, 2093];
    finalChord.forEach((freq) => {
      this.playTone(freq, 1.1, 'triangle', 'sfx', 0.17, 1.38);
    });
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1318.5];
    notes.forEach((n, i) => this.playTone(n, 0.42, 'triangle', 'sfx', 0.24, i * 0.095));
  }

  public playGoddessElementUnlock(element: 'LUCK' | 'WATER' | 'FIRE' | 'NATURE' | 'LIGHT'): void {
    if (element === 'LUCK') {
      // Sparkling crimson lucky chime arpeggio
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        this.playTone(f, 0.26, 'triangle', 'sfx', 0.22, i * 0.045)
      );
    } else if (element === 'WATER') {
      // Crystalline hydro-moon shimmer
      [587.33, 739.99, 987.77, 1174.66].forEach((f, i) =>
        this.playTone(f, 0.3, 'sine', 'sfx', 0.22, i * 0.05, f * 1.03)
      );
    } else if (element === 'FIRE') {
      // Solar ignition brass & flare
      this.playTone(220, 0.24, 'sawtooth', 'sfx', 0.16, 0, 440);
      [659.25, 880, 1318.51].forEach((f, i) =>
        this.playTone(f, 0.28, 'triangle', 'sfx', 0.22, 0.04 + i * 0.05)
      );
    } else if (element === 'NATURE') {
      // Sakura koto pentatonic flourish
      [523.25, 587.33, 783.99, 880, 1174.66].forEach((f, i) =>
        this.playTone(f, 0.28, 'triangle', 'sfx', 0.2, i * 0.04)
      );
    } else {
      // Astral starlight radiant chord
      [880, 1108.73, 1318.51, 1760].forEach((f, i) =>
        this.playTone(f, 0.36, 'sine', 'sfx', 0.21, i * 0.045)
      );
    }
  }

  public playGoddessOverdriveFanfare(): void {
    // Deep taiko impact + 5-goddess ascending resonance + radiant overdrive chord
    this.playTone(98, 0.45, 'sine', 'sfx', 0.34, 0, 49);
    const fiveGoddessScale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.51, 1567.98, 2093];
    fiveGoddessScale.forEach((f, idx) => {
      this.playTone(f, 0.48, 'triangle', 'sfx', 0.24, 0.06 + idx * 0.042);
      this.playTone(f * 0.5, 0.42, 'sawtooth', 'sfx', 0.1, 0.06 + idx * 0.042);
    });
    const overdriveChord = [523.25, 659.25, 783.99, 1046.5, 1567.98];
    overdriveChord.forEach((f) => {
      this.playTone(f, 1.15, 'triangle', 'sfx', 0.2, 0.5);
      this.playTone(f * 2, 0.55, 'sine', 'sfx', 0.09, 0.56);
    });
  }

  public playUiClick(): void {
    this.playTone(740, 0.055, 'sine', 'sfx', 0.15, 0, 920);
  }

  public playCardFlip(): void {
    this.playTone(420, 0.09, 'triangle', 'sfx', 0.2, 0, 1180);
    this.playTone(980, 0.08, 'sine', 'sfx', 0.14, 0.05, 1480);
  }

  public playSlotSpinTick(): void {
    const f = 520 + Math.random() * 140;
    this.playTone(f, 0.028, 'square', 'sfx', 0.055, 0, f * 0.85);
  }

  public playSlotReelStop(reelIndex: number): void {
    const base = 260 + reelIndex * 75;
    this.playTone(base, 0.09, 'triangle', 'sfx', 0.24, 0, base * 0.65);
    this.playTone(base * 2.2, 0.085, 'sine', 'sfx', 0.18, 0.02, base * 2.6);
  }

  public playChestOpen(isRare: boolean): void {
    this.playTone(210, 0.14, 'sawtooth', 'sfx', 0.14, 0, 340);
    const notes = isRare
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 'sfx', 0.2, 0.08 + idx * 0.045);
    });
  }

  public playFishingCast(): void {
    this.playTone(680, 0.14, 'sine', 'sfx', 0.16, 0, 260);
    this.playTone(320, 0.11, 'triangle', 'sfx', 0.12, 0.04, 180);
  }

  public playFishingSplash(): void {
    this.playTone(340, 0.12, 'sine', 'sfx', 0.17, 0, 580);
    this.playTone(240, 0.16, 'triangle', 'sfx', 0.12, 0.04, 140);
  }

  public playFishBite(): void {
    this.playTone(880, 0.07, 'square', 'sfx', 0.14, 0, 1180);
    this.playTone(1180, 0.09, 'triangle', 'sfx', 0.18, 0.06, 1560);
  }

  public playFishCatch(isRare: boolean): void {
    const chord = isRare ? [587.33, 880, 1174.66, 1760] : [523.25, 659.25, 1046.5];
    chord.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 'sfx', 0.2, i * 0.045);
    });
  }

  public playWheelTick(speedNorm = 0.5): void {
    const pitch = 720 + Math.max(0, Math.min(1, speedNorm)) * 460;
    this.playTone(pitch, 0.032, 'triangle', 'sfx', 0.16, 0, pitch * 0.72);
  }

  public playPerfectBeat(isCenter: boolean): void {
    this.playTone(isCenter ? 1046.5 : 520, 0.04, 'sine', 'sfx', isCenter ? 0.12 : 0.06, 0);
  }

  public playPerfectStop(tier: 'jackpot' | 'great' | 'good' | 'normal' | 'miss'): void {
    if (tier === 'jackpot') {
      this.playSuperFeverActivate();
    } else if (tier === 'great') {
      this.playBonusActivate();
    } else if (tier === 'good') {
      this.playGateHit('normal');
    } else if (tier === 'normal') {
      this.playTone(523.25, 0.12, 'triangle', 'sfx', 0.18, 0, 659.25);
    } else {
      this.playTone(260, 0.18, 'sawtooth', 'sfx', 0.15, 0, 150);
    }
  }

  public speakCharacterLine(character: GoddessCharacter, line: string): void {
    const trimmed = line.trim();
    if (!trimmed) return;

    // Prevent awkward duplicate/overlapping rapid speech playback
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const key = `${character.id}:${trimmed}`;
    if (key === this.lastSpokenKey && now - this.lastSpokenAt < 1800) {
      return;
    }
    this.lastSpokenKey = key;
    this.lastSpokenAt = now;

    // Gentle Audio Ducking on BGM & Ambient while character speaks
    this.duckAudio(Math.min(5500, Math.max(1800, trimmed.length * 65)));

    const base = 440 * character.voicePitch;
    this.playTone(base, 0.18, 'sine', 'voice', 0.18, 0);
    this.playTone(base * 1.25, 0.22, 'triangle', 'voice', 0.16, 0.07);

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      this.settings.muted ||
      this.settings.voiceVolume <= 0.02
    ) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(trimmed);
      utter.volume = Math.min(1, Math.max(0, this.settings.voiceVolume));
      utter.pitch = Math.min(1.6, Math.max(0.7, character.voicePitch));
      utter.rate = Math.min(1.3, Math.max(0.8, character.voiceRate));
      utter.lang = 'th-TH';
      utter.onend = () => this.releaseDuck();
      utter.onerror = () => this.releaseDuck();
      window.speechSynthesis.speak(utter);
    } catch {
      this.releaseDuck();
    }
  }

  private emitBgmState(): void {
    const snapshot = this.getBgmState();
    this.bgmListeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch {
        // ignore listener errors
      }
    });
  }

  public getBgmState(): BgmPlayerState {
    return {
      currentTrack: this.bgmCurrentTrack,
      isPlaying: this.bgmIsPlaying && !this.settings.muted,
      isPaused: this.bgmUserPaused,
      awaitingGesture: this.bgmAwaitingGesture,
      shuffleActive: true,
      totalTracks: BGM_PLAYLIST.length,
    };
  }

  public subscribeBgmState(listener: (state: BgmPlayerState) => void): () => void {
    this.bgmListeners.add(listener);
    listener(this.getBgmState());
    return () => {
      this.bgmListeners.delete(listener);
    };
  }

  private ensureBgmAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.bgmAudio) return this.bgmAudio;

    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = false;

    audio.addEventListener('playing', () => {
      this.bgmIsPlaying = true;
      this.bgmAwaitingGesture = false;
      this.bgmConsecutiveErrors = 0;
      this.emitBgmState();
    });

    audio.addEventListener('pause', () => {
      this.bgmIsPlaying = false;
      this.emitBgmState();
    });

    audio.addEventListener('ended', () => {
      this.bgmIsPlaying = false;
      this.bgmConsecutiveErrors = 0;
      if (!this.bgmUserPaused) {
        this.playNextRandomTrack();
      } else {
        this.emitBgmState();
      }
    });

    audio.addEventListener('error', () => {
      this.bgmIsPlaying = false;
      this.bgmConsecutiveErrors += 1;
      if (this.bgmUserPaused || this.bgmConsecutiveErrors >= BGM_PLAYLIST.length) {
        this.emitBgmState();
        return;
      }
      if (this.bgmErrorRetryTimer !== null) {
        window.clearTimeout(this.bgmErrorRetryTimer);
      }
      this.bgmErrorRetryTimer = window.setTimeout(() => {
        this.bgmErrorRetryTimer = null;
        if (!this.bgmUserPaused) {
          this.playNextRandomTrack();
        }
      }, 350);
    });

    this.bgmAudio = audio;
    this.syncBgmAudioVolume();
    return audio;
  }

  private takeNextShuffledTrack(): BgmTrack {
    if (this.bgmQueue.length === 0) {
      this.bgmQueue = createShuffledBgmQueue(this.bgmCurrentTrack?.id ?? null);
    }
    const next = this.bgmQueue.shift();
    if (next) return next;
    return BGM_PLAYLIST[0];
  }

  private loadAndPlayTrack(track: BgmTrack): void {
    const audio = this.ensureBgmAudioElement();
    if (!audio) return;

    this.bgmCurrentTrack = track;
    this.bgmUserPaused = false;
    this.bgmStarted = true;
    this.syncBgmAudioVolume();

    if (audio.src !== new URL(track.url, window.location.origin).href) {
      audio.src = track.url;
      audio.load();
    } else {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek before metadata
      }
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.bgmIsPlaying = true;
          this.bgmAwaitingGesture = false;
          this.emitBgmState();
        })
        .catch(() => {
          // Browser blocked autoplay until first user gesture
          this.bgmIsPlaying = false;
          this.bgmAwaitingGesture = true;
          this.emitBgmState();
        });
    } else {
      this.bgmIsPlaying = true;
      this.bgmAwaitingGesture = false;
      this.emitBgmState();
    }
  }

  /**
   * Starts continuous random playback of all 10 tracks across the entire game.
   * Safe to call multiple times; never restarts an already-playing track.
   */
  public initContinuousRandomBgm(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmStarted) {
      if (!this.bgmUserPaused && !this.bgmIsPlaying && this.bgmCurrentTrack) {
        this.unlockBgmOnGesture();
      }
      return;
    }
    this.bgmStarted = true;
    const firstTrack = this.takeNextShuffledTrack();
    this.loadAndPlayTrack(firstTrack);
  }

  public unlockBgmOnGesture(): void {
    if (typeof window === 'undefined' || this.bgmUserPaused) return;
    if (!this.bgmStarted) {
      this.initContinuousRandomBgm();
      return;
    }
    const audio = this.ensureBgmAudioElement();
    if (!audio) return;
    if (!this.bgmCurrentTrack) {
      const next = this.takeNextShuffledTrack();
      this.loadAndPlayTrack(next);
      return;
    }
    if (!audio.paused && !audio.ended) {
      this.bgmAwaitingGesture = false;
      this.bgmIsPlaying = true;
      this.emitBgmState();
      return;
    }
    this.syncBgmAudioVolume();
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.bgmIsPlaying = true;
          this.bgmAwaitingGesture = false;
          this.emitBgmState();
        })
        .catch(() => {
          this.bgmAwaitingGesture = true;
          this.emitBgmState();
        });
    }
  }

  public playNextRandomTrack(): void {
    this.bgmUserPaused = false;
    const next = this.takeNextShuffledTrack();
    this.loadAndPlayTrack(next);
  }

  public playTrackById(trackId: string): void {
    const found = BGM_PLAYLIST.find((t) => t.id === trackId);
    if (!found) return;
    // Remove selected track from remaining queue so it doesn't immediately play again next
    this.bgmQueue = this.bgmQueue.filter((t) => t.id !== found.id);
    this.loadAndPlayTrack(found);
  }

  public toggleBgmPlayPause(): void {
    const audio = this.ensureBgmAudioElement();
    if (!audio) return;
    if (!this.bgmCurrentTrack) {
      this.playNextRandomTrack();
      return;
    }
    if (this.bgmIsPlaying && !audio.paused) {
      this.bgmUserPaused = true;
      this.bgmAwaitingGesture = false;
      audio.pause();
      this.bgmIsPlaying = false;
      this.emitBgmState();
    } else {
      this.bgmUserPaused = false;
      this.unlockBgmOnGesture();
    }
  }

  public startBgm(mode: 'idle' | 'normal' | 'fever' | 'super_fever'): void {
    this.bgmMode = mode;
    this.syncBgmAudioVolume();
    if (!this.bgmStarted) {
      this.initContinuousRandomBgm();
    } else if (!this.bgmUserPaused && !this.bgmIsPlaying) {
      this.unlockBgmOnGesture();
    }
  }

  public stopBgm(): void {
    // Keep the 10-track shuffled MP3 soundtrack playing continuously across screens;
    // only return intensity level to idle.
    this.bgmMode = 'idle';
    this.syncBgmAudioVolume();
  }
}

export const soundEngine = new PachinkoSoundEngine();

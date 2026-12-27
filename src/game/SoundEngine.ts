import type { AudioSettings, EnvironmentWorldId, GateType, GoddessCharacter } from '../types/game';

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

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'idle' | 'normal' | 'fever' | 'super_fever' = 'idle';

  private ambientTimer: number | null = null;
  private ambientWorld: EnvironmentWorldId | null = null;

  private lastPinSoundTime = 0;
  private lastWindmillSoundTime = 0;
  private lastElectricArcSoundTime = 0;
  private lastMechanicalSoundTime = 0;
  private lastCollectionSoundTime = 0;
  private initialized = false;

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
    return this.ctx;
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  private applyVolumes(): void {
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
    this.masterGain.gain.setTargetAtTime(masterVal, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.32, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.02);
    this.voiceGain.gain.setTargetAtTime(this.settings.voiceVolume * 0.6, now, 0.02);
    this.ambientGain.gain.setTargetAtTime(this.settings.ambientVolume * 0.35, now, 0.05);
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

    if (points >= 40) {
      this.playTone(659.25, 0.12, 'triangle', 'sfx', 0.2, 0);
      this.playTone(987.77, 0.16, 'sine', 'sfx', 0.2, 0.045);
    } else if (points > 0) {
      this.playTone(523.25, 0.09, 'triangle', 'sfx', 0.15, 0, 659.25);
    } else {
      this.playTone(340, 0.07, 'sine', 'sfx', 0.11, 0, 260);
    }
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

  public playUiClick(): void {
    this.playTone(740, 0.055, 'sine', 'sfx', 0.15, 0, 920);
  }

  public speakCharacterLine(character: GoddessCharacter, line: string): void {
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
      const utter = new SpeechSynthesisUtterance(line);
      utter.volume = Math.min(1, Math.max(0, this.settings.voiceVolume));
      utter.pitch = Math.min(1.6, Math.max(0.7, character.voicePitch));
      utter.rate = Math.min(1.3, Math.max(0.8, character.voiceRate));
      utter.lang = 'th-TH';
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore environments without speech synthesis voices
    }
  }

  public startBgm(mode: 'idle' | 'normal' | 'fever' | 'super_fever'): void {
    if (this.bgmMode === mode && this.bgmTimer !== null) return;
    this.bgmMode = mode;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (mode === 'idle') return;

    const intervalMs = mode === 'super_fever' ? 160 : mode === 'fever' ? 195 : 270;
    const normalSeq = [293.66, 329.63, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66];
    const feverSeq = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 1046.5];
    const superSeq = [587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 1174.66, 1479.98];

    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;

      const seq = mode === 'super_fever' ? superSeq : mode === 'fever' ? feverSeq : normalSeq;
      const note = seq[this.bgmStep % seq.length];
      this.playTone(note, (intervalMs / 1000) * 0.9, 'triangle', 'music', 0.16, 0);
      if (this.bgmStep % 4 === 0) {
        this.playTone(note * 0.5, (intervalMs / 1000) * 1.8, 'sine', 'music', 0.22, 0);
      }
      if (mode !== 'normal' && this.bgmStep % 2 === 1) {
        this.playTone(note * 1.5, 0.08, 'sine', 'music', 0.07, 0);
      }
      this.bgmStep += 1;
    }, intervalMs);
  }

  public stopBgm(): void {
    this.bgmMode = 'idle';
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new PachinkoSoundEngine();

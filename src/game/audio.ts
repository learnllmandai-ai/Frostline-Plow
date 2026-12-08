// 100% Procedural Web Audio API Lo-Fi Analog Synth & Tactile Snow Foley Engine
import { EngineVolumeMode } from './types';

// Cozy lo-fi jazz chord progression (Cmaj9 -> Am9 -> Fmaj9 -> G6sus4)
const CHORD_PROGRESSION: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
  [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
  [196.0, 246.94, 293.66, 329.63, 440.0],  // G6sus4
];

// Warm C-major pentatonic scale frequencies across 2 octaves for combo chimes
const COMBO_SCALE = [
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

export class FrostlineAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private scrapeGain: GainNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineOscGrowl: OscillatorNode | null = null;
  private turboWhineOsc: OscillatorNode | null = null;
  private turboWhineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private chordIndex = 0;
  private muted = false;
  private initialized = false;
  private lastChimeTime = 0;
  private revSmoothing = 0;
  private engineVroomScale = 1.0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master output bus with gentle soft compression
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.connect(ctx.destination);

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 0.72;
    masterGain.connect(compressor);
    this.masterGain = masterGain;

    // 1. Warm Lo-Fi Analog Synth Pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 680;
    padFilter.Q.value = 1.6;
    this.padFilter = padFilter;

    // Slow LFO for tape filter breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();

    const padGain = ctx.createGain();
    padGain.gain.value = 0.14;
    padFilter.connect(padGain);
    padGain.connect(masterGain);
    this.padGain = padGain;

    // 5-voice analog pad (2 detuned oscillators per voice: triangle + warm saw)
    const initialChord = CHORD_PROGRESSION[0];
    for (let i = 0; i < initialChord.length; i++) {
      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.value = initialChord[i];
      oscA.detune.value = (i % 2 === 0 ? -6 : 6);

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = initialChord[i] * 0.5;
      oscB.detune.value = (i % 2 === 0 ? 5 : -5);

      const voiceGainA = ctx.createGain();
      voiceGainA.gain.value = 0.18;
      const voiceGainB = ctx.createGain();
      voiceGainB.gain.value = 0.045;

      oscA.connect(voiceGainA);
      oscB.connect(voiceGainB);
      voiceGainA.connect(padFilter);
      voiceGainB.connect(padFilter);

      oscA.start();
      oscB.start();
      this.padOscs.push(oscA, oscB);
    }

    // Cycle chords smoothly every 4.8 seconds
    this.chordTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      this.chordIndex = (this.chordIndex + 1) % CHORD_PROGRESSION.length;
      const chord = CHORD_PROGRESSION[this.chordIndex];
      const now = this.ctx.currentTime;
      for (let i = 0; i < chord.length; i++) {
        const oscA = this.padOscs[i * 2];
        const oscB = this.padOscs[i * 2 + 1];
        if (oscA) oscA.frequency.setTargetAtTime(chord[i], now, 0.45);
        if (oscB) oscB.frequency.setTargetAtTime(chord[i] * 0.5, now, 0.45);
      }
    }, 4800);

    // 2. Tactile Snow-Scraping Noise Bus (pink-ish noise buffer)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.5;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const scrapeFilter = ctx.createBiquadFilter();
    scrapeFilter.type = 'bandpass';
    scrapeFilter.frequency.value = 520;
    scrapeFilter.Q.value = 0.9;
    this.scrapeFilter = scrapeFilter;

    const scrapeGain = ctx.createGain();
    scrapeGain.gain.value = 0;
    this.scrapeGain = scrapeGain;

    noiseSrc.connect(scrapeFilter);
    scrapeFilter.connect(scrapeGain);
    scrapeGain.connect(masterGain);
    noiseSrc.start();

    // 3. Muscular Multi-Harmonic "Vroom" Snowplow Engine Synth
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 175;
    engineFilter.Q.value = 2.8;
    this.engineFilter = engineFilter;

    // Gentle warm soft-clip waveshaper for realistic diesel/V8 purr & roar
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = ((3 + 4.5) * x * 20 * (Math.PI / 180)) / (Math.PI + 4.5 * Math.abs(x));
    }
    shaper.curve = curve;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    this.engineGain = engineGain;

    const engineOscMain = ctx.createOscillator();
    engineOscMain.type = 'sawtooth';
    engineOscMain.frequency.value = 48;
    this.engineOscMain = engineOscMain;

    const engineOscSub = ctx.createOscillator();
    engineOscSub.type = 'triangle';
    engineOscSub.frequency.value = 24;
    this.engineOscSub = engineOscSub;

    const engineOscGrowl = ctx.createOscillator();
    engineOscGrowl.type = 'sawtooth';
    engineOscGrowl.frequency.value = 72;
    engineOscGrowl.detune.value = 9;
    this.engineOscGrowl = engineOscGrowl;

    const mainGain = ctx.createGain();
    mainGain.gain.value = 0.55;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.72;
    const growlGain = ctx.createGain();
    growlGain.gain.value = 0.28;

    engineOscMain.connect(mainGain);
    engineOscSub.connect(subGain);
    engineOscGrowl.connect(growlGain);

    mainGain.connect(shaper);
    subGain.connect(shaper);
    growlGain.connect(shaper);

    shaper.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);

    engineOscMain.start();
    engineOscSub.start();
    engineOscGrowl.start();

    // Subtle Turbocharger Whine layer at higher speedKmh / boost
    const turboWhineOsc = ctx.createOscillator();
    turboWhineOsc.type = 'sine';
    turboWhineOsc.frequency.value = 340;
    this.turboWhineOsc = turboWhineOsc;

    const turboWhineGain = ctx.createGain();
    turboWhineGain.gain.value = 0;
    this.turboWhineGain = turboWhineGain;

    turboWhineOsc.connect(turboWhineGain);
    turboWhineGain.connect(masterGain);
    turboWhineOsc.start();

    this.initialized = true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setEngineVroomMode(mode: EngineVolumeMode): void {
    this.engineVroomScale = mode === 'quiet' ? 0.42 : mode === 'roar' ? 1.55 : 1.0;
  }

  public updateContinuous(
    isPlaying: boolean,
    speedKmh: number,
    snowContact: number,
    isDrifting: boolean,
    isBoosting: boolean,
    isAccelerating = false,
  ): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;

    if (!isPlaying || this.muted) {
      this.scrapeGain?.gain.setTargetAtTime(0, now, 0.08);
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.turboWhineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.padGain?.gain.setTargetAtTime(this.muted ? 0 : 0.11, now, 0.15);
      this.revSmoothing = 0;
      return;
    }

    this.padGain?.gain.setTargetAtTime(0.14, now, 0.15);

    // Normalize speedKmh (0..120+ km/h) with realistic 3-gear RPM climb for authentic "vroom" feel
    const safeSpeed = Math.max(0, speedKmh);
    const speedNorm = Math.min(1.5, safeSpeed / 85);
    const gearSaw =
      safeSpeed < 34
        ? safeSpeed / 34
        : safeSpeed < 74
          ? 0.34 + ((safeSpeed - 34) / 40) * 0.66
          : 0.48 + Math.min(1.0, (safeSpeed - 74) / 52) * 0.68;

    const targetRev =
      gearSaw * 0.62 +
      speedNorm * 0.42 +
      (isAccelerating ? 0.28 : 0) +
      (isBoosting ? 0.36 : 0);
    this.revSmoothing += (targetRev - this.revSmoothing) * 0.24;

    // Dynamic Vroom pitch & volume scaled directly from speedKmh
    const baseRpmHz = 40 + this.revSmoothing * 78 + (isDrifting ? 9 : 0);
    const filterCutoff = 160 + this.revSmoothing * 880 + (isBoosting ? 420 : 0);
    const targetEngineGain =
      (0.06 +
        Math.min(0.11, speedNorm * 0.095) +
        (isAccelerating ? 0.032 : 0) +
        (isBoosting ? 0.038 : 0)) *
      this.engineVroomScale;

    this.engineGain?.gain.setTargetAtTime(Math.min(0.32, targetEngineGain), now, 0.045);
    this.engineFilter?.frequency.setTargetAtTime(filterCutoff, now, 0.055);
    this.engineOscMain?.frequency.setTargetAtTime(baseRpmHz, now, 0.045);
    this.engineOscSub?.frequency.setTargetAtTime(baseRpmHz * 0.5, now, 0.045);
    this.engineOscGrowl?.frequency.setTargetAtTime(baseRpmHz * 1.5, now, 0.045);

    // Turbo spool whine above ~48 km/h or when boosting
    const turboSpool =
      (Math.max(0, (safeSpeed - 45) / 75) * 0.022 + (isBoosting ? 0.018 : 0)) *
      this.engineVroomScale;
    this.turboWhineGain?.gain.setTargetAtTime(Math.min(0.05, turboSpool), now, 0.08);
    this.turboWhineOsc?.frequency.setTargetAtTime(320 + safeSpeed * 4.5 + (isBoosting ? 180 : 0), now, 0.08);

    const scrapeLevel =
      speedNorm * (snowContact * 0.22 + (isDrifting ? 0.14 : 0.02));
    const scrapeFreq = 360 + speedNorm * 520 + (isDrifting ? 340 : 0);

    this.scrapeGain?.gain.setTargetAtTime(Math.min(0.28, scrapeLevel), now, 0.05);
    this.scrapeFilter?.frequency.setTargetAtTime(scrapeFreq, now, 0.05);
  }

  public playComboChime(multiplier: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChimeTime < 0.09) return;
    this.lastChimeTime = now;

    const noteIdx = Math.min(COMBO_SCALE.length - 1, Math.max(0, multiplier - 1));
    const freq = COMBO_SCALE[noteIdx];

    const osc = this.ctx.createOscillator();
    const oscHarmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc.connect(gain);
    oscHarmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscHarmonic.start(now);
    osc.stop(now + 0.45);
    oscHarmonic.stop(now + 0.45);
  }

  public playDriftBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playHeavyDriftCrunch(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Warm thump + bright snow sparkle chime
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playDrivewayClear(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = this.ctx.currentTime + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  public playUpgradePurchase(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = this.ctx.currentTime + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  public playAirHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const tones = [277.18, 349.23]; // Rich alpine dual-trumpet fourth/third horn chord

    for (const freq of tones) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, now + 0.08);
      osc.frequency.setValueAtTime(freq, now + 0.42);

      filter.type = 'lowpass';
      filter.frequency.value = 1180;
      filter.Q.value = 1.8;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.035);
      gain.gain.setValueAtTime(0.1, now + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.58);
    }
  }

  public playEngineRevPreview(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = this.engineVroomScale;

    const oscMain = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscMain.type = 'sawtooth';
    oscSub.type = 'triangle';

    oscMain.frequency.setValueAtTime(48, now);
    oscMain.frequency.exponentialRampToValueAtTime(118, now + 0.24);
    oscMain.frequency.exponentialRampToValueAtTime(52, now + 0.65);

    oscSub.frequency.setValueAtTime(24, now);
    oscSub.frequency.exponentialRampToValueAtTime(59, now + 0.24);
    oscSub.frequency.exponentialRampToValueAtTime(26, now + 0.65);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210, now);
    filter.frequency.exponentialRampToValueAtTime(940, now + 0.25);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.65);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.24, 0.14 * scale), now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    oscMain.connect(filter);
    oscSub.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    oscMain.start(now);
    oscSub.start(now);
    oscMain.stop(now + 0.7);
    oscSub.stop(now + 0.7);
  }

  public playStageComplete(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = this.ctx.currentTime + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }

  public dispose(): void {
    if (this.chordTimer !== null) {
      clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    this.padOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.padOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}

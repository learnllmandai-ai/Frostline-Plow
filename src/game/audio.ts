// 100% Procedural Web Audio API Lo-Fi Synthwave Bus Radio, Live DJ & Diesel Coach Foley Engine
import { SYNTHWAVE_RADIO_TRACKS } from './persistence';
import { EngineVolumeMode } from './types';

// Warm C-major pentatonic scale frequencies across 2 octaves for combo chimes
const COMBO_SCALE = [
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

export class FrostlineAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private radioMasterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private bassOsc: OscillatorNode | null = null;
  private bassGain: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private scrapeGain: GainNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineOscGrowl: OscillatorNode | null = null;
  private turboWhineOsc: OscillatorNode | null = null;
  private turboWhineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private seqTimer: number | null = null;
  private stepCount = 0;
  private chordIndex = 0;
  private radioEnabled = true;
  private radioTrackIndex = 0;
  private isDjSpeaking = false;
  private djDuckTimeout: number | null = null;

  private muted = false;
  private initialized = false;
  private lastChimeTime = 0;
  private revSmoothing = 0;
  private engineVroomScale = 1.0;

  constructor(initialMuted = false, initialRadioEnabled = true, initialTrackIndex = 0) {
    this.muted = initialMuted;
    this.radioEnabled = initialRadioEnabled;
    this.radioTrackIndex =
      ((initialTrackIndex % SYNTHWAVE_RADIO_TRACKS.length) + SYNTHWAVE_RADIO_TRACKS.length) %
      SYNTHWAVE_RADIO_TRACKS.length;
  }

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

    // Dedicated Bus Radio Master Bus (enables smooth radio mute/toggle & DJ ducking)
    const radioMasterGain = ctx.createGain();
    radioMasterGain.gain.value = this.radioEnabled ? 1.0 : 0.0;
    radioMasterGain.connect(masterGain);
    this.radioMasterGain = radioMasterGain;

    const track = SYNTHWAVE_RADIO_TRACKS[this.radioTrackIndex] ?? SYNTHWAVE_RADIO_TRACKS[0];

    // 1a. Warm Lo-Fi Analog Synthwave Pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = track.cutoffHz;
    padFilter.Q.value = 1.7;
    this.padFilter = padFilter;

    // Slow LFO for cassette tape filter breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();

    const padGain = ctx.createGain();
    padGain.gain.value = 0.13;
    padFilter.connect(padGain);
    padGain.connect(radioMasterGain);
    this.padGain = padGain;

    const initialChord = track.chords[0];
    for (let i = 0; i < initialChord.length; i++) {
      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.value = initialChord[i];
      oscA.detune.value = i % 2 === 0 ? -7 : 7;

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = initialChord[i] * 0.5;
      oscB.detune.value = i % 2 === 0 ? 5 : -5;

      const voiceGainA = ctx.createGain();
      voiceGainA.gain.value = 0.17;
      const voiceGainB = ctx.createGain();
      voiceGainB.gain.value = 0.042;

      oscA.connect(voiceGainA);
      oscB.connect(voiceGainB);
      voiceGainA.connect(padFilter);
      voiceGainB.connect(padFilter);

      oscA.start();
      oscB.start();
      this.padOscs.push(oscA, oscB);
    }

    // 1b. Synthwave Sub-Bass Pulse Layer
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.value = 260;
    bassFilter.Q.value = 2.0;
    this.bassFilter = bassFilter;

    const bassGain = ctx.createGain();
    bassGain.gain.value = 0.09;
    this.bassGain = bassGain;

    const bassOsc = ctx.createOscillator();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.value = track.bassline[0];
    this.bassOsc = bassOsc;

    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(radioMasterGain);
    bassOsc.start();

    this.restartRadioSequencer();

    // 2. Tactile Tire-Spray & Road Noise Bus (pink-ish noise buffer)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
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

    // 3. Heavy-Duty Transit Bus Twin-Turbo Diesel / V8 Engine Synth
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 155;
    engineFilter.Q.value = 2.6;
    this.engineFilter = engineFilter;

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
    engineOscMain.frequency.value = 38;
    this.engineOscMain = engineOscMain;

    const engineOscSub = ctx.createOscillator();
    engineOscSub.type = 'triangle';
    engineOscSub.frequency.value = 19;
    this.engineOscSub = engineOscSub;

    const engineOscGrowl = ctx.createOscillator();
    engineOscGrowl.type = 'sawtooth';
    engineOscGrowl.frequency.value = 57;
    engineOscGrowl.detune.value = 10;
    this.engineOscGrowl = engineOscGrowl;

    const mainGain = ctx.createGain();
    mainGain.gain.value = 0.55;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.78;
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

    const turboWhineOsc = ctx.createOscillator();
    turboWhineOsc.type = 'sine';
    turboWhineOsc.frequency.value = 320;
    this.turboWhineOsc = turboWhineOsc;

    const turboWhineGain = ctx.createGain();
    turboWhineGain.gain.value = 0;
    this.turboWhineGain = turboWhineGain;

    turboWhineOsc.connect(turboWhineGain);
    turboWhineGain.connect(masterGain);
    turboWhineOsc.start();

    // 4. Police Pursuit Siren Wail Loop (modulated smoothly by cruiser distance)
    const sirenOsc = ctx.createOscillator();
    sirenOsc.type = 'triangle';
    sirenOsc.frequency.value = 620;
    const sirenFilter = ctx.createBiquadFilter();
    sirenFilter.type = 'bandpass';
    sirenFilter.frequency.value = 880;
    sirenFilter.Q.value = 1.4;
    const sirenGain = ctx.createGain();
    sirenGain.gain.value = 0;

    sirenOsc.connect(sirenFilter);
    sirenFilter.connect(sirenGain);
    sirenGain.connect(masterGain);
    sirenOsc.start();

    this.sirenOsc = sirenOsc;
    this.sirenGain = sirenGain;

    this.initialized = true;
  }

  private restartRadioSequencer(): void {
    if (this.seqTimer !== null) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    const track = SYNTHWAVE_RADIO_TRACKS[this.radioTrackIndex] ?? SYNTHWAVE_RADIO_TRACKS[0];
    const stepMs = Math.round(60000 / track.bpm / 2); // 8th-note groove pulse

    if (this.ctx && this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(track.cutoffHz, this.ctx.currentTime, 0.25);
    }

    this.seqTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.radioEnabled || this.muted) return;
      const activeTrack = SYNTHWAVE_RADIO_TRACKS[this.radioTrackIndex] ?? SYNTHWAVE_RADIO_TRACKS[0];
      const now = this.ctx.currentTime;

      if (this.stepCount % 8 === 0) {
        this.chordIndex = (this.chordIndex + 1) % activeTrack.chords.length;
        const chord = activeTrack.chords[this.chordIndex];
        for (let i = 0; i < chord.length; i++) {
          const oscA = this.padOscs[i * 2];
          const oscB = this.padOscs[i * 2 + 1];
          if (oscA) oscA.frequency.setTargetAtTime(chord[i], now, 0.35);
          if (oscB) oscB.frequency.setTargetAtTime(chord[i] * 0.5, now, 0.35);
        }
        const bassFreq = activeTrack.bassline[this.chordIndex % activeTrack.bassline.length];
        if (this.bassOsc) {
          this.bassOsc.frequency.setTargetAtTime(bassFreq, now, 0.08);
        }
      }

      // Soft pulsing synthwave bass filter pump + gentle lo-fi arp bell
      if (this.bassFilter) {
        const isDownbeat = this.stepCount % 2 === 0;
        this.bassFilter.frequency.setValueAtTime(isDownbeat ? 360 : 210, now);
        this.bassFilter.frequency.exponentialRampToValueAtTime(140, now + stepMs / 1000);
      }

      if (this.stepCount % 2 === 0 && this.radioMasterGain && !this.isDjSpeaking) {
        const arpNote = activeTrack.arpNotes[(this.stepCount / 2) % activeTrack.arpNotes.length];
        this.triggerLoFiArpNote(arpNote, now);
      }

      this.stepCount++;
    }, stepMs);
  }

  private triggerLoFiArpNote(freq: number, start: number): void {
    if (!this.ctx || !this.radioMasterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.value = 1450;

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.036, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioMasterGain);
    osc.start(start);
    osc.stop(start + 0.35);
  }

  public setRadioEnabled(enabled: boolean): void {
    this.radioEnabled = enabled;
    if (!enabled) {
      this.stopDjSpeech();
    }
    if (this.ctx && this.radioMasterGain) {
      const target = enabled ? (this.isDjSpeaking ? 0.24 : 1.0) : 0.0;
      this.radioMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (enabled && this.initialized) {
      this.playRadioTuneChirp();
    }
  }

  public setRadioTrack(trackIndex: number, playChirp = true): void {
    const next =
      ((Math.floor(trackIndex) % SYNTHWAVE_RADIO_TRACKS.length) + SYNTHWAVE_RADIO_TRACKS.length) %
      SYNTHWAVE_RADIO_TRACKS.length;
    if (next === this.radioTrackIndex) return;
    this.radioTrackIndex = next;
    this.chordIndex = 0;
    this.stepCount = 0;

    if (this.initialized && this.ctx) {
      const track = SYNTHWAVE_RADIO_TRACKS[this.radioTrackIndex];
      const now = this.ctx.currentTime;
      const chord = track.chords[0];
      for (let i = 0; i < chord.length; i++) {
        const oscA = this.padOscs[i * 2];
        const oscB = this.padOscs[i * 2 + 1];
        if (oscA) oscA.frequency.setTargetAtTime(chord[i], now, 0.2);
        if (oscB) oscB.frequency.setTargetAtTime(chord[i] * 0.5, now, 0.2);
      }
      if (this.bassOsc) {
        this.bassOsc.frequency.setTargetAtTime(track.bassline[0], now, 0.1);
      }
      this.restartRadioSequencer();
      if (playChirp && this.radioEnabled) {
        this.playRadioTuneChirp();
      }
    }
  }

  public playRadioTuneChirp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const tones = [980, 1420];
    tones.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  public playDjFareAnnouncement(
    passengerName: string,
    pickupStop: string,
    destStop: string,
    estimatedFare: number,
    passengerCount = 1,
  ): string {
    const track = SYNTHWAVE_RADIO_TRACKS[this.radioTrackIndex] ?? SYNTHWAVE_RADIO_TRACKS[0];
    const spokenText =
      passengerCount > 1
        ? `${track.stationName} live! Group of ${passengerCount} — ${passengerName} just hopped on the bus at ${pickupStop}, heading to ${destStop} for $${estimatedFare}. Keep rolling smooth!`
        : `${track.stationName} live! ${passengerName} just hopped aboard at ${pickupStop}, heading to ${destStop} for $${estimatedFare}. Keep rolling smooth!`;

    if (this.muted || !this.radioEnabled) {
      return spokenText;
    }

    this.playRadioTuneChirp();
    this.isDjSpeaking = true;
    if (this.ctx && this.radioMasterGain) {
      this.radioMasterGain.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.12);
    }

    if (this.djDuckTimeout !== null) {
      clearTimeout(this.djDuckTimeout);
      this.djDuckTimeout = null;
    }

    const restoreMusic = () => {
      this.isDjSpeaking = false;
      if (this.djDuckTimeout !== null) {
        clearTimeout(this.djDuckTimeout);
        this.djDuckTimeout = null;
      }
      if (this.ctx && this.radioMasterGain && this.radioEnabled) {
        this.radioMasterGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.25);
      }
    };

    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(spokenText);
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en-US|en-GB/i.test(v.lang) && /natural|google|samantha|daniel/i.test(v.name)) ??
          voices.find((v) => v.lang.startsWith('en'));
        if (preferred) utter.voice = preferred;
        utter.rate = 1.05;
        utter.pitch = 0.96;
        utter.volume = 0.85;
        utter.onend = restoreMusic;
        utter.onerror = restoreMusic;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Fall back silently to on-screen DJ banner
    }

    this.djDuckTimeout = window.setTimeout(restoreMusic, 6500);
    return spokenText;
  }

  public stopDjSpeech(): void {
    this.isDjSpeaking = false;
    if (this.djDuckTimeout !== null) {
      clearTimeout(this.djDuckTimeout);
      this.djDuckTimeout = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopDjSpeech();
    }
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

    const safeSpeed = Math.max(0, speedKmh);
    const speedNorm = Math.min(1.6, safeSpeed / 105);
    const gearSaw =
      safeSpeed < 38
        ? safeSpeed / 38
        : safeSpeed < 84
          ? 0.34 + ((safeSpeed - 38) / 46) * 0.66
          : 0.48 + Math.min(1.0, (safeSpeed - 84) / 62) * 0.68;

    const targetRev =
      gearSaw * 0.62 +
      speedNorm * 0.42 +
      (isAccelerating ? 0.28 : 0) +
      (isBoosting ? 0.36 : 0);
    this.revSmoothing += (targetRev - this.revSmoothing) * 0.24;

    // Deep, muscular coach bus diesel-turbo purr & climb
    const baseRpmHz = 34 + this.revSmoothing * 66 + (isDrifting ? 8 : 0);
    const filterCutoff = 140 + this.revSmoothing * 760 + (isBoosting ? 380 : 0);
    const targetEngineGain =
      (0.062 +
        Math.min(0.11, speedNorm * 0.095) +
        (isAccelerating ? 0.032 : 0) +
        (isBoosting ? 0.038 : 0)) *
      this.engineVroomScale;

    this.engineGain?.gain.setTargetAtTime(Math.min(0.32, targetEngineGain), now, 0.045);
    this.engineFilter?.frequency.setTargetAtTime(filterCutoff, now, 0.055);
    this.engineOscMain?.frequency.setTargetAtTime(baseRpmHz, now, 0.045);
    this.engineOscSub?.frequency.setTargetAtTime(baseRpmHz * 0.5, now, 0.045);
    this.engineOscGrowl?.frequency.setTargetAtTime(baseRpmHz * 1.5, now, 0.045);

    const turboSpool =
      (Math.max(0, (safeSpeed - 52) / 85) * 0.022 + (isBoosting ? 0.018 : 0)) *
      this.engineVroomScale;
    this.turboWhineGain?.gain.setTargetAtTime(Math.min(0.05, turboSpool), now, 0.08);
    this.turboWhineOsc?.frequency.setTargetAtTime(
      310 + safeSpeed * 4.1 + (isBoosting ? 180 : 0),
      now,
      0.08,
    );

    const scrapeLevel =
      speedNorm * ((isDrifting ? 0.22 : 0.018) + snowContact * 0.08);
    const scrapeFreq = 620 + speedNorm * 480 + (isDrifting ? 520 : 0);

    this.scrapeGain?.gain.setTargetAtTime(Math.min(0.24, scrapeLevel), now, 0.05);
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
    this.playFareComplete();
  }

  public playPassengerInvite(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [587.33, 880.0];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = this.ctx.currentTime + i * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  public playFareComplete(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = this.ctx.currentTime + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playCabBump(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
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
    const tones = [233.08, 293.66]; // Deep dual-tone transit bus air horn

    for (const freq of tones) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, now + 0.07);
      osc.frequency.setValueAtTime(freq, now + 0.34);

      filter.type = 'lowpass';
      filter.frequency.value = 1150;
      filter.Q.value = 1.6;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
      gain.gain.setValueAtTime(0.12, now + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.5);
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

    oscMain.frequency.setValueAtTime(38, now);
    oscMain.frequency.exponentialRampToValueAtTime(98, now + 0.24);
    oscMain.frequency.exponentialRampToValueAtTime(42, now + 0.65);

    oscSub.frequency.setValueAtTime(19, now);
    oscSub.frequency.exponentialRampToValueAtTime(49, now + 0.24);
    oscSub.frequency.exponentialRampToValueAtTime(21, now + 0.65);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(840, now + 0.25);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.65);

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

  public updatePoliceSiren(active: boolean, distWorld: number, timeSec: number): void {
    if (!this.ctx || !this.sirenOsc || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const proximity = Math.max(0.15, Math.min(1, 1 - (distWorld - 6) / 68));
    const sweep = Math.sin(timeSec * 4.8) * 0.5 + 0.5;
    const freq = 520 + sweep * 410;
    this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.03);
    this.sirenGain.gain.setTargetAtTime(0.025 + proximity * 0.085, now, 0.06);
  }

  public playApprehendedBusted(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 220.0, 146.83];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, start + 0.34);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public dispose(): void {
    this.stopDjSpeech();
    if (this.seqTimer !== null) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    this.padOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.padOscs = [];
    try {
      this.bassOsc?.stop();
    } catch {
      // ignore
    }
    try {
      this.sirenOsc?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}

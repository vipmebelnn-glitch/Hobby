export type AmbientPresetId = 'deep-space' | 'solar-wind' | 'event-horizon';

interface PresetSpec {
  subFreqs: [number, number, number];
  padFreqs: [number, number, number, number, number, number];
  chimeFreqs: number[];
  windCenterHz: number;
  padCutoffBase: number;
}

const PRESETS: Record<AmbientPresetId, PresetSpec> = {
  'deep-space': {
    subFreqs: [36.71, 36.71, 55.0],
    padFreqs: [73.42, 110.0, 164.81, 185.0, 220.0, 277.18], // Dsus2 / Dmaj9
    chimeFreqs: [293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 587.33, 659.25],
    windCenterHz: 220,
    padCutoffBase: 640,
  },
  'solar-wind': {
    subFreqs: [32.7, 32.7, 49.0],
    padFreqs: [87.31, 130.81, 164.81, 196.0, 246.94, 329.63], // Fmaj9 / C-Lydian
    chimeFreqs: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 739.99, 783.99],
    windCenterHz: 340,
    padCutoffBase: 820,
  },
  'event-horizon': {
    subFreqs: [32.7, 32.7, 48.99],
    padFreqs: [65.41, 98.0, 116.54, 146.83, 155.56, 196.0], // Deep Cm9
    chimeFreqs: [196.0, 233.08, 261.63, 293.66, 311.13, 392.0, 466.16],
    windCenterHz: 145,
    padCutoffBase: 420,
  },
};

export interface CosmicAmbientState {
  initialized: boolean;
  playing: boolean;
  running: boolean;
  volume: number;
  preset: AmbientPresetId;
  customTrackName: string | null;
}

export class CosmicAmbient {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private procBusGain: GainNode | null = null;
  private customBusGain: GainNode | null = null;
  private padBusFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private windBandpass: BiquadFilterNode | null = null;

  private readonly subOscs: OscillatorNode[] = [];
  private readonly padOscPairs: Array<{ oscA: OscillatorNode; oscB: OscillatorNode }> = [];
  private readonly nodesToStop: AudioScheduledSourceNode[] = [];

  private customAudioEl: HTMLAudioElement | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private customObjectUrl: string | null = null;
  private customTrackName: string | null = null;

  private preset: AmbientPresetId = 'deep-space';
  private playing = false;
  private volume = 0.68;
  private focusDepth = 0.2;
  private chimeTimer: number | null = null;

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master chain: masterGain -> gentle compressor -> destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.08;
    compressor.release.value = 0.4;
    compressor.connect(ctx.destination);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(compressor);
    this.masterGain = masterGain;

    // Procedural bus vs Custom track bus
    const procBusGain = ctx.createGain();
    procBusGain.gain.value = this.customTrackName ? 0.0001 : 1.0;
    procBusGain.connect(masterGain);
    this.procBusGain = procBusGain;

    const customBusGain = ctx.createGain();
    customBusGain.gain.value = this.customTrackName ? 1.0 : 0.0001;
    customBusGain.connect(masterGain);
    this.customBusGain = customBusGain;

    // Dry / Wet space reverb bus
    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.42;
    dryGain.connect(procBusGain);

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.78;
    wetGain.connect(procBusGain);

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createSpaceImpulseResponse(ctx, 6.2, 2.4);
    reverb.connect(wetGain);
    this.reverbNode = reverb;

    // Pad bus low-pass filter (modulated subtly by planet distance & preset)
    const padBusFilter = ctx.createBiquadFilter();
    padBusFilter.type = 'lowpass';
    padBusFilter.frequency.value = this.getTargetCutoff();
    padBusFilter.Q.value = 0.65;
    padBusFilter.connect(dryGain);
    padBusFilter.connect(reverb);
    this.padBusFilter = padBusFilter;

    this.buildSubDrone(ctx, dryGain, reverb);
    this.buildPadChoir(ctx, padBusFilter);
    this.buildNebulaWind(ctx, dryGain, reverb);

    return ctx;
  }

  private createSpaceImpulseResponse(
    ctx: AudioContext,
    durationSec: number,
    decay: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const env = Math.pow(1 - progress, decay) * Math.min(1, i / (sampleRate * 0.06));
        const white = Math.random() * 2 - 1;
        const damp = 0.14 * (1 - progress * 0.72);
        lp = lp + damp * (white - lp);
        data[i] = lp * env * 0.75;
      }
    }

    return impulse;
  }

  private buildSubDrone(ctx: AudioContext, dryOut: AudioNode, wetOut: AudioNode): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 135;
    filter.Q.value = 0.8;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.24;
    filter.connect(droneGain);
    droneGain.connect(dryOut);
    droneGain.connect(wetOut);

    const spec = PRESETS[this.preset];
    const subConfigs = [
      { freq: spec.subFreqs[0], detune: -3, level: 0.65 },
      { freq: spec.subFreqs[1], detune: 3.5, level: 0.45 },
      { freq: spec.subFreqs[2], detune: 1.5, level: 0.35 },
    ];

    for (const cfg of subConfigs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = cfg.freq;
      osc.detune.value = cfg.detune;

      const g = ctx.createGain();
      g.gain.value = cfg.level;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.subOscs.push(osc);
      this.nodesToStop.push(osc);
    }

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.025;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 42;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();
    this.nodesToStop.push(lfo);
  }

  private buildPadChoir(ctx: AudioContext, targetOut: AudioNode): void {
    const padFreqs = PRESETS[this.preset].padFreqs;

    padFreqs.forEach((freq, idx) => {
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = freq;
      oscA.detune.value = (idx % 2 === 0 ? -1 : 1) * (2.5 + idx * 0.6);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = freq;
      oscB.detune.value = (idx % 2 === 0 ? 1 : -1) * (3.2 + idx * 0.4);

      const mixB = ctx.createGain();
      mixB.gain.value = 0.22;

      const voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = 'lowpass';
      voiceFilter.frequency.value = 480 + idx * 35;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 0.055;

      const panner = ctx.createStereoPanner();
      panner.pan.value = ((idx / (padFreqs.length - 1)) * 2 - 1) * 0.68;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.029 + idx * 0.0067;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.042;
      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);

      oscA.connect(voiceFilter);
      oscB.connect(mixB);
      mixB.connect(voiceFilter);
      voiceFilter.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(targetOut);

      oscA.start();
      oscB.start();
      lfo.start();
      this.padOscPairs.push({ oscA, oscB });
      this.nodesToStop.push(oscA, oscB, lfo);
    });
  }

  private buildNebulaWind(ctx: AudioContext, dryOut: AudioNode, wetOut: AudioNode): void {
    const seconds = 5;
    const len = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = PRESETS[this.preset].windCenterHz;
    bandpass.Q.value = 2.4;
    this.windBandpass = bandpass;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.028;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 110;
    lfo.connect(lfoDepth);
    lfoDepth.connect(bandpass.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.14;

    noise.connect(bandpass);
    bandpass.connect(windGain);
    windGain.connect(dryOut);
    windGain.connect(wetOut);

    noise.start();
    lfo.start();
    this.nodesToStop.push(noise, lfo);
  }

  private scheduleNextChime(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (!this.playing || this.customTrackName) return;

    const delayMs = 8500 + Math.random() * 9000;
    this.chimeTimer = window.setTimeout(() => {
      if (this.playing && !this.customTrackName && this.ctx && this.ctx.state === 'running') {
        this.triggerCelestialChime(this.ctx);
      }
      this.scheduleNextChime();
    }, delayMs);
  }

  private triggerCelestialChime(ctx: AudioContext): void {
    if (!this.reverbNode) return;

    const now = ctx.currentTime;
    const chimePool = PRESETS[this.preset].chimeFreqs;
    const freq = chimePool[Math.floor(Math.random() * chimePool.length)];
    const duration = 8.5 + Math.random() * 3.0;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.14;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.065, now + 1.8);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime((Math.random() * 2 - 1) * 0.75, now);

    osc.connect(env);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(env);
    env.connect(panner);
    panner.connect(this.reverbNode);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.1);
    harmonic.stop(now + duration + 0.1);
  }

  private getTargetCutoff(): number {
    const base = PRESETS[this.preset].padCutoffBase;
    return base - this.focusDepth * (base * 0.45);
  }

  setPreset(presetId: AmbientPresetId): void {
    this.preset = presetId;

    // If a custom track was playing, fade back to generative procedural bus
    if (this.customTrackName) {
      this.customTrackName = null;
      if (this.customAudioEl) {
        this.customAudioEl.pause();
      }
      if (this.ctx && this.procBusGain && this.customBusGain) {
        const now = this.ctx.currentTime;
        this.customBusGain.gain.setTargetAtTime(0.0001, now, 0.25);
        this.procBusGain.gain.setTargetAtTime(1.0, now, 0.45);
      }
      if (this.playing) {
        this.scheduleNextChime();
      }
    }

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const spec = PRESETS[presetId];

    this.subOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(spec.subFreqs[i], now, 1.1);
    });
    this.padOscPairs.forEach((pair, i) => {
      const target = spec.padFreqs[i];
      pair.oscA.frequency.setTargetAtTime(target, now, 1.3);
      pair.oscB.frequency.setTargetAtTime(target, now, 1.3);
    });
    if (this.windBandpass) {
      this.windBandpass.frequency.setTargetAtTime(spec.windCenterHz, now, 1.2);
    }
    if (this.padBusFilter) {
      this.padBusFilter.frequency.setTargetAtTime(this.getTargetCutoff(), now, 1.0);
    }
  }

  async loadCustomFile(file: File): Promise<string> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }

    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customSourceNode?.disconnect();
      this.customAudioEl.src = '';
    }

    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    this.customTrackName = file.name;

    const audioEl = new Audio(url);
    audioEl.loop = true;
    audioEl.crossOrigin = 'anonymous';
    this.customAudioEl = audioEl;

    const source = ctx.createMediaElementSource(audioEl);
    this.customSourceNode = source;
    if (this.customBusGain) {
      source.connect(this.customBusGain);
    }

    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }

    const now = ctx.currentTime;
    if (this.procBusGain && this.customBusGain) {
      this.procBusGain.gain.setTargetAtTime(0.0001, now, 0.35);
      this.customBusGain.gain.setTargetAtTime(1.0, now, 0.45);
    }

    this.playing = true;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 1.2);
    }

    await audioEl.play();
    return file.name;
  }

  async start(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.playing = true;
    const now = ctx.currentTime;

    if (this.customTrackName && this.customAudioEl) {
      await this.customAudioEl.play();
    } else {
      window.setTimeout(() => {
        if (this.playing && !this.customTrackName && this.ctx && this.ctx.state === 'running') {
          this.triggerCelestialChime(this.ctx);
        }
      }, 900);
      this.scheduleNextChime();
    }

    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 2.2);
    }
  }

  pause(): void {
    this.playing = false;
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
  }

  async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    await this.start();
    return true;
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    if (!this.playing || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume), now, 0.12);
  }

  getVolume(): number {
    return this.volume;
  }

  getPreset(): AmbientPresetId {
    return this.preset;
  }

  getCustomTrackName(): string | null {
    return this.customTrackName;
  }

  setFocusDepth(normalizedDepth: number): void {
    this.focusDepth = Math.min(1, Math.max(0, normalizedDepth));
    if (!this.ctx || !this.padBusFilter) return;
    this.padBusFilter.frequency.setTargetAtTime(
      this.getTargetCutoff(),
      this.ctx.currentTime,
      0.8,
    );
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getState(): CosmicAmbientState {
    return {
      initialized: this.ctx !== null,
      playing: this.playing,
      running: this.ctx?.state === 'running' && this.playing,
      volume: this.volume,
      preset: this.preset,
      customTrackName: this.customTrackName,
    };
  }

  dispose(): void {
    this.pause();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    for (const node of this.nodesToStop) {
      try {
        node.stop();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.nodesToStop.length = 0;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

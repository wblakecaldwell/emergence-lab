// Procedural Web Audio soundscape: twilight breeze + density-driven wing whoosh (zero external assets)
export class MurmurationAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.whooshFilter = null;
    this.whooshGain = null;
    this.breezeGain = null;
  }

  _init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Generate soft pink noise (Paul Kellet's filter)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Layer 1: Gentle low twilight breeze
    const breezeSrc = this.ctx.createBufferSource();
    breezeSrc.buffer = buffer;
    breezeSrc.loop = true;

    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 260;

    this.breezeGain = this.ctx.createGain();
    this.breezeGain.gain.value = 0.24;

    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(this.breezeGain);
    this.breezeGain.connect(this.masterGain);
    breezeSrc.start();

    // Layer 2: Dynamic band-pass "wing whoosh" modulated by foreground density & swipe energy
    const whooshSrc = this.ctx.createBufferSource();
    whooshSrc.buffer = buffer;
    whooshSrc.loop = true;

    this.whooshFilter = this.ctx.createBiquadFilter();
    this.whooshFilter.type = 'bandpass';
    this.whooshFilter.frequency.value = 460;
    this.whooshFilter.Q.value = 1.6;

    this.whooshGain = this.ctx.createGain();
    this.whooshGain.gain.value = 0.02;

    whooshSrc.connect(this.whooshFilter);
    this.whooshFilter.connect(this.whooshGain);
    this.whooshGain.connect(this.masterGain);
    whooshSrc.start();

    return true;
  }

  toggle() {
    if (!this.ctx && !this._init()) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.85 : 0.0001, now, 0.22);
    return this.enabled;
  }

  update(nearDensity, swipeEnergy, windBias) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const energy = Math.min(1, nearDensity * 1.15 + swipeEnergy * 0.85);
    const targetFreq = 320 + energy * 680;
    const targetGain = 0.04 + energy * 0.42;
    const targetBreeze = 0.16 + windBias * 0.55;

    this.whooshFilter.frequency.setTargetAtTime(targetFreq, now, 0.18);
    this.whooshGain.gain.setTargetAtTime(targetGain, now, 0.16);
    this.breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.4);
  }
}

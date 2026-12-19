// audio.js — every sound is WebAudio synth: engine hum follows throttle, wind, chimes, warnings.
export class MailAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch tracks throttle + rpm.
    this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = this.ctx.createOscillator(); this.engineOsc2.type = 'square';
    this.engineFilter = this.ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 420;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter); this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); this.engineOsc2.start();
    // Wind: looped filtered noise, gain tracks airspeed.
    const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.windSrc = this.ctx.createBufferSource(); this.windSrc.buffer = buf; this.windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 700; this.windFilter.Q.value = 0.6;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(this.master);
    this.windSrc.start();
  }
  update(throttle, speedKt, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, on = flying && !this.muted;
    const rpm = 52 + throttle * 88 + speedKt * 0.12;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 2, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(on ? 0.05 + throttle * 0.075 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.14, speedKt / 900) : 0, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(420 + speedKt * 7, t, 0.2);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noiseBurst(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  }
  ringChime() { this.tone(880, 0.35, 'sine', 0.18); this.tone(1318, 0.45, 'sine', 0.16, null, 0.09); this.tone(1760, 0.5, 'triangle', 0.12, null, 0.18); }
  beaconLit() { this.tone(523, 0.4, 'triangle', 0.18); this.tone(784, 0.55, 'triangle', 0.18, null, 0.14); }
  cargoDrop() { this.tone(700, 0.7, 'sine', 0.12, 180); }
  cargoHit() { this.tone(1046, 0.3, 'sine', 0.16); this.tone(1568, 0.4, 'sine', 0.14, null, 0.1); }
  warning() { this.tone(1180, 0.14, 'square', 0.07); }
  thud(hard) { this.noiseBurst(hard ? 0.5 : 0.25, hard ? 0.5 : 0.28, 220); this.tone(64, 0.4, 'sine', 0.3, 38); }
  crash() { this.noiseBurst(0.9, 0.6, 500); this.tone(90, 0.9, 'sawtooth', 0.22, 30); }
  splash() { this.noiseBurst(0.7, 0.4, 900); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.18, null, i * 0.15)); }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
}

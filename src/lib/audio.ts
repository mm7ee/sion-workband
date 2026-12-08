import { useApp } from '@/store/useApp';

let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (useApp.getState().muted) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18): void {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(c.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export const sfx = {
  /** two-tone "granted" chime */
  chime(): void {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    tone(c, 880, t, 0.22, 'sine', 0.16);
    tone(c, 1318.5, t + 0.11, 0.38, 'sine', 0.14);
    tone(c, 2637, t + 0.11, 0.25, 'sine', 0.03);
  },
  /** low denial buzz */
  buzz(): void {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    f.type = 'lowpass';
    f.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    g.gain.setValueAtTime(0.16, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.26);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    o.connect(f).connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.55);
  },
  warn(): void {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    tone(c, 880, t, 0.2, 'sine', 0.14);
    tone(c, 1318.5, t + 0.11, 0.3, 'sine', 0.12);
    tone(c, 740, t + 0.38, 0.22, 'triangle', 0.1);
  },
  /** sync whoosh: filtered noise sweep */
  whoosh(): void {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const len = 0.9;
    const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + len * 0.8);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  },
  click(): void {
    const c = ac();
    if (!c) return;
    tone(c, 1800, c.currentTime, 0.05, 'square', 0.03);
  },
  snap(): void {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    tone(c, 220, t, 0.25, 'square', 0.06);
    tone(c, 92, t + 0.04, 0.4, 'sawtooth', 0.08);
  },
};

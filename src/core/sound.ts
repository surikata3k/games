import { isSoundOn } from './settings';

/** Sound effects synthesised with the Web Audio API: no audio files needed. */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!isSoundOn()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, duration: number, type: OscillatorType = 'sine', gain = 0.15): void {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const vol = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  vol.gain.setValueAtTime(0.0001, t0);
  vol.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  vol.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(vol).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sfx = {
  flip(): void {
    tone(520, 0, 0.08, 'triangle', 0.1);
  },
  match(): void {
    tone(660, 0, 0.12);
    tone(880, 0.1, 0.18);
  },
  miss(): void {
    tone(220, 0, 0.15, 'square', 0.05);
    tone(180, 0.12, 0.2, 'square', 0.05);
  },
  lose(): void {
    [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.28, 'triangle', 0.12));
  },
  win(): void {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.14));
  },
};

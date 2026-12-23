// Sound and touch shared by every game. All sounds are synthesised, so there are no audio files.
import { settings } from './store.ts';
let ac: AudioContext | undefined, out: GainNode, noiseBuf: AudioBuffer;
function ctx() {
  if (!settings.sound) return null;
  if (!ac) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    out = ac.createGain(); out.gain.value = .55;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp).connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
export function tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
// A breath of filtered noise: cloth, paper, a card sliding.
export function brush(freq: number, dur: number, vol: number, delay = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + delay, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  n.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .5, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + dur + .02);
}
// The live audio graph, for games that make their own noises.
export const audio = () => { const a = ctx(); return a && { ac: a, out, noise: noiseBuf }; };
// A soft burst of filtered noise that slides from one pitch to another: leaves, soil, a whoosh.
export function hiss(f0: number, f1: number, dur: number, vol: number, delay = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + delay, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  n.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = .9;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + dur + .02);
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
export const unlockAudio = () => { ctx(); };
export const buzz = (p: number | number[]) => { if (settings.buzz) try { navigator.vibrate?.(p); } catch { /* not supported */ } };
export const sfx = {
  pop(size = .5) { const f = 900 - size * 520 + rnd(-60, 60); tone(f, f * 2.3, .07, .5); tone(f * 3, f * 1.4, .025, .12, 'triangle'); },
  clink() { const f = rnd(2050, 2250); tone(f, f, .22, .09); tone(f * 1.51, f * 1.51, .14, .05); tone(f * 2.76, f * 2.76, .07, .03); },
  set() { tone(320, 210, .07, .22); tone(1700, 1700, .08, .04); },
  nope() { tone(190, 150, .11, .22, 'triangle'); },
  cork() { tone(260, 620, .06, .5); tone(140, 90, .1, .3); },
  squeak() { tone(700, 1500, .11, .16, 'triangle'); tone(1400, 800, .14, .13, 'triangle', .12); },
  touch() { const f = rnd(300, 360); tone(f, f * 1.5, .05, .2); },
  tick() { tone(1250, 900, .03, .1, 'triangle'); },
  thud(size = 1) { tone(150 - size * 40, 48, .12 + size * .12, .35 + size * .2); tone(90, 50, .06, .15, 'triangle'); },
  seal(step = 0) { [0, 2, 4].forEach((k, i) => { const f = PENTA[(step + k) % PENTA.length]; tone(f, f, .7, .16, 'sine', i * .07); tone(f * 2, f * 2, .35, .05, 'sine', i * .07); }); },
  win() { [0, 2, 3, 5, 7].forEach((k, i) => { tone(PENTA[k], PENTA[k], 1.1, .17, 'sine', i * .1); tone(PENTA[k] / 2, PENTA[k] / 2, 1.3, .08, 'triangle', i * .1); }); },
  // A running pour. fill() takes 0..1 and raises the pitch the way a filling bottle does.
  pour() {
    const a = ctx(); if (!a) return { fill(_v: number) {}, stop() {} };
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.Q.value = 3.2; f.frequency.value = 500;
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.linearRampToValueAtTime(.2, a.currentTime + .06);
    n.connect(f).connect(g).connect(out); n.start(0, Math.random());
    let next = 0;
    return {
      fill(v: number) {
        const t = a.currentTime;
        f.frequency.setTargetAtTime(420 + v * 1000, t, .04);
        if (t > next) { const b = 330 + v * 620 + rnd(-70, 110); tone(b, b * 1.7, .055, .17); next = t + rnd(.035, .085); }
      },
      stop() { const t = a.currentTime; g.gain.setTargetAtTime(0.0001, t, .035); n.stop(t + .25); },
    };
  },
};
// A rustle at one steady pitch: leaves, moss, bark.
export function rustle(freq: number, dur = .09, vol = .12) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  n.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + dur + .02);
}

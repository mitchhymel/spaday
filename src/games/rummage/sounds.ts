// What each thing sounds like when it is touched.
import { audio, tone } from '../../core/feel.ts';
export type Feel = 'wood' | 'leaf' | 'cloth' | 'soft' | 'clink' | 'glass' | 'metal' | 'water' | 'stone' | 'paper' | 'sand' | 'wicker' | 'hollow' | 'bell' | 'chime' | 'squeak' | 'purr' | 'croak' | 'chirp';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
function hush(freq: number, dur: number, vol: number, delay = 0, q = .8) {
  const s = audio(); if (!s) return;
  const t = s.ac.currentTime + delay, n = s.ac.createBufferSource(), f = s.ac.createBiquadFilter(), g = s.ac.createGain();
  n.buffer = s.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .6, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f).connect(g).connect(s.out); n.start(t, Math.random()); n.stop(t + dur + .02);
}
const PLAY: Record<Feel, () => void> = {
  wood() { const f = rnd(210, 270); tone(f, f * .8, .08, .4, 'triangle'); hush(1300, .03, .3); },
  leaf() { for (let i = 0; i < 4; i++) hush(rnd(3200, 5600), rnd(.05, .11), .22, i * .045); },
  cloth() { hush(1500, .18, .35); hush(900, .16, .22, .1); },
  soft() { tone(130, 78, .13, .45); hush(500, .1, .3); },
  clink() { const f = rnd(1500, 1800); tone(f, f, .25, .1); tone(f * 1.52, f * 1.52, .15, .05); },
  glass() { const f = rnd(2000, 2300); tone(f, f, .5, .09); tone(f * 1.5, f * 1.5, .3, .04); },
  metal() { const f = rnd(300, 350); tone(f, f, .5, .16, 'triangle'); tone(f * 2.76, f * 2.76, .35, .08); tone(f * 5.4, f * 5.4, .16, .03); },
  water() { for (let i = 0; i < 4; i++) { const f = rnd(380, 820); tone(f, f * 1.8, .07, .22, 'sine', i * rnd(.05, .08)); } hush(900, .22, .16); },
  stone() { tone(170, 130, .06, .4, 'triangle'); hush(2300, .05, .3); },
  paper() { hush(2600, .08, .35, 0, 1.6); hush(3400, .07, .2, .07, 1.6); tone(330, 260, .06, .12); },
  sand() { hush(3000, .28, .3, 0, .5); },
  wicker() { for (let i = 0; i < 3; i++) hush(rnd(1700, 2400), .03, .4, i * .04, 3); },
  hollow() { const f = rnd(250, 310); tone(f, f * .72, .14, .45); },
  bell() { for (const d of [0, .12]) { tone(2350, 2350, .5, .1, 'sine', d); tone(3520, 3520, .3, .05, 'sine', d); } },
  chime() { tone(392, 392, 1.1, .2); tone(784, 784, .7, .07); tone(330, 330, 1.2, .18, 'sine', .32); },
  squeak() { tone(620, 980, .1, .17, 'triangle'); tone(820, 640, .13, .14, 'triangle', .11); },
  purr() { tone(520, 760, .13, .13, 'triangle'); tone(760, 470, .26, .13, 'triangle', .12); },
  croak() { for (let i = 0; i < 5; i++) tone(180, 130, .03, .26, 'square', i * .035); },
  chirp() { tone(1500, 1050, .12, .13, 'triangle'); tone(1650, 1100, .16, .13, 'triangle', .16); },
};
export const touch = (f: Feel) => PLAY[f]();
export const lift = (step: number) => { const n = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5][step % 8]; tone(n, n, .6, .2); tone(n * 2, n * 2, .4, .08, 'sine', .05); tone(300, 700, .06, .35); };
export const drop = () => { tone(720, 1250, .07, .28); };
export const creak = (open: boolean) => { const a = open ? 190 : 260, b = open ? 290 : 170; tone(a, b, .13, .16, 'triangle'); hush(1100, .06, .3, open ? 0 : .12); if (!open) tone(150, 110, .07, .35, 'triangle', .13); };

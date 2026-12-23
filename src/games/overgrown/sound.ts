// The garden's own sounds, built from the shared synth.
import { hiss, tone } from '../../core/feel.ts';
const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
const note = (n: number) => NOTES[Math.min(NOTES.length - 1, n)];
export const snd = {
  pluck() { tone(520, 640, .06, .16); },
  slide() { hiss(900, 1700, .09, .12); },
  back() { tone(300, 220, .1, .16, 'triangle'); },
  // a wooden marimba that climbs as one match sets off the next
  match(chain: number, size: number) { const f = note(chain + Math.max(0, size - 3)); tone(f, f, .42, .26); tone(f * 4, f * 4, .07, .06); tone(f / 2, f / 2, .3, .1, 'triangle'); hiss(1400, 700, .07, .12); },
  land() { tone(170, 105, .06, .13); },
  grow(p: number) { [0, 2, 4].slice(0, 1 + Math.min(2, p)).forEach((k, i) => tone(note(k + p), note(k + p) * 1.02, .3, .13, 'sine', .06 + i * .05)); },
  boom(r: number) { tone(190 - r * 14, 42, .22 + r * .06, .4 + r * .06); hiss(1100, 160, .2 + r * .07, .22 + r * .05); },
  beam(n: number) { const f = 620 * 1.045 ** n; tone(f, f * 1.5, .1, .1); },
  weed() { hiss(2600, 1500, .12, .2); }, crate() { tone(240, 120, .08, .3, 'triangle'); hiss(900, 400, .09, .24); }, vine() { tone(1500, 900, .05, .1, 'triangle'); hiss(3200, 2200, .06, .16); },
  found() { [2, 4, 5, 7].forEach((k, i) => tone(note(k), note(k), .4, .15, 'sine', i * .07)); },
  chip() { tone(1046, 1318, .1, .1); }, water() { [0, 1, 2, 3].forEach(i => tone(420 + i * 130, 700 + i * 150, .07, .16, 'sine', i * .055)); },
  dig() { hiss(700, 300, .14, .34); tone(150, 80, .1, .25); }, mix() { for (let i = 0; i < 5; i++) hiss(900 + i * 240, 1500, .07, .14, i * .06); },
  build() { tone(150, 60, .2, .5); hiss(800, 250, .2, .28); [0, 2, 4, 5].forEach((k, i) => tone(note(k), note(k), .5, .13, 'sine', .12 + i * .07)); },
  plant() { tone(240, 420, .08, .3); hiss(1800, 2600, .1, .12, .05); tone(880, 880, .25, .09, 'sine', .08); },
};

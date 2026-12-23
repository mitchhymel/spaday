import { brush, buzz, tone } from '../../core/feel.ts';
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
export const say = {
  lift() { brush(2600, .07, .16); tone(520, 640, .05, .06, 'triangle'); buzz(8); },
  flip() { brush(3400, .09, .3); tone(240, 170, .06, .12, 'sine', .05); buzz(8); },
  lay() { brush(1100, .09, .3); tone(170, 95, .08, .3); buzz(12); },
  // Each word pulls the thread a little tighter and a little higher.
  stitch(i: number) { const f = SCALE[Math.min(i, SCALE.length - 1)]; brush(1800, .06, .16); tone(150, 95, .07, .25); tone(f, f, .5, .2, 'triangle'); tone(f * 2, f * 2, .28, .05); buzz(14); },
  deal(i: number) { brush(2200 + i * 40, .05, .1); },
};

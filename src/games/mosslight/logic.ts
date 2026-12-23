// Mosslight's words, letter shapes and the maths of the puzzles. No drawing or browser code, so it can be tested on its own.
export type Pt = [number, number];
export type Stroke = Pt[];

// Each letter is a few pen strokes in a 1 x 1 box. Every puzzle hides, cuts or bends these same strokes.
export const GLYPHS: Record<string, Stroke[]> = {
  A: [[[0, 1], [.5, 0], [1, 1]], [[.2, .64], [.8, .64]]],
  C: [[[1, .16], [.72, 0], [.28, 0], [0, .26], [0, .74], [.28, 1], [.72, 1], [1, .84]]],
  D: [[[0, 0], [0, 1], [.58, 1], [1, .7], [1, .3], [.58, 0], [0, 0]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .5], [.8, .5]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, .48], [.8, .48]]],
  G: [[[1, .16], [.72, 0], [.28, 0], [0, .26], [0, .74], [.28, 1], [.72, 1], [1, .84], [1, .55], [.6, .55]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]],
  I: [[[.5, 0], [.5, 1]]],
  K: [[[0, 0], [0, 1]], [[1, 0], [0, .55]], [[.32, .4], [1, 1]]],
  L: [[[0, 0], [0, 1], [.95, 1]]],
  M: [[[0, 1], [.06, 0], [.5, .62], [.94, 0], [1, 1]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  O: [[[.3, 0], [.7, 0], [1, .27], [1, .73], [.7, 1], [.3, 1], [0, .73], [0, .27], [.3, 0]]],
  R: [[[0, 1], [0, 0], [.7, 0], [1, .14], [1, .4], [.7, .54], [0, .54]], [[.48, .54], [1, 1]]],
  S: [[[1, .13], [.72, 0], [.26, 0], [0, .15], [0, .35], [.24, .48], [.76, .52], [1, .66], [1, .86], [.74, 1], [.26, 1], [0, .87]]],
  U: [[[0, 0], [0, .72], [.3, 1], [.7, 1], [1, .72], [1, 0]]],
  W: [[[0, 0], [.24, 1], [.5, .36], [.76, 1], [1, 0]]],
  X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
};

export type ToyName = 'leaves' | 'lantern' | 'holes' | 'puffs' | 'logs' | 'pond' | 'rain' | 'wings' | 'rings' | 'fireflies' | 'moon' | 'stack';
export interface Level { toy: ToyName; word: string; keys: string; tip?: string; hint: string; memory: string; night?: number }
export const LEVELS: Level[] = [
  { toy: 'leaves', word: 'OAK', keys: 'ROTAEKLN', tip: 'Brush the leaves away, then spell what you find on the stones.', hint: 'Sweep a finger across the stump to clear the leaves.', memory: 'You carved this the summer you learned to write.' },
  { toy: 'lantern', word: 'OWL', keys: 'LEHOTWNA', night: .74, tip: 'Something is scratched into this trunk.', hint: 'Carry the lantern slowly over the bark.', memory: 'It used to call you in for supper.' },
  { toy: 'holes', word: 'FERN', keys: 'NAFSREOT', hint: 'Slide the big leaf until it covers the fossil of a leaf in the rock. Read through the holes.', memory: 'You pressed one inside every book you owned.' },
  { toy: 'puffs', word: 'FOX', keys: 'XEDOANFR', hint: 'Pop every puffball you can. The ones that won’t pop are the letters.', memory: 'It stole your sandwich, and you never told anyone.' },
  { toy: 'logs', word: 'HARE', keys: 'ERLHSTAN', hint: 'Slide the logs sideways until the carved lines meet.', memory: 'Faster than you, every single time.' },
  { toy: 'pond', word: 'ECHO', keys: 'HODCNELA', hint: 'Drag the water down slowly. At the right height, the reflection finishes the letters.', memory: 'You shouted your name here, and the pond kept it.' },
  { toy: 'rain', word: 'FROG', keys: 'GSOLFARE', hint: 'Take the cloud over the whole rock. Rain fills the grooves.', memory: 'It lived in your boot for a day.' },
  { toy: 'wings', word: 'DUSK', keys: 'SKANDRUO', night: .3, hint: 'Fold the moth’s left wing over onto its right one.', memory: 'The hour nobody could find you, because you were up a tree.' },
  { toy: 'rings', word: 'ELM', keys: 'MAELNOWR', hint: 'Turn each ring of the log until the cuts line up. The middle doesn’t move.', memory: 'The swing is gone. The branch still remembers it.' },
  { toy: 'fireflies', word: 'WISH', keys: 'HSNIEWLA', night: .78, hint: 'Press the white flower and keep holding. The fireflies will come.', memory: 'You made the same one three years running.' },
  { toy: 'moon', word: 'WOLF', keys: 'FOELHWAR', night: .55, hint: 'Slide the moon along the sky and watch the shadows on the rock.', memory: 'It was the neighbor’s dog. You ran anyway.' },
  { toy: 'stack', word: 'DEER', keys: 'EADRNLOH', hint: 'Lay all three leaves on the bright stone, one over another.', memory: 'You both stood still, and that was the whole afternoon.' },
];

// Lay a word out inside a box. Narrow letters take less room.
export function layWord(word: string, x: number, y: number, w: number, h: number, gap = .32): Stroke[][] {
  const wide = (ch: string) => ch === 'I' ? .3 : ch === 'W' || ch === 'M' ? 1.25 : 1;
  const total = [...word].reduce((s, ch) => s + wide(ch), 0) + gap * (word.length - 1), u = w / total;
  let at = x;
  return [...word].map(ch => {
    const k = wide(ch) * u, out = GLYPHS[ch].map(s => s.map(([a, b]) => [at + a * k, y + b * h] as Pt));
    at += k + gap * u; return out;
  });
}
export const segments = (strokes: Stroke[]): [Pt, Pt][] => strokes.flatMap(s => s.slice(1).map((p, i) => [s[i], p] as [Pt, Pt]));
export function dots(strokes: Stroke[], step: number): Pt[] {
  return segments(strokes).flatMap(([a, b]) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] as Pt);
  });
}
// The puffball patch: rows of 0 (pops) and 1 (firm, part of a letter).
export const PUFFS = [
  '...........',
  '###.###.#.#',
  '#...#.#.#.#',
  '##..#.#..#.',
  '#...#.#.#.#',
  '#...###.#.#',
  '...........',
];
// Shadows: each twig hangs at its own depth, so its shadow slides at its own speed as the moon moves.
export const MOON_AT = .7;
export const DEPTHS = [1, -.7, .45, -1.05, .8, -.4, 1.15, -.85, .6];
export const shadowShift = (i: number, moon: number): Pt => { const d = DEPTHS[i % DEPTHS.length] * (MOON_AT - moon); return [d * 150, Math.abs(d) * 34 * (i % 2 ? 1 : -1)]; };

// Spelling. Letters go in order; a wrong stone costs nothing.
export const nextLetter = (word: string, placed: number) => word[placed] ?? null;
export const spent = (word: string, placed: number, ch: string) => word.includes(ch) && !word.slice(placed).includes(ch);

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

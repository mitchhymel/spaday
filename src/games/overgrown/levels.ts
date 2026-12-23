// Makes the levels. The same number always gives the same board.
import * as L from './logic.ts';
const SHAPES = [
  ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
  ['.######.', '########', '########', '########', '########', '########', '########', '.######.'],
  ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'],
  ['########', '########', '########', '########', '########', '########', '########', '########'],
  ['###..###', '########', '########', '########', '########', '########', '########', '###..###'],
  ['########', '########', '########', '###..###', '###..###', '########', '########', '########', '########'],
  ['.##..##.', '########', '########', '########', '########', '.######.', '..####..', '...##...'],
  ['##.##.##', '########', '########', '########', '########', '########', '########', '##.##.##'],
  ['...##...', '..####..', '.######.', '########', '########', '########', '########', '########', '########'],
  ['########', '########', '.######.', '.######.', '.######.', '.######.', '########', '########'],
];
export interface Spec { shape: number; kinds: number; collect: [number, number]; critters: number; crates: number; pots: number; vines: number }
const FIRST: Spec[] = [
  { shape: 0, kinds: 4, collect: [2, 20], critters: 0, crates: 0, pots: 0, vines: 0 },
  { shape: 1, kinds: 4, collect: [3, 22], critters: 0, crates: 0, pots: 0, vines: 0 },
  { shape: 2, kinds: 4, collect: [0, 0], critters: 3, crates: 0, pots: 0, vines: 0 },
  { shape: 3, kinds: 4, collect: [2, 28], critters: 0, crates: 12, pots: 0, vines: 0 },
  { shape: 9, kinds: 4, collect: [0, 0], critters: 0, crates: 0, pots: 4, vines: 0 },
  { shape: 7, kinds: 5, collect: [2, 30], critters: 2, crates: 0, pots: 0, vines: 0 },
  { shape: 6, kinds: 5, collect: [2, 30], critters: 0, crates: 0, pots: 0, vines: 10 },
];
export function spec(n: number): Spec {
  if (n <= FIRST.length) return FIRST[n - 1];
  const easy = n % 4 === 0, m = n % 5, up = Math.min(1, n / 60);
  return {
    shape: (n * 3 + 1) % SHAPES.length, kinds: easy ? 4 : 5, collect: m === 1 ? [0, 0] : [m === 2 ? 2 + (n % 2) : m === 3 ? 1 : 1 + (n % 2), Math.round((easy ? 36 : 28) + up * 16)],
    critters: m === 0 || m === 1 || m === 4 ? 3 + Math.round(up) : 0, pots: m === 2 || m === 3 ? 4 + Math.round(up) : 0,
    crates: n % 3 === 0 ? 8 + Math.round(up * 8) : 0, vines: n % 3 === 1 ? 6 + Math.round(up * 6) : 0,
  };
}
export function makeLevel(n: number): L.Board {
  const s = spec(n);
  for (let attempt = 0; ; attempt++) {
    const rows = SHAPES[s.shape], w = rows[0].length, h = rows.length;
    const b: L.Board = { w, h, kinds: s.kinds, seed: n * 7919 + attempt * 104729 + 5, nextId: 1, charge: 0, moves: 0, par: 0, trowel: L.TROWEL, critters: [], goals: [],
      cells: rows.flatMap(r => [...r].map(ch => ({ hole: ch !== '#', piece: null, weed: 0, crate: 0, vine: false }))) };
    const at = (x: number, y: number) => b.cells[y * w + x], solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !at(x, y).hole;
    // friends hide under weeds, with some empty patches to search as well
    for (let c = 0, tries = 0; c < s.critters && tries < 300; tries++) {
      const [cw, ch] = c % 3 === 0 ? [2, 2] : c % 3 === 1 ? [2, 1] : [1, 1], x = L.pick(b, w - cw + 1), y = 1 + L.pick(b, h - ch); let ok = true;
      for (let j = y; j < y + ch; j++) for (let i = x; i < x + cw; i++) if (!solid(i, j) || at(i, j).weed) ok = false;
      if (!ok) continue;
      b.critters.push({ x, y, w: cw, h: ch, found: false }); c++;
      for (let j = y - 1; j <= y + ch; j++) for (let i = x - 1; i <= x + cw; i++) if (solid(i, j)) { const inside = i >= x && i < x + cw && j >= y && j < y + ch; if (inside) at(i, j).weed = n > 10 && L.random(b) < .45 ? 2 : 1; else if (!at(i, j).weed && L.random(b) < .8) at(i, j).weed = 1; }
    }
    // crates sit in mirrored pairs in the lower half
    for (let c = 0, tries = 0; c < s.crates && tries < 300; tries++) { const x = L.pick(b, w), y = (h >> 1) + L.pick(b, h - (h >> 1)), m = w - 1 - x; if (!solid(x, y) || at(x, y).crate || at(x, y).weed || at(m, y).weed) continue; const v = n > 8 && L.random(b) < .35 ? 2 : 1; at(x, y).crate = at(m, y).crate = v; c += 2; }
    for (let c = 0, tries = 0; c < s.vines && tries < 300; tries++) { const x = L.pick(b, w), y = 1 + L.pick(b, h - 1); if (!solid(x, y) || at(x, y).vine || at(x, y).crate) continue; at(x, y).vine = true; c++; }
    b.cells.forEach((c, i) => {
      if (c.hole || c.crate) return;
      do c.piece = { id: b.nextId, k: L.pick(b, s.kinds), p: 0 }; while (match(b, i)); b.nextId++;
    });
    for (let c = 0; c < s.pots; c++) { const x = Math.round((c + .5) * w / s.pots - .5); let y = 0; while (at(x, y).hole) y++; const q = at(x, y); if (q.piece) { q.piece.k = L.POT; q.vine = false; } }
    const pots = b.cells.filter(c => c.piece?.k === L.POT).length;
    const kinds = [...Array(s.kinds).keys()]; for (let k = kinds.length - 1; k > 0; k--) { const j = L.pick(b, k + 1); [kinds[k], kinds[j]] = [kinds[j], kinds[k]]; }
    for (let k = 0; k < s.collect[0]; k++) b.goals.push({ type: 'kind', k: kinds[k], left: s.collect[1] });
    if (b.critters.length) b.goals.push({ type: 'critter', k: 0, left: b.critters.length });
    if (pots) b.goals.push({ type: 'pot', k: 0, left: pots });
    if (!L.groups(b).length && L.moves(b).length) { b.par = par(b); return b; }
  }
}
const match = (b: L.Board, i: number) => {
  const k = b.cells[i].piece!.k, x = i % b.w, y = Math.floor(i / b.w), same = (q: number) => b.cells[q].piece?.k === k;
  return (x > 1 && same(i - 1) && same(i - 2)) || (y > 1 && same(i - b.w) && same(i - 2 * b.w));
};
// A sensible player tries the level three times. A bit more than its middle result earns fireworks.
export function playOut(start: L.Board, seed: number, cap = 200) {
  const b = L.copy(start); b.seed = seed;
  while (!L.isWon(b) && b.moves < cap) { const m = L.moves(b); if (!m.length) break; L.act(b, m[0]); }
  return b;
}
const par = (b: L.Board) => Math.ceil([1, 2, 3].map(k => playOut(b, b.seed + k * 977, 90).moves).sort((p, q) => p - q)[1] * 1.3) + 3;

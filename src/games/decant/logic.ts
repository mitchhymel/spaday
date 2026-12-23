// Rules, level maker and solver. No drawing or browser code, so it can be tested on its own.
//
// A board is { bottles, hid, lock }:
//   bottles[i]  colour numbers from the bottom up, at most CAP of them
//   hid[i]      how many layers, from the bottom, are still misted over
//   lock[i]     finished bottles needed before bottle i opens (0 = open)
export interface Board { bottles: number[][]; hid: number[]; lock: number[] }
export interface Move { a: number; b: number; n: number; score: number }
export const CAP = 4;
export const isDone = (b: number[]) => b.length === CAP && b.every(c => c === b[0]);
export const doneCount = (s: Board) => s.bottles.reduce((n, b) => n + (isDone(b) ? 1 : 0), 0);
export const isLocked = (s: Board, i: number) => s.lock[i] > doneCount(s);
export const isWon = (s: Board) => s.bottles.every(b => !b.length || isDone(b));
export function run(b: number[]) { let n = 0; while (n < b.length && b[b.length - 1 - n] === b[b.length - 1]) n++; return n; }

// How many layers would move from a to b (0 = not allowed).
export function pourable(s: Board, a: number, b: number) {
  const A = s.bottles[a], B = s.bottles[b];
  if (a === b || !A.length || B.length === CAP || isDone(A) || isLocked(s, a) || isLocked(s, b)) return 0;
  if (B.length && B[B.length - 1] !== A[A.length - 1]) return 0;
  return Math.min(run(A), CAP - B.length);
}
export function pour(s: Board, a: number, b: number, n: number) {
  for (let i = 0; i < n; i++) s.bottles[b].push(s.bottles[a].pop()!);
  reveal(s, a);
}
// The top run of a bottle is always visible.
export function reveal(s: Board, i: number) { const b = s.bottles[i]; s.hid[i] = Math.min(s.hid[i], b.length ? b.length - run(b) : 0); }
export const copy = (s: Board): Board => ({ bottles: s.bottles.map(b => b.slice()), hid: s.hid.slice(), lock: s.lock.slice() });

export function moves(s: Board) {
  const out: Move[] = [], N = s.bottles.length;
  for (let a = 0; a < N; a++) {
    const A = s.bottles[a]; if (!A.length) continue;
    const r = run(A); let emptyTried = false;
    for (let b = 0; b < N; b++) {
      const n = pourable(s, a, b); if (!n) continue;
      const B = s.bottles[b];
      if (!B.length) { if (emptyTried || r === A.length) continue; emptyTried = true; }
      const score = B.length ? (B.length + n === CAP && run(B) === B.length ? 9 : 5) + (n === r ? 2 : -4) + (r === A.length ? 1 : 0) : r - 3;
      out.push({ a, b, n, score });
    }
  }
  return out.sort((x, y) => y.score - x.score);
}
const key = (s: Board) => { const d = doneCount(s); return s.bottles.map((b, i) => (s.lock[i] > d ? '#' : '') + b.join('.')).sort().join('|'); };

// Depth-first search. Returns { path }, { dead: true } when no solution exists, or { gaveUp: true }.
export function solve(start: Board, limit = 40000): { path?: Move[]; dead?: boolean; gaveUp?: boolean } {
  const seen = new Set([key(start)]), s = copy(start);
  const stack: { mv: Move[]; i: number; by: Move | null }[] = [{ mv: moves(s), i: 0, by: null }];
  if (isWon(s)) return { path: [] };
  while (stack.length) {
    const top = stack[stack.length - 1];
    if (top.i >= top.mv.length) {
      stack.pop();
      if (top.by) for (let i = 0; i < top.by.n; i++) s.bottles[top.by.a].push(s.bottles[top.by.b].pop()!);
      continue;
    }
    const m = top.mv[top.i++];
    for (let i = 0; i < m.n; i++) s.bottles[m.b].push(s.bottles[m.a].pop()!);
    const k = key(s);
    if (isWon(s)) return { path: [...stack.slice(1).map(f => f.by!), m] };
    if (seen.has(k)) { for (let i = 0; i < m.n; i++) s.bottles[m.a].push(s.bottles[m.b].pop()!); continue; }
    if (seen.size >= limit) return { gaveUp: true };
    seen.add(k); stack.push({ mv: moves(s), i: 0, by: m });
  }
  return { dead: true };
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const STEPS = [[1, 2], [2, 3], [3, 4], [5, 5], [8, 6], [13, 7], [21, 8], [31, 9], [46, 10], [61, 11], [81, 12]];
export function spec(n: number) {
  let colours = 2; for (const [from, c] of STEPS) if (n >= from) colours = c;
  if (n > 10 && n % 5 === 1) colours -= 2;                 // every fifth level is a breather
  return { colours, spare: n === 1 ? 1 : 2, mist: n >= 9 && n % 4 === 1, lock: n >= 15 && n % 6 === 3 };
}
// The same number always gives the same board, and a board is only used once the solver has finished it.
export function makeLevel(n: number): Board {
  const sp = spec(n);
  for (let attempt = 0; ; attempt++) {
    const r = rng(n * 7919 + attempt * 104729 + 17), pick = (k: number) => Math.floor(r() * k);
    const shuffle = (a: number[]) => { for (let i = a.length - 1; i > 0; i--) { const j = pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const palette = shuffle([...Array(12).keys()]).slice(0, sp.colours);
    const pool = shuffle(palette.flatMap(c => Array(CAP).fill(c)));
    const bottles: number[][] = palette.map((_, i) => pool.slice(i * CAP, i * CAP + CAP));
    if (bottles.some(isDone)) continue;
    for (let i = 0; i < sp.spare; i++) bottles.push([]);
    const s: Board = { bottles, hid: bottles.map(b => sp.mist ? b.length : 0), lock: bottles.map(() => 0) };
    if (sp.lock) s.lock[pick(sp.colours)] = 1;
    bottles.forEach((_, i) => reveal(s, i));
    if (solve(s, 15000).path) return s;
  }
}

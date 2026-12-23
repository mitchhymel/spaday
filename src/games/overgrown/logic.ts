// The match-3 rules. No drawing or browser code, so it can be tested on its own.
//
// A turn changes the board straight away and returns the steps it took, which the board view then plays back.
export const POT = -2, BLANK = -1;
export type Power = 0 | 1 | 2 | 3 | 4 | 5;           // 0 plain, 1-4 blasts of growing size, 5 rainbow
export const RAINBOW = 5, FULL = 9, TROWEL = 6;      // charge for a rainbow, moves to sharpen the trowel
export interface Piece { id: number; k: number; p: Power }
export interface Cell { hole: boolean; piece: Piece | null; weed: number; crate: number; vine: boolean }
export interface Critter { x: number; y: number; w: number; h: number; found: boolean }
export interface Goal { type: 'kind' | 'critter' | 'pot'; k: number; left: number }
export interface Board {
  w: number; h: number; cells: Cell[]; critters: Critter[]; goals: Goal[]; kinds: number;
  seed: number; nextId: number; charge: number; moves: number; par: number; trowel: number;
}
export interface Way { t: number; x: number; y: number }
export interface Clear {
  type: 'clear'; pops: { i: number; piece: Piece; at: number; goal: number }[]; made: { i: number; piece: Piece; from: number[] }[];
  weeds: { i: number; left: number; at: number }[]; crates: { i: number; left: number; at: number }[]; vines: { i: number; at: number }[];
  blasts: { i: number; r: number; at: number }[]; beams: { from: number; to: number[] }[]; found: number[]; charge: number;
}
export type Step = Clear
  | { type: 'fall'; ways: { piece: Piece; path: Way[]; fresh: boolean }[]; ticks: number }
  | { type: 'exit'; out: { i: number; piece: Piece; goal: number }[] }
  | { type: 'gift'; i: number; piece: Piece; was: Piece }
  | { type: 'shuffle' };

export function random(b: { seed: number }) {
  let t = (b.seed = (b.seed + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = (b: { seed: number }, n: number) => Math.floor(random(b) * n);
export const isWon = (b: Board) => b.goals.every(g => g.left <= 0);
export const copy = (b: Board): Board => structuredClone(b);
export const near = (b: Board, i: number, j: number) => { const w = b.w; return Math.abs(i % w - j % w) + Math.abs(Math.floor(i / w) - Math.floor(j / w)) === 1; };
const open = (c: Cell) => !c.hole && !c.crate;
export const loose = (c: Cell | undefined) => !!c && open(c) && !!c.piece && !c.vine;
const plain = (c: Cell) => open(c) && !!c.piece && c.piece.k >= 0;
const fresh = (b: Board): Piece => ({ id: b.nextId++, k: pick(b, b.kinds), p: 0 });

// Runs of three or more, joined where runs of the same kind cross.
export function groups(b: Board): number[][] {
  const own = new Map<number, number[]>(), kind = (i: number) => plain(b.cells[i]) ? b.cells[i].piece!.k : BLANK;
  const join = (run: number[]) => {
    let g = run;
    for (const i of run) { const o = own.get(i); if (o && o !== g) g = [...new Set([...o, ...g])]; }
    const all = new Set(g); for (const i of g) for (const j of own.get(i) ?? []) all.add(j);
    g = [...all]; for (const i of g) own.set(i, g);
  };
  const scan = (n: number, m: number, at: (a: number, c: number) => number) => {
    for (let a = 0; a < n; a++) for (let c = 0; c < m;) {
      const k = kind(at(a, c)); let e = c + 1; while (e < m && kind(at(a, e)) === k) e++;
      if (k >= 0 && e - c >= 3) join(Array.from({ length: e - c }, (_, j) => at(a, c + j)));
      c = e;
    }
  };
  scan(b.h, b.w, (y, x) => y * b.w + x); scan(b.w, b.h, (x, y) => y * b.w + x);
  return [...new Set(own.values())];
}

// Quick check for a run of three through one cell.
function lines(b: Board, i: number) {
  const k = b.cells[i].piece!.k, x = i % b.w, same = (j: number) => plain(b.cells[j]) && b.cells[j].piece!.k === k; let n = 1, m = 1;
  for (let u = x - 1; u >= 0 && same(i - x + u); u--) n++;
  for (let u = x + 1; u < b.w && same(i - x + u); u++) n++;
  for (let j = i - b.w; j >= 0 && same(j); j -= b.w) m++;
  for (let j = i + b.w; j < b.cells.length && same(j); j += b.w) m++;
  return n >= 3 || m >= 3;
}
export function reach(b: Board, i: number, r: number) {
  const cx = i % b.w, cy = Math.floor(i / b.w), out: { j: number; d: number }[] = [];
  for (let y = Math.max(0, cy - r); y <= Math.min(b.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(b.w - 1, cx + r); x++) {
    const d = Math.hypot(x - cx, y - cy); if (d <= r + .3 && !b.cells[y * b.w + x].hole) out.push({ j: y * b.w + x, d });
  }
  return out;
}

// One wave of clearing: matches, blasts and everything they set off.
class Wave {
  s: Clear = { type: 'clear', pops: [], made: [], weeds: [], crates: [], vines: [], blasts: [], beams: [], found: [], charge: 0 };
  private hit = new Set<number>(); private crated = new Set<number>(); private queue: { i: number; r: number; at: number }[] = [];
  private b: Board;
  constructor(b: Board) { this.b = b; }
  crate(i: number, at: number) {
    const c = this.b.cells[i]; if (!c || !c.crate || this.crated.has(i)) return;
    this.crated.add(i); c.crate--; this.s.crates.push({ i, left: c.crate, at });
  }
  strike(i: number, at: number) {
    const b = this.b, c = b.cells[i]; if (c.hole || this.hit.has(i)) return;
    if (c.crate || this.crated.has(i)) { this.crate(i, at); return; }
    this.hit.add(i);
    if (c.weed) { c.weed--; this.s.weeds.push({ i, left: c.weed, at }); }
    if (c.vine) { c.vine = false; this.s.vines.push({ i, at }); return; }
    const p = c.piece; if (!p || p.k === POT || p.p === RAINBOW) return;
    if (p.p) { this.blast(i, p.p, at + .09, p.p); c.piece = null; this.s.pops.push({ i, piece: p, at: at + .09, goal: -1 }); return; }
    this.take(i, at);
  }
  take(i: number, at: number) {
    const c = this.b.cells[i], p = c.piece!, goal = this.b.goals.findIndex(g => g.type === 'kind' && g.k === p.k && g.left > 0);
    if (goal >= 0) this.b.goals[goal].left--;
    c.piece = null; this.s.pops.push({ i, piece: p, at, goal });
  }
  remove(i: number, at = 0) { const c = this.b.cells[i]; this.s.pops.push({ i, piece: c.piece!, at, goal: -1 }); c.piece = null; }
  blast(i: number, r: number, at: number, charge: number) { this.queue.push({ i, r, at }); this.b.charge += charge; }
  match(g: number[], prefer: number[]) {
    const b = this.b, k = b.cells[g[0]].piece!.k;
    g.forEach(i => this.strike(i, 0));
    for (const i of g) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % b.w + dx, y = Math.floor(i / b.w) + dy; if (x >= 0 && x < b.w && y >= 0 && y < b.h) this.crate(y * b.w + x, .04); }
    if (g.length < 4) return;
    const free = g.filter(i => !b.cells[i].piece), sorted = free.sort((p, q) => p - q), spot = prefer.find(i => free.includes(i)) ?? sorted[sorted.length >> 1];
    if (spot === undefined) return;
    const piece: Piece = { id: b.nextId++, k: BLANK, p: Math.min(4, g.length - 3) as Power };
    b.cells[spot].piece = piece; this.s.made.push({ i: spot, piece, from: this.s.pops.filter(p => g.includes(p.i) && p.piece.k === k).map(p => p.i) });
  }
  rainbow(from: number, k: number, power: number) {
    const to = this.b.cells.flatMap((c, i) => plain(c) && c.piece!.k === k ? [i] : []); this.s.beams.push({ from, to });
    to.forEach((i, n) => { const at = .22 + n * .035; this.strike(i, at); if (power) this.queue.push({ i, r: Math.min(power, 2), at: at + .3 }); });
  }
  done() {
    while (this.queue.length) {
      this.queue.sort((p, q) => p.at - q.at); const q = this.queue.shift()!;
      this.s.blasts.push(q); for (const { j, d } of reach(this.b, q.i, q.r)) this.strike(j, q.at + d * .035);
    }
    const b = this.b;
    b.critters.forEach((c, n) => {
      if (c.found) return;
      for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) { const q = b.cells[y * b.w + x]; if (q.weed || q.crate) return; }
      c.found = true; this.s.found.push(n); const g = b.goals.find(o => o.type === 'critter'); if (g) g.left--;
    });
    this.s.charge = Math.min(FULL, b.charge); return this.s;
  }
}

// Everything drops one cell a tick. Pieces only slide sideways into spots that nothing above can fill.
function fall(b: Board): Step | null {
  const ways = new Map<number, { piece: Piece; path: Way[]; fresh: boolean }>(); let t = 0;
  const above = (x: number, y: number) => { for (let k = y - 1; k >= 0; k--) if (!b.cells[k * b.w + x].hole) return k; return -1; };
  const go = (piece: Piece, x0: number, y0: number, x: number, y: number, isNew: boolean) => {
    let w = ways.get(piece.id); if (!w) ways.set(piece.id, w = { piece, path: [], fresh: isNew });
    const last = w.path[w.path.length - 1]; if (!last || last.t !== t) w.path.push({ t, x: x0, y: y0 });
    w.path.push({ t: t + 1, x, y });
  };
  for (; ; t++) {
    let any = false;
    for (let y = b.h - 1; y >= 0; y--) for (let x = 0; x < b.w; x++) {
      const c = b.cells[y * b.w + x]; if (!open(c) || c.piece) continue;
      const a = above(x, y);
      if (a < 0) { c.piece = fresh(b); go(c.piece, x, y - 1, x, y, true); any = true; continue; }
      const s = b.cells[a * b.w + x]; if (!loose(s)) continue;
      c.piece = s.piece; s.piece = null; go(c.piece!, x, a, x, y, false); any = true;
    }
    if (any) continue;
    for (let y = 1; y < b.h && !any; y++) for (let x = 0; x < b.w; x++) {
      const c = b.cells[y * b.w + x]; if (!open(c) || c.piece) continue;
      for (const dx of (x + t) % 2 ? [1, -1] : [-1, 1]) {
        const s = x + dx >= 0 && x + dx < b.w ? b.cells[(y - 1) * b.w + x + dx] : undefined;
        if (!loose(s)) continue;
        c.piece = s!.piece; s!.piece = null; go(c.piece!, x + dx, y - 1, x, y, false); any = true; break;
      }
    }
    if (!any) break;
  }
  return ways.size ? { type: 'fall', ways: [...ways.values()], ticks: t } : null;
}
function exits(b: Board): Step | null {
  const out: { i: number; piece: Piece; goal: number }[] = [];
  for (let x = 0; x < b.w; x++) for (let y = b.h - 1; y >= 0; y--) {
    const i = y * b.w + x, c = b.cells[i]; if (c.hole) continue;
    if (loose(c) && c.piece!.k === POT) { const goal = b.goals.findIndex(g => g.type === 'pot'); if (goal >= 0) b.goals[goal].left--; out.push({ i, piece: c.piece!, goal }); c.piece = null; }
    break;
  }
  return out.length ? { type: 'exit', out } : null;
}
function shuffle(b: Board) {
  const spots = b.cells.flatMap((c, i) => plain(c) && !c.vine ? [i] : []);
  for (let tries = 0; tries < 400; tries++) {
    if (tries > 150) for (const i of spots) b.cells[i].piece!.k = pick(b, b.kinds);      // too few of a kind to rearrange
    for (let n = spots.length - 1; n > 0; n--) { const p = b.cells[spots[n]], q = b.cells[spots[pick(b, n + 1)]]; [p.piece, q.piece] = [q.piece, p.piece]; }
    if (!groups(b).length && moves(b).length) break;
  }
}
function settle(b: Board, steps: Step[], prefer: number[]) {
  for (; ;) {
    const f = fall(b); if (f) steps.push(f);
    const e = exits(b); if (e) { steps.push(e); continue; }
    const g = groups(b);
    if (g.length) { const w = new Wave(b); g.forEach(o => w.match(o, prefer)); steps.push(w.done()); continue; }
    if (isWon(b)) return steps;
    if (b.charge >= FULL) {
      const spots = b.cells.flatMap((c, i) => plain(c) && !c.vine ? [i] : []);
      if (spots.length) {
        const i = spots[pick(b, spots.length)], was = b.cells[i].piece!, piece: Piece = { id: b.nextId++, k: BLANK, p: RAINBOW };
        b.charge = 0; b.cells[i].piece = piece; steps.push({ type: 'gift', i, piece, was });
      }
    }
    if (!moves(b).length) { shuffle(b); steps.push({ type: 'shuffle' }); }
    return steps;
  }
}
const spend = (b: Board) => { b.moves++; b.trowel = Math.min(TROWEL, b.trowel + 1); };
const commonest = (b: Board) => {
  const n: number[] = Array(b.kinds).fill(0); for (const c of b.cells) if (plain(c)) n[c.piece!.k] += 1;
  for (const g of b.goals) if (g.type === 'kind' && g.left > 0) n[g.k] += 100;
  return n.indexOf(Math.max(...n));
};

// Swap two neighbours. Returns null, and changes nothing, when the swap does nothing.
export function swap(b: Board, i: number, j: number): Step[] | null {
  const p = b.cells[i], q = b.cells[j]; if (!loose(p) || !loose(q) || !near(b, i, j)) return null;
  [p.piece, q.piece] = [q.piece, p.piece];
  const A = q.piece!, B = p.piece!, g = groups(b), w = new Wave(b);          // A was dragged, and now sits at j
  if (!A.p && !B.p && !g.length) { [p.piece, q.piece] = [q.piece, p.piece]; return null; }
  spend(b); const prefer = [j, i];
  if (A.p && B.p) {
    w.remove(i); w.remove(j);
    if (A.p === RAINBOW && B.p === RAINBOW) w.blast(j, b.w + b.h, .1, 0);
    else if (A.p === RAINBOW || B.p === RAINBOW) w.rainbow(j, commonest(b), Math.min(A.p, B.p));
    else w.blast(j, Math.min(6, A.p + B.p + (A.p === 1 && B.p === 1 ? 1 : 0)), .08, A.p + B.p);
  } else {
    g.forEach(o => w.match(o, prefer));
    for (const [at, me, other] of [[j, A, B], [i, B, A]] as const) if (me.p) {
      w.remove(at); if (me.p === RAINBOW) w.rainbow(at, other.k >= 0 ? other.k : commonest(b), 0); else w.blast(at, me.p, 0, me.p);
    }
  }
  return settle(b, [w.done()], prefer);
}
export function tap(b: Board, i: number): Step[] | null {
  const c = b.cells[i], p = c?.piece?.p; if (!p || !loose(c)) return null;
  const w = new Wave(b); spend(b); w.remove(i);
  if (p === RAINBOW) w.rainbow(i, commonest(b), 0); else w.blast(i, p, 0, p);
  return settle(b, [w.done()], []);
}
export function dig(b: Board, i: number): Step[] | null {
  const c = b.cells[i]; if (!c || c.hole || b.trowel < TROWEL || (c.piece?.k === POT && !c.weed && !c.vine)) return null;
  if (c.piece?.p) { const s = tap(b, i); if (s) { b.moves--; b.trowel = 0; } return s; }
  const w = new Wave(b); b.trowel = 0; w.strike(i, 0);
  return settle(b, [w.done()], []);
}
export function mix(b: Board): Step[] { shuffle(b); return settle(b, [{ type: 'shuffle' }], []); }
// After the last goal: spare moves become blasts, then every blast on the board goes off.
export function finale(b: Board): Step[][] {
  const rounds: Step[][] = [], spare = Math.max(0, Math.min(8, b.par - b.moves)), made: Clear['made'] = [];
  const spots = b.cells.flatMap((c, i) => plain(c) && !c.vine ? [i] : []);
  for (let n = 0; n < spare && spots.length; n++) {
    const i = spots.splice(pick(b, spots.length), 1)[0], piece: Piece = { id: b.nextId++, k: BLANK, p: (1 + pick(b, 2)) as Power };
    made.push({ i, piece, from: [i] }); b.cells[i].piece = piece;
  }
  if (made.length) rounds.push([{ type: 'clear', pops: [], made, weeds: [], crates: [], vines: [], blasts: [], beams: [], found: [], charge: 0 }]);
  for (let round = 0; round < 6; round++) {
    const all = b.cells.flatMap((c, i) => loose(c) && c.piece!.p ? [i] : []); if (!all.length) break;
    const w = new Wave(b);
    all.forEach((i, n) => { const p = b.cells[i].piece; if (!p?.p) return; w.remove(i, n * .16); if (p.p === RAINBOW) w.rainbow(i, commonest(b), 0); else w.blast(i, p.p, n * .16, 0); });
    rounds.push(settle(b, [w.done()], []));
  }
  return rounds;
}

// ---- choosing moves, for hints and for the test player
export interface Move { i: number; j: number; score: number; cells: number[] }        // i === j means tap
export function moves(b: Board): Move[] {
  const out: Move[] = [], pots = b.goals.some(g => g.type === 'pot' && g.left > 0), hidden = b.critters.some(c => !c.found);
  const worth = (list: Iterable<number>) => {
    let v = 0;
    for (const i of list) {
      const c = b.cells[i], p = c.piece; v += c.crate ? 4 : 1; if (c.weed && !c.crate) v += hidden ? 5 : 1; if (c.vine) v += 2;
      if (p && p.k >= 0 && b.goals.some(g => g.type === 'kind' && g.k === p.k && g.left > 0)) v += 3;
      if (pots) for (let k = i - b.w; k >= 0; k -= b.w) if (b.cells[k].piece?.k === POT) { v += 4; break; }
    }
    return v;
  };
  const around = (g: number[]) => { const s = new Set<number>(); for (const i of g) for (const { j } of reach(b, i, 1)) if (b.cells[j].crate) s.add(j); return s; };
  b.cells.forEach((c, i) => {
    if (!loose(c)) return;
    if (c.piece!.p) out.push({ i, j: i, cells: [i], score: c.piece!.p === RAINBOW ? 18 : worth(reach(b, i, c.piece!.p).map(o => o.j)) * .8 });
    for (const j of [(i + 1) % b.w ? i + 1 : -1, i + b.w]) {
      const d = b.cells[j]; if (!loose(d)) continue;
      const P = c.piece!, Q = d.piece!; if (P.p && Q.p) { out.push({ i, j, cells: [i, j], score: 30 + (P.p + Q.p) * 4 }); continue; }
      if (P.p || Q.p || P.k === Q.k) continue;
      c.piece = Q; d.piece = P;
      const g = (P.k >= 0 && lines(b, j)) || (Q.k >= 0 && lines(b, i)) ? groups(b).filter(o => o.includes(i) || o.includes(j)) : [];
      if (g.length) { const cells = [...new Set(g.flat())]; out.push({ i, j, cells: cells.map(n => n === i ? j : n === j ? i : n), score: worth(cells) + worth(around(cells)) + g.reduce((n, o) => n + (o.length - 3) * 6, 0) + Math.floor(i / b.w) * .1 }); }
      c.piece = P; d.piece = Q;
    }
  });
  return out.sort((p, q) => q.score - p.score);
}
export const act = (b: Board, m: Move) => m.i === m.j ? tap(b, m.i) : swap(b, m.i, m.j);

// Jangle's rules: linked bangles that turn in place. No drawing code here.
// Lengths are board units. Along a bangle, distances are measured round its edge, so big and small ones feel the same.
export interface Bangle {
  x: number; y: number; r: number;
  gap: boolean;            // the gap sits at angle `a`; a bangle without one is a closed hoop
  beads: number[];         // where the beads are, measured from `a`
  sewn: boolean;           // sewn to the cushion, so it never turns
  c: number; a: number; gone: boolean;
}
/** Two bangles cross here, at world angle `ai` on i and `aj` on j. `over` is the one on top. */
export interface Cross { i: number; j: number; ai: number; aj: number; x: number; y: number; over: number }
export interface Board { rings: Bangle[]; cross: Cross[]; at: number[][] }   // at[i]: the crossings on bangle i
export interface Turn { ring: number; to: number; dir: 1 | -1 }

export const TUBE = 16, GAP = 24, BEAD = 12;      // thickness, half the gap's length, bead radius
export const OPEN = 11;                           // how far off centre a gap can be and still let a bangle through
const BUMP = BEAD + TUBE / 2, TAU = Math.PI * 2;
export const wrap = (a: number) => a - TAU * Math.round(a / TAU);

export function link(rings: Bangle[], flips = 0): Board {
  const cross: Cross[] = [], at: number[][] = rings.map(() => []); let pair = 0;
  for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) {
    const p = rings[i], q = rings[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
    if (d >= p.r + q.r || d <= Math.abs(p.r - q.r)) continue;
    const base = Math.atan2(dy, dx), half = Math.acos((p.r ** 2 + d * d - q.r ** 2) / (2 * p.r * d)), flip = flips >> (pair++ % 30) & 1;
    // Over at one crossing and under at the other: that is what makes them linked.
    [1, -1].forEach((s, k) => {
      const ai = base + s * half, x = p.x + Math.cos(ai) * p.r, y = p.y + Math.sin(ai) * p.r;
      at[i].push(cross.length); at[j].push(cross.length);
      cross.push({ i, j, ai, aj: Math.atan2(y - q.y, x - q.x), x, y, over: (k ^ flip) ? i : j });
    });
  }
  return { rings, cross, at };
}
const other = (k: Cross, i: number) => k.i === i ? k.j : k.i;
const angleOn = (k: Cross, i: number) => k.i === i ? k.ai : k.aj;
const gapAt = (o: Bangle, ang: number, a = o.a) => o.gap && Math.abs(wrap(ang - a)) * o.r <= OPEN;
const beadAt = (o: Bangle, ang: number, a = o.a) => o.beads.some(b => Math.abs(wrap(ang - a - b)) * o.r < BUMP);
export const neighbours = (b: Board, i: number) => [...new Set(b.at[i].map(k => other(b.cross[k], i)))].filter(j => !b.rings[j].gone);
export const isOpen = (b: Board, k: Cross) => gapAt(b.rings[k.i], k.ai) || gapAt(b.rings[k.j], k.aj);

/** The crossing that stops bangle i from being at angle a, if any. A bead can't pass another bangle except through its gap. */
export function blocker(b: Board, i: number, a = b.rings[i].a): Cross | null {
  const o = b.rings[i];
  for (const n of b.at[i]) {
    const k = b.cross[n], q = b.rings[other(k, i)]; if (q.gone) continue;
    const mine = angleOn(k, i), its = angleOn(k, other(k, i));
    if (beadAt(o, mine, a) && !gapAt(q, its) || beadAt(q, its) && !gapAt(o, mine, a)) return k;
  }
  return null;
}
/** Turns bangle i as far towards `by` as its beads allow. */
export function turn(b: Board, i: number, by: number): { moved: number; hit: Cross | null } {
  const o = b.rings[i]; if (o.sewn || o.gone) return { moved: 0, hit: null };
  const steps = Math.max(1, Math.ceil(Math.abs(by) / .0175)), d = by / steps; let moved = 0;
  for (let n = 0; n < steps; n++) { const hit = blocker(b, i, o.a + d); if (hit) return { moved, hit }; o.a += d; moved += d; }
  return { moved, hit: null };
}
/** How far bangle i should turn to centre its gap on the nearest crossing, when one is close. */
export function settle(b: Board, i: number, reach = OPEN + 7): number {
  const o = b.rings[i]; if (!o.gap || o.sewn) return 0; let best = 0, near = reach / o.r;
  for (const n of b.at[i]) { const k = b.cross[n]; if (b.rings[other(k, i)].gone) continue; const d = wrap(angleOn(k, i) - o.a); if (Math.abs(d) < near) { near = Math.abs(d); best = d; } }
  return best;
}
/** Free means every bangle still linked to it has a way through. */
export const isFree = (b: Board, i: number) => !b.rings[i].gone && neighbours(b, i).every(j => b.at[i].some(n => other(b.cross[n], i) === j && isOpen(b, b.cross[n])));
/** Takes away everything that is free, in order, and says what went. */
export function release(b: Board): number[] {
  const out: number[] = [];
  for (let again = true; again;) { again = false; for (let i = 0; i < b.rings.length; i++) if (isFree(b, i)) { b.rings[i].gone = true; out.push(i); again = true; } }
  return out;
}
export const isWon = (b: Board) => b.rings.every(o => o.gone);
export const copy = (b: Board): Board => ({ ...b, rings: b.rings.map(o => ({ ...o })) });

// ---- solver
// Nothing a player does can spoil a board: turns can be turned back, and a bangle that leaves only makes room.
// So it is enough to look for the fewest turns that free the next one.
export const STEPS = 120; const STEP = TAU / STEPS;
export function nextFree(b: Board, limit = 40000): Turn[] | null {
  const R = b.rings, live = R.map((_, i) => i).filter(i => !R[i].gone);
  const mine = R.map((_, i) => b.at[i].filter(n => !R[other(b.cross[n], i)].gone));
  const peer = mine.map((l, i) => l.map(n => { const j = other(b.cross[n], i); return [j, mine[j].indexOf(n)]; }));
  // The last place in each table is where the bangle really is, which can be between steps.
  const G = R.map(() => new Int32Array(STEPS + 1)), B = R.map(() => new Int32Array(STEPS + 1));
  for (const i of live) for (let s = 0; s <= STEPS; s++) mine[i].forEach((n, k) => {
    const ang = angleOn(b.cross[n], i), a = s < STEPS ? s * STEP : R[i].a; if (gapAt(R[i], ang, a)) G[i][s] |= 1 << k; if (beadAt(R[i], ang, a)) B[i][s] |= 1 << k;
  });
  const mate = R.map((_, i) => { const m = new Map<number, number>(); peer[i].forEach(([j], k) => m.set(j, (m.get(j) ?? 0) | 1 << k)); return [...m.values()]; });
  const gaps = (st: Uint8Array, i: number) => { let g = 0; peer[i].forEach(([j, k], q) => { if (G[j][st[j]] >> k & 1) g |= 1 << q; }); return g; };
  const beads = (st: Uint8Array, i: number) => { let g = 0; peer[i].forEach(([j, k], q) => { if (B[j][st[j]] >> k & 1) g |= 1 << q; }); return g; };
  const free = (st: Uint8Array, i: number) => { const g = G[i][st[i]] | gaps(st, i); return mate[i].every(m => m & g); };

  const start = new Uint8Array(R.length).fill(STEPS), ring = (n: number) => (n % STEPS + STEPS) % STEPS;
  if (live.some(i => free(start, i))) return [];
  const nodes: { st: Uint8Array; from: number; turn: Turn | null }[] = [{ st: start, from: -1, turn: null }], seen = new Set([start.join()]);
  for (let head = 0; head < nodes.length && nodes.length < limit; head++) {
    const { st, turn: last } = nodes[head];
    for (const i of live) {
      if (R[i].sewn || last?.ring === i || !(R[i].gap || R[i].beads.length)) continue;
      const pass = gaps(st, i), need = beads(st, i), g = G[i], d = B[i], ok = (s: number) => !(d[s] & ~pass) && !(need & ~g[s]);
      const done = new Set<number>(), from = st[i] < STEPS ? st[i] : R[i].a / STEP;
      for (const dir of [1, -1] as const) for (let n = 0, s = ring(dir > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1); n < STEPS && ok(s);) {
        // One stop for each stretch where nothing changes, in the middle of it. Resting with a bead in a gap only helps if its own gap is in use too.
        let len = 1; const here = (t: number) => g[t] === g[s] && d[t] === d[s] && ok(t); while (n + len < STEPS && here(ring(s + dir * len))) len++;
        const at = s, to = ring(s + dir * (len >> 1)); n += len; s = ring(s + dir * len);
        if (d[at] && !g[at] || done.has(to)) continue; done.add(to);
        const next = st.slice(); next[i] = to; const key = next.join(); if (seen.has(key)) continue; seen.add(key);
        nodes.push({ st: next, from: head, turn: { ring: i, to: to * STEP, dir } });
        if (free(next, i) || peer[i].some(([j]) => free(next, j))) {
          const path: Turn[] = []; for (let n = nodes.length - 1; nodes[n].turn; n = nodes[n].from) path.unshift(nodes[n].turn!); return path;
        }
      }
    }
  }
  return null;
}
/** Carries out a turn from the solver. True if it got all the way there. */
export function follow(b: Board, t: Turn): boolean {
  const by = t.dir * ((t.dir * (t.to - b.rings[t.ring].a) % TAU + TAU) % TAU); return Math.abs(turn(b, t.ring, by).moved - by) < 1e-6;
}
/** Plays a whole board. Gives the number of turns before each bangle or group came off, or null if it can't be done. */
export function playOut(b: Board, limit?: number): number[] | null {
  const o = copy(b), out: number[] = []; release(o);
  while (!isWon(o)) { const path = nextFree(o, limit); if (!path?.length) return null; for (const t of path) if (!follow(o, t)) return null; if (!release(o).length) return null; out.push(path.length); }
  return out;
}

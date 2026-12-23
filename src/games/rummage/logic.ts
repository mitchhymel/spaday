// Hiding things. No drawing here: it works on silhouettes, so that whatever is asked for can always be seen or uncovered.
import { shuffler } from './pen.ts';
export const LAYOUT = 1;             // raise this when a scene's props move, so that old saves are dealt again
export interface Mask { x: number; y: number; w: number; h: number; res: number; on: Uint8Array }     // x, y: top left, from the anchor
export interface Body { x: number; y: number; flip: boolean; mask: Mask; cover?: Mask; flat?: boolean; hang?: boolean; on: Pt[]; peek: Pt[]; in: Pt[] }
type Pt = readonly [number, number];
export type How = 'floor' | 'on' | 'peek' | 'side' | 'in';
export interface Hidden<K extends string = string> { kind: K; x: number; y: number; rot: number; size: number; prop: number; how: How; wanted: boolean; found: boolean }
export interface Stage { bodies: Body[]; floor: [number, number, number, number][]; items: Record<string, Mask>; wide: number; high: number }

export const covers = (b: Body, m: Mask, wx: number, wy: number) => {
  const x = Math.floor(((b.flip ? b.x - wx : wx - b.x) - m.x) * m.res), y = Math.floor((wy - b.y - m.y) * m.res);
  return x >= 0 && y >= 0 && x < m.w && y < m.h && m.on[y * m.w + x] === 1;
};
// Where in the drawing order a hidden thing sits: props are 0, 1, 2... and things slot in between.
export const depthOf = (h: Hidden, s: Stage) => {
  if (h.how === 'floor') { let d = -.5; s.bodies.forEach((b, i) => { if (b.y <= h.y || b.flat || b.hang) d = i + .5; }); return d; }
  return h.prop + (h.how === 'side' || h.how === 'peek' ? -.5 : .25);
};
// The middle of a hidden thing. Its x, y is where its base stands, and it leans around that point.
export const middle = (h: Hidden) => ({ x: h.x + Math.sin(h.rot) * 25 * h.size, y: h.y - Math.cos(h.rot) * 25 * h.size });
export function shown(h: Hidden, s: Stage) {
  const m = s.items[h.kind], c = Math.cos(h.rot), n = Math.sin(h.rot), depth = depthOf(h, s), mid = middle(h);
  const near = s.bodies.filter((b, i) => i > depth && !(h.how === 'in' && i === h.prop) && Math.abs(b.x - mid.x) < 190 && b.y - mid.y > -190 && b.y - mid.y < 360);
  let all = 0, seen = 0;
  for (let j = 0; j < m.h; j += 2) for (let i = 0; i < m.w; i += 2) if (m.on[j * m.w + i]) {
    const lx = ((i + .5) / m.res + m.x) * h.size, ly = ((j + .5) / m.res + m.y) * h.size, x = h.x + lx * c - ly * n, y = h.y + lx * n + ly * c;
    all++; if (x > 6 && x < s.wide - 6 && y > 6 && y < s.high - 4 && !near.some(b => covers(b, b.mask, x, y) || (b.cover && covers(b, b.cover, x, y)))) seen++;
  }
  return all ? seen / all : 0;
}
export const spec = (visit: number) => ({ kinds: Math.min(7 + visit, 12), extra: Math.min(1 + visit, 6), tucked: Math.min(1 + Math.floor(visit / 2), 5), sly: Math.min(.15 + visit * .08, .6), clutter: Math.min(10 + visit * 2, 20) });

export function hide<K extends string>(s: Stage, kinds: readonly K[], visit: number, seed: number): Hidden<K>[] {
  const r = shuffler(seed * 7919 + visit * 104729), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)], S = spec(visit), out: Hidden<K>[] = [];
  const mix = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const spots: Record<How, { prop: number; x: number; y: number }[]> = { floor: [], on: [], peek: [], side: [], in: [] };
  s.bodies.forEach((b, i) => {
    const put = (how: 'on' | 'peek' | 'in') => b[how].forEach(([x, y]) => spots[how].push({ prop: i, x: b.x + (b.flip ? -x : x), y: b.y + y })); put('on'); put('peek'); put('in');
    if (b.flat || b.hang || b.y < 60) return;
    // The edges of the silhouette just above the ground, for things that lean out from behind.
    let lo = 1e9, hi = -1e9; const m = b.mask, row = Math.floor((-18 - m.y) * m.res); for (let x = 0; x < m.w; x++) if (m.on[row * m.w + x]) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    if (hi - lo > 34 * m.res) for (const e of [lo, hi]) { const x = e / m.res + m.x; if (s.floor.some(([a, z, t, u]) => b.x + x > a - 20 && b.x + x < z + 20 && b.y >= t - 24 && b.y <= u + 20)) spots.side.push({ prop: i, x: b.x + (b.flip ? -x : x), y: b.y - 3 }); }
  });
  for (let i = 0; i < 260; i++) { const f = pick(s.floor), g = pick(s.floor), [a, z, t, u] = (f[1] - f[0]) * (f[3] - f[2]) > r() * (g[1] - g[0]) * (g[3] - g[2]) * 2 ? f : g; spots.floor.push({ prop: -1, x: a + r() * (z - a), y: t + r() * (u - t) }); }
  for (const k of Object.keys(spots) as How[]) mix(spots[k]);
  const NEED: Record<How, [number, number]> = { floor: [.8, 1.01], on: [.75, 1.01], peek: [.38, .85], side: [.4, .8], in: [.7, 1.01] };
  const place = (kind: K, how: How, wanted: boolean, gap: number): boolean => {
    const list = spots[how];
    for (let i = 0; i < list.length; i++) {
      const t = list[i], lean = how === 'on' || how === 'in' ? .12 : how === 'peek' ? .5 : .4;
      const h: Hidden<K> = { kind, x: t.x + (how === 'side' ? (r() - .5) * 26 : 0), y: t.y + (how === 'peek' ? 25 : 0), rot: (r() - .5) * 2 * lean, size: .78 + r() * .22, prop: t.prop, how, wanted, found: false };
      const at = middle(h); if (out.some(o => { const q = middle(o); return Math.hypot(q.x - at.x, q.y - at.y) < (o.kind === kind ? 200 : o.wanted && wanted ? gap : 54); })) continue;
      const v = shown(h, s); if (v < NEED[how][0] || v > NEED[how][1]) continue;
      list.splice(i, 1); out.push(h); return true;
    }
    return false;
  };
  const deck = mix([...kinds]), ask = deck.slice(0, S.kinds), rest = deck.slice(S.kinds);
  const todo: K[] = [...ask]; for (let i = 0; i < S.extra; i++) todo.push(ask[Math.floor(r() * r() * ask.length)]);
  todo.forEach((k, i) => {
    const first: How = i < S.tucked ? 'in' : r() < S.sly ? (r() < .5 ? 'peek' : 'side') : r() < .6 ? 'on' : 'floor';
    for (const gap of [130, 70, 54]) for (const how of [first, 'on', 'side', 'peek', 'floor'] as How[]) if (place(k, how, true, gap)) return;
  });
  // Other bits and pieces, never of a kind that is being asked for. They fill cupboards first, so opening one is rarely for nothing.
  for (let i = 0; i < S.clutter; i++) { const k = rest[i % rest.length]; for (const how of (i < 5 ? ['in', 'on'] : [pick(['on', 'floor', 'side'] as How[]), 'on', 'floor']) as How[]) if (place(k, how, false, 0)) break; }
  return out;
}
export const wantedKinds = <K extends string>(hs: Hidden<K>[]) => { const m = new Map<K, { all: number; found: number }>(); for (const h of hs) if (h.wanted) { const e = m.get(h.kind) ?? { all: 0, found: 0 }; e.all++; if (h.found) e.found++; m.set(h.kind, e); } return m; };
export const allFound = (hs: Hidden[]) => hs.every(h => !h.wanted || h.found);

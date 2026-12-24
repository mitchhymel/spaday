// Makes Jangle's levels. Run `node src/games/jangle/make.ts` to write levels.ts again after changing this or the rules.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { type Bangle, type Board, GAP, BEAD, TUBE, STEPS, blocker, isFree, link, nextFree, playOut } from './logic.ts';
const TAU = Math.PI * 2, W = 344, H = 430, SIZES = [48, 58, 68, 80];
const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** True when two bangles either cross cleanly or keep well apart. */
function tidy(p: Bangle, q: Bangle) {
  const d = Math.hypot(p.x - q.x, p.y - q.y), room = TUBE + BEAD + 2;
  if (d > p.r + q.r + room) return true; if (d < Math.abs(p.r - q.r) + room) return false;
  if (d >= p.r + q.r) return false;
  const cos = (p.r ** 2 + q.r ** 2 - d * d) / (2 * p.r * q.r); if (Math.abs(cos) >= .74) return false;
  return p.r * q.r * Math.sqrt(1 - cos * cos) / d > 28;       // half the distance between the two crossings, so each has room to be drawn
}
const clear = (b: Board) => b.cross.every(k => b.rings.every((o, i) => i === k.i || i === k.j || Math.abs(Math.hypot(k.x - o.x, k.y - o.y) - o.r) > 27));

export interface Recipe { n: number; closed: number; beads: number; sewn: number; want: number }
type Rnd = () => number;
/** Where the bangles lie, before any get gaps, beads or stitches. */
function lay(rnd: Rnd, m: Recipe): Bangle[] | null {
  const pick = (n: number) => Math.floor(rnd() * n), rings: Bangle[] = [];
  const w = m.n < 6 ? 260 : W, h = m.n < 6 ? 330 : H;
  for (let tries = 0; rings.length < m.n && tries < 1500; tries++) {
    const r = SIZES[pick(SIZES.length)], o: Bangle = { x: Math.round(r + rnd() * (w - 2 * r)), y: Math.round(r + rnd() * (h - 2 * r)), r, gap: true, beads: [], sewn: false, c: 0, a: 0, gone: false };
    if (!rings.every(q => tidy(o, q))) continue; const b = link([...rings, o]), mine = b.at[rings.length].length / 2;
    if (rings.length && (!mine || mine > 4) || !clear(b)) continue; rings.push(o);
  }
  return rings.length < m.n || m.n > 5 && link(rings).cross.length < m.n * 2.3 ? null : rings;
}
function dress(rnd: Rnd, laid: Bangle[], m: Recipe): Board & { flips: number } | null {
  const pick = (n: number) => Math.floor(rnd() * n), rings = laid.map(o => ({ ...o, beads: [] as number[] }));
  const flips = pick(1 << 30), b = link(rings, flips), order = rings.map((_, i) => i).sort((p, q) => b.at[q].length - b.at[p].length + (rnd() - .5) * 3);
  for (let i = 0; i < m.closed; i++) rings[order[i]].gap = false;
  for (let i = 0, k = 0; i < m.sewn; k++) { if (k > 40) return null; const o = rings[pick(m.n)]; if (!o.sewn) { o.sewn = true; i++; } }
  for (let i = 0, k = 0; i < m.beads; k++) {
    if (k > 80) return null; const o = rings[pick(m.n)]; if (o.sewn || o.beads.length > 1) continue;
    const at = (12 + pick(97)) * TAU / STEPS, far = (p: number, q: number) => Math.min(Math.abs(p - q), TAU - Math.abs(p - q)) * o.r;
    if (o.gap && far(at, 0) < GAP + BEAD + 12 || o.beads.some(q => far(at, q) < 60)) continue; o.beads.push(at); i++;
  }
  for (const i of order) { const used = new Set(b.at[i].map(k => b.cross[k]).map(k => rings[k.i === i ? k.j : k.i].c)); const free = [1, 2, 3, 4, 5, 6, 7, 8].filter(c => !used.has(c)), n = free.map(c => rings.filter(o => o.c === c).length), least = Math.min(...n); const best = free.filter((_, q) => n[q] === least); rings[i].c = best[pick(best.length)]; }
  rings.forEach(o => { o.c--; });
  // Lay them down one at a time, so beads never start on top of another bangle.
  for (let go = 0; go < 60; go++) {
    rings.forEach(o => { o.a = pick(STEPS) * TAU / STEPS; });
    for (let fix = 0; fix < 30; fix++) { const bad = rings.findIndex((_, i) => blocker(b, i)); if (bad < 0) break; rings[bad].a = pick(STEPS) * TAU / STEPS; }
    if (rings.every((_, i) => !blocker(b, i) && !isFree(b, i))) return Object.assign(b, { flips });
  }
  return null;
}
/** Turns, plus extra for each time several are needed before anything comes free. */
export const score = (turns: number[]) => turns.reduce((s, t) => s + t + (t - 1) * 1.5, 0);
function recipe(n: number): Recipe {
  if (n <= 2) return { n: n + 1, closed: 0, beads: 0, sewn: 0, want: n };
  if (n <= 4) return { n: n + 1, closed: 1, beads: 0, sewn: 0, want: n + 1 };
  if (n <= 7) return { n: 4 + (n > 5 ? 1 : 0), closed: n - 5 ? 1 : 0, beads: n === 5 ? 1 : 2, sewn: 0, want: n };
  if (n <= 10) return { n: n - 3, closed: 1, beads: 1, sewn: 1, want: n };
  const k = (n - 11) / 49, rest = n % 5 === 0;                 // every fifth level is a breather
  return { n: Math.min(12, 6 + Math.round(k * 5) + n % 2 + (rest ? 1 : 0)), closed: 1 + Math.round(k * 2), beads: rest ? 1 : 2 + Math.round(k * 3), sewn: rest ? 0 : n % 3 ? 1 : 2, want: rest ? 9 + k * 5 : 11 + k * 10 };
}
function level(n: number): string {
  const m = recipe(n), rnd = random(n * 100003); let t0 = Date.now(), best: Board & { flips: number } | null = null, off = 1e9, how: number[] = [];
  while (off > .8 && (Date.now() - t0 < 3000 || !best)) {
    if (Date.now() - t0 > 3000) { if (m.sewn > 1) m.sewn--; else if (m.beads > 1) m.beads--; else m.closed--; t0 = Date.now(); }       // too tangled to solve: ease off
    const laid = lay(rnd, m); if (!laid) continue;
    for (let s = 0; s < 15; s++) {
      const b = dress(rnd, laid, m); if (!b) continue; const p = nextFree(b, 3000); if (!p?.length) continue; const turns = playOut(b, 8000); if (!turns || Math.max(...turns) > 5) continue;
      const d = Math.abs(score(turns) - m.want); if (d < off) { off = d; best = b; how = turns; }
    }
  }
  console.error(n, `${m.n} bangles, wanted ${m.want.toFixed(1)}, got ${score(how)}: ${how.join(' ')}`);
  return `  [${best!.flips}, ${best!.rings.map(o => `[${o.x},${o.y},${o.r},${o.c},${Math.round(o.a * STEPS / TAU)},${(o.gap ? 1 : 0) + (o.sewn ? 2 : 0)}${o.beads.map(q => ',' + Math.round(q * STEPS / TAU)).join('')}]`).join(', ')}],`;
}
const me = fileURLToPath(import.meta.url);
if (process.argv[1] === me && process.argv[2]) console.log(level(+process.argv[2]));
else if (process.argv[1] === me) {
  const lines: string[] = []; let next = 1;
  const work = async () => { while (next <= 60) { const n = next++; lines[n - 1] = await new Promise<string>((ok, no) => execFile(process.execPath, [me, String(n)], (e, out, err) => { if (e) no(e); else { process.stdout.write(err); ok(out.trimEnd()); } })); } };
  await Promise.all(Array.from({ length: availableParallelism() }, work));
  writeFileSync(new URL('./levels.ts', import.meta.url), `// Written by make.ts. Each level: which way the links lie, then its bangles as
// [x, y, radius, color, angle, 1 has a gap + 2 is sewn down, ...beads]. Angles count in ${STEPS}ths of a turn.
import { type Board, STEPS, link } from './logic.ts';
type Row = [number, ...number[][]];
export const LEVELS: Row[] = [\n${lines.join('\n')}\n];
export function open(n: number): Board {
  const [flips, ...rows] = LEVELS[n - 1], turn = Math.PI * 2 / STEPS;
  return link(rows.map(([x, y, r, c, a, kind, ...beads]) => ({ x, y, r, c, a: a * turn, gap: !!(kind & 1), sewn: !!(kind & 2), beads: beads.map(b => b * turn), gone: false })), flips);
}
`);
}

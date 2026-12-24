import assert from 'node:assert/strict';
import { LEVELS, open } from '../src/games/jangle/levels.ts';
import * as L from '../src/games/jangle/logic.ts';
const ring = (x: number, o: Partial<L.Bangle> = {}): L.Bangle => ({ x, y: 0, r: 60, gap: true, beads: [], sewn: false, c: 0, a: Math.PI, gone: false, ...o });

{ const b = L.link([ring(0), ring(80, { a: 0 })]); assert.equal(b.cross.length, 2); assert.notEqual(b.cross[0].over, b.cross[1].over, 'linked: over once, under once');
  assert(!L.isFree(b, 0)); b.rings[0].a = b.cross[0].ai + .1; assert(L.isFree(b, 0), 'a gap at the crossing frees it');
  assert(Math.abs(L.settle(b, 0) + .1) < 1e-9, 'settles on the crossing'); assert.deepEqual(L.release(b), [0, 1], 'and what it leaves alone goes too'); }
{ const b = L.link([ring(0, { gap: false }), ring(80, { a: 0 })]); b.rings[1].a = b.cross[1].aj; assert(L.isFree(b, 0), 'a neighbor’s gap will do'); }
{ const b = L.link([ring(0), ring(80, { a: 0 }), ring(-80)]); b.rings[0].a = b.cross[0].ai; assert(!L.isFree(b, 0), 'still held by the other link'); assert(L.isFree(b, 1)); }
{ const b = L.link([ring(0, { beads: [Math.PI] }), ring(80, { a: 0 })]), r = L.turn(b, 0, 6); assert(r.hit && r.moved < 1.2, 'a bead stops at a bangle');
  b.rings[1].a = r.hit.aj; assert.equal(L.turn(b, 0, .35).hit, null, 'and passes through a gap');
  assert(L.turn(b, 1, 2).hit, 'which then can’t close on it'); }
{ const b = L.link([ring(0, { sewn: true }), ring(80)]); assert.equal(L.turn(b, 0, 1).moved, 0, 'sewn down'); }

const random = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
let slowest = 0;
LEVELS.forEach((_, i) => {
  const n = i + 1, b = open(n); assert.equal(L.release(L.copy(b)).length, 0, `level ${n} starts with nothing free`);
  b.rings.forEach((o, k) => { assert(!L.blocker(b, k), `level ${n} starts clear`); b.at[k].forEach(q => { const c = b.cross[q], p = b.rings[c.i === k ? c.j : c.i]; assert.notEqual(p.c, o.c, `level ${n}: linked bangles differ in color`); }); });
  assert(L.playOut(b), `level ${n} can be finished`);
  // Hints have to work from wherever a player has got to, not only from the start.
  const rnd = random(n * 7919); for (let k = 0; k < 40; k++) L.turn(b, Math.floor(rnd() * b.rings.length), (rnd() - .5) * 5);
  L.release(b); const t = performance.now(), path = L.isWon(b) ? [] : L.nextFree(b); slowest = Math.max(slowest, performance.now() - t); assert(path, `level ${n} has a hint after wandering`);
  assert(L.playOut(b), `level ${n} can still be finished after wandering`);
});
console.log(`jangle: ${LEVELS.length} levels, slowest hint ${slowest.toFixed(0)} ms`);

import assert from 'node:assert/strict';
import * as L from '../src/games/decant/logic.ts';
let worst = 0, longest = 0;
for (let n = 1; n <= 300; n++) {
  const t = performance.now(), s = L.makeLevel(n), ms = performance.now() - t; worst = Math.max(worst, ms);
  const counts: Record<number, number> = {}; s.bottles.flat().forEach(c => counts[c] = (counts[c] || 0) + 1);
  assert(Object.values(counts).every(v => v === L.CAP), 'four of each colour, level ' + n);
  assert.deepEqual(s, L.makeLevel(n), 'same level each time');
  const path = L.solve(s).path!, p = L.copy(s);        // replay the solution under the real rules
  for (const m of path) { assert.equal(L.pourable(p, m.a, m.b), m.n); L.pour(p, m.a, m.b, m.n); }
  assert(L.isWon(p), 'level ' + n); longest = Math.max(longest, path.length);
}
const b = (bottles: number[][], lock?: number[]) => ({ bottles, hid: bottles.map(() => 0), lock: lock || bottles.map(() => 0) });
assert.equal(L.pourable(b([[1, 2, 2], [2]]), 0, 1), 2);
assert.equal(L.pourable(b([[1, 2, 2], [3, 3, 2]]), 0, 1), 1, 'only what fits');
assert.equal(L.pourable(b([[1], [2]]), 0, 1), 0, 'colours must match');
assert.equal(L.pourable(b([[1, 1, 1, 1], []]), 0, 1), 0, 'finished bottles stay put');
assert.equal(L.pourable(b([[1], []], [0, 1]), 0, 1), 0, 'sealed bottles stay shut');
assert.equal(L.solve(b([[1, 2, 1, 2], [2, 1, 2, 1]])).dead, true);
const m = b([[1, 2, 2, 3], []]); m.hid = [3, 0]; L.pour(m, 0, 1, 1); assert.equal(m.hid[0], 1, 'whole top run is revealed');
console.log(`300 levels solvable; slowest to make ${worst.toFixed(0)}ms; longest solution ${longest} pours`);

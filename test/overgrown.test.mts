import assert from 'node:assert/strict';
import * as L from '../src/games/overgrown/logic.ts';
import { makeLevel, playOut } from '../src/games/overgrown/levels.ts';

const LETTERS = 'ABCDEF';
const from = (rows: string[]): L.Board => {
  let id = 1;
  return { w: rows[0].length, h: rows.length, kinds: 6, seed: 9, nextId: 1000, charge: 0, moves: 0, par: 0, trowel: L.TROWEL, critters: [], goals: [{ type: 'kind', k: 5, left: 999 }],
    cells: rows.flatMap(r => [...r].map(ch => ({ hole: ch === '.', weed: 0, vine: false, crate: ch === '#' ? 1 : 0,
      piece: ch === '.' || ch === '#' ? null : { id: id++, k: ch === 'P' ? L.POT : /\d/.test(ch) ? L.BLANK : LETTERS.indexOf(ch), p: (/\d/.test(ch) ? +ch : 0) as L.Power } }))) };
};
const clear = (s: L.Step[] | null) => s!.find(o => o.type === 'clear') as L.Clear;

{ const b = from(['ABC', 'BCA', 'CAB']), was = L.copy(b); assert.equal(L.swap(b, 0, 1), null); assert.deepEqual(b, was, 'a useless swap changes nothing'); }
{ const b = from(['ABAA', 'CACD', 'DCDC']); const s = clear(L.swap(b, 5, 1)); assert.equal(s.pops.length, 4); assert.equal(s.made[0].piece.p, 1, 'four make the smallest blast'); assert.equal(s.made[0].i, 1, 'where the player swapped'); }
{ const b = from(['AABAA', 'CCACC', 'DEDED']); assert.equal(clear(L.swap(b, 7, 2)).made[0].piece.p, 2, 'five make the next size'); }
{ const b = from(['BABB', 'ACCD', 'AEDE', 'CABC']); b.cells[13].piece!.k = 3; assert.equal(L.groups(from(['AAA', 'ABC', 'ACB'])).length, 1, 'crossing runs are one group'); assert.equal(L.groups(from(['AAA', 'ABC', 'ACB']))[0].length, 5); }
{ const b = from(['ABCDE', 'BCDEA', 'CD2AB', 'DEABC', 'EABCD']); assert.equal(clear(L.tap(b, 12)).pops.length, 21, 'tapping sets it off'); }
{ const b = from(['ABCDE', 'BCDEA', 'CD12B', 'DEABC', 'EABCD']), s = clear(L.swap(b, 12, 13)); assert.equal(s.blasts[0].r, 3, 'two blasts add up'); }
{ const b = from(['5ABCA', 'BCADB', 'CADBC']), s = clear(L.swap(b, 0, 1)); assert.equal(s.pops.filter(p => p.piece.k === 0).length, 4, 'a rainbow takes every one of a kind'); }
{ const b = from(['AAB', '##A', 'CDE']); b.cells[2].piece!.k = 1; const s = clear(L.swap(b, 2, 5)); assert.equal(s.crates.length, 2, 'a match breaks the crates beside it'); }
{ const b = from(['AABC', 'BCAD', 'CDBE']); b.cells[2].weed = 2; b.cells[0].vine = true; const s = clear(L.swap(b, 2, 6)); assert.equal(b.cells[2].weed, 1); assert.equal(b.cells[0].vine, false); assert.equal(s.pops.length, 2, 'a vine is cut and its piece stays'); }
{ const b = from(['BPCD', 'CADC', 'DABD', 'BCAB']); b.goals.push({ type: 'pot', k: 0, left: 1 }); const s = L.swap(b, 14, 13)!; assert(s.some(o => o.type === 'exit'), 'a pot leaves at the bottom'); assert.equal(b.goals[1].left, 0); }

let worst = 0, stuck = 0; const lengths: number[] = [];
for (let n = 1; n <= 80; n++) {
  const t = performance.now(), start = makeLevel(n); worst = Math.max(worst, performance.now() - t);
  assert.deepEqual(start, makeLevel(n), 'same level each time');
  const b = playOut(start, 4242 + n); if (!L.isWon(b)) { stuck++; console.log('unfinished', n, JSON.stringify(b.goals)); }
  lengths.push(b.moves); assert(b.goals.every(g => g.left >= 0));
  L.finale(b); assert(b.cells.every(c => c.hole || c.crate ? !c.piece : true));
  // whatever happens, no piece is ever duplicated and no match is left lying about
  const ids = b.cells.flatMap(c => c.piece ? [c.piece.id] : []); assert.equal(new Set(ids).size, ids.length); assert.equal(L.groups(b).length, 0);
}
assert.equal(stuck, 0, 'every level can be finished');
console.log(`Overgrown: 80 levels finished; ${Math.min(...lengths)} to ${Math.max(...lengths)} moves; slowest to make ${worst.toFixed(0)}ms`, lengths.join(' '));

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/games/thread/logic.ts';
import { THEMES, clash } from '../src/games/thread/words.ts';

test('word sets are tidy', () => {
  const ids = new Set(THEMES.map(t => t.id)); assert.equal(ids.size, THEMES.length);
  for (const t of THEMES) {
    assert(t.words.length >= 6 && new Set(t.words).size === t.words.length, t.id);
    for (const w of t.words) assert(w && w.length <= 12, w + ' fits a card');
    for (const x of t.not) assert(ids.has(x) && x !== t.id, t.id + ' keeps away from a real theme: ' + x);
  }
});
test('300 levels are fair, repeatable and can be finished by following the hints', () => {
  let worst = 0, longest = 0;
  for (let n = 1; n <= 300; n++) {
    const at = performance.now(), b = L.makeLevel(n); worst = Math.max(worst, performance.now() - at);
    assert.equal(b.themes.length, L.spec(n).themes); assert.deepEqual(b, L.makeLevel(n));
    const used = b.themes.map(t => THEMES.find(x => x.title === t.title)!);
    used.forEach((x, i) => used.slice(i + 1).forEach(y => assert(!clash(x, y), `level ${n}: ${x.id} and ${y.id}`)));
    const all = [...b.cols.flatMap(c => [...c.down, ...c.up]), ...b.deck].sort((x, y) => x - y); assert.deepEqual(all, [...b.cards.keys()]);
    let steps = 0;
    while (!L.isWon(b)) {
      assert(steps++ < 1500, 'hints finish level ' + n);
      const h = L.hint(b); assert(h, 'hint on level ' + n);
      if (h.from === 'd') assert(L.draw(b)); else assert(L.move(b, h.from, h.to!));
    }
    longest = Math.max(longest, steps);
  }
  console.log(`slowest to make ${worst.toFixed(0)}ms; longest solution ${longest} moves with draws`);
});
test('rules', () => {
  const cards = [{ t: 0, word: '' }, { t: 0, word: 'a' }, { t: 0, word: 'b' }, { t: 1, word: '' }, { t: 1, word: 'x' }, { t: 1, word: 'y' }];
  const make = (): L.Board => ({ themes: [{ title: 'A', size: 2 }, { title: 'X', size: 2 }], cards, cols: [{ down: [4], up: [0] }, { down: [], up: [1] }, { down: [], up: [] }, { down: [], up: [3] }], deck: [5, 2], waste: [], pockets: [null], put: [[], []], done: [] });
  const b = make();
  assert(!L.move(b, 'c1', 's0'), 'a word cannot open a pocket'); assert(!L.move(b, 'c1', 'c3'), 'themes do not mix');
  assert(L.move(b, 'c1', 'c0')); assert.deepEqual(b.cols[0].up, [1, 0], 'the theme card stays in front');
  assert(L.move(b, 'c0', 's0')); assert.deepEqual(b.put[0], [1], 'the whole stack goes in together'); assert.deepEqual(b.cols[0], { down: [], up: [4] }, 'the next card turns over');
  assert(!L.move(b, 'c3', 's0'), 'the pocket is taken');
  assert(L.draw(b)); assert(L.move(b, 'w', 's0')); assert.deepEqual([b.done, b.pockets], [[0], [null]], 'a finished theme frees its pocket');
  assert(L.draw(b)); assert(!L.draw(b), 'a single drawn card is not turned back');
  assert(L.move(b, 'c3', 's0') && L.move(b, 'w', 's0') && L.move(b, 'c0', 's0')); assert(L.isWon(b));
  const d = make(); d.pockets = []; d.cols = [{ down: [1], up: [3] }, { down: [2], up: [0] }]; d.deck = [4, 5]; assert.equal(L.solve(d).dead, true); assert(L.stuck(d));
});

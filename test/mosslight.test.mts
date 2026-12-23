import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as M from '../src/games/mosslight/logic.ts';
test('every word can be drawn and spelled on its own stones', () => {
  for (const { word, keys, hint, memory } of M.LEVELS) {
    assert.equal(new Set(keys).size, 8, word + ' has eight different stones'); assert(hint && memory);
    [...word].forEach((ch, i) => { assert(M.GLYPHS[ch], 'shape for ' + ch); assert(keys.includes(ch), word + ' needs ' + ch); assert.equal(M.nextLetter(word, i), ch); });
    assert.equal(M.nextLetter(word, word.length), null);
  }
  assert.equal(new Set(M.LEVELS.map(l => l.toy)).size, M.LEVELS.length, 'no puzzle repeats');
});
test('letters stay inside their box', () => {
  for (const { word } of M.LEVELS) for (const [x, y] of M.layWord(word, 10, 20, 200, 80).flat(2)) assert(x >= 9.99 && x <= 210.01 && y >= 20 && y <= 100, word);
});
test('a stone used twice stays in play until its last letter', () => { assert.equal(M.spent('DEER', 2, 'E'), false); assert.equal(M.spent('DEER', 3, 'E'), true); });
test('the pond word reads the same upside down, so its reflection completes it', () => {
  const word = M.LEVELS.find(l => l.toy === 'pond')!.word;
  for (const ch of word) { const pts = M.dots(M.GLYPHS[ch], .02); for (const [x, y] of pts) assert(pts.some(([a, b]) => Math.hypot(a - x, 1 - b - y) < .03), ch); }
});
test('puffballs spell their word on an even grid', () => { assert(M.PUFFS.every(r => r.length === 11)); });
test('shadows line up at one moon position only', () => {
  for (let i = 0; i < 12; i++) assert(Math.hypot(...M.shadowShift(i, M.MOON_AT)) < 1e-9);
  for (let i = 0; i < 12; i++) assert(Math.hypot(...M.shadowShift(i, .12)) > 30);
});

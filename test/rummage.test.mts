import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/games/rummage/logic.ts';

const block = (x: number, y: number, w: number, h: number): L.Mask => ({ x, y, w: w / 2, h: h / 2, res: .5, on: new Uint8Array(w * h / 4).fill(1) });
const KINDS = 'abcdefghijklmnopqrstuvwxyzABCD'.split('');
const bodies: L.Body[] = [];
for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
  const door = i % 3 === 0;
  bodies.push({ x: 120 + i * 190, y: 280 + r * 280, flip: i % 2 === 1, mask: block(-50, -120, 100, 120), cover: door ? block(-40, -110, 80, 100) : undefined, on: door ? [] : [[-24, -118], [26, -118]], peek: [], in: door ? [[0, -20]] : [] });
}
const stage: L.Stage = { bodies, floor: [[40, 1760, 180, 1200]], items: Object.fromEntries(KINDS.map(k => [k, block(-22, -48, 44, 48)])), wide: 1800, high: 1240 };

test('everything asked for is there and can be seen or uncovered', () => {
  for (let seed = 1; seed <= 3; seed++) for (let visit = 1; visit <= 20; visit++) {
    const hs = L.hide(stage, KINDS, visit, seed), s = L.spec(visit), want = hs.filter(h => h.wanted);
    assert.equal(want.length, s.kinds + s.extra, `visit ${visit}`); assert.equal(L.wantedKinds(hs).size, s.kinds);
    assert(hs.every(h => L.shown(h, stage) >= .38), 'nothing is out of sight');
    assert(hs.filter(h => h.how === 'in').every(h => stage.bodies[h.prop].cover), 'tucked away only where something opens');
    const kinds = new Set(want.map(h => h.kind)); assert(hs.every(h => h.wanted || !kinds.has(h.kind)), 'no look-alikes of a wanted thing');
    for (const a of hs) for (const b of hs) if (a !== b) { const p = L.middle(a), q = L.middle(b); assert(Math.hypot(p.x - q.x, p.y - q.y) >= 54, 'things keep apart'); }
  }
});
test('the same visit is always the same, and the next one differs', () => {
  assert.deepEqual(L.hide(stage, KINDS, 3, 1), L.hide(stage, KINDS, 3, 1)); assert.notDeepEqual(L.hide(stage, KINDS, 3, 1), L.hide(stage, KINDS, 4, 1));
});
test('finding', () => {
  const hs = L.hide(stage, KINDS, 1, 1); assert(!L.allFound(hs)); hs.forEach(h => { if (h.wanted) h.found = true; }); assert(L.allFound(hs));
});
test('a flipped prop covers its mirror image', () => {
  const b: L.Body = { x: 100, y: 100, flip: false, mask: block(0, -20, 40, 20), on: [], peek: [], in: [] };
  assert(L.covers(b, b.mask, 120, 90)); assert(!L.covers(b, b.mask, 80, 90)); b.flip = true; assert(!L.covers(b, b.mask, 120, 90)); assert(L.covers(b, b.mask, 80, 90));
});

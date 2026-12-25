import assert from 'node:assert/strict';
import { KINDS, ZONES, costOf, eggCost, packRoom, short, stageOf } from '../src/games/clutch/data.ts';
import { HOME, PADS, World, dice, fresh, half, top, type Pad } from '../src/games/clutch/logic.ts';

const DT = 1 / 30, run = (w: World, s: number, x = 0, y = 0) => { for (let t = 0; t < s; t += DT) w.step(DT, x, y); };
{ const w = new World(fresh(), dice(1)); run(w, 60, 0, -1); assert(w.y > top(0), 'the first gate is shut'); assert(w.s.open === 1); }
{ const w = new World(fresh(), dice(1)); w.s.meat = 14; w.go(-1); Object.assign(w, PADS.bite); run(w, 3); assert.equal(w.s.lv.bite, 1); assert.equal(w.s.meat, 0, 'a pad takes exactly its price'); }
{ const w = new World(fresh(), dice(1)); w.s.meat = 5; Object.assign(w, PADS.bite); run(w, 3); assert.equal(w.s.paid.bite, 5, 'a part payment is kept'); }
{ const w = new World(fresh(), dice(1)); w.s.nest.push({ k: 'para', cracks: 0 }, { k: 'para', cracks: 0 }); assert.equal(w.crack(0), null); w.crack(0); assert(w.crack(0)!.first); assert.deepEqual(w.s.pack, ['para']); w.crack(0); w.crack(0); assert(w.crack(0)!.grew); assert.equal(stageOf(w.s.dinos.para!), 1); }
{ const w = new World(fresh(), dice(1)); w.s.stack = [1, 1, 1]; w.s.eggs = ['raptor']; const m = w.mobs.find(o => o.boss)!; w.y = m.y + 40; w.hearts = 1; run(w, 9); assert(w.home, 'too many bumps and you wake up at home'); assert.equal(w.s.meat, 3, 'with everything you carried'); assert.equal(w.s.nest.length, 1); }
{ const w = new World(fresh(), dice(1)); w.s.dinos = { para: 1, raptor: 1 }; assert.equal(w.forage(1e9), 20); assert.equal(w.forage(60), 0); }
{ const w = new World(fresh(), dice(3)); for (const o of [...w.mobs, ...w.rocks, ...w.puffs, ...w.eggs]) { assert(Math.abs(o.x) < half(o.y), 'everything can be reached'); assert(o.y < -HOME); } }
assert.equal(short(12345), '12k'); assert.equal(short(1234567), '1.2M');

// A plain player: hunt until full, spend it all, take on the big one when strong enough.
const w = new World(fresh(), dice(42)), s = w.s; let t = 0, trips = 0, dizzy = 0; const marks: string[] = []; let was = 1;
const walkTo = (x: number, y: number, near: number, limit: number) => { for (const end = t + limit; t < end && Math.hypot(x - w.x, y - w.y) > near; t += DT) { const d = Math.hypot(x - w.x, y - w.y); w.step(DT, (x - w.x) / d, (y - w.y) / d); flush(); if (w.out > 0) return; } };
const wait = (n: number) => { for (const end = t + n; t < end; t += DT) { w.step(DT, 0, 0); flush(); } };
const flush = () => { for (const e of w.events) if (e.t === 'dizzy') dizzy++; w.events = []; };
while (!w.done && t < 6 * 3600) {
  if (w.out > 0) { wait(1.6); continue; }
  if (w.home) {
    trips++; wait(1.5); while (s.nest.length) { w.crack(0); t += .25; }
    for (const p of [...s.pack]) if (s.pack.length === packRoom(s.open)) { const best = KINDS.filter(k => s.dinos[k] && !s.pack.includes(k)).at(-1); if (best && KINDS.indexOf(best) > KINDS.indexOf(p)) { w.toggle(p); w.toggle(best); } } 
    for (const k of KINDS) if (s.dinos[k] && !s.pack.includes(k)) w.toggle(k);
    for (;;) {
      const picks = (['bite', 'hide', 'back', 'legs'] as Pad[]).filter(p => w.cost(p) > 0 && s.meat + s.paid[p] >= w.cost(p)).sort((a, b) => w.cost(a) - w.cost(b)); const p = s.amber + s.paid.egg >= eggCost(s.laid) ? 'egg' : picks[0]; if (!p) break;
      walkTo(PADS[p].x, PADS[p].y, 12, 5); const lv = p === 'egg' ? s.laid : s.lv[p]; for (let n = 0; n < 99 && (p === 'egg' ? s.laid : s.lv[p]) === lv; n++) wait(DT);
    }
    while (s.nest.length) { w.crack(0); t += .25; }
    w.go(s.open - 1); t += 2; continue;
  }
  const z = s.beat.indexOf(false), boss = w.mobs.find(m => m.boss && m.z === z)!, egg = w.eggs.find(e => e.z === z), at = w.power(z);
  if (w.zone !== z) { w.go(z); t += 2; }
  if (s.stack.length >= w.room || w.hearts < w.maxHearts * .3) { w.go(-1); t += 2; continue; }
  if (egg) { walkTo(egg.x, egg.y, 20, 12); continue; }
  if (s.lv.bite >= at * 5 + 4) { walkTo(boss.x, boss.y + 50, 30, 10); while (!s.beat[z] && w.hearts > w.maxHearts * .3 && !(w.out > 0)) wait(.1); if (s.beat[z]) { wait(1); marks.push(`${ZONES[z].name} ${(t / 60).toFixed(0)}m bite ${s.lv.bite}`); } was = s.open; continue; }
  const near = [...w.mobs, ...w.rocks].filter(m => m.z === z && !(m.gone > 0) && !('boss' in m && m.boss)).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0]; if (!near) { wait(1); continue; }
  walkTo(near.x, near.y, 26, 8); for (let n = 0; n < 60 && !(near.gone > 0) && Math.hypot(near.x - w.x, near.y - w.y) < 70 && !(w.out > 0); n++) wait(.1); wait(.35); assert(s.stack.length <= w.room);
}
assert(w.done, 'the whole journey can be finished'); assert.equal(was, ZONES.length); assert(KINDS.every(k => s.dinos[k] || k === 'rex')); assert(costOf('legs', 10) === 0);
w.nextSeason(); assert.equal(w.mobs.filter(m => m.boss).length, 6);
console.log(`Clutch: ${(t / 60).toFixed(0)} minutes, ${trips} trips home, ${dizzy} dizzy spells`, marks.join(', '), JSON.stringify(s.lv), 'laid', s.laid);

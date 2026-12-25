// Clutch's world: where everything is and what it does. No drawing code; the scene watches the events.
import { DINOS, KINDS, ZONES, biteOf, costOf, eggCost, heartsOf, hitOf, hpOf, packRoom, powerOf, roomOf, speedOf, stageOf, worth, type Kind, type Skill, type Temper } from './data.ts';

export interface Save {
  meat: number; amber: number; lv: Record<Skill, number>; paid: Record<Pad, number>; laid: number; open: number; season: number; beat: boolean[]; found: string[];
  dinos: Partial<Record<Kind, number>>; pack: Kind[]; nest: { k: Kind; cracks: number }[]; stack: number[]; eggs: Kind[]; seen: number;
}
export type Pad = Skill | 'egg';
export const fresh = (): Save => ({ meat: 0, amber: 0, lv: { bite: 0, hide: 0, back: 0, legs: 0 }, paid: { bite: 0, hide: 0, back: 0, legs: 0, egg: 0 }, laid: 0, open: 1, season: 0, beat: ZONES.map(() => false), found: [], dinos: {}, pack: [], nest: [], stack: [], eggs: [], seen: 0 });
export interface Mob { id: number; z: number; k: Kind; wild: number; size: number; boss: boolean; temper: Temper; x: number; y: number; hx: number; hy: number; tx: number; ty: number; hp: number; max: number; hit: number; cross: boolean; wind: number; cd: number; gone: number; face: number; moving: number; push: number; rest: number }
export interface Rock { z: number; x: number; y: number; hp: number; max: number; gone: number }
export interface Puff { z: number; x: number; y: number; gone: number }
export interface Egg { id: string; z: number; k: Kind; x: number; y: number }
export interface Drop { id: number; amber: boolean; v: number; x: number; y: number; age: number; pull: boolean }
export interface Pal { k: Kind; x: number; y: number; cd: number; face: number; moving: number; lunge: number }
export type Event =
  | { t: 'bite'; at: Mob | Rock; x: number; y: number; big: number; rock: boolean; mine: boolean } | { t: 'beaten'; mob: Mob } | { t: 'broke'; x: number; y: number } | { t: 'puff'; x: number; y: number }
  | { t: 'got'; amber: boolean; x: number; y: number } | { t: 'full' } | { t: 'bank'; left: number } | { t: 'pay'; pad: Pad } | { t: 'level'; pad: Pad } | { t: 'egg'; k: Kind } | { t: 'nested' }
  | { t: 'ouch'; boss: boolean } | { t: 'slam'; x: number; y: number } | { t: 'dizzy' } | { t: 'moved' } | { t: 'opened'; z: number };

export const ZH = 1150, HOME = 340, W = 470, GATE = 84, REACH = 62, SLAM = 165, PAD_R = 46;
export const top = (z: number) => -HOME - (z + 1) * ZH;                         // the far edge of a land, where its gate is
export const zoneAt = (y: number) => y > -HOME ? -1 : Math.min(ZONES.length - 1, Math.floor((-HOME - y) / ZH));
export const LARDER = { x: 0, y: -120 }, NEST = { x: 0, y: 62 };
export const PADS: Record<Pad, { x: number; y: number }> = { bite: { x: -168, y: -112 }, hide: { x: 168, y: -112 }, back: { x: -172, y: 82 }, legs: { x: 172, y: 82 }, egg: { x: 0, y: 212 } };
export const PAD_IDS = Object.keys(PADS) as Pad[];
/** How far you can go to either side. Lands pinch in at their gates. */
export function half(y: number) {
  if (y > 0) return Math.max(40, 330 * Math.sqrt(Math.max(0, 1 - (y / 330) ** 2)));
  let d = Math.abs(y + HOME); for (let z = 0; z < ZONES.length; z++) d = Math.min(d, Math.abs(y - top(z)));
  const wide = y > -HOME ? 330 : W + 38 * Math.sin(y / 131) + 22 * Math.sin(y / 57);
  return Math.min(wide, GATE + Math.max(0, d - 26) ** .86 * 2.6);
}
export function dice(seed: number) { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wild = (t: Mob | Rock): t is Mob => 'size' in t;
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export class World {
  s: Save; x = 0; y = -30; face = 1; moving = 0; hearts: number; lunge = 0; calmFor = 9; out = 0;
  mobs: Mob[] = []; rocks: Rock[] = []; puffs: Puff[] = []; eggs: Egg[] = []; drops: Drop[] = []; pals: Pal[] = []; events: Event[] = [];
  private cd = 0; private id = 1; private banking = 0; private dwell = 0; private on: Pad | null = null; private told = 0; private rnd: () => number;
  constructor(s: Save, rnd = Math.random) { this.s = s; this.rnd = rnd; this.hearts = this.maxHearts; this.fill(); this.gather(); }

  get maxHearts() { return heartsOf(this.s.lv.hide); }
  get room() { return roomOf(this.s.lv.back) + (this.has('brachio') ? 8 : 0); }
  get home() { return this.y > -HOME; }
  get zone() { return zoneAt(this.y); }
  get bite() { return biteOf(this.s.lv.bite); }
  power(z: number) { return z + this.s.season * ZONES.length; }
  has(k: Kind) { return this.s.pack.includes(k); }
  cost(p: Pad) { return p === 'egg' ? eggCost(this.s.laid) : costOf(p, this.s.lv[p]); }

  /** Puts the wild ones, rocks, puffballs and hidden eggs in their places. The same places every time. */
  fill() {
    this.mobs = []; this.rocks = []; this.puffs = []; this.eggs = []; this.drops = [];
    ZONES.forEach((zone, z) => {
      const r = dice(977 + z * 131), e = this.power(z), taken: { x: number; y: number; r: number }[] = [{ x: 0, y: top(z) + 130, r: 210 }, { x: 0, y: top(z) + ZH, r: 190 }];
      const place = (room: number, edge: number) => { let p = { x: 0, y: 0 }; for (let n = 0; n < 400; n++) { const y = top(z) + 90 + r() * (ZH - 150), w = half(y) - edge; p = { x: (r() * 2 - 1) * w, y }; if (w > 60 && taken.every(t => far(t, p) > t.r * (1 - n / 500) + room * (1 - n / 500))) break; } taken.push({ ...p, r: room }); return p; };
      zone.eggs.forEach((k, i) => { const y = top(z) + ZH * (i ? .34 : .66), x = (half(y) - 52) * (i === z % 2 ? 1 : -1), id = `${this.s.season}.${z}.${i}`; taken.push({ x, y, r: 60 }); if (!this.s.found.includes(id)) this.eggs.push({ id, z, k, x, y }); });
      const b = zone.boss; if (!this.s.beat[z]) this.mobs.push(this.mob(z, b.k, -1, b.size, 'calm', 0, top(z) + 120, hpOf(e) * 40, hitOf(e) * 2.2, true));
      zone.wild.forEach((w, i) => { for (let n = 0; n < w.n; n++) { const p = place(62, 70); this.mobs.push(this.mob(z, w.k, i, w.size, w.temper, p.x, p.y, hpOf(e) * w.hp, hitOf(e) * w.hit, false)); } });
      for (let n = 0; n < 5; n++) { const p = place(48, 45); this.rocks.push({ z, ...p, hp: 4, max: 4, gone: 0 }); }
      for (let n = 0; n < 5; n++) { const p = place(62, 90); for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 17 * Math.sqrt(i); this.puffs.push({ z, x: p.x + Math.cos(a) * d * 1.25, y: p.y + Math.sin(a) * d * .85, gone: 0 }); } }
    });
  }
  private mob(z: number, k: Kind, wild: number, size: number, temper: Temper, x: number, y: number, hp: number, hit: number, boss: boolean): Mob {
    return { id: this.id++, z, k, wild, size, boss, temper, x, y, hx: x, hy: y, tx: x, ty: y, hp, max: hp, hit, cross: false, wind: 0, cd: 0, gone: 0, face: x > 0 ? -1 : 1, moving: 0, push: 0, rest: this.rnd() * 3 };
  }
  /** Calls the pack to your side. */
  gather() { this.pals = this.s.pack.map((k, i) => this.pals.find(p => p.k === k) ?? { k, x: this.x - 30 - i * 14, y: this.y + 24, cd: 0, face: 1, moving: 0, lunge: 0 }); }

  step(dt: number, ix: number, iy: number) {
    if (this.out > 0) { this.out -= dt; if (this.out <= 0) { this.hearts = this.maxHearts; this.go(-1); } return; }
    this.walk(dt, ix, iy); this.fight(dt); this.stroll(dt); this.wildlife(dt); this.collect(dt); if (this.home) this.chores(dt, Math.hypot(ix, iy)); else { this.on = null; this.dwell = 0; }
    for (const o of [...this.rocks, ...this.puffs]) if (o.gone > 0) { o.gone -= dt; if (o.gone <= 0) { if (far(o, this) < 70) o.gone = 1; } }
    for (const o of this.rocks) if (!(o.gone > 0) && o.hp <= 0) o.hp = o.max;
    this.calmFor += dt; const heal = (this.calmFor > 2.2 ? .16 : 0) + (this.has('para') ? .03 : 0) + (this.home ? .5 : 0); this.hearts = Math.min(this.maxHearts, this.hearts + this.maxHearts * heal * dt);
  }
  private inside(o: { x: number; y: number }, edge: number) { const w = half(o.y) - edge; o.x = Math.max(-w, Math.min(w, o.x)); }
  private walk(dt: number, ix: number, iy: number) {
    const m = Math.hypot(ix, iy), k = m > 1 ? 1 / m : 1, v = speedOf(this.s.lv.legs); this.moving = Math.min(1, m); this.lunge = Math.max(0, this.lunge - dt * 5);
    this.x += ix * k * v * dt; this.y += iy * k * v * .92 * dt; if (Math.abs(ix) > .12) this.face = Math.sign(ix);
    const z = this.s.beat.indexOf(false), shut = this.s.open >= ZONES.length ? top(ZONES.length - 1) + 40 : top(this.s.open - 1) + 44, end = z >= 0 && this.zone === z ? Math.max(shut, top(z) + 134) : shut; this.y = Math.max(end, Math.min(300, this.y)); this.inside(this, 20);
  }
  private near(o: { x: number; y: number }, reach: number): Mob | Rock | null {
    let best: Mob | Rock | null = null, d = reach; for (const list of [this.mobs, this.rocks]) for (const t of list) { if (t.gone > 0) continue; const f = far(o, t) - (wild(t) ? t.size * 32 : 10); if (f < d) { d = f; best = t; } } return best;
  }
  private fight(dt: number) {
    this.cd -= dt; if (this.cd > 0 || this.home) return; const t = this.near(this, REACH - 20); if (!t) return;
    this.cd = .42; this.lunge = 1; if (Math.abs(t.x - this.x) > 6) this.face = Math.sign(t.x - this.x); this.chomp(t, this.bite, 1, true);
  }
  private chomp(t: Mob | Rock, dmg: number, big: number, mine: boolean) {
    if (t.gone > 0) return; const rock = !wild(t); this.events.push({ t: 'bite', at: t, x: t.x, y: t.y, big, rock, mine });
    if (!wild(t)) { t.hp -= mine ? 1 : .5; if (t.hp <= 0) { t.gone = 34; this.events.push({ t: 'broke', x: t.x, y: t.y }); const v = 1 + Math.min(9, this.power(t.z)); this.spill(t, true, 3 + (this.has('dimetro') ? 1 : 0), v); } return; }
    t.hp -= dmg; if (!t.cross) { t.cross = true; t.cd = .5; }
    if (t.hp <= 0) this.beat(t);
  }
  private beat(m: Mob) {
    m.hp = 0; const e = this.power(m.z), v = worth(e); this.events.push({ t: 'beaten', mob: m });
    if (!m.boss) { m.gone = 15 + this.rnd() * 9; m.cross = false; m.wind = 0; this.spill(m, false, m.temper === 'shy' ? 2 : 3 + (this.rnd() < .4 ? 1 : 0), v); return; }
    m.gone = Infinity; this.spill(m, false, 16, v * 2); this.spill(m, true, 8, 2 + e); this.s.beat[m.z] = true; this.s.eggs.push(m.k); this.events.push({ t: 'egg', k: m.k });
    if (this.s.open < ZONES.length && m.z === this.s.open - 1) this.s.open++; this.events.push({ t: 'opened', z: m.z });
  }
  private spill(o: { x: number; y: number }, amber: boolean, n: number, v: number) {
    for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, d = 16 + this.rnd() * (n > 8 ? 90 : 34), p = { x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d * .8 }; this.inside(p, 12); this.drops.push({ id: this.id++, amber, v, ...p, age: 0, pull: false }); }
    if (this.drops.length > 140) this.drops.splice(0, this.drops.length - 140);
  }
  /** The pack: trot along behind, and pile in on whatever you're biting. */
  private stroll(dt: number) {
    const foe = this.home ? null : this.near(this, 105), v = speedOf(this.s.lv.legs);
    this.pals.forEach((p, i) => {
      p.cd -= dt; p.lunge = Math.max(0, p.lunge - dt * 4.5); const d = DINOS[p.k], big = stageOf(this.s.dinos[p.k] ?? 1);
      const row = Math.floor(i / 2) + 1, side = i % 2 ? 1 : -1; let tx = this.x - this.face * (26 + row * 46), ty = this.y + side * (24 + row * 11), stop = 8;
      if (foe) { const a = i * 1.05 + 2.3, r = (wild(foe) ? foe.size * 34 : 22) + 20; tx = foe.x + Math.cos(a) * r; ty = foe.y + Math.sin(a) * r * .7; stop = 12; }
      const gx = tx - p.x, gy = ty - p.y, g = Math.hypot(gx, gy); if (g > 700) { p.x = tx; p.y = ty; }
      if (g > stop) { const s = Math.min(g / dt, v * (g > 150 ? 1.5 : g > 45 ? 1.12 : .75)); p.x += gx / g * s * dt; p.y += gy / g * s * dt; p.moving = 1; if (Math.abs(gx) > 5) p.face = Math.sign(gx); } else { p.moving = 0; p.face = foe ? Math.sign(foe.x - p.x) || 1 : this.face; }
      if (!foe || p.cd > 0 || g > 46) return; p.cd = d.every * (.92 + this.rnd() * .16); p.lunge = 1;
      const dmg = this.bite * d.share * d.every / .42 * powerOf(this.s.dinos[p.k] ?? 1); const at = { x: foe.x, y: foe.y }; this.chomp(foe, dmg, .5 + big * .2, false);
      if (p.k === 'trike' && wild(foe) && !foe.boss) { foe.push = .16; foe.wind = 0; foe.cd = Math.max(foe.cd, .6); }
      if (p.k === 'stego') for (const m of this.mobs) if (m !== foe && !(m.gone > 0) && far(m, at) < 120) this.chomp(m, dmg * .7, .5, false);
    });
  }
  private wildlife(dt: number) {
    for (const m of this.mobs) {
      if (m.gone > 0) { m.gone -= dt; if (m.gone <= 0) { if (Math.abs(m.hy - this.y) < 520 && far({ x: m.hx, y: m.hy }, this) < 210) { m.gone = 2; continue; } Object.assign(m, { x: m.hx, y: m.hy, tx: m.hx, ty: m.hy, hp: m.max, gone: 0 }); } continue; }
      if (Math.abs(m.y - this.y) > 900) { if (m.cross || m.hp < m.max) { m.cross = false; m.hp = m.max; m.wind = 0; m.x = m.hx; m.y = m.hy; } continue; }
      const d = far(m, this), close = m.size * 32 + 34; m.moving = 0;
      const to = (x: number, y: number, v: number) => { const gx = x - m.x, gy = y - m.y, g = Math.hypot(gx, gy); if (g < 4) return true; m.x += gx / g * Math.min(g, v * dt); m.y += gy / g * Math.min(g, v * dt); m.moving = v > 60 ? 1 : .5; if (Math.abs(gx) > 3) m.face = Math.sign(gx); return false; };
      if (m.push > 0) { m.push -= dt; const g = d || 1; m.x += (m.x - this.x) / g * 230 * dt; m.y += (m.y - this.y) / g * 230 * dt; }
      else if (!m.cross) {
        if ((m.temper === 'snappy' && d < 150 || m.boss && d < 205) && !this.home) { m.cross = true; m.cd = .4; }
        m.hp = Math.min(m.max, m.hp + m.max * .12 * dt); m.rest -= dt;
        if (!m.boss && m.rest <= 0 && to(m.tx, m.ty, 34)) { m.rest = 1 + this.rnd() * 4; const a = this.rnd() * 6.283; m.tx = m.hx + Math.cos(a) * 60; m.ty = m.hy + Math.sin(a) * 45; }
      } else if (Math.hypot(m.x - m.hx, m.y - m.hy) > (m.boss ? 190 : 330) || d > 380 || this.home) { m.cross = false; m.wind = 0; m.tx = m.hx; m.ty = m.hy; m.rest = 0; if (m.boss) { m.x = m.hx; m.y = m.hy; } }
      else if (m.temper === 'shy') { m.cd -= dt; if (m.cd > -1.3) to(m.x + (m.x - this.x), m.y + (m.y - this.y), 96); else if (d > 140) m.cross = false; else if (m.cd < -2.2) m.cd = 0; }
      else if (m.wind > 0) {
        m.wind -= dt; if (m.wind > 0) continue; m.cd = m.boss ? 1.5 : 1.05;
        if (m.boss) { this.events.push({ t: 'slam', x: m.x, y: m.y }); if (d < SLAM) this.ouch(m); } else if (d < close + 22) this.ouch(m);
      } else { m.cd -= dt; if (Math.abs(this.x - m.x) > 6) m.face = Math.sign(this.x - m.x); if (d > close) to(this.x, this.y, m.boss ? 62 : 112); if (d < (m.boss ? SLAM - 20 : close + 6) && m.cd <= 0) m.wind = m.boss ? 1.15 : .45; }
      this.inside(m, m.size * 24);
    }
    for (let i = 0; i < this.mobs.length; i++) for (let j = i + 1; j < this.mobs.length; j++) { const a = this.mobs[i], b = this.mobs[j]; if (a.z !== b.z || a.gone > 0 || b.gone > 0) continue; const d = far(a, b), want = (a.size + b.size) * 24; if (d < want && d > .1) { const k = (want - d) / d * .08; if (!a.boss) { a.x += (a.x - b.x) * k; a.y += (a.y - b.y) * k; } if (!b.boss) { b.x += (b.x - a.x) * k; b.y += (b.y - a.y) * k; } } }
  }
  private ouch(m: Mob) {
    this.hearts -= m.hit * (this.has('ankylo') ? .72 : 1); this.calmFor = 0; this.events.push({ t: 'ouch', boss: m.boss });
    if (this.hearts <= 0) { this.hearts = 0; this.out = 1.5; this.moving = 0; this.mobs.forEach(o => { o.cross = false; o.wind = 0; o.tx = o.hx; o.ty = o.hy; }); this.events.push({ t: 'dizzy' }); }
  }
  private collect(dt: number) {
    const reach = this.has('ptero') ? 165 : 82; this.told -= dt;
    for (const d of this.drops) {
      d.age += dt; if (d.age < .35) continue; const f = far(d, this), full = !d.amber && this.s.stack.length >= this.room;
      if (full) { d.pull = false; if (f < 40 && this.told <= 0) { this.told = 6; this.events.push({ t: 'full' }); } continue; }
      if (f < reach) d.pull = true; if (!d.pull) continue; const s = Math.min(f, (260 + d.age * 160) * dt); if (f > .1) { d.x += (this.x - d.x) / f * s; d.y += (this.y - d.y) / f * s; }
      if (f < 24) { d.v ||= 1; d.age = 1e9; if (d.amber) this.s.amber += d.v; else this.s.stack.push(d.v); this.events.push({ t: 'got', amber: d.amber, x: d.x, y: d.y }); }
    }
    this.drops = this.drops.filter(d => d.age < 90);
    for (const p of this.puffs) if (!(p.gone > 0) && Math.abs(p.y - this.y) < 26 && Math.abs(p.x - this.x) < 27) { p.gone = 22 + this.rnd() * 10; this.events.push({ t: 'puff', x: p.x, y: p.y }); if (this.rnd() < .12) this.spill(p, true, 1, 1 + Math.min(9, this.power(p.z))); }
    for (const e of this.eggs) if (far(e, this) < 44) { this.eggs = this.eggs.filter(o => o !== e); this.s.found.push(e.id); this.s.eggs.push(e.k); this.events.push({ t: 'egg', k: e.k }); break; }
  }
  private chores(dt: number, push: number) {
    this.banking -= dt; if (this.banking <= 0) {
      if (this.s.stack.length) { this.banking = Math.min(.05, 1.4 / this.s.stack.length); this.s.meat += this.s.stack.pop()!; this.events.push({ t: 'bank', left: this.s.stack.length }); }
      else if (this.s.eggs.length) { this.banking = .25; this.s.nest.push({ k: this.s.eggs.shift()!, cracks: 0 }); this.events.push({ t: 'nested' }); }
    }
    const pad = PAD_IDS.find(p => Math.hypot(PADS[p].x - this.x, (PADS[p].y - this.y) * 1.25) < PAD_R) ?? null;
    if (pad !== this.on) { this.on = pad; this.dwell = 0; } if (!pad) return;
    this.dwell += push > .1 ? dt * .35 : dt; if (this.dwell < .22) return; this.dwell -= .05; this.pay(pad);
  }
  private pay(p: Pad) {
    const s = this.s, cost = this.cost(p), purse = p === 'egg' ? 'amber' : 'meat'; if (!cost || s[purse] < 1) return;
    const n = Math.min(s[purse], cost - s.paid[p], Math.max(1, Math.ceil(cost / 18))); s[purse] -= n; s.paid[p] += n; this.events.push({ t: 'pay', pad: p }); if (s.paid[p] < cost) return;
    s.paid[p] = 0; this.dwell = -.55; if (p === 'egg') { s.laid++; s.nest.push({ k: this.lay(), cracks: 0 }); } else { const was = this.maxHearts; s.lv[p]++; this.hearts += this.maxHearts - was; } this.events.push({ t: 'level', pad: p });
  }
  /** The next egg is one of the kinds from lands you've seen, leaning toward the ones with growing left to do. */
  private lay(): Kind {
    const known = KINDS.filter(k => (this.s.dinos[k] ?? 0) > 0 || ZONES.slice(0, this.s.open).some(z => z.eggs.includes(k))), due = (k: Kind) => (this.s.dinos[k] ?? 0) + this.s.nest.filter(e => e.k === k).length + this.s.eggs.filter(e => e === k).length;
    const least = Math.min(...known.map(due)), pool = known.filter(k => due(k) <= least + 1); return pool[Math.floor(this.rnd() * pool.length)];
  }
  /** One tap on an egg in the nest. The third one hatches it. */
  crack(i: number): { k: Kind; stage: number; first: boolean; grew: boolean } | null {
    const e = this.s.nest[i]; if (!e || ++e.cracks < 3) return null; this.s.nest.splice(i, 1);
    const was = this.s.dinos[e.k] ?? 0, now = this.s.dinos[e.k] = was + 1; if (!was && this.s.pack.length < packRoom(this.s.open)) { this.s.pack.push(e.k); this.gather(); const p = this.pals.at(-1)!; p.x = NEST.x; p.y = NEST.y; }
    return { k: e.k, stage: stageOf(now), first: !was, grew: !!was && stageOf(now) > stageOf(was) };
  }
  toggle(k: Kind) { const s = this.s; if (s.pack.includes(k)) s.pack = s.pack.filter(o => o !== k); else if (s.dinos[k] && s.pack.length < packRoom(s.open)) s.pack.push(k); else return false; this.gather(); return true; }
  /** -1 is home. */
  go(z: number) { this.x = 0; this.y = z < 0 ? -10 : -HOME - z * ZH - 60; this.pals.forEach((p, i) => { p.x = this.x + (i % 2 ? 40 : -40); p.y = this.y + 30 + i * 8; }); this.drops.forEach(d => { d.pull = false; }); this.mobs.forEach(m => { if (m.cross) { m.cross = false; m.wind = 0; } }); this.events.push({ t: 'moved' }); }
  get done() { return this.s.beat.every(Boolean); }
  nextSeason() { this.s.season++; this.s.beat = ZONES.map(() => false); this.s.found = []; this.fill(); this.go(-1); }
  /** What the others foraged while you were away. A full larder run takes eight hours. */
  forage(seconds: number) { const n = Object.keys(this.s.dinos).length, got = Math.floor(n * 10 * Math.min(1, seconds / 28800)) * worth(this.power(this.s.open - 1)); this.s.meat += got; return got; }
}

// Draws a match-3 board, handles touch on it and plays back the steps of each turn.
import Phaser from 'phaser';
import { ringOut } from '../../core/bubbles.ts';
import { buzz } from '../../core/feel.ts';
import { calm } from '../../core/store.ts';
import { CELL, JUICE, textureOf } from './art.ts';
import * as L from './logic.ts';
import { snd } from './sound.ts';

type Img = Phaser.GameObjects.Image;
export interface Host { board: L.Board; turn(steps: L.Step[] | null): void; goalAt(n: number): { x: number; y: number } | null; arrived(goal: number): void; digging: boolean; dug(): void }
const POWER_TINT = [0xffffff, 0xd8ee6a, 0xffffff, 0xff9a3c, 0xffd23f, 0xffffff];

export class BoardView {
  readonly box: Phaser.GameObjects.Container;
  busy = false; cursor = -1;
  private held = -1; private from = { x: 0, y: 0 }; private slid = 0; private picked = false;
  private queued: [number, number] | null = null;
  private sprites = new Map<number, Img>();
  private weeds: (Img | null)[] = []; private crates: (Img | null)[] = []; private vines: (Img | null)[] = []; private critters: Img[] = [];
  private under: Phaser.GameObjects.Container; private pieces: Phaser.GameObjects.Container; private over: Phaser.GameObjects.Container;
  private soil: Phaser.GameObjects.Graphics; private mark: Phaser.GameObjects.Graphics;
  private juice: Phaser.GameObjects.Particles.ParticleEmitter; private leaves: Phaser.GameObjects.Particles.ParticleEmitter;
  private falling: { ways: { s: Img; path: L.Way[]; k: number; fresh: boolean }[]; tick: number; v: number; ticks: number; done: () => void } | null = null;
  private idle = 0; private hinted: number[] = []; private chain = 0; private dead = false; private soft = 0;
  private scene: Phaser.Scene; private host: Host;

  constructor(scene: Phaser.Scene, host: Host) {
    this.scene = scene; this.host = host;
    this.box = scene.add.container(0, 0).setDepth(20);
    this.soil = scene.add.graphics(); this.mark = scene.add.graphics(); this.under = scene.add.container(); this.pieces = scene.add.container(); this.over = scene.add.container();
    this.juice = scene.add.particles(0, 0, 'dot', { emitting: false, speed: { min: 70, max: 260 }, lifespan: { min: 280, max: 560 }, scale: { start: .42, end: 0 }, gravityY: 620 });
    this.leaves = scene.add.particles(0, 0, 'og-petal', { emitting: false, speed: { min: 50, max: 190 }, lifespan: { min: 450, max: 900 }, rotate: { min: 0, max: 360 }, scale: { start: .75, end: .1 }, gravityY: 300 });
    this.box.add([this.soil, this.under, this.pieces, this.mark, this.juice, this.leaves, this.over]);
    this.build();
  }
  destroy() { this.dead = true; this.falling = null; this.scene.tweens.killTweensOf([...this.sprites.values(), ...this.critters]); this.box.destroy(); }
  private get b() { return this.host.board; }
  private at(i: number) { return { x: (i % this.b.w - (this.b.w - 1) / 2) * CELL, y: (Math.floor(i / this.b.w) - (this.b.h - 1) / 2) * CELL }; }
  place(x: number, y: number, w: number, h: number) { const s = Math.min(w / (this.b.w * CELL + 26), h / (this.b.h * CELL + 26), 1.15); this.box.setPosition(x + w / 2, y + h / 2).setScale(s); }
  private local(x: number, y: number) { return { x: (x - this.box.x) / this.box.scale, y: (y - this.box.y) / this.box.scale }; }
  private cellAt(x: number, y: number) {
    const p = this.local(x, y), cx = Math.floor(p.x / CELL + this.b.w / 2), cy = Math.floor(p.y / CELL + this.b.h / 2);
    return cx < 0 || cy < 0 || cx >= this.b.w || cy >= this.b.h || this.b.cells[cy * this.b.w + cx].hole ? -1 : cy * this.b.w + cx;
  }

  // ---- drawing the whole board
  build() {
    this.under.removeAll(true); this.pieces.removeAll(true); this.over.removeAll(true); this.sprites.clear(); this.weeds = []; this.crates = []; this.vines = []; this.critters = [];
    const b = this.b, g = this.soil.clear(), H = CELL / 2;
    const each = (f: (x: number, y: number, i: number) => void) => b.cells.forEach((c, i) => { if (!c.hole) { const p = this.at(i); f(p.x, p.y, i); } });
    // each layer is one shape: rounded cells, with the seams between neighbours filled in
    const slab = (col: number, up: number, down: number, side: number, r: number) => {
      g.fillStyle(col); each((x, y) => g.fillRoundedRect(x - H - side, y - H - up, CELL + side * 2, CELL + up + down, r));
      each((x, y, i) => {
        if ((i + 1) % b.w && !b.cells[i + 1].hole) g.fillRect(x, y - H - up, CELL, CELL + up + down);
        if (b.cells[i + b.w] && !b.cells[i + b.w].hole) g.fillRect(x - H - side, y, CELL + side * 2, CELL);
      });
    };
    slab(0x123c2e, -4, 20, 11, 16); slab(0xb9743c, 11, 13, 11, 16); slab(0xe9b27c, 11, 9, 11, 16); slab(0x4a2c24, 3, 3, 3, 9);
    each((x, y, i) => { g.fillStyle((i % b.w + Math.floor(i / b.w)) % 2 ? 0x68443a : 0x5d3b32).fillRoundedRect(x - H + 1.5, y - H + 1.5, CELL - 3, CELL - 3, 9); });
    b.critters.forEach(c => { const p = this.at(c.y * b.w + c.x), s = this.scene.add.image(p.x + (c.w - 1) * H, p.y + (c.h - 1) * H, 'og-c' + c.w + c.h).setVisible(!c.found); this.fit(s, .92); this.critters.push(s); this.under.add(s); });
    b.cells.forEach((c, i) => { this.setWeed(i, c.weed); this.setCrate(i, c.crate); this.vines[i] = c.vine ? this.tile('og-vine', i, this.over) : null; if (c.piece) this.add(c.piece, i); });
  }
  private fit(s: Img, k = 1) { s.setScale(k / this.res); return s; }                 // textures are painted above their size
  private get res() { return this.scene.textures.get('og-k0').getSourceImage().width / (CELL + 8); }
  private tile(key: string, i: number, into: Phaser.GameObjects.Container) { const p = this.at(i), s = this.fit(this.scene.add.image(p.x, p.y, key)); into.add(s); return s; }
  private setWeed(i: number, n: number) { this.weeds[i]?.destroy(); this.weeds[i] = n ? this.tile('og-weed' + n, i, this.under) : null; }
  private setCrate(i: number, n: number) { this.crates[i]?.destroy(); this.crates[i] = n ? this.tile('og-crate' + n, i, this.over) : null; }
  private add(p: L.Piece, i: number) { const s = this.tile(textureOf(p), i, this.pieces); this.sprites.set(p.id, s); return s; }
  private pieceAt(i: number) { const p = this.b.cells[i]?.piece; return p ? this.sprites.get(p.id) : undefined; }

  // ---- touch: a piece follows the finger, and its neighbour makes room
  press(x: number, y: number) {
    const i = this.cellAt(x, y); this.cursor = -1; this.calmDown(); if (i < 0) return;
    this.held = i; this.from = this.local(x, y); this.slid = -1;
    if (this.busy) return;
    if (this.host.digging) { this.held = -1; const s = L.dig(this.b, i); if (s) { snd.dig(); this.host.dug(); this.run(s); } else this.wobble(i); return; }
    const s = this.pieceAt(i); if (!s) return;
    snd.pluck(); buzz(6); this.scene.tweens.killTweensOf(s); this.pieces.bringToTop(s);
    this.scene.tweens.add({ targets: s, scale: 1.16 / this.res, duration: 110, ease: 'Back.easeOut' });
  }
  move(x: number, y: number) {
    if (this.held < 0) return;
    const p = this.local(x, y), dx = p.x - this.from.x, dy = p.y - this.from.y, across = Math.abs(dx) > Math.abs(dy), d = across ? dx : dy, w = this.b.w;
    const cx = this.held % w, j = Math.abs(d) < 3 || (across && (cx + Math.sign(d) < 0 || cx + Math.sign(d) >= w)) ? -1 : this.held + Math.sign(d) * (across ? 1 : w);
    if (this.busy) { if (Math.abs(d) > CELL * .4 && j >= 0) { this.queued = [this.held, j]; this.held = -1; } return; }
    if (this.slid >= 0 && this.slid !== j) this.home(this.slid);
    this.slid = j;
    const s = this.pieceAt(this.held), o = this.at(this.held), other = L.loose(this.b.cells[j]) ? this.pieceAt(j) : undefined; if (!s) return;
    if (!L.loose(this.b.cells[this.held])) { s.setPosition(o.x + Math.sign(d) * Math.min(4, Math.abs(d) * .1), o.y); return; }
    const pull = other ? Phaser.Math.Clamp(d, -CELL, CELL) : Phaser.Math.Clamp(d * .15, -7, 7);
    s.setPosition(o.x + (across ? pull : 0), o.y + (across ? 0 : pull));
    if (other) { const q = this.at(j); other.setPosition(q.x - (across ? pull : 0), q.y - (across ? 0 : pull)); if (Math.abs(d) > CELL * .55) this.commit(j); }
  }
  release() {
    const i = this.held; if (i < 0) return;
    if (this.busy) { this.held = -1; return; }
    const s = this.pieceAt(i), o = this.at(i), gone = s ? Math.hypot(s.x - o.x, s.y - o.y) : 0;
    if (this.slid >= 0 && gone > CELL * .24) { this.commit(this.slid); return; }
    this.held = -1; this.home(i); if (this.slid >= 0) this.home(this.slid);
    if (gone < 5) { const steps = L.tap(this.b, i); if (steps) this.run(steps); }
  }
  private commit(j: number) { const i = this.held; this.held = -1; this.slid = -1; this.trySwap(i, j); }
  private trySwap(i: number, j: number) {
    const a = this.pieceAt(i), c = this.pieceAt(j); if (!a || !c || !L.near(this.b, i, j)) { this.home(i); return; }
    const steps = L.swap(this.b, i, j), A = this.at(i), C = this.at(j), T = this.scene.tweens;
    T.killTweensOf([a, c]); this.busy = true; snd.slide();
    const go = (s: Img, p: { x: number; y: number }, then?: () => void) => T.add({ targets: s, x: p.x, y: p.y, scale: 1 / this.res, duration: 90, ease: 'Quad.easeOut', onComplete: then });
    if (steps) { go(c, A); go(a, C, () => this.run(steps)); return; }
    go(c, A); go(a, C, () => { snd.back(); buzz(10); go(c, C); go(a, A, () => { this.busy = false; }); });
  }
  private home(i: number) { const s = this.pieceAt(i); if (!s) return; const p = this.at(i); this.scene.tweens.killTweensOf(s); this.scene.tweens.add({ targets: s, x: p.x, y: p.y, scale: 1 / this.res, angle: 0, duration: 200, ease: 'Back.easeOut' }); }
  private wobble(i: number) { const s = this.crates[i] ?? this.pieceAt(i); snd.back(); if (s) this.scene.tweens.add({ targets: s, angle: 7, duration: 50, yoyo: true, repeat: 2, onComplete: () => s.setAngle(0) }); }
  key(k: string) {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.b.w, ArrowDown: this.b.w }[k], n = this.b.cells.length;
    if (d) {
      if (this.cursor < 0) { this.cursor = this.b.cells.findIndex(c => !c.hole); return true; }
      if (this.picked) { if (!this.busy) { this.picked = false; const j = this.cursor + d; if (L.near(this.b, this.cursor, j) && L.loose(this.b.cells[this.cursor]) && L.loose(this.b.cells[j])) { this.trySwap(this.cursor, j); this.cursor = j; } } return true; }
      let j = this.cursor + d; while (j >= 0 && j < n && this.b.cells[j].hole) j += d;
      if (j >= 0 && j < n && (Math.abs(d) > 1 || Math.floor(j / this.b.w) === Math.floor(this.cursor / this.b.w))) this.cursor = j; return true;
    }
    if ((k === 'Enter' || k === ' ') && this.cursor >= 0 && !this.busy) {
      if (this.host.digging) { const s = L.dig(this.b, this.cursor); if (s) { snd.dig(); this.host.dug(); this.run(s); } }
      else if (this.picked) { this.picked = false; const s = L.tap(this.b, this.cursor); if (s) this.run(s); } else this.picked = true;
      return true;
    }
    return false;
  }

  // ---- hints
  hint() { this.calmDown(); const m = L.moves(this.b)[0]; if (!m || this.busy) return; this.hinted = m.cells; snd.pluck(); this.nudge(); }
  private nudge() {
    for (const i of this.hinted) { const s = this.pieceAt(i); if (s) this.scene.tweens.add({ targets: s, scale: 1.14 / this.res, duration: 330, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' }); }
  }
  private calmDown() { this.idle = 0; if (!this.hinted.length) return; for (const i of this.hinted) if (!this.busy) this.home(i); this.hinted = []; }

  // ---- playing a turn
  run(steps: L.Step[]) { this.host.turn(steps); void this.play(steps); }
  async play(steps: L.Step[], last = true) {
    this.busy = true; this.calmDown(); this.chain = 0;
    for (const s of steps) {
      if (this.dead) return;
      if (s.type === 'clear') await this.clear(s); else if (s.type === 'fall') await this.fall(s); else if (s.type === 'exit') await this.exit(s);
      else if (s.type === 'gift') await this.gift(s); else await this.shuffled();
    }
    if (this.dead || !last) return;
    this.busy = false; const q = this.queued; this.queued = null; this.host.turn(null);
    if (q && !this.busy && !L.isWon(this.b) && q.every(i => L.loose(this.b.cells[i]))) this.trySwap(q[0], q[1]);
  }
  wait(s: number) { return new Promise<void>(r => { this.scene.time.delayedCall(s * 1000, r); }); }
  private later(s: number, f: () => void) { if (s <= 0) f(); else this.scene.time.delayedCall(s * 1000, () => { if (!this.dead) f(); }); }
  private burst(i: number, col: number, n: number) { if (calm.matches) n = Math.ceil(n / 3); const p = this.at(i); this.juice.setParticleTint(col); this.juice.explode(n, p.x, p.y); }
  private scatter(i: number, col: number, n: number) { if (calm.matches) n = Math.ceil(n / 3); const p = this.at(i); this.leaves.setParticleTint(col); this.leaves.explode(n, p.x, p.y); }

  private clear(s: L.Clear) {
    const T = this.scene.tweens, merged = new Set(s.made.flatMap(m => m.from)); let end = .17;
    const plain = s.pops.filter(p => !p.piece.p && p.at === 0).length;
    if (plain && !s.blasts.length || plain >= 3) { snd.match(this.chain, plain); buzz(10 + Math.min(20, plain * 2)); } this.chain++;
    for (const b of s.beams) {
      const o = this.at(b.from), g = this.scene.add.graphics(); this.box.add(g); this.flash(b.from, 2.2); end = Math.max(end, .3 + b.to.length * .035);
      b.to.forEach((i, n) => this.later(n * .035, () => { const p = this.at(i), sp = this.sprites.get(s.pops.find(o => o.i === i)?.piece.id ?? -1); snd.beam(n); buzz(5); g.lineStyle(5, JUICE[n % JUICE.length], .85).lineBetween(o.x, o.y, p.x, p.y); if (sp) T.add({ targets: sp, scale: 1.2 / this.res, angle: 14, duration: 90, yoyo: true }); }));
      T.add({ targets: g, alpha: 0, delay: b.to.length * 35 + 180, duration: 160, onComplete: () => g.destroy() });
    }
    for (const b of s.blasts) { end = Math.max(end, b.at + .14 + b.r * .035); this.later(b.at, () => this.boom(b.i, b.r)); }
    s.pops.forEach(p => {
      const sp = this.sprites.get(p.piece.id); this.sprites.delete(p.piece.id); if (!sp) return; end = Math.max(end, p.at + .14);
      this.later(p.at, () => {
        T.killTweensOf(sp);
        if (p.piece.p) { sp.destroy(); return; }
        const col = JUICE[p.piece.k]; this.burst(p.i, col, 6);
        if (p.at > 0 && this.scene.time.now - this.soft > 38) { this.soft = this.scene.time.now; snd.weed(); }
        const to = p.goal >= 0 ? this.host.goalAt(p.goal) : null, m = merged.has(p.i) ? s.made.find(q => q.from.includes(p.i)) : undefined;
        if (to) this.flyTo(sp, to, p.goal);
        else if (m) { const q = this.at(m.i); T.add({ targets: sp, x: q.x, y: q.y, scale: .4 / this.res, alpha: .5, duration: 130, ease: 'Quad.easeIn', onComplete: () => sp.destroy() }); }
        else T.chain({ targets: sp, tweens: [{ scaleX: 1.24 / this.res, scaleY: 1.1 / this.res, duration: 55, ease: 'Quad.easeOut' }, { scaleX: 0, scaleY: 0, duration: 95, ease: 'Quad.easeIn' }], onComplete: () => sp.destroy() });
      });
    });
    s.made.forEach(m => this.later(.1, () => {
      const old = [...this.sprites].filter(([id]) => id !== m.piece.id && m.from.length === 1 && this.near(id, m.i)); old.forEach(([id, o]) => { this.sprites.delete(id); o.destroy(); });
      const sp = this.add(m.piece, m.i); sp.setScale(0); snd.grow(m.piece.p); this.flash(m.i, 1.1 + m.piece.p * .15); T.add({ targets: sp, scale: 1 / this.res, duration: 260, ease: 'Back.easeOut', easeParams: [2.6] });
    }));
    if (s.made.length) end = Math.max(end, .3);
    s.weeds.forEach(w => this.later(w.at, () => { this.setWeed(w.i, w.left); this.scatter(w.i, 0x7cc262, 7); snd.weed(); }));
    s.crates.forEach(c => this.later(c.at, () => { this.setCrate(c.i, c.left); this.burst(c.i, 0xd3904f, 9); snd.crate(); buzz(14); const k = this.crates[c.i]; if (k) T.add({ targets: k, angle: 6, duration: 45, yoyo: true, repeat: 1, onComplete: () => k.setAngle(0) }); }));
    s.vines.forEach(v => this.later(v.at, () => { this.vines[v.i]?.destroy(); this.vines[v.i] = null; this.scatter(v.i, 0x5fb552, 6); snd.vine(); }));
    if (s.found.length) end += .1;
    s.found.forEach((n, k) => this.later(end - .05 + k * .15, () => {
      const c = this.critters[n], g = this.b.goals.findIndex(o => o.type === 'critter'); snd.found(); buzz([12, 40, 12]); this.under.remove(c); this.box.add(c);
      T.add({ targets: c, y: c.y - 30, scale: 1.2 / this.res, duration: 260, ease: 'Back.easeOut', onComplete: () => { const to = this.host.goalAt(g); if (to) this.flyTo(c, to, g, 420); else c.destroy(); } });
    }));
    return this.wait(end);
  }
  private near(id: number, i: number) { const s = this.sprites.get(id)!, p = this.at(i); return Math.hypot(s.x - p.x, s.y - p.y) < 8; }
  private flyTo(s: Img, to: { x: number; y: number }, goal: number, ms = 380) {
    const p = this.local(to.x, to.y), x0 = s.x, y0 = s.y, bend = (Math.random() - .5) * 140, k0 = s.scale, o = { t: 0 }; s.parentContainer?.remove(s); this.box.add(s);
    this.scene.tweens.add({ targets: o, t: 1, duration: ms + Math.random() * 130, ease: 'Sine.easeIn', onUpdate: () => { const t = o.t, u = 1 - t; s.setPosition(x0 * u + p.x * t + Math.sin(t * Math.PI) * bend, y0 * u + p.y * t).setScale(k0 * (1.1 - t * .6)); },
      onComplete: () => { s.destroy(); if (this.dead) return; if (this.scene.time.now - this.soft > 30) { this.soft = this.scene.time.now; snd.chip(); } this.host.arrived(goal); } });
  }
  private flash(i: number, k: number) { const p = this.at(i), g = this.scene.add.image(p.x, p.y, 'og-glow').setScale(k * .4 / this.res); this.box.add(g); this.scene.tweens.add({ targets: g, scale: k / this.res, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => g.destroy() }); }
  private boom(i: number, r: number) {
    const p = this.at(i), big = Math.min(r, 6); snd.boom(big); buzz(20 + big * 14); this.flash(i, .9 + big * .75);
    ringOut(this.scene, this.box.x + p.x * this.box.scale, this.box.y + p.y * this.box.scale, (big + .3) * CELL * this.box.scale * .72, 40, POWER_TINT[Math.min(4, r)]);
    this.scatter(i, 0xffe9a8, 5 + big * 4); if (!calm.matches) this.scene.cameras.main.shake(90 + big * 35, .0012 * big);
  }
  private fall(s: Extract<L.Step, { type: 'fall' }>) {
    return new Promise<void>(done => {
      const ways = s.ways.map(w => {
        const a = w.path[0], i = Math.max(0, a.y) * this.b.w + a.x, sp = this.sprites.get(w.piece.id) ?? this.add(w.piece, i); this.scene.tweens.killTweensOf(sp);
        if (w.fresh) sp.setAlpha(0).setPosition(this.at(i).x, (a.y - (this.b.h - 1) / 2) * CELL); sp.setScale(1 / this.res).setAngle(0); return { s: sp, path: w.path, k: 0, fresh: w.fresh };
      });
      this.falling = { ways, tick: 0, v: 5, ticks: s.ticks, done };
    });
  }
  private drop(dt: number) {
    const f = this.falling; if (!f) return;
    f.v = Math.min(21, f.v + 62 * dt); f.tick += f.v * dt; let landed = 0; const ox = (this.b.w - 1) / 2, oy = (this.b.h - 1) / 2;
    f.ways = f.ways.filter(w => {
      while (w.k < w.path.length - 2 && f.tick >= w.path[w.k + 1].t) w.k++;
      const a = w.path[w.k], b = w.path[w.k + 1], t = Phaser.Math.Clamp((f.tick - a.t) / (b.t - a.t), 0, 1);
      w.s.setPosition((a.x + (b.x - a.x) * t - ox) * CELL, (a.y + (b.y - a.y) * t - oy) * CELL); if (w.fresh) w.s.setAlpha(Math.min(1, Math.max(0, (f.tick - w.path[0].t) * 1.4)));
      if (w.k < w.path.length - 2 || t < 1) return true;
      w.s.setAlpha(1); landed++; const y = w.s.y;
      if (!calm.matches) this.scene.tweens.add({ targets: w.s, scaleX: 1.12 / this.res, scaleY: .86 / this.res, y: y + 4, duration: 60, yoyo: true, ease: 'Quad.easeOut', onComplete: () => { w.s.setScale(1 / this.res); w.s.y = y; } });
      return false;
    });
    if (landed && this.scene.time.now - this.soft > 45) { this.soft = this.scene.time.now; snd.land(); }
    if (!f.ways.length) { this.falling = null; this.later(.05, f.done); }
  }
  private exit(s: Extract<L.Step, { type: 'exit' }>) {
    snd.found(); buzz(20);
    for (const o of s.out) { const sp = this.sprites.get(o.piece.id); this.sprites.delete(o.piece.id); if (!sp) continue; const to = this.host.goalAt(o.goal); this.flash(o.i, 1.6); if (to) this.flyTo(sp, to, o.goal, 480); else sp.destroy(); }
    return this.wait(.16);
  }
  private async gift(s: Extract<L.Step, { type: 'gift' }>) {
    const old = this.sprites.get(s.was.id), p = this.at(s.i), top = -this.b.h / 2 * CELL - 60; this.sprites.delete(s.was.id); snd.water();
    const sp = this.add(s.piece, s.i).setPosition(p.x, top); this.pieces.bringToTop(sp);
    await new Promise<void>(r => { this.scene.tweens.add({ targets: sp, y: p.y, duration: 380, ease: 'Quad.easeIn', onComplete: () => r() }); });
    if (this.dead) return; old?.destroy(); this.flash(s.i, 2.4); snd.grow(3); buzz(25); this.scene.tweens.add({ targets: sp, scaleX: 1.25 / this.res, scaleY: .8 / this.res, duration: 80, yoyo: true });
  }
  private async shuffled() {
    snd.mix(); buzz([8, 30, 8]); const T = this.scene.tweens;
    this.b.cells.forEach((c, i) => {
      if (!c.piece) return; const s = this.sprites.get(c.piece.id) ?? this.add(c.piece, i), p = this.at(i); s.setTexture(textureOf(c.piece)); T.killTweensOf(s);
      T.chain({ targets: s, tweens: [{ x: s.x * .35, y: s.y * .35, scale: .8 / this.res, duration: 190, ease: 'Quad.easeIn' }, { x: p.x, y: p.y, scale: 1 / this.res, duration: 280, ease: 'Back.easeOut' }] });
    });
    await this.wait(.52);
  }

  update(dt: number) {
    this.drop(dt); const g = this.mark.clear();
    if (!this.busy && this.held < 0) { this.idle += dt; if (this.idle > 9 && !calm.matches) { this.idle = 0; this.hinted = L.moves(this.b)[0]?.cells ?? []; this.nudge(); } }
    if (this.cursor >= 0) { const p = this.at(this.cursor); g.lineStyle(4, this.picked ? 0xffd21f : 0xffffff).strokeRoundedRect(p.x - 31, p.y - 31, 62, 62, 10); }
    if (this.host.digging) { const a = .35 + Math.sin(this.scene.time.now / 220) * .2; this.b.cells.forEach((c, i) => { if (c.hole) return; const p = this.at(i); g.lineStyle(2.5, 0xffd21f, a).strokeRoundedRect(p.x - 30, p.y - 30, 60, 60, 9); }); }
  }
}

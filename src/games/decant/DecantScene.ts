// Decant: pour bath oils between bottles until each bottle holds a single colour.
import Phaser from 'phaser';
import { BUBBLE, Popper, makeBubbleTextures, ringOut } from '../../core/bubbles.ts';
import { buzz, sfx } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { Bottle, OILS, makeBottleTextures } from './Bottle.ts';
import { LIP, TALL, tiltFor } from './glass.ts';
import * as L from './logic.ts';

type Past = { from: number; to: number; n: number } | { snap: L.Board; extra: boolean };
interface Progress { best: number; n: number; board: L.Board | null; past: Past[]; extra: boolean }
interface Flight {
  src: Bottle; dst: Bottle; n: number; t: number; rate: number; dir: number; v0: number; moved: number; stage: 0 | 1 | 2; from: { x: number; y: number };
  sound: { fill(v: number): void; stop(): void } | null; land: () => void;
}
export const progress = () => load<Progress>('decant', { best: 1, n: 1, board: null, past: [], extra: false });
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

export class DecantScene extends Phaser.Scene {
  level = 1; best = 1; extraUsed = false; won = false;
  board!: L.Board;
  private past: Past[] = [];
  private bottles: Bottle[] = [];
  private flights: Flight[] = [];
  private picked = -1; private pressed = -1; private hintPair: number[] = [];
  private plan: L.Move[] = [];           // the rest of the solution being hinted, so that hints never go in circles
  private shelves!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Graphics;
  private popper!: Popper; private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private floaters: Phaser.GameObjects.Image[] = [];
  private W = 0; private H = 0; private res = 0; private cursor = -1;
  constructor() { super('decant'); }

  create() {
    makeBubbleTextures(this);
    this.bottles = []; this.flights = []; this.floaters = []; this.picked = this.pressed = this.cursor = -1; this.hintPair = []; this.res = 0;
    this.shelves = this.add.graphics().setDepth(0); this.glow = this.add.graphics().setDepth(60);
    this.popper = new Popper(this, 90);
    this.drops = this.add.particles(0, 0, 'dot', { emitting: false, speed: { min: 40, max: 130 }, angle: { min: 220, max: 320 }, lifespan: 380, scale: { start: .2, end: .04 }, gravityY: 520 }).setDepth(70);
    const repaint = () => this.bottles.forEach(b => b.draw()); this.game.events.on('settings', repaint); this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off('settings', repaint));
    const p = progress(); this.best = p.best;
    this.open(p.n, p.board, p.past, p.extra);
    cssCamera(this, (w, h) => { this.W = w; this.H = h; this.layout(false); });
    this.input.on('pointerdown', (q: Phaser.Input.Pointer) => this.press(q.worldX, q.worldY));
    this.input.on('pointermove', (q: Phaser.Input.Pointer) => { if (q.isDown) this.popFloater(q.worldX, q.worldY); });
    this.input.on('pointerup', (q: Phaser.Input.Pointer) => { const i = this.hit(q.worldX, q.worldY), from = this.pressed; this.pressed = -1; if (i >= 0 && from >= 0 && i !== from && this.picked === from) this.tap(i); });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.flights.forEach(f => f.sound?.stop()); this.flights = []; });
  }

  // ---- levels
  open(n: number, board: L.Board | null = null, past: Past[] = [], extra = false) {
    this.finishFlights(); this.clearFloaters();
    this.level = n; this.board = board ?? L.makeLevel(n); this.past = past; this.extraUsed = extra; this.won = false; this.picked = -1; this.hintPair = []; this.plan = [];
    this.rebuild(); this.store(); this.changed();
    if (L.isWon(this.board)) this.celebrate();      // reopened on a finished board
  }
  next() { this.open(this.level + 1); }
  restart() {
    if (this.won || !this.past.length) return;
    this.finishFlights(); const snap = { snap: L.copy(this.board), extra: this.extraUsed };
    this.board = L.makeLevel(this.level); this.extraUsed = false; this.past.push(snap); this.picked = -1; this.hintPair = []; this.plan = []; sfx.set(); this.rebuild(); this.store(); this.changed();
  }
  private rebuild() {
    this.bottles.forEach(b => { this.tweens.killTweensOf([b, b.cork, b.seal]); b.destroy(); });
    this.bottles = this.board.bottles.map(() => new Bottle(this)); this.res = 0;
    if (this.W) this.layout(false);
    this.bottles.forEach((b, i) => b.setUnits(this.board.bottles[i], this.board.hid[i])); this.dress(false);
  }
  private store() { save('decant', { best: this.best, n: this.level, board: this.board, past: this.past.slice(-150), extra: this.extraUsed } satisfies Progress); }
  private changed(note = '') { this.game.events.emit('decant', { note }); }
  get canUndo() { return this.past.length > 0 && !this.won; }

  // ---- placing things
  private layout(glide: boolean) {
    const top = (document.getElementById('decant-top')?.getBoundingClientRect().bottom ?? 90) + 6, foot = document.getElementById('decant-foot')?.getBoundingClientRect().top ?? this.H - 90;
    const N = this.bottles.length, w = Math.min(this.W - 20, 980), h = foot - top - 8, CW = 80, RH = TALL + 54;
    let rows = 1, s = 0;
    for (let r = 1; r <= 4; r++) { const k = Math.min(w / (Math.ceil(N / r) * CW), h / (r * RH), 1.35); if (k > s + .001) { s = k; rows = r; } }
    const res = s * density();
    if (Math.abs(res - this.res) > .001) { this.res = res; makeBottleTextures(this, res); this.bottles.forEach(b => b.retexture(res)); }
    const g = this.shelves.clear(), y0 = top + (h - rows * RH * s) / 2; let i = 0;
    for (let r = 0; r < rows; r++) {
      const cols = Math.floor(N / rows) + (r < N % rows ? 1 : 0), y = y0 + (r + 1) * RH * s - 14 * s, step = Math.min(CW * 1.3 * s, w / cols), sw = Math.min(this.W - 8, step * cols + 26 * s), x0 = this.W / 2 - sw / 2;
      g.fillStyle(0x0a3b41, .45).fillRoundedRect(x0 + 5, y + 7, sw - 10, 13 * s, 4);
      g.fillStyle(0xe9b27c).fillRoundedRect(x0, y, sw, 11 * s, 4); g.fillStyle(0xffd6a6).fillRoundedRect(x0 + 2, y, sw - 4, 4 * s, 2);
      for (let c = 0; c < cols; c++, i++) {
        const b = this.bottles[i], x = this.W / 2 + (c - (cols - 1) / 2) * step; b.scale = s; b.box.setDepth(10 + r);
        if (glide && b.homeX) this.tweens.add({ targets: b, homeX: x, homeY: y - 2 * s, duration: 320, ease: 'Cubic.easeOut' }); else { this.tweens.killTweensOf(b); b.lift = i === this.picked ? 22 : 0; b.homeX = x; b.homeY = y - 2 * s; }
        if (!b.out) b.rest();
      }
    }
    this.bottles.forEach(b => b.draw());
  }
  // Corks, seals and mist follow the board.
  private dress(animate: boolean) {
    this.bottles.forEach((b, i) => {
      const done = L.isDone(this.board.bottles[i]) && !b.incoming && !b.out, shut = L.isLocked(this.board, i);
      if (done !== b.cork.visible) {
        this.tweens.killTweensOf(b.cork); b.cork.setVisible(done).setY(LIP.y - 2).setAlpha(1);
        if (done && animate) this.cap(b, i);
      }
      if (shut !== b.seal.visible) {
        if (shut || !animate) b.seal.setVisible(shut).setPosition(0, LIP.y + 18).setAngle(0).setAlpha(1);
        else if (!this.tweens.isTweening(b.seal)) { sfx.cork(); buzz(25); this.tweens.add({ targets: b.seal, y: LIP.y - 90, x: 46, angle: 130, alpha: 0, delay: 260, duration: 480, ease: 'Quad.easeOut', onComplete: () => b.seal.setVisible(false) }); }
      }
      b.units.forEach((u, k) => { if (u.mist > 0 && k >= this.board.hid[i] && !b.out) { if (animate) this.tweens.add({ targets: u, mist: 0, duration: 380, onUpdate: () => b.draw() }); else { u.mist = 0; b.draw(); } } });
    });
  }
  private cap(b: Bottle, i: number) {
    const col = OILS[this.board.bottles[i][0]], n = L.doneCount(this.board);
    b.cork.setY(LIP.y - 70).setAlpha(0);
    this.tweens.add({ targets: b.cork, alpha: 1, duration: 90 });
    this.tweens.add({ targets: b.cork, y: LIP.y - 2, duration: 300, ease: 'Bounce.easeOut', onComplete: () => this.changed() });
    this.time.delayedCall(110, () => { sfx.cork(); buzz([18, 40, 24]); }); this.time.delayedCall(190, () => sfx.seal(n % 5));
    if (calm.matches) return;
    this.tweens.add({ targets: b, lift: 13, duration: 130, yoyo: true, ease: 'Quad.easeOut', delay: 150 });
    this.time.delayedCall(230, () => { const y = b.homeY - TALL * b.scale; ringOut(this, b.homeX, y, 30 * b.scale, 65, col); this.drops.setParticleTint(col); this.drops.explode(14, b.homeX, y); });
  }

  // ---- touch
  private hit(x: number, y: number) {
    let best = -1, near = 1e9;
    this.bottles.forEach((b, i) => { const dx = Math.abs(x - b.homeX), dy = y - (b.homeY - TALL / 2 * b.scale); if (dx < 42 * b.scale && Math.abs(dy) < 122 * b.scale) { const d = dx + Math.abs(dy) * .3; if (d < near) { near = d; best = i; } } });
    return best;
  }
  private press(x: number, y: number) {
    if (this.popFloater(x, y) || this.won) return;
    const i = this.hit(x, y); this.pressed = i; this.cursor = -1;
    if (i < 0) { if (this.picked >= 0) this.drop(); return; }
    this.tap(i);
  }
  tap(i: number) {
    if (this.won || !this.bottles[i]) return;
    this.hintPair = [];
    if (this.bottles[i].out) this.finishFlights();
    const b = this.bottles[i], from = this.picked;
    if (from === i) { this.drop(); return; }
    if (from >= 0) {
      const n = L.pourable(this.board, from, i);
      if (n) { this.move(from, i, n); return; }
    }
    if (b.incoming) this.finishFlights(b);                  // a quick player never waits for a pour to end
    const layers = this.board.bottles[i];
    if (!layers.length || L.isDone(layers) || L.isLocked(this.board, i)) { this.refuse(b); if (from >= 0) this.drop(); return; }
    if (from >= 0) this.lower(from);
    this.picked = i; sfx.clink(); buzz(8); this.tweens.killTweensOf(b); b.sloshV += 1.6;
    this.tweens.add({ targets: b, lift: 22, duration: 190, ease: 'Back.easeOut' }); this.changed();
  }
  private lower(i: number) { const b = this.bottles[i]; this.tweens.killTweensOf(b); this.tweens.add({ targets: b, lift: 0, duration: 130, ease: 'Quad.easeIn' }); }
  private drop() { if (this.picked < 0) return; this.lower(this.picked); this.picked = -1; sfx.set(); this.changed(); }
  private refuse(b: Bottle) { sfx.nope(); buzz([12, 30, 12]); b.sloshV += 3.5; if (calm.matches) return; const x = b.homeX; this.tweens.killTweensOf(b); b.homeX = x; this.tweens.add({ targets: b, homeX: x + 4, duration: 45, yoyo: true, repeat: 2, onComplete: () => { b.homeX = x; } }); }

  private move(from: number, to: number, n: number) {
    if (this.plan[0]?.a === from && this.plan[0].b === to) this.plan.shift(); else this.plan = [];
    L.pour(this.board, from, to, n); this.past.push({ from, to, n }); this.picked = -1; this.store();
    this.fly(from, to, n, 1); this.changed();
  }
  undo() {
    if (!this.canUndo) return;
    this.finishFlights(); if (this.picked >= 0) { this.lower(this.picked); this.picked = -1; }
    this.hintPair = []; this.plan = []; const p = this.past.pop()!;
    if ('snap' in p) { this.board = p.snap; this.extraUsed = p.extra; sfx.set(); this.rebuild(); }
    else {
      const a = this.board.bottles[p.to]; for (let i = 0; i < p.n; i++) this.board.bottles[p.from].push(a.pop()!);
      this.fly(p.to, p.from, p.n, 1.9);
    }
    this.store(); this.changed();
  }
  addBottle() {
    if (this.extraUsed || this.won) return;
    this.finishFlights(); this.extraUsed = true;
    this.board.bottles.push([]); this.board.hid.push(0); this.board.lock.push(0);
    // Restarts remember their own board, so earlier steps still undo cleanly around the new bottle.
    const b = new Bottle(this); b.retexture(this.res); this.bottles.push(b); this.layout(true); b.draw(); b.box.setAlpha(0); this.tweens.add({ targets: b.box, alpha: 1, duration: 300 });
    sfx.clink(); buzz(12); this.store(); this.changed();
  }
  hint() {
    if (this.won) return;
    this.finishFlights(); if (this.picked >= 0) this.drop();
    const r = this.plan.length ? { path: this.plan, dead: false } : L.solve(this.board, 60000);
    if (r.path?.length) { this.plan = r.path; this.hintPair = [r.path[0].a, r.path[0].b]; sfx.clink(); this.changed('Pour the marked bottle into the one with the arrow.'); }
    else this.changed(r.dead ? 'This board can’t be finished from here. Undo a few pours' + (this.extraUsed ? '.' : ', or add a bottle.') : 'No hint for this one. Try undoing a pour or two.');
  }
  key(k: string) {
    const n = this.bottles.length;
    if (k === 'ArrowRight' || k === 'ArrowLeft') { this.cursor = this.cursor < 0 ? 0 : (this.cursor + (k === 'ArrowRight' ? 1 : n - 1)) % n; return true; }
    if ((k === 'Enter' || k === ' ') && this.cursor >= 0) { this.tap(this.cursor); return true; }
    if (k === 'u' || k === 'z') { this.undo(); return true; }
    if (k === 'h') { this.hint(); return true; }
    if (k === 'Escape' && this.picked >= 0) { this.drop(); return true; }
    return false;
  }

  // ---- pouring
  private fly(from: number, to: number, n: number, rate: number) {
    const src = this.bottles[from], dst = this.bottles[to];
    this.tweens.killTweensOf(src); src.cork.setVisible(false); src.out = true; dst.incoming++;
    dst.units.push(...src.units.slice(-n).map(u => ({ c: u.c, mist: 0 })));
    const dir = dst.homeX > this.W / 2 + 1 ? 1 : dst.homeX < this.W / 2 - 1 ? -1 : src.homeX <= dst.homeX ? 1 : -1;     // tilt from the roomier side
    src.box.setDepth(50 + this.flights.length);
    this.flights.push({
      src, dst, n, t: 0, rate, dir, v0: src.vol, moved: 0, stage: 0, from: { x: src.box.x, y: src.box.y }, sound: null,
      land: () => {
        src.units.splice(-n); src.vol = src.units.length; src.out = false; src.lift = 0; dst.incoming--; if (!dst.incoming) dst.vol = dst.units.length;
        dst.stream.clear(); src.rest(); src.box.setDepth(10); src.draw(); dst.draw(); this.dress(true); this.afterLanding();
      },
    });
  }
  private pose(f: Flight, vol: number) {
    const a = tiltFor(vol) * f.dir, s = f.src.scale, lx = LIP.x * f.dir, c = Math.cos(a), n = Math.sin(a);
    return { a, x: f.dst.homeX - (lx * c - LIP.y * n) * s, y: f.dst.homeY - (TALL + 9) * s - (lx * n + LIP.y * c) * s };
  }
  private advance(f: Flight, dt: number) {
    f.t += dt * f.rate; const b = f.src.box, MOVE = .25, POUR = .2 + .17 * f.n, d = f.dst;
    if (f.stage === 0) {
      const k = Math.min(1, f.t / MOVE), e = ease(k), p = this.pose(f, f.v0);
      b.setPosition(f.from.x + (p.x - f.from.x) * e, f.from.y + (p.y - f.from.y) * e - Math.sin(Math.PI * k) * 14 * f.src.scale).setRotation(p.a * e * e);
      if (k === 1) { f.stage = 1; f.t = 0; f.sound = sfx.pour(); buzz(f.n * 45); }
    } else if (f.stage === 1) {
      const k = Math.min(1, f.t / POUR), gone = f.n * k, s = d.scale;
      d.vol += gone - f.moved; f.moved = gone; f.src.vol = f.v0 - gone;
      const p = this.pose(f, f.src.vol); b.setPosition(p.x, p.y).setRotation(p.a);
      const top = -(TALL + 9), end = d.surfaceY(), col = OILS[d.units[d.units.length - 1].c], w = 7.5 * Math.min(1, k * 7 + .3, (1 - k) * 5 + .25), wob = Math.sin(f.t * 34) * .9;
      const head = top + (end - top) * Math.min(1, k * 6);
      d.stream.clear().fillStyle(col, 1).fillPoints([{ x: -w * .35 * f.dir - w / 2, y: top }, { x: w / 2, y: top }, { x: w * .42 + wob, y: head }, { x: -w * .42 + wob, y: head }] as Phaser.Math.Vector2[], true);
      d.sloshV += Math.sin(f.t * 21) * 11 * dt; d.draw(); f.sound?.fill(d.vol / L.CAP);
      if (!calm.matches && k > .15 && k < .9 && Math.random() < dt * 26) { this.drops.setParticleTint(col); this.drops.explode(1, d.homeX, d.homeY + end * s - 3); }
      if (k === 1) { f.stage = 2; f.t = 0; f.from = { x: b.x, y: b.y }; f.sound?.stop(); f.sound = null; d.stream.clear(); d.sloshV += 2.2 * f.dir; }
    } else {
      const k = Math.min(1, f.t / MOVE), e = ease(k), a = this.pose(f, f.v0 - f.n).a;
      b.setPosition(f.from.x + (f.src.homeX - f.from.x) * e, f.from.y + (f.src.homeY - f.from.y) * e).setRotation(a * (1 - e));
      if (k === 1) return true;
    }
    f.src.draw(); return false;
  }
  private finishFlights(into?: Bottle) {
    const now = this.flights.filter(f => !into || f.dst === into); this.flights = this.flights.filter(f => !now.includes(f));
    for (const f of now) { f.sound?.stop(); f.src.box.setRotation(0); f.land(); }
  }
  private afterLanding() {
    if (!this.flights.length && L.isWon(this.board)) { this.celebrate(); return; }
    if (!this.flights.length && !L.moves(this.board).length) this.changed('No useful pours left. Undo a few' + (this.extraUsed ? '.' : ', or add a bottle.'));
  }
  private celebrate() {
    if (this.won) return;
    this.won = true; this.best = Math.max(this.best, this.level + 1);
    save('decant', { best: this.best, n: this.level + 1, board: null, past: [], extra: false } satisfies Progress);
    this.time.delayedCall(620, () => { sfx.win(); this.changed(); this.bubbleUp(); });
  }

  // ---- bubbles after a level
  private bubbleUp() {
    for (let i = 0; i < 22; i++) {
      const r = Phaser.Math.Between(17, 40), x = Phaser.Math.Between(20, this.W - 20), img = this.add.image(x, this.H + r + 10, 'bubble').setScale(r / BUBBLE).setDepth(80);
      this.floaters.push(img);
      this.tweens.add({ targets: img, y: -60, duration: Phaser.Math.Between(6500, 11000), delay: i * 130, onComplete: () => { this.floaters = this.floaters.filter(o => o !== img); img.destroy(); } });
      this.tweens.add({ targets: img, x: x + Phaser.Math.Between(-40, 40), duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  private popFloater(x: number, y: number) {
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const o = this.floaters[i], r = o.displayWidth / 2;
      if (Math.hypot(o.x - x, o.y - y) < r + 6) { this.floaters.splice(i, 1); this.tweens.killTweensOf(o); this.popper.pop(o.x, o.y, r); o.destroy(); return true; }
    }
    return false;
  }
  private clearFloaters() { this.floaters.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.floaters = []; }

  update(now: number, ms: number) {
    const dt = Math.min(.034, ms / 1000);
    for (const f of this.flights.slice()) if (this.advance(f, dt)) { this.flights = this.flights.filter(o => o !== f); f.land(); }
    for (const b of this.bottles) { if (!b.out) b.rest(); b.settle(dt); }
    const g = this.glow.clear(), ring = (i: number, col: number) => { const b = this.bottles[i], s = b.scale; g.lineStyle(3.5, col, .95).strokeRoundedRect(b.homeX - 37 * s, b.homeY - (TALL + 9 + b.lift) * s, 74 * s, (TALL + 14) * s, 18 * s); };
    if (this.cursor >= 0 && this.bottles[this.cursor]) ring(this.cursor, 0xffffff);
    if (this.hintPair.length) {
      const [a, z] = this.hintPair, b = this.bottles[z], s = b.scale, y = b.homeY - (TALL + 16) * s + Math.sin(now / 160) * 4;
      ring(a, 0xffd21f); g.fillStyle(0xffd21f).fillTriangle(b.homeX - 13, y - 18, b.homeX + 13, y - 18, b.homeX, y);
    }
  }
}

// Jangle: turn linked bangles until each one slips free, then run a finger along the ones you've hung up.
import Phaser from 'phaser';
import { makeBubbleTextures, paint } from '../../core/bubbles.ts';
import { buzz, sfx, tone } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { cushion, drawBangle, drawBar, drawBoard, drawHoop, glint, openings, sewSpots, target } from './art.ts';
import { LEVELS, open } from './levels.ts';
import * as L from './logic.ts';

interface Progress { n: number; best: number; at: number[] | null; gone: number[] }     // at: how each bangle is turned; gone: in the order they came off
export const progress = (): Progress => { const p = load<Progress>('jangle', { n: 1, best: 1, at: null, gone: [] }); return { ...p, n: Phaser.Math.Clamp(p.n, 1, LEVELS.length) }; };
interface Hoop { img: Phaser.GameObjects.Image; x: number; swing: number; v: number; up: boolean }
const PAD = 22, NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760], TAU = Math.PI * 2;
const chime = (n: number, vol = .16) => { const f = NOTES[n % NOTES.length]; tone(f, f, .9, vol); tone(f * 2.76, f * 2.76, .3, vol * .3); tone(f * 5.4, f * 5.4, .12, vol * .14); };

export class JangleScene extends Phaser.Scene {
  level = 1; best = 1; won = false; fresh = true;
  board!: L.Board;
  private gone: number[] = []; private sewn = new Map<number, number[]>(); private tex?: Phaser.Textures.CanvasTexture; private img?: Phaser.GameObjects.Image; private bar?: Phaser.GameObjects.Image; private bg?: Phaser.GameObjects.Image;
  private hoops: Hoop[] = []; private flying: Phaser.GameObjects.Image[] = [];
  private W = 0; private H = 0; private s = 1; private ox = 0; private oy = 0; private box = [0, 0, 1, 1]; private rack = { y: 0, x: 0, w: 1, k: 1 };
  private held = -1; private grab = 0; private spin = 0; private coasting = -1; private notch = 0; private stuck = false; private lastX = 0; private strumming = false; private ends = 0;
  private lit = 0; private dirty = true; private cursor = -1; private hinted: L.Turn | null = null; private guiding = false; private moves = 0;
  constructor() { super('jangle'); }

  create() {
    makeBubbleTextures(this);
    this.tex = undefined; this.img = this.bar = this.bg = undefined; this.hoops = []; this.flying = []; this.held = this.coasting = this.cursor = -1; this.hinted = null; this.guiding = this.strumming = false; this.W = 0;
    for (let c = 0; c < 8; c++) paint(this, 'jg-hoop' + c, 20, 56, 3, k => drawHoop(k, c));
    const p = progress(); this.best = p.best; let first = true;
    cssCamera(this, (w, h) => { this.W = w; this.H = h; if (first) { first = false; this.open(p.n, p); } else this.layout(); });
    this.input.on('pointerdown', (q: Phaser.Input.Pointer) => this.press(q.worldX, q.worldY));
    this.input.on('pointermove', (q: Phaser.Input.Pointer) => { if (q.isDown) this.drag(q.worldX, q.worldY); });
    const up = () => this.letGo(); this.input.on('pointerup', up); this.input.on('pointerupoutside', up); this.input.on('gameout', up);
  }

  // ---- levels
  open(n: number, from?: Pick<Progress, 'at' | 'gone'>) {
    this.level = Phaser.Math.Clamp(n, 1, LEVELS.length); this.board = open(this.level); this.won = false; this.moves = 0; this.gone = [];
    const R = this.board.rings; if (from?.at?.length === R.length) { from.at.forEach((a, i) => { R[i].a = a; }); this.gone = from.gone.filter(i => R[i]); this.gone.forEach(i => { R[i].gone = true; }); }
    this.held = this.coasting = this.cursor = -1; this.hinted = null; this.guiding = false; this.tweens.killAll(); this.flying.forEach(o => o.destroy()); this.flying = [];
    this.sewn = new Map(R.flatMap((o, i) => o.sewn ? [[i, sewSpots(this.board, i)] as const] : []));
    this.box = [Math.min(...R.map(o => o.x - o.r)) - PAD, Math.min(...R.map(o => o.y - o.r)) - PAD, Math.max(...R.map(o => o.x + o.r)) + PAD, Math.max(...R.map(o => o.y + o.r)) + PAD];
    this.layout(); this.store(); this.changed();
    if (!calm.matches && this.img) { this.img.setAlpha(0); this.tweens.add({ targets: this.img, alpha: 1, duration: 240 }); }
  }
  next() { this.open(this.level < LEVELS.length ? this.level + 1 : 1); }
  restart() { if (this.won) return; sfx.set(); buzz(8); this.open(this.level); }
  private store() { save('jangle', { n: this.level, best: this.best, at: this.board.rings.map(o => o.a), gone: this.gone } satisfies Progress); }
  private changed(note = '') { this.fresh = !this.moves && !this.gone.length; this.game.events.emit('jangle', { note }); }

  // ---- placing things
  private layout() {
    if (!this.board) return;
    const { W, H } = this, d = density(), top = (document.getElementById('jg-top')?.getBoundingClientRect().bottom ?? 90) + 6, foot = (document.getElementById('jg-foot')?.getBoundingClientRect().top ?? H - 90) - 8, rk = H < 560 ? .62 : 1, floor = foot - 62 * rk;
    const [x0, y0, x1, y1] = this.box; this.s = Math.max(.2, Math.min((W - 26) / (x1 - x0), (floor - top - 12) / (y1 - y0), 1.45));
    this.ox = W / 2 - (x0 + x1) / 2 * this.s; this.oy = (top + floor) / 2 - (y0 + y1) / 2 * this.s;
    const cw = Math.min(W, Math.max(560, (x1 - x0) * this.s + 90)); paint(this, 'jg-bg', W, H, d, c => cushion(c, W, H, cw, top, floor - 4));
    this.bg ??= this.add.image(0, 0, 'jg-bg').setDepth(0); this.bg.setTexture('jg-bg').setOrigin(.5, 0).setPosition(W / 2, 0).setScale(1 / d);
    this.img?.destroy(); if (this.textures.exists('jg-board')) this.textures.remove('jg-board');
    this.tex = this.textures.createCanvas('jg-board', Math.ceil((x1 - x0) * this.s * d), Math.ceil((y1 - y0) * this.s * d))!;
    this.img = this.add.image(this.ox + x0 * this.s, this.oy + y0 * this.s, 'jg-board').setOrigin(0).setScale(1 / d).setDepth(10);
    const N = this.board.rings.length, rw = Math.min(W - 28, 60 + N * 30, 440); this.rack = { x: W / 2 - rw / 2, y: floor + 4 * rk, w: rw, k: rk };
    paint(this, 'jg-bar', rw, 22, d, c => drawBar(c, rw)); this.bar ??= this.add.image(0, 0, 'jg-bar').setDepth(4); this.bar.setTexture('jg-bar').setOrigin(0).setPosition(this.rack.x, this.rack.y).setScale(1 / d);
    this.hoops.forEach(h => h.img.destroy()); this.hoops = this.gone.map((i, n) => this.hang(i, n, true)); this.dirty = true;
  }
  private slot(n: number) { const N = this.board.rings.length; return this.rack.x + 24 + (this.rack.w - 48) * (n + .5) / N; }
  private hang(i: number, n: number, up: boolean): Hoop {
    const x = this.slot(n), img = this.add.image(x, this.rack.y + 1, 'jg-hoop' + this.board.rings[i].c).setOrigin(.5, 0).setScale(this.rack.k / 3).setDepth(5).setVisible(up); return { img, x, swing: 0, v: 0, up };
  }
  private draw() {
    const t = this.tex; if (!t) return; const c = t.getContext(), k = this.s * density(); this.dirty = false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, t.width, t.height); c.setTransform(k, 0, 0, k, -this.box[0] * k, -this.box[1] * k);
    const b = this.board; drawBoard(c, b, this.sewn); openings(b).forEach(o => glint(c, o));
    if (this.cursor >= 0 && !b.rings[this.cursor].gone) { const o = b.rings[this.cursor]; c.strokeStyle = '#fff'; c.lineWidth = 2; for (const r of [o.r + 13, o.r - 13]) { c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.stroke(); } }
    if (this.hinted) target(c, b.rings[this.hinted.ring], this.hinted.to, this.hinted.dir, calm.matches ? 0 : (Math.sin(this.time.now / 220) + 1) / 2);
    t.refresh();
  }

  // ---- touch
  private pick(x: number, y: number) {
    const u = (x - this.ox) / this.s, v = (y - this.oy) / this.s; let best = -1, near = Math.max(17, 24 / this.s);
    this.board.rings.forEach((o, i) => {
      if (o.gone) return; const a = Math.atan2(v - o.y, u - o.x), inGap = o.gap && Math.abs(L.wrap(a - o.a)) * o.r < L.GAP;
      let d = Math.abs(Math.hypot(u - o.x, v - o.y) - o.r) + (inGap ? 9 : 0) + (o.sewn ? 4 : 0); for (const b of o.beads) d = Math.min(d, Math.max(0, Math.hypot(u - o.x - Math.cos(o.a + b) * o.r, v - o.y - Math.sin(o.a + b) * o.r) - 8));
      if (d < near) { near = d; best = i; }
    });
    // Where two cross, the one on top is the one you meant.
    if (best >= 0) for (const n of this.board.at[best]) { const k = this.board.cross[n]; if (Math.hypot(u - k.x, v - k.y) < 9 && !this.board.rings[k.i].gone && !this.board.rings[k.j].gone && !this.board.rings[k.over].sewn) return k.over; }
    return best;
  }
  private angle(x: number, y: number) { const o = this.board.rings[this.held]; return Math.atan2((y - this.oy) / this.s - o.y, (x - this.ox) / this.s - o.x); }
  private press(x: number, y: number) {
    if (y > this.rack.y - 8 && y < this.rack.y + 62 && this.hoops.length) { this.strumming = true; this.lastX = x; this.strum(x - 9, x + 9, 1); return; }
    if (this.won || this.guiding) return;
    this.stop(); this.cursor = -1; const i = this.pick(x, y); if (i < 0) return;
    if (this.board.rings[i].sewn) { sfx.nope(); buzz([10, 30, 10]); this.changed('That one is sewn down. Turn the others.'); return; }
    this.held = i; this.grab = this.angle(x, y); this.spin = 0; this.stuck = false; sfx.touch(); buzz(5);
  }
  private drag(x: number, y: number) {
    if (this.strumming) { this.strum(Math.min(x, this.lastX), Math.max(x, this.lastX), Math.sign(x - this.lastX)); this.lastX = x; return; }
    if (this.held < 0) return; const a = this.angle(x, y), by = L.wrap(a - this.grab); if (!by) return;
    const moved = this.roll(this.held, by); this.spin = moved ? this.spin * .6 + moved / Math.max(.008, this.game.loop.delta / 1000) * .4 : 0; this.ends = this.time.now;
    this.grab = a;                                      // held against a stop, it follows again as soon as you come back
  }
  /** Turns a bangle, with a tick for every notch it passes. */
  private roll(i: number, by: number) {
    const { moved, hit } = L.turn(this.board, i, by); if (moved) { this.dirty = true; this.moves++; }
    this.notch += Math.abs(moved) * this.board.rings[i].r; if (this.notch > 13) { this.notch %= 13; tone(1500, 1100, .022, .07, 'triangle'); buzz(3); }
    if (hit && !this.stuck) { this.stuck = true; tone(620, 380, .05, .22, 'triangle'); tone(2300, 2300, .06, .05); buzz(16); if (this.level < 8) this.changed('A bead can only pass through a gap.'); } else if (!hit) this.stuck = false;
    const now = openings(this.board).length; if (now > this.lit) { sfx.clink(); buzz(9); } this.lit = now; return moved;
  }
  private letGo() {
    if (this.strumming) { this.strumming = false; return; } if (this.held < 0) return; const i = this.held; this.held = -1;
    if (Math.abs(this.spin) > 5 && this.time.now - this.ends < 60 && !calm.matches) { this.coasting = i; this.spin = Phaser.Math.Clamp(this.spin, -16, 16); } else this.rest(i);
  }
  private stop() { if (this.coasting >= 0) { const i = this.coasting; this.coasting = -1; this.rest(i); } }
  /** A bangle has come to rest: ease its gap onto the nearest crossing, then let go of whatever is free. */
  private rest(i: number, exact = false) {
    const o = this.board.rings[i], mark = this.hinted?.ring === i ? L.wrap(this.hinted.to - o.a) : 9, by = exact ? 0 : Math.abs(mark) * o.r < 18 ? mark : L.settle(this.board, i); if (by) L.turn(this.board, i, by);
    this.dirty = true; if (this.hinted?.ring === i) this.hinted = null;
    this.free(); if (!this.won) { this.lit = openings(this.board).length; this.store(); this.changed(); }
  }

  // ---- coming off
  private free() {
    const out = L.release(this.board); if (!out.length) return; this.hinted = null;
    out.forEach((i, n) => { this.gone.push(i); this.fly(i, this.gone.length - 1, n * 130); });
    if (L.isWon(this.board)) {
      this.won = true; this.best = Math.max(this.best, Math.min(LEVELS.length, this.level + 1)); const last = this.level === LEVELS.length;
      save('jangle', { n: last ? 1 : this.level + 1, best: this.best, at: null, gone: [] } satisfies Progress);
      this.time.delayedCall(out.length * 130 + 640, () => { if (!this.won) return; this.changed(); sfx.win(); buzz([14, 50, 14, 50, 24]); this.hoops.forEach((h, n) => this.time.delayedCall(n * 60, () => { h.v += 5; })); });
    }
  }
  private fly(i: number, n: number, wait: number) {
    const o = { ...this.board.rings[i], sewn: false }, k = this.s * density(), S = (o.r + PAD) * 2, key = 'jg-fly' + i, hoop = this.hang(i, n, false); this.hoops.push(hoop);
    paint(this, key, S, S, k, c => { c.translate(S / 2 - o.x, S / 2 - o.y); drawBangle(c, o); });
    const z = 1 / density(), img = this.add.image(this.ox + o.x * this.s, this.oy + o.y * this.s, key).setScale(z).setDepth(40 + n); this.flying.push(img);
    const land = () => { this.flying = this.flying.filter(f => f !== img); img.destroy(); hoop.img.setVisible(true); hoop.up = true; hoop.v = 6; sfx.clink(); };
    this.time.delayedCall(wait, () => { sfx.pop(.35); chime(n); buzz(18); });
    if (calm.matches) { this.tweens.add({ targets: img, alpha: 0, delay: wait, duration: 200, onComplete: land }); return; }
    const x0 = img.x, y0 = img.y, y1 = this.rack.y + 28 * this.rack.k, end = 50 * this.rack.k / (2 * o.r * this.s), t = { v: 0 };
    this.tweens.add({ targets: img, scale: z * 1.14, delay: wait, duration: 130, ease: 'Back.easeOut', onComplete: () => this.tweens.add({ targets: t, v: 1, duration: 400, ease: 'Sine.easeInOut', onComplete: land,
      onUpdate: () => { const v = t.v, q = 1.14 + (end - 1.14) * v; img.setPosition(x0 + (hoop.x - x0) * v, y0 + (y1 - y0) * v * v - Math.sin(v * Math.PI) * 26).setScale(z * q * (1 - .82 * v), z * q); } }) });
  }
  /** Run a finger along the bar and they ring in turn. */
  private strum(a: number, b: number, dir: number) { this.hoops.forEach((h, n) => { if (h.up && h.x >= a && h.x <= b && Math.abs(h.v) < 9) { h.v += dir * 7; chime(n, .13); buzz(7); } }); }

  // ---- help
  hint() {
    if (this.won || this.guiding) return; this.stop();
    if (this.hinted) { this.guide(this.hinted); return; }
    const path = L.nextFree(this.board); sfx.clink();
    if (!path) { this.changed('No hint from here. Start over and try again.'); return; }
    if (!path.length) { this.free(); this.store(); this.changed(); return; }
    this.hinted = path[0]; this.dirty = true; this.changed('Turn this one to the mark. Tap Hint again and I’ll do it.');
  }
  private guide(t: L.Turn) {
    const o = this.board.rings[t.ring], from = o.a, by = t.dir * ((t.dir * (t.to - from) % TAU + TAU) % TAU), p = { v: 0 }; this.guiding = true;
    const done = () => { this.guiding = false; this.hinted = null; this.rest(t.ring, true); };
    this.tweens.add({ targets: p, v: 1, duration: calm.matches ? 1 : 260 + Math.abs(by) * 200, ease: 'Sine.easeInOut', onUpdate: () => { this.roll(t.ring, from + by * p.v - o.a); }, onComplete: done });
  }
  key(k: string) {
    const R = this.board.rings, step = (d: number) => { for (let n = 1; n <= R.length; n++) { const i = (this.cursor + d * n + R.length * 2) % R.length; if (!R[i].gone && !R[i].sewn) { this.cursor = i; break; } } this.dirty = true; return true; };
    if (this.guiding) return false;
    if (k === 'ArrowDown') return step(1); if (k === 'ArrowUp') return step(-1);
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !this.won) { if (this.cursor < 0 || R[this.cursor].gone) return step(1); this.roll(this.cursor, (k === 'ArrowRight' ? 1 : -1) * .07); return true; }
    if ((k === 'Enter' || k === ' ') && this.cursor >= 0 && !this.won) { this.rest(this.cursor); return true; }
    if (k === 'h') { this.hint(); return true; }
    return false;
  }

  update(_now: number, ms: number) {
    const dt = Math.min(.034, ms / 1000);
    if (this.coasting >= 0) {
      const i = this.coasting, moved = this.roll(i, this.spin * dt); this.spin *= Math.exp(-2.6 * dt);
      if (Math.abs(moved) < Math.abs(this.spin * dt) * .5) this.spin *= -.35;                         // knocked back by a bead
      if (Math.abs(this.spin) < 1.1) this.stop();
    }
    for (const h of this.hoops) { h.v += (-h.swing * 170 - h.v * 3.2) * dt; h.swing += h.v * dt; h.img.setRotation(h.swing * .55); }
    if (this.dirty || this.hinted && !calm.matches) this.draw();
  }
}

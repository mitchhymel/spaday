// The twelve things to touch. Each one hides the same kind of pen strokes in its own way, on a 360 x 380 stage.
import Phaser from 'phaser';
import { Popper, paint } from '../../core/bubbles.ts';
import { rustle, buzz, tone } from '../../core/feel.ts';
import { calm } from '../../core/store.ts';
import { blob, carve, ink, leafPath, rock, woodFace } from './art.ts';
import { MOON_AT, PUFFS, dots, layWord, rng, segments, shadowShift, type Pt, type Stroke, type ToyName } from './logic.ts';
type C = CanvasRenderingContext2D;
type Img = Phaser.GameObjects.Image;
export const SW = 360, SH = 380;
const TAU = Math.PI * 2, clamp = Phaser.Math.Clamp, ADD = Phaser.BlendModes.ADD;
const near = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);     // frame-rate independent easing
const click = (f = 520) => { tone(f, f * .6, .035, .16, 'triangle'); buzz(5); };
export const thunk = () => { tone(210, 120, .09, .4); tone(1250, 900, .04, .08, 'triangle'); buzz([14, 30, 20]); };

export abstract class Toy {
  found = false;
  marks: Stroke[] = [];                  // where the letters are, for the glow once they are found
  protected scene: Phaser.Scene; protected box: Phaser.GameObjects.Container; protected res: number; protected word: string;
  private onFound: () => void;
  constructor(scene: Phaser.Scene, box: Phaser.GameObjects.Container, res: number, word: string, onFound: () => void) {
    this.scene = scene; this.box = box; this.res = res; this.word = word; this.onFound = onFound;
  }
  abstract build(): void;              // called once, after the constructor, so that field defaults are in place
  // Subclasses override only the touches they need.
  down(_x: number, _y: number) {}
  move(_x: number, _y: number, _dx: number, _dy: number) {}
  up() {}
  update(_dt: number, _now: number) {}
  protected lay(x: number, y: number, w: number, h: number, gap?: number) { return this.marks = layWord(this.word, x, y, w, h, gap).flat(); }
  protected tex(name: string, w: number, h: number, draw: (c: C) => void) { paint(this.scene, 'moss-' + name, w, h, this.res, draw); return 'moss-' + name; }
  protected pic(key: string, x: number, y: number, ox = .5, oy = .5) { const i = this.scene.add.image(x, y, key).setOrigin(ox, oy).setScale(1 / this.res); this.box.add(i); return i; }
  protected lines() { const g = this.scene.add.graphics(); this.box.add(g); return g; }
  protected reveal() { if (this.found) return; this.found = true; this.onFound(); }
  // A soft round light, painted once.
  protected halo(r: number, rgb: string, x = 0, y = 0) {
    const key = this.tex('halo' + rgb.replace(/\D/g, '') + r, r * 2, r * 2, c => { const g = c.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, `rgba(${rgb},.95)`); g.addColorStop(.3, `rgba(${rgb},.42)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); });
    return this.pic(key, x, y).setBlendMode(ADD);
  }
}

// 1. Leaves on a stump. They tumble away from the finger.
class Leaves extends Toy {
  private all!: { i: Img; vx: number; vy: number; spin: number }[]; private hush = 0;
  build() {
    const w = this.lay(82, 142, 196, 104);
    this.pic(this.tex('stump', SW, SH, c => { c.fillStyle = 'rgba(8,28,24,.4)'; c.beginPath(); c.ellipse(180, 345, 172, 24, 0, 0, TAU); c.fill(); c.fillStyle = '#4b3020'; c.beginPath(); c.moveTo(18, 200); c.quadraticCurveTo(32, 300, 6, 352); c.lineTo(354, 352); c.quadraticCurveTo(328, 300, 342, 200); c.fill(); woodFace(c, 180, 192, 152, 140); carve(c, w, 13, '#5b3418', '#ffe6b5'); }), 0, 0, 0, 0);
    const cols = [['#d9642c', '#a43f1c'], ['#e9a02f', '#b06d17'], ['#c23f2b', '#872418'], ['#8f9e3b', '#5d6b20'], ['#f0c24d', '#b98722']];
    const keys = cols.map(([a, b], k) => this.tex('leaf' + k, 78, 52, c => { c.translate(39, 26); leafPath(c, 68, 46); c.fillStyle = b; c.fill(); c.translate(0, -2); leafPath(c, 66, 42); c.fillStyle = a; c.fill(); c.strokeStyle = b; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-37, 2); c.lineTo(28, 0); for (const x of [-18, -4, 10]) { c.moveTo(x, 0); c.lineTo(x + 9, -10); c.moveTo(x, 0); c.lineTo(x + 9, 10); } c.stroke(); }));
    const r = rng(12); this.all = [];
    for (let k = 0; k < 74; k++) { const cover = k % 37, x = 72 + (cover % 8) * 31 + r() * 12, y = 128 + Math.floor(cover / 8) * 31 + r() * 14, i = this.pic(keys[Math.floor(r() * 5)], x, y); i.setRotation(r() * TAU); this.all.push({ i, vx: 0, vy: 0, spin: 0 }); }
  }
  move(x: number, y: number, dx: number, dy: number) {
    let hit = 0; const len = Math.hypot(dx, dy); if (len < .3) return;
    for (const l of this.all) {
      const k = clamp(((l.i.x - x + dx) * dx + (l.i.y - y + dy) * dy) / (len * len), 0, 1), ox = l.i.x - (x - dx + dx * k), oy = l.i.y - (y - dy + dy * k), d = Math.hypot(ox, oy);
      if (d > 42) continue;
      const push = (1 - d / 42) * 210 + 50, v = Math.min(len * 26, 520); hit++;
      l.vx = l.vx * .4 + dx / len * v + ox / (d + 1) * push; l.vy = l.vy * .4 + dy / len * v + oy / (d + 1) * push; l.spin += (Math.random() - .5) * 9;
    }
    if (hit && this.scene.time.now > this.hush) { rustle(1700 + Math.random() * 2300, .1, Math.min(.16, .04 + hit * .012)); buzz(4); this.hush = this.scene.time.now + 45; }
  }
  update(dt: number) {
    let over = 0; const drag = Math.exp(-4.2 * dt);
    for (const l of this.all) { l.i.x += l.vx * dt; l.i.y += l.vy * dt; l.i.rotation += l.spin * dt; l.vx *= drag; l.vy *= drag; l.spin *= drag; if (l.i.x > 72 && l.i.x < 288 && l.i.y > 130 && l.i.y < 258) over++; }
    if (over <= 5) { if (!this.found) for (const l of this.all) if (l.i.x > 60 && l.i.x < 300 && l.i.y > 120 && l.i.y < 268) l.vy += l.i.y < 194 ? -420 : 420; this.reveal(); }
  }
}

// 2. A lantern over dark bark. Scratches show only in its light.
class Lantern extends Toy {
  private specks!: { i: Img; mark: number; seen: number }[]; private lamp!: Phaser.GameObjects.Container; private glow!: Img; private tx = 66; private ty = 326; private held = false; private lit!: number[];
  build() {
    const w = this.word.length, boxes: Stroke[][] = [layWord('O', 62, 60, 66, 84), layWord('W', 142, 158, 92, 80), layWord('L', 252, 246, 50, 84)].flat();
    this.marks = boxes.flat(); this.lit = Array(w).fill(0); this.specks = [];
    this.pic(this.tex('trunk', SW, SH + 240, c => {
      c.translate(0, 180);
      c.fillStyle = '#16272a'; c.beginPath(); c.moveTo(52, -180); c.quadraticCurveTo(38, 220, 0, 440); c.lineTo(360, 440); c.quadraticCurveTo(326, 220, 310, -180); c.fill(); c.clip();
      const r = rng(5); c.lineCap = 'round'; for (let k = 0; k < 180; k++) { const x = r() * 360, y = r() * 600 - 180, l = 20 + r() * 70; c.strokeStyle = r() > .5 ? 'rgba(4,12,16,.55)' : 'rgba(74,104,96,.22)'; c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 16 - 8, y + l / 2, x + r() * 8, y + l); c.stroke(); }
    }), 0, -200, 0, 0);
    this.glow = this.halo(150, '255,190,90', 0, 0).setAlpha(.75);
    const add = (x: number, y: number, mark: number, s: number) => { const i = this.scene.add.image(x, y, 'dot').setTint(mark < 0 ? 0xb98a55 : 0xffe9a8).setScale(s).setAlpha(0); this.box.add(i); this.specks.push({ i, mark, seen: 0 }); };
    const r = rng(9); for (let k = 0; k < 90; k++) add(40 + r() * 280, 20 + r() * 340, -1, .1 + r() * .18);
    boxes.forEach((l, m) => dots(l, 4).forEach(([x, y]) => add(x, y, m, .5)));
    this.lamp = this.scene.add.container(this.tx, this.ty); this.box.add(this.lamp);
    const body = this.pic(this.tex('lamp', 60, 84, c => { c.strokeStyle = '#e0b061'; c.lineWidth = 4; c.beginPath(); c.arc(30, 20, 15, Math.PI, 0); c.stroke(); c.fillStyle = '#ffe28c'; c.beginPath(); c.roundRect(13, 28, 34, 40, 8); c.fill(); c.fillStyle = '#fffbe0'; c.beginPath(); c.ellipse(30, 50, 7, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#8b5a28'; c.beginPath(); c.roundRect(9, 20, 42, 11, 4); c.fill(); c.beginPath(); c.roundRect(9, 66, 42, 11, 4); c.fill(); c.fillRect(13, 28, 3, 40); c.fillRect(44, 28, 3, 40); }), 0, 0); this.lamp.add(body);
  }
  down(x: number, y: number) { this.held = true; this.aim(x, y); tone(1500, 1500, .16, .05); }
  move(x: number, y: number) { if (this.held) this.aim(x, y); }
  private aim(x: number, y: number) { this.tx = clamp(x, 0, SW); this.ty = clamp(y - 30, 0, SH - 20); }          // held a little above the finger, so the hand never covers it
  up() { this.held = false; }
  update(dt: number, now: number) {
    const L = this.lamp, ox = L.x; L.x = near(L.x, this.tx, 13, dt); L.y = near(L.y, this.ty, 13, dt); L.rotation = near(L.rotation, clamp((ox - L.x) / (dt * 900 + .001), -.45, .45), 7, dt);
    this.glow.setPosition(L.x, L.y + 6).setScale((1 + Math.sin(now / 230) * .025 + Math.sin(now / 97) * .012) / this.res);
    const sum = this.lit.map(() => [0, 0]);
    for (const s of this.specks) {
      const k = clamp(1.25 - Math.hypot(s.i.x - L.x, s.i.y - L.y) / 88, 0, 1);
      if (s.mark >= 0) { s.seen = Math.max(s.seen, k); sum[s.mark][0]++; if (s.seen > .3) sum[s.mark][1]++; }
      s.i.setAlpha(this.found && s.mark >= 0 ? near(s.i.alpha, 1, 3, dt) : Math.max(k, s.mark >= 0 && this.lit[s.mark] ? .3 : 0));
    }
    sum.forEach(([n, y], m) => { if (!this.lit[m] && y > n * .94) { this.lit[m] = 1; tone(660 + m * 130, 660 + m * 130, .5, .1); buzz(10); } });
    if (this.lit.every(Boolean)) this.reveal();
  }
}

// 3. A nibbled leaf over a rock covered in letters.
const HOLES: Pt[] = [[-88, 6], [-30, -28], [28, 22], [86, -8]], HOME: Pt = [174, 178];
class Holes extends Toy {
  private leaf!: Phaser.GameObjects.Container; private grab: Pt | null = null; private hush = 0;
  build() {
    this.pic(this.tex('slab', SW, SH, c => {
      rock(c, 180, 188, 176, 180, 21, '#cfcdb2', '#929a83'); const r = rng(31); c.textAlign = 'center'; c.textBaseline = 'middle';
      const put = (ch: string, x: number, y: number) => { c.font = '800 25px Figtree, system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,240,.7)'; c.fillText(ch, x + .8, y + 1.6); c.fillStyle = '#44564c'; c.fillText(ch, x, y); };
      const real = HOLES.map(([x, y], i) => [HOME[0] + x, HOME[1] + y, this.word[i]] as const); real.forEach(([x, y, ch]) => put(ch, x, y));
      const used: Pt[] = real.map(([x, y]) => [x, y]);
      for (let k = 0, n = 0; k < 4000 && n < 62; k++) { const x = 34 + r() * 292, y = 44 + r() * 288; if (Math.hypot((x - 180) / 160, (y - 188) / 162) > 1 || used.some(u => Math.hypot(u[0] - x, u[1] - y) < 31)) continue; used.push([x, y]); n++; put('AFNSREOTLHKUM'[Math.floor(r() * 13)], x, y); }
      c.save(); c.translate(...HOME); leafPath(c, 292, 168); c.strokeStyle = 'rgba(66,58,36,.62)'; c.lineWidth = 3; c.setLineDash([9, 6]); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(-146, 0); c.quadraticCurveTo(-160, 4, -168, 20); c.stroke(); c.restore();
    }), 0, 0, 0, 0);
    this.leaf = this.scene.add.container(212, 292); this.box.add(this.leaf); this.leaf.setRotation(.0);
    this.marks = HOLES.map(([x, y]) => Array.from({ length: 21 }, (_, i) => [HOME[0] + x + Math.cos(i / 20 * TAU) * 21, HOME[1] + y + Math.sin(i / 20 * TAU) * 21] as Pt));
    this.leaf.add(this.pic(this.tex('nibbled', 380, 210, c => {
      c.translate(200, 100); const punch = () => { c.globalCompositeOperation = 'destination-out'; HOLES.forEach(([x, y], i) => { blob(c, x, y, 21, 21, .12, 50 + i); c.fill(); }); c.globalCompositeOperation = 'source-over'; };
      c.strokeStyle = '#2f6b33'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-140, 0); c.quadraticCurveTo(-160, 4, -168, 20); c.stroke();
      const g = c.createLinearGradient(0, -80, 0, 80); g.addColorStop(0, '#7fbe4c'); g.addColorStop(1, '#3f8a3c'); c.fillStyle = g; leafPath(c, 292, 168); c.fill();
      c.strokeStyle = 'rgba(222,244,160,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-142, 0); c.lineTo(140, 0); c.stroke(); c.lineWidth = 1.6; for (let x = -104; x < 120; x += 32) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 14, -26, x + 34, -44 + Math.abs(x) * .16); c.moveTo(x, 0); c.quadraticCurveTo(x + 14, 26, x + 34, 44 - Math.abs(x) * .16); c.stroke(); }
      HOLES.forEach(([x, y], i) => { blob(c, x, y, 25, 25, .12, 50 + i); c.fillStyle = '#2c6a30'; c.fill(); }); punch();
    }), 0, 0, 200 / 380, 100 / 210));
  }
  down(x: number, y: number) { if (this.found) return; this.grab = [this.leaf.x - x, this.leaf.y - y]; rustle(1400, .12, .1); buzz(6); this.scene.tweens.add({ targets: this.leaf, scale: 1.03, duration: 110 }); }
  move(x: number, y: number, dx: number, dy: number) {
    if (!this.grab || this.found) return; this.leaf.setPosition(clamp(x + this.grab[0], 20, 340), clamp(y + this.grab[1], 30, 360));
    if (Math.hypot(dx, dy) > 2 && this.scene.time.now > this.hush) { rustle(800 + Math.random() * 500, .08, .05); this.hush = this.scene.time.now + 80; }
    if (Math.hypot(this.leaf.x - HOME[0], this.leaf.y - HOME[1]) < 9) { this.grab = null; this.found = true; thunk(); this.scene.tweens.add({ targets: this.leaf, x: HOME[0], y: HOME[1], scale: 1, duration: 170, ease: 'Back.easeOut', onComplete: () => { this.found = false; this.reveal(); } }); }
  }
  up() { if (this.grab) this.scene.tweens.add({ targets: this.leaf, scale: 1, duration: 140 }); this.grab = null; }
}

// 4. A patch of puffballs. Most of them pop.
class Puffs extends Toy {
  private all!: { i: Img; firm: boolean; done: boolean }[]; private left = 0; private popper!: Popper; private cap = '';
  build() {
    this.pic(this.tex('log', SW, SH, c => { c.fillStyle = 'rgba(8,28,24,.4)'; c.beginPath(); c.ellipse(180, 330, 174, 18, 0, 0, TAU); c.fill(); c.fillStyle = '#4a3020'; c.beginPath(); c.roundRect(2, 58, 356, 270, 40); c.fill(); c.fillStyle = '#6a4930'; c.beginPath(); c.roundRect(2, 54, 356, 250, 40); c.fill(); c.save(); c.clip(); const r = rng(3); for (let k = 0; k < 60; k++) { c.fillStyle = k % 2 ? 'rgba(40,24,14,.4)' : 'rgba(160,118,74,.3)'; c.fillRect(r() * 360 - 30, 60 + r() * 240, 40 + r() * 100, 3); } c.fillStyle = '#7ca048'; for (let x = -10; x < 370; x += 13) { c.beginPath(); c.arc(x, 56 + r() * 5, 10 + r() * 8, 0, TAU); c.fill(); } c.restore(); }), 0, 0, 0, 0);
    const dimple = this.tex('dimple', 34, 34, c => { c.fillStyle = 'rgba(36,20,12,.5)'; c.beginPath(); c.arc(17, 18, 11, 0, TAU); c.fill(); });
    const puff = this.tex('puff', 34, 34, c => { c.fillStyle = 'rgba(30,16,8,.45)'; c.beginPath(); c.arc(17, 19, 14.5, 0, TAU); c.fill(); const g = c.createRadialGradient(12, 10, 1, 17, 16, 16); g.addColorStop(0, '#fffdf0'); g.addColorStop(.6, '#efe2c4'); g.addColorStop(1, '#c4aa82'); c.fillStyle = g; c.beginPath(); c.arc(17, 16, 14.5, 0, TAU); c.fill(); c.fillStyle = '#a98d66'; c.beginPath(); c.arc(17, 15, 1.8, 0, TAU); c.fill(); });
    this.cap = this.tex('cap', 34, 34, c => { c.fillStyle = 'rgba(30,16,8,.45)'; c.beginPath(); c.arc(17, 19, 14.5, 0, TAU); c.fill(); c.fillStyle = '#a92f1e'; c.beginPath(); c.arc(17, 17, 14.5, 0, TAU); c.fill(); c.fillStyle = '#e4512f'; c.beginPath(); c.arc(17, 15.5, 13.8, 0, TAU); c.fill(); c.fillStyle = '#fff3dc'; for (const [x, y, s] of [[12, 11, 3.2], [22, 14, 2.6], [15, 21, 2.4]]) { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } });
    this.all = []; PUFFS.forEach((row, y) => [...row].forEach((ch, x) => { const X = 25 + x * 31, Y = 88 + y * 31; this.pic(dimple, X, Y); const i = this.pic(puff, X, Y); if (ch !== '#') this.left++; this.all.push({ i, firm: ch === '#', done: false }); }));
    this.marks = this.all.filter(o => o.firm).map(o => [[o.i.x, o.i.y], [o.i.x, o.i.y]]);
    this.popper = new Popper(this.scene, 30);
  }
  down(x: number, y: number) { this.poke(x, y); }
  move(x: number, y: number, dx: number, dy: number) { const n = Math.ceil(Math.hypot(dx, dy) / 9); for (let k = 0; k < n; k++) this.poke(x - dx * k / n, y - dy * k / n); }
  private poke(x: number, y: number) {
    const p = this.all.find(o => !o.done && Math.hypot(o.i.x - x, o.i.y - y) < 17); if (!p) return;
    p.done = true; if (p.firm) this.harden(p.i); else this.burst(p.i);
  }
  private harden(i: Img) { i.setTexture(this.cap); tone(880, 860, .3, .13); tone(1760, 1740, .12, .05); buzz([6, 24, 6]); const s = 1 / this.res; this.scene.tweens.add({ targets: i, scaleX: s * 1.2, scaleY: s * .8, duration: 70, yoyo: true, onComplete: () => i.setScale(s) }); }
  private burst(i: Img) {
    const b = this.box; this.popper.pop(b.x + i.x * b.scale, b.y + i.y * b.scale, 15 * b.scale); this.scene.tweens.add({ targets: i, scale: 0, duration: 70, onComplete: () => i.setVisible(false) });
    if (--this.left === 5) this.all.filter(o => !o.done && !o.firm).forEach((o, k) => { o.done = true; this.scene.time.delayedCall(120 + k * 90, () => { if (o.i.active) this.burst(o.i); }); });   // the last few go by themselves
    if (this.left === 0) { this.all.filter(o => o.firm && !o.done).forEach(o => { o.done = true; this.harden(o.i); }); this.reveal(); }
  }
}

// 5. Seven birch logs that slide. Thin enough that no single log gives the word away.
const LOG = 41;
class Logs extends Toy {
  private logs!: { i: Img; x: number; to: number }[]; private held = -1; private notch = 0;
  build() {
    const w = this.lay(48, 64, 264, 246), from = [-64, 48, -26, 74, -52, 30, -84]; this.logs = [];
    for (let k = 0; k < 7; k++) {
      const y = 23 + LOG * (k + .5) + 1;
      const key = this.tex('birch' + k, 560, LOG + 2, c => {
        c.beginPath(); c.roundRect(2, 1, 556, LOG, 16); c.fillStyle = '#7d7462'; c.fill(); c.beginPath(); c.roundRect(2, 0, 556, LOG - 2, 16); const g = c.createLinearGradient(0, 0, 0, LOG); g.addColorStop(0, '#fffbea'); g.addColorStop(.55, '#ece3c8'); g.addColorStop(1, '#b9ab8b'); c.fillStyle = g; c.fill(); c.clip();
        const r = rng(k * 7 + 2); for (let n = 0; n < 24; n++) { c.fillStyle = 'rgba(92,80,62,' + (.18 + r() * .3) + ')'; c.beginPath(); c.ellipse(r() * 560, r() * LOG, 5 + r() * 16, 1.4, 0, 0, TAU); c.fill(); }
        c.translate(100, -y); carve(c, w, 14, '#4d3423', '#ffffff');
      });
      this.logs.push({ i: this.pic(key, from[k] - 100, y, 0, 0), x: from[k], to: from[k] });
    }
  }
  down(_x: number, y: number) { const k = Math.floor((y - 24 - LOG / 2) / LOG); if (k >= 0 && k < 7 && !this.found) { this.held = k; tone(260, 200, .05, .2); buzz(7); } }
  move(_x: number, _y: number, dx: number) { if (this.held < 0 || this.found) return; const l = this.logs[this.held]; l.to = clamp(l.to + dx, -96, 96); }
  up() {
    if (this.held < 0) return; const l = this.logs[this.held], other = this.logs.find(o => o !== l && Math.abs(o.to - l.to) < 9); this.held = -1;
    if (Math.abs(l.to) < 9) { l.to = 0; thunk(); } else if (other) { l.to = other.to; thunk(); } else rustle(500, .06, .06);
    if (this.logs.every(o => o.to === this.logs[0].to)) { this.found = true; this.logs.forEach(o => { o.to = 0; }); this.scene.time.delayedCall(380, () => { this.found = false; this.reveal(); }); }
  }
  update(dt: number) {
    this.logs.forEach((l, k) => { l.x = near(l.x, l.to, 24, dt); l.i.x = l.x - 100; if (k === this.held) { const n = Math.round(l.x / 13); if (n !== this.notch) { this.notch = n; tone(170 + k * 22, 130 + k * 20, .05, .2); rustle(420, .05, .06); buzz(4); } } });
  }
}

// 6. Twigs in a pond. The mirror image finishes the letters.
class Pond extends Toy {
  private twig!: Img; private mirror!: Img; private water!: Phaser.GameObjects.Graphics; private lily!: Img; private level = 128; private to = 128; private held = false; private hush = 0; private wake = 0;
  build() {
    const w = this.lay(46, 112, 268, 160), top: Stroke[] = [];
    for (const [a, b] of segments(w)) { let p = a, q = b; if (p[1] > q[1]) [p, q] = [q, p]; if (p[1] > 192.5) continue; if (q[1] > 192) { const t = (192 - p[1]) / (q[1] - p[1] || 1); q = [p[0] + (q[0] - p[0]) * t, 192]; } top.push([p, q]); }
    const junk: Stroke[] = [], feet = [...new Set(top.flat().filter(p => Math.abs(p[1] - 192) < 1).map(p => Math.round(p[0])))], r = rng(8);
    feet.forEach((x, i) => { const x2 = x + (i % 2 ? 26 : -22) + r() * 10; junk.push([[x, 192], [x2, 232 + r() * 24], [x + r() * 40 - 20, 330]], [[x2, 240], [x2 + (r() > .5 ? 30 : -30), 222 + r() * 20]]); });
    const draw = (c: C) => { ink(c, [...top, ...junk], 15, '#3d2616'); ink(c, [...top, ...junk], 9, '#7a5030'); c.translate(-1.5, -2); ink(c, [...top, ...junk], 2.4, '#c08e58'); };
    this.pic(this.tex('mist', SW, SH, c => { const g = c.createRadialGradient(180, 190, 30, 180, 190, 190); g.addColorStop(0, 'rgba(255,246,206,.92)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, SW, SH); }), 0, 0, 0, 0);
    this.water = this.lines();
    this.twig = this.pic(this.tex('twigs', SW, 340, draw), 0, 0, 0, 0);
    this.mirror = this.pic(this.tex('twigs-flip', SW, 340, c => { c.translate(0, 340); c.scale(1, -1); draw(c); }), 0, 0, 0, 0).setAlpha(.86);
    this.lily = this.pic(this.tex('lily', 74, 36, c => { c.fillStyle = '#2e6b45'; c.beginPath(); c.ellipse(37, 23, 35, 10, 0, .25, TAU - .1); c.lineTo(37, 23); c.fill(); c.fillStyle = '#66a955'; c.beginPath(); c.ellipse(37, 20, 34, 9, 0, .25, TAU - .1); c.lineTo(37, 20); c.fill(); c.fillStyle = '#ffd9df'; for (let i = -2; i < 3; i++) { c.beginPath(); c.ellipse(30 + i * 6, 11, 4, 9, i * .35, 0, TAU); c.fill(); } c.fillStyle = '#f7c948'; c.beginPath(); c.arc(30, 15, 3, 0, TAU); c.fill(); }), 322, 128, .5, .62);
    this.show(0);
  }
  down() { this.held = !this.found; this.wake = 5; tone(420, 700, .06, .2); buzz(6); }
  move(_x: number, _y: number, _dx: number, dy: number) {
    if (!this.held || this.found) return; this.to = clamp(this.to + dy, 126, 330); this.wake = Math.min(9, this.wake + Math.abs(dy) * .3);
    if (Math.abs(dy) > .8 && this.scene.time.now > this.hush) { const f = 260 + (330 - this.to) * 1.8 + Math.random() * 90; tone(f, f * 1.6, .055, .15); buzz(4); this.hush = this.scene.time.now + 60 + Math.random() * 40; }
    if (Math.abs(this.to - 192) < 3.5) this.settle();
  }
  up() { if (this.held && Math.abs(this.to - 192) < 13) this.settle(); this.held = false; }
  private settle() { this.to = 192; this.held = false; this.found = true; thunk(); this.scene.time.delayedCall(420, () => { this.found = false; this.reveal(); }); }
  update(dt: number, now: number) { this.level = near(this.level, this.to, 14, dt); this.wake = near(this.wake, calm.matches ? 0 : 1.1, 1.6, dt); this.show(now); }
  private show(now: number) {
    const L = this.level, k = this.res, y = (x: number) => L + Math.sin(x / 34 + now / 420) * this.wake * .7;
    this.twig.setCrop(0, 0, SW * k, L * k); this.mirror.setPosition(Math.sin(now / 500) * this.wake * .4, 2 * L - 340).setCrop(0, (340 - L) * k, SW * k, L * k);
    const g = this.water.clear(), pts = [{ x: -900, y: 520 }]; for (let x = -900; x <= 1260; x += 20) pts.push({ x, y: y(x) }); pts.push({ x: 1260, y: 520 });
    g.fillStyle(0x86b9a2, 1).fillPoints(pts as Phaser.Math.Vector2[], true); g.fillStyle(0x4d9088, .4).fillRect(-900, L + 92, 2160, 420);
    g.lineStyle(3, 0xf4ffe2, .95).strokePoints(pts.slice(1, -1) as Phaser.Math.Vector2[], false); g.lineStyle(2, 0xf4ffe2, .35); for (let i = 0; i < 9; i++) { const X = (i * 137) % 420 - 30 + Math.sin(now / 900 + i) * 8, Y = L + 16 + i * 17; g.lineBetween(X, Y, X + 34 + i * 3, Y); }
    this.lily.setY(y(322)).setRotation(Math.cos(322 / 34 + now / 420) * this.wake * .018);
  }
}

// 7. A small cloud over dry grooves.
class Rain extends Toy {
  private groove!: { x: number; y: number; i: Img; wet: boolean }[]; private cloud!: Phaser.GameObjects.Container; private drops: { x: number; y: number; end: number }[] = []; private g!: Phaser.GameObjects.Graphics; private splash: { x: number; y: number; t: number }[] = []; private tx = 60; private ty = 40; private held = false; private due = 0; private hush = 0; private n = 0;
  build() {
    const w = this.lay(50, 176, 260, 120);
    this.pic(this.tex('boulder', SW, SH, c => { rock(c, 180, 236, 174, 128, 14, '#aeb39c', '#76806f'); carve(c, w, 11, 'rgba(92,104,90,.09)', 'rgba(230,234,212,.05)'); const r = rng(44); for (let i = 0; i < 16; i++) { const x = 40 + r() * 260, y = 145 + r() * 180; carve(c, [[[x, y], [x + 14 + r() * 26, y + r() * 30 - 15]]], 5, 'rgba(92,104,90,.35)', 'rgba(230,234,212,.22)'); } }), 0, 0, 0, 0);
    this.groove = dots(w, 4.5).map(([x, y]) => { const i = this.scene.add.image(x, y, 'dot').setTint(0x1c7fb0).setScale(0); this.box.add(i); return { x, y, i, wet: false }; });
    this.g = this.lines(); this.cloud = this.scene.add.container(this.tx, this.ty); this.box.add(this.cloud);
    this.cloud.add(this.pic(this.tex('cloud', 130, 80, c => { const puff = (o: number, col: string) => { c.fillStyle = col; for (const [x, y, s] of [[34, 48, 22], [62, 34, 27], [92, 46, 23], [62, 52, 20]]) { c.beginPath(); c.arc(x, y + o, s, 0, TAU); c.fill(); } }; puff(5, '#7793a0'); puff(0, '#e9f3ef'); c.fillStyle = '#fff'; c.beginPath(); c.arc(54, 26, 13, 0, TAU); c.fill(); }), 0, 0));
  }
  down(x: number, y: number) { this.held = true; this.move(x, y); }
  move(x: number, y: number) { if (this.held) { this.tx = clamp(x, 10, 350); this.ty = clamp(y - 66, 26, 150); } }
  up() { this.held = false; }
  update(dt: number) {
    const c = this.cloud, sx = c.x; c.x = near(c.x, this.tx, 9, dt); c.y = near(c.y, this.ty, 9, dt); const v = Math.abs(c.x - sx) / (dt + .001); c.setScale(1 + Math.min(.12, v / 5000), 1 - Math.min(.09, v / 6000));
    if (this.held && !this.found) for (this.due += dt * 78; this.due > 1; this.due--) this.drops.push({ x: c.x + (Math.random() - .5) * 96, y: c.y + 26, end: 150 + Math.random() * 172 });
    const g = this.g.clear(); g.lineStyle(2.4, 0xe8fbff, .9);
    this.drops = this.drops.filter(d => { d.y += 620 * dt; if (d.y < d.end) { g.lineBetween(d.x, d.y - 13, d.x, d.y); return true; } this.land(d.x, d.end); return false; });
    this.splash = this.splash.filter(s => { s.t += dt * 4; if (s.t > 1) return false; g.lineStyle(1.6, 0xe8fbff, 1 - s.t).strokeEllipse(s.x, s.y, 5 + s.t * 15, 3 + s.t * 7); return true; });
  }
  private land(x: number, y: number) {
    this.splash.push({ x, y, t: 0 }); let got = 0;
    for (const d of this.groove) if (!d.wet && Math.hypot(d.x - x, d.y - y) < 15) { this.fill(d); got++; }
    if (this.scene.time.now > this.hush) { const f = got ? 700 + this.n / this.groove.length * 900 + Math.random() * 120 : 1900 + Math.random() * 900; tone(f, f * 1.5, .045, got ? .15 : .035); if (got) buzz(4); this.hush = this.scene.time.now + 42; }
    if (this.n > this.groove.length * .93 && !this.found) { this.groove.forEach(d => { if (!d.wet) this.fill(d); }); this.reveal(); }
  }
  private fill(d: { i: Img; wet: boolean }) { d.wet = true; this.n++; this.scene.tweens.add({ targets: d.i, scale: .74, duration: 240, ease: 'Back.easeOut' }); }
}

// 8. A resting moth. One wing holds half of every letter.
class Wings extends Toy {
  private left: Img[] = []; private right: Img[] = []; private fold = 0; private to = 0; private held = 0; private dust = 0; private notch = 0;
  build() {
    const w = this.lay(197, 142, 124, 82, .34), segs = segments(w), half = (n: number) => segs.filter((_, i) => i % 2 === n) as Stroke[];
    const wing = (c: C) => {
      const shape = (k: number) => { c.beginPath(); c.moveTo(8, 118); c.bezierCurveTo(40, 40 - k, 120, 14 - k, 168 + k, 30 - k); c.bezierCurveTo(182 + k, 80, 164, 150, 130, 186 + k); c.bezierCurveTo(150, 250 + k, 90, 296 + k, 62, 268 + k); c.bezierCurveTo(38, 236, 16, 190, 8, 150); c.closePath(); };
      shape(0); c.fillStyle = '#6c4a3a'; c.fill(); c.save(); c.clip(); shape(-14); const g = c.createRadialGradient(20, 130, 10, 60, 130, 170); g.addColorStop(0, '#b98f6d'); g.addColorStop(1, '#8a6048'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(240,206,160,.28)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(8, 130); c.quadraticCurveTo(80, 90 + i * 16, 180, i * 38 - 10); c.stroke(); } c.restore();
      for (const [x, y, s] of [[92, 238, 17]]) { c.fillStyle = '#f0c98a'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); c.fillStyle = '#35222a'; c.beginPath(); c.arc(x, y, s * .6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 3, y - 3, 3, 0, TAU); c.fill(); }
    };
    const plain = this.tex('wing', 190, 310, wing), mark = (n: number) => this.tex('wing-mark' + n, 190, 310, c => { c.translate(-180, -44); ink(c, half(n), 11, 'rgba(60,34,30,.55)'); ink(c, half(n), 7, '#ffedbb'); });
    // Fills first, markings after, so both halves show through once the wings overlap.
    this.right = [this.pic(plain, 180, 44, 0, 0)]; this.left = [this.pic(plain, 180, 44, 0, 0)];
    this.right.push(this.pic(mark(0), 180, 44, 0, 0)); this.left.push(this.pic(mark(1), 180, 44, 0, 0));
    this.pic(this.tex('moth', 80, 260, c => { c.strokeStyle = '#f0c98a'; c.lineWidth = 4; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(40 + s * 5, 48); c.quadraticCurveTo(40 + s * 12, 12, 40 + s * 32, 8); c.stroke(); } c.fillStyle = '#4b2f2b'; c.beginPath(); c.ellipse(40, 150, 14, 78, 0, 0, TAU); c.fill(); c.fillStyle = '#d9b48a'; c.beginPath(); c.ellipse(40, 92, 18, 32, 0, 0, TAU); c.fill(); c.fillStyle = '#4b2f2b'; c.beginPath(); c.arc(40, 56, 14, 0, TAU); c.fill(); c.strokeStyle = '#d9b48a'; c.lineWidth = 3; for (let y = 134; y < 210; y += 15) { c.beginPath(); c.moveTo(29, y); c.quadraticCurveTo(40, y + 6, 51, y); c.stroke(); } }), 180, 40, .5, 0);
    this.show(0);
  }
  down(x: number) { if (this.found) return; this.held = x < 180 ? -1 : 1; if (this.held > 0 && this.to > .5) this.held = -1; rustle(2600, .1, .08); buzz(5); if (this.held > 0) this.dust = 1; }
  move(x: number) { if (this.held < 0 && !this.found) this.to = clamp((x - 40) / 270, 0, 1); }
  up() { if (this.held < 0 && !this.found) { this.to = this.to > .72 ? 1 : 0; if (this.to) { this.found = true; thunk(); this.scene.time.delayedCall(360, () => { this.found = false; this.reveal(); }); } else rustle(1500, .16, .1); } this.held = 0; }
  update(dt: number, now: number) { this.fold = near(this.fold, this.to, 12, dt); this.dust = near(this.dust, 0, 3, dt); const n = Math.round(this.fold * 9); if (n !== this.notch) { this.notch = n; rustle(1800 + n * 160, .07, .07); buzz(4); } this.show(now); }
  private show(now: number) {
    const s = 1 / this.res, idle = calm.matches ? 0 : Math.sin(now / 900) * .025, f = Math.cos(this.fold * Math.PI), open = 1 - this.fold;
    this.left.forEach(i => i.setScale((-f + idle * open) * s, s)); this.right.forEach(i => i.setScale((1 - idle * open - Math.abs(Math.sin(now / 60)) * this.dust * .25) * s, s));
  }
}

// 9. A cut log whose rings turn, with a ratchet.
const STEP = Math.PI / 12;
class Rings extends Toy {
  private rings!: { i: Img; a: number; to: number; r: number }[]; private held = -1; private last = 0; private free = 0; private notch = 0;
  build() {
    const w = this.lay(62, 134, 236, 112, .3), R = [168, 126, 86, 46], turn = [5, -7, 8, 0];
    this.rings = R.map((r, k) => {
      const key = this.tex('ring' + k, 360, 360, c => {
        c.save(); c.beginPath(); c.arc(180, 180, r, 0, TAU); if (k < 3) c.arc(180, 180, R[k + 1] + 1, 0, TAU, true); c.clip();
        const g = c.createRadialGradient(180, 180, 10, 180, 180, 170); g.addColorStop(0, k % 2 ? '#e2b06c' : '#d29a58'); g.addColorStop(1, k % 2 ? '#edc88c' : '#dcab6a'); c.fillStyle = g; c.fillRect(0, 0, 360, 360);
        c.strokeStyle = 'rgba(130,78,36,.35)'; for (let q = 8; q < r; q += 9) { c.lineWidth = 1 + q % 4 * .4; c.beginPath(); c.ellipse(180, 180, q, q * .985, k, 0, TAU); c.stroke(); }
        if (!k) { c.strokeStyle = '#5a3a24'; c.lineWidth = 24; c.beginPath(); c.arc(180, 180, 168, 0, TAU); c.stroke(); }
        c.translate(0, -10); carve(c, w, 14, '#57301a', '#ffe6b8'); c.restore();
        c.strokeStyle = 'rgba(70,38,18,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(180, 180, r - 1.5, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,238,200,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(180, 180, r - 4, 0, TAU); c.stroke();
      });
      return { i: this.pic(key, 180, 190).setRotation(turn[k] * STEP), a: turn[k] * STEP, to: turn[k] * STEP, r };
    });
  }
  down(x: number, y: number) {
    if (this.found) return; const d = Math.hypot(x - 180, y - 190); this.held = d > 182 || d < 40 ? -1 : d > 126 ? 0 : d > 86 ? 1 : 2; this.last = Math.atan2(y - 190, x - 180);
    if (this.held >= 0) { this.free = this.rings[this.held].to; this.notch = Math.round(this.free / STEP); click(300); }
  }
  move(x: number, y: number) {
    if (this.held < 0 || this.found) return; const a = Math.atan2(y - 190, x - 180); this.free += Phaser.Math.Angle.Wrap(a - this.last); this.last = a;
    const n = Math.round(this.free / STEP), pull = this.free / STEP - n; this.rings[this.held].to = (n + pull * Math.abs(pull) * 1.3) * STEP;       // sticks a little at every notch
    if (n !== this.notch) { this.notch = n; click(420 + this.held * 130 + (n % 2 ? 30 : 0)); }
  }
  up() {
    if (this.held < 0) return; const r = this.rings[this.held]; r.to = Math.round(this.free / STEP) * STEP; const home = (o: { to: number }) => Math.abs(Phaser.Math.Angle.Wrap(o.to)) < .01;
    if (home(r)) thunk(); this.held = -1; if (this.rings.every(home)) { this.found = true; this.scene.time.delayedCall(260, () => { this.found = false; this.reveal(); }); }
  }
  update(dt: number) { this.rings.forEach(r => { r.a = near(r.a, r.to, 26, dt); r.i.rotation = r.a; }); }
}

// 10. Fireflies that gather for as long as the flower is held.
class Fireflies extends Toy {
  private flies!: { i: Img; x: number; y: number; vx: number; vy: number; tx: number; ty: number; s: number }[]; private hold = 0; private held = false; private petals: Img[] = []; private glow!: Img; private note = 0;
  build() {
    const w = this.lay(42, 70, 276, 112), at = dots(w, 9), r = rng(17);
    this.glow = this.halo(110, '255,240,190', 180, 306).setAlpha(.3);
    this.pic(this.tex('stem', 120, 90, c => { c.strokeStyle = '#4b8a4e'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(60, 0); c.quadraticCurveTo(54, 40, 62, 90); c.stroke(); c.fillStyle = '#3c7746'; for (const s of [-1, 1]) { c.save(); c.translate(60 + s * 26, 50); c.rotate(s * -.5); leafPath(c, 54, 26); c.fill(); c.restore(); } }), 180, 306, .5, 0);
    const petal = this.tex('petal', 44, 78, c => { const g = c.createLinearGradient(0, 0, 0, 78); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9d6c4'); c.fillStyle = g; c.beginPath(); c.moveTo(22, 76); c.bezierCurveTo(-8, 44, 6, 10, 22, 2); c.bezierCurveTo(38, 10, 52, 44, 22, 76); c.fill(); c.strokeStyle = 'rgba(110,140,120,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(22, 70); c.lineTo(22, 18); c.stroke(); });
    this.petals = [0, 1, 2, 3, 4, 5, 6].map(() => this.pic(petal, 180, 312, .5, 76 / 78)); this.pic(this.tex('heart', 24, 24, c => { c.fillStyle = '#f4c04a'; c.beginPath(); c.arc(12, 12, 10, 0, TAU); c.fill(); }), 180, 306);
    const fly = this.tex('fly', 26, 26, c => { const g = c.createRadialGradient(13, 13, 0, 13, 13, 13); g.addColorStop(0, '#fffde0'); g.addColorStop(.28, '#ffe36e'); g.addColorStop(.45, 'rgba(240,200,70,.4)'); g.addColorStop(1, 'rgba(220,190,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 26, 26); });
    this.flies = at.map(([tx, ty]) => { const x = r() * 360, y = 10 + r() * 270; return { i: this.pic(fly, x, y).setBlendMode(ADD), x, y, vx: 0, vy: 0, tx, ty, s: r() * 100 }; });
  }
  down(x: number, y: number) { if (!this.found && Math.hypot(x - 180, y - 290) < 82) { this.held = true; buzz(10); tone(330, 330, .5, .12); } }
  up() { this.held = false; }
  update(dt: number, now: number) {
    this.hold = this.found ? 1 : clamp(this.hold + (this.held ? dt / 2.9 : -dt / 1.1), 0, 1); const h = this.hold;
    if (this.held && Math.floor(h * 8) > this.note) { this.note = Math.floor(h * 8); const f = 330 * [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5, 3][this.note]; tone(f, f, .6, .09); buzz(6); } if (!this.held) this.note = Math.floor(h * 8);
    this.petals.forEach((p, i) => p.setRotation((i - 3) * (.09 + h * .37)).setScale((1 + h * .08) / this.res)); this.glow.setAlpha(.25 + h * .7).setScale((.8 + h * .6) / this.res);
    const pull = h * h * 90, drag = Math.exp(-(1.4 + h * 11) * dt);
    for (const f of this.flies) {
      const w = (1 - h) * 105 + 5; f.vx += (Math.sin(now / 700 + f.s) * w + Math.sin(now / 310 + f.s * 3) * w * .7 + (f.tx - f.x) * pull + (180 - f.x) * .12 * (1 - h)) * dt; f.vy += (Math.cos(now / 620 + f.s * 2) * w + Math.cos(now / 290 + f.s) * w * .7 + (f.ty - f.y) * pull + (135 - f.y) * .16 * (1 - h)) * dt;
      f.vx *= drag; f.vy *= drag; f.x += f.vx * dt; f.y += f.vy * dt; f.i.setPosition(f.x, f.y).setAlpha(h > .75 ? 1 : .55 + Math.sin(now / 260 + f.s) * .4);
    }
    if (h >= 1) this.reveal();
  }
}

// 11. The moon, some hanging twigs, and their shadows.
class Moon extends Toy {
  private at = .12; private to = .12; private moon!: Img; private shade!: Phaser.GameObjects.Graphics; private held = false; private strokes!: Stroke[]; private notch = 0;
  build() {
    this.lay(56, 214, 248, 96); this.strokes = segments(this.marks) as Stroke[];
    this.pic(this.tex('pale', SW, SH, c => rock(c, 180, 260, 176, 108, 27, '#e4e3cf', '#a5ac9c')), 0, 0, 0, 0); this.shade = this.lines();
    this.pic(this.tex('branch', SW, 160, c => {
      ink(c, [[[-10, 92], [90, 84], [200, 90], [370, 78]]], 11, '#2b1d16'); const r = rng(6);
      this.strokes.forEach(([a, b], i) => { const x = 40 + i * 280 / (this.strokes.length - 1), y = 106 + (i % 3) * 14, k = .17, dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k; c.strokeStyle = 'rgba(240,236,210,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 86); c.lineTo(x, y); c.stroke(); ink(c, [[[x - dx, y - dy], [x + dx, y + dy]]], 5, r() > .5 ? '#9a6b43' : '#7c5535'); });
    }), 0, 0, 0, 0);
    this.moon = this.pic(this.tex('moon', 130, 130, c => { const g = c.createRadialGradient(65, 65, 20, 65, 65, 64); g.addColorStop(0, 'rgba(255,248,214,.8)'); g.addColorStop(1, 'rgba(255,248,214,0)'); c.fillStyle = g; c.fillRect(0, 0, 130, 130); c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(65, 65, 29, 0, TAU); c.fill(); c.fillStyle = 'rgba(214,198,150,.55)'; for (const [x, y, s] of [[56, 58, 7], [74, 70, 9], [68, 50, 4], [55, 76, 4]]) { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } }), 0, 0); this.show();
  }
  down(x: number) { if (this.found) return; this.held = true; this.move(x); tone(392, 392, .5, .09); buzz(6); }
  move(x: number) { if (this.held && !this.found) this.to = clamp((x - 34) / 292, 0, 1); }
  up() { if (this.held && !this.found && Math.abs(this.to - MOON_AT) < .045) { this.to = MOON_AT; this.found = true; thunk(); this.scene.time.delayedCall(420, () => { this.found = false; this.reveal(); }); } this.held = false; }
  update(dt: number) { const o = this.at; this.at = near(this.at, this.to, 9, dt); if (Math.abs(o - this.at) > 1e-5 || !this.moon.x) this.show(); const n = Math.round(this.at * 14); if (n !== this.notch) { this.notch = n; if (this.held) { const f = 294 * [1, 1.125, 1.25, 1.5, 1.667][n % 5] * (n > 6 ? 2 : 1); tone(f, f, .45, .07); buzz(4); } } }
  private show() {
    this.moon.setPosition(34 + this.at * 292, 46 - Math.sin(this.at * Math.PI) * 16); const g = this.shade.clear(), off = Math.abs(this.at - MOON_AT);
    this.strokes.forEach(([a, b], i) => { const [dx, dy] = shadowShift(i, this.at), w = 11; for (const [k, al] of [[w + 6 + off * 10, .1], [w, 1]]) { g.lineStyle(k, 0x5b6962, al).lineBetween(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy); if (al > .5) g.fillStyle(0x5b6962, al).fillCircle(a[0] + dx, a[1] + dy, k / 2).fillCircle(b[0] + dx, b[1] + dy, k / 2); } });
  }
}

// 12. Three glassy leaves, each carrying part of the word.
class Stack extends Toy {
  private leaves!: { p: Img; v: Img; x: number; y: number; rot: number; home: boolean }[]; private held = -1; private off: Pt = [0, 0];
  build() {
    const w = this.lay(70, 104, 220, 78), segs = segments(w) as Stroke[];
    this.halo(170, '255,244,196', 180, 146).setAlpha(.8);
    this.pic(this.tex('lightstone', SW, SH, c => { c.fillStyle = '#c9b980'; blob(c, 180, 150, 160, 88, .05, 9); c.fill(); c.fillStyle = '#fff7d6'; blob(c, 180, 144, 158, 84, .05, 9); c.fill(); }), 0, 0, 0, 0);
    const looks = [['#f2a63a', '#b86e10'], ['#e0647a', '#9c2b45'], ['#58b27c', '#22734a']], from = [[104, 256, -.34], [256, 268, .3], [172, 310, .08]];
    const made = looks.map(([a, b], k) => ({
      fill: this.tex('glass' + k, 310, 210, c => { c.translate(155, 105); leafPath(c, 296, 196); c.globalAlpha = .62; c.fillStyle = a; c.fill(); c.globalAlpha = .9; c.strokeStyle = b; c.lineWidth = 3; c.stroke(); c.globalAlpha = .28; c.beginPath(); c.moveTo(-148, 0); c.lineTo(146, 0); c.stroke(); }),
      vein: this.tex('vein' + k, 310, 210, c => { c.translate(155 - 180, 105 - 144); ink(c, segs.filter((_, i) => i % 3 === k), 10, '#4a2618'); }),
    }));
    this.leaves = made.map((m, k) => ({ p: this.pic(m.fill, from[k][0], from[k][1]), v: this.pic(m.vein, from[k][0], from[k][1]), x: from[k][0], y: from[k][1], rot: from[k][2], home: false }));
  }
  down(x: number, y: number) {
    if (this.found) return; const order = [...this.leaves.keys()].sort((a, b) => this.box.getIndex(this.leaves[b].p) - this.box.getIndex(this.leaves[a].p));
    for (const k of order) { const l = this.leaves[k], c = Math.cos(-l.p.rotation), s = Math.sin(-l.p.rotation), dx = x - l.p.x, dy = y - l.p.y, u = dx * c - dy * s, v = dx * s + dy * c; if (Math.abs(u) < 140 && Math.abs(v) < 72 * (1 - (u / 150) ** 2) + 8) { this.held = k; this.off = [l.x - x, l.y - y]; l.home = false; this.box.bringToTop(l.p); this.leaves.forEach(o => this.box.bringToTop(o.v)); rustle(1900, .12, .1); buzz(7); return; } }
  }
  move(x: number, y: number) { if (this.held < 0) return; const l = this.leaves[this.held]; l.x = clamp(x + this.off[0], 20, 340); l.y = clamp(y + this.off[1], 60, 350); }
  up() {
    if (this.held < 0) return; const l = this.leaves[this.held]; this.held = -1;
    if (Math.hypot(l.x - 180, l.y - 144) < 40) { l.x = 180; l.y = 144; l.home = true; thunk(); const n = this.leaves.filter(o => o.home).length; tone(440 + n * 110, 440 + n * 110, .5, .12); } else rustle(1200, .1, .07);
    if (this.leaves.every(o => o.home)) { this.found = true; this.scene.time.delayedCall(360, () => { this.found = false; this.reveal(); }); }
  }
  update(dt: number) {
    const s = 1 / this.res; this.leaves.forEach((l, k) => { const up = k === this.held, far = clamp(Math.hypot(l.x - 180, l.y - 144) / 130, 0, 1), z = near(l.p.scale / s, up ? 1.04 : 1, 14, dt); for (const i of [l.p, l.v]) { if (i === l.p) { i.x = near(i.x, l.x, 26, dt); i.y = near(i.y, l.y, 26, dt); i.rotation = near(i.rotation, l.rot * far, 12, dt); } else i.setPosition(l.p.x, l.p.y).setRotation(l.p.rotation); i.setScale(z * s); } });
  }
}

type Make = new (scene: Phaser.Scene, box: Phaser.GameObjects.Container, res: number, word: string, onFound: () => void) => Toy;
export const TOYS: Record<ToyName, Make> = { leaves: Leaves, lantern: Lantern, holes: Holes, puffs: Puffs, logs: Logs, pond: Pond, rain: Rain, wings: Wings, rings: Rings, fireflies: Fireflies, moon: Moon, stack: Stack };

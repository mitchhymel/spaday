// Hunch: a deck of trick puzzles. This file runs the card, the touches and the levels; the puzzles are in puzzles.ts.
import Phaser from 'phaser';
import { BUBBLE, Popper, makeBubbleTextures, paint, ringOut } from '../../core/bubbles.ts';
import { buzz, sfx } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { CREAM, INK, line, slab, words } from './art.ts';
import type { C } from './art.ts';
import { PUZZLES } from './puzzles.ts';
import { Toy } from './Toy.ts';
import type { Draw, ToyOpts } from './Toy.ts';

export const CARD = { w: 360, h: 560 }, PIC = { x: 12, y: 122, w: 336, h: 426 };      // the picture sits below the question
interface Progress { n: number; solved: number[] }
export const progress = () => { const p = load<Progress>('hunch', { n: 1, solved: [] }); return { n: Phaser.Math.Clamp(p.n || 1, 1, PUZZLES.length), solved: p.solved ?? [] }; };

export class HunchScene extends Phaser.Scene {
  level = 1; solved: number[] = []; won = false; hints = 0;
  toys: Toy[] = []; asked: Record<string, Toy> = {};     // asked holds the question's words
  // A puzzle can listen to every touch, or run something each frame.
  onDown: ((x: number, y: number) => void) | null = null;
  onMove: ((x: number, y: number, dx: number, dy: number) => void) | null = null;
  onTick: ((dt: number, t: number) => void) | null = null;
  cardFree = false; cardX = 0; cardY = 0;                // the card itself can be nudged; on one puzzle it slides right off
  private cardHome = { x: 0, y: 0 }; private cardV = { x: 0, y: 0 };
  root!: Phaser.GameObjects.Container; card!: Phaser.GameObjects.Container; behind!: Phaser.GameObjects.Container;
  private popper!: Popper; private floaters: Phaser.GameObjects.Image[] = [];
  private held: Toy | null = null; private finger = { x: 0, y: 0, ox: 0, oy: 0, far: 0, id: -1, card: false };
  private W = 0; private H = 0; private s = 1; private res = 2; private keys = new Set<string>(); private serial = 0; private clock = 0; private round = 0;
  constructor() { super('hunch'); }

  create() {
    makeBubbleTextures(this);
    this.floaters = []; this.toys = []; this.keys = new Set(); this.held = null; this.W = 0; this.serial = 0;
    this.root = this.add.container(); this.popper = new Popper(this, 90);
    cssCamera(this, (w, h) => { this.W = w; this.H = h; this.layout(); });
    this.res = Phaser.Math.Clamp(this.s * density(), 1.5, 3);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p)); this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.move(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.release(p)); this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.release(p));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.round++; this.wipe(); });
    const p = progress(); this.solved = p.solved; this.open(p.n);
    // Questions are painted as pictures of words, so paint them again if their font turns up late.
    const n = this.round;
    if (!document.fonts.check('26px Shrikhand')) document.fonts.load('26px Shrikhand').then(f => { if (f.length && this.round === n && !this.finger.far) this.open(this.level); }).catch(() => {});
  }

  // ---- levels
  open(n: number) {
    this.round++; this.wipe(); this.clearFloaters(); this.tweens.killAll(); this.time.removeAllEvents();
    this.level = n; this.won = false; this.hints = 0; this.clock = 0; this.held = null; this.finger.card = false; this.finger.far = 0;
    this.onDown = this.onMove = this.onTick = null; this.cardFree = false; this.cardX = this.cardY = 0; this.cardHome = { x: 0, y: 0 }; this.cardV = { x: 0, y: 0 };
    this.root.removeAll(true);
    this.behind = this.add.container(); this.card = this.add.container(); this.root.add([this.behind, this.card]);
    const under = this.paintImage(CARD.w + 20, CARD.h + 20, c => { slab(c, 'rgba(6,44,49,.4)', -CARD.w / 2 + 3, -CARD.h / 2 + 7, CARD.w, CARD.h, 26); slab(c, '#e9d3b2', -CARD.w / 2, -CARD.h / 2, CARD.w, CARD.h, 26); });
    under.setPosition(CARD.w / 2, CARD.h / 2).setAngle(1.6); this.behind.add(under);
    this.card.add(this.paintImage(CARD.w + 20, CARD.h + 20, c => { slab(c, 'rgba(6,44,49,.28)', -CARD.w / 2, -CARD.h / 2 + 6, CARD.w, CARD.h, 26); slab(c, CREAM, -CARD.w / 2, -CARD.h / 2, CARD.w, CARD.h, 26); }).setPosition(CARD.w / 2, CARD.h / 2));
    const p = PUZZLES[n - 1]; this.write(p.ask); p.build(this); this.sort();
    this.store(); this.changed();
    if (!calm.matches) { this.card.setAlpha(0); this.cardY = 46; this.tweens.add({ targets: this.card, alpha: 1, duration: 200 }); }
  }
  next() { this.open(this.level % PUZZLES.length + 1); }
  restart() { sfx.set(); this.open(this.level); }
  hint() { if (this.won) return; const h = PUZZLES[this.level - 1].hints; this.hints = Math.min(this.hints + 1, h.length); sfx.clink(); this.note(h[this.hints - 1]); }
  get lesson() { return PUZZLES[this.level - 1].aha; }
  private store() { save('hunch', { n: this.level, solved: this.solved } satisfies Progress); }
  private changed(note = '') { this.game.events.emit('hunch', { note }); }
  private wipe() { this.toys.forEach(t => t.img.destroy()); this.toys = []; this.asked = {}; this.root?.removeAll(true); this.keys.forEach(k => this.textures.remove(k)); this.keys.clear(); }

  // ---- what puzzles build with
  private texture(w: number, h: number, draw: (c: C) => void) { const key = 'hunch' + this.serial++; paint(this, key, w, h, this.res, c => { c.translate(w / 2, h / 2); draw(c); }); this.keys.add(key); return key; }
  paintImage(w: number, h: number, draw: (c: C) => void) { return this.add.image(0, 0, this.texture(w, h, draw)).setScale(1 / this.res); }
  toy(x: number, y: number, w: number, h: number, draw: Draw, o: ToyOpts = {}) {
    const made: Record<string, string> = {}, skin = (f: string) => made[f] ??= this.texture(w + 12, h + 12, c => draw(c, f));
    const t = new Toy(this.add.image(0, 0, skin(o.frame ?? '')), x, y, w, h, o, this.res, skin);
    this.toys.push(t); this.card.add(t.img.setDepth(t.z)); this.sort(); return t;
  }
  // The picture's backdrop, drawn in card coordinates and clipped to rounded corners. A z above 1 lays it over toys.
  scenery(draw: (c: C) => void, z = 1) {
    const img = this.paintImage(PIC.w, PIC.h, c => { c.translate(-PIC.w / 2, -PIC.h / 2); c.beginPath(); c.roundRect(0, 0, PIC.w, PIC.h, 18); c.clip(); c.translate(-PIC.x, -PIC.y); draw(c); });
    img.setPosition(PIC.x + PIC.w / 2, PIC.y + PIC.h / 2).setDepth(z); this.card.add(img); return img;
  }
  brush(z: number) { const g = this.add.graphics().setDepth(z); this.card.add(g); return g; }
  drop(t: Toy) { if (this.held === t) { this.held = null; t.held = false; } }
  remove(t: Toy) { this.drop(t); this.toys = this.toys.filter(o => o !== t); this.tweens.killTweensOf(t); t.img.destroy(); }
  sort() { this.card.sort('depth'); }
  layer(t: Toy, z: number) { t.z = z; t.img.setDepth(z); this.sort(); }
  after(ms: number, run: () => void) { this.time.delayedCall(ms, run); }
  note(text: string) { if (!this.won) this.changed(text); }
  no(t: Toy | null, text = '') { sfx.nope(); buzz([12, 30, 12]); t?.poke(-1); if (text) this.note(text); }
  // Design units to screen, for effects that are shared with the other games.
  private out(x: number, y: number) { return { x: this.root.x + (x + this.card.x) * this.s, y: this.root.y + (y + this.card.y) * this.s }; }
  pop(x: number, y: number, r: number) { const p = this.out(x, y); this.popper.pop(p.x, p.y, r * this.s); }
  ring(x: number, y: number, r: number, tint = 0xffffff) { const p = this.out(x, y); ringOut(this, p.x, p.y, r * this.s, 85, tint); }
  bits(x: number, y: number, n: number, tint: number, up = 130) {
    for (let i = 0; i < n; i++) {
      const d = this.add.image(x + Phaser.Math.Between(-8, 8), y, 'dot').setTint(tint).setScale(Phaser.Math.FloatBetween(.12, .26)).setDepth(70); this.card.add(d);
      const vx = Phaser.Math.Between(-70, 70), vy = -Phaser.Math.Between(up * .4, up), t = { k: 0 }, x0 = d.x, y0 = d.y;
      this.tweens.add({ targets: t, k: 1, duration: 620, onUpdate: () => d.setPosition(x0 + vx * t.k * .6, y0 + vy * t.k * .62 + 170 * t.k * t.k), onComplete: () => d.destroy() });
    }
    this.sort();
  }
  shakeCard(v: number) { if (!calm.matches) this.cardV.y += v; }
  slideCard(x: number, y: number) { this.cardHome = { x, y }; }
  stepper(answer: number, y: number, wrong: (n: number) => string) {
    let n = 0; const key = (label: string, x: number, run: () => void, col = CREAM, w = 52) => this.toy(x, y, w, 50, c => {
      slab(c, 'rgba(6,44,49,.35)', -w / 2 + 1, -21, w - 2, 46, 16); slab(c, col, -w / 2 + 1, -25, w - 2, 46, 16);
      if (label === 'ok') line(c, '#3a0d08', 5, 'M-11-2l8 8l14-15'); else line(c, INK, 5, label === '+' ? 'M-9-2h18M0-11v18' : 'M-9-2h18');
    }, { still: true, z: 30, pad: 4, tap: run });
    const face = this.toy(150, y, 64, 50, (c, f) => { slab(c, INK, -31, -25, 62, 48, 14); words(c, CREAM, f, 0, 0, 30); }, { still: true, z: 30, frame: '0' });
    const set = (v: number) => { n = Phaser.Math.Clamp(v, 0, 20); face.show(String(n)).poke(.6); };
    key('-', 86, () => set(n - 1)); key('+', 214, () => set(n + 1)); const ok = key('ok', 286, () => { if (n === answer) this.win(150, y); else this.no(ok, wrong(n)); }, '#f0785a', 64);
  }
  win(x = 180, y = 330) {
    if (this.won) return;
    if (this.held) this.drop(this.held);
    this.won = true; this.onDown = this.onMove = null; buzz([18, 40, 24]); sfx.seal(this.level % 5); this.ring(x, y, 46, 0xffd21f);
    if (!this.solved.includes(this.level)) this.solved.push(this.level);
    save('hunch', { n: this.level % PUZZLES.length + 1, solved: this.solved } satisfies Progress);
    this.after(650, () => { sfx.win(); this.changed(); this.bubbleUp(); });
  }

  // ---- the question, one toy per word so that words can be picked up too
  private write(ask: string) {
    const c = document.createElement('canvas').getContext('2d')!; let size = 29, lines: { text: string; w: number; gap: number }[][] = [];
    const flow = (max: number) => {
      c.font = `400 ${size}px Shrikhand, Georgia, serif`; lines = [[]]; let x = 0;
      for (const word of ask.split(' ')) {
        const parts = word.match(/[\w’']+|[^\w’']+/g)!, ws = parts.map(p => c.measureText(p).width), all = ws.reduce((a, b) => a + b, 0), gap = c.measureText(' ').width * 1.15;
        if (x && x + gap + all > max) { lines.push([]); x = 0; }
        parts.forEach((text, i) => lines[lines.length - 1].push({ text, w: ws[i], gap: i || !x ? 0 : gap })); x += (x ? gap : 0) + all;
      }
      return lines.length;
    };
    while (flow(318) > 2 && size > 20) size--;
    // Then narrow the lines as far as they go without adding one, so that no word is left alone.
    const rows = lines.length; let max = 318; while (max > 120 && flow(max - 6) === rows) max -= 6; flow(max);
    const lh = size * 1.16, y0 = 63 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => {
      let x = CARD.w / 2 - l.reduce((a, p) => a + p.w + p.gap, 0) / 2;
      for (const p of l) {
        x += p.gap; const t = this.toy(x + p.w / 2, y0 + i * lh, p.w, size * 1.1, k => words(k, INK, p.text, 0, size * .06, size, 'title'), { home: true, z: 40, pad: 3, voice: () => sfx.tick() });
        this.asked[p.text.toLowerCase()] = t; x += p.w;
      }
    });
  }

  // ---- touch
  private local(p: Phaser.Input.Pointer) { return { x: (p.worldX - this.root.x) / this.s - this.card.x, y: (p.worldY - this.root.y) / this.s - this.card.y }; }
  private press(p: Phaser.Input.Pointer) {
    if (this.popFloater(p.worldX, p.worldY) || this.finger.id >= 0) return;
    const { x, y } = this.local(p), f = this.finger; Object.assign(f, { x, y, far: 0, id: p.id, card: false });
    if (this.won) return;
    this.onDown?.(x, y); if (this.won) return;
    let top: Toy | null = null; for (const t of this.toys) if (t.hits(x, y) && (!top || t.z >= top.z)) top = t;
    if (!top) { f.card = !this.onMove && x > 0 && y > 0 && x < CARD.w && y < CARD.h; f.ox = p.worldX / this.s - this.cardX; f.oy = p.worldY / this.s - this.cardY; return; }
    this.held = top; top.held = !top.o.still; f.ox = top.x - x; f.oy = top.y - y; top.tx = top.x; top.ty = top.y;
    (top.o.voice ?? sfx.touch)(); buzz(7); top.poke(.7);
    if (!top.o.still && !top.o.keepZ) { top.img.setDepth(60); this.sort(); }
    top.o.grab?.(top);
  }
  private move(p: Phaser.Input.Pointer) {
    if (p.isDown && this.floaters.length) this.popFloater(p.worldX, p.worldY);
    const f = this.finger; if (p.id !== f.id || this.won) return;
    if (f.card) { this.cardV.x = this.cardV.y = 0; const k = this.cardFree ? 1 : .22; this.cardX = (p.worldX / this.s - f.ox) * k; this.cardY = (p.worldY / this.s - f.oy) * k; return; }
    const { x, y } = this.local(p), dx = x - f.x, dy = y - f.y; f.far += Math.hypot(dx, dy); f.x = x; f.y = y;
    // A fast swipe reports few points, so fill in the path between them.
    const n = Math.ceil(Math.hypot(dx, dy) / 12) || 1; for (let i = 1; i <= n; i++) this.onMove?.(x - dx * (1 - i / n), y - dy * (1 - i / n), dx / n, dy / n);
    const t = this.held; if (!t) return;
    t.tx = Phaser.Math.Clamp(x + f.ox, 6, CARD.w - 6); t.ty = Phaser.Math.Clamp(y + f.oy, 10, CARD.h - 10); t.o.drag?.(t, dx, dy);
  }
  private release(p: Phaser.Input.Pointer) {
    const f = this.finger; if (p.id !== f.id) return;
    f.id = -1; f.card = false; const t = this.held; this.held = null; if (!t) return;
    t.held = false; if (t.img.active) { t.img.setDepth(t.z); this.sort(); }
    if (f.far < 9) { t.o.tap?.(t); return; }
    if (t.o.still) return;
    // Judge the drop by where the finger was, so that a quick flick counts.
    if (t.o.rail) [t.tx, t.ty] = t.o.rail(t.tx, t.ty);
    if ((t.o.weight ?? 1) <= 1) { t.x = t.tx; t.y = t.ty; }
    if (!t.o.home) t.moveHome(Phaser.Math.Clamp(t.x, PIC.x + 20, PIC.x + PIC.w - 20), Phaser.Math.Clamp(t.y, PIC.y + 20, PIC.y + PIC.h - 20));
    sfx.set(); t.o.drop?.(t);
  }
  /** Is a finger resting on this toy? */
  touching(t: Toy) { return this.held === t; }

  // ---- bubbles after a puzzle
  private bubbleUp() {
    for (let i = 0; i < 16; i++) {
      const r = Phaser.Math.Between(17, 38), x = Phaser.Math.Between(20, this.W - 20), img = this.add.image(x, this.H + r + 10, 'bubble').setScale(r / BUBBLE).setDepth(80); this.floaters.push(img);
      this.tweens.add({ targets: img, y: -60, duration: Phaser.Math.Between(6500, 11000), delay: i * 150, onComplete: () => { this.floaters = this.floaters.filter(o => o !== img); img.destroy(); } });
      if (!calm.matches) this.tweens.add({ targets: img, x: x + Phaser.Math.Between(-40, 40), duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  private popFloater(x: number, y: number) {
    const o = this.floaters.find(b => Math.hypot(b.x - x, b.y - y) < b.displayWidth / 2 + 6); if (!o) return false;
    this.floaters = this.floaters.filter(b => b !== o); this.tweens.killTweensOf(o); this.popper.pop(o.x, o.y, o.displayWidth / 2); o.destroy(); return true;
  }
  private clearFloaters() { this.floaters.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.floaters = []; }

  private layout() {
    const wide = matchMedia('(max-height: 500px) and (orientation: landscape)').matches;      // same test as hunch.css
    const top = wide ? 4 : (document.getElementById('hunch-top')?.getBoundingClientRect().bottom ?? 90) + 4, foot = wide ? this.H : document.getElementById('hunch-foot')?.getBoundingClientRect().top ?? this.H - 90;
    this.s = Math.min((this.W - 20) / CARD.w, (foot - top - 18) / CARD.h, 1.5);
    this.root.setScale(this.s).setPosition((this.W - CARD.w * this.s) / 2, top + (foot - top - 8 - CARD.h * this.s) / 2);
  }
  update(_: number, ms: number) {
    const dt = Math.min(.034, ms / 1000); this.clock += dt;
    for (const t of this.toys) t.update(dt);
    if (!this.finger.card) for (const a of ['x', 'y'] as const) { const k = a === 'x' ? 'cardX' : 'cardY'; this.cardV[a] += ((this.cardHome[a] - this[k]) * 200 - this.cardV[a] * 20) * dt; this[k] += this.cardV[a] * dt; }
    this.card.setPosition(this.cardX, this.cardY);
    this.onTick?.(dt, this.clock);
  }
}

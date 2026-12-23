// Mosslight: every level is one thing to handle. Handled right, it shows hidden letters, which are spelled on the stones below.
import Phaser from 'phaser';
import { makeBubbleTextures, paint, ringOut } from '../../core/bubbles.ts';
import { buzz, sfx, tone } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { LIGHTS, bank, forest, ink, stone } from './art.ts';
import { LEVELS, dots, nextLetter, spent, type Pt } from './logic.ts';
import { SH, SW, TOYS, type Toy } from './toys.ts';

interface Progress { n: number; best: number; solved: number[] }
export const progress = (): Progress => { const p = load<Progress>('mosslight', { n: 1, best: 1, solved: [] }); return { ...p, n: Phaser.Math.Clamp(p.n, 1, LEVELS.length) }; };
export const status = () => { const p = progress(); return p.solved.length >= LEVELS.length ? 'Play again' : 'Play level ' + p.n; };
const DEPTH = { sky: 0, lights: 1, night: 2, toy: 10, glow: 20, bank: 30, stones: 31, fly: 50 };
const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5];
interface Stone { up: Phaser.GameObjects.Image; ch: string; x: number; y: number; dy: number; vy: number; lit: boolean; held: boolean }

export class MosslightScene extends Phaser.Scene {
  level = 1; best = 1; solved: number[] = []; placed = 0; won = false;
  private toy?: Toy; private box!: Phaser.GameObjects.Container; private glow!: Phaser.GameObjects.Image; private glowOn = 0;
  private stones: Stone[] = []; private slots!: Phaser.GameObjects.Graphics; private slotLetters: Phaser.GameObjects.Image[] = [];
  private sky?: Phaser.GameObjects.Image; private ground?: Phaser.GameObjects.Image; private night!: Phaser.GameObjects.Rectangle; private lamps: Phaser.GameObjects.Image[] = [];
  private W = 0; private H = 0; private s = 1; private slotY = 0; private sw = 0; private sh = 0; private hints = 0; private nudge = ''; private dragging = false; private last: Pt = [0, 0]; private painted = '';
  constructor() { super('mosslight'); }
  get spec() { return LEVELS[this.level - 1]; }

  create() {
    makeBubbleTextures(this);
    this.stones = []; this.slotLetters = []; this.lamps = []; this.sky = this.ground = undefined; this.toy = undefined; this.painted = ''; this.W = 0; this.dragging = false; this.nudge = '';
    paint(this, 'moss-spark', 48, 48, 2, c => { const g = c.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, '#fffbe0'); g.addColorStop(.16, '#ffe27a'); g.addColorStop(.4, 'rgba(255,196,80,.34)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(0, 0, 48, 48); });
    this.night = this.add.rectangle(0, 0, 10, 10, 0x07172a).setOrigin(0).setDepth(DEPTH.night).setAlpha(0);
    this.box = this.add.container(0, 0).setDepth(DEPTH.toy); this.glow = this.add.image(0, 0, 'dot').setOrigin(0).setDepth(DEPTH.glow).setVisible(false); this.slots = this.add.graphics().setDepth(DEPTH.stones);
    const p = progress(); this.level = p.n; this.best = p.best; this.solved = p.solved;
    cssCamera(this, (w, h) => { const first = !this.W; this.W = w; this.H = h; this.layout(); if (first) this.open(this.level); });
    this.input.on('pointerdown', (q: Phaser.Input.Pointer) => this.press(q.worldX, q.worldY));
    this.input.on('pointermove', (q: Phaser.Input.Pointer) => { if (!q.isDown || !this.dragging) return; const [x, y] = this.inBox(q.worldX, q.worldY); this.toy?.move(x, y, x - this.last[0], y - this.last[1]); this.last = [x, y]; });
    const end = () => { if (this.dragging) this.toy?.up(); this.dragging = false; this.stones.forEach(o => { o.held = false; }); };
    this.input.on('pointerup', end); this.input.on('pointerupoutside', end); this.input.on('gameout', end);
  }
  private inBox(x: number, y: number): Pt { return [(x - this.box.x) / this.s, (y - this.box.y) / this.s]; }

  // ---- levels
  open(n: number) {
    this.level = Phaser.Math.Clamp(n, 1, LEVELS.length); this.placed = 0; this.won = false; this.hints = 0; this.nudge = '';
    this.build(); this.dealStones(); this.store(); this.changed();
    this.tweens.killTweensOf(this.night); this.tweens.add({ targets: this.night, alpha: this.spec.night ?? 0, duration: 500 });
  }
  next() { this.open(this.level < LEVELS.length ? this.level + 1 : 1); }
  restart() { if (this.won) return; this.build(); sfx.set(); buzz(8); this.changed(); }
  hint() {
    if (this.won) return; sfx.clink();
    if (!this.hints++) { this.changed(this.spec.hint); return; }
    this.nudge = nextLetter(this.spec.word, this.placed) ?? ''; this.changed('Try the glowing stone.');
  }
  private build() {
    this.dragging = false; this.box.list.slice().forEach(o => this.tweens.killTweensOf(o)); this.box.removeAll(true); this.glow.setVisible(false); this.glowOn = 0;
    const d = this.spec, toy: Toy = new TOYS[d.toy](this, this.box, Math.min(3, Math.max(1, this.s) * density()), d.word, () => { if (this.toy === toy) this.letters(); });
    this.toy = toy; toy.build(); toy.update(0, 0);
    if (!calm.matches) { this.box.setAlpha(0); this.tweens.add({ targets: this.box, alpha: 1, duration: 260 }); }
  }
  // The letters have shown themselves.
  private letters() {
    paint(this, 'moss-glow', SW, SH, 2, c => { const m = this.toy!.marks; c.shadowColor = '#ffb52e'; c.shadowBlur = 26; ink(c, m, 7, '#ffcf5c'); c.shadowBlur = 8; ink(c, m, 6, '#ffe08a'); });
    this.glow.setTexture('moss-glow').setAlpha(0).setVisible(true); this.glowOn = 1; sfx.seal(this.level % 4); buzz([12, 50, 20]); const at = dots(this.toy!.marks, 16);
    if (!calm.matches) for (let i = 0; i < 26; i++) { const [x, y] = at[Math.floor(Math.random() * at.length)], X = this.box.x + x * this.s, Y = this.box.y + y * this.s, o = this.add.image(X, Y, 'moss-spark').setScale(.14).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fly); this.tweens.add({ targets: o, x: X + Phaser.Math.Between(-24, 24), y: Y - Phaser.Math.Between(20, 70), scale: .3, alpha: 0, duration: Phaser.Math.Between(500, 1200), delay: i * 12, ease: 'Quad.easeOut', onComplete: () => o.destroy() }); }
  }
  private store() { save('mosslight', { n: this.level, best: this.best, solved: this.solved } satisfies Progress); }
  private changed(note = '') { this.game.events.emit('mosslight', { note }); }

  // ---- placing things
  private layout() {
    const { W, H } = this, top = (document.getElementById('moss-top')?.getBoundingClientRect().bottom ?? 90) + 2, foot = (document.getElementById('moss-foot')?.getBoundingClientRect().top ?? H - 90) - 8;
    const cols = W > 660 || H < 560 ? 8 : 4, rows = 8 / cols; this.sh = Phaser.Math.Clamp(H * .072, 44, 62); this.sw = Math.min((W - 20) / cols, 92);
    const keysTop = foot - rows * this.sh, bankTop = keysTop - 56; this.slotY = keysTop - 27;
    this.s = Math.max(.3, Math.min((W - 8) / SW, (bankTop - top + 10) / SH, 1.7)); this.box.setPosition((W - SW * this.s) / 2, top + (bankTop + 10 - top - SH * this.s) / 2).setScale(this.s);
    const size = W + 'x' + H + 'x' + Math.round(bankTop);
    if (size !== this.painted) {
      this.painted = size; this.sky?.destroy(); this.ground?.destroy(); const d = density();
      paint(this, 'moss-forest', W, H, Math.min(d, 1.5), c => forest(c, W, H, bankTop * .74)); this.sky = this.add.image(0, 0, 'moss-forest').setOrigin(0).setScale(1 / Math.min(d, 1.5)).setDepth(DEPTH.sky);
      paint(this, 'moss-bank', W, H - bankTop + 14, d, c => bank(c, W, H - bankTop + 14)); this.ground = this.add.image(0, bankTop - 14, 'moss-bank').setOrigin(0).setScale(1 / d).setDepth(DEPTH.bank);
      this.night.setSize(W, H);
    }
    this.lamps.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.lamps = []; this.solved.forEach(n => this.light(n));
    this.stones.forEach((o, i) => { const c = i % cols, r = Math.floor(i / cols); o.x = W / 2 + (c - (cols - 1) / 2) * this.sw; o.y = keysTop + (r + .5) * this.sh; });
    if (this.stones.length) this.paintStones(); this.drawSlots();
  }
  // Every finished level leaves one light among the trees.
  private light(n: number) {
    const [x, y] = LIGHTS[(n - 1) % LIGHTS.length], o = this.add.image(x * this.W, 60 + y * (this.slotY - 60), 'moss-spark').setScale(1.1).setDepth(DEPTH.night + 1).setBlendMode(Phaser.BlendModes.ADD); this.lamps.push(o);
    if (!calm.matches) this.tweens.add({ targets: o, alpha: .55, scale: .9, duration: 1500 + n * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  private dealStones() {
    this.stones.forEach(o => o.up.destroy()); this.slotLetters.forEach(o => o.destroy()); this.slotLetters = [];
    this.stones = [...this.spec.keys].map(ch => ({ up: this.add.image(0, 0, 'dot').setDepth(DEPTH.stones), ch, x: 0, y: 0, dy: 0, vy: 0, lit: false, held: false })); this.layout();
  }
  private paintStones() {
    const d = density(); this.stones.forEach((o, i) => { for (const lit of [0, 1]) paint(this, 'moss-key' + i + lit, this.sw - 6, this.sh - 2, d, c => stone(c, this.sw - 6, this.sh - 2, o.ch, !!lit, i * 5 + 60)); o.up.setTexture('moss-key' + i + (o.lit ? 1 : 0)).setScale(1 / d).setPosition(o.x, o.y); });
  }
  private slotX(i: number) { return this.W / 2 + (i - (this.spec.word.length - 1) / 2) * 50; }
  private drawSlots() {
    const g = this.slots.clear(), n = this.spec.word.length; for (let i = 0; i < n; i++) g.fillStyle(0x0b2a24, .85).fillRoundedRect(this.slotX(i) - 21, this.slotY - 21, 42, 42, 14).lineStyle(2, i === this.placed && !this.won ? 0xffd98a : 0x9fbf75, i === this.placed ? .95 : .5).strokeRoundedRect(this.slotX(i) - 21, this.slotY - 21, 42, 42, 14);
    this.slotLetters.forEach((o, i) => { if (!this.tweens.isTweening(o)) o.setPosition(this.slotX(i), this.slotY); });
  }

  // ---- touch
  private press(x: number, y: number) {
    const o = this.stones.find(q => Math.abs(q.x - x) < this.sw / 2 && Math.abs(q.y - y) < this.sh / 2); if (o) { o.held = true; this.tap(o); return; }
    if (y > this.slotY - 26) return; const p = this.inBox(x, y); this.dragging = true; this.last = p; this.toy?.down(p[0], p[1]);
  }
  private tap(o: Stone) {
    o.vy = 190; if (this.won) { sfx.set(); return; }
    const { word } = this.spec;
    if (o.ch !== nextLetter(word, this.placed)) { sfx.nope(); buzz([10, 26, 10]); if (!calm.matches) { this.tweens.killTweensOf(o.up); o.up.setAngle(0); this.tweens.add({ targets: o.up, angle: 5, duration: 50, yoyo: true, repeat: 2, onComplete: () => o.up.setAngle(0) }); } return; }
    const i = this.placed++, f = NOTES[i]; tone(f, f, .7, .22); tone(f * 2, f * 2, .3, .06); tone(170, 110, .07, .25); buzz(16); this.nudge = '';
    const d = density(), key = 'moss-slot' + i; paint(this, key, 42, 42, d, c => { c.font = '800 28px Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd98a'; c.fillText(o.ch, 21, 23); });
    const l = this.add.image(o.x, o.y, key).setScale(1 / d).setDepth(DEPTH.fly); this.slotLetters.push(l);
    this.tweens.add({ targets: l, x: this.slotX(i), duration: 300, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: l, y: this.slotY, duration: 300, ease: 'Back.easeOut', onComplete: () => ringOut(this, this.slotX(i), this.slotY, 22, DEPTH.fly, 0xffd98a) });
    if (spent(word, this.placed, o.ch)) { o.lit = true; o.up.setTexture('moss-key' + this.stones.indexOf(o) + '1'); }
    this.drawSlots(); this.changed(); if (this.placed === word.length) this.finish();
  }
  key(k: string) {
    const o = this.stones.find(q => q.ch === k.toUpperCase()); if (o) { this.tap(o); return true; }
    return false;
  }
  private finish() {
    this.won = true; const fresh = !this.solved.includes(this.level), n = this.level; if (fresh) this.solved.push(n); this.best = Math.max(this.best, Math.min(LEVELS.length, n + 1));
    // Saved as the next level already, so closing the page here loses nothing.
    save('mosslight', { n: Math.min(LEVELS.length, n + 1), best: this.best, solved: this.solved } satisfies Progress);
    this.time.delayedCall(430, () => {
      if (!this.won || this.level !== n) return; sfx.win(); buzz([20, 60, 30]); if (this.glowOn) this.glowOn = 1; this.changed();
      const [lx, ly] = LIGHTS[(n - 1) % LIGHTS.length], X = lx * this.W, Y = 60 + ly * (this.slotY - 60);
      if (calm.matches) { if (fresh) this.light(n); return; }
      for (let i = 0; i < 18; i++) {                                    // the letters' light flies up into the trees
        const sx = this.slotX(i % this.spec.word.length), o = this.add.image(sx, this.slotY, 'moss-spark').setScale(.2 + Math.random() * .25).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fly), bend = Phaser.Math.Between(-120, 120), t = { k: 0 };
        this.tweens.add({ targets: t, k: 1, duration: 1000 + i * 32, delay: i * 26, ease: 'Sine.easeInOut', onUpdate: () => o.setPosition(sx + (X - sx) * t.k + Math.sin(t.k * Math.PI) * bend, this.slotY + (Y - this.slotY) * t.k), onComplete: () => { o.destroy(); if (i === 0 && fresh) { this.light(n); ringOut(this, X, Y, 24, DEPTH.fly, 0xffe27a); } } });
      }
    });
  }

  update(now: number, ms: number) {
    const dt = Math.min(.034, ms / 1000); this.toy?.update(dt, now);
    for (const o of this.stones) { const rest = o.held ? 4 : o.lit ? 2.5 : 0; o.vy += ((rest - o.dy) * 900 - o.vy * 26) * dt; o.dy += o.vy * dt; const k = 1 / density(); o.up.setY(o.y + o.dy).setScale(k * (1 + o.dy * .006), k * (1 - o.dy * .012)).setTint(this.nudge === o.ch ? (Math.sin(now / 170) > 0 ? 0xffd98a : 0xffffff) : 0xffffff); }
    if (!this.glowOn) return;
    this.glowOn = Math.max(.72, this.glowOn - dt * .3);
    this.glow.setPosition(this.box.x, this.box.y).setScale(this.s / 2).setAlpha(Math.min(this.glow.alpha + dt * 2.4, this.glowOn + (calm.matches ? 0 : Math.sin(now / 420) * .08)));
  }
}

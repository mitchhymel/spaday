// The look of the cards: linen for words, colored felt for themes, gingham for the backs.
import Phaser from 'phaser';
import { paint } from '../../core/bubbles.ts';
export const CW = 86, CH = 98, PAD = 6;              // card size in design pixels, and the room around it for a shadow
export const FELT = [0xd8452f, 0x2f6fc4, 0x3a8752, 0x8653bd, 0xb0690c, 0xcb4581, 0x2b4a7d, 0x8a5130];
export const css = (n: number) => '#' + n.toString(16).padStart(6, '0');

// Stitches run clockwise around a card from the middle of its top edge.
export interface Stitch { x1: number; y1: number; x2: number; y2: number }
export const STITCHES: Stitch[] = (() => {
  const w = CW / 2 - 6, h = CH / 2 - 6, r = 7, pts: { x: number; y: number }[] = [{ x: 0, y: -h }];
  for (const [cx, cy, a0] of [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
  pts.push({ x: 0, y: -h });
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = run[run.length - 1], at = (d: number) => { let i = 1; while (i < pts.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1] || 1), a = pts[i - 1], b = pts[i]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
  const n = 42, step = total / n;
  return Array.from({ length: n }, (_, i) => { const a = at(i * step + step * .18), b = at(i * step + step * .82); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }; });
})();
const stitch = (c: CanvasRenderingContext2D, colour: string, width: number) => { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); for (const s of STITCHES) { c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); } c.stroke(); };
const slab = (c: CanvasRenderingContext2D, inset = 0) => { c.beginPath(); c.roundRect(-CW / 2 + inset, -CH / 2 + inset, CW - inset * 2, CH - inset * 2, 11 - inset); };
const weave = (c: CanvasRenderingContext2D, colour: string) => { c.save(); slab(c); c.clip(); c.strokeStyle = colour; c.lineWidth = .6; c.beginPath(); for (let x = -CW / 2; x < CW / 2; x += 3) { c.moveTo(x, -CH / 2); c.lineTo(x, CH / 2); } for (let y = -CH / 2; y < CH / 2; y += 3) { c.moveTo(-CW / 2, y); c.lineTo(CW / 2, y); } c.stroke(); c.restore(); };
const card = (scene: Phaser.Scene, key: string, res: number, draw: (c: CanvasRenderingContext2D) => void) => paint(scene, key, CW + PAD * 2, CH + PAD * 2, res, c => { c.translate(CW / 2 + PAD, CH / 2 + PAD); draw(c); });

export function paintShared(scene: Phaser.Scene, res: number) {
  card(scene, 'ct-shadow', res, c => { c.shadowColor = 'rgba(4,34,38,.9)'; c.shadowBlur = 5 * res; c.fillStyle = 'rgba(4,34,38,.55)'; slab(c, 2); c.fill(); });
  card(scene, 'ct-back', res, c => {
    slab(c); c.fillStyle = '#fff3e2'; c.fill(); c.save(); slab(c, 4); c.clip();
    c.fillStyle = '#f7c3b2'; c.fillRect(-CW / 2, -CH / 2, CW, CH); c.fillStyle = 'rgba(226,96,68,.5)';
    for (let x = -CW / 2 - 2; x < CW / 2; x += 18) c.fillRect(x, -CH / 2, 9, CH); for (let y = -CH / 2 + 2; y < CH / 2; y += 18) c.fillRect(-CW / 2, y, CW, 9);
    c.restore(); button(c, 0, 0, 13, '#0e7a78');
    slab(c, .5); c.strokeStyle = 'rgba(110,50,30,.35)'; c.lineWidth = 1; c.stroke();
  });
  FELT.forEach((col, i) => paint(scene, 'ct-spool' + i, 40, 44, res, c => {
    c.translate(20, 22); c.fillStyle = 'rgba(4,34,38,.35)'; c.beginPath(); c.ellipse(0, 18, 15, 3.5, 0, 0, 7); c.fill();
    c.fillStyle = css(col); c.beginPath(); c.roundRect(-12, -12, 24, 24, 4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 1.1; c.beginPath(); for (let y = -9; y < 12; y += 4) { c.moveTo(-12, y + 1.500); c.lineTo(12, y - 1); } c.stroke();
    for (const y of [-18, 11]) { c.fillStyle = '#e9b27c'; c.beginPath(); c.roundRect(-15, y, 30, 7, 3); c.fill(); c.fillStyle = '#ffd6a6'; c.beginPath(); c.roundRect(-15, y, 30, 3.500, 2); c.fill(); }
  }));
}
export function button(c: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) {
  c.fillStyle = 'rgba(60,20,10,.3)'; c.beginPath(); c.arc(x, y + r * .16, r, 0, 7); c.fill();
  c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = r * .14; c.beginPath(); c.arc(x, y, r * .72, 0, 7); c.stroke();
  c.fillStyle = 'rgba(0,30,34,.75)'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(x + a * r * .24, y + b * r * .24, r * .12, 0, 7); c.fill(); }
}
export function paintWord(scene: Phaser.Scene, key: string, word: string, res: number) {
  card(scene, key, res, c => {
    slab(c); c.fillStyle = '#fff6e8'; c.fill(); weave(c, 'rgba(150,110,70,.13)');
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '400 46px Shrikhand, Georgia, serif'; c.fillStyle = '#f3cdb4'; c.fillText(word.replace(/[^\p{L}]/gu, '')[0].toUpperCase(), 0, 36);      // a monogram, like on a guest towel
    slab(c, .6); c.strokeStyle = 'rgba(120,80,45,.5)'; c.lineWidth = 1.2; c.stroke();
    let size = 17; do c.font = `800 ${size}px Figtree, system-ui, sans-serif`; while (c.measureText(word).width > CW - 9 && (size -= .5) > 8);
    c.fillStyle = '#0b3a40'; c.fillText(word, 0, -CH / 2 + 14 + size * .34);
  });
}
export function paintTheme(scene: Phaser.Scene, key: string, title: string, t: number, res: number) {
  card(scene, key, res, c => {
    slab(c); c.fillStyle = css(FELT[t]); c.fill(); weave(c, 'rgba(0,0,0,.08)'); stitch(c, 'rgba(255,255,255,.3)', 1.6);
    slab(c, .6); c.strokeStyle = 'rgba(20,10,10,.35)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#fff6e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = 18, lines: string[] = [];
    for (; size > 9; size -= .5) {
      c.font = `400 ${size}px Shrikhand, Georgia, serif`; lines = [''];
      for (const w of title.split(' ')) { const l = lines[lines.length - 1], next = l ? l + ' ' + w : w; if (l && c.measureText(next).width > CW - 20) lines.push(w); else lines[lines.length - 1] = next; }
      if (lines.length * size * 1.06 < 56 && lines.every(l => c.measureText(l).width <= CW - 18)) break;
    }
    lines.forEach((l, i) => c.fillText(l, 0, -9 + (i - (lines.length - 1) / 2) * size * 1.06));
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.roundRect(-18, 22, 36, 17, 8.5); c.fill();
  });
}

// One card on screen. It is always springing towards a target, so any move can be interrupted by the next.
export class CardView {
  readonly box: Phaser.GameObjects.Container;
  readonly count: Phaser.GameObjects.Text | null;
  private pics: [Phaser.GameObjects.Image, string][];
  private front: Phaser.GameObjects.Image; private back: Phaser.GameObjects.Image; private shadow: Phaser.GameObjects.Image;
  x = 0; y = 0; vx = 0; vy = 0; size = 1; vs = 0; turn = 0; tilt = 0; shake = 0;
  tx = 0; ty = 0; tsize = 1; faceUp = false; depth = 0; held = false; stiff = 1; gone = false;
  wait = 0; land: (() => void) | null = null;
  constructor(scene: Phaser.Scene, key: string, theme: boolean) {
    const img = (k: string) => scene.add.image(0, 0, k);
    this.shadow = img('ct-shadow'); this.back = img('ct-back'); this.front = img(key);
    this.pics = [[this.shadow, 'ct-shadow'], [this.back, 'ct-back'], [this.front, key]];
    this.count = theme ? scene.add.text(0, 30.5, '', { fontFamily: 'Figtree, system-ui, sans-serif', fontStyle: '800', fontSize: '12px', color: '#fff6e8' }).setOrigin(.5) : null;
    this.box = scene.add.container(0, 0, [this.shadow, this.back, this.front, ...(this.count ? [this.count] : [])]);
  }
  retexture(res: number) { this.pics.forEach(([p, k]) => p.setTexture(k).setScale(1 / res)); this.count?.setResolution(res); }
  jump() { this.x = this.tx; this.y = this.ty; this.vx = this.vy = this.vs = 0; this.size = this.tsize; this.turn = this.faceUp ? 1 : 0; this.wait = 0; }
  get far() { return Math.hypot(this.tx - this.x, this.ty - this.y); }
  step(dt: number, s: number, still: boolean) {
    if (this.wait > 0) this.wait -= dt;
    else {
      const k = 330 * this.stiff, d = 2 * Math.sqrt(k) * (still ? 1 : .8);
      this.vx += ((this.tx - this.x) * k - this.vx * d) * dt; this.vy += ((this.ty - this.y) * k - this.vy * d) * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.vs += ((this.tsize - this.size) * 420 - this.vs * 22) * dt; this.size += this.vs * dt;
      const goal = this.faceUp ? 1 : 0; this.turn += Phaser.Math.Clamp(goal - this.turn, -dt / .24, dt / .24);
      if (this.land && this.far < 9) { const f = this.land; this.land = null; f(); }
    }
    this.shake = Math.max(0, this.shake - dt);
    const lean = still ? 0 : Phaser.Math.Clamp(this.vx * .00022, -.24, .24); this.tilt += (lean - this.tilt) * Math.min(1, dt * 14);
    const wob = still ? 0 : Math.sin(this.shake * 46) * this.shake * 22, flip = Math.max(.03, Math.abs(Math.cos(Math.PI * this.turn))), shown = this.turn > .5;
    this.front.setVisible(shown); this.back.setVisible(!shown); this.count?.setVisible(shown);
    const up = Math.max(0, this.size - 1) * 90 + (this.held ? 4 : 0); this.shadow.setPosition(up * .4, 2 + up).setAlpha(.55);
    this.box.setPosition(this.x + wob * s, this.y).setRotation(this.tilt).setScale(s * this.size * flip, s * this.size);
    const depth = this.depth + (this.held ? 2000 : this.far > 12 * s || this.wait > 0 ? 1000 : 0); if (this.box.depth !== depth) this.box.setDepth(depth);
    this.box.setVisible(!(this.gone && this.far < 20));
  }
}

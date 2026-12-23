// One bottle on screen: glass, liquid that stays level when it tilts, its cork and its wax seal.
import Phaser from 'phaser';
import { paint } from '../../core/bubbles.ts';
import { settings } from '../../core/store.ts';
import { CAP } from './logic.ts';
import { BODY, LIP, SHAPE, TALL, below, depthFor } from './glass.ts';

export const OILS = [0xe8322f, 0xff8a1f, 0xffd21f, 0xa6e22e, 0x1c9c4c, 0x5fd8ee, 0x2566e8, 0x8a45e0, 0xff7fc4, 0x8d5636, 0xfff3dd, 0x8c1140];
const MIST = 0x4c6a70, MARKS = '●▲■◆★✚▬▼#✖♥♣';
const mix = (a: number, b: number, t: number) => { const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
const MARK_Y = Array.from({ length: CAP }, (_, i) => depthFor(i + .5, 0));
const PAD = 14;

export function makeBottleTextures(scene: Phaser.Scene, res: number) {
  const W = BODY * 2 + PAD * 2, H = TALL + PAD * 2;
  const shape = (c: CanvasRenderingContext2D) => { c.beginPath(); SHAPE.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); };
  const at = (c: CanvasRenderingContext2D) => { c.translate(W / 2, H - PAD); c.lineJoin = 'round'; c.lineCap = 'round'; };
  paint(scene, 'glass-back', W, H, res, c => { at(c); shape(c); c.closePath(); c.strokeStyle = 'rgba(214,250,246,.5)'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#0a3b41'; c.fill(); });
  paint(scene, 'glass-front', W, H, res, c => {
    at(c); c.save(); shape(c); c.closePath(); c.clip();
    const g = c.createLinearGradient(-BODY, 0, BODY, 0);
    g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.2, 'rgba(255,255,255,.05)'); g.addColorStop(.72, 'rgba(0,20,40,0)'); g.addColorStop(1, 'rgba(0,20,40,.26)');
    c.fillStyle = g; c.fillRect(-40, -200, 80, 210); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, -126); c.lineTo(-18, -62); c.stroke(); c.beginPath(); c.moveTo(-18, -48); c.lineTo(-18, -42); c.stroke();
    shape(c); c.strokeStyle = 'rgba(236,255,252,.85)'; c.lineWidth = 2.5; c.save(); c.scale(1.09, 1); c.stroke(); c.restore();
    c.fillStyle = '#e6fbf8'; c.beginPath(); c.roundRect(-LIP.x - 7, LIP.y - 5, LIP.x * 2 + 14, 9, 4.5); c.fill();
    c.fillStyle = 'rgba(10,59,65,.28)'; c.beginPath(); c.roundRect(-LIP.x - 7, LIP.y, LIP.x * 2 + 14, 4, 2); c.fill();
  });
  paint(scene, 'cork', 44, 40, res, c => {
    c.fillStyle = '#b97a45'; c.beginPath(); c.moveTo(6, 20); c.lineTo(38, 20); c.lineTo(35, 38); c.lineTo(9, 38); c.fill();
    c.fillStyle = '#e2a86d'; c.beginPath(); c.roundRect(3, 3, 38, 20, 6); c.fill(); c.fillStyle = '#f5cb97'; c.beginPath(); c.roundRect(6, 5, 32, 6, 3); c.fill();
    c.fillStyle = '#b97a45'; for (const [x, y] of [[13, 16], [23, 14], [31, 17]]) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
  });
  paint(scene, 'seal', 64, 70, res, c => {
    c.fillStyle = '#c93c30'; c.beginPath(); c.moveTo(10, 8); c.quadraticCurveTo(32, -2, 54, 8); c.lineTo(56, 40); c.quadraticCurveTo(54, 56, 48, 44); c.quadraticCurveTo(44, 36, 40, 52); c.quadraticCurveTo(36, 68, 30, 50); c.quadraticCurveTo(26, 38, 20, 48); c.quadraticCurveTo(10, 58, 8, 40); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.roundRect(14, 10, 6, 26, 3); c.fill();
    c.fillStyle = '#ffd9a0'; c.beginPath(); c.arc(34, 25, 11, 0, 7); c.fill();
    c.fillStyle = '#8e2219'; c.beginPath(); c.arc(34, 22, 3.6, 0, 7); c.fill(); c.beginPath(); c.moveTo(34, 21); c.lineTo(38, 32); c.lineTo(30, 32); c.fill();
  });
  [...MARKS, '?'].forEach((ch, i) => paint(scene, 'mark' + i, 32, 32, res, c => {
    c.font = (i === 12 ? '800 27px ' : '700 22px ') + 'Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = i === 12 ? 'rgba(226,246,244,.9)' : 'rgba(10,30,40,.62)'; c.fillText(ch, 16, 17);
  }));
}

export class Bottle {
  readonly box: Phaser.GameObjects.Container;
  readonly stream: Phaser.GameObjects.Graphics;
  private liquid: Phaser.GameObjects.Graphics;
  private pics: [Phaser.GameObjects.Image, string][];   // keys are kept here because a repainted texture is a new object
  private marks: Phaser.GameObjects.Image[];
  readonly cork: Phaser.GameObjects.Image;
  readonly seal: Phaser.GameObjects.Image;
  units: { c: number; mist: number }[] = [];
  vol = 0; homeX = 0; homeY = 0; lift = 0; scale = 1;
  slosh = 0; sloshV = 0;
  out = false; incoming = 0;            // is this bottle pouring, or being poured into?
  private lastX = 0; private lastV = 0;

  constructor(scene: Phaser.Scene) {
    const img = (key: string, x: number, y: number, oy: number) => scene.add.image(x, y, key).setOrigin(.5, oy);
    const back = img('glass-back', 0, PAD, 1), front = img('glass-front', 0, PAD, 1);
    this.stream = scene.add.graphics(); this.liquid = scene.add.graphics();
    this.marks = MARK_Y.map(y => img('mark0', 0, y, .5).setVisible(false));
    this.cork = img('cork', 0, LIP.y - 2, .55).setVisible(false); this.seal = img('seal', 0, LIP.y + 18, .5).setVisible(false);
    this.pics = [[back, 'glass-back'], [front, 'glass-front'], [this.cork, 'cork'], [this.seal, 'seal'], ...this.marks.map(m => [m, 'mark0'] as [Phaser.GameObjects.Image, string])];
    this.box = scene.add.container(0, 0, [back, this.stream, this.liquid, ...this.marks, front, this.cork, this.seal]);
  }
  retexture(res: number) { this.pics.forEach(([p, key]) => p.setTexture(key).setScale(1 / res)); }
  setUnits(colours: number[], hidden: number) { this.units = colours.map((c, i) => ({ c, mist: i < hidden ? 1 : 0 })); this.vol = colours.length; this.draw(); }
  destroy() { this.box.destroy(); }
  rest() { this.box.setPosition(this.homeX, this.homeY - this.lift * this.scale).setRotation(0).setScale(this.scale); }

  // Liquid leans against sideways movement and settles like a spring.
  settle(dt: number) {
    const v = dt ? (this.box.x - this.lastX) / dt / this.scale : 0, acc = dt ? Phaser.Math.Clamp((v - this.lastV) / dt, -9000, 9000) : 0;
    this.lastX = this.box.x; this.lastV = v;
    this.sloshV += (-this.slosh * 190 - this.sloshV * 6.5 + acc * .011) * dt;
    this.slosh = Phaser.Math.Clamp(this.slosh + this.sloshV * dt, -.3, .3);
    if (Math.abs(this.slosh) + Math.abs(this.sloshV) * .05 < .002) { const was = this.slosh; this.slosh = this.sloshV = 0; if (was) this.draw(); return; }
    this.draw();
  }
  surfaceY() { return this.vol > .02 ? depthFor(this.vol, 0) : -4; }

  draw() {
    const g = this.liquid, tilt = this.box.rotation + this.slosh, gx = Math.sin(tilt), gy = Math.cos(tilt);
    g.clear();
    // Merge equal neighbours, then paint from the top layer down so that lower ones cover it without seams.
    const bands: { col: number; to: number }[] = []; let left = this.vol;
    for (const u of this.units) {
      if (left <= .001) break;
      const take = Math.min(1, left), col = u.mist > 0 ? mix(OILS[u.c], MIST, u.mist) : OILS[u.c], last = bands[bands.length - 1], base = last ? last.to : 0;
      if (last && last.col === col) last.to += take; else bands.push({ col, to: base + take });
      left -= take;
    }
    for (let i = bands.length - 1; i >= 0; i--) {
      const { pts, surface } = below(gx, gy, depthFor(bands[i].to, tilt));
      if (pts.length < 3) continue;
      g.fillStyle(bands[i].col, 1).fillPoints(pts as Phaser.Math.Vector2[], true);
      if (surface.length >= 2) { const [a, b] = surface; g.lineStyle(i === bands.length - 1 ? 3 : 1.5, mix(bands[i].col, 0xffffff, .5), i === bands.length - 1 ? 1 : .5).lineBetween(a.x, a.y, b.x, b.y); }
    }
    const upright = Math.abs(this.box.rotation) < .12;
    this.marks.forEach((m, i) => {
      const u = this.units[i], hid = !!u && u.mist > .5, on = upright && !!u && this.vol >= i + .9 && (hid || settings.symbols);
      m.setVisible(on); if (on) m.setTexture('mark' + (hid ? 12 : u.c));
    });
  }
}

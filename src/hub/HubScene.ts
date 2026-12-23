// The home screen's bathtub: foam you can pop with a tap or a swipe, and it grows back.
import Phaser from 'phaser';
import { BUBBLE, Popper, makeBubbleTextures, paint } from '../core/bubbles.ts';
import { cssCamera, density } from '../core/view.ts';
import { sfx, buzz } from '../core/feel.ts';
import { calm } from '../core/store.ts';

interface Foam { img: Phaser.GameObjects.Image; r: number; up: boolean }
export class HubScene extends Phaser.Scene {
  private foam: Foam[] = [];
  private bits: Phaser.GameObjects.GameObject[] = [];
  private duck!: Phaser.GameObjects.Image;
  private popper!: Popper;
  private size = '';
  constructor() { super('hub'); }

  create() {
    this.size = ''; this.foam = []; this.bits = [];
    makeBubbleTextures(this);
    this.popper = new Popper(this, 30);
    cssCamera(this, (w, h) => this.build(w, h));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.touch(p.worldX, p.worldY, true));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) this.touch(p.worldX, p.worldY, false); });
  }
  private touch(x: number, y: number, press: boolean) {
    if (press && this.duck && Math.hypot(this.duck.x - x, this.duck.y - y) < this.duck.displayWidth * .45) return this.squeak();
    for (let i = this.foam.length - 1; i >= 0; i--) {
      const f = this.foam[i];
      if (f.up && Math.hypot(f.img.x - x, f.img.y - y) < f.r + 3) { this.pop(f); if (press) break; }
    }
  }
  private pop(f: Foam) {
    f.up = false; this.tweens.killTweensOf(f.img); f.img.setScale(0);
    this.popper.pop(f.img.x, f.img.y, f.r);
    this.tweens.add({ targets: f.img, scale: f.r / BUBBLE, delay: Phaser.Math.Between(2200, 4200), duration: 520, ease: 'Back.easeOut', onStart: () => { f.up = true; }, onComplete: () => this.breathe(f) });
  }
  private breathe(f: Foam) {
    if (calm.matches) return;
    this.tweens.add({ targets: f.img, scale: f.r / BUBBLE * 1.05, duration: Phaser.Math.Between(1500, 2600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  private squeak() {
    sfx.squeak(); buzz([10, 40, 10]); this.tweens.killTweensOf(this.duck);
    const s = 1 / density(); this.duck.setScale(s).setAngle(-4);
    this.tweens.add({ targets: this.duck, scaleY: s * .74, scaleX: s * 1.16, duration: 90, yoyo: true, ease: 'Quad.easeOut', onComplete: () => this.bob() });
  }
  private bob() {
    if (!calm.matches) this.tweens.add({ targets: this.duck, angle: 5, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private build(W: number, H: number) {
    if (this.size === W + 'x' + H) return;
    this.size = W + 'x' + H;
    this.tweens.killAll(); this.foam.forEach(f => f.img.destroy()); this.bits.forEach(b => b.destroy()); this.foam = []; this.bits = [];
    const d = density(), tw = Math.min(W * .9, 640), th = Math.min(tw * .38, H * .26), floor = H - Math.max(26, H * .05), rim = floor - th - 16;
    const card = document.getElementById('shelf')?.getBoundingClientRect(), roof = Math.min(rim - 70, (card ? card.bottom : H * .5) + 44);
    const X = W / 2;
    // floor, tub and tap are painted once per size
    paint(this, 'room', W, H, d, c => {
      c.fillStyle = '#f0785a'; c.fillRect(0, floor - 12, W, H);
      c.fillStyle = '#d95f43'; for (let x = 0, i = 0; x < W; x += 46, i++) if (i % 2) c.fillRect(x, floor - 12, 46, H);
      c.fillStyle = '#ffe9d3'; c.fillRect(0, floor - 22, W, 10);
      c.fillStyle = 'rgba(70,16,20,.3)'; c.beginPath(); c.ellipse(X, floor + 7, tw * .44, 9, 0, 0, 7); c.fill();
      const px = X + tw * .43, py = rim - 78;                                // tap
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [col, lw, o] of [['#a8692a', 13, 0], ['#e8b45c', 9, -1], ['#ffe3a3', 2.5, -4]] as const) {
        c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(px + o, rim + 8); c.lineTo(px + o, py + 14 + o); c.quadraticCurveTo(px + o, py + o, px - 16, py + o); c.quadraticCurveTo(px - 38, py + o, px - 38 + o, py + 22); c.stroke();
      }
      c.fillStyle = '#ffe9d3'; c.beginPath(); c.arc(px, py - 6, 9, 0, 7); c.fill();
    });
    paint(this, 'tub', tw + 20, th + 40, d, c => {
      c.translate(10, 4); const foot = (x: number, m: number) => { c.save(); c.translate(x, th); c.scale(m, 1); c.fillStyle = '#c98a3b'; c.beginPath(); c.moveTo(-14, -12); c.quadraticCurveTo(-20, 14, -30, 18); c.lineTo(-6, 18); c.quadraticCurveTo(10, 12, 14, -12); c.fill(); c.restore(); };
      foot(tw * .22, 1); foot(tw * .78, -1);
      const body = () => { c.beginPath(); c.moveTo(tw * .03, 8); c.bezierCurveTo(tw * .05, th * .75, tw * .12, th, tw * .26, th); c.lineTo(tw * .74, th); c.bezierCurveTo(tw * .88, th, tw * .95, th * .75, tw * .97, 8); c.closePath(); };
      body(); const g = c.createLinearGradient(0, 0, tw, 0); g.addColorStop(0, '#fffaf0'); g.addColorStop(.6, '#ffeeda'); g.addColorStop(1, '#f0cdb0'); c.fillStyle = g; c.fill();
      c.save(); body(); c.clip(); c.fillStyle = 'rgba(190,96,72,.2)'; c.beginPath(); c.ellipse(tw * .56, th * 1.12, tw * .6, th * .42, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(tw * .13, th * .42, 7, th * .2, .22, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#f0cdb0'; c.beginPath(); c.roundRect(0, 5, tw, 18, 9); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(0, 0, tw, 18, 9); c.fill();
    });
    const ds = Phaser.Math.Clamp(tw * .19, 62, 100);
    paint(this, 'duck', ds, ds, d, c => {
      c.scale(ds / 100, ds / 100);
      c.fillStyle = '#ffc62e'; c.beginPath(); c.moveTo(10, 50); c.quadraticCurveTo(22, 64, 36, 56); c.quadraticCurveTo(60, 48, 78, 58); c.quadraticCurveTo(98, 72, 78, 90); c.quadraticCurveTo(50, 100, 26, 90); c.quadraticCurveTo(6, 78, 10, 50); c.fill();
      c.beginPath(); c.arc(63, 34, 24, 0, 7); c.fill();
      c.fillStyle = '#f0a013'; c.beginPath(); c.moveTo(26, 70); c.quadraticCurveTo(44, 60, 58, 72); c.quadraticCurveTo(46, 88, 28, 80); c.closePath(); c.fill();
      c.fillStyle = '#ef5a36'; c.beginPath(); c.moveTo(82, 32); c.quadraticCurveTo(98, 32, 98, 39); c.quadraticCurveTo(92, 47, 80, 44); c.closePath(); c.fill();
      c.fillStyle = '#17333a'; c.beginPath(); c.arc(70, 28, 4.6, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(71.5, 26.4, 1.6, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(52, 20, 8, 4, -.6, 0, 7); c.fill();
    });
    const add = (key: string, x: number, y: number, depth: number, oy = 0) => { const i = this.add.image(x, y, key).setOrigin(.5, oy).setScale(1 / d).setDepth(depth); this.bits.push(i); return i; };
    add('room', X, 0, 0); add('tub', X, rim - 4, 20);

    const gap = Phaser.Math.Clamp(tw / 11, 32, 46), hgt = Phaser.Math.Clamp(rim - roof, 60, tw * .42), rows = Math.max(2, Math.round(hgt / (gap * .8)));
    for (let k = rows; k >= 0; k--) {
      const half = tw * .41 * Math.sqrt(1 - (k / (rows + .6)) ** 2), n = Math.max(1, Math.round(half * 2 / gap));
      for (let i = 0; i <= n; i++) {
        const r = gap * Phaser.Math.FloatBetween(.5, .74);
        const x = X - half + half * 2 * i / n + Phaser.Math.Between(-5, 5), y = rim + 4 - k * gap * .8 + Phaser.Math.Between(-5, 5);
        const f: Foam = { img: this.add.image(x, y, 'bubble').setScale(r / BUBBLE).setDepth(5 + (rows - k) * .1), r, up: true };
        this.foam.push(f); this.breathe(f);
      }
    }
    const dk = Math.min(rows, 2);
    this.duck = add('duck', X - tw * .2, rim - dk * gap * .62, 5 + (rows - dk) * .1 + .05, .5); this.duck.setAngle(-4); this.bob();
  }
}

// Anything on a card that can be touched. It follows the finger on a spring, leans as it moves and squashes when poked.
import Phaser from 'phaser';
import type { C } from './art.ts';
export type Draw = (c: C, frame: string) => void;
export interface ToyOpts {
  z?: number; frame?: string; pad?: number;
  still?: boolean;                                    // can be poked, not dragged
  home?: boolean;                                     // springs back when let go
  ghost?: boolean;                                    // touches pass through
  weight?: number;                                    // 1 is light; heavier toys lag behind the finger
  keepZ?: boolean;                                    // stays in its layer while held
  rail?: (x: number, y: number) => [number, number];  // limits where it can go
  voice?: () => void;
  tap?: (t: Toy) => void; grab?: (t: Toy) => void; drag?: (t: Toy, dx: number, dy: number) => void; drop?: (t: Toy) => void;
}
const clamp = Phaser.Math.Clamp;
export class Toy {
  x: number; y: number; hx: number; hy: number;       // where it is, and where it rests
  vx = 0; vy = 0; tx = 0; ty = 0;
  angle = 0; turn = 0; private av = 0;
  jelly = 0; private jv = 0; private lift = 1;
  size = 1; stretchX = 1; held = false; z: number; frame = '';
  readonly img: Phaser.GameObjects.Image; readonly w: number; readonly h: number; readonly o: ToyOpts;
  private skin: (frame: string) => string; private res: number;
  constructor(img: Phaser.GameObjects.Image, x: number, y: number, w: number, h: number, o: ToyOpts, res: number, skin: (frame: string) => string) {
    this.img = img; this.x = this.hx = x; this.y = this.hy = y; this.w = w; this.h = h; this.o = o; this.res = res; this.skin = skin; this.z = o.z ?? 10;
    this.show(o.frame ?? ''); this.place();
  }
  show(frame: string) { this.frame = frame; this.img.setTexture(this.skin(frame)); return this; }
  poke(k = 1) { this.jv += 3.4 * k; return this; }
  moveHome(x: number, y: number) { this.hx = x; this.hy = y; return this; }
  jump(x: number, y: number) { this.x = this.hx = x; this.y = this.hy = y; this.vx = this.vy = 0; return this; }
  hits(x: number, y: number) {
    const p = this.o.pad ?? 6;
    return !this.o.ghost && this.img.visible && this.size > .2 && Math.abs(x - this.x) < this.w / 2 * this.size + p && Math.abs(y - this.y) < this.h / 2 * this.size + p;
  }
  near(b: { x: number; y: number }, d: number) { return Math.hypot(this.x - b.x, this.y - b.y) < d; }
  update(dt: number) {
    const heavy = this.o.weight ?? 1, k = this.held ? 1000 / heavy ** 2 : 230, damp = this.held ? Math.sqrt(k) * 1.7 : 19;
    let gx = this.held ? this.tx : this.hx, gy = this.held ? this.ty + (heavy - 1) * 7 : this.hy;
    if (this.held && this.o.rail) [gx, gy] = this.o.rail(gx, gy);
    for (let i = 0, h = dt / 3; i < 3; i++) {
      this.vx += ((gx - this.x) * k - this.vx * damp) * h; this.vy += ((gy - this.y) * k - this.vy * damp) * h;
      this.x += this.vx * h; this.y += this.vy * h;
      const lean = this.o.still || this.o.rail ? 0 : clamp(this.vx * .0005 / heavy, -.3, .3);
      this.av += ((this.turn + lean - this.angle) * 260 - this.av * 20) * h; this.angle += this.av * h;
      this.jv += (-this.jelly * 420 - this.jv * 11) * h; this.jelly = clamp(this.jelly + this.jv * h, -.35, .35);
    }
    this.lift += ((this.held && !this.o.still ? 1.07 : 1) - this.lift) * Math.min(1, dt * 16);
    this.place();
  }
  place() {
    const s = this.size * this.lift / this.res;
    this.img.setPosition(this.x, this.y).setRotation(this.angle).setScale(s * (1 + this.jelly) * this.stretchX, s * (1 - this.jelly));
  }
}

// Drawing helpers. Every picture in Rummage is SVG path data painted to a canvas, then lit, grained and outlined the same way.
export type Box = readonly [x: number, y: number, w: number, h: number];      // relative to the picture's anchor, usually its base
export class Pen {
  readonly c: CanvasRenderingContext2D;
  constructor(c: CanvasRenderingContext2D) { this.c = c; c.lineCap = 'round'; c.lineJoin = 'round'; }
  p(d: string, fill: string, stroke = '', w = 0) { const q = new Path2D(d); if (fill) { this.c.fillStyle = fill; this.c.fill(q); } if (stroke) this.l(d, stroke, w); return this; }
  l(d: string, stroke: string, w: number) { this.c.strokeStyle = stroke; this.c.lineWidth = w; this.c.stroke(new Path2D(d)); return this; }
  o(x: number, y: number, rx: number, ry: number, fill: string, rot = 0) { this.c.fillStyle = fill; this.c.beginPath(); this.c.ellipse(x, y, rx, ry, rot, 0, 7); this.c.fill(); return this; }
  r(x: number, y: number, w: number, h: number, q: number, fill: string) { this.c.fillStyle = fill; this.c.beginPath(); this.c.roundRect(x, y, w, h, q); this.c.fill(); return this; }
  at(x: number, y: number, s: number, rot: number, f: () => void) { const c = this.c; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); f(); c.restore(); return this; }
  clip(d: string, f: () => void) { this.c.save(); this.c.clip(new Path2D(d)); f(); this.c.restore(); return this; }
}
export const shuffler = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

let grain: HTMLCanvasElement | undefined;
export function speckle(c: CanvasRenderingContext2D, w: number, h: number) {
  if (!grain) {
    grain = document.createElement('canvas'); grain.width = grain.height = 160;
    const g = grain.getContext('2d')!, r = shuffler(7);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(255,248,230,.13)' : 'rgba(50,20,60,.10)'; g.fillRect(r() * 160, r() * 160, .6 + r() * 1.6, .6 + r() * 1.2); }
  }
  c.fillStyle = c.createPattern(grain, 'repeat')!; c.fillRect(0, 0, w, h);
}
const sheet = (w: number, h: number) => { const el = document.createElement('canvas'); el.width = w; el.height = h; return el; };
export function picture(box: Box, res: number, draw: (p: Pen) => void, finish = true) {
  const [x, y, w, h] = box, W = Math.ceil(w * res), H = Math.ceil(h * res), art = sheet(W, H), c = art.getContext('2d')!;
  c.save(); c.scale(res, res); c.translate(-x, -y); draw(new Pen(c)); c.restore();
  if (!finish) return art;
  c.globalCompositeOperation = 'source-atop'; c.save(); c.scale(res, res);
  const g = c.createLinearGradient(0, 0, w * .7, h);
  g.addColorStop(0, 'rgba(255,240,200,.26)'); g.addColorStop(.45, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(60,16,80,.26)');
  c.fillStyle = g; c.fillRect(0, 0, w, h); speckle(c, w, h); c.restore();
  // a thin plum line around the whole silhouette
  const ink = sheet(W, H), k = ink.getContext('2d')!, o = 1.25 * res;
  for (let i = 0; i < 10; i++) k.drawImage(art, Math.cos(i * Math.PI / 5) * o, Math.sin(i * Math.PI / 5) * o);
  k.globalCompositeOperation = 'source-in'; k.fillStyle = '#4a2038'; k.fillRect(0, 0, W, H);
  k.globalCompositeOperation = 'source-over'; k.drawImage(art, 0, 0);
  return ink;
}

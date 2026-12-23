// Mosslight's drawing helpers and the forest behind every level.
import { rng, type Pt, type Stroke } from './logic.ts';
type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function trace(c: C, s: Stroke) { c.beginPath(); s.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); }
export function ink(c: C, strokes: Stroke[], width: number, colour: string) {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = width; c.strokeStyle = colour; strokes.forEach(s => { trace(c, s); c.stroke(); });
}
// Cut into wood or stone: a lit lower edge, then the dark groove.
export function carve(c: C, strokes: Stroke[], width: number, dark: string, light: string) {
  c.save(); c.translate(1.2, 2.2); ink(c, strokes, width, light); c.restore(); ink(c, strokes, width, dark);
}
export function blob(c: C, cx: number, cy: number, rx: number, ry: number, rough: number, seed: number) {
  const r = rng(seed), n = 18, p: Pt[] = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 1 - r() * rough; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
  c.beginPath();
  p.forEach((q, i) => { const m = p[(i + 1) % n], x = (q[0] + m[0]) / 2, y = (q[1] + m[1]) / 2; if (!i) { const l = p[n - 1]; c.moveTo((l[0] + q[0]) / 2, (l[1] + q[1]) / 2); } c.quadraticCurveTo(q[0], q[1], x, y); });
  c.closePath();
}
export function leafPath(c: C, w: number, h: number) { c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * .28, -h * .66, w * .2, -h * .62, w / 2, 0); c.bezierCurveTo(w * .2, h * .62, -w * .28, h * .66, -w / 2, 0); c.closePath(); }

export function rock(c: C, cx: number, cy: number, rx: number, ry: number, seed: number, fill = '#b9bda4', low = '#7f8a78') {
  c.fillStyle = 'rgba(8,28,24,.35)'; c.beginPath(); c.ellipse(cx, cy + ry * .96, rx * 1.02, 16, 0, 0, TAU); c.fill();
  blob(c, cx, cy, rx, ry, .07, seed); const g = c.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, fill); g.addColorStop(1, low); c.fillStyle = g; c.fill();
  c.save(); c.clip(); const r = rng(seed + 1);
  for (let i = 0; i < 90; i++) { c.fillStyle = r() > .5 ? 'rgba(255,255,240,.13)' : 'rgba(30,50,44,.1)'; c.beginPath(); c.arc(cx + (r() * 2 - 1) * rx, cy + (r() * 2 - 1) * ry, 1 + r() * 3.5, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(94,138,62,.85)';                                         // moss along the foot
  for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(cx - rx + rx * 2 * i / 25, cy + ry * .99 + r() * 6, 9 + r() * 13, 0, TAU); c.fill(); }
  c.restore();
}
export function woodFace(c: C, cx: number, cy: number, rx: number, ry: number) {
  c.fillStyle = '#5b3b26'; blob(c, cx, cy, rx + 13, ry + 13, .05, 4); c.fill();
  c.fillStyle = '#7b5233'; blob(c, cx, cy, rx + 6, ry + 6, .03, 5); c.fill();
  const g = c.createRadialGradient(cx, cy, 10, cx, cy, Math.max(rx, ry)); g.addColorStop(0, '#d9a566'); g.addColorStop(1, '#f0cd92'); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(150,96,48,.34)'; for (let k = .1; k < 1; k += .085) { c.lineWidth = 1 + (k * 37 % 3) * .6; c.beginPath(); c.ellipse(cx + 3 * (1 - k), cy, rx * k, ry * k, .1, 0, TAU); c.stroke(); }
}

export const LIGHTS: Pt[] = [[.12, .34], [.87, .3], [.3, .24], [.68, .38], [.06, .5], [.94, .47], [.45, .17], [.78, .19], [.2, .45], [.57, .29], [.36, .4], [.9, .6]];
export function forest(c: C, W: number, H: number, horizon: number) {
  const sky = c.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#143a38'); sky.addColorStop(.3, '#3b7565'); sky.addColorStop(.72, '#c9bd76'); sky.addColorStop(1, '#f1d591'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const rows: [string, number, number, number][] = [['#8fae78', 34, 10, 1], ['#5b8f6c', 62, 17, 2], ['#2f6a57', 104, 27, 3]];
  for (const [col, gap, thick, seed] of rows) {
    const r = rng(seed * 91); c.fillStyle = col;
    for (let x = -20 + r() * gap; x < W + 40; x += gap * (.7 + r() * .7)) {
      const t = thick * (.7 + r() * .6), lean = (r() - .5) * 16;
      c.beginPath(); c.moveTo(x - t * .5 + lean, 0); c.lineTo(x + t * .5 + lean, 0); c.quadraticCurveTo(x + t * .5, horizon * .7, x + t * 1.1, H); c.lineTo(x - t * 1.1, H); c.quadraticCurveTo(x - t * .5, horizon * .7, x - t * .5 + lean, 0); c.fill();
    }
    c.fillRect(0, 0, W, thick * 1.6);
    for (let x = -20; x < W + 40; x += thick * 2.2) { c.beginPath(); c.arc(x, r() * horizon * .07 * seed, thick * (1.6 + r()), 0, TAU); c.fill(); }   // canopy
    for (let x = -20; x < W + 40; x += thick * 1.7) { c.beginPath(); c.arc(x, horizon + 40 - (4 - seed) * 24 + r() * 14, thick * (1.1 + r() * .8), 0, TAU); c.fill(); }
    c.fillRect(0, horizon + 40 - (4 - seed) * 24, W, H);
  }
  const r = rng(404);                                                          // undergrowth, then ferns
  c.fillStyle = '#245648'; for (let x = -20; x < W + 40; x += 30) { c.beginPath(); c.arc(x, horizon * 1.27 + r() * 16, 24 + r() * 16, 0, TAU); c.fill(); } c.fillRect(0, horizon * 1.27 + 10, W, H);
  c.strokeStyle = '#3f7d56'; c.lineCap = 'round';
  for (let x = 10; x < W; x += 58 + r() * 50) for (let k = -2; k <= 2; k++) {
    const y = horizon * 1.34 + 14, tx = x + k * 17, ty = y - 40 + Math.abs(k) * 11; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 5, ty, tx, ty); c.stroke();
    for (let q = .35; q < 1; q += .16) { const px = x + (tx - x) * q * q, py = y + (ty - y) * (1 - (1 - q) ** 2), l = 9 * (1.1 - q); c.lineWidth = 3; c.beginPath(); c.moveTo(px - l, py - l * .5); c.lineTo(px, py); c.lineTo(px + l, py - l * .5); c.stroke(); }
  }
}
export function bank(c: C, W: number, H: number) {      // the mossy bank the letter stones sit in
  const r = rng(77);
  c.fillStyle = '#6f9a45'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 16); c.quadraticCurveTo(W * .3, -2, W * .55, 12); c.quadraticCurveTo(W * .8, 24, W, 8); c.lineTo(W, H); c.fill();
  for (let x = 0; x < W; x += 9) { c.beginPath(); c.arc(x, 15 + Math.sin(x / W * 6) * 4 + r() * 5, 7 + r() * 5, 0, TAU); c.fill(); }
  const g = c.createLinearGradient(0, 10, 0, H); g.addColorStop(0, 'rgba(20,62,44,0)'); g.addColorStop(.35, 'rgba(20,62,44,.62)'); g.addColorStop(1, 'rgba(12,42,36,.96)'); c.fillStyle = g; c.fillRect(0, 10, W, H);
  for (let i = 0; i < W * H / 520; i++) { c.fillStyle = r() > .5 ? 'rgba(178,208,104,.2)' : 'rgba(10,40,30,.22)'; c.beginPath(); c.arc(r() * W, 20 + r() * H, 1 + r() * 2.4, 0, TAU); c.fill(); }
}
export function stone(c: C, w: number, h: number, ch: string, lit: boolean, seed: number) {
  const cx = w / 2, cy = h / 2, rx = w / 2 - 4, ry = h / 2 - 6;
  c.fillStyle = 'rgba(6,26,22,.55)'; blob(c, cx, cy + 5, rx, ry, .1, seed); c.fill();
  c.fillStyle = lit ? '#b9772a' : '#8b9181'; blob(c, cx, cy + 3, rx, ry, .1, seed); c.fill();
  c.fillStyle = lit ? '#ffc65a' : '#d9dac3'; blob(c, cx, cy - 1, rx, ry, .1, seed); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(cx - rx * .3, cy - ry * .62, rx * .38, ry * .12, -.08, 0, TAU); c.fill();
  c.font = '800 ' + Math.round(h * .5) + 'px Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(ch, cx + .8, cy + 2.4); c.fillStyle = lit ? '#5a2f06' : '#2c453c'; c.fillText(ch, cx, cy + .8);
}

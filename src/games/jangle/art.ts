// Everything Jangle draws. Bangles are lit from the top left however they are turned, so the light stays put and the pattern moves.
import { BEAD, type Bangle, type Board, type Cross, GAP, TUBE, isOpen } from './logic.ts';
type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
// light, body, shade, inlay
export const ENAMEL = [
  ['#ff9b7d', '#ee4b33', '#a3221a', '#ffd9b8'], ['#8df0e4', '#1fb8b0', '#0a6f74', '#e6fff8'], ['#ffe48a', '#ffb91f', '#b8700a', '#a83a12'], ['#ffffff', '#fbe9cf', '#c39f7c', '#d8452f'],
  ['#8fb2ff', '#3b67e6', '#1c338f', '#ffe08a'], ['#a5e88a', '#46ad50', '#1f6a38', '#f4ffd2'], ['#ffc6e0', '#ff7fb8', '#b83c78', '#ffffff'], ['#d9c2ff', '#a077ee', '#5c3aa6', '#ffe9a8'],
] as const;
const GOLD = ['#fff3b8', '#f2bd48', '#99611a'];

/** The cushion: plum velvet, padded, with a stitched edge. */
export function cushion(c: C, W: number, h: number, w: number, top: number, foot: number) {
  c.fillStyle = '#35112c'; c.fillRect(0, 0, W, h); c.translate((W - w) / 2, 0);
  const g = c.createRadialGradient(w * .42, top + (foot - top) * .36, 20, w / 2, (top + foot) / 2, Math.max(w, foot - top) * .72);
  g.addColorStop(0, '#8d3a68'); g.addColorStop(.55, '#6b2650'); g.addColorStop(1, '#431637');
  c.fillStyle = 'rgba(18,3,16,.5)'; c.beginPath(); c.roundRect(7, top + 5, w - 14, foot - top, 32); c.fill();
  c.fillStyle = g; c.beginPath(); c.roundRect(7, top, w - 14, foot - top, 32); c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,190,215,.3)'; c.setLineDash([9, 7]); c.lineCap = 'round'; c.beginPath(); c.roundRect(17, top + 10, w - 34, foot - top - 20, 23); c.stroke(); c.setLineDash([]);
}
function path(c: C, o: Bangle, r = o.r, trim = -7) {
  const h = o.gap ? (GAP - trim) / o.r : 0; c.beginPath(); c.arc(o.x, o.y, r, o.a + h, o.a + TAU - h);
}
function bead(c: C, x: number, y: number) {
  c.fillStyle = 'rgba(30,4,24,.35)'; c.beginPath(); c.arc(x + 2, y + 3, BEAD, 0, TAU); c.fill();
  const g = c.createRadialGradient(x - 4, y - 5, 1, x, y, BEAD); g.addColorStop(0, GOLD[0]); g.addColorStop(.55, GOLD[1]); g.addColorStop(1, GOLD[2]);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, BEAD, 0, TAU); c.fill(); c.strokeStyle = '#6e4210'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x - 4, y - 5, 3.4, 2.2, -.7, 0, TAU); c.fill();
}
export function drawBangle(c: C, o: Bangle) {
  const [light, body, shade, inlay] = ENAMEL[o.c], k = o.r * .72, lit = (a: string, b: string, d: string) => { const g = c.createLinearGradient(o.x - k, o.y - k, o.x + k, o.y + k); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, d); return g; };
  c.lineCap = 'butt'; path(c, o); c.lineWidth = TUBE; c.strokeStyle = shade; c.stroke();
  c.lineWidth = TUBE - 2.6; c.strokeStyle = lit(light, body, body); c.stroke();
  // An inlaid pattern that turns with it.
  const len = (o.gap ? TAU * o.r - 2 * GAP : TAU * o.r), n = Math.round(len / 22), s = len / n; c.strokeStyle = inlay;
  if (o.c % 3 === 0) { c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([.01, s - .01]); c.lineDashOffset = -s / 2; }
  else if (o.c % 3 === 1) { c.lineWidth = 3; c.setLineDash([s * .55, s * .45]); c.lineDashOffset = -s * .225; }
  else { c.lineWidth = TUBE - 5; c.setLineDash([3, s - 3]); c.lineDashOffset = -s / 2; }
  c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
  const shine = (r: number, a: number, b: number, w: number) => { path(c, o, r); c.lineWidth = w; const g = c.createLinearGradient(o.x - k, o.y - k, o.x + k, o.y + k); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${b})`); c.strokeStyle = g; c.stroke(); };
  shine(o.r + 3.6, .85, 0, 2.6); shine(o.r - 4, 0, .6, 2.2);
  if (o.gap) for (const e of [1, -1]) {                       // gold tips, so a gap is easy to spot
    const at = GAP / o.r * e, w = 8 / o.r * e; c.lineCap = 'round';
    for (const [lw, col] of [[TUBE + 1.5, '#6e4210'], [TUBE - 1, GOLD[1]], [TUBE - 9, GOLD[0]]] as const) { c.beginPath(); c.arc(o.x, o.y, o.r, o.a + at + (TUBE / 2 / o.r) * e, o.a + at + w + (TUBE / 2 / o.r) * e, e < 0); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); }
    c.lineCap = 'butt';
  }
  for (const b of o.beads) bead(c, o.x + Math.cos(o.a + b) * o.r, o.y + Math.sin(o.a + b) * o.r);
}
/** Cream thread holding a sewn bangle to the cushion. */
function stitches(c: C, o: Bangle, at: number[]) {
  for (const a of at) for (const off of [-6, 0, 6]) {
    const p = a + off / o.r, lean = off / 14, pt = (r: number, q: number) => [o.x + Math.cos(q) * r, o.y + Math.sin(q) * r] as const, [x0, y0] = pt(o.r - 13, p - lean * .08), [x1, y1] = pt(o.r + 13, p + lean * .08);
    c.lineCap = 'round'; for (const [w, col] of [[5, '#7a4a3c'], [3.2, '#fff3e2']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  }
}
/** The three spots furthest from anything else on a bangle. */
export function sewSpots(b: Board, i: number) {
  const o = b.rings[i], busy = [...b.at[i].map(k => b.cross[k].i === i ? b.cross[k].ai : b.cross[k].aj), ...o.beads.map(q => q + o.a), ...(o.gap ? [o.a, o.a + .35, o.a - .35] : [])], out: number[] = [];
  const apart = (p: number, q: number) => Math.abs(p - q - TAU * Math.round((p - q) / TAU));
  for (let n = 0; n < 3; n++) { let best = 0, far = -1; for (let s = 0; s < 90; s++) { const a = s * TAU / 90, d = Math.min(...busy.map(q => apart(a, q)), ...out.map(q => apart(a, q) * .5)); if (d > far) { far = d; best = a; } } out.push(best); }
  return out;
}
export function drawBoard(c: C, b: Board, sewn: Map<number, number[]>) {
  const live = b.rings.filter(o => !o.gone);
  c.lineCap = 'round';
  for (const [dx, dy, w, a] of [[5, 9, TUBE + 5, .16], [3, 5, TUBE + 1, .24]] as const) { c.strokeStyle = `rgba(22,2,20,${a})`; c.lineWidth = w; c.save(); c.translate(dx, dy); live.forEach(o => { path(c, o, o.r, 5); c.stroke(); }); c.restore(); }
  b.rings.forEach((o, i) => { if (o.gone) return; drawBangle(c, o); if (o.sewn) stitches(c, o, sewn.get(i)!); });
  for (const k of b.cross) {
    const p = b.rings[k.i], q = b.rings[k.j]; if (p.gone || q.gone) continue;
    const top = b.rings[k.over], low = k.over === k.i ? q : p;
    c.save(); c.beginPath(); c.arc(k.x, k.y, 25, 0, TAU); c.clip();
    const on = (more: number) => { c.beginPath(); c.arc(low.x, low.y, low.r + TUBE / 2 + more, 0, TAU); c.arc(low.x, low.y, low.r - TUBE / 2 - more, 0, TAU, true); c.clip(); };
    c.save(); on(0); path(c, top, top.r, 3); c.strokeStyle = 'rgba(25,2,20,.42)'; c.lineWidth = TUBE + 6; c.stroke(); c.restore();       // shade on the lower one
    on(2.5);                                                 // a little wider, so no seam shows
    drawBangle(c, top); c.restore();
  }
}
/** A small glint where a gap lets something through. */
export function glint(c: C, k: Cross) {
  c.strokeStyle = 'rgba(255,240,180,.95)'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; c.beginPath(); c.moveTo(k.x + Math.cos(a) * 21, k.y + Math.sin(a) * 21); c.lineTo(k.x + Math.cos(a) * 27, k.y + Math.sin(a) * 27); c.stroke(); }
}
export const openings = (b: Board) => b.cross.filter(k => !b.rings[k.i].gone && !b.rings[k.j].gone && isOpen(b, k));
/** Where a hint wants the gap, or the beads, to end up. */
export function target(c: C, o: Bangle, to: number, dir: number, pulse: number) {
  c.lineCap = 'round'; c.strokeStyle = '#fff6c9'; c.lineWidth = 3; c.setLineDash([6, 7]);
  const h = (GAP - 2) / o.r;
  if (o.gap) { c.beginPath(); c.arc(o.x, o.y, o.r + 14, to - h, to + h); c.arc(o.x, o.y, o.r - 14, to + h, to - h, true); c.closePath(); c.fillStyle = `rgba(255,240,170,${.22 + pulse * .2})`; c.fill(); c.stroke(); }
  else for (const b of o.beads) { c.beginPath(); c.arc(o.x + Math.cos(to + b) * o.r, o.y + Math.sin(to + b) * o.r, BEAD + 4, 0, TAU); c.stroke(); }
  c.setLineDash([]); c.lineWidth = 6; const span = Math.min(1.7, 90 / o.r), r = Math.max(18, o.r - 25), mid = -Math.PI / 2, a0 = mid - dir * span / 2 + dir * pulse * .16, a1 = a0 + dir * span;
  for (const [w, col] of [[10, 'rgba(40,6,32,.7)'], [5, '#fff6c9']] as const) {
    c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.arc(o.x, o.y, r, a0, a1, dir < 0); c.stroke();
    const x = o.x + Math.cos(a1) * r, y = o.y + Math.sin(a1) * r, t = a1 + dir * Math.PI / 2; c.beginPath(); c.moveTo(x - Math.cos(t - .7) * 13, y - Math.sin(t - .7) * 13); c.lineTo(x, y); c.lineTo(x - Math.cos(t + .7) * 13, y - Math.sin(t + .7) * 13); c.stroke();
  }
}
/** A freed bangle hanging edge-on from the brass bar. Drawn in a 20 by 56 box. */
export function drawHoop(c: C, color: number) {
  const [light, body, shade, inlay] = ENAMEL[color];
  for (const [w, col] of [[7.4, shade], [5.2, body]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(10, 28, 5.4, 23, 0, 0, TAU); c.stroke(); }
  c.strokeStyle = inlay; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.ellipse(10, 28, 5.4, 23, 0, -1.2, 1.2); c.stroke(); c.setLineDash([]);
  c.strokeStyle = light; c.lineWidth = 1.8; c.beginPath(); c.ellipse(10, 28, 6.3, 24, 0, 2.5, 4.4); c.stroke();
}
export function drawBar(c: C, w: number) {
  const g = c.createLinearGradient(0, 4, 0, 14); g.addColorStop(0, GOLD[0]); g.addColorStop(.4, GOLD[1]); g.addColorStop(1, GOLD[2]);
  c.fillStyle = 'rgba(20,2,18,.4)'; c.beginPath(); c.roundRect(8, 9, w - 16, 9, 5); c.fill();
  c.fillStyle = g; c.beginPath(); c.roundRect(6, 5, w - 12, 8, 4); c.fill();
  for (const x of [9, w - 9]) { const q = c.createRadialGradient(x - 3, 6, 1, x, 9, 9); q.addColorStop(0, GOLD[0]); q.addColorStop(.5, GOLD[1]); q.addColorStop(1, GOLD[2]); c.fillStyle = q; c.beginPath(); c.arc(x, 9, 8.5, 0, TAU); c.fill(); }
}

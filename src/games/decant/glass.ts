// The shape of a bottle and the maths of liquid inside it, tilted or not.
// Units are design pixels. The origin is the middle of the bottle's base and y points up the screen as negative.
import { CAP } from './logic.ts';
export type Pt = { x: number; y: number };
export const LIP = { x: 17, y: -184 };
export const BODY = 28, TALL = 190;
export const SHAPE: Pt[] = (() => {
  const right: Pt[] = [];
  for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 * (1 - i / 7); right.push({ x: 12 + Math.cos(a) * 16, y: -16 + Math.sin(a) * 16 }); }
  for (let i = 0; i <= 8; i++) { const t = i / 8, e = t * t * (3 - 2 * t); right.push({ x: BODY - (BODY - LIP.x) * e, y: -138 - 26 * t }); }
  right.push({ x: LIP.x, y: LIP.y });
  return [...right, ...right.map(p => ({ x: -p.x, y: p.y })).reverse()];
})();
// Keep the part of the shape at or below depth c, where depth is measured along gravity (gx, gy).
export function below(gx: number, gy: number, c: number): { pts: Pt[]; surface: Pt[] } {
  const pts: Pt[] = [], surface: Pt[] = [];
  for (let i = 0; i < SHAPE.length; i++) {
    const p = SHAPE[i], q = SHAPE[(i + 1) % SHAPE.length], dp = p.x * gx + p.y * gy - c, dq = q.x * gx + q.y * gy - c;
    if (dp >= 0) pts.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq), m = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; pts.push(m); surface.push(m); }
  }
  return { pts, surface };
}
const area = (p: Pt[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i].x * q.y - q.x * p[i].y; } return Math.abs(s / 2); };
export const UNIT = area(below(0, 1, -141).pts) / CAP;      // one layer's worth
export function depthFor(vol: number, angle: number) {
  const gx = Math.sin(angle), gy = Math.cos(angle); let lo = -260, hi = 260;
  for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2; if (area(below(gx, gy, m).pts) > vol * UNIT) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// The tilt at which this much liquid just reaches the lip.
const TILT = Array.from({ length: 81 }, (_, i) => {
  const vol = CAP * i / 80; let lo = 0, hi = 2.3;
  for (let k = 0; k < 22; k++) { const a = (lo + hi) / 2, gx = Math.sin(a), gy = Math.cos(a); if (area(below(gx, gy, LIP.x * gx + LIP.y * gy).pts) > vol * UNIT) lo = a; else hi = a; }
  return lo;
});
export function tiltFor(vol: number) { const f = Math.max(0, Math.min(80, vol / CAP * 80)), i = Math.min(79, Math.floor(f)); return TILT[i] + (TILT[i + 1] - TILT[i]) * (f - i); }

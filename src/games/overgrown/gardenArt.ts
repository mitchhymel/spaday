// The garden itself: every spot, its run-down state and its three finished looks.
// Units are design pixels on a 400 by 560 frame. Each drawing's origin is the middle of its base.
import type { Ctx } from './art.ts';
import { fill, line, oval } from './art.ts';
export type SpotId = 'weeds' | 'path' | 'fence' | 'bed' | 'shed' | 'tree' | 'bench' | 'pond' | 'lamp' | 'glass' | 'friend';
export interface Spot { id: SpotId; name: string; ask: string; cost: number; looks: string[]; x: number; y: number; box: [number, number, number, number]; flat?: boolean }   // box: left, top, right, bottom
export const SPOTS: Spot[] = [
  { id: 'weeds', name: 'The lawn', ask: 'Clear the weeds', cost: 1, looks: [], x: 200, y: 400, box: [-200, -210, 200, 160], flat: true },
  { id: 'path', name: 'The path', ask: 'Lay a new path', cost: 1, looks: ['Stepping stones', 'Red brick', 'Pale gravel'], x: 200, y: 560, box: [-130, -345, 110, 230], flat: true },
  { id: 'fence', name: 'The fence', ask: 'Mend the fence', cost: 1, looks: ['White pickets', 'Clipped hedge', 'Blue boards'], x: 200, y: 212, box: [-900, -52, 900, 6] },
  { id: 'bed', name: 'The flower bed', ask: 'Plant the flower bed', cost: 1, looks: ['Roses', 'Sunflowers', 'Lavender'], x: 300, y: 462, box: [-80, -82, 80, 26] },
  { id: 'shed', name: 'The shed', ask: 'Fix up the shed', cost: 2, looks: ['Coral', 'Teal', 'Butter yellow'], x: 118, y: 222, box: [-72, -140, 72, 8] },
  { id: 'tree', name: 'The old tree', ask: 'Care for the old tree', cost: 1, looks: ['Apples', 'Pink blossom', 'Lemons'], x: 46, y: 348, box: [-66, -152, 66, 12] },
  { id: 'bench', name: 'The seat', ask: 'Find somewhere to sit', cost: 2, looks: ['Garden bench', 'Deckchair', 'Hanging egg'], x: 86, y: 440, box: [-62, -96, 62, 12] },
  { id: 'pond', name: 'The pond', ask: 'Fill the pond', cost: 2, looks: ['Water lilies', 'Fountain', 'Rubber duck'], x: 304, y: 346, box: [-88, -86, 88, 40] },
  { id: 'lamp', name: 'The lights', ask: 'Light the way', cost: 2, looks: ['Lantern', 'Paper globes', 'Glowing mushrooms'], x: 238, y: 432, box: [-40, -124, 40, 10] },
  { id: 'glass', name: 'The greenhouse', ask: 'Glaze the greenhouse', cost: 3, looks: ['White iron', 'Copper green', 'Warm wood'], x: 296, y: 232, box: [-78, -128, 78, 8] },
  { id: 'friend', name: 'A visitor', ask: 'Leave out a snack', cost: 3, looks: ['Cat', 'Hedgehog', 'Tortoise'], x: 128, y: 520, box: [-42, -62, 46, 8] },
];
export const spot = (id: SpotId) => SPOTS.find(s => s.id === id)!;
const seq = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const box = (c: Ctx, col: string, x: number, y: number, w: number, h: number, r = 0) => fill(c, col, () => c.roundRect(x, y, w, h, r));
const poly = (c: Ctx, col: string, p: number[]) => fill(c, col, () => { for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); });
const shade = (c: Ctx, x: number, y: number, rx: number, ry: number) => oval(c, 'rgba(18,58,40,.26)', x, y, rx, ry);
const tuft = (c: Ctx, x: number, y: number, h: number, col: string, n = 5) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.5; line(c, col, h * .13, () => { c.moveTo(x + a * 3, y); c.quadraticCurveTo(x + a * h * .3, y - h * .7, x + a * h * .8, y - h * (1 - Math.abs(a) * .35)); }); } };
export const flower = (c: Ctx, x: number, y: number, r: number, col: string, mid = '#ffd23f', n = 5) => { for (let i = 0; i < n; i++) oval(c, col, x + Math.cos(i * 6.283 / n - 1.57) * r * .62, y + Math.sin(i * 6.283 / n - 1.57) * r * .62, r * .5); oval(c, mid, x, y, r * .36); };
export const WILD = [['#ff7fae', '#ffe08a'], ['#ffffff', '#ffc21c'], ['#ffd23f', '#d9601a'], ['#9a7bff', '#fff3b0'], ['#ff8a5c', '#fff3e2'], ['#6bb7ff', '#fff3b0']];
export function wildflower(c: Ctx, k: number) { line(c, '#3f8f3a', 2.4, () => { c.moveTo(0, 0); c.quadraticCurveTo(2, -8, 0, -16); }); oval(c, '#57b84a', 4, -5, 4, 2, -.5); flower(c, 0, -19, 7.5, WILD[k % 6][0], WILD[k % 6][1], k % 2 ? 6 : 5); }

export function drawSpot(c: Ctx, id: SpotId, look: number) { c.save(); c.lineJoin = c.lineCap = 'round'; ART[id](c, look); c.restore(); }
const ART: Record<SpotId, (c: Ctx, look: number) => void> = {
  weeds(c, look) {
    if (look >= 0) return; const r = seq(77);
    const all = Array.from({ length: 58 }, () => ({ x: r() * 390 - 195, y: r() * 340 - 180, h: 17 + r() * 20, k: Math.floor(r() * 4) })).sort((a, b) => a.y - b.y);
    for (const t of all) { tuft(c, t.x, t.y, t.h, ['#5a7f33', '#6f9338', '#4b7334', '#86a24a'][t.k], 6); if (t.k === 3) { line(c, '#86a24a', 2, () => { c.moveTo(t.x, t.y); c.lineTo(t.x + 3, t.y - t.h * 1.25); }); oval(c, '#e9ead0', t.x + 3, t.y - t.h * 1.3, 5); } }
  },
  path(c, look) {
    const mid = (t: number) => ({ x: -82 * t * t * (3 - 2 * t) + Math.sin(t * 5.5) * 20, y: -340 * t, w: 44 - 27 * t });
    const ribbon = (col: string, grow: number) => fill(c, col, () => { for (let i = -20; i <= 30; i++) { const p = mid(i / 30); c.lineTo(p.x - p.w - grow, p.y); } for (let i = 30; i >= -20; i--) { const p = mid(i / 30); c.lineTo(p.x + p.w + grow, p.y); } });
    if (look < 0) { ribbon('#9c8a5a', 0); const r = seq(5); for (let i = 0; i < 36; i++) { const p = mid(r() * 1.4 - .4), x = p.x + (r() - .5) * p.w * 1.7; if (i % 3) oval(c, '#8a784c', x, p.y, p.w * .2, p.w * .08); else tuft(c, x, p.y, p.w * .4, '#6f9338', 4); } return; }
    if (look === 0) { for (let i = 0, t = -.62; t < .99; i++, t += .078 - t * .026) { const p = mid(t), x = p.x + (i % 2 ? 1 : -1) * p.w * .24; oval(c, 'rgba(18,58,40,.3)', x, p.y + p.w * .1, p.w * .74, p.w * .3); oval(c, '#b9b3a6', x, p.y + p.w * .04, p.w * .72, p.w * .29); oval(c, '#e2dccd', x, p.y, p.w * .7, p.w * .25); } return; }
    ribbon(look === 1 ? '#a8492f' : '#c9ab74', 5); ribbon(look === 1 ? '#c9674a' : '#f1dfb4', 0);
    c.save(); c.beginPath(); for (let i = -20; i <= 30; i++) { const p = mid(i / 30); c.lineTo(p.x - p.w, p.y); } for (let i = 30; i >= -20; i--) { const p = mid(i / 30); c.lineTo(p.x + p.w, p.y); } c.clip();
    if (look === 1) { for (let row = 0, t = -.62; t < 1; row++, t += .036 - t * .02) { const p = mid(t), h = 12 - t * 7, bw = p.w / 1.9; for (let k = -3; k < 3; k++) box(c, ['#d97a58', '#c9674a', '#e08a66', '#bd5a3e'][(row * 3 + k + 9) % 4], p.x + (k + (row % 2) / 2) * bw + .8, p.y - h, bw - 1.6, h - 1.6, 1.5); } }
    else { const r = seq(9); for (let i = 0; i < 340; i++) { const p = mid(r() * 1.6 - .6); oval(c, ['#d9c08a', '#fff6dc', '#c9ab74'][i % 3], p.x + (r() - .5) * 2 * p.w, p.y, 1 + p.w * .045, .7 + p.w * .025); } }
    c.restore();
  },
  fence(c, look) {
    for (let x = -901, i = 0; x < 900; x += look === 1 ? 26 : 17, i++) {
      if (look < 0) { if (i % 5 === 2 || i % 7 === 5) continue; c.save(); c.translate(x, 0); c.rotate(((i * 37) % 11 - 5) * .025); poly(c, i % 2 ? '#8d7a62' : '#9c8a70', [0, 0, 0, -26 - (i * 13) % 11, 6, -34 - (i * 7) % 9, 12, -28, 12, 0]); c.restore(); if (i % 4 === 0) tuft(c, x, 3, 22, '#5a7f33'); }
      else if (look === 0) { box(c, '#d8e3dc', x, -32, 17, 4); box(c, '#d8e3dc', x, -14, 17, 4); poly(c, '#fffaf0', [x + 2, 2, x + 2, -36, x + 7.5, -44, x + 13, -36, x + 13, 2]); poly(c, '#dfe6da', [x + 9, 2, x + 9, -42, x + 13, -36, x + 13, 2]); }
      else if (look === 1) { oval(c, '#2d7a45', x + 13, -20, 19, 24); oval(c, '#3f9654', x + 9, -27, 14, 13); oval(c, '#5cb36a', x + 5, -33, 6, 4); }
      else { box(c, i % 2 ? '#4f8fb5' : '#5fa2c8', x, -40, 16, 42, 2); box(c, '#7dbbdc', x + 2, -38, 3, 38, 1); }
    }
    if (look === 2) { box(c, '#3f7899', -900, -44, 1800, 6, 2); }
  },
  bed(c, look) {
    shade(c, 0, 6, 80, 22); oval(c, look < 0 ? '#8a7350' : '#e2d3b4', 0, 0, 76, 22); oval(c, look < 0 ? '#75603f' : '#6b4130', 0, -2, 69, 17);
    if (look < 0) { const r = seq(4); for (let i = 0; i < 9; i++) { const x = r() * 110 - 55, y = r() * 16 - 8; line(c, '#8f7d4a', 2.5, () => { c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 18, x + 11, y - 15); }); oval(c, '#7a5a3a', x + 12, y - 13, 4, 3); } return; }
    const r = seq(31 + look), p = Array.from({ length: look === 1 ? 11 : 20 }, (_, i) => ({ x: ((i * .618) % 1) * 116 - 58, y: r() * 22 - 13, s: .85 + r() * .4 })).sort((a, b) => a.y - b.y);
    for (const { x, y, s } of p) {
      if (look === 0) { oval(c, '#3a8a44', x, y - 10 * s, 12 * s, 11 * s); oval(c, '#54a852', x - 3, y - 14 * s, 7 * s, 6 * s); const col = x > 18 ? '#ff9db8' : x < -18 ? '#e2322f' : '#fff3e2'; for (const [u, v] of [[-5, -18], [6, -13], [1, -25]]) { oval(c, 'rgba(80,10,30,.25)', x + u, y + v * s + 1.5, 6 * s); oval(c, col, x + u, y + v * s, 5.6 * s); line(c, 'rgba(120,10,40,.35)', 1.2, () => c.arc(x + u, y + v * s, 2.6 * s, 0, 4)); } }
      if (look === 1) { const h = 38 * s; line(c, '#3f8f3a', 3.4, () => { c.moveTo(x, y); c.lineTo(x, y - h); }); oval(c, '#54a852', x + 7, y - h * .4, 8, 4, -.5); oval(c, '#54a852', x - 7, y - h * .55, 8, 4, .5); for (let i = 0; i < 11; i++) { const a = i * .571; oval(c, i % 2 ? '#ffb31c' : '#ffd23f', x + Math.cos(a) * 9 * s, y - h + Math.sin(a) * 9 * s, 5 * s, 3 * s, a); } oval(c, '#7a3f16', x, y - h, 6.6 * s); }
      if (look === 2) for (const u of [-6, 0, 6]) { line(c, '#6f9f62', 1.8, () => { c.moveTo(x, y); c.quadraticCurveTo(x + u * .4, y - 14, x + u, y - 30 * s); }); for (let k = 0; k < 5; k++) oval(c, k % 2 ? '#9a7bff' : '#b79aff', x + u * (.7 + k * .08), y - (17 + k * 4.4) * s, 3.4 - k * .35, 2.9); }
    }
  },
  shed(c, look) {
    shade(c, 0, 2, 70, 9); const bad = look < 0, [wall, dark, roof, trim] = bad ? ['#a8987c', '#8d7e65', '#75685a', '#8d7e65'] : [['#f0785a', '#d95f43', '#5a7f86', '#fff3e2'], ['#2f9a94', '#24807c', '#e09a4a', '#fff3e2'], ['#ffd267', '#eab545', '#c9573c', '#fffaf0']][look];
    if (bad) c.transform(1, 0, -.045, 1, 0, 0);
    box(c, wall, -54, -84, 108, 84); poly(c, wall, [-54, -82, 0, -128, 54, -82]); for (let x = -54; x < 54; x += 13.5) box(c, dark, x, -84, 1.8, 84);
    poly(c, dark, [-54, -84, 54, -84, 54, -76, -54, -76]); poly(c, roof, [-70, -76, 0, -138, 70, -76, 62, -68, 0, -122, -62, -68]); if (!bad) line(c, 'rgba(255,255,255,.35)', 2.5, () => { c.moveTo(-62, -79); c.lineTo(0, -133); });
    box(c, trim, -23, -62, 38, 62, 3); box(c, bad ? '#6e6250' : dark, -19, -58, 30, 58, 2); oval(c, bad ? '#584d3e' : '#ffe3a3', 6, -28, 2.6);
    box(c, trim, 22, -60, 26, 26, 3); box(c, bad ? '#4c5548' : '#bfe9ef', 25, -57, 20, 20, 1); box(c, trim, 34, -57, 2, 20); box(c, trim, 25, -48, 20, 2); oval(c, trim, 0, -99, 8.5); oval(c, bad ? '#4c5548' : '#bfe9ef', 0, -99, 5.5);
    if (bad) { line(c, '#5c5140', 4, () => { c.moveTo(20, -36); c.lineTo(50, -60); }); poly(c, '#4c4336', [-40, -100, -26, -113, -20, -102, -33, -93]); for (const x of [-52, -40, 30, 48]) tuft(c, x, 3, 26, '#5a7f33'); }
    else { box(c, '#8a4f2a', 20, -33, 30, 7, 2); for (let i = 0; i < 4; i++) flower(c, 24 + i * 7.4, -36 - (i % 2) * 3, 5, ['#ff7fae', '#ffffff', '#ffd23f'][look]); box(c, '#e2dccd', -27, -3, 46, 6, 2); }
  },
  tree(c, look) {
    shade(c, 0, 3, 52, 11); line(c, look < 0 ? '#7a6a58' : '#8a5a34', 15, () => { c.moveTo(0, 0); c.quadraticCurveTo(-4, -30, 0, -62); }); line(c, look < 0 ? '#7a6a58' : '#8a5a34', 7, () => { c.moveTo(-1, -42); c.lineTo(-27, -80); c.moveTo(0, -50); c.lineTo(27, -88); c.moveTo(0, -60); c.lineTo(3, -108); });
    if (look < 0) { line(c, '#7a6a58', 3, () => { for (const p of [[-27, -80, -44, -84], [-27, -80, -28, -104], [27, -88, 46, -96], [27, -88, 24, -112], [3, -108, -8, -126], [3, -108, 14, -128], [-14, -61, -34, -58]]) { c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); } }); for (const [x, y] of [[-44, -86], [46, -98], [14, -130]]) oval(c, '#a08a4a', x, y, 5, 3, .6); return; }
    const [a, b, d] = [['#2f7f3e', '#46a04a', '#6cc05a'], ['#e07fa6', '#f7a8c4', '#ffd3e1'], ['#3c8a35', '#58a93f', '#8acb52']][look];
    const puffs = [[-34, -78, 28], [34, -84, 28], [0, -70, 28], [-18, -110, 30], [20, -114, 28], [0, -92, 32]]; for (const [x, y, r] of puffs) oval(c, a, x, y + 4, r); for (const [x, y, r] of puffs) oval(c, b, x - 2, y - 2, r - 4); for (const [x, y, r] of puffs) oval(c, d, x - r * .3, y - r * .4, r * .42, r * .3, -.4);
    for (const [x, y] of [[-42, -74], [-20, -92], [-26, -118], [2, -106], [26, -120], [40, -88], [16, -78], [-6, -66], [-48, -92]]) { if (look === 1) flower(c, x, y, 6.5, '#fff', '#ff7fae'); else { oval(c, look ? '#e0a80f' : '#a81f22', x, y + 1.2, look ? 5 : 6, 6.4); oval(c, look ? '#ffd93b' : '#ee3f3a', x - .6, y, look ? 4.4 : 5.4, 5.6); oval(c, 'rgba(255,255,255,.7)', x - 2, y - 2, 1.5); } }
  },
  bench(c, look) {
    shade(c, 0, 2, 54, 8);
    if (look < 0) { c.save(); c.rotate(-.09); for (const y of [-38, -20]) box(c, '#97866c', -44, y, 80, 8, 2); c.restore(); for (const x of [-36, 28]) box(c, '#7a6a55', x, -24, 7, 24, 1); tuft(c, -44, 3, 24, '#5a7f33'); tuft(c, 40, 4, 30, '#6f9338'); return; }
    if (look === 0) { for (const x of [-44, 36]) { box(c, '#8a4f2a', x, -58, 8, 58, 3); box(c, '#a8642f', x - 2, -34, 12, 6, 3); } for (const y of [-55, -43]) { box(c, '#b56f38', -48, y, 96, 9, 3); box(c, '#d99250', -48, y, 96, 4, 2); } box(c, '#a8642f', -50, -24, 100, 9, 3); box(c, '#e0a060', -50, -26, 100, 6, 3); box(c, '#2f9a94', -30, -44, 24, 20, 6); box(c, '#5cc2ba', -28, -42, 20, 7, 4); box(c, '#f0785a', 4, -42, 22, 18, 6); }
    if (look === 1) { line(c, '#b9743c', 5, () => { c.moveTo(-40, 0); c.lineTo(34, -70); c.moveTo(38, 0); c.lineTo(-22, -34); }); const f = [34, -72, 30, -48, 8, -20, -34, -22]; c.lineCap = 'butt'; for (const [w, col] of [[21, '#f0785a'], [12, '#fff3e2'], [4, '#f0785a']] as const) line(c, col, w, () => { c.moveTo(f[0], f[1]); c.bezierCurveTo(f[2], f[3], f[4], f[5], f[6], f[7]); }); line(c, '#d3904f', 5, () => { c.moveTo(24, -78); c.lineTo(46, -66); }); }
    if (look === 2) { line(c, '#5a7f86', 5, () => { c.moveTo(-30, 0); c.lineTo(34, 0); c.moveTo(34, 0); c.bezierCurveTo(48, -50, 36, -92, 0, -90); }); line(c, '#5a7f86', 2.5, () => { c.moveTo(0, -90); c.lineTo(0, -78); }); oval(c, '#d3904f', 0, -42, 31, 37); oval(c, '#9a5c2c', 0, -38, 24, 28); for (let i = -2; i <= 2; i++) line(c, 'rgba(255,230,180,.55)', 1.6, () => c.ellipse(0, -42, Math.abs(i) * 12 + 5, 36, 0, i < 0 ? 1.57 : -1.57, i < 0 ? 4.71 : 1.57)); oval(c, '#fff3e2', 0, -20, 23, 11); oval(c, '#ffc928', 3, -31, 11, 9, .3); }
  },
  pond(c, look) {
    shade(c, 0, 8, 86, 29); const r = seq(12), rim = (a: number, b: number) => { for (let i = 0; i < 22; i++) { const t = i * 6.283 / 22, x = Math.cos(t) * 78, y = Math.sin(t) * 25; oval(c, `rgb(${a + r() * b},${a + r() * b - 4},${a + r() * b - 16})`, x, y, 11 + r() * 3, 7 + r() * 2); } };
    if (look < 0) { oval(c, '#6e6a48', 0, 0, 78, 25); oval(c, '#57553a', 0, 2, 62, 17); rim(130, 24); line(c, '#45432e', 1.6, () => { c.moveTo(-40, 0); c.lineTo(-20, 5); c.lineTo(-4, -3); c.lineTo(20, 6); c.lineTo(42, 0); c.moveTo(-20, 5); c.lineTo(-24, 13); }); tuft(c, -62, 14, 30, '#6f9338'); tuft(c, 58, 18, 34, '#5a7f33'); return; }
    oval(c, '#2b8fae', 0, 0, 78, 25); oval(c, '#45b3cc', 0, 2, 68, 20); oval(c, '#7ad3e0', -10, 5, 46, 11); rim(180, 40); line(c, 'rgba(255,255,255,.7)', 2, () => { c.moveTo(-38, 5); c.lineTo(-18, 5); c.moveTo(12, 11); c.lineTo(34, 11); });
    if (look === 0) for (const [x, y, s] of [[-34, -3, 1], [22, -7, .8], [38, 6, .9], [-6, 12, .9]]) { fill(c, '#3f9654', () => { c.moveTo(x, y); c.ellipse(x, y, 17 * s, 7 * s, 0, .3, 5.9); }); if (s !== .8) { for (const u of [-6, 6, -3, 3, 0]) oval(c, u ? '#ff9dc4' : '#ffd0e2', x + u * s, y - 7 * s, 3.4 * s, 7 * s, u * .09); oval(c, '#ffd23f', x, y - 5 * s, 2.4); } }
    if (look === 1) { oval(c, '#c9c2b2', 0, 2, 21, 7); box(c, '#d8d2c4', -6, -34, 12, 36, 2); oval(c, '#c9c2b2', 0, -34, 27, 7); oval(c, '#7ad3e0', 0, -35, 22, 4.500); box(c, '#d8d2c4', -3.5, -54, 7, 20, 2); line(c, 'rgba(225,250,255,.9)', 2.8, () => { for (const k of [-1, 1]) for (const w of [11, 20]) { c.moveTo(0, -56); c.quadraticCurveTo(k * w * .7, -80 + w * .5, k * w, -36); } for (const k of [-1, 1]) { c.moveTo(k * 25, -33); c.quadraticCurveTo(k * 34, -26, k * 35, 4); } }); }
    if (look === 2) { c.save(); c.translate(-2, 2); fill(c, '#ffc62e', () => { c.moveTo(-32, -20); c.quadraticCurveTo(-20, -8, -6, -16); c.quadraticCurveTo(18, -20, 26, -10); c.quadraticCurveTo(28, 6, 2, 7); c.quadraticCurveTo(-28, 7, -32, -20); }); oval(c, '#ffc62e', 13, -31, 16); fill(c, '#f0a013', () => { c.moveTo(-18, -7); c.quadraticCurveTo(-4, -15, 8, -6); c.quadraticCurveTo(-4, 5, -18, -7); }); fill(c, '#ef5a36', () => { c.moveTo(26, -34); c.quadraticCurveTo(38, -33, 37, -28); c.quadraticCurveTo(32, -23, 25, -26); }); oval(c, '#17333a', 18, -35, 3); oval(c, '#fff', 19, -36, 1.1); c.restore(); line(c, 'rgba(255,255,255,.8)', 2, () => c.ellipse(0, 8, 35, 7, 0, .2, 2.9)); }
  },
  lamp(c, look) {
    shade(c, 0, 1, look === 2 ? 34 : 15, 5);
    if (look < 0) { c.save(); c.rotate(.13); box(c, '#75685a', -3, -84, 6, 84, 2); poly(c, '#5f5448', [-11, -84, 11, -84, 8, -106, -8, -106]); line(c, '#3f382f', 1.5, () => { c.moveTo(-5, -102); c.lineTo(3, -94); c.lineTo(-2, -88); }); c.restore(); tuft(c, -4, 4, 20, '#5a7f33'); return; }
    const glow = (x: number, y: number, r: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,240,170,.85)'); g.addColorStop(1, 'rgba(255,225,130,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    if (look === 0) { glow(0, -94, 30); box(c, '#24474d', -3.5, -82, 7, 82, 2); box(c, '#24474d', -9, -6, 18, 7, 3); poly(c, '#fff0b0', [-8, -82, 8, -82, 11, -104, -11, -104]); line(c, '#24474d', 2.5, () => { c.moveTo(-8, -82); c.lineTo(-11, -104); c.moveTo(8, -82); c.lineTo(11, -104); c.moveTo(0, -82); c.lineTo(0, -104); }); poly(c, '#24474d', [-15, -103, 0, -117, 15, -103]); box(c, '#24474d', -11, -84, 22, 5, 2); }
    if (look === 1) { box(c, '#b9743c', -3, -112, 6, 112, 2); line(c, '#b9743c', 4, () => { c.moveTo(-26, -104); c.quadraticCurveTo(0, -120, 26, -104); }); for (const [x, y, col] of [[-26, -84, '#ffb59c'], [26, -84, '#bfe6df'], [12, -60, '#ffe08a']] as const) { line(c, '#7a4a22', 1.4, () => { c.moveTo(x, -106); c.lineTo(x, y); }); glow(x, y, 25); oval(c, col, x, y, 13); oval(c, 'rgba(255,255,255,.6)', x - 3, y - 3, 6); line(c, 'rgba(120,70,40,.25)', 1, () => { for (const k of [-6, 0, 6]) { c.moveTo(x - 11.500, y + k); c.quadraticCurveTo(x, y + k + 3, x + 11.5, y + k); } }); } }
    if (look === 2) for (const [x, h, r, col] of [[-19, 26, 14, '#ff8fb0'], [17, 34, 17, '#ffb45c'], [0, 54, 22, '#7fd6e0'], [-2, 13, 9, '#ffe08a']] as const) { glow(x, -h, r * 1.7); box(c, '#fff3e2', x - r * .2, -h, r * .4, h, 3); fill(c, col, () => { c.moveTo(x - r, -h); c.quadraticCurveTo(x - r, -h - r * 1.2, x, -h - r * 1.2); c.quadraticCurveTo(x + r, -h - r * 1.2, x + r, -h); c.quadraticCurveTo(x, -h + r * .3, x - r, -h); }); for (const [u, v] of [[-.4, .45], [.3, .75], [.5, .25]]) oval(c, '#fff', x + u * r, -h - v * r, r * .13); }
  },
  glass(c, look) {
    shade(c, 0, 2, 76, 9); const bad = look < 0, bar = bad ? '#8d8a78' : ['#fffaf0', '#5fae98', '#b9743c'][look], pane = bad ? 'rgba(120,140,120,.5)' : 'rgba(196,238,240,.78)';
    box(c, pane, -62, -72, 124, 66); poly(c, pane, [-62, -72, -36, -112, 36, -112, 62, -72]);
    if (!bad) { for (const [x, h, col] of [[-48, 26, '#ff7fae'], [-32, 34, '#ffd23f'], [32, 32, '#f0443e'], [48, 25, '#9a7bff']] as const) { box(c, '#c65a35', x - 7, -20, 14, 14, 2); tuft(c, x, -19, h, '#46a04a', 5); for (const u of [-6, 0, 6]) oval(c, col, x + u, -18 - h * (u ? .75 : 1), 4); } line(c, 'rgba(255,255,255,.8)', 4, () => { c.moveTo(-55, -40); c.lineTo(-38, -62); c.moveTo(-27, -86); c.lineTo(-17, -101); }); }
    box(c, bad ? '#8a7f6c' : '#d98a68', -66, -9, 132, 10, 2);
    line(c, bar, 4, () => { c.rect(-62, -72, 124, 64); c.moveTo(-62, -72); c.lineTo(-36, -112); c.lineTo(36, -112); c.lineTo(62, -72); for (const x of [-38, 38]) { c.moveTo(x, -8); c.lineTo(x, -72); c.lineTo(x * .58, -112); } c.moveTo(0, -72); c.lineTo(0, -112); c.rect(-15, -56, 30, 48); c.moveTo(-62, -40); c.lineTo(-15, -40); c.moveTo(15, -40); c.lineTo(62, -40); });
    if (bad) { poly(c, '#46553c', [22, -90, 30, -104, 42, -86, 34, -76]); poly(c, '#46553c', [-56, -62, -44, -68, -40, -50, -50, -46]); line(c, '#5a7f33', 4, () => { c.moveTo(-60, 0); c.bezierCurveTo(-70, -40, -44, -60, -52, -94); c.moveTo(56, 0); c.quadraticCurveTo(70, -30, 52, -58); }); for (const [x, y] of [[-62, -30], [-52, -60], [-50, -88], [62, -28], [55, -54]]) oval(c, '#6f9338', x, y, 8, 5, .5); }
    else { line(c, bar, 3, () => { c.moveTo(-36, -112); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-30 + i * 12, -121, -24 + i * 12, -112); }); oval(c, '#e0a03a', 9, -30, 2.4); }
  },
  friend(c, look) {
    if (look < 0) { shade(c, 0, 1, 17, 4); fill(c, '#a39880', () => { c.moveTo(-15, -9); c.lineTo(15, -9); c.lineTo(10, 1); c.lineTo(-10, 1); }); oval(c, '#7c725e', 0, -9, 15, 4); return; }
    shade(c, 2, 2, 34, 6); const eye = (x: number, y: number, r = 2.6) => { oval(c, '#17333a', x, y, r); oval(c, '#fff', x + r * .3, y - r * .4, r * .35); };
    if (look === 0) { line(c, '#e58a3a', 8, () => { c.moveTo(20, -5); c.bezierCurveTo(44, -4, 40, -34, 31, -34); }); fill(c, '#f29a48', () => { c.moveTo(-20, 0); c.bezierCurveTo(-24, -38, 14, -44, 26, -8); c.quadraticCurveTo(27, 0, 20, 1); }); oval(c, '#fff3e2', -9, -9, 9, 10); poly(c, '#e58a3a', [-25, -42, -23, -60, -11, -50]); poly(c, '#e58a3a', [4, -42, 3, -60, -9, -50]); oval(c, '#f29a48', -10, -38, 17, 14.500); oval(c, '#fff3e2', -10, -32, 9, 6.5); eye(-17, -39); eye(-3, -39); oval(c, '#e2607a', -10, -34.5, 2, 1.5); line(c, '#d9772a', 2.4, () => { c.moveTo(-13, -51); c.lineTo(-13, -46); c.moveTo(-7, -51); c.lineTo(-7, -46); c.moveTo(12, -33); c.lineTo(8, -26); c.moveTo(20, -26); c.lineTo(15, -20); }); oval(c, '#f29a48', -14, -1, 7, 4); oval(c, '#f29a48', 1, -1, 7, 4); }
    if (look === 1) { fill(c, '#6b4a38', () => { for (let i = 0; i <= 17; i++) { const a = 3.05 + i * .2; c.lineTo(6 + Math.cos(a) * (i % 2 ? 26 : 33), -8 + Math.sin(a) * (i % 2 ? 26 : 33)); } c.lineTo(30, 1); c.lineTo(-18, 1); }); for (let i = 0; i < 9; i++) line(c, '#96705a', 2, () => { const a = 3.5 + i * .3; c.moveTo(6 + Math.cos(a) * 13, -8 + Math.sin(a) * 13); c.lineTo(6 + Math.cos(a) * 22, -8 + Math.sin(a) * 22); }); fill(c, '#f4cfa0', () => { c.moveTo(-8, -24); c.quadraticCurveTo(-28, -18, -37, -6); c.quadraticCurveTo(-24, 4, -4, 1); c.quadraticCurveTo(4, -10, -8, -24); }); oval(c, '#17333a', -37, -7, 3.6); eye(-20, -12); oval(c, '#e8b483', -7, -20, 5.5); oval(c, '#ff9d8a', -14, -5, 3.5, 2.4); oval(c, '#e8b483', -8, 1, 6, 3); oval(c, '#e8b483', 16, 1, 6, 3); }
    if (look === 2) { oval(c, '#8fbf6a', -17, -2, 8, 6); oval(c, '#8fbf6a', 19, -2, 8, 6); fill(c, '#a5d47c', () => { c.moveTo(-16, -10); c.quadraticCurveTo(-22, -34, -34, -31); c.quadraticCurveTo(-44, -24, -34, -17); c.quadraticCurveTo(-28, -8, -14, -3); }); fill(c, '#a8703a', () => { c.moveTo(-26, -7); c.bezierCurveTo(-22, -44, 28, -44, 31, -7); c.quadraticCurveTo(2, 0, -26, -7); }); for (const [x, y, r] of [[2, -23, 9], [-13, -17, 6.5], [18, -17, 6.5]]) { oval(c, '#7d4f24', x, y, r + 1.4, r); oval(c, '#d3a05c', x, y - .6, r - .8, r - 1.6); } eye(-35, -26); flower(c, 4, -38, 6, '#ff7fae'); }
  },
};
// The parts of the picture that never change. Design units; X is the middle of the frame, the sides may run on.
export function drawBackdrop(c: Ctx, left: number, top: number, right: number, bottom: number) {
  const g = c.createLinearGradient(0, top, 0, 190); g.addColorStop(0, '#8fd6d8'); g.addColorStop(.65, '#d2f0e2'); g.addColorStop(1, '#fff1d2'); c.fillStyle = g; c.fillRect(left, top, right - left, bottom - top);
  oval(c, 'rgba(255,248,214,.55)', 318, 62, 44); oval(c, '#fff6cf', 318, 62, 29);
  for (const [x, y, s] of [[70, 62, 1], [218, 34, .7], [-120, 90, 1.2], [500, 100, 1.1], [-330, 50, 1], [720, 60, 1.2]]) for (const [u, v, r] of [[-22, 0, 14], [0, -8, 20], [22, 0, 15], [0, 4, 18]]) oval(c, 'rgba(255,255,255,.85)', x + u * s, y + v * s, r * s, r * s * .72);
  const hill = (col: string, y: number, h: number, len: number, ph: number) => fill(c, col, () => { c.moveTo(left, 260); for (let x = left; x <= right + 10; x += 10) c.lineTo(x, y - Math.sin(x / len + ph) * h - Math.sin(x / len * 2.3) * h * .3); c.lineTo(right + 10, 260); }); hill('#a9d9b4', 150, 22, 90, 1); hill('#7fc392', 176, 15, 66, 3);
  for (let x = Math.floor(left / 46) * 46, i = 0; x < right; x += 46, i++) { const s = 15 + ((i * 53) % 17 + 17) % 17; oval(c, i % 2 ? '#559f6b' : '#64ad73', x + 11, 192 - s * .3, s * 1.2, s); }
  const l = c.createLinearGradient(0, 205, 0, bottom); l.addColorStop(0, '#8ccf66'); l.addColorStop(1, '#58ad50'); c.fillStyle = l; c.fillRect(left, 205, right - left, bottom - 205);
  for (let y = 226, k = 0; y < bottom; y += 20 + k * 5, k++) if (k % 2) { c.fillStyle = 'rgba(255,255,190,.12)'; c.fillRect(left, y, right - left, 20 + k * 5); }
  const r = seq(21); for (let i = 0; i < (right - left) / 4; i++) { const x = left + r() * (right - left), y = 225 + r() * (bottom - 235); line(c, 'rgba(38,112,58,.4)', 1.6, () => { c.moveTo(x - 3, y - 5); c.lineTo(x, y); c.lineTo(x + 3, y - 6); }); }
}

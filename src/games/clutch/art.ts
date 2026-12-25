// Clutch's dinosaurs and things, painted as smooth toy shapes. Everyone faces right with their feet at y = 0.
import type { Kind } from './data.ts';
type C = CanvasRenderingContext2D;
/** coat: main, shade, belly, accent */
interface Rig { box: [number, number, number, number]; body: string; belly: string; back(c: C, k: string[]): void; front(c: C, k: string[]): void; eye: [number, number, number]; legs: { x: number; y: number; far: boolean; w: number; two?: boolean }[]; fly?: boolean }
const fill = (c: C, col: string, d: string) => { c.fillStyle = col; c.fill(new Path2D(d)); };
const line = (c: C, col: string, w: number, d: string) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); };
const dot = (c: C, col: string, x: number, y: number, r: number, q = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, 7); c.fill(); };
const quad = (f: number, b: number, y: number, w: number) => [{ x: f + 9, y, far: true, w }, { x: b + 9, y, far: true, w }, { x: f, y, far: false, w }, { x: b, y, far: false, w }];

export const RIGS: Record<Kind, Rig> = {
  raptor: { box: [-84, -112, 80, 6], eye: [44, -88, 7.5], legs: [{ x: 3, y: -38, far: true, w: 1, two: true }, { x: -9, y: -38, far: false, w: 1, two: true }],
    body: 'M-82-66C-60-56-42-66-22-68C-2-70 6-76 14-88C20-102 40-108 56-100C64-94 76-90 78-80C78-70 62-68 48-68C40-66 38-54 32-42C24-26-4-22-18-30C-36-38-56-48-82-66Z',
    belly: 'M78-76C60-66 44-70 38-64C36-48 28-36 14-30C4-26-8-26-16-32C2-34 16-42 22-58C26-72 40-76 78-76Z',
    back: (c, k) => { line(c, k[1], 7, 'M-58-68-50-50M-42-76-36-54M-26-82-20-58M-8-84-4-62M8-90 12-70'); },
    front: (c, k) => { fill(c, k[3], 'M20-92C8-100 4-110 8-116C16-114 20-110 24-106C24-114 28-120 34-122C38-114 38-110 36-104Z'); line(c, k[1], 3, 'M76-78C66-74 58-75 52-78'); line(c, k[1], 7, 'M28-50C34-46 38-44 42-48'); dot(c, k[1], 70, -88, 2); } },
  para: { box: [-92, -124, 78, 6], eye: [42, -86, 7], legs: [{ x: 4, y: -40, far: true, w: 1.2, two: true }, { x: -12, y: -40, far: false, w: 1.2, two: true }],
    body: 'M-90-44C-70-46-54-62-34-70C-10-78 6-72 16-80C22-90 26-100 42-100C54-100 58-90 68-86C78-82 76-72 66-72C56-70 48-70 42-66C36-54 32-40 24-32C6-20-24-22-38-32C-54-40-70-42-90-44Z',
    belly: 'M74-76C58-72 46-72 38-66C34-52 26-36 14-29C-4-22-22-24-36-31C-12-32 10-38 20-54C28-68 36-78 74-76Z',
    back: (c, k) => { for (const [x, y] of [[-58, -58], [-40, -68], [-24, -60], [-14, -73], [2, -64], [14, -76]]) dot(c, k[1], x, y, 6.5, 5); },
    front: (c, k) => { fill(c, k[3], 'M48-98C36-112 14-128-8-126C-16-124-14-116-6-114C10-112 18-98 30-92Z'); line(c, k[1], 3, 'M72-76C64-74 58-76 54-79'); line(c, k[0], 9, 'M26-48C32-40 34-34 32-28'); dot(c, k[1], 66, -82, 2); } },
  trike: { box: [-84, -100, 100, 6], eye: [56, -58, 6.5], legs: quad(18, -36, -26, 17),
    body: 'M-82-22C-72-40-62-62-34-70C-8-76 18-72 34-64C54-76 74-62 84-46C94-40 94-28 84-28C74-22 60-22 48-26C36-16 10-12-14-14C-40-14-56-22-82-22Z',
    belly: 'M90-34C74-28 58-34 46-32C28-22-22-24-60-24C-40-10 30-6 48-24C64-18 88-22 90-34Z',
    back: (c, k) => { line(c, k[1], 9, 'M-50-70-44-46M-32-76-27-50M-13-78-9-52M6-76 8-54'); },
    front: (c, k) => { fill(c, k[1], 'M40-28C22-40 14-66 28-92C34-96 38-90 42-90C48-98 54-92 56-86C62-84 60-70 54-62Z'); fill(c, k[3], 'M42-36C30-46 24-66 32-82C42-84 50-78 50-70Z'); fill(c, '#fff8e6', 'M56-68C58-82 70-92 82-94C80-82 72-72 66-62ZM80-48C82-56 90-60 96-62C96-52 92-46 88-42Z'); line(c, k[1], 3, 'M88-32C82-30 76-31 72-34'); } },
  ptero: { box: [-66, -92, 92, -14], eye: [36, -72, 6.5], legs: [], fly: true,
    body: 'M-58-46C-40-50-24-60-4-62C8-64 12-78 26-84C42-90 52-76 66-72L88-66L64-60C50-56 40-58 32-54C22-40 4-32-14-34C-32-36-42-42-58-46Z',
    belly: 'M88-66 64-60C50-56 40-58 32-54C22-40 4-32-14-34C-24-35-32-38-40-41C-14-40 10-44 20-60C36-70 60-64 88-66Z',
    back: (c, k) => { line(c, k[1], 6, 'M-34-60-30-42M-18-64-14-46'); }, front: (c, k) => { fill(c, k[3], 'M34-84C20-92 0-94-14-86C0-82 10-76 22-72Z'); line(c, k[1], 2.5, 'M86-66C72-66 62-65 52-66'); } },
  ankylo: { box: [-104, -72, 86, 6], eye: [60, -40, 6], legs: quad(24, -34, -20, 17),
    body: 'M-90-34C-74-32-62-40-48-50C-24-66 24-64 42-50C54-58 74-52 80-38C86-28 78-20 66-20C56-18 50-20 44-20C26-8-32-8-50-20C-64-26-78-26-90-28Z',
    belly: 'M84-30C70-28 56-32 46-28C20-20-24-20-54-24C-36-4 30-4 46-20C62-14 82-18 84-30Z',
    back: (c, k) => { fill(c, k[1], 'M-52-28C-50-76 40-78 44-32C20-40-26-40-52-28Z'); },
    front: (c, k) => { for (const [x, y] of [[-38, -48], [-20, -57], [0, -60], [20, -57], [36, -47]]) { fill(c, k[3], `M${x - 8} ${y + 5}Q${x} ${y - 17} ${x + 8} ${y + 5}Z`); } for (const [x, y] of [[-28, -39], [-8, -44], [12, -44], [31, -38]]) dot(c, k[3], x, y, 5, 4); dot(c, k[1], -92, -32, 12, 13); dot(c, k[3], -95, -36, 5, 5); fill(c, k[3], 'M50-50Q46-62 40-62Q42-52 46-46Z'); line(c, k[1], 3, 'M82-28C76-26 70-27 66-30'); } },
  brachio: { box: [-98, -164, 90, 6], eye: [58, -146, 6.5], legs: quad(20, -30, -32, 19),
    body: 'M-96-24C-78-40-64-62-40-68C-18-74 4-74 16-84C28-98 26-122 34-142C40-162 62-164 72-152C84-148 88-138 78-134C68-130 58-134 54-126C48-106 54-76 42-50C32-26 6-20-16-22C-44-22-66-38-96-24Z',
    belly: 'M84-138C70-134 58-138 52-130C46-108 52-76 42-50C32-26 6-20-16-22C-32-22-46-28-60-30C-24-30 18-34 28-62C38-92 34-122 46-138C56-146 70-142 84-138Z',
    back: (c, k) => { for (const [x, y, r] of [[-56, -52, 7], [-36, -62, 8], [-16, -66, 7], [-26, -48, 5], [4, -70, 8], [18, -82, 6], [26, -98, 6], [30, -114, 5]]) dot(c, k[1], x, y, r); },
    front: (c, k) => { fill(c, k[3], 'M42-154Q42-168 52-168Q62-168 62-156Q52-160 42-154Z'); line(c, k[1], 3, 'M82-138C76-136 70-138 66-141'); dot(c, k[1], 76, -147, 2); } },
  stego: { box: [-98, -112, 88, 6], eye: [64, -38, 6], legs: quad(26, -30, -24, 17),
    body: 'M-94-34C-72-36-62-52-44-64C-22-78 8-74 28-58C40-50 52-52 64-50C78-48 86-38 82-30C76-22 60-24 50-24C38-14-20-10-42-20C-58-28-76-30-94-34Z',
    belly: 'M84-32C68-28 52-34 44-32C16-22-26-22-54-26C-32-6 34-8 50-24C62-20 82-22 84-32Z',
    back: (c, k) => { line(c, k[1], 6, 'M-50-60-44-44M-32-70-26-50M-12-74-8-54M8-70 12-52M26-60 28-46'); },
    front: (c, k) => { for (const [x, y, s, a] of [[-60, -50, .6, -.5], [-42, -64, .85, -.3], [-19, -73, 1.1, -.1], [7, -70, 1, .15], [28, -58, .7, .35]]) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); fill(c, k[3], 'M-13 6C-20-14-8-28 0-36C8-28 20-14 13 6Z'); line(c, k[1], 3, 'M0 0V-20'); c.restore(); } fill(c, '#fff8e6', 'M-92-36-102-54-84-39ZM-84-38-88-58-74-41Z'); line(c, k[1], 3, 'M80-31C74-29 70-30 66-32'); } },
  dimetro: { box: [-96, -116, 88, 6], eye: [58, -44, 6.5], legs: quad(26, -34, -22, 15),
    body: 'M-94-22C-74-30-60-42-42-46C-14-52 16-52 32-52C44-64 66-60 76-48C88-44 90-32 80-28C66-24 52-26 42-22C20-12-26-12-44-20C-62-24-76-22-94-22Z',
    belly: 'M86-36C70-32 54-34 44-30C20-20-24-20-52-21C-30-8 24-8 42-22C60-24 84-22 86-36Z',
    back: (c, k) => { line(c, k[1], 6, 'M-54-44-48-28M-36-50-31-32M-17-52-13-34M3-52 6-35M22-52 24-36'); },
    front: (c, k) => { fill(c, k[3], 'M-46-42C-50-78-30-112-4-114C24-112 40-82 34-48C10-54-20-54-46-42Z'); line(c, k[1], 3.5, 'M-34-48C-38-66-34-80-28-92M-16-52C-20-74-16-92-12-106M2-53C4-74 4-92 2-106M20-52C24-70 24-82 20-94'); line(c, k[1], 3, 'M84-34C74-30 66-33 58-32'); fill(c, '#fff', 'M72-33 75-26 78-34Z'); } },
  rex: { box: [-104, -136, 98, 6], eye: [44, -108, 7.5], legs: [{ x: 6, y: -46, far: true, w: 1.7, two: true }, { x: -14, y: -46, far: false, w: 1.7, two: true }],
    body: 'M-102-56C-76-58-58-74-36-82C-14-90 0-92 8-104C14-128 40-134 62-124C84-122 98-110 96-94C94-80 74-80 56-80C46-76 46-60 38-46C26-28-10-22-28-34C-48-46-72-50-102-56Z',
    belly: 'M96-90C78-82 56-86 46-78C44-60 38-46 26-36C8-24-14-24-28-34C-4-34 18-44 26-64C32-84 48-94 96-90Z',
    back: (c, k) => { line(c, k[1], 9, 'M-72-68-64-48M-50-82-42-56M-28-92-20-64M-4-100 2-72M12-116 18-92'); },
    front: (c, k) => { fill(c, k[3], 'M30-126Q36-138 46-132Q54-142 62-126Q46-134 30-126Z'); line(c, k[1], 3.5, 'M94-94C80-86 68-88 56-92'); fill(c, '#fff', 'M84-91 81-81 77-89ZM73-88 69-79 65-89Z'); line(c, k[1], 7, 'M34-62C42-60 46-56 44-50'); dot(c, k[1], 88, -106, 2.4); } },
};

export function drawBody(c: C, kind: Kind, k: string[], asleep = false) {
  const r = RIGS[kind], shape = new Path2D(r.body); c.lineCap = c.lineJoin = 'round';
  if (kind === 'dimetro' || kind === 'stego') r.front(c, k);
  c.fillStyle = k[0]; c.fill(shape); c.save(); c.clip(shape); r.back(c, k); fill(c, k[2], r.belly);
  c.globalAlpha = .3; line(c, '#fff', 6, r.body); c.globalAlpha = 1; c.restore();
  if (kind !== 'dimetro' && kind !== 'stego') r.front(c, k); else { c.save(); c.beginPath(); c.rect(50, -60, 60, 60); c.clip(); r.front(c, k); c.restore(); }
  const [x, y, s] = r.eye; if (asleep) { line(c, '#2a1c26', 3, `M${x - s} ${y}Q${x} ${y + s} ${x + s} ${y}`); return; }
  dot(c, '#fff', x, y, s); dot(c, '#2a1c26', x + s * .22, y + s * .08, s * .62); dot(c, '#fff', x + s * .42, y - s * .22, s * .24);
}
/** A leg hanging from its hip at 0,0. Two-legged ones get a proper drumstick. */
export function drawLeg(c: C, leg: { y: number; far: boolean; w: number; two?: boolean }, k: string[]) {
  const col = leg.far ? k[1] : k[0], h = -leg.y; c.lineCap = c.lineJoin = 'round';
  if (leg.two) { const w = leg.w; fill(c, col, `M${-13 * w}-8C${-17 * w} 6 ${-9 * w} ${h * .45} ${-4 * w} ${h * .55}L${10 * w} ${h * .4}C${16 * w} 4 ${12 * w}-14 0-15Z`); line(c, col, 7 * w, `M${-1 * w} ${h * .45}L${-5 * w} ${h * .72}L0 ${h - 3.5 * w}L${10 * w} ${h - 3.5 * w}`); }
  else { c.fillStyle = col; c.beginPath(); c.roundRect(-leg.w / 2, -12, leg.w, h + 12, [leg.w / 2, leg.w / 2, 6, 6]); c.fill(); if (!leg.far) for (let i = 0; i < 3; i++) dot(c, k[2], -leg.w / 2 + 4 + i * (leg.w - 7) / 2, h - 3, 2.4, 3); }
}
export function drawWing(c: C, k: string[], far: boolean) { fill(c, far ? k[1] : k[3], 'M16 0C14-24 2-52-20-66C-22-48-34-46-46-44C-38-34-42-26-50-18C-34-16-24-8-16 0Z'); line(c, far ? k[1] : k[1], 5, 'M10-2C8-26 0-48-20-64'); }

/** One picture of the whole animal, for cards and portraits. */
export function drawDino(c: C, kind: Kind, k: string[]) {
  const r = RIGS[kind], legs = (far: boolean) => r.legs.filter(l => l.far === far).forEach(l => { c.save(); c.translate(l.x, l.y); drawLeg(c, l, k); c.restore(); });
  const wing = (far: boolean) => { if (!r.fly) return; c.save(); c.translate(far ? 8 : -2, -50); drawWing(c, k, far); c.restore(); }; wing(true); legs(true); drawBody(c, kind, k); legs(false); wing(false);
}

export function drawMeat(c: C) { c.lineCap = 'round'; line(c, '#fff6e2', 6, 'M8 6 17 13'); dot(c, '#fff6e2', 17, 10, 3.6); dot(c, '#fff6e2', 14.500, 15, 3.6); c.save(); c.rotate(.6); dot(c, '#7d2a2c', -4, 1.5, 14, 10.5); dot(c, '#d95745', -4, 0, 14, 10); dot(c, '#ef8465', -7, -3, 8, 4.5); c.restore(); }
export function drawAmber(c: C) { fill(c, '#b45a0b', 'M0-13 11-5 8 11-7 12-12-2Z'); fill(c, '#ffad1f', 'M0-13 11-5 3 1-12-2Z'); fill(c, '#ffd868', 'M0-13 3 1-12-2Z'); fill(c, '#e98612', 'M3 1 11-5 8 11Z'); }
export function drawRock(c: C, left: number) {
  dot(c, 'rgba(20,14,40,.22)', 0, 2, 36, 10); fill(c, '#5c4a63', 'M-34 0C-40-20-24-40-4-42C20-44 38-26 34 0C20 8-20 8-34 0Z'); fill(c, '#7d6a80', 'M-30-6C-34-24-20-38-4-40C12-42 22-34 26-24C8-30-14-24-30-6Z');
  ([[-14, -26, 1], [12, -28, 1.25], [0, -10, .95], [22, -10, .8]] as const).slice(0, left).forEach(([x, y, s]) => { c.save(); c.translate(x, y); c.scale(s, s); drawAmber(c); c.restore(); });
}
export function drawPuff(c: C) { dot(c, 'rgba(20,14,40,.2)', 0, 1, 12, 4); c.fillStyle = '#ead2b8'; c.fillRect(-3, -7, 6, 8); const g = c.createRadialGradient(-4, -17, 2, 0, -13, 13); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#fff0f2'); g.addColorStop(1, '#eaa9bd'); c.fillStyle = g; c.beginPath(); c.arc(0, -13, 12, 0, 7); c.fill(); dot(c, '#e58ea9', 4, -9, 1.8); dot(c, '#e58ea9', -5, -7, 1.4); }
export function drawEgg(c: C, k: string[], cracks = 0) {
  const egg = 'M0-46C18-46 27-20 25-8C23 6 11 8 0 8C-11 8-23 6-25-8C-27-20-18-46 0-46Z'; fill(c, k[2], egg); c.save(); c.clip(new Path2D(egg));
  for (const [x, y, r] of [[-14, -26, 7], [8, -34, 5], [14, -12, 8], [-8, -4, 6], [-1, -19, 4]]) dot(c, k[0], x, y, r); c.globalAlpha = .18; dot(c, k[1], 12, 6, 28, 12); c.globalAlpha = .75; dot(c, '#fff', -10, -34, 4, 7); c.restore();
  c.lineJoin = 'round'; if (cracks > 0) line(c, '#4b2f3a', 2.6, 'M-24-14-14-20-8-12 0-20'); if (cracks > 1) line(c, '#4b2f3a', 2.6, 'M0-20 7-11 14-19 25-13M-8-12-6-3');
}
export function drawShell(c: C) { fill(c, '#fff3dc', 'M-10 0C-12-10-6-14-2-8L2-13 6-7 11-9C12 0 6 6 0 6S-9 4-10 0Z'); }
export function drawNest(c: C) {
  dot(c, 'rgba(60,30,10,.25)', 0, 10, 118, 50); dot(c, '#8a5a2b', 0, 0, 112, 48); c.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = i * 2.399, r = .8 + (i % 5) * .05, x = Math.cos(a) * 108 * r, y = Math.sin(a) * 46 * r; line(c, ['#c48a45', '#e0ad62', '#a06b33', '#f0c77e'][i % 4], 5, `M${x - Math.sin(a) * 26} ${y + Math.cos(a) * 11}Q${x * 1.06} ${y * 1.08} ${x + Math.sin(a + .4) * 24} ${y - Math.cos(a + .4) * 10}`); }
  dot(c, '#6f4522', 0, 2, 78, 29); dot(c, '#84552b', 0, 6, 72, 23);
}
/** What each pad is for. */
export function drawPadIcon(c: C, p: string) {
  c.lineCap = c.lineJoin = 'round'; const k = '#4a2a18';
  if (p === 'bite') { fill(c, '#fff', 'M-13-12H13C14 0 6 14 0 15C-6 14-14 0-13-12Z'); line(c, k, 3, 'M-13-12H13C14 0 6 14 0 15C-6 14-14 0-13-12Z'); }
  if (p === 'hide') { fill(c, '#ef5570', 'M0 15C-24-2-15-16-7-15C-3-15 0-11 0-9C0-11 3-15 7-15C15-16 24-2 0 15Z'); line(c, k, 3, 'M0 15C-24-2-15-16-7-15C-3-15 0-11 0-9C0-11 3-15 7-15C15-16 24-2 0 15Z'); }
  if (p === 'back') { for (const y of [9, -1, -11]) { c.save(); c.translate(-2, y); c.scale(.62, .62); drawMeat(c); c.restore(); } }
  if (p === 'legs') { line(c, k, 11, 'M-7-14-9-1-3 9H9'); line(c, '#6fd0bf', 6, 'M-7-14-9-1-3 9H9'); line(c, k, 3, 'M4-10H15M8-2H17'); }
  if (p === 'egg') { c.save(); c.translate(0, 13); c.scale(.62, .62); drawEgg(c, ['#ffad1f', '#b45a0b', '#fff3dc']); c.restore(); }
}

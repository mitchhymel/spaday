// The lands of Clutch: the ground you run on, and what grows along the edges.
import { ZONES } from './data.ts';
import { GATE, HOME, ZH, dice, half, top } from './logic.ts';
type C = CanvasRenderingContext2D;
export const WIDE = 2000;
/** ground, lighter patch, deep outside, outside leaves, rim, detail */
export const LOOKS = [
  { ground: '#a9cf63', patch: '#c0de7c', out: '#1f6a55', leaf: '#2c8264', rim: '#6da24b', bits: ['#fff6d0', '#ff8b7b', '#ffd84d'] },
  { ground: '#f3bd78', patch: '#fbd397', out: '#a14a35', leaf: '#b85c3e', rim: '#d98a4d', bits: ['#c97b45', '#fff0cf', '#8fae5b'] },
  { ground: '#7fdcd2', patch: '#a6ebdf', out: '#11668a', leaf: '#1b7ea0', rim: '#f2dfa8', bits: ['#ffffff', '#ff9fbc', '#4cb97c'] },
  { ground: '#dfeaf9', patch: '#f6faff', out: '#3a5590', leaf: '#4a69a6', rim: '#aac4e8', bits: ['#b5cdee', '#ffffff', '#92b4df'] },
  { ground: '#7b5468', patch: '#8f6577', out: '#3b1a30', leaf: '#54233a', rim: '#ff8a3c', bits: ['#ffb347', '#5d3b4e', '#ff6b3d'] },
  { ground: '#7a72c9', patch: '#9088dc', out: '#251f5e', leaf: '#332b7a', rim: '#5a4fb0', bits: ['#ffe98a', '#8ff0e0', '#ffb5e8'] },
];
const HOMELY = { ground: '#d4dc7a', patch: '#e8e99b', out: '#1f6a55', leaf: '#2c8264', rim: '#8fb350', bits: ['#ffffff', '#ff9d7a', '#ffe06a'] };
export const look = (z: number) => z < 0 ? HOMELY : LOOKS[z];
/** How far past home and past the last land there is something to see. */
export const LOW = 760, HIGH = 220;
/** The strip of world a land covers. Home is -1. */
export const strip = (z: number) => z < 0 ? { y: -HOME, h: HOME + LOW } : z === ZONES.length - 1 ? { y: top(z) - HIGH, h: ZH + HIGH } : { y: top(z), h: ZH };

const blob = (c: C, x: number, y: number, r: number, q: number, rnd: () => number) => { c.beginPath(); const n = 9, p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = .78 + rnd() * .4; return [x + Math.cos(a) * r * k, y + Math.sin(a) * q * k]; }); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (i) c.quadraticCurveTo(a[0], a[1], mx, my); else c.moveTo(mx, my); } c.quadraticCurveTo(p[0][0], p[0][1], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); c.fill(); };

/** Paints one land's ground, in world units with 0 across the middle. */
export function paintGround(c: C, z: number) {
  const { y, h } = strip(z), k = look(z), r = dice(31 + z * 7); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = k.out; c.fillRect(-WIDE / 2, y, WIDE, h);
  c.fillStyle = k.leaf; for (let i = 0; i < h / 9; i++) blob(c, (r() - .5) * WIDE, y + r() * h, 30 + r() * 46, 20 + r() * 30, r);
  const edge = (add: number) => { c.beginPath(); const y0 = z === ZONES.length - 1 ? top(z) + 8 : y - 4, y1 = z < 0 ? 329 : y + h + 4; for (let v = y0; v <= y1; v += 7) { const w = half(v) + add; if (v === y0) c.moveTo(-w, v); else c.lineTo(-w, v); } for (let v = y1; v >= y0; v -= 7) c.lineTo(half(v) + add, v); c.closePath(); };
  edge(20); c.fillStyle = k.rim; c.fill(); edge(8); c.fillStyle = k.ground; c.fill(); c.save(); c.clip();
  c.fillStyle = k.patch; for (let i = 0; i < 22; i++) blob(c, (r() - .5) * 940, y + r() * Math.min(h, 1200), 60 + r() * 90, 30 + r() * 46, r);
  for (let i = 0; i < 170; i++) {
    const x = (r() - .5) * 1000, v = y + 20 + r() * (Math.min(h, 1200) - 40), b = k.bits[Math.floor(r() * 3)], s = 1.6 + r() * 2.4; c.fillStyle = c.strokeStyle = b; c.lineWidth = 2.5;
    if (z === 2) { c.globalAlpha = .65; c.beginPath(); c.arc(x, v, 9 + s * 4, 3.5, 5.6); c.stroke(); }
    else if (z === 3) { c.beginPath(); c.moveTo(x - 9 - s * 3, v); c.quadraticCurveTo(x, v - 7, x + 9 + s * 3, v); c.stroke(); }
    else if (z === 4) { c.globalAlpha = .75; if (i % 5) { c.beginPath(); c.arc(x, v, s, 0, 7); c.fill(); } else { c.lineWidth = 4; c.strokeStyle = '#ff7a35'; c.beginPath(); c.moveTo(x, v); for (let n = 0, a = r() * 6; n < 4; n++) { a += r() - .5; c.lineTo(x + Math.cos(a) * 16 * (n + 1), v + Math.sin(a) * 11 * (n + 1)); } c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#ffe08a'; c.stroke(); } }
    else if (z === 5) { c.beginPath(); for (let n = 0; n < 8; n++) { const a = n * .7854, q = n % 2 ? s * .7 : s * 2.2; c.lineTo(x + Math.cos(a) * q, v + Math.sin(a) * q); } c.fill(); }
    else if (z === 1) { c.beginPath(); c.ellipse(x, v, s * 2.2, s * 1.3, 0, 0, 7); c.fill(); }
    else { for (let n = 0; n < 5; n++) { c.beginPath(); c.arc(x + Math.cos(n * 1.257) * s * 1.2, v + Math.sin(n * 1.257) * s * 1.2, s, 0, 7); c.fill(); } c.fillStyle = '#e8902e'; c.beginPath(); c.arc(x, v, s * .8, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  c.restore();
  if (z >= 0) for (const [col, wide] of [[look(z - 1).out, 0], [look(z - 1).ground, 1]] as const) {     // the land behind laps over this one, so there's no ruled line between them
    c.save(); if (wide) { edge(8); c.clip(); } c.fillStyle = col; c.beginPath(); c.moveTo(-WIDE / 2, y + h + 9); for (let x = -WIDE / 2; x <= WIDE / 2; x += 6) c.lineTo(x, y + h - 20 - 9 * Math.sin(x / 17) - 6 * Math.sin(x / 7.3)); c.lineTo(WIDE / 2, y + h + 9); c.fill(); c.restore();
  }
}

/** Things that stand along the edge of a land. Two kinds each, base at 0,0. */
export const PROP = { w: 170, h: 210 };
export function drawProp(c: C, z: number, n: number) {
  c.lineCap = c.lineJoin = 'round'; const f = (col: string, d: string) => { c.fillStyle = col; c.fill(new Path2D(d)); }, l = (col: string, w: number, d: string) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); };
  c.fillStyle = 'rgba(15,20,50,.22)'; c.beginPath(); c.ellipse(0, 0, 46, 13, 0, 0, 7); c.fill();
  if (z <= 0) {
    if (n) { const frond = (a: number, s: number, col: string) => { c.save(); c.rotate(a); c.scale(s, s); f(col, 'M0 0C-20-30-18-74 0-104C18-74 20-30 0 0Z'); l('#1f6a4c', 3, 'M0-6V-92M0-30-10-42M0-30 10-42M0-52-10-64M0-52 10-64'); c.restore(); }; frond(-1.05, .72, '#3b9a5b'); frond(1.05, .72, '#3b9a5b'); frond(-.58, .92, '#51b365'); frond(.58, .92, '#51b365'); frond(0, 1, '#74c96c'); }
    else { l('#8a5732', 17, 'M0 0C-7-40-3-80 7-112'); l('#ab7345', 5, 'M-9-24 8-28M-9-48 7-52M-6-72 10-76M-2-94 13-98'); for (const [a, col] of [[-2.15, '#2f8a52'], [2.15, '#2f8a52'], [-1.4, '#48a95c'], [1.4, '#48a95c'], [-.65, '#6cc265'], [.65, '#6cc265']] as const) { c.save(); c.translate(8, -114); c.rotate(a); f(col, 'M0 4C-16-14-22-52-8-82C10-62 16-26 0 4Z'); c.restore(); } c.fillStyle = '#ffb84d'; for (const x of [0, 13]) { c.beginPath(); c.arc(x + 2, -108, 7, 0, 7); c.fill(); } }
  } else if (z === 1) {
    if (n) { f('#c4603c', 'M-52 2C-56-44-40-78-18-92C6-106 26-92 34-62C48-52 56-24 50 2Z'); f('#e58a55', 'M-46-20C-46-60-32-80-14-88C4-98 18-88 24-66C4-72-26-58-46-20Z'); l('#9c452e', 4, 'M-40-18C-10-30 20-24 46-32M-34-46C-10-56 10-52 32-58'); }
    else { l('#3f8f63', 28, 'M0 0V-116'); l('#3f8f63', 18, 'M0-44H-34V-74M0-60H36V-96'); l('#67b57c', 6, 'M-5-8V-114M-37-52V-72M32-68V-92'); f('#ff6f7d', 'M-14-128Q0-150 14-128Q0-118-14-128Z'); }
  } else if (z === 2) {
    if (n) { for (const [x, h, col] of [[-26, 92, '#3b9b6b'], [-10, 124, '#56b877'], [8, 108, '#3b9b6b'], [24, 78, '#56b877']] as const) { l(col, 7, `M${x * .4} 0Q${x * .6} ${-h * .5} ${x} ${-h}`); l('#8a5230', 13, `M${x} ${-h}v-22`); } }
    else { f('#2f9a72', 'M-66-4C-60-34 50-38 66-6C40 14-40 14-66-4Z'); f('#4dbd86', 'M-60-8C-50-32 44-34 58-9C30 4-34 4-60-8Z'); for (const [a, col] of [[-1, '#ff86ae'], [1, '#ff86ae'], [-.5, '#ffa9c6'], [.5, '#ffa9c6'], [0, '#ffd0e0']] as const) { c.save(); c.translate(4, -18); c.rotate(a); f(col, 'M0 4C-15-14-12-38 0-52C12-38 15-14 0 4Z'); c.restore(); } }
  } else if (z === 3) {
    if (n) { f('#8fb4e6', 'M-50 2-38-44-18-30-4-96 18-36 34-58 50 2Z'); f('#d9ecff', 'M-38-44-18-30-24 2H-50ZM-4-96 18-36 6 2-10 2Z'); }
    else { l('#6b4a4a', 14, 'M0 0V-30'); for (const [y, w] of [[-18, 56], [-58, 44], [-98, 31]]) { f('#2f7480', `M${-w} ${y}Q0 ${y + 14} ${w} ${y}L0 ${y - 66}Z`); f('#ffffff', `M${-w * .62} ${y - 24}Q${-w * .2} ${y - 12} 0 ${y - 24}T${w * .62} ${y - 24}L0 ${y - 66}Z`); } }
  } else if (z === 4) {
    if (n) { f('#4a2439', 'M-56 2C-40-24-30-70-20-84H20C32-66 40-22 56 2Z'); f('#ff7a35', 'M-20-84Q0-94 20-84Q14-64 8-68T2-34T-8-64T-20-84Z'); f('#ffd45e', 'M-13-84Q0-89 13-84Q0-78-13-84Z'); }
    else { l('#2c1526', 15, 'M0 0C6-40-6-60 2-100'); l('#2c1526', 9, 'M1-52C-14-66-30-70-38-98M0-70C18-84 28-92 34-126'); for (const [x, y] of [[-38, -102], [34, -130], [2, -106], [-20, -76], [22, -92]]) { f('#ff8a3c', `M${x} ${y - 13}Q${x + 13} ${y + 3} ${x} ${y + 9}Q${x - 13} ${y + 3} ${x} ${y - 13}Z`); } }
  } else if (n) { f('#3fb8b5', 'M-34 2-44-52-26-78-10-50-8 2Z'); f('#8ff0e0', 'M-34 2-44-52-26-78-26 2Z'); f('#58d0c8', 'M-16 2-22-92 4-134 26-88 20 2Z'); f('#c4fff2', 'M-16 2-22-92 4-134 2 2Z'); f('#3fb8b5', 'M16 2 20-46 36-64 48-40 40 2Z'); }
  else { l('#4c3f9e', 13, 'M0 0C-8-34 8-60 0-88'); f('#ff9fdc', 'M-54-84C-46-138 46-138 54-84C24-70-24-70-54-84Z'); f('#ffc9ee', 'M-40-98C-30-128 10-132 24-124C0-120-26-112-40-98Z'); c.fillStyle = '#fff3b8'; for (const [x, y, s] of [[-24, -96, 6], [6, -104, 8], [32, -92, 5]]) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } }
}
export const TUFT = ['#7fb348', '#c98f4c', '#49b58f', '#b3cbe9', '#563548', '#5950ad'];
export function drawTuft(c: C, z: number) { c.lineCap = 'round'; c.strokeStyle = TUFT[Math.max(0, z)]; c.lineWidth = 4.5; for (const [x, h] of [[-11, 15], [-5, 23], [1, 27], [7, 21], [13, 13]]) { c.beginPath(); c.moveTo(x * .5, 0); c.quadraticCurveTo(x * .7, -h * .6, x * 1.3, -h); c.stroke(); } }
/** Old bones across the way out, until the one asleep in front of them gives up. */
export function drawGate(c: C) {
  c.lineCap = 'round'; const w = GATE + 34, bone = (x0: number, y0: number, x1: number, y1: number) => { for (const [col, o] of [['#b99a76', 3], ['#fff4dc', 0]] as const) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 15; c.beginPath(); c.moveTo(x0, y0 + o); c.lineTo(x1, y1 + o); c.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) for (const d of [-8, 8]) { c.beginPath(); c.arc(x, y + d + o, 10.5, 0, 7); c.fill(); } } };
  bone(-w, -8, w, -30); bone(-w, -34, w, -4);
}

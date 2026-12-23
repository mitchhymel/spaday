// The pieces and tiles, painted once with canvas. A cell is 64 units wide.
import type Phaser from 'phaser';
import { paint } from '../../core/bubbles.ts';
import { density } from '../../core/view.ts';
export const CELL = 64;
export type Ctx = CanvasRenderingContext2D;
export const JUICE = [0xf0443e, 0xffc928, 0x4f7df0, 0x6cc644, 0xa95fd6, 0xff8a2b];
export const KIND_NAMES = ['strawberries', 'daisies', 'blueberries', 'leaves', 'plums', 'carrots'];
const T = Math.PI * 2;
export const fill = (c: Ctx, col: string, path: () => void) => { c.fillStyle = col; c.beginPath(); path(); c.fill(); };
export const oval = (c: Ctx, col: string, x: number, y: number, rx: number, ry = rx, a = 0) => fill(c, col, () => c.ellipse(x, y, rx, ry, a, 0, T));
export const line = (c: Ctx, col: string, w: number, path: () => void) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); path(); c.stroke(); };
const leaf = (c: Ctx, col: string, x: number, y: number, len: number, wide: number, a: number) => { c.save(); c.translate(x, y); c.rotate(a); fill(c, col, () => { c.moveTo(0, 0); c.quadraticCurveTo(len * .45, -wide, len, 0); c.quadraticCurveTo(len * .45, wide, 0, 0); }); c.restore(); };
const shine = (c: Ctx, x: number, y: number, rx = 7, ry = 3.6, a = -.7) => oval(c, 'rgba(255,255,255,.75)', x, y, rx, ry, a);

const KINDS: ((c: Ctx) => void)[] = [
  c => {                                                                    // strawberry
    const body = () => { c.moveTo(0, 28); c.bezierCurveTo(-15, 22, -29, 2, -24, -10); c.bezierCurveTo(-20, -20, -8, -19, 0, -15); c.bezierCurveTo(8, -19, 20, -20, 24, -10); c.bezierCurveTo(29, 2, 15, 22, 0, 28); };
    fill(c, '#e2322f', body); c.save(); c.beginPath(); body(); c.clip(); oval(c, '#f5554c', -6, -4, 22, 24); c.restore();
    for (const [x, y] of [[-12, -3], [0, 0], [12, -3], [-7, 9], [7, 9], [0, 18]]) oval(c, '#ffe08a', x, y, 1.9, 2.7);
    for (let i = 0; i < 5; i++) leaf(c, i % 2 ? '#3f9b3c' : '#57b84a', 0, -17, 19, 6, .1 + i * .74);
    line(c, '#3f9b3c', 4, () => { c.moveTo(0, -17); c.quadraticCurveTo(1, -24, 5, -27); }); shine(c, -15, -7);
  },
  c => {                                                                    // daisy
    for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * T / 9); oval(c, i % 2 ? '#ffc21c' : '#ffd23f', 0, -17, 8.4, 12); c.restore(); }
    oval(c, '#b8611b', 0, 1, 11.5); oval(c, '#d98127', 0, 0, 10.5); for (const [x, y] of [[-4, -3], [3, -5], [5, 2], [-1, 4], [-6, 3]]) oval(c, '#8f4512', x, y, 1.3);
  },
  c => {                                                                    // blueberry
    oval(c, '#2f55c4', 0, 2, 25.5); oval(c, '#4a78ea', -3, -1, 21.5); oval(c, '#6d97f7', -7, -6, 12);
    c.save(); c.translate(3, -6); fill(c, '#223d94', () => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 5.4 : 12, a = i * T / 10 - .3; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8); } }); oval(c, '#16296a', 0, 0, 4.4, 3.5); c.restore(); shine(c, -14, -11, 5.5, 3.2);
  },
  c => {                                                                    // leaf
    c.rotate(.12); fill(c, '#3c9a35', () => { c.moveTo(-20, 24); c.bezierCurveTo(-34, -8, -6, -30, 25, -26); c.bezierCurveTo(30, 6, 6, 32, -20, 24); });
    fill(c, '#6cc644', () => { c.moveTo(-20, 24); c.bezierCurveTo(-34, -8, -6, -30, 25, -26); c.bezierCurveTo(8, -10, -8, 6, -20, 24); });
    line(c, '#e3f7b5', 2.8, () => { c.moveTo(-25, 29); c.quadraticCurveTo(-8, 2, 17, -18); for (const [x, y, u, v] of [[-13, 11, -17, -2], [-13, 11, 2, 16], [-2, -1, -5, -14], [-2, -1, 13, 4]]) { c.moveTo(x, y); c.lineTo(u, v); } });
  },
  c => {                                                                    // plum, long and tilted
    c.rotate(.5); oval(c, '#7a35a8', 0, 3, 18.5, 26); oval(c, '#a15bd3', -3, 1, 14, 22); oval(c, '#bd82e8', -6, -4, 6.5, 13);
    line(c, '#7a35a8', 2.4, () => { c.moveTo(5, -21); c.quadraticCurveTo(13, 2, 5, 25); }); line(c, '#7a4a22', 4, () => { c.moveTo(0, -21); c.lineTo(1, -29); }); leaf(c, '#57b84a', 1, -24, 19, 6.500, -.5); shine(c, -8, -10, 3, 6.5, .2);
  },
  c => {                                                                    // carrot
    c.rotate(.62); for (const a of [-2.1, -1.57, -1.04]) leaf(c, a === -1.57 ? '#57b84a' : '#3f9b3c', 0, -13, 20, 6, a);
    fill(c, '#e8641a', () => { c.moveTo(0, 33); c.bezierCurveTo(-8, 22, -17, 0, -14, -9); c.bezierCurveTo(-10, -18, 10, -18, 14, -9); c.bezierCurveTo(17, 0, 8, 22, 0, 33); });
    fill(c, '#ff8f33', () => { c.moveTo(-2, 27); c.bezierCurveTo(-8, 18, -15, 0, -12, -8); c.bezierCurveTo(-8, -15, 5, -15, 6, -9); c.bezierCurveTo(8, 2, 3, 18, -2, 27); });
    line(c, '#c94f10', 2.2, () => { c.moveTo(13, -2); c.lineTo(5, -1); c.moveTo(-12, 5); c.lineTo(-4, 6); c.moveTo(8, 12); c.lineTo(2, 12); });
  },
];
const POWERS: ((c: Ctx) => void)[] = [
  c => {                                                                    // seed pod
    c.rotate(.75); fill(c, '#7d9b22', () => { c.moveTo(0, -30); c.bezierCurveTo(18, -14, 18, 14, 0, 30); c.bezierCurveTo(-18, 14, -18, -14, 0, -30); }); fill(c, '#b9d63f', () => { c.moveTo(0, -30); c.bezierCurveTo(7, -14, 7, 14, 0, 30); c.bezierCurveTo(-18, 14, -18, -14, 0, -30); });
    for (const y of [-14, 0, 14]) { oval(c, '#fff3b0', 0, y, 6.2 - Math.abs(y) * .1); oval(c, '#fff', -1.5, y - 1.5, 2); }
  },
  c => {                                                                    // puffball
    line(c, '#5aa33c', 5, () => { c.moveTo(0, 8); c.quadraticCurveTo(2, 22, -3, 30); });
    oval(c, 'rgba(255,255,255,.4)', 0, -3, 27); for (let r = 0; r < 3; r++) for (let i = 0, n = 8 + r * 5; i < n; i++) { const a = i * T / n + r * .3, d = 9 + r * 7.5; line(c, 'rgba(255,255,255,.75)', 1, () => { c.moveTo(0, -3); c.lineTo(Math.cos(a) * d, Math.sin(a) * d - 3); }); oval(c, '#fff', Math.cos(a) * d, Math.sin(a) * d - 3, 2.8); } oval(c, '#e7a43f', 0, -3, 6);
  },
  c => {                                                                    // pumpkin
    for (const [x, rx, col] of [[-16, 12, '#d9601a'], [16, 12, '#d9601a'], [-8, 12, '#f07d22'], [8, 12, '#f07d22'], [0, 10, '#ff9a3c']] as const) oval(c, col, x, 5, rx, 21); line(c, '#4c8a2f', 7, () => { c.moveTo(0, -15); c.quadraticCurveTo(0, -24, 7, -26); }); oval(c, 'rgba(255,255,255,.65)', -14, -4, 3.5, 7, .3);
  },
  c => {                                                                    // sunflower, the biggest
    for (let i = 0; i < 14; i++) { c.save(); c.rotate(i * T / 14); fill(c, i % 2 ? '#ff9d1c' : '#ffc928', () => { c.moveTo(-7, -14); c.quadraticCurveTo(-6, -28, 0, -32); c.quadraticCurveTo(6, -28, 7, -14); }); c.restore(); }
    oval(c, '#6b3310', 0, 0, 17); oval(c, '#8f4a1a', 0, 0, 13); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 2.6 * Math.sqrt(i); oval(c, '#ffcf6b', Math.cos(a) * d, Math.sin(a) * d, 1.1); }
  },
  c => {                                                                    // rainbow drop
    const d = () => { c.moveTo(0, -31); c.bezierCurveTo(12, -12, 25, -2, 25, 9); c.bezierCurveTo(25, 23, 13, 30, 0, 30); c.bezierCurveTo(-13, 30, -25, 23, -25, 9); c.bezierCurveTo(-25, -2, -12, -12, 0, -31); };
    c.save(); c.beginPath(); d(); c.clip(); ['#f0443e', '#ff8a2b', '#ffd23f', '#6cc644', '#4aa8f0', '#8a5fe0'].forEach((col, i) => oval(c, col, 0, 34, 66 - i * 10)); c.restore(); line(c, '#fff', 3, d); shine(c, -11, 3, 5, 9, .3);
  },
];
export function drawPiece(c: Ctx, k: number, p: number) { c.save(); if (p) POWERS[p - 1](c); else if (k >= 0) KINDS[k](c); else drawPot(c); c.restore(); }
function drawPot(c: Ctx) {
  for (const a of [-2.3, -1.57, -.84]) leaf(c, a === -1.57 ? '#7fd152' : '#4fae45', 0, -4, 25, 8, a);
  fill(c, '#c65a35', () => { c.moveTo(-19, 0); c.lineTo(19, 0); c.lineTo(13, 29); c.lineTo(-13, 29); }); fill(c, '#e27a4f', () => { c.moveTo(-19, 0); c.lineTo(5, 0); c.lineTo(2, 29); c.lineTo(-13, 29); });
  fill(c, '#f29468', () => c.roundRect(-23, -6, 46, 11, 4)); oval(c, 'rgba(255,255,255,.6)', -15, -1, 4, 2);
}
export function drawCritter(c: Ctx, w: number, h: number) {
  if (w === 2 && h === 2) {                                                 // frog
    oval(c, '#3d8a3a', -34, 30, 20, 12); oval(c, '#3d8a3a', 34, 30, 20, 12); oval(c, '#6fc253', 0, 14, 41, 31); oval(c, '#d6f0a4', 0, 24, 27, 18);
    for (const x of [-20, 20]) { oval(c, '#6fc253', x, -20, 15); oval(c, '#fff', x, -21, 10); oval(c, '#17333a', x, -20, 5.6); oval(c, '#fff', x + 2, -23, 2); oval(c, '#f59a8a', x * 1.4, 4, 5, 3); }
    line(c, '#2f6d30', 3, () => { c.moveTo(-14, 5); c.quadraticCurveTo(0, 15, 14, 5); });
  } else if (w === 2) {                                                     // snail
    fill(c, '#f4c98d', () => { c.moveTo(-50, 25); c.quadraticCurveTo(-20, 12, 22, 12); c.quadraticCurveTo(30, -8, 42, -6); c.quadraticCurveTo(54, -2, 48, 14); c.quadraticCurveTo(44, 26, 26, 26); }); line(c, '#f4c98d', 3.4, () => { c.moveTo(38, -4); c.lineTo(34, -20); c.moveTo(46, -3); c.lineTo(50, -18); }); oval(c, '#17333a', 34, -21, 3.2); oval(c, '#17333a', 50, -19, 3.2);
    oval(c, '#d9527c', -8, -2, 25); oval(c, '#f07ba0', -9, -4, 20); line(c, '#fbd0dc', 4.5, () => { for (let i = 0; i < 26; i++) { const a = i * .42, d = 1 + i * .7; c.lineTo(-9 + Math.cos(a) * d, -3 + Math.sin(a) * d); } }); line(c, '#17333a', 2, () => c.arc(45, 7, 4, .3, 2));
  } else {                                                                  // ladybird
    oval(c, '#26313a', 0, -14, 12, 10); oval(c, '#e2322f', 0, 4, 23, 21); oval(c, '#f5554c', -6, -1, 13, 12); line(c, '#26313a', 3, () => { c.moveTo(0, -16); c.lineTo(0, 25); }); for (const [x, y] of [[-11, -1], [11, -1], [-9, 13], [9, 13]]) oval(c, '#26313a', x, y, 4.2); oval(c, '#fff', -5, -17, 3); oval(c, '#fff', 5, -17, 3);
  }
}
export function makePieceTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('og-k0')) return;
  const res = Math.min(2, Math.max(1.25, density())), S = CELL + 8;
  const mid = (key: string, draw: (c: Ctx) => void, w = S, h = S) => paint(scene, key, w, h, res, c => { c.translate(w / 2, h / 2); draw(c); });
  KINDS.forEach((_, k) => mid('og-k' + k, c => { oval(c, 'rgba(20,8,6,.28)', 2, 27, 20, 5); drawPiece(c, k, 0); }));
  POWERS.forEach((_, p) => mid('og-p' + (p + 1), c => { oval(c, 'rgba(255,240,170,.3)', 0, 0, 33); drawPiece(c, -1, p + 1); }));
  mid('og-pot', drawPot);
  for (const [w, h] of [[2, 2], [2, 1], [1, 1]]) mid('og-c' + w + h, c => drawCritter(c, w, h), w * CELL, h * CELL);
  for (const n of [1, 2]) {
    mid('og-weed' + n, c => {
      fill(c, n === 2 ? '#2c6b34' : '#4d9443', () => c.roundRect(-32, -32, 64, 64, 8)); let s = 7 + n; const r = () => (s = (s * 137 + 41) % 997) / 997;
      for (let i = 0; i < 30; i++) { const x = r() * 58 - 29, y = r() * 58 - 26, a = -1.57 + (r() - .5) * 1.6; leaf(c, (n === 2 ? ['#37803c', '#235a2c', '#45914a'] : ['#62ad4e', '#3f8439', '#7cc262'])[i % 3], x, y, 15 + r() * 6, 4, a); }
      if (n === 2) for (const [x, y] of [[-18, -14], [16, 6], [-6, 19]]) { for (let i = 0; i < 5; i++) oval(c, '#e6f4ff', x + Math.cos(i * T / 5) * 4, y + Math.sin(i * T / 5) * 4, 3); oval(c, '#ffd23f', x, y, 2.4); }
    });
    mid('og-crate' + n, c => {
      fill(c, '#7a4422', () => c.roundRect(-30, -30, 60, 60, 6)); for (const y of [-27, -8, 11]) { fill(c, '#d3904f', () => c.roundRect(-27, y, 54, 16, 3)); fill(c, '#e8ad6c', () => c.roundRect(-27, y, 54, 5, 3)); }
      for (const x of [-21, 21]) for (const y of [-19, 0, 19]) oval(c, '#7a4422', x, y, 2); if (n === 2) { for (const a of [.785, -.785]) { c.save(); c.rotate(a); fill(c, '#a8642f', () => c.roundRect(-36, -7, 72, 14, 3)); fill(c, '#c07c40', () => c.roundRect(-36, -7, 72, 5, 3)); c.restore(); } oval(c, '#f2d9a8', 0, 0, 5); }
    });
  }
  mid('og-vine', c => { line(c, '#2f7a35', 5, () => { c.moveTo(-29, -20); c.bezierCurveTo(-6, -30, 4, 26, 29, 18); c.moveTo(-25, 25); c.bezierCurveTo(-20, -6, 18, 6, 25, -26); }); for (const [x, y, a] of [[-27, -20, -.9], [-25, 23, 2.6], [28, 18, .7], [24, -24, -.4], [0, -5, -1.3], [2, 6, 1.9]]) leaf(c, '#5fb552', x, y, 15, 6, a); });
  mid('og-glow', c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.4, 'rgba(255,240,170,.6)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); }, 128, 128);
  mid('og-star', c => fill(c, '#ffd23f', () => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 27, a = i * T / 10 - T / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }));
  mid('og-petal', c => leaf(c, '#fff', -9, 0, 18, 7, 0), 20, 20);
}
export const textureOf = (p: { k: number; p: number }) => p.p ? 'og-p' + p.p : p.k >= 0 ? 'og-k' + p.k : 'og-pot';

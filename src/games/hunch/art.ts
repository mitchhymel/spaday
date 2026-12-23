// Drawing helpers and the cast of Hunch. Everything is painted around (0, 0) in design units.
export type C = CanvasRenderingContext2D;
export const INK = '#17333a', CREAM = '#fff3e2';
export const oval = (c: C, col: string, x: number, y: number, rx: number, ry = rx, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
export const slab = (c: C, col: string, x: number, y: number, w: number, h: number, r: number | number[] = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const shape = (c: C, col: string, d: string) => { c.fillStyle = col; c.fill(new Path2D(d)); };
export const line = (c: C, col: string, w: number, d: string) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
export const inside = (c: C, d: string, draw: () => void) => { c.save(); c.clip(new Path2D(d)); draw(); c.restore(); };
export const words = (c: C, col: string, text: string, x: number, y: number, size: number, font = '800') => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font === 'title' ? `400 ${size}px Shrikhand, Georgia, serif` : `${font} ${size}px Figtree, system-ui, sans-serif`; c.fillText(text, x, y); };
export const shine = (c: C, x: number, y: number, rx: number, ry: number, rot = -.6) => oval(c, 'rgba(255,255,255,.5)', x, y, rx, ry, rot);

export type Mood = 'open' | 'shut' | 'glad' | 'wide';
export function eyes(c: C, x: number, y: number, gap: number, r: number, mood: Mood = 'open', col = INK) {
  for (const m of [-1, 1]) {
    const ex = x + gap * m;
    if (mood === 'shut') line(c, col, r * .6, `M${ex - r * 1.2} ${y}q${r * 1.2} ${r * 1.3} ${r * 2.4} 0`);
    else if (mood === 'glad') line(c, col, r * .6, `M${ex - r * 1.2} ${y + r * .5}q${r * 1.2} ${-r * 1.9} ${r * 2.4} 0`);
    else { if (mood === 'wide') oval(c, '#fff', ex, y, r * 2); oval(c, col, ex, y, r); oval(c, '#fff', ex + r * .32, y - r * .36, r * .34); }
  }
}
export const mouth = (c: C, x: number, y: number, w: number, bend: number, col = INK, lw = 3) => line(c, col, lw, `M${x - w} ${y}q${w} ${bend} ${w * 2} 0`);
export const cheeks = (c: C, x: number, y: number, gap: number, r: number) => { for (const m of [-1, 1]) oval(c, 'rgba(240,90,90,.4)', x + gap * m, y, r, r * .7); };

// 100 x 100
export function duck(c: C) {
  shape(c, '#ffc62e', 'M-42 2Q-30 14-14 8Q10-2 28 8Q48 22 28 40Q0 50-24 40Q-44 28-42 2Z');
  oval(c, '#ffc62e', 13, -16, 24);
  shape(c, '#f0a013', 'M-24 20Q-6 10 8 22Q-4 38-22 30Z');
  shape(c, '#ef5a36', 'M32-18Q48-18 48-11Q42-3 30-6Z');
  oval(c, INK, 20, -22, 4.6); oval(c, '#fff', 21.5, -23.6, 1.6); shine(c, 2, -30, 8, 4);
}
export function owl(c: C, f: string) {
  shape(c, '#8a4f2d', 'M-46-58Q-40-44-46-20Q-54 58 0 62Q54 58 46-20Q40-44 46-58Q28-52 16-50L-16-50Q-28-52-46-58Z');
  shape(c, '#e9b27c', 'M-28 8Q0-10 28 8Q32 52 0 56Q-32 52-28 8Z');
  for (const [x, y] of [[-12, 18], [0, 22], [12, 18], [-6, 34], [7, 34]]) line(c, '#b97a45', 3, `M${x - 4} ${y}q4 6 8 0`);
  shape(c, '#6d3b20', 'M-44-14Q-58 20-36 48Q-28 14-44-14Z'); shape(c, '#6d3b20', 'M44-14Q58 20 36 48Q28 14 44-14Z');
  const shut = f === 'asleep';
  for (const m of [-1, 1]) {
    oval(c, '#ffe9c9', 21 * m, -22, 21);
    if (shut) line(c, INK, 4, `M${21 * m - 11} -22q11 10 22 0`);
    else { oval(c, '#ffb21f', 21 * m, -22, 15); oval(c, INK, 21 * m, -22, f === 'wider' ? 12 : 9); oval(c, '#fff', 21 * m + 3, -26, 3.4); }
  }
  shape(c, '#f0785a', 'M-7-12L7-12L0 3Z');
  for (const m of [-1, 1]) line(c, '#f0a013', 6, `M${14 * m - 6} 61v6M${14 * m} 62v6M${14 * m + 6} 61v6`);
}
export function pig(c: C, f: string) {                       // 'back' or the reflection
  shape(c, '#e87f98', 'M-52-34Q-64-66-46-68Q-26-64-20-46Z'); shape(c, '#e87f98', 'M52-34Q64-66 46-68Q26-64 20-46Z');
  oval(c, '#ffa9b8', 0, 0, 62, 56);
  if (f === 'back') { oval(c, 'rgba(200,70,100,.16)', 0, 26, 46, 24); return; }
  eyes(c, 0, -14, 27, 6, f === 'glad' ? 'glad' : 'open'); oval(c, '#f4849c', 0, 10, 22, 16); oval(c, '#a83a58', -8, 10, 4, 6); oval(c, '#a83a58', 8, 10, 4, 6);
  mouth(c, 0, 33, 12, 12); cheeks(c, 0, 8, 42, 9); shine(c, -28, -38, 12, 5);
}
export function bear(c: C, f: string) {
  for (const m of [-1, 1]) { oval(c, '#8d5636', 40 * m, -42, 18); oval(c, '#e2a86d', 40 * m, -42, 9); }
  oval(c, '#a56a41', 0, -8, 58, 50); oval(c, '#f1cda0', 0, 10, 26, 20);
  eyes(c, 0, -16, 25, 5.5, f === 'fed' ? 'glad' : 'open'); oval(c, INK, 0, 1, 9, 6);
  if (f === 'fed') { shape(c, '#8e2219', 'M-13 13Q0 9 13 13Q10 28 0 28Q-10 28-13 13Z'); oval(c, '#f0785a', 0, 24, 7, 4); } else mouth(c, 0, 19, 8, -5);
  shape(c, CREAM, 'M-40 36Q0 52 40 36L30 70Q0 80-30 70Z'); shape(c, '#f0785a', 'M0 66C-14 56-10 46 0 53C10 46 14 56 0 66Z');
}
export function cat(c: C, f: string) {                       // curled up, 190 x 120
  shape(c, '#e07a2c', 'M-88 26Q-92-40-10-44Q70-46 88 14Q94 50 40 52L-50 52Q-86 52-88 26Z');
  for (const x of [4, 28, 52]) line(c, '#b9561a', 8, `M${x} -40q8 14 4 26`);
  line(c, '#e07a2c', 22, 'M76 34Q40 56-18 42'); line(c, '#ffe9d3', 22, 'M-14 43l-6-2');
  shape(c, '#e07a2c', 'M-84-22L-82-56Q-66-50-58-40L-38-40Q-28-52-14-56L-14-18Z'); shape(c, '#ffb9a0', 'M-76-36L-75-47Q-68-43-64-38ZM-22-36L-21-47Q-28-43-33-38Z');
  oval(c, '#e07a2c', -49, -8, 40, 32); oval(c, '#ffe9d3', -49, 6, 20, 14);
  eyes(c, -49, -10, 18, f === 'awake' ? 4.5 : 5, f === 'awake' ? 'wide' : 'shut'); shape(c, '#c93c30', 'M-54-1L-44-1L-49 5Z');
  line(c, INK, 2, 'M-49 5v3M-49 8q-5 5-9 1M-49 8q5 5 9 1M-74 0l-16-3M-74 6l-16 3M-24 0l16-3M-24 6l16 3');
}
export function hedgehog(c: C, f: string) {                  // 190 x 130, facing left
  c.fillStyle = '#5b3a2a'; c.beginPath();
  for (let i = 0; i <= 26; i++) { const a = Math.PI * (.93 + i / 26 * 1.17), r = i % 2 ? 1 : .8; c.lineTo(20 + Math.cos(a) * 72 * r, 34 + Math.sin(a) * 88 * r); }
  c.lineTo(76, 50); c.lineTo(-40, 50); c.fill();
  c.fillStyle = '#7d5440'; c.beginPath(); for (let i = 0; i <= 18; i++) { const a = Math.PI * (.97 + i / 18 * 1.08), r = i % 2 ? .72 : .54; c.lineTo(20 + Math.cos(a) * 72 * r, 34 + Math.sin(a) * 88 * r); } c.fill();
  shape(c, '#f1cda0', 'M-86 24Q-70 6-48-6Q-22-8-18 22Q-6 54-34 54Q-74 52-86 24Z'); shape(c, '#f1cda0', 'M-30 40L74 40Q74 56 50 56L-30 56Z');
  oval(c, INK, -86, 23, 7); oval(c, '#d99f72', -26, -4, 10, 11);
  if (f === 'glad') line(c, INK, 3.5, 'M-62 13q6-10 12 0'); else { oval(c, INK, -56, 11, 5); oval(c, '#fff', -54.4, 9.2, 1.7); }
  mouth(c, -64, 32, 8, f === 'glad' ? 10 : 3, INK, 2.5); oval(c, 'rgba(240,90,90,.4)', -44, 26, 7, 5);
  for (const x of [-22, 4, 34, 58]) oval(c, '#d99f72', x, 57, 10, 6);
}
export function mouse(c: C) {
  line(c, '#e87f98', 5, 'M30 36Q62 48 66 14Q68-2 80 4');
  for (const m of [-1, 1]) { oval(c, '#7f95a3', 28 * m, -30, 22); oval(c, '#ffb3c1', 28 * m, -30, 13); }
  shape(c, '#93a9b6', 'M0-34Q34-30 38 14Q40 46 0 46Q-40 46-38 14Q-34-30 0-34Z'); oval(c, '#d5e1e6', 0, 28, 22, 17);
  eyes(c, 0, -4, 15, 5); oval(c, '#e87f98', 0, 8, 5, 4); mouth(c, 0, 14, 6, 6, INK, 2.5); line(c, INK, 1.5, 'M-16 8l-18-3M-16 12l-18 3M16 8l18-3M16 12l18 3');
}
export function fish(c: C, f: string) {
  shape(c, '#ff8a1f', 'M22 0Q44-28 50-22Q42 0 50 22Q44 28 22 0Z'); shape(c, '#ff8a1f', 'M-10-20Q4-38 18-18Z');
  shape(c, '#ffa63d', 'M-46 0Q-28-28 4-24Q26-18 32 0Q26 18 4 24Q-28 28-46 0Z');
  for (const x of [-2, 14]) line(c, '#fff3e2', 6, `M${x} -17q9 17 0 34`);
  shape(c, '#ff8a1f', 'M-10 6Q6 4 6 14Q-4 20-10 6Z');
  if (f === 'glad') line(c, INK, 3, 'M-34-5q5-9 10 0'); else { oval(c, '#fff', -28, -6, 7); oval(c, INK, -29, -6, 4); }
  mouth(c, -36, 8, 5, f === 'glad' ? 6 : -5, INK, 2.5);
}
export function toast(c: C, f: string) {
  shape(c, '#b9713a', 'M-36-20Q-48-46-18-46L18-46Q48-46 36-20L36 40Q36 46 28 46L-28 46Q-36 46-36 40Z');
  shape(c, '#f6cf94', 'M-29-19Q-39-39-17-39L17-39Q39-39 29-19L29 34Q29 39 24 39L-24 39Q-29 39-29 34Z');
  eyes(c, 0, -8, 13, 4, f === 'glad' ? 'glad' : 'open'); mouth(c, 0, 7, 8, f === 'glad' ? 11 : 4); cheeks(c, 0, 4, 20, 5);
}
export function flower(c: C, f: string) {                    // 110 x 190, stands on its base at y = 90
  if (f === 'droop') {
    line(c, '#8d9a3c', 8, 'M0 90Q-4 20 14 6Q34-6 38 20'); shape(c, '#8d9a3c', 'M-1 60Q-28 56-34 78Q-12 82-1 66Z');
    c.save(); c.translate(38, 34); for (let i = 0; i < 7; i++) { c.rotate(Math.PI * 2 / 7); oval(c, '#c98a9c', 0, 14, 7, 13); } c.restore();
    oval(c, '#c9963a', 38, 36, 12); eyes(c, 38, 35, 5, 2, 'shut'); mouth(c, 38, 43, 3, -3, INK, 2); return;
  }
  line(c, '#2f9e4f', 9, 'M0 90Q-6 30 0-26'); shape(c, '#2f9e4f', 'M-2 56Q-36 30-46 48Q-32 72-2 66ZM-2 38Q32 10 46 28Q30 54-2 50Z');
  c.save(); c.translate(0, -44); for (let i = 0; i < 9; i++) { c.rotate(Math.PI * 2 / 9); oval(c, i % 2 ? '#ff5f9e' : '#ff7fb4', 0, 27, 12, 21); } c.restore();
  oval(c, '#ffd21f', 0, -44, 21); eyes(c, 0, -47, 8, 3, 'glad'); mouth(c, 0, -39, 6, 8, INK, 2.5);
}
export function lemon(c: C, f: string) {
  shape(c, '#e3ab00', 'M-96 4Q-84-6-76-22Q-50-68 4-68Q58-66 78-20Q84-6 98 2Q88 12 80 26Q54 72 0 72Q-56 70-78 26Q-84 14-96 4Z');
  shape(c, '#ffd21f', 'M-94 2Q-84-6-76-22Q-50-68 4-68Q58-66 78-20Q84-6 96 0Q86 6 76 18Q50 60 0 61Q-54 60-78 18Q-86 8-94 2Z');
  shine(c, -42, -42, 18, 8); for (const [x, y] of [[58, -18], [50, -32], [64, -2]]) oval(c, '#e3ab00', x, y, 2.5);
  shape(c, '#2f9e4f', 'M6-66Q10-92 44-90Q38-64 6-66Z');
  eyes(c, 0, -12, 27, 7.5, f === 'glad' ? 'glad' : 'open');
  if (f !== 'glad') line(c, INK, 5, 'M-42-34L-20-26M42-34L20-26'); else cheeks(c, 0, 6, 50, 11);
}
export function sock(c: C, f: string) {                      // 'stripe:#main:#second'
  const [kind, a, b, inner] = f.split(':'), d = 'M-20-46L18-46L18 8Q18 18 28 24Q46 36 34 48Q22 58 4 46L-14 32Q-20 26-20 14Z';
  shape(c, a, d);
  inside(c, d, () => {
    if (kind === 'stripe') for (let y = -34; y < 60; y += 18) slab(c, b, -50, y, 100, 9);
    if (kind === 'dots') for (let y = -30, k = 0; y < 60; y += 15, k++) for (let x = -34 + (k % 2) * 10; x < 50; x += 20) oval(c, b, x, y, 5);
    if (kind === 'zig') for (let y = -26; y < 70; y += 18) line(c, b, 5, `M-40 ${y}l10 9l10-9l10 9l10-9l10 9l10-9l10 9l10-9`);
    if (inner) { c.setLineDash([5, 6]); line(c, 'rgba(23,51,58,.6)', 2.5, 'M12-46L12 10Q12 20 24 28Q38 38 30 44'); c.setLineDash([]); line(c, 'rgba(23,51,58,.45)', 2.5, 'M-8 42Q4 34 6 24M-6-18l-8 5M-2 2l-9 4'); }
  });
  slab(c, 'rgba(255,255,255,.4)', -22, -49, 42, 11, 4);
}
export function cloud(c: C, f: string) {
  const wet = f === 'wet', k = wet ? 1.15 : 1; c.save(); c.scale(k, k);
  for (const [col, dy] of [[wet ? '#4f7fae' : '#c5dbe6', 5], [wet ? '#76a5d0' : '#fff', 0]] as const) { oval(c, col, -34, 8 + dy, 26, 22); oval(c, col, 34, 10 + dy, 26, 20); oval(c, col, -8, -8 + dy, 30, 28); oval(c, col, 20, -4 + dy, 24, 22); slab(c, col, -40, 6 + dy, 80, 24, 12); }
  eyes(c, 0, 4, 12, 3.5, wet ? 'wide' : 'open'); if (wet) oval(c, INK, 0, 17, 4, 5); else mouth(c, 0, 14, 6, 3, INK, 2.5); cheeks(c, 0, 12, 24, 6); c.restore();
}

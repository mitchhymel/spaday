// The puzzles. Each one has its question, two hints, a line for afterwards, and a build() that sets up the card.
// The picture runs from (12, 122) to (348, 548) in card units.
import Phaser from 'phaser';
import { buzz, sfx } from '../../core/feel.ts';
import { calm } from '../../core/store.ts';
import * as A from './art.ts';
import { INK, line, oval, shape, shine, slab, words } from './art.ts';
import type { HunchScene } from './HunchScene.ts';
import type { Toy } from './Toy.ts';
export interface Puzzle { ask: string; hints: [string, string]; aha: string; build(s: HunchScene): void }
const clamp = Phaser.Math.Clamp, fill = (c: A.C, col: string) => { c.fillStyle = col; c.fillRect(0, 100, 360, 460); };
const floor = (c: A.C, col: string, y: number) => { c.fillStyle = col; c.fillRect(0, y, 360, 460); };
const bubble = (c: A.C, r: number) => {
  const g = c.createRadialGradient(-r * .25, -r * .3, r * .1, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.7, 'rgba(226,246,244,.2)'); g.addColorStop(.92, 'rgba(255,205,214,.55)'); g.addColorStop(1, 'rgba(255,255,255,.95)');
  oval(c, g as unknown as string, 0, 0, r); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = Math.min(16, r * .12); c.beginPath(); c.arc(0, 0, r * .76, 3.6, 4.4); c.stroke();
};
const wrap = (c: A.C, f: string) => {
  if (f === 'flat') { oval(c, 'rgba(255,255,255,.2)', 0, 0, 24); line(c, 'rgba(255,255,255,.55)', 2, 'M-16-7l12 5l-7 13M-4-2l11-13M-4-2l18 8M4 2l-3 14'); return; }
  oval(c, 'rgba(20,70,90,.25)', 1, 3, 25); oval(c, '#bfe9ee', 0, 0, 25); oval(c, '#e6fbf8', -2, -3, 20); oval(c, '#fff', -8, -10, 7, 4, -.6);
};

export const PUZZLES: Puzzle[] = [
  {
    ask: 'Pop the biggest bubble.', hints: ['Those are all rather small.', 'Look behind them. The whole picture is inside a bubble. Tap an empty spot.'], aha: 'You were looking through it.',
    build(s) {
      s.scenery(c => { fill(c, '#1f86b5'); for (const [x, y, r] of [[60, 200, 90], [300, 470, 120], [120, 520, 70]]) oval(c, 'rgba(255,255,255,.06)', x, y, r); });
      const big = s.scenery(c => { c.translate(180, 335); bubble(c, 228); }, 2);
      const small: Toy[] = [];
      ([[95, 205, 30], [250, 190, 44], [170, 300, 52], [290, 330, 24], [80, 370, 38], [225, 425, 34], [120, 480, 26], [300, 490, 30]] as const).forEach(([x, y, r], i) => {
        const b = s.toy(x, y, r * 2, r * 2, c => bubble(c, r), { still: true, z: 8, pad: 0, voice: () => {}, grab: t => { s.pop(t.x, t.y, r); t.size = 0; s.note(r > 50 ? 'Big, but not the biggest.' : 'Nice pop. There’s a bigger one.'); s.tweens.add({ targets: t, size: 1, delay: 1500, duration: 450, ease: 'Back.easeOut' }); } });
        small.push(b); if (!calm.matches) s.tweens.add({ targets: b, hy: y - 9, duration: 1500 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
      s.onDown = (x, y) => {
        if (x < 12 || x > 348 || y < 122 || y > 548 || small.some(b => b.hits(x, y))) return;
        sfx.pop(1); buzz(40); big.setVisible(false); s.shakeCard(260); for (const [a, b] of [[60, 180], [300, 180], [180, 330], [60, 480], [300, 480]]) s.bits(a, b, 7, 0xdff6f8); s.ring(x, y, 120); s.win(x, y);
      };
    },
  },
  {
    ask: 'Cheer up this grumpy lemon.', hints: ['Presents won’t do it. The problem is right there on its face.', 'Tap the frown to turn it upside down.'], aha: 'A frown is only a smile that’s upside down.',
    build(s) {
      s.scenery(c => { fill(c, '#3a9fd6'); floor(c, '#2a83b8', 450); oval(c, 'rgba(10,50,90,.25)', 180, 392, 92, 15); });
      const l = s.toy(180, 310, 210, 190, A.lemon, { still: true, z: 5, tap: () => { s.no(l, 'Hmph.'); } });
      const m = s.toy(180, 334, 70, 34, c => line(c, INK, 7, 'M-24 9Q0-20 24 9'), { still: true, z: 7, pad: 14, tap: t => { t.turn = Math.PI; t.poke(2); sfx.squeak(); l.show('glad').poke(2); s.after(260, () => s.win(180, 320)); } });
      const gift = (x: number, y: number, w: number, h: number, draw: (c: A.C) => void, say: string) => s.toy(x, y, w, h, draw, { z: 12, home: true, drop: t => { if (t.near(l, 95)) { l.poke(-1); m.poke(-1); s.no(null, say); } } });
      gift(80, 485, 60, 80, c => { line(c, '#2f9e4f', 6, 'M0 38Q-4 10 0-8'); for (let i = 0; i < 6; i++) { c.save(); c.translate(0, -14); c.rotate(i * 1.047); oval(c, '#ff7fb4', 0, -14, 8, 12); c.restore(); } oval(c, '#ffd21f', 0, -14, 8); }, 'A flower? Still sour.');
      gift(180, 490, 80, 60, c => { shape(c, '#f0785a', 'M-34 20L0-28L34 20Z'); for (const [x, y] of [[-10, 8], [10, 10], [0, -8]]) oval(c, '#ffd21f', x, y, 5); oval(c, '#fff', 0, -28, 7); slab(c, '#c93c30', -36, 16, 72, 9, 4); }, 'Lemons don’t do parties.');
      gift(282, 488, 66, 66, c => { oval(c, '#a56a41', 0, 4, 28); shape(c, '#ff7fb4', 'M-29 2Q-26-26 0-26Q26-26 29 2Q20 14 12 4Q4 16-6 4Q-18 16-29 2Z'); oval(c, INK, 0, -4, 8, 5); for (const [x, y] of [[-14, -12], [12, -16], [18, -4], [-20, 0]]) oval(c, '#fff', x, y, 2.5); }, 'Too sweet, says the lemon.');
    },
  },
  {
    ask: 'How many ducks are in the tub?', hints: ['There’s a lot of foam in there. Pop it.', 'Count the ducks behind the foam, and leave out the two on the floor.'], aha: 'Five in the bath. The other two are only waiting their turn.',
    build(s) {
      s.scenery(c => { fill(c, '#e88aa4'); c.fillStyle = 'rgba(255,255,255,.18)'; for (let y = 122; y < 400; y += 42) c.fillRect(0, y, 360, 3); for (let x = 12; x < 360; x += 42) c.fillRect(x, 122, 3, 278); floor(c, '#8f3f63', 400); });
      for (const [x, y, z] of [[90, 262, 3], [180, 254, 3], [268, 262, 3], [134, 282, 4], [226, 282, 4]]) s.toy(x, y, 68, 68, c => { c.scale(.68, .68); A.duck(c); }, { still: true, z, pad: -8, voice: sfx.squeak });
      s.toy(180, 366, 320, 140, c => { slab(c, '#c98a3b', -110, 46, 26, 26, 8); slab(c, '#c98a3b', 84, 46, 26, 26, 8); shape(c, '#fff3e2', 'M-150-62Q-146 56-80 58L80 58Q146 56 150-62Z'); shape(c, '#f0cdb0', 'M60 58Q126 40 132-50L150-62Q146 56 80 58Z'); slab(c, '#f0cdb0', -158, -64, 316, 18, 9); slab(c, '#fffaf0', -158, -69, 316, 18, 9); }, { still: true, z: 6, pad: -10, voice: () => sfx.clink() });
      for (const [x, m] of [[62, 1], [306, -1]]) s.toy(x, 452, 62, 62, c => { c.scale(.62 * m, .62); A.duck(c); }, { home: true, z: 12, voice: sfx.squeak });
      const foam: Toy[] = [], burst = (t: Toy) => { if (t.size < 1) return; s.pop(t.x, t.y, t.w / 2); t.size = 0; };
      const r0 = [[52, 270, 27], [90, 236, 30], [94, 278, 26], [132, 262, 33], [136, 228, 24], [172, 282, 25], [180, 234, 34], [214, 268, 30], [226, 230, 24], [262, 240, 32], [254, 282, 26], [302, 264, 29], [298, 288, 20], [58, 292, 18]];
      for (const [x, y, r] of r0) { const b = s.toy(x, y, r * 2, r * 2, c => { oval(c, '#fff', 0, 0, r); oval(c, '#e3f3f6', r * .12, r * .16, r * .84); oval(c, '#fff', -r * .1, -r * .1, r * .78); line(c, '#ffc9d4', 2.5, `M${-r * .6} ${-r * .1}q${r * .05} ${-r * .4} ${r * .4} ${-r * .5}`); }, { still: true, z: 5, pad: 0, voice: () => {}, grab: burst }); foam.push(b); }
      s.onMove = (x, y) => foam.forEach(b => { if (b.hits(x, y)) burst(b); });
      s.stepper(5, 512, n => foam.some(b => b.size) ? 'Sure? That foam could be hiding anything.' : n === 7 ? 'Two of those aren’t in the tub.' : 'Not quite. Count again.');
    },
  },
  {
    ask: 'Owl can’t fall asleep. Can you help?', hints: ['What time do owls go to bed?', 'Owls sleep in the daytime. Drag the moon down behind the hills.'], aha: 'Good morning. Good night, Owl.',
    build(s) {
      s.scenery(c => { fill(c, '#14224f'); for (let i = 0; i < 46; i++) oval(c, i % 5 ? '#aebcf2' : '#fff', 18 + (i * i * 37 + i * 91) % 326, 130 + (i * i * 53 + i * 17) % 240, i % 5 ? 1.3 : 2.4); });
      const day = s.scenery(c => { const g = c.createLinearGradient(0, 122, 0, 460); g.addColorStop(0, '#5cc4ec'); g.addColorStop(1, '#ffe3a3'); fill(c, g as unknown as string); }, 2).setAlpha(0);
      const sun = s.toy(284, 470, 110, 110, c => { for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); slab(c, '#ffb21f', -4, -52, 8, 18, 4); } oval(c, '#ffd21f', 0, 0, 34); A.eyes(c, 0, -3, 11, 3.5, 'glad'); A.mouth(c, 0, 8, 8, 9); }, { ghost: true, z: 4 });
      s.scenery(c => { shape(c, '#23675a', 'M0 430Q90 370 190 420T360 400V560H0Z'); shape(c, '#174c4a', 'M0 480Q120 430 230 470T360 460V560H0Z'); }, 6);
      s.toy(243, 420, 210, 60, c => { line(c, '#5b3a2a', 17, 'M96 2Q20-6-84 4M-30-2q-16-14-34-14'); for (const [x, y] of [[-72, -14], [-88, 0], [-58, -22]]) oval(c, '#2f9e4f', x, y, 13, 7, -.5); }, { still: true, z: 8, pad: -12 });
      const o = s.toy(250, 354, 110, 134, A.owl, { still: true, z: 9, frame: 'up', tap: () => { o.show('wider'); s.no(o, 'Hoo! Now it’s even more awake.'); } });
      const lull = (say: string) => (t: Toy) => { if (t.near(o, 80)) { o.show('wider').poke(-1); s.no(null, say); } };
      s.toy(70, 505, 84, 60, c => { shape(c, '#ff9fb8', 'M-38-20Q0-28 38-20Q32 0 38 20Q0 28-38 20Q-32 0-38-20Z'); line(c, '#fff', 4, 'M-22-14v28M-6-15v30M10-15v30M26-14v28'); }, { z: 14, home: true, drop: lull('Comfy. Still wide awake, though.') });
      s.toy(165, 508, 58, 56, c => { slab(c, '#f0785a', -22, -18, 38, 42, 9); line(c, '#f0785a', 7, 'M17-8q14 2 10 14q-3 8-10 7'); oval(c, '#fff3e2', -3, -18, 18, 5); line(c, 'rgba(255,255,255,.6)', 3, 'M-8-26q-4-4 0-8M2-26q-4-4 0-8'); }, { z: 14, home: true, drop: lull('Warm milk. Lovely. Not sleepy.') });
      const moon: Toy = s.toy(92, 190, 92, 92, c => { oval(c, '#fff3c4', 0, 0, 42); for (const [x, y, r] of [[-14, -14, 8], [14, 6, 11], [-12, 18, 6], [16, -20, 5]]) oval(c, '#ecd68e', x, y, r); }, { z: 5, keepZ: true, rail: (x, y) => [clamp(x, 60, 130), clamp(y, 175, 500)], drop: t => { if (t.y < 455) t.moveHome(92, 190); } });
      s.onTick = () => {
        const k = clamp((moon.y - 200) / 260, 0, 1); day.setAlpha(k); sun.jump(284, 470 - k * 268).img.setVisible(k > .05);
        if (s.won) return; if (k > .55 && o.frame !== 'half' && k < 1) o.poke(.4).frame = 'half';
        if (k >= .97) { moon.moveHome(92, 500); o.show('asleep').poke(1.5); s.win(250, 340); } else if (k < .2 && o.frame === 'half') o.frame = 'up';
      };
    },
  },
  {
    ask: 'This fish would love some water.', hints: ['Read the question again. Slowly.', 'Drag the word “water” into the bowl, then put the fish in.'], aha: 'You asked for water, and there it was.',
    build(s) {
      s.scenery(c => { fill(c, '#f59a7c'); oval(c, '#f8b59c', 180, 260, 120); floor(c, '#a5414a', 440); slab(c, '#8e2f3c', 0, 440, 360, 12); });
      const back = s.toy(232, 370, 170, 150, (c, f) => { if (f === 'wet') { A.inside(c, 'M-60-56Q-100 10-52 64L52 64Q100 10 60-56Z', () => { slab(c, '#3fb4e6', -100, -30, 200, 120); oval(c, '#8fdcf5', 0, -30, 80, 9); oval(c, 'rgba(255,255,255,.5)', -40, 20, 4); oval(c, 'rgba(255,255,255,.5)', -34, 4, 3); }); } else shape(c, 'rgba(255,255,255,.16)', 'M-60-56Q-100 10-52 64L52 64Q100 10 60-56Z'); }, { ghost: true, z: 5 });
      const bowl = s.toy(232, 370, 170, 150, c => { line(c, 'rgba(255,255,255,.85)', 5, 'M-60-56Q-100 10-52 64L52 64Q100 10 60-56'); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, -57, 62, 9, 0, 0, 7); c.stroke(); line(c, 'rgba(255,255,255,.75)', 7, 'M-62-8q-6 24 6 42'); }, { still: true, z: 9, voice: sfx.clink });
      const f = s.toy(84, 420, 100, 62, A.fish, { z: 12, home: true, drop: t => {
        if (!t.near(bowl, 85)) return; if (back.frame !== 'wet') { s.no(t, 'It’s bone dry in there.'); return; }
        t.moveHome(232, 385).show('glad'); s.layer(t, 7); s.bits(232, 335, 14, 0x8fdcf5, 170); sfx.pop(.9); s.win(232, 370);
      } });
      const tap = s.toy(300, 208, 92, 84, c => { slab(c, '#a8692a', 4, -10, 42, 22, 5); line(c, '#e8b45c', 18, 'M20 0L-14 0Q-28 2-28 22'); slab(c, '#e8b45c', -6, -26, 10, 22, 4); slab(c, '#ffe3a3', -20, -34, 38, 11, 5); }, { still: true, z: 6, tap: () => { s.bits(tap.x - 28, tap.y + 34, 1, 0x3fb4e6, 5); s.no(tap, 'One drop. That’s all it had.'); } });
      s.asked.water.o.drop = w => {
        if (!w.near(bowl, 95)) return; s.remove(w); back.show('wet').poke(1.6); bowl.poke(1.2); s.bits(232, 330, 22, 0x3fb4e6, 190); s.note('Splash! In you go, fish.');
        const p = sfx.pour(); p.fill(.3); s.after(220, () => p.fill(.8)); s.after(480, () => p.stop());
      };
      if (!calm.matches) s.onTick = (_, t) => { if (f.held || s.won) return; f.turn = Math.sin(t * 9) * .16 * Math.max(0, Math.sin(t * 1.4)); };
    },
  },
  {
    ask: 'Put the heaviest present on the wagon.', hints: ['You can’t tell by looking. Pick each one up.', 'The smallest present is slow and hard to drag. That’s the heavy one.'], aha: 'Small present, big anvil.',
    build(s) {
      s.scenery(c => { fill(c, '#7a55c7'); for (let x = 30; x < 360; x += 46) slab(c, 'rgba(255,255,255,.07)', x, 122, 18, 270); floor(c, '#4a2f86', 392); slab(c, '#e9b27c', 22, 328, 316, 14, 5); slab(c, '#b97a45', 26, 340, 308, 6, 3); });
      const wagon = s.toy(180, 478, 200, 100, c => { line(c, '#5b3a2a', 7, 'M74 10L98-30'); slab(c, '#c93c30', -80, -18, 160, 40, 8); slab(c, '#f0785a', -84, -22, 168, 12, 6); for (const x of [-50, 50]) { oval(c, INK, x, 28, 17); oval(c, '#fff3e2', x, 28, 7); } }, { still: true, z: 6, voice: () => sfx.thud(.2) });
      const box = (x: number, w: number, h: number, a: string, b: string, weight: number, say: string) => s.toy(x, 328 - h / 2, w, h, c => {
        slab(c, a, -w / 2, -h / 2, w, h, 6); slab(c, 'rgba(0,0,0,.12)', w * .3, -h / 2, w * .2, h, [0, 6, 6, 0]); slab(c, b, -w * .09, -h / 2, w * .18, h); slab(c, a, -w / 2 - 2, -h / 2, w + 4, h * .24, 4); slab(c, 'rgba(255,255,255,.2)', -w / 2 - 2, -h / 2, w + 4, h * .24, 4); slab(c, b, -w * .09, -h / 2, w * .18, h * .24);
        c.save(); c.translate(0, -h / 2 + 2); for (const m of [-1, 1]) { oval(c, b, m * w * .13, 0, w * .13, w * .075, m * -.4); } oval(c, a, 0, 0, w * .04); c.restore();
      }, { z: 10, home: true, weight, pad: weight > 3 ? 12 : 4, voice: () => weight > 3 ? sfx.thud(.8) : sfx.touch(), drop: t => {
        const on = Math.abs(t.x - 180) < 95 && t.y > 380; if (weight > 3) { sfx.thud(1); buzz(60); s.shakeCard(260); }
        if (!on) return; if (weight > 3) { t.moveHome(172, 456 - h / 2); wagon.poke(3); s.win(172, 440); } else { wagon.poke(.4); s.no(null, say); }
      } });
      box(70, 84, 120, '#3fb4e6', '#fff3e2', 1, 'Light as a feather. Mostly feathers.'); box(156, 74, 78, '#ffd21f', '#e8322f', 1.15, 'The wagon barely noticed.'); box(224, 42, 42, '#2f9e4f', '#ff9fb8', 4.6, ''); box(293, 80, 98, '#ff7fb4', '#ffd21f', 1.3, 'Bigger than it is heavy.');
    },
  },
  {
    ask: 'Toast is waiting. Open the jam.', hints: ['Don’t believe everything a lid tells you.', 'Turn the lid. Drag around its edge, counterclockwise, a turn and a half.'], aha: 'Lefty loosey. The label was no help at all.',
    build(s) {
      s.scenery(c => { fill(c, '#4aa06c'); c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 9; i += 2) { c.fillRect(12 + i * 42, 122, 42, 430); c.fillRect(0, 122 + i * 42, 360, 42); } });
      s.toy(180, 300, 236, 236, c => { oval(c, 'rgba(10,50,30,.3)', 4, 8, 114); oval(c, '#e6fbf8', 0, 0, 112); oval(c, '#a01734', 0, 0, 100); oval(c, '#c8274a', -4, -5, 90); for (const [x, y, r] of [[-40, -20, 13], [22, -44, 10], [38, 20, 15], [-14, 38, 12], [-56, 28, 8], [4, -6, 9]]) { oval(c, '#e8506e', x, y, r); oval(c, '#ff9fb0', x - 3, y - 3, r * .35); } }, { ghost: true, z: 4 });
      const t = s.toy(82, 490, 84, 96, A.toast, { still: true, z: 8, tap: () => s.note('Toast is getting cold.') });
      let turned = 0, click = 0;
      const lid: Toy = s.toy(180, 300, 232, 232, c => {
        c.fillStyle = '#c9a13a'; c.beginPath(); for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, r = i % 4 < 2 ? 115 : 110; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); oval(c, '#f2cf63', -2, -3, 101); oval(c, '#e3b94a', 0, 0, 88); oval(c, '#fff3e2', 0, 0, 62);
        words(c, '#c93c30', 'PULL', 0, 2, 38, 'title'); line(c, '#c93c30', 4, 'M-30 28h60M-30-26h60'); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 94, 3.7, 4.4); c.stroke();
      }, {
        z: 6, home: true, keepZ: true, rail: () => [180, 300], voice: () => sfx.clink(),
        tap: l => s.no(l, 'It won’t budge.'),
      });
      // The turn is read straight from the finger, not from the lid's own position.
      let prev = NaN, wander = 0; s.onDown = () => { prev = NaN; wander = 0; };
      s.onMove = (x, y, dx, dy) => {
        if (!s.touching(lid)) return; const r = Math.hypot(x - 180, y - 300), a = Math.atan2(y - 300, x - 180); wander += Math.hypot(dx, dy);
        if (r < 22) { prev = NaN; return; } if (Number.isNaN(prev)) { prev = a; return; }
        const d = Phaser.Math.Angle.Wrap(a - prev); prev = a; const was = turned; turned = Math.min(.3, turned + d); lid.turn = turned; lid.angle = turned;
        if (turned === .3 && was < .3) { s.no(null, 'That only made it tighter.'); return; }
        if (Math.abs(turned - click) > .35) { click = turned; sfx.tick(); buzz(6); if (turned < -2) s.note('It’s coming loose.'); }
        if (wander > 150 && Math.abs(turned) < .25) { wander = -1e9; s.no(null, 'Pulling does nothing. So much for the label.'); }
        if (turned < -Math.PI * 3) { s.drop(lid); sfx.cork(); buzz(50); s.layer(lid, 20); lid.o.ghost = true; s.tweens.add({ targets: lid, hx: 286, hy: 474, turn: -14, size: .55, duration: 600, ease: 'Quad.easeOut' }); t.show('glad').poke(2); s.bits(180, 300, 12, 0xc8274a, 160); s.win(180, 300); }
      };
    },
  },
  {
    ask: 'Let the cat have a nap.', hints: ['How do you help someone nap?', 'Take your hands off the screen for a few seconds.'], aha: 'Sometimes doing nothing is exactly right.',
    build(s) {
      s.scenery(c => { fill(c, '#2f7f83'); slab(c, '#256a70', 40, 150, 110, 130, 10); slab(c, '#ffe3a3', 48, 158, 94, 114, 6); line(c, '#256a70', 6, 'M95 158v114M48 214h94'); floor(c, '#c9633f', 420); oval(c, '#f0785a', 180, 455, 150, 42); oval(c, '#ffb48f', 180, 451, 120, 30); });
      const kitty = s.toy(180, 392, 200, 124, A.cat, { still: true, z: 8, frame: 'awake', voice: () => {} });
      s.toy(290, 262, 78, 88, c => { line(c, '#a8692a', 6, 'M-20 36l-8 8M20 36l8 8'); oval(c, '#e8b45c', -18, -28, 13); oval(c, '#e8b45c', 18, -28, 13); oval(c, '#c93c30', 0, 6, 34); oval(c, '#fff3e2', 0, 6, 26); line(c, INK, 4, 'M0-8v14l9 6'); }, { home: true, z: 9, voice: () => { sfx.clink(); s.after(90, sfx.clink); } });
      s.toy(292, 500, 60, 60, c => { oval(c, '#8a45e0', 0, 0, 25); line(c, '#b98af0', 3, 'M-20-10Q0-20 18-14M-24 2Q0-8 24 2M-20 14Q0 4 20 14M-8-23Q-14 0-6 23M8-23Q16 0 8 23'); line(c, '#8a45e0', 3, 'M20 14q14 14-6 14'); }, { z: 9 });
      const btn: Toy = s.toy(76, 498, 92, 62, c => { slab(c, '#0a3b41', -44, 4, 88, 26, 8); oval(c, '#a02a20', 0, 4, 34, 14); oval(c, '#e8322f', 0, -5, 34, 15); words(c, '#fff', 'press', 0, -5, 15); }, { still: true, z: 9, voice: () => { sfx.nope(); } });
      let quiet = 0, z = 0; const zs: Toy[] = [];
      s.onDown = () => { if (quiet > 1.5) s.note(z ? 'So close. You woke it up.' : 'It was just nodding off.'); quiet = -1; z = 0; zs.splice(0).forEach(t => s.remove(t)); if (kitty.frame !== 'awake') kitty.show('awake').poke(1.4); };
      s.onTick = (dt, t) => {
        if (s.won) return; quiet += dt; if (quiet > 2 && kitty.frame === 'awake') kitty.show('asleep').poke(.6);
        if (kitty.frame !== 'awake' && !calm.matches) kitty.stretchX = 1 + Math.sin(t * 2) * .02; if (!calm.matches) btn.size = 1 + Math.sin(t * 3) * .04;
        if (quiet > 3.2 + z * 1.4) { const k = z++; zs.push(s.toy(118 + k * 16, 326 - k * 34, 40, 40, c => words(c, '#fff3e2', 'z', 0, 0, 24 + k * 4, 'title'), { ghost: true, z: 20 }).poke(2)); sfx.tick(); if (z === 5) s.win(180, 380); }
      };
    },
  },
  {
    ask: 'Find two socks that match.', hints: ['Every sock has two sides.', 'Tap a sock to turn it inside out. Yellow with red dots shows up twice.'], aha: 'One of them was just wearing itself inside out.',
    build(s) {
      s.scenery(c => { fill(c, '#7cc6e8'); shape(c, '#5fae52', 'M0 450Q100 410 200 440T360 430V560H0Z'); shape(c, '#4b9443', 'M0 500Q140 470 360 510V560H0Z'); for (const y of [196, 330]) line(c, '#fff3e2', 4, `M0 ${y - 6}Q180 ${y + 14} 360 ${y - 6}`); });
      const looks = [['stripe:#e8322f:#fff3e2', 'plain:#2f9e4f:#2f9e4f'], ['dots:#ffd21f:#e8322f', 'plain:#2566e8:#2566e8'], ['zig:#1fa39a:#fff3e2', 'stripe:#8a45e0:#ffd21f'], ['plain:#ff8a1f:#ff8a1f', 'dots:#ff9fb8:#8e2219'], ['stripe:#17333a:#5fd8ee', 'dots:#ffd21f:#e8322f'], ['zig:#ff7fc4:#8a45e0', 'zig:#8d5636:#ffe3a3']];
      const face = (i: number, k: number) => looks[i][k] + (k ? ':in' : '');
      const all: { t: Toy; i: number; k: number }[] = looks.map((_, i) => {
        const x = 76 + (i % 3) * 102, y = (i < 3 ? 250 : 384), me = { i, k: 0 } as { t: Toy; i: number; k: number };
        me.t = s.toy(x, y, 84, 112, A.sock, { z: 10, home: true, frame: face(i, 0),
          tap: t => { me.k = 1 - me.k; sfx.set(); s.tweens.add({ targets: t, stretchX: 0, duration: 90, yoyo: true, onYoyo: () => t.show(face(me.i, me.k)), onComplete: () => { t.stretchX = 1; t.poke(1); } }); },
          drop: t => { const o = all.find(b => b.t !== t && t.near(b.t, 52)); if (!o) return; if (looks[o.i][o.k] === looks[i][me.k]) { t.moveHome(o.t.hx + 16, o.t.hy + 10); o.t.poke(1.5); s.win(o.t.x, o.t.y); } else s.no(o.t, 'Those two have nothing in common.'); } });
        s.toy(x - 1, y - 50, 12, 26, c => { slab(c, '#e2a86d', -4, -12, 8, 24, 3); slab(c, '#a8692a', -4, -1, 8, 3); }, { ghost: true, z: 11 }); return me;
      });
    },
  },
  {
    ask: 'This flower is parched.', hints: ['That cloud is as dry as a sponge. So where do you fill a sponge?', 'Dip the cloud in the pond, hold it over the flower, and tap to squeeze.'], aha: 'A cloud is a sponge that floats.',
    build(s) {
      s.scenery(c => { fill(c, '#ffc46b'); oval(c, '#ffe3a3', 300, 170, 60); shape(c, '#d98e3f', 'M0 410Q120 370 220 400T360 390V560H0Z'); oval(c, '#b8702c', 104, 484, 92, 40); oval(c, '#2a8fc4', 104, 480, 86, 34); oval(c, '#5fc3e8', 96, 474, 62, 20); line(c, '#e6fbf8', 3, 'M60 470q12-6 24 0M110 486q12-6 24 0'); });
      const f = s.toy(272, 412, 110, 190, A.flower, { still: true, z: 6, frame: 'droop', pad: -10, voice: sfx.touch });
      const rain = (t: Toy) => { for (let i = 0; i < 12; i++) s.after(i * 28, () => s.bits(t.x - 34 + Math.random() * 68, t.y + 30, 1, 0x2a8fc4, 1)); const p = sfx.pour(); p.fill(.7); s.after(380, () => p.stop()); };
      let sips = 0; s.toy(104, 200, 124, 84, A.cloud, { z: 12, frame: 'dry',
        drag: t => { if (t.frame === 'dry' && Math.abs(t.tx - 104) < 85 && t.ty > 440) { t.show('wet').poke(3); sfx.pop(1); buzz(30); s.bits(t.x, t.y + 20, 14, 0x5fc3e8, 150); s.note('Slurp.'); } },
        tap: t => {
          t.poke(3); if (t.frame === 'dry') return s.no(null, 'Pff. Nothing in it.'); rain(t); buzz(25);
          if (Math.abs(t.x - 285) > 62 || t.y > 380) return s.note('Good rain, wrong spot.');
          if (++sips < 2) { f.poke(1); s.note('More, please.'); return; } f.show('up').poke(2.5); s.win(272, 360);
        } });
      s.toy(196, 512, 90, 64, k => { line(k, '#6f8f98', 7, 'M-14-20Q10-40 26-10'); shape(k, '#8fb0b8', 'M-22-18L22-18L28 26L-28 26Z'); line(k, '#8fb0b8', 9, 'M-24 14L-42-14'); oval(k, '#6f8f98', -42, -16, 9, 5, -.6); }, { z: 9, home: true, tap: t => s.no(t, 'Empty. Rusted right through.'), drop: t => { if (t.near(f, 110)) s.no(t, 'Not a drop. There’s a hole in it.'); } });
    },
  },
  {
    ask: 'Pig can’t see a thing in this mirror.', hints: ['Wiping helps. But where is all that steam coming from?', 'Tap the hot tap to turn it off, then wipe the mirror clean.'], aha: 'There you are, handsome.',
    build(s) {
      s.scenery(c => { fill(c, '#2c8c8a'); c.fillStyle = 'rgba(255,255,255,.14)'; for (let y = 122; y < 560; y += 48) c.fillRect(0, y, 360, 3); for (let x = 0; x < 360; x += 48) c.fillRect(x, 122, 3, 440); slab(c, '#a8692a', 42, 140, 276, 218, 26); slab(c, '#e8b45c', 42, 136, 276, 218, 26); slab(c, '#9fdce0', 54, 148, 252, 194, 16); shape(c, 'rgba(255,255,255,.25)', 'M90 148L150 148L80 342L54 342L54 246Z'); });
      const pig = s.toy(180, 262, 140, 130, A.pig, { ghost: true, z: 3, frame: 'front' });
      const el = document.createElement('canvas'); el.width = 252; el.height = 194; const c = el.getContext('2d')!; const mist = (a: number) => { c.fillStyle = `rgba(226,240,240,${a})`; c.beginPath(); c.roundRect(0, 0, 252, 194, 16); c.fill(); }; mist(.97);
      const key = 'hunch-mist'; if (s.textures.exists(key)) s.textures.remove(key); const tex = s.textures.addCanvas(key, el)!, fog = s.add.image(180, 245, key).setDepth(5); s.card.add(fog);
      const cell = Array.from({ length: 80 }, () => 0); let hot = true, tick = 0, told = false;
      const wipe = (x: number, y: number, dx: number, dy: number) => {
        x -= 54; y -= 148; if (x < -20 || y < -20 || x > 272 || y > 214) return; const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
        c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; for (let i = 0; i < n; i++) { const px = x - dx * i / n, py = y - dy * i / n; c.beginPath(); c.arc(px, py, 25, 0, 7); c.fill(); cell.forEach((_, q) => { if (Math.hypot(q % 10 * 25.2 + 12.6 - px, Math.floor(q / 10) * 24.2 + 12 - py) < 27) cell[q] = 1; }); } c.restore(); tex.refresh();
        if (Math.random() < .12) sfx.tick();
        const clear = cell.reduce((a, b) => a + (b > .4 ? 1 : 0), 0) / 80; if (hot && clear > .45 && !told) { told = true; s.note('It keeps steaming up again.'); }
        if (!hot && clear > .8) { c.clearRect(0, 0, 252, 194); tex.refresh(); pig.show('glad').poke(2); s.win(180, 250); }
      };
      s.onDown = (x, y) => wipe(x, y, 0, 0); s.onMove = (x, y, dx, dy) => { if (!s.toys.some(t => s.touching(t))) wipe(x, y, dx, dy); };
      s.toy(104, 478, 130, 120, A.pig, { still: true, z: 12, frame: 'back', voice: sfx.touch, tap: () => s.note('Oink?') });
      s.toy(270, 470, 150, 130, c => { slab(c, '#e9d3b2', -22, 20, 44, 50, 6); shape(c, '#fffaf0', 'M-68-6L68-6Q62 38 24 40L-24 40Q-62 38-68-6Z'); slab(c, '#f0cdb0', -74, -10, 148, 13, 6); line(c, '#b8c7cc', 11, 'M34-14V-46Q34-60 18-60Q4-60 4-48'); }, { still: true, z: 7, voice: sfx.clink });
      const jet = s.brush(8); s.toy(320, 416, 46, 46, k => { slab(k, '#93a6ad', -6, -4, 12, 26, 3); for (let i = 0; i < 4; i++) { oval(k, '#c9d6da', 0, -14, 7, 6); k.save(); k.translate(0, -4); k.rotate(Math.PI / 2); k.translate(0, 4); } for (let i = 0; i < 4; i++) k.restore(); oval(k, '#c9d6da', 0, -4, 17); oval(k, '#e8322f', 0, -4, 8); }, { still: true, z: 9, pad: 12, tap: t => { hot = !hot; t.turn += Math.PI / 2; sfx.set(); sfx.squeak(); s.note(hot ? 'Hot again.' : 'Off it goes.'); } });
      s.onTick = (dt, t) => {
        jet.clear(); if (!hot || s.won) return;
        const w = Math.sin(t * 30) * .8; jet.fillStyle(0x9fe0f2, .95).fillRect(269 - w, 424, 10 + w * 2, 42).fillStyle(0xffffff, .7).fillRect(271, 424, 3, 42);
        tick += dt; if (tick < .12) return; tick = 0; mist(.055); tex.refresh(); cell.forEach((v, i) => { cell[i] = Math.max(0, v - .055); });
        if (!calm.matches && Math.random() < .4) { const p = s.add.image(250 + Math.random() * 50, 450, 'dot').setTint(0xffffff).setAlpha(.5).setScale(.5).setDepth(20); s.card.add(p); s.tweens.add({ targets: p, x: '-=' + Math.random() * 60, y: 340, scale: 1.6, alpha: 0, duration: 1500, onComplete: () => p.destroy() }); }
      };
    },
  },
  {
    ask: 'Blow out all the candles.', hints: ['Swipe across a flame to blow it out. One of them won’t take no for an answer.', 'A flame needs air. Put the glass over the stubborn candle.'], aha: 'No air, no flame. Make a wish.',
    build(s) {
      s.scenery(c => { fill(c, '#5a2f7a'); oval(c, '#7a469c', 180, 290, 150); floor(c, '#381a52', 470); oval(c, '#fff3e2', 180, 474, 158, 22); oval(c, '#e3cdb0', 180, 478, 130, 14); });
      s.toy(180, 418, 270, 112, c => { slab(c, '#a56a41', -128, -34, 256, 84, 16); slab(c, '#8a5230', -128, 4, 256, 12); slab(c, '#ff9fb8', -132, -48, 264, 40, 18); for (let x = -112, i = 0; x < 128; x += 28, i++) slab(c, '#ff9fb8', x - 11, -28, 22, 28 + (i % 3) * 11, 11); for (let i = 0; i < 12; i++) { c.save(); c.translate(-116 + i * 21, -36 + (i % 2) * 11); c.rotate(i); slab(c, ['#ffd21f', '#5fd8ee', '#fff', '#8a45e0'][i % 4], -5, -1.5, 10, 3, 1.5); c.restore(); } }, { still: true, z: 5 });
      interface Fire { x: number; y: number; lit: number; t: Toy; stubborn: boolean; back: number; shut: boolean }
      const fires: Fire[] = [72, 144, 216, 288].map((x, i) => {
        s.toy(x, 344, 18, 62, c => { slab(c, ['#ffd21f', '#5fd8ee', '#ffd21f', '#5fd8ee'][i], -7, -28, 14, 58, 5); A.inside(c, 'M-7-28h14v58h-14Z', () => { for (let y = -30; y < 30; y += 18) line(c, '#fff', 5, `M-12 ${y + 10}L12 ${y}`); }); line(c, INK, 3, 'M0-28v-6'); }, { ghost: true, z: 6 });
        const t = s.toy(x, 292, 30, 46, c => { shape(c, '#ff8a1f', 'M0-22Q16-2 13 9Q9 21 0 21Q-9 21-13 9Q-16-2 0-22Z'); shape(c, '#ffe066', 'M0-7Q8 5 7 11Q4 18 0 18Q-4 18-7 11Q-8 5 0-7Z'); }, { still: true, z: 7, voice: () => {}, tap: f => s.no(f, 'Ow. Hot.') });
        return { x, y: 292, lit: 1, t, stubborn: i === 2, back: 0, shut: false };
      });
      const smoke = (x: number) => { const p = s.add.image(x, 286, 'dot').setTint(0xcbb8da).setScale(.4).setAlpha(.7).setDepth(20); s.card.add(p); s.tweens.add({ targets: p, y: 226, x: x + 12, scale: 1.1, alpha: 0, duration: 900, onComplete: () => p.destroy() }); };
      const check = () => { const f = fires.find(q => q.stubborn)!; if (f.shut && fires.every(q => !q.lit)) s.win(180, 300); };
      const out = (f: Fire) => { f.lit = 0; f.back = f.stubborn && !f.shut ? 1.1 : 0; smoke(f.x); sfx.pop(.15); buzz(10); s.after(30, check); };
      let relit = 0; s.onMove = (x, y, dx, dy) => { if (s.touching(glass) || Math.hypot(dx, dy) < 3) return; for (const f of fires) if (f.lit === 1 && !f.shut && Math.abs(y - f.y) < 46 && (Math.abs(x - f.x) < 16 || (x - f.x) * (x - dx - f.x) < 0)) { f.t.poke(2); out(f); } };
      const glass: Toy = s.toy(180, 190, 62, 128, c => { slab(c, 'rgba(255,255,255,.2)', -28, -60, 56, 120, [16, 16, 4, 4]); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.roundRect(-28, -60, 56, 120, [16, 16, 4, 4]); c.stroke(); line(c, 'rgba(255,255,255,.8)', 5, 'M-17-42v50'); }, { z: 14, voice: sfx.clink, grab: () => fires.forEach(f => { if (f.shut) { f.shut = false; if (f.stubborn && !f.lit) f.back = .8; } }), drop: t => {
        const f = fires.find(q => Math.abs(q.x - t.x) < 34 && t.y > 215 && t.y < 400); if (!f) return; t.moveHome(f.x, 316); sfx.clink(); f.shut = true; f.back = 0; s.tweens.add({ targets: f.t, size: .15, duration: 900, onComplete: () => { if (f.shut) { if (f.lit) out(f); check(); } else if (f.lit) f.t.size = 1; } });
      } });
      s.onTick = (dt, t) => fires.forEach((f, i) => {
        f.t.img.setVisible(!!f.lit); if (!f.shut && f.lit) f.t.size = 1; f.t.stretchX = 1 + Math.sin(t * 11 + i * 2) * .1; f.t.turn = Math.sin(t * 5 + i) * .08;
        if (f.back && !f.shut && !s.won) { f.back -= dt; if (f.back <= 0) { f.back = 0; f.lit = 1; f.t.size = 1; f.t.poke(3); sfx.tick(); if (++relit === 1) s.note('Oh. That one came back.'); if (relit === 3) s.note('Huffing isn’t going to do it.'); } }
      });
    },
  },
  {
    ask: 'Make the biggest number you can.', hints: ['Putting them in order gets you 861. There’s a bigger one.', 'Tap the 6 to spin it into a 9, then make 981.'], aha: 'Nobody said which way up.',
    build(s) {
      s.scenery(c => { fill(c, '#e2553f'); oval(c, '#ea6f55', 180, 320, 150); slab(c, '#9c2f2a', 36, 236, 288, 142, 22); for (const x of [84, 180, 276]) slab(c, '#7d2224', x - 40, 250, 80, 114, 14); });
      const slot = [84, 180, 276], tiles: { t: Toy; n: string; up: boolean }[] = [];
      const check = () => { const v = [...tiles].sort((a, b) => a.t.hx - b.t.hx).map(q => q.n === '6' ? q.up ? '6' : '9' : q.n).join(''); if (v === '981') s.after(200, () => s.win(180, 306)); else if (v === '861') s.note('861. Big, but not the biggest.'); else s.note(v + '.'); };
      ['1', '8', '6'].forEach((n, i) => {
        const me = { n, up: true } as { t: Toy; n: string; up: boolean };
        me.t = s.toy(slot[i], 306, 78, 112, c => { slab(c, '#d9bf95', -36, -51, 72, 106, 14); slab(c, '#fff3e2', -36, -54, 72, 104, 14); words(c, INK, n, 0, 1, 74); }, { z: 10, home: true, tap: t => { t.turn += Math.PI; me.up = !me.up; sfx.set(); check(); }, drop: t => {
          const k = slot.reduce((b, x) => Math.abs(x - t.x) < Math.abs(b - t.x) ? x : b), o = tiles.find(q => q.t.hx === k)!; if (o.t === t || t.y > 460) return; o.t.moveHome(t.hx, 306); t.moveHome(k, 306); check();
        } }); tiles.push(me);
      });
    },
  },
  {
    ask: 'Pull out the longest worm.', hints: ['You only see the ends of them. Give each one a good pull.', 'It’s the shy one in the middle. Keep dragging it around until it’s all out.'], aha: 'The shy one had the most to hide.',
    build(s) {
      s.scenery(c => { fill(c, '#8ed0f0'); oval(c, '#fff', 80, 180, 40, 16); oval(c, '#fff', 110, 170, 30, 18); oval(c, '#fff', 290, 210, 34, 13); });
      s.scenery(c => { shape(c, '#6b4028', 'M0 440H360V560H0Z'); slab(c, '#5fae52', 0, 430, 360, 20); for (let x = 16; x < 350; x += 13) shape(c, '#5fae52', `M${x - 6} 434L${x + x % 5 - 2} ${420 - x % 7}L${x + 6} 434Z`); for (const [x, y, r] of [[60, 490, 9], [150, 520, 6], [240, 480, 7], [310, 515, 10]]) oval(c, '#8a5838', x, y, r, r * .7); for (const x of [84, 180, 276]) oval(c, '#3d2215', x, 446, 26, 9); }, 7);
      const g = s.brush(8);
      const worms = [{ x: 84, len: 150, up: 84, col: 0xff8fa6, css: '#ff8fa6' }, { x: 180, len: 780, up: 24, col: 0xc68af0, css: '#c68af0' }, { x: 276, len: 108, up: 62, col: 0xffa63d, css: '#ffa63d' }].map(w => {
        const path = Array.from({ length: Math.ceil(w.up / 4) + 1 }, (_, i) => ({ x: w.x + Math.sin(i * .5) * 3, y: 446 - i * 4 }));
        const me = { ...w, path, out: false, t: null as unknown as Toy, told: 0 };
        me.t = s.toy(path[path.length - 1].x, path[path.length - 1].y, 40, 40, c => { oval(c, w.css, 0, 0, 16); A.eyes(c, 0, -3, 6, 3.4); A.mouth(c, 0, 6, 4, 4, INK, 2); }, { z: 12, pad: 12, voice: sfx.touch }); return me;
      });
      const long = (p: { x: number; y: number }[]) => { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return d; };
      s.onTick = () => {
        g.clear();
        for (const w of worms) {
          const h = w.path[w.path.length - 1], d = Math.hypot(w.t.x - h.x, w.t.y - h.y);
          if (d > 4) { const n = Math.ceil(d / 5); for (let i = 1; i <= n; i++) w.path.push({ x: h.x + (w.t.x - h.x) * i / n, y: h.y + (w.t.y - h.y) * i / n }); let l = long(w.path);
            if (l > w.len) { if (!w.out) { w.out = true; sfx.cork(); buzz(30); s.bits(w.x, 440, 10, 0x6b4028, 160); if (w.len > 300) s.win(w.t.x, w.t.y); else s.note('That’s all of it? What a short worm.'); } while (l > w.len && w.path.length > 2) { l -= Math.hypot(w.path[1].x - w.path[0].x, w.path[1].y - w.path[0].y); w.path.shift(); } }
            else if (l > 330 + w.told * 190) { w.told++; s.note(['There’s more?', 'Still going.', 'This is a lot of worm.'][w.told - 1] ?? ''); }
            if (w.t.held && Math.random() < .12) sfx.tick();
          }
          g.fillStyle(w.col, 1); w.path.forEach(p => g.fillCircle(p.x, p.y, 12)); g.fillStyle(0xffffff, .28); w.path.forEach((p, i) => { if ((w.path.length - i) % 6 === 3) g.fillCircle(p.x, p.y, 7); });
        }
      };
      s.scenery(c => { slab(c, '#5fae52', 58, 446, 54, 12, 6); slab(c, '#5fae52', 154, 446, 54, 12, 6); slab(c, '#5fae52', 250, 446, 54, 12, 6); }, 9);
    },
  },
  {
    ask: 'Where is the mouse hiding?', hints: ['It isn’t in the picture. But whose tail is that at the edge?', 'Slide the whole card out of the way. Drag it by an empty bit of wall.'], aha: 'Behind the scenes, as usual.',
    build(s) {
      s.cardFree = true;
      s.scenery(c => { fill(c, '#f2b134'); for (let x = 12; x < 360; x += 56) slab(c, '#e9a01c', x, 122, 26, 300); floor(c, '#7a4128', 420); slab(c, '#fff3e2', 0, 410, 360, 12); oval(c, '#2c8c8a', 180, 500, 140, 30); slab(c, '#a8692a', 206, 156, 104, 80, 6); slab(c, '#bfe3ee', 214, 164, 88, 64, 3); shape(c, '#2f9e4f', 'M214 228L240 190L262 212L280 196L302 228Z'); });
      const m = s.paintImage(150, 110, A.mouse).setPosition(282, 300); s.behind.add(m);
      const tail = s.toy(362, 334, 40, 34, c => line(c, '#e87f98', 6, 'M-18 6Q-4 14 2 2Q6-10 15-6'), { still: true, z: 0, pad: 10, voice: sfx.squeak, tap: () => s.note('Squeak! That came from somewhere.') }); s.card.moveTo(tail.img, 0); tail.z = 1;
      const look = (say: string) => (t: Toy) => { if (Math.hypot(t.x - t.hx, t.y - t.hy) < 200) s.note(say); };
      s.toy(108, 372, 170, 100, c => { slab(c, '#c93c50', -78, -44, 156, 74, 22); slab(c, '#a92a42', -84, -8, 34, 50, 14); slab(c, '#a92a42', 50, -8, 34, 50, 14); slab(c, '#e0566a', -50, 2, 100, 28, 8); slab(c, '#5b3a2a', -70, 40, 10, 9); slab(c, '#5b3a2a', 60, 40, 10, 9); }, { z: 8, weight: 1.8, grab: look('Nobody behind the sofa.') });
      s.toy(270, 388, 76, 74, c => { slab(c, '#e2a86d', -34, -22, 68, 56, 4); slab(c, '#b97a45', -34, -22, 68, 12, 4); slab(c, '#c98a4f', -7, -22, 14, 56); }, { z: 9, grab: look('The box is empty.') });
      s.toy(196, 478, 74, 56, c => { shape(c, '#ffd21f', 'M-32 18L-32-4L26-22Q34-8 32 18Z'); shape(c, '#ffe88a', 'M-32-4L26-22L30-8L-32 2Z'); for (const [x, y, r] of [[-14, 10, 5], [8, 4, 7], [22, 12, 4]]) oval(c, '#e0a800', x, y, r); }, { z: 12, tap: () => s.note('Untouched. It must be close.') });
      s.toy(76, 486, 66, 66, c => { shape(c, '#3a55b0', 'M-24-30L4-30L4 4Q30 6 30 26L-24 26Z'); slab(c, INK, -26, 22, 58, 8, 3); slab(c, '#8aa0ea', -26, -32, 32, 9, 4); }, { z: 12, grab: look('Only a boot. And a smell.') });
      s.onTick = (_, t) => { tail.turn = Math.sin(t * 4) * .2; if (!s.won && (s.cardX < -118 || s.cardX > 262 || Math.abs(s.cardY) > 235)) { s.slideCard(s.cardX < 0 ? -150 : s.cardX, s.cardX < 0 ? 0 : s.cardY); tail.img.setVisible(false); sfx.squeak(); s.win(272, 300); if (!calm.matches) s.tweens.add({ targets: m, y: 286, duration: 140, yoyo: true, repeat: 3 }); } };
    },
  },
  {
    ask: 'Fries need ketchup.', hints: ['Which end does it come out of?', 'Tap the bottle to flip it, hold it over the fries, and shake it up and down.'], aha: 'None comes, and then the lot comes.',
    build(s) {
      s.scenery(c => { fill(c, '#5fb8c9'); c.fillStyle = 'rgba(255,255,255,.2)'; for (let x = 12; x < 360; x += 40) c.fillRect(x, 122, 20, 330); floor(c, '#c9d9d4', 440); slab(c, '#a9beb8', 0, 440, 360, 8); });
      const fries = s.toy(250, 436, 130, 130, c => { for (let i = 0; i < 11; i++) { c.save(); c.translate(-44 + i * 9, -14 + (i % 3) * 5); c.rotate((i - 5) * .05); slab(c, i % 2 ? '#ffd35c' : '#f2b134', -5, -42, 11, 74, 2); c.restore(); } shape(c, '#e8322f', 'M-56-14Q0 14 56-14L42 58L-42 58Z'); shape(c, '#fff', 'M-34 0Q0 12 34 0L26 40Q0 48-26 40Z'); A.eyes(c, 0, 18, 11, 4); A.mouth(c, 0, 27, 6, 5); }, { still: true, z: 6 });
      let shakes = 0, way = 0, run = 0, blobs = 0;
      s.toy(96, 350, 70, 176, c => { slab(c, '#fff3e2', -12, -84, 24, 26, 5); slab(c, '#d9c4a0', -12, -66, 24, 5); shape(c, '#d3281f', 'M-13-58L13-58Q14-42 26-28Q32-20 32-6L32 70Q32 82 20 82L-20 82Q-32 82-32 70L-32-6Q-32-20-26-28Q-14-42-13-58Z'); slab(c, '#fff3e2', -32, 0, 64, 48, 0); words(c, '#c93c30', 'ketchup', 0, 25, 14); shine(c, -19, -12, 4, 14, .1); }, { z: 14,
        tap: t => { t.turn = t.turn ? 0 : Math.PI; sfx.set(); s.note(t.turn ? 'Nothing. It’s all stuck at the far end.' : ''); },
        drag: (t, _, dy) => {
          if (Math.abs(dy) < 1) return; const d = Math.sign(dy); if (d === way) { run += Math.abs(dy); return; } if (run > 14) { shakes++; sfx.tick(); buzz(8); } way = d; run = 0;
          if (!t.turn) { if (shakes === 6) s.note('The lid’s at the top. Physics says no.'); return; }
          if (Math.abs(t.tx - 250) > 62) { if (shakes > 5) { shakes = 2; s.note('Aim for the fries.'); } return; }
          if (shakes < 5) return; shakes = 1; const k = blobs++; sfx.pop(1); buzz(40); t.poke(3);
          const blob = s.toy(t.x, t.y + 90, 80, 44, c => { shape(c, '#b81c15', 'M-34 8Q-38-12-14-12Q0-24 16-12Q38-12 34 8Q28 20 16 10Q10 24 0 12Q-10 24-18 10Q-28 18-34 8Z'); oval(c, 'rgba(255,255,255,.5)', -12, -5, 7, 3); }, { ghost: true, z: 7 + k }); blob.size = .5; blob.moveHome(250 + [-18, 20, 0][k], 380 + [6, 4, -8][k]); s.tweens.add({ targets: blob, size: [.7, .8, 1.15][k], duration: 200 }); s.after(220, () => { fries.poke(1.5); blob.poke(2); sfx.thud(.2); });
          if (k === 2) s.after(260, () => s.win(250, 390)); else s.note(['Glop.', 'A bit more.'][k]);
          if (k === 2) { s.drop(t); t.moveHome(250, 268); }
        } });
    },
  },
  {
    ask: 'Bear eats at 12. Make it lunchtime.', hints: ['That clock hand is rusted solid. What else could move?', 'Swap the numbers. Drag the 12 to where the hand is pointing.'], aha: 'If the hand won’t go to 12, bring 12 to the hand.',
    build(s) {
      s.scenery(c => { fill(c, '#e8c15a'); for (let y = 130; y < 420; y += 44) for (let x = 20 + (y % 88 ? 0 : 22); x < 360; x += 44) oval(c, '#dfb241', x, y, 5); floor(c, '#9b3d2e', 462); slab(c, '#c4523d', 0, 456, 360, 16); });
      s.toy(180, 252, 236, 236, c => { oval(c, 'rgba(90,50,10,.25)', 3, 7, 114); oval(c, '#1d6f74', 0, 0, 114); oval(c, '#fffaf0', 0, 0, 102); }, { ghost: true, z: 3 });
      const at = (n: number) => ({ x: 180 + Math.sin(n * Math.PI / 6) * 82, y: 252 - Math.cos(n * Math.PI / 6) * 82 }), nums: { n: number; k: number; t: Toy }[] = [];
      const hand: Toy = s.toy(180, 252, 128, 128, c => { c.rotate(4 * Math.PI / 6); line(c, '#c93c30', 8, 'M0 12V-40'); shape(c, '#c93c30', 'M-10-38L0-58L10-38Z'); oval(c, INK, 0, 0, 9); oval(c, '#b8702c', 2, -2, 4); }, { home: true, z: 5, pad: -26, rail: () => [180, 252], tap: () => s.no(hand, 'Creak. Rusted stuck.'), drop: () => s.no(hand, 'Creak. It won’t turn.') });
      const b = s.toy(180, 476, 130, 130, A.bear, { still: true, z: 9, voice: () => sfx.thud(.2), tap: () => s.note('A tummy rumbles.') });
      for (let n = 1; n <= 12; n++) {
        const p = at(n), me = { n, k: n } as { n: number; k: number; t: Toy };
        me.t = s.toy(p.x, p.y, 34, 34, c => words(c, INK, String(n), 0, 1, 25), { z: 10, home: true, pad: 3, drop: t => {
          const o = nums.find(q => q !== me && t.near({ x: q.t.hx, y: q.t.hy }, 26)); if (!o) return; const k = o.k; o.k = me.k; me.k = k; for (const q of [o, me]) { const w = at(q.k); q.t.moveHome(w.x, w.y).poke(1); } sfx.clink();
          if (nums.find(q => q.k === 4)!.n === 12) { b.show('fed').poke(2.5); s.win(180, 440); } else s.note('It’s ' + nums.find(q => q.k === 4)!.n + ' o’clock, then.');
        } }); nums.push(me);
      }
    },
  },
  {
    ask: 'Free the frozen duck.', hints: ['Smashing won’t do it. Ice wants something warm.', 'Your finger is warm. Hold it on the ice and rub.'], aha: 'You have a warm touch.',
    build(s) {
      s.scenery(c => { fill(c, '#a9dcef'); shape(c, '#c9ecf7', 'M0 330L70 230L130 320L210 200L300 330L360 270V480H0Z'); floor(c, '#eefafd', 430); oval(c, '#cfeaf3', 180, 462, 130, 20); });
      const pool = s.toy(180, 462, 230, 40, c => { oval(c, '#5fc3e8', 0, 0, 110, 17); oval(c, '#a5e2f6', -10, -3, 80, 10); }, { ghost: true, z: 4 }); pool.size = .01;
      const d = s.toy(180, 360, 130, 130, c => { c.scale(1.3, 1.3); A.duck(c); }, { ghost: true, z: 5 });
      let heat = 0, told = 0;
      const ice: Toy = s.toy(180, 350, 196, 206, c => { shape(c, 'rgba(150,215,245,.45)', 'M-84-88Q-90-98-70-98L66-94Q90-94 90-74L94 84Q94 100 76 100L-78 100Q-96 100-94 80Z'); shape(c, 'rgba(255,255,255,.35)', 'M-84-88Q-90-98-70-98L66-94Q90-94 90-74L62-62L-60-64Z'); line(c, 'rgba(255,255,255,.85)', 5, 'M-72-40v60M-72 36v12M40 60l22-26M56 66l14-16'); line(c, 'rgba(255,255,255,.7)', 3, 'M-30-90l14 22l-8 14M70-10l-16 10l4 16'); }, { still: true, z: 7, voice: sfx.clink, grab: () => { if (!told++) s.note('Brr. Is it getting a bit wet?'); } });
      const tool = (x: number, w: number, h: number, draw: (c: A.C) => void, say: string, tap: string) => s.toy(x, 508, w, h, draw, { z: 12, home: true, tap: t => s.no(t, tap), drop: t => { if (t.near(ice, 125)) { sfx.clink(); sfx.thud(.6); s.shakeCard(180); s.no(ice, say); } } });
      tool(82, 96, 56, c => { c.rotate(-.25); slab(c, '#b97a45', -40, -5, 74, 12, 5); slab(c, '#5f7580', 16, -22, 26, 44, 5); slab(c, '#8fa5af', 16, -22, 26, 12, 5); }, 'Clang. Not a scratch.', 'A hammer. Very loud, not very gentle.');
      tool(276, 96, 60, c => { line(c, INK, 4, 'M4 22q-10 10-26 4t-20-8'); slab(c, '#d9508a', -4, 0, 18, 28, 6); slab(c, '#ff7fb4', -26, -24, 56, 30, 15); slab(c, '#8e2a58', -42, -20, 20, 22, 4); }, 'Click. It isn’t plugged in.', 'There’s nowhere to plug it in.');
      s.onMove = (_x, _y, dx, dy) => { if (s.touching(ice)) heat += Math.min(16, Math.hypot(dx, dy)) * .0011; };
      let drip = 0; s.onTick = dt => {
        if (s.won) return; if (s.touching(ice)) { heat += dt * .22; drip += dt; if (drip > .3) { drip = 0; s.bits(180 + (Math.random() - .5) * 150 * ice.size, 400, 1, 0x5fc3e8, 8); sfx.pop(.1 + Math.random() * .3); buzz(5); } }
        ice.size = 1 - heat * .38; ice.hy = 350 + heat * 36; ice.img.setAlpha(1 - heat * .5); pool.size = clamp(heat, .01, 1);
        if (heat >= 1) { s.drop(ice); ice.img.setVisible(false); s.bits(180, 380, 18, 0xa5e2f6, 180); d.poke(3); sfx.squeak(); s.win(180, 350); }
      };
    },
  },
  {
    ask: 'Give Hedgehog the balloon.', hints: ['Balloons and spikes don’t mix. Is there something soft around?', 'Stick the three marshmallows on Hedgehog’s spikes first.'], aha: 'Padded, and ready for a party.',
    build(s) {
      s.scenery(c => { fill(c, '#79c9a2'); oval(c, '#96dab7', 90, 250, 90); oval(c, '#96dab7', 280, 200, 70); floor(c, '#3f8f6a', 440); oval(c, '#33795a', 190, 454, 110, 13); });
      const h = s.toy(190, 396, 190, 130, A.hedgehog, { still: true, z: 8, pad: -4, tap: () => s.no(h, 'Prickly.') }); let soft = 0, pops = 0;
      const cols = ['#e8322f', '#2566e8', '#ffd21f', '#8a45e0']; let busy = false;
      s.toy(84, 210, 78, 130, (c, f) => { line(c, '#fff3e2', 2.5, 'M0 14Q8 34 0 48T2 64'); shape(c, f, 'M0 14Q-34-6-34-32Q-34-62 0-62Q34-62 34-32Q34-6 0 14ZM-6 19L6 19L0 10Z'); shine(c, -13, -42, 8, 12, .5); }, { z: 20, home: true, frame: cols[0], voice: () => sfx.squeak(), drag: t => meet(t) });
      const meet = (t: Toy) => {
        if (busy || s.won || Math.abs(t.tx - 200) > 92 || t.ty < 300) return;
        if (soft === 3) { s.drop(t); t.moveHome(128, 338); h.show('glad').poke(2); s.win(170, 330); return; }
        busy = true; s.drop(t); sfx.pop(1); buzz(50); s.ring(t.x, t.y - 20, 34); s.bits(t.x, t.y - 20, 12, parseInt(t.frame.slice(1), 16), 160); h.poke(1); t.size = 0; s.note(soft ? 'Pop. ' + (3 - soft) + ' still sharp.' : ['Pop. Oh dear.', 'Pop. Those spikes…', 'Pop. We have plenty.'][pops % 3]);
        t.show(cols[++pops % 4]); s.after(650, () => { t.jump(84, 210); s.tweens.add({ targets: t, size: 1, duration: 600, ease: 'Back.easeOut', onComplete: () => { busy = false; } }); });
      };
      const spots = [[170, 347], [214, 333], [257, 352]];
      for (const x of [186, 240, 294]) { let on = false; s.toy(x, 504, 46, 42, c => { slab(c, '#e8cdd2', -19, -13, 38, 31, 11); slab(c, '#fff7f5', -19, -17, 38, 30, 11); oval(c, '#fff', 0, -11, 18, 7); }, { z: 14, home: true, drop: t => { if (on || Math.abs(t.x - 205) > 95 || t.y < 285 || t.y > 455) return; on = true; const [a, b2] = spots[soft++]; t.moveHome(a, b2).poke(2); t.o.ghost = true; h.poke(.8); sfx.pop(.7); s.note(['Squish.', 'Softer already.', 'Not a spike in sight.'][soft - 1]); } }); }
    },
  },
  {
    ask: 'Pop every last bubble.', hints: ['Swipe across the wrap to pop it. Then count again.', 'There’s one more in the question. Look at the full stop.'], aha: 'And that’s the end. Full stop.',
    build(s) {
      s.scenery(c => { fill(c, '#2c7f9c'); slab(c, 'rgba(255,255,255,.16)', 20, 130, 320, 410, 12); });
      let left = 0; const all: Toy[] = [], burst = (t: Toy) => { if (t.frame === 'flat') return; t.show('flat').poke(1.5); s.pop(t.x, t.y, 22); if (!--left) s.after(500, () => s.note('Every last one? Are you sure?')); };
      for (let r = 0; r < 8; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { left++; all.push(s.toy(47 + c * 53 + (r % 2 ? 27 : 0), 160 + r * 50, 50, 50, wrap, { still: true, z: 8, pad: 0, voice: () => {}, grab: burst })); }
      s.onMove = (x, y) => all.forEach(b => { if (b.hits(x, y)) burst(b); });
      const w = s.asked['.'], at = { x: w.x + 4, y: w.y + 6 }; s.remove(w);
      const dot = s.toy(at.x, at.y, 14, 14, c => { oval(c, '#1f7f92', 0, 0, 6.5); oval(c, '#7fd6e0', -.5, -.8, 4.8); oval(c, '#fff', -2, -2.4, 1.7); }, { still: true, z: 41, pad: 12, voice: () => {}, grab: t => { s.pop(t.x, t.y, 12); if (left) { t.size = 0; s.note('Oh, well spotted. ' + left + ' to go.'); } t.size = 0; check(); } });
      const check = () => { if (!left && !dot.size) s.win(180, 330); }; s.onTick = () => { if (!s.won) check(); };
    },
  },
];

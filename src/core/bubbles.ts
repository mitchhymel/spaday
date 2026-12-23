// Soap bubbles, used by the foam on the home screen and by the ones that float up after a level.
import Phaser from 'phaser';
import { sfx, buzz } from './feel.ts';
const TAU = Math.PI * 2;
export const BUBBLE = 64;          // radius inside the 'bubble' texture, before pixel density

export function paint(scene: Phaser.Scene, key: string, w: number, h: number, scale: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = Math.ceil(w * scale); el.height = Math.ceil(h * scale);
  const c = el.getContext('2d')!; c.scale(scale, scale); draw(c);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, el);
}
export function makeBubbleTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('bubble')) return;
  const S = BUBBLE * 2 + 4;
  paint(scene, 'bubble', S, S, 1, c => {
    c.translate(S / 2, S / 2); const r = BUBBLE;
    const g = c.createRadialGradient(-r * .25, -r * .3, r * .1, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,.66)'); g.addColorStop(.6, 'rgba(226,246,244,.56)');
    g.addColorStop(.86, 'rgba(255,205,214,.8)'); g.addColorStop(1, 'rgba(255,255,255,.96)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,112,118,.5)'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = r * .13; c.beginPath(); c.arc(0, 0, r * .7, 3.5, 4.45); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(r * .42, r * .44, r * .08, 0, TAU); c.fill();
  });
  paint(scene, 'ring', S, S, 1, c => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(S / 2, S / 2, BUBBLE - 3, 0, TAU); c.stroke(); });
  paint(scene, 'dot', 16, 16, 2, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(8, 8, 7.5, 0, TAU); c.fill(); });
}
export function ringOut(scene: Phaser.Scene, x: number, y: number, r: number, depth: number, tint = 0xffffff) {
  const k = r / BUBBLE, ring = scene.add.image(x, y, 'ring').setScale(k).setDepth(depth).setTint(tint);
  scene.tweens.add({ targets: ring, scale: k * 1.45, alpha: 0, duration: 230, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
}
export class Popper {
  private drops: Phaser.GameObjects.Particles.ParticleEmitter;
  private scene: Phaser.Scene;
  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.drops = scene.add.particles(0, 0, 'dot', { emitting: false, speed: { min: 60, max: 190 }, lifespan: { min: 260, max: 480 }, scale: { start: .16, end: 0 }, gravityY: 420 }).setDepth(depth);
  }
  pop(x: number, y: number, r: number) {
    ringOut(this.scene, x, y, r, this.drops.depth); this.drops.explode(6 + Math.round(r / 5), x, y); sfx.pop(Math.min(1, r / 42)); buzz(12);
  }
}

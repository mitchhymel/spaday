// One dinosaur on screen: legs that swing, a body that bobs, and a snap forward when it bites.
import Phaser from 'phaser';
import { paint } from '../../core/bubbles.ts';
import { density } from '../../core/view.ts';
import { RIGS, drawBody, drawLeg, drawWing } from './art.ts';
import type { Kind } from './data.ts';

type Pic = Phaser.GameObjects.Image;
const PAD = 5;
function textures(scene: Phaser.Scene, key: string, kind: Kind, coat: string[], size: number) {
  if (scene.textures.exists(key + 'body')) return; const r = RIGS[kind], [l, t, rt, b] = r.box, k = Math.min(3, Math.max(.8, size * density() * 1.15));
  for (const asleep of [false, true]) paint(scene, key + (asleep ? 'zz' : 'body'), rt - l + PAD * 2, b - t + PAD * 2, k, c => { c.translate(PAD - l, PAD - t); drawBody(c, kind, coat, asleep); });
  for (const far of [true, false]) {
    const leg = r.legs.find(o => o.far === far); if (leg) paint(scene, key + far, 70, -leg.y + 24, k, c => { c.translate(35, 20); drawLeg(c, leg, coat); });
    if (r.fly) paint(scene, key + far, 80, 80, k, c => { c.translate(56, 74); drawWing(c, coat, far); });
  }
}
export class DinoView {
  box: Phaser.GameObjects.Container; kind: Kind; size: number; squash = 0; lean = 0; asleep = false;
  private rig: Phaser.GameObjects.Container; private body: Pic; private legs: { img: Pic; y: number; far: boolean; n: number }[] = []; private key: string; private phase = Math.random() * 6; private turn = 1; private tk: number;
  constructor(scene: Phaser.Scene, key: string, kind: Kind, coat: string[], size: number) {
    this.key = key; this.kind = kind; this.size = size; textures(scene, key, kind, coat, size); const r = RIGS[kind], [l, t, rt, b] = r.box, w = rt - l + PAD * 2, h = b - t + PAD * 2; this.tk = w / scene.textures.get(key + 'body').getSourceImage().width;
    this.body = scene.add.image(0, 0, key + 'body').setOrigin((PAD - l) / w, (PAD - t) / h).setScale(this.tk);
    const limb = (far: boolean, x: number, y: number, n: number) => { const img = scene.add.image(x, y, key + far).setScale(this.tk); if (r.fly) img.setOrigin(56 / 80, 74 / 80); else img.setOrigin(.5, 20 / (-y + 24)); this.legs.push({ img, y, far, n }); return img; };
    const far = r.fly ? [limb(true, 8, -50, 0)] : r.legs.filter(o => o.far).map((o, i) => limb(true, o.x, o.y, i)), near = r.fly ? [limb(false, -2, -50, 0)] : r.legs.filter(o => !o.far).map((o, i) => limb(false, o.x, o.y, i));
    this.rig = scene.add.container(0, 0, [...far, this.body, ...near]);
    const wide = (r.fly ? 62 : (rt - l) * .56) * size; this.box = scene.add.container(0, 0, [scene.add.image(0, 2, 'cl-shadow').setDisplaySize(wide, wide * .3), this.rig]);
  }
  setAsleep(v: boolean) { if (v !== this.asleep) { this.asleep = v; this.body.setTexture(this.key + (v ? 'zz' : 'body')); } }
  /** lunge runs 1 to 0 after a bite; rear is how far through winding up a bump it is. */
  pose(dt: number, x: number, y: number, face: number, moving: number, lunge = 0, rear = 0) {
    const s = this.size, fly = !!RIGS[this.kind].fly, two = !!RIGS[this.kind].legs[0]?.two; this.phase += dt * (fly ? 7 + moving * 7 : moving * (two ? 15 : 13) / Math.sqrt(s + .3)); this.squash = Math.max(0, this.squash - dt * 6); this.turn += (face - this.turn) * Math.min(1, dt * 15);
    const swing = Math.sin(this.phase), snap = Math.sin(lunge * Math.PI), idle = moving ? 0 : Math.sin(this.phase * .2 + performance.now() / 420) * .012;
    this.legs.forEach(l => { if (fly) { l.img.setScale(this.tk, this.tk * (.25 + .85 * (.5 + .5 * Math.sin(this.phase + (l.far ? .3 : 0))))); } else l.img.setRotation(moving ? swing * .62 * ((l.n + (l.far ? 1 : 0)) % 2 ? 1 : -1) * Math.min(1, moving + .2) : 0); });
    this.body.setPosition(0, fly ? 0 : -Math.abs(swing) * 4 * moving).setRotation((two ? swing * .035 * moving : 0) + snap * .16 - rear * .2 + this.lean);
    this.rig.setPosition(this.turn * snap * 15 * Math.sqrt(s) - this.turn * rear * 9, fly ? -16 - Math.sin(this.phase * .5) * 5 : 0).setScale(this.turn * s * (1 + this.squash * .13), s * (1 + idle - this.squash * .17 + rear * .05));
    this.box.setPosition(x, y).setDepth(y); return this;
  }
  destroy() { this.box.destroy(); }
}

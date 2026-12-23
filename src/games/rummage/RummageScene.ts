// Rummage: a crowded little scene to look around, poke at and find things in.
import Phaser from 'phaser';
import { ringOut, makeBubbleTextures } from '../../core/bubbles.ts';
import { buzz, sfx } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { density } from '../../core/view.ts';
import { ITEMS, ITEM_BOX, KINDS, drawItem, type Kind } from './items.ts';
import * as L from './logic.ts';
import { picture, speckle, Pen, type Box } from './pen.ts';
import { HIGH, PLACES, WIDE, type Place } from './places.ts';
import { PROPS, type Cover, type Prop, type PropName } from './props.ts';
import { creak, lift, touch, type Feel } from './sounds.ts';

type Finds = L.Hidden<Kind>[];
interface Saved { layout: number; place: string; places: Record<string, { visit: number; finds: Finds | null }> }
export const saved = (): Saved => { const s = load<Saved>('rummage', { layout: L.LAYOUT, place: PLACES[0].id, places: {} }); if (s.layout !== L.LAYOUT) { s.layout = L.LAYOUT; for (const p of Object.values(s.places)) p.finds = null; } return s; };
export const visitTo = (s: Saved, id: string) => (s.places[id] ??= { visit: 1, finds: null });
interface Thing { def: Prop; box: Phaser.GameObjects.Container; cover?: Phaser.GameObjects.Image; rest: number; open: boolean; ajar: number; a: number; av: number; q: number; qv: number; busy: boolean }
const masks = new Map<string, L.Mask>();
function maskOf(key: string, box: Box, draw: (p: Pen) => void): L.Mask {
  let m = masks.get(key);
  if (!m) {
    const res = .5, el = picture(box, res, draw, false), d = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data, on = new Uint8Array(el.width * el.height);
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    masks.set(key, m = { x: box[0], y: box[1], w: el.width, h: el.height, res, on });
  }
  return m;
}
const propOf = (n: PropName): Prop => PROPS[n];
export function stageFor(place: Place): L.Stage {
  const bodies = place.spots.map(([n, x, y, v = 0, flip]): L.Body => {
    const d = propOf(n), key = n + v;
    return { x, y, flip: !!flip, mask: maskOf(key, d.box, p => d.draw(p, v)), cover: d.cover && maskOf(key + 'c', d.cover.box, p => d.cover!.draw(p, v)), flat: d.flat, hang: d.hang, on: [...d.on ?? []], peek: [...d.peek ?? []], in: [...d.in ?? []] };
  });
  return { bodies, floor: place.floor, items: Object.fromEntries(KINDS.map(k => [k, maskOf('item-' + k, ITEM_BOX, drawItem(k))])), wide: WIDE, high: HIGH };
}
// A small picture of a whole scene, for the list of places.
export function postcard(place: Place, w: number) {
  const el = document.createElement('canvas'), k = w / WIDE; el.width = w; el.height = Math.round(HIGH * k);
  const c = el.getContext('2d')!; c.scale(k, k); const p = new Pen(c); place.back(p);
  for (const [n, x, y, v = 0, flip] of place.spots) { const d = propOf(n); c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); d.draw(p, v); d.cover?.draw(p, v); c.restore(); }
  return el;
}
const DUST: Partial<Record<Feel, number[]>> = { leaf: [0x7fb04a, 0x4f8f4a], water: [0xffffff, 0xbfe6ea], sand: [0xe9bd72, 0xfff3e2], cloth: [0xfff3e2], soft: [0xfff3e2], wicker: [0xdda858], paper: [0xffe08a] };
const clamp = Phaser.Math.Clamp;

export class RummageScene extends Phaser.Scene {
  place!: Place; visit = 1; finds: Finds = []; won = false; picked: Kind | null = null;
  private stageData!: L.Stage;
  private things: Thing[] = [];
  private pics: (Phaser.GameObjects.Image | null)[] = [];
  private view = { x: 0, y: 0, z: 1 }; private vx = 0; private vy = 0; private glide: Phaser.Tweens.Tween | null = null;
  private W = 0; private H = 0; private top = 0; private foot = 0;
  private fingers = new Map<number, { x: number; y: number }>(); private moved = 0; private lastMove = 0; private pinched = false;
  private ring!: Phaser.GameObjects.Graphics; private hinted: { i: number; close: boolean; x: number; y: number; t: number } | null = null;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private nextStir = 0;
  constructor() { super('rummage'); }

  create() {
    makeBubbleTextures(this);
    const s = saved(); this.place = PLACES.find(p => p.id === s.place) ?? PLACES[0];
    const here = visitTo(s, this.place.id); this.visit = here.visit; this.won = false; this.picked = null; this.hinted = null; this.glide = null; this.vx = this.vy = 0; this.fingers.clear();
    this.stageData = stageFor(this.place);
    this.finds = here.finds ?? L.hide(this.stageData, KINDS, this.visit, PLACES.indexOf(this.place) + 1);
    this.build(); this.store();
    this.ring = this.add.graphics().setDepth(900);
    this.dust = this.add.particles(0, 0, 'dot', { emitting: false, speed: { min: 40, max: 170 }, angle: { min: 200, max: 340 }, lifespan: { min: 300, max: 620 }, scale: { start: .3, end: 0 }, gravityY: 380 }).setDepth(890);
    this.listen(); this.changed();
    this.fit(); const z = Math.min(this.minZoom() * 1.3, 2); this.look(WIDE / 2, HIGH / 2, z);
    if (!calm.matches) { this.glide = null; this.moveTo(WIDE / 2, HIGH * .55, z, 1); }
  }
  private store() { const s = saved(); s.place = this.place.id; s.places[this.place.id] = this.won ? { visit: this.visit + 1, finds: null } : { visit: this.visit, finds: this.finds }; save('rummage', s); }
  private changed(note = '') { this.game.events.emit('rummage', { note }); }
  go(id: string) { const s = saved(); s.place = id; save('rummage', s); this.scene.restart(); }
  next() { this.go(PLACES[(PLACES.indexOf(this.place) + 1) % PLACES.length].id); }

  // ---- setting the scene
  private texture(key: string, make: () => HTMLCanvasElement) { if (!this.textures.exists(key)) this.textures.addCanvas(key, make()); return key; }
  private build() {
    const d = density(), res = Math.min(2.4, Math.max(1.4, d * 1.4)), spots = this.place.spots;
    const names = new Set(spots.map(([n, , , v = 0]) => 'rm-' + n + v));
    for (const k of this.textures.getTextureKeys()) if (k.startsWith('rm-') && !k.startsWith('rm-item-') && k !== 'rm-glow' && !names.has(k.replace(/\+$/, ''))) this.textures.remove(k);
    const back = this.texture('rm-back-' + this.place.id, () => this.paintBack(Math.min(1.6, Math.max(1, d * .9))));
    this.add.image(0, 0, back).setOrigin(0).setDisplaySize(WIDE, HIGH).setDepth(-2);
    // sky and ground run on past the painting, under the buttons
    const hex = (c: string) => parseInt(c.slice(1), 16);
    this.add.rectangle(-WIDE, -2000, WIDE * 3, 2002, hex(this.place.sky)).setOrigin(0).setDepth(-3); this.add.rectangle(-WIDE, HIGH - 2, WIDE * 3, 2000, hex(this.place.ground)).setOrigin(0).setDepth(-3);
    const img = (key: string, b: Box, ox = 0, oy = 0) => this.add.image(0, 0, key).setOrigin((ox - b[0]) / b[2], (oy - b[1]) / b[3]).setDisplaySize(b[2], b[3]);
    this.things = spots.map(([n, x, y, v = 0, flip], i): Thing => {
      const def = propOf(n), key = 'rm-' + n + v, m = flip ? -1 : 1;
      const body = img(this.texture(key, () => picture(def.box, res, p => def.draw(p, v))), def.box); body.scaleX *= m;
      const box = this.add.container(x, y, [body]).setDepth(i); let cover: Phaser.GameObjects.Image | undefined;
      if (def.cover) { const c: Cover = def.cover; cover = img(this.texture(key + '+', () => picture(c.box, res, p => c.draw(p, v))), c.box, c.at[0], c.at[1]).setPosition(c.at[0] * m, c.at[1]); cover.scaleX *= m; box.add(cover); }
      if (n === 'lantern' && this.place.id === 'market') this.add.image(x, y + 48, this.texture('rm-glow', () => picture([-90, -90, 180, 180], 1, p => { const g = p.c.createRadialGradient(0, 0, 10, 0, 0, 90); g.addColorStop(0, 'rgba(255,190,90,.75)'); g.addColorStop(1, 'rgba(255,150,80,0)'); p.c.fillStyle = g; p.c.fillRect(-90, -90, 180, 180); }, false))).setBlendMode(Phaser.BlendModes.ADD).setDepth(i - .4).setAlpha(.75);
      return { def, box, cover, rest: cover?.scaleX ?? 1, open: false, ajar: 0, a: 0, av: 0, q: 0, qv: 0, busy: false };
    });
    this.pics = this.finds.map(h => {
      if (h.found) return null;
      const key = this.texture('rm-item-' + h.kind, () => picture(ITEM_BOX, res, drawItem(h.kind)));
      const p = img(key, ITEM_BOX); p.setScale(p.scaleX * h.size).setRotation(h.rot).setData('s', p.scaleX);
      if (h.how === 'on' || h.how === 'in') { const t = this.things[h.prop]; p.setPosition(h.x - t.box.x, h.y - t.box.y); if (h.how === 'in') { t.box.addAt(p, 1); p.setVisible(false); } else t.box.add(p); }
      else p.setPosition(h.x, h.y).setDepth(L.depthOf(h, this.stageData));
      return p;
    });
  }
  private paintBack(k: number) {
    const el = document.createElement('canvas'); el.width = Math.round(WIDE * k); el.height = Math.round(HIGH * k);
    const c = el.getContext('2d')!; c.scale(k, k); this.place.back(new Pen(c));
    for (const [n, x, y] of this.place.spots) {                                     // soft shadows where things meet the floor
      const d = propOf(n); if (d.hang || d.flat || !this.place.floor.some(([a, z, t, u]) => x > a - 60 && x < z + 60 && y > t - 30 && y < u + 30)) continue;
      const w = (d.box[2] - 28) * (n === 'palm' || n === 'shade' || n === 'tree' ? .16 : .46); c.fillStyle = 'rgba(50,20,60,.22)'; c.beginPath(); c.ellipse(x + 5, y + 1, w, 8, 0, 0, 7); c.fill();
    }
    c.globalAlpha = .55; speckle(c, WIDE, HIGH); return el;
  }

  // ---- looking around
  private minZoom() { return Math.max(this.W / WIDE, (this.foot - this.top) / HIGH, .2); }
  private fit = () => {
    const d = density(); this.W = this.scale.width / d; this.H = this.scale.height / d;
    this.top = (document.getElementById('rm-top')?.getBoundingClientRect().bottom ?? 80) + 6; this.foot = (document.getElementById('rm-foot')?.getBoundingClientRect().top ?? this.H - 140) - 6;
    this.look(this.view.x, this.view.y, this.view.z);
  };
  // x, y is the world point in the middle of the clear part of the screen
  private look(x: number, y: number, z: number) {
    if (this.W < 10) return;
    z = clamp(z, this.minZoom(), 2.2); const hw = this.W / 2 / z, hh = (this.foot - this.top) / 2 / z;
    this.view = { x: hw * 2 >= WIDE ? WIDE / 2 : clamp(x, hw, WIDE - hw), y: hh * 2 >= HIGH ? HIGH / 2 : clamp(y, hh, HIGH - hh), z };
    const cam = this.cameras.main, d = density(); cam.setOrigin(0, 0).setZoom(d * z).setScroll(this.view.x - hw, this.view.y - (this.top + this.foot) / 2 / z);
  }
  private world(sx: number, sy: number) { const { x, y, z } = this.view; return { x: x + (sx - this.W / 2) / z, y: y + (sy - (this.top + this.foot) / 2) / z }; }
  private screen(x: number, y: number) { const v = this.view; return { x: this.W / 2 + (x - v.x) * v.z, y: (this.top + this.foot) / 2 + (y - v.y) * v.z }; }
  private zoomAt(sx: number, sy: number, k: number) { const a = this.world(sx, sy); this.look(this.view.x, this.view.y, this.view.z * k); const b = this.world(sx, sy); this.look(this.view.x + a.x - b.x, this.view.y + a.y - b.y, this.view.z); }
  private halt() { this.glide?.stop(); this.glide = null; this.vx = this.vy = 0; }
  private moveTo(x: number, y: number, z: number, ms = 650) {
    this.halt(); if (calm.matches) { this.look(x, y, z); return; }
    const from = { ...this.view }, t = { k: 0 };
    this.glide = this.tweens.add({ targets: t, k: 1, duration: ms, ease: 'Sine.easeInOut', onUpdate: () => this.look(from.x + (x - from.x) * t.k, from.y + (y - from.y) * t.k, from.z + (z - from.z) * t.k), onComplete: () => { this.glide = null; } });
  }
  private listen() {
    const el = this.game.canvas, on = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }, was = this.fingers.get(e.pointerId);
      if (e.type === 'pointerdown') { if (e.button > 0) return; this.halt(); if (!this.fingers.size) { this.moved = 0; this.pinched = false; } else this.pinched = true; this.fingers.set(e.pointerId, p); try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } return; }
      if (!was) return;
      if (e.type === 'pointermove') {
        const dx = p.x - was.x, dy = p.y - was.y, z = this.view.z; this.moved += Math.hypot(dx, dy);
        if (this.fingers.size === 1) { if (this.moved > 7) { this.look(this.view.x - dx / z, this.view.y - dy / z, z); const dt = Math.max(4, e.timeStamp - this.lastMove); this.vx = this.vx * .6 - dx / z / dt * .4; this.vy = this.vy * .6 - dy / z / dt * .4; } }
        else { const o = [...this.fingers.entries()].find(([id]) => id !== e.pointerId)![1], a = Math.hypot(was.x - o.x, was.y - o.y), b = Math.hypot(p.x - o.x, p.y - o.y); this.look(this.view.x - dx / 2 / z, this.view.y - dy / 2 / z, z); if (a > 10) this.zoomAt((p.x + o.x) / 2, (p.y + o.y) / 2, b / a); }
        this.fingers.set(e.pointerId, p); this.lastMove = e.timeStamp; return;
      }
      this.fingers.delete(e.pointerId);
      if (e.type === 'pointerup' && !this.pinched && this.moved <= 7) this.poke(p.x, p.y);
      if (this.pinched || this.moved <= 7 || e.timeStamp - this.lastMove > 60 || calm.matches) this.vx = this.vy = 0;
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); this.halt(); const r = el.getBoundingClientRect(); if (e.ctrlKey || !e.deltaX) this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .002))); else this.look(this.view.x + e.deltaX / this.view.z, this.view.y + e.deltaY / this.view.z, this.view.z); };
    const kinds = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
    kinds.forEach(k => el.addEventListener(k, on)); el.addEventListener('wheel', wheel, { passive: false }); this.scale.on(Phaser.Scale.Events.RESIZE, this.fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { kinds.forEach(k => el.removeEventListener(k, on)); el.removeEventListener('wheel', wheel); this.scale.off(Phaser.Scale.Events.RESIZE, this.fit); });
  }
  key(k: string) {
    const v = this.view, step = 90 / v.z, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (d) { this.halt(); this.look(v.x + d[0], v.y + d[1], v.z); return true; }
    if (k === '+' || k === '=' || k === '-') { this.halt(); this.look(v.x, v.y, v.z * (k === '-' ? 1 / 1.2 : 1.2)); return true; }
    if (k === 'h') { this.hint(); return true; }
    return false;
  }

  // ---- touching things
  private reachable(h: Finds[number]) { return h.how !== 'in' || this.things[h.prop].open; }
  private poke(sx: number, sy: number) {
    const { x, y } = this.world(sx, sy), near = (h: Finds[number], slack: number) => { const m = L.middle(h), d = Math.hypot(m.x - x, m.y - y); return d < Math.max(27 * h.size, slack / this.view.z) ? d : 1e9; };
    let best = -1, d = 1e9;
    if (!this.won) this.finds.forEach((h, i) => { if (h.wanted && !h.found && this.reachable(h)) { const q = near(h, 24); if (q < d) { d = q; best = i; } } });
    if (best >= 0) { this.collect(best); return; }
    this.finds.forEach((h, i) => { if (!h.found && this.reachable(h)) { const q = near(h, 0); if (q < d) { d = q; best = i; } } });
    if (best >= 0) { this.wobble(best); return; }
    const bs = this.stageData.bodies;
    for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; if (Math.abs(b.x - x) < 170 && (L.covers(b, b.mask, x, y) || (b.cover && !this.things[i].open && L.covers(b, b.cover, x, y)))) { this.nudge(i, x, y); return; } }
    touch(this.place.feel); this.puff(x, y, this.place.feel, 5); ringOut(this, x, y, 9, 880, 0xfff3e2);
  }
  private puff(x: number, y: number, feel: Feel, n: number) { const c = DUST[feel]; if (!c || calm.matches) return; this.dust.setParticleTint(c[Math.floor(Math.random() * c.length)]); this.dust.explode(n, x, y); }
  private nudge(i: number, x: number, y: number) {
    const t = this.things[i], side = Math.sign(t.box.x - x) || 1, tall = Math.max(90, t.def.box[3]); buzz(10);
    if (t.def.hang) t.av += side * 3.2; else { t.av += side * 260 / tall; t.qv += t.def.feel === 'soft' || t.def.feel === 'cloth' || t.def.feel === 'squeak' || t.def.feel === 'purr' || t.def.feel === 'croak' ? 4 : 2.2; }
    t.busy = true;
    if (t.def.cover) this.swing(i, !t.open); else touch(t.def.feel);
    this.puff(x, y, t.def.feel, 9);
  }
  private swing(i: number, open: boolean) {
    const t = this.things[i], inside = this.finds.map((h, k) => ({ h, p: this.pics[k] })).filter(o => o.h.how === 'in' && o.h.prop === i && o.p);
    t.open = open; if (t.def.feel === 'cloth') touch('cloth'); else creak(open); this.tweens.killTweensOf(t);
    this.tweens.add({ targets: t, ajar: open ? 1 : 0, duration: calm.matches ? 1 : open ? 420 : 240, ease: open ? 'Back.easeOut' : 'Quad.easeIn', onUpdate: () => this.hinge(t), onComplete: () => { this.hinge(t); if (!open) inside.forEach(o => o.p!.active && o.p!.setVisible(false)); } });
    if (open) inside.forEach(({ h, p }, k) => { const s = p!.getData('s') as number; this.tweens.killTweensOf(p!); p!.setVisible(true).setScale(s * .5); this.tweens.add({ targets: p, scale: s, delay: 90 + k * 70, duration: 380, ease: 'Back.easeOut', easeParams: [2.4] }); if (h.wanted) this.time.delayedCall(140, () => sfx.clink()); });
  }
  private hinge(t: Thing) {
    const c = t.cover!, how = t.def.cover!.opens, m = Math.sign(t.rest);
    if (how === 'lid') c.setRotation((t.def.cover!.at[0] < 0 ? -1.05 : 1.05) * t.ajar * m); else c.scaleX = t.rest * (1 - .86 * t.ajar);
  }
  private wobble(i: number) {
    const p = this.pics[i]; if (!p) return; const r = this.finds[i].rot; sfx.set(); buzz(8); this.tweens.killTweensOf(p); p.setRotation(r).setScale(p.getData('s'));
    this.tweens.add({ targets: p, rotation: r + .2, duration: 70, yoyo: true, repeat: 1, ease: 'Sine.easeInOut', onComplete: () => p.setRotation(r) }); this.changed(ITEMS[this.finds[i].kind].name.replace(/^./, c => c.toUpperCase()) + '. Not on the list this time.');
  }
  private collect(i: number) {
    const h = this.finds[i], m = L.middle(h), at = this.screen(m.x, m.y), n = this.finds.filter(o => o.found).length;
    h.found = true; this.pics[i]?.destroy(); this.pics[i] = null; if (this.hinted?.i === i) this.hinted = null;
    lift(n); buzz([14, 30, 20]); ringOut(this, m.x, m.y, 34, 895, 0xffe08a); if (!calm.matches) { this.dust.setParticleTint(0xffe08a); this.dust.explode(14, m.x, m.y); }
    if (h.prop >= 0) { const t = this.things[h.prop]; t.av += t.def.hang ? 1 : .5; t.qv += 1.5; t.busy = true; }
    if (this.picked === h.kind && !this.finds.some(o => o.wanted && !o.found && o.kind === h.kind)) this.picked = null;
    const over = L.allFound(this.finds); if (over) this.won = true; this.store();
    this.game.events.emit('rummage', { note: '', got: { kind: h.kind, x: at.x, y: at.y, size: 56 * h.size * this.view.z, rot: h.rot } });
    if (over) this.time.delayedCall(950, () => this.celebrate(m.x, m.y));
  }
  // The whole place wobbles outwards from the last thing found.
  private celebrate(x: number, y: number) {
    sfx.win(); buzz([20, 60, 20, 60, 40]); this.changed(); this.fit(); this.moveTo(WIDE / 2, HIGH / 2, this.minZoom(), 1400);
    if (calm.matches) return;
    this.things.forEach(t => this.time.delayedCall(Math.hypot(t.box.x - x, t.box.y - y) * 1.1, () => { t.av += (Math.random() < .5 ? -1 : 1) * 1.6; t.qv += 4.5; t.busy = true; }));
    for (let i = 0; i < 26; i++) this.time.delayedCall(300 + i * 70, () => { this.dust.setParticleTint([0xffe08a, 0xf0785a, 0xfff3e2, 0x7fc4c0][i % 4]); this.dust.explode(10, Math.random() * WIDE, 100 + Math.random() * (HIGH - 300)); });
  }
  choose(k: Kind) { this.picked = this.picked === k ? null : k; sfx.clink(); buzz(6); this.changed(); }
  // The first hint circles the neighbourhood. Asking again points straight at it.
  hint() {
    if (this.won) return;
    const left = (i: number) => { const h = this.finds[i]; return h.wanted && !h.found; };
    let i = this.hinted?.i ?? -1; const again = i >= 0 && left(i) && (!this.picked || this.finds[i].kind === this.picked);
    if (!again) { i = -1; let d = 1e9; this.finds.forEach((h, k) => { if (!left(k) || (this.picked && h.kind !== this.picked)) return; const m = L.middle(h), q = Math.hypot(m.x - this.view.x, m.y - this.view.y); if (q < d) { d = q; i = k; } }); }
    if (i < 0) return;
    const h = this.finds[i], m = L.middle(h), off = again ? 0 : 60, a = (i * 2.4) % 6.28, x = m.x + Math.cos(a) * off, y = m.y + Math.sin(a) * off;
    this.hinted = { i, close: again, x, y, t: 0 }; sfx.clink(); buzz(8); this.moveTo(x, y, Math.max(this.view.z, again ? 1.25 : .95));
    const name = ITEMS[h.kind].name, tucked = !this.reachable(h);
    if (again && tucked) this.time.delayedCall(700, () => { const t = this.things[h.prop]; t.av += .8; t.qv += 3; t.busy = true; touch(t.def.feel); });
    this.changed(!again ? `There’s ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name} somewhere in this circle.` : tucked ? `The ${name} is tucked inside. Tap to open it.` : `Here’s the ${name}.`);
  }

  update(now: number, ms: number) {
    const dt = Math.min(.034, ms / 1000);
    if (!this.fingers.size && (this.vx || this.vy)) { const k = Math.exp(-ms / 260); this.look(this.view.x + this.vx * ms, this.view.y + this.vy * ms, this.view.z); this.vx *= k; this.vy *= k; if (Math.hypot(this.vx, this.vy) < .01) this.vx = this.vy = 0; }
    if (!calm.matches && now > this.nextStir) {                       // now and then an animal shifts in its seat
      this.nextStir = now + 700 + Math.random() * 1500; const t = this.things[Math.floor(Math.random() * this.things.length)];
      if (['squeak', 'purr', 'croak', 'chirp', 'leaf'].includes(t.def.feel)) { t.qv += 1.3; t.av += (Math.random() - .5) * .5; t.busy = true; }
    }
    this.things.forEach((t, i) => {
      const idle = t.def.hang && !calm.matches ? Math.sin(now / 1100 + i * 1.7) * .035 : 0;
      if (!t.busy) { if (idle) t.box.rotation = idle; return; }
      const stiff = t.def.hang ? 38 : 190, damp = t.def.hang ? 1.8 : 7.5;
      t.av += (-t.a * stiff - t.av * damp) * dt; t.a = clamp(t.a + t.av * dt, -.5, .5); t.qv += (-t.q * 420 - t.qv * 11) * dt; t.q = clamp(t.q + t.qv * dt, -.2, .2);
      if (Math.abs(t.a) + Math.abs(t.av) + Math.abs(t.q) + Math.abs(t.qv) < .01) { t.a = t.av = t.q = t.qv = 0; t.busy = false; }
      const k = calm.matches ? .25 : 1; t.box.setRotation(t.a * k + idle).setScale(1 + t.q * .7 * k, 1 - t.q * k);
    });
    const g = this.ring.clear(), h = this.hinted;
    if (h) { h.t += dt; const beat = Math.sin(h.t * 4) * (h.close ? 3 : 6), r = (h.close ? 40 : 145) + beat + Math.max(0, 1 - h.t * 2) * 120; g.lineStyle(11, 0x4a2038, .55).strokeCircle(h.x, h.y, r); g.lineStyle(6, 0xffe08a, 1).strokeCircle(h.x, h.y, r); }
  }
}

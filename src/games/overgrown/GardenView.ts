// The garden you restore between levels. Tap things to play with them, hold a finished one to change its look.
import Phaser from 'phaser';
import { BUBBLE, paint } from '../../core/bubbles.ts';
import { buzz } from '../../core/feel.ts';
import { calm } from '../../core/store.ts';
import { density } from '../../core/view.ts';
import { SPOTS, WILD, drawBackdrop, drawSpot, spot, wildflower, type Spot, type SpotId } from './gardenArt.ts';
import { snd } from './sound.ts';
type Img = Phaser.GameObjects.Image;
export interface GardenState { looks: Partial<Record<SpotId, number>>; flowers: [number, number, number][] }
export interface GardenHost { garden: GardenState; choosing: SpotId | null; canPlant: boolean; touched(id: SpotId): void; held(id: SpotId): void; plant(x: number, y: number): void }
const FRAME_W = 400, FRAME_TOP = 62, FRAME_BOTTOM = 556;

export class GardenView {
  private bits: Phaser.GameObjects.GameObject[] = []; private spots = new Map<SpotId, Img>(); private badges = new Map<SpotId, Phaser.GameObjects.Container>();
  private s = 1; private ox = 0; private oy = 0; private W = 0; private H = 0;
  private hold: Phaser.Time.TimerEvent | null = null; private dust: Phaser.GameObjects.Particles.ParticleEmitter; private shown = false;
  private scene: Phaser.Scene; private host: GardenHost;
  constructor(scene: Phaser.Scene, host: GardenHost) {
    this.scene = scene; this.host = host;
    [0, 1, 2, 3, 4, 5].forEach(k => { if (!scene.textures.exists('og-w' + k)) paint(scene, 'og-w' + k, 24, 32, 3, c => { c.translate(12, 30); wildflower(c, k); }); });
    this.dust = scene.add.particles(0, 0, 'og-petal', { emitting: false, speed: { min: 60, max: 210 }, angle: { min: 200, max: 340 }, lifespan: { min: 500, max: 1000 }, rotate: { min: 0, max: 360 }, scale: { start: .8, end: .1 }, gravityY: 260 }).setDepth(900);
  }
  show(on: boolean) { this.shown = on; for (const b of this.bits) (b as Img).setVisible(on); if (on) this.refresh(); this.release(); }
  build(W: number, H: number, top: number, foot: number) {
    this.clear(); this.W = W; this.H = H;
    this.s = Math.min(W / FRAME_W, (foot - top) / (FRAME_BOTTOM - FRAME_TOP)); this.ox = W / 2 - FRAME_W / 2 * this.s;
    this.oy = Math.max(top, (top + foot - (FRAME_BOTTOM - FRAME_TOP) * this.s) / 2) - FRAME_TOP * this.s;
    const s = this.s; paint(this.scene, 'og-back', W, H, density(), c => { c.scale(s, s); c.translate(this.ox / s, this.oy / s); drawBackdrop(c, -this.ox / s, -this.oy / s, (W - this.ox) / s, (H - this.oy) / s); });
    this.keep(this.scene.add.image(0, 0, 'og-back').setOrigin(0).setScale(1 / density()).setDepth(0));
    for (const p of SPOTS) this.draw(p.id);
    this.host.garden.flowers.forEach(f => this.addFlower(f, false)); this.show(this.shown);
  }
  private clear() { this.scene.tweens.killTweensOf(this.bits); this.bits.forEach(b => b.destroy()); this.bits = []; this.spots.clear(); this.badges.clear(); }
  private keep<T extends Phaser.GameObjects.GameObject>(o: T) { this.bits.push(o); return o; }
  private drop(o?: Phaser.GameObjects.GameObject) { if (!o) return; this.scene.tweens.killTweensOf(o); this.bits = this.bits.filter(b => b !== o); o.destroy(); }
  private world(x: number, y: number) { return { x: this.ox + x * this.s, y: this.oy + y * this.s }; }
  look(id: SpotId) { return this.host.garden.looks[id] ?? -1; }

  draw(id: SpotId, look = this.look(id), pop = false) {
    const p = spot(id); let [l, t, r, b] = p.box; const half = this.W / 2 / this.s + 4; l = Math.max(l, -half); r = Math.min(r, half);
    this.drop(this.spots.get(id)); const w = r - l, h = b - t, key = 'og-s-' + id;
    paint(this.scene, key, w * this.s, h * this.s, density(), c => { c.scale(this.s, this.s); c.translate(-l, -t); drawSpot(c, id, look); });
    const o = this.world(p.x, p.y), i = this.keep(this.scene.add.image(o.x, o.y, key).setOrigin(-l / w, -t / h).setScale(1 / density()).setDepth(id === 'weeds' ? 600 : p.flat ? 1 : p.y).setVisible(this.shown));
    this.spots.set(id, i);
    if (pop && !calm.matches) { const k = 1 / density(); if (p.flat) { i.setAlpha(0); this.scene.tweens.add({ targets: i, alpha: 1, duration: 320 }); } else { i.setScale(k * 1.05, k * .1); this.scene.tweens.add({ targets: i, scaleX: k, scaleY: k, duration: 620, ease: 'Elastic.easeOut', easeParams: [1.1, .5] }); } }
    if (id === 'friend' && look >= 0 && !pop && !calm.matches) this.scene.tweens.add({ targets: i, scaleY: 1.035 / density(), duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  finish(id: SpotId) {
    const p = spot(id), o = this.world(p.x, p.y); this.draw(id, this.look(id), true); snd.build(); buzz([20, 40, 30]);
    for (const [k, col] of [0x7cc262, 0xffd23f, 0xff9db8, 0xffffff].entries()) { this.dust.setParticleTint(col); this.dust.explode(calm.matches ? 2 : id === 'weeds' ? 24 : 8, o.x + (k - 1.5) * 24 * this.s, o.y - 14 * this.s); }
    this.refresh();
  }
  // Star badges float over whatever still needs work.
  refresh() {
    for (const b of this.badges.values()) this.drop(b); this.badges.clear(); if (!this.shown || this.host.choosing) return;
    for (const p of SPOTS) {
      if (this.look(p.id) >= 0 || (p.id !== 'weeds' && this.look('weeds') < 0)) continue;
      const o = this.badgeAt(p), c = this.scene.add.container(o.x, o.y).setDepth(700), g = this.scene.add.graphics();
      g.fillStyle(0x0b3a40, .25).fillCircle(0, 3, 19).fillStyle(0xfff3e2).fillCircle(0, 0, 19); const star = this.scene.add.image(0, -1, 'og-star'), n = this.scene.add.text(0, 1, String(p.cost), { fontFamily: 'Figtree, sans-serif', fontStyle: '800', fontSize: '14px', color: '#5b2a08', resolution: density() }).setOrigin(.5);
      star.setScale(32 / star.width); c.add([g, star, n]); this.keep(c); this.badges.set(p.id, c);
      if (!calm.matches) this.scene.tweens.add({ targets: c, y: o.y - 5, duration: 900 + (p.x % 5) * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  private badgeAt(p: Spot) { if (p.id === 'weeds') return this.world(200, 330); if (p.id === 'path') return this.world(182, 520); if (p.id === 'fence') return this.world(206, 184); const o = this.world(p.x, p.y + p.box[1] * .5); return { x: Phaser.Math.Clamp(o.x, 26, this.W - 26), y: o.y }; }
  addFlower(f: [number, number, number], pop: boolean) {
    const o = this.world(f[0], f[1]), k = this.s * (.8 + f[1] / 900) / 3, i = this.keep(this.scene.add.image(o.x, o.y, 'og-w' + f[2] % WILD.length).setOrigin(.5, .94).setScale(k).setDepth(f[1]).setVisible(this.shown));
    if (pop) { snd.plant(); buzz(14); this.dust.setParticleTint(0x7cc262); this.dust.explode(5, o.x, o.y); if (!calm.matches) { i.setScale(0); this.scene.tweens.add({ targets: i, scale: k, duration: 520, ease: 'Back.easeOut', easeParams: [3] }); } }
  }

  // ---- touch
  private hit(x: number, y: number): SpotId | null {
    for (const [id, b] of this.badges) if (Math.hypot(b.x - x, b.y - y) < 27) return id;
    const u = (x - this.ox) / this.s, v = (y - this.oy) / this.s;
    const over = SPOTS.filter(p => !p.flat && u > p.x + p.box[0] * .8 && u < p.x + p.box[2] * .8 && v > p.y + p.box[1] * .92 && v < p.y + p.box[3]).sort((a, b) => b.y - a.y);
    if (over.length) return over[0].id; const path = v > 230 && Math.abs(u - (200 - 82 * (Math.max(0, 556 - v) / 340) ** 1.6)) < 34; return path ? 'path' : null;
  }
  press(x: number, y: number) {
    if (this.host.choosing) return; const id = this.hit(x, y);
    if (!id) { const u = (x - this.ox) / this.s, v = (y - this.oy) / this.s; if (v > 226 && y < this.H) { if (this.host.canPlant) this.host.plant(Math.round(u), Math.round(v)); else this.rustle(x, y); } return; }
    if (this.look('weeds') < 0) { this.rustle(x, y); this.host.touched('weeds'); return; }
    if (this.look(id) < 0) { this.host.touched(id); return; }
    this.play(id); if (id !== 'weeds') this.hold = this.scene.time.delayedCall(480, () => { this.hold = null; buzz(25); this.host.held(id); });
  }
  release() { this.hold?.remove(); this.hold = null; }
  private rustle(x: number, y: number) { snd.weed(); buzz(6); this.dust.setParticleTint(0x7cc262); this.dust.explode(calm.matches ? 2 : 6, x, y); }
  private play(id: SpotId) {
    const i = this.spots.get(id)!, p = spot(id), k = 1 / density(), o = this.world(p.x, p.y), T = this.scene.tweens; buzz(12);
    if (id === 'pond') { snd.water(); for (const n of [0, 1, 2]) { const r = this.scene.add.image(o.x, o.y, 'ring').setDepth(p.y + 1).setScale(.1, .03).setAlpha(.9); T.add({ targets: r, scaleX: .95 * this.s * 70 / BUBBLE, scaleY: .3 * this.s * 70 / BUBBLE, alpha: 0, delay: n * 150, duration: 750, onComplete: () => r.destroy() }); } }
    else if (id === 'lamp') { snd.chip(); const g = this.scene.add.image(o.x, o.y - 86 * this.s, 'og-glow').setDepth(p.y + 1).setScale(this.s * .5); T.add({ targets: g, scale: this.s * 1.6, alpha: 0, duration: 700, onComplete: () => g.destroy() }); }
    else if (id === 'tree' || id === 'bed' || id === 'fence') { snd.weed(); this.dust.setParticleTint([[0x6cc05a, 0xffb0cc, 0x8acb52], [0xff9db8, 0xffd23f, 0xb79aff], [0xffffff, 0x5cb36a, 0x7dbbdc]][id === 'tree' ? 0 : id === 'bed' ? 1 : 2][this.look(id)]); this.dust.explode(calm.matches ? 3 : 11, o.x, o.y - (id === 'tree' ? 95 : 30) * this.s); }
    else if (id === 'friend') { snd.pluck(); snd.grow(2); } else if (id === 'path') { snd.land(); return; } else snd.crate();
    if (calm.matches || p.flat || id === 'fence') return; T.killTweensOf(i); i.setScale(k).setAngle(0);
    T.chain({ targets: i, tweens: [{ scaleX: k * 1.05, scaleY: k * .92, duration: 80, ease: 'Quad.easeOut' }, { scaleX: k, scaleY: k, duration: 480, ease: 'Elastic.easeOut', easeParams: [1.2, .4] }] });
  }
}

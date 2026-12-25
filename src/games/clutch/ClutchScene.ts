// Clutch: run about with a raptor, bite what drops meat, hatch eggs, and come home with a taller stack than you left with.
import Phaser from 'phaser';
import { Popper, makeBubbleTextures, paint } from '../../core/bubbles.ts';
import { brush, buzz, rustle, sfx, tone } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { DinoView } from './DinoView.ts';
import { drawAmber, drawEgg, drawMeat, drawNest, drawPadIcon, drawPuff, drawRock, drawShell } from './art.ts';
import { DINOS, LEADER, ZONES, short, stageOf, type Kind } from './data.ts';
import { HIGH, LOW, PROP, WIDE, drawGate, drawProp, drawTuft, paintGround, strip } from './ground.ts';
import { HOME, LARDER, NEST, PADS, PAD_IDS, SLAM, W as WIDTH, World, ZH, dice, fresh, half, top, type Drop, type Mob, type Pad, type Puff, type Rock, type Save } from './logic.ts';

type Pic = Phaser.GameObjects.Image;
export const progress = (): Save => { const f = fresh(), p = load<Partial<Save>>('clutch', {}); return { ...f, ...p, lv: { ...f.lv, ...p.lv }, paid: { ...f.paid, ...p.paid } }; };
export const status = () => { const p = progress(); return p.season ? 'Play season ' + (p.season + 1) : 'Play land ' + p.open; };
export interface Note { note?: string; hatched?: { k: Kind; stage: number; first: boolean; grew: boolean; packed: boolean }; done?: boolean }
interface Tuft { img: Pic; a: number; v: number }
interface Land { things: Phaser.GameObjects.GameObject[]; tufts: Tuft[]; rocks: Map<Rock, Pic>; puffs: Map<Puff, Pic>; mobs: Map<Mob, DinoView>; eggs: Map<string, Pic>; gate: Pic | null }
const NAMES: Record<Pad, string> = { bite: 'Bite', hide: 'Hearts', back: 'Carry', legs: 'Speed', egg: 'New egg' };
const SCALE = [392, 440, 493.9, 587.3, 659.3, 784, 880, 987.8, 1174.7, 1318.5, 1568], SIZES = [.44, .58, .76], AIR = 90000;
const note = (n: number, vol = .13) => { const f = SCALE[Math.min(SCALE.length - 1, n)]; tone(f, f * 1.02, .12, vol); tone(f * 2, f * 2, .05, vol * .3); };

export class ClutchScene extends Phaser.Scene {
  world!: World; keys = new Set<string>();
  private lands = new Map<number, Land>(); private leader!: DinoView; private pals = new Map<Kind, DinoView>(); private idlers = new Map<Kind, { v: DinoView; x: number; y: number; tx: number; ty: number; rest: number; hop: number; face: number }>();
  private stack: Pic[] = []; private drops = new Map<number, Pic>(); private heap: Pic[] = []; private eggs: Pic[] = []; private pads = {} as Record<Pad, { cost: Phaser.GameObjects.Text; pic: Pic }>; private larder!: Phaser.GameObjects.Text; private more!: Phaser.GameObjects.Text; private bossName!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics; private floor!: Phaser.GameObjects.Graphics; private air!: Phaser.GameObjects.Graphics; private popper!: Popper; private dust!: Phaser.GameObjects.Particles.ParticleEmitter; private bits!: Phaser.GameObjects.Particles.ParticleEmitter; private shells!: Phaser.GameObjects.Particles.ParticleEmitter;
  private vw = 500; private vh = 900; private k = 1; private cx = 0; private cy = 0; private veil = 0; private sway = 0; private swayV = 0; private lastX = 0;
  private stick: { id: number; x: number; y: number; at: number; far: boolean; dx: number; dy: number } | null = null; private streak = 0; private streakAt = 0; private saveAt = 0; private bitAt = 0; private rustled = 0; private shown = '';
  constructor() { super('clutch'); }

  create() {
    makeBubbleTextures(this); this.lands = new Map(); this.pals = new Map(); this.idlers = new Map(); this.stack = []; this.drops = new Map(); this.heap = []; this.eggs = []; this.stick = null; this.keys.clear(); this.shown = ''; this.veil = 1; this.sway = this.swayV = 0;
    const d = density(), pic = (key: string, w: number, h: number, ox: number, oy: number, draw: (c: CanvasRenderingContext2D) => void) => paint(this, key, w, h, d, c => { c.translate(ox, oy); draw(c); });
    paint(this, 'cl-shadow', 100, 30, 1, c => { c.fillStyle = 'rgba(18,22,52,.26)'; c.beginPath(); c.ellipse(50, 15, 49, 14, 0, 0, 7); c.fill(); });
    pic('cl-meat', 44, 40, 20, 18, drawMeat); pic('cl-amber', 32, 32, 16, 17, drawAmber); pic('cl-puff', 32, 34, 16, 28, drawPuff); pic('cl-shell', 28, 28, 14, 16, drawShell); pic('cl-nest', 260, 130, 130, 60, drawNest); pic('cl-gate', 290, 80, 145, 58, drawGate);
    for (let n = 0; n <= 4; n++) pic('cl-rock' + n, 84, 72, 42, 56, c => drawRock(c, n));
    for (const p of PAD_IDS) pic('cl-pad-' + p, 116, 92, 58, 44, c => { const amber = p === 'egg'; for (const [col, y] of [['rgba(60,40,20,.28)', 9], [amber ? '#c9781c' : '#a98f6a', 5], [amber ? '#ffdf94' : '#fff3da', 0]] as const) { c.fillStyle = col; c.beginPath(); c.ellipse(0, y, 47, 36, 0, 0, 7); c.fill(); } c.strokeStyle = amber ? '#f0b44c' : '#e2cba2'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 39, 29, 0, 0, 7); c.stroke(); c.translate(0, -7); c.scale(.92, .92); drawPadIcon(c, p); });
    pic('cl-board', 230, 110, 115, 60, c => { c.fillStyle = 'rgba(60,40,20,.28)'; c.beginPath(); c.ellipse(0, 22, 104, 22, 0, 0, 7); c.fill(); c.fillStyle = '#2f8a52'; c.beginPath(); c.moveTo(-108, 8); c.bezierCurveTo(-70, -36, 60, -40, 110, -6); c.bezierCurveTo(70, 40, -60, 44, -108, 8); c.fill(); c.strokeStyle = '#7cc96c'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(new Path2D('M-98 7Q0-6 100-6M-50 2-30-20M-10-3 10-24M30-5 48-22M-40 4-14 26M0-2 30 22')); });
    this.world = new World(progress()); this.world.go(-1); this.world.events = []; const w = this.world;
    this.leader = new DinoView(this, 'cl-me-', 'raptor', LEADER, .68); this.home();
    this.floor = this.add.graphics().setDepth(-8000); this.bars = this.add.graphics().setDepth(AIR); this.air = this.add.graphics().setDepth(AIR + 50); this.bossName = this.label(0, 0, '', 17).setDepth(AIR);
    this.popper = new Popper(this, AIR - 10); const burst = (key: string, o: object) => this.add.particles(0, 0, key, { emitting: false, ...o }).setDepth(AIR - 5);
    this.dust = burst('dot', { speed: { min: 40, max: 170 }, lifespan: { min: 260, max: 520 }, scale: { start: .5, end: 0 }, alpha: { start: .9, end: .2 }, tint: [0xffffff, 0xfff0cf, 0xffe0c2] }); this.bits = burst('dot', { speed: { min: 60, max: 190 }, lifespan: 360, scale: { start: .2, end: 0 }, gravityY: 520, tint: [0xfff3da, 0xffc845, 0xff8a5c] });
    this.shells = burst('cl-shell', { speed: { min: 90, max: 230 }, angle: { min: 200, max: 340 }, lifespan: 800, scale: { start: .9 / d, end: .5 / d }, rotate: { min: -300, max: 300 }, gravityY: 620 });
    this.cx = w.x; this.cy = w.y;
    cssCamera(this, (cw, ch) => { this.k = Phaser.Math.Clamp(Math.sqrt(cw * ch) / 760, .62, 2.4); this.vw = cw / this.k; this.vh = ch / this.k; this.cameras.main.setZoom(density() * this.k); this.look(0); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!this.stick) this.stick = { id: p.id, x: p.x / density(), y: p.y / density(), at: this.time.now, far: false, dx: 0, dy: 0 }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { const s = this.stick; if (!s || s.id !== p.id) return; let dx = p.x / density() - s.x, dy = p.y / density() - s.y; const m = Math.hypot(dx, dy); if (m > 9) s.far = true; if (m > 74) { s.x += dx * (1 - 74 / m); s.y += dy * (1 - 74 / m); dx *= 74 / m; dy *= 74 / m; } s.dx = dx; s.dy = dy; });
    const up = (p: Phaser.Input.Pointer) => { const s = this.stick; if (!s || s.id !== p.id) return; this.stick = null; if (!s.far && this.time.now - s.at < 450) { const q = this.cameras.main.getWorldPoint(p.x, p.y); this.tap(q.x, q.y); } }; this.input.on('pointerup', up); this.input.on('pointerupoutside', up); this.input.on('gameout', () => { this.stick = null; });
    const away = () => { if (document.hidden) { this.stick = null; this.keys.clear(); this.store(); } }; document.addEventListener('visibilitychange', away); addEventListener('pagehide', away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.store(); document.removeEventListener('visibilitychange', away); removeEventListener('pagehide', away); });
    const gone = w.s.seen ? (Date.now() - w.s.seen) / 1000 : 0, got = gone > 600 ? w.forage(gone) : 0; this.store(); this.tell(got ? { note: `While you were out, the pack foraged ${short(got)} meat.` } : {});
  }
  private store() { this.world.s.seen = Date.now(); save('clutch', this.world.s); this.saveAt = 0; }
  private tell(n: Note = {}) { this.game.events.emit('clutch', n); }
  private label(x: number, y: number, t: string, size: number) { return this.add.text(x, y, t, { fontFamily: 'Figtree, system-ui, sans-serif', fontStyle: '800', fontSize: size + 'px', color: '#3a2016', stroke: '#fff8e8', strokeThickness: 5 }).setOrigin(.5).setResolution(density() * 1.3); }

  // ---- the lands, built as you come near and put away behind you
  private home() {
    const z = 1 / density(); this.add.image(LARDER.x, LARDER.y, 'cl-board').setScale(z).setDepth(-7000).setOrigin(.5, 60 / 110); this.add.image(NEST.x, NEST.y, 'cl-nest').setScale(z).setDepth(-7000).setOrigin(.5, 60 / 130);
    for (const p of PAD_IDS) { const { x, y } = PADS[p], pic = this.add.image(x, y, 'cl-pad-' + p).setScale(z).setDepth(-7000).setOrigin(.5, 44 / 92); this.label(x, y - 52, NAMES[p], 16).setDepth(-6900); this.pads[p] = { pic, cost: this.label(x, y + 24, '', 16).setDepth(-6900) }; }
    this.larder = this.label(LARDER.x, LARDER.y + 40, '', 18).setDepth(-6900); this.more = this.label(NEST.x + 96, NEST.y + 34, '', 16).setDepth(NEST.y + 60);
  }
  private build(z: number) {
    const { y, h } = strip(z), g = 'cl-ground' + z, d = density(), r = dice(5 + z * 17), land: Land = { things: [], tufts: [], rocks: new Map(), puffs: new Map(), mobs: new Map(), eggs: new Map(), gate: null }, keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { land.things.push(o); return o; };
    paint(this, g, WIDE, h, 1.2, c => { c.translate(WIDE / 2, -y); paintGround(c, z); }); keep(this.add.image(0, y, g).setOrigin(.5, 0).setDisplaySize(WIDE, h).setDepth(-9000 - z));
    for (const n of [0, 1]) if (!this.textures.exists('cl-prop' + z + n)) paint(this, 'cl-prop' + z + n, PROP.w, PROP.h, d * 1.1, c => { c.translate(PROP.w / 2, PROP.h - 20); drawProp(c, z, n); });
    if (!this.textures.exists('cl-tuft' + z)) paint(this, 'cl-tuft' + z, 44, 34, d, c => { c.translate(22, 32); drawTuft(c, z); });
    const prop = (x: number, v: number, s: number) => keep(this.add.image(x, v, 'cl-prop' + z + (r() < .5 ? 0 : 1)).setOrigin(.5, (PROP.h - 20) / PROP.h).setScale(s / d / 1.1 * (r() < .5 ? -1 : 1), s / d / 1.1).setDepth(v));
    const low = z < 0 ? 300 : y + h, high = z === ZONES.length - 1 ? top(z) + 20 : y + 40;
    for (let v = high; v < low; v += 62 + r() * 34) for (const s of [-1, 1]) prop(s * (half(v) + 52 + r() * 26), v + r() * 20, .8 + r() * .4);
    for (let n = 0; n < 34; n++) { const v = y + 30 + r() * (h - 60), s = r() < .5 ? -1 : 1, x = s * (half(Math.min(v, 300)) + 150 + r() * 420); if (Math.abs(x) < WIDE / 2 - 40) prop(x, v, .8 + r() * .5); }
    for (let n = 0; n < (z < 0 ? 12 : 44); n++) { const v = (z < 0 ? -HOME : top(z)) + 30 + r() * (z < 0 ? 580 : ZH - 60), x = (r() * 2 - 1) * (half(v) - 24); if (z < 0 && PAD_IDS.some(p => Math.hypot(PADS[p].x - x, PADS[p].y - v) < 80) || z < 0 && Math.abs(x) < 130) continue; land.tufts.push({ img: keep(this.add.image(x, v, 'cl-tuft' + z).setOrigin(.5, 32 / 34).setScale((.8 + r() * .5) / d).setDepth(v)), a: 0, v: 0 }); }
    if (z >= 0) {
      const w = this.world; for (const o of w.rocks) if (o.z === z) land.rocks.set(o, keep(this.add.image(o.x, o.y, 'cl-rock4').setOrigin(.5, 56 / 72).setScale(1 / d).setDepth(o.y)));
      for (const o of w.puffs) if (o.z === z) land.puffs.set(o, keep(this.add.image(o.x, o.y, 'cl-puff').setOrigin(.5, 28 / 34).setScale(1 / d).setDepth(o.y)));
      for (const o of w.eggs) if (o.z === z) land.eggs.set(o.id, keep(this.add.image(o.x, o.y, this.egg(o.k, 0)).setOrigin(.5, 48 / 60).setScale(.8 / d).setDepth(o.y)));
      if (z < ZONES.length - 1) land.gate = keep(this.add.image(0, top(z) + 14, 'cl-gate').setOrigin(.5, 58 / 80).setScale(1 / d).setDepth(top(z) + 14).setVisible(w.s.open <= z + 1));
      for (const m of w.mobs) if (m.z === z && !(m.gone > 0)) this.mobView(land, m);
    }
    this.lands.set(z, land);
  }
  private mobView(land: Land, m: Mob) { const coat = m.boss ? ZONES[m.z].boss.coat : ZONES[m.z].wild[m.wild].coat, v = new DinoView(this, `cl-${m.z}${m.wild}-`, m.k, coat, m.size); land.mobs.set(m, v); return v; }
  private clear(z: number) { const l = this.lands.get(z); if (!l) return; l.things.forEach(t => t.destroy()); l.mobs.forEach(v => v.destroy()); this.textures.remove('cl-ground' + z); this.lands.delete(z); }
  private egg(k: Kind, cracks: number) { const key = 'cl-egg-' + k + cracks; if (!this.textures.exists(key)) paint(this, key, 60, 60, density(), c => { c.translate(30, 49); drawEgg(c, DINOS[k].coat, cracks); }); return key; }

  // ---- buttons
  travel(z: number) { if (this.world.out > 0) return; this.world.go(z); brush(700, .3, .2); }
  toggle(k: Kind) { const ok = this.world.toggle(k); if (ok) { sfx.set(); this.store(); } else sfx.nope(); this.tell(); }
  season() { [...this.lands.keys()].forEach(z => this.clear(z)); this.world.nextSeason(); this.drops.forEach(i => i.destroy()); this.drops.clear(); this.store(); this.tell(); }
  refresh() { this.tell(); }
  /** Cracks the next egg, for keyboards. */
  crackNext() { if (this.world.home && this.world.s.nest.length) { this.crack(0); return true; } return false; }

  // ---- touch
  private tap(x: number, y: number) {
    if (this.world.home) { for (let i = this.eggs.length - 1; i >= 0; i--) if (Math.hypot(this.eggs[i].x - x, this.eggs[i].y - 18 - y) < 38) { this.crack(i); return; } }
    for (const o of this.idlers.values()) if (Math.hypot(o.x - x, o.y - 26 - y) < 40) { o.hop = 1; o.rest = 1.4; o.v.squash = 1; const f = 700 - o.v.size * 420; tone(f, f * 1.6, .1, .2, 'triangle'); tone(f * 1.5, f, .12, .14, 'triangle', .09); buzz(10); return; }
    for (const [k, v] of this.pals) if (Math.hypot(v.box.x - x, v.box.y - 26 - y) < 38) { v.squash = 1; const f = 700 - v.size * 420 + DINOS[k].share * 40; tone(f, f * 1.6, .1, .2, 'triangle'); buzz(10); return; }
  }
  private crack(i: number) {
    const w = this.world, e = w.s.nest[i], img = this.eggs[i]; if (!e || !img) return; const x = img.x, y = img.y, got = w.crack(i); buzz(got ? [16, 40, 24] : 14);
    if (!got) { tone(900 + e.cracks * 200, 300, .05, .3, 'triangle'); brush(2600, .06, .2); this.shells.explode(2, x, y - 24); img.setTexture(this.egg(e.k, e.cracks)); this.tweens.add({ targets: img, angle: { from: e.cracks % 2 ? 16 : -16, to: 0 }, duration: 380, ease: 'Elastic.easeOut' }); return; }
    sfx.cork(); this.time.delayedCall(90, () => (got.first ? sfx.win() : sfx.seal(3))); this.shells.explode(12, x, y - 20); this.dust.explode(10, x, y - 20); this.store(); this.tell({ hatched: { ...got, packed: w.s.pack.includes(got.k) } });
  }

  // ---- every frame
  update(_t: number, ms: number) {
    const dt = Math.min(.05, ms / 1000), w = this.world, s = this.stick; let ix = 0, iy = 0;
    if (s && s.far) { const m = Math.hypot(s.dx, s.dy); if (m > 7) { const f = Math.min(1, m / 42) / m; ix = s.dx * f; iy = s.dy * f; } }
    const K = this.keys, kx = +K.has('right') - +K.has('left'), ky = +K.has('down') - +K.has('up'); if (kx || ky) { const m = Math.hypot(kx, ky); ix = kx / m; iy = ky / m; }
    if (document.querySelector('dialog[open]')) ix = iy = 0;
    w.step(dt / 2, ix, iy); w.step(dt / 2, ix, iy); this.hear(); this.look(dt); this.show(dt);
    this.saveAt += dt; if (this.saveAt > 6) this.store();
    const line = [w.zone, w.home, w.s.meat, w.s.amber, w.s.stack.length, w.room, w.s.nest.length, w.s.open].join(); if (line !== this.shown) { this.shown = line; this.tell(); }
  }
  private look(dt: number) {
    const w = this.world; if (!w) return; const e = dt ? 1 - Math.exp(-7 * dt) : 1; this.cx += (w.x - this.cx) * e; this.cy += (w.y - 14 - this.cy) * e;
    const mx = Math.max(0, WIDTH + 130 - this.vw / 2), hi = top(ZONES.length - 1) - HIGH + this.vh / 2, lo = LOW - this.vh / 2; this.cx = Phaser.Math.Clamp(this.cx, -mx, mx); this.cy = Phaser.Math.Clamp(this.cy, hi, lo); this.cameras.main.setScroll(this.cx - this.vw / 2, this.cy - this.vh / 2);
    for (let z = -1; z < ZONES.length; z++) { const { y, h } = strip(z), a = this.cy - this.vh / 2, b = this.cy + this.vh / 2, seen = y < b + 60 && y + h > a - 60, near = y < b + 400 && y + h > a - 400; if (seen && !this.lands.has(z)) this.build(z); else if (!near && this.lands.has(z)) this.clear(z); }
  }
  private climb(gap = 700) { const t = this.time.now; this.streak = t - this.streakAt < gap ? this.streak + 1 : 0; this.streakAt = t; return this.streak; }
  private fly(key: string, x0: number, y0: number, x1: number, y1: number, size = 1) { if (calm.matches) return; const z = size / density(), i = this.add.image(x0, y0, key).setScale(z).setDepth(AIR - 20), p = { v: 0 }, lift = 40 + Math.random() * 40; this.tweens.add({ targets: p, v: 1, duration: 260, ease: 'Sine.easeIn', onUpdate: () => i.setPosition(x0 + (x1 - x0) * p.v, y0 + (y1 - y0) * p.v - Math.sin(p.v * Math.PI) * lift).setRotation(p.v * 5), onComplete: () => i.destroy() }); }
  private hear() {
    const w = this.world, now = this.time.now; let keep = false;
    for (const e of w.events) switch (e.t) {
      case 'bite': {
        this.bits.explode(e.mine ? 5 : 2, e.x, e.y - 24); for (const l of this.lands.values()) { for (const [m, v] of l.mobs) if (m === e.at) v.squash = 1; for (const [r, i] of l.rocks) if (r === e.at) { i.setTexture('cl-rock' + Math.max(0, Math.ceil(r.hp))); if (!calm.matches) this.tweens.add({ targets: i, angle: { from: Math.random() < .5 ? 7 : -7, to: 0 }, duration: 220, ease: 'Back.easeOut' }); } }
        if (!e.mine && now - this.bitAt < 90) break; this.bitAt = now; const v = e.mine ? 1 : .45; if (e.rock) { const f = 1500 + Math.random() * 500; tone(f, f * .8, .07, .13 * v, 'triangle'); tone(f * 2.3, f * 2.3, .05, .04 * v); } else { brush(1100 + Math.random() * 500, .07, .24 * v); tone(210, 90, .07, .3 * v, 'triangle'); } if (e.mine) buzz(7); break; }
      case 'beaten': { const m = e.mob; this.dust.explode(m.boss ? 34 : 9, m.x, m.y - 26 * m.size); sfx.pop(.2 + m.size * .3); buzz(m.boss ? [20, 50, 20, 50, 40] : 16); const l = this.lands.get(m.z), v = l?.mobs.get(m); if (v) { l!.mobs.delete(m); const y = m.y; this.tweens.add({ targets: v.box, y: y - 46, scale: .2, angle: m.face * -200, alpha: .3, duration: calm.matches ? 1 : m.boss ? 620 : 300, ease: 'Quad.easeOut', onComplete: () => v.destroy() }); } if (m.boss) { sfx.win(); keep = true; } break; }
      case 'broke': this.dust.explode(8, e.x, e.y - 20); sfx.clink(); sfx.thud(.3); buzz(18); break;
      case 'puff': { const n = this.climb(500); this.popper.pop(e.x, e.y - 13, 10 + Math.min(8, n)); note(n % 11, .06); break; }
      case 'got': { const n = this.climb(); note(Math.min(10, n), e.amber ? .12 : .09); if (e.amber) this.bits.explode(4, e.x, e.y - 20); else { this.swayV += (Math.random() - .5) * 2; buzz(5); } break; }
      case 'full': this.tell({ note: 'Your back is full. Take it home and come back for the rest.' }); sfx.nope(); break;
      case 'bank': this.fly('cl-meat', w.x, w.y - 50 - e.left * 6, LARDER.x + (Math.random() - .5) * 70, LARDER.y - 8, .8); note(this.climb() % 11, .1); buzz(4); if (!e.left) keep = true; break;
      case 'nested': sfx.set(); keep = true; break;
      case 'pay': { const p = PADS[e.pad], egg = e.pad === 'egg'; if (egg) this.fly('cl-amber', w.x, w.y - 40, p.x, p.y, .8); else this.fly('cl-meat', LARDER.x, LARDER.y - 10, p.x, p.y, .7); const f = 300 + 500 * w.s.paid[e.pad] / Math.max(1, w.cost(e.pad)); tone(f, f * 1.3, .05, .13); break; }
      case 'level': { const p = PADS[e.pad]; this.dust.explode(12, p.x, p.y - 6); sfx.seal(2); buzz([12, 30, 20]); this.leader.squash = 1; const i = this.pads[e.pad].pic, z = 1 / density(); this.tweens.add({ targets: i, scaleY: { from: z * .7, to: z }, duration: 420, ease: 'Elastic.easeOut' }); keep = true; break; }
      case 'egg': sfx.seal(4); buzz([10, 40, 20]); this.dust.explode(8, w.x, w.y - 50); this.lands.forEach(l => l.eggs.forEach((i, id) => { if (w.s.found.includes(id)) { i.destroy(); l.eggs.delete(id); } })); this.tell({ note: 'An egg! Take it home to hatch it.' }); keep = true; break;
      case 'ouch': this.leader.squash = 1; tone(240, 130, .13, .3, 'triangle'); buzz(e.boss ? 40 : 20); break;
      case 'slam': sfx.thud(1); this.dust.explode(16, e.x, e.y); if (!calm.matches) this.cameras.main.shake(160, .004); break;
      case 'dizzy': tone(500, 160, .6, .22, 'triangle'); tone(660, 200, .7, .12, 'sine', .1); buzz([40, 60, 40]); this.tell({ note: 'Too many bumps. The pack is carrying you home.' }); break;
      case 'moved': this.cx = w.x; this.cy = w.y; this.veil = 1; this.look(0); keep = true; break;
      case 'opened': { const g = this.lands.get(e.z)?.gate, last = w.done; if (g) this.tweens.add({ targets: g, scaleX: 0, scaleY: 0, angle: 30, duration: 500, ease: 'Back.easeIn', onComplete: () => g.setVisible(false) }); this.time.delayedCall(last ? 2600 : 60, () => this.tell(last ? { done: true } : { note: e.z < ZONES.length - 1 ? `The way to ${ZONES[e.z + 1].name} is open.` : '' })); keep = true; break; }
    }
    w.events = []; if (keep) this.store();
  }

  private show(dt: number) {
    const w = this.world, s = w.s, d = density(), z = 1 / d, t = this.time.now / 1000, out = w.out > 0; this.floor.clear(); this.bars.clear(); this.air.clear();
    // you, and the stack that leans as you turn
    this.leader.pose(dt, w.x, w.y, w.face, w.moving, w.lunge); if (out) this.leader.box.setRotation(-w.face * Math.min(1.45, (1.5 - w.out) * 5)); else this.leader.box.setRotation(0);
    const vx = dt ? (w.x - this.lastX) / dt : 0; this.lastX = w.x; if (Math.abs(vx) < 900) this.swayV += (-vx * .0032 - this.sway) * 130 * dt; this.swayV *= Math.exp(-5 * dt); this.sway += this.swayV * dt; this.sway = Phaser.Math.Clamp(this.sway, -1.6, 1.6);
    const show = Math.min(20, s.stack.length), pile = show + s.eggs.length; while (this.stack.length < pile) this.stack.push(this.add.image(0, 0, 'cl-meat')); while (this.stack.length > pile) this.stack.pop()!.destroy();
    this.stack.forEach((i, n) => { const egg = n >= show, h = n * 8 + (egg ? 8 + (n - show) * 20 : 0), q = (n / 9) ** 1.5; i.setTexture(egg ? this.egg(s.eggs[n - show], 0) : 'cl-meat').setScale((egg ? .62 : .74) * z).setPosition(w.x - w.face * 9 + this.sway * 13 * q + (n % 2 ? 2 : -2), w.y - 46 - h - Math.abs(Math.sin(t * 15)) * 2 * w.moving).setRotation(egg ? this.sway * .2 : (n % 2 ? .12 : -.12) + this.sway * .16).setDepth(w.y + .5 + n * .001).setVisible(!out); });
    // the pack
    for (const [k, v] of this.pals) if (!s.pack.includes(k)) { v.destroy(); this.pals.delete(k); }
    for (const p of w.pals) { const size = SIZES[stageOf(s.dinos[p.k] ?? 1)]; let v = this.pals.get(p.k); if (v && v.size !== size) { v.destroy(); v = undefined; } if (!v) this.pals.set(p.k, v = this.mine(p.k, size)); v.pose(dt, p.x, p.y, p.face, p.moving, p.lunge); }
    this.homebodies(dt); if (w.home || this.cy > -HOME - this.vh / 2) this.homestead(t);
    // everyone and everything else
    for (const m of w.mobs) if (!(m.gone > 0)) { const l = this.lands.get(m.z); if (l && !l.mobs.has(m)) { const v = this.mobView(l, m); v.box.setScale(0); this.tweens.add({ targets: v.box, scale: 1, duration: 300, ease: 'Back.easeOut' }); } }
    let boss: Mob | null = null;
    for (const l of this.lands.values()) {
      for (const [m, v] of l.mobs) {
        const full = m.boss ? 1.15 : .45, rear = m.wind > 0 ? 1 - m.wind / full : 0; if (m.boss) { v.setAsleep(!m.cross); boss = Math.hypot(m.x - w.x, m.y - w.y) < 420 ? m : boss; } v.pose(dt, m.x, m.y, m.face, m.moving, 0, rear);
        if (m.boss && m.wind > 0) { this.floor.fillStyle(0xff5a3c, .2).fillCircle(m.x, m.y, SLAM).fillStyle(0xff5a3c, .3).fillCircle(m.x, m.y, SLAM * rear).lineStyle(5, 0xfff3da, .9).strokeCircle(m.x, m.y, SLAM); }
        if (!m.boss && m.hp < m.max) this.bar(m.x, m.y - 104 * m.size - 12, 46, 8, m.hp / m.max, 0xff8a3c);
      }
      for (const [r, i] of l.rocks) { const up = !(r.gone > 0); if (up !== i.visible) { i.setVisible(up).setTexture('cl-rock4'); if (up) this.tweens.add({ targets: i, scale: { from: 0, to: z }, duration: 360, ease: 'Back.easeOut' }); } }
      for (const [p, i] of l.puffs) { const up = !(p.gone > 0); if (up !== i.visible) { i.setVisible(up); if (up) this.tweens.add({ targets: i, scale: { from: 0, to: z }, duration: 420, ease: 'Back.easeOut' }); } }
      for (const i of l.eggs.values()) i.setRotation(Math.max(0, Math.sin(t * 1.7 + i.x)) ** 8 * Math.sin(t * 30) * .12);
      for (const q of l.tufts) {
        const dx = q.img.x - w.x, dy = q.img.y - w.y; if (w.moving > .2 && Math.abs(dx) < 30 && Math.abs(dy) < 20) { q.v += (Math.sign(dx) || 1) * 26 * dt * 6; if (t - this.rustled > .13) { this.rustled = t; rustle(1800 + Math.random() * 1600, .08, .05); } }
        if (q.a || q.v) { q.v += (-q.a * 150 - q.v * 5) * dt; q.a = Phaser.Math.Clamp(q.a + q.v * dt, -1, 1); if (Math.abs(q.a) + Math.abs(q.v) < .01) q.a = q.v = 0; q.img.setRotation(q.a); }
      }
    }
    if (boss) { const y = boss.y - RISE[boss.k] * boss.size - 18; this.bar(boss.x, y, 150, 13, boss.hp / boss.max, 0xff5a3c); this.bossName.setText(ZONES[boss.z].boss.name).setPosition(boss.x, y - 20).setVisible(true); } else this.bossName.setVisible(false);
    if (w.hearts < w.maxHearts - .01 && !out) this.bar(w.x, w.y + 16, 62, 9, w.hearts / w.maxHearts, 0xef3f62);
    if (out) for (let n = 0; n < 4; n++) { const a = t * 6 + n * 1.571; this.air.fillStyle(n % 2 ? 0xffffff : 0xffd84d).fillCircle(w.x + Math.cos(a) * 34, w.y - 34 + Math.sin(a) * 11, 5); }
    // things on the ground
    const now = new Set<number>(); for (const o of w.drops) { now.add(o.id); let i = this.drops.get(o.id); if (!i) this.drops.set(o.id, i = this.add.image(o.x, o.y, o.amber ? 'cl-amber' : 'cl-meat')); this.settle(i, o, z, t); } for (const [id, i] of this.drops) if (!now.has(id)) { i.destroy(); this.drops.delete(id); }
    const goal = out ? null : this.goal(); if (goal) { const a = Math.atan2(goal.y - w.y, goal.x - w.x), r = 78 + Math.sin(t * 5) * 5, x = w.x + Math.cos(a) * r, y = w.y - 16 + Math.sin(a) * r, p = (q: number, m: number) => ({ x: x + Math.cos(a + q) * m, y: y + Math.sin(a + q) * m }), A = p(0, 18), B = p(2.45, 15), C = p(-2.45, 15); this.air.lineStyle(7, 0x3a2016, .85).strokeTriangle(A.x, A.y, B.x, B.y, C.x, C.y).fillStyle(0xffd84d).fillTriangle(A.x, A.y, B.x, B.y, C.x, C.y); }
    const j = this.stick; if (j?.far) { const x = this.cx + j.x / this.k - this.vw / 2, y = this.cy + j.y / this.k - this.vh / 2; this.air.fillStyle(0x1a2140, .16).fillCircle(x, y, 74 / this.k).lineStyle(3, 0xffffff, .6).strokeCircle(x, y, 74 / this.k).fillStyle(0xffffff, .75).fillCircle(x + j.dx / this.k, y + j.dy / this.k, 25 / this.k); }
    if (this.veil > 0) { this.air.fillStyle(0xfff3e2, Math.min(1, this.veil)).fillRect(this.cx - this.vw, this.cy - this.vh, this.vw * 2, this.vh * 2); this.veil -= dt * 3.4; }
  }
  private mine(k: Kind, size: number) { return new DinoView(this, `cl-pal-${k}${size}-`, k, DINOS[k].coat, size); }
  private settle(i: Pic, o: Drop, z: number, t: number) { const b = Math.min(1, o.age / .35), hop = o.pull ? 14 : Math.sin(b * Math.PI) * 34 + (b >= 1 ? 3 + Math.sin(t * 4 + o.id) * 3 : 0); i.setPosition(o.x, o.y - 8 - hop).setScale(z * (.3 + .5 * b) * (o.amber ? 1.05 : 1)).setDepth(o.y + 1).setAlpha(o.age > 85 ? (90 - o.age) / 5 : 1); }
  private bar(x: number, y: number, w: number, h: number, v: number, col: number) { const g = this.bars; g.fillStyle(0x3a2016, .9).fillRoundedRect(x - w / 2 - 2.5, y - 2.5, w + 5, h + 5, h / 2 + 2); g.fillStyle(0xfff3da).fillRoundedRect(x - w / 2, y, w, h, h / 2); const q = Math.max(0, w * v); if (q > 2) g.fillStyle(col).fillRoundedRect(x - w / 2, y, q, h, Math.min(h, q) / 2); }
  /** Where the arrow points: home when you're full, then whatever is worth doing next. */
  private goal(): { x: number; y: number } | null {
    const w = this.world, s = w.s; let g: { x: number; y: number } | null = null;
    if (w.home) { if (s.stack.length || s.nest.length) return null; const p = PAD_IDS.filter(p => w.cost(p) && (p === 'egg' ? s.amber : s.meat) + s.paid[p] >= w.cost(p)).sort((a, b) => w.cost(a) - w.cost(b))[0]; g = p ? PADS[p] : { x: 0, y: -HOME - 40 }; }
    else if (s.stack.length >= w.room) g = { x: 0, y: w.zone > 0 ? top(w.zone - 1) - 10 : -HOME }; else { const m = w.mobs.find(m => m.boss && m.z === w.zone && !(m.gone > 0)); if (m && s.lv.bite >= w.power(m.z) * 5 + 3) g = m; }
    return g && Math.hypot(g.x - w.x, g.y - w.y) > (w.home ? 60 : 200) ? g : null;
  }
  /** The ones who stayed behind potter about the nest. */
  private homebodies(dt: number) {
    const w = this.world, s = w.s, here = this.cy > -HOME - this.vh / 2; for (const [k, o] of this.idlers) if (!here || s.pack.includes(k) || o.v.size !== SIZES[stageOf(s.dinos[k] ?? 1)]) { o.v.destroy(); this.idlers.delete(k); } if (!here) return;
    for (const k of Object.keys(s.dinos) as Kind[]) {
      if (s.pack.includes(k)) continue; let o = this.idlers.get(k); if (!o) { const a = Math.random() * 6.283; o = { v: this.mine(k, SIZES[stageOf(s.dinos[k]!)]), x: Math.cos(a) * 200, y: Math.sin(a) * 150 + 40, tx: 0, ty: 0, rest: Math.random() * 3, hop: 0, face: 1 }; o.tx = o.x; o.ty = o.y; this.idlers.set(k, o); }
      o.rest -= dt; o.hop = Math.max(0, o.hop - dt * 2.6); const gx = o.tx - o.x, gy = o.ty - o.y, g = Math.hypot(gx, gy); let moving = 0; if (o.rest <= 0) { if (g > 4) { o.x += gx / g * 42 * dt; o.y += gy / g * 42 * dt; moving = .55; if (Math.abs(gx) > 4) o.face = Math.sign(gx); } else { o.rest = 1 + Math.random() * 5; const a = Math.random() * 6.283; o.tx = Math.cos(a) * (150 + Math.random() * 90); o.ty = 30 + Math.sin(a) * (110 + Math.random() * 90); } }
      o.v.pose(dt, o.x, o.y, o.face, moving); if (o.hop) o.v.box.y -= Math.sin(o.hop * Math.PI) * 30;
    }
  }
  private homestead(t: number) {
    const w = this.world, s = w.s, d = density(), z = 1 / d, want = s.meat < 1 ? 0 : Math.min(26, Math.ceil(Math.log2(s.meat + 1) * 1.7));
    while (this.heap.length < want) { const n = this.heap.length, row = n < 9 ? 0 : n < 16 ? 1 : n < 21 ? 2 : n < 24 ? 3 : 4, first = [0, 9, 16, 21, 24][row], size = [9, 7, 5, 3, 2][row]; this.heap.push(this.add.image(LARDER.x + (n - first - (size - 1) / 2) * 17, LARDER.y + 4 - row * 13 + (n % 2) * 4, 'cl-meat').setScale(.8 * z).setRotation(n * 1.7 % 1.2 - .6).setDepth(LARDER.y - 4 + n * .01)); } while (this.heap.length > want) this.heap.pop()!.destroy();
    const set = (o: Phaser.GameObjects.Text, v: string) => { if (o.text !== v) o.setText(v); }; set(this.larder, s.meat < 1 ? 'Larder' : short(s.meat)); set(this.more, s.nest.length > 5 ? '+' + (s.nest.length - 5) : '');
    const n = Math.min(5, s.nest.length); while (this.eggs.length < n) this.eggs.push(this.add.image(0, 0, 'cl-meat').setOrigin(.5, 49 / 60)); while (this.eggs.length > n) this.eggs.pop()!.destroy();
    this.eggs.forEach((i, q) => { const e = s.nest[q], x = NEST.x + (q - (n - 1) / 2) * 34, y = NEST.y + 12 + (q % 2) * 9; i.setTexture(this.egg(e.k, e.cracks)).setPosition(x, y).setScale(z * (1 + .03 * Math.sin(t * 4 + q))).setDepth(y); if (!this.tweens.isTweening(i)) i.setRotation(Math.max(0, Math.sin(t * 2.1 + q * 1.3)) ** 10 * Math.sin(t * 34) * .13); });
    for (const p of PAD_IDS) {
      const cost = w.cost(p), pad = PADS[p], left = cost - s.paid[p], purse = p === 'egg' ? s.amber : s.meat; set(this.pads[p].cost, cost ? short(left) : 'Best'); this.pads[p].cost.setAlpha(!cost || purse >= left ? 1 : .55);
      const v = cost ? s.paid[p] / cost : 1; if (v > 0) { this.floor.lineStyle(7, p === 'egg' ? 0xff8a1f : 0x3aa76d, 1).beginPath(); const N = Math.ceil(40 * v); for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * 2 * v * i / N, x = pad.x + Math.cos(a) * 39, y = pad.y + Math.sin(a) * 29; if (i) this.floor.lineTo(x, y); else this.floor.moveTo(x, y); } this.floor.strokePath(); }
    }
    this.floor.setDepth(-6950);
  }
}
const RISE: Record<Kind, number> = { raptor: 112, para: 122, trike: 96, ptero: 100, ankylo: 72, brachio: 162, stego: 108, dimetro: 114, rex: 134 };

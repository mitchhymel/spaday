// Wordspool: solitaire with words. Theme cards open pockets, and words go in the pocket they belong to.
import Phaser from 'phaser';
import { BUBBLE, Popper, makeBubbleTextures, ringOut } from '../../core/bubbles.ts';
import { buzz, sfx } from '../../core/feel.ts';
import { calm, load, save } from '../../core/store.ts';
import { cssCamera, density } from '../../core/view.ts';
import { CH, CW, CardView, FELT, STITCHES, paintShared, paintTheme, paintWord } from './cards.ts';
import * as L from './logic.ts';
import { say } from './sound.ts';

type Past = Omit<L.Board, 'cards' | 'themes'>;           // the cards themselves never change, so steps don't repeat them
interface Progress { best: number; n: number; board: L.Board | null; past: Past[]; extra: boolean }
export const threadProgress = () => load<Progress>('thread', { best: 1, n: 1, board: null, past: [], extra: false });
const GAP = 8, STRIP = 27, TUCK = 9, ROW = CH + 14;

export class ThreadScene extends Phaser.Scene {
  level = 1; best = 1; extra = false; won = false;
  board!: L.Board;
  private past: Past[] = [];
  private cards: CardView[] = [];
  private spools: Phaser.GameObjects.Image[] = [];
  private picked = ''; private drag: { from: string; cards: number[]; dx: number; dy: number; x0: number; y0: number; moving: boolean; was: boolean } | null = null;
  private hinted: { from: string; to?: string } | null = null;
  private landed: number[] = [];                          // words that have visibly reached each pocket
  private sewn: number[] = [];                            // how far the thread has run around each theme card, 0 to 1
  private place: number[] = [];                           // the pocket each theme was last in
  private away = new Set<number>();                       // finished themes that have been wound onto a spool
  private under!: Phaser.GameObjects.Graphics; private threads!: Phaser.GameObjects.Graphics; private glow!: Phaser.GameObjects.Graphics;
  private popper!: Popper; private lint!: Phaser.GameObjects.Particles.ParticleEmitter;
  private floaters: Phaser.GameObjects.Image[] = [];
  private W = 0; private H = 0; private s = 0; private res = 0; private left = 0; private rowY = 0; private colY = 0; private colH = 0; private deckY = 0;
  private cursor = -1; private epoch = 0;
  constructor() { super('thread'); }

  create() {
    makeBubbleTextures(this);
    this.cards = []; this.spools = []; this.floaters = []; this.picked = ''; this.drag = null; this.hinted = null; this.cursor = -1; this.res = 0; this.W = 0;
    this.under = this.add.graphics().setDepth(1); this.threads = this.add.graphics().setDepth(900); this.glow = this.add.graphics().setDepth(4000);
    this.popper = new Popper(this, 5000);
    this.lint = this.add.particles(0, 0, 'dot', { emitting: false, speed: { min: 70, max: 210 }, lifespan: { min: 350, max: 650 }, scale: { start: .22, end: 0 }, gravityY: 380 }).setDepth(3000);
    const p = threadProgress(); this.best = p.best;
    this.open(p.n, p.board, p.past, p.extra);
    cssCamera(this, (w, h) => { const first = !this.W; this.W = w; this.H = h; this.layout(); if (first) this.deal(); });
    this.input.on('pointerdown', (q: Phaser.Input.Pointer) => this.press(q.worldX, q.worldY));
    this.input.on('pointermove', (q: Phaser.Input.Pointer) => { if (q.isDown) this.pull(q.worldX, q.worldY); });
    this.input.on('pointerup', () => this.release()); this.input.on('pointerupoutside', () => this.release()); this.input.on('gameout', () => this.release());
    const epoch = this.epoch;                              // the title font may arrive after the first paint
    document.fonts.load('400 20px Shrikhand').then(f => { if (f.length && this.scene.isActive() && epoch <= this.epoch) { this.res = 0; this.layout(); } }).catch(() => {});
  }

  // ---- levels
  open(n: number, board: L.Board | null = null, past: Past[] = [], extra = false) {
    this.clearFloaters(); this.level = n; this.board = board ?? L.makeLevel(n); this.past = past; this.extra = extra; this.won = false; this.drag = null; this.picked = ''; this.hinted = null;
    this.cards.forEach(c => c.box.destroy()); this.spools.forEach(i => { this.tweens.killTweensOf(i); i.destroy(); });
    this.res = 0; this.cards = []; this.spools = []; this.place = this.board.themes.map((_, t) => Math.max(0, this.board.pockets.indexOf(t)));
    this.sync(); this.sewn = this.landed.map((k, t) => k / this.board.themes[t].size);
    if (this.W) { this.layout(); this.deal(); }
    this.store(); this.changed();
    if (L.isWon(this.board)) this.celebrate();
  }
  next() { this.open(this.level + 1); }
  restart() {
    if (!this.canUndo) return;
    this.past.push(this.snap()); const past = this.past; this.board = L.makeLevel(this.level); while (this.extra && this.board.pockets.length < this.pockets) this.board.pockets.push(null);
    this.past = past; say.flip(); this.settle();
  }
  private get pockets() { return L.spec(this.level).pockets + (this.extra ? 1 : 0); }
  private snap(): Past { const { cards: _c, themes: _t, ...rest } = L.copy(this.board); return rest; }
  private store() { save('thread', { best: this.best, n: this.level, board: this.board, past: this.past.slice(-150), extra: this.extra } satisfies Progress); }
  private changed(note = '') { this.game.events.emit('thread', { note }); }
  get canUndo() { return this.past.length > 0 && !this.won; }
  // Make what is on screen agree with the board, dropping any animation still on its way.
  private sync() {
    this.epoch++; this.landed = this.board.put.map(p => p.length); this.away = new Set(this.board.done);
    this.cards.forEach(c => { c.land = null; c.wait = 0; }); this.label();
    this.spools.forEach((im, t) => { this.tweens.killTweensOf(im); im.setVisible(this.away.has(t)).setAngle(0).setScale(1 / density()); });
  }
  private settle() { this.drag = null; this.picked = ''; this.hinted = null; this.sync(); this.aim(); this.store(); this.changed(); }
  private deal() {
    if (calm.matches || !this.cards.length) { this.cards.forEach(c => c.jump()); return; }
    const from = this.at('d'); let i = 0;
    const order = [...this.board.cols.flatMap(c => [...c.down, ...c.up])], rows = Math.max(...this.board.cols.map(c => c.down.length + c.up.length));
    this.cards.forEach(c => { c.jump(); });
    for (let r = 0; r < rows; r++) for (const col of this.board.cols) { const id = [...col.down, ...col.up][r]; if (id === undefined) continue; const c = this.cards[id], k = i++; c.x = from.x; c.y = from.y; c.turn = 0; c.wait = .12 + k * .026; if (k % 2 === 0) c.land = () => say.deal(k); }
    if (order.length) buzz(10);
  }

  // ---- where everything goes
  private layout() {
    const box = (id: string) => document.getElementById(id)?.getBoundingClientRect(), top = (box('thread-top')?.bottom ?? 80) + 6, foot = (box('thread-foot')?.top ?? this.H - 90) - 8, room = foot - top;
    this.s = Math.min((this.W - 16) / (CW * 4 + GAP * 3), room / 480, 1.45);
    const s = this.s, res = s * density(); this.colH = Math.min(room - ROW * 2 * s, 520 * s);
    this.left = this.W / 2 - (CW * 4 + GAP * 3) * s / 2; this.rowY = top + Math.max(0, (room - ROW * 2 * s - this.colH) / 2); this.colY = this.rowY + ROW * s; this.deckY = this.colY + this.colH + 14 * s;
    if (Math.abs(res - this.res) > .001) {
      this.res = res; paintShared(this, res);
      this.board.cards.forEach((c, i) => { if (c.word) paintWord(this, 'ct-' + i, c.word, res); else paintTheme(this, 'ct-' + i, this.board.themes[c.t].title, c.t, res); });
      if (!this.cards.length) { this.cards = this.board.cards.map((c, i) => new CardView(this, 'ct-' + i, !c.word)); this.spools = this.board.themes.map((_, t) => this.add.image(0, 0, 'ct-spool' + t).setDepth(30).setVisible(this.away.has(t))); this.label(); }
      this.cards.forEach(c => c.retexture(res)); this.spools.forEach((im, t) => im.setTexture('ct-spool' + t).setScale(1 / density()));
    }
    this.aim(); this.cards.forEach(c => c.jump());
  }
  // The middle of a pile's first card.
  private at(pile: string) {
    const s = this.s, i = +pile.slice(1) || 0, x = (k: number) => this.left + (CW / 2 + k * (CW + GAP)) * s;
    if (pile[0] === 's') { const n = this.board.pockets.length; return { x: this.W / 2 + (i - (n - 1) / 2) * (CW + GAP) * s, y: this.rowY + CH / 2 * s }; }
    if (pile[0] === 'c') return { x: x(i), y: this.colY + CH / 2 * s };
    return { x: x(pile === 'w' ? 2 : 3), y: this.deckY + CH / 2 * s };
  }
  private spoolAt(t: number) { const n = this.board.themes.length, cols = Math.ceil(n / (n > 4 ? 2 : 1)), rows = Math.ceil(n / cols), s = this.s, i = this.away.has(t) || this.board.done.includes(t) ? this.board.done.indexOf(t) : t; return { x: this.left + (20 + i % cols * 38) * s, y: this.deckY + (CH / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * 48) * s }; }
  private spread(i: number) {
    const c = this.board.cols[i], room = this.colH / this.s - CH, need = c.down.length * TUCK + Math.max(0, c.up.length - 1) * STRIP, k = Math.min(1, room / Math.max(1, need));
    return { tuck: TUCK * k, strip: STRIP * k };
  }
  private aim() {
    if (!this.cards.length) return;
    const b = this.board, s = this.s, set = (id: number, x: number, y: number, depth: number, up: boolean, size = 1) => { const c = this.cards[id]; c.tx = x; c.ty = y; c.depth = depth; c.faceUp = up; c.tsize = size; c.held = false; c.gone = false; c.stiff = 1; };
    b.deck.forEach((id, k) => { const p = this.at('d'), o = Math.min(k, 5) * 1.3 * s; set(id, p.x, p.y - o, 10 + k * .01, false); });
    b.waste.forEach((id, k) => { const p = this.at('w'), o = Math.min(2, b.waste.length - 1 - k) * 6 * s; set(id, p.x - o, p.y, 12 + k * .01, true); });
    b.cols.forEach((c, i) => { const p = this.at('c' + i), { tuck, strip } = this.spread(i); c.down.forEach((id, k) => set(id, p.x, p.y + k * tuck * s, 20 + k * .1, false)); c.up.forEach((id, k) => set(id, p.x, p.y + (c.down.length * tuck + k * strip) * s, 25 + k * .1, true)); });
    b.pockets.forEach((t, i) => { if (t !== null) this.place[t] = i; });
    b.cards.forEach((c, id) => {
      const inPocket = c.word ? b.put[c.t].includes(id) : b.pockets.includes(c.t) || b.done.includes(c.t); if (!inPocket) return;
      if (this.away.has(c.t)) { const p = this.spoolAt(c.t); set(id, p.x, p.y, 40, true, .16); this.cards[id].gone = true; return; }
      const p = this.at('s' + this.place[c.t]), k = c.word ? b.put[c.t].indexOf(id) : 0;
      set(id, p.x, p.y + (c.word ? Math.min(3, b.put[c.t].length - k) * 3.2 * s : 0), c.word ? 40 + k * .1 : 50, true);
    });
    this.spools.forEach((im, t) => { const p = this.spoolAt(t); im.setPosition(p.x, p.y).setVisible(this.away.has(t)); });
    if (this.picked) for (const id of L.held(b, this.picked)) { const c = this.cards[id]; c.ty -= 12 * s; c.tsize = 1.06; c.depth += 500; }
    if (this.drag?.moving) for (const id of this.drag.cards) this.cards[id].held = true;
    this.paintBoard();
  }
  private paintBoard() {
    const g = this.under.clear(), s = this.s, w = CW * s, h = CH * s;
    const dashes = (x: number, y: number, col: number, alpha: number) => { g.lineStyle(1.8 * s, col, alpha); for (const d of STITCHES) g.lineBetween(x + d.x1 * s, y + d.y1 * s, x + d.x2 * s, y + d.y2 * s); };
    this.board.pockets.forEach((_, i) => {
      const p = this.at('s' + i), r = { tl: 6 * s, tr: 6 * s, bl: 22 * s, br: 22 * s };
      g.fillStyle(0x0a3b41, .55).fillRoundedRect(p.x - w / 2 - 2 * s, p.y - h / 2 + 3 * s, w + 4 * s, h + 5 * s, r); g.fillStyle(0x1b7780).fillRoundedRect(p.x - w / 2 - 2 * s, p.y - h / 2, w + 4 * s, h + 3 * s, r);
      g.fillStyle(0x2a929a).fillRoundedRect(p.x - w / 2 - 2 * s, p.y - h / 2, w + 4 * s, 17 * s, { tl: 6 * s, tr: 6 * s, bl: 0, br: 0 });
      g.lineStyle(1.6 * s, 0xffd6a6, .9); for (let x = -w / 2 + 4 * s; x < w / 2 - 6 * s; x += 8 * s) g.lineBetween(p.x + x, p.y - h / 2 + 13 * s, p.x + x + 5 * s, p.y - h / 2 + 13 * s);
      g.fillStyle(0xffd6a6, .9).fillCircle(p.x, p.y + 12 * s, 8 * s); g.fillStyle(0x1b7780); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillCircle(p.x + a * 2.4 * s, p.y + (12 + b * 2.4) * s, 1.2 * s);
    });
    for (const id of ['c0', 'c1', 'c2', 'c3', 'w', 'd']) { const p = this.at(id); g.fillStyle(0x0a3b41, .3).fillRoundedRect(p.x - w / 2, p.y - h / 2, w, h, 11 * s); dashes(p.x, p.y, 0xe6fbf8, .28); }
    const d = this.at('d'); g.lineStyle(3 * s, 0xe6fbf8, .6).beginPath().arc(d.x, d.y, 13 * s, -.6, 4.4).strokePath(); g.fillStyle(0xe6fbf8, .6).fillTriangle(d.x + 3 * s, d.y - 12 * s, d.x + 17 * s, d.y - 14 * s, d.x + 13 * s, d.y);
    this.board.themes.forEach((_, t) => { if (t < this.board.done.length && this.away.size > t) return; const n = this.board.themes.length, cols = Math.ceil(n / (n > 4 ? 2 : 1)), rows = Math.ceil(n / cols); g.fillStyle(0x0a3b41, .5).fillCircle(this.left + (20 + t % cols * 38) * s, this.deckY + (CH / 2 + (Math.floor(t / cols) - (rows - 1) / 2) * 48) * s, 5 * s); });
  }
  private label() { this.board.themes.forEach((th, t) => { const id = this.board.cards.findIndex(c => c.t === t && !c.word); this.cards[id]?.count?.setText(this.landed[t] + '/' + th.size); }); }

  // ---- touch
  private hit(x: number, y: number): string {
    const s = this.s, near = (p: { x: number; y: number }, below = 0) => Math.abs(x - p.x) <= (CW + GAP) / 2 * s && y >= p.y - (CH / 2 + 7) * s && y <= p.y + (CH / 2 + 7) * s + below;
    for (let i = 0; i < this.board.pockets.length; i++) if (near(this.at('s' + i))) return 's' + i;
    if (near(this.at('w'))) return 'w'; if (near(this.at('d'))) return 'd';
    for (let i = 0; i < 4; i++) if (near(this.at('c' + i), this.colH - CH * s)) return 'c' + i;
    return '';
  }
  private press(x: number, y: number) {
    this.cursor = -1; if (this.popFloater(x, y)) return;
    if (this.spin(x, y) || this.won || this.drag) return;
    const pile = this.hit(x, y); if (!pile) { if (this.picked) this.putDown(); return; }
    const cards = L.held(this.board, pile);
    if (!cards.length || (this.picked && this.picked !== pile)) { this.tap(pile); return; }
    const was = this.picked === pile, c = this.cards[cards[0]]; if (!was) this.pick(pile);
    this.drag = { from: pile, cards: cards.slice(), dx: c.tx - x, dy: c.ty - y, x0: x, y0: y, moving: false, was };
  }
  private pull(x: number, y: number) {
    const d = this.drag; if (!d) { this.popFloater(x, y); return; }
    if (!d.moving) { if (Math.hypot(x - d.x0, y - d.y0) < 7) return; d.moving = true; this.hinted = null; }
    const c = this.cards[d.cards[0]]; c.tx = x + d.dx; c.ty = y + d.dy;
    d.cards.forEach((id, k) => { const o = this.cards[id]; o.held = true; o.depth = 100 + k; o.tsize = 1.08; o.stiff = k ? 2.2 : 4.5; });
  }
  private target() {
    const d = this.drag; if (!d?.moving) return '';
    const c = this.cards[d.cards[0]], n = this.cards[d.cards[d.cards.length - 1]], to = this.hit(c.tx, c.ty) || this.hit(c.tx, n.ty); return to === d.from || to === 'd' || to === 'w' ? '' : to;
  }
  private release() {
    const d = this.drag; if (!d) return;
    if (!d.moving) { this.drag = null; if (d.was) this.putDown(); return; }
    const to = this.target(); this.drag = null; this.picked = '';
    if (!to || !this.attempt(d.from, to)) { if (!to) sfx.set(); this.aim(); this.changed(this.why); }
  }
  private why = '';
  tap(pile: string) {
    if (this.won) return;
    this.hinted = null;
    if (pile === 'd') { this.draw(); return; }
    const from = this.picked, cards = L.held(this.board, pile);
    if (from === pile) { this.putDown(); return; }
    if (from) {
      if (L.canPlace(this.board, L.held(this.board, from), pile) || pile[0] === 's' || !cards.length) { this.picked = ''; if (!this.attempt(from, pile)) { this.aim(); this.changed(this.why); } return; }
    }
    if (cards.length) this.pick(pile);
  }
  private pick(pile: string) { this.picked = pile; this.hinted = null; say.lift(); this.aim(); this.changed(); }
  private putDown() { if (!this.picked) return; this.picked = ''; sfx.set(); this.aim(); this.changed(); }
  private attempt(from: string, to: string) {
    const b = this.board, cards = L.held(b, from).slice(), themed = cards.some(c => L.isTheme(b, c)); this.why = '';
    if (themed && to[0] === 's' && b.pockets[+to.slice(1)] !== null) { const gap = b.pockets.indexOf(null); if (gap >= 0) to = 's' + gap; }       // near enough
    const before = this.snap();
    if (!L.move(b, from, to)) {
      if (to[0] === 's') this.why = themed ? 'Every pocket is in use. Finish a theme' + (this.extra ? ' first.' : ', or add a pocket.') : b.pockets[+to.slice(1)] === null ? 'A pocket opens with a colored theme card.' : '';
      sfx.nope(); buzz([12, 30, 12]); cards.forEach(c => { this.cards[c].shake = .32; }); return false;
    }
    this.past.push(before); this.picked = ''; this.aim(); this.store();
    const t = b.cards[cards[0]].t; let last = 0;
    cards.forEach((id, k) => {
      const c = this.cards[id]; c.wait = calm.matches ? 0 : k * .05; last = Math.max(last, c.wait);
      c.land = () => {
        c.vs -= calm.matches ? 0 : 2.6;
        if (to[0] === 'c') { if (!k) say.lay(); return; }
        if (b.cards[id].word) { this.landed[t]++; say.stitch(this.landed[t] - 1); this.label(); } else { say.lay(); sfx.clink(); }
        if (this.landed[t] === b.themes[t].size && b.done.includes(t)) this.finish(t);
      };
    });
    if (to[0] === 's') this.place[t] = +to.slice(1);
    this.aim(); this.changed(L.stuck(b) ? 'Nothing left to play from here. Undo a few steps' + (this.extra ? '.' : ', or add a pocket.') : ''); return true;
  }
  private draw() {
    const before = this.snap(), turning = !this.board.deck.length; this.picked = '';
    if (!L.draw(this.board)) { sfx.nope(); this.aim(); this.changed('The deck is empty.'); return; }
    this.past.push(before); say.flip(); if (turning) { this.board.deck.forEach((id, k) => { this.cards[id].wait = calm.matches ? 0 : (this.board.deck.length - 1 - k) * .018; }); buzz([10, 30, 10]); }
    this.aim(); this.store(); this.changed();
  }
  undo() { if (!this.canUndo) return; const p = this.past.pop()!; this.board = { cards: this.board.cards, themes: this.board.themes, ...p }; while (this.extra && this.board.pockets.length < this.pockets) this.board.pockets.push(null); say.flip(); this.settle(); }
  addPocket() { if (this.extra || this.won) return; this.extra = true; this.board.pockets.push(null); sfx.clink(); buzz(12); this.aim(); this.store(); this.changed(); }
  hint() {
    if (this.won) return;
    this.drag = null; this.picked = ''; this.aim(); const h = L.hint(this.board); this.hinted = h; sfx.clink();
    if (!h) this.changed('This one can’t be finished from here. Undo a few steps' + (this.extra ? '.' : ', or add a pocket.'));
    else this.changed(h.from === 'd' ? (this.board.deck.length ? 'Draw another card.' : 'Tap the empty spot to turn the deck over.') : 'Move the marked cards to the arrow.');
  }
  key(k: string) {
    const piles = [...this.board.pockets.map((_, i) => 's' + i), 'c0', 'c1', 'c2', 'c3', 'w', 'd'], n = piles.length;
    if (k === 'ArrowRight' || k === 'ArrowLeft') { this.cursor = this.cursor < 0 ? this.board.pockets.length : (this.cursor + (k === 'ArrowRight' ? 1 : n - 1)) % n; return true; }
    if ((k === 'Enter' || k === ' ') && this.cursor >= 0) { this.tap(piles[Math.min(this.cursor, n - 1)]); return true; }
    if (k === 'd') { this.tap('d'); return true; }
    if (k === 'u' || k === 'z') { this.undo(); return true; }
    if (k === 'h') { this.hint(); return true; }
    if (k === 'Escape' && this.picked) { this.putDown(); return true; }
    return false;
  }

  // ---- a finished theme is wound onto a spool
  private finish(t: number) {
    const epoch = this.epoch, p = this.at('s' + this.place[t]), id = this.board.cards.findIndex(c => c.t === t && !c.word), n = this.board.done.indexOf(t);
    this.time.delayedCall(230, () => {
      if (epoch !== this.epoch) return;
      sfx.seal(n % 5); buzz([18, 40, 24]);
      if (!calm.matches) { this.cards[id].vs += 5; ringOut(this, p.x, p.y, 48 * this.s, 3000, FELT[t]); this.lint.setParticleTint(FELT[t]); this.lint.explode(22, p.x, p.y); }
    });
    this.time.delayedCall(620, () => {
      if (epoch !== this.epoch) return;
      this.away.add(t); this.aim(); const im = this.spools[t], s = 1 / density(); this.tweens.killTweensOf(im); im.setScale(0);
      this.tweens.add({ targets: im, scale: s, delay: 260, duration: 420, ease: 'Back.easeOut', onStart: () => sfx.pop(.4) });
      if (this.away.size === this.board.themes.length) this.celebrate();
    });
  }
  private spin(x: number, y: number) {
    for (const t of this.away) { const im = this.spools[t]; if (Math.hypot(im.x - x, im.y - y) > 21 * this.s) continue; say.stitch(this.board.done.indexOf(t)); this.tweens.killTweensOf(im); im.setAngle(0).setScale(1 / density()); this.tweens.add({ targets: im, angle: 360, duration: calm.matches ? 1 : 700, ease: 'Cubic.easeOut' }); return true; }
    return false;
  }
  private celebrate() {
    if (this.won) return;
    this.won = true; this.best = Math.max(this.best, this.level + 1); this.changed(); const epoch = this.epoch;
    save('thread', { best: this.best, n: this.level + 1, board: null, past: [], extra: false } satisfies Progress);
    this.time.delayedCall(700, () => { if (epoch === this.epoch) { sfx.win(); this.bubbleUp(); } });
  }
  private bubbleUp() {
    for (let i = 0; i < 22; i++) {
      const r = Phaser.Math.Between(17, 40), x = Phaser.Math.Between(20, this.W - 20), img = this.add.image(x, this.H + r + 10, 'bubble').setScale(r / BUBBLE).setDepth(4500); this.floaters.push(img);
      this.tweens.add({ targets: img, y: -60, duration: Phaser.Math.Between(6500, 11000), delay: i * 130, onComplete: () => { this.floaters = this.floaters.filter(o => o !== img); img.destroy(); } });
      this.tweens.add({ targets: img, x: x + Phaser.Math.Between(-40, 40), duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  private popFloater(x: number, y: number) {
    for (let i = this.floaters.length - 1; i >= 0; i--) { const o = this.floaters[i], r = o.displayWidth / 2; if (Math.hypot(o.x - x, o.y - y) < r + 6) { this.floaters.splice(i, 1); this.tweens.killTweensOf(o); this.popper.pop(o.x, o.y, r); o.destroy(); return true; } }
    return false;
  }
  private clearFloaters() { this.floaters.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.floaters = []; }

  update(now: number, ms: number) {
    const dt = Math.min(.05, ms / 1000), s = this.s, d = this.drag;
    // Cards behind the one under the finger trail after it like a ribbon.
    for (let part = 0; part < 4; part++) {
      if (d?.moving) for (let k = 1; k < d.cards.length; k++) { const a = this.cards[d.cards[k - 1]], c = this.cards[d.cards[k]]; c.tx = a.x; c.ty = a.y + STRIP * s; }
      for (const c of this.cards) c.step(dt / 4, s, calm.matches);
    }
    const g = this.threads.clear();
    this.board.pockets.map((t, i) => [t, i]).concat(this.board.done.map(t => [t, -1])).forEach(([t]) => {
      if (t === null || this.away.has(t)) return;
      const c = this.cards[this.board.cards.findIndex(x => x.t === t && !x.word)]; if (!c || c.far > 14 * s) return;
      const goal = this.landed[t] / this.board.themes[t].size; this.sewn[t] += (goal - this.sewn[t]) * Math.min(1, dt * 9); if (Math.abs(goal - this.sewn[t]) < .004) this.sewn[t] = goal;
      const n = Math.round(this.sewn[t] * STITCHES.length), k = s * c.size; g.lineStyle(2.6 * k, 0xfff6e8, 1); for (let i = 0; i < n; i++) { const q = STITCHES[i]; g.lineBetween(c.x + q.x1 * k, c.y + q.y1 * k, c.x + q.x2 * k, c.y + q.y2 * k); }
      if (this.sewn[t] !== goal && n) { const q = STITCHES[Math.min(n, STITCHES.length - 1)], a = Math.atan2(q.y2 - q.y1, q.x2 - q.x1), x = c.x + q.x1 * k, y = c.y + q.y1 * k; g.lineStyle(3 * k, 0xffd21f, 1).lineBetween(x, y, x + Math.cos(a) * 15 * k, y + Math.sin(a) * 15 * k); }     // the needle
    });
    const o = this.glow.clear(), ring = (pile: string, col: number) => {
      const b = this.board, p = this.at(pile), i = +pile.slice(1); let h = CH;
      if (pile[0] === 'c') { const c = b.cols[i], { tuck, strip } = this.spread(i); p.y += c.down.length * tuck * s; h += Math.max(0, c.up.length - 1) * strip; }
      o.lineStyle(3.5, col, .95).strokeRoundedRect(p.x - (CW / 2 + 3) * s, p.y - (CH / 2 + 3) * s, (CW + 6) * s, (h + 6) * s, 13 * s); return { x: p.x, y: p.y, end: p.y + (h - CH / 2) * s };
    };
    const over = this.target(); if (over) ring(over, 0xffffff);
    if (this.cursor >= 0) { const piles = [...this.board.pockets.map((_, i) => 's' + i), 'c0', 'c1', 'c2', 'c3', 'w', 'd']; if (piles[this.cursor]) ring(piles[this.cursor], 0xffffff); }
    if (this.hinted) {
      ring(this.hinted.from, 0xffd21f);
      if (this.hinted.to) { const p = this.at(this.hinted.to), i = +this.hinted.to.slice(1); let y = p.y + (CH / 2 + 12) * s; if (this.hinted.to[0] === 'c') { const c = this.board.cols[i], q = this.spread(i); y += (c.down.length * q.tuck + Math.max(0, c.up.length - 1) * q.strip) * s; } y += Math.sin(now / 160) * 4; o.fillStyle(0xffd21f).fillTriangle(p.x - 13, y + 18, p.x + 13, y + 18, p.x, y); }
    }
  }
}

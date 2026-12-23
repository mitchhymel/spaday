// Overgrown: match-3 levels earn stars, and stars restore a neglected garden.
import Phaser from 'phaser';
import { makeBubbleTextures } from '../../core/bubbles.ts';
import { load, save } from '../../core/store.ts';
import { cssCamera } from '../../core/view.ts';
import { BoardView, type Host } from './BoardView.ts';
import { GardenView, type GardenHost, type GardenState } from './GardenView.ts';
import { makePieceTextures } from './art.ts';
import { SPOTS, spot, type SpotId } from './gardenArt.ts';
import { makeLevel } from './levels.ts';
import * as L from './logic.ts';
import { snd } from './sound.ts';

interface Progress extends GardenState { n: number; stars: number; board: L.Board | null }
export const progress = (): Progress => ({ n: 1, stars: 0, board: null, looks: {}, flowers: [], ...load<Partial<Progress>>('overgrown', {}) });
const MAX_FLOWERS = 80;

export class OvergrownScene extends Phaser.Scene implements Host, GardenHost {
  mode: 'garden' | 'board' = 'garden';
  save!: Progress; board!: L.Board; shown: number[] = [];                // shown: what the goal counters say while pieces are still flying
  won = false; ending = false; digging = false; choosing: SpotId | null = null; trying = 0;
  private view: BoardView | null = null; private gardenView!: GardenView; private leafy!: Phaser.GameObjects.Graphics; private W = 0; private H = 0; private fresh = false;
  constructor() { super('overgrown'); }

  create() {
    makeBubbleTextures(this); makePieceTextures(this);
    this.save = progress(); this.mode = 'garden'; this.view = null; this.won = this.ending = this.digging = false; this.choosing = null; this.W = 0;
    this.leafy = this.add.graphics().setDepth(1).setVisible(false); this.gardenView = new GardenView(this, this); this.gardenView.show(true);
    this.changed(); cssCamera(this, (w, h) => { this.W = w; this.H = h; this.layout(true); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.mode === 'garden') this.gardenView.press(p.worldX, p.worldY); else if (!this.ending && !this.won) this.view?.press(p.worldX, p.worldY); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown && this.mode === 'board') this.view?.move(p.worldX, p.worldY); });
    const up = () => { this.gardenView.release(); this.view?.release(); }; this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.view?.destroy(); this.view = null; });
  }
  get garden(): GardenState { return this.save; }
  get complete() { return SPOTS.every(s => this.save.looks[s.id] !== undefined); }
  get canPlant() { return this.complete && this.save.stars > 0; }
  private changed(note = '') { this.game.events.emit('overgrown', { note }); }
  private store() { save('overgrown', this.save); }
  private layout(garden: boolean) {
    if (!this.W) return; const top = document.getElementById('og-top')?.getBoundingClientRect().bottom ?? 90, foot = document.getElementById('og-foot')?.getBoundingClientRect().top ?? this.H - 90;
    if (garden) {
      this.gardenView.build(this.W, this.H, 84, this.H - 92);
      const g = this.leafy.clear(); g.fillGradientStyle(0x2f7a55, 0x2f7a55, 0x17493a, 0x17493a, 1).fillRect(-20, -20, this.W + 40, this.H + 40);
      const r = new Phaser.Math.RandomDataGenerator(['og']); for (let i = 0; i < 46; i++) { const x = r.between(0, this.W), y = r.between(0, this.H), a = r.realInRange(0, 6.28), n = r.between(26, 60), dx = Math.cos(a) * n, dy = Math.sin(a) * n; g.fillStyle(i % 2 ? 0x3f9166 : 0x143f33, .28).fillPoints([[0, 0], [.3 * dx - .22 * dy, .3 * dy + .22 * dx], [.7 * dx - .2 * dy, .7 * dy + .2 * dx], [dx, dy], [.7 * dx + .2 * dy, .7 * dy - .2 * dx], [.3 * dx + .22 * dy, .3 * dy - .22 * dx]].map(p => new Phaser.Math.Vector2(x + p[0], y + p[1])), true); }
    }
    this.view?.place(6, top + 6, this.W - 12, foot - top - 14);
  }

  // ---- levels
  play() {
    this.mode = 'board'; this.won = this.ending = this.digging = false; this.choosing = null;
    this.fresh = !this.save.board; this.board = this.save.board ??= makeLevel(this.save.n); this.shown = this.board.goals.map(g => g.left); this.store();
    this.view?.destroy(); this.view = new BoardView(this, this); this.gardenView.show(false); this.leafy.setVisible(true); this.changed(); this.layout(false);
    if (this.fresh && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const s = this.view.box.scale; this.view.box.setScale(s * .9).setAlpha(0); this.tweens.add({ targets: this.view.box, scale: s, alpha: 1, duration: 260, ease: 'Back.easeOut' }); }
  }
  toGarden() { this.mode = 'garden'; this.won = this.ending = this.digging = false; this.view?.destroy(); this.view = null; this.leafy.setVisible(false); this.gardenView.show(true); this.changed(); }
  // Called with a turn's steps when it starts, and with null when it has finished playing.
  turn(steps: L.Step[] | null) {
    if (steps) { this.digging = false; if (L.isWon(this.board)) { this.ending = true; this.save.n++; this.save.stars++; this.save.board = null; } this.store(); this.changed(); return; }
    this.shown = this.board.goals.map(g => g.left); this.changed(); if (this.ending && !this.won) void this.finale();
  }
  private async finale() {
    const v = this.view!, rounds = L.finale(this.board); await v.wait(.35);
    for (const r of rounds) { if (this.view !== v) return; await v.play(r, false); }
    if (this.view !== v) return; snd.found(); await v.wait(.4); if (this.view !== v) return;
    this.won = true; snd.build(); this.changed();
  }
  goalAt(n: number) { const r = document.querySelector('[data-og-goal="' + n + '"]')?.getBoundingClientRect(); return r ? { x: r.x + 18, y: r.y + r.height / 2 } : null; }
  arrived(goal: number) { this.shown[goal] = Math.max(this.board.goals[goal].left, this.shown[goal] - 1); this.changed(); }
  dug() { this.digging = false; }
  toggleTrowel() { if (this.view?.busy || this.board.trowel < L.TROWEL) return; this.digging = !this.digging; snd.pluck(); this.changed(this.digging ? 'Tap any square to dig it out.' : ''); }
  hint() { this.view?.hint(); }
  mix() { if (this.view && !this.view.busy) this.view.run(L.mix(this.board)); }

  // ---- the garden
  touched(id: SpotId) { this.choose(id); }
  held(id: SpotId) { this.choose(id); }
  choose(id: SpotId) {
    const s = spot(id), done = this.save.looks[id] !== undefined;
    if (!done && this.save.stars < s.cost) { snd.back(); this.changed(`${s.ask}: this needs ${s.cost} star${s.cost > 1 ? 's' : ''}. Each level earns one.`); return; }
    if (!done && id !== 'weeds' && this.save.looks.weeds === undefined) { this.changed('Clear the weeds first.'); return; }
    if (!s.looks.length) { if (!done) { this.save.stars -= s.cost; this.save.looks[id] = 0; this.store(); this.gardenView.finish(id); this.changed('That’s better. What next?'); } return; }
    this.choosing = id; this.trying = done ? this.save.looks[id]! : 0; snd.pluck(); this.gardenView.draw(id, this.trying, true); this.gardenView.refresh(); this.changed();
  }
  try(n: number) { if (!this.choosing) return; this.trying = n; snd.pluck(); this.gardenView.draw(this.choosing, n, true); this.changed(); }
  keep() {
    const id = this.choosing; if (!id) return; const was = this.save.looks[id]; if (was === undefined) this.save.stars -= spot(id).cost;
    this.save.looks[id] = this.trying; this.choosing = null; this.store(); this.gardenView.finish(id); this.changed(was === undefined && this.complete ? 'The garden is whole again. From now on, each star is a flower to plant.' : '');
  }
  cancel() { const id = this.choosing; if (!id) return; this.choosing = null; this.gardenView.draw(id); this.gardenView.refresh(); this.changed(); }
  plant(x: number, y: number) {
    const f: [number, number, number] = [x, y, Math.floor(Math.random() * 6)]; this.save.stars--; this.save.flowers.push(f); if (this.save.flowers.length > MAX_FLOWERS) this.save.flowers.shift();
    this.store(); this.gardenView.addFlower(f, true); this.changed();
  }
  key(k: string) {
    if (this.mode === 'garden') { if (k === 'Escape' && this.choosing) { this.cancel(); return true; } return false; }
    if (this.ending || this.won || !this.view) return false;
    if (k === 'h') { this.hint(); return true; } if (k === 't') { this.toggleTrowel(); return true; }
    return this.view.key(k);
  }
  update(_: number, ms: number) { this.view?.update(Math.min(.034, ms / 1000)); }
}

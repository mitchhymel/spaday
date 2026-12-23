import Phaser from 'phaser';
import { GAMES } from './games/index.ts';
import { HubScene } from './hub/HubScene.ts';
import { settings, setSetting } from './core/store.ts';
import { buzz, sfx, unlockAudio } from './core/feel.ts';
import { density } from './core/view.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = $('stage');
const size = () => ({ w: Math.max(1, Math.round(stage.clientWidth * density())), h: Math.max(1, Math.round(stage.clientHeight * density())) });

const game = new Phaser.Game({
  type: Phaser.WEBGL, parent: stage, transparent: true, banner: false, audio: { noAudio: true },
  scale: { mode: Phaser.Scale.NONE, width: size().w, height: size().h, zoom: 1 / density() },
  input: { activePointers: 3 }, scene: [],
});
if (import.meta.env.DEV) (window as any).game = game;      // for poking at in the console
const panels = new Map<string, { enter(): void }>();
let here = '';
function route() {
  const id = GAMES.find(g => '#' + g.id === location.hash)?.id ?? 'hub';
  if (id === here) return;
  if (here) game.scene.stop(here);
  here = id; document.body.dataset.view = id;
  document.querySelectorAll<HTMLElement>('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== id; });
  GAMES.forEach(g => { const t = document.querySelector('[data-status="' + g.id + '"]'); if (t) t.textContent = g.status(); });
  panels.get(id)?.enter(); game.scene.start(id);
}
game.events.once(Phaser.Core.Events.READY, () => {
  game.scene.add('hub', HubScene); GAMES.forEach(g => { game.scene.add(g.id, g.scene); panels.set(g.id, g.panel(game)); });
  // Canvas text needs its font before the bottles are painted, but never wait long for it.
  Promise.race([document.fonts.load('800 27px Figtree'), new Promise(r => setTimeout(r, 1200))]).catch(() => {}).then(() => {
    route(); addEventListener('hashchange', route);
    new ResizeObserver(() => { const s = size(); if (s.w < 10) return; game.scale.setZoom(1 / density()); game.scale.resize(s.w, s.h);
      Object.assign(game.canvas.style, { width: s.w / density() + 'px', height: s.h / density() + 'px' });      // Phaser skips this at zoom 1
    }).observe(stage);
  });
});

addEventListener('pointerdown', unlockAudio, { capture: true });
const panel = $<HTMLDialogElement>('settings');
document.querySelectorAll('.open-settings').forEach(b => b.addEventListener('click', () => panel.showModal()));
document.querySelectorAll<HTMLDialogElement>('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || (e.target as HTMLElement).closest('.close')) d.close(); }));
for (const key of ['sound', 'buzz', 'symbols'] as const) {
  const box = $<HTMLInputElement>('set-' + key); box.checked = settings[key];
  box.addEventListener('change', () => { setSetting(key, box.checked); if (key === 'sound') sfx.pop(); if (key === 'buzz') buzz(30); game.events.emit('settings'); });
}

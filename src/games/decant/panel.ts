// Decant's buttons, tips and level picker, drawn as HTML over the canvas.
import type Phaser from 'phaser';
import type { DecantScene } from './DecantScene.ts';
import { spec } from './logic.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
function tip(n: number) {
  const s = spec(n);
  if (n === 1) return 'Tap a bottle to pick it up, then tap another to pour.';
  if (n === 2) return 'Oils pour onto the same color, or into an empty bottle.';
  if (s.lock) return 'Finish one bottle to break the wax seal.';
  if (s.mist) return 'Misted layers clear when they reach the top.';
  return '';
}
export function decantPanel(game: Phaser.Game) {
  const scene = () => game.scene.getScene('decant') as DecantScene, levels = $<HTMLDialogElement>('levels');
  let shown = 0;
  const refresh = (note = '') => {
    const s = scene(); if (!s.board) return;
    $('level').textContent = 'Level ' + s.level;
    $<HTMLButtonElement>('undo').disabled = $<HTMLButtonElement>('restart').disabled = !s.canUndo;
    $<HTMLButtonElement>('extra').disabled = s.extraUsed || s.won; $<HTMLButtonElement>('hint').disabled = s.won;
    if (note || shown !== s.level) $('tip').textContent = note || tip(s.level);
    else if (!note && s.canUndo && $('tip').dataset.note) $('tip').textContent = tip(s.level);
    $('tip').dataset.note = note; shown = s.level;
  };
  game.events.on('decant', ({ note }: { note: string }) => {
    refresh(note); const s = scene(), over = s.won && !note;
    const was = $('done').hidden; $('done').hidden = !over; $('tools').hidden = over;
    if (over && was) { $('done-text').textContent = 'Level ' + s.level + ' sorted. Pop a few bubbles, or keep going.'; }
  });
  for (const [id, run] of [['undo', 'undo'], ['hint', 'hint'], ['extra', 'addBottle'], ['restart', 'restart'], ['next', 'next']] as const) $(id).addEventListener('click', () => scene()[run]());
  $('level').addEventListener('click', () => {
    const s = scene(), list = $('level-list'); list.replaceChildren();
    for (let n = 1; n <= s.best; n++) { const b = document.createElement('button'); b.textContent = String(n); if (n === s.level) b.setAttribute('aria-current', 'true'); b.addEventListener('click', () => { levels.close(); if (n !== s.level || s.won) s.open(n); }); list.append(b); }
    levels.showModal(); list.lastElementChild?.scrollIntoView({ block: 'end' });
  });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || !game.scene.isActive('decant')) return;
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button')) return;
    if (scene().key(e.key)) e.preventDefault();
  });
  return { enter() { shown = 0; } };
}

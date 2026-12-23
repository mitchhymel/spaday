// Hunch's buttons, remarks and puzzle picker, drawn as HTML over the canvas.
import './hunch.css';
import markup from './panel.html?raw';
import type Phaser from 'phaser';
import type { HunchScene } from './HunchScene.ts';
import { PUZZLES } from './puzzles.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
// Added while the scripts load, so that main.ts finds the settings button and the dialog like any other.
document.getElementById('settings')!.insertAdjacentHTML('beforebegin', markup);
export function hunchPanel(game: Phaser.Game) {
  const scene = () => game.scene.getScene('hunch') as HunchScene, picker = $<HTMLDialogElement>('hunch-levels');
  game.events.on('hunch', ({ note }: { note: string }) => {
    const s = scene(), last = s.level === PUZZLES.length;
    $('hunch-level').textContent = 'Puzzle ' + s.level;
    $('hunch-tip').textContent = note;
    $('hunch-tools').hidden = s.won; $('hunch-done').hidden = !s.won;
    if (s.won) { $('hunch-aha').textContent = s.lesson; $('hunch-next').textContent = last ? 'Back to 1' : 'Next puzzle'; }
  });
  for (const [id, run] of [['hint', 'hint'], ['restart', 'restart'], ['skip', 'next'], ['next', 'next']] as const) $('hunch-' + id).addEventListener('click', () => scene()[run]());
  $('hunch-level').addEventListener('click', () => {
    const s = scene();
    $('hunch-list').replaceChildren(...PUZZLES.map((_, i) => {
      const n = i + 1, b = document.createElement('button'), done = s.solved.includes(n); b.textContent = String(n); b.classList.toggle('solved', done);
      if (done) b.setAttribute('aria-label', n + ', solved'); if (n === s.level) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => { picker.close(); s.open(n); }); return b;
    }));
    picker.showModal();
  });
  return { enter() { $('hunch-tip').textContent = ''; } };
}

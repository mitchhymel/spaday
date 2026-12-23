// Mosslight's buttons, tips and level picker, drawn as HTML over the canvas.
import type Phaser from 'phaser';
import html from './panel.html?raw';
import css from './panel.css?inline';
import { LEVELS } from './logic.ts';
import type { MosslightScene } from './MosslightScene.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export function mosslightPanel(game: Phaser.Game) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  document.body.insertAdjacentHTML('beforeend', html);
  const scene = () => game.scene.getScene('mosslight') as MosslightScene, levels = $<HTMLDialogElement>('moss-levels');
  game.events.on('mosslight', ({ note }: { note: string }) => {
    const s = scene(), d = LEVELS[s.level - 1], over = s.won && s.placed === d.word.length;
    $('moss-level').textContent = 'Level ' + s.level; $('moss-tip').textContent = over ? '' : note || (s.placed ? $('moss-tip').textContent : d.tip ?? '');
    $('moss-tools').hidden = over; $('moss-done').hidden = !over; $('moss-memory').textContent = over ? d.memory : ''; $('moss-next').textContent = s.level < LEVELS.length ? 'Next' : 'Begin again';
  });
  $('moss-restart').addEventListener('click', () => scene().restart()); $('moss-hint').addEventListener('click', () => scene().hint()); $('moss-next').addEventListener('click', () => scene().next());
  $('moss-settings').addEventListener('click', () => $<HTMLDialogElement>('settings').showModal());
  $('moss-level').addEventListener('click', () => {
    const s = scene(); $('moss-list').replaceChildren(...LEVELS.map((_, i) => {
      const n = i + 1, b = document.createElement('button'), lit = s.solved.includes(n); b.textContent = String(n); b.disabled = n > s.best; b.classList.toggle('lit', lit); b.setAttribute('aria-label', 'Level ' + n + (lit ? ', finished' : '')); if (n === s.level) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => { levels.close(); s.open(n); }); return b;
    })); levels.showModal();
  });
  levels.addEventListener('click', e => { if (e.target === levels || (e.target as HTMLElement).closest('.close')) levels.close(); });
  addEventListener('keydown', e => { if (!document.querySelector('dialog[open]') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && game.scene.isActive('mosslight') && scene().key(e.key)) e.preventDefault(); });
  return { enter() {} };
}

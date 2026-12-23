// Wordspool's buttons, tips and level picker, drawn as HTML over the canvas.
import type Phaser from 'phaser';
import style from './thread.css?inline';
import type { ThreadScene } from './ThreadScene.ts';
import { hint, spec } from './logic.ts';
const icon = (id: string) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const HTML = `<main data-panel="thread" hidden>
  <header class="bar" id="thread-top">
    <a class="round" href="#home" aria-label="Back to all games">${icon('back')}</a>
    <div class="mid"><button id="thread-level" aria-haspopup="dialog">Level 1</button><p id="thread-tip" role="status"></p></div>
    <button class="round" id="thread-settings" aria-label="Settings">${icon('gear')}</button>
  </header>
  <footer id="thread-foot">
    <div id="thread-tools">
      <button id="thread-undo">${icon('undo')}Undo</button><button id="thread-hint">${icon('hint')}Hint</button>
      <button id="thread-extra"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16v8a8 8 0 0 1-16 0zM4 9h16M12 12v6M9 15h6"/></svg>Add pocket</button><button id="thread-restart">${icon('restart')}Restart</button>
    </div>
    <div id="thread-done" hidden><p role="status"></p><button id="thread-next" class="go">Next level</button></div>
  </footer>
</main>
<dialog id="thread-levels" aria-labelledby="thread-lev"><h2 id="thread-lev">Levels</h2><div id="thread-list"></div><button class="go close">Close</button></dialog>`;
const $ = <T extends HTMLElement>(id: string) => document.getElementById('thread-' + id) as T;
function tip(s: ThreadScene) {
  if (s.level === 1) {
    if (s.won) return '';
    if (s.board.pockets.every(t => t === null) && !s.board.done.length) return 'Colored cards are themes. Drag one up into a pocket.';
    const h = hint(s.board); return h?.from === 'd' ? 'Tap the deck in the corner for another card.' : 'Now add the words that belong. Drag them, or tap and tap.';
  }
  if (s.level === 2) return 'Words with the same theme can be stacked together.';
  if (s.level === 3) return 'Finish a theme to free its pocket.';
  return spec(s.level).pockets === 2 ? 'Only two pockets this time.' : '';
}
export function threadPanel(game: Phaser.Game) {
  const sheet = document.createElement('style'); sheet.textContent = style; document.head.append(sheet);
  document.body.insertAdjacentHTML('beforeend', HTML);
  const scene = () => game.scene.getScene('thread') as ThreadScene, levels = $<HTMLDialogElement>('levels');
  game.events.on('thread', ({ note }: { note: string }) => {
    const s = scene();
    $('level').textContent = 'Level ' + s.level; $('tip').textContent = note || tip(s);
    $<HTMLButtonElement>('undo').disabled = $<HTMLButtonElement>('restart').disabled = !s.canUndo; $<HTMLButtonElement>('extra').disabled = s.extra || s.won; $<HTMLButtonElement>('hint').disabled = s.won;
    $('done').hidden = !s.won; $('tools').hidden = s.won;
    if (s.won) $('done').firstElementChild!.textContent = 'Level ' + s.level + ' all wound up. Spin a spool, or keep going.';
  });
  for (const [id, run] of [['undo', 'undo'], ['hint', 'hint'], ['extra', 'addPocket'], ['restart', 'restart'], ['next', 'next']] as const) $(id).addEventListener('click', () => scene()[run]());
  $('settings').addEventListener('click', () => (document.getElementById('settings') as HTMLDialogElement).showModal());
  levels.addEventListener('click', e => { if (e.target === levels || (e.target as HTMLElement).closest('.close')) levels.close(); });
  $('level').addEventListener('click', () => {
    const s = scene(), list = $('list'); list.replaceChildren();
    for (let n = 1; n <= s.best; n++) { const b = document.createElement('button'); b.textContent = String(n); if (n === s.level) b.setAttribute('aria-current', 'true'); b.addEventListener('click', () => { levels.close(); if (n !== s.level || s.won) s.open(n); }); list.append(b); }
    levels.showModal(); list.lastElementChild?.scrollIntoView({ block: 'end' });
  });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || !game.scene.isActive('thread')) return;
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button, a')) return;
    if (scene().key(e.key)) e.preventDefault();
  });
  return { enter() {} };
}

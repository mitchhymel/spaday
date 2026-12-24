// Jangle's buttons, tips and level picker, drawn as HTML over the canvas.
import type Phaser from 'phaser';
import css from './jangle.css?inline';
import type { JangleScene } from './JangleScene.ts';
import { LEVELS } from './levels.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HTML = `
<header class="bar" id="jg-top">
  <a class="round" href="#home" aria-label="Back to all games"><svg><use href="#i-back"/></svg></a>
  <div class="mid"><button id="jg-level" aria-haspopup="dialog">Level 1</button><p id="jg-tip" role="status"></p></div>
  <button class="round" id="jg-gear" aria-label="Settings"><svg><use href="#i-gear"/></svg></button>
</header>
<footer id="jg-foot">
  <div id="jg-tools"><button id="jg-restart"><svg><use href="#i-restart"/></svg>Start over</button><button id="jg-hint"><svg><use href="#i-hint"/></svg>Hint</button></div>
  <div id="jg-done" hidden><p id="jg-text" role="status"></p><button id="jg-next" class="go">Next level</button></div>
</footer>`;
/** What to say as a level opens: each new idea, the first time it turns up. */
function tip(n: number) {
  const has = (f: (kind: number, beads: number) => boolean) => (l: typeof LEVELS[number]) => (l.slice(1) as number[][]).some(o => f(o[5], o.length - 6)), first = (f: (kind: number, beads: number) => boolean) => LEVELS.findIndex(has(f)) + 1;
  if (n === 1) return 'Drag a bangle round until its gap meets the other one, then let go.';
  if (n === first(k => !(k & 1))) return 'One of these has no gap. Turn its neighbors’ gaps to it instead.';
  if (n === first((_, b) => b > 0)) return 'Gold beads can’t pass another bangle, except through its gap.';
  if (n === first(k => !!(k & 2))) return 'A bangle that’s sewn down won’t turn. Work around it.';
  return n === 2 ? 'A bangle leaves once every link on it is open.' : '';
}
export function janglePanel(game: Phaser.Game) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const main = document.createElement('main'); main.dataset.panel = 'jangle'; main.hidden = true; main.innerHTML = HTML; $('stage').after(main);
  const levels = document.createElement('dialog'); levels.id = 'jg-levels'; levels.setAttribute('aria-labelledby', 'jg-lev-title'); levels.innerHTML = '<h2 id="jg-lev-title">Levels</h2><div id="jg-list"></div><button class="go close">Close</button>'; document.body.append(levels);
  const scene = () => game.scene.getScene('jangle') as JangleScene;
  game.events.on('jangle', ({ note }: { note: string }) => {
    const s = scene(); $('jg-level').textContent = 'Level ' + s.level; $('jg-tip').textContent = s.won ? '' : note || tip(s.level);
    $('jg-tools').hidden = s.won; $('jg-done').hidden = !s.won; $<HTMLButtonElement>('jg-restart').disabled = s.fresh;
    if (s.won) { $('jg-text').textContent = s.level < LEVELS.length ? 'All free. Run a finger along them.' : 'That was the last one. Run a finger along them.'; $('jg-next').textContent = s.level < LEVELS.length ? 'Next level' : 'Begin again'; }
  });
  $('jg-restart').addEventListener('click', () => scene().restart()); $('jg-hint').addEventListener('click', () => scene().hint()); $('jg-next').addEventListener('click', () => scene().next());
  $('jg-gear').addEventListener('click', () => $<HTMLDialogElement>('settings').showModal());
  $('jg-level').addEventListener('click', () => {
    const s = scene(); $('jg-list').replaceChildren(...LEVELS.map((_, i) => {
      const n = i + 1, b = document.createElement('button'); b.textContent = String(n); b.disabled = n > s.best; b.setAttribute('aria-label', 'Level ' + n); if (n === s.level) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => { levels.close(); s.open(n); }); return b;
    })); levels.showModal(); $('jg-list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
  });
  levels.addEventListener('click', e => { if (e.target === levels || (e.target as HTMLElement).closest('.close')) levels.close(); });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || !game.scene.isActive('jangle')) return;
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button, a')) return;
    if (scene().key(e.key)) e.preventDefault();
  });
  return { enter() {} };
}

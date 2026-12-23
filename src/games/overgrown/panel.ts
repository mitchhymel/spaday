// Overgrown's buttons, goals and decorating sheet. The markup lives here, so index.html only needs the shelf entry.
import type Phaser from 'phaser';
import css from './overgrown.css?inline';
import type { OvergrownScene } from './OvergrownScene.ts';
import { KIND_NAMES, drawCritter, drawPiece } from './art.ts';
import { SPOTS, drawSpot, spot } from './gardenArt.ts';
import { spec } from './levels.ts';
import { FULL, TROWEL } from './logic.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HTML = `
<header class="bar" id="og-top">
  <button class="round" id="og-back"><svg><use href="#i-back"/></svg></button>
  <div class="mid"><h2 id="og-title"></h2><div id="og-goals"></div><p id="og-tip" role="status"></p></div>
  <button class="round" id="og-gear" aria-label="Settings"><svg><use href="#i-gear"/></svg></button>
</header>
<footer id="og-foot">
  <div id="og-home"><button id="og-todo" aria-haspopup="dialog"><b id="og-stars"></b><span>To do</span></button><button class="go" id="og-play"></button></div>
  <div id="og-tools">
    <div id="og-can"><span class="og-fill"></span><svg viewBox="0 0 24 24"><path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z"/></svg><span>Rainbow</span></div>
    <button id="og-hint"><svg><use href="#i-hint"/></svg>Hint</button>
    <button id="og-trowel"><span class="og-fill"></span><svg viewBox="0 0 24 24"><path d="M14 10 20 4M18 2l4 4M14 10c2 2 1 5-2 8-3 2-6 3-9 3 0-3 1-6 3-9 3-3 6-4 8-2Z"/></svg><span>Trowel</span></button>
    <button id="og-mix"><svg viewBox="0 0 24 24"><path d="M3 7h4c5 0 5 10 10 10h4M3 17h4c2 0 3-1.500 4-3M14 9c1-1.300 1.700-2 3-2h4M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>Mix up</button>
  </div>
  <div id="og-done" class="og-card"><p id="og-done-text" role="status"></p><div><button id="og-more">Next level</button><button class="go" id="og-visit">To the garden</button></div></div>
  <div id="og-sheet" class="og-card"><div id="og-looks"></div><div><button id="og-cancel">Not now</button><button class="go" id="og-keep">Keep it</button></div></div>
</footer>
<dialog id="og-list" aria-labelledby="og-list-title"><h2 id="og-list-title">To do in the garden</h2><div id="og-jobs"></div><button class="go" id="og-close">Close</button></dialog>`;

function icon(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); el.width = el.height = size * d; el.style.width = el.style.height = size + 'px'; el.setAttribute('aria-hidden', 'true');
  const c = el.getContext('2d')!; c.scale(d, d); draw(c); return el;
}
function levelTip(n: number) {
  const s = spec(n);
  return ['', 'Slide a piece to line up three of a kind.', 'Line up four or more to grow a blast. Tap it to set it off.', 'Clear the weeds to find who is hiding.', 'Match beside a crate to break it.', 'Bring the flower pots down to the bottom.'][n] || (n === 7 ? 'Match a tangled piece to cut its vine.' : n < 12 && s.critters && s.collect[0] ? 'Slide two blasts together for a bigger one.' : '');
}
export function overgrownPanel(game: Phaser.Game) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const main = document.createElement('main'); main.dataset.panel = 'overgrown'; main.hidden = true; main.innerHTML = HTML; $('stage').after(main);
  const scene = () => game.scene.getScene('overgrown') as OvergrownScene, list = $<HTMLDialogElement>('og-list');
  let goalsFor = '', looksFor = '', note = '';
  const goals = (s: OvergrownScene) => {
    const key = s.save.n + ':' + s.board.goals.map(g => g.type + g.k).join(); const box = $('og-goals');
    if (key !== goalsFor) {
      goalsFor = key; box.replaceChildren(...s.board.goals.map((g, i) => {
        const el = document.createElement('span'); el.dataset.ogGoal = String(i);
        el.append(icon(34, c => { c.translate(17, 17); if (g.type === 'critter') { c.scale(.3, .3); drawCritter(c, 2, 2); } else { c.scale(.5, .5); drawPiece(c, g.type === 'pot' ? -2 : g.k, 0); } }), document.createElement('b')); return el;
      }));
    }
    s.board.goals.forEach((g, i) => { const el = box.children[i] as HTMLElement, b = el.lastElementChild!, v = String(s.shown[i] || '✓'); if (b.textContent !== v) { b.textContent = v; el.animate?.([{ transform: 'scale(1.18)' }, { transform: 'none' }], 140); } el.setAttribute('aria-label', (g.type === 'kind' ? KIND_NAMES[g.k] : g.type === 'pot' ? 'flower pots' : 'hidden friends') + ': ' + s.shown[i] + ' left'); });
  };
  const looks = (s: OvergrownScene) => {
    const id = s.choosing!, p = spot(id), key = id; if (key !== looksFor) {
      looksFor = key; const [l, t, r, b] = id === 'fence' ? [-60, -60, 60, 20] : id === 'path' ? [-95, -200, 75, 0] : p.box, k = Math.min(84 / (r - l), 70 / (b - t));
      $('og-looks').replaceChildren(...p.looks.map((name, n) => { const el = document.createElement('button'); el.append(icon(88, c => { c.beginPath(); c.roundRect(0, 0, 88, 88, 14); c.clip(); c.fillStyle = '#a9dc8b'; c.fillRect(0, 0, 88, 88); c.translate(44 - (l + r) / 2 * k, 46 - (t + b) / 2 * k); c.scale(k, k); drawSpot(c, id, n); }), name); el.addEventListener('click', () => scene().try(n)); return el; }));
    }
    [...$('og-looks').children].forEach((el, n) => el.setAttribute('aria-pressed', String(n === s.trying)));
  };
  const refresh = () => {
    const s = scene(); if (!s.save) return; const garden = s.mode === 'garden', left = SPOTS.filter(p => s.save.looks[p.id] === undefined);
    main.dataset.mode = s.mode; $('og-back').setAttribute('aria-label', garden ? 'Back to all games' : 'Back to the garden');
    $('og-title').textContent = garden ? s.choosing ? spot(s.choosing).name : 'Overgrown' : 'Level ' + (s.save.n - (s.ending ? 1 : 0));
    const first = !garden ? s.ending || s.board.moves > 3 ? '' : levelTip(s.save.n)
      : s.choosing ? 'Pick the one you like. You can change it later.'
      : left.length ? s.save.stars ? 'Tap a star in the garden to spend yours.' : 'Play a level to earn a star for the garden.'
      : s.save.stars ? 'Tap the grass to plant a flower.' : 'Hold anything to change its look.';
    $('og-tip').textContent = note || first; $('og-goals').hidden = garden;
    $('og-home').hidden = !garden || !!s.choosing; $('og-sheet').hidden = !garden || !s.choosing; $('og-tools').hidden = garden || s.won; $('og-done').hidden = garden || !s.won;
    if (garden) { goalsFor = ''; $('og-stars').textContent = '★ ' + s.save.stars; $('og-play').textContent = 'Play level ' + s.save.n; $('og-todo').hidden = !left.length && !s.save.stars; $('og-todo').lastElementChild!.textContent = left.length ? 'To do' : 'To plant'; if (s.choosing) looks(s); else looksFor = ''; return; }
    goals(s); const b = s.board; $('og-can').style.setProperty('--v', String(Math.min(1, b.charge / FULL))); $('og-can').setAttribute('aria-label', 'Rainbow, ' + Math.round(Math.min(1, b.charge / FULL) * 100) + '% full');
    $('og-trowel').style.setProperty('--v', String(b.trowel / TROWEL)); $<HTMLButtonElement>('og-trowel').disabled = b.trowel < TROWEL || s.ending; $('og-trowel').setAttribute('aria-pressed', String(s.digging));
    $<HTMLButtonElement>('og-hint').disabled = $<HTMLButtonElement>('og-mix').disabled = s.ending;
    if (s.won) $('og-done-text').textContent = 'Level ' + (s.save.n - 1) + ' cleared. You have ' + s.save.stars + (s.save.stars === 1 ? ' star' : ' stars') + ' for the garden.';
  };
  let timer = 0;
  game.events.on('overgrown', (e: { note: string }) => { if (e.note || scene().mode === 'board' || scene().choosing) note = e.note; if (e.note) { clearTimeout(timer); timer = window.setTimeout(() => { note = ''; refresh(); }, 5000); } refresh(); });
  const jobs = () => $('og-jobs').replaceChildren(...SPOTS.map(p => {
    const s = scene(), done = s.save.looks[p.id] !== undefined, el = document.createElement('button'); el.disabled = done && !p.looks.length;
    const a = document.createElement('span'), b = document.createElement('b'); a.textContent = done ? p.name : p.ask; b.textContent = done ? p.looks.length ? 'Change' : 'Done' : '★ ' + p.cost; el.className = done ? 'done' : ''; el.append(a, b);
    el.addEventListener('click', () => { list.close(); note = ''; s.choose(p.id); }); return el;
  }));
  const on = (id: string, f: () => void) => $(id).addEventListener('click', f);
  on('og-back', () => { if (scene().mode === 'board') { note = ''; scene().toGarden(); } else if (scene().choosing) scene().cancel(); else location.hash = '#home'; });
  on('og-gear', () => $<HTMLDialogElement>('settings').showModal()); on('og-todo', () => { jobs(); list.showModal(); }); on('og-close', () => list.close());
  on('og-play', () => { note = ''; scene().play(); }); on('og-more', () => scene().play()); on('og-visit', () => scene().toGarden());
  on('og-hint', () => scene().hint()); on('og-trowel', () => scene().toggleTrowel()); on('og-mix', () => scene().mix()); on('og-keep', () => { note = ''; scene().keep(); }); on('og-cancel', () => scene().cancel());
  list.addEventListener('click', e => { if (e.target === list) list.close(); });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || !game.scene.isActive('overgrown')) return;
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button')) return;
    if (scene().key(e.key)) e.preventDefault();
  });
  return { enter() { note = goalsFor = looksFor = ''; } };
}

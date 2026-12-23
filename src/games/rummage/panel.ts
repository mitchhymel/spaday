// Rummage's list of things to find, its tips and its choice of places. It brings its own markup and styles.
import type Phaser from 'phaser';
import { calm } from '../../core/store.ts';
import { ITEMS, ITEM_BOX, drawItem, type Kind } from './items.ts';
import { wantedKinds } from './logic.ts';
import { picture } from './pen.ts';
import { PLACES } from './places.ts';
import { postcard, saved, visitTo, type RummageScene } from './RummageScene.ts';
import { drop } from './sounds.ts';
import css from './rummage.css?inline';
interface News { note: string; got?: { kind: Kind; x: number; y: number; size: number; rot: number } }
const icon = (id: string) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const HTML = `<main data-panel="rummage" hidden>
  <header class="bar" id="rm-top"><a class="round" href="#home" aria-label="Back to all games">${icon('back')}</a>
    <div class="mid"><button id="rm-place" aria-haspopup="dialog"></button><p id="rm-tip" role="status"></p></div>
    <button class="round" id="rm-gear" aria-label="Settings">${icon('gear')}</button></header>
  <footer id="rm-foot"><button id="rm-hint">${icon('hint')}Hint</button><div id="rm-tray" role="group" aria-label="Things to find"></div>
    <div id="rm-done" hidden><p role="status">Everything’s found. Poke around, or move on.</p><button class="go" id="rm-next">Next place</button></div></footer>
</main>
<dialog id="rm-places" aria-labelledby="rm-places-title"><h2 id="rm-places-title">Places</h2><ul></ul><button class="go close">Close</button></dialog>`;

export function rummagePanel(game: Phaser.Game) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style); document.body.insertAdjacentHTML('beforeend', HTML);
  const $ = <T extends HTMLElement>(id: string) => document.getElementById('rm-' + id) as T, scene = () => game.scene.getScene('rummage') as RummageScene;
  const tray = $('tray'), places = $<HTMLDialogElement>('places'), cards = new Map<string, HTMLCanvasElement>();
  let shown = '', flying = 0;
  const pictureOf = (k: Kind) => picture(ITEM_BOX, 3, drawItem(k));
  const slot = (k: Kind) => tray.querySelector<HTMLElement>(`[data-kind=${k}]`);
  function fill() {
    const s = scene(), list = wantedKinds(s.finds), id = s.place.id + s.visit;
    if (shown !== id) {
      shown = id; tray.style.setProperty('--cols', String(list.size > 6 ? Math.ceil(list.size / 2) : list.size)); tray.replaceChildren(...[...list.keys()].map(k => { const b = document.createElement('button'); b.dataset.kind = k; b.append(pictureOf(k)); b.addEventListener('click', () => { if (!b.classList.contains('got')) scene().choose(k); }); return b; }));
    }
    for (const [k, { all, found }] of list) {
      const b = slot(k)!, left = all - found, got = !left;
      b.setAttribute('aria-pressed', String(s.picked === k)); b.setAttribute('aria-label', got ? `${ITEMS[k].name}, found` : left > 1 ? `${left} ${ITEMS[k].many} to find` : `${ITEMS[k].name}, to find`);
      if (got && !b.classList.contains('got')) b.insertAdjacentHTML('beforeend', '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>');
      b.classList.toggle('got', got); b.querySelector('.n')?.remove(); if (left > 1) b.insertAdjacentHTML('beforeend', `<b class="n">${left}</b>`);
    }
  }
  function tip() {
    const s = scene(), e = s.picked && wantedKinds(s.finds).get(s.picked), left = e ? e.all - e.found : 0;
    if (s.picked) return left > 1 ? `Looking for ${left} ${ITEMS[s.picked].many}.` : `Looking for the ${ITEMS[s.picked].name}.`;
    if (s.won || s.finds.some(h => h.found)) return '';
    return s.visit === 1 && s.place === PLACES[0] ? 'Drag to look around, pinch to zoom, and tap what’s on the list. Doors and lids open.' : '';
  }
  // What was found hops off the scene and into its place on the list.
  function fly(g: NonNullable<News['got']>) {
    const to = slot(g.kind)?.getBoundingClientRect(); if (!to || calm.matches) { drop(); fill(); return; }
    const el = document.createElement('div'); el.className = 'rm-fly'; el.style.width = el.style.height = g.size + 'px'; el.append(pictureOf(g.kind)); document.body.append(el); flying++;
    const at = (x: number, y: number, k: number, r: number) => `translate(${x - g.size / 2}px, ${y - g.size / 2}px) scale(${k}) rotate(${r}rad)`, big = Math.max(1.5, 84 / g.size), tx = to.left + to.width / 2, ty = to.top + to.height / 2;
    el.animate([
      { transform: at(g.x, g.y, 1, g.rot), easing: 'cubic-bezier(.2,.9,.3,1.3)' },
      { transform: at(g.x, g.y - 26, big, 0), offset: .42, easing: 'cubic-bezier(.5,0,.8,.5)' },
      { transform: at(tx, ty, to.width * .84 / g.size, 0) },
    ], { duration: 760, fill: 'forwards' }).finished.then(() => {
      el.remove(); flying--; drop(); if (!scene().sys.isActive()) return; fill();
      slot(g.kind)?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    }, () => { el.remove(); flying--; });
  }
  game.events.on('rummage', ({ note, got }: News) => {
    const s = scene(); $('place').textContent = s.place.name; $('tip').textContent = note || tip();
    const over = s.won && !flying && !got; $('done').hidden = !over; tray.hidden = over; $('hint').hidden = s.won;
    if (got) fly(got); else fill();
  });
  $('hint').addEventListener('click', () => scene().hint()); $('next').addEventListener('click', () => scene().next());
  $('gear').addEventListener('click', () => (document.getElementById('settings') as HTMLDialogElement).showModal());
  $('place').addEventListener('click', () => {
    const s = scene(), all = saved();
    places.querySelector('ul')!.replaceChildren(...PLACES.map(p => {
      const li = document.createElement('li'), b = document.createElement('button'), here = visitTo(all, p.id), text = document.createElement('span'), left = here.finds?.filter(h => h.wanted && !h.found).length;
      if (!cards.has(p.id)) cards.set(p.id, postcard(p, 760));
      text.innerHTML = `<b>${p.name}</b><small>${left ? left + ' left to find' : here.visit > 1 ? 'Hidden afresh' : 'New'}</small>`;
      if (p === s.place) b.setAttribute('aria-current', 'true');
      b.append(cards.get(p.id)!, text); b.addEventListener('click', () => { places.close(); if (p !== s.place || s.won) scene().go(p.id); }); li.append(b); return li;
    }));
    places.showModal();
  });
  places.addEventListener('click', e => { if (e.target === places || (e.target as HTMLElement).closest('.close')) places.close(); });
  addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || !game.scene.isActive('rummage')) return; if (scene().key(e.key)) e.preventDefault(); });
  return { enter() { shown = ''; } };
}

// Clutch's counters, tips, pack and map, drawn as HTML over the canvas.
import type Phaser from 'phaser';
import css from './clutch.css?inline';
import type { ClutchScene, Note } from './ClutchScene.ts';
import { drawAmber, drawDino, drawMeat, RIGS } from './art.ts';
import { DINOS, KINDS, ZONES, packRoom, short, stageOf, type Kind } from './data.ts';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HTML = `
<header class="bar" id="cl-top">
  <a class="round" href="#home" aria-label="Back to all games"><svg><use href="#i-back"/></svg></a>
  <div class="mid"><div id="cl-card"><h2 id="cl-name"></h2><div id="cl-counts"><span id="cl-meat"></span><span id="cl-amber"></span></div></div></div>
  <button class="round" id="cl-gear" aria-label="Settings"><svg><use href="#i-gear"/></svg></button>
</header>
<p id="cl-tip" role="status"></p>
<footer id="cl-foot">
  <div id="cl-toast" role="status" hidden></div>
  <div id="cl-tools"><button id="cl-pack" aria-haspopup="dialog"></button><button id="cl-map" aria-haspopup="dialog"><svg viewBox="0 0 24 24"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg><span>Travel</span></button></div>
</footer>`;
const STAGE = ['Hatchling', 'Grown', 'Giant'];

function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { const el = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); el.width = w * d; el.height = h * d; el.style.width = w + 'px'; el.style.height = h + 'px'; el.setAttribute('aria-hidden', 'true'); const c = el.getContext('2d')!; c.scale(d, d); draw(c); return el; }
const portrait = (k: Kind, w: number, h: number, coat = DINOS[k].coat, stage = 2) => picture(w, h, c => { const [l, t, r, b] = RIGS[k].box, s = Math.min((w - 6) / (r - l), (h - 6) / (b - t)) * [.68, .84, 1][stage]; c.translate(w / 2 - (l + r) / 2 * s, h - 4 - b * s); c.scale(s, s); drawDino(c, k, coat); });

export function clutchPanel(game: Phaser.Game) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const main = document.createElement('main'); main.dataset.panel = 'clutch'; main.hidden = true; main.innerHTML = HTML; $('stage').after(main);
  const dialog = (id: string, title: string) => { const el = document.createElement('dialog'); el.id = id; el.className = 'cl-dialog'; el.setAttribute('aria-labelledby', id + '-t'); el.innerHTML = `<h2 id="${id}-t">${title}</h2><div class="cl-body"></div><button class="go close">Close</button>`; el.addEventListener('click', e => { if (e.target === el || (e.target as HTMLElement).closest('.close')) el.close(); }); document.body.append(el); return el; };
  const pack = dialog('cl-packs', 'Your pack'), map = dialog('cl-lands', 'Travel'), end = dialog('cl-end', 'Every land is yours'), scene = () => game.scene.getScene('clutch') as ClutchScene;
  const count = (id: string, name: string, draw: (c: CanvasRenderingContext2D) => void) => { const b = document.createElement('b'); $(id).append(picture(24, 24, c => { c.translate(12, 12); c.scale(.62, .62); draw(c); }), b); $(id).setAttribute('role', 'img'); return (v: string, more = '') => { if (b.textContent !== v) { b.textContent = v; $(id).setAttribute('aria-label', `${name}: ${v}${more}`); } }; };
  const meat = count('cl-meat', 'Meat', drawMeat), amber = count('cl-amber', 'Amber', drawAmber); let note = '', noteTimer = 0, toastTimer = 0;

  const tip = () => {
    const w = scene().world, s = w.s, levels = s.lv.bite + s.lv.hide + s.lv.back + s.lv.legs, boss = w.mobs.find(m => m.boss && m.z === w.zone && !(m.gone > 0));
    if (w.home && s.nest.length) return Object.keys(s.dinos).length < 3 ? 'Tap the egg until it hatches.' : '';
    if (!levels) { if (w.home) return s.meat ? 'Stand on a stone to spend your meat.' : 'Drag anywhere to run. Fern Hollow is up ahead.'; return s.stack.length >= 6 ? 'That’s a good stack. Carry it back down to the nest.' : 'Run up close to bite. You do it by yourself.'; }
    if (!w.home && s.stack.length >= w.room) return levels < 4 ? 'Your back is full. Follow the arrow home.' : '';
    if (levels < 6 && !w.home && w.zone === 0 && !s.beat[0]) return s.dinos.raptor || s.dinos.para || s.eggs.length ? 'Run through the puffballs. Go on.' : 'Eggs are hidden at the edges of every land.';
    if (boss && w.zone === 0 && !s.season && s.lv.bite >= 3) return `${ZONES[0].boss.name} is asleep by the gate. Step out of the red ring when it fills.`;
    if (w.home && s.amber >= w.cost('egg') && !s.laid) return 'Amber buys a new egg.'; return '';
  };
  const packButton = () => { const s = scene().world.s, key = s.pack.join() + packRoom(s.open); const b = $('cl-pack'); if (b.dataset.k === key) return; b.dataset.k = key; const face = document.createElement('span'); face.className = 'cl-faces'; s.pack.slice(0, 3).forEach(k => face.append(portrait(k, 38, 32))); const t = document.createElement('span'); t.textContent = `Pack ${s.pack.length}/${packRoom(s.open)}`; b.replaceChildren(face, t); };
  const fillPack = () => {
    const s = scene().world.s, room = packRoom(s.open), body = pack.querySelector('.cl-body')!, at = body.scrollTop; const p = document.createElement('p'); p.textContent = `${s.pack.length} of ${room} are coming with you. The rest forage at home. A second egg of the same kind makes a dinosaur grow.`;
    body.replaceChildren(p, ...KINDS.map(k => {
      const n = s.dinos[k] ?? 0, b = document.createElement('button'), text = document.createElement('span'), on = s.pack.includes(k); b.className = 'cl-dino'; b.disabled = !n || !on && s.pack.length >= room; if (n) b.setAttribute('aria-pressed', String(on));
      text.innerHTML = n ? `<strong>${DINOS[k].name}</strong><span>${DINOS[k].does}</span><em>${STAGE[stageOf(n)]}${stageOf(n) < 2 ? `, ${(stageOf(n) ? 4 : 2) - n} more to grow` : ''}</em>` : '<strong>Not hatched yet</strong><span>Keep looking for eggs</span>';
      b.append(portrait(k, 78, 62, n ? DINOS[k].coat : ['#d8c4a4', '#d8c4a4', '#d8c4a4', '#d8c4a4'], n ? stageOf(n) : 2), text); b.addEventListener('click', () => { scene().toggle(k); fillPack(); }); return b;
    })); body.scrollTop = at;
  };
  const seasonButton = () => { const b = document.createElement('button'); b.className = 'cl-place cl-next'; b.textContent = `Begin season ${scene().world.s.season + 2}`; b.addEventListener('click', () => { map.close(); end.close(); scene().season(); }); return b; };
  const fillMap = () => {
    const w = scene().world, s = w.s, body = map.querySelector('.cl-body')!; const row = (z: number) => {
      const b = document.createElement('button'), a = document.createElement('strong'), c = document.createElement('span'); b.className = 'cl-place'; const eggs = z < 0 ? 0 : w.eggs.filter(e => e.z === z).length; a.textContent = z < 0 ? 'The nest' : ZONES[z].name; b.disabled = z >= s.open;
      c.textContent = z < 0 ? 'Home' : b.disabled ? `Past ${ZONES[z - 1].boss.name}` : [s.beat[z] ? '' : ZONES[z].boss.name + ' is still here', eggs ? `${eggs} hidden egg${eggs > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'All found'; b.append(a, c); b.addEventListener('click', () => { map.close(); scene().travel(z); }); return b; };
    body.replaceChildren(row(-1), ...ZONES.map((_, z) => row(z)), ...(w.done ? [seasonButton()] : []));
  };

  game.events.on('clutch', (n: Note) => {
    const w = scene().world, s = w.s; if (!w) return; $('cl-name').textContent = w.home ? 'The nest' : ZONES[w.zone].name; meat(w.home ? short(s.meat) : `${s.stack.length}/${w.room}`, w.home ? ' in the larder' : ' on your back'); amber(short(s.amber)); $('cl-meat').classList.toggle('full', !w.home && s.stack.length >= w.room); packButton();
    if (n.note !== undefined) { note = n.note; clearTimeout(noteTimer); noteTimer = window.setTimeout(() => { note = ''; $('cl-tip').textContent = tip(); }, 4200); }
    const say = note || tip(); if ($('cl-tip').textContent !== say) $('cl-tip').textContent = say;
    if (n.hatched) {
      const { k, stage, first, grew, packed } = n.hatched, t = document.createElement('span'); t.innerHTML = `<strong>${first ? DINOS[k].name : grew ? `Your ${DINOS[k].name} grew` : `Your ${DINOS[k].name} is stronger`}</strong><span>${first ? DINOS[k].does + (packed ? '' : '. Waiting at the nest') : STAGE[stage]}</span>`; $('cl-toast').replaceChildren(portrait(k, 92, 74, undefined, stage), t); $('cl-toast').hidden = false; clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { $('cl-toast').hidden = true; }, 3600);
    }
    if (n.done && !end.open) { const p = document.createElement('p'); p.textContent = `${ZONES[5].boss.name} has given up the hill. Next season everyone wakes up bigger, new eggs are hidden, and your pack stays with you.`; end.querySelector('.cl-body')!.replaceChildren(p, seasonButton()); end.querySelector('.close')!.textContent = 'Stay a while'; end.showModal(); }
  });
  $('cl-pack').addEventListener('click', () => { fillPack(); pack.showModal(); }); $('cl-map').addEventListener('click', () => { fillMap(); map.showModal(); }); $('cl-gear').addEventListener('click', () => $<HTMLDialogElement>('settings').showModal());
  const KEYS: Record<string, string> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || !game.scene.isActive('clutch')) return; const k = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
    if (k) { scene().keys.add(k); e.preventDefault(); return; } if ((e.key === 'Enter' || e.key === ' ') && !(e.target as HTMLElement).closest('button, a') && scene().crackNext()) e.preventDefault();
  });
  addEventListener('keyup', e => { const k = KEYS[e.key] ?? KEYS[e.key.toLowerCase()]; if (k) (game.scene.getScene('clutch') as ClutchScene | null)?.keys.delete(k); }); addEventListener('blur', () => (game.scene.getScene('clutch') as ClutchScene | null)?.keys.clear());
  return { enter() { note = ''; $('cl-toast').hidden = true; } };
}

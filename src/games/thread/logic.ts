// Rules, level maker and solver. No drawing or browser code, so it can be tested on its own.
//
// Cards are numbers into board.cards. A card with an empty word is the theme card that opens a pocket for its theme.
// Piles are named by strings: 'c0'.. are columns, 's0'.. are pockets, 'w' is the drawn pile and 'd' is the deck.
import { THEMES, clash } from './words.ts';
export interface Card { t: number; word: string }                         // t is an index into board.themes
export interface Column { down: number[]; up: number[] }                  // face up cards always share one theme
export interface Board {
  themes: { title: string; size: number }[];                              // size counts words, not the theme card
  cards: Card[]; cols: Column[]; deck: number[]; waste: number[];
  pockets: (number | null)[];                                             // which theme each pocket holds
  put: number[][];                                                        // put[t] is the words already in theme t's pocket
  done: number[];                                                         // finished themes, in order
}
export const isTheme = (b: Board, c: number) => b.cards[c].word === '';
export const isWon = (b: Board) => b.done.length === b.themes.length;
export const copy = (b: Board): Board => ({ themes: b.themes, cards: b.cards, cols: b.cols.map(c => ({ down: c.down.slice(), up: c.up.slice() })), deck: b.deck.slice(), waste: b.waste.slice(), pockets: b.pockets.slice(), put: b.put.map(p => p.slice()), done: b.done.slice() });

// The cards that would leave a pile together.
export function held(b: Board, from: string): number[] {
  if (from === 'w') return b.waste.slice(-1);
  return from[0] === 'c' ? b.cols[+from.slice(1)]?.up ?? [] : [];
}
export function canPlace(b: Board, cards: number[], to: string) {
  if (!cards.length) return false;
  const t = b.cards[cards[0]].t, i = +to.slice(1);
  if (to[0] === 'c') { const c = b.cols[i]; return !!c && (c.up.length ? b.cards[c.up[0]].t === t : !c.down.length); }
  if (to[0] !== 's' || i >= b.pockets.length) return false;
  return b.pockets[i] === null ? cards.some(c => isTheme(b, c)) : b.pockets[i] === t;
}
function place(b: Board, cards: number[], to: string) {
  const i = +to.slice(1), t = b.cards[cards[0]].t;
  if (to[0] === 'c') { const up = b.cols[i].up; up.push(...cards); up.sort((x, y) => +isTheme(b, x) - +isTheme(b, y)); return; }    // the theme card rides in front
  b.pockets[i] = t; b.put[t].push(...cards.filter(c => !isTheme(b, c)));
  if (b.put[t].length === b.themes[t].size) { b.pockets[i] = null; b.done.push(t); }
}
export function move(b: Board, from: string, to: string) {
  const cards = held(b, from).slice();
  if (from === to || !canPlace(b, cards, to)) return false;
  if (from === 'w') b.waste.pop(); else lift(b.cols[+from.slice(1)]);
  place(b, cards, to); return true;
}
function lift(c: Column) { c.up = c.down.length ? [c.down.pop()!] : []; }
// Turn over the next card, or turn the drawn pile back into the deck once it runs out.
export function draw(b: Board) {
  if (b.deck.length) { b.waste.push(b.deck.pop()!); return true; }
  if (b.waste.length < 2) return false;
  b.deck = b.waste.reverse(); b.waste = []; return true;
}

// ---- solver. The deck can be gone through as often as you like, so every card in it counts as in reach.
export interface Step { from: string; card?: number; to: string }         // from 'k' means `card`, wherever it lies in the deck
function apply(b: Board, s: Step) {
  if (s.from !== 'k') { move(b, s.from, s.to); return; }
  for (const pile of [b.deck, b.waste]) { const i = pile.indexOf(s.card!); if (i >= 0) pile.splice(i, 1); }
  place(b, [s.card!], s.to);
}
// Putting words into their own open pocket never does harm, so it is always done first.
function free(b: Board): Step | null {
  for (let p = 0; p < b.pockets.length; p++) {
    const t = b.pockets[p]; if (t === null) continue;
    for (let i = 0; i < b.cols.length; i++) if (b.cols[i].up.length && b.cards[b.cols[i].up[0]].t === t) return { from: 'c' + i, to: 's' + p };
    const top = b.waste[b.waste.length - 1]; if (top !== undefined && b.cards[top].t === t) return { from: 'k', card: top, to: 's' + p };
    for (const c of [...b.waste, ...b.deck]) if (b.cards[c].t === t) return { from: 'k', card: c, to: 's' + p };
  }
  return null;
}
function choices(b: Board): Step[] {
  const out: Step[] = [], gap = b.pockets.indexOf(null), empty = b.cols.findIndex(c => !c.up.length);
  if (gap >= 0) {
    b.cols.forEach((c, i) => { if (c.up.some(x => isTheme(b, x))) out.push({ from: 'c' + i, to: 's' + gap }); });
    for (const c of [...b.waste, ...b.deck]) if (isTheme(b, c)) out.push({ from: 'k', card: c, to: 's' + gap });
  }
  b.cols.forEach((c, i) => b.cols.forEach((d, j) => { if (i !== j && c.up.length && d.up.length && b.cards[c.up[0]].t === b.cards[d.up[0]].t) out.push({ from: 'c' + i, to: 'c' + j }); }));
  if (empty >= 0) b.cols.forEach((c, i) => { if (c.down.length) out.push({ from: 'c' + i, to: 'c' + empty }); });
  return out;
}
const key = (b: Board) => b.cols.map(c => c.down.length + ':' + c.up.slice().sort((x, y) => x - y).join('.') + ':' + (c.down[0] ?? '')).sort().join('|') + '/' + b.pockets.slice().sort().join() + '/' + b.done.length;
export function solve(start: Board, limit = 6000): { path?: Step[]; dead?: boolean } {
  const seen = new Set<string>(); let gaveUp = false;
  const visit = (from: Board, path: Step[]): Step[] | null => {
    const b = copy(from); path = path.slice();
    for (let s = free(b); s; s = free(b)) { apply(b, s); path.push(s); }
    if (isWon(b)) return path;
    const k = key(b); if (seen.has(k)) return null;
    if (seen.size >= limit) { gaveUp = true; return null; }
    seen.add(k);
    for (const s of choices(b)) { const n = copy(b); apply(n, s); const r = visit(n, [...path, s]); if (r) return r; if (gaveUp) return null; }
    return null;
  };
  const path = visit(start, []);
  return path ? { path } : { dead: !gaveUp };
}
// The next thing to do, as piles on screen. Anything already in view is suggested before digging through the deck.
export function hint(b: Board): { from: string; to?: string } | null {
  const path = solve(b).path; if (!path?.length) return null;
  const top = b.waste[b.waste.length - 1], seen = (s: Step) => s.from !== 'k' || s.card === top, pile = (s: Step) => s.from === 'k' ? 'w' : s.from;
  if (seen(path[0])) return { from: pile(path[0]), to: path[0].to };
  for (const s of path) {
    if (!seen(s) || !canPlace(b, held(b, pile(s)), s.to)) continue;
    const n = copy(b); if (move(n, pile(s), s.to) && solve(n).path) return { from: pile(s), to: s.to };
  }
  return { from: 'd' };
}
// True when nothing in reach goes anywhere useful.
export function stuck(b: Board) { return !isWon(b) && !free(b) && !choices(b).length; }

// ---- levels
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffler = (r: () => number) => <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const STEPS = [[1, 2], [2, 3], [3, 4], [6, 5], [12, 6], [24, 7], [40, 8]];
export function spec(n: number) {
  let themes = 2; for (const [from, k] of STEPS) if (n >= from) themes = k;
  if (n > 10 && n % 5 === 1) themes -= 2;                                  // every fifth level is a breather
  const tight = n >= 9 && n % 4 === 1;                                    // one pocket fewer
  return { themes, pockets: n < 3 ? themes : tight ? 2 : 3, most: n === 1 ? 3 : n < 4 ? 4 : n < 12 ? 5 : 6, lateral: n < 4 ? 0 : n < 12 ? 1 : n < 24 ? 2 : 3, tier: n < 3 ? 1 : 2 };
}
// Themes are dealt from one long queue, so a theme stays away for as long as possible after it has been used.
let queue: number[] = []; let dealt: number[][] = [];
function themesFor(n: number) {
  if (!dealt.length) queue = shuffler(rng(4242))([...THEMES.keys()]);
  while (dealt.length < n) {
    const sp = spec(dealt.length + 1), got: number[] = []; let lateral = 0;
    for (const i of queue) {
      if (got.length === sp.themes) break;
      const t = THEMES[i];
      if (t.tier === 3 ? lateral >= sp.lateral : t.tier > sp.tier) continue;
      if (got.some(g => clash(THEMES[g], t))) continue;
      got.push(i); if (t.tier === 3) lateral++;
    }
    queue = [...queue.filter(i => !got.includes(i)), ...got]; dealt.push(got);
  }
  return dealt[n - 1];
}
// The same number always gives the same board, and a board is only used once the solver has finished it.
export function makeLevel(n: number): Board {
  const sp = spec(n), picks = themesFor(n);
  for (let attempt = 0; ; attempt++) {
    const r = rng(n * 7919 + attempt * 104729 + 29), shuffle = shuffler(r);
    const themes: Board['themes'] = [], cards: Card[] = [];
    picks.forEach((p, t) => {
      const size = Math.min(THEMES[p].words.length, 3 + Math.floor(r() * (sp.most - 2)));
      themes.push({ title: THEMES[p].title, size }); cards.push({ t, word: '' });
      shuffle(THEMES[p].words.slice()).slice(0, size).forEach(word => cards.push({ t, word }));
    });
    const ids = shuffle([...cards.keys()]), onTable = Math.round(ids.length * (n < 3 ? .7 : .62)), cols: Column[] = Array.from({ length: 4 }, () => ({ down: [], up: [] }));
    for (let i = 0; i < onTable; i++) cols[3 - i % 4].down.push(ids[i]);
    cols.forEach(lift);
    const b: Board = { themes, cards, cols, deck: ids.slice(onTable), waste: [], pockets: Array(sp.pockets).fill(null), put: themes.map(() => []), done: [] };
    if (solve(b, 1500).path) return b;
  }
}

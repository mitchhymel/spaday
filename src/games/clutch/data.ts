// Clutch's lands, dinosaurs and numbers. No drawing code.
export type Kind = 'raptor' | 'para' | 'trike' | 'ptero' | 'ankylo' | 'brachio' | 'stego' | 'dimetro' | 'rex';
export type Skill = 'bite' | 'hide' | 'back' | 'legs';
export type Temper = 'shy' | 'calm' | 'snappy';
export interface Wild { k: Kind; size: number; hp: number; hit: number; temper: Temper; n: number; coat: string[] }
export interface Zone { name: string; boss: { k: Kind; name: string; size: number; coat: string[] }; eggs: [Kind, Kind]; wild: Wild[] }

/** What each dinosaur is called, how hard it bites next to you, and what else it does for the pack. */
export const DINOS: Record<Kind, { name: string; share: number; every: number; does: string; coat: string[] }> = {
  raptor: { name: 'Velociraptor', share: .5, every: .4, does: 'Bites twice as often', coat: ['#f2b32c', '#c9621b', '#fff0c2', '#2b8f8a'] },
  para: { name: 'Parasaurolophus', share: .7, every: .9, does: 'Sings your hearts back', coat: ['#58b9d6', '#2a6fa8', '#e3f5e6', '#f2707f'] },
  trike: { name: 'Triceratops', share: 1.1, every: 1, does: 'Knocks others back', coat: ['#e8705c', '#a83a47', '#ffdcc2', '#ffd45e'] },
  ptero: { name: 'Pteranodon', share: .6, every: .8, does: 'Fetches from farther away', coat: ['#b78be0', '#6c48ab', '#f4e3ff', '#ff9c4a'] },
  ankylo: { name: 'Ankylosaurus', share: .8, every: 1, does: 'Softens every bump', coat: ['#8a9f5a', '#4f6234', '#eee6b8', '#e8b24a'] },
  brachio: { name: 'Brachiosaurus', share: 1.4, every: 1.3, does: 'Carries eight more', coat: ['#5fb58d', '#2c7565', '#e6f3c8', '#f7d154'] },
  stego: { name: 'Stegosaurus', share: .9, every: 1.1, does: 'Swats everything close by', coat: ['#5b8fe0', '#3558a8', '#dcecff', '#ff8a5c'] },
  dimetro: { name: 'Dimetrodon', share: 1, every: .9, does: 'Sniffs out extra amber', coat: ['#d9843f', '#8d4626', '#ffe7bd', '#e4405a'] },
  rex: { name: 'Tyrannosaurus', share: 2.4, every: 1.1, does: 'One enormous bite', coat: ['#d8505e', '#7f2747', '#ffd9c9', '#ffc845'] },
};
export const KINDS = Object.keys(DINOS) as Kind[];
export const LEADER = ['#27a59a', '#0f5f68', '#fdeecb', '#ff7a4d'];

export const ZONES: Zone[] = [
  { name: 'Fern Hollow', eggs: ['raptor', 'para'], boss: { k: 'trike', name: 'Old Bramble', size: 1.75, coat: ['#8b6fb0', '#54407e', '#f1e2ea', '#ffd45e'] }, wild: [
    { k: 'para', size: .62, hp: 1, hit: .8, temper: 'calm', n: 5, coat: ['#c98b5a', '#8a5130', '#ffe9cb', '#d6455c'] },
    { k: 'raptor', size: .48, hp: .6, hit: .6, temper: 'shy', n: 5, coat: ['#e2707a', '#a23a55', '#ffe3d6', '#ffc845'] }] },
  { name: 'Amber Flats', eggs: ['ptero', 'raptor'], boss: { k: 'ankylo', name: 'Boulderback', size: 1.95, coat: ['#b5574a', '#6b2a35', '#ffdcae', '#ffc845'] }, wild: [
    { k: 'ankylo', size: .74, hp: 1.3, hit: .9, temper: 'calm', n: 5, coat: ['#5f9e95', '#2f6163', '#f3e6bd', '#ffd98a'] },
    { k: 'raptor', size: .7, hp: .8, hit: .9, temper: 'snappy', n: 5, coat: ['#8b5fb0', '#54307c', '#ffe1cf', '#f2b32c'] }] },
  { name: 'Lily Shallows', eggs: ['para', 'trike'], boss: { k: 'brachio', name: 'The Long Lunch', size: 1.8, coat: ['#e58a68', '#9d4545', '#ffeacb', '#ffd45e'] }, wild: [
    { k: 'brachio', size: .74, hp: 1.5, hit: 1, temper: 'calm', n: 4, coat: ['#f0a9b8', '#b45a83', '#fff0e2', '#ffd45e'] },
    { k: 'ptero', size: .66, hp: .7, hit: .7, temper: 'shy', n: 3, coat: ['#ffc14d', '#c9721f', '#fff3cf', '#e0485a'] },
    { k: 'dimetro', size: .74, hp: 1, hit: 1, temper: 'snappy', n: 4, coat: ['#6d8f3c', '#3b5a25', '#f3efbc', '#ff8a4a'] }] },
  { name: 'Frostfall', eggs: ['ptero', 'ankylo'], boss: { k: 'stego', name: 'Lady Icicle', size: 1.85, coat: ['#d06a8e', '#7b3364', '#ffe4ea', '#7fe0ea'] }, wild: [
    { k: 'trike', size: .78, hp: 1.3, hit: 1, temper: 'calm', n: 5, coat: ['#7a6457', '#463a3c', '#f3e3d0', '#ffb35a'] },
    { k: 'raptor', size: .8, hp: .8, hit: 1, temper: 'snappy', n: 6, coat: ['#3f77b8', '#213f7d', '#ffffff', '#ff6f61'] }] },
  { name: 'Ember Slope', eggs: ['stego', 'brachio'], boss: { k: 'dimetro', name: 'Kettle', size: 1.95, coat: ['#4fb3a5', '#1f6368', '#fbf0c4', '#ff6a3a'] }, wild: [
    { k: 'stego', size: .8, hp: 1.4, hit: 1, temper: 'calm', n: 5, coat: ['#e2a23e', '#9b5a1c', '#fff0cd', '#e8433c'] },
    { k: 'dimetro', size: .84, hp: 1, hit: 1.1, temper: 'snappy', n: 5, coat: ['#c74a5c', '#6f2140', '#ffd9b8', '#ffb52e'] }] },
  { name: 'Star Crater', eggs: ['dimetro', 'stego'], boss: { k: 'rex', name: 'Grandpa Grumble', size: 2, coat: ['#6fae4e', '#2f6540', '#fff0c4', '#ffc845'] }, wild: [
    { k: 'rex', size: .78, hp: 1.4, hit: 1.2, temper: 'snappy', n: 4, coat: ['#f08d4f', '#a5402f', '#fff0cd', '#48d0c0'] },
    { k: 'ptero', size: .8, hp: .7, hit: .8, temper: 'shy', n: 3, coat: ['#6ed3c4', '#25808a', '#f5ffe9', '#ff7fa5'] },
    { k: 'ankylo', size: .86, hp: 1.6, hit: 1, temper: 'calm', n: 4, coat: ['#f0c04a', '#a86f1f', '#fff6d6', '#ff6f91'] }] },
];

// ---- how things grow. e is the land's number, counting on through the seasons.
export const hpOf = (e: number) => 12 * 3.1 ** e;
export const hitOf = (e: number) => 4 * 2.6 ** e;
export const worth = (e: number) => Math.round(2.9 ** e);
export const biteOf = (l: number) => 3 * 1.25 ** l;
export const heartsOf = (l: number) => 40 * 1.22 ** l;
export const speedOf = (l: number) => 185 + 9 * l;
export const roomOf = (l: number) => 12 + 4 * l;
export const TOP: Record<Skill, number> = { bite: Infinity, hide: Infinity, back: 20, legs: 10 };
export const costOf = (s: Skill, l: number) => l >= TOP[s] ? 0 : Math.round({ bite: 14 * 1.26 ** l, hide: 12 * 1.26 ** l, back: 20 * 1.4 ** l, legs: 25 * 1.9 ** l }[s]);
export const eggCost = (laid: number) => Math.round(12 * 1.1 ** laid);
/** 0 hatchling, 1 grown, 2 giant. Eggs of a kind you already have make that one grow. */
export const stageOf = (eggs: number) => eggs >= 4 ? 2 : eggs >= 2 ? 1 : 0;
export const powerOf = (eggs: number) => [.35, .6, 1][stageOf(eggs)] + Math.max(0, eggs - 4) * .04;
export const packRoom = (open: number) => Math.min(6, 2 + open);
export const short = (n: number) => { n = Math.floor(n); if (n < 10000) return String(n); let i = -1; while (n >= 1000 && i < 7) { n /= 1000; i++; } return (n < 10 ? n.toFixed(1) : Math.floor(n)) + ['k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'][i]; };

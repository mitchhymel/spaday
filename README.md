# Spaday
A collection of calm, tactile games, built with Phaser 4 and TypeScript.

- `npm install`, then `npm run dev` to play locally, `npm test` for the puzzle rules, `npm run build` for `dist/`.
- `src/core` holds what every game shares: sound and vibration, saving, bubbles, screen density.
- `src/hub` is the bathtub home screen.
- `src/games/decant` is the sorting game. `logic.ts` has the rules, level maker and solver and no drawing code.
- `src/games/rummage` is the hidden object game. `items.ts` and `props.ts` are the art, `places.ts` lays out the scenes, and `logic.ts` hides things using the props' silhouettes, so nothing asked for is ever out of sight for good. Raise `LAYOUT` in `logic.ts` after moving props.
- To add a game: write a Phaser scene, add its panel and shelf entry to `index.html`, and list it in `src/games/index.ts`.

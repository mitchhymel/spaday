# Spaday
A collection of calm, tactile games, built with Phaser 4 and TypeScript.

- `npm install`, then `npm run dev` to play locally, `npm test` for the puzzle rules, `npm run build` for `dist/`.
- `src/core` holds what every game shares: sound and vibration, saving, bubbles, screen density.
- `src/hub` is the bathtub home screen.
- `src/games/decant` is the sorting game. `logic.ts` has the rules, level maker and solver and no drawing code.
- `src/games/overgrown` is the match-3 game. `logic.ts` has the rules, `levels.ts` makes the levels, and `gardenArt.ts` draws the garden that stars restore.
- To add a game: write a Phaser scene, add its panel and shelf entry to `index.html`, and list it in `src/games/index.ts`. Shelf art is drawn in a `viewBox` of about 210 by 170 and stands on its bottom edge. Tests in `test/*.test.mts` run by themselves.

# Agent instructions

## Shipping

- Always push all completed changes directly to the `main` branch. Do not leave finished work on other branches or uncommitted.
- Before pushing, run `npm test` and `npm run build`. Both must pass cleanly.
- Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`. After pushing, confirm the run succeeded (`gh run watch`) and that https://krugou.github.io/lights-out/ loads. If the deploy fails, fix it straight away.
- Keep `base: './'` in `vite.config.js`; the site is served from a subpath.

## Code map

- `src/puzzle.ts`: board rules, solver, level generator. Pure, no DOM. Tested in `test/`.
- `src/main.ts`: game state, rendering, input.
- `src/i18n.ts`: all interface text, in English and Finnish.
- `src/audio.ts`: Web Audio sounds.
- `src/storage.ts`: `localStorage` progress, under `lights-out:v1`.

## Rules to keep

- Levels are seeded by level number and mode. Changing the generator or `difficulty()` changes existing boards and invalidates saved best scores, so bump the storage key if you do.
- Par is the true minimum number of taps, and every level must be solvable.
- Every user-facing string goes in `src/i18n.ts` in both languages.
- No runtime dependencies.

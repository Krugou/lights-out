# Lights Out

A minimalist logic puzzle. Tapping a tile flips it and its orthogonal neighbors. Turn every tile off in as few moves as you can.

**Play: https://krugou.github.io/lights-out/**

- **Classic:** tiles are on or off.
- **Color chain:** each tap moves tiles along amber, ember, off. The dots show how many steps a tile has left.

Levels grow from 3×3 to 6×6. Every one is solvable, and par is the true minimum. Runs that use hints don't set a best score.

Keyboard: arrow keys and Enter to play, `U` undo, `R` restart, `H` hints, `M` sound, `L` language.

Available in English and Finnish. The first visit follows the browser's language.

## Develop

Requires Node 24 or later.

```sh
npm install
npm run dev
npm test
npm run build
```

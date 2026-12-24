/**
 * Puzzle maths. Every tile holds a value modulo `states`:
 *   classic (2): 0 off, 1 lit
 *   chain   (3): 0 off, 1 amber, 2 ember (amber cools to ember, ember goes out)
 * A tap adds 1 to a tile and its orthogonal neighbours, so tap order never
 * matters and a board can be solved as a linear system modulo `states`.
 */
export type Mode = 'classic' | 'chain';
export type Board = number[];

export interface Level {
  number: number;
  size: number;
  states: number;
  par: number;
  board: Board;
}

export const statesFor = (mode: Mode): number => (mode === 'chain' ? 3 : 2);

export function affected(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const cells = [index];
  if (row > 0) cells.push(index - size);
  if (row < size - 1) cells.push(index + size);
  if (col > 0) cells.push(index - 1);
  if (col < size - 1) cells.push(index + 1);
  return cells;
}

/** Returns a new board with `index` tapped `times` times (negative undoes). */
export function tap(board: Board, index: number, size: number, states: number, times = 1): Board {
  const next = board.slice();
  for (const cell of affected(index, size)) {
    next[cell] = (((next[cell] + times) % states) + states) % states;
  }
  return next;
}

export const isSolved = (board: Board): boolean => board.every((value) => value === 0);

/**
 * Taps needed per tile for a shortest solution, or null if unsolvable.
 * Gauss-Jordan elimination gives one solution; adding every combination of
 * null-space vectors gives all of them, and the cheapest wins.
 * `states` must be prime.
 */
export function solve(board: Board, size: number, states: number): number[] | null {
  const n = size * size;
  const inverse = (value: number): number => {
    for (let i = 1; i < states; i++) if ((value * i) % states === 1) return i;
    throw new Error('states must be prime');
  };

  const rows = board.map((value) => {
    const row = new Array<number>(n + 1).fill(0);
    row[n] = (states - value) % states;
    return row;
  });
  // Adjacency is symmetric, so a tile's column equals its row.
  for (let i = 0; i < n; i++) for (const cell of affected(i, size)) rows[cell][i] = 1;

  const pivots: number[] = [];
  for (let col = 0; col < n; col++) {
    const rank = pivots.length;
    let found = rank;
    while (found < n && rows[found][col] === 0) found++;
    if (found === n) continue;
    [rows[rank], rows[found]] = [rows[found], rows[rank]];
    const scale = inverse(rows[rank][col]);
    rows[rank] = rows[rank].map((value) => (value * scale) % states);
    for (let r = 0; r < n; r++) {
      const factor = rows[r][col];
      if (r === rank || factor === 0) continue;
      for (let c = col; c <= n; c++) {
        rows[r][c] = (rows[r][c] + (states - factor) * rows[rank][c]) % states;
      }
    }
    pivots.push(col);
  }
  for (let r = pivots.length; r < n; r++) if (rows[r][n] !== 0) return null;

  const base = new Array<number>(n).fill(0);
  pivots.forEach((col, r) => (base[col] = rows[r][n]));

  let candidates = [base];
  for (let free = 0; free < n; free++) {
    if (pivots.includes(free)) continue;
    const quiet = new Array<number>(n).fill(0);
    quiet[free] = 1;
    pivots.forEach((col, r) => (quiet[col] = (states - rows[r][free]) % states));
    candidates = candidates.flatMap((candidate) =>
      Array.from({ length: states }, (_, k) => candidate.map((v, i) => (v + k * quiet[i]) % states)),
    );
  }

  return candidates.reduce((best, c) => (countTaps(c) < countTaps(best) ? c : best));
}

export const countTaps = (solution: number[]): number => solution.reduce((sum, v) => sum + v, 0);

/** Small seeded PRNG (mulberry32): each level is the same board for everyone. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grid size and scramble length for a level. Endless from 19 on. */
export function difficulty(level: number): { size: number; taps: number } {
  if (level <= 4) return { size: 3, taps: level + 1 };
  if (level <= 10) return { size: 4, taps: 3 + Math.floor((level - 4) / 2) };
  if (level <= 18) return { size: 5, taps: level - 6 };
  return { size: 6, taps: Math.min(20, 8 + Math.floor((level - 19) / 2)) };
}

/**
 * Starts from an all-off board and applies random taps, so every level is
 * solvable. Scrambles with a shortcut are rerolled so that par is normally the
 * scramble length; par is always the true minimum either way.
 */
export function createLevel(number: number, mode: Mode): Level {
  const { size, taps } = difficulty(number);
  const states = statesFor(mode);
  const next = random(number * 7919 + states * 104729);
  let best: Level | null = null;

  for (let attempt = 0; attempt < 60 || !best; attempt++) {
    const used = new Array<number>(size * size).fill(0);
    let board: Board = new Array<number>(size * size).fill(0);
    for (let placed = 0; placed < taps; ) {
      const index = Math.floor(next() * used.length);
      if (used[index] === states - 1) continue;
      used[index]++;
      placed++;
      // Scramble backwards, so each scramble tap costs exactly one tap to solve.
      board = tap(board, index, size, states, -1);
    }
    if (isSolved(board)) continue;
    const par = countTaps(solve(board, size, states)!);
    if (!best || Math.abs(par - taps) < Math.abs(best.par - taps)) {
      best = { number, size, states, par, board };
    }
    if (best.par === taps) break;
  }
  return best;
}

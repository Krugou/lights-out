import assert from 'node:assert/strict';
import { test } from 'node:test';
import { affected, countTaps, createLevel, difficulty, isSolved, solve, tap, type Mode } from '../src/puzzle.ts';

test('a tap reaches only orthogonal neighbours and never wraps', () => {
  assert.deepEqual(affected(0, 3).sort(), [0, 1, 3]);
  assert.deepEqual(affected(4, 3).sort(), [1, 3, 4, 5, 7]);
  assert.deepEqual(affected(5, 3).sort(), [2, 4, 5, 8]);
});

test('a negative tap undoes a tap', () => {
  for (const states of [2, 3]) {
    const start = Array.from({ length: 16 }, (_, i) => i % states);
    assert.deepEqual(tap(tap(start, 5, 4, states), 5, 4, states, -1), start);
  }
});

for (const mode of ['classic', 'chain'] as Mode[]) {
  test(`${mode}: levels 1-80 are solvable in exactly par and reproducible`, () => {
    for (let n = 1; n <= 80; n++) {
      const level = createLevel(n, mode);
      assert.ok(!isSolved(level.board));
      const solution = solve(level.board, level.size, level.states)!;
      assert.equal(countTaps(solution), level.par);
      assert.equal(level.par, difficulty(n).taps, `level ${n} par equals scramble length`);
      let board = level.board;
      solution.forEach((times, i) => (board = tap(board, i, level.size, level.states, times)));
      assert.ok(isSolved(board), `level ${n}`);
      assert.deepEqual(createLevel(n, mode), level);
    }
  });
}

test('par matches a brute-force search on 3x3 and 4x4 classic', () => {
  for (const n of [1, 2, 3, 4, 5, 7, 10]) {
    const { board, size, states, par } = createLevel(n, 'classic');
    let min = Infinity;
    for (let mask = 0; mask < 1 << (size * size); mask++) {
      let b = board;
      let count = 0;
      for (let i = 0; i < size * size; i++) if (mask & (1 << i)) (b = tap(b, i, size, states)), count++;
      if (count < min && isSolved(b)) min = count;
    }
    assert.equal(par, min);
  }
});

test('an impossible 5x5 board is reported as unsolvable', () => {
  const board = new Array(25).fill(0);
  board[0] = 1;
  assert.equal(solve(board, 5, 2), null);
});

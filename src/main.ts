import './style.css';
import { playChime, playClick } from './audio.ts';
import { applyLang, strings } from './i18n.ts';
import { affected, createLevel, isSolved, solve, tap, type Board, type Level, type Mode } from './puzzle.ts';
import { load, store } from './storage.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const boardEl = $('board');
const messageEl = $('message');
const advanceBtn = $<HTMLButtonElement>('advance');
const prevBtn = $<HTMLButtonElement>('prev');
const nextBtn = $<HTMLButtonElement>('next');
const undoBtn = $<HTMLButtonElement>('undo');
const restartBtn = $<HTMLButtonElement>('restart');
const hintBtn = $<HTMLButtonElement>('hint');
const soundBtn = $<HTMLButtonElement>('sound');
const langBtn = $<HTMLButtonElement>('lang');
const modeBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const FLIP_MS = 240;
const HINT_DELAY_MS = 450;
const HINT_MS = 1500;

const save = load();
let level: Level;
let board: Board;
let history: number[] = [];
let hinted = false;
let cleared = false;
let tiles: HTMLButtonElement[] = [];
let hintTimer = 0;

const words = () => strings[save.lang];
const track = () => save.tracks[save.mode];

function startLevel(): void {
  level = createLevel(track().level, save.mode);
  resetBoard();
  buildTiles();
  store(save);
  render();
  queueHint();
}

function resetBoard(): void {
  board = level.board;
  history = [];
  hinted = false;
  cleared = false;
}

function buildTiles(): void {
  boardEl.style.setProperty('--n', String(level.size));
  boardEl.dataset.mode = save.mode;
  tiles = board.map((value, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.tabIndex = index === 0 ? 0 : -1;
    const face = document.createElement('span');
    face.className = 'face';
    face.dataset.state = String(value);
    tile.append(face);
    tile.addEventListener('click', () => play(index));
    tile.addEventListener('focus', () => tiles.forEach((t) => (t.tabIndex = t === tile ? 0 : -1)));
    return tile;
  });
  boardEl.replaceChildren(...tiles);
}

/** Flips a tile's face edge-on, swaps its colour, then flips it back up. */
function flip(index: number, delay: number): void {
  const face = tiles[index].firstElementChild as HTMLElement;
  face.getAnimations().forEach((animation) => animation.cancel());
  if (reducedMotion.matches) {
    face.dataset.state = String(board[index]);
    return;
  }
  const half = FLIP_MS / 2;
  const out = face.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], {
    duration: half,
    delay,
    easing: 'ease-in',
  });
  out.onfinish = () => {
    face.dataset.state = String(board[index]);
    face.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], {
      duration: half,
      easing: 'cubic-bezier(.2,.9,.3,1.25)',
    });
  };
}

function play(index: number): void {
  if (cleared) return;
  history.push(index);
  change(index, 1);
  if (isSolved(board)) win();
  render();
  queueHint();
}

function undo(): void {
  if (cleared) return;
  const index = history.pop();
  if (index === undefined) return;
  change(index, -1);
  render();
  queueHint();
}

function change(index: number, times: number): void {
  board = tap(board, index, level.size, level.states, times);
  for (const cell of affected(index, level.size)) flip(cell, cell === index ? 0 : 40);
  if (save.sound) playClick(board[index] !== 0);
}

function restart(): void {
  if (history.length === 0) return;
  const before = board;
  resetBoard();
  board.forEach((value, i) => value !== before[i] && flip(i, 0));
  if (save.sound) playClick(false);
  render();
  queueHint();
}

function win(): void {
  cleared = true;
  const t = track();
  const moves = history.length;
  const key = String(level.number);
  if (!hinted) t.best[key] = Math.min(t.best[key] ?? Infinity, moves);
  t.unlocked = Math.max(t.unlocked, level.number + 1);
  store(save);
  if (save.sound) playChime();
  // The board goes quiet, so hand keyboard players the next step.
  if (boardEl.contains(document.activeElement)) requestAnimationFrame(() => advanceBtn.focus());
}

function goTo(number: number): void {
  if (number < 1 || number > track().unlocked) return;
  track().level = number;
  startLevel();
}

function advance(): void {
  goTo(level.number + 1);
  tiles[0].focus({ preventScroll: true });
}

/** Translates the page; the button names the language it switches to. */
function setLang(): void {
  applyLang(save.lang);
  const other = save.lang === 'fi' ? 'en' : 'fi';
  langBtn.lang = other;
  $('lang-name').textContent = other === 'fi' ? 'Suomi' : 'English';
}

function setMode(mode: Mode): void {
  if (mode === save.mode) return;
  save.mode = mode;
  startLevel();
}

/** With hints on, briefly marks one tile from a shortest solution. */
function queueHint(): void {
  clearTimeout(hintTimer);
  tiles.forEach((tile) => tile.classList.remove('hinted'));
  if (!save.hints || cleared) return;
  hintTimer = window.setTimeout(() => {
    const index = solve(board, level.size, level.states)!.findIndex((taps) => taps > 0);
    hinted = true;
    tiles[index].classList.add('hinted');
    renderMessage();
    hintTimer = window.setTimeout(() => tiles[index].classList.remove('hinted'), HINT_MS);
  }, HINT_DELAY_MS);
}

function renderMessage(): void {
  const s = words();
  const moves = history.length;
  let text = '';
  if (cleared) {
    text = s.cleared(moves, moves - level.par);
    if (hinted) text += ` ${s.clearedWithHints}`;
  } else if (hinted) {
    text = s.hinted;
  } else if (moves === 0) {
    text = s.intro[save.mode];
  }
  if (messageEl.textContent !== text) messageEl.textContent = text;
}

function render(): void {
  const t = track();
  const s = words();
  const names = s.states[save.mode];
  $('level').textContent = s.level(level.number);
  $('size').textContent = `${level.size} × ${level.size}`;
  $('moves').textContent = String(history.length);
  $('par').textContent = String(level.par);
  $('best').textContent = String(t.best[String(level.number)] ?? '–');
  prevBtn.disabled = level.number === 1;
  nextBtn.disabled = level.number >= t.unlocked;
  undoBtn.disabled = cleared || history.length === 0;
  restartBtn.disabled = history.length === 0;
  advanceBtn.hidden = !cleared;
  boardEl.classList.toggle('cleared', cleared);
  hintBtn.setAttribute('aria-pressed', String(save.hints));
  soundBtn.setAttribute('aria-pressed', String(save.sound));
  modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === save.mode)));
  tiles.forEach((tile, i) => {
    const row = Math.floor(i / level.size) + 1;
    tile.setAttribute('aria-label', s.tile(row, (i % level.size) + 1, names[board[i]]));
    tile.setAttribute('aria-disabled', String(cleared));
  });
  renderMessage();
}

prevBtn.addEventListener('click', () => goTo(level.number - 1));
nextBtn.addEventListener('click', () => goTo(level.number + 1));
advanceBtn.addEventListener('click', advance);
undoBtn.addEventListener('click', undo);
restartBtn.addEventListener('click', restart);
hintBtn.addEventListener('click', () => {
  save.hints = !save.hints;
  store(save);
  render();
  queueHint();
});
soundBtn.addEventListener('click', () => {
  save.sound = !save.sound;
  store(save);
  render();
  if (save.sound) playClick(true);
});
langBtn.addEventListener('click', () => {
  save.lang = save.lang === 'fi' ? 'en' : 'fi';
  store(save);
  setLang();
  render();
});
$('reset-scores').addEventListener('click', () => {
  if (!confirm(words().resetConfirm)) return;
  save.tracks.classic.best = {};
  save.tracks.chain.best = {};
  store(save);
  render();
});
modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode as Mode)));

boardEl.addEventListener('keydown', (event) => {
  const index = tiles.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  const { size } = level;
  const col = index % size;
  const target = {
    ArrowUp: index - size,
    ArrowDown: index + size,
    ArrowLeft: col > 0 ? index - 1 : -1,
    ArrowRight: col < size - 1 ? index + 1 : -1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  tiles[target]?.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.repeat || event.altKey || event.shiftKey) return;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key === 'z') {
      event.preventDefault();
      undo();
    }
    return;
  }
  ({ u: undoBtn, r: restartBtn, h: hintBtn, m: soundBtn, l: langBtn })[key]?.click();
});

setLang();
startLevel();

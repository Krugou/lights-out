import type { Mode } from './puzzle.ts';

export type Lang = 'en' | 'fi';

const en = {
  /** Static text, applied to elements with a matching data-i18n attribute. */
  text: {
    classic: 'Classic',
    chain: 'Color chain',
    moves: 'Moves',
    par: 'Par',
    best: 'Best',
    advance: 'Next level',
    undo: 'Undo',
    restart: 'Restart',
    hints: 'Hints',
    sound: 'Sound',
    resetScores: 'Reset scores',
  },
  /** Accessible names, applied to elements with a matching data-i18n-label attribute. */
  labels: {
    mode: 'Mode',
    level: 'Level',
    previous: 'Previous level',
    next: 'Next level',
    board: 'Puzzle board',
  },
  states: { classic: ['off', 'on'], chain: ['off', 'amber', 'ember'] } as Record<Mode, string[]>,
  intro: {
    classic: 'A tap flips a tile and its neighbors. Turn them all off.',
    chain: 'Each tap moves a tile and its neighbors along: amber, ember, off.',
  } as Record<Mode, string>,
  resetConfirm: 'Reset your best move counts in both modes? Unlocked levels stay open.',
  level: (n: number) => `Level ${n}`,
  tile: (row: number, column: number, state: string) => `Row ${row}, column ${column}, ${state}`,
  cleared: (moves: number, over: number) =>
    `Cleared in ${moves}, ${over === 0 ? 'on par' : `${over} over par`}.`,
  clearedWithHints: 'Hints used, so no best score.',
  hinted: 'Hints used. This run won’t set a best score.',
};

const fi: typeof en = {
  text: {
    classic: 'Klassinen',
    chain: 'Väriketju',
    moves: 'Siirrot',
    par: 'Tavoite',
    best: 'Paras',
    advance: 'Seuraava',
    undo: 'Kumoa',
    restart: 'Alusta',
    hints: 'Vihjeet',
    sound: 'Ääni',
    resetScores: 'Nollaa tulokset',
  },
  labels: {
    mode: 'Pelimuoto',
    level: 'Taso',
    previous: 'Edellinen taso',
    next: 'Seuraava taso',
    board: 'Pelilauta',
  },
  states: { classic: ['sammunut', 'palaa'], chain: ['sammunut', 'meripihka', 'hiillos'] },
  intro: {
    classic: 'Napautus kääntää laatan ja sen naapurit. Sammuta kaikki.',
    chain: 'Napautus vie laattaa ja naapureita: meripihka, hiillos, sammunut.',
  },
  resetConfirm: 'Nollataanko molempien pelimuotojen parhaat siirtomäärät? Avatut tasot säilyvät.',
  level: (n) => `Taso ${n}`,
  tile: (row, column, state) => `Rivi ${row}, sarake ${column}, ${state}`,
  cleared: (moves, over) =>
    `${moves} siirtoa, ${over === 0 ? 'tavoitteessa' : `${over} yli tavoitteen`}.`,
  clearedWithHints: 'Vihjeillä ei synny ennätystä.',
  hinted: 'Vihjeitä käytetty. Tästä yrityksestä ei tallennu ennätystä.',
};

export const strings: Record<Lang, typeof en> = { en, fi };

export const detectLang = (): Lang => (/^fi\b/i.test(navigator.language) ? 'fi' : 'en');

/** Translates the static page. Text that depends on game state is set by render(). */
export function applyLang(lang: Lang): void {
  const { text, labels } = strings[lang];
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    el.textContent = text[el.dataset.i18n as keyof typeof text];
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-label]')) {
    el.setAttribute('aria-label', labels[el.dataset.i18nLabel as keyof typeof labels]);
  }
}

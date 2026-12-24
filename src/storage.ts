import { detectLang, type Lang } from './i18n.ts';
import type { Mode } from './puzzle.ts';

export interface Track {
  /** Level being played. */
  level: number;
  /** Highest level reached. */
  unlocked: number;
  /** Fewest moves per cleared level, without hints. */
  best: Record<string, number>;
}

export interface Save {
  mode: Mode;
  lang: Lang;
  sound: boolean;
  hints: boolean;
  tracks: Record<Mode, Track>;
}

const KEY = 'lights-out:v1';

const positive = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;

function readTrack(raw: any): Track {
  const unlocked = positive(raw?.unlocked) ? raw.unlocked : 1;
  const best: Record<string, number> = {};
  for (const [level, moves] of Object.entries(raw?.best ?? {})) if (positive(moves)) best[level] = moves;
  return { level: positive(raw?.level) ? Math.min(raw.level, unlocked) : 1, unlocked, best };
}

export function load(): Save {
  let raw: any = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    // Blocked or corrupt storage: start fresh.
  }
  return {
    mode: raw?.mode === 'chain' ? 'chain' : 'classic',
    lang: raw?.lang === 'fi' || raw?.lang === 'en' ? raw.lang : detectLang(),
    sound: raw?.sound !== false,
    hints: raw?.hints === true,
    tracks: { classic: readTrack(raw?.tracks?.classic), chain: readTrack(raw?.tracks?.chain) },
  };
}

export function store(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private browsing or full storage: progress lasts for this visit only.
  }
}

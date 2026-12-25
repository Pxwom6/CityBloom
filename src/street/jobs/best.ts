import { JOBS, type JobKind, type Result } from './types';

/**
 * What the player has earned down in the street, on this device: pocket money, and the best go at each job. It has
 * nothing to do with the city: no treasury, no save.
 */
export interface Purse {
  coins: number;
  best: Partial<Record<JobKind, { coins: number; stars: number }>>;
  /** Goes finished, of each. */
  goes: Partial<Record<JobKind, number>>;
}

export const PURSE_KEY = 'citybloom.streetJobs';
const MOST = 999_999;

const whole = (v: unknown, most: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0;

/** Whatever was kept, as far as it makes sense. */
export function cleanPurse(raw: unknown): Purse {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const of = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const purse: Purse = { coins: whole(r.coins, MOST), best: {}, goes: {} };
  for (const k of JOBS) {
    const b = of(of(r.best)[k]);
    const coins = whole(b.coins, 999);
    if (coins) purse.best[k] = { coins, stars: Math.max(1, whole(b.stars, 3)) };
    const goes = whole(of(r.goes)[k], MOST);
    if (goes) purse.goes[k] = goes;
  }
  return purse;
}

/** A go's coins go in; says whether it was the best one yet (the first is no record, only a start). */
export function earn(purse: Purse, r: Result): { purse: Purse; record: boolean } {
  const was = purse.best[r.kind];
  const better = r.coins > (was?.coins ?? 0);
  return {
    purse: {
      coins: Math.min(MOST, purse.coins + r.coins),
      best: better ? { ...purse.best, [r.kind]: { coins: r.coins, stars: r.stars } } : purse.best,
      goes: { ...purse.goes, [r.kind]: (purse.goes[r.kind] ?? 0) + 1 },
    },
    record: better && !!was,
  };
}

/** A browser may keep nothing (private windows): then a purse lasts as long as the page. */
export function readPurse(from: Pick<Storage, 'getItem'> | null): Purse {
  try {
    return cleanPurse(JSON.parse(from?.getItem(PURSE_KEY) ?? 'null'));
  } catch {
    return cleanPurse(null);
  }
}
export function keepPurse(to: Pick<Storage, 'setItem'> | null, purse: Purse): void {
  try {
    to?.setItem(PURSE_KEY, JSON.stringify(purse));
  } catch {
    // (Full, or not allowed: the city's saves come first.)
  }
}

/**
 * The looks worn on the main menu's town, which has no sticker book of its own (`stickers.ts` comes with a
 * city's page): read from the book's record, as `cleanStickers` would.
 */
import { LOOKS, type LookKind } from '../data/looks';
import { wearLooks } from '../render/looks';

/** Where the sticker book is kept in this browser. */
export const STICKERS_KEY = 'citybloom.stickers';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** What a stored record says is worn: only looks there are, whose stickers have been won. */
export function looksWorn(raw: unknown): Partial<Record<LookKind, string>> {
  const r = isObj(raw) ? raw : {};
  const looks = isObj(r.looks) ? r.looks : {};
  const won = isObj(r.won) ? r.won : {};
  const out: Partial<Record<LookKind, string>> = {};
  for (const l of LOOKS) {
    const at = Object.hasOwn(won, l.sticker) ? won[l.sticker] : undefined;
    if (looks[l.kind] === l.id && typeof at === 'number' && Number.isFinite(at) && at >= 0)
      out[l.kind] = l.id;
  }
  return out;
}

export function wearKeptLooks(): void {
  try {
    wearLooks(looksWorn(JSON.parse(localStorage.getItem(STICKERS_KEY) ?? 'null')));
  } catch {
    // No storage, or a record that isn't JSON: the game's own.
  }
}

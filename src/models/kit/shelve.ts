import type { Piece } from './piece';

/** Every piece on these shelves, by id, in the order the files give them. Two with one name would be one lost. */
export function shelve(shelves: readonly object[]): ReadonlyMap<string, Piece> {
  const pieces = new Map<string, Piece>();
  for (const shelf of shelves)
    for (const v of Object.values(shelf as Record<string, unknown>)) {
      if (!v || typeof v !== 'object' || !('build' in v) || !('params' in v)) continue;
      const p = v as Piece;
      if (pieces.has(p.id)) throw new Error(`Two pieces of the kit are called ${p.id}`);
      pieces.set(p.id, p);
    }
  return pieces;
}

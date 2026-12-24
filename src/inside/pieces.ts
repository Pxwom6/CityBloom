import type { InPiece } from './furniture';
import * as home from '../models/kit/shelves/insideHome';

/** Every piece of furniture, by id. Two with one name would be one lost. */
function shelve(shelves: readonly object[]): ReadonlyMap<string, InPiece> {
  const pieces = new Map<string, InPiece>();
  for (const shelf of shelves)
    for (const v of Object.values(shelf as Record<string, unknown>)) {
      if (!v || typeof v !== 'object' || !('build' in v) || !('zero' in v)) continue;
      const p = v as InPiece;
      if (pieces.has(p.id)) throw new Error(`Two pieces of furniture are called ${p.id}`);
      pieces.set(p.id, p);
    }
  return pieces;
}

export const FURNITURE = shelve([home]);

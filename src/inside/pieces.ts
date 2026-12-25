import type { InPiece } from './furniture';
import * as civic from '../models/kit/shelves/insideCivic';
import * as folk from '../models/kit/shelves/insideFolk';
import * as frames from '../models/kit/shelves/insideFrames';
import * as goods from '../models/kit/shelves/insideGoods';
import * as home from '../models/kit/shelves/insideHome';
import * as shop from '../models/kit/shelves/insideShop';
import * as work from '../models/kit/shelves/insideWork';

const pieces = new Map<string, InPiece>();

/** Every piece of furniture, by id: the shelves everybody uses, and those a zone's rooms brought along. */
export const FURNITURE: ReadonlyMap<string, InPiece> = pieces;

export const isPiece = (v: unknown): v is InPiece =>
  !!v && typeof v === 'object' && 'build' in v && 'zero' in v && 'id' in v;

/** Puts whatever furniture a file has to give with the rest. Two with one name would be one lost. */
export function furnish(shelf: object): void {
  for (const v of Object.values(shelf as Record<string, unknown>)) {
    if (!isPiece(v)) continue;
    const had = pieces.get(v.id);
    if (had && had !== v) throw new Error(`Two pieces of furniture are called ${v.id}`);
    pieces.set(v.id, v);
  }
}

for (const shelf of [home, goods, shop, work, civic, folk, frames]) furnish(shelf);

import type { Piece } from './piece';
import * as extras from './extras';
import * as openings from './openings';
import * as roofs from './roofs';
import * as civic from './shelves/civic';
import * as factories from './shelves/factories';
import * as flats from './shelves/flats';
import * as highstreet from './shelves/highstreet';
import * as houses from './shelves/houses';
import * as offices from './shelves/offices';
import * as second from './shelves/second';
import * as shops from './shelves/shops';
import * as utility from './shelves/utility';
import * as tech from './shelves/tech';
import * as transport from './shelves/transport';
import * as war from './shelves/war';
import * as works from './shelves/works';
import * as zoo from './shelves/zoo';
import * as walls from './walls';
import * as towers from './shelves/towers';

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

/** Every piece in the kit. */
export const PIECES = shelve([
  walls,
  openings,
  roofs,
  extras,
  houses,
  shops,
  highstreet,
  flats,
  factories,
  towers,
  offices,
  works,
  civic,
  utility,
  second,
  tech,
  transport,
  war,
  zoo,
]);

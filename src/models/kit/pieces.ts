import type { Piece } from './piece';
import * as extras from './extras';
import * as openings from './openings';
import * as roofs from './roofs';
import * as highstreet from './shelves/highstreet';
import * as houses from './shelves/houses';
import * as walls from './walls';

/** Every piece in the kit, by id, in the order the files give them. */
export const PIECES: ReadonlyMap<string, Piece> = new Map(
  [walls, openings, roofs, extras, houses, highstreet]
    .flatMap((shelf) => Object.values(shelf as Record<string, unknown>))
    .filter((v): v is Piece => !!v && typeof v === 'object' && 'build' in v && 'params' in v)
    .map((p) => [p.id, p]),
);

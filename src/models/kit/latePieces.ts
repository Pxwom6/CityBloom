import * as extras from './extras';
import * as openings from './openings';
import type { Piece } from './piece';
import * as roofs from './roofs';
import { shelve } from './shelve';
import * as civic from './shelves/civic';
import * as factories from './shelves/factories';
import * as flats from './shelves/flats';
import * as highstreet from './shelves/highstreet';
import * as houses from './shelves/houses';
import * as offices from './shelves/offices';
import * as post from './shelves/post';
import * as second from './shelves/second';
import * as shops from './shelves/shops';
import * as tech from './shelves/tech';
import * as towers from './shelves/towers';
import * as utility from './shelves/utility';
import * as works from './shelves/works';
import * as walls from './walls';

export { shelve };

/**
 * The kit as the worker that makes a city's buildings has it (src/client/designWorker.ts): what most cities are made
 * of from the start, and five shelves that come with the first building that has something from them. A first visit
 * fetches the worker before the menu, and an airport, a tank or a giraffe is in no town's first picture.
 *
 * In the built game this file stands in for `pieces.ts` in that worker (`fewerPieces` in scripts/vite-late.ts);
 * everybody else, the builder, the build and the tests, has every piece at once. Both say the same (tests/latePieces.test.ts).
 */
const kit = new Map(
  shelve([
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
    post,
  ]),
);

/** The pieces that are here. */
export const PIECES: ReadonlyMap<string, Piece> = kit;

/** The shelves that come later, by how the names of their pieces begin. */
const LATER: Readonly<Record<string, () => Promise<object>>> = {
  move: () => import('./shelves/transport'),
  war: () => import('./shelves/war'),
  zoo: () => import('./shelves/zoo'),
  dig: () => import('./shelves/dig'),
  digship: () => import('./shelves/digShip'),
  digteapot: () => import('./shelves/digTeapot'),
  home: () => import('./shelves/home'),
};

/** Fetches what these pieces are on, if any of them isn't here yet. Null: there is nothing to wait for. */
export function bringPieces(ids: Iterable<string>): Promise<void> | null {
  const from = new Set<string>();
  for (const id of ids) {
    const shelf = /^([a-z]+)_/.exec(id)?.[1];
    if (shelf && !kit.has(id) && Object.hasOwn(LATER, shelf)) from.add(shelf);
  }
  if (!from.size) return null;
  return Promise.all([...from].map((shelf) => LATER[shelf]!())).then((shelves) => {
    // (`move_post` is on two: the same one.)
    for (const [id, p] of shelve(shelves)) if (!kit.has(id)) kit.set(id, p);
  });
}

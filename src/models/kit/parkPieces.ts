import { PIECES, shelve } from './pieces';
import * as park from './shelves/park';
import * as fair from './shelves/parkFair';

/**
 * The theme park's shelf put beside the kit's others, for whoever brings this file along: the park's own part of the
 * game, its tests and its tools. The city's buildings and the builder never do, so its pieces are neither in the first
 * download nor in the builder's tray, and a recipe from a friend that names one is told the kit has no such piece.
 */
export const PARK_PIECES = shelve([park, fair]);

for (const [id, p] of PARK_PIECES) {
  const had = PIECES.get(id);
  if (had && had !== p) throw new Error(`Two pieces of the kit are called ${id}`);
  (PIECES as Map<string, typeof p>).set(id, p);
}

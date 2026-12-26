import type { Game } from '../game';

/**
 * Is it the city from above that is before the player? In the street, on a ride and in photo mode the view is somebody's
 * own (and in the haunted house there is no city in it at all): no picture of the city is taken of that, neither for the
 * newspaper nor for the friends' region.
 */
export const overMap = (g: Pick<Game, 'photo' | 'street' | 'seat'>): boolean =>
  !g.photo && !g.street && !g.seat;

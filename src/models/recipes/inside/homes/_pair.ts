import { board, round, type P2, type Tris } from '../../../../inside/shapes';

/**
 * What rooms with something for two share: a mat to stand on, that is seen to be one. What the two come to together is
 * `RoomMaker.pair`. (A pad wants 0.9 m of clear floor round it, and to be seen past whoever stands on the other.)
 */

export { laid, mat } from '../../../kit/shelves/insideTwo';

/** A flat picture on something that stands up, seen from the street. */
export const sign = (t: Tris, q: readonly P2[], z: number): void => board(t, q, z, 0.012);
export const spot = (t: Tris, x: number, y: number, z: number, r: number, n = 12): void =>
  board(t, round(n, r, x, y), z, 0.01);

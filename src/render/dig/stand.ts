import type { FindId } from '../../data/dig';
import type { Spot } from './find';
import { floorAt } from './pit';

/**
 * Before something in the pit, `off` metres from it on the side `straight` (radians round it), near enough to do something
 * about it, and turned so that it is beside them in the picture. Where a wall is close behind that place they come to it
 * from along the wall, so that the view has room behind them in the pit.
 */
export function before(
  o: { x: number; z: number; size: number },
  straight: number,
  state: number,
  off = 2.3,
  find?: FindId,
): Spot {
  const at = (lean: number): Spot => {
    const side = straight + lean;
    const way = side + Math.PI + (lean > 0 ? -BESIDE : BESIDE);
    return [o.x + Math.cos(side) * off * o.size, o.z + Math.sin(side) * off * o.size, way];
  };
  for (const view of VIEWS)
    for (const lean of LEANS) {
      const [u, v, way] = at(lean);
      if (floorAt(state, u, v, find) === null) continue;
      const [bu, bv] = [u - Math.cos(way) * view, v - Math.sin(way) * view];
      if (floorAt(state, bu, bv, find) !== null) return [u, v, way];
    }
  return at(0);
}
/** Turned so far past it, and so far round it from straight before it, the best first (radians). */
const BESIDE = 0.38;
const LEANS = [-1.2, -0.8, 1.2, 0.8, -1.45, 1.45, -1.1, 1.1, 0] as const;
/** Where the view is, so far behind them (m; `FOLLOW`): on a phone held upright, and on anything else. */
const VIEWS = [4.3, 3.5] as const;

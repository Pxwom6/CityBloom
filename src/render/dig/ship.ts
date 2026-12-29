import { PIT_STATES } from '../../data/dig';
import { IN_FAR, type ModelBuilder } from '../assets/builder';
import type { FindKind, Spot } from './find';
import { beam, DEEPEST, EARTH, floorAt, type P } from './pit';
import { heapAt, PIECES } from './shipPieces';
import { SHIP_COST, ShipShow } from './shipShow';

/** The ship as a find: where one stands to pull at a piece of her, and what she is propped up with as her hall goes up. */

/** So far off a heap one stands with a rope in one's hands (m), and turned so far past it, for the view to see it. */
const OFF = 2.5;
const BESIDE = 0.35;
const LEANS = [0.5, -0.5, 0.9, -0.9, 0.2, -0.2, 1.3, -1.3, 1.8, -1.8] as const;
/** The view is so far behind them (m): there has to be room for it. */
const VIEWS = [4.3, 3.2, 0] as const;

function before(state: number, piece: number): Spot {
  const h = heapAt(state, piece);
  const { from } = PIECES[state - 1]![piece]!;
  const at = (lean: number): Spot => {
    const a = from + lean;
    return [h.x + Math.cos(a) * OFF, h.z + Math.sin(a) * OFF, a + Math.PI + (lean > 0 ? -BESIDE : BESIDE)];
  };
  for (const view of VIEWS)
    for (const lean of LEANS) {
      const [u, v, way] = at(lean);
      if (floorAt(state, u, v) === null) continue;
      if (floorAt(state, u - Math.cos(way) * view, v - Math.sin(way) * view) !== null) return [u, v, way];
    }
  return at(0);
}

/** What holds her while they build round her: struts to both sides, on feet of their own. */
function props(b: ModelBuilder): void {
  b.detail(IN_FAR, () => {
    for (const x of [-7, -2.5, 6.5, 11])
      for (const [z, foot] of [
        [6.4, 3.6],
        [13.9, 15.9],
      ] as const) {
        const head: P = [x, DEEPEST + 2, z];
        const low: P = [x, DEEPEST + 0.1, foot];
        beam(b, low, head, 0.13, EARTH.pole);
        beam(b, [x - 0.7, DEEPEST + 0.08, foot], [x + 0.7, DEEPEST + 0.08, foot], 0.16, EARTH.plank);
      }
    // A crane, that will have her out of there: a mast, an arm, and a hook with nothing on it yet.
    const [x, z] = [-14.5, 12];
    beam(b, [x, DEEPEST, z], [x, 9, z], 0.28, EARTH.yellow);
    beam(b, [x - 3, 8.6, z + 0.6], [x + 11, 10.4, z - 2], 0.22, EARTH.yellow);
    beam(b, [x, 12, z], [x + 9, 10.2, z - 1.7], 0.05, EARTH.dark);
    beam(b, [x, 12, z], [x - 3, 8.7, z + 0.6], 0.05, EARTH.dark);
    beam(b, [x, 9, z], [x, 12, z], 0.16, EARTH.yellow);
    beam(b, [x - 3, 7.9, z + 0.6], [x - 1.8, 8.05, z + 0.4], 0.55, EARTH.dark);
    beam(b, [x + 10, 10.2, z - 1.85], [x + 10, 7.6, z - 1.85], 0.05, EARTH.dark);
    beam(b, [x + 10, 7.6, z - 1.85], [x + 10, 7.1, z - 1.85], 0.18, EARTH.red);
  });
}

export const ship: FindKind = {
  show: (state, free, quality) => new ShipShow(state, free, SHIP_COST[quality]),
  dugAt(state, piece) {
    const p = PIECES[state - 1]?.[piece];
    if (!p) return null;
    const { x, z } = heapAt(state, piece);
    // (In the last hole her side is right behind it.)
    return { x, z, size: Math.max(1, p.heap[0]), wall: state === PIT_STATES };
  },
  standBy(state, piece) {
    if (piece !== null) return before(state, piece);
    // By the hole she sticks out of; and with all of her out, before the way up on to her deck.
    return state < PIT_STATES ? before(state, 0) : [-2.5, -4.6, 1.15];
  },
  near: 3.8,
  bones: props,
};

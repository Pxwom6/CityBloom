import { FINDS, PIT_STATES } from '../../data/dig';
import type { CivicData } from '../../sim/protocol';
import { buildingYaw } from '../buildings';
import { brushed, GNOMES, type Earth } from './gnomes';
import { toCity } from './hole';
import { floorAt } from './pit';

/** Which way one looks at a lump of earth to brush it: at the half of it there is, or him in the face (radians round him). */
export const sideOf = (e: Earth): number => {
  const mid = (e.a0 + e.a1) / 2;
  if (e.a1 - e.a0 > 6) return Math.PI * 1.5;
  // (Halves are brushed from the front as well as from their own side: one sees what one does.)
  return e.a1 - e.a0 > 3 ? Math.PI * 1.5 + (mid > Math.PI * 1.5 ? 0.75 : -0.75) : mid;
};

/** The first piece of a pit that nobody has freed yet, and where one brushes it; null: all of them are out. */
export function nextPiece(d: NonNullable<CivicData['dig']>): { piece: number; earth: Earth } | null {
  const n = d.state > PIT_STATES ? 0 : FINDS[d.find].pieces[d.state - 1]!;
  for (let piece = 0; piece < n; piece++) {
    const earth = d.free & (1 << piece) ? null : brushed(d.state, piece);
    if (earth) return { piece, earth };
  }
  return null;
}

/** A spot on the lot, and the way one looks from it (radians: 0 is along x, a quarter turn is away from the road). */
type Spot = readonly [u: number, v: number, way: number];

/**
 * Before a lump of earth, near enough to brush it, and turned so that it is beside them in the picture. The front rank
 * has a wall close before it: they come to it along the rank, so that the view has room behind them in the pit.
 */
function before(e: Earth, state: number, off = 2.3): Spot {
  const g = GNOMES[e.gnome]!;
  const straight = sideOf(e);
  const at = (lean: number): Spot => {
    const side = straight + lean;
    const way = side + Math.PI + (lean > 0 ? -BESIDE : BESIDE);
    return [g.x + Math.cos(side) * off * g.size, g.z + Math.sin(side) * off * g.size, way];
  };
  for (const view of VIEWS)
    for (const lean of LEANS) {
      const [u, v, way] = at(lean);
      if (floorAt(state, u, v) === null) continue;
      if (floorAt(state, u - Math.cos(way) * view, v - Math.sin(way) * view) !== null) return [u, v, way];
    }
  return at(0);
}
/** Turned so far past it, and so far round it from straight before it, the best first (radians). */
const BESIDE = 0.38;
const LEANS = [-1.2, -0.8, 1.2, 0.8, -1.45, 1.45, -1.1, 1.1, 0] as const;
/** Where the view is, so far behind them (m; `FOLLOW`): on a phone held upright, and on anything else. */
const VIEWS = [4.3, 3.5] as const;

/** Where somebody who asks to go down into the pit is put: by the next piece, or before what has come out. */
export function standBy(c: CivicData): { x: number; z: number; facing: number } {
  const at = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const d = c.dig!;
  const next = nextPiece(d);
  const [u, v, way] = next
    ? before(next.earth, d.state)
    : d.state < PIT_STATES
      ? before(brushed(d.state, 0)!, d.state, 2.7)
      : ([-14.6, -9.6, 0.5] as const);
  const p = toCity(at, u, v);
  const q = toCity(at, u + Math.cos(way), v + Math.sin(way));
  return { x: p.x, z: p.z, facing: Math.atan2(q.z - p.z, q.x - p.x) };
}

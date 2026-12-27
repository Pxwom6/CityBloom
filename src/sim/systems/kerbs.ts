import { TRANSIT } from '../../data/balance';
import type { Sim } from '../sim';
import { accessOf, type Building } from '../world/buildings';
import type { RoadGraph } from './graph';

/**
 * Where whoever drives somewhere leaves the car: at the door, or, on a High Street closed to cars, round the nearest
 * corner of it (`highWays.ts`), with the rest on foot.
 */
/** Where a car is left that is on its way to a place, and how far it is from there on foot (m). */
export interface Kerb {
  seg: number;
  s: number;
  /** The node it comes by, as the graph has it. */
  node: number;
  walk: number;
}

/** The corner where whoever goes to a place on the closed street leaves the car; null: they drive up to it. */
export function roundTheCorner(sim: Sim, g: RoadGraph, at: { seg: number; s: number }): Kerb | null {
  const high = g.high;
  if (!high?.shut.has(at.seg)) return null;
  const seg = sim.state.net.segments.get(at.seg);
  if (!seg) return null;
  const [a, b] = [high.corner.get(seg.a), high.corner.get(seg.b)];
  const [wa, wb] = [
    (a?.walk ?? Infinity) + at.s,
    (b?.walk ?? Infinity) + sim.net.curve(at.seg).length - at.s,
  ];
  const c = wa <= wb ? a : b;
  return c ? { seg: c.seg, s: c.s, node: c.node, walk: Math.min(wa, wb) } : null;
}
/** The seconds' walk from there. */
export const walkFrom = (k: Kerb): number => k.walk / TRANSIT.walkSpeed;

/** Where a car on its way to a building stops: at its door, or round the corner. */
export function kerbOf(sim: Sim, g: RoadGraph, b: Building): { seg: number; s: number } | null {
  const at = accessOf(sim, b);
  return at && (roundTheCorner(sim, g, at) ?? at);
}

/** The same for a civic building's road, with the node it comes by; undefined where the graph has none. */
export function civicKerb(
  sim: Sim,
  g: RoadGraph,
  at: { seg: number; s: number },
): { seg: number; s: number; node: number } | undefined {
  const round = roundTheCorner(sim, g, at);
  if (round) return round;
  const seg = sim.state.net.segments.get(at.seg);
  const node = seg && g.index.get(at.s <= sim.net.curve(at.seg).length / 2 ? seg.a : seg.b);
  return node === undefined ? undefined : { seg: at.seg, s: at.s, node };
}

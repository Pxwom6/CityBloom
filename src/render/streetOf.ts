import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Curve } from '../sim/geom';

/** The fair keeps this far from the street's ends, where the barriers stand (m). */
export const FROM_END = 13;

/** A stretch of street in front of a building, as a fair would take it. */
export interface Street {
  seg: number;
  curve: Curve;
  /** Kerb to kerb, halved, and the pavement's width. */
  half: number;
  walk: number;
  /** Where the gate is along it, and which side of it the park is on (+1: right of the way it runs). */
  s: number;
  side: 1 | -1;
  /** The stretch the fair takes. */
  from: number;
  to: number;
}

/** The street a building faces, if it has one people can be let loose in. */
export function streetOf(
  world: ClientWorld,
  c: { x: number; z: number; def: string },
  yaw: number,
  reach: number,
): Street | null {
  const def = CIVIC.get(c.def);
  if (!def) return null;
  const front = def.d / 2 + 3;
  const hit = world.net.nearestSegment(
    { x: c.x - Math.sin(yaw) * front, z: c.z - Math.cos(yaw) * front },
    18,
    (id) => {
      const t = world.netState.segments.get(id)?.type;
      return !!t && !isRail(t) && ROAD_TYPES[t].access;
    },
  );
  if (!hit) return null;
  const type = ROAD_TYPES[world.netState.segments.get(hit.seg)!.type];
  const curve = world.net.curve(hit.seg);
  const p = curve.pointAt(hit.s);
  const t = curve.tangentAt(hit.s);
  const side = (c.x - p.x) * -t.z + (c.z - p.z) * t.x >= 0 ? 1 : -1;
  const from = Math.max(FROM_END, hit.s - reach);
  const to = Math.min(curve.length - FROM_END, hit.s + reach);
  // (A street hardly longer than its junctions has no room for a stall.)
  if (to - from < 14) return null;
  return { seg: hit.seg, curve, half: type.width / 2, walk: type.sidewalk, s: hit.s, side, from, to };
}

/** The same, for a fair or a match to put its stalls on: not on the High Street, which has its own (docs/plans/high-street.md). */
export function freeStreetOf(...of: Parameters<typeof streetOf>): Street | null {
  const st = streetOf(...of);
  return st && of[0].netState.segments.get(st.seg)?.high === 2 ? null : st;
}

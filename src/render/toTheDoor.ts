import type { ClientWorld } from '../client/world';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Leg } from '../sim/systems/graph';
import type { TripSample } from '../sim/systems/traffic';
import { buildingYaw } from './buildings';

/**
 * The last of the way on foot (docs/plans/high-street.md). A trip's way is the car's, and that is left round the corner of
 * a street closed to cars; whoever walks it goes on along the High Street, to the door.
 */

interface Door {
  seg: number;
  s: number;
}

const reversed = (legs: readonly Leg[]): Leg[] =>
  legs
    .slice()
    .reverse()
    .map((l) => ({ seg: l.seg, s0: l.s1, s1: l.s0 }));

/** Where on the closed street a building's door is; null: it stands on another. */
function doorOn(world: ClientWorld, shut: ReadonlySet<number>, id: number): Door | null {
  const b = world.buildings.get(id);
  if (!b) return null;
  const yaw = buildingYaw(b);
  const out = b.d * 4 + 1;
  const at = { x: b.x - Math.sin(yaw) * out, z: b.z - Math.cos(yaw) * out };
  const hit = world.net.nearestSegment(at, 14, (s) => {
    const type = world.netState.segments.get(s)?.type;
    return !!type && !isRail(type) && ROAD_TYPES[type].access;
  });
  return hit && shut.has(hit.seg) ? { seg: hit.seg, s: hit.s } : null;
}

/** From where the car would stop, round the corner and along to the door. */
function onTo(world: ClientWorld, shut: ReadonlySet<number>, legs: Leg[], door: Door): Leg[] {
  const { net } = world;
  const last = legs[legs.length - 1];
  const road = last && world.netState.segments.get(last.seg);
  if (!last || !road || shut.has(last.seg)) return legs;
  const long = net.curve(last.seg).length;
  const atA = last.s1 < long / 2;
  const corner = atA ? road.a : road.b;
  if (!net.segmentsAt(corner).some((s) => shut.has(s))) return legs;
  // Along its pieces to the one with the door, which has two ends to come in by.
  const goal = net.segment(door.seg);
  const by = new Map<number, { from: number; seg: number } | null>([[corner, null]]);
  const queue = [corner];
  let end = -1;
  for (let k = 0; k < queue.length && end < 0; k++) {
    const node = queue[k]!;
    if (node === goal.a || node === goal.b) end = node;
    else
      for (const s of net.segmentsAt(node)) {
        if (!shut.has(s)) continue;
        const p = net.segment(s);
        const next = p.a === node ? p.b : p.a;
        if (by.has(next)) continue;
        by.set(next, { from: node, seg: s });
        queue.push(next);
      }
  }
  if (end < 0) return legs;
  const along: Leg[] = [{ seg: door.seg, s0: goal.a === end ? 0 : net.curve(door.seg).length, s1: door.s }];
  for (let at = by.get(end); at; at = by.get(at.from)) {
    const l = net.curve(at.seg).length;
    const fwd = net.segment(at.seg).a === at.from;
    along.unshift({ seg: at.seg, s0: fwd ? 0 : l, s1: fwd ? l : 0 });
  }
  // (Up to the corner if they come by there, or not into the side street at all if that is where they came from.)
  const cut = atA ? 0 : long;
  const before = legs.slice(0, -1);
  if (legs.length === 1 || Math.abs(last.s0 - cut) > 0.5) before.push({ ...last, s1: cut });
  return [...before, ...along];
}

/** The same trip on foot, from door to door. */
export function toTheDoor(world: ClientWorld, trip: TripSample): TripSample {
  const shut = world.closedToCars();
  if (!shut.size || trip.ferry) return trip;
  const to = doorOn(world, shut, trip.to);
  const from = doorOn(world, shut, trip.from);
  if (!to && !from) return trip;
  let { legs } = trip;
  if (to) legs = onTo(world, shut, legs, to);
  if (from) legs = reversed(onTo(world, shut, reversed(legs), from));
  return { ...trip, legs };
}

import type { ClientWorld } from '../client/world';
import { isRail, ROAD_TYPES } from '../data/roads';
import { OUTER, type RoadShape } from '../render/roadShape';
import { Around, wrap } from './body';
import type { CarSize } from './car';
import type { CityPlace } from './cityPlace';

/** As far as a road may be (m): near by first, then anywhere; and how far along it room is looked for. */
const REACH = { road: [60, 250, 3000], along: 60, step: 6 };
/** So near the end of a road that goes no further it is turned round: it may be too long to turn there itself (m). */
const END = 45;

const around = new Around();
/** Is there room for all of one, stood so? How high the ground is there, or null. */
export function roomFor(
  world: ClientWorld,
  place: CityPlace,
  car: { y: number; size: CarSize },
  x: number,
  z: number,
  heading: number,
): number | null {
  const { half, wide } = car.size;
  place.look(x, z);
  const y = place.floor(x, z, Math.max(world.ground.h(x, z), car.y) + 2.5);
  if (y === null) return null;
  around.gather(place, x, z, half + 1.5, y + 0.5, y + 1.4);
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const free = (k: number) => around.clearance(x + c * half * k, z + s * half * k, wide + 1) > wide + 0.15;
  return [-1, -0.5, 0, 0.5, 1].every(free) ? y : null;
}

/**
 * Where a car that is wedged somewhere goes when a big hand lifts it out: the nearest lane with room for all of it,
 * pointing the way that lane drives and, where it is a choice, the way it was going, unless the road ends there. Null:
 * no road about, or no room.
 */
export function laneFor(
  world: ClientWorld,
  shape: RoadShape,
  place: CityPlace,
  car: { x: number; y: number; z: number; heading: number; size: CarSize },
): { x: number; y: number; z: number; heading: number } | null {
  const { net, netState } = world;
  const { half } = car.size;
  const drivable = (id: number) => {
    const t = netState.segments.get(id)?.type;
    const open = !!t && !isRail(t) && ROAD_TYPES[t].lanes > 0 && !world.closedToCars().has(id);
    return open && net.curve(id).length > half * 2 + 6;
  };
  /** How far on the road ends for good, that way (m). */
  const goesOn = (id: number, s: number, dir: 1 | -1) => {
    const sd = netState.segments.get(id)!;
    if (net.segmentsAt(dir > 0 ? sd.b : sd.a).length > 1) return Infinity;
    return dir > 0 ? net.curve(id).length - s : s;
  };
  const roads = REACH.road
    .map((r) => [...net.segHash.queryPoint(car.x, car.z, r)].filter(drivable))
    .find((ids, k) => ids.length > 2 || k === REACH.road.length - 1)!
    .map((id) => ({ id, ...net.curve(id).project(car) }))
    .sort((a, b) => a.d - b.d);
  // (Dozens of them full from end to end: then there is no room.)
  for (const road of roads.slice(0, 24)) {
    const curve = net.curve(road.id);
    const { oneway } = netState.segments.get(road.id)!;
    const from = Math.max(half + 3, Math.min(curve.length - half - 3, road.s));
    for (let far = 0; far <= REACH.along; far += REACH.step)
      for (const s of far ? [from + far, from - far] : [from]) {
        if (s < half + 3 || s > curve.length - half - 3) continue;
        const p = curve.pointAt(s);
        const t = curve.tangentAt(s);
        let ahead: 1 | -1 = Math.abs(wrap(Math.atan2(t.z, t.x) - car.heading)) < Math.PI / 2 ? 1 : -1;
        const back = -ahead as 1 | -1;
        if (goesOn(road.id, s, ahead) < Math.min(END, goesOn(road.id, s, back))) ahead = back;
        for (const dir of oneway ? [oneway] : [ahead, -ahead]) {
          const off = shape.offset(road.id, OUTER) * (oneway ? 1 : dir);
          const [x, z] = [p.x - t.z * off, p.z + t.x * off];
          const heading = Math.atan2(t.z * dir, t.x * dir);
          const y = roomFor(world, place, car, x, z, heading);
          if (y !== null) return { x, y, z, heading };
        }
      }
  }
  return null;
}

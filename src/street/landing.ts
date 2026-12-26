import { roadAt } from '../client/roadAt';
import type { ClientWorld } from '../client/world';
import { isRail, ROAD_TYPES } from '../data/roads';

export interface Landing {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** A street people walk along (or a track where there is none) near a spot. */
const walked = (world: ClientWorld) => (id: number) => {
  const seg = world.netState.segments.get(id);
  return !!seg && !isRail(seg.type) && ROAD_TYPES[seg.type].access && !world.deck(id);
};

/**
 * Where somebody who asks to go down at (x, z) is put: on the pavement of the nearest street, on the side they asked
 * from, looking along it the way that is more nearly `yaw` (the map's), or towards the longer end. In open country,
 * right there.
 */
export function landing(
  world: ClientWorld,
  x: number,
  z: number,
  yaw: number,
  lamps: { at: ArrayLike<number>; count: number } = { at: [], count: 0 },
): Landing {
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const hit = world.net.nearestSegment({ x, z }, 90, walked(world));
  if (!hit) return { x, z, y: world.ground.h(x, z), heading: Math.atan2(fz, fx) };
  const type = ROAD_TYPES[world.netState.segments.get(hit.seg)!.type];
  const curve = world.net.curve(hit.seg);
  // (Not on the corner itself: there is more to see from a little way along.)
  const clear = Math.min(14, curve.length / 2);
  const here = Math.max(clear, Math.min(curve.length - clear, hit.s));
  const spot = (s: number) => {
    const p = curve.pointAt(s);
    const t = curve.tangentAt(s);
    const side = (x - p.x) * -t.z + (z - p.z) * t.x >= 0 ? 1 : -1;
    const off = (type.width / 2 + Math.max(0.6, type.sidewalk * 0.5)) * side;
    return { x: p.x - t.z * off, z: p.z + t.x * off };
  };
  // A few steps on where a lamp post would stand in front of their nose.
  const room = (s: number) => {
    const { x: px, z: pz } = spot(s);
    let least = Infinity;
    for (let k = 0; k < lamps.count; k++)
      least = Math.min(least, Math.hypot(lamps.at[k * 16 + 12]! - px, lamps.at[k * 16 + 14]! - pz));
    return least;
  };
  const free = (from: number, wide: number) => (s: number) =>
    s >= from && s <= curve.length - from && room(s) >= wide;
  const tries = [0, 5, -5, 9, -9, 13, -13].map((d) => here + d);
  const s =
    tries.find(free(clear, 7)) ??
    tries.find(free(Math.min(9, clear), 4.5)) ??
    roomiest(here, room, curve.length);
  const at = spot(s);
  const t = curve.tangentAt(s);
  const way = t.x * fx + t.z * fz;
  const along = Math.abs(way) > 0.25 ? Math.sign(way) : s < curve.length / 2 ? 1 : -1;
  return {
    ...at,
    y: world.roadHeight(hit.seg, s, at.x, at.z),
    heading: Math.atan2(t.z * along, t.x * along),
  };
}

/** On a short street neither will do: then as far from its lamp posts as it goes, corner or no corner. */
function roomiest(here: number, room: (s: number) => number, long: number): number {
  let [best, most] = [here, -Infinity];
  for (let s = Math.min(3, long / 2); s <= Math.max(long - 3, long / 2); s += 1) {
    const worth = Math.min(7, room(s)) - Math.abs(s - here) * 0.08;
    if (worth > most) [best, most] = [s, worth];
  }
  return best;
}

/** Two people who stand beside each other are this far apart (m), and see each other this far to the side of ahead. */
const BESIDE = { steps: 2.4, least: 1.8, aside: 1.5 };

/**
 * Beside somebody who is out there: on the pavement near them, or a few steps along it where that is the very stone they
 * stand on; or right by them where the pavement is another floor (a bridge, a hill). Looking their way with them a little
 * to one side: straight ahead they are hidden behind one's own back.
 */
export function beside(
  world: ClientWorld,
  to: { x: number; y: number; z: number; heading: number },
  yaw: number,
): Landing {
  const l = landing(world, to.x, to.z, yaw);
  const far = Math.hypot(l.x - to.x, l.z - to.z);
  const same = far < 25 && Math.abs(l.y - to.y) < 1.5;
  const back = (heading: number) => ({
    x: to.x - Math.cos(heading) * BESIDE.steps,
    z: to.z - Math.sin(heading) * BESIDE.steps,
    y: to.y,
  });
  const at = !same ? back(to.heading) : far < BESIDE.least ? back(l.heading) : l;
  const [dx, dz] = [to.x - at.x, to.z - at.z];
  const turn = Math.asin(Math.min(0.65, BESIDE.aside / Math.hypot(dx, dz)));
  return { x: at.x, z: at.z, y: at.y, heading: Math.atan2(dz, dx) + turn };
}

/** The name of the street at a spot, or null off the streets. */
export function streetAt(world: ClientWorld, at: { x: number; y: number; z: number }): string | null {
  const hit = roadAt(world, at, 14, (id) => !!world.netState.segments.get(id)?.name);
  if (!hit) return null;
  const seg = world.netState.segments.get(hit.seg)!;
  return hit.d <= ROAD_TYPES[seg.type].width / 2 + 5 ? (seg.name ?? null) : null;
}

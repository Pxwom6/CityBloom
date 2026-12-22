/**
 * Who walks to a festival or a match (City Life, feature 3): real homes nearby and the way from each
 * along the streets, as trips of the kind the pavements already carry (`PedestrianRenderer.guests`). So
 * they come round the corners and over the crossings by the same rules as everybody else, and each is
 * one of the people of the home they set out from.
 */
import type { ClientWorld } from '../client/world';
import { ROAD_TYPES, isRail } from '../data/roads';
import { ZONE_R } from '../data/zones';
import { hash2 } from '../sim/rng';
import type { Leg } from '../sim/systems/graph';
import type { TripSample } from '../sim/systems/traffic';

/** As far as anybody walks to it (m along the streets). */
const FAR = 650;

/** Ways on foot to `to` (a building's id) at `s` along street `seg`, from up to `most` homes round about. */
export function walksTo(world: ClientWorld, to: number, seg: number, s: number, most: number): TripSample[] {
  const net = world.net;
  const segs = world.netState.segments;
  const goal = segs.get(seg);
  if (!goal) return [];
  const walkable = (id: number) => {
    const t = segs.get(id)?.type;
    return !!t && !isRail(t) && ROAD_TYPES[t].access && ROAD_TYPES[t].sidewalk > 0;
  };
  // Outwards from the place, junction by junction: how far each is, and by which street one comes from it.
  const best = new Map<number, { d: number; by: number; next: number }>();
  const open: { node: number; d: number }[] = [];
  const reach = (node: number, d: number, by: number, next: number) => {
    const was = best.get(node);
    if (d > FAR || (was && was.d <= d)) return;
    best.set(node, { d, by, next });
    open.push({ node, d });
  };
  reach(goal.a, s, seg, -1);
  reach(goal.b, net.curve(seg).length - s, seg, -1);
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i]!.d < open[k]!.d) k = i;
    const { node, d } = open.splice(k, 1)[0]!;
    if (best.get(node)!.d < d) continue;
    for (const id of net.segmentsAt(node)) {
      if (id === seg || !walkable(id)) continue;
      const sg = segs.get(id)!;
      reach(sg.a === node ? sg.b : sg.a, d + net.curve(id).length, id, node);
    }
  }
  const p = net.curve(seg).pointAt(s);
  const homes: { id: number; d: number }[] = [];
  for (const b of world.buildings.values())
    if (b.zone === ZONE_R && b.state === 1 && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < FAR * FAR)
      homes.push({ id: b.id, d: hash2(b.id, to, 77) });
  homes.sort((a, b) => a.d - b.d || a.id - b.id);
  const out: TripSample[] = [];
  for (const { id } of homes) {
    if (out.length >= most) break;
    const b = world.buildings.get(id)!;
    const door = net.nearestSegment({ x: b.x, z: b.z }, 40, walkable);
    if (!door) continue;
    const legs: Leg[] = [];
    if (door.seg === seg) legs.push({ seg, s0: door.s, s1: s });
    else {
      const sg = segs.get(door.seg)!;
      const len = net.curve(door.seg).length;
      const a = best.get(sg.a);
      const z = best.get(sg.b);
      if (!a && !z) continue;
      const viaA = !!a && (!z || a.d + door.s <= z.d + len - door.s);
      let node = viaA ? sg.a : sg.b;
      legs.push({ seg: door.seg, s0: door.s, s1: viaA ? 0 : len });
      for (let guard = 0; guard < 60; guard++) {
        const n = best.get(node)!;
        if (n.next < 0) break;
        const by = segs.get(n.by)!;
        const l = net.curve(n.by).length;
        legs.push({ seg: n.by, s0: by.a === node ? 0 : l, s1: by.a === node ? l : 0 });
        node = n.next;
      }
      legs.push({ seg, s0: goal.a === node ? 0 : net.curve(seg).length, s1: s });
    }
    out.push({ from: id, to, purpose: 'event', legs, weight: 1 });
  }
  return out;
}
